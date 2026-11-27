#!/usr/bin/env python3
"""Dependency-free static checks. Node is optional for JS syntax checks."""
import json, re, shutil, subprocess, sys, tempfile, zipfile
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
ROOT=Path(__file__).resolve().parents[1]; SITE=ROOT/'site'; errors=[]; counts={}; skips=[]
def check(ok,msg):
    if not ok: errors.append(msg)
class Page(HTMLParser):
    def __init__(self): super().__init__(convert_charrefs=False); self.links=[]; self.scripts=[]; self.active=False; self.buf=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag in ('a','link','script','img','source'):
            for k in ('href','src'):
                if a.get(k):self.links.append(a[k])
        if tag=='script' and not a.get('src') and a.get('type','text/javascript') in ('text/javascript','application/javascript','module'):
            self.active=True;self.buf=[]
    def handle_data(self,data):
        if self.active:self.buf.append(data)
    def handle_endtag(self,tag):
        if tag=='script' and self.active:self.scripts.append(''.join(self.buf));self.active=False

def resolve(page,ref):
    u=urlsplit(ref)
    if u.scheme or u.netloc or not u.path:return None
    p=(SITE/unquote(u.path.lstrip('/'))) if u.path.startswith('/') else (page.parent/unquote(u.path))
    p=p.resolve();check(p.is_relative_to(SITE.resolve()),f'Link escapes site: {page.name} {ref}')
    return p/'index.html' if p.is_dir() else p
node=shutil.which('node'); pages={}; scripts=[]
for f in SITE.rglob('*.html'):
    parser=Page();parser.feed(f.read_text());pages[f]=parser
    for ref in parser.links:
        p=resolve(f,ref)
        if p:check(p.is_file(),f'Missing local asset: {f.relative_to(ROOT)} -> {ref}')
    scripts.extend((f'{f.relative_to(ROOT)} script {i}',s) for i,s in enumerate(parser.scripts,1))
for f in SITE.rglob('*.js'):scripts.append((str(f.relative_to(ROOT)),f.read_text()))
if node:
    with tempfile.TemporaryDirectory() as d:
        for i,(name,code) in enumerate(scripts):
            p=Path(d)/f'{i}.js';p.write_text(code);r=subprocess.run([node,'--check',str(p)],capture_output=True,text=True)
            check(r.returncode==0,f'JavaScript syntax: {name}: {r.stderr[:300]}')
else:skips.append('Node unavailable: JavaScript syntax NOT RUN')
manifest=json.loads((SITE/'manifest.webmanifest').read_text())
for i in manifest['icons']:check((SITE/i['src']).is_file(),'Missing manifest icon: '+i['src'])
for k in ('name','start_url','scope','display'):check(bool(manifest.get(k)),f'Manifest missing {k}')
sw=(SITE/'sw.js').read_text();m=re.search(r'FILES\s*=\s*(\[.*?\])',sw,re.S)
check(bool(m),'Cannot parse SW FILES list')
files=json.loads(m.group(1)) if m else []
for ref in files:
    p=resolve(SITE/'index.html',ref);check(p is not None and p.is_file(),'Missing SW precache entry '+ref)
home=SITE/'index.html';tools=sorted((SITE/'tools').glob('*/index.html'));home_targets={resolve(home,r) for r in pages[home].links}
for t in tools:
    check(t.resolve() in home_targets,f'Tool not linked: {t.relative_to(SITE)}')
    check('./'+t.relative_to(SITE).as_posix() in files,f'Tool not cached: {t.relative_to(SITE)}')
for z in (ROOT/'releases').rglob('*.zip'):
    try:
        with zipfile.ZipFile(z) as f:check(f.testzip() is None,'Corrupt ZIP: '+z.name)
    except Exception as e:errors.append(str(e))
for s in (ROOT/'.agents/skills').glob('*/SKILL.md'):
    h=s.read_text();check(h.startswith('---\nname: '+s.parent.name+'\n') and '\ndescription:' in h,'Invalid skill header '+s.parent.name)
print(f'Static inventory: {len(tools)} tools, {len(pages)} HTML pages, {len(scripts)} JS scripts, {len(files)} precache entries.')
for s in skips: print('NOT RUN:',s)
for e in errors:print('FAIL:',e)
print('PASS: static checks' if not errors else f'FAIL: {len(errors)} static checks')
print('NOT RUN by this script: browser interactions, device APIs, offline/update behavior, live deployment.')
sys.exit(bool(errors))
