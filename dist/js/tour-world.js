// Street geometry for three independently authored courses. All landmarks and
// pigments are original evocations, not a recreation of a race or survey.
import * as T from '../vendor/three.module.min.js';
import {hipHouse,streetShell} from './closed-buildings.js';
import {Batch,add,sub,mul,mix,rand,clamp} from './mesh.js';
import {atlasUV} from './materials.js';
const U=[0,0,1,0,1,1,0,1],up=[0,1,0],V=(c,a,b)=>Math.max(a,Math.min(b,c));
const ids={
 valparaiso:{wall:[0xce5b4e,0x529d93,0xeab64f,0x7395b0,0xda8160,0x588b86,0xbb6368,0xbca66e],roof:[0x78908a,0x9b5b4b,0xab8270,0x75858c],trim:[0xf4d59f,0xd5e4d5,0x434e60],iron:0x40575b},
 taxco:{wall:[0xf5e8ce,0xf8edd7,0xf0e6d1,0xe9d6ba,0xf4e8cd,0xebdebf,0xffecd0],roof:[0xad5843,0xb96b50,0xa85841],trim:[0x9e6657,0xa97665,0x965a49],iron:0x414345},
 lisbon:{wall:[0xeac88b,0xd2aa95,0xe9d99f,0xa9ccc7,0xe2c6ae,0xbea9b2,0xe1cd9c,0x89b6ac],roof:[0xc38468,0xb7684c,0xba7d61,0xd28c69],trim:[0xf3e3ba,0xe5cfaa,0xb6b7a7],iron:0x414f4f}
};
const pick=(a,r)=>a[Math.min(a.length-1,Math.floor(r()*a.length))];
function frame(c,s,l=0){
 const at=c.sample(s),O=[at.x+at.rx*l,at.y,at.z+at.rz*l],L=[Math.sin(at.heading),0,-Math.cos(at.heading)],R=[at.rx,0,at.rz];
 return {P:(x,d,h)=>[O[0]+L[0]*x+R[0]*d,O[1]+h,O[2]+L[2]*x+R[2]*d],L,R,Q:at}
}
function anchored(b,fr,x,z,y,w,d,h,k,col){b.box(k,fr.P(x,z,y),mul(fr.L,w*.5),[0,h*.5,0],mul(fr.R,d*.5),col)}
const box=(b,F,k,x,z,y,w,d,h,col)=>anchored(b,F,x,z,y,w,d,h,k,col);
function shellBus(b,wall,roof){return {quad:(k,...a)=>b.quad(k==='farFacade'?wall:k==='roof'?roof:k,...a),tri:(k,...a)=>b.tri(k==='farFacade'?wall:k==='roof'?roof:k,...a)}}
const closedSpan=(b,F,x0,x1,z0,z1,h0,h1,mat,col)=>box(b,F,mat,(x0+x1)*.5,(z0+z1)*.5,(h0+h1)*.5,x1-x0,z1-z0,h1-h0,col);
function building(b,c,s,side,halfLen,offset,r,audit){
 const skin=ids[c.id],F=frame(c,s),q=F.Q,wp=c.id==='valparaiso',mx=c.id==='taxco',pt=c.id==='lisbon';
 const depth=4.15+r()*3.85,floors=wp?1+Math.floor(2.6*r()):mx?2+Math.floor(1.9*r()):2+Math.floor(2.45*r()),floorH=wp?2.54:2.86;
 const entranceFloor=r()*.10-.03,baseY=Math.max(c.sample(s-halfLen).y,c.sample(s+halfLen).y)-q.y,
   bot=Math.min(c.sample(s-halfLen).y,c.sample(s+halfLen).y)-q.y-7.4,top=baseY+floors*floorH+.12;
 const ridge=wp?.65+r()*.55:.85+r()*1.15,spine=depth*.51,wall=wp&&r()<.75?'tourSheet':pt&&r()<.41?'tourAzulejo':'plaster_spalled',
   col=wall==='tourAzulejo'?0xfff9e8:pick(skin.wall,r),roof=wp?'tourSheet':'roof',roofTint=pick(skin.roof,r),accent=pick(skin.trim,r),join=wp?pick(skin.wall,r):mx?0x634039:0x526961;
 const O=(x,e,y)=>F.P(x,side*(offset+e),y);const bays=[],n=Math.max(2,Math.floor(halfLen*2/2.40)),bw=2*halfLen/n,door=Math.floor(r()*n);
 for(let j=0;j<n;j++){let a=-halfLen+j*bw,z=a+bw,x=(a+z)*.5,holes=[];bays.push({x:a,e:z,holes});
  for(let k=0;k<floors;k++){let ground=c.sample(s+x).y-q.y,entry=k===0&&j===door,lo=entry?ground+entranceFloor:baseY+k*floorH+.6,hi=entry?lo+2.11:lo+1.33,wide=bw*(entry?.54:.44),dep=entry?.28:.16;
   holes.push({L:x-wide/2,R:x+wide/2,lo,hi,d:dep,door:entry,atlas:atlasUV((k+j+door)%4,2,2,.006)});
   // Painted joinery/cut-stone surrounds and physical window sill return.
   let bwall=(mat,xx,e,yy,W,D,H,color)=>box(b,F,mat,xx,side*(offset+e),yy,W,D,H,color);
   for(let kx of [-1,1])bwall(mx?'stair':'paint',x+kx*(wide/2+.043),-.039,(lo+hi)*.5,.088,.095,hi-lo+.07,accent);
   bwall(mx?'stair':'paint',x,-.042,hi+.054,wide+.18,.104,.111,accent);
   if(entry){bwall('flagstone',x,-.095,lo-.019,wide+.19,.27,.10,0xb9ad92);}
   else{bwall('stair',x,-.066,lo-.057,wide+.22,.21,.106,0xd0bf9e);
    bwall('wood',x,dep-.025,(hi+lo)*.5,.044,.054,hi-lo,join);
    if(wp||pt&&j%2===1)for(let kx of [-1,1])bwall('painted_shutter',x+kx*wide*.742,-.054,(hi+lo)*.5,wide*.40,.068,hi-lo,pick(wp?skin.trim:[0x537969,0x899699,0xb9d1c3],r));
    if(k===1&&(mx&&j%2===0||pt&&(j+door)%3===0)){const proj=mx?.38:.48,outer=-proj-.07,zw=wide+.27;
     bwall('stair',x,-proj/2,lo-.09,zw,.18+proj,.115,accent);
     for(let nbar=0;nbar<=5;nbar++){const xx=x-zw*.47+zw*.94*nbar/5;b.cyl('metal',O(xx,outer,lo),O(xx,outer,lo+.73),.015,.015,skin.iron,4)}
     for(const h of [.32,.73])b.cyl('metal',O(x-zw*.5,outer,lo+h),O(x+zw*.5,outer,lo+h),.018,.018,skin.iron,5);
     for(const xx of [x-zw*.5,x+zw*.5])b.cyl('metal',O(xx,-.05,lo+.73),O(xx,outer,lo+.73),.017,.017,skin.iron,4)
    }
   }
  }
 }
 const spec={O,a:-halfLen,z:halfLen,bays,side,depth,bot,top,spine,ridgeRise:ridge,stepped:false,roofTint,chrom:col,wall,grain:{grainScale:1,grainOrigin:17.22},salt:Math.trunc(s)%43,cap:'stair',trim:accent,glass:0xf4eddf};
 streetShell(shellBus(b,wall,roof),spec);if(audit)audit('tour street',spec);
 // Gables are seen head-on around switchbacks, so they have real window casements too.
 for(const k of [-1,1]){const x=k*(halfLen+.033),z=depth*.48;
  for(let n=0;n<(floors>2?2:1);n++){const y=baseY+(n+(floors>1?1:0))*floorH+.57,sz=.53;
   const p=(zz,y1)=>O(x,z+zz,y1);
   b.quad('window_inset',p(-sz,y),p(sz,y),p(sz,y+1.25),p(-sz,y+1.25),0xd6d1bc,atlasUV((n+1)%4,2,2,.004));
   for(const a of [-1,1])box(b,F,mx?'stair':'paint',x+k*.044,side*(offset+z+a*(sz+.04)),y+.62,.09,.09,1.39,accent);
   box(b,F,'stair',x+k*.063,side*(offset+z),y-.044,.17,1.26,.11,accent);
   box(b,F,'wood',x+k*.035,side*(offset+z),y+1.31,.10,1.26,.10,join)
  }
  const p=(d,y)=>O(x,d,y);
  b.quad('rubble_wall',p(0,bot+.03),p(depth,bot+.03),p(depth,.07),p(0,.07),0xa79d87,[0,bot,depth,bot,depth,.07,0,.07])
 }
 b.cyl('metal',O(halfLen-.24,-.10,-.04),O(halfLen-.24,-.10,top-.19),.038,.038,0x777a70,6);
 if(!wp){box(b,F,'stair',0,side*(offset-.068),top-.19,2*halfLen+.10,.19,.16,accent);if(mx)box(b,F,'paint',0,side*(offset-.019),baseY+.27,2*halfLen,.044,.46,0x964e3e)}
 if(wp&&r()<.28){const w=halfLen*1.35,p=(x,y)=>O(x,-.031,y);let h=.19+r()*.12; // Small original fascia, never covering a physical aperture.
  const y=top-.36;b.quad('tourMural',p(-w/2,y),p(w/2,y),p(w/2,y+h),p(-w/2,y+h),0xfef9e9,U)}
 if(r()<.46){const xx=halfLen*(r()*1.16-.58);const pp=O(xx,spine,top+ridge+.18);b.box(mx?'brick':'plaster',pp,mul(F.L,.19),[0,.36,0],mul(F.R,.18),mx?0x9e5b48:accent);b.box('roof',add(pp,[0,.38,0]),mul(F.L,.24),[0,.056,0],mul(F.R,.23),roofTint)}
 if(wp&&r()<.23){const p=O(-halfLen+.2,depth*.8,top+ridge+.17);b.cyl('metal',p,add(p,[0,1.2,0]),.018,.013,0x5d6561,4);for(let i=0;i<3;i++)b.cyl('metal',add(p,[-.33,.9+i*.12,0]),add(p,[.36,.9+i*.12,0]),.011,.011,0x5c6161,4)}
 return {s,side,halfLen,offset,depth,bays:n,floors,wall,roof}
}
function archFacade(b,F,x,z,y,sz,face,cream,ring){
 // Individual fully closed voussoir solids: visible radial end faces, backed by an opaque room.
 const R=sz,r=R*.77,th=.19,sp=R*1.03,dir=(p)=>[F.L[0]*p,0,F.L[2]*p];
 for(let k of [-1,1])box(b,F,'plaster',x+k*(r+R)*.5,z,y+sp/2,R-r,th,sp,cream);
 let pt=(a,r,d)=>F.P(x+Math.cos(a)*r,z+d,y+sp+Math.sin(a)*r);
 const sweep=(a,aa)=>{const corners=[pt(a,r,-th/2),pt(aa,r,-th/2),pt(aa,R,-th/2),pt(a,R,-th/2)],back=[pt(a,r,th/2),pt(aa,r,th/2),pt(aa,R,th/2),pt(a,R,th/2)];b.quad('stair',...corners,ring);b.quad('stair',...back.reverse(),ring);back.reverse();for(let j=0;j<4;j++)b.quad('stair',corners[j],back[j],back[(j+1)%4],corners[(j+1)%4],ring)};
 for(let i=0;i<12;i++)sweep(Math.PI*i/12+.002,Math.PI*(i+1)/12-.002)
}
function spire(b,F,x,z,h,K,audit){
 const pp=(xx,zz,hh)=>F.P(x+xx,z+zz,hh),m=K===1?0xbd8977:0xc9a790,frameTint=0xd5ab91;
 const core=(w,d,bt,top,rise,hip,col,roof)=>{const spec={P:pp,w,d,bottom:bt,eave:top,rise,hip,color:col,tiles:roof};hipHouse(shellBus(b,'plaster','roof'),spec);if(audit)audit('tour skyline',spec)};
 core(1.38,1.18,-2,h,.68,.38,m,0x9c6558);for(const yy of [h-5.7,h-2.8,h-.32])box(b,F,'stair',x,z,yy,3,.38+2.35,.19,frameTint);
 // Dark inset bell openings on both visible faces, with stone jamb, head and sill.
 for(let sign of [-1,1]){box(b,F,'wood',x,z+sign*1.185,h-1.52,1.12,.036,1.47,0x423936);archFacade(b,F,x,z+sign*1.24,h-2.34,.70,sign,frameTint,frameTint)}
 core(.79,.72,h+.37,h+2.0,1.28,.68,m,0x8c6054);
 let p=pp(0,0,h+3.27);b.cyl('metal',p,add(p,[0,.85,0]),.032,.022,0x705d4b,5);b.cyl('metal',add(p,[-.25,.55,0]),add(p,[.25,.55,0]),.021,.021,0x705d4b,5)
}
function heritage(b,c,id,audit){
const list={valparaiso:[[25,'lift'],[330,'mural'],[459,'lift'],[864,'mural'],[1408,'cranes'],[1498,'cranes']],taxco:[[36,'arches'],[506,'arches'],[1068,'church'],[1241,'arches']],lisbon:[[28,'pergola'],[406,'tram'],[790,'pergola'],[1300,'bollards'],[1362,'bollards']]}[c.id];
for(let [s,t] of list){if(Math.floor(s/40)!==id)continue;let side= c.id==='taxco'||t==='lift'||t==='pergola'?-1:1,F=frame(c,s,side*(c.sample(s).width*.5+(t==='church'?16.5:t==='cranes'?17:t==='tram'?8.9:7.0))),P=F.P;
 if(t==='lift'){
  for(const x of [-9,-6,-3,0,3,6,9]){const u=1.15-x*.172;box(b,F,'rubble_wall',x,-1.35,(u-7)*.5,3.08,2.73,u+7,0xaa967e)}
  // Angled cable guide, parallel rails and an enclosed, painted timber ascensor car.
  const z=-1.35;for(const z1 of [z-.60,z+.60])b.cyl('metal',P(-10,z1,3.1),P(10,z1,-.4),.046,.046,0x565746,7);
  for(let i=-8;i<=9;i+=1.8)box(b,F,'wood',i,z,1.22-i*.172, .18,1.62,.14,0x876a50);
  box(b,F,'paint',0,z,2.36,3.4,1.73,2.03,0xc65b3b);box(b,F,'wood',0,z,3.48,3.75,1.96,.22,0xc8ac84);
  for(let i=-1;i<=1;i++)for(let k of [-1,1]){box(b,F,'wood',i*.94,z+k*.881,2.69,.83,.072,.72,0xf3d7a9);box(b,F,'glass',i*.94,z+k*.935,2.69,.69,.044,.53,0x5d8890)}
  for(let k of [-1,1])b.cyl('metal',P(-8.2,z+k*.4,2.88),P(8.4,z+k*.4,-.04),.014,.014,0x494d48,4)
 }else if(t==='mural'){
  box(b,F,'plaster',0,0,1.8,8.2,.4,3.7,0xe1ba8a);
  const z=-side*.212;b.quad('tourMural',P(-3.91,z,.22),P(3.91,z,.22),P(3.91,z,3.45),P(-3.91,z,3.45),0xffffff,U)
 }else if(t==='cranes'){
  for(const k of [-1,1]){const z=k*1.2;for(const x of [-2.2,2.2])b.cyl('metal',P(x,z,-3),P(x*.49,z,11.0),.29,.16,0xa97647,6);
  b.cyl('metal',P(-2.1,z,4),P(1.7,z,8),.11,.11,0xbd8b58,5);b.cyl('metal',P(2.1,z,4),P(-1.7,z,8),.11,.11,0xbd8b58,5)}
  box(b,F,'metal',-.25,0,10.8,5.2,2.7,.61,0xc79762);
  b.cyl('metal',P(1.5,0,10.8),P(10,0,15),.17,.13,0xaa734e,6);b.cyl('metal',P(-1.4,0,11.2),P(10,0,15),.064,.045,0xc29660,5);b.cyl('metal',P(9,0,14.5),P(9,0,7.6),.032,.032,0x525b54,4)
 }else if(t==='arches'||t==='church'){
  if(t==='church'){box(b,F,'rubble_wall',0,0,-2.62,13.35,6.8,5.6,0xc6a18a);const spec={P:(x,z,y)=>P(x,z,y),w:6.4,d:2.7,bottom:-2.9,eave:7.0,rise:2.15,hip:.8,color:0xf1d6b8,tiles:0xae6c53};hipHouse(shellBus(b,'plaster','roof'),spec);if(audit)audit('tour skyline',spec);for(const k of [-1,1])spire(b,F,k*5.25,-side*1.7,12.7,1,audit);archFacade(b,F,0,-side*2.97,.09,2.2,side,0xc29a87,0xc3907d)}
  else{box(b,F,'rubble_wall',0,0,-2.1,9.78,1.75,4.52,0xbdac96);box(b,F,'plaster',0,0,2.5,9.6,1.44,5.7,0xf2debf);for(let j=-1;j<=1;j++){const x=j*2.9,z=-side*.78;box(b,F,'wood',x,z,.91,2.3,.075,2.59,0x635245);archFacade(b,F,x,z-side*.08,-.1,1.31,side,0xc8997a,0xd4a68b)}box(b,F,'roof',0,0,5.47,10.0,1.78,.22,0xad6650)}
 }else if(t==='pergola'){
  box(b,F,'rubble_wall',0,0,-3.05,9.80,3.89,6.10,0xcdb695);box(b,F,'tourAzulejo',0,0,.28,9.7,3.8,.64,0xfaf7da);for(let i=-1;i<=1;i++)for(const zz of [-1.53,1.53]){box(b,F,'plaster',i*3.9,zz,1.98,.39,.40,3.18,0xe9dab7);box(b,F,'stair',i*3.9,zz,3.53,.58,.50,.19,0xeadcbf)}
  for(let zz of [-1.56,1.56])box(b,F,'wood',0,zz,3.71,9.82,.19,.27,0x8d815c);for(let i=-4;i<=4;i++)box(b,F,'wood',i*.99,0,3.90,.18,3.98,.16,0xb4a481)
 }else if(t==='tram'){
  // Stationary heritage-style tram on a separate, inaccessible siding; no logos, copied
  // model or traffic behavior. Two flanged rails and a trolley pole establish its scale.
  box(b,F,'rubble_wall',0,.85,-2.25,23.77,3.18,4.39,0xb9ac98);const z=.85;for(let x=-10;x<10;x+=.8)box(b,F,'wood',x,z,-.04,.18,1.75,.13,0x8e7a69);for(const zz of [-.66,.66])box(b,F,'metal',0,z+zz,.033,23,.094,.10,0x797a72);
  box(b,F,'metal',0,z,.46,7.95,1.86,.48,0x54564e);box(b,F,'paint',0,z,1.47,7.66,2.11,1.64,0xd89a32);box(b,F,'wood',0,z,2.59,7.68,2.16,.70,0xf0d4a4);box(b,F,'plain',0,z,3.02,7.91,2.28,.19,0x917f67);box(b,F,'wood',0,z,3.13,5.7,1.82,.19,0xd3c1a5);
  for(const k of [-1,1]){for(let j=-3;j<=3;j++)box(b,F,'glass',j*1.0,z+k*1.092,2.59,.80,.036,.54,0x68827b);
   for(let x of [-2.40,2.40]){b.cyl('rubber',P(x,z+k*.75,.40),P(x,z+k*.94,.40),.37,.37,0x353a39,10)}
   box(b,F,'glass',k*3.859,z,2.51,.046,1.54,.53,0x70857b);box(b,F,'stair',k*3.88,z,1.20,.075,.37,.30,0xeee2bd)}
  b.cyl('metal',P(-.8,z,3.29),P(2.73,z,5.15),.036,.023,0x605f55,6);
  for(let i=-1;i<=1;i++){b.cyl('metal',P(i*10,z+1.8,-.1),P(i*10,z+1.8,5.62),.071,.047,0x62736a,6);b.cyl('metal',P(i*10,z+1.8,5.48),P(i*10,z,5.19),.032,.027,0x667269,5)}
  b.cyl('metal',P(-11,z,5.2),P(11,z,5.2),.019,.019,0x494e49,4)
 }else if(t==='bollards'){for(let i=-3;i<=3;i++){const x=i*1.74;box(b,F,'stair',x,0,.31,.42,.44,.79,0xe6d5ae);if(i<3){b.cyl('metal',P(x,0,.62),P(x+.87,0,.47),.021,.021,0x69685b,5);b.cyl('metal',P(x+.87,0,.47),P(x+1.74,0,.62),.021,.021,0x69685b,5)}}}
}}
const reserved={valparaiso:[[25,-1],[330,1],[459,-1],[864,1],[1408,1],[1498,1]],taxco:[[36,-1],[506,-1],[1068,-1],[1241,-1]],lisbon:[[28,-1],[406,1],[790,-1],[1300,1],[1362,1]]};
export function addTourStreet(b,c,id,from,to,audit,isCrowdPocket){let houses=[];const seed=c.seed;
  // Global lots prevent differently sized duplicate façades at chunk boundaries.
  for(const side of [-1,1]){
   const pitch=c.id==='taxco'?10.9:c.id==='lisbon'?11.4:11.85;
   const first=Math.max(-2,Math.ceil((from-6-side*1.8)/pitch));for(let j=first;;j++){
    let s=6+side*1.8+j*pitch;if(s>=to-.0001)break;if(s<from||s<0||s>c.length+14)continue;
    const r=rand(seed*1943+j*75907+(side===1?51261:0)),q=c.sample(s),open=['terrace','square','finish'].includes(q.theme),larger=c.id==='lisbon'||q.theme==='square',a=pitch*(.34+r()*(larger?.12:.10));
    const listed=reserved[c.id].some(([t,k])=>k===side&&Math.abs(s-t)<16.3+a);
    const vantage=(c.id==='valparaiso'&&side===1&&(['terrace','finish'].includes(q.theme)||q.zone==='laderas'&&j%4!==0))
      ||(c.id==='lisbon'&&side===1&&(['terrace','finish'].includes(q.theme)||q.zone==='ribeira'&&j%5<3));
    if(listed||vantage||open&&j%4===1)continue;
    const pocket=isCrowdPocket?.(c,s,side,a)||false;
    const nearWidth=Math.max(...[-1,-.5,0,.5,1].map(t=>c.sample(s+t*a).width*.5));
    const setback=(pocket?4.4:open?4.15:q.theme==='alley'?1.5:q.theme==='steps'?1.7:2.05)+r()*.68;
    const curve=Math.abs(q.curvature)*a*a*.65;houses.push(building(b,c,s,side,a,nearWidth+setback+curve,r,audit))
   }
  }
  roadsidePlanting(b,c,from,to,houses,isCrowdPocket);heritage(b,c,id,audit);return houses
}
// An actual ground surface, not scenery billboarded over the horizon. All cells
// refer to the same sampled vertices (water classification never moves a corner).
const fieldCache=new WeakMap;
function groundField(c){
 if(fieldCache.has(c))return fieldCache.get(c);
 const pts=c.samples.filter((_,i)=>i%8===0),sea=c.id!=='taxco';if(pts.at(-1)!==c.samples.at(-1))pts.push(c.samples.at(-1));
 const lookup=(x,z)=>{let d=Infinity,q=pts[0];for(const p of pts){let v=(x-p.x)**2+(z-p.z)**2;if(v<d){q=p;d=v}}
  const dist=Math.sqrt(d),soft=10+dist*.17,fall=soft*soft,limit=d+3.8*fall;let h=0,n=0,l=0;
  for(const p of pts){const dx=x-p.x,dz=z-p.z,ds=dx*dx+dz*dz;if(ds>limit)continue;
   const w=Math.exp((d-ds)/fall),e=dx*p.rx+dz*p.rz,along=V(dx*Math.sin(p.heading)-dz*Math.cos(p.heading),-12,12);
   h+=w*(p.y+along*p.grade+e*((sea?-.23:-.10)+.066*Math.sin(p.s*.008+1.2)));n+=w;l+=w*e
  }l/=n;const wave=V((dist-10)/50,0,1)*(2.3*Math.sin(x*.031+z*.027)+1.6*Math.cos(z*.051-x*.020));
  let y=h/n-1.05+wave;
  if(dist<17)y=Math.min(y,q.y-3.5+.099*Math.max(0,dist-q.width*.5));const tidal=sea&&q.s>c.length-165&&l>19;
  if(tidal)y=Math.max(-2.1,y);
  return {d:dist,p:q,y,l,wet:tidal&&y<-1.9}
 };fieldCache.set(c,lookup);return lookup
}
function treeAt(b,O,h,r,sp=2){
 const u=atlasUV(sp,2,2,.005),a=r()*Math.PI,shade=pick([0xb5c79e,0xd5d9ab,0xc4cfa8,0xc6d5ac],r),wd=h*(sp===3?1.33:.97);
 if(h>2.4)b.cyl('wood',O,add(O,[.05,h*.46,.04]),h*.020,h*.011,0x85755b,6);
 for(let j=0;j<2;j++){const v=a+1.43*j,R=[Math.cos(v)*wd*.5,0,Math.sin(v)*wd*.5],A=sub(O,R),Z=add(O,R);b.quad('foliage',A,Z,add(Z,[0,h,0]),add(A,[0,h,0]),shade,u)}
}
function roadsidePlanting(b,c,from,to,houses,pocket){
 const H=groundField(c);
 for(let i=Math.ceil((from-2.54)/10.2);;i++){const s=i*10.2+2.54;if(s>=to)break;if(s<0||s>c.length)continue;const q=c.sample(s),F=frame(c,s),r=rand(c.seed*2591+i*20117);
  for(const k of [-1,1]){
   const plot=houses.find(v=>v.side===k&&Math.abs(v.s-s)<v.halfLen+1.2),booked=reserved[c.id].some(([t,kk])=>kk===k&&Math.abs(t-s)<9.8);
   if(booked||pocket?.(c,s,k,1.65))continue;const l= k*(q.width*.5+(plot?V(plot.offset-q.width*.5-.53,.83,2.45):3.65+r()*1.12)),O=F.P(0,l,-l*Math.tan(q.bank||0)-.03);
   if(r()<(plot?.24:.83)){const large=!plot&&r()<.85,w=large?.54:.31,h=large?3.15+r()*1.72:.74+.49*r();
    b.box('stair',add(O,[0,.23,0]),mul(F.L,w),[0,.25,0],mul(F.R,w*.83),c.id==='valparaiso'?0xa37f5c:0xb98660);
    b.box('stair',add(O,[0,.46,0]),mul(F.L,w*1.06),[0,.064,0],mul(F.R,w*.89),0xc6a07d);
    b.box('dirt',add(O,[0,.54,0]),mul(F.L,w*.85),[0,.02,0],mul(F.R,w*.69),0x897453);
    treeAt(b,add(O,[0,.49,0]),h,r,large?(c.id==='valparaiso'?0:2):3)
   }
   if(!plot&&r()<.62){const O=F.P((r()-.5)*7,k*(q.width*.5+12+r()*6),0),q2=H(O[0],O[2]);if(q2.d>10){O[1]=q2.y-.28;treeAt(b,O,3.8+r()*4.7,r,r()<.37?0:2)}}
  }
 }
}
export function addTourGround(b,c,from,to){
 const H=groundField(c),lo=Math.max(0,from),hi=Math.min(c.length,to);if(hi<=lo)return;
 for(const k of [-1,1]){
  const section=s=>{const q=c.sample(s),edge=q.width*.5,lim=q.curvature*k>0?Math.max(edge+5.1,.67/Math.abs(q.curvature)):46,room=Math.max(.45,lim-edge-4.6),off=[edge+.24,edge+4.6,...[7.5,11.2,17.1,25.0,34.0].map(e=>edge+4.63+(e-4.63)*Math.min(1,room/29.37))];
   return off.map((a,j)=>{const l=k*a,x=q.x+q.rx*l,z=q.z+q.rz*l,field=H(x,z),street=q.y-l*Math.tan(q.bank||0);let y=j===0?street-.18:j===1?street-.14:j===2?street-.36:j===3?street-.68:field.y+.19;
    if(field.d<field.p.width*.5+1.4&&Math.abs(field.p.s-s)>14)y=Math.min(y,field.p.y-2.26);return [x,y,z]});
  };
  let p=section(lo);for(let s=lo;s<hi-.0001;){const n=Math.min(hi,s+2.5),q=section(n);for(let j=1;j<p.length;j++){const uv=[s,0,n,0,n,3.15,s,3.15],col=j<=3?(c.id==='lisbon'?0xd4c5a7:c.id==='taxco'?0xc7b699:0xb9ae91):0xb5aa89;
    b.quad(j<=3?'flagstone':'dirt',p[j-1],q[j-1],q[j],p[j],col,uv)
   }s=n;p=q}
 }
}
export function tourSkyline(c,mats,audit=null){
 const H=groundField(c),ps=c.samples.filter((_,i)=>i%24===0),XX=ps.map(q=>q.x),ZZ=ps.map(q=>q.z),pad=172,grid=9.6,xmin=Math.min(...XX)-pad,xmax=Math.max(...XX)+pad,zmin=Math.min(...ZZ)-pad,zmax=Math.max(...ZZ)+pad,bins=new Map(),pal=ids[c.id],wp=c.id==='valparaiso',mx=c.id==='taxco';
 const bin=(x,z)=>{const key=Math.floor(x/86)+','+Math.floor(z/86);if(!bins.has(key))bins.set(key,new Batch());return bins.get(key)};
 const cache=new Map,corner=(i,j)=>{const k=i*65536+j;let p=cache.get(k);if(p)return p;const x=xmin+grid*i,z=zmin+grid*j;p=H(x,z);p.pos=[x,p.y,z];cache.set(k,p);return p};
 for(let i=0;i<Math.ceil((xmax-xmin)/grid);i++)for(let j=0;j<Math.ceil((zmax-zmin)/grid);j++){
  const A=corner(i,j),B=corner(i,j+1),C=corner(i+1,j+1),D=corner(i+1,j);if(Math.min(A.d,B.d,C.d,D.d)>pad)continue;const [x,,z]=A.pos,water=A.wet&&B.wet&&C.wet&&D.wet;
  bin(x+grid*.5,z+grid*.5).quad(water?'glass':'dirt',A.pos,B.pos,C.pos,D.pos,water?0x799fa5:mx?0xbaad8f:wp?0xacaa8c:0xc6b997,[x*.55,z*.55,x*.55,(z+grid)*.55,(x+grid)*.55,(z+grid)*.55,(x+grid)*.55,z*.55]);
 }
 for(const [pitch,min,max] of [[11.9,17.8,55],[18.3,55,146]]){
  for(let i=0,x=xmin+pitch*.5;x<xmax;i++,x+=pitch)for(let j=0,z=zmin+pitch*.5;z<zmax;j++,z+=pitch){
   const r=rand(c.seed*7487+i*64151+j*71011+pitch*10),px=x+(r()-.5)*3.5,pz=z+(r()-.5)*3.5,g=H(px,pz),d=g.d;if(g.wet||d<min||d>=max)continue;
   const b=bin(px,pz),a=(r()-.5)*(wp?1.60:.90),ca=Math.cos(a),sa=Math.sin(a),near=d<55,P=(x,z,y)=>[px+ca*x+sa*z,g.y+y,pz-sa*x+ca*z];
   if(r()<(mx?.10:.18)){if(r()<.78)treeAt(b,P(0,0,-.29),3.3+r()*5.2,r,r()<.41?0:2);continue}
   const w=near?3.6+r()*1.62:3.9+r()*2.4,dep=near?3.1+r()*1.54:3.35+r()*2.26,h=3.6+r()*(mx?7.7:9.4);
   let floor=-4.9;for(const K of [-1,1])for(const J of [-1,1]){let v=P(K*w,J*dep,0);floor=Math.min(floor,H(v[0],v[2]).y-g.y-1.45)}
   const spec={P,w,d:dep,bottom:floor,eave:h,rise:.88+r()*.98,hip:dep*.39,color:pick(pal.wall,r),tiles:pick(pal.roof,r)};
   hipHouse(shellBus(b,wp?'tourSheet':'plaster',wp?'tourSheet':'roof'),spec);if(audit)audit('tour skyline',spec);
   for(const [sx,sz] of [[0,-1],[1,0],[0,1],[-1,0]]){
    const facing=(g.p.x-px)*(sx*ca+sz*sa)+(g.p.z-pz)*(sz*ca-sx*sa);if(!near&&facing<-.05*d)continue;
    for(let n=0;n<(near&&h>6.5?2:1);n++){const y=h-1.3-2.42*n;for(const v of (near?[-.58,0,.58]:[-.47,.47])){
     const X=sx?sx*(w+.026):v*w,Z=sz?sz*(dep+.026):v*dep,fp=(u,t,m=0)=>P(X+(sx?sx*m:u*.48),Z+(sz?sz*m:u*.48),y+t*.63);
     b.quad(near?'window_inset':'far',fp(-1,-1),fp(1,-1),fp(1,1),fp(-1,1),near?0xc8c2b1:0x6a706b,atlasUV((i+j+n)%4,2,2,.005));
     if(near&&n===0&&facing>0)b.quad('stair',fp(-1.1,-1.15,.04),fp(1.1,-1.15,.04),fp(1.1,-1,.04),fp(-1.1,-1,.04),0xcaba9e)
    }}
   }
  }
 }
 const out=new T.Group;out.name='skyline '+c.id;for(const b of bins.values())out.add(b.mesh(mats));out.traverse(o=>{o.castShadow=false;o.receiveShadow=false});return out
}

