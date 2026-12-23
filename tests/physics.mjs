import assert from 'node:assert/strict';
import {BikePhysics,FIXED_STEP,SURFACES} from '../dist/physics.js';
import {course,features} from '../dist/course.mjs';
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
// Test-only rider: look ahead to pick a safe corner speed, follow the centreline
// through the SAME steer/brake/pedal inputs available to a human. No teleport,
// collision bypass, position mutation or assistance flag is used here.
export function testRider(b){
 const st=b.state,s=st.s,v=st.speed,q=course.sample(s),mu=(SURFACES[q.surface]?.grip??.8)*9.81;
 let safe=18;
 for(let off=0;off<=50;off+=1.5){const a=course.sample(s+off);const u=(SURFACES[a.surface]?.grip??.8)*9.81;
   const apex=Math.min(18,Math.sqrt(Math.max(2,u*.71)/Math.max(.001,Math.abs(a.curvature))));
   safe=Math.min(safe,Math.sqrt(apex*apex+2*3.6*Math.max(0,off-1.9)));
 }
 // The braking controller leaves a lateral grip margin while decelerating.
 const brake=clamp((v-safe)*.26,0,1),pred=course.sample(s+v*.16+.2);
 const co=Math.max(1.35,v),maxYaw=Math.max(.12,Math.min(v*Math.tan(.54)/1.18,(mu+Math.sign(pred.curvature)*9.81*Math.sin(q.bank||0))/co))*Math.sqrt(1-.65*brake*brake);
 const target=pred.curvature*v-st.headingError*2.8-st.lateral*(.25+2/Math.max(4,v))-.11*(st.yawRate-pred.curvature*v);
 const steer=clamp(target/maxYaw,-1,1);return {steer,brake,pedal:1};
}
const b=new BikePhysics(course);let vMax=0,peaks=[],scrapes=[],crashes=[],cps=[];
for(let i=0;i<120*800&&!b.state.finished;i++){
 b.update(H,testRider(b));vMax=Math.max(vMax,b.state.speed);
 for(const e of b.events){if(e.type==='crash')crashes.push(e.s);if(e.type==='scrape')scrapes.push(e.s);if(e.type==='checkpoint')cps.push(e.s);if(e.type==='land')peaks.push(e);}
}
const summary={finished:b.state.finished,time:+b.state.clock.toFixed(2),maxKmh:+(vMax*3.6).toFixed(1),checkpoints:cps.length,rubs:scrapes.map(s=>+s.toFixed(1)),crashes:crashes.map(s=>+s.toFixed(1)),landings:peaks.filter(p=>p.airtime>.15).map(p=>({s:+p.s.toFixed(1),time:+p.airtime.toFixed(2),height:+p.height.toFixed(2)}))};
console.log('REAL_COURSE',JSON.stringify(summary));
assert(b.state.finished,'Controller must finish the actual game');assert.equal(crashes.length,0);
assert.equal(cps.length,course.checkpoints.length-1);assert.equal(summary.landings.length,features.filter(f=>f.lip!==undefined).length);assert.equal(scrapes.length,0,'QA must find a clean riding line, including every landing');
console.log('PASS full actual course, all checkpoints, no forced path or crashes');
console.log('PASS total',count+1);
