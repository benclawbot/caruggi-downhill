import * as T from '../vendor/three.module.min.js';
import {length as courseLength,sampleCourse,samples} from '../course.mjs';
import {Batch,rand,clamp,releaseGroup,add} from './mesh.js';
import {buildChunk,CHUNK,point,qAt} from './world.js';
import {makeMaterials,upgradeMaterials} from './materials.js';
import {Cockpit} from './cockpit.js';
import {RasterRenderer} from './raster.js';
import {makeDaylight} from './daylight.js';
const vs='varying vec3 dir; void main(){dir=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position=p.xyww;}';
const fs=`precision highp float; varying vec3 dir; uniform sampler2D harbor; uniform float hasHarbor;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}
void main(){vec3 d=normalize(dir);float y=d.y;float e=asin(clamp(y,-1.,1.)); float a=atan(d.x,-d.z);float ar=mod(a-.69+3.141593,6.283185)-3.141593;
vec3 low=vec3(.61,.67,.685), high=vec3(.254,.413,.567);vec3 c=mix(low,high,pow(clamp(y*1.75,0.,1.),.67));
vec2 cloud=d.xz/max(.07,y)*.73;float cl=.52*noise(cloud)+.29*noise(cloud*2.03)+.13*noise(cloud*4.14)+.06*noise(cloud*8.3);c=mix(c,vec3(.87,.86,.80),smoothstep(.61,.87,cl)*smoothstep(.015,.24,y)*.60);
float sun=max(0.,dot(d,normalize(vec3(-.61,.68,-.33))));c+=vec3(.25,.18,.09)*pow(sun,14.)+vec3(1.25,1.05,.7)*smoothstep(.9986,.9996,sun);
float ridge=.018+.042*noise(vec2(a*5.+22.,3.))+.013*noise(vec2(a*19.,7.));c=mix(vec3(.34,.427,.437),c,smoothstep(ridge-.002,ridge+.004,e));c=mix(vec3(.29,.36,.337),c,smoothstep(-.36,-.032,e));
vec2 uv=vec2(.5+ar/1.72,.495+e/.666);float edge=smoothstep(0.,.10,uv.x)*smoothstep(0.,.10,1.-uv.x)*smoothstep(.0,.07,uv.y)*smoothstep(0.,.19,1.-uv.y);
vec3 photo=texture2D(harbor,clamp(uv,0.,1.)).rgb;c=mix(c,photo,hasHarbor*edge);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
function farTown(mats){let r=rand(19847),bins=new Map(),points=samples.filter((_,i)=>i%20===0).map(q=>[q.x,q.y,q.z]);let x0=Math.min(...points.map(p=>p[0]))-170,x1=Math.max(...points.map(p=>p[0]))+170,z0=Math.min(...points.map(p=>p[2]))-170,z1=Math.max(...points.map(p=>p[2]))+170;const nearest=(x,z)=>{let ds=Infinity,q=null;for(let p of points){let d=(x-p[0])**2+(z-p[2])**2;if(d<ds){ds=d;q=p}}return [Math.sqrt(ds),q[1]-.038*(x-q[0])+.096*(z-q[2])]};
 let pal=[0xceaa91,0xdab381,0xdfbd9e,0xbda68b,0xc8a895,0xd7c5ac,0xe2c4a0];for(let x=x0;x<x1;x+=23){for(let z=z0;z<z1;z+=22){let cx=x+r()*9,cz=z+r()*10,[d,h]=nearest(cx,cz);if(d<22||d>170)continue;const bin=(Math.floor(cx/110))+','+Math.floor(cz/110);let b=bins.get(bin);if(!b)bins.set(bin,b=new Batch());let sx=4+r()*5,sz=3.9+r()*5.3,yt=clamp(r()*13+5,5,17.5),rot=(r()-.5)*.80,co=Math.cos(rot),si=Math.sin(rot);const p=(xx,zz,yy)=>[cx+co*xx-si*zz,h+yy-5,cz+si*xx+co*zz];if(r()>.19){let col=pal[Math.floor(r()*pal.length)],rr=[co*sx,0,si*sx],ff=[-si*sz,0,co*sz],baseTop=yt-1,hip=Math.min(sx*.42,sz*.55),rise=1.05+r()*1.55,red=r()>.55?0xcb997b:0xbd917b;
 b.box('farFacade',[cx,h+yt/2-11,cz],rr,[0,yt/2+5,0],ff,col);b.box('stone',[cx,h+baseTop-5-.19,cz],rr.map(t=>t*1.024),[0,.115,0],ff.map(t=>t*1.028),0xc6b69a);for(let dir of [-1,1]){b.quad('roof',p(-sx,dir*sz,baseTop),p(sx,dir*sz,baseTop),p(sx-hip,0,baseTop+rise),p(-sx+hip,0,baseTop+rise),red,[0,0,sx*2,0,sx*2-hip,sz,hip,sz]);let a=p(dir*sx,-sz,baseTop),c=p(dir*sx,sz,baseTop),z=p(dir*(sx-hip),0,baseTop+rise);b.quad('roof',a,c,z,z,red,[0,0,sz*2,0,sz,hip,sz,hip]);}
 if(r()>.45)b.box('brick',p((r()-.5)*sx,.1,baseTop+rise+.30),[.38,0,0],[0,.45,0],[0,0,.28],0xb68b71);if(yt>13&&r()>.5){let aa=p((r()-.5)*sx,.1,baseTop+rise),bb=[aa[0],aa[1]+1.24,aa[2]];b.cyl('metal',aa,bb,.022,.018,0x777567,4);}
 }
 const cell=25;if(d>38)b.quad('far',p(-cell,-cell,-4),p(cell,-cell,-4),p(cell,cell,-3),p(-cell,cell,-3),r()>.5?0x858976:0x969980);
 }}let group=new T.Group();for(const b of bins.values())group.add(b.mesh(mats));group.traverse(o=>{o.castShadow=o.receiveShadow=false});return group}
export class WorldRenderer {
 static async create(canvas){const o=new WorldRenderer(canvas);await o.init();return o}
 constructor(canvas){this.canvas=canvas;try{this.r=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});}catch{this.r=new RasterRenderer(canvas);}this.r.setClearColor(0xabc4c8);this.r.autoClear=false;this.r.outputColorSpace=T.SRGBColorSpace;this.r.toneMapping=T.ACESFilmicToneMapping;this.r.toneMappingExposure=1.03;this.r.shadowMap.type=T.PCFSoftShadowMap;this.scene=new T.Scene();this.cam=new T.PerspectiveCamera(79,1,.055,340);this.cam.rotation.order='YXZ';this.scene.fog=new T.FogExp2(0xc0ccc7,.0085);this.chunks=new Map();this.quality='auto';this.motion=1;this.accT=0;this.n=0;this.adapt=1;this.follow=null;this.dpr=0;this.mobile=matchMedia('(pointer:coarse)').matches;this._flatDark=new T.Color(0x616b60);this.contentReady=false}
 async init(){let r=this.r;this.mats=await makeMaterials(r);this.scene.add(new T.HemisphereLight(0xd9e6e8,0xb5a186,1.6));this.sun=new T.DirectionalLight(0xffe1b5,2.62);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024);Object.assign(this.sun.shadow.camera,{near:.6,far:120,left:-20,right:20,top:20,bottom:-20});this.sun.shadow.bias=-.00029;this.sun.shadow.normalBias=.028;this.scene.add(this.sun,this.sun.target);
 this.sky=new T.Mesh(new T.SphereGeometry(1,24,12),new T.ShaderMaterial({side:T.BackSide,depthTest:false,depthWrite:false,uniforms:{harbor:{value:null},hasHarbor:{value:0}},vertexShader:vs,fragmentShader:fs}));this.sky.frustumCulled=false;this.sky.renderOrder=-1000;this.scene.add(this.sky);new T.TextureLoader().load('./assets/materials/harbor.jpg',t=>{t.colorSpace=T.SRGBColorSpace;this.sky.material.uniforms.harbor.value=t;this.sky.material.uniforms.hasHarbor.value=1});
 this.city=farTown(this.mats);this.scene.add(this.city);this.bike=new Cockpit(this.mats);if(!r.isSoftware){try{this.envTarget=makeDaylight(r);this.scene.environment=this.envTarget.texture;this.scene.environmentIntensity=.42;this.bike.scene.environment=this.envTarget.texture;this.bike.scene.environmentIntensity=.90;}catch{}}this.setQuality('auto');this.resize();this.preload(0,2);
 this.assetPromise=upgradeMaterials(this.mats,r,(done,total)=>this.onAssetProgress?.(done,total)).then(()=>{this.bike.refresh();this.contentReady=true;return true}).catch(()=>false);}
 preload(s,n=2){const idx=Math.floor(s/CHUNK);for(let k=Math.max(-1,idx-1);k<=Math.min(Math.floor(courseLength/CHUNK),idx+n);k++)this.ensure(k)}
 ensure(k){if(this.chunks.has(k))return;let g=buildChunk(k,this.mats);this.chunks.set(k,g);this.scene.add(g)}
 setQuality(q){this.quality=['auto','high','light'].includes(q)?q:'auto';this.adapt=this.r.isSoftware?.66:1;this.dpr=0;}
 resize(){const w=this.canvas.clientWidth||innerWidth,h=this.canvas.clientHeight||innerHeight,a=w/h,tier=this.quality,pr=Math.min(devicePixelRatio||1,tier==='light'?1:tier==='high'?1.75:this.mobile?1.35:1.55);let pixel=Math.min(pr,Math.sqrt((tier==='light'?680000:tier==='high'?2350000:this.mobile?1050000:1570000)/(w*h)))*this.adapt;
 if(w!==this.w||h!==this.h||Math.abs(pixel-this.dpr)>.035){if(this.r.isSoftware)this.r.cpuScale=this.photo?1.6:this.adapt;this.r.setPixelRatio(pixel);this.r.setSize(w,h,false);this.cam.aspect=a;this.cam.fov=a<.83?87:77;this.cam.updateProjectionMatrix();this.bike.resize(a);this.w=w;this.h=h;this.dpr=pixel}
 this.r.shadowMap.enabled=tier!=='light'&&(tier==='high'||!this.mobile||this.adapt>.87)}
 cut(){this.follow=null}
 draw(st,time,dt,mode='ride'){const menu=mode==='menu',m=this.motion;const s=st.s,q=qAt(s),idx=Math.floor(s/CHUNK);const ahead=this.quality==='light'||this.adapt<.79?3:4;
 if(!this.chunks.has(idx))this.preload(s,1);
 let budget=1;for(let k=Math.max(-1,idx-1);k<=Math.min(Math.floor(courseLength/CHUNK),idx+ahead);k++){if(!this.chunks.has(k)&&budget>0){this.ensure(k);budget--}}
 for(let [k,g] of this.chunks){g.visible=k>=idx-1&&k<=idx+ahead;if(Math.abs(k-idx)>8){releaseGroup(g);this.chunks.delete(k)}}this.resize();
 if((this.quality==='auto'||this.r.isSoftware)&&mode==='ride'&&dt>0&&dt<2){this.accT+=dt;this.n++;if(this.accT>(this.r.isSoftware?1.15:2.4)){let avg=this.accT/this.n;if(avg>(this.r.isSoftware?.051:.034)&&this.adapt>(this.r.isSoftware?.45:.66))this.adapt=Math.max(this.r.isSoftware?.43:.64,this.adapt-(this.r.isSoftware?.16:.12));else if(avg<.019&&this.adapt<1)this.adapt=Math.min(1,this.adapt+.045);this.accT=0;this.n=0}}
 let speed=st.speed||0,lat=st.lateral||0,crash=st.crashed?1:0,p=point(s,lat,0),viewGrade=clamp((qAt(s+4.5).y-qAt(s-1.5).y)/6,-.44,.25);
 let yaw=q.heading+(st.headingError||0),pitch=Math.atan(viewGrade)*.77-.137+(st.pitch||0)*.18-(q.surface==='stairs'||q.material==='creuza'?.039:0),roll=clamp(-(st.lean||0)*.43-(q.bank||0)*.69,-.54,.54)*m;
 // A rider on the angled deck looks over the lip at the lower landing, rather
 // than following a rising pitch tangent into the sky. The target is the actual
 // traversable ground and only slightly biases gaze, never steering the bike.
 const stunt=q.feature;if(!menu&&stunt?.type==='sharkfin'&&Number.isFinite(stunt.gapTo)){
  const smooth=(t)=>{t=clamp(t,0,1);return t*t*(3-2*t)},anticipate=smooth((s-stunt.from-1)/Math.max(4,stunt.lip-stunt.from-4)),leave=1-smooth((s-stunt.lip+1)/Math.max(5,stunt.gapTo-stunt.lip+4)),blend=anticipate*leave;
  if(blend>0){let goal=stunt.gapTo+3.0,physical=qAt(goal),l=stunt.side*physical.width*.18,target=point(goal,l,.12),dist=Math.max(1,Math.hypot(target[0]-p[0],target[2]-p[2]));let look=Math.atan2(target[1]-(st.y??q.y)-1.51,dist),lookYaw=Math.atan2(target[0]-p[0],-(target[2]-p[2])),angle=Math.atan2(Math.sin(lookYaw-yaw),Math.cos(lookYaw-yaw));pitch+=clamp(look-pitch,-.48,.03)*blend*.78*m;yaw+=clamp(angle,-.23,.23)*blend*.55*m;roll+=clamp(-(q.bank||0)*.17,-.10,.10)*blend*m;}
 }
 if(!menu&&stunt?.id==='station-chute')pitch-=.041*m;
 let body=clamp(st.suspension||0,-.12,.12)*.34+(st.stairPulse||0)*.012,eye=1.51,dy=(st.y??q.y)+eye+body*m-.51*crash;
 if(menu){yaw=q.heading+.12+.033*Math.sin(time*.135);pitch=Math.atan(viewGrade)*.58-.055+.010*Math.sin(time*.12);roll=0;dy=q.y+1.58}
 let bump=Math.min(.015,(st.shake||0)*.017)*m;if(crash){roll=.58*m;pitch-=.21}let target={x:p[0]+Math.cos(yaw)*Math.sin(time*31)*bump,y:dy+Math.sin(time*24)*bump,z:p[2],yaw,pitch,roll};
 if(!this.follow||Math.abs(s-(this.lastS??s))>18)this.follow={...target};let z=this.follow,gain=1-Math.exp(-Math.max(.008,dt||1/60)*16),ang=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));z.x=target.x;z.z=target.z;z.y+=(target.y-z.y)*Math.min(.97,gain*1.6);z.yaw+=ang(z.yaw,yaw)*Math.min(.96,gain*1.4);z.pitch+=(pitch-z.pitch)*gain;z.roll+=(roll-z.roll)*gain;this.lastS=s;
 let cam=this.cam;cam.position.set(z.x,z.y,z.z);cam.rotation.set(z.pitch,-z.yaw,z.roll,'YXZ');this.sky.position.copy(cam.position);let focus=point(s+10,lat,.1);this.sun.target.position.set(Math.round(focus[0]),Math.round(focus[1]),Math.round(focus[2]));this.sun.position.copy(this.sun.target.position).add(new T.Vector3(-26,42,-20));
 this.r.clear();this.r.render(this.scene,cam);if(mode!=='scout'&&mode!=='clean')this.bike.draw(this.r,st,time,this.quality,m);this.r.present?.();}
 stats(){return{width:this.r.domElement.width,height:this.r.domElement.height,ratio:this.dpr,drawCalls:this.r.info.render.calls,triangles:this.r.info.render.triangles,chunks:this.chunks.size,textures:this.r.info.memory.textures,scans:this.contentReady}}
}

