// يولّد «خطة الورقات للاعتماد» و«متن الورقات للمراجعة» PDF في مجلد الورقات.
// الاستخدام (من tools/deck): node waraqat/review.js
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { LESSONS, VARIANTS } = require('./matn');

const OUT = path.join(__dirname, '..', '..', '..', 'الورقات');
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
.foot{text-align:center;color:#b8862b;font-family:Amiri;font-size:16px;margin-top:18px}
ul{margin:4px 0;padding-right:18px}
`;
const page = (title, body) => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${title}</title><style>${CSS}</style></head><body>${body}</body></html>`;

// ---------- الخطة ----------
const range = (l) => `${AR(1 + LESSONS.slice(0, l.n - 1).reduce((a, x) => a + x.matn.length, 0))}–${AR(LESSONS.slice(0, l.n).reduce((a, x) => a + x.matn.length, 0))}`;
const plan = page('خطة الورقات للاعتماد', `
<h1>الورقات في أصول الفقه</h1>
<div class="sub">لإمام الحرمين أبي المعالي الجويني (ت ٤٧٨هـ) — خطة العمل للمراجعة والاعتماد قبل البدء: عروض تفاعلية ومذكرات للطالب</div>
<h2>أولًا: ما سيُنجز</h2>
<ul>
<li><b>عرض تفاعلي لكل درس</b> بالترتيب المعتمد: نص المتن مشكولًا ← الشرح والأمثلة ← التشجير ← التقويم التفاعلي ← نموذج الإجابة.</li>
<li><b>مذكرة الطالب لكل درس:</b> PDF وWord وPowerPoint، محلولة وغير محلولة، ومذكرة مجمّعة للكتاب كاملًا.</li>
<li><b>تقويم شامل</b> في آخر الكتاب، وصفحة للكتاب في المكتبة، وصورة تعريفية بالعمل ومصادره.</li>
<li>هذا العمل مستقل تمامًا عن «نظم الورقات» للعمريطي، ولكلٍّ منهما حزمته.</li>
</ul>
<h2>ثانيًا: المصادر</h2>
<table><tr><th style="width:110px">الغرض</th><th>المصدر</th></tr>
<tr><td>نص المتن</td><td>نسخة د. عبد اللطيف محمد العبد، مقابَلةً بالمتن المشروح في «شرح الورقات» للجلال المحلي، و«قرة العين» للحطاب، و«الأنجم الزاهرات» للمارديني، ومشكولًا تشكيلًا تامًّا (مرفق: «متن الورقات للمراجعة»).</td></tr>
<tr><td>الشرح</td><td><b>يحدده الشيخ</b> (انظر السؤال الأول).</td></tr>
<tr><td>الأمثلة والأدلة</td><td>الآيات بالرسم العثماني وبالمرجع، والأحاديث بمصدرها ورقمها ودرجتها، ولا يُذكر حديث غير متيقَّن. وحديثا المتن («لا تجتمع أمتي على ضلالة»، و«من اجتهد وأصاب…») يُخرَّجان في الشرح بلفظ المصادر.</td></tr>
</table>
<h2>ثالثًا: تقسيم الدروس المقترح (${AR(LESSONS.length)} درسًا + التقويم الشامل)</h2>
<table><tr><th class="n">الدرس</th><th>العنوان</th><th style="width:90px">فقرات المتن</th></tr>
${LESSONS.map((l) => `<tr><td class="n">${AR(l.n)}</td><td>${l.title}</td><td style="text-align:center">${range(l)}</td></tr>`).join('')}
<tr><td class="n">${AR(LESSONS.length + 1)}</td><td>التقويم الشامل</td><td style="text-align:center">الكل</td></tr></table>
<div style="break-before:page"></div>
<h2>رابعًا: أسئلة للشيخ قبل البدء</h2>
<div class="box"><b>١) الشرح المعتمد:</b><br>
<span class="ch"><span class="cb"></span>شرح الجلال المحلي</span>
<span class="ch"><span class="cb"></span>شرح الشيخ عبد الله الفوزان</span>
<span class="ch"><span class="cb"></span>شرح الشيخ سعد الشثري</span>
<span class="ch"><span class="cb"></span>غيرها: ................</span><br>
وإن تيسّر نسخة PDF منه فهي أفضل ليكون الشرح منه حرفيًّا.</div>
<div class="box"><b>٢) تقسيم الدروس:</b> <span class="ch"><span class="cb"></span>مناسب</span> <span class="ch"><span class="cb"></span>يُعدَّل: ..............................</span></div>
<div class="box"><b>٣) فروق النسخ في ألفاظ المتن (أيّها المعتمد؟):</b>
<table class="vt"><tr><th class="n">الدرس</th><th>القراءة المقترحة</th><th>في نسخة أخرى</th><th style="width:70px">المعتمد</th></tr>
${VARIANTS.map((v) => `<tr><td class="n">${AR(v.d)}</td><td class="m" style="font-size:14px;line-height:1.7">${v.use}</td><td>${v.alt}</td><td></td></tr>`).join('')}</table></div>
<div class="box"><b>٤) الأمثلة:</b> مثال فقهي تطبيقي لكل قاعدة أصولية (من الكتاب والسنة)؟
<span class="ch"><span class="cb"></span>نعم</span> <span class="ch"><span class="cb"></span>لا، يُكتفى بأمثلة المتن</span></div>
<div class="box"><b>٥) الخلاف الأصولي</b> (مثل: اقتضاء الأمر الفورَ، وحجية قول الصحابي، وتصويب المجتهدين):
<span class="ch"><span class="cb"></span>يُذكر قول الجمهور باختصار</span> <span class="ch"><span class="cb"></span>يُكتفى بما في المتن</span></div>
<div class="box"><b>٦) المواضع العقدية</b> التي ينبّه عليها الشرّاح المعاصرون (مثل تعريف الأمر بـ«القول»، ومسألة الحظر والإباحة قبل الشرع):
<span class="ch"><span class="cb"></span>يُنبَّه على قول أهل السنة باختصار</span> <span class="ch"><span class="cb"></span>لا يُتعرَّض لها</span></div>
<div class="box"><b>٧) المستوى:</b> <span class="ch"><span class="cb"></span>مبتدئ في طلب العلم</span> <span class="ch"><span class="cb"></span>متوسط</span> <span class="ch">المرحلة/العمر: ................</span></div>
<div class="box" style="min-height:45px"><b>٨) ملاحظات أخرى:</b></div>
<div class="foot">نسأل اللهَ أن يجعله خالصًا لوجهه الكريم</div>`);

// ---------- المتن للمراجعة ----------
let k = 0;
const mk = (s) => s.replace(/\*\*(\([٠-٩]+\))\*\*/g, '<span class="hm">$1</span>');
const matn = page('متن الورقات', `
<h1>الورقات — النص المعتمد</h1>
<div class="sub">لإمام الحرمين الجويني (ت ٤٧٨هـ) — بلفظ المتن في «شرح الورقات» للشيخ عبد الله الفوزان، مقابَلًا على نسخة د. عبد اللطيف العبد وشروح المحلي والحطاب والمارديني، وفروق النسخ في الهوامش</div>
${LESSONS.map((l) => `<div class="les"><h3>الدرس ${AR(l.n)}: ${l.title}</h3>${l.matn.map((p) => `<div class="p"><span class="k">${AR(++k)}</span><div class="m">${mk(ayah(p))}</div></div>`).join('')}${(l.hw || []).length ? `<div class="hw">${l.hw.map((h) => `<div>${esc(h)}</div>`).join('')}</div>` : ''}</div>`).join('')}
<div class="foot">والحمد لله رب العالمين</div>`);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const pg = await b.newPage();
  for (const [html, name] of (process.argv[2] === '--plan' ? [[plan, 'خطة-الورقات-للاعتماد.pdf']] : []).concat([[matn, 'متن الورقات.pdf']])) {
    await pg.setContent(html, { waitUntil: 'load' });
    await pg.evaluate(() => document.fonts.ready);
    await pg.pdf({ path: path.join(OUT, name), format: 'A4', printBackground: true, preferCSSPageSize: true });
    console.log('✓', name);
  }
  await b.close();
})();
