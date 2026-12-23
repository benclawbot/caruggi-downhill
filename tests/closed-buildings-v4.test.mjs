import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {Batch} from '../dist/js/mesh.js';import {buildChunk} from '../dist/js/world.js';import {addStreetBuilding} from '../dist/js/building-kit.js';import {addLandmarks} from '../dist/js/landmarks.js';import {gatedWall,bridgeShell} from '../dist/js/closed-buildings.js';import {inspect} from '../tools/audit_solid_meshes.mjs';import {MeshBasicMaterial} from '../dist/vendor/three.module.min.js';
const report=JSON.parse(fs.readFileSync(new URL('../docs/v5-qa/genova-closed-buildings.json',import.meta.url)));
function closed(m){assert.equal(m.open,0);assert.equal(m.nonmanifold,0);assert.equal(m.winding,0);assert.equal(m.zero,0);assert.equal(m.components,1);assert.equal(m.euler,2);assert.ok(m.volume>0);}
test('actual float32 mesh and visibility results cover fourteen sectors and all eligible constructions, including the runout and skyline',()=>{
 for(const[f,expected]of Object.entries(report.fingerprint))assert.equal(createHash('sha256').update(fs.readFileSync(new URL('../dist/'+f,import.meta.url))).digest('hex'),expected,'rebuild the active Genoa closed-buildings audit after changing '+f);
 assert.equal(report.perSector.length,14);for(const v of report.perSector)assert(v.street+v.authored+v.landmark+v.retaining>0);
 assert.equal(report.objectTypes['street townhouse'].objects,245);assert.equal(report.objectTypes['runout townhouse'].objects,6);assert.equal(report.objectTypes['skyline house'].objects,1146);assert(report.constructionSolids>=1500&&report.objectTypes['finish house'].objects===5);
 assert(Object.values(report.closedShellFailures).every(n=>n===0));assert(report.interiorRayTests===report.constructionSolids*6&&report.apertureFirstHitTests>2900&&report.tunnelPassageTests>300);
 assert(report.maxApertureHitErrorMetres<.003);assert.equal(report.runtime.collapsedOrNonfinite,0);assert.equal(report.runtime.nonunitReferencedNormals,0);assert(report.runtime.largestStreamedChunkTriangles<18000);
});
test('both folded inside-hairpin parcels are now closed and oriented; removing a glazing back or reversing a face fails the topology test',()=>{
 const material=new MeshBasicMaterial, mats=new Proxy({},{get:()=>material}),parcels=[21,22].flatMap(id=>{let g=buildChunk(id,mats);const h=g.userData.streetBuildings;g.traverse(x=>x.geometry?.dispose());return h;});
 const seen=[];for(const near of [866.69,880.025]){const lot=parcels.find(h=>Math.abs(h.start-near)<.025&&h.side===-1)||parcels.find(h=>Math.abs(h.start-near)<.025);assert(lot,near);
  const shell=new Batch;addStreetBuilding(new Batch,lot.start,lot.end,lot.side,lot.offset,lot.theme,{shell});closed(inspect(shell));seen.push(lot.start);
  const glass=shell.b.get('window_inset');assert(glass.i.length>0);const tmp=glass.i[0];glass.i[0]=glass.i[1];glass.i[1]=tmp;assert(inspect(shell).winding>=3);
  shell.b.delete('window_inset');assert(inspect(shell).open>=4);
 }assert.equal(new Set(seen).size,2);material.dispose();
});
test('the salmon arched entrance has a closed rear with an actual modeled arch; the bridge is an uncapped passage, not a cube across the street',()=>{
 let ok=0;for(const [a,z,name,make]of [[1185,1212,'salmon entrance',gatedWall],[1896,1930,'vaulted bridge',bridgeShell]]){
  addLandmarks(new Batch,a,z,(n,s)=>{if(n!==name)return;ok++;const b=new Batch;make(b,s);closed(inspect(b));if(n==='salmon entrance'){assert(s.gate.depth>.2);b.b.delete('door');assert(inspect(b).open>0);}else{assert(b.b.get('brick').i.length>100);assert(s.inner(1912,1+Math.floor(s.seg*.5))[1]>s.inner(1912,0)[1]+3.6);}});
 }assert.equal(ok,2);
});
test('triangle-in-quad compatibility does not send degenerate indices or zero normals to the GPU',()=>{
 const b=new Batch;b.quad('glaze',[0,0,0],[0,0,0],[1,0,0],[1,2,0]);b.quad('glaze',[4,4,4],[4,4,4],[4,4,4],[4,4,4]);const g=b.b.get('glaze');assert.equal(g.i.length,3);for(const i of g.i)assert(Math.abs(Math.hypot(...g.n.slice(i*3,i*3+3))-1)<1e-6);
});
