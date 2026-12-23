// Caruggi V2: four reference-led architectural sets, in world metres. The
// course sampler and real level heights, not the perspective image, place them.
import {sampleCourse} from '../course.mjs';
import {add,sub,mul,mix,unit,cross,rand} from './mesh.js';
import {atlasUV} from './materials.js';
const PI=Math.PI, own=(s,a,z)=>s>=a&&s<z,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const cache=new Map, q=s=>{let a=cache.get(s);if(!a){a=sampleCourse(s);if(cache.size>6200)cache.clear();cache.set(s,a)}return a};
const F=s=>{let v=q(s);return[Math.sin(v.heading),0,-Math.cos(v.heading)]},R=s=>{let v=q(s);return[v.rx,0,v.rz]};
const P=(s,l,y)=>{let v=q(s);return[v.x+v.rx*l,y,v.z+v.rz*l]};
const G=(s,l,h=0)=>{let v=q(s);return P(s,l,v.y-l*Math.tan(v.bank)+h)};
const E=(s,k,x=0)=>k*(q(s).width*.5+x);
const W=(s,k,x,h)=>P(s,E(s,k,x),h);
const H=(s,k,x,h)=>G(s,E(s,k,x),h);
const U=(w,h,x=0,z=0)=>[x,z,x+w,z,x+w,z+h,x,z+h];const up=[0,1,0];
function box(b,key,s,k,x,y,w,h,d,col){b.box(key,W(s,k,x,y),mul(F(s),w*.5),[0,h*.5,0],mul(R(s),d*.5),col)}
function span(b,k,a,z,r,c,n=6){b.cyl(k,a,z,r,r,c,n)}
const rd=s=>{const v=q(s),f=v.feature;if(!f||!Number.isFinite(f.lip))return v.y;const t=cl((s-f.from)/(f.to-f.from));return q(f.from).y*(1-t)+q(f.to).y*t};
export const edgeSets=[
 // Intervals deliberately asymmetric: retaining gardens opposite house fronts.
 [88,188,-1,'olive'],[192,264,1,'warm'],[267,346,-1,'steps'],
 [567,628,-1,'olive'],[768,799,1,'steps'],[890,916,-1,'olive'],
 [952,1040,1,'rose'],[978,1060,-1,'steps'],[1040,1128,1,'warm'],
 [1117,1174,-1,'olive'],[1177,1205,-1,'close'],[1243,1259,1,'steps'],
 [1463,1518,-1,'warm'],[1520,1582,1,'steps'],[1762,1800,-1,'olive'],
 [1932,1956,-1,'rose'],[2022,2050,1,'warm'],[2080,2122,-1,'steps']
];
// A main-world block whose center lies inside one of these runs is replaced.
export function replacesStreetBlock(s,side){return s<62||edgeSets.some(([a,z,k])=>k===side&&s>=a&&s<z)}
function startSet(b,from,to){
 const x0=6,x1=62.1,d=1.72,hw=s=>2.62+.98*Math.exp(-((s-30)**2)/190)+.12*Math.sin(s*.18);
 for(let j=0;x0+j*d<x1;j++){const a=x0+j*d,z=Math.min(x1,a+d),mid=(a+z)*.5;if(!own(a,from,to))continue;
  const y=q(mid).y,wall=(s,h,off=0)=>H(s,-1,.11+off,h),u=hw(a),v=hw(z);
  // Concrete backing carries individually bolted grey sheet cladding above the kickplate.
  b.quad('plaster',wall(a,-.14,.045),wall(z,-.14,.045),wall(z,v+.12,.045),wall(a,u+.12,.045),0x9c9a91,U(d,u,a*.36,0));
  let aa=a+.008,zz=z-.010,l=.67+.026*Math.sin(mid*.50),m=1.45+.020*Math.sin(mid*.23),dr=.018*Math.sin(j*1.55);
  for(const [lo,top,co] of [[l,m, j%4?0xb4b4b3:0xaaa9a7],[m+.009,(u+v)/2-.012,j%3?0xa5a6a6:0xacaaab]]){
   const t0=top>2?u:top,t1=top>2?v:top;
   b.quad('paint',wall(aa,lo,dr),wall(zz,lo,-dr),wall(zz,t1,-dr),wall(aa,t0,dr),co,[a*.60,lo,z*.60,lo,z*.60,t1,a*.60,t0],[.91,.93,.99,1]);
  }
  b.quad('paint',wall(a,-.04,-.025),wall(z,-.04,-.025),wall(z,l,-.025),wall(a,l,-.025),j%5?0xc2683f:0xbd633b,U(d,l,a*.57,0));
  // Irregular sheet seams, return strip at plate head, and two visible fixing straps.
  const sa=wall(a,l,-.035),sb=wall(z,l,-.035);span(b,'metal',sa,sb,.009,0x746e60,5);
  for(const t of [a+.09,z-.09]){const c=wall(t,.84,-.049);b.cyl('metal',c,add(c,mul(R(t),.020)),.025,.029,0x7a796f,8);if(j%2===0){const base=wall(t,m+.085,-.029);span(b,'metal',base,wall(t,m+.175,-.030),.014,0x868b86,5)}}
  // Plywood boards at right are solid edge-to-edge and capped in black rubber.
  const board=(s,h,off=0)=>H(s,1,.086+off,h),y1=.78+.033*Math.sin(a*.29),y2=.78+.033*Math.sin(z*.29);
  b.quad('plywood',board(a,-.06),board(z,-.06),board(z,y2),board(a,y1),j%3?0xf0dcbb:0xe9d0af,U(d,.88,a*.61,0));
  const A=board(a,y1-.044,-.018),Z=board(z,y2-.044,-.018),Ar=board(a,y1+.016,.077),Zr=board(z,y2+.016,.077);
  b.quad('rubber',A,Z,Zr,Ar,0x5e594c,U(d,.10));if(j%4===1){let t=mid+.25,c=board(t,y1+.02,-.024);span(b,'paint',c,add(c,[.01,.080,.015]),.012,0xa54843,6);span(b,'paint',c,board(t+.10,.85,-.014),.007,0xc75b53,5)}
 }
 // The station building visible behind the wall is shallow and functional.
 if(own(18,from,to)){
  const s=18,base=q(s).y,k=-1,off=4.65,ff=F(s),rr=R(s),O=W(s,k,off,base);
  const pt=(x,h,l)=>add(O,add(mul(ff,x),add([0,h,0],mul(rr,l))));
  b.box('plaster',pt(-2,2.22,0),mul(ff,6.5),[0,2.25,0],mul(rr,1.75),0xb9ab97);
  b.box('metal',pt(-1.97,4.53,0),mul(ff,6.7),[0,.085,0],mul(rr,1.97),0x8e8e86);
  for(let j=0;j<6;j++){const x=-7.3+j*1.93;const f=(dx,h)=>pt(x+dx,h,1.77);b.quad('glass',f(-.76,2.7),f(.76,2.7),f(.76,3.93),f(-.76,3.93),0x728685,U(1.5,1.23));span(b,'metal',f(0,2.71),f(0,3.91),.025,0xb4b3a7);}
 }
}
function stoneLeaf(b,s,k,x,y,w,ht,sp,rot){const o=W(s,k,x,y),aa=unit(add(mul(F(s),Math.cos(rot)),mul(R(s),Math.sin(rot)))),r=mul(aa,w*.5),u=atlasUV(sp,2,2,.006);if(sp===2){u[1]+=(u[7]-u[1])*.34;u[3]=u[1]}b.quad('foliage',sub(o,r),add(o,r),add(add(o,r),[0,ht,0]),add(sub(o,r),[0,ht,0]),0xcad1aa,u)}
// Locally raised deck slats, anchored cross members and a proper branch-filled
// terrace change the bank from a uniformly textured bridge into a recognisable takeoff.
function bankSet(b,a,z){
 const f=q(438).feature,side=1;
 for(const [aa,zz,landing] of [[421,438,0],[446,459,1]]){
  const spacing=landing?.265:.245;
  for(let j=0;aa+j*spacing<zz;j++){
   const s=aa+j*spacing,e=Math.min(zz,s+spacing-.019);if(!own(s,a,z))continue;
   const ws=q(s).width*.5,we=q(e).width*.5,h=.016+.004*Math.sin(j*1.78),col=landing?([0x929088,0xa19b8d,0x918d82,0x9c9585][j%4]):([0x665f56,0x726b62,0x655f59,0x807970,0x726b63][j%5]);
   for(let i=0;i<2;i++){const l0=i===0?-1:-.16,l1=i===0?-.16:1;
    const v=[G(s,ws*l0,h),G(s,ws*l1,h+.003*Math.sin(j)),G(e,we*l1,h),G(e,we*l0,h)];
    b.quad('wood',...v,col,[l0*ws*.78,1.8*j,j%5+l1*ws*.78,1.8*j,j%5+l1*we*.78,1.8*j+(e-s)*.42,l0*we*.78,1.8*j+(e-s)*.42]);
   }
   // Nails in paired rows along dark right margin. Slightly staggered.
   if(j%2===1){for(const k of [-1,1]){let l=k*(ws-.15),y=G(s+.05,l,h+.004);b.cyl('metal',y,add(y,[0,.006,0]),.012,.013,0x807a6e,5)}}
   if(j%9===1||Math.abs(zz-e)<spacing){for(let k of [-1,1]){const l0=E(s,k,.09),l1=E(e,k,.09),y=rd(s)-.06;span(b,'wood',P(s,l0,y),G(s,l0,-.12),.095,0x8b7963,8);span(b,'metal',P(s,l0,y+.16),G(Math.min(s+1.4,zz),l1,-.09),.031,0x776d59,6)}}
  }
 }
 // The real landing falls into a lower, shaded crossing. These are its continuations
 // beyond the measured ride envelope, not a duplicated, nonfunctional stunt route.
 const a0=438.6,z0=446.1,t0=rd(443.3)-1.25;
 if(own(442.2,a,z))for(const k of [-1,1]){
  const at=(s,d,h)=>W(s,k,d,t0+h-.039*d);
  b.quad('asphalt',at(a0,.14,0),at(z0,.14,0),at(z0,11.2,0),at(a0,11.2,0),0x827d70,U(z0-a0,11.06));
  for(let s of [a0,z0]){const sign=s===a0?-1:1;b.quad('flagstone',at(s,.14,.085),at(s+sign*.31,.14,.085),at(s+sign*.31,11.2,.085),at(s,11.2,.085),0xc2b9a6,U(.31,11.06));}
 }
 // Thick plane-tree boughs create an actual close-range silhouette and dapple cast.
 for(const [s,k,off,Ht] of [[423.8,-1,3.1,5.9],[430.1,1,2.0,6.0],[438.5,1,2.15,7.2],[440.5,-1,3.9,5.85],[451.9,-1,4.0,6.6],[453.5,1,2.8,6.1],[463.8,-1,4.5,6.1]]){
  if(!own(s,a,z))continue;const o=W(s,k,off,rd(s)-.12),f=F(s),r=R(s),pt=(u,h,d)=>add(o,add(mul(f,u),add([0,h,0],mul(r,k*d))));
  const joints=[[0,0,0,.19],[.23,Ht*.26,.02,.173],[.08,Ht*.49,.105,.138],[-.25,Ht*.73,.11,.093],[.16,Ht*.92,.29,.055]];
  for(let j=1;j<joints.length;j++){const A=joints[j-1],B=joints[j];b.cyl('wood',pt(...A),pt(...B),A[3],B[3],0x837b68,9)}
  for(let i=0;i<6;i++){const t=2.31+i*.53,bend=pt(Math.sin(i*2.8)*1.21,t+.77,Math.cos(i*2.13)*.74+.64),end=pt(Math.sin(i*2.8)*1.86,t+1.28,Math.cos(i*2.13)*1.10+.82);b.cyl('wood',pt(.05,t,.07),bend,.080,.046,0x817d69,7);b.cyl('wood',bend,end,.046,.016,0x817b66,6)}
  for(let j=0;j<3;j++)stoneLeaf(b,s+(j-1)*.74,k,off+.53+(j%2)*.31,rd(s)+Ht*.61+(j%2)*.27,3.4+.44*j,2.9+.56*j,2,.32+j*.94);
 }
}
// Set piece: alternating terrace garden, physical doorway in real recess, arched
// worn spring, tall masonry and occupied upper rim; house loads no imported video.
function terraceSet(b,from,to,block){
 const [a,z,k,type]=block,hill=type==='olive'||type==='steps'||type==='close',rose=type==='rose';
 const lane=type==='close'?.23:type==='steps'?.33:hill?.40:.47,kind=hill?'rubble_wall':rose?'plaster_spalled':'plaster',seed=Math.round(a*11)+(k+1)*13,Rand=rand(seed),rh=[.93,1.3,2.08,.82,1.52,1.99];
 const wave=s=>.30*Math.sin(s*.073+seed)+.105*Math.cos(s*.24);
 const sideOffset=s=>Math.max(.15,lane+ .14*Math.sin(s*.099+seed)+.084*Math.cos(s*.248));
 const ht=s=>hill?(type==='close'?1.67:type==='steps'?2.20:2.78)+wave(s):4.53+wave(s);
 const P0=(s,off,y)=>W(s,k,sideOffset(s)+off,y);
 // Variable parcel boundaries are independent of render chunks.
 let t=a,ii=0;while(t<z-.2){
  const spanLen=(hill?7.1:8.45)+Rand()*(hill?3.8:5.3),end=Math.min(t+spanLen,z),len=end-t;
  const start=t; t=end;const i=ii++; if(end<from-1||start>to+1||len<.26)continue;
  const ms=(start+end)*.5,base=q(ms).y,rawTop=base+ht(ms),col=hill?([0xb3afa3,0x9da09a,0xbbb9a7,0xb0a599][i%4]):rose?([0xd8ada2,0xdcb5a9,0xcd9c91,0xd3aa9b][i%4]):([0xd4c3a2,0xc8ae94,0xd3b099,0xc7bca8][i%4]);
  const gate=(hill?i%3===1:i%3!==0)&&len>4.65,center=start+len*(.44+.08*Math.sin(i*4.2)),cw=hill?.61:.69,breaks=gate?[start,center-cw,center+cw,end]:[start,end],top=gate?Math.max(rawTop,q(center).y+(hill?2.42:2.92)):rawTop;
  for(let m=1;m<breaks.length;m++){if(gate&&m===2)continue;let first=breaks[m-1],last=breaks[m],step=1.38,count=Math.ceil((last-first)/step);
   for(let j=0;j<count;j++){let t0=first+(last-first)*j/count,t1=first+(last-first)*(j+1)/count;if(!own(t0,from,to))continue;
    const y0=q(t0).y-.12,y1=q(t1).y-.12,T0=top+.04*Math.sin(t0*.72),T1=top+.04*Math.sin(t1*.72),uv=[t0*.92,y0,t1*.92,y1,t1*.92,T1,t0*.92,T0];
    b.quad(kind,P0(t0,0,y0),P0(t1,0,y1),P0(t1,0,T1),P0(t0,0,T0),col,uv,[.68,.66,.96,1]);
    if(!hill){const h0=.56+.08*Math.sin(t0*.63),h1=.56+.08*Math.sin(t1*.63);b.quad('plaster',P0(t0,-.024,y0),P0(t1,-.024,y1),P0(t1,-.024,y1+h1),P0(t0,-.024,y0+h0),0x978f80,U(t1-t0,.58,t0*.91,0));}
    const depth=.37,cap=.083;b.quad('stair',P0(t0,-.042,T0-cap),P0(t1,-.042,T1-cap),P0(t1,-.042,T1+.028),P0(t0,-.042,T0+.028),0xc0b5a2,U(t1-t0,.12));
    b.quad('stair',P0(t0,-.042,T0+.028),P0(t1,-.042,T1+.028),P0(t1,depth,T1+.016),P0(t0,depth,T0+.016),0xc6b9a5,U(t1-t0,depth+.042));
    if(hill){b.quad('dirt',P0(t0,depth,T0),P0(t1,depth,T1),P0(t1,depth+2.6,T1+.07),P0(t0,depth+2.6,T0+.07),0xadab8a,U(t1-t0,2.6));}
    // Aged lime running from an individual masonry joint rather than uniform grime.
    if((j+i*3)%5===1){let n=(t0+t1)*.5,w=.10+.08*(i%3),g=q(n).y,h=.45+(i%7)*.12;
     b.quad('wear',P0(n-w,-.018,g+.08),P0(n+w,-.018,g+.08),P0(n+w,-.018,g+h),P0(n-w,-.018,g+h),0xd8cdbd,atlasUV((i+j)%4,4,1));}
    if(hill&&i%3!==2&&type!=='close'){const h=.71+.069*Math.cos(ms*2.2),d0=q(t0).y+h,d1=q(t1).y+h;
     span(b,'metal',P0(t0,-.088,d0),P0(t1,-.088,d1),.024,0x737872,6);
     if(j%2===0)span(b,'metal',P0(t0,0,d0-.10),P0(t0,-.088,d0),.012,0x6f7169,5);}
   }
  }
  if(own(center,from,to)&&gate){
   const ground=q(center).y+.069,level=ground+(hill?.25:.070),opening=hill?1.67:2.00,arch=hill?.17:.53;
   // Cut out the stone/plaster arch, reveal lintel stone thickness and the deep cool return.
   const recess=.37,H=(ss,offset,h)=>P0(ss,offset,h),N=13;
   for(let n=0;n<N;n++){const i0=PI*n/N,i1=PI*(n+1)/N;const arc0=(t,off,rad=0)=>H(center+(cw+rad)*Math.cos(t),off,level+opening+(arch+rad)*Math.sin(t));const x=center+cw*Math.cos(i0),xx=center+cw*Math.cos(i1);
    b.quad(kind,arc0(i0,0),arc0(i1,0),H(xx,0,top),H(x,0,top),col,U(Math.abs(x-xx),Math.max(.1,top-level-opening)));
    b.quad('stair',arc0(i0,-.023),arc0(i1,-.023),arc0(i1,recess),arc0(i0,recess),0x958777,U(.15,recess));b.quad('stair',arc0(i0+.003,-.034),arc0(i1-.003,-.034),arc0(i1-.003,-.034,.098),arc0(i0+.003,-.034,.098),0xc9b8a3,U(.16,.098));
    // Dark fanlight has real upper arch reveal.
    b.quad('glass',H(center,recess,level+opening-.004),arc0(i0,recess),arc0(i1,recess),H(center,recess,level+opening-.004),0x5e665a,U(cw,arch));
   }
   for(const sign of [-1,1]){let t=center+cw*sign; b.quad('stair',H(t,0,ground-.1),H(t,recess,ground-.1),H(t,recess,level+opening),H(t,0,level+opening),0xaca18c,U(recess,opening));}
   b.quad('door',H(center-cw,recess,level),H(center+cw,recess,level),H(center+cw,recess,level+opening),H(center-cw,recess,level+opening),hill?0xa2a397:0xc2bcb0,atlasUV(hill?(i%2?1:0):(i%3?0:3),2,2,.005));
   // Three real shallow steps recessed into a garden dwelling. Their outside edge never enters the track.
   const ct=hill?3:1;for(let n=0;n<ct;n++){const t=ground+(level-ground)*(n+1)/ct,x=-.088+n*.13,d=.15;const A=H(center-cw-.095,x,t),Z=H(center+cw+.09,x,t),D=H(center-cw-.10,x+d,t),C=H(center+cw+.09,x+d,t);
    b.quad('flagstone',A,Z,C,D,0xcac1a9,U(cw*2+.18,.15));b.quad('stair',add(A,[0,-.12,0]),add(Z,[0,-.12,0]),Z,A,0xaaa291,U(cw*2+.18,.12));}
   // Bronze bell plate on the street-side jamb with inset push & paper slot.
   const t=center+cw+.22,g=level+1.31;box(b,'metal',t,k,sideOffset(t)-.038,g,.095,.16,.040,0x918b72);box(b,'glass',t,k,sideOffset(t)-.066,g+.035,.061,.039,.012,0x665d4c);
  }
  if(own(ms,from,to)){
   if(hill&&type!=='close'){
    stoneLeaf(b,ms+.4,k,sideOffset(ms)+.97,top-.12,2.6+(i%3)*.33,1.24+.35*(i%3),3,.30);if(i%4===2)stoneLeaf(b,ms-.9,k,sideOffset(ms)+2.7,top-.10,3.99,4.10,2,.36);
    if(i%3===0){const l=sideOffset(ms)+.28,bot=top+.03;for(let j=-2;j<=2;j++){const u=ms+j*.47;span(b,'metal',W(u,k,l,bot-.13),W(u,k,l,bot+.76),.016,0x757868,6)}span(b,'metal',W(ms-.96,k,l,bot+.70),W(ms+.96,k,l,bot+.70),.027,0x81816f);}
   }else if(!hill){
    // Real upper facade and a set-back roof, not a blank termination behind a decal.
    const fc=sideOffset(ms),Y=top+.052,back=2.37,lo=q(ms).y;
    b.quad('roof',W(start,k,fc,Y),W(end,k,fc,Y),W(end,k,fc+back,Y+1.0),W(start,k,fc+back,Y+1.0),0xbf9b84,U(len,2.55));
    span(b,'metal',W(start,k,fc-.045,Y-.012),W(end,k,fc-.045,Y-.012),.043,0x717873,7);
    const st=ms+Math.min(len*.22,2.1),winH=1.17,winW=1.11,op=top-.45;
    b.quad('window',W(st-winW/2,k,sideOffset(st)-.042,op-winH),W(st+winW/2,k,sideOffset(st)-.042,op-winH),W(st+winW/2,k,sideOffset(st)-.042,op),W(st-winW/2,k,sideOffset(st)-.042,op),0xf7f3e9,atlasUV((i+2)%4,2,2));
    box(b,'stair',st,k,sideOffset(st)-.070,op-winH-.04,winW+.15,.091,.14,0xbcae98);
    const sp=ms-len*.28,base=q(sp).y;span(b,'metal',P0(sp,-.049,base+.21),P0(sp,-.049,top-.03),.036,0x8e9182,8);span(b,'metal',P0(sp,-.049,base+.21),P0(sp+.11,-.12,base+.116),.033,0x898b7c,8);
   }
  }
 }
}
export function addStreetDetail(b,from,to){
 if(to>5&&from<63)startSet(b,from,to); if(to>420&&from<466)bankSet(b,from,to);
 for(const row of edgeSets){if(row[0]<to+1&&row[1]>from-1)terraceSet(b,from,to,row);}
}
