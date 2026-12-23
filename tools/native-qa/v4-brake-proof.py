#!/usr/bin/env python3
"""Frame-accurate actual gameplay + synchronized app audio. Only crops/telemetry are editorial."""
from pathlib import Path
import sys,json,subprocess,hashlib,math
from PIL import Image, ImageDraw, ImageFont
root=Path(__file__).resolve().parents[2]
def font(size,bold=False):
 for f in [root/'dist/assets/fonts'/('barlow-condensed-bold.ttf' if bold else 'dm-mono-medium.ttf'),Path('/usr/share/fonts/truetype/dejavu')/('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf')]:
  if f.exists():return ImageFont.truetype(str(f),size)
 return ImageFont.load_default(size=size)
def crop_hand(im,points,i,width,height):
 # Anchor on the fixed grip knuckle and hinge, not on the moving fingertip.
 p=points[i];ratio=im.width/1024;cx=.62*p[0][0]+.38*p[4][0];cy=.33*p[0][1]+.67*p[4][1]-12.0*ratio
 w=182*ratio;h=w*height/width
 left=max(0,min(im.width-w,cx-w*.5));top=max(0,min(im.height-h,cy-h*.51))
 return im.crop((round(left),round(top),round(left+w),round(top+h))).resize((width,height),Image.Resampling.LANCZOS)
def proof(d,out):
 j=json.loads((d/'egl-stats.json').read_text());rows=j['reports'];fps=24;assert j['proofPilot']['name']=='brakeTrace' and all(abs(r['brake']['pressure']-r['brake']['displayed'])<.00015 and not r['errors'] and not r['shaderIssues'] for r in rows)
 for f,v in j['productionSources'].items():
  if f not in ('audio.js','main.js','js/tilt-input.js'):assert hashlib.sha256((root/'dist'/f).read_bytes()).hexdigest()==v,('picture source changed',f)
 wav=d/'v4-brake.wav';a=json.loads(subprocess.check_output(['node',str(root/'tools/native-qa/ride-audio.mjs'),str(d/'egl-stats.json'),str(wav),str(fps)],text=True))
 W,H=960,720;fg='#eef3f2';mute='#b1c3c1';acc='#ffb751';small=font(13);medium=font(16,True)
 args=['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(fps),'-i','pipe:0','-i',str(wav),'-map','0:v','-map','1:a','-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p','-threads','3','-crf','19','-c:a','aac','-b:a','144k','-movflags','+faststart','-shortest',str(out)]
 enc=subprocess.Popen(args,stdin=subprocess.PIPE);frame_indices=[0,17,26,39,50,63,86,99]
 for k,r in enumerate(rows):
  im=Image.open(d/(r['tag']+'.jpg')).convert('RGB');base=Image.new('RGB',(W,H),'#141c1e');base.paste(im.resize((W,540),Image.Resampling.LANCZOS),(0,0));paint=ImageDraw.Draw(base);buttons=r['brake'];v=buttons['pressure'];sx=round(v*125)
  paint.rectangle((10,11,352,41),fill='#172124');paint.text((20,17),'CARUGGI  /  BRAKE TEST',font=medium,fill=fg);paint.text((245,18),f"{round(r['speedMps']*3.6):02} KM/H",font=medium,fill=fg)
  for i in range(2):
   base.paste(crop_hand(im,buttons['handPixels'],i,371,138),(10+580*i,550));paint.text((11+i*580,693),('LEFT' if not i else 'RIGHT')+' INDEX  ·  SAME FRAME',font=small,fill=mute)
  paint.text((402,574),'BRAKE PRESSURE',font=small,fill=mute);paint.text((402,595),f'{round(v*100):02}%',font=font(27,True),fill=fg)
  paint.rectangle((402,641,527,647),fill='#354245');paint.rectangle((402,641,402+sx,647),fill=acc)
  paint.text((402,657),f"LEVER {buttons['bladeAngleDeg']:04.1f}°",font=small,fill=mute)
  enc.stdin.write(base.tobytes())
 enc.stdin.close();assert enc.wait()==0
 probe=json.loads(subprocess.check_output(['ffprobe','-loglevel','error','-show_format','-show_streams','-of','json',str(out)]));vr,ar=probe['streams'];assert int(vr['nb_frames'])==len(rows) and abs(float(vr['duration'])-len(rows)/fps)<.02 and ar['channels']==2
 subprocess.run(['ffmpeg','-loglevel','error','-i',str(out),'-f','null','-'],check=True)
 result={'output':out.name,'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'bytes':out.stat().st_size,'frames':len(rows),'seconds':len(rows)/fps,'fps':fps,'sourceCaptureSize':j['viewport'],'deliverySize':[W,H],'render':j['driver']['driver'],'inputSource':'BikePhysics using real steering and an explicit series of analog/digital brake inputs at 780m; no changed state/position','simulationSpanMetres':[round(r['simulationStation'],2) for r in [rows[0],rows[-1]]],'speedRangeKmh':[round(f([r['speedMps']*3.6 for r in rows]),1) for f in [min,max]],'commands':list(dict.fromkeys(r['brake']['input'] for r in rows)),'rangePressure':[min(r['brake']['pressure'] for r in rows),max(r['brake']['pressure'] for r in rows)],'audio':a,'audioSourceSha256':hashlib.sha256((root/'dist/audio.js').read_bytes()).hexdigest(),'sourceHashes':{k:v for k,v in j['productionSources'].items() if k not in ('audio.js','main.js','js/tilt-input.js')},'notes':'Upper panel is an actual native game frame. Lower views are magnified crops of that same frame, not independently animated. Audio is the shipped RideAudio graph: each visual frame was checked against replayed bike distance, pressure and speed. EGL software testing, not a physical phone recording.'}
 out.with_suffix('.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items() if k not in ['sourceHashes','notes']}))
def study(d,dp,out):
 im=Image.new('RGB',(1000,692),'#152023');draw=ImageDraw.Draw(im);t=font(22,True);m=font(15);w=font(15,True)
 draw.text((18,16),'V4  /  ONE-FINGER BRAKING',font=t,fill='#f1f4f1');draw.text((18,48),'Actual game meshes at the same riding pose. Fixed hinge; the support fingers stay on the grips.',font=m,fill='#bccbc8')
 for row,base in enumerate([d,dp]):
  j=json.loads((base/'egl-stats.json').read_text());assert j['brakeStudy'];rows=j['reports'];assert all(not r['errors'] and not r['shaderIssues'] for r in rows)
  y=89+row*295;full=Image.open(base/'brake-open.jpg');xl=(16,338,664);bs=(299,302,302)
  draw.text((16,y-4),'LANDSCAPE / FULL MATERIALS' if row==0 else 'PORTRAIT / COMPACT MATERIALS',font=w,fill='#f2bb65')
  for col,(r,name) in enumerate(zip([rows[0],rows[2],rows[3]],['OPEN  /  0%','LOADED  /  72%','CLOSED  /  100%'])):
   frame=Image.open(base/(r['tag']+'.jpg'));x=xl[col];wid=bs[col]
   for f in range(2):
    tile=crop_hand(frame,r['brake']['handPixels'],f,wid,100);im.paste(tile,(x,y+25+100*f))
   draw.text((x,y+236),name,font=w,fill='#eef1ec')
 draw.text((16,663),'Top row of each pair: left glove. Bottom: right glove. No retouching or source-video imagery.',font=m,fill='#b2c0bc');im.save(out,quality=94)
if __name__=='__main__':
 if sys.argv[1]=='study':study(*map(Path,sys.argv[2:]))
 else:proof(*map(Path,sys.argv[1:]))
