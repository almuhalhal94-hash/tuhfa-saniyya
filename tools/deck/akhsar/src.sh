#!/bin/bash
# يطبع أسطر المتن من نسخة الركائز نظيفة: bash akhsar/src.sh من إلى  (من داخل tools/deck)
F="$(dirname "$0")/../../../أخصر-المختصرات/المصدر/OpenITI-Sham147656-متن-ط-الركائز.txt"
sed -n "$1,$2p" "$F" | sed 's/PageV[0-9P]*//g;s/(¬[0-9]*)//g;s/ms0[0-9]*//g;s/^# //;s/^~~/  /' | grep -v '^\s*$' | tr -s ' '
