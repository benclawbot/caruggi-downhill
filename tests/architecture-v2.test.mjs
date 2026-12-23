import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Batch,rand} from '../dist/js/mesh.js';
import {addStreetBuilding} from '../dist/js/building-kit.js';
import {addStreetDetail,replacesStreetBlock,edgeSets} from '../dist/js/street-detail.js';
import {sampleCourse,length} from '../dist/course.mjs';
const tris=b=>[...b.b.values()].reduce((n,g)=>n+g.i.length/3,0);
const data=[];for(let s=0;s<length;s+=40){const b=new Batch;addStreetDetail(b,s,s+40);if(b.b.size)data.push([s,b]);}
const check=b=>{for(const [k,g] of b.b){let n=g.p.length/3;assert.equal(g.n.length,3*n);assert.equal(g.c.length,3*n);assert.equal(g.uv.length,2*n);for(const arr of [g.n,g.p,g.uv,g.c])assert.ok(arr.every(Number.isFinite),k);assert.ok(g.i.every(i=>Number.isInteger(i)&&i>=0&&i<n),k)}};
test('bounded 40m chunks share 18 original asymmetric architectural ranges and do not drop or double-build parcels',()=>{
 let full=new Batch;addStreetDetail(full,0,length);const one=tris(full),split=data.reduce((n,[,b])=>n+tris(b),0);assert.equal(one,split);
 assert.equal(edgeSets.length,18);const altered=edgeSets.reduce((n,[a,z])=>n+z-a,0);assert(altered>690);
 for(const [a,z,k] of edgeSets)assert(replacesStreetBlock((a+z)/2,k));for(const [s,b] of data){check(b);assert(tris(b)<16000,`chunk ${s} triangles ${tris(b)}`)}assert(one>18000&&one<110000,one+' extra triangles');
});
test('authored buildings have apertures behind real wall holes, angled shutter leaves, distinct sills and a narrow mobile geometry bound',()=>{
 for(const [a,z,l,zone] of [[118,127,2.3,'creuza'],[784,792.4,3.1,'residential'],[1593,1603,3.0,'caruggi'],[2126,2136,4.7,'finish']]){
  const b=new Batch,side=-1;addStreetBuilding(b,a,z,side,l,zone);check(b);const ids=[...b.b.keys()];
  for(const k of ['door','window_inset','painted_shutter','wood','metal','roof'])assert(ids.includes(k),zone+' '+k);
  assert(tris(b)>430&&tris(b)<2700,`${zone} ${tris(b)}`);
  let min=1e9,max=-1e9;const qa=sampleCourse((a+z)/2);
  for(const [slot,g] of b.b){if(!['window','door','window_inset','painted_shutter'].includes(slot))continue;
   for(let j=0;j<g.p.length;j+=3){const x=g.p[j]-qa.x,zx=g.p[j+2]-qa.z,d=(x*qa.rx+zx*qa.rz)*side-l;min=Math.min(min,d);max=Math.max(max,d);}}
  assert(max-min>.38,'open aperture and shutters must straddle street-side wall with real depth');
 }
});
test('all near-field landmark additions respect a handlebar envelope except functional thin ramp deck and buried footway',()=>{
 let min=1e8,samples=0;
 for(const [s,b] of data){const buf=[];for(let t=Math.max(0,s-17);t<=Math.min(length,s+57);t+=.4)buf.push(sampleCourse(t));
  for(const [k,g] of b.b){const v=g.p;for(let i=0;i<v.length;i+=3){const xx=v[i],yy=v[i+1],zz=v[i+2];let near=1e9,p;
   for(const c of buf){const d=(xx-c.x)**2+(zz-c.z)**2;if(d<near){near=d;p=c}}
   const ds=((xx-p.x)*p.tx+(zz-p.z)*p.tz)/(p.tx*p.tx+p.tz*p.tz);p=sampleCourse(p.s+Math.max(-.4,Math.min(.4,ds)));
   const l=(xx-p.x)*p.rx+(zz-p.z)*p.rz,h=yy-p.y+l*Math.tan(p.bank),clear=Math.abs(l)-p.width*.5;
   const deck=p.s>=420&&p.s<460&&(k==='wood'||k==='metal')&&h<.041;
   if(!deck&&h>.046&&h<2.35){min=Math.min(min,clear);if(clear<-.125)assert.fail(`${k} touches riding envelope at ${p.s.toFixed(2)} height ${h.toFixed(2)} edge ${clear.toFixed(2)}`)}
   samples++;
  }}
 }
 assert(samples>33000&&min>-.125,samples+' vertices, minimum margin '+min);
});


test('current end-to-end facade QA covers all sectors, the deliberately open gardens and the narrowest shuttered alley',()=>{
 const r=JSON.parse(readFileSync(new URL('../docs/v5-qa/genova-architecture.json',import.meta.url)));
 for(const [name,expected] of Object.entries(r.fingerprint))assert.equal(createHash('sha256').update(readFileSync(new URL('../dist/'+name,import.meta.url))).digest('hex'),expected,'geometry changed; rerun node tools/audit_course_buildings.mjs docs/v5-qa/genova-architecture.json');
 assert.equal(r.perSector.length,14);assert.equal(r.perSector.filter(s=>s.buildings===0).map(s=>s.id).join(','),'pratone');
 assert(r.totals.buildings>=230&&r.totals.openings>=2000&&r.totals.shutters>=4000&&r.totals.tiltedPanels>=200&&r.totals.balconies>=190);
 assert(r.qualifiedSections>=30000);for(const s of r.perSector.filter(s=>s.buildings))assert.ok(s.minFacadeMargin.metres>.32, s.id+': '+s.minFacadeMargin.metres);
 for(const k of ['painted_shutter','window_inset','plaster_spalled','rubble_wall','creuza_lane','stair_nose','plywood'])assert.ok(r.allSceneSlots.includes(k),k+' must be used by an actual scene, not just preloaded');
 assert(r.largestChunk.triangles<18000&&r.largestChunk.drawGroups<=24);
});
