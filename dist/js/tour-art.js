// Original, metrically sized surface studies, kept local and generated once on the
// first non-Genoa course. No downloads, photographs or extra script dependencies.
import * as T from '../vendor/three.module.min.js';
import {rand} from './mesh.js';
const TAU=2*Math.PI,fract=x=>x-Math.floor(x),mix=(a,b,t)=>a+(b-a)*t,min=Math.min,max=Math.max;
const ct=(n,m=n)=>{const c=document.createElement('canvas');c.width=n;c.height=m;return[c,c.getContext('2d')]};
function canvasMap(c,repeat=1,color=true){let t=new T.CanvasTexture(c);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=3;t.repeat.set(repeat,repeat);return t}
function grain(x,y){let k=Math.imul(x+107,374761393)+Math.imul(y+41,668265263);k=Math.imul(k^(k>>>13),1274126177);return ((k^(k>>>16))>>>0)/4294967296}
function sample(k,u,v,x,y){
 let n=grain(x,y),b=grain(x>>3,y>>3),st=grain(x>>1,y>>1);
 if(k==='sheet'){const ribs=Math.sin(TAU*u*19),seam=fract(v*2)>.978||fract(u+.011)<.008,weather=min(1,max(0,.12+.54*(.5+.5*Math.sin(TAU*u*4))**9*.5*(1+Math.cos(TAU*v))+b*.08));let val=212+ribs*12-32*weather-(seam?34:0)+(n-.5)*17;return[val+4,val,val-4,.45*ribs+(seam?-.22:0)+n*.018,.69+.16*weather]}
 if(k==='azulejo'){const a=fract(u*4),d=fract(v*4),p=a-.5,q=d-.5,r=Math.hypot(p,q),ang=Math.atan2(q,p),petal=Math.abs(r-(.225+.103*Math.cos(ang*4))),leaf=Math.abs(r-(.111+.048*Math.cos(ang*4+Math.PI))),line=petal<.026||leaf<.017||Math.abs(r-.396)<.012||r<.044||((min(a,d,1-a,1-d)<.06)&&(Math.abs(p*q)>.15)),soft=petal<.080||leaf<.033,mortar=min(a,d,1-a,1-d)<.025;let c=mortar?[154,148,126]:line?[52,97,149]:soft?[144,179,196]:[236,228,199];return[c[0]+5*(n-.5),c[1]+5*(n-.5),c[2]+5*(n-.5),mortar?-.24:.09+.023*st,mortar?.88:.37+.08*b]}
 // Lisbon's small pale limestone and dark basalt tesserae describe broad, broken waves.
 // Taxco's laid rounded cobbles have different scale, relief and packing.
 const port=k==='wave',rows=port?18:13,cols=port?20:14,row=Math.floor(v*rows),a=u*cols+(row%2)*.49+.07*Math.sin(TAU*v),col=Math.floor(a),X=fract(a)-.5,Y=fract(v*rows)-.5,seed=grain(col%cols,row%rows),edge=port?max(Math.abs(X)*1.94,Math.abs(Y)*1.95):Math.pow(Math.abs(X)*1.98,2.45)+Math.pow(Math.abs(Y)*2.05,2.45);
 const joint=port?edge>.85+(seed-.5)*.08:edge>.84,band=Math.sin(TAU*(v+.125*Math.sin(TAU*u))),blk=port&&band>.18&&band<.67;
 let c=joint?[99,93,81]:port?(blk?[71,77,75]:[209,200,170]):seed<.2?[129,117,104]:seed<.55?[151,142,130]:[169,151,130];
 const j=(n-.5)*20+(seed-.5)*27+(b-.5)*11+(joint?0:8*(1-edge));return[c[0]+j,c[1]+j,c[2]+j,joint?-.22:.29*(1-Math.min(1,edge))+.08*st,.84+seed*.10]
}
function pattern(k,software){const N=256,[c,g]=ct(N),I=g.createImageData(N,N),h=new Float32Array(N*N);let a=I.data;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let i=y*N+x,d=sample(k,(x+.5)/N,(y+.5)/N,x,y);a[4*i]=d[0];a[4*i+1]=d[1];a[4*i+2]=d[2];a[4*i+3]=255;h[i]=d[3]}
 g.putImageData(I,0,0);const rep=k==='azulejo'?1.33:k==='sheet'?.66:k==='wave'?.43:.72,m=new T.MeshStandardMaterial({map:canvasMap(c,rep),vertexColors:true,side:T.DoubleSide,roughness:k==='azulejo'?.4:k==='sheet'?.72:.94,metalness:k==='sheet'?.23:0});
 if(!software){let[normal,ng]=ct(N),ni=ng.createImageData(N,N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){let i=y*N+x,dx=(h[y*N+(x+N-1)%N]-h[y*N+(x+1)%N])*1.9,dy=(h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x])*1.9,inv=1/Math.hypot(dx,dy,1);ni.data.set([(dx*inv+1)*127.5,(dy*inv+1)*127.5,(inv+1)*127.5,255],i*4)}ng.putImageData(ni,0,0);m.normalMap=canvasMap(normal,rep,false);m.normalScale.set(.64,.64)}
 return m}
function mural(){const[c,g]=ct(512,256),r=rand(84011);g.fillStyle='#245c65';g.fillRect(0,0,512,256);for(let i=0;i<5;i++){g.fillStyle=['#438d94','#57a4a0','#fcab60','#d75247','#873f65'][i];g.beginPath();g.moveTo(-16,256);for(let x=-16;x<=532;x+=4){const y=79+i*29+Math.sin(x*.014+i*1.1)*(36-i*2)+Math.sin(x*.031)*11;g.lineTo(x,y)}g.lineTo(532,270);g.fill()}
 g.fillStyle='#f8cf72';g.beginPath();g.arc(393,52,28,0,TAU);g.fill();g.strokeStyle='#f4ecd2';g.lineWidth=3;for(let b=0;b<5;b++){let x=64+b*49,y=43+b%2*15;g.beginPath();g.moveTo(x-15,y+4);g.quadraticCurveTo(x-4,y-5,x,y+3);g.quadraticCurveTo(x+3,y-5,x+16,y-6);g.stroke()}for(let i=0;i<8000;i++){g.fillStyle=r()<.55?'rgba(240,215,176,.12)':'rgba(42,40,40,.1)';g.fillRect(r()*512,r()*256,r()*3+.3,r()*1.8+.3)}
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,map:canvasMap(c),side:T.DoubleSide});m.map.wrapT=m.map.wrapS=T.ClampToEdgeWrapping;return m}
const added=new WeakSet;
export function ensureTourArt(mats,software=false){if(added.has(mats))return;const missing=typeof document==='undefined';for(const [name,k,backup] of [['tourSheet','sheet','metal'],['tourAzulejo','azulejo','plaster'],['tourCalcada','wave','cobble'],['tourEmpedrado','pebble','cobble']])mats[name]=missing?mats[backup]||mats.plain:pattern(k,software);mats.tourMural=missing?mats.paint||mats.plain:mural();added.add(mats)}
