/**
 * Helmet-perspective bike mix. Field-recorded wheels, tyres, brake and impacts
 * are locally bundled under CC0 (assets/audio/CREDITS.md). A sound or network
 * failure never prevents immediate procedural audio. No microphone/audio input.
 */
import {FIELD_SR,FIELD_CUES,FIELD_HASH,FIELD_FRAMES} from './assets/audio/mtb-field-cues.js';
export const FIELD_BANK_URL=new URL('./assets/audio/mtb-field-bank.wav?v='+FIELD_HASH.slice(0,12),import.meta.url);
const fieldGroups={front:['front0','front1','front2','front3'],rear:['rear0','rear1','rear2','rear3'],land:['land0','land1'],chain:['rattle0','rattle1']};
const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
const nz=(x,f=0)=>Number.isFinite(x)?x:f;
// Smooth, spatial pressure bands (building-size and kerb-size gusts). Revisiting a
// station gives the same shelter, with no obvious short gain loop running at rest.
function windField(s,cell,salt){
 const u=s/cell,i=Math.floor(u),r=u-i,a=r*r*(3-2*r);
 const h=k=>{let v=Math.imul(k^salt,0x45d9f3b);v=Math.imul(v^(v>>>16),0x45d9f3b);return ((v^(v>>>16))>>>0)/4294967295-.5};
 const b=h(i);return b+(h(i+1)-b)*a;
}
function airAt(st,v){
 const n=cap(v/22.22,0,1.35),station=nz(st.s),tunnel=st.feature?.type==='tunnel',
  // Narrow streets shelter the low, exposed-helmet buffet. A tunnel never mutes
  // apparent wind from the bike's own movement, even in still atmospheric air.
  openness=tunnel?.14:cap((nz(st.width,4)-1.25)/4.3,.24,1),
  exposure=.77+.23*openness,lo=windField(station,19.7,2293),hi=windField(station,4.9,3311),
  gust=.96+exposure*(.17*lo+.077*hi),off=cap(nz(st.headingError),-.4,.4);
 return {bed:cap(n**1.38*1.04,0,1.17)*gust*exposure,
  bass:n**1.58*(.22+.21*openness)*(.91+.25*lo),rush:n**1.95*(.255+.15*openness+.11*Math.abs(off))*(.94+.18*hi),
  mainHz:500+Math.min(1.27,n)*(2370+570*openness),rushHz:1920+n*(2400+670*openness),
  buffHz:80+41*Math.min(1.25,n)+lo*18,side:.18*off+.08*openness*lo+.038*hi};
}
function rng(seed){let x=seed|0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/2147483648-1;};}
function noiseLoop(ctx) {
  const n=Math.round(ctx.sampleRate*4.2),fade=Math.round(ctx.sampleRate*.075),buf=ctx.createBuffer(2,n,ctx.sampleRate);
  const shared=rng(0x74f8b1);const common=new Float32Array(n+fade);let lo=0;
  for(let i=0;i<common.length;i++){const w=shared();lo=.89*lo+.11*w;common[i]=w*.44+lo*1.15;}
  for(let ch=0;ch<2;ch++){
    const d=buf.getChannelData(ch),rand=rng(0x7ba62b3+ch*8932),raw=new Float32Array(n+fade);let low=0;
    for(let i=0;i<raw.length;i++){let w=rand();low=low*.87+.13*w;raw[i]=.63*common[i]+.37*(.56*w+1.08*low);}
    d.set(raw.subarray(0,n));
    // Continue the waveform across its wrap, then fade back to its beginning.
    for(let i=0;i<fade;i++){let t=i/fade;t=t*t*(3-2*t);d[i]=raw[n+i]*(1-t)+raw[i]*t;}
  }return buf;
}
function thumpBuffer(ctx,rough=false) {
  const duration=rough?.24:.48,n=Math.ceil(ctx.sampleRate*duration),b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
  const rand=rng(rough?176439:551982);let filt=0,prev=0,phase=0,phase2=0,tail=0;
  for(let i=0;i<n;i++){
    const t=i/ctx.sampleRate,w=rand(),attack=1-Math.exp(-t/(rough?.006:.0045));
    filt+=(w-filt)*(rough?.19:.105);tail=.66*tail+.34*(filt-prev);prev=filt;
    phase+=2*Math.PI*(rough?148:62+92*Math.exp(-t/.055))/ctx.sampleRate;
    phase2+=2*Math.PI*(rough?290:205-52*Math.min(1,t/.14))/ctx.sampleRate;
    const body=rough?.11*Math.sin(phase)*Math.exp(-t/.05):(.55*Math.sin(phase)*Math.exp(-t/.12)+.18*Math.sin(phase2)*Math.exp(-t/.059));
    const debris=(filt*(rough?1.8:1.04)+tail*1.1)*Math.exp(-t/(rough?.056:.09));
    const tailFade=cap((duration-t)/.025,0,1);d[i]=attack*(body+debris)*tailFade;
  }return b;
}
// Original closed-form tyre, fork, rotor-control and chain/link excitations. All lengths are
// seconds, all filter coefficients are sample-rate independent; no external/copyrighted sounds.
// A soft attack & a tapered end are part of every buffer; no square gates, noise-loop restarts
// or repeating metronomic sample at rest. The buffers are shared across short-lived voices.
const pi2=Math.PI*2,ease01=x=>{x=cap(x,0,1);return x*x*(3-2*x)};
const patch={
 front:[.129,.0036,153,92,.019,.049,383,.028,.38,1380,3900,.021],
 rear:[.138,.0042,112,71,.022,.052,267,.031,.32,1040,3200,.025],
 chain:[.116,.0022,480,391,.009,.031,1667,.018,.21,1970,4800,.014],
 land:[.330,.0046,113,56,.045,.108,233,.052,.61,1470,5100,.033],
 rebound:[.168,.0070,167,108,.036,.069,403,.038,.13,1400,3300,.034],
 leverOn:[.081,.0027,779,553,.009,.021,1931,.010,.11,1960,4500,.012],
 leverOff:[.094,.0031,609,397,.014,.030,1450,.014,.12,1530,4000,.014]
};
function bikeBuffer(c,kind,id){
 const [dur,att,f0,f1,pitchTau,bodyTau,mode,modeTau,bodyAmp,F,hF,noiseTau]=patch[kind],sr=c.sampleRate,N=Math.ceil(sr*dur),buf=c.createBuffer(1,N,sr),d=buf.getChannelData(0);
 const seed=Object.keys(patch).indexOf(kind)*7933+id*1237+9153,rand=rng(seed),bend=.945+.026*id;
 const a=1-Math.exp(-pi2*F/sr),b=1-Math.exp(-pi2*hF/sr),hpf=1-Math.exp(-pi2*136/sr);
 let p=0,q=0,q2=0,brown=0,high=0,low=0,prev=0;
 for(let i=0;i<N;i++){
  const t=i/sr,white=rand();brown+=(white-brown)*a;high+=(white-high)*b;low+=(brown-low)*hpf;
  const velocity=f1+(f0-f1)*Math.exp(-t/pitchTau);p+=pi2*velocity*bend/sr;q+=pi2*mode*bend/sr;q2+=pi2*mode*1.71*bend/sr;
  const env=ease01(t/att)*ease01((dur-t)/.012);
  const body=bodyAmp*Math.sin(p)*Math.exp(-t/bodyTau)+(.29*bodyAmp+.032)*Math.sin(q)*Math.exp(-t/modeTau);
  const tyre=((brown-low)*1.28+(high-brown)*.42)*Math.exp(-t/noiseTau);
  let detail=0;
  if(kind==='chain'||kind==='leverOn'||kind==='leverOff'){
   const dt=t-(kind==='chain'?.019+.002*id:.011);if(dt>0)detail=.27*ease01(dt/.0035)*Math.exp(-dt/(kind==='chain'?.020:.009))*(Math.sin(q2)*.48+(high-brown)*.89);
  }
  if(kind==='land')detail+=.11*Math.sin(q2)*Math.exp(-t/.018);
  if(kind==='rebound')detail+=.29*(brown-low)*Math.exp(-(((t-.042)/.023)**2));
  prev=env*(body+tyre*(kind.startsWith('lever')?.86:1)+detail);
  d[i]=Math.tanh(prev*1.37)*.90;
 }
 return buf;
}
function resetContactBank(a,s,t){
 a._front=nz(s.frontStrikes);a._rear=nz(s.rearStrikes);a._land=nz(s.lands);a._crashes=nz(s.crashes);a._scrapes=nz(s.scrapes);
 a._launch=-1;a._brakeDown=nz(s.brake)>.19;a._lastAxle={front:t-.1,rear:t-.1};a._chainAt=t-.12;a._leverAt=t-.12;
 a._forkPos=nz(s.forkTravel)-nz(s.brakeDive);a._rearPos=nz(s.rearTravel);a._bumpAt=t;a._damping=0;a._afterFlight=t;a._lastS=nz(s.s);a._lastClock=nz(s.clock);a._needsContactSync=false;
}

