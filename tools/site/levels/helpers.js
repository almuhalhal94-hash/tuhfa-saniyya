// أدوات كتابة أسئلة اختبارات المستويات: كل دالة تعيد سؤالًا واحدًا بالبنية التي تعرضها صفحة الاختبار.
const m = (l, p, q, opts, why) => {
  const a = opts.findIndex((o) => o.startsWith('*'));
  if (a < 0 || opts.filter((o) => o.startsWith('*')).length !== 1) throw new Error('سؤال اختيار بلا جواب واحد محدد: ' + q);
  return { kind: 'mcq', l, p, q, opts: opts.map((o) => o.replace(/^\*/, '')), a, why };
};
const t = (l, p, q, why) => ({ kind: 'tf', l, p, q, ok: true, why });
const x = (l, p, q, fix) => ({ kind: 'tf', l, p, q, ok: false, fix });
// الفراغ بين معقوفين، وصيغه المقبولة يفصلها |؛ والمعقوفان المكرران [[...]] نص عادي.
const f = (l, p, src, why) => {
  const blanks = [];
  const q = src.replace(/\[\[(.+?)\]\]|\[([^\]]+)\]/g, (_, lit, b) => { if (lit) return `[${lit}]`; blanks.push(b.split('|')); return '{}'; });
  if (!blanks.length) throw new Error('سؤال إكمال بلا فراغ: ' + src);
  return { kind: 'fill', l, p, q, blanks, why };
};
const e = (l, p, q, a) => ({ kind: 'self', l, p, q, a });
module.exports = { m, t, x, f, e };
