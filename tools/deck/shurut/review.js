// يولّد «متن مختصر شروط الصلاة.pdf» في مجلد الكتاب: النص المعتمد مشكولًا مقسّمًا على الدروس مع الهوامش.
// الاستخدام (من tools/deck): node shurut/review.js
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { LESSONS } = require('./matn');

const OUT = path.join(__dirname, '..', '..', '..', 'مختصر-شروط-الصلاة');
const F = (f) => fs.readFileSync(path.join(__dirname, '..', 'fonts', f)).toString('base64');
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const ayah = (s) => esc(s).replace(/﴿([^﴾]*)﴾/g, '<span class="q">﴿$1﴾</span>');

const CSS = `
@font-face{font-family:Tajawal;src:url(data:font/ttf;base64,${F('Tajawal-Regular.ttf')})}
@font-face{font-family:Tajawal;font-weight:700;src:url(data:font/ttf;base64,${F('Tajawal-Bold.ttf')})}
@font-face{font-family:Amiri;src:url(data:font/ttf;base64,${F('Amiri-Regular.ttf')})}
@font-face{font-family:Amiri;font-weight:700;src:url(data:font/ttf;base64,${F('Amiri-Bold.ttf')})}
@font-face{font-family:Hafs;src:url(data:font/woff2;base64,${F('UthmanicHafs1Ver18.woff2')})}
@page{size:A4;margin:14mm 14mm 16mm}
*{box-sizing:border-box}
body{direction:rtl;font-family:Tajawal;color:#1f2a24;font-size:12px;line-height:1.6;margin:0}
h1{font-family:Amiri;font-weight:700;color:#053524;text-align:center;font-size:30px;margin:0}
.sub{text-align:center;color:#b8862b;margin:2px 0 14px;font-size:13px}
h2{font-family:Amiri;color:#053524;font-size:18px;border-bottom:2px solid #e9b44c;padding-bottom:0;margin:10px 0 6px}
.vt td{font-size:11px;padding:1px 6px}.vt .m{font-size:12.5px!important;line-height:1.8!important}
table{width:100%;border-collapse:collapse;margin:4px 0}
th{background:#0a6e4b;color:#fff;padding:5px 8px;font-weight:700}
td{border:1px solid #e6dcc0;padding:2px 8px;vertical-align:top}
tr:nth-child(even) td{background:#fffaf0}
.n{width:38px;text-align:center;font-weight:700;color:#0a6e4b}
.box{background:#fff8e6;border-right:4px solid #e9b44c;border-radius:6px;padding:5px 10px;margin:6px 0;break-inside:avoid}
.box b{color:#053524}
.cb{display:inline-block;width:12px;height:12px;border:1.5px solid #0a6e4b;border-radius:2px;margin:0 3px -2px 4px}
.ch{margin-left:16px;white-space:nowrap}
.m{font-family:Amiri;font-size:15.5px;line-height:2.1}
.q{font-family:Hafs;font-size:16px}
.les{break-inside:avoid-page;margin:0 0 10px}
.les h3{font-family:Amiri;font-size:17px;color:#fff;background:#0a6e4b;border-radius:6px;padding:2px 12px;margin:10px 0 4px}
.p{display:flex;gap:8px;margin:2px 0}
.p .k{color:#b8862b;font-weight:700;min-width:24px;font-family:Tajawal;font-size:12px;padding-top:6px}
.hm{color:#0a6e4b;font-family:Tajawal;font-weight:700;font-size:12px}
.hw{border-top:1px solid #e9b44c;margin:4px 0 0 40%;padding-top:3px;font-size:10.5px;color:#5a5a4a;line-height:1.6}
.hd{color:#0a6e4b}
.foot{text-align:center;color:#b8862b;font-family:Amiri;font-size:16px;margin-top:18px}
ul{margin:4px 0;padding-right:18px}
`;
const page = (title, body) => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${title}</title><style>${CSS}</style></head><body>${body}</body></html>`;

// ---------- المتن للمراجعة ----------
let k = 0;
const mk = (s) => s.replace(/\*\*(\([٠-٩]+\))\*\*/g, '<span class="hm">$1</span>').replace(/\*\*([^*]+)\*\*/g, '<b class="hd">$1</b>');
const matn = page('متن مختصر شروط الصلاة', `
<h1>مختصر شروط الصلاة وأركانها وواجباتها</h1>
<div class="sub">مختصر من رسالة «شروط الصلاة وأركانها وواجباتها» للإمام محمد بن عبد الوهاب (ت ١٢٠٦هـ)، اختصار حماد بن شملان الظفيري، مراجعة الشيخ فرج بن مطلق المرجي — النص بلفظ المختصر مشكولًا، مقسّمًا على الدروس، والفروق عن الأصل في الهوامش</div>
${LESSONS.map((l) => `<div class="les"><h3>الدرس ${AR(l.n)}: ${l.title}</h3>${l.matn.map((p) => `<div class="p"><span class="k">${AR(++k)}</span><div class="m">${mk(ayah(p))}</div></div>`).join('')}${(l.hw || []).length ? `<div class="hw">${l.hw.map((h) => `<div>${esc(h)}</div>`).join('')}</div>` : ''}</div>`).join('')}
<div class="foot">والحمد لله رب العالمين</div>`);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const pg = await b.newPage();
  for (const [html, name] of [[matn, 'متن مختصر شروط الصلاة.pdf']]) {
    await pg.setContent(html, { waitUntil: 'load' });
    await pg.evaluate(() => document.fonts.ready);
    await pg.pdf({ path: path.join(OUT, name), format: 'A4', printBackground: true, preferCSSPageSize: true });
    console.log('✓', name);
  }
  await b.close();
})();
