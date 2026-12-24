// الصورة التعريفية لحقيبة «التفسير المحرر» (سورة الممتحنة، سورة الصف، سورة الجمعة، سورة المنافقون، سورة التغابن)
// تشغيل: node muharrar38/intro.js
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { FONTS, AR } = require('../handout');
const PLAN = require('./plan.json');
const { q } = require('./q.js');
const ROOT = path.resolve(__dirname, '../../..', 'التفسير-المحرر-من-الممتحنة-إلى-التغابن');

let ex = 0, maps = 0, qs = 0; const T = [];
const N = require("./plan.json").length, H = Math.ceil(N / 2);
for (let n = 1; n <= N; n++) { const L = require(`./${String(n).padStart(2, '0')}.js`); ex += L.examples.length; maps += (L.maps || [L.map]).length; T.push(L.title); qs += (L.quiz || []).reduce((a, x) => a + (x.type === 'mcq' ? 1 : (x.items || x.cards || []).length || 1), 0); }
const deckDir = path.join(ROOT, 'عروض');
const slides = fs.readdirSync(deckDir).filter((f) => f.endsWith('.pptx')).reduce((a, f) => {
  const z = require('child_process').execFileSync('unzip', ['-l', path.join(deckDir, f)]).toString();
  return a + (z.match(/ppt\/slides\/slide\d+\.xml/g) || []).length;
}, 0);
const memos = (function walk(d) { return fs.readdirSync(d, { withFileTypes: true }).reduce((a, e) => a + (e.isDirectory() ? walk(path.join(d, e.name)) : 1), 0); })(path.join(ROOT, 'مذكرات'));

