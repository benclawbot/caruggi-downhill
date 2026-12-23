import test from 'node:test';
import assert from 'node:assert/strict';
import course,{sampleCourse as p,coursePoint,features,zones,checkpoints,samples,length,verticalDrop} from '../dist/course.mjs';
const near=(a,b,e)=>assert.ok(Math.abs(a-b)<=e,`expected ${a} within ${e} of ${b}`);
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
test('route starts on Righi, finishes at Zecca, and measures 2200m in 3D with 279m net descent',()=>{
 near(p(0).y-p(length).y,verticalDrop,1e-8);assert.equal(length,2200);assert.equal(verticalDrop,279);
 let arc=0,prev=p(0);for(let k=1;k<=length*4;k++){let next=p(k*.25);arc+=d(prev,next);prev=next;}near(arc,2200,1e-6);
 assert.equal(p(0).zone,'lanterna');assert.equal(p(length).zone,'zecca');
});
test('clamped endpoints; finite path and orthonormal forward/right axes',()=>{
 assert.deepEqual(p(-24),p(0));assert.deepEqual(p(length+24),p(length));assert.deepEqual(p(NaN),p(0));
 for(const q of samples) {
  for(const key of ['x','y','z','s','heading','grade','curvature','width','tx','ty','tz','rx','rz','bank'])assert.ok(Number.isFinite(q[key]),key);
  near(Math.hypot(q.tx,q.ty,q.tz),1,1e-9);near(Math.hypot(q.rx,q.rz),1,1e-9);near(q.tx*q.rx+q.tz*q.rz,0,1e-9);
  near(q.ty,q.grade,1e-9);assert.ok(q.width>=1.76&&q.width<9);
 }
});
test('3D tangent follows actual road including launches; no vertical snaps at feature or theme changes',()=>{
 let maxGradeError=0;for(let s=.5;s<length-.5;s+=.5) {
  const a=p(s-.25),b=p(s+.25),q=p(s);
  const derivativeY=(b.y-a.y)/.5;maxGradeError=Math.max(maxGradeError,Math.abs(derivativeY-q.grade));
  const dx=b.x-a.x,dz=b.z-a.z,direction=Math.atan2(dx,-dz);
  assert.ok(Math.abs(direction-q.heading)<.005);
  assert.ok(Math.abs(a.y-b.y)<=.5&&Math.abs(a.width-b.width)<.18);
  assert.ok(Math.abs(a.heading-b.heading)<=.075);
 }
 assert.ok(maxGradeError<.065,`grade derivative disagreement ${maxGradeError}`);
 for(const s of [...zones.map(z=>z.from),...features.flatMap(f=>[f.from,f.s,f.to,f.lip,f.gapTo]).filter(Number.isFinite)]) {
  assert.ok(d(p(s-.001),p(s+.001))<.00201,'3D seam at '+s);
  assert.ok(Math.abs(p(s-.001).grade-p(s+.001).grade)<.003,'pitch seam at '+s);
 }
});
test('road strip has no folded edges or intersections in plan; geographically separate sections remain separated',()=>{
 for(const q of samples)assert.ok(Math.abs(q.curvature)*q.width/2<.43);
 // The short-distance local condition above covers neighbouring mesh segments.
 // All other pairs of 2m segments must have disjoint width-expanded capsules.
 const pointSegment=(a,b,c)=>{
  const dx=c.x-b.x,dz=c.z-b.z,den=dx*dx+dz*dz,u=den?Math.max(0,Math.min(1,((a.x-b.x)*dx+(a.z-b.z)*dz)/den)):0;
  return Math.hypot(a.x-b.x-u*dx,a.z-b.z-u*dz);
 };
 const orient=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
 let minClearance=Infinity;
 for(let i=0;i<length-2;i+=2)for(let j=i+30;j<length;j+=2){
  const a=samples[i],b=samples[i+2],c=samples[j],e=samples[Math.min(length,j+2)];
  const intersects=orient(a,b,c)*orient(a,b,e)<0&&orient(c,e,a)*orient(c,e,b)<0;
  assert.equal(intersects,false,'centreline crossing '+i+'/'+j);
  const dd=Math.min(pointSegment(a,c,e),pointSegment(b,c,e),pointSegment(c,a,b),pointSegment(e,a,b));
  const clearance=dd-(Math.max(a.width,b.width)+Math.max(c.width,e.width))/2;
  minClearance=Math.min(clearance,minClearance);
 }assert.ok(minClearance>9,'nonlocal road-edge clearance '+minClearance);
});
test('every station has exactly one zone and a declared material/surface; all primary map landmarks occur in order',()=>{
 const surfaces=new Set(['stairs','wood','asphalt','cobble','stone','brick']);
 for(let i=0;i<zones.length;i++){assert.equal(zones[i].from,(zones[i-1]?.to??0));assert.ok(zones[i].from<zones[i].to);assert.ok(zones[i].name&&zones[i].landmark&&zones[i].composition);}
 assert.equal(zones.at(-1).to,length);
 for(const q of samples){assert.ok(surfaces.has(q.surface));assert.equal(q.material,q.feature?.id==='station-chute'?'cobble':q.surface==='brick'?'creuza_lane':(q.surface==='stairs'&&q.feature?.style==='brick-nosings')?'creuza':q.surface==='stairs'?'stair':q.surface);assert.equal(zones[q.zoneIndex].id,q.zone);}
 const mapLandmarks=['lanterna-start','pratone-sharkfin','big-air','cavallo-hairpin','costa-road-gap','castelletto-drop','carbonara-sharkfin','lira-gap','zecca-gate'];
 let last=-1;for(const id of mapLandmarks){const f=features.find(f=>f.id===id);assert.ok(f.s>last,id);last=f.s;}
 assert.equal(features.find(f=>f.id==='big-air').lip-features.find(f=>f.id==='pratone-sharkfin').lip,300);
 assert.equal(features.find(f=>f.id==='costa-road-gap').gapTo-features.find(f=>f.id==='costa-road-gap').lip,10);
 for(let i=1;i<features.length;i++)assert.ok(features[i-1].to<=features[i].from);
});
test('bank is signed correctly: outside road edge rises on both handed turns; material lies on corresponding approach/landing',()=>{
 for(const f of features.filter(f=>f.bankDeg)){
  const station=f.lip===undefined?f.s:f.lip-1,sign=Math.sign(f.bankDeg);
  const outer=coursePoint(station,-sign),inner=coursePoint(station,sign);assert.ok(outer.y>inner.y+.20,f.id);
  const q=p(station);near(Math.tan(q.bank)*2*sign,outer.y-inner.y,1e-7);
 }
 for(const f of features.filter(x=>x.lip!==undefined)){
  assert.equal(p(f.lip-1).surface,'wood',f.id);
  assert.equal(p((f.gapTo+f.to)/2).surface,f.landingSurface??zones[p(f.gapTo+1).zoneIndex].surface,f.id);
 }
});
test('a simple gravity projectile separates from every lip and lands naturally again (no forced impulses)',()=>{
 for(const f of features.filter(x=>x.lip!==undefined)){
  const v=15,a=p(f.lip);let maxClear=0,left=false,land=0;
  for(let ds=.05;ds<50;ds+=.05){const t=ds/v;const y=a.y+a.grade*ds-9.81*t*t/2;const clear=y-p(f.lip+ds).y;maxClear=Math.max(maxClear,clear);if(clear>.07)left=true;if(left&&clear<=0){land=ds;break;}}
  assert.ok(maxClear>.25&&land>2&&land<36,`${f.id} separation ${maxClear}, landing ${land}`);
 }
});
test('the airborne tangent fits between the walls at each jump, including both sharkfins and the stair landing',()=>{
 for(const f of features.filter(x=>x.lip!==undefined)){
  const start=p(f.lip),v=15;let tookOff=false;
  for(let ds=.05;ds<35;ds+=.05){
   const q=p(f.lip+ds),dt=ds/v,clear=start.y+start.grade*ds-9.81*dt*dt/2-q.y;
   if(clear>.07)tookOff=true;if(tookOff&&clear<=0)break;
   const lateral=(start.x+start.tx*ds-q.x)*q.rx+(start.z+start.tz*ds-q.z)*q.rz;
   assert.ok(q.width/2-Math.abs(lateral)>.52,f.id+' would require steering in midair at '+q.s);
  }assert.ok(tookOff,f.id);
 }
});
test('checkpoints are ordered and off ramps and banks; default and named interfaces agree',()=>{
 assert.equal(course.sample,p);assert.equal(samples.length,length+1);assert.equal(checkpoints[0].s,0);
 let last=-1;for(const cp of checkpoints){assert.ok(cp.s>last&&cp.s<length);last=cp.s;const q=p(cp.s);assert.ok(!q.feature||q.feature.type==='start',cp.name);assert.ok(Math.abs(q.curvature)<.04&&Math.abs(q.bank)<.01,cp.name);}
});
