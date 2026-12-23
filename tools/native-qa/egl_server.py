"""Private stdin/stdout JSON-line transport for the game's offscreen native-GL test.
Not a browser, not a general GL implementation. Supports only the calls this game uses.
Run through render.mjs. Khronos GL registry XML path passed in argv (see README).
"""
import base64, ctypes as C, json, sys, xml.etree.ElementTree as ET
from pathlib import Path
from PIL import Image
r=ET.parse(sys.argv[1]).getroot()
W,H=map(int,sys.argv[2:4])
out=Path(sys.argv[4]).resolve()
if not out.is_dir(): raise ValueError(str(out))
EGL=C.CDLL('libEGL.so.1'); GL=C.CDLL('libGLESv2.so.2')
P=C.c_void_p; U=C.c_uint; I=C.c_int; F=C.c_float; B=C.c_ubyte
def ef(name,ret,*args):
 fn=getattr(EGL,name);fn.restype=ret;fn.argtypes=list(args);return fn
def ia(*vals):return (I*len(vals))(*vals)
d=ef('eglGetPlatformDisplay',P,U,P,P)(0x31dd,None,None)
maj,minr=I(),I()
assert d and ef('eglInitialize',U,P,P,P)(d,C.byref(maj),C.byref(minr)), 'surfaceless EGL initialize failed'
assert ef('eglBindAPI',U,U)(0x30a0)
choose=ef('eglChooseConfig',U,P,P,P,I,P); cfg=P(); count=I()
msaa=0
q=ia(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,24,0x3026,8,0x3032,int(bool(msaa)),0x3031,msaa,0x3038)
assert choose(d,q,C.byref(cfg),1,C.byref(count))
assert count.value
surf=ef('eglCreatePbufferSurface',P,P,P,P)(d,cfg,ia(0x3057,W,0x3056,H,0x3038));assert surf
ctx=ef('eglCreateContext',P,P,P,P,P)(d,cfg,None,ia(0x3098,3,0x3038));assert ctx
assert ef('eglMakeCurrent',U,P,P,P,P)(d,surf,surf,ctx)
enums={}
for a in r.findall('enums/enum'):
 k=a.get('name','')[3:]
 try:v=int(a.get('value'),0)
 except (ValueError,TypeError):continue
 if v>=0 and v<=0xffffffff:enums.setdefault(k,v)
enums.update(UNPACK_FLIP_Y_WEBGL=37440,UNPACK_PREMULTIPLY_ALPHA_WEBGL=37441,CONTEXT_LOST_WEBGL=37442,UNPACK_COLORSPACE_CONVERSION_WEBGL=37443,BROWSER_DEFAULT_WEBGL=37444)
spec={e.findtext('proto/name'):e for e in r.findall('commands/command') if e.find('proto') is not None}
typeMap={'GLenum':U,'GLbitfield':U,'GLuint':U,'GLint':I,'GLsizei':I,'GLboolean':B,'GLfloat':F,'GLclampf':F,'GLsizeiptr':C.c_ssize_t,'GLintptr':C.c_ssize_t,'GLchar':C.c_char,'GLubyte':B,'GLint64':C.c_longlong,'GLuint64':C.c_ulonglong,'GLdouble':C.c_double,'GLushort':C.c_ushort,'GLshort':C.c_short,'GLbyte':C.c_byte,'GLsync':P,'void':None}
def ctype(e):
 text=''.join(e.itertext());t=e.findtext('ptype','void')
 return P if '*' in text else typeMap.get(t,P)
funcs={}
def gl(n,*args):
 if n not in funcs:
  u=spec[n];t=getattr(GL,n);t.argtypes=[ctype(p) for p in u.findall('param')];t.restype=ctype(u.find('proto'));funcs[n]=t
 # WebIDL integer conversion truncates a Number toward zero (e.g. log2 mip levels
 # for a non-power-of-two image); ctypes by itself rejects the float entirely.
 fn=funcs[n];args=[int(a) if isinstance(a,float) and t in (I,U,B,C.c_short,C.c_ushort,C.c_byte,C.c_ssize_t) else a for a,t in zip(args,fn.argtypes)]
 return fn(*args)
def string(p):
 return C.string_at(p).decode(errors='replace') if p else ''
