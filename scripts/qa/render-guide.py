# Render the guide, read on which page each part starts, write those numbers into the contents, render again.
# Needs: pip install pypdf (already present in cloud sessions).
import subprocess, re, pypdf, os
here=os.path.dirname(os.path.abspath(__file__))
d=os.path.join(here,'..','..','docs','finale')+os.sep
def render(): subprocess.run(['node',os.path.join(here,'render-guide.cjs')],check=True)
def starts():
    r=pypdf.PdfReader(d+'Unisay-Finale-Preparation-Guide.pdf'); out={}
    for i,p in enumerate(r.pages,1):
        m=re.match(r'\s*PART (\d+)', p.extract_text() or '')
        if m: out[int(m.group(1))]=i
    return out, len(r.pages), [len((p.extract_text() or '')) for p in r.pages]
render(); st,n,_=starts()
s=open(d+'guide.html',encoding='utf-8').read()
for part,page in st.items():
    s=re.sub(r'(<div><b>%d\. [^<]*</b><span>)\d+(</span></div>)' % part, r'\g<1>%d\g<2>' % page, s)
open(d+'guide.html','w',encoding='utf-8').write(s)
render(); st2,n2,chars=starts()
print('pages',n2,'starts',st2, 'stable', st==st2)
print('text per page', chars)
