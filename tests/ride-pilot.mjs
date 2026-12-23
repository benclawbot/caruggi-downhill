import {SURFACES} from '../dist/physics.js';
import {course as defaultCourse} from '../dist/course.mjs';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// Test-only rider: look ahead to pick a safe corner speed, follow the centreline
// through the SAME steer/brake/pedal inputs available to a human. No teleport,
// collision bypass, position mutation or assistance flag is used here.
export function testRider(b,options={}){
 const course=options.course??b.course??defaultCourse;
 const st=b.state,s=st.s,v=st.speed,q=course.sample(s),mu=(SURFACES[q.surface]?.grip??.8)*9.81;
 let safe=Infinity;
 for(let off=0;off<=70;off+=2){const a=course.sample(s+off);const u=(SURFACES[a.surface]?.grip??.8)*9.81;
   const apex=Math.sqrt(Math.max(2,u*(options.cornerUse??.64))/Math.max(.001,Math.abs(a.curvature)));
   safe=Math.min(safe,Math.sqrt(apex*apex+2*(a.width<2.45?2.8:3.3)*Math.max(0,off-(a.width<2.45?3.7:2.2))));
 }
 // The braking controller leaves a lateral grip margin while decelerating.
 const brake=clamp((v-safe)*(q.width<2.7?.32:.26),0,1),pred=course.sample(s+v*.21+.2);
 const co=Math.max(1.35,v),maxYaw=Math.max(.12,Math.min(v*Math.tan(.54)/1.18,(mu+Math.sign(pred.curvature)*9.81*Math.sin(q.bank||0))/co))*Math.sqrt(1-.65*brake*brake);
 const target=pred.curvature*v-st.headingError*2.8-st.lateral*(.25+2/Math.max(4,v))-.11*(st.yawRate-pred.curvature*v);
 const steer=clamp(target/maxYaw,-1,1);return {steer,brake,pedal:1,assist:options.assist??0};
}
