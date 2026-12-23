import test from 'node:test';import assert from 'node:assert/strict';
import {HelmetRig} from '../dist/js/helmet.js';
const qAt=s=>({s,x:0,y:-.085*s,z:-s,width:3.1,heading:0,bank:0,surface:'stairs',material:'creuza'});
const point=(s,l=0,h=0)=>[l,-s*.085+h,-s],base={s:12,y:-1.02,clock:1,speed:0,headingError:0,grounded:true};
test('parked camera remains still; no free-running shake or FOV pulse',()=>{const rig=new HelmetRig(),x={...rig.step(base,1/60,'ride',1,16/9,qAt,point)};for(let i=0;i<240;i++){const p=rig.step({...base,clock:base.clock+i/60},1/60,'ride',1,16/9,qAt,point);for(const k of ['x','y','z','yaw','pitch','roll','fov'])assert(Math.abs(x[k]-p[k])<1e-9,k)}});
test('helmet attitude is independent of the chassis; reduced motion neither rolls nor widens FOV',()=>{for(const motion of [0,1]){const rig=new HelmetRig();let p;
 for(let i=0;i<90;i++){const s=12+i*.23;p=rig.step({...base,s,y:-s*.085,clock:i/60,speed:21,flowSpeed:21,bikeRoll:.64,bodyRoll:.4,headRoll:.126},1/60,'ride',motion,16/9,qAt,point)}
 assert.equal(p.bikeRoll,.64);assert(Math.abs(p.roll)<.23);if(!motion){assert.equal(p.roll,0);assert.equal(p.fov,77.5)}else{assert(p.roll<-.14);assert(p.fov>83&&p.fov<85)}
}});
test('camera position comes from the actual rider and clears altitude cuts without a long spring',()=>{const r=new HelmetRig(),p=r.step({...base,lateral:.63},1/60,'ride',1,.5,qAt,point);assert(Math.abs(p.x-.63)<1e-6);const a={...r.step({...base,s:188,y:52,lateral:-.48},1/60,'ride',1,.5,qAt,point)};assert(a.reset);assert(a.x===-.48&&a.y>53.3&&a.y<53.8);assert.equal(a.fov,91)});
test('head pitch tracks real ramp landing and changes progressively, never a programmed camera cut',()=>{const f={from:421,lip:438,gapTo:446,side:-1,type:'sharkfin'},q=s=>({...qAt(s),feature:f,width:4.2,bank:-.22}),r=new HelmetRig();let prev=null,max=0;for(let i=0;i<250;i++){const s=414+i/6,p={...r.step({...base,s,y:q(s).y,clock:i/60,speed:10,bikeRoll:-.18,bodyRoll:-.13,headRoll:-.04},1/60,'ride',1,16/9,q,point)};if(prev)max=Math.max(max,Math.abs(prev.pitch-p.pitch),Math.abs(prev.yaw-p.yaw));prev=p}assert(max<.02,max)});
