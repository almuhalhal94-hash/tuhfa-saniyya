// يتحقق من حساب كل مسألة في دروس «مباحث في علم المواريث»:
// (١) كل عمود عنوانه ينتهي برقم (أصل المسألة/العول/التصحيح) مجموعه = ذلك الرقم.
// (٢) المسائل التي فيها chk: { d:'male'|'female', h:{...}, t: المجموع, s:{key:سهام}, o:{خيارات} } تُحل بمحرك الحاسبة وتقارن.
// الاستخدام: node mawarith/verify.js [أرقام الدروس]
const fs = require('fs'), path = require('path');
const M = require('./engine.js');
const num = (x) => { const t = String(x).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/,/g, ''); const m = t.match(/^\s*(\d+)\s*$/); return m ? +m[1] : null; };
const last = (h) => { const t = String(h).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)); const m = t.match(/(\d+)\s*$/); return m ? +m[1] : null; };
const want = process.argv.slice(2);
let bad = 0, n = 0, eng = 0;
for (const f of fs.readdirSync(__dirname).filter((x) => /^\d\d\.js$/.test(x)).sort()) {
  if (want.length && !want.includes(f.slice(0, 2))) continue;
  const L = require(path.join(__dirname, f));
  const all = [...(L.masail || []).map((m, i) => [`مسألة ${i + 1}`, m]), ...(L.quiz || []).flatMap((q, i) => (q.masail || []).map((m, j) => [`س${i + 1}/${j + 1}`, m]))];
  for (const [nm, m] of all) {
    if (m.cols && !m.money) m.cols.forEach((h, c) => {
      const T = last(h); if (c === 0 || T == null) return;
      const vals = m.rows.map((r) => num(r[c])).filter((v) => v != null);
      if (!vals.length) return; n++;
      const s = vals.reduce((a, b) => a + b, 0);
      if (s !== T) { bad++; console.log(`✗ ${f} ${nm}: مجموع عمود «${h}» = ${s} لا ${T}`); }
    });
    if (m.chkM) {
      // المناسخة: ms مسائل الأموات بالترتيب، dead[k] اسم الميت k في صفوف الجامعة، rows: {اسم: [[k, مفتاح المحرك], ...]}
      eng++;
      const C = m.chkM, sol = C.ms.map((c) => { const r = M.solve({ deceased: c.d, heirs: c.h, estate: 0, opts: c.o || {} }); const g = {}; r.results.forEach((o) => (g[o.key] = (g[o.key] || 0) + o.siham)); return { T: r.total, g }; });
      const gcd = (a, b) => (b ? gcd(b, a % b) : a);
      const cur = {}; Object.keys(C.rows).forEach((nmR) => (cur[nmR] = 0));
      const add = (k, w) => Object.entries(C.rows).forEach(([nmR, parts]) => parts.forEach(([i, key]) => { if (i === k) cur[nmR] += w * (sol[k].g[key] || 0); }));
      let J = sol[0].T; add(0, 1);
      for (let k = 1; k < sol.length; k++) {
        const S = cur[C.dead[k]]; cur[C.dead[k]] = 0; const g = gcd(S, sol[k].T), mul = sol[k].T / g, ws = S / g;
        J *= mul; Object.keys(cur).forEach((x) => (cur[x] *= mul)); add(k, ws);
      }
      if (C.div) { J /= C.div; Object.keys(cur).forEach((x) => (cur[x] /= C.div)); }
      let ok = J === C.t; for (const x of Object.keys(cur)) if (cur[x] !== (C.s[x] || 0)) ok = false;
      if (!ok) { bad++; console.log(`✗ ${f} ${nm}: الجامعة ${J} ${JSON.stringify(cur)} ≠ ${C.t} ${JSON.stringify(C.s)}`); }
    }
    if (m.chkC) {
      // الحمل: cases قائمة تقديرات (ورثة يُضافون إلى h)، ولكل وارث من h الأقل، والباقي موقوف
      eng++;
      const C = m.chkC, gcd = (a, b) => (b ? gcd(b, a % b) : a);
      const cs = C.cases.map((x) => { const h = { ...C.h }; Object.entries(x).forEach(([k, v]) => (h[k] = (h[k] || 0) + v)); const r = M.solve({ deceased: C.d, heirs: h, estate: 0, opts: C.o || {} }); const g = {}; r.results.forEach((o) => (g[o.key] = (g[o.key] || 0) + o.siham)); const ent = Object.fromEntries(Object.keys(C.h).map((k) => [k, ((g[k] || 0) / h[k]) * C.h[k]])); const T0 = r.total, rest = T0 - Object.values(ent).reduce((a, b) => a + b, 0);
        // الحمل كتلة واحدة لا يُصحَّح عليه: أصغر مقام يجمع كسور الورثة وكسر الحمل
        const T = [...Object.values(ent), rest].reduce((a, v) => { const d = T0 / gcd(v, T0); return (a * d) / gcd(a, d); }, 1);
        Object.keys(ent).forEach((k) => (ent[k] = (ent[k] * T) / T0)); return { T, ent }; });
      const J = cs.reduce((a, c) => (a * c.T) / gcd(a, c.T), 1), got = {};
      Object.keys(C.h).forEach((k) => (got[k] = Math.min(...cs.map((c) => (c.ent[k] * J) / c.T))));
      got.mawquf = J - Object.values(got).reduce((a, b) => a + b, 0);
      let ok = J === C.t; for (const k of new Set([...Object.keys(got), ...Object.keys(C.s)])) if ((got[k] || 0) !== (C.s[k] || 0)) ok = false;
      if (!ok) { bad++; console.log(`✗ ${f} ${nm}: الحمل ${J} ${JSON.stringify(got)} ≠ ${C.t} ${JSON.stringify(C.s)}`); }
    }
    if (m.chkR) {
      // ذوو الأرحام مع أحد الزوجين: sp 'husband'|'wife' (النصف/الربع لعدم الفرع الوارث)، والباقي لمسألة التنزيل { d, h } بالمحرك (مع الرد)
      eng++;
      const C = m.chkR, gcd = (a, b) => (b ? gcd(b, a % b) : a), base = C.sp === 'husband' ? 2 : 4, rem = base - 1;
      const r = M.solve({ deceased: C.d, heirs: C.h, estate: 0, opts: C.o || {} }); const g = {}; r.results.forEach((o) => (g[o.key] = (g[o.key] || 0) + o.siham));
      const q = gcd(rem, r.total), J = (base * r.total) / q, got = { [C.sp]: r.total / q };
      Object.keys(g).forEach((k) => (got[k] = (g[k] * rem) / q));
      let ok = J === C.t; for (const k of new Set([...Object.keys(got), ...Object.keys(C.s)])) if ((got[k] || 0) !== (C.s[k] || 0)) ok = false;
      if (!ok) { bad++; console.log(`✗ ${f} ${nm}: الأرحام ${J} ${JSON.stringify(got)} ≠ ${C.t} ${JSON.stringify(C.s)}`); }
    }
    for (const C of m.chkK ? [].concat(m.chkK) : []) {
      // الخنثى المشكل: h بقية الورثة، ks مفاتيح كل خنثى [ذكرًا، أنثى] (null = لا يرث)، mode 'wait' (يُرجى: الأضر ويوقف الباقي) أو 'half' (لا يُرجى: مجموع الحالات)
      eng++;
      const gcd = (a, b) => (b ? gcd(b, a % b) : a), n = C.ks.length, cases = [];
      for (let mask = 0; mask < 1 << n; mask++) {
        const h = { ...C.h }; const kk = C.ks.map((p, i) => p[(mask >> i) & 1]);
        kk.forEach((k) => k && (h[k] = (h[k] || 0) + 1));
        const r = M.solve({ deceased: C.d, heirs: h, estate: 0, opts: C.o || {} }); const g = {}; r.results.forEach((o) => (g[o.key] = (g[o.key] || 0) + o.siham));
        const per = (k) => (k && h[k] ? (g[k] || 0) / h[k] : 0);
        const ent = {}; Object.keys(C.h).forEach((k) => (ent[k] = per(k) * C.h[k])); kk.forEach((k, i) => (ent['k' + (i + 1)] = per(k)));
        cases.push({ T: r.total, ent });
      }
      const lcm = cases.reduce((a, c) => (a * c.T) / gcd(a, c.T), 1), got = {}; let J;
      const keys = Object.keys(cases[0].ent);
      if (C.mode === 'half') { J = lcm * cases.length; keys.forEach((k) => (got[k] = cases.reduce((a, c) => a + (c.ent[k] * lcm) / c.T, 0))); }
      else { J = lcm; keys.forEach((k) => (got[k] = Math.min(...cases.map((c) => (c.ent[k] * lcm) / c.T)))); got.mawquf = J - keys.reduce((a, k) => a + got[k], 0); }
      if (C.div) { J /= C.div; Object.keys(got).forEach((k) => (got[k] /= C.div)); }
      let ok = J === C.t; for (const k of new Set([...Object.keys(got), ...Object.keys(C.s)])) if ((got[k] || 0) !== (C.s[k] || 0)) ok = false;
      if (!ok) { bad++; console.log(`✗ ${f} ${nm}: الخنثى ${J} ${JSON.stringify(got)} ≠ ${C.t} ${JSON.stringify(C.s)}`); }
    }
    if (m.chk) {
      eng++;
      const r = M.solve({ deceased: m.chk.d, heirs: m.chk.h, estate: 0, opts: m.chk.o || {} });
      const got = {}; r.results.forEach((o) => (got[o.key] = (got[o.key] || 0) + o.siham));
      let ok = r.total === m.chk.t;
      for (const k of new Set([...Object.keys(m.chk.s), ...Object.keys(got)])) if ((got[k] || 0) !== (m.chk.s[k] || 0)) ok = false;
      if (!ok) { bad++; console.log(`✗ ${f} ${nm}: المحرك ${r.total} ${JSON.stringify(got)} ≠ ${m.chk.t} ${JSON.stringify(m.chk.s)}`); }
    }
  }
}
console.log(`${bad ? '✗' : '✓'} أعمدة: ${n}، مسائل بالمحرك: ${eng}، أخطاء: ${bad}`);
process.exit(bad ? 1 : 0);
