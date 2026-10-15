# إكمال عرض «دروس في التجويد» من كتاب عمدة البيان

يضيف الأبواب الناقصة وأسئلة كل باب إلى عرض الشيخ **دون تعديل شرائحه** (تُنسخ شرائح الغلاف والأهداف من عرضه نفسه، والأشكال بألوان قالبه وحركة «انقسام» التي استعملها).

```
python3 -c "import json,sys; sys.path.insert(0,'.'); from content import AYAT; json.dump(AYAT,open('/tmp/ayat_specs.json','w'),ensure_ascii=False)"
node ayat.js /tmp/ayat_specs.json /tmp/ayat-img /tmp/ayat.json   # صور الآيات من quran-json
python3 build.py الأصل.pptx /tmp/ayat.json الناتج.pptx
```

- `content.py`: المحتوى من الكتاب (ط١١، ١٤٣٩هـ) والأسئلة على نمط اختبار المستويات.
- أنواع الشرائح: `cols` (تشجير بأعمدة)، `cards` (بطاقات)، `table`، `ayat` (صور آيات)، `chain` (السند).
- الأسئلة: `mcq` (✓/✗ عند الضغط على الخيار)، `tf` (الضغط على القوس)، `ext` و`fill` (زر «الإجابة»).
