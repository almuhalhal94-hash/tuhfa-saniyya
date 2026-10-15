"""إكمال عرض «دروس في التجويد» دون المساس بشرائح الشيخ الأصلية.
python3 build.py orig.pptx ayat.json out.pptx
"""
import copy
import os
import hashlib
import json
import random
import re
import sys
import zipfile
from xml.sax.saxutils import escape

from lxml import etree
from PIL import ImageFont
from pptx import Presentation
from pptx.util import Emu

sys.path.insert(0, sys.path[0])
from content import MAD_EXTRA, NEW, QUIZ  # noqa: E402

E = 914400
W, H = 13.333, 7.5
NS = {'p': 'http://schemas.openxmlformats.org/presentationml/2006/main',
      'a': 'http://schemas.openxmlformats.org/drawingml/2006/main',
      'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
P, A, R = ('{%s}' % NS[k] for k in 'par')
DECL = ' '.join(f'xmlns:{k}="{v}"' for k, v in NS.items())
MC = 'http://schemas.openxmlformats.org/markup-compatibility/2006'
P14 = 'http://schemas.microsoft.com/office/powerpoint/2010/main'
P15 = 'http://schemas.microsoft.com/office/powerpoint/2012/main'
FONT = 'Sakkal Majalla'
AR = lambda n: str(n).translate(str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩'))
LET = ['أ', 'ب', 'ج', 'د']

# ألوان الشيخ من قالب العرض
PEACH = '<a:schemeClr val="accent1"><a:lumMod val="20000"/><a:lumOff val="80000"/></a:schemeClr>'
PEACH2 = '<a:schemeClr val="accent1"><a:lumMod val="40000"/><a:lumOff val="60000"/></a:schemeClr>'
BLUE = '<a:schemeClr val="bg2"/>'
BLUEG = '<a:schemeClr val="bg2"><a:lumMod val="90000"/></a:schemeClr>'
SAGE = '<a:schemeClr val="accent6"><a:lumMod val="60000"/><a:lumOff val="40000"/></a:schemeClr>'
PINK = '<a:schemeClr val="accent3"><a:lumMod val="20000"/><a:lumOff val="80000"/></a:schemeClr>'
KHAKI = '<a:schemeClr val="accent5"><a:lumMod val="60000"/><a:lumOff val="40000"/></a:schemeClr>'
WHITE = '<a:schemeClr val="bg1"/>'
rgb = lambda c: f'<a:srgbClr val="{c}"/>'
QCOL = '0A6C6F'   # لون الآيات في النص
NAVY = '002060'

_font = ImageFont.truetype('/root/.fonts/Amiri-Bold.ttf', 100)


def text_w(s, pt):
    """عرض النص بالبوصة (تقدير بخط أميري، وخط سكّال مجلّة أضيق منه)."""
    return _font.getlength(s) / 100 * pt / 72 * 1.03


def lines_needed(s, w_in, pt):
    n = 0
    for para in s.split('\n'):
        words, cur = para.split(), ''
        n += 1
        for wd in words:
            t = (cur + ' ' + wd).strip()
            if text_w(t, pt) > w_in and cur:
                n += 1
                cur = wd
            else:
                cur = t
    return n


def text_h(s, w_in, pt, pad=0.12, lh=1.25):
    plain = s.replace('**', '')
    return lines_needed(plain, w_in - 0.3, pt) * pt * lh / 72 + pad


# ---------- نصوص ----------
def rpr(sz, b=True, col='181717', font=FONT):
    return (f'<a:rPr lang="ar-BH" sz="{int(sz * 100)}" b="{1 if b else 0}" dirty="0"><a:solidFill>{rgb(col)}</a:solidFill>'
            f'<a:latin typeface="{font}"/><a:cs typeface="{font}"/></a:rPr>')


def runs(s, sz, b=True, col='181717', hi='C00000', q=QCOL):
    """**...** بلون مميز، و﴿...﴾ بلون الآيات."""
    out = []
    for i, part in enumerate(s.split('**')):
        strong = i % 2 == 1
        for seg in re.split(r'(﴿[^﴾]*﴾)', part):
            if not seg:
                continue
            c = q if seg.startswith('﴿') else (hi if strong else col)
            out.append(f'<a:r>{rpr(sz, b or strong or seg.startswith("﴿"), c)}<a:t>{escape(seg)}</a:t></a:r>')
    return ''.join(out)


def paras(s, sz, algn='r', b=True, col='181717', lh=1.25, hi='C00000'):
    ps = []
    for line in s.split('\n'):
        ps.append(f'<a:p><a:pPr algn="{algn}" rtl="1"><a:lnSpc><a:spcPts val="{int(sz * lh * 100)}"/></a:lnSpc></a:pPr>'
                  f'{runs(line, sz, b, col, hi)}</a:p>')
    return ''.join(ps)


def body(ps, anchor='ctr', ins=0.06):
    i = int(ins * E)
    return (f'<p:txBody><a:bodyPr wrap="square" lIns="{i}" rIns="{i}" tIns="{int(i * .6)}" bIns="{int(i * .6)}" rtlCol="1" anchor="{anchor}"><a:noAutofit/></a:bodyPr>'
            f'<a:lstStyle/>{ps}</p:txBody>')


def bevel(prst='coolSlant', w=None):
    ww = f' w="{w}"' if w else ''
    return ('<a:scene3d><a:camera prst="orthographicFront"/><a:lightRig rig="threePt" dir="t"/></a:scene3d>'
            f'<a:sp3d><a:bevelT{ww} prst="{prst}"/></a:sp3d>')


class Slide:
    """يجمع أشكال الشريحة الجديدة بصيغة XML، والحركات والمحفّزات."""

    def __init__(self, kind):
        self.kind = kind
        self.xml = []
        self.nid = 100
        self.steps = []      # كل خطوة: قائمة معرّفات تظهر معًا بالنقر
        self.trig = []       # (معرّف الشكل المضغوط، [المعرّفات]، نوع الحركة)
        self.pics = []       # (معرّف، مسار، x, y, w, h)

    def id(self):
        self.nid += 1
        return self.nid

    def shape(self, x, y, w, h, geom='rect', fill=None, line=None, bev=None, txt='', name=None, style_ln=None, adj=''):
        i = self.id()
        f = f'<a:solidFill>{fill}</a:solidFill>' if fill else '<a:noFill/>'
        ln = line if line is not None else '<a:ln><a:noFill/></a:ln>'
        style = ''
        if style_ln:
            style = (f'<p:style><a:lnRef idx="2"><a:schemeClr val="{style_ln}"/></a:lnRef><a:fillRef idx="1"><a:schemeClr val="lt1"/></a:fillRef>'
                     f'<a:effectRef idx="0"><a:schemeClr val="{style_ln}"/></a:effectRef><a:fontRef idx="minor"><a:schemeClr val="dk1"/></a:fontRef></p:style>')
        self.xml.append(
            f'<p:sp><p:nvSpPr><p:cNvPr id="{i}" name="{name or f"Shape {i}"}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>'
            f'<p:spPr><a:xfrm><a:off x="{int(x * E)}" y="{int(y * E)}"/><a:ext cx="{int(w * E)}" cy="{int(h * E)}"/></a:xfrm>'
            f'<a:prstGeom prst="{geom}"><a:avLst>{adj}</a:avLst></a:prstGeom>{f}{ln}{bev or ""}</p:spPr>{style}'
            f'{txt or body("<a:p><a:endParaRPr lang=\"ar-BH\"/></a:p>")}</p:sp>')
        return i

    def line(self, x1, y1, x2, y2, arrow=True):
        i = self.id()
        x, y = min(x1, x2), min(y1, y2)
        fl = (' flipH="1"' if x2 < x1 else '') + (' flipV="1"' if y2 < y1 else '')
        tail = '<a:tailEnd type="triangle"/>' if arrow else ''
        self.xml.append(
            f'<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="{i}" name="Connector {i}"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr>'
            f'<p:spPr><a:xfrm{fl}><a:off x="{int(x * E)}" y="{int(y * E)}"/><a:ext cx="{int(abs(x2 - x1) * E)}" cy="{int(abs(y2 - y1) * E)}"/></a:xfrm>'
            f'<a:prstGeom prst="straightConnector1"><a:avLst/></a:prstGeom><a:ln w="19050">{tail}</a:ln></p:spPr>'
            '<p:style><a:lnRef idx="1"><a:schemeClr val="accent1"/></a:lnRef><a:fillRef idx="0"><a:schemeClr val="accent1"/></a:fillRef>'
            '<a:effectRef idx="0"><a:schemeClr val="accent1"/></a:effectRef><a:fontRef idx="minor"><a:schemeClr val="tx1"/></a:fontRef></p:style></p:cxnSp>')
        return i

    def pic(self, path, x, y, w, h):
        i = self.id()
        self.pics.append((i, path, x, y, w, h))
        return i

    # ---- عناصر بأسلوب الشيخ ----
    def title(self, s, y=0.18, sz=28):
        w = min(12.3, max(3.4, text_w(s, sz) + 0.8))
        return self.shape((W - w) / 2, y, w, 0.62, fill=SAGE, bev=bevel('divot', 139700),
                          txt=body(paras(s, sz, 'ctr'), ins=0.04))

    def defn(self, s, y, sz=18, x=0.45, w=None):
        w = w or (W - 2 * x)
        h = text_h(s, w, sz) + 0.06
        i = self.shape(x, y, w, h, fill=WHITE, line='<a:ln w="19050"><a:solidFill><a:schemeClr val="accent1"/></a:solidFill></a:ln>',
                       txt=body(paras(s, sz, 'just', b=False), ins=0.1))
        return i, y + h


# ---------- الحركات ----------
class Ids:
    def __init__(self):
        self.n = 0

    def __call__(self):
        self.n += 1
        return self.n


def tgt(s):
    return f'<p:tgtEl><p:spTgt spid="{s}"/></p:tgtEl>'


def eff(ids, spid, fx, node, delay=0):
    own = ids()
    vis = (f'<p:set><p:cBhvr><p:cTn id="{ids()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>'
           f'{tgt(spid)}<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>')
    if fx == 'split':   # «انقسام» عموديًا كما في شرائح الشيخ
        pre, sub = 16, 21
        bd = vis + f'<p:animEffect transition="in" filter="barn(inVertical)"><p:cBhvr><p:cTn id="{ids()}" dur="500"/>{tgt(spid)}</p:cBhvr></p:animEffect>'
    elif fx == 'zoom':
        pre, sub = 53, 16
        pr = lambda at: (f'<p:anim calcmode="lin" valueType="num"><p:cBhvr><p:cTn id="{ids()}" dur="400" fill="hold"/>{tgt(spid)}'
                         f'<p:attrNameLst><p:attrName>{at}</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst><p:tav tm="0"><p:val><p:fltVal val="0"/></p:val></p:tav>'
                         f'<p:tav tm="100000"><p:val><p:strVal val="#{at}"/></p:val></p:tav></p:tavLst></p:anim>')
        bd = vis + pr('ppt_w') + pr('ppt_h') + f'<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="{ids()}" dur="400"/>{tgt(spid)}</p:cBhvr></p:animEffect>'
    else:  # wipe
        pre, sub = 22, 2
        bd = vis + f'<p:animEffect transition="in" filter="wipe(right)"><p:cBhvr><p:cTn id="{ids()}" dur="500"/>{tgt(spid)}</p:cBhvr></p:animEffect>'
    return (f'<p:par><p:cTn id="{own}" presetID="{pre}" presetClass="entr" presetSubtype="{sub}" fill="hold" grpId="0" nodeType="{node}">'
            f'<p:stCondLst><p:cond delay="{delay}"/></p:stCondLst><p:childTnLst>{bd}</p:childTnLst></p:cTn></p:par>')


def timing(sl, sp_ids):
    if not sl.steps and not sl.trig:
        return ''
    ids = Ids()
    root = ids()
    seqs, used = '', []
    if sl.steps:
        main = ids()
        pars = ''
        for st in sl.steps:
            outer, inner = ids(), ids()
            items = ''.join(eff(ids, s, 'split', 'clickEffect' if k == 0 else 'withEffect') for k, s in enumerate(st))
            used += st
            pars += (f'<p:par><p:cTn id="{outer}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst>'
                     f'<p:par><p:cTn id="{inner}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{items}</p:childTnLst></p:cTn></p:par>'
                     '</p:childTnLst></p:cTn></p:par>')
        seqs += (f'<p:seq concurrent="1" nextAc="seek"><p:cTn id="{main}" dur="indefinite" nodeType="mainSeq"><p:childTnLst>{pars}</p:childTnLst></p:cTn>'
                 '<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
                 '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>')
    for on, show, fx in sl.trig:
        sid, wrap, inner = ids(), ids(), ids()
        items = ''.join(eff(ids, s, fx, 'clickEffect' if k == 0 else 'withEffect') for k, s in enumerate(show))
        used += show
        seqs += (f'<p:seq concurrent="1" nextAc="seek"><p:cTn id="{sid}" restart="whenNotActive" fill="hold" evtFilter="cancelBubble" nodeType="interactiveSeq">'
                 f'<p:stCondLst><p:cond evt="onClick" delay="0">{tgt(on)}</p:cond></p:stCondLst><p:endSync evt="end" delay="0"><p:rtn val="all"/></p:endSync><p:childTnLst>'
                 f'<p:par><p:cTn id="{wrap}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
                 f'<p:par><p:cTn id="{inner}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{items}</p:childTnLst></p:cTn></p:par>'
                 f'</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn><p:nextCondLst><p:cond evt="onClick" delay="0">{tgt(on)}</p:cond></p:nextCondLst></p:seq>')
    bld = ''.join(f'<p:bldP spid="{s}" grpId="0" animBg="1"/>' for s in sorted(set(used)) if s in sp_ids)
    return (f'<p:timing><p:tnLst><p:par><p:cTn id="{root}" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>{seqs}'
            f'</p:childTnLst></p:cTn></p:par></p:tnLst>{"<p:bldLst>" + bld + "</p:bldLst>" if bld else ""}</p:timing>')


# انتقالات الشرائح الجديدة (مثل الأعمال السابقة) تدور حسب النوع
_c = lambda prst, d: ('p15', f'<p15:prstTrans prst="{prst}"/>', d)
_4 = lambda el, d: ('p14', el, d)
TRANS = {
    'cover': [_c('curtains', 2400)],
    'goals': [_4('<p14:gallery dir="r"/>', 1600)],
    'content': [_c('peelOff', 1600), _4('<p14:conveyor dir="r"/>', 1300), _4('<p14:ferris dir="r"/>', 1300),
                _4('<p14:window dir="vert"/>', 1200), _4('<p14:pan dir="u"/>', 1000), _c('pageCurlDouble', 1600)],
    'qhead': [_4('<p14:honeycomb/>', 2400), _4('<p14:vortex dir="r"/>', 2400), _4('<p14:ripple/>', 1800)],
    'quiz': [_4('<p14:switch dir="r"/>', 1300), _c('fracture', 1600), _4('<p14:prism dir="r"/>', 1300),
             _4('<p14:flythrough dir="in"/>', 1100), _c('wind', 1500)],
    'closing': [_c('airplane', 2400)],
}
_tc = {}


def transition(kind):
    k = _tc.get(kind, 0)
    _tc[kind] = k + 1
    req, el, d = TRANS[kind][k % len(TRANS[kind])]
    return (f'<mc:AlternateContent xmlns:mc="{MC}"><mc:Choice xmlns:p14="{P14}" xmlns:p15="{P15}" Requires="{req}">'
            f'<p:transition spd="slow" p14:dur="{d}">{el}</p:transition></mc:Choice>'
            '<mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>')


# ---------- تخطيطات المحتوى ----------
def lay_cols(d):
    for scale in (1.3, 1.22, 1.15, 1.08, 1, .92, .85, .78, .72, .66):
        s = Slide('content')
        r = _cols(s, d, scale)
        if r <= 7.2:
            return s
    return s


def _cols(s, d, k):
    tid = s.title(d['title'])
    s.steps.append([tid])
    y = 0.95
    top_anchor = 0.8
    if d.get('defn'):
        did, y = s.defn(d['defn'], y, 18 * min(k, 1.15))
        s.steps.append([did])
        top_anchor = y
        y += 0.1
    cols = d['cols']
    n = len(cols)
    gap = 0.22
    cw = (W - 0.8 - gap * (n - 1)) / n
    bus = y + 0.18
    y0 = bus + 0.22
    xs = [W - 0.4 - (i + 1) * cw - i * gap for i in range(n)]
    hsz, isz, bsz = 24 * k, 18 * k, 16 * k
    lines = [s.line(W / 2, top_anchor, W / 2, bus, arrow=False)]
    if n > 1:
        lines.append(s.line(xs[0] + cw / 2, bus, xs[-1] + cw / 2, bus, arrow=False))
    s.steps.append(lines)
    bottom = y0
    for i, c in enumerate(cols):
        x = xs[i]
        group = [s.line(x + cw / 2, bus, x + cw / 2, y0)]
        hh = max(0.55, text_h(c['h'], cw, hsz, 0.14))
        group.append(s.shape(x, y0, cw, hh, 'roundRect', PEACH, bev=bevel('angle'), txt=body(paras(c['h'], hsz, 'ctr', col='FF0000'))))
        s.steps.append(group)
        yy = y0 + hh + 0.12
        for it in c['items']:
            g = []
            if it.get('h'):
                h1 = max(0.4, text_h(it['h'], cw, isz, 0.1))
                g.append(s.shape(x + 0.1, yy, cw - 0.2, h1, 'rect', BLUE, bev=bevel(), txt=body(paras(it['h'], isz, 'ctr', col='C00000'))))
                yy += h1 + 0.04
            h2 = text_h(it['t'], cw, bsz, 0.16)
            g.append(s.shape(x, yy, cw, h2, 'rect', BLUEG, bev=bevel(), txt=body(paras(it['t'], bsz, 'r'), anchor='t', ins=0.08)))
            yy += h2 + 0.12
            s.steps.append(g)
        bottom = max(bottom, yy)
    if d.get('foot'):
        fh = text_h(d['foot'], 11.6, 17 * k, 0.25, lh=1.55)
        s.steps.append([s.shape(0.85, bottom + 0.02, W - 1.7, fh, 'roundRect', PINK, bev=bevel('coolSlant', 165100),
                                txt=body(paras(d['foot'], 17 * k, 'ctr', lh=1.55)))])
        bottom += fh + 0.05
    return bottom


def lay_cards(d):
    for k in (1.3, 1.22, 1.15, 1.08, 1, .92, .85, .78, .72):
        s = Slide('content')
        if _cards(s, d, k) <= 7.2:
            return s
    return s


def _cards(s, d, k):
    s.steps.append([s.title(d['title'])])
    y = 0.98
    if d.get('defn'):
        did, y = s.defn(d['defn'], y, 18 * min(k, 1.15))
        s.steps.append([did])
        y += 0.12
    n = d.get('ncol', 3)
    gap = 0.2
    cw = (W - 0.8 - gap * (n - 1)) / n
    cards = d['cards']
    for r0 in range(0, len(cards), n):
        row = cards[r0:r0 + n]
        hh = max(max(0.5, text_h(c['h'], cw, 20 * k, 0.12)) for c in row)
        bh = max(text_h(c['t'], cw, 16 * k, 0.18) for c in row)
        for j, c in enumerate(row):
            x = W - 0.4 - (j + 1) * cw - j * gap
            a = s.shape(x, y, cw, hh, 'roundRect', PEACH, bev=bevel('angle'), txt=body(paras(c['h'], 20 * k, 'ctr', col='FF0000')))
            b = s.shape(x, y + hh + 0.03, cw, bh, 'rect', BLUEG, bev=bevel(), txt=body(paras(c['t'], 16 * k, 'r'), anchor='t', ins=0.08))
            s.steps.append([a, b])
        y += hh + bh + 0.03 + 0.16
    if d.get('foot'):
        fh = text_h(d['foot'], 11.6, 17 * k, 0.2)
        s.steps.append([s.shape(0.85, y, W - 1.7, fh, 'roundRect', PINK, bev=bevel('coolSlant', 165100), txt=body(paras(d['foot'], 17 * k, 'ctr')))])
        y += fh
    return y


def lay_table(d):
    for k in (1.3, 1.22, 1.15, 1.08, 1, .9, .82, .75):
        s = Slide('content')
        if _table(s, d, k) <= 7.2:
            return s
    return s


def _table(s, d, k):
    s.steps.append([s.title(d['title'])])
    y = 0.98
    if d.get('defn'):
        did, y = s.defn(d['defn'], y, 18 * min(k, 1.15))
        s.steps.append([did])
        y += 0.15
    ws = d['widths']
    tw = sum(ws)
    x0 = (W + tw) / 2   # يمين الجدول
    xs, x = [], x0
    for w in ws:
        x -= w
        xs.append(x)
    hs = 20 * k
    hh = max(text_h(t, ws[i], hs, 0.14) for i, t in enumerate(d['head']))
    s.steps.append([s.shape(xs[i], y, ws[i], hh, 'rect', KHAKI, line='<a:ln w="9525"><a:solidFill><a:schemeClr val="bg1"/></a:solidFill></a:ln>',
                            txt=body(paras(t, hs, 'ctr', col=NAVY))) for i, t in enumerate(d['head'])])
    y += hh
    bs = 18 * k
    for row in d['rows']:
        rh = max(0.42, max(text_h(t, ws[i], bs, 0.12) for i, t in enumerate(row)))
        cells = []
        for i, t in enumerate(row):
            fill = PEACH if i == 0 else (BLUE if i % 2 else WHITE)
            cells.append(s.shape(xs[i], y, ws[i], rh, 'rect', fill, line='<a:ln w="9525"><a:solidFill><a:srgbClr val="BFBFBF"/></a:solidFill></a:ln>',
                                 txt=body(paras(t, bs, 'ctr', b=(i == 0), col='C00000' if i == 0 else '181717'))))
        s.steps.append(cells)
        y += rh
    return y


def lay_ayat(d, AY):
    s = Slide('content')
    s.steps.append([s.title(d['title'])])
    did, y = s.defn(d['defn'], 0.98, 18)
    s.steps.append([did])
    y += 0.2
    cw, ch, gap = 6.05, 2.25, 0.2
    if d.get('foot'):
        ch = min(ch, (7.4 - y - 0.95 - gap) / 2)
    for i, it in enumerate(d['items']):
        r, c = divmod(i, 2)
        x = W - 0.45 - (c + 1) * cw - c * gap
        yy = y + r * (ch + gap)
        box = s.shape(x, yy, cw, ch, 'rect', BLUEG, bev=bevel())
        hd = s.shape(x + 0.2, yy + 0.1, cw - 0.4, 0.5, 'roundRect', PEACH, bev=bevel('angle'), txt=body(paras(it['h'], 20, 'ctr', col='FF0000')))
        im = AY[it['img']]
        sc = min((cw - 0.4) / im['w'], (ch - 1.05) / im['h'])
        pw, ph = im['w'] * sc, im['h'] * sc
        p = s.pic(im['path'], x + (cw - pw) / 2, yy + 0.65, pw, ph)
        lb = s.shape(x + 0.3, yy + ch - 0.42, cw - 0.6, 0.36, txt=body(paras(f'[سورة {it["note"]}]', 15, 'ctr', col='8A5A00')))
        s.steps.append([box, hd, p, lb])
    yb = y + 2 * (ch + gap)
    if d.get('foot'):
        fh = text_h(d['foot'], 11.6, 17, 0.2)
        s.steps.append([s.shape(0.85, yb, W - 1.7, fh, 'roundRect', PINK, bev=bevel('coolSlant', 165100), txt=body(paras(d['foot'], 17, 'ctr')))])
    return s


def lay_chain(d):
    s = Slide('content')
    s.steps.append([s.title(d['title'])])
    did, y = s.defn(d['defn'], 0.98, 17)
    s.steps.append([did])
    y += 0.15
    n = len(d['chain'])
    bh = min(0.55, (7.35 - y - 0.15 * (n - 1)) / n)
    gap = (7.35 - y - bh * n) / (n - 1)
    gap = min(gap, 0.32)
    bw = 8.6
    x = (W - bw) / 2
    prev = None
    for i, t in enumerate(d['chain']):
        fill = SAGE if i < 3 else (PEACH if i < 5 else BLUE)
        grp = []
        if prev is not None:
            grp.append(s.line(W / 2, prev, W / 2, y))
        grp.append(s.shape(x, y, bw, bh, 'roundRect', fill, bev=bevel('angle'), txt=body(paras(t, 20 if len(t) < 40 else 17, 'ctr', col=NAVY if i < 3 else '181717'))))
        s.steps.append(grp)
        prev = y + bh
        y += bh + gap
    return s


# ---------- الأسئلة ----------
def q_frame(s, bab, n):
    s.steps = []
    t = s.title(f'تقويم {bab} — السؤال {AR(n)}', sz=24)
    return t


def q_text(s, txt, y=0.98, sz=26):
    h = text_h(txt, 12.2, sz, 0.2)
    s.shape(0.55, y, W - 1.1, h, 'rect', WHITE, line='<a:ln w="19050"><a:solidFill><a:schemeClr val="accent1"/></a:solidFill></a:ln>',
            txt=body(paras(txt, sz, 'r', col=NAVY), ins=0.12))
    return y + h + 0.12


def q_ayah(s, im, y, maxh=1.0):
    sc = min(1, maxh / im['h'], 11.8 / im['w'])
    pw, ph = im['w'] * sc, im['h'] * sc
    s.pic(im['path'], (W - pw) / 2, y, pw, ph)
    s.shape(3.5, y + ph - 0.03, W - 7, 0.36, txt=body(paras(f'[{im["label"]}]', 15, 'ctr', col='8A5A00')))
    return y + ph + 0.4


def badge(s, x, y, ok, d=0.6):
    return s.shape(x, y, d, d, 'ellipse', rgb('00B050' if ok else 'FF0000'), line='<a:ln w="25400"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:ln>',
                   txt=body(paras('✓' if ok else '✗', 26, 'ctr', col='FFFFFF'), ins=0))


def hint(s, t='اضغط على الإجابة الصحيحة'):
    s.shape(0.35, 7.0, 4.2, 0.4, txt=body(paras('☚ ' + t, 15, 'l', b=False, col='7F7F7F')))


def quiz_mcq(bab, n, q, AY):
    _, txt, opts, ok, *rest = q
    s = Slide('quiz')
    q_frame(s, bab, n)
    y = q_text(s, txt)
    if rest:
        y = q_ayah(s, AY[rest[0]], y)
    order = list(range(4))
    random.Random(hashlib.md5(txt.encode()).hexdigest()).shuffle(order)
    gap = 0.3
    ow = (W - 1.1 - gap) / 2
    longest = max(text_h(f'{LET[0]}) {o}', ow - 0.8, 24, 0.25) for o in opts)
    oh = min(max(0.95, longest), (6.85 - y - gap) / 2)
    for k, oi in enumerate(order):
        r, c = divmod(k, 2)
        x = W - 0.55 - (c + 1) * ow - c * gap
        yy = y + 0.1 + r * (oh + gap)
        o = s.shape(x, yy, ow, oh, 'roundRect', PEACH, bev=bevel('angle'), txt=body(paras(f'{LET[k]})  {opts[oi]}', 24, 'r'), ins=0.15),
                    name=f'Option {LET[k]}')
        good = oi == ok
        show = [badge(s, x + 0.15, yy + (oh - 0.6) / 2, good)]
        if good:
            show.append(s.shape(x - 0.05, yy - 0.05, ow + 0.1, oh + 0.1, 'roundRect', line='<a:ln w="57150"><a:solidFill><a:srgbClr val="00B050"/></a:solidFill></a:ln>'))
        s.trig.append((o, show, 'zoom'))
    hint(s)
    return s


def quiz_tf(bab, n, q):
    s = Slide('quiz')
    q_frame(s, bab, n)
    y = q_text(s, 'ضع علامة (✓) أمام العبارة الصحيحة وعلامة (✗) أمام العبارة الخاطئة مع تصويب الخطأ:', sz=24)
    items = q[1]
    avail = 6.9 - y
    for st, ok, corr in items:
        sh = text_h(st, 10.3, 24, 0.22)
        ch = text_h('التصويب: ' + corr, 10.3, 19, 0.12) if corr else 0
        rh = sh + ch + 0.06
        stid = s.shape(2.45, y, W - 2.9, sh, 'rect', BLUEG, bev=bevel(), txt=body(paras(st, 24, 'r'), ins=0.12))
        br = s.shape(0.55, y + (sh - 0.75) / 2, 1.7, 0.75, 'roundRect', PEACH, bev=bevel('angle'), txt=body(paras('(      )', 24, 'ctr')), name='Bracket')
        show = [badge(s, 0.55 + (1.7 - 0.62) / 2, y + (sh - 0.62) / 2, ok, 0.62)]
        if corr:
            show.append(s.shape(2.45, y + sh + 0.02, W - 2.9, ch, txt=body(paras('**التصويب:** ' + corr, 19, 'r', col='C00000'), ins=0.1)))
        s.trig.append((br, show, 'zoom'))
        y += rh + max(0.15, (avail - 3 * rh) / 4)
    hint(s, 'اضغط على القوس لكشف الإجابة')
    return s


def quiz_ext(bab, n, q, AY):
    _, txt, img, ans = q
    s = Slide('quiz')
    q_frame(s, bab, n)
    y = q_text(s, txt)
    y = q_ayah(s, AY[img], y + 0.05, maxh=1.5)
    btn = s.shape(0.55, y + 0.1, 2.3, 0.65, 'roundRect', SAGE, bev=bevel('divot', 139700), txt=body(paras('الإجابة', 24, 'ctr')), name='Answer button')
    ah = text_h(ans, 9.6, 24, 0.3)
    a = s.shape(3.1, y + 0.1, W - 3.65, ah, 'roundRect', PINK, bev=bevel('coolSlant', 165100), txt=body(paras(ans, 24, 'r', col='C00000'), ins=0.15))
    s.trig.append((btn, [a], 'wipe'))
    hint(s, 'اضغط على «الإجابة» لكشفها')
    return s


def quiz_fill(bab, n, q):
    s = Slide('quiz')
    q_frame(s, bab, n)
    y = q_text(s, 'أكمل الفراغات الآتية:', sz=24)
    for st, ans in q[1]:
        sh = text_h(st, 10.3, 24, 0.22)
        s.shape(2.45, y, W - 2.9, sh, 'rect', BLUEG, bev=bevel(), txt=body(paras(st, 24, 'r'), ins=0.12))
        btn = s.shape(0.55, y + (sh - 0.6) / 2, 1.7, 0.6, 'roundRect', SAGE, bev=bevel('divot', 139700), txt=body(paras('الإجابة', 20, 'ctr')))
        a = s.shape(2.45, y + sh + 0.02, W - 2.9, 0.5, txt=body(paras('**الإجابة:** ' + ans, 22, 'r', col='C00000'), ins=0.1))
        s.trig.append((btn, [a], 'wipe'))
        y += sh + 0.55 + 0.25
    hint(s, 'اضغط على «الإجابة» لكشفها')
    return s


def quiz_head(bab, count, logo):
    s = Slide('qhead')
    s.pic(logo, 0.5, 1.3, 4.4, 4.4)
    t = s.shape(5.3, 1.2, 7.5, 1.0, 'roundRect', SAGE, bev=bevel('divot', 139700), txt=body(paras('اختبر فهمك', 44, 'ctr', col=NAVY)))
    b = s.shape(5.3, 2.5, 7.5, 1.2, 'roundRect', PEACH, bev=bevel('angle'), txt=body(paras(f'تقويم {bab}', 34, 'ctr', col='C00000')))
    c = s.shape(5.3, 4.0, 7.5, 1.7, 'rect', BLUEG, bev=bevel(),
                txt=body(paras(f'{AR(count)} أسئلة على نمط أسئلة اختبار المستويات\nاضغط على الإجابة لتعرف صوابها', 24, 'ctr', b=False)))
    s.steps = [[t], [b], [c]]
    return s


# ---------- البناء ----------
def main(src, ayat_json, dst):
    AY = json.load(open(ayat_json, encoding='utf-8'))
    prs = Presentation(src)
    orig = list(prs.slides)
    n0 = len(orig)
    L_TITLE = orig[45].slide_layout
    L_CONTENT = orig[46].slide_layout
    # شعار المصحف من غلاف الشيخ
    logo = os.path.join(os.path.dirname(os.path.abspath(dst)), '_logo.jpg')
    for rel in orig[45].part.rels.values():
        if 'image' in rel.reltype and rel.target_part.partname.endswith('image3.jpeg'):
            open(logo, 'wb').write(rel.target_part.blob)
    built = []   # (slide, Slide-object or None, kind)

    def clear(sl):
        for ph in list(sl.placeholders):
            ph._element.getparent().remove(ph._element)

    def materialize(obj):
        sl = prs.slides.add_slide(L_CONTENT)
        clear(sl)
        tree = sl.shapes._spTree
        for x in obj.xml:
            tree.append(etree.fromstring(f'<root {DECL}>{x}</root>')[0])
        sp_ids = {int(re.search(r'id="(\d+)"', x).group(1)) for x in obj.xml if x.startswith('<p:sp>')}
        for i, path, x, y, w, h in obj.pics:
            pic = sl.shapes.add_picture(path, Emu(int(x * E)), Emu(int(y * E)), Emu(int(w * E)), Emu(int(h * E)))
            pic._element.nvPicPr.cNvPr.set('id', str(i))
        built.append((sl, obj.kind, timing(obj, sp_ids)))
        return sl

    def clone(src_slide, kind, edit):
        sl = prs.slides.add_slide(src_slide.slide_layout)
        clear(sl)
        tree = sl.shapes._spTree
        rid = {}
        for rel in src_slide.part.rels.values():
            if 'image' in rel.reltype:
                rid[rel.rId] = sl.part.relate_to(rel.target_part, rel.reltype)
        for el in src_slide.shapes._spTree:
            if el.tag in (P + 'nvGrpSpPr', P + 'grpSpPr'):
                continue
            c = copy.deepcopy(el)
            for b in c.iter(A + 'blip'):
                b.set(R + 'embed', rid[b.get(R + 'embed')])
            tree.append(c)
        edit(sl)
        tm = src_slide._element.find(P + 'timing')
        built.append((sl, kind, etree.tostring(tm, encoding='unicode') if tm is not None else ''))
        return sl

    def set_text(sl, spid, text, size=None):
        for sp in sl.shapes:
            if sp.shape_id == spid:
                p = sp.text_frame.paragraphs[0]
                rs = p.runs
                rs[0].text = text
                if size:
                    rs[0].font.size = Emu(size * 12700)
                for r in rs[1:]:
                    r._r.getparent().remove(r._r)
                for extra in sp.text_frame.paragraphs[1:]:
                    extra._p.getparent().remove(extra._p)
                return
        raise KeyError(spid)

    def cover(title):
        return clone(orig[45], 'cover', lambda sl: set_text(sl, 2, title, 28 if len(title) > 26 else None))

    def goals(gs):
        src = orig[40] if len(gs) == 3 else orig[46]
        ids = [5, 8, 6] if len(gs) == 3 else [8, 6]

        def ed(sl):
            for k, g in enumerate(gs):
                set_text(sl, ids[k], f'{k + 1}. {g}')
        return clone(src, 'goals', ed)

    def layout(d):
        return {'cols': lay_cols, 'cards': lay_cards, 'table': lay_table, 'chain': lay_chain}.get(d['kind'], lambda x: lay_ayat(x, AY))(d)

    def quiz(key):
        Q = QUIZ[key]
        bab = 'باب ' + Q['title'] if not Q['title'].startswith('باب') else Q['title']
        slides = [materialize(quiz_head(bab, len(Q['q']), logo))]
        for n, q in enumerate(Q['q'], 1):
            if q[0] == 'mcq':
                o = quiz_mcq(bab, n, q, AY)
            elif q[0] == 'tf':
                o = quiz_tf(bab, n, q)
            elif q[0] == 'ext':
                o = quiz_ext(bab, n, q, AY)
            else:
                o = quiz_fill(bab, n, q)
            slides.append(materialize(o))
        return slides

    # ترتيب الشرائح النهائي
    order = []
    after = {}
    for key, Q in QUIZ.items():
        if 'after' in Q:
            after.setdefault(Q['after'], []).append(key)
    mad = [materialize(layout(d)) for d in MAD_EXTRA]
    for i, sl in enumerate(orig, 1):
        order.append(sl)
        if i == 39:
            order += mad
        for key in after.get(i, []):
            order += quiz(key)
    for L in NEW:
        order.append(cover(L['title'] if len(L['title']) < 40 else 'ما ينبغي مراعاته برواية حفص من طريق الشاطبية'))
        order.append(goals(L['goals']))
        for d in L['slides']:
            order.append(materialize(layout(d)))
        order += quiz(L['key'])
    # الختام
    s = Slide('closing')
    s.pic(logo, 0.6, 1.2, 4.0, 4.0)
    a = s.shape(5.0, 0.9, 7.8, 1.1, 'roundRect', SAGE, bev=bevel('divot', 139700), txt=body(paras('تم بحمد الله وتوفيقه', 44, 'ctr', col=NAVY)))
    b = s.shape(5.0, 2.25, 7.8, 0.9, 'roundRect', PEACH, bev=bevel('angle'), txt=body(paras('نسأل اللهَ أن يجعله خالصًا لوجهه الكريم', 30, 'ctr', col='C00000')))
    c = s.shape(5.0, 3.45, 7.8, 0.8, 'rect', BLUE, bev=bevel(), txt=body(paras('إعداد: فلاح طايل شاجرة', 30, 'ctr', col=NAVY)))
    d_ = s.shape(5.0, 4.55, 7.8, 1.2, 'rect', BLUEG, bev=bevel(),
                 txt=body(paras('المرجع: كتاب «عمدة البيان» للشيخ محمد سعيد الأفغاني رحمه الله\nالطبعة الحادية عشرة ١٤٣٩هـ - ٢٠١٨م', 20, 'ctr', b=False)))
    s.steps = [[a], [b], [c], [d_]]
    order.append(materialize(s))

    # إعادة الترتيب
    lst = prs.slides._sldIdLst
    by_id = {int(el.get('id')): el for el in lst}
    want = [sl.slide_id for sl in order]
    for el in list(lst):
        lst.remove(el)
    for sid in want:
        lst.append(by_id[sid])
    assert len(lst) == len(prs.slides._sldIdLst)

    # علامة لكل شريحة جديدة لنضيف لها الانتقال والحركات بعد الحفظ
    extra = {}
    for k, (sl, kind, tim) in enumerate(built):
        mark = f'gen{k}'
        sl._element.find(P + 'cSld').set('name', mark)
        extra[mark] = (transition(kind), tim)
    prs.save(dst + '.tmp')

    zin = zipfile.ZipFile(dst + '.tmp')
    with zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED) as zout:
        for info in zin.infolist():
            data = zin.read(info.filename)
            if re.match(r'ppt/slides/slide\d+\.xml$', info.filename):
                txt = data.decode('utf-8')
                m = re.search(r'<p:cSld name="(gen\d+)"', txt)
                if m:
                    tr, tim = extra[m.group(1)]
                    txt = re.sub(r'<p:timing>.*?</p:timing>', '', txt, flags=re.S)
                    txt = re.sub(r'<p:cSld name="gen\d+"', '<p:cSld', txt)
                    ins = tr + tim
                    if '<p:clrMapOvr>' in txt:
                        txt = re.sub(r'(</p:clrMapOvr>|<p:clrMapOvr\s*/>)', lambda mm: mm.group(1) + ins, txt, count=1)
                    else:
                        txt = txt.replace('</p:cSld>', '</p:cSld>' + ins, 1)
                    data = txt.encode('utf-8')
            zout.writestr(info, data)
    os.remove(dst + '.tmp')
    os.remove(logo)
    print('slides:', len(order), 'new:', len(order) - n0)


if __name__ == '__main__':
    main(*sys.argv[1:4])
