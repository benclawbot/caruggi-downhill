// Original location-specific geometry. Each discrete piece is owned by precisely
// one route chunk. Only the floor can occupy the physical cycling envelope.
import {sampleCourse as sample} from '../course.mjs';
import {add,sub,mul,unit,cross,mix,up} from './mesh.js';

const D=Math.PI/180,PI=Math.PI;
const owned=(s,a,b)=>s>=a&&s<b;
const uv=(w,h,u=0,v=0)=>[u,v,u+w,v,u+w,v+h,u,v+h];
const cache=new Map();
function q(s){let v=cache.get(s);if(!v){v=sample(s);cache.set(s,v)}return v}
const F=s=>{const t=q(s);return[Math.sin(t.heading),0,-Math.cos(t.heading)]};
const R=s=>{const t=q(s);return[Math.cos(t.heading),0,Math.sin(t.heading)]};
function p(s,l,h=0,absolute=false){const v=q(s);return [v.x+Math.cos(v.heading)*l,absolute?h:v.y+h-l*Math.tan(v.bank),v.z+Math.sin(v.heading)*l]}
function edge(s,side,offset){return side*(q(s).width/2+offset)}
function box(b,k,s,l,y,w,h,depth,c,scale=1){b.box(k,p(s,l,y,true),mul(R(s),w/2),[0,h/2,0],mul(F(s),depth/2),c,scale)}
function conduit(b,k,a,c,r,tint,n=6){b.cyl(k,a,c,r,r,tint,n)}
function levelDeck(f,s){ // garden and street levels don't climb up the stunt
 const a=q(f.from),z=q(f.to),t=(s-f.from)/(f.to-f.from);return a.y+(z.y-a.y)*t
}
function gardenLevel(s){const v=q(s),f=v.feature;return f?.lip!=null?levelDeck(f,s):v.y}
function pier(b,s,side,offset,base,w=.44,h=1.05){
 const l=edge(s,side,offset);
 box(b,'terraceStone',s,l,base+h*.46,w,h*.92,w,0xf0e8dc,.9);
 box(b,'stair',s,l,base+.12,w+.1,.15,w+.10,0xc6a690,.8);
 box(b,'flagstone',s,l,base+h-.052,w+.12,.115,w+.12,0xe4cbb1,.8);
 box(b,'paint',s,l,base+h+.032,w+.16,.055,w+.16,0xd4baa1,.75);
}
function shaft(b,s,l,y){
 const nodes=[[.22,.095],[.27,.113],[.32,.098],[.40,.067],[.49,.106],[.55,.113],[.62,.081],[.69,.068],[.76,.091],[.80,.096]];
 for(let j=1;j<nodes.length;j++){let [a,ra]=nodes[j-1],[c,rc]=nodes[j];b.cyl('terraceStone',p(s,l,y+a,true),p(s,l,y+c,true),ra,rc,j===4?0xdfd5c8:0xf3eee5,7)}
}
function garden(b,from,to){
 const a=400,z=468,side=-1,off=.61;
 for(let s=a;s<z-1e-5;s+=1.7){if(!owned(s,from,to))continue;const n=Math.min(s+1.7,z),l0=edge(s,side,off),l1=edge(n,side,off),y0=gardenLevel(s)-.16,y1=gardenLevel(n)-.16;
  const pp=(t,l,y)=>p(t,l,y,true),front=[pp(s,l0+.12,y0-1.4),pp(n,l1+.12,y1-1.4),pp(n,l1+.12,y1+.19),pp(s,l0+.12,y0+.19)];
  b.quad('plaster',...front,0xd5a187,uv(n-s,1.59,s*.28,0),[.63,.66,.99,.98]);
  for(const [base,h,w,c] of [[.15,.08,.30,0xddb295],[.19,.065,.35,0xe3c3a5],[.78,.10,.25,0xdcb59b],[.88,.075,.315,0xe7ceb1]]){
   const A=pp(s,l0+w/2,y0+base),B=pp(n,l1+w/2,y1+base),C=pp(n,l1+w/2,y1+base+h),Dd=pp(s,l0+w/2,y0+base+h);
   b.quad('stair',A,B,C,Dd,c,uv(n-s,h),[.81,.83,1,1]);b.quad('stair',Dd,C,pp(n,l1-w/2,y1+base+h),pp(s,l0-w/2,y0+base+h),c,uv(n-s,w));
  }
  const m=(s+n)/2;shaft(b,m,edge(m,side,off),gardenLevel(m)-.16);
  // Living terrace covers the near field rather than leaving the wall over a void.
  const a1=edge(s,side,1),b1=edge(n,side,1),a2=edge(s,side,7.4),b2=edge(n,side,7.4);
  b.quad('dirt',pp(s,a1,y0+.08),pp(n,b1,y1+.08),pp(n,b2,y1+.34),pp(s,a2,y0+.34),0xabb085,uv(n-s,6.4,s*.29,0));
 }
 for(let s=400;s<469;s+=6.8){if(owned(s,from,to))pier(b,s,-1,off,gardenLevel(s)-.16,.42,1.045)}
 // Black slatted wing outboard of the take-off: never overdraw the riding surface.
 for(let s=420;s<439;s+=.58){if(!owned(s,from,to))continue;let n=Math.min(439,s+.54),a=edge(s,1,.06),z=edge(n,1,.06),outer=.60;
  b.quad('wood',p(s,a,.03),p(n,z,.03),p(n,z+outer,.13),p(s,a+outer,.13),0x4f4b43,uv(n-s,outer,s*.25,0));
  b.quad('wood',p(s,a+outer,.13),p(n,z+outer,.13),p(n,z+outer,-.10),p(s,a+outer,-.10),0x514d43,uv(n-s,.23));
 }
}
const tunnelFrom=1897,tunnelTo=1928;
function vaultPoint(s,t,r=0,d=0){const rx=q(s).width/2+.49+r,ry=1.70+r,l=rx*Math.cos(t);return p(s,l,q(s).y+2.08+ry*Math.sin(t)+d,true)}
function lightness(s,t){const portal=Math.exp(-Math.min(s-tunnelFrom,tunnelTo-s)/5.5),fixture=.08*Math.exp(-((s-1906)**2)/7)+.065*Math.exp(-((s-1918)**2)/7);return Math.min(1.13,.69+.27*portal+.075*Math.sin(t)+fixture);}
function archBand(b,s,width,depth,col,blocks=13,ring=0){const n=blocks;
 for(let j=0;j<n;j++){const t=(j*PI/n),u=(j+1)*PI/n,eps=.009,aa=s-width*.5,zz=s+width*.5,a=t+eps,c=u-eps;
  b.quad('stair',vaultPoint(aa,a,ring-depth),vaultPoint(zz,a,ring-depth),vaultPoint(zz,c,ring-depth),vaultPoint(aa,c,ring-depth),col,uv(width,(c-a)*2.2,j*.24,s*.115),[.85,.86,1,.98]);
  b.quad('stair',vaultPoint(aa,a,ring-.002),vaultPoint(aa,a,ring-depth),vaultPoint(aa,c,ring-depth),vaultPoint(aa,c,ring-.002),col,uv(depth,(c-a)*2.2));
  b.quad('stair',vaultPoint(zz,a,ring-.002),vaultPoint(zz,c,ring-.002),vaultPoint(zz,c,ring-depth),vaultPoint(zz,a,ring-depth),col,uv((c-a)*2.2,depth));
 }
}
function facePortal(b,s,outside){
 const v=q(s),radius=v.width/2+.49,base=v.y,top=6.08,face=s+outside*.12,blockTone=[0xdbcbb5,0xd7c4af,0xe4d0b6,0xd2bda6,0xdec9af],n=17;
 // Recessed plaster above the segmented voussoir ring; the keystone stands proud.
 for(let i=0;i<n;i++){
  let aa=i*PI/n,bb=(i+1)*PI/n,L=Math.cos(aa)*(radius+.35),r=Math.cos(bb)*(radius+.35);
  b.quad('plaster',vaultPoint(s,aa,.35),vaultPoint(s,bb,.35),p(s,r,base+top,true),p(s,L,base+top,true),0xcaa58b,uv(Math.abs(r-L),2.1,L*.61,0),[.86,.86,1,1]);
  const inset=.007,pr=i===Math.floor(n/2)?.48:.33;
  const a=aa+inset,c=bb-inset,front=i===Math.floor(n/2)?face+outside*.11:face;
  b.quad('stair',vaultPoint(front,a,-.025),vaultPoint(front,c,-.025),vaultPoint(front,c,pr),vaultPoint(front,a,pr),blockTone[i%blockTone.length],uv((bb-aa)*2.25,pr,i*.22,.4),[.90,.92,.99,1]);
  b.quad('stone',vaultPoint(s,a,-.025),vaultPoint(s,c,-.025),vaultPoint(front,c,-.025),vaultPoint(front,a,-.025),0xb4a590,uv((bb-aa)*2.25,.2));
 }
 // Modest residential bridgehouse cornice and flush shuttered upper windows.
 box(b,'stair',s,0,base+top+.05,(radius+.44)*2,.19,.33,0xd9c0a5);
 for(const side of [-1,1]){
  let l=side*(radius+.15);
  for(let y=.21,i=0;y<=1.99;y+=.38,i++){
   box(b,'stair',face,l,base+y,.36,.35,.28,blockTone[(i+1)%5],.8);
  }
  box(b,'stair',face,l,base+2.07,.50,.16,.40,0xe0c8a8,.8);
  const sw=.69,sh=1.10,wl=side*1.14,y=base+4.96;
  box(b,'stair',face,wl,y,.86,1.29,.10,0xd0b59a);
  box(b,'glass',face+outside*.07,wl,y,sw,sh,.10,0x3d5553);
  for(const x of [-.32,.32]){const sl=wl+x;box(b,'paint',face+outside*.11,sl,y,.23,sh,.075,0x466252);
   for(let k=0;k<7;k++)box(b,'paint',face+outside*.16,sl,y-.42+k*.14,.19,.033,.027,0x6b7d67);
  }
  box(b,'stair',face+outside*.11,wl,y-.63,.93,.10,.31,0xe0c9ad);
 }
}
function vaultLamp(b,s,side){
 const v=q(s),base=v.y,l=edge(s,side,.41),r=edge(s,side,.09);
 const o=p(s,r,base+2.50,true),ce=p(s,l,base+2.67,true);conduit(b,'metal',ce,o,.031,0x58564e);
 box(b,'metal',s,r,base+2.47,.23,.075,.57,0x5a5348);
 box(b,'paint',s,r,base+2.396,.17,.09,.47,0xffdda1);
 for(let k=-2;k<=2;k++){const st=s+k*.085;conduit(b,'metal',p(st,r-.085,base+2.37,true),p(st,r+.085,base+2.37,true),.009,0x8b7966,4)}
}
function vault(b,from,to){
 const seg=19,long=1.55,n=Math.round((tunnelTo-tunnelFrom)/long);
 for(let j=0;j<n;j++){
  const s=tunnelFrom+j*long,e=tunnelFrom+(j+1)*long;if(!owned(s,from,to))continue;
  for(let i=0;i<seg;i++){
   const t=i/seg*PI,u=(i+1)/seg*PI;
   b.quad('brick',vaultPoint(s,t),vaultPoint(e,t),vaultPoint(e,u),vaultPoint(s,u),0xc5ac91,
    [s*.86,t*2.1,e*.86,t*2.1,e*.86,u*2.1,s*.86,u*2.1],
    [lightness(s,t),lightness(e,t),lightness(e,u),lightness(s,u)]);
  }
  for(const side of [-1,1]){
   const a=edge(s,side,.49),c=edge(e,side,.49),ya=q(s).y,ye=q(e).y;
   b.quad('stone',p(s,a,ya-.68,true),p(e,c,ye-.68,true),p(e,c,ye+2.10,true),p(s,a,ya+2.10,true),0xbcaa93,uv(long,2.78,s*.85,0),[.63*lightness(s,0),.63*lightness(e,0),1.04*lightness(e,0),1.04*lightness(s,0)]);
   // Projecting impost aligns with the brick-to-stone spring line.
   b.quad('stair',p(s,a-side*.075,ya+1.97,true),p(e,c-side*.075,ye+1.97,true),p(e,c-side*.075,ye+2.08,true),p(s,a-side*.075,ya+2.08,true),0xc1afb0,uv(long,.11));
   const pipe=(t,side)=>p(t,edge(t,side,.42),q(t).y+1.77,true);
   if(side===-1)conduit(b,'metal',pipe(s,side),pipe(e,side),.019,0x797568,5);
  }
 }
 for(let i=0;i<4;i++){const s=1901.8+i*7.1;if(owned(s,from,to))archBand(b,s,.26,.09,0xdec5a8,13)}
 if(owned(tunnelFrom,from,to))facePortal(b,tunnelFrom,-1);
 if(owned(tunnelTo,from,to))facePortal(b,tunnelTo,1);
 for(const [s,side] of [[1904.6,-1],[1914.5,1],[1923.1,-1]])if(owned(s,from,to))vaultLamp(b,s,side);
}
// The road below the Costa gap continues out beyond the course tape. It reads
// as a street crossed by the stunt, not as a lighter band on the racing line.
function crossing(b,from,to){
 const center=1366.0;if(!owned(center,from,to))return;
 const a=1361.1,z=1370.85,y=Math.min(q(a).y,q(z).y)-.45;
 for(const side of [-1,1]){
  // Keep both halves outboard of the rideable ribbon.
  const a0=edge(a,side,.25),z0=edge(z,side,.25),a1=a0+side*16,z1=z0+side*16;
  b.quad('asphalt',p(a,a0,y,true),p(z,z0,y,true),p(z,z1,y-.2,true),p(a,a1,y-.2,true),0x968f83,uv(z-a,16,2,0));
  for(const t of [a,z]){
   const x=edge(t,side,.23),o=x+side*16,sign=t===a?-1:1,ay=y+.10;
   b.quad('stair',p(t,x,ay,true),p(t+sign*.18,x,ay,true),p(t+sign*.18,o,ay-.19,true),p(t,o,ay-.19,true),0xc8c5b4,uv(.18,16));
   b.quad('flagstone',p(t+sign*.18,x,ay+.01,true),p(t+sign*1.25,x,ay+.01,true),p(t+sign*1.25,o,ay-.18,true),p(t+sign*.18,o,ay-.18,true),0xcbc6b6,uv(1.25,16));
  }
  for(let off=2.4;off<15;off+=4.4){const l=edge(center,side,off),o=l+side*2.0,h=y-.2*off/16+.016;
   b.quad('mark',p(center-.05,l,h,true),p(center+.05,l,h,true),p(center+.05,o,h-.02,true),p(center-.05,o,h-.02,true),0xc3c0a8,uv(.1,2));
  }
  // Rounded stone bollards set behind the lateral kerb.
  for(const off of [3.5,8.1,12.7]){const t=z+.43,l=edge(t,side,off),g=y+.10-.2*off/16;
   b.cyl('stair',p(t,l,g,true),p(t,l,g+.38,true),.11,.1,0xb9b6a9,8);
   b.cyl('stair',p(t,l,g+.38,true),p(t,l,g+.47,true),.1,.042,0xd5cbb6,8);
  }
 }
}
function scaffold(b,from,to,start,end,rise){
 const dx=2.45,span=Math.ceil((end-start)/dx),pitch=(end-start)/span;
 for(let i=0;i<span;i++){
  const s=start+i*pitch,e=start+(i+1)*pitch;
  if(!owned(s,from,to))continue;
  for(const side of [-1,1]){
   const at=(t,k,h)=>p(t,edge(t,side,k),q(t).y+h,true),t0=at(s,.30,-.16),t1=at(e,.30,-.16),f0=at(s,.44,-rise),f1=at(e,.44,-rise),toe=at(s,.76,-rise);
   // Tubular trestles, screw jack feet and timber stringer outside rider width.
   conduit(b,'metal',f0,t0,.036,0xabb0a8,7);if(i===span-1)conduit(b,'metal',f1,t1,.036,0xb9beb5,7);
   conduit(b,'metal',add(f0,[0,.16,0]),add(f1,[0,.16,0]),.028,0x9b9f95,6);
   conduit(b,'metal',add(f0,[0,.27,0]),add(t1,[0,-.19,0]),.022,0xa9afa9,6);
   if((i&1)===0)conduit(b,'metal',add(f1,[0,.27,0]),add(t0,[0,-.19,0]),.022,0xc3c2ae,6);
   conduit(b,'metal',toe,add(t0,[0,-.30,0]),.026,0x939e9a,6);
   b.cyl('metal',add(f0,[0,.11,0]),add(f0,[0,.19,0]),.058,.054,0xd0c9a9,7);
   b.cyl('metal',add(t0,[0,-.30,0]),add(t0,[0,-.22,0]),.058,.054,0xb9bdad,7);
   const x0=edge(s,side,.18),x1=edge(e,side,.18);
   b.quad('wood',p(s,x0,q(s).y-.25,true),p(e,x1,q(e).y-.25,true),p(e,x1,q(e).y-.06,true),p(s,x0,q(s).y-.06,true),0xb29872,uv(pitch,.19,s*.18,0));
  }
 }
}
function circleFace(b,o,r,u,normal,radius,thick,k,frontcol,edgecol){
 const inn=.001,n=36,back=add(o,mul(normal,-thick));
 for(let i=0;i<n;i++){
  const a=i*2*PI/n,z=(i+1)*2*PI/n;
  const dir=t=>add(mul(r,Math.cos(t)),mul(u,Math.sin(t)));
  const A=add(o,mul(dir(a),radius)),Z=add(o,mul(dir(z),radius));
  b.quad(k,add(o,mul(dir(a),inn)),A,Z,add(o,mul(dir(z),inn)),frontcol,uv(radius,.16));
  b.quad('metal',A,add(back,mul(dir(a),radius)),add(back,mul(dir(z),radius)),Z,edgecol,uv(thick,.12));
 }
}
function finishClock(b,from,to) {
 const s=2181.2;if(!owned(s,from,to))return;
 const v=q(s),side=1,l=edge(s,side,1.26),g=v.y+.02,Rt=R(s),Fw=F(s),black=0x3a4840;
 box(b,'stair',s,l,g+.10,.54,.21,.54,0xc5b99e);
 const column=[[.20,.19],[.32,.18],[.40,.125],[.55,.106],[.65,.087],[2.73,.069],[2.82,.095],[2.89,.066],[3.49,.056]];
 for(let j=1;j<column.length;j++){
  let [h0,r0]=column[j-1],[h1,r1]=column[j];
  b.cyl('metal',p(s,l,g+h0,true),p(s,l,g+h1,true),r0,r1,black,9);
 }
 const d=mul(Fw,-1),o=add(p(s,l,g+3.08,true),mul(d,.17));
 circleFace(b,o,Rt,up,d,.37,.16,'paint',0xe1d9b9,black);
 const inner=add(o,mul(d,.009)),center=add(inner,mul(d,.005));
 function hand(t,rad,rr,col,length=0){
  const vv=add(mul(Rt,Math.sin(t)),mul(up,Math.cos(t)));
  conduit(b,'metal',add(center,mul(vv,length)),add(center,mul(vv,rad)),rr,col,5);
 }
 for(let i=0;i<12;i++)hand(i*PI/6,.30,i%3===0?.012:.007,black,i%3===0?.235:.264);
 hand(1.55,.18,.024,black);hand(4.47,.24,.014,black);
 // Visible metal retaining bead around the opal dial.
 for(let j=0;j<32;j++){let a=2*PI*j/32,z=2*PI*(j+1)/32;const rim=t=>add(inner,add(mul(Rt,.369*Math.cos(t)),mul(up,.369*Math.sin(t))));conduit(b,'metal',rim(a),rim(z),.015,0x675d48,5);}
 // A single little cast lamp on the clock post; no invented place-name or logo.
 const ls=s+.19,post=p(ls,l,g+3.47,true);
 conduit(b,'metal',p(s,l,g+3.47,true),post,.04,black,6);
 for(let i=0;i<6;i++){const hh=[0,.06,.14,.24,.33,.37,.41],rr=[.06,.10,.133,.146,.117,.073,.045];b.cyl('paint',add(post,[0,hh[i],0]),add(post,[0,hh[i+1],0]),rr[i],rr[i+1],0xddd8c6,10)}
 b.cyl('metal',add(post,[0,.405,0]),add(post,[0,.48,0]),.125,.019,black,9);
}
// Original reference-specific set dressing. Absolute garden levels must not inherit
// the bank through distant soil. Inside the street a flush grate follows the road.
function atlas(i,c,r){const n=.004,x=i%c/c,y=Math.floor(i/c)/r;return[x+n,1-y-1/r+n,x+1/c-n,1-y-1/r+n,x+1/c-n,1-y-n,x+n,1-y-n]}
function personAt(b,s,side,offset,h,i,base,yaw=.67,marshal=false,camera=false){
 const l=edge(s,side,offset),o=p(s,l,base,true),rx=unit(add(mul(R(s),yaw),mul(F(s),-side*(1-yaw*.57)))),front=unit(cross(rx,up));
 const W=h*.46,pt=(x,ht,depth=0)=>add(add(add(o,mul(rx,x)),[0,ht,0]),mul(front,depth));
 const u=atlas(i,4,2),crop=camera||marshal?.60:1,span=(u[2]-u[0])*(1-crop)*.5;for(const idx of [0,6])u[idx]+=span;for(const idx of [2,4])u[idx]-=span;
 b.quad('crowd',pt(-W*crop,0),pt(W*crop,0),pt(W*crop,h),pt(-W*crop,h),0xffffff,u);
 if(marshal){
  // The original folded-arms reporter's silhouette remains visible under the
  // fluorescent tabard and specular retroreflective strips. All pieces bilateral.
  for(const sign of [-1,1]){
   const u=sign,vs=[pt(u*.035,h*.70,.014),pt(u*.122,h*.78,.014),pt(u*.186,h*.735,.014),pt(u*.140,h*.625,.014)];
   b.quad('paint',...vs,0xdfdc38,uv(.18,.23));
   b.quad('paint',pt(u*.032,h*.573,.014),pt(u*.147,h*.593,.014),pt(u*.158,h*.490,.014),pt(u*.025,h*.486,.014),0xd3d047,uv(.165,.12));
   b.quad('paint',pt(u*.036,h*.540,.019),pt(u*.152,h*.547,.019),pt(u*.150,h*.529,.019),pt(u*.033,h*.522,.019),0xe2e3d2,uv(.12,.025));
  }
 }
 if(camera){
  const mid=pt(.003,h*.78,.031),body=add(mid,[0,-.024,0]);b.box('rubber',body,mul(rx,.079),[0,.051,0],mul(front,.052),0x433e3d);
  const lens=add(body,mul(front,.073));b.cyl('metal',lens,add(lens,mul(front,.12)),.047,.060,0x3a3a3c,10);b.cyl('glass',add(lens,mul(front,.122)),add(lens,mul(front,.128)),.045,.044,0x618586,12);
 }
}
function pad(b,s,side,off,g,h=1.18){const l=edge(s,side,off),w=.30;
 b.cyl('metal',p(s,l,g-.10,true),p(s,l,g+h+.27,true),.052,.05,0x777466,8);
 for(const [y,ry,r0,r1,c] of [[0,.085,.115,.183,0xa74a3c],[.085,h-.08,.183,.185,0xb95240],[h-.08,h,.185,.13,0xba5e4a]]){
  b.cyl('paint',p(s,l,g+y,true),p(s,l,g+ry,true),r0,r1,c,9);
 }
 for(const y of [.18,h-.19])b.cyl('glove',p(s,l,g+y,true),p(s,l,g+y+.028,true),.186,.186,0x735146,9);
}
function stripTape(b,s0,s1,side,o0,o1,y0,y1){
 const n=Math.ceil((s1-s0)/.21),P=(k,up)=>{const t=k/n,s=s0+(s1-s0)*t,w=edge(s,side,o0+(o1-o0)*t),g=y0+(y1-y0)*t-.13*Math.sin(PI*t),h=g+.057+(up?.05:0);return p(s,w,h,true)};
 for(let j=0;j<n;j++){b.quad('paint',P(j,0),P(j+1,0),P(j+1,1),P(j,1),j%2?0xe3dfc4:0x9e3531,uv(.22,.05))}
}
function foliageAt(b,s,side,offset,z,w,h,id,rotation){
 const o=p(s,edge(s,side,offset),z,true),A=F(s),B=R(s);let a=add(mul(A,Math.cos(rotation)),mul(B,Math.sin(rotation)));a=mul(a,w*.5);
 b.quad('foliage',sub(o,a),add(o,a),add(add(o,a),[0,h,0]),add(sub(o,a),[0,h,0]),0xd5d9bb,atlas(id,2,2));
}
function landingSurrounds(b,from,to){
 // At the lip itself the airborne line is straight. The dark, lower-side wing
 // visibly joins the playable receiving deck; no fake second rideable branch.
 for(let s=446;s<459;s+=.62){if(!owned(s,from,to))continue;
  let t=Math.min(459,s+.59),u=s-446;const skirt=(v)=>.62+.65*Math.max(0,1-(v-446)/13);
  const o0=edge(s,-1,.035),o1=edge(t,-1,.035),e0=o0-skirt(s),e1=o1-skirt(t);
  const y0=p(s,o0,-.025)[1],y1=p(t,o1,-.025)[1];
  b.quad('wood',p(s,o0,y0,true),p(t,o1,y1,true),p(t,e1,y1-.07,true),p(s,e0,y0-.07,true),u%4>.9?0x858175:0x969084,uv(skirt(s),.59,s*.77,0));
  b.quad('wood',p(s,e0,y0-.32,true),p(t,e1,y1-.32,true),p(t,e1,y1-.07,true),p(s,e0,y0-.07,true),0x504c44,uv(.59,.25));
 }
 for(const [s,side,off] of [[433.1,1,1.2],[440.6,1,1.4],[454.6,-1,2.12]])if(owned(s,from,to))pad(b,s,side,off,gardenLevel(s)-.07,1.26);
 for(let i=0;i<21;i++){const s=433.7+i*1.38;if(!owned(s,from,to))continue;
  const side=i%3?1:-1,off=(side===1?2.50:2.68)+.72*Math.abs(Math.sin(i*4.95));
  personAt(b,s,side,off,1.52+.24*(.5+.5*Math.cos(i*2.3)),[0,1,7,4,3,2,5,6][(i*5)%8],gardenLevel(s)+.025, .45+(i%4)*.07,i===5);
 }
 for(const [s,side,off,h,w,sp,rot] of [
  [427.2,1,4.8,5.8,4.4,2,.10],[433.7,1,4,2.1,3.2,3,.4],[438.2,1,4.8,7.5,4.5,0,.32],
  [439.6,1,4.4,6.0,4.8,2,.85],[441.3,1,5,3.5,4.9,0,.13],[444.6,1,3.8,2.1,3.5,3,.78],
  [447.5,-1,4.8,4.5,3.8,0,1.10],[450.7,1,4.7,6.7,4.5,2,.38],[456.3,-1,5.9,5.2,3.6,0,.59],[458.6,1,4.2,2.5,3.9,3,.1],
  [444.0,-1,3.5,1,3.1,3,.05],[448.9,-1,3.4,1.65,4.0,3,.14],[456,-1,3.5,1.95,3.5,3,.32]
 ])if(owned(s,from,to))foliageAt(b,s,side,off,gardenLevel(s)-.075,w,h,sp,rot);
 // Closest wrapped shade tree along the outside of the bank, not a blocking flag.
 const s=438.4;if(owned(s,from,to)){
  const o=p(s,edge(s,1,2.11),gardenLevel(s)-.10,true),v=(a,h,l)=>add(o,add(mul(F(s),a),add([0,h,0],mul(R(s),l))));
  b.cyl('wood',v(0,0,0),v(.19,4.2,.20),.22,.14,0x82735e,9);b.cyl('wood',v(.19,4.2,.20),v(.29,5.7,.38),.14,.065,0x8e8169,8);
  for(const [h,a,d] of [[2.82,.83,.54],[3.54,-.62,.65],[4.02,-1.0,.55]])b.cyl('wood',v(.11,h,.12),v(a,h+.82,d),.092,.048,0x897a64,7);
  for(const h of [.6,.84,2.63,2.80])b.cyl('paint',v(.044*h,h,.048*h),v(.044*(h+.12),h+.12,.048*(h+.12)),.213-h*.014,.212-h*.014,0xbf493e,10);
 }
}
function entrance(b,from,to){
 const S=1198.1,rad=.88,spring=1.89,g=q(S).y,ht=g+4.75,offset=.74;
 const W=(s,h,depth=0)=>p(s,edge(s,1,offset+depth),h,true);
 // Cut a genuine arch into the fragmented pink façade (not an arched sticker).
 const pos=(ang,depth=0,grow=0)=>W(S+(rad+grow)*Math.cos(ang),g+spring+(rad*1.10+grow)*Math.sin(ang),depth);
 const sections=[1190.0,1192.2,1194.3,1196.0,S-rad,S+rad,1200.7,1203.1,1205.7];
 for(let i=0;i<sections.length-1;i++){
  const a=sections[i],e=sections[i+1];if(!owned(a,from,to)||i===4)continue;
  const y0=q(a).y-.20,y1=q(e).y-.20,top=ht+(i>5?.10:0);
  b.quad('plaster_spalled',W(a,y0),W(e,y1),W(e,top),W(a,top),0xdc897d,uv(e-a,top-(y0+y1)/2,a*.33,0),[.76,.72,.98,1]);
  b.quad('plaster',W(a,y0,-.015),W(e,y1,-.015),W(e,y1+.75,-.015),W(a,y0+.75,-.015),0xa19b91,uv(e-a,.75,a*.35,0));
  b.quad('stair',W(a,top),W(e,top),W(e,top+.10,-.06),W(a,top+.10,-.06),0xe1c3b0,uv(e-a,.11));
 }
 if(owned(S,from,to)){
  const n=18,T=(s,h,depth)=>W(s,h,depth);for(let i=0;i<n;i++){
   const a=i*PI/n,c=(i+1)*PI/n,A=pos(a),C=pos(c),Au=W(S+rad*Math.cos(a),ht),Cu=W(S+rad*Math.cos(c),ht);
   b.quad('plaster_spalled',A,C,Cu,Au,0xdb8b7d,uv(Math.abs(rad*(Math.cos(a)-Math.cos(c))),ht-g-spring,a,0));
   b.quad('stair',pos(a+.006,-.046),pos(c-.006,-.046),pos(c-.006,-.046,.128),pos(a+.006,-.046,.128),i%3?0xd7b1a4:0xcfa69a,uv(rad*PI/n,.128));
   b.quad('plaster',pos(a,-.042),pos(c,-.042),pos(c,.205),pos(a,.205),0xa28b7b,uv(rad*.18,.25));
   // The previous centre-first degenerate quad duplicated A as D, producing
   // an identically zero face normal and a pitch-black semicircle on native GL.
   // Keep the SAME triangle and aperture; duplicate the third corner, not its
   // origin. Sample a continuous glazed opening across all 18 sectors.
   const uvs=atlas(3,2,2),u0=uvs[0]+.035,u1=uvs[2]-.035,v0=uvs[1]+.130,v1=uvs[5]-.037;
   const pane=(angle)=>[u0+(u1-u0)*(.5+.5*Math.cos(angle)),v0+(v1-v0)*Math.sin(angle)];
   const uc=(u0+u1)/2; b.quad('window_inset',T(S,g+spring,.208),pos(c,.208),pos(a,.208),pos(a,.208),i%6===0?0xdde3dc:0xf6f0e4,[uc,v0,...pane(c),...pane(a),...pane(a)]);
  }
  for(const side of [-1,1]){let x=S+rad*side,k=.13*side;
   b.quad('stair',W(x,g-.05,-.046),W(x+k,g-.05,-.046),W(x+k,g+spring,-.046),W(x,g+spring,-.046),0xd2aea1,uv(.13,spring));
   b.quad('plaster',W(x,g-.04,-.042),W(x,g-.04,.205),W(x,g+spring,.205),W(x,g+spring,-.042),0x8c7d71,uv(.25,spring));
  }
  b.quad('door',W(S-rad,g-.04,.205),W(S+rad,g-.04,.205),W(S+rad,g+spring,.205),W(S-rad,g+spring,.205),0xfff6df,atlas(1,2,2));
  b.quad('flagstone',W(S-rad-.18,g+.037,-.32),W(S+rad+.18,g+.037,-.32),W(S+rad+.18,g+.053,.24),W(S-rad-.18,g+.053,.24),0xbdb6a7,uv(1.95,.56));
  for(let j=0;j<8;j++){let ss=S-3.5+j*.82,h=.28+((j*23)%7)*.087,w=.19+.04*(j%4);
   const y=q(ss).y+.38;b.quad('wear',W(ss-w,y,-.020),W(ss+w,y,-.020),W(ss+w,y+h,-.020),W(ss-w,y+h,-.020),0xebddc9,atlas(j%4,4,1));
  }
 }
 const ss=1194.75;if(owned(ss,from,to))personAt(b,ss,1,.55,1.68,1,q(ss).y+.041,.77,false,true);
 const ss2=1199.45;if(owned(ss2,from,to))personAt(b,ss2,1,.55,1.70,2,q(ss2).y+.04,.75,true);
 const bnd=1201.0;if(owned(bnd,from,to))pad(b,bnd,-1,.21,q(bnd).y+.015,1.26);
 for(const [a,e,side] of [[1194.1,1197.3,1],[1197.3,1200.8,1],[1200.8,1202.6,1]])if(owned(a,from,to)){
  const y0=q(a).y+.72,y1=q(e).y+.72;stripTape(b,a,e,side,.21,.19,y0,y1);
  b.cyl('metal',p(a,edge(a,side,.225),.03),p(a,edge(a,side,.225),.90),.015,.014,0x74756a,6);
 }
}
function gutter(b,from,to){
 const board=1226.4;if(owned(board,from,to)){
  // Stepped plywood: the travel-facing face skirts the shoulder, not the bars.
  // The notch underneath leaves the stone gutter and its sloping invert legible.
  const y=q(board).y,W=(s,off,h)=>p(s,edge(s,1,off),y+h,true),a=[board-.83,.91],c=[board+.71,.095],d=[board+1.37,.14],back=[board+1.55,1.04];
  const face=(v,z,y0,y1,col)=>{const aa=W(...v,y0),cc=W(...z,y0),up1=W(...z,y1),up0=W(...v,y1);b.quad('plywood',aa,cc,up1,up0,col,uv(Math.hypot(z[0]-v[0],z[1]-v[1]),y1-y0,v[0]*.28,0),[.77,.82,1,.98]);};
  face(a,c,.22,1.29,0xf5eee2);face(c,d,.22,1.29,0xecddc8);face(d,back,.22,1.29,0xe0d3bd);
  const topA=[board-.21,1.07],topC=[board+.91,.37],topD=[board+1.28,.43];
  face(topA,topC,1.27,2.16,0xf0e8d9);face(topC,topD,1.27,2.16,0xeadaC2);
  for(const [u,v,H] of [[a,c,1.29],[c,d,1.29],[topA,topC,2.16],[topC,topD,2.16]]){
   const U=W(...u,H),V=W(...v,H),O=mul(R(board),.035);b.quad('wood',U,V,add(V,O),add(U,O),0xc9ab7e,uv(Math.hypot(v[0]-u[0],v[1]-u[1]),.035));
  }
  for(const t of [.07,.92])for(const h of [.34,1.16]){const P=W(a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t-.01,h);b.cyl('metal',P,add(P,mul(F(board),-.015)),.012,.012,0x736b5c,6);}
  // Actual cavity in the shoulder, dark under the board; never an invisible hitbox.
  b.quad('stone',W(board-.99,.12,.017),W(board+1.48,.11,.017),W(board+1.49,1.03,-.15),W(board-.98,1.03,-.15),0x544c3f,uv(2.5,.92));
  const brace=(s)=>{const a=p(s,edge(s,1,.85),.05),d=p(s,edge(s,1,1.18),1.77);conduit(b,'wood',a,d,.050,0x987d59,5)};brace(board-.35);brace(board+.76);
 }
 const grate=1223.82;if(owned(grate,from,to)){
  const a=grate-.33,e=grate+.34,l=-.51,r=-.13,Z=(s,l,dy=.006)=>p(s,l,dy);
  b.quad('metal',Z(a,l),Z(e,l),Z(e,r),Z(a,r),0x454a43,uv(e-a,r-l));
  for(let i=0;i<11;i++){const t=a+.028+i*.059;b.quad('metal',Z(t,l+.025,.009),Z(t+.022,l+.025,.009),Z(t+.022,r-.025,.009),Z(t,r-.025,.009),0x969991,uv(.022,.35));}
  for(const lat of [l,r-.024])b.quad('metal',Z(a,lat,.010),Z(e,lat,.010),Z(e,lat+.024,.010),Z(a,lat+.024,.010),0xa6a69c,uv(.67,.024));
 }
}

