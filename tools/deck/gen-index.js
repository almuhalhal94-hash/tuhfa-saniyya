// يولّد فهرس التحفة-السنية/index.html من ملفات الدروس، ويربط كل درس بعرضه
const fs = require('fs');
const path = require('path');
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const root = path.join(__dirname, '..', '..', 'التحفة-السنية');
const files = fs.readdirSync(path.join(__dirname, 'lessons')).filter((f) => /^\d+\.js$/.test(f)).sort();
const lessons = files.map((f) => require(path.join(__dirname, 'lessons', f)));
const deck = (L) => `عروض/${String(L.no).padStart(2, '0')} - ${L.title}.pptx`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const groups = [];
for (const L of lessons.filter((l) => !l.comprehensive)) {
  let g = groups.find((x) => x.part === L.part);
  if (!g) groups.push((g = { part: L.part, items: [] }));
  g.items.push(L);
}
const comp = lessons.find((l) => l.comprehensive);
const li = (L) => `      <li><a href="${encodeURI(deck(L))}"><span class="num">${AR(L.no)}</span>${esc(L.title)}<small>عرض PowerPoint</small></a></li>`;
const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>التحفة السنية — الفهرس</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Tajawal:wght@400;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css">
</head>
<body>
<header class="top">
  <div class="wrap">
    <div class="crumbs"><span>قسم التربية الإسلامية</span> <span class="badge">النحو</span></div>
    <h1>التحفة السنية بشرح المقدمة الآجرومية</h1>
    <p class="sub">عروض تفاعلية لكل درس: نص المتن، والملخص والشواهد المعربة، والخريطة الذهنية، والتقويم، ونموذج الإجابة — مبنية على شرح محمد محيي الدين عبد الحميد · إعداد: أ. طلال سعود المهلهل</p>
  </div>
</header>
<main class="wrap">
  <section class="block">
    <p style="margin:0">ثبّت الخطوط من مجلد <b>خطوط</b> مرة واحدة على جهاز العرض. وللدرس الأول صفحة ويب أيضًا: <a href="lessons/01-al-kalam.html">الكلام وأقسامه</a>.</p>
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
<footer class="foot">المصدر: التحفة السنية بشرح المقدمة الآجرومية — محمد محيي الدين عبد الحميد · إعداد: أ. طلال سعود المهلهل</footer>
</body>
</html>
`;
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('index.html:', lessons.length, 'entries');
