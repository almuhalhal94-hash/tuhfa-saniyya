#!/bin/bash
# إنهاء مجلد من «التفسير المحرر» بعد كتابة الدروس: ملء next، التقويم الشامل، العروض، المذكرات، الصورة التعريفية، التشجير المستقل، الفهرس.
# تشغيل من tools/deck:  bash muharrar/finish.sh muharrar4
set -e
K=$1
DIR=$(node -e "console.log(require('./gen-index').BOOKS['$K'].dir)")
N=$(node -e "console.log(require('./$K/plan.json').length)")
node -e "
const fs=require('fs');const T=[];
for(let n=1;n<=$N;n++)T.push(require('./$K/'+String(n).padStart(2,'0')+'.js').title);
for(let n=1;n<=$N;n++){const f='$K/'+String(n).padStart(2,'0')+'.js';let s=fs.readFileSync(f,'utf8');
s=s.replace(/next:\s*'TBD'/,\"next: '\"+(n<$N?T[n]:'التقويم الشامل')+\"'\");fs.writeFileSync(f,s);}
for(let n=1;n<=$N;n++){const s=JSON.stringify(require('./$K/'+String(n).padStart(2,'0')+'.js'));if(/\\\$\{q\(/.test(s))console.log('تحذير: q() حرفي في الدرس',n);}"
node $K/gen-comprehensive.js
O="../../$DIR/عروض"; mkdir -p "$O"
seq -w 1 $((N+1)) | xargs -P 3 -I{} sh -c "node build.js $K/{}.js '$O' 2>&1 | grep -E 'فيض|Error' | sed 's/^/{} /'" || true
for f in "$O"/*.pptx; do r=$(python3 muharrar/ov.py "$f" 2>&1); [ -n "$r" ] && echo "تداخل: $f" && echo "$r" | head -3; done || true
node memo.js --book $K | grep -ciE "error|✗" || true
python3 memo_pptx.py "$DIR" > /dev/null
node $K/intro.js | tail -1
CHROMIUM_PATH=/opt/pw-browsers/chromium node tree-pdf.js $K 2>&1 | grep -E "✗|📗"
node gen-index.js $K | tail -1
echo "انتهى $K: $(ls "$O" | wc -l) عرضًا"
