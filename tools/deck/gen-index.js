// يولّد فهرس الكتاب (index.html) من ملفات الدروس، ويربط كل درس بعرضه ومذكرته
// الاستخدام: node gen-index.js [rahbiyya]
const fs = require('fs');
const path = require('path');
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const BOOKS = {
  tuhfa: { dir: 'التحفة-السنية', lessons: 'lessons', name: 'التحفة السنية بشرح المقدمة الآجرومية', short: 'التحفة السنية', badge: 'النحو', css: 'assets/style.css',
    sub: 'عروض تفاعلية لكل درس: نص المتن، والملخص والشواهد المعربة، والخريطة الذهنية، والتقويم، ونموذج الإجابة — مبنية على شرح محمد محيي الدين عبد الحميد',
    note: 'ثبّت الخطوط من مجلد <b>خطوط</b> مرة واحدة على جهاز العرض. وللدرس الأول صفحة ويب أيضًا: <a href="lessons/01-al-kalam.html">الكلام وأقسامه</a>.',
    src: 'المصدر: التحفة السنية بشرح المقدمة الآجرومية — محمد محيي الدين عبد الحميد' },
  rahbiyya: { dir: 'الرحبية', lessons: 'rahbiyya', name: 'متن الرحبية في علم الفرائض', short: 'الرحبية', badge: 'الفرائض', css: '../التحفة-السنية/assets/style.css',
    sub: 'عروض تفاعلية لكل درس: التشجير، ونص المنظومة، والشرح والأدلة مع أقوال المذاهب الأربعة، وأمثلة محلولة وتطبيقات، والحل النموذجي',
    note: 'ثبّت الخطوط من مجلد <b>التحفة-السنية/خطوط</b> مرة واحدة على جهاز العرض.',
    src: 'المتن: بغية الباحث عن جمل الموارث — للإمام محمد بن علي الرحبي (ت ٥٧٧هـ)' },
  umda: { dir: 'عمدة-البيان', lessons: 'umda', name: 'عمدة البيان في تجويد القرآن', short: 'عمدة البيان', badge: 'التجويد', css: '../التحفة-السنية/assets/style.css',
    sub: 'عروض تفاعلية لكل درس: التشجير، ونص الكتاب، والشرح مع الشواهد القرآنية وجداول الأحكام، والتقويم على نمط أسئلة اختبار المستويات، ونموذج الإجابة',
    note: 'ثبّت الخطوط من مجلد <b>التحفة-السنية/خطوط</b> مرة واحدة على جهاز العرض. وعرض «دروس في التجويد» المكتمل في هذا المجلد باسم <a href="دروس في التجويد - مكتمل.pptx">دروس في التجويد - مكتمل</a>.',
    src: 'الكتاب: عمدة البيان — للشيخ محمد سعيد الأفغاني رحمه الله، الطبعة الحادية عشرة ١٤٣٩هـ' },
  qatr: { dir: 'قطر-الندى', lessons: 'qatr', name: 'قطر الندى وبل الصدى', short: 'قطر الندى', badge: 'النحو', css: '../التحفة-السنية/assets/style.css',
    sub: 'عروض تفاعلية لكل درس: التشجير، ونص المتن، والشرح والشواهد المعربة، والتقويم على نمط أسئلة اختبار المستويات، ونموذج الإجابة',
    note: 'ثبّت الخطوط من مجلد <b>التحفة-السنية/خطوط</b> مرة واحدة على جهاز العرض.',
    src: 'المتن والشرح: قطر الندى وبل الصدى وشرحه — للإمام جمال الدين ابن هشام الأنصاري (ت ٧٦١هـ)' },
  akhsar: { dir: 'أخصر-المختصرات', lessons: 'akhsar', name: 'أخصر المختصرات', short: 'أخصر المختصرات', badge: 'الفقه', css: '../التحفة-السنية/assets/style.css',
    sub: 'عروض تفاعلية لكل درس: التشجير، ونص المتن، والشرح والأدلة من القرآن والسنة، والتقويم على نمط أسئلة اختبار المستويات، ونموذج الإجابة',
    note: 'ثبّت الخطوط من مجلد <b>التحفة-السنية/خطوط</b> مرة واحدة على جهاز العرض.',
    src: 'المتن: أخصر المختصرات — للإمام ابن بلبان الحنبلي (ت ١٠٨٣هـ)، والشرح من «كشف المخدرات» للبعلي (ت ١١٩٢هـ)' },
  shurut: { dir: 'مختصر-شروط-الصلاة', lessons: 'shurut', name: 'مختصر شروط الصلاة وأركانها وواجباتها', short: 'شروط الصلاة', badge: 'الفقه', css: '../التحفة-السنية/assets/style.css',
    sub: 'عروض تفاعلية لكل درس: نص المتن، والشرح والأدلة من الكتاب والسنة، والتشجير، والتقويم على نمط أسئلة اختبار المستويات، ونموذج الإجابة',
    note: 'ثبّت الخطوط من مجلد <b>التحفة-السنية/خطوط</b> مرة واحدة على جهاز العرض.',
    src: 'المتن: مختصر شروط الصلاة وأركانها وواجباتها، من رسالة الإمام محمد بن عبد الوهاب (ت ١٢٠٦هـ)، والشرح من: شرح شروط الصلاة للشيخ عبد المحسن العباد' },
  adhkar: { dir: 'الأدعية-والأذكار', lessons: 'adhkar', name: 'المختصر المختار من الأدعية والأذكار', short: 'الأدعية والأذكار', badge: 'الأذكار', css: '../التحفة-السنية/assets/style.css',
    sub: 'عروض تفاعلية لكل درس: نص الكتاب بالسؤال والجواب، والمعاني والفضائل بأدلتها، والتشجير، والتقويم على نمط أسئلة اختبار المستويات، ونموذج الإجابة',
    note: 'ثبّت الخطوط من مجلد <b>التحفة-السنية/خطوط</b> مرة واحدة على جهاز العرض.',
    src: 'الكتاب: المختصر المختار من الأدعية والأذكار (مكتب إتقان، ط٢ ١٤٤٧هـ)، والمعاني والفضائل من حواشيه، والأحاديث بمصادرها وأرقامها' },
  waraqat: { dir: 'الورقات', lessons: 'waraqat', name: 'الورقات في أصول الفقه', short: 'الورقات', badge: 'أصول الفقه', css: '../التحفة-السنية/assets/style.css',
    sub: 'عروض تفاعلية لكل درس: نص المتن، والشرح والأمثلة من الكتاب والسنة، والتشجير، والتقويم على نمط أسئلة اختبار المستويات، ونموذج الإجابة',
    note: 'ثبّت الخطوط من مجلد <b>التحفة-السنية/خطوط</b> مرة واحدة على جهاز العرض.',
    src: 'المتن: الورقات لإمام الحرمين الجويني (ت ٤٧٨هـ)، والشرح من: شرح الورقات للشيخ عبد الله بن صالح الفوزان' },
  aqida: { dir: 'العقيدة-سؤال-وجواب', lessons: 'aqida', name: 'العقيدة سؤال وجواب', short: 'العقيدة سؤال وجواب', badge: 'العقيدة', css: '../التحفة-السنية/assets/style.css',
    sub: 'عروض تفاعلية لكل درس: نص الكتاب (السؤال والجواب)، والشرح والأدلة من الكتاب والسنة، والتشجير، والتقويم على نمط أسئلة اختبار المستويات، ونموذج الإجابة',
    note: 'ثبّت الخطوط من مجلد <b>التحفة-السنية/خطوط</b> مرة واحدة على جهاز العرض.',
    src: 'الكتاب: العقيدة سؤال وجواب — جمع وترتيب الشيخ حماد بن شملان الظفيري، وتقديم الشيخ صالح بن سعد السحيمي (ط٤، ١٤٤٧هـ)' },
  bayquniyya: { dir: 'البيقونية', lessons: 'bayquniyya', name: 'المنظومة البيقونية في مصطلح الحديث', short: 'البيقونية', badge: 'مصطلح الحديث', css: '../التحفة-السنية/assets/style.css',
    sub: 'عروض تفاعلية لكل درس: نص المنظومة، والشرح والأمثلة الحديثية بمصادرها، والتشجير، والتقويم على نمط أسئلة اختبار المستويات، ونموذج الإجابة',
    note: 'ثبّت الخطوط من مجلد <b>التحفة-السنية/خطوط</b> مرة واحدة على جهاز العرض.',
    src: 'المنظومة: للبيقوني (ت نحو ١٠٨٠هـ)، والشرح من: شرح الشيخ ابن عثيمين، والتقريرات السنية للمشاط، وشرح الشيخ عبد الكريم الخضير' },
  qutrub: { dir: 'مثلث-قطرب', lessons: 'qutrub', name: 'نظم مثلث قطرب', short: 'مثلث قطرب', badge: 'اللغة', css: '../التحفة-السنية/assets/style.css',
    sub: 'عروض تفاعلية لكل درس: نص المنظومة مشكولًا، ومعاني كل كلمة بحركاتها الثلاث، والشواهد من القرآن والسنة، والتشجير، والتقويم على نمط أسئلة اختبار المستويات، ونموذج الإجابة',
    note: 'ثبّت الخطوط من مجلد <b>التحفة-السنية/خطوط</b> مرة واحدة على جهاز العرض.',
    src: 'المنظومة: لسديد الدين البهنسي (ت ٦٨٥هـ) من نسخة المعلم المشكولة مقابلةً بشرح الناظم «المثلثات اللغوية» (تحقيق د. جميل عويضة)، والشرح منه ومن شرح ابن زريق المنظوم (ت ٩٧٧هـ)' },
  shadha: { dir: 'شذا-العرف', lessons: 'shadha', name: 'شذا العرف في فن الصرف', short: 'شذا العرف', badge: 'الصرف', css: '../التحفة-السنية/assets/style.css',
    sub: 'عروض تفاعلية لكل درس: نص الكتاب، والشرح والأمثلة والشواهد الموزونة، والتشجير، والتقويم على نمط أسئلة اختبار المستويات، ونموذج الإجابة',
    note: 'ثبّت الخطوط من مجلد <b>التحفة-السنية/خطوط</b> مرة واحدة على جهاز العرض.',
    src: 'الكتاب: شذا العرف في فن الصرف للشيخ أحمد الحملاوي (ت ١٣٥١هـ)، طبعة دار الكيان بتعليق أبي الأشبال أحمد بن سالم المصري' },
  mawarith: { dir: 'مباحث-في-علم-المواريث', lessons: 'mawarith', name: 'مباحث في علم المواريث', short: 'علم المواريث', badge: 'الفرائض', css: '../التحفة-السنية/assets/style.css',
    sub: 'عروض تفاعلية لكل درس: نص الكتاب، والشرح والأدلة، ومسائل محلولة بجداولها (التأصيل والعول والتصحيح)، والتشجير، والتقويم على نمط أسئلة اختبار المستويات، ونموذج الإجابة',
    note: 'ثبّت الخطوط من مجلد <b>التحفة-السنية/خطوط</b> مرة واحدة على جهاز العرض.',
    src: 'الكتاب: مباحث في علم المواريث — للدكتور مصطفى مسلم (ط٥، ١٤٢٥هـ)، والأحاديث بمصادرها وأرقامها' },
  imriti: { dir: 'نظم-الورقات', lessons: 'imriti', name: 'نظم الورقات في أصول الفقه', short: 'نظم الورقات', badge: 'أصول الفقه', css: '../التحفة-السنية/assets/style.css',
    sub: 'عروض تفاعلية لكل درس: نص المنظومة، والشرح والأدلة من القرآن والسنة، والتشجير، والتقويم على نمط أسئلة اختبار المستويات، ونموذج الإجابة',
    note: 'ثبّت الخطوط من مجلد <b>التحفة-السنية/خطوط</b> مرة واحدة على جهاز العرض.',
    src: 'المنظومة: «تسهيل الطرقات» للعمريطي (ت بعد ٩٨٩هـ) بنص طبعة «شرح نظم الورقات» للشيخ ابن عثيمين وفروق النسخ في الهامش، والشرح منه' },
};
const BK = BOOKS[process.argv[2] || 'tuhfa'];
const root = path.join(__dirname, '..', '..', BK.dir);
const files = fs.readdirSync(path.join(__dirname, BK.lessons)).filter((f) => /^\d+\.js$/.test(f)).sort();
const lessons = files.map((f) => require(path.join(__dirname, BK.lessons, f)));
const fname = (L) => `${String(L.no).padStart(2, '0')} - ${L.title.replace(/\s*:\s*/g, ' - ')}`;
const deck = (L) => `عروض/${fname(L)}.pptx`;
const memoLink = (L) => (fs.existsSync(path.join(root, 'مذكرات/PDF/غير محلولة', fname(L) + '.pdf')) ? ` <a class="memo" title="مذكرة الطالب PDF" href="${encodeURI(`مذكرات/PDF/غير محلولة/${fname(L)}.pdf`)}">📄 المذكرة</a>` : '');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const groups = [];
for (const L of lessons.filter((l) => !l.comprehensive)) {
  let g = groups.find((x) => x.part === L.part);
  if (!g) groups.push((g = { part: L.part, items: [] }));
  g.items.push(L);
}
const comp = lessons.find((l) => l.comprehensive);
const li = (L) => `      <li><a href="${encodeURI(deck(L))}"><span class="num">${AR(L.no)}</span>${esc(L.title)}<small>عرض PowerPoint</small></a>${memoLink(L)}</li>`;
const books = ['غير محلولة', 'محلولة'].map((k) => `مذكرات/مذكرات الطالب - ${BK.short} (${k})`).filter((b) => fs.existsSync(path.join(root, b + '.pdf')));
const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${BK.short} — الفهرس</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Tajawal:wght@400;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${BK.css}">
<style>.toc li{position:relative}.toc li>a:first-child{padding-bottom:30px;height:100%;box-sizing:border-box}.toc a.memo{position:absolute;left:12px;bottom:8px;padding:2px 10px!important;border-radius:99px!important;font-size:.78em;background:#eef7f2;border:1px solid #bfe0cf!important;box-shadow:none!important;min-height:0!important;height:auto!important;display:inline-block!important;line-height:1.5}</style>
</head>
<body>
<header class="top">
  <div class="wrap">
    <div class="crumbs"><span>قسم التربية الإسلامية</span> <span class="badge">${BK.badge}</span></div>
    <h1>${BK.name}</h1>
    <p class="sub">${BK.sub}</p>
  </div>
</header>
<main class="wrap">
  <section class="block">
    <p style="margin:0">${BK.note}</p>
${books.length ? `    <p style="margin:.6em 0 0">📘 مذكرات الطالب مجمّعة للطباعة: ${books.map((b) => `<a href="${encodeURI(b + '.pdf')}">${esc(b.split('(')[1].replace(')', ''))}</a>`).join(' · ')}</p>` : ''}
  </section>
${groups.map((g) => `  <section class="block toc-group">
    <h2 class="sec">${esc(g.part)}</h2>
    <ul class="toc">
${g.items.map(li).join('\n')}
    </ul>
  </section>`).join('\n')}
${comp ? `  <section class="block toc-group">
    <h2 class="sec">الختام</h2>
    <ul class="toc">
      <li class="final"><a href="${encodeURI(deck(comp))}"><span class="num">✦</span>${esc(comp.title)} لكل الدروس<small>مع نموذج الإجابة</small></a></li>
    </ul>
  </section>` : ''}
</main>
<footer class="foot">${BK.src}<br>نسأل اللهَ أن يجعله خالصًا لوجهه الكريم</footer>
</body>
</html>
`;
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('index.html:', lessons.length, 'entries');
