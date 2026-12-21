// الآيات لا تُكتب باليد: q() تسحبها من quran-json بالرسم العثماني (رواية حفص، عدّ الكوفي: البسملة آية الفاتحة الأولى)
const QURAN = require('quran-json/dist/quran.json');
function q(ref, a, b) {
  const [s, v] = ref.split(':').map(Number);
  const w = QURAN[s - 1].verses[v - 1].text.replace('۞', '').trim().split(/\s+/);
  return '﴿' + w.slice((a || 1) - 1, b ?? w.length).join(' ').replace(/[ۖ-ۜ]+$/, '') + '﴾';
}
// مدى آيات متتالية: ayat('2:1', '2:5') ← [{ref:'2:1'}, …]
function ayat(from, to) {
  const [s, a] = from.split(':').map(Number), b = Number(to.split(':')[1]);
  return Array.from({ length: b - a + 1 }, (_, i) => ({ ref: `${s}:${a + i}` }));
}
module.exports = { q, ayat };
