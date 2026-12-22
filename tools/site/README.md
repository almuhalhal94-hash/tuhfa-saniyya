# موقع «المكتبة العلمية»

موقع ثابت يُبنى آليًّا من المستودع نفسه: يقرأ سجل الكتب `BOOKS` في `tools/deck/gen-index.js` وملفات الدروس في `tools/deck/<key>/NN.js`، ويخرج إلى `_site/`:

- `data/catalog.json` — الكتب ودروسها وملفاتها (العروض والمذكرات وأحجامها).
- `data/lessons/<key>.json` — محتوى كل درس لعرضه على الويب (المتن، الشرح، الأدلة بنص المصحف من quran-json، المسائل، التشجير، التقويم).
- `data/corpus.json` — قطع نصية للبحث وللمساعد.
- `index.html` + `app.js` + `app.css` + `search-core.js` — الواجهة (صفحة واحدة، تنقّل بالروابط `#book-…` و`#lesson-…-N`).

## البناء محليًّا
```bash
cd tools/deck && npm install && cd ../..
node tools/site/build.js            # يخرج إلى _site/
cd _site && python3 -m http.server   # ثم افتح http://localhost:8000
```
خيارات: `--out مجلد`، `--file-base رابط`، `--package-base رابط`، `--ask رابط-المساعد`، `--calc-url رابط`.

## إضافة كتاب جديد
لا شيء خاص بالموقع: إذا كان للكتاب مجلده، ودروسه في `tools/deck/<key>/`، وسطره في `BOOKS` في `gen-index.js` (كما في كل الكتب السابقة)، ظهر في الموقع تلقائيًّا عند الدمج في `main`، وبُنيت حزمته المضغوطة ورُفعت.

## قسم التشجير (قاعدة ثابتة لكل كتاب)
التشجير يبقى داخل الدروس، ويُخرَج معها مستقلًّا للطباعة. بعد اكتمال دروس الكتاب:
```bash
node tools/deck/tree-pdf.js <key>          # ملف PDF لكل درس + «التشجير مجمّعًا» في <مجلد الكتاب>/تشجير/
node tools/deck/tree-pdf.js <key> 54 55    # دروس بعينها، مع إعادة بناء المجمّع
node tools/deck/gen-index.js <key>         # يضيف روابط التشجير إلى فهرس الكتاب
```
متى وُجد مجلد «تشجير» ظهر الكتاب في قسم التشجير في الموقع (`#maps`) تلقائيًّا. الأداة تفشل بـ✗ إن لم يتسع نص في مكانه أو اختلف عدد الصفحات؛ و`--check` للفحص بلا كتابة. إن اختلف متصفح playwright فمرّر `CHROMIUM_PATH`. التصميم واحد للمعاينة والطباعة: `src/tree-sheet.{js,css}`.

## النشر الآلي
`.github/workflows/library.yml` عند كل دمج في `main`:
1. يبني الموقع.
2. `tools/site/packages.py` يضغط كل كتاب تغيّرت ملفاته (بلا مجلد «المصدر») ويرفعه إلى إصدار GitHub باسم `packages` (`<key>.zip`).
3. يعيد البناء بأحجام الحزم وينشر على GitHub Pages.

متطلبات: المستودع **عام** (GitHub Pages والتنزيل المباشر للملفات مجانًا للمستودعات العامة)، وفي Settings ← Pages اختر Source: **GitHub Actions**.
روابط الملفات تشير إلى `github.com/<repo>/raw/main/…` (`site.config.json`)، فلا تُنسخ الملفات الثقيلة إلى الموقع (حدّ Pages ١ غيغابايت).

## المساعد «اسأل المكتبة»
بلا مفتاح: يعرض أقرب النصوص من الكتب بمراجعها (يعمل الآن).
بمفتاح: خادم صغير في `worker/` على Cloudflare Workers (مجاني حتى ١٠٠ ألف طلب يوميًّا) يبحث في النصوص ثم يطلب من Claude Haiku 5.5 جوابًا **مقيّدًا بها** مع أرقام المراجع، ويرفض الاجتهاد خارجها.

التفعيل (مرة واحدة):
```bash
cd tools/site/worker && npm install
npx wrangler login
npx wrangler secret put ANTHROPIC_API_KEY     # مفتاح من console.anthropic.com
npx wrangler deploy                            # يعطيك رابطًا مثل https://maktaba-ask.<name>.workers.dev
```
ثم في GitHub: Settings ← Secrets and variables ← Actions ← Variables أضف `ASK_ENDPOINT` = ذلك الرابط، وأعد تشغيل workflow.
عدّل `SITE_URL` و`ALLOWED_ORIGINS` في `wrangler.toml` إن تغيّر رابط الموقع.

التكلفة التقريبية: نحو ٠٫٠٠١–٠٫٠٠٢ دولار للسؤال (١٠ نصوص ≈ ٥–٦ آلاف رمز داخل + تفكير متوسط وجواب، بسعر Haiku 5.5: ٠٫١٠/٠٫٥٠ دولار لكل مليون رمز)، أي قرابة ٢٥٠٠–٥٠٠٠ سؤال لكل ٥ دولارات. ضع حدًّا شهريًّا للإنفاق في console.anthropic.com. والخادم يحدّ كل زائر بعشرة أسئلة في الدقيقة.

## قائمة الإطلاق (عند جعل المستودع عامًّا)
الـworkflow لا يعمل ما دام المستودع خاصًّا، فلا تظهر أخطاء حمراء قبل الإطلاق.
1. راجع ملفات المصادر المنقولة قبل جعله عامًّا: مجلدات `*/المصدر/` (الأكبر: مختصر شروط الصلاة ٢١ م.ب، والورقات ١٣ م.ب)، و`شرح قطر الندى وبل الصدى ابن هشام الأنصاري.pdf` في الجذر. انتبه: حذفها من main لا يحذفها من تاريخ git؛ فإن لزم إخفاؤها تمامًا فتُزال من التاريخ قبل الإطلاق.
2. Settings ← General ← Change visibility ← Public.
3. Settings ← Pages ← Source: GitHub Actions.
4. Actions ← «المكتبة العلمية — الموقع والحزم» ← Run workflow (مع «أعد بناء كل الحزم»).
5. الموقع على https://almuhalhal94-hash.github.io/tuhfa-saniyya/ — ثم فعّل المساعد بالخطوات أعلاه.
