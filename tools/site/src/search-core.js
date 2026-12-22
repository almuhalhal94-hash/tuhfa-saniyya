// محرّك البحث العربي — يعمل في المتصفح وفي خادم المساعد (Cloudflare Worker) بالكود نفسه.
// تطبيع: حذف التشكيل والتطويل، وتوحيد الهمزات والألف المقصورة والتاء المربوطة، والأرقام.
const DIAC = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/;
const MAPC = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ة': 'ه', 'ؤ': 'و', 'ئ': 'ي', '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };
const STOP = new Set('من الي الى في علي على عن ما لا هل او أو ثم ان أن إن كان كانت هو هي هذا هذه ذلك تلك التي الذي الذين اذا إذا قد لم لن مع كل بعض غير بين عند حتى اي أي ماذا كيف لماذا متى اين أين وما فما وهو وهي به بها له لها فيه فيها منه منها عليه عليها يا انه أنه انها أنها هل ام أم'.split(' ').map((w) => normWord(w)));
const PREF = ['وبال', 'فبال', 'وكال', 'وال', 'فال', 'بال', 'كال', 'ولل', 'فلل', 'لل', 'ال'];
const SUF = ['اتها', 'اته', 'ات', 'ون', 'ين', 'ان', 'ها', 'هم', 'كم', 'نا', 'يه', 'ه', 'ي'];

function normWord(w) { let o = ''; for (const c of w) { if (DIAC.test(c)) continue; o += MAPC[c] || c; } return o.toLowerCase(); }

// تطبيع مع خريطة مواضع (لإبراز الكلمات في النص الأصلي)
export function normMap(s) {
  let n = '', map = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (DIAC.test(c)) continue;
    n += (MAPC[c] || c).toLowerCase();
    map.push(i);
  }
  return { n, map };
}
export const norm = (s) => normMap(String(s || '')).n;

export function stem(t) {
  if (/^\d+$/.test(t)) return t;
  for (const p of PREF) if (t.startsWith(p) && t.length - p.length >= 2) { t = t.slice(p.length); break; }
  if (t.length >= 5 && (t[0] === 'و' || t[0] === 'ف' || t[0] === 'ب') && !/^(وجب|وقت|وضو|وصف|ورث|فرض|فعل|فقه|بيع|بطل|باب)/.test(t)) {
    // واو العطف وأخواتها: نحذفها فقط إن بقي جذر معقول
    const r = t.slice(1); if (r.length >= 4) t = r;
  }
  for (const s of SUF) if (t.endsWith(s) && t.length - s.length >= 3) { t = t.slice(0, -s.length); break; }
  return t;
}
export function tokens(s) {
  return norm(s).split(/[^ء-يa-z0-9]+/).filter((t) => t.length > 1 && !STOP.has(t));
}
export const terms = (s) => tokens(s).map(stem).filter((t) => t.length > 1);

