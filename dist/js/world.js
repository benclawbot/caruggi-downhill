import {cityPocketAt,outsideCityPockets} from './city-sites.js';
import {skyline} from './facade-palette.js';
import {hipHouse,gatedWall} from './closed-buildings.js';
import {gardenMargins} from './hillside.js';
import * as T from '../vendor/three.module.min.js';
import {course as activeCourse,sampleCourse,length as courseLength,features,zones} from '../tour.mjs';
import {addTourStreet,addTourBoards,addTourGround} from './tour-world.js';
import {Batch,add,sub,mul,unit,up,rand,clamp,releaseGroup,mix} from './mesh.js';
import {atlasUV} from './materials.js';
import {addLandmarks} from './landmarks.js';
import {addStreetDetail,replacesStreetBlock} from './street-detail.js';
import {addStreetBuilding} from './building-kit.js';
import {addRampDetail,addCellDetail,hasDeck} from './surface-detail.js';
export const CHUNK=40;
const pal=skyline;
export function qAt(s){let q=sampleCourse(clamp(s,0,courseLength));if(s>=0&&s<=courseLength)return q;let d=s-clamp(s,0,courseLength);return{...q,x:q.x+Math.sin(q.heading)*d,z:q.z-Math.cos(q.heading)*d,y:q.y+(s<0?0:q.grade*.15)*d}}
const ca=(q)=>Math.cos(q.heading),sa=(q)=>Math.sin(q.heading);
export function point(s,l=0,h=0,absolute=null){let q=qAt(s);return[q.x+ca(q)*l,absolute===null?q.y-l*Math.tan(clamp(q.bank||0,-.55,.55))+h:absolute,q.z+sa(q)*l]}
// Stunt camber belongs to the bicycle deck, not the surrounding hillside.
function envPoint(s,l,h=0){const q=qAt(s),f=q.feature;let floor=q.y;if(f&&Number.isFinite(f.lip)){const t=clamp((s-f.from)/(f.to-f.from),0,1);floor=qAt(f.from).y*(1-t)+qAt(f.to).y*t}if(q.theme==='garden'||q.theme==='terrace'){const e=Math.max(0,Math.abs(l)-q.width*.5-4.5),k=Math.sign(l),span=clamp(e/13,0,1),rise=(k<0?2.5:-3.2)+1.1*Math.sin(s*.042)+.6*Math.sin(s*.075+1.1);floor+=span*span*(3-2*span)*rise}return point(s,l,0,floor+h)}
const frame=(s)=>{let q=qAt(s);return {long:[sa(q),0,-ca(q)],right:[ca(q),0,sa(q)]}};
function lbox(b,k,s,l,base,w,h,depth,col,abs=false,tex=1){const f=frame(s),o=point(s,l,h*.5+base,abs?base+h*.5:null);b.box(k,o,mul(f.long,w*.5),[0,h*.5,0],mul(f.right,depth*.5),col,tex)}
const uv=(x,y,ox=0,oy=0)=>[ox,oy,ox+x,oy,ox+x,oy+y,ox,oy+y];
function blade(b,k,s,l,y,w,h,col,u){let a=point(s,l,0,y),F=frame(s).long;b.quad(k,add(a,mul(F,-w/2)),add(a,mul(F,w/2)),add(add(a,mul(F,w/2)),[0,h,0]),add(add(a,mul(F,-w/2)),[0,h,0]),col,u)}
function sign(b,s,l,h,side,ix,w=2,height=.52){const q=qAt(s),o=point(s,l,h+.5*height),F=frame(s),r=F.long;const n=mul(F.right,-side*.024);b.box('metal',o,mul(r,w*.52),[0,height*.54,0],mul(F.right,.027),0x8c8c7f);const p=add(o,n);let a=add(add(p,mul(r,-w/2)),[0,-height/2,0]),d=add(a,[0,height,0]);b.quad('label',a,add(a,mul(r,w)),add(d,mul(r,w)),d,0xffffff,atlasUV(ix,2,4))}
function railing(b,from,to,side,offset=.26,height=.9,kind='metal',net=false){const step=2.05;let last=null;for(let s=from;s<=to+.05;s+=step){let q=qAt(s),l=side*(q.width/2+offset),a=(offset>=.45?envPoint:point)(s,l,.035),t=(offset>=.45?envPoint:point)(s,l,height);b.cyl(kind,a,t,.031,.028,0xc1c2ba);if(last){b.cyl(kind,last.t,t,.029,.029,0xc8c7ba);if(net){let side1=last.a,side2=a;b.quad('net',side1,side2,t,last.t,0xe4ddc7,uv(s-last.s,height))}else b.cyl(kind,add(last.a,[0,.4,0]),add(a,[0,.4,0]),.016,.016,0xa5a79f)}last={a,t,s}}}
// Handrail is pinned into the exposed masonry rather than freestanding race fencing along both walls.
function wallRail(b,start,to,k){let prev;for(let s=start;s<to+.001;s+=1.55){let q=qAt(s),x=k*(q.width/2+.38),o=point(s,x,.76);if(prev)b.cyl('metal',prev,o,.023,.023,0x696c63,6);let tip=point(s,x+k*.16,.70);b.cyl('metal',tip,o,.012,.012,0x717367,5);prev=o}}
// Knotted mesh is a sail, not a chain-link rectangle. Globally stationed panels
// keep the sag/white hems continuous when the course streamer replaces a chunk.
function launchFence(b,from,to){
 const frameBegin=6,frameEnd=62.1,panelLength=1.76;
 for(let i=0;frameBegin+i*panelLength<frameEnd;i++){
  const t0=frameBegin+i*panelLength,t1=Math.min(frameEnd,t0+panelLength);
  if(t0<from||t0>=to)continue;
  const at=(s,v,u)=>{let q=qAt(s),over=Math.max(0,Math.sin(u*Math.PI)),period=Math.sin(s*.19+.8),l=q.width*.5+.075+over*(.055+.049*Math.sin(v*Math.PI));let lo=.68+.06*period,hi=2.40+.09*Math.sin(s*.47)-.115*over;return point(s,l,lo+(hi-lo)*v)};
  const off=(a,side=.02)=>[a[0]+Math.cos(qAt(t0).heading)*side,a[1],a[2]+Math.sin(qAt(t0).heading)*side];
  const q=qAt(t0),edge=q.width*.5+.12,top=at(t0,1,0);
  b.cyl('metal',point(t0,edge,-.02),off(top,.03),.035,.025,0xc2c5bf,6);
  b.cyl('paint',off(top,.028),off(add(top,[0,.07,0]),.028),.031,.028,0xf1ead5,6);
  for(let j=0;j<5;j++){const u=j/5,uu=(j+1)/5,st=t0+(t1-t0)*u,en=t0+(t1-t0)*uu;
   for(let k=0;k<2;k++){const v=k*.5,v1=v+.5,a=at(st,v,u),z=at(en,v,uu),c=at(en,v1,uu),d=at(st,v1,u);b.quad('net',a,z,c,d,0xf8f2de,[st,Math.hypot(...sub(at(st,v,u),at(st,0,u))),en,Math.hypot(...sub(at(en,v,uu),at(en,0,uu))),en,Math.hypot(...sub(at(en,v1,uu),at(en,0,uu))),st,Math.hypot(...sub(at(st,v1,u),at(st,0,u)))])}
   for(let v of [0,1])b.cyl('paint',at(st,v,u),at(en,v,uu),v?.013:.009,v?.013:.009,0xe5e2cb,5);
  }
  for(const v of [.18,.58,.91]){let a=at(t0,v,0);b.cyl('paint',off(a,-.027),off(add(a,[0, .019,0]),.07),.012,.009,0xd0cfbd,5)}
 }
}
function tree(b,s,l,height,r){const q=qAt(s),back=Math.max(0,Math.abs(l)-q.width*.5-6.4),o=envPoint(s,l,-.04-back*.1);let sp=r()<.16?1:r()>.48?2:0;if(height<3.2)sp=3;let w=height*(sp===1?1.17:sp===3?1.65:1.03),ang=q.heading+(r()-.5)*1.5,color=r()>.5?0xc5c9ab:0xd8d7b9,u=atlasUV(sp,2,2,.003);const large=sp!==3&&back<8.2;
 if(large){const R=[Math.cos(ang),0,Math.sin(ang)],F=[-R[2],0,R[0]],pt=(x,y,z)=>add(o,add(mul(R,x),add([0,y,0],mul(F,z))));const girth=height*(.018+r()*.007),lean=(r()-.5)*.39,h=.49+r()*.07;let O=pt(0,-.08,0),M=pt(lean*.46,height*.30,.09),C=pt(lean,height*h,-.10);b.cyl('wood',O,M,girth,girth*.8,0x756f5d,7);b.cyl('wood',M,C,girth*.8,girth*.55,0x7e7967,7);for(let j=0;j<4;j++){const a=j*2.4+s*.1,d=height*(.115+r()*.085);let A=pt(lean*.7,height*(h-.11+j*.046),-.04),B=pt(lean+Math.cos(a)*d*.5,height*(h+.055),Math.sin(a)*d*.48),Z=pt(lean+Math.cos(a)*d,height*(h+.235),Math.sin(a)*d);b.cyl('wood',A,B,girth*.41,girth*.24,0x7b7664,5);b.cyl('wood',B,Z,girth*.24,girth*.09,0x817b65,5)}u[1]+=(u[7]-u[1])*.32;u[3]=u[1];}
 const base=large?height*.33:0,crown=height-base;for(let j=0;j<(large?3:2);j++){const a=ang+j*(large?1.08:1.42),rr=[Math.cos(a)*w/2,0,Math.sin(a)*w/2],lean=[Math.sin(a)*w*.09,0,-Math.cos(a)*w*.09],O=add(o,[0,base+(large?.065*j:0),0]),p0=sub(O,rr),p1=add(O,rr);b.quad('foliage',p0,p1,add(add(p1,lean),[0,crown,0]),add(add(p0,lean),[0,crown,0]),color,u)}}
