const fs=require('fs');const path=require('path');
const F='/home/claude/tuhfa-saniyya/tools/deck/fonts/';
const {NAZM,HEADS,VARIANTS}=require('/home/claude/tuhfa-saniyya/tools/deck/imriti/nazm.js');
const ar=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const LESSONS=[
 [1,12,'مقدمة الناظم، وتعريف أصول الفقه باعتبار مفردَيه'],
 [13,20,'الأحكام الشرعية: الواجب والمندوب والمباح والمكروه والحرام والصحيح والفاسد'],
 [21,32,'العلم والجهل، والضروري والمكتسب، والظن والشك'],
 [33,42,'تعريف أصول الفقه لقبًا، وأبوابه'],
 [43,54,'أقسام الكلام، والحقيقة والمجاز'],
 [55,62,'الأمر'],
 [63,70,'النهي، ومن يدخل في الخطاب'],
 [71,78,'العام وألفاظه'],
 [79,87,'الخاص والتخصيص، والاستثناء وشروطه'],
 [88,93,'المطلق والمقيد، وتخصيص الأدلة بعضها ببعض'],
 [94,102,'المجمل والمبيَّن، والنص والظاهر والمؤوَّل'],
 [103,110,'أفعال النبي ﷺ وإقراره'],
 [111,121,'النسخ'],
 [122,130,'التعارض بين الأدلة والترجيح'],
 [131,141,'الإجماع، وقول الصحابي'],
 [142,155,'الأخبار: المتواتر والآحاد، والمرسل والمسند، وصيغ الأداء'],
 [156,166,'القياس وأقسامه: العلة والدلالة والشبه'],
 [167,173,'شروط أركان القياس'],
 [174,187,'الحظر والإباحة والاستصحاب، وترتيب الأدلة'],
 [188,200,'المفتي والمستفتي، والتقليد'],
 [201,211,'الاجتهاد، وخاتمة النظم'],
];
module.exports={LESSONS};
const css=`@font-face{font-family:Taj;src:url(file://${F}Tajawal-Regular.ttf)}@font-face{font-family:Taj;font-weight:700;src:url(file://${F}Tajawal-Bold.ttf)}@font-face{font-family:Taj;font-weight:800;src:url(file://${F}Tajawal-ExtraBold.ttf)}@font-face{font-family:Amiri;src:url(file://${F}Amiri-Regular.ttf)}@font-face{font-family:Amiri;font-weight:700;src:url(file://${F}Amiri-Bold.ttf)}
@page{size:A4;margin:11mm 13mm 10mm}*{box-sizing:border-box}body{font-family:Taj;direction:rtl;color:#1e2b26;font-size:10pt;line-height:1.5;margin:0}
h1{font-family:Taj;font-weight:800;color:#1d4e3e;text-align:center;font-size:24pt;margin:0}
.sub{text-align:center;color:#a8792a;font-size:11pt;margin:2px 0 14px}
h2{color:#1d4e3e;font-size:14pt;border-bottom:1.5px solid #e2d3ae;padding-bottom:3px;margin:11px 0 6px;break-after:avoid}
table{width:100%;border-collapse:collapse;font-size:10pt;break-inside:auto}th{background:#1d4e3e;color:#fff;padding:5px 8px;text-align:right}
td{border:1px solid #e2d3ae;padding:2.5px 8px;vertical-align:top}tr:nth-child(even) td{background:#fbf7ee}tr{break-inside:avoid}
.n{width:34px;text-align:center;color:#1d4e3e;font-weight:700}.ab{width:80px;text-align:center;white-space:nowrap}
.v{font-family:Amiri;font-size:12pt}.box{display:inline-block;width:13px;height:13px;border:1.4px solid #1d4e3e;border-radius:3px;vertical-align:-2px;margin-inline-start:16px;margin-inline-end:5px}
.q{margin:8px 0 4px;font-weight:700}.opt{margin:2px 18px 6px}.line{display:inline-block;border-bottom:1px dotted #777;min-width:180px}
ul{margin:4px 0;padding-inline-start:20px}.end{text-align:center;color:#a8792a;margin-top:22px;font-family:Amiri;font-size:13pt}
.note{background:#f4efe2;border-inline-start:4px solid #a8792a;padding:6px 10px;margin:8px 0;font-size:10pt}`;
const total=LESSONS.reduce((a,l)=>a+l[1]-l[0]+1,0); if(total!==211) throw 'sum '+total;
const pick=[21,31,74,99,104,144,153,204];
const V=VARIANTS.filter(v=>pick.includes(v.b));
const html=`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><style>${css}</style><body>
<h1>نظم الورقات للعمريطي</h1>
<div class="sub">«تسهيل الطرقات في نظم الورقات» في أصول الفقه — خطة العمل للمراجعة والاعتماد قبل البدء</div>
<div class="note">هذا مشروع مستقل عن «الورقات» النثري للجويني؛ مادته نظمُ العمريطي وحده (٢١١ بيتًا من بحر الرجز).</div>
<h2>أولًا: ما سيُنجز</h2>
<ul>
<li><b>عرض تفاعلي لكل درس</b> بالترتيب المعتمد: الأهداف، نص المنظومة مشكولًا، الشرح والأمثلة، التشجير (الخريطة الذهنية)، التقويم التفاعلي، نموذج الإجابة.</li>
<li><b>مذكرة الطالب لكل درس:</b> بصيغ <bdi>PDF</bdi> و<bdi>Word</bdi> و<bdi>PowerPoint</bdi>، محلولة وغير محلولة، ومذكرة مجمّعة للمنظومة كاملة.</li>
<li><b>تقويم شامل</b> في آخر المنظومة، و<b>صفحة الكتاب</b> وصورة تعريفية، وحزمة كاملة مضغوطة.</li>
</ul>
<h2>ثانيًا: المصادر</h2>
<table><tr><th style="width:110px">الغرض</th><th>المصدر</th></tr>
<tr><td>نص المنظومة</td><td>طبعة «ضبط وتصحيح الشيخ أحمد بن عمر الحازمي» أصلًا، مقابَلةً بنسخة المستودع في المكتبة الشاملة وبفروق النسخ في حواشي الحازمي، ومشكولة تشكيلًا تامًّا (مرفق «متن نظم الورقات للمراجعة»).</td></tr>
<tr><td>الشرح</td><td><b>يحدده الشيخ</b> (انظر السؤال الأول).</td></tr>
<tr><td>الأمثلة</td><td>الآيات بسورها وأرقامها، والأحاديث بمصدرها ورقمها ودرجتها، ولا يُذكر حديث غير متيقَّن.</td></tr></table>
<h2>ثالثًا: تقسيم الدروس المقترح (٢١١ بيتًا)</h2>
<table><tr><th class="n">الدرس</th><th>العنوان</th><th class="ab">الأبيات</th><th class="ab">عددها</th></tr>
${LESSONS.map((l,i)=>`<tr><td class="n">${ar(i+1)}</td><td>${l[2]}</td><td class="ab">${ar(l[0])}–${ar(l[1])}</td><td class="ab">${ar(l[1]-l[0]+1)}</td></tr>`).join('')}
<tr><td class="n">${ar(22)}</td><td>التقويم الشامل</td><td class="ab">الكل</td><td class="ab">—</td></tr></table>
<p style="font-size:9.5pt;color:#555">بُني التقسيم على أبواب النظم نفسها؛ فكل باب درس، وقُسم البابان الطويلان (أصول الفقه، والخاص) إلى أكثر من درس، وضُمّت الأبواب القصيرة إلى ما يناسبها.</p>
<h2>رابعًا: أسئلة للشيخ قبل البدء</h2>
<div class="q">١) الشرح المعتمد:</div>
<div class="opt"><span class="box"></span>شرح الشيخ ابن عثيمين «شرح نظم الورقات» <span class="box"></span>«لطائف الإشارات» لعبد الحميد قدس <span class="box"></span>غيرهما: <span class="line"></span></div>
<div class="opt" style="font-size:9.5pt">وإن تيسّرت نسخة PDF منه فهي أفضل ليكون الشرح منه حرفيًّا.</div>
<div class="q">٢) تقسيم الدروس (٢١ درسًا + تقويم شامل):</div>
<div class="opt"><span class="box"></span>مناسب <span class="box"></span>يُعدَّل: <span class="line" style="min-width:300px"></span></div>
<div class="q">٣) أهم فروق النسخ في ألفاظ الأبيات (أيّها المعتمد؟):</div>
<table><tr><th class="n">البيت</th><th>القراءة المقترحة</th><th>في نسخة أخرى</th><th class="ab">المعتمد</th></tr>
${V.map(v=>`<tr><td class="n">${ar(v.b)}</td><td class="v">${v.use}</td><td>${v.alt.replace(/\bA\b/g,'نسخة الشاملة').replace(/\(ح\)/g,'(حاشية الحازمي)').replace(/وح\)/g,'وحاشية الحازمي)')}</td><td></td></tr>`).join('')}</table>
<div style="font-size:9.5pt;color:#555;margin-top:4px">وبقية الفروق (${ar(VARIANTS.length)} موضعًا) مثبتة آخر ملف المتن للمراجعة.</div>
<div class="q">٤) الأمثلة: مثال من الكتاب أو السنة لكل قاعدة (بمصدره)؟</div>
<div class="opt"><span class="box"></span>نعم <span class="box"></span>لا، يُكتفى بأمثلة الناظم</div>
<div class="q">٥) المسائل الخلافية (مثل: دلالة الأمر على الفور، وحجية قول الصحابي، والأصل في الأشياء):</div>
<div class="opt"><span class="box"></span>يُذكر الخلاف باختصار مع الراجح <span class="box"></span>يُكتفى بقول الناظم</div>
<div class="q">٦) المستوى:</div>
<div class="opt"><span class="box"></span>مبتدئ في طلب العلم (كالبيقونية) <span class="box"></span>متوسط <span class="box"></span>المرحلة/العمر: <span class="line"></span></div>
<div class="q">٧) ملاحظات أخرى:</div>
<div class="opt"><span class="line" style="min-width:100%"></span><br><span class="line" style="min-width:100%"></span></div>
<div class="end">نسأل الله أن يجعله خالصًا لوجهه الكريم</div>
</body></html>`;
fs.writeFileSync('/tmp/claude-0/s/out/plan.html',html);
