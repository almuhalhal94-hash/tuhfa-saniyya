"""يضيف إلى عرض pptxgenjs ما لا تدعمه المكتبة:
انتقالات الشرائح، وحركات الدخول بالنقر، والمحفّزات التفاعلية (اضغط على شكل فيظهر غيره)،
وروابط الانتقال بين الشرائح، وخط العربية (cs) لكل نص.

الاستخدام: python3 -I animate.py in.pptx manifest.json out.pptx
"""
import json
import sys
import zipfile

from lxml import etree

NS = {
    'p': 'http://schemas.openxmlformats.org/presentationml/2006/main',
    'a': 'http://schemas.openxmlformats.org/drawingml/2006/main',
    'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
}
P = '{%s}' % NS['p']
A = '{%s}' % NS['a']
R = '{%s}' % NS['r']
REL_NS = 'http://schemas.openxmlformats.org/package/2006/relationships'
SLIDE_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide'
MC = 'http://schemas.openxmlformats.org/markup-compatibility/2006'
P14 = 'http://schemas.microsoft.com/office/powerpoint/2010/main'

P15 = 'http://schemas.microsoft.com/office/powerpoint/2012/main'
# انتقالات كل نوع شريحة: (يتطلب، العنصر، المدة) — تدور بالتسلسل فلا تتكرر شريحتان متتاليتان
_c = lambda prst, d: ('p15', f'<p15:prstTrans prst="{prst}"/>', d)
_4 = lambda el, d: ('p14', el, d)
TRANSITIONS = {
    'cover':   [_c('curtains', 2600)],
    'agenda':  [_4('<p14:gallery dir="r"/>', 1600)],
    'section': [_4('<p14:honeycomb/>', 2600), _4('<p14:vortex dir="r"/>', 2600), _4('<p14:glitter dir="r" pattern="hexagon"/>', 2200),
                _4('<p14:ripple/>', 1800), _4('<p14:shred pattern="strip" dir="in"/>', 2200)],
    'matn':    [_c('pageCurlDouble', 1800)],
    'content': [_c('peelOff', 1600), _4('<p14:conveyor dir="r"/>', 1300), _4('<p14:ferris dir="r"/>', 1300),
                _4('<p14:gallery dir="r"/>', 1400), _4('<p14:window dir="vert"/>', 1200), _4('<p14:pan dir="u"/>', 1000)],
    'example': [_c('pageCurlSingle', 1600), _4('<p14:flip dir="r"/>', 1200), _4('<p14:doors dir="vert"/>', 1300), _c('drape', 1600)],
    'map':     [_c('origami', 2200)],
    'quiz':    [_4('<p14:switch dir="r"/>', 1300), _c('fracture', 1800), _4('<p14:prism dir="r"/>', 1300),
                _4('<p14:flythrough dir="in"/>', 1100), _c('wind', 1600)],
    'answers': [_c('prestige', 1800), _4('<p14:flip dir="r"/>', 1300)],
    'closing': [_c('airplane', 2400)],
}
_count = {}


EMPH = {'spin', 'pulse'}


class Ids:
    def __init__(self):
        self.n = 0

    def __call__(self):
        self.n += 1
        return self.n


def tgt(spid):
    return f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>'


