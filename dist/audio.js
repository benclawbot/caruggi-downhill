/**
 * Original, procedural, contact-aware bicycle sound. No recordings, network,
 * microphone, WebRTC, audio input, npm dependency or AudioWorklet required.
 * All long-lived generators are continuously running Web Audio nodes with soft
 * parameter ramps: stairs never restart an audio source once per tread.
 */
const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
const nz=(x,f=0)=>Number.isFinite(x)?x:f;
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
function harmonic(c,coeff){const re=new Float32Array(coeff.length+1),im=new Float32Array(coeff.length+1);im.set(coeff,1);return c.createPeriodicWave(re,im);}
export class RideAudio {
  constructor(options={}){
    this.context=options.context||null;this._owned=!options.context;this._volume=cap(nz(options.volume,.9),0,1);
    this.enabled=options.enabled!==false;this.active=true;this.ready=false;this._sources=[];this._last=new Map();
    this._land=-1;this._crashes=-1;this._scrapes=-1;this._cueAt=-100;this._whistleSlot=-1;this._rideId=null;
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
    this.bus.connect(dc).connect(lim).connect(this.master).connect(c.destination);
    this.cabin.connect(this.bus);
    const delay=c.createDelay(.25);delay.delayTime.value=.073;
    this.echo=g(.115);this.cabin.connect(delay).connect(filter('lowpass',2100,.62)).connect(this.echo).connect(this.bus);
    const buf=noiseLoop(c),one=thumpBuffer(c),two=thumpBuffer(c,true);this._one=one;this._two=two;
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
    this.windLP=filter('lowpass',1000,.72);this.wind=noise(0,.92,[filter('highpass',105),this.windLP],this.bus);
    // The speed cue is actual broadband air pressure, not an engine-like tone.
    // Separate slow helmet buffeting and high-frequency turbulence preserve
    // the rise in intensity well above 60 km/h without abrupt source restarts.
    this.windPressure=noise(.41,.58,[filter('bandpass',112,.58)],this.bus);
    this.windRushLP=filter('lowpass',3600,.66);
    this.windRush=noise(2.37,1.37,[filter('highpass',1220,.68),this.windRushLP],this.bus);
    this.tyreLP=filter('lowpass',1850,.64);this.tyre=noise(1.27,1.18,[filter('highpass',170),this.tyreLP]);
    this.scrub=noise(2.8,.8,[filter('bandpass',1450,.73)]);
    this.crowd=noise(.72,.54,[filter('bandpass',575,.74),filter('lowpass',1200)]);
    this.crowdAir=noise(2.05,.83,[filter('bandpass',1170,1.12)]);
    this.ratchet=osc(harmonic(c,[.47,.82,1,.69,.58,.39,.27,.24,.13]),70,[filter('highpass',150,.6),filter('lowpass',2900,.63)]);
    this.chain=osc(harmonic(c,[.24,.55,.22,.46,.3,.13,.16]),42,[filter('bandpass',520,.8)]);
    this.tread=osc(harmonic(c,[1,.8,.67,.61,.36,.32,.17,.12,.09]),36,[filter('highpass',42,.63),filter('lowpass',490)]);
    this.squeal=osc(harmonic(c,[.92,.18,.05]),1310,[filter('bandpass',1550,.8)]);
    this.ready=true;
  }
  _p(param,value,time,tc=.055){
    const last=this._last.get(param);
    if(last!==undefined&&Math.abs(value-last)<Math.max(.00010,Math.abs(last)*.0045))return;
    this._last.set(param,value);param.setTargetAtTime(value,time,tc);
  }
  _masterLevel(t){if(this.ready)this._p(this.master.gain,this.enabled&&this.active?this._volume*.77:0,t,.032);}
  setEnabled(value){this.enabled=!!value;if(this.ready)this._masterLevel(this.context.currentTime);return this.enabled;}
  setActive(value){this.active=!!value;if(this.ready)this._masterLevel(this.context.currentTime);}
  setVolume(value){this._volume=cap(nz(value,.9),0,1);if(this.ready)this._masterLevel(this.context.currentTime);}
  _hit(rough,intensity,t,rate=1){
    const c=this.context,s=c.createBufferSource(),g=c.createGain();
    s.buffer=rough?this._two:this._one;s.playbackRate.value=rate;g.gain.value=cap(intensity,0,1);
    s.connect(g).connect(this.cabin);s.onended=()=>{try{s.disconnect();g.disconnect();}catch{}};
    s.start(t);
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
    const ground=cap(nz(state.contact,state.grounded===false?0:1),0,1),ped=cap(nz(state.pedal,nz(input.pedal,1)),0,1),
      br=cap(nz(state.brake,nz(input.brake)),0,1),slip=cap(nz(state.slip),0,1);
    const surface=state.surface||'stone',rough={asphalt:.28,stone:.50,cobble:.82,stairs:1.06,wood:.51,brick:.65,gravel:.94}[surface]??.55;
    const m=state.crashed||state.finished?0:1;
    const speedRatio=cap(v/22.22,0,1.35); // 80 km/h reference scale, not a speed clamp.
    const gust=.91+.065*Math.sin(clock*1.17)+.034*Math.sin(clock*2.71+.7)+.022*Math.sin(clock*5.83+nz(state.s)*.05);
    this._p(this.wind,m*cap(speedRatio**1.32*1.03,0,1.15)*gust,t,.09);
    this._p(this.windLP.frequency,560+Math.min(1.25,speedRatio)*2800,t,.105);
    const headAngle=cap(Math.abs(nz(state.headYaw,nz(state.steer)))*.75,0,.45);
    this._p(this.windPressure,m*(speedRatio**1.72)*(.36+.09*Math.sin(clock*7.1))*gust,t,.08);
    this._p(this.windRush,m*(speedRatio**2.05)*(.31+headAngle*.12),t,.075);
    this._p(this.windRushLP.frequency,2200+speedRatio*2750,t,.11);
    this._p(this.tyre,m*ground*lo*(.12+.39*vm)*rough,t,.055);
    this._p(this.tyreLP.frequency,820+rough*1100+Math.min(1.2,vm)*940,t,.09);
    this._p(this.scrub,m*ground*lo*(.035+.31*br+.17*slip)*Math.min(1,vm+.16),t,.065);
    const coasting=1-ped*(1-cap((v-8)/4.4,0,1));
    this._p(this.ratchet.f,Math.max(30,24*v/2.18),t,.035);
    this._p(this.ratchet.a,m*lo*coasting*(.013+.058*Math.min(1.2,vm)),t,.070);
    this._p(this.chain.f,32+28*Math.min(1.2,v/7),t,.075);
    this._p(this.chain.a,m*ground*lo*ped*(1-cap((v-9)/5,0,1))*.067,t,.065);
    const pitch=cap(nz(state.treadSpacing,surface==='stairs'? .395:surface==='cobble'? .24:surface==='wood'? .18:.32),.15,1.1);
    const treadGain=surface==='stairs'?.195:surface==='cobble'?.061:surface==='wood'?.038:surface==='brick'?.029:.0;
    this._p(this.tread.f,Math.max(10,v/pitch),t,.026);
    this._p(this.tread.a,m*ground*lo*(.47+.53*Math.min(1.15,vm))*treadGain,t,.053);
    this._p(this.squeal.a,m*ground*lo*br*br*(.009+.016*slip),t,.072);
    this._p(this.squeal.f,1090+330*Math.sin(clock*2.41)+v*13,t,.11);
    const cr=cap(nz(state.crowd,.14),0,1),voices=.64+.24*Math.sin(clock*1.89)+.11*Math.sin(clock*3.97);
    this._p(this.crowd,.056*cr*voices,t,.27);this._p(this.crowdAir,.035*cr*(1.32-.55*voices),t,.25);
    this._p(this.echo.gain,numEcho(state.width),t,.16);
    if(this._land>=0&&state.lands>this._land)this._hit(false,cap(.105+nz(state.lastLandingSpeed)*.091,0,.92),t);
    if(this._crashes>=0&&state.crashes>this._crashes)this._hit(false,.88,t,.77);
    if(this._scrapes>=0&&state.scrapes>this._scrapes)this._hit(true,cap(.19+nz(state.impact)*.59,0,.74),t);
    this._land=nz(state.lands);this._crashes=nz(state.crashes);this._scrapes=nz(state.scrapes);
    const slot=Math.floor((clock+1.4)/6.8);
    if(cr>.73&&slot!==this._whistleSlot&&clock>3&&(slot%4===1||slot%6===4)){this._whistle(t,slot,.017);this._whistleSlot=slot;}
  }
  dispose(){
    this.active=false;for(const s of this._sources){try{s.stop();s.disconnect();}catch{}}
    this._sources=[];this._last.clear();if(this.ready){try{this.master.disconnect();}catch{}}
    if(this._owned&&this.context&&this.context.state!=='closed')this.context.close().catch(()=>{});
    this.context=null;this.ready=false;
  }
}
function numEcho(width){return .075+Math.max(0,1-cap(nz(width,5)/8,0,1))*.18;}
