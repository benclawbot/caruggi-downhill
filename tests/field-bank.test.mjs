// Dependency-free release gates for actual local audio assets, licensing and splice quality.
import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import fs from 'node:fs';
import {FIELD_SR,FIELD_FRAMES,FIELD_HASH,FIELD_CUES} from '../dist/assets/audio/mtb-field-cues.js';
const dir=new URL('../dist/assets/audio/',import.meta.url),bytes=fs.readFileSync(new URL('mtb-field-bank.wav',dir)),credits=JSON.parse(fs.readFileSync(new URL('CREDITS.json',dir)));
test('ten named CC0 recordings, exact source URLs and crops resolve to one mobile-sized same-origin PCM asset',()=>{
 assert.equal(credits.sources.length,10);assert.equal(credits.edits.length,Object.keys(FIELD_CUES).length);assert.equal(credits.edits.length,18);assert.equal(credits.sha256,FIELD_HASH);assert.equal(createHash('sha256').update(bytes).digest('hex'),FIELD_HASH);
 assert.equal(bytes.readUInt16LE(20),1);assert.equal(bytes.readUInt16LE(22),1);assert.equal(bytes.readUInt16LE(34),16);assert.equal(bytes.readUInt32LE(24),FIELD_SR);assert.equal(bytes.length,44+FIELD_FRAMES*2);assert(bytes.length<600000);
 assert.equal(new Set(credits.sources.map(a=>a.id)).size,10);
 for(const a of credits.sources){assert.equal(a.license,'CC0 1.0 Universal');assert.match(a.source,/^https:\/\/(?:freesound.org\/people\/|bigsoundbank.com\/)/);assert.match(a.download,/^(?:https:\/\/bigsoundbank.com\/UPLOAD\/bwf-en\/\d+\.wav|https:\/\/cdn.freesound.org\/previews\/\d+\/\d+_\d+-hq\.mp3)$/);assert.match(a.sourceSha256,/^[a-f0-9]{64}$/)}
 let prev=0;
 for(const e of credits.edits){const [i,n]=FIELD_CUES[e.cue];assert(i>=prev&&n===e.storedFrames&&i+n<=FIELD_FRAMES);assert(credits.sources.some(a=>a.id===e.recording));assert(e.peak<.925&&e.rms>.07);prev=i+n}
});
test('six natural loop splices with no anomalous seam; twelve shot envelopes start and end in digital silence',()=>{
 const rd=i=>bytes.readInt16LE(44+i*2)/32768;let lp=0,sh=0;
 for(const e of credits.edits){const [off,n]=FIELD_CUES[e.cue];if(e.loopCrosslapSeconds){lp++;const edges=[];for(let i=1;i<n;i++)edges.push(Math.abs(rd(off+i)-rd(off+i-1)));edges.sort((a,b)=>a-b);const seam=Math.abs(rd(off)-rd(off+n-1));assert(seam<Math.max(.006,edges[Math.floor(edges.length*.999)]*1.3),e.cue+' real loop cut jumps '+seam)}else{sh++;assert.equal(rd(off),0,e.cue);assert.equal(rd(off+n-1),0,e.cue)}}
 assert.equal(lp,6);assert.equal(sh,12)
});
