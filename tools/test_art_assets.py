#!/usr/bin/env python3
"""Offline regression: image decoding, repeat seams, normalized tangents, licensed sources, silhouettes."""
from pathlib import Path
import json
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parents[1];p=root/'dist/assets/materials';m=json.loads((p/'manifest.json').read_text());out={'materials':{},'atlases':{}}
for k,r in m['materials'].items():
 assert min(r['repeatMeters'])>.03
 for i,layer in enumerate(('albedo','normal','roughness')):
  assert Path(r[layer]).name==r[layer] and not r[layer].startswith('.')
  im=Image.open(p/r[layer]);im.load();assert im.size==(r['resolution'][i],)*2 and im.mode==('L' if layer=='roughness' else 'RGB')
  assert not(im.width&(im.width-1))
 a=np.asarray(Image.open(p/r['albedo']),np.float32);n=np.asarray(Image.open(p/r['normal']),np.float32)/127.5-1
 seam=[float(np.abs(a[:,0]-a[:,-1]).mean()),float(np.abs(a[0]-a[-1]).mean())];assert max(seam)<4,(k,seam)
 er=float(np.mean(np.abs(np.sqrt(np.sum(n*n,axis=2))-1)));assert er<.069 and np.quantile(n[...,2],.01)>.08,(k,er)
 assert np.mean(np.std(a,axis=(0,1)))>2
 out['materials'][k]={'maps':r['resolution'],'seamErrorXY8bit':[round(v,2)for v in seam],'normalLengthError':round(er,4)}
assert {'creuza','stair','brick','stone','flagstone','asphalt','wood','roof','glove','rubber','plaster','plaster_spalled','metal','paint'}<=set(m['materials'])
assert 'foliage' not in m['materials']
for key in ('facadeAtlas','wearAtlas','crowdAtlas'):
 r=m[key];im=Image.open(p/r['albedo']);assert im.mode=='RGBA';px=np.asarray(im);rows,cols=r['rows'],r['columns'];h,w=px.shape[:2];assert h%rows==w%cols==0;cs=[]
 for j in range(rows):
  for i in range(cols):
   a=px[j*h//rows:(j+1)*h//rows,i*w//cols:(i+1)*w//cols,3];cov=float(np.mean(a>15));assert .016<cov<.995,(key,i,j,cov)
   if key!='wearAtlas':assert np.mean(a>=128)>.065
   cs.append(round(cov,3))
 out['atlases'][key]={'pixels':[w,h],'nonemptyCoverage':cs}
da=m['doorAtlas'];door=Image.open(p/da['albedo']);assert door.mode=='RGB' and list(door.size)==da['pixelSize'] and len(da['cells'])==da['columns']*da['rows']==4
regions=[];dw,dh=door.size
for j in range(2):
 for i in range(2):
  patch=np.asarray(door.crop((i*dw//2,j*dh//2,(i+1)*dw//2,(j+1)*dh//2)),np.float32)
  assert float(np.mean(np.std(patch,axis=(0,1))))>10
  regions.append(np.mean(patch,(0,1)).round(1).tolist())
assert len({tuple(row) for row in regions})==4;out['atlases']['doorAtlas']={'pixels':[dw,dh],'colorMeans':regions}
photo=m['panorama'];assert list(Image.open(p/photo['path']).size)==photo['pixelSize'] and .25<photo['horizonFromTop']<.75
assert all(s in (p/photo['sourceRecord']).read_text() for s in (photo['author'],photo['licenseUrl']))
assert len(json.loads((root/'docs/art/material-sources.json').read_text())['sources'])==11
course=json.loads((p/'raceday-details.json').read_text());nd=course['raceRope'];na=np.asarray(Image.open(p/nd['albedo']),np.float32)
assert list(na.shape)==[256,256,4] and nd['cells']==[2,2] and nd['repeatMeters']==[.13,.13]
cov=float(np.mean(na[...,3]>87));ns=[float(np.mean(abs(na[:,0,3]-na[:,-1,3]))),float(np.mean(abs(na[0,:,3]-na[-1,:,3])))]
assert .065<cov<.13 and max(ns)<.7
out['raceNet']={'pixels':[256,256],'openingsPerAxis':2,'openingMetres':.065,'opacityCoverage':round(cov,5),'alphaSeamErrorXY8bit':[round(v,3) for v in ns]}
for name,record in course['materials'].items():
 assert len(record['repeatMeters'])==2 and all(v>0 for v in record['repeatMeters'])
 for ix,mapp in enumerate(('albedo','normal','roughness')):
  im=Image.open(p/record[mapp]);im.load();assert im.size==(record['resolution'][ix],)*2
out['additionalCourseMaterials']=sorted(course['materials'])
far=json.loads((p/'city-front-varied.json').read_text());f=np.asarray(Image.open(p/far['albedo']),np.float32)
assert f.shape==(1024,1024,3) and far['columns']*far['floors']==30
diff=[round(float(np.mean(abs(f[:,0]-f[:,-1]))),3),round(float(np.mean(abs(f[0]-f[-1]))),3)];assert max(diff)<3
out['farFacade']={'pixels':[1024,1024],'storeys':5,'windowPlacements':30,'edgeColorErrorXY8bit':diff}
out['count']=len(out['materials']);out['totalDiskBytes']=sum(f.stat().st_size for f in p.iterdir()if f.is_file());print(json.dumps(out,indent=2))
