// Rendering has one active world, while physics/records retain explicit course objects.
// Genoa remains the original unmodified V4 model; no input recorder can change its geometry.
import {course as original} from './course.mjs';
import {tourStages} from './tour-routes.mjs';
export const courses=Object.freeze([Object.freeze({...original,shortName:'Genova',country:'Italy',description:'The original Righi to Zecca descent, with brick creuze, big scaffold jumps and a vaulted passage.',units:'m',seed:19847}),...tourStages]);
export const getCourse=id=>courses.find(c=>c.id===id)??null;
export let course=courses[0],length=course.length,verticalDrop=course.verticalDrop,zones=course.zones,features=course.features,checkpoints=course.checkpoints,samples=course.samples;
export function setActiveCourse(id){const selected=getCourse(typeof id==='string'?id:id?.id);if(!selected)throw RangeError('Unknown course '+id);course=selected;({length,verticalDrop,zones,features,checkpoints,samples}=course);return course;}
export const sampleCourse=(s=0)=>course.sample(s),coursePoint=(s=0,l=0,h=0)=>course.point(s,l,h);
