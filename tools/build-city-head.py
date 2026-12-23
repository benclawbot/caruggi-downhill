"""Offline-only, use: blender -b --factory-startup -P tools/build-city-head.py -- /path/to/pinned/base.obj dist/js/city-head.js
Shared MakeHuman CC0 head/neck topology from the V4 spectator art credits. No full body exported."""
import sys,pathlib,hashlib,json
import bpy
src,dst=map(pathlib.Path,sys.argv[sys.argv.index('--')+1:]);assert hashlib.sha256(src.read_bytes()).hexdigest()=='8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c'
pts=[];faces=[];group=''
for line in src.open():
 t=line.split()
 if t[:1]==['g']:group=' '.join(t[1:])
 if t[:1]==['v']:pts.append(tuple(map(float,t[1:4])))
 if t[:1]==['f'] and group=='body':
  f=[int(x.split('/')[0])-1 for x in t[1:]]
  if all(pts[i][1]>5.68 and abs(pts[i][0])<(.67 if pts[i][1]<6.38 else 1.29) for i in f):faces.append(f)
ids=sorted({i for f in faces for i in f}); re={v:k for k,v in enumerate(ids)};V=[(pts[i][0]*.105,(pts[i][1]+8.168)*.105-.033,pts[i][2]*.105-.021) for i in ids]
F=[tuple(re[i] for i in f) for f in faces]
mesh=bpy.data.meshes.new('CC0 head');mesh.from_pydata(V,[],F);mesh.update()
o=bpy.data.objects.new('CC0 head',mesh);bpy.context.scene.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True)
tri=o.modifiers.new('tri','TRIANGULATE');bpy.ops.object.modifier_apply(modifier=tri.name)
n=len(o.data.polygons); print('source triangles',n)
m=o.modifiers.new('small rendering topology','DECIMATE');m.ratio=350/n;m.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=m.name)
me=o.data;me.calc_loop_triangles();p2=[int(round(k*10000)) for v in me.vertices for k in v.co];f2=[i for f in me.loop_triangles for i in f.vertices]
print('output',len(p2)//3,len(f2)//3)
with dst.open('w') as out:
 out.write('// Quantized, decimated CC0 MakeHuman head only (0.1 mm units).\n// Provenance: ../assets/materials/SPECTATORS-CREDITS.txt and tools/build-city-head.py.\nexport const headP=Int16Array.from('+json.dumps(p2,separators=(',',':'))+');\nexport const headI=Uint16Array.from('+json.dumps(f2,separators=(',',':'))+');\n')