// ---------- الجذر ----------
// استخراج تقريبي للجذر الثلاثي على طريقة ISRI (بلا معجم)، بعد التطبيع (ة→ه، ئ→ي).
// يكفي لجمع «كاتب، مكتوب، كتابة» تحت «كتب»، ويُستعمل وزنًا مساعدًا لا بديلًا عن الكلمة نفسها.
const R_P3 = ['كال', 'بال', 'ولل', 'وال'], R_P2 = ['ال', 'لل'], R_P1 = 'لبفسويتنا';
const R_S3 = ['تمل', 'همل', 'تان', 'تين', 'كمل'], R_S2 = ['ون', 'ات', 'ان', 'ين', 'تن', 'كم', 'هن', 'نا', 'يا', 'ها', 'تم', 'كن', 'ني', 'وا', 'ما', 'هم'], R_S1 = 'هيكتان';
function rSuf1(w) { return w.length > 3 && R_S1.includes(w[w.length - 1]) ? w.slice(0, -1) : w; }
function rPre1(w) { return w.length > 3 && R_P1.includes(w[0]) ? w.slice(1) : w; }
function rW4(w) {
  if (w[0] === 'م') return w.slice(1);
  if (w[1] === 'ا') return w[0] + w.slice(2);
  if ('اوي'.includes(w[2])) return w.slice(0, 2) + w[3];
  if (w[3] === 'ه') return w.slice(0, 3);
  w = rSuf1(w); if (w.length === 4) w = rPre1(w);
  return w;
}
function rW5(w) {
  if (w[2] === 'ا' && w[0] === 'ا') return w[1] + w.slice(3);
  if ('ايو'.includes(w[3]) && w[0] === 'م') return w.slice(1, 3) + w[4];
  if ('اتم'.includes(w[0]) && w[4] === 'ه') return w.slice(1, 4);
  if ('ميت'.includes(w[0]) && w[2] === 'ت') return w[1] + w.slice(3);
  if ('مت'.includes(w[0]) && w[2] === 'ا') return w[1] + w.slice(3);
  if ('او'.includes(w[2]) && w[4] === 'ه') return w.slice(0, 2) + w[3];
  if ('ام'.includes(w[0]) && w[1] === 'ن') return w.slice(2);
  if (w[3] === 'ا' && w[0] === 'ا') return w.slice(1, 3) + w[4];
  if (w[4] === 'ن' && w[3] === 'ا') return w.slice(0, 3);
  if (w[3] === 'ي' && w[0] === 'ت') return w.slice(1, 3) + w[4];
  if (w[3] === 'و' && w[0] === 'ا') return w[0] + w[2] + w[4];
  if (w[2] === 'ا' && w[1] === 'و') return w[0] + w.slice(3);
  if (w[4] === 'ه' && w[1] === 'ا') return w[0] + w.slice(2, 4);
  if (w[4] === 'ي' && w[2] === 'ا') return w.slice(0, 2) + w[3];
  w = rSuf1(w); if (w.length === 5) w = rPre1(w);
  return w.length === 4 ? rW4(w) : w;
}
function rW6(w) {
  if (w.startsWith('است') || w.startsWith('مست')) return w.slice(3);
  if (w[0] === 'م' && w[3] === 'ا' && w[5] === 'ه') return w.slice(1, 3) + w[4];
  if (w[0] === 'ا' && w[2] === 'ت' && w[4] === 'ا') return w[1] + w[3] + w[5];
  if (w[0] === 'ا' && w[3] === 'و' && w[2] === w[4]) return w[1] + w.slice(4);
  if (w[0] === 'ت' && w[2] === 'ا' && w[4] === 'ي') return w[1] + w[3] + w[5];
  w = rSuf1(w); if (w.length === 6) w = rPre1(w);
  return w.length === 5 ? rW5(w) : w.length === 4 ? rW4(w) : w;
}
export function root(w) {
  if (w.length < 4 || /[^ء-ي]/.test(w)) return w;
  for (const p of R_P3) if (w.startsWith(p) && w.length >= 6) { w = w.slice(3); break; }
  for (const p of R_P2) if (w.startsWith(p) && w.length >= 5) { w = w.slice(2); break; }
  for (const s of R_S3) if (w.endsWith(s) && w.length >= 6) { w = w.slice(0, -3); break; }
  for (const s of R_S2) if (w.endsWith(s) && w.length >= 5) { w = w.slice(0, -2); break; }
  if (w[0] === 'و' && w.length >= 4) w = w.slice(1);
  if (w.length === 4) w = rW4(w);
  else if (w.length === 5) w = rW5(w);
  else if (w.length === 6) w = rW6(w);
  else if (w.length >= 7) { w = rSuf1(w); if (w.length >= 7) w = rPre1(w); if (w.length === 6) w = rW6(w); }
  return w;
}