function person(b,s,l,h,r,dir){let o=envPoint(s,l,.03),q=qAt(s),f=frame(s);let v=Math.floor(r()*8),rr=add(mul(f.long,.74*(1+(r()-.5)*.14)),mul(f.right,(r()-.5)*.34)),off=[0,h*1.05,0];if(cityPocketAt('genova',s,dir,.8))return;const a=sub(o,rr),a1=add(o,rr);b.quad('crowd',a,a1,add(a1,off),add(a,off),0xffffff,atlasUV(v,4,2,.002))}
function road(b,s0,s1,detailBatch=b){let s=s0;while(s<s1-.00001){let q=qAt(s+.0001),feature=q.feature,isStep=q.surface==='stairs',tread=feature?.tread||(q.zone==='nicolosio'?.57:.52),anchor=feature?.from??zones[q.zoneIndex].from,ix=Math.floor((s-anchor+1e-6)/tread),stepStart=anchor+ix*tread,stepEnd=stepStart+tread;let n=Math.min(isStep?stepEnd:s+1.75,s1);for(const f of features){for(const k of ['from','lip','gapTo','woodFrom','to'])if(Number.isFinite(f[k])&&f[k]>s+.00001&&f[k]<n-.00001)n=f[k]}for(const zone of zones)if(zone.from>s+.00001&&zone.from<n-.00001)n=zone.from;const actualNose=!isStep||Math.abs(n-stepEnd)<.0002||qAt(n+.001).surface!=='stairs';
 let r=qAt(n),a=qAt(s),w0=a.width/2,w1=r.width/2;let key=(q.material||q.surface||'stone');if(activeCourse.id==='lisbon'&&(q.surface==='cobble'||q.theme==='finish'&&q.surface==='stone'))key='tourCalcada';if(activeCourse.id==='taxco'&&q.surface==='cobble')key='tourEmpedrado';if(q.surface==='stairs'&&key==='stairs')key='stair';if(key==='paving')key='cobble';if(key==='stone')key='flagstone';let c=key==='wood'?(q.feature?.id==='pratone-sharkfin'||q.feature?.type==='wallride'||q.feature?.id==='carbonara-sharkfin'?0x706b66:0xdbcaab):0xf4eeea;
 // Broad sight shadows and darker drainage channels are baked across the carriageway.
 const narrow=q.width<4.0,open=['garden','terrace','square','finish'].includes(q.theme);let strip=[-1,-.84,.25,.91,1],ambient=(l)=>open?.99:(.78+.21*(.5+.5*Math.sin(s*.055+q.x*.063))+((l+1)*.022));
 let pt=(t,l)=>point(t,l,0);for(let j=0;j<4;j++){let l0=strip[j],l1=strip[j+1],p0=pt(s,w0*l0),p1=pt(s,w0*l1),p2=pt(n,w1*l1),p3=pt(n,w1*l0),actualP2=p2,actualP3=p3;let uvRoad=[w0*l0,s,w0*l1,s,w1*l1,n,w1*l0,n];
 if(isStep){let ph=sampleCourse(Math.max(0,stepStart)),baseY=ph.y,bank=Math.tan(ph.bank);if(stepStart<0)baseY=q.y;const wear=l=>-.014*Math.pow(Math.abs(l),4)-.002+.003*Math.sin(ix*.71+l*2.1);p0=[p0[0],baseY-w0*l0*bank+wear(l0),p0[2]];p1=[p1[0],baseY-w0*l1*bank+wear(l1),p1[2]];p2=[p2[0],baseY-w1*l1*bank+wear(l1),p2[2]];p3=[p3[0],baseY-w1*l0*bank+wear(l0),p3[2]];if(actualNose)b.quad('stair',actualP3,actualP2,p2,p3,0xb9b8ae,uv(w1*(l1-l0),Math.abs(actualP3[1]-p3[1])+.02))}
 let sh=[ambient(l0)*(j===0?.81:1),ambient(l1)*(j===3?.81:1),ambient(l1)*(j===3?.81:1),ambient(l0)*(j===0?.81:1)];
 // Dedicated physical boards replace the old runway-like plane. The
 // subdeck is recessed, visible only in the millimetre-wide seams.
 if(key==='wood'&&(activeCourse.id!=='genova-righi-zecca'||hasDeck((s+n)*.5)))b.quad('wood',...[p0,p1,p2,p3].map(v=>add(v,[0,-.045,0])),0x655c4d,uvRoad,sh);
 else b.quad(key,p0,p1,p2,p3,c,uvRoad,sh);
 addCellDetail(detailBatch,q,s,n,j,l0,l1,[p0,p1,p2,p3],(w0+w1)*.5,isStep);
 if(isStep&&actualNose){let strip=(q.material==='creuza'?.082:feature?.id==='station-chute'?.06:.115)+.009*Math.sin(ix*1.24);let k0=mix(p0,p3,clamp(1-strip/(n-s),0,1)),k1=mix(p1,p2,clamp(1-strip/(n-s),0,1));b.quad('stair_nose',add(k0,[0,.003,0]),add(k1,[0,.003,0]),add(p2,[0,.001,0]),add(p3,[0,.001,0]),0xc7bfb1,[w0*l0,ix*.81,w0*l1,ix*.81,w1*l1,ix*.81+strip,w1*l0,ix*.81+strip])}
 }
 for(const side of [-1,1]){let ground=open&&activeCourse.id==='genova-righi-zecca'?envPoint:point,near0=ground(s,w0*side,-.026),near1=ground(n,w1*side,-.026);let verge=open?6.4:4.8;let far0=ground(s,(w0+verge)*side,-.035),far1=ground(n,(w1+verge)*side,-.035);if(open&&key==='wood'&&feature?.lip){let e0=point(s,w0*side,.01),e1=point(n,w1*side,.01);b.quad('wood',add(e0,[0,-.21,0]),add(e1,[0,-.21,0]),e1,e0,0x857764,uv(n-s,.21));}b.quad(q.theme==='garden'?'dirt':open?'flagstone':'stair',near0,near1,far1,far0,q.theme==='garden'?0xbfc194:0xd5cebf,[s,0,n,0,n,verge,s,verge]);if(open&&['garden','terrace'].includes(q.theme)){let e0=envPoint(s,(w0+verge+18)*side,-1.7),e1=envPoint(n,(w1+verge+18)*side,-1.7);b.quad('dirt',far0,far1,e1,e0,0xa2a377,[s,verge,n,verge,n,verge+18,s,verge+18]);}if(!open&&!feature?.woodFrom){let p0=point(s,(w0+.24)*side,.065),p1=point(n,(w1+.24)*side,.065);b.quad('stair',near0,near1,p1,p0,0xd0ccba,uv(n-s,.28))}}
 for(const side of [-1,1]){let verge=open?6.4:4.8,wide=open&&['garden','terrace'].includes(q.theme)?verge+18:verge,dip=wide>verge?-1.7:-.035;let ground=open&&activeCourse.id==='genova-righi-zecca'?envPoint:point,d0=ground(s,(w0+wide)*side,dip),d1=ground(n,(w1+wide)*side,dip);b.quad('stone',add(d0,[0,-19,0]),add(d1,[0,-19,0]),d1,d0,0x96998c,[s,0,n,0,n,19,s,19]);}
 s=n}}
