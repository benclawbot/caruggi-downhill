import * as T from '../vendor/three.module.min.js';
// A small, prefiltered HDR radiance field. The photo is only a directional backdrop;
// reflected sky/ground, sun, warm masonry and open-window light are evaluated here.
export function makeDaylight(renderer){if(renderer.isSoftware)return null;const w=128,h=64,pix=new Uint16Array(w*h*4),sv=new T.Vector3(-.49,.79,-.37).normalize();
 for(let y=0,i=0;y<h;y++){let lat=(y+.5)/h*Math.PI-Math.PI/2,dy=Math.sin(lat),rr=Math.cos(lat);for(let x=0;x<w;x++){let a=(x+.5)/w*Math.PI*2-Math.PI,dx=Math.cos(a)*rr,dz=Math.sin(a)*rr;let sky=Math.max(0,dy),ground=Math.max(0,-dy),edge=Math.exp(-Math.abs(dy)*8),sun=Math.pow(Math.max(0,dx*sv.x+dy*sv.y+dz*sv.z),280)*5.5;let warm=Math.max(0,.81*dx-.34*dz)*ground*.42;const rgb=[.39+.15*sky-.18*ground+.26*edge+warm+sun,.44+.32*sky-.23*ground+.21*edge+warm*.68+sun*.81,.49+.51*sky-.30*ground+.16*edge+warm*.31+sun*.52,1];for(let k=0;k<4;k++)pix[i++]=T.DataUtils.toHalfFloat(rgb[k])}}
 const tex=new T.DataTexture(pix,w,h,T.RGBAFormat,T.HalfFloatType);tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true;
 const pm=new T.PMREMGenerator(renderer),target=pm.fromEquirectangular(tex);tex.dispose();pm.dispose();return target;}
export function patina(material,strength=.16){material.customProgramCacheKey=()=> 'caruggi-patina-'+strength;material.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCaruggiStone;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvCaruggiStone=(modelMatrix*vec4(transformed,1.0)).xyz;');
 shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
 varying vec3 vCaruggiStone;
 float dhV(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 float dhN(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.0-2.0*f);return mix(mix(dhV(i),dhV(i+vec2(1,0)),u.x),mix(dhV(i+vec2(0,1)),dhV(i+vec2(1,1)),u.x),u.y);}
 `).replace('#include <color_fragment>',`#include <color_fragment>
 float wallS=vCaruggiStone.x*.688+vCaruggiStone.z*.717;
 float wash=dhN(vec2(wallS*.76,vCaruggiStone.y*.105))*.64+dhN(vec2(wallS*1.9,vCaruggiStone.y*.23))*.24+dhN(vec2(wallS*.13,vCaruggiStone.y*.17))*.12;
 float salt=dhN(vec2(wallS*2.7,vCaruggiStone.y*1.25));
 diffuseColor.rgb*=1.+(wash-.5)*${strength.toFixed(3)}*2.5;
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.81,.87,.74),smoothstep(.61,.79,wash)*${strength.toFixed(3)}*1.7);
 diffuseColor.rgb+=vec3(.018,.017,.015)*smoothstep(.68,.90,salt)*${strength.toFixed(3)};
 `)};material.needsUpdate=true}

