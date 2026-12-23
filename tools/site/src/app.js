import { buildIndex, search, snippet, pickContext, hlRanges, norm } from './search-core.js';
import { sheetHTML, fitSheets } from './tree-sheet.js';
import { watchArabic } from './arabic.js';
{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('#main');
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
const store = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch {} } };

// خط المصحف للآيات أينما وردت، ووصل الحروف (انظر arabic.js)
const QF = document.fonts.load('20px "Quran Web"', 'ٱلۡ').catch(() => {});
watchArabic(document.body);

// أيقونات خطية
const P = {
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h7"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  ask: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.3 2.4c-.5.2-.8.6-.8 1.1v.5M12 16.5v.01"/>',
  dl: '<path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/>',
  slides: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  pdf: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  zip: '<path d="M21 8v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8"/><path d="M1 3h22v5H1zM10 12h4"/>',
  read: '<path d="M2 5h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2zM22 5h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z"/>',
  goal: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  matn: '<path d="M5 4h14M5 9h14M5 14h10M5 19h7"/>',
  sum: '<path d="M4 6h16M4 12h10M4 18h13"/><circle cx="19" cy="12" r="1.5"/>',
  ev: '<path d="M12 3 4 7v6c0 4 3.5 7 8 8 4.5-1 8-4 8-8V7z"/><path d="m9 12 2 2 4-4"/>',
  map: '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 7.5v4M12 11.5 5 16.5M12 11.5l7 5"/>',
  quiz: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>',
  calc: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h8"/>',
  arrow: '<path d="m15 18-6-6 6-6"/>',
  big: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
};
const I = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const STAR = '<svg class="star" viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><rect x="17" y="17" width="30" height="30"/><rect x="17" y="17" width="30" height="30" transform="rotate(45 32 32)"/><circle cx="32" cy="32" r="6"/></g></svg>';

let CAT = null; const byKey = {};
const url = (p) => CAT.fileBase + p.split('/').map(encodeURIComponent).join('/');
const pkgUrl = (b) => CAT.packageBase + b.pkg.name;
const fmtSize = (n) => (n == null ? '' : n > 1048576 ? `${AR((n / 1048576).toFixed(1))} م.ب` : `${AR(Math.max(1, Math.round(n / 1024)))} ك.ب`);
const fileIcon = (p) => (/\.pptx$/i.test(p) ? 'slides' : /\.pdf$/i.test(p) ? 'pdf' : 'book');
const lessonsWord = (n) => (n === 1 ? 'درس واحد' : n === 2 ? 'درسان' : n <= 10 ? `${AR(n)} دروس` : `${AR(n)} درسًا`);

// ---------- البيانات ----------
async function getJSON(p) { const r = await fetch(p); if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); }
const lessonCache = new Map();
async function lesson(key, no) { if (!lessonCache.has(key)) lessonCache.set(key, getJSON(`data/lessons/${key}.json`)); const all = await lessonCache.get(key); return all[no]; }
let IX = null, ixPromise = null;
function index(onProgress) {
  if (IX) return Promise.resolve(IX);
  if (!ixPromise) ixPromise = (async () => {
    const r = await fetch('data/corpus.json');
    let docs;
    if (r.body && onProgress) {
      const rd = r.body.getReader(), parts = []; let got = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onProgress(got); }
      docs = JSON.parse(new TextDecoder().decode(await new Blob(parts).arrayBuffer()));
    } else docs = await r.json();
    await new Promise((res) => setTimeout(res, 0));
    IX = buildIndex(docs); return IX;
  })();
  return ixPromise;
}

