// يبني موقع «المكتبة العلمية» من بنية المستودع نفسها: كل كتاب له مجلد وملفات دروس في tools/deck/<key>/
// فإذا أُضيف كتاب جديد (مجلده + دروسه + سطره في BOOKS في gen-index.js) ظهر في الموقع تلقائيًّا بلا تعديل هنا.
// الاستخدام: node tools/site/build.js [--out _site] [--file-base URL]
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..', '..');
const DECK = path.join(ROOT, 'tools', 'deck');
const SRC = path.join(__dirname, 'src');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > -1 ? process.argv[i + 1] : d; };
const CONFIG = JSON.parse(fs.readFileSync(path.join(__dirname, 'site.config.json'), 'utf8'));
const OUT = path.resolve(ROOT, arg('--out', '_site'));
const FILE_BASE = arg('--file-base', process.env.FILE_BASE || CONFIG.fileBase);
const ASK = arg('--ask', process.env.ASK_ENDPOINT || CONFIG.askEndpoint || '');
const PKG_BASE = arg('--package-base', CONFIG.packageBase);

// ---------- قراءة سجل الكتب من أدوات البناء (مصدر واحد للحقيقة) ----------
function extractObject(file, name) {
  const s = fs.readFileSync(file, 'utf8');
  const i = s.indexOf(`const ${name} = {`);
  if (i < 0) return {};
  let j = s.indexOf('{', i), depth = 0, q = null;
  for (let k = j; k < s.length; k++) {
    const c = s[k];
    if (q) { if (c === '\\') { k++; continue; } if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === '{') depth++;
    else if (c === '}' && --depth === 0) {
      try { return vm.runInNewContext('(' + s.slice(j, k + 1) + ')', { AR: (n) => String(n) }); } catch (e) { console.warn('تعذر قراءة', name, 'من', file, e.message); return {}; }
    }
  }
  return {};
}
const IDX = extractObject(path.join(DECK, 'gen-index.js'), 'BOOKS');
const BLD = extractObject(path.join(DECK, 'build.js'), 'BOOKS');
const EXTRA = CONFIG.books || {};

// ترتيب الفنون في الصفحة الرئيسة
const FAN_ORDER = ['التفسير', 'العقيدة', 'الأذكار', 'الفقه', 'الفرائض', 'أصول الفقه', 'مصطلح الحديث', 'التجويد', 'اللغة'];
// علوم اللغة يجمعها فن واحد «اللغة»، وفروعه تظهر شارةً على الكتاب وتصفيةً فرعية (بطلب الشيخ 2026-12-14).
const BRANCH = { 'النحو': 'اللغة', 'الصرف': 'اللغة', 'البلاغة': 'اللغة', 'متن اللغة': 'اللغة' };
const BR_ORDER = ['النحو', 'الصرف', 'البلاغة', 'متن اللغة'];
const branchOf = (badge) => (badge === 'اللغة' ? 'متن اللغة' : badge);

const QURAN = (() => { try { return require(require.resolve('quran-json/dist/quran.json', { paths: [DECK] })); } catch { return require('quran-json/dist/quran.json'); } })();
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
function ayah(ref, words) {
  const [s, a] = String(ref).split(':').map(Number);
  const sura = QURAN[s - 1];
  if (!sura || !sura.verses[a - 1]) return null;
  let text = sura.verses[a - 1].text.replace('۞', '').trim();
  let partial = false;
  if (words) {
    const all = text.split(/\s+/);
    text = all.slice(words[0] - 1, words[1]).join(' ').replace(/[ۖ-ۜ]+$/, '').trim();
    partial = words[0] > 1 || words[1] < all.length;
  }
  return { text, ref: `${sura.name}: ${partial ? 'من ' : ''}${AR(a)}`, s, a };
}

