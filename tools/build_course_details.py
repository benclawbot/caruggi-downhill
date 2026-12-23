#!/usr/bin/env python3
"""Original small race-decor elements: two-by-two braided rope, birch plywood and warm pink terrazzo/stone.
Intended for close-range obstacles, not for the whole city. No race film pixels/branding.
Uses locally shipped CC0 scan detail from Poly Haven granite_tile_04 / wood_planks as microvariation.
Usage: python tools/build_course_details.py [--register] ; Pillow, numpy, scipy.
"""
from pathlib import Path
import argparse, json, sys
sys.dont_write_bytecode=True
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import gaussian_filter
from build_materials import OUT,DOC,ss,arrim,vec,luma,make_noise,maps_from,write_maps,records
def race_net():
    # An actual tied knotted mesh. Node locations and shape repeat toroidally every two squares.
    n=256;k=2;cell=n/k;rng=np.random.default_rng(715)
    yy,xx=np.mgrid[:n,:n].astype(float);xx+=.5;yy+=.5
    jit=rng.uniform(-4.6,4.6,(k,k,2)); img=np.zeros((n,n,4),np.float32)
    fiber=rng.normal(0,.11,(n,n));tr=2*np.pi
    # Match pale UV-stabilized (not pure white) cord on the course, lit from upper left.
    def lay(xx_,yy_,sd,t,wd,warp=1.,b=0.,deep=False):
        # Periodic three-strand braid: diagonal strands roll across the visible curved cylinder.
        radius=wd*(1+.041*np.sin(t*tr/7+sd*.33))
        dn=sd/np.maximum(radius,1e-5)
        alpha=ss((radius+.58-np.abs(sd))/1.18)
        if not np.any(alpha>.001):return
        N=np.sqrt(np.maximum(0.,1-np.minimum(np.abs(dn),1.)**2))
        # Side-specific diffuse, with the braided valleys clearly discernible at close range.
        keys=np.abs(np.cos(t*tr/10.8+dn*3.8+.045*np.sin(t*.7)))
        valley=14.2*np.maximum(0.,1-keys/.29)**1.3
        tiny=2.7*np.sin(t*3.9+dn*14.5)+fiber*3.4
        lum=183+39*N-17.3*dn*warp-valley+tiny+(6.5 if deep else 0)+b
        col=np.stack([lum*1.017+6,lum*.997+4,lum*.948+4],-1)
        old=img[...,3]/255.; anb=alpha+old*(1-alpha); nz=np.maximum(anb,.000001)
        img[...,:3]=(col*alpha[...,None]+img[...,:3]*old[...,None]*(1-alpha[...,None]))/nz[...,None]
        img[...,3]=anb*255
    def point(i,j):return np.array([i*cell+cell/2,j*cell+cell/2])+jit[j%k,i%k]
    def line(a,b,style):
        v=b-a;ln=np.linalg.norm(v);u=v/ln;nrm=np.array([-u[1],u[0]])
        dx=xx-a[0];dy=yy-a[1];t=(dx*u[0]+dy*u[1]);s=t/ln
        sag=(3.75 if style==0 else 1.05)*np.sin(np.pi*np.clip(s,0,1))**1.5
        sd=dx*nrm[0]+dy*nrm[1]-sag
        # Capsule cap has negligible effect; concealed by the crossing knot.
        extra=np.maximum(np.maximum(-t,t-ln),0);sd=np.sign(sd+1e-9)*np.hypot(sd,extra)
        lay(xx,yy,sd,t,2.65 if style==0 else 2.45,.85 if style==0 else -.72)
    for j in range(-1,k+1):
        for i in range(-1,k+1):
            a=point(i,j)
            for d in [(0,1),(1,0)]:
                b=point(i+d[0],j+d[1])
                # Skip off-canvas obvious candidates.
                if min(a[0],b[0])-10<n and max(a[0],b[0])+10>0 and min(a[1],b[1])-10<n and max(a[1],b[1])+10>0:line(a,b,d[1])
    for j in range(k):
        for i in range(k):
            a=point(i,j);dx=xx-a[0];dy=yy-a[1]
            # Two contiguous elliptical wraps around the crossed strands, rotated differently per knot.
            ang=(-.64+.12*np.sin(i+j));c,s=np.cos(ang),np.sin(ang)
            X=c*dx+s*dy;Y=-s*dx+c*dy
            rho=np.sqrt((X/5.7)**2+(Y/3.65)**2)
            phi=np.arctan2(Y/3.65,X/5.7);sd=(rho-1)*4.5
            lay(xx,yy,sd,phi*5.5+6.,2.15,.7,2.,True)
    # Keep the partially transparent fringe premultiplied-safe; no solid cell border.
    return arrim(img)