// Ordinary garden boundary walls are solids too. Matching trench and coping
// return at both ends; no paper-thin or inward-facing rear panel on bends.
function parcelWall(b,a,z,side,setback,height,mat='stone',col=0xc5bca8,audit=null){
 const m=(a+z)*.5,d=.35,lat=s=>side*(qAt(s).width*.5+setback),ht=s=>height>1.8&&qAt(s).theme==='creuza'?2.78+.65*Math.sin(s*.041+1.2)+.30*Math.sin(s*.085):height+(height>1?.12*Math.sin(s*.14):0);
 const O=(s,e,y)=>{const root=point(s,lat(s),0),v=point(s,lat(s)+side*e,0);return [v[0],y+v[1]-root[1],v[2]];};
 const high=s=>point(s,lat(s),ht(s))[1],bottom=s=>point(s,lat(s),-.7)[1];
 const spec={a,z,O,bottom,high,depth:d,roofRise:.01,wall:mat==='stone'&&height>1.65&&qAt(m).theme==='creuza'?'rubble_wall':mat,color:col,style:'retaining',grid:2.5};gatedWall(b,spec);if(audit)audit('garden wall',spec);
 if(height>1.5&&qAt(m).theme==='creuza'){for(let s=a;s<z-.01;s+=2.5){const n=Math.min(s+2.5,z);b.quad('dirt',O(s,d,high(s)+.01),O(n,d,high(n)+.01),O(n,1.6,high(n)-.07),O(s,1.6,high(s)-.07),0xa7a987,uv(n-s,1.4));}}
}
function banners(b,s0,s1,side,r){for(const [a,z] of outsideCityPockets('genova',s0,s1,side))railing(b,a,z,side,.60,.84);for(let s=s0+.9;s<s1-.6;s+=2.15){const q=qAt(s),l=side*(q.width*.5+.58);if(r()>.28){const panel=r()>.62?1:0;if(!cityPocketAt('genova',s,side,1.02))sign(b,s,l,.24+envPoint(s,l)[1]-point(s,l)[1],side,panel,1.95,.41)}if(r()>.18){person(b,s+.15,side*(q.width*.5+1.25+r()*.55),1.55+r()*.28,r,side);if(r()>.55)person(b,s+1,side*(q.width*.5+1.8+r()*.48),1.60+r()*.24,r,side);if(q.theme==='finish'||q.theme==='square'&&q.crowd>.80){person(b,s+.45,side*(q.width*.5+2.45+r()*.54),1.59+r()*.28,r,side);person(b,s+1.38,side*(q.width*.5+2.70+r()*.78),1.55+r()*.29,r,side);if(r()>.24)person(b,s+.91,side*(q.width*.5+3.32+r()*.48),1.59+r()*.26,r,side)}}}}
function cable(b,s0,s1){const lo=qAt(s0).width/2+.70,hi=qAt(s1).width/2+.7,p0=point(s0,-lo,4.9),p1=point(s1,hi,4.68),mid=add(mix(p0,p1,.52),[0,-.57,0]);for(const [tt,ll,pp] of [[s0,-lo,p0],[s1,hi,p1]]){b.cyl('metal',point(tt,ll,-.04),pp,.043,.032,0x696f64,7);b.cyl('paint',add(pp,[0,-.08,0]),add(pp,[0,.035,0]),.046,.039,0xcdcbc1,6)}b.cyl('plain',p0,mid,.012,.012,0x515347,4);b.cyl('plain',mid,p1,.012,.012,0x515347,4)}
function gate(b,s,finish){let q=qAt(s);let half=q.width*.5+.38,h=3.85;const F=frame(s);for(let side of [-1,1]){lbox(b,'metal',s,half*side,0,.38,h+.28,.4,0x999d8e);lbox(b,'paint',s,half*side,0,.52,1.7,.55,0xd65b39);for(let y=.45;y<3.55;y+=.61){let a=point(s-.2,half*side,y),z=point(s+.2,half*side,Math.min(h,y+.58));b.cyl('metal',a,z,.019,.019,0xcaccc0)}}
 let a=point(s,-half,h),z=point(s,half,h);b.cyl('metal',a,z,.09,.09,0x91988b);const fac=mul(F.right,Math.min(3.42,half)),center=point(s,0,h-.215);const p=add(center,mul(F.long,-.09)),y=[0,finish?.53:.36,0];b.quad('label',sub(sub(p,fac),y),sub(add(p,fac),y),add(add(p,fac),y),add(sub(p,fac),y),0xffffff,atlasUV(finish?3:5,2,4));if(finish)for(let i=-5;i<5;i++)for(let j=0;j<2;j++){let l=i*q.width*.10,r=(i+1)*q.width*.10;b.quad('mark',point(s+j*.32,l,.018),point(s+j*.32,r,.018),point(s+(j+1)*.32,r,.018),point(s+(j+1)*.32,l,.018),(i+j)%2?0xeee9de:0x444542)}}