function harmonic(c,coeff){const re=new Float32Array(coeff.length+1),im=new Float32Array(coeff.length+1);im.set(coeff,1);return c.createPeriodicWave(re,im);}
export class RideAudio {
  constructor(options={}){
    this.context=options.context||null;this._owned=!options.context;this._volume=cap(nz(options.volume,.9),0,1);
    this.enabled=options.enabled!==false;this.active=true;this.ready=false;this._sources=[];this._last=new Map();
    this._fieldAuto=options.fieldRecordings!==false;this.fieldStatus={state:this._fieldAuto?'idle':'disabled',hash:FIELD_HASH,cueCount:0};this._field=null;this._fieldPending=null;this._fieldAutoTried=false;
    this._needsContactSync=true;this._lastClock=-1;this._lastS=0;this._land=-1;this._crashes=-1;this._scrapes=-1;this._cueAt=-100;this._whistleSlot=-1;this._rideId=null;
  }
  async unlock(){
    if(!this.enabled)return false;
    try{
      if(!this.context){
        const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)return false;
        try{this.context=new C({latencyHint:'interactive'});}catch{this.context=new C();}
      }
      const c=this.context;
      // resume() is called synchronously in the trusted pointer/key handler,
      // before generating buffers, to retain Android/iOS user activation.
      let resumed=null;if(c.state!=='running' && typeof c.resume==='function'&&!c.startRendering)resumed=c.resume();
      if(!this.ready)this._build(c);
      // Schedule, don't await: original UI gesture still starts audio immediately on a cold cache.
      if(this._fieldAuto&&!this._fieldAutoTried&&!this._field&&/^https?:$/.test(FIELD_BANK_URL.protocol)&&typeof fetch==='function'){this._fieldAutoTried=true;void this.loadFieldBank();}
      if(resumed)await resumed;
      this._masterLevel(c.currentTime);return c.state!=='closed';
    }catch{return false;}
  }
  _build(c){
    const g=(value=0)=>{const n=c.createGain();n.gain.value=value;return n;};
    const filter=(type,f,q=.707)=>{const n=c.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;return n;};
    this.bus=g(1);this.cabin=g(1);this.master=g(0);
    const dc=filter('highpass',32,.7),lim=c.createDynamicsCompressor();
    lim.threshold.value=-15;lim.knee.value=9;lim.ratio.value=3;lim.attack.value=.007;lim.release.value=.14;
    // Windscreen / near-ear roll-off tames very short stone/rotor spikes without hard clipping.
    this.bus.connect(dc).connect(filter('lowpass',5550,.66)).connect(lim).connect(this.master).connect(c.destination);
    this.cabin.connect(this.bus);
    const delay=c.createDelay(.25);delay.delayTime.value=.073;
    this.echo=g(.115);this.cabin.connect(delay).connect(filter('lowpass',2100,.62)).connect(this.echo).connect(this.bus);
    const buf=noiseLoop(c);this._two=thumpBuffer(c,true);
    const noise=(offset,rate,filterList,destination=this.cabin)=>{
      const s=c.createBufferSource();s.buffer=buf;s.loop=true;s.playbackRate.value=rate;
      let prev=s;for(const f of filterList){prev.connect(f);prev=f;}
      const a=g();prev.connect(a).connect(destination);s.start(c.currentTime,offset);this._sources.push(s);return a.gain;
    };
    const osc=(kind,f,fs=[],destination=this.cabin)=>{
      const o=c.createOscillator();if(typeof kind==='string')o.type=kind;else o.setPeriodicWave(kind);
      o.frequency.value=f;let p=o;for(const node of fs){p.connect(node);p=node;}
      const a=g();p.connect(a).connect(destination);o.start(c.currentTime);this._sources.push(o);return {f:o.frequency,a:a.gain};
    };
    // Independent air bus, apart from the tyres and CC0 impact beds. The sum, direction
    // and spectral tilt vary continuously: no new source/loop on speed changes or takeoff.
    this.air=g(1);this.airSide=c.createStereoPanner?c.createStereoPanner():null;
    if(this.airSide)this.air.connect(this.airSide).connect(this.bus);else this.air.connect(this.bus);
    this.windLP=filter('lowpass',850,.70);this.wind=noise(0,.92,[filter('highpass',105),this.windLP],this.air);
    this.baffle=filter('bandpass',102,.56);this.windPressure=noise(.41,.58,[this.baffle],this.air);
    this.windRushLP=filter('lowpass',3200,.66);
    this.windRush=noise(2.37,1.37,[filter('highpass',1220,.68),this.windRushLP],this.air);
    this.tyreLP=filter('lowpass',1850,.64);this.tyre=noise(1.27,1.18,[filter('highpass',170),this.tyreLP]);
    this.scrub=noise(2.8,.8,[filter('bandpass',1450,.73)]);
    this.crowd=noise(.72,.54,[filter('bandpass',575,.74),filter('lowpass',1200)]);
    this.crowdAir=noise(2.05,.83,[filter('bandpass',1170,1.12)]);
    this.ratchet=osc(harmonic(c,[.47,.82,1,.69,.58,.39,.27,.24,.13]),70,[filter('highpass',150,.6),filter('lowpass',2900,.63)]);
    this.chain=osc(harmonic(c,[.24,.55,.22,.46,.3,.13,.16]),42,[filter('bandpass',520,.8)]);
    this.tread=osc(harmonic(c,[1,.8,.67,.61,.36,.32,.17,.12,.09]),36,[filter('highpass',42,.63),filter('lowpass',490)]);
    // One acoustic bus per source lets tests meter actual stereo stems without any synthetic test sound path.
    this.foley={};for(const [k,pan] of Object.entries({front:-.025,rear:.055,chain:.12,lever:-.11,jump:0,land:0,disc:-.045,skid:.025,gravel:0,shock:0})){
     const a=g(1);if(pan&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;a.connect(p).connect(this.cabin)}else a.connect(this.cabin);this.foley[k]=a
    }
    this._banks=Object.fromEntries(Object.keys(patch).map(k=>[k,Array.from({length:(k==='front'||k==='rear'?4:2)},(_,i)=>bikeBuffer(c,k,i))]));
    this.padBand=filter('bandpass',1210,.83);this.padFriction=noise(.33,1.21,[filter('highpass',450,.66),this.padBand,filter('lowpass',3600)],this.foley.disc);
    this.rotorSand=noise(.72,.76,[filter('bandpass',2190,1.85)],this.foley.disc);
    this.squeal=osc(harmonic(c,[.82,.13,.033]),1175,[filter('bandpass',1360,.92)],this.foley.disc);
    this.tyreSkid=noise(1.68,.81,[filter('highpass',490,.65),filter('lowpass',1630,.70)],this.foley.skid);
    this.grit=noise(1.91,1.04,[filter('highpass',820,.70),filter('lowpass',3850,.66)],this.foley.gravel);
    this.damper=noise(1.10,.65,[filter('highpass',165,.65),filter('lowpass',1370,.70)],this.foley.shock);
    this.ready=true;
  }
  async loadFieldBank(bytes){
    // Accept explicit file bytes for offline/native rendering, otherwise fetch our own single
    // content-versioned asset. No Auth, external CDN, user data, MediaRecorder or extra gesture.
    if(this._field)return true;if(!this.ready||!this._fieldAuto)return false;
    if(this._fieldPending)return this._fieldPending;
    const c=this.context,unpack=async()=>{
      try{
        this.fieldStatus.state='loading';
        if(!bytes){const r=await fetch(FIELD_BANK_URL,{credentials:'same-origin'});if(!r.ok)throw Error('HTTP '+r.status);bytes=await r.arrayBuffer();}
        const value=ArrayBuffer.isView(bytes)?bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength):bytes;
        const decoded=await c.decodeAudioData(value);
        if(!this.ready||this.context!==c)return false;
        if(decoded.numberOfChannels!==1||Math.abs(decoded.duration-FIELD_FRAMES/FIELD_SR)>.006)throw Error('Unexpected field bank length or channels');
        const desired=c.sampleRate,actual=decoded.sampleRate,d=decoded.getChannelData(0),bank={};
        for(const [k,[off,len]] of Object.entries(FIELD_CUES)){
          const i=Math.round(off/FIELD_SR*actual),n=Math.round((off+len)/FIELD_SR*actual)-i;
          if(n<32||i+n>d.length+1)throw Error('Invalid cue '+k);
          const b=c.createBuffer(1,n,actual);b.getChannelData(0).set(d.subarray(i,i+n));bank[k]=b;
        }
        const loopMap={asphalt:this.cabin,loose:this.foley.gravel,hub:this.cabin,disc:this.foley.disc,brakeBite:this.foley.disc,skid:this.foley.skid},beds={};
        for(const [name,destination] of Object.entries(loopMap)){
          const source=c.createBufferSource(),gain=c.createGain();gain.gain.value=0;source.buffer=bank[name];source.loop=true;source.connect(gain).connect(destination);source.start(c.currentTime);
          beds[name]={gain:gain.gain,rate:source.playbackRate};this._sources.push(source)
        }
        this._field={bank,beds};this.fieldStatus={state:'ready',hash:FIELD_HASH,cueCount:Object.keys(bank).length,decodedRate:actual,contextRate:desired};
        return true;
      }catch(e){this.fieldStatus={state:'fallback',hash:FIELD_HASH,cueCount:0,error:String(e?.message||e)};return false;}
    };this._fieldPending=unpack();try{return await this._fieldPending}finally{this._fieldPending=null;}
  }
  _fieldMix(s,t,br,v,ground,lo,vm,slip,ped,m,surface,pressure,moving){
    const b=this._field?.beds;if(!b)return;
    const tyre={asphalt:.83,stone:.65,brick:.58,wood:.43,stairs:.41,cobble:.47,gravel:.20}[surface]??.48;
    const grit={gravel:1,cobble:.51,stairs:.30,brick:.18,stone:.13,wood:.043,asphalt:.014}[surface]??.10;
    const speed=cap(v/18,0,1.5),load=m*ground*lo,rub=m*ground*moving*br;
    const grip=cap((slip-.035)*1.72+.43*br,0,1);
    this._p(b.asphalt.gain,load*(.18+.81*Math.min(1.26,vm))*tyre,t,ground?.056:.013);
    this._p(b.loose.gain,load*(.27+.76*Math.min(1.28,vm))*grit,t,ground?.045:.013);
    this._p(b.hub.gain,m*lo*(1-ped*(1-cap((v-8)/4.4,0,1)))*(.07+.155*Math.min(vm,1.3)),t,.059);
    // Feathered disc is phase-varying real rotor-on-pad rub. A harder clamp engages
    // a *different* actual brake recording, not a wall of synthetic sine squeal.
    this._p(b.disc.gain,rub*(.53+.31*br),t,ground?.026:.011);
    this._p(b.brakeBite.gain,m*ground*moving*pressure*(.12+.75*br*br),t,ground?.042:.012);
    this._p(b.skid.gain,m*ground*moving*grip*(.38+.24*br)*(surface==='gravel'?1.15:1),t,ground?.032:.013);
    this._p(b.asphalt.rate,.72+.40*speed,t,.13);this._p(b.loose.rate,.77+.39*speed,t,.14);
    this._p(b.hub.rate,.63+.65*speed,t,.12);this._p(b.disc.rate,.70+.61*speed,t,.11);
    this._p(b.brakeBite.rate,.90+.092*speed,t,.13);this._p(b.skid.rate,.82+.26*speed,t,.16);
  }
  _p(param,value,time,tc=.055){
    const last=this._last.get(param);
    if(last!==undefined&&Math.abs(value-last)<Math.max(.00010,Math.abs(last)*.0045))return;
    this._last.set(param,value);param.setTargetAtTime(value,time,tc);
  }
  _masterLevel(t){if(this.ready)this._p(this.master.gain,this.enabled&&this.active?this._volume*(this._field?.565:.77):0,t,.032);}
  setEnabled(value){if(!!value!==this.enabled)this._needsContactSync=true;this.enabled=!!value;if(this.ready)this._masterLevel(this.context.currentTime);return this.enabled;}
  setActive(value){if(!!value!==this.active)this._needsContactSync=true;this.active=!!value;if(this.ready)this._masterLevel(this.context.currentTime);}
  setVolume(value){this._volume=cap(nz(value,.9),0,1);if(this.ready)this._masterLevel(this.context.currentTime);}
  _hit(rough,intensity,t,rate=1){
    const c=this.context,s=c.createBufferSource(),g=c.createGain();
    s.buffer=rough?this._two:this._banks.land[0];s.playbackRate.value=rate;g.gain.value=cap(intensity,0,1);
    s.connect(g).connect(this.cabin);s.onended=()=>{try{s.disconnect();g.disconnect();}catch{}};
    s.start(t);
  }
  _shot(kind,gain,t,id=0,rate=1,group=kind){
    if(gain<.0008)return;const c=this.context,bank=this._banks[kind],s=c.createBufferSource(),g=c.createGain();
    const v=Math.abs(id|0)%bank.length;
    const variants=this._field&&fieldGroups[kind],sample=variants&&this._field.bank[variants[Math.abs(id|0)%variants.length]];
    // Original captured tyre attacks/body and metallic frame tails replace synthesized impacts.
    // Keep the physics-selected arrival/velocity, tiny trim variation, and a new source per shot.
    s.buffer=sample||bank[v];s.playbackRate.value=cap(rate,.65,1.50);g.gain.value=cap(gain*(sample?(kind==='chain'?.80:kind==='land'?.91:.74):1),0,1.35);
    s.connect(g).connect(this.foley[group]||this.cabin);
    s.onended=()=>{try{s.disconnect();g.disconnect();}catch{}};s.start(t);
  }
  _contacts(st,br,v,ground,surface,t,dt,live){
    const clock=nz(st.clock),pos=nz(st.s),tracked=Number.isFinite(st.frontStrikes)&&Number.isFinite(st.rearStrikes);
    if(this._needsContactSync||clock+.01<this._lastClock||pos+1.8<this._lastS||nz(st.frontStrikes)<this._front||nz(st.rearStrikes)<this._rear)resetContactBank(this,st,t);
    const ds=Math.max(0,pos-this._lastS),step=cap(nz(st.treadSpacing,.48),.15,1.1),span=cap(nz(dt,1/60),.003,.05);
    // Axle counters come from the 120-Hz physics, not animation/sound frequency. Reconstruct
    // the two different sub-frame crossing offsets from current travel, measured wheelbase and tread.
    // After a long dropped frame coalesce, never flush dozens of old tyre strikes into the speaker.
    const mat={stairs:.98,cobble:.49,wood:.31,brick:.17,stone:.20,asphalt:.10,gravel:.38}[surface]??.22;
    if(tracked&&live&&ground>.04&&v>.4){
     for(const [kind,count,stored,offset] of [['front',st.frontStrikes,this._front,.48*1.23],['rear',st.rearStrikes,this._rear,-.52*1.23]]){
      const delta=Math.min(2,Math.max(0,count-stored)),origin=nz(st.feature?.from),cycle=(pos+offset-origin)/step,frac=cycle-Math.floor(cycle);
      for(let n=delta-1;n>=0;n--){
       const when=t+span*cap(1-(frac+n)*step/Math.max(ds,.001),0,.94),previous=this._lastAxle[kind];
       if(when-previous<.029)continue; // Denser contacts merge into the continuous gravel/rolling layer, no node storm.
       this._lastAxle[kind]=when;const seed=Math.floor(count-n),variation=.85+.22*(.5+.5*Math.sin(seed*13.817+offset));
       const impulse=cap(nz(st.stairStrike),0,1),spring=cap(Math.abs(nz(kind==='front'?st.forkTravel:st.rearTravel))/.09,0,1);
       const energy=(.12+.17*Math.min(1.42,v/12)+.11*impulse+.026*spring)*mat*variation*(kind==='front'?1:.91);
       this._shot(kind,energy,when,seed,.93+.12*variation);
       if(kind==='rear'&&energy>.17&&when-this._chainAt>.105&&seed%4!==0){this._chainAt=when;this._shot('chain',energy*.48,when+.012,seed,.92+.15*variation)}
      }
     }
    }
    // Actual front/rear spring travel drives a short seal/air rush on compressions. Remove the slow
    // front brake-dive component: applying the lever on perfectly smooth ground is not a fake bump.
    const elapsed=Math.max(.008,clock-this._lastClock),fork=nz(st.forkTravel)-nz(st.brakeDive),rear=nz(st.rearTravel);
    const fr=(fork-this._forkPos)/elapsed,rr=(rear-this._rearPos)/elapsed;
    const damping=cap(Math.max(0,fr*.75+rr*.25)+.44*Math.abs(rr),0,1.35);
    const onGround=live&&ground>.05&&v>.8;this._p(this.damper,onGround?Math.max(0,damping-.014)*.56:0,t,onGround?.016:.012);
    if(st.grounded===false||nz(st.lands)>this._land)this._afterFlight=t+.15;
    if(onGround&&t>this._afterFlight&&surface!=='stairs'&&st.frontStrikes===this._front&&st.rearStrikes===this._rear&&
       damping>.066&&this._damping<=.066&&t-this._bumpAt>.17){
      this._bumpAt=t;this._shot('front',cap(.072+.22*damping,.072,.27),t,Math.floor(pos),.78,'shock')
    }
    this._forkPos=fork;this._rearPos=rear;this._damping=damping;
    const down=this._brakeDown?br>.09:br>.22;
    if(live&&down!==this._brakeDown&&t-this._leverAt>.085){this._leverAt=t;this._shot(down?'leverOn':'leverOff',down?.39:.30,t,Math.floor(pos*.26),1,'lever')}
    this._brakeDown=down;
    const launches=nz(st.launches);
    if(live&&st.grounded===false&&launches!==this._launch&&(nz(st.flightTime)>.05||nz(st.airHeight)>.047)){
     this._launch=launches;this._shot('rebound',.23+.14*cap(v/20,0,1),t,launches,1,'jump');
    }
    if(this._land>=0&&nz(st.lands)>this._land){
     const vertical=cap(nz(st.lastLandingSpeed),0,16),hang=cap(nz(st.lastAirtime),0,2),severity=cap(.055+.082*vertical+.065*hang,.07,1);
     // First tyre/fork loads, then the rear and short linkage motion. Not left/right stereo wheels.
     this._shot('land',.22+.82*severity,t,nz(st.lands),1.09-.21*severity,'land');
     this._shot('rear',.13+.53*severity,t+.025+.012*(1-severity),nz(st.lands)+1,.83,'land');
     if(severity>.32)this._shot('chain',.27*severity,t+.052,nz(st.lands),.91,'land');
     if(severity>.54)this._shot('rebound',.20*severity,t+.092,nz(st.lands),1.04,'land');
    }
    if(this._crashes>=0&&nz(st.crashes)>this._crashes){this._shot('land',.99,t,nz(st.crashes),.72,'land');this._shot('chain',.34,t+.041,nz(st.crashes),.80,'land')}
    if(this._scrapes>=0&&nz(st.scrapes)>this._scrapes)this._hit(true,cap(.19+nz(st.impact)*.59,0,.74),t);
    this._front=nz(st.frontStrikes);this._rear=nz(st.rearStrikes);this._land=nz(st.lands);this._crashes=nz(st.crashes);this._scrapes=nz(st.scrapes);this._lastClock=clock;this._lastS=pos;
  }
  _whistle(t,slot,level){
    const c=this.context,o=c.createOscillator(),g=c.createGain();o.type='sine';
    const f=1290+((slot*59)%590);o.frequency.setValueAtTime(f,t);o.frequency.linearRampToValueAtTime(f*1.15,t+.10);
    o.frequency.linearRampToValueAtTime(f*1.075,t+.32);g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(level,t+.053);g.gain.exponentialRampToValueAtTime(.0001,t+.36);
    o.connect(g).connect(this.cabin);o.onended=()=>{try{o.disconnect();g.disconnect();}catch{}};
    o.start(t);o.stop(t+.37);
  }
  update(state,input={},dt=1/60,when){
    if(!this.ready||!state)return;
    const c=this.context,t=Number.isFinite(when)?Math.max(c.currentTime,when):c.currentTime;
    this._masterLevel(t);
    if(!this.enabled||!this.active)return;
    const v=cap(nz(state.speed),0,30),clock=nz(state.clock),vm=cap(v/16,0,1.55),lo=cap(v/3.4,0,1);
    const ground=state.grounded===false?0:cap(nz(state.contact,1),0,1),ped=cap(nz(state.pedal,nz(input.pedal,1)),0,1),
      br=cap(nz(state.brake,nz(input.brake)),0,1),slip=cap(nz(state.slip),0,1);
    const surface=state.surface||'stone',rough={asphalt:.28,stone:.50,cobble:.82,stairs:1.06,wood:.51,brick:.65,gravel:.94}[surface]??.55;
    const m=state.crashed||state.finished?0:1,recorded=!!this._field;
    const air=airAt(state,v);
    this._p(this.wind,m*(recorded?.87:1)*air.bed,t,.082);
    this._p(this.windLP.frequency,air.mainHz,t,.105);
    this._p(this.windPressure,m*air.bass,t,.074);
    this._p(this.baffle.frequency,air.buffHz,t,.13);
    this._p(this.windRush,m*air.rush,t,.078);
    this._p(this.windRushLP.frequency,air.rushHz,t,.11);
    if(this.airSide)this._p(this.airSide.pan,air.side,t,.17);
    this._p(this.tyre,(recorded?.19:1)*m*ground*lo*(.12+.39*vm)*rough,t,ground?.039:.014);
    this._p(this.tyreLP.frequency,820+rough*1100+Math.min(1.2,vm)*940,t,.09);
    this._p(this.scrub,(recorded?.25:1)*m*ground*lo*(.030+.21*slip)*Math.min(1,vm+.16),t,ground?.046:.016);
    const turnScrub=cap((slip-.05)*1.47+br*.34,0,1),pressure=br*br*(2-br),distance=nz(state.s),moving=lo*Math.min(1.14,.34+v/17);
    this._fieldMix(state,t,br,v,ground,lo,vm,slip,ped,m,surface,pressure,moving);
    const rotor=.85+.10*Math.sin(pi2*distance/2.20)+.05*Math.sin(distance*8.1+.7),gritFlow=.80+.12*Math.sin(distance*1.71)+.08*Math.sin(distance*5.62+.4);
    this._p(this.tyreSkid,(recorded?.25:1)*m*ground*moving*(.045*slip+.51*turnScrub)*(surface==='gravel'?1.17:1),t,ground?.035:.014);
    this._p(this.padFriction,(recorded?.17:1)*m*ground*moving*pressure*.93*rotor,t,ground?.033:.016);
    this._p(this.rotorSand,(recorded?.21:1)*m*ground*moving*pressure*(.22+.09*slip)*rotor,t,.038);
    this._p(this.padBand.frequency,810+v*24+br*330,t,.070);
    const debris={gravel:.60,cobble:.205,stairs:.12,stone:.095,brick:.045,wood:.028,asphalt:.006}[surface]??.06;
    this._p(this.grit,(recorded?.16:1)*m*ground*lo*(.24+.73*Math.min(1.3,vm))*debris*gritFlow,t,ground?.032:.013);
    const coasting=1-ped*(1-cap((v-8)/4.4,0,1));
    this._p(this.ratchet.f,Math.max(30,24*v/2.18),t,.035);
    this._p(this.ratchet.a,(recorded?.19:1)*m*lo*coasting*(.013+.058*Math.min(1.2,vm)),t,.070);
    this._p(this.chain.f,32+28*Math.min(1.2,v/7),t,.075);
    this._p(this.chain.a,m*ground*lo*ped*(1-cap((v-9)/5,0,1))*.067,t,.065);
    const pitch=cap(nz(state.treadSpacing,surface==='stairs'? .395:surface==='cobble'? .24:surface==='wood'? .18:.32),.15,1.1);
    const treadGain=surface==='stairs'?.195:surface==='cobble'?.061:surface==='wood'?.038:surface==='brick'?.029:.0;
    this._p(this.tread.f,Math.max(10,v/pitch),t,.026);
    this._p(this.tread.a,m*ground*lo*(.47+.53*Math.min(1.15,vm))*treadGain*(Number.isFinite(state.frontStrikes)?.045:1),t,ground?.041:.014);
    this._p(this.squeal.a,(recorded?.09:1)*m*ground*moving*pressure*(.018+.043*br+.023*slip)*rotor,t,ground?.061:.016);
    this._p(this.squeal.f,1070+v*9+165*br+38*Math.sin(distance*.39),t,.076);
    const cr=cap(nz(state.crowd,.14),0,1),voices=.64+.24*Math.sin(clock*1.89)+.11*Math.sin(clock*3.97);
    this._p(this.crowd,.056*cr*voices,t,.27);this._p(this.crowdAir,.035*cr*(1.32-.55*voices),t,.25);
    this._p(this.echo.gain,numEcho(state.width),t,.16);
    this._contacts(state,br,v,ground,surface,t,dt,m);
    const slot=Math.floor((clock+1.4)/6.8);
    if(cr>.73&&slot!==this._whistleSlot&&clock>3&&(slot%4===1||slot%6===4)){this._whistle(t,slot,.017);this._whistleSlot=slot;}
  }
  dispose(){
    this.active=false;for(const s of this._sources){try{s.stop();s.disconnect();}catch{}}
    this._sources=[];this._last.clear();if(this.ready){try{this.master.disconnect();}catch{}}
    if(this._owned&&this.context&&this.context.state!=='closed')this.context.close().catch(()=>{});
    this.context=null;this.ready=false;this._field=null;
  }
}
function numEcho(width){return .075+Math.max(0,1-cap(nz(width,5)/8,0,1))*.18;}
