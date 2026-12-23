#!/usr/bin/env python3
"""Create the release images from a real HUD-free frame captured by the game renderer.
The 16:9 global gallery artwork is an unembellished derivative of the recorded gameplay frame.
The 3:1 repository cover is bespoke editorial artwork composited with the same frame.
Usage: python tools/build_cover.py path/to/egl-NNNN.jpg --station 122 --gallery-frame optional.jpg
"""
from pathlib import Path
import numpy as np, json, subprocess, argparse, hashlib, math, re, shutil
from PIL import Image,ImageDraw,ImageFont,ImageOps,ImageFilter
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/cover'
def font(file,size):return ImageFont.truetype(str(ROOT/'dist/assets/fonts'/file),size)
def tracking(draw,text,xy,fn,fill,space=2.5):
 x,y=xy
 for c in text:draw.text((int(x),y),c,font=fn,fill=fill,anchor='lt');x+=fn.getlength(c)+space
 return x
def place(draw,text,xy,fn,fill,anchor='lt'):draw.text(xy,text,font=fn,fill=fill,anchor=anchor,stroke_width=0)
def fade(t):t=np.clip(t,0,1);return t*t*(3-2*t)
def intact(im,size):return ImageOps.fit(im,size,method=Image.Resampling.LANCZOS,centering=(.5,.5))
def svgData(): # node is also the project's runtime for tests
 js="""import{sampleCourse,zones,length as L}from './dist/course.mjs';console.log(JSON.stringify({profile:Array.from({length:161},(_,i)=>sampleCourse(L*i/160).y),zones:zones.map(z=>[z.from,z.to,z.name]),length:L}))"""
 return json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=ROOT,text=True))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def paint(frame,gallery,station,loading=None):
 OUT.mkdir(parents=True,exist_ok=True);W,H=1920,640;src=Image.open(frame).convert('RGB');gs=Image.open(gallery).convert('RGB')
 gw,gh=gs.size
 # Preserve full native height and sizing rather than enlarging inspection captures.
 GW=min(1920,gw);GH=round(GW*9/16)
 clean=intact(gs,(GW,GH))
 clean.save(OUT/'caruggi-downhill-gallery.webp','WEBP',quality=91,method=6)
 pristine=gallery.suffix.lower() in ('.jpg','.jpeg') and (gw,gh)==(GW,GH)
 if pristine:shutil.copyfile(gallery,OUT/'caruggi-downhill-gallery.jpg')
 else:clean.save(OUT/'caruggi-downhill-gallery.jpg','JPEG',quality=92,optimize=True,subsampling=0)
 data=svgData();z=next((q for q in data['zones'] if q[0]<=station<q[1]),data['zones'][-1]);profile=np.array(data['profile'])
 # The right 65% is a real scene, cropped optically once. 0.67 vertical centering keeps the cockpit near the bottom.
 BX=633;rw=W-BX
 art=ImageOps.fit(src,(rw,H),method=Image.Resampling.LANCZOS,centering=(.50,.69))
 rim=Image.new('RGB',(W,H));rim.paste(art,(BX,0))
 # Thin print-grain and abstract cut-paper steps are purposeful graphic design, never passed off as gameplay.
 X,Y=np.meshgrid(np.arange(W,dtype=float),np.arange(H,dtype=float));rng=np.random.default_rng(9318);grain=rng.normal(0,1.13,(H,W))
 wedge=5*np.sin((X*.0009+Y*.0033))+3*np.exp(-((X-180.)/420)**2)
 ink=np.stack([26+wedge+grain,32+wedge+grain,31+wedge*.7+grain],axis=-1)
 pil=Image.fromarray(np.uint8(np.clip(ink,0,255)));d=ImageDraw.Draw(pil)
 # Contour-grain hypsometric arcs stay near the margins. Each is quiet enough to disappear at 360px preview size.
 for j in range(19):
  pts=[]
  for y in range(-20,H+24,4):
   t=y/H;x=-86+j*12+23*math.sin(t*7.7+j*.07)+22*math.cos(t*3.43)+.14*y
   pts.append((x,y))
  d.line(pts,fill=(49,56,51),width=1)
 for j in range(9):
  points=[(530+j*16+t*.32,10+t+8*math.sin(t/69+j*.43))for t in range(-110,620,7)]
  d.line(points,fill=(41,47,43),width=1)
 bg=np.asarray(pil,dtype=float);img=np.asarray(rim,dtype=float)
 # A restrained, continuous feather rather than an opaque rectangle or halo around the rider.
 start=665+Y*.12;weight=fade((X-start)/180)
 final=Image.fromarray(np.uint8(np.clip(bg*(1-weight[...,None])+img*weight[...,None],0,255)));dr=ImageDraw.Draw(final)
 paper=(244,235,212);orange=(246,126,73);wash=(178,191,175);mono='dm-mono.ttf';display='barlow-condensed-bold.ttf'
 # Small unbranded marshal / course tape mark and local locator.
 dr.polygon([(60,61),(77,61),(66,81),(49,81)],fill=orange);dr.polygon([(82,61),(92,61),(81,81),(71,81)],fill=orange)
 tracking(dr,'GENOVA   /   ITALIA',(110,63),font(mono,21),paper,2.4)
 tracking(dr,'URBAN MTB',(58,133),font(mono,18),orange,3.9)
 # Tightly tracked giant masthead in the same condensed face as the game UI.
 titlefont=font(display,149)
 place(dr,'CARUGGI',(54,166),titlefont,paper);place(dr,'DOWNHILL',(52,291),titlefont,paper)
 dr.line([(60,447),(622,447)],fill=(102,109,95),width=1)
 # Tiny profile and two meaningful metrics, directly from the course data.
 speedfont=font(display,50);small=font(mono,15);mn,mx=profile.min(),profile.max();px,py,pw,ph=60,524,241,35
 pt=[(px+j/(len(profile)-1)*pw,py-(v-mn)/(mx-mn)*ph) for j,v in enumerate(profile)]
 dr.line([(px,py+2),(px+pw,py+2)],fill=(84,94,83),width=1);dr.line(pt,fill=wash,width=2)
 for xx,yy in (pt[0],pt[-1]):dr.ellipse((xx-3,yy-3,xx+3,yy+3),fill=orange)
 tracking(dr,'ROUTE PROFILE',(60,550),small,wash,1.2)
 place(dr,f"{data['length']/1000:.2f} KM",(348,478),speedfont,paper);tracking(dr,'COURSE',(350,550),small,wash,1.6)
 place(dr,f'{abs(profile[0]-profile[-1]):.0f} M',(531,478),speedfont,paper);tracking(dr,'DESCENT',(533,550),small,wash,1.6)
 # Caption reads as cover typography, not fake in-game UI. Compact minimum title safe area.
 cap='IN-GAME VIEW   /   '+z[2].upper()
 fn=font(mono,15);w=fn.getlength(cap)+34;left=W-44-w;dr.rounded_rectangle([left,35,W-44,67],radius=4,fill=(31,37,34));place(dr,cap,(left+17,44),fn,paper)
 final.save(OUT/'caruggi-downhill-hero.webp','WEBP',quality=92,method=6)
 final.save(OUT/'caruggi-downhill-hero.jpg','JPEG',quality=93,subsampling=0,optimize=True)
 digest={'title':'Caruggi Downhill','stationMetres':station,'sector':z[2],'capture':Path(frame).name,'captureSha256':sha(Path(frame)),'gallerySource':Path(gallery).name,'gallerySourceSha256':sha(Path(gallery)),'galleryStyle':'unlettered native game frame, 16:9','heroStyle':'repository cover: original editorial typography and elevation line beside native gameplay frame, 3:1','outputs':{}}
 def sourcepath(f):
  try:return str(f.resolve().relative_to(ROOT))
  except ValueError:return f.name
 m=re.search(r'(?:egl-|station-)([0-9]+)',gallery.stem)
 gsM=int(m[1]) if m else (station if gallery.resolve()==frame.resolve() else None)
 gz=next((q[2] for q in data['zones'] if gsM is not None and q[0]<=gsM<q[1]),None)
 digest['capturePath']=sourcepath(frame);digest['gallerySourcePath']=sourcepath(gallery)
 digest['captureNativeSize']=list(src.size);digest['gallerySourceNativeSize']=list(gs.size)
 digest['galleryStationMetres']=gsM;digest['gallerySector']=gz
 digest['galleryJpegIsExactCapture']=pristine
 digest['coverImageLicense']='CC-BY-SA-4.0'
 for s in ['caruggi-downhill-hero.jpg','caruggi-downhill-hero.webp','caruggi-downhill-gallery.webp','caruggi-downhill-gallery.jpg']:
  p=OUT/s;digest['outputs'][s]={'size':list(Image.open(p).size),'bytes':p.stat().st_size,'sha256':sha(p)}
 if loading:
  load=Image.open(loading).convert('RGB');load.thumbnail((1280,720),Image.Resampling.LANCZOS);dst=ROOT/'dist/assets/loading.webp';load.save(dst,'WEBP',quality=83,method=5)
  digest['loading']={'path':sourcepath(dst),'source':sourcepath(loading),'description':'V3 1,585 m residential street, resized directly from final native rider frame.','size':list(load.size),'sha256':sha(dst),'sourceSha256':sha(loading)}
 (OUT/'artwork.json').write_text(json.dumps(digest,indent=2)+'\n')
 print(json.dumps(digest,indent=2))
if __name__=='__main__':
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('frame',type=Path);ap.add_argument('--gallery-frame',type=Path);ap.add_argument('--station',type=int,required=True);ap.add_argument('--loading-frame',type=Path);a=ap.parse_args();paint(a.frame,a.gallery_frame or a.frame,a.station,a.loading_frame)
