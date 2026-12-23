// اختصارات كتابة دروس الجزرية: الآية تُسحب من المصحف بالمرجع والعبارة، ولا تُكتب باليد.
const { q, w } = require('../silsila/q.js');
const { NAZM } = require('./nazm.js');
const rg = (ref, a, b) => (a === undefined ? {} : { words: w(ref, a, b) });
module.exports = {
  q,
  // أبيات الدرس من البيت a إلى البيت b
  bayt: (a, b) => ({ nazmFrom: a, nazm: NAZM.slice(a - 1, b) }),
  R: (h, p) => ({ h, p }),
  // شاهد قرآني: ay('2:255', ['من أول', 'إلى آخر'], جدول الأحكام أو نص الشاهد)
  ay: (ref, r, x) => ({ quran: ref, ...(r ? rg(ref, ...[].concat(r)) : {}), ...(Array.isArray(x) ? { rows: x } : { note: x }) }),
  mcq: (qq, opts, a, why) => ({ type: 'mcq', label: 'اختيار من متعدد', q: qq, opts, a, why }),
  T: (s, why) => ({ s, ok: true, why }),
  F: (s, fix) => ({ s, ok: false, fix }),
  tf: (...items) => ({ type: 'tf', label: 'صح أو خطأ', q: 'اضغط على كل عبارة لتعرف: صحيحة (✓) أم خاطئة (✗)؟', items }),
  sort: (qq, o) => ({ type: 'slots', label: 'صنّف', q: qq, slots: o.map(([label, a]) => ({ label, a })) }),
  ask: (...it) => ({ type: 'irab', label: 'استخرج وأجب', q: 'أجب عما يأتي:', items: it.map(([ask, a, ref, r]) => ({ ...(ref ? { ayah: { ref, ...(r ? rg(ref, ...[].concat(r)) : {}) } } : {}), ask, a })) }),
};
