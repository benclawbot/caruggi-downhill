// Original measured-in-metres, modular Genoese palazzi. Holes are omitted from
// the street wall, not covered by a painted "hole": window glass is behind jambs.
import {sampleCourse} from '../course.mjs';
import {add,sub,mul,unit,rand,mix} from './mesh.js';
import {atlasUV} from './materials.js';
import {facadeFinish,roofTints} from './facade-palette.js';
const PI=Math.PI,cl=(n,a,b)=>Math.max(a,Math.min(b,n)),UV=(x,y,z,w)=>[x,y,z,y,z,w,x,w];
const station=s=>{const q=sampleCourse(s);if(q.s===s)return q;const t=s-q.s;return {...q,x:q.x+Math.sin(q.heading)*t,z:q.z-Math.cos(q.heading)*t}};
const loc=(s,d,y)=>{const v=station(s);return[v.x+v.rx*d,y,v.z+v.rz*d]};
function panel(b,k,a,z,t,h,C,U,sh=null){b.quad(k,a,z,t,h,C,U,sh)}
function rod(b,k,o,e,r,c,n=4){b.cyl(k,o,e,r,r,c,n)}
export function addStreetBuilding(b,a,z,side,l,theme){
 const metrics={start:a,end:z,side,offset:l,theme,openings:0,doors:0,shutters:0,tiltedPanels:0,hinges:0,balconies:0};
 const m=(a+z)/2,len=z-a,Q=sampleCourse(m),isPal=theme==='square'||theme==='finish',inside=theme==='caruggi'||theme==='tunnel',resident=theme==='residential';
 const rr=rand((Math.round(a*17)*1103+Math.round(z/2)*41+side*89)>>>0),K=side,d=side*l;
 const va=sampleCourse(a),vz=sampleCourse(z),seed=rr(),bot=Math.min(va.y,vz.y)-1.1,base=Math.max(va.y,vz.y)+.11,rows=isPal?4+Number(seed>.69):resident?2+Math.floor(seed*2.85):2+Math.floor(seed*3.85),floor=(isPal?3.15:2.81)+rr()*.43,top=base+rows*floor+.23+rr()*.66,depth=4.3+rr()*3.9;
 const finish=facadeFinish(Q.zone,rr(),rr(),rr()),chrom=finish.wall,trim=finish.trim,shutter=finish.shutter;
 metrics.pigment=finish.name;metrics.wallTint=chrom;metrics.joinery=finish.joinery;

 const glass=[0xf5efe5,0xf1ebde,0xf0efe6,0xf6f1e7][Math.floor(rr()*4)],wall=rr()>.54?'plaster_spalled':'plaster',cap=seed>.79?'stone':'stair',salt=rr()*27;
 const full=Math.max(2,Math.round(len/(2.75+rr()*.31))),pitch=len/full,door=Math.floor(rr()*full),phase=rr();
 const O=(s,e,y)=>loc(s,d+K*e,y),axis=(s)=>{let q=sampleCourse(s);return {x:[Math.sin(q.heading),0,-Math.cos(q.heading)],r:[q.rx*K,0,q.rz*K]}}; 
 const fQ=(mat,x,z,e,y,h,c,stain=true)=>{if(z-x<.001||h-y<.001)return;b.quad(mat,O(x,e,y),O(z,e,y),O(z,e,h),O(x,e,h),c,(mat==='plaster'||mat==='plaster_spalled')?UV((x+salt)*finish.grainScale,(y+finish.grainOrigin)*finish.grainScale,(z+salt)*finish.grainScale,(h+finish.grainOrigin)*finish.grainScale):UV(x+salt,y,z+salt,h),stain?[.88,.89,1,1]:null)};
 const box=(key,s,e,y,w,h,t,col)=>{const v=axis(s);b.box(key,O(s,e,y),mul(v.x,w*.5),[0,h*.5,0],mul(v.r,t*.5),col)};
 const cornice=(y,th,proj,color,key='stair')=>{const zz=z-.006,aa=a+.006,at=y+th;
  b.quad(key,O(aa,-proj,y),O(zz,-proj,y),O(zz,-proj,at),O(aa,-proj,at),color,UV(0,0,len,th));b.quad(key,O(aa,-.006,y+.03),O(zz,-.006,y+.03),O(zz,-proj,y),O(aa,-proj,y),0xb9ac95,UV(0,0,len,proj));b.quad(key,O(aa,-proj,at),O(zz,-proj,at),O(zz,.03,at+.02),O(aa,.03,at+.02),color,UV(0,0,len,proj));};
 // Irregular side walls and pitched tile roofs; occasionally a corniced rooftop stairwell.
 for(const t of [a,z]){b.quad('farFacade',O(t,0,bot),O(t,depth,bot),O(t,depth,top),O(t,0,top),chrom,UV(0,0,depth,top-bot),[.69,.70,.96,.93])}
 fQ('farFacade',a,z,depth,bot,top,chrom); const roofRise=.60+rr()*1.30,spine=depth*(.36+rr()*.21),style=rr(),ridgeRise=(style<.15?.31:roofRise),roofTint=roofTints[Math.floor(rr()*roofTints.length)];
 for(const [e,lower] of [[-.19,top+.09],[depth+.20,top+(style>.78?.53:.09)]]){b.quad('roof',O(a-.06,e,lower),O(z+.06,e,lower),O(z+.06,spine,top+ridgeRise),O(a-.06,spine,top+ridgeRise),roofTint,UV(salt,0,salt+len,Math.abs(spine-e)));}
 for(const t of [a,z])b.quad('plaster',O(t,-.16,top+.08),O(t,depth+.16,top+.08),O(t,spine,top+ridgeRise-.016),O(t,spine,top+ridgeRise-.016),chrom,UV(0,0,depth,ridgeRise));
 if(seed>.53&&len>5){const unit=m+(phase-.5)*len*.59,y=top+ridgeRise*.81;box('brick',unit,spine,y+.365,.39,.89,.47,0xad8571);box('roof',unit,spine,y+.87,.55,.105,.64,0xb4896a);if(seed>.84){const Y=top+.25;box('plaster',m-len*.27,depth*.63,Y+.29,1.25,.65,1.08,0xc8baa3);box('roof',m-len*.27,depth*.63,Y+.68,1.43,.125,1.26,roofTint)}}
 const corn=inside?.13:isPal?.29:.20;cornice(top-.28,.11,corn*.72,trim);cornice(top-.112,.105,corn,trim);if(isPal||phase>.55)cornice(base+floor-.085,.082,isPal?.16:.087,trim);
 rod(b,'metal',O(a,-corn-.04,top-.024),O(z,-corn-.04,top-.024),.046,0x858779,6);
 // Distinct per-bay variation while window apertures remain coherent within a facade.
 for(let j=0;j<full;j++){
  const x=a+j*pitch,zj=a+(j+1)*pitch,s=(x+zj)*.5+(.035*Math.sin(j*3.74+salt)),w=Math.min((isPal?1.49:1.18)+rr()*.22,pitch*.53);
  let prev=bot;for(let row=0;row<rows;row++){
   const cell=(j*11+row*7+Math.round(seed*39))%19,doorHere=row===0&&j===door,gy=sampleCourse(s).y,low=doorHere?gy+.105:base+row*floor+(isPal?.70:.55)+(row===0?.24:0)+.035*Math.sin(j*2.23),
   tall=doorHere?Math.min(isPal?2.87:2.59,base+floor+.06-low):(isPal?1.82:1.53)+.15*Math.sin(row*.64+phase)+rr()*.12,
   wide=doorHere?Math.min(pitch*.70,isPal?1.68:1.43):w,hi=low+tall,L=s-wide*.5,R=s+wide*.5,back=doorHere?.25+seed*.12:.135+seed*.10;
   fQ(wall,x,zj,0,prev,low,chrom);fQ(wall,x,L,0,low,hi,chrom);fQ(wall,R,zj,0,low,hi,chrom);prev=hi;
   // Return walls darken into a real reveal: four surfaces, independent stone grain directions.
   const mat=doorHere?cap:'plaster',rc=doorHere?trim:0xc2b49f;
   b.quad(mat,O(L,0,low),O(L,back,low),O(L,back,hi),O(L,0,hi),rc,UV(0,0,back,tall),[.91,.60,.65,1]);
   b.quad(mat,O(R,back,low),O(R,0,low),O(R,0,hi),O(R,back,hi),rc,UV(0,0,back,tall),[.62,.91,1,.68]);
   b.quad(mat,O(L,0,hi),O(R,0,hi),O(R,back,hi),O(L,back,hi),0xb8b09b,UV(0,0,wide,back),[.92,.91,.62,.61]);
   b.quad('stair',O(L,-.029,low),O(R,-.029,low),O(R,back,low+.027),O(L,back,low+.027),trim,UV(0,0,wide,back+.029));
   if(doorHere){metrics.doors++;
    const uv=atlasUV((Math.floor(seed*4)+j)%4,2,2,.006);b.quad('door',O(L,back,low+.025),O(R,back,low+.025),O(R,back,hi),O(L,back,hi),0xfff2de,uv);
    // Piers, modest lintel cap, frequently a 3-pane transom and recessed door furniture.
    const jamb=isPal?.126:.097;for(const n of [-1,1]){let t=s+(wide*.5+jamb*.5)*n;box(cap,t,-.058,(low+hi)*.5,jamb,tall+.03,.13,trim);if(isPal||cell%3===1){box(cap,t,-.084,low+.15,jamb+.055,.33,.17,trim);box(cap,t,-.08,hi-.12,jamb+.04,.19,.145,trim)}}
    box(cap,s,-.063,hi+.105,wide+2*jamb+.12,.17,.18,trim);box('flagstone',s,-.113,gy+.046,wide+.25,.128,.32,0xc9baa2);
    if(cell%3!==1){const H=hi-.233;fQ('glass',L+.036,R-.036,back-.016,H,hi-.025,0x76837b,false);for(let n=-1;n<=1;n++)rod(b,'metal',O(s+n*wide*.23,back-.040,H),O(s+n*wide*.23,back-.040,hi-.018),.014,0x727265,5);}
    const bell=s+wide*.5+jamb+.137;box('metal',bell,-.038,low+1.35,.095,.165,.056,0x978c70);box('paint',bell,-.071,low+1.386,.068,.037,.013,0xbfbba7);
    const hand=s+wide*.30;rod(b,'metal',O(hand,back-.072,low+.89),O(hand,back-.072,low+1.087),.020,0xad9b75,5);continue
   }
   metrics.openings++;const inGlass=atlasUV((Math.floor(seed*4)+j+row)%4,2,2,.006);
   b.quad('window_inset',O(L,back,low),O(R,back,low),O(R,back,hi),O(L,back,hi),glass,inGlass);
   // A physical timber casement (double single-light) and projecting bevel/drip on sill.
   if(row<2||isPal&&row===2){fQ('wood',s-.020,s+.020,back-.029,low+.014,hi-.014,0xc1b9a3,false);fQ('wood',L+.013,R-.013,back-.031,low+tall*.57,low+tall*.57+.033,0xbdb5a3,false)}
   const out=isPal?.17:.126;box(cap,s,-out*.43,low-.051,wide+.20,.096,out+.09,trim);
   // Two individual working shutters; some are folded against plaster, others
   // open obliquely or partially closed. Dedicated metre-mapped louvre grain stays the same size at each opening.
   for(let n of [-1,1]){
    if(cell===18&&n===1||cell===11&&n===-1)continue;
    metrics.shutters++;const planar=cell%7===2?.82:cell%5===1?1.77:cell%6===4?2.15:2.94+.055*Math.sin(j*3.4+row+n),
    sway=Math.cos(planar),turn=Math.sin(planar),hinge=s+wide*.5*n,hingeOff=-.029,leaf=wide*.468;
    const tip=hinge-n*leaf*sway,te=hingeOff-leaf*turn,shadow=cell%2?0x9ca999:0x8f9a8a,H=tall-.022,y=low+.011;
    const loA=O(hinge,hingeOff,y),loB=O(tip,te,y),hiA=O(hinge,hingeOff,y+H),hiB=O(tip,te,y+H);
    const shutterUV=UV(0,0,leaf,H);
    b.quad('painted_shutter',loA,loB,hiB,hiA,shutter,shutterUV);
    // Selected lower hinged panels angle toward the street while the outside leaf
    // stays in place. Leave an opening underneath so the prop has legible depth.
    if((cell+row+(n===1?2:7))%9===2 && row<3 && planar>2.8){
      metrics.tiltedPanels++;const away=mul(axis(s).r,-1),lip=.13+(.04*phase),bl=mix(loA,loB,.09),br=mix(loA,loB,.91);
      const r=(p,up,out)=>add(add(p,[0,up,0]),mul(away,out));
      const bl0=r(bl,.141+.08,lip),br0=r(br,.141+.08,lip),tl=r(bl,H*.56,.030),tr=r(br,H*.56,.030);
      b.quad('painted_shutter',bl0,br0,tr,tl,shutter,UV(0,0,leaf*.82,H*.56-.14));
      b.quad('wood',bl0,br0,r(br,.15,.010),r(bl,.15,.010),0x667164,UV(0,0,leaf*.82,lip));
      b.quad('wood',r(bl,.15,.010),bl0,tl,r(bl,H*.56,.010),0x71816f,UV(0,0,lip,H*.46));
      b.quad('wood',br0,r(br,.15,.010),r(br,H*.56,.010),tr,0x778171,UV(0,0,lip,H*.46));
    }
    let adj=mul(axis(s).r,-.031);b.quad('wood',loB,add(loB,adj),add(hiB,adj),hiB,shadow,UV(0,0,.031,H));
    if(row<2){const c=0x797d6b;for(const yH of [y+.22,y+H-.24]){metrics.hinges++;const hP=O(hinge,hingeOff-.018,yH);rod(b,'metal',hP,add(hP,[0,.091,0]),.0115,c,4)}}
   }
   if((row===1||isPal&&row===2)&&((j+Math.round(phase*3))%3===1)&&(isPal||seed>.43)){
    metrics.balconies++;const slab=wide+.38,offset=.58+seed*.10,Y=low-.148,BB=(t,e,h)=>O(t,e,Y+h);
    box('stair',s,-offset*.48,Y,slab,.13,offset+.12,trim);const first=s-slab*.45,last=s+slab*.45,e=-offset*.94;
    for(let t of [first,last]){rod(b,'metal',BB(t,-.037,.70),BB(t,e,.70),.019,0x5e6861,5);let gn=BB(t,e,.06);rod(b,'metal',gn,BB(t,e,.71),.022,0x5b625c,5);if(isPal)rod(b,'stair',BB(t,-.06,-.31),BB(t,e*.81,-.055),.057,0xb9ae9b,6)}
    rod(b,'metal',BB(first,e,.70),BB(last,e,.70),.023,0x5c645d,5);
    for(let n=1;n<7;n++){let t=first+(last-first)*n/7;
     if((cell+n)%3===1){const A=BB(t,e,.09),Z=BB(t,e,.66),C=BB(t+.042,e-.031,.33);rod(b,'metal',A,C,.010,0x58605b,4);rod(b,'metal',C,Z,.010,0x58605b,4)}else rod(b,'metal',BB(t,e,.09),BB(t,e,.67),.011,0x616760,4)}
   }
  }
  fQ(wall,x,zj,0,prev,top,chrom);
 }
 // Independent downpipe elbows, stand-offs, erosion around a plinth and entrances.
 const pipeS=a+.21,yy=sampleCourse(pipeS).y,at=(t,e,h)=>O(t,e,h),color=0x8b8b7c;
 for(const [s0,out0,y0,s1,out1,y1] of [[pipeS,-.16,yy+.14,pipeS,-.105,yy+.31],[pipeS,-.105,yy+.31,pipeS,-.105,top-.39],[pipeS,-.105,top-.39,pipeS+.07,-corn-.033,top-.13],[pipeS+.07,-corn-.033,top-.13,pipeS+.07,-corn-.033,top]])rod(b,'metal',at(s0,out0,y0),at(s1,out1,y1),.038,color,7);
 for(let row=0;row<rows;row++){const h=base+.57+row*floor;box('metal',pipeS,-.081,h,.12,.035,.155,0x777d73)}
 if((seed>.70||isPal)&&len>6){let e=z-.31,H=sampleCourse(e).y;box('paint',e,-.054,H+.73,.33,.46,.09,0xabaa98);box('metal',e+.09,-.114,H+.70,.021,.076,.015,0x777568)}
 if(seed>.34){const xx=z-.68,sz=cl(len*.28,.8,1.78),gy=sampleCourse(xx).y;b.quad('wear',O(xx-sz*.5,-.038,gy+.09),O(xx+sz*.5,-.038,gy+.09),O(xx+sz*.5,-.038,gy+.99),O(xx-sz*.5,-.038,gy+.99),0xbfb5a6,atlasUV(Math.floor(seed*4)%4,4,1,.006));}
 return metrics;
}
