import * as T from '../vendor/three.module.min.js';
import {clamp} from './mesh.js';
import {BRAKE_KEYS,brakeHandPose,brakeTravel} from './brake-hand.js';
const PI=Math.PI,TAU=2*PI,vec=a=>new T.Vector3(...a),up=new T.Vector3(0,1,0),X=new T.Vector3(1,0,0);
const lerp=(a,b,t)=>a+(b-a)*t;const valAccel=a=>Number.isFinite(a)?clamp(a,-10,10):0;
const curve=pts=>new T.CatmullRomCurve3(pts.map(p=>vec(p.slice(0,3))),false,'centripetal',.5);
function geom(pos,uv,idx){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;}
function scaleUV(g,w,h){const u=g.getAttribute('uv');for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*w,u.getY(i)*h);return g;}
// Tapered continuous cross-sections, not a chain of visible spheres. Natural
// finger and brake-hose silhouettes survive both software and PBR rendering.
function swept(points,n=14,rad=10){
 const c=curve(points),pos=[],uv=[],idx=[];let travel=0,previous=null;
 for(let i=0;i<=n;i++){const t=i/n,a=c.getPoint(t),f=c.getTangent(t).normalize(),j=Math.min(points.length-2,Math.floor(t*(points.length-1))),u=t*(points.length-1)-j;
  const rw=lerp(points[j][3],points[j+1][3],u),rh=lerp(points[j][4]??points[j][3],points[j+1][4]??points[j+1][3],u);
  let axis=Math.abs(f.x)<.88?X:up;let px=axis.clone().addScaledVector(f,-axis.dot(f)).normalize(),py=f.clone().cross(px).normalize();
  if(previous)travel+=a.distanceTo(previous);previous=a;
  for(let h=0;h<=rad;h++){let ang=h/rad*TAU,v=a.clone().addScaledVector(px,Math.cos(ang)*rw).addScaledVector(py,Math.sin(ang)*rh);pos.push(v.x,v.y,v.z);uv.push(h/rad*TAU*(rw+rh)*.5,travel);if(i<n&&h<rad){let a0=i*(rad+1)+h,k=a0+rad+1;idx.push(a0,a0+1,k+1,a0,k+1,k);}}
 }return geom(pos,uv,idx);
}
function handLoft(rows,side,n=20){
 let p=[],u=[],ix=[],travel=0;for(let i=0;i<rows.length;i++){const [x,y,z,w,h,roll=0]=rows[i];
  if(i)travel+=Math.hypot(x-rows[i-1][0],y-rows[i-1][1],z-rows[i-1][2]);
  for(let j=0;j<=n;j++){const a=j*TAU/n,c=Math.cos(a),s=Math.sin(a),lx=Math.sign(c)*Math.abs(c)**.88*w,ly=Math.sign(s)*Math.abs(s)**.8*h;
   p.push(side*(x+lx*Math.cos(roll)-ly*Math.sin(roll)),y+lx*Math.sin(roll)+ly*Math.cos(roll),z);u.push(j/n*TAU*(w+h)*.5,travel);
   if(i<rows.length-1&&j<n){let a0=i*(n+1)+j,k=a0+n+1; if(side===1)ix.push(a0,k,k+1,a0,k+1,a0+1);else ix.push(a0,k+1,k,a0,a0+1,k+1);}
  }
 }return geom(p,u,ix);
}
function treadTyre(){
 const prof=[[-.015,.315],[-.028,.323],[-.035,.343],[-.038,.356],[-.035,.368],[-.023,.375],[0,.378],[.023,.375],[.035,.368],[.038,.356],[.035,.343],[.028,.323],[.015,.315]];
 let p=[],u=[],ix=[],n=72;
 for(let j=0;j<prof.length;j++){const [x,r]=prof[j];for(let i=0;i<=n;i++){const a=i*TAU/n;p.push(x,Math.cos(a)*r,Math.sin(a)*r);u.push(a*r,j*.0055);if(j<prof.length-1&&i<n){let a0=j*(n+1)+i,b=a0+n+1;ix.push(a0,a0+1,b+1,a0,b+1,b);}}}
 return geom(p,u,ix);
}
function knobs(){
 let p=[],u=[],ix=[];for(let row=0;row<42;row++)for(let j=0;j<4;j++){const side=j%2?1:-1,shoulder=j>=2,phase=row*TAU/42+(shoulder?.038:0)+(row%2?side*.012:0);
  const center=shoulder?.029:.0101,r=shoulder?.371:.3775,w=shoulder?.0088:.0098,l=shoulder?.012:.014,angle=side*(shoulder?-.55:(row%2?.22:-.29)),height=shoulder?.0092:.0076;
  const corners=[[-1,-.56],[-.52,-1],[.88,-1],[1,.47],[.48,1],[-.9,.91]],start=p.length/3;
  for(let layer=0;layer<3;layer++)for(let i=0;i<6;i++){const [cx,cz]=corners[i],a=cx*w*(layer===2?.72:1),b=cz*l*(layer===2?.76:1),xx=side*center+a*Math.cos(angle)-b*Math.sin(angle),tang=a*Math.sin(angle)+b*Math.cos(angle),rr=r+[0,height*.70,height][layer]-(shoulder?(Math.abs(xx)-center)*.43:0);p.push(xx,rr*Math.cos(phase)-tang*Math.sin(phase),rr*Math.sin(phase)+tang*Math.cos(phase));u.push((xx+.045),phase*.37+tang);}
  for(let k=0;k<12;k++){let a=start+k,b=start+Math.floor(k/6)*6+(k+1)%6;ix.push(a,b,b+6,a,b+6,a+6);}
  for(let i=1;i<5;i++)ix.push(start+12,start+12+i+1,start+12+i);
 }return geom(p,u,ix);
}
export class Cockpit{
 constructor(bank){this.m=bank;this.scene=new T.Scene();this.scene.name='cpu-cockpit';this.eye=new T.PerspectiveCamera(65,1,.025,8);
 this.body=new T.Group();this.scene.add(this.body);this.steer=new T.Group();this.steer.position.set(0,-.293,-.670);this.body.add(this.steer);this.steer.rotation.x=.19;const g=this.steer;this.sleeves=new T.Group();g.add(this.sleeves);this._neutralSteer=g.matrix.clone();
 this.parts=[];const material=(key,rough,metal,normal=.55)=>{const m=new T.MeshStandardMaterial({color:0xffffff,roughness:rough,metalness:metal,vertexColors:true,envMapIntensity:.5});m.normalScale.set(normal,normal);this.parts.push({mat:m,key});return m};
 const cloth=material('glove',.88,.005,.73),alloy=material('metal',.34,.32,.19),paint=material('paint',.43,.19,.43),
       rubber=material('rubber',.83,.01,.63),machine=material(null,.31,.36),plastic=material(null,.57,.045),finish=material('glove',.65,.015,.35);
 const add=(parent,geo,ma,color,at=[0,0,0])=>{const o=new T.Mesh(geo,ma);o.position.fromArray(at);o.userData.tint=color;parent.add(o);return o;};
 const moving=(parent,build,ma,col,side,id)=>{const keys=[];let original;for(let i=0;i<=BRAKE_KEYS;i++){const geo=build(brakeHandPose(i/BRAKE_KEYS));keys.push({p:geo.attributes.position.array,n:geo.attributes.normal.array});if(i===0)original=geo;else geo.dispose();}const o=add(parent,original,ma,col);o.userData.brake={keys,id,side};return o;};
 const cylinder=(p,a,b,r1,r2,ma,col,k=14)=>{const A=vec(a),B=vec(b),v=B.clone().sub(A),l=v.length(),o=add(p,scaleUV(new T.CylinderGeometry(r2,r1,l,k),TAU*(r1+r2)*.5,l),ma,col,A.clone().lerp(B,.5).toArray());o.quaternion.setFromUnitVectors(up,v.normalize());return o};
 const pipe=(parent,pts,r,ma,col,n=15,rad=7)=>add(parent,swept(pts.map(q=>[...q,r]),n,rad),ma,col);
 const cable=(p,pts,ma,col,n=15,r=7)=>add(p,swept(pts,n,r),ma,col);
 const ell=(p,pos,sc,ma,col,rot=[0,0,0],n=16)=>{let o=add(p,scaleUV(new T.SphereGeometry(1,n,8),TAU*sc[0],PI*sc[2]),ma,col,pos);o.scale.fromArray(sc);o.rotation.set(...rot);return o;};
 const ring=(p,rad,w,ma,col,n=56)=>{let o=add(p,scaleUV(new T.TorusGeometry(rad,w,w>.01?5:4,n),TAU*rad,TAU*w),ma,col);o.rotation.y=PI/2;return o;};
 this.forks=new T.Group();g.add(this.forks);this.wheel=new T.Group();this.forks.add(this.wheel);this.wheel.position.set(0,-.570,-.540);
 const wheel=this.wheel;add(wheel,treadTyre(),rubber,0x313632);add(wheel,knobs(),rubber,0x4c514b);
 for(let side of [-1,1]){
  const bead=ring(wheel,.329,.005,plastic,0x4d504a,64);bead.position.x=side*.029;
  const rim=ring(wheel,.307,.014,alloy,0x616a65,60);rim.position.x=side*.010;
  const edge=ring(wheel,.319,.0022,machine,0xb9c2b9);edge.position.x=side*.018;
  for(let i=0;i<14;i++){const a=(i+(side>0?.5:0))*TAU/14,b=a+(i%2?.43:-.43);
   cylinder(wheel,[side*.039,Math.cos(b)*.026,Math.sin(b)*.026],[side*.012,Math.cos(a)*.305,Math.sin(a)*.305],.0018,.0015,alloy,i%4?0x909d98:0xb1b7aa,5);}
 }
 cylinder(wheel,[-.056,0,0],[.056,0,0],.0215,.0215,alloy,0x5c6765);
 const rotor=ring(wheel,.09,.006,alloy,0xb4b3a8,36);rotor.position.x=-.053;for(let k=0;k<6;k++){let a=k*TAU/6;cylinder(wheel,[-.053,.02*Math.cos(a),.02*Math.sin(a)],[-.053,.089*Math.cos(a+.31),.089*Math.sin(a+.31)],.004,.004,alloy,0xabaea2,6);}
 const fork=this.forks;
 for(let s of [-1,1]){
  // High-crown fork with real axle/crown spacing and overlapping sliding tube.
  cylinder(fork,[s*.070,-.568,-.54],[s*.073,-.309,-.394],.029,.035,paint,0x337982,16);
  cylinder(fork,[s*.073,-.328,-.403],[s*.073,-.307,-.390],.0358,.0354,plastic,0x34413f,16);
  cylinder(g,[s*.073,-.39,-.432],[s*.073,-.089,-.267],.0223,.0228,machine,0xe1bc7a,18);
  cylinder(g,[s*.073,-.136,-.289],[s*.073,-.100,-.273],.030,.030,alloy,0x53605c);
  cylinder(g,[s*.073,-.114,-.281],[s*.073,-.084,-.262],.0308,.030,alloy,0x565f5a);
  cylinder(g,[s*.073,-.087,-.265],[s*.073,-.080,-.259],.021,.022,alloy,s<0?0xb35d43:0x5b908a,14);
  ell(fork,[s*.070,-.56,-.543],[.031,.031,.030],alloy,0x637471);
 }
 cable(fork,[[-.07,-.40,-.45,.018],[-.065,-.32,-.480,.020],[0,-.279,-.50,.027],[.065,-.32,-.480,.020],[.07,-.40,-.45,.018]],paint,0x397985,20);
 cable(g,[[-.091,-.12,-.279,.017],[-.073,-.102,-.265,.025],[0,-.094,-.220,.028],[.073,-.102,-.265,.025],[.091,-.12,-.279,.017]],alloy,0x4c5551);
 cylinder(g,[0,-.185,-.204],[0,-.063,-.157],.042,.037,paint,0x3e777b,18);
 cylinder(g,[0,-.097,-.170],[0,-.048,-.147],.039,.038,alloy,0x737d79,17);
 cable(g,[[0,-.066,-.167,.033,.038],[0,-.054,-.133,.033,.030],[0,-.045,-.087,.036,.024],[0,-.037,-.067,.035,.023]],alloy,0x59625c,12,12);
 // Taper from the 35 mm central clamp to the 22 mm textured grips.
 const bar=[[-.469,.028,.058,.0115],[-.293,.021,.014,.0128],[-.163,-.002,-.023,.0150],[-.081,-.038,-.060,.0170],[0,-.043,-.073,.0181],[.081,-.038,-.060,.0170],[.163,-.002,-.023,.0150],[.293,.021,.014,.0128],[.469,.028,.058,.0115]];cable(g,bar,alloy,0x4b5954,44,13);
 const clampFace=ell(g,[0,-.041,-.054],[.047,.026,.026],alloy,0x68726c,[.15,0,0],18);
 for(let s of [-1,1])for(let h of [-1,1]){
  const x=s*.030,y=-.043+h*.014; cylinder(g,[x,y,-.039],[x,y,-.033],.0059,.0060,machine,0xc3c3b4,8);
  cylinder(g,[x,y,-.033],[x,y,-.0315],.0028,.0028,plastic,0x414a47,6);
 }
 for(let s of [-1,1]){
  cylinder(g,[s*.303,.022,.017],[s*.474,.029,.059],.020,.021,rubber,0x343a37,15);
  for(let i=0;i<11;i++){let t=i/11;cylinder(g,[s*(.310+.154*t),.022+.007*t,.020+.037*t],[s*(.312+.154*t),.022+.007*t,.0204+.037*t],.0209,.0209,rubber,0x535952,12);}
  cylinder(g,[s*.291,.021,.015],[s*.302,.0217,.018],.023,.021,alloy,0xa4a596,14);
  cylinder(g,[s*.468,.0278,.058],[s*.479,.029,.060],.024,.0215,alloy,0x83877f,14);
  ell(g,[s*.276,.000,-.021],[.032,.021,.038],alloy,0x6e7468,[.22,s*.26,0]);
  // Pivot bolt remains still; blade and fingertip move in lockstep without
  // transforming the grip, the housing, the hydraulic line, or the wrist.
  cylinder(g,[s*.274,-.014,-.039],[s*.274,.006,-.039],.0076,.0077,machine,0x9da9a5,12);
  cylinder(g,[s*.274,.006,-.039],[s*.274,.0068,-.039],.0030,.0030,plastic,0x48514d,6);
  moving(g,p=>swept(p.lever.map(([x,y,z,r])=>[s*x,y,z,r]),20,8),alloy,0xbec2b6,s,'blade');
 }
 // One long hose descends the left fork; the shorter shifter housing dives
 // toward the frame. Their silhouettes are intentionally not mirrored hoops.
 pipe(g,[[-.274,-.009,-.042],[-.253,-.041,-.127],[-.209,-.078,-.236],[-.130,-.133,-.306],[-.102,-.218,-.332],[-.087,-.36,-.421]],.0035,plastic,0x3a403b,24);
 pipe(g,[[.269,-.006,-.050],[.230,-.026,-.126],[.160,-.068,-.192],[.066,-.105,-.201],[-.008,-.153,-.180]],.0037,plastic,0x373c37,19);
 pipe(g,[[.263,-.014,-.038],[.225,-.047,-.095],[.146,-.092,-.145],[.050,-.134,-.154],[.016,-.196,-.174]],.0025,plastic,0x545852,15);
 for(let s of [-1,1]){
  const A=s<0?{shell:0xd84d40,kn:0xea7160,panel:0x943737,palm:0x66383b,trim:0xe8a594}:{shell:0xe8b929,kn:0xe9c63a,panel:0x967527,palm:0x645c3d,trim:0xe6ce89};
  let sleeve=true;const inset=z=>.051*clamp((z-.134)/.083,0,1);
  const pos=rows=>rows.map(([x,y,z,...p])=>[s*(x-inset(z)),y,z,...p]),
        H=(rows,m,col)=>add(sleeve?this.sleeves:g,handLoft(rows.map(([x,y,z,...r])=>[x-inset(z),y,z,...r]),s,18),m,col),
        C=(rows,m,col,n=14,rad=9)=>cable(g,pos(rows),m,col,n,rad),
        line=(rows,r,m,col,n=12)=>pipe(g,pos(rows),r,m,col,n,5);
  // A non-circular, slightly twisted forearm in a cuff, not a truncated cone.
  H([[.81,-.31,.440,.081,.085,-.30],[.72,-.259,.379,.082,.079,-.27],[.65,-.209,.316,.077,.071,-.23],[.596,-.171,.269,.068,.061,-.21],[.546,-.129,.224,.061,.050,-.18],[.508,-.093,.185,.057,.043,-.14],[.484,-.069,.164,.051,.041,-.10]],cloth,0x3d81b5);
  H([[.558,-.14,.235,.060,.050,-.2],[.54,-.124,.218,.066,.053,-.21],[.527,-.113,.203,.058,.044,-.16],[.51,-.098,.188,.055,.043,-.16],[.490,-.079,.171,.052,.041,-.12]],cloth,0x5693b5);
  H([[.502,-.095,.190,.057,.046,-.13],[.494,-.085,.181,.058,.046,-.13],[.481,-.073,.162,.055,.043,-.1],[.472,-.065,.155,.054,.040,-.09]],cloth,0x30597d);
  sleeve=false;
  // Anatomically tapered dorsal surface: narrow wrist, broad metacarpals,
  // four knuckles. The thumb emerges from an offset then hooks under the grip.
  H([[.485,-.077,.174,.048,.039,-.15],[.467,-.052,.150,.053,.038,-.13],[.441,-.025,.129,.061,.038,-.1],[.415,-.001,.106,.062,.037,-.06],[.400,.017,.089,.058,.035,-.04],[.398,.027,.071,.055,.025,.01],[.396,.029,.054,.047,.014,.02]],cloth,A.shell);
  C([[.373,-.003,.122,.028,.023],[.356,-.004,.103,.027,.022],[.340,-.005,.082,.022,.019],[.329,-.004,.061,.018,.016],[.327,.002,.045,.016,.014],[.332,.007,.026,.013,.012],[.341,.012,.018,.006,.007]],cloth,A.palm,18,11);
  C([[.365,.009,.118,.017,.010],[.349,.006,.100,.018,.009],[.338,.000,.083,.013,.009],[.331,-.001,.065,.004,.005]],cloth,A.panel,12,10);
  // Index covers the one-finger brake blade; others physically curl over the
  // bar at staggered lengths. Each has a separate knuckle and palm-side tip.
  const digits=[[.352,.0168,.067,.0060,-.051],[.377,.0175,.071,.016,.024],[.402,.0172,.073,.028,.036],[.425,.0155,.075,.035,.049]];
  for(let j=0;j<4;j++){const [x,w,z0,zm,tip]=digits[j],isIndex=j===0,y=.044-(j===3?.004:0);
   const spine=isIndex?brakeHandPose(0).spine:
    [[x+.005,y-.004,z0+.012,w*.88,w*.67],[x+.001,y+.011,z0-.003,w,w*.91],[x-.0005,y+.013,zm+.012,w*.93,w*.79],[x-.002,y+.004,zm-.001,w*.90,w*.77],[x-.001,.024,tip-.014,w*.80,w*.73],[x+.002,.008,tip-.011,w*.67,w*.60],[x+.005,-.002,tip+.003,w*.34,w*.36]];
   if(isIndex){const f=moving(g,p=>swept(pos(p.spine),24,10),cloth,A.shell,s,'index');f.userData.fingerPaint={pad:A.palm,knuckle:A.kn};}
   else {const finger=C(spine,cloth,A.shell,17,10);finger.userData.holdDigit={side:s,digit:j};}
   // Flush flexible knuckle patch, separated by recessed dark seams rather than white end caps.
   const kn=spine[1];C([[x+.004,kn[1]+.008,kn[2]+.010,w*.49,.003],[x+.002,kn[1]+.014,kn[2]+.002,w*.76,.0047],[x,kn[1]+.013,kn[2]-.010,w*.69,.004],[x-.002,kn[1]+.009,kn[2]-.016,w*.39,.002]],finish,A.kn,9,8);
   if(!isIndex){const tail=spine.slice(-3).map(v=>[v[0],v[1]-.002,v[2]-.001,v[3]*1.009,v[4]*1.016]);C(tail,cloth,A.palm,7,8);}
   line([[x-w*.72,y+.016,z0-.004],[x-w*.75,y+.012,z0+.010],[x-w*.71,y+.004,z0+.018]],.00135,cloth,A.panel,7);
  }
  // Back-of-hand flank and restrained original two-chevron stitch details.
  line([[.476,-.038,.145],[.455,-.008,.124],[.438,.011,.106],[.424,.036,.088]],.00165,cloth,A.panel);
  line([[.398,.016,.128],[.383,.027,.111],[.369,.037,.088]],.0013,cloth,A.trim);
  for(let j=0;j<2;j++){line([[.405+j*.013,.031,.113],[.410+j*.012,.036,.106],[.409+j*.012,.043,.096]],.0023,finish,A.trim,7);}
  line([[.528,-.081,.194],[.519,-.069,.184],[.508,-.061,.173]],.0018,cloth,0x7b9cb0,9);
 }
 // The welded head/top tube sits on the chassis, not the steering bars.
 // It masks the lower tread visible through the fork on tall displays.
 this.frame=new T.Group();this.frame.position.copy(g.position);this.frame.rotation.x=.19;this.body.add(this.frame);
 cable(this.frame,[[0,-.155,-.199,.033,.031],[0,-.163,-.141,.038,.038],[0,-.184,-.051,.045,.042],[0,-.216,.089,.049,.039],[0,-.251,.220,.051,.038],[0,-.296,.348,.041,.032]],paint,0x367a80,24,15);
 pipe(this.frame,[[.015,-.144,-.063],[.018,-.16,.012],[.021,-.185,.102],[.022,-.201,.169]],.0017,paint,0x97a99d,12);
 this._anchor=vec([0,-.091,-.155]);this._base=g.position.clone();this._pivot0=this._anchor.clone().applyEuler(g.rotation);this._pv=new T.Vector3();
 this.eye.position.set(-.023,.003,.004);
 for(const pg of [wheel,this.forks,this.sleeves,g,this.frame])mergeStatic(pg);
 this._brakeMeshes=g.userData.brakeMeshes||[];this.brakePose=0;
 g.updateMatrix();this._neutralSteer.copy(g.matrix);this._forearmMx=new T.Matrix4();this._invQ=new T.Quaternion();
 this._arms=this.sleeves.children.map(o=>{const geo=o.geometry,P=geo.attributes.position,N=geo.attributes.normal;const w=new Float32Array(P.count);
 for(let i=0;i<w.length;i++){let t=clamp((P.getZ(i)-.160)/.161,0,1);w[i]=t*t*(3-2*t);}
 P.setUsage(T.DynamicDrawUsage);N.setUsage(T.DynamicDrawUsage);return {P,N,p:P.array.slice(),n:N.array.slice(),w};});
 const hemi=this.hemi=new T.HemisphereLight(0xe4edf2,0x897c70,1.25);this.scene.add(hemi);
 this.sun=new T.DirectionalLight(0xffedd7,2.45);this.sun.position.set(-2.8,4.8,1.6);this.scene.add(this.sun);
 this.fill=new T.DirectionalLight(0xcaddeb,.45);this.fill.position.set(3.4,1.2,-2.2);this.scene.add(this.fill);this.spin=0;this.refresh();}
 // The fallback rasterizer multiplies display-encoded bytes, unlike the GPU's
 // linear-light PBR path. Neutralize the scan's dark base only there; the
 // measured rubber grain remains, without multiplying black rubber by black twice.
 _rubberForCPU(src){if(!src?.image)return src;if(this._rubberSrc===src)return this._rubberCPU;
  try{const im=src.image.i||src.image,c=document.createElement('canvas');c.width=128;c.height=128;const cx=c.getContext('2d',{willReadFrequently:true});cx.drawImage(im,0,0,128,128);const image=cx.getImageData(0,0,128,128),d=image.data;let mean=0;
   for(let i=0;i<d.length;i+=4)mean+=(d[i]+d[i+1]+d[i+2])/3;mean/=d.length*.25;
   for(let i=0;i<d.length;i+=4){for(let k=0;k<3;k++)d[i+k]=clamp(176+(d[i+k]-mean)*2.2,86,236);}
   cx.putImageData(image,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.copy(src.repeat);if(this._rubberCPU)this._rubberCPU.dispose();this._rubberSrc=src;return this._rubberCPU=t;
  }catch{return src;}}
 refresh(){for(const p of this.parts){const q=this.m[p.key];if(!q)continue;let changed=false;for(const prop of ['map','normalMap','roughnessMap'])if(q[prop]&&q[prop]!==p.mat[prop]){p.mat[prop]=q[prop];changed=true;}if(changed)p.mat.needsUpdate=true;}}
 resize(aspect){this.aspect=aspect;this.eye.aspect=aspect;this.eye.fov=2*Math.atan(Math.max(.651,.89/aspect))*180/PI;this.eye.updateProjectionMatrix();
  // Wide helmet view exposes a sliver of cobalt cuff at desktop corners. A tall
  // phone crops horizontal scenery, not the rider's anchored hands / steer tube.
  const portrait=clamp((1.13-aspect)/.57,0,1);this._offAxis=lerp(-.037,.445,portrait);this.eye.projectionMatrix.elements[9]=this._offAxis;
  this.eye.projectionMatrixInverse.copy(this.eye.projectionMatrix).invert();}
 _elbows(){this.steer.updateMatrix();const e=this._forearmMx.copy(this.steer.matrix).invert().multiply(this._neutralSteer).elements;
  const sig=e[0]+e[1]*2+e[2]*3+e[3]+e[12]+e[13]+e[14];if(Math.abs((this._lastArm??10)-sig)<.0015)return;this._lastArm=sig;
  for(const b of this._arms){const pp=b.P.array,nn=b.N.array;for(let i=0,j=0;i<b.w.length;i++,j+=3){let t=b.w[i];if(!t)continue;let x=b.p[j],y=b.p[j+1],z=b.p[j+2];
   pp[j]=x+t*(e[0]*x+e[4]*y+e[8]*z+e[12]-x);pp[j+1]=y+t*(e[1]*x+e[5]*y+e[9]*z+e[13]-y);pp[j+2]=z+t*(e[2]*x+e[6]*y+e[10]*z+e[14]-z);
   x=b.n[j];y=b.n[j+1];z=b.n[j+2];nn[j]=x+t*(e[0]*x+e[4]*y+e[8]*z-x);nn[j+1]=y+t*(e[1]*x+e[5]*y+e[9]*z-y);nn[j+2]=z+t*(e[2]*x+e[6]*y+e[10]*z-z);}
   b.P.needsUpdate=true;b.N.needsUpdate=true;}}
 _setBrake(raw){const b=brakeTravel(raw);if(Math.abs(b-this.brakePose)<.00014&&b!==0&&b!==1||b===this.brakePose)return;this.brakePose=b;
  const v=b*BRAKE_KEYS,k=Math.min(BRAKE_KEYS-1,Math.floor(v)),t=v-k;
  // Only four small vertex ranges are touched, in the EXISTING material batches.
  // Updating direct attributes works identically on the PBR and Canvas2D paths.
  for(const {P,N,ranges} of this._brakeMeshes){P.clearUpdateRanges();N.clearUpdateRanges();for(const {base,keys} of ranges){
   const a=keys[k],z=keys[k+1];for(let j=0;j<a.p.length;j++){P.array[base+j]=a.p[j]+(z.p[j]-a.p[j])*t;N.array[base+j]=a.n[j]+(z.n[j]-a.n[j])*t;}
   P.addUpdateRange(base,a.p.length);N.addUpdateRange(base,a.n.length);
  }P.needsUpdate=true;N.needsUpdate=true;}}
 draw(r,st,time,quality,motion=1,head=null){const steer=st.steer||0,bike=st.bikeRoll??st.lean??0;
  const steerAngle=Number.isFinite(st.steerAngle)?st.steerAngle:steer*.156,roll=head?.headRoll??bike*.24,speed=st.flowSpeed??st.speed??0;
  const fork=clamp(st.forkTravel??(st.suspension||0),-.085,.15),rear=st.rearTravel||0,heave=st.headHeave||0;
  const bodyReact=clamp(motion,0,1);
  // On a technical flight a standing rider pedals behind the bar and looks at
  // their front contact patch; handlebar drops to the lower edge while the
  // tyre remains outlined ahead. Do not simulate this by scaling the wheel.
  const tight=head?.technical||0,wide=clamp(((this.aspect||1.78)-.65)/.62,0,1);
  const eyeAbove= head?( .055+.094*tight+.036*clamp((speed-2)/13,0,1))*wide:0;
  if(this._offAxis!==undefined){this.eye.projectionMatrix.elements[9]=this._offAxis-eyeAbove*.98;this.eye.projectionMatrixInverse.copy(this.eye.projectionMatrix).invert();}
  this.steer.rotation.set(.19,-clamp(steerAngle,-.45,.45),0,'YXZ');this.steer.position.copy(this._base).add(this._pivot0).sub(this._pv.copy(this._anchor).applyQuaternion(this.steer.quaternion));
  this._elbows();this._setBrake(st.brake);
  // The frame leans into the corner; the helmet mostly stays level. The bar is
  // rendered in relative coordinates rather than rolling an entire screen.
  const relRoll=clamp(bike-roll,-.72,.72),bikePitch=st.bikePitch??st.pitch??0,grade=head?.grade??bikePitch;
  const headTurn=head?Math.atan2(Math.sin(head.yaw-head.bikeYaw),Math.cos(head.yaw-head.bikeYaw)):0;
  const feel=head?.feel;
  this.body.rotation.set(clamp((bikePitch-grade)*.73+valAccel(st.longAccel)*.0028,-.22,.19)*bodyReact+(feel?.barPitch||0),clamp(headTurn,-.28,.28)*.82*bodyReact,-relRoll*(head?.80:.44)*bodyReact,'YXZ');
  this.body.position.set(clamp(relRoll*.105,-.070,.070)*bodyReact,-.055-eyeAbove+(heave*.21-fork*.19-rear*.28)*bodyReact+(feel?.barY||0),clamp(-(st.brake||0)*.023+(st.tuck||0)*.024,-.03,.032)*bodyReact);
  // Separate the front unsprung mass from the bar. Positive travel means the
  // axle moves upward and rearward along the stanchions, never detaches.
  const forkVisual=clamp(fork+(feel?.fork||0),-.033,.155);
  this.forks.position.set(0,forkVisual*.871,forkVisual*.466);
  if(Number.isFinite(this.prevStation)&&Math.abs(st.s-this.prevStation)<12&&!head?.reset){this.spin-=(st.s-this.prevStation)/.379;}
  else this.spin=-(st.s||0)/.379;this.prevStation=st.s;this.wheel.rotation.x=this.spin;
  const exposed=head?.light??(st.feature?.type==='tunnel'?.18:1);
  this.sun.intensity=.12+2.52*exposed;this.hemi.intensity=.93+.30*exposed;this.fill.intensity=.27+.18*exposed;
  if(head?.camQuaternion&&head.sunDir)this.sun.position.copy(head.sunDir).applyQuaternion(this._invQ.copy(head.camQuaternion).invert()).multiplyScalar(5.2);
  if(r.isSoftware&&this.m.rubber?.map){const rubber=this.parts.find(p=>p.key==='rubber').mat,readable=this._rubberForCPU(this.m.rubber.map);if(rubber.map!==readable){rubber.map=readable;rubber.needsUpdate=true;}}
  r.clearDepth();r.render(this.scene,this.eye);}
}
function mergeStatic(group){
 const by=new Map();for(const obj of [...group.children]){if(!obj.isMesh)continue;obj.updateMatrix();const geom=obj.geometry.clone().applyMatrix4(obj.matrix),m=obj.material;
 let b=by.get(m);if(!b)by.set(m,b={pos:[],norm:[],uv:[],col:[],ix:[],brakes:[],holds:[]});const base=b.pos.length/3;
 if(obj.userData.holdDigit)b.holds.push({base,count:geom.attributes.position.count,firstIndex:b.ix.length,indexCount:geom.index.count,...obj.userData.holdDigit});
 if(obj.userData.brake)b.brakes.push({base:base*3,...obj.userData.brake});
 for(const [a,key] of [['position','pos'],['normal','norm'],['uv','uv']]){const q=geom.attributes[a];if(q)for(const v of q.array)b[key].push(v);}
 const tint=new T.Color(obj.userData.tint??0xffffff),fp=obj.userData.fingerPaint,underside=fp?new T.Color(fp.pad):null,knuckle=fp?new T.Color(fp.knuckle):null,shade=new T.Color();const ns=geom.attributes.normal;for(let i=0;i<geom.attributes.position.count;i++){const a=.79+.21*clamp(.56+.44*ns.getY(i)+.14*ns.getZ(i),0,1);
  if(fp){const t=Math.floor(i/11)/24,sn=Math.sin((i%11)/10*TAU),pad=clamp((t-.625)*5.2,0,1)*clamp((sn+.12)*1.35,0,1),ridge=clamp(1-Math.abs(t-.50)*8.6,0,1)*clamp(-sn,0,1)*.64;shade.copy(tint).lerp(knuckle,ridge).lerp(underside,pad);b.col.push(shade.r*a,shade.g*a,shade.b*a);}else b.col.push(tint.r*a,tint.g*a,tint.b*a);}
 if(geom.index){for(let i of geom.index.array)b.ix.push(base+i)}else{for(let i=0;i<geom.attributes.position.count;i++)b.ix.push(base+i);}
 geom.dispose();obj.geometry.dispose();group.remove(obj);}
 for(const [m,b] of by){const geo=new T.BufferGeometry();for(const [n,key,l] of [['position','pos',3],['normal','norm',3],['uv','uv',2],['color','col',3]])geo.setAttribute(n,new T.Float32BufferAttribute(b[key],l));geo.setIndex(b.ix);geo.userData.holdDigits=b.holds;geo.computeBoundingSphere();if(b.brakes.length){const P=geo.attributes.position,N=geo.attributes.normal;P.setUsage(T.DynamicDrawUsage);N.setUsage(T.DynamicDrawUsage);(group.userData.brakeMeshes||=[]).push({P,N,ranges:b.brakes});geo.boundingSphere.radius+=.045;}group.add(new T.Mesh(geo,m));}
}
