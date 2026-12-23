#!/usr/bin/env python3
"""Render original, seeded 3D hillside vegetation to four cutouts. No photo or third-party render is an input.
Standalone, offline: python tools/build_foliage.py [--output existing/path]. Python + numpy, scipy, Pillow.
"""
from pathlib import Path
import numpy as np, math, json, hashlib,argparse
from scipy.ndimage import maximum_filter,gaussian_filter
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[1];P=math.pi
def unit(a):return a/max(np.linalg.norm(a),1e-9)
def build(it):
 seed=[12911,74418,90419,60073][it];r=np.random.default_rng(seed);branch=[];leaf=[];family=it
 def seg(a,b,r0,r1):
  branch.append((np.array(a),np.array(b),r0,r1,float(r.random())))
 def curve(a,mid,b,r0,r1):
  a,mid,b=map(np.array,(a,mid,b));last=a
  for t0,t in zip(np.arange(0,1,.25),np.arange(.25,1.01,.25)):
   c=(1-t)**2*a+2*(1-t)*t*mid+t*t*b
   seg(last,c,r1+(r0-r1)*(1-t0),r1+(r0-r1)*(1-t));last=c
 def spray(c,spread,n,angle,depth=0):
  # Each element is an independently oriented real-size leaf/needle spray, not an image stamp.
  n=int(n);rnd=r.normal(size=(n,3));rnd/=np.linalg.norm(rnd,axis=1)[:,None];rnd*=r.uniform(.08,1,n)[:,None]**.49
  r1,r2,r3=spread;co,si=np.cos(angle),np.sin(angle)
  p=np.column_stack([rnd[:,0]*r1*co-rnd[:,1]*r2*si,rnd[:,0]*r1*si+rnd[:,1]*r2*co,rnd[:,2]*r3])+c
  ar=r.uniform(0,2*P,n);tl=r.uniform(-.85,.74,n);N=np.column_stack([np.cos(ar)*np.sqrt(1-tl**2),np.sin(ar)*np.sqrt(1-tl**2),tl])
  ln=r.uniform(.0115,.0225,n)*(1.44 if it==1 else 1.08 if it==2 else .84 if it==3 else 1.)
  wid=ln*r.uniform(.14,.36,n)
  az=angle+r.normal(0,1.10,n);vert=r.uniform(-.67,.76,n)
  leaf.append(np.column_stack([p,N,ln,wid,az,vert,r.normal(0,1,n),np.full(n,depth)]))
 def sub(a,b,r0,angle,depth,it):
  d=b-a;length=np.linalg.norm(d);bend=np.array([d[0]*-.035,d[1]*-.035,(.09 if it==1 else .015)*length]);mid=(a+b)*.5+bend
  curve(a,mid,b,r0,r0*(.40 if depth else .11))
  if depth==0:
   # A group of twigs with their individual foliage clusters and holes between them.
   for t in (.43,.65,.84,1.0):
    p=a+d*t;sa=angle+r.normal(0,.65);spray(p,[.035 if it!=1 else .057,.025,.032 if it!=1 else .017],r.integers(14,30),sa,1)
   return
  count=(3 if depth==1 else 4 if depth==2 else 4)+(r.random()<.48)
  for j in range(int(count)):
   t=np.clip(.30+(j+.2)*(.65/count)+r.uniform(-.07,.05),.27,.98);base=a+d*t
   da=angle+(1 if j%2 else -1)*r.uniform(.53,1.47)
   if it==1:
    ll=length*r.uniform(.28,.58);dz=ll*r.uniform(-.10,.40)
   else:
    ll=length*r.uniform(.34,.65);dz=ll*r.uniform(.20,.95)+( .025 if it==3 else .0)
   if j==int(count)-1:da=angle+r.uniform(-.42,.42)
   end=base+np.array([ll*math.cos(da),ll*math.sin(da),dz])
   sub(base,end,r0*r.uniform(.36,.53),da,depth-1,it)
 if it==3: # multi-stemmed, round but asymmetric low scrub
  for i in range(10):
   a=2*P*i/10+r.uniform(-.22,.25);ll=r.uniform(.16,.34);start=np.array([r.normal(0,.037),r.normal(0,.04),0])
   end=np.array([ll*np.cos(a),ll*np.sin(a),r.uniform(.24,.37)])
   sub(start,end,r.uniform(.014,.027),a,3,it)
 else:
  main=[];dist=0
  for j in range(11):
   z=j/10*([.89,.91,.87][it]); bend=[.1,-.055,.035][it];p=np.array([bend*z*z+.018*np.sin(z*7),.028*np.sin(z*5+it),z]);main.append(p)
   if j:seg(main[-2],p,.035*(1-(j-1)/11)**.74+.003,.035*(1-j/11)**.74+.003)
  if it==1:
   for tier in range(7):
    idx=tier+3;base=main[idx];rad=[.31,.34,.29,.25,.20,.13,.075][tier]
    n=[5,6,6,5,5,4,3][tier]
    for j in range(n):
     a=2*P*j/n+tier*1.92+r.uniform(-.31,.31);ll=rad*r.uniform(.68,1.10)
     start=base+[0,0,r.uniform(-.02,.02)];end=start+[ll*np.cos(a),ll*np.sin(a),r.uniform(-.028,.10)]
     sub(start,end,.014*(1-tier/10),a,3 if tier<3 else 2,it)
   spray(main[-1],[.035,.032,.054],170,.3)
  else:
   # Several irregular laterals rather than a single spherical clump or conical stack.
   levels=[.21,.29,.35,.43,.48,.53,.59,.63,.68,.72,.77,.81,.84,.90]
   for j,z in enumerate(levels):
    a=j*2.395+it*.21+r.uniform(-.41,.41);base=main[min(10,int(z*10))]+[0,0,r.uniform(0,.035)]
    ll=(.21+.12*np.sin((z-.13)*P))*(1-.55*max(0,(z-.58)/.40))*r.uniform(.84,1.17)
    if it==2:ll*=1.14
    dz=ll*r.uniform(.33,.94) if it!=2 else ll*r.uniform(.18,.68)
    tip=base+[ll*np.cos(a),ll*np.sin(a),dz];sub(base,tip,.024*(1-z*.7),a,3,it)
 pts=np.vstack(leaf);sp=pts[:,:3];b_all=np.vstack([v for b in branch for v in b[:2]])
 bottom=min(b_all[:,2].min(),sp[:,2].min()-.016);top=sp[:,2].max()+.018
 xmin=min(sp[:,0].min()-.035,b_all[:,0].min());xmax=max(sp[:,0].max()+.035,b_all[:,0].max())
 S=800;scale=(S-20)/max(top-bottom,xmax-xmin);xo=S/2-(xmin+xmax)*.5*scale;zo=(S-6)+bottom*scale
 # Coarse directional canopy occlusion in a light-space depth field.
 L=unit(np.array([-.58,-.61,.91]));U=unit(np.cross(L,[0,0,1.]));V=np.cross(U,L)
 pu=sp@U;pv=sp@V;pd=sp@L;bins=110
 def discret(t):return np.clip(np.int32((t-t.min())/(np.ptp(t)+.0001)*(bins-1)),0,bins-1)
 ix,iy=discret(pu),discret(pv);Z=np.full((bins,bins),-10.);np.maximum.at(Z,(iy,ix),pd)
 near=gaussian_filter(maximum_filter(Z,size=3),.7)[iy,ix];shade=np.exp(-np.maximum(near-pd,0)*10.3)
 n=pts[:,3:6];sun=np.abs(n@L);green=r.normal(0,2.2,len(pts));variation=pts[:,10]
 sunLit=shade*(.27+.68*sun)+.18*((sp[:,2]-bottom)/(top-bottom))
 base=np.array([[54,68,44],[48,66,47],[56,72,48],[62,77,48]])[it]
 yellow=np.array([[74,72,34],[58,59,34],[78,74,37],[89,78,38]])[it]
 colors=np.clip(base+sunLit[:,None]*yellow+np.column_stack([variation*5+green,variation*4+green*.8,variation*3]),5,220).astype(np.uint8)
 # Paint far-to-near across stems and individual leaf faces to preserve openings and branch occlusion.
 events=[];leaf_proj=np.empty((len(pts),4))
 px=sp[:,0]*scale+xo;py=zo-sp[:,2]*scale
 dx=np.cos(pts[:,8])*pts[:,6]*scale;dy=-pts[:,9]*pts[:,6]*scale
 norm=np.maximum(np.hypot(dx,dy),.22);wj=pts[:,7]*scale*(.32+.68*np.abs(n[:,1]));ox=-dy/norm*wj;oy=dx/norm*wj
 for j in range(len(pts)):events.append((sp[j,1],1,j))
 for j,(a,b,*_) in enumerate(branch):events.append(((a[1]+b[1])*.5,0,j))
 events.sort(reverse=True);img=Image.new('RGBA',(S,S),(0,0,0,0));draw=ImageDraw.Draw(img)
 for _,typ,j in events:
  if typ:
   cx,cy=px[j],py[j];a,b=dx[j],dy[j];xx,yy=ox[j],oy[j];c=tuple(int(v) for v in colors[j])
   if it==1:
    xy=[(cx-a*.62,cy-b*.62),(cx+xx*.95,cy+yy*.95),(cx+a*1.1,cy+b*1.1),(cx-xx*.30,cy-yy*.30)];draw.polygon(xy,fill=c)
    if j%4==0:draw.line([(cx-a*.25,cy-b*.25),(cx+a*1.12+xx*.83,cy+b*1.1+yy*.83)],fill=tuple(min(255,v+6)for v in c))
   else:
    xy=[(cx-a,cy-b),(cx-a*.29+xx*.82,cy-b*.29+yy*.82),(cx+a*.21+xx,cy+b*.21+yy),(cx+a,cy+b),(cx+a*.09-xx*.84,cy+b*.09-yy*.84),(cx-a*.38-xx*.63,cy-b*.38-yy*.63)]
    draw.polygon(xy,fill=c)
    if j%6==0 and a*a+b*b>8:draw.line([(cx-a*.48,cy-b*.48),(cx+a*.67,cy+b*.67)],fill=tuple(min(255,v+6)for v in c))
  else:
   a,b,r0,r1,noise=branch[j];aa=np.array([a[0]*scale+xo,zo-a[2]*scale]);bb=np.array([b[0]*scale+xo,zo-b[2]*scale]);t=bb-aa;nn=unit(np.array([-t[1],t[0]]));wa=r0*scale;wb=r1*scale
   pal=np.array([91,82,68]) if it!=1 else np.array([89,76,62]);col=pal+int(noise*13)-4
   poly=[tuple(aa+nn*wa),tuple(bb+nn*wb),tuple(bb-nn*wb),tuple(aa-nn*wa)];draw.polygon(poly,fill=tuple(col))
   if wa>1.6:
    for frac,adj in ((-.55,-10),(.22,5),(.66,12)):
     draw.line([tuple(aa+nn*wa*frac),tuple(bb+nn*wb*frac)],fill=tuple(col+adj),width=max(1,int(wa*.15)))
 img=img.crop(img.getchannel('A').getbbox());img.thumbnail((505,505),Image.Resampling.LANCZOS)
 return img,{'seed':seed,'leavesOrNeedleSprays':len(pts),'woodySegments':len(branch),'pixelExtent':list(img.size)}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--output',type=Path,default=ROOT/'dist/assets/plants');args=ap.parse_args();out=args.output;out.mkdir(exist_ok=True,parents=True);sheet=Image.new('RGBA',(1024,1024));rows=[]
 for j in range(4):
  im,desc=build(j);w,h=im.size;sheet.alpha_composite(im,(j%2*512+(512-w)//2,(j//2+1)*512-3-h));rows.append(desc);print('Rendered',j,desc,flush=True)
 dst=out/'ligurian-canopy.webp';sheet.save(dst,'WEBP',method=6,quality=93,alpha_quality=100)
 met={'author':'Original procedural art made for Caruggi Downhill','sourceImages':[],'process':'Seeded three-dimensional woody topology and leaf geometry; independent analytical daylight and canopy occlusion, alpha raster render. No provider preview, photo, or footage is used.','license':'CC0-1.0','columns':2,'rows':2,'cellOrder':['wayside broadleaf','maritime pine','terrace broadleaf','Mediterranean scrub'],'details':rows,'sha256':hashlib.sha256(dst.read_bytes()).hexdigest()}
 (out/'ORIGINAL-CANOPY.json').write_text(json.dumps(met,indent=2)+'\n')
 (out/'CREDITS.txt').write_text('Original Ligurian hillside vegetation atlas for Caruggi Downhill. Four independently seeded trees/shrubs rendered from three-dimensional procedural branches and leaves. No photographs, Poly Haven thumbnails, stock tree renders, or footage. Released under CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/ . Reproduce locally with tools/build_foliage.py; full provenance and SHA-256 in ORIGINAL-CANOPY.json.\n')
if __name__=='__main__':main()
