"""Compose circular miniature parts from individually authored thematic fragments.
One cipher step is one pitch of D F G A C D F G A, relative to a movable foundation.
Instruments tuned in the ratios used by the original 51. Air, timbre and free timing are
deterministic. The full score contains all note starts, slides, breaths and ornaments.
Run this after build.py if the musical notation changes."""
from pathlib import Path as P
import math,json,re,random,hashlib
out=P(__file__).parent
patterns=json.loads((out/'patterns.json').read_text())
def note(n):
 # '1' D3. C precedes D of same written octave.
 j,m=divmod(n,5)
 return 'CDFGA'[m]+str(j+3)
colours={'q':'琴','x':'箫','d':'笛','z':'筝','p':'按音','h':'泛音','b':'钟','k':'木拍','u':'鼓','w':'滴水'}
amb={'rain':'雨霖','brook':'溪边','waves':'江上','flame':'灯前','snow':'霜雪','pines':'松间','none':'室内','reed':'风中'}
def field(s):
 for name,g in [('flame','炉灯烛火室'),('rain','雨霖湿'),('waves','潮江海涛湾帆航船'),('brook','荷溪泉潭池瀑'),('snow','雪冻霜冬塞寒关沙荒'),('pines','竹林松翠山幽禅谷岭'),('reed','草兰雁暮柳舟风原秋雾野烟云')]:
  if s in g:return name
 return 'none'