def geti(n,obj,k):
 v=I();gl(n,obj,k,C.byref(v));return v.value
def iprop(k,count=1):
 v=(I*count)();gl('glGetIntegerv',k,v);return list(v) if count>1 else v[0]
glExtensions={string(gl('glGetStringi',0x1f03,i)).removeprefix('GL_') for i in range(iprop(0x821d))}
admitted=sorted(glExtensions & {'EXT_texture_filter_anisotropic','EXT_color_buffer_float','EXT_color_buffer_half_float','OES_texture_float_linear'})
print(json.dumps({'constants':enums,'driver':string(gl('glGetString',0x1F01)),'version':string(gl('glGetString',0x1F02)),'msaa':msaa,'extensions':admitted}),flush=True)
bufct=0; draws=0; programs=set(); errors=[]; errors_checked=0; checks={}; shaderLog=[]
gObjs={'Buffer','Framebuffer','Renderbuffer','Texture','VertexArray','Query','Sampler','TransformFeedback'}
def expand(x):
 if isinstance(x,dict) and 'b64'in x:
  return C.create_string_buffer(base64.b64decode(x['b64']))
 if isinstance(x,list):return x
 return x
def invoke(n,a):
 global bufct,draws,errors_checked
 if n=='capture':
  tag=a[0]
  if not tag.replace('-','').isalnum():raise ValueError('invalid tag')
  # Resolve to a normalized single-sample RGBA8 read attachment. No browser is used.
  gl('glFinish'); prevRead=iprop(0x8caa);prevDraw=iprop(0x8ca6)
  fbo=U();rb=U();gl('glGenFramebuffers',1,C.byref(fbo));gl('glGenRenderbuffers',1,C.byref(rb));prevRB=iprop(0x8ca7)
  gl('glBindRenderbuffer',0x8d41,rb.value);gl('glRenderbufferStorage',0x8d41,0x8058,W,H)
  gl('glBindFramebuffer',0x8ca9,fbo.value);gl('glFramebufferRenderbuffer',0x8ca9,0x8ce0,0x8d41,rb.value)
  assert gl('glCheckFramebufferStatus',0x8ca9)==0x8cd5
  gl('glBindFramebuffer',0x8ca8,prevRead);gl('glBlitFramebuffer',0,0,W,H,0,0,W,H,0x4000,0x2600)
  ex=gl('glGetError')
  if ex:errors.append(['resolve',ex])
  gl('glBindFramebuffer',0x8ca8,fbo.value);gl('glReadBuffer',0x8ce0)
  p=(B*(4*W*H))();gl('glReadPixels',0,0,W,H,0x1908,0x1401,p);err=gl('glGetError')
  gl('glBindFramebuffer',0x8ca8,prevRead);gl('glBindFramebuffer',0x8ca9,prevDraw);gl('glBindRenderbuffer',0x8d41,prevRB)
  gl('glDeleteFramebuffers',1,C.byref(fbo));gl('glDeleteRenderbuffers',1,C.byref(rb))
  if err: errors.append(['readPixels',err])
  rgba=Image.frombytes('RGBA',(W,H),bytes(p))
  if max(b-a for a,b in rgba.getextrema()[:3])<24: raise ValueError('uniform/suspect framebuffer; will not write a frame')
  rgba.transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB').save(out/(tag+'.jpg'),quality=94,subsampling=0)
  return {'draws':draws,'programs':len(programs),'errors':errors,'bufferDataBytesCumulative':bufct,'width':W,'height':H,'shaderIssues':shaderLog,'shaders':len(checks)}
 if n=='getError':return gl('glGetError')
 if n=='getParameter':
  k=a[0]
  if k in [0x1F00,0x1F01,0x1F02,0x8B8C]:return string(gl('glGetString',k))
  if k in (0x846D,0x846E):v=(F*2)();gl('glGetFloatv',k,v);return list(v)
  if k in (0x0BA2,0x0C10):return iprop(k,4)
  if k==0x0D3A:return iprop(k,2)
  if k==0x84ff:v=F();gl('glGetFloatv',k,C.byref(v));return v.value
  return iprop(k)
 if n=='getShaderPrecisionFormat':
  v=(I*2)();p=I();gl('glGetShaderPrecisionFormat',*a,v,C.byref(p));return {'rangeMin':v[0],'rangeMax':v[1],'precision':p.value}
 if n.startswith('create') and n[6:] in gObjs:
  u=U();gl('glGen'+n[6:]+'s',1,C.byref(u));return u.value
 if n.startswith('delete') and n[6:] in gObjs:
  u=U(a[0] or 0);gl('glDelete'+n[6:]+'s',1,C.byref(u));return
 if n in ('getShaderParameter','getProgramParameter'):
  return geti('glGet'+('Shader' if n=='getShaderParameter' else 'Program')+'iv',*a)
 if n in ('getShaderInfoLog','getProgramInfoLog'):
  s=C.create_string_buffer(32768);i=I();gl('glGet'+('Shader' if n=='getShaderInfoLog' else 'Program')+'InfoLog',a[0],32768,C.byref(i),s);return s.value.decode(errors='replace')
 if n in ('getActiveAttrib','getActiveUniform'):
  name=C.create_string_buffer(512);length,size,type_=I(),I(),U()
  gl('glGet'+n[3:],*a,512,C.byref(length),C.byref(size),C.byref(type_),name)
  return {'name':name.value.decode(),'size':size.value,'type':type_.value}
 if n in ('getUniformLocation','getAttribLocation'):
  s=C.create_string_buffer(a[1].encode());loc=gl('glGet'+n[3:],a[0],s);return None if n=='getUniformLocation' and loc<0 else loc
 if n=='shaderSource':
  b=a[1].encode();ptr=C.c_char_p(b);gl('glShaderSource',a[0],1,C.byref(ptr),None);return
 if n=='compileShader':
  gl('glCompileShader',a[0]);checks[a[0]]=bool(geti('glGetShaderiv',a[0],0x8B81))
  if not checks[a[0]]:shaderLog.append(invoke('getShaderInfoLog',a))
  return
 if n=='linkProgram':
  gl('glLinkProgram',a[0]);programs.add(a[0])
  if not geti('glGetProgramiv',a[0],0x8B82):shaderLog.append(invoke('getProgramInfoLog',a))
  return
 if n=='bufferData':
  data=a[1];sz=data if isinstance(data,int) else len(data)-1;bufct+=sz;gl('glBufferData',a[0],sz,None if isinstance(data,int) else data,a[2]);return
 if n=='bufferSubData':
  data=a[2];gl('glBufferSubData',a[0],a[1],len(data)-1,data);return
 if n.startswith('uniform') and n.endswith('v'):
  import re
  m=re.fullmatch(r'uniform(Matrix)?([234](?:x[234])?|1)([fiu]v?|uiv)',n)
  if not m:raise ValueError(n)
  mat,dim,typ=m.groups();K=F if typ[0]=='f' else U if typ[0]=='u' else I
  data=a[-1];buf=data if not isinstance(data,list) else (K*len(data))(*data)
  dims=dim.split('x');per=int(dims[0])*(int(dims[-1]) if mat else 1);count=(len(data) if isinstance(data,list) else (len(buf)-1)//4)//per
  gl('glU'+n[1:],a[0],count,*([bool(a[1])] if mat else []),buf);return
 if n=='drawBuffers':
  buf=(U*len(a[0]))(*a[0]);gl('glDrawBuffers',len(a[0]),buf);return
 if n=='clearDepth':n='clearDepthf'
 if n=='depthRange':n='depthRangef'
 if n=='bindAttribLocation':
  a[-1]=C.create_string_buffer(a[-1].encode())
 if n.startswith('draw'):draws+=1
 return gl('gl'+n[0].upper()+n[1:],*[0 if v is None else v for v in a])
for raw in sys.stdin.buffer:
 try:
  n,a=json.loads(raw); rez=invoke(n,[expand(z) for z in a]);err=gl('glGetError')
  if err:errors.append([n,err]); print('GL error',n,hex(err),file=sys.stderr) if len(errors)<12 else None
  print(json.dumps({'v':rez},separators=(',',':')),flush=True)
 except Exception as e:
  print(json.dumps({'error':str(e),'op':n,'exception':type(e).__name__}),flush=True)
