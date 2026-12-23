import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {Cockpit} from '../dist/js/cockpit.js';
import {brakeHandPose} from '../dist/js/brake-hand.js';
import {BikePhysics,FIXED_STEP} from '../dist/physics.js';
import {course} from '../dist/course.mjs';
const bike=new Cockpit({}),blank={clearDepth(){},render(){}},vec=(p,i)=>new T.Vector3().fromArray(p,i);
const groups=bike._brakeMeshes,parts=groups.flatMap(({P,N,ranges})=>ranges.map(r=>({...r,P,N})));
const right=parts.find(r=>r.side===1&&r.id==='index');
test('V4 fixed-pivot levers with both index pads on their blades; three supporting fingers do not move',()=>{
 const reference=brakeHandPose(0);let previous=reference,solids=0,digits=0;
 const rest=[];bike.scene.traverse(o=>{if(!o.isMesh)return;solids++;for(const r of o.geometry.userData.holdDigits||[]){digits++;const p=o.geometry.attributes.position.array;rest.push({p,start:3*r.base,arr:p.slice(3*r.base,3*(r.base+r.count))});}});
 assert.equal(solids,16);assert.equal(digits,6);assert.equal(parts.length,4);
 const d=(u,v)=>Math.hypot(...u.map((n,k)=>n-v[k]));let minGrip=Infinity,drift=0;
 for(let j=0;j<=100;j++){const f=j/100,p=brakeHandPose(f);bike._setBrake(f);assert.equal(bike.brakePose,f);
  assert.deepEqual(p.lever[0],reference.lever[0]);assert.deepEqual(p.joint[0],reference.joint[0]);assert.ok(d(p.contact,previous.contact)<.001);
  const h=p.joint[3];assert.ok(d(h,p.contact)>.0125&&d(h,p.contact)<.014,'pad center must ride just above blade center');
  for(let k=0;k<3;k++)drift=Math.max(drift,Math.abs(d(p.joint[k],p.joint[k+1])-d(reference.joint[k],reference.joint[k+1])));
  // Actual interpolated visible index vertices: its distal 19 rings must stay above/in front of the real tapered grip.
  const aa=new T.Vector3(.303,.022,.017),bb=new T.Vector3(.474,.029,.059),line=new T.Line3(aa,bb),v=new T.Vector3();
  for(let i=5*11;i<25*11;i++){const a=vec(right.P.array,right.base+i*3),t=line.closestPointToPointParameter(a,true);minGrip=Math.min(minGrip,line.at(t,v).distanceTo(a)-(.020+.001*t));}
  previous=p;}
 assert.ok(minGrip>.0019,'fingertip intersects the physical grip: '+minGrip);
 assert.ok(drift<.00045,'segment stretched '+drift);assert.ok(brakeHandPose(1).angle*180/Math.PI>25);assert.ok(d(reference.contact,brakeHandPose(1).contact)>.034);
 for(const r of rest)assert.deepEqual(r.p.slice(r.start,r.start+r.arr.length),r.arr,'the other fingers left their grip');
 for(let f of [.83,.47,0,1,0]){bike._setBrake(f);if(f===0)for(const r of parts)assert.deepEqual(r.P.array.slice(r.base,r.base+r.keys[0].p.length),r.keys[0].p);}
});
test('V4 actual changing index segments do not intersect adjacent fingers beyond the shared knuckle; both sides mirror',()=>{
 bike._setBrake(0);let g;bike.scene.traverse(o=>{if(o.isMesh&&o.geometry.attributes.position===right.P)g=o.geometry;});const staticTri=[];
 // Shared webbing/molded knuckle lives behind z=.055; ahead of it each digit must have a separate silhouette.
 function tri(a,b,c){const box=new T.Box3().setFromPoints([a,b,c]);return {v:[a,b,c],box};}
 for(const digit of g.userData.holdDigits.filter(d=>d.side===1)){const ix=g.index.array,a=g.attributes.position.array;for(let i=digit.firstIndex;i<digit.firstIndex+digit.indexCount;i+=3)staticTri.push(tri(vec(a,ix[i]*3),vec(a,ix[i+1]*3),vec(a,ix[i+2]*3)));}
 const ray=new T.Ray(),point=new T.Vector3(),dir=new T.Vector3();function hit(p,q,t){dir.subVectors(q,p);let len=dir.length();if(len<1e-9)return false;ray.set(p,dir.multiplyScalar(1/len));if(!ray.intersectTriangle(...t,false,point))return false;return point.distanceToSquared(p)<len*len-1e-12&&point.z<.050; }
 let count=0;
 for(let i=0;i<=32;i++){bike._setBrake(i/32);const po=right.P.array;
  for(let k=5;k<24;k++)for(let j=0;j<10;j++){const a=k*11+j,ix=[a,a+1,a+12,a,a+12,a+11];for(let n=0;n<6;n+=3){const face=tri(...ix.slice(n,n+3).map(id=>vec(po,right.base+id*3)));if(face.box.min.z>=.05)continue;
   for(let t of staticTri){if(!face.box.intersectsBox(t.box))continue;for(let l=0;l<3;l++)if(hit(face.v[l],face.v[(l+1)%3],t.v)||hit(t.v[l],t.v[(l+1)%3],face.v))count++;}}}
  for(const r of parts.filter(r=>r.side===1)){const l=parts.find(v=>v.id===r.id&&v.side===-1);
   // The swept tube's winding is mirrored, not the ring order. Center of a corresponding ring is invariant.
   const stride=r.id==='index'?11:9,mid=Math.floor((r.keys[0].p.length/3/stride)/2)*stride;
   const c=(a)=>{let b=new T.Vector3();for(let k=0;k<stride-1;k++)b.add(vec(a.P.array,a.base+(mid+k)*3));return b.divideScalar(stride-1);};let A=c(r),B=c(l);A.x*=-1;assert.ok(A.distanceTo(B)<.00002,'mirrored '+r.id+' differs');}
 }
 assert.equal(count,0,'index/neighbor triangle penetrations beyond finger web (all pressure samples)');
});
test('V4 rendered pressure follows real physically damped input on press, analog transition and release; no extra clock',()=>{
 bike.resize(16/9);const sim=new BikePhysics(course);let prev=0;for(const target of [0,1,.42,1,0,.8,0])for(let j=0;j<45;j++){
   const s=sim.update(FIXED_STEP,{steer:.06,brake:target,pedal:1});bike.draw(blank,s,s.clock,'high',1,null);
   assert.ok(Math.abs(s.brake-bike.brakePose)<.00015);assert.ok(Math.abs(s.brake-prev)<.18);assert.ok(Math.abs(s.brake-target)<=Math.abs(prev-target)+1e-7);prev=s.brake;}
 assert.ok(prev<.001);
});
test('actual finger and blade triangles remain within a 2mm contact envelope for every tested squeeze',()=>{
 const ix=right,le=parts.find(r=>r.id==='blade'&&r.side===1),P=new T.Vector3(),V=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),tri=new T.Triangle();
 let worst=0,min=1;
 for(let i=0;i<=40;i++){bike._setBrake(i/40);let gap=1;const bl=le.P.array,pa=ix.P.array;
  for(let n=19*11;n<25*11;n++){P.fromArray(pa,ix.base+3*n);
   for(let j=7;j<=17;j++)for(let k=0;k<8;k++){const p=j*9+k;
    for(const v of [[p,p+1,p+10],[p,p+10,p+9]]){tri.set(a.fromArray(bl,le.base+3*v[0]),b.fromArray(bl,le.base+3*v[1]),c.fromArray(bl,le.base+3*v[2]));tri.closestPointToPoint(P,V);gap=Math.min(gap,P.distanceTo(V));}
   }}worst=Math.max(gap,worst);min=Math.min(gap,min);}
 assert.ok(worst<.002, 'detached fingertip, mm='+(worst*1000));assert.ok(min>.00003,'penetrating fingertip geometry, mm='+(min*1000));
});
