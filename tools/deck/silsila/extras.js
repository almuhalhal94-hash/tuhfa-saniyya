// يولّد لأي كتاب من سلسلة العقيدة: متن الكتاب PDF، والصورة التعريفية PNG، وبطاقة «المصادر والطبعات».
// الاستخدام (من tools/deck، بعد بناء العروض والمذكرات والتشجير): node silsila/extras.js <مفتاح الكتاب>
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const key = process.argv[2], D = path.join(__dirname, '..', key);
const M = require(path.join(D, 'meta.js')), { LESSONS } = require(path.join(D, 'matn.js'));
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

const ROOT = path.join(__dirname, '..', '..', '..', M.dir);
const F = (f) => fs.readFileSync(path.join(__dirname, '..', 'fonts', f)).toString('base64');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const fmt = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/﴿([^﴾]*)﴾/g, '<span class="q">﴿$1﴾</span>').replace(/\n/g, '<br>');
const FONTS = `
@font-face{font-family:Tajawal;src:url(data:font/ttf;base64,${F('Tajawal-Regular.ttf')})}
@font-face{font-family:Tajawal;font-weight:700;src:url(data:font/ttf;base64,${F('Tajawal-Bold.ttf')})}
@font-face{font-family:Tajawal;font-weight:800;src:url(data:font/ttf;base64,${F('Tajawal-ExtraBold.ttf')})}
@font-face{font-family:Amiri;src:url(data:font/ttf;base64,${F('Amiri-Regular.ttf')})}
@font-face{font-family:Amiri;font-weight:700;src:url(data:font/ttf;base64,${F('Amiri-Bold.ttf')})}
@font-face{font-family:Ruqaa;src:url(data:font/ttf;base64,${F('ArefRuqaa-Bold.ttf')})}
@font-face{font-family:Hafs;src:url(data:font/woff2;base64,${F('UthmanicHafs1Ver18.woff2')})}`;

