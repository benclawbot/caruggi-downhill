// node tools/audit_solid_meshes.mjs [report-path]. Uses the production builders;
// no post-hoc filling/welding, except coordinate keys for counting shared edges.
import fs from 'node:fs';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';
import * as T from '../dist/vendor/three.module.min.js';
import {Batch,add,sub,mul,unit,cross,dot,mix} from '../dist/js/mesh.js';
import {addStreetBuilding} from '../dist/js/building-kit.js';
import {buildChunk,CHUNK,terminus} from '../dist/js/world.js';
import {addStreetDetail} from '../dist/js/street-detail.js';import {addLandmarks} from '../dist/js/landmarks.js';
import {flatHouse,hipHouse,gatedWall,bridgeShell} from '../dist/js/closed-buildings.js';import {farTown} from '../dist/js/render.js';
import {sampleCourse,length,zones} from '../dist/course.mjs';
const sha=p=>createHash('sha256').update(fs.readFileSync(new URL('../'+p,import.meta.url))).digest('hex');
export function inspect(b){
 const vertices=[],keys=new Map,edges=new Map,tri=[],roots=[],labels=[];let zero=0,volume=0;
 const id=p=>{let k=p.map(x=>Math.round(x*1e5)).join('/');if(!keys.has(k)){keys.set(k,vertices.length);roots.push(vertices.length);vertices.push(p)}return keys.get(k)},find=i=>{while(roots[i]!==i)i=roots[i]=roots[roots[i]];return i;};
 for(const [k,g]of b.b)for(let i=0;i<g.i.length;i+=3){
  const ps=[0,1,2].map(j=>g.p.slice(g.i[i+j]*3,3+g.i[i+j]*3).map(Math.fround)),ids=ps.map(id),n=cross(sub(ps[1],ps[0]),sub(ps[2],ps[0]));if(dot(n,n)<1e-19)zero++;
  tri.push(ps);labels.push(k);volume+=dot(sub(ps[0],vertices[0]),cross(sub(ps[1],vertices[0]),sub(ps[2],vertices[0])))/6;
  for(let j=0;j<3;j++){let a=ids[j],z=ids[(j+1)%3];roots[find(a)]=find(z);const key=Math.min(a,z)+'/'+Math.max(a,z),v=edges.get(key)||[0,0];v[0]++;v[1]+=a<z?1:-1;edges.set(key,v);}
 }
 const es=[...edges.values()];return {triangles:tri.length,components:new Set(roots.map((_,i)=>find(i))).size,zero,open:es.filter(v=>v[0]===1).length,nonmanifold:es.filter(v=>v[0]>2).length,winding:es.filter(v=>v[0]===2&&v[1]!==0).length,euler:vertices.length-edges.size+tri.length,volume,tri,labels};
}
function hits(mesh,o,ray,max=Infinity){
 const result=[];for(let i=0;i<mesh.tri.length;i++){const [a,b,c]=mesh.tri[i],ab=sub(b,a),ac=sub(c,a),pv=cross(ray,ac),det=dot(ab,pv);if(Math.abs(det)<1e-10)continue;
  const inv=1/det,t=sub(o,a),u=dot(t,pv)*inv;if(u< -1e-7||u>1.0000001)continue;const q=cross(t,ab),v=dot(ray,q)*inv;if(v< -1e-7||u+v>1.0000001)continue;
  const d=dot(ac,q)*inv;if(d>1e-6&&d<=max)result.push([d,mesh.labels[i]]);
 }result.sort((a,b)=>a[0]-b[0]);return result.filter((h,i)=>!i||h[0]-result[i-1][0]>1e-5);
}
const dirs=[[1,.127,.217],[-1,-.194,.019],[.061,1,-.031],[.104,-1,.071],[.164,.053,1],[-.135,-.227,-1]].map(unit);
const failures=[],notes={},sg=zones.map(z=>({sector:z.id,station:[z.from,z.to],street:0,authored:0,retaining:0,landmark:0}));let total=0,totalTriangles=0,parity=0,aperture=0,transit=0,streamTriangles=0,degenerateSent=0,invalidNormals=0,unreferenced=0,large=0,skyTriangles=0,minVolume=Infinity,maxError=0;const out={boundaries:0,nonmanifold:0,misoriented:0,degenerate:0,disconnected:0,invalidEuler:0,nonpositiveVolume:0,parity:0,aperture:0,transit:0};const mats=new Proxy({},{get:()=>material}),material=new T.MeshBasicMaterial;
function frame(g,sky=false){g.traverse(o=>{const geo=o.geometry;if(!geo)return;const p=geo.attributes.position.array,n=geo.attributes.normal.array,ix=geo.index.array,seen=new Set;for(let i=0;i<ix.length;i+=3){const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;seen.add(ix[i]);seen.add(ix[i+1]);seen.add(ix[i+2]);
 const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],xx=p[c]-p[a],yy=p[c+1]-p[a+1],zz=p[c+2]-p[a+2],ar=(y*zz-z*yy)**2+(z*xx-x*zz)**2+(x*yy-y*xx)**2;if(!Number.isFinite(ar)||ar<1e-19){degenerateSent++;if(failures.length<6)failures.push({draw:o.name,a:[p[a],p[a+1],p[a+2]],area2:ar})}
 }for(const i of seen){const v=3*i,h=Math.hypot(n[v],n[v+1],n[v+2]);if(!(h>.999&&h<1.001))invalidNormals++}unreferenced+=p.length/3-seen.size;if(sky)skyTriangles+=ix.length/3;else streamTriangles+=ix.length/3;
 });}