const exists = (p) => fs.existsSync(p);
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
const size = (p) => fs.statSync(p).size;
const fileRec = (p, label) => (exists(p) ? { p: rel(p), n: size(p), l: label } : null);
const fname = (L) => `${String(L.no).padStart(2, '0')} - ${L.title.replace(/\s*:\s*/g, ' - ')}`;

// نص بلا تنسيق (للبحث والمساعد)
const plain = (s) => String(s == null ? '' : s).replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
const flat = (x) => {
  if (x == null || typeof x === 'boolean' || typeof x === 'number') return '';
  if (typeof x === 'string') return plain(x);
  if (Array.isArray(x)) return x.map(flat).filter(Boolean).join(' — ');
  return Object.values(x).map(flat).filter(Boolean).join(' — ');
};
const treeText = (n) => (n ? [n.t + (n.d ? ': ' + n.d : ''), ...(n.c || []).map(treeText)].join('؛ ') : '');

// ---------- تطبيع درس واحد لعرضه في الموقع ----------
function resolveAyat(x) {
  if (Array.isArray(x)) return x.map(resolveAyat);
  if (x && typeof x === 'object') {
    const o = {};
    for (const [k, v] of Object.entries(x)) {
      if (k === 'ayah' && v && (v.ref || typeof v === 'string')) {
        const a = typeof v === 'string' ? ayah(v) : ayah(v.ref, v.words);
        o.ayah = a ? { text: a.text, ref: a.ref } : null;
      } else o[k] = resolveAyat(v);
    }
    return o;
  }
  return x;
}

function normLesson(L, key) {
  const out = { no: L.no, title: L.title, part: L.part || '', comp: !!L.comprehensive, label: L.label || '', goals: L.goals || [] };
  // كتب التفسير: «المتن» هو الآيات نفسها بالرسم العثماني مع أرقامها
  if (L.ayat) out.matn = { kind: 'ayat', lines: L.ayat.map((sp) => { const a = ayah(sp.ref, sp.words); return a ? `${a.text} ﴿${AR(Number(sp.ref.split(':')[1]))}﴾` : ''; }) };
  else if (L.nazm) out.matn = { kind: 'nazm', from: L.nazmFrom || 1, lines: L.nazm, notes: (L.nazmNotes || []).map((n) => ({ b: n.b, t: n.t })) };
  else if (L.matn) out.matn = { kind: L.qa ? 'qa' : 'prose', lines: L.matn };
  if (L.hawamish) out.hawamish = L.hawamish;
  if (L.summary) out.summary = [...L.summary, ...(L.sumAfter || [])].map((s) => ({ title: s.title, lead: s.lead, def: s.def, madhab: !!s.madhab, items: s.cards || s.rows || [], note: s.note, noteTitle: s.noteTitle }));
  if (L.examples) out.examples = L.examples.map((e) => {
    const o = { shahid: e.shahid, note: e.note, rows: e.rows };
    if (e.quran) { const a = ayah(e.quran, e.words); Object.assign(o, { kind: 'quran', text: a ? a.text : '', ref: a ? a.ref : e.quran }); }
    else if (e.hadith) Object.assign(o, { kind: 'hadith', text: e.hadith, ref: e.src });
    else if (e.poem) Object.assign(o, { kind: 'poem', text: e.poem, ref: e.poet });
    return o;
  });
  if (L.masail) out.masail = L.masail;
  const maps = [];
  if (L.maps) for (const m of L.maps) maps.push(m.t ? { title: m.t, node: m } : { title: m.title, node: m.map || m.tree });
  else if (L.map) maps.push({ title: L.map.t, node: L.map });
  if (maps.length) out.maps = maps.filter((m) => m.node && m.node.t);
  if (L.quiz) out.quiz = resolveAyat(L.quiz);
  return out;
}

