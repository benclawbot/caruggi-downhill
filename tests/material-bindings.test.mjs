import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from '../dist/vendor/three.module.min.js';
import {makeMaterials,upgradeMaterials} from '../dist/js/materials.js';
import {buildChunk,CHUNK} from '../dist/js/world.js';
import {length} from '../dist/course.mjs';
const dir=fileURLToPath(new URL('../dist/',import.meta.url)),root=path.join(dir,'assets/materials'),real=JSON.parse(fs.readFileSync(path.join(root,'manifest.json')));
const textured=['plaster','plaster_spalled','stone','rubble_wall','creuza','creuza_lane','stair','stair_nose','painted_shutter'];
function shim(run,inject=''){
 const before={doc:globalThis.document,fetch:globalThis.fetch,load:T.TextureLoader.prototype.loadAsync};
 const doc={createElement(){const c={};const ctx=new Proxy({getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4)}},createLinearGradient(){return {addColorStop(){}}}},{get:(o,k)=>o[k]||(()=>{})});c.getContext=()=>ctx;return c}};
 globalThis.document=doc;
 globalThis.fetch=async(url)=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dir,url)))});
 T.TextureLoader.prototype.loadAsync=async function(url){assert.ok(!url.includes('://'));assert.ok(fs.statSync(path.join(dir,url)).size>64);if(inject&&url.endsWith(inject))throw Error('Injected decode failure');const t=new T.Texture();t.name=url;return t};
 return run().finally(()=>{if(before.doc===undefined)delete globalThis.document;else globalThis.document=before.doc;globalThis.fetch=before.fetch;T.TextureLoader.prototype.loadAsync=before.load});
}
const capability={getMaxAnisotropy:()=>4};const sheet=(what,name)=>assert.equal(path.basename(what.map.name),name);
test('real V2 materials bind all route meshes without silently inheriting plain; all GPU PBR, glass and LOD image paths resolve locally',()=>shim(async()=>{
 const m=await makeMaterials(),progress=[];await upgradeMaterials(m,{capabilities:capability},(settled,total)=>progress.push([settled,total]));assert.deepEqual(m.assetStatus.errors,[]);
 assert.equal(m.assetStatus.loaded,m.assetStatus.total);assert.ok(m.assetStatus.loaded>=65);
 assert.deepEqual(progress.at(-1),[m.assetStatus.total,m.assetStatus.total]);
 for(const key of textured){const rec=real.materials[key],v=m[key];sheet(v,rec.albedo);assert.equal(path.basename(v.normalMap.name),rec.normal);assert.equal(path.basename(v.roughnessMap.name),rec.roughness);assert.equal(v.map.colorSpace,T.SRGBColorSpace);assert.equal(v.normalMap.colorSpace,T.NoColorSpace);
  assert.equal(v.normalScale.x,rec.normalStrength);assert.deepEqual(v.map.repeat.toArray(),rec.repeatMeters.map(n=>1/n))}
 sheet(m.window_inset,real.windowInsetAtlas.albedo);assert.equal(path.basename(m.window_inset.roughnessMap.name),real.windowInsetAtlas.roughness);assert.equal(m.window_inset.map.wrapS,T.ClampToEdgeWrapping);assert.equal(m.painted_shutter.map.wrapS,T.RepeatWrapping);
 const live=new Set;let chunks=0;for(let id=-1;id<=Math.floor(length/CHUNK);id++){
  const g=buildChunk(id,m);chunks++;
  for(const mesh of g.children){const s=mesh.name;live.add(s);assert(m[s],s+' missing, would use plain');assert.equal(mesh.material,m[s]);if(!['glass','mark','plain','far'].includes(s))assert.ok(m[s].map?.name||s==='label',s+' rendering an unexpected untextured/fallback surface');mesh.geometry.dispose()}
 }
 for(const key of [...textured,'window_inset','door','foliage'])assert.ok(live.has(key),key+' art not actually used in geometry');
 assert.ok(chunks>=55);console.info('V2 loaded maps:',m.assetStatus.loaded,'; terrain chunks:',chunks,'; geometry materials:',[...live].sort().join(', '));
}));
test('software path binds shipped albedos with the same metric UV including non-power-of-two art and avoids PBR downloads',()=>shim(async()=>{
 const m=await makeMaterials();await upgradeMaterials(m,{capabilities:capability,isSoftware:true});assert.deepEqual(m.assetStatus.errors,[]);
 for(const key of textured){sheet(m[key],real.materials[key].albedo);assert.equal(m[key].normalMap,null);assert.equal(m[key].roughnessMap,null)}
 sheet(m.window_inset,real.windowInsetAtlas.albedo);assert.equal(m.window_inset.roughnessMap,null);
}));
test('a single missing or undecodable window image remains a painted preview and is observable, without losing the rest of its street',()=>shim(async()=>{
 const m=await makeMaterials(),preview=m.window_inset.map;assert.ok(preview?.isCanvasTexture);let disposed=false;preview.addEventListener('dispose',()=>{disposed=true});
 await upgradeMaterials(m,{capabilities:capability});assert.equal(m.window_inset.map,preview);assert.equal(disposed,false);assert.deepEqual(m.assetStatus.errors,['./assets/materials/'+real.windowInsetAtlas.albedo]);
 sheet(m.painted_shutter,real.materials.painted_shutter.albedo);assert.equal(m.assetStatus.loaded,m.assetStatus.total-1);
},real.windowInsetAtlas.albedo));
test('adaptive mobile loads the pre-sized profile; high override swaps only changed slots, identical calls don’t reload assets',()=>shim(async()=>{
 const m=await makeMaterials(),r={capabilities:capability,artTextureProfile:'compact'};
 const p1=upgradeMaterials(m,r),p2=upgradeMaterials(m,r);assert.equal(p1,p2);
 await p1;assert.equal(m.assetStatus.profile,'compact');assert.deepEqual(m.assetStatus.errors,[]);assert.equal(m.assetStatus.requested,75);
 const v3budget=path.join(dir,'../docs/art/v3/texture-budget.json');const budget=JSON.parse(fs.readFileSync(fs.existsSync(v3budget)?v3budget:path.join(dir,'../docs/art/v2/texture-budget.json')));
 const checked=new Set();
 for(const mat of Object.values(m))for(const [k,cs] of [['map',T.SRGBColorSpace],['normalMap',T.NoColorSpace],['roughnessMap',T.NoColorSpace]]){
  const t=mat?.[k];if(!t?.userData.caruggiArtURL)continue;const url=t.userData.caruggiArtURL, name=path.basename(url);
  assert.equal(t.colorSpace,cs,name);assert.equal(url.includes('/compact/'),Object.hasOwn(real.compactTextures.files,name),name);
  assert.ok(budget.sourcesAndCompactPixels[name],name);checked.add(name)
 }
 assert.equal(checked.size,75);assert.equal(budget.countsByProfile.compact.all.maps,checked.size);
 assert(budget.countsByProfile.compact.all.gpuRGBA8MippedBytes<=110*1048576);
 assert(budget.countsByProfile.compact.all.assetBytes<=5*1048576);
 const fine=m.creuza.map,fixed=m.window_inset.map;let released=false;fine.addEventListener('dispose',()=>{released=true});
 r.artTextureProfile='full';await upgradeMaterials(m,r);assert.equal(m.assetStatus.profile,'full');assert.deepEqual(m.assetStatus.errors,[]);
 assert.equal(m.assetStatus.requested,Object.keys(real.compactTextures.files).length);assert.equal(m.assetStatus.reused,75-m.assetStatus.requested);
 assert.equal(m.window_inset.map,fixed);assert.equal(released,true);assert(!m.creuza.map.userData.caruggiArtURL.includes('/compact/'));assert.equal(m.creuza.map.colorSpace,T.SRGBColorSpace);
 assert.equal(upgradeMaterials(m,r),upgradeMaterials(m,r));
}));
test('superseding an in-flight profile request never installs stale full textures after compact selection',()=>shim(async()=>{
 const m=await makeMaterials(),r={capabilities:capability,artTextureProfile:'full'};
 const p=upgradeMaterials(m,r);r.artTextureProfile='compact';const q=upgradeMaterials(m,r);assert.equal(p,q);await q;
 assert.equal(m.assetStatus.profile,'compact');assert.equal(m.assetStatus.loaded,75);assert.deepEqual(m.assetStatus.errors,[]);assert(m.creuza.map.userData.caruggiArtURL.includes('/compact/'));
}));
