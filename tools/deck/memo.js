// مذكرة الطالب (النموذج المتوسط المعتمد) لكل الدروس: PDF وWord، محلولة وغير محلولة.
// الاستخدام: node memo.js [أرقام الدروس…] [--book rahbiyya]   (بلا أرقام = كل الدروس + الكتاب المجمّع)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const D = require('/opt/node22/lib/node_modules/docx');
const { AR, esc, md, ayah, FONTS, BRANCH, LETTERS, joinArabic } = require('./handout');

// إعدادات الكتب: الاسم، ومجلد الإخراج، ومجلد بيانات الدروس، وعناوين الأقسام
const BOOKS = {
  tuhfa: { name: 'التحفة السنية بشرح المقدمة الآجرومية', short: 'التحفة السنية', dir: 'التحفة-السنية', lessons: 'lessons', subject: 'في النحو', unit: 'درسًا',
    sec: {} },
  rahbiyya: { name: 'متن الرحبية في علم الفرائض', short: 'الرحبية', dir: 'الرحبية', lessons: 'rahbiyya', subject: 'في علم الفرائض', unit: 'درسًا', mapFirst: true,
    sec: { matn: ['اقرأ المنظومة', ''], sum: ['افهم', 'الشرح وأقوال المذاهب الأربعة'], ex: ['تأمّل الأدلة', 'من القرآن الكريم والسنة النبوية'], map: ['التشجير', 'مدخل الدرس في نظرة واحدة'], quiz: ['طبّق', 'تطبيقات على الدرس'] } },
  umda: { name: 'عمدة البيان في تجويد القرآن', short: 'عمدة البيان', dir: 'عمدة-البيان', lessons: 'umda', subject: 'في علم التجويد', unit: 'درسًا', mapFirst: true, noteLbl: 'الشاهد',
    sec: { matn: ['اقرأ نص الكتاب', ''], sum: ['افهم', 'الشرح'], ex: ['تأمّل الشواهد', 'تطبيق الأحكام على الآيات'], map: ['التشجير', 'مدخل الدرس في نظرة واحدة'], quiz: ['طبّق', 'أسئلة على نمط اختبار المستويات'] } },
  qatr: { name: 'قطر الندى وبل الصدى', short: 'قطر الندى', dir: 'قطر-الندى', lessons: 'qatr', subject: 'في النحو', unit: 'درسًا', mapFirst: true, noteLbl: 'الشاهد',
    sec: { matn: ['اقرأ المتن', ''], sum: ['افهم', 'الشرح'], ex: ['تأمّل الشواهد', 'شواهد معربة'], map: ['التشجير', 'مدخل الدرس في نظرة واحدة'], quiz: ['طبّق', 'أسئلة على نمط اختبار المستويات'] } },
  akhsar: { name: 'أخصر المختصرات', short: 'أخصر المختصرات', dir: 'أخصر-المختصرات', lessons: 'akhsar', subject: 'في الفقه الحنبلي', unit: 'درسًا', mapFirst: true, noteLbl: 'وجه الدلالة',
    sec: { matn: ['اقرأ المتن', ''], sum: ['افهم', 'الشرح'], ex: ['تأمّل الأدلة', 'من القرآن الكريم والسنة النبوية'], map: ['التشجير', 'مدخل الدرس في نظرة واحدة'], quiz: ['طبّق', 'أسئلة على نمط اختبار المستويات'] } },
  shurut: { hadithLead: '', name: 'مختصر شروط الصلاة وأركانها وواجباتها', short: 'شروط الصلاة', dir: 'مختصر-شروط-الصلاة', lessons: 'shurut', subject: 'في الفقه', unit: 'دروس', noteLbl: 'وجه الدلالة',
    sec: { matn: ['اقرأ المتن', ''], sum: ['افهم', 'الشرح'], ex: ['تأمّل الأدلة', 'من القرآن الكريم والسنة النبوية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['طبّق', 'أسئلة على نمط اختبار المستويات'] } },
  adhkar: { hadithLead: '', name: 'المختصر المختار من الأدعية والأذكار', short: 'الأدعية والأذكار', dir: 'الأدعية-والأذكار', lessons: 'adhkar', subject: 'في الأدعية والأذكار', unit: 'درسًا', noteLbl: 'الفائدة',
    sec: { matn: ['اقرأ واحفظ', ''], sum: ['افهم', 'المعاني والفضائل'], ex: ['تأمّل الأدلة', 'من القرآن الكريم والسنة النبوية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['طبّق', 'أسئلة على نمط اختبار المستويات'] } },
  waraqat: { hadithLead: '', name: 'الورقات في أصول الفقه', short: 'الورقات', dir: 'الورقات', lessons: 'waraqat', subject: 'في أصول الفقه', unit: 'درسًا', noteLbl: 'وجه الدلالة',
    sec: { matn: ['اقرأ المتن', ''], sum: ['افهم', 'الشرح'], ex: ['تأمّل الأمثلة', 'من القرآن الكريم والسنة النبوية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['طبّق', 'أسئلة على نمط اختبار المستويات'] } },
  aqida: { hadithLead: '', name: 'العقيدة سؤال وجواب', short: 'العقيدة سؤال وجواب', dir: 'العقيدة-سؤال-وجواب', lessons: 'aqida', subject: 'في العقيدة', unit: 'درسًا', noteLbl: 'وجه الدلالة',
    sec: { matn: ['اقرأ نص الكتاب', ''], sum: ['افهم', 'الشرح'], ex: ['تأمّل الأدلة', 'من القرآن الكريم والسنة النبوية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['طبّق', 'أسئلة على نمط اختبار المستويات'] } },
  qawaid4: { hadithLead: '', name: 'القواعد الأربع', short: 'القواعد الأربع', dir: 'القواعد-الأربع', lessons: 'qawaid4', subject: 'في العقيدة', unit: 'دروس', noteLbl: 'وجه الدلالة',
    sec: { matn: ['اقرأ المتن', ''], sum: ['افهم', 'الشرح'], ex: ['تأمّل الأدلة', 'من القرآن الكريم والسنة النبوية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['طبّق', 'أسئلة على نمط اختبار المستويات'] } },
  usul3: { hadithLead: '', name: 'ثلاثة الأصول وأدلتها', short: 'ثلاثة الأصول', dir: 'ثلاثة-الأصول', lessons: 'usul3', subject: 'في العقيدة', unit: 'درسًا', noteLbl: 'وجه الدلالة',
    sec: { matn: ['اقرأ المتن', ''], sum: ['افهم', 'الشرح'], ex: ['تأمّل الأدلة', 'من القرآن الكريم والسنة النبوية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['طبّق', 'أسئلة على نمط اختبار المستويات'] } },
  nawaqid: { hadithLead: '', name: 'نواقض الإسلام', short: 'نواقض الإسلام', dir: 'نواقض-الإسلام', lessons: 'nawaqid', subject: 'في العقيدة', unit: 'دروس', noteLbl: 'وجه الدلالة',
    sec: { matn: ['اقرأ المتن', ''], sum: ['افهم', 'الشرح'], ex: ['تأمّل الأدلة', 'من القرآن الكريم والسنة النبوية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['طبّق', 'أسئلة على نمط اختبار المستويات'] } },
  shudhur: { hadithLead: '', name: 'شذور الذهب في معرفة كلام العرب', short: 'شذور الذهب', dir: 'شذور-الذهب', lessons: 'shudhur', subject: 'في النحو', unit: 'درسًا', noteLbl: 'الشاهد',
    sec: { matn: ['اقرأ المتن', ''], sum: ['افهم', 'الشرح'], ex: ['تأمّل الشواهد', 'شواهد معربة'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['طبّق', 'أسئلة على نمط اختبار المستويات'] } },
  jazari: { hadithLead: '', name: 'المقدمة الجزرية', short: 'الجزرية', dir: 'الجزرية', lessons: 'jazari', subject: 'في علم التجويد', unit: 'درسًا', noteLbl: 'الشاهد',
    sec: { matn: ['اقرأ المنظومة', ''], sum: ['افهم', 'الشرح'], ex: ['تأمّل الشواهد', 'من القرآن والسنة'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['طبّق', 'أسئلة على نمط اختبار المستويات'] } },
  bayquniyya: { hadithLead: '', name: 'المنظومة البيقونية في مصطلح الحديث', short: 'البيقونية', dir: 'البيقونية', lessons: 'bayquniyya', subject: 'في مصطلح الحديث', unit: 'درسًا', noteLbl: 'وجه التمثيل',
    sec: { matn: ['اقرأ المنظومة', ''], sum: ['افهم', 'الشرح'], ex: ['تأمّل الأمثلة', 'أمثلة حديثية بمصادرها'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['طبّق', 'أسئلة على نمط اختبار المستويات'] } },
  qutrub: { hadithLead: '', name: 'نظم مثلث قطرب', short: 'مثلث قطرب', dir: 'مثلث-قطرب', lessons: 'qutrub', subject: 'في اللغة', unit: 'درسًا', noteLbl: 'الشاهد',
    sec: { matn: ['اقرأ المنظومة', ''], sum: ['افهم', 'الشرح والمعاني'], ex: ['تأمّل الشواهد', 'من القرآن الكريم والسنة النبوية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['طبّق', 'أسئلة على نمط اختبار المستويات'] } },
  shadha: { hadithLead: '', name: 'شذا العرف في فن الصرف', short: 'شذا العرف', dir: 'شذا-العرف', lessons: 'shadha', subject: 'في علم الصرف', unit: 'درسًا', noteLbl: 'الشاهد',
    sec: { matn: ['اقرأ نص الكتاب', ''], sum: ['افهم', 'الشرح'], ex: ['تأمّل الشواهد', 'كلمات موزونة من القرآن الكريم والسنة النبوية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['طبّق', 'أسئلة على نمط اختبار المستويات'] } },
  sarf: { hadithLead: '', name: 'الصرف التعليمي والتطبيق في القرآن الكريم', short: 'الصرف التعليمي', dir: 'الصرف-التعليمي', lessons: 'sarf', subject: 'في علم الصرف', unit: 'درسًا', noteLbl: 'وجه التطبيق',
    sec: { matn: ['اقرأ نص الكتاب', ''], sum: ['افهم', 'الشرح'], ex: ['تأمّل التطبيق', 'كلمات موزونة من القرآن الكريم'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['طبّق', 'أسئلة على نمط اختبار المستويات'] } },
  muharrar: { name: 'التفسير المحرر للقرآن الكريم', short: 'التفسير المحرر', dir: 'التفسير-المحرر', lessons: 'muharrar', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar2: { name: 'التفسير المحرر للقرآن الكريم: سورة آل عمران', short: 'التفسير المحرر - آل عمران', dir: 'التفسير-المحرر-آل-عمران', lessons: 'muharrar2', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar3: { name: 'التفسير المحرر للقرآن الكريم: سورة النساء', short: 'التفسير المحرر - النساء', dir: 'التفسير-المحرر-النساء', lessons: 'muharrar3', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar4: { name: 'التفسير المحرر للقرآن الكريم: سورة المائدة', short: 'التفسير المحرر - المائدة', dir: 'التفسير-المحرر-المائدة', lessons: 'muharrar4', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar5: { name: 'التفسير المحرر للقرآن الكريم: سورة الأنعام', short: 'التفسير المحرر - الأنعام', dir: 'التفسير-المحرر-الأنعام', lessons: 'muharrar5', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar6: { name: 'التفسير المحرر للقرآن الكريم: سورة الأعراف', short: 'التفسير المحرر - الأعراف', dir: 'التفسير-المحرر-الأعراف', lessons: 'muharrar6', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar7: { name: 'التفسير المحرر للقرآن الكريم: سورة الأنفال', short: 'التفسير المحرر - الأنفال', dir: 'التفسير-المحرر-الأنفال', lessons: 'muharrar7', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar8: { name: 'التفسير المحرر للقرآن الكريم: سورة التوبة', short: 'التفسير المحرر - التوبة', dir: 'التفسير-المحرر-التوبة', lessons: 'muharrar8', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar9: { name: 'التفسير المحرر للقرآن الكريم: سورة يونس', short: 'التفسير المحرر - يونس', dir: 'التفسير-المحرر-يونس', lessons: 'muharrar9', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar10: { name: 'التفسير المحرر للقرآن الكريم: سورة هود', short: 'التفسير المحرر - هود', dir: 'التفسير-المحرر-هود', lessons: 'muharrar10', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar11: { name: 'التفسير المحرر للقرآن الكريم: سورة يوسف', short: 'التفسير المحرر - يوسف', dir: 'التفسير-المحرر-يوسف', lessons: 'muharrar11', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar12: { name: 'التفسير المحرر للقرآن الكريم: سورة الرعد، سورة إبراهيم', short: 'التفسير المحرر - الرعد وإبراهيم', dir: 'التفسير-المحرر-الرعد-وإبراهيم', lessons: 'muharrar12', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar13: { name: 'التفسير المحرر للقرآن الكريم: سورة الحجر، سورة النحل', short: 'التفسير المحرر - الحجر والنحل', dir: 'التفسير-المحرر-الحجر-والنحل', lessons: 'muharrar13', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar14: { name: 'التفسير المحرر للقرآن الكريم: سورة الإسراء', short: 'التفسير المحرر - الإسراء', dir: 'التفسير-المحرر-الإسراء', lessons: 'muharrar14', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar15: { name: 'التفسير المحرر للقرآن الكريم: سورة الكهف', short: 'التفسير المحرر - الكهف', dir: 'التفسير-المحرر-الكهف', lessons: 'muharrar15', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar16: { name: 'التفسير المحرر للقرآن الكريم: سورة مريم، سورة طه', short: 'التفسير المحرر - مريم وطه', dir: 'التفسير-المحرر-مريم-وطه', lessons: 'muharrar16', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar17: { name: 'التفسير المحرر للقرآن الكريم: سورة الأنبياء', short: 'التفسير المحرر - الأنبياء', dir: 'التفسير-المحرر-الأنبياء', lessons: 'muharrar17', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar18: { name: 'التفسير المحرر للقرآن الكريم: سورة الحج، سورة المؤمنون', short: 'التفسير المحرر - الحج والمؤمنون', dir: 'التفسير-المحرر-الحج-والمؤمنون', lessons: 'muharrar18', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar19: { name: 'التفسير المحرر للقرآن الكريم: سورة النور', short: 'التفسير المحرر - النور', dir: 'التفسير-المحرر-النور', lessons: 'muharrar19', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar20: { name: 'التفسير المحرر للقرآن الكريم: سورة الفرقان', short: 'التفسير المحرر - الفرقان', dir: 'التفسير-المحرر-الفرقان', lessons: 'muharrar20', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar21: { name: 'التفسير المحرر للقرآن الكريم: سورة الشعراء', short: 'التفسير المحرر - الشعراء', dir: 'التفسير-المحرر-الشعراء', lessons: 'muharrar21', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar22: { name: 'التفسير المحرر للقرآن الكريم: سورة النمل', short: 'التفسير المحرر - النمل', dir: 'التفسير-المحرر-النمل', lessons: 'muharrar22', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar23: { name: 'التفسير المحرر للقرآن الكريم: سورة القصص، سورة العنكبوت', short: 'التفسير المحرر - القصص والعنكبوت', dir: 'التفسير-المحرر-القصص-والعنكبوت', lessons: 'muharrar23', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar24: { name: 'التفسير المحرر للقرآن الكريم: سورة الروم، سورة لقمان، سورة السجدة', short: 'التفسير المحرر - الروم ولقمان والسجدة', dir: 'التفسير-المحرر-الروم-ولقمان-والسجدة', lessons: 'muharrar24', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar25: { name: 'التفسير المحرر للقرآن الكريم: سورة الأحزاب', short: 'التفسير المحرر - الأحزاب', dir: 'التفسير-المحرر-الأحزاب', lessons: 'muharrar25', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar26: { name: 'التفسير المحرر للقرآن الكريم: سورة سبأ، سورة فاطر', short: 'التفسير المحرر - سبأ وفاطر', dir: 'التفسير-المحرر-سبأ-وفاطر', lessons: 'muharrar26', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar27: { name: 'التفسير المحرر للقرآن الكريم: سورة يس، سورة الصافات', short: 'التفسير المحرر - يس والصافات', dir: 'التفسير-المحرر-يس-والصافات', lessons: 'muharrar27', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar28: { name: 'التفسير المحرر للقرآن الكريم: سورة ص', short: 'التفسير المحرر - ص', dir: 'التفسير-المحرر-ص', lessons: 'muharrar28', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar29: { name: 'التفسير المحرر للقرآن الكريم: سورة الزمر', short: 'التفسير المحرر - الزمر', dir: 'التفسير-المحرر-الزمر', lessons: 'muharrar29', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar30: { name: 'التفسير المحرر للقرآن الكريم: سورة غافر', short: 'التفسير المحرر - غافر', dir: 'التفسير-المحرر-غافر', lessons: 'muharrar30', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar31: { name: 'التفسير المحرر للقرآن الكريم: سورة فصلت، سورة الشورى', short: 'التفسير المحرر - فصلت والشورى', dir: 'التفسير-المحرر-فصلت-والشورى', lessons: 'muharrar31', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar32: { name: 'التفسير المحرر للقرآن الكريم: سورة الزخرف، سورة الدخان', short: 'التفسير المحرر - الزخرف والدخان', dir: 'التفسير-المحرر-الزخرف-والدخان', lessons: 'muharrar32', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar33: { name: 'التفسير المحرر للقرآن الكريم: سورة الجاثية، سورة الأحقاف، سورة محمد', short: 'التفسير المحرر - الجاثية والأحقاف ومحمد', dir: 'التفسير-المحرر-الجاثية-والأحقاف-ومحمد', lessons: 'muharrar33', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar34: { name: 'التفسير المحرر للقرآن الكريم: سورة الفتح، سورة الحجرات، سورة ق', short: 'التفسير المحرر - الفتح والحجرات وق', dir: 'التفسير-المحرر-الفتح-والحجرات-وق', lessons: 'muharrar34', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar35: { name: 'التفسير المحرر للقرآن الكريم: سورة الذاريات، سورة الطور، سورة النجم', short: 'التفسير المحرر - الذاريات والطور والنجم', dir: 'التفسير-المحرر-الذاريات-والطور-والنجم', lessons: 'muharrar35', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar36: { name: 'التفسير المحرر للقرآن الكريم: سورة القمر، سورة الرحمن، سورة الواقعة', short: 'التفسير المحرر - القمر والرحمن والواقعة', dir: 'التفسير-المحرر-القمر-والرحمن-والواقعة', lessons: 'muharrar36', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar37: { name: 'التفسير المحرر للقرآن الكريم: سورة الحديد، سورة المجادلة، سورة الحشر', short: 'التفسير المحرر - الحديد والمجادلة والحشر', dir: 'التفسير-المحرر-الحديد-والمجادلة-والحشر', lessons: 'muharrar37', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar38: { name: 'التفسير المحرر للقرآن الكريم: سورة الممتحنة، سورة الصف، سورة الجمعة، سورة المنافقون، سورة التغابن', short: 'التفسير المحرر - من الممتحنة إلى التغابن', dir: 'التفسير-المحرر-من-الممتحنة-إلى-التغابن', lessons: 'muharrar38', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar39: { name: 'التفسير المحرر للقرآن الكريم: سورة الطلاق، سورة التحريم، سورة الملك، سورة القلم', short: 'التفسير المحرر - من الطلاق إلى القلم', dir: 'التفسير-المحرر-من-الطلاق-إلى-القلم', lessons: 'muharrar39', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar40: { name: 'التفسير المحرر للقرآن الكريم: سورة الحاقة، سورة المعارج، سورة نوح، سورة الجن', short: 'التفسير المحرر - من الحاقة إلى الجن', dir: 'التفسير-المحرر-من-الحاقة-إلى-الجن', lessons: 'muharrar40', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  muharrar41: { name: 'التفسير المحرر للقرآن الكريم: سورة المزمل، سورة المدثر، سورة القيامة، سورة الإنسان، سورة المرسلات', short: 'التفسير المحرر - من المزمل إلى المرسلات', dir: 'التفسير-المحرر-من-المزمل-إلى-المرسلات', lessons: 'muharrar41', subject: 'في التفسير', unit: 'درسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  majalis: { name: 'مجالس التفسير: سورة الفاتحة وسورة البقرة', short: 'مجالس التفسير', dir: 'مجالس-التفسير', lessons: 'majalis', subject: 'في التفسير', unit: 'مجلسًا', noteLbl: 'المعنى',
    sec: { matn: ['اقرأ الآيات', ''], sum: ['افهم', 'التفسير'], ex: ['تأمّل الآيات', 'تفسير الآيات آيةً آية'], map: ['التشجير', 'المجلس في نظرة واحدة'], quiz: ['اختبر فهمك', 'أسئلة واضحة على التفسير'] } },
  mawarith: { hadithLead: '', name: 'مباحث في علم المواريث', short: 'علم المواريث', dir: 'مباحث-في-علم-المواريث', lessons: 'mawarith', subject: 'في علم الفرائض', unit: 'درسًا', noteLbl: 'وجه الدلالة', masalaLbl: 'مسألة',
    sec: { matn: ['اقرأ نص الكتاب', ''], sum: ['افهم', 'الشرح'], ex: ['تأمّل الأدلة', 'من القرآن الكريم والسنة النبوية'], masail: ['مسائل محلولة', 'تطبيق القواعد على مسائل'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['طبّق', 'أسئلة على نمط اختبار المستويات'] } },
  imriti: { hadithLead: '', name: 'نظم الورقات في أصول الفقه', short: 'نظم الورقات', dir: 'نظم-الورقات', lessons: 'imriti', subject: 'في أصول الفقه', unit: 'درسًا', noteLbl: 'وجه الدلالة',
    sec: { matn: ['اقرأ المنظومة', ''], sum: ['افهم', 'الشرح'], ex: ['تأمّل الأدلة', 'من القرآن الكريم والسنة النبوية'], map: ['التشجير', 'الدرس في نظرة واحدة'], quiz: ['طبّق', 'أسئلة على نمط اختبار المستويات'] } },
};
const MADHAB = { 'الحنفية': '#1f6f8b', 'المالكية': '#a8741a', 'الشافعية': '#0a6e4b', 'الحنابلة': '#8a3b5c' };
const bookArg = process.argv.indexOf('--book');
const BKC = BOOKS[bookArg > -1 ? process.argv[bookArg + 1] : 'tuhfa'];
// تمهيد الحديث في الأمثلة؛ يُترك فارغًا للكتب التي فيها آثار وأقوال صحابة لا مرفوعات قولية فقط
const HLEAD = BKC.hadithLead ?? 'قال رسول الله ﷺ: ';
const ROOT = path.resolve(__dirname, '../..', BKC.dir, 'مذكرات');
const ANS = '#c0392b'; // لون الحل
const pad = (n) => String(n).padStart(2, '0');

// ---------- خطة المذكرة: ما يدخل فيها من بيانات الدرس ----------
function plan(L) {
  let lite = null;
  if (!L.book) try { lite = require(`./lite/${pad(L.no)}.js`).memo; } catch (e) { /* لا تخصيص */ }
  const strip = (t) => t.replace(/^(أولًا|ثانيًا|ثالثًا|رابعًا|خامسًا|سادسًا|سابعًا|ثامنًا)\s*:\s*/, '');
  let examples = L.examples || [];
  if (lite) examples = lite.examples.map((i) => L.examples[i]);
  else if (examples.length > 7 && !examples.every((e) => e.note)) {
    const other = examples.filter((e) => !e.quran).slice(0, 2);
    const q = examples.filter((e) => e.quran).slice(0, 7 - other.length);
    examples = examples.filter((e) => other.includes(e) || q.includes(e));
  }
  let quiz = lite ? lite.quiz : L.quiz;
  if (!lite && !L.comprehensive) { let m = 0; quiz = quiz.filter((q) => q.type !== 'mcq' || ++m <= 3); }
  const legend = examples.length && examples.every((e) => e.rows && e.rows.every((r) => /^(اسم|فعل|حرف)/.test(r[1])));
  return {
    no: L.no, title: L.title, part: L.part, label: L.label || `الدرس ${AR(L.no)}`, comprehensive: L.comprehensive,
    goals: lite ? lite.goals : L.goals || (L.summary || []).map((s) => strip(s.title)),
    matn: L.matn || [], ayat: L.ayat || [], hawamish: L.hawamish || [], nazm: L.nazm, nazmFrom: L.nazmFrom || 1, nazmNotes: L.nazmNotes || [], masail: L.masail || [], sections: lite ? lite.sections : [...(L.summary || []), ...(L.sumAfter || [])], examples, legend, map: L.map || (L.maps && (L.maps[0].map || L.maps[0])), maps: L.maps ? L.maps.map((m) => m.map || m) : (L.map ? [L.map] : []), quiz,
  };
}
const KIND = (t) => (/^فعل/.test(t) ? 'v' : /^(حرف|جار ومجرور)/.test(t) ? 'h' : 'n');
const KCOL = { n: '#0a6e4b', v: '#1f6f8b', h: '#a8741a' };
const colOf = (s, i) => BRANCH[((s.colorBase || 0) + (s.oneColor ? 0 : i)) % BRANCH.length];
const colsOf = (s) => s.cols || (s.cards.length === 3 ? 3 : s.cards.length >= 4 && s.cards.length % 3 === 0 ? 3 : 2);
const wideSlots = (q) => q.slots.some((x) => x.label.length + x.a.length > 34);
const notesOf = (s) => (s.note ? [].concat(s.note) : []);
function sectionList(P) {
  const list = [];
  if (BKC.mapFirst && P.map) list.push('map');
  if (P.matn.length || P.nazm || P.ayat.length) list.push('matn');
  if (P.sections.length) list.push('sum');
  if (P.examples.length) list.push('ex');
  if (P.masail.length) list.push('masail');
  if (P.map && !BKC.mapFirst) list.push('map');
  list.push('quiz');
  return list;
}
const SEC = { matn: ['اقرأ المتن', ''], sum: ['افهم', 'خلاصة الدرس'], ex: ['تأمّل الشواهد', ''], masail: ['أمثلة محلولة', 'تطبيق القواعد على مسائل'], map: ['تذكّر', 'الدرس في نظرة واحدة'], quiz: ['طبّق', 'أجب عن الأسئلة الآتية'], ...BKC.sec };
const rowCol = (s, r, j) => (s.madhab && MADHAB[r.h]) || colOf(s, j);

// ======================= HTML → PDF =======================
function htmlBody(P, solved) {
  const out = [];
  const sec = (n, key, body, cls = '') => {
    const [t, sub] = SEC[key];
    const s = key === 'ex' && P.legend ? '<span class="lg"><i class="wn"></i>اسم <i class="wv"></i>فعل <i class="wh"></i>حرف</span>' : sub;
    out.push(`<section class="sec ${cls}"><h2><span class="num">${AR(n)}</span><span class="t">${t}</span>${s ? `<small>${s}</small>` : ''}</h2>${body}</section>`);
  };
  out.push(`<header class="cover"><div class="top"><span class="book">${BKC.name} · ${esc(P.part)}</span><span class="no">${esc(P.label)}</span></div>
    <h1>${esc(P.title)}</h1>${solved ? '<span class="solved">نسخة محلولة</span>' : ''}
    ${P.goals.length ? `<div class="goals"><b>في هذا الدرس:</b>${P.goals.map((g) => `<span>${esc(g)}</span>`).join('')}</div>` : ''}
    <div class="meta"><span>الاسم:</span><span>الصف:</span><span>التاريخ:</span></div></header>`);

  sectionList(P).forEach((key, i) => {
    const n = i + 1;
    if (key === 'matn' && P.ayat.length) sec(n, key, `<div class="matn ayat">${P.ayat.map((sp) => { const a = ayah(sp.ref, sp.words); return `<span class="q">${a.text} ﴿${AR(sp.ref.split(':')[1])}﴾</span>`; }).join(' ')}</div>`, 'keep');
    else if (key === 'matn') sec(n, key, P.nazm ? `<div class="matn nazm">${P.nazm.map((b, j) => `<div class="bt"><i>${AR(P.nazmFrom + j)}</i><span>${esc(b[0])}</span><span>${esc(b[1])}</span></div>`).join('')}</div>`
      + (P.nazmNotes.length ? `<div class="hm">${P.nazmNotes.map((x) => `<p>(${AR(x.b)}) ${esc(x.t)}</p>`).join('')}</div>` : '')
      : `<div class="matn">${P.matn.map((p) => `<p>${md(p).replace(/\n/g, "<br>")}</p>`).join('')}${P.hawamish.length ? `<div class="hw">${P.hawamish.map((h) => `<p>${esc(h)}</p>`).join('')}</div>` : ''}</div>`, P.matn.join('').length > 2100 ? '' : 'keep'); // المتن الطويل ينقسم على صفحتين بدل ترك الأولى فارغة
    if (key === 'sum') sec(n, key, P.sections.map((s) => {
      let h = `<div class="blk"><h3>${esc(s.title)}</h3>`;
      if (s.lead) h += `<p class="lead">${md(s.lead)}</p>`;
      if (s.def) h += `<div class="def">${md(s.def)}</div>`;
      if (s.cards) h += `<div class="cards" style="--n:${colsOf(s)}">${s.cards.map((c, j) =>
        `<div class="card" style="--k:${c.color ? '#' + c.color : colOf(s, j)}"><b>${esc(c.h)}</b><p>${md(c.p)}</p>${c.ex ? `<span>${esc(c.ex)}</span>` : ''}</div>`).join('')}</div>`;
      if (s.checks) h += `<div class="check">${s.checks.map((c) => `<span class="${c.ok ? 'ok' : 'no'}">${c.ok ? '✓' : '✗'} ${esc(c.s)} <small>(${esc(c.why)})</small></span>`).join('')}</div>`;
      if (s.rows) h += `<div class="rows${s.madhab ? ' mz' : ''}">${s.rows.map((r, j) => `<div class="row" style="--k:${rowCol(s, r, j)}"><b>${esc(r.h)}</b><p>${md(r.p)}</p></div>`).join('')}</div>`;
      if (s.groups) h += `<div class="groups">${s.groups.map((g, j) => `<div class="grp" style="--k:${[KCOL.n, KCOL.v, KCOL.h][j % 3]}"><div class="gh">${esc(g.h)}<span>${g.n}</span></div><ul>${g.items.map((it) =>
        `<li><b>${esc(it[0])}</b><span>${esc(it[1])}</span></li>`).join('')}</ul></div>`).join('')}</div>`;
      const notes = notesOf(s);
      if (notes.length) h += `<div class="alert"><b class="tag">${esc(s.noteTitle || 'انتبه')}</b><div>${notes.map((x) => `<p>${md(x)}</p>`).join('')}</div></div>`;
      return h + '</div>';
    }).join(''));
    if (key === 'ex') sec(n, key, `<div class="exs">${P.examples.map((e) => {
      let head;
      if (e.quran) { const a = ayah(e.quran, e.words); head = `<span class="q">﴿${a.text}﴾</span><span class="ref">[${a.label}]</span>`; }
      else if (e.hadith) head = `<span class="hd">${HLEAD}«${esc(e.hadith)}»</span><span class="ref">${esc(e.src)}</span>`;
      else head = `<span class="bayt"><span>${esc(e.poem[0])}</span><span>${esc(e.poem[1])}</span></span><span class="ref">${esc(e.poet)}</span>`;
      if (!e.rows) return `<div class="ex"><div class="why">${esc(e.shahid)}</div>${head}<p class="dl"><b>${BKC.noteLbl || 'وجه الدلالة'}:</b> ${md(e.note)}</p></div>`;
      return `<div class="ex">${e.tag ? `<div class="why">${esc(e.tag)}</div>` : e.shahid ? `<div class="why">الشاهد: ${esc(e.shahid)}</div>` : ''}${head}<div class="words">${e.rows.map((r) =>
        `<span class="w w${KIND(r[1])}"><b>${esc(r[0])}</b><small>${esc(r[1])}</small></span>`).join('')}</div>
        <div class="irb">${e.rows.map((r) => `<p><b>${esc(r[0])}:</b> ${/^(muharrar|majalis)/.test(BKC.lessons) ? `<i>${esc(r[1])}</i>؛ ` : ''}${md(r[2])}</p>`).join('')}</div>${e.note && /^(muharrar|majalis)/.test(BKC.lessons) ? `<p class="dl"><b>${BKC.noteLbl}:</b> ${md(e.note)}</p>` : ''}</div>`;
    }).join('')}</div>`);
    if (key === 'masail') sec(n, key, `<div class="exs">${P.masail.map((m, j) => {
      if (m.cols) return `<div class="ms"><p class="mq"><span class="mn">مسألة ${AR(j + 1)}</span>${md(m.q)}</p><table class="mt"><thead><tr>${m.cols.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${m.rows.concat(m.total ? [m.total] : []).map((r, k) =>
        `<tr${m.total && k === m.rows.length ? ' class="tot"' : ''}>${r.map((c, i) => i === 0 ? `<td class="mh">${esc(String(c))}</td>` : `<td${/البيان|التعليل|السبب|الحكم/.test(m.cols[i]) ? '' : ' class="num"'}>${md(String(c))}</td>`).join('')}</tr>`).join('')}</tbody></table>${m.note ? `<p class="mnote">${md(m.note)}</p>` : ''}</div>`;
      const isM = !m.heirs, rows = m.heirs || m.madhab;
      return `<div class="ms"><p class="mq"><span class="mn">${BKC.masalaLbl || 'مثال'} ${AR(j + 1)}</span>${md(m.q)}</p><table class="mt"><thead><tr>${(isM ? ['المذهب', 'الحكم'] : ['الوارث', 'الحكم', 'التعليل']).map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) =>
        isM ? `<tr><td class="mh" style="--k:${MADHAB[r[0]] || '#0a6e4b'}">${esc(r[0])}</td><td>${md(r[1])}</td></tr>`
          : `<tr><td class="mh">${esc(r[0])}</td><td class="${/^لا/.test(r[1]) ? 'no' : 'ok'}">${esc(r[1])}</td><td>${md(r[2])}</td></tr>`).join('')}</tbody></table>${m.note ? `<p class="mnote">${md(m.note)}</p>` : ''}</div>`;
    }).join('')}</div>`);
    if (key === 'map') sec(n, key, P.maps.map((M) => `<div class="map"><div class="root">${esc(M.t)}</div><div class="br" style="--n:${M.c.length}">${M.c.map((b, j) =>
      `<div class="b" style="--c:${BRANCH[j % BRANCH.length]}"><b>${esc(b.t)}</b>${b.c.map((l) => `<span>${esc(l.t)}${l.d ? `<small>${esc(l.d)}</small>` : ''}</span>`).join('')}</div>`).join('')}</div></div>`).join(''), 'keep');
    if (key === 'quiz') sec(n, key, `<div class="quiz">${P.quiz.map((q, k) => quizHtml(q, k, solved)).join('')}</div>`);
  });
  // الدعاء الختامي داخل آخر سؤال (وهو لا ينقسم) حتى لا ينفرد بصفحة
  const foot = '<div class="foot">نسأل اللهَ أن يجعله خالصًا لوجهه الكريم</div>', QEND = '</div></div></section>', last = out.length - 1;
  if (out[last].includes('class="quiz"') && out[last].endsWith(QEND)) out[last] = out[last].slice(0, -QEND.length) + foot + QEND;
  else out.push(foot);
  return out.join('');
}
const htmlPage = (b, css = '') => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>${FONTS}${CSS}${css}</style></head><body>${b}</body></html>`;
const html = (P, solved) => htmlPage(htmlBody(P, solved));

function quizHtml(q, k, solved) {
  const ay = (spec) => { const a = ayah(spec.ref, spec.words); return `<div class="qa"><span class="q">﴿${a.text}﴾</span><span class="ref">[${a.label}]</span></div>`; };
  const A = (s) => (solved ? `<span class="ans">${s}</span>` : '');
  let qt = q.q, b = q.ayah && q.type !== 'irab' ? ay(q.ayah) : '';
  if (q.type === 'mcq') {
    b += `<div class="opts">${q.opts.map((o, i) => `<span class="${solved && i === q.a ? 'right' : ''}"><i>${solved && i === q.a ? '✓' : LETTERS[i]}</i>${esc(o)}</span>`).join('')}</div>`;
    if (solved && q.why) b += `<p class="ansline">${A(esc(q.why))}</p>`;
  } else if (q.type === 'tf') {
    qt = 'ضع علامة (✓) أمام العبارة الصحيحة، وعلامة (✗) أمام الخاطئة، وصحّح الخطأ:';
    b += `<ul class="tf">${q.items.map((it) => `<li><span class="par">(${solved ? `<span class="ans">${it.ok ? '✓' : '✗'}</span>` : '&emsp;&ensp;'})</span><div>${md(it.s)}${solved && !it.ok ? `<br>${A('التصويب: ' + md(it.fix))}` : ''}</div></li>`).join('')}</ul>`;
  } else if (q.type === 'slots') {
    qt = qt.replace(/\s*\(اضغط[^)]*\)/, '');
    b += `<div class="slots${wideSlots(q) ? ' one' : ''}">${q.slots.map((s) => `<div class="slot"><b>${esc(s.label)}:</b><span class="line">${A(esc(s.a))}</span></div>`).join('')}</div>`;
  } else if (q.type === 'sort') {
    b += `<table class="sort"><thead><tr><th>الكلمة</th><th>اسم</th><th>فعل</th><th>حرف</th><th>العلامة</th></tr></thead><tbody>${q.words.map((w) =>
      `<tr><td class="sw">${esc(w[0])}</td>${[0, 1, 2].map((c) => `<td>${solved && w[1] === c ? A('✓') : ''}</td>`).join('')}<td class="l">${A(esc(w[2]))}</td></tr>`).join('')}</tbody></table>`;
  } else if (q.type === 'irab') {
    const items = q.items || [{ ayah: q.ayah, ask: '', a: q.a }];
    b = items.map((it) => `${it.ayah ? ay(it.ayah) : ''}${it.ask ? `<div class="ask">${esc(it.ask)}:</div>` : ''}${solved
      ? `<div class="ansbox">${md(it.a)}</div>` : '<div class="lines"><span></span><span></span><span></span></div>'}`).join('');
  }
  return `<div class="qq"><p class="qt"><span class="qn">${AR(k + 1)}</span><span>${md(qt)}</span></p>${b}</div>`;
}

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
@page{size:A4;margin:12mm 13mm 14mm}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:Tajawal;font-size:11.2pt;line-height:1.7;color:#1f2a24;direction:rtl}
b{font-weight:800}
.keep,.qq,.card,.row,.grp,.alert,.def,li,.irb p{break-inside:avoid}
.cover{background:#eef7f2;border:1.5px solid #bfe0cf;border-radius:5mm;padding:5mm 7mm;margin-bottom:6mm;position:relative;overflow:hidden}
.cover::after{content:'';position:absolute;left:-14mm;bottom:-14mm;width:42mm;height:42mm;border-radius:50%;border:7mm solid rgba(233,180,76,.25)}
.cover .top{display:flex;justify-content:space-between;font-size:9.5pt;font-weight:700;color:#3d7a5e}
.cover .no{background:#0a6e4b;color:#fff;border-radius:10mm;padding:0 4mm}
.cover h1{font-family:Ruqaa;font-weight:400;font-size:32pt;line-height:1.5;color:#0a5a3e}
.solved{display:inline-block;background:${ANS};color:#fff;font-weight:800;border-radius:10mm;padding:0 4mm;font-size:9.5pt;margin-bottom:1mm}
.goals{display:flex;flex-wrap:wrap;gap:1.5mm 2mm;align-items:center;font-size:9.5pt;color:#24453a}
.goals span{background:#fff;border:1px solid #cfe3d8;border-radius:10mm;padding:0 3mm}.goals span::before{content:'◆ ';color:#d9a23c}
.meta{display:flex;gap:8mm;margin-top:3mm;font-size:9.5pt;color:#24453a}.meta span{flex:1;border-bottom:1px solid #9cc7b2}
.sec{margin-bottom:6mm}
.sec>h2{display:flex;align-items:center;gap:2.5mm;margin-bottom:3mm;break-after:avoid}
.sec>h2 .num{width:9mm;height:9mm;border-radius:50%;display:grid;place-items:center;background:#e9b44c;color:#053524;font-weight:800;font-size:12pt}
.sec>h2 .t{font-family:Ruqaa;font-weight:400;font-size:19pt;color:#0a5a3e}
.sec>h2 small{margin-inline-start:auto;font-size:9pt;color:#5f6f66;font-weight:700}
.lg{display:flex;gap:2mm;align-items:center}.lg i{width:3mm;height:3mm;border-radius:1mm;background:var(--k);display:inline-block}
.wn{--k:${KCOL.n}}.wv{--k:${KCOL.v}}.wh{--k:${KCOL.h}}
.matn{font-family:Amiri;font-size:14pt;line-height:2.05;background:#fffaf0;border:1px solid #ecdcb0;border-right:4px solid #b8862b;border-radius:3mm;padding:3mm 6mm}
.matn p+p{margin-top:1mm}.matn b{color:#0a6e4b}
.hw{font-family:Tajawal;font-size:9pt;line-height:1.5;color:#5f6f66;border-top:1px solid #e9b44c;margin-top:2mm;padding-top:1mm;width:100%}.hw p{margin:0}
.blk{margin-bottom:4.5mm}
h3{font-size:12.5pt;color:#0a6e4b;margin-bottom:2mm;break-after:avoid}
h3::before{content:'';display:inline-block;width:2.5mm;height:2.5mm;border-radius:50%;background:#e9b44c;margin-inline-end:2mm}
.lead{margin-bottom:2mm}
.def{background:#eef7f2;border:1.5px solid #cfe3d8;border-radius:3mm;padding:2.5mm 5mm;text-align:center;font-family:Amiri;font-size:14.5pt;margin-bottom:2.5mm}
.def b{color:#0a5a3e}
.cards{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:2.5mm}
.card{border-radius:3mm;padding:2.2mm 3.2mm;border-top:3.5px solid var(--k);background:color-mix(in srgb,var(--k) 7%,#fff);line-height:1.6}
.card>b{color:var(--k);font-size:12pt}.card p{font-size:10.2pt}.card>span{display:block;font-family:Amiri;font-weight:700;font-size:12pt;margin-top:.5mm}
.check{display:flex;justify-content:center;gap:3mm;flex-wrap:wrap;margin-top:2.5mm}
.check span{border-radius:10mm;padding:.3mm 4mm;font-weight:700;font-size:10.2pt}.check small{font-weight:400;font-size:9pt}
.check .ok{background:#e3f4ea;color:#1e8e4f}.check .no{background:#fbe9e7;color:#c0392b}
.rows{border:1.5px solid #e2e8e5;border-radius:3mm;padding:1mm 3.5mm}
.row{display:grid;grid-template-columns:32mm 1fr;gap:3mm;padding:1.3mm 0;border-bottom:1px dashed #dde5e1;font-size:10.4pt}
.row:last-child{border:0}.row>b{color:var(--k)}
.groups{display:grid;grid-template-columns:1.25fr 1fr;gap:3mm}
.grp{border:1.5px solid var(--k);border-radius:3mm;overflow:hidden}.grp:nth-child(3){grid-column:1/-1}
.gh{background:var(--k);color:#fff;font-weight:800;padding:.8mm 3.5mm;display:flex;justify-content:space-between}
.gh span{background:#fff;color:var(--k);border-radius:50%;width:6mm;height:6mm;display:grid;place-items:center;font-size:9.5pt;margin-top:.5mm}
.grp ul{list-style:none;padding:1mm 3.5mm}
.grp li{display:flex;justify-content:space-between;gap:3mm;padding:.8mm 0;border-bottom:1px dashed #dde5e1;font-size:10.2pt}
.grp li:last-child{border:0}.grp li b{color:var(--k);white-space:nowrap}.grp li span{font-family:Amiri;font-weight:700;text-align:left}
.alert{margin-top:2.5mm;background:#fdf3dc;border-radius:3mm;padding:2mm 4mm;display:flex;gap:3mm;align-items:flex-start;font-size:10.3pt}
.alert .tag{background:#c0392b;color:#fff;border-radius:2mm;padding:0 2.5mm;font-size:9.5pt;flex:none;margin-top:.8mm}
.exs{display:grid;gap:3mm}
.ex{border:1.5px solid #e2e8e5;border-radius:3.5mm;padding:2.5mm 4mm;display:flex;flex-direction:column;align-items:center;text-align:center;break-inside:avoid}
.why{align-self:flex-start;font-size:9pt;font-weight:800;color:#0a6e4b;background:#eef7f2;border-radius:10mm;padding:0 3mm}
.q{font-family:Hafs;font-size:18pt;line-height:1.9;color:#053524}
.hd{font-family:Amiri;font-weight:700;font-size:15pt;color:#053524}
.bayt{display:grid;grid-template-columns:1fr 1fr;gap:10mm;font-family:Amiri;font-weight:700;font-size:14pt;color:#053524;width:100%}
.bayt span:first-child{text-align:right}.bayt span:last-child{text-align:left}
.ref{font-size:8.5pt;color:#a8741a;font-weight:700}
.words{display:flex;flex-wrap:wrap;justify-content:center;gap:1.5mm;margin-top:2mm}
.w{display:flex;flex-direction:column;align-items:center;border-radius:2.5mm;padding:.3mm 2.5mm;background:color-mix(in srgb,var(--k) 9%,#fff);border-bottom:2.5px solid var(--k);line-height:1.4}
.w b{font-family:Amiri;font-size:13pt;color:var(--k)}.w small{font-size:8.3pt;color:#40514a;font-weight:700}
.irb{width:100%;text-align:right;margin-top:2mm;border-top:1px dashed #dde5e1;padding-top:1.5mm;font-size:9.6pt;line-height:1.6;columns:2;column-gap:6mm;column-rule:1px solid #eef1ef}
.irb b{font-family:Amiri;font-size:11pt;color:#053524}
.map+.map{margin-top:5mm}
.map{border:1.5px solid #e2e8e5;border-radius:4mm;padding:4mm}
.map .root{width:max-content;margin:0 auto 3mm;background:#0a6e4b;color:#fff;font-family:Ruqaa;font-size:18pt;padding:0 9mm;border-radius:10mm}
.map .br{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:2mm}
.map .b{display:flex;flex-direction:column;gap:1mm;text-align:center}
.map .b>b{background:var(--c);color:#fff;border-radius:2mm;padding:.5mm;font-size:10.5pt}
.map .b span{border:1.3px solid color-mix(in srgb,var(--c) 45%,#fff);border-radius:2mm;font-size:9.5pt;font-weight:700;padding:.3mm 1mm;line-height:1.4}
.map .b span small{display:block;font-size:8pt;font-weight:400;color:#5f6f66;line-height:1.3}
.quiz{display:grid;gap:4.5mm}
.qt{font-weight:800;display:flex;gap:2mm;align-items:flex-start;margin-bottom:1.5mm}
.qn{width:7mm;height:7mm;border-radius:2mm;background:#0a6e4b;color:#fff;display:grid;place-items:center;font-size:10pt;flex:none;margin-top:.5mm}
.qa{display:flex;flex-direction:column;align-items:center;margin-bottom:1mm}
.opts{display:grid;grid-template-columns:1fr 1fr;gap:1.5mm 4mm;padding-right:9mm}
.opts span{display:flex;gap:2mm;align-items:center;border:1.3px solid #cfe3d8;border-radius:10mm;padding:.3mm 4mm .3mm 1.5mm}
.opts i{font-style:normal;width:5.5mm;height:5.5mm;border-radius:50%;border:1.3px solid #0a6e4b;display:grid;place-items:center;font-size:8.5pt;font-weight:800;color:#0a6e4b;flex:none}
.opts .right{border-color:${ANS};background:#fdecea;color:${ANS};font-weight:800}.opts .right i{background:${ANS};border-color:${ANS};color:#fff}
.ans{color:${ANS};font-weight:700}
.ansline{padding-right:9mm;margin-top:1mm;font-size:10pt}
.tf{list-style:none;padding-right:9mm;display:grid;gap:1mm}.tf li{display:flex;gap:2mm}.par{font-weight:800;flex:none;white-space:nowrap}
.slots{display:grid;grid-template-columns:1fr 1fr;gap:2mm 6mm;padding-right:9mm}
.slots.one{grid-template-columns:1fr}
.slot{display:flex;gap:2mm;align-items:flex-end}.slot b{white-space:nowrap}
.slot .line{flex:1;border-bottom:1px dashed #9aa;min-height:6.5mm}
table.sort{width:calc(100% - 9mm);margin-right:9mm;border-collapse:collapse;font-size:10.5pt}
.sort th{background:#eef7f2;color:#053524;padding:1mm}.sort td{border:1px solid #cfe3d8;height:8mm;text-align:center}
.sort th:nth-child(n+2):nth-child(-n+4),.sort td:nth-child(n+2):nth-child(-n+4){width:14mm}
.sort td.sw{font-family:Amiri;font-weight:700;font-size:13pt;width:26mm}
.ask{font-weight:700;padding-right:9mm}
.lines{padding-right:9mm}.lines span{display:block;border-bottom:1px dashed #9aa;height:8mm}
.ansbox{margin-right:9mm;color:${ANS};border:1.3px dashed #e8b4ad;border-radius:2mm;padding:1.5mm 3mm;font-size:10.3pt}.ansbox b{color:${ANS}}
.nazm{padding:2mm 5mm}.nazm .bt{display:grid;grid-template-columns:7mm 1fr 1fr;gap:4mm;align-items:center;border-bottom:1px dashed #eadfbe;padding:.6mm 0;font-weight:700;color:#053524}
.nazm .bt:last-child{border:0}.nazm .bt i{font-style:normal;font-family:Tajawal;font-size:8.5pt;color:#a8741a;background:#fff2c8;border-radius:50%;width:6mm;height:6mm;display:grid;place-items:center}
.nazm .bt span{text-align:center}
.hm{border-top:1px solid #d9c48f;margin:1.5mm 5mm 0;padding-top:1mm;font-size:8.5pt;color:#6b5b3e;width:60%}.hm p{margin:.3mm 0}
.rows.mz .row>b{background:var(--k);color:#fff;border-radius:2mm;text-align:center;align-self:start;padding:.3mm 0}
.dl{width:100%;text-align:right;margin-top:2mm;border-top:1px dashed #dde5e1;padding-top:1.5mm;font-size:10.3pt}.dl b{color:#a8741a}
.ms{border:1.5px solid #e2e8e5;border-radius:3.5mm;padding:2.5mm 3.5mm;break-inside:avoid}
.mq{font-weight:700;background:#fff7e0;border-radius:2mm;padding:1.5mm 3mm;margin-bottom:2mm}.mq b{color:#0a6e4b}
.mn{background:#0a6e4b;color:#fff;border-radius:10mm;padding:0 3mm;font-size:9pt;margin-inline-end:2mm}
table.mt{width:100%;border-collapse:collapse;font-size:10.2pt}.mt th{background:#eef7f2;color:#053524;padding:1mm 2mm;text-align:right}
.mt td{border-bottom:1px solid #eef1ef;padding:1mm 2mm;vertical-align:top}.mt td.mh{font-weight:800;color:#053524;white-space:nowrap;width:28mm}
.mt td.num{text-align:center;font-family:Amiri,serif;font-weight:700;font-size:11.5pt;color:#0a6e4b}.mt tr.tot td{background:#fff2c8;color:#a8741a;font-weight:800}.mt td.mh[style]{color:#fff;background:var(--k);border-radius:1.5mm;text-align:center}
.mt td.ok{color:#1e8e4f;font-weight:800;white-space:nowrap}.mt td.no{color:#c0392b;font-weight:800;white-space:nowrap}
.mnote{margin-top:1.5mm;font-size:9.6pt;color:#5f6f66}
.foot{text-align:center;color:#a8741a;font-family:Amiri;font-weight:700;margin-top:6mm;break-before:avoid}
`;

// ======================= DOCX =======================
const T = (c) => c.replace('#', '');
const tint = (hex, a) => { const n = parseInt(T(hex), 16); const f = (v) => Math.round(v * a + 255 * (1 - a)); return [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join(''); };
const FN = { body: 'Tajawal', amiri: 'Amiri', ruqaa: 'Aref Ruqaa' };
const W = 10200; // عرض المحتوى DXA
const NOB = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const NOBORDERS = { top: NOB, bottom: NOB, left: NOB, right: NOB, insideHorizontal: NOB, insideVertical: NOB };
// كل كلمة قرآنية داخل الكلام قطعة مستقلة بخط أميري المضمَّن، وإلا تقطعت حروفها (Tajawal بلا علامات الرسم العثماني)
const { splitQuran } = require('../site/src/arabic.js');
const R = (text, o = {}) => splitQuran(String(text)).map((x) => R1(x.t, x.q ? { ...o, font: FN.amiri } : o));
const R1 = (text, o = {}) => new D.TextRun({
  text, rightToLeft: true, font: { ascii: o.font || FN.body, hAnsi: o.font || FN.body, cs: o.font || FN.body },
  size: (o.size || 11) * 2, sizeComplexScript: (o.size || 11) * 2, bold: !!o.bold, boldComplexScript: !!o.bold,
  color: T(o.color || '#1f2a24'), shading: o.bg ? { type: D.ShadingType.CLEAR, fill: T(o.bg), color: 'auto' } : undefined, break: o.br,
});
// **غامق** و\n
const MR = (s, o = {}, boldColor) => {
  const out = [];
  String(s).split('\n').forEach((line, li) => {
    line.split(/\*\*(.+?)\*\*/).forEach((part, i) => {
      if (!part) return;
      out.push(R(part, i % 2 ? { ...o, bold: true, color: boldColor || o.color } : o));
    });
    if (li < String(s).split('\n').length - 1) out.push(new D.TextRun({ break: 1 }));
  });
  return out;
};
const Pp = (children, o = {}) => new D.Paragraph({
  bidirectional: true, children: children.flat(Infinity), alignment: o.center ? D.AlignmentType.CENTER : o.both ? D.AlignmentType.BOTH : undefined,
  spacing: { before: o.before || 0, after: o.after ?? 80, line: o.line || 300, lineRule: D.LineRuleType.AUTO }, keepNext: o.keepNext, keepLines: true,
  border: o.border, indent: o.indent, shading: o.bg ? { type: D.ShadingType.CLEAR, fill: T(o.bg), color: 'auto' } : undefined,
});
const B = (color, size = 8, style = D.BorderStyle.SINGLE) => ({ style, size, color: T(color) });
const cell = (children, o = {}) => new D.TableCell({
  children, width: { size: o.w, type: D.WidthType.DXA }, columnSpan: o.span,
  shading: o.bg ? { type: D.ShadingType.CLEAR, fill: T(o.bg), color: 'auto' } : undefined,
  borders: o.borders || { top: NOB, bottom: NOB, left: NOB, right: NOB },
  margins: { top: o.mt ?? 80, bottom: o.mb ?? 80, left: o.ml ?? 140, right: o.mr ?? 140 }, verticalAlign: o.valign,
});
const table = (rows, widths, o = {}) => new D.Table({
  rows, columnWidths: widths, width: { size: widths.reduce((a, b) => a + b, 0), type: D.WidthType.DXA }, visuallyRightToLeft: true,
  borders: o.borders || NOBORDERS, alignment: o.center ? D.AlignmentType.CENTER : undefined, layout: D.TableLayoutType.FIXED,
});
const box = (children, o = {}) => table([new D.TableRow({ cantSplit: o.cantSplit, children: [cell(children, { w: o.w || W, bg: o.bg, borders: o.borders, mt: o.mt ?? 120, mb: o.mb ?? 120, ml: 220, mr: 220 })] })], [o.w || W], { center: o.center });
const gap = (h = 120) => Pp([], { after: 0, line: h });
const split = (n, cols) => { const w = Math.floor(W / cols); return Array(cols).fill(w).map((v, i) => (i === cols - 1 ? W - w * (cols - 1) : v)); };

function docxBody(P, solved, img) {
  const body = [];
  const ansO = { color: ANS, bold: true };
  // الغلاف
  body.push(box([
    Pp([R(`${BKC.name} · ${P.part}`, { size: 9.5, bold: true, color: '#3d7a5e' }), R('     '), R(` ${P.label} `, { size: 9.5, bold: true, color: '#ffffff', bg: '#0a6e4b' })], { after: 0 }),
    Pp([R(P.title, { font: FN.ruqaa, size: 30, color: '#0a5a3e' })], { after: 40, line: 360 }),
    ...(solved ? [Pp([R(' نسخة محلولة ', { size: 9.5, bold: true, color: '#ffffff', bg: ANS })], { after: 60 })] : []),
    ...(P.goals.length ? [Pp([R('في هذا الدرس: ', { size: 9.5, bold: true, color: '#24453a' }), ...P.goals.flatMap((g, i) => [R(i ? '   ◆ ' : '◆ ', { size: 9.5, color: '#d9a23c' }), R(g, { size: 9.5, color: '#24453a' })])], { after: 80 })] : []),
    Pp([R('الاسم: ............................................      الصف: ....................      التاريخ: ....................', { size: 9.5, color: '#24453a' })], { after: 0, before: 60 }),
  ], { bg: '#eef7f2', borders: { top: B('#bfe0cf', 12), bottom: B('#bfe0cf', 12), left: B('#bfe0cf', 12), right: B('#bfe0cf', 12) } }));
  body.push(gap(200));

  const head = (n, key) => {
    const [t, sub] = SEC[key];
    body.push(Pp([R(` ${AR(n)} `, { bold: true, size: 13, bg: '#e9b44c', color: '#053524' }), R('  '), R(t, { font: FN.ruqaa, size: 19, color: '#0a5a3e' }),
      ...(sub ? [R('     ' + sub, { size: 9, bold: true, color: '#5f6f66' })] : []),
      ...(key === 'ex' && P.legend ? [R('     ■ ', { color: KCOL.n, size: 9 }), R('اسم ', { size: 9 }), R('■ ', { color: KCOL.v, size: 9 }), R('فعل ', { size: 9 }), R('■ ', { color: KCOL.h, size: 9 }), R('حرف', { size: 9 })] : [])],
    { keepNext: true, before: 120, after: 120, border: { bottom: B('#e9b44c', 6) } }));
  };
  const ayahP = (spec, size = 18) => {
    const a = ayah(spec.ref, spec.words), im = img[`${spec.ref}|${spec.words || ''}${spec.n ? '|n' : ''}`];
    const k = Math.min(1, 640 / im.w); // عرض أقصى ~ ١٧ سم
    return [Pp([new D.ImageRun({ type: 'png', data: im.data, transformation: { width: Math.round(im.w * k), height: Math.round(im.h * k) }, altText: { title: 'آية', description: a.text, name: 'ayah' } })], { center: true, after: spec.n ? 40 : 0, keepNext: !spec.n }),
      ...(spec.n ? [] : [Pp([R(`[${a.label}]`, { size: 8.5, bold: true, color: '#a8741a' })], { center: true, after: 80, keepNext: true })])];
  };

  sectionList(P).forEach((key, i) => {
    head(i + 1, key);
    if (key === 'map') body.push(Pp([], { after: 0, line: 60, keepNext: true }));
    if (key === 'matn' && P.nazm) {
      const ws = [600, Math.floor((W - 1040) / 2), W - 1040 - Math.floor((W - 1040) / 2)];
      body.push(table(P.nazm.map((b, j) => new D.TableRow({ cantSplit: true, children: [
        cell([Pp([R(AR(P.nazmFrom + j), { bold: true, size: 9, color: '#a8741a' })], { center: true, after: 0 })], { w: ws[0], mt: 30, mb: 30 }),
        ...[0, 1].map((c) => cell([Pp([R(b[c], { font: FN.amiri, bold: true, size: 13.5, color: '#053524' })], { center: true, after: 0 })], { w: ws[c + 1], mt: 30, mb: 30 })),
      ] })), ws, { borders: { ...NOBORDERS, top: B('#ecdcb0', 8), bottom: B('#ecdcb0', 8), left: B('#ecdcb0', 8), right: B('#b8862b', 30), insideHorizontal: B('#eadfbe', 4, D.BorderStyle.DASHED) } }));
      P.nazmNotes.forEach((x, k) => body.push(Pp([R(`(${AR(x.b)}) ${x.t}`, { size: 8.5, color: '#6b5b3e' })], { after: 0, before: k ? 0 : 60 })));
      body.push(gap());
    } else if (key === 'matn' && P.ayat.length) {
      P.ayat.forEach((sp) => body.push(...ayahP({ ref: sp.ref, words: sp.words, n: 1 })));
      body.push(gap());
    } else if (key === 'matn') {
      body.push(box([...P.matn.map((p) => Pp(MR(p, { font: FN.amiri, size: 14 }, '#0a6e4b'), { both: true, after: 60, line: 400 })),
        ...P.hawamish.map((h) => Pp([R(h, { size: 9, color: '#5f6f66' })], { after: 0 }))],
        { bg: '#fffaf0', borders: { top: B('#ecdcb0'), bottom: B('#ecdcb0'), left: B('#ecdcb0'), right: B('#b8862b', 30) } }));
      body.push(gap());
    }
    if (key === 'sum') P.sections.forEach((s) => {
      body.push(Pp([R('● ', { color: '#e9b44c', size: 10 }), R(s.title, { bold: true, size: 12.5, color: '#0a6e4b' })], { keepNext: true, before: 120, after: 60 }));
      if (s.lead) body.push(Pp(MR(s.lead, { size: 11 }), { keepNext: true }));
      if (s.def) { body.push(box(s.def.split('\n').map((l) => Pp(MR(l, { font: FN.amiri, size: 14 }, '#0a5a3e'), { center: true, after: 0, line: 360 })), { bg: '#eef7f2', borders: { top: B('#cfe3d8', 10), bottom: B('#cfe3d8', 10), left: B('#cfe3d8', 10), right: B('#cfe3d8', 10) } })); body.push(gap(80)); }
      if (s.cards) {
        const cols = colsOf(s), ws = split(W, cols), rows = [];
        for (let r = 0; r < s.cards.length; r += cols) {
          const cells = [];
          for (let c = 0; c < cols; c++) {
            const cd = s.cards[r + c], k = cd ? (cd.color ? '#' + cd.color : colOf(s, r + c)) : '#ffffff';
            cells.push(cell(cd ? [Pp([R(cd.h, { bold: true, size: 12, color: k })], { after: 20 }), Pp(MR(cd.p, { size: 10.2 }), { after: cd.ex ? 20 : 0, line: 276 }),
              ...(cd.ex ? [Pp([R(cd.ex, { font: FN.amiri, bold: true, size: 12 })], { after: 0 })] : [])] : [Pp([])],
            { w: ws[c], bg: cd ? tint(k, 0.07) : undefined, borders: cd ? { top: B(k, 24), bottom: B('#ffffff', 24), left: B('#ffffff', 24), right: B('#ffffff', 24) } : undefined }));
          }
          rows.push(new D.TableRow({ cantSplit: true, children: cells }));
        }
        body.push(table(rows, ws)); body.push(gap(60));
      }
      if (s.checks) body.push(Pp(s.checks.flatMap((c) => [R(`  ${c.ok ? '✓' : '✗'} ${c.s} `, { bold: true, size: 10.2, color: c.ok ? '#1e8e4f' : '#c0392b', bg: c.ok ? '#e3f4ea' : '#fbe9e7' }), R(`(${c.why})    `, { size: 9, color: '#5f6f66' })]), { center: true, after: 120 }));
      if (s.rows) {
        const ws = [2300, W - 2300];
        body.push(table(s.rows.map((r, j) => new D.TableRow({ cantSplit: true, children: [
          cell([Pp([R(r.h, { bold: true, color: s.madhab ? '#ffffff' : colOf(s, j), size: 10.6 })], { after: 0, center: !!s.madhab })], { w: ws[0], bg: s.madhab ? rowCol(s, r, j) : undefined, borders: { bottom: B('#dde5e1', 4, D.BorderStyle.DASHED), top: NOB, left: NOB, right: NOB } }),
          cell([Pp(MR(r.p, { size: 10.4 }), { after: 0, line: 276 })], { w: ws[1], borders: { bottom: B('#dde5e1', 4, D.BorderStyle.DASHED), top: NOB, left: NOB, right: NOB } }),
        ] })), ws, { borders: { ...NOBORDERS, top: B('#e2e8e5', 10), bottom: B('#e2e8e5', 10), left: B('#e2e8e5', 10), right: B('#e2e8e5', 10) } }));
        body.push(gap(60));
      }
      if (s.groups) s.groups.forEach((g, j) => {
        const k = [KCOL.n, KCOL.v, KCOL.h][j % 3], ws = [2600, W - 2600], bd = B(k, 10);
        body.push(table([
          new D.TableRow({ cantSplit: true, children: [cell([Pp([R(`${g.h}  (${g.n})`, { bold: true, color: '#ffffff' })], { after: 0 })], { w: W, span: 2, bg: k, mt: 40, mb: 40 })] }),
          ...g.items.map((it) => new D.TableRow({ cantSplit: true, children: [
            cell([Pp([R(it[0], { bold: true, color: k, size: 10.4 })], { after: 0 })], { w: ws[0], mt: 40, mb: 40 }),
            cell([Pp([R(it[1], { font: FN.amiri, bold: true, size: 11 })], { after: 0 })], { w: ws[1], mt: 40, mb: 40 }),
          ] })),
        ], ws, { borders: { top: bd, bottom: bd, left: bd, right: bd, insideHorizontal: B('#dde5e1', 4, D.BorderStyle.DASHED), insideVertical: NOB } }));
        body.push(gap(80));
      });
      const notes = notesOf(s);
      if (notes.length) { body.push(box(notes.map((x, j) => Pp([...(j ? [] : [R(` ${s.noteTitle || 'انتبه'} `, { bold: true, size: 9.5, color: '#ffffff', bg: '#c0392b' }), R('  ')]), ...MR(x, { size: 10.3 })], { after: 20 })), { bg: '#fdf3dc', mt: 80, mb: 80 })); body.push(gap(60)); }
    });
    if (key === 'ex') P.examples.forEach((e) => {
      const kids = !(e.tag || e.shahid) ? [] : [Pp([R(` ${e.tag || ((e.rows ? 'الشاهد: ' : '') + e.shahid)} `, { bold: true, size: 9, color: '#0a6e4b', bg: '#eef7f2' })], { after: 40, keepNext: true })];
      if (e.quran) kids.push(...ayahP({ ref: e.quran, words: e.words }));
      else if (e.hadith) kids.push(Pp([R(`${HLEAD}«${e.hadith}»`, { font: FN.amiri, bold: true, size: 15, color: '#053524' })], { center: true, after: 0, keepNext: true }), Pp([R(e.src, { size: 8.5, bold: true, color: '#a8741a' })], { center: true, keepNext: true }));
      else kids.push(Pp([R(e.poem[0], { font: FN.amiri, bold: true, size: 14, color: '#053524' }), R('     ***     ', { color: '#b8862b', size: 10 }), R(e.poem[1], { font: FN.amiri, bold: true, size: 14, color: '#053524' })], { center: true, after: 0, keepNext: true }), Pp([R(e.poet, { size: 8.5, bold: true, color: '#a8741a' })], { center: true, keepNext: true }));
      if (!e.rows) {
        kids.push(Pp([R((BKC.noteLbl || 'وجه الدلالة') + ': ', { bold: true, color: '#a8741a', size: 10.5 }), ...MR(e.note, { size: 10.5 }, '#0a6e4b')], { after: 0, before: 60, border: { top: B('#dde5e1', 4, D.BorderStyle.DASHED) } }));
        body.push(box(kids, { borders: { top: B('#e2e8e5', 10), bottom: B('#e2e8e5', 10), left: B('#e2e8e5', 10), right: B('#e2e8e5', 10) } }));
        body.push(gap(100));
        return;
      }
      const cw = e.rows.map((r) => Math.max(900, Math.min(2600, 260 * Math.max(r[0].length, r[1].length * 0.75) + 300)));
      const tw = cw.reduce((a, b) => a + b, 0), sc = tw > W - 600 ? (W - 600) / tw : 1, ws = cw.map((v) => Math.round(v * sc));
      kids.push(table([new D.TableRow({ cantSplit: true, children: e.rows.map((r, j) => {
        const k = KCOL[KIND(r[1])];
        return cell([Pp([R(r[0], { font: FN.amiri, bold: true, size: 13, color: k })], { center: true, after: 0, line: 260 }), Pp([R(r[1], { size: 8.3, bold: true, color: '#40514a' })], { center: true, after: 0, line: 240 })],
          { w: ws[j], bg: tint(k, 0.09), borders: { bottom: B(k, 18), top: B('#ffffff', 18), left: B('#ffffff', 30), right: B('#ffffff', 30) }, mt: 20, mb: 20, ml: 60, mr: 60 });
      }) })], ws, { center: true }));
      kids.push(Pp([], { after: 40, line: 120, border: { bottom: B('#dde5e1', 4, D.BorderStyle.DASHED) } }));
      e.rows.forEach((r) => kids.push(Pp([R(r[0] + ': ', { font: FN.amiri, bold: true, size: 11, color: '#053524' }), ...MR(r[2], { size: 9.8 }, '#0a6e4b')], { after: 0, line: 270 })));
      body.push(box(kids, { cantSplit: false, borders: { top: B('#e2e8e5', 10), bottom: B('#e2e8e5', 10), left: B('#e2e8e5', 10), right: B('#e2e8e5', 10) } }));
      body.push(gap(100));
    });
    if (key === 'masail') P.masail.forEach((m, j) => {
      if (m.cols) {
        const txt = (h) => /البيان|التعليل|السبب|الحكم/.test(h);
        const nt = m.cols.filter(txt).length, base = m.cols.map((h, c) => (c === 0 ? 2100 : txt(h) ? 0 : 1250));
        const rest = W - base.reduce((a, b) => a + b, 0), ws = base.map((x) => x || Math.floor(rest / Math.max(1, nt)));
        if (!nt) ws[0] += rest;
        const bd = B('#e2e8e5', 6);
        body.push(Pp([R(` مسألة ${AR(j + 1)} `, { bold: true, size: 9.5, color: '#ffffff', bg: '#0a6e4b' }), R('  '), ...MR(m.q, { bold: true, size: 11 }, '#0a6e4b')], { keepNext: true, before: 120, after: 60, bg: '#fff7e0' }));
        const all = m.rows.concat(m.total ? [m.total] : []);
        body.push(table([
          new D.TableRow({ tableHeader: true, cantSplit: true, children: m.cols.map((h, c) => cell([Pp([R(h, { bold: true, color: '#053524', size: 10.5 })], { center: true, after: 0, keepNext: true })], { w: ws[c], bg: '#eef7f2', mt: 30, mb: 30 })) }),
          ...all.map((r, k) => { const tot = m.total && k === all.length - 1; return new D.TableRow({ cantSplit: true, children: r.map((v, c) => c === 0 || !txt(m.cols[c])
            ? cell([Pp([R(String(v), { bold: true, font: c ? FN.amiri : undefined, color: tot ? '#a8741a' : c ? '#0a6e4b' : '#053524', size: c ? 12 : 10.5 })], { center: true, after: 0 })], { w: ws[c], bg: tot ? '#fff2c8' : undefined, mt: 30, mb: 30 })
            : cell([Pp(MR(String(v), { size: 10 }), { after: 0 })], { w: ws[c], bg: tot ? '#fff2c8' : undefined, mt: 30, mb: 30 })) }); }),
        ], ws, { borders: { ...NOBORDERS, insideHorizontal: bd, insideVertical: bd, bottom: bd, top: bd } }));
        if (m.note) body.push(Pp(MR(m.note, { size: 9.6, color: '#5f6f66' }), { before: 40 }));
        body.push(gap(80));
        return;
      }
      const isM = !m.heirs, rows = m.heirs || m.madhab;
      const ws = isM ? [2200, W - 2200] : [2300, 1700, W - 4000];
      const bd = B('#e2e8e5', 6);
      body.push(Pp([R(` ${BKC.masalaLbl || 'مثال'} ${AR(j + 1)} `, { bold: true, size: 9.5, color: '#ffffff', bg: '#0a6e4b' }), R('  '), ...MR(m.q, { bold: true, size: 11 }, '#0a6e4b')], { keepNext: true, before: 120, after: 60, bg: '#fff7e0' }));
      body.push(table([
        new D.TableRow({ tableHeader: true, cantSplit: true, children: (isM ? ['المذهب', 'الحكم'] : ['الوارث', 'الحكم', 'التعليل']).map((h, c) => cell([Pp([R(h, { bold: true, color: '#053524', size: 10.5 })], { after: 0, keepNext: true })], { w: ws[c], bg: '#eef7f2', mt: 30, mb: 30 })) }),
        ...rows.map((r) => new D.TableRow({ cantSplit: true, children: isM ? [
          cell([Pp([R(r[0], { bold: true, color: '#ffffff', size: 10.5 })], { center: true, after: 0 })], { w: ws[0], bg: MADHAB[r[0]] || '#0a6e4b', mt: 30, mb: 30 }),
          cell([Pp(MR(r[1], { size: 10.4 }), { after: 0 })], { w: ws[1], mt: 30, mb: 30 }),
        ] : [
          cell([Pp([R(r[0], { bold: true, color: '#053524', size: 10.5 })], { after: 0 })], { w: ws[0], mt: 30, mb: 30 }),
          cell([Pp([R(r[1], { bold: true, color: /^لا/.test(r[1]) ? '#c0392b' : '#1e8e4f', size: 10.5 })], { after: 0 })], { w: ws[1], mt: 30, mb: 30 }),
          cell([Pp(MR(r[2], { size: 10.2 }), { after: 0 })], { w: ws[2], mt: 30, mb: 30 }),
        ] })),
      ], ws, { borders: { ...NOBORDERS, insideHorizontal: bd, bottom: bd, top: bd } }));
      if (m.note) body.push(Pp(MR(m.note, { size: 9.6, color: '#5f6f66' }), { before: 40 }));
      body.push(gap(80));
    });
    if (key === 'map') P.maps.forEach((M) => {
      const n = M.c.length, ws = split(W, n);
      body.push(table([
        new D.TableRow({ children: [cell([Pp([R(`  ${M.t}  `, { font: FN.ruqaa, size: 18, color: '#ffffff', bg: '#0a6e4b' })], { center: true, after: 60 , keepNext: true })], { w: W, span: n })] }),
        new D.TableRow({ cantSplit: true, children: M.c.map((b, j) => cell([Pp([R(b.t, { bold: true, size: 10.5, color: '#ffffff' })], { center: true, after: 0, keepNext: true })], { w: ws[j], bg: BRANCH[j % BRANCH.length], borders: { left: B('#ffffff', 24), right: B('#ffffff', 24), top: NOB, bottom: NOB }, mt: 40, mb: 40 })) }),
        new D.TableRow({ cantSplit: true, children: M.c.map((b, j) => cell(b.c.flatMap((l) => [
          Pp([R(l.t, { bold: true, size: 9.5, color: BRANCH[j % BRANCH.length] })], { center: true, after: 0, line: 260 }),
          ...(l.d ? [Pp([R(l.d, { size: 8, color: '#5f6f66' })], { center: true, after: 60, line: 240 })] : []),
        ]), { w: ws[j], bg: tint(BRANCH[j % BRANCH.length], 0.06), borders: { left: B('#ffffff', 24), right: B('#ffffff', 24), top: NOB, bottom: NOB }, mt: 60, mb: 60, ml: 60, mr: 60 })) }),
      ], ws));
      body.push(gap(120));
    });
    if (key === 'quiz') P.quiz.forEach((q, k) => {
      let qt = q.q;
      if (q.type === 'tf') qt = 'ضع علامة (✓) أمام العبارة الصحيحة، وعلامة (✗) أمام الخاطئة، وصحّح الخطأ:';
      if (q.type === 'slots') qt = qt.replace(/\s*\(اضغط[^)]*\)/, '');
      body.push(Pp([R(` ${AR(k + 1)} `, { bold: true, color: '#ffffff', bg: '#0a6e4b', size: 10.5 }), R('  '), ...MR(qt, { bold: true, size: 11 })], { keepNext: true, before: 160, after: 60 }));
      if (q.ayah && q.type !== 'irab') body.push(...ayahP(q.ayah));
      const IND = { start: 400 };
      if (q.type === 'mcq') {
        const ws = [W / 2 - 200, W / 2 - 200].map(Math.round), rows = [];
        for (let r = 0; r < q.opts.length; r += 2) rows.push(new D.TableRow({ cantSplit: true, children: [0, 1].map((c) => {
          const i = r + c, o = q.opts[i], ok = solved && i === q.a;
          return cell(o === undefined ? [Pp([])] : [Pp([R(` ${ok ? '✓' : LETTERS[i]} `, { bold: true, size: 10, color: ok ? '#ffffff' : '#0a6e4b', bg: ok ? ANS : '#eef7f2' }), R('  '), ...MR(o, ok ? ansO : { size: 11 })], { after: 0, keepNext: r + 2 < q.opts.length || (solved && !!q.why) })], { w: ws[c], mt: 30, mb: 30 });
        }) }));
        body.push(table(rows, ws, { center: true }));
        if (solved && q.why) body.push(Pp([R(q.why, { ...ansO, size: 10 })], { indent: IND, after: 40 }));
      } else if (q.type === 'tf') q.items.forEach((it) => {
        body.push(Pp([R('(', { bold: true }), solved ? R(` ${it.ok ? '✓' : '✗'} `, ansO) : R('      '), R(')  ', { bold: true }), ...MR(it.s)], { indent: IND, after: solved && !it.ok ? 0 : 60 }));
        if (solved && !it.ok) body.push(Pp([R('التصويب: ', ansO), ...MR(it.fix, { color: ANS }, ANS)], { indent: { start: 900 }, after: 60 }));
      });
      else if (q.type === 'slots') {
        const nc = wideSlots(q) ? 1 : 2, ws = nc === 1 ? [W] : [Math.round(W / 2), W - Math.round(W / 2)], rows = [];
        for (let r = 0; r < q.slots.length; r += nc) rows.push(new D.TableRow({ cantSplit: true, children: [...Array(nc).keys()].map((c) => {
          const s = q.slots[r + c];
          return cell(s ? [Pp([R(s.label + ': ', { bold: true }), solved ? R(s.a, ansO) : R('......................................', { color: '#9aa9a2' })], { after: 0, keepNext: r + nc < q.slots.length })] : [Pp([])], { w: ws[c], mt: 40, mb: 40 });
        }) }));
        body.push(table(rows, ws));
      } else if (q.type === 'sort') {
        const ws = [1900, 1000, 1000, 1000, W - 4900 - 400], bd = B('#cfe3d8', 6);
        body.push(table([
          new D.TableRow({ children: ['الكلمة', 'اسم', 'فعل', 'حرف', 'العلامة'].map((h, j) => cell([Pp([R(h, { bold: true, size: 10.5, color: '#053524' })], { center: true, after: 0 })], { w: ws[j], bg: '#eef7f2' })) }),
          ...q.words.map((w) => new D.TableRow({ cantSplit: true, children: [
            cell([Pp([R(w[0], { font: FN.amiri, bold: true, size: 13 })], { center: true, after: 0 })], { w: ws[0] }),
            ...[0, 1, 2].map((c) => cell([Pp(solved && w[1] === c ? [R('✓', ansO)] : [], { center: true, after: 0 })], { w: ws[c + 1] })),
            cell([Pp(solved ? [R(w[2], ansO)] : [], { center: true, after: 0 })], { w: ws[4] }),
          ] })),
        ], ws, { center: true, borders: { top: bd, bottom: bd, left: bd, right: bd, insideHorizontal: bd, insideVertical: bd } }));
      } else if (q.type === 'irab') {
        (q.items || [{ ayah: q.ayah, a: q.a }]).forEach((it) => {
          if (it.ayah) body.push(...ayahP(it.ayah));
          if (it.ask) body.push(Pp([R(it.ask + ':', { bold: true })], { indent: IND, keepNext: true }));
          if (solved) body.push(box(it.a.split('\n').map((l) => Pp(MR(l, { color: ANS, size: 10.3 }, ANS), { after: 20 })), { w: W - 400, borders: { top: B('#e8b4ad', 6, D.BorderStyle.DASHED), bottom: B('#e8b4ad', 6, D.BorderStyle.DASHED), left: B('#e8b4ad', 6, D.BorderStyle.DASHED), right: B('#e8b4ad', 6, D.BorderStyle.DASHED) }, mt: 60, mb: 60 }));
          else for (let j = 0; j < 3; j++) body.push(Pp([], { indent: IND, after: 0, line: 440, border: { bottom: B('#9aa9a2', 4, D.BorderStyle.DASHED) } }));
          body.push(gap(60));
        });
      }
    });
  });
  body.push(Pp([R('نسأل اللهَ أن يجعله خالصًا لوجهه الكريم', { font: FN.amiri, bold: true, size: 12, color: '#a8741a' })], { center: true, before: 400 }));

  return body;
}

const FOOTER = () => new D.Footer({ children: [new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: [
  new D.TextRun({ children: [D.PageNumber.CURRENT], size: 16, color: '888888' }), new D.TextRun({ text: ' / ', size: 16, color: '888888' }), new D.TextRun({ children: [D.PageNumber.TOTAL_PAGES], size: 16, color: '888888' })] })] });
function makeDoc(bodies, title, extra = {}) {
  const fdir = path.join(__dirname, 'fonts');
  return D.Packer.toBuffer(new D.Document({
    creator: 'قسم التربية الإسلامية', title, description: `مذكرة الطالب — ${BKC.short}`, ...extra,
    fonts: [
      { name: 'Tajawal', data: fs.readFileSync(path.join(fdir, 'Tajawal-Regular.ttf')), characterSet: D.CharacterSet.ARABIC },
      { name: 'Amiri', data: fs.readFileSync(path.join(fdir, 'Amiri-Regular.ttf')), characterSet: D.CharacterSet.ARABIC },
      { name: 'Aref Ruqaa', data: fs.readFileSync(path.join(fdir, 'ArefRuqaa-Regular.ttf')), characterSet: D.CharacterSet.ARABIC },
    ],
    styles: { default: { document: { run: { font: { ascii: FN.body, hAnsi: FN.body, cs: FN.body }, size: 22, sizeComplexScript: 22, rightToLeft: true }, paragraph: { bidirectional: true } } } },
    sections: bodies.map((children) => ({
      properties: { type: D.SectionType.NEXT_PAGE, page: { size: { width: 11906, height: 16838 }, margin: { top: 760, bottom: 820, left: 850, right: 850 } } },
      footers: { default: FOOTER() }, children,
    })),
  }));
}
const docx = (P, solved, img) => makeDoc([docxBody(P, solved, img)], `${P.label}: ${P.title}`);

// صور الآيات لملف Word (خط حفص غير مثبت عادةً عند الطالب)
async function ayahImages(browser, P) {
  const specs = [];
  P.examples.forEach((e) => e.quran && specs.push({ ref: e.quran, words: e.words }));
  P.ayat.forEach((sp) => specs.push({ ref: sp.ref, words: sp.words, n: 1 }));
  P.quiz.forEach((q) => { if (q.ayah) specs.push(q.ayah); (q.items || []).forEach((it) => it.ayah && specs.push(it.ayah)); });
  const page = await browser.newPage({ deviceScaleFactor: 3 });
  await page.setContent(`<html><head><style>${FONTS} body{margin:0} #t{display:inline-block;font-family:Hafs;font-size:24px;line-height:1.75;color:#053524;padding:0 4px;direction:rtl;max-width:640px;text-align:center}</style></head><body><span id="t"></span></body></html>`);
  await page.evaluate(() => document.fonts.ready);
  const out = {};
  for (const s of specs) {
    const key = `${s.ref}|${s.words || ''}${s.n ? '|n' : ''}`;
    if (out[key]) continue;
    const t = s.n ? `${ayah(s.ref, s.words).text} ﴿${AR(s.ref.split(":")[1])}﴾` : `﴿${ayah(s.ref, s.words).text}﴾`;
    await page.evaluate((t) => { document.getElementById('t').textContent = t; return document.fonts.ready; }, t);
    const el = await page.$('#t'), bb = await el.boundingBox();
    out[key] = { data: await el.screenshot({ omitBackground: true }), w: Math.ceil(bb.width), h: Math.ceil(bb.height) };
  }
  await page.close();
  return out;
}

// ======================= الكتاب المجمّع للطباعة =======================
const KIND_NAME = (solved) => (solved ? 'محلولة' : 'غير محلولة');
const BOOK_CSS = `
.bc{height:268mm;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;background:#eef7f2;border:1.5px solid #bfe0cf;border-radius:6mm;break-after:page;position:relative;overflow:hidden}
.bc::before,.bc::after{content:'';position:absolute;border-radius:50%;border:9mm solid rgba(233,180,76,.22);width:70mm;height:70mm}
.bc::before{left:-25mm;bottom:-25mm}.bc::after{right:-25mm;top:-25mm}
.bc .k{font-size:13pt;font-weight:700;color:#3d7a5e}
.bc h1{font-family:Ruqaa;font-weight:400;font-size:46pt;color:#0a5a3e;line-height:1.5;margin:4mm 0}
.bc h2{font-family:Amiri;font-size:20pt;color:#053524}
.bc .tag{margin-top:6mm;display:inline-block;border-radius:10mm;padding:1mm 7mm;font-weight:800;font-size:13pt;color:#fff;background:#0a6e4b}
.bc .tag.s{background:${ANS}}
.bc .n{margin-top:5mm;font-size:12pt;color:#24453a}
.bc .d{position:absolute;bottom:18mm;font-family:Amiri;font-weight:700;font-size:15pt;color:#a8741a}
.toc{break-after:page}
.toc h2{font-family:Ruqaa;font-weight:400;font-size:24pt;color:#0a5a3e;text-align:center;margin-bottom:3mm}
.toc table{width:100%;border-collapse:collapse;font-size:10.5pt}
.toc th{background:#0a6e4b;color:#fff;padding:1.2mm 2mm;text-align:right}
.toc td{padding:1mm 2mm;border-bottom:1px solid #e2e8e5;line-height:1.45}
.toc tr:nth-child(even) td{background:#f6faf8}
.toc td:first-child,.toc th:first-child{width:16mm;text-align:center;font-weight:800;color:#0a6e4b}
.toc td:last-child,.toc th:last-child{width:18mm;text-align:center;font-weight:800}
.toc td.p{color:#5f6f66;font-size:9.5pt;width:38mm}
.lesson{break-before:page}
`;
const pagesOf = (f) => Number(require('child_process').execFileSync('pdfinfo', [f]).toString().match(/Pages:\s+(\d+)/)[1]);

// ‎--pdf: ملفات PDF فقط (بلا Word). ومع أرقام دروس: تُولَّد تلك الدروس ثم يُعاد بناء المجمّع من كل الدروس.
const PDF_ONLY = process.argv.includes('--pdf');

async function buildBook(browser, book, dirs) {
  const title = 'مذكرات الطالب';
  for (const solved of [false, true]) {
    // أرقام الصفحات من ملفات الدروس المنفردة (كل درس يبدأ بصفحة جديدة فالعدد نفسه)
    let rows, total, subT, tocPages = 1;
    for (;;) {
    let pg = 2 + tocPages;
    rows = book.map(({ P, base }) => {
      const n = pagesOf(path.join(ROOT, dirs['pdf' + +solved], `${base}${solved ? ' (محلولة)' : ''}.pdf`));
      const r = { P, page: pg }; pg += n; return r;
    });
    total = pg - 1;
    const nL = book.filter((b) => !b.P.comprehensive).length, hasC = book.some((b) => b.P.comprehensive);
    subT = `${AR(nL)} ${BKC.unit} ${BKC.subject}${hasC ? ' والتقويم الشامل' : ''}`;
    const cover = `<div class="bc"><div class="k">${BKC.name}</div><h1>${title}</h1>
      <h2>${subT}</h2><span class="tag${solved ? ' s' : ''}">نسخة ${KIND_NAME(solved)}</span>
      <div class="n">الاسم: ........................................  الصف: ....................</div>
      <div class="d">نسأل اللهَ أن يجعله خالصًا لوجهه الكريم</div></div>`;
    const toc = `<div class="toc"><h2>فهرس الدروس</h2><table><thead><tr><th>الدرس</th><th>العنوان</th><th>الباب</th><th>الصفحة</th></tr></thead><tbody>${rows.map(({ P, page }) =>
      `<tr><td>${P.comprehensive ? '★' : AR(P.no)}</td><td>${esc(P.title)}</td><td class="p">${esc(P.part)}</td><td>${AR(page)}</td></tr>`).join('')}</tbody></table></div>`;
    const lessons = book.map(({ P }) => `<div class="lesson">${htmlBody(P, solved)}</div>`).join('');
    const page = await browser.newPage();
    await page.setContent(htmlPage(cover + toc + lessons, BOOK_CSS), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await joinArabic(page);
    const out = path.join(ROOT, `${title} - ${BKC.short} (${KIND_NAME(solved)}).pdf`);
    await page.pdf({ path: out, format: 'A4', preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>',
      footerTemplate: '<div style="width:100%;font-size:8px;color:#888;text-align:center;font-family:sans-serif"><span class="pageNumber"></span></div>' });
    await page.close();
    // الفهرس قد يمتد أكثر من صفحة، فتُعاد الأرقام على عدد صفحاته الفعلي
    const extra = pagesOf(out) - total;
    if (extra > 0 && tocPages === 1) { tocPages += extra; continue; }
    console.log('📕', path.basename(out), pagesOf(out), 'صفحة (المتوقع', total + ')');

    break;
    }
    if (PDF_ONLY) continue;

    // Word: غلاف + فهرس بأرقام صفحات حقلية (تُحدَّث عند الفتح) + الدروس كل درس في قسم مستقل
    const bm = (P) => `lesson${P.no}`;
    const coverW = [gap(1800), Pp([R(BKC.name, { size: 14, bold: true, color: '#3d7a5e' })], { center: true }),
      Pp([R(title, { font: FN.ruqaa, size: 44, color: '#0a5a3e' })], { center: true, before: 200, after: 200, line: 360 }),
      Pp([R(subT, { font: FN.amiri, bold: true, size: 20, color: '#053524' })], { center: true, after: 300 }),
      Pp([R(`  نسخة ${KIND_NAME(solved)}  `, { bold: true, size: 14, color: '#ffffff', bg: solved ? ANS : '#0a6e4b' })], { center: true, after: 600 }),
      Pp([R('الاسم: ........................................  الصف: ....................', { size: 12, color: '#24453a' })], { center: true, after: 2400 }),
      Pp([R('نسأل اللهَ أن يجعله خالصًا لوجهه الكريم', { font: FN.amiri, bold: true, size: 15, color: '#a8741a' })], { center: true })];
    const ws = [1100, 5300, 2600, 1200], bd = B('#e2e8e5', 6);
    const tocW = [Pp([R('فهرس الدروس', { font: FN.ruqaa, size: 24, color: '#0a5a3e' })], { center: true, after: 160, line: 360 }),
      table([new D.TableRow({ tableHeader: true, children: ['الدرس', 'العنوان', 'الباب', 'الصفحة'].map((h, j) => cell([Pp([R(h, { bold: true, color: '#ffffff' })], { after: 0, center: j !== 1 })], { w: ws[j], bg: '#0a6e4b', mt: 40, mb: 40 })) }),
        ...book.map(({ P }, i) => new D.TableRow({ cantSplit: true, children: [
          cell([Pp([R(P.comprehensive ? '★' : AR(P.no), { bold: true, color: '#0a6e4b' })], { center: true, after: 0 })], { w: ws[0], bg: i % 2 ? '#f6faf8' : undefined, mt: 30, mb: 30 }),
          cell([Pp([R(P.title, { size: 11 })], { after: 0 })], { w: ws[1], bg: i % 2 ? '#f6faf8' : undefined, mt: 30, mb: 30 }),
          cell([Pp([R(P.part, { size: 9.5, color: '#5f6f66' })], { after: 0 })], { w: ws[2], bg: i % 2 ? '#f6faf8' : undefined, mt: 30, mb: 30 }),
          cell([new D.Paragraph({ bidirectional: true, alignment: D.AlignmentType.CENTER, children: [new D.PageReference(bm(P), { hyperlink: true })] })], { w: ws[3], bg: i % 2 ? '#f6faf8' : undefined, mt: 30, mb: 30 }),
        ] }))], ws, { borders: { ...NOBORDERS, insideHorizontal: bd, bottom: bd } })];
    const bodies = [coverW, tocW, ...book.map(({ P, img }) => [new D.Paragraph({ children: [new D.Bookmark({ id: bm(P), children: [new D.TextRun({ text: '\u200f', size: 2 })] })], spacing: { after: 0, line: 20, lineRule: D.LineRuleType.EXACT } }), ...docxBody(P, solved, img)])];
    const outW = path.join(ROOT, `${title} - ${BKC.short} (${KIND_NAME(solved)}).docx`);
    fs.writeFileSync(outW, await makeDoc(bodies, `${title} — ${BKC.short} (${KIND_NAME(solved)})`, { features: { updateFields: true } }));
    console.log('📘', path.basename(outW));
  }
}

(async () => {
  const nums = process.argv.slice(2).filter((a, i, A) => a !== '--book' && a !== '--pdf' && A[i - 1] !== '--book').map(Number);
  const all = fs.readdirSync(path.join(__dirname, BKC.lessons)).map((f) => parseInt(f)).filter((n) => !isNaN(n)).sort((a, b) => a - b);
  const dirs = { pdf0: 'PDF/غير محلولة', pdf1: 'PDF/محلولة', doc0: 'Word/غير محلولة', doc1: 'Word/محلولة' };
  Object.values(dirs).forEach((d) => fs.mkdirSync(path.join(ROOT, d), { recursive: true }));
  const browser = await chromium.launch();
  const book = [];
  for (const n of nums.length ? nums : all) {
    const L = require(`./${BKC.lessons}/${pad(n)}.js`), P = plan(L);
    const base = `${pad(n)} - ${L.title.replace(/\s*:\s*/g, ' - ')}`;
    for (const solved of [false, true]) {
      const page = await browser.newPage();
      await page.setContent(html(P, solved), { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await joinArabic(page);
      await page.pdf({ path: path.join(ROOT, dirs['pdf' + +solved], `${base}${solved ? ' (محلولة)' : ''}.pdf`), format: 'A4', preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true,
        headerTemplate: '<span></span>', footerTemplate: '<div style="width:100%;font-size:8px;color:#888;text-align:center;font-family:sans-serif"><span class="pageNumber"></span> / <span class="totalPages"></span></div>' });
      await page.close();
    }
    const img = PDF_ONLY ? null : await ayahImages(browser, P);
    if (!PDF_ONLY) for (const solved of [false, true]) fs.writeFileSync(path.join(ROOT, dirs['doc' + +solved], `${base}${solved ? ' (محلولة)' : ''}.docx`), await docx(P, solved, img));
    book.push({ P, img, base });
    console.log('✓', base);
  }
  if (PDF_ONLY && nums.length) {
    book.length = 0;
    for (const n of all) { const L = require(`./${BKC.lessons}/${pad(n)}.js`); book.push({ P: plan(L), base: `${pad(n)} - ${L.title.replace(/\s*:\s*/g, ' - ')}` }); }
  }
  if (!nums.length || PDF_ONLY) await buildBook(browser, book, dirs);
  await browser.close();
})();
