# /// script
# dependencies=["numpy","scipy"]
# ///
"""Original tech-house score + sound design for the reel. Everything is synthesized here (seeded).
Writes music.wav, sfx.wav, mix_raw.wav and ../beats.json (grid + per-frame audio levels the picture reads)."""
import json, os
import numpy as np
from scipy import signal
from scipy.io import wavfile
HERE=os.path.dirname(os.path.abspath(__file__))
SR=48000; BPM=126; P=60/BPM; BEATS=68; DUR=32.4; N=int(DUR*SR)
rng=np.random.default_rng(7)
def T(d): return np.arange(int(d*SR))/SR
def sos(kind,f,o=2): return signal.butter(o,f,kind,fs=SR,output='sos')
def lp(x,f,o=2): return signal.sosfilt(sos('low',f,o),x,axis=-1)
def hp(x,f,o=2): return signal.sosfilt(sos('high',f,o),x,axis=-1)
def bp(x,a,b,o=2): return signal.sosfilt(sos('band',[a,b],o),x,axis=-1)
def mtof(m): return 440*2**((m-69)/12)
def adsr(n,a,d,s,r):
    t=np.arange(n)/SR; L=n/SR
    e=np.minimum(t/max(a,1e-4),1)*(s+(1-s)*np.exp(-np.maximum(t-a,0)/d))
    return e*np.clip((L-t)/r,0,1)
def st(x,pan=0.0):
    a=(pan+1)*np.pi/4; return np.stack([x*np.cos(a),x*np.sin(a)])*1.414*0.8
class Bus:
    def __init__(s): s.b=np.zeros((2,N+SR*4))
    def add(s,x,t,g=1.0,pan=0.0):
        if x.ndim==1: x=st(x,pan)
        i=int(round(t*SR))
        if i<0: x=x[:,-i:]; i=0
        e=min(i+x.shape[1],s.b.shape[1]); s.b[:,i:e]+=x[:,:e-i]*g
def ir(d,bright=6000,pre=0.012,seed=1):
    r=np.random.default_rng(seed); n=int(d*SR); t=np.arange(n)/SR
    x=r.normal(size=(2,n))*np.exp(-6.9*t/d)
    x=hp(lp(x,bright,1),260); x=np.concatenate([np.zeros((2,int(pre*SR))),x],1)
    return x/np.sqrt((x**2).sum(1,keepdims=True))
def verb(x,I): return signal.fftconvolve(x,I,axes=1)[:,:x.shape[1]] if x.shape[1]>I.shape[1] else signal.fftconvolve(x,I,axes=1)
ROOM=ir(0.7,8000,.006,1); HALL=ir(2.6,7000,.02,2); BIG=ir(4.2,5200,.03,3)
def wash(x,I,wet,tail):   # mono/stereo one-shot with its own reverb tail
    if x.ndim==1: x=st(x)
    x=np.pad(x,((0,0),(0,int(tail*SR)))); return x+signal.fftconvolve(x,I,axes=1)[:,:x.shape[1]]*wet
def saw(f,n,ph=0.0):
    f=np.broadcast_to(np.asarray(f,float),(n,)); p=(np.cumsum(f)/SR+ph)%1; dt=f/SR
    y=2*p-1; a=p<dt; y=y.copy(); q=p[a]/dt[a]; y[a]-=q+q-q*q-1
    b=p>1-dt; q=(p[b]-1)/dt[b]; y[b]-=q*q+q+q+1
    return y
# ---------- spectral noise sweep: the smooth, expensive-sounding whoosh
def sweep(d,f0,f1,width=0.8,peak=.6,shape=2.0,seed=0,pan=(0,0),curve=1.0):
    r=np.random.default_rng(seed); n=int(d*SR); out=[]
    for c in range(2):
        f,t,Z=signal.stft(r.normal(size=n+4096),SR,nperseg=2048,noverlap=1536)
        k=np.clip(t/d,0,1)**curve; fc=f0*(f1/f0)**k
        g=np.exp(-.5*((np.log2(np.maximum(f,20))[:,None]-np.log2(fc)[None])/width)**2)
        _,x=signal.istft(Z*g*(np.maximum(f,60)[:,None]/1000)**-.25,SR,nperseg=2048,noverlap=1536); out.append(x[:n])
    x=np.array(out); t=np.arange(n)/n
    e=np.where(t<peak,(t/peak)**shape,((1-t)/(1-peak))**(shape*.9)); x*=e
    p=pan[0]+(pan[1]-pan[0])*t; a=(p+1)*np.pi/4; x=x*np.stack([np.cos(a),np.sin(a)])*1.41
    return x/np.abs(x).max()
