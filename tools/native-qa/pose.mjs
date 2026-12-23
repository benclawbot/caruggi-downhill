// Transport camera state across *course frames*. Absolute XYZ is not portable
// when revisions change elevation, bend placement or grade at the same station.
const cs=Math.cos,sn=Math.sin,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const bank=q=>Math.tan(clamp(q.bank||0,-.55,.55));
const slope=q=>q.grade/Math.sqrt(Math.max(1e-6,1-q.grade*q.grade));
export function localPose(row,q){const [x,y,z]=row.worldCameraPosition,dx=x-q.x,dz=z-q.z;
 const lateral=dx*cs(q.heading)+dz*sn(q.heading),forward=dx*sn(q.heading)-dz*cs(q.heading),height=y-(q.y-lateral*bank(q)+forward*slope(q));
 return {lateral,forward,height,yaw:row.worldYawPitchRollRad[0]-q.heading,pitch:row.worldYawPitchRollRad[1],roll:row.worldYawPitchRollRad[2],fov:row.worldFovY};}
export function restorePose(local,q){const {lateral:r,forward:f,height:h}=local;
return {x:q.x+r*cs(q.heading)+f*sn(q.heading),z:q.z+r*sn(q.heading)-f*cs(q.heading),y:q.y-r*bank(q)+f*slope(q)+h,yaw:q.heading+local.yaw,pitch:local.pitch,roll:local.roll,fov:local.fov};}
