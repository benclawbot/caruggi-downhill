#!/usr/bin/env python3
"""Make a labeled comparison from existing native actual-model frames, without retouching."""
import json,sys,hashlib,math
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
r=Path(__file__).resolve().parents[2];m=r/'docs/v4-qa'
def font(n,b=False):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',n)
def read(d):return json.loads((m/d/'egl-stats.json').read_text())
def sh(p):return hashlib.sha256(p.read_bytes()).hexdigest()
a,b=read('inspection-v3'),read('inspection-v4');ai={v['s']:v for v in a['reports']};bi={v['s']:v for v in b['reports']}
assert a['modelStudy'] and b['modelStudy'] and a['inspectionViews']==b['inspectionViews'];poses={}
for s,x in ai.items():
 y=bi[s];v=max(abs(l-h) for key in ('worldCameraPosition','worldYawPitchRollRad') for l,h in zip(x[key],y[key]));assert v<1e-8 and x['worldFovY']==y['worldFovY'] and not(x['shaderIssues'] or y['shaderIssues'] or x['errors'] or y['errors']);poses[str(s)]={'cameraError':v,'fov':y['worldFovY'],'article':a['inspectionViews'][str(s)]['name']}
W=1120;H=1009;im=Image.new('RGB',(W,H),'#152126');c=ImageDraw.Draw(im);c.text((20,16),'V3 → V4  /  BUILDINGS FROM THE OTHER SIDE',font=font(29,True),fill='#f1f5f2');c.text((20,59),'Actual geometry from both releases, isolated to show the shell. Identical cameras, lighting and materials.',font=font(16),fill='#bdcdc8');c.text((22,99),'BEFORE  /  V3',fill='#e4b279',font=font(17,True));c.text((573,99),'AFTER  /  V4',fill='#e4b279',font=font(17,True))
for row,(s,label,desc) in enumerate([(1198.2,'ROSE ARCH  /  End-on at 1,198 m','A single wall behind the entrance becomes a solid side, back and tiled roof.'),(2199,'FINISH HOUSES  /  Above the final street','The pale green end house no longer has an open wedge alongside the pitched roof.'),(872.7,'HAIRPIN PARCEL  /  Rear corner at 873 m','The roof closes around the tight street curve instead of folding across its own wall.')]):
 y=137+row*281;pa=Image.open(m/'inspection-v3'/(ai[s]['tag']+'.jpg'));pb=Image.open(m/'inspection-v4'/(bi[s]['tag']+'.jpg'))
 # Use identical rectangles for both releases. Cars, phone UI and crowd are not the subject here.
 rect={1198.2:(200,35,875,635),2199:(130,8,990,652),872.7:(135,65,955,655)}[s]
 for j,sr in enumerate([pa,pb]):
  sr=sr.crop(rect);sr.thumbnail((538,200),Image.Resampling.LANCZOS);x=20+j*551;x0=x+(538-sr.width)//2;c.rectangle((x,y,x+538,y+200),fill='#a2b2bd');im.paste(sr,(x0,y))
 c.text((20,y+209),label,font=font(18,True),fill='#edf3f0');c.text((20,y+237),desc,font=font(15),fill='#bdccc8')
c.text((20,986),'Not regular riding views. Unmodified rider views and data are linked in the V4 verification notes.',font=font(13),fill='#a5b7b1');im.save(m/'closed-shells-comparison.jpg',quality=93)
h1,h2=read('hand-landscape'),read('hand-portrait');rd=read('riding')
suites={};visual=lambda src:{k:v for k,v in src.items() if k not in ('audio.js','main.js','js/tilt-input.js')};source=visual(b['productionSources'])
for name,z in (('riding',rd),('hand-landscape',h1),('hand-portrait',h2),('inspection-v4',b),('hero',read('hero'))):
 assert z['materialStatus']['errors']==[] and visual(z['productionSources'])==source and all(not q['errors'] and not q['shaderIssues'] for q in z['reports']);assert all(sh(r/'dist'/x)==v for x,v in source.items())
 suites[name]={'views':len(z['reports']),'size':z['viewport'],'mapsLoaded':z['loadedImages'],'profile':z['artTextureProfile'],'shaderStages':z['reports'][-1]['shaders'],'programs':z['reports'][-1]['programs'],'draws':z['reports'][-1]['draws']}
for name in ('hand-landscape','hand-portrait'):
 q=m/name
 assert sh(q/'brake-open.jpg')==sh(q/'brake-reopen.jpg'),name+' did not return to original pose'
 assert sh(q/'brake-partial.jpg')==sh(q/'brake-release.jpg'),name+' path-dependent deformation'
 assert sh(q/'brake-open.jpg')!=sh(q/'brake-closed.jpg')
res={'visualSources':source,'pose':poses,'suites':suites,'handRender':{'closedLeverDegrees':round(h1['reports'][3]['brake']['bladeAngleDeg'],3),'fixedCameraOpenReleaseIdenticalJPEG':True,'matchingPartialDuringSqueezeAndReleaseIdenticalJPEG':True,'matchedRigStudyPressure':[v['brake']['displayed'] for v in h1['reports']]},'note':'Controlled rig and isolated architectural evidence are distinct from the ten rows in riding/. No physical GPU handset or real-world track survey is implied.'};(m/'render-checks.json').write_text(json.dumps(res,indent=2)+'\n');print(json.dumps(suites))
