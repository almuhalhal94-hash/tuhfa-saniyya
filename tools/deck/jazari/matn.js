// متن «المقدمة الجزرية» مقسمًا على الدروس، من nazm.js (تحقيق د. عبد المحسن القاسم، ط٢ ١٤٤١هـ)
const fs = require('fs'), path = require('path');
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const LESSONS = [];
for (const f of fs.readdirSync(__dirname).filter((x) => /^\d+\.js$/.test(x)).sort()) {
  const L = require(path.join(__dirname, f));
  if (!L.nazm) continue; // التقويم الشامل
  LESSONS.push({ n: L.no, title: L.title, matn: L.nazm.map(([a, b], i) => `**${AR(L.nazmFrom + i)}.** ${a} ۝ ${b}`.replace('۝', '•')) });
}
module.exports = { LESSONS };
