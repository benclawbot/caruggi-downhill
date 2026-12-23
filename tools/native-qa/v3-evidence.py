#!/usr/bin/env python3
"""Compare the two real versions, no creative edits and no change to either runtime."""
from pathlib import Path
import json, hashlib, math
import numpy as np
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parents[2];d=root/'docs/v3-qa'
def data(f):return json.loads(f.read_text())
def lab(rgb):
 a=np.asarray(rgb,float)/255;v=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
 xyz=v@np.array([[.4124564,.3575761,.1804375],[.2126729,.7151522,.0721750],[.0193339,.1191920,.9503041]]).T;v=xyz/np.array([.95047,1,1.08883]);e=216/24389;f=np.where(v>e,np.cbrt(v),(24389/27*v+16)/116)
 return np.stack([116*f[:,:,1]-16,500*(f[:,:,0]-f[:,:,1]),200*(f[:,:,1]-f[:,:,2])],axis=-1)
def pixels(im,box):
 w,h=im.size;return im.crop(tuple(int(v*(w if i%2==0 else h)) for i,v in enumerate(box)))
def photo(p,s):return Image.open(d/p/('egl-'+str(s).zfill(4).replace('.','p')+'.jpg')).convert('RGB')
old=data(d/'before/egl-stats.json');new=data(d/'after/egl-stats.json');probes={};measure={}
r1={r['s']:r for r in old['reports']};r2={r['s']:r for r in new['reports']};assert set(r1)==set(r2)
for s,(box,title) in {
 435:((.26,.53,.84,.77),'dark timber bank'),
 735:((.31,.51,.76,.72),'wooden course construction'),
 790:((.02,.10,.35,.49),'near residential facade'),
 1194.5:((.74,.12,.99,.54),'rose arch facade'),
 1318:((.13,.59,.82,.78),'near road surface'),
 1585:((.01,.10,.35,.50),'residential stairs, frontage'),
 1710:((.38,.48,.62,.68),'light wood deck'),
 2142:((.67,.05,.98,.51),'finish street facade'),
}.items():
 A=pixels(photo('before',s),box);B=pixels(photo('after',s),box);a=lab(A);b=lab(B);rgb=np.asarray(B)
 measure[str(s)]={'subject':title,'normalizedRoi':box,'meanLightnessBefore':round(a[:,:,0].mean(),2),'meanLightnessAfter':round(b[:,:,0].mean(),2),'meanChromaBefore':round(np.linalg.norm(a[:,:,1:],axis=2).mean(),2),'meanChromaAfter':round(np.linalg.norm(b[:,:,1:],axis=2).mean(),2),'meanPixelDeltaE76':round(np.linalg.norm(a-b,axis=2).mean(),2),'whiteClippedFraction':round(np.mean(np.all(rgb>252,axis=2)),7),'blackClippedFraction':round(np.mean(np.all(rgb<2,axis=2)),7)}
 assert measure[str(s)]['whiteClippedFraction']<.05
for s in r1:
 a=r1[s];b=r2[s];diff=max(abs(x-y) for k in ['worldCameraPosition','worldYawPitchRollRad'] for x,y in zip(a[k],b[k]));assert diff<1e-9 and abs(a['worldFovY']-b['worldFovY'])<1e-9 and abs(a['speedMps']-b['speedMps'])<1e-10
 probes[str(s)]=dict(xyzYawPitchRollMaxError=round(diff,10),kmh=round(b['speedMps']*3.6,2))
suites={}
for name in ['after','portrait','hero']:
 j=data(d/name/'egl-stats.json');h=j['productionSources'];assert h==new['productionSources'] and all(hashlib.sha256((root/'dist'/f).read_bytes()).hexdigest()==x for f,x in h.items());r=j['reports'];assert all(not z['errors'] and not z['shaderIssues'] for z in r);assert not j['materialStatus']['errors'];assert j['materialStatus']['profile']==('compact' if name=='portrait' else 'full')
 suites[name]={'views':len(r),'nativeDraws':r[-1]['draws'],'shaderStages':r[-1]['shaders'],'programs':r[-1]['programs'],'mapsLoaded':j['loadedImages'],'profile':j['materialStatus']['profile'],'viewport':j['viewport']}
(d/'comparison-metrics.json').write_text(json.dumps({'baseline':'approved V2; identical real rider simulation, on-road pose, viewport and FOV for both','suites':suites,'pairedCameraChecks':probes,'visualRegions':measure,'limits':'Colour metrics are screen-space samples after game lighting and JPEG, not paint specifications or perceptual success scores.'},indent=2)+'\n')
def font(size,bold=False):return ImageFont.truetype(str(root/'dist/assets/fonts'/('barlow-condensed-bold.ttf' if bold else 'dm-mono.ttf')),size)
def sheet(title,sub,rows,path,crop=False):
 margin=24;W=1184;gap=12;tw=(W-margin*2-gap)//2;th=round(tw*(.47 if crop else 9/16));H=112+len(rows)*(th+44)+16;im=Image.new('RGB',(W,H),(25,32,31));dr=ImageDraw.Draw(im)
 dr.text((margin,13),title,font=font(39,True),fill=(246,236,217),anchor='lt');dr.text((margin,60),sub,font=font(15),fill=(194,202,192),anchor='lt')
 for j,(s,label,box) in enumerate(rows):
  y=105+j*(th+44)
  for i,name in enumerate(['before','after']):
   x=margin+i*(tw+gap);img=photo(name,s);img=pixels(img,box) if box else img
   # Same pixel crop from each measured frame. Letterbox if aspect differs, never stretch.
   img.thumbnail((tw,th),Image.Resampling.LANCZOS);im.paste(img,(x+(tw-img.width)//2,y+(th-img.height)//2));dr.text((x,y+th+8),('V2  /  ' if not i else 'V3  /  ')+label,font=font(17),fill=(246,231,207),anchor='lt')
 im.save(path,'JPEG',quality=88,subsampling=0,optimize=True)
sheet('CARUGGI DOWNHILL  /  V2 AND V3','Same player, simulation time, camera, road station and field of view. No reference-video frames.',[(790,'Residential facades · 790 m',None),(435,'Dark timber bank · 435 m',None),(1318,'Road repairs + curb · 1,318 m',None),(2142,'Zecca finish street · 2,142 m',None)],d/'side-by-side.jpg')
sheet('ROAD AND RAMP MATERIALS','Identical crops of actual game frames. Unsharpened; nothing has been painted onto either version.',[(435,'Pratone timber',(.14,.45,.91,.83)),(1318,'Repaired street',(.12,.40,.88,.78)),(1194.5,'Brick stair approach',(.27,.43,.89,.74)),(1710,'Piazza ramp',(.32,.43,.67,.65))],d/'surface-crops.jpg',True)
print(json.dumps(suites,indent=2));print(json.dumps(measure,indent=2))
