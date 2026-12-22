import sys
from pptx import Presentation
from pptx.util import Emu
p=Presentation(sys.argv[1])
for i,s in enumerate(p.slides,1):
    note=None; rows=[]
    for sh in s.shapes:
        try: f=sh.fill.fore_color.rgb if sh.fill.type==1 else None
        except: f=None
        if f is not None and str(f).lower()=='fff7e0': note=sh
        if f is not None and str(f).lower()=='e9f4ee' and sh.width<Emu(2.1*914400): rows.append(sh)
    if note and rows:
        b=max(r.top+r.height for r in rows)
        if b>note.top: print('slide',i,'overlap %.2f in'%((b-note.top)/914400))
