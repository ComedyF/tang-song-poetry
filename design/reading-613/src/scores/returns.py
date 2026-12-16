"""A circular buffer preserves natural decays at the loop boundary."""
from ensemble import *

class Loop(Scene):
 def put(self,s,x,pan=0.,key='琴',text=''):
    n=len(self.t);i=round(R*s)%n
    if key not in self.tracks:self.tracks[key]=np.zeros((n,2),np.float64)
    a=x[:,None]*np.array([np.sqrt(1-pan),np.sqrt(1+pan)])
    for j in range(0,len(x),n):
        a0=a[j:j+n];part=min(n-i,len(a0))
        self.tracks[key][i:i+part]+=a0[:part]
        if len(a0)>part:self.tracks[key][:len(a0)-part]+=a0[part:]
    self.events.append([round(s,4),key,text,round(len(x)/R,3)])
 def air(self):
    def field(freqs,vary,eq,random=.17):
        u=clock(self.sec+1.76);sm=0
        for lo,hi,a in freqs:
            sm+=a*band(u,lo,hi)
        env=eq*(.81+random*walk(u,.78)+.091*np.sin(2.71*u+vary))
        z=env*sm
        d=len(z)-len(self.t);q=pi/2*ease(np.arange(d)/d)
        z[:d]=z[:d]*np.sin(q)+z[-d:]*np.cos(q)
        return z[:len(self.t)]
    u=self.t
    for pan in [-.71,.71]:
        w=field([(137,318,1),(482,856,.37),(1005,1560,.32)],pan,.00075)
        self.put(0,w,pan,'风')
