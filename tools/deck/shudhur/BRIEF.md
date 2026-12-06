# موجز دروس «شذور الذهب» (ابن هشام)

## المصدر
- المتن: `شذور-الذهب/المصدر/OpenITI-Shamela96770-متن.txt` (طبعة الحلبي، بلا تشكيل؛ ينقصه آخر باب العدد، فخذه من الشرح).
- شرح المؤلف (تحقيق الدقر): `OpenITI-JK001231-شرح.txt`، ونسخته المنظّفة `tools/deck/shudhur/sharh-clean.txt` (كل مقطع يبدأ بـ«ثم قلت» = لفظ المتن، ثم «وأقول» = الشرح).
- ضبط التشكيل يُقابَل بطبعة محيي الدين عبد الحميد (archive.org/details/shozourzahabm7dn) حين تصل من المعلم عبر Drive.

## الصيغة
- كصيغة قطر الندى (qatr/BRIEF.md) لكن **بلا mapFirst**: نص المتن ← الشرح ← الشواهد المعربة ← التشجير (`maps` مع `tree, bigMap`) ← التقويم ← نموذج الإجابة.
- لا آية نصًّا في summary/map/quiz (audit.js يكشفها)؛ أشر إليها بالسورة والرقم.
- الخطة في `shudhur/plan.js` (أسطر sharh-clean لكل درس).

## الأوامر (من tools/deck)
- `bash chk.sh shudhur NN` ، `node build.js shudhur/NN.js` ، `node memo.js NN --book shudhur` ، `python3 memo_pptx.py شذور-الذهب` ، `node gen-index.js shudhur`.
