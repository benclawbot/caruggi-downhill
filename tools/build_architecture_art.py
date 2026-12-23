#!/usr/bin/env python3
"""Author free original window and architectural wear atlases. Optional separately licensed Genoa photograph.
Run after build_materials.py. Pillow, numpy, scipy. No source video footage or unlicensed imagery.
"""
from pathlib import Path
import json, math, hashlib, sys
from urllib.request import Request,urlopen
import numpy as np
from PIL import Image,ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter
from build_materials import OUT,DOC,CACHE,arrim,make_noise,ss,vec,luma,jpg,fetch
RIGHI={
 'title':'Porto di Genova dal Righi','author':'Al*from*Lig',
 'source':'https://commons.wikimedia.org/wiki/File:Porto_di_Genova_dal_Righi.jpg',
 'original':'https://upload.wikimedia.org/wikipedia/commons/4/40/Porto_di_Genova_dal_Righi.jpg',
 'license':'CC BY-SA 4.0','licenseUrl':'https://creativecommons.org/licenses/by-sa/4.0/',
 'changes':'Cropped and downscaled; minor atmospheric colour matching. No endorsement implied.'
}
def make_harbor():
 f=fetch(RIGHI['original'],CACHE/'porto-genova-2023.jpg')
 with Image.open(f) as img:
  size=list(img.size);w,h=img.size
  # Keep clear sky, distant sea and far city. Crop close foreground buildings from the sides and bottom.
  box=(int(w*.134),int(h*.091),int(w*.899),int(h*.739))
  cut=img.crop(box);horizon=(.418*h-box[1])/(box[3]-box[1])
  cut.thumbnail((2048,1024),Image.Resampling.LANCZOS)
  raw=np.asarray(cut.convert('RGB'),np.float32)
  lum=luma(raw);raw=(raw*.92+vec(lum)*.08)*.97+np.array([5,6,7])
  p=OUT/'harbor.jpg';jpg(arrim(raw),p,88)
  stat={'path':p.name,'originalSize':size,'pixelSize':list(cut.size),'projection':'south-facing rectilinear crop, not a seamless 360 panorama',
        'wrapS':'clamp','horizonFromTop':round(horizon,3),'sourceRecord':'HARBOR-LICENSE.txt',**RIGHI}
 (OUT/'HARBOR-LICENSE.txt').write_text(RIGHI['title']+' by '+RIGHI['author']+', June 2023.\nOriginal file: '+RIGHI['source']+'\nPhotograph and this adapted harbor.jpg texture: Creative Commons Attribution-ShareAlike 4.0 International.\n'+RIGHI['licenseUrl']+'\n'+RIGHI['changes']+'\nThis license applies specifically to harbor.jpg, not the unrelated game code or other independent game assets.\n')
 return stat