function lamp(b,s,side){let q=qAt(s),l=side*(q.width*.5+.34),bottom=point(s,l,0),top=point(s,l,3.75),j=point(s,l-side*.73,4.06),lamp=point(s,l-side*.78,3.93);b.cyl('metal',bottom,top,.048,.031,0x70786d);b.cyl('metal',top,j,.022,.018,0x777c71);b.cyl('metal',j,lamp,.018,.072,0x8a9185);lbox(b,'paint',s,l-side*.78,3.82,.33,.11,.21,0xb7b6a3)}
function special(b,from,to,r){for(const fe of features){if(fe.to<from||fe.from>to)continue;let a=Math.max(from,fe.from),z=Math.min(to,fe.to);if(z-a<.1)continue;
 if(fe.type==='start'&&fe.s>=from&&fe.s<to)gate(b,Math.max(.6,fe.s),false);
 if(fe.type==='finish'&&fe.s>=from&&fe.s<=to)gate(b,fe.s,true);
 if(Number.isFinite(fe.lip)){for(const station of [fe.lip,fe.gapTo]){if(station>=from&&station<to){let w=qAt(station).width*.5,L=point(station,-w,-.04),R=point(station,w,-.04);b.quad('wood',add(L,[0,-.18,0]),add(R,[0,-.18,0]),R,L,0x786c53,uv(w*2,.18))}}}
 if(['jump','drop','sharkfin','wallride'].includes(fe.type)){for(const side of [-1,1]){if(fe.type==='wallride'&&side!==(fe.side||1))continue;let inn=fe.type==='wallride'?0:.08;if(fe.id!=='pratone-sharkfin'){const spans=Number.isFinite(fe.lip)?[[a,Math.min(z,fe.lip-.15)],[Math.max(a,fe.gapTo+.15),z]]:[[a,z]];for(const [t0,t1] of spans)if(t1-t0>.75)railing(b,t0,t1,side,.09,.70,'metal',fe.type==='jump'&&side===1)}for(let s=a+1;s<z;s+=2.9){if(Number.isFinite(fe.lip)&&s>fe.lip&&s<fe.gapTo)continue;let q=qAt(s),l=side*(q.width/2+inn);let p=point(s,l,-.04);b.cyl('wood',add(p,[0,-1.85,0]),p,.063,.06,0xb6a07c);b.cyl('wood',add(p,[0,-1.65,0]),point(Math.min(z,s+2.2),l,-.03),.044,.045,0xa69776)}}}

 }}