# ---------- drums
def kick():
    t=T(.36); f=47+150*np.exp(-t/.021)+38*np.exp(-t/.09); x=np.sin(2*np.pi*np.cumsum(f)/SR)
    x*=np.exp(-t/.19)*np.clip((.36-t)/.05,0,1); x=np.tanh(x*2.1)/.97
    c=hp(rng.normal(size=len(t)),2500)*np.exp(-t/.0022)*.35; return lp(x,9000)+c
def clap():
    t=T(.4); e=sum(np.where(t>=o,np.exp(-(t-o)/(.006 if i<3 else .075)),0)*(.7 if i<3 else 1) for i,o in enumerate([0,.011,.021,.031]))
    x=np.stack([bp(rng.normal(size=len(t)),900,5200) for _ in range(2)])*e; return wash(x/np.abs(x).max(),ROOM,.35,.5)
def hat(d,op=False):
    t=T(d*4 if not op else .34); m=sum(np.sign(np.sin(2*np.pi*f*t)) for f in (4021,5417,6733,8219,9371))/5
    x=hp(rng.normal(size=len(t))*.7+m*.5,7200,3)*np.exp(-t/(d if not op else .10)); return x/np.abs(x).max()
def shaker():
    t=T(.09); x=bp(rng.normal(size=len(t)),5200,11500)*np.sin(np.pi*np.clip(t/.085,0,1))**1.6; return x/np.abs(x).max()
def conga(f,d=.12):
    t=T(d*3); x=np.sin(2*np.pi*np.cumsum(f*(1+.35*np.exp(-t/.012)))/SR)*np.exp(-t/d)+.25*bp(rng.normal(size=len(t)),1200,4000)*np.exp(-t/.006); return x
def snare():
    t=T(.2); x=bp(rng.normal(size=len(t)),700,7500)*np.exp(-t/.05)+.5*np.sin(2*np.pi*205*t)*np.exp(-t/.04); return x/np.abs(x).max()
# ---------- tonal
def bass(m,d,acc=1.0):
    n=int((d+.03)*SR); t=np.arange(n)/SR; f=mtof(m)
    s=saw(f,n)*.6+np.sign(np.sin(2*np.pi*f*1.003*t))*.28
    b=np.zeros(n); lo=lp(s,260,2); mid=lp(s,950,2); hi=lp(s,2600,2)
    e=np.exp(-t/.055)*acc; b=lo*(1-np.clip(e,0,1))+mid*np.clip(e,0,1)*.75+hi*np.clip(e-.45,0,1)*.55
    g=np.tanh(b*3.2); x=g*.42+hp(g,220)*.75+np.sin(2*np.pi*f*t)*.42
    return x*adsr(n,.003,.22,.55,.028)
def piano(ms,d,vel=1.0):
    n=int((d+.25)*SR); t=np.arange(n)/SR; out=np.zeros((2,n))
    for i,m in enumerate(ms):
        for c in range(2):
            f=mtof(m)*(1+(.0007 if c else -.0007)); x=np.zeros(n)
            for h in range(1,11):
                fh=f*h*np.sqrt(1+.00035*h*h)
                if fh>14000: break
                x+=np.sin(2*np.pi*fh*t+rng.random()*.6)*(h**-1.05)*np.exp(-t*(1.6+.9*h))*(1.25 if h in(2,3) else 1)
            out[c]+=x*(1+.12*(i-len(ms)/2)*(1 if c else -1))
    out+=bp(rng.normal(size=(2,n)),1500,6000)*np.exp(-t/.004)*.7*vel
    g=np.minimum(t/.002,1)*np.clip((n/SR-t)/.2,0,1)*np.where(t>d,np.exp(-(t-d)/.05),1)
    out=np.tanh(out*.42)*g; return out
def supersaw(ms,d,cut0,cut1,a=.02,r=.2,det=.011):
    n=int(d*SR); x=np.zeros((2,n))
    for m in ms:
        for k in range(7):
            dt=(k-3)/3; y=saw(mtof(m)*(1+det*dt),n,rng.random()); p=dt*.85*(1 if k%2 else -1)
            x+=np.stack([y*(1-p)/2,y*(1+p)/2])
    x/=len(ms)*2.2
    seg=2400; y=np.zeros_like(x); zi=np.zeros((1,2,2)); 
    for i in range(0,n,seg):
        k=i/n; fc=cut0*(cut1/cut0)**k; s=sos('low',min(fc,20000)); y[:,i:i+seg],zi=signal.sosfilt(s,x[:,i:i+seg],axis=1,zi=zi)
    t=np.arange(n)/SR; return y*np.minimum(t/a,1)*np.clip((d-t)/r,0,1)