def window_tile(index,size=512):
 n=size;rng=np.random.default_rng(10033+index*136)
 y,x=np.mgrid[:n,:n].astype(np.float32);low=make_noise(rng,n,7);mid=make_noise(rng,n,37);gr=rng.normal(0,1,(n,n))
 wood=np.asarray(Image.open(OUT/'wood.jpg').resize((n,n)),np.float32);pg=luma(wood);woodhigh=pg-gaussian_filter(pg,9)
 stone=luma(np.asarray(Image.open(OUT/'plaster.jpg').resize((n,n)),np.float32))
 stone=stone-np.median(stone)
 # Start with incorrect RGB = black outside but extrusion fixes alpha fringes before lossless WebP encoding.
 rgba=np.zeros((n,n,4),np.uint8);out=Image.fromarray(rgba);X=x;Y=y
 def lay(mask,c,relief=0):
  nonlocal out
  if np.isscalar(c):c=np.array([c,c,c])
  col=(np.zeros((n,n,3),np.float32)+c) if np.asarray(c).ndim!=3 else c
  col=np.clip(col+vec(np.broadcast_to(relief,(n,n))),0,255)
  if np.broadcast_to(mask,(n,n)).max()==0:return
  tmp=arrim(col);out.paste(tmp,(0,0),arrim(np.broadcast_to(mask,(n,n))*255))
 def rect(x0,y0,x1,y1):return np.minimum.reduce([x-x0,x1-x,y-y0,y1-y])
 def hit(d):return np.clip(d+.5,0,1)
 def frame(x0,y0,x1,y1,w,base,texture,bevel=1,slide=False):
  d=rect(x0,y0,x1,y1);inner=rect(x0+w,y0+w,x1-w,y1-w)
  # A chisel profile gives separate top, bottom, sun-facing and shaded faces without black outlines.
  nx=(np.abs(d-(x-x0))<.7)*1.-(np.abs(d-(x1-x))<.7)*1.
  ny=(np.abs(d-(y-y0))<.7)*1.-(np.abs(d-(y1-y))<.7)*1.
  light=np.exp(-np.maximum(0,d)/bevel)*(ny*18+nx*12)
  light-=np.exp(-np.maximum(0,-inner)/1.6)*9
  lay(hit(d)*(1-hit(inner)),base,texture+light)
 def box(x0,y0,x1,y1,base,texture=0):lay(hit(rect(x0,y0,x1,y1)),base,texture)
 # Natural rough-cut limestone reveal, irregular but not a generic large flat plaster rectangle.
 hatchcolors=np.array([[67,91,78],[58,76,61],[111,101,78],[73,93,84]])[index].astype(float)
 st=np.array([[185,178,157],[166,156,134],[187,173,149],[170,169,153]])[index]
 x0,x1=126,386;y0,y1=24,480
 frame(x0-9,y0-7,x1+9,y1+9,19,st,stone*.28+low*3+gr*1.8,3)
 # Inner window masonry depth: top and left dark; lower reveal catches a low rim.
 box(x0+8,y0+9,x1-7,y1-7,st*.49,stone*.1+low*2)
 frame(x0+5,y0+7,x1-5,y1-7,11,st*.68,stone*.31+mid,3)
 bx0,by0,bx1,by1=143,42,369,465
 # Photograph-like pane color: directional, slightly rippled distant wall reflections, absorbing dark room.
 fac=Image.new('RGB',(n,n),(97,119,127));fd=ImageDraw.Draw(fac)
 for band in range(n):
  t=band/n;c0=np.array([123,146,156]);c1=np.array([57,68,66]);cy=c0*(1-t)+c1*t;fd.line((0,band,n,band),fill=tuple(map(int,cy)))
 for i in range(20):
  xx=rng.integers(-70,470);oy=rng.integers(143,385);ww=int(rng.integers(40,110));hh=int(rng.integers(90,300))
  c=tuple(map(int,np.array([95,95,84])+rng.uniform(-23,20)+np.array([rng.uniform(-5,9),0,-3])))
  fd.rectangle((xx,oy,xx+ww,oy+hh),fill=c);fd.polygon([(xx-3,oy+2),(xx+ww/2,oy-14),(xx+ww+3,oy+2)],fill=tuple(max(0,k-12) for k in c))
  for jx in np.arange(xx+6,xx+ww-3,12):
   for jy in np.arange(oy+10,oy+hh,21):
    fd.rectangle([jx,jy,jx+4,jy+6],fill=tuple(max(0,k-24) for k in c))
 ref=np.asarray(fac.filter(ImageFilter.GaussianBlur(1.65)),np.float32);glass=ref*.73+np.array([5,9,8])+vec(low*1.5+gr*.55)
 roi=hit(rect(bx0,by0,bx1,by1));lay(roi,glass)
 # Gauze, different gather point/cut for each story. Natural folds and higher-frequency woven threads.
 tx=(x-bx0)/(bx1-bx0);ty=(y-by0)/(by1-by0)
 if index in (0,3):
  curve=.14+.15*np.abs(ty-.51)*2.4+.046*np.sin(ty*8.1)+.012*low
  curtain=np.clip((curve-tx)*69,0,1)+np.clip((tx-(1-curve*.69))*75,0,1)
  drape=152+23*np.sin(tx*107+ty*4.5+8*np.sin(ty*2))*np.cos(ty*1.6)+11*np.sin(tx*43+ty*2)
  col=vec(drape)+np.array([14,8,-3])+vec(mid*2.3+gr)
  lay(roi*np.minimum(curtain,1)*(.69+.18*np.cos(tx*94)),col)
 elif index==1:
  curtain=ss((.73-.2*ty-tx)*16)*(1-ss((ty-.87)*38))
  drape=159+21*np.cos(tx*86+ty*4)+9*np.cos(tx*34)+mid*1.9
  lay(roi*curtain*.65,vec(drape)+np.array([3,4,0]))
 else:
  blind=(ty<.34+low*.007)*(.93*roi)
  lay(blind,np.array([148,130,98]),(np.sin(y/4.2*np.pi*2)*8.4+gr*2))
 # timber sash + slightly differentiated glazing highlights (no mirror effect)
 fc=np.array([163,159,140]) if index!=2 else np.array([107,91,71])
 frame(bx0-1,by0-1,bx1+1,by1+1,8,fc,woodhigh*.25+low*3+gr,2.4)
 cross=224 if index!=2 else 198
 for midline,width in ((256,5),):
  box(midline-width,by0+5,midline+width,by1-5,fc,woodhigh*.2+gr*.8)
  box(midline-width+1,by0+6,midline-width+2,by1-6,fc+13,mid)
 box(bx0+5,cross-2,bx1-5,cross+3,fc,mid*1.9)
 box(bx0+6,by0+7,bx0+8,by1-7,np.array([185,181,156]),gr)
 # Two shutters: side panels have profiles, hand-painted distressed louvers, stiles, hinges, and mitred rail.
 py0,py1=28,469
 panels=[(24,126),(387,488)]
 if index==2:panels=[(83,176),(388,479)]
 for z,(sx0,sx1) in enumerate(panels):
  pc=hatchcolors+(2 if z else 0);pad=8;sw=sx1-sx0
  panel=hit(rect(sx0,py0,sx1,py1))
  box(sx0,py0,sx1,py1,pc*.60,mid*1.3)
  frame(sx0,py0,sx1,py1,pad,pc,woodhigh*.23+low*4+gr,2.2)
  xx=(x-sx0)/sw;period=13.8+z*.4+index*.26
  yy=(y-py0-11+.25*np.sin(xx*3.4))%period
  lmask=hit(rect(sx0+pad,py0+12,sx1-pad,py1-10));face=ss((yy-1)/2)*ss((period-yy-1)/1.9)
  rel=(12*face-16*(1-face)-.95*yy+8*np.exp(-((yy-2.9)/.88)**2))+woodhigh*.21+gr*1.25
  chip=ss((low*.44+make_noise(rng,n,67)*.62+gr*.25-1.42)*3.1)*(.64+np.maximum(0,1-yy/3)*.36)
  under=np.array([144,125,96])+vec(low*3.5+gr*2);slat=vec(rel)+pc;slat=slat*(1-chip[...,None])+under*chip[...,None]
  lay(lmask,slat)
  box(sx0+4,230,sx1-4,239,pc,gr*1.4+woodhigh*.1)
  box(sx0+4,230,sx1-4,231,pc+12)
  box(sx0+4,238,sx1-4,239,pc-9)
  for hy in [104,382]:
   hx=sx1-6 if z==0 else sx0+6
   box(hx-4,hy-3,hx+4,hy+3,np.array([58,59,48]),gr*3)
   lay(hit(2.1-np.hypot(x-hx,y-hy)),np.array([99,98,79]),gr*4)
 # Sill is a slightly canted stone nose, supported by a darker underside; microgradient makes it read at speed.
 box(112,474,399,484,st*.66,stone*.25+gr)
 box(108,467,403,477,st+11,stone*.29+gr*2+(476-y)*.65)
 d=ImageDraw.Draw(out)
 if index==3:
  px,py=329,453
  for j in range(22):
   xe=int(px+rng.normal(0,11));ye=int(py-rng.integers(8,27));d.line((px,py,xe,ye),fill=(76,81,55,255),width=1)
   c=tuple(map(int,np.array([80,95,62])+rng.uniform(-18,16)))+(255,);d.ellipse((xe-4,ye-2,xe+4,ye+2),fill=c)
  d.polygon([(315,451),(344,451),(339,469),(321,469)],fill=(143,91,64,255));d.rectangle((313,449,345,453),fill=(170,109,76,255));d.line((319,455,323,467),fill=(171,114,78,255),width=2)
 return out
