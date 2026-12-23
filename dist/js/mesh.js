import * as T from '../vendor/three.module.min.js';
export const V=(x=0,y=0,z=0)=>[x,y,z], add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mul=(a,t)=>[a[0]*t,a[1]*t,a[2]*t], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1)), mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t), up=[0,1,0];
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));export function rand(seed){let a=seed|0;return()=>{a+=0x6D2B79F5;let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296}}
const cc=new Map();function color(v){if(Array.isArray(v))return v;if(!cc.has(v)){const c=new T.Color(v);cc.set(v,[c.r,c.g,c.b]);}return cc.get(v)}
export class Batch{
 constructor(){this.b=new Map()}
 quad(k,a,b,c,d,col=0xffffff,uv=null,sh=null){let g=this.b.get(k);if(!g)this.b.set(k,g={p:[],n:[],uv:[],c:[],i:[]});if(![a,b,c,d].every(p=>p.every(Number.isFinite)))return;
 const ab=sub(b,a),ac=sub(c,a),ad=sub(d,a),n0=cross(ab,ac),n1=cross(ac,ad),q0=dot(n0,n0)>1e-19,q1=dot(n1,n1)>1e-19;
 if(!q0&&!q1)return;let ref=cross(ab,ad);if(dot(ref,ref)<1e-19)ref=q0?n0:n1;
 const norm=unit(ref), cs=color(col),at=g.p.length/3;let u=uv||[0,0,1,0,1,1,0,1]; const vs=[a,b,c,d];for(let i=0;i<4;i++){g.p.push(...vs[i]);g.n.push(...norm);g.uv.push(u[i*2],u[i*2+1]);let l=sh?sh[i]:1;g.c.push(cs[0]*l,cs[1]*l,cs[2]*l)}if(q0)g.i.push(at,at+1,at+2);if(q1)g.i.push(at,at+2,at+3)}
 tri(k,a,b,c,col=0xffffff,uv=null,shade=null){const norm0=cross(sub(b,a),sub(c,a));if(![a,b,c].every(p=>p.every(Number.isFinite))||dot(norm0,norm0)<1e-19)return;let g=this.b.get(k);if(!g)this.b.set(k,g={p:[],n:[],uv:[],c:[],i:[]});const at=g.p.length/3,n=unit(norm0),rgb=color(col),tex=uv||[0,0,1,0,0,1];[a,b,c].forEach((p,i)=>{g.p.push(...p);g.n.push(...n);g.uv.push(tex[2*i],tex[2*i+1]);const f=shade?shade[i]:1;g.c.push(rgb[0]*f,rgb[1]*f,rgb[2]*f)});g.i.push(at,at+1,at+2)}
 box(k,o,rx,uy,fz,col,tex=1,ao=true){const a=mul(rx,-1),b=mul(uy,-1),c=mul(fz,-1),p=(r,u,f)=>add(o,add(r,add(u,f))); const x=Math.max(.01,Math.hypot(...rx)*2/tex),y=Math.max(.01,Math.hypot(...uy)*2/tex),z=Math.max(.01,Math.hypot(...fz)*2/tex),uv=(x,y)=>[0,0,x,0,x,y,0,y]; let l=ao?[.78,.80,1,1]:null;
 const q=(v,w,h,shade=l)=>this.quad(k,...v,col,uv(w,h),shade);
 q([p(a,b,c),p(rx,b,c),p(rx,uy,c),p(a,uy,c)],x,y);
 q([p(rx,b,fz),p(a,b,fz),p(a,uy,fz),p(rx,uy,fz)],x,y);
 q([p(a,b,fz),p(a,b,c),p(a,uy,c),p(a,uy,fz)],z,y);
 q([p(rx,b,c),p(rx,b,fz),p(rx,uy,fz),p(rx,uy,c)],z,y);
 q([p(a,uy,c),p(rx,uy,c),p(rx,uy,fz),p(a,uy,fz)],x,z,null);q([p(a,b,fz),p(rx,b,fz),p(rx,b,c),p(a,b,c)],x,z,null)}
 cyl(k,a,b,r1,r2,col,n=6){const f=sub(b,a),flen=Math.hypot(...f);if(flen<.0001)return;const d=mul(f,1/flen),r=unit(cross(d,Math.abs(d[1])>.8?[1,0,0]:up)),t=cross(d,r);
 let prev=null;for(let i=0;i<=n;i++){const h=Math.PI*2*i/n,dir=add(mul(r,Math.cos(h)),mul(t,Math.sin(h))),v=[add(a,mul(dir,r1)),add(b,mul(dir,r2))];if(prev)this.quad(k,prev[0],v[0],v[1],prev[1],col,[0,0,.5,0,.5,flen,0,flen]);prev=v}}
 mesh(mats){const grp=new T.Group();for(const [k,g] of this.b){if(!g.i.length)continue;const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(g.p,3));geom.setAttribute('normal',new T.Float32BufferAttribute(g.n,3));geom.setAttribute('color',new T.Float32BufferAttribute(g.c,3));geom.setAttribute('uv',new T.Float32BufferAttribute(g.uv,2));geom.setIndex(g.i);geom.computeBoundingSphere();const m=new T.Mesh(geom,mats[k]||mats.plain);m.receiveShadow=!['foliage','crowd','mark','net'].includes(k);m.castShadow=!['mark','glass','crowd','foliage','net','far'].includes(k);m.name=k;grp.add(m)}return grp}
}
export function releaseGroup(g){g.traverse(x=>{x.geometry?.dispose()});g.removeFromParent()}