export function terminus(b,audit=null){let q=qAt(courseLength+23),f=frame(courseLength),o=point(courseLength+24,0,-.05),r=rand(611),c=(x,d,y)=>add(o,add(mul(f.right,x),add(mul(f.long,d),[0,y,0])));for(let i=0;i<5;i++){let x=-24+i*10.5+(i===3?2.0:0),z=(i%2)*.95,h=[13,15.4,11.9,14.1,16][i],ww=4.7,bk=3.4,col=pal[(i*3+2)%pal.length];const spec={P:(xx,zz,y)=>c(x+xx,z+zz,y),w:ww,d:bk,bottom:-2.8,eave:h,rise:.85,hip:.67,color:col,tiles:0xc48e72};hipHouse(b,spec);if(audit)audit(spec);b.box('plaster',c(x,z-bk-.06,h-.09),mul(f.right,ww+.1),[0,.11,0],mul(f.long,.15),0xc9b89c);for(let k=-1;k<=1;k++){let xx=x+k*2.6;const p=c(xx,z-bk-.04,-.04),sum=(a,u,y)=>add(a,add(mul(f.right,u),[0,y,0]));b.quad('door',sum(p,-.87,0),sum(p,.87,0),sum(p,.87,2.54),sum(p,-.87,2.54),0xf6ece0,atlasUV((i+k+2)%4,2,2,.006))}}}
export function buildChunk(id,mats,audit=null){const wall=(...args)=>parcelWall(...args,audit);let from=id*CHUNK,to=Math.min((id+1)*CHUNK,courseLength+30);if(from>=to)return new T.Group();let houses=[],b=new Batch(),r=rand(4310+id*30467);road(b,from,to);if(activeCourse.id!=='genova-righi-zecca'){
 addTourGround(b,activeCourse,from,to);const houses=addTourStreet(b,activeCourse,id,from,to,audit,cityPocketAt);addTourBoards(b,activeCourse,from,to,point);special(b,from,to,r);
 const g=b.mesh(mats);g.name=activeCourse.id+' street '+id;g.userData.streetBuildings=houses;g.userData.course=activeCourse.id;return g
 }for(let zoneSeg=from;zoneSeg<to-.01;){let zinfo=qAt(zoneSeg+.02),zone=zinfo.theme,stop=Math.min(to,zones[zinfo.zoneIndex]?.to??to);if(stop<=zoneSeg+.01)stop=to;let start=zoneSeg;let open=['terrace','garden','square','finish'].includes(zone),creuza=['creuza','switchback'].includes(zone),tight=zone==='caruggi'||zone==='tunnel',long=stop-zoneSeg;
 for(const side of [-1,1]){let start=zoneSeg,q=qAt(start+long*.5),width=q.width*.5;let viewSide=(zone==='garden'||zone==='terrace')&&side===1;let rooted=open&&side===-1&&zone==='garden';let setback=(viewSide?5.6:rooted?3.5:zone==='square'||zone==='finish'?4.4:creuza?(side===-1?2.5:1.2):tight?.78:1.12);
 if(!viewSide&&!rooted){let sections=Math.max(1,Math.round(long/(9+r()*3)));for(let j=0;j<sections;j++){let a=start+long*j/sections+0.025,z=start+long*(j+1)/sections-.06;if(z-a<3.45||replacesStreetBlock((a+z)/2,side)||(q.zone==='gerolamo'&&(a+z)*.5>=1218&&(a+z)*.5<=1237))continue;let l=Math.max(qAt(a).width,qAt(z).width,qAt((a+z)/2).width)/2+setback+(r()*.36);let crossStreet=(q.zone==='zecca'&&((a+z)/2>2161&&(a+z)/2<2175&&side===1||(a+z)/2>2180&&(a+z)/2<2192&&side===-1))||(q.zone==='costa'&&(a+z)/2>1353&&(a+z)/2<1377);if(crossStreet){let y=qAt((a+z)/2).y-.055;let la=side*(q.width/2+1.0),ll=side*(q.width/2+21);b.quad('asphalt',point(a,la,0,y),point(z,la,0,y),point(z,ll,0,y-1.1),point(a,ll,0,y-1.1),0xd4d2c6,uv(z-a,20));continue}let skip=creuza&&side===-1&&r()>.22;
 if(skip){wall(b,a-.07,z+.07,side,.43,2.2+r()*1.8,'stone',0xbfc1a8);if(r()>.33){tree(b,(a+z)/2,side*(l+.55),6+r()*3,r);tree(b,a+1,side*(l+.8),2.8,r)}}else houses.push(addStreetBuilding(b,a,z,side,l,zone))}}
 else{if(!(side===-1&&zone==='garden'&&start<462&&stop>406)&&!(zone==='terrace'&&start<62))wall(b,start,stop,side,.78,viewSide?.44:1.2,'stone',0xc3bda7);for(let s=start+2+r()*2.2;s<stop;s+=4.5+r()*6){let edge=qAt(s).width/2;tree(b,s,side*(edge+(viewSide?4:2.2)+r()*3),4.5+r()*5.4,r);if(r()>.58)tree(b,s+2,side*(edge+9+r()*6),6+r()*7,r)}}
 if(open||q.feature?.type==='hairpin'&&q.feature?.style!=='drain-guard'){if(!(zone==='terrace'&&start<60)){const gap=q.zone==='pratone'?(side===1?[426,450]:[406,462]):null;for(const [p0,p1] of gap?[[start,Math.min(stop,gap[0])],[Math.max(start,gap[1]),stop]]:[[start,stop]])if(p1-p0>.5)banners(b,p0,p1,side,r)}}else if((creuza||zone==='caruggi')&&side===(q.zoneIndex%2?1:-1)&&!replacesStreetBlock(start+long*.5,side)&&q.zone!=='gerolamo'){if(long>4&&id%3!==0)wallRail(b,start+1.4,stop-.55,side)}
 if(long>10&&r()>.65&&!tight&&!(zone==='terrace'&&start<60))lamp(b,start+long*.75,side);
 }
 if(!open&&long>8&&id%3===1&&!creuza){cable(b,start+long*.27,start+long*.44)}
 if(zone==='terrace'&&from<62.1){const aa=Math.max(6,start),zz=Math.min(62.1,stop);if(zz>aa)launchFence(b,aa,zz)}
 zoneSeg=stop;}
 special(b,from,to,r);gardenMargins(b,from,to,qAt,envPoint,point);addLandmarks(b,from,to);addStreetDetail(b,from,to);addRampDetail(b,from,to);if(from===courseLength)terminus(b);const g=b.mesh(mats);g.name='street '+id;g.userData.streetBuildings=houses;return g}


// Reuses the production road tessellation; no duplicate approximation in QA.
export function surfaceDetailBatch(from,to){const b=new Batch();road({quad(){}},from,to,b);const boards=addRampDetail(b,from,to);return {b,boards}}
