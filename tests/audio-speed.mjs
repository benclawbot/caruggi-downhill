// Offline native test: actual RMS and headroom, not a physical-phone claim.
import assert from 'node:assert/strict';
import {RideAudio} from '../dist/audio.js';
const {OfflineAudioContext}=await import(process.env.AUDIO_QA_MODULE||'node-web-audio-api');
async function meter(kmh,sr){
  const c=new OfflineAudioContext(2,sr*3,sr),audio=new RideAudio({context:c});
  await audio.unlock();
  for(let i=0;i<179;i++){
    const t=i/60,speed=kmh/3.6*Math.min(1,t/.4);
    audio.update({speed,s:speed*t,clock:t,grounded:false,contact:0,surface:'asphalt',crowd:0,lands:0,crashes:0,scrapes:0},{pedal:0},1/60,t);
  }
  const a=(await c.startRendering()).getChannelData(0);
  let sq=0,peak=0,maxDiff=0,n=0;
  for(let i=1;i<a.length;i++){assert(Number.isFinite(a[i]));peak=Math.max(peak,Math.abs(a[i]));maxDiff=Math.max(maxDiff,Math.abs(a[i]-a[i-1]));if(i>sr*.9){sq+=a[i]*a[i];n++;}}
  assert(peak<.97&&maxDiff<.35,'invalid peak or discontinuity');
  return {kmh,rms:Math.sqrt(sq/n),peak,maxDiff};
}
for(const sr of [44100,48000,96000]){
 const a=await Promise.all([25,50,60,70,80,90].map(k=>meter(k,sr)));
 assert(a[5].rms>a[0].rms*1.5);
 assert(a[4].rms>a[2].rms*1.06);
 console.log(sr,JSON.stringify(a.map(m=>Object.fromEntries(Object.entries(m).map(([k,v])=>[k,+v.toFixed(4)])))));
}