VOW={'a':(800,1250,2700,3500),'o':(460,820,2650,3300),'e':(500,1850,2550,3500),'i':(320,2250,2950,3600)}
def vox(m,d,v0='a',v1='o',slide=0,air=.1):
    n=int(d*SR); t=np.arange(n)/SR; k=t/d
    f=mtof(m+slide*np.exp(-t/.05))*(1+.006*np.sin(2*np.pi*5.4*t)*np.clip((t-.12)*6,0,1))
    out=[]
    for c in range(2):
        s=saw(f*(1+(.004 if c else -.004)),n,.3*c)*.5+saw(f*2**(-12/12)*(1.002),n)*.18+hp(rng.normal(size=n),2000)*air
        y=np.zeros(n)
        for j in range(4):
            a,b=VOW[v0][j],VOW[v1][j]; q=(90,110,150,200)[j]; g=(1,.65,.34,.2)[j]
            y+=g*(bp(s,a-q,a+q,1)*(1-k)+bp(s,b-q,b+q,1)*k)
        out.append(y)
    x=np.array(out); x/=np.abs(x).max(); return x*adsr(n,.008,.25,.7,min(.06,d*.3))
def pluck(m,d=.35):
    n=int(d*SR); t=np.arange(n)/SR; f=mtof(m); x=[]
    for c in range(2):
        fm=np.sin(2*np.pi*f*2*t)*1.6*np.exp(-t/.05); x.append(np.sin(2*np.pi*f*(1+(.002 if c else -.002))*t+fm)*np.exp(-t/.13)+.3*lp(saw(f*1.004,n),3800)*np.exp(-t/.07))
    return np.array(x)*np.clip((d-t)/.05,0,1)
# ================================================================= MUSIC
dr,bs,mu,vx,fxm=Bus(),Bus(),Bus(),Bus(),Bus()
K,CL=kick(),clap(); OH=hat(.02,True); CH=[hat(.016+.004*i) for i in range(3)]; SH=shaker(); SN=snare()
b2=lambda b:b*P
kicks=[]
def groove(a,z,kick_=True,claps=True,oh=1.0,ch=1.0,perc=1.0):
    for b in range(a,z):
        if kick_: dr.add(K,b2(b),.62); kicks.append(b)
        if claps and b%2==1: dr.add(CL,b2(b),.50)
        if oh: dr.add(OH,b2(b+.5),.34*oh,.12)
        for s in range(4):
            sw=.045 if s%2 else 0
            dr.add(CH[(b*4+s)%3],b2(b+s/4+sw),(.10,.15,.06,.18)[s]*ch,-.25)
            dr.add(SH,b2(b+s/4+sw)-.02,(.10,.06,.14,.08)[s]*ch,.45)
        if perc:
            for s,f,g,pn in ((3,196,.17,-.5),(6,261,.13,.5),(7,220,.10,.3),(11,196,.15,-.4),(13,311,.10,.55),(14,261,.12,.5)):
                if b%4==0: dr.add(conga(f),b2(b+s/4+(.045 if s%2 else 0)),g*perc,pn)
