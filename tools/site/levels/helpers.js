// أدوات كتابة أسئلة اختبارات المستويات: كل دالة تعيد سؤالًا واحدًا بالبنية التي تعرضها صفحة الاختبار.
// p: صفحة الكتاب، أو اسم المرجع نصًّا إن كان السؤال من غير الكتاب (كأبيات الجزرية).
const m = (l, p, q, opts, why) => {
  const a = opts.findIndex((o) => o.startsWith('*'));
  if (a < 0 || opts.filter((o) => o.startsWith('*')).length !== 1) throw new Error('سؤال اختيار بلا جواب واحد محدد: ' + q);
  return { kind: 'mcq', l, p, q, opts: opts.map((o) => o.replace(/^\*/, '')), a, why };
};
const t = (l, p, q, why) => ({ kind: 'tf', l, p, q, ok: true, why });
const x = (l, p, q, fix) => ({ kind: 'tf', l, p, q, ok: false, fix });
// إذا بدأ السؤال بـ^ فالفراغات مرتبة، ولا يُقبل قلبها (وإلا قُبلت بأي ترتيب).
// الفراغ بين معقوفين، وصيغه المقبولة يفصلها |؛ والمعقوفان المكرران [[...]] نص عادي.
const f = (l, p, src, why) => {
  const ord = src[0] === '^' ? { ord: true } : {}; if (ord.ord) src = src.slice(1);
  const blanks = [];
  const q = src.replace(/\[\[(.+?)\]\]|\[([^\]]+)\]/g, (_, lit, b) => { if (lit) return `[${lit}]`; blanks.push(b.split('|')); return '{}'; });
  if (!blanks.length) throw new Error('سؤال إكمال بلا فراغ: ' + src);
  return { kind: 'fill', l, p, q, blanks, ...ord, why };
};
const e = (l, p, q, a) => ({ kind: 'self', l, p, q, a });
module.exports = { m, t, x, f, e };
