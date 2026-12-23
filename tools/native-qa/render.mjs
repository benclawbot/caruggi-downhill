/** Node -> native EGL rendering test specific to this game's THREE renderer. Not a browser. */
import fs from 'node:fs';
import {localPose,restorePose} from './pose.mjs';
import {brakeTrace} from './brake-trace.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const req=createRequire(import.meta.url),here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(process.env.QA_GAME_ROOT||path.resolve(here,'../..'));
const gfx=req(process.env.QA_CANVAS_MODULE||'@napi-rs/canvas'), out=path.resolve(process.env.QA_OUTPUT||path.join(root,'docs/qa'));
const registry=process.env.QA_GL_REGISTRY||'/tmp/caruggi-gl-registry.xml';
const W=+(process.env.QA_WIDTH||1200),H=+(process.env.QA_HEIGHT||675),coarse=process.env.QA_POINTER?process.env.QA_POINTER==="coarse":W<H,quality=process.env.QA_QUALITY||(coarse?"auto":"high");
const child=spawn('python3',[path.join(here,'egl_server.py'),registry,W,H,out],{stdio:['pipe','pipe','inherit'],env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'}});
child.stdin._handle.setBlocking(true); child.stdout._handle.setBlocking(true);
const fdi=child.stdin._handle.fd, fdo=child.stdout._handle.fd,buf=Buffer.alloc(262144);let rem='';
function line(){for(;;){let p=rem.indexOf('\n');if(p>=0){let a=rem.slice(0,p);rem=rem.slice(p+1);return JSON.parse(a)}let n=fs.readSync(fdo,buf,0,buf.length,null);if(!n)throw Error('EGL native test process exited');rem+=buf.toString('utf8',0,n)}}
let gInfo=line(),enums=gInfo.constants;delete gInfo.constants;console.log(gInfo);
let ccount=0;const census={};
function rv(v){if(v&&typeof v==='object'&&"nativeId" in v)return v.nativeId;if(ArrayBuffer.isView(v))return {b64:Buffer.from(v.buffer,v.byteOffset,v.byteLength).toString('base64')};return v}
function call(n,a){ccount++;census[n]=(census[n]||0)+1;let b=Buffer.from(JSON.stringify([n,a.map(rv)])+'\n');let k=0;while(k<b.length)k+=fs.writeSync(fdi,b,k,b.length-k,null);let res=line();if(res.error)throw Error(n+': '+res.exception+' '+res.error+' args='+a.map(v=>ArrayBuffer.isView(v)?v.constructor.name+'['+v.length+']':typeof v+':'+String(v).slice(0,120)).join(', '));return (n.startsWith("create")||n==="getUniformLocation")&&res.v!==null?{nativeId:res.v}:res.v}
process.on('exit',()=>child.kill());
const glcanvas={width:W,height:H,clientWidth:W,clientHeight:H,style:{},addEventListener(){},removeEventListener(){},setAttribute(){},getContext(type){return type==='webgl2'?gl:null}};
const {createCanvas,loadImage}=gfx;const imageErrors=[]; const work=new Map(); let flip=false;
class LocalImage{
 constructor(){this.events={};this.width=this.height=0;this.tagName='IMG';}
 addEventListener(k,f){(this.events[k]||=new Set()).add(f)}
 removeEventListener(k,f){this.events[k]?.delete(f)}
 set src(url){this.url=url;let job=loadImage(path.resolve(url)).then(v=>{this.i=v;this.width=v.width;this.height=v.height;for(let f of this.events.load||[])f.call(this,{target:this})},e=>{imageErrors.push(url);console.error('image failure',url,e);for(let f of this.events.error||[])f.call(this,e)});work.set(url,job)}
 get src(){return this.url}
}
const doc={createElement(k){if(k==='canvas'){let c=createCanvas(1,1);c.style={};return c} if(k==='img')return new LocalImage();throw Error('unexpected DOM request '+k)},createElementNS(ns,k){return this.createElement(k)}};
Object.assign(globalThis,{document:doc,window:globalThis,self:globalThis,HTMLImageElement:LocalImage,HTMLCanvasElement:gfx.CanvasElement,innerWidth:W,innerHeight:H,devicePixelRatio:1,matchMedia:q=>({matches:coarse&&q.includes("coarse")}),requestAnimationFrame:()=>1,cancelAnimationFrame(){}});
const imgCache=new WeakMap;
function pixels(i,f){let existing=imgCache.get(i);if(existing?.flip===f)return existing.p;let cc=i.i?createCanvas(i.width,i.height):i;if(i.i)cc.getContext('2d').drawImage(i.i,0,0);let a=cc.getContext('2d').getImageData(0,0,i.width,i.height).data;
 if(f){let b=new Uint8Array(a.length),stride=i.width*4;for(let y=0;y<i.height;y++)b.set(a.subarray(y*stride,(y+1)*stride),(i.height-y-1)*stride);a=b}
 imgCache.set(i,{flip:f,p:a});return a}
const prop=(k)=>{if(k==='canvas')return glcanvas;if(k==='drawingBufferWidth')return W;if(k==='drawingBufferHeight')return H;if(k in enums)return enums[k]; if(k==='getContextAttributes')return ()=>({alpha:false,depth:true,stencil:true,antialias:!!gInfo.msaa,premultipliedAlpha:true,preserveDrawingBuffer:true});
 if(k==='getExtension')return n=>gInfo.extensions.includes(n)?(n==='EXT_texture_filter_anisotropic'?{TEXTURE_MAX_ANISOTROPY_EXT:0x84fe,MAX_TEXTURE_MAX_ANISOTROPY_EXT:0x84ff}:{}):null;
 if(k==='getSupportedExtensions')return ()=>gInfo.extensions;
 if(k==='isContextLost')return ()=>false;
 if(k==='makeXRCompatible')return async()=>{};
 if(k==='getParameter')return n=>{if(n===enums.VERSION)return 'WebGL 2.0 (offscreen GLES test)';if(n===enums.SHADING_LANGUAGE_VERSION)return 'WebGL GLSL ES 3.00 (offscreen GLES test)';return call(k,[n])};
 if(k==='pixelStorei')return (n,v)=>{if(n===enums.UNPACK_FLIP_Y_WEBGL){flip=!!v;return}if(n===enums.UNPACK_PREMULTIPLY_ALPHA_WEBGL||n===enums.UNPACK_COLORSPACE_CONVERSION_WEBGL)return;return call(k,[n,v])};
 if(k==='texImage2D'||k==='texSubImage2D')return (...a)=>{let i=a.at(-1);if(i&&typeof i==='object'&&!ArrayBuffer.isView(i)){if(a.length===6&&k==='texImage2D')a=[...a.slice(0,3),i.width,i.height,0,a[3],a[4],pixels(i,flip)];else if(a.length===7&&k==='texSubImage2D')a=[...a.slice(0,4),i.width,i.height,a[4],a[5],pixels(i,flip)];else a[a.length-1]=pixels(i,flip)}return call(k,a)};
 if(k==='bufferSubData')return (target,offset,arr,start=0,length=0)=>call(k,[target,offset,(start||length)?arr.subarray(start,length?start+length:undefined):arr]);
 if(k==='uniformBlockBinding')return (...a)=>call(k,a);if(k==='bindBufferBase')return (...a)=>call(k,a);if(k==='drawingBufferColorSpace'||k==='unpackColorSpace')return 'srgb';
 if(typeof k!=='string'||k===k.toUpperCase())return undefined;return (...a)=>call(k,a)};
const gl=new Proxy({},{get(t,k){if(k in t)return t[k];return prop(k)}});
process.chdir(path.join(root,'dist'));globalThis.fetch=async(url)=>{try{let b=await fs.promises.readFile(String(url));return{ok:true,json:async()=>JSON.parse(b)}}catch{return{ok:false}}};
const visualOnly=process.env.QA_VISUAL_HASHES==='1';
const sourceHashes=()=>Object.fromEntries(['vendor/three.module.min.js',...fs.readdirSync('js').filter(f=>f.endsWith('.js')).sort().map(f=>'js/'+f),...fs.readdirSync('.').filter(f=>/\.m?js$/.test(f)).sort(),'assets/materials/manifest.json'].filter(p=>!visualOnly||!['audio.js','main.js','js/tilt-input.js'].includes(p)).map(p=>[p,createHash('sha256').update(fs.readFileSync(p)).digest('hex')]));
const sourceAtStart=sourceHashes();
const presets=JSON.parse(fs.readFileSync(path.join(here,'stations.json'),'utf8')), args=process.argv.slice(2);
const targets=args.length?args.flatMap(x=>x.startsWith('@')?(presets[x.slice(1)]||[]):[Number(x)]):presets.proof;
if(!targets.length||targets.some(s=>!Number.isFinite(s)||s<0))throw Error('provide valid course stations or @proof, @portrait, @hero, @survey');
let cur=null;
try{
 const baseCourse=await import(path.join(root,'dist/course.mjs'));
 const tour=fs.existsSync(path.join(root,'dist/tour.mjs'))?await import(path.join(root,'dist/tour.mjs')):null;
 const courseId=process.env.QA_COURSE||baseCourse.course.id;
 const course=tour?tour.setActiveCourse(courseId):baseCourse.course;
 if(!course||course.id!==courseId)throw Error('Unknown QA course '+courseId);
 const sampleCourse=course.sample;
 if(targets.some(s=>s>course.length))throw Error('station exceeds selected course length '+course.length);
 const {WorldRenderer}=await import(path.join(root,'dist/js/render.js'));
 let world=await WorldRenderer.create(glcanvas,quality);await world.assetPromise;await Promise.all(work.values());world.photo=true;world.dpr=0;world.setQuality(quality);
 if(world.r.isSoftware)throw Error('wrong renderer: requires WebGL production shader path, not CPU fallback');
 if(process.env.QA_NO_CONTACT&&world.optics)world.optics.contactScale=0;
 const backing={};for(let [name,m] of Object.entries(world.mats))backing[name]={type:m.type,albedo:m.map?.image?.url??(m.map?'runtime canvas':null),normal:m.normalMap?.image?.url??null,roughness:m.roughnessMap?.image?.url??null};
 const v2='window_inset' in world.mats;if(v2){for(const k of ['creuza_lane','stair_nose','rubble_wall','painted_shutter','plaster_spalled'])if(!backing[k]?.normal||!backing[k]?.roughness)throw Error('missing production PBR '+k);if(!backing.window_inset.albedo?.includes('inset')||!backing.window_inset.roughness||world.mats.assetStatus?.errors?.length)throw Error('missing authenticated inset/roughness or failed art loads');}
 if(imageErrors.length||!backing.creuza.normal||!backing.stone.roughness||(courseId===baseCourse.course.id&&!world.sky.material.uniforms.hasHarbor.value))throw Error('one or more production art maps failed to load');
 // Optionally sample a genuine moving bicycle from the fixed-step gameplay physics.
 // testRider is the explicit deterministic QA pilot, never used by the shipped game.
 const riding=process.env.QA_POSE==='ride'||process.env.QA_CLIP_START!==undefined, poses=new Map(),pre=new Map(),jobs=[];
 const clips=process.env.QA_CLIP_START!==undefined,fps=Math.max(5,Math.min(60,Number(process.env.QA_FPS)||24));
 let brakeClock=null,studyPressure=null;const brakeStudy=process.env.QA_BRAKE_STUDY==='1';const brakeProof=process.env.QA_BRAKE_TRACE==='1';
 const inspect=process.env.QA_INSPECT==='1'?JSON.parse(fs.readFileSync(path.join(here,'v4-inspect.json'))):null;let inspectionS=null;
 const modelStudy=inspect&&process.env.QA_MODEL_STUDY==='1';
 let captureMode=inspect||process.env.QA_GEO_CLEAN==='1'?'clean':'ride';
 const fixed=process.env.QA_MATCH_POSES?new Map(JSON.parse(fs.readFileSync(process.env.QA_MATCH_POSES)).reports.map(r=>[r.s,r])):null;
 if(riding){
   const {BikePhysics,FIXED_STEP}=await import(path.join(root,'dist/physics.js')),pilotPath=fs.existsSync(path.join(root,'tests/ride-pilot.mjs'))?'ride-pilot.mjs':'physics.mjs',{testRider}=await import(path.join(root,'tests',pilotPath));
   const b=new BikePhysics(course),sorted=[...targets].sort((x,y)=>x-y);let tail=[],ni=0;
   const advance=()=>{b.update(FIXED_STEP,brakeProof&&brakeClock!==null?brakeTrace(b,b.state.clock-brakeClock):testRider(b,{course}));if(++ni%2===0){tail.push({...b.state});if(tail.length>16)tail.shift()}};
   if(clips){const start=Number(process.env.QA_CLIP_START);while(!b.state.finished&&b.state.s<start)advance();if(brakeProof)brakeClock=b.state.clock;pre.set(0,tail.slice(0,-1));
    let total=Math.min(1200,Math.max(2,Number(process.env.QA_FRAMES)||120)),time0=b.state.clock;
    for(let i=0;i<total;i++){while(!b.state.finished&&b.state.clock<time0+i/fps-FIXED_STEP*.5)advance();jobs.push({m:b.state.s,state:{...b.state},key:i});}}
   else for(const m of sorted){while(!b.state.finished&&b.state.s<m)advance();poses.set(m,{...b.state});pre.set(m,tail.slice(0,-1))}
 }
 if(!clips)for(let s of targets){let q=sampleCourse(s);jobs.push({m:s,key:s,state:poses.get(s)||{s,y:q.y,speed:0,pitch:0,lateral:0,headingError:0,steer:0,lean:0,grounded:true,feature:q.feature}})}
 const raceVisual=process.env.QA_RACE_VISUAL;
 if(raceVisual){
  if(typeof world.setRaceVisual!=='function')throw Error('Race visual renderer hook not integrated');
  const {recordedRace,replayAtBest,raceAtStation}=await import(path.join(root,'tests/race-v5-fixture.mjs'));
  const actual=recordedRace(course);jobs.length=0;
  if(raceVisual==='ghost'){
   const player=recordedRace(course,{delay:.68});
   for(const station of targets){const f=raceAtStation(player.run,actual.run,station);jobs.push({m:f.player.s,key:station,state:f.player,label:'ghost-'+station,race:{ghost:f.ghost},raceProof:{playerClock:f.time,ghostStation:f.ghost?.s,eligible:actual.run.eligible}});}
  }else{
   captureMode='replay';
   for(const angle of ['chase','trackside','front']){const f=replayAtBest(actual.run,angle,.54);jobs.push({m:f.state.s,key:angle,state:f.state,label:'replay-'+angle,race:{replay:f},raceProof:{playbackTime:f.time,angle:f.angle,rate:f.rate,eligible:actual.run.eligible}});}
   if(raceVisual==='replay-clip'){
    const {ReplayPlayer}=await import(path.join(root,'dist/js/race-history.js'));
    const player=new ReplayPlayer(actual.run,{highlights:true});player.seek(actual.run.highlights[0].start-.3);jobs.length=0;
    const frames=Math.min(300,Math.max(2,Number(process.env.QA_FRAMES)||120));
    for(let i=0;i<frames;i++){const f=player.advance(1/fps);jobs.push({m:f.state.s,key:i,state:f.state,label:'highlight-'+String(i).padStart(4,'0'),race:{replay:f},raceProof:{playbackTime:f.time,angle:f.angle,rate:f.rate,eligible:actual.run.eligible}});}
   }
  }
 }
 if(brakeStudy){if(clips||jobs.length!==1)throw Error('brake study requires one static station');const first=jobs[0];jobs.length=0;for(const [i,b] of [0,.35,.72,1,.35,0].entries())jobs.push({...first,study:b,label:['open','partial','loaded','closed','release','reopen'][i]});const set=world.bike._setBrake.bind(world.bike);world.bike._setBrake=v=>set(studyPressure??v);}
 let reports=[],lastDraw=0,activeFixed=null;
 const scenes=new Map();
 async function modelView(s){let room=scenes.get(s);if(room)return room;const q=sampleCourse(s),T=await import(path.join(root,'dist/vendor/three.module.min.js')),{Batch}=await import(path.join(root,'dist/js/mesh.js')),{buildChunk}=await import(path.join(root,'dist/js/world.js'));
  let thing;if(s>1180&&s<1212){const {addLandmarks}=await import(path.join(root,'dist/js/landmarks.js'));const b=new Batch();addLandmarks(b,1189.9,1207);thing=b.mesh(world.mats);}
  else if(s>2190){thing=buildChunk(55,world.mats);}
  else{const lot=world.chunks.get(Math.floor(s/40))?.userData.streetBuildings.find(r=>r.start<=s&&s<r.end);if(!lot)throw Error('no real parcel at '+s);const {addStreetBuilding}=await import(path.join(root,'dist/js/building-kit.js'));const b=new Batch();addStreetBuilding(b,lot.start,lot.end,lot.side,lot.offset,lot.theme);thing=b.mesh(world.mats);}
  room=new T.Scene();room.background=new T.Color(0x9fb1be);room.environment=world.scene.environment;room.environmentIntensity=.48;thing.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});room.add(thing);
  room.add(new T.HemisphereLight(0xddeaff,0xc0a587,1.65));const light=new T.DirectionalLight(0xffedda,2.5);const a=inspect[String(s)],l=a.eye,d=a.at;light.position.set(q.x+Math.cos(q.heading)*l[0]+Math.sin(q.heading)*l[1],q.y+Math.max(20,l[2]+7),q.z+Math.sin(q.heading)*l[0]-Math.cos(q.heading)*l[1]);light.target.position.set(q.x+Math.cos(q.heading)*d[0]+Math.sin(q.heading)*d[1],q.y+d[2],q.z+Math.sin(q.heading)*d[0]-Math.cos(q.heading)*d[1]);room.add(light,light.target);scenes.set(s,room);return room;
 }

 const localByStation=new Map();
 if(inspect){const step=world.helmet.step.bind(world.helmet);world.helmet.step=(...u)=>{const p=step(...u);if(inspectionS===null)return p;const q=sampleCourse(inspectionS),v=inspect[String(inspectionS)];if(!v)throw Error('unknown fixed oblique study station '+inspectionS);
  const pos=([l,f,h])=>[q.x+Math.cos(q.heading)*l+Math.sin(q.heading)*f,q.y+h,q.z+Math.sin(q.heading)*l-Math.cos(q.heading)*f];const a=pos(v.eye),b=pos(v.at),dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];return {...p,x:a[0],y:a[1],z:a[2],yaw:Math.atan2(dx,-dz),pitch:Math.atan2(dy,Math.hypot(dx,dz)),roll:0,fov:v.fov};};}

 if(fixed){
  if(!world.helmet?.step)throw Error('relative matched cameras require HelmetRig');
  let sourceCourse;if(process.env.QA_REFERENCE_COURSE)sourceCourse=(await import(path.resolve(process.env.QA_REFERENCE_COURSE))).sampleCourse;
  const base=world.helmet.step.bind(world.helmet);
  for(const [s,row] of fixed){const local=row.localCamera||((sourceCourse&&localPose(row,sourceCourse(s)))||null);if(!local)throw Error('pass QA_REFERENCE_COURSE for legacy reports with no localCamera');if(local.height<.15||local.height>3||Math.abs(local.lateral)>sampleCourse(s).width*.5-.1)throw Error('out-of-road equivalent reference at '+s);localByStation.set(s,restorePose(local,sampleCourse(s)));}
  world.helmet.step=(...args)=>{const p=base(...args);return activeFixed?Object.assign(p,activeFixed):p};
 }
 for(let index=0;index<jobs.length;index++){const j=jobs[index],s=j.m,state=j.state;cur=s;inspectionS=s;studyPressure=null;activeFixed=localByStation.get(s);world.preload(s,4);if(!clips||index===0)world.cut();if(brakeStudy){world.shade=1;world.exposure=1;world.bike.prevStation=undefined;}
  if((!clips||index===0)&&riding){const warm=pre.get(j.key)||[];if(world.helmet?.step&&warm.length>1){const {qAt,point}=await import(path.join(root,'dist/js/world.js'));for(const q of warm.slice(0,-1))world.helmet.step(q,1/60,captureMode,1,W/H,qAt,point);}
   if(warm.length){let w=warm.at(-1);world.draw(w,w.clock,1/60,captureMode);}}
  studyPressure=j.study??null;if(j.race)world.setRaceVisual(j.race);world.draw(state,state.clock||0,(clips||raceVisual==='replay-clip')?1/fps:1/60,captureMode);
  if(modelStudy){const stage=await modelView(s);world.r.setRenderTarget(null);world.r.clear(true,true,true);world.r.render(stage,world.cam);}
  let tag=j.label?(raceVisual?j.label:'brake-'+j.label):clips?'frame-'+String(index).padStart(4,'0'):'egl-'+String(s).padStart(4,'0').replace('.','p');
  const met=call('capture',[tag]);if(!clips||index%24===0)console.log(tag,s.toFixed(2),met,'native calls',ccount);
  const R={s,tag,pose:modelStudy?'isolated real game geometry, fixed inspection camera and lighting':inspect?'offline oblique building inspection, no bike':brakeStudy?'controlled hand study on a fixed riding pose':fixed?'matched route-local stationary camera':riding?'simulation':'stationary',simulationStation:state.s,clock:state.clock||0,speedMps:state.speed,worldFovY:world.cam.fov,worldCameraPosition:world.cam.position.toArray(),worldYawPitchRollRad:[-world.cam.rotation.y,world.cam.rotation.x,world.cam.rotation.z],bikeRoll:state.bikeRoll??state.lean??0,forkTravelM:state.forkTravel??null,shutter:world.optics?.lastShutter??0,frameDraws:met.draws-lastDraw,...met};if(j.raceProof)R.raceProof=j.raceProof;R.brake={input:state.brakeInput??0,pressure:state.brake??0,displayed:world.bike.brakePose??null};
  if((brakeProof||brakeStudy)&&world.bike.steer){const {Vector3}=await import(path.join(root,'dist/vendor/three.module.min.js'));const {brakeHandPose}=await import(path.join(root,'dist/js/brake-hand.js'));const p=brakeHandPose(world.bike.brakePose);R.brake.bladeAngleDeg=p.angle*180/Math.PI;R.brake.handPixels=[-1,1].map(side=>p.joint.concat([p.hinge,p.contact]).map(q=>{const v=new Vector3(side*q[0],q[1],q[2]);world.bike.steer.localToWorld(v).project(world.bike.eye);return [Math.round((v.x+1)*W/2),Math.round((1-v.y)*H/2)];}));}
  R.localCamera=localPose(R,sampleCourse(s));if(fixed&&Math.abs(R.localCamera.height-1.5)>1)throw Error('misplaced matched camera at '+s);R.grounded=state.grounded!==false;R.roadRelativeBikeHeightM=Number.isFinite(state.y)?state.y-(sampleCourse(state.s).y-(state.lateral||0)*Math.tan(sampleCourse(state.s).bank||0)):null;reports.push(R);lastDraw=met.draws;}
 if(JSON.stringify(sourceHashes())!==JSON.stringify(sourceAtStart))throw Error('source changed during native capture; rerun this suite');
 fs.writeFileSync(path.join(out,'egl-stats.json'),JSON.stringify({driver:gInfo,courseId,courseLength:course.length,quality,sourceHashScope:visualOnly?"native visual and simulation dependencies; UI/tilt and audio audited separately":"all application sources",modelStudy:!!modelStudy,inspectionViews:inspect||null,brakeStudy,proofPilot:brakeProof?{name:"brakeTrace",startClock:brakeClock}:null,artTextureProfile:world.r.artTextureProfile??'full',pointer:coarse?'coarse':'fine',environmentMaps:{world:!!world.scene.environment,bike:!!world.bike.scene.environment},viewport:[W,H],renderCalls:ccount,loadedImages:work.size,materialBindings:backing,imageHashes:Object.fromEntries([...work.keys()].sort().map(p=>[p,createHash('sha256').update(fs.readFileSync(p)).digest('hex')])),materialStatus:world.mats.assetStatus?{profile:world.mats.assetStatus.profile,errors:world.mats.assetStatus.errors}:null,productionSources:sourceAtStart,reports,nativeRequests:census},null,2)+'\n');
 if(reports.some(x=>x.errors.length||x.shaderIssues.length))process.exitCode=2;
 }catch(e){console.error('capture failed at station',cur, e.stack?.slice(0,8000)||e);process.exitCode=1}finally{child.stdin.end();child.kill();}