F=29  # F1
BP=[(.5,0,.2),(.75,0,.2),(1.5,0,.2),(1.75,3,.18),(2.5,0,.2),(2.75,-2,.2),(3.25,0,.15),(3.5,0,.2),(3.75,5,.16)]
BP2=[(.5,0,.2),(.75,0,.2),(1.25,12,.1),(1.5,0,.2),(1.75,3,.18),(2.5,0,.2),(2.75,7,.16),(3.0,5,.16),(3.5,3,.18),(3.75,-2,.2)]
ROOTS=[0,-4,3,-2]  # Fm Db Ab Eb
CH4=[[53,60,63,68,72],[53,61,65,68,72],[51,60,63,68,72],[51,58,63,67,70]]
def bassline(a,z,follow=False,g=.5):
    for bar in range((z-a)//4):
        r=ROOTS[bar%4] if follow else 0
        for i,(o,s,d) in enumerate((BP,BP2)[bar%2]):
            if follow and s in(3,-2): s=0
            m=F+r+s; m+=12 if m<27 else 0
            bs.add(bass(m,d*P*2.0*.55+.03,1 if i%3 else .8),b2(a+bar*4+o+(.045 if (o*4)%2 else 0)),g)
# intro 0-8 : filtered groove
groove(0,6,True,True,.6,.7,.8); bassline(0,4,g=.42)
for o,m,v in ((0,65,'ao'),(1.5,68,'ea'),(3,65,'oa'),(3.5,63,'ao')): vx.add(vox(m,.26,v[0],v[1],-2),b2(o),.30)
for i in range(16): dr.add(SN,b2(5.5+i/8),.05+.018*i,.1*(-1)**i)
mu.add(supersaw([53,60,65,68],b2(3.6),350,9000,.4,.03),b2(4),.42)
# drop A
groove(8,32); bassline(8,32)
for bar in range(6):
    b=8+bar*4
    for o,m,v,d,sl in ((.0,65,'oa',.20,-3),(.75,65,'ae',.13,0),(2.25,68,'ao',.18,-2),(3.0,63,'oa',.22,2)) if bar%2==0 else ((.5,72,'ea',.16,-4),(1.5,70,'ao',.16,0),(2.0,68,'oa',.3,2)):
        vx.add(vox(m,d,v[0],v[1],sl),b2(b+o),.27)
STAB=(0,.75,1.5,2.5,3.25)
def stabs(a,bars,g,cut=1.0,rh=STAB):
    for bar in range(bars):
        c=CH4[bar%4]
        for i,o in enumerate(rh): mu.add(piano(c,(.34,.22,.34,.3,.3)[i%5]*P*1.3),b2(a+bar*4+o+(.03 if (o*4)%2 else 0)),g*(1 if i%2==0 else .82))
stabs(24,2,.26)
for i in range(6): dr.add(SN,b2(30.5+i/4),.10+.03*i)
# break 32-40
for bar in range(2):
    c=CH4[(bar*1)%4]; mu.add(supersaw([m for m in c],b2(4)+.3,500 if bar==0 else 1400,1300 if bar==0 else 11000,.25,.3),b2(32+bar*4),.36)
for i,(o,m) in enumerate(((0,72),(1,75),(1.5,77),(2.5,80),(4,79),(5,77),(5.5,75),(6.5,79))): mu.add(piano([m,m-12],.9),b2(32+o),.27)
vx.add(vox(77,1.5,'o','a',-5,.2),b2(32.5),.17); vx.add(vox(75,1.4,'a','o',2,.2),b2(35.5),.16)
for i in range(4): dr.add(SN,b2(36+i),.13)
for i in range(4): dr.add(SN,b2(38+i/2-0),.15)
for i in range(6): dr.add(SN,b2(39-.0+i/8),.13+.03*i)
# drop B
groove(40,56,ch=1.15); bassline(40,56,True,.5); stabs(40,4,.36)
for bar in range(4):
    c=CH4[bar%4]; mu.add(supersaw([m+12 for m in c[1:]],b2(4),5200,7500,.01,.05),b2(40+bar*4),.17)
HK=[(0,84),(.5,80),(1.25,82),(2,84),(2.75,87),(3.5,82),(4,80),(4.75,77),(5.5,80),(6.25,79),(7,75)]
for r in range(2):
    for o,m in HK: mu.add(pluck(m),b2(40+r*8+o),.20)
for r in range(4): 
    for o,m,v in ((1.5,68,'oa'),(3.0,72,'ea')): vx.add(vox(m,.2,v[0],v[1],-3),b2(40+r*4+o),.23)
# outro 56-60 stripped, 60 final
groove(56,59,True,True,.8,.8,1); bassline(56,60,g=.5)
for o,m in ((0,65),(1,68),(2,72)): vx.add(vox(m,.22,'o','a',-3),b2(56+o),.28)
for i in range(8): dr.add(SN,b2(59+i/8),.10+.02*i)
dr.add(K,b2(60),.68); kicks.append(60)
mu.add(piano([41,53,60,63,68,72,75],3.2),b2(60),.5); mu.add(supersaw([53,60,63,67,72],b2(6.5),6500,500,.01,1.6),b2(60),.34)
bs.add(np.sin(2*np.pi*43.65*T(2.4))*np.exp(-T(2.4)/.9)*np.minimum(T(2.4)/.005,1),b2(60),.6)
for i,(o,m) in enumerate(((1,84),(1.5,87),(2,92),(3,96))): mu.add(pluck(m,.6),b2(60+o),.18)
# filter automation on the intro (opens up to the drop)
def tvlp(x,f):  # f: list of (beat, cutoff) -> crossfaded static filters
    bank=[250,500,1000,2000,4500,10000,22000]; ys=[lp(x,min(b,23000),2) for b in bank]; t=np.arange(x.shape[1])/SR/P
    lf=np.interp(t,[a for a,_ in f],np.log2([c for _,c in f])); pos=np.interp(lf,np.log2(bank),range(len(bank)))
    o=np.zeros_like(x)
    for i,y in enumerate(ys): o+=y*np.clip(1-np.abs(pos-i),0,1)
    return o
flt=[(0,2600),(3.9,4500),(6,900),(7.6,500),(8,22000),(68,22000)]
dr.b=tvlp(dr.b,[(0,9000),(4,12000),(7.6,2500),(8,22000),(68,22000)]); bs.b=tvlp(bs.b,flt)
# sidechain pump
t=np.arange(N+SR*4)/SR; duck=np.ones_like(t)
for b in kicks:
    i=int(b2(b)*SR); n=int(.30*SR); k=np.arange(n)/n; duck[i:i+n]=np.minimum(duck[i:i+n],1-.86*(1-k)**1.7*np.minimum(np.arange(n)/60+.2,1))
def delay(x,d,fb=.4,n=4):
    y=np.zeros_like(x)
    for i in range(1,n+1):
        s=int(d*SR*i); z=np.roll(x,s,1); z[:,:s]=0; y+=(z if i%2 else z[::-1])*fb**i
    return hp(lp(y,5500),350)
mu_=mu.b+.22*verb(mu.b,HALL)+.25*delay(mu.b,.75*P,.38,3); vx_=hp(vx.b,180)*.9+.30*verb(vx.b,HALL)+.45*delay(vx.b,.75*P,.45,4)
def silence(x,a,z,f=.012):   # hard musical gaps: the breath before each drop
    g=np.interp(t,[b2(a)-f,b2(a),b2(z)-.002,b2(z)],[1,0,0,1]); return x*g
brk=np.interp(t,[b2(31.9),b2(32),b2(39),b2(40),b2(40.02)],[1,1.7,1.5,1.3,1]); music=dr.b*.88+hp(bs.b,30)*duck*.80+hp(mu_,190)*(.42+.58*duck)*1.55*brk+vx_*(.5+.5*duck)*1.5
for a,z in((7.5,8),(39.7,40)): music=silence(music,a,z)
music=music[:,:N]
# ================================================================= SFX
fx=Bus(); cues=[]
BOOST={'word':2.1,'genre cut':1.75,'genre hit':2.1,'stretch':1.7,'row':1.9,'plays':1.9,'tick':1.5,'fly-by':1.25,'suck':1.4,'card in':1.4,'card lands':1.3,'holo':1.5,'scratch':1.4,'soft note':1.3,'rank':1.3}
def cue(name,x,beat,g,pan=0,lead=0.0): g*=BOOST.get(name,1); fx.add(x,b2(beat)-lead,g,pan); cues.append([round(beat,3),name])
def whoosh(d,f0,f1,pk=.6,seed=0,pan=(-.6,.6),body=.35):
    x=sweep(d,f0,f1,.7,pk,2.2,seed,pan); lo=sweep(d,f0*.22,f1*.22,.6,pk,2.0,seed+50,pan); y=x+lo*body; return y/np.abs(y).max()
def impact(big=1.0,seed=0):
    r=np.random.default_rng(seed); tt=T(1.5); f=34+85*np.exp(-tt/.07); s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-tt/(.32*big))
    n=lp(r.normal(size=(2,len(tt))),1500)*np.exp(-tt/.05)*2.0+hp(r.normal(size=(2,len(tt))),3500)*np.exp(-tt/.012)*.5
    return wash(np.tanh((s*.85+n*1.0)*1.3)*.72,BIG,.30*big,2.4)
