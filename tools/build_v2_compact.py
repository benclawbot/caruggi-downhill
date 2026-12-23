#!/usr/bin/env python3
"""Reproducible, zero-source-download mobile derivatives of licensed and original shipped textures.
Profiles budget exactly the GPU slots requested by upgradeMaterials; see tests/material-bindings.test.mjs.
"""
from pathlib import Path
import json
from PIL import Image
import numpy as np
D=Path(__file__).resolve().parents[1]/'dist';P=D/'assets/materials';doc=D.parent/'docs/art/v2';C=P/'compact';C.mkdir(exist_ok=True)
j=json.loads((P/'manifest.json').read_text())
paths={}
def add(role,path):
 assert path.name not in paths, path
 paths[path.name]=(role,path)
for k,v in j['materials'].items():
 if k in ('groundcover','roadpaint'):continue # legacy offline data not bound in this course
 for role in ['albedo','normal','roughness']:add(role,P/v[role])
for n in ['terraceStone','plywood']:
 for role,s in [('albedo','.jpg'),('normal','-n.jpg'),('roughness','-r.jpg')]:add(role,P/(n+s))
for n in ('start-net.webp','city-front-varied.webp'):add('albedo',P/n)
for k in ('facadeAtlas','windowInsetAtlas','doorAtlas','wearAtlas','crowdAtlas'):add('albedo',P/j[k]['albedo'])
add('roughness',P/j['windowInsetAtlas']['roughness']);add('albedo',D/'assets/plants/ligurian-canopy.webp')
def mipbytes(w,h):
 b=0
 while True:
  b+=w*h*4
  if w==h==1:return b
  w=max(1,w//2);h=max(1,h//2)
def resample(im,nw,nh,role):
 im=im.resize((nw,nh),Image.Resampling.LANCZOS)
 if role=='normal':
  v=np.asarray(im.convert('RGB'),np.float32)/127.5-1;v/=np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),.001)
  return Image.fromarray(np.uint8(np.clip(np.rint(127.5+v*127.5),0,255)))
 return im
dims={};lookup={};tot={'full':{},'compact':{}}
for t in tot:
 tot[t]={s:{'maps':0,'assetBytes':0,'gpuRGBA8MippedBytes':0,'baseRGBA8Bytes':0} for s in ['albedo','normal','roughness','all']}
for name,(role,p) in paths.items():
 im=Image.open(p);w,h=im.size
 cap={'albedo':768,'normal':384,'roughness':256}[role]
 if role=='albedo' and name in ('v2-creuza.jpg','v2-creuza_lane.jpg','v2-plaster.jpg','v2-window-inset.webp'):cap=1024
 # Preserve 2x2 original canopy coverage/shape, 512 pixels per tree in flagship build, 384 on phone.
 scale=min(1.,cap/max(w,h));nw,nh=max(1,round(w*scale)),max(1,round(h*scale));out=p
 if (nw,nh)!=(w,h):
  out=C/name;small=resample(im,nw,nh,role)
  if out.suffix=='.webp':small.save(out,'WEBP',quality=86,method=6)
  elif out.suffix=='.jpg':small.save(out,'JPEG',quality={'albedo':85,'normal':86,'roughness':80}[role],optimize=True,subsampling=0)
  else:raise ValueError(out)
  lookup[name]='compact/'+name
 dims[name]={'role':role,'fullPixels':[w,h],'compactPixels':[nw,nh]}
 for t,(ww,hh),ff in [('full',(w,h),p),('compact',(nw,nh),out)]:
  for a in [role,'all']:
   rec=tot[t][a];rec['maps']+=1;rec['assetBytes']+=ff.stat().st_size;rec['baseRGBA8Bytes']+=ww*hh*4;rec['gpuRGBA8MippedBytes']+=mipbytes(ww,hh)
j['compactTextures']={'selection':'Coarse-pointer browser; can be explicitly overridden by renderer.artTextureProfile for repeatable QA. The software renderer downloads albedos only.','files':lookup}
(P/'manifest.json').write_text(json.dumps(j,indent=2)+'\n')
report={'scope':'75 shared material textures only, excluding environment map/sky, temporary resident previews, mesh, RT/shadows, display and decoder/work memory. Logical full mip pyramid of four 8-bit channels per pixel, even for grayscale JPEG, not a hardware measurement.','countsByProfile':tot,'sourcesAndCompactPixels':dims}
(doc/'texture-budget.json').write_text(json.dumps(report,indent=2)+'\n')
print('Prepared',len(lookup),'smaller local files for',len(paths),'active slots.')
for k,v in tot.items():print(k, 'transfer MiB',round(v['all']['assetBytes']/1048576,2),'logical RGBA8 mip MiB',round(v['all']['gpuRGBA8MippedBytes']/1048576,2))
