import assert from 'node:assert/strict';
import {BikePhysics,FIXED_STEP,SURFACES} from '../dist/physics.js';
import {course,features} from '../dist/course.mjs';
import {testRider} from './ride-pilot.mjs';
export {testRider} from './ride-pilot.mjs';
const H=FIXED_STEP, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const ray=(opts={})=>({length:1000,checkpoints:[0,100,200],sample:s=>({y:(opts.grade||0)*s,grade:opts.grade||0,curvature:0,width:50,surface:'asphalt',...opts,s})});
const run=(b,t,inputs={},hz=120)=>{for(let i=0;i<Math.round(t*hz);i++)b.update(1/hz,inputs);return b.state;};
let count=0;function test(name,fn){fn();console.log('PASS',name);count++}
test('flat coasting at rest stays still, no manufactured jump',()=>{const b=new BikePhysics(ray());run(b,4,{pedal:0});assert.equal(b.state.speed,0);assert.equal(b.state.s,0);assert.equal(b.state.launches,0)});
test('grade propels a coasting rider; flat pedalling starts immediately',()=>{const b=new BikePhysics(ray({grade:-.15})),f=new BikePhysics(ray());assert(run(b,3,{pedal:0}).speed>3.5);assert(run(f,1,{pedal:1}).speed>2.5)});
test('braking shortens flat stopping distance and full brake holds a descent',()=>{const f=new BikePhysics(ray());f.state.speed=12;run(f,3,{pedal:0,brake:1});assert.equal(f.state.speed,0);assert(f.state.s>6&&f.state.s<14);const b=new BikePhysics(ray({grade:-.23}));run(b,3,{brake:1});assert(b.state.speed<.01)});
test('opposite steering mirrors measured lateral displacement, lean and yaw',()=>{const a=new BikePhysics(ray()),b=new BikePhysics(ray());a.state.speed=b.state.speed=10;run(a,.75,{steer:.65,pedal:0});run(b,.75,{steer:-.65,pedal:0});assert(a.state.lateral>.6&&b.state.lateral<-.6);assert(Math.abs(a.state.lateral+b.state.lateral)<1e-8);assert(a.state.lean>.17);assert(b.state.headingError<-.15)});
test('neutral bars do not steer along a changing road tangent',()=>{const r=ray({curvature:.034}),b=new BikePhysics(r);b.state.speed=10;run(b,1,{pedal:0});assert(b.state.headingError<-.22&&b.state.lateral<-.8)});
test('fixed-step at render 30/60/144 Hz is identical',()=>{const out=[30,60,144].map(f=>{const b=new BikePhysics(ray({grade:-.1}));run(b,4,{steer:.08,pedal:.8},f);return b.state});for(const key of ['speed','s','lateral','headingError','y','clock','suspension'])assert(out.every(s=>Math.abs(s[key]-out[0][key])<1e-8),key)});
test('rough stairs excite suspension only in motion, unlike smooth asphalt',()=>{function energy(surface){const b=new BikePhysics(ray({surface}));b.state.speed=9;let e=0;for(let i=0;i<150;i++){b.update(H,{pedal:0});e+=b.state.suspension**2;}return e;}assert(energy('stairs')>20*energy('asphalt'));const b=new BikePhysics(ray({surface:'stairs'}));run(b,1,{pedal:0});assert.equal(b.state.stairPulse,0)});
test('ramp crest detaches continuously, flight is ballistic and landing registers once',()=>{
 const course={length:100,checkpoints:[0],sample:s=>({y:s<=15?.16*s:2.4-.45*(s-15),grade:s<=15?.16:-.45,width:30,curvature:0,surface:'wood'})};
 const a=new BikePhysics(course),b=new BikePhysics(course);a.reset(14.7);b.reset(14.7);a.state.speed=b.state.speed=11;
 let samples=[],ev=[],land;
 for(let i=0;i<440;i++){a.update(H,{pedal:0});b.update(H,b.state.grounded?{pedal:0}:{pedal:1,brake:1,steer:1});ev.push(...a.events);if(!a.state.grounded){samples.push([a.state.clock,a.state.y,a.state.verticalSpeed]);assert(Math.abs(a.state.y-b.state.y)<1e-7);assert(Math.abs(a.state.s-b.state.s)<1e-7);assert(Math.abs(a.state.lateral-b.state.lateral)<1e-7);}if(a.events.some(e=>e.type==='land')){land=a.events.find(e=>e.type==='land');break}}
 assert.equal(ev.filter(e=>e.type==='launch').length,1);assert.equal(ev.filter(e=>e.type==='land').length,1);
 assert(samples.length>75);assert(land.height>.8&&land.verticalSpeed>3);for(let i=1;i<samples.length;i++)assert(Math.abs(samples[i][2]-samples[i-1][2]+9.81*H)<2e-8);assert.equal(a.state.airHeight,0);
});
test('manual hop is edge-triggered; holding does not keep jumping',()=>{const b=new BikePhysics(ray());b.state.speed=9;run(b,2,{pedal:0,hop:true});assert.equal(b.state.launches,1);assert.equal(b.state.lands,1);assert(b.state.lastAirtime>.4)});
test('hard wall impact triggers crash then timed checkpoint recovery',()=>{const b=new BikePhysics(ray({width:2.5}));b.reset(103);b.state.speed=14;b.state.headingError=.58;let hist=[];for(let i=0;i<200;i++){b.update(H,{pedal:0});hist.push(...b.events)}assert.equal(b.state.crashes,1);assert(hist.some(e=>e.type==='respawn'));assert(!b.state.crashed);assert(b.state.s>=100&&b.state.s<104);assert(Math.abs(b.state.lateral)<.01);});
test('shallow wall rubbing costs speed but does not force a crash',()=>{const b=new BikePhysics(ray({width:2.5}));b.state.speed=9;b.state.lateral=.9;b.state.headingError=.10;run(b,.5,{pedal:0});assert.equal(b.state.crashes,0);assert.equal(b.state.scrapes,1);assert(b.state.speed<8.8)});
test('race clock stops at finish; checkpoint events survive frame batching',()=>{const r=ray();r.length=9;r.checkpoints=[0,3,6];const b=new BikePhysics(r);let hist=[];for(let i=0;i<300;i++){b.update(1/60,{pedal:1});hist.push(...b.events)}assert.deepEqual(hist.filter(e=>e.type==='checkpoint').map(e=>e.index),[1,2]);assert.equal(hist.filter(e=>e.type==='finish').length,1);assert.equal(b.state.s,9);let c=b.state.clock;run(b,2,{pedal:1});assert.equal(b.state.clock,c)});
// V2 handling and dynamic rider/body tests.
test('coasting terminal speed follows grade and real quadratic drag; no artificial cruise',()=>{
 const go=(grade)=>{const c=ray({grade});c.length=10000;const b=new BikePhysics(c);run(b,150,{pedal:0});return b.state;};
 const a=go(-.09),d=go(-.19),slope=.19,term=Math.sqrt(89*9.81*(slope-.010)/Math.sqrt(1+slope*slope)/(.5*1.20*.48));
 assert(d.speed>a.speed+4);assert(Math.abs(d.speed-term)<term*.03);assert.equal(d.pedal,0);assert(d.tuck>.98);
});
test('frame leans before upper body; helmet does not rotate like a handlebar',()=>{
 const b=new BikePhysics(ray());b.state.speed=14;run(b,.27,{steer:.86,pedal:0});const s=b.state;
 assert(s.bikeRoll>.18&&s.bikeRoll>s.bodyRoll*1.35&&s.bodyRoll>s.headRoll*2);assert(s.steerAngle<.095&&s.steerAngle>0);
 const last=s.bikeRoll;run(b,H,{steer:-.86,pedal:0});assert(Math.abs(s.bikeRoll-last)<.022,'no one-frame flip');run(b,1,{steer:-.8,pedal:0});assert(s.bikeRoll<-.18);
});
test('brakes transfer load to the front rather than moving both fork ends together',()=>{
 const b=new BikePhysics(ray());b.state.speed=14;run(b,.35,{pedal:0,brake:1});const s=b.state;
 assert(s.forkTravel>.022&&s.rearTravel<-.009&&s.headHeave<0&&s.longAccel<-5.5);run(b,1,{pedal:0,brake:0});assert(s.forkTravel<.012);
});
test('one physical stair edge reaches front and rear at separate contact stations',()=>{
 const feature={from:20,to:40,type:'stairs',id:'flight',tread:.61};
 const r={length:200,sample:s=>({y:0,grade:0,width:14,curvature:0,surface:s>=20&&s<=40?'stairs':'asphalt',feature:s>=20&&s<=40?feature:null})};
 const b=new BikePhysics(r);b.reset(17);b.state.speed=7;let firstF,firstR,maxDiff=0;
 for(let i=0;i<450&&b.state.s<32;i++){b.update(H,{pedal:0});const s=b.state;if(firstF==null&&s.frontStrikes)firstF=s.s;if(firstR==null&&s.rearStrikes)firstR=s.s;maxDiff=Math.max(maxDiff,Math.abs(s.forkTravel-s.rearTravel));}
 assert(firstF>19.35&&firstF<19.5);assert(firstR>20.60&&firstR<20.74);assert(Math.abs(firstR-firstF-1.23)<.08);assert(maxDiff>.0011);
});
test('gravity curves flight velocity but does not hinge the bike to its trajectory',()=>{
 const r={length:200,sample:s=>({y:s<15?.15*s:2.25-.48*(s-15),grade:s<15?.15:-.48,width:40,curvature:0,surface:'wood'})};
 const b=new BikePhysics(r);b.reset(10);b.state.speed=13;let best=0,travel=0;
 for(let i=0;i<370;i++){b.update(H,{pedal:0});const s=b.state;if(s.airHeight>.4&&s.flightTime>.35){best=Math.max(best,Math.abs(Math.atan2(s.verticalSpeed,Math.max(1,b._hv))-s.bikePitch));travel=Math.max(travel,s.airHeight);}if(s.lands)break;}
 assert(travel>1);assert(best>.23,'frame angle cannot be determined by gravity velocity');assert(b.state.lands===1);
});
test('braking and acceleration alone cause no steering or fake lateral movement',()=>{const b=new BikePhysics(ray({grade:-.14}));run(b,2,{pedal:1,brake:0});run(b,.65,{pedal:0,brake:.65});assert(b.state.longAccel<0);for(const k of ['headingError','yawRate','lateral','steerAngle','bikeRoll','bodyRoll','headRoll'])assert.equal(b.state[k],0,k);});
test('fixed-step kinematics agree across 30, 60 and 144 Hz input/render rates',()=>{
 const arr=[30,60,144].map(rate=>{const b=new BikePhysics(ray({surface:'stairs',grade:-.08}));run(b,2,{pedal:.75,steer:.18},rate);return b.state;});
 for(const k of ['s','speed','bikeRoll','bodyRoll','headRoll','bikePitch','forkTravel','rearTravel','headHeave','frontStrikes','rearStrikes','flowSpeed'])assert(arr.every(s=>Math.abs(s[k]-arr[0][k])<.00000001),k);
});
const expected=features.filter(f=>f.lip!==undefined).length;
function fullRun(rate,assist,digital=false){
 const b=new BikePhysics(course),dt=1/rate;let vmax=0,peakStation=0,fast=0,slow=0,cps=[],crashes=[],rubs=[],lands=[],lastSwitch=-1,held=false;
 for(let i=0;i<rate*320&&!b.state.finished;i++){
  const ctl=testRider(b,{assist});
  if(digital){if(i*dt-lastSwitch>=.11){const next=held?ctl.brake>.065:ctl.brake>.19;if(next!==held){held=next;lastSwitch=i*dt;}}ctl.brake=Number(held);ctl.steer=Math.round(ctl.steer*24)/24;}
  b.update(dt,ctl);const st=b.state;if(st.speed>vmax){vmax=st.speed;peakStation=st.s;}
  if(st.speed>=70/3.6)fast+=dt;if(st.speed<30/3.6)slow+=dt;
  for(const e of b.events){if(e.type==='checkpoint')cps.push(e.s);if(e.type==='scrape')rubs.push(e.s);if(e.type==='crash')crashes.push(e.s);if(e.type==='land'&&e.airtime>.15)lands.push(e);}
 }
 const out={rate,assist,digital,finished:b.state.finished,time:+b.state.clock.toFixed(2),meanKmh:+(course.length/b.state.clock*3.6).toFixed(2),maxKmh:+(vmax*3.6).toFixed(2),peakStation:+peakStation.toFixed(1),secondsAbove70:+fast.toFixed(1),secondsBelow30:+slow.toFixed(1),checkpoints:cps.length,wallBrushes:rubs.length,crashes:crashes.length,landings:lands.length};
 console.log('RACE',JSON.stringify(out));if(rate===120&&!assist)console.log('LANDINGS',JSON.stringify(lands.map(p=>({s:+p.s.toFixed(1),flight:+p.airtime.toFixed(2),groundClearance:+p.height.toFixed(2)}))));
 assert(out.finished&&out.crashes===0&&out.wallBrushes===0&&out.checkpoints===course.checkpoints.length-1&&out.landings===expected,JSON.stringify(out));
 assert(out.maxKmh>=74&&out.maxKmh<=80.5&&out.secondsAbove70>5&&out.secondsBelow30>3,'fast measured chutes AND slow hairpins; no inflated HUD speed');
 assert(out.time>155&&out.time<175,'game approximation should have broadly race-like total pacing, not an exact trace');
 return out;
}
test('complete real course, unassisted ordinary rider inputs',()=>{fullRun(120,0);});
test('complete real course, default light assistance and auto pedalling',()=>{fullRun(120,.54);});
test('mobile-style 30 Hz steer + press/release-only brake, default assistance',()=>{fullRun(30,.54,true);});
console.log('PASS total',count);
