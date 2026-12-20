# يولّد السيرة/sira.json والسيرة/index.html. شغّله من جذر المستودع بعد `npm pack quran-json` وفكّه في /tmp/qj:
#   python3 "السيرة/tools/build_page.py"
import json,os,tempfile
R=os.getcwd(); T=tempfile.mkdtemp()
src=open(R+'/السيرة/tools/build_data.py').read()
os.chdir(T); exec(compile(src.replace("open('","open(R+'/").replace("open(R+'//tmp/","open('/tmp/").replace("open(R+'/hayati_data.json'","open('hayati_data.json'").replace("open(R+'/sira.json'","open('sira.json'"),'build_data','exec'),{'R':R})
SV=json.load(open('sira.json')); os.chdir(R)
json.dump(SV,open('السيرة/sira.json','w'),ensure_ascii=False)
t=open('السيرة/tools/sira_tpl.html').read()
open('السيرة/index.html','w').write(t.replace('__CSS__',open('السيرة/tools/night.css').read()).replace('__SIRA__',json.dumps(SV,ensure_ascii=False).replace('<','\\u003c')))
print('full:',[s['id'] for s in SV if s.get('full')])