def press():
    tt=T(.16); x=np.zeros(len(tt))
    for o,g in((0,1),(.062,.6)):
        k=np.maximum(tt-o,0); m=tt>=o
        x+=m*g*(np.sin(2*np.pi*2350*k)*np.exp(-k/.004)*.5+np.sin(2*np.pi*3900*k)*np.exp(-k/.0025)*.35+np.sin(2*np.pi*(165+90*np.exp(-k/.01))*k)*np.exp(-k/.022)*1.0)
    x+=hp(rng.normal(size=len(tt)),3000)*np.exp(-tt/.0015)*.5; return wash(x,ROOM,.18,.4)
def tick(f=2100,seed=0):
    tt=T(.05); x=(np.sin(2*np.pi*f*tt)*np.exp(-tt/.0045)+.5*np.sin(2*np.pi*f*2.71*tt)*np.exp(-tt/.002)+.35*np.sin(2*np.pi*f*.31*tt)*np.exp(-tt/.007)); x[:20]*=np.linspace(0,1,20); return x
def pop(f0=340,f1=980,d=.09):
    tt=T(d); f=f0*(f1/f0)**(tt/d); x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*np.clip(tt/d,0,1))**.7*np.exp(-tt/.05); x=np.tanh(x*2.2)*.7+.45*np.sin(4*np.pi*np.cumsum(f)/SR)*np.exp(-tt/.03); x+=.4*(np.sin(2*np.pi*2600*tt)*np.exp(-tt/.004)+hp(rng.normal(size=len(tt)),3500)*np.exp(-tt/.003)*.5); return wash(x,ROOM,.2,.35)
