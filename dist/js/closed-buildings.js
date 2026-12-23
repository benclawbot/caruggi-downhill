// Opaque construction solids. Glazing, reveals, foundations, soffits, eaves,
// ridge and gables share vertices in world space; surface decoration is separate.
import {ShapeUtils,Vector2} from '../vendor/three.module.min.js';
import {sub,cross,dot} from './mesh.js';
const uv=(w=1,h=1)=>[0,0,w,0,w,h,0,h],up=[0,1,0],down=[0,-1,0];
function oriented(b,key,ps,c,tex,orient,sh=null){
 let n=cross(sub(ps[1],ps[0]),sub(ps[2],ps[0]));if(ps.length===4&&dot(n,n)<1e-19)n=cross(sub(ps[2],ps[0]),sub(ps[3],ps[0]));const order=dot(n,orient)<0?(ps.length===3?[0,2,1]:[0,3,2,1]):(ps.length===3?[0,1,2]:[0,1,2,3]);
 const pos=order.map(i=>ps[i]),t=order.flatMap(i=>[tex[i*2],tex[i*2+1]]),shade=sh?order.map(i=>sh[i]):null;
 if(ps.length===3)b.tri(key,...pos,c,t,shade);else b.quad(key,...pos,c,t,shade);
}
export function streetShell(b,meta){
 const {O,a,z,bays,side,depth,bot,top,spine,ridgeRise,stepped,roofTint,chrom,wall,grain,salt,cap,trim,glass}=meta;const ef=-.19,eb=depth+.20,ft=top+.095,bt=top+(stepped?.525:.095),rt=top+ridgeRise+.035;
 const pit=(s,dep,h)=>O(s,dep,h),along=s=>sub(O(Math.min(z,s+.003),0,bot),O(Math.max(a,s-.003),0,bot)),out=(s)=>sub(O(s,-.1,bot),O(s,0,bot));
 const tri=(k,pts,c,u,dir)=>oriented(b,k,pts,c,u,dir);
 for(const v of bays){const {x,e,holes}=v,m=(x+e)/2,front=out(m),back=front.map(t=>-t),W=e-x;
  const poly=[[x,bot],[e,bot],[e,top],[x,top]],rings=holes.map(p=>[[p.L,p.lo],[p.L,p.hi],[p.R,p.hi],[p.R,p.lo]]),vec=rs=>rs.map(([x,y])=>new Vector2(x,y)),flat=poly.concat(...rings),faces=ShapeUtils.triangulateShape(vec(poly),rings.map(vec));
  for(const ix of faces){const pts=ix.map(i=>flat[i]),u=pts.flatMap(([s,y])=>[(s+salt)*grain.grainScale,(y+grain.grainOrigin)*grain.grainScale]);tri(wall,pts.map(([s,y])=>O(s,0,y)),chrom,u,front);}
  for(const p of holes){const {L,R,lo,hi,d,door,atlas}=p,tall=hi-lo,wide=R-L,M=(R+L)/2,S=along(M),LS=S.map(n=>-n),M0=door?cap:'plaster',rc=door?trim:0xc2b49f;
   oriented(b,M0,[O(L,0,lo),O(L,d,lo),O(L,d,hi),O(L,0,hi)],rc,uv(d,tall),S,[.91,.66,.69,1]);
   oriented(b,M0,[O(R,d,lo),O(R,0,lo),O(R,0,hi),O(R,d,hi)],rc,uv(d,tall),LS,[.67,.91,1,.69]);
   oriented(b,M0,[O(L,0,hi),O(R,0,hi),O(R,d,hi),O(L,d,hi)],0xb8b09b,uv(wide,d),down);
   oriented(b,'stair',[O(L,0,lo),O(R,0,lo),O(R,d,lo),O(L,d,lo)],trim,uv(wide,d),up);
   oriented(b,door?'door':'window_inset',[O(L,d,lo),O(R,d,lo),O(R,d,hi),O(L,d,hi)],door?0xfff2de:glass,atlas,front);
  }
  // Back, buried foundation, soffit bands, boxed eaves and continuous tile.
  oriented(b,'farFacade',[O(x,depth,bot),O(e,depth,bot),O(e,depth,top),O(x,depth,top)],chrom,uv(W,top-bot),back);
  oriented(b,'stone',[O(x,0,bot),O(e,0,bot),O(e,depth,bot),O(x,depth,bot)],0xaaa291,uv(W,depth),down);
  for(const[edge,outer,ht,direction]of [[0,ef,ft,front],[depth,eb,bt,back]]){
   oriented(b,'wood',[O(x,edge,top),O(e,edge,top),O(e,outer,top),O(x,outer,top)],0xa99578,uv(W,.20),down);
   oriented(b,'wood',[O(x,outer,top),O(e,outer,top),O(e,outer,ht),O(x,outer,ht)],0xb5997f,uv(W,ht-top),direction);
   oriented(b,'roof',[O(x,outer,ht),O(e,outer,ht),O(e,spine,rt),O(x,spine,rt)],roofTint,[salt+x,0,salt+e,0,salt+e,Math.abs(spine-outer),salt+x,Math.abs(spine-outer)],up);
  }
 }
 for(const end of [a,z]){const dir=along(end).map(v=>v*(end===a?-1:1));
  oriented(b,'farFacade',[O(end,0,bot),O(end,depth,bot),O(end,depth,top),O(end,0,top)],chrom,uv(depth,top-bot),dir);
  const cs=[[ef,ft],[ef,top],[0,top],[depth,top],[eb,top],[eb,bt]],peak=O(end,spine,rt);
  for(let i=0;i<cs.length-1;i++){const l=cs[i],r=cs[i+1];tri('plaster',[O(end,...l),O(end,...r),peak],chrom,[l[0],l[1]-top,r[0],r[1]-top,spine,rt-top],dir);}
 }
}
// Compact, hipped single solid for skyline and the buildings past the finish.
export function hipHouse(b,{P,w,d,bottom,eave,rise,hip,color,tiles}){
 const q=(x,z,h)=>P(x,z,h),E=eave,R=E+rise,T=(ps,mat,c,tx,dir)=>oriented(b,mat,ps,c,tx,dir),dir=(x,z)=>sub(q(x,z,E),q(0,0,E));
 const f=[q(-w,-d,E),q(w,-d,E),q(w,d,E),q(-w,d,E)],g=[q(-w,-d,bottom),q(w,-d,bottom),q(w,d,bottom),q(-w,d,bottom)],ridge=[q(-w+hip,0,R),q(w-hip,0,R)];
 T(g,'stone',0xa49b89,uv(2*w,2*d),down);
 for(let i=0;i<4;i++){const j=(i+1)%4,D=[dir(0,-d),dir(w,0),dir(0,d),dir(-w,0)][i];T([g[i],g[j],f[j],f[i]],'farFacade',color,uv(i%2?2*d:2*w,E-bottom),D);}
 T([f[0],f[1],ridge[1],ridge[0]],'roof',tiles,uv(2*w,d),up);T([f[3],f[2],ridge[1],ridge[0]],'roof',tiles,uv(2*w,d),up);
 T([f[1],f[2],ridge[1]],'roof',tiles,[0,0,2*d,0,d,hip],up);T([f[3],f[0],ridge[0]],'roof',tiles,[0,0,2*d,0,d,hip],up);
}

