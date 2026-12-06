// بناء درس من دروس مثلث قطرب (٢–١٢) من وصف مختصر لكلماته.
// كل كلمة: { k: مفتاحها في WORDS، f/ks/d: الكلمة مضبوطة بالفتح والكسر والضم،
//   m: [معنى الفتح، معنى الكسر، معنى الضم] (من شرح الناظم)، s: [مختصرات للتشجير]، hrf: حرف المعجم، note: تنبيه بدل بيت ابن زريق }
const { NAZM, WORDS, IZ, NOTES } = require('./nazm.js');
const ORD = ['أولًا', 'ثانيًا', 'ثالثًا', 'رابعًا', 'خامسًا', 'سادسًا', 'سابعًا', 'ثامنًا'];
const line = (k) => WORDS.find((w) => w[0] === k);
const st = (n) => NAZM.slice(n - 1, n + 1).flat().join('  ✻  ');

function lesson(o) {
  const first = line(o.words[0].k)[1];
  const last = o.lastLine || line(o.words[o.words.length - 1].k)[1] + 1;
  const summary = [];
  if (o.intro) summary.push(...o.intro);
  o.words.forEach((w, i) => {
    const [, n, extra] = line(w.k);
    summary.push({
      title: `${ORD[summary.length]}: ${w.f}${w.hrf ? ` (حرف ${w.hrf})` : extra ? ' (من الزيادات)' : ''}`,
      lead: st(n),
      cols: 3,
      cards: [
        { h: w.f, p: '**بالفتح**: ' + w.m[0] },
        { h: w.ks, p: '**بالكسر**: ' + w.m[1] },
        { h: w.d, p: '**بالضم**: ' + w.m[2] },
      ],
      note: w.note || IZ[w.k].join('  ✻  '),
      noteTitle: w.note ? (w.noteTitle || 'تنبيه') : 'ابن زريق',
    });
  });
  if (o.vocab) summary.push({ title: `${ORD[summary.length]}: مفردات المقطوعات ومعناها`, rows: o.vocab });
  if (o.more) o.more.forEach((s) => summary.push({ ...s, title: `${ORD[summary.length]}: ${s.title}` }));
  return {
    book: 'qutrub',
    no: o.no,
    title: o.title,
    part: o.part,
    next: o.next,
    goals: o.goals,
    nazmFrom: first,
    nazm: NAZM.slice(first - 1, last),
    nazmNotes: NOTES.filter((x) => x.b >= first && x.b <= last),
    summary,
    examples: o.examples,
    tree: true,
    map: o.map || { t: `الدرس ${o.arNo}`, c: o.words.map((w) => ({ t: w.f, c: [
      { t: 'بالفتح', d: w.s[0] }, { t: 'بالكسر', d: w.s[1] }, { t: 'بالضم', d: w.s[2] },
    ] })) },
    quiz: o.quiz,
  };
}
module.exports = { lesson };
