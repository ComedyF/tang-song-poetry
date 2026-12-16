"""Instrument synthesis and sampling for the short loops."""
from pathlib import Path
import math, sys, functools
import numpy as np, soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
from scipy.ndimage import gaussian_filter1d
from scipy.interpolate import PchipInterpolator
import pyloudnorm as pyln

R=48000; pi=math.pi; tau=2*pi
base=Path(__file__).resolve().parent
rng=np.random.default_rng(2041783)
def rnd(l,h): return rng.uniform(l,h)
def clock(n):return np.arange(int(round(n*R)))/R
def ease(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def env(t,a,b):return ease((t-t[0])/a)*ease((t[-1]-t)/b)
def rms(x):return math.sqrt(np.mean(np.square(x))+1.e-14)
def norm(x,v=1,sec=None):return x*v/max(.0000001,rms(x if sec==None else x[:int(R*sec)]))
def filt(x,h,kind='lowpass',order=2):return sosfilt(butter(order,h,fs=R,btype=kind,output='sos'),x,axis=0)
def band(t,a,b,order=2):return norm(filt(rng.normal(size=len(t)),(a,b),'bandpass',order))
def walk(t,speed):return np.interp(t,np.arange(0,t[-1]+2/speed,1/speed),rng.normal(size=len(np.arange(0,t[-1]+2/speed,1/speed))))
def hz(s):
 # f3=174 Hz is a modern transposition. Tune relative intervals by 81:72:64:54:48 in string length.
 c=s[0].upper();o=int(s[1]);return 174 * {'C':.75,'D':.84375,'F':1.,'G':1.125,'A':1.265625}[c]*2**(o-3)
def row(s):return s.split()
def shape(t,pairs):
 return PchipInterpolator([a for a,b in pairs],[b for a,b in pairs])(np.clip(t,pairs[0][0],pairs[-1][0]))
def atten(t,k,dt):return np.exp(-np.maximum(t-k,0)/dt)
def clipend(a,d=.025):
 a[-min(len(a),int(R*d)):]*=np.linspace(1,0,min(len(a),int(R*d)))**1.6
 return a

def qin(note,dur=3.9,feel='open',glide=None,vel=.8):
    t=clock(dur);f=hz(note)
    chime=feel=='harm';press=feel=='press' or glide!=None
    if glide:
        knots=[(dt, 12*np.log2(hz(target)/f) if isinstance(target,str) else target) for dt,target in glide]
        bend=shape(t,knots)
    else:bend=np.zeros_like(t)
    release=1+.09*rnd(-1,1)
    waver=(.014 if chime or not press else .17)*ease((t-.25)/.6)*np.sin(tau*rnd(3,4.45)*t+.21*np.sin(t*5.2))*(.65+.33*np.cos(t*5.35))
    cv=.015*walk(t,3.5)+.09*np.exp(-t/.045)+.024*np.exp(-t/.39)
    freq=f*np.exp2((bend+cv+waver)/12)
    phase=tau/R*np.cumsum(freq)
    x=np.zeros(len(t))
    pos=rnd(.077,.115) if press else rnd(.049,.092)
    if chime:pos=rnd(.14,.25)
    stiffness=rnd(.000009,.000023) if not press else rnd(.000017,.000032)
    # soundboard and cavity resonances respond continuously at stopped pitches
    modes=[(98,26,.78),(151,30,.54),(229,55,.39),(298,53,.34),(391,49,.90),(516,62,1.12),(612,55,.66),(780,72,1),(910,72,.95),(1260,118,.40),(1700,180,.28),(2340,230,.19)]
    def board(v):
        return .26+.03*np.cos(v/39.)+sum(amp/(1+((v-f0)/q)**2) for f0,q,amp in modes)
    for i in range(1,min(48,1+int(7500/f))):
        h=i*np.sqrt(1.+stiffness*(i*i-1))
        # Avoid loading all array filters for long stretches of a held pitch
        b=board(freq[::340]*h)
        br=np.interp(t,t[::340],b)
        a=np.sin(np.pi*pos*i)/(i**(1.11 if not chime else 1.54))*rnd(.86,1.13)
        if chime and i>1:a*=.38
        if i==1 and f<90:a*=1.21
        lam=(.60+.067*i+.00047*f*h+.000000105*(f*h)**2)*(1.47 if press else 1.0)*release
        if chime:lam=.78+.22*i+.00039*f*h
        ht=.011+.006*np.sqrt(f/240)
        phase0=rnd(-.26,.26)
        z=(.96-.04*i/(i+7))*np.sin(h*phase+phase0)+.15*np.sin(h*phase*(1+.00072+.000004*i)+rnd(-1.4,1.4))
        osc=z*(.75*np.exp(-t*lam)+.25*np.exp(-t*lam*.52))
        x+=a*br*osc*(1-np.exp(-t/(.00055+ht/(h+3))))*(1+.028*np.cos(t*19+i))
    x=norm(x,1,.19)
    tr=.10 if chime else .23
    x+=tr*(.46*band(t,900,3700)*np.exp(-t/.016)+.78*band(t,210,720)*np.exp(-t/.038)+.14*band(t,3800,7250)*np.exp(-t/.011))
    if not chime:
        x+=.032*band(t,1500,3300)*np.exp(-t/.122)*(1+.47*np.sin(phase))
    if glide:
        strength=gaussian_filter1d(np.abs(np.gradient(bend[::48]))*65,13)
        coeff=np.interp(t,t[::48],np.minimum(1,strength))
        x+=.029*(.54*band(t,1120,3370)+.6*band(t,460,1690))*coeff*(.58+.28*walk(t,35))
    x=filt(x,5200 if vel>.65 else 4100,order=2)
    return norm(x*env(t,.001,.19),.124*vel,.15)

@functools.lru_cache(None)
def zs(mp,n):
    a,sr=sf.read(base/f'samples/guzheng/guzheng-{mp}-v1-rr{n}.flac',always_2d=True)
    x=a.mean(axis=-1)
    if sr!=R:x=resample_poly(x,R,sr)
    return filt(x,91,'highpass',3)
def zheng(note,dur=2.8,vel=.6,slide=0):
    f=hz(note)
    samples=[(50,1,147.3),(53,1,175.34),(53,2,176.15),(55,1,196.64),(55,2,196.4),(57,1,221.2),(57,2,221.51),(60,1,262.9),(60,2,262.91),(62,1,293.4),(62,3,292.54),(65,1,342.3),(67,1,392.46),(67,2,391.86),(72,1,523.71),(72,2,523.54),(72,3,523.86),(74,1,589.15),(74,2,589.86)]
    m,n,fs=min(samples,key=lambda a: abs(np.log(a[2]/f))+rnd(0,.028))
    sr=zs(m,n);t=clock(dur)
    bend=.014*np.sin(t*31+rnd(0,tau))*ease((t-.13)/.31)
    if slide:bend+=slide*ease((t-.075)/.14)*(1-ease((t-.23)/.23))
    ind=np.cumsum(np.exp2(bend/12))*f/fs
    x=np.interp(ind,np.arange(len(sr)),sr,left=0,right=0)
    x=filt(x,5800 if vel>.65 else 4700)
    x*=env(t,.0016,.21)*np.exp(-.41*t)
    return norm(x,.112*vel,.17)

@functools.lru_cache(None)
def di_attack():
    a,sr=sf.read(base/'samples/diziCC0.ogg',always_2d=True)
    return filt(resample_poly(a[int(1.24*sr):int(1.67*sr)].mean(1),R,sr),6100)
def wind(notes,vol=.7,inst='xiao'):
    # A complete breath spans all the legato transitions in one call.
    fs=np.array([hz(n[0]) for n in notes])
    lens=np.array([n[1] for n in notes])
    pos=np.cumsum(lens)-lens
    t=clock(lens.sum());dur=t[-1];di=inst=='di'
    air=1.0 if di else 1.55
    att=min(.093 if di else .156,lens[0]*.43)
    end=min(.144 if di else .29,lens[-1]*.62)
    pitch=np.full_like(t,float(fs[0]))
    tongue=np.ones_like(t)
    pressure=np.full_like(t,notes[0][2] if len(notes[0])>2 else 1.)
    adh=0
    for j in range(1,len(notes)):
        x=pos[j];delta=fs[j]/fs[j-1]
        length=min(lens[j-1]*.41,lens[j]*.48,min(.146 if not di else .06,(.04+.07*abs(np.log2(delta)))*rnd(.83,1.44)))
        if len(notes[j])==4:length=min(notes[j][3],lens[j-1]*.65,lens[j]*.79)
        press=notes[j][2] if len(notes[j])>2 else 1
        trans=ease((t-x+.57*length)/length)
        pitch*=np.exp2(trans*np.log2(delta))
        if abs(1-delta)<.009 or (len(notes[j])==4 and notes[j][3]<.03):
            tongue*=1-.59*np.exp(-((t-x)/.023)**2)
        elif abs(1-delta)>.27:tongue*=1-.23*np.exp(-((t-x)/.028)**2)
        pressure+= (press-pressure)*ease((t-x+.034)/.089)
    vib=np.sin(tau*rnd(4.25,5.15)*t+.28*np.sin(t*3.68)+.06*walk(t,38))
    attackenv=ease(t/att)
    final=ease((dur-t)/end)
    mod=(.068 if di else .127)*vib*ease((t-.14)/.58)*(.81+.24*np.sin(t*3.32))
    mod+=.023*walk(t,7)+.008*walk(t,22)+.005*walk(t,360)
    mod-=(.58 if di else .88)*np.exp(-t/(.031 if di else .052))+.25*(1-final)**1.5
    freq=pitch*np.exp2(mod/12)
    p=tau/R*np.cumsum(freq)
    E=attackenv*final*(.87+.103*np.sin(t/dur*pi)+.05*np.sin(t*5.7)+.022*walk(t,12)+.022*vib)*tongue*pressure
    weights=([1,.302,.17,.125,.141,.072,.086,.054,.090,.049,.028,.012,.017,.015,.015,.007] if di else [1,.286,.142,.082,.038,.018,.013,.010,.004,.006,.003])
    voice=np.zeros_like(t)
    for i,amp in enumerate(weights,1):
        vib2=rnd(0,tau)
        moving=1+.094*np.sin(vib2+t*rnd(2.4,6.5))+.05*walk(t,11)
        if i==1:moving=.83+.13*E+.02*walk(t,5)
        spec=(.3+.68*E**(.28+.17*i)) if i>1 else 1.
        voice+=np.sin(i*p+vib2+.1*np.sin(vib2+t*5.5)+.012*walk(t,137))*amp*spec*moving
    hiss=.48*band(t,620,1720)+.62*band(t,1780,4700)+.23*band(t,5020,7800)
    hiss*=.91+.11*np.sin(p+2)+.09*walk(t,7)
    voice=voice*E
    voice+=air*hiss*(.042+.067*np.exp(-t/.14)+.036*(1-final))*np.sqrt(E.clip(.0))
    voice+=.051*band(t,295,970)*np.sqrt(E.clip(.0))
    voice+=air*.022*band(t,150,435)*E
    if di:
        src=di_attack()
        for sec,f,d in zip(pos,fs,lens):
            ti=clock(min(.19,d*.84,len(src)*499/f/R));s=int(sec*R)
            a=np.interp(ti*R*f/505,np.arange(len(src)),src)
            if ti.size>0:voice[s:s+len(ti)]+=.068*norm(a)*env(ti,.017,.042)
    voice=filt(voice,7500 if di else 6100)
    return voice*vol*.095

def response(t60,cross=0):
    t=clock(t60*1.24)
    ir=np.zeros(len(t))
    # early wood reflections and decorrelated high-frequency decay
    for z,g in [(13.1,.35),(24.2,.29),(35.9,.2),(50,.17),(67,.13),(87,.12),(117,.09),(177,.07)]:
        ir[int(R*(z+rnd(-1.1,1.1)+cross*rnd(-2,2))/1000)]=g*(1 if rnd(-1,1)>0 else -1)
    tail=(.55*filt(rng.normal(size=len(t)),5400)*np.exp(-t*(8.8/t60))+.94*filt(rng.normal(size=len(t)),1750)*np.exp(-t*(5.4/t60))+.51*band(t,150,690)*np.exp(-t*(6.7/t60)))
    tail*=ease((t-.026)/.055)
    ir+=tail/np.linalg.norm(tail)*1.35
    return filt(ir,8500)
class Scene:
 def __init__(self,name,dur,reverb=1.8,wet=.224):
    self.name=name;self.t=clock(dur);self.sec=dur
    self.wet=wet;self.rev=reverb
    self.tracks={}
    self.events=[]
 def put(self,s,x,pan=0.,key='琴',text=''):
    i=round(R*s);maxlen=min(len(x),len(self.t)-i);j=i+maxlen
    if maxlen<2:return
    if key not in self.tracks:self.tracks[key]=np.zeros((len(self.t),2),np.float64)
    self.tracks[key][i:j,:]+=x[:maxlen,None]*np.array([np.sqrt(1-pan),np.sqrt(1+pan)])
    self.events.append([float(round(s,4)),key,text,round(maxlen/R,3)])
 def q(self,s,n,v=.8,style='open',d=3.48,g=None,pan=-.105):
    self.put(s,qin(n,d,style,g,v),pan+rnd(-.034,.034),'琴',n)
 def z(self,s,n,v=.71,d=2.76,u=0,p=-.17):
    self.put(s,zheng(n,d,v,u),p+rnd(-.071,.071),'筝',n)
 def flute(self,s,notes,v=.7,name='xiao',p=.104):
    self.put(s,wind(notes,v,name),p,'笛' if name=='di' else '箫',' '.join(i[0] for i in notes))
 def water(self,s,velocity=.97,pan=.37,fr=796):
    t=clock(.38)
    x=np.sin(tau*fr*(t+.23*t*(1-np.exp(-t/.016))))*np.exp(-t/.024)*ease(t/.002)
    x+=.51*band(t,630,4740)*np.exp(-t/.021)
    x+=.261*band(t,300,1920)*np.exp(-t/.050)
    self.put(s,x*.046*velocity,pan,'水')
