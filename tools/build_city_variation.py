#!/usr/bin/env python3
"""Author one 6-bay by 5-storey far-facade image from this game's own source plates.
Pale base accepts instance tint; shutter states, projecting planters and shallow shade
are represented directly in the albedo to retain a single far-field lighting draw.
"""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageOps
from scipy.ndimage import gaussian_filter
import json
R=Path(__file__).resolve().parents[1];P=R/'dist/assets/materials';D=R/'docs/art';rng=np.random.default_rng(881)
W=1024;H=1024;x,y=np.meshgrid(np.arange(W),np.arange(H))
src=np.asarray(Image.open(P/'plaster.jpg').resize((W,H)),np.float32)
s=src@np.array([.24,.65,.11]);s=(s-np.mean(s))*.41
def low(shape,sm):
 a=rng.normal(0,1,shape);a=gaussian_filter(a,sm,mode='wrap');return a/(np.std(a)+1e-9)
broad=low((H,W),22);tiny=low((H,W),2.8);smoke=low((H,W),(44,8))
paint=np.stack([204.0+s+1.8*broad+tiny*.55,202+s+1.75*broad+tiny*.56,193+s+.8*broad+tiny*.66],axis=-1)
# Orientation is vertical on each wing; very slight tint drift is useful under the shader's building color.
for a,b,t in [(0,342,[1,1,-1]),(342,682,[3,.3,-2]),(682,1024,[-6,-3,-2])]:paint[:,a:b,:]+=np.asarray(t)
paint-=np.minimum(3.2,np.maximum(0,smoke-1)*3.9)[...,None]
im=Image.fromarray(np.uint8(np.clip(paint,0,255))).convert('RGBA');d=ImageDraw.Draw(im)
def rr(box,c,outline=None,width=1,r=1):d.rounded_rectangle([int(a) for a in box],radius=r,fill=c,outline=outline,width=width)
def li(pts,c,w=1):d.line([(round(x),round(y)) for x,y in pts],fill=c,width=w)
def grayshade(shapes,blur,opacity,colour=(63,57,46)):
 global im,d
 mask=Image.new('L',(W,H));q=ImageDraw.Draw(mask);shapes(q);mask=mask.filter(ImageFilter.GaussianBlur(blur)).point(lambda v:int(v*opacity))
 sh=Image.new('RGBA',(W,H),(*colour,0));sh.putalpha(mask);im=Image.alpha_composite(im,sh);d=ImageDraw.Draw(im)
def boxmask(box):
 return lambda dd:dd.rectangle(tuple(int(t) for t in box),fill=255)
C=[0,342,682,1024]
# Segmented shallow stucco pilasters and floor string courses; adjacent wings have different profiles/floor heights.
for wing in range(3):
 L,Rt=C[wing:wing+2]
 for j in range(1,5):
  yy=round(j*H/5)+(-7 if wing==1 else 4 if wing==2 else 0)
  if (wing+j)%4==1:continue
  grayshade(boxmask((L,yy+1,Rt,yy+5)),2.4,.32)
  d.rectangle((L,yy-2,Rt,yy+1),fill=['#c9c9ba','#d2cbbd','#c1c1b4'][wing]);li([(L,yy-2),(Rt,yy-2)],'#d6d4c6')
 for cx in [L+4,Rt-5]:
  grayshade(boxmask((cx+1,0,cx+4,H)),1.7,.18)
  d.rectangle((cx-1,0,cx+1,H),fill='#c5c1b0')
# Downpipes with fixes; different alignments avoid symmetric wallpaper.
for xx,shade in ((342-12,'#777f76'),(682+21,'#8e8170'),(1004,'#888b80')):
 li([(xx+4,0),(xx+4,H)],'#aaa293',5);li([(xx,0),(xx,H)],shade,5);li([(xx-1,0),(xx-1,H)],'#a5aa9d')
 for yy in range(17,H,107):
  li([(xx-4,yy),(xx+4,yy+1)],'#71746a',2);li([(xx-2,yy-1),(xx+3,yy)],'#bcbbac')
