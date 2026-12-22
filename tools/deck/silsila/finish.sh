#!/bin/bash
# إخراج كتاب كامل من سلسلة العقيدة بعد كتابة دروسه: bash silsila/finish.sh <مفتاح الكتاب>
# الشامل ← العروض ← المذكرات (PDF وWord وPowerPoint) ← المتن والصورة وبطاقة الطبعات ← التشجير المستقل ← الفهرس
set -e
cd "$(dirname "$0")/.."; K=$1; J=${J:-4}
DIR=$(node -p "require('./$K/meta.js').dir"); OUT="$(cd ../..; pwd)/$DIR"
node silsila/comprehensive.js $K
mkdir -p "$OUT/عروض"; rm -f "$OUT/عروض/"*.pptx
ls $K/[0-9]*.js | xargs -P $J -I{} sh -c 'node build.js {} "'"$OUT"'/عروض" | tail -n +1'
node tree-pdf.js $K | tail -2 &
node memo.js --book $K | tail -3
python3 memo_pptx.py "$DIR" | tail -1 &
node silsila/extras.js $K
cp $K/مواضع-للمراجعة.md "$OUT/"
wait
node gen-index.js $K
find "$OUT" -type f | sed "s|$OUT/||" | awk -F/ '{c[$1"/"$2]++} END{for(k in c)print c[k],k}'; du -sh "$OUT"
