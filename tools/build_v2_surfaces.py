#!/usr/bin/env python3
"""V2 street and building surfaces. Optical measured scans + original neutral physical material design.
No camera footage, marketing image, project screenshot or baked lighting enters an albedo.
"""
from pathlib import Path
import sys,math,json,gc,hashlib
sys.dont_write_bytecode=True
import numpy as np
from scipy.ndimage import gaussian_filter,map_coordinates
from PIL import Image,ImageDraw,ImageFont
import v2_art_source as src
from build_materials import arrim,ss,luma,heal_edges,normheight
O=src.OUT;DOC=src.DOC;M={};P=np.pi
def smooth(x,a,b):x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
def V(a):return np.repeat(a[...,None],3,axis=2)
def norm(raw):
 v=raw/127.5-1.;return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),.001)
def pack(v):
 return np.float32(127.5)+127.5*v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),.001)
def plusnorm(v,h,sx,sy):
 dx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*.5
 v=v.copy();v[...,0]-=sx*dx;v[...,1]+=sy*dy;return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),.001)
def coords(n):
 a=np.arange(n,dtype=np.float32)/n;return np.broadcast_arrays(a[None,:],a[:,None])
def noise(n,gx,gy,seed):
 r=np.random.default_rng(seed);z=r.normal(size=(gy,gx)).astype(np.float32);u,v=coords(n)
 a=map_coordinates(z,[v*gy,u*gx],order=3,mode='grid-wrap',prefilter=True);return a/max(a.std(),.001)
def sample(a,u,v):
 n,m=a.shape[:2];iy=np.asarray(v*n).astype(np.int32)%n;ix=np.asarray(u*m).astype(np.int32)%m;return a[iy,ix]
def grade(a,target,contrast=.95,saturation=.7):
 med=np.median(a[::12,::12],axis=(0,1));dev=a-med;y=luma(dev)[...,None]
 return np.array(target,np.float32)+contrast*(saturation*dev+(1-saturation)*y)
def save(k,c,v,r,met,ids,nal=1024,nn=512,nr=256,extra=None):
 # Shipped WebGL2 tiers: keep the close brick edges; use smaller aux maps elsewhere.
 nal,nn,nr=(2048,1024,384) if k in ('creuza','creuza_lane') else (1536,768,384)
 file='v2-'+k;maps=[arrim(c),arrim(pack(v)),arrim(r*255)];sizes=[nal,nn,nr];names=[file+'.jpg',file+'-n.jpg',file+'-r.jpg']
 for i,(im,filename,sz) in enumerate(zip(maps,names,sizes)):
  if im.size!=(sz,sz):im=im.resize((sz,sz),Image.Resampling.LANCZOS)
  im=heal_edges(im)
  if i==1:im=arrim(pack(norm(np.asarray(im,np.float32))))
  im.save(O/filename,'JPEG',quality=[85,88,80][i],optimize=True,subsampling=0)
 M[k]={'albedo':names[0],'normal':names[1],'roughness':names[2],'repeatMeters':met,'albedoColorSpace':'sRGB','normalConvention':'OpenGL +Y','resolution':sizes,'source':'+'.join(ids),'normalStrength':(.82 if k in ('creuza','creuza_lane') else .72 if k=='rubble_wall' else .54)}
 if extra:M[k].update(extra)
 print('Ready',k,met,flush=True)
def stone(n=1024,nose=False):
 u,v=coords(n);rng=np.random.default_rng(510)
 # Use optical pitted mineral on an unpolished long stone. Chop into plausible slabs rather than indoor grid grout.
 k='rock_pitted_mossy';ma=noise(n,6,5,94);mi=noise(n,23,18,72)
 su=(u*(3 if nose else 2)+.0013*ma)%1;sv=(v*(.25 if nose else .91)+.27+.0018*mi)%1
 a=grade(sample(src.load(k,'albedo',n),su,sv),[145,141,133],.65,.23);v0=norm(sample(src.load(k,'normal',n),su,sv));v0[...,:2]*=.67
 H=sample(src.load(k,'height',n),su,sv);q=sample(src.load(k,'roughness',n),su,sv)/255
 grains=H-gaussian_filter(H,2.5,mode='wrap');pore=smooth(-grains,6,19)
 # Multiple differently staggered stone cuts; 3.7–5 mm mortar, with occasional naturally broken corner.
 pos=u+.0021*mi+.0038*np.sin(v*2*P)
 cuts=np.minimum.reduce([np.abs((pos-.035+.5)%1-.5),np.abs((pos-.425+.5)%1-.5),np.abs((pos-.777+.5)%1-.5)])*n
 breakage=.52*np.maximum(0,mi)+.70*pore+np.maximum(0,ma)*.55
 joint=1-smooth(cuts, max(.55,n*.0007),max(1.5,n*.0018)+breakage)
 burnt=np.array([82,80,72])+V(mi*3.4+grains*.21);a=a*(1-joint[...,None])+burnt*joint[...,None]
 a+=V(grains*.17+ma*2.9+mi*1.6-pore*4.2)
 extra=np.zeros_like(ma)
 if nose:
  # Upper running edge has a slightly different polish, versus the raw mineral below. Lighting stays in the normal.
  faded=smooth(1-v,.65,.85)*(1-.37*smooth(mi,0,2));a+=V((faded-.35)*4.2);extra=.09*faded
 v0=plusnorm(v0,-joint*2.4-pore*.21,1.05,.88 if not nose else .31);rough=np.clip(.80+q*.1-.11*smooth(H,118,191)+joint*.08-extra,.56,.99)
 return a,v0,rough
