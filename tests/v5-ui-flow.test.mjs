// Headless application state integration, not a browser or physical phone test.
// Drive production main.js through its actual DOM handlers, gamepad & RAF. The
// bike, course(s), timing, persistence, ghost, replay and controls are production;
// only the DOM, graphics/audio backend and device/browser APIs are test doubles.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as tour from '../dist/tour.mjs';
import * as race from '../dist/js/race-history.js';
import * as tiltAPI from '../dist/js/tilt-input.js';
import {BikePhysics} from '../dist/physics.js';
import {testRider} from './ride-pilot.mjs';

const main=fs.readFileSync(new URL('../dist/main.js',import.meta.url),'utf8').replace(/import\s*\{[^}]+\}\s*from\s*'[^']+';/g,'');
const html=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
function runApp(){
 let ids=new Map(),now=0,fn,closures=[],sceneTrace,screenCourse,physics,active=null,staticEls=[],panelEls=[];
 const evt=new Map(),data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},gamepad={connected:true,axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
 const document={body:null,documentElement:{dataset:{},style:{setProperty(){}}},get activeElement(){return active},getElementById:id=>ids.get(id)||null,querySelector:q=>q==='.mast'?ids.get('mast'):null,querySelectorAll:q=>q==='[data-zone]'?panelEls.filter(n=>n.dataset.zone!==undefined):[],addEventListener(){}};
 class E{constructor(id,tag='div'){this.id=id;this.tagName=tag.toUpperCase();this.dataset={};this.style={};this.attrs={};this.hidden=false;this.disabled=false;this.textContent='';this.aria={};this.listeners={};this.classList={add(){},remove(){},toggle(){}};this.offsetParent={};ids.set(id,this)}
  set innerHTML(v){this._html=v;if(this.id==='panel-body'){for(const e of panelEls)ids.delete(e.id);panelEls=scan(v)}} get innerHTML(){return this._html||''}
  querySelectorAll(q){const a=this.id==='game'?staticEls:this.id==='replayHud'?staticEls.filter(e=>e.id.startsWith('rp')):panelEls;if(q.startsWith('[data-stage'))return a.filter(n=>n.dataset.stage);if(q.startsWith('button'))return a.filter(n=>(n.tagName==='BUTTON'||n.type==='range')&&!n.disabled);return[]}
  querySelector(q){if(q.startsWith('[aria-pressed'))return panelEls.find(n=>n.attrs['aria-pressed']==='true');return this.querySelectorAll(q)[0]||null}
  focus(){active=this}setAttribute(k,v){this.attrs[k]=String(v)} getAttribute(k){return this.attrs[k]??null} replaceChildren(){this.innerHTML=''}addEventListener(k,f){(this.listeners[k]??=[]).push(f)}dispatchEvent(e){if(e.type==='input')this.oninput?.(e);for(const f of this.listeners[e.type]||[])f(e)}click(){assert(!this.disabled,this.id+' disabled');this.onclick?.()}requestFullscreen(){return Promise.resolve()}
 }
 function scan(src){let a=[];for(const match of src.matchAll(/<([a-z0-9]+)\b([^>]*?)>/gi)){const [,tag,attrs]=match;let id=attrs.match(/\bid="([^"]+)"/)?.[1],stage=attrs.match(/\bdata-stage="([^"]+)"/)?.[1],zone=attrs.match(/\bdata-zone="([^"]+)"/)?.[1];if(!id&&!stage&&zone===undefined)continue;const e=new E(id||'stage-'+(stage??zone),tag);if(stage)e.dataset.stage=stage;if(zone!==undefined)e.dataset.zone=zone;e.disabled=/\bdisabled\b/.test(attrs);e.hidden=/\bhidden\b/.test(attrs);for(const m of attrs.matchAll(/([\w-]+)="([^"]*)"/g)){e.attrs[m[1]]=m[2];if(['value','min','max','type'].includes(m[1]))e[m[1]]=m[2]}a.push(e)}return a}
 staticEls=scan(html);new E('mast');document.body=new E('body','body');
 let render=0;class Renderer{constructor(){this.r={isSoftware:false};this.assetPromise=Promise.resolve();this.contentReady=true;this.quality='auto';this.motion=1}static async create(){return new this}setQuality(q){this.quality=q}setCourse(c){screenCourse=c.id}setRaceVisual(f){sceneTrace=f}draw(){render++}preload(){}cut(){}}
 class Audio{unlock(){return Promise.resolve()}setEnabled(){}setActive(){}update(){}}
 class Bike extends BikePhysics{constructor(...args){super(...args);physics=this}}
 const w={localStorage:store,matchMedia:q=>({matches:false}),location:new URL('https://example.invalid/'),history:{replaceState(){}},addEventListener:(k,f)=>(evt.get(k)||evt.set(k,[]).get(k)).push(f)};
 const ctx={...tiltAPI,...race,WorldRenderer:Renderer,BikePhysics:Bike,RideAudio:Audio,URL,URLSearchParams,console,document,window:w,screen:{orientation:{angle:0,addEventListener(){}}},navigator:{userAgent:'Desktop',maxTouchPoints:0,getGamepads:()=>[gamepad]},...w,innerWidth:1200,innerHeight:720,performance:{now:()=>now},getComputedStyle:()=>({}),Event:class{constructor(type){this.type=type}},requestAnimationFrame:f=>fn=f,setTimeout:(f,ms)=>{closures.push({f,t:now+ms});return f},clearTimeout:f=>closures=closures.filter(x=>x.f!==f)};
 Object.defineProperties(ctx,Object.fromEntries(Object.entries({courses:'courses',setActiveCourse:'setActiveCourse',course:'course',LEN:'length',zones:'zones',checkpoints:'checkpoints',features:'features',sampleCourse:'sampleCourse'}).map(([k,v])=>[k,{get:()=>tour[v]}])));
 vm.runInNewContext(main,ctx,{filename:'dist/main.js'});
 const $=id=>{const el=ids.get(id);assert(el,id+' exists');return el};
 const frame=(n=1)=>{while(n--){now+=1000/30;for(const x of closures.filter(c=>c.t<=now)){closures=closures.filter(c=>c!==x);x.f()}if(fn)fn(now)}};
 return {$,frame,gamepad,store,data,get active(){return active},get bike(){return physics},get visual(){return sceneTrace},get renderedCourse(){return screenCourse},get drawing(){return render},click:id=>$(id).click(),mode:()=>document.body.dataset.mode,async ready(){for(let i=0;i<10;i++)await Promise.resolve();assert.equal(document.body.dataset.mode,'menu')},key(code){for(const f of evt.get('keydown')||[])f({code,repeat:false,preventDefault(){}});for(const f of evt.get('keyup')||[])f({code})}};
}
test('actual V5 application: course selector and persistence, clean PB recording, split/ghost race, pause snapshot, camera, slow motion, replay return and no course leakage',async()=>{
 const app=runApp();await app.ready();const {click,$,frame}=app;assert.equal($('courseTitle').textContent,'Genoa');assert.match($('personal').textContent,/First clean/);
 // Menu, options and selector. A known neutral deliberately preserved across modes.
 click('tour');for(const id of ['genova-righi-zecca','valparaiso','taxco','lisbon'])assert($('stage-'+id));click('stage-taxco');assert.equal(app.renderedCourse,'taxco');assert.equal(app.bike.course.length,tour.getCourse('taxco').length);assert.equal(JSON.parse(app.store.getItem('caruggi.v1.course')),'taxco');
 click('guide');assert($('panel-body').innerHTML.includes(tour.course.start));click('gBack');
 click('archive');assert.match($('panel-body').innerHTML,/No replay/);click('aBack');
 click('tour');click('stage-genova-righi-zecca');click('ride');frame(70);assert.equal(app.mode(),'ride');assert.equal($('pace').hidden,true);
 // The ordinary, connected production gamepad path gets only analog steering,
 // pedal/brake and assist; no position, clock, course-state or PB is injected.
 let sigma=0;for(let i=0;i<30*240&&app.mode()==='ride';i++){const u=testRider(app.bike,{assist:.54}),a=u.steer;if(Math.abs(a)>.14){app.gamepad.axes[0]=a;sigma=0}else{sigma+=a;if(Math.abs(sigma)>.14){app.gamepad.axes[0]=Math.sign(sigma)*.141;sigma-=app.gamepad.axes[0]}else app.gamepad.axes[0]=0}app.gamepad.buttons[6].value=u.brake;frame()}
 assert.equal(app.mode(),'finish');assert.equal(app.bike.state.crashes,0);assert.match($('panel-body').innerHTML,/NEW PERSONAL BEST/);const raw=JSON.parse(app.store.getItem('caruggi.v5.pb.genova-righi-zecca'));assert(raw.run.rows.length>1000&&raw.run.highlights.length);assert.equal(raw.run.length,2200);
 click('fClips');assert.equal(app.mode(),'replay');frame(12);assert(app.visual.replay.state);assert.equal($('rpMode').textContent,'BEST JUMPS');
 let slow=false;for(let i=0;i<180;i++){frame();if(app.visual.replay.rate<1){slow=true;break}}assert(slow,'capture replay slowing at real jump');
 click('rpAngle');assert.equal($('rpAngle').textContent,'Camera: Chase');click('rpPlay');let at=app.visual.replay.time;frame(5);assert.equal(app.visual.replay.time,at);click('rpClips');frame(3);assert.equal($('rpMode').textContent,'FULL RIDE');$('rpSeek').value='600';$('rpSeek').oninput();frame();assert(app.visual.replay.time>raw.run.time*.595);
 click('rpExit');assert.equal(app.mode(),'finish');click('again');frame(88);assert(app.visual.ghost);assert.equal($('pace').hidden,false);assert.match($('sectorGap').textContent,/Sector [−+]/);assert.match($('overallGap').textContent,/Overall [−+]/);
 app.key('KeyP');assert.equal(app.mode(),'pause');const clock=app.bike.state.clock;click('pReplay');frame(10);app.key('Escape');assert.equal(app.mode(),'pause');assert.equal(app.bike.state.clock,clock,'watching actual recorded pause segment does not advance bike');click('resume');frame(10);assert(app.bike.state.clock>clock);
 app.key('KeyR');frame(5);assert.equal($('pace').hidden,true);app.key('KeyP');click('exit');click('archive');assert($('aBest'));click('aBest');frame();assert.equal(app.mode(),'replay');click('rpExit');assert.equal($('panel-title').textContent,'Replay room');click('aBack');
 for(const id of ['valparaiso','taxco','lisbon']){click('tour');click('stage-'+id);assert.equal(app.renderedCourse,id);assert.equal(app.bike.course.length,tour.getCourse(id).length);assert.match($('personal').textContent,/First clean/);click('guide');const z=tour.course.zones.at(-1);click('stage-'+(tour.course.zones.length-1));frame(84);assert.equal(app.mode(),'ride');assert(app.bike.state.s>=z.from);assert.equal($('pace').hidden,true);app.key('KeyP');click('exit')}
 click('tour');click('stage-genova-righi-zecca');assert.match($('personal').textContent,/Race your ghost/);click('settings');click('oGhost');assert($('oGhost').textContent!==null);click('oBack');assert.match($('personal').textContent,/turned off/);
 assert(app.drawing>3000)
});
