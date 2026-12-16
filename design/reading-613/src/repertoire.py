import json,collections
from editor import SITE, P
def build():
 catalog=json.loads(P('text/edited.json').read_text())
 old=json.loads(P("originals/suite.js").read_text().split("=",1)[1].strip().rstrip(";"))
 patterns=json.loads(P("scores/patterns.json").read_text())
 suite={}
 for k,a in catalog.items():
  id=a['id']
  if k in patterns:
   track=patterns[k]
   x=json.loads(P('scores/analysis/'+id+'.json').read_text())
   assert x['title']==track['title'] and x['sec']==track['sec'] and x['name']==id,(k,id)
   suite[id]=dict(title=track['title'],piece=a['title'],id=id,sec=track['sec'],fallback='mp3')
  elif id in old:suite[id]=old[id]
  else:assert id in ['t21','t9','s63']
 assert len(suite)==610
 names=[v['title'] for v in suite.values()]+['开卷','寒汀','花信','共月']
 dup=[(n,[k for k,v in suite.items() if v['title']==n]) for n,c in collections.Counter(names).items() if c>1]
 assert not dup,dup
 for k,t in suite.items():
  assert 10<=t['sec']<=18
  for ext in ['flac',t.get('fallback','wav')]:
   assert (SITE/'sound'/(k+'.'+ext)).is_file(),k
 (SITE/'reader/suite.js').write_text("const suite="+json.dumps(suite,ensure_ascii=False,separators=(',',':'))+";\n")
 print(len(suite),'scores + 3 films + 1 book',sum(v['sec']for v in suite.values())+60,'seconds')
if __name__=='__main__':build()
