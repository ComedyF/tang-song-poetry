"""Render the 562 compositions in suite.txt to local folders.
All attacks are individually placed. Delay tails and room impulses wrap across the loop boundary.
"""
from __future__ import annotations
import json,sys,os,re,math,hashlib
from pathlib import Path
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.fft import rfft,irfft
from scipy.signal import resample_poly
from scipy.ndimage import maximum_filter1d,gaussian_filter1d
here=Path(__file__).resolve().parent
import ensemble as e
from ensemble import R,tau,rnd,clock,band,ease,env,norm,filt,rms
from returns import Loop
out=here/'mixes'
facts=here/'analysis'
for folder in [out,here/'masters',facts]:folder.mkdir(exist_ok=True)
notes={};source=(here/'suite.txt').read_text().strip()
for group in re.split(r'\n\s*\n',source):
    hdr,*lines=group.splitlines()
    name,title,dur,tone,space,wet,field,desc=hdr.strip().split(maxsplit=7)
    assert name not in notes and 1<=len(title)<=7
    notes[name]=(title,int(dur),float(tone),float(space),float(wet),field,desc,lines)
oldHz=e.hz

def strike(s,inst,at,pitch,vel,sides):
    f=e.hz(pitch)
    if inst=='b': # high bronze, or a big temple bell well behind the strings
        far=(f<300)
        t=clock(5.63 if far else 2.38)
        x=np.zeros_like(t)
        for ratio,p,dc in [(1,1,1),(1.0022,.37,.78),(1.502,.31,.83),(2.013,.45,1.08),(2.44,.07,.52),(2.98,.15,.65),(4.21,.13,.37),(5.34,.061,.31),(6.02,.04,.21)]:
            x+=p*np.sin(tau*f*ratio*t+rnd(-1,1))*np.exp(-t/(dc*(1.8 if far else .68)))
        x+=.17*band(t,250,1360)*np.exp(-t/.025)
        x=filt(x,1540 if far else 4800)*env(t,.033 if far else .005,.44)
        s.put(at,norm(x,.069*vel,.19),sides,'钟',pitch)
    elif inst=='k': # struck wooden beat
        t=clock(.37)
        x=band(t,930,2590)*np.exp(-t/.014)*.59
        for ratio,gain in [(1,1),(1.98,.41),(3.3,.20),(4.61,.07)]:
            x+=gain*np.sin(tau*f*ratio*t)*np.exp(-t/(.064/ratio))
        s.put(at,norm(env(t,.001,.047)*x,.072*vel,.047),sides,'木',pitch)
    elif inst=='u': # skin and a padded beater
        t=clock(1.02)
        x=.14*band(t,86,232)*np.exp(-t/.126)+.26*band(t,360,2095)*np.exp(-t/.014)
        for ratio,gain in [(1,1),(1.61,.46),(2.14,.26),(3.133,.17)]:
            x+=gain*np.sin(tau*f*ratio*(t+.007*(1-np.exp(-t/.049))))*np.exp(-t*ratio/.245)
        s.put(at,norm(filt(x*env(t,.003,.044),1720),.12*vel,.097),sides,'鼓',pitch)
    elif inst=='w':
        s.water(at,vel,sides,f)
    else:raise ValueError(inst)

def field(s,kind):
    s.air()
    if kind=='none':return
    # Atmospheric, not a second melody. Equal-power handoff in room tone.
    dur=s.sec;blend=.76
    t=clock(dur+blend);n=len(s.t);t0=t[n:]-dur
    for side in [-.77,.77]:
        x=np.zeros_like(t)
        for lo,hi,q in {
         'pines':[(75,128,.00081),(265,651,.0011),(1060,4120,.0010)],
         'brook':[(204,633,.0010),(671,2310,.00132),(3800,6700,.00065)],
         'rain':[(451,964,.00112),(989,2573,.0021),(2365,6195,.00165)],
         'reed':[(166,298,.00117),(415,620,.00093),(1632,5210,.00042)],
         'snow':[(90,169,.0014),(291,597,.0008),(810,1280,.00046)],
         'flame':[(103,230,.00144),(320,671,.00061),(1030,4100,.00031)],
         'waves':[(94,252,.0018),(390,771,.00143),(830,1933,.00095)]}[kind]:
            x+=q*band(t,lo,hi)
        x=x*(.78+.24*np.sin(tau*t*rnd(.18,.31)+side*.5)+.14*e.walk(t,.87))
        g=np.pi/2*ease(t0/blend)
        x[:len(g)]=x[:len(g)]*np.sin(g)+x[n:]*np.cos(g)
        s.put(0,x[:n],side,kind)
    if kind in ['rain','flame']:
        for n in range(int(dur*(15 if kind=='rain' else 3.3))):
            at=rnd(0,dur);t=clock(.136)
            noise=.48*band(t,1110,3890)+.56*band(t,760,1755)
            fs=rnd(710,1595)
            noise+=.77*np.sin(tau*t*fs*(1+.20*np.exp(-t/.009)))
            x=env(t,.0008,.013)*noise*rnd(.0014,.0047)*np.exp(-t/rnd(.004,.025))
            s.put(at,x,rnd(-.73,.73),kind)

