from editor import *
from fontTools.ttLib import TTFont
import subprocess,concurrent.futures,itertools
d=SITE
t=d/'type';r=d/'reader'
l=read('check/lore.json');b=read('text/edited.json');p=read('check/persons.json')
h='诗境唐宋选读正编蘅塘退士朱祖谋唐诗三百首宋词寻诗我的书房选本与出处人物关系原文译注赏析年表地图故事入戏问诗资料出处生平线索参考文献题序时空序卷一二三四五六七八五言古律绝句乐府卷首诸家第阕词人十佚名逐句两次中秋十年生死空席鹿柴江雪春晓登鹳雀楼静夜思月下独酌水调歌头念奴娇浣溪沙声声慢感遇江城子小令'
a=P('originals/ink-characters.txt').read_text()+''.join(a['title']+a['author']for a in b.values())+'苏洵苏辙旅人和听者吴武陵两次中秋《》·“”与歌'
c=''.join(w['read'][0]+w['story'][0]+w['act'][0]+w['tie'][0]+w['tie'][2] for w in l.values())+''.join(w['tie'][0]+w['tie'][2]for w in p.values())
base=''.join(chr(i)for i in range(32,127))+'《》「」“”‘’·、（），。：；。！？…—〇　→−～＊0123456789'
hdr=base+h+'唐诗三百首与宋词三百首书目人物地图年表随卷听曲无声展开书房开卷单曲循环曲名音量播放暂停插画动画缩小关闭静音搜索轻动效阅读设置少不再我收藏保存退出返回上篇下篇原文问诗入戏时空译注故事资料出处页一二三四五六七八九十零五言七绝句言古诗律乐府首后前苏轼歌头王维孟浩然柳宗元看诗人按卷次跳转词书分卷上一页下一页收卷'
books=''.join(a['poem']+' '+a['title']+' '+a['first']+' '+a['author']+' '+a['proem'] for a in b.values())
ui=''.join(f.read_text() for f in [d/'index.html',*[r/(n+'.js')for n in ('app','shell','aside','atlas','library')],d/'scroll.js'])
content=ui+' '+P('text/names.txt').read_text()+' '+str(b)+' '+str(p)+' '+str(l)+' '+str(read('check/places.json'))+' '+str(read('check/citations.json'))+' '+(r/'suite.js').read_text()
freq=collections.Counter(books*4+content)
core=hdr+''.join(k for k,n in freq.most_common(620))
jobs=[];css=[]
def unicodeRanges(arr):
 out=[]
 for j,g in itertools.groupby(enumerate(arr),lambda x:x[1]-x[0]):
  q=[x[1] for x in g]
  out.append(('U+%X'%q[0])+(('-%X'%q[-1])if len(q)>1 else ''))
 return ','.join(out)
def job(family,name,txt,available,font,tc=False):
 chars=sorted(set(ord(ch)for ch in txt)&available)
 if not chars:return
 available.difference_update(chars)
 body=''.join(chr(ch)for ch in chars)
 file='check/font-'+name
 P(file+'.txt').write_text(body)
 out=str(t/(name+'.woff2'))
 args=[sys.executable,'-m','fontTools.subset',font,'--flavor=woff2','--text-file='+file+'.txt','--output-file='+out,"--layout-features=*",*(['--font-number=2']if tc else [])]
 css.append('@font-face{font-family:'+family+';src:url(../type/'+name+'.woff2) format("woff2");font-display:swap;unicode-range:'+unicodeRanges(chars)+'}')
 jobs.append((name,len(chars),args,file,out))
def task(params):
 name,n,args,file,out=params
 subprocess.run(args,stdout=P(file+'.log').open('w'),stderr=subprocess.STDOUT,check=True)
 print(name,n,P(out).stat().st_size,flush=True)
def produce():
 font=str(P(os.environ['MA_SHAN_ZHENG_TTF']).resolve())
 active=set(TTFont(font).getBestCmap())
 rare=''.join(sorted(set(x for x in a+c if ord(x)>0x2e00 and ord(x)not in active)))
 print('Ink falls back to Shu',len(rare),rare[:100],flush=True)
 job('Ink','ink613',base+h,active,font)
 job('Ink','titles613',a,active,font)
 job('Ink','essay613',c,active,font)
 font=str(P(os.environ['NOTO_SERIF_CJK_TTC']).resolve())
 active=set(TTFont(font,fontNumber=2).getBestCmap())
 missing=''.join(sorted(set(x for x in content+rare if ord(x)>0x2e00 and ord(x)not in active)))
 assert not missing,missing
 job('Shu','reader613',core,active,font,True)
 alltext=[k for k,n in freq.most_common() if ord(k) in active]
 for i in range(0,len(alltext),735):job('Shu','reader613-'+str(1+i//735),alltext[i:i+735],active,font,True)
 with concurrent.futures.ThreadPoolExecutor(2)as pool:list(pool.map(task,jobs))
 origin=(r/'base.css').read_text()
 (r/'base.css').write_text('\n'.join(css)+'\n'+origin[origin.index(':root'):])
if __name__=='__main__':produce()