src=Image.open(P/'windows.webp').convert('RGBA')
win=[src.crop(((i%2)*512,(i//2)*512,(i%2+1)*512,(i//2+1)*512)) for i in range(4)]
def closed(cx,top,w,h,shade,half=False):
 l=int(cx-w/2);t=int(top);w=int(w);h=int(h)
 shade=np.array(shade);dark=tuple(np.clip(shade*.68,0,255).astype(int));hi=tuple(np.clip(shade*1.12+5,0,255).astype(int));main=tuple(shade.astype(int))
 grayshade(boxmask((l+3,t+2,l+w+4,t+h+5)),2.4,.68)
 rr((l-2,t-2,l+w+2,t+h+2),(146,139,119),r=1);rr((l,t,l+w,t+h),dark)
 for side in range(2):
  a=l+side*w/2+1;b=l+(side+1)*w/2-1
  rr((a,t+1,b,t+h-1),main,outline=dark)
  for bit in range(2):
   ya=t+h*.49*bit+5;yb=t+h*.49*(bit+1)-4
   rr((a+4,ya,b-4,yb),dark)
   for qy in np.arange(ya+2,yb,4.3):
    li([(a+5,qy),(b-5,qy)],hi);li([(a+5,qy+1),(b-5,qy+1)],main)
 li([(l-4,t+h+3),(l+w+5,t+h+3)],'#bcb6a4',4);li([(l-4,t+h+2),(l+w+5,t+h+2)],'#d7cdb7')
def balcony(cx,yy,w,height,pots=True):
 left=cx-w/2;right=cx+w/2
 grayshade(boxmask((left+1,yy+3,right+5,yy+10)),3.3,.45)
 rr((left-2,yy-2,right+1,yy+4),'#9d9682');li([(left-2,yy-3),(right,yy-3)],'#d5c9ae',3)
 # Two slightly tapered corbels under the concrete; soffit stays dark.
 for qx in [left+9,right-10]:
  d.polygon([(int(qx),int(yy+3)),(int(qx+7),int(yy+3)),(int(qx+1),int(yy+11))],fill='#a19a84')
 top=yy-height
 for qx in np.arange(left+2,right,7):
  li([(qx,yy-3),(qx,top+2)],'#424b43',2)
  if int(qx)%3:
   b=(qx+1,top+(height-4)*.37,qx+6,top+(height-4)*.75);d.arc(tuple(round(v) for v in b),65,311,fill='#454e46',width=1)
 li([(left,top),(right,top)],'#485248',3);li([(left,top-1),(right,top-1)],'#777f70')
 li([(left,yy-7),(right,yy-7)],'#495147',2)
 if pots:
  for qx in (cx-.18*w,cx+.13*w):
   if rng.random()<.38:continue
   a=qx-6;b=qx+8;py=yy-9
   d.polygon([(a,py-8),(b,py-8),(b-2,py+1),(a+1,py+1)],fill='#995f49');li([(a-1,py-8),(b+1,py-8)],'#b17c61',2)
   for _ in range(43):
    dx,dy=rng.normal(0,5.8),-abs(rng.normal(4.8,5));col=['#59663f','#53653d','#768356','#687c4b','#455a39','#906156'][rng.integers(6)]
    qy=py-9+dy;d.ellipse((qx+dx-2,qy-1,qx+dx+2,qy+2),fill=col)
 elif int(cx)%2==0:
  # Low-contrast hanging towel, occasional not every railing.
  cc=cx-.20*w;rr((cc,top+9,cc+13,top+height-3),'#ddd8be');li([(cc+1,top+10),(cc+1,top+height-4)],'#bebba7')
cells={}
for row in range(5):
 for col in range(6):
  wing=col//2;cx=(col+.5)*W/6+[0,3,-3,3,-3,1][col]
  floor=(row+1)*H/5+(-7 if wing==1 else 4 if wing==2 else 0);ww=[112,118,110,111,113,106][col]+rng.integers(-7,8)
  hh=[128,137,126,131,133][row]+rng.integers(-6,6);top=floor-31-hh;bot=top+hh
  cells[(row,col)]=(cx,bot,ww)
  closedpair=(row,col) in {(0,1),(0,4),(1,2),(2,1),(3,4),(3,5),(4,0)}
  if closedpair:
   closed(cx,top+4,ww*.66,hh*.91,[(100,104,82),(73,96,78),(77,87,75),(113,106,83)][(col+row)%4])
  else:
   k=([0,3,1,0,2,1,3][(col*3+row*2+wing*2)%7]);a=win[k]
   if (row+col)%4==1:a=ImageOps.mirror(a)
   a=a.resize((int(ww),int(hh)),Image.Resampling.LANCZOS)
   im.alpha_composite(a,(int(cx-ww*.5),int(top)))
   # Occasional narrow canvas roller shade over a fraction of the left-hand glazing.
   if (row*6+col) in [2,15,19,29]:
    l=cx-ww*.22;r=cx+ww*.18;t=top+hh*.10;b=t+hh*rng.uniform(.12,.24)
    rr((l,t,r,b),'#c7be9e');li([(l,b),(r,b)],'#928f77',2)
 # A few irregular exposed telephone/electrical lines, subtly visible from the far camera.
for row,col,wide in [(1,0,1.03),(2,3,1.06),(3,1,1.10),(3,4,1.09),(4,2,1.03),(1,4,2.04)]:
 cx,yy,ww=cells[(row,col)];mid=cx+(W/6*.49 if wide>2 else 0)
 balcony(mid,yy+3,(ww*.88 if wide<2 else W/6+ww*.85),25+rng.integers(0,7),(col+row)%3!=1)
for x0,x1,yy in ((17,323,589),(351,665,206),(704,989,812)):
 pts=[(q,yy+4*np.sin(np.pi*(q-x0)/(x1-x0))+.007*(q-x0)) for q in np.linspace(x0,x1,50)];li(pts,'#817e6e',1)
for cx,cy in ((17,449),(650,420),(982,656),(365,868),(319,160)):
 rr((cx,cy,cx+10,cy+7),'#a9a99a',outline='#8d917f');li([(cx+3,cy+2),(cx+7,cy+2)],'#d2cdb5')
# Physical repeat boundaries sit in plain stucco. Enforce a very thin periodic blend to avoid an edge glint.
a=np.asarray(im.convert('RGB'),np.float32).copy()
for ax in [0,1]:
 a=np.swapaxes(a,0,ax);lo=a[:4].copy();rev=a[-4:][::-1].copy();wt=(.5*np.linspace(1,0,4)**1.8)[:,None,None]
 a[:4]=lo*(1-wt)+rev*wt;a[-4:]=(rev*(1-wt)+lo*wt)[::-1];a=np.swapaxes(a,0,ax)
img=Image.fromarray(np.uint8(np.clip(a,0,255)));img.save(P/'city-front-varied.webp',quality=91,method=6)
data={'albedo':'city-front-varied.webp','pixelSize':[W,H],'repeatMeters':[14.0,13.0],'alternativeRepeatMeters':[16.4,15.3],'columns':6,'floors':5,'description':'Original far-field, tintable residential facade with varied shutters, Juliet balconies, wrought iron, projecting planters, French doors, downpipes and string courses.'}
(P/'city-front-varied.json').write_text(json.dumps(data,indent=2)+'\n')
img.resize((640,640),Image.Resampling.LANCZOS).save(D/'far-facade-study.jpg',quality=85,optimize=True)
print(data,(P/'city-front-varied.webp').stat().st_size)