function verify(kind,spec,b,center,zone,key){
 const M=inspect(b),row=notes[kind]||(notes[kind]={objects:0,triangles:0});row.objects++;row.triangles+=M.triangles;if(zone&&key)zone[key]++;total++;totalTriangles+=M.triangles;minVolume=Math.min(minVolume,M.volume);
 for(const [i,v]of Object.entries({boundaries:M.open,nonmanifold:M.nonmanifold,misoriented:M.winding,degenerate:M.zero,disconnected:Number(M.components!==1),invalidEuler:Number(M.euler!==2),nonpositiveVolume:Number(!(M.volume>0))})){out[i]+=v;if(v&&failures.length<16)failures.push({kind,station:spec.a??spec.start,v,condition:i});}
 for(const dir of dirs){parity++;const r=hits(M,center,dir);if(r.length%2!==1){out.parity++;if(failures.length<16)failures.push({kind,a:spec.a,center,dir,hits:r.length});}}
 return M;
}
function panelRay(M,spec,left,right,y,d,type){const line=dep=>mix(spec.O(left,dep,y),spec.O(right,dep,y),.477),face=line(0),back=line(d),ray=unit(sub(back,face)),o=sub(face,mul(ray,.25)),want=Math.hypot(...sub(back,o)),first=hits(M,o,ray,want+.06)[0],err=first?Math.abs(first[0]-want):Infinity;aperture++;if(Number.isFinite(err))maxError=Math.max(maxError,err);if(first?.[1]!==type||err>.003){out.aperture++;if(failures.length<16)failures.push({kind:'aperture',parcel:spec.a,left,right,y,type,first,err});}}
const zone=s=>sg[sampleCourse(Math.min(length,s)).zoneIndex],mid=(a,z)=>(a+z)*.5;
function secondary(name,s){
 let b=new Batch,center,sector,key,fun;
 if(name==='vaulted bridge'){fun=bridgeShell;const a=mid(s.start,s.end);center=mix(s.inner(a,s.seg*.5+1),s.outer(a,s.seg*.5+1),.5);sector=zone(a);key='landmark';}
 else if(s.P){fun=name==='uplift station'?flatHouse:hipHouse;center=s.P(s.w*.044,s.d*.048,mid(s.bottom,s.eave));if(name==='uplift station'){sector=zone(18);key='landmark';}}
 else{fun=gatedWall;name=name==='street parcel'?(s.style==='retaining'?'authored retaining lot':'authored townhouse'):name;const a=mid(s.a,s.z);center=s.O(a,mid(s.depth,s.gate?.depth??0),mid(s.bottom(a),s.high(a)));sector=zone(a);key=s.style==='retaining'?'retaining':name==='salmon entrance'?'landmark':'authored';}
 fun(b,s);const M=verify(name,s,b,center,sector,key);
 if(s.gate){const g=s.gate,n=g.n,j=Math.floor(n/2),left=g.x-g.r*Math.cos(Math.PI*j/n),right=g.x-g.r*Math.cos(Math.PI*(j+1)/n);panelRay(M,s,left,right,mid(g.floor,g.spring),g.depth,'door');panelRay(M,s,left,right,g.spring+.45*g.rise,g.depth,g.glassKey||'window_inset');}
 if(name==='vaulted bridge'){const offsets=[-.60,0,.60];for(let t=s.start-.5;t<s.end+.4;t+=.25)for(const l of offsets){const a=sampleCourse(t),z=sampleCourse(t+.25),o=[a.x+a.rx*l,a.y+1.75,a.z+a.rz*l],end=[z.x+z.rx*l,z.y+1.75,z.z+z.rz*l],d=sub(end,o);transit++;if(hits(M,o,unit(d),Math.hypot(...d)+.0001).length)out.transit++;}}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
for(let i=0;i<=Math.floor(length/CHUNK);i++){const g=buildChunk(i,mats,secondary);frame(g);large=Math.max(large,g.children.reduce((n,o)=>n+o.geometry.index.count/3,0));for(const h of g.userData.streetBuildings||[]){const shell=new Batch,ctx={shell};addStreetBuilding(new Batch,h.start,h.end,h.side,h.offset,h.theme,ctx);const s=ctx.spec,a=mid(s.a,s.z);const M=verify(h.start>=length?'runout townhouse':'street townhouse',s,shell,s.O(a,s.depth*.57,mid(s.bot,s.top)),h.start>=length?null:zone(a),'street');for(const bay of s.bays)for(const p of bay.holes)panelRay(M,s,p.L,p.R,(p.lo+p.hi)/2,p.d,p.door?'door':'window_inset');}g.traverse(o=>o.geometry?.dispose());}
for(let s=0;s<length;s+=CHUNK){addStreetDetail(new Batch,s,s+CHUNK,secondary);addLandmarks(new Batch,s,s+CHUNK,secondary);}
terminus(new Batch,s=>secondary('finish house',s));const city=farTown(mats,s=>secondary('skyline house',s));frame(city,true);city.traverse(o=>o.geometry?.dispose());
const stats={method:'Actual production builders for opaque cores; triangle coordinates rounded to GPU float32 before edge welding at 10 micrometres. Each solid must be one connected oriented component with two opposite uses per edge, positive signed volume, Euler characteristic 2, and six independent odd-hit rays from an interior point. Glazing/door first-hit tests cast from the outside into the actual recess. Intentional bike tunnel requires unobstructed rider-height paths. Runtime buffers receive a second all-triangle area and normal scan. Trim, foliage, cables, ground surfaces and signs are not claimed to be closed solids.',fingerprint:Object.fromEntries(['js/closed-buildings.js','js/building-kit.js','js/street-detail.js','js/landmarks.js','js/world.js','js/mesh.js','js/render.js','course.mjs','physics.js'].map(f=>[f,sha('dist/'+f)])),constructionSolids:total,structuralTriangles:totalTriangles,objectTypes:notes,perSector:sg,closedShellFailures:out,interiorRayTests:parity,apertureFirstHitTests:aperture,maxApertureHitErrorMetres:+maxError.toFixed(7),tunnelPassageTests:transit,minimumVolumeM3:+minVolume.toFixed(4),runtime:{routeChunkTriangles:streamTriangles,skylineAndHillsideTriangles:skyTriangles,largestStreamedChunkTriangles:large,collapsedOrNonfinite:degenerateSent,nonunitReferencedNormals:invalidNormals,unusedVerticesFromSingleTriangleQuads:unreferenced},examples:failures};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(stats,null,2)+'\n');console.log(JSON.stringify({total,notes,parity,aperture,transit,out,degenerateSent,invalidNormals,large,maxError,examples:failures.slice(0,6)}));if(Object.values(out).some(Boolean)||degenerateSent||invalidNormals)process.exitCode=1;
}
