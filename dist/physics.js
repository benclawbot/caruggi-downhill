/**
 * Drop Line | fixed-step bicycle riding model (SI units).
 * The bike has a world-space velocity expressed in the road's local moving
 * frame; the centreline is NOT a rail. Positive lateral/yaw/lean is right.
 * y is the contact reference, not eye height. Air follows independent gravity.
 */
const G=9.81, H=1/120;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const num=(x,f=0)=>Number.isFinite(x)?x:f;
const mix=(a,b,t)=>a+(b-a)*t;
const damp=(a,b,k,h)=>mix(a,b,1-Math.exp(-k*h));
const surfaces={
  asphalt:{grip:.94,roll:.012,rough:.075,step:0},
  stone:  {grip:.87,roll:.018,rough:.21,step:0},
  cobble: {grip:.75,roll:.027,rough:.42,step:.24},
  stairs: {grip:.70,roll:.038,rough:.98,step:.395},
  brick:  {grip:.82,roll:.020,rough:.25,step:.30},
  wood:   {grip:.78,roll:.018,rough:.20,step:.18},
  gravel: {grip:.69,roll:.035,rough:.58,step:0}
};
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
    this.state={s,lateral:0,speed:0,y:num(q.y),groundY:num(q.y),airHeight:0,grounded:true,verticalSpeed:0,
      lean:0,pitch:Math.atan(this._grade(q,s)/this._flat(q)),headingError:0,yawRate:0,suspension:0,shake:0,impact:0,
      steer:0,brake:0,pedal:0,surface:q.surface||'stone',zone:q.zone||'',width:num(q.width,4),treadSpacing:num(q.feature?.tread,.395),
      clock:0,crashed:false,crashes:0,scrapes:0,finished:false,checkpointIndex:ci,checkpointS:this.checkpoints[ci].s,
      lands:0,launches:0,lastLandingSpeed:0,lastAirtime:0,flightTime:0,peakAir:0,stairPulse:0,
      contact:.99,slip:0,crowd:0,feature:q.feature||null,stepPhase:0,steerInput:0,brakeInput:0};
    this.events=[];this._acc=0;this._hv=0;this._sv=0;this._prevHop=false;this._nextHop=0;
    this._wallCool=0;this._impactClock=0;this._recovery=0;this._safeT=0;
    return this.state;
  }
  respawn() {
    const st=this.state,s=clamp(st.checkpointS,0,this.course.length),q=this._road(s);
    Object.assign(st,{s,lateral:0,speed:2.7,y:num(q.y),groundY:num(q.y),airHeight:0,grounded:true,
      verticalSpeed:0,lean:0,pitch:Math.atan(this._grade(q,s)/this._flat(q)),headingError:0,yawRate:0,suspension:0,shake:0,
      impact:0,steer:0,brake:0,pedal:0,crashed:false,finished:false,flightTime:0,stairPulse:0,
      surface:q.surface||'stone',zone:q.zone||'',width:num(q.width,4),treadSpacing:num(q.feature?.tread,.395),feature:q.feature||null,slip:0});
    this._hv=2.7;this._sv=0;this._wallCool=.55;this._safeT=.33;this._recovery=0;this._nextHop=.35;
    this._emit('respawn',{checkpoint:st.checkpointIndex});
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
    let horizontal=this._hv, turn=0, utilisation=0;
    if(st.grounded){
      const grav=-G*slope*slopeCos;
      const bDecel=st.brake*(surface.grip*G*slopeCos*.92);
      const pedalAcc=st.pedal*3.5/(1+Math.pow(oldSpeed/6.7,2.65));
      const resistance=G*surface.roll*slopeCos+.0048*oldSpeed*oldSpeed + .15*Math.max(0,oldSpeed-22);
      st.speed=clamp(oldSpeed+(grav+pedalAcc-resistance-bDecel)*h,0,29);
      const grip=G*surface.grip*slopeCos*Math.sqrt(Math.max(.27,1-.65*st.brake*st.brake));
      const wheelLimit=st.speed*Math.tan(.54)/1.18;
      const tyreLimit=(grip+Math.sign(st.steer)*G*Math.sin(bank))/Math.max(1.35,st.speed);
      const rateLimit=Math.max(0,Math.min(wheelLimit,tyreLimit));
      // Neutral bars retain world heading. Optional assistance can be exposed by
      // the UI; its default is zero, and it never teleports the rider laterally.
      const rawYaw=st.steer*rateLimit+assist*clamp(k*st.speed-oldHeading*.8-lat0*.11,-rateLimit,rateLimit);
      turn=clamp(rawYaw,-rateLimit,rateLimit);
      st.yawRate=damp(st.yawRate,turn,9+7/(1+st.speed*.2),h);
      utilisation=clamp(Math.abs(st.yawRate)*st.speed/(G*surface.grip+.001),0,1.2);
      st.slip=damp(st.slip,Math.max(0,utilisation-.66)*1.8+st.brake*.13,8,h);
      horizontal=st.speed*slopeCos;
      this._hv=horizontal;
    }else{
      // No tyre steering, reorientation or braking in the air.
      st.yawRate=damp(st.yawRate,0,9,h);st.slip=damp(st.slip,0,8,h);
      horizontal=this._hv;st.speed=Math.hypot(horizontal,st.verticalSpeed);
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
        const loss=clamp(.96-inward*.043,.76,.95);st.speed*=loss;this._hv*=loss;
        this._emit('scrape',{side,intensity:st.impact});this._wallCool=.68;
      }
      if(st.headingError*side>0)st.headingError=-side*Math.min(.045,.012+inward*.007);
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
        st.speed=clamp((this._hv+(vy0-G*h)*slope)/Math.sqrt(1+slope*slope),0,29);
        if(substantial){st.lands++;st.lastLandingSpeed=relative;st.lastAirtime=flight;
          st.impact=Math.max(st.impact,clamp(relative*.135,0,1));
          this._sv-=Math.min(3,relative*.30);this._emit('land',{verticalSpeed:relative,airtime:flight,height:st.peakAir});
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
    st.stairPulse=st.grounded&&n.surface==='stairs'?Math.pow(.5+.5*Math.cos(2*Math.PI*phase),4)*move:0;
    const texture=st.grounded?move*surf.rough:0;
    const roughDrive=texture*((surf.step?Math.sin(phase*2*Math.PI):Math.sin(st.s*9.41))*.008
      +.006*Math.sin(st.s*3.15+.6*Math.sin(st.s*1.17))+.003*Math.sin(st.s*12.1));
    // Spring is only camera/rider displacement; terrain and collision stay put.
    this._sv+=(1250*(roughDrive-st.suspension)-31*this._sv)*h;
    st.suspension=clamp(st.suspension+this._sv*h,-.095,.065);
    st.shake=damp(st.shake,clamp(.62*texture+.45*st.impact,0,1),12,h);
    st.contact=damp(st.contact,st.grounded?1:0,20,h);
    const targetLean=st.grounded?clamp(Math.atan(st.yawRate*st.speed/G),-.79,.79):st.lean*.94;
    st.lean=damp(st.lean,targetLean,7,h);
    const targetPitch=st.grounded?Math.atan(this._grade(n,st.s)*Math.cos(st.headingError)/this._flat(n)):Math.atan2(st.verticalSpeed,Math.max(2,this._hv))*.76;
    st.pitch=damp(st.pitch,clamp(targetPitch,-.93,.75),7.7,h);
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
