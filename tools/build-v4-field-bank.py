#!/usr/bin/env python3
"""Build original edit of short CC0 bicycle field recordings. No recording is fetched by the game.
Input: directory of author/source IDs, public WAV or publicly licensed high-quality player MP3.
Output: one same-origin mono PCM/WAV sound bank, a cue table, and reproducible attribution.
Requires numpy/scipy/ffmpeg during authoring only. All content and credits are shipped locally.
"""
from pathlib import Path
import json,re,sys,hashlib,subprocess as sp,wave
import numpy as np
from scipy.signal import butter,sosfilt
root=Path(__file__).resolve().parents[1];src=Path(sys.argv[1]);out=root/'dist/assets/audio';doc=root/'docs/v4-qa/audio';out.mkdir(parents=True,exist_ok=True);doc.mkdir(exist_ok=True,parents=True)
native=24000
sources={
 '1282':['Joseph Sardin','Bike on a road (MTB)','https://bigsoundbank.com/bike-on-a-road-mtb-s1282.html'],
 '1284':['Joseph Sardin','Bike on gravel (MTB) #1','https://bigsoundbank.com/bike-on-gravel-mtb-1-s1284.html'],
 '0140':['Joseph Sardin','Bicycle Rear Wheel','https://bigsoundbank.com/bicycle-rear-wheel-s0140.html'],
 '1087':['Joseph Sardin','Bike Brake #1','https://bigsoundbank.com/bike-brake-1-s1087.html'],
 '494321':['stib','disc brake.wav','https://freesound.org/people/stib/sounds/494321/'],
 '340183':['KevinDuffy1234','Brake_Gravel_High_Speed_OS.wav','https://freesound.org/people/KevinDuffy1234/sounds/340183/'],
 '267918':['ChemiCatz','bike_thumps_front.wav','https://freesound.org/people/ChemiCatz/sounds/267918/'],
 '267916':['ChemiCatz','bike_thump3.wav','https://freesound.org/people/ChemiCatz/sounds/267916/'],
 '267919':['ChemiCatz','bike_thump.wav','https://freesound.org/people/ChemiCatz/sounds/267919/'],
 '267920':['ChemiCatz','bike_thump2.wav','https://freesound.org/people/ChemiCatz/sounds/267920/']}
# cue, source, true source offset/length, optional loop crosslap, high-pass, low-pass, target RMS, peak ceiling
rows=[
 ('asphalt','1282',23.52,2.62,.18,105,4300,.175,.66),('loose','1284',8.90,3.24,.24,170,5700,.190,.84),
 ('hub','0140',11.4,1.52,.12,430,7600,.146,.62),('disc','494321',1.105,1.21,.10,235,5200,.208,.86),
 ('brakeBite','1087',.232,.89,.095,650,4900,.200,.71),('skid','340183',9.64,1.53,.115,320,6400,.21,.82),
 ('front0','267918',.151,.112,0,78,3950,.192,.84),('front1','267918',3.828,.131,0,87,4250,.192,.84),
 ('front2','267918',7.895,.129,0,85,3950,.192,.84),('front3','267918',10.690,.155,0,90,3800,.192,.84),
 ('rear0','267916',.294,.123,0,55,2500,.205,.84),('rear1','267919',.308,.132,0,53,2650,.205,.84),
 ('rear2','267918',3.828,.14,0,48,2300,.205,.84),('rear3','267918',10.69,.144,0,48,2620,.205,.84),
 # The closer, drier drop gives the preferred landing transient. Preserve its natural suspension/frame decay.
 ('land0','267916',.292,.396,0,39,6100,.223,.91),('land1','267919',.147,.475,0,39,6100,.231,.92),
 # Two high-passed *actual residual bike rattles after a landing*, not an isolated sample falsely labeled as a chain.
 ('rattle0','267920',.323,.077,0,530,5900,.164,.76),('rattle1','267920',.467,.095,0,630,5600,.164,.76)]
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
recordings={};evidence=[]
for k,(a,title,url) in sources.items():
 isbs='bigsoundbank' in url; f=src/(k+('.wav' if isbs else '.mp3'));direct='https://bigsoundbank.com/UPLOAD/bwf-en/'+k+'.wav' if isbs else 'https://cdn.freesound.org/previews/'+k[:3]+'/'+k+'_'+{'stib':'470543','ChemiCatz':'59530','KevinDuffy1234':'5769530'}[a]+'-hq.mp3'
 recordings[k]=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',str(f),'-ac','1','-ar',str(native),'-f','f32le','-']),'<f4')
 evidence.append(dict(id=k,title=title,author=a,source=url,download=direct,version='Author lossless BWF WAV' if isbs else 'Public HQ MP3 player version; no API or original-download endpoint used',license='CC0 1.0 Universal',licenseURL='https://creativecommons.org/publicdomain/zero/1.0/',sourceSha256=sha(f)))
