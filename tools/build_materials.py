#!/usr/bin/env python3
"""Rebuild the shipped tactile materials for Caruggi Downhill. Needs Python, Pillow, numpy, scipy; offline after first fetch.
All third-party input is CC0 Poly Haven texture data (not thumbnail renders). No references from videos are used.
Usage: python tools/build_materials.py (from any directory).
"""
import argparse, concurrent.futures as cf, functools, hashlib, json, os, tempfile, time, urllib.request
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates

HERE=Path(__file__).resolve().parents[1]
OUT=HERE/'dist/assets/materials'
DOC=HERE/'docs/art'
CACHE=Path(os.getenv('DISCESA_ART_CACHE',str(Path(tempfile.gettempdir())/'discesa-ph-cache')))
UA={'User-Agent':'Discesa-MaterialBuilder/1.0 (https://github.com/benclawbot; offline game asset authoring)'}
sources={
 'plaster':('plastered_wall_02',(209,201,187),.25), # pale physical color with natural crevices; instance tint provides paint pigment
 'plaster_spalled':('plaster_stone_wall_01',(194,187,171),.29),
 'stone':('old_stone_wall',(141,136,123),.66),
 'brick':('red_brick',(152,100,77),.8),
 'flagstone':('monastery_stone_floor',(139,133,120),.61),
 'cobble':('cobblestone_pavement',(132,128,119),.65),
 'stair':('granite_tile_04',(153,146,133),.72),
 'wood':('wood_planks',(155,131,100),.74),
 'asphalt':('asphalt_04',(94,93,88),.42),
 'roof':('clay_roof_tiles',(160,105,83),.65),
 'dirt':('dirt_floor',(121,112,86),.65)
}
AUTHORS={};records={}
def fetch(url,f,md5=None):
 f.parent.mkdir(parents=True,exist_ok=True)
 if f.exists() and (not md5 or hashlib.md5(f.read_bytes()).hexdigest()==md5): return f
 err=None
 for attempt in range(4):
  try:
   with urllib.request.urlopen(urllib.request.Request(url,headers=UA),timeout=40) as r:data=r.read()
   if md5 and hashlib.md5(data).hexdigest()!=md5: raise ValueError('Published source MD5 mismatch: '+url)
   temp=f.with_suffix(f.suffix+'.part');temp.write_bytes(data);temp.replace(f);return f
  except (OSError,ValueError) as e:
   err=e;time.sleep(1+attempt)
 raise RuntimeError(f'Failed to obtain {url}: {err}')
def meta(path):
 return json.loads(fetch('https://api.polyhaven.com/'+path,CACHE/(path.replace('/','-').replace('?','_')+'.json')).read_text())