// ---------- قطع نصية للبحث والمساعد ----------
function chunksOf(bk, L, N) {
  // كل قطعة تحمل مرساة (a) لموضعها في صفحة الدرس، ونوعًا فرعيًّا (k) للتصفية: تعريف، آية، حديث، شاهد.
  const C = [];
  const add = (sec, title, text, a, k) => { text = plain(text); if (text.length > 12) C.push({ b: bk.key, l: L.no, s: sec, t: plain(title), x: text, ...(a ? { a } : {}), ...(k ? { k } : {}) }); };
  const head = L.title;
  if (N.goals && N.goals.length) add('أهداف الدرس', head, N.goals.join('، '), 'goals');
  if (N.matn) {
    const lines = N.matn.lines.map((ln) => (Array.isArray(ln) ? ln.join(' ... ') : ln));
    const sec = N.matn.kind === 'nazm' ? 'نص المنظومة' : 'نص المتن';
    const step = N.matn.kind === 'nazm' ? 2 : 1;
    for (let i = 0; i < lines.length; i += step) {
      const txt = lines.slice(i, i + step).join(' \n ');
      add(sec, head, txt, `m-${i}`, /^\*\*[^*]{2,40}:\*\*/.test(lines[i]) && /(تعريف|هو |هي |لغة)/.test(plain(lines[i])) ? 'def' : '');
    }
  }
  (N.summary || []).forEach((s, k) => add('الشرح', s.title, [s.lead, s.def, ...(s.items || []).map((it) => `${it.h}: ${it.p}`), s.note].filter(Boolean).join(' \n '), `u-${k}`, s.def || /تعريف/.test(s.title || '') ? 'def' : ''));
  (N.examples || []).forEach((e, k) => {
    const src = e.kind === 'quran' ? 'قال تعالى' : e.kind === 'hadith' ? 'الحديث' : 'الشاهد';
    add('الأدلة والشواهد', e.shahid || head, `${src}: «${flat(e.text)}» (${flat(e.ref)}). ${flat(e.note)} ${e.rows ? flat(e.rows) : ''}`, `e-${k}`, e.kind);
  });
  (N.masail || []).forEach((m, k) => add('مسائل محلولة', head, [m.q, flat(m.heirs || m.rows || m.madhab), m.note, m.total ? 'المجموع: ' + flat(m.total) : ''].filter(Boolean).join(' \n '), `ms-${k}`));
  (N.maps || []).forEach((m, k) => add('التشجير', m.title, treeText(m.node), `mp-${k}`));
  (N.quiz || []).forEach((q, k) => {
    let t = plain(q.q);
    if (q.ayah && q.ayah.text) t += ` «${q.ayah.text}»`;
    if (q.opts) t += ` — الجواب: ${plain(q.opts[q.a])}${q.why ? '. ' + plain(q.why) : ''}`;
    if (q.items) t += ' ' + q.items.map((it) => (it.s ? `${plain(it.s)} (${it.ok ? 'صحيحة' : 'خاطئة' + (it.fix ? ': ' + plain(it.fix) : '')})` : `${plain(it.ask)} ${it.ayah && it.ayah.text ? '«' + it.ayah.text + '»' : ''} — ${plain(it.a)}`)).join(' | ');
    if (q.slots) t += ' ' + q.slots.map((s) => `${plain(s.label)}: ${plain(s.a)}`).join(' | ');
    add('التقويم', L.comp ? 'التقويم الشامل' : head, t, `q-${k}`);
  });
  return C;
}

