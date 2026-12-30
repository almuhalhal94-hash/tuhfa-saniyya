#!/usr/bin/env python3
"""ينشئ كتاب سورة جديدة من «مجالس التفسير» (من المجلس ٧٩ فصاعدًا، كل سورة كتاب مستقل) ويسجله في build.js وmemo.js وgen-index.js.

تشغيل (من tools/deck):  python3 majalis/newsura.py <رقم السورة>      مثال: python3 majalis/newsura.py 3
المدخل: majalis/inventory.json، حصر المجالس ٧٩–٥٧٣ من ملف التفريغ الكامل (١٧٤٥ صفحة): المجلس، السورة، الآيات، صفحات الـPDF.
الناتج: majalisN/plan.json (العناوين مبدئية تُحسَّن عند الكتابة) وmajalisN/q.js.
"""
import json, os, sys

D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = int(sys.argv[1])
INV = json.load(open(os.path.join(D, 'majalis', 'inventory.json')))
S = next(x for x in INV['suras'] if x['sura'] == s)
key, name = f'majalis{s}', S['name']
DIR = 'مجالس-التفسير-' + name.replace(' ', '-')
AR = lambda n: ''.join('٠١٢٣٤٥٦٧٨٩'[int(c)] for c in str(n))
rng = lambda m: 'مقدمة السورة' if not m['from'] else (f"الآية {AR(m['from'])}" if m['from'] == m['to'] else f"الآيات {AR(m['from'])}–{AR(m['to'])}")

O = os.path.join(D, key)
os.makedirs(O, exist_ok=True)
plan = [{'no': i + 1, 'majlis': m['majlis'], 'title': m.get('title') or f'سورة {name}: {rng(m)}',
         'from': m['from'] and f"{s}:{m['from']}", 'to': m['to'] and f"{s}:{m['to']}", 'sheikh': S['sheikh'], 'pdf': m['pdf']}
        for i, m in enumerate(S['majalis'])]
if not os.path.exists(os.path.join(O, 'plan.json')):
    json.dump(plan, open(os.path.join(O, 'plan.json'), 'w'), ensure_ascii=False, indent=1)
open(os.path.join(O, 'q.js'), 'w').write("module.exports = require('../majalis/q.js');\n")


def ins(f, block):
    p = os.path.join(D, f)
    t = open(p).read()
    if f'\n  {key}: ' in t:
        return
    i = t.index('\n  mawarith')
    open(p, 'w').write(t[:i] + block + t[i:])


a, b = AR(S['majalis'][0]['majlis']), AR(S['majalis'][-1]['majlis'])
title, short = f'مجالس التفسير: سورة {name}', f'مجالس التفسير: {name}'
ins('build.js', f"""
  {key}: {{
    name: '{title}', author: 'تفريغ المجالس المرئية لمعهد القراءات وإعداد معلمي القرآن الكريم بالبحرين', short: '{short}', dir: '{DIR}',
    sec: {{ matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' }},
    chip: {{ sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' }},
    ex: {{ quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' }},
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  }},""")
ins('memo.js', f"""
  {key}: {{ name: '{title}', short: 'مجالس التفسير - {name}', dir: '{DIR}', lessons: '{key}', subject: 'في التفسير', unit: 'مجلسًا', noteLbl: 'المعنى',
    sec: {{ matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] }} }},""")
ins('gen-index.js', f"""
  {key}: {{ dir: '{DIR}', lessons: '{key}', name: '{title}', short: '{short}', badge: 'التفسير', css: '../التحفة-السنية/assets/style.css',
    sub: 'عروض تفاعلية لكل مجلس: الآيات بخط المصحف، والتفسير آيةً آية (المعاني والفوائد ولطائف التعبير)، والتشجير، والتقويم، ونموذج الإجابة',
    note: 'ثبّت الخطوط من مجلد <b>التحفة-السنية/خطوط</b> مرة واحدة على جهاز العرض.',
    src: 'المصدر: تفريغ مختصر للمجالس المرئية {a}–{b} لمعهد القراءات وإعداد معلمي القرآن الكريم بمملكة البحرين' }},""")
os.makedirs(os.path.join(D, '..', '..', DIR), exist_ok=True)
print(key, DIR, len(plan), 'مجلسًا، صفحات', sum(p['pdf'][1] - p['pdf'][0] + 1 for p in plan))