def arrim(a,mode=None):return Image.fromarray(np.uint8(np.clip(np.rint(a),0,255)),mode=mode) if mode else Image.fromarray(np.uint8(np.clip(np.rint(a),0,255)))
def jpg(img,p,q,sub=0):img.save(p,'JPEG',quality=q,optimize=True,subsampling=sub,progressive=False)
def ss(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def color_mix(a,b,w):return a*(1-w[...,None])+b*w[...,None]
def luma(a):return .2126*a[...,0]+.7152*a[...,1]+.0722*a[...,2]
def vec(a):return np.stack([a,a,a],-1)
def heal_edges(im):
 # Some scans are authored with a deliberate border board; a thin toroidal blend protects
 # against per-map source cropping and JPEG edge ringing. Preserve the interior detail spectrum.
 a=np.asarray(im,np.float32).copy();R=max(3,min(20,im.width//48))
 for axis in (0,1):
  a=np.swapaxes(a,0,axis)
  low=a[:R].copy();high=a[-R:][::-1].copy()
  w=(.5*(1-ss(np.arange(R,dtype=np.float32)/(R-1)))).reshape((R,)+(1,)*(a.ndim-1))
  a[:R]=low*(1-w)+high*w;a[-R:]=(high*(1-w)+low*w)[::-1]
  a=np.swapaxes(a,0,axis)
 return arrim(a)
def make_stair_faces(maps):
 # The input is scanned granite; strip the scan's narrow, square indoor-grout pattern.
 # The scene itself supplies the actual step nosings. Brown-grey worn stone faces get long
 # independently staggered lateral cuts, not a regular bathroom-tile grid.
 n=maps['albedo'].width;y,x=np.mgrid[:n,:n].astype(np.float32)
 gray=luma(np.asarray(maps['albedo'],np.float32))
 def seam(axis):
  lines=np.median(gray,axis=axis);ids=np.where(gaussian_filter(lines,6,mode='wrap')-lines>7)[0]
  ix=np.arange(n);d=np.min(np.abs((ix[:,None]-ids[None,:]+n/2)%n-n/2),axis=1)
  return (1-ss((d-1)/7)).astype(np.float32)
 mx=seam(0)[None,:];my=seam(1)[:,None]
 lo=pnoise(n,721,13);hi=pnoise(n,183,68)
 # A joint winding slightly across the depth of a large hand-cut stone; physical step faces
 # use narrow v coordinates so only one seam appears per 1–1.5 metres.
 shape=(x/n*1.5+lo*.0015+.045*np.sin(y/n*np.pi*2.))%1
 # x must repeat in the enclosing tile: two 1.4 m long blocks per 2.8 m.
 shape=(x/n*2+lo*.0015+.045*np.sin(y/n*np.pi*2))%1
 d=np.minimum(shape,1-shape)*n/2;line=1-ss((d-.55)/1.65)
 for k,im in list(maps.items()):
  a=np.asarray(im,np.float32);ex=mx[...,None] if a.ndim==3 else mx;ey=my[...,None] if a.ndim==3 else my
  a=a*(1-ex)+np.roll(a,31,axis=1)*ex;a=a*(1-ey)+np.roll(a,39,axis=0)*ey
  if k=='albedo':a=a*.92+(np.median(a,axis=(0,1))[None,None,:])*.08+vec(-32*line+hi*.8)
  elif k=='roughness':a=139+.18*a+15*line+2.1*hi
  else:
   a[...,0]+=np.gradient(line,axis=1)*46;a[...,1]-=np.gradient(line,axis=0)*46
  maps[k]=arrim(a)

def read_scan(name):
 id,target,sat=sources[name]; info=INDEX[id]; maps=meta('files/'+id)
 data={}; used={}
 for out,k in (('albedo','Diffuse'),('normal','nor_gl'),('roughness','Rough')):
  found=next((x for x in maps if x.lower() in ([k.lower(),'color','diff','albedo','basecolor'] if k=='Diffuse' else [k.lower(),'normalgl'] if k=='nor_gl' else ['rough','roughness'])),None)
  if not found:raise KeyError(f'{id}: no {k}: {list(maps)}')
  f=maps[found]['1k'].get('jpg') or maps[found]['1k']['png'];used[out]=dict(url=f['url'],md5=f['md5'])
  asset=fetch(f['url'],CACHE/(id+'-'+out+'.'+f['url'].split('.')[-1]),f['md5'])
  with Image.open(asset) as im: data[out]=im.convert('L' if out=='roughness' else 'RGB').resize((1024,1024),Image.Resampling.LANCZOS)
 a=np.asarray(data['albedo'],np.float32)/255
 mu=np.mean(a,(0,1)); neutral=np.clip(a/(.03+mu),.05,3.1); y=luma(neutral)
 rel=vec(y)*(1-sat)+neutral*sat
 # Compression of extremes only; preserve real wear and local color variation in pigment, seams, plaster aggregate.
 rgb=rel*np.asarray(target)[None,None,:]*(1.03)
 data['albedo']=arrim(rgb)
 width=info['dimensions']; meters=[round(float(d)*.001,3) for d in width[:2]]
 if name=='stair':make_stair_faces(data);meters=[2.8,2.1]
 write_maps(name,data,1024,512,256,meters,id,info)
 AUTHORS[id]=(info['name'],', '.join(info.get('authors',{})),used)
 return name
def write_maps(n,maps,na,nn,nr,meters,source,info=None):
 for k,sz,q in (('albedo',na,83),('normal',nn,87),('roughness',nr,77)):
  a=maps[k]
  if a.size!=(sz,sz): a=a.resize((sz,sz),Image.Resampling.LANCZOS)
  a=heal_edges(a)
  if k=='normal': # renormalize after resizing, preserve vector normals near mortar and grain
   v=np.asarray(a,np.float32)/127.5-1.; v/=np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-4);a=arrim(v*127.5+127.5)
  jpg(a,OUT/(n+{'albedo':'','normal':'-n','roughness':'-r'}[k]+'.jpg'),q)
 records['groundcover' if n=='foliage' else n]=dict(albedo=n+'.jpg',normal=n+'-n.jpg',roughness=n+'-r.jpg',repeatMeters=meters,
    albedoColorSpace='sRGB',normalConvention='OpenGL +Y',resolution=[na,nn,nr],source=source)
def make_noise(rng,n,gx,gy=None):
 gy=gy or gx
 a=rng.normal(size=(gy,gx)).astype(np.float32)
 y,x=np.mgrid[:n,:n].astype(np.float32);v=map_coordinates(a,[y*gy/n,x*gx/n],order=3,mode='grid-wrap',prefilter=True)
 return v/(v.std()+1e-5)
def pnoise(n,seed,g):
 return make_noise(np.random.default_rng(seed),n,g)
def normheight(h,strength=1):
 gx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5*strength;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*.5*strength
 v=np.stack([-gx,gy,np.ones_like(h)],axis=-1);v/=np.sqrt(np.sum(v*v,-1,keepdims=True));return arrim(127.5+v*127.5)
def maps_from(col,h,rough,amount):
 return {'albedo':arrim(col),'normal':normheight(h,amount),'roughness':arrim(rough*255)}
def make_creuza():
 # Transverse thin bricks and wide grey stone sills, a characteristic Genoese hillside creuza.
 # Tile wrap is mathematical in u/v at every frequency. v increases along the riding line.
 n=1024;rng=np.random.default_rng(88172);y,x=np.mgrid[:n,:n].astype(np.float32)
 nn=pnoise(n,253,21); fine=pnoise(n,429,89); grain=rng.normal(size=(n,n)).astype(np.float32)
 X=x+.8*nn+.34*fine;Y=y+.55*nn+.32*fine; nc,nr=13,39
 row=np.floor(Y*nr/n).astype(int)%nr; offset=(row%2)*.47+np.sin(2*np.pi*row/nr*5)*.09
 qx=X*nc/n+offset;col=np.floor(qx).astype(int)%nc;fx=qx%1;fy=(Y*nr/n)%1
 ex=np.minimum(fx,1-fx)*(n/nc);ey=np.minimum(fy,1-fy)*(n/nr)
 d=np.minimum(ex,ey)-1.6; m=ss(d/(2.9+.42*nn)); bevel=ss((d+.32)/3.8)
 block_tone=rng.uniform(-12,12,(nr,nc))[row,col]+rng.uniform(-4,4,(nr,nc))[row,col]*ss(fine)
 # Retain photographic granular face structure, different scale for brick and sill.
 brick=np.asarray(Image.open(OUT/'brick.jpg'),np.float32); raw=luma(brick)
 high=raw-gaussian_filter(raw,4,mode='wrap')
 finep=grain*4+high*.46+fine*2
 rgb=np.array([170,116,99])+vec(block_tone+nn*3.3+finep)+np.stack([block_tone*.10,nn*.8,-block_tone*.12],-1)
 base=color_mix(np.array([122,114,103])+vec(fine*4+nn*3+high*.2+grain*3),rgb,m)
 # 2 offset stone ribbons per 2.6 metres, with different widths and lengths, chipped porous edges
 pos=Y/n;dy=np.minimum(abs((pos-.275+.5)%1-.5)-.023,abs((pos-.733+.5)%1-.5)-.027)*n
 sill=1-ss((dy+1.15+.32*nn)/3.8); srgb=np.asarray(Image.open(OUT/'stair.jpg'),np.float32)
 j=((X+.8*nn+(Y/n>.5)*176)/n*2.); joint=np.minimum(j%1,1-j%1)*n/2
 actual=color_mix(np.array([110,106,99])+vec(fine*4),srgb*.98+vec(nn*3.1),ss((joint-.6)/3.9))
 base=color_mix(base,actual,sill)
 h=(2.8*bevel+fine*.57+high*.032+grain*.22)*(1-sill)+(3.15+fine*.67+grain*.32-1.9*(1-ss((joint-.6)/3.9)))*sill
 rough=.89-m*.09+.022*nn-.038*sill
 write_maps('creuza',maps_from(base,h,rough,1.65),1024,512,256,[2.6,2.6],'original+red_brick+granite_tile_04')
def make_synth(name):
 n=512;rng=np.random.default_rng({'metal':1124,'rubber':781,'glove':58,'paint':219,'roadpaint':5573,'foliage':941}[name])
 y,x=np.mgrid[:n,:n].astype(np.float32);u=x/n;v=y/n;grain=rng.normal(size=(n,n));lo=make_noise(rng,n,5);mid=make_noise(rng,n,25);hi=make_noise(rng,n,87)
 if name=='metal':
  # Galvanised zinc: irregular angular spangles via wrapped distorted Voronoi cells, subtle erosion.
  from scipy.spatial import cKDTree
  points=rng.random((200,2))*n;q=np.stack([(x+mid*1.6)%n,(y+mid*1.6)%n],-1);dist,ids=cKDTree(points,boxsize=n).query(q,k=2)
  spangle=rng.uniform(-3,4,200)[ids[...,0]];scratches=ss((np.sin(2*np.pi*(45*v+2*u+.023*mid))-.984)*53)
  rust=ss((.66*lo+.32*mid+.26*hi-1.50)*3.7)
  a=np.array([175,178,176])+vec(spangle+hi*2.2+lo*4.2+grain*2.5-scratches*10)
  a=color_mix(a,np.array([117,81,59])+vec(hi*6),rust*.68);h=.13*hi+.19*mid+.13*grain-.28*scratches+.45*rust;rough=.44+.115*rust+.035*hi;scale=.55
 elif name=='rubber':
  # Dense chevron knurl on the grip; physically scaled, flattering under raking light.
  d1=np.cos(2*np.pi*(18*u+25*v+mid*.018));d2=np.cos(2*np.pi*(18*u-25*v+mid*.018))
  bead=ss((d1+.36)*2.4)*ss((d2+.36)*2.4);pore=ss((hi-1.1)*3)
  a=np.array([55,55,53])+vec(bead*16+lo*2.2-pore*4+grain*1.6)
  h=bead*1.9+grain*.16-pore*.58;rough=.84-bead*.075+lo*.027;scale=.085
 elif name=='glove':
  # White/neutral grayscale deliberate: can be tinted coral, yellow or blue exactly in the game shader.
  W=32;weft=np.cos(2*np.pi*(u*W+.011*hi));warp=np.cos(2*np.pi*(v*W+.014*hi)); par=np.cos(np.pi*(np.floor(u*W)+np.floor(v*W)))
  knit=np.where(par>=0,.77*weft+.23*warp,.23*weft+.77*warp)
  ribs=(np.cos(2*np.pi*(u*9+v*9))*.5+.5)**7; grain2=make_noise(rng,n,130)
  a=np.array([188,186,180])+vec(knit*13+lo*4+grain2*3.8+grain*1.7-ribs*3.4);h=knit*1.4+grain2*.23-.6*ribs
  rough=.86+.025*knit;scale=.061
 elif name=='paint':
  # Powder-coated bike alloy, transparent-like top coat broken by a few short scuffs.
  scratch=np.zeros((n,n),np.float32)
  for _ in range(31):
   cx,cy=rng.random(2);dx=(u-cx+.5)%1-.5;dy=(v-cy+.5)%1-.5;ang=rng.uniform(0,6.28);xx=dx*np.cos(ang)-dy*np.sin(ang);yy=dx*np.sin(ang)+dy*np.cos(ang)
   scratch=np.maximum(scratch,np.exp(-((xx/rng.uniform(.012,.065))**4+(yy/rng.uniform(.00045,.00115))**2)))
  a=np.array([204,203,200])+vec(2.6*hi+2*lo+3.7*grain-29*scratch)
  h=.15*hi+.10*grain-.84*scratch;rough=.31+.038*lo+scratch*.28;scale=.3
 elif name=='roadpaint':
  coverage=.7+.3*ss((lo*.42+mid*.57+hi*.42+.6)*3)
  a=np.array([221,218,191])+vec(lo*4+grain*3)+vec(-134*(1-coverage))
  rough=.78+.06*hi;h=coverage*1.9+grain*.23+.18*hi;scale=.72
 else:
  cluster=ss((lo+.6*mid)*1.35+.55);leaf=ss((.7*hi+.32*mid+.15*grain)*2+.52)
  a=color_mix(color_mix(np.array([52,66,46])+vec(lo*1.5),np.array([95,112,65])+vec(mid*4),cluster),np.array([125,136,89])+vec(hi*2),leaf*.62)
  h=mid*.84+hi*.85;rough=.83+.05*mid;scale=1.7
 write_maps(name,maps_from(a,h,rough,1.4),512,256,128,[scale,scale],'original')
def docs():
 manifest={'version':1,'normalConvention':'OpenGL tangent space, +Y','uv':'metres across and along the surface; divide by repeatMeters; road v along travel','maps':'albedo sRGB, normal/roughness linear','materials':dict(sorted(records.items()))}
 arch=OUT/'architecture.json'
 if arch.exists():manifest.update(json.loads(arch.read_text()))
 (OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
 locked={'license':'CC0-1.0','license_url':'https://polyhaven.com/license','sources':{k:{'name':n,'author':au,'page':'https://polyhaven.com/a/'+k,'files':files} for k,(n,au,files) in sorted(AUTHORS.items())}}
 (DOC/'material-sources.json').write_text(json.dumps(locked,indent=2)+'\n')
 (OUT/'CREDITS.txt').write_text('Environment surface scans: Poly Haven, CC0 1.0 (https://polyhaven.com/license).\nOriginal procedural materials, matched physical detail, and game-specific colour grading are made for this project.\nNo game runtime traffic to Poly Haven.\n\n'+'\n'.join(f'{k}: {a[0]} — {a[1]}. https://polyhaven.com/a/{k}' for k,a in sorted(AUTHORS.items()))+'\n')
 names=list(records);names.sort(key=lambda k:('plaster plaster_spalled stone brick cobble creuza stair flagstone asphalt wood roof dirt metal rubber glove paint roadpaint groundcover'.split().index(k)))
 w=1008;h=66+((len(names)+3)//4)*161;card=Image.new('RGB',(w,h),(28,32,33));dr=ImageDraw.Draw(card)
 try: hfont=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',24);sf=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13)
 except OSError:hfont=sf=ImageFont.load_default()
 dr.text((17,12),'CARUGGI DOWNHILL   /   LIGURIAN SURFACE STUDIES',font=hfont,fill='#EEE8D8')
 dr.text((18,43),'ALBEDO UNDER RAKING LIGHT     ·     11 SCANS / ORIGINAL KNURL, KNIT, ZINC AND CREUZA',font=sf,fill='#ADBC9A')
 for i,k in enumerate(names):
  a=np.asarray(Image.open(OUT/records[k]['albedo']).resize((239,130)),np.float32)
  norm=np.asarray(Image.open(OUT/records[k]['normal']).resize((239,130)),np.float32)/127.5-1
  light=np.clip(.88+norm[...,2]*.10+norm[...,1]*.34-norm[...,0]*.45,.55,1.23)
  a=arrim(a*light[...,None]);xx=16+(i%4)*248;yy=68+(i//4)*161;card.paste(a,(xx,yy));dr.text((xx+1,yy+134),k.upper()+'   /   '+('%.2f m'%records[k]['repeatMeters'][0]),font=sf,fill='#E0D9C8')
 jpg(card,DOC/'material-contact-sheet.jpg',87)
def main():
 global INDEX
 parser=argparse.ArgumentParser(description=__doc__);parser.parse_args()
 OUT.mkdir(parents=True,exist_ok=True);DOC.mkdir(parents=True,exist_ok=True)
 INDEX=meta('assets?t=textures')
 with cf.ThreadPoolExecutor(max_workers=4) as t:
  for k in t.map(read_scan,sources):print('Scanned '+k,flush=True)
 make_creuza()
 for k in ['metal','rubber','glove','paint','roadpaint','foliage']:make_synth(k);print('Authored '+k,flush=True)
 docs();print('Material manifest ready:',OUT/'manifest.json')
if __name__=='__main__':main()