// ---------- فهرس المصطلحات ----------
// يُستخرج من: عناوين «تعريف …» في الشرح، وبنود الشرح التي تبدأ بـ«هو/هي/لغةً/اصطلاحًا»، وأسطر المتن «**المصطلح:** هو …».
const ORD = /^(أولا|ثانيا|ثالثا|رابعا|خامسا|سادسا|سابعا|ثامنا|تاسعا|عاشرا|[٠-٩0-9]+[.\-)]?)\s*[:：-]?\s*/;
const DEFSTART = /^(هو|هي|لغةً?|لغة|اصطلاحًا|شرعًا|في اللغة|في الاصطلاح)[\s:،]/;
const bare = (s) => plain(s).replace(/[ً-ٰٟ]/g, '');
function cleanTerm(t) {
  t = bare(t).replace(ORD, '').replace(/^تعريف(ه|ها)?\s*/, '').replace(/[:：.،]+$/, '').replace(/^و(?=ال..)/, '').trim();
  return t;
}
function termsOf(bk, L, N) {
  const T = [];
  const add = (term, def, a) => {
    term = cleanTerm(term); def = plain(def);
    if (!term || term.length < 2 || term.split(/\s+/).length > 3 || def.length < 8 || /[؟?«»()]/.test(term) || /^[0-9٠-٩]/.test(term) || /^(على|قبل|بعد|في|من|إذا|اذا|ما|عدا|يعمل|اصطلاحا|لغة|شرعا)(\s|$)/.test(term)) return;
    if (/^(تعريفه|تعريفها|أقسامه|حكمه|شروطه|أركانه|أنواعه|مثاله|فائدة|تنبيه|الخلاصة|ملحوظة)$/.test(term)) return;
    T.push({ t: term, d: def.length > 320 ? def.slice(0, def.lastIndexOf(' ', 320)) + ' …' : def, b: bk.key, l: L.no, a });
  };
  (N.summary || []).forEach((s, k) => {
    if (s.def) add(s.title, s.def, `u-${k}`);
    else if (s.lead) {
      const m = String(s.lead).match(/^\*\*([^*]{2,40}?):\*\*\s*(.+)$/);
      if (m && (DEFSTART.test(bare(m[2])) || /تعريف/.test(s.title || ''))) add(m[1], m[2], `u-${k}`);
      else if (/^(أولًا|ثانيًا|ثالثًا|رابعًا|خامسًا)?[:\s]*تعريف/.test(s.title || '') && DEFSTART.test(bare(s.lead))) add(s.title, s.lead, `u-${k}`);
    }
    for (const it of s.items || []) if (it.h && (DEFSTART.test(bare(it.p || '')) || (/^ما\s/.test(bare(it.p || '')) && cleanTerm(it.h).split(/\s+/).length <= 3))) add(it.h, it.p, `u-${k}`);
  });
  if (N.matn && N.matn.kind !== 'nazm') N.matn.lines.forEach((ln, i) => {
    if (typeof ln !== 'string') return;
    const m = ln.match(/^\*\*([^*]{2,40}?):\*\*\s*(.+)$/);
    if (m && (DEFSTART.test(bare(m[2])) || /^تعريف/.test(bare(m[1])))) add(m[1], m[2], `m-${i}`);
  });
  return T;
}

// ---------- الملفات ----------
function lessonFiles(dir, L) {
  const f = fname(L);
  const m = (fmt, solved, ext) => path.join(dir, 'مذكرات', fmt, solved ? 'محلولة' : 'غير محلولة', f + (solved ? ' (محلولة)' : '') + ext);
  return {
    deck: fileRec(path.join(dir, 'عروض', f + '.pptx'), 'العرض التفاعلي'),
    map: fileRec(path.join(dir, 'تشجير', f + '.pdf'), 'التشجير للطباعة PDF'),
    memo: [
      fileRec(m('PDF', false, '.pdf'), 'المذكرة PDF'), fileRec(m('PDF', true, '.pdf'), 'المذكرة المحلولة PDF'),
      fileRec(m('Word', false, '.docx'), 'Word'), fileRec(m('Word', true, '.docx'), 'Word محلولة'),
      fileRec(m('PowerPoint', false, '.pptx'), 'PowerPoint'), fileRec(m('PowerPoint', true, '.pptx'), 'PowerPoint محلولة'),
    ].filter(Boolean),
  };
}
const STRAY = []; let OTHERS = [];
function bookExtras(dir, short) {
  const ex = [];
  for (const k of ['غير محلولة', 'محلولة']) for (const ext of ['.pdf', '.docx']) {
    const r = fileRec(path.join(dir, 'مذكرات', `مذكرات الطالب - ${short} (${k})${ext}`), `مذكرات الطالب مجمّعة (${k}) ${ext === '.pdf' ? 'PDF' : 'Word'}`);
    if (r) ex.push(r);
  }
  for (const f of fs.readdirSync(dir)) {
    if (!/\.(pdf|pptx)$/i.test(f) || /خطة|البرومت/.test(f)) continue;
    if (!f.includes(short) && OTHERS.some((o) => o !== short && f.includes(o))) { STRAY.push({ f: path.join(dir, f), name: f }); continue; }
    ex.push({ p: rel(path.join(dir, f)), n: size(path.join(dir, f)), l: f.replace(/\.(pdf|pptx)$/i, '').replace(/^[‎⁨⁩\s]+|[‎⁨⁩\s]+$/g, '') });
  }
  return ex;
}

