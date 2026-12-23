// Original, locally authored race-day models. Each viewing bay is just two
// indexed meshes: street/static wardrobe + posed limbs and physically pinned cloth.
// No skinning extension, per-person draw call, image request or new dependency.
import * as T from '../vendor/three.module.min.js';
import {headP,headI} from './city-head.js';
import {cityKey,cityPockets} from './city-sites.js';
const TAU=Math.PI*2, clamp=(v,l,h)=>Math.max(l,Math.min(v,h)),mix=(a,b,t)=>a+(b-a)*t;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
 mul=(a,x)=>[a[0]*x,a[1]*x,a[2]*x],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>mul(a,1/(Math.hypot(...a)||1)),up=[0,1,0];
const zero=[0,0,0],I={o:zero,x:[1,0,0],y:up,z:[0,0,1]},local=(m,v)=>[
 m.o[0]+v[0]*m.x[0]+v[1]*m.y[0]+v[2]*m.z[0], m.o[1]+v[0]*m.x[1]+v[1]*m.y[1]+v[2]*m.z[1], m.o[2]+v[0]*m.x[2]+v[1]*m.y[2]+v[2]*m.z[2]];
const vec=(m,v)=>sub(local(m,v),m.o),combine=(m,a)=>({o:local(m,a.o),x:vec(m,a.x),y:vec(m,a.y),z:vec(m,a.z)}),
 at=(m,o)=>({...m,o:local(m,o)}),scale=(m,k)=>({o:m.o,x:mul(m.x,k),y:mul(m.y,k),z:mul(m.z,k)}),
 bone=(a,b)=>{const y=unit(sub(b,a)),ref=Math.abs(y[2])>.9?[1,0,0]:[0,0,1],x=unit(cross(y,ref));return{o:a,x,y,z:cross(x,y)}};
