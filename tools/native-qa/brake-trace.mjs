// Native proof only. Steering comes from the normal QA rider; a human-equivalent
// pattern of analog and digital brake inputs replaces its brake for this excerpt.
import {testRider} from '../../tests/ride-pilot.mjs';
export function brakeTrace(b,t){const u=testRider(b);if(t==null||t<0)return u;
 u.brake=t<.50?0:t<1.22?.72:t<1.85?0:t<2.42?1:t<3.08?0:t<3.68?.42:t<4.27?0:t<4.68?.86:0;return u;}
