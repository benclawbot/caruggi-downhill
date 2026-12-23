/**
 * Procedural sound regression, native OfflineAudioContext, NOT a hardware or
 * Android autoplay test. Optional QA dependency: node-web-audio-api@2.3.0.
 * Install it in your test environment. Shipped game has NO runtime dependencies.
 * Alternative: AUDIO_QA_MODULE=/absolute/path/to/node-web-audio-api/index.js node tests/audio.mjs
 */
import assert from 'node:assert/strict';
import {RideAudio} from '../dist/audio.js';
const {OfflineAudioContext}=await import(process.env.AUDIO_QA_MODULE||'node-web-audio-api');
const energy=(d,sr,a,b)=>{let e=0,lo=Math.round(a*sr),hi=Math.round(b*sr);for(let i=lo;i<hi;i++)e+=d[i]*d[i];return Math.sqrt(e/(hi-lo));};
const diff=(x,y,sr,a,b)=>{let e=0,lo=Math.round(a*sr),hi=Math.round(b*sr);for(let i=lo;i<hi;i++)e+=(x[i]-y[i])**2;return Math.sqrt(e/(hi-lo));};
async function render(sr,{stairs=true,impact=true,mute=false}={}){
 const len=5.2,c=new OfflineAudioContext(2,Math.round(sr*len),sr),a=new RideAudio({context:c});
 assert(await a.unlock(),'native graph must initialize');
 for(let i=0;i<52*6;i++){
  const t=i/60,m=t<.4?0:Math.min(13,(t-.4)*17),air=t>2.8&&t<3.6;
  if(mute&&i===240){a.enabled=false;a._masterLevel(t);}
  const st={speed:m,clock:t,contact:air?0:1,grounded:!air,pedal:0,brake:t>4.36?.4:0,slip:0,
   surface:t>1.6&&t<2.8&&stairs?'stairs':'asphalt',crowd:0,treadSpacing:.395,
   lands:t>=3.6&&impact?1:0,crashes:0,scrapes:0,lastLandingSpeed:6.8,width:3.2};
  a.update(st,{},1/60,t);
 }
 const r=await c.startRendering();return [r.getChannelData(0).slice(),r.getChannelData(1).slice()];
}
for(const sr of [44100,48000,96000]){
 const [x,y]=await render(sr),[plain]=await render(sr,{stairs:false,impact:false}),[muted]=await render(sr,{mute:true});
 let peak=0,der=0,sd=0;
 for(let i=1;i<x.length;i++){assert(Number.isFinite(x[i]));peak=Math.max(peak,Math.abs(x[i]));der=Math.max(der,Math.abs(x[i]-x[i-1]));sd+=(x[i]-y[i])**2;}
 const m={sampleRate:sr,peak,maxAdjacentChange:der,idleRms:energy(x,sr,.05,.32),roadRms:energy(x,sr,1.2,1.5),stairsRms:energy(x,sr,2.2,2.55),airWindRms:energy(x,sr,3.18,3.48),impactRms:energy(x,sr,3.61,3.76),stereoDifferenceRms:Math.sqrt(sd/x.length),
 stairAB:diff(x,plain,sr,2.20,2.34),landingAB:diff(x,plain,sr,3.61,3.74),mutedRms:energy(muted,sr,4.8,5.1)};
 console.log(JSON.stringify(m,(k,v)=>typeof v==='number'?+v.toFixed(6):v));
 assert(m.idleRms<1e-8&&m.roadRms>.010&&m.airWindRms>.007,'moving wind and tires, genuine resting silence');
 assert(m.peak<.97&&m.maxAdjacentChange<.24,'headroom and no full-scale clicks');
 assert(m.stereoDifferenceRms>.002,'stereo movement');assert(m.stairAB>.012&&m.landingAB>.03,'stairs and landing must change actual signal, not just UI state');
 assert(m.mutedRms<.00005,'quiet after fade mute');
}
console.log('PASS real native stereo render at 44.1/48/96 kHz, A/B surface and landing, air, quiet rest/mute, no clipping. No physical playback claim.');
