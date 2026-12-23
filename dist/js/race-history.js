// Local V5 timing / replay only. No network, account, shared ranking, inputs or sensor data.
// At most one clean record per course. Samples are measured poses (cm, ms, mrad),
// not an AI rider, spline down the middle, or capture of the user's screen.
const VERSION=1, MAX_ROWS=6200, MAX_SECS=7200, MAX_BYTES=700000, HZ=15;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),finite=Number.isFinite;
const number=(v,d=0)=>finite(v)?v:d, lerp=(a,b,t)=>a+(b-a)*t;
const allowedId=s=>typeof s==='string'&&s.length<80&&/^[a-z0-9-]+$/.test(s);
const cleanTime=t=>finite(t)&&t>0&&t<=MAX_SECS;
const int=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const dose=(v,k)=>Math.round(number(v)*k);
// 0 t in ms, 1 s in cm, 2 lateral cm, 3 world Y cm, 4 clearance cm,
// 5 heading error in mrad, 6 bike roll mrad, 7 bike pitch mrad, 8 speed cm/s,
// 9 brake pressure %, 10 suspension travel mm, 11 front steer mrad, 12 grounded.
function packet(st){return [dose(st.clock,1000),dose(st.s,100),dose(st.lateral,100),dose(st.y,100),dose(st.airHeight,100),dose(st.headingError,1000),dose(st.bikeRoll??st.lean,1000),dose(st.bikePitch??st.pitch,1000),dose(st.speed,100),dose(st.brake,100),dose(st.forkTravel,1000),dose(st.steerAngle,1000),st.grounded===false?0:1]}
function lower(rows,value,col=0){let l=0,r=rows.length;while(l<r){const m=(l+r)>>1;if(rows[m][col]<value)l=m+1;else r=m}return l}
function fraction(a,b,x){return b>a?clamp((x-a)/(b-a),0,1):0}
function sampleRows(run,time){
 const rows=run.rows, x=clamp(number(time),0,run.time)*1000,i=clamp(lower(rows,x),1,rows.length-1),a=rows[i-1],b=rows[i];
 // A discarded/ineligible replay may contain a checkpoint recovery. Cut at the
 // recorded discontinuity rather than showing a bike flying backwards.
 const f=b[1]+2<a[1]?(x<b[0]?0:1):fraction(a[0],b[0],x);
 const n=(k,scale)=>lerp(a[k],b[k],f)/scale, s=n(1,100),clock=clamp(time,0,run.time),speed=n(8,100),lean=n(6,1000),pitch=n(7,1000),airHeight=n(4,100),y=n(3,100),grounded=(f<.5?a:b)[12]===1,brake=n(9,100),forkTravel=n(10,1000);
 return {clock,s,lateral:n(2,100),y,groundY:y-airHeight,airHeight,headingError:n(5,1000),lean,bikeRoll:lean,bodyRoll:lean*.62,headRoll:lean*.16,pitch,bikePitch:pitch,bodyPitch:pitch*.8,speed,flowSpeed:speed,brake,forkTravel,rearTravel:forkTravel*.6,suspension:-forkTravel*.74,headHeave:-forkTravel*.43,steerAngle:n(11,1000),grounded,contact:grounded?1:0,pedal:1-brake,tuck:clamp((speed-7)/11,0,1),impact:0,shake:0};
}
export function sampleRun(run,time){return run?.rows?.length>=2&&finite(time)?sampleRows(run,time):null}
export function timeAtStation(run,s){
 if(!run?.rows?.length||!finite(s))return null;
 const rows=run.rows,x=Math.round(s*100);
 if(x<rows[0][1]||x>rows.at(-1)[1])return null;
 if(x===rows[0][1])return rows[0][0]/1000;
 const i=clamp(lower(rows,x,1),1,rows.length-1),a=rows[i-1],b=rows[i];
 return lerp(a[0],b[0],fraction(a[1],b[1],x))/1000;
}
export function raceDelta(run,st){const then=timeAtStation(run,st?.s);return then===null||!finite(st?.clock)?null:st.clock-then}
export function sectorDelta(run,st,course,rec){
 if(!rec||!rec.eligible||run?.courseId!==course?.id||!course?.zones?.length)return null;
 const delta=raceDelta(run,st);if(delta===null)return null;
 const i=zoneAt(course.zones,st.s),z=course.zones[i],a=rec.sectorStartTimes[i],b=timeAtStation(run,z.from);
 return finite(a)&&b!==null?delta-(a-b):null;
}
function zoneAt(zones,s){let i=0,n=zones.length;while(i+1<n){const j=(i+n)>>1;if(zones[j].from<=s)i=j;else n=j}return i}
function peakScore(a){return a.airtime+Math.min(a.height,8)*.38}
// Keep the most noteworthy jumps, not e.g. every little wheel unloading.
function rankPeaks(all){return all.slice().sort((a,b)=>peakScore(b)-peakScore(a)||a.start-b.start).slice(0,5)}
function cleanSplits(splits,time,n){
 const result={};if(!splits||typeof splits!=='object')return result;
 let prev=-1;for(let i=0;i<n;i++){const t=splits[i];if(finite(t)&&t>=0&&t>=prev&&t<=time+.01){result[i]=t;prev=t}}
 return result;
}
export class RaceRecorder{
 constructor(course,startState,{practice=false}={}){
  this.course=course;this.courseId=course.id;this.rows=[];this.sectorStartTimes={};this.step=1/HZ;
  this.eligible=!practice&&startState&&Math.abs(startState.s)<.02&&Math.abs(startState.clock)<.02;
  this.finished=false;this.overflow=false;this.lastT=-1;this.lastS=-1;this.lastCheckpoint=0;
  this.nextZone=0;this.jumps=[];this.capture(startState);
 }
 invalidate(){this.eligible=false}
 capture(st,events=[]){
  if(!st||this.finished||this.overflow)return;
  if(!finite(st.s)||!finite(st.clock)||!finite(st.y)||st.clock<0||st.clock>MAX_SECS||st.s<-.02||st.s>this.course.length+.02){this.invalidate();this.overflow=true;return}
  if(st.clock<this.lastT-.0001||st.s+.06<this.lastS||st.crashed||st.crashes>0)this.invalidate();
  const prevT=this.lastT, prevS=this.lastS;
  const zones=this.course.zones||[];
  while(this.nextZone<zones.length&&zones[this.nextZone].from<=st.s+1e-8){
   const z=zones[this.nextZone].from;
   if(prevS<0){if(Math.abs(z-st.s)<.01)this.sectorStartTimes[this.nextZone]=st.clock}
   else this.sectorStartTimes[this.nextZone]=lerp(prevT,st.clock,fraction(prevS,st.s,z));
   this.nextZone++;
  }
  let snap=!this.rows.length||st.finished;
  for(const e of events){
   if(e.type==='crash'||e.type==='respawn'){this.invalidate();snap=true}
   if(e.type==='checkpoint')this.lastCheckpoint=Math.max(this.lastCheckpoint,e.index||0);
   if(e.type==='land'){
    snap=true;const finish=number(e.time,st.clock),airtime=number(e.airtime),height=number(e.height);
    if(airtime>=.16&&height>=.03){this.jumps.push({start:Math.max(0,finish-airtime),end:finish,s:number(e.s,st.s),airtime,height:Math.max(0,height),impact:Math.max(0,number(e.verticalSpeed))});
     if(this.jumps.length>16)this.jumps=rankPeaks(this.jumps)}
   }else if(e.type==='launch')snap=true;
  }
  this.lastT=st.clock;this.lastS=st.s;
  if(!snap&&this.rows.length&&st.clock*1000-this.rows.at(-1)[0]<this.step*1000-.51)return;
  this._add(packet(st));
 }
 _add(row){
  const last=this.rows.at(-1);if(last&&row[0]<=last[0]){if(row[0]===last[0])this.rows[this.rows.length-1]=row;return}
  // Slow runs remain bounded. Keep real samples and always keep the start and
  // current end (not dropping e.g. the first ten minutes from a slow rider).
  if(this.rows.length>=MAX_ROWS-1){this.rows=this.rows.filter((_,i,a)=>i%2===0||i===a.length-1);this.step*=2}
  this.rows.push(row);
 }
 _view(st,eligible=false){
  if(this.overflow||!this.rows.length||!st||!finite(st.clock)||st.clock<=0)return null;
  let rows=this.rows.slice(),p=packet(st),end=rows.at(-1);
  if(p[0]>end[0])rows.push(p);else if(p[0]===end[0])rows[rows.length-1]=p;
  if(rows.length<2)return null;
  return {version:VERSION,courseId:this.courseId,length:this.course.length,eligible,time:st.clock,rows,highlights:rankPeaks(this.jumps)};
 }
 snapshot(st){return this._view(st,false)}
 finish(st){
  if(this.finished)return this.result;this.capture(st);this.finished=true;
  const n=(this.course.checkpoints||[]).filter(c=>(typeof c==='number'?c:c.s)<this.course.length).length;
  const complete=st&&st.finished&&Math.abs(st.s-this.course.length)<.03&&(n<2||this.lastCheckpoint>=n-1||(st.checkpointIndex>=n-1));
  this.result=this._view(st,!!(complete&&this.eligible&&st.crashes===0));return this.result;
 }
}
// Strict bounds on serialized and parsed integer data: localStorage is not a
// trusted input. A corrupt record is ignored without breaking the ride menu.
function validateRun(r,c){
 if(!r||r.version!==VERSION||r.eligible!==true||r.courseId!==c.id||!finite(r.length)||Math.abs(r.length-c.length)>.001||!cleanTime(r.time)||!Array.isArray(r.rows)||r.rows.length<2||r.rows.length>MAX_ROWS||!Array.isArray(r.highlights)||r.highlights.length>5)return false;
 const rows=r.rows;let prev=-1,s0=-1;
 for(const f of rows){if(!Array.isArray(f)||f.length!==13||!int(f[0],0,MAX_SECS*1000)||f[0]<=prev||!int(f[1],0,Math.ceil(c.length*100))||f[1]<s0||
 !int(f[2],-2000,2000)||!int(f[3],-4000000,4000000)||!int(f[4],0,20000)||!int(f[5],-3200,3200)||!int(f[6],-3200,3200)||!int(f[7],-3200,3200)||!int(f[8],0,5000)||!int(f[9],0,100)||!int(f[10],-150,300)||!int(f[11],-3200,3200)||!int(f[12],0,1))return false;prev=f[0];s0=f[1];}
 if(rows[0][0]>2||rows[0][1]>2||Math.abs(rows.at(-1)[1]/100-c.length)>.015||Math.abs(rows.at(-1)[0]/1000-r.time)>.001)return false;
 return r.highlights.every(h=>h&&[h.start,h.end,h.airtime,h.height,h.impact,h.s].every(finite)&&h.start>=0&&h.end<=r.time+.001&&h.end>h.start&&h.airtime>=.16&&h.airtime<=20&&h.height>=0&&h.height<200&&h.s>=0&&h.s<=c.length+.01);
}
function safeStorage(){try{return globalThis.localStorage||null}catch{return null}}
export class RaceHistory{
 constructor(storage=safeStorage()){this.storage=storage;this.cache=new Map();this.pending=new Set()}
 _read(key){try{const json=this.storage?.getItem(key);if(typeof json==='string'&&json.length<=MAX_BYTES)return JSON.parse(json)}catch{}return null}
 _load(c){
  if(!c||!allowedId(c.id))return null;
  const obj=this._read('caruggi.v5.pb.'+c.id);
  let best=validateRun(obj?.run,c)?{time:obj.run.time,splits:cleanSplits(obj.splits,obj.run.time,c.checkpoints?.length||1),run:obj.run}:null;
  if(c.id==='genova-righi-zecca'){
   const legacy=this._read('caruggi.v2.record');
   if(cleanTime(legacy?.time)&&(!best||legacy.time<best.time-.00001))best={time:legacy.time,splits:cleanSplits(legacy.splits,legacy.time,c.checkpoints?.length||1),run:null};
  }
  return best;
 }
 get(c){if(!c||!allowedId(c.id))return null;if(!this.cache.has(c.id))this.cache.set(c.id,this._load(c));return this.cache.get(c.id)}
 consider(c,run,splits={}){
  const stored=this._load(c),local=this.get(c);let prev=local;
  if(stored&&(!prev||stored.time<prev.time)){prev=stored;this.cache.set(c.id,prev)}
  if(!validateRun(run,c)||(prev&&run.time>=prev.time-.00001))return {record:prev,isPB:false,persisted:!this.pending.has(c.id)};
  const record={time:run.time,splits:cleanSplits(splits,run.time,c.checkpoints?.length||1),run};
  let persisted=false;try{const v=JSON.stringify({run,splits:record.splits});if(v.length<=MAX_BYTES&&this.storage){this.storage.setItem('caruggi.v5.pb.'+c.id,v);persisted=true}}catch{}
  if(!persisted)this.pending.add(c.id);else this.pending.delete(c.id);
  this.cache.set(c.id,record);return {record,isPB:true,persisted};
 }
}
const SLOW=.35;
function clips(run,highlights){
 if(!highlights||!run.highlights.length)return [{a:0,b:run.time,focus:null}];
 // A highlight reel uses the best three in course order so the spectator keeps
 // a sense of the descent. Don't show overlapping clips twice.
 const arr=run.highlights.slice(0,3).map(h=>({a:Math.max(0,h.start-1.1),b:Math.min(run.time,h.end+1.05),focus:h})).sort((a,b)=>a.a-b.a),out=[];
 for(const c of arr){const p=out.at(-1);if(p&&p.b>c.a){if(peakScore(c.focus)>peakScore(p.focus))out[out.length-1]=c}else out.push(c)}return out;
}
export class ReplayPlayer{
 constructor(run,{highlights=false}={}){this.run=run;this.highlights=!!(highlights&&run.highlights.length);this.clips=clips(run,this.highlights);this.angle='auto';this.restart()}
 restart(){this.clip=0;this.time=this.clips[0].a;this.done=false;return this.frame}
 setAngle(a){if(['auto','chase','trackside','front'].includes(a))this.angle=a;return this.frame}
 seek(s){if(!finite(s))return this.frame;
  let nearest=this.clips[0].a,ni=0,d=Infinity;for(let i=0;i<this.clips.length;i++){const c=this.clips[i],val=clamp(s,c.a,c.b);if(Math.abs(val-s)<d){d=Math.abs(val-s);nearest=val;ni=i}}
  this.clip=ni;this.time=nearest;this.done=ni===this.clips.length-1&&nearest>=this.clips[ni].b;return this.frame;
 }
 // Split real time at time-scale boundaries. The slow-motion duration then
 // stays correct at 30/60/120 Hz rather than being picked by a render frame.
 _segment(){const t=this.time, span=this.clips[this.clip],bounds=[span.b];let hot=null,next=Infinity;
  for(const h of this.run.highlights){const a=h.start-.16,b=h.end+.24;
   if(t>=a-1e-7&&t<b-1e-7){hot=h;bounds.push(b)}else if(a>t+1e-7)next=Math.min(next,a)
  }if(finite(next))bounds.push(next);
  return {hot,bound:Math.min(...bounds.filter(v=>v>t+1e-7),span.b),rate:hot?SLOW:1};
 }
 advance(dt){
  if(!finite(dt)||dt<=0||this.done)return this.frame;let real=Math.min(2,dt);
  for(let i=0;i<16&&real>1e-7&&!this.done;i++){
   const c=this.clips[this.clip],{rate,bound}=this._segment(),needed=Math.max(0,bound-this.time)/rate;
   if(real+1e-8<needed){this.time+=real*rate;break}
   real=Math.max(0,real-needed);this.time=bound;
   if(this.time>=c.b-1e-7){if(this.clip>=this.clips.length-1){this.done=true;break}this.clip++;this.time=this.clips[this.clip].a;}
  }return this.frame;
 }
 get frame(){
  const {hot,rate}=this._segment(),c=this.clips[this.clip];const a=this.angle==='auto'?(hot?'trackside':this.highlights?(this.time<c.focus.start?'chase':'front'):['chase','front','trackside'][Math.floor(this.time/6)%3]):this.angle;
  const subject=sampleRun(this.run,this.time);let anchorS=hot?.s??null,anchorHeight=0;
  if(a==='trackside'&&hot){const mid=sampleRun(this.run,(hot.start+hot.end)*.5);anchorS=mid?.s??anchorS;anchorHeight=Math.max(0,mid?.airHeight||0)}
  // Trackside angle otherwise works as a panning rig just within the street edge.
  return {state:subject,angle:a,rate,time:this.time,duration:this.run.time,done:this.done,anchorS,anchorHeight,clipIndex:this.clip,clipCount:this.clips.length};
 }
}
