import * as T from '../vendor/three.module.min.js';
import {rand} from './mesh.js';
import {patina} from './daylight.js';
function canvas(w,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]}
function tex(c,rep=true){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=rep?T.RepeatWrapping:T.ClampToEdgeWrapping;t.anisotropy=4;return t}
function temporary(k){let [c,g]=canvas(128);let r=rand(k.length*711+k.charCodeAt(0));const h={plaster:'#d2c9b5',plaster_spalled:'#c7bca8',painted_shutter:'#647e6e',creuza_lane:'#bd8a75',stair_nose:'#a5a39d',rubble_wall:'#8b8982',plywood:'#b99f79',terraceStone:'#939085',flagstone:'#999589',wood:'#c6a77e',stone:'#9a9a8f',stair:'#a5a39d',asphalt:'#777a79',brick:'#be9d83',creuza:'#bd8a75',cobble:'#99988d',roof:'#b97452',dirt:'#8b805f',metal:'#b0b1ad',paint:'#dddcd5',glove:'#d3d3d0',rubber:'#a9a69f'}[k]||'#b3b3ab';g.fillStyle=h;g.fillRect(0,0,128,128);
 let d=g.getImageData(0,0,128,128);for(let i=0;i<d.data.length;i+=4){let n=(r()-.5)*(k==='plaster'?15:34);for(let j=0;j<3;j++)d.data[i+j]+=n}g.putImageData(d,0,0);
 if(['brick','creuza','stone','roof','cobble','wood'].includes(k)){const rh={brick:12,creuza:8,stone:24,roof:18,cobble:14,wood:21}[k],rw={brick:34,creuza:36,stone:44,roof:12,cobble:18,wood:128}[k];for(let y=0,n=0;y<128;y+=rh,n++){g.fillStyle='rgba(43,38,31,.29)';g.fillRect(0,y,128,1.5);g.fillStyle='rgba(252,242,218,.25)';g.fillRect(0,y+2,128,1);for(let x=-rw+(n%2)*rw/2;x<128;x+=rw){g.fillStyle='rgba(41,39,34,.3)';g.fillRect(x,y,1,rh);g.fillStyle='rgba(63,54,44,'+r()*.12+')';g.fillRect(x+1,y+2,rw-1,rh-2)}}}
 if(k==='wood'){for(let i=0;i<800;i++){g.fillStyle='rgba(60,40,20,'+(r()*.17)+')';g.fillRect(r()*128,r()*128,3+r()*20,.6)}}return tex(c)}
function foliage(){let [c,g]=canvas(512,512);let r=rand(843);const br=(x,y,len,ang,w,depth)=>{let x2=x+Math.sin(ang)*len,y2=y-Math.cos(ang)*len;g.strokeStyle=depth>2?'#6b654a':'#5b5745';g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(x2-x)*.62+len*.11,y+(y2-y)*.39,x2,y2);g.stroke();if(depth>0){br(x2,y2,len*(.66+r()*.15),ang-(.26+r()*.46),w*.65,depth-1);br(x2,y2,len*(.67+r()*.18),ang+.23+r()*.5,w*.58,depth-1);if(depth<4&&r()<.73)br(x2,y2,len*.7,ang+(r()-.5)*.53,w*.55,depth-1)}else{const t=r();for(let i=0;i<90;i++){let angle=r()*6.283,rad=Math.sqrt(r()),xx=x2+Math.cos(angle)*rad*24,yy=y2+Math.sin(angle)*rad*19;let light=.28+(.5-.0014*yy)*.55+.18*t+r()*.41;let color='rgb('+Math.round(40+light*76)+','+Math.round(55+light*79)+','+Math.round(31+light*39)+')';g.fillStyle=color;g.beginPath();g.ellipse(xx,yy,2.1+r()*4,1.1+r()*2,r()*2.8,0,6.29);g.fill()}}};
 br(257,507,112,-.015,20,6);br(253,395,66,-.7,9,5);br(260,366,68,.71,9,5);return tex(c,false)}