const stats = [[AR(N), 'درسًا + تقويم شامل'], [AR(ex), 'شريحة تفسير'], [AR(qs), 'سؤالًا تفاعليًّا'], [AR(maps), 'تشجيرًا'], [AR(slides), 'شريحة تفاعلية'], [AR(memos), 'ملف مذكرة']];
const row = (i) => `<tr><td class="n">${AR(i + 1)}</td><td>${T[i]}</td><td class="q">${!PLAN[i].ayat ? 'مقدمة' : PLAN[i].ayat.startsWith('1:') ? 'الفاتحة' : AR(((a) => a[0] === a[1] ? a[0] : a.join('–'))(PLAN[i].ayat.replace(/\d+:/g, '').split('-')))}</td></tr>`;
const tbl = (a, b) => `<table><tr><th>#</th><th>الدرس</th><th>الآيات</th></tr>${Array.from({ length: b - a }, (_, k) => row(a + k)).join('')}${b === N ? `<tr><td class="n">${AR(N + 1)}</td><td>التقويم الشامل</td><td class="q">الكل</td></tr>` : ''}</table>`;
const files = [
  ['عروض PowerPoint تفاعلية', 'الآيات بالرسم العثماني، المعنى الإجمالي والغريب والقراءات وأسباب النزول، تفسير الآيات آية آية، الفوائد والبلاغة، التشجير، التقويم، ونموذج الإجابة.'],
  ['مذكرات الطالب PDF', 'محلولة وغير محلولة لكل درس، جاهزة للطباعة.'],
  ['مذكرات Word', 'قابلة للتعديل، محلولة وغير محلولة.'],
  ['مذكرات PowerPoint', 'للعرض على السبورة الذكية.'],
  ['المذكرة المجمّعة', 'كتاب واحد للدروس كاملة، محلول وغير محلول.'],
];
const html = `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><style>${FONTS}
*{box-sizing:border-box;margin:0;padding:0}body{width:1400px;background:#f8f4ea;font-family:Tajawal;color:#123}
.hero{background:linear-gradient(135deg,#0f7a50,#073d2a);padding:50px 70px 140px;position:relative;overflow:hidden}
.hero:before{content:'';position:absolute;left:-180px;top:-120px;width:520px;height:520px;border:2px solid rgba(233,180,76,.45);transform:rotate(45deg)}
.tag{display:inline-block;background:#e9b44c;color:#073d2a;font-weight:800;font-size:22px;padding:8px 26px;border-radius:30px}
h1{font-family:Ruqaa;color:#f6e7c1;font-size:84px;line-height:1.35;margin-top:18px}
.sub{color:#e9b44c;font-weight:800;font-size:30px;margin-top:6px}.by{color:#d9e7df;font-size:20px;margin-top:8px}
.quote{margin-top:26px;background:rgba(255,255,255,.08);border-right:5px solid #e9b44c;border-radius:12px;padding:16px 26px;color:#fff;font-family:Amiri;font-size:30px;display:inline-block}
.quote small{display:block;font-family:Tajawal;font-size:16px;color:#cfe0d6;margin-top:4px}
.stats{display:flex;gap:18px;padding:0 70px;margin-top:-90px;position:relative}
.st{flex:1;background:#fff;border-radius:18px;border-top:8px solid #c9962e;box-shadow:0 8px 24px rgba(0,0,0,.08);text-align:center;padding:22px 8px}
.st b{display:block;font-size:54px;color:#0a6e4b;font-weight:800}.st span{font-size:19px;font-weight:700;color:#33443c}
.grid{display:flex;gap:34px;padding:40px 70px 0}.col{flex:1}.col.l{flex:1.15}
h2{font-family:Ruqaa;font-size:42px;color:#073d2a;margin-bottom:16px}
table{width:100%;border-collapse:collapse;border-radius:14px;overflow:hidden;box-shadow:0 4px 14px rgba(0,0,0,.05)}
th{background:#0a6e4b;color:#fff;font-size:18px;padding:11px 14px;text-align:right}td{padding:10px 14px;font-size:19px;background:#fff}
tr:nth-child(even) td{background:#f8f0de}td.n{color:#c9962e;font-weight:800;width:44px}td.q{color:#5f6f66;width:110px;white-space:nowrap}
.f{display:flex;gap:16px;background:#fff;border-radius:14px;padding:18px 20px;margin-bottom:14px;box-shadow:0 4px 14px rgba(0,0,0,.05)}
.f .k{flex:none;width:50px;height:50px;border-radius:12px;background:#073d2a;color:#e9b44c;font-weight:800;font-size:22px;display:flex;align-items:center;justify-content:center}
.f h3{font-size:23px;color:#073d2a}.f p{font-size:17px;color:#5f6f66;margin-top:4px;line-height:1.6}
.maps{background:#eef6f1;border:2px dashed #0a6e4b;border-radius:14px;padding:16px 20px;font-size:18px;color:#073d2a;line-height:1.7}
.src{margin:34px 70px 0;background:#fffaf0;border:2px solid #e9b44c;border-radius:16px;padding:20px 26px;font-size:19px;line-height:1.85}.src b{color:#b07a12}
.end{margin-top:36px;background:#073d2a;color:#e9b44c;text-align:center;font-weight:800;font-size:30px;padding:26px}
</style></head><body>
<div class="hero"><span class="tag">التفسير · سورة الممتحنة، سورة الصف، سورة الجمعة، سورة المنافقون، سورة التغابن</span>
<h1 style="white-space:nowrap;font-family:Amiri;font-weight:700">التفسير المحرر للقرآن الكريم</h1>
<div class="sub">سورة الممتحنة، سورة الصف، سورة الجمعة، سورة المنافقون، سورة التغابن — عروض تفاعلية وأسئلة اختبار ومذكرات للطالب</div>
<div class="by">إعداد القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب</div>
<div class="quote"><span style="font-family:Hafs">${q('38:29')}</span><small>سورة ص، الآية ٢٩</small></div></div>
<div class="stats">${stats.map(([b, s]) => `<div class="st"><b>${b}</b><span>${s}</span></div>`).join('')}</div>
<div class="grid"><div class="col"><h2>الدروس</h2>${tbl(0, H)}</div><div class="col"><h2>&nbsp;</h2>${tbl(H, N)}</div></div>
<div class="grid"><div class="col"><h2>الملفات</h2>${files.slice(0, 3).map(([h, p], i) => `<div class="f"><div class="k">${AR(i + 1)}</div><div><h3>${h}</h3><p>${p}</p></div></div>`).join('')}</div>
<div class="col"><h2>&nbsp;</h2>${files.slice(3).map(([h, p], i) => `<div class="f"><div class="k">${AR(i + 4)}</div><div><h3>${h}</h3><p>${p}</p></div></div>`).join('')}
<div class="maps"><b>التشجير قبل التقويم:</b> في كل درس تشجير يجمع معاني المقطع وفوائده في نظرة واحدة، ثم أسئلة بنمط الاختبار يظهر فيها الجواب الصحيح وتوضيحه عند الخطأ، وهي في «اختبر نفسك» بموقع المكتبة.</div></div></div>
<div class="src"><b>المصدر:</b> «التفسير المحرر للقرآن الكريم»، المجلد الثامن والثلاثون (سورة الممتحنة، سورة الصف، سورة الجمعة، سورة المنافقون، سورة التغابن)، مؤسسة الدرر السنية، ط١ ١٤٤٣هـ؛ الشرح بعبارة الكتاب دون إسقاط شيء من مسائله. <b>الآيات:</b> بالرسم العثماني من المصحف (رواية حفص) بسورها وأرقامها. <b>الأحاديث:</b> بمصادرها وأرقامها كما خرّجها الكتاب.</div>
<div class="end">نسأل اللهَ أن يجعله خالصًا لوجهه الكريم، وأن ينفع به</div></body></html>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 800 }, deviceScaleFactor: 2 });
  await p.setContent(html, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
  const out = path.join(ROOT, 'الصورة التعريفية - التفسير المحرر - من الممتحنة إلى التغابن.png');
  await p.screenshot({ path: out, fullPage: true }); await b.close(); console.log(out, { slides, memos, ex, maps, qs });
})();