parts=[];cues={};meta=[];pos=0
for k,s,st,d,xf,hp,lp,target,limit in rows:
 n=round(d*native);start=round(st*native);fade=round(xf*native);pre=round(.04*native);raw=recordings[s][start-pre:start+n];
 fil=sosfilt(butter(2,[hp,lp],btype='bandpass',fs=native,output='sos'),raw)[pre:];assert len(fil)==n
 if fade: # rotate circular splice: final natural sample followed immediately by original next sample. Never concatenate two hard edges.
  t=(np.arange(fade)+.5)/fade;f=.5-.5*np.cos(np.pi*t);x=fil[:n-fade].copy();x[:fade]=fil[n-fade:]*(1-f)+fil[:fade]*f
 else:
  x=fil.copy();a=round(native*.0027);b=round(native*.024);x[:a]*=.5-.5*np.cos(np.arange(a)*np.pi/a);x[-b:]*=(.5-.5*np.cos(np.arange(b,0,-1)*np.pi/b))
 # Gentle fixed saturation only to tame occasional overload. Normalise measured RMS, retain envelope and natural dynamics.
 norm=target/max(1e-8,np.sqrt(np.mean(x*x)));x=limit*np.tanh(x*norm/limit)
 if not fade:x[0]=x[-1]=0
 q=np.round(x*32767).astype('<i2');parts.append(q);cues[k]=[pos,len(q)];pos+=len(q);parts.append(np.zeros(64,'<i2'));pos+=64
 meta.append(dict(cue=k,recording=s,inputStartSeconds=st,inputLengthSeconds=d,loopCrosslapSeconds=xf,eqHz=[hp,lp],rms=float(np.sqrt((x*x).mean())),peak=float(abs(x).max()),storedFrames=len(q)))
track=out/'mtb-field-bank.wav'
with wave.open(str(track),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(native);w.writeframes(np.concatenate(parts).tobytes())
su=sha(track);cued=out/'mtb-field-cues.js';cued.write_text('// Generated by tools/build-v4-field-bank.py. Frame offsets at 24000 Hz, never decoder timestamps.\nexport const FIELD_SR='+str(native)+';\nexport const FIELD_HASH='+json.dumps(su)+';\nexport const FIELD_FRAMES='+str(pos)+';\nexport const FIELD_CUES='+json.dumps(cues,separators=(',',':'))+';\n')
report={'license':'CC0 1.0','sampleRate':native,'format':'Mono PCM16 little endian; playback mixed into the stereo game graph','lengthSeconds':pos/native,'bytes':track.stat().st_size,'sha256':su,'sources':evidence,'edits':meta}
(out/'CREDITS.json').write_text(json.dumps(report,indent=2)+'\n')
credits=['# Field-recorded bicycle effects','',f'All {len(sources)} source recordings used in this edit are released under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). The audio sprite is a downstream edit; the original authors did not create or endorse the game.','']
for v in evidence:credits.append(f'* [{v["title"]}]({v["source"]}) — {v["author"]}. {v["version"]}.')
credits+=['','Author BWF/WAV and compressed CC0 player recordings were selected, trimmed, filtered, mono folded, downsampled to 24 kHz, smoothed/cross-lapped and normalised. Native ground texture and shared axle shots are tied to live physics. Rattle tails are recorded bicycle hardware after an impact, not claimed as isolated chain or damper stems. The shock-seal motion, brake lever movement, air and crowd detail remain procedurally generated. No sign-in, app API, payment or outside hotlink is required.','',
'Freesound’s maintainer [clarifies that its high-quality player encodes can be downloaded instead of signed-in originals](https://groups.google.com/g/freesound-api/c/8qQyjHQ8H4g). Its original high-resolution masters were not accessed. BigSoundBank [licenses](https://bigsoundbank.com/licenses.html) permit edits and redistribution in a game without an account. Exact source URLs, file types/checksums, time crops and filtering are in [CREDITS.json](./CREDITS.json).']
(out/'CREDITS.md').write_text('\n'.join(credits)+'\n')
print('Field bank:',report['bytes'],report['lengthSeconds'],su);print([(q['cue'],round(q['rms'],3)) for q in meta])
