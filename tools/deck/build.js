// يبني عرض PowerPoint تفاعليًا لدرس من دروس كتب المكتبة (التحفة السنية، الرحبية…).
// الاستخدام: node build.js lessons/01.js | rahbiyya/01.js [مجلد الإخراج]
// الترتيب: الغلاف ← الفهرس ← نص المتن ← الملخص والشواهد ← الخريطة الذهنية ← التقويم ← نموذج الإجابة ← الختام
// الحركات والانتقالات والروابط تُضاف بعد الكتابة عبر animate.py من ملف manifest.
const pptxgen = require('pptxgenjs');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const sharp = require('sharp');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const Fa = require('react-icons/fa');
const { Assets } = require('./assets');
const QURAN = require('quran-json/dist/quran.json');

// ---------- الهوية ----------
const C = {
  dark: '053524', green: '0a6e4b', gold: 'b8862b', goldL: 'e9b44c', cream: 'fff2c8',
  ink: '1f2a24', muted: '5f6f66', paper: 'ffffff', ok: '1e8e4f', bad: 'c0392b',
};
const BRANCH = ['0a6e4b', '1f6f8b', 'a8741a', '8a3b5c', '5b4a8b', '2f7d5b', '9a4f1e'];
const HEAD = 'Aref Ruqaa', BODY = 'Tajawal';
const W = 13.333, H = 7.5;
// إعدادات كل كتاب: الاسم والمؤلف وعناوين الأقسام ومجلد الإخراج
const BOOKS = {
  tuhfa: {
    name: 'التحفة السنية بشرح المقدمة الآجرومية', author: 'لمحمد محيي الدين عبد الحميد', short: 'التحفة السنية', dir: 'التحفة-السنية',
    sec: { matn: 'نص المتن', sum: 'الملخص والشواهد', map: 'الخريطة الذهنية', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'الملخص', ex: 'الشواهد المعربة', quiz: 'التقويم' },
    ex: { quran: 'شاهد من القرآن الكريم', hadith: 'شاهد من الحديث النبوي', poem: 'شاهد من الشعر العربي' },
  },
  rahbiyya: {
    name: 'متن الرحبية: بغية الباحث عن جمل الموارث', author: 'للإمام محمد بن علي الرحبي (ت ٥٧٧هـ)', short: 'الرحبية', dir: 'الرحبية',
    mapFirst: true,
    sec: { matn: 'نص المنظومة', sum: 'الشرح والأدلة', map: 'التشجير', quiz: 'أمثلة وتطبيقات', ans: 'الحل النموذجي' },
    chip: { sum: 'الشرح', ex: 'الأدلة', quiz: 'تطبيقات' },
    ex: { quran: 'الدليل من القرآن الكريم', hadith: 'الدليل من السنة النبوية', poem: 'شاهد من الشعر العربي' },
  },
  umda: {
    name: 'عمدة البيان في تجويد القرآن', author: 'للشيخ محمد سعيد الأفغاني رحمه الله (ط١١، ١٤٣٩هـ)', short: 'عمدة البيان', dir: 'عمدة-البيان',
    mapFirst: true,
    sec: { matn: 'نص الكتاب', sum: 'الشرح والشواهد', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'الشرح', ex: 'الشواهد', quiz: 'نمط اختبار المستويات' },
    ex: { quran: 'شاهد من القرآن الكريم', hadith: 'من السنة النبوية', poem: 'شاهد من الشعر العربي' },
    noteLbl: 'الشاهد', rowsHdr: ['الكلمة', 'الحكم', 'بيانه'], reveal: 'اضغط هنا لإظهار الإجابة',
  },
  qatr: {
    name: 'قطر الندى وبل الصدى', author: 'للإمام جمال الدين ابن هشام الأنصاري (ت ٧٦١هـ)', short: 'قطر الندى', dir: 'قطر-الندى',
    mapFirst: true,
    sec: { matn: 'نص المتن', sum: 'الشرح والشواهد', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'الشرح', ex: 'الشواهد المعربة', quiz: 'نمط اختبار المستويات' },
    ex: { quran: 'شاهد من القرآن الكريم', hadith: 'شاهد من الحديث النبوي', poem: 'شاهد من الشعر العربي' },
    noteLbl: 'الشاهد',
  },
  akhsar: {
    name: 'أخصر المختصرات', author: 'للإمام محمد بن بدر الدين ابن بلبان الحنبلي (ت ١٠٨٣هـ)', short: 'أخصر المختصرات', dir: 'أخصر-المختصرات',
    mapFirst: true,
    sec: { matn: 'نص المتن', sum: 'الشرح والأدلة', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'الشرح', ex: 'الأدلة', quiz: 'نمط اختبار المستويات' },
    ex: { quran: 'الدليل من القرآن الكريم', hadith: 'الدليل من السنة النبوية', poem: 'شاهد من الشعر العربي' },
    noteLbl: 'وجه الدلالة',
  },
  shurut: {
    name: 'مختصر شروط الصلاة وأركانها وواجباتها', author: 'مختصر من رسالة الإمام محمد بن عبد الوهاب (ت ١٢٠٦هـ)', short: 'شروط الصلاة', dir: 'مختصر-شروط-الصلاة',
    sec: { matn: 'نص المتن', sum: 'الشرح والأدلة', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'الشرح', ex: 'الأدلة', quiz: 'نمط اختبار المستويات' },
    ex: { quran: 'الدليل من القرآن الكريم', hadith: 'الدليل من السنة النبوية', poem: 'من الشعر' },
    noteLbl: 'وجه الدلالة',
  },
  adhkar: {
    name: 'المختصر المختار من الأدعية والأذكار', author: 'إعداد مكتب إتقان للتحقيق والدراسات العلمية · تقديم د. عزيز بن فرحان العنزي', short: 'الأدعية والأذكار', dir: 'الأدعية-والأذكار',
    // التشجير قبل التقويم (الترتيب المعتمد للمتون الجديدة)
    sec: { matn: 'نص الكتاب', sum: 'الشرح والمعاني', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'المعاني والفضائل', ex: 'الأدلة والفضائل', quiz: 'نمط اختبار المستويات' },
    ex: { quran: 'من القرآن الكريم', hadith: 'من السنة النبوية', poem: 'من الشعر' },
    noteLbl: 'الفائدة',
  },
  waraqat: {
    name: 'الورقات في أصول الفقه', author: 'لإمام الحرمين أبي المعالي الجويني (ت ٤٧٨هـ)', short: 'الورقات', dir: 'الورقات',
    sec: { matn: 'نص المتن', sum: 'الشرح والأمثلة', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'الشرح', ex: 'الأمثلة والأدلة', quiz: 'نمط اختبار المستويات' },
    ex: { quran: 'من القرآن الكريم', hadith: 'من السنة النبوية', poem: 'من الشعر' },
    noteLbl: 'وجه الدلالة',
  },
  aqida: {
    name: 'العقيدة سؤال وجواب', author: 'جمع وترتيب الشيخ حماد بن شملان الظفيري، وتقديم الشيخ صالح بن سعد السحيمي', short: 'العقيدة سؤال وجواب', dir: 'العقيدة-سؤال-وجواب',
    // التشجير قبل التقويم (الترتيب المعتمد للمتون الجديدة)
    sec: { matn: 'نص الكتاب', sum: 'الشرح والأدلة', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'الشرح', ex: 'الأدلة', quiz: 'نمط اختبار المستويات' },
    ex: { quran: 'الدليل من القرآن الكريم', hadith: 'الدليل من السنة النبوية', poem: 'من الشعر' },
    noteLbl: 'وجه الدلالة',
  },
  qawaid4: {
    name: 'القواعد الأربع', author: 'للإمام محمد بن عبد الوهاب التميمي (ت ١٢٠٦هـ)', short: 'القواعد الأربع', dir: 'القواعد-الأربع',
    sec: { matn: 'نص المتن', sum: 'الشرح والأدلة', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'الشرح', ex: 'الأدلة', quiz: 'نمط اختبار المستويات' },
    ex: { quran: 'الدليل من القرآن الكريم', hadith: 'الدليل من السنة النبوية', poem: 'من الشعر' },
    noteLbl: 'وجه الدلالة',
  },
  usul3: {
    name: 'ثلاثة الأصول وأدلتها', author: 'للإمام محمد بن عبد الوهاب التميمي (ت ١٢٠٦هـ)', short: 'ثلاثة الأصول', dir: 'ثلاثة-الأصول',
    sec: { matn: 'نص المتن', sum: 'الشرح والأدلة', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'الشرح', ex: 'الأدلة', quiz: 'نمط اختبار المستويات' },
    ex: { quran: 'الدليل من القرآن الكريم', hadith: 'الدليل من السنة النبوية', poem: 'من الشعر' },
    noteLbl: 'وجه الدلالة',
  },
  nawaqid: {
    name: 'نواقض الإسلام', author: 'للإمام محمد بن عبد الوهاب التميمي (ت ١٢٠٦هـ)', short: 'نواقض الإسلام', dir: 'نواقض-الإسلام',
    sec: { matn: 'نص المتن', sum: 'الشرح والأدلة', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'الشرح', ex: 'الأدلة', quiz: 'نمط اختبار المستويات' },
    ex: { quran: 'الدليل من القرآن الكريم', hadith: 'الدليل من السنة النبوية', poem: 'من الشعر' },
    noteLbl: 'وجه الدلالة',
  },
  shudhur: {
    name: 'شذور الذهب في معرفة كلام العرب', author: 'للإمام جمال الدين ابن هشام الأنصاري (ت ٧٦١هـ)', short: 'شذور الذهب', dir: 'شذور-الذهب',
    // التشجير قبل التقويم (الترتيب المعتمد للمتون الجديدة)
    sec: { matn: 'نص المتن', sum: 'الشرح والأمثلة', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'الشرح', ex: 'الشواهد المعربة', quiz: 'نمط اختبار المستويات' },
    ex: { quran: 'شاهد من القرآن الكريم', hadith: 'شاهد من الحديث النبوي', poem: 'شاهد من الشعر العربي' },
    noteLbl: 'الشاهد',
  },
  jazari: {
    name: 'المقدمة الجزرية', author: 'للإمام محمد بن محمد ابن الجزري (ت ٨٣٣هـ)', short: 'الجزرية', dir: 'الجزرية',
    // التشجير قبل التقويم (الترتيب المعتمد للمتون الجديدة)
    sec: { matn: 'نص المنظومة', sum: 'الشرح', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'الشرح', ex: 'الشواهد القرآنية', quiz: 'نمط اختبار المستويات' },
    ex: { quran: 'تطبيق من القرآن الكريم', hadith: 'من الحديث النبوي', poem: 'من النظم' },
    noteLbl: 'الشاهد', rowsHdr: ['الكلمة', 'الحكم', 'بيانه'], reveal: 'اضغط هنا لإظهار الإجابة',
  },
  bayquniyya: {
    name: 'المنظومة البيقونية في مصطلح الحديث', author: 'لعمر بن محمد البيقوني الدمشقي (ت نحو ١٠٨٠هـ)', short: 'البيقونية', dir: 'البيقونية',
    // التشجير قبل التقويم (اعتمده المعلم ٢٠٢٦-١١-٢٩، وهو الترتيب الافتراضي للمتون القادمة)
    sec: { matn: 'نص المنظومة', sum: 'الشرح والأمثلة', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'الشرح', ex: 'الأمثلة الحديثية', quiz: 'نمط اختبار المستويات' },
    ex: { quran: 'من القرآن الكريم', hadith: 'مثال من الحديث', poem: 'من الشعر' },
    noteLbl: 'وجه التمثيل',
  },
  qutrub: {
    name: 'نظم مثلث قطرب', author: 'لسديد الدين عبد الوهاب بن الحسن المهلبي البهنسي (ت ٦٨٥هـ)', short: 'مثلث قطرب', dir: 'مثلث-قطرب',
    // التشجير قبل التقويم (الترتيب المعتمد للمتون الجديدة)
    sec: { matn: 'نص المنظومة', sum: 'الشرح والمعاني', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'الشرح', ex: 'الشواهد', quiz: 'نمط اختبار المستويات' },
    ex: { quran: 'شاهد من القرآن الكريم', hadith: 'شاهد من الحديث النبوي', poem: 'شاهد من الشعر العربي' },
    noteLbl: 'الشاهد', rowsHdr: ['الكلمة', 'ضبطها', 'معناها'],
  },
  shadha: {
    name: 'شذا العرف في فن الصرف', author: 'للشيخ أحمد بن محمد الحملاوي (ت ١٣٥١هـ)', short: 'شذا العرف', dir: 'شذا-العرف',
    // التشجير قبل التقويم (الترتيب المعتمد للمتون الجديدة)
    sec: { matn: 'نص الكتاب', sum: 'الشرح والأمثلة', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'الشرح', ex: 'الشواهد الموزونة', quiz: 'نمط اختبار المستويات' },
    ex: { quran: 'شاهد من القرآن الكريم', hadith: 'شاهد من الحديث النبوي', poem: 'شاهد من الشعر العربي' },
    noteLbl: 'الشاهد', rowsHdr: ['الكلمة', 'وزنها', 'بيانه'],
  },
  sarf: {
    name: 'الصرف التعليمي والتطبيق في القرآن الكريم', author: 'للأستاذ الدكتور محمود سليمان ياقوت، كلية الآداب بجامعة الكويت', short: 'الصرف التعليمي', dir: 'الصرف-التعليمي',
    // التشجير قبل التقويم (الترتيب المعتمد للكتب الجديدة)
    sec: { matn: 'نص الكتاب', sum: 'الشرح والأمثلة', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'الشرح', ex: 'التطبيق في القرآن الكريم', quiz: 'نمط اختبار المستويات' },
    ex: { quran: 'التطبيق في القرآن الكريم', hadith: 'من الحديث النبوي', poem: 'من الشعر العربي' },
    noteLbl: 'وجه التطبيق', rowsHdr: ['الكلمة', 'وزنها', 'بيانه'],
  },
  muharrar: {
    name: 'التفسير المحرر للقرآن الكريم', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر', dir: 'التفسير-المحرر',
    // التشجير قبل التقويم (الترتيب المعتمد للكتب الجديدة)؛ «المتن» هنا هو الآيات نفسها (L.ayat) بخط مصحف المدينة
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar2: {
    name: 'التفسير المحرر للقرآن الكريم: سورة آل عمران', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: آل عمران', dir: 'التفسير-المحرر-آل-عمران',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar3: {
    name: 'التفسير المحرر للقرآن الكريم: سورة النساء', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: النساء', dir: 'التفسير-المحرر-النساء',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar4: {
    name: 'التفسير المحرر للقرآن الكريم: سورة المائدة', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: المائدة', dir: 'التفسير-المحرر-المائدة',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar5: {
    name: 'التفسير المحرر للقرآن الكريم: سورة الأنعام', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: الأنعام', dir: 'التفسير-المحرر-الأنعام',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar6: {
    name: 'التفسير المحرر للقرآن الكريم: سورة الأعراف', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: الأعراف', dir: 'التفسير-المحرر-الأعراف',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar7: {
    name: 'التفسير المحرر للقرآن الكريم: سورة الأنفال', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: الأنفال', dir: 'التفسير-المحرر-الأنفال',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar8: {
    name: 'التفسير المحرر للقرآن الكريم: سورة التوبة', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: التوبة', dir: 'التفسير-المحرر-التوبة',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar9: {
    name: 'التفسير المحرر للقرآن الكريم: سورة يونس', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: يونس', dir: 'التفسير-المحرر-يونس',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar10: {
    name: 'التفسير المحرر للقرآن الكريم: سورة هود', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: هود', dir: 'التفسير-المحرر-هود',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar11: {
    name: 'التفسير المحرر للقرآن الكريم: سورة يوسف', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: يوسف', dir: 'التفسير-المحرر-يوسف',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar12: {
    name: 'التفسير المحرر للقرآن الكريم: سورة الرعد، سورة إبراهيم', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: الرعد وإبراهيم', dir: 'التفسير-المحرر-الرعد-وإبراهيم',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar13: {
    name: 'التفسير المحرر للقرآن الكريم: سورة الحجر، سورة النحل', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: الحجر والنحل', dir: 'التفسير-المحرر-الحجر-والنحل',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar14: {
    name: 'التفسير المحرر للقرآن الكريم: سورة الإسراء', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: الإسراء', dir: 'التفسير-المحرر-الإسراء',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar15: {
    name: 'التفسير المحرر للقرآن الكريم: سورة الكهف', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: الكهف', dir: 'التفسير-المحرر-الكهف',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar16: {
    name: 'التفسير المحرر للقرآن الكريم: سورة مريم، سورة طه', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: مريم وطه', dir: 'التفسير-المحرر-مريم-وطه',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar17: {
    name: 'التفسير المحرر للقرآن الكريم: سورة الأنبياء', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: الأنبياء', dir: 'التفسير-المحرر-الأنبياء',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar18: {
    name: 'التفسير المحرر للقرآن الكريم: سورة الحج، سورة المؤمنون', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: الحج والمؤمنون', dir: 'التفسير-المحرر-الحج-والمؤمنون',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar19: {
    name: 'التفسير المحرر للقرآن الكريم: سورة النور', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: النور', dir: 'التفسير-المحرر-النور',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar20: {
    name: 'التفسير المحرر للقرآن الكريم: سورة الفرقان', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: الفرقان', dir: 'التفسير-المحرر-الفرقان',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar21: {
    name: 'التفسير المحرر للقرآن الكريم: سورة الشعراء', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: الشعراء', dir: 'التفسير-المحرر-الشعراء',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar22: {
    name: 'التفسير المحرر للقرآن الكريم: سورة النمل', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: النمل', dir: 'التفسير-المحرر-النمل',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar23: {
    name: 'التفسير المحرر للقرآن الكريم: سورة القصص، سورة العنكبوت', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: القصص والعنكبوت', dir: 'التفسير-المحرر-القصص-والعنكبوت',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar24: {
    name: 'التفسير المحرر للقرآن الكريم: سورة الروم، سورة لقمان، سورة السجدة', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: الروم ولقمان والسجدة', dir: 'التفسير-المحرر-الروم-ولقمان-والسجدة',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar25: {
    name: 'التفسير المحرر للقرآن الكريم: سورة الأحزاب', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: الأحزاب', dir: 'التفسير-المحرر-الأحزاب',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar26: {
    name: 'التفسير المحرر للقرآن الكريم: سورة سبأ، سورة فاطر', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: سبأ وفاطر', dir: 'التفسير-المحرر-سبأ-وفاطر',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar27: {
    name: 'التفسير المحرر للقرآن الكريم: سورة يس، سورة الصافات', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: يس والصافات', dir: 'التفسير-المحرر-يس-والصافات',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar28: {
    name: 'التفسير المحرر للقرآن الكريم: سورة ص', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: ص', dir: 'التفسير-المحرر-ص',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar29: {
    name: 'التفسير المحرر للقرآن الكريم: سورة الزمر', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: الزمر', dir: 'التفسير-المحرر-الزمر',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar30: {
    name: 'التفسير المحرر للقرآن الكريم: سورة غافر', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: غافر', dir: 'التفسير-المحرر-غافر',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar31: {
    name: 'التفسير المحرر للقرآن الكريم: سورة فصلت، سورة الشورى', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: فصلت والشورى', dir: 'التفسير-المحرر-فصلت-والشورى',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  muharrar32: {
    name: 'التفسير المحرر للقرآن الكريم: سورة الزخرف، سورة الدخان', author: 'القسم العلمي بمؤسسة الدرر السنية، بمراجعة الشيخ د. خالد السبت والشيخ د. أحمد سعد الخطيب', short: 'التفسير المحرر: الزخرف والدخان', dir: 'التفسير-المحرر-الزخرف-والدخان',
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  majalis: {
    name: 'مجالس التفسير: سورة الفاتحة وسورة البقرة', author: 'تفريغ المجالس المرئية لمعهد القراءات وإعداد معلمي القرآن الكريم بالبحرين', short: 'مجالس التفسير', dir: 'مجالس-التفسير',
    // مثل التفسير المحرر: الآيات (L.ayat) بخط المصحف ← التفسير آيةً آية ← التشجير ← التقويم
    sec: { matn: 'الآيات', sum: 'التفسير', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'التفسير', ex: 'تفسير الآيات', quiz: 'اختبر فهمك' },
    ex: { quran: 'تفسير الآية', hadith: 'من السنة النبوية', poem: 'من الشعر العربي' },
    noteLbl: 'المعنى', rowsHdr: ['الكلمة', 'معناها', 'بيانها'], noteBelow: true,
  },
  mawarith: {
    name: 'مباحث في علم المواريث', author: 'للدكتور مصطفى مسلم، أستاذ التفسير وعلوم القرآن سابقًا بجامعة الشارقة', short: 'علم المواريث', dir: 'مباحث-في-علم-المواريث',
    // التشجير قبل التقويم (الترتيب المعتمد للمتون الجديدة)
    sec: { matn: 'نص الكتاب', sum: 'الشرح والأمثلة', map: 'التشجير', quiz: 'المسائل والتقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'الشرح', ex: 'الأدلة', quiz: 'نمط اختبار المستويات' },
    ex: { quran: 'الدليل من القرآن الكريم', hadith: 'الدليل من السنة النبوية', poem: 'من الشعر' },
    noteLbl: 'وجه الدلالة', masalaLbl: 'مسألة محلولة',
    calc: { file: 'حاسبة المواريث.html', from: 4, label: 'افتح حاسبة المواريث', sub: 'أدخل أي مسألة يسأل عنها الطالب، وتُحل خطوة خطوة',
      note: 'افتح العرض من مجلد «عروض» نفسه؛ فالحاسبة ملف بجانبه وتعمل بلا إنترنت. الرابط يعمل في PowerPoint على الحاسب، لا على الآيباد.' },
  },
  imriti: {
    name: 'نظم الورقات في أصول الفقه', author: 'لشرف الدين يحيى العمريطي (ت بعد ٩٨٩هـ)', short: 'نظم الورقات', dir: 'نظم-الورقات',
    sec: { matn: 'نص المنظومة', sum: 'الشرح والأمثلة', map: 'التشجير', quiz: 'التقويم', ans: 'نموذج الإجابة' },
    chip: { sum: 'الشرح', ex: 'الأدلة والأمثلة', quiz: 'نمط اختبار المستويات' },
    ex: { quran: 'من القرآن الكريم', hadith: 'من السنة النبوية', poem: 'من الشعر' },
    noteLbl: 'وجه الدلالة',
  },
};
// ألوان المذاهب الأربعة ثابتة في كل الكتب
const MADHAB = { 'الحنفية': '1f6f8b', 'المالكية': 'a8741a', 'الشافعية': '0a6e4b', 'الحنابلة': '8a3b5c' };
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];

// ---------- القرآن من المصدر ----------
function ayah(ref, words) {
  const [s, a] = ref.split(':').map(Number);
  const sura = QURAN[s - 1];
  let text = sura.verses[a - 1].text.replace('۞', '').trim();
  let partial = false;
  if (words) {
    const all = text.split(/\s+/);
    const [from, to] = words;
    text = all.slice(from - 1, to).join(' ');
    partial = from > 1 || to < all.length;
    text = text.replace(/[ۖ-ۜ]+$/, '').trim();
  }
  return { text, sura: sura.name, no: a, label: `سورة ${sura.name}، ${partial ? 'من ' : ''}الآية ${AR(a)}` };
}

// ---------- أيقونات ----------
async function icon(name, color, size = 256) {
  const svg = renderToStaticMarkup(React.createElement(Fa[name], { color: '#' + color, size }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return 'image/png;base64,' + buf.toString('base64');
}

// ---------- تقدير ارتفاع النص ----------
function textH(str, wIn, pt, lh = 1.3, cf = 0.47) {
  const cpl = Math.max(8, Math.floor((wIn - 0.2) * 72 / (pt * cf)));
  const lines = String(str).split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(l.length / cpl)), 0);
  return lines * pt * lh / 72 + 0.16;
}

// **نص** يصير عريضًا بلون مميز
// كل سطر (\n) يُقسَّم على حدة، وآخر قطعة في السطر تحمل breakLine
function runs(str, base, accent) {
  const lines = String(str).split('\n');
  const out = [];
  let bold = false;
  lines.forEach((line, li) => {
    const parts = line.split('**');
    const seg = [];
    parts.forEach((t, i) => {
      if (i > 0) bold = !bold;
      if (t) seg.push({ text: t, options: { ...base, ...(bold ? { bold: true, color: accent || base.color } : {}) } });
    });
    if (!seg.length) seg.push({ text: ' ', options: { ...base } });
    if (li < lines.length - 1) seg[seg.length - 1].options.breakLine = true;
    out.push(...seg);
  });
  return out;
}

// كل كلمة قرآنية داخل الكلام قطعة مستقلة بخط أميري، وإلا تقطعت حروفها (Tajawal بلا علامات الرسم العثماني)
const { splitQuran } = require('../site/src/arabic.js');
function quranText(text) {
  const src = Array.isArray(text) ? text : typeof text === 'string' ? [{ text, options: {} }] : null;
  if (!src) return text;
  const out = src.flatMap((r) => {
    if (typeof r.text !== 'string') return [r];
    const p = splitQuran(r.text); if (!p.some((x) => x.q)) return [r];
    const { breakLine, ...o } = r.options || {};
    return p.map((x, i) => ({ text: x.t, options: { ...o, ...(x.q ? { fontFace: 'Amiri' } : {}), ...(breakLine && i === p.length - 1 ? { breakLine } : {}) } }));
  });
  return out.length === src.length ? text : out;
}

async function build(lessonFile, outDir) {
  const L = require(path.resolve(lessonFile));
  const BK = BOOKS[L.book || 'tuhfa'];
  if (!outDir) outDir = path.join(__dirname, '..', '..', BK.dir, 'عروض');
  const assets = new Assets(path.join(__dirname, '.cache'));
  await assets.open();
  const BG = { dark: await assets.background('dark'), light: await assets.background('light'), map: await assets.background('map') };
  const ICON = {};
  for (const [k, n, c] of [
    ['home', 'FaHome', 'ffffff'], ['matn', 'FaScroll', C.gold], ['sum', 'FaLightbulb', C.gold],
    ['map', 'FaProjectDiagram', C.gold], ['quiz', 'FaClipboardCheck', C.gold], ['ans', 'FaKey', C.gold],
    ['quran', 'FaBookOpen', C.green], ['hadith', 'FaMosque', C.green], ['poem', 'FaFeatherAlt', C.green],
    ['click', 'FaHandPointer', C.gold], ['calc', 'FaCalculator', C.dark], ['calcW', 'FaCalculator', C.goldL],
  ]) ICON[k] = await icon(n, c);

  const pres = new pptxgen();
  pres.layout = 'LAYOUT_WIDE';
  pres.author = 'قسم التربية الإسلامية';
  pres.title = `الدرس ${L.no}: ${L.title}`;
  pres.theme = { headFontFace: HEAD, bodyFontFace: BODY };

  const manifest = [];
  let cur; // {slide, m, n}
  // التقويم الشامل (comprehensive) ليس فيه إلا قسما التقويم ونموذج الإجابة
  const SECTIONS = [
    { key: 'matn', title: BK.sec.matn, icon: 'matn' },
    { key: 'sum', title: BK.sec.sum, icon: 'sum' },
    { key: 'map', title: BK.sec.map, icon: 'map' },
    { key: 'quiz', title: BK.sec.quiz, icon: 'quiz' },
    { key: 'ans', title: BK.sec.ans, icon: 'ans' },
  ].filter((s) => !L.comprehensive || ['quiz', 'ans'].includes(s.key) || (s.key === 'map' && L.maps))
    .sort((a, b) => (BK.mapFirst ? (b.key === 'map') - (a.key === 'map') : 0));
  const sn = (key) => SECTIONS.findIndex((s) => s.key === key) + 1;
  const LBL = L.label || `الدرس ${AR(L.no)}`;
  const sectionSlide = {};
  const AGENDA = 2;

  function newSlide(kind, bg) {
    const slide = pres.addSlide();
    slide.background = { path: BG[bg] };
    const m = { kind, steps: [], triggers: [], links: {} };
    manifest.push(m);
    cur = { slide, m, n: 0, no: manifest.length };
    return cur;
  }
  const name = () => `o${++cur.n}`;
  // الهوامش تُكتب هنا بالبوصة وبترتيب CSS [أعلى، يمين، أسفل، يسار]،
  // وpptxgenjs يقرؤها بالنقاط وبترتيب [يسار، يمين، أسفل، أعلى]
  const pts = (m) => (Array.isArray(m) ? [m[3], m[1], m[2], m[0]].map((v) => v * 72) : m * 72);
  const T = (text, o) => { const n = o.objectName || name(); cur.slide.addText(quranText(text), { isTextBox: true, rtlMode: true, lang: 'ar-SA', fontFace: BODY, align: 'right', valign: 'middle', ...o, margin: pts(o.margin ?? 0.08), objectName: n }); return n; };
  const S = (shape, o) => { const n = name(); cur.slide.addShape(shape, { ...o, objectName: n }); return n; };
  const I = (o) => { const n = name(); cur.slide.addImage({ ...o, objectName: n }); return n; };
  const step = (items, opt = {}) => cur.m.steps.push({ auto: !!opt.auto, items });
  // نجمة مفرّغة تدور ببطء بلا توقف (زخرفة الشرائح الداكنة)
  const spinStar = (x, y, d, transp = 35, width = 1.5) => S(pres.shapes.STAR_8_POINT, { x, y, w: d, h: d, fill: { type: 'none' }, line: { color: C.goldL, width, transparency: transp } });
  const navLinks = [];
  const fx = (names, f = 'fade', d0 = 0, gap = 0) => names.map((n, i) => ({ n, fx: f, delay: d0 + i * gap }));
  const shadow = () => ({ type: 'outer', color: '000000', opacity: 0.16, blur: 8, offset: 2, angle: 90 });

  function homeButton(dark) {
    const o = S(pres.shapes.OVAL, { x: 0.45, y: 6.8, w: 0.5, h: 0.5, fill: { color: dark ? C.gold : C.green }, line: { color: 'ffffff', width: 1.5 } });
    const i = I({ data: ICON.home, x: 0.57, y: 6.92, w: 0.26, h: 0.26 });
    cur.m.links[o] = AGENDA; cur.m.links[i] = AGENDA;
  }
  function footer(dark, secNo) {
    const ft = `${LBL} · ${L.foot || L.title}  |  ${BK.short}`;
    T(ft, { x: 8.2, y: 6.88, w: 4.65, h: 0.36, fontSize: ft.length > 56 ? 8.5 : ft.length > 46 ? 9.5 : 11, color: dark ? 'cfe3d8' : C.muted, valign: 'middle' });
    homeButton(dark);
    // نجوم الأقسام: الحالي ممتلئ، والباقي مفرّغ، وكلها روابط
    const d = 0.36, g = 0.14, x0 = W / 2 + (SECTIONS.length * d + (SECTIONS.length - 1) * g) / 2 - d;
    SECTIONS.forEach((sec, i) => {
      const on = i + 1 === secNo;
      const n = T(AR(i + 1), { shape: pres.shapes.STAR_8_POINT, x: x0 - i * (d + g), y: 6.88, w: d, h: d, fill: on ? { color: C.gold } : { color: dark ? C.dark : 'ffffff' }, line: { color: dark ? C.goldL : C.gold, width: 1 }, color: on ? 'ffffff' : (dark ? C.goldL : C.gold), fontSize: 10, bold: true, align: 'center', margin: 0 });
      navLinks.push({ m: cur.m, n, key: sec.key });
    });
  }
  // إطار الشريحة الفاتحة: عنوان + نجمة القسم + شارة القسم
  function frame(kind, title, secNo, secTitle, calc) {
    newSlide(kind, kind === 'map' ? 'map' : 'light');
    T(AR(secNo), { shape: pres.shapes.STAR_8_POINT, x: 12.08, y: 0.32, w: 0.75, h: 0.75, fill: { color: C.gold }, line: { color: 'ffffff', width: 1 }, color: 'ffffff', fontSize: 18, bold: true, align: 'center', margin: 0 });
    const tw = calc ? 7.0 : 8.5, tl = String(title).length, lim = calc ? 26 : 32;
    T(title, { x: 11.9 - tw, y: 0.3, w: tw, h: 0.82, fontFace: HEAD, fontSize: tl > lim ? Math.max(20, Math.floor(lim * 32 / tl)) : 32, color: C.dark, bold: true, fit: 'shrink' });
    if (calc) calcBtn();
    T(secTitle, { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.2, x: 0.5, y: 0.45, w: 2.5, h: 0.48, fill: { color: C.cream }, line: { color: C.goldL, width: 1 }, color: C.dark, fontSize: 14, bold: true, align: 'center' });
    footer(false, secNo);
  }

  // ===== ١) الغلاف =====
  newSlide('cover', 'dark');
  const sp1 = spinStar(8.85, 1.05, 3.9, 30, 2);
  const sp2 = spinStar(-1.6, 4.3, 5.2, 78, 2.5);
  const sp3 = spinStar(11.9, 5.6, 1.6, 60, 1.25);
  const starTxt = L.star || AR(L.no);
  const st = T(starTxt, { shape: pres.shapes.STAR_8_POINT, x: 9.35, y: 1.55, w: 2.9, h: 2.9, fill: { color: C.gold }, line: { color: C.cream, width: 3 }, color: C.dark, fontSize: starTxt.length > 2 ? 44 : 80, bold: true, align: 'center', margin: 0, shadow: shadow() });
  const lb = T(`${L.part} · ${LBL}`, { x: 1.0, y: 1.45, w: 8.0, h: 0.6, fontSize: 22, color: C.goldL, bold: true });
  const tt = T(L.title, { x: 0.8, y: 2.05, w: 8.2, h: 1.7, fontFace: HEAD, fontSize: L.title.length > 34 ? 36 : L.title.length > 22 ? 44 : L.title.length > 12 ? 54 : 64, color: C.cream, bold: true, valign: 'middle' });
  const bk = T(BK.name, { x: 1.0, y: 3.8, w: 8.0, h: 0.6, fontFace: 'Amiri', fontSize: BK.name.length > 60 ? 15 : BK.name.length > 50 ? 17 : BK.name.length > 40 ? 22 : 26, color: 'ffffff' });
  const au = T(BK.author, { x: 1.0, y: 4.35, w: 8.0, h: 0.45, fontSize: 16, color: 'cfe3d8' });
  const te = T('نسأل اللهَ أن يجعله خالصًا لوجهه الكريم', { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.25, x: 3.6, y: 5.55, w: 5.4, h: 0.6, fill: { color: C.dark, transparency: 20 }, line: { color: C.goldL, width: 1.25 }, color: C.cream, fontSize: 16, align: 'center' });
  step([...fx([st], 'zoom'), ...fx([lb, tt], 'up', 300, 250), ...fx([bk, au, te], 'fade', 900, 200), ...fx([sp1, sp2, sp3], 'spin')], { auto: true });

  // ===== ٢) الفهرس =====
  newSlide('agenda', 'dark');
  T(L.comprehensive ? 'عناصر التقويم' : 'عناصر الدرس', { x: 3.0, y: 0.45, w: 7.33, h: 0.95, fontFace: HEAD, fontSize: 44, color: C.cream, bold: true, align: 'center' });
  T('اضغط على أي عنصر للانتقال إليه', { x: 3.0, y: 1.35, w: 7.33, h: 0.45, fontSize: 15, color: 'cfe3d8', align: 'center' });
  const agendaItems = [];
  const cw = 2.3, gap = 0.22, x0 = W - 0.62 - cw;
  SECTIONS.forEach((s, i) => {
    const x = x0 - i * (cw + gap);
    const card = T([
      { text: AR(i + 1), options: { fontSize: 30, bold: true, color: C.gold, breakLine: true } },
      { text: s.title, options: { fontSize: 20, bold: true, color: C.dark } },
    ], { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.18, x, y: 3.35, w: cw, h: 2.3, fill: { color: 'fffdf6' }, line: { color: C.goldL, width: 2 }, align: 'center', valign: 'bottom', margin: [0.1, 0.1, 0.35, 0.1], shadow: shadow() });
    const ring = S(pres.shapes.OVAL, { x: x + cw / 2 - 0.62, y: 2.78, w: 1.24, h: 1.24, fill: { color: C.dark }, line: { color: C.goldL, width: 2 } });
    const ic = I({ data: ICON[s.icon], x: x + cw / 2 - 0.36, y: 3.14, w: 0.72, h: 0.72 });
    agendaItems.push({ card, ic, ring, key: s.key });
  });
  step(agendaItems.flatMap((a, i) => fx([a.ring, a.ic, a.card], 'up', i * 180)), { auto: true });
  homeButton(true);
  // زر حاسبة المواريث (ملف HTML بجانب العرض، برابط نسبي)
  const CLEAR = 'image/png;base64,' + (await sharp({ create: { width: 4, height: 4, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 0 } } }).png().toBuffer()).toString('base64');
  const CALC = BK.calc && { url: encodeURI(BK.calc.file), tooltip: 'افتح ' + BK.calc.file };
  if (CALC) {
    T(BK.calc.label, { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.22, x: 0.55, y: 6.05, w: 3.4, h: 0.55, fill: { color: C.goldL }, line: { color: C.cream, width: 1.25 }, color: C.dark, bold: true, fontSize: 15, align: 'center', margin: [0.02, 0.5, 0.02, 0.1], shadow: shadow() });
    I({ data: ICON.calc, x: 3.45, y: 6.155, w: 0.34, h: 0.34 });
    I({ data: CLEAR, x: 0.55, y: 6.05, w: 3.4, h: 0.55, hyperlink: CALC });
  }
  // زر صغير للحاسبة في رأس كل شريحة فيها حساب
  const calcBtn = () => {
    if (!CALC) return;
    T('الحاسبة', { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.2, x: 3.15, y: 0.45, w: 1.55, h: 0.48, fill: { color: C.dark }, line: { color: C.goldL, width: 1.25 }, color: C.cream, bold: true, fontSize: 14, align: 'center', margin: [0.02, 0.42, 0.02, 0.05] });
    I({ data: ICON.calcW, x: 4.3, y: 0.53, w: 0.32, h: 0.32 });
    I({ data: CLEAR, x: 3.15, y: 0.45, w: 1.55, h: 0.48, hyperlink: CALC });
  };
  const agendaManifest = cur.m;

  function section(key) {
    const i = sn(key) - 1;
    const s = SECTIONS[i];
    newSlide('section', 'dark');
    sectionSlide[s.key] = cur.no;
    const sp = spinStar(4.92, 0.75, 3.5, 30, 2);
    const sp2 = spinStar(i % 2 ? 10.6 : -0.9, i % 2 ? -0.8 : 4.6, 3.4, 80, 2);
    const star = T(AR(i + 1), { shape: pres.shapes.STAR_8_POINT, x: 5.42, y: 1.25, w: 2.5, h: 2.5, fill: { color: C.gold }, line: { color: C.cream, width: 3 }, color: C.dark, fontSize: 64, bold: true, align: 'center', margin: 0 });
    const t = T(s.title, { x: 1.5, y: 4.0, w: 10.33, h: 1.2, fontFace: HEAD, fontSize: 56, color: C.cream, bold: true, align: 'center' });
    const sub = T(`${LBL}: ${L.title}`, { x: 1.5, y: 5.2, w: 10.33, h: 0.55, fontSize: 20, color: C.goldL, align: 'center' });
    step([...fx([star], 'zoom'), ...fx([t, sub], 'up', 350, 250), ...fx([sp, sp2], 'spin')], { auto: true });
    footer(true, i + 1);
  }

  // التشجير/الخريطة: قبل التقويم افتراضيًا؛ وأولًا مدخلًا للباب في الكتب التي فيها mapFirst
  const mapSection = () => {
  // ===== ٥) الخريطة الذهنية =====
  // L.maps (اختياري): عدة تشجيرات متتالية؛ كل عنصر إما {title, map, tree, bigMap} أو عقدة تشجير مباشرة (تأخذ tree وbigMap من الدرس)
  const LL = L;
  const raw = L.maps || (L.comprehensive ? [] : [{ title: BK.sec.map, map: L.map, tree: L.tree }]);
  const MAPS = raw.map((m, mi) => (m.map ? m : { title: raw.length > 1 ? `${BK.sec.map} (${AR(mi + 1)} من ${AR(raw.length)})` : BK.sec.map, map: m, tree: LL.tree }));
  if (MAPS.length) section('map');
  for (const MP of MAPS) {
  const L = { map: MP.map, tree: MP.tree, bigMap: MP.bigMap ?? LL.bigMap }, M = MP.map;
  frame('map', MP.title, sn('map'), BK.sec.map);
  if (L.tree) {
    // تشجير من أعلى إلى أسفل: الجذر، ثم الفروع صفًّا (الأول يمينًا)، ثم الأوراق تحت كل فرع
    const br = M.c, n = br.length, g = 0.22, bw = (12.3 - g * (n - 1)) / n;
    const line = (x, y, w, h, color, wd) => S(pres.shapes.LINE, { x, y, w: Math.max(0.001, w), h: Math.max(0.001, h), line: { color, width: wd } });
    const rW = Math.max(2.6, Math.min(6, 0.36 * M.t.length + 0.9)), root = T(M.t, { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.2, x: W / 2 - rW / 2, y: 1.3, w: rW, h: 0.78, fill: { color: C.dark }, line: { color: C.goldL, width: 3 }, fontFace: HEAD, fontSize: 30, bold: true, color: C.cream, align: 'center', margin: 0, shadow: shadow() });
    const xs = br.map((b, i) => 12.82 - (i + 1) * bw - i * g);
    const busY = 2.38;
    const bus = [line(W / 2, 2.08, 0, busY - 2.08, C.gold, 2.5), line(xs[n - 1] + bw / 2, busY, xs[0] - xs[n - 1], 0, C.gold, 2.5)];
    step([...fx([root], 'zoom'), ...fx(bus, 'wipe', 250)]);
    const maxL = Math.max(...br.map((b) => (b.c || []).length));
    const ly0 = 3.42, lh = Math.min(L.bigMap ? 1.55 : 0.82, (6.62 - ly0 - 0.12 * (maxL - 1)) / maxL);
    // خط الأوراق يكبر مع ارتفاعها (bigMap: تشجير موسّع)
    const lfT = L.bigMap ? (lh >= 1.4 ? 22 : lh >= 1.1 ? 19 : lh >= 0.9 ? 17 : 15) : 15, lfD = L.bigMap ? (lh >= 1.4 ? 17 : lh >= 1.1 ? 15 : lh >= 0.9 ? 13.5 : 12) : 12;
    // في التشجير الموسّع: عنوان الورقة في سطر واحد، والشرح في ما بقي من ارتفاعها
    const bare = (t) => t.replace(/[\u064B-\u0652]/g, '');
    const fitLf = (lf) => { if (!L.bigMap) return [lfT, lfD]; const wIn = bw - 0.5; const t = Math.max(11, Math.min(lfT, Math.floor(wIn / (bare(lf.t).length * 0.0078)))); let d = lfD; if (lf.d) { const room = lh * 72 - t * 1.25 - 4; while (d > 10 && Math.ceil(bare(lf.d).length * d * 0.0078 / wIn) * d * 1.2 > room) d -= 0.5; } return [t, d]; };
    br.forEach((b, i) => {
      const col = BRANCH[i % BRANCH.length], x = xs[i];
      const names = [line(x + bw / 2, busY, 0, 2.62 - busY, col, 2.5)];
      names.push(T(b.t, { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.18, x, y: 2.62, w: bw, h: 0.6, fill: { color: col }, line: { color: 'ffffff', width: 1.5 }, fontSize: 18, bold: true, color: 'ffffff', align: 'center', margin: 0.03, shadow: shadow() }));
      const leaves = b.c || [], spine = x + bw - 0.16, leafNames = [];
      if (leaves.length) names.push(line(spine, 3.22, 0, ly0 + (leaves.length - 1) * (lh + 0.12) + lh / 2 - 3.22, col, 1.75));
      leaves.forEach((lf, k) => {
        const y = ly0 + k * (lh + 0.12);
        leafNames.push(line(x + bw - 0.34, y + lh / 2, 0.18, 0, col, 1.75));
        const [fT, fD] = fitLf(lf);
        leafNames.push(T([
          { text: lf.t, options: { fontSize: fT, bold: true, color: col, breakLine: !!lf.d } },
          ...(lf.d ? [{ text: lf.d, options: { fontSize: fD, color: C.ink } }] : []),
        ], { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x, y, w: bw - 0.34, h: lh, fill: { color: 'ffffff' }, line: { color: col, width: 1.25 }, align: 'center', margin: 0.03, lineSpacingMultiple: 0.95 }));
      });
      step([...fx(names, 'fade'), ...fx(leafNames, 'up', 200, 70)]);
    });
  } else {
    const tree = M;
    const br = tree.c;
    // توزيع الفروع على الجانبين بحيث يتقارب عدد الأوراق (الأول يمينًا)
    const sides = [[], []], load = [0, 0];
    br.forEach((b) => { const k = load[0] <= load[1] ? 0 : 1; sides[k].push(b); load[k] += Math.max(1, (b.c || []).length) + 0.4; });
    const top = 1.3, bottom = 6.72;
    const cx = W / 2, cy = (top + bottom) / 2;
    const cW = 2.1, cH = 1.0;
    const center = T(tree.t, { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.2, x: cx - cW / 2, y: cy - cH / 2, w: cW, h: cH, fill: { color: C.dark }, line: { color: C.goldL, width: 3 }, fontFace: HEAD, fontSize: 30, bold: true, color: C.cream, align: 'center', margin: 0, shadow: shadow() });
    step(fx([center], 'zoom'));
    const line = (x1, y1, x2, y2, color, w) => S(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.max(0.001, Math.abs(x2 - x1)), h: Math.max(0.001, Math.abs(y2 - y1)), flipV: (x2 > x1) !== (y2 > y1), line: { color, width: w } });
    let bi = 0;
    sides.forEach((list, side) => {
      const right = side === 0;
      const rows = list.reduce((s, b) => s + Math.max(1, (b.c || []).length), 0);
      const gapB = 0.22;
      const rowH = Math.min(0.78, (bottom - top - gapB * (list.length - 1)) / rows);
      const used = rows * rowH + gapB * (list.length - 1);
      let y = top + (bottom - top - used) / 2;
      const bW = 1.85, lW = 3.0;
      const bx = right ? cx + 1.4 : cx - 1.4 - bW;
      const lx = right ? W - 0.35 - lW : 0.35;
      list.forEach((b) => {
        const col = BRANCH[bi++ % BRANCH.length];
        const leaves = b.c || [];
        const blockH = Math.max(1, leaves.length) * rowH;
        const by = y + blockH / 2;
        const names = [];
        names.push(line(right ? cx + cW / 2 : cx - cW / 2, cy, right ? bx : bx + bW, by, col, 2.5));
        names.push(T(b.t, { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.18, x: bx, y: by - 0.3, w: bW, h: 0.6, fill: { color: col }, line: { color: 'ffffff', width: 1.5 }, fontSize: 17, bold: true, color: 'ffffff', align: 'center', margin: 0.03, shadow: shadow() }));
        const leafNames = [];
        leaves.forEach((lf, k) => {
          const ly = y + k * rowH + 0.04, lh = rowH - 0.08;
          names.push(line(right ? bx + bW : bx, by, right ? lx : lx + lW, ly + lh / 2, col, 1.5));
          const ps = lf.d && lf.d.length > 30 ? 11 : lh < 0.62 ? 12 : 13;
          leafNames.push(T([
            { text: lf.t, options: { fontSize: ps + 2.5, bold: true, color: col, breakLine: !!lf.d } },
            ...(lf.d ? [{ text: lf.d, options: { fontSize: ps, color: C.ink } }] : []),
          ], { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: lx, y: ly, w: lW, h: lh, fill: { color: 'ffffff' }, line: { color: col, width: 1.25 }, align: 'center', margin: 0.03, lineSpacingMultiple: 0.95 }));
        });
        step([...fx(names, 'fade'), ...fx(leafNames, 'zoom', 200, 90)]);
        y += blockH + gapB;
      });
    });
  }
  }

  };
  if (BK.mapFirst) mapSection();

  // ===== ٣) نص المتن =====
  if (!L.comprehensive) {
  section('matn');
  if (L.ayat) {
    // كتب التفسير: الآيات بالرسم العثماني من quran-json، كل آية صورة بخط مصحف المدينة مع رقمها، مجمّعة في شرائح
    const ims = [];
    for (const sp of L.ayat) {
      const a = ayah(sp.ref, sp.words);
      const img = await assets.text(`${a.text} ﴿${AR(a.no)}﴾`, { size: 40, color: '#053524', maxW: 11.4, lh: 2.05 });
      ims.push({ img, a });
    }
    const room = 5.05, groups = [];
    let g = [], used = 0;
    for (const it of ims) { const h = it.img.h; if (g.length && used + h > room) { groups.push(g); g = []; used = 0; } g.push(it); used += h + 0.08; }
    if (g.length) groups.push(g);
    const sura = ims[0].a.sura;
    groups.forEach((g, gi) => {
      frame('matn', `سورة ${sura}${groups.length > 1 ? ` (${AR(gi + 1)} من ${AR(groups.length)})` : ''}`, sn('matn'), BK.sec.matn);
      S(pres.shapes.ROUNDED_RECTANGLE, { x: 0.52, y: 1.32, w: 12.3, h: 5.4, rectRadius: 0.15, fill: { color: 'fffaf0' }, line: { color: C.goldL, width: 1.5 }, shadow: shadow() });
      const tot = g.reduce((s, it) => s + it.img.h + 0.08, 0), sc = Math.min(1, 5.1 / tot);
      let y = 1.32 + (5.4 - tot * sc) / 2;
      g.forEach(({ img, a }) => {
        const w = img.w * sc, h = img.h * sc;
        step(fx([I({ path: img.path, x: (W - w) / 2, y, w, h, altText: a.text })], 'wipe'));
        y += h + 0.08 * sc;
      });
    });
  } else if (L.nazm) {
    // المنظومة: كل بيت صف، الصدر يمينًا والعجز يسارًا، والرقم في دائرة
    const per = L.nazm.length <= 7 ? L.nazm.length : Math.ceil(L.nazm.length / Math.ceil(L.nazm.length / 7));
    const groups = [];
    for (let k = 0; k < L.nazm.length; k += per) groups.push(L.nazm.slice(k, k + per));
    let no = L.nazmFrom || 1;
    groups.forEach((g, gi) => {
      frame('matn', groups.length > 1 ? `${BK.sec.matn} (${AR(gi + 1)} من ${AR(groups.length)})` : BK.sec.matn, sn('matn'), BK.sec.matn);
      S(pres.shapes.ROUNDED_RECTANGLE, { x: 0.52, y: 1.32, w: 12.3, h: 5.4, rectRadius: 0.15, fill: { color: 'fffaf0' }, line: { color: C.goldL, width: 1.5 }, shadow: shadow() });
      // حواشي فروق النسخ للأبيات التي في هذه الشريحة (L.nazmNotes: [{b, t}])
      const g0 = no, gN = no + g.length - 1;
      const gn = (L.nazmNotes || []).filter((x) => x.b >= g0 && x.b <= gN);
      const room = gn.length ? 5.1 - 0.2 - 0.27 * gn.length : 5.1;
      const rh = Math.min(0.74, room / g.length);
      // حجم خط واحد لكل أبيات الدرس: يصغر إن طال أطول شطر حتى لا ينكسر على سطرين (نحو ٢٥ حرفًا تسع ٢٤ نقطة)
      const bareN = (t) => t.replace(/[\u064B-\u065F\u0670\u0640]/g, '').length;
      const longest = Math.max(...L.nazm.flat().map(bareN));
      const pt = Math.max(18, Math.min(24, Math.floor((24 * 24.5) / longest)));
      if (gn.length) {
        S(pres.shapes.LINE, { x: 9.8, y: 1.47 + g.length * rh + 0.08, w: 2.6, h: 0, line: { color: C.goldL, width: 1 } });
        T(gn.map((x) => ({ text: `(${AR(x.b)}) ${x.t}`, options: { breakLine: true } })), { x: 0.75, y: 1.47 + g.length * rh + 0.12, w: 11.6, h: 0.27 * gn.length + 0.1, fontSize: 12, color: '6b5b3e', valign: 'top', margin: 0, lineSpacingMultiple: 1.0 });
      }
      g.forEach(([a, b], k) => {
        const y = 1.47 + k * rh;
        const num = T(AR(no++), { shape: pres.shapes.OVAL, x: 12.12, y: y + rh / 2 - 0.25, w: 0.5, h: 0.5, fill: { color: C.cream }, line: { color: C.goldL, width: 1 }, color: C.gold, fontSize: no > 100 ? 11 : 14, bold: true, align: 'center', margin: 0, wrap: false });
        const sadr = T(a, { x: 6.75, y, w: 5.25, h: rh, fontFace: 'Amiri', fontSize: pt, bold: true, color: C.dark, align: 'center', margin: 0 });
        const ajz = T(b, { x: 0.75, y, w: 5.25, h: rh, fontFace: 'Amiri', fontSize: pt, bold: true, color: C.dark, align: 'center', margin: 0 });
        const orn = T('۞', { x: 6.08, y, w: 0.6, h: rh, fontSize: 14, color: C.goldL, align: 'center', margin: 0 });
        if (k < g.length - 1) S(pres.shapes.LINE, { x: 1.2, y: y + rh, w: 10.6, h: 0, line: { color: 'eadfbe', width: 0.75, dashType: 'dash' } });
        step([...fx([num], 'zoom'), ...fx([sadr], 'wipe', 100), ...fx([orn], 'fade', 250), ...fx([ajz], 'wipe', 350)]);
      });
    });
  } else {
    // نص المتن: إن طال حتى صغر خطه عن ٢٢ نقسمه على شريحتين
    const boxW = 12.3, x = 0.52;
    // الحركات لا تأخذ عرضًا، فلا تُحسب في تقدير الطول
    const bare = (s) => s.replace(/\*\*/g, '').replace(/[\u064B-\u065F\u0670]/g, '');
    // هوامش فروق النسخ (L.hawamish) تُكتب صغيرة أسفل آخر شريحة من المتن، ويُحجز لها مكانها
    // كل هامش يظهر في الشريحة التي فيها علامته «(n)»، ويُحجز له مكانه عند تقدير حجم الخط
    const HW = L.hawamish || [];
    const boldMk = L.matn.some((p) => /\*\*\([٠-٩0-9]+\)\*\*/.test(p)); // علامات الحواشي بالأسود لا تختلط بأرقام الآيات
    const hwOf = (paras) => HW.filter((t) => { const m = t.match(/^\(([٠-٩0-9]+)\)/); return m && paras.some((p) => p.includes(boldMk ? `**(${m[1]})**` : `(${m[1]})`)); });
    const hwHOf = (paras) => { const h = hwOf(paras); return h.length ? h.reduce((a, t) => a + textH(t, boxW - 0.6, 12, 1.25), 0) + 0.25 : 0; };
    const needH = (paras, p) => paras.reduce((h, s) => h + textH(bare(s), boxW - 0.6, p, 1.6) + 0.12, 0);
    const fit = (paras) => { const av = 5.2 - hwHOf(paras); const f = [26, 24, 22, 20, 19, 18].find((p) => needH(paras, p) <= av); return f || (17 - Math.max(0, needH(paras, 17) - av)); }; // ما لا يتسع يُعاقَب بقدر فيضه
    // نقسم المتن على أقل عدد من الشرائح يبقى معه الخط مقروءًا (٢٢ لشريحة واحدة، و٢٠ فأكثر لما زاد)
    const M = L.matn, n = M.length;
    const part = (k) => { // أفضل تقسيم متصل إلى k مجموعات يعظّم أصغر خط
      const F = (i, j) => fit(M.slice(i, j));
      // L.qa: المتن أزواج (سؤال ثم جواب) فلا يُقطع بين السؤال وجوابه
      // وعند تساوي الخط نختار الأكثر توازنًا (أصغر أكبرِ مجموعة)
      const ok = (i) => !L.qa || i % 2 === 0;
      let best = Array.from({ length: n + 1 }, (_, i) => (i && ok(i) ? [F(0, i), [0], i] : null));
      for (let g = 2; g <= k; g++) {
        const nb = Array(n + 1).fill(null);
        for (let i = g; i <= n; i++) for (let j = g - 1; j < i; j++) {
          if (!best[j] || !ok(i)) continue;
          const p = Math.min(best[j][0], F(j, i)), mx = Math.max(best[j][2], i - j);
          if (!nb[i] || p > nb[i][0] || (p === nb[i][0] && mx < nb[i][2])) nb[i] = [p, [...best[j][1], j], mx];
        }
        best = nb;
      }
      const r = best[n]; if (!r) return null;
      const cuts = [...r[1], n];
      return [r[0], cuts.slice(0, -1).map((c, i) => M.slice(c, cuts[i + 1]))];
    };
    let groups = [M];
    if (fit(M) < 22 && n > 1) {
      let pick = null;
      for (let k = 2; k <= Math.min(n, 14); k++) { const r = part(k); if (r && (!pick || r[0] > pick[0])) pick = r; if (r && r[0] >= 20) { pick = r; break; } }
      if (pick) groups = pick[1];
    }
    groups.forEach((paras, gi) => {
      frame('matn', groups.length > 1 ? `${BK.sec.matn} (${AR(gi + 1)} من ${AR(groups.length)})` : BK.sec.matn, sn('matn'), BK.sec.matn);
      const pt = Math.max(15, Math.floor(fit(paras))), gHW = hwOf(paras), hwH = hwHOf(paras);
      S(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.32, w: boxW, h: 5.4, rectRadius: 0.15, fill: { color: 'fffaf0' }, line: { color: C.goldL, width: 1.5 }, shadow: shadow() });
      let y = 1.5;
      const ns = paras.map((p) => {
        const h = textH(bare(p), boxW - 0.6, pt, 1.6);
        const n = T(runs(p, { fontFace: 'Amiri', fontSize: pt, color: C.ink }, C.green), { x: x + 0.3, y, w: boxW - 0.6, h, lineSpacingMultiple: 1.25, valign: 'top' });
        y += h + 0.12;
        return n;
      });
      ns.forEach((n) => step(fx([n], 'wipe')));
      if (gHW.length) {
        S(pres.shapes.LINE, { x: x + 8.5, y: 6.62 - hwH + 0.05, w: 3.5, h: 0, line: { color: C.goldL, width: 1 } });
        const hn = T(gHW.join('\n'), { x: x + 0.3, y: 6.62 - hwH + 0.1, w: boxW - 0.6, h: hwH - 0.1, fontFace: BODY, fontSize: 12, color: C.muted, valign: 'top', lineSpacingMultiple: 1.1 });
        step(fx([hn], 'fade'));
      }
    });
  }

  }

  // ===== ٤) الملخص والشواهد =====
  if (!L.comprehensive) {
  section('sum');
  const renderSum = (sm) => {
    frame('content', sm.title, sn('sum'), sm.madhab ? 'أقوال المذاهب' : BK.chip.sum, sm.calc);
    let y = 1.32;
    if (sm.lead) {
      const h = Math.max(0.75, textH(sm.lead.replace(/\*\*/g, ''), 12.0, 20) + 0.1);
      const n = T(runs(sm.lead, { fontSize: 20, color: C.dark }, C.green), { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.12, x: 0.52, y, w: 12.3, h, fill: { color: 'e9f4ee' }, line: { color: 'b9dcc8', width: 1 }, margin: [0.1, 0.25, 0.1, 0.25] });
      step(fx([n], 'fade'));
      y += h + 0.25;
    }
    const avail = 6.62 - y - (sm.note ? 0.95 : 0);
    if (sm.cards) {
      const n = sm.cards.length;
      const cols = sm.cols || Math.min(n, n === 4 ? 4 : 3);
      const rows = Math.ceil(n / cols);
      const g = 0.25, cw = (12.3 - g * (cols - 1)) / cols, ch = (avail - g * (rows - 1)) / rows;
      const pt = Math.min(22, ...sm.cards.map((c) => { for (let p = 22; p >= 14; p--) if (textH(c.p.replace(/\*\*/g, ''), cw - 0.45, p, 1.4) + 0.9 + (c.h.length * (p + 5) * 0.5 / 72 > cw - 0.4 ? (p + 5) * 1.2 / 72 : 0) <= ch) return p; console.warn('⚠ فيض محتمل في: ' + sm.title + ' — ' + c.h); return 14; }));
      sm.cards.forEach((c, i) => {
        const r = Math.floor(i / cols), k = i % cols;
        const x = 12.82 - (k + 1) * cw - k * g, yy = y + r * (ch + g);
        const col = c.color || BRANCH[((sm.colorBase || 0) + (sm.oneColor ? 0 : i)) % BRANCH.length];
        const card = T([
          { text: c.h, options: { fontSize: Math.min(26, pt + 5), bold: true, color: col, breakLine: true } },
          ...runs(c.p, { fontSize: pt, color: C.ink }, col),
        ], { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.12, x, y: yy, w: cw, h: ch, fill: { color: 'ffffff' }, line: { color: col, width: 1.5 }, valign: 'top', margin: [0.3, 0.2, 0.12, 0.2], paraSpaceBefore: 4, lineSpacingMultiple: 1.15, shadow: shadow() });
        const badge = T(c.badge || AR(i + 1), { shape: pres.shapes.OVAL, x: x - 0.16, y: yy - 0.2, w: 0.46, h: 0.46, fill: { color: col }, line: { color: 'ffffff', width: 1 }, color: 'ffffff', fontSize: c.badge ? 12 : 16, bold: true, align: 'center', margin: 0 });
        step([...fx([card], 'up'), ...fx([badge], 'zoom', 250)]);
      });
      y += avail + 0.2;
    }
    if (sm.rows) {
      const n = sm.rows.length, g = 0.14;
      // ارتفاع كل صف بحسب طول نصه، وأكبر خط يتسع له المجموع
      const txt = sm.rows.map((r) => r.h + ': ' + r.p.replace(/\*\*/g, ''));
      const room = avail - g * (n - 1);
      let pt = 14, hs = null;
      for (let p = 22; p >= 14; p--) {
        const need = txt.map((t) => Math.max(0.62, textH(t, 10.9, p, 1.35, 0.6)));
        if (need.reduce((x, y) => x + y, 0) <= room) { pt = p; hs = need; break; }
      }
      if (!hs) { hs = txt.map((t) => Math.max(0.62, textH(t, 10.9, 14, 1.35, 0.6))); console.warn('⚠ فيض محتمل في: ' + sm.title); }
      const extra = Math.max(0, Math.min(1.25 * n, room) - hs.reduce((x, y) => x + y, 0)) / n;
      hs = hs.map((h) => Math.min(h + extra, Math.max(h, 1.25)));
      const ys = hs.map((_, i) => y + hs.slice(0, i).reduce((x, z) => x + z + g, 0));
      sm.rows.forEach((r, i) => {
        const yy = ys[i], rh = hs[i];
        const col = (sm.madhab && MADHAB[r.h]) || BRANCH[((sm.colorBase || 0) + (sm.oneColor ? 0 : i)) % BRANCH.length];
        const num = T(sm.madhab ? '◆' : AR(i + 1), { shape: pres.shapes.OVAL, x: 12.2, y: yy + rh / 2 - 0.3, w: 0.6, h: 0.6, fill: { color: col }, line: { color: 'ffffff', width: 1 }, color: 'ffffff', fontSize: 18, bold: true, align: 'center', margin: 0 });
        const box = T([
          { text: r.h + ':  ', options: { fontSize: pt + 1, bold: true, color: col } },
          ...runs(r.p, { fontSize: pt, color: C.ink }, col),
        ], { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: 0.52, y: yy, w: 11.55, h: rh, fill: { color: 'ffffff' }, line: { color: 'dfe7e2', width: 1 }, margin: [0.06, 0.2, 0.06, 0.2], shadow: shadow() });
        step([...fx([num], 'zoom'), ...fx([box], 'wipe', 150)]);
      });
      y += avail + 0.2;
    }
    if (sm.def) {
      const dRoom = Math.max(2.6, (sm.note ? 5.75 : 6.6) - (y + 0.3)), dTxt = sm.def.replace(/\*\*/g, '');
      const dNeed = (p) => textH(dTxt, 10.3, p, 1.25) + 0.62;
      let dPt = 22; while (dPt > 16 && dNeed(dPt) > dRoom) dPt--;
      if (dNeed(dPt) > dRoom) console.warn('⚠ فيض محتمل في: ' + sm.title + ' (المعنى الإجمالي طويل)');
      const n = T(runs(sm.def, { fontSize: dPt, color: C.ink }, C.green), { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.12, x: 1.2, y: y + 0.3, w: 10.9, h: Math.min(dRoom, Math.max(Math.min(avail - 0.4, 2.6), dNeed(dPt))), fill: { color: 'ffffff' }, line: { color: C.green, width: 2 }, align: 'center', margin: 0.3, lineSpacingMultiple: 1.25, shadow: shadow() });
      step(fx([n], 'zoom'));
    }
    if (sm.note) {
      const nt = T([{ text: (sm.noteTitle || 'تنبيه') + ':  ', options: { bold: true, color: 'a8741a', fontSize: 16 } }, ...runs(sm.note, { fontSize: 15, color: C.ink }, 'a8741a')],
        { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: 0.52, y: 6.62 - 0.82, w: 12.3, h: 0.82, fill: { color: 'fff7e0' }, line: { color: C.goldL, width: 1 }, margin: [0.05, 0.2, 0.05, 0.2] });
      step(fx([nt], 'up'));
    }
  };
  for (const sm of L.summary) renderSum(sm);

  // الشواهد المعربة
  for (const ex of L.examples) {
    const kind = ex.quran ? 'quran' : ex.hadith ? 'hadith' : 'poem';
    const kindLabel = BK.ex[kind];
    let img, ref;
    if (kind === 'quran') {
      const a = ayah(ex.quran, ex.words);
      img = await assets.text(`﴿${a.text}﴾`, { size: 40, color: '#053524', maxW: 11.0 });
      ref = a.label;
    } else if (kind === 'hadith') {
      img = await assets.text(`«${ex.hadith}»`, { font: 'Amiri', size: 36, color: '#053524', maxW: 11.0, lh: 1.7 });
      ref = ex.src;
    } else {
      img = await assets.text(`${ex.poem[0]}          ${ex.poem[1]}`, { font: 'Amiri', size: 34, color: '#053524', maxW: 11.6, lh: 1.7 });
      ref = ex.poet;
    }
    const scale = Math.min(1.35, 1.45 / img.h, 10.9 / img.w); // لا يتجاوز العرض موضع الأيقونة
    const iw = img.w * scale, ih = img.h * scale;
    const rfTxt = `${ref}${ex.tag ? '  —  ' + ex.tag : ex.shahid ? '  —  الشاهد: ' + ex.shahid : ''}`;
    const head = (cont) => {
      frame('example', kindLabel + (cont ? ' (تابع)' : ''), sn('sum'), BK.chip.ex);
      S(pres.shapes.ROUNDED_RECTANGLE, { x: 0.52, y: 1.28, w: 12.3, h: ih + 0.62, rectRadius: 0.14, fill: { color: 'fffaf0' }, line: { color: C.goldL, width: 1.5 } });
      const pic = I({ path: img.path, x: (W - iw) / 2, y: 1.33, w: iw, h: ih, altText: ex.quran ? ayah(ex.quran, ex.words).text : (ex.hadith || ex.poem.join(' ')) });
      I({ data: ICON[kind], x: 12.25, y: 1.36, w: 0.4, h: 0.4 });
      const rf = T(rfTxt, { x: 0.7, y: 1.33 + ih + 0.02, w: 11.95, h: 0.5, fontSize: rfTxt.length > 135 ? 11 : rfTxt.length > 110 ? 12.5 : 14, fit: 'shrink', color: C.gold, bold: true, align: 'center' });
      step([...fx([pic], 'fade'), ...fx([rf], 'fade', 300)], { auto: true });
    };
    const below = BK.noteBelow && ex.note && ex.rows && ex.rows.length;
    const noteTxt = ex.note ? ex.note.replace(/\*\*/g, '') : '';
    const noteH = below ? Math.min(2.4, textH(noteTxt, 11.4, 19, 1.3, 0.58) + 0.12) : 0;
    if (below && textH(noteTxt, 11.4, 19, 1.3, 0.58) + 0.12 > 2.4) console.warn('⚠ فيض محتمل في «المعنى»: ' + (ex.quran || ex.src || ''));
    const noteBox = (y, h) => T([{ text: (BK.noteLbl || 'وجه الدلالة') + ':  ', options: { bold: true, color: C.gold, fontSize: 20 } }, ...runs(ex.note, { fontSize: 19, color: C.ink }, C.green)],
      { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.12, x: 0.52, y, w: 12.3, h, fill: { color: 'fff7e0' }, line: { color: C.goldL, width: 1.5 }, margin: [0.06, 0.25, 0.06, 0.25], lineSpacingMultiple: 1.05 });
    if (!(ex.rows && ex.rows.length)) {
      head(false);
      if (ex.note) {
        const y = 1.28 + ih + 0.62 + 0.35;
        const nb = T([{ text: (BK.noteLbl || 'وجه الدلالة') + ':  ', options: { bold: true, color: C.gold, fontSize: 24 } }, ...runs(ex.note, { fontSize: 24, color: C.ink }, C.green)],
          { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.14, x: 1.0, y, w: 11.33, h: Math.min(2.4, 6.6 - y), fill: { color: 'ffffff' }, line: { color: C.green, width: 2 }, align: 'center', margin: 0.3, lineSpacingMultiple: 1.2, shadow: shadow() });
        step(fx([nb], 'zoom'));
      }
      continue;
    }
    const colW = [2.0, 2.35, 7.75], xs = [12.82 - 2.0, 12.82 - 2.0 - 0.05 - 2.35, 0.52];
    const hdr = BK.rowsHdr || ['الكلمة', 'نوعها ودليله', 'إعرابها'];
    const hh = 0.42, y0 = 1.28 + ih + 0.62 + 0.22 + hh + 0.05;
    const rowH = (r, p) => Math.max(p * 2.1 / 72, textH(r[2], colW[2] - 0.3, p, 1.3), textH(r[1], colW[1] - 0.15, p - 1, 1.3), textH(r[0].replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, ''), colW[0] - 0.1, p + 3, 1.25));
    const need = (rs, p) => rs.reduce((s, r) => s + rowH(r, p) + 0.05, 0);
    const MINP = 15;
    const fitPt = (rs, withNote) => { const av = 6.68 - y0 - (withNote ? noteH + 0.12 : 0); for (let p = 24; p >= MINP; p--) if (need(rs, p) <= av) return p; return 0; };
    // التقسيم: الصفوف على شرائح متتابعة (تتكرر الآية)، و«المعنى» في آخرها
    const pages = [];
    let rest = ex.rows.slice();
    while (rest.length) {
      if (fitPt(rest, below)) { pages.push({ rows: rest, note: below }); rest = []; break; }
      let k = rest.length - 1;
      while (k > 1 && !fitPt(rest.slice(0, k), false)) k--;
      if (k === rest.length - 1 && fitPt(rest, false) && below) { pages.push({ rows: rest, note: false }); rest = []; break; }
      if (!fitPt(rest.slice(0, k), false)) { console.warn('⚠ فيض محتمل في جدول: ' + (ex.quran || ex.src || '')); k = Math.max(1, k); }
      pages.push({ rows: rest.slice(0, k), note: false }); rest = rest.slice(k);
    }
    if (below && !pages[pages.length - 1].note) pages.push({ rows: [], note: true });
    pages.forEach((pg, pi) => {
      head(pi > 0);
      if (!pg.rows.length) { // «المعنى» وحده تحت الآية
        const y = 1.28 + ih + 0.62 + 0.35;
        const nb = T([{ text: (BK.noteLbl || 'وجه الدلالة') + ':  ', options: { bold: true, color: C.gold, fontSize: 24 } }, ...runs(ex.note, { fontSize: 23, color: C.ink }, C.green)],
          { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.14, x: 0.8, y, w: 11.73, h: 6.5 - y, fill: { color: 'ffffff' }, line: { color: C.green, width: 2 }, align: 'center', valign: 'middle', margin: 0.3, lineSpacingMultiple: 1.2, shadow: shadow() });
        step(fx([nb], 'zoom'));
        return;
      }
      let y = 1.28 + ih + 0.62 + 0.22;
      hdr.forEach((t, k) => T(t, { shape: pres.shapes.RECTANGLE, x: xs[k], y, w: colW[k], h: hh, fill: { color: C.dark }, color: C.cream, fontSize: 15, bold: true, align: 'center', margin: 0 }));
      y += hh + 0.05;
      const pt = fitPt(pg.rows, pg.note) || MINP;
      pg.rows.forEach((r, i) => {
        const rh = rowH(r, pt);
        const fill = i % 2 ? 'f4f8f5' : 'ffffff';
        const a = T(r[0], { shape: pres.shapes.RECTANGLE, x: xs[0], y, w: colW[0], h: rh, fill: { color: 'e9f4ee' }, line: { color: 'cfe0d6', width: 0.75 }, fontFace: 'Amiri', fontSize: pt + 3, bold: true, color: C.dark, align: 'center', margin: 0.04 });
        const b = T(r[1], { shape: pres.shapes.RECTANGLE, x: xs[1], y, w: colW[1], h: rh, fill: { color: fill }, line: { color: 'cfe0d6', width: 0.75 }, fontSize: pt - 1, color: C.gold, bold: true, align: 'center', margin: 0.04 });
        const c = T(runs(r[2], { fontSize: pt, color: C.ink }, C.green), { shape: pres.shapes.RECTANGLE, x: xs[2], y, w: colW[2], h: rh, fill: { color: fill }, line: { color: 'cfe0d6', width: 0.75 }, margin: [0.03, 0.12, 0.03, 0.12] });
        step(fx([a, b, c], 'wipe', 0, 120));
        y += rh + 0.05;
      });
      if (pg.note) step(fx([noteBox(6.68 - noteH, noteH)], 'up'));
      else if (ex.note && !below && pi === pages.length - 1) {
        const ny = y + 0.15;
        step(fx([noteBox(ny, Math.max(0.6, 6.68 - ny))], 'up'));
      }
    });
  }

  // كتب التفسير: فوائد الآيات وبلاغتها بعد تفسيرها
  for (const sm of (L.sumAfter || [])) renderSum(sm);
  }

  if (!BK.mapFirst) mapSection();

  // ===== ٦) التقويم =====
  section('quiz');
  // شريحة الحاسبة في أول قسم المسائل (من الدرس calc.from فما بعد)
  if (CALC && !L.comprehensive && (L.no >= (BK.calc.from || 1) || (L.masail || []).some((m) => m.cols))) {
    frame('example', 'حاسبة المواريث', sn('quiz'), 'أداة المعلم');
    const btn = T(BK.calc.label, { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.35, x: 2.4, y: 2.35, w: 8.53, h: 1.6, fill: { color: C.dark }, line: { color: C.goldL, width: 3 }, fontFace: HEAD, fontSize: 44, bold: true, color: C.cream, align: 'center', margin: [0.1, 1.3, 0.1, 0.3], shadow: shadow() });
    const ic = I({ data: ICON.calcW, x: 9.85, y: 2.75, w: 0.8, h: 0.8 });
    const hit = I({ data: CLEAR, x: 2.4, y: 2.35, w: 8.53, h: 1.6, hyperlink: CALC });
    const sub = T(BK.calc.sub, { x: 1.5, y: 4.2, w: 10.33, h: 0.6, fontSize: 22, color: C.green, bold: true, align: 'center' });
    const nt = T(BK.calc.note, { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: 2.4, y: 5.35, w: 8.53, h: 0.75, fill: { color: 'fff7e0' }, line: { color: C.goldL, width: 1 }, fontSize: 14, color: C.muted, align: 'center', margin: 0.06 });
    step([...fx([btn, ic, hit], 'zoom'), ...fx([sub, nt], 'up', 300, 200)], { auto: true });
  }
  const answers = [];
  const qHead = (i, q) => `السؤال ${AR(i + 1)} · ${q.label}`;
  async function ayahImg(spec, size = 34, maxW = 11.4) {
    const a = ayah(spec.ref, spec.words);
    const img = await assets.text(`﴿${a.text}﴾`, { size, color: '#053524', maxW });
    return { img, a };
  }
  function qText(q, y) {
    const h = Math.max(0.7, textH(q.q.replace(/\*\*/g, ''), 12.1, 22));
    T(runs(q.q, { fontSize: 22, bold: true, color: C.dark }, C.green), { x: 0.6, y, w: 12.2, h, valign: 'top' });
    return y + h + 0.08;
  }
  async function putAyah(spec, y, maxH = 0.9) {
    const { img, a } = await ayahImg(spec);
    const s = Math.min(1, maxH / img.h, 11.6 / img.w);
    I({ path: img.path, x: (W - img.w * s) / 2, y, w: img.w * s, h: img.h * s, altText: a.text });
    T(`[${a.label}]`, { x: 3.5, y: y + img.h * s - 0.02, w: 6.33, h: 0.34, fontSize: 13, color: C.gold, bold: true, align: 'center' });
    return y + img.h * s + 0.38;
  }
  const badge = (x, y, ok) => T(ok ? '✓' : '✗', { shape: pres.shapes.OVAL, x, y, w: 0.6, h: 0.6, fill: { color: ok ? C.ok : C.bad }, line: { color: 'ffffff', width: 2 }, color: 'ffffff', fontFace: 'Arial', fontSize: 22, bold: true, align: 'center', margin: 0, shadow: shadow() });
  const hint = () => { I({ data: ICON.click, x: 1.15, y: 6.86, w: 0.34, h: 0.34 }); T('اضغط لكشف الإجابة', { x: 1.55, y: 6.86, w: 2.3, h: 0.36, fontSize: 12, color: C.gold, bold: true, align: 'left' }); };

  // أمثلة محلولة: المسألة، ثم الورثة صفًّا صفًّا (أو أقوال المذاهب) بالنقر
  for (const [mi, ms] of (L.masail || []).entries()) {
    frame('example', ms.title || `${BK.masalaLbl || 'مثال محلول'} ${AR(mi + 1)}`, sn('quiz'), 'أمثلة', !!(ms.cols || ms.calc));
    const qh = Math.max(0.8, textH(ms.q.replace(/\*\*/g, ''), 11.6, 24) + 0.2);
    T(runs(ms.q, { fontSize: 24, bold: true, color: C.dark }, C.green), { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.12, x: 0.52, y: 1.3, w: 12.3, h: qh, fill: { color: 'fff7e0' }, line: { color: C.goldL, width: 1.5 }, margin: [0.08, 0.3, 0.08, 0.3] });
    let y = 1.3 + qh + 0.25;
    if (ms.cols) { // جدول مسألة: أعمدة حرة (الوارث، الفرض، أصل المسألة، التصحيح…) وصف المجموع
      const nc = ms.cols.length, TOT = 12.3, gap = 0.05;
      const isTxt = (h) => /البيان|التعليل|السبب|الحكم/.test(h);
      let ws = ms.w ? ms.w.slice() : ms.cols.map((h, c) => (c === 0 ? 2.8 : isTxt(h) ? 0 : 1.75));
      const fixed = ws.reduce((a, b) => a + b, 0) + gap * (nc - 1), flex = ws.filter((x) => !x).length;
      if (flex) ws = ws.map((x) => x || (TOT - fixed) / flex);
      const tw = ws.reduce((a, b) => a + b, 0) + gap * (nc - 1);
      let x0 = 12.82 - (TOT - tw) / 2; const xs = ws.map((w) => { x0 -= w; const x = x0; x0 -= gap; return x; });
      ms.cols.forEach((t, k) => T(t, { shape: pres.shapes.RECTANGLE, x: xs[k], y, w: ws[k], h: 0.5, fill: { color: C.dark }, color: C.cream, fontSize: String(t).length > 12 ? 14 : 17, bold: true, align: 'center', margin: 0.02 }));
      y += 0.55;
      const all = ms.rows.concat(ms.total ? [ms.total] : []), n = all.length;
      const avail = 6.62 - y - (ms.note ? 0.75 : 0);
      const rh = Math.min(0.85, (avail - 0.06 * (n - 1)) / n);
      all.forEach((r, k) => {
        const tot = ms.total && k === n - 1;
        const cells = r.map((txt, c) => {
          const num = c > 0 && !isTxt(ms.cols[c]);
          const fill = tot ? 'fff2c8' : c === 0 ? 'e9f4ee' : (k % 2 ? 'f4f8f5' : 'ffffff');
          const o = { shape: pres.shapes.RECTANGLE, x: xs[c], y, w: ws[c], h: rh, fill: { color: fill }, line: { color: tot ? C.goldL : 'cfe0d6', width: 0.75 }, margin: [0.02, 0.1, 0.02, 0.1] };
          const sm = rh < 0.48 ? 0.8 : 1;
          if (c === 0) return T(String(txt), { ...o, fontSize: Math.round(19 * sm), bold: true, color: tot ? 'a8741a' : C.dark, align: 'center' });
          if (num) return T(String(txt), { ...o, fontFace: 'Amiri', fontSize: Math.round((String(txt).length > 9 ? 17 : 21) * sm), bold: true, color: tot ? 'a8741a' : /^(×|—|محجوب|لا)/.test(String(txt)) ? C.bad : C.green, align: 'center' });
          return T(runs(String(txt), { fontSize: 16, color: C.ink }, C.green), { ...o, align: 'right' });
        });
        step(fx(cells, 'wipe', 0, 150));
        y += rh + 0.06;
      });
      if (ms.note) step(fx([T(runs(ms.note, { fontSize: 16, color: C.ink }, 'a8741a'), { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: 0.52, y: 6.62 - 0.62, w: 12.3, h: 0.62, fill: { color: 'fff7e0' }, line: { color: C.goldL, width: 1 }, margin: [0.03, 0.2, 0.03, 0.2] })], 'up'));
      continue;
    }
    const rowsData = ms.heirs || ms.madhab;
    const isM = !ms.heirs;
    const colW = isM ? [2.6, 9.6] : [2.7, 2.6, 6.9];
    const xs = isM ? [12.82 - 2.6, 0.52] : [12.82 - 2.7, 12.82 - 2.7 - 0.05 - 2.6, 0.52];
    const hdr = isM ? ['المذهب', 'الحكم'] : ['الوارث', 'الحكم', 'التعليل'];
    hdr.forEach((t, k) => T(t, { shape: pres.shapes.RECTANGLE, x: xs[k], y, w: colW[k] - (isM && k === 1 ? 0.05 : 0), h: 0.45, fill: { color: C.dark }, color: C.cream, fontSize: 16, bold: true, align: 'center', margin: 0 }));
    y += 0.5;
    const avail = 6.62 - y - (ms.note ? 0.75 : 0), n = rowsData.length;
    const rh = Math.min(0.95, (avail - 0.06 * (n - 1)) / n);
    rowsData.forEach((r, k) => {
      const col = isM ? MADHAB[r[0]] || C.green : C.green;
      const cells = r.map((txt, c) => {
        const first = c === 0, okCol = !isM && c === 1 ? (/^لا/.test(txt) ? C.bad : C.ok) : null;
        return T(first ? txt : runs(txt, { fontSize: isM ? 20 : 19, color: okCol || C.ink, bold: !!okCol }, col),
          { shape: pres.shapes.RECTANGLE, x: xs[c], y, w: colW[c] - (isM && c === 1 ? 0.05 : 0), h: rh, fill: { color: first ? (isM ? col : 'e9f4ee') : (k % 2 ? 'f4f8f5' : 'ffffff') }, line: { color: 'cfe0d6', width: 0.75 },
            fontSize: first ? 20 : undefined, bold: first, color: first ? (isM ? 'ffffff' : C.dark) : undefined, align: first || okCol ? 'center' : 'right', margin: [0.03, 0.15, 0.03, 0.15] });
      });
      step(fx(cells, 'wipe', 0, 150));
      y += rh + 0.06;
    });
    if (ms.note) step(fx([T(runs(ms.note, { fontSize: 16, color: C.ink }, 'a8741a'), { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: 0.52, y: 6.62 - 0.62, w: 12.3, h: 0.62, fill: { color: 'fff7e0' }, line: { color: C.goldL, width: 1 }, margin: [0.03, 0.2, 0.03, 0.2] })], 'up'));
  }

  for (const [qi, q] of L.quiz.entries()) {
    frame('quiz', qHead(qi, q), sn('quiz'), BK.chip.quiz, q.calc);
    let y = qText(q, 1.3);
    if (q.ayah) y = await putAyah(q.ayah, y);
    if (q.type === 'mcq') {
      const g = 0.3, ow = (12.3 - g) / 2, oh = Math.min(1.45, (6.6 - y - g) / 2);
      q.opts.forEach((o, k) => {
        const r = Math.floor(k / 2), c = k % 2;
        const x = 12.82 - (c + 1) * ow - c * g, yy = y + 0.1 + r * (oh + g);
        const opt = T([{ text: LETTERS[k] + ')  ', options: { bold: true, color: C.gold, fontSize: 26 } }, { text: o, options: { fontSize: 24, color: C.ink } }],
          { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.15, x, y: yy, w: ow, h: oh, fill: { color: 'ffffff' }, line: { color: 'cfe0d6', width: 1.5 }, margin: [0.05, 0.3, 0.05, 0.9], shadow: shadow() });
        const ok = k === q.a;
        const show = [badge(x + 0.18, yy + oh / 2 - 0.3, ok)];
        if (ok) show.push(S(pres.shapes.ROUNDED_RECTANGLE, { x: x - 0.04, y: yy - 0.04, w: ow + 0.08, h: oh + 0.08, rectRadius: 0.17, fill: { type: 'none' }, line: { color: C.ok, width: 4 } }));
        cur.m.triggers.push({ on: opt, show: [...fx(show, 'zoom'), ...(ok ? [{ n: opt, fx: 'pulse', delay: 450 }] : [])] });
      });
      answers.push({ q: qi, label: q.label, text: `(${LETTERS[q.a]}) ${q.opts[q.a]}${q.why ? '.  ' + q.why : ''}` });
    } else if (q.type === 'tf') {
      const n = q.items.length, g = 0.18, rh = Math.min(1.0, (6.65 - y - g * (n - 1)) / n);
      q.items.forEach((it, k) => {
        const yy = y + k * (rh + g);
        const row = T([{ text: AR(k + 1) + ')  ', options: { bold: true, color: C.gold } }, { text: it.s, options: { color: C.ink } }],
          { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.12, x: 1.35, y: yy, w: 11.47, h: rh, fill: { color: 'ffffff' }, line: { color: 'cfe0d6', width: 1.25 }, fontSize: 20, margin: [0.04, 0.25, 0.04, 0.25], shadow: shadow() });
        S(pres.shapes.OVAL, { x: 0.55, y: yy + rh / 2 - 0.32, w: 0.64, h: 0.64, fill: { color: 'ffffff' }, line: { color: 'b8c7bf', width: 1.5, dashType: 'dash' } });
        cur.m.triggers.push({ on: row, show: fx([badge(0.57, yy + rh / 2 - 0.3, it.ok)], 'zoom') });
      });
      answers.push({ q: qi, label: q.label, lines: q.items.map((it, k) => `${AR(k + 1)}) (${it.ok ? '✓' : '✗'}) ${it.ok ? it.s : (it.fix || it.s)}`) });
    } else if (q.type === 'slots') {
      const n = q.slots.length, cols = n > 4 ? 3 : 2, rows = Math.ceil(n / cols), g = 0.25;
      const sw = (12.3 - g * (cols - 1)) / cols, sh = Math.min(1.5, (6.65 - y - g * (rows - 1)) / rows);
      q.slots.forEach((s, k) => {
        const r = Math.floor(k / cols), c = k % cols;
        const x = 12.82 - (c + 1) * sw - c * g, yy = y + r * (sh + g);
        const card = T(s.label, { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.12, x, y: yy, w: sw, h: sh, fill: { color: 'ffffff' }, line: { color: BRANCH[k % BRANCH.length], width: 1.75 }, fontSize: 18, bold: true, color: BRANCH[k % BRANCH.length], valign: 'top', align: 'center', margin: [0.12, 0.1, 0.05, 0.1], shadow: shadow() });
        const ans = T(s.a, { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: x + 0.15, y: yy + 0.55, w: sw - 0.3, h: sh - 0.7, fill: { color: 'eaf6ef' }, line: { color: C.ok, width: 1 }, fontSize: 17, color: C.dark, bold: true, align: 'center', margin: 0.04 });
        cur.m.triggers.push({ on: card, show: fx([ans], 'zoom') });
      });
      answers.push({ q: qi, label: q.label, lines: q.slots.map((s) => `${s.label}: ${s.a}`) });
    } else if (q.type === 'irab') {
      const n = q.items.length, g = 0.2, ih = (6.65 - y - g * (n - 1)) / n;
      for (const [k, it] of q.items.entries()) {
        const yy = y + k * (ih + g);
        let promptImg;
        if (it.ayah) {
          const { img, a } = await ayahImg(it.ayah, 34, 4.6);
          const s = Math.min(1, (ih - 0.5) / img.h, 4.4 / img.w);
          promptImg = I({ path: img.path, x: 12.75 - img.w * s, y: yy + 0.05, w: img.w * s, h: img.h * s, altText: a.text });
          T(`[${a.label}]`, { x: 8.3, y: yy + 0.05 + img.h * s, w: 4.45, h: 0.32, fontSize: 12, color: C.gold, bold: true });
        }
        if (it.ask) T(it.ask, { x: 8.3, y: yy + ih - 0.45, w: 4.45, h: 0.42, fontSize: 15, color: C.dark, bold: true });
        const btn = T([{ text: LETTERS[k] + ')  ', options: { bold: true, color: C.gold } }, { text: BK.reveal || 'اضغط هنا لإظهار الإعراب', options: { color: C.muted } }],
          { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.12, x: 0.52, y: yy, w: 7.55, h: ih, fill: { color: 'ffffff' }, line: { color: 'b8c7bf', width: 1.5, dashType: 'dash' }, fontSize: 18, align: 'center' });
        let pt = 17; while (pt > 13 && textH(it.a.replace(/\*\*/g, ''), 7.3, pt, 1.25) > ih - 0.1) pt--;
        const ans = T(runs(it.a, { fontSize: pt, color: C.ink }, C.green), { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.12, x: 0.52, y: yy, w: 7.55, h: ih, fill: { color: 'eaf6ef' }, line: { color: C.ok, width: 1.5 }, margin: [0.05, 0.18, 0.05, 0.18], lineSpacingMultiple: 1.1 });
        void promptImg;
        cur.m.triggers.push({ on: btn, show: fx([ans], 'wipe') });
      }
      answers.push({ q: qi, label: q.label, lines: q.items.map((it, k) => `(${LETTERS[k]}) ${it.a}`) });
    }
    hint();
  }

  // ===== ٧) نموذج الإجابة =====
  section('ans');
  {
    const blocks = answers.map((a) => {
      const body = a.text ? a.text : a.lines.join('\n');
      return { ...a, body, h: textH(body.replace(/\*\*/g, ''), 11.1, 19, 1.3) + 0.2 };
    });
    const pages = [];
    let pg = [], used = 0;
    for (const b of blocks) {
      if (pg.length && used + b.h + 0.15 > 5.3) { pages.push(pg); pg = []; used = 0; }
      pg.push(b); used += b.h + 0.15;
    }
    if (pg.length) pages.push(pg);
    pages.forEach((pg, pi) => {
      frame('answers', `${BK.sec.ans}${pages.length > 1 ? ` (${AR(pi + 1)} من ${AR(pages.length)})` : ''}`, sn('ans'), 'للمعلم');
      let y = 1.35;
      const sc = Math.min(1, 5.3 / pg.reduce((s, b) => s + b.h + 0.15, 0));
      pg.forEach((b) => {
        const h = b.h * sc;
        const num = T(AR(b.q + 1), { shape: pres.shapes.OVAL, x: 12.25, y: y + 0.05, w: 0.55, h: 0.55, fill: { color: C.gold }, line: { color: 'ffffff', width: 1 }, color: 'ffffff', fontSize: 17, bold: true, align: 'center', margin: 0 });
        const box = T(runs(b.body, { fontSize: Math.round(19 * Math.max(0.85, sc)), color: C.ink }, C.green), { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: 0.52, y, w: 11.55, h, fill: { color: 'ffffff' }, line: { color: 'dfe7e2', width: 1 }, valign: 'top', margin: [0.08, 0.2, 0.06, 0.2], lineSpacingMultiple: 1.1, shadow: shadow() });
        step([...fx([num], 'zoom'), ...fx([box], 'fade', 150)]);
        y += h + 0.15;
      });
    });
  }

  // ===== ٨) الختام =====
  newSlide('closing', 'dark');
  const cs1 = spinStar(5.17, 0.35, 3.0, 55, 2);
  const cs2 = spinStar(-1.2, 4.6, 4.4, 80, 2);
  const cs3 = spinStar(10.4, 4.4, 4.0, 80, 2);
  const c1 = T('بارك الله فيكم', { x: 1.5, y: 2.2, w: 10.33, h: 1.3, fontFace: HEAD, fontSize: 66, color: C.cream, bold: true, align: 'center' });
  const c2 = T(L.doneText || `انتهى ${LBL}: ${L.title}`, { x: 1.5, y: 3.55, w: 10.33, h: 0.6, fontSize: 24, color: C.goldL, align: 'center' });
  const nw = L.next ? Math.min(11.5, Math.max(4.53, (L.next.length + 14) * 0.15 + 0.8)) : 0;
  const c3 = L.next ? T(`الدرس القادم: ${L.next}`, { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.25, x: (W - nw) / 2, y: 4.6, w: nw, h: 0.65, fill: { color: C.dark, transparency: 20 }, line: { color: C.goldL, width: 1.25 }, color: C.cream, fontSize: 18, align: 'center' }) : null;
  step([...fx([c1], 'zoom'), ...fx([c2, c3].filter(Boolean), 'up', 400, 250), ...fx([cs1, cs2, cs3], 'spin')], { auto: true });
  footer(true);

  navLinks.forEach(({ m, n, key }) => { m.links[n] = sectionSlide[key]; });
  // روابط الفهرس
  agendaItems.forEach((a) => { for (const n of [a.card, a.ic, a.ring]) agendaManifest.links[n] = sectionSlide[a.key]; });

  await assets.close();
  fs.mkdirSync(outDir, { recursive: true });
  const base = path.join(outDir, `${String(L.no).padStart(2, '0')} - ${L.title.replace(/\s*:\s*/g, ' - ')}.pptx`);
  const raw = base.replace(/\.pptx$/, '.raw.pptx');
  await pres.writeFile({ fileName: raw });
  const mf = raw + '.json';
  fs.writeFileSync(mf, JSON.stringify(manifest));
  execFileSync('python3', ['-I', path.join(__dirname, 'animate.py'), raw, mf, base], { stdio: 'inherit' });
  fs.unlinkSync(raw); fs.unlinkSync(mf);
  console.log('built', base, manifest.length, 'slides');
}

build(process.argv[2], process.argv[3]).catch((e) => { console.error(e); process.exit(1); });
