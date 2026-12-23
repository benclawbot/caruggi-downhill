#!/usr/bin/env python3
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parents[2];out=root/'docs/v2-qa';qa=root/'docs/qa'
def f(s,t):return ImageFont.truetype(str(root/'dist/assets/fonts'/('barlow-condensed-bold.ttf' if t else 'dm-mono.ttf')),s)
def make(title,sub,rows,dest,w=1320):
 pad=24;gap=14;tw=(w-pad*2-gap)//2;th=round(tw*9/16);rh=th+52;header=98;h=header+len(rows)*rh+pad
 im=Image.new('RGB',(w,h),(26,34,33));d=ImageDraw.Draw(im);d.text((pad,12),title,font=f(40,1),fill=(247,238,218),anchor='lt');d.text((pad,60),sub,font=f(16,0),fill=(190,200,190),anchor='lt')
 for j,r in enumerate(rows):
  for i,(src,cap) in enumerate(r):
   x=pad+i*(tw+gap);y=header+j*rh;fr=Image.open(src).convert('RGB').resize((tw,th),Image.Resampling.LANCZOS);im.paste(fr,(x,y));d.text((x+2,y+th+10),cap,font=f(18,0),fill=(236,221,196),anchor='lt')
 im.save(dest,'JPEG',quality=88,subsampling=0,optimize=True)
make('CARUGGI DOWNHILL  /  V2','Real game frames at rider height. Full material profile; no reference footage.',[
 [(qa/'hero/egl-0025.jpg','025 m  /  Netted launch chute'),(qa/'hero/egl-0435.jpg','435 m  /  Pratone timber bank')],
 [(qa/'hero/egl-0790.jpg','790 m  /  Residential shutters and glass'),(qa/'hero/egl-1194p5.jpg','1,195 m  /  Rose arch and fanlight')],
 [(qa/'hero/egl-1222.jpg','1,222 m  /  Stone wall and drain guard'),(qa/'hero/egl-2142.jpg','2,142 m  /  Zecca finish approach')]],out/'gameplay-contact.jpg')
ss=[('0025','25 m · Righi chute'),('0433','433 m · timber bank'),('1194p5','1,194.5 m · salmon arch'),('1222','1,222 m · drain guard')]
make('V1.1   /   V2','Same station, local road offsets, eye height, relative yaw, pitch, roll and field of view.',[
 [(out/('v'+v+'-matched')/('egl-'+s+'.jpg'),label+'  /  '+name) for v,label in [('1','V1.1'),('2','V2')]] for s,name in ss],out/'matched-contact.jpg')
