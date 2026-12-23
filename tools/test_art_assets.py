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
  # THREE's production backend is WebGL2/GLES3; 384/768/1536 are deliberate
  # mip-capable resident sizes. Canvas2D software resamples them. Constrain all
  # V2 layers explicitly; keep the legacy power-of-two gate for baseline maps.
  if r[layer].startswith('v2-'):assert im.width in {256,384,512,768,1024,1536,2048},(k,layer,im.size)
  else:assert not(im.width&(im.width-1)),(k,layer,im.size)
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
# These aperture sheets are opaque glass/curtains, not cutout shutters.
gl=m['windowInsetAtlas'];ga=np.asarray(Image.open(p/gl['albedo']),np.float32)
assert list(ga.shape)==[1024,1024,3] and (gl['columns'],gl['rows'])==(2,2)
assert list(Image.open(p/gl['roughness']).size)==gl['roughnessSize']==[512,512]
cells=[ga[j:j+512,i:i+512] for j in (0,512) for i in (0,512)]
diff=[float(np.abs(a-b).mean()) for k,a in enumerate(cells) for b in cells[k+1:]]
assert min(diff)>10 and all(float(c.std((0,1)).mean())>7 for c in cells),(diff,[c.std() for c in cells])
out['atlases']['windowInsetAtlas']={'pixels':[1024,1024],'distinctCells':len(cells),'minimumPairDifference8bit':round(min(diff),2)}
v2=json.loads((root/'docs/art/v2/materials.json').read_text())
v3=root/'docs/art/v3/surface-overrides.json'
if v3.exists():v2.update(json.loads(v3.read_text()))
assert all(m['materials'][k]==rec for k,rec in v2.items())
assert all(k in v2 for k in ('plaster','plaster_spalled','rubble_wall','creuza','creuza_lane','stair','stair_nose','painted_shutter'))
sources=json.loads((root/'docs/art/v2/source-lock.json').read_text());used={n for r in v2.values() if not r['source'].startswith('Original') for n in r['source'].split('+')}
assert used<=sources.keys() and all(sources[n]['license']=='CC0-1.0' and sources[n]['files'] and all(x['url'].startswith('https://dl.polyhaven.org/file/ph-assets/') for x in sources[n]['files'].values()) for n in used)
out['v2SurfaceSources']=sorted(used)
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
budget=json.loads((root/('docs/art/v3/texture-budget.json' if v3.exists() else 'docs/art/v2/texture-budget.json')).read_text());compact=m['compactTextures']['files'];dims=budget['sourcesAndCompactPixels']
assert set(compact)=={n for n,v in dims.items() if v['fullPixels']!=v['compactPixels']}
totals={k:0 for k in ('assetBytes','gpuRGBA8MippedBytes','baseRGBA8Bytes')}
for n,rec in dims.items():
 assert Path(n).name==n
 f=(p/compact[n]) if n in compact else (root/'dist/assets/plants'/n if n=='ligurian-canopy.webp' else p/n)
 im=Image.open(f);im.load();assert list(im.size)==rec['compactPixels'],(n,im.size)
 assert im.mode in ('RGB','RGBA','L');w,h=im.size;totals['assetBytes']+=f.stat().st_size;totals['baseRGBA8Bytes']+=w*h*4
 while True:
  totals['gpuRGBA8MippedBytes']+=w*h*4
  if w==h==1:break
  w=max(1,w//2);h=max(1,h//2)
assert all(v==budget['countsByProfile']['compact']['all'][k] for k,v in totals.items());assert totals['assetBytes']<5*1048576 and totals['gpuRGBA8MippedBytes']<110*1048576
out['compactProfile']={'activeSlots':len(dims),'derivatives':len(compact),**totals}
out['count']=len(out['materials']);out['totalDiskBytes']=sum(f.stat().st_size for f in p.iterdir()if f.is_file());print(json.dumps(out,indent=2))