// ---------- اختبارات المستويات ----------
// كل ملف tools/site/levels/<مفتاح الكتاب>-<رقم المستوى>.js يظهر تحت كتابه تلقائيًّا.
const LEVELS = path.join(__dirname, 'levels');
const KINDS = ['mcq', 'tf', 'fill', 'essay'];
function buildLevels(key) {
  const out = [];
  if (!exists(LEVELS)) return out;
  const files = fs.readdirSync(LEVELS).map((f) => f.match(/^([a-z0-9]+)-(\d+)\.js$/)).filter((m) => m && m[1] === key).sort((a, b) => a[2] - b[2]);
  for (const [f, , no] of files) {
    const V = require(path.join(LEVELS, f));
    const exams = V.exams.map((x) => ({ id: x.id, title: x.title, date: x.date, qs: KINDS.flatMap((k) => (x[k] || []).map((q, i) => ({ id: `${x.id}.${k}.${i + 1}`, g: k, ...q }))) }));
    fs.writeFileSync(path.join(OUT, 'data', 'levels', `${key}-${no}.json`), JSON.stringify({ level: +no, name: V.name, scope: V.scope, exams }));
    out.push({ no: +no, name: V.name, scope: V.scope, exams: exams.length, q: exams.reduce((a, x) => a + x.qs.length, 0) });
  }
  return out;
}

// ---------- البناء ----------
function rmrf(p) { if (exists(p)) fs.rmSync(p, { recursive: true, force: true }); }
function copyDir(a, b) { fs.mkdirSync(b, { recursive: true }); for (const f of fs.readdirSync(a)) { const s = path.join(a, f), d = path.join(b, f); fs.statSync(s).isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d); } }