def effect(ids, spid, fx, delay, node, grp):
    """عنصر p:par لحركة دخول واحدة."""
    own = ids()  # المعرّفات بترتيب ظهورها في الملف
    vis = (f'<p:set><p:cBhvr><p:cTn id="{ids()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>'
           f'{tgt(spid)}<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr>'
           f'<p:to><p:strVal val="visible"/></p:to></p:set>')
    fade = lambda d: (f'<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="{ids()}" dur="{d}"/>{tgt(spid)}</p:cBhvr></p:animEffect>')

    def prop(attr, frm, to, d, decel=False):
        return (f'<p:anim calcmode="lin" valueType="num"><p:cBhvr><p:cTn id="{ids()}" dur="{d}" fill="hold"{" decel=\"100000\"" if decel else ""}/>'
                f'{tgt(spid)}<p:attrNameLst><p:attrName>{attr}</p:attrName></p:attrNameLst></p:cBhvr>'
                f'<p:tavLst><p:tav tm="0"><p:val>{frm}</p:val></p:tav><p:tav tm="100000"><p:val>{to}</p:val></p:tav></p:tavLst></p:anim>')
    s = lambda v: f'<p:strVal val="{v}"/>'
    if fx == 'spin':  # دوران بطيء متكرر بلا نهاية (زخرفة)
        return (f'<p:par><p:cTn id="{own}" presetID="8" presetClass="emph" presetSubtype="0" repeatCount="indefinite" fill="hold" nodeType="{node}">'
                f'<p:stCondLst><p:cond delay="{delay}"/></p:stCondLst><p:childTnLst>'
                f'<p:animRot by="21600000"><p:cBhvr><p:cTn id="{ids()}" dur="24000" fill="hold"/>{tgt(spid)}'
                f'<p:attrNameLst><p:attrName>r</p:attrName></p:attrNameLst></p:cBhvr></p:animRot></p:childTnLst></p:cTn></p:par>')
    if fx == 'pulse':  # تكبير وتصغير سريع للتأكيد
        return (f'<p:par><p:cTn id="{own}" presetID="6" presetClass="emph" presetSubtype="0" fill="hold" nodeType="{node}">'
                f'<p:stCondLst><p:cond delay="{delay}"/></p:stCondLst><p:childTnLst>'
                f'<p:animScale><p:cBhvr><p:cTn id="{ids()}" dur="220" autoRev="1" repeatCount="2000" fill="hold"/>{tgt(spid)}</p:cBhvr>'
                f'<p:by x="106000" y="106000"/></p:animScale></p:childTnLst></p:cTn></p:par>')
    if fx == 'zoom':
        preset, sub = 53, 16
        body = vis + prop('ppt_w', '<p:fltVal val="0"/>', s('#ppt_w'), 500) + prop('ppt_h', '<p:fltVal val="0"/>', s('#ppt_h'), 500) + fade(500)
    elif fx == 'up':
        preset, sub = 42, 0
        body = vis + fade(700) + prop('ppt_x', s('#ppt_x'), s('#ppt_x'), 700, True) + prop('ppt_y', s('#ppt_y+.1'), s('#ppt_y'), 700, True)
    elif fx == 'wipe':
        preset, sub = 22, 2
        body = vis + f'<p:animEffect transition="in" filter="wipe(right)"><p:cBhvr><p:cTn id="{ids()}" dur="600"/>{tgt(spid)}</p:cBhvr></p:animEffect>'
    else:
        preset, sub = 10, 0
        body = vis + fade(600)
    g = ' grpId="0"' if grp else ''
    return (f'<p:par><p:cTn id="{own}" presetID="{preset}" presetClass="entr" presetSubtype="{sub}" fill="hold"{g} nodeType="{node}">'
            f'<p:stCondLst><p:cond delay="{delay}"/></p:stCondLst><p:childTnLst>{body}</p:childTnLst></p:cTn></p:par>')


def group(ids, items, spids, kinds, first_node):
    own = ids()
    out = ''
    for k, it in enumerate(items):
        node = first_node if k == 0 else 'withEffect'
        out += effect(ids, spids[it['n']], it['fx'], it['delay'], node, kinds[it['n']] == 'sp' and it['fx'] not in EMPH)
    return f'<p:par><p:cTn id="{own}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{out}</p:childTnLst></p:cTn></p:par>'