def make_windows():
 sheet=Image.new('RGBA',(1024,1024));placements=[]
 for i in range(4):
  im=window_tile(i);sheet.paste(im,((i%2)*512,(i//2)*512));placements.append((im.getchannel('A').getbbox()))
 sheet.save(OUT/'windows.webp',format='WEBP',quality=90,method=5,exact=True)
 # Proof composited onto a painted backdrop for inspection only (not the in-game image).
 bg=Image.new('RGB',(1024,1024),(175,138,111));bg.paste(sheet,mask=sheet.getchannel('A'));bg.thumbnail((740,740));jpg(bg,DOC/'window-contact-sheet.jpg',85)
 return {'albedo':'windows.webp','rows':2,'columns':2,'resolution':[1024,1024],'cells':4,'alphaMode':'mask','uv':'top row first, 2px inset; flip V for GL','source':'original procedural architecture, CC0 timber/plaster grain','tileBoundsPx':placements}
def make_wear():
 n=256;sheet=Image.new('RGBA',(1024,256));rng=np.random.default_rng(8886)
 plaster=np.asarray(Image.open(OUT/'plaster.jpg').resize((256,256)),np.float32);brick=np.asarray(Image.open(OUT/'brick.jpg').resize((256,256)),np.float32)
 y,x=np.mgrid[:n,:n].astype(np.float32);u=(x/n-.5)*2;v=(y/n-.5)*2
 for i in range(4):
  noise=make_noise(rng,n,9);fine=make_noise(rng,n,32);grain=rng.normal(size=(n,n));bs=1-np.maximum(abs(u),abs(v));envelope=ss(bs/.12)
  if i==0:
   dx=(u+.12*noise+.04*fine)*2;dy=v+.1*noise+.04*fine;mask=ss((1-np.hypot(dx,dy)-.2)*6);c=brick*.70+vec(fine*5)
  elif i==1:
   streak=make_noise(rng,n,25,3)*.41+make_noise(rng,n,65,5)*.20+.32*noise
   mask=(ss((1-abs(u)*1.32)*2)*ss((-.1+.35*(1-v)+streak+.08*grain)*1.6))*ss((v+1)/.23)*ss((1-v)/.62)*.57
   c=np.array([66,58,40])+vec(fine*4)
  elif i==2:
   # Powdered salt efflorescence; white minerals inside the plaster, not a sprayed white blob.
   mask=ss((.40*noise+.36*fine+.24*grain+.1-.74*(u*u+v*v))*2.8)*ss((1-np.hypot(u,v))/.32)*.72
   c=np.array([207,204,181])+vec(fine*5)
  else:
   # Thin paired tyre scuff that fades before each sprite edge.
   dx=u+.17*np.sin(v*2.7)+.07*v*v;stripes=np.cos((dx+.008*noise)*138)
   mask=ss((.50-abs(dx))/.4)*ss((1-v*v)/.6)*ss((.1+stripes*.39+.28*fine+.22*grain)*2.2)*.47
   c=np.array([36,36,33])+vec(fine*3)
  tile=arrim(np.concatenate([np.broadcast_to(c,(n,n,3)),(np.clip(mask*envelope,0,1)*255)[...,None]],axis=-1))
  sheet.paste(tile,(n*i,0))
 sheet.save(OUT/'wear.webp',format='WEBP',quality=82,method=5,exact=True)
 return {'albedo':'wear.webp','columns':4,'rows':1,'pixelSize':[1024,256],'cells':['spalled-plaster-brick','drip-stain','efflorescence','tyre-scuff'],'source':'original masks; CC0 plaster/brick grains'}
def main():
 DOC.mkdir(parents=True,exist_ok=True);OUT.mkdir(parents=True,exist_ok=True)
 harbor=make_harbor();windows=make_windows();wear=make_wear()
 extras={'facadeAtlas':windows,'panorama':harbor,'wearAtlas':wear}
 sp=OUT/'spectators.json'
 if sp.exists():extras['crowdAtlas']=json.loads(sp.read_text())
 dr=OUT/'doors.json'
 if dr.exists():extras['doorAtlas']=json.loads(dr.read_text())
 (OUT/'architecture.json').write_text(json.dumps(extras,indent=2)+'\n')
 mf=OUT/'manifest.json'
 if mf.exists():m=json.loads(mf.read_text());m.update(extras);mf.write_text(json.dumps(m,indent=2)+'\n')
 print('Finished facade, panorama and wear:',harbor['pixelSize'],windows['resolution'])
if __name__=='__main__':main()
