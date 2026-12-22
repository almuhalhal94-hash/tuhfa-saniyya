// أدوات الآيات لسلسلة كتب العقيدة: الآية تُسحب من quran-json بالرسم العثماني، ولا تُكتب باليد.
// q('39:3', 'والذين', 'زلفى') أو q('39:3', 6, 17)؛ وw() تعيد مدى الكلمات للأدلة: { quran: '39:3', words: w('39:3', 'ما نعبدهم', 'زلفى') }
const QURAN = require('quran-json/dist/quran.json');
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
// هيكل الكلمة بلا حركات ولا حروف مد ولا همزات، ليلتقي الرسم الإملائي بالعثماني
const sk = (s) => s.replace(/[^ء-يٱ]/g, '').replace(/[ءآأؤإئاوىيٱـ]/g, '').replace(/ة/g, 'ت');
const words = (ref) => { const [s, v] = ref.split(':').map(Number); return QURAN[s - 1].verses[v - 1].text.replace('۞', '').trim().split(/\s+/); };
function find(ref, t, from = 0) {
  const W = words(ref).map(sk), P = t.trim().split(/\s+/).map(sk);
  for (let i = from; i + P.length <= W.length; i++) if (P.every((p, k) => p === W[i + k])) return [i + 1, i + P.length];
  throw new Error(`لم أجد «${t}» في ${ref}: ${words(ref).map((x, i) => i + 1 + ':' + x).join(' ')}`);
}
function w(ref, a, b) {
  const n = words(ref).length;
  const i = a == null ? 1 : typeof a === 'number' ? a : find(ref, a)[0];
  const j = b == null ? (typeof a === 'string' && b === undefined ? find(ref, a)[1] : n) : typeof b === 'number' ? b : find(ref, b, i - 1)[1];
  return [i, j];
}
// q(ref): الآية كلها، q(ref, 'عبارة'): العبارة وحدها، q(ref, 'أولها', 'آخرها')، q(ref, 'أولها', null): إلى آخر الآية
function q(ref, a, b) {
  const [i, j] = a === undefined ? [1, words(ref).length] : w(ref, a, b);
  return '﴿' + words(ref).slice(i - 1, j).join(' ').replace(/[ۖ-ۜ]+$/, '') + '﴾';
}
// العزو: at('39:3') ← [الزمر: ٣]
const at = (ref) => { const [s, v] = ref.split(':'); return `[${QURAN[s - 1].name.replace('الانسان', 'الإنسان')}: ${v.split('-').map(AR).join('-')}]`; };
const qa = (ref, a, b) => `${q(ref, a, b)} ${at(ref)}`;
module.exports = { q, qa, at, w, AR };
