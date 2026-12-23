// Regenerate docs/v3-qa/surface-audit.json from the actual streamed scene makers.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {sampleCourse,zones} from '../dist/course.mjs';
import {surfaceDetailBatch,CHUNK} from '../dist/js/world.js';
import {deckSections,addRampDetail} from '../dist/js/surface-detail.js';
import {Batch} from '../dist/js/mesh.js';
const sha=p=>createHash('sha256').update(fs.readFileSync(new URL('../'+p,import.meta.url))).digest('hex');
const sectors=zones.map(z=>{let tris=0,count=0,slots={};for(let s=z.from;s<z.to;){let end=Math.min(z.to,(Math.floor(s/CHUNK)+1)*CHUNK);const {b,boards}=surfaceDetailBatch(s,end);count+=boards;for(const[k,g]of b.b){const t=g.i.length/3;tris+=t;slots[k]=(slots[k]??0)+t} s=end}return {id:z.id,stations:[z.from,z.to],dressingTriangles:tris,boards:count,slots}});
const ranges=deckSections.map(d=>{
 const b=new Batch;const boards=addRampDetail(b,d.a,d.z),wood=b.b.get('wood'),laminated=b.b.get('plywood'),steel=b.b.get('metal');
 let maxH=-Infinity,minH=Infinity,checked=0;
 const path=[];for(let s=d.a-1;s<d.z+1;s+=.18)path.push(sampleCourse(s));const incident=(x,y,z)=>{
   let best=1e8,q;for(const p of path){const dx=x-p.x,dz=z-p.z,ds=dx*dx+dz*dz;if(ds<best){q=p;best=ds}}
   const ds=((x-q.x)*q.tx+(z-q.z)*q.tz)/(q.tx*q.tx+q.tz*q.tz);q=sampleCourse(q.s+Math.max(-.21,Math.min(.21,ds)));
   const l=(x-q.x)*q.rx+(z-q.z)*q.rz, h=y-q.y+l*Math.tan(q.bank);
   if(Math.abs(l)<q.width*.5-.050){maxH=Math.max(maxH,h);minH=Math.min(minH,h);checked++;}
 };
 for(const [k,g] of b.b){for(let j=0;j<g.p.length;j+=3)incident(g.p[j],g.p[j+1],g.p[j+2]);}
 return {id:d.id,type:d.kind,range:[d.a,d.z],woodBoards:boards,steelTriangles:steel?.i.length/3||0,woodTriangles:wood?.i.length/3||0,plyTriangles:laminated?.i.length/3||0,maxPlayingSurfaceDeltaMetres:+maxH.toFixed(4),minInsideSurfaceEnvelopeMetres:+minH.toFixed(4),playingEnvelopeVertices:checked};
});
const data={description:'Game-world production meshes only. Counts include hidden stringer parts, not course physics. On ramp cross-sections test interior triangles’ vertices (50 mm from either edge), tangent-refined to the banked existing physics surface; max delta includes a flush fastener above its plank.',frozenPhysics:sha('dist/physics.js'),frozenSampler:sha('dist/course.mjs'),surfaceSource:sha('dist/js/surface-detail.js'),worldSource:sha('dist/js/world.js'),bankSource:sha('dist/js/street-detail.js'),totalBoards:sectors.reduce((s,n)=>s+n.boards,0),rangeBoardCounts:ranges.reduce((s,n)=>s+n.woodBoards,0),distinctFeatures:new Set(ranges.map(x=>x.id)).size,totalCoveredDistanceM:deckSections.reduce((s,d)=>s+(d.z-d.a),0),sectors,ranges};
fs.mkdirSync(new URL('../docs/v3-qa/',import.meta.url),{recursive:true});fs.writeFileSync(new URL('../docs/v3-qa/surface-audit.json',import.meta.url),JSON.stringify(data,null,2)+'\n');console.log(data.totalBoards,data.rangeBoardCounts,'boards;',data.distinctFeatures,'features;',data.totalCoveredDistanceM,'m;',Math.max(...ranges.map(r=>r.maxPlayingSurfaceDeltaMetres)),'m max interior delta;',sectors.length,'sectors');