// A genuine solid, including a recessed, closed-backed arched doorway.
// The outside wall is meshed by columns at every arch segment and gate jamb.
// The adjacent full-height columns respect sill/spring vertices (no T-junctions).
export function gatedWall(b,spec){
 const {a,z,O,bottom,high,depth,roofRise=0,wall,color,roof=0xb49479,gate:G,style='house'}=spec,steps=G?.n||14;
 const xs=[a,z];let grid=Math.ceil((z-a)/(spec.grid||1.32));for(let j=1;j<grid;j++){let x=a+(z-a)*j/grid;if(!G||x<G.x-G.r-.022||x>G.x+G.r+.022)xs.push(x)}
 if(G)for(let j=0;j<=steps;j++)xs.push(G.x-G.r*Math.cos(Math.PI*j/steps));xs.sort((l,r)=>l-r);
 const L=G?G.x-G.r:0,R=G?G.x+G.r:0,inside=x=>G&&x>L+.00001&&x<R-.00001,cut=x=>G&&(Math.abs(x-L)<.00001||Math.abs(x-R)<.00001),arc=x=>cut(x)?G.spring:G.spring+G.rise*Math.sqrt(Math.max(0,1-((x-G.x)/G.r)**2)),kind=style==='retaining'?'stair':'roof';
 const H=(x,e,y)=>O(x,e,y),away=s=>sub(H(s,-.09,bottom(s)),H(s,0,bottom(s))),long=s=>sub(H(Math.min(z,s+.017),0,bottom(s)),H(Math.max(a,s-.017),0,bottom(s))),neg=p=>p.map(v=>-v);
 const tile=(k,ps,c,us,aim)=>oriented(b,k,ps,c,us,aim);
 const stripe=(k,aa,zz,e0,e1,y0,y1,z0,z1,c,aim,us=null)=>tile(k,[H(aa,e0,y0),H(zz,e1,y1),H(zz,e1,z1),H(aa,e0,z0)],c,us||[aa,y0,zz,y1,zz,z1,aa,z0],aim);
 function zipper(aa,zz,la,ra,aim){let i=0,j=0;while(i<la.length-1||j<ra.length-1){const li=i<la.length-1?(la[i+1]-la[0])/(la.at(-1)-la[0]):Infinity,rj=j<ra.length-1?(ra[j+1]-ra[0])/(ra.at(-1)-ra[0]):Infinity;
  if(li<=rj){tile(wall,[H(aa,0,la[i]),H(zz,0,ra[j]),H(aa,0,la[i+1])],color,[aa,la[i],zz,ra[j],aa,la[i+1]],aim);i++;}
  else {tile(wall,[H(aa,0,la[i]),H(zz,0,ra[j]),H(zz,0,ra[j+1])],color,[aa,la[i],zz,ra[j],zz,ra[j+1]],aim);j++;}
 }}
 for(let j=0;j<xs.length-1;j++){const x=xs[j],e=xs[j+1],bot0=bottom(x),bot1=bottom(e),top0=high(x),top1=high(e),mid=(x+e)/2,front=away(mid),back=neg(front),w=e-x;
  if(inside(mid)){
   const y=G.floor,h=G.spring,t0=arc(x),t1=arc(e),d=G.depth;
   stripe(wall,x,e,0,0,bot0,bot1,y,y,color,front);stripe(wall,x,e,0,0,t0,t1,top0,top1,color,front);
   tile('stair',[H(x,0,y),H(e,0,y),H(e,d,y),H(x,d,y)],0xc4b7a1,uv(w,d),up);
   tile('stair',[H(x,0,t0),H(e,0,t1),H(e,d,t1),H(x,d,t0)],0xb6a893,uv(w,d),down);
   const u=G.doorUV,xp=s=>(s-L)/(R-L),u0=u[0]+xp(x)*(u[2]-u[0]),u1=u[0]+xp(e)*(u[2]-u[0]);
   stripe('door',x,e,d,d,y,y,h,h,G.doorColor||0xfcf0dc,front,[u0,u[1],u1,u[1],u1,u[5],u0,u[5]]);
   const f=G.glassUV||G.doorUV,tu0=f[0]+xp(x)*(f[2]-f[0]),tu1=f[0]+xp(e)*(f[2]-f[0]),tv0=f[1]+.077,hlo=(t0-h)/G.rise,hhi=(t1-h)/G.rise;
   stripe(G.glassKey||'window_inset',x,e,d,d,h,h,t0,t1,G.glassColor||0xf6f0e4,front,[tu0,tv0,tu1,tv0,tu1,tv0+hhi*(f[5]-tv0),tu0,tv0+hlo*(f[5]-tv0)]);
  }else{
   const knots=(s,b,t)=>cut(s)?[b,G.floor,G.spring,t]:[b,t];zipper(x,e,knots(x,bot0,top0),knots(e,bot1,top1),front);
  }
  stripe(style==='retaining'?wall:'plaster',x,e,depth,depth,bot0,bot1,top0+roofRise,top1+roofRise,color,back);
  tile(kind,[H(x,0,top0),H(e,0,top1),H(e,depth,top1+roofRise),H(x,depth,top0+roofRise)],style==='retaining'?0xc1b49c:roof,uv(w,depth),up);
  tile('stone',[H(x,0,bot0),H(e,0,bot1),H(e,depth,bot1),H(x,depth,bot0)],0xa39783,uv(w,depth),down);
 }
 for(const x of [a,z]){const dir=long(x).map(v=>v*(x===a?-1:1));tile(wall,[H(x,0,bottom(x)),H(x,depth,bottom(x)),H(x,depth,high(x)+roofRise),H(x,0,high(x))],color,uv(depth,high(x)-bottom(x)),dir);}
 if(G)for(const x of [L,R]){const dir=long(x).map(v=>v*(x===L?1:-1));tile('stair',[H(x,0,G.floor),H(x,G.depth,G.floor),H(x,G.depth,G.spring),H(x,0,G.spring)],0xb5a691,uv(G.depth,G.spring-G.floor),dir);}
}
// Closed bridgehouse with an actual ride-through void. The two U-shaped ends
// join the exterior shell to the brick liner; there is no face across the road.
export function bridgeShell(b,g,from=-Infinity,to=Infinity){
 const {start,end,seg,steps,inner,outer,light,forward}=g,N=seg+2,neg=a=>a.map(x=>-x),draw=(k,ps,c,tx,n,sh)=>oriented(b,k,ps,c,tx,n,sh);
 for(let j=0;j<steps;j++){const a=start+(end-start)*j/steps,z=start+(end-start)*(j+1)/steps;
  if(a<from||a>=to)continue;const m=(a+z)*.5;
  for(let i=0;i<N;i++){let t=i+1,crown=i!==0&&i!==N-1,OA=outer(a,i),OB=outer(z,i),OC=outer(z,t),OD=outer(a,t),A=inner(a,i),B=inner(z,i),C=inner(z,t),D=inner(a,t);
   const rad=sub(outer(m,i+.5),inner(m,i+.5)),u0=(i-1)*Math.PI/seg,u1=(t-1)*Math.PI/seg,dim=crown?(u1-u0)*2.1:2.76;
   draw(crown?'brick':'stone',[A,B,C,D],crown?0xc5ac91:0xbcaa93,[a*.86,dim*i,z*.86,dim*i,z*.86,dim*t,a*.86,dim*t],neg(rad),[light(a,u0),light(z,u0),light(z,u1),light(a,u1)]);
   draw(crown?'roof':'plaster',[OA,OB,OC,OD],crown?0xad8672:0xcaa58b,[a,dim*i,z,dim*i,z,dim*t,a,dim*t],crown?up:rad);
   for(const [s,fin] of [[a,-1],[z,1]])if((fin===-1&&j===0)||(fin===1&&j===steps-1)){
    draw('plaster',[inner(s,i),inner(s,t),outer(s,t),outer(s,i)],0xcaa58b,uv(dim,2.20),forward(s).map(v=>fin*v));
   }
  }
  for(const i of [0,N])draw('stone',[inner(a,i),inner(z,i),outer(z,i),outer(a,i)],0xa39176,uv(z-a,.35),down);
 }
}
export function flatHouse(b,{P,w,d,bottom,eave,color}){
 const h=eave,o=bottom,dir=(x,z)=>sub(P(x,z,h),P(0,0,h)),q=[[-w,-d],[w,-d],[w,d],[-w,d]],lo=q.map(([x,z])=>P(x,z,o)),hi=q.map(([x,z])=>P(x,z,h));
 oriented(b,'stone',lo,0x91897b,uv(2*w,2*d),down);oriented(b,'metal',hi,0x8e8e86,uv(2*w,2*d),up);
 for(let i=0;i<4;i++){const j=(i+1)%4;oriented(b,'plaster',[lo[i],lo[j],hi[j],hi[i]],color,uv(i%2?2*d:2*w,eave-o),[dir(0,-d),dir(w,0),dir(0,d),dir(-w,0)][i]);}
}
