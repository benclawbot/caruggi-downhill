// Render the shipped Web Audio graph on the actual replay timestamps from a native capture.
// Optional native dev dependency: node-web-audio-api@2.3.0; never needed by the web game.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {RideAudio} from '../../dist/audio.js';
import {brakeTrace} from './brake-trace.mjs';
import {BikePhysics,FIXED_STEP} from '../../dist/physics.js';
import {getCourse} from '../../dist/tour.mjs';
import {testRider} from '../../tests/ride-pilot.mjs';
const {OfflineAudioContext}=await import(process.env.AUDIO_QA_MODULE||'node-web-audio-api');
const [statsFile,wavFile,fpsText='24']=process.argv.slice(2),fps=Number(fpsText);
const stats=JSON.parse(fs.readFileSync(statsFile)),rows=stats.reports;
if(!rows?.length||!rows[0].tag.startsWith('frame-')||!(fps>0))throw Error('needs native continuous replay frames');
const course=getCourse(stats.courseId||'genova-righi-zecca');if(!course)throw Error('unknown source course '+stats.courseId);
const sr=48000,b=new BikePhysics(course),start=rows[0].clock,pre=Math.min(.6,start),duration=rows.length/fps;
const ctx=new OfflineAudioContext(2,Math.ceil((duration+pre)*sr),sr),audio=new RideAudio({context:ctx});
if(!await audio.unlock())throw Error('native graph failed');
const proof=stats.proofPilot?.name==='brakeTrace'?stats.proofPilot:null;
let bankReceipt=null;
{const wav=new URL('../../dist/assets/audio/mtb-field-bank.wav',import.meta.url);if(!fs.existsSync(wav)||!audio.loadFieldBank)throw Error('CC0 field bank and decoder are required before final mux');const bytes=fs.readFileSync(wav);await audio.loadFieldBank(bytes);if(audio.fieldStatus?.state!=='ready')throw Error('field recordings did not decode');bankReceipt={sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,status:audio.fieldStatus.state};}
const inputs=b=>proof&&b.state.clock>=proof.startClock-1e-7?brakeTrace(b,Math.max(0,b.state.clock-proof.startClock)):testRider(b);
function stepTo(clock){while(!b.state.finished&&b.state.clock<clock-FIXED_STEP*.5)b.update(FIXED_STEP,inputs(b))}
{const v=new BikePhysics(course);for(const [i,row] of rows.entries()){if(!Number.isFinite(row.clock)||!Number.isFinite(row.simulationStation)||Math.abs(row.clock-(start+i/fps))>FIXED_STEP*.64)throw Error('Irregular/re-timed footage needs decoded replay timing, not a realtime sound mux: '+row.tag);while(!v.state.finished&&v.state.clock<row.clock-FIXED_STEP*.5)v.update(FIXED_STEP,inputs(v));if((Number.isFinite(row.brake?.pressure)&&Math.abs(v.state.brake-row.brake.pressure)>.00001)||Math.abs(v.state.s-row.simulationStation)>.0001||Math.abs(v.state.speed-row.speedMps)>.00001)throw Error('audio replay diverged from rendered frame '+row.tag);}}
for(let i=0;i<Math.ceil((duration+pre)*60);i++){let t=i/60;stepTo(start-pre+t);audio.update(b.state,inputs(b),1/60,t)}
const render=await ctx.startRendering(),channels=[render.getChannelData(0),render.getChannelData(1)];
const offset=Math.round(pre*sr),N=Math.round(duration*sr);let bytes=Buffer.alloc(44+N*4);
bytes.write('RIFF');bytes.writeUInt32LE(bytes.length-8,4);bytes.write('WAVEfmt ',8);bytes.writeUInt32LE(16,16);bytes.writeUInt16LE(1,20);bytes.writeUInt16LE(2,22);bytes.writeUInt32LE(sr,24);bytes.writeUInt32LE(sr*4,28);bytes.writeUInt16LE(4,32);bytes.writeUInt16LE(16,34);bytes.write('data',36);bytes.writeUInt32LE(N*4,40);
let peak=0,ss=0;
for(let i=0;i<N;i++)for(let ch=0;ch<2;ch++){let x=channels[ch][i+offset];if(!Number.isFinite(x))throw Error('bad output sample');peak=Math.max(peak,Math.abs(x));ss+=x*x;bytes.writeInt16LE(Math.round(Math.max(-1,Math.min(1,x))*32767),44+(i*2+ch)*2);}
const rms=Math.sqrt(ss/(2*N));if(peak>.999||rms<.001)throw Error('clipped or silent soundtrack');fs.writeFileSync(wavFile,bytes);console.log(JSON.stringify({duration,peak,rms,sr,channels:2,matchedFrames:rows.length,course:course.id,fieldBank:bankReceipt,realGameAudio:true,firstSpeedKmh:rows[0].speedMps*3.6,lastSpeedKmh:rows.at(-1).speedMps*3.6}));
