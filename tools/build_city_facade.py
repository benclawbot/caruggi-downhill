"""Produce a cooked metric distant facade; no runtime image composition/driver differences."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
import random
P=Path(__file__).resolve().parents[1]/'dist/assets/materials'
r=random.Random(370);wall=Image.open(P/'plaster.jpg').convert('RGB').resize((1024,1024),Image.Resampling.LANCZOS);win=Image.open(P/'windows.webp').convert('RGBA')
d=ImageDraw.Draw(wall,'RGBA')
for j in range(3):
 y=j*341
 for i in range(3):
  xx=int((i+.13)*341); yy=y+25;index=(i*3+j)%4;ict=win.crop(((index%2)*512,(index//2)*512,(index%2+1)*512,(index//2+1)*512))
  ict=ict.crop(ict.getchannel('A').getbbox());ict.thumbnail((245,250),Image.Resampling.LANCZOS);w,h=ict.size
  d.rectangle([xx+6,yy+10,xx+w+10,yy+h+11],fill=(52,46,40,54));wall.paste(ict,(xx,yy),ict)
  d.rectangle([xx-4,yy+h,xx+w+5,yy+h+7],fill=(166,156,139,225));d.rectangle([xx-5,yy+h+7,xx+w+5,yy+h+12],fill=(94,86,73,150))
 d.rectangle([0,y+314,1024,y+317],fill=(74,64,48,111));d.rectangle([0,y+309,1024,y+314],fill=(224,215,192,150))
d.rectangle([8,0,13,1024],fill=(103,102,91,160));d.rectangle([13,0,15,1024],fill=(220,213,190,140))
wall.save(P/'city-front.webp',quality=91,method=6)