def creuza(n=2048):
 u,v=coords(n);mi=noise(n,39,46,136);lo=noise(n,7,11,171)
 # Row stagger comes from a real optical worn re-used brick pavement, not a repeated rectangular drawing.
 # Three registered sections with different azimuth/phase; width and row pitch follow the Genoese creuza references.
 sheet=np.floor(v*3).astype(int);t=(v*3)%1
 off=np.take(np.array([.018,.413,.734],np.float32),sheet)
 x=(np.where(sheet==1,1-u,u)+off+.0030*np.sin(2*P*(2*u+.09*np.sin(2*P*v)))+.00145*lo)%1
 y=(np.where(sheet==2,1-t,t)+.0018*np.sin(2*P*(u+.28*t))+.0011*mi)%1
 k='worn_brick_floor';raw=sample(src.load(k,'albedo',n),x,y);h=sample(src.load(k,'height',n),x,y);vl=norm(sample(src.load(k,'normal',n),x,y));rough0=sample(src.load(k,'roughness',n),x,y)/255.
 vl[...,0]*=np.where(sheet==1,-.58,.58);vl[...,1]*=np.where(sheet==2,-1.30,1.30)
 rawY=luma(raw);mineral=rawY-gaussian_filter(rawY,5,mode='wrap');face=grade(raw,[164,123,105],1.07,.81)
 # Genuine crevices contain dimmer ground rather than using occlusion as artificial directional illumination.
 joint=1-smooth(h,80,127);clayDust=smooth(h,115,171)*smooth(lo+.25*mi,-.65,1.2)
 face+=V(lo*4.0+mi*1.10+mineral*.20)+np.stack([clayDust*3,clayDust*6,clayDust*8],-1)
 ground=np.array([91,86,78])+V(mineral*.76+mi*4.1+lo*3.3)
 c=face*(1-joint[...,None]) +ground*joint[...,None]
 seam=np.minimum(t,1-t);transition=(1-smooth(seam,0,.0024))*(.35+.45*smooth(mi,-.5,.5))
 c=c*(1-transition[...,None])+ground*transition[...,None]
 pitted=smooth(-mineral,3.7,14)*.18;rr=np.clip(.71+.15*rough0+.1*joint+pitted*.2-.12*clayDust+.017*mi,.54,.99)
 xyz=plusnorm(vl,-transition*1.7,.95,.97)
 save('creuza',c,xyz,rr,[3.36,2.97],[k],n,1024,256,{'sourceUnitDimensionsApproxMetres':[.22,.065],'direction':'U across lane; V along travel; thin transverse red bricks and no duplicated stone leading edge'})
 # Same brick family for long non-stair runs, with occasional grey stones physically flush with the course.
 sa,sn,sr=stone(1024,True);su=(u+.22*(v>.4))%1;sv=(v*5.2+.33)%1;slab=sample(sa,su,sv);sNorm=sample(sn,su,sv);srough=sample(sr,su,sv)
 offset=.0018*lo+.00061*mi
 distance=np.minimum(np.abs((v-.16+.5)%1-.5)-.0135,np.abs((v-.714+.5)%1-.5)-.0180)+offset
 band=1-smooth(distance,-.0012,.0012);d=band[...,None]
 c=c*(1-d)+slab*d;xyz=xyz*(1-d)+sNorm*d;rr=rr*(1-band)+srough*band
 save('creuza_lane',c,xyz,rr,[3.36,2.97],[k,'rock_pitted_mossy'],n,1024,256,{'direction':'Continuous lane, U across / V along; two irregular grey capstone courses per material repeat'})
