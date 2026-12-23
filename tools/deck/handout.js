// مذكرة الطالب (A4 للطباعة) من بيانات الدرس نفسها التي تُبنى منها العروض.
// الاستخدام: node handout.js <رقم الدرس> [النمط: classic|modern|workbook|all]
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const QURAN = require('quran-json/dist/quran.json');

const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
const BRANCH = ['#0a6e4b', '#1f6f8b', '#a8741a', '#8a3b5c', '#5b4a8b', '#2f7d5b', '#9a4f1e'];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function ayah(ref, words) {
  const [s, a] = ref.split(':').map(Number);
  const sura = QURAN[s - 1];
  let text = sura.verses[a - 1].text.replace('۞', '').trim();
  let partial = false;
  if (words) {
    const all = text.split(/\s+/);
    text = all.slice(words[0] - 1, words[1]).join(' ').replace(/[ۖ-ۜ]+$/, '').trim();
    partial = words[0] > 1 || words[1] < all.length;
  }
  return { text, label: `سورة ${sura.name}، ${partial ? 'من ' : ''}الآية ${AR(a)}` };
}

// **غامق** و\n؛ وفي نمط ورقة العمل تتحول الكلمات المفتاحية إلى فراغات يكملها الطالب.
function md(s, blanks) {
  return esc(s).replace(/\*\*(.+?)\*\*/g, (_, w) => {
    if (!blanks) return `<b>${w}</b>`;
    blanks.push(w.replace(/[:：]\s*$/, ''));
    const n = Math.max(5, Math.min(16, w.length));
    return `<i class="bn">${AR(blanks.length)}</i><span class="blank" style="--n:${n}"></span>${/[:：]\s*$/.test(w) ? ':' : ''}`;
  }).replace(/\n/g, '<br>');
}

const font = (f) => `data:font/${f.endsWith('woff2') ? 'woff2' : 'ttf'};base64,` + fs.readFileSync(path.join(__dirname, 'fonts', f)).toString('base64');
const FONTS = `
@font-face{font-family:Tajawal;src:url('${font('Tajawal-Regular.ttf')}');font-weight:400}
@font-face{font-family:Tajawal;src:url('${font('Tajawal-Bold.ttf')}');font-weight:700}
@font-face{font-family:Tajawal;src:url('${font('Tajawal-ExtraBold.ttf')}');font-weight:800}
@font-face{font-family:Amiri;src:url('${font('Amiri-Regular.ttf')}');font-weight:400}
@font-face{font-family:Amiri;src:url('${font('Amiri-Bold.ttf')}');font-weight:700}
@font-face{font-family:Ruqaa;src:url('${font('ArefRuqaa-Bold.ttf')}')}
@font-face{font-family:Hafs;src:url('${font('UthmanicHafs1Ver18.woff2')}')}
@font-face{font-family:"Quran Web";src:url('${font('AmiriQuran-Regular.woff2')}')}
.aya{font-family:"Quran Web",Amiri;font-size:1.08em;font-weight:400;font-synthesis:none;line-height:1.4}`;
// وصل الحروف قبل الطباعة (المصدر tools/site/src/arabic.js): الآية داخل الكلام بخط الآيات كاملة. مواضع خط حفص سليمة فتُترك.
const joinArabic = async (page, skip = '.q,.hafs') => {
  const src = fs.readFileSync(path.join(__dirname, '../site/src/arabic.js'), 'utf8').split('export function watchArabic')[0].replace(/^export /gm, '');
  await page.evaluate(`(() => { ${src}; joinArabic(document.body, ${JSON.stringify(skip)}); })()`);
  await page.evaluate(() => document.fonts.ready);
};

