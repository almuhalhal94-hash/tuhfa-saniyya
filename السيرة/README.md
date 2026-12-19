# قسم السيرة

سير الأنبياء والصحابة والصحابيات والتابعين والتابعيات والصالحين، مرتبة بالطبقات ومربوطة بمجالات الحياة الثمانية في تطبيق «حياتي».

- افتح `index.html` للفهرس، والبحث فوري بالاسم.
- رابط سيرة شخص مباشرة: `index.html#abubakr` (المعرف من `sira.json`).
- كل سيرة بقالب ثابت: نشأته، إسلامه (للأنبياء: نبوته ودعوته)، مواقفه، وفاته وأثره، ثم المصادر.
- النص ثابت ومراجع، لا توليد لحظي. الآيات تُذكر بمواضعها (سورة وآية) ولا يُنقل نصها من الذاكرة.

## التعديل والإضافة
1. عدّل أو أضف في `tools/sira.py` (القائمة `S`).
2. ولّد `sira.json` و`index.html` من القالب `tools/sira_tpl.html`:
```
python3 -I - <<'P'
import json
exec(open('السيرة/tools/sira.py').read())
json.dump(S,open('السيرة/sira.json','w'),ensure_ascii=False)
t=open('السيرة/tools/sira_tpl.html').read()
open('السيرة/index.html','w').write(t.replace('__SIRA__',json.dumps(S,ensure_ascii=False).replace('<','\\u003c')))
P
```
