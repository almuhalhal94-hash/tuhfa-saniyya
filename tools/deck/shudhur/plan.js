// خطة «شذور الذهب» للاعتماد: node shudhur/plan.js OUT.pdf
// [سطر البداية في sharh-clean.txt، سطر النهاية، العنوان، الباب]
const path = require('path');
const F = path.join(__dirname, '../fonts/');
const ar = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const LESSONS = [
  [10, 64, 'الكلمة وأقسامها: الاسم والفعل والحرف، والكلام', 'المقدمة'],
  [65, 97, 'الإعراب وأنواعه، وما لا ينصرف، وجمع المؤنث السالم، والأسماء الستة', 'الإعراب والبناء'],
  [98, 126, 'المثنى وجمع المذكر السالم وما أُلحق بهما', ''],
  [127, 146, 'الأفعال الخمسة، والمضارع المعتل الآخر، والإعراب التقديري', ''],
  [147, 187, 'البناء: ما يلزم السكون، والمبني على الفتح', ''],
  [188, 267, 'اسم «لا» النافية للجنس، والمبني على الكسر', ''],
  [268, 317, 'المبني على الضم، والمنادى المفرد، وما لا يطّرد فيه شيء بعينه', ''],
  [318, 352, 'النكرة والمعرفة: الضمير والعلم', 'النكرة والمعرفة'],
  [353, 390, 'اسم الإشارة والاسم الموصول', ''],
  [391, 410, 'المعرّف بأل، والمضاف إلى معرفة', ''],
  [411, 457, 'الفاعل ونائبه، وتأنيث الفعل لهما', 'المرفوعات'],
  [458, 494, 'المبتدأ والخبر، واسم كان وأخواتها', ''],
  [495, 524, 'أفعال المقاربة، والحروف المشبهة بليس (ما ولا ولات وإن)', ''],
  [525, 579, 'خبر إنّ وأخواتها وكسر همزتها، وخبر «لا»، ورفع المضارع', ''],
  [580, 621, 'المفعول به، والمنادى، والاختصاص، والتحذير والإغراء', 'المنصوبات'],
  [622, 676, 'المفعول المطلق، والمفعول له، والمفعول فيه، والمفعول معه', ''],
  [677, 718, 'الحال', ''],
  [719, 737, 'التمييز', ''],
  [738, 763, 'المستثنى', ''],
  [764, 826, 'خبر كان وكاد، واسم إنّ، وإلغاؤها وتخفيفها', ''],
  [827, 854, 'نواصب المضارع: لن وكي وإذن وأن', ''],
  [855, 873, 'إضمار «أن» بعد كي وحتى ولام التعليل ولام الجحود', ''],
  [874, 945, 'إضمار «أن» بعد أو وفاء السببية وواو المعية', ''],
  [946, 969, 'المجرور بالحرف', 'المجرورات والمجزومات'],
  [970, 1007, 'المجرور بالإضافة، والمجرور بالمجاورة', ''],
  [1008, 1044, 'الجوازم: جازم الفعل وأدوات الشرط، واقتران الجواب بالفاء', ''],
  [1045, 1075, 'حذف الشرط والجواب، والجزم في جواب الطلب', ''],
  [1076, 1097, 'عمل الفعل: اللازم والمتعدي لواحد ولاثنين', 'العوامل'],
  [1098, 1177, 'أفعال القلوب والتصيير، والإلغاء والتعليق، وأعلم وأرى', ''],
  [1178, 1235, 'ما يعمل عمل الفعل: المصدر، واسم الفاعل، والمبالغة، واسم المفعول', ''],
  [1236, 1289, 'الصفة المشبهة، واسم الفعل، والظرف، واسم المصدر', ''],
  [1290, 1330, 'اسم التفضيل، والتعجب، والتنازع', ''],
  [1331, 1355, 'الاشتغال، والتوكيد', 'التوابع'],
  [1356, 1381, 'النعت، وعطف البيان', ''],
  [1382, 1409, 'البدل', ''],
  [1410, 1432, 'عطف النسق، وتابع المنادى', ''],
  [1433, 1455, 'موانع الصرف', 'مسائل ختامية'],
  [1456, 1476, 'العدد', ''],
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
.n{width:34px;text-align:center;color:#1d4e3e;font-weight:700}
.box{display:inline-block;width:13px;height:13px;border:1.4px solid #1d4e3e;border-radius:3px;vertical-align:-2px;margin-inline-start:16px;margin-inline-end:5px}
.q{margin:8px 0 4px;font-weight:700}.opt{margin:2px 18px 6px}.line{display:inline-block;border-bottom:1px dotted #777;min-width:180px}
ul{margin:4px 0;padding-inline-start:20px}.end{text-align:center;color:#a8792a;margin-top:18px;font-size:12pt}
.note{background:#f4efe2;border-inline-start:4px solid #a8792a;padding:6px 10px;margin:8px 0}`;
let rows = '';
LESSONS.forEach((l, i) => {
  if (l[3]) rows += `<tr><td class="part" colspan="2">${l[3]}</td></tr>`;
  rows += `<tr><td class="n">${ar(i + 1)}</td><td>${l[2]}</td></tr>`;
});
rows += `<tr><td class="n">${ar(LESSONS.length + 1)}</td><td><b>التقويم الشامل</b></td></tr>`;
const html = `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><style>${css}</style><body>
<h1>شذور الذهب في معرفة كلام العرب</h1>
<div class="sub">لابن هشام الأنصاري (ت ٧٦١هـ) — خطة العمل للمراجعة والاعتماد</div>
<div class="note">الدرس الأول مرفق مع هذه الخطة (العرض التفاعلي والمذكرات) ليُحكم على الطريقة قبل إكمال الكتاب.</div>
<h2>أولًا: ما سيُنجز</h2>
<ul>
<li><b>عرض تفاعلي لكل درس</b> بالترتيب المعتمد: الأهداف، نص المتن مشكولًا تشكيلًا تامًّا، الشرح والشواهد المعربة (جدول: الكلمة، نوعها، إعرابها)، <b>التشجير</b>، ثم التقويم التفاعلي ونموذج الإجابة.</li>
<li><b>مذكرة الطالب لكل درس:</b> PDF وWord وPowerPoint، محلولة وغير محلولة، ومذكرة مجمّعة للكتاب كاملًا.</li>
<li><b>تقويم شامل</b>، وصفحة الكتاب، وصورة تعريفية، ويُرفع الكتاب كاملًا إلى <b>موقع المكتبة العلمية</b>.</li>
</ul>
<h2>ثانيًا: المصادر</h2>
<table><tr><th style="width:110px">الغرض</th><th>المصدر</th></tr>
<tr><td>نص المتن</td><td>متن الشذور (طبعة مصطفى البابي الحلبي)، مقابَلًا بالمتن داخل شرح المؤلف، ومضبوطًا بالشكل على طبعة الشيخ محمد محيي الدين عبد الحميد.</td></tr>
<tr><td>الشرح</td><td><b>شرح شذور الذهب لابن هشام نفسه</b> (تحقيق عبد الغني الدقر) مبسّطًا للطالب، كما صُنع في قطر الندى؛ <b>أو الشرح الذي يحدده الشيخ</b> (السؤال الأول).</td></tr>
<tr><td>الشواهد</td><td>الآيات صورًا بالرسم العثماني بالسورة والرقم، والأحاديث بمصدرها ورقمها، والشعر الذي سمّى المؤلف قائله، وتُعرب كلمات موضع الشاهد في جدول.</td></tr></table>
<h2>ثالثًا: تقسيم الدروس المقترح (${ar(LESSONS.length)} درسًا + التقويم الشامل)</h2>
<table><tr><th class="n">الدرس</th><th>العنوان</th></tr>${rows}</table>
<p style="font-size:9.5pt;color:#555">بُني التقسيم على أبواب المتن وحجم كلام المؤلف في شرحه عليها: قُسم الطويل (البناء، وإضمار «أن»، وعمل الفعل) وضُمّ القصير إلى ما يناسبه.</p>
<h2>رابعًا: أسئلة للشيخ</h2>
<div class="q">١) الشرح المعتمد:</div>
<div class="opt"><span class="box"></span>شرح المؤلف نفسه (كالدرس الأول) <span class="box"></span>غيره: <span class="line"></span></div>
<div class="opt" style="font-size:9.5pt">إن اختير شرح آخر فأرسلوا نسخته PDF ليكون الشرح منه.</div>
<div class="q">٢) تقسيم الدروس (${ar(LESSONS.length)} درسًا):</div>
<div class="opt"><span class="box"></span>مناسب <span class="box"></span>يُدمج إلى نحو ٢٥ درسًا <span class="box"></span>يُعدَّل: <span class="line" style="min-width:220px"></span></div>
<div class="q">٣) مسائل الخلاف ولغات القبائل (البصريون والكوفيون، الحجاز وتميم...):</div>
<div class="opt"><span class="box"></span>تُذكر كما في المتن <span class="box"></span>تُختصر إلى الراجح</div>
<div class="q">٤) الشواهد الشعرية:</div>
<div class="opt"><span class="box"></span>تُذكر مع قائلها <span class="box"></span>يُكتفى بالقرآن والسنة وكلام العرب المنثور</div>
<div class="q">٥) المستوى:</div>
<div class="opt"><span class="box"></span>متوسط (بعد قطر الندى) <span class="box"></span>مبتدئ <span class="box"></span>المرحلة/العمر: <span class="line"></span></div>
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