def arrange(o):
 id=o['id'];sec=o['sec'];mel=o['melody'];inst=o['instruments'];s=o['scene']
 rng=random.Random(o['key']+mel+'shijing')
 pick=rng.choice;u=rng.uniform
 strings=[j for j in inst if j in 'qzhp']
 flutes=[j for j in inst if j in 'xd']
 fast=('u' in inst or 'k' in inst or sec<=12)
 wide=s in '雾江湖山雪寒海寺天月峡云涛夜原风沙'
 f=field(s)
 # Dorian pentatonic intervals by pure fifths. Transposition is a performance choice.
 steps=pick((-.1,-2.03,-.4,.47,1.96,-.6,-1.04,-1.75)) if wide else pick((0.,1.05,1.92,2.94,.17,-1.86,-.29))
 tone=2**(steps/12);rev=u(2.52,3.8)if wide else u(1.65,2.88);wet=u(.195,.286)
 head='%s %s %d %.4f %.2f %.3f %s '%(id,o['title'],sec,tone,rev,wet,f)+'、'.join(colours[p] for p in inst)+'。'+amb[f]+'。'
 strikes={};wind=[]
 def hit(code,t,nn,v,dur=None,slide=False):
  pitch=nn if isinstance(nn,str)else note(nn)
  token=f'{min(sec-.02,max(0,t)):.3f}'+pitch+('~' if slide else '')+f':{int(max(5,min(90,round(v)))):02d}'+(f'/{dur:.2f}'if dur is not None else '')
  strikes.setdefault(code,[]).append(token)
 seq=[list(map(int,t))for t in re.split(r'\.+',mel)if t]
 initial=[x for phrase in seq for x in phrase]
 if len(seq)==1 and len(initial)>=6:
  lim=pick([len(initial)//2,(len(initial)+1)//2])
  seq=[initial[:lim],initial[lim:]]
 # The cadence answers an interval heard at the opening or contracts the contour.
 cadence=initial[-1]
 if len(initial)<11 or sec>15:
  if pick((0,1)) or len(seq)>2:
   echo=[initial[1],initial[0],cadence]
   if len(initial)<=8:echo=[initial[0]]+echo
  else:
   echo=[initial[-2],initial[-3],initial[-2],cadence]
  if fast and len(initial)<9:echo.insert(0,initial[-4])
  seq.append(echo)
 # Stretch each phrase by an internal metre, and leave uneven room to breathe.
 cell=pick([(2,1,1,2,2),(1,1,3,2),(3,1,2,1,2),(1,2,1,3),(2,3,1,1,3),(3,2,2,2,2),(1,1,1,2,3),(1,2,3,3),(2,2,3,1,1,2)])
 durations=[]
 for a,ph in enumerate(seq):
  dd=[cell[(j+a)%len(cell)]*u(.91,1.12) for j in range(len(ph))]
  dd[-1]=u(2.6,3.9)
  durations.append(dd)
 leadin=u(.25,1.19) if not fast else u(.12,.66)
 gaps=[u(.32,.97) if len(seq)<=3 else u(.29,.68)for _ in range(len(seq))]
 scale=(sec-leadin-sum(gaps))/sum(map(sum,durations))
 t=leadin;idx=0
 fluteidx=(pick([0,1]) if len(seq)>=2 else 0)
 for a,(ph,ds) in enumerate(zip(seq,durations)):
  ds=[v*scale for v in ds]
  start=t;end=start+sum(ds)
  rate=.96 if a!=len(seq)-1 else .78
  if flutes and (a==fluteidx or not strings or (len(seq)>2 and a>=len(seq)-1 and (inst.startswith(('x','d'))or len(flutes)>1))):
   voice=flutes[a%len(flutes)]
   steps=5 if voice=='x' else (10 if max(ph)<=6 else 5)
   data=[]
   for j,(n,z)in enumerate(zip(ph,ds)):
    art=('/.027' if (j and n==ph[j-1]) else '/.145' if voice=='x'and j==len(ph)-1 else '')
    data.append('%s/%.3f/%.2f%s'%(note(n+steps),z,u(.67,.96)*(1 if j!=len(ph)-1 else .81),art))
   wind.append('%s %.3f %.2f '%(voice,t,rate*u(.55,.69))+' '.join(data))
   t=end
  else:
   pl=[k for k in strings if k in 'qz'] or strings or ['q']
   voice=pl[idx%len(pl)]
   if idx and ('h'in strings)and a>0 and a==len(seq)-1:voice='h'
   idx+=1
   for j,(n,z)in enumerate(zip(ph,ds)):
    gain=rate*u(45,61)*(1 if j else 1.13)
    nn=n+(5 if voice=='h' else 0)
    if voice=='p' and (j==0 or z>.9):
     hit('p',t,note(n)+'-'+note(ph[min(j+1,len(ph)-1)] if j+1<len(ph)else cadence),gain)
    else:hit('q'if voice=='p' else voice,t,nn,gain,u(1.81,2.8),voice=='z' and j==len(ph)-1 and a==1)
    if voice=='z' and j and z>.53 and pick([0,0,1]):hit('z',t-.097,max(1,n-1),31,1.26)
    t+=z
  # Resonance of the low strings and answering figures.
  low=max(-4,cadence-5) if a==0 else max(-4,ph[0]-5)
  bass='z'if 'z'in strings and not ('q'in strings or 'p'in strings)else 'q'
  if a==0:hit(bass,.03+leadin*.11,low,u(44,59))
  else:hit(bass,start-u(.14,.43),low,u(33,51))
  if end-start>2.06:
   mid=start+(end-start)*u(.34,.53)
   hit(bass,mid,low+pick((3,5)),u(25,41))
   if voice in 'xd'and 'p' in strings:
    hit('p',mid+.15,note(max(1,low+5))+'-'+note(max(1,low+7)),41)
   if voice in 'xd' or (end-start>3.2 and a==0):
    hit('h' if 'h'in strings else bass,end-min(.95,(end-start)*.29),ph[-1]+(5 if'h'in strings else 0),u(22,39))
  if 'k'in inst:
   hit('k',start-.052,7,27)
   if a%2==0:hit('k',start+ds[0],5,17)
  if 'u'in inst:
   hit('u',start-.118,-4,u(28,49))
   if end-start>=2:hit('u',end-.72,-2,22);hit('u',end-.47,-4,32)
  if 'w'in inst:
   hit('w',end+.031,13+(a%3),u(23,44))
   if not a:hit('w',leadin*.84,15,34)
  t=end+gaps[a]
 if 'p'in inst and 'p'not in strikes:hit('p',sec*.267,note(cadence)+'-'+note(max(cadence-1,1)),42)
 if 'h'in inst and 'h'not in strikes:hit('h',sec-.965,cadence+5,33)
 if 'z'in inst and 'z'not in strikes:
  hit('z',.083,initial[0],46)
  hit('z',.168,initial[0]+2,31)
  hit('z',sec-.984,cadence,33,slide=True)
 if 'b'in inst:hit('b',sec*pick([.021,.315,.617,.872]),pick([1,2,4,5,10]),u(23,42))
 return '\n'.join([head]+[k+' '+' '.join(v)for k,v in strikes.items()]+wind)
if __name__=='__main__':
 (out/'suite.txt').write_text('\n\n'.join(arrange(o)for o in patterns.values())+'\n')
 print('scores',len(patterns))
