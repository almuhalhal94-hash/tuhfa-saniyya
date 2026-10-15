// يبحث عن موضع عبارة في المصحف: node qfind.js "لا تقربوا الصلوة"
// يحذف التشكيل ويوحّد الألف، والرسم عثماني (الصلوة، السموت، الرحمن بلا ألف…) فجرّب جزءًا قصيرًا.
const Q = require('quran-json/dist/quran.json');
const norm = (t) => t.replace(/[ً-ٰٟۖ-ۭـ]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي');
const s = norm(process.argv.slice(2).join(' '));
Q.forEach((su, i) => su.verses.forEach((v, j) => { if (norm(v.text).includes(s)) console.log(`${i + 1}:${j + 1}`, su.name, '|', v.text); }));
