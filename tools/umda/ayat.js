// يرسم صور الآيات بالرسم العثماني من quran-json: node ayat.js specs.json outdir out.json
const D = require('path').join(__dirname, '..', 'deck') + '/';
const Q = require(D + 'node_modules/quran-json/dist/quran.json');
const Assets = require(D + 'assets.js');
const fs = require('fs');
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
(async () => {
  const specs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const A = new (Assets.Assets || Assets)(process.argv[3]);
  await A.open();
  const out = {};
  for (const sp of specs) {
    const parts = [];
    let label = '';
    for (const r of sp.refs) {
      const [s, a] = r.ref.split(':').map(Number);
      const su = Q[s - 1];
      let all = su.verses[a - 1].text.replace('۞', '').trim().split(/\s+/);
      let txt = all.join(' '), partial = false;
      if (r.words) { txt = all.slice(r.words[0] - 1, r.words[1]).join(' '); partial = r.words[0] > 1 || r.words[1] < all.length; if (!r.keepMark) txt = txt.replace(/[ۖ-ۛ]+$/, '').trim(); }
      parts.push(txt + (r.end ? ` ${AR(a)}` : ''));
      label = label ? `${label}، ${AR(a)}` : `سورة ${su.name}: ${partial ? 'من ' : ''}الآية ${AR(a)}`;
    }
    const text = `﴿${parts.join(' ')}﴾`;
    const img = await A.text(text, { size: sp.size || 40, color: sp.color || '#0A4F6E', maxW: sp.maxW || 11 });
    out[sp.id] = { ...img, label: sp.label || label, text };
  }
  await A.close();
  fs.writeFileSync(process.argv[4], JSON.stringify(out, null, 1));
  console.log(Object.keys(out).length, 'images');
})();
