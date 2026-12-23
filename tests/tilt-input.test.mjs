import test from 'node:test';
import assert from 'node:assert/strict';
import {screenBank,TiltSteering,RideContacts,requestMotionPermission,normalizedAngle,sensitivityPercent,tiltFullAngle,steeringGain} from '../dist/js/tilt-input.js';
import {BikePhysics} from '../dist/physics.js';
import {course} from '../dist/course.mjs';
import {testRider} from './ride-pilot.mjs';
const near=(a,b,e=.000001)=>assert.ok(Math.abs(a-b)<=e,`${a} vs ${b}`);

test('screen bank maps physical right-edge-down consistently through portrait and both landscape orientations',()=>{
 for(const a of [0,90,180,270])for(const k of [-23,-10,0,10,23]){
  let beta=0,gamma=0;if(a===0)gamma=k;if(a===90)beta=k;if(a===180)gamma=-k;if(a===270)beta=-k;
  near(screenBank(beta,gamma,a),k);
 }
 assert.equal(normalizedAngle(-90),270);
 assert.equal(screenBank(null,0,0),null);
 assert.equal(screenBank(0,null,0),null);
 assert.equal(screenBank(NaN,0,0),null);
});
test('neutral calibration, deadzone, bounded smooth left/right steering and orientation reset',()=>{
 const t=new TiltSteering();t.sample(0,8,0,10);assert(t.finishCalibration(11));
 t.sample(0,9.5,0,20);near(t.target(20),0);
 t.sample(0,31,0,30);near(t.target(30),1);const start=t.step(30,1/60);assert(start>0&&start<.5);
 for(let i=1;i<25;i++)t.step(30+i*16,1/60);assert(t.value>.99);
 t.sample(0,-15,0,450);near(t.target(450),-1);assert(t.step(450,1/60)<1);
 t.sample(10,0,90,500);assert(t.calibrating);near(t.target(500),0);assert(t.finishCalibration(500));near(t.target(501),0);
 t.sample(32,0,90,520);assert(t.target(520)>.85);near(t.target(7000),0);
});
test('calibration cannot be completed without actual finite recent orientation samples',()=>{
 const t=new TiltSteering();assert(!t.finishCalibration(10));
 assert(!t.sample(null,0,0,20));assert(!t.finishCalibration(20));
 t.sample(10,0,0,30);assert(!t.finishCalibration(4000));assert(t.hasReading(100));assert(t.finishCalibration(100));
});
test('brake touch does not steer; separate jump and brake persist across simultaneous touches, cancellation, release',()=>{
 const c=new RideContacts();assert(c.down(7,false));assert(c.braking);assert(!c.consumeJump());
 assert(c.down(9,true));assert(c.consumeJump());assert(!c.consumeJump());assert(c.braking);
 c.up(9);assert(c.braking);c.up(7);assert(!c.braking);
 c.down(1,false);c.down(2,false);c.up(1);assert(c.braking);c.reset();assert(!c.braking);assert(!c.consumeJump());
 c.down(5,true);c.up(5);assert(c.consumeJump(),'quick tap queued until next frame');assert(!c.consumeJump());
});
test('sensor access follows explicit permission API when present, handles denial and unavailable devices',async()=>{
 assert.equal(await requestMotionPermission(undefined),'unavailable');assert.equal(await requestMotionPermission(class{}),'granted');
 assert.equal(await requestMotionPermission({requestPermission:async()=> 'granted'}),'granted');
 assert.equal(await requestMotionPermission({requestPermission:async()=> 'denied'}),'denied');
 assert.equal(await requestMotionPermission({requestPermission:async()=> {throw Error('no user gesture')}}),'denied');
});
function rawFromSteer(v,t){
 const a=Math.abs(v);if(a===0)return 0;
 const x=(-.65+Math.sqrt(.65*.65+4*.35*a))/(2*.35);return Math.sign(v)*(t.deadzone+(t.full-t.deadzone)*x);
}
test('full 2.2 km simulated mobile run through real tilt mapping, smoothing and held digital brake',()=>{
 const b=new BikePhysics(course),t=new TiltSteering(),contacts=new RideContacts(),dt=1/30;let held=false,lastSwitch=-1,vmax=0;
 t.sample(0,0,0,0);assert(t.finishCalibration(0));
 for(let i=0;i<30*260&&!b.state.finished;i++){
  const now=i*1000/30,ctl=testRider(b,{assist:.54});
  if(i*dt-lastSwitch>=.11){const next=held?ctl.brake>.065:ctl.brake>.19;if(next!==held){held=next;lastSwitch=i*dt;if(held)contacts.down(11,false);else contacts.up(11)}}
  // Synthetic orientations stand in for mobile device sensor input, not physical hardware.
  t.sample(0,rawFromSteer(Math.round(ctl.steer*24)/24,t),0,now);
  b.update(dt,{...ctl,steer:t.step(now,dt),brake:Number(contacts.braking)});
  vmax=Math.max(vmax,b.state.speed*3.6);
 }
 console.log('SYNTHETIC_TILT_RACE',JSON.stringify({finished:b.state.finished,time:b.state.clock,maxKmh:vmax,scrapes:b.state.scrapes,crashes:b.state.crashes,landings:b.state.lands}));
 assert(b.state.finished);assert.equal(b.state.crashes,0);assert.equal(b.state.scrapes,0);assert(vmax>75&&vmax<85);
});

test('manual reset captures a fresh neutral; subsequent updates preserve it until orientation or explicit calibration changes',()=>{
 const t=new TiltSteering();
 t.sample(0,2,0,0);assert(t.finishCalibration(0));t.sample(0,12,0,40);
 assert(t.target(40)>.2);
 t.beginCalibration();t.sample(0,12,0,100);assert(t.finishCalibration(100));assert(t.hasNeutral(0));near(t.target(100),0);
 t.sample(0,21,0,200);assert(t.hasNeutral(0));near(t.baseline,12);assert(t.target(200)>0);
 t.sample(0,12,0,250);near(t.target(250),0);
 t.sample(12,0,90,300);assert(!t.hasNeutral(0));assert(!t.hasNeutral(90));assert(t.finishCalibration(300));assert(t.hasNeutral(90));
});

test('steering sensitivity slider is bounded, monotonic, default-compatible and migrates V3 preset settings',()=>{
 near(tiltFullAngle(50),23);near(steeringGain(50),1);near(tiltFullAngle(0),34);near(tiltFullAngle(100),12);
 assert.equal(sensitivityPercent(-20),0);assert.equal(sensitivityPercent(120),100);assert.equal(sensitivityPercent(NaN,'relaxed'),9);assert.equal(sensitivityPercent(undefined,'sensitive'),82);
 const t=new TiltSteering();t.sample(0,4,0,0);assert(t.finishCalibration(0));t.sample(0,14,0,100);
 const values=[0,50,100].map(p=>{t.full=tiltFullAngle(p);return t.target(100)});
 assert(values[0]<values[1]&&values[1]<values[2]);near(t.baseline,4);
 t.sample(0,4,0,200);near(t.target(200),0);
});
