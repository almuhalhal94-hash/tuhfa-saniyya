# موجز دروس «نظم مثلث قطرب» (البهنسي)

## المصادر
- النص: نسخة المعلم المشكولة (نظم مثلث قطرب مع شرح ابن زريق المنظوم، ٦ صفحات؛ نسخة في project-files «مثلث قطرب/مصادر»)، مقابلة بشرح الناظم «المثلثات اللغوية» تحقيق جميل عويضة (OpenITI 0685SadidDinMuhallabi.MuthallathatLughawiyya.ShamAY0037030، يُنزَّل من raw.githubusercontent).
- `qutrub/nazm.js`: NAZM (أسطر [صدر، عجز]، كل مقطوعة سطران)، IZ (بيت ابن زريق لكل كلمة)، NOTES (فروق النسخ {b, t}).
- ترتيب نسخة المعلم: ٣٧ كلمة؛ سبع زيادات ليست في شرح الناظم (لقا، رشا، زجاج، منة، قرا، ظلم، قطر).

## الصيغة
- الخطة: ١٢ درسًا + ١٣ الشامل (`qutrub/plan.js`).
- لكل كلمة قسم ملخص: `lead` نص المقطوعة، و`cards` ثلاث (فتح/كسر/ضم)، و`note` بيت ابن زريق.
- الشواهد: آيات بالمرجع (quran-json) وأحاديث بالمصدر والرقم؛ `rows` [الكلمة، ضبطها، معناها] بدل note (لا يجتمعان).
- التشجير قبل التقويم (بلا mapFirst).

## الأوامر (من tools/deck)
`bash chk.sh qutrub NN` ، `node build.js qutrub/NN.js` ، `node memo.js NN --book qutrub` ، `python3 memo_pptx.py مثلث-قطرب` ، `node gen-index.js qutrub`.