def timing(m, spids, kinds):
    if not m['steps'] and not m['triggers']:
        return '', set()
    ids = Ids()
    root = ids()
    used = set()
    seqs = ''
    if m['steps']:
        main = ids()
        pars = ''
        for st in m['steps']:
            used.update(i['n'] for i in st['items'] if i['fx'] not in EMPH)
            outer = ids()
            if st['auto']:
                cond = f'<p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="{main}"/></p:cond>'
                node = 'afterEffect'
            else:
                cond = '<p:cond delay="indefinite"/>'
                node = 'clickEffect'
            pars += (f'<p:par><p:cTn id="{outer}" fill="hold"><p:stCondLst>{cond}</p:stCondLst><p:childTnLst>'
                     f'{group(ids, st["items"], spids, kinds, node)}</p:childTnLst></p:cTn></p:par>')
        seqs += (f'<p:seq concurrent="1" nextAc="seek"><p:cTn id="{main}" dur="indefinite" nodeType="mainSeq"><p:childTnLst>{pars}</p:childTnLst></p:cTn>'
                 '<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
                 '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>')
    for tr in m['triggers']:
        used.update(i['n'] for i in tr['show'] if i['fx'] not in EMPH)
        on = spids[tr['on']]
        sid = ids()
        wrap = ids()
        inner = group(ids, tr['show'], spids, kinds, 'clickEffect')
        seqs += (f'<p:seq concurrent="1" nextAc="seek"><p:cTn id="{sid}" restart="whenNotActive" fill="hold" evtFilter="cancelBubble" nodeType="interactiveSeq">'
                 f'<p:stCondLst><p:cond evt="onClick" delay="0">{tgt(on)}</p:cond></p:stCondLst>'
                 '<p:endSync evt="end" delay="0"><p:rtn val="all"/></p:endSync><p:childTnLst>'
                 f'<p:par><p:cTn id="{wrap}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{inner}</p:childTnLst></p:cTn></p:par>'
                 f'</p:childTnLst></p:cTn><p:nextCondLst><p:cond evt="onClick" delay="0">{tgt(on)}</p:cond></p:nextCondLst></p:seq>')
    bld = ''.join(f'<p:bldP spid="{spids[n]}" grpId="0" animBg="1"/>' for n in sorted(used, key=lambda n: int(spids[n])) if kinds[n] == 'sp')
    xml = (f'<p:timing><p:tnLst><p:par><p:cTn id="{root}" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>{seqs}'
           f'</p:childTnLst></p:cTn></p:par></p:tnLst>{"<p:bldLst>" + bld + "</p:bldLst>" if bld else ""}</p:timing>')
    return xml, used


def frag(xml):
    return etree.fromstring(f'<root xmlns:p="{NS["p"]}" xmlns:a="{NS["a"]}" xmlns:r="{NS["r"]}" xmlns:mc="{MC}" xmlns:p14="{P14}" xmlns:p15="{P15}">{xml}</root>')[0]


