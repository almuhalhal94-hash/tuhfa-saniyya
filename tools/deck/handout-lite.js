// المذكرة الميسّرة (A4): خلاصة الدرس للطالب بلا تكثيف، من بيانات العرض + ملف lite/NN.js
// الاستخدام: node handout-lite.js <رقم الدرس> [mid]  (mid = النموذج المتوسط)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { AR, esc, md, ayah, FONTS, BRANCH, LETTERS } = require('./handout');

const KIND = (t) => (/^فعل/.test(t) ? 'v' : /^حرف/.test(t) ? 'h' : 'n');

function body(L, S, mid) {
  const sec = (n, t, sub, html, cls = '') =>
    `<section class="sec ${cls}"><h2><span class="num">${n}</span><span class="t">${t}</span>${sub ? `<small>${sub}</small>` : ''}</h2>${html}</section>`;
  const out = [];

  out.push(`<header class="cover"><div class="top"><span class="book">التحفة السنية · ${esc(L.part)}</span><span class="no">الدرس ${AR(L.no)}</span></div>
    <h1>${esc(L.title)}</h1>
    <div class="goals"><b>في هذا الدرس:</b>${S.goals.map((g) => `<span>${esc(g)}</span>`).join('')}</div>
    <div class="meta"><span>الاسم:</span><span>الصف:</span></div></header>`);

  out.push(sec('١', 'اقرأ المتن', '', `<div class="matn">${L.matn.map((p) => `<p>${md(p)}</p>`).join('')}</div>`, 'keep'));

  // افهم
  const k = S.kalam;
  let u = `<div class="box keep"><div class="def">${esc(k.def)}</div>
    <div class="chips4">${k.parts.map((p, i) => `<div class="c4"><span class="i">${AR(i + 1)}</span><b>${esc(p.h)}</b><small>${esc(p.p)}</small></div>`).join('')}</div>
    <div class="check">${k.check.map((c) => `<span class="${c.ok ? 'ok' : 'no'}">${c.ok ? '✓' : '✗'} ${esc(c.s)} <small>(${esc(c.why)})</small></span>`).join('')}</div></div>`;
  u += `<h3>أقسام الكلمة ثلاثة</h3><div class="kinds keep">${S.kinds.map((x, i) =>
    `<div class="kind k${['n', 'v', 'h'][i]}"><b>${esc(x.h)}</b><p>${esc(x.p)}</p><span>${esc(x.ex)}</span></div>`).join('')}</div>`;
  u += `<h3>كيف أعرف نوع الكلمة؟ بالعلامات</h3><div class="signs keep">${S.signs.map((g, i) =>
    `<div class="sg s${['n', 'v', 'h'][i]}"><div class="sgh">${esc(g.h)}<span>${g.n}</span></div><ul>${g.items.map((it) =>
      `<li><b>${esc(it[0])}</b><span>${esc(it[1])}</span></li>`).join('')}</ul></div>`).join('')}</div>`;
  u += `<div class="alert keep"><b class="tag">انتبه</b><ul>${S.notes.map((n) => `<li>${md(n)}</li>`).join('')}</ul></div>`;
  u += S.extra.cards
    ? `<h3>${esc(S.extra.h)}</h3><div class="tan keep">${S.extra.cards.map((x) => `<div><b>${esc(x[0])}</b><small>${esc(x[1])}</small><span>${esc(x[2])}</span></div>`).join('')}</div>`
    : `<div class="extra keep"><b>${esc(S.extra.h)}:</b>${S.extra.items.map((x) => `<span><i>${esc(x[0])}</i> ${esc(x[1])}</span>`).join('')}</div>`;
  out.push(sec('٢', 'افهم', 'خلاصة الدرس', u));

  // تأمّل الشواهد: الآية ثم نوع كل كلمة وعلامتها
  const ex = S.examples.map((i) => L.examples[i]).map((e) => {
    let head;
    if (e.quran) { const a = ayah(e.quran, e.words); head = `<span class="q">﴿${a.text}﴾</span><span class="ref">[${a.label}]</span>`; }
    else if (e.hadith) head = `<span class="hd">قال ﷺ: «${esc(e.hadith)}»</span><span class="ref">${esc(e.src)}</span>`;
    else head = `<span class="hd">${esc(e.poem.join(' ... '))}</span><span class="ref">${esc(e.poet)}</span>`;
    return `<div class="ex">${head}<div class="words">${e.rows.map((r) =>
      `<span class="w w${KIND(r[1])}"><b>${esc(r[0])}</b><small>${esc(r[1])}</small></span>`).join('')}</div>${mid
      ? `<div class="irb">${e.rows.map((r) => `<p><b>${esc(r[0])}:</b> ${esc(r[2])}</p>`).join('')}</div>` : ''}</div>`;
  }).join('');
  out.push(sec('٣', 'تأمّل الشواهد', '<span class="lg"><i class="wn"></i>اسم <i class="wv"></i>فعل <i class="wh"></i>حرف</span>', `<div class="exs${mid ? ' one' : ''}">${ex}</div>`));

  // الخريطة
  const map = `<div class="map"><div class="root">${esc(L.map.t)}</div><div class="br">${L.map.c.map((b, i) =>
    `<div class="b" style="--c:${BRANCH[i % BRANCH.length]}"><b>${esc(b.t)}</b>${b.c.map((l) => `<span>${esc(l.t)}${mid ? `<small>${esc(l.d)}</small>` : ''}</span>`).join('')}</div>`).join('')}</div></div>`;
  out.push(sec('٤', 'تذكّر', 'الدرس في نظرة واحدة', map, 'keep'));

  // طبّق
  const ans = [];
  const qs = S.quiz.map((q, n) => {
    let b = '';
    if (q.ayah) { const a = ayah(q.ayah.ref, q.ayah.words); b += `<div class="qa"><span class="q">﴿${a.text}﴾</span><span class="ref">[${a.label}]</span></div>`; }
    if (q.type === 'mcq') {
      b += `<div class="opts">${q.opts.map((o, i) => `<span><i>${LETTERS[i]}</i>${esc(o)}</span>`).join('')}</div>`;
      ans.push(`(${LETTERS[q.a]}) ${esc(q.opts[q.a])}`);
    } else if (q.type === 'tf') {
      b += `<ul class="tf">${q.items.map((it) => `<li><span>(&emsp;&ensp;)</span>${esc(it.s)}</li>`).join('')}</ul>`;
      ans.push(q.items.map((it) => (it.ok ? '✓' : `✗ ${esc(it.fix)}`)).join('<br>'));
    } else if (q.type === 'irab') {
      b += `<div class="lines"><span></span><span></span><span></span></div>`;
      ans.push(md(q.a));
    } else if (q.type === 'sort') {
      b += `<table class="sort"><thead><tr><th>الكلمة</th><th>اسم</th><th>فعل</th><th>حرف</th><th>العلامة</th></tr></thead><tbody>${q.words.map((w) =>
        `<tr><td class="sw">${esc(w[0])}</td><td></td><td></td><td></td><td class="l"></td></tr>`).join('')}</tbody></table>`;
      ans.push(q.words.map((w) => `<b>${esc(w[0])}:</b> ${['اسم', 'فعل', 'حرف'][w[1]]} (${esc(w[2])})`).join('، '));
    }
    return `<div class="qq keep"><p class="qt"><span class="qn">${AR(n + 1)}</span>${esc(q.q)}</p>${b}</div>`;
  }).join('');
  out.push(sec('٥', 'طبّق', 'أسئلة قصيرة', `<div class="quiz">${qs}</div>`));

  out.push(`<section class="key"><h2><span class="num">✓</span><span class="t">الإجابات</span><small>للمراجعة بعد الحل</small></h2><ol>${ans.map((a) => `<li>${a}</li>`).join('')}</ol>
    <div class="foot">نسأل اللهَ أن يجعله خالصًا لوجهه الكريم</div></section>`);
  return out.join('');
}

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
@page{size:A4;margin:12mm 13mm 14mm}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:Tajawal;font-size:11.5pt;line-height:1.7;color:#1f2a24;direction:rtl}
b{font-weight:800}
.keep,.ex,.qq,li{break-inside:avoid}
.cover{background:#053524;color:#fff;border-radius:5mm;padding:5mm 7mm;margin-bottom:6mm;background-image:radial-gradient(circle at 8% 120%,rgba(233,180,76,.35) 0 22mm,transparent 22.2mm)}
.cover .top{display:flex;justify-content:space-between;font-size:9.5pt;font-weight:700;color:#e9b44c}
.cover .no{background:#e9b44c;color:#053524;border-radius:10mm;padding:0 4mm}
.cover h1{font-family:Ruqaa;font-weight:400;font-size:32pt;line-height:1.5;color:#fff2c8}
.goals{display:flex;flex-wrap:wrap;gap:1.5mm 2mm;align-items:center;font-size:9.5pt}
.goals span{background:rgba(255,255,255,.12);border-radius:10mm;padding:0 3mm}.goals span::before{content:'◆ ';color:#e9b44c}
.meta{display:flex;gap:8mm;margin-top:3mm;font-size:9.5pt}.meta span{flex:1;border-bottom:1px solid rgba(255,255,255,.45)}
.sec{margin-bottom:6mm}
.sec>h2{display:flex;align-items:center;gap:2.5mm;margin-bottom:3mm;break-after:avoid}
.sec>h2 .num,.key h2 .num{width:9mm;height:9mm;border-radius:50%;display:grid;place-items:center;background:#e9b44c;color:#053524;font-weight:800;font-size:12pt}
.sec>h2 .t,.key h2 .t{font-family:Ruqaa;font-weight:400;font-size:19pt;color:#053524}
.sec>h2 small,.key h2 small{margin-inline-start:auto;font-size:9pt;color:#5f6f66;font-weight:700}
.sec>h2::after{content:'';flex:0}
h3{font-size:12.5pt;color:#0a6e4b;margin:4mm 0 2mm;break-after:avoid}
h3::before{content:'';display:inline-block;width:2.5mm;height:2.5mm;border-radius:50%;background:#e9b44c;margin-inline-end:2mm}
.matn{font-family:Amiri;font-size:14pt;line-height:2.05;background:#fffaf0;border:1px solid #ecdcb0;border-right:4px solid #b8862b;border-radius:3mm;padding:3mm 6mm}
.matn b{color:#0a6e4b}
.box{border:1.5px solid #cfe3d8;border-radius:4mm;padding:4mm;text-align:center}
.def{font-family:Amiri;font-weight:700;font-size:16pt;color:#053524}
.chips4{display:grid;grid-template-columns:repeat(4,1fr);gap:2.5mm;margin:3mm 0}
.c4{background:#e7f3ee;border-radius:3mm;padding:2mm;display:flex;flex-direction:column;line-height:1.35;position:relative}
.c4 b{color:#0a6e4b;font-size:12.5pt}.c4 small{font-size:9.5pt;color:#40514a}
.c4 .i{position:absolute;top:1mm;right:2mm;font-size:8pt;font-weight:800;color:#b8862b}
.check{display:flex;justify-content:center;gap:3mm;flex-wrap:wrap}
.check span{border-radius:10mm;padding:.5mm 4mm;font-weight:700;font-size:10.5pt}
.check small{font-weight:400;font-size:9pt}
.check .ok{background:#e3f4ea;color:#1e8e4f}.check .no{background:#fbe9e7;color:#c0392b}
.kinds{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm}
.kind{border-radius:3mm;padding:2.5mm 3.5mm;border-top:4px solid var(--k);background:color-mix(in srgb,var(--k) 7%,#fff)}
.kind b{font-size:14pt;color:var(--k)}.kind p{font-size:10pt}.kind span{font-family:Amiri;font-weight:700;font-size:12pt}
.kn,.wn{--k:#0a6e4b}.kv,.wv{--k:#1f6f8b}.kh,.wh{--k:#a8741a}
.signs{display:grid;grid-template-columns:1.25fr 1fr;gap:3mm}
.sg{border:1.5px solid var(--k);border-radius:3mm;overflow:hidden}
.sg.sn{--k:#0a6e4b}.sg.sv{--k:#1f6f8b}.sg.sh{--k:#a8741a;grid-column:1/-1}
.sg .sgh{background:var(--k);color:#fff;font-weight:800;padding:1mm 3.5mm;display:flex;justify-content:space-between}
.sg .sgh span{background:#fff;color:var(--k);border-radius:50%;width:6mm;height:6mm;display:grid;place-items:center;font-size:9.5pt;margin-top:.5mm}
.sg ul{list-style:none;padding:1.5mm 3.5mm}
.sg li{display:flex;justify-content:space-between;gap:3mm;padding:.8mm 0;border-bottom:1px dashed #dde5e1;font-size:10.5pt}
.sg li:last-child{border:0}.sg li b{color:var(--k);white-space:nowrap}.sg li span{font-family:Amiri;font-weight:700;text-align:left}
.sg.sh ul li{justify-content:flex-start}
.alert{margin-top:3mm;background:#fdf3dc;border-radius:3mm;padding:2.5mm 4mm;display:flex;gap:3mm;align-items:flex-start}
.alert .tag{background:#c0392b;color:#fff;border-radius:2mm;padding:0 2.5mm;font-size:10pt;flex:none;margin-top:.8mm}
.alert ul{padding-right:4mm;font-size:10.5pt}
.extra{margin-top:2.5mm;display:flex;gap:3mm;flex-wrap:wrap;align-items:center;font-size:10pt;color:#40514a;border:1px dashed #b9c4bd;border-radius:3mm;padding:1.5mm 4mm}
.extra i{font-style:normal;font-weight:800;color:#5b4a8b}
.lg{display:flex;gap:2mm;align-items:center}.lg i{width:3mm;height:3mm;border-radius:1mm;background:var(--k);display:inline-block}
.exs{display:grid;grid-template-columns:1fr 1fr;gap:3mm}
.ex{border:1.5px solid #e2e8e5;border-radius:3.5mm;padding:2.5mm 3mm;display:flex;flex-direction:column;align-items:center;text-align:center}
.ex:last-child:nth-child(odd){grid-column:1/-1}
.q{font-family:Hafs;font-size:18pt;line-height:1.9;color:#053524}
.hd{font-family:Amiri;font-weight:700;font-size:15pt;color:#053524}
.ref{font-size:8.5pt;color:#a8741a;font-weight:700}
.words{display:flex;flex-wrap:wrap;justify-content:center;gap:1.5mm;margin-top:2mm}
.w{display:flex;flex-direction:column;align-items:center;border-radius:2.5mm;padding:.5mm 2.5mm;background:color-mix(in srgb,var(--k) 9%,#fff);border-bottom:2.5px solid var(--k);line-height:1.4}
.w b{font-family:Amiri;font-size:13pt;color:var(--k)}.w small{font-size:8.5pt;color:#40514a;font-weight:700}
.map{border:1.5px solid #e2e8e5;border-radius:4mm;padding:4mm}
.map .root{width:max-content;margin:0 auto 3mm;background:#053524;color:#fff2c8;font-family:Ruqaa;font-size:18pt;padding:0 9mm;border-radius:10mm}
.map .br{display:grid;grid-template-columns:repeat(5,1fr);gap:2mm}
.map .b{display:flex;flex-direction:column;gap:1mm;align-items:stretch;text-align:center}
.map .b b{background:var(--c);color:#fff;border-radius:2mm;padding:.5mm;font-size:10.5pt}
.map .b span{border:1.3px solid color-mix(in srgb,var(--c) 45%,#fff);border-radius:2mm;font-size:9.5pt;padding:.3mm 1mm;line-height:1.4}
.quiz{display:grid;gap:4.5mm}
.qt{font-weight:800;display:flex;gap:2mm;align-items:center;margin-bottom:1.5mm}
.qn{width:7mm;height:7mm;border-radius:2mm;background:#0a6e4b;color:#fff;display:grid;place-items:center;font-size:10pt;flex:none}
.qa{display:flex;flex-direction:column;align-items:center}
.opts{display:flex;gap:3mm;flex-wrap:wrap;padding-right:9mm}
.opts span{display:flex;gap:2mm;align-items:center;border:1.3px solid #cfe3d8;border-radius:10mm;padding:.5mm 4mm .5mm 1.5mm}
.opts i{font-style:normal;width:5.5mm;height:5.5mm;border-radius:50%;border:1.3px solid #0a6e4b;display:grid;place-items:center;font-size:8.5pt;font-weight:800;color:#0a6e4b}
.tf{list-style:none;padding-right:9mm;display:grid;gap:1mm}.tf span{font-weight:800;margin-inline-end:2mm}
table.sort{width:calc(100% - 9mm);margin-right:9mm;border-collapse:collapse;font-size:10.5pt}
.sort th{background:#e7f3ee;color:#053524;padding:1mm}.sort td{border:1px solid #cfe3d8;height:8mm;text-align:center}
.sort th:nth-child(n+2):nth-child(-n+4),.sort td:nth-child(n+2):nth-child(-n+4){width:14mm}
.sort td.sw{font-family:Amiri;font-weight:700;font-size:13pt;width:26mm}
.tan{display:grid;grid-template-columns:repeat(4,1fr);gap:2.5mm}
.tan div{border:1.3px solid #d9d2ea;background:#f6f3fb;border-radius:3mm;padding:2mm 2.5mm;display:flex;flex-direction:column;line-height:1.45}
.tan b{color:#5b4a8b}.tan small{font-size:9pt;color:#40514a}.tan span{font-family:Amiri;font-weight:700;font-size:12pt;margin-top:auto}
.exs.one{grid-template-columns:1fr}
.irb{width:100%;text-align:right;margin-top:2mm;border-top:1px dashed #dde5e1;padding-top:1.5mm;font-size:9.6pt;line-height:1.6;columns:2;column-gap:6mm;column-rule:1px solid #eef1ef}
.irb p{break-inside:avoid}.irb b{font-family:Amiri;font-size:11pt;color:#053524}
.map .b span small{display:block;font-size:8pt;color:#5f6f66;line-height:1.3}
.lines{padding-right:9mm}.lines span{display:block;border-bottom:1px dashed #9aa;height:8mm}
.key{break-inside:avoid;margin-top:6mm;border-top:2px dashed #b9c4bd;padding-top:4mm;position:relative}
.key::before{content:"✂ قصّ هنا";position:absolute;top:-3.2mm;left:6mm;background:#fff;padding:0 2mm;font-size:8.5pt;color:#8a958f}
.key ol{list-style:arabic-indic;font-size:10.5pt}
.key h2{display:flex;align-items:center;gap:2.5mm;margin-bottom:3mm}
.key ol{padding-right:6mm;display:grid;gap:2mm}
.foot{text-align:center;color:#a8741a;font-family:Amiri;font-weight:700;margin-top:8mm}
`;

(async () => {
  const no = String(process.argv[2] || 1).padStart(2, '0');
  const L = require(path.join(__dirname, 'lessons', no + '.js'));
  const mid = process.argv[3] === 'mid';
  const base = require(path.join(__dirname, 'lite', no + '.js'));
  const S = mid ? { ...base, ...base.mid } : base;
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>${FONTS}${CSS}</style></head><body>${body(L, S, mid)}</body></html>`;
  const outDir = path.resolve(__dirname, '../../التحفة-السنية/مذكرات/نماذج');
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const file = path.join(outDir, `${mid ? 'النموذج المتوسط' : 'النموذج الميسّر'} - الدرس ${AR(L.no)}.pdf`);
  await page.pdf({ path: file, format: 'A4', preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: '<div style="width:100%;font-size:8px;color:#888;text-align:center;font-family:sans-serif"><span class="pageNumber"></span> / <span class="totalPages"></span></div>' });
  await browser.close();
  console.log(file);
})();