// ---------- التوجيه ----------
const routes = [];
const route = (re, fn) => routes.push([re, fn]);
// سجل التنقل: الرجوع يعيد الصفحة السابقة نفسها وموضعها، لا الرئيسة.
const NAV = { stack: [], cur: location.hash.replace(/^#/, ''), back: false, y: null };
function onHash() {
  const h = location.hash.replace(/^#/, '');
  const top = NAV.stack[NAV.stack.length - 1];
  if (NAV.back || (top && top.h === h)) { const t = NAV.stack.pop(); NAV.y = t ? t.y : null; NAV.back = false; }
  else if (h !== NAV.cur) { NAV.stack.push({ h: NAV.cur, y: window.scrollY }); NAV.y = null; if (NAV.stack.length > 60) NAV.stack.shift(); }
  NAV.cur = h;
  render();
}
function goBack() {
  if (!NAV.stack.length) { location.hash = ''; return; }
  NAV.back = true; location.hash = NAV.stack[NAV.stack.length - 1].h;
}
async function render() {
  const bk = $('#backBtn'); if (bk) bk.hidden = !NAV.stack.length;
  const h = decodeURIComponent(location.hash.slice(1));
  for (const [re, fn] of routes) {
    const m = h.match(re);
    if (m) {
      const key = h === '' ? 'home' : (h.split('-')[0]);
      $$('.nav a').forEach((a) => a.classList.toggle('on', a.dataset.nav === (['book', 'lesson', 'notes', 'test', 'level'].includes(key) ? 'home' : key === 'terms' ? 'search' : key)));
      try { await fn(...m.slice(1)); } catch (e) { console.error(e); main.innerHTML = `<div class="wrap empty"><p>تعذّر فتح هذه الصفحة.</p><a class="btn" href="#">العودة للرئيسة</a></div>`; }
      const y = NAV.y; NAV.y = null;
      if (y != null) requestAnimationFrame(() => window.scrollTo(0, y)); else window.scrollTo(0, 0);
      main.focus({ preventScroll: true });
      return;
    }
  }
  location.hash = '';
}
window.addEventListener('hashchange', onHash);
$('#backBtn') && ($('#backBtn').onclick = goBack);

// ---------- الرئيسة ----------
const SUGG = ['شروط الصلاة', 'معنى لا إله إلا الله', 'الحديث الحسن', 'ميراث الأم', 'علامات الاسم', 'الإدغام بغنة', 'العام والخاص', 'أذكار الصباح'];
function searchBox(mode = 'search') {
  return `<form class="sbox" id="sbox" role="search">
    <div class="modes" role="tablist">
      <button type="button" role="tab" data-m="search" class="${mode === 'search' ? 'on' : ''}">${I('search')} ابحث في الكتب</button>
      <button type="button" role="tab" data-m="ask" class="${mode === 'ask' ? 'on' : ''}">${I('ask')} اسأل سؤالًا</button>
    </div>
    <div class="sfield"><input id="sq" name="q" autocomplete="off" placeholder="${mode === 'ask' ? 'اكتب سؤالك، مثل: ما شروط صحة الصلاة؟' : 'ابحث عن مسألة أو تعريف أو دليل…'}" aria-label="نص البحث">
    <button class="btn" type="submit">${mode === 'ask' ? 'اسأل' : 'ابحث'}</button></div>
  </form>`;
}
function bindSearchBox(root, mode = 'search') {
  const f = $('#sbox', root); if (!f) return;
  attachSuggest(f);
  let m = mode;
  $$('.modes button', f).forEach((b) => b.onclick = () => { m = b.dataset.m; $$('.modes button', f).forEach((x) => x.classList.toggle('on', x === b)); $('#sq', f).placeholder = m === 'ask' ? 'اكتب سؤالك، مثل: ما شروط صحة الصلاة؟' : 'ابحث عن مسألة أو تعريف أو دليل…'; $('button[type=submit]', f).textContent = m === 'ask' ? 'اسأل' : 'ابحث'; $('#sq', f).focus(); });
  f.onsubmit = (e) => { e.preventDefault(); const q = $('#sq', f).value.trim(); if (!q) return; store.set(m === 'ask' ? 'askq' : 'q', q); store.set('fresh', '1'); location.hash = m; };
  $$('.chip[data-q]', root).forEach((c) => c.onclick = () => { store.set('q', c.dataset.q); store.set('fresh', '1'); location.hash = 'search'; });
}

function bookCard(b) {
  const cover = `<div class="cover">${STAR}<span class="fanb">${esc(b.br || b.fan)}</span><h3>${esc(b.name)}</h3></div>`;
  return `<a class="book" href="#book-${b.key}" data-fan="${esc(b.fan)}" data-br="${esc(b.br || '')}">${cover}
    <div class="meta"><b>${esc(b.name)}</b><span class="by">${esc(b.author)}</span>
    <div class="nums"><span><b>${AR(b.nLessons)}</b> ${b.nLessons > 10 ? 'درسًا' : 'دروس'}</span>${b.hasComp ? '<span>+ الشامل</span>' : ''}<span><b>${AR(b.q)}</b> سؤالًا</span></div></div></a>`;
}

route(/^$/, async () => {
  const B = CAT.books, fans = [...new Set(B.map((b) => b.fan))];
  const nL = B.reduce((a, b) => a + b.nLessons, 0), nQ = B.reduce((a, b) => a + b.q, 0), nE = B.reduce((a, b) => a + b.ev, 0);
  document.title = 'المكتبة العلمية';
  main.innerHTML = `
  <section class="band"><div class="wrap hero">
    <h1>${esc(CAT.title)}</h1>
    <p class="lead">حقائب تعليمية كاملة لمتون العلم الشرعي: عروض تفاعلية للمعلم، ومذكرات للطالب محلولة وغير محلولة، والشرح والأدلة بمصادرها — درسًا درسًا.</p>
    ${searchBox()}
    <div class="chips">${SUGG.map((s) => `<button type="button" class="chip" data-q="${esc(s)}">${esc(s)}</button>`).join('')}</div>
  </div></section>
  <div class="wrap">
    <div class="ledger" aria-label="محتوى المكتبة">
      <div><b>${AR(B.length)}</b><span>كتابًا ومتنًا</span></div>
      <div><b>${AR(nL)}</b><span>درسًا بعروضها ومذكراتها</span></div>
      <div><b>${AR(nQ)}</b><span>سؤال تقويم بإجابته</span></div>
      <div><b>${AR(nE)}</b><span>دليلًا وشاهدًا موثّقًا</span></div>
    </div>
    <section class="sec" id="books">
      <div class="sec-h"><h2>رفّ الكتب</h2><p>اختر الفن، ثم الكتاب، ثم الدرس.</p></div>
      <div class="fans" role="group" aria-label="تصفية بالفن"><button class="fan on" data-f="">الكل <small>${AR(B.length)}</small></button>${fans.map((f) => `<button class="fan" data-f="${esc(f)}">${esc(f)} <small>${AR(B.filter((b) => b.fan === f).length)}</small></button>`).join('')}</div>
      <div class="fans subs" role="group" aria-label="تصفية بالفرع" hidden></div>
      <div class="shelf">${B.map(bookCard).join('')}</div>
    </section>
    <section class="sec" style="padding-top:0">
      <div class="sec-h"><h2>كيف يستفيد المعلم؟</h2></div>
      <div class="grid3">
        <div class="card step"><span class="n">${I('slides')}</span><div><h3>اعرض الدرس</h3><p>العرض التفاعلي (PowerPoint) لكل درس: المتن، والشرح بالأدلة، والتشجير، والتقويم ونموذج الإجابة. وتقرؤه هنا أيضًا على أي جهاز.</p></div></div>
        <div class="card step"><span class="n">${I('pdf')}</span><div><h3>وزّع المذكرة</h3><p>مذكرة الطالب لكل درس بصيغ PDF وWord وPowerPoint، غير محلولة للطلاب ومحلولة للمعلم، ومجمّعة في كتاب واحد للطباعة.</p></div></div>
        <div class="card step"><span class="n">${I('zip')}</span><div><h3>نزّل الحقيبة كاملة</h3><p>كل كتاب في ملف مضغوط واحد بعروضه ومذكراته وفهرسه، يُحدَّث تلقائيًّا كلما أُضيف إليه جديد.</p></div></div>
      </div>
      ${B.some((b) => b.maps) ? `<div class="card step" style="margin-top:16px"><span class="n">${I('map')}</span><div><h3>قسم التشجير</h3><p>تشجير الدروس وحده في أوراق جاهزة للطباعة: لكل درس ملف PDF، ولكل كتاب ملف واحد يجمع تشجيره كله. <a href="#maps">افتح قسم التشجير</a></p></div></div>` : ''}
      ${CAT.calc ? `<div class="card step" style="margin-top:16px"><span class="n">${I('calc')}</span><div><h3>حاسبة المواريث التعليمية</h3><p>أدخل الورثة فتظهر المسألة محلولة خطوة خطوة: الفروض والتعصيب والحجب والتأصيل والعول والرد، على طريقة الدروس. <a href="#calc">افتح الحاسبة</a></p></div></div>` : ''}
    </section>
  </div>`;
  bindSearchBox(main);
  const subs = $('.subs', main);
  const show = (f, br) => $$('.book').forEach((k) => k.hidden = (!!f && k.dataset.fan !== f) || (!!br && k.dataset.br !== br));
  $$('.fans:not(.subs) .fan').forEach((b) => b.onclick = () => {
    $$('.fans:not(.subs) .fan').forEach((x) => x.classList.toggle('on', x === b));
    const f = b.dataset.f, brs = [...new Set(B.filter((k) => k.fan === f && k.br).map((k) => k.br))];
    subs.hidden = brs.length < 2;
    subs.innerHTML = brs.length < 2 ? '' : `<button class="fan on" data-b="">كل ${esc(f)}</button>` + brs.map((r) => `<button class="fan" data-b="${esc(r)}">${esc(r)} <small>${AR(B.filter((k) => k.br === r).length)}</small></button>`).join('');
    $$('.fan', subs).forEach((s) => s.onclick = () => { $$('.fan', subs).forEach((x) => x.classList.toggle('on', x === s)); show(f, s.dataset.b); });
    show(f, '');
  });
  setTimeout(() => index(), 1500);
});

// ---------- صفحة الكتاب ----------
function fileLink(f, cls = '') { return `<li><a class="${cls}" href="${url(f.p)}" target="_blank" rel="noopener">${I(fileIcon(f.p))}<span>${esc(f.l)}</span><span class="sz">${fmtSize(f.n)}</span></a></li>`; }
route(/^book-([a-z0-9]+)$/, async (key) => {
  const b = byKey[key]; if (!b) { location.hash = ''; return; }
  document.title = b.short + ' — المكتبة العلمية';
  const parts = []; for (const l of b.lessons) { let p = parts.find((x) => x.part === (l.comp ? '' : l.part)); if (!p) parts.push((p = { part: l.comp ? '' : l.part, items: [] })); p.items.push(l); }
  main.innerHTML = `
  <section class="band bhero"><div class="wrap bhero-in"><div>
    <div class="crumbs"><a href="#">المكتبة</a><span>‹</span><span>${esc(b.fan)}</span>${b.br ? `<span>‹</span><span>${esc(b.br)}</span>` : ''}</div>
    <h1>${esc(b.name)}</h1>
    ${b.author ? `<p class="by">${esc(b.author)}</p>` : ''}
    <p class="src">${esc(b.src)}</p>
    <ul class="kpis"><li><b>${AR(b.nLessons)}</b>${b.nLessons > 10 ? 'درسًا' : 'دروس'}${b.hasComp ? ' + التقويم الشامل' : ''}</li><li><b>${AR(b.q)}</b>سؤال تقويم</li><li><b>${AR(b.ev)}</b>دليلًا وشاهدًا</li></ul>
    <div class="acts">${CAT.packageBase ? `<a class="btn gold" href="${pkgUrl(b)}" target="_blank" rel="noopener">${I('zip')} تنزيل الحقيبة كاملة${b.pkg.n ? ` <small>(${fmtSize(b.pkg.n)})</small>` : ''}</a>` : ''}${b.q ? `<a class="btn gold" href="#test-${key}">${I('quiz')} اختبر نفسك</a>` : ''}${b.maps ? `<a class="btn ghost" href="#maps-${key}">${I('map')} التشجير للطباعة</a>` : ''}<a class="btn ghost" href="#notes-${key}">${I('matn')} أوراق الملاحظات</a><a class="btn ghost" href="#lesson-${key}-${b.lessons[0].no}">${I('read')} ابدأ القراءة</a></div>
  </div>${b.cover ? `<div class="pic"><img src="${b.cover}" alt="الصورة التعريفية لكتاب ${esc(b.short)}"></div>` : `<div class="pic cv">${esc(b.short)}</div>`}</div></section>
  <div class="wrap two" style="padding-top:28px">
    <div>
      ${(b.levels || []).length ? `<section class="part"><h2>اختبارات المستويات</h2><ul class="lvls">${b.levels.map((v) => `<li><a class="card lvl" href="#level-${key}-${v.no}"><span class="no">${AR(v.no)}</span><span class="lb"><b>${esc(v.name)}</b><span>${esc(v.scope)}</span><small>${AR(v.exams)} اختبارات، ${AR(v.q)} سؤالًا مع الحل</small></span><span class="btn sm gold">${I('quiz')} ابدأ</span></a></li>`).join('')}</ul></section>` : ''}
      <input class="filter" id="lf" placeholder="ابحث في عناوين دروس ${esc(b.short)}…" aria-label="تصفية الدروس">
      ${parts.map((p) => `<section class="part">${p.part ? `<h2>${esc(p.part)}</h2>` : '<h2>الختام</h2>'}<ul class="lessons">${p.items.map((l) => `
        <li class="les${l.comp ? ' comp' : ''}" data-t="${esc(l.title)}"><span class="no">${l.comp ? '★' : AR(l.no)}</span>
          <div><a class="t" href="#lesson-${key}-${l.no}">${esc(l.title)}</a><div class="tags">${l.ev ? `<span>${AR(l.ev)} دليلًا</span>` : ''}${l.q ? `<span>${AR(l.q)} أسئلة</span>` : ''}</div></div>
          <div class="dl"><a class="btn sm ghost" href="#lesson-${key}-${l.no}">${I('read')} اقرأ</a>${l.dk ? `<a class="btn sm line" href="${url(`${b.dir}/عروض/${l.fn}.pptx`)}" target="_blank" rel="noopener" title="العرض التفاعلي ${fmtSize(l.dk)}">${I('slides')} العرض</a>` : ''}${l.pdf ? `<a class="btn sm line" href="${url(`${b.dir}/مذكرات/PDF/غير محلولة/${l.fn}.pdf`)}" target="_blank" rel="noopener" title="مذكرة الطالب ${fmtSize(l.pdf)}">${I('pdf')} المذكرة</a>` : ''}<button type="button" class="btn sm line" data-more="${l.no}" aria-expanded="false">كل الملفات</button></div><ul class="files more" hidden></ul></li>`).join('')}</ul></section>`).join('')}
    </div>
    <aside class="side" style="display:grid;gap:16px">
      <div class="card pkg"><h3>الحقيبة كاملة</h3><p>العروض التفاعلية، والمذكرات بكل صيغها، والفهرس — في ملف واحد.</p>${CAT.packageBase ? `<a class="btn gold" style="width:100%" href="${pkgUrl(b)}" target="_blank" rel="noopener">${I('dl')} تنزيل ${b.pkg.n ? fmtSize(b.pkg.n) : 'الحقيبة'}</a>` : `<span class="btn gold" style="width:100%;opacity:.75;cursor:default">تُتاح للتنزيل عند إطلاق الموقع</span>`}</div>
      ${b.extras.length || (b.maps && b.maps.all) ? `<div class="card"><h3>ملفات الكتاب</h3><ul class="files">${b.maps && b.maps.all ? fileLink(b.maps.all) : ''}${b.extras.map((f) => fileLink(f)).join('')}</ul></div>` : ''}
      <div class="card"><h3>للعرض في الفصل</h3><p class="small" style="margin:0">العروض تعمل على PowerPoint في الحاسب. ثبّت خطوط العروض مرة واحدة على جهاز العرض؛ وهي في مجلد «خطوط» داخل حقيبة التحفة السنية.</p></div>
    </aside>
  </div>`;
  $$('[data-more]').forEach((bt) => bt.onclick = async () => {
    const ul = bt.closest('.les').querySelector('.more'); const open = ul.hidden;
    if (open && !ul.children.length) { const L = await lesson(key, +bt.dataset.more); ul.innerHTML = (L.files.deck ? fileLink(L.files.deck) : '') + (L.files.map ? fileLink(L.files.map) : '') + L.files.memo.map((m) => fileLink(m)).join(''); }
    ul.hidden = !open; bt.setAttribute('aria-expanded', String(open)); bt.textContent = open ? 'إخفاء' : 'كل الملفات';
  });
  $('#lf').oninput = (e) => { const v = e.target.value.trim(); $$('.les').forEach((li) => li.hidden = !!v && !li.dataset.t.includes(v)); };
});

// ---------- صفحة الدرس ----------
function treeHTML(n, depth = 0) {
  const nd = `<span class="nd">${esc(n.t)}${n.d ? `<small>${esc(n.d)}</small>` : ''}</span>`;
  const kids = (n.c || []).length ? `<ul>${n.c.map((c) => treeHTML(c, depth + 1)).join('')}</ul>` : '';
  if (depth === 1 && kids) return `<li><details open><summary>${nd}</summary>${kids}</details></li>`;
  return `<li>${nd}${kids}</li>`;
}
function tableHTML(head, rows) { return `<div class="tscroll"><table class="t">${head ? `<thead><tr>${head.map((h) => `<th>${md(h)}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map((r) => `<tr>${(Array.isArray(r) ? r : [r]).map((c) => `<td>${md(typeof c === 'object' ? JSON.stringify(c) : c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
function quizHTML(q, i) {
  const head = `<span class="ql">${esc(q.label || '')}</span><div class="qq">${AR(i + 1)}. ${md(q.q)}</div>${q.ayah && q.ayah.text ? `<p class="ay">﴿${esc(q.ayah.text)}﴾ <small class="small">[${esc(q.ayah.ref)}]</small></p>` : ''}`;
  if (q.type === 'mcq' && q.opts) return `<div class="q" id="q-${i}" data-a="${q.a}">${head}<div class="opts">${q.opts.map((o, k) => `<button type="button" class="opt" data-k="${k}" data-c="${k === q.a ? 1 : 0}">${md(o)}</button>`).join('')}</div>${q.why ? `<p class="why">${md(q.why)}</p>` : ''}</div>`;
  if (q.type === 'tf' && q.items) return `<div class="q" id="q-${i}">${head}<div class="tf">${q.items.map((it) => `<button type="button" class="tfi" data-ok="${it.ok ? 1 : 0}"><span class="mk">${it.ok ? '✓' : '✗'}</span><span>${md(it.s)}${it.fix ? `<span class="fix">الصواب: ${md(it.fix)}</span>` : ''}</span></button>`).join('')}</div></div>`;
  if (q.slots) return `<div class="q" id="q-${i}">${head}<div class="slots">${q.slots.map((s) => `<button type="button" class="slot">${md(s.label)}<span class="a">${md(s.a)}</span></button>`).join('')}</div></div>`;
  if (q.items) return `<div class="q" id="q-${i}">${head}<div class="irab">${q.items.map((it) => `<div class="it">${it.ayah && it.ayah.text ? `<p class="ay">﴿${esc(it.ayah.text)}﴾ <small class="small">[${esc(it.ayah.ref)}]</small></p>` : ''}<div>${md(it.ask || it.s || '')}</div><button type="button" class="btn sm ghost" data-show>${I('eye')} الإجابة</button><div class="a">${md(it.a || '')}</div></div>`).join('')}</div></div>`;
  return `<div class="q">${head}</div>`;
}
function masalaHTML(m, i) {
  let body = '';
  if (m.heirs) body = tableHTML(['الوارث', 'النصيب', 'السبب'], m.heirs);
  else if (m.rows) body = tableHTML(m.cols || null, m.rows) + (m.total ? `<p class="small">${md(Array.isArray(m.total) ? m.total.join(' — ') : m.total)}</p>` : '');
  else if (Array.isArray(m.madhab)) body = `<ul class="items mad">${m.madhab.map((x) => `<li>${Array.isArray(x) ? `<b class="h">${md(x[0])}</b>${md(x.slice(1).join(' — '))}` : x.h ? `<b class="h">${md(x.h)}</b>${md(x.p)}` : md(x)}</li>`).join('')}</ul>`;
  return `<div class="card" id="ms-${i}" style="padding:14px 16px"><div class="qq" style="font-weight:700;margin-bottom:6px">${AR(i + 1)}. ${md(m.q)}</div>${body}${m.note ? `<div class="note">${md(m.note)}</div>` : ''}</div>`;
}

route(/^lesson-([a-z0-9]+)-(\d+)$/, async (key, no) => {
  const b = byKey[key]; if (!b) { location.hash = ''; return; }
  main.innerHTML = '<div class="loading"><div class="spin"></div></div>';
  const L = await lesson(key, no);
  document.title = `${L.title} — ${b.short}`;
  const ix = b.lessons.findIndex((l) => l.no === L.no), prev = b.lessons[ix - 1], next = b.lessons[ix + 1];
  const S = [];
  if (L.goals && L.goals.length) S.push(['goals', 'أهداف الدرس', 'goal', `<ul class="goals" id="goals">${L.goals.map((g) => `<li>${md(g)}</li>`).join('')}</ul>`]);
  if (L.matn) {
    let h;
    if (L.matn.kind === 'nazm') h = L.matn.lines.map((ln, k) => `<div class="bayt" id="m-${k}"><span class="bn">${AR(L.matn.from + k)}</span>${(Array.isArray(ln) ? ln : [ln, '']).map((s) => `<span>${md(s)}</span>`).join('')}</div>`).join('') + (L.matn.notes && L.matn.notes.length ? `<div class="notes">${L.matn.notes.map((n) => `<div>البيت ${AR(n.b)}: ${md(n.t)}</div>`).join('')}</div>` : '');
    else if (L.matn.kind === 'ayat') h = `<p class="ayat">${L.matn.lines.map((p, k) => `<span id="m-${k}">${esc(p)}</span>`).join(' ')}</p>`;
    else h = L.matn.lines.map((p, k) => `<p id="m-${k}"${L.matn.kind === 'qa' && /^\*\*س/.test(p) ? ' class="qa-q"' : ''}>${md(p)}</p>`).join('');
    if (L.hawamish && L.hawamish.length) h += `<div class="notes">${L.hawamish.map((x) => `<div>${md(x)}</div>`).join('')}</div>`;
    S.push(['matn', L.matn.kind === 'nazm' ? 'نص المنظومة' : L.matn.kind === 'ayat' ? 'الآيات' : L.matn.kind === 'qa' ? 'نص الكتاب' : 'نص المتن', 'matn', `<div class="card matn">${h}</div>`]);
  }
  if (L.summary && L.summary.length) S.push(['sum', 'الشرح', 'sum', `<div class="sum">${L.summary.map((s, k) => `<div class="card sblock" id="u-${k}"><h3>${md(s.title)}</h3>${s.lead ? `<p class="ld">${md(s.lead)}</p>` : ''}${s.def ? `<div class="def">${md(s.def)}</div>` : ''}${s.items.length ? `<ul class="items${s.madhab ? ' mad' : ''}">${s.items.map((it) => `<li><b class="h">${md(it.h)}</b>${md(it.p)}</li>`).join('')}</ul>` : ''}${s.note ? `<div class="note">${s.noteTitle ? `<b class="nt">${md(s.noteTitle)}: </b>` : ''}${md(s.note)}</div>` : ''}</div>`).join('')}</div>`]);
  if (L.examples && L.examples.length) S.push(['ev', 'الأدلة والشواهد', 'ev', L.examples.map((e, k) => `<div class="ev ${e.kind}" id="e-${k}">${e.shahid ? `<span class="sh">${md(e.shahid)}</span>` : ''}<div class="txt">${e.kind === 'quran' ? `﴿${esc(e.text)}﴾` : e.kind === 'poem' ? (Array.isArray(e.text) ? e.text.map(esc).join(' &nbsp;…&nbsp; ') : esc(e.text)) : `«${esc(e.text)}»`}</div><div class="ref">${e.kind === 'quran' ? 'سورة ' : ''}${esc(Array.isArray(e.ref) ? e.ref.join('، ') : e.ref || '')}</div>${e.note ? `<p style="margin:6px 0 0">${md(e.note)}</p>` : ''}${e.rows ? tableHTML(['الكلمة', 'الشاهد', 'الإعراب'].slice(0, e.rows[0].length), e.rows) : ''}</div>`).join('')]);
  if (L.masail && L.masail.length) S.push(['masail', 'مسائل محلولة', 'table', `<div class="qz">${L.masail.map(masalaHTML).join('')}</div>`]);
  if (L.maps && L.maps.length) S.push(['map', 'التشجير', 'map', (L.files.map ? `<div class="toggle"><a class="btn sm gold" href="${url(L.files.map.p)}" target="_blank" rel="noopener">${I('pdf')} التشجير للطباعة <small>(${fmtSize(L.files.map.n)})</small></a><a class="btn sm ghost" href="#maps-${key}">${I('map')} تشجير كل الدروس</a></div>` : '') + L.maps.map((m, k) => `<div class="card" id="mp-${k}" style="margin-bottom:14px">${L.maps.length > 1 ? `<p class="maptitle">${esc(m.title)}</p>` : ''}<ul class="tree">${treeHTML(m.node)}</ul></div>`).join('')]);
  if (L.quiz && L.quiz.length) S.push(['quiz', L.comp ? 'التقويم الشامل' : 'التقويم', 'quiz', `<div class="toggle"><button type="button" class="btn sm ghost" id="revealAll">${I('eye')} إظهار كل الإجابات</button><a class="btn sm gold" href="#test-${key}-${L.no}">${I('quiz')} اختبر نفسك في هذا الدرس</a><span class="small">اضغط على الخيار أو العبارة لتظهر الإجابة.</span></div><div class="qz" id="qz">${L.quiz.map(quizHTML).join('')}</div>`]);
  const F = L.files;
  const dl = `<ul class="files">${F.deck ? fileLink(F.deck) : ''}${F.map ? fileLink(F.map) : ''}${F.memo.map((m) => fileLink(m)).join('')}</ul>`;
  main.innerHTML = `
  <section class="band lhead"><div class="wrap">
    <div class="crumbs"><a href="#">المكتبة</a><span>‹</span><a href="#book-${key}">${esc(b.short)}</a>${L.part && !L.comp ? `<span>‹</span><span>${esc(L.part)}</span>` : ''}</div>
    <h1>${L.comp ? '' : `<span style="color:var(--ab)">الدرس ${AR(L.no)}:</span> `}${esc(L.title)}</h1>
    <div class="acts" style="display:flex;gap:10px;flex-wrap:wrap">${F.deck ? `<a class="btn gold" href="${url(F.deck.p)}" target="_blank" rel="noopener">${I('slides')} العرض التفاعلي <small>(${fmtSize(F.deck.n)})</small></a>` : ''}${F.memo[0] ? `<a class="btn ghost" href="${url(F.memo[0].p)}" target="_blank" rel="noopener">${I('pdf')} مذكرة الطالب</a>` : ''}${L.comp ? '' : `<a class="btn ghost" href="#notes-${key}-${L.no}">${I('matn')} ورقة الملاحظات</a>`}</div>
  </div></section>
  <div class="wrap lgrid">
    <nav class="toc" aria-label="أقسام الدرس">${S.map((s) => `<a href="#lesson-${key}-${no}" data-go="${s[0]}">${esc(s[1])}</a>`).join('')}<a href="#lesson-${key}-${no}" data-go="files">الملفات</a>
      <div class="tools"><button type="button" class="btn sm line" id="bigBtn">${I('big')} تكبير للعرض</button></div></nav>
    <article>
      ${S.map((s) => `<section class="lsec" id="s-${s[0]}"><h2>${I(s[2])} ${esc(s[1])}</h2>${s[3]}</section>`).join('')}
      <section class="lsec" id="s-files"><h2>${I('dl')} ملفات الدرس</h2><div class="card">${dl}</div></section>
      <nav class="pn">${prev ? `<a href="#lesson-${key}-${prev.no}"><small>السابق</small>${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a class="nx" href="#lesson-${key}-${next.no}"><small>التالي</small>${esc(next.title)}</a>` : '<span></span>'}</nav>
    </article>
  </div>`;
  $$('.toc a[data-go]').forEach((a) => a.onclick = (e) => { e.preventDefault(); $('#s-' + a.dataset.go).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
  $('#bigBtn') && ($('#bigBtn').onclick = () => document.body.classList.toggle('big'));
  const qz = $('#qz');
  if (qz) {
    qz.onclick = (e) => {
      const o = e.target.closest('.opt'); if (o) { const q = o.closest('.q'); if (q.classList.contains('done')) return; q.classList.add('done'); o.classList.add(o.dataset.c === '1' ? 'ok' : 'bad'); $$('.opt', q).forEach((x) => x.dataset.c === '1' && x.classList.add('ok')); return; }
      const t = e.target.closest('.tfi,.slot'); if (t) { t.classList.toggle('open'); return; }
      const s = e.target.closest('[data-show]'); if (s) s.closest('.it').classList.toggle('open');
    };
    $('#revealAll').onclick = (e) => { const on = qz.classList.toggle('reveal'); e.currentTarget.lastChild.textContent = on ? ' إخفاء الإجابات' : ' إظهار كل الإجابات'; };
  }
  // إبراز القسم الظاهر
  const secs = $$('.lsec'); const links = $$('.toc a[data-go]');
  const io = new IntersectionObserver((es) => { for (const en of es) if (en.isIntersecting) links.forEach((a) => a.classList.toggle('on', 's-' + a.dataset.go === en.target.id)); }, { rootMargin: '-30% 0px -60% 0px' });
  secs.forEach((s) => io.observe(s));
  arrive();
});

// ---------- ورقة الملاحظات (للطباعة) ----------
// المتن وحدةً وحدةً وتحت كل وحدة أسطر فارغة يكتب فيها الطالب خلف شيخه، أو العناوين فقط.
const NOTE_DENS = { 1: ['قليلة', 4, 10], 2: ['متوسطة', 7, 16], 3: ['كثيرة', 11, 24] };
const lines = (n) => `<div class="nlines">${'<div class="nl"></div>'.repeat(n)}</div>`;
function noteUnits(L) {
  const M = L.matn; if (!M || !M.lines.length) return [];
  if (M.kind === 'nazm') return M.lines.map((ln, k) => ({ html: `<div class="bayt"><span class="bn">${AR(M.from + k)}</span>${(Array.isArray(ln) ? ln : [ln, '']).map((s) => `<span>${md(s)}</span>`).join('')}</div>` }));
  const U = [];
  for (const p of M.lines) {
    const head = M.kind !== 'qa' && /^\*\*[^*]+\*\*$/.test(p.trim()) && p.length < 90;
    if (M.kind === 'qa' && !/^\*\*س/.test(p) && U.length) { U[U.length - 1].html += `<p>${md(p)}</p>`; continue; }
    U.push({ html: `<p${head ? ' class="nh"' : ''}>${md(p)}</p>`, head });
  }
  return U;
}
function notePage(b, L, mode, d) {
  const [, per, big] = NOTE_DENS[d];
  const heads = (L.summary || []).map((s) => s.title).filter(Boolean);
  let body;
  const U = mode === 'text' ? noteUnits(L) : [];
  if (U.length) body = `<div class="matn nmatn">${U.map((u) => `<div class="nu">${u.html}${u.head ? '' : lines(per)}</div>`).join('')}</div>`;
  else if (heads.length) body = heads.map((h) => `<div class="nu"><h3 class="nt">${md(h)}</h3>${lines(big)}</div>`).join('');
  else body = `<div class="nu">${lines(big * 2)}</div>`;
  return `<section class="npage">
    <header class="nhead"><div><span class="nb">${esc(b.name)}</span><h2>${L.comp ? '' : `الدرس ${AR(L.no)}: `}${esc(L.title)}</h2></div>
</header>
    ${body}
    <footer class="nfoot">المكتبة العلمية — ملاحظاتي في ${esc(b.short)}</footer></section>`;
}
route(/^notes-([a-z0-9]+)(?:-(\d+))?$/, async (key, no) => {
  const b = byKey[key]; if (!b) { location.hash = ''; return; }
  main.innerHTML = '<div class="loading"><div class="spin"></div></div>';
  await lesson(key, b.lessons[0].no); const all = await lessonCache.get(key);
  const list = no ? [all[no]].filter(Boolean) : b.lessons.filter((l) => !l.comp).map((l) => all[l.no]).filter(Boolean);
  if (!list.length) { location.hash = '#book-' + key; return; }
  const one = list.length === 1 && !!no, L0 = list[0];
  const hasText = list.some((L) => L.matn && L.matn.lines.length);
  const st = { mode: store.get('nMode') || 'text', d: +(local.get('nDen2') || 2) };
  if (!hasText) st.mode = 'titles';
  document.title = `ورقة الملاحظات — ${one ? L0.title : b.short}`;
  const draw = () => { $('#npages').innerHTML = list.map((L) => notePage(b, L, st.mode, st.d)).join(''); };
  main.innerHTML = `
  <section class="band lhead noprint"><div class="wrap">
    <div class="crumbs"><a href="#">المكتبة</a><span>‹</span><a href="#book-${key}">${esc(b.short)}</a>${one ? `<span>‹</span><a href="#lesson-${key}-${L0.no}">${esc(L0.title)}</a>` : ''}</div>
    <h1>ورقة الملاحظات${one ? '' : ` — ${esc(b.short)} كاملًا`}</h1>
    <p class="nlead">اطبعها واكتب ملاحظاتك تحت كل ${hasText ? 'فقرة من المتن' : 'عنوان'} وأنت تحضر الدرس عند شيخك.${one ? '' : ` ${lessonsWord(list.length)}، كل درس في صفحة جديدة.`}</p>
  </div></section>
  <div class="wrap ntools noprint">
    ${hasText ? `<div class="seg" role="group" aria-label="محتوى الورقة"><button type="button" data-m="text">مع نص المتن</button><button type="button" data-m="titles">العناوين فقط</button></div>` : ''}
    <div class="seg" role="group" aria-label="عدد الأسطر">${Object.entries(NOTE_DENS).map(([k, v]) => `<button type="button" data-d="${k}">أسطر ${v[0]}</button>`).join('')}</div>
    <button type="button" class="btn gold" id="nprint">${I('pdf')} اطبع أو احفظ PDF</button>
    ${one ? `<a class="btn line" href="#notes-${key}">ورقة الكتاب كاملًا</a>` : ''}
  </div>
  <div class="wrap"><div id="npages" class="npages"></div></div>`;
  const sync = () => { $$('[data-m]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.m === st.mode))); $$('[data-d]').forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.d === st.d))); draw(); };
  $$('[data-m]').forEach((x) => x.onclick = () => { st.mode = x.dataset.m; store.set('nMode', st.mode); sync(); });
  $$('[data-d]').forEach((x) => x.onclick = () => { st.d = +x.dataset.d; local.set('nDen2', st.d); sync(); });
  $('#nprint').onclick = () => window.print();
  sync();
});

// ---------- قسم التشجير ----------
// قائمة مستقلة لتشجير الدروس (زيادةً على وجوده داخل كل درس): معاينة الورقة، وملف PDF لكل درس، وملف مجمّع لكل كتاب.
const leavesWord = (n) => (n === 1 ? 'ورقة واحدة' : n === 2 ? 'ورقتان' : n <= 10 ? `${AR(n)} أوراق` : `${AR(n)} ورقة`);
route(/^maps$/, async () => {
  const B = CAT.books.filter((b) => b.maps);
  if (!B.length) { location.hash = ''; return; }
  document.title = 'قسم التشجير — المكتبة العلمية';
  main.innerHTML = `
  <section class="band lhead"><div class="wrap">
    <div class="crumbs"><a href="#">المكتبة</a></div>
    <h1>قسم التشجير</h1>
    <p class="nlead">تشجير الدروس وحده، في أوراق A4 عرضية جاهزة للطباعة: درسًا درسًا، أو الكتاب كله في ملف واحد.</p>
  </div></section>
  <div class="wrap spage"><div class="mbooks">${B.map((b) => `<div class="card mbook">
    <span class="mfan">${esc(b.br || b.fan)}</span><h2><a href="#maps-${b.key}">${esc(b.name)}</a></h2>
    <p class="small">${lessonsWord(b.lessons.filter((l) => l.mp).length)}، ${leavesWord(b.maps.n)}</p>
    <div class="acts"><a class="btn" href="#maps-${b.key}">${I('map')} قائمة الدروس</a>${b.maps.all ? `<a class="btn gold" href="${url(b.maps.all.p)}" target="_blank" rel="noopener">${I('pdf')} الكل في ملف واحد <small>(${fmtSize(b.maps.all.n)})</small></a>` : ''}</div></div>`).join('')}</div>
    <p class="small" style="margin-top:20px">يُضاف تشجير بقية الكتب إلى هذا القسم تباعًا، وهو موجود الآن داخل دروسها.</p></div>`;
});
route(/^maps-([a-z0-9]+)$/, async (key) => {
  const b = byKey[key]; if (!b || !b.maps) { location.hash = 'maps'; return; }
  document.title = `تشجير ${b.short} — المكتبة العلمية`;
  const list = b.lessons.filter((l) => l.mp), parts = [];
  for (const l of list) { let p = parts.find((x) => x.part === (l.part || '')); if (!p) parts.push((p = { part: l.part || '', items: [] })); p.items.push(l); }
  main.innerHTML = `
  <section class="band lhead"><div class="wrap">
    <div class="crumbs"><a href="#">المكتبة</a><span>‹</span><a href="#maps">التشجير</a><span>‹</span><a href="#book-${key}">${esc(b.short)}</a></div>
    <h1>تشجير ${esc(b.short)}</h1>
    <p class="nlead">${lessonsWord(list.length)}، ${leavesWord(b.maps.n)}. اضغط «معاينة» لترى الورقة كما ستُطبع.</p>
    ${b.maps.all ? `<div class="acts" style="margin-top:14px"><a class="btn gold" href="${url(b.maps.all.p)}" target="_blank" rel="noopener">${I('pdf')} تشجير كل الدروس في ملف واحد <small>(${fmtSize(b.maps.all.n)})</small></a></div>` : ''}
  </div></section>
  <div class="wrap spage">
    <input class="filter" id="lf" placeholder="ابحث في عناوين الدروس والتشجير…" aria-label="تصفية الدروس">
    ${parts.map((p) => `<section class="part">${p.part ? `<h2>${esc(p.part)}</h2>` : ''}<ul class="lessons">${p.items.map((l) => `
      <li class="les" data-t="${esc(norm([l.title, ...l.mt].join(' ')))}"><span class="no">${AR(l.no)}</span>
        <div><a class="t" href="#lesson-${key}-${l.no}">${esc(l.title)}</a><div class="tags mt">${l.mt.map((t) => `<span>${esc(t)}</span>`).join('')}</div></div>
        <div class="dl"><button type="button" class="btn sm ghost" data-pv="${l.no}" aria-expanded="false">${I('eye')} <span>معاينة</span></button><a class="btn sm line" href="${url(`${b.dir}/تشجير/${l.fn}.pdf`)}" target="_blank" rel="noopener" title="${fmtSize(l.mp)}">${I('pdf')} PDF</a></div>
        <div class="pv" hidden></div></li>`).join('')}</ul></section>`).join('')}
    <p class="empty" id="nores" hidden>لا يوجد درس بهذا العنوان.</p>
  </div>`;
  $$('[data-pv]').forEach((bt) => bt.onclick = async () => {
    const pv = bt.closest('.les').querySelector('.pv'), open = pv.hidden;
    pv.hidden = !open; bt.setAttribute('aria-expanded', String(open)); bt.querySelector('span').textContent = open ? 'إخفاء' : 'معاينة';
    if (!open || pv.children.length) return;
    try {
      const L = await lesson(key, +bt.dataset.pv);
      pv.innerHTML = L.maps.map((m, i) => sheetHTML(m.node, { no: L.no, title: L.title, sub: [L.label || `الدرس ${AR(L.no)}`, L.foot].filter(Boolean).join(' · '), k: i + 1, n: L.maps.length, book: b.name })).join('');
      await QF; await document.fonts.ready; fitSheets(pv);
    } catch { pv.innerHTML = '<p class="small">تعذّرت المعاينة. افتح ملف PDF.</p>'; }
  });
  $('#lf').oninput = (e) => {
    const v = norm(e.target.value.trim());
    $$('.les').forEach((li) => (li.hidden = !!v && !li.dataset.t.includes(v)));
    $$('.part').forEach((s) => (s.hidden = !$('.les:not([hidden])', s)));
    $('#nores').hidden = !!$('.les:not([hidden])');
  };
});

// ---------- اختبر نفسك ----------
// يحوّل أسئلة التقويم في الدروس إلى أسئلة مفردة: الاختيار وصح/خطأ تُصحَّح آليًّا، والكتابية يقيّمها الطالب بنفسه بعد رؤية الجواب.
const local = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* التخزين غير متاح */ } } };
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ayahHTML = (a) => (a && a.text ? `<p class="ay">﴿${esc(a.text)}﴾ <small class="small">[${esc(a.ref)}]</small></p>` : '');
function atoms(L) {
  const out = [];
  (L.quiz || []).forEach((q, qi) => {
    const base = { l: L.no, lt: L.title, comp: !!L.comp };
    if (q.type === 'mcq' && q.opts) out.push({ ...base, id: `${L.no}.${qi}`, kind: 'mcq', q: q.q, ayah: q.ayah, opts: q.opts, a: q.a, why: q.why });
    else if (q.type === 'tf' && q.items) q.items.forEach((it, k) => out.push({ ...base, id: `${L.no}.${qi}.${k}`, kind: 'tf', q: it.s, ok: !!it.ok, fix: it.fix, why: it.why, ayah: q.ayah }));
    else if (q.slots) q.slots.forEach((s, k) => out.push({ ...base, id: `${L.no}.${qi}.${k}`, kind: 'self', lead: q.q, q: s.label, a: s.a, ayah: q.ayah }));
    else if (q.items) q.items.forEach((it, k) => out.push({ ...base, id: `${L.no}.${qi}.${k}`, kind: 'self', lead: q.q, q: it.ask || it.s || '', a: it.a || '', ayah: it.ayah || q.ayah }));
  });
  return out.filter((x) => x.q);
}
const testKey = (key) => 'test:' + key;
function testStats(key) { return local.get(testKey(key)) || { runs: [], wrong: {} }; }

route(/^test-([a-z0-9]+)(?:-(\d+))?$/, async (key, no) => {
  const b = byKey[key]; if (!b) { location.hash = ''; return; }
  main.innerHTML = '<div class="loading"><div class="spin"></div></div>';
  await lesson(key, b.lessons[0].no); const all = await lessonCache.get(key);
  const pool = {}; for (const l of b.lessons) pool[l.no] = all[l.no] ? atoms(all[l.no]) : [];
  const S = testStats(key);
  document.title = `اختبر نفسك — ${b.short}`;
  const parts = []; for (const l of b.lessons) { if (!pool[l.no].length) continue; let p = parts.find((x) => x.part === (l.comp ? 'الختام' : l.part || '')); if (!p) parts.push((p = { part: l.comp ? 'الختام' : l.part || '', items: [] })); p.items.push(l); }
  const wrongIds = Object.keys(S.wrong);
  const last = S.runs[S.runs.length - 1];
  main.innerHTML = `
  <section class="band lhead"><div class="wrap">
    <div class="crumbs"><a href="#">المكتبة</a><span>‹</span><a href="#book-${key}">${esc(b.short)}</a></div>
    <h1>اختبر نفسك في ${esc(b.short)}</h1>
    <p class="nlead">أسئلة من تقويم الدروس، تتغير في كل مرة. اختر الدروس وعدد الأسئلة، وتظهر لك الإجابة الصحيحة بعد كل سؤال.</p>
  </div></section>
  <div class="wrap tsetup" id="tsetup">
    ${last ? `<div class="card tlast"><span>آخر نتيجة لك: <b>${AR(last.score)} من ${AR(last.total)}</b> (${AR(Math.round((100 * last.score) / last.total))}٪)${S.runs.length > 1 ? `، وأعلى نتيجة: <b>${AR(Math.max(...S.runs.map((r) => Math.round((100 * r.score) / r.total))))}٪</b>` : ''}.</span>${wrongIds.length ? `<button type="button" class="btn sm gold" id="redoWrong">أعد ${AR(wrongIds.length)} ${wrongIds.length > 10 ? 'سؤالًا' : 'أسئلة'} أخطأت فيها</button>` : ''}</div>` : ''}
    <div class="card">
      <h2 class="th">١. الدروس</h2>
      <div class="tquick"><button type="button" class="btn sm line" data-all="1">كل الدروس</button><button type="button" class="btn sm line" data-all="0">إلغاء التحديد</button></div>
      ${parts.map((p) => `<fieldset class="tpart">${p.part ? `<legend><label><input type="checkbox" class="pchk"> ${esc(p.part)}</label></legend>` : ''}<div class="tles">${p.items.map((l) => `<label class="tl"><input type="checkbox" class="lchk" value="${l.no}"${no ? (String(l.no) === no ? ' checked' : '') : ' checked'}><span>${l.comp ? 'التقويم الشامل' : `${AR(l.no)}. ${esc(l.title)}`}</span><small>${AR(pool[l.no].length)}</small></label>`).join('')}</div></fieldset>`).join('')}
      <h2 class="th">٢. عدد الأسئلة</h2>
      <div class="seg" role="group" aria-label="عدد الأسئلة">${[10, 20, 40, 0].map((n) => `<button type="button" data-n="${n}" aria-pressed="${n === 10}">${n ? AR(n) : 'كل الأسئلة'}</button>`).join('')}</div>
      <label class="tself"><input type="checkbox" id="withSelf" checked> مع الأسئلة الكتابية (تكتب الجواب في ذهنك ثم تقارنه بالصحيح وتقيّم نفسك)</label>
      <div class="tgo"><button type="button" class="btn gold" id="tstart">ابدأ الاختبار</button><span class="small" id="tcount"></span></div>
    </div>
  </div>
  <div class="wrap" id="trun" hidden></div>`;
  let N = 10;
  const chosen = () => $$('.lchk:checked').map((x) => +x.value);
  const avail = () => chosen().flatMap((n) => pool[n]).filter((a) => $('#withSelf').checked || a.kind !== 'self');
  const count = () => { const n = avail().length; $('#tcount').textContent = n ? `متاح ${AR(n)} سؤالًا من الدروس المختارة.` : 'اختر درسًا واحدًا على الأقل.'; $('#tstart').disabled = !n; };
  $$('.pchk').forEach((pc) => { const fs = pc.closest('fieldset'); pc.onchange = () => { $$('.lchk', fs).forEach((x) => (x.checked = pc.checked)); count(); }; });
  $$('[data-all]').forEach((bt) => bt.onclick = () => { $$('.lchk,.pchk').forEach((x) => (x.checked = bt.dataset.all === '1')); count(); });
  $$('.lchk').forEach((x) => x.onchange = count); $('#withSelf').onchange = count;
  $$('[data-n]').forEach((bt) => bt.onclick = () => { N = +bt.dataset.n; $$('[data-n]').forEach((x) => x.setAttribute('aria-pressed', String(x === bt))); });
  count();
  const begin = (qs) => { $('#tsetup').hidden = true; runTest(b, key, qs); };
  $('#tstart').onclick = () => { const A = shuffle(avail()); begin(N ? A.slice(0, N) : A); };
  $('#redoWrong') && ($('#redoWrong').onclick = () => { const ids = new Set(wrongIds); begin(shuffle(Object.values(pool).flat().filter((a) => ids.has(a.id)))); });
});

// إجابة الإكمال: تُقارن بلا تشكيل ولا همزات ولا «ال» التعريف، فلا يُخطَّأ الطالب لاختلاف الرسم.
const fillNorm = (s) => String(s).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\u0621-\u064a0-9\s]/g, ' ').trim().split(/\s+/).map((w) => w.replace(/^وال(?=..)/, '').replace(/^ال(?=..)/, '')).join(' ');
// الفراغات المتعددة تُقبل بأي ترتيب إلا إذا كان المعنى يتغير به (ord)، ولا تُحسب الكلمة الواحدة مرتين.
function fillOK(blanks, vals, ord) {
  const left = blanks.map((alts) => alts.map(fillNorm));
  if (ord) return vals.every((v, i) => { const n = fillNorm(v); return !!n && left[i].includes(n); });
  return vals.every((v) => { const n = fillNorm(v); const i = n ? left.findIndex((alts) => alts.includes(n)) : -1; if (i < 0) return false; left.splice(i, 1); return true; });
}
const fillText = (x) => { let i = 0; return md(x.q).replace(/\{\}/g, () => `<b class="fans-w">${esc(x.blanks[i++][0])}</b>`); };

// opt (لاختبارات المستويات): store مفتاح حفظ النتيجة، again وجهة «اختبار جديد»، sections عناوين الأقسام
function runTest(b, key, qs, opt = {}) {
  // كل الأسئلة في صفحة واحدة: يجيب الطالب بأي ترتيب، ويرى الصواب عند كل سؤال، ثم يعرض النتيجة متى شاء.
  const box = $('#trun'); box.hidden = false;
  const res = new Array(qs.length).fill(null);
  const kindLabel = { mcq: 'اختر الإجابة الصحيحة', tf: 'صح أم خطأ؟', fill: 'أكمل الفراغ', self: 'أجب في ذهنك، ثم اكشف الجواب' };
  const card = (x, i) => {
    let bi = 0;
    const opts = x.kind === 'mcq' ? shuffle(x.opts.map((o) => ({ o, ok: x.opts.indexOf(o) === x.a }))) : null;
    return `<div class="card tq" id="tq-${i}" data-i="${i}">
      <div class="tqh"><span class="tn">${AR(i + 1)}</span><span class="tk">${kindLabel[x.kind]}</span><a class="small" href="#lesson-${key}-${x.l}">${x.comp ? 'التقويم الشامل' : `الدرس ${AR(x.l)}`}</a></div>
      ${x.lead && x.kind === 'self' ? `<p class="tlead">${md(x.lead)}</p>` : ''}
      <div class="qq">${x.kind === 'fill' ? md(x.q).replace(/\{\}/g, () => `<input class="fin" type="text" autocomplete="off" aria-label="الفراغ ${AR(++bi)}">`) : md(x.q)}</div>${ayahHTML(x.ayah)}
      ${x.kind === 'fill' ? `<button type="button" class="btn sm ghost fchk">تحقق من الجواب</button>` : ''}
      ${x.kind === 'mcq' ? `<div class="opts">${opts.map((o) => `<button type="button" class="opt" data-ok="${o.ok ? 1 : 0}">${md(o.o)}</button>`).join('')}</div>` : ''}
      ${x.kind === 'tf' ? `<div class="opts two"><button type="button" class="opt" data-ok="${x.ok ? 1 : 0}">صح</button><button type="button" class="opt" data-ok="${x.ok ? 0 : 1}">خطأ</button></div>` : ''}
      ${x.kind === 'self' ? `<button type="button" class="btn sm ghost reveal">${I('eye')} اكشف الجواب</button><div class="tans" hidden><div class="a">${md(x.a)}</div><p class="tk">هل كان جوابك صحيحًا؟</p><div class="opts two"><button type="button" class="opt self" data-ok="1">أصبت</button><button type="button" class="opt self" data-ok="0">أخطأت</button></div></div>` : ''}
      <div class="tfb" aria-live="polite"></div>
    </div>`;
  };
  box.innerHTML = `
  <div class="trun">
    <div class="tsticky"><span id="tprog"></span><div class="tbar"><span id="tbarIn"></span></div><button type="button" class="btn sm gold" id="tfin">اعرض النتيجة</button></div>
    ${qs.map((x, i) => (opt.sections && x.g && (!i || qs[i - 1].g !== x.g) ? `<h2 class="tsec">${esc(opt.sections[x.g] || '')}</h2>` : '') + card(x, i)).join('')}
    <div class="tnext"><button type="button" class="btn gold" id="tfin2">اعرض النتيجة</button></div>
  </div>`;
  const prog = () => {
    const n = res.filter((r) => r !== null).length, ok = res.filter((r) => r === true).length;
    $('#tprog').textContent = `أجبت ${AR(n)} من ${AR(qs.length)}، الصحيح ${AR(ok)}`;
    $('#tbarIn').style.width = `${(100 * n) / qs.length}%`;
  };
  $$('.tq', box).forEach((c) => {
    const i = +c.dataset.i, x = qs[i];
    const done = (ok, btn) => {
      if (res[i] !== null) return; res[i] = ok;
      $$('.fin', c).forEach((f) => { f.disabled = true; });
      $$('.opt', c).forEach((o) => { o.disabled = true; if (!o.classList.contains('self') && o.dataset.ok === '1') o.classList.add('ok'); });
      if (!btn) { /* سؤال إكمال */ } else if (btn.classList.contains('self')) btn.classList.add(ok ? 'ok' : 'bad'); else if (!ok) btn.classList.add('bad');
      const fb = x.kind === 'mcq' ? (x.why ? md(x.why) : '') : x.kind === 'tf' ? (!x.ok && x.fix ? `الصواب: ${md(x.fix)}` : x.why ? md(x.why) : '') : x.kind === 'fill' ? `الجواب: ${fillText(x)}${x.why ? `<br>${md(x.why)}` : ''}` : '';
      const page = x.p ? `<small class="small">المرجع: ${typeof x.p === 'string' ? esc(x.p) : `${esc(b.short)}، صفحة ${AR(x.p)}`}</small>` : '';
      $('.tfb', c).innerHTML = x.kind === 'self' ? `<b class="${ok ? 'good' : 'nope'}">${ok ? 'أحسنت' : 'راجعه في الدرس'}</b>` : `<b class="${ok ? 'good' : 'nope'}">${ok ? 'أحسنت' : x.kind === 'fill' ? 'جوابك يختلف عن الحل' : 'الجواب الصحيح مُعلَّم بالأخضر'}</b>${fb ? `<span>${fb}</span>` : ''}`;
      $('.tfb', c).insertAdjacentHTML('beforeend', page + (x.kind === 'fill' && !ok ? '<button type="button" class="btn sm line fok">جوابي صحيح بلفظ آخر، احسبه لي</button>' : ''));
      const fk = $('.fok', c); fk && (fk.onclick = () => { res[i] = true; fk.remove(); c.classList.replace('is-bad', 'is-ok'); const h = $('.tfb b', c); h.className = 'good'; h.textContent = 'حُسبت لك'; prog(); });
      c.classList.add(ok ? 'is-ok' : 'is-bad'); prog();
    };
    $$('.opt', c).forEach((o) => o.onclick = () => done(o.dataset.ok === '1', o));
    const fc = $('.fchk', c), fins = $$('.fin', c);
    if (fc) {
      const check = () => { const e = fins.find((f) => !f.value.trim()); if (e) { e.focus(); return; } fc.hidden = true; done(fillOK(x.blanks, fins.map((f) => f.value), x.ord), null); };
      fc.onclick = check; fins.forEach((f, k) => f.onkeydown = (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); fins[k + 1] ? fins[k + 1].focus() : check(); } });
    }
    const rv = $('.reveal', c); rv && (rv.onclick = () => { rv.hidden = true; $('.tans', c).hidden = false; });
  });
  prog();
  const finish = () => {
    const answered = qs.map((x, i) => ({ x, ok: res[i] })).filter((r) => r.ok !== null);
    const left = qs.length - answered.length;
    if (!answered.length) { $('#tprog').textContent = 'أجب عن سؤال واحد على الأقل.'; return; }
    const score = answered.filter((r) => r.ok).length, total = answered.length, pct = Math.round((100 * score) / total);
    const SK = opt.store || key, S = testStats(SK);
    S.runs.push({ score, total, at: Date.now(), ...(opt.exam ? { x: opt.exam } : {}) }); S.runs = S.runs.slice(-20);
    for (const r of answered) { if (r.ok) delete S.wrong[r.x.id]; else S.wrong[r.x.id] = 1; }
    local.set(testKey(SK), S);
    const by = {}; for (const r of answered) { const k = r.x.l; (by[k] = by[k] || { l: k, lt: r.x.lt, comp: r.x.comp, n: 0, ok: 0 }).n++; if (r.ok) by[k].ok++; }
    const weak = Object.values(by).filter((g) => g.ok / g.n < 0.7).sort((a, c) => a.ok / a.n - c.ok / c.n);
    const wrong = answered.filter((r) => !r.ok);
    const verdict = pct >= 90 ? 'ممتاز، بارك الله فيك.' : pct >= 75 ? 'جيد جدًّا، راجع ما أخطأت فيه.' : pct >= 50 ? 'جيد، وتحتاج مراجعة الدروس المذكورة أدناه.' : 'راجع الدروس المذكورة أدناه ثم أعد الاختبار.';
    box.innerHTML = `
    <div class="trun">
      <div class="card tres"><div class="ring" style="--p:${pct}"><b>${AR(pct)}٪</b></div><div><h2>${AR(score)} من ${AR(total)}</h2><p>${verdict}${left ? ` (تركت ${AR(left)} ${left > 10 ? 'سؤالًا' : left > 2 ? 'أسئلة' : left === 2 ? 'سؤالين' : 'سؤالًا'} بلا إجابة.)` : ''}</p>
        <div class="acts">${wrong.length ? `<button type="button" class="btn gold" id="again">أعد الأسئلة التي أخطأت فيها</button>` : ''}<a class="btn ghost" href="${opt.again || `#test-${key}`}" id="newt">اختبار جديد</a></div></div></div>
      ${weak.length ? `<div class="card"><h3 class="th">دروس تحتاج مراجعة</h3><ul class="weak">${weak.map((g) => `<li><a href="#lesson-${key}-${g.l}">${g.comp ? 'التقويم الشامل' : `الدرس ${AR(g.l)}: ${esc(g.lt)}`}</a><span>${AR(g.ok)} من ${AR(g.n)}</span></li>`).join('')}</ul></div>` : ''}
      ${wrong.length ? `<div class="card"><h3 class="th">مراجعة الأخطاء</h3><ol class="rev">${wrong.map((r) => `<li><div class="qq">${r.x.kind === 'fill' ? md(r.x.q).replace(/\{\}/g, '……') : md(r.x.kind === 'self' && r.x.lead ? `${r.x.lead} — ${r.x.q}` : r.x.q)}</div><div class="a">${r.x.kind === 'mcq' ? md(r.x.opts[r.x.a]) : r.x.kind === 'tf' ? (r.x.ok ? 'العبارة صحيحة.' : `العبارة خاطئة.${r.x.fix ? ` الصواب: ${md(r.x.fix)}` : ''}`) : r.x.kind === 'fill' ? fillText(r.x) : md(r.x.a)}</div><a class="small" href="#lesson-${key}-${r.x.l}">من ${r.x.comp ? 'التقويم الشامل' : `الدرس ${AR(r.x.l)}`}</a></li>`).join('')}</ol></div>` : ''}
    </div>`;
    $('#again') && ($('#again').onclick = () => runTest(b, key, shuffle(wrong.map((r) => r.x)), { ...opt, sections: null, exam: null }));
    $('#newt').onclick = (e) => { e.preventDefault(); if (opt.again && location.hash !== opt.again) location.hash = opt.again; else render(); };
    box.scrollIntoView({ block: 'start' });
  };
  $('#tfin').onclick = finish; $('#tfin2').onclick = finish;
  box.scrollIntoView({ block: 'start' });
}

// ---------- اختبارات المستويات ----------
const LV_SEC = { mcq: 'السؤال الأول: اختر الإجابة الصحيحة', tf: 'السؤال الثاني: صح أم خطأ', fill: 'السؤال الثالث: أكمل ما يلي', essay: 'السؤال الرابع: مقالي' };
const LV_KIND = { mcq: 'اختيار من متعدد', tf: 'صح وخطأ', fill: 'أكمل الفراغ', essay: 'مقالي' };
route(/^level-([a-z0-9]+)-(\d+)(?:-(\d+))?$/, async (key, no, ex) => {
  const b = byKey[key]; const lv = b && (b.levels || []).find((v) => String(v.no) === no);
  if (!lv) { location.hash = b ? `#book-${key}` : ''; return; }
  main.innerHTML = '<div class="loading"><div class="spin"></div></div>';
  const V = await getJSON(`data/levels/${key}-${no}.json`);
  const SK = `level-${key}-${no}`, home = `#${SK}`, S = testStats(SK);
  const title = (l) => { const L = b.lessons.find((x) => x.no === l); return L ? L.title : ''; };
  V.exams.forEach((x) => x.qs.forEach((q) => { q.lt = title(q.l); }));
  const X = ex && V.exams.find((x) => x.id === ex);
  document.title = `${X ? `اختبار ${X.title} — ` : ''}${V.name} — ${b.short}`;
  const head = (h, p, extra = '') => `<section class="band lhead"><div class="wrap"><div class="crumbs"><a href="#">المكتبة</a><span>‹</span><a href="#book-${key}">${esc(b.short)}</a>${extra}</div><h1>${esc(h)}</h1><p class="nlead">${esc(p)}</p></div></section>`;
  if (X) {
    main.innerHTML = head(`${V.name}: اختبار ${X.title}`, `${AR(X.qs.length)} سؤالًا بترتيب ورقة الاختبار. يظهر لك الصواب وشرحه بعد كل إجابة.`, `<span>‹</span><a href="${home}">${esc(V.name)}</a>`) + '<div class="wrap" id="trun"></div>';
    runTest(b, key, X.qs, { store: SK, again: home, sections: LV_SEC, exam: X.id });
    window.scrollTo(0, 0);
    return;
  }
  const all = V.exams.flatMap((x) => x.qs), wrongIds = Object.keys(S.wrong);
  // السؤال المتكرر بين الاختبارات يأتي مرة واحدة في التدريب المخلوط
  const seen = new Set(), uniq = all.filter((q) => { const k = q.kind + fillNorm(q.q) + (q.kind === 'fill' ? fillNorm(q.blanks.flat().join(' ')) : ''); if (seen.has(k)) return false; seen.add(k); return true; });
  const topics = [...new Set(uniq.map((q) => q.l))].sort((p, q) => p - q);
  const lastOf = (id) => S.runs.filter((r) => r.x === id).pop();
  main.innerHTML = head(`${b.short}: ${V.name}`, `${V.scope}. أسئلة ${AR(V.exams.length)} اختبارات مع حلولها.`) + `
  <div class="wrap tsetup" id="tsetup">
    ${wrongIds.length ? `<div class="card tlast"><span>عندك أسئلة لم تتقنها بعد.</span><button type="button" class="btn sm gold" id="redoWrong">أعد ما أخطأت فيه (${AR(wrongIds.length)})</button></div>` : ''}
    <div class="card"><h2 class="th">اختبار كامل</h2>
      <ul class="lvx">${V.exams.map((x) => { const r = lastOf(x.id); return `<li><a href="${home}-${x.id}"><b>${esc(x.title)}</b><small>${r ? `آخر نتيجة ${AR(Math.round((100 * r.score) / r.total))}٪` : `${AR(x.qs.length)} سؤالًا`}</small></a></li>`; }).join('')}</ul></div>
    <div class="card"><h2 class="th">تدريب من كل الاختبارات</h2>
      <div class="tquick"><button type="button" class="btn sm line" data-all="1">كل الأبواب</button><button type="button" class="btn sm line" data-all="0">إلغاء التحديد</button></div>
      <div class="tles">${topics.map((l) => `<label class="tl"><input type="checkbox" class="lchk" value="${l}" checked><span>${esc(title(l))}</span><small>${AR(uniq.filter((q) => q.l === l).length)}</small></label>`).join('')}</div>
      <h3 class="th">نوع الأسئلة</h3>
      <div class="tles">${Object.entries(LV_KIND).map(([k, n]) => `<label class="tl"><input type="checkbox" class="kchk" value="${k}" checked><span>${n}</span><small>${AR(uniq.filter((q) => q.g === k).length)}</small></label>`).join('')}</div>
      <h3 class="th">عدد الأسئلة</h3>
      <div class="seg" role="group" aria-label="عدد الأسئلة">${[10, 20, 40, 0].map((n) => `<button type="button" data-n="${n}" aria-pressed="${n === 20}">${n ? AR(n) : 'الكل'}</button>`).join('')}</div>
      <div class="tgo"><button type="button" class="btn gold" id="tstart">ابدأ التدريب</button><span class="small" id="tcount" aria-live="polite"></span></div></div>
  </div>
  <div class="wrap" id="trun" hidden></div>`;
  let N = 20;
  const avail = () => { const L = new Set($$('.lchk:checked').map((c) => +c.value)), K = new Set($$('.kchk:checked').map((c) => c.value)); return uniq.filter((q) => L.has(q.l) && K.has(q.g)); };
  const count = () => { const n = avail().length; $('#tcount').textContent = n ? `متاح ${AR(n)} سؤالًا.` : 'اختر بابًا ونوعًا واحدًا على الأقل.'; $('#tstart').disabled = !n; };
  $$('.lchk,.kchk').forEach((c) => (c.onchange = count));
  $$('[data-all]').forEach((bt) => (bt.onclick = () => { $$('.lchk').forEach((c) => (c.checked = bt.dataset.all === '1')); count(); }));
  $$('[data-n]').forEach((bt) => (bt.onclick = () => { N = +bt.dataset.n; $$('[data-n]').forEach((c) => c.setAttribute('aria-pressed', String(c === bt))); }));
  count();
  const begin = (qs) => { $('#tsetup').hidden = true; runTest(b, key, qs, { store: SK, again: home }); };
  $('#tstart').onclick = () => { const A = shuffle(avail()); begin(N ? A.slice(0, N) : A); };
  $('#redoWrong') && ($('#redoWrong').onclick = () => { const W = new Set(wrongIds); begin(shuffle(all.filter((q) => W.has(q.id)))); });
});

// ---------- البحث ----------
const SEC_MAP = { 'نص المتن': 'matn', 'نص المنظومة': 'matn', 'الشرح': 'sum', 'الأدلة والشواهد': 'ev', 'التشجير': 'map', 'التقويم': 'quiz', 'مسائل محلولة': 'masail', 'أهداف الدرس': 'goals' };
// أنواع النصوص للتصفية: كل نوع يحدد القطع التي يشملها
const KINDS = [
  ['', 'الكل', () => true],
  ['matn', 'المتن', (d) => d.s === 'نص المتن' || d.s === 'نص المنظومة'],
  ['sum', 'الشرح', (d) => d.s === 'الشرح'],
  ['def', 'التعريفات', (d) => d.k === 'def'],
  ['quran', 'الآيات', (d) => d.k === 'quran'],
  ['hadith', 'الأحاديث', (d) => d.k === 'hadith'],
  ['quiz', 'أسئلة التقويم', (d) => d.s === 'التقويم'],
  ['map', 'التشجير', (d) => d.s === 'التشجير'],
  ['masail', 'المسائل', (d) => d.s === 'مسائل محلولة'],
];
const SEC_W = { 'أهداف الدرس': 0.45, 'التقويم': 0.8 };
const hl = (parts) => parts.map((p) => (p.hl ? `<mark>${esc(p.text)}</mark>` : esc(p.text))).join('');
const lessonTitle = (b, l) => { const L = byKey[b].lessons.find((x) => x.no === l); return L ? L.title : ''; };
const lessonLabel = (b, l) => { const L = byKey[b].lessons.find((x) => x.no === l); return L ? (L.comp ? 'التقويم الشامل' : `الدرس ${AR(L.no)}: ${L.title}`) : ''; };
let TERMS = null;
const terms = () => TERMS || (TERMS = getJSON('data/terms.json').catch(() => []));
// «ما هو الفاعل؟» و«تعريف الفاعل» و«معنى الفاعل» كلها تبحث عن المصطلح «الفاعل»
const termQuery = (q) => norm(q).replace(/[؟?!.،:]/g, ' ').replace(/^\s*(ما\s+(هو|هي)|ما|تعريف|عرف|معني|معنى|المراد\s+ب)\s+/, '').trim().replace(/^ال/, '');
const bareT = (t) => norm(t).replace(/^ال/, '');
function goLesson(a) { store.set('goEl', a.dataset.a || ''); store.set('goSec', a.dataset.sec || ''); store.set('goQ', a.dataset.q || ''); }

route(/^search$/, async () => {
  document.title = 'البحث — المكتبة العلمية';
  const q0 = store.get('q') || '';
  const st = { b: store.get('sB') || '', k: store.get('sK') || '' };
  const fans = [...new Set(CAT.books.map((b) => b.fan))];
  main.innerHTML = `<section class="band"><div class="wrap pad">${searchBox('search')}
    <p class="shelp">تبحث في نصوص المتون والشروح والأدلة والتقويم في كل الكتب، بالكلمة وما يُشتق منها: «كتب» تجد «كاتب ومكتوب». ضع العبارة بين علامتي تنصيص لتجدها بنصها: <button type="button" class="linkish" data-ex='"حي على الفلاح"'>"حي على الفلاح"</button>. <a href="#terms">فهرس المصطلحات</a></p></div></section>
  <div class="wrap spage">
    <div class="kinds" role="group" aria-label="نوع النص">${KINDS.map(([k, n]) => `<button type="button" class="fan" data-k="${k}">${n}</button>`).join('')}</div>
    <div class="sbar"><label class="small" for="fb">الكتاب:</label><select id="fb"><option value="">كل الكتب</option>${fans.map((f) => `<optgroup label="${esc(f)}">${CAT.books.filter((b) => b.fan === f).map((b) => `<option value="${b.key}">${esc(b.short)}</option>`).join('')}</optgroup>`).join('')}</select><span class="small" id="cnt" aria-live="polite"></span></div>
    <div id="defs"></div>
    <div class="sresults" id="sr"></div></div>`;
  bindSearchBox(main, 'search');
  const inp = $('#sq'); inp.value = q0; $('#fb').value = st.b;
  const syncK = () => $$('.kinds .fan').forEach((x) => x.classList.toggle('on', x.dataset.k === st.k));
  let seq = 0;
  const run = async () => {
    const q = inp.value.trim(), my = ++seq; const sr = $('#sr'); store.set('q', q);
    if (!q) { sr.innerHTML = `<div class="empty">اكتب كلمة أو مسألة، مثل: «${SUGG[Math.floor(Math.random() * SUGG.length)]}».</div>`; $('#cnt').textContent = ''; $('#defs').innerHTML = ''; return; }
    if (!IX) sr.innerHTML = `<div class="loading"><div class="spin"></div><p id="prog">جارٍ تحميل نصوص الكتب…</p></div>`;
    const [ix, T] = await Promise.all([index((n) => { const p = $('#prog'); if (p) p.textContent = `جارٍ تحميل نصوص الكتب… ${AR((n / 1048576).toFixed(1))} م.ب`; }), terms()]);
    if (my !== seq) return;
    const kf = (KINDS.find((x) => x[0] === st.k) || KINDS[0])[2];
    const filter = (d) => (!st.b || d.b === st.b) && kf(d);
    // التعريف أولًا: إن طابق السؤال مصطلحًا في الفهرس
    const tq = termQuery(q);
    const D = tq.length >= 2 ? T.filter((t) => bareT(t.t) === tq && (!st.b || t.b === st.b)).slice(0, 4) : [];
    $('#defs').innerHTML = D.length ? `<div class="defs">${D.map((t) => `<div class="dcard"><span class="dk">تعريف</span><h3>${esc(t.t)}</h3><p>${md(t.d)}</p><a href="#lesson-${t.b}-${t.l}" data-a="${t.a}" data-q="${esc(q)}">${esc(byKey[t.b].short)} — ${esc(lessonLabel(t.b, t.l))}</a></div>`).join('')}</div>` : '';
    const res = search(ix, q, { limit: 200, filter });
    const groups = new Map();
    for (const r of res) { const d = ix.docs[r.i]; const sc = r.score * (SEC_W[d.s] || 1); const k = d.b + '-' + d.l; let g = groups.get(k); if (!g) groups.set(k, (g = { d, score: 0, hits: [] })); g.score += sc / (g.hits.length + 1); g.hits.push({ d, sc }); }
    const G = [...groups.values()].sort((a, b) => b.score - a.score).slice(0, 40);
    for (const g of G) g.hits.sort((a, b) => b.sc - a.sc);
    $('#cnt').textContent = G.length ? `${AR(G.length)} ${G.length > 10 ? 'درسًا' : 'دروس'}، ${AR(res.length)} موضعًا` : '';
    sr.innerHTML = G.length ? G.map((g) => { const b = byKey[g.d.b]; const top = g.hits[0].d; return `<div class="res"><h3><span class="bk">${esc(b.short)}</span><a href="#lesson-${g.d.b}-${g.d.l}" data-a="${top.a || ''}" data-sec="${SEC_MAP[top.s] || ''}" data-q="${esc(q)}">${esc(lessonLabel(g.d.b, g.d.l))}</a></h3>${g.hits.slice(0, 3).map(({ d }) => `<a class="hit" href="#lesson-${d.b}-${d.l}" data-a="${d.a || ''}" data-sec="${SEC_MAP[d.s] || ''}" data-q="${esc(q)}"><span class="sl">${esc(d.s)}${d.t && d.t !== lessonTitle(d.b, d.l) ? '، ' + esc(d.t) : ''}</span>${hl(snippet(d.x, q))}</a>`).join('')}${g.hits.length > 3 ? `<button type="button" class="linkish more-hits">و${AR(g.hits.length - 3)} ${g.hits.length - 3 > 10 ? 'موضعًا' : 'مواضع'} أخرى في الدرس</button><div class="mh" hidden>${g.hits.slice(3, 12).map(({ d }) => `<a class="hit" href="#lesson-${d.b}-${d.l}" data-a="${d.a || ''}" data-sec="${SEC_MAP[d.s] || ''}" data-q="${esc(q)}"><span class="sl">${esc(d.s)}</span>${hl(snippet(d.x, q, 160))}</a>`).join('')}</div>` : ''}</div>`; }).join('')
      : `<div class="empty"><p>لم نجد «${esc(q)}»${st.k || st.b ? ' بهذه التصفية' : ' في كتب المكتبة'}.</p><p class="small">${st.k || st.b ? '<button type="button" class="linkish" id="clr">ابحث في كل الكتب وكل الأنواع</button>، أو ' : ''}جرّب كلمة أقصر أو مرادفًا، أو <a href="#ask" id="toAsk">اسأل المساعد</a>.</p></div>`;
    $$('#sr a[data-q], #defs a[data-q]').forEach((a) => a.onclick = () => goLesson(a));
    $$('.more-hits').forEach((bt) => bt.onclick = () => { bt.nextElementSibling.hidden = false; bt.remove(); });
    const ta = $('#toAsk'); ta && (ta.onclick = () => store.set('askq', q));
    const cl = $('#clr'); cl && (cl.onclick = () => { st.k = ''; st.b = ''; $('#fb').value = ''; store.set('sK', ''); store.set('sB', ''); syncK(); run(); });
  };
  let tmr = null;
  inp.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(run, 320); });
  $('#sbox').onsubmit = (e) => { e.preventDefault(); clearTimeout(tmr); run(); };
  $$('#sbox .modes button').forEach((b) => b.dataset.m === 'ask' && (b.onclick = () => { store.set('askq', inp.value.trim()); location.hash = 'ask'; }));
  $('#fb').onchange = () => { st.b = $('#fb').value; store.set('sB', st.b); run(); };
  $$('.kinds .fan').forEach((x) => x.onclick = () => { st.k = x.dataset.k; store.set('sK', st.k); syncK(); run(); });
  $$('[data-ex]').forEach((x) => x.onclick = () => { inp.value = x.dataset.ex; run(); });
  syncK(); run(); if (!q0) inp.focus();
});

// ---------- فهرس المصطلحات ----------
route(/^terms$/, async () => {
  document.title = 'فهرس المصطلحات — المكتبة العلمية';
  main.innerHTML = '<div class="loading"><div class="spin"></div></div>';
  const T = await terms();
  const letter = (t) => { const c = bareT(t.t)[0] || ''; return c === 'ا' ? 'ا' : c; };
  const fans = [...new Set(CAT.books.map((b) => b.fan))];
  main.innerHTML = `
  <section class="band lhead"><div class="wrap">
    <div class="crumbs"><a href="#">المكتبة</a><span>‹</span><a href="#search">البحث</a></div>
    <h1>فهرس المصطلحات</h1>
    <p class="nlead">${AR(T.length)} تعريفًا من كتب المكتبة، مرتبة على حروف الهجاء بلا «ال». اضغط على المصدر لتفتح الدرس عند التعريف نفسه.</p>
  </div></section>
  <div class="wrap spage">
    <div class="sbar"><input class="filter" id="tf" placeholder="ابحث عن مصطلح…" aria-label="تصفية المصطلحات" style="flex:1;min-width:200px"><select id="tb" aria-label="الكتاب"><option value="">كل الكتب</option>${fans.map((f) => `<optgroup label="${esc(f)}">${CAT.books.filter((b) => b.fan === f && T.some((t) => t.b === b.key)).map((b) => `<option value="${b.key}">${esc(b.short)}</option>`).join('')}</optgroup>`).join('')}</select></div>
    <nav class="letters" aria-label="الحروف"></nav>
    <div id="tl"></div>
  </div>`;
  const draw = () => {
    const f = norm($('#tf').value.trim()).replace(/^ال/, ''), bk = $('#tb').value;
    const list = T.filter((t) => (!bk || t.b === bk) && (!f || bareT(t.t).includes(f)));
    const by = new Map(); for (const t of list) { const l = letter(t); if (!by.has(l)) by.set(l, []); by.get(l).push(t); }
    $('.letters').innerHTML = [...by.keys()].map((l) => `<a href="#terms" data-l="${l}">${l}</a>`).join('');
    $('#tl').innerHTML = list.length ? [...by].map(([l, items]) => `<section class="tsec" id="L-${l}"><h2>${l}</h2><dl class="terms">${items.map((t) => `<div class="term"><dt>${esc(t.t)}</dt><dd>${md(t.d)}<a href="#lesson-${t.b}-${t.l}" data-a="${t.a}" data-q="${esc(t.t)}">${esc(byKey[t.b].short)}، ${esc(lessonLabel(t.b, t.l))}</a></dd></div>`).join('')}</dl></section>`).join('') : `<div class="empty"><p>لا يوجد مصطلح بهذا الاسم في الفهرس.</p><p class="small"><a href="#search" id="tos">ابحث عنه في نصوص الكتب</a></p></div>`;
    $$('.letters a').forEach((a) => a.onclick = (e) => { e.preventDefault(); $('#L-' + a.dataset.l).scrollIntoView(); });
    $$('#tl a[data-q]').forEach((a) => a.onclick = () => goLesson(a));
    const tos = $('#tos'); tos && (tos.onclick = () => store.set('q', $('#tf').value.trim()));
  };
  $('#tf').oninput = draw; $('#tb').onchange = draw; draw();
});

// ---------- اقتراحات أثناء الكتابة ----------
// تظهر تحت أي خانة بحث: المصطلحات وعناوين الدروس والكتب، وتعمل بالأسهم وEnter.
function suggestFor(q, T) {
  const n = norm(q).trim().replace(/^ال/, ''); if (n.length < 2) return [];
  const out = [];
  for (const t of T) { const b = bareT(t.t); if (b.startsWith(n) || (n.length > 2 && b.includes(n))) out.push({ kind: 'تعريف', label: t.t, sub: byKey[t.b].short, href: `#lesson-${t.b}-${t.l}`, a: t.a, s: b === n ? 4 : b.startsWith(n) ? 3 : 1 }); }
  for (const b of CAT.books) {
    if (norm(b.name).includes(n)) out.push({ kind: 'كتاب', label: b.short, sub: b.fan, href: `#book-${b.key}`, s: 3 });
    for (const l of b.lessons) if (!l.comp && norm(l.title).includes(n)) out.push({ kind: 'درس', label: l.title, sub: b.short, href: `#lesson-${b.key}-${l.no}`, s: norm(l.title).replace(/^ال/, '').startsWith(n) ? 2.5 : 1.5 });
  }
  const seen = new Set();
  return out.sort((a, b) => b.s - a.s).filter((x) => { const k = x.kind + x.label + x.sub; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 8);
}
function attachSuggest(form) {
  const inp = $('#sq', form); if (!inp || inp.dataset.sg) return; inp.dataset.sg = '1';
  const box = document.createElement('div'); box.className = 'sugg'; box.id = 'sugg'; box.setAttribute('role', 'listbox'); box.hidden = true;
  $('.sfield', form).appendChild(box);
  inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-autocomplete', 'list'); inp.setAttribute('aria-controls', 'sugg'); inp.setAttribute('aria-expanded', 'false');
  let items = [], cur = -1, T = [];
  terms().then((x) => (T = x));
  const close = () => { box.hidden = true; inp.setAttribute('aria-expanded', 'false'); cur = -1; };
  const mark = () => $$('.sg', box).forEach((e, i) => { e.classList.toggle('on', i === cur); e.setAttribute('aria-selected', String(i === cur)); });
  const open = () => {
    const m = form.querySelector('.modes .on'); if (m && m.dataset.m === 'ask') return close();
    items = suggestFor(inp.value, T); cur = -1;
    if (!items.length) return close();
    box.innerHTML = items.map((x, i) => `<a class="sg" role="option" id="sg-${i}" href="${x.href}" data-i="${i}"><span class="sk">${x.kind}</span><b>${esc(x.label)}</b><small>${esc(x.sub)}</small></a>`).join('');
    box.hidden = false; inp.setAttribute('aria-expanded', 'true');
    $$('.sg', box).forEach((a) => a.onmousedown = (e) => { e.preventDefault(); pick(+a.dataset.i); });
  };
  const pick = (i) => { const x = items[i]; if (!x) return; store.set('goEl', x.a || ''); store.set('goQ', x.label); close(); location.hash = x.href.slice(1); };
  inp.addEventListener('input', open);
  inp.addEventListener('keydown', (e) => {
    if (box.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); cur = Math.max(-1, Math.min(items.length - 1, cur + (e.key === 'ArrowDown' ? 1 : -1))); mark(); inp.setAttribute('aria-activedescendant', cur >= 0 ? 'sg-' + cur : ''); }
    else if (e.key === 'Enter' && cur >= 0) { e.preventDefault(); pick(cur); }
    else if (e.key === 'Escape') close();
  });
  inp.addEventListener('blur', () => setTimeout(close, 120));
  form.addEventListener('submit', close);
}

// ---------- الوصول إلى الموضع داخل الدرس ----------
// يمرّر إلى العنصر المقصود ويُبرز كلمات البحث فيه.
function markIn(el, q) {
  if (!q) return;
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  for (const tn of nodes) {
    const R = hlRanges(tn.nodeValue, q); if (!R.length) continue;
    const frag = document.createDocumentFragment(); let c = 0; const s = tn.nodeValue;
    for (const [a, z] of R) { if (a > c) frag.append(s.slice(c, a)); const m = document.createElement('mark'); m.textContent = s.slice(a, z); frag.append(m); c = z; }
    if (c < s.length) frag.append(s.slice(c));
    tn.replaceWith(frag);
  }
}
function arrive() {
  const a = store.get('goEl'), q = store.get('goQ'), sec = store.get('goSec');
  store.set('goEl', ''); store.set('goQ', ''); store.set('goSec', '');
  const el = (a && document.getElementById(a)) || (sec && document.getElementById('s-' + sec));
  if (!el) return;
  if (a) { markIn(el, q); el.classList.add('flash'); const d = el.closest('details'); if (d) d.open = true; }
  setTimeout(() => el.scrollIntoView({ block: 'center' }), 60);
}

// ---------- اسأل المكتبة ----------
const SOURCES = (docs) => `<ol class="srcs">${docs.map((d, k) => `<li><span class="cite">${AR(k + 1)}</span><span><a href="#lesson-${d.b}-${d.l}" data-sec="${SEC_MAP[d.s] || ''}" data-a="${d.a || ''}" data-q="">${esc(byKey[d.b].short)}: ${esc(lessonTitle(d.b, d.l))}</a> <span class="small">— ${esc(d.s)}${d.t && d.t !== lessonTitle(d.b, d.l) ? ' · ' + esc(d.t) : ''}</span></span></li>`).join('')}</ol>`;
function answerHTML(text, docs) {
  const body = esc(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[(\d+)\]/g, (m, n) => (docs[n - 1] ? `<a class="cite" href="#lesson-${docs[n - 1].b}-${docs[n - 1].l}">${AR(n)}</a>` : m)).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
  return body;
}
route(/^ask$/, async () => {
  document.title = 'اسأل المكتبة';
  const live = !!CAT.ask;
  main.innerHTML = `<section class="band"><div class="wrap pad" style="text-align:center"><h1 class="ruq" style="color:#f9e7b0;font-size:clamp(32px,4.4vw,46px);margin:0 0 14px">اسأل المكتبة</h1>${searchBox('ask')}</div></section>
  <div class="wrap" style="padding-top:22px">
    <div class="warn"><b>تنبيه:</b> الإجابة مستخرجة من كتب هذه المكتبة وشروحها فقط، مع ذكر الدرس الذي أُخذت منه لتراجعه بنفسك. وهي للتعلّم والمراجعة، وليست فتوى؛ فالمسائل الشخصية والنوازل يُسأل عنها أهل العلم مباشرة.</div>
    ${live ? '' : '<p class="small">المساعد الذكي لم يُفعَّل بعد، فتظهر لك الآن أقرب النصوص من الكتب لسؤالك بمراجعها.</p>'}
    <div class="qhist" id="qh"></div></div>`;
  bindSearchBox(main, 'ask');
  const inp = $('#sq'); const q0 = store.get('askq') || ''; inp.value = q0;
  const ask = async (q) => {
    const qh = $('#qh');
    const box = document.createElement('div'); box.style.display = 'grid'; box.style.gap = '10px';
    box.innerHTML = `<div class="myq">${esc(q)}</div><div class="answer"><div class="ah">${I('spark')} ${live ? 'جارٍ البحث في الكتب وصياغة الجواب…' : 'أقرب ما في الكتب لسؤالك'}</div><div class="body"><div class="spin"></div></div></div>`;
    qh.prepend(box);
    const A = $('.answer', box);
    try {
      if (live) {
        const r = await fetch(CAT.ask, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q }) });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || 'تعذّر الاتصال');
        $('.ah', A).innerHTML = `${I('spark')} الجواب من كتب المكتبة`;
        $('.body', A).innerHTML = answerHTML(j.answer, j.sources) + (j.sources.length ? SOURCES(j.sources) : '');
      } else {
        const ix = await index();
        const docs = pickContext(ix, q, 6);
        $('.body', A).innerHTML = docs.length ? docs.map((d, k) => `<p class="hit"><span class="cite">${AR(k + 1)}</span> ${hl(snippet(d.x, q, 320))}</p>`).join('') + SOURCES(docs)
          : `<p>لم أجد في كتب المكتبة ما يتعلق بهذا السؤال. جرّب صياغة أخرى بكلمات من الباب نفسه.</p>`;
      }
      $$('a[data-sec]', A).forEach((a) => a.onclick = () => goLesson(a));
    } catch (e) { $('.body', A).innerHTML = `<p>تعذّر الحصول على الجواب الآن (${esc(e.message)}). حاول بعد قليل، أو استعمل <a href="#search">البحث</a>.</p>`; }
  };
  $('#sbox').onsubmit = (e) => { e.preventDefault(); const q = inp.value.trim(); if (!q) return; store.set('askq', q); ask(q); inp.value = ''; };
  $$('#sbox .modes button').forEach((b) => b.dataset.m === 'search' && (b.onclick = () => { store.set('q', inp.value.trim()); location.hash = 'search'; }));
  if (q0 && store.get('fresh') === '1') { store.set('fresh', ''); ask(q0); inp.value = ''; } else inp.focus();
});

