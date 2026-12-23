// Capture the actual per-frame output applied by HelmetRig and Cockpit.draw over a physical ride.
// No hand-authored pose samples or substituted keyframes. All reported offsets are *additional*
// to the unchanged baseline fork spring and stabilized helmet used by V4.
import fs from 'node:fs';import {createHash} from 'node:crypto';
import {course} from '../dist/course.mjs';import {BikePhysics, FIXED_STEP as H} from '../dist/physics.js';import {HelmetRig} from '../dist/js/helmet.js';import {testRider} from '../tests/ride-pilot.mjs';
const root=new URL('../',import.meta.url),point=(...args)=>{const p=course.point(...args);return[p.x,p.y,p.z]},sample=course.sample;
const runs=[30,60,120].map(hz=>({hz,r:new HelmetRig(),stairs:[],land:[]}));const b=new BikePhysics(course),landings=[];let n=0;
while(!b.state.finished&&n<40000){b.update(H,testRider(b));n++;for(const e of b.events){if(e.type==='land')landings.push({time:e.time,s:e.s,drop:e.verticalSpeed,air:e.airtime});}
 for(const g of runs)if(n%(120/g.hz)===0){const st=b.state,p=g.r.step(st,1/g.hz,'ride',1,16/9,sample,point),f=p.feel;
  if(st.surface==='stairs'&&st.grounded&&st.speed>1&&Math.abs(f.landing)<.01)g.stairs.push({bar:f.barY,head:f.headY,turn:f.nod});
  if(f.landing>0&&landings.length)g.land.push({time:landings.at(-1).time,y:f.headY,nod:f.nod,age:st.clock-landings.at(-1).time});}}
const fmt=(n,nf=4)=>+n.toFixed(nf);
const data=runs.map(g=>({fps:g.hz,stairFrames:g.stairs.length,stairBarRmsMm:fmt(Math.sqrt(g.stairs.reduce((a,x)=>a+x.bar*x.bar,0)/g.stairs.length)*1000,2),
 stairHeadRmsMm:fmt(Math.sqrt(g.stairs.reduce((a,x)=>a+x.head*x.head,0)/g.stairs.length)*1000,2),
 stairNodRmsDegrees:fmt(Math.sqrt(g.stairs.reduce((a,x)=>a+x.turn*x.turn,0)/g.stairs.length)*180/Math.PI,3),
 landings:landings.map(e=>{const a=g.land.filter(f=>f.time===e.time&&f.age<.2);
  return {stationM:fmt(e.s,1),verticalMps:fmt(e.drop,2),hangSeconds:fmt(e.air,2),
  peakAdditionalDipMm:fmt(-Math.min(0,...a.map(x=>x.y))*1000,2),peakAdditionalNodDegrees:fmt(-Math.min(0,...a.map(x=>x.nod))*180/Math.PI,3)};})}));
const report={course:course.id,method:'Live production 120Hz BikePhysics, test rider, production HelmetRig at three paint rates. Millimetres/euler degrees are V5 secondary offsets above V4. Metrics exclude stationary, airborne and the landing impulse from stair averages; first 0.2s after contact used for landing dip. Not human comfort testing.',sources:Object.fromEntries(['dist/js/ride-feel.js','dist/js/helmet.js','dist/js/cockpit.js','dist/physics.js','dist/course.mjs','tests/ride-pilot.mjs'].map(p=>[p,createHash('sha256').update(fs.readFileSync(new URL(p,root))).digest('hex')])),renderRates:data};
fs.mkdirSync(new URL('docs/v5-qa/',root),{recursive:true});fs.writeFileSync(new URL('docs/v5-qa/ride-feel.json',root),JSON.stringify(report,null,2)+'\n');
console.log(data.map(({stairFrames,stairBarRmsMm,stairHeadRmsMm,stairNodRmsDegrees,fps,landings})=>({fps,stairFrames,stairBarRmsMm,stairHeadRmsMm,stairNodRmsDegrees,hard:landings.find(x=>x.stationM>755&&x.stationM<760)})));
