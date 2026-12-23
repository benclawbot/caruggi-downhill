#!/usr/bin/env python3
"""Assemble V3, synthetic V4 and recorded V4 native game auditions on identical control replay."""
import json,re,subprocess as sp,sys,hashlib
from pathlib import Path
root=Path(__file__).resolve().parents[1];S=Path(sys.argv[1]);O=Path(sys.argv[2]) if len(sys.argv)>2 else root/'docs/v4-qa/audio';O.mkdir(parents=True,exist_ok=True)
fs=[S/'v3-before.wav',S/'v4-after.wav']
def measure(f):
 d=sp.run(['ffmpeg','-hide_banner','-i',str(f),'-af','loudnorm=I=-19:TP=-1.5:print_format=json','-f','null','-'],capture_output=True,check=True,text=True).stderr
 return json.loads(d[d.rfind('{'):d.rfind('}')+1])
raw=[measure(f) for f in fs];target=min([-19.0]+[float(v['input_i'])-float(v['input_tp'])-1.5 for v in raw]);g=[target-float(v['input_i']) for v in raw]
common=['-ar','48000','-ac','2','-c:a','libmp3lame','-b:a','192k','-metadata','artist=Caruggi Downhill']
f1=O/'v3-v4-bike-foley-comparison.mp3';f2=O/'v4-bike-foley.mp3'
sp.run(['ffmpeg','-y','-loglevel','error','-i',str(fs[0]),'-i',str(fs[1]),'-filter_complex',f'[0:a]volume={g[0]}dB[A];[1:a]volume={g[1]}dB[B];anullsrc=r=48000:cl=stereo:d=.72[P];[A][P][B]concat=n=3:v=0:a=1[st]'.replace('d=.72','d=0.72'),'-map','[st]',*common,'-metadata','title=Caruggi Downhill | V3 then V4',str(f1)],check=True)
sp.run(['ffmpeg','-y','-loglevel','error','-i',str(fs[1]),'-af',f'volume={g[1]}dB',*common,'-metadata','title=Caruggi Downhill | V4 bicycle sound',str(f2)],check=True)
# Direct answer to the follow-up: identical V4 physics, first procedural fallback, then the field bank.
synth=S/'v4-synth.wav';sw=measure(synth);g2=target-float(sw['input_i'])
f3=O/'v4-synthetic-vs-recordings.mp3'
filters=f'[0:a]volume={g2}dB[A];[1:a]volume={g[1]}dB[B];anullsrc=r=48000:cl=stereo:d=0.72[P];[A][P][B]concat=n=3:v=0:a=1[st]'
sp.run(['ffmpeg','-y','-loglevel','error','-i',str(synth),'-i',str(fs[1]),'-filter_complex',filters,'-map','[st]',*common,'-metadata','title=Caruggi Downhill | synthetic then field-recorded','-metadata','comment=Identical V4 physics, controls and times; field audio starts at 7.065 s',str(f3)],check=True)
def stream(f):return json.loads(sp.check_output(['ffprobe','-v','error','-select_streams','a','-show_entries','stream=codec_name,sample_rate,channels,duration','-of','json',str(f)]))['streams'][0]
meta={'source':'The V3 graph, V4 procedural fallback and field-recorded V4 graph are driven by the same actual run. Excerpt 1 = brake on stairs; excerpt 2 = approach, takeoff, air, touchdown. 11 ms cut fades; constant gain applied to each entire A/B half and no compression in the comparison mix.','targetForEachHalfLUFS':target,'gainDBByHalf':g,'beforeRaw':raw[0],'afterRaw':raw[1],'syntheticVsRecordings':{'file':f3.name,'syntheticRMSMatchedGainDB':g2,'syntheticRaw':sw,'synthetic':[0,6.345],'field':[7.065,13.410]},'sectionsSec':{'V3':[0,6.345],'gap':[6.345,7.065],'V4':[7.065,13.410]},'files':{}}
for f in [f1,f2,f3]:
 q=measure(f);meta['files'][f.name]={**stream(f),'decoded_iLUFS':q['input_i'],'decoded_truePeakDBTP':q['input_tp'],'sha256':hashlib.sha256(f.read_bytes()).hexdigest()};assert float(q['input_tp'])<-.8
(O/'audition.json').write_text(json.dumps(meta,indent=2)+'\n');print(meta['files'])
