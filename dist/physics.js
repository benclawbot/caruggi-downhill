/**
 * Caruggi Downhill v2 | fixed-step bicycle riding model (SI units).
 * The bike has a world-space velocity expressed in the road's local moving
 * frame; the centreline is NOT a rail. Positive lateral/yaw/lean is right.
 * y is the contact reference, not eye height. Air follows independent gravity.
 */
const G=9.81, H=1/120, MASS=89, AIR=1.20, WHEELBASE=1.23;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const num=(x,f=0)=>Number.isFinite(x)?x:f;
const mix=(a,b,t)=>a+(b-a)*t;
const damp=(a,b,k,h)=>mix(a,b,1-Math.exp(-k*h));
const surfaces={
  asphalt:{grip:.94,roll:.010,rough:.075,step:0},
  stone:  {grip:.87,roll:.015,rough:.21,step:0},
  cobble: {grip:.75,roll:.023,rough:.42,step:.24},
  stairs: {grip:.70,roll:.028,rough:.98,step:.395},
  brick:  {grip:.82,roll:.020,rough:.25,step:.30},
  wood:   {grip:.78,roll:.018,rough:.20,step:.18},
  gravel: {grip:.69,roll:.035,rough:.58,step:0}
};
// Extended public state; roll/right is positive, travel/compression is positive.
const freshKinematics=()=>({bikeRoll:0,bodyRoll:0,headRoll:0,rollVelocity:0,steerAngle:0,flowSpeed:0,longAccel:0,lateralAccel:0,tuck:0,
 forkTravel:0,rearTravel:0,headHeave:0,pitchVelocity:0,bikePitch:0,bodyPitch:0,stairStrike:0,frontStrikes:0,rearStrikes:0,brakeDive:0});
