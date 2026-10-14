// يطبع نص كل آية مستشهد بها في دروس معينة للتحقق من مطابقة الكلمات المعربة.
// الاستخدام: node check.js 02 03 ...
const QURAN = require('quran-json/dist/quran.json');
const path = require('path');
function text(ref, words) {
  const [s, a] = ref.split(':').map(Number);
  const all = QURAN[s - 1].verses[a - 1].text.replace('۞', '').trim().split(/\s+/);
  const w = words || [1, all.length];
  return `${QURAN[s - 1].name} ${a} [${w}] / ${all.length} كلمة: ${all.slice(w[0] - 1, w[1]).join(' ')}`;
}
for (const n of process.argv.slice(2)) {
  const L = require(path.resolve('lessons', n + '.js'));
  console.log(`\n== ${n} ${L.title}`);
  for (const e of L.examples || []) if (e.quran) console.log('  ex  ', text(e.quran, e.words), '|', e.rows.map((r) => r[0]).join(' '));
  for (const q of L.quiz) {
    if (q.ayah) console.log('  quiz', text(q.ayah.ref, q.ayah.words));
    for (const it of q.items || []) if (it.ayah) console.log('  irab', text(it.ayah.ref, it.ayah.words));
  }
}
