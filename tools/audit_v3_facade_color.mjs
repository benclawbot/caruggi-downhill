// Census the RGB vertex data actually emitted by the street builder. An optional sibling
// source path is required only to regenerate the read-only V2 fixture, not to build/play V3.
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL,fileURLToPath} from 'node:url';
const here=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),doc=path.join(here,'docs/art/v3'),baseline=process.argv[2];fs.mkdirSync(doc,{recursive:true});
async function scan(src){
 const M=async s=>import(pathToFileURL(path.join(src,'dist',s))),[{buildChunk,CHUNK},{length,sampleCourse},{addStreetBuilding},{Batch},T]=await Promise.all(['js/world.js','course.mjs','js/building-kit.js','js/mesh.js','vendor/three.module.min.js'].map(M));
 const fm=new T.MeshBasicMaterial(),m=new Proxy({},{get:()=>fm}),out=[];
 const color=(batch,key)=>{const c=batch.b.get(key).c;return '#'+new T.Color().setRGB(...c.slice(0,3)).getHexString()};
 for(let i=0;i<Math.ceil(length/CHUNK);i++){const g=buildChunk(i,m);
  for(const p of g.userData.streetBuildings){const b=new Batch(),z=sampleCourse((p.start+p.end)*.5).zone,live=addStreetBuilding(b,p.start,p.end,p.side,p.offset,p.theme);
   const wall=color(b,'plaster'),leaf=color(b,'painted_shutter');
   if(live.wallTint!==undefined&&wall!=='#'+live.wallTint.toString(16).padStart(6,'0'))throw Error('metric did not match real wall geometry');
   out.push({id:[p.start.toFixed(3),p.end.toFixed(3),p.side].join('/'),zone:z,wall,joineryTint:leaf,...(live.pigment?{family:live.pigment,joinery:live.joinery}:{})});
  }
  g.traverse(o=>o.geometry?.dispose());}
 return out
}
if(baseline){fs.writeFileSync(path.join(doc,'v2-vertex-colors.json'),JSON.stringify(await scan(path.resolve(baseline)))+'\n')}
const curr=await scan(here),prev=JSON.parse(fs.readFileSync(path.join(doc,'v2-vertex-colors.json'))),old=new Map(prev.map(x=>[x.id,x]));
const pairs=curr.map(p=>{let q=old.get(p.id);return {id:p.id,zone:p.zone,wall:p.wall,leaf:p.joineryTint,family:p.family,joinery:p.joinery,v2Wall:q?.wall??null,v2Leaf:q?.joineryTint??null}});
const count=(a,fn)=>a.reduce((v,x)=>(v[fn(x)]=(v[fn(x)]||0)+1,v),{});
const evidence={basis:'Measured production vertex colors, before texture multiplication, exposure and lighting. Intersections by exact course parcel endpoints and side.',total:curr.length,matched:pairs.filter(p=>p.v2Wall).length,beforeUniqueWalls:new Set(prev.map(x=>x.wall)).size,afterUniqueWalls:new Set(curr.map(x=>x.wall)).size,beforeUniqueLeaves:new Set(prev.map(x=>x.joineryTint)).size,afterUniqueLeaves:new Set(curr.map(x=>x.joineryTint)).size,families:count(curr,x=>x.family),leaves:count(curr,x=>x.joinery),perZone:Object.fromEntries([...new Set(curr.map(x=>x.zone))].map(z=>[z,count(curr.filter(p=>p.zone===z),p=>p.family)])),parcels:pairs};
fs.writeFileSync(path.join(doc,'facade-color-audit.json'),JSON.stringify(evidence,null,2)+'\n');console.log(JSON.stringify({...evidence,perZone:undefined,parcels:undefined}));
