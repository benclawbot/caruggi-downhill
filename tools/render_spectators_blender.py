"""Blender offline performance crowd – all original sewn clothes/poses; CC0 MakeHuman facial topology only."""
import bpy,sys,json,math,random
from pathlib import Path
from mathutils import Vector,Euler
from math import sin,cos,pi,exp
arg=json.loads(Path(sys.argv[sys.argv.index('--')+1]).read_text());out=Path(arg['out'])
def parse():
 V=[];F=[];grp=''
 for l in Path(arg['obj']).open():
  t=l.split()
  if t[:1]==['g']:grp=' '.join(t[1:])
  elif t[:1]==['v']:V.append(tuple(map(float,t[1:4])))
  elif t[:1]==['f'] and grp=='body':
   face=[int(q.split('/')[0])-1 for q in t[1:]]
   if all(V[i][1]>5.68 and abs(V[i][0])<(0.67 if V[i][1]<6.38 else 1.29) for i in face):F.append(face)
 ids=sorted({j for face in F for j in face});remap={v:k for k,v in enumerate(ids)}
 return [V[j] for j in ids],[tuple(remap[j] for j in face) for face in F]
CCV,CCF=parse()
def srgb(x):
 x=x/255;return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
def mat(name,col,rough=.72,bump=False,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=tuple(map(srgb,col))+(1,);m.use_nodes=True;nodes=m.node_tree.nodes;l=m.node_tree.links;bs=nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=m.diffuse_color;bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
 if bump:
  ec=nodes.new('ShaderNodeTexNoise');ec.inputs['Scale'].default_value=195. if bump=='skin' else 88.;ec.inputs['Detail'].default_value=2;bn=nodes.new('ShaderNodeBump');bn.inputs['Strength'].default_value=.18;bn.inputs['Distance'].default_value=.0028;l.new(ec.outputs['Fac'],bn.inputs['Height']);l.new(bn.outputs['Normal'],bs.inputs['Normal'])
 return m
def mesh(name,V,F,m):
 me=bpy.data.meshes.new(name);me.from_pydata(V,[],F);me.materials.append(m);me.update();o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
 for p in me.polygons:p.use_smooth=True
 return o
def ell(name,loc,scale,m,rot=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,location=loc);o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(m)
 for f in o.data.polygons:f.use_smooth=True
 if rot:o.rotation_euler=rot
 return o
def tube(name,centers,radii,m,fold=0,k=26,closed=True):
 C=list(map(Vector,centers));V=[];F=[];fallback=Vector((1,0,0))
 for i,(p,r) in enumerate(zip(C,radii)):
  axis=(C[min(len(C)-1,i+1)]-C[max(0,i-1)]).normalized();a=fallback-axis*fallback.dot(axis)
  if a.length<.11:a=Vector((0,1,0))-axis*axis.y
  a.normalize();b=axis.cross(a).normalized()
  for j in range(k):
   angle=j*2*pi/k;d=fold*(.62*cos(angle*7+.54*i)+.31*sin(angle*11-.84*i)+.18*cos(angle*17+.4*i))
   V.append(tuple(p+a*(r[0]+d)*cos(angle)+b*(r[1]+d)*sin(angle)))
  if i:
   p0=(i-1)*k;p1=i*k
   for j in range(k):jj=(j+1)%k;F.append((p0+j,p0+jj,p1+jj,p1+j))
 if closed:F.extend([tuple(reversed(range(k))),tuple(range((len(C)-1)*k,len(C)*k))])
 return mesh(name,V,F,m)
def segment(name,A,B,rad,m,fold=.0):
 A=Vector(A);B=Vector(B);return tube(name,[A.lerp(B,t) for t in (0,.08,.18,.36,.56,.74,.92,1)],[(a,b) for a,b in rad],m,fold)
def line(name,pts,width,m):
 cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=6;cu.bevel_depth=width;cu.bevel_resolution=2;spline=cu.splines.new('BEZIER');spline.bezier_points.add(len(pts)-1)
 for q,p in zip(spline.bezier_points,pts):q.co=p;q.handle_left_type='AUTO';q.handle_right_type='AUTO'
 o=bpy.data.objects.new(name,cu);bpy.context.scene.collection.objects.link(o);cu.materials.append(m);return o
def cube(name,loc,scale,m,bevel=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 if bevel:mod=o.modifiers.new('Soft corners','BEVEL');mod.width=bevel;mod.segments=3
 return o
def aim(o,co):o.rotation_euler=(Vector(co)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,pos,power,size,color,target=(0,0,.98)):
 l=bpy.data.lights.new(name,'AREA');o=bpy.data.objects.new(name,l);bpy.context.scene.collection.objects.link(o);o.location=pos;aim(o,target);l.energy=power;l.shape='DISK';l.size=size;l.color=color
scol=[(191,130,94),(158,102,73),(215,163,125),(121,78,57),(209,149,109),(111,72,54),(185,126,100),(221,166,126)]
tops=[(39,103,113),(174,72,47),(188,177,151),(151,145,94),(50,63,69),(198,143,45),(107,82,91),(75,88,119)]
pants=[(76,86,89),(56,61,62),(107,100,88),(64,78,90),(75,81,82),(105,90,66),(67,73,75),(64,77,83)]
hairc=[(56,45,34),(53,35,29),(103,76,52),(42,32,26),(71,63,50),(35,28,25),(53,38,34),(104,72,51)]
# point coordinates for elbows and wrists (+X physical right when seen by camera)
poses=[
 [((-.31,-.01,1.59),(-.235,-.08,1.81)),((.28,-.025,1.59),(.22,-.10,1.82))],
 [((-.27,-.085,1.23),(-.068,-.243,1.51)),((.27,-.08,1.24),(.071,-.24,1.51))],
 [((-.268,-.06,1.12),(.112,-.17,1.225)),((.263,-.085,1.13),(-.10,-.162,1.28))],
 [((-.28,-.09,1.22),(-.033,-.205,1.46)),((.274,-.065,1.25),(.026,-.216,1.475))],
 [((-.222,-.01,1.14),(-.205,-.09,.97)),((.318,-.02,1.18),(.166,-.106,1.08))],
 [((-.217,-.01,1.13),(-.20,-.085,.904)),((.287,-.02,1.54),(.346,-.14,1.741))],
 [((-.256,-.035,1.14),(-.057,-.208,1.27)),((.253,-.04,1.13),(.038,-.217,1.285))],
 [((-.295,-.012,1.60),(-.281,-.084,1.82)),((.205,-.024,1.14),(.216,-.061,.92))]
]
for I in range(8):
 fn=out/(str(I)+'.png')
 if fn.exists() and fn.stat().st_size>5000:continue
 rng=random.Random(130+I);bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=10;sc.cycles.use_denoising=False;sc.cycles.max_bounces=3
 sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';sc.render.film_transparent=True;sc.render.resolution_x=198;sc.render.resolution_y=465;sc.render.resolution_percentage=100
 try:sc.view_settings.view_transform='AgX'
 except:pass
 sc.world=bpy.data.worlds.new('Mediterranean sky');sc.world.use_nodes=True;bk=sc.world.node_tree.nodes.get('Background');bk.inputs[0].default_value=(.75,.85,.95,1);bk.inputs[1].default_value=.63
 skin=mat('complexion',scol[I],.64,'skin');lip=mat('lip warmth',[min(255,c+q) for c,q in zip(scol[I],(0,-28,-12))],.64)
 hair=mat('hair',hairc[I],.56,True);eye=mat('sclera',(192,176,157),.32);iris=mat('iris',(58,53,39),.35);dark=mat('rubber anthracite',(48,48,45),.74);sh=mat('jersey canvas',tops[I],.89,True)
 denim=mat('woven denim',pants[I],.87,True);seam=mat('topstitch',tuple(min(255,c+28)for c in pants[I]),.88);sole=mat('rubber sole',(154,149,134),.87)
 accentA=(218,203,161) if I not in (2,4) else (84,91,78);accent=mat('cotton rib / contrasting stitching',accentA,.84); metal=mat('brushed metal',(130,133,126),.31,False,.68)
 # Lower legs: structural tapered cross-sections, not sticks. Side seams, trainers and stitched trouser hems.
 wide=1.10 if I in (2,4) else .98;shift=(-.019,.021,.015,.008,-.018,.028,.012,-.01)[I];shorts=I in (0,5)
 for j,side in enumerate((-1,1)):
  C=[(side*.086+shift,0,.942),(side*.102+shift,-.008,.85),(side*.107+shift*.8,-.014,.74),(side*.115+shift*.6,-.018,.63),(side*.124+shift*.5,-.032,.52),(side*.134+shift*.3,-.024,.445),(side*.14+shift*.24,-.008,.361),(side*.15+shift*.2,.008,.265),(side*.151+shift*.11,.013,.174),(side*.155,.006,.101)]
  C=[(xx+(j-.5)*.012*I/5,yy+(j-.5)*.047*(I%3),zz) for xx,yy,zz in C]
  rad=[(.087,.093),(.093,.095),(.086,.086),(.076,.074),(.061,.066),(.057,.064),(.058,.068),(.049,.053),(.041,.043),(.038,.041)]
  if shorts:
   tube('leg / shin',C[4:],[(vx*.84,vy*.84) for vx,vy in rad[4:]],skin,0);tube('cotton shorts',C[:6],[(vx*1.1+.008,vy*1.08+.008) for vx,vy in rad[:6]],denim,.0038)
   tube('sport sock',C[-3:],[(.042,.046),(.040,.043),(.039,.045)],accent,.0015);line('woven hem',[(C[5][0]-.043,C[5][1]-.046,C[5][2]+.005),(C[5][0],C[5][1]-.070,C[5][2]),(C[5][0]+.043,C[5][1]-.046,C[5][2]+.005)],.0015,seam)
  else:
   tube('jeans',C,[(vx*wide,vy)for vx,vy in rad],denim,.0047)
   line('long outside leg seam',[(xx+side*ra[0]*wide,yy+.010,zz)for (xx,yy,zz),ra in zip(C,rad)],.00145,seam)
  ax,ay,az=C[-1];ell('trainer sole',(ax,ay-.043,.041),(.056,.118,.029),sole);ell('trainer upper',(ax,ay-.032,.075),(.052,.11,.043),dark)
  for l in range(3):
   yy=ay-.068+l*.016;line('flat lace',[(ax-.029,yy,.102+l*.001),(ax+.029,yy-.008,.103+l*.002)],.0019,accent)
 # hips integrated with denim; actual tunic below its hem remains opaque at every pose.
 ell('seat',(shift,.012,.915),(.173*wide,.108,.125),denim)
 bod=[(.867,.175,.116),(.905,.179,.116),(.950,.178,.115),(.969,.166,.111),(1.008,.163,.110),(1.051,.158,.106),(1.093,.157,.104),(1.13,.166,.108),(1.18,.172,.111),(1.242,.183,.116),(1.285,.19,.113),(1.326,.198,.109),(1.36,.198,.101),(1.391,.173,.089),(1.415,.102,.068),(1.422,.065,.053)]
 tube('sewn outer top',[(shift*(1-t),.002,z)for t,(z,rx,ry) in zip([j/(len(bod)-1)for j in range(len(bod))],bod)],[(rx*wide,ry)for z,rx,ry in bod],sh,.004)
 ell('neck',(0,-.021,1.461),(.053,.055,.082),skin);tube('rib collar',[(0,-.004,1.415),(0,-.004,1.427)],[(.070,.058),(.071,.056)],accent if I in (0,2,5) else sh,.0005)
 if I in (2,4,7):
  line('jacket front fastening',[(.004,-.114,.91),(.002,-.114,1.12),(-.002,-.116,1.28),(0,-.080,1.414)],.0034,metal)
  for side in [-1,1]:line('slant pocket seam',[(side*.137,-.081,1.071),(side*.088,-.104,.99)],.003,accent)
 elif I in (0,3,5):
  # Two slim appliqued chest stripes trace torso, do not float straight through it.
  for z,th in [(1.255,.004),(1.271,.006)]:
   line('club stripe',[(k*.166,-.117*math.sqrt(max(.14,1-(k*.88)**2))-.004,z)for k in [-1,-.65,0,.65,1]],th,accent)
 # Arms: sleeve cap, triceps, taper, forearm and individually jointed fingers.
 shoulderZ=1.354
 for j,side in enumerate((-1,1)):
  A=Vector((side*.170*wide,-.004,shoulderZ));E=Vector(poses[I][j][0]);W=Vector(poses[I][j][1]);long=I in (2,4,7)
  cap=ell('draped shoulder',A,(.072,.072,.077),sh);cap.rotation_euler[1]=side*.21
  C=[A,A.lerp(E,.16),A.lerp(E,.38),A.lerp(E,.64),A.lerp(E,.89),E,E.lerp(W,.15),E.lerp(W,.38),E.lerp(W,.67),E.lerp(W,.92),W]
  sizes=[(.067,.069),(.073,.071),(.061,.060),(.054,.051),(.044,.045),(.043,.044),(.046,.044),(.043,.042),(.032,.033),(.024,.028),(.023,.024)]
  if long:tube('jacket sleeve',C,[((a+.008)*wide,b+.008) for a,b in sizes],sh,.0032);tube('woven cuff',C[-2:],[(.033,.034),(.030,.030)],accent if I==7 else sh,.001)
  else:
   tube('bare forearm',C[2:],[(a,b)for a,b in sizes[2:]],skin,.0005)
   tube('short sleeve',C[:4],[(.073,.077),(.074,.073),(.068,.066),(.064,.062)],sh,.0027)
  v=(W-E).normalized()
  if I in (1,6):v=Vector((-side*.35,-.18,.72)).normalized()
  elif I==3:v=Vector((-side*.19,-.16,.96)).normalized()
  P=W+v*.034;hand=ell('palm',P,(.029,.019,.045),skin);hand.rotation_mode='QUATERNION';hand.rotation_quaternion=v.to_track_quat('Z','Y')
  sidev=Vector((1,0,0));sidev=(sidev-v*sidev.dot(v));sidev.normalize()
  for f,dy in enumerate([-.017,-.006,.005,.016]):
   D=W+v*.056+sidev*dy;length=[.034,.042,.041,.032][f]
   line('fingers',[D,D+v*length*.53+Vector((0,-.004,0)),D+v*length+Vector((0,-.008,0))],.0058,skin)
  line('thumb',[P+sidev*(-side*.016),P+v*.014+sidev*(-side*.031),P+v*.028+sidev*(-side*.032)],.007,skin)
 # CC0 human facial geometry; no full unclothed human mesh is rendered or bundled.
 headW=[.975,1.,1.09,.92,1.025,.98,.96,1.015][I]; headV=[(xx*.105*headW,-zz*.105,(yy+8.168)*.105)for xx,yy,zz in CCV]
 head=mesh('CC0 neutral face',headV,CCF,skin);head.data.materials.append(hair);head.data.materials.append(lip);beard=mat('short stubble',tuple(round(scol[I][k]*.67+hairc[I][k]*.33) for k in range(3)),.81,True);head.data.materials.append(beard)
 for poly in head.data.polygons:
  pp=poly.center;xx,yy,zz=pp;facefront=max(0,min(1,(-yy+.005)/.137)); hairline=1.574+.113*facefront+.006*sin(xx*48+I)
  if zz>hairline:poly.material_index=1
  elif I in (1,4,5) and zz<1.529+.008*math.cos(xx*31) and yy<-.096 and abs(xx)<.072:poly.material_index=3
  elif 1.519<zz<1.531 and yy<-.138 and abs(xx)<.031:poly.material_index=2
 for s in (-1,1):
  xx=s*.03225*headW;ell('sclera',(xx,-.1315,1.6230),(.0146,.0149,.0146),eye);ell('iris',(xx-.002,-.1449,1.6238),(.0062,.0023,.0062),iris)
  line('eyebrow',[(xx-s*.016,-.138,1.641),(xx,-.144,1.644),(xx+s*.019,-.137,1.642)],.0029,hair)
 if I in (1,4,7):
  ell('canvas baseball crown',(0,-.010,1.700),(.103,.109,.057),sh if I!=4 else accent)
  brim=ell('curved visor',(0,-.102,1.692),(.098,.066,.0083),dark if I!=4 else accent);brim.rotation_euler.x=.11
 elif I in (0,3,6):
  for s in (-1,1):ell('temple hair',(s*.080,.005,1.619),(.017,.066,.067 if I!=3 else .088),hair)
  ell('ponytail',(0,.091,1.583),(.045,.056,.083 if I!=3 else .114),hair,(-.22,0,0))
 if I in (1,5):
  for s in (-1,1):ell('sunglass lens',(s*.038,-.150,1.623),(.035,.005,.017),dark)
  line('shade bridge',[(-.015,-.150,1.625),(0,-.158,1.627),(.015,-.150,1.625)],.0026,metal)
 if I in (1,6):
  C=(0,-.257,1.55 if I==1 else 1.319);phone=cube('smartphone',C,(.134,.012,.066) if I==1 else (.064,.012,.120),dark,.005)
  if I==1:ell('two cameras',(.046,-.265,1.564),(.007,.002,.007),metal)
 # Uniform human stature variation, keeping the feet anchored in every cell.
 scale=[.99,1.015,1.027,.950,1.00,1.04,.955,.99][I]
 root=bpy.data.objects.new('spectator rig',None);sc.collection.objects.link(root)
 for ob in list(sc.objects):
  if ob!=root:ob.parent=root
 root.scale=(scale,scale,scale);root.rotation_euler[2]=math.radians([-13,7,19,-8,12,-16,15,-12][I])
 cam=bpy.data.cameras.new('Course camera');cam.type='ORTHO';cam.sensor_fit='VERTICAL';cam.ortho_scale=2.05
 co=bpy.data.objects.new('camera',cam);sc.collection.objects.link(co);sc.camera=co;co.location=(.0,-4.9,1.16);aim(co,(0,0,.998))
 area('sunlit street',(-3.1,-4.0,4.9),460,2.9,(1.,.91,.78));area('azure fill',(4.,-1.8,3.0),150,3.5,(.77,.86,1.));area('stone bounce',(1.8,2.8,3.3),280,2.5,(1.,.88,.73))
 sc.render.filepath=str(fn);print('RENDER ORIGINAL '+str(I),flush=True);bpy.ops.render.render(write_still=True)
