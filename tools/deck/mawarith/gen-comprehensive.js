// تشغيل: node mawarith/gen-comprehensive.js  (يكتب mawarith/24.js)
// يولّد التقويم الشامل لمباحث في علم المواريث من أسئلة الدروس ١–٢١
const fs = require('fs'), path = require('path');
const D = path.join(__dirname);
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const mcq = [], T = [], F = [];
for (let n = 1; n <= 23; n++) {
  const L = require(path.join(D, String(n).padStart(2, '0') + '.js'));
  const qs = L.quiz.filter((q) => q.type === 'mcq');
  // سؤال حسابي من كل درس فيه حساب (مع زر الحاسبة)، وسؤال نظري
  const cq = qs.filter((q) => q.calc), tq = qs.filter((q) => !q.calc);
  const pick = cq.length ? [tq[n % tq.length] || qs[0], cq[n % cq.length]] : [qs[n % qs.length], qs[(n + 2) % qs.length]];
  for (const q of pick)
    mcq.push({ type: 'mcq', label: `من الدرس ${AR(n)}`, q: q.q, opts: q.opts, a: q.a, ...(q.calc ? { calc: true } : {}) });
  const tf = L.quiz.find((q) => q.type === 'tf');
  if (tf) { const t = tf.items.find((i) => i.ok); const f = tf.items.find((i) => !i.ok); if (t) T.push({ ...t, n }); if (f) F.push({ ...f, n }); }
}
// صح وخطأ: ٦ شرائح، في كل شريحة عبارتان صحيحتان وخاطئتان من دروس متباعدة
const tfs = [];
for (let k = 0; k < 6; k++) {
  const pick = (A, j) => A[Math.floor((k * 2 + j) * A.length / 12)];
  const it = [pick(T, 0), pick(F, 0), pick(F, 1), pick(T, 1)].filter(Boolean);
  if (k % 2) it.push(it.shift());
  tfs.push({ type: 'tf', label: 'صح أو خطأ · مراجعة', q: 'اضغط على كل عبارة لتعرف: صحيحة (✓) أم خاطئة (✗)؟', items: it.map(({ n, ...i }) => i) });
}
// نوزّع شرائح صح وخطأ بين أسئلة الاختيار
const quiz = []; let ti = 0;
mcq.forEach((q, i) => { quiz.push(q); if ((i + 1) % 5 === 0 && ti < tfs.length) quiz.push(tfs[ti++]); });
while (ti < tfs.length) quiz.push(tfs[ti++]);
const out = { book: 'mawarith', no: 24, comprehensive: true, title: 'التقويم الشامل', label: 'جميع الدروس', star: 'شامل', part: 'الختام', doneText: 'انتهى التقويم الشامل لدروس مباحث في علم المواريث', quiz };
fs.writeFileSync(path.join(D, '24.js'), '// مباحث في علم المواريث — التقويم الشامل: سؤالان من كل درس وست شرائح صح وخطأ (مولّد من أسئلة الدروس)\nmodule.exports = ' + JSON.stringify(out, null, 2) + ';\n');
console.log('mcq', mcq.length, 'tf', tfs.length, 'items', tfs.map((t) => t.items.map((i) => i.ok ? 'T' : 'F').join('')).join(' '));
