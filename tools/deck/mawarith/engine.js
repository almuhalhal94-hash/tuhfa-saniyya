// محرك حاسبة المواريث التعليمية — على مذهب الجمهور مع خيارات مسائل الخلاف
// يعمل في المتصفح وفي Node (للاختبار).
(function (root) {
  'use strict';
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; }
  function lcm(a, b) { return a / gcd(a, b) * b; }
  class Fr {
    constructor(n, d = 1) { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; this.n = n / g; this.d = d / g; }
    add(o) { return new Fr(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { return new Fr(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { return typeof o === 'number' ? new Fr(this.n * o, this.d) : new Fr(this.n * o.n, this.d * o.d); }
    div(o) { return typeof o === 'number' ? new Fr(this.n, this.d * o) : new Fr(this.n * o.d, this.d * o.n); }
    cmp(o) { return this.n * o.d - o.n * this.d; }
    get zero() { return this.n === 0; }
    eq(o) { return this.cmp(o) === 0; }
    toString() { return this.d === 1 ? String(this.n) : this.n + '/' + this.d; }
    val() { return this.n / this.d; }
  }
  const F = (n, d) => new Fr(n, d);
  const ZERO = F(0, 1), ONE = F(1, 1);

  // ===== أسماء الورثة =====
  // s: مفرد، d: مثنى، p: جمع، g: جنس (m/f)
  const HEIRS = {
    husband: { s: 'الزوج', g: 'm', max: 1 },
    wife: { s: 'الزوجة', d: 'زوجتان', p: 'زوجات', g: 'f', max: 4 },
    son: { s: 'ابن', d: 'ابنان', p: 'أبناء', g: 'm' },
    daughter: { s: 'بنت', d: 'بنتان', p: 'بنات', g: 'f' },
    sonSon: { s: 'ابن ابن', d: 'ابنا ابن', p: 'أبناء ابن', g: 'm' },
    sonDaughter: { s: 'بنت ابن', d: 'بنتا ابن', p: 'بنات ابن', g: 'f' },
    father: { s: 'الأب', g: 'm', max: 1 },
    mother: { s: 'الأم', g: 'f', max: 1 },
    grandfather: { s: 'الجد', g: 'm', max: 1, hint: 'أبو الأب' },
    gmM: { s: 'الجدة أم الأم', g: 'f', max: 1 },
    gmF: { s: 'الجدة أم الأب', g: 'f', max: 1 },
    fullBrother: { s: 'أخ شقيق', d: 'أخوان شقيقان', p: 'إخوة أشقاء', g: 'm' },
    fullSister: { s: 'أخت شقيقة', d: 'أختان شقيقتان', p: 'أخوات شقيقات', g: 'f' },
    patBrother: { s: 'أخ لأب', d: 'أخوان لأب', p: 'إخوة لأب', g: 'm' },
    patSister: { s: 'أخت لأب', d: 'أختان لأب', p: 'أخوات لأب', g: 'f' },
    matBrother: { s: 'أخ لأم', d: 'أخوان لأم', p: 'إخوة لأم', g: 'm' },
    matSister: { s: 'أخت لأم', d: 'أختان لأم', p: 'أخوات لأم', g: 'f' },
    fullNephew: { s: 'ابن أخ شقيق', d: 'ابنا أخ شقيق', p: 'أبناء إخوة أشقاء', g: 'm' },
    patNephew: { s: 'ابن أخ لأب', d: 'ابنا أخ لأب', p: 'أبناء إخوة لأب', g: 'm' },
    fullUncle: { s: 'عم شقيق', d: 'عمان شقيقان', p: 'أعمام أشقاء', g: 'm' },
    patUncle: { s: 'عم لأب', d: 'عمان لأب', p: 'أعمام لأب', g: 'm' },
    fullCousin: { s: 'ابن عم شقيق', d: 'ابنا عم شقيق', p: 'أبناء أعمام أشقاء', g: 'm' },
    patCousin: { s: 'ابن عم لأب', d: 'ابنا عم لأب', p: 'أبناء أعمام لأب', g: 'm' },
  };
  const ORDER = Object.keys(HEIRS);
  const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  function label(key, n) {
    const h = HEIRS[key];
    if (n === 1 || h.max === 1) return h.s;
    if (n === 2 && h.d) return h.d;
    return AR(n) + ' ' + h.p;
  }
  const FR_NAMES = { '1/2': 'النصف', '1/4': 'الربع', '1/8': 'الثمن', '2/3': 'الثلثان', '1/3': 'الثلث', '1/6': 'السدس' };
  const frName = f => FR_NAMES[f.toString()] || f.toString();

  // ===== الأدلة (نصوص متحقق منها: القرآن من رواية حفص، والحديث بأرقامه) =====
  const DALIL = {
    awlad: { t: 'q', ref: 'النساء: ١١', x: 'يُوصِيكُمُ اللَّهُ فِي أَوْلَادِكُمْ ۖ لِلذَّكَرِ مِثْلُ حَظِّ الْأُنْثَيَيْنِ ۚ فَإِنْ كُنَّ نِسَاءً فَوْقَ اثْنَتَيْنِ فَلَهُنَّ ثُلُثَا مَا تَرَكَ ۖ وَإِنْ كَانَتْ وَاحِدَةً فَلَهَا النِّصْفُ' },
    abawayn: { t: 'q', ref: 'النساء: ١١', x: 'وَلِأَبَوَيْهِ لِكُلِّ وَاحِدٍ مِنْهُمَا السُّدُسُ مِمَّا تَرَكَ إِنْ كَانَ لَهُ وَلَدٌ ۚ فَإِنْ لَمْ يَكُنْ لَهُ وَلَدٌ وَوَرِثَهُ أَبَوَاهُ فَلِأُمِّهِ الثُّلُثُ ۚ فَإِنْ كَانَ لَهُ إِخْوَةٌ فَلِأُمِّهِ السُّدُسُ' },
    zawj: { t: 'q', ref: 'النساء: ١٢', x: 'وَلَكُمْ نِصْفُ مَا تَرَكَ أَزْوَاجُكُمْ إِنْ لَمْ يَكُنْ لَهُنَّ وَلَدٌ ۚ فَإِنْ كَانَ لَهُنَّ وَلَدٌ فَلَكُمُ الرُّبُعُ مِمَّا تَرَكْنَ' },
    zawja: { t: 'q', ref: 'النساء: ١٢', x: 'وَلَهُنَّ الرُّبُعُ مِمَّا تَرَكْتُمْ إِنْ لَمْ يَكُنْ لَكُمْ وَلَدٌ ۚ فَإِنْ كَانَ لَكُمْ وَلَدٌ فَلَهُنَّ الثُّمُنُ مِمَّا تَرَكْتُمْ' },
    umm: { t: 'q', ref: 'النساء: ١٢', x: 'وَإِنْ كَانَ رَجُلٌ يُورَثُ كَلَالَةً أَوِ امْرَأَةٌ وَلَهُ أَخٌ أَوْ أُخْتٌ فَلِكُلِّ وَاحِدٍ مِنْهُمَا السُّدُسُ ۚ فَإِنْ كَانُوا أَكْثَرَ مِنْ ذَٰلِكَ فَهُمْ شُرَكَاءُ فِي الثُّلُثِ' },
    kalala: { t: 'q', ref: 'النساء: ١٧٦', x: 'إِنِ امْرُؤٌ هَلَكَ لَيْسَ لَهُ وَلَدٌ وَلَهُ أُخْتٌ فَلَهَا نِصْفُ مَا تَرَكَ ۚ وَهُوَ يَرِثُهَا إِنْ لَمْ يَكُنْ لَهَا وَلَدٌ ۚ فَإِنْ كَانَتَا اثْنَتَيْنِ فَلَهُمَا الثُّلُثَانِ مِمَّا تَرَكَ ۚ وَإِنْ كَانُوا إِخْوَةً رِجَالًا وَنِسَاءً فَلِلذَّكَرِ مِثْلُ حَظِّ الْأُنْثَيَيْنِ' },
    asaba: { t: 'h', ref: 'رواه البخاري (٦٧٣٢) ومسلم (١٦١٥) من حديث ابن عباس رضي الله عنهما', x: 'أَلْحِقُوا الْفَرَائِضَ بِأَهْلِهَا، فَمَا بَقِيَ فَهُوَ لِأَوْلَى رَجُلٍ ذَكَرٍ' },
    ibnMasud: { t: 'h', ref: 'رواه البخاري (٦٧٣٦) من قضاء النبي ﷺ كما رواه ابن مسعود رضي الله عنه', x: 'لِلِابْنَةِ النِّصْفُ، وَلِابْنَةِ ابْنٍ السُّدُسُ تَكْمِلَةَ الثُّلُثَيْنِ، وَمَا بَقِيَ فَلِلْأُخْتِ' },
    jadda: { t: 'h', ref: 'رواه أبو داود (٢٨٩٤) من حديث قبيصة بن ذؤيب؛ ضعّفه الألباني وقوّاه غيره، وعلى توريث الجدة السدسَ الإجماعُ', x: 'حَضَرْتُ رَسُولَ اللَّهِ ﷺ أَعْطَاهَا السُّدُسَ' },
    ijma: { t: 'n', ref: 'الإجماع', x: '' },
  };

  const DEFAULT_OPTS = {
    grandfather: 'zayd',      // zayd: مقاسمة الجد للإخوة (الجمهور: مالك والشافعي وأحمد والصاحبان) | abuHanifa: الجد يحجب الإخوة
    umariyya: 'jumhur',       // jumhur: للأم ثلث الباقي | ibnAbbas: ثلث المال كله
    mushtaraka: 'tashrik',    // tashrik: التشريك (مالك والشافعي) | none: لا تشريك (أبو حنيفة وأحمد)
    gmFwithFather: 'blocked', // blocked: الأب يحجب أمه (الجمهور) | inherits: ترث معه (الحنابلة)
    radd: 'radd',             // radd: الرد على أصحاب الفروض غير الزوجين | baytmal: الباقي لبيت المال
    spouseRadd: false,        // الرد على أحد الزوجين عند عدم غيره (قول متأخرين وبعض القوانين)
  };

  function solve(input) {
    const opts = Object.assign({}, DEFAULT_OPTS, input.opts || {});
    const c = {}; ORDER.forEach(k => { c[k] = Math.max(0, Math.floor(+((input.heirs || {})[k]) || 0)); if (HEIRS[k].max) c[k] = Math.min(c[k], HEIRS[k].max); });
    const errors = [];
    const dg = input.deceased === 'female' ? 'female' : 'male';
    if (dg === 'male' && c.husband) { errors.push('لا يكون للمتوفى الذكر زوج؛ الزوج يرث زوجته.'); c.husband = 0; }
    if (dg === 'female' && c.wife) { errors.push('لا تكون للمتوفاة زوجة؛ الزوجة ترث زوجها.'); c.wife = 0; }
    const estate = Math.max(0, +input.estate || 0);

    const present = ORDER.filter(k => c[k] > 0);
    const res = { opts, deceased: dg, estate, errors, present: present.map(k => ({ key: k, count: c[k], label: label(k, c[k]) })), blocked: [], reductions: [], groups: [], notes: [], special: [], steps: {} };
    if (!present.length) { res.empty = true; res.notes.push('لا وارث له من أصحاب الفروض ولا العصبات؛ فتكون التركة لذوي الأرحام إن وجدوا، وإلا فلبيت مال المسلمين.'); return res; }

    const alive = {}; present.forEach(k => alive[k] = true);
    const block = (k, by, why) => { if (!alive[k]) return; alive[k] = false; res.blocked.push({ key: k, count: c[k], label: label(k, c[k]), by, why }); };
    const A = k => alive[k] && c[k] > 0;

    // ===== الحجب =====
    if (A('son')) { block('sonSon', 'الابن', 'ابن الابن يُحجب بالابن لأنه أقرب منه درجة.'); block('sonDaughter', 'الابن', 'بنت الابن تُحجب بالابن لأنه أقرب منها.'); }
    if (A('sonDaughter') && c.daughter >= 2 && !A('sonSon')) block('sonDaughter', label('daughter', c.daughter), 'البنات استكملن الثلثين، ولا معصّب لبنت الابن في درجتها.');
    if (A('father')) block('grandfather', 'الأب', 'الجد يُدلي إلى الميت بالأب، ومن أدلى بواسطة حجبته تلك الواسطة.');
    if (A('mother')) { block('gmM', 'الأم', 'الأم تحجب الجدات كلهن من جميع الجهات.'); block('gmF', 'الأم', 'الأم تحجب الجدات كلهن من جميع الجهات.'); }
    if (A('gmF') && A('father') && opts.gmFwithFather === 'blocked') block('gmF', 'الأب', 'الجدة أم الأب تدلي إلى الميت بالأب فتُحجب به (مذهب الجمهور، وعند الحنابلة ترث معه).');

    const gf = A('grandfather');
    const maleBranch = A('son') || A('sonSon');
    const branch = c.son + c.daughter + c.sonSon + c.sonDaughter > 0; // الفرع الوارث (وجوده كاف)
    const femBranchAlive = A('daughter') || A('sonDaughter');
    const maleBranchLbl = A('son') ? 'الابن' : 'ابن الابن';

    // الإخوة لأم
    ['matBrother', 'matSister'].forEach(k => {
      if (!A(k)) return;
      if (branch) block(k, 'الفرع الوارث', 'الإخوة لأم لا يرثون مع الفرع الوارث ذكرًا كان أو أنثى، لأنهم يرثون في الكلالة.');
      else if (A('father')) block(k, 'الأب', 'الإخوة لأم يُحجبون بالأصل الوارث من الذكور.');
      else if (gf) block(k, 'الجد', 'الإخوة لأم يُحجبون بالجد باتفاق.');
    });
    // الإخوة الأشقاء ولأب
    const sibKeys = ['fullBrother', 'fullSister', 'patBrother', 'patSister'];
    sibKeys.forEach(k => {
      if (!A(k)) return;
      if (maleBranch) block(k, maleBranchLbl, 'الإخوة والأخوات لغير أم يُحجبون بالفرع الوارث المذكر.');
      else if (A('father')) block(k, 'الأب', 'الإخوة والأخوات يُحجبون بالأب باتفاق.');
      else if (gf && opts.grandfather === 'abuHanifa') block(k, 'الجد', 'على قول أبي حنيفة ومن وافقه: الجد كالأب يحجب الإخوة.');
    });
    const gfGroup = gf && opts.grandfather === 'zayd' && sibKeys.some(A);
    const fullSisterMaaGhayr = !gfGroup && A('fullSister') && !A('fullBrother') && femBranchAlive;
    if (!gfGroup) {
      ['patBrother', 'patSister'].forEach(k => {
        if (!A(k)) return;
        if (A('fullBrother')) block(k, 'الأخ الشقيق', 'الأخ الشقيق أقوى قرابة لأنه يدلي بالأب والأم.');
        else if (fullSisterMaaGhayr) block(k, 'الأخت الشقيقة', 'الأخت الشقيقة صارت عصبة مع الغير (مع البنات) فأخذت قوة الأخ الشقيق فحجبت من دونه.');
      });
      if (A('patSister') && !A('patBrother') && c.fullSister >= 2 && A('fullSister')) block('patSister', label('fullSister', c.fullSister), 'الشقيقات استكملن الثلثين، ولا معصّب للأخت لأب.');
    }
    const patSisterMaaGhayr = !gfGroup && A('patSister') && !A('patBrother') && femBranchAlive && !A('fullSister');

    // ===== ترتيب العصبات بالنفس =====
    const chain = ['fullNephew', 'patNephew', 'fullUncle', 'patUncle', 'fullCousin', 'patCousin'];
    let topAsaba = null; // {keys, label}
    if (A('son')) topAsaba = 'son';
    else if (A('sonSon')) topAsaba = 'sonSon';
    else if (A('father')) topAsaba = 'father';
    else if (gf) topAsaba = gfGroup ? 'gfGroup' : 'grandfather';
    else if (A('fullBrother')) topAsaba = 'fullBrother';
    else if (fullSisterMaaGhayr) topAsaba = 'fullSisterMG';
    else if (A('patBrother')) topAsaba = 'patBrother';
    else if (patSisterMaaGhayr) topAsaba = 'patSisterMG';
    const TOPLBL = { son: 'الابن', sonSon: 'ابن الابن', father: 'الأب', grandfather: 'الجد', gfGroup: 'الجد', fullBrother: 'الأخ الشقيق', fullSisterMG: 'الأخت الشقيقة (عصبة مع الغير)', patBrother: 'الأخ لأب', patSisterMG: 'الأخت لأب (عصبة مع الغير)' };
    chain.forEach(k => {
      if (!A(k)) return;
      if (topAsaba) block(k, TOPLBL[topAsaba], 'العاصب الأقرب جهةً أو درجةً أو قوةً يحجب من بعده من العصبات.');
      else topAsaba = k;
    });

    // ===== حجب النقصان (للتعليم) =====
    const sibCount = c.fullBrother + c.fullSister + c.patBrother + c.patSister + c.matBrother + c.matSister;
    if (c.husband && branch) res.reductions.push('الزوج انتقل من النصف إلى الربع لوجود الفرع الوارث.');
    if (c.wife && branch) res.reductions.push((c.wife > 1 ? 'الزوجات انتقلن' : 'الزوجة انتقلت') + ' من الربع إلى الثمن لوجود الفرع الوارث.');
    if (c.mother && (branch || sibCount >= 2)) res.reductions.push('الأم انتقلت من الثلث إلى السدس ' + (branch ? 'لوجود الفرع الوارث.' : 'لوجود جمع من الإخوة (اثنان فأكثر) ولو كانوا محجوبين.'));

    // ===== الفروض =====
    const G = []; // groups
    const addG = (o) => { G.push(Object.assign({ members: [], fixed: null, residual: false }, o)); return G[G.length - 1]; };
    const spouseKey = c.husband ? 'husband' : (c.wife ? 'wife' : null);
    if (c.husband) addG({ id: 'husband', members: [{ key: 'husband', n: 1, w: 1 }], fixed: branch ? F(1, 4) : F(1, 2), why: branch ? 'الربع لوجود الفرع الوارث.' : 'النصف لعدم الفرع الوارث.', dalil: 'zawj', spouse: true });
    if (c.wife) addG({ id: 'wife', members: [{ key: 'wife', n: c.wife, w: 1 }], fixed: branch ? F(1, 8) : F(1, 4), why: (branch ? 'الثمن لوجود الفرع الوارث' : 'الربع لعدم الفرع الوارث') + (c.wife > 1 ? '، يشتركن فيه بالتساوي.' : '.'), dalil: 'zawja', spouse: true });

    // الأم
    const umariyya = A('mother') && A('father') && spouseKey && !branch && sibCount < 2;
    if (A('mother')) {
      if (umariyya) {
        const sp = c.husband ? (branch ? F(1, 4) : F(1, 2)) : F(1, 4);
        const third = opts.umariyya === 'ibnAbbas' ? F(1, 3) : ONE.sub(sp).div(3);
        res.special.push({ id: 'umariyya', name: 'إحدى العُمَريّتين (الغرّاوين)', text: opts.umariyya === 'ibnAbbas'
          ? 'أخذنا بقول ابن عباس رضي الله عنهما: للأم ثلث المال كله.'
          : 'قضى فيها عمر رضي الله عنه وتابعه الجمهور: للأم ثلث الباقي بعد فرض ' + (c.husband ? 'الزوج' : 'الزوجة') + '، حتى لا تأخذ الأم أكثر من الأب. وخالف ابن عباس فجعل لها ثلث الكل.' });
        addG({ id: 'mother', members: [{ key: 'mother', n: 1, w: 1 }], fixed: third, label: opts.umariyya === 'ibnAbbas' ? 'الثلث' : 'ثلث الباقي', why: opts.umariyya === 'ibnAbbas' ? 'ثلث المال كله (قول ابن عباس).' : 'ثلث الباقي بعد فرض ' + (c.husband ? 'الزوج' : 'الزوجة') + ' (العمرية).', dalil: 'abawayn' });
      } else if (branch || sibCount >= 2) addG({ id: 'mother', members: [{ key: 'mother', n: 1, w: 1 }], fixed: F(1, 6), why: branch ? 'السدس لوجود الفرع الوارث.' : 'السدس لوجود جمع من الإخوة.', dalil: 'abawayn' });
      else addG({ id: 'mother', members: [{ key: 'mother', n: 1, w: 1 }], fixed: F(1, 3), why: 'الثلث لعدم الفرع الوارث وعدم الجمع من الإخوة' + (gf && spouseKey ? '، ولا تكون عمرية مع الجد على قول الجمهور.' : '.'), dalil: 'abawayn' });
    }
    // الجدات
    const gms = ['gmM', 'gmF'].filter(A);
    if (gms.length) addG({ id: 'gm', members: gms.map(k => ({ key: k, n: 1, w: 1 })), fixed: F(1, 6), why: gms.length > 1 ? 'السدس تشتركان فيه بالتساوي لاستوائهما في الدرجة.' : 'السدس فرض الجدة عند عدم الأم.', dalil: 'jadda' });

    // البنات
    if (A('daughter') && !A('son')) addG({ id: 'daughter', members: [{ key: 'daughter', n: c.daughter, w: 1 }], fixed: c.daughter === 1 ? F(1, 2) : F(2, 3), why: c.daughter === 1 ? 'النصف لانفرادها وعدم المعصّب.' : 'الثلثان لتعددهن وعدم المعصّب.', dalil: 'awlad' });
    // بنات الابن
    if (A('sonDaughter') && !A('son') && !A('sonSon')) {
      if (!c.daughter) addG({ id: 'sonDaughter', members: [{ key: 'sonDaughter', n: c.sonDaughter, w: 1 }], fixed: c.sonDaughter === 1 ? F(1, 2) : F(2, 3), why: (c.sonDaughter === 1 ? 'النصف' : 'الثلثان') + ' لعدم البنات وعدم المعصّب، فهن بمنزلة البنات.', dalil: 'awlad' });
      else if (c.daughter === 1) addG({ id: 'sonDaughter', members: [{ key: 'sonDaughter', n: c.sonDaughter, w: 1 }], fixed: F(1, 6), why: 'السدس تكملةً للثلثين مع البنت الواحدة.', dalil: 'ibnMasud' });
    }
    // الأب والجد (حين لا يكون الجد مع الإخوة)
    const fatherLike = A('father') ? 'father' : (gf && !gfGroup ? 'grandfather' : null);
    if (fatherLike) {
      const nm = fatherLike === 'father' ? 'الأب' : 'الجد';
      const dal = fatherLike === 'father' ? 'abawayn' : 'ijma';
      if (maleBranch) addG({ id: fatherLike, members: [{ key: fatherLike, n: 1, w: 1 }], fixed: F(1, 6), why: 'السدس فرضًا فقط لوجود الفرع الوارث المذكر.', dalil: dal });
      else if (femBranchAlive) addG({ id: fatherLike, members: [{ key: fatherLike, n: 1, w: 1 }], fixed: F(1, 6), residual: true, kind: 'fa', why: 'السدس فرضًا والباقي تعصيبًا لوجود الفرع الوارث المؤنث فقط.', dalil: dal });
      else addG({ id: fatherLike, members: [{ key: fatherLike, n: 1, w: 1 }], residual: true, why: 'الباقي تعصيبًا لعدم الفرع الوارث.', dalil: fatherLike === 'father' ? 'asaba' : 'ijma' });
      if (fatherLike === 'grandfather') res.notes.push('الجد يقوم مقام الأب عند عدمه، إلا في مسائل: الإخوة، والعمريتين، والجدة أم الأب.');
    }
    // الإخوة لأم
    const matN = (A('matBrother') ? c.matBrother : 0) + (A('matSister') ? c.matSister : 0);
    let matGroup = null;
    if (matN) matGroup = addG({ id: 'mat', members: ['matBrother', 'matSister'].filter(A).map(k => ({ key: k, n: c[k], w: 1 })), fixed: matN === 1 ? F(1, 6) : F(1, 3), why: matN === 1 ? 'السدس لانفراده وعدم الفرع الوارث والأصل الوارث المذكر.' : 'الثلث يشتركون فيه بالسوية، ذكرهم كأنثاهم.', dalil: 'umm' });

    // الأخوات (فرضًا) إن لم يكنَّ مع الجد
    if (!gfGroup) {
      if (A('fullSister') && !A('fullBrother') && !fullSisterMaaGhayr) addG({ id: 'fullSister', members: [{ key: 'fullSister', n: c.fullSister, w: 1 }], fixed: c.fullSister === 1 ? F(1, 2) : F(2, 3), why: (c.fullSister === 1 ? 'النصف' : 'الثلثان') + ' لعدم الفرع الوارث والأصل الوارث المذكر والمعصّب.', dalil: 'kalala' });
      if (A('patSister') && !A('patBrother') && !patSisterMaaGhayr) {
        const fsFard = A('fullSister') && !A('fullBrother') && !fullSisterMaaGhayr;
        if (!fsFard) addG({ id: 'patSister', members: [{ key: 'patSister', n: c.patSister, w: 1 }], fixed: c.patSister === 1 ? F(1, 2) : F(2, 3), why: (c.patSister === 1 ? 'النصف' : 'الثلثان') + ' لعدم الشقيقة والمعصّب والفرع والأصل الوارث المذكر.', dalil: 'kalala' });
        else if (c.fullSister === 1) addG({ id: 'patSister', members: [{ key: 'patSister', n: c.patSister, w: 1 }], fixed: F(1, 6), why: 'السدس تكملةً للثلثين مع الأخت الشقيقة الواحدة.', dalil: 'ijma' });
      }
    }

    // ===== العصبة =====
    const asabaOf = {
      son: () => addG({ id: 'son', members: [{ key: 'son', n: c.son, w: 2 }].concat(A('daughter') ? [{ key: 'daughter', n: c.daughter, w: 1 }] : []), residual: true, why: A('daughter') ? 'الباقي تعصيبًا: الابن عصبة بالنفس والبنت عصبة بالغير، للذكر مثل حظ الأنثيين.' : 'الباقي تعصيبًا؛ الابن أقرب العصبة.', dalil: A('daughter') ? 'awlad' : 'asaba' }),
      sonSon: () => addG({ id: 'sonSon', members: [{ key: 'sonSon', n: c.sonSon, w: 2 }].concat(A('sonDaughter') ? [{ key: 'sonDaughter', n: c.sonDaughter, w: 1 }] : []), residual: true, why: A('sonDaughter') ? 'الباقي تعصيبًا: ابن الابن يعصّب بنت الابن التي في درجته، للذكر مثل حظ الأنثيين.' + (c.daughter >= 2 ? ' وهو هنا «القريب المبارك»؛ لولاه لسقطت.' : '') : 'الباقي تعصيبًا.', dalil: A('sonDaughter') ? 'awlad' : 'asaba' }),
      fullBrother: () => addG({ id: 'fullBrother', members: [{ key: 'fullBrother', n: c.fullBrother, w: 2 }].concat(A('fullSister') ? [{ key: 'fullSister', n: c.fullSister, w: 1 }] : []), residual: true, why: A('fullSister') ? 'الباقي تعصيبًا: الأخ الشقيق يعصّب أخته، للذكر مثل حظ الأنثيين.' : 'الباقي تعصيبًا.', dalil: A('fullSister') ? 'kalala' : 'asaba' }),
      fullSisterMG: () => addG({ id: 'fullSister', members: [{ key: 'fullSister', n: c.fullSister, w: 1 }], residual: true, why: 'الباقي تعصيبًا مع الغير؛ الأخوات مع البنات عصبات.', dalil: 'ibnMasud' }),
      patBrother: () => addG({ id: 'patBrother', members: [{ key: 'patBrother', n: c.patBrother, w: 2 }].concat(A('patSister') ? [{ key: 'patSister', n: c.patSister, w: 1 }] : []), residual: true, why: A('patSister') ? 'الباقي تعصيبًا: الأخ لأب يعصّب أخته، للذكر مثل حظ الأنثيين.' + (c.fullSister >= 2 ? ' وهو هنا «الأخ المبارك».' : '') : 'الباقي تعصيبًا.', dalil: A('patSister') ? 'kalala' : 'asaba' }),
      patSisterMG: () => addG({ id: 'patSister', members: [{ key: 'patSister', n: c.patSister, w: 1 }], residual: true, why: 'الباقي تعصيبًا مع الغير (مع البنات).', dalil: 'ibnMasud' }),
    };
    chain.forEach(k => asabaOf[k] = () => addG({ id: k, members: [{ key: k, n: c[k], w: 1 }], residual: true, why: 'الباقي تعصيبًا؛ هو أقرب العصبة الموجودين.', dalil: 'asaba' }));
    if (topAsaba && asabaOf[topAsaba]) asabaOf[topAsaba]();

    // ===== المشرّكة =====
    const fbGroup = G.find(g => g.id === 'fullBrother');
    if (fbGroup && matGroup && matN >= 2 && c.husband && (A('mother') || gms.length) && !branch && !A('father') && !gf) {
      const fixedSum = G.filter(g => g.fixed).reduce((s, g) => s.add(g.fixed), ZERO);
      if (fixedSum.cmp(ONE) >= 0) {
        if (opts.mushtaraka === 'tashrik') {
          G.splice(G.indexOf(fbGroup), 1);
          matGroup.members = matGroup.members.concat(fbGroup.members.map(m => ({ key: m.key, n: m.n, w: 1 })));
          matGroup.why = 'الثلث يشترك فيه الإخوة لأم والأشقاء بالسوية، ذكرهم كأنثاهم (التشريك).';
          matGroup.label = 'الثلث (تشريك)';
          res.special.push({ id: 'mushtaraka', name: 'المسألة المشرّكة (الحِمارية)', text: 'أخذنا بالتشريك: قضى به عمر رضي الله عنه آخرًا، وهو مذهب مالك والشافعي؛ فيشارك الأشقاء الإخوةَ لأم في ثلثهم بالسوية لاشتراكهم في الأم. وعند أبي حنيفة وأحمد: يسقط الأشقاء لأنهم عصبة ولم يبق لهم شيء.' });
        } else res.special.push({ id: 'mushtaraka', name: 'المسألة المشرّكة (الحِمارية)', text: 'أخذنا بعدم التشريك (مذهب أبي حنيفة وأحمد): الأشقاء عصبة، والفروض استغرقت التركة فسقطوا. وعند مالك والشافعي يشاركون الإخوة لأم في الثلث بالسوية.' });
      }
    }

    // ===== الجد مع الإخوة (مذهب زيد) =====
    if (gfGroup) {
      const fixedSum = G.filter(g => g.fixed).reduce((s, g) => s.add(g.fixed), ZERO);
      const R = ONE.sub(fixedSum);
      const fb = A('fullBrother') ? c.fullBrother : 0, fs = A('fullSister') ? c.fullSister : 0, pb = A('patBrother') ? c.patBrother : 0, ps = A('patSister') ? c.patSister : 0;
      const H = 2 + 2 * (fb + pb) + fs + ps;
      const sibMembers = (keys, w2) => keys.filter(k => A(k)).map(k => ({ key: k, n: c[k], w: /Brother/.test(k) ? 2 : 1 }));
      const akdariyya = c.husband && A('mother') && !branch && sibCount < 2 && (fb + pb === 0) && (fs + ps === 1) && G.filter(g => g.fixed).length === 2;
      const gfNote = { id: 'jadd', name: 'الجد مع الإخوة', text: 'على مذهب زيد بن ثابت رضي الله عنه وهو قول الجمهور (مالك والشافعي وأحمد والصاحبين): الجد يقاسم الإخوة الأشقاء أو لأب، ويأخذ الأحظ له. وعند أبي حنيفة ورواية عن أحمد (واختاره ابن تيمية): الجد كالأب يحجب الإخوة.', options: [] };
      if (akdariyya) {
        const sk = fs ? 'fullSister' : 'patSister';
        addG({ id: 'akdar', members: [{ key: 'grandfather', n: 1, w: 2 }, { key: sk, n: 1, w: 1 }], fixed: F(2, 3), label: 'السدس + النصف', why: 'فُرض للجد السدس وللأخت النصف، فعالت المسألة، ثم جُمع نصيباهما وقُسم بينهما للذكر مثل حظ الأنثيين.', dalil: 'ijma', parts: [{ key: 'grandfather', fixed: F(1, 6) }, { key: sk, fixed: F(1, 2) }] });
        res.special.push({ id: 'akdariyya', name: 'المسألة الأكدرية', text: 'زوج وأم وجد وأخت: لا يُفرض للأخت مع الجد إلا فيها. يُفرض للزوج النصف وللأم الثلث وللجد السدس وللأخت النصف فتعول إلى تسعة، ثم يُضم نصيب الجد إلى نصيب الأخت ويُقسم بينهما أثلاثًا. وهي من أعقد مسائل زيد رضي الله عنه. وعند أبي حنيفة: يسقط الأخت بالجد.' });
      } else {
        const opt = [];
        const muq = R.cmp(ZERO) > 0 ? R.mul(2).div(H) : ZERO;
        if (fixedSum.zero) { opt.push({ id: 'muq', name: 'المقاسمة', v: muq }); opt.push({ id: 'third', name: 'ثلث المال', v: F(1, 3) }); }
        else { opt.push({ id: 'muq', name: 'المقاسمة', v: muq }); opt.push({ id: 'thirdRem', name: 'ثلث الباقي', v: R.div(3) }); opt.push({ id: 'sixth', name: 'سدس المال', v: F(1, 6) }); }
        let best;
        if (!fixedSum.zero && R.cmp(F(1, 6)) <= 0) best = opt.find(o => o.id === 'sixth');
        else best = opt.reduce((a, b) => b.v.cmp(a.v) > 0 ? b : a);
        const ties = opt.filter(o => o !== best && o.v.eq(best.v)).map(o => o.name);
        gfNote.options = opt.map(o => ({ name: o.name, v: o.v, best: o === best }));
        gfNote.choice = best.name + (ties.length ? ' (وتستوي معها: ' + ties.join('، ') + ')' : '');
        const sibTotal = R.sub(best.v);
        const mu3adda = (fb + fs) > 0 && (pb + ps) > 0;
        if (best.id === 'muq' && !mu3adda) {
          addG({ id: 'gfGroup', members: [{ key: 'grandfather', n: 1, w: 2 }].concat(sibMembers(sibKeys)), residual: true, label: 'المقاسمة', why: 'الباقي يقاسم فيه الجد الإخوة كأنه أخ، للذكر مثل حظ الأنثيين، لأن المقاسمة أحظ له.', dalil: 'ijma' });
        } else {
          const gfFixed = best.id === 'muq' ? muq : best.v;
          addG({ id: 'grandfather', members: [{ key: 'grandfather', n: 1, w: 1 }], fixed: R.cmp(F(1, 6)) < 0 && best.id === 'sixth' ? F(1, 6) : gfFixed, label: best.name, why: best.name + ' لأنه الأحظ له' + (best.id === 'muq' ? ' (عُدّ الإخوة لأب على الجد ثم رجع نصيبهم للأشقاء: المعادّة).' : '.'), dalil: 'ijma' });
          if (sibTotal.cmp(ZERO) <= 0) {
            sibKeys.filter(A).forEach(k => block(k, 'استغراق الفروض', 'لم يبق للإخوة شيء بعد الفروض والسدس للجد، فسقطوا.'));
          } else if (!mu3adda) {
            addG({ id: 'sibs', members: sibMembers(sibKeys), residual: true, why: 'الباقي للإخوة تعصيبًا، للذكر مثل حظ الأنثيين.', dalil: 'kalala' });
          } else {
            if (fb) {
              addG({ id: 'fullBrother', members: sibMembers(['fullBrother', 'fullSister']), residual: true, why: 'الباقي للأشقاء تعصيبًا بعد المعادّة.', dalil: 'kalala' });
              ['patBrother', 'patSister'].filter(A).forEach(k => block(k, 'الأخ الشقيق (بعد المعادّة)', 'عُدّ على الجد في المقاسمة ثم حجبه الشقيق فرجع نصيبه إليه.'));
            } else {
              const cap = fs === 1 ? F(1, 2) : F(2, 3);
              const fsGet = sibTotal.cmp(cap) < 0 ? sibTotal : cap;
              const left = sibTotal.sub(fsGet);
              if (left.zero) {
                addG({ id: 'fullSister', members: sibMembers(['fullSister']), residual: true, why: 'تأخذ الشقيقة الباقي كله بعد المعادّة لأنه لا يزيد عن فرضها.', dalil: 'kalala' });
                ['patBrother', 'patSister'].filter(A).forEach(k => block(k, 'الأخت الشقيقة (بعد المعادّة)', 'عُدّ على الجد ثم لم يبق له شيء بعد أن أخذت الشقيقة تمام فرضها.'));
              } else {
                addG({ id: 'fullSister', members: sibMembers(['fullSister']), fixed: fsGet, label: frName(fsGet), why: 'تأخذ الشقيقة تمام فرضها (' + frName(cap) + ') بعد المعادّة.', dalil: 'kalala' });
                addG({ id: 'patSibs', members: sibMembers(['patBrother', 'patSister']), residual: true, why: 'الباقي بعد تمام فرض الشقيقة للإخوة لأب تعصيبًا.', dalil: 'kalala' });
              }
            }
            res.special.push({ id: 'muadda', name: 'المعادّة', text: 'إذا اجتمع مع الجد إخوة أشقاء وإخوة لأب عدّ الأشقاءُ الإخوةَ لأب على الجد في القسمة لينقصوا نصيبه، ثم يرجع الأشقاء على الإخوة لأب فيأخذون ما بأيديهم، إلا الشقيقة الواحدة أو الأكثر فتأخذ تمام فرضها والباقي للإخوة لأب.' });
          }
        }
      }
      res.special.unshift(gfNote);
    }

    // توحيد الأوزان: لا يُعدّ الذكر برأسين إلا مع وجود الإناث في الصنف نفسه
    G.forEach(g => { const gw = g.members.map(m => m.w).reduce(gcd, 0) || 1; g.members.forEach(m => m.w /= gw); });
    // ===== أصل المسألة =====
    const fixedG = G.filter(g => g.fixed);
    const resG = G.filter(g => g.residual);
    const heads = g => g.members.reduce((s, m) => s + m.n * m.w, 0);
    const steps = res.steps;
    let asl, sihamOf = new Map();
    if (fixedG.length) {
      const dens = fixedG.map(g => g.fixed.d);
      asl = dens.reduce(lcm, 1);
      steps.asl = { by: 'dens', dens: [...new Set(dens)], asl };
      fixedG.forEach(g => sihamOf.set(g, g.fixed.mul(asl).val()));
    } else if (resG.length) {
      asl = heads(resG[0]);
      steps.asl = { by: 'heads', asl };
    }
    let sumF = fixedG.reduce((s, g) => s + sihamOf.get(g), 0);
    let base = asl;
    const rem = asl - sumF;
    if (resG.length) {
      const r = resG[0];
      const got = Math.max(0, rem);
      sihamOf.set(r, (sihamOf.get(r) || 0) + got);
      steps.residual = { got, label: r.id };
      if (got === 0 && !r.fixed) {
        r.members.forEach(m => block(m.key, 'استغراق الفروض', 'عاصب لم يبق له شيء بعد أصحاب الفروض فسقط.'));
        G.splice(G.indexOf(r), 1);
      }
    }
    let baytmal = 0;
    if (sumF > asl) { steps.awl = { from: asl, to: sumF }; base = sumF; }
    else if (!resG.length && sumF < asl) {
      const raddG = fixedG.filter(g => !g.spouse);
      const spG = fixedG.find(g => g.spouse);
      if (opts.radd === 'radd' && raddG.length) {
        if (!spG && raddG.length === 1) {
          const h = heads(raddG[0]);
          steps.radd = { type: 'single', from: asl, to: h };
          sihamOf.set(raddG[0], h); base = h;
        } else if (!spG) {
          const s = raddG.reduce((a, g) => a + sihamOf.get(g), 0);
          steps.radd = { type: 'noSpouse', from: asl, to: s };
          base = s;
        } else {
          const spAsl = spG.fixed.d, spS = spG.fixed.n; // n/d
          const r = raddG.map(g => sihamOf.get(g)); const gg = r.reduce(gcd, 0); const rr = r.map(x => x / gg); const sumR = rr.reduce((a, b) => a + b, 0);
          const remS = spAsl - spS; const m = sumR / gcd(remS, sumR);
          const jami = spAsl * m;
          steps.radd = { type: 'spouse', spouseAsl: spAsl, spouseS: spS, raddAsl: sumR, rem: remS, rel: remS % sumR === 0 ? 'tamathul' : (gcd(remS, sumR) > 1 ? 'tawafuq' : 'tabayun'), mult: m, jami, raddParts: raddG.map((g, i) => ({ id: g.id, r: rr[i] })) };
          sihamOf.set(spG, spS * m);
          raddG.forEach((g, i) => sihamOf.set(g, remS * m / sumR * rr[i]));
          base = jami; steps.asl.raddOrig = asl;
        }
      } else if (spG && !raddG.length && opts.spouseRadd) {
        steps.radd = { type: 'spouseOnly', from: asl, to: sihamOf.get(spG) };
        base = sihamOf.get(spG);
      } else {
        baytmal = asl - sumF;
        steps.baytmal = { siham: baytmal, why: raddG.length ? 'على قول من لا يرى الرد (متقدمي المالكية والشافعية): الباقي لبيت المال.' : 'لا يُرد على الزوجين عند الجمهور؛ فالباقي لذوي الأرحام إن وُجدوا، وإلا فلبيت المال.' };
      }
    }

    // ===== التصحيح =====
    let juz = 1; const tsh = [];
    G.forEach(g => {
      const s = sihamOf.get(g) || 0; const h = heads(g);
      if (h <= 1 || s === 0) return;
      if (s % h === 0) return;
      const gg = gcd(s, h); const m = h / gg;
      tsh.push({ id: g.id, s, h, rel: gg > 1 ? 'tawafuq' : 'tabayun', m });
    });
    if (tsh.length) {
      juz = tsh.map(t => t.m).reduce(lcm, 1);
      steps.tashih = { groups: tsh, juz, total: base * juz };
    }
    const total = base * juz;

    // ===== النتائج =====
    const out = [];
    G.forEach(g => {
      const s = (sihamOf.get(g) || 0) * juz; const h = heads(g);
      g.siham = sihamOf.get(g) || 0; g.heads = h;
      g.members.forEach(m => {
        const each = s / h * m.w; const tot = each * m.n;
        out.push({ key: m.key, n: m.n, label: label(m.key, m.n), group: g.id, each, siham: tot, frac: F(tot, total), amount: estate * tot / total, amountEach: estate * each / total });
      });
      g.labelShare = g.label || (g.fixed && g.residual ? 'السدس + الباقي' : g.fixed ? frName(g.fixed) : 'الباقي تعصيبًا');
      g.title = g.members.map(m => label(m.key, m.n)).join(' و');
    });
    if (baytmal) out.push({ key: 'baytmal', n: 1, label: 'الباقي (ذوو الأرحام أو بيت المال)', siham: baytmal * juz, each: baytmal * juz, frac: F(baytmal * juz, total), amount: estate * baytmal * juz / total });
    res.groups = G; res.results = out; res.asl = asl; res.base = base; res.total = total; res.juz = juz;
    // تحقق
    const sumOut = out.reduce((a, o) => a + o.siham, 0);
    res.check = sumOut === total;
    // تسميات مشهورة
    if (steps.awl && steps.awl.from === 24 && steps.awl.to === 27) res.special.push({ id: 'minbariyya', name: 'المسألة المنبرية', text: 'سُئل عنها علي رضي الله عنه وهو على المنبر فقال: «صار ثُمنها تُسعًا»؛ لأن الزوجة أخذت ٣ من ٢٧.' });
    return res;
  }

  const api = { solve, HEIRS, ORDER, label, Fr, F, frName, DALIL, DEFAULT_OPTS, AR };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Mawarith = api;
})(typeof window !== 'undefined' ? window : globalThis);
