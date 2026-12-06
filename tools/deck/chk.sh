#!/bin/bash
# فحص درس وبناؤه ومعاينته في خطوة واحدة: bash chk.sh BOOK NN  (من داخل tools/deck)
# يطبع: نسبة التشكيل، وعدد بطاقات المذاهب، والدرس التالي، ونتيجة فحص الآيات، ثم يبني ويصنع شبكة صور /tmp/chk/gNN.png
cd "$(dirname "$0")"; B=$1; n=$2; O=${O:-/tmp/chk}; mkdir -p $O
node -e "const L=require('./$B/$n.js');const t=(L.matn||[]).join(' ');console.log('tashkeel',((t.match(/[ً-ْ]/g)||[]).length/((t.match(/[ء-ي]/g)||[]).length||1)).toFixed(2),'madhab',(L.summary||[]).filter(s=>s.madhab).length,'next',L.next)" || exit 1
node audit.js ../$B/$n
node build.js $B/$n.js $O | tail -1
f=$(ls $O/$n\ -*.pptx) || exit 1; soffice -env:UserInstallation=file:///tmp/lo_chk_$n --headless --convert-to pdf --outdir $O "$f" >/dev/null 2>&1
rm -f $O/p$n-*.png; pdftoppm -r 30 -png "${f%.pptx}.pdf" $O/p$n
python3 -c "
from PIL import Image;import glob
f=sorted(glob.glob('$O/p$n-*.png'));im=[Image.open(x) for x in f];w,h=im[0].size;c=6;r=(len(im)+c-1)//c
g=Image.new('RGB',(w*c,h*r),'white')
for i,x in enumerate(im):g.paste(x,((c-1-i%c)*w,(i//c)*h))
g.save('$O/g$n.png')"
echo "الشبكة: $O/g$n.png"
