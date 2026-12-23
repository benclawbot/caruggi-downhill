import fs from 'node:fs'; import path from 'node:path';import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';
const req=createRequire(import.meta.url),gfx=req(process.env.QA_CANVAS_MODULE||'@napi-rs/canvas');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dist=path.join(root,'dist');process.chdir(dist);
const label=process.argv[2]||'after', station=Number(process.argv[3]||122); if(!/^[a-z0-9-]+$/.test(label))throw Error('invalid label');
const W=Number(process.env.QA_WIDTH||1200),H=Number(process.env.QA_HEIGHT||675);
class Im extends gfx.Image{constructor(){super();this.fs={};this.onload=(...a)=>{for(const fn of this.fs.load||[])fn.call(this,{target:this})};this.onerror=(e)=>{for(const fn of this.fs.error||[])fn.call(this,e)};}
addEventListener(k,f){(this.fs[k]??=new Set()).add(f)} removeEventListener(k,f){this.fs[k]?.delete(f)}
set src(v){let b=typeof v==='string'?fs.readFileSync(path.resolve(v)):v;super.src=b}get src(){return super.src}}
const doc={createElement(k){if(k==='canvas'){let c=gfx.createCanvas(1,1);c.style={};return c}if(k==='img')return new Im();throw Error(k)},createElementNS(ns,k){return this.createElement(k)}};
Object.assign(globalThis,{document:doc,window:globalThis,self:globalThis,Image:Im,innerWidth:W,innerHeight:H,devicePixelRatio:1,matchMedia:()=>({matches:false}),requestAnimationFrame:()=>1,cancelAnimationFrame(){},fetch:async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.resolve(String(url))))})});
const T=await import('../dist/vendor/three.module.min.js');
const jobs=[];T.TextureLoader.prototype.load=function(url,cb,progress,err){const t=new T.Texture();jobs.push(gfx.loadImage(path.resolve(url)).then(i=>{t.image=i;t.needsUpdate=true;if(cb)cb(t);},e=>{if(err)err(e);}));return t;};
// This QA uses the production software render loop, camera, meshes and textures; its DOM shim only loads images from disk.
globalThis.Image=class{set src(p){/* harbor optional; nearest alley blocks the background */}};
const {WorldRenderer}=await import('../dist/js/render.js'),{sampleCourse}=await import('../dist/course.mjs');
const canvas=gfx.createCanvas(W,H);Object.assign(canvas,{style:{},clientWidth:W,clientHeight:H,addEventListener(){},removeEventListener(){},setAttribute(){}});
const world=await WorldRenderer.create(canvas);await world.assetPromise;await Promise.all(jobs);world.setQuality('high');if(!world.r.isSoftware)throw Error('expected software renderer');
const q=sampleCourse(station);world.preload(station,4);world.cut();const steer=Number(process.env.QA_STEER||0);
world.draw({s:station,lateral:0,y:q.y,pitch:0,speed:0,headingError:0,steer,lean:0,feature:q.feature},0,1/60,'photo');
const dir=path.join(root,'docs/qa/cockpit');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,label+'-software.jpg'),canvas.toBuffer('image/jpeg',93));
let tris=0,draws=0;world.bike.scene.traverse(o=>{if(o.isMesh){draws++;tris+=(o.geometry.index?.count||0)/3;}});
console.log({label,res:[canvas.width,canvas.height],station,draws,tris});