// ---------- المتن ----------
const matnHtml = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>${FONTS}
@page{size:A4;margin:16mm 16mm 18mm}
body{direction:rtl;font-family:Tajawal;color:#1f2a24;margin:0}
h1{font-family:Ruqaa;font-weight:400;color:#053524;text-align:center;font-size:38px;margin:0}
.sub{text-align:center;color:#8a6a1f;font-size:13px;margin:2px 0 4px;line-height:1.7}
.note{text-align:center;color:#5f6f66;font-size:11px;margin-bottom:12px}
.les{margin:0 0 8px}
.les h3{font-family:Tajawal;font-weight:700;font-size:14px;color:#fff;background:#0a6e4b;border-radius:6px;padding:3px 12px;margin:12px 0 4px;break-after:avoid}
.hd{font-family:Amiri;font-weight:700;color:#b8862b;font-size:18px;text-align:center;margin:8px 0 2px;break-after:avoid}
.qa{break-inside:avoid;margin:2px 0 6px;font-family:Amiri;font-size:17px;line-height:2}
.qa .s{color:#0a5a3e;font-weight:700}
.q{font-family:Hafs;font-size:18px;color:#7a1f1f}
.foot{text-align:center;color:#b8862b;font-family:Amiri;font-size:17px;margin-top:16px}
</style></head><body>
<h1>${esc(M.name)}</h1>
<div class="sub">${esc(M.author)}<br>${esc(M.matnSource)}</div>
<div class="note">الآيات بالرسم العثماني من نص موسوعة القرآن الكريم، والنص مشكول ومقسّم على الدروس.</div>
${LESSONS.map((L) => `<div class="les"><h3>الدرس ${AR(L.n)}: ${esc(L.title)}</h3>
${L.matn.map((p) => `<div class="qa">${fmt(p)}</div>`).join('')}${(L.hw || []).map((h) => `<div class="note" style="text-align:right;margin:0">${esc(h)}</div>`).join('')}</div>`).join('')}
<div class="foot">نسأل اللهَ أن يجعله خالصًا لوجهه الكريم</div>
</body></html>`;

// ---------- إحصاءات الصورة التعريفية ----------
const lessonFiles = fs.readdirSync(D).filter((f) => /^\d+\.js$/.test(f)).sort();
const lessons = lessonFiles.map((f) => require(path.join(D, f)));
const nDalil = lessons.reduce((a, L) => a + (L.examples || []).length, 0);
const decks = fs.readdirSync(path.join(ROOT, 'عروض')).filter((f) => f.endsWith('.pptx'));
let nSlides = 0;
for (const d of decks) nSlides += Number(execFileSync('sh', ['-c', `unzip -l "${path.join(ROOT, 'عروض', d)}" | grep -c 'ppt/slides/slide[0-9]*.xml'`]).toString().trim());
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [e.name]));
const nMemo = walk(path.join(ROOT, 'مذكرات')).length;

const rows = lessons.map((L) => `<tr><td class="n">${AR(L.no)}</td><td>${esc(L.title)}</td><td class="r">${AR(L.quiz.length)}</td></tr>`).join('');
const files = [
  ['عروض PowerPoint تفاعلية', M.deckNote || 'نص المتن، والشرح، والأدلة من الكتاب والسنة، والتشجير، والتقويم بنمط اختبار المستويات، ونموذج الإجابة.'],
  ['مذكرات الطالب PDF', 'محلولة وغير محلولة لكل درس، جاهزة للطباعة.'],
  ['مذكرات Word', 'قابلة للتعديل، محلولة وغير محلولة.'],
  ['مذكرات PowerPoint', 'للعرض على السبورة الذكية.'],
  ['المذكرة المجمّعة', 'كتاب واحد للدروس كلها، محلول وغير محلول.'],
  ['التشجير للطباعة PDF', 'تشجير كل درس في ورقة مستقلة، وملف مجمّع.'],
  [`متن ${M.short} PDF`, 'النص المعتمد مشكولًا مقسّمًا على الدروس.'],
];
const intro = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>${FONTS}
*{box-sizing:border-box}body{margin:0;width:1400px;direction:rtl;font-family:Tajawal;background:#fbf6ea;color:#1f2a24}
.hero{background:linear-gradient(135deg,#0a6e4b,#053524);padding:56px 70px 120px;position:relative;overflow:hidden}
.hero:before{content:'';position:absolute;left:-160px;top:-160px;width:620px;height:620px;border:3px solid rgba(233,180,76,.35);transform:rotate(45deg)}
.badge{display:inline-block;background:#e9b44c;color:#053524;font-weight:800;font-size:22px;padding:8px 26px;border-radius:30px}
h1{font-family:Ruqaa;font-weight:400;color:#fff2c8;font-size:104px;margin:18px 0 0;line-height:1.6}
.t2{color:#e9b44c;font-weight:800;font-size:32px;margin-top:4px}.t3{color:#e7efe9;font-size:21px;margin-top:8px}
.quote{margin-top:26px;display:inline-block;background:rgba(255,255,255,.08);border-right:6px solid #e9b44c;border-radius:10px;padding:10px 26px;font-family:Amiri;font-weight:700;color:#fff2c8;font-size:31px}
.stats{display:flex;gap:22px;margin:-80px 70px 0;position:relative}
.st{flex:1;background:#fff;border-radius:18px;border-top:8px solid #e9b44c;box-shadow:0 8px 24px rgba(0,0,0,.12);text-align:center;padding:16px 8px}
.st b{display:block;font-size:62px;color:#0a6e4b;font-weight:800;line-height:1.2}.st span{font-size:21px;font-weight:700;color:#5f6f66}
.grid{display:flex;gap:34px;margin:44px 70px 0}
h2{font-family:Ruqaa;font-weight:400;font-size:44px;color:#053524;margin:0 0 14px}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 4px 14px rgba(0,0,0,.06)}
th{background:#0a6e4b;color:#fff;font-size:19px;padding:10px 14px;text-align:right}
td{padding:7.5px 14px;font-size:20px;border-bottom:1px solid #f0e6cc}tr:nth-child(even) td{background:#fffaf0}
.n{color:#b8862b;font-weight:800;width:44px;text-align:center}.r{color:#5f6f66;text-align:center;width:100px}
.f{display:flex;gap:16px;align-items:flex-start;background:#fff;border-radius:14px;padding:16px 18px;margin-bottom:14px;box-shadow:0 4px 14px rgba(0,0,0,.06)}
.f i{font-style:normal;background:#053524;color:#e9b44c;font-weight:800;font-size:24px;min-width:46px;height:46px;border-radius:10px;display:flex;align-items:center;justify-content:center}
.f b{font-size:24px;color:#053524}.f p{margin:4px 0 0;font-size:17px;color:#5f6f66;line-height:1.6}
.src{margin:34px 70px 0;background:#fff8e6;border:2px solid #e9b44c;border-radius:16px;padding:16px 26px;font-size:19px;line-height:1.9}
.src b{color:#b8862b}
.end{margin-top:34px;background:#053524;color:#e9b44c;text-align:center;font-weight:800;font-size:30px;padding:22px}
</style></head><body>
<div class="hero"><span class="badge">${esc(M.badge || 'العقيدة')} · حقيبة تعليمية كاملة</span>
<h1${M.name.length > 22 ? ' style="font-size:78px"' : ''}>${esc(M.name)}</h1>
<div class="t2">عروض تفاعلية ومذكرات للطالب، درسًا درسًا</div>
<div class="t3">${esc(M.author)}</div>
<div class="quote">${esc(M.quote)}</div></div>
<div class="stats">
<div class="st"><b>${AR(LESSONS.length)}</b><span>${LESSONS.length > 10 ? 'درسًا' : 'دروس'} + تقويم شامل</span></div>
<div class="st"><b>${AR(nSlides)}</b><span>شريحة تفاعلية</span></div>
<div class="st"><b>${AR(nDalil)}</b><span>${esc(M.dalilLabel || 'دليلًا من الكتاب والسنة')}</span></div>
<div class="st"><b>${AR(nMemo)}</b><span>ملف مذكرة</span></div></div>
<div class="grid"><div style="flex:1.15"><h2>الدروس</h2><table><tr><th>#</th><th>الدرس</th><th style="text-align:center">الأسئلة</th></tr>${rows}</table></div>
<div style="flex:1"><h2>الملفات</h2>${files.map(([a, b], i) => `<div class="f"><i>${AR(i + 1)}</i><div><b>${a}</b><p>${b}</p></div></div>`).join('')}</div></div>
<div class="src">${M.sources.map((x) => `<b>${esc(x.k)}:</b> ${esc(x.t)}`).join('<br>')}<br><b>الأدلة:</b> ${esc(M.dalilNote || 'الآيات بالرسم العثماني بسورها وأرقامها، والأحاديث بمصادرها وأرقامها.')}</div>
<div class="end">نسأل اللهَ أن يجعله خالصًا لوجهه الكريم، وأن ينفع به</div>
</body></html>`;

// ---------- بطاقة المصادر والطبعات ----------
fs.writeFileSync(path.join(ROOT, 'المصادر والطبعات.md'), `# ${M.name}: المصادر والطبعات\n\n${M.author}\n\n| المادة | الكتاب | المؤلف | المحقق أو المعتني | الناشر | الطبعة والسنة | مصدر النص الرقمي | حال التحقق |\n|---|---|---|---|---|---|---|---|\n${M.editions.map((e) => `| ${[e.role, e.book, e.author, e.editor, e.publisher, e.edition, e.source, e.status].join(' | ')} |`).join('\n')}\n\n${(M.editionNotes || []).map((x) => '- ' + x).join('\n')}\n`);

(async () => {
  const br = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const pg = await br.newPage();
  await pg.setContent(matnHtml, { waitUntil: 'load' });
  await pg.evaluate(() => document.fonts.ready);
  await pg.pdf({ path: path.join(ROOT, `متن ${M.short}.pdf`), format: 'A4', printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: '<div style="width:100%;text-align:center;font-size:9px;color:#b8862b"><span class="pageNumber"></span></div>', margin: { top: '16mm', bottom: '18mm', left: '16mm', right: '16mm' } });
  const p2 = await br.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 2 });
  await p2.setContent(intro, { waitUntil: 'load' });
  await p2.evaluate(() => document.fonts.ready);
  await p2.screenshot({ path: path.join(ROOT, `الصورة التعريفية - ${M.short}.png`), fullPage: true });
  await br.close();
  console.log('slides', nSlides, 'dalil', nDalil, 'memo files', nMemo);
})();
