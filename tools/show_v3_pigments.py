#!/usr/bin/env python3
"""Compare the ACTUAL extracted pre/post vertex colors multiplied by real shipped texture samples.
An unlit material study, not reconstructed photographs and not claimed to be game screenshots.
"""
from pathlib import Path
import json,numpy as np
from PIL import Image,ImageFont,ImageDraw
R=Path(__file__).resolve().parents[1];D=R/'docs/art/v3';P=R/'dist/assets/materials';j=json.loads((D/'facade-color-audit.json').read_text())
rgb=lambda h:np.array(bytes.fromhex(h[1:]).hex() and list(bytes.fromhex(h[1:])),np.float32)/255
def lin(x):return np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
def srgb(x):return np.where(x<=.0031308,x*12.92,1.055*np.maximum(0,x)**(1/2.4)-.055)
def lab(rgb1):
 xyz=rgb1@np.array([[.4124564,.2126729,.0193339],[.3575761,.7151522,.119192],[.1804375,.072175,.9503041]],np.float32)/np.array([.95047,1.,1.08883])
 f=np.where(xyz>.00885645,np.power(xyz,1/3),7.787*xyz+16/116);L=116*f[...,1]-16
 return np.stack([L,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
def chroma(x):
 Lab=lab(x);return float(np.sqrt(Lab[1]**2+Lab[2]**2))
def source(n):return Image.open(P/n).convert('RGB')
pl=source('v2-plaster.jpg');leave2=source('v2-painted_shutter.jpg');leave3=source('v3-shutter-substrate.jpg');wallMean=lin(np.asarray(pl.resize((192,192)),np.float32)/255).mean(axis=(0,1))
pairs=[p for p in j['parcels'] if p['v2Wall']];metric={}
for vers,col in [('v2','v2Wall'),('v3','wall')]:
 a=[chroma(lin(rgb(p[col]))*wallMean)for p in pairs];metric[vers]={'medianDiffuseChromaLab':round(float(np.median(a)),2),'meanDiffuseChromaLab':round(float(np.mean(a)),2),'quantiles10_90':np.percentile(a,[10,90]).round(2).tolist()}
pct=(metric['v3']['medianDiffuseChromaLab']/metric['v2']['medianDiffuseChromaLab']-1)*100
(D/'diffuse-chroma.json').write_text(json.dumps({'approach':'CIE L*a*b* D65 chroma of each parcel vertex tint multiplied in linear RGB by the same measured mean unlit plaster color; this is not a screenshot grade/perceptual study.','matchedParcels':len(pairs),**metric,'medianIncreasePercent':round(pct,1)},indent=2)+'\n')
def swatch(source,tint,rect,sz):
 a=np.asarray(source.crop(rect).resize(sz,Image.Resampling.LANCZOS),np.float32)/255;return Image.fromarray(np.uint8(np.clip(np.rint(255*srgb(lin(a)*lin(rgb(tint)))),0,255)))
labels={'ochre':'Yellow ochre','honey':'Honey limewash','terracotta':'Fired terracotta','coral':'Coral','rose':'Faded rose','apricot':'Apricot','sage':'Clary sage','blue':'Slate blue','sand':'Calcareous sand'}
fontroot=Path('/usr/share/fonts/truetype/dejavu');font=lambda n,b=False:ImageFont.truetype(str(fontroot/('DejaVuSans-Bold.ttf' if b else 'DejaVuSans.ttf')),n)
board=Image.new('RGB',(1280,844),(241,234,218));g=ImageDraw.Draw(board)
g.text((42,26),'CARUGGI  /  COLORI DI STRADA',font=font(23,True),fill='#283b35')
g.text((42,66),'Nine limewash families at rider height',font=font(33),fill='#283b35');g.text((42,112),'V2  →  V3, same parcel and same plaster texture. The bottom strip shows the actual shutter finish.',font=font(16),fill='#4c5850')
for idx,(fam,name) in enumerate(labels.items()):
 subset=[p for p in pairs if p['family']==fam];subset.sort(key=lambda p:(chroma(lin(rgb(p['wall']))*wallMean),p['id']));p=subset[len(subset)//2];left=42+(idx%3)*409;top=166+(idx//3)*205
 g.text((left,top),name.upper(),font=font(16,True),fill='#293d36')
 st=p['id'].split('/')[0];g.text((left+377,top+2),str(int(float(st)))+' m',font=font(12),fill='#59645a',anchor='ra')
 for i in [0,1]:
  x=left+i*190;y=top+28;t=p['v2Wall' if i==0 else 'wall'];leaf=p['v2Leaf' if i==0 else 'leaf']
  board.paste(swatch(pl,t,(125,272,652,605),(184,96)),(x,y));board.paste(swatch(leave2 if i==0 else leave3,leaf,(42,192,428,281),(184,26)),(x,y+96))
  g.text((x,top+158),['V2','V3'][i]+'   '+t.upper(),font=font(12),fill='#4b594b')
g.text((42,794),'Actual material samples • no lighting, sky, tone-mapping, or synthetic imagery. 27 wall tints; 8 shutter paints.',font=font(15),fill='#46544c')
board.save(D/'same-parcel-material-swatches.jpg',quality=91,optimize=True)
print(len(pairs),'parcels',metric,'median gain',round(pct,1),'%')
