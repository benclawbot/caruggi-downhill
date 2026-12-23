// Independent V5 visual layer audit. No renderer mocks, external downloads,
// frame-rate claims, or runtime side effects. Use the real course samplers.
import * as T from '../dist/vendor/three.module.min.js';
import {courses} from '../dist/tour.mjs';
import {LivingCity} from '../dist/js/living-city.js';
import {cityPockets} from '../dist/js/city-sites.js';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const results=[],round=x=>+x.toFixed(4),hash=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
for(const c of courses){
 const records=cityPockets(c),stage={id:c.id,bays:records.length,marshals:records.length,spectators:records.reduce((n,a)=>n+a.count-1,0),minRoadEdgeClearanceMetres:Infinity,tiers:{}};
 for(const compact of [true,false]){
  const world=new LivingCity({scene:new T.Scene(),course:c,compact}),peak={people:0,triangles:0,drawCalls:0};
  for(let s=0;s<=c.length;s+=1){world.update(s,s/15);const stats=world.stats();for(const k in peak)peak[k]=Math.max(peak[k],stats[k]);}
  stage.tiers[compact?'compact':'full']=peak;
  // Nearest quarter-metre plan-view reference, inspecting all vertices, not
  // only the actor centre. Run both tiers: densities/placements differ.
  for(const p of records){const line=[];for(let s=p.s-8;s<=p.s+8;s+=.25)line.push(c.sample(Math.max(0,Math.min(s,c.length))));
   for(const t of [0,.54,1.22,2.78]){world.update(p.s,t);const a=world.active.get(p.i);
    for(const mesh of t===0?[a.still,a.motion]:[a.motion]){
     const data=mesh.geometry.attributes.position.array;
     for(let i=0;i<data.length;i+=3){const X=data[i],Z=data[i+2];let best=Infinity,q;for(const b of line){const dx=X-b.x,dz=Z-b.z,h=dx*dx+dz*dz;if(h<best){q=b;best=h;}}
      const margin=p.side*((X-q.x)*q.rx+(Z-q.z)*q.rz)-q.width*.5;stage.minRoadEdgeClearanceMetres=Math.min(stage.minRoadEdgeClearanceMetres,margin);}
    }
   }
  }world.dispose();
 }
 stage.minRoadEdgeClearanceMetres=round(stage.minRoadEdgeClearanceMetres);results.push(stage);
}
const totals={bays:results.reduce((n,q)=>n+q.bays,0),marshals:results.reduce((n,q)=>n+q.marshals,0),spectators:results.reduce((n,q)=>n+q.spectators,0),minRoadEdgeClearanceMetres:Math.min(...results.map(q=>q.minRoadEdgeClearanceMetres))};
const output={version:5,method:'Occupied road cross-sections at 0.25 m along each authored bay; all static and posed vertices at four animation phases in compact and full tiers. Independent 1 m station scan for drawn resource maxima; not a phone frame-rate benchmark.',source:Object.fromEntries(['js/living-city.js','js/city-sites.js','js/city-head.js'].map(k=>[k,hash(new URL('../dist/'+k,import.meta.url))])),stages:results,totals};
const str=JSON.stringify(output,null,2)+'\n';if(process.argv[2])fs.writeFileSync(process.argv[2],str);else console.log(str);