// ---------- الحاسبة وعن المكتبة ----------
route(/^calc$/, async () => {
  document.title = 'حاسبة المواريث التعليمية';
  const ext = /^https?:/.test(CAT.calc);
  main.innerHTML = `<div class="wrap" style="padding-top:22px"><div class="sec-h"><h2>حاسبة المواريث التعليمية</h2><a class="btn sm line" href="${esc(CAT.calc)}" target="_blank" rel="noopener">افتحها في صفحة مستقلة</a></div>${ext ? `<div class="card step"><span class="n">${I('calc')}</span><div><h3>أدخل الورثة فتظهر المسألة محلولة خطوة خطوة</h3><p>الفروض والتعصيب والحجب والتأصيل والعول والرد، بجدول المسألة ووضع العرض في الفصل.</p><p><a class="btn" href="${esc(CAT.calc)}" target="_blank" rel="noopener">${I('calc')} افتح الحاسبة</a></p></div></div>` : `<iframe class="calc" src="${esc(CAT.calc)}" title="حاسبة المواريث"></iframe>`}</div>`;
});
route(/^about$/, async () => {
  document.title = 'عن المكتبة';
  main.innerHTML = `<div class="wrap prose" style="padding-top:26px">
  <div class="sec-h"><h2>عن المكتبة</h2></div>
  <p>${esc(CAT.title)}: حقائب تعليمية لمتون العلم الشرعي، للمعلم الذي يشرح أولًا، ولطالب العلم المبتدئ. لكل كتاب: عرض تفاعلي لكل درس، ومذكرة للطالب محلولة وغير محلولة، وتقويم بنموذج إجابته، وتشجير يجمع الدرس.</p>
  <h2>منهج الإعداد</h2><ul>
  <li>نص المتن مشكول تشكيلًا تامًّا، ومقابل على طبعته المعتمدة، والفروق في الهامش.</li>
  <li>الآيات بالرسم العثماني منقولة من مصحف المدينة (موسوعة القرآن الكريم) بأرقامها، ولا تُكتب من الذاكرة.</li>
  <li>الأحاديث بمصادرها وأرقامها، وفي كتب الفقه أقوال المذاهب الأربعة في المسائل الخلافية.</li>
  <li>الشرح من الشروح المعتمدة المذكورة في صفحة كل كتاب.</li></ul>
  <h2>البحث والمساعد</h2>
  <p>البحث يجري في نصوص الدروس كلها (المتون والشرح والأدلة والتشجير والتقويم) ويتجاهل التشكيل والهمزات. والمساعد يجيب من هذه النصوص وحدها ويذكر الدرس الذي أخذ منه؛ فإن لم يجد الجواب فيها قال ذلك ولم يجتهد من عنده. وهو للتعلم والمراجعة، لا للفتوى.</p>
  <h2>للمعلم</h2><ul>
  <li>العروض لـPowerPoint على الحاسب، وفيها أسئلة تفاعلية بالنقر وفهرس للتنقل.</li>
  <li>ثبّت خطوط العروض مرة واحدة على جهاز العرض (مجلد «خطوط» في حقيبة التحفة السنية).</li>
  <li>كل كتاب يُضاف إلى المستودع يظهر هنا تلقائيًّا بدروسه وملفاته وحقيبته.</li></ul>
  <p class="small">آخر تحديث للمكتبة: ${esc(CAT.built)}</p></div>`;
});

// ---------- البدء ----------
(async () => {
  try {
    CAT = await getJSON('data/catalog.json');
    CAT.books.forEach((b) => (byKey[b.key] = b));
    if (CAT.books.some((b) => b.maps)) $('#nav-maps').hidden = false;
    if (CAT.calc) $('#nav-calc').hidden = false;
    render();
  } catch (e) { main.innerHTML = '<div class="wrap empty"><p>تعذّر تحميل فهرس المكتبة. تحقّق من الاتصال وأعد المحاولة.</p></div>'; }
})();
}
