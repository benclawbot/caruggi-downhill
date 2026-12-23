// Visible surfaces only. Geometry follows the existing physics/wheel sampler.
import {sampleCourse,features} from '../course.mjs';
import {rand} from './mesh.js';
const cl=(x,a,b)=>Math.max(a,Math.min(b,x)),U=(x,y,z,w)=>[x,y,z,y,z,w,x,w];
const P=(q,l,h)=>[q.x+q.rx*l,q.y-Math.tan(q.bank)*l+h,q.z+q.rz*l];
const pos=(s,l,h)=>P(sampleCourse(s),l,h);
const frac=(s,f,h)=>{const q=sampleCourse(s);return P(q,f*q.width*.5,h)};
export const deckSections=Object.freeze(features.flatMap((f,index)=>{
 const runs=Number.isFinite(f.lip)?[[f.from,f.lip,'takeoff'],...(f.landingSurface==='wood'?[[f.gapTo,f.to,'landing']]:[])]:f.type==='wallride'?[[f.from,f.to,'bank']]:[];
 return runs.map(([a,z,kind])=>({a,z,kind,id:f.id,index,dark:f.type==='sharkfin'||f.type==='wallride',spacing:kind==='landing'?.273:f.type==='wallride'?.236:f.type==='sharkfin'?.225:.255}));
}));
export const hasDeck=(s)=>deckSections.some(d=>s>=d.a&&s<d.z);
function bolt(b,s,l,h,r){ // Flush, six-sided head; stagger slots in the larger carriage bolts.
 const q=(x,y,up=0)=>pos(s+y,l+x,h+up),v=[q(-r,0),q(-r*.46,-r*.85),q(r*.46,-r*.85),q(r,0),q(r*.46,r*.85),q(-r*.46,r*.85)];
 b.quad('metal',v[0],v[1],v[2],v[3],0xbcb7a5,U(0,0,.04,.02));b.quad('metal',v[0],v[3],v[4],v[5],0xc2bca9,U(0,.02,.04,.04));
 if(r>.015)b.quad('metal',q(-r*.46,-.002,.0013),q(r*.43,-.002,.0013),q(r*.43,.002,.0013),q(-r*.46,.002,.0013),0x726c5e,U(0,0,.014,.005));
}
export function addRampDetail(b,from,to){
 let boards=0;for(const d of deckSections){if(d.z<=from||d.a>=to)continue;const span=d.z-d.a,count=Math.round(span/d.spacing),dx=span/count;
 for(let i=0;i<count;i++){const a=d.a+i*dx,e=d.a+(i+1)*dx;if(a<from-1e-8||a>=to-1e-8)continue;boards++;
  const r=rand(d.index*37037+i*19391+(d.kind==='landing'?46019:0)),gap=.006+r()*.007,s0=a+(i?gap*.48:0),s1=e-(i<count-1?gap*.52:0),q0=sampleCourse(s0),q1=sampleCourse(s1),pm=sampleCourse((s0+s1)*.5),w0=q0.width*.5,w1=q1.width*.5,h=.004+r()*.003;
  const ink=(d.dark?[0x79756e,0x756e66,0x80796f,0x726d64,0x847e72,0x7c7467]:[0xe4caab,0xd8bfa2,0xe6d0b3,0xdac1a3,0xe9d3b5,0xcfb398])[Math.floor(r()*6)];
  const cut=(r()-.5)*.63,join=pm.width>2.75&&i%3!==1,split=join?[-1,cut-.004,cut+.004,1]:[-1,1],u0=r()*8,v0=r()*4;
  for(let j=0;j<split.length-1;j++){if(join&&j===1)continue;const l=split[j],rr=split[j+1],phase=u0+(j===2?2.71:0);
   const A=P(q0,l*w0,h),B=P(q0,rr*w0,h),C=P(q1,rr*w1,h),D=P(q1,l*w1,h);
   // Never stretch the fibre to fit the road. Per-board origins survive chunk splits.
   const rough=d.dark||d.index%3!==0||i%6===0;
   // A slice INSIDE one weathered board of the sawn-timber image: the modeled
   // spacing defines each seam, not extra painted board lines. Some temporary
   // lighter structures retain the peeled birch veneer mixed with older planks.
   const startV=rough?(0.035+((i*5+d.index+j)%9)*.104)*1.5:v0, endV=rough?startV+.060:v0+s1-s0;
   b.quad(rough?'wood':'plywood',A,B,C,D,ink,[phase+l*w0,startV,phase+rr*w0,startV,phase+rr*w1,endV,phase+l*w1,endV]);
   if(i%2===0||i===count-1)b.quad('wood',P(q1,l*w1,-.021),P(q1,rr*w1,-.021),C,D,d.dark?0x837d72:0xbb9f7f,U(l*w1,0,rr*w1,.028));
  }
  if(i%2===0||i<2||i>count-3){const t=s0+dx*(.32+r()*.21),qw=sampleCourse(t).width*.5;for(const k of [-1,1])bolt(b,t,k*(qw-.093-.03*r()),h+.0018,i%5===1?.017:.014)}
  if(join&&i%3===0){const t=(s0+s1)*.5;for(const dir of [-1,1])bolt(b,t,cut*pm.width*.5+dir*.060,h+.0018,.016);}
  if(d.dark&&i%5===2){const t=s0+.093;const qw=sampleCourse(t).width*.5;bolt(b,t,-qw*.56,h+.002,.017);bolt(b,t,qw*.56,h+.002,.017);}
  if(i%7===1||i===count-1){const t=s0+Math.min(.067,(s1-s0)*.36),e0=Math.min(s1,t+.073);
   for(const k of [-1,1]){const f=(n,w,h)=>{const q=sampleCourse(n);return P(q,k*(q.width*.5+w),h)};
    b.quad('plywood',f(t,.077,-.14),f(e0,.077,-.14),f(e0,.077,-.052),f(t,.077,-.052),0xb49b7e,U(0,0,.074,.088));
    b.quad('wood',f(t,-.13,-.047),f(e0,-.13,-.047),f(e0,.079,-.05),f(t,.079,-.05),0xb99f7c,U(0,0,.074,.21));
   }}
  if(i%11===4||((i>count-4||i<3)&&i%2===0)){const k=r()>.5?1:-1,fr=k*(.23+r()*.38),end=.047+r()*.081;
   for(let m=0;m<2;m++){const p=fr+m*.015;b.quad('plywood',frac(s1-end,p-.009,h+.0015),frac(s1-end*.8,p+.006,h+.0015),frac(s1-.018,p+.009,h+.0015),frac(s1-.008,p-.002,h+.0015),d.dark?0xb5a791:0xc4ad8f,U(u0,v0,u0+.025,v0+end));}
  }
 }}
 return boards;
}

