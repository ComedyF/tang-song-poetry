"""Check manuscript, compile translations, essays, reading cues, performances, score notation.
The source file text/base.json records the selected order, foliations and the stable public addresses."""
from pathlib import Path
import re,json,collections,unicodedata as ud,sys
import os
P=Path
HERE=P(__file__).resolve().parent
os.chdir(HERE)
SITE=P(os.environ.get('SHIJING_SITE',HERE.parents[2]/'docs')).resolve()
def read(f):return json.loads(P(f).read_text())
def js(f,o,pretty=False):P(f).write_text(json.dumps(o,ensure_ascii=False,indent=1 if pretty else None,separators=None if pretty else (',',':'))+'\n')
def pure(s):return ''.join(x for x in s if ud.category(x).startswith('L'))
def strip(t):return t.strip().replace('﹏','')
def dictfile(f):
 if not P(f).exists():return {}
 return dict(l.split(' ',1) for l in P(f).read_text().splitlines()if l.strip() and not l.startswith('#'))
def parse(root='book',strict=False):
 b=read('text/base.json')
 lore=read('old/lore.json')
 oldplaces=read('old/places.json')
 oldpeople=read('old/persons.json')
 music={};missing=[];scenes={};source={};places=collections.defaultdict(list);people=collections.defaultdict(list)
 cues=dictfile('text/supplement.txt')
 titles=dictfile('text/titles.txt')
 sections=dictfile('text/sections.txt')
 known=collections.defaultdict(list);labels=collections.defaultdict(list)
 for k,a in b.items():
  id=a['id'];new=not a.get('old')
  if k in titles:a['title']=titles[k]
  if k in sections:a['cuts']=[int(x) for x in sections[k].split()]
  key='pg'+a['src']+'-'+str(a['page'])
  source[id]=key
  people[a['author']].append(k)
  if not new:
   w=lore[id];w['refs']=[key]+w['refs']
   if a['cuts']:w['cuts']=a['cuts']
   if k=='S76':
    a['proem']='余七岁时见眉州老尼，姓朱，忘其名，年九十岁。自言尝随其师入蜀主昶宫中。一日大热，蜀主与花蕊夫人夜纳凉摩诃池上，作一词。朱具能记之。今四十年，朱已死久矣，人无知此词者，但记其首两句。暇日寻味，岂《洞仙歌》乎？乃为足之云。'
    w['story'][1]=w['story'][1].replace('另一传本的小序','小序').replace('眉山','眉州')
    w['story'][2]='选本保留了这段小序，又在笺语里收录对蜀宫旧词的不同说法。纳凉的场景要经过老尼的讲述、孩子的记忆和成年人的补写，才到了我们眼前。'
    w['tie'][3]=w['tie'][3].replace('另本小序','词前小序')
    w['times'][0][3]='小序里，给孩子讲述旧歌的是一位眉州老尼。这里标出眉州的治所，词中纳凉的场景另在蜀宫。'
    w['times'][0][0]='人物地望'
    w['times'][0][2]='讲故事的眉州老尼'
   if k=='T217':w['story']=[s.replace('这次试读的刻本','本书所据的刻本') for s in w['story']]
   continue
  f=P(root)/(k+'.txt')
  if not f.exists():missing.append(k);continue
  lines=[strip(u) for u in f.read_text().strip().splitlines() if u.strip()]
  kk,num,other,theme,inst,mel,name=lines.pop(0).split()
  assert kk=='@'+k and other in b and other!=k,(kk,other,k)
  assert re.fullmatch(r'[qhzxdpwbuk]+1[0-8]',inst),(k,inst)
  assert re.fullmatch(r'[1-9.]{5,}',mel),(k,mel)
  known[mel].append(k);labels[name].append(k)
  scenes[id]=theme
  music[k]=dict(id=id,key=k,title=name,poem=a['title'],instruments=inst[:-2],sec=int(inst[-2:]),melody=mel,scene=theme)
  raw='\n'.join(a['blocks'])
  if k in cues:lines.insert(0,'!'+cues[k])
  while lines and lines[0][0] in ('!','+'):
   l=lines.pop(0)
   if l[0]=='+':a['alias']=(a['alias']+' '+l[1:]).strip();continue
   for patch in l[1:].split():
    left,right=patch.split('=')
    left=left.replace('§',chr(10))
    assert left in raw,(k,left,right,raw[:60])
    raw=raw.replace(left,right.replace('~','\n').replace('_',''))
  a['blocks']=raw.splitlines()
  a['poem']=raw
  a['first']=re.split(r'[，。！？：、；]',raw.replace('《','').replace('》',''))[0].strip()
  n=len(a['blocks']);spot=int(num)-1
  assert n==len(lines)-6 and 0<=spot<n,(k,len(lines)-6,n,spot)
  units=[]
  for j,sourceText in enumerate(a['blocks']):
   tr,term,explain=lines[j].split(' ',2)
   assert tr and term and explain and sourceText and len(term)<20,(k,j,term)
   units.append([sourceText,tr,term+'：'+explain])
  readp,story,act,qa,tie,event=[x[1:].split('|')for x in lines[-6:]]
  assert ''.join(x[0] for x in lines[-6:])=='赏事戏问系地'and tuple(map(len,[readp,story,act,qa,event]))==(3,3,5,2,4),(k,lines[-6:])
  act=act[:2]+[x.split('~')for x in act[2:]]
  assert all(len(u)==2 and '/' in u[1] for u in act[2:]),(k,act)
  if len(tie)==3:tie=[a['author']]+tie
  assert len(tie)==4,(k,tie)
  loc,yr,h,desc=event
  if loc not in oldplaces and loc!='?':places[loc].append(k)
  if yr in ('?','唐','宋'):yr=('唐'if k[0]=='T'else'宋')+'代·未系年'
  tp='取景线索' if loc=='?' else '诗中地理' if k[0]=='T'else '词中地理'
  if re.match(r'\d{3,4}年',yr):tp='创作线索'
  if len(a['cuts']):assert sorted(set(a['cuts']))==a['cuts'] and 0<a['cuts'][0] and a['cuts'][-1]<n,(k,n,a['cuts'])
  lore[id]=dict(scene=theme,spot=spot,other=b[other]['id'],refs=[key],times=[[tp,loc,h,desc,yr]],lines=units,read=readp,story=story,act=act,qa=qa,tie=tie,cuts=a['cuts'])
  if a['cuts']:lore[id]['half']=a['cuts'][0]
  assert not any(i in str(lore[id]) for i in ('<','>','&','待补充','占位符','暂无内容')),k
 if strict:assert not missing,missing
 return b,lore,music,missing,places,people,labels,known
if __name__=='__main__':
 b,lore,music,missing,places,people,labels,known=parse()
 print('New',len(music),'old',len(lore)-len(music),'pending',len(missing),'places',len(places),'authors',len(people))
 for key,d in [('title',labels),('motif',known)]:
  print(key,'reused',[(n,'/'.join(v))for n,v in d.items()if len(v)>1][:30])
 P('check/places.txt').write_text('\n'.join(k+' '+' '.join(v)for k,v in places.items()))
 P('check/people.txt').write_text('\n'.join(k+' '+' '.join(v)for k,v in people.items()))
 js('scores/patterns.json',music,True)
 js('text/edited.json',b)
 js('text/lore.json',lore)
