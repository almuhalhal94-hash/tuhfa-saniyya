// خطة «مثلث قطرب» للاعتماد: node qutrub/plan.js OUT.pdf
const path = require('path');
const F = path.join(__dirname, '../fonts/');
const ar = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
// [العنوان، حروف المعجم في نسخة الناظم، القسم]
const LESSONS = [
  ['المقدمة (قطرب والمثلث والناظم)، والمطلع، والغَمْر والسَّلام والكَلام', 'أ ب ت', 'المقدمة والمقطوعات على حروف المعجم'],
  ['الحَرَّة، والحَلْم، والسَّبْت', 'ث ج ح', ''],
  ['السَّهام، والدَّعْوة، والشَّرْب', 'خ د ذ', ''],
  ['الخَرْق، واللَّحا، والقَسْط', 'ر ز ط', ''],
  ['العَرْف، واللَّمَّة، والمَسْك', 'ظ ك ل', ''],
  ['الحَجْر، والسَّقْط، والصَّرَّة', 'م ن ص', ''],
  ['الكَلا، والجَدّ، والجَوار', 'ض ع غ', ''],
  ['عَمَرَتْ، والحَمام، والمَلا', '— ق س', ''],
  ['الشَّكْل، والرَّقاق، والقَمَّة', 'ش هـ و', ''],
  ['الصَّلّ، والطَّلا، واللَّقا', 'لا ي ✦', ''],
  ['الرَّشا، والزَّجاج، والمَنَّة، والأَمَّة', '✦ ✦ ✦ ف', ''],
  ['القَرا، والظَّلْم، والقَطْر، وخاتمة الناظم وخاتمة ابن زريق', '✦ ✦ ✦', 'الزيادات والخاتمة'],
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
  if (l[2]) rows += `<tr><td class="part" colspan="3">${l[2]}</td></tr>`;
  rows += `<tr><td class="n">${ar(i + 1)}</td><td>${l[0]}</td><td class="ab">${l[1]}</td></tr>`;
});
rows += `<tr><td class="n">${ar(LESSONS.length + 1)}</td><td><b>التقويم الشامل</b></td><td class="ab">الكل</td></tr>`;
const html = `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><style>${css}</style><body>
<h1>نظم مثلث قطرب</h1>
<div class="sub">لسديد الدين عبد الوهاب بن الحسن المهلبي البهنسي (ت ٦٨٥هـ) — خطة العمل للمراجعة والاعتماد</div>
<div class="note">الدرس الأول جاهز مرفقًا مع هذه الخطة (العرض التفاعلي والمذكرات) ليُحكم على الطريقة قبل إكمال الكتاب.</div>
<h2>أولًا: ما سيُنجز</h2>
<ul>
<li><b>عرض تفاعلي لكل درس</b> بالترتيب المعتمد: الأهداف، نص المنظومة مشكولًا، الشرح والمعاني (لكل كلمة بطاقات ثلاث: بالفتح، بالكسر، بالضم، مع بيت ابن زريق)، الشواهد من القرآن والسنة، <b>التشجير</b>، ثم التقويم التفاعلي ونموذج الإجابة.</li>
<li><b>مذكرة الطالب لكل درس:</b> PDF وWord وPowerPoint، محلولة وغير محلولة، ومذكرة مجمّعة للكتاب كاملًا.</li>
<li><b>تقويم شامل</b>، وصفحة الكتاب، وصورة تعريفية، ويُرفع كل ذلك إلى <b>موقع المكتبة العلمية</b> (بلا حزم مضغوطة).</li>
</ul>
<h2>ثانيًا: المصادر</h2>
<table><tr><th style="width:110px">الغرض</th><th>المصدر</th></tr>
<tr><td>نص المنظومة</td><td>النسخة المشكولة التي أرسلها المعلم (نظم مثلث قطرب مع شرح ابن زريق المنظوم)، مقابَلةً بشرح الناظم نفسه «المثلثات اللغوية» بتحقيق د. جميل عبد الله عويضة (١٤٢٨هـ). الأخطاء الطباعية تُصحَّح، وفروق النسختين في الحاشية تحت النص.</td></tr>
<tr><td>الشرح</td><td>معاني الكلمات من <b>شرح الناظم نفسه</b>، ومعه <b>بيت ابن زريق</b> الذي يلخص الحركات الثلاث لكل كلمة.</td></tr>
<tr><td>الشواهد</td><td>الآيات صورًا بالرسم العثماني من مصدرها بالسورة والرقم، والأحاديث بمصدرها ورقمها من الصحيحين ونحوهما، حيث وردت الكلمة أو أصلها.</td></tr></table>
<h2>ثالثًا: تقسيم الدروس المقترح (${ar(LESSONS.length)} درسًا + التقويم الشامل)</h2>
<table><tr><th class="n">الدرس</th><th>الكلمات المثلثة (بصورة الفتح)</th><th class="ab">الحروف</th></tr>${rows}</table>
<p style="font-size:9.5pt;color:#555">٣٧ كلمة مثلثة، بمعدل ثلاث كلمات للدرس، على ترتيب نسخة المعلم. <b>✦</b> = مقطوعة من الزيادات ليست في شرح الناظم (اللَّقا، الرَّشا، الزَّجاج، المَنَّة، القَرا، الظَّلْم، القَطْر)، و«عَمَرَتْ» مقطوعة بلا حرف في نسخة الناظم.</p>
<h2>رابعًا: أسئلة للشيخ</h2>
<div class="q">١) الشرح المعتمد:</div>
<div class="opt"><span class="box"></span>شرح الناظم مع بيت ابن زريق (كالدرس الأول) <span class="box"></span>غيره: <span class="line"></span></div>
<div class="q">٢) أبيات ابن زريق المنظومة:</div>
<div class="opt"><span class="box"></span>في الشرح عند كل كلمة (كالدرس الأول) <span class="box"></span>تُضاف إلى نص المنظومة بعد كل مقطوعة</div>
<div class="q">٣) المقطوعات السبع الزائدة (✦):</div>
<div class="opt"><span class="box"></span>تُدرس مع التنبيه على أنها زيادة <span class="box"></span>تُترك ويُقتصر على نظم البهنسي (فتصير الدروس ١١)</div>
<div class="q">٤) الشواهد الشعرية التي في شرح الناظم:</div>
<div class="opt"><span class="box"></span>تُذكر مع قائلها <span class="box"></span>يُكتفى بالقرآن والسنة (كالدرس الأول)</div>
<div class="q">٥) تقسيم الدروس (${ar(LESSONS.length)} درسًا):</div>
<div class="opt"><span class="box"></span>مناسب <span class="box"></span>يُعدَّل: <span class="line" style="min-width:220px"></span></div>
<div class="q">٦) المستوى:</div>
<div class="opt"><span class="box"></span>مبتدئ في طلب العلم <span class="box"></span>متوسط <span class="box"></span>المرحلة/العمر: <span class="line"></span></div>
<div class="q">٧) ملاحظات أخرى:</div>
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