def walls(n=2048):
 # Warm pigment is authored on the model via per-facade vertex color. Here the *material* is weathered whitewash with mixtures of lime and render.
 R=src.load('red_plaster_weathered','albedo',n);g=src.load('grey_plaster_02','albedo',n);C=src.load('rough_plaster_03','albedo',n);H=src.load('red_plaster_weathered','height',n)
 vn=norm(src.load('red_plaster_weathered','normal',n));gn=norm(src.load('grey_plaster_02','normal',n));cn=norm(src.load('rough_plaster_03','normal',n))
 u,v=coords(n);broad=noise(n,8,7,82);small=noise(n,67,88,839);flow=noise(n,46,6,143)
 y=luma(R);base=grade(R,[212,205,190],.73,.31)
 coarse=gaussian_filter(luma(g),8,mode='wrap');coarse-=np.mean(coarse);grain=luma(g)-gaussian_filter(luma(g),1.8,mode='wrap')
 stains=smooth(.57*flow+.36*broad+.07*small,.65,1.6)
 lime=smooth(.55*broad+.36*small+.15*(y-gaussian_filter(y,7,mode='wrap'))/8.,.72,1.75)
 base+=V(.20*coarse+.40*grain+1.7*small-6.6*stains+2.1*lime)
 base+=np.stack([-1.2*stains,-.7*stains,.6*stains],-1)
 fine=vn.copy();fine[...,:2]=.57*vn[...,:2]+.22*gn[...,:2]
 rough=np.clip(.84+.05*small+.035*lime-.055*stains,.66,.98)
 save('plaster',base,fine,rough,[2.70,2.70],['red_plaster_weathered','grey_plaster_02'],(2048 if n==2048 else 1024),(1024 if n==2048 else 512),256)
 # Weather has penetrated sparse localized shards, not regularly tiling giant moon craters.
 erosion=smooth(.42*broad+.35*small+.23*flow+.18*(121-H)/26.,.81,1.4)
 granular=grade(C,[156,150,134],.50,.39); w=erosion*.81
 orange=base*(1-w[...,None])+granular*w[...,None]
 orange+=V(-stains*3+lime*.7)
 vsp=fine.copy();vsp[...,:2]=(1-w[...,None])*fine[...,:2]+w[...,None]*cn[...,:2]*.67
 vsp=plusnorm(vsp,-w*.6,.67,.60)
 save('plaster_spalled',orange,vsp,np.clip(rough+w*.075,.60,.99),[2.70,2.70],['red_plaster_weathered','grey_plaster_02','rough_plaster_03'],(2048 if n==2048 else 1024),(1024 if n==2048 else 512),256)
def rubble(n=1536):
 k='stone_wall';a=src.load(k,'albedo',n);h=src.load(k,'height',n);vr=norm(src.load(k,'normal',n));rr=src.load(k,'roughness',n)/255
 raw=grade(a,[143,138,127],.94,.62);r0=luma(src.load('rock_face_04','albedo',n));micro=r0-gaussian_filter(r0,5.,mode='wrap')
 lo=noise(n,8,8,864);lith=noise(n,43,28,691);j=1-smooth(h,92,126)
 c=raw+V(lo*4.4+.25*micro+lith*1.1)
 # Narrow, loose filling in angular gaps; preserve original optical mineral color and relief.
 g=np.array([87,86,79])+V(.46*(luma(a)-gaussian_filter(luma(a),3.2,mode='wrap'))+lo*4.1+lith*3.2);d=(j*.42)[...,None]
 c=c*(1-d)+g*d
 save('stone',c,vr,np.clip(.65+.26*rr+j*.11,.58,.98),[2.05,2.05],[k,'rock_face_04'],(2048 if n==2048 else 1024),(1024 if n==2048 else 512),256)
 c2=grade(a,[119,119,111],1.08,.46)+V(micro*.45+lo*6+lith*2);d=(.75*j)[...,None];c2=c2*(1-d)+g*d
 rv=norm(src.load('rock_face_04','normal',n));m=smooth(h,105,155)*.24;vr[...,:2]+=rv[...,:2]*m[...,None]
 save('rubble_wall',c2,vr,np.clip(.70+.21*rr+.1*j,.62,.99),[1.86,1.95],[k,'rock_face_04'],(2048 if n==2048 else 1024),(1024 if n==2048 else 512),256)
def manifest():
 p=O/'manifest.json';d=json.loads(p.read_text());d['materials'].update(M);d['version']=2;d['v2SurfaceNotes']='Metric UVs, neutral scanned albedo; directional shadows and contact response rendered at runtime.';p.write_text(json.dumps(d,indent=2)+'\n')
 p=DOC/'materials.json';e=json.loads(p.read_text()) if p.exists() else {};e.update(M);p.write_text(json.dumps(e,indent=2)+'\n')
 src.record()
def main():
 import argparse
 ap=argparse.ArgumentParser();ap.add_argument('--only',choices=['street','walls','stone','all'],default='all');a=ap.parse_args()
 if a.only in ('street','all'):
  creuza();gc.collect()
  for k,mode,met in [('stair',False,[3.68,1.70]),('stair_nose',True,[3.68,.38])]:
   c,v,r=stone(1536,mode);save(k,c,v,r,met,['rock_pitted_mossy'],1024,512,256);del c,v,r;gc.collect()
  manifest()
 if a.only in ('walls','all'):walls();manifest();gc.collect()
 if a.only in ('stone','all'):rubble();manifest();gc.collect()
if __name__=='__main__':main()