def bell(m,d=1.6,g=.9):
    tt=T(d); f=mtof(m); mod=np.sin(2*np.pi*f*3.501*tt)*1.3*np.exp(-tt/.16); x=np.sin(2*np.pi*f*tt+mod)*np.exp(-tt/.5)+.3*np.sin(2*np.pi*f*2.003*tt)*np.exp(-tt/.25); x*=np.minimum(tt/.0015,1)*np.clip((d-tt)/.2,0,1); return wash(x*g,HALL,.4,1.6)
def shimmer(d=1.6,up=True,seed=0,scale=(0,3,5,7,10)):
    r=np.random.default_rng(seed); b=np.zeros((2,int((d+2)*SR))); n=int(d*22)
    for i in range(n):
        k=i/n; kk=k if up else 1-k; m=84+int(kk*3)*12*.5//1+scale[r.integers(5)]+12*(r.random()<kk*.6); tt=T(.35)
        x=st(np.sin(2*np.pi*mtof(m+5)*tt)*np.exp(-tt/.07)*np.minimum(tt/.002,1),r.uniform(-.9,.9)); j=int((k*d)*SR); b[:,j:j+x.shape[1]]+=x*(.3+.7*np.sin(np.pi*k))
    y=b+signal.fftconvolve(b,HALL,axes=1)[:,:b.shape[1]]*.6; return y/np.abs(y).max()
def zwip(d=.22,f0=220,f1=900,seed=0):    # rubbery stretch for the type
    n=int(d*SR); k=np.arange(n)/n; f=f0*(f1/f0)**(k**1.4); s=saw(f,n)*.5+np.sin(2*np.pi*np.cumsum(f)/SR)
    y=bp(s,500,3200,1)*np.sin(np.pi*k)**1.2; return wash(y/np.abs(y).max(),ROOM,.25,.3)
def suck(d,seed=0):
    x=wash(st(hp(np.random.default_rng(seed).normal(size=int(.08*SR)),700)*np.exp(-T(.08)/.03)),BIG,1.6,d)[:,:int(d*SR)][:,::-1]
    k=np.arange(x.shape[1])/x.shape[1]; x=x*k**1.5; return x/np.abs(x).max()
def riser(d,seed=0):
    n=int(d*SR); k=np.arange(n)/n; x=sweep(d,350,9000,1.0,.985,1.7,seed,(0,0),1.2); f=mtof(53+24*k**1.5)
    s=np.stack([saw(f*(1+q),n)+saw(f*1.5*(1-q),n)*.6 for q in(.006,-.006)]); s=hp(lp(s,5000),400)*k**2.2*(.65+.35*np.sin(2*np.pi*np.cumsum(4+14*k)/SR)); return (x*.8+s*.28)*np.clip((1-k)*n/400,0,1)
def scratch(d=.3,seed=0):
    n=int(d*SR); k=np.arange(n)/n; v=np.sin(2*np.pi*k*1.5)*np.exp(-k*.6); f=abs(v)*1500+90; s=saw(f,n)*.5; no=np.random.default_rng(seed).normal(size=n)
    y=bp(s+no*.5*abs(v),500,5000)*abs(v)**.5*np.clip((1-k)*12,0,1); return wash(y/np.abs(y).max(),ROOM,.15,.3)
def crackle(d,seed=0):
    r=np.random.default_rng(seed); x=np.zeros((2,int(d*SR)))
    for i in range(int(d*26)): x[r.integers(2),r.integers(x.shape[1])]=r.normal()*r.random()
    y=bp(x,900,7500,1); y/=np.abs(y).max(); y+=bp(r.normal(size=y.shape),3000,8000)*.012; k=np.arange(y.shape[1])/y.shape[1]; return y*np.clip(k*8,0,1)*np.clip((1-k)*4,0,1)