// Global deck stationing: a seam cannot restart at a 40 m chunk boundary. Most
// lower roads keep their own metre-mapped material rather than borrowing a Genoa repair.
export function addTourBoards(b,c,from,to,point){let count=0;
 for(const f of c.features){if(!Number.isFinite(f.lip)||f.to<from||f.from>=to)continue;for(const run of [[f.from,f.lip],...(f.landingSurface==='wood'?[[f.gapTo,f.to]]:[])]){
  let [a,z]=run,N=Math.round((z-a)/.265),ds=(z-a)/N;
  for(let i=0;i<N;i++){const S=a+i*ds;if(S<from-.00001||S>=to-.00001)continue;const lo=S+(i?.006:0),hi=S+ds-(i===N-1?0:.006),w0=c.sample(lo).width*.5,w1=c.sample(hi).width*.5,r=rand(i*7507+Math.round(f.s)*131+c.seed),v=r()*8,t=r()*7,ht=.006+.002*r(),clr=pick([0xd6bd97,0xe3cb9e,0xc6ac8e,0xd8c39d],r);b.quad('wood',point(lo,-w0,ht),point(lo,w0,ht),point(hi,w1,ht),point(hi,-w1,ht),clr,[v-w0,t,v+w0,t,v+w1,t+.069,v-w1,t+.069]);if(i%3===0)for(let k of [-1,1]){const s=lo+ds*.52,hw=c.sample(s).width/2,l=k*(hw-.090),p=(a,b)=>point(s+a,l+b,ht+.002);b.quad('metal',p(-.013,-.015),p(-.013,.014),p(.013,.014),p(.013,-.015),0x7f806c)}
  ++count}
 }}
 return count
}