// These are actual local repair/casting sites, not a repeating decal every N metres.
export const drains=Object.freeze([70.4,177.8,326.6,387.8,584.7,684.3,809.4,906.5,978.3,1088.5,1213.9,1277.6,1403.2,1492.8,1591.6,1774.7,1810.5,1883.7,1947.8,2041.6,2164.2,2191.7]);
const patches=[[540.4,3.9,1],[617.9,4.8,-1],[681.3,3.2,1],[706.5,2.7,-1],[775.8,4.6,1],[1296.5,4.7,-1],[1324,2.1,1],[1417.8,4.1,-1],[1447.5,2.8,1],[1805.1,4.1,1],[1870,2.4,-1],[2167.5,3.2,-1],[2186.2,4.6,1]];
const serviceLids=[[79.8,-.32,.48],[295.4,.43,.43],[399.6,-.34,.45],[658.1,-.39,.55],[862.1,-.35,.46],[1100.8,-.40,.46],[1204.7,-.37,.44],[1319.8,-.37,.57],[1512.7,.43,.49],[1789.5,.44,.46],[1893.9,-.38,.40],[1972.8,.43,.44],[2187.3,-.35,.59]];
const stoneRepairs=[[102.1,.47],[195.2,-.52],[348.9,-.37],[490.3,.38],[849.2,-.46],[903.2,.47],[1083.2,.46],[1233.0,-.62],[1498.1,.5],[1589.8,-.48],[1652.5,.39],[1755.9,-.52],[1894.9,.48],[1958.6,-.43],[2042.6,.49]];
const marks=[[522.2,2.4,1],[527,1.34,1],[1310.4,2.85,-1],[1316.1,1.1,-1],[1429.1,2.1,1],[2161.1,2,-1],[2174.5,2.75,-1],[2181.3,1.45,-1]];
const salts=[.88,.07,.41,.64,.17,.54,.32],stone=[0xc1b8a5,0xa7a395,0xb4aea0,0xc9bba6,0xc0b5a2,0xa99e90];
// Match the old road triangles exactly, including tread height and bank.
// The two diagonals of a nonplanar road quad are not interchangeable.
function cellPoint(p,u,v,h){const[a,b,c,d]=p,o=[0,0,0];for(let i=0;i<3;i++)o[i]=v<=u?a[i]+(b[i]-a[i])*u+(c[i]-b[i])*v:a[i]+(c[i]-d[i])*u+(d[i]-a[i])*v;o[1]+=h;return o}
export function addCellDetail(b,q,s,n,j,l0,l1,p,width,isStep){
 if(s<0||s>=2200||q.surface==='wood'||n-s<.007)return;
 const len=n-s,side=j===0?-1:j===3?1:0;
 const at=(t,lat,h)=>cellPoint(p,cl((lat-l0)/(l1-l0),0,1),cl((t-s)/len,0,1),h);
 const face=(mat,a,z,leftL,rightL,leftR,rightR,h,col,seed=0)=>{
  const ta=Math.max(s,a),tz=Math.min(n,z);if(tz-ta<.003||z-a<.003)return;
  const f=(ta-a)/(z-a),g=(tz-a)/(z-a),lo=cl(leftL+(rightL-leftL)*f,l0,l1),hi=cl(leftR+(rightR-leftR)*f,l0,l1),ll=cl(leftL+(rightL-leftL)*g,l0,l1),rr=cl(leftR+(rightR-leftR)*g,l0,l1);
  if((hi-lo)+(rr-ll)<.0008)return;
  b.quad(mat,at(ta,lo,h),at(ta,hi,h),at(tz,rr,h),at(tz,ll,h),col,[lo*width+seed,ta,hi*width+seed,ta,rr*width+seed,tz,ll*width+seed,tz]);};
 const rect=(mat,a,z,l,r,h,col,k)=>face(mat,a,z,l,l,r,r,h,col,k),brick=q.surface==='brick'||q.material==='creuza',asphalt=q.surface==='asphalt';
 if(side){
  // Only one drainage run in narrow streets. Width is in real metres and
  // caps narrow appropriately on old steps; no decorative freeway shoulder.
  const drainSide=q.zoneIndex%3===0?1:-1,interval=isStep?.37:brick?.43:asphalt?.89:.68,phase=.15+(q.zoneIndex%5)*.087,gutter=Math.min((asphalt?.23:brick?.145:.19)/width,.115);
  const l=side<0?-1:1-gutter,rr=side<0?-1+gutter:1;
  if(side===drainSide||(!isStep&&Math.floor((s+q.zoneIndex*11)/18)%7===3)){
   const a=s+.002,z=isStep?n-Math.min(.137,len*.42):n;
   if(z>a){rect('stair',a,z,l,rr,.004,asphalt?0x898b80:0x928c7e,2.5);
    for(let k=Math.floor((a-phase)/interval)-1;k<=Math.ceil((z-phase)/interval);k++){
     const x=phase+k*interval,aa=Math.max(a,x+.014),zz=Math.min(z,x+interval-.010);if(zz-aa<.018)continue;
     const rf=salts[Math.abs(k+q.zoneIndex*3)%salts.length];rect(brick?'brick':'flagstone',aa,zz,l+(.004+.016*rf)/width,rr-.007/width,.008,stone[Math.abs(k+q.zoneIndex)%stone.length],rf*21);
    }}}
  // Small embedded chips appear in pockets at the edges, not across every road.
  const dx=1.71;for(let v=Math.floor(s/dx);v<=Math.floor(n/dx);v++){
   const r=rand(v*9049+side*15793);if(r()>.155||isStep&&r()>.43)continue;
   for(let j=0;j<3;j++){const t=(v+.10+r()*.79)*dx;if(t<s+.053||t>n-(isStep?.16:.053))continue;
    const f=side*(1-(.06+.16*r())/width),rad=.013+.022*r();if(f-rad/width<l0||f+rad/width>l1)continue;
    b.quad(brick?'brick':'flagstone',at(t-rad,f-rad*.44/width,.010),at(t-rad*.35,f+rad/width,.010),at(t+rad,f+rad*.63/width,.014),at(t+rad*.52,f-rad/width,.010),r()>.54?0xad9e8a:0x958e7c,U(1.4,1.1,1.45,1.15));
   }}
  if(!isStep)for(let k=0;k<drains.length;k++){const ds=drains[k];if(ds+.51<=s||ds>=n||side!==(k%3===1?1:-1))continue;
   const l=Math.max(l0,side<0?-1+.014/width:1-.24/width),r=Math.min(l1,side<0?-1+.24/width:1-.014/width);if(r-l<.021)continue;
   rect('metal',ds,ds+.51,l,r,.014,0xa7a392);rect('rubber',ds+.025,ds+.485,l+.009/width,r-.009/width,.016,0x645f52);
   for(let bj=0;bj<8;bj++){const a=ds+.039+bj*.056;rect('metal',a,a+.021,l+.008/width,r-.008/width,.0187,bj%3?0x999788:0xaaa494);}
  }
 }
 if(!isStep&&(!q.feature?.lip||s<q.feature.from||s>q.feature.to)){
  // A small number of cast service covers in the riding lane. The two-piece
  // castings have a worn surround, inset two-lift grips and diagonally paired ribs.
  for(let k=0;k<serviceLids.length;k++){const [st,f,sz]=serviceLids[k];if(st+sz<=s||st>=n)continue;
   const hw=sz*.50/width,bd=.022/width,lt=f-hw,rt=f+hw;
   if(rt<l0||lt>l1)continue;
   rect(asphalt?'asphalt':'flagstone',st-.045,st+sz+.045,lt-.046/width,rt+.046/width,.004,asphalt?0x958f80:0xc6b9a3,4+k);
   rect('metal',st,st+sz,lt,rt,.007,0xa69f8b);
   for(let n1=0;n1<2;n1++){const l=n1?f+.009/width:lt+bd,r=n1?rt-bd:f-.009/width;
    rect('metal',st+.018,st+sz-.018,l,r,.0092,n1?0x928e7d:0x8d8979,k);
    for(let a=0;a<4;a++){const t=st+.048+a*(sz-.112)/4;face('metal',t,t+.024,l+.008,l+.025,r-.021,r-.007,.0112,n1?0xaaa28a:0xa6a18f);}
    rect('rubber',st+sz*.64,st+sz*.70,(l+r)*.5-.015/width,(l+r)*.5+.015/width,.012,0x6b675b,k);
   }}
  if(!asphalt)for(let i=0;i<stoneRepairs.length;i++){const [st,f]=stoneRepairs[i],d=.49+(i%3)*.102;if(st+d<=s||st>=n)continue;
   const w=(.37+(i%3)*.057)/width,l=f-w*.5,r=f+w*.5,part=st+d*.55;
   if(r<l0||l>l1)continue;rect('stair',st,st+d,l,r,.003,0xa49887,i);
   face('flagstone',st+.009,part-.009,l+.007,l+.016,r-.012,r-.018,.0075,i%2?0xc9bca6:0xbbb1a0,6.41*i);
   face('flagstone',part+.005,st+d-.009,l+.015,l+.011,r-.018,r-.014,.0075,i%2?0xbab19e:0xcbb9a6,4.9*i);
  }
 }
 if(asphalt){
  for(let i=0;i<patches.length;i++){const[a,len,k]=patches[i];if(a+len<=s||a>=n)continue;
   const l=k>0?.35:-.72,w=(.47+salts[i%7]*.19)/width,sk=(salts[(i+2)%7]-.5)*.1;
   const pf=(v,side)=>l+sk*v+side*w+(Math.sin(v*14.8+i*2.11)*.042+Math.cos(v*11.0+i+side)*.029)/width;
   for(let m=0;m<5;m++){const x=m/5,y=(m+1)/5;
    face('asphalt',a+x*len,a+y*len,pf(x,0),pf(y,0),pf(x,1),pf(y,1),.0025,i%3?0xe4e2d9:0xdddcd2,7.3+i);
    if(m!==1&&m!==4)face('asphalt',a+x*len+.025,a+y*len-.025,pf(x,0),pf(y,0),pf(x,0)+.010,pf(y,0)+.009,.004,0xc8c5bb,8.1+i);
   }
  }
  for(const[a,len,k]of marks){if(a+len<=s||a>=n)continue;const f=k*.63,w=.077/width,m=a+len*.53;
   // Faded municipal paint in two worn, torn fragments on a few wide sections.
   face('paint',a,m-.065,f,f+.006,f+w,f+w+.002,.0045,0xb6b3a0,3.6);
   face('paint',m+.08,a+len*.93,f+.003,f+.011,f+w-.012,f+w-.009,.0045,0xb4af99,3.6);
  }
 }
}
