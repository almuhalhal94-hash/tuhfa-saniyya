// خطة «شذا العرف» للاعتماد: node shadha/plan.js OUT.pdf
const path = require('path');
const F = path.join(__dirname, '../fonts/');
const ar = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
// [من صفحة، إلى صفحة، العنوان، الباب]
const LESSONS = [
  [48, 55, 'مبادئ علم الصرف، وتقسيم الكلمة، والميزان الصرفي', 'المقدمة'],
  [56, 60, 'الماضي والمضارع والأمر، والصحيح والمعتل وأقسامهما', 'الباب الأول: الفعل'],
  [61, 67, 'المجرد والمزيد، وأبواب الثلاثي الستة', ''],
  [68, 71, 'تنبيهات على أبواب الثلاثي', ''],
  [72, 76, 'الرباعي المجرد وملحقاته، والثلاثي والرباعي المزيدان', ''],
  [77, 80, 'معاني صيغ الزوائد (١)', ''],
  [81, 84, 'معاني صيغ الزوائد (٢)', ''],
  [85, 86, 'الجامد والمتصرف، وتصريف الأفعال بعضها من بعض', ''],
  [87, 89, 'اللازم والمتعدي', ''],
  [90, 93, 'المبني للمعلوم والمبني للمجهول', ''],
  [94, 99, 'توكيد الفعل بالنون', ''],
  [100, 102, 'حكم آخر الفعل المؤكد بالنون', ''],
  [103, 106, 'إسناد الأفعال إلى الضمائر', ''],
  [107, 110, 'الاسم المجرد والمزيد وأوزانه', 'الباب الثاني: الاسم'],
  [111, 115, 'الجامد والمشتق، والمصدر ومصادر الثلاثي', ''],
  [116, 120, 'مصادر غير الثلاثي، وتنبيهات', ''],
  [121, 123, 'اسم الفاعل وصيغ المبالغة واسم المفعول', ''],
  [124, 132, 'الصفة المشبهة واسم التفضيل', ''],
  [133, 135, 'اسما الزمان والمكان، واسم الآلة', ''],
  [136, 141, 'المذكر والمؤنث', ''],
  [142, 144, 'المنقوص والمقصور والممدود', ''],
  [145, 149, 'المفرد والمثنى، وكيفية التثنية', ''],
  [150, 152, 'جمع المذكر السالم وجمع المؤنث السالم', ''],
  [153, 156, 'جمع التكسير، وجموع القلة', ''],
  [157, 162, 'جموع الكثرة (١)', ''],
  [163, 167, 'جموع الكثرة (٢)', ''],
  [168, 171, 'خاتمة في مسائل الجموع', ''],
  [172, 180, 'التصغير', ''],
  [181, 191, 'النسب', ''],
  [192, 199, 'حروف الزيادة، وهمزة الوصل', 'الباب الثالث: أحكام تعم الاسم والفعل'],
  [200, 208, 'الإعلال والإبدال، والإعلال في الهمزة', ''],
  [209, 216, 'الإعلال بالقلب في حروف العلة', ''],
  [217, 223, 'تاء الافتعال، وإبدال الميم، والإعلال بالنقل والحذف', ''],
  [224, 232, 'الإدغام', ''],
  [233, 240, 'التقاء الساكنين، والإمالة', ''],
  [241, 246, 'مسائل للتمرين، وتطبيق', ''],
  [247, 252, 'الوقف', ''],
];
module.exports = { LESSONS };
if (require.main !== module) return;
const css = `@font-face{font-family:Taj;src:url(file://${F}Tajawal-Regular.ttf)}@font-face{font-family:Taj;font-weight:700;src:url(file://${F}Tajawal-Bold.ttf)}@font-face{font-family:Taj;font-weight:800;src:url(file://${F}Tajawal-ExtraBold.ttf)}
@page{size:A4;margin:11mm 13mm 10mm}*{box-sizing:border-box}body{font-family:Taj;direction:rtl;color:#1e2b26;font-size:10pt;line-height:1.5;margin:0}
h1{font-weight:800;color:#1d4e3e;text-align:center;font-size:24pt;margin:0}.sub{text-align:center;color:#a8792a;font-size:11pt;margin:2px 0 14px}
h2{color:#1d4e3e;font-size:14pt;border-bottom:1.5px solid #e2d3ae;padding-bottom:3px;margin:11px 0 6px;break-after:avoid}
table{width:100%;border-collapse:collapse;font-size:9.6pt}th{background:#1d4e3e;color:#fff;padding:4px 8px;text-align:right}
td{border:1px solid #e2d3ae;padding:2px 8px;vertical-align:top}tr:nth-child(even) td{background:#fbf7ee}tr{break-inside:avoid}
td.part{background:#eef7f2!important;color:#0a5a3e;font-weight:700}
.n{width:34px;text-align:center;color:#1d4e3e;font-weight:700}.ab{width:70px;text-align:center;white-space:nowrap}
.box{display:inline-block;width:13px;height:13px;border:1.4px solid #1d4e3e;border-radius:3px;vertical-align:-2px;margin-inline-start:16px;margin-inline-end:5px}
.q{margin:8px 0 4px;font-weight:700}.opt{margin:2px 18px 6px}.line{display:inline-block;border-bottom:1px dotted #777;min-width:180px}
ul{margin:4px 0;padding-inline-start:20px}.end{text-align:center;color:#a8792a;margin-top:18px;font-size:12pt}
.note{background:#f4efe2;border-inline-start:4px solid #a8792a;padding:6px 10px;margin:8px 0}`;
let rows = '';
LESSONS.forEach((l, i) => {
  if (l[3]) rows += `<tr><td class="part" colspan="3">${l[3]}</td></tr>`;
  rows += `<tr><td class="n">${ar(i + 1)}</td><td>${l[2]}</td><td class="ab">${ar(l[0])}–${ar(l[1])}</td></tr>`;
});
rows += `<tr><td class="n">${ar(LESSONS.length + 1)}</td><td><b>التقويم الشامل</b></td><td class="ab">الكل</td></tr>`;
const html = `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><style>${css}</style><body>
<h1>شذا العرف في فن الصرف</h1>
<div class="sub">للشيخ أحمد بن محمد الحملاوي (ت ١٣٥١هـ) — خطة العمل للمراجعة والاعتماد</div>
<div class="note">الدرس الأول جاهز مرفقًا مع هذه الخطة (العرض التفاعلي والمذكرات) ليُحكم على الطريقة قبل إكمال الكتاب.</div>
<h2>أولًا: ما سيُنجز</h2>
<ul>
<li><b>عرض تفاعلي لكل درس</b> بالترتيب المعتمد: الأهداف، نص الكتاب مشكولًا تشكيلًا تامًّا، الشرح والأمثلة، <b>الشواهد الموزونة</b> (جدول: الكلمة، وزنها، بيانه)، <b>التشجير</b>، ثم التقويم التفاعلي ونموذج الإجابة.</li>
<li><b>مذكرة الطالب لكل درس:</b> PDF وWord وPowerPoint، محلولة وغير محلولة، ومذكرة مجمّعة للكتاب كاملًا.</li>
<li><b>تقويم شامل</b>، وصفحة الكتاب، وصورة تعريفية، وحزمة كاملة مضغوطة، ويظهر الكتاب في موقع المكتبة العلمية تلقائيًّا.</li>
</ul>
<h2>ثانيًا: المصادر</h2>
<table><tr><th style="width:110px">الغرض</th><th>المصدر</th></tr>
<tr><td>نص الكتاب</td><td>طبعة دار الكيان (تقديم د. محمد عبد المعطي، وتخريج وتعليق أبي الأشبال أحمد بن سالم المصري) التي أرسلها المعلم، منقولة من الصور ومشكولة تشكيلًا تامًّا. الأخطاء الطباعية الظاهرة تُصحَّح ويُنبَّه عليها في الحاشية (مثل: «تصديق الرياح» صوابها «تصريف الرياح»).</td></tr>
<tr><td>الشرح</td><td>من الكتاب نفسه وحواشي الطبعة، مع أمثلة مألوفة من كتب الصرف؛ <b>أو الشرح الذي يحدده الشيخ</b> (السؤال الأول).</td></tr>
<tr><td>الشواهد</td><td>الآيات صورًا بالرسم العثماني من مصدرها بالسورة والرقم، والأحاديث بمصدرها ورقمها، وتوزن كلماتها في جدول.</td></tr></table>
<h2>ثالثًا: تقسيم الدروس المقترح (${ar(LESSONS.length)} درسًا + التقويم الشامل)</h2>
<table><tr><th class="n">الدرس</th><th>العنوان</th><th class="ab">الصفحات</th></tr>${rows}</table>
<p style="font-size:9.5pt;color:#555">بُني التقسيم على فصول الكتاب نفسها، بمعدل ٣–٩ صفحات للدرس، وقُسم الطويل (معاني صيغ الزوائد، وجموع الكثرة) وضُمّ القصير إلى ما يناسبه.</p>
<h2>رابعًا: أسئلة للشيخ</h2>
<div class="q">١) الشرح المعتمد:</div>
<div class="opt"><span class="box"></span>من الكتاب وحواشيه (كالدرس الأول) <span class="box"></span>شرح د. سليمان العيوني <span class="box"></span>غيره: <span class="line"></span></div>
<div class="opt" style="font-size:9.5pt">إن اختير شرح معيّن فأرسلوا نسخته PDF ليكون الشرح منه حرفيًّا.</div>
<div class="q">٢) تقسيم الدروس (${ar(LESSONS.length)} درسًا):</div>
<div class="opt"><span class="box"></span>مناسب <span class="box"></span>يُدمج إلى نحو ٢٥ درسًا <span class="box"></span>يُعدَّل: <span class="line" style="min-width:220px"></span></div>
<div class="q">٣) الأبواب الدقيقة (الإمالة، ومسائل التمرين، والوقف):</div>
<div class="opt"><span class="box"></span>تُدرس كاملة <span class="box"></span>تُختصر <span class="box"></span>تُترك</div>
<div class="q">٤) الشواهد الشعرية التي في الكتاب:</div>
<div class="opt"><span class="box"></span>تُذكر مع قائلها <span class="box"></span>يُكتفى بالقرآن والسنة</div>
<div class="q">٥) المستوى:</div>
<div class="opt"><span class="box"></span>مبتدئ في طلب العلم <span class="box"></span>متوسط <span class="box"></span>المرحلة/العمر: <span class="line"></span></div>
<div class="q">٦) ملاحظات أخرى:</div>
<div class="opt"><span class="line" style="min-width:100%"></span><br><span class="line" style="min-width:100%"></span></div>
<div class="end">نسأل الله أن يجعله خالصًا لوجهه الكريم</div>
</body></html>`;
(async () => {
  const { chromium } = require('playwright');
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent(html, { waitUntil: 'load' }); await p.waitForTimeout(500);
  await p.pdf({ path: process.argv[2], format: 'A4', printBackground: true });
  await b.close(); console.log('ok', process.argv[2]);
})();