function atlasCrowd(){let [c,g]=canvas(512,256);let r=rand(4528);for(let i=0;i<8;i++){let x=(i%4)*128+64,y=Math.floor(i/4)*128,shift=(r()-.5)*6; const shirt=['#c54f35','#31475f','#e2ab36','#748453','#d8d1ba','#526469','#b86c52','#3c4451'][i],skin=['#d9ad89','#aa7859','#c79473','#d3a384'][i%4];g.save();g.translate(x,y);const line=(a,b,w,color)=>{g.lineWidth=w;g.lineCap='round';g.strokeStyle=color;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke()};line([-6,70],[-9,119],7,'#344046');line([6,70],[12+shift,118],8,'#505658');line([-9,121],[-14,122],5,'#41413d');line([13+shift,120],[16+shift,121],5,'#3b3d3b');g.fillStyle=shirt;g.beginPath();g.moveTo(-9,42);g.bezierCurveTo(-17,43,-15,48,-10,74);g.lineTo(12,74);g.bezierCurveTo(10,59,19,43,6,42);g.fill();g.fillStyle='rgba(0,0,0,.18)';g.fillRect(6,47,4,24);g.fillStyle=skin;g.fillRect(-3,37,7,8);g.beginPath();g.ellipse(0,32,7,9,-.1,0,7);g.fill();g.fillStyle='#4e3b31';g.beginPath();g.ellipse(-.3,28,7.4,4.9,-.16,3.1,6.4);g.fill();line([-11,48],[-16,61],6,shirt);line([-16,62],[-9,69],4.5,skin);if(i%3){line([11,48],[18,55],6,shirt);line([18,55],[14,39],4.5,skin);g.fillStyle='#222b2e';g.fillRect(11,32,6,9)}else{line([11,48],[14,62],6,shirt);line([14,62],[15,74],4.5,skin)}g.restore()}return tex(c,false)}
function labels(){let [c,g]=canvas(1024,512);const names=['CARUGGI  /  DH','GENOVA','FRENA','FINISH','SECTOR','START','LIGURIA','RACE LINE'];for(let i=0;i<8;i++){let x=(i%2)*512,y=(i>>1)*128;g.fillStyle=i===3||i===5?'#ee723b':i===2?'#f5bb48':'#21332f';g.fillRect(x,y,512,128);g.fillStyle='#f8f4e6';g.font='bold 62px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(names[i],x+256,y+66,490);g.fillRect(x+14,y+13,58,3);g.fillRect(x+440,y+110,58,3)}return tex(c,false)}
function windows(){let [c,g]=canvas(512,512);let r=rand(234);for(let i=0;i<4;i++){let x=i%2*256,y=(i>>1)*256;const green=['#384e41','#3b5548','#465e51','#685b47'][i];g.fillStyle='#665f4e';g.fillRect(x,y,256,256);g.fillStyle='#bcb39b';g.fillRect(x+3,y+4,250,249);g.fillStyle='#282e2d';g.fillRect(x+48,y+12,160,235);let glass=g.createLinearGradient(x+65,y+15,x+177,y+235);glass.addColorStop(0,'#879598');glass.addColorStop(.32,'#687775');glass.addColorStop(.54,'#4d5350');glass.addColorStop(1,'#252d2d');g.fillStyle=glass;g.fillRect(x+72,y+23,112,211);g.fillStyle='rgba(219,213,187,.48)';g.beginPath();g.moveTo(x+76,y+28);g.lineTo(x+110,y+28);g.lineTo(x+94,y+133);g.lineTo(x+75,y+203);g.fill();g.fillStyle='#cac4b0';g.fillRect(x+126,y+17,4,220);g.fillRect(x+72,y+119,114,4);for(const sx of [x+5,x+192]){g.fillStyle=green;g.fillRect(sx,y+7,59,240);for(let j=0;j<23;j++){g.fillStyle='rgba(14,23,17,.43)';g.fillRect(sx+5,y+17+j*9,49,4);g.fillStyle='rgba(205,220,195,.21)';g.fillRect(sx+5,y+16+j*9,49,2)}g.fillStyle='#303a33';g.fillRect(sx+4,y+12,2,227)}for(let j=0;j<480;j++){g.fillStyle='rgba(245,237,218,.09)';g.fillRect(x+r()*255,y+r()*255,1,1)}}return tex(c,false)}
// A real, non-white low-cost aperture while full glass assets decode or when offline.
function insetPreview(){let [c,g]=canvas(256);for(let i=0;i<4;i++){let x=i%2*128,y=(i>>1)*128;let g1=g.createLinearGradient(x,y,x+38,y+128);g1.addColorStop(0,['#737e79','#6b716c','#586868','#777067'][i]);g1.addColorStop(1,'#343c38');g.fillStyle=g1;g.fillRect(x,y,128,128);g.fillStyle='rgba(210,200,170,.36)';if(i===1){for(let j=0;j<17;j++)g.fillRect(x,y+j*5,128,2.1)}else{g.beginPath();g.moveTo(x+(i===2?13:0),y);g.lineTo(x+44+i*5,y);g.lineTo(x+(i===3?34:20),y+128);g.lineTo(x,y+128);g.fill()}}return tex(c,false)}
export const atlasUV=(i,cols,rows,pad=.002)=>{let l=i%cols/cols+pad,r=(i%cols+1)/cols-pad,t=1-((i/cols)|0)/rows-pad,b=1-(((i/cols)|0)+1)/rows+pad;return[l,b,r,b,r,t,l,t]};
export async function makeMaterials(renderer){const m={};for(const k of ['plaster','stone','brick','creuza','cobble','stair','wood','asphalt','metal','rubber','glove','paint','roof','dirt','flagstone','plaster_spalled','plywood','terraceStone','creuza_lane','stair_nose','rubble_wall','painted_shutter']){let t=temporary(k);t.repeat.set(.5,.5);m[k]=new T.MeshStandardMaterial({map:t,vertexColors:true,side:T.DoubleSide,roughness:k==='metal'?.51:.94,metalness:k==='metal'?.48:0})}
 m.farFacade=new T.MeshLambertMaterial({map:m.plaster.map,vertexColors:true,side:T.DoubleSide});
 m.wear=new T.MeshLambertMaterial({map:null,alphaTest:.16,vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,transparent:false});m.wear.visible=false;m.wear.transparent=true;m.wear.depthWrite=false;m.wear.opacity=.51;
 for(const [key,str] of [['plaster',.26],['plaster_spalled',.23],['stone',.16],['creuza',.10],['flagstone',.09],['brick',.12]])if(m[key])patina(m[key],str);
 let [doorCanvas,dg]=canvas(512);for(let n=0;n<4;n++){let x=n%2*256,y=(n>>1)*256;dg.fillStyle=['#384a42','#5e5140','#56605a','#63554a'][n];dg.fillRect(x,y,256,256);for(let j=0;j<3;j++)for(let i=0;i<2;i++){dg.fillStyle='rgba(19,26,24,.4)';dg.fillRect(x+i*110+18,y+18+j*75,103,68);dg.fillStyle='rgba(207,190,157,.17)';dg.fillRect(x+i*110+24,y+24+j*75,91,56)}}m.door=new T.MeshLambertMaterial({map:tex(doorCanvas,false),vertexColors:true,side:T.DoubleSide});
 m.plain=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.83});m.glass=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.26,metalness:.45});m.mark=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:true});
 for(const [k,t,cut] of [['foliage',foliage(),.35],['crowd',atlasCrowd(),.46],['window',windows(),.1],['label',labels(),0]]) {m[k]=new T.MeshLambertMaterial({map:t,vertexColors:true,side:T.DoubleSide,alphaTest:cut,transparent:false})}
 m.window_inset=new T.MeshStandardMaterial({map:insetPreview(),color:0xffffff,vertexColors:true,roughness:1,metalness:.035,side:T.DoubleSide}); let [nc,ng]=canvas(64);ng.strokeStyle='rgba(250,244,221,.97)';ng.lineWidth=3.4;ng.strokeRect(0,0,64,64);const nt=tex(nc);nt.repeat.set(10,10);m.net=new T.MeshLambertMaterial({map:nt,alphaTest:.30,vertexColors:true,side:T.DoubleSide});m.far=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});m.skyOnly=new T.MeshBasicMaterial();return m}
