// تشغيل: node muharrar38/gen-comprehensive.js  (يكتب muharrar38/28.js)
// يولّد التقويم الشامل للتفسير المحرر من أسئلة الدروس ١–٢٧
const fs = require('fs'), path = require('path');
const D = path.join(__dirname);
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const mcq = [], T = [], F = [];
for (let n = 1; n <= 27; n++) {
  const L = require(path.join(D, String(n).padStart(2, '0') + '.js'));
  const qs = L.quiz.filter((q) => q.type === 'mcq');
  for (const q of [qs[n % qs.length]])
    mcq.push({ type: 'mcq', label: `من الدرس ${AR(n)}`, q: q.q, opts: q.opts, a: q.a, ...(q.why ? { why: q.why } : {}) });
  const tf = L.quiz.find((q) => q.type === 'tf');
  if (tf) { const t = tf.items.find((i) => i.ok); const f = tf.items.find((i) => !i.ok); if (t) T.push({ ...t, n }); if (f) F.push({ ...f, n }); }
}
// صح وخطأ: ٨ شرائح، في كل شريحة عبارتان صحيحتان وخاطئتان من دروس متباعدة
const tfs = []; const step = Math.floor(Math.min(T.length, F.length) / 12) || 1;
for (let k = 0; k < 6; k++) {
  const pick = (A, j) => A[(k * 2 + j) * step + (k % step)];
  const it = [pick(T, 0), pick(F, 0), pick(F, 1), pick(T, 1)].filter(Boolean);
  if (k % 2) it.push(it.shift());
  tfs.push({ type: 'tf', label: 'صح أو خطأ · مراجعة', q: 'اضغط على كل عبارة لتعرف: صحيحة (✓) أم خاطئة (✗)؟', items: it.map(({ n, ...i }) => i) });
}
// نوزّع شرائح صح وخطأ بين أسئلة الاختيار
const quiz = []; let ti = 0;
mcq.forEach((q, i) => { quiz.push(q); if ((i + 1) % 8 === 0 && ti < tfs.length) quiz.push(tfs[ti++]); });
while (ti < tfs.length) quiz.push(tfs[ti++]);
const out = { book: 'muharrar38', no: 28, comprehensive: true, title: 'التقويم الشامل', label: 'جميع الدروس', star: 'شامل', part: 'الختام', doneText: 'انتهى التقويم الشامل لتفسير سورة الممتحنة، سورة الصف، سورة الجمعة، سورة المنافقون، سورة التغابن من التفسير المحرر', quiz };
fs.writeFileSync(path.join(D, '28.js'), '// التفسير المحرر — التقويم الشامل: سؤال من كل درس وست شرائح صح وخطأ (مولّد من أسئلة الدروس)\nmodule.exports = ' + JSON.stringify(out, null, 2) + ';\n');
console.log('mcq', mcq.length, 'tf', tfs.length, 'items', tfs.map((t) => t.items.map((i) => i.ok ? 'T' : 'F').join('')).join(' '));
