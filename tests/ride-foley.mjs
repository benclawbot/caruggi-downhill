// Native Web Audio metering; first two channels are the real stereo master, optional
// extra diagnostic channels tap the actual source buses. No substitute oscillator/test beep.
import fs from 'node:fs';import {createHash} from 'node:crypto';import path from 'node:path';import {pathToFileURL,fileURLToPath} from 'node:url';import assert from 'node:assert/strict';
import {RideAudio} from '../dist/audio.js';import {BikePhysics,FIXED_STEP as H} from '../dist/physics.js';import {course} from '../dist/course.mjs';import {testRider} from './ride-pilot.mjs';
const {OfflineAudioContext}=await import(process.env.AUDIO_QA_MODULE||'node-web-audio-api');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),out=process.env.AUDIO_PROOF_OUTPUT||path.join(root,'docs/v5-qa/audio');
const fieldBytes=fs.readFileSync(path.join(root,'dist/assets/audio/mtb-field-bank.wav'));
const names=['front','rear','chain','disc','skid','gravel','jump','land','lever','shock'];
const timeline=[],events=[];let max={speed:0};let phys=new BikePhysics(course);
for(let i=0;i<60000&&!phys.state.finished;i++){const u=testRider(phys);phys.update(H,u);for(const e of phys.events)events.push({...e});if(i%2===1){const s={...phys.state};timeline.push({s,u:{...u}});if(s.speed>max.speed)max=s}}
const srms=(a,start,end,sr)=>{let E=0,i=Math.max(0,Math.round(start*sr)),z=Math.min(a.length,Math.round(end*sr)),n=Math.max(1,z-i);for(;i<z;i++)E+=a[i]*a[i];return Math.sqrt(E/n)};
const peak=a=>{let mx=0;for(const x of a)mx=Math.max(mx,Math.abs(x));return mx};const diff=(a,b)=>{let u=new Float32Array(a.length);for(let i=0;i<u.length;i++)u[i]=a[i]-b[i];return u};
function traceAt(t){return timeline[Math.max(0,Math.min(timeline.length-1,Math.round(t*60)-1))]}
async function render(Class,start,dur,sr,stems=false,replace=null,recorded=true){
 const n=Math.round(sr*dur),ctx=new OfflineAudioContext(stems?2+names.length:2,n,sr),a=new Class({context:ctx,fieldRecordings:recorded});assert(await a.unlock());if(Class===RideAudio&&recorded){assert(await a.loadFieldBank(fieldBytes));assert.equal(a.fieldStatus.state,'ready');assert.equal(a.fieldStatus.cueCount,18);}const steps=[];
 if(stems){
  const merge=ctx.createChannelMerger(2+names.length),sp=ctx.createChannelSplitter(2);a.master.disconnect();a.master.connect(sp);sp.connect(merge,0,0);sp.connect(merge,1,1);
  // Taps don't replace, silence, or add to the stereo master path. Mono analytic channels only after the Master L/R pair.
  names.forEach((k,i)=>{const mono=ctx.createGain();mono.channelCount=1;mono.channelCountMode='explicit';a.foley[k].connect(mono);mono.connect(merge,0,2+i)});merge.connect(ctx.destination);
  const actual=a._shot.bind(a);a._shot=function(k,gg,t,id,r,group){steps.push({k,group:group||k,g:gg,t,id});return actual(k,gg,t,id,r,group)};
 }
 for(let i=0;i<Math.ceil(dur*60);i++){let t=i/60,{s,u}=traceAt(start+t),st=replace?replace({...s},t):s;a.update(st,u,1/60,t)}
 const b=await ctx.startRendering(),L=b.getChannelData(0).slice(),R=b.getChannelData(1).slice();
 let clip=0,jump=0;for(let i=1;i<L.length;i++){assert(Number.isFinite(L[i])&&Number.isFinite(R[i]));clip=Math.max(clip,Math.abs(L[i]),Math.abs(R[i]));jump=Math.max(jump,Math.abs(L[i]-L[i-1]),Math.abs(R[i]-R[i-1]))}
 const taps=stems?Object.fromEntries(names.map((k,i)=>[k,b.getChannelData(i+2).slice()])):{};
 return {L,R,taps,steps,peak:clip,maxAdjacent:jump,sr};
}
const estPeak={time:+max.clock.toFixed(3),station:+max.s.toFixed(2),kmh:+(max.speed*3.6).toFixed(2)};
const hard=events.filter(e=>e.type==='land'&&e.airtime>1.1).sort((a,b)=>b.verticalSpeed-a.verticalSpeed)[0],light=events.filter(e=>e.type==='land'&&e.airtime>.10&&e.verticalSpeed<2).sort((a,b)=>Math.abs(a.verticalSpeed-1.4)-Math.abs(b.verticalSpeed-1.4))[0];assert(hard&&light);
const rds=[];for(const sr of [44100,48000,96000]){
 const begin=152.88,dur=3.67,br=await render(RideAudio,begin,dur,sr,true),stairs=await render(RideAudio,74.2,1.0,sr,true);
 // Calibrate directly against simulated 120 Hz pressure, not the UI touch state. Choose steady windows.
 const steady=[];for(let i=0;i<Math.floor(dur*60)-3;i++){let {s}=traceAt(begin+i/60);if(s.brake>.65&&s.grounded)steady.push(i/60)}
 assert(steady.length>=5,'fixture must contain actual hard braking');const bOn=steady.reduce((n,t)=>n+srms(br.taps.disc,t+.015,t+.04,sr),0)/steady.length;
 const brakeSil=srms(br.taps.disc,0,.18,sr),skidOn=steady.reduce((n,t)=>n+srms(br.taps.skid,t+.015,t+.04,sr),0)/steady.length;
 // Even with identical speed/ground, the brake-specific components must be materially audible.
 const noBrake=await render(RideAudio,begin,dur,sr,false,st=>({...st,brake:0,slip:0})),delta=diff(br.L,noBrake.L),audible=steady.reduce((n,t)=>n+srms(delta,t+.015,t+.04,sr),0)/steady.length;
 const Lstart=hard.time-hard.airtime-.32,land=await render(RideAudio,Lstart,hard.airtime+1.05,sr,true),at=hard.time-Lstart,middle=.32+hard.airtime*.45,air=[middle-.10,middle+.10],R=(bus,lo,hi)=>srms(land.taps[bus],lo,hi,sr);
 const soft=await render(RideAudio,light.time-.16,.49,sr,true),impact=R('land',at,at+.16),softImpact=srms(soft.taps.land,.16,.32,sr);
 const fv=srms(stairs.taps.front,.12,.67,sr),rv=srms(stairs.taps.rear,.12,.67,sr);
 const frontTimes=stairs.steps.filter(e=>e.group==='front'),rearTimes=stairs.steps.filter(e=>e.group==='rear');assert(frontTimes.length>2&&rearTimes.length>2);
 const fStart=frontTimes[0].t,rStart=rearTimes[0].t;assert(Math.abs(fStart-rStart)>.0006,'axles triggered together every frame');
 const gravel=await render(RideAudio,15,1.1,sr,true,st=>({...st,surface:'gravel',grounded:true,contact:1,frontStrikes:0,rearStrikes:0})),hardRoad=await render(RideAudio,15,1.1,sr,true,st=>({...st,surface:'asphalt',grounded:true,contact:1,frontStrikes:0,rearStrikes:0}));
 const fast=await render(RideAudio,max.clock-.45,.9,sr,true),stereo=srms(diff(fast.L,fast.R),.16,.83,sr),fastRms=srms(fast.L,.16,.83,sr);
 const md={sampleRate:sr,rotorOnRms:bOn,rotorBeforeBrakeRms:brakeSil,tireScrubOnRms:skidOn,brakeFullMixDifferenceRms:audible,leverEvents:br.steps.filter(e=>e.group==='lever').map(x=>x.k),frontRms:fv,rearRms:rv,firstAxleSeparationMs:Math.abs(fStart-rStart)*1000,realFrontEvents:frontTimes.length,realRearEvents:rearTimes.length,chainRms:srms(stairs.taps.chain,.12,.67,sr),suspensionRms:srms(stairs.taps.shock,.12,.67,sr),midAirSuspensionRms:R('shock',...air),midAirWindRms:srms(land.L,...air,sr),midAirAxleRms:R('front',...air)+R('rear',...air),midAirRotorRms:R('disc',...air),midAirGritRms:R('gravel',...air),hardLandingRms:impact,softLandingRms:softImpact,unweightRms:R('jump',.32,.49),gravelFixtureRms:srms(gravel.taps.gravel,.2,1,sr),asphaltFixtureRms:srms(hardRoad.taps.gravel,.2,1,sr),highSpeedStereoDifferenceRms:stereo,highSpeedRms:fastRms,maxNativeOutputPeak:Math.max(br.peak,land.peak,fast.peak,stairs.peak),maxAdjacentChange:Math.max(br.maxAdjacent,land.maxAdjacent,fast.maxAdjacent,stairs.maxAdjacent)};
 if(process.env.AUDIO_DETAIL)console.log('section peaks / single-sample slopes',Object.fromEntries(Object.entries({br,land,fast,stairs}).map(([k,r])=>[k,[r.peak,r.maxAdjacent]])));
 console.log(JSON.stringify(md,(k,v)=>typeof v==='number'?+v.toFixed(5):v));
 assert(bOn>.014&&bOn>brakeSil*2&&skidOn>.008&&audible>.016,'inaudible braking');assert(md.leverEvents.includes('leverOn')&&md.leverEvents.includes('leverOff'),'genuine press/release');
 assert(fv>.014&&rv>.013&&md.chainRms>.002&&md.suspensionRms>.0006&&md.midAirSuspensionRms<.0001,'stairs/real suspension do not react correctly');assert(md.midAirWindRms>.018&&md.midAirAxleRms<.0001&&md.midAirRotorRms<.0001&&md.midAirGritRms<.0001,'unloaded tires must fade cleanly in genuine air');
 assert(md.unweightRms>.006&&impact>softImpact*1.35&&softImpact>.014,'landings do not scale');assert(md.gravelFixtureRms>md.asphaltFixtureRms*10&&md.gravelFixtureRms>.012);
 assert(stereo>.003&&fastRms>.02&&md.maxNativeOutputPeak<.98&&md.maxAdjacentChange<.36);rds.push(md);
}
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'physics-foley-results.json'),JSON.stringify({method:'Real CC0 recordings decoded by native Web Audio at each output rate. Actual fixed-step BikePhysics route trace scheduled into native Web Audio, full stereo master and independent source-bus taps. Gravel vs asphalt is the explicitly substituted controlled surface fixture, not a claim of a gravel stage. No physical Android loudspeaker assessment.',sourceSha256:Object.fromEntries(['dist/audio.js','dist/assets/audio/mtb-field-bank.wav','dist/assets/audio/mtb-field-cues.js','dist/physics.js','dist/course.mjs','tests/ride-pilot.mjs'].map(p=>[p,createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex')])),highSpeedTrace:estPeak,hardLanding:hard,softLanding:light,sampleRates:rds},null,2)+'\n');
console.log('PASS physical wheel contacts, brake press/release/slip, fork unload, hard/soft touchdown, gravel, high-speed actual stereo at 44.1/48/96 kHz.');
if(process.argv.includes('--audition')){
 const src=process.env.AUDIO_V3_BASELINE;if(!src)throw Error('AUDIO_V3_BASELINE is required to make a real A/B');const {RideAudio:Old}=await import(pathToFileURL(path.resolve(src)));
 const sr=48000,parts=[[152.88,3.67],[hard.time-hard.airtime-.45,hard.airtime+1.12]],fade=Math.round(sr*.011);
 async function sequence(C,recorded=true){let A=[],B=[];
  for(const [i,[t,d]] of parts.entries()){const pre=.22,ss=await render(C,t-pre,d+pre,sr,false,null,recorded);const L=ss.L.slice(Math.round(pre*sr)),R=ss.R.slice(Math.round(pre*sr));
   for(const c of [L,R])for(let n=0;n<fade;n++){let v=.5-.5*Math.cos(Math.PI*n/fade);c[n]*=v;c[c.length-1-n]*=v}
   A.push(L);B.push(R);if(i===0){A.push(new Float32Array(Math.round(sr*.28)));B.push(new Float32Array(Math.round(sr*.28)))}
  }return [Float32Array.from(A.flatMap(x=>Array.from(x))),Float32Array.from(B.flatMap(x=>Array.from(x)))]}
 const before=await sequence(Old),synth=await sequence(RideAudio,false),after=await sequence(RideAudio);function toWav(filename,L,R){const n=L.length,b=Buffer.alloc(44+n*4);b.write('RIFF');b.writeUInt32LE(36+n*4,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*4,40);for(let i=0;i<n;i++)for(let k=0;k<2;k++)b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,(k?R:L)[i]))*32767),44+4*i+k*2);fs.writeFileSync(filename,b)}
 const scratch=process.env.AUDIO_WAV_DIR||out;fs.mkdirSync(scratch,{recursive:true});toWav(path.join(scratch,'v3-before.wav'),...before);toWav(path.join(scratch,'v4-synth.wav'),...synth);toWav(path.join(scratch,'v4-after.wav'),...after);console.log('Two real matched stereo masters:',before[0].length/sr,after[0].length/sr,'seconds each.');
}
