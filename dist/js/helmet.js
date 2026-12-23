// Helmet is attached to the simulated rider, not to the handlebar. Distances are metres, angles radians.
// No clock-driven shake or FOV loop: parked input is stationary, even when the app is left open.
import {RideFeelRig} from './ride-feel.js';
const PI=Math.PI, clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), val=(x,f=0)=>Number.isFinite(x)?x:f;
const soft=(a,b,v)=>{let t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const exp=(hz,t)=>1-Math.exp(-hz*t);
export class HelmetRig{
 constructor(){this.response=new RideFeelRig();this.reset()}
 reset(){this.pose=null;this.lastS=null;this.response.reset()}
 step(st,dt,mode,motion,aspect,qAt,point){
  const s=st.s,q=qAt(s),h=clamp(val(dt,1/60),.001,.12),speed=val(st.flowSpeed,st.speed||0),riding=mode!=='menu',Fx=riding?clamp(val(motion,1),0,1):0;
  const feel=this.response.step(st,mode,Fx,qAt);
  const moving=soft(1,16,speed),lat=st.lateral||0,pos=point(s,lat,0),heading=q.heading+val(st.headingError),sr=Math.sin(heading),cs=Math.cos(heading);
  const bRoll=val(st.bikeRoll,st.lean||0),bodyRoll=val(st.bodyRoll,bRoll*.68),hRoll=val(st.headRoll,bRoll*.22);
  // At speed the rider looks into the opening beyond the next turn. A small
  // weight on actual rider heading preserves intentional off-line choices.
  const lookAhead=3.7+Math.min(12.6,speed*.58),ahead=qAt(s+lookAhead);
  const groundGrade=Math.atan2(qAt(s+2.7).y-qAt(s-.85).y,Math.max(.5,Math.hypot(qAt(s+2.7).x-qAt(s-.85).x,qAt(s+2.7).z-qAt(s-.85).z)));
  const crouch=.13*moving+.046*soft(0,.68,Math.abs(bRoll))+.055*val(st.brake);
  const headY=1.56-crouch+(val(st.headHeave,st.suspension*.42||0))*Fx;
  const lookGrade=Math.atan2(ahead.y-(st.y??q.y)-headY,Math.max(1,Math.hypot(ahead.x-pos[0],ahead.z-pos[2])));
  const dyaw=angle(heading,Math.atan2(ahead.x-pos[0],-(ahead.z-pos[2])));
  let yaw=heading+clamp(dyaw,-.44,.44)*(.45+.28*moving)*Fx;
  const isSteps=q.surface==='stairs'||q.material==='creuza';
  const pinched=1-soft(2.1,3.8,q.width||4),steep=soft(.07,.30,-groundGrade),technical=Math.max(pinched*.67,steep*(isSteps?1:.40),q.feature?.id==='station-chute'?.95:0);
  let pitch=clamp(groundGrade*.36+lookGrade*.64-.057-(isSteps?.055:0)-technical*(.110+.055*val(st.brake)),-.84,.28);
  pitch+=clamp(val(st.longAccel),-11,8)*.0028*Fx;
  let roll=-(hRoll*.98+bodyRoll*.105+clamp(q.bank||0,-.57,.57)*.24)*Fx;
  let eyeY=(st.y??q.y)+headY;
  const travelY=val(st.pitch,groundGrade);
  // On the angled take-off look at the actual lower deck, rather than staring up
  // along the rising planks. This changes sight direction and never steers.
  const f=q.feature;
  if(riding&&Number.isFinite(f?.lip)&&Number.isFinite(f?.gapTo)){
   let amt=soft(f.lip-12,f.lip-2,s)*(1-soft(f.lip+1,f.gapTo+3,s));
   if(amt>0){let goal=f.gapTo+(f.type==='sharkfin'?5:3),land=qAt(goal),target=point(goal,(f.side||1)*(f.type==='sharkfin'?Math.min(1.50,land.width*.38):land.width*.035),.10),d=Math.max(1.15,Math.hypot(target[0]-pos[0],target[2]-pos[2])),aim=Math.atan2(target[1]-eyeY,d);
    pitch+=clamp(aim-pitch,-.53,.03)*amt*.83*(.6+.4*Fx);
    yaw+=clamp(angle(yaw,Math.atan2(target[0]-pos[0],-(target[2]-pos[2]))),-.28,.28)*amt*.62*Fx;}
  }
  if(!riding){yaw=q.heading+.08;pitch=groundGrade*.62-.16;roll=0;eyeY=q.y+1.51}
  const across=clamp(Math.sin(bodyRoll)*.235+val(st.lateralAccel)*.0022,-.23,.23)*Fx;
  const fore=.12+.085*moving+.038*val(st.brake)*Fx;
  let x=pos[0]+sr*fore+cs*across,z=pos[2]-cs*fore+sr*across;
  if(st.crashed){pitch-=.19;roll=.56*Fx;eyeY-=.49}
  // Slight overscan opens with speed. In reduced-motion mode FOV is constant.
  const base=aspect<.82?91:77.5, fov=base+soft(3,23,speed)*(aspect<.82?4:7.0)*Fx;
  const reset=!this.pose||this.lastS===null||Math.abs(s-this.lastS)>12||st.clock<this.lastClock-.01;
  let p=this.pose;if(reset)p=this.pose={x,z,y:eyeY,yaw,pitch,roll,fov};
  else{p.x=x;p.z=z;p.y+= (eyeY-p.y)*exp(st.grounded===false?34:26,h);
   p.yaw+=angle(p.yaw,yaw)*exp(12.5,h);p.pitch+=(pitch-p.pitch)*exp(9.1,h);
   p.roll+=(roll-p.roll)*exp(8.6,h);p.fov+=(fov-p.fov)*exp(3.3,h);}
  // Add fast sub-frame rises after the horizon stabilizer: you feel the fork without
  // a delayed, repeated horizon bounce. Base Y/pitch remain unmodified next iteration.
  const view=this.view??(this.view={});Object.assign(view,p);view.y+=feel.headY;view.pitch+=feel.nod;view.feel=feel;
  p=view;p.technical=technical;p.bikeRoll=bRoll;p.headRoll=-p.roll;p.bodyRoll=bodyRoll;p.bikeYaw=heading;p.grade=groundGrade;
  p.bikePitch=travelY;p.speed=speed;p.surface=q.surface;p.width=q.width;p.reset=reset;
  // Just the slowly varying stage grade and scanline-independent viewmodel
  // terms. Wheel spin/fork reaction are handled separately from an actual axle.
  this.lastS=s;this.lastClock=st.clock||0;return p;
 }
}
