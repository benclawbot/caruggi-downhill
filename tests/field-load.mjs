// Actual same-origin bytes + native Web Audio. No physical speaker, browser shell or third-party API.
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import http from 'node:http';import vm from 'node:vm';import path from 'node:path';import {fileURLToPath} from 'node:url';
const {OfflineAudioContext}=await import(process.env.AUDIO_QA_MODULE||'node-web-audio-api');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../dist');
let requests=0,drop=false,held=[],release=false;
const serv=http.createServer(async(req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname==='/assets/audio/mtb-field-bank.wav'){requests++;assert(u.searchParams.get('v')?.length===12);if(drop){res.writeHead(404);res.end();return}if(!release)await new Promise(r=>held.push(r));}try{const data=await fs.readFile(root+u.pathname);res.writeHead(200,{'Content-Type':u.pathname.endsWith('.wav')?'audio/wav':'text/javascript'});res.end(data)}catch{res.writeHead(404);res.end()}});
await new Promise(r=>serv.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+serv.address().port;
try{
 const box=vm.createContext({URL,fetch,console,Float32Array,Float64Array,Uint8Array,Int16Array,ArrayBuffer}),map={};
 async function module(u){if(map[u])return map[u];const res=await fetch(u);assert(res.ok);const mod=new vm.SourceTextModule(await res.text(),{context:box,identifier:u,initializeImportMeta(m){m.url=u}});map[u]=mod;return mod;}
 const m=await module(origin+'/audio.js');await m.link((spec,prev)=>module(new URL(spec,prev.identifier).href));await m.evaluate();const A=m.namespace.RideAudio;
 const ctx=()=>new OfflineAudioContext(2,48000,48000),state={speed:11,contact:1,grounded:true,brake:.72,slip:.1,pedal:0,surface:'asphalt',frontStrikes:0,rearStrikes:0,crowd:0};
 const a=new A({context:ctx()});assert(await a.unlock());assert(a.ready&&!a._field&&a.fieldStatus.state==='loading','Audio unlock was blocked by loading');
 while(!held.length)await new Promise(r=>setTimeout(r,2));const pending=a.loadFieldBank();
 release=true;held.forEach(r=>r());assert(await pending);assert(a.fieldStatus.state==='ready'&&a.fieldStatus.cueCount===18);const alive=a._sources.length;await a.unlock();await a.loadFieldBank();assert(a._sources.length===alive&&requests===1,'Do not fetch/decode/start the samples twice');
 for(let i=0;i<60;i++)a.update({...state,clock:i/60,s:i*11/60},{},1/60,i/60);
 const b=await a.context.startRendering();const rms=x=>Math.sqrt(x.reduce((v,n)=>v+n*n,0)/x.length);assert(rms(b.getChannelData(0))>.025);
 drop=true;const c=new A({context:ctx()});assert(await c.unlock());assert.equal(await c.loadFieldBank(),false);assert(c.fieldStatus.state==='fallback'&&/404/.test(c.fieldStatus.error));for(let i=0;i<60;i++)c.update({...state,clock:i/60,s:i*11/60},{},1/60,i/60);
 const f=await c.context.startRendering();assert(rms(f.getChannelData(0))>.025,'Fallback is silent');let dif=0;for(let i=0;i<b.length;i++)dif+=(b.getChannelData(0)[i]-f.getChannelData(0)[i])**2;dif=Math.sqrt(dif/b.length);assert(dif>.03,'Samples failed to change actual output');
 console.log(JSON.stringify({passed:true,method:'actual shipped ESM with HTTP origin, native OfflineAudioContext + actual PCM decode; not a physical browser/handset',sampleRequestsSuccessful:1,samplesDecoded:a.fieldStatus.cueCount,fallback:c.fieldStatus.error,loadedRms:rms(b.getChannelData(0)),fallbackRms:rms(f.getChannelData(0)),loadedVsFallbackDifferenceRms:dif,initialAudioUnlockedBeforeNetworkResponse:true}));
}finally{await new Promise(r=>serv.close(r));}
