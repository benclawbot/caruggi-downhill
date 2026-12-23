import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {features,zones,length} from '../dist/course.mjs';import {Batch} from '../dist/js/mesh.js';import {addRampDetail,deckSections,addCellDetail} from '../dist/js/surface-detail.js';
const json=JSON.parse(fs.readFileSync(new URL('../docs/v5-qa/genova-surfaces.json',import.meta.url)));
const triangles=b=>[...b.b.values()].reduce((a,x)=>a+x.i.length/3,0);
const attrs=b=>{for(const[k,g]of b.b){let n=g.p.length/3;assert.ok(n>0&&g.n.length===n*3&&g.c.length===n*3&&g.uv.length===n*2,k);assert(g.p.every(Number.isFinite)&&g.n.every(Number.isFinite)&&g.uv.every(Number.isFinite)&&g.c.every(Number.isFinite));assert(g.i.every(i=>Number.isInteger(i)&&i>=0&&i<n));}};
const sha=p=>createHash('sha256').update(fs.readFileSync(new URL('../dist/'+p,import.meta.url))).digest('hex');
test('authored road and ramp artwork is collision-neutral and covers all fourteen actual sectors',()=>{
 assert.equal(json.surfaceSource,sha('js/surface-detail.js'));assert.equal(json.bankSource,sha('js/street-detail.js'));assert.equal(json.worldSource,sha('js/world.js'));
 assert.equal(sha('course.mjs'),'df763b3ca54afeb8471626302d18cae1e83fd610ce3e4f6b838819202abcd446');assert.equal(sha('physics.js'),'70a2a594100cd59e298da51a2195ba7738a0143d0ba6b5c7a6b507e05f8cfe3f');
 assert.deepEqual(json.sectors.map(x=>x.id),zones.map(x=>x.id));for(const z of json.sectors)assert(z.dressingTriangles>200,z.id);assert.equal(json.totalBoards,json.rangeBoardCounts);assert.equal(json.totalBoards,1145);
 for(const d of json.ranges){assert(d.steelTriangles>20&&d.woodTriangles>20&&d.woodBoards>12,d.id);assert(d.maxPlayingSurfaceDeltaMetres<=.012,d.id);assert(d.playingEnvelopeVertices>=110,d.id)}
});
test('all timber takeoffs, landings and banks have reproducible chunk ownership, flush heads and no boards across air gaps',()=>{
 assert.equal(deckSections.length,18);const all=new Batch;let n=addRampDetail(all,0,length),tri=triangles(all);attrs(all);
 for(const step of [37,40,83]){let count=0,t=0;for(let a=0;a<length;a+=step){const b=new Batch();count+=addRampDetail(b,a,Math.min(a+step,length));t+=triangles(b)}assert.equal(count,n);assert.equal(t,tri)}
 for(const f of features.filter(x=>Number.isFinite(x.lip))){const b=new Batch;assert.equal(addRampDetail(b,f.lip,f.gapTo),0,f.id);assert.equal(triangles(b),0,f.id)}
});
test('old-street details sit on the actual piecewise renders of banked and stepped surfaces, not a flat sea-level helper',()=>{
 const base=[[0,2,0],[2,2.5,0],[2,2,2],[0,1.2,2]],g=new Batch;addCellDetail(g,{zoneIndex:0,surface:'stone'},79,81,1,-.84,.25,base,2.2,false);attrs(g);assert(g.b.has('metal')&&g.b.has('rubber'));
 for(const[,v]of g.b){for(let i=0;i<v.p.length;i+=3){const x=v.p[i],h=v.p[i+1],z=v.p[i+2],u=x*.5,t=z*.5,roof=t<=u?2+.5*u-.5*t:2+.8*u-.8*t;assert(h-roof>0&&h-roof<.022);}}
});
