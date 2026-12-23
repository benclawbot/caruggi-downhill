// A single exposure from a moving, wide-angle camera. Pixel velocity is
// reconstructed from real scene depth and the two helmet poses. A spectator
// two metres away smears more than the skyline. No image, line or overlay is
// painted to imitate motion. The separately moving rider is rendered sharp.
import * as T from '../vendor/three.module.min.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const vertexShader=`varying vec2 st;void main(){st=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const fragmentShader=`precision highp float;varying vec2 st;
uniform sampler2D frame,zbuf;uniform vec2 size;uniform mat4 invProj,invVP,lastVP;
uniform float shutter,contact,lens,edgeLimit;
float zAt(vec2 u){return texture2D(zbuf,clamp(u,vec2(.001),vec2(.999))).x;}
vec3 viewAt(vec2 u,float d){vec4 v=invProj*vec4(u*2.-1.,d*2.-1.,1.);return v.xyz/v.w;}
vec2 sensor(vec2 uv){vec2 p=uv*2.-1.;float aspect=size.x/size.y,dotR=(p.x*p.x*aspect*aspect+p.y*p.y)/(aspect*aspect+1.);return (p*(1.-lens+lens*dotR)+1.)*.5;}
float nearOcclusion(vec2 uv,float z,vec3 P,vec3 n,vec2 offset){
 vec2 q=(floor(clamp(uv+offset,vec2(.001),vec2(.999))*size)+.5)/size;vec3 Q=viewAt(q,zAt(q)),d=Q-P;float l=length(d);
 return smoothstep(.12,.66,dot(n,d/(l+.0001)))*smoothstep(.014,.065,l)*(1.-smoothstep(.13,.8,l));
}
void main(){
 vec2 uv=sensor(st);vec3 base=texture2D(frame,uv).rgb;float d=zAt(uv);
 vec3 p=viewAt(uv,d);
 if(shutter>0.001&&d<.99997){
  vec4 world=invVP*vec4(uv*2.-1.,d*2.-1.,1.);vec4 prev=lastVP*world;
  if(prev.w>0.){vec2 uPrev=.5*(prev.xy/prev.w+1.),motion=(uPrev-uv)*size;
   float l=length(motion);vec2 vel=motion*(min(edgeLimit,l*shutter)/(l+.001))/size;
   if(dot(vel*size,vel*size)>.15){
    vec3 col=base*3.;float weight=3.;
    for(int i=0;i<5;i++){float t=(float(i)-2.)*.24;if(i==2)continue;vec2 sampleUV=clamp(uv+vel*t,vec2(.001),vec2(.999));float sz=viewAt(sampleUV,zAt(sampleUV)).z;
     float w=(1.-abs(t)*.54)*(1.-smoothstep(.15,.53,abs(sz-p.z)/max(.4,-p.z)));col+=texture2D(frame,sampleUV).rgb*w;weight+=w;}
    base=col/weight;
   }
  }
 }
 if(contact>.01&&d<.99998&&p.z> -20.){
  // Compute the plane normal at true depth-texel centres, not screen-space
  // derivatives across a distorted nearest-depth lookup (which causes rings).
  vec2 uv0=(floor(uv*size)+.5)/size,ex=vec2(1./size.x,0.),ey=vec2(0.,1./size.y);vec3 P0=viewAt(uv0,zAt(uv0));
  vec3 dx=viewAt(uv0+ex,zAt(uv0+ex))-P0,dy=viewAt(uv0+ey,zAt(uv0+ey))-P0;
  vec3 n=normalize(cross(dx,dy));if(dot(n,-P0)<0.)n=-n;
  float radius=clamp(0.26*size.y/(-p.z+.01),1.7,37.);
  vec2 o=radius/size;
  float a=nearOcclusion(uv0,d,P0,n,o*vec2(.92,.24))+nearOcclusion(uv0,d,P0,n,o*vec2(-.67,.62))+nearOcclusion(uv0,d,P0,n,o*vec2(-.45,-.91))+nearOcclusion(uv0,d,P0,n,o*vec2(.35,-.43));
  base*=1.-contact*.148*clamp(a,0.,2.55)*(1.-smoothstep(10.,20.,-p.z));
 }
 // Camera response: a modest chroma lift for medium pigments, without colouring
 // neutral mortar or clipping already-rich signal reds and vegetation. Illumination
 // and exposure do most of the work; this is not a global saturation filter.
 float yy=dot(base,vec3(.2126,.7152,.0722)),mx=max(max(base.r,base.g),base.b),mn=min(min(base.r,base.g),base.b);
 float chroma=(mx-mn)/max(.039,mx);
 float vibrance=.12*smoothstep(.025,.19,chroma)*(1.-smoothstep(.37,.83,chroma))*(1.-smoothstep(.87,2.3,yy));
 base=max(vec3(0.),mix(vec3(yy),base,1.+vibrance));
 gl_FragColor=vec4(max(base,vec3(0.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export class RideOptics{
 constructor(r){this.r=r;this.prev=new T.Matrix4();this.curr=new T.Matrix4();this.prior=false;this.lastShutter=0;
  if(r.isSoftware){this.cpu=true;return}if(!r.extensions.has('EXT_color_buffer_float'))return;
  const un={frame:{value:null},zbuf:{value:null},size:{value:new T.Vector2()},invVP:{value:new T.Matrix4()},invProj:{value:new T.Matrix4()},lastVP:{value:new T.Matrix4()},shutter:{value:0},contact:{value:0},lens:{value:.075},edgeLimit:{value:13}};
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));this.scene=new T.Scene();this.cam=new T.Camera();
  this.material=new T.ShaderMaterial({uniforms:un,vertexShader,fragmentShader,depthTest:false,depthWrite:false,blending:T.NoBlending});const tri=new T.Mesh(g,this.material);tri.frustumCulled=false;this.scene.add(tri);this.un=un;
 }
 cut(){this.prior=false;this.prevCPU=null;this.lastShutter=0}
 render(scene,cam,st,dt,mode,quality,motion){const r=this.r;cam.updateMatrixWorld(true);
  const speed=st.flowSpeed??st.speed??0,move=mode==='ride'&&!!motion&&!st.crashed,ok=this.prior&&dt>0&&dt<.11;
  // Time-domain exposure: about 1/132 s. Same scene blur at 30, 60 or 90 fps.
  this.lastShutter=move&&ok?smooth(2.8,13.5,speed)*clamp(.0076/dt,.07,.86):0;
  if(this.cpu){r.clear();r.render(scene,cam);this._sensorCPU(cam,quality,this.lastShutter);this.prior=true;return;}
  if(!this.un){r.clear();r.render(scene,cam);return;}
  const w=r.domElement.width,h=r.domElement.height;
  if(!this.target||this.target.width!==w||this.target.height!==h){this.target?.dispose();const depth=new T.DepthTexture(w,h,T.UnsignedIntType);this.target=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:true,stencilBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthTexture:depth});
   this.target.texture.colorSpace=T.LinearSRGBColorSpace;this.target.texture.generateMipmaps=false;this.lastShutter=0;this.prior=false}
  const u=this.un;this.curr.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  u.size.value.set(w,h);u.invVP.value.copy(this.curr).invert();u.invProj.value.copy(cam.projectionMatrixInverse);u.lastVP.value.copy(this.prior?this.prev:this.curr);
  u.frame.value=this.target.texture;u.zbuf.value=this.target.depthTexture;u.shutter.value=this.lastShutter;u.contact.value=(this.contactScale??1)*(quality==='light'?.28:.90);
  u.lens.value=mode==='clean'?0:.072;u.edgeLimit.value=clamp(.013*w,4,21);
  r.setRenderTarget(this.target);r.clear();r.render(scene,cam);r.setRenderTarget(null);r.clear();r.render(this.scene,this.cam);this.prev.copy(this.curr);this.prior=true;
 }
 _sensorCPU(cam,quality,shutter){const r=this.r,w=r.w,h=r.h;if(!r.out||w*h===0)return;const dep=r.depth;let c=this.cc;
  // Precompute the lens map; the capped CPU path only performs a second colour
  // sample on genuinely moving near-surface pixels. All source data is the
  // production depth-buffered scene, never a prerendered layer.
  if(!c||c.w!==w||c.h!==h){const n=w*h;this.cc=c={w,h,map:new Int32Array(n),tmp:new Uint32Array(n),dx:new Float32Array(w),dy:new Float32Array(h)};let asp=w/h;for(let x=0;x<w;x++)c.dx[x]=(x+.5)/w*2-1;for(let y=0;y<h;y++)c.dy[y]=1-(y+.5)/h*2;
   for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){let px=c.dx[x],py=c.dy[y],k=.939+.061*(px*px*asp*asp+py*py)/(asp*asp+1);c.map[i]=clamp(((1-py*k)*.5*h)|0,0,h-1)*w+clamp(((px*k+1)*.5*w)|0,0,w-1);}}
  const curr={x:cam.position.x,y:cam.position.y,z:cam.position.z,yaw:-cam.rotation.y,pitch:cam.rotation.x},prior=this.prevCPU;
  this.prevCPU=curr;let forward=0,lateral=0,raise=0,yawPx=0,pitPx=0;
  if(prior&&shutter){const a=curr.yaw,dx=curr.x-prior.x,dy=curr.y-prior.y,dz=curr.z-prior.z;
   forward=(dx*Math.sin(a)-dz*Math.cos(a))*Math.cos(curr.pitch)+dy*Math.sin(curr.pitch);lateral=dx*Math.cos(a)+dz*Math.sin(a);raise=dy*Math.cos(curr.pitch)-(dx*Math.sin(a)-dz*Math.cos(a))*Math.sin(curr.pitch);
   yawPx=Math.atan2(Math.sin(curr.yaw-prior.yaw),Math.cos(curr.yaw-prior.yaw));pitPx=curr.pitch-prior.pitch;}
  const fx=.5*w*cam.projectionMatrix.elements[0],fy=.5*h*cam.projectionMatrix.elements[5],out=r.out;c.tmp.set(out);const src=c.tmp;
  for(let y=0,i=0;y<h;y++){let py=c.dy[y];for(let x=0;x<w;x++,i++){let j=c.map[i],col=src[j],iz=dep[j];if(shutter>.001&&iz>.025){let vx=(lateral*iz*fx-c.dx[x]*forward*iz*w*.5+yawPx*fx)*shutter*.34,vy=(-raise*iz*fy+py*forward*iz*h*.5-pitPx*fy)*shutter*.34;let k=clamp((j/w|0)+Math.round(clamp(vy,-5,5)),0,h-1)*w+clamp((j%w)+Math.round(clamp(vx,-5,5)),0,w-1);
   if(k!==j&&Math.abs(dep[k]-iz)<.20*iz){let b=src[k];col=0xff000000|((((col&255)*3+(b&255))>>>2)&255)|(((((col>>>8&255)*3+(b>>>8&255))>>>2)&255)<<8)|(((((col>>>16&255)*3+(b>>>16&255))>>>2)&255)<<16);}}
   out[i]=col;}}
 }
}
