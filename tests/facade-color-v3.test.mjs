import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {facadeFinish,pigments} from '../dist/js/facade-palette.js';
import {CHUNK,buildChunk} from '../dist/js/world.js';import {length} from '../dist/course.mjs';import * as T from '../dist/vendor/three.module.min.js';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url))),audit=read('../docs/art/v3/facade-color-audit.json'),chroma=read('../docs/art/v3/diffuse-chroma.json');
test('all nine pigment families are present in live road buildings, with restrained cool accents and light stone counterpoints',()=>{
 const mat=new T.MeshBasicMaterial(),m=new Proxy({},{get:()=>mat}),visited=new Set,paint=new Set,brush=new Set,byColor={};
 const fixture=new Map(audit.parcels.map(x=>[x.id,x]));
 for(let i=0;i<Math.ceil(length/CHUNK);i++){const g=buildChunk(i,m);for(const b of g.userData.streetBuildings){
  if(b.start>=length)continue;const key=[b.start.toFixed(3),b.end.toFixed(3),b.side].join('/');const expected=fixture.get(key);
  assert(expected,key+' changed; regenerate the material census and compare before accepting');assert.equal(expected.family,b.pigment);assert.equal(expected.wall,'#'+b.wallTint.toString(16).padStart(6,'0'));
  visited.add(key);paint.add(b.wallTint);brush.add(b.joinery);byColor[b.pigment]=(byColor[b.pigment]||0)+1;
 }
 g.children.forEach(x=>x.geometry.dispose())}
 mat.dispose();assert.equal(visited.size,audit.total);assert(audit.total>=235);assert.equal(audit.matched,audit.total);
 assert.equal(paint.size,27);assert.equal(brush.size,8);assert.deepEqual(byColor,audit.families);
 const cool=(byColor.blue+byColor.sage)/visited.size;assert(cool>.10&&cool<.25);
 assert(byColor.sand/visited.size>.08);for(const k of Object.keys(pigments))assert(byColor[k]>=10,k+' pigment missing in practice');
 assert(chroma.v3.medianDiffuseChromaLab>chroma.v2.medianDiffuseChromaLab*1.35);assert(chroma.v3.meanDiffuseChromaLab<47,'all-bright cartoon palette');
});
test('pigment / grain / joinery selection is deterministic; profile switching neither allocates a new finish slot nor changes paint',()=>{
 for(const zone of ['simone','gerolamo','chiodo','castelletto','zecca'])for(let i=0;i<100;i++){let p=facadeFinish(zone,i/100,(i*7%100)/100,(i*13%100)/100);
  assert.deepEqual(p,facadeFinish(zone,i/100,(i*7%100)/100,(i*13%100)/100));assert(pigments[p.name].includes(p.wall));assert(p.grainScale>=.87&&p.grainScale<1.13);assert(p.grainOrigin>=0&&p.grainOrigin<9.1)}
 const j=read('../dist/assets/materials/manifest.json'),budget=read('../docs/art/v3/texture-budget.json');assert.equal(j.materials.painted_shutter.albedo,'v3-shutter-substrate.jpg');
 assert(!Object.hasOwn(j.compactTextures.files,j.materials.painted_shutter.albedo),'the authored 512 px shutter fits either profile without substitution');
 assert.equal(budget.countsByProfile.compact.all.maps,75);assert(budget.countsByProfile.compact.all.gpuRGBA8MippedBytes/1048576<107);
});