def process_slide(xml, rels, m, slide_paths):
    tree = etree.fromstring(xml)
    spids, kinds, cnv = {}, {}, {}
    for el in tree.iter(P + 'cNvPr'):
        nm = el.get('name')
        spids[nm] = el.get('id')
        parent = el.getparent().getparent()
        kinds[nm] = 'pic' if parent.tag == P + 'pic' else 'sp'
        cnv[nm] = el
    # الخطوط: pptxgenjs يكتب مجموعة محارف صينية (charset -120) لخط cs، فإذا غاب الخط
    # استبدله PowerPoint بخط صيني وتشوّهت الحركات. نجعلها عربية (-78) ونحذف ea.
    for rpr in list(tree.iter(A + 'rPr')) + list(tree.iter(A + 'defRPr')) + list(tree.iter(A + 'endParaRPr')):
        lat = rpr.find(A + 'latin')
        if lat is None:
            continue
        for k in ('pitchFamily', 'charset'):
            lat.attrib.pop(k, None)
        ea = rpr.find(A + 'ea')
        if ea is not None:
            rpr.remove(ea)
        cs = rpr.find(A + 'cs')
        if cs is None:
            cs = etree.Element(A + 'cs')
            lat.addnext(cs)
        cs.attrib.clear()
        cs.set('typeface', lat.get('typeface'))
        cs.set('charset', '-78')
    # اتجاه الفقرات من اليمين لليسار
    for para in tree.iter(A + 'p'):
        ppr = para.find(A + 'pPr')
        if ppr is None:
            ppr = etree.Element(A + 'pPr')
            para.insert(0, ppr)
        ppr.set('rtl', '1')
    for bp in tree.iter(A + 'bodyPr'):
        bp.set('rtlCol', '1') if bp.get('rtlCol') else None
    # روابط الانتقال
    rtree = etree.fromstring(rels)
    nxt = max([int(r.get('Id')[3:]) for r in rtree if r.get('Id', '').startswith('rId') and r.get('Id')[3:].isdigit()] + [0])
    for nm, target in m['links'].items():
        if target is None:
            continue
        nxt += 1
        rid = f'rId{nxt}'
        rel = etree.SubElement(rtree, '{%s}Relationship' % REL_NS)
        rel.set('Id', rid)
        rel.set('Type', SLIDE_REL)
        rel.set('Target', slide_paths[target - 1])
        h = etree.SubElement(cnv[nm], A + 'hlinkClick')
        h.set(R + 'id', rid)
        h.set('action', 'ppaction://hlinksldjump')
    # الانتقال والحركات بعد clrMapOvr
    anchor = tree.find(P + 'clrMapOvr')
    if anchor is None:
        anchor = tree.find(P + 'cSld')
    for old in tree.findall(P + 'transition') + tree.findall(P + 'timing'):
        tree.remove(old)
    pool = TRANSITIONS[m['kind']]
    k = _count.get(m['kind'], 0)
    _count[m['kind']] = k + 1
    req, el, dur = pool[k % len(pool)]
    tr = frag(f'<mc:AlternateContent><mc:Choice Requires="{req}"><p:transition spd="slow" p14:dur="{dur}">{el}</p:transition></mc:Choice>'
              f'<mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>')
    anchor.addnext(tr)
    tim, _ = timing(m, spids, kinds)
    if tim:
        tr.addnext(frag(tim))
    out = etree.tostring(tree, xml_declaration=True, encoding='UTF-8', standalone=True)
    # نعلن mc وp14 على الجذر ليقرأ PowerPoint الانتقالات
    i = out.index(b'<p:sld ')
    root_tag = out[i:out.index(b'>', i)]
    if b'xmlns:mc=' not in root_tag:
        out = out[:i] + f'<p:sld xmlns:mc="{MC}" xmlns:p14="{P14}" xmlns:p15="{P15}" '.encode() + out[i + 7:]
    return out, etree.tostring(rtree, xml_declaration=True, encoding='UTF-8', standalone=True)


def dedupe_media(zin, names):
    """pptxgenjs ينسخ الصورة نفسها لكل شريحة؛ نبقي نسخة واحدة ونوجّه الروابط إليها."""
    import hashlib
    first, alias = {}, {}
    for nm in sorted(n for n in names if n.startswith('ppt/media/')):
        h = hashlib.md5(zin.read(nm)).hexdigest()
        if h in first:
            alias[nm.split('/')[-1]] = first[h].split('/')[-1]
        else:
            first[h] = nm
    return alias


def fix_rels(data, alias):
    if not alias:
        return data
    txt = data.decode('utf-8')
    for dup, keep in alias.items():
        txt = txt.replace(f'../media/{dup}"', f'../media/{keep}"')
    return txt.encode('utf-8')


def main(src, manifest, dst):
    mans = json.load(open(manifest, encoding='utf-8'))
    zin = zipfile.ZipFile(src)
    names = zin.namelist()
    alias = dedupe_media(zin, names)
    n = len(mans)
    slide_paths = [f'slide{i}.xml' for i in range(1, n + 1)]
    with zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED) as zout:
        done = {}
        for i in range(1, n + 1):
            sp, rp = f'ppt/slides/slide{i}.xml', f'ppt/slides/_rels/slide{i}.xml.rels'
            done[sp], done[rp] = process_slide(zin.read(sp), zin.read(rp), mans[i - 1], slide_paths)
        for nm in names:
            if nm.startswith('ppt/media/') and nm.split('/')[-1] in alias:
                continue
            data = done.get(nm, zin.read(nm))
            if nm.endswith('.rels'):
                data = fix_rels(data, alias)
            zout.writestr(zin.getinfo(nm), data)


if __name__ == '__main__':
    main(*sys.argv[1:4])
