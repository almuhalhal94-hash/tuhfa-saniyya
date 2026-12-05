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
