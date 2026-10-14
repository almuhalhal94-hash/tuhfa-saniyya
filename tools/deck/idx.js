// يطبع كلمات الآية مرقّمة: node idx.js 11:114 9:18
const Q = require('quran-json/dist/quran.json');
for (const r of process.argv.slice(2)) { const [s, a] = r.split(':').map(Number); console.log(r, Q[s - 1].verses[a - 1].text.split(/\s+/).map((w, i) => `${i + 1}:${w}`).join(' ')); }
