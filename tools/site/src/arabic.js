// وصل الحروف: يمنع تقطّع الكلمة العربية عند العرض. مصدر واحد للموقع ولملفات PDF (memo.js وtree-pdf.js).
// السبب: خط الواجهة (Tajawal) تنقصه علامات الرسم العثماني (ٱ، ۡ، ۥ، ۖ …)، فيبدّل المتصفح الخط وسط الكلمة
// وينكسر وصل الحروف («ٱلۡكِتَٰبُ» تظهر «ال» منفصلة). والحل: كل كلمة قرآنية تُكتب كاملة بخط المصحف (صنف aya).
// ثم إن بُدئ الخط العريض وسط الكلمة («ل**لكذا**») يُضاف واصل خفي (ZWJ) على الجانبين، لأن Safari لا يصل عبر الوسوم.
// النص نفسه لا يتغير. لا يعتمد الملف على غيره، لأن نصه يُحقن في متصفح الطباعة (handout.js).
const Z = '\u200D'; // واصل خفي
const STRICT = /[\u0610-\u061A\u0656-\u065F\u0671\u06D6-\u06ED\u08F0-\u08F2]/; // لا توجد في خط الواجهة
const SOFT = /[\u0653\u0670]/; // موجودة فيه، لكنها قرآنية متى كانت الكلمة مشكولة
const WORD = /[\u0610-\u061A\u0620-\u065F\u0670-\u06D3\u06D5-\u06DC\u06DE-\u06ED\u200D]+/g;
const MARK = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08F2]/;

// نص الآيات مرمّز بترميز مجمع الملك فهد: التنوين المتتابع (ٗ ٞ ٖ) والسكون الصفري في الألف الفارقة؛
// ولخط Amiri Quran رموز يونيكود القياسية للعلامات نفسها (ࣰ ࣱ ࣲ ۟)، فتُبدَّل عند العرض فقط.
export const show = (t) => t.replace(/[\u0656\u0657\u065E]/g, (c) => ({ '\u0656': '\u08F2', '\u0657': '\u08F0', '\u065E': '\u08F1' }[c]))
  .replace(/\u0627\u0652/g, '\u0627\u06DF').replace(/(\u0623\u064F\u0648)\u0652(?=\u0644)/g, '$1\u06DF');

// مواضع الكلمات القرآنية في نص: [{a, z}]
export function quranRuns(text) {
  if (!STRICT.test(text) && !SOFT.test(text)) return [];
  const runs = []; let cur = null, end = -1;
  for (const m of text.matchAll(WORD)) {
    const w = m[0], marks = (w.match(/[\u064B-\u0652\u0670]/g) || []).length, letters = w.length - [...w].filter((c) => MARK.test(c) || c === Z).length;
    const voc = marks > 0 && marks >= letters * 0.34;
    const q = STRICT.test(w) || (SOFT.test(w) && marks >= letters * 0.5);
    // كلمة مشكولة بين كلمات الآية تتبعها، إلا إن كان سكونها بالرسم الإملائي (فهي من كلام المؤلف)
    const ok = q || (voc && !/[^\u0627\u0648]\u0652/.test(w));
    const joined = cur && /^\s*$/.test(text.slice(end, m.index));
    if (!joined || !ok) { if (cur && cur.q) runs.push(cur); cur = null; }
    if (ok) { if (!cur) cur = { a: m.index, z: 0, q: false }; cur.z = m.index + w.length; cur.q = cur.q || q; }
    end = m.index + w.length;
  }
  if (cur && cur.q) runs.push(cur);
  return runs;
}
// النص مقسومًا إلى قطع {t, q}؛ لملفات Word وPowerPoint حيث يُحدد الخط لكل قطعة
export function splitQuran(text) {
  const out = []; let c = 0;
  for (const r of quranRuns(text)) { if (r.a > c) out.push({ t: text.slice(c, r.a), q: false }); out.push({ t: show(text.slice(r.a, r.z)), q: true }); c = r.z; }
  if (c < text.length || !out.length) out.push({ t: text.slice(c), q: false });
  return out;
}

