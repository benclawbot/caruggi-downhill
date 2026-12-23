// Small secondary movements in the rider/frame, driven by the live fixed-step wheel contacts.
// Input is metres/seconds. No time-driven camera shake, device vibration, added acceleration
// or random input. The fall velocity itself belongs to BikePhysics, not this render rig.
const cap=(x,a,b)=>Math.min(b,Math.max(a,x)), fin=(x,f=0)=>Number.isFinite(x)?x:f;
const blank=()=>({headY:0,nod:0,barY:0,barPitch:0,fork:0,front:0,rear:0,landing:0});
const wheelbase=1.23, offsets=[wheelbase*.48,-wheelbase*.52];
function variation(tread){
 // Surface-relative irregular risers, shared by both axles. Not white noise per video frame.
 let h=Math.imul((tread|0)^0x5dab,0x45d9f3b);h=Math.imul(h^(h>>>16),0x45d9f3b);
 return .65+.69*((h^(h>>>15))>>>0)/4294967295;
}
export class RideFeelRig{
 constructor(){this.events=[];this.out=blank();this.reset()}
 reset(){this.events.length=0;this.prev=null;this.touch=-10;this.severity=0;Object.assign(this.out,blank());}
 step(st,mode,motion,qAt){
  const now=fin(st.clock),s=fin(st.s),front=fin(st.frontStrikes),rear=fin(st.rearStrikes),lands=fin(st.lands);
  const last=this.prev,h=last?now-last.t:0,ds=last?s-last.s:0,fx=cap(fin(motion,1),0,1);
  const reset=!last||h<0||h>.19||ds<-.03||ds>8||last.f>front||last.r>rear||last.l>lands||st.crashed||st.finished||mode!=='ride'||!fx;
  const out=this.out;
  if(reset){
   this.reset();
  }else if(h>0){
   if(lands>last.l){
    // When the exact 120 Hz event occurs between paint frames, the previous flight age and
    // the final airtime recover its timestamp. This keeps the compression independent of fps.
    this.touch=last.ground===false?last.t+cap(fin(st.lastAirtime)-last.air,0,h):now;
    this.severity=cap((fin(st.lastLandingSpeed)-.46)/7.6,0,1)*cap(fin(st.lastAirtime)/.21,0,1);
   }
   if(ds>.00005&&st.grounded!==false){
    for(let k=0;k<2;k++){
     const n=k?rear-last.r:front-last.f;if(n<1)continue;
     const end=s+offsets[k],q=qAt(end);if(q.surface!=='stairs')continue;
     const space=cap(fin(q.feature?.tread,fin(st.treadSpacing,.48)),.15,1.1),origin=fin(q.feature?.from);
     const idx=Math.floor((end-origin)/space+1e-8),hz=ds/(h*space),strideSpeed=ds/h;
     // Large dense flights feel loaded, not like 40 separate camera blows each second.
     const density=1/Math.sqrt(1+Math.max(0,hz/13-1)**2);
     const riser=cap(Math.abs(fin(q.grade)) * space/.105,.36,1.24);
     const strength=cap(strideSpeed/6,0,1)*(1+.10*cap((strideSpeed-8)/9,0,1))*riser*density;
     for(let j=Math.min(6,n)-1;j>=0;j--){
      const index=idx-j,age=(end-(origin+index*space))/ds*h;
      if(age<-.00001||age>h+.001)continue;
      this.events.push({t:now-cap(age,0,h),a:strength*variation(index),k});
     }
    }
   }
   let f=0,r=0,body=0,write=0;
   for(const e of this.events){const age=now-e.t;if(age>.28)continue;this.events[write++]=e;
    // Smooth compression then damped return to sag. More energy stays in the bike than
    // reaches the head. Separate front/rear timing gives natural pitch as well as travel.
    const v=e.a*Math.sin(age*(e.k?45:53))*Math.exp(-age*(e.k?18:21));
    if(e.k)r+=v;else f+=v;
    body+=(e.k?.42:.58)*e.a*Math.sin(31*age)*Math.exp(-age*19);
   }
   this.events.length=write;
   const age=now-this.touch,active=age>=0&&age<.82&&this.severity>0;
   // One smooth knee/neck compression and a small mechanical rebound, no added roll.
   const pulse=active?this.severity*Math.sin(15.2*age)*Math.exp(-age*8.3):0;
   const stairHead=cap(-.012*body,-.022,.009);
   out.front=f;out.rear=r;out.landing=pulse;
   out.headY=fx*(stairHead-.060*pulse);
   out.nod=fx*cap(-.0066*body-.035*pulse,-.035,.012);
   out.barY=fx*cap(-(.036*f+.024*r)-.042*pulse,-.058,.032);
   out.barPitch=fx*cap(.022*(r-f)-.026*pulse,-.046,.037);
   out.fork=fx*cap(.027*f+.018*pulse,-.015,.040);
  }
  this.prev={t:now,s,f:front,r:rear,l:lands,ground:st.grounded,air:fin(st.flightTime)};
  return out;
 }
}
