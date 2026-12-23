// Test taps, not a separate synth: record the actual air, split-band air and final L/R mix.
import {RideAudio} from '../dist/audio.js';import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
const {OfflineAudioContext:Default}=await import(process.env.AUDIO_QA_MODULE||'node-web-audio-api');
const bank=fs.readFileSync(new URL('../dist/assets/audio/mtb-field-bank.wav',import.meta.url));
const fixture=async(sr,kmh,shelter=false,fps=60)=>{
 const c=new Default(5,Math.round(sr*2.1),sr),a=new RideAudio({context:c});assert(await a.unlock());assert(await a.loadFieldBank(bank));
 const merge=c.createChannelMerger(5),split=c.createChannelSplitter(2);a.master.disconnect();a.master.connect(split);split.connect(merge,0,0);split.connect(merge,1,1);
 const air=a.airSide||a.air,mono=c.createGain();mono.channelCount=1;mono.channelCountMode='explicit';air.connect(mono);mono.connect(merge,0,2);
 const hi=c.createBiquadFilter();hi.type='highpass';hi.frequency.value=2200;hi.Q.value=.707;mono.connect(hi).connect(merge,0,3);
 const lo=c.createBiquadFilter();lo.type='lowpass';lo.frequency.value=300;lo.Q.value=.707;mono.connect(lo).connect(merge,0,4);merge.connect(c.destination);
 for(let i=0;i<2.1*fps;i++){const t=i/fps,v=kmh/3.6;
  a.update({s:v*t,speed:v,flowSpeed:v,clock:t,grounded:true,contact:1,surface:'asphalt',crowd:0,headRoll:.015,
  feature:shelter?{type:'tunnel'}:null,width:shelter?2.2:7,frontStrikes:0,rearStrikes:0,brake:0,pedal:0},{},1/fps,t);}
 const b=await c.startRendering(),rms=k=>{const d=b.getChannelData(k);let n=0,sum=0;for(let i=Math.floor(sr*.64);i<Math.floor(sr*2.1);i++){sum+=d[i]**2;n++;}return Math.sqrt(sum/n)};
 let peak=0,sum=0,n=0;for(let k=0;k<2;k++){let d=b.getChannelData(k);for(let i=0;i<d.length;i++){assert(Number.isFinite(d[i]));peak=Math.max(peak,Math.abs(d[i]));}}
 const L=b.getChannelData(0),R=b.getChannelData(1);for(let i=Math.floor(sr*.64);i<L.length;i++){sum+=(L[i]-R[i])**2;n++;}
 return {sr,kmh,shelter,fps,mix:rms(0),wind:rms(2),above2200:rms(3),below300:rms(4),airTrebleToBass:rms(4)?rms(3)/rms(4):0,stereoDifference:Math.sqrt(sum/n),peak};
};
const res=[];
for(const sr of [44100,48000,96000]){
 const group=[];
 for(const k of [0,25,50,80])group.push(await fixture(sr,k));
 const inside=await fixture(sr,80,true);
 assert.equal(group[0].wind,0);assert.equal(group[0].mix,0);
 assert(group[3].wind>group[2].wind*1.45 && group[2].wind>group[1].wind*1.5);
 assert(group[3].airTrebleToBass>group[1].airTrebleToBass*1.20);
 assert(inside.wind<group[3].wind*.92 && inside.wind>group[3].wind*.42);
 assert(group[3].stereoDifference>.02);
 for(const n of [...group,inside])assert(n.peak<.975);
 res.push(...group,inside);
}
const p=res.find(n=>!n.shelter&&n.kmh===80&&n.sr===48000);
for(const fps of [30,120]){const x=await fixture(48000,80,false,fps);assert(Math.abs(x.wind/p.wind-1)<.015);res.push(x);}
const out={method:'Native stereo production game graph at fixed speeds and actual loaded local CC0 bank. Air/2.2kHz HP/300Hz LP are taps, not synthetic substitute test audio. Open road vs sheltered tunnel is a controlled fixture, not a labelled physical recording.',sources:Object.fromEntries(['dist/audio.js','dist/assets/audio/mtb-field-bank.wav'].map(k=>[k,createHash('sha256').update(fs.readFileSync(new URL('../'+k,import.meta.url))).digest('hex')])),cases:res};
fs.mkdirSync(new URL('../docs/v5-qa/audio/',import.meta.url),{recursive:true});fs.writeFileSync(new URL('../docs/v5-qa/audio/wind-meter.json',import.meta.url),JSON.stringify(out,null,2)+'\n');
console.log('PASS actual air levels, stereo sound, spectral tilt, tunnel shelter, rest, clipping and 30/60/120Hz update independence at 44.1/48/96kHz.');console.log(res.filter(n=>n.sr===48000&&n.fps===60));
