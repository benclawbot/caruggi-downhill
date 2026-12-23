// Beyond the route, occasional gaps should reveal a terraced Ligurian hillside,
// not the overlapping, untextured lot-size quads from V1. A continuous field
// shared by neighbouring cells avoids coplanar faces. Nothing enters the course.
import {rand} from './mesh.js';
import {atlasUV} from './materials.js';
export function makeHillside({points,batchAt,bounds}){
 const [x0,x1,z0,z1]=bounds,step=11.5;
 // Smooth the field independently of building placement. The scan-anchored
 // paving/stair ribbons take priority within 14 m of the route.
 function surface(x,z){let best=Infinity,w=0,h=0;for(const p of points){let d=(x-p[0])**2+(z-p[2])**2;best=Math.min(best,d);if(d>41000)continue;let k=1/((d+126)*(d+126));w+=k;h+=k*(p[1]-.038*(x-p[0])+.096*(z-p[2]));}let dist=Math.sqrt(best);let mu=Math.max(0,Math.min(1,(dist-18)/50));return {d:dist,h:h/(w||1)-8.7+mu*(.80*Math.sin(x*.052)+.84*Math.cos(z*.061))};}
 const west=Math.floor(x0/step)*step,south=Math.floor(z0/step)*step,nx=Math.ceil((x1-west)/step)+1,nz=Math.ceil((z1-south)/step)+1;
 const grid=Array.from({length:nz},(_,j)=>Array.from({length:nx},(_,i)=>{const x=west+i*step,z=south+j*step;let {d,h}=surface(x,z);return [x,h,z,d]}));
 const shade=(v)=>.84+.10*Math.sin(v[0]*.136+v[2]*.055)+.06*Math.cos(v[2]*.117-v[0]*.082);
 for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){
  const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i+1],d=grid[j+1][i];const vv=[a,d,c,b];
  if(vv.every(v=>v[3]<9)||vv.every(v=>v[3]>175))continue;
  const midx=(a[0]+c[0])/2,midz=(a[2]+c[2])/2,batch=batchAt(midx,midz),v3=p=>p.slice(0,3);
  const uv=vv.flatMap(v=>[v[0]*.67,v[2]*.67]);batch.quad('dirt',...vv.map(v3),0xc2d49c,uv,vv.map(shade));
 }
 const xy=(x,z)=>{let i=Math.max(0,Math.min(nx-2,Math.floor((x-west)/step))),j=Math.max(0,Math.min(nz-2,Math.floor((z-south)/step)));let a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i+1],d=grid[j+1][i],u=(x-a[0])/step,v=(z-a[2])/step;
 return v>=u?a[1]+v*(d[1]-a[1])+u*(c[1]-d[1]):a[1]+u*(b[1]-a[1])+v*(c[1]-b[1]);};
 const r=rand(16219),sedge=atlasUV(3,2,2,.004),pine=atlasUV(1,2,2,.004),olive=atlasUV(0,2,2,.004);
 function plant(batch,x,z,h,w,uv,col){let y=xy(x,z)-.04,ang=r()*Math.PI;
  for(let k=0;k<2;k++){let a=ang+k*Math.PI*.47,dx=w/2*Math.cos(a),dz=w/2*Math.sin(a);batch.quad('foliage',[x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx,y+h,z+dz],[x-dx,y+h,z-dz],col,uv);}}
 // Called only for unbuilt parcels, formerly featureless spaces between apartment
 // blocks. Two mixed-depth foliage planes per plant, all share the approved atlas.
 return function garden(batch,x,z,distance){if(distance<28||distance>131)return;
 let a=r()*Math.PI,dx=Math.cos(a),dz=Math.sin(a),len=4+r()*5;
 let X=x-len*dx,Z=z-len*dz,U=x+len*dx,V=z+len*dz,y=xy(X,Z),yy=xy(U,V),height=.63+r()*.5;if(r()>.32){batch.quad('stone',[X,y,Z],[U,yy,V],[U,yy+height,V],[X,y+height,Z],0xbead91,[0,0,len*2,0,len*2,height,0,height],[.65,.67,1,1]);}
 const n=2+Math.floor(r()*4);for(let k=0;k<n;k++){let px=x+(r()-.5)*11,pz=z+(r()-.5)*12,sp=r(),h=sp<.35?1.3+r()*1.3:sp<.65?4.7+r()*3.6:2.7+r()*2.8;plant(batch,px,pz,h,h*(sp<.35?1.8:sp<.65?.6:1.2),sp<.35?sedge:sp<.65?pine:olive,r()>.6?0xb6bb9c:0xd4d0a5)} };
}

// Close-range planting on the open verges, distinct from the far city.
// Low grasses are actual tapered leaf ribbons grouped into existing geometry;
// the shrubs are selected cells of the licensed four-species canopy sheet.
export function gardenMargins(batch,from,to,qAt,envPoint,point){
 const cell=2.4,start=Math.ceil(Math.max(0,from)/cell),end=Math.floor((to-.0001)/cell),shrub=atlasUV(3,2,2,.004),tree=atlasUV(0,2,2,.004);
 for(let idx=start;idx<=end;idx++){
  const s=idx*cell,q=qAt(s),frontGarden=(s>=1175&&s<=1206),gardenRegion=q.theme==='garden';
  if(!gardenRegion&&!frontGarden)continue;
  const r=rand(43093+idx*113);for(const side of [-1,1]){
   if(frontGarden&&side>0||!frontGarden&&r()>.52)continue;
   const half=q.width*.5,off=frontGarden?3+r()*2.6:3.5+r()*9,l=side*(half+off);
   // The garden at the rose arch sits on a raised terrace behind the low wall.
   const h=frontGarden?1.08+.27*Math.sin(s*.16):-.03-Math.min(1.65,Math.max(0,(off-6.4)/18)*1.7);
   const center=frontGarden?point(s,l,h):envPoint(s,l,h);
   for(let j=0;j<3+Math.floor(r()*4);j++){let x=center[0]+(r()-.5)*1.6,z=center[2]+(r()-.5)*1.6,ht=.10+.15*r(),rad=.02+r()*.035,y=center[1]-.04;
    const a=r()*6.28,u=Math.cos(a),v=Math.sin(a),color=r()>.45?0x819064:0xa3a675;
    batch.quad('plain',[x-rad*u,y,z-rad*v],[x+rad*u,y,z+rad*v],[x+rad*2*v,y+ht,z-rad*u],[x+rad*2*v,y+ht,z-rad*u],color,null,[.58,.58,1,1]);}
   if(r()>.43&&!frontGarden)continue;
   let ht=(frontGarden?(idx%4===0?2.5+r()*1.5:.7+r()*.9):.4+r()*1.0),w=ht*(ht>2?1.12:1.8),sp=ht>2?tree:shrub,angle=r()*6.28;
   for(let k=0;k<2;k++){const a=angle+k*1.44,dx=Math.cos(a)*w/2,dz=Math.sin(a)*w/2,[x,y,z]=center;
    batch.quad('foliage',[x-dx,y-.15,z-dz],[x+dx,y-.15,z+dz],[x+dx,y+ht,z+dz],[x-dx,y+ht,z-dz],r()>.5?0xbcc6a0:0xc7c8a6,sp);}
  }
 }
}