def birch():
    n=1024;rng=np.random.default_rng(673);y,x=np.mgrid[:n,:n].astype(np.float32);u=x/n;v=y/n;P=2*np.pi
    macro=make_noise(rng,n,4,5);mid=make_noise(rng,n,14,24);elong=make_noise(rng,n,4,75);fine=make_noise(rng,n,31,167);grain=rng.normal(size=(n,n)).astype(np.float32)
    # Looking at a rotary-cut veneer: the U-shaped growth figure flows along the sheet.
    phase=13*v+1.45*np.sin(P*(u+.073*np.sin(P*v)))+.125*macro+.095*elong+.024*mid
    ring=(.5+.5*np.cos(P*phase))**7;thin=(.5+.5*np.cos(P*phase*3+.35*mid))**8
    t=2.8*macro+1.9*mid+1.6*elong+1.1*fine+grain*1.8-7.6*ring-2.1*thin
    # Delicate patchy sap tone plus a handful of flush filled knots, no nails cut into board edges.
    amber=ss((macro-.3)*.73)*.55
    knots=np.zeros((n,n));curl=np.zeros_like(knots)
    for cx,cy,sx,sy in ((.22,.27,.035,.008),(.76,.64,.021,.007),(.58,.062,.055,.0095)):
        dx=(u-cx+.5)%1-.5;dy=(v-cy+.5)%1-.5
        rr=np.sqrt((dx/sx)**2+((dy-.035*dx)/sy)**2)
        knots+=np.exp(-rr**3);curl+=np.exp(-rr*.65)*((.5+.5*np.cos(11*rr+mid*.3))**4)
    scan=np.array(Image.open(OUT/'wood.jpg').convert('L'),np.float32);micro=scan-gaussian_filter(scan,2.2,mode='wrap')
    t+=.19*np.clip(micro,-28,28)-24*knots-6*curl
    col=np.array([193,167,126])+vec(t)+np.stack([5*amber,-1*amber,-7*amber],-1)
    height=.16*elong+.16*fine+.1*grain-.2*ring-.27*knots+.012*micro
    write_maps('plywood',maps_from(col,height,.77+.025*mid+.035*knots,1.3),1024,512,256,[2.44,1.22],'original+wood_planks')
def terrace_stone():
    n=1024;rng=np.random.default_rng(697);y,x=np.mgrid[:n,:n].astype(np.float32);u=x/n;v=y/n;P=2*np.pi
    ma=make_noise(rng,n,4);mi=make_noise(rng,n,19);hi=make_noise(rng,n,98);grain=rng.normal(size=(n,n))
    # Matte quartzy rose limestone; veins are soft and sparse, not a glossy bathroom marble swatch.
    veins=(.5+.5*np.cos(P*(2*u+v+.33*ma+.07*mi)))**29
    trace=veins*ss((ma+1.05)*.72)*.76
    rust=(ss((.52*mi+.47*hi-1.4)*2.3)**2)
    src=np.asarray(Image.open(OUT/'stair.jpg'),np.float32);g=luma(src);micro=np.clip(g-gaussian_filter(g,3.2,mode='wrap'),-36,36)
    base=np.array([186,154,140])+vec(3.9*ma+2.8*mi+3.0*hi+1.8*grain+.37*micro-14*trace)
    col=base+np.stack([1.9*ma,-.9*ma,-2.6*ma],-1)-np.stack([8*rust,10*rust,11*rust],-1)
    h=.28*hi+.19*grain+.019*micro-.27*rust-.11*trace
    write_maps('terraceStone',maps_from(col,h,.84+.018*mi-.021*trace,1.30),1024,512,256,[2.0,1.8],'original+granite_tile_04')
def main():
    ap=argparse.ArgumentParser(__doc__);ap.add_argument('--register',action='store_true');args=ap.parse_args()
    OUT.mkdir(exist_ok=True,parents=True);DOC.mkdir(exist_ok=True,parents=True)
    net=race_net();net.save(OUT/'start-net.webp','WEBP',method=6,quality=94,alpha_quality=100)
    birch();terrace_stone()
    d={'raceRope':{'albedo':'start-net.webp','pixelSize':list(net.size),'cells':[2,2],'repeatMeters':[.13,.13],'alphaMode':'mask','source':'Original modeled braided cord, connected knots and sagging square courses.'},'materials':records}
    (OUT/'raceday-details.json').write_text(json.dumps(d,indent=2)+'\n')
    if args.register:
        p=OUT/'manifest.json';m=json.loads(p.read_text());m['raceRope']=d['raceRope'];m['materials'].update(records);p.write_text(json.dumps(m,indent=2)+'\n')
    sheet=Image.new('RGB',(990,288),(35,39,37));draw=ImageDraw.Draw(sheet)
    for i,(im,label) in enumerate(((net,'KNOTTED SAFETY MESH'),(Image.open(OUT/'plywood.jpg'),'NATURAL BIRCH SHEET'),(Image.open(OUT/'terraceStone.jpg'),'WEATHERED PINK STONE'))):
        im=im.resize((304,222),Image.Resampling.LANCZOS)
        x=16+328*i
        if im.mode=='RGBA':
            bg=Image.new('RGB',im.size,(71,83,67));bg.paste(im,(0,0),im);im=bg
        sheet.paste(im,(x,16));draw.text((x,250),label,fill='#ece5c9')
    sheet.save(DOC/'raceday-contact-sheet.jpg',quality=86,optimize=True)
    print(json.dumps(d))
if __name__=='__main__':main()
