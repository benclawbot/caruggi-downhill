#!/usr/bin/env python3
"""Construct four originally authored Genoese-style entrances with CC0 photographed material grain."""
from pathlib import Path
import json,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from build_materials import OUT,DOC,arrim,luma,vec,ss,jpg
def make(i):
 rng=np.random.default_rng(74623+i*231);w,h=384,640;y,x=np.mgrid[:h,:w].astype(float);g=rng.normal(size=(h,w));r=np.asarray(Image.open(OUT/'wood.jpg').resize((h,w)).transpose(Image.Transpose.ROTATE_90).resize((w,h)),float)
 gr=luma(r);gr=gr-np.median(gr);sm=np.asarray(Image.open(OUT/'plaster.jpg').resize((w,h)),float);st=luma(sm)-np.median(luma(sm));acc=np.zeros((h,w,3))+np.array([63,61,53])+vec(st*.26+g*1.5)
 colors=[[100,66,43],[59,85,75],[104,115,111],[57,56,52]]
 col=np.array(colors[i],float);b=Image.new('RGB',(w,h));stcol=np.array([172,166,145])
 def mask(x0,y0,x1,y1):return np.minimum.reduce([x-x0,x1-x,y-y0,y1-y])
 def coat(c,t):
  a=np.asarray(c);t=np.asarray(t)
  return np.broadcast_to(a,(h,w,3))+vec(np.broadcast_to(t,(h,w)))
 def put(m,c,t=0):
  nonlocal acc
  a=np.clip(m,0,1)[...,None];acc=acc*(1-a)+coat(c,t)*a
 def block(rect,c,t=0):put(mask(*rect)+.5,c,t)
 def frame(rec,th,c,t=0,bevel=3):
  x0,y0,x1,y1=rec;d=mask(*rec);inc=mask(x0+th,y0+th,x1-th,y1-th)
  # Optical shadow from raised moulding and stained dirt in its recess.
  ed=np.exp(-np.maximum(d,0)/bevel);ix=np.minimum(1,np.abs(d-(x-x0)))<.1;iy=np.minimum(1,np.abs(d-(y-y0)))<.1;rx=np.minimum(1,np.abs(d-(x1-x)))<.1;ry=np.minimum(1,np.abs(d-(y1-y)))<.1
  prof=ed*(ix*14+iy*23-rx*13-ry*25)-10*np.exp(-np.maximum(-inc,0)/2.9)
  put(np.clip(d+.5,0,1)*(1-np.clip(inc+.5,0,1)),c,t+prof)
 # Projected stone lintel and light-catching cills, dark jamb and door leaf flush inside.
 frame((7,4,w-8,h-5),15,stcol,st*.41+g*1.7,4)
 frame((21,18,w-22,h-16),10,stcol*.52,st*.28+g*1.2,3)
 block((31,29,w-32,h-19),col,gr*.65+g*1.55)
 if i!=2:
  # Thin, unobtrusive joints rather than black line art.
  seamx=(w/2 if i in (0,3) else w-80);put(np.exp(-((x-seamx)/1.6)**2)*np.clip((y-32)/8,0,1)*np.clip((h-y-26)/9,0,1),col*.36)
  frame((32,29,w-33,h-21),8,col*.97,gr*.51,3)
  if i==1:
   xr=[(54,w-56)];he=[(81,276),(297,451),(471,566)]
  else:
   xr=[(53,w/2-14),(w/2+14,w-54)];he=[(70,265),(284,451),(469,565)]
  for xx0,xx1 in xr:
   for yy0,yy1 in he:
    block((xx0,yy0,xx1,yy1),col*.62,gr*.55+g*1.5)
    frame((xx0,yy0,xx1,yy1),7,col*1.12,gr*.35,2.4);frame((xx0+6,yy0+6,xx1-6,yy1-6),5,col*.78,gr*.33,2)
    block((xx0+13,yy0+13,xx1-13,yy1-13),col*.97,gr*.7+g*1.2)
    frame((xx0+13,yy0+13,xx1-13,yy1-13),7,col*.95,gr*.39,3)
  if i==3:
   # Glazed upper panes with a custom painted reflected alley, curtain and ornamental iron.
   for xx0,xx1 in xr:
    rec=(xx0+14,84,xx1-14,253);dy=(y-84)/170;reflection=68+np.clip(1-dy,0,1)*40+5*np.sin(x*.057+y*.012)+gr*.04
    block(rec,[0,7,9],reflection+g*.8)
    for k in (-1,0,1):
     center=(xx0+xx1)/2+k*(xx1-xx0)*.25;rod=(x-center-3.1*np.sin(y*.041));mask2=ss((1.65-abs(rod))*2)*np.clip(mask(*rec),0,1)
     put(mask2,col*.62+5,g*.8)
    for yp in (110,199):block((xx0+14,yp,xx1-14,yp+3),col*.83,g*.8)
 else:
  # Painted zinc roller shutter: worn contact below each corrugation, rollers occluded by edge guides.
  rid=(y-42)%17;edge=ss((rid-.9)/2)*ss((15.9-rid)/2)
  face=np.cos((rid-3)/17*np.pi)*13+12*np.exp(-((rid-2)/2.5)**2)-19*(1-edge)+np.clip(gr,-23,23)*.20
  block((37,38,w-39,h-32),col,face+g*3.2);frame((32,28,w-33,h-25),7,col*.52,g*2,2)
  block((58,53,w-59,83),col*.89,gr*.17+g*1.2)
 # Ground-level splatter and edge flaking in clear scale.
 soil=.25*ss((y/h-.82)/.16)*(np.clip((g+.4)*.9,0,1));put(soil,col*.39,gr*.2)
 out=arrim(acc);d=ImageDraw.Draw(out)
 brass=(155,126,81) if i in (0,1) else (132,139,132);hx=int(w*(.73 if i in (1,2) else .54));hy=int(h*(.57 if i!=2 else .83))
 if i!=2:
  d.rounded_rectangle((hx-5,hy-16,hx+9,hy+24),radius=4,fill=(54,49,38),outline=(81,77,61),width=2)
  d.ellipse((hx-4,hy-11,hx+7,hy+1),fill=brass);d.rounded_rectangle((hx-23,hy-8,hx+5,hy),radius=3,fill=brass,outline=tuple(max(0,a-24)for a in brass),width=2)
  d.line((hx-21,hy-7,hx-3,hy-7),fill=(193,171,124),width=1);d.ellipse((hx,hy+7,hx+3,hy+10),fill=(23,27,26))
  if i in (0,1):d.rounded_rectangle((88,420,148,433),radius=2,fill=brass,outline=(56,60,50),width=2);d.rectangle((94,425,143,429),fill=(45,44,36))
 else:
  for hx in (105,267):d.rounded_rectangle((hx-16,hy,hx+16,hy+6),radius=2,fill=(49,53,51));d.line((hx-13,hy+1,hx+13,hy+1),fill=(130,137,127),width=1)
 # Brass bell plate and keyways. No street numbers or brands.
 if i==3 or i==1:
  d.rounded_rectangle((w-29,342,w-18,377),radius=2,fill=(130,124,99),outline=(72,69,58),width=1)
  for j in range(3):d.rectangle((w-27,346+j*9,w-21,349+j*9),fill=(190,180,148));d.point((w-20,347+j*9),fill=(42,40,36))
 return out
def main():
 out=Image.new('RGB',(1024,1024));proof=Image.new('RGB',(4*216,396),(42,43,38))
 for i in range(4):
  t=make(i);out.paste(t.resize((512,512),Image.Resampling.LANCZOS),((i%2)*512,(i//2)*512));t.thumbnail((213,375),Image.Resampling.LANCZOS);proof.paste(t,(216*i,6))
 out.save(OUT/'doors.webp','WEBP',quality=90,method=6);jpg(proof,DOC/'door-contact-sheet.jpg',85)
 rec={'albedo':'doors.webp','columns':2,'rows':2,'pixelSize':[1024,1024],'source':'Original carved and metal entrance designs with derived CC0 timber and limewash grain','cells':['walnut double door','green painted paneled door','zinc shop shutter','glazed iron entrance']};(OUT/'doors.json').write_text(json.dumps(rec,indent=2)+'\n')
 for f in [OUT/'manifest.json',OUT/'architecture.json']:
  d=json.loads(f.read_text());d['doorAtlas']=rec;f.write_text(json.dumps(d,indent=2)+'\n')
if __name__=='__main__':main()
