"""Build contact sheet + capture receipt from the four real renderer output dirs.
Usage: python3 tools/assemble-city-qa.py /path/to/captures docs/v5-qa/city
Each source dir is named with the full course id and contains egl-stats.json.
"""
import hashlib, json, pathlib, sys
from PIL import Image, ImageDraw, ImageFont
source,out=map(pathlib.Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()
base=pathlib.Path('/usr/share/fonts/truetype/dejavu');bold=ImageFont.truetype(str(base/'DejaVuSans-Bold.ttf'),19); mono=ImageFont.truetype(str(base/'DejaVuSansMono.ttf'),15)
size=(640,360); border=10; caption=42; row=size[1]+caption; sheet=Image.new('RGB',(size[0]*2+border*3,row*2+border*3),(18,22,22)); ink=ImageDraw.Draw(sheet)
proof={'scope':'Rendered riding-camera frames from a real fixed-step run on each stage. The contact sheet is resized; no compositing or paint over any frame. Do not interpret render cost as measured phone performance.','frames':[]}
city_source=None
for n,(course,city,tag) in enumerate([('genova-righi-zecca','Genoa','egl-1676'),('valparaiso','Valparaíso','egl-0316'),('taxco','Taxco','egl-0497'),('lisbon','Lisbon','egl-0388')]):
 root=source/course; image=root/(tag+'.jpg'); data=json.loads((root/'egl-stats.json').read_text()); report=next(r for r in data['reports'] if r['tag']==tag); assert data['courseId']==course and report['pose']=='simulation' and not report['shaderIssues'] and not report['errors']; assert data['viewport']==[1280,720] and report['speedMps']>0
 city_files={p:v for p,v in data['productionSources'].items() if p in ['js/living-city.js','js/city-head.js','js/city-sites.js']}; assert len(city_files)==3
 if city_source: assert city_source==city_files
 else: city_source=city_files
 with Image.open(image) as frame:
  assert list(frame.size)==data['viewport'];x=border+(n%2)*(size[0]+border);y=border+(n//2)*(row+border);sheet.paste(frame.convert('RGB').resize(size,Image.Resampling.LANCZOS),(x,y));ink.text((x+3,y+size[1]+8),city.upper(),font=bold,fill=(241,226,198));ink.text((x+size[0]-3,y+size[1]+10),f"{int(report['s']):,} m  /  {round(report['speedMps']*3.6)} km/h",anchor='ra',font=mono,fill=(206,209,197))
 proof['frames'].append({'course':course,'stationMetres':report['s'],'riderStationMetres':round(report['simulationStation'],3),'speedMps':round(report['speedMps'],3),'frame':tag+'.jpg','nativeJpegSha256':sha(image),'fullVisualSourceSetSha256':hashlib.sha256(json.dumps(data['productionSources'],sort_keys=True,separators=(',',':')).encode()).hexdigest(),'viewport':data['viewport'],'driver':data['driver']['driver'],'version':data['driver']['version'],'shaders':report['shaders'],'programs':report['programs'],'shaderErrors':report['shaderIssues'],'glErrors':report['errors']})
proof['citySourceSha256']=city_source; imageout=out/'race-day-world-tour.jpg';sheet.save(imageout,quality=88,optimize=True,subsampling=0);proof['contactSheetSha256']=sha(imageout);(out/'native-captures.json').write_text(json.dumps(proof,indent=2)+'\n');print(imageout,proof['contactSheetSha256'])
