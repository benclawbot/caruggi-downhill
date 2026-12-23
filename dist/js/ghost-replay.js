// Original low-overhead third-person enduro model. Same actor for a clean-PB
// ghost and the actual recorded run. Purely visual: never registered in physics.
import * as T from '../vendor/three.module.min.js';
import {Batch} from './mesh.js';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),TAU=Math.PI*2;
const C={tyre:0x242426,rim:0x535b62,spoke:0x9aabb2,cap:0xcebd9b,frame:0xe76432,dark:0x202e39,silver:0xbac8c9,shock:0xe6a742,blue:0x276c8b,light:0x87b5c3,cloth:0x273e51,coral:0xff763c,trim:0xffcc78,sole:0x272a31,helmet:0xece6d4,goggle:0x293f50};
function tube(b,a,c,r,r2,color,n=8){b.cyl('skin',a,c,r,r2,color,n)}
function box(b,c,w,h,d,color){b.box('skin',c,[w/2,0,0],[0,h/2,0],[0,0,d/2],color)}
// Rings around Y, with packed fine vertex color (one draw for all fabric).
function hull(b,rings,color,n=14){const v=(q,i)=>[q[0]+q[3]*Math.cos(i*TAU/n),q[1],q[2]+q[4]*Math.sin(i*TAU/n)];for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++)b.quad('skin',v(rings[j-1],i+1),v(rings[j-1],i),v(rings[j],i),v(rings[j],i+1),Array.isArray(color)?(color[j-1]||color[0]):color);for(const k of [0,rings.length-1])for(let i=0;i<n;i++){const rr=rings[k],a=v(rr,i),c=v(rr,i+1);b.tri('skin',rr.slice(0,3),k?c:a,k?a:c,Array.isArray(color)?color[0]:color)}}
// The builder duplicates vertices at UV/colour edges. Blend only neighbouring
// normals within a shallow angle; hard silhouette creases and box tops survive.
function supple(mesh){
 const geo=mesh.geometry,p=geo.attributes.position,n=geo.attributes.normal,src=new Float32Array(n.array),buckets=new Map();
 for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e5)).join('/');let ids=buckets.get(k);if(!ids)buckets.set(k,ids=[]);ids.push(i)}
 for(const ids of buckets.values()){if(ids.length<2)continue;for(const i of ids){const j=i*3,ax=src[j],ay=src[j+1],az=src[j+2];let x=0,y=0,z=0;for(const v of ids){const k=v*3,dp=ax*src[k]+ay*src[k+1]+az*src[k+2];if(dp>.67){x+=src[k];y+=src[k+1];z+=src[k+2]}}const L=Math.hypot(x,y,z)||1;n.setXYZ(i,x/L,y/L,z/L)}}
 return mesh;
}
function wheelRing(b,r,tyre,width,col,n=28,m=6){const p=(i,j)=>{const a=i*TAU/n,c=j*TAU/m,rad=r+Math.cos(c)*tyre;return [Math.sin(c)*width,Math.cos(a)*rad,Math.sin(a)*rad]};for(let i=0;i<n;i++)for(let j=0;j<m;j++)b.quad('skin',p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),col)}
function wheelMesh(mat){const b=new Batch();wheelRing(b,.327,.032,.036,C.tyre);wheelRing(b,.294,.012,.018,C.rim,28,5);
 tube(b,[-.055,0,0],[.055,0,0],.042,.042,C.dark,10);
 for(let i=0;i<12;i++){const a=i*TAU/12;const x=(i%2?1:-1)*.033;tube(b,[x,.029*Math.cos(a-.4),.029*Math.sin(a-.4)],[0,.288*Math.cos(a),.288*Math.sin(a)],.0037,.003,C.spoke,4)}
 // Brake rotor annulus, not a solid wheel cover.
 for(let i=0;i<16;i++){const p=(a,r)=>[-.041,r*Math.cos(a*TAU/16),r*Math.sin(a*TAU/16)];b.quad('skin',p(i,.105),p(i+1,.105),p(i+1,.086),p(i,.086),C.silver)}
 return supple(b.mesh({skin:mat}).children[0])}
