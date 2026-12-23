import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {Cockpit} from '../dist/js/cockpit.js';
// No GPU or DOM required. Exercise the very same production groups and camera
// in hard corner, braking dive and landing poses, not a duplicate proxy rig.
const bike=new Cockpit({}),noop={clearDepth(){},render(){}};
const solids=[];bike.scene.traverse(o=>{if(o.isMesh)solids.push(o);});
const tris=solids.reduce((n,o)=>n+o.geometry.index.count/3,0);assert(solids.length<=16&&tris<30000);
const anchor=new T.Vector3(0,-.091,-.155),v=new T.Vector3(),v2=new T.Vector3(),ndc=new T.Vector3(),mw=new T.Matrix4();
let topOfRider=1,minEyeSpace=Infinity,n=0,worstPivotError=0,neutral=Object.create(null);
for(const aspect of [.50,.63,.82,1,1.5,16/9,2.2]){
 bike.resize(aspect);
 for(const steer of [-1,-.5,0,.5,1])for(const [lean,pitch,travel] of [[-.71,-.56,-.08],[0,0,0],[.71,.47,.065]]){
  bike.draw(noop,{s:122,speed:12,lean,pitch,steer,suspension:travel},(n+1)*.08,'high');
  bike.scene.updateMatrixWorld(true);bike.eye.updateMatrixWorld(true);
  const pivot=bike.steer.localToWorld(v.copy(anchor)).distanceTo(bike.frame.localToWorld(v2.copy(anchor)));worstPivotError=Math.max(worstPivotError,pivot);assert(pivot<.000001,'stanchion head pivot must stay aligned at full lock');
  let top=2;
  for(const o of solids){const p=o.geometry.attributes.position;mw.multiplyMatrices(bike.eye.matrixWorldInverse,o.matrixWorld);for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(mw);const depth=-v.z;assert(Number.isFinite(depth));minEyeSpace=Math.min(minEyeSpace,depth);assert(depth>bike.eye.near*2,'cockpit or hose crosses camera near plane');
   ndc.copy(v).applyMatrix4(bike.eye.projectionMatrix);if(Math.abs(ndc.x)<=1)top=Math.min(top,(1-ndc.y)/2);
  }}
  topOfRider=Math.min(topOfRider,top);assert(top>.58,'bodywork must never cover the upper riding line');
  if(steer===0&&lean===0){neutral[aspect.toFixed(2)]=+top.toFixed(3);assert(top>.69&&top<.93);}
  n++;
 }
}
console.log(JSON.stringify({poses:n,drawGroups:solids.length,triangles:tris,minimumEyeClearanceM:+minEyeSpace.toFixed(4),worstSteeringPivotErrorM:+worstPivotError.toExponential(4),highestVisibleBodyworkScreenFraction:+topOfRider.toFixed(3),neutralTopByAspect:neutral}));
console.log('PASS source cockpit, no camera intersections, pinned chassis joint, riding line clear, seven aspect ratios including Android portrait.');
