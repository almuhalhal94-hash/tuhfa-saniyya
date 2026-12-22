#!/usr/bin/env python3
"""ينشئ مجلدًا جديدًا من «التفسير المحرر» بنسخ قالب muharrar3 وتسجيله في build.js وmemo.js وgen-index.js.

تشغيل (من tools/deck):
  python3 muharrar/newvol.py spec.json
spec.json:
  {"key": "muharrar4", "vol": 4, "volWord": "الرابع", "name": "المائدة",   # اسم/أسماء السور كما تظهر
   "suras": [5], "pdf": "at-tafsir al-muharrar 04  (sura al-Maida).pdf", "edition": "ط١ ١٤٣٧هـ/٢٠١٦م",
   "intro": [7, 10],                       # صفحات التعريف بالسورة (مطبوعة)؛ لمجلد متعدد السور: [[سورة، من، إلى], ...]
   "sections": [[5, 1, 2, 11], ...],       # [سورة، من آية، إلى آية، أول صفحة مطبوعة]
   "end": 622,                             # آخر صفحة مطبوعة قبل الفهرس
   "offset": 2}                            # صفحة PDF = المطبوعة + offset (افحص ترويسة صفحة)
"""
import json, os, re, sys

D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = json.load(open(sys.argv[1]))
key, name = S['key'], S['name']
DIR = 'التفسير-المحرر-' + name.replace(' ', '-')
T = os.path.join(D, 'muharrar3')
O = os.path.join(D, key)
os.makedirs(O, exist_ok=True)
SNAMES = json.load(open(os.path.join(D, 'muharrar', 'suras.json'))) if os.path.exists(os.path.join(D, 'muharrar', 'suras.json')) else {}

# الخطة: مداخل التعريف + المقاطع مرتبة بالصفحة
ent = []
intro = S['intro']
if intro and isinstance(intro[0], int):
    intro = [[S['suras'][0], intro[0], intro[1]]]
for s, a, b in intro:
    ent.append({'start': a, 'title': 'التعريف بسورة ' + S.get('snames', {}).get(str(s), name), 'ayat': '', 'sura': s})
for s, a, b, p in S['sections']:
    ent.append({'start': p, 'title': '', 'ayat': f'{s}:{a}-{s}:{b}', 'sura': s})
ent.sort(key=lambda e: e['start'])
plan = []
for i, e in enumerate(ent):
    en = ent[i + 1]['start'] - 1 if i + 1 < len(ent) else S['end']
    plan.append({'no': i + 1, 'title': e['title'], 'ayat': e['ayat'], 'sura': e['sura'], 'printed': f"{e['start']}-{en}", 'from': e['start'] + S.get('offset', 2), 'to': en + S.get('offset', 2)})
json.dump(plan, open(os.path.join(O, 'plan.json'), 'w'), ensure_ascii=False, indent=1)
N = len(plan)

def sub(src, dst, reps):
    s = open(os.path.join(T, src)).read()
    for a, b in reps:
        s = s.replace(a, b)
    open(os.path.join(O, dst), 'w').write(s)

open(os.path.join(O, 'q.js'), 'w').write("module.exports = require('../muharrar/q.js');\n")
sura_list = '، '.join('سورة ' + S.get('snames', {}).get(str(s), name) for s in S['suras'])
w = open(os.path.join(T, 'WORKER.md')).read()
w = w.replace('muharrar3', key).replace('سورة النساء (المجلد الثالث)', f"{sura_list} (المجلد {S['volWord']})")
w = w.replace('at-tafsir al-muharrar 03  (sura an-Nisa).pdf', S['pdf']).replace('"at-tafsir al-muharrar 03*"', f'"at-tafsir al-muharrar {S["vol"]:02d}*"')
w = w.replace('Q[3]', 'Q[S-1]').replace("'4:a', '4:b'", "'S:a', 'S:b'").replace("ayat('4:1', '4:1')", "ayat('S:1', 'S:1')")
w = w.replace("part: 'سورة النساء'", "part: 'سورة …' (اسم سورة المقطع)")
w = w.replace('/tmp/nspg_', f'/tmp/v{S["vol"]}pg_').replace('/tmp/ns_', f'/tmp/v{S["vol"]}_')
w += f"\n## ملاحظة المجلد\nS = رقم السورة في المصحف (الحقل sura في plan.json). سور المجلد: {sura_list} ({', '.join(map(str, S['suras']))}).\n"
open(os.path.join(O, 'WORKER.md'), 'w').write(w)
sub('intro.js', 'intro.js', [('muharrar3', key), ('التفسير-المحرر-النساء', DIR), ('التفسير · سورة النساء', 'التفسير · ' + sura_list),
    ('سورة النساء — عروض', sura_list + ' — عروض'), ('المجلد الثالث (سورة النساء)', f"المجلد {S['volWord']} ({sura_list})"),
    ('ط١ ١٤٣٧هـ/٢٠١٦م', S['edition']), ('التفسير المحرر - النساء.png', f'التفسير المحرر - {name}.png'), ('(سورة النساء)', f'({sura_list})')])
sub('gen-comprehensive.js', 'gen-comprehensive.js', [('muharrar3', key), ('47', str(N + 1)), ('١–٤٦', '١–' + ''.join('٠١٢٣٤٥٦٧٨٩'[int(c)] for c in str(N))),
    ('n <= 46', f'n <= {N}'), ('سورة النساء', sura_list)])

def ins(f, block):
    p = os.path.join(D, f)
    s = open(p).read()
    if f'\n  {key}: ' in s:
        return
    i = s.index('\n  majalis')
    open(p, 'w').write(s[:i] + block + s[i:])

title = 'التفسير المحرر للقرآن الكريم: ' + sura_list
ins('build.js', f"""
  {key}: {{
    name: '{title}', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: {name}', dir: '{DIR}',
    sec: {{ matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' }},
    chip: {{ sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' }},
    ex: {{ quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' }},
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  }},""")
ins('memo.js', f"""
  {key}: {{ name: '{title}', short: 'التفسير المحرر - {name}', dir: '{DIR}', lessons: '{key}', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: {{ matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] }} }},""")
ins('gen-index.js', f"""
  {key}: {{ dir: '{DIR}', lessons: '{key}', name: 'التفسير المحرر للقرآن الكريم ({name})', short: 'التفسير المحرر: {name}', badge: 'التفسير', css: '../التحفة-السنية/assets/style.css',
    sub: 'عروض تفاعلية لكل مقطع: الآيات بخط المصحف، والتفسير (المعنى الإجمالي وغريب الكلمات وتفسير الآيات آيةً آية والفوائد والبلاغة)، والتشجير، والتقويم، ونموذج الإجابة',
    note: 'ثبّت الخطوط من مجلد <b>التحفة-السنية/خطوط</b> مرة واحدة على جهاز العرض.',
    src: 'الكتاب: التفسير المحرر للقرآن الكريم — القسم العلمي بمؤسسة الدرر السنية (الظهران)، المجلد {S['volWord']} ({sura_list})، {S['edition']}' }},""")
os.makedirs(os.path.join(D, '..', '..', DIR), exist_ok=True)
print(key, DIR, N, 'lessons + comprehensive', N + 1, 'pages', sum(p['to'] - p['from'] + 1 for p in plan))
