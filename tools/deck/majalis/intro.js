// الصورة التعريفية لحقيبة «مجالس التفسير: الفاتحة والبقرة»
// تشغيل: node majalis/intro.js
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { FONTS, AR } = require('../handout');
const PLAN = require('./plan.json');
const ROOT = path.resolve(__dirname, '../../..', 'مجالس-التفسير');

let ex = 0, maps = 0, qs = 0;
for (let n = 1; n <= 77; n++) { const L = require(`./${String(n).padStart(2, '0')}.js`); ex += L.examples.length; maps += (L.maps || [L.map]).length; qs += L.quiz.reduce((a, q) => a + (q.items ? q.items.length : q.slots ? q.slots.length : 1), 0); }
const deckDir = path.join(ROOT, 'عروض');
const slides = fs.readdirSync(deckDir).filter((f) => f.endsWith('.pptx')).reduce((a, f) => {
  const z = require('child_process').execFileSync('unzip', ['-l', path.join(deckDir, f)]).toString();
  return a + (z.match(/ppt\/slides\/slide\d+\.xml/g) || []).length;
}, 0);
const memos = (function walk(d) { return fs.readdirSync(d, { withFileTypes: true }).reduce((a, e) => a + (e.isDirectory() ? walk(path.join(d, e.name)) : 1), 0); })(path.join(ROOT, 'مذكرات'));
const stats = [[AR(77), 'مجلسًا + تقويم شامل'], [AR(maps), 'تشجيرًا'], [AR(qs), 'سؤالًا تفاعليًّا'], [AR(slides), 'شريحة'], [AR(memos), 'ملف مذكرة']];
const ay = (p) => { const [s, a] = p.from.split(':'); const b = p.to.split(':')[1]; return s === '1' ? 'الفاتحة' : (a === b ? AR(a) : `${AR(a)}–${AR(b)}`); };
const SH = [['الشيخ محمد بن محمد المختار الشنقيطي', 1, 34], ['أ. د. زكي صبري', 35, 64], ['د. مجد بن أحمد مكي', 65, 78]];
const col = ([name, a, b]) => `<div class="col"><h2 style="font-size:30px">${name}</h2><table><tr><th>المجلس</th><th>الموضوع</th><th>الآيات</th></tr>${PLAN.filter((p) => p.majlis >= a && p.majlis <= b).map((p) => `<tr><td class="n">${AR(p.majlis)}</td><td>${p.title}</td><td class="q">${ay(p)}</td></tr>`).join('')}</table></div>`;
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

td{font-size:15px;padding:6px 10px}td.q{width:80px}td.n{width:40px}
</style></head><body>
<div class="hero"><span class="tag">التفسير · حقيبة تعليمية كاملة</span>
<h1 style="white-space:nowrap;font-family:Amiri;font-weight:700">مجالس التفسير</h1>
<div class="sub">سورة الفاتحة وسورة البقرة كاملة — عروض تفاعلية ومذكرات للطالب</div>
<div class="by">تفريغ المجالس المرئية لمعهد القراءات وإعداد معلمي القرآن الكريم بالبحرين</div>
<div class="quote">${require('./q.js').q('38:29')}<small>ص: ٢٩ — افتتح بها الشيخ المجلس الأول</small></div></div>
<div class="stats">${stats.map(([b, s]) => `<div class="st"><b>${b}</b><span>${s}</span></div>`).join('')}</div>
<div class="grid">${SH.map(col).join('')}</div>
<div class="src"><b>المصدر:</b> تفريغ نصي لـ٧٨ مجلسًا مرئيًّا (المجلس ١٦ تكرارٌ للمجلس ١٥ فلم يُفرد). <b>الشرح:</b> من كلام الشيخ في كل مجلس بألفاظه، بلا إضافة تفسير من غيره. <b>الآيات:</b> بالرسم العثماني من المصحف، والأحاديث بمصادرها.<br><b>في كل مجلس:</b> الآيات، والتفسير آيةً آية، والفوائد ولطائف التعبير، ثم <b>التشجير</b>، ثم <b>التقويم</b> بأسئلة تُظهر الصواب مع التوضيح، ونموذج الإجابة؛ ومذكرات PDF وWord وPowerPoint محلولة وغير محلولة.</div>
<div class="end">نسأل اللهَ أن يجعله خالصًا لوجهه الكريم، وأن ينفع به</div></body></html>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 800 }, deviceScaleFactor: 2 });
  await p.setContent(html, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
  const out = path.join(ROOT, 'الصورة التعريفية - مجالس التفسير.png');
  await p.screenshot({ path: out, fullPage: true }); await b.close(); console.log(out, { slides, memos, ex, maps, qs });
})();
