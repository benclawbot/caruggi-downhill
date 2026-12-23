import {hipHouse} from './closed-buildings.js';
import {skyline} from './facade-palette.js';
import * as T from '../vendor/three.module.min.js';
import {course as activeCourse,setActiveCourse,length as courseLength,sampleCourse,samples} from '../tour.mjs';
import {ensureTourArt} from './tour-art.js';
import {tourSkyline} from './tour-world.js';
import {LivingCity} from './living-city.js';
import {RaceVisual} from './ghost-replay.js';
import {Batch,rand,clamp,releaseGroup,add} from './mesh.js';
import {buildChunk,CHUNK,point,qAt} from './world.js';
import {makeMaterials,upgradeMaterials} from './materials.js';
import {Cockpit} from './cockpit.js';
import {RasterRenderer} from './raster.js';
import {makeDaylight} from './daylight.js';
import {HelmetRig} from './helmet.js';
import {RideOptics} from './optics.js';
import {makeHillside} from './hillside.js';
const vs='varying vec3 dir; void main(){dir=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position=p.xyww;}';
const fs=`precision highp float; varying vec3 dir; uniform sampler2D harbor; uniform float hasHarbor; uniform float cityKind;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}
void main(){vec3 d=normalize(dir);float y=d.y;float e=asin(clamp(y,-1.,1.)); float a=atan(d.x,-d.z);float ar=mod(a-.69+3.141593,6.283185)-3.141593;
vec3 low=vec3(.61,.67,.685), high=vec3(.254,.413,.567);vec3 c=mix(low,high,pow(clamp(y*1.75,0.,1.),.67));
vec2 cloud=d.xz/max(.07,y)*.73;float cl=.52*noise(cloud)+.29*noise(cloud*2.03)+.13*noise(cloud*4.14)+.06*noise(cloud*8.3);c=mix(c,vec3(.87,.86,.80),smoothstep(.61,.87,cl)*smoothstep(.015,.24,y)*.60);
float sun=max(0.,dot(d,normalize(vec3(-.61,.68,-.33))));c+=vec3(.25,.18,.09)*pow(sun,14.)+vec3(1.25,1.05,.7)*smoothstep(.9986,.9996,sun);
float ridge=.018+.042*noise(vec2(a*5.+22.,3.))+.013*noise(vec2(a*19.,7.));c=mix(vec3(.34,.427,.437),c,smoothstep(ridge-.002,ridge+.004,e));c=mix(vec3(.29,.36,.337),c,smoothstep(-.36,-.032,e));
// City-specific distant skyline, beyond the stream radius. No Genoese imagery off the original track.
if(cityKind>0.5&&cityKind<1.5||cityKind>2.5){
 float facing=smoothstep(-.35,.65,d.x+.42*(-d.z));float horizonLine=-.025+.004*sin(a*4.);
 vec3 water=cityKind>2.5?vec3(.38,.56,.58):vec3(.29,.48,.55);water+=vec3(.12,.12,.092)*pow(max(0.,1.-abs(e-horizonLine)*3.),7.);
 float strip=smoothstep(horizonLine-.08,horizonLine-.021,e)*(1.-smoothstep(horizonLine-.004,horizonLine+.003,e));
 c=mix(c,water,strip*facing);c+=vec3(.024,.008,-.014)*smoothstep(-.04,.25,y);
}else if(cityKind>1.5&&cityKind<2.5){
 float mt=.055+.09*noise(vec2(a*5.+31.,1.1))+.027*noise(vec2(a*14.,.5));
 float nmt=.007+.09*noise(vec2(a*3.+4.,2.))+.019*noise(vec2(a*15.,4.));
 c=mix(vec3(.39,.44,.41),c,smoothstep(mt-.003,mt+.003,e));c=mix(vec3(.30,.353,.31),c,smoothstep(nmt-.002,nmt+.003,e));c+=vec3(.032,.012,-.010)*smoothstep(0.,.5,y);}
vec2 uv=vec2(.5+ar/1.72,.495+e/.666);float edge=smoothstep(0.,.10,uv.x)*smoothstep(0.,.10,1.-uv.x)*smoothstep(.0,.07,uv.y)*smoothstep(0.,.19,1.-uv.y);
vec3 photo=texture2D(harbor,clamp(uv,0.,1.)).rgb;c=mix(c,photo,hasHarbor*edge);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export function farTown(mats,audit=null){let r=rand(19847),bins=new Map(),points=samples.filter((_,i)=>i%20===0).map(q=>[q.x,q.y,q.z]);let x0=Math.min(...points.map(p=>p[0]))-170,x1=Math.max(...points.map(p=>p[0]))+170,z0=Math.min(...points.map(p=>p[2]))-170,z1=Math.max(...points.map(p=>p[2]))+170;const nearest=(x,z)=>{let ds=Infinity,q=null;for(let p of points){let d=(x-p[0])**2+(z-p[2])**2;if(d<ds){ds=d;q=p}}return [Math.sqrt(ds),q[1]-.038*(x-q[0])+.096*(z-q[2])]};
 const batchAt=(x,z)=>{let key=Math.floor(x/110)+','+Math.floor(z/110);let b=bins.get(key);if(!b)bins.set(key,b=new Batch());return b};const garden=makeHillside({points,batchAt,bounds:[x0,x1,z0,z1]});
 let pal=skyline;for(let x=x0;x<x1;x+=23){for(let z=z0;z<z1;z+=22){let cx=x+r()*9,cz=z+r()*10,[d,h]=nearest(cx,cz);if(d<22||d>170)continue;const bin=(Math.floor(cx/110))+','+Math.floor(cz/110);let b=bins.get(bin);if(!b)bins.set(bin,b=new Batch());let sx=4+r()*5,sz=3.9+r()*5.3,yt=clamp(r()*13+5,5,17.5),rot=(r()-.5)*.80,co=Math.cos(rot),si=Math.sin(rot);const p=(xx,zz,yy)=>[cx+co*xx-si*zz,h+yy-5,cz+si*xx+co*zz];if(r()>.19){let col=pal[Math.floor(r()*pal.length)],rr=[co*sx,0,si*sx],ff=[-si*sz,0,co*sz],baseTop=yt-1,hip=Math.min(sx*.42,sz*.55),rise=1.05+r()*1.55,red=r()>.55?0xcb997b:0xbd917b;
 const spec={P:p,w:sx,d:sz,bottom:-11,eave:baseTop,rise,hip,color:col,tiles:red};
 hipHouse(b,spec);if(audit)audit(spec);
 b.box('stone',[cx,h+baseTop-5-.19,cz],rr.map(t=>t*1.024),[0,.115,0],ff.map(t=>t*1.028),0xc6b69a);
 if(r()>.45)b.box('brick',p((r()-.5)*sx,.1,baseTop+rise+.30),[.38,0,0],[0,.45,0],[0,0,.28],0xb68b71);if(yt>13&&r()>.5){let aa=p((r()-.5)*sx,.1,baseTop+rise),bb=[aa[0],aa[1]+1.24,aa[2]];b.cyl('metal',aa,bb,.022,.018,0x777567,4);}
 }else{garden(b,cx,cz,d)}
 r(); // preserve the established parcel/building distribution from the V1.1 seed
 }}let group=new T.Group();for(const b of bins.values())group.add(b.mesh(mats));group.traverse(o=>{o.castShadow=o.receiveShadow=false});return group}
export class WorldRenderer {
 static async create(canvas,initialQuality='auto'){const o=new WorldRenderer(canvas);o.quality=['auto','high','light'].includes(initialQuality)?initialQuality:'auto';await o.init();return o}
 constructor(canvas){this.canvas=canvas;try{this.r=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});}catch{this.r=new RasterRenderer(canvas);}this.r.setClearColor(0xabc4c8);this.r.autoClear=false;this.r.outputColorSpace=T.SRGBColorSpace;this.r.toneMapping=T.ACESFilmicToneMapping;this.r.toneMappingExposure=1.01;this.r.shadowMap.type=T.PCFSoftShadowMap;this.scene=new T.Scene();this.cam=new T.PerspectiveCamera(79,1,.055,340);this.cam.rotation.order='YXZ';this.scene.fog=new T.FogExp2(0xbecfd5,.00455);this.chunks=new Map();this.quality='auto';this.motion=1;this.accT=0;this.n=0;this.adapt=1;this.follow=null;this.dpr=0;this.mobile=matchMedia('(pointer:coarse)').matches;this._flatDark=new T.Color(0x616b60);this.contentReady=false;this.helmet=new HelmetRig();this.optics=new RideOptics(this.r);
 this.sunDir=new T.Vector3(-.489,.790,-.375).normalize();this.sunAxis=new T.Vector3().crossVectors(this.sunDir,new T.Vector3(0,1,0)).normalize();this.sunUp=new T.Vector3().crossVectors(this.sunAxis,this.sunDir).normalize();
 this.focus=new T.Vector3();this.ray=new T.Raycaster();this.ray.far=37;this.shade=1;this.exposure=1;this.raySt=-1e5;this.rayLat=0;this.fi=new T.Vector3();}
 async init(){let r=this.r;this.mats=await makeMaterials(r);this.scene.add(new T.HemisphereLight(0xe1ecff,0xb29e89,1.54));this.sun=new T.DirectionalLight(0xfff0de,3.10);this.sun.castShadow=true;this.sun.shadow.mapSize.set(this.mobile?1024:2048,this.mobile?1024:2048);Object.assign(this.sun.shadow.camera,{near:.6,far:120,left:-23,right:23,top:23,bottom:-23});this.sun.shadow.bias=-.00019;this.sun.shadow.normalBias=.022;this.scene.add(this.sun,this.sun.target);
 this.sky=new T.Mesh(new T.SphereGeometry(1,24,12),new T.ShaderMaterial({side:T.BackSide,depthTest:false,depthWrite:false,uniforms:{harbor:{value:null},hasHarbor:{value:0},cityKind:{value:0}},vertexShader:vs,fragmentShader:fs}));this.sky.frustumCulled=false;this.sky.renderOrder=-1000;this.scene.add(this.sky);new T.TextureLoader().load('./assets/materials/harbor.jpg',t=>{t.colorSpace=T.SRGBColorSpace;this.sky.material.uniforms.harbor.value=t;this.sky.material.uniforms.hasHarbor.value=(this.course?.id||activeCourse.id)==='genova-righi-zecca'?1:0});
 this.raceVisual=new RaceVisual(this.scene);this.setCourse(activeCourse);this.bike=new Cockpit(this.mats);if(!r.isSoftware){try{this.envTarget=makeDaylight(r);this.scene.environment=this.envTarget.texture;this.scene.environmentIntensity=.48;this.bike.scene.environment=this.envTarget.texture;this.bike.scene.environmentIntensity=.68;}catch{}}this.setQuality(this.quality);this.resize();this.preload(0,2);this.artPrimed=true;this.loadArt();}
 loadArt(){const profile=this.quality==='high'?'full':this.quality==='light'||this.mobile?'compact':'full';if(this.loadedProfile===profile)return this.assetPromise;
 this.r.artTextureProfile=profile;this.loadedProfile=profile;const generation=(this.artGeneration||0)+1;this.artGeneration=generation;
 return this.assetPromise=upgradeMaterials(this.mats,this.r,(done,total)=>{if(generation===this.artGeneration)this.onAssetProgress?.(done,total)}).then(()=>{if(generation!==this.artGeneration)return false;this.bike.refresh();this.contentReady=true;return !this.mats.assetStatus?.errors?.length}).catch(()=>false);}

 setCourse(selected){
  if(!selected?.id)throw Error('A course is required');setActiveCourse(selected.id);
  if(this.course===activeCourse&&this.city)return this.course;
  for(const g of this.chunks.values())releaseGroup(g);this.chunks.clear();
  if(this.city)releaseGroup(this.city);
  this.living?.dispose();this.setRaceVisual(null);this.course=activeCourse;
  const id=activeCourse.id,geno=id==='genova-righi-zecca';
  if(!geno)ensureTourArt(this.mats,this.r.isSoftware);
  this.city=geno?farTown(this.mats):tourSkyline(activeCourse,this.mats);this.scene.add(this.city);
  this.sky.material.uniforms.cityKind.value=geno?0:id==='valparaiso'?1:id==='taxco'?2:3;
  this.sky.material.uniforms.hasHarbor.value=geno&&this.sky.material.uniforms.harbor.value?1:0;
  this.r.setCourseSky?.(id);this.scene.fog.color.set(geno?0xbecfd5:id==='taxco'?0xd5c6b5:id==='lisbon'?0xc4d1cd:0xc1cdd1);
  this.living=new LivingCity({scene:this.scene,course:activeCourse,compact:!!(this.mobile||this.quality==='light'||this.r.isSoftware)});
  this.cut();this.preload(0,2);return activeCourse
 }
 setRaceVisual(value){this.raceVisual?.set(value)}
 preload(s,n=2){const idx=Math.floor(s/CHUNK);for(let k=Math.max(-1,idx-1);k<=Math.min(Math.floor(courseLength/CHUNK),idx+n);k++)this.ensure(k)}
 ensure(k){if(this.chunks.has(k))return;let g=buildChunk(k,this.mats);g.userData.shelter=g.children.filter(o=>['stone','plaster','plaster_spalled','brick','farFacade','wood','roof','terraceStone'].includes(o.name));
 for(const o of g.children)if(!this.r.isSoftware&&(o.name==='foliage'||o.name==='crowd')){o.castShadow=true;o.receiveShadow=true;}
 this.chunks.set(k,g);this.scene.add(g)}
 setQuality(q){this.quality=['auto','high','light'].includes(q)?q:'auto';this.adapt=this.r.isSoftware?.66:1;this.dpr=0;if(this.artPrimed)this.loadArt();}
 resize(){const w=this.canvas.clientWidth||innerWidth,h=this.canvas.clientHeight||innerHeight,a=w/h,tier=this.quality,pr=Math.min(devicePixelRatio||1,tier==='light'?1:tier==='high'?1.75:this.mobile?1.35:1.55);let pixel=Math.min(pr,Math.sqrt((tier==='light'?680000:tier==='high'?2350000:this.mobile?1050000:1570000)/(w*h)))*this.adapt;
 if(w!==this.w||h!==this.h||Math.abs(pixel-this.dpr)>.035){if(this.r.isSoftware)this.r.cpuScale=this.photo?1.6:this.adapt;this.r.setPixelRatio(pixel);this.r.setSize(w,h,false);this.cam.aspect=a;this.cam.fov=a<.83?87:77;this.cam.updateProjectionMatrix();this.bike.resize(a);this.w=w;this.h=h;this.dpr=pixel}
 this.r.shadowMap.enabled=tier!=='light'&&(tier==='high'||!this.mobile||this.adapt>.87)}
 cut(){this.follow=null;this.helmet.reset();this.optics.cut();this.raySt=-1e5;this.lastS=null}
 shelter(p,st,idx){if(Math.abs(st.s-this.raySt)<2.1&&Math.abs(this.rayLat-(st.lateral||0))<.55)return this.uncovered;
  this.raySt=st.s;this.rayLat=st.lateral||0;this.fi.set(p.x,p.y-.40,p.z);this.ray.set(this.fi,this.sunDir);let hits=[];
  for(let i=idx-1;i<=idx+1&&!hits.length;i++){let g=this.chunks.get(i);if(g)this.ray.intersectObjects(g.userData.shelter||[],false,hits);}
  return this.uncovered=hits.length?.14:1;
 }
 draw(st,time,dt,mode='ride'){const menu=mode==='menu',m=this.motion;const s=st.s,q=qAt(s),idx=Math.floor(s/CHUNK);const ahead=this.quality==='light'||this.adapt<.79?3:4;
 if(!this.chunks.has(idx))this.preload(s,1);
 let budget=1;for(let k=Math.max(-1,idx-1);k<=Math.min(Math.floor(courseLength/CHUNK),idx+ahead);k++){if(!this.chunks.has(k)&&budget>0){this.ensure(k);budget--}}
 for(let [k,g] of this.chunks){g.visible=k>=idx-1&&k<=idx+ahead;if(Math.abs(k-idx)>8){releaseGroup(g);this.chunks.delete(k)}}this.resize();
 if((this.quality==='auto'||this.r.isSoftware)&&mode==='ride'&&dt>0&&dt<2){this.accT+=dt;this.n++;if(this.accT>(this.r.isSoftware?1.15:2.4)){let avg=this.accT/this.n;if(avg>(this.r.isSoftware?.051:.034)&&this.adapt>(this.r.isSoftware?.45:.66))this.adapt=Math.max(this.r.isSoftware?.43:.64,this.adapt-(this.r.isSoftware?.16:.12));else if(avg<.019&&this.adapt<1)this.adapt=Math.min(1,this.adapt+.045);this.accT=0;this.n=0}}
 let p=this.helmet.step(st,dt,mode,m,this.w/this.h,qAt,point),cam=this.cam;
 this.living?.update(st.s,time,{compact:!!(this.mobile||this.quality==='light'||this.r.isSoftware),reducedMotion:!this.motion});
 p=this.raceVisual?.apply(p,st,mode,qAt,point)||p;
 cam.position.set(p.x,p.y,p.z);cam.rotation.set(p.pitch,-p.yaw,p.roll,'YXZ');if(Math.abs(cam.fov-p.fov)>.035){cam.fov=p.fov;cam.updateProjectionMatrix();}
 this.sky.position.copy(cam.position);const fc=point(s+9,st.lateral||0,.28);this.focus.fromArray(fc);
 // Stabilize the shadow projection in sun space at the resolution of one
 // shadow texel. Metre-wide snaps in V1 visibly popped during the ride.
 const texel=46/this.sun.shadow.mapSize.x;let u=this.focus.dot(this.sunAxis),v=this.focus.dot(this.sunUp);
 this.focus.addScaledVector(this.sunAxis,Math.round(u/texel)*texel-u).addScaledVector(this.sunUp,Math.round(v/texel)*texel-v);
 this.sun.target.position.copy(this.focus);this.sun.position.copy(this.focus).addScaledVector(this.sunDir,57);
 const exposure=this.shelter(p,st,idx);this.shade=p.reset?exposure:this.shade+(exposure-this.shade)*(1-Math.exp(-Math.min(.12,dt||1/60)*9));
 const shaded=1-this.shade,tunnel=q.feature?.type==='tunnel'||q.zone==='carbonara'&&s>1900&&s<1937,targetExposure=tunnel?1.28:1.13+shaded*.22;
 this.exposure=p.reset?targetExposure:this.exposure+(targetExposure-this.exposure)*(1-Math.exp(-Math.min(.15,dt||1/60)*(targetExposure>this.exposure?2.4:5.2)));
 this.r.toneMappingExposure=this.exposure;p.light=this.shade;p.sunDir=this.sunDir;p.camQuaternion=cam.quaternion;
 this.optics.render(this.scene,cam,st,dt,mode,this.quality,m);if(mode!=='scout'&&mode!=='clean'&&mode!=='replay')this.bike.draw(this.r,st,time,this.quality,m,p);
 this.r.present?.();this.lastS=s;}

 stats(){return{width:this.r.domElement.width,height:this.r.domElement.height,ratio:this.dpr,drawCalls:this.r.info.render.calls,triangles:this.r.info.render.triangles,chunks:this.chunks.size,textures:this.r.info.memory.textures,scans:this.contentReady}}
}

