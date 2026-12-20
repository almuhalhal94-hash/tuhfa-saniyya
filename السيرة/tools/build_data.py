import json,re
# شغّله من جذر المستودع: python3 "السيرة/tools/build_data.py"
exec(open('تطبيق-حياتي/tools/bank.py').read());exec(open('السيرة/tools/sira.py').read());exec(open('السيرة/tools/abubakr.py').read());exec(open('السيرة/tools/umar.py').read());exec(open('السيرة/tools/uthman.py').read());exec(open('السيرة/tools/ali.py').read());exec(open('السيرة/tools/bilal.py').read());exec(open('السيرة/tools/abdurrahman.py').read());exec(open('السيرة/tools/abuhurayra.py').read());exec(open('السيرة/tools/anas.py').read());exec(open('السيرة/tools/jabir.py').read());exec(open('السيرة/tools/kaab.py').read());exec(open('السيرة/tools/amr.py').read());exec(open('السيرة/tools/musab.py').read());exec(open('السيرة/tools/salman.py').read());exec(open('السيرة/tools/khalid.py').read());exec(open('السيرة/tools/khadija.py').read());exec(open('السيرة/tools/aisha.py').read());exec(open('السيرة/tools/fatima.py').read());exec(open('السيرة/tools/umm_salama.py').read());exec(open('السيرة/tools/umm_sulaym.py').read());exec(open('السيرة/tools/asma.py').read());exec(open('السيرة/tools/sumayya.py').read());exec(open('السيرة/tools/uways.py').read());exec(open('السيرة/tools/said.py').read());exec(open('السيرة/tools/hasan.py').read());exec(open('السيرة/tools/umar_aziz.py').read());exec(open('السيرة/tools/hafsa.py').read());exec(open('السيرة/tools/muadha.py').read());exec(open('السيرة/tools/umm_darda.py').read());exec(open('السيرة/tools/ahmad.py').read());exec(open('السيرة/tools/fudayl.py').read());exec(open('السيرة/tools/ibn_mubarak.py').read());exec(open('السيرة/tools/ibrahim.py').read());exec(open('السيرة/tools/yusuf.py').read());exec(open('السيرة/tools/musa.py').read());exec(open('السيرة/tools/muhammad.py').read())
q={c["id"]:c for c in json.load(open('/tmp/qj/package/dist/quran.json'))}
AD=str.maketrans("0123456789","٠١٢٣٤٥٦٧٨٩")
def fx(s):
    s=re.sub(r"\((?:سورة )?([^()\d]+?) (\d+)\s*[-–]\s*(\d+)\)",r"(سورة \1، الآيات من \2 إلى \3)",s)
    s=re.sub(r"(سورة [^()\d]+?) \((\d+)\s*[-–]\s*(\d+)\)",r"\1، الآيات من \2 إلى \3",s)
    assert not re.search(r"\d\s*[-–]\s*\d",s),s
    return s.translate(AD)
ids={s['id'] for s in S}
def ay(ref,ex=""):
    s,a=map(int,ref.split(':'));txt=q[s]['verses'][a-1]['text'].replace('۞','').strip();full=True
    if ex.startswith('w:'):
        i,j=map(int,ex[2:].split('-'));w=txt.split();full=(i==1 and j==len(w));txt=' '.join(w[i-1:j])
    else: assert not ex
    return txt,fx(f"سورة {q[s]['name']}، {'الآية' if full else 'من الآية'} {a}")
out=[]
for e in B:
    assert e['st']['p'] in ids,e['id']
    ev=[]
    for x in e['ev']:
        if x[0]=='a': txt,r=ay(x[1],x[2]);ev.append({"t":"a","x":txt,"r":r})
        else: ev.append({"t":"h","x":fx(x[1]),"r":fx(x[2])})
    st={k:(fx(v) if k!='p' else v) for k,v in e['st'].items()}
    out.append({"id":e['id'],"d":e['d'],"q":fx(e['q']),"k":e['k'],"a":fx(e['a']),"ev":ev,"st":st,"step":fx(e['step']),"warn":e.get('warn',False)})
lx,lr=ay('13:28','w:7-11')
# sira v2: full entries registered in FULLMAP, others pending
def full(p):
    sec=[]
    for k,v in p['sec']:
        if k=='events': sec.append([k,[[fx(a),fx(b)] for a,b in v]])
        else: sec.append([k,[fx(x) for x in v]])
    return {"id":p['id'],"n":p['n'],"l":fx(p['l']),"t":p['t'],"g":p['g'],"bm":p['bm'],"d":p['d'],"full":True,
            "facts":[[a,fx(b),c] for a,b,c in p['facts']],"sec":sec,"src":[fx(x) for x in p['src']]}
G={"sahabiyat":"f","tabiyat":"f"}
SV=[]
FULLMAP={p['id']:p for p in (AB,UM,UT,AL,BL,AR,AH,AN,JB,KM,AS,MS,SL,KH,KD,AI,FT,US,UL,AM,SM,UW,SD,HS,UZ,HF,MD,UD,HB,FD,MB,IB,YS,MU,MH)}
for s in S:
    if s['id'] in FULLMAP: SV.append(full(FULLMAP[s['id']]))
    else: SV.append({"id":s['id'],"n":s['n'],"l":fx(s['l']),"t":s['t'],"g":G.get(s['t'],"m"),"d":s['d'],"full":False})
assert any(x['id']=='abubakr' for x in S)
assert any(x['id']=='umar' for x in S)
json.dump({"D":D,"B":out,"logo":{"x":lx,"r":lr},"S":[{"id":s["id"],"n":s["n"]} for s in S]},open('hayati_data.json','w'),ensure_ascii=False)
json.dump(SV,open('sira.json','w'),ensure_ascii=False)
print(len(out),'entries,',len(SV),'sira')