def compose(name):
    title,dur,tone,space,wet,kind,desc,lines=notes[name]
    print(name,title,dur,desc,flush=True)
    assert 10<=dur<=18
    e.rng=np.random.default_rng(156830+int(name[1:])+(1000 if name[0]=='s' else 0))
    e.hz=lambda note:oldHz(note)*tone
    s=Loop(name,dur,space,wet)
    field(s,kind)
    for line in lines:
        code,*args=line.strip().split()
        if code.startswith('#'):continue
        inst=code[0]
        pan=float(code[1:]) if len(code)>1 else {'q':-.119,'p':-.098,'h':-.092,'z':-.217,'b':.31,'x':.123,'d':.218,'w':.34,'k':.23,'u':.06}.get(inst,0.)
        if inst in ['x','d']:
            at,level,*breath=args
            parts=[]
            for sym in breath:
                p,dl,*art=sym.split('/')
                parts.append((p,float(dl),*map(float,art or [.88])))
            assert float(at)+sum(z[1] for z in parts)<dur+.62,(name,line)
            s.flute(float(at),parts,float(level),'di' if inst=='d' else 'xiao',pan)
            continue
        for token in args:
            m=re.fullmatch(r'([\d.]+)([A-G][2-6](?:-[A-G][2-6])*)(~?)(?::(\d+))?(?:/([\d.]+))?',token)
            if not m:raise ValueError((name,token))
            at,pitch,push,v,dt=m.groups()
            at=float(at);vel=int(v if v else 53)*.01
            assert at<dur,(name,line)
            if inst in ('q','h','p'):
                nn,*stops=pitch.split('-')
                length=float(dt) if dt else (3.08 if inst=='p' else 2.69 if inst=='h' else (3.16 if nn[1]>'2' else 4.17))
                g=None
                if inst=='p':
                    g=[(0,rnd(-.12,.03)),(.32,rnd(-.04,.06))]
                    wait=rnd(.38,.56)
                    for i,stop in enumerate(stops):
                        slide=rnd(.31,.48)
                        g.extend([(wait+slide,stop),(wait+slide+.175,stop)])
                        wait+=slide+.25
                s.q(at,nn,vel,{'q':'open','h':'harm','p':'press'}[inst],length,g,pan)
            elif inst=='z':s.z(at,pitch,vel,float(dt or 2.58),(.215 if push else .026),pan)
            else:strike(s,inst,at,pitch,vel,pan)
    finish(s,title,desc)

def finish(s,title,desc):
    n=len(s.t)
    x=sum(s.tracks.values());b=x.copy()
    for j in range(2):
        ir=e.response(s.rev,j*2-1)
        b[:,j]=irfft(rfft(.71*x[:,j]+.29*x[:,1-j])*rfft(ir,n),n)
    y=x+s.wet*b
    y=filt(np.r_[y[-R:],y],44,'highpass',2)[R:]
    y-=y.mean(axis=0,keepdims=True)
    meter=pyln.Meter(R)
    y*=10**((-21.1-meter.integrated_loudness(y))/20)
    # tame only the sharpest plucking transients, with circular look-ahead
    for _ in range(2):
        true_peak=20*math.log10(np.abs(resample_poly(y,3,1,axis=0,padtype='wrap')).max())
        if true_peak<-.98:break
        a=maximum_filter1d(np.max(np.abs(y),axis=1),size=3121,mode='wrap')
        ga=gaussian_filter1d(np.minimum(1,.82/(a[::48]+1.e-6)),10.,mode='wrap')
        y*=np.interp(np.arange(len(a)),np.arange(0,len(a),48),ga,period=n)[:,None]
        y*=10**((-21.1-meter.integrated_loudness(y))/20)
    true_peak=20*math.log10(np.abs(resample_poly(y,3,1,axis=0,padtype='wrap')).max())
    y*=10**(min(0,(-1.10-true_peak)/20))
    v=meter.integrated_loudness(y)
    assert v>-23.5,(s.name,v,true_peak)
    key=s.name
    def pcm(x):return np.round(np.clip(x,-.999,.999)*32767).astype('int16')
    import subprocess
    # Preserve 48 kHz masters locally. 32 kHz lossless for the reader, circular antialiasing.
    sf.write(here/'masters'/(key+'.flac'),pcm(y),R,subtype='PCM_16',compression_level=.72)
    sf.write(out/(key+'.flac'),pcm(resample_poly(y,2,3,axis=0,padtype='wrap')),32000,subtype='PCM_16',compression_level=.80)
    # Fallback for browsers lacking FLAC decoding. Audio only fetched on demand.
    subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-i',str(here/'masters'/(key+'.flac')),'-map_metadata','-1','-c:a','libmp3lame','-b:a','128k','-write_xing','1',str(out/(key+'.mp3'))],check=True)
    measure=dict(title=title,sec=s.sec,name=key,description=desc,loudness=float(v),truepeak=min(true_peak,-1.1),seam=round(float(np.max(np.abs(y[0]-y[-1]))),7),notes=sorted([a for a in s.events if a[1] in list("琴箫筝钟木笛鼓水")]))
    (facts/(key+'.json')).write_text(json.dumps(measure,ensure_ascii=False,indent=1))
    print('Done',key,round(v,2),'LUFS',round(measure['truepeak'],2),'dBTP',measure['seam'],flush=True)
if __name__=='__main__':
    targets=sys.argv[1:]
    if not targets:raise SystemExit('Give one or more track IDs such as t1004, or --all')
    if targets==['--all']:targets=list(notes)
    for nm in targets:
        if nm not in notes:raise SystemExit('Unknown track '+nm)
        compose(nm)
