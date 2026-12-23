// Canonical right-hand coordinates in metres, handlebar-local. Left side mirrors x.
// One index finger rides each hydraulic blade; the remaining three keep holding the grip.
// The control locations are not a game physics input; both assemblies follow state.brake.
const sat=x=>Number.isFinite(x)?Math.max(0,Math.min(1,x)):0, mix=(a,b,t)=>a+(b-a)*t;
const pivot=[.274,-.003,-.039],rest=[[.274,-.003,-.039,.010],[.298,-.005,-.056,.009],[.327,-.009,-.067,.008],[.347,-.0105,-.068,.0076],[.366,-.012,-.065,.0065],[.381,-.008,-.053,.0042]];
const B=[.3415,.058,.057],L1=.054,L2=.0575,L3=.033;
function bent(t){
 const a=.46*t,c=Math.cos(a),s=Math.sin(a);
 // Both blades sweep about fixed mirrored pivot pins, toward the handlebar.
 const lever=rest.map(([x,y,z,r])=>[pivot[0]+c*(x-pivot[0])-s*(z-pivot[2]),y,pivot[2]+s*(x-pivot[0])+c*(z-pivot[2]),r]);
 const contact=lever[3],E=[contact[0],contact[1]+.0133,contact[2]-.0006];
 // Contact determines distal joint; two-link IK keeps both remaining phalanges
 // at effectively constant length. The positive bend branch curls over, not into, the grip.
 const ang=mix(.62,1.22,t),D=[E[0]+.001,E[1]+L3*Math.sin(ang),E[2]+L3*Math.cos(ang)];
 const dz=D[2]-B[2],dy=D[1]-B[1],l=Math.hypot(dz,dy),a1=(L1*L1-L2*L2+l*l)/(2*l),h=Math.sqrt(Math.max(0,L1*L1-a1*a1));
 const P=[mix(B[0],D[0],.54)-.0038,B[1]+(dy*a1-dz*h)/l,B[2]+(dz*a1+dy*h)/l];
 const point=(u,v,k,w,h)=>[mix(u[0],v[0],k),mix(u[1],v[1],k),mix(u[2],v[2],k),w,h];
 const spine=[[.360,.041,.081,.0144,.0116],[.354,.055,.066,.0168,.0147],[...B,.0156,.0135],point(B,P,.50,.0151,.0119),[...P,.0153,.0129],point(P,D,.48,.0132,.0111),[...D,.0125,.0103],point(D,E,.52,.0114,.0091),[...E,.0093,.0071],[E[0],E[1]-.0043*Math.sin(ang),E[2]-.0043*Math.cos(ang),.0034,.0035]];
 return {lever,spine,hinge:pivot,contact:contact.slice(0,3),joint:[B,P,D,E],angle:a};
}
export const BRAKE_KEYS=4;
export const brakeHandPose=t=>bent(sat(t));
export const brakeTravel=x=>sat(x);