// One material bank per renderer. Coalesce repeated settings changes and superseded requests,
// retaining only the bound profile. The browser handles compressed/disk-cache reuse.
const artBanks=new WeakMap();
export function upgradeMaterials(m,renderer,onProgress){
 const profile=renderer.artTextureProfile||((globalThis.matchMedia?.('(pointer:coarse)').matches)?'compact':'full');
 let c=artBanks.get(m);if(!c){c={desired:null,running:false,promise:null,manifest:null};artBanks.set(m,c)}
 if(onProgress)c.progress=onProgress;
 if(c.desired===profile&&c.promise)return c.promise;c.desired=profile;
 if(c.running)return c.promise;c.running=true;
 c.promise=(async()=>{try{let done,manifest;do{done=c.desired;manifest=await bindProfile(m,renderer,c,done)}while(c.desired!==done);return manifest}finally{c.running=false}})();return c.promise
}
async function bindProfile(m,renderer,bank,profile){
 const base='./assets/materials/',status={profile,loaded:0,total:0,requested:0,reused:0,errors:[]};
 Object.defineProperty(m,'assetStatus',{value:status,enumerable:false,configurable:true});
 let manifest;try{if(!bank.manifest){const res=await fetch(base+'manifest.json');if(!res.ok)throw Error('manifest unavailable');bank.manifest=await res.json()}manifest=bank.manifest}catch{status.errors.push(base+'manifest.json');console.warn('Caruggi: using preview surfaces; art manifest unavailable.',base+'manifest.json');return}
 const loader=new T.TextureLoader(),aa=Math.max(1,Math.min(6,renderer.capabilities.getMaxAnisotropy()||1)),jobs=[],previousTextures=new Set();let settled=0;
 function apply(material,prop,path,repeat=[1,1],srgb=false,atlas=false,strength=.62){
  if(!path||(renderer.isSoftware&&prop!=='map'))return;
  const compact=profile==='compact'&&manifest.compactTextures?.files?.[path.split('/').pop()];
  const url=compact?base+compact:/^(?:\.\/|\/)?assets\//.test(path)?path:base+path;status.total++;
  jobs.push({prop,load:async()=>{
   try{
    if(material[prop]?.userData?.caruggiArtURL===url){status.loaded++;status.reused++;return}
    status.requested++;const t=await loader.loadAsync(url);if(bank.desired!==profile){t.dispose();return}
    t.userData.caruggiArtURL=url;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;
    t.wrapS=t.wrapT=atlas?T.ClampToEdgeWrapping:T.RepeatWrapping;
    t.repeat.set(1/(repeat[0]||1),1/(repeat[1]||repeat[0]||1));t.anisotropy=aa;
    const prev=material[prop];material[prop]=t;if(prev&&(prev.isCanvasTexture||prev.userData?.caruggiArtURL))previousTextures.add(prev);
    if(prop==='normalMap')material.normalScale.set(strength,strength);material.needsUpdate=true;status.loaded++;
   }catch{status.errors.push(url)}finally{settled++;if(bank.desired===profile)bank.progress?.(settled,status.total)}
  }});
 }
 function pbr(material,d){const met=Array.isArray(d.repeatMeters)?d.repeatMeters:[d.repeatMeters||2,d.repeatMeters||2];
  apply(material,'map',d.albedo,met,true);apply(material,'normalMap',d.normal,met,false,false,d.normalStrength??.62);
  apply(material,'roughnessMap',d.roughness,met)}
 for(const [k,d] of Object.entries(manifest.materials||{}))if(m[k])pbr(m[k],d);
 apply(m.net,'map','start-net.webp',[.13,.13],true);
 for(const [name,repeatMeters] of [['plywood',[2.44,1.22]],['terraceStone',[2,1.8]]])pbr(m[name],{albedo:name+'.jpg',normal:name+'-n.jpg',roughness:name+'-r.jpg',repeatMeters});
 function sheet(material,d){if(!d)return;apply(material,'map',typeof d==='string'?d:d.albedo||d.path,[1,1],true,true);
  if(d.roughness)apply(material,'roughnessMap',d.roughness,[1,1],false,true)}
 sheet(m.window,manifest.facadeAtlas||manifest.windowAtlas||manifest.extras?.windows);
 sheet(m.window_inset,manifest.windowInsetAtlas);sheet(m.door,manifest.doorAtlas);sheet(m.crowd,manifest.crowdAtlas);sheet(m.wear,manifest.wearAtlas);sheet(m.foliage,'./assets/plants/ligurian-canopy.webp');
 apply(m.farFacade,'map','city-front-varied.webp',[14,13],true);
 // Request color first so recognizable surfaces appear quickly on real phones. A bounded decoder queue
 // avoids 75 full-size decoded images arriving at the mobile GPU simultaneously.
 jobs.sort((a,b)=>Number(b.prop==='map')-Number(a.prop==='map'));let next=0;
 async function consume(){while(next<jobs.length&&bank.desired===profile){const job=jobs[next++];await job.load()}}
 await Promise.all(Array.from({length:profile==='compact'?6:9},()=>consume()));m.wear.visible=!!m.wear.map;
 // Never free a shared preview/old slot that survived an optional decode failure.
 const used=new Set();for(const mat of Object.values(m))for(const prop of ['map','normalMap','roughnessMap'])if(mat?.[prop])used.add(mat[prop]);
 for(const old of previousTextures)if(!used.has(old))old.dispose();if(bank.desired===profile&&status.errors.length)console.warn('Caruggi: using fallback for missing texture(s):',status.errors);return manifest
}
