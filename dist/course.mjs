// A purpose-built, unbranded reconstruction of the 2024 Genoa urban downhill.
// Metres along the 3-D riding line, not elapsed film time. +X right; -Z forward.
// Coordinates are local, NOT a surveyed trace. See docs/course-reference.md.
export const length = 2200;
export const verticalDrop = 279;
const RAD = Math.PI / 180;
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
const mix = (a,b,t) => a+(b-a)*t;
const smooth = t => t*t*(3-2*t);
function interval(a,s,key='from') {
  let lo=0,hi=a.length;
  while(lo<hi) {const m=(lo+hi)>>1; if(a[m][key]<=s)lo=m+1;else hi=m;}
  return Math.max(0,lo-1);
}
function keyCurve(keys,s) {
  if(s<=keys[0][0])return keys[0][1];
  let lo=0,hi=keys.length-1;
  while(lo+1<hi){const m=(lo+hi)>>1;if(keys[m][0]<=s)lo=m;else hi=m;}
  const [a,v]=keys[lo],[b,w]=keys[hi];return mix(v,w,smooth(clamp((s-a)/(b-a),0,1)));
}

const zoneRows = [
 ['lanterna','Terrazza del Righi',0,'terrace','stone',.54,'funicular terrace','Monte Peralto / Largo Caproni','ochre-plaster','terrace parapet; small flat station roof; white safety net; downhill view opens on the right',1],
 ['simone','Salita Superiore San Simone',96,'creuza','brick',.12,'creuza','Mura delle Chiappe','weathered-limestone','narrow brick stairs; retaining walls; stone nosings; iron handrails; garden tops and glimpses of sea',1],
 ['pratone','Il Pratone',365,'garden','stone',.90,'garden terrace','Pratone / Via Domenico Chiodo','olive-sand','slatted bank deck; peach stone balustrade on left; spectators packed behind rails in meadow',-1],
 ['chiodo','Via Domenico Chiodo',517,'residential','asphalt',.24,'hillside villas','Big Air with a View','pale-apricot','scattered villas and garden walls; upper street curves across hill; landing opens onto the road',1],
 ['cavallo','Salita Emanuele Cavallo',798,'switchback','stone',.52,'switchback','Cavallo hairpin','ochre-salmon','outer retaining bank; inside corner planter; freestanding rail felt against skyline',1],
 ['gerolamo','Salita Superiore San Gerolamo',953,'creuza','brick',.12,'residential creuza','San Gerolamo','salmon-plaster','deep stair runs; salmon stucco and grey base course; cut stone on opposite side; at-grade door thresholds',-1],
 ['costa','Via Lorenzo Costa',1262,'residential','asphalt',.84,'street crossing','Costa road gap','ochre-cream','lateral street beneath stunt; crowd pockets separated with rails; pale painted road stripes',1],
 ['castelletto','Verso Castelletto',1463,'residential','cobble',.30,'Castelletto streets','Spianata approach','rose-cream','taller repeated shutter bays; storefront plinths; wires crossing overhead; balconies in changing sun',1],
 ['villa','Piazza Goffredo Villa',1658,'square','stone',.96,'piazza','Castelletto drop','warm-travertine','scaffold drop and low temporary barriers; open sightline with masonry parapet and layered roofs',-1],
 ['carbonara','Corso Carbonara',1797,'wallride','asphalt',.79,'banked street','Carbonara wallride','peach-pink','bank framed by houses; projecting stone balcony; timber landing passes between buildings',1],
 ['incarnazione','Salita dell’Incarnazione',1888,'tunnel','stone',.07,'vaulted passage','Incarnazione passage','smoke-umber','short covered passage; worn masonry crown; broad bright exit; shaded paving',-1],
 ['turchine','Salita delle Monache Turchine',1933,'square','brick',.50,'enclosed courtyard','Natural amphitheatre','sun-bleached-rose','close vertically stacked windows around a more open courtyard; abundant voices in balconies',1],
 ['nicolosio','Salita San Nicolosio',1997,'caruggi','stairs',.31,'deep caruggi','Nicolosio stair drop','umber-salmon','late wallride; sharp daylight shaft over worn stair nosings; close masonry enclosure with laundry',-1],
 ['zecca','Largo della Zecca',2149,'finish','asphalt',1,'city finish','Via Edilio Raggio / Via Carlo Targa / Zecca','cream-rose','street broadens to spectators several rows deep, official barriers and a finish gantry; no sponsor marks',1],
];
export const zones=Object.freeze(zoneRows.map(([id,name,from,theme,surface,crowd,architecture,landmark,palette,composition,viewSide],i)=>Object.freeze({id,name,from,to:zoneRows[i+1]?.[2]??length,theme,surface,crowd,architecture,landmark,palette,composition,viewSide})));

