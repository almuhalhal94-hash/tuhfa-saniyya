const fs=require('fs');const F='/home/claude/tuhfa-saniyya/tools/deck/fonts/';
const {NAZM,HEADS,VARIANTS}=require('/home/claude/tuhfa-saniyya/tools/deck/imriti/nazm.js');
const ar=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const css=`@font-face{font-family:Taj;src:url(file://${F}Tajawal-Regular.ttf)}@font-face{font-family:Taj;font-weight:800;src:url(file://${F}Tajawal-ExtraBold.ttf)}@font-face{font-family:Amiri;src:url(file://${F}Amiri-Regular.ttf)}
@page{size:A4;margin:12mm 13mm 12mm}body{font-family:Taj;direction:rtl;color:#1e2b26;margin:0}
h1{font-weight:800;color:#1d4e3e;text-align:center;font-size:21pt;margin:0}.sub{text-align:center;color:#a8792a;font-size:9.5pt;margin:2px 0 8px}
.h{background:#1d4e3e;color:#fff;text-align:center;font-weight:800;font-size:11pt;padding:2px;margin:6px 0 2px;border-radius:4px;break-after:avoid}
.b{display:grid;grid-template-columns:26px 1fr 1fr;align-items:center;border-bottom:1px dashed #e2d3ae;padding:1px 0;break-inside:avoid}
.b .n{color:#a8792a;font-size:8.5pt;text-align:center}.b div{font-family:Amiri;font-size:13.5pt;line-height:1.75}.b .s2{text-align:left;padding-left:6px}
h2{color:#1d4e3e;font-size:13pt;margin:14px 0 6px;border-bottom:1.5px solid #e2d3ae}
table{width:100%;border-collapse:collapse;font-size:9.5pt}th{background:#1d4e3e;color:#fff;padding:3px 6px;text-align:right}td{border:1px solid #e2d3ae;padding:2px 6px}tr{break-inside:avoid}
td.v{font-family:Amiri;font-size:11.5pt}.k{font-size:9pt;color:#555}`;
let rows='';NAZM.forEach((b,i)=>{if(HEADS[i+1])rows+=`<div class="h">${HEADS[i+1]}</div>`;rows+=`<div class="b"><span class="n">${ar(i+1)}</span><div>${b[0]}</div><div class="s2">${b[1]}</div></div>`});
const alt=s=>s.replace(/\bA\b/g,'نسخة الشاملة').replace(/\(ح\)/g,'(حاشية الحازمي)').replace(/وح\)/g,'وحاشية الحازمي)');
const html=`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><style>${css}</style><body>
<h1>نظم الورقات للعمريطي — النص المعتمد للمراجعة</h1>
<div class="sub">«تسهيل الطرقات في نظم الورقات» لشرف الدين يحيى العمريطي — ٢١١ بيتًا — الأصل: متن النظم المطبوع مع شرح الشيخ ابن عثيمين، مقابَلًا بطبعة الحازمي وحواشيها وبنسخة الشاملة</div>
${rows}
<h2>فروق النسخ ومواضع الاختيار</h2>
<p class="k">المثبت في المتن هو نص طبعة شرح ابن عثيمين (العمود الثاني). «حاشية الحازمي»: طبعة الحازمي وما ذكره بقوله «وفي نسخة». «نسخة الشاملة»: نسخة المستودع في المكتبة الشاملة.</p>
<table><tr><th style="width:38px">البيت</th><th>المثبت</th><th>في نسخة أخرى</th></tr>
${VARIANTS.map(v=>`<tr><td style="text-align:center">${ar(v.b)}</td><td class="v">${v.use}</td><td>${alt(v.alt)}</td></tr>`).join('')}</table>
</body></html>`;
fs.writeFileSync('/tmp/claude-0/s/out/matn.html',html);
