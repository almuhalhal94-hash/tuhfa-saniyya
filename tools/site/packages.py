#!/usr/bin/env python3
"""يبني حزمة مضغوطة لكل كتاب تغيّر محتواه، ويرفعها إلى إصدار «packages» في GitHub.
يُشغَّل في GitHub Actions بعد build.js (يقرأ _site/data/catalog.json). الاستخدام: python3 tools/site/packages.py [--all]"""
import json, os, subprocess, sys, zipfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, '_packages')
TAG = 'packages'
os.makedirs(OUT, exist_ok=True)
cat = json.load(open(os.path.join(ROOT, '_site', 'data', 'catalog.json'), encoding='utf-8'))

def gh(*a, check=True):
    return subprocess.run(['gh', *a], check=check, capture_output=True, text=True)

if gh('release', 'view', TAG, check=False).returncode != 0:
    gh('release', 'create', TAG, '--title', 'حزم الكتب', '--notes', 'حزم الكتب المضغوطة؛ تُحدَّث تلقائيًّا من الموقع. لا تحذف هذا الإصدار.', '--latest=false')

assets = {a['name']: a for a in json.loads(gh('release', 'view', TAG, '--json', 'assets').stdout)['assets']}
old = {}
if 'hashes.json' in assets:
    subprocess.run(['gh', 'release', 'download', TAG, '-p', 'hashes.json', '-D', OUT, '--clobber'], check=True)
    old = json.load(open(os.path.join(OUT, 'hashes.json'), encoding='utf-8'))

force = '--all' in sys.argv
new = dict(old)
for b in cat['books']:
    key, h = b['key'], b['pkg']['hash']
    name = b['pkg']['name']
    if not force and old.get(key) == h and name in assets:
        print('بلا تغيير:', b['short']); continue
    src = os.path.join(ROOT, b['dir'])
    z = os.path.join(OUT, name)
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for d, dirs, files in os.walk(src):
            dirs[:] = sorted(x for x in dirs if x != 'المصدر')
            for f in sorted(files):
                p = os.path.join(d, f)
                arc = os.path.join(b['short'], os.path.relpath(p, src))
                comp = zipfile.ZIP_STORED if f.lower().endswith(('.pptx', '.docx', '.png', '.jpg', '.zip')) else zipfile.ZIP_DEFLATED
                zf.write(p, arc, compress_type=comp)
    gh('release', 'upload', TAG, z, '--clobber')
    new[key] = h
    print('رُفعت:', b['short'], round(os.path.getsize(z) / 1048576, 1), 'MB')

json.dump(new, open(os.path.join(OUT, 'hashes.json'), 'w', encoding='utf-8'))
gh('release', 'upload', TAG, os.path.join(OUT, 'hashes.json'), '--clobber')
assets = {a['name']: a for a in json.loads(gh('release', 'view', TAG, '--json', 'assets').stdout)['assets']}
sizes = {b['key']: assets[b['pkg']['name']]['size'] for b in cat['books'] if b['pkg']['name'] in assets}
json.dump(sizes, open(os.path.join(OUT, 'sizes.json'), 'w'))
print('أحجام الحزم:', sizes)