async function main() {
  rmrf(OUT);
  fs.mkdirSync(path.join(OUT, 'data', 'lessons'), { recursive: true });
  fs.mkdirSync(path.join(OUT, 'covers'), { recursive: true });
  fs.mkdirSync(path.join(OUT, 'data', 'levels'), { recursive: true });
  const books = [], corpus = [], glossary = [];
  const keys = Object.keys(IDX).concat(Object.keys(EXTRA).filter((k) => !IDX[k]));
  OTHERS = keys.map((k) => ({ ...BLD[k], ...IDX[k], ...EXTRA[k] }).short).filter(Boolean);
  for (const key of keys) {
    const ix = IDX[key] || {}, bd = BLD[key] || {}, ex = EXTRA[key] || {};
    const meta = { ...bd, ...ix, ...ex };
    const dir = path.join(ROOT, meta.dir || '');
    const ldir = path.join(DECK, meta.lessons || key);
    if (!meta.dir || !exists(dir) || !exists(ldir)) { console.warn('تخطي', key, '(لا مجلد أو لا دروس)'); continue; }
    const files = fs.readdirSync(ldir).filter((f) => /^\d+\.js$/.test(f)).sort();
    const lessons = [], full = {};
    for (const f of files) {
      let L;
      try { L = require(path.join(ldir, f)); } catch (e) { console.warn('تعذر قراءة', key, f, e.message.split('\n')[0]); continue; }
      if (!L || !L.title) continue;
      const N = normLesson(L, key);
      if (L.foot && L.foot !== L.title) N.foot = plain(L.foot);
      const F = lessonFiles(dir, L);
      N.files = F;
      full[L.no] = N;
      corpus.push(...chunksOf({ key }, L, N));
      glossary.push(...termsOf({ key }, L, N));
      const pdf = F.memo.find((m) => m.p.endsWith(fname(L) + '.pdf'));
      lessons.push({ no: L.no, title: L.title, part: L.part || '', comp: !!L.comprehensive, fn: fname(L), dk: F.deck ? F.deck.n : 0, pdf: pdf ? pdf.n : 0, q: (N.quiz || []).length, ev: (N.examples || []).length, ...(F.map ? { mp: F.map.n, mt: (N.maps || []).map((m) => m.node.t) } : {}) });
    }
    if (!lessons.length) continue;
    fs.writeFileSync(path.join(OUT, 'data', 'lessons', `${key}.json`), JSON.stringify(full));
    // الغلاف: الصورة التعريفية إن وُجدت
    let cover = null;
    const png = fs.readdirSync(dir).find((f) => /^الصورة التعريفية.*\.(png|jpe?g)$/.test(f));
    if (png) {
      cover = `covers/${key}.jpg`;
      try { require('child_process').execFileSync('python3', ['-c', 'import sys;from PIL import Image;im=Image.open(sys.argv[1]).convert("RGB");im.thumbnail((900,1100));im.save(sys.argv[2],quality=82,optimize=True)', path.join(dir, png), path.join(OUT, cover)]); } catch (e) { cover = null; }
    }
    // بصمة محتوى الكتاب: تتغير الحزمة المضغوطة متى تغيّر شيء في ملفاته
    const all = [];
    (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? (f !== 'المصدر' && walk(p)) : all.push(p); } })(dir);
    const h = crypto.createHash('sha1');
    let total = 0;
    for (const p of all.sort()) { const st = fs.statSync(p); h.update(rel(p) + st.size); total += st.size; }
    const nonComp = lessons.filter((l) => !l.comp).length;
    books.push({
      key, dir: meta.dir, name: meta.name, short: meta.short || meta.name, fan: BRANCH[branchOf(meta.badge || ex.fan || '')] || meta.badge || ex.fan || '', br: BRANCH[branchOf(meta.badge || ex.fan || '')] ? branchOf(meta.badge || ex.fan || '') : '', author: meta.author || '',
      src: (meta.src || '').replace(/<[^>]+>/g, ''), sub: (meta.sub || '').replace(/<[^>]+>/g, ''),
      lessons, nLessons: nonComp, hasComp: lessons.some((l) => l.comp), cover,
      extras: bookExtras(dir, meta.short || meta.name),
      // قسم التشجير: يظهر الكتاب فيه متى وُجد مجلده «تشجير» (يولّده tools/deck/tree-pdf.js)
      maps: lessons.some((l) => l.mp) ? { n: lessons.reduce((a, l) => a + (l.mt || []).length, 0), all: fileRec(path.join(dir, 'تشجير', `التشجير مجمّعًا - ${meta.short || meta.name}.pdf`), 'التشجير مجمّعًا للطباعة PDF') } : null,
      pkg: { name: `${key}.zip`, n: null, hash: h.digest('hex').slice(0, 10), total },
      levels: buildLevels(key),
      q: lessons.reduce((a, l) => a + l.q, 0), ev: lessons.reduce((a, l) => a + l.ev, 0),
    });
    console.log('✓', meta.short, lessons.length, 'درسًا');
  }
  books.sort((a, b) => ((FAN_ORDER.indexOf(a.fan) + 99) % 99) - ((FAN_ORDER.indexOf(b.fan) + 99) % 99) || BR_ORDER.indexOf(a.br) - BR_ORDER.indexOf(b.br) || keys.indexOf(a.key) - keys.indexOf(b.key));
  // ملفات وُضعت في مجلد كتاب آخر تُنسب إلى كتابها
  for (const st of STRAY) { const b = books.filter((x) => st.name.includes(x.short)).sort((p, q) => q.short.length - p.short.length)[0]; if (b) b.extras.push({ p: rel(st.f), n: size(st.f), l: st.name.replace(/\.(pdf|pptx)$/i, '').replace(/[\u200e\u2068\u2069]/g, '').replace(/\s+/g, ' ').trim() }); }
  // أحجام الحزم إن كانت مبنية محليًّا (packages/<key>.zip)
  const sz = path.join(ROOT, '_packages', 'sizes.json');
  const SZ = exists(sz) ? JSON.parse(fs.readFileSync(sz, 'utf8')) : {};
  for (const b of books) if (SZ[b.key]) b.pkg.n = SZ[b.key];

  // الحاسبة: أي «حاسبة المواريث.html» في المستودع
  let calc = null;
  // تطبيق علم المواريث المعتمد (يُقدَّم على حاسبة العروض)
  if (CONFIG.calculator && exists(path.resolve(ROOT, CONFIG.calculator))) { fs.copyFileSync(path.resolve(ROOT, CONFIG.calculator), path.join(OUT, 'calculator.html')); calc = 'calculator.html'; }
  if (!calc) for (const b of books) { const p = path.join(ROOT, b.dir, 'عروض', 'حاسبة المواريث.html'); if (exists(p)) { fs.copyFileSync(p, path.join(OUT, 'calculator.html')); calc = 'calculator.html'; break; } }
  if (!calc && CONFIG.calculatorFallback && exists(path.resolve(ROOT, CONFIG.calculatorFallback))) { fs.copyFileSync(path.resolve(ROOT, CONFIG.calculatorFallback), path.join(OUT, 'calculator.html')); calc = 'calculator.html'; }

  if (arg('--calc-url')) { calc = arg('--calc-url'); if (exists(path.join(OUT, 'calculator.html'))) fs.unlinkSync(path.join(OUT, 'calculator.html')); }
  const catalog = {
    title: CONFIG.title, owner: CONFIG.owner, built: new Date().toISOString().slice(0, 10),
    fileBase: FILE_BASE, packageBase: PKG_BASE, repo: CONFIG.repo, ask: ASK, calc, books,
  };
  fs.writeFileSync(path.join(OUT, 'data', 'catalog.json'), JSON.stringify(catalog));
  corpus.forEach((c, i) => (c.i = i));
  fs.writeFileSync(path.join(OUT, 'data', 'corpus.json'), '[\n' + corpus.map((c) => JSON.stringify(c)).join(',\n') + '\n]');
  copyDir(SRC, OUT);
  // خط المصحف يُستضاف مع الموقع
  fs.mkdirSync(path.join(OUT, 'fonts'), { recursive: true });
  fs.copyFileSync(path.join(DECK, 'fonts', 'AmiriQuran-Regular.woff2'), path.join(OUT, 'fonts', 'quran.woff2'));
  // المصطلحات: مرتبة هجائيًّا، ويُحذف المكرر في الدرس نفسه
  const seenT = new Set();
  const terms = glossary.filter((g) => { const k = g.b + g.l + bare(g.t); if (seenT.has(k)) return false; seenT.add(k); return true; })
    .sort((x, y) => bare(x.t).replace(/^ال/, '').localeCompare(bare(y.t).replace(/^ال/, ''), 'ar'));
  fs.writeFileSync(path.join(OUT, 'data', 'terms.json'), JSON.stringify(terms));
  fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
  console.log(`\nالموقع في ${rel(OUT) || OUT}: ${books.length} كتابًا، ${books.reduce((a, b) => a + b.lessons.length, 0)} درسًا، ${corpus.length} قطعة للبحث.`);
}
main().catch((e) => { console.error(e); process.exit(1); });