function frameMesh(mat){const b=new Batch(),bb=[0,.324,.03],seat=[0,.723,.155],head=[0,.74,-.435],front=[0,.355,-.64],rear=[0,.355,.60];
 tube(b,bb,head,.045,.059,C.frame);tube(b,seat,head,.037,.035,C.frame);tube(b,bb,seat,.041,.032,C.frame);
 for(const x of [-.066,.066]){tube(b,[x,.355,rear[2]],[x*.48,.339,.014],.020,.029,C.dark);tube(b,[x,.355,.6],[x*.53,.658,.15],.012,.020,C.frame);
 tube(b,[x,.355,front[2]],[x,.589,-.55],.026,.032,C.dark);tube(b,[x,.589,-.55],[x,.755,-.485],.019,.019,C.shock)}
 // Cast crown joins the stanchions to the head tube. Add hydraulic caliper, rear mech and hose.
 tube(b,[-.073,.747,-.484],[.073,.747,-.484],.032,.032,C.dark,9);tube(b,[0,.745,-.480],[0,.772,-.440],.031,.026,C.dark,8);
 tube(b,[-.068,.556,-.577],[.068,.556,-.577],.016,.016,C.dark,7);box(b,[-.065,.433,-.604],.024,.053,.045,C.dark);
 tube(b,[-.27,.932,-.548],[-.169,.829,-.583],.005,.005,C.sole,5);tube(b,[-.169,.829,-.583],[-.041,.73,-.475],.005,.005,C.sole,5);tube(b,[-.041,.73,-.475],[-.065,.433,-.604],.004,.004,C.sole,5);
 tube(b,[.070,.352,.601],[.08,.259,.644],.021,.014,C.dark,7);tube(b,[.079,.259,.644],[.079,.242,.565],.011,.011,C.silver,6);
 // Method plate and stripes: original unbranded event number on the bar.
 const tag=(x,y)=>[x,y,-.555-(y-.78)*.12];b.quad('skin',tag(-.078,.816),tag(.078,.816),tag(.072,.906),tag(-.072,.906),0xf2e4b9);for(const [x,y,w,h] of [[-.040,.86,.013,.058],[.009,.881,.040,.010],[.027,.855,.012,.053]]){b.quad('skin',...[[x-w*.5,y-h*.5],[x+w*.5,y-h*.5],[x+w*.5,y+h*.5],[x-w*.5,y+h*.5]].map(([x,y])=>{const a=tag(x,y);a[2]-=.0018;return a}),C.dark)}
 tube(b,[0,.697,.084],[0,.455,-.064],.027,.035,C.silver);tube(b,[0,.637,.048],[0,.503,-.038],.036,.037,C.shock);tube(b,[0,.709,.154],[0,.796,.186],.018,.018,C.dark);
 hull(b,[[0,.787,.209,.064,.099],[0,.8,.19,.075,.117],[0,.809,.17,.063,.107]],C.sole,10);
 tube(b,[0,.71,-.446],[0,.889,-.501],.028,.024,C.dark);tube(b,[0,.884,-.497],[0,.913,-.554],.021,.021,C.dark);
 for(const sd of [-1,1]){tube(b,[0,.913,-.554],[sd*.27,.944,-.546],.013,.014,C.silver);tube(b,[sd*.253,.94,-.545],[sd*.347,.95,-.534],.019,.018,C.sole);tube(b,[sd*.25,.94,-.548],[sd*.313,.921,-.57],.005,.006,C.silver);
 const z=sd>0?.189:-.129;tube(b,[sd*.081,.33,.03],[sd*.104,.33,z],.011,.013,C.dark);box(b,[sd*.143,.323,z],.100,.018,.09,C.dark)}
 tube(b,[-.08,.327,.022],[.095,.327,.022],.068,.063,C.dark,12);
 tube(b,[.074,.373,.04],[.076,.373,.59],.004,.004,C.silver,4);tube(b,[.074,.269,.021],[.076,.335,.601],.004,.004,C.silver,4);
 return supple(b.mesh({skin:mat}).children[0])}
