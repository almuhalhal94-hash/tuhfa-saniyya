// تشغيل: node shurut/gen-comprehensive.js  (يكتب shurut/08.js)
// يولّد التقويم الشامل لمختصر شروط الصلاة: تشجير جامع للكتاب + تشجيرات الدروس للمراجعة، ثم أسئلة من الدروس ١–٧
const fs = require('fs'), path = require('path');
const D = path.join(__dirname);
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const N = 7, mcq = [], T = [], F = [], maps = [];
maps.push({ title: 'التشجير الجامع للكتاب', tree: true, map: { t: 'مختصر شروط الصلاة', c: [
  { t: 'الوضوء', c: [
    { t: 'شروطه عشرة', d: 'الإسلام … ودخول الوقت لمن حدثه دائم' },
    { t: 'فروضه ستة', d: 'الوجه، اليدان، الرأس، الرجلان، الترتيب، الموالاة' },
    { t: 'واجبه', d: 'التسمية مع الذكر' },
    { t: 'نواقضه ثمانية', d: 'من الخارج من السبيلين إلى الردة' },
  ] },
  { t: 'الصلاة', c: [
    { t: 'شروطها تسعة', d: 'الإسلام … والنية' },
    { t: 'أركانها أربعة عشر', d: 'من القيام إلى التسليمتين' },
    { t: 'واجباتها ثمانية', d: 'التكبيرات … والتشهد الأول وجلوسه' },
    { t: 'الفرق بينهما', d: 'الركن لا يسقط، والواجب يجبره السجود' },
  ] },
] } });
for (let n = 1; n <= N; n++) {
  const L = require(path.join(D, String(n).padStart(2, '0') + '.js'));
  maps.push({ title: `تشجير الدرس ${AR(n)}: ${L.foot || L.title}`, tree: L.tree, map: L.map });
  const qs = L.quiz.filter((q) => q.type === 'mcq');
  for (const q of [qs[n % qs.length], qs[(n + 1) % qs.length], qs[(n + 2) % qs.length]])
    mcq.push({ type: 'mcq', label: `من الدرس ${AR(n)}`, q: q.q, opts: q.opts, a: q.a });
  const tf = L.quiz.find((q) => q.type === 'tf');
  tf.items.forEach((i) => (i.ok ? T : F).push({ ...i, n }));
}
// صح وخطأ: أربع شرائح، في كل منها عبارتان صحيحتان وخاطئتان من دروس متباعدة
const tfs = [];
for (let k = 0; k < 4; k++) {
  const it = [T[2 * k], F[2 * k + 1], F[2 * k + 6], T[2 * k + 7]].filter(Boolean);
  if (k % 2) it.push(it.shift());
  tfs.push({ type: 'tf', label: 'صح أو خطأ · مراجعة', q: 'اضغط على كل عبارة لتعرف: صحيحة (✓) أم خاطئة (✗)؟', items: it.map(({ n, ...i }) => i) });
}
const quiz = []; let ti = 0;
mcq.forEach((q, i) => { quiz.push(q); if ((i + 1) % 5 === 0 && ti < tfs.length) quiz.push(tfs[ti++]); });
while (ti < tfs.length) quiz.push(tfs[ti++]);
const out = { book: 'shurut', no: 8, comprehensive: true, title: 'التقويم الشامل', label: 'جميع الدروس', star: 'شامل', part: 'الختام', doneText: 'انتهى التقويم الشامل لدروس مختصر شروط الصلاة', maps, quiz };
fs.writeFileSync(path.join(D, '08.js'), '// مختصر شروط الصلاة — التقويم الشامل: تشجير جامع وتشجيرات الدروس، ثم ثلاثة أسئلة من كل درس وأربع شرائح صح وخطأ (مولّد)\nmodule.exports = ' + JSON.stringify(out, null, 2) + ';\n');
console.log('maps', maps.length, 'mcq', mcq.length, 'tf', tfs.length, tfs.map((t) => t.items.map((i) => i.ok ? 'T' : 'F').join('')).join(' '));
// تحقق من عدم تكرار العبارات
const all = tfs.flatMap((t) => t.items.map((i) => i.s)); if (new Set(all).size !== all.length) console.warn('⚠ تكرار في صح وخطأ');
const qq = mcq.map((q) => q.q); if (new Set(qq).size !== qq.length) console.warn('⚠ تكرار في الاختيار');
