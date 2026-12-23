import test from 'node:test';import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.min.js';
import {RaceVisual,cinemaPose} from '../dist/js/ghost-replay.js';
import {course} from '../dist/course.mjs';
import {recordedRace,raceAtStation,replayAtBest} from './race-v5-fixture.mjs';
import {sampleRun} from '../dist/js/race-history.js';
const q=s=>course.sample(s),point=(s,l,h)=>{const p=course.point(s,l,h);return [p.x,p.y,p.z]},base={x:0,y:0,z:0,pitch:0,yaw:0,roll:0,fov:78,reset:false},race=recordedRace(course);
test('Visible PB is an actual non-colliding bike/rider ahead of the player, with physical scale, no per-frame model uploads and close/start occlusion protection',()=>{
 const s=new THREE.Scene(),v=new RaceVisual(s),a=raceAtStation(recordedRace(course,{delay:.68}).run,race.run,770);
 assert.equal(s.children.length,0);v.set({ghost:a.ghost});assert.equal(v.apply(base,a.player,'ride',q,point),base);const model=v.model,root=model.root;assert(root.visible);assert.equal(v.kind,'ghost');assert(v.holo.transparent&&!v.holo.depthWrite);assert.equal(root.children.length,4);assert(Math.abs(root.position.y-a.ghost.y)<1e-6);
 const p=point(a.ghost.s,a.ghost.lateral,0);assert(Math.abs(root.position.x-p[0])<1e-6);const uuids=root.children.map(m=>m.geometry.uuid);v.apply(base,a.player,'ride',q,point);assert.deepEqual(uuids,root.children.map(m=>m.geometry.uuid));
 const own=sampleRun(race.run,15);v.set({ghost:own});v.apply(base,own,'ride',q,point);assert(!root.visible);v.set(null);assert(!root.visible);const n=root.children.reduce((n,m)=>n+m.geometry.index.count/3,0);assert(n>900&&n<4300,'triangle count '+n);v.dispose();assert.equal(s.children.length,0)
});
test('Three cinematic angles look at recorded rider, use different real vantage points and never modify live simulation',()=>{
 const v=new RaceVisual(new THREE.Scene()),poses=[];for(const angle of ['chase','trackside','front']){const f=replayAtBest(race.run,angle),orig=structuredClone(f.state);v.set({replay:f});const p=v.apply(base,f.state,'replay',q,point);poses.push(p);assert(v.model.root.visible&&v.kind==='replay');assert.equal(v.model.frame.material,v.ink);assert.deepEqual(orig,f.state);const camera=new THREE.PerspectiveCamera(p.fov,16/9,.035,250);camera.position.set(p.x,p.y,p.z);camera.rotation.set(p.pitch,-p.yaw,p.roll,'YXZ');camera.updateMatrixWorld();const xz=point(f.state.s,f.state.lateral,0),v3=new THREE.Vector3(xz[0],f.state.y+.94,xz[2]).project(camera);assert(Math.abs(v3.x)<.001&&Math.abs(v3.y)<.001&&v3.z>0&&v3.z<1);assert(p.fov>40&&p.fov<87); }
 for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)assert(Math.hypot(poses[i].x-poses[j].x,poses[i].y-poses[j].y,poses[i].z-poses[j].z)>1);
 const m=v.model,bb=new THREE.Box3().setFromObject(m.root);assert(bb.max.y-bb.min.y>1.2&&bb.max.y-bb.min.y<2.0);
 v.set(null);v.dispose();
});
test('Replay cameras stay finite and clear of ground across the real route incl narrow tunnel and jumps',()=>{
 for(let time=0;time<race.run.time;time+=.75){const state=sampleRun(race.run,time);for(const angle of ['chase','trackside','front']){const a=cinemaPose(base,state,{angle},q,point);for(const key of ['x','y','z','pitch','yaw','roll','fov'])assert(Number.isFinite(a[key]));const sweep=[...Array(41)].map((v,i)=>q(Math.max(0,Math.min(course.length,state.s+i*.5-10))));const near=sweep.reduce((b,v)=>Math.hypot(a.x-v.x,a.z-v.z)<Math.hypot(a.x-b.x,a.z-b.z)?v:b);assert(a.y>near.y-.25,'camera below terrain at '+state.s);}}});
