#!/usr/bin/env python3
"""Assemble four genuine, synchronized gameplay excerpts. No source-video footage, interpolation, speed ramp, music or canned effects."""
from pathlib import Path
import os,sys,subprocess,json,hashlib
root=Path(__file__).resolve().parents[2]; d=Path(sys.argv[1]).resolve(); out=Path(sys.argv[2]).resolve()
shots=[('facades','Residential street'),('fast','Fast brick descent'),('bank','Pratone timber bank'),('lane','The pink arch and drain')]
fps=24
def tm(t): cs=round(t*100);return f'{cs//360000}:{cs//6000%60:02}:{cs//100%60:02}.{cs%100:02}'
def run(a,**kw):return subprocess.run(a,check=True,**kw)
header='''[Script Info]
ScriptType: v4.00+
PlayResX: 960
PlayResY: 540
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Caption,Barlow Condensed,22,&H00F8F3E9,&H00FFFFFF,&H60252524,&H60252524,1,0,0,0,100,100,1,0,3,2,0,7,17,17,14,1
Style: Speed,DM Mono,19,&H00FFFFFF,&H00FFFFFF,&H60252524,&H60252524,0,0,0,0,100,100,0,0,3,2,0,9,17,17,14,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
'''
info=[];args=['ffmpeg','-y','-loglevel','error','-filter_complex_threads','2'];filters=[];timeline={};allSources=None
for i,(key,title) in enumerate(shots):
 folder=d/key;stats=folder/'egl-stats.json';j=json.loads(stats.read_text());rows=j['reports'];n=len(rows);dur=n/fps
 if any(r['errors'] or r['shaderIssues'] for r in rows) or len(list(folder.glob('frame-*.jpg')))!=n:raise ValueError('incomplete or errored native video '+key)
 if any(r['pose']!='simulation' for r in rows) or not all(abs(rows[k+1]['clock']-rows[k]['clock']-1/fps)<.011 for k in range(n-1)):raise ValueError('unsynchronized replay '+key)
 if allSources is None:allSources=j['productionSources']
 if allSources!=j['productionSources']:raise ValueError('game revisions differ across shots')
 wav=folder/'game.wav';data=json.loads(subprocess.check_output(['node',str(root/'tools/native-qa/ride-audio.mjs'),str(stats),str(wav),str(fps)],text=True))
 spe=[r['speedMps']*3.6 for r in rows]; ass=folder/'telemetry.ass';lines=[f'Dialogue: 0,{tm(0)},{tm(dur)},Caption,,0,0,0,,{title.upper()}']
 for k in range(0,n,4):
  kmh=round(spe[k]);lines.append(f'Dialogue: 0,{tm(k/fps)},{tm(min(k+4,n)/fps)},Speed,,0,0,0,,{kmh} KM/H')
 ass.write_text(header+'\n'.join(lines)+'\n');args+=['-framerate',str(fps),'-i',str(folder/'frame-%04d.jpg'),'-i',str(wav)]
 # Native test frames have full-range sRGB JPEG RGB signal; distribute standard limited-range H.264 video.
 filters.append(f"[{i*2}:v]scale=out_color_matrix=bt709:in_range=full:out_range=limited,format=yuv420p,setsar=1,ass='{ass}':fontsdir='{root/'dist/assets/fonts'}'[v{i}]")
 filters.append(f"[{i*2+1}:a]afade=t=in:st=0:d=0.012,afade=t=out:st={dur-.012:.5f}:d=0.012[a{i}]")
 info.append(dict(name=title,frames=n,seconds=dur,firstStation=rows[0]['simulationStation'],lastStation=rows[-1]['simulationStation'],minKmh=round(min(spe),1),maxKmh=round(max(spe),1),airborneFrames=sum(not r['grounded'] for r in rows),nativeDrawCalls=rows[-1]['draws'],nonzeroShutter=sum(r['shutter']>0 for r in rows),audioPeak=round(data['peak'],4),audioRMS=round(data['rms'],4)))
filters.append(''.join(f'[v{i}][a{i}]' for i in range(len(shots)))+f'concat=n={len(shots)}:v=1:a=1[v][a]')
args+=['-filter_complex',';'.join(filters),'-map','[v]','-map','[a]','-c:v','libx264','-threads','3','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709','-g','48','-c:a','aac','-b:a','144k','-movflags','+faststart',str(out)]
run(args);probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(out)]))
v=next(s for s in probe['streams'] if s['codec_type']=='video');a=next(s for s in probe['streams'] if s['codec_type']=='audio');assert int(v['nb_frames'])==sum(k['frames'] for k in info);assert abs(float(v['duration'])-sum(k['seconds'] for k in info))<.02;assert int(a['channels'])==2
# Decode all muxed frames, plus stereo RMS test done upstream by live-game graph.
run(['ffmpeg','-v','error','-threads','2','-i',str(out),'-f','null','-']); result=dict(samples=info,sourceHashes=allSources,previewFile=out.name,sha256=hashlib.sha256(out.read_bytes()).hexdigest(),bytes=out.stat().st_size,frames=int(v['nb_frames']),fps=v['r_frame_rate'],duration=float(v['duration']),video=[v['width'],v['height'],v['codec_name']],audio=[a['codec_name'],a['sample_rate'],a['channels']],notes='Real fixed-step game and original RideAudio graph. Four short excerpts with cuts, no reference-video frames/audio or speed ramp. Speed labels sampled from actual simulation, not game HUD. Offline native EGL render is not phone performance.')
out.with_suffix('.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result['samples']))