// Two different boundary profiles reproduce the visual pinch. Right: tall rough
// masonry and a pipe. Left: lower grey plaster with an irregular sloping crown.
// This geometry replaces the stock random frontages on this short reach.
function gutterWalls(b,from,to){
 const start=1212,end=1242,d=1.5,n=(end-start)/d;
 const off=(s,side)=>side===1?.96+.16*Math.sin(s*.54):.40+.08*Math.sin(s*.65);
 const height=(s,side)=>side===1?3.63+.23*Math.sin(s*.27)+.13*Math.sin(s*.81):1.72+.19*Math.sin(s*.53);
 const W=(s,side,delta,h)=>p(s,edge(s,side,off(s,side)+delta),h);
 for(let i=0;i<n;i++){const a=start+i*d,e=a+d;if(!owned(a,from,to))continue;
  for(const side of [-1,1]){
   let h0=height(a,side),h1=height(e,side),inset=-.015,cap=side===1?.08:.074;
   const A=W(a,side,0,-.22),E=W(e,side,0,-.22),U=W(a,side,0,h0),V=W(e,side,0,h1),outA=W(a,side,.38,h0+.018),outE=W(e,side,.38,h1+.018);
   b.quad(side===1?'rubble_wall':'plaster_spalled',A,E,V,U,side===1?0xa3a299:0xbab0a8,[a*.94,-.22,e*.94,-.22,e*.94,h1*.91,a*.94,h0*.91],[.60,.64,1,.94]);
   b.quad(side===1?'stone':'stair',U,V,outE,outA,side===1?0xb4afa2:0xc5bdb1,uv(d,.39)); // stone coping only, not a race barrier
   if(side===-1) b.quad('stair',W(a,side,inset,.0),W(e,side,inset,.0),W(e,side,inset,.17),W(a,side,inset,.17),0x928d81,uv(d,.17));
   if(i===0||i===n-1){const s=i===0?a:e,h=height(s,side);b.quad('stone',W(s,side,0,-.21),W(s,side,.38,-.21),W(s,side,.38,h+.018),W(s,side,0,h),0xa6a293,uv(.38,h));}
   const hd=side===1?1.15:.60,dist=side===1?-.038:-.103;
   const u=W(a,side,dist,hd),v=W(e,side,dist,hd);conduit(b,'metal',u,v,side===1?.014:.030,side===1?0x6c7169:0xb2b1a6,6);
   if(i%2===0){const s=a+.20;conduit(b,'metal',W(s,side,.005,hd-.095),W(s,side,dist,hd),.014,0x696a63,5)}
   if(side===-1&&i%3===0){let s=(a+e)/2,h=.47+((i*11)%9)*.06;
    b.quad('wear',W(s-.58,side,-.019,.12),W(s+.58,side,-.019,.12),W(s+.58,side,-.019,h),W(s-.58,side,-.019,h),0xc8c0ae,atlas(i%4,4,1));}
  }
 }
 for(const [s,of,h,j] of [[1213,-1,3.2,2],[1219,1,4.4,2],[1230,-1,2.5,3],[1235,1,3.7,2],[1240,-1,3.3,0]]){
  if(!owned(s,from,to))continue;const side=of,y=q(s).y+height(s,side)-.27;
  // Only a few crowns: preserve sky gaps and the irregular silhouette in D.
  foliageAt(b,s,side,3.2,y,3.0,h,j,.31);
 }
}

export function addLandmarks(batch,from,to){
 if(!batch||!Number.isFinite(from)||!Number.isFinite(to)||from>=to)return;
 if(to>399&&from<470){garden(batch,from,to);landingSurrounds(batch,from,to)}
 if(to>1189&&from<1207)entrance(batch,from,to);
 if(to>1223&&from<1228)gutter(batch,from,to);
 if(to>1211&&from<1243)gutterWalls(batch,from,to);
 if(to>1342&&from<1385){scaffold(batch,from,to,1344,1361.1,1.63);scaffold(batch,from,to,1371,1382.5,1.42);crossing(batch,from,to)}
 if(to>1692&&from<1736){scaffold(batch,from,to,1695,1711.0,1.86);scaffold(batch,from,to,1720.0,1730.8,1.38)}
 if(to>1896&&from<1929)vault(batch,from,to);
 if(to>2179&&from<2183)finishClock(batch,from,to);
}