const srgb=new Map(),linear=c=>{if(!srgb.has(c)){const x=new T.Color(c);srgb.set(c,[x.r,x.g,x.b]);}return srgb.get(c);};
const rnd=(seed)=>()=>{let x=seed=(Math.imul(seed,1664525)+1013904223)|0;return (x>>>0)/4294967296;};
function writer(){return {p:[],c:[],i:[],vert(m,x,y,z,col){const v=local(m,[x,y,z]);this.p.push(...v);this.c.push(...linear(col));return this.p.length/3-1;},finish(dyn=false){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);g.computeVertexNormals();if(dyn)for(const k of ['position','normal'])g.getAttribute(k).setUsage(T.DynamicDrawUsage);g.computeBoundingSphere();return g;}};}
function box(g,m,xyz,size,col){
 const [a,b,c]=xyz,[w,h,d]=size.map(x=>x*.5);
 const p=[[-w,-h,-d],[w,-h,-d],[w,h,-d],[-w,h,-d],[-w,-h,d],[w,-h,d],[w,h,d],[-w,h,d]];
 for(const f of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]]){
  let n=g.p.length/3;for(const i of f)g.vert(m,a+p[i][0],b+p[i][1],c+p[i][2],col);g.i.push(n,n+1,n+2,n,n+2,n+3);
 }
}
// Closed elliptical rings with flat, individually duplicated end caps. Rings:
// [height,lateral radius, depth radius, lateral offset?, depth offset?, colour?].
function form(g,m,rings,col,n=9){
 const ring=(r,i)=>{let a=TAU*i/n,rgb=r[5]??col;return g.vert(m,(r[3]||0)+r[1]*Math.cos(a),r[0],(r[4]||0)+r[2]*Math.sin(a),rgb);};
 const start=g.p.length/3;for(const r of rings)for(let i=0;i<n;i++)ring(r,i);
 for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){const a=start+(j-1)*n+i,b=start+(j-1)*n+(i+1)%n;g.i.push(a,a+n,b+n,a,b+n,b);}
 for(let e=0;e<2;e++){const r=rings[e?rings.length-1:0],k=g.vert(m,r[3]||0,r[0],r[4]||0,r[5]??col);for(let i=0;i<n;i++)ring(r,i);for(let i=0;i<n;i++){const a=k+1+i,b=k+1+(i+1)%n;g.i.push(k,e?b:a,e?a:b);}}
}
function rod(g,m,a,b,r,s,c,n=7){const l=Math.hypot(...sub(b,a));form(g,combine(m,bone(a,b)),[[0,r,r],[l,s,s]],c,n);}
const wardrobes=[0x337983,0xbf5a42,0x635679,0xd7a349,0x4c6557,0xe0d7bd,0x384f74,0xc26781],pants=[0x424759,0x293945,0x847462,0x33494f,0x705d55],skin=[0xc68d69,0x986749,0xd59c7a,0xa87452,0xe4b391,0x96664b,0xb78262],hair=[0x332d2c,0x493b34,0x766050,0x362f30,0x544134,0x8b7968];
const profiles={
 genova:{flags:[0x9d453b,0xffefce,0x2f7064],rail:0x334d51,sign:0x325d62},
 valparaiso:{flags:[0x118789,0xffd26d,0xcf5446],rail:0x285f70,sign:0x138482},
 taxco:{flags:[0xb23b62,0xffd892,0x3d876b],rail:0x3b4e4c,sign:0x954358},
 lisbon:{flags:[0x235a8a,0xf7e9cb,0xe3a246],rail:0x28566a,sign:0x2465a2}
};
function qFrame(course,s,side,offset,tilt=0){
 s=clamp(s,0,course.length);const p=course.sample(s),h=p.heading??0,R=[Math.cos(h),0,Math.sin(h)],F=[Math.sin(h),0,-Math.cos(h)],lat=side*(p.width/2+offset);
 // Outside the Genoese road gap spectators stand on the *cross street*, not
 // on an invisible extension of the elevated takeoff or landing deck.
 let y=p.y-lat*Math.tan(p.bank||0);
 if(cityKey(course)==='genova'&&s>1353&&s<1377){
  const fe=p.feature;if(fe?.id==='costa-road-gap'){const cross=Math.min(course.sample(1361.1).y,course.sample(1370.85).y)-.45-.20*Math.max(0,offset-.25)/16;if(s>=1361.1&&s<=1370.85)y=Math.max(y-.026,cross);}
 }
 const front=unit(add(mul(R,-side*Math.cos(tilt)),mul(F,-Math.sin(tilt))));
 return{o:[p.x+R[0]*lat,y-.02,p.z+R[2]*lat],x:cross(up,front),y:up,z:front};
}
// The same CC0 anatomical head used in V4's authored spectator atlas, now a
// real 349-triangle 3-D model: protruding nose, jawline and eye sockets retain
// silhouettes from the replay cameras, without additional draw calls/textures.
function tint(a,b,t,g=1){
 let col=0;for(const n of [16,8,0])col|=clamp(Math.round(mix((a>>n)&255,(b>>n)&255,t)*g),0,255)<<n;return col;
}
function faceGeometry(g,m,sk,locks,pick,compact){
 const start=g.p.length/3,sx=.955+.018*(pick%6),beard=pick%5===0,shade=0x6b433b;
 for(let i=0;i<headP.length;i+=3){let x=headP[i]*.0001,y=headP[i+1]*.0001,z=headP[i+2]*.0001,front=clamp((z+.025)/.137,0,1),hairline=1.541+.11*front+.006*Math.sin(x*48+pick);
  // Anatomical vertex tones: temple, eye socket, chin and warm cheek shading.
  const orbit=Math.exp(-(((Math.abs(x)-.035)/.027)**2+((y-1.594)/.024)**2))*front;
  let c=tint(sk,shade,.13+.24*orbit+.10*Math.max(0,(1.54-y)/.09),.97);
  if(y>hairline)c=tint(locks,0x836c5c,.08+.075*Math.cos(x*78+z*64));
  else if(y>1.481&&y<1.503&&z>.112&&Math.abs(x)<.034)c=tint(sk,0x8f534d,.53);
  else if(beard&&y<1.501+.012*Math.cos(x*33)&&z>.063&&Math.abs(x)<.08)c=tint(c,locks,.29);
  g.vert(m,x*sx,y,z,c);
 }
 for(const k of headI)g.i.push(start+k);
 for(const k of [-1,1]){
  const x=k*.03225*sx;form(g,at(m,[x,0,.110]),[[1.580,.009,.007],[1.589,.016,.014],[1.596,.012,.011]],0xc0a897,6);
  form(g,at(m,[x-.001,0,.122]),[[1.585,.005,.002],[1.59,.007,.003],[1.594,.004,.002]],0x483e38,5);
  if(!compact)rod(g,m,[x-k*.014,1.610,.120],[x+k*.016,1.610,.117],.004,.003,locks,5);
 }
}
function fashion(g,m,seed,job,compact){
 const r=rnd(seed),pick=a=>a[Math.floor(r()*a.length)],sk=pick(skin),coat=job==='marshal'?0xd98825:pick(wardrobes),denim=pick(pants),locks=pick(hair),jacket=r()<.38,cap=job==='marshal'||r()<.33,shorts=!jacket&&r()<.25,n=compact?6:10;
 const dark=0x313b42,stripe=job==='marshal'?0xf1e9bb:0xd2c4ad;
 // A human head is ~1/8 the stature: tapered jaw, broad brow and rounded
 // crown. Silhouettes include footwear, collars, ears, hair and asymmetry.
 for(const k of [-1,1]){
  const stagger=(k<0?-.035:.043)+(r()-.5)*.045,hip=[k*.112,.866,0],knee=[k*.134,.493,stagger+.012],ank=[k*.155,.105,stagger-.020];
  const th=combine(m,bone(hip,knee)),calf=combine(m,bone(knee,ank));const L=Math.hypot(...sub(knee,hip)),LL=Math.hypot(...sub(ank,knee));
  form(g,th,[[0,.11,.116],[L*.57,.101,.101],[L,.075,.076]],denim,n);
  form(g,calf,[[0,.075,.077],[.105,.080,.081],[LL-.03,.052,.056],[LL,.054,.054]],shorts?sk:denim,n);
  form(g,at(m,[ank[0],0,ank[2]]),[[.025,.066,.125,0,.045],[.052,.071,.13,0,.044],[.089,.065,.109,0,.027],[.12,.045,.062,0,-.001]],0x39424a,n);
  form(g,at(m,[ank[0],0,ank[2]]),[[.018,.069,.127,0,.046],[.043,.071,.132,0,.046]],0xb7ae9c,n);
 }
 const width=.195+(r()-.5)*.036,belly=(r()-.3)*.020;
 form(g,m,[[.815,.166,.12],[.88,.188,.128],[.966,.153,.113]],denim,n);
 form(g,m,[[.911,.172,.119,0,belly],[.982,.165,.124,0,belly],[1.22,width+.013,.140],[1.36,width+.022,.112],[1.413,.135,.085],[1.423,.079,.069]],coat,n);
 if(jacket){box(g,m,[0,1.177,.131],[.012,.42,.011],dark);for(const k of [-1,1])box(g,m,[k*.093,1.084,.116],[.056,.012,.013],stripe);}
 if(job==='marshal'){
  for(const y of [1.015,1.086])form(g,m,[[y,.181,.137],[y+.032,.183,.138]],stripe,n);
  for(const s of [-1,1])box(g,m,[s*.096,1.254,.124],[.026,.217,.018],stripe);
  box(g,m,[.113,1.283,.143],[.061,.073,.026],0x3b4646);box(g,m,[.133,1.334,.139],[.009,.053,.010],dark);
 }else if(!jacket&&r()<.42)form(g,m,[[1.202,width+.016,.143],[1.236,width+.017,.143]],stripe,n);
 form(g,m,[[1.407,.069,.066],[1.482,.062,.061]],sk,n);form(g,m,[[1.405,.085,.074],[1.432,.077,.067]],jacket?dark:coat,n);
 const face=m;faceGeometry(g,face,sk,locks,seed,compact);
 if(!cap&&r()<.40)form(g,at(face,[0,0,-.092]),[[1.44,.040,.041],[1.489,.057,.055],[1.576,.067,.053]],locks,n);
 if(cap){form(g,face,[[1.64,.103,.108],[1.659,.108,.111],[1.710,.089,.084],[1.728,.048,.05]],job==='marshal'?dark:coat,n);form(g,at(face,[0,0,.081]),[[1.644,.09,.077],[1.651,.091,.078]],job==='marshal'?dark:coat,n);}
 return {sk,coat,dark,shoulder:width+.004};
}
// Wrist targets use an analytic two-link solve. Bones and sleeves are rigid,
// shoulder/elbow seams overlap, and a clap brings both hands to the same plane.
function armFrame(actor,side,t,energy){
 const {job,phase,tempo,style,shoulder}=actor,p=t*tempo+phase,w=Math.sin(p),e=energy;let wrist;
 if(job==='marshal')wrist=side<0?[-.47-.05*e*w,1.35+.045*e*w,.28]:[.04,1.31+.017*w,.207];
 else if(style===0){const beat=(1-Math.cos(p*2.3))*.5;
  wrist=[side*(.042+(.117+.042*e)*beat),1.328+.04*e+.024*Math.sin(p),.33+.025*beat];}
 else if(style===1){wrist=side>0?[.33+.11*e*Math.sin(p*1.65),1.80+.034*e*w,.19+.038*w]:[-.198,.91+.025*w,.13];}
 else if(style===2){wrist=[side*(side>0?.051:.071),1.51+.016*w+(side>0?.03:0),.294+.009*e*Math.cos(p*1.18)];}
 else {wrist=side<0?[side*(.24+.075*e*w),1.737+.082*e*Math.sin(p*1.2),.26]:[.23,.94+.017*w,.15];}
 const top=[side*shoulder,1.352,0],D=sub(wrist,top),dist=Math.hypot(...D),axis=unit(D),a=.294,b=.271,len=clamp(dist,.065,a+b-.004);wrist=add(top,mul(axis,len));
 const line=(a*a-b*b+len*len)/(2*len),h=Math.sqrt(Math.max(0,a*a-line*line)),out=[side*.78,-.79,-.20],bend=unit(sub(out,mul(axis,dot(axis,out)))),elbow=add(top,add(mul(axis,line),mul(bend,h)));
 const upper=bone(top,elbow),lower=bone(elbow,wrist),palm={o:wrist,x:I.x,y:I.y,z:I.z};
 return [upper,lower,palm].map(b=>combine(actor.m,b));
}
function makeArm(g,actor,k,rig,n){
 const {sk,coat,dark}=actor,addRig=(part,fn)=>{let start=g.p.length/3;fn();rig.push({start,end:g.p.length/3,actor,k,part});};
 addRig(0,()=>{form(g,I,[[0,.065,.071],[.038,.082,.082],[.155,.071,.067],[.183,.064,.063]],coat,n);
 form(g,I,[[.169,.061,.064],[.247,.055,.054],[.30,.046,.048]],sk,n);});
 addRig(1,()=>{form(g,I,[[-.014,.045,.047],[.045,.054,.051],[.142,.047,.045],[.271,.032,.032]],sk,n);
 if(actor.job==='marshal'&&k<0)form(g,I,[[.22,.036,.037],[.242,.035,.035]],dark,n);});
 addRig(2,()=>{form(g,I,[[-.033,.030,.032,0,.001],[.003,.042,.035],[.063,.040,.030,0,.009],[.097,.026,.023,0,.012]],sk,7);
 if(actor.style===2&&actor.job!=='marshal'&&k>0){box(g,I,[.003,.055,.032],[.074,.14,.013],0x222b33);box(g,I,[.003,.06,.040],[.056,.108,.004],0x4c6069);}
 });
}
function furniture(g,course,p,theme){
 const {s,side,kind}=p,city=cityKey(course),m=qFrame(course,s-2.0,side,2.72,.05),black=0x3f4949;
 if(city==='taxco'){
  // Iron standard with a stepped cast base, two bracket gussets, a six-pane
  // lantern and a clay planter, rather than billboard art.
  form(g,m,[[0,.20,.20],[.075,.20,.20],[.15,.135,.135],[.43,.098,.098],[.49,.090,.090],[.50,.057,.057],[2.32,.039,.039],[2.38,.082,.082]],black,8);
  for(const k of [-1,1]){rod(g,m,[0,1.86,0],[k*.16,2.08,0],.018,.016,black,6);rod(g,m,[k*.16,2.08,0],[0,2.20,0],.016,.017,black,6);}
  form(g,m,[[2.30,.09,.09],[2.38,.13,.13],[2.61,.194,.194]],0xd9c5a2,6);
  for(let i=0;i<6;i++){const t=TAU*i/6;rod(g,m,[Math.cos(t)*.13,2.38,Math.sin(t)*.13],[Math.cos(t)*.194,2.61,Math.sin(t)*.194],.012,.012,black,5);}
  form(g,m,[[2.59,.20,.20],[2.63,.229,.229],[2.73,.064,.064],[2.81,.024,.024]],black,6);
  let v=at(m,[.48,0,0]);form(g,v,[[0,.141,.141],[.36,.233,.233],[.36,.25,.25],[.405,.25,.25]],0xb67150,10);
  for(let k=0;k<7;k++){const a=TAU*k/7;let leaf=combine(v,bone([0,.37,0],[.14*Math.cos(a),.59+.065*(k%2),.14*Math.sin(a)]));form(g,leaf,[[0,.040,.044],[.10,.071,.046],[.22,.008,.011]],k%2?0x4f6946:0x668653,6);}
 }else if(city==='lisbon'){
  // Painted ceramic panel on a limestone drinking fountain: raised grout,
  // original cobalt/cream ornamental diamonds and an actual brass spout.
  box(g,m,[0,.54,0],[.74,1.08,.34],0xc3bbaa);box(g,m,[0,1.10,0],[.81,.075,.41],0xd8cbb4);
  const blue=0x315988;
  for(let j=0;j<4;j++)for(let i=0;i<5;i++){
   const x=(i-2)*.132,y=.51+j*.133;box(g,m,[x,y,.176],[.130,.131,.019],0xede6ca);
   const diamond={...at(m,[x,y,.190]),x:vec(m,[.707,.707,0]),y:vec(m,[-.707,.707,0])};
   box(g,diamond,[0,0,0],[.057,.057,.006],(i+j)%2?0x5392ab:blue);
  }
  box(g,m,[0,.26,.278],[.65,.13,.30],0xdacfb9);box(g,m,[0,.331,.282],[.51,.025,.18],0x858f88);rod(g,m,[0,.55,.17],[0,.55,.294],.033,.026,0xa4814c,8);
 }else if(city==='valparaiso'){
  // Harbour-hill direction marker: painted corrugated infill between solid
  // timber cheek posts; an original pair of contrasting uphill chevrons.
  for(const k of [-1,1]){box(g,m,[k*.355,.92,0],[.085,1.84,.092],0x7b6551);box(g,m,[k*.355,1.847,0],[.103,.035,.109],theme.flags[2]);}
  box(g,m,[0,1.31,0],[.66,.70,.053],theme.sign);
  for(let i=-5;i<=5;i++)box(g,m,[i*.056,1.31,.03],[.018,.691,.022],i%2?0x438e8b:0x357d7c);
  for(let j=0;j<2;j++)for(const k of [-1,1])rod(g,m,[k*.18,1.13+j*.16,.054],[0,1.27+j*.16,.056],.022,.022,0xf3cc77,6);
 }else{
  // Small public basin/kiosk details informed by the communal wash basins
  // of the caruggi; no photographed facade, brand or signage is reused.
  if(kind){box(g,m,[0,.43,0],[.73,.86,.38],0xb0aaa0);form(g,at(m,[0,0,-.03]),[[.80,.40,.18],[.91,.40,.18],[1.14,.28,.15],[1.20,.10,.09]],0xbcb6a8,10);
   box(g,m,[0,.207,.28],[.91,.26,.31],0xc8c1af);box(g,m,[0,.348,.28],[.77,.028,.209],0x72827c);rod(g,m,[0,.70,.18],[0,.70,.324],.026,.025,0x9c7f51,7);rod(g,m,[0,.70,.324],[0,.644,.33],.025,.021,0x9c7f51,7);}
  else {for(const k of [-1,1]){box(g,m,[k*.45,.22,0],[.081,.44,.35],black);box(g,m,[k*.45,.58,-.13],[.055,.70,.059],black);}
   for(let j=-1;j<=1;j++)box(g,m,[0,.445,j*.111],[1.25,.052,.094],0x966d4f);
   for(let j=0;j<2;j++)box(g,m,[0,.64+j*.151,-.13],[1.25,.119,.047],0xa07c59);}
 }
}
function rigRails(g,course,p,theme,compact){
 const base=(s,d,h)=>{const v=qFrame(course,s,p.side,d).o;return add(v,[0,h,0]);};
 const n=p.count<4?2:3,step=2.02,start=p.s-n*step/2;
 for(let j=0;j<n;j++){
  const st=start+j*step+.035,en=start+(j+1)*step-.035,gal=0x9da49b,bar=0xaab0a7,back=.58;
  for(const h of [.247,.942])rod(g,I,base(st,back,h),base(en,back,h),.025,.025,gal,6);
  for(const s of [st,en]){rod(g,I,base(s,back,.06),base(s,back,.94),.028,.028,gal,6);
   rod(g,I,base(s,.36,.054),base(s,.87,.054),.031,.031,blackFoot,6);}
  const gaps=compact?5:7;for(let i=1;i<gaps;i++){const s=mix(st,en,i/gaps);rod(g,I,base(s,back,.244),base(s,back,.942),.011,.011,bar,compact?4:5);}
  // Inset dark event card and two printed ivory bands: a complete shallow
  // solid, not a huge two-sided texture or free-floating impact barrier.
  if((j+p.i)%2===0){const m=qFrame(course,(st+en)*.5,p.side,back-.033);
   box(g,m,[0,.587,0],[1.31,.372,.036],theme.rail);
   box(g,m,[-.30,.646,.022],[.48,.043,.008],theme.flags[1]);box(g,m,[-.351,.564,.022],[.38,.021,.008],theme.flags[1]);
   for(let k=0;k<2;k++){const a=.18+k*.17;rod(g,m,[a,.493,.026],[a+.078,.577,.026],.017,.017,theme.flags[2],5);rod(g,m,[a+.078,.577,.026],[a,.661,.026],.017,.017,theme.flags[2],5);}
  }
 }
}
const blackFoot=0x414b50;
function flag(g,d,course,p,theme,flags,compact){
 const m=qFrame(course,p.s+p.radius-.82,p.side,1.21);
 // Local cloth x follows the length of the sidewalk rather than poking into
 // the road. Rolled hoist sleeve and top tie remain coincident with the pole.
 const h=2.37+(p.i%3)*.095;
 form(g,m,[[.013,.15,.15],[.071,.15,.15],[.095,.046,.046],[h+.056,.023,.023],[h+.091,.014,.014]],0xc2bdb0,8);
 const b=at(m,[0,h,0]),W=1.12,H=.58,nx=compact?7:10,ny=5,first=d.p.length/3;
 for(let ix=0;ix<nx;ix++)for(let iy=0;iy<ny;iy++){
  const u=(ix+.5)/nx,v=(iy+.5)/ny;
  const stripe=iy===0||iy===ny-1?theme.flags[2]:Math.abs(u-.31-.35*v)<.12?theme.flags[1]:theme.flags[0];
  const j=d.p.length/3;for(const [x,y] of [[ix,iy],[ix,iy+1],[ix+1,iy+1],[ix+1,iy]])d.vert(I,x/nx*W,-y/ny*H,0,ix===0?theme.flags[1]:stripe);
  d.i.push(j,j+1,j+2,j,j+2,j+3);
 }
 flags.push({m:b,first,end:d.p.length/3,W,H,phase:p.seed*.037});
}

