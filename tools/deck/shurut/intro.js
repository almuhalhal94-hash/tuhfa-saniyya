// يولّد «الصورة التعريفية - مختصر شروط الصلاة.png» بإحصاءات محسوبة من بيانات الدروس والملفات.
// الاستخدام (من tools/deck بعد بناء العروض والمذكرات): node shurut/intro.js
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { LESSONS } = require('./matn');
const DIR = path.join(__dirname, '..', '..', '..', 'مختصر-شروط-الصلاة');
const F = (f) => fs.readFileSync(path.join(__dirname, '..', 'fonts', f)).toString('base64');
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const L = LESSONS.map((l) => require(`./${String(l.n).padStart(2, '0')}.js`));
const paras = LESSONS.reduce((a, l) => a + l.matn.length, 0);
const evid = L.reduce((a, l) => a + l.examples.length, 0);
const trees = L.length + 1;
const memos = walk(path.join(DIR, 'مذكرات')).length;
let k = 0;
const rows = LESSONS.map((l) => { const a = k + 1; k += l.matn.length; return [AR(l.n), L[l.n - 1].title, `${AR(a)}–${AR(k)}`]; });
rows.push([AR(LESSONS.length + 1), 'التقويم الشامل، مع التشجير الجامع للكتاب', 'الكل']);
// عدد الشرائح من ملفات العروض (عدد slideN.xml)
const { execSync } = require('child_process');
const slides = walk(path.join(DIR, 'عروض')).filter((f) => f.endsWith('.pptx')).reduce((a, f) => a + Number(execSync(`unzip -Z1 "${f}" | grep -c '^ppt/slides/slide[0-9]*\\.xml$'`).toString()), 0);
const stats = [[AR(LESSONS.length), 'دروس + تقويم شامل'], [AR(paras), 'فقرة مشكولة'], [AR(slides), 'شريحة تفاعلية'], [AR(trees), 'تشجيرات'], [AR(evid), 'دليلًا من الكتاب والسنة'], [AR(memos), 'ملف مذكرة']];
const files = [
  ['عروض PowerPoint تفاعلية', 'نص المتن بهوامش الفروق عن الأصل، الشرح والأدلة، التشجير، تقويم بنمط اختبار المستويات، ونموذج الإجابة.'],
  ['التقويم الشامل', 'التشجير الجامع للكتاب وتشجيرات الدروس السبعة للمراجعة، ثم أسئلة من جميع الدروس.'],
  ['مذكرات الطالب PDF', 'محلولة وغير محلولة لكل درس، جاهزة للطباعة.'],
  ['مذكرات <bdi>Word</bdi> و <bdi>PowerPoint</bdi>', 'قابلة للتعديل وللعرض على السبورة الذكية، محلولة وغير محلولة.'],
  ['المذكرة المجمعة', 'كتاب واحد للمتن كاملًا، محلول وغير محلول.'],
  ['متن مختصر شروط الصلاة PDF', 'النص المعتمد مشكولًا مقسّمًا على الدروس، بهوامشه.'],
];
const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
@font-face{font-family:Tajawal;src:url(data:font/ttf;base64,${F('Tajawal-Regular.ttf')})}
@font-face{font-family:Tajawal;font-weight:700;src:url(data:font/ttf;base64,${F('Tajawal-Bold.ttf')})}
@font-face{font-family:Tajawal;font-weight:800;src:url(data:font/ttf;base64,${F('Tajawal-ExtraBold.ttf')})}
@font-face{font-family:Ruqaa;font-weight:700;src:url(data:font/ttf;base64,${F('ArefRuqaa-Bold.ttf')})}
@font-face{font-family:Amiri;font-weight:700;src:url(data:font/ttf;base64,${F('Amiri-Bold.ttf')})}
*{box-sizing:border-box;margin:0}
body{width:1400px;font-family:Tajawal;background:#f8f4ea;color:#1f2a24}
.hero{position:relative;overflow:hidden;background:linear-gradient(135deg,#0b7a52 0%,#07462f 55%,#053524 100%);padding:50px 70px 150px;color:#fff}
.hero:before{content:'';position:absolute;left:-260px;top:-140px;width:600px;height:600px;border:1.5px solid rgba(233,180,76,.55);transform:rotate(45deg)}
.badge{display:inline-block;background:#e9b44c;color:#053524;font-weight:800;font-size:22px;border-radius:30px;padding:8px 26px}
h1{font-family:Ruqaa;font-weight:700;font-size:88px;color:#f7e7bf;line-height:1.3;margin:22px 0 26px}
.tag{color:#e9b44c;font-weight:800;font-size:29px;margin-top:6px}
.by{color:#d9e8df;font-size:20px;margin-top:8px}
.quote{display:inline-block;margin-top:26px;background:rgba(255,255,255,.08);border-right:5px solid #e9b44c;border-radius:10px;padding:14px 30px;font-family:Amiri;font-weight:700;font-size:34px;color:#f7e7bf}
.stats{display:grid;grid-template-columns:repeat(6,1fr);gap:18px;margin:-100px 70px 0;position:relative}
.st{background:#fff;border-top:7px solid #c99a3c;border-radius:16px;padding:20px 8px 18px;text-align:center;box-shadow:0 8px 22px rgba(0,0,0,.08)}
.st b{display:block;font-weight:800;font-size:52px;color:#0a6e4b;line-height:1.1}
.st span{font-weight:700;font-size:17.5px;white-space:nowrap;color:#2f3b34}
.cols{display:grid;grid-template-columns:1.25fr 1fr;gap:34px;margin:46px 70px 0}
h2{font-family:Ruqaa;font-weight:700;font-size:44px;color:#053524;margin-bottom:16px}
table{width:100%;border-collapse:collapse;border-radius:14px;overflow:hidden;box-shadow:0 6px 18px rgba(0,0,0,.06)}
th{background:#0a6e4b;color:#fff;font-weight:700;font-size:18px;padding:11px 16px;text-align:right}
td{padding:10px 16px;font-size:18.5px;background:#fff;border-bottom:1px solid #eee3c8}
tr:nth-child(even) td{background:#f9f1de}
td.n{color:#c99a3c;font-weight:800;width:44px}td.r{color:#555;width:90px;text-align:center}
.f{display:flex;gap:18px;background:#fff;border-radius:14px;padding:16px 20px;margin-bottom:12px;box-shadow:0 6px 18px rgba(0,0,0,.05)}
.f i{flex:none;width:46px;height:46px;border-radius:10px;background:#053524;color:#e9b44c;font-style:normal;font-weight:800;font-size:22px;display:flex;align-items:center;justify-content:center}
.f b{display:block;font-weight:800;font-size:21px;color:#053524}.f p{font-size:16.5px;color:#555;line-height:1.5;margin-top:3px}
.src{margin:34px 70px 40px;background:#fff8e6;border:2px solid #e9b44c;border-radius:16px;padding:18px 26px;font-size:18px;line-height:1.8}
.src b{color:#b8862b}
.foot{background:#053524;color:#e9b44c;text-align:center;font-weight:800;font-size:30px;padding:26px}
</style></head><body>
<div class="hero"><div class="badge">الفقه · حقيبة تعليمية كاملة</div>
<h1>مختصر شروط الصلاة<br>وأركانها وواجباتها</h1>
<div class="tag">عروض تفاعلية ومذكرات للطالب، درسًا درسًا</div>
<div class="by">مختصر من رسالة الإمام المجدد محمد بن عبد الوهاب (ت ١٢٠٦هـ)</div>
<div class="quote">«مَنْ يُرِدِ اللَّهُ بِهِ خَيْرًا يُفَقِّهْهُ فِي الدِّينِ»</div></div>
<div class="stats">${stats.map(([n, t]) => `<div class="st"><b>${n}</b><span>${t}</span></div>`).join('')}</div>
<div class="cols"><div><h2>الدروس</h2><table><tr><th>#</th><th>الدرس</th><th style="text-align:center">الفقرات</th></tr>
${rows.map(([n, t, r]) => `<tr><td class="n">${n}</td><td>${t}</td><td class="r">${r}</td></tr>`).join('')}</table></div>
<div><h2>الملفات</h2>${files.map(([h, p], i) => `<div class="f"><i>${AR(i + 1)}</i><div><b>${h}</b><p>${p}</p></div></div>`).join('')}</div></div>
<div class="src"><b>نص المتن:</b> «مختصر شروط الصلاة وأركانها وواجباتها» من مقررات مركز الإمام عبد العزيز بن باز، اختصار حماد بن شملان الظفيري ومراجعة الشيخ فرج بن مطلق المرجي، مقابَلًا على أصل الرسالة، والفروق عن الأصل في الهوامش.<br>
<b>الشرح:</b> «شرح شروط الصلاة وأركانها وواجباتها» للشيخ عبد المحسن بن حمد العباد البدر. <b>الأدلة:</b> الآيات بالرسم العثماني بسورها وأرقامها، والأحاديث بمصادرها وأرقامها.</div>
<div class="foot">نسأل اللهَ أن يجعله خالصًا لوجهه الكريم، وأن ينفع به</div>
</body></html>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 2 });
  await p.setContent(html, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
  const out = path.join(DIR, 'الصورة التعريفية - مختصر شروط الصلاة.png');
  await p.screenshot({ path: out, fullPage: true }); await b.close();
  console.log('✓', path.basename(out), stats.map((s) => s.join(' ')).join(' | '));
})();