# --- S1 press play
cue('type slam',impact(.5,1),0,.42); cue('stretch',zwip(.24,200,700),1,.16,-.3); cue('stretch',zwip(.24,260,900),2,.16,.3); cue('stretch',zwip(.24,320,1100),3,.17)
cue('press',press(),4,.95); cue('ripple',bell(77,1.4),4.05,.20); cue('riser',riser(b2(3.5),3),4,.42); cue('suck',suck(b2(2.4),2),5.1,.34); cue('dot',pop(700,240,.08),7.5,.45)
# --- S2 drop
cue('DROP',impact(1.25,5),8,.95); cue('burst',whoosh(1.5,5000,300,.06,8,(0,0)),8,.40); 
for i,b in enumerate(range(9,16)): cue('fly-by',whoosh(.42,700+140*i,2600+200*i,.62,20+i,((-.9,.9),(.9,-.9))[i%2]),b,.30,lead=.42*.62); cue('word',pop(180+22*i,420+50*i,.07),b,.26)
cue('flood',whoosh(.62,260,3600,.8,31,(0,0),.7),16,.52,lead=.50)
# --- S3 counter
cue('flood hit',impact(.6,9),16,.50); cue('stretch',zwip(.2,240,760),16.5,.13)
tt_=0
import math
for i in range(46):   # odometer ticks slow down into the landing
    k=i/46; b=16.4+3.55*(1-(1-k)**.55) if False else 16.4+3.5*(k**1.55); cue('tick',tick(1500+900*k+60*(i%3)),b,.17+.10*k,.5*math.sin(i*1.3))
