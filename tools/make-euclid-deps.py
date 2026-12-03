"""Read every proposition's citations ([Prop. b.n]) out of Fitzpatrick's Elements and write euclid-deps.js:
window.EUCLID_DEPS = {"b.n": [the propositions its proof cites], ...} for all 465 propositions of Books 1-13.
Run: pdftotext -layout Elements_Text_Fitzpatrick.pdf /tmp/fitz/E.txt && python3 tools/make-euclid-deps.py
Fitzpatrick's own footnotes are skipped; citations split over two lines are joined; links to later propositions are
dropped except the two that are in Euclid's text (10.10 uses 10.11; 10.44 uses the lemma after 10.59)."""
import re,json,sys,collections
T=open('/tmp/fitz/E.txt').read().split('\n')
book=0;prop=None;deps=collections.OrderedDict();EXP=[48,14,37,16,25,33,39,27,36,115,39,18,18]
hdr=re.compile(r'ELEMENTS BOOK (\d+)\s*$');ph=re.compile(r'\s(?:Proposition)\s+(\d+)\s*[†‡∗*]*\s*$')
br=re.compile(r'\[([^\[\]]*?(?:Prop|Def|Post|C\.N)[^\[\]]*?)\]')
foot=False
NEXT={}
for i in range(len(T)-1):
  for k in range(i+1,min(i+6,len(T))):
    if T[k].strip() and not hdr.search(T[k]) and not re.fullmatch(r'\s*\d+\s*',T[k]):NEXT[id(T[i])]=T[k];break
for line in T:
  m=hdr.search(line)
  if '\f' in line or re.search(r'[\u0370-\u03ff\u1f00-\u1fff]',line) or re.match(r'\s{20,}\S',line):foot=False
  if re.match(r'\s*[†‡§]',line.replace('\f','')):foot=True
  if m:
    foot=False
    b=int(m.group(1))
    if b!=book:book=b;prop=None
    continue
  m=ph.search(line)
  if m and book:
    foot=False;n=int(m.group(1));prop=(book,n);deps.setdefault(f"{book}.{n}",[]);continue
  if not prop or foot:continue
  m2=re.search(r'\[([^\[\]]*)$',line)
  if m2 and re.search(r'Prop|Def',m2.group(1)):
    j=T.index(line) if False else None
    nxt=NEXT.get(id(line))
    if nxt:
      c=re.search(r'([0-9][0-9., a-zA-Z]*?)\]',nxt)
      if c:line=line+' '+c.group(1)+']'
  for b in br.findall(line):
    mode=None
    for part in re.split(r',|;',b):
      if re.search(r'Prop',part):mode='p'
      elif re.search(r'Def|Post|C\.N',part):mode='x'
      for x in re.findall(r'(\d+)\.(\d+)',part):
        if mode=='p':
          k=f"{int(x[0])}.{int(x[1])}";me=f"{prop[0]}.{prop[1]}"
          if k!=me and k not in deps[me]:deps[me].append(k)
cnt=collections.Counter(int(k.split('.')[0]) for k in deps)
print([cnt[i] for i in range(1,14)]);print(EXP)
bad=[(k,v) for k,v in deps.items() for d in v if d not in deps or (int(d.split('.')[0]),int(d.split('.')[1]))>(int(k.split('.')[0]),int(k.split('.')[1]))]
print('forward/unknown refs',len(bad),bad[:12])
json.dump(deps,open('/tmp/fitz/deps.json','w'))
print(sum(len(v) for v in deps.values()),'edges')
key=lambda k:tuple(map(int,k.split('.')))
KEEP={('10.10','10.11'),('10.44','10.59')}
for k in deps:deps[k]=[d for d in deps[k] if key(d)<key(k) or (k,d) in KEEP]
json.dump(deps,open('/tmp/fitz/deps.json','w'))
open('euclid-deps.js','w').write('/* made by tools/make-euclid-deps.py from Fitzpatrick */\nwindow.EUCLID_DEPS='+json.dumps(deps,separators=(',',':'))+';\n')
print('final',sum(len(v) for v in deps.values()),'edges')
# compare Book I with the game's own uses