// عبارات بين علامتي تنصيص "…" أو «…» يجب أن ترد بنصها
const squash = (s) => ' ' + norm(s).replace(/[^ء-يa-z0-9]+/g, ' ').trim() + ' ';
export function phrases(q) { const out = []; String(q).replace(/["«“]([^"»”]{2,})["»”]/g, (_, p) => { const sq = squash(p); if (sq.trim()) out.push(sq); }); return out; }


// ---------- الفهرس ----------
// docs: [{t: عنوان, x: نص, s: قسم, ...}]
export function buildIndex(docs) {
  const inv = new Map(); const len = new Float32Array(docs.length); let tot = 0;
  docs.forEach((d, i) => {
    const tf = new Map();
    const add = (s, w) => {
      for (const tok of tokens(s)) {
        const t = stem(tok); if (t.length < 2) continue;
        tf.set(t, (tf.get(t) || 0) + w);
        const r = root(tok); if (r.length >= 3 && r !== t) tf.set('#' + r, (tf.get('#' + r) || 0) + w * 0.5);
      }
    };
    add(d.t, 2.5); add(d.x, 1); add(d.s, 0.3);
    let L = 0; for (const v of tf.values()) L += v;
    len[i] = L; tot += L;
    for (const [t, v] of tf) { let a = inv.get(t); if (!a) inv.set(t, (a = [])); a.push(i, v); }
  });
  const nx = docs.map((d) => norm(d.t + ' ' + d.x));
  return { docs, inv, len, avg: tot / Math.max(1, docs.length), keys: [...inv.keys()], nx };
}

export function search(ix, q, { limit = 30, filter = null } = {}) {
  const qtok = tokens(q), qt = [...new Set(qtok.map(stem).filter((t) => t.length > 1))];
  if (!qt.length) return [];
  const N = ix.docs.length, k1 = 1.3, b = 0.72;
  const score = new Map(), hit = new Map();
  const addTerm = (t, w, qi) => {
    const a = ix.inv.get(t); if (!a) return;
    const df = a.length / 2, idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
    for (let j = 0; j < a.length; j += 2) {
      const i = a[j]; if (filter && !filter(ix.docs[i])) continue;
      const tf = a[j + 1], s = idf * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * ix.len[i] / ix.avg));
      score.set(i, (score.get(i) || 0) + s * w);
      let h = hit.get(i); if (!h) hit.set(i, (h = new Set())); h.add(qi);
    }
  };
  const qroot = new Map(); for (const tok of qtok) { const r = root(tok); if (r.length >= 3) qroot.set(stem(tok), r); }
  qt.forEach((t, qi) => {
    addTerm(t, 1, qi);
    const r = qroot.get(t); if (r && r !== t) addTerm('#' + r, 0.35, qi);
    if (t.length >= 3) for (const k of ix.keys) if (k !== t && k[0] !== '#' && k.startsWith(t) && k.length <= t.length + 3) addTerm(k, 0.45, qi);
  });
  const nq = tokens(q).join(' '), ph = phrases(q);
  const out = [];
  for (const [i, s] of score) {
    if (ph.length) { const sx = squash(ix.docs[i].t + ' ' + ix.docs[i].x); if (!ph.every((p) => sx.includes(p))) continue; }
    const cover = hit.get(i).size / qt.length;
    let f = s * (0.4 + cover * cover);
    if (nq.length > 3 && ix.nx[i].includes(nq)) f *= 1.8;
    out.push({ i, score: f, cover });
  }
  out.sort((a, b2) => b2.score - a.score);
  return out.slice(0, limit);
}

// مقتطف مع مواضع الإبراز: يعيد [{text, hl}]
const HL_PRE = new Set(['', 'ال', 'و', 'ف', 'ب', 'ل', 'ك', 'وال', 'فال', 'بال', 'كال', 'لل', 'ولل', 'فلل', 'وب', 'فب', 'ول', 'فل']);
export function hlRanges(text, q) {
  const { n, map } = normMap(text);
  const qs = [...new Set(tokens(q).map((t) => stem(t)).filter((t) => t.length > 1))];
  const ranges = [];
  for (const t of qs) {
    let p = 0;
    while ((p = n.indexOf(t, p)) > -1) {
      let e = p + t.length; while (e < n.length && /[ء-يa-z0-9]/.test(n[e])) e++;
      let s = p; while (s > 0 && /[ء-يa-z0-9]/.test(n[s - 1])) s--;
      if (HL_PRE.has(n.slice(s, p))) ranges.push([map[s], e < map.length ? map[e] : text.length]);
      p = e;
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const r of ranges) { const l = merged[merged.length - 1]; if (l && r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else merged.push([...r]); }
  return merged;
}
export function snippet(text, q, max = 220) {
  const merged = hlRanges(text, q);
  let start = 0;
  if (merged.length && text.length > max) start = Math.max(0, merged[0][0] - Math.floor(max / 3));
  let end = Math.min(text.length, start + max);
  if (start > 0) { const sp = text.indexOf(' ', start); if (sp > -1 && sp < start + 20) start = sp + 1; }
  if (end < text.length) { const sp = text.lastIndexOf(' ', end); if (sp > start + 40) end = sp; }
  const parts = []; let cur = start;
  for (const [a, z] of merged) {
    if (z <= start || a >= end) continue;
    const A = Math.max(a, start), Z = Math.min(z, end);
    if (A > cur) parts.push({ text: text.slice(cur, A) });
    parts.push({ text: text.slice(A, Z), hl: true }); cur = Z;
  }
  if (cur < end) parts.push({ text: text.slice(cur, end) });
  if (start > 0) parts.unshift({ text: '… ' });
  if (end < text.length) parts.push({ text: ' …' });
  return parts;
}

// اختيار النصوص التي تُرسل للمساعد: الأعلى صلة مع تنويع الدروس
export function pickContext(ix, q, n = 10) {
  const res = search(ix, q, { limit: 60 });
  const per = new Map(), picked = [];
  for (const r of res) {
    const d = ix.docs[r.i], k = d.b + ':' + d.l;
    if (d.s === 'أهداف الدرس') continue;
    if ((per.get(k) || 0) >= 3) continue;
    per.set(k, (per.get(k) || 0) + 1); picked.push(r);
    if (picked.length >= n) break;
  }
  return picked.map((r) => ix.docs[r.i]);
}
