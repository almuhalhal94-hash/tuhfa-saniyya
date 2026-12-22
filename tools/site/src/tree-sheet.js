// ورقة التشجير (A4 عرضية): مصدر واحد للمعاينة في الموقع ولملفات PDF (tools/deck/tree-pdf.js).
// كل المقاسات في tree-sheet.css بوحدة cqw، فالورقة على الشاشة هي نفسها المطبوعة بأي عرض.
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BRANCH = ['#0a6e4b', '#1f6f8b', '#a8741a', '#8a3b5c', '#5b4a8b', '#2f7d5b', '#9a4f1e'];
const STAR = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="11" y="11" width="42" height="42"/><rect x="11" y="11" width="42" height="42" transform="rotate(45 32 32)"/></svg>';

// عقد أعمق من المستوى الثاني تُكتب نقاطًا داخل ورقتها
const deeper = (n) => ((n.c || []).length ? `<ul>${n.c.map((x) => `<li>${esc(x.t)}${x.d ? `: ${esc(x.d)}` : ''}${deeper(x)}</li>`).join('')}</ul>` : '');

/** node: عقدة التشجير {t, c:[{t, c:[{t, d}]}]} — meta: {no, title, sub, k, n, book, page} */
export function sheetHTML(node, meta) {
  const br = node.c || [];
  const rows = Math.max(1, ...br.map((b) => (b.c || []).length));
  return `<section class="tsheet" lang="ar" dir="rtl"><div class="ts-in">
  <header class="ts-h"><span class="ts-no">${STAR}<b>${AR(meta.no)}</b></span>
    <div class="ts-tt"><h2>${esc(meta.title)}</h2><p>${esc(meta.sub)}</p></div>
    <span class="ts-k">التشجير${meta.n > 1 ? ` ${AR(meta.k)} من ${AR(meta.n)}` : ''}</span></header>
  <div class="ts-root"><h3>${esc(node.t)}</h3></div>
  <div class="ts-br" style="--n:${br.length};--rows:${rows}">${br.map((b, i) => `<div class="ts-b" style="--c:${BRANCH[i % BRANCH.length]}">
    <h4>${esc(b.t)}</h4>
    <div class="ts-l">${(b.c || []).map((l) => `<div class="ts-lf"><div><b>${esc(l.t)}</b>${l.d ? `<span>${esc(l.d)}</span>` : ''}${deeper(l)}</div></div>`).join('')}</div></div>`).join('')}</div>
  <footer class="ts-f"><span>${esc(meta.book)}</span><span>${meta.page ? AR(meta.page) : ''}</span><span>المكتبة العلمية</span></footer>
</div></section>`;
}

// يصغّر الخط حتى يتسع النص في صندوقه. تُستدعى بعد تحميل الخطوط والورقة ظاهرة. تعيد عدد الأوراق التي لم تتسع.
export function fitSheets(root) {
  let bad = 0;
  const over = (el) => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
  const fit = (s, sel, prop, from, min, step) => {
    const els = [...s.querySelectorAll(sel)];
    let v = from;
    s.style.setProperty(prop, v);
    while (v > min && els.some(over)) { v = Math.round((v - step) * 100) / 100; s.style.setProperty(prop, v); }
    return !els.some(over);
  };
  for (const s of root.querySelectorAll('.tsheet')) {
    const ok = [
      fit(s, '.ts-tt h2', '--ft', 2.7, 1.4, 0.1),
      fit(s, '.ts-root h3', '--fr', 3.4, 1.6, 0.1),
      fit(s, '.ts-b h4', '--fb', 2.2, 1.1, 0.05),
      fit(s, '.ts-lf', '--fl', 2.1, 0.8, 0.05),
    ];
    if (ok.includes(false)) { bad++; s.dataset.over = ok.join(); }
  }
  return bad;
}
