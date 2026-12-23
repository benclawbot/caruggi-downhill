import test from 'node:test';
import assert from 'node:assert/strict';
import {Batch} from '../dist/js/mesh.js';
import {addLandmarks} from '../dist/js/landmarks.js';
import {sampleCourse,length} from '../dist/course.mjs';
const size=40,all=[];
for(let s=0;s<length;s+=size){const b=new Batch;addLandmarks(b,s,s+size);if(b.b.size)all.push([s,b]);}
const tris=b=>[...b.b.values()].reduce((n,g)=>n+g.i.length/3,0);
test('landmark meshes contain finite positions, normals, material colours and UVs, all indices in bounds',()=>{
 let total=0;
 for(const [s,b] of all){const n=tris(b);assert.ok(n<5000,s+' chunk too heavy');total+=n;
  for(const [k,g] of b.b){
   const nv=g.p.length/3;assert.equal(g.n.length,nv*3);assert.equal(g.uv.length,nv*2);assert.equal(g.c.length,nv*3);
   for(const arr of [g.p,g.n,g.uv,g.c])assert.ok(arr.every(Number.isFinite),s+'/'+k+' nonfinite attribute');
   assert.ok(g.i.every(i=>Number.isSafeInteger(i)&&i>=0&&i<nv),k+' triangles out of bounds');
  }
 }
 assert.ok(total>5000&&total<20000);assert.ok(all.length<15);
});
test('chunk ownership neither drops nor duplicates geometry across a split',()=>{
 const unified=new Batch;addLandmarks(unified,0,length);
 assert.equal(all.reduce((c,[,b])=>c+tris(b),0),tris(unified));
 const changed=new Batch;addLandmarks(changed,700,680);assert.equal(tris(changed),0);
});
test('walls, overhead ribs, supports and props stay clear of a 2.35m-high ride corridor; barrel crown is curved',()=>{
 let overhead=Infinity,middle=Infinity,edges=Infinity;
 for(const [s,b] of all){const path=[];for(let t=Math.max(s-11,0);t<=Math.min(length,s+51);t+=.25)path.push(sampleCourse(t));
  function check(x,y,z,key){
   let near=Infinity,p;for(const candidate of path){const dd=(x-candidate.x)**2+(z-candidate.z)**2;if(dd<near){near=dd;p=candidate;}}
   // Refine the projected station inside the quarter-metre search bin: a 1 cm
   // flush manhole on a steep slope must not be measured against the next tread.
   const along=((x-p.x)*p.tx+(z-p.z)*p.tz)/(p.tx*p.tx+p.tz*p.tz);p=sampleCourse(p.s+Math.max(-.24,Math.min(.24,along)));
   const l=(x-p.x)*p.rx+(z-p.z)*p.rz,r=y-p.y+l*Math.tan(p.bank);
   if(Math.abs(l)<p.width/2-.035&&r>.015){assert.ok(r>=2.35,`${key} intrudes at station ${p.s}: lateral ${l}, height ${r}`);overhead=Math.min(overhead,r);}
   if(p.s>1900&&p.s<1927&&key==='brick'&&r>1.7){
    if(Math.abs(l)<.25)middle=Math.min(middle,r);else if(Math.abs(l)>1.6&&Math.abs(l)<1.85)edges=Math.min(edges,r);
   }
  }
  for(const [k,g] of b.b){const a=g.p;for(let i=0;i<a.length;i+=3)check(a[i],a[i+1],a[i+2],k);
   for(let i=0;i<g.i.length;i+=3){const u=g.i[i]*3,v=g.i[i+1]*3,w=g.i[i+2]*3;
    check((a[u]+a[v]+a[w])/3,(a[u+1]+a[v+1]+a[w+1])/3,(a[u+2]+a[v+2]+a[w+2])/3,k);
    for(const [o,j] of [[u,v],[v,w],[w,u]])check((a[o]+a[j])/2,(a[o+1]+a[j+1])/2,(a[o+2]+a[j+2])/2,k);
   }
  }
 }
 assert.ok(overhead>2.75&&middle>3.55&&middle-edges>.52,'barrel arch height / shoulder clearance');
});

test('both film-aligned alley set pieces and the lower wing exist in native geometry',()=>{
 const pink=new Batch,drain=new Batch,start=new Batch;addLandmarks(pink,1189,1209);addLandmarks(drain,1222,1230);addLandmarks(start,430,457);
 for(const k of ['plaster_spalled','wear','door','crowd'])assert.ok((pink.b.get(k)?.i.length??0)>0,k+' arch/lane omission');
 assert.ok((drain.b.get('plywood')?.i.length??0)>=24);assert.ok((drain.b.get('metal')?.i.length??0)>=6*13);
 for(const k of ['wood','crowd','foliage','terraceStone'])assert.ok((start.b.get(k)?.i.length??0)>0,k+' waiting-zone omission');
});

test('salmon entrance fanlight has eighteen genuinely lit, contiguous panes, not zero face normals',()=>{
 const b=new Batch();addLandmarks(b,1196,1200);const g=b.b.get('window_inset');assert.ok(g);
 assert.equal(g.p.length/12,18);
 for(let i=0;i<g.n.length;i+=3)assert.ok(Math.abs(Math.hypot(g.n[i],g.n[i+1],g.n[i+2])-1)<1e-6,'a collapsed normal turns this pane black');
 const door=b.b.get('door');assert.ok(door?.c.length);assert.ok(Math.min(...door.c)>.7,'dark green paint is already in the image; avoid multiplying by a second dark tint');
});
