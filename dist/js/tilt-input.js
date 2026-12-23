// Device orientation uses the natural device frame (+x right, +y up).
// Project Earth-down into that frame, then into the current viewport.
// A positive value means the screen's right edge is lower than its left.
const rad=Math.PI/180, deg=180/Math.PI;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=v=>typeof v==='number'&&Number.isFinite(v);
export function normalizedAngle(angle=0){return ((Math.round(angle/90)*90)%360+360)%360}
export function screenBank(beta,gamma,angle=0){
 if(!finite(beta)||!finite(gamma)||!finite(angle))return null;
 const b=beta*rad,g=gamma*rad,a=normalizedAngle(angle)*rad;
 const x=Math.sin(g)*Math.cos(b),y=-Math.sin(b),z=-Math.cos(g)*Math.cos(b);
 const horizontal=x*Math.cos(a)-y*Math.sin(a),vertical=x*Math.sin(a)+y*Math.cos(a);
 return Math.atan2(horizontal,Math.hypot(vertical,z))*deg;
}
export class TiltSteering{
 constructor({deadzone=2.2,full=23,filter=20,staleMs=6000}={}){
  this.deadzone=deadzone;this.full=full;this.filter=filter;this.staleMs=staleMs;this.reset();
 }
 reset(){this.angle=null;this.raw=null;this.baseline=null;this.last=-Infinity;this.value=0;this.calibrating=true;}
 beginCalibration(){this.baseline=null;this.value=0;this.calibrating=true;}
 sample(beta,gamma,angle,time){
  const a=normalizedAngle(angle),raw=screenBank(beta,gamma,a);if(raw===null||!finite(time))return false;
  if(this.angle!==null&&this.angle!==a)this.beginCalibration();
  this.angle=a;this.raw=raw;this.last=time;
  if(this.calibrating)this.baseline=raw;
  return true;
 }
 hasNeutral(angle){return !this.calibrating&&finite(this.baseline)&&this.angle===normalizedAngle(angle)}
 hasReading(now,maxAge=2000){return finite(this.raw)&&now-this.last<=maxAge}
 finishCalibration(now){if(!this.hasReading(now,3500))return false;this.baseline=this.raw;this.calibrating=false;this.value=0;return true}
 target(now){
  if(this.calibrating||this.baseline===null||!this.hasReading(now,this.staleMs))return 0;
  const delta=this.raw-this.baseline,abs=Math.abs(delta),t=clamp((abs-this.deadzone)/(this.full-this.deadzone),0,1);
  return Math.sign(delta)*(.65*t+.35*t*t);
 }
 step(now,dt=1/60){const a=1-Math.exp(-this.filter*clamp(dt,0,.25));this.value+=a*(this.target(now)-this.value);if(Math.abs(this.value)<.0005)this.value=0;return this.value}
}
// Separate pointer sets prevent the jump pointer cancelling a simultaneous brake.
export class RideContacts{
 constructor(){this.reset()}
 reset(){this.brakes=new Set();this.jumps=new Set();this.queued=false;}
 down(id,isJump){const contacts=isJump?this.jumps:this.brakes;if(contacts.has(id))return false;contacts.add(id);if(isJump&&contacts.size===1)this.queued=true;return true;}
 up(id){this.brakes.delete(id);this.jumps.delete(id)}
 get braking(){return this.brakes.size>0}
 consumeJump(){const q=this.queued;this.queued=false;return q}
}
export async function requestMotionPermission(OrientationEvent){
 if(!OrientationEvent)return 'unavailable';
 if(typeof OrientationEvent.requestPermission!=='function')return 'granted';
 try{return await OrientationEvent.requestPermission() === 'granted'?'granted':'denied'}catch{return 'denied'}
}

export function sensitivityPercent(value,legacy='standard'){
 if(typeof value==='number'&&Number.isFinite(value))return clamp(Math.round(value),0,100);
 return ({relaxed:9,standard:50,sensitive:82})[legacy]??50;
}
export function tiltFullAngle(percent){return 34-.22*sensitivityPercent(percent)}
export function steeringGain(percent){return .55+.009*sensitivityPercent(percent)}