function makePocket(course,p,mat,compact){
 const g=writer(),d=writer(),rig=[],flags=[],actors=[],rand=rnd(p.seed),theme=profiles[cityKey(course)];
 // In compact mode we remove *alternate* people, not the marshal or the
 // outer reference figures. No LOD switching at camera-follow thresholds.
 const size=compact?Math.min(4,p.count):p.count,span=p.count<4?2.77:5.59;
 for(let i=0;i<size;i++){
  const pos=p.s+((i+.5)/size-.5)*span+(rand()-.5)*.11,offset=1.18+rand()*.30,base=qFrame(course,pos,p.side,offset,.44+(rand()-.5)*.32),m=scale(base,.91+rand()*.13),job=i===0?'marshal':'spectator',style=(i+p.i)%4;
  const a={m,job,style,tempo:2.28+rand()*.94,phase:TAU*rand(),s:pos,offset};Object.assign(a,fashion(g,m,p.seed+i*623,job,compact));
  actors.push(a);for(const k of [-1,1])makeArm(d,a,k,rig,compact?5:8);
 }
 rigRails(g,course,p,theme,compact);furniture(g,course,p,theme);flag(g,d,course,p,theme,flags,compact);
 const group=new T.Group(),gm=g.finish(),dm=d.finish(true),still=new T.Mesh(gm,mat),motion=new T.Mesh(dm,mat);
 still.name='race-day · fixed';motion.name='race-day · moving';still.castShadow=true;still.receiveShadow=motion.receiveShadow=true;motion.castShadow=false;group.name='Race-day viewing bay '+p.i;group.add(still,motion);
 const P=dm.attributes.position,N=dm.attributes.normal,bindP=P.array.slice(),bindN=N.array.slice();
 function frame(t,energy){
  // Compute joint matrices once for each actor. Each vertex belongs to one
  // rigid bone, so normal rotation is exact (all scales are uniform).
  for(const a of actors)a.arms=[armFrame(a,-1,t,energy),armFrame(a,1,t,energy)];
  for(const part of rig){const f=part.actor.arms[(part.k+1)/2][part.part],{o,x,y,z}=f,si=1/Math.hypot(...x);
   for(let k=part.start*3,to=part.end*3;k<to;k+=3){
    let a=bindP[k],b=bindP[k+1],c=bindP[k+2];P.array[k]=o[0]+x[0]*a+y[0]*b+z[0]*c;P.array[k+1]=o[1]+x[1]*a+y[1]*b+z[1]*c;P.array[k+2]=o[2]+x[2]*a+y[2]*b+z[2]*c;
    a=bindN[k];b=bindN[k+1];c=bindN[k+2];N.array[k]=(x[0]*a+y[0]*b+z[0]*c)*si;N.array[k+1]=(x[1]*a+y[1]*b+z[1]*c)*si;N.array[k+2]=(x[2]*a+y[2]*b+z[2]*c)*si;
   }
  }
  for(const f of flags){const {m:{o,x,z},W,H,phase}=f,damp=1+.12*Math.sin(t*.64+phase);
   for(let k=f.first*3,to=f.end*3;k<to;k+=3){const u=bindP[k]/W,v=-bindP[k+1]/H,A=t*3.16-7.4*u+phase+v*.66,B=t*5.11-10*u+phase*.7-v*.31,S=Math.sin(A),C=Math.cos(A),Q=Math.sin(B),D=Math.cos(B);
    const xx=bindP[k],yy=bindP[k+1]-.138*u*u+.028*u*S,zz=damp*u*(.130*S+.035*Q);P.array[k]=o[0]+xx*x[0]+zz*z[0];P.array[k+1]=o[1]+yy;P.array[k+2]=o[2]+xx*x[2]+zz*z[2];
    const dydu=(-.276*u+.028*S-.2072*u*C)/W,dydv=-H+.01848*u*C,dzdu=damp*(.13*S+.035*Q+u*(-.962*C-.35*D))/W,dzdv=damp*u*(.0858*C-.01085*D);
    const na=(dydu*dzdv-dzdu*dydv)*-1,nb=dzdv,nc=-dydv,inv=1/Math.hypot(na,nb,nc);N.array[k]=(na*x[0]+nc*z[0])*inv;N.array[k+1]=nb*inv;N.array[k+2]=(na*x[2]+nc*z[2])*inv;
   }
  }
  P.needsUpdate=N.needsUpdate=true;
 }
 frame(0,1);dm.computeBoundingSphere();dm.boundingSphere.radius+=.93; // conservative sweep
 return {group,frame,still,motion,actors,flags,rig,triangles:(gm.index.count+dm.index.count)/3,dispose(){gm.dispose();dm.dispose();group.removeFromParent();}};
}
export class LivingCity{
 constructor({scene,course,compact=false}){if(!scene||!course?.sample)throw new TypeError('A scene and active course are required.');this.scene=scene;this.course=course;this.sites=cityPockets(course);this.compact=!!compact;this.active=new Map();this.mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:.02,side:T.DoubleSide});this.mat.name='Race day colours';this.t=-Infinity;}
 update(s,time=0,{compact=this.compact,reducedMotion=false}={}){
  if(!Number.isFinite(s))return;
  if(!!compact!==this.compact){this.clear();this.compact=!!compact;}
  const t=Number.isFinite(time)?time:0,switchMotion=this.reduced!==reducedMotion;this.reduced=reducedMotion;
  const tick=switchMotion||t<this.t||t-this.t>=(this.compact?1/24:1/40)-1e-7;
  for(const p of this.sites){let a=this.active.get(p.i);const delta=p.s-s,show=delta>-(this.compact?27:40)&&delta<(this.compact?87:108);
   if(!show){if(a){a.dispose();this.active.delete(p.i);}continue;}
   const fresh=!a;if(fresh){a=makePocket(this.course,p,this.mat,this.compact);this.active.set(p.i,a);this.scene.add(a.group);}
   // Absolute animation clock: scrubbing/replaying a frame is reproducible.
   // Reduced-motion holds one calm but still varied pose and keeps flags gently draped.
   if(fresh||tick&&!reducedMotion||switchMotion)a.frame(reducedMotion?0:t,reducedMotion?.21:.48+.52*Math.max(0,1-Math.abs(delta-2)/35));
  }
  if(tick)this.t=t;
 }
 clear(){for(const a of this.active.values())a.dispose();this.active.clear();this.t=-Infinity;}
 dispose(){this.clear();this.mat.dispose();}
 stats(){let people=0,tris=0;for(const a of this.active.values()){people+=a.actors.length;tris+=a.triangles;}return {pockets:this.active.size,people,triangles:tris,drawCalls:2*this.active.size};}
}
