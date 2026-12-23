// يولّد التقويم الشامل لأي كتاب من سلسلة العقيدة: node silsila/comprehensive.js <مفتاح الكتاب>
// التشجير الجامع من <الكتاب>/meta.js (bigMap)، ثم تشجيرات الدروس، ثم أسئلة اختيار وصح وخطأ من كل الدروس مع التوضيح.
const fs = require('fs'), path = require('path');
const key = process.argv[2], D = path.join(__dirname, '..', key), M = require(path.join(D, 'meta.js'));
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const pad = (n) => String(n).padStart(2, '0');
const N = require(path.join(D, 'matn.js')).LESSONS.length;
const per = N <= 6 ? 4 : N <= 12 ? 3 : N <= 25 ? 2 : 1; // عدد أسئلة الاختيار من كل درس
const mcq = [], T = [], F = [];
const maps = [{ title: 'التشجير الجامع للكتاب', tree: true, bigMap: true, map: M.bigMap }];
for (let n = 1; n <= N; n++) {
  const L = require(path.join(D, pad(n) + '.js'));
  const LM = L.maps || [L.map];
  if (N <= 14) LM.forEach((m, i) => maps.push({ title: `تشجير الدرس ${AR(n)}${LM.length > 1 ? ` (${AR(i + 1)})` : ''}: ${L.foot || L.title}`, tree: true, bigMap: L.bigMap, map: m.map || m }));
  const qs = L.quiz.filter((x) => x.type === 'mcq');
  for (let k = 0; k < Math.min(per, qs.length); k++) { const x = qs[(n + k * 2 + (k * 2 >= qs.length ? 1 : 0)) % qs.length]; if (!mcq.some((y) => y.q === x.q)) mcq.push({ ...x, label: `من الدرس ${AR(n)}` }); }
  L.quiz.filter((x) => x.type === 'tf').forEach((x) => x.items.forEach((i) => (i.ok ? T : F).push(i)));
}
// spreadTf: توزيع العبارات على دروس الكتاب كلها بدل أوائلها
if (M.spreadTf) for (const A of [T, F]) { const n = Math.min(16, A.length), s = Array.from({ length: n }, (_, i) => A[Math.floor((i * A.length) / n)]); A.splice(0, A.length, ...s); }
// صح وخطأ: كل شريحة عبارتان صحيحتان وخاطئتان من دروس متباعدة
const K = Math.min(8, Math.floor(T.length / 2), Math.floor(F.length / 2)), tfs = [];
for (let k = 0; k < K; k++) {
  const it = [T[k], F[k], F[k + K], T[k + K]];
  if (k % 2) it.push(it.shift());
  tfs.push({ type: 'tf', label: 'صح أو خطأ · مراجعة', q: 'اضغط على كل عبارة لتعرف: صحيحة (✓) أم خاطئة (✗)؟', items: it });
}
const quiz = [], gap = Math.max(2, Math.ceil(mcq.length / (tfs.length + 1)));
mcq.forEach((x, i) => { quiz.push(x); if ((i + 1) % gap === 0 && tfs.length) quiz.push(tfs.shift()); });
quiz.push(...tfs);
const out = { book: key, no: N + 1, comprehensive: true, title: 'التقويم الشامل', label: 'جميع الدروس', star: 'شامل', part: 'الختام', doneText: `انتهى التقويم الشامل لدروس ${M.short}`, maps, quiz };
fs.writeFileSync(path.join(D, pad(N + 1) + '.js'), `// ${M.name} — التقويم الشامل (مولّد: node silsila/comprehensive.js ${key})\nmodule.exports = ${JSON.stringify(out, null, 2)};\n`);
console.log('التقويم الشامل:', pad(N + 1), 'تشجير', maps.length, 'أسئلة', quiz.length);
