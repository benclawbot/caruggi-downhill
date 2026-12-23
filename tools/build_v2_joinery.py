#!/usr/bin/env python3
"""Generate original Genoese aperture/glass and painted-wood shutter maps, entirely offline.
No photographed buildings, software previews, video frames or downloaded pixels. Python/Pillow/NumPy/SciPy.
"""
from pathlib import Path
import json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates
ROOT=Path(__file__).resolve().parents[1]; O=ROOT/'dist/assets/materials'; DOC=ROOT/'docs/art/v2'
def rgb(a):return Image.fromarray(np.uint8(np.clip(np.rint(a),0,255)))
def hue(c):return np.asarray(c,np.float32)
def ease(a,b,x):
 z=np.clip((x-a)/(b-a),0,1);return z*z*(3-2*z)
def lf(n,r,gx,gy):
 a=r.normal(size=(gy,gx));yy,xx=np.indices((n,n),np.float32)/n
 s=map_coordinates(a,[yy*gy,xx*gx],order=3,mode='grid-wrap');return s/max(.01,s.std())
def lerp(a,b,w):return a+(b-a)*w[...,None]
def glass(i,n=512):
 r=np.random.default_rng(37024+i);y,x=np.indices((n,n),np.float32)/(n-1)
 long=lf(n,r,5,5); wob=lf(n,r,12,7);fibre=lf(n,r,104,8)
 # A view *through* the pane: shadow, deep reveal and a different curtain/blind per cell.
 # The opposite alley appears very softly in the outer glass, not as a second cross/mullion.
 interior=np.broadcast_to(hue([(37,38,32),(44,40,32),(39,43,40),(40,38,32)][i]),(n,n,3)).copy()
 interior+=(1-y)[...,None]*hue([15,15,10]);interior+=long[...,None]*2.2
 wave=x*(13.9+i*.64)+(.20+.18*x)*np.sin(y*3.4+i*.72)+.15*long
 drape=(.5+.5*np.sin(wave*6.283))**1.12
 linen=hue([(155,148,124),(133,117,96),(155,158,146),(137,124,101)][i])+((drape-.5)*33-3*y+fibre*.8)[...,None]
 fine_weave=(np.cos(y*2*np.pi*n/3)*np.cos(x*2*np.pi*n/4))*.9
 linen+=fine_weave[...,None]
 if i==0:
  left=.18+.10*np.cos((y-.18)*3.9)+.014*long;right=.82-.09*np.cos((y-.15)*4.1)
  curtain=np.maximum(1-ease(left-.01,left+.01,x),ease(right-.01,right+.01,x))
 elif i==1:
  ph=(y*32+.05*np.sin(x*8))%1;br=(1-ease(.44,.70,ph))*.38
  blind=hue([131,135,121])+(br*45+1.3*fibre)[...,None];curtain=1-ease(.64,.651,y)
  linen=blind
 elif i==2:curtain=.79*(1-ease(.51+.06*np.sin(y*3),.535+.06*np.sin(y*3),x))
 else:curtain=ease(.46-.21*y,.48-.21*y,x)*.86
 interior=lerp(interior,linen,curtain)
 # Soft reflected opposite façades: a silhouette plus consistent, perspective-compressed openings,
 # cornices and genuine empty sky. Entirely authored for the tiny fraction of scene visible in the pane.
 sky=hue([141,164,170])+(1-y)[...,None]*hue([14,9,1])+long[...,None]*2
 reflected=sky.copy();xx=x+.015*np.sin(y*4+i)+.0026*long; yy=y+.004*wob
 for j,(xa,xb,roof,slope,color) in enumerate([(-.16,.36,.32-.04*i,-.32,(159,137,111)),(.38,.71,.51+.02*i,.08,(179,160,126)),(.72,1.12,.43+.03*i,.25,(151,140,119))]):
  xa+=.02*np.sin(i+j); roofline=roof+slope*(xx-xa);dist=yy-roofline
  valid=ease(xa-.004,xa+.002,xx)*(1-ease(xb-.003,xb+.002,xx))*ease(-.003,.002,dist)
  plane=hue(color)+(lf(n,r,17,18)*1.4+dist*5)[...,None]
  ledge=(dist>.0)&(dist<.011);plane[ledge]*=.72
  ww=np.mod((xx-xa+.013)/(xb-xa)*3.3,1);hh=np.mod((dist+.053)*8.8,1)
  openings=ease(.14,.20,ww)*(1-ease(.65,.70,ww))*ease(.19,.24,hh)*(1-ease(.72,.78,hh))*(dist>.045)
  plane=lerp(plane,hue([85,96,85]),openings*.78)
  reflected=lerp(reflected,plane,valid)
 reflection=.18+.13*(1-y)**2+.035*long
 output=lerp(interior,reflected,np.clip(reflection,.12,.48))
 if i in (1,3): # Faint warm particulate spots in the pulled shade, not emissive lights.
  output+=np.exp(-((x-(.22 if i==1 else .45))/.085)**2-((y-.56)/.16)**2)[...,None]*hue([9,6,2])
 # Old putty at extreme edge, subtle airborne streaks; do not bake a fake frame, crossbar or specular hotspot.
 edge=np.minimum.reduce([x,1-x,y*.8,(1-y)*.8]);w=1-ease(.001,.014,edge)
 output=lerp(output,hue([60,64,57]),w*.64)+fibre[...,None]*.52+r.normal(0,.8,(n,n,1))
 rough=(.31+.045*w+.025*wob+.013*fibre)*255
 return rgb(output),rgb(rough)
