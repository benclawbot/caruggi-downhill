// Audit the actual authored game meshes, not the town's real cadastral geometry.
// Usage: node tools/audit_course_buildings.mjs [output.json]
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../dist/vendor/three.module.min.js';
import {CHUNK,buildChunk} from '../dist/js/world.js';
import {Batch} from '../dist/js/mesh.js';
import {addStreetBuilding} from '../dist/js/building-kit.js';
import {edgeSets} from '../dist/js/street-detail.js';
import {length,zones,sampleCourse} from '../dist/course.mjs';

const table=new Map,mats=new Proxy({},{get(_,k){if(!table.has(k))table.set(k,new T.MeshBasicMaterial({name:k}));return table.get(k)}});
const fields=['openings','doors','shutters','tiltedPanels','hinges','balconies'];
const summary=zones.map(z=>({id:z.id,name:z.name,range:[z.from,z.to],buildings:0,openings:0,doors:0,shutters:0,tiltedPanels:0,hinges:0,balconies:0,handDressedReaches:edgeSets.filter(([a,b])=>a<z.to&&b>z.from).map(([a,b,k])=>[Math.max(a,z.from),Math.min(b,z.to),k]),minFacadeMargin:null}));
const archKeys=new Set, sceneKeys=new Set, chunks=[], totals={};
const probes=Array.from({length:2*length+1},(_,i)=>{let q=sampleCourse(i/2);return {s:q.s,x:q.x,y:q.y,z:q.z,rx:q.rx,rz:q.rz,fx:q.rz,fz:-q.rx,half:q.width/2,bank:Math.tan(q.bank),zone:q.zoneIndex}});
const clear=Array(zones.length).fill(Infinity), details=[];let across=0, tested=0;
function recordTriangle(g,i,j,k,lo,hi,slot,meta){
 const px=i*3,py=j*3,pz=k*3,v=g.p;
 const minY=Math.min(v[px+1],v[py+1],v[pz+1]),maxY=Math.max(v[px+1],v[py+1],v[pz+1]);
 for(let n=lo;n<=hi;n++){
  const q=probes[n];if(maxY<q.y-.90||minY>q.y+3.15)continue;
  let ax=v[px]-q.x,az=v[px+2]-q.z,bx=v[py]-q.x,bz=v[py+2]-q.z,cx=v[pz]-q.x,cz=v[pz+2]-q.z;
  const ua=ax*q.fx+az*q.fz,ub=bx*q.fx+bz*q.fz,uc=cx*q.fx+cz*q.fz;
  if(ua>1e-8&&ub>1e-8&&uc>1e-8||ua< -1e-8&&ub< -1e-8&&uc< -1e-8)continue;
  const la=ax*q.rx+az*q.rz,lb=bx*q.rx+bz*q.rz,lc=cx*q.rx+cz*q.rz;
  if(Math.min(la,lb,lc)>q.half+4.8||Math.max(la,lb,lc)<-q.half-4.8)continue;
  const ha=v[px+1]-q.y+la*q.bank,hb=v[py+1]-q.y+lb*q.bank,hc=v[pz+1]-q.y+lc*q.bank;
  if(Math.max(ha,hb,hc)<.08||Math.min(ha,hb,hc)>2.35)continue;
  let lx=[],hx=[];
  const section=(a,b,la,lb,ha,hb)=>{if(Math.abs(a)<1e-8){lx.push(la);hx.push(ha)}if(a*b<0){let t=a/(a-b);lx.push(la+t*(lb-la));hx.push(ha+t*(hb-ha))}};
  section(ua,ub,la,lb,ha,hb);section(ub,uc,lb,lc,hb,hc);section(uc,ua,lc,la,hc,ha);
  const ok=[];for(let t=0;t<lx.length;t++){if(hx[t]>=.08&&hx[t]<=2.35)ok.push(lx[t]);let w=(t+1)%lx.length;for(const ht of [.08,2.35])if((ht-hx[t])*(ht-hx[w])<0){const d=(ht-hx[t])/(hx[w]-hx[t]);ok.push(lx[t]+d*(lx[w]-lx[t]))}}
  if(!ok.length)continue;across++;
  const lbnd=Math.min(...ok),rbnd=Math.max(...ok),margin=(lbnd*rbnd<=0?0:Math.min(Math.abs(lbnd),Math.abs(rbnd)))-q.half;
  if(margin<clear[q.zone]){clear[q.zone]=margin;details[q.zone]={station:q.s,material:slot,parcel:[+meta.start.toFixed(2),+meta.end.toFixed(2),meta.side]}}
 }
 tested++;
}
for(let id=0;id<=Math.floor(length/CHUNK);id++){
 const group=buildChunk(id,mats),slotstats={};for(const m of group.children){sceneKeys.add(m.name);slotstats[m.name]=m.geometry.index.count/3;m.geometry.dispose()}
 const houses=group.userData.streetBuildings??[];chunks.push({station:id*CHUNK,houses:houses.length,triangles:Object.values(slotstats).reduce((a,b)=>a+b,0),drawGroups:Object.keys(slotstats).length});
 for(const h of houses){
  if(h.start>=length)continue;
  const z=summary[sampleCourse((h.start+h.end)/2).zoneIndex];z.buildings++;for(const k of fields)z[k]+=h[k];
  const b=new Batch;addStreetBuilding(b,h.start,h.end,h.side,h.offset,h.theme);
  const lo=Math.max(0,Math.floor((h.start-16)*2)),hi=Math.min(probes.length-1,Math.ceil((h.end+16)*2));
  for(const [k,g] of b.b){archKeys.add(k);for(let p=0;p<g.i.length;p+=3)recordTriangle(g,g.i[p],g.i[p+1],g.i[p+2],lo,hi,k,h);}
 }
}
for(let i=0;i<summary.length;i++){let z=summary[i];z.minFacadeMargin=Number.isFinite(clear[i])?{metres:+clear[i].toFixed(3),...details[i]}:null;for(const k of ['buildings',...fields])totals[k]=(totals[k]??0)+z[k];}
const fingerprint=Object.fromEntries(['course.mjs','js/mesh.js','js/world.js','js/building-kit.js','js/closed-buildings.js','js/street-detail.js','js/surface-detail.js','js/landmarks.js'].map(name=>[name,createHash('sha256').update(fs.readFileSync(new URL('../dist/'+name,import.meta.url))).digest('hex')]));
const r={fingerprint,measurement:'Built-game scene, not a measured physical survey of Genoa. Authored near facades only; dedicated landmark, wall and prop envelopes are checked separately in tests/architecture-v2.test.mjs. Heights in bank-relative metres. Rebuilt per parcel; intersects full triangles against 0.5 m route cross-sections from 8 cm to 2.35 m above riding surface; examines 16 m past both parcel ends to catch projecting corners, shutters, slabs and downpipes.',totals,clearanceTriangles:tested,qualifiedSections:across,authoredGeometrySlots:[...archKeys].sort(),allSceneSlots:[...sceneKeys].sort(),chunkCount:chunks.length,largestChunk:chunks.reduce((a,b)=>a.triangles>b.triangles?a:b),perSector:summary};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(r,null,2)+'\n');else console.log(JSON.stringify(r,null,2));
console.error('Parcels',totals,'Lowest margins:',summary.map(z=>[z.id,z.minFacadeMargin?.metres,z.minFacadeMargin?.station]));
if(summary.some(z=>z.minFacadeMargin?.metres<-.12))process.exitCode=1;
