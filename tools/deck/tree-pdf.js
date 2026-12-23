// قسم التشجير: ملف PDF (A4 عرضية) لتشجير كل درس، وملف مجمّع للكتاب بغلاف وفهرس.
// الاستخدام: node tools/deck/tree-pdf.js <مفتاح الكتاب> [أرقام الدروس…]
//   بلا أرقام: كل الدروس + الملف المجمّع. ومع أرقام: تلك الدروس فقط، ثم يُعاد بناء المجمّع.
//   --check: فحص الاتساع فقط بلا كتابة ملفات.
// المصدر: map/maps في ملفات الدروس نفسها، والتصميم في tools/site/src/tree-sheet.{js,css} (نفس معاينة الموقع).
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const { AR, esc, FONTS, joinArabic } = require('./handout');

const ROOT = path.join(__dirname, '..', '..');
const SRC = path.join(ROOT, 'tools', 'site', 'src');
const pad = (n) => String(n).padStart(2, '0');
const fname = (L) => `${pad(L.no)} - ${L.title.replace(/\s*:\s*/g, ' - ')}`;
const mapsOf = (L) => (L.maps || (L.map ? [L.map] : [])).map((m) => (m.t ? m : m.map || m.tree)).filter((m) => m && m.t);

const COVER_CSS = `
.cv{width:297mm;height:210mm;display:grid;place-content:center;justify-items:center;text-align:center;background:#fff;color:#053524;position:relative;font-family:Tajawal}
.cv::before{content:"";position:absolute;inset:10mm;border:.8mm solid #b8862b;outline:.3mm solid #e9b44c;outline-offset:-3mm;border-radius:4mm}
.cv h1{font:62pt/1.4 Ruqaa;color:#0a6e4b;margin:0}.cv h2{font:700 25pt/1.5 Amiri;margin:0;max-width:220mm}.cv p{font-size:15pt;color:#5b6b63;margin:5mm 0 0}
.cv .d{font:700 16pt Amiri;color:#a8741a;margin-top:16mm}
.tc{width:297mm;height:210mm;padding:12mm 14mm;font-family:Tajawal;color:#1d2a24;overflow:hidden}
.tc h1{font:26pt/1.3 Ruqaa;color:#0a6e4b;margin:0 0 4mm;text-align:center}
.tc .cols{display:grid;grid-template-columns:1fr 1fr;gap:10mm}
.tc h3{font:800 12pt/1.4 Tajawal;color:#a8741a;margin:0;height:8mm;display:flex;align-items:center;border-bottom:.3mm solid #e9b44c}
.tc a{display:flex;gap:3mm;align-items:center;height:8mm;color:inherit;text-decoration:none;border-bottom:.2mm solid #e6dfcd;font-size:11.5pt;white-space:nowrap}
.tc a i{font-style:normal;font-weight:800;color:#0a6e4b;width:8mm;text-align:center}.tc a span{flex:1;overflow:hidden}.tc a b{color:#0a6e4b}`;
const doc = (body, css) => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>${FONTS}
@page{size:297mm 210mm;margin:0}html,body{margin:0;padding:0}*{box-sizing:border-box}
.pg{width:297mm;height:210mm;overflow:hidden;break-after:page}.pg:last-child{break-after:auto}
${css}</style></head><body>${body}</body></html>`;

(async () => {
  const args = process.argv.slice(2);
  const check = args.includes('--check');
  const [key, ...nums] = args.filter((a) => !a.startsWith('--'));
  const BK = require('./gen-index').BOOKS[key];
  if (!BK) throw new Error('كتاب غير معروف: ' + key);
  const { sheetHTML, fitSheets } = await import(pathToFileURL(path.join(SRC, 'tree-sheet.js')).href);
  const CSS = fs.readFileSync(path.join(SRC, 'tree-sheet.css'), 'utf8');
  const ldir = path.join(__dirname, BK.lessons || key), out = path.join(ROOT, BK.dir, 'تشجير');
  const lessons = fs.readdirSync(ldir).filter((f) => /^\d+\.js$/.test(f)).sort().map((f) => require(path.join(ldir, f)))
    .map((L) => ({ L, maps: mapsOf(L) })).filter((x) => x.maps.length);
  if (!lessons.length) throw new Error('لا تشجير في دروس هذا الكتاب');
  const sheets = ({ L, maps }, page) => maps.map((m, i) => `<div class="pg"${i ? '' : ` id="l${L.no}"`}>${sheetHTML(m, {
    no: L.comprehensive ? '★' : L.no, title: L.title, sub: [L.label || `الدرس ${AR(L.no)}`, L.foot !== L.title && L.foot].filter(Boolean).join(' · '),
    k: i + 1, n: maps.length, book: BK.name, page: page ? page + i : 0,
  })}</div>`).join('');

  // CHROMIUM_PATH: متصفح جاهز إن اختلفت نسخته عن نسخة playwright (في بيئة Claude: /opt/pw-browsers/chromium)
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const render = async (body, file, title, pages) => {
    const p = await browser.newPage();
    await p.setContent(doc(body, CSS + COVER_CSS), { waitUntil: 'load' });
    await p.evaluate((t) => { document.title = t; return document.fonts.ready; }, title);
    await joinArabic(p);
    const bad = await p.evaluate(`(${fitSheets.toString()})(document) && [...document.querySelectorAll('[data-over]')].map((s) => s.querySelector('h2').textContent + ' / ' + s.querySelector('h3').textContent)`);
    if (bad) { console.error('✗ لم يتسع النص:', bad); process.exitCode = 1; }
    const small = await p.evaluate(() => Math.min(...[...document.querySelectorAll('.tsheet')].map((s) => +s.style.getPropertyValue('--fl'))));
    if (!check) {
      await p.pdf({ path: file, width: '297mm', height: '210mm', printBackground: true, preferCSSPageSize: true, tagged: true, outline: pages > 3 });
      const n = Number(execFileSync('pdfinfo', [file]).toString().match(/Pages:\s+(\d+)/)[1]);
      if (n !== pages) { console.error(`✗ ${path.basename(file)}: ${n} صفحة والمتوقع ${pages}`); process.exitCode = 1; }
    }
    await p.close();
    return small;
  };
  if (!check) fs.mkdirSync(out, { recursive: true });

  const want = nums.length ? lessons.filter((x) => nums.map(Number).includes(x.L.no)) : lessons;
  if (!check) for (const x of want) {
    await render(sheets(x), path.join(out, fname(x.L) + '.pdf'), `تشجير: ${x.L.title}`, x.maps.length);
    console.log('✓', fname(x.L));
  }

  // المجمّع: غلاف، ثم فهرس (عمودان في الصفحة، ٢٠ سطرًا في العمود)، ثم التشجير
  const items = []; let part = null;
  for (const x of lessons) { if (x.L.part && x.L.part !== part) items.push({ part: (part = x.L.part) }); items.push(x); }
  const PER = 20, cols = [];
  for (const it of items) {
    let c = cols[cols.length - 1];
    if (!c || c.length >= PER || (it.part && c.length === PER - 1)) cols.push((c = [])); // عنوان الباب لا يبقى وحده آخر العمود
    c.push(it);
  }
  const tocN = Math.ceil(cols.length / 2);
  let pg = 2 + tocN; const pageOf = new Map();
  for (const x of lessons) { pageOf.set(x, pg); pg += x.maps.length; }
  const total = lessons.reduce((a, x) => a + x.maps.length, 0);
  const col = (c) => `<div>${(c || []).map((it) => (it.part ? `<h3>${esc(it.part)}</h3>` : `<a href="#l${it.L.no}"><i>${it.L.comprehensive ? '★' : AR(it.L.no)}</i><span>${esc(it.L.title)}</span><b>${AR(pageOf.get(it))}</b></a>`)).join('')}</div>`;
  let body = `<div class="pg cv"><h1>التشجير</h1><h2>${esc(BK.name)}</h2><p>تشجير الدروس كلها للطباعة: ${AR(lessons.length)} ${lessons.length > 10 ? 'درسًا' : 'دروس'} في ${AR(total)} ورقة</p><div class="d">نسأل اللهَ أن يجعله خالصًا لوجهه الكريم</div></div>`;
  for (let i = 0; i < tocN; i++) body += `<div class="pg tc"><h1>فهرس التشجير${tocN > 1 ? ` (${AR(i + 1)} من ${AR(tocN)})` : ''}</h1><div class="cols">${col(cols[2 * i])}${col(cols[2 * i + 1])}</div></div>`;
  body += lessons.map((x) => sheets(x, pageOf.get(x))).join('');
  const file = path.join(out, `التشجير مجمّعًا - ${BK.short}.pdf`);
  const small = await render(body, file, `التشجير — ${BK.short}`, pg - 1);
  console.log(`📗 ${BK.short}: ${lessons.length} درسًا، ${total} تشجيرًا، أصغر خط للأوراق ${(small * 2.97 * 2.835).toFixed(1)} نقطة`);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
