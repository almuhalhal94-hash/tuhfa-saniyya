"""Print Qur'an verses in Uthmani script from the quran-json npm package
(text source: The Noble Qur'an Encyclopedia, quranenc.com).

Usage:  npm pack quran-json && tar xzf quran-json-*.tgz
        python3 -I tools/ayah.py package/dist/quran.json 1:1 27:18 ...
"""
import json, sys

quran = {c["id"]: c for c in json.load(open(sys.argv[1], encoding="utf-8"))}
for ref in sys.argv[2:]:
    s, a = map(int, ref.split(":"))
    ch = quran[s]
    print(f"{ch['name']} {a} | {ch['verses'][a - 1]['text'].replace('۞', '')}")
