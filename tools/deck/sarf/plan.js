// خطة «الصرف التعليمي» للاعتماد: node sarf/plan.js OUT.pdf
const path = require('path');
const F = path.join(__dirname, '../fonts/');
const ar = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
// [من صفحة، إلى صفحة، العنوان، الباب]
const LESSONS = [
  [11, 21, 'مفهوم علم الصرف: معانيه اللغوية والاصطلاحية، وعند القدماء والمحدثين', 'الفصل الأول: علم الصرف بين القدماء والمحدثين'],
  [22, 40, 'صلة الصرف بالنحو والإملاء والمعنى، والكشف عن الأخطاء الصرفية، وموضوع علم الصرف', ''],
  [41, 57, 'الميزان الصرفي: تعريفه، وطريقة وزن الكلمة، والقلب المكاني، وتطبيقات', 'الفصل الثاني: الميزان الصرفي'],
  [61, 74, 'تعريف الفعل، والمتصرف والجامد، والصحيح والمعتل', 'الفصل الثالث: تصريف الأفعال'],
  [75, 85, 'المجرد والمزيد من الأفعال', ''],
  [86, 94, 'معاني الأفعال المزيدة (١)', ''],
  [95, 103, 'معاني الأفعال المزيدة (٢)', ''],
  [104, 114, 'إسناد الأفعال إلى الضمائر (١)', ''],
  [115, 125, 'إسناد الأفعال إلى الضمائر (٢)', ''],
  [126, 136, 'توكيد الفعل بالنون', ''],
  [139, 150, 'تعريف الاسم وموضوعات تصريفه، والصحيح وشبهه، والمنقوص', 'الفصل الرابع: تصريف الأسماء'],
  [151, 159, 'المقصور والممدود', ''],
  [160, 169, 'الاسم المجرد، والثلاثي المزيد بحرف', ''],
  [170, 185, 'الثلاثي المزيد بحرفين فأكثر، والرباعي والخماسي المزيدان', ''],
  [189, 199, 'تعريف المصدر، ومصادر الثلاثي وغير الثلاثي', 'الفصل الخامس: أبنية المصادر'],
  [200, 215, 'اسم المصدر، والمصدر الميمي، ومصدر المرة والهيئة، والمصدر الصناعي', ''],
  [219, 229, 'المشتقات، واسم الفاعل', 'الفصل السادس: المشتقات'],
  [230, 241, 'صيغ المبالغة، واسم المفعول', ''],
  [242, 248, 'الصفة المشبهة', ''],
  [249, 264, 'اسم التفضيل', ''],
  [265, 273, 'اسما الزمان والمكان، واسم الآلة', ''],
  [277, 290, 'تعريف جمع التكسير، وجموع القلة', 'الفصل السابع: جمع التكسير'],
  [291, 304, 'جموع الكثرة (١)', ''],
  [305, 318, 'جموع الكثرة (٢)', ''],
  [321, 333, 'التصغير: فوائده وصيغه وشروطه، وتصغير الثلاثي والرباعي والخماسي', 'الفصل الثامن: التصغير'],
  [334, 348, 'تصغير الجمع والترخيم، وشواذ التصغير، وتطبيقات', ''],
  [351, 362, 'النسب (١): تعريفه وتغييراته، والنسب إلى المختوم بالتاء والمنقوص والمقصور والممدود', 'الفصل التاسع: النسب'],
  [362, 377, 'النسب (٢): المحذوف اللام والمركب وفعيلة وأخواتها والمثنى والجمع', ''],
  [381, 392, 'تعريف الإعلال والإبدال، وقلب الواو والياء همزة، وقلب الهمزة', 'الفصل العاشر: الإعلال والإبدال'],
  [393, 406, 'قلب الألف والواو والياء بعضها إلى بعض', ''],
  [407, 415, 'إبدال الواو ميمًا وتاءً، وتاء الافتعال طاءً ودالًا، والإعلال بالنقل والحذف', ''],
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
<h1>الصرف التعليمي والتطبيق في القرآن الكريم</h1>
<div class="sub">للأستاذ الدكتور محمود سليمان ياقوت (كلية الآداب، جامعة الكويت) — خطة العمل للمراجعة والاعتماد</div>
<div class="note">الدرس الأول جاهز مرفقًا مع هذه الخطة (العرض التفاعلي والمذكرة) ليُحكم على الطريقة قبل إكمال الكتاب.</div>
<h2>أولًا: ما سيُنجز</h2>
<ul>
<li><b>عرض تفاعلي لكل درس</b> بالترتيب المعتمد: الأهداف، نص الكتاب مشكولًا، الشرح والأمثلة، <b>التطبيق في القرآن الكريم</b> (آيات بالرسم العثماني، وجدول: الكلمة، وزنها، بيانها)، <b>التشجير</b>، ثم التقويم التفاعلي ونموذج الإجابة.</li>
<li><b>مذكرة الطالب لكل درس:</b> PDF وWord وPowerPoint، محلولة وغير محلولة، ومذكرة مجمّعة للكتاب كاملًا.</li>
<li><b>تقويم شامل</b>، وصفحة الكتاب، وصورة تعريفية، ويُرفع الكتاب كله إلى موقع المكتبة العلمية.</li>
</ul>
<h2>ثانيًا: المصادر</h2>
<table><tr><th style="width:110px">الغرض</th><th>المصدر</th></tr>
<tr><td>نص الكتاب</td><td>طبعة مكتبة المنار الإسلامية بالكويت (٤٢٣ صفحة)، من النسخة المصوّرة المنشورة في شبكة الألوكة، منقولة من الصور ومشكولة. الأخطاء الطباعية الظاهرة تُصحَّح ويُنبَّه عليها في الحاشية.</td></tr>
<tr><td>الشرح</td><td>من الكتاب نفسه، مع تيسير العبارة للطالب، وأمثلة مألوفة من كتب الصرف.</td></tr>
<tr><td>الشواهد</td><td>الآيات بالرسم العثماني من مصدرها بالسورة والرقم (لا تُكتب من الذاكرة)، والأحاديث بمصدرها ورقمها، وتوزن كلماتها في جدول.</td></tr></table>
<h2>ثالثًا: تقسيم الدروس المقترح (${ar(LESSONS.length)} درسًا + التقويم الشامل)</h2>
<table><tr><th class="n">الدرس</th><th>العنوان</th><th class="ab">الصفحات</th></tr>${rows}</table>
<p style="font-size:9.5pt;color:#555">بُني التقسيم على فصول الكتاب العشرة نفسها، بمعدل ٧–١٦ صفحة للدرس (صفحات الكتاب قليلة السطور)، وقُسم الطويل (معاني المزيد، وإسناد الأفعال، وجموع الكثرة، والنسب) وضُمّ القصير إلى ما يناسبه. مقدمة المؤلف (ص٥–٨) تُلخَّص في أول الدرس الأول.</p>
<h2>رابعًا: أسئلة للشيخ</h2>
<div class="q">١) تقسيم الدروس (${ar(LESSONS.length)} درسًا):</div>
<div class="opt"><span class="box"></span>مناسب <span class="box"></span>يُدمج إلى نحو ٢٠ درسًا <span class="box"></span>يُعدَّل: <span class="line" style="min-width:220px"></span></div>
<div class="q">٢) نص الكتاب في العرض:</div>
<div class="opt"><span class="box"></span>كاملًا كما في الدرس الأول <span class="box"></span>القواعد والتعريفات فقط، والأمثلة الكثيرة تنتقل إلى التطبيق</div>
<div class="q">٣) الشواهد الشعرية التي في الكتاب:</div>
<div class="opt"><span class="box"></span>تُذكر مع قائلها <span class="box"></span>يُكتفى بالقرآن والسنة</div>
<div class="q">٤) المستوى:</div>
<div class="opt"><span class="box"></span>مبتدئ في طلب العلم <span class="box"></span>متوسط <span class="box"></span>المرحلة/العمر: <span class="line"></span></div>
<div class="q">٥) ملاحظات أخرى:</div>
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