def edge(im):
 a=np.asarray(im).copy()
 if a.ndim>=2:
  a[:,-1]=a[:,0];a[-1,:]=a[0,:]
 return Image.fromarray(a)
def shutter(n=768):
 r=np.random.default_rng(14093);y,x=np.indices((n,n),np.float32)/n;wob=lf(n,r,19,7)
 # Ten 59 mm louvres across one 590 mm unit. The geometry supplies actual outer rails and hinges.
 p=np.mod(y*10+.009*lf(n,r,9,12),1)
 rise=ease(.035,.145,p);fall=1-ease(.70,.97,p);seat=rise*fall
 grain=lf(n,r,10,162); grain2=lf(n,r,6,33);island=lf(n,r,45,49);micro=r.normal(0,1,(n,n))
 paint=hue([103,133,116])+(grain*.8+grain2*.8+micro*.70+wob*1.4)[...,None]
 dark=1-seat; color=paint*(1-(dark*.32)[...,None])
 edgewear=(1-ease(.03,.17,np.minimum(abs(p-.16),abs(p-.77))))*ease(.21,1.58,island+grain*.6)
 color=lerp(color,hue([145,138,112])+grain[...,None]*4,edgewear*.66)
 for_y=(.22+.12*np.sin(x*2*np.pi))*edgewear;color+=for_y[...,None]*hue([3,3,2])
 # Convert continuous blade bevel height plus reversible shallow grain to tangent normals.
 hh=(seat*1.60-.17*dark-.14*edgewear+grain*.04+grain2*.04)
 sx=(np.roll(hh,1,1)-np.roll(hh,-1,1))*.73;sy=(np.roll(hh,-1,0)-np.roll(hh,1,0))*.90
 norm=np.stack([sx,sy,np.ones_like(sy)],-1);norm/=np.linalg.norm(norm,axis=2,keepdims=True)
 rough=np.clip(.59+.19*edgewear+.12*dark+grain2*.029+micro*.012,.40,.95)
 return rgb(color),rgb((norm+1)*127.5),rgb(rough*255)
def main():
 assets=['v2-painted_shutter.jpg','v2-painted_shutter-n.jpg','v2-painted_shutter-r.jpg']
 for im,sz,name,q in zip(shutter(),[512,512,256],assets,[89,89,84]):
  im=edge(im.resize((sz,sz),Image.Resampling.LANCZOS));im.save(O/name,quality=q,optimize=True,subsampling=0)
 arr=[Image.new('RGB',(1024,1024)),Image.new('L',(1024,1024))]
 for i in range(4):
  a,rough=glass(i);pos=((i%2)*512,(i//2)*512)
  for im,src in zip(arr,[a,rough]):im.paste(src,pos)
 arr[0].save(O/'v2-window-inset.webp','WEBP',quality=89,method=6)
 arr[1].resize((512,512),Image.Resampling.LANCZOS).save(O/'v2-window-inset-r.jpg',quality=81,optimize=True)
 m={'albedo':assets[0],'normal':assets[1],'roughness':assets[2],'repeatMeters':[.64,.59],'resolution':[512,512,256],'albedoColorSpace':'sRGB','normalConvention':'OpenGL +Y','source':'Original game-authored weathered green enamel and ten timber louvers per 0.59m','normalStrength':.79}
 atlas={'albedo':'v2-window-inset.webp','roughness':'v2-window-inset-r.jpg','columns':2,'rows':2,'pixelSize':[1024,1024],'roughnessSize':[512,512],'source':'Original parametric glass, reflected neighboring facades and interior joinery; no photographs','cells':['parted linen','part-drawn Venetian blind','sheer side curtain','angled ochre drape'],'uv':'full aperture only; one square cell fitted to each rectangular physical pane; first row at top'}
 path=O/'manifest.json';j=json.loads(path.read_text());j['materials']['painted_shutter']=m;j['windowInsetAtlas']=atlas;path.write_text(json.dumps(j,indent=2)+'\n')
 path=DOC/'materials.json';d=json.loads(path.read_text());d['painted_shutter']=m;path.write_text(json.dumps(d,indent=2)+'\n');(DOC/'window-insets.json').write_text(json.dumps(atlas,indent=2)+'\n')
if __name__=='__main__':main()
