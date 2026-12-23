import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {courses} from '../dist/tour.mjs';
import {LivingCity} from '../dist/js/living-city.js';
import {cityPockets,cityPocketAt,outsideCityPockets} from '../dist/js/city-sites.js';
const max=(a,b)=>Math.max(...a.map((x,i)=>Math.abs(x-b[i])));
const readVertex=(attr,i)=>[attr.getX(i),attr.getY(i),attr.getZ(i)];
const d=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
test('four distinct sets of reserved race-day bays respect stage boundaries, preserve unoccupied rails',()=>{
 assert.deepEqual(courses.map(c=>cityPockets(c).length),[10,8,8,8]);const distinct=new Set();
 for(const c of courses){const v=cityPockets(c);distinct.add(v.map(x=>x.s).join(','));
  for(const p of v){assert(p.s>0&&p.s<c.length);assert(cityPocketAt(c,p.s,p.side));assert(!cityPocketAt(c,p.s+.01,-p.side));assert(cityPocketAt(c,p.s+p.radius+.8,p.side,.8+.0001));
   const spans=outsideCityPockets(c,p.s-10,p.s+10,p.side);assert(spans.length>=1);for(const [a,z] of spans)assert(!cityPocketAt(c,(a+z)/2,p.side));
  }}assert.equal(distinct.size,4);
});
test('deterministic animation: arms articulate on fixed shoulder/feet, flags move at their hem but not at the hoist; reduced motion does not keep animating',()=>{
 const c=courses[0],scene=new T.Scene(),world=new LivingCity({scene,course:c}),s=1680,p=cityPockets(c)[5];world.update(s,0);
 const pocket=world.active.get(p.i),attr=pocket.motion.geometry.attributes.position,still=pocket.still.geometry.attributes.position,
 staticBefore=still.array.slice(),old=attr.array.slice(),tot=pocket.motion.geometry.index.count;assert(pocket.actors.some(a=>a.job==='marshal'));assert(pocket.actors.some(a=>a.style===2));assert(pocket.actors.some(a=>a.style===0));
 const mark=(a,i)=>Array.from(a.slice(i*3,i*3+3)),f=pocket.flags[0];
 world.update(s,.51);let pin=0,hem=0,palm=0;
 for(let i=f.first;i<f.end;i++){// Each grid cell writes [u0v0,u0v1,u1v1,u1v0] independently.
  const col=Math.floor((i-f.first)/20),local=(i-f.first)%4;if(col===0&&(local===0||local===1))pin=Math.max(pin,d(mark(old,i),readVertex(attr,i)));if(col===9&&(local===2||local===3))hem=Math.max(hem,d(mark(old,i),readVertex(attr,i)));
 }
 for(const part of pocket.rig)if(part.part===2)palm=Math.max(palm,d(mark(old,part.start),readVertex(attr,part.start)));
 assert.equal(pin,0);assert(hem>.09,'cloth free edge should move more than nine centimetres');assert(palm>.10,'real gestures need visible hand travel');assert.deepEqual(still.array,staticBefore);assert.equal(pocket.motion.geometry.index.count,tot);
 world.update(s,0);assert.deepEqual(attr.array,old,'rewind returns exactly to earlier pose');
 world.update(s,1,{reducedMotion:true});const stillPose=attr.array.slice();world.update(s,2.2,{reducedMotion:true});assert.deepEqual(attr.array,stillPose);
 world.update(s,3.4,{reducedMotion:false});assert.notDeepEqual(attr.array,stillPose);
 world.dispose();assert.equal(scene.children.length,0);
});
test('actual stage samplers: all static and moving race-day geometry stays outside the modeled road in all 34 bays',()=>{
 let minimum=Infinity;
 for(const course of courses){const world=new LivingCity({scene:new T.Scene(),course});
  for(const p of cityPockets(course)){const samples=[];for(let s=p.s-8;s<=p.s+8;s+=.25)samples.push(course.sample(Math.max(0,Math.min(course.length,s))));
   function probe(a){
    for(let k=0;k<a.length;k+=3){const x=a[k],z=a[k+2];let best=Infinity,q;for(const v of samples){let dx=x-v.x,dz=z-v.z,w=dx*dx+dz*dz;if(w<best){best=w;q=v;}}
     const clearance=(x-q.x)*q.rx*p.side+(z-q.z)*q.rz*p.side-q.width*.5;
     minimum=Math.min(minimum,clearance);assert(clearance>.16,course.id+' pocket '+p.i+' margin '+clearance);
    }
   }
   for(const t of [0,.54,1.22,2.78]){world.update(p.s,t);const a=world.active.get(p.i);if(t===0)probe(a.still.geometry.attributes.position.array);probe(a.motion.geometry.attributes.position.array);
    for(const m of [a.still,a.motion]){const g=m.geometry;assert(g.index.array.every(v=>v<g.attributes.position.count));assert(g.attributes.position.array.every(Number.isFinite));assert(g.attributes.normal.array.every(Number.isFinite));}}
  }world.dispose();
 }
 assert(minimum>.16);
});
test('streaming leaves the distant world untouched; compact tiers never exceed eight people / four draws; quality switch and disposal free GPU geometry',()=>{
 for(const c of courses){const scene=new T.Scene(),world=new LivingCity({scene,course:c,compact:true});let maxP=0,peak=0;
  for(let s=0;s<=c.length;s+=8){world.update(s,s/15);const q=world.stats();maxP=Math.max(maxP,q.people);peak=Math.max(peak,q.triangles);assert(q.drawCalls<=4);assert.equal(scene.children.length,q.pockets);}
  assert(maxP>3&&maxP<=8);assert(peak<14500);
  const site=cityPockets(c)[0];world.update(site.s,5);const before=[...world.active.values()];let frees=0;for(const a of before)for(const m of [a.still,a.motion])m.geometry.addEventListener('dispose',()=>frees++);
  world.update(site.s,5.3,{compact:false});assert.equal(frees,before.length*2);assert(scene.children.every(x=>!before.some(a=>a.group===x)));world.clear();assert.equal(world.active.size,0);assert.equal(scene.children.length,0);world.dispose();
 }
});
