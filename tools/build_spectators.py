#!/usr/bin/env python3
"""Bake original digital race spectators using Blender and a single CC0 anatomical head topology.
Player downloads just an atlas; no remote calls, collections of third-party people, or likenesses of actual spectators.
"""
import hashlib,json,subprocess,tempfile
from pathlib import Path
from PIL import Image,ImageDraw
from build_materials import OUT,DOC,CACHE,fetch,jpg
ASSET='https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/3dobjs/base.obj'
PAGE='https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj'
LICENSE='https://static.makehumancommunity.org/about/license.html'
NAMES=['Double cheer','Phone filming','Arms folded','Clapping','Jacket and cap','Pointing uphill','Phone at chest','One hand high']
def main():
 obj=fetch(ASSET,CACHE/'makehuman-original-base.obj');header=obj.read_text()[:1200]
 if 'CC0' not in header:raise RuntimeError('Base asset must carry its explicit CC0 release')
 dest=CACHE/'original-figures-v5';dest.mkdir(exist_ok=True);params=dest/'params.json'
 params.write_text(json.dumps({'obj':str(obj),'out':str(dest)}))
 log=dest/'render.log'
 with log.open('w') as f:subprocess.run(['blender','-b','-t','3','-P',str(Path(__file__).with_name('render_spectators_blender.py')),'--',str(params)],check=True,stdout=f,stderr=subprocess.STDOUT)
 atlas=Image.new('RGBA',(1024,512));proof=Image.new('RGB',(8*138,342),(150,153,140))
 for i,name in enumerate(NAMES):
  im=Image.open(dest/(str(i)+'.png')).convert('RGBA');alpha=im.getchannel('A');bounds=alpha.getbbox()
  if not bounds or bounds[2]-bounds[0]<35 or bounds[3]-bounds[1]<145:raise RuntimeError('Missing/empty spectator '+name+' '+str(bounds))
  cond=im.resize((256,256),Image.Resampling.LANCZOS);atlas.paste(cond,((i%4)*256,(i//4)*256))
  prv=im.copy();prv.thumbnail((134,310),Image.Resampling.LANCZOS);proof.paste(prv,(i*138+(138-prv.width)//2,313-prv.height),prv.getchannel('A'));ImageDraw.Draw(proof).text((i*138+5,321),name,fill='#202820')
 atlas.save(OUT/'spectators.webp',format='WEBP',quality=90,method=6,exact=True);jpg(proof,DOC/'spectator-contact-sheet.jpg',88)
 rec={'albedo':'spectators.webp','rows':2,'columns':4,'pixelSize':[1024,512],'alphaMode':'mask','source':'Original clothes, poses, bodies, accessories, shading and lighting; MakeHuman CC0 head topology','sourceRecord':'SPECTATORS-CREDITS.txt','cells':NAMES}
 (DOC/'spectator-sources.json').write_text(json.dumps({'CC0_head':{'source':PAGE,'assetLicense':LICENSE,'sha256':hashlib.sha256(obj.read_bytes()).hexdigest()},'original':['clothed body, full limbs, shoes, sewing, eyes, hairstyle geometry, hats, phones, eyewear, poses and camera/render setup']},indent=2)+'\n')
 (OUT/'SPECTATORS-CREDITS.txt').write_text('Eight original computer-generated race spectators, not photographs of real spectators. Clothes, limbs, poses, accessories, hair treatment, camera and lighting generated for this game.\nAnatomical face base: MakeHuman Community, CC0 1.0.\n'+PAGE+'\n'+LICENSE+'\nhttps://creativecommons.org/publicdomain/zero/1.0/\n')
 (OUT/'spectators.json').write_text(json.dumps(rec,indent=2)+'\n')
 for fn in ('manifest.json','architecture.json'):
  f=OUT/fn;doc=json.loads(f.read_text());doc['crowdAtlas']=rec;f.write_text(json.dumps(doc,indent=2)+'\n')
 print('Ready',OUT/'spectators.webp')
if __name__=='__main__':main()