for i,b in enumerate((18.8,19.1,19.4,19.7,20)): cue('digit lock',press(),b,.38+.05*i,-.5+.25*i); cue('digit note',bell((72,75,77,80,84)[i],.9),b,.13+.02*i,-.5+.25*i)
cue('count lands',impact(.55,11),20,.50); cue('sparkle',shimmer(1.1,True,4),20,.13)
cue('swap',whoosh(.5,3000,500,.55,33,(.7,-.7)),22,.36,lead=.27); cue('word',pop(200,520,.08),22,.36)
[cue('shuffle',pop(300+140*i,820+160*i,.08),22.5+i*.5,.55,(-.4,.4)[i]) for i in range(2)]
[cue('shuffle swish',whoosh(.3,900,3600,.5,130+i,((-.8,.8),(.8,-.8))[i]),22.5+i*.5,.42,lead=.13) for i in range(2)]
cue('to dark',whoosh(.7,300,4200,.8,35,(-.4,.4),.7),24,.46,lead=.56)
# --- S4 records
for i in range(4): cue('record in',whoosh(.4,900+200*i,2800,.7,40+i,((.9,-.2),(-.9,.2))[i%2]),24+i*1.0,.34,lead=.28); cue('record lands',wash(conga(120+14*i,.07),ROOM,.25,.3),24+i,.42); cue('rank',bell((65,68,72,75)[i],.7),24+i,.12)
cue('number one',impact(.8,13),28,.62); cue('scratch',scratch(.30,2),27.62,.36); cue('chord ping',bell(84,1.8),28,.20); cue('crackle',crackle(1.9,5),28.1,.22)
for i in range(3): cue('player in',pop(300+90*i,800+150*i,.07),28.85+i*.2,.24)
cue('dive',whoosh(b2(2.2),220,3200,.92,47,(0,0),.9),32,.52,lead=b2(2.05)); 
# --- S5 breakdown
cue('underwater',impact(.9,15),32,.45); cue('orb pad',shimmer(2.6,False,8),32,.12)
for i,b in enumerate((32.5,34,35.5)): cue('soft in',whoosh(.7,500,1600,.5,60+i,(-.5,.5)),b,.16,lead=.2); cue('soft note',bell((77,80,84)[i],1.6),b,.13)
cue('riser',riser(b2(3.7),9),36,.52); cue('suck',suck(b2(1.8),7),37.85,.42); cue('dot',pop(800,220,.09),39.68,.5)
# --- S6 drop 2 : genre a beat
cue('DROP 2',impact(1.3,17),40,1.0); cue('burst',whoosh(1.4,6000,260,.05,70,(0,0)),40,.42)
for i in range(1,8): cue('genre cut',whoosh(.30,(500,3200)[i%2],(3400,520)[i%2],.66,71+i,((-.95,.95),(.95,-.95))[i%2]),40+i,.42,lead=.2); cue('genre hit',(zwip(.18,180+40*i,620+60*i) if i%2 else pop(160+20*i,620,.09)),40+i,.24 if i%2 else .34)
# --- S7 city + card
cue('city',impact(.9,19),48,.66); cue('swoop',whoosh(b2(3.6),180,1900,.45,81,(-.9,.9),.9),48,.34)
for i in range(3): cue('word',pop(200+60*i,560+120*i,.08),49+i,.32)
cue('card in',whoosh(.7,3600,420,.72,83,(.8,0)),52,.46,lead=.5); cue('card lands',press(),52,.6); cue('holo',shimmer(1.3,True,12),52,.17)
cue('flip',whoosh(.36,800,2600,.55,84,(-.7,.7)),54,.42,lead=.18); cue('flip snap',press(),54.1,.5); 
for i in range(3): cue('row',pop(420+110*i,900+200*i,.06),54.13+i*.35,.32,(-.3,0,.3)[i])
cue('card out',whoosh(.5,600,4200,.8,85,(0,0)),56,.44,lead=.38)
# --- S8 end
cue('word slam',impact(.6,21),56,.55); cue('word slam',impact(.6,22),58,.55); cue('stretch',zwip(.4,160,900),58.4,.20)
cue('last riser',whoosh(b2(1.0),300,6500,.95,90,(0,0),.7),60,.50,lead=b2(.95))
cue('FINAL',impact(1.4,23),60,1.0); cue('dot lands',pop(260,900,.11),60.75,.55); cue('signature',bell(84,2.2),60.75,.18); cue('signature',bell(91,2.4),61.25,.16); cue('sparkle',shimmer(1.6,True,15),61,.10)
cue('loop',whoosh(b2(2.2),240,2600,.93,95,(0,0),.8),68,.40,lead=b2(2.05))
sfx=fx.b[:,:N]
# music tucks under every effect so the SFX read clean
env=np.abs(sfx).max(0); env=signal.sosfiltfilt(sos('low',9,1),env); g=1-.40*np.clip(env/.30,0,1); lowm=signal.sosfiltfilt(sos('low',240,2),music); musicd=lowm*(.78+.22*(g-.6)/.4)+(music-lowm)*g
def soft(x,th=.72): a=np.abs(x); return np.where(a>th,np.sign(x)*(th+(1-th)*np.tanh((a-th)/(1-th))),x)
lvl=.80/np.percentile(np.abs(music),99.7); musicd*=lvl; sfx=hp(sfx,32)*1.18; sfx+=.45*hp(sfx,3500,1); musicd+=.55*hp(musicd,3200,1)
mix=hp(musicd+sfx,24); 
def limit(x,c=.80):   # 4 ms look-ahead limiter
    pk=np.abs(x).max(0); n=int(.004*SR); from_=np.maximum.reduceat if False else None
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    m=maximum_filter1d(pk,2*n+1); gr=np.minimum(1,c/np.maximum(m,1e-6)); rel=int(.06*SR); gr=-maximum_filter1d(-gr,1); gr=uniform_filter1d(gr,n); return x*np.minimum(gr,1)
mix=limit(soft(mix*1.25,.85)); k=np.ones(N); k[-int(.02*SR):]=np.linspace(1,0,int(.02*SR)); mix=np.clip(mix*k,-.98,.98)
def w(p,x): wavfile.write(os.path.join(HERE,p),SR,(np.clip(x,-1,1).T*32767).astype(np.int16))
w('music.wav',musicd); w('sfx.wav',sfx); w('mix_raw.wav',mix)
# ================================================================= data the picture reads
FPS=60; nf=int(DUR*FPS)+2; mono=musicd.mean(0); f,tt,Z=signal.stft(np.pad(mono,(0,SR)),SR,nperseg=2048,noverlap=2048-800); mag=np.abs(Z)
edges=np.geomspace(38,13000,25); bands=np.array([mag[(f>=a)&(f<max(b,a+24))].mean(0) for a,b in zip(edges[:-1],edges[1:])])
bands=np.log1p(bands/np.percentile(bands,97,axis=1,keepdims=True)*4)/np.log(5); 
for i in range(1,bands.shape[1]): bands[:,i]=np.maximum(bands[:,i],bands[:,i-1]*.86)
bands=np.clip(bands[:,:nf],0,1.15)
json.dump({'bpm':BPM,'period':P,'offset':0,'duration':DUR,'beats':[round(i*P,5) for i in range(BEATS)],'downbeats':[round(i*P,5) for i in range(0,BEATS,4)],'kicks':kicks,'cues':sorted(cues),'bands':[[round(float(v),2) for v in bands[:,i]] for i in range(bands.shape[1])]},open(os.path.join(HERE,'..','beats.json'),'w'))
print('cues',len(cues),'peak',np.abs(mix).max())