export function joinArabic(root, skip) {
  const LETTER = /[\u0620-\u064A\u0671-\u06D3]/, DUAL = /[\u0626\u0628\u062A-\u062E\u0633-\u0647\u0649\u064A]/;
  const INLINE = /^(B|I|EM|STRONG|SPAN|MARK|SMALL|A|U|BDI)$/;
  const SKIP = 'script,style,textarea,input,select,option,title,svg,.aya' + (skip ? ',' + skip : '');


  const blockOf = (n) => { let e = n.parentElement; while (e && INLINE.test(e.tagName) && e.parentElement) e = e.parentElement; return e; };
  const groups = new Map();
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  if (root.nodeType === 3) groups.set(blockOf(root), [root]);
  while (walk.nextNode()) {
    const n = walk.currentNode;
    if (!n.nodeValue || !/[\u0610-\u06ED]/.test(n.nodeValue) || !n.parentElement || n.parentElement.closest(SKIP)) continue;
    const b = blockOf(n);
    groups.has(b) ? groups.get(b).push(n) : groups.set(b, [n]);
  }

  for (const nodes of groups.values()) {
    // ١) الواصل الخفي بين نصين متلاصقين فصل بينهما وسم وسط الكلمة
    for (let i = 1; i < nodes.length; i++) {
      const p = nodes[i - 1], q = nodes[i];
      if (p.parentElement === q.parentElement) continue;
      const r = document.createRange(); r.setStartAfter(p); r.setEndBefore(q);
      const gap = r.cloneContents();
      if (gap.textContent || gap.querySelector('*:not(b):not(i):not(span):not(mark):not(strong):not(em):not(a)')) continue;
      let k = p.nodeValue.length - 1; while (k >= 0 && MARK.test(p.nodeValue[k])) k--;
      if (k < 0 || !(DUAL.test(p.nodeValue[k]) || p.nodeValue[k] === '\u0640') || !LETTER.test(q.nodeValue[0]) || q.nodeValue[0] === '\u0621') continue;
      const box = (n) => getComputedStyle(n.parentElement).display;
      if ((box(p) !== 'inline' && !p.parentElement.contains(q)) || (box(q) !== 'inline' && !q.parentElement.contains(p))) continue;
      p.nodeValue += Z; q.nodeValue = Z + q.nodeValue;
    }
    // ٢) مواضع الآيات في نص الفقرة كلها، ولو تخللها خط عريض
    const text = nodes.map((n) => n.nodeValue).join('');
    const runs = quranRuns(text);
    if (!runs.length) continue;
    let at = 0; // وسم خاص لا span، حتى لا تصيبه قواعد التنسيق المكتوبة لـspan في الصفحات
    for (const n of nodes) {
      const s = n.nodeValue, a0 = at; at += s.length;
      const mine = runs.map((r) => [Math.max(r.a - a0, 0), Math.min(r.z - a0, s.length)]).filter(([a, z]) => z > a);
      if (!mine.length) continue;
      const frag = document.createDocumentFragment(); let c = 0;
      for (const [a, z] of mine) {
        if (a > c) frag.append(s.slice(c, a));
        const e = document.createElement('x-aya'); e.className = 'aya'; e.textContent = show(s.slice(a, z)); frag.append(e); c = z;
      }
      if (c < s.length) frag.append(s.slice(c));
      n.replaceWith(frag);
    }
  }
}

// يراقب الصفحة ويصل كل نص جديد قبل أن يُرسم، فلا يحتاج أي موضع في الموقع إلى معالجة خاصة.
export function watchArabic(root) {
  const mo = new MutationObserver((list) => {
    const seen = new Set();
    for (const m of list) for (const n of m.addedNodes) if (n.isConnected && (n.nodeType === 1 || n.nodeType === 3)) seen.add(n);
    for (const n of seen) { let p = n.parentNode, dup = false; while (p) { if (seen.has(p)) { dup = true; break; } p = p.parentNode; } if (!dup && n.isConnected) joinArabic(n); }
    mo.takeRecords();
  });
  joinArabic(root);
  mo.observe(root, { childList: true, subtree: true });
}
