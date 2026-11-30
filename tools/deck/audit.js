// يبحث عن عبارات قرآنية مكتوبة نصًّا عاديًا خارج صور الآيات (في الملخص والخريطة والأسئلة)
const Q = require('quran-json/dist/quran.json');
const path = require('path');
const norm = (s) => s.replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, '').replace(/ٱ|أ|إ|آ/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[اءو]/g, '').replace(/[^ء-ي\s]/g, ' ').replace(/\s+/g, ' ').trim();
const grams = new Map();
for (const c of Q) for (const v of c.verses) {
  const w = norm(v.text).split(' ');
  for (let i = 0; i + 3 <= w.length; i++) { const k = w.slice(i, i + 3).join(' '); if (!grams.has(k)) grams.set(k, `${c.name} ${v.id}`); }
}
const texts = (L) => {
  const out = [];
  const add = (where, s) => s && out.push([where, String(s)]);
  for (const sm of L.summary || []) { add('ملخص', sm.lead); add('ملخص', sm.def); add('ملخص', sm.note); for (const c of sm.cards || []) { add('ملخص', c.p); } for (const r of sm.rows || []) add('ملخص', r.p); }
  const walk = (n) => { add('خريطة', n.d); (n.c || []).forEach(walk); }; (L.maps || (L.map ? [L.map] : [])).forEach((m) => walk(m.map || m));
  for (const q of L.quiz || []) { add('سؤال', q.q); (q.opts || []).forEach((o) => add('سؤال', o)); (q.items || []).forEach((i) => { add('سؤال', i.s); add('سؤال', i.fix); add('إجابة', i.a); }); (q.slots || []).forEach((s) => { add('سؤال', s.label); add('إجابة', s.a); }); add('إجابة', q.why); }
  return out;
};
for (const n of process.argv.slice(2)) {
  const L = require(path.resolve('lessons', n + '.js'));
  const hits = new Set();
  for (const [where, s] of texts(L)) {
    const w = norm(s).split(' ');
    for (let i = 0; i + 3 <= w.length; i++) { const k = w.slice(i, i + 3).join(' '); if (grams.has(k)) hits.add(`${where}: «${k}» ← ${grams.get(k)}`); }
  }
  if (hits.size) console.log(`== ${n}\n  ` + [...hits].join('\n  '));
}