function F(id,type,name,from,s,to,options={}){return {id,type,name,from,s,to,height:0,side:0,...options};}
// Relief is a smooth, ride-through ground profile; a bike that brings speed
// naturally separates from it. No forced launch, teleport or baked flight.
function J(id,type,name,from,lip,gapTo,to,height,takeSlope,fallSlope,opts={}) {
 return F(id,type,name,from,lip,to,{lip,gapTo,woodFrom:from,woodTo:lip,landingTo:to,material:'wood',height,takeSlope,fallSlope,landingLift:height*.09,...opts});
}
export const features=Object.freeze([
 F('lanterna-start','start','Lanterna start ramp',0,0,6,{style:'funicular-gate'}),
 J('terrazza-upper','drop','Upper station steps',7,14,18,25,.39,.085,-.24,{style:'station-deck',landingSurface:'stairs',side:1}),
 F('station-chute','stairs','The netted return',25,34,55,{style:'white-net',side:1,tread:.38}),
 J('terrazza-lower','drop','Lower station drop',57,64,69,80,.57,.14,-.30,{landingSurface:'stairs',style:'station-deck',side:-1}),
 F('simone-steps','stairs','San Simone stone nosings',113,132,169,{style:'brick-nosings',tread:.58}),
 J('san-simone-stakes','jump','Stakes bridge',218,230,235,244,.65,.19,-.29,{style:'board-over-stakes'}),
 J('pratone-sharkfin','sharkfin','Pratone bridge jump',421,438,446,459,2.00,.28,-.45,{side:-1,style:'dark-slat-garden-bank',bankDeg:-21,landingSurface:'wood'}),
 J('big-air','jump','Big Air with a View',721,738,751,762,2.24,.32,-.44,{style:'open-road-launch',landingSurface:'wood'}),
 F('cavallo-hairpin','hairpin','Cavallo hairpin',840,872,902,{style:'180-wrap',side:1,bankDeg:9}),
 J('cavallo-drop','drop','Into the caruggi',918,928,934,943,.84,.14,-.33,{style:'stair-drop',landingSurface:'stairs'}),
 F('gerolamo-steps','stairs','San Gerolamo brick stairs',955,1004,1073,{style:'brick-nosings',tread:.64}),
 F('gerolamo-wall','wallride','Upper wallride',1153,1178,1193,{style:'timber-outside-bank',bankDeg:-25,side:-1,height:2.4}),
 F('narrow-esse','hairpin','The narrow S',1196,1224,1256,{style:'drain-guard',side:1,bankDeg:0}),
 J('costa-road-gap','jump','Costa road gap',1343,1361,1371,1385,1.91,.32,-.44,{style:'road-crossing',landingSurface:'wood'}),
 F('castelletto-steps','stairs','Castelletto stair run',1520,1555,1589,{style:'stone-flights',tread:.77}),
 J('castelletto-drop','drop','Castelletto scaffold',1694,1711,1720,1732,1.55,.22,-.40,{style:'scaffold-piazza',landingSurface:'wood'}),
 J('carbonara-sharkfin','sharkfin','Carbonara wallride',1823,1841,1851,1865,2.19,.28,-.48,{side:1,style:'timber-town-bank',bankDeg:22,landingSurface:'wood'}),
 F('incarnazione-vault','tunnel','Incarnazione passage',1897,1914,1928,{style:'vault',height:5.3}),
 F('turchine-wall','wallride','Courtyard bank',1997,2013,2027,{style:'short-courtyard-bank',side:-1,height:2,bankDeg:-21}),
 J('nicolosio-drop','drop','Stair landing',2050,2064,2071,2082,1.11,.21,-.37,{style:'stair-drop',landingSurface:'stairs'}),
 F('zecca-steps','stairs','San Nicolosio final steps',2082,2096,2116,{style:'stone-flights',tread:.54}),
 J('lira-gap','jump','Lira gap',2123,2138,2146,2159,1.45,.25,-.40,{style:'street-gap',landingSurface:'asphalt'}),
 F('zecca-gate','finish','Largo della Zecca',2194,2200,2200,{style:'finish-gantry',height:6})
].map(Object.freeze));
export const checkpoints=Object.freeze([
 [0,'righi','Righi start'],[199,'simone','San Simone'],[495,'pratone','Pratone'],
 [776,'big-air','Chiodo'],[945,'cavallo','Cavallo'],[1274,'gerolamo','San Gerolamo'],
 [1432,'costa','Costa'],[1749,'villa','Castelletto'],[1876,'carbonara','Carbonara'],
 [1964,'turchine','Turchine'],[2164,'lira','Lira']
].map(([s,id,name])=>Object.freeze({s,id,name})));
export const obstacles = Object.freeze([]); // Scenery remains outside the clear riding line.
// Full clear width, not building-face spacing. Tight netting/drop guards are
// represented by this envelope rather than hidden collision boxes.
const widths=[[0,3.7],[7,2.8],[25,2.18],[34,2.18],[45,2.52],[64,3.4],[73,3.88],[82,3.7],[100,2.62],[147,3.0],[195,2.50],[240,3.32],[304,2.48],[351,3.15],[399,4.40],[419,3.9],[444,4.72],[460,5.08],[485,5.04],[525,6.4],[600,5.2],[684,5.8],[732,4.7],[766,5.6],[823,4.9],[874,5.3],[921,4.12],[941,4.38],[958,2.94],[1018,2.65],[1074,3.58],[1140,3.10],[1178,4.24],[1203,3.36],[1226,2.44],[1252,3.05],[1290,4.82],[1360,4.48],[1380,5.2],[1431,4.2],[1477,3.72],[1548,3.15],[1602,3.93],[1658,5.2],[1690,5.9],[1720,5.02],[1760,6.1],[1800,4.4],[1842,4.65],[1860,5.08],[1884,3.15],[1924,3.1],[1948,5.36],[1980,4.7],[2013,3.95],[2056,3.03],[2095,2.82],[2139,4.3],[2169,5.9],[2200,8.2]];
// Incoming world headings in degrees; successive eased intervals replicate the
// broad bends, contour traverse, hairpin, long diagonal and lower zigzags of
// the event map. Microcorner radii are authored so a mobile line is possible.
const turns=[
 [22,43,-82],[47,60,-33],[82,107,31],[112,137,24],[155,187,34],[207,237,27],[280,331,41],[352,394,33],
 [401,432,-44],[469,500,-80],[504,534,-99],[560,614,-66],[627,681,-45],[690,715,-19],
 [751,783,4],[797,829,-51],[840,866,-102],[866,899,74],[901,918,56],[952,970,38],
 [973,1000,24],[1027,1072,38],[1082,1123,25],[1149,1188,-24],
 [1197,1219,33],[1222,1248,-9],[1252,1284,32],[1304,1334,24],[1387,1426,36],
 [1431,1476,18],[1504,1543,28],[1553,1592,13],[1608,1640,31],
 [1654,1701,9],[1727,1768,1],[1774,1804,76],[1804,1820,25],[1820,1834,49],
 [1869,1896,20],[1934,1961,14],[1964,1986,73],[1997,2027,4],[2028,2042,-11],
 [2042,2058,26],[2085,2117,92],[2149,2176,81]
];
const slopes=[[0,.051],[16,.19],[42,.16],[73,.145],[105,.175],[170,.19],[242,.148],[312,.21],[369,.15],[439,.19],[500,.084],[576,.058],[680,.079],[745,.118],[795,.13],[848,.087],[905,.174],[979,.201],[1041,.229],[1130,.152],[1207,.168],[1280,.105],[1348,.116],[1414,.104],[1494,.147],[1569,.166],[1631,.138],[1707,.075],[1759,.071],[1823,.113],[1889,.142],[1928,.108],[1982,.109],[2059,.17],[2104,.20],[2162,.085],[2200,.014]];
// Smooth additional ground relief (value and first derivative) at structures.
function hermite(a,b,ya,yb,ma,mb,s){const h=b-a,t=(s-a)/h,t2=t*t,t3=t*t2;return [(2*t3-3*t2+1)*ya+(t3-2*t2+t)*h*ma+(-2*t3+3*t2)*yb+(t3-t2)*h*mb,((6*t2-6*t)*ya+(3*t2-4*t+1)*h*ma+(-6*t2+6*t)*yb+(3*t2-2*t)*h*mb)/h];}
function featureAt(s){const f=features[interval(features,s)];return s>=f.from&&s<=f.to?f:null;}
function relief(f,s) {
 if(!f||f.lip===undefined)return [0,0]; const h=f.height,lip=f.lip,edge=lip+Math.min(1.30,(f.gapTo-lip)*.22),crest=h+(f.takeSlope+f.fallSlope)*(edge-lip)/2;
 if(s<=lip)return hermite(f.from,lip,0,h,0,f.takeSlope,s);
 if(s<edge)return hermite(lip,edge,h,crest,f.takeSlope,f.fallSlope,s);
 if(s<f.gapTo)return hermite(edge,f.gapTo,crest,f.landingLift,f.fallSlope,-.055,s);
 return hermite(f.gapTo,f.to,f.landingLift,0,-.055,0,s);
}
function headingFor(s){let before=0;for(const [a,b,next] of turns){if(s<a)return [before*RAD,0];if(s<=b){const t=(s-a)/(b-a);return [mix(before,next,smooth(t))*RAD,(next-before)*RAD*6*t*(1-t)/(b-a)];}before=next;}return [before*RAD,0];}
const detailStep=.25, N=length/detailStep;
const xs=new Float64Array(N+1),ys=new Float64Array(N+1),zs=new Float64Array(N+1),hd=new Float64Array(N+1),gr=new Float64Array(N+1),cv=new Float64Array(N+1),wd=new Float32Array(N+1);
const base=new Float64Array(N+1);
for(let i=1;i<=N;i++){const s=i*detailStep;base[i]=base[i-1]+(keyCurve(slopes,s-detailStep)+keyCurve(slopes,s))*detailStep*.5;}
const norm=verticalDrop/base[N];
for(let i=0;i<=N;i++){
 const s=i*detailStep,f=featureAt(s),[h,c]=headingFor(s),[lift,m]=relief(f,s);
 ys[i]=verticalDrop-base[i]*norm+lift; gr[i]= -keyCurve(slopes,s)*norm+m;
 hd[i]=h; cv[i]=c; wd[i]=keyCurve(widths,s);
 if(i){const dy=ys[i]-ys[i-1], dhoriz=Math.sqrt(Math.max(0,detailStep*detailStep-dy*dy)), mid=(hd[i]+hd[i-1])*.5;xs[i]=xs[i-1]+Math.sin(mid)*dhoriz;zs[i]=zs[i-1]-Math.cos(mid)*dhoriz;}
}
// Curvature is the change of heading per metre of course station, not per frame.
function info(s){
 const zi=interval(zones,s),z=zones[zi],f=featureAt(s);
 let surface=z.surface,bank=0;
 if(f){
  if(f.type==='stairs')surface='stairs';
  if(f.lip!==undefined) {
   if(s<=f.lip)surface='wood';
   else if(s>=f.gapTo)surface=f.landingSurface??z.surface;
   else if(f.style==='road-crossing'||f.style==='street-gap')surface='asphalt';
  }
  if(f.type==='wallride')surface='wood';
  if(f.bankDeg){
   const peak=f.lip!==undefined?f.lip-1:f.s;
   const v= s<peak ? (s-f.from)/(peak-f.from) : 1-(s-peak)/(f.to-peak);
   bank=f.bankDeg*RAD*smooth(clamp(v,0,1));
  }
 }
 const theme=z.theme;
 const material=surface==='brick'||(surface==='stairs'&&f?.style==='brick-nosings')?'creuza':surface==='stairs'?'stair':surface;
 return {surface,material,zone:z.id,zoneIndex:zi,theme,feature:f,bank,crowd:z.crowd};
}
export function sampleCourse(station=0) {
 const s=clamp(Number.isFinite(station)?station:0,0,length),k=s/detailStep,i=Math.min(Math.floor(k),N-1),t=k-i;
 const heading=mix(hd[i],hd[i+1],t),v=mix(gr[i],gr[i+1],t),flat=Math.sqrt(Math.max(0,1-v*v));
 return {s,x:mix(xs[i],xs[i+1],t),y:mix(ys[i],ys[i+1],t),z:mix(zs[i],zs[i+1],t),heading,grade:v,curvature:mix(cv[i],cv[i+1],t),width:mix(wd[i],wd[i+1],t),tx:Math.sin(heading)*flat,ty:v,tz:-Math.cos(heading)*flat,rx:Math.cos(heading),rz:Math.sin(heading),...info(s)};
}
export function coursePoint(s,lateral=0,heightOffset=0){const p=sampleCourse(s);return {x:p.x+p.rx*lateral,y:p.y-Math.tan(p.bank)*lateral+heightOffset,z:p.z+p.rz*lateral};}
export const samples=Object.freeze(Array.from({length:length+1},(_,s)=>Object.freeze(sampleCourse(s))));
export const course=Object.freeze({id:'genova-righi-zecca',name:'Genova · Righi to Zecca',length,verticalDrop,start:'Monte Peralto / Terrazza del Righi',finish:'Largo della Zecca',sample:sampleCourse,point:coursePoint,zones,features,checkpoints,obstacles,samples,distanceUnit:'metres along ground centreline',sourceNote:'Route-inspired reconstruction of the Genoa 2024 descent. Not a survey, official course asset or replay.'});
export default course;