function jerseyMesh(mat){const b=new Batch();
 // Low ready position: hips back, flexed knees, elbows out, hands on grips.
 hull(b,[[0,.787,.163,.090,.098],[0,.843,.165,.145,.126],[0,.905,.134,.148,.129],[0,.984,.052,.139,.133]],C.cloth,12);
 hull(b,[[0,.943,.079,.136,.127],[0,1.010,.018,.146,.142],[0,1.148,-.104,.161,.149],[0,1.224,-.193,.194,.12],[0,1.263,-.216,.165,.104],[0,1.282,-.230,.101,.078]],[C.blue,C.blue,C.coral,C.blue,C.light],14);
 // Tail/shoulder reinforcement, jersey hem and a small lumbar protector follow the actual torso's back contour.
 hull(b,[[0,.961,.072,.140,.129],[0,.977,.058,.139,.135]],[C.dark],12);
 hull(b,[[0,.867,.176,.141,.119],[0,.884,.168,.143,.117]],C.dark,12);
 for(const side of [-1,1]){tube(b,[side*.103,1.258,-.184],[side*.165,1.201,-.104],.021,.028,C.light,8);tube(b,[side*.089,1.004,.125],[side*.103,.969,.143],.009,.009,C.sole,6)}
 // Four raised race stripes on back and shoulder panels.
 for(const x of [-.068,-.030,.030,.068])tube(b,[x,1.027,.139],[x,1.122,.057],.007,.005,C.trim,5);
 for(const s of [-1,1]){
  const shoulder=[s*.155,1.225,-.19],elbow=[s*.303,1.079,-.322],wrist=[s*.316,.968,-.504],palm=[s*.315,.948,-.539];
  tube(b,shoulder,elbow,.078,.056,C.blue,9);tube(b,[s*.278,1.10,-.301],elbow,.057,.054,C.coral,8);
  tube(b,elbow,wrist,.049,.034,C.cloth,8);tube(b,[s*.307,1.03,-.403],[s*.314,.993,-.456],.045,.040,C.light,8);tube(b,wrist,palm,.034,.032,C.sole,8);
  hull(b,[[s*.312,.931,-.538,.035,.042],[s*.316,.948,-.54,.037,.043],[s*.315,.97,-.531,.031,.032]],C.dark,8);
  const z=s>0?.174:-.137,hip=[s*.102,.864,.174],knee=[s*.137,.630,z-.094],foot=[s*.139,.389,z+.01];
  tube(b,hip,knee,.100,.068,C.cloth,9);tube(b,[s*.132,.685,z-.063],knee,.071,.071,C.dark,9);tube(b,knee,foot,.059,.035,C.cloth,9);
  hull(b,[[s*.137,.581,z-.085,.050,.046],[s*.137,.623,z-.098,.072,.061],[s*.134,.656,z-.087,.066,.064],[s*.13,.676,z-.070,.054,.047]],[C.sole,C.dark,C.cloth],10);
  tube(b,[s*.136,.612,z-.149],[s*.13,.648,z-.148],.012,.012,C.spoke,5);
  hull(b,[[s*.144,.34,z-.028,.051,.099],[s*.145,.363,z-.035,.054,.109],[s*.143,.392,z-.015,.052,.078],[s*.140,.413,z+.012,.036,.046]],[C.sole,C.dark,C.dark],8);
 }
 // Full-face shell, goggles, visor and projecting chin guard (nose points −Z).
 tube(b,[0,1.235,-.196],[0,1.339,-.282],.071,.061,C.dark,10);
 hull(b,[[0,1.292,-.272,.102,.086],[0,1.343,-.295,.128,.124],[0,1.432,-.303,.139,.143],[0,1.495,-.297,.119,.123],[0,1.532,-.294,.072,.087],[0,1.543,-.289,.035,.040]],[C.dark,C.helmet,C.helmet,C.coral,C.helmet],16);
 // A fabric goggle strap sits around the outside of the shell, with a buckle
 // on each cheek. Dark rubber and a cooler lens read separately at distance.
 hull(b,[[0,1.362,-.291,.132,.128],[0,1.381,-.294,.136,.137],[0,1.386,-.295,.137,.140]],[C.dark,C.coral],16);
 for(const side of [-1,1]){
  box(b,[side*.132,1.375,-.288],.006,.020,.042,C.sole);
  tube(b,[side*.101,1.472,-.290],[side*.117,1.444,-.262],.010,.012,C.dark,6);
  tube(b,[side*.060,1.522,-.308],[side*.092,1.499,-.340],.008,.012,C.dark,6);
  tube(b,[side*.118,1.397,-.370],[side*.113,1.381,-.407],.012,.014,C.coral,7);
  tube(b,[side*.100,1.334,-.372],[side*.083,1.319,-.395],.017,.012,0xb78a66,6);
 }
 hull(b,[[0,1.333,-.380,.089,.046],[0,1.353,-.383,.119,.076],[0,1.39,-.378,.122,.063]],[C.dark,C.goggle],12);
 tube(b,[-.083,1.383,-.420],[.077,1.374,-.433],.0037,.003,0x77aab8,5);
 const v1=[-.121,1.442,-.369],v2=[.121,1.442,-.369],v3=[.101,1.424,-.499],v4=[-.101,1.424,-.499];b.quad('skin',v1,v2,v3,v4,C.sole);b.quad('skin',v4,v3,[.103,1.435,-.497],[-.103,1.435,-.497],C.coral);
 for(const s of [-1,1]){tube(b,[s*.113,1.372,-.306],[s*.067,1.267,-.430],.02,.021,C.helmet,7);tube(b,[s*.067,1.267,-.430],[s*.036,1.278,-.455],.022,.020,C.dark,6)}tube(b,[-.051,1.269,-.437],[.051,1.269,-.437],.023,.023,C.helmet,8);
 return supple(b.mesh({skin:mat}).children[0])}
