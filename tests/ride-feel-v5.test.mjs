import test from 'node:test';import assert from 'node:assert/strict';
import {HelmetRig} from '../dist/js/helmet.js';import {RideFeelRig} from '../dist/js/ride-feel.js';
import {BikePhysics, FIXED_STEP as H} from '../dist/physics.js';import {course} from '../dist/course.mjs';import {testRider} from './ride-pilot.mjs';
const point=(s,l,h)=>{const p=course.point(s,l,h);return [p.x,p.y,p.z]},sum=(a,k)=>a.reduce((n,v)=>n+v[k],0),rms=(a,k)=>Math.sqrt(a.reduce((n,v)=>n+v[k]**2,0)/a.length);
function trace(){const bike=new BikePhysics(course),frames=[];for(let i=0;i<40000&&!bike.state.finished;i++){bike.update(H,testRider(bike));const x=bike.state;
 frames.push({clock:x.clock,s:x.s,y:x.y,forkTravel:x.forkTravel,rearTravel:x.rearTravel,speed:x.speed,flowSpeed:x.flowSpeed,lands:x.lands,
 lastAirtime:x.lastAirtime,lastLandingSpeed:x.lastLandingSpeed,grounded:x.grounded,treadSpacing:x.treadSpacing,flightTime:x.flightTime,
 frontStrikes:x.frontStrikes,rearStrikes:x.rearStrikes,surface:x.surface,headHeave:x.headHeave,finished:x.finished,crashed:x.crashed});}
 assert(bike.state.finished&&!bike.state.crashes);return frames;}
const route=trace();function evaluate(stride){let rig=new HelmetRig(),out=[];for(let j=stride-1;j<route.length;j+=stride){let st=route[j],p=rig.step(st,H*stride,'ride',1,1.66,course.sample,point);out.push({index:j,s:st.s,time:st.clock,surface:st.surface,ground:st.grounded,...p.feel});}return out;}
test('real 120Hz ride: wheel-counted suspension is materially visible in the bike on stairs, muted at the helmet',()=>{
 const a=evaluate(2),steps=a.filter(x=>x.surface==='stairs'&&x.ground&&x.time>3&&Math.abs(x.landing)<.01),flat=a.filter(x=>x.surface==='asphalt'&&x.ground&&Math.abs(x.landing)<.001);
 const bar=rms(steps,'barY'),head=rms(steps,'headY');assert(steps.length>300&&flat.length>300);assert(bar>.006&&bar>1.7*head,JSON.stringify({bar,head}));
 assert(rms(flat,'barY')<.006);assert(a.every(x=>Math.abs(x.headY)<.061&&Math.abs(x.nod)<.036&&Math.abs(x.barY)<=.059&&Math.abs(x.barPitch)<=.047));
});
test('same physical events at 30 and 60Hz retain their suspension and landing impulses',()=>{
 const a=evaluate(4),b=evaluate(2);let err=0,n=0,touchErr=0,tcount=0;
 for(let i=3;i<a.length-1;i++){const m=a[i],z=b[i*2+1];assert.equal(m.index,z.index);
  if(m.surface==='stairs'&&m.ground){err+=(m.barY-z.barY)**2;n++;}if(m.landing>.08||z.landing>.08){touchErr+=(m.landing-z.landing)**2;tcount++;}}
 assert(n>200&&tcount>10);assert(Math.sqrt(err/n)<.0032,Math.sqrt(err/n));assert(Math.sqrt(touchErr/tcount)<.03,Math.sqrt(touchErr/tcount));
});
test('a harder physical landing moves the camera farther, then recovers; not a time- or button-triggered shake',()=>{
 const r=new RideFeelRig(),q=()=>({surface:'asphalt'});function one(impact,air){r.reset();let max=0,pitch=0;for(let j=0;j<150;j++){
 const t=j/120,st={clock:t,s:t*10,frontStrikes:0,rearStrikes:0,lands:j>=44?1:0,grounded:j>=44,flightTime:j/120,lastAirtime:air,lastLandingSpeed:impact};
 const p=r.step(st,'ride',1,q);if(j<44)assert.equal(Math.abs(p.headY),0);max=Math.max(max,-p.headY);pitch=Math.max(pitch,-p.nod);
 if(j>144){assert.equal(Math.abs(p.headY),0);assert.equal(Math.abs(p.nod),0);}}
 return {max,pitch};}const light=one(1.8,.365),hard=one(8,.365);assert(hard.max>.022&&hard.max<.041&&hard.max>4*light.max,JSON.stringify({light,hard}));assert(hard.pitch<.025);
 const h=r.step({clock:0,s:0,lands:0,frontStrikes:73,rearStrikes:74},'ride',1,q);assert.equal(h.headY,0);
});
test('camera reduced motion adds absolutely no stair or landing effect; no wheel events when parked or in the air',()=>{
 const r=new HelmetRig();for(let j=5;j<route.length;j+=12){const st=route[j],p=r.step(st,.1,'ride',0,.54,course.sample,point);
 for(const k of ['headY','nod','barY','barPitch','fork'])assert.equal(p.feel[k],0,k);}
 const a=new RideFeelRig(),q=()=>({surface:'stairs',grade:-.2}),st={clock:0,s:13,lands:0,frontStrikes:40,rearStrikes:40,grounded:true};a.step(st,'ride',1,q);
 for(let j=1;j<=150;j++){st.clock=j/60;st.grounded=j<75;if(!st.grounded)st.s+=.1;const p=a.step(st,'ride',1,q);assert.equal(Math.abs(p.barY),0);assert.equal(Math.abs(p.headY),0);}
});