// ---------- المحتوى (مشترك بين الأنماط) ----------
function content(L, style) {
  const wb = style === 'workbook';
  const blanks = wb ? [] : null;
  const out = [];
  const sec = (n, t, sub, body, cls = '') =>
    out.push(`<section class="sec ${cls}"><h2><span class="num">${AR(n)}</span><span class="t">${t}</span>${sub ? `<small>${sub}</small>` : ''}</h2>${body}</section>`);

  // ١. المتن
  sec(1, 'نصّ المتن', 'اقرأ النص بتأنٍّ، وظلّل التعريفات', `<div class="matn">${L.matn.map((p) => `<p>${md(p)}</p>`).join('')}</div>`, 'keep');

  // ٢. الملخص
  const sm = L.summary.map((s) => {
    const col = (i) => BRANCH[((s.colorBase || 0) + (s.oneColor ? 0 : i)) % BRANCH.length];
    let h = `<div class="block"><h3>${esc(s.title)}</h3>`;
    if (s.lead) h += `<p class="lead">${md(s.lead, blanks)}</p>`;
    if (s.def) h += `<div class="def">${md(s.def, blanks)}</div>`;
    if (s.cards) h += `<div class="cards c${s.cols || (s.cards.length === 3 ? 3 : 2)}">${s.cards.map((c, i) =>
      `<div class="card" style="--c:${col(i)}"><h4>${esc(c.h)}</h4><p>${md(c.p, blanks)}</p></div>`).join('')}</div>`;
    if (s.rows) h += `<div class="rows">${s.rows.map((r, i) =>
      `<div class="row" style="--c:${col(i)}"><h4>${esc(r.h)}</h4><p>${md(r.p, blanks)}</p></div>`).join('')}</div>`;
    if (s.note) h += `<div class="note"><b>تنبيه:</b> ${md(s.note, blanks)}</div>`;
    return h + '</div>';
  }).join('');
  sec(2, 'الملخص', wb ? 'أكمل الفراغات المرقّمة بما تعلّمته في الدرس' : 'أهم ما في الدرس في صفحات', sm);

  // ٣. الشواهد المعربة
  const ex = L.examples.map((e) => {
    let head;
    if (e.quran) {
      const a = ayah(e.quran, e.words);
      head = `<div class="shahid quran"><span class="q">﴿${a.text}﴾</span><span class="ref">[${a.label}]</span></div>`;
    } else if (e.hadith) {
      head = `<div class="shahid hadith"><span class="h">قال رسول الله ﷺ: «${esc(e.hadith)}»</span><span class="ref">${esc(e.src)}</span></div>`;
    } else {
      head = `<div class="shahid poem"><span class="bayt"><span>${esc(e.poem[0])}</span><span>${esc(e.poem[1])}</span></span><span class="ref">${esc(e.poet)}</span></div>`;
    }
    const kind = e.quran ? 'قرآن' : e.hadith ? 'حديث' : 'شعر';
    return `<div class="ex"><div class="exhead"><span class="kind">${kind}</span><span class="why">الشاهد: ${esc(e.shahid)}</span></div>${head}
      <table class="irab"><thead><tr><th>الكلمة</th><th>نوعها</th><th>إعرابها</th></tr></thead><tbody>${e.rows.map((r) =>
        `<tr><td class="w">${esc(r[0])}</td><td class="k">${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table></div>`;
  }).join('');
  sec(3, 'الشواهد المعربة', 'من القرآن الكريم والحديث الشريف والشعر', `<div class="exs">${ex}</div>`);

  // ٤. الخريطة الذهنية
  const map = `<div class="map"><div class="root">${esc(L.map.t)}</div><div class="branches">${L.map.c.map((b, i) =>
    `<div class="branch" style="--c:${BRANCH[i % BRANCH.length]}"><div class="bt">${esc(b.t)}</div><ul>${b.c.map((l) =>
      `<li><b>${esc(l.t)}</b>${wb ? '<span class="line"></span>' : `<span>${esc(l.d)}</span>`}</li>`).join('')}</ul></div>`).join('')}</div></div>`;
  sec(4, 'الخريطة الذهنية', wb ? 'اكتب تحت كل فرع مثالًا أو شرحًا مختصرًا' : 'الدرس في نظرة واحدة', map, 'keep');

  // ٥. التقويم
  const answers = [];
  const qs = L.quiz.map((q, n) => {
    const ay = (spec) => { const a = ayah(spec.ref, spec.words); return `<div class="qayah"><span class="q">﴿${a.text}﴾</span><span class="ref">[${a.label}]</span></div>`; };
    let body = '';
    if (q.type === 'mcq') {
      body = (q.ayah ? ay(q.ayah) : '') + `<ol class="opts">${q.opts.map((o, i) => `<li><span class="o">${LETTERS[i]}</span>${esc(o)}</li>`).join('')}</ol>`;
      answers.push(`(${LETTERS[q.a]}) ${esc(q.opts[q.a])}${q.why ? ` — <span class="muted">${esc(q.why)}</span>` : ''}`);
    } else if (q.type === 'tf') {
      body = `<ol class="tf">${q.items.map((it) => `<li><span class="par">(&emsp;&emsp;)</span>${md(it.s)}</li>`).join('')}</ol>`;
      answers.push(q.items.map((it) => `${it.ok ? '✓ صحيحة' : `✗ خاطئة، والصواب: ${md(it.fix)}`}`).join('<br>'));
      q = { ...q, q: 'ضع علامة (✓) أمام العبارة الصحيحة، وعلامة (✗) أمام الخاطئة مع التصويب:' };
    } else if (q.type === 'slots') {
      body = (q.ayah ? ay(q.ayah) : '') + `<div class="slots">${q.slots.map((s) => `<div class="slot"><b>${esc(s.label)}</b><span class="line"></span></div>`).join('')}</div>`;
      answers.push(q.slots.map((s) => `<b>${esc(s.label)}:</b> ${esc(s.a)}`).join('<br>'));
      q = { ...q, q: q.q.replace(/\s*\(اضغط[^)]*\)/, '') };
    } else if (q.type === 'irab') {
      body = q.items.map((it) => `${ay(it.ayah)}<div class="ask">${esc(it.ask)}:</div><div class="lines"><span></span><span></span><span></span></div>`).join('');
      answers.push(q.items.map((it) => md(it.a)).join('<br>'));
    }
    return `<div class="qq"><div class="qh"><span class="qn">${AR(n + 1)}</span><span class="ql">${esc(q.label)}</span></div><p class="qt">${md(q.q)}</p>${body}</div>`;
  }).join('');
  sec(5, 'التقويم', 'أجب عن الأسئلة الآتية', `<div class="quiz">${qs}</div>`);

  // نموذج الإجابة (صفحة منفصلة يمكن عدم طباعتها)
  let key = `<ol class="ans">${answers.map((a) => `<li>${a}</li>`).join('')}</ol>`;
  if (wb) key = `<h3>فراغات الملخص</h3><ol class="blanks-key">${blanks.map((b) => `<li>${esc(b)}</li>`).join('')}</ol><h3>أسئلة التقويم</h3>` + key;
  out.push(`<section class="sec answers"><h2><span class="num">✓</span><span class="t">نموذج الإجابة</span><small>للمراجعة بعد الحل</small></h2>${key}</section>`);
  return out.join('');
}

// ---------- الأنماط ----------
const BASE = `
*{box-sizing:border-box;margin:0;padding:0}
@page{size:A4;margin:14mm 13mm 16mm}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:Tajawal;font-size:10.6pt;line-height:1.75;color:#1f2a24;direction:rtl}
b{font-weight:800}
.sec{margin-bottom:7mm}
.sec>h2{display:flex;align-items:center;gap:3mm;margin-bottom:4mm;break-after:avoid}
.sec>h2 small{font:400 9pt Tajawal;color:#5f6f66;margin-inline-start:auto}
.keep{break-inside:avoid}
.block{margin-bottom:5mm}
.block h3{font-size:12.5pt;margin-bottom:2mm;break-after:avoid}
.lead{margin-bottom:2.5mm}
.cards{display:grid;gap:3mm}.cards.c2{grid-template-columns:1fr 1fr}.cards.c3{grid-template-columns:1fr 1fr 1fr}
.card,.row,.ex,.qq,.def,.note{break-inside:avoid}
.card h4,.row h4{color:var(--c);font-size:11pt}
.rows{display:grid;gap:2mm}
.row{display:grid;grid-template-columns:30mm 1fr;gap:3mm;align-items:baseline}
.shahid,.qayah{display:flex;flex-direction:column;align-items:center;text-align:center;gap:1mm}
.q{font-family:Hafs;font-size:17pt;line-height:2;color:#053524}
.ref{font-size:8.5pt;color:#a8741a;font-weight:700}
.h{font-family:Amiri;font-weight:700;font-size:14pt;color:#053524}
.bayt{display:grid;grid-template-columns:1fr 1fr;gap:10mm;font-family:Amiri;font-weight:700;font-size:13.5pt;color:#053524;width:100%}
.bayt span:first-child{text-align:right}.bayt span:last-child{text-align:left}
table.irab{width:100%;border-collapse:collapse;font-size:9.6pt;margin-top:2mm}
.irab th{font-weight:800;font-size:9pt}
.irab td,.irab th{padding:1.2mm 2mm;text-align:right;vertical-align:top}
.irab td.w{font-family:Amiri;font-weight:700;font-size:11.5pt;white-space:nowrap;width:22mm}
.irab td.k{width:30mm;font-weight:700;font-size:9pt}
.exhead{display:flex;gap:2mm;align-items:center;margin-bottom:1mm}
.kind{font-size:8pt;font-weight:800;padding:0 2.5mm;border-radius:10mm}
.why{font-size:9pt;font-weight:700}
.exs{display:grid;gap:4mm}
.map .branches{display:grid;grid-template-columns:repeat(var(--nb,3),1fr);gap:3mm}
.map ul{list-style:none}
.map li{display:flex;flex-direction:column;padding:1mm 0;font-size:9.4pt;line-height:1.45}
.map li span{color:#5f6f66}
.line{display:block;border-bottom:1px dashed #9aa;height:6mm;flex:1}
.quiz{display:grid;gap:5mm}
.qh{display:flex;align-items:center;gap:2mm;margin-bottom:1mm}
.qn{width:7mm;height:7mm;border-radius:50%;display:grid;place-items:center;font-weight:800;color:#fff;font-size:9.5pt}
.ql{font-size:8.5pt;font-weight:700}
.qt{font-weight:700;margin-bottom:1.5mm}
.opts{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:1.5mm 5mm}
.opts li{display:flex;gap:2mm;align-items:center}
.o{width:6mm;height:6mm;border:1.3px solid currentColor;border-radius:50%;display:grid;place-items:center;font-size:8.5pt;font-weight:800;flex:none}
.tf{list-style:none;display:grid;gap:1.5mm}
.tf li{display:flex;gap:2mm}.par{font-weight:800;flex:none}
.slots{display:grid;grid-template-columns:1fr 1fr;gap:2mm 6mm}
.slot{display:flex;gap:2mm;align-items:flex-end}.slot b{white-space:nowrap}
.ask{font-weight:700;margin-top:1mm}
.lines span{display:block;border-bottom:1px dashed #9aa;height:7.5mm}
.answers{break-before:page}
.answers h3{font-size:12pt;margin:3mm 0 2mm}
.ans{padding-right:6mm;display:grid;gap:2mm}.ans li{break-inside:avoid}
.muted{color:#5f6f66}
.blanks-key{columns:3;padding-right:6mm;font-weight:700}
.blank{display:inline-block;min-width:calc(var(--n)*2.1mm);border-bottom:1.3px solid #0a6e4b;position:relative;height:1.1em;vertical-align:-2px;margin:0 1mm}
.bn{display:inline-grid;place-items:center;width:4.2mm;height:4.2mm;border-radius:50%;background:#e9b44c;color:#053524;font:800 7pt/1 Tajawal;font-style:normal;vertical-align:1px;margin-inline-start:.8mm}
.cover-meta{display:flex;gap:6mm;font-size:9.5pt}
.cover-meta span{flex:1;border-bottom:1px solid #b9c4bd;padding-bottom:1mm}
`;

const THEMES = {
  // ١. الكلاسيكي: روح المخطوط، إطار ذهبي، عناوين بالرقعة، ألوان العروض نفسها
  classic: {
    name: 'النموذج الأول: المخطوط الكلاسيكي',
    css: `
.cover{border:2px solid #b8862b;outline:1px solid #b8862b;outline-offset:-5px;border-radius:3mm;padding:8mm 10mm 6mm;margin-bottom:7mm;text-align:center;
  background:radial-gradient(circle at 50% 0,#fff2c8 0,#fffdf6 60%)}
.cover .kicker{font-size:9.5pt;color:#a8741a;font-weight:700;letter-spacing:.5px}
.cover h1{font-family:Ruqaa;font-weight:400;font-size:34pt;color:#053524;line-height:1.5}
.cover .no{display:inline-block;background:#053524;color:#fff2c8;font-weight:800;padding:.5mm 6mm;border-radius:10mm;font-size:10pt}
.cover .orn{color:#b8862b;font-size:13pt;letter-spacing:4px;margin:1mm 0}
.cover-meta{margin-top:4mm;text-align:right}
.sec>h2 .num{width:10mm;height:10mm;display:grid;place-items:center;background:#053524;color:#e9b44c;border-radius:2.5mm;font-size:12pt}
.sec>h2 .t{font-family:Ruqaa;font-weight:400;font-size:20pt;color:#053524}
.sec>h2{border-bottom:1.5px solid #b8862b;padding-bottom:1mm}
.matn{background:#fff;border:1px solid #e3d3a8;border-right:4px solid #b8862b;border-radius:2mm;padding:4mm 6mm;font-family:Amiri;font-size:13.5pt;line-height:2.05}
.matn p+p{margin-top:1.5mm}.matn b{color:#0a6e4b}
.block h3{color:#053524;font-family:Amiri;font-weight:700;font-size:14pt}
.block h3::before{content:'❁ ';color:#b8862b}
.card{background:#fff;border:1px solid color-mix(in srgb,var(--c) 30%,#fff);border-top:3px solid var(--c);border-radius:2mm;padding:2.5mm 3.5mm}
.row{border-bottom:1px dotted #d8ccaa;padding-bottom:1.5mm}
.def{background:#053524;color:#fff;border-radius:2mm;padding:4mm 6mm}.def b{color:#e9b44c}
.note{background:#fff2c8;border:1px dashed #b8862b;border-radius:2mm;padding:2mm 4mm;margin-top:3mm;font-size:9.8pt}
.ex{background:#fff;border:1px solid #e3d3a8;border-radius:2mm;padding:3mm 4mm}
.kind{background:#053524;color:#e9b44c}.why{color:#0a6e4b}
.irab th{background:#f3ead0;color:#053524}.irab td{border-bottom:1px solid #efe6cf}.irab td.w{color:#0a6e4b}.irab td.k{color:#a8741a}
.map{background:#fff;border:1px solid #e3d3a8;border-radius:3mm;padding:5mm}
.map .root{width:max-content;margin:0 auto 4mm;background:#053524;color:#fff2c8;font-family:Ruqaa;font-size:20pt;padding:1mm 10mm;border-radius:10mm;box-shadow:0 0 0 2px #fffdf6,0 0 0 3.5px #b8862b}
.branch{border:1.3px solid var(--c);border-radius:2mm;overflow:hidden}
.branch .bt{background:var(--c);color:#fff;font-weight:800;text-align:center;padding:1mm}
.branch ul{padding:1.5mm 3mm}.branch li b{color:var(--c)}
.qq{border:1px solid #e3d3a8;background:#fff;border-radius:2mm;padding:3mm 4mm}
.qn{background:#0a6e4b}.ql{color:#a8741a}
.answers .ans li::marker{color:#a8741a;font-weight:800}
.foot{text-align:center;color:#a8741a;font-family:Amiri;font-weight:700;margin-top:6mm}`,
    cover: (L) => `<div class="cover"><div class="kicker">التحفة السنية بشرح المقدمة الآجرومية · ${esc(L.part)}</div>
      <div class="orn">❁ ❁ ❁</div><h1>${esc(L.title)}</h1><span class="no">الدرس ${AR(L.no)}</span>
      <div class="cover-meta"><span>الاسم:</span><span>الصف:</span><span>التاريخ:</span></div></div>`,
  },

  // ٢. العصري: نظيف، شريط جانبي ملوّن، بطاقات هادئة
  modern: {
    name: 'النموذج الثاني: العصري الهادئ',
    css: `
body{font-size:10.4pt}
.cover{display:grid;grid-template-columns:auto 1fr;gap:6mm;align-items:center;margin-bottom:7mm;padding-bottom:5mm;border-bottom:3px solid #0a6e4b}
.cover .big{font-size:52pt;font-weight:800;line-height:1;color:#0a6e4b;background:#e7f3ee;border-radius:4mm;padding:2mm 6mm 4mm;text-align:center}
.cover .big small{display:block;font-size:9pt;color:#5f6f66;font-weight:700}
.cover .kicker{font-size:9pt;color:#5f6f66;font-weight:700}
.cover h1{font-size:26pt;font-weight:800;color:#0f2a20;line-height:1.35}
.cover-meta{margin-top:2mm}
.sec>h2 .num{font-size:10pt;font-weight:800;color:#fff;background:#0a6e4b;border-radius:1.5mm;padding:.3mm 2.5mm}
.sec>h2 .t{font-size:16pt;font-weight:800;color:#0f2a20}
.matn{border-right:3px solid #0a6e4b;padding:1mm 5mm;font-family:Amiri;font-size:13pt;line-height:2}
.matn b{color:#0a6e4b}
.block h3{color:#0f2a20;display:flex;align-items:center;gap:2mm}
.block h3::before{content:'';width:3mm;height:3mm;background:#0a6e4b;border-radius:1mm}
.card{background:color-mix(in srgb,var(--c) 7%,#fff);border-radius:2.5mm;padding:3mm 4mm}
.card h4{display:flex;align-items:center;gap:1.5mm}.card h4::before{content:'';width:1.5mm;height:4mm;border-radius:1mm;background:var(--c)}
.row{background:#f6f8f7;border-radius:2mm;padding:2mm 3mm}
.def{background:#e7f3ee;border-radius:2.5mm;padding:4mm 5mm;font-size:11pt}
.note{margin-top:3mm;font-size:9.6pt;background:#fdf6e6;border-radius:2mm;padding:2mm 4mm;border-right:3px solid #a8741a}
.ex{border:1px solid #e2e8e5;border-radius:3mm;padding:3mm 4mm}
.kind{background:#e7f3ee;color:#0a6e4b}.why{color:#5f6f66}
.q{color:#0f2a20}
.irab th{color:#5f6f66;border-bottom:1.5px solid #0a6e4b}.irab td{border-bottom:1px solid #eef1ef}.irab td.w{color:#0a6e4b}.irab td.k{color:#1f6f8b}
.exs{grid-template-columns:1fr}
.map .root{text-align:center;font-size:18pt;font-weight:800;color:#fff;background:#0f2a20;border-radius:3mm;padding:1.5mm;margin-bottom:3mm}
.branch{background:color-mix(in srgb,var(--c) 7%,#fff);border-radius:2.5mm;padding:2.5mm 3mm;border-top:3px solid var(--c)}
.branch .bt{font-weight:800;color:var(--c);font-size:11.5pt;margin-bottom:1mm}
.branch li{border-top:1px solid color-mix(in srgb,var(--c) 15%,#fff)}
.qq{border-bottom:1px solid #e2e8e5;padding-bottom:4mm}
.qn{background:#0f2a20;border-radius:1.5mm}.ql{color:#0a6e4b}
.foot{text-align:center;color:#5f6f66;font-size:9pt;margin-top:6mm}`,
    cover: (L) => `<div class="cover"><div class="big">${AR(L.no)}<small>الدرس</small></div><div>
      <div class="kicker">التحفة السنية · ${esc(L.part)}</div><h1>${esc(L.title)}</h1>
      <div class="cover-meta"><span>الاسم:</span><span>الصف:</span><span>التاريخ:</span></div></div></div>`,
  },

  // ٣. ورقة العمل: الطالب يكمل الملخص والخريطة بنفسه، تصميم مرح للتعلم النشط
  workbook: {
    name: 'النموذج الثالث: ورقة العمل النشطة',
    css: `
body{font-size:10.6pt}
.cover{background:#0a6e4b;color:#fff;border-radius:4mm;padding:6mm 8mm;margin-bottom:7mm;position:relative;overflow:hidden}
.cover::after{content:'';position:absolute;left:-12mm;top:-12mm;width:48mm;height:48mm;border-radius:50%;border:8mm solid rgba(233,180,76,.35)}
.cover .kicker{font-size:9pt;font-weight:700;color:#e9b44c}
.cover h1{font-size:27pt;font-weight:800;line-height:1.35}
.cover .tag{display:inline-block;background:#e9b44c;color:#053524;font-weight:800;padding:0 4mm;border-radius:10mm;font-size:9.5pt}
.cover-meta{margin-top:4mm;color:#fff}.cover-meta span{border-color:rgba(255,255,255,.5)}
.steps{display:flex;gap:2mm;margin-top:3mm;font-size:8.5pt;font-weight:700}
.steps span{background:rgba(255,255,255,.14);border-radius:10mm;padding:0 3mm}
.sec>h2{background:#f2f7f4;border-radius:10mm;padding:1mm 1mm 1mm 4mm}
.sec>h2 .num{width:9mm;height:9mm;border-radius:50%;display:grid;place-items:center;background:#e9b44c;color:#053524;font-weight:800}
.sec>h2 .t{font-size:15pt;font-weight:800;color:#053524}
.matn{font-family:Amiri;font-size:13pt;line-height:2.1;border:2px dashed #b9d4c7;border-radius:3mm;padding:3mm 5mm}
.matn b{background:linear-gradient(transparent 55%,#fbe3a6 55%)}
.block{border:1.5px solid #dbe7e1;border-radius:3mm;padding:3mm 4mm}
.block h3{color:#0a6e4b}
.lead,.card p,.row p,.def,.note{line-height:2.2}
.card{border-right:3px solid var(--c);padding:1mm 3mm}
.card h4::before,.row h4::before{content:'✎ ';color:#a8741a}
.def{background:#fdf6e6;border-radius:2mm;padding:3mm 4mm}
.note{margin-top:2mm;font-size:9.6pt;color:#5f6f66}
.ex{border:1.5px solid #dbe7e1;border-radius:3mm;padding:3mm 4mm}
.kind{background:#e9b44c;color:#053524}.why{color:#0a6e4b}
.irab th{background:#0a6e4b;color:#fff}.irab td{border-bottom:1px solid #e6eee9}.irab td.w{color:#053524}.irab td.k{color:#8a3b5c}
.map .root{width:max-content;margin:0 auto 4mm;background:#e9b44c;color:#053524;font-weight:800;font-size:18pt;padding:1mm 9mm;border-radius:10mm}
.branch{border:2px solid var(--c);border-radius:3mm;padding:2mm 3mm}
.branch .bt{color:var(--c);font-weight:800;text-align:center;font-size:11.5pt;border-bottom:2px solid var(--c);margin-bottom:1mm}
.branch li b{font-size:9.6pt}
.qq{border:1.5px solid #dbe7e1;border-radius:3mm;padding:3mm 4mm}
.qn{background:#e9b44c;color:#053524}.ql{color:#0a6e4b}
.foot{text-align:center;color:#0a6e4b;font-weight:700;margin-top:6mm}`,
    cover: (L) => `<div class="cover"><div class="kicker">التحفة السنية · ${esc(L.part)}</div><h1>${esc(L.title)}</h1>
      <span class="tag">ورقة عمل · الدرس ${AR(L.no)}</span>
      <div class="steps"><span>١ اقرأ المتن</span><span>٢ أكمل الملخص</span><span>٣ تأمّل الشواهد</span><span>٤ ارسم خريطتك</span><span>٥ قيّم نفسك</span></div>
      <div class="cover-meta"><span>الاسم:</span><span>الصف:</span><span>التاريخ:</span></div></div>`,
  },
};

function html(L, style) {
  const t = THEMES[style];
  const nb = L.map.c.length;
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(L.title)}</title>
<style>${FONTS}${BASE}${t.css}.map .branches{--nb:${nb > 4 ? 3 : nb}}</style></head><body>
${t.cover(L)}${content(L, style)}
<div class="foot">نسأل اللهَ أن يجعله خالصًا لوجهه الكريم</div></body></html>`;
}

module.exports = { AR, esc, md, ayah, FONTS, BRANCH, LETTERS, joinArabic };

if (require.main === module) (async () => {
  const [no, which = 'all'] = process.argv.slice(2);
  const L = require(path.join(__dirname, 'lessons', String(no).padStart(2, '0') + '.js'));
  const outDir = path.resolve(__dirname, '../../التحفة-السنية/مذكرات/نماذج');
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  for (const style of which === 'all' ? Object.keys(THEMES) : [which]) {
    const page = await browser.newPage();
    await page.setContent(html(L, style), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const file = path.join(outDir, `${THEMES[style].name.replace(/:/g, ' -')} - الدرس ${AR(L.no)}.pdf`);
    await page.pdf({
      path: file, format: 'A4', preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate: `<div style="width:100%;font-size:8px;color:#888;text-align:center;font-family:sans-serif"><span class="pageNumber"></span> / <span class="totalPages"></span></div>`,
    });
    console.log(file);
    await page.close();
  }
  await browser.close();
})();