export const FIXED_STEP=H;
export const SURFACES=Object.freeze(surfaces);
export class BikePhysics {
  constructor(course) {
    if(!course || typeof course.sample!=='function' || !(course.length>0)) throw Error('A sampled course in metres is required');
    this.course=course;
    this.checkpoints=(course.checkpoints||[]).map((c,i)=>typeof c==='number'?{s:c,id:i}:c)
      .filter(c=>c && Number.isFinite(c.s)&&c.s>=0&&c.s<course.length).sort((a,b)=>a.s-b.s);
    if(!this.checkpoints.length||this.checkpoints[0].s>0) this.checkpoints.unshift({s:0,id:'start'});
    this.reset();
  }
  _road(s) { return this.course.sample(clamp(s,0,this.course.length)); }
  _grade(q,s) {
    if(Number.isFinite(q.grade)) return q.grade;
    const a=Math.max(0,s-.2),b=Math.min(this.course.length,s+.2);
    return (this._road(b).y-this._road(a).y)/(b-a||1);
  }
  _flat(q){return Number.isFinite(q.tx)&&Number.isFinite(q.tz)?clamp(Math.hypot(q.tx,q.tz),.45,1):1;}
  _ground(q,x){return num(q.y)-x*Math.tan(clamp(num(q.bank),-.55,.55));}
  _emit(type,data={}){this.events.push({type,s:this.state.s,time:this.state.clock,...data});}
  reset(s=0) {
    s=clamp(num(s),0,this.course.length); const q=this._road(s);
    let ci=0; while(ci+1<this.checkpoints.length&&this.checkpoints[ci+1].s<=s) ci++;
    this.state={...freshKinematics(),s,lateral:0,speed:0,y:num(q.y),groundY:num(q.y),airHeight:0,grounded:true,verticalSpeed:0,
      lean:0,pitch:Math.atan(this._grade(q,s)/this._flat(q)),headingError:0,yawRate:0,suspension:0,shake:0,impact:0,
      steer:0,brake:0,pedal:0,surface:q.surface||'stone',zone:q.zone||'',width:num(q.width,4),treadSpacing:num(q.feature?.tread,.395),
      clock:0,crashed:false,crashes:0,scrapes:0,finished:false,checkpointIndex:ci,checkpointS:this.checkpoints[ci].s,
      lands:0,launches:0,lastLandingSpeed:0,lastAirtime:0,flightTime:0,peakAir:0,stairPulse:0,
      contact:.99,slip:0,crowd:0,feature:q.feature||null,stepPhase:0,steerInput:0,brakeInput:0};
    this.events=[];this._acc=0;this._hv=0;this._sv=0;this._fv=0;this._rv=0;this._headV=0;this._prevHop=false;this._nextHop=0;
    this._wallCool=0;this._impactClock=0;this._recovery=0;this._safeT=0;this.state.bikePitch=this.state.bodyPitch=this.state.pitch;
    return this.state;
  }
  respawn() {
    const st=this.state,s=clamp(st.checkpointS,0,this.course.length),q=this._road(s);
    Object.assign(st,{...freshKinematics(),s,lateral:0,speed:2.7,y:num(q.y),groundY:num(q.y),airHeight:0,grounded:true,
      verticalSpeed:0,lean:0,pitch:Math.atan(this._grade(q,s)/this._flat(q)),headingError:0,yawRate:0,suspension:0,shake:0,
      impact:0,steer:0,brake:0,pedal:0,crashed:false,finished:false,flightTime:0,stairPulse:0,
      surface:q.surface||'stone',zone:q.zone||'',width:num(q.width,4),treadSpacing:num(q.feature?.tread,.395),feature:q.feature||null,slip:0});
    this._hv=2.7;this._sv=0;this._fv=0;this._rv=0;this._headV=0;this._wallCool=.55;this._safeT=.33;this._recovery=0;this._nextHop=.35;
    st.bikePitch=st.bodyPitch=st.pitch;this._emit('respawn',{checkpoint:st.checkpointIndex});
    return st;
  }
  _crash(reason) {
    const st=this.state;if(st.crashed||st.finished)return;
    st.crashed=true;st.crashes++;st.impact=1;st.speed=0;st.yawRate=0;
    this._recovery=1.05;this._emit('crash',{reason});
  }
  update(dt,inputs={}) {
    this.events=[];this._acc+=clamp(num(dt),0,.25);
    let n=0;while(this._acc+1e-10>=H&&n++<30){this._step(H,inputs||{});this._acc-=H;}
    if(this._acc<1e-10)this._acc=0;
    return this.state;
  }
  _step(h,inp) {
    const st=this.state;if(st.finished)return;
    st.clock+=h;
    this._nextHop=Math.max(0,this._nextHop-h);this._wallCool=Math.max(0,this._wallCool-h);
    this._safeT=Math.max(0,this._safeT-h);st.impact*=Math.exp(-7.5*h);
    if(st.crashed){this._recovery-=h;if(this._recovery<=0)this.respawn();return;}
    const steer=clamp(num(inp.steer),-1,1), brake=clamp(num(inp.brake),0,1);
    const pedal=clamp(num(inp.pedal,1),0,1)*(1-brake);
    st.steerInput=steer;st.brakeInput=brake;
    st.steer=damp(st.steer,steer,13,h);st.brake=damp(st.brake,brake,22,h);st.pedal=damp(st.pedal,pedal,9,h);
    const pressed=!!inp.hop&&!this._prevHop;this._prevHop=!!inp.hop;
    const s0=st.s,lat0=st.lateral,q=this._road(s0);
    const surface=surfaces[q.surface]||surfaces.stone,k=num(q.curvature),grade=this._grade(q,s0),bank=clamp(num(q.bank),-.55,.55);
    const assist=clamp(num(inp.assist,0),0,1);
    const flat=this._flat(q),correction=clamp(flat-k*lat0,.43,1.8);
    const oldSpeed=st.speed,oldHeading=st.headingError;
    const slope=grade*Math.cos(oldHeading)/correction-Math.tan(bank)*Math.sin(oldHeading);
    const slopeCos=1/Math.sqrt(1+slope*slope);
    // Ground tyre forces. Pedalling loses its leverage at high cadence; braking
    // consumes part of the same friction budget as turning (a friction circle).
    let horizontal=this._hv,turn=0,utilisation=0,landV=0;
    if(st.grounded){
      const grav=-G*slope*slopeCos;
      const bDecel=st.brake*(surface.grip*G*slopeCos*.95);
      // Mechanical assumptions, not fitted rider telemetry: rider+bike mass,
      // plausible sprint power, CdA that closes as the rider tucks. Above
      // sustainable cadence gravity alone produces the fast downhill speed.
      const demand=clamp((oldSpeed-8)/8,0,1)*(1-st.brake*.88)*(1-Math.min(.38,Math.abs(st.steer)*.38));
      st.tuck=damp(st.tuck,demand,st.brake>.1?6.5:2.7,h);
      const cda=mix(.63,.48,st.tuck), drag=.5*AIR*cda*oldSpeed*oldSpeed/MASS;
      const power=530+230*Math.exp(-oldSpeed/4.4),cadence=clamp((17.7-oldSpeed)/4,0,1);
      const pedalAcc=st.pedal*cadence*Math.min(3.7,.95*power/(MASS*Math.max(2,oldSpeed)));
      const roll=G*surface.roll*slopeCos;
      const accel=grav+pedalAcc-roll-drag-bDecel;
      // Clamp only guards pathological input; normal operating speeds settle
      // through physical drag, grade, line choice and brake use, not a km/h cap.
      st.speed=clamp(oldSpeed+accel*h,0,34);
      st.longAccel=damp(st.longAccel,(st.speed-oldSpeed)/h,12,h);
      const grip=G*surface.grip*slopeCos*Math.sqrt(Math.max(.25,1-.78*st.brake*st.brake));
      const wheelLimit=st.speed*Math.tan(.59)/WHEELBASE;
      const tyreLimit=(grip+Math.sign(st.steer)*G*Math.sin(bank))/Math.max(1.35,st.speed);
      const rateLimit=Math.max(0,Math.min(wheelLimit,tyreLimit));
      const guide=assist*(1-.79*clamp(Math.abs(st.steer)/.55,0,1));
      const rawYaw=st.steer*rateLimit+guide*clamp(k*st.speed-oldHeading*.83-lat0*.12,-rateLimit,rateLimit);
      turn=clamp(rawYaw,-rateLimit,rateLimit);
      // Low-speed bar steer transitions to a banked turn. Body and head trail
      // the chassis; snapping the stick does not teleport either to the angle.
      const tilt=clamp(Math.atan(turn*st.speed/G),-.80,.80),w=14-.15*Math.min(18,st.speed);
      st.rollVelocity+=((tilt-st.bikeRoll)*w*w-2*.92*w*st.rollVelocity)*h;
      st.bikeRoll=clamp(st.bikeRoll+st.rollVelocity*h,-.84,.84);
      const fromBank=G*Math.tan(st.bikeRoll)/Math.max(1.35,st.speed);
      const leanShare=.43*clamp((st.speed-2.5)/6.5,0,1);
      const physicalTurn=clamp(mix(turn,fromBank,leanShare),-rateLimit,rateLimit);
      st.yawRate=damp(st.yawRate,physicalTurn,13+6/(1+st.speed*.2),h);
      st.lateralAccel=damp(st.lateralAccel,st.yawRate*st.speed,15,h);
      st.steerAngle=damp(st.steerAngle,Math.atan(WHEELBASE*st.yawRate/Math.max(1,st.speed))-
        clamp(st.rollVelocity*.010,-.023,.023)*clamp((st.speed-4)/7,0,1),23,h);
      utilisation=clamp(Math.abs(st.lateralAccel)/(G*surface.grip+.001),0,1.2);
      st.slip=damp(st.slip,Math.max(0,utilisation-.67)*1.7+st.brake*.12,8,h);
      horizontal=st.speed*slopeCos;
      this._hv=horizontal;
    }else{
      // No tyre steering, reorientation or braking in the air.
      st.yawRate=damp(st.yawRate,0,9,h);st.slip=damp(st.slip,0,8,h);
      horizontal=this._hv;st.speed=Math.hypot(horizontal,st.verticalSpeed);
      st.longAccel=damp(st.longAccel,0,7,h);st.lateralAccel=damp(st.lateralAccel,0,8,h);
      st.rollVelocity*=Math.exp(-4*h);st.bikeRoll=clamp(st.bikeRoll+st.rollVelocity*h,-.84,.84);
      st.steerAngle=damp(st.steerAngle,0,6,h);
    }
    const vYaw=st.grounded?st.yawRate:0;
    const sd0=horizontal*Math.cos(oldHeading)/correction;
    const halfHeading=oldHeading+.5*h*(vYaw-k*sd0);
    const sd=horizontal*Math.max(.08,Math.cos(halfHeading))/correction,ld=horizontal*Math.sin(halfHeading);
    st.s=Math.min(this.course.length,s0+sd*h);
    st.lateral=lat0+ld*h;
    const n=this._road(st.s),k1=num(n.curvature);
    st.headingError=clamp(oldHeading+vYaw*h-(k+k1)*.5*(st.s-s0),-1.47,1.47);
    const width=Math.max(1.02,num(n.width,4)),limit=width*.5-.32;
    if(Math.abs(st.lateral)>limit){
      const side=Math.sign(st.lateral),inward=Math.max(0,ld*side),normalV=Math.abs(horizontal*Math.sin(st.headingError));
      st.lateral=side*Math.max(.08,limit-.007);
      if(inward>4.4&&normalV>4.1&&this._safeT===0){
        this._crash('wall');return;
      }
      if(inward>.55&&this._wallCool===0){
        st.scrapes++;st.impact=Math.max(st.impact,clamp(.14+inward*.10,.18,.69));
        const tangent=Math.sqrt(Math.max(0,horizontal*horizontal-inward*inward));
        const loss=clamp(tangent/Math.max(.01,horizontal)*(.974-.012*inward),.75,.97);st.speed*=loss;this._hv*=loss;
        this._emit('scrape',{side,intensity:st.impact});this._wallCool=.68;
      }
      if(st.headingError*side>0)st.headingError=-side*Math.min(.044,Math.atan2(.085*inward,Math.max(1,horizontal)));
      if(st.yawRate*side>0)st.yawRate*=.17;
    }
    const ground=this._ground(n,st.lateral),previousGround=this._ground(q,lat0);
    const groundVy=grade*sd-Math.tan(bank)*ld;
    const hopped=pressed&&this._nextHop===0&&st.grounded&&oldSpeed>1.5;
    // A ramp works because the road curves away faster than gravity can bend
    // the trajectory, not because a feature marker or animation fires.
    const vy0=st.grounded?groundVy+(hopped?2.45:0):st.verticalSpeed;
    const oldY=st.grounded?previousGround:st.y;
    const ballisticY=oldY+vy0*h-.5*G*h*h;
    if(st.grounded && (hopped||(st.speed>2.4&&ballisticY>ground+.00015))){
      st.grounded=false;st.launches++;st.flightTime=0;st.peakAir=0;
      if(hopped)this._nextHop=.6;
      this._emit('launch',{kind:hopped?'hop':'terrain',verticalSpeed:vy0});
    }
    if(!st.grounded){
      st.y=ballisticY;st.verticalSpeed=vy0-G*h;st.flightTime+=h;
      if(st.y<=ground+.00002&&st.verticalSpeed<=(ground-previousGround)/h+.12){
        const relative=Math.max(0,(ground-previousGround)/h-st.verticalSpeed);
        const flight=st.flightTime,substantial=flight>.085;
        st.grounded=true;st.y=ground;st.verticalSpeed=(ground-previousGround)/h;
        const newGrade=this._grade(n,st.s),alongPlan=Math.cos(st.headingError);
        // Project the incoming velocity onto the landing plane; don't turn the
        // full vertical fall into a forward speed bonus on every impact.
        const slope=newGrade*alongPlan/clamp(this._flat(n)-k1*st.lateral,.43,1.8)-Math.tan(num(n.bank))*Math.sin(st.headingError);
        st.speed=clamp((this._hv+(vy0-G*h)*slope)/Math.sqrt(1+slope*slope),0,34);
        if(substantial){st.lands++;st.lastLandingSpeed=relative;st.lastAirtime=flight;
          st.impact=Math.max(st.impact,clamp(relative*.135,0,1));
          landV=relative;this._emit('land',{verticalSpeed:relative,airtime:flight,height:st.peakAir});
        }
        st.flightTime=0;
      }
    }else{st.y=ground;st.verticalSpeed=(ground-previousGround)/h;}
    st.groundY=ground;st.airHeight=Math.max(0,st.y-ground);
    if(!st.grounded)st.peakAir=Math.max(st.peakAir,st.airHeight);
    const surf=surfaces[n.surface]||surfaces.stone;
    st.treadSpacing=clamp(num(n.feature?.tread,surf.step||.49),.15,1.1);
    const phase=st.s/st.treadSpacing,move=clamp(horizontal/8,0,1);
    st.stepPhase=phase-Math.floor(phase);
    st.stairStrike*=Math.exp(-27*h);
    const frontO=WHEELBASE*.48,rearO=-WHEELBASE*.52,ahead=Math.min(this.course.length,st.s+frontO),back=Math.max(0,st.s+rearO);
    const frontRoad=this._road(ahead),rearRoad=this._road(back);
    if(st.grounded&&move>.005){
      for(const [axle,offset,isFront] of [[frontRoad,frontO,true],[rearRoad,rearO,false]]){
        const f=axle.feature,mat=axle.surface;
        const amount=mat==='stairs'?1:mat==='cobble'?.32:mat==='wood'?.12:mat==='brick'?.10:0;
        if(!amount)continue;
        const spacing=clamp(num(f?.tread,(surfaces[mat]||surfaces.stone).step||.49),.15,1.1),origin=f?.from||0;
        const t0=s0+offset,t1=st.s+offset;if(t1<0||t0>=this.course.length)continue;
        // Spatial crossings at the ACTUAL individual axle, including arriving
        // at and leaving a material boundary one wheelbase apart.
        const hits=Math.max(0,Math.floor((t1-origin)/spacing)-Math.floor((t0-origin)/spacing));
        if(!hits)continue;
        const kick=amount*move*(.12+.12*Math.min(1.7,horizontal/12));
        if(isFront){this._fv+=hits*kick;st.frontStrikes+=hits;}
        else {this._rv+=hits*kick*.80;st.rearStrikes+=hits;}
        st.stairStrike=Math.max(st.stairStrike,amount*move*(isFront?.97:.51));
      }
    }
    if(landV){this._fv+=Math.min(3.3,.26*landV);this._rv+=Math.min(2.7,.20*landV);this._headV-=Math.min(.47,.043*landV);}
    const on=st.grounded,brakeDive=on?Math.max(0,-st.longAccel)*.0060:0;st.brakeDive=damp(st.brakeDive,brakeDive,16,h);
    const terrain=on?move*surf.rough:0;
    const fine=terrain*(.0028*Math.sin(st.s*6.17+.6*Math.sin(st.s*.73))+.0013*Math.sin(st.s*11.9));
    const frontTarget=on?st.brakeDive+fine:-.021,rearTarget=on?clamp(st.longAccel*.0028,-.022,.014)+fine*.72:-.019;
    this._fv+=((frontTarget-st.forkTravel)*510-26*this._fv)*h;
    this._rv+=((rearTarget-st.rearTravel)*445-25*this._rv)*h;
    st.forkTravel=clamp(st.forkTravel+this._fv*h,-.033,.128);
    st.rearTravel=clamp(st.rearTravel+this._rv*h,-.029,.115);
    st.suspension=-(.57*st.forkTravel+.43*st.rearTravel);
    const headTarget=.60*st.suspension-.009*st.tuck;
    this._headV+=((headTarget-st.headHeave)*127-17*this._headV)*h;st.headHeave=clamp(st.headHeave+this._headV*h,-.095,.041);
    st.stairPulse=n.surface==='stairs'?st.stairStrike:0;
    st.shake=damp(st.shake,clamp(.43*terrain+.32*st.stairStrike+.43*st.impact,0,1),12,h);
    st.contact=damp(st.contact,on?1:0,20,h);
    st.lean=st.bikeRoll;
    st.bodyRoll=damp(st.bodyRoll,st.bikeRoll*(.52+.22*clamp(st.speed/18,0,1)),6.4,h);
    st.headRoll=damp(st.headRoll,st.bodyRoll*.28,4.9,h);
    st.flowSpeed=damp(st.flowSpeed,st.speed,7.4,h);
    const deltaFork=st.forkTravel-st.rearTravel;
    if(on){
      const axleGrade=(frontRoad.y-rearRoad.y)/Math.max(.01,ahead-back);
      const axlePitch=Math.atan2(axleGrade*Math.cos(st.headingError),this._flat(n))-Math.atan(deltaFork/WHEELBASE);
      const angular=clamp((axlePitch-st.pitch)*156-21.6*st.pitchVelocity,-12,12);
      st.pitchVelocity=clamp(st.pitchVelocity+angular*h,-1.7,1.7);
    }else{
      // Gravity bends the *trajectory*, not the frame about its own centre.
      // Preserve takeoff attitude, then let a limited rider posture adjustment
      // quietly prepare the bike for landing; never glue pitch to vertical speed.
      if(st.flightTime<=h+.00001)st.pitchVelocity=clamp(st.pitchVelocity,-.32,.32);
      const prepare=clamp((st.flightTime-.12)/.42,0,1);
      const target=clamp(Math.atan(this._grade(n,st.s)/this._flat(n)),-.21,.1);
      const riderTorque=prepare*clamp((target-st.pitch)*3.15-1.7*st.pitchVelocity,-.82,.82);
      st.pitchVelocity=clamp(st.pitchVelocity+riderTorque*h,-.55,.55);
    }
    st.pitch=clamp(st.pitch+st.pitchVelocity*h,-.93,.75);st.bikePitch=st.pitch;
    st.bodyPitch=damp(st.bodyPitch,st.pitch*.80+clamp(st.longAccel,-9,5)*.002,6.2,h);
    st.surface=n.surface||'stone';st.zone=n.zone||'';st.width=width;st.feature=n.feature||null;
    const crowd=Number.isFinite(n.crowd)?clamp(n.crowd,0,1):
      (/finish|piazza|ferrari|funicular|castel/i.test(st.zone)?1:(/bridge|spectator|jump|start|drop|gate/i.test(String(n.feature?.type||''))? .72:.12));
    st.crowd=damp(st.crowd,crowd,1.8,h);
    while(st.checkpointIndex+1<this.checkpoints.length&&st.s>=this.checkpoints[st.checkpointIndex+1].s){
      st.checkpointIndex++;st.checkpointS=this.checkpoints[st.checkpointIndex].s;
      this._emit('checkpoint',{index:st.checkpointIndex,id:this.checkpoints[st.checkpointIndex].id});
    }
    if(st.s>=this.course.length-.00001){st.finished=true;this._emit('finish',{time:st.clock});}
  }
}
