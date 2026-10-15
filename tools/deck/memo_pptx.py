# نسخة PowerPoint من المذكرات: كل صفحة A4 من ملف PDF شريحة طولية بالحجم نفسه (للعرض والطباعة).
# الاستخدام: python3 memo_pptx.py [مجلد الكتاب، مثل الرحبية]   (بعد node memo.js)
import glob, os, subprocess, tempfile
from pptx import Presentation
from pptx.util import Mm

import sys
BOOK_DIR = sys.argv[1] if len(sys.argv) > 1 else 'التحفة-السنية'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..', BOOK_DIR, 'مذكرات')
for kind in ['غير محلولة', 'محلولة']:
    out_dir = os.path.join(ROOT, 'PowerPoint', kind)
    os.makedirs(out_dir, exist_ok=True)
    for pdf in sorted(glob.glob(os.path.join(ROOT, 'PDF', kind, '*.pdf'))):
        with tempfile.TemporaryDirectory() as tmp:
            subprocess.run(['pdftoppm', '-jpeg', '-jpegopt', 'quality=86', '-r', '160', pdf, os.path.join(tmp, 'p')], check=True)
            prs = Presentation()
            prs.slide_width, prs.slide_height = Mm(210), Mm(297)
            for img in sorted(glob.glob(os.path.join(tmp, 'p-*.jpg'))):
                s = prs.slides.add_slide(prs.slide_layouts[6])
                s.shapes.add_picture(img, 0, 0, prs.slide_width, prs.slide_height)
            prs.core_properties.title = os.path.basename(pdf)[:-4]
            prs.core_properties.author = 'قسم التربية الإسلامية'
            prs.save(os.path.join(out_dir, os.path.basename(pdf)[:-4] + '.pptx'))
        print('✓', kind, os.path.basename(pdf))
