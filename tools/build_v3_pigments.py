#!/usr/bin/env python3
"""V3 pigment surface override, using only our own already-shipped procedural shutter. No external assets.
Louvre placement, grain, damage, normals and roughness are unchanged; paint is now a vertex tint.
Run after tools/build_v2_joinery.py and tools/build_v2_compact.py; budget update doesn't reencode other artwork.
"""
from pathlib import Path
import json
from PIL import Image
import numpy as np
root=Path(__file__).resolve().parents[1];s=root/'dist/assets/materials';D=root/'docs/art/v3';D.mkdir(exist_ok=True,parents=True)
old='v2-painted_shutter.jpg';new='v3-shutter-substrate.jpg'
a=np.asarray(Image.open(s/old).convert('RGB'),np.float32)
luma=np.sum(a*np.array([.2126,.7152,.0722],np.float32),axis=-1)
# Strip only the baked green dye, not its relative blade shading. Chips have a slightly warmer bare-fibre response.
chips=np.clip((a[...,0]-a[...,1]+22.)/23.,0,1);v=(luma-120.)*1.11
out=np.stack([184+v+3*chips,182+v+.9*chips,178+v-2.6*chips],-1);im=Image.fromarray(np.uint8(np.clip(np.rint(out),0,255)));im.save(s/new,quality=89,optimize=True,subsampling=0)
j=json.loads((s/'manifest.json').read_text());d=j['materials']['painted_shutter'];d['albedo']=new;d['source']='Original game-authored neutral worn louvre relief; applied neighborhood-specific enamel is per facade';(s/'manifest.json').write_text(json.dumps(j,indent=2)+'\n')
(D/'surface-overrides.json').write_text(json.dumps({'painted_shutter':d},indent=2)+'\n')
b=json.loads((root/'docs/art/v2/texture-budget.json').read_text());info=b['sourcesAndCompactPixels']
if old in info:
 info[new]=info.pop(old);size=(s/new).stat().st_size-(s/old).stat().st_size
 for tier in b['countsByProfile'].values():
  for key in ('all','albedo'):tier[key]['assetBytes']+=size
(D/'texture-budget.json').write_text(json.dumps(b,indent=2)+'\n')
print('Neutral joinery:',im.size,'; downloaded bytes full / compact =',*[b['countsByProfile'][k]['all']['assetBytes'] for k in ['full','compact']])
