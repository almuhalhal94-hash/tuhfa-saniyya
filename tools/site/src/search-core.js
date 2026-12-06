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

// ---------- الفهرس ----------
// docs: [{t: عنوان, x: نص, s: قسم, ...}]
export function buildIndex(docs) {
  const inv = new Map(); const len = new Float32Array(docs.length); let tot = 0;
  docs.forEach((d, i) => {
    const tf = new Map();
    const add = (s, w) => { for (const t of terms(s)) tf.set(t, (tf.get(t) || 0) + w); };
    add(d.t, 2.5); add(d.x, 1); add(d.s, 0.3);
    let L = 0; for (const v of tf.values()) L += v;
    len[i] = L; tot += L;
    for (const [t, v] of tf) { let a = inv.get(t); if (!a) inv.set(t, (a = [])); a.push(i, v); }
  });
  const nx = docs.map((d) => norm(d.t + ' ' + d.x));
  return { docs, inv, len, avg: tot / Math.max(1, docs.length), keys: [...inv.keys()], nx };
}

export function search(ix, q, { limit = 30, filter = null } = {}) {
  const qt = [...new Set(terms(q))];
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
  qt.forEach((t, qi) => {
    addTerm(t, 1, qi);
    if (t.length >= 3) for (const k of ix.keys) if (k !== t && k.startsWith(t) && k.length <= t.length + 3) addTerm(k, 0.45, qi);
  });
  const nq = tokens(q).join(' ');
  const out = [];
  for (const [i, s] of score) {
    const cover = hit.get(i).size / qt.length;
    let f = s * (0.4 + cover * cover);
    if (nq.length > 3 && ix.nx[i].includes(nq)) f *= 1.8;
    out.push({ i, score: f, cover });
  }
  out.sort((a, b2) => b2.score - a.score);
  return out.slice(0, limit);
}

// مقتطف مع مواضع الإبراز: يعيد [{text, hl}]
export function snippet(text, q, max = 220) {
  const { n, map } = normMap(text);
  const qs = [...new Set(tokens(q).map((t) => stem(t)).filter((t) => t.length > 1))];
  const ranges = [];
  for (const t of qs) {
    let p = 0;
    while ((p = n.indexOf(t, p)) > -1) {
      let e = p + t.length; while (e < n.length && /[ء-يa-z0-9]/.test(n[e])) e++;
      let s = p; while (s > 0 && /[ء-يa-z0-9]/.test(n[s - 1])) s--;
      ranges.push([map[s], e < map.length ? map[e] : text.length]); p = e;
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const r of ranges) { const l = merged[merged.length - 1]; if (l && r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else merged.push([...r]); }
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
