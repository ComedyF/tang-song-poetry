"""Produce the static reader. See the adjacent editing notes and the published HTML in docs/."""
from editor import *
import hashlib
from urllib.parse import unquote
import repertoire
root=SITE/'reader'
def minij(o):return json.dumps(o,ensure_ascii=False,separators=(',',':'))
def checked(o):
 x=minij(o)
 assert not any(c in x for c in ['<','>','\u2028','\u2029']),x[:90]
 return x
aliases=dictfile('text/names.txt')
pt=read('check/artdata.json')
def decor(id,scene):
 (r,g,b),s,t=pt[id]
 dim=(.32*r+.49*g+.19*b)*.58+sum(s+t)*.07
 if scene in '烛灯星月' or dim<99 or scene in '雾雨暮' and dim<126 or scene in '秋雁松风殿舟' and dim<114:
  return 'moon' if scene in '月星' else 'ember' if r>b+12 else 'chamber' if scene in '烛灯夜殿' else 'twilight'
 return next(k for k,v in {'snow':'雪','frost':'霜云雨雾露','bamboo':'荷竹松山溪草林兰','river':'江水船舟潮涛帆酒秋关沙塞风暮雁钟','spring':'春柳花燕梅晨菊','palace':'殿'}.items()if scene in v)
def create():
 b,lore,music,missing,locs,authors,labels,known=parse(strict=True)
 assert len(b)==len(lore)==613 and not missing
 assert len(known)==len(music)==len(labels)==562
 focuses={}
 for row in P('art/focus.txt').read_text().splitlines():
  if not row.strip():continue
  key,*vals=row.split()
  for i,xy in enumerate(vals,int(key[1:])):
   if xy=='-':continue
   key2=key[0]+str(i)
   assert key2 not in focuses and re.fullmatch(r'\d{4}(?:/\d{2})?',xy),key2
   point,_,wide=xy.partition('/')
   focuses[key2]=[int(point[:2]),int(point[2:])]
   if wide:focuses[key2].append(int(wide))
 assert focuses.keys()==music.keys(),focuses.keys()^music.keys()
 assert set(aliases)<=authors.keys()
 assert list(b)==['T'+str(i+1)for i in range(313)]+['S'+str(i+1)for i in range(300)]
 calls=read('text/verified.json')
 people=read('old/persons.json');places=read('old/places.json')
 scans=read('text/books.json')
 facs={k:[('《宋词三百首笺》' if k=='S3' else '《唐诗三百首补注》第'+str(['T51','T57','T49','T66'].index(k)+1)+'册'),unquote(scans[k]['url'].split('?')[0])+'#page=']for k in ['T51','T57','T49','T66','S3']}
 def convertRef(x):
  if x in b:return lore[b[x]['id']]['refs'][0]
  if re.fullmatch(r'p\d+',x):return 'pgS3-'+x[1:]
  assert x in calls,x
  return x
 for r in P('text/authors.txt').read_text().splitlines():
  name,rs,bio,more,tie,tieNote,*moments=r.split('|')
  assert name not in people and name in authors,name
  refs=list(dict.fromkeys(convertRef(s)for s in rs.split(',')))
  times=[['生平线索',loc,date,note,date]for date,loc,note in (s.split('~') for s in moments)]
  people[name]=dict(bio=bio,tie=[name,tie,more,tieNote],refs=refs,times=times)
 assert set(authors)==set(people)
 for r in P('text/locations.txt').read_text().splitlines():
  name,x,y,today,*flag=r.split()
  assert name not in places and flag in [[],['*']],r
  places[name]=[float(x),float(y),today,bool(flag)]
 titles=collections.Counter((a['author'],a['title'])for a in b.values())
 # Cross-reading and primary source citations. Keep each facsimile first.
 def attach(k,code,item=None):
  rec=lore[b[k]['id']]
  assert k in b and (code in calls or item)
  if item:
   assert item[1].startswith('https://') and '"' not in item[1]
   prior=next((c for c,v in calls.items()if v==item),None)
   if prior:code=prior
   else:assert code not in calls;calls[code]=item
  # A whole volume may be mentioned as well as an individual text in it.
  if code in rec['refs'] or any(calls.get(c,[None,None])[1]==calls[code][1] for c in rec['refs']):return
  rec['refs'].append(code)
 for k,links in read('text/works.json').items():
  for item in links:
   code='lit'+hashlib.sha1(minij(item).encode()).hexdigest()[:10]
   attach(k,code,item)
 for k,entries in dictfile('text/see.txt').items():
  for x in entries.split():
   if x not in b:attach(k,x);continue
   assert x!=k
   a=b[x]
   title=a['title']+('·'+a['first'] if a['book']=='song' or titles[(a['author'],a['title'])]>1 else '')
   name=a['author']+'《'+title+'》 · 影印第 '+str(a['page'])+' 页'
   attach(k,'see'+x,[name,facs[a['src']][1]+str(a['page'])])
 checked(people);checked(places);checked(calls)
 for k,p in {**lore,**people}.items():
  assert len(p['tie'])==4
  for t in p['times']:assert t[1]=='?'or t[1]in places,(k,t)
  for x in p['refs']:
   if x in calls:continue
   doc,num=x[2:].split('-')
   assert doc in facs and 1<=int(num)<=scans[doc]['pagecount'],(k,x)
 old={a['id']:a for rows in read('old/leaves.json').values()for a in rows}
 leaves={'tang':[],'song':[]}
 packs={};legacy={};extra=dictfile('text/search.txt')
 for k,a in b.items():
  id=a['id'];w=lore[id]
  assert w['other'] in lore and id!=w['other'] and a['blocks']==[l[0]for l in w['lines']],(k,id)
  assert 0<=w['spot']<len(w['lines']) and all(len(u)==3 and '：' in u[2] for u in w['lines']),(k,'lines')
  assert a['cuts']==w.get('cuts',[]) and w['refs'][0].startswith('pg')
  if k in extra:a['alias']=(a['alias']+' '+extra[k]).strip()
  meta={k:a[k]for k in ['book','id','title','author','poem','first','alias','proem','form','vol','cuts']}
  meta['n']=a['pos']
  meta['score']=old.get(id,{}).get('score','')
  if titles[(a['author'],a['title'])]>1:meta['homonym']=1
  if a.get('old'):
   legacy[id]=w
  else:
   w['framing']=focuses[k]
   w['theme']=decor(id,w['scene'])
   group=id[0]+str((a['pos']-1)//12+1)
   packs.setdefault(group,{})[id]=w
   meta['pack']=group
  leaves[a['book']].append(meta)
 assert set(legacy)==set(old)
 assert set(extra)<=set(b)
 # Text for an open book is prefetched in small static gatherings. The first 51 URLs always work from this index.
 target=root/'pages';target.mkdir(exist_ok=True)
 for k,v in packs.items():(target/(k+'.json')).write_text(checked(v)+'\n')
 charset=set(checked(leaves)+checked(aliases)+checked(people)+checked(lore))
 conv={}
 rules=P('text/TSCharacters.txt')
 for line in rules.read_text().splitlines():
  f=line.split()
  if len(f)>1 and f[1] in charset and f[1]!=f[0] and len(f[0])==1 and len(f[1])==1:conv[f[0]]=f[1]
 conv.update(dict(zip('馀餘牀裏羣徵鴈絃歎谿週爲嬾姊霑蘋箇還羈閒','余余床里群征雁弦叹溪周为懒姊沾苹个还羁闲')))
 conv.update({'暱':'昵','揹':'背'})
 conv={k:conv.get(v,v) for k,v in conv.items() if k!=v}
 # Two strings keep the lookup table compact.
 byname=dict(leaves=leaves,lore=legacy,persons=people,places=places,citations=calls,facsimiles=facs,penNames=aliases,letterPairs=[''.join(conv.keys()),''.join(conv.values())])
 (root/'lore.js').write_text(''.join('const '+n+'='+checked(o)+';\n'for n,o in byname.items()))
 for n,o in dict(shelf=leaves,lore=lore,persons=people,places=places,citations=calls,pages=facs).items():js('check/'+n+'.json',o)
 js('text/edited.json',b)
 js('text/lore.json',lore)
 js('scores/patterns.json',music,True)
 repertoire.build()
 import catalogue, explore
 catalogue.write()
 explore.make_index(root,leaves,lore)
 print('compiled',len(lore),'articles,',len(people),'authors,',len(places),'places,',len(calls),'extra citations,',len(packs),'sets,',sum(len(w['lines'])for w in lore.values()),'units')
 print('palettes',collections.Counter(w['theme']for w in lore.values()))
if __name__=='__main__':create()
