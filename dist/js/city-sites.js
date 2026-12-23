// Author-placed pockets; all distances are metres along the *particular* course.
// The entire 3.5 m sidewalk strip is reserved; none of it is on the riding line.
// [station, side, number of observers, furnishing], sorted in course order.
const rows={
 genova:[[3.8,1,3,0],[83.2,1,4,1],[383.4,1,5,0],[479.5,1,4,1],[1364.2,-1,4,0],[1682.5,-1,6,1],[1750.5,1,4,0],[1971.6,1,4,1],[2174.2,1,6,0],[2186,-1,6,1]],
 valparaiso:[[12.8,1,4,1],[65.4,-1,4,0],[322.5,-1,6,1],[372.4,1,4,0],[826,1,5,1],[897.5,-1,6,0],[1416,1,5,0],[1495.2,-1,6,1]],
 taxco:[[16,1,4,0],[56,-1,5,1],[501.7,1,6,0],[536.3,-1,5,1],[1081.5,1,5,1],[1105.3,-1,4,0],[1227.5,1,5,1],[1262.4,-1,6,0]],
 lisbon:[[14,1,4,1],[64,-1,5,0],[394.5,1,6,1],[444,-1,4,0],[782.5,1,5,1],[841.2,-1,6,0],[1304.7,1,5,0],[1378.2,-1,6,1]]
};
const cache={};
export const cityKey=course=>{const s=(typeof course==='string'?course:course?.id)||'';return s.startsWith('genov')?'genova':s.startsWith('valpar')?'valparaiso':s.startsWith('taxco')?'taxco':s.startsWith('lisb')?'lisbon':s;};
export function cityPockets(course){
 const id=cityKey(course);return cache[id]??=(Object.freeze((rows[id]||[]).map(([s,side,count,kind],i)=>Object.freeze({s,side,count,kind,i,radius:count<4?2.8:4.85,seed:Math.round(s*83)+i*29+id.charCodeAt(0)*311}))));
}
export const cityPocketAt=(course,s,side,padding=0)=>cityPockets(course).some(x=>x.side===side&&Math.abs(x.s-s)<=x.radius+Math.max(0,padding));
// Retain the old rails outside the event pockets. Interval subtraction rather
// than skipping all rails in a 40 m chunk also preserves chunk-boundary edges.
export function outsideCityPockets(course,a,b,side){
 let at=a,out=[];for(const p of cityPockets(course)){if(p.side!==side||p.s+p.radius<=at||p.s-p.radius>=b)continue;const lo=Math.max(at,p.s-p.radius),hi=Math.min(b,p.s+p.radius);if(lo-at>.05)out.push([at,lo]);at=hi;}if(b-at>.05)out.push([at,b]);return out;
}
