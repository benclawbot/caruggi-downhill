import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {course as genoa} from '../dist/course.mjs';
import {courses,course,length,getCourse,setActiveCourse,sampleCourse,coursePoint} from '../dist/tour.mjs';
import {CHUNK,buildChunk} from '../dist/js/world.js';
import {tourSkyline} from '../dist/js/tour-world.js';
import * as T from '../dist/vendor/three.module.min.js';
import {rideCourse} from '../tools/audit-tour-v5.mjs';
const proof=JSON.parse(fs.readFileSync(new URL('../docs/v5-qa/tour-audit.json',import.meta.url)));
const specs=[['valparaiso',1520,216,9,5],['taxco',1280,181,9,4],['lisbon',1400,122,10,4]];
const sum=a=>a.reduce((x,y)=>x+y,0),sha=f=>createHash('sha256').update(fs.readFileSync(new URL('../dist/'+f,import.meta.url))).digest('hex');
test('the registry points rendering at each independently authored route without touching the original sampler or identity',()=>{
 assert.equal(courses.length,4);assert.equal(courses[0].id,genoa.id);assert.equal(courses[0].sample,genoa.sample);assert.equal(courses[0].point,genoa.point);
 try{for(const [id,len,drop,zones,jumps] of specs){const c=getCourse(id);assert.equal(setActiveCourse(id),c);assert.equal(course,c);assert.equal(length,len);assert.equal(c.verticalDrop,drop);assert.equal(c.zones.length,zones);assert.equal(c.features.filter(f=>Number.isFinite(f.lip)).length,jumps);
 assert.equal(c.samples.length,len+1);assert(c.samples[0].y-c.samples.at(-1).y-drop<1e-8);
 assert.deepEqual(sampleCourse(-7),c.sample(0));assert.deepEqual(sampleCourse(len+16),c.sample(len));
 for(let s=0;s<=len;s+=7.32){const v=c.sample(s),p=coursePoint(s,-1.22,.45);assert(v.width>2.5&&v.width<9.1);assert(Math.abs(Math.hypot(v.tx,v.ty,v.tz)-1)<.0001);assert(Math.abs(Math.hypot(v.rx,v.rz)-1)<1e-6);
  assert(Math.abs(p.y-(v.y+1.22*Math.tan(v.bank)+.45))<1e-7);assert(Number.isFinite(v.curvature)&&Number.isFinite(v.heading));assert.deepEqual(p,c.point(s,-1.22,.45))}
 const distance=sum(c.samples.slice(1).map((p,i)=>{const v=c.samples[i];return Math.hypot(p.x-v.x,p.y-v.y,p.z-v.z)}));assert(Math.abs(distance-c.length)<1.35,id+' ground-arc length drift');
 }assert.equal(getCourse('unknown'),null);assert.throws(()=>setActiveCourse('unknown'),RangeError);assert.equal(course.id,'lisbon')}
 finally{setActiveCourse(genoa.id)}
});
test('terrain and track change what the rider actually rides, not just scenery colors',()=>{
 const [v,t,l]=specs.map(([id])=>getCourse(id));const count=(c,k)=>c.samples.filter(q=>q.surface===k).length,bend=c=>Math.max(...c.samples.map(q=>Math.abs(q.curvature)));
 assert(count(v,'stairs')>count(t,'stairs')*1.75);assert(count(t,'cobble')>count(v,'cobble')*3);
 assert(bend(t)>bend(v)*1.75);assert(v.verticalDrop/v.length>l.verticalDrop/l.length*1.5);
 assert(new Set([v,t,l].map(c=>c.samples.at(-1).x.toFixed())).size===3);
 assert.deepEqual(proof.routes.map(r=>r.id),[v.id,t.id,l.id]);for(const [f,v] of Object.entries(proof.fingerprint))assert.equal(sha(f),v,'Refresh active V5 tour proof for '+f);
 for(const r of proof.routes){
  assert.equal(r.clearanceProbes,r.length*6);assert.equal(r.closedFailures,0);assert.equal(r.badNormals,0);assert.equal(r.collapsed,0);assert.equal(r.hits,0);assert(r.nearBuildings>160);assert(r.landmarkOrSkyline>1000);assert(r.apertures>1000);assert(r.peakChunk<14100);assert(r.skyTriangles<86000);assert(r.materials.includes('foliage')&&r.materials.includes('rubble_wall'));
 }
 assert(proof.routes[0].materials.includes('tourSheet')&&proof.routes[0].materials.includes('tourMural'));
 assert(proof.routes[1].materials.includes('tourEmpedrado'));assert(proof.routes[2].materials.includes('tourAzulejo')&&proof.routes[2].materials.includes('tourCalcada'));
});
test('all three downhill routes finish with normal steer/brake at both 120 and 30 Hz, with spot-on deterministic baseline traces',()=>{
 for(const [id,,,zones,jumps] of specs){const c=getCourse(id),r=proof.routes.find(x=>x.id===id);for(const [i,[hz,assisted]] of [[120,false],[30,true]].entries()){const fresh=rideCourse(c,hz,assisted);
 assert.deepEqual(fresh,r.coursePhysics[i]);assert(fresh.finish);assert.equal(fresh.crashes,0);assert.equal(fresh.wallBrushes,0);
 assert.equal(fresh.landings,jumps);assert.equal(fresh.checkpoints,zones-1);assert(fresh.peakAirtime>.65);assert(fresh.stairsSamples>150)}}
});
test('rays through the former voids meet a solid hillside, from either sidewalk through the second row of parcels',()=>{
 const M=new T.MeshBasicMaterial({side:T.DoubleSide}),mats=new Proxy({},{get:()=>M});const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
 try{for(const [id,stations] of [['valparaiso',[449]],['taxco',[491,1224]],['lisbon',[772]]]){
  const c=setActiveCourse(id),sky=tourSkyline(c,mats);sky.updateMatrixWorld();for(const s of stations){
   const group=new T.Group;for(let j=-1;j<=1;j++)group.add(buildChunk(Math.floor(s/CHUNK)+j,mats));group.updateMatrixWorld();const solids=[];for(const top of [sky,group])top.traverse(o=>{if(o.isMesh&&['flagstone','dirt','rubble_wall','stone','glass'].includes(o.name))solids.push(o)});
   const q=c.sample(s);for(const side of [-1,1])for(const margin of [3.7,6.5,10.1,19.4]){let lateral=side*(q.width*.5+margin);const p=c.point(s,lateral,29);ray.set(new T.Vector3(p.x,p.y,p.z),down);ray.far=60;assert(ray.intersectObjects(solids,false).length>0,id+' at '+s+' lateral '+lateral)}
   group.traverse(o=>o.geometry?.dispose())
  }sky.traverse(o=>o.geometry?.dispose())
 }}finally{setActiveCourse(genoa.id);M.dispose()}
});