function makeActor(meshMat){const root=new T.Group(),body=jerseyMesh(meshMat),frame=frameMesh(meshMat),front=wheelMesh(meshMat),rear=new T.Mesh(front.geometry,meshMat);
 front.position.set(0,.355,-.64);rear.position.set(0,.355,.6);root.add(frame,front,rear,body);root.name='race-rider';root.visible=false;root.traverse(o=>{if(o.isMesh){o.frustumCulled=true;o.castShadow=false;o.receiveShadow=false;o.name='replay-rider'}});return {root,frame,front,rear,body}}
const yawOf=(x,z)=>Math.atan2(x,-z);
function boundedPoint(qAt,point,s,l,h){const width=qAt(s).width||3;return point(s,clamp(l,-Math.max(.15,width*.5-.28),Math.max(.15,width*.5-.28)),h)}
export function cinemaPose(base,st,scene,qAt,point){
 const s=st.s,lat=st.lateral||0,speed=st.speed||0,q=qAt(s),c=point(s,lat,0),subjectY=Number.isFinite(st.y)?st.y:c[1],clear=Math.max(0,subjectY-c[1]);
 const target=[c[0],subjectY+.94,c[2]];let eye,angle=scene.angle||'chase',fov=57;const tunnel=q.feature?.type==='tunnel'||q.zone==='incarnazione'&&s>1897&&s<1928;
 if(angle==='trackside'){
  let anchor=Number.isFinite(scene.anchorS)?scene.anchorS+2.9:Math.floor((s+3.5)/11)*11+3.6;
  anchor=s+clamp(anchor-s,-12,12);const q2=qAt(anchor),sd=Math.sin(Math.floor(anchor/50)*.721)>0?1:-1;
  const lateral=sd*Math.max(.5,(q2.width||4)*.5-.31),h=tunnel?1.56:1.68+clamp(scene.anchorHeight||0,0,4)*.63;
  eye=boundedPoint(qAt,point,anchor,lateral,h);
 }else{
  const front=angle==='front',dir=front?1:-1,room=Math.max(0,(q.width||3)-1.8);
  let away=clamp(3.40+speed*.095,3.4,5.8);
  // Keep the camera in the riding corridor, not through a corner's outside wall.
  if(Math.abs(q.curvature||0)>.045)away=Math.min(away,3.9);if(room<.9)away=Math.min(away,3.65);
  const at=s+dir*away,side=(front?-.32:.40)*Math.min(1,room/2);
  eye=boundedPoint(qAt,point,at,lat*.62+side,front?1.37:1.68);
  eye[1]+=clear*(front?.42:.65);
  // Line-of-sight protection on steep lips: lift the camera just enough for a
  // road ridge, not beyond the roof in the covered lane.
  for(let j=1;j<6;j++){const f=j/6,p=boundedPoint(qAt,point,at+(s-at)*f,(lat*.62+side)*(1-f)+lat*f,0),cross=eye[1]*(1-f)+target[1]*f,need=(p[1]+.17-cross)/(1-f);if(need>0)eye[1]+=Math.min(need,tunnel?.10:.55)}
 }
 const dx=target[0]-eye[0],dy=target[1]-eye[1],dz=target[2]-eye[2],plan=Math.hypot(dx,dz),range=Math.hypot(dx,dy,dz);
 fov=angle==='trackside'?clamp(50+30/(.8+Math.max(0,range-1)),43,86):clamp(49+speed*.35,50,64);
 return {...base,x:eye[0],y:eye[1],z:eye[2],yaw:yawOf(dx,dz),pitch:Math.atan2(dy,Math.max(.01,plan)),roll:0,fov,reset:base.reset};
}
export class RaceVisual{
 constructor(scene){this.scene=scene;this.ink=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,roughness:.72,metalness:.10});
  this.holo=new T.MeshBasicMaterial({color:0x64e2ed,transparent:true,opacity:.40,depthWrite:false,side:T.FrontSide});
  this.model=null;this.kind=null;this.mode=null;this.current=null;
 }
 set(value){this.current=value||null;if(!value&&this.model)this.model.root.visible=false}
 _show(kind,st,qAt,point){
  const m=this.model||(this.model=makeActor(this.ink));if(!m.root.parent)this.scene.add(m.root);
  if(kind!==this.kind){const material=kind==='ghost'?this.holo:this.ink;m.root.traverse(o=>{if(o.isMesh){o.material=material;o.castShadow=kind==='replay';o.receiveShadow=kind==='replay';o.renderOrder=kind==='ghost'?2:0}});this.kind=kind}
  const s=st.s,lateral=st.lateral||0,pos=point(s,lateral,0),q=qAt(s),y=Number.isFinite(st.y)?st.y:pos[1],pitch=st.bikePitch??st.pitch??0,lean=st.bikeRoll??st.lean??0;
  m.root.visible=true;m.root.position.set(pos[0],y,pos[2]);m.root.rotation.set(pitch,-(q.heading+(st.headingError||0)),-lean,'YXZ');
  const travel=clamp(st.forkTravel||0,-.03,.10);
  m.body.position.y=-travel*.40-(st.brake||0)*.019;
  m.front.rotation.set(-s/.355,clamp(-(st.steerAngle||0),-.4,.4),0,'YXZ');m.rear.rotation.x=-s/.355;
  m.front.position.y=.355+travel*.25;m.rear.position.y=.355+travel*.14;
 }
 apply(base,st,mode,qAt,point){
  const data=this.current,rep=mode==='replay'&&data?.replay,ghost=mode==='ride'&&data?.ghost;
  if(rep&&rep.state){this._show('replay',rep.state,qAt,point);const p=cinemaPose(base,rep.state,rep,qAt,point);p.reset=p.reset||this.mode!==rep.angle;this.mode=rep.angle;return p}
  this.mode=null;
  // A PB that collocates with the player must not fill the screen or obscure
  // a stair. The timing overlay still reports the real gap, including zero.
  if(ghost&&Math.hypot(ghost.s-st.s,(ghost.lateral||0)-(st.lateral||0))>1.65&&Math.abs(ghost.s-st.s)<105){this._show('ghost',ghost,qAt,point)}
  else if(this.model)this.model.root.visible=false;
  return base;
 }
 dispose(){if(this.model){const seen=new Set();this.model.root.traverse(o=>{if(o.geometry&&!seen.has(o.geometry)){o.geometry.dispose();seen.add(o.geometry)}});this.scene.remove(this.model.root)}this.ink.dispose();this.holo.dispose();this.model=null;this.current=null}
}
