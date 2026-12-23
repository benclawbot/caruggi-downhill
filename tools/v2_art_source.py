"""Locked first-party CC0 PBR source access. No footage, map screenshots, or localized third-party shots enter the art build."""
from pathlib import Path
import sys,os,json,hashlib,concurrent.futures as cf
sys.dont_write_bytecode=True
from build_materials import fetch,meta,CACHE
from PIL import Image
import numpy as np
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'dist/assets/materials';DOC=ROOT/'docs/art/v2';DOC.mkdir(parents=True,exist_ok=True)
CACHE2=Path(os.getenv('CARUGGI_ART_CACHE',str(CACHE.parent/'caruggi-v2-art'/'locked')));CACHE2.mkdir(exist_ok=True,parents=True)
META=None;SOURCES={}; LOCKFILE=DOC/'source-lock.json'; LOCK=json.loads(LOCKFILE.read_text()) if LOCKFILE.exists() else {}
def get(n,k,res='2k'):
 global META
 # Prefer committed first-party byte locks, avoiding live metadata when input is cached.
 locked=LOCK.get(n,{});signed=locked.get('files',{}).get(k)
 if signed and signed.get('resolution')==res:
  a=signed;ext=a['url'].rsplit('.',1)[1];f=CACHE2/(n+'-'+k+'-'+res+'.'+ext)
  fetch(a['url'],f,a['md5']);entry=SOURCES.setdefault(n,{**locked,'files':{}});entry['files'][k]=signed.copy();return f
 if META is None:META=meta('assets?t=textures')
 d=meta('files/'+n);keys={'albedo':['Diffuse','color','diff','albedo'],'normal':['nor_gl','NormalGL'],'roughness':['Rough','roughness'],'height':['Displacement','Height'],'ao':['AO','Occlusion']}
 kk=next((q for q in d if q.lower() in [i.lower() for i in keys[k]]),None)
 if not kk:return None
 opts=d[kk];real=res if res in opts else ('1k' if '1k' in opts else sorted(opts)[0])
 types=opts[real];a=types.get('jpg') or types.get('png');ext=a['url'].rsplit('.',1)[1];f=CACHE2/(n+'-'+k+'-'+real+'.'+ext)
 fetch(a['url'],f,a['md5']);rec=SOURCES.setdefault(n,{'license':'CC0-1.0','credit':', '.join(META[n].get('authors',{})),'page':'https://polyhaven.com/a/'+n,'physicalMillimetres':META[n].get('dimensions',[]),'files':{}});rec['files'][k]={'url':a['url'],'md5':a['md5'],'resolution':real}
 return f
def ensure(ns):
 jobs=[(n,k,'2k' if k in ('albedo','normal','height') else '1k') for n in ns for k in ['albedo','normal','roughness','height']]
 with cf.ThreadPoolExecutor(max_workers=7) as pool:
  for _ in pool.map(lambda x:get(*x),jobs):pass
def load(n,k,size):
 p=get(n,k,'2k' if k in ('albedo','normal','height') else '1k')
 if p:
  a=Image.open(p).convert('RGB' if k in ('albedo','normal') else 'L');a=a.resize((size,size),Image.Resampling.LANCZOS);return np.asarray(a,np.float32)
 return np.zeros([size,size],dtype=np.float32)+128
def record():
 file=DOC/'source-lock.json';old=json.loads(file.read_text()) if file.exists() else {};old.update({n:{**old.get(n,{}),**v,'files':{**old.get(n,{}).get('files',{}),**v['files']}} for n,v in SOURCES.items()});file.write_text(json.dumps(dict(sorted(old.items())),indent=2)+'\n')
if __name__=='__main__':ensure(sys.argv[1:]);record();print('Verified first-party scan maps:',len(SOURCES))
