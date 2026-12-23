// Actual software-renderer fallback on a native Canvas2D buffer; neither mobile nor a browser benchmark.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../..'),out=path.resolve(process.env.QA_OUTPUT||'/tmp');
const gfx=createRequire(import.meta.url)(process.env.QA_CANVAS_MODULE||'@napi-rs/canvas');
process.chdir(path.join(root,'dist'));
const W=Number(process.env.QA_WIDTH)||430,H=Number(process.env.QA_HEIGHT)||860,images=new Map(),errors=[];
const pc=Object.getPrototypeOf(gfx.createCanvas(1,1).getContext('2d')),origDraw=pc.drawImage;
pc.drawImage=function(im,...args){return origDraw.call(this,im?.native||im,...args)};
class DiskImage{
 constructor(){this.width=this.height=this.naturalWidth=this.naturalHeight=0;this.events=new Map()}
 addEventListener(k,f){if(!this.events.has(k))this.events.set(k,new Set());this.events.get(k).add(f)}
 removeEventListener(k,f){this.events.get(k)?.delete(f)}
 set src(v){this.url=v;const promise=gfx.loadImage(path.resolve(v)).then(p=>{this.native=p;this.width=this.naturalWidth=p.width;this.height=this.naturalHeight=p.height;for(let f of [...(this.events.get('load')||[])])f.call(this,{target:this});this.onload?.();},e=>{errors.push(v);for(let f of [...(this.events.get('error')||[])])f.call(this,e);this.onerror?.(e)});images.set(v,promise)}
 get src(){return this.url}
}
function canvas(w,h){const c=gfx.createCanvas(w,h);c.style={};c.addEventListener=c.removeEventListener=c.setAttribute=()=>{};
 const base=c.getContext.bind(c);c.getContext=(n,...args)=>n==='2d'?base(n,...args):null;return c;}
const doc={createElement:k=>k==='img'?new DiskImage():canvas(1,1),createElementNS(ns,k){return this.createElement(k)}};
Object.assign(globalThis,{window:globalThis,self:globalThis,document:doc,HTMLCanvasElement:gfx.CanvasElement,HTMLImageElement:DiskImage,Image:DiskImage,innerWidth:W,innerHeight:H,devicePixelRatio:1,matchMedia:()=>({matches:W<H}),requestAnimationFrame:()=>1,cancelAnimationFrame(){},fetch:async url=>({ok:true,json:async()=>JSON.parse(await fs.promises.readFile(String(url)))})});
const {WorldRenderer}=await import('../../dist/js/render.js'),{BikePhysics,FIXED_STEP}=await import('../../dist/physics.js'),{course}=await import('../../dist/course.mjs'),{testRider}=await import('../../tests/ride-pilot.mjs');
const can=canvas(W,H);Object.defineProperties(can,{clientWidth:{get:()=>W},clientHeight:{get:()=>H}});
const world=await WorldRenderer.create(can);await world.assetPromise;await Promise.all(images.values());assert(world.r.isSoftware);assert.equal(errors.length,0);assert(!world.mats.assetStatus?.errors?.length);
let input=process.argv.slice(2).map(Number),targets=input.length?input:[25,433,790,1194.5];const b=new BikePhysics(course),rows=[];
for(const m of targets){while(!b.state.finished&&b.state.s<m)b.update(FIXED_STEP,testRider(b));world.cut();world.preload(m,3);world.draw(b.state,b.state.clock,1/60,'ride');const {height:h,width:w}=can;const raw=can.getContext('2d').getImageData(0,0,w,h).data;
 let lo=255,hi=0,unique=new Set();for(let i=0;i<raw.length;i+=92){let c=raw[i];lo=Math.min(lo,c);hi=Math.max(hi,c);unique.add((raw[i]<<16)|(raw[i+1]<<8)|raw[i+2]);}
 assert(hi-lo>40&&unique.size>400,'flat image');const tag='software-'+String(m).replace('.','p');fs.writeFileSync(path.join(out,tag+'.jpg'),can.toBuffer('image/jpeg',91));
 rows.push({m,sourceStation:b.state.s,speedMps:b.state.speed,renderSize:[w,h],...world.stats(),sampleColours:unique.size,lumaRange:[lo,hi]});}
console.log(JSON.stringify({path:'Canvas2D fallback',cssViewport:[W,H],actualLoadedImages:images.size,failed:errors,poses:rows},null,2));
