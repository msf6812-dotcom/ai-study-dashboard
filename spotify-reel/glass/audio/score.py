# /// script
# dependencies=["numpy","scipy"]
# ///
"""One Tap: soft deep-house bed + tactile sound design, all original synthesis. 120 BPM, 54 beats."""
import os,re
SRC=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','film','audio','score.py')).read()
pre=SRC[:SRC.index('# ================================================================= MUSIC')].replace('BPM=126','BPM=120').replace('BEATS=68; DUR=32.4','BEATS=48; DUR=24.0')
exec(pre)
P=.5; b2=lambda b:b*P
mu,dr,bs,fx=Bus(),Bus(),Bus(),Bus(); cues=[]
AIR=ir(3.4,9000,.025,11); PLATE=ir(1.3,10000,.008,12)
# ---------------- music: warm electric piano, round sub, soft drums
def rhodes(m,d,v=1.0):
    n=int((d+.5)*SR);t=np.arange(n)/SR;f=mtof(m);o=[]
    for c in range(2):
        g=f*(1+(.0009 if c else -.0009)); tine=np.sin(2*np.pi*g*14*t)*.28*np.exp(-t/.05)*v
        x=np.sin(2*np.pi*g*t+(.55*v*np.exp(-t/.5)+.12)*np.sin(2*np.pi*g*t)+tine)+.22*np.sin(2*np.pi*g*2*t)*np.exp(-t/.35); o.append(x*(1+.16*np.sin(2*np.pi*3.1*t+(np.pi if c else 0))))
    return np.array(o)*np.minimum(t/.004,1)*np.exp(-t/1.5)*np.clip((n/SR-t)/.45,0,1)
def pad(ms,d,c0=500,c1=900,a=1.0,r=1.2): return supersaw(ms,d,c0,c1,a,r,.006)
CH=[[53,60,63,67,72],[49,56,60,65,72],[56,60,63,67,70],[51,58,62,65,70]]; RT=[29,37,32,27]
SK=lambda:None
def kick2():
    t=T(.34);f=46+70*np.exp(-t/.028);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.14)*np.clip((.34-t)/.05,0,1)*np.minimum(t/.0012,1);return np.tanh(x*1.5)/.9+lp(hp(rng.normal(size=len(t)),900),5000)*np.exp(-t/.004)*.13
def sub(m,d):
    t=T(d);f=mtof(m);x=np.sin(2*np.pi*f*t)+.38*np.sin(4*np.pi*f*t)+.16*np.sin(6*np.pi*f*t);return np.tanh(x*1.1)*np.minimum(t/.008,1)*np.clip((d-t)/.05,0,1)*np.exp(-t/.6)
def snap():
    t=T(.25);x=np.stack([bp(rng.normal(size=len(t)),1400,6500)*(np.exp(-t/.03)+.6*np.where(t>.012,np.exp(-(t-.012)/.05),0)) for _ in(0,1)]);return wash(x/np.abs(x).max(),PLATE,.45,.9)
KK,SN2,OH2=kick2(),snap(),lp(hat(.02,True),11000); HH=[lp(hat(.012+.004*i),12500) for i in range(3)]
mu.add(pad([53,60,67],b2(16)+.6,260,700,2.0,.8),0,.16); 
for b,m in((1,72),(3.5,75),(6,79),(8.5,77),(11,74),(13,72)): mu.add(rhodes(m,1.4,.6),b2(b),.085)
kicks=[]
for bar in range(7):
    b=16+bar*4; c=CH[bar%4]; soft=32<=b<36
    mu.add(pad(c[:4],b2(4)+.5,520,1100,.2,.5),b2(b),.14)
    for o,g,d in((0,1,1.1),(1.5,.7,.6),(2.75,.8,.9)):
        for i,m in enumerate(c): mu.add(rhodes(m,d*P,g),b2(b+o)+i*.006,.10*g)
    for o,m in(((.75,84),(1.75,79),(3.25,82)),((1.25,80),(2.25,84),(3.5,87)))[bar%2]: mu.add(rhodes(m,.5,.8),b2(b+o),.075)
    r=RT[bar%4]
    for o,d,k in((.5,.4,0),(1.5,.22,0),(1.75,.3,12),(2.5,.4,0),(3.5,.25,7),(3.75,.25,0)): bs.add(sub(r+k,d*.9),b2(b+o),.34*(.5 if soft else 1))
    for q in range(4):
        if not soft: dr.add(KK,b2(b+q),.55); kicks.append(b+q)
        if q%2: dr.add(SN2,b2(b+q),.15)
        dr.add(OH2,b2(b+q+.5),.085,.2)
        for s in range(4): dr.add(HH[(q+s)%3],b2(b+q+s/4+(.05 if s%2 else 0)),(.02,.045,.03,.055)[s],-.3)
for i,m in enumerate([41,53,60,63,67,72,79]): mu.add(rhodes(m,3.5,.8),b2(44)+i*.03,.15)
mu.add(pad([53,60,67,72],b2(10),900,300,.5,3.2),b2(44),.17); bs.add(sub(29,1.6),b2(44),.35)
for b,m in((46,84),(48,87),(50,91)): mu.add(rhodes(m,1.8,.6),b2(b),.09)
t=np.arange(N+SR*4)/SR;duck=np.ones_like(t)
for b in kicks:
    i=int(b2(b)*SR);n=int(.28*SR);k=np.arange(n)/n;duck[i:i+n]=1-.55*(1-k)**1.6*np.minimum(np.arange(n)/90,1)
mw=hp(mu.b,120);mw=mw+.35*verb(mw,AIR); music=(mw*duck*1.35+hp(bs.b,30)*duck+dr.b)[:,:N]
# ---------------- tactile sound design
def cue(name,x,beat,g,pan=0,lead=0.0):
    if beat>=38: beat-=6
    fx.add(x,b2(beat)-lead,g,pan); cues.append([round(beat,3),name])
def modal(fs,ds,gs,d,I=PLATE,w=.25,nz=.0):
    tt=T(d);x=sum(g*np.sin(2*np.pi*f*tt)*np.exp(-tt/e) for f,e,g in zip(fs,ds,gs))+nz*hp(rng.normal(size=len(tt)),2500)*np.exp(-tt/.0015);return wash(x*np.minimum(tt/.0006,1),I,w,1.2)
def thump(f0=42,a=52,d=.22,w=.35):     # deep, round, felt more than heard
    tt=T(.9);f=f0+a*np.exp(-tt/.045);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-tt/d);x=np.tanh(x*1.7)*.8+lp(rng.normal(size=len(tt)),420)*np.exp(-tt/.03)*.9+lp(hp(rng.normal(size=len(tt)),900),3200)*np.exp(-tt/.005)*.22;return wash(x,AIR,w,2.2)
def glass(m,g=1): f=mtof(m);return modal([f,f*2.76,f*5.4,f*8.9],[.55,.22,.09,.03],[1,.38,.2,.1],1.4,AIR,.5,.12)*g
def tap(f=1900): return modal([f,f*1.62,210],[.007,.004,.02],[.7,.35,.8],.12,PLATE,.22,.45)
def key(i): r=np.random.default_rng(i);f=1500+r.random()*900;return modal([f,f*2.3,280+60*r.random()],[.004,.0025,.011],[.5,.3,.7],.06,PLATE,.16,.35)
def air(d,f0,f1,pk=.6,seed=0,pan=(-.5,.5),w=1.05):  # wide silky whoosh with a hall behind it
    x=sweep(d,f0,f1,w,pk,2.4,seed,pan);x=wash(x,AIR,.5,1.6);return x/np.abs(x).max()
def bubble(f0,f1,d=.11): tt=T(d);f=f0*(f1/f0)**(tt/d)**.8 if False else f0*(f1/f0)**np.power(tt/d,.7);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*tt/d)**.8;return wash(x,PLATE,.3,.8)
def swell(ms,d,r=1.2): x=pad(ms,d,400,3800,d*.8,d*.18);return wash(x,AIR,.5,2)
def sparkle(seed=0,d=.9,base=84):
    r=np.random.default_rng(seed);b=np.zeros((2,int((d+2.6)*SR)))
    for i in range(14): g=glass(base+(0,3,7,10,12,15,19)[r.integers(7)],.5+.5*r.random())[:,:int(1.6*SR)];j=int(i/14*d*SR);p=r.uniform(.2,.8);b[0,j:j+g.shape[1]]+=g[0]*(1-p);b[1,j:j+g.shape[1]]+=g[1]*p
    return b/np.abs(b).max()
cue('orb falls',air(.55,2600,500,.8,1,(0,0)),1,.20,lead=.46);cue('orb lands',thump(44,60,.26),1,.72);cue('orb tone',glass(72),1,.10);cue('bounce',thump(50,40,.1,.2),1.72,.22)
cue('unfold',air(.6,500,2400,.55,2),2.5,.24,lead=.25);cue('glass settles',glass(79),2.8,.09)
cue('press down',tap(1500),4.8,.55);cue('press',thump(42,70,.24),4.85,.80);cue('release',tap(2300),5.1,.42);cue('ripple',air(1.1,900,3200,.25,3,(-.2,.2)),5.0,.20,lead=.1)
cue('stretch',air(.7,420,2800,.6,4,(-.7,.7)),6.3,.32,lead=.3);cue('snap',tap(1750),6.75,.30)
TXT='feel so close';KT=[7.5+i*.345+(.09 if i%3==1 else 0) for i in range(len(TXT))]
for i,b in enumerate(KT): cue('key',key(i),b,.95+.15*(i%4==0),.25*np.sin(i*2.1))
cue('enter',tap(1350),12.9,1.0);cue('enter thump',thump(44,50,.18),12.95,.55)
cue('open',air(1.0,260,3000,.55,5,(-.4,.4)),14.1,.42,lead=.5);cue('open swell',swell([65,72,77,79],1.3),14.2,.16,lead=.5);cue('card lands',thump(40,46,.3),14.7,.55)
cue('play tap',tap(1700),15.95,.62);cue('music in',thump(41,80,.34,.5),16,.85);cue('shine',sparkle(3,.7),16.05,.10)
cue('heart tap',tap(2100),20,.5);cue('heart',bubble(420,1250),20.08,.42);cue('heart spark',sparkle(5,.4,91),20.12,.13)
cue('shrink',air(.8,3000,500,.5,6,(.5,-.5)),23.9,.38,lead=.35);cue('covers spread',air(.9,600,2600,.5,7,(-.9,.9)),24.3,.30,lead=.3)
for i,b in enumerate((26,27.5,29,30.5)): cue('slide',air(.42,900+150*i,2600,.55,10+i,(.8,-.8)),b,.27,lead=.2);cue('detent',tap(1500+130*i),b+.28,.50);cue('detent low',thump(56,44,.09,.15),b+.28,.38);cue('note',glass((72,75,79,84)[i]),b+.3,.085)
cue('tuck away',air(.8,2400,420,.5,20,(.4,-.3)),32.1,.34,lead=.3)
cue('gather',air(.8,500,2800,.7,30,(.6,-.2)),38.2,.36,lead=.45);cue('ring',swell([60,67,72],1.0),38.6,.13,lead=.3)
for i in range(30): k=i/30;cue('count',key(200+i),38+.7+3.3*k**.62,.20+.14*k,.4*np.sin(i))
cue('count lands',thump(42,66,.3,.45),42,.76);cue('count bell',glass(84),42,.13);cue('spark',sparkle(9,.8),42.05,.12)
cue('collapse',air(1.0,3400,300,.82,31,(0,0)),44,.44,lead=.85);cue('orb home',thump(38,70,.42,.6),44,.90)
cue('words',air(.7,800,2000,.4,33),44.9,.16,lead=.1);cue('words out',air(.6,1800,700,.5,34),48.2,.18,lead=.2)
cue('name in',air(.9,400,2600,.6,35,(-.6,.6)),48.9,.30,lead=.4);cue('full stop',bubble(300,760),49.8,.40);cue('signature',glass(79),49.85,.17);cue('signature 2',glass(84),50.35,.17);cue('last swell',swell([60,67,72,79],1.6),50,.08,lead=.5)
def drop(f,d=.16,g=1):   # a bubble rising: the actual physics of a water drop
    tt=T(d);ff=f*(1+1.1*(tt/d)**1.6);return wash(np.sin(2*np.pi*np.cumsum(ff)/SR)*np.exp(-tt/(d*.26))*np.minimum(tt/.002,1)*g,AIR,.55,2.6)
def splash(seed,n=9,d=.5):
    r=np.random.default_rng(seed);b=np.zeros((2,int((d+3)*SR)))
    for i in range(n): x=drop(380*2**(r.random()*1.9),.06+.12*r.random(),.35+.65*r.random());j=int(r.random()**1.7*d*SR);p=r.uniform(.15,.85);b[0,j:j+x.shape[1]]+=x[0]*(1-p);b[1,j:j+x.shape[1]]+=x[1]*p
    return b/np.abs(b).max()
for b,g,n in((1,.50,11),(5,.34,8),(14.7,.24,7),(16.05,.36,10),(20.1,.2,5),(42,.30,9),(44,.55,14),(49.85,.3,6)): cue('splash',splash(int(b*10),n),b,g)
for i,b in enumerate((26.28,27.78,29.28,30.78)): cue('drop',drop((520,590,660,780)[i]),b,.30,(-.3,.3)[i%2])
for b in(6.75,12.95,24.3): cue('drop',drop(460+40*b%200),b,.24)
W_=Bus();r=np.random.default_rng(77);tt=np.arange(N+SR)/SR;wl=np.zeros((2,len(tt)))
for c in range(2):
    n=r.normal(size=len(tt)); lo=lp(n,210,2)*(.75+.35*np.sin(2*np.pi*.11*tt+c)); mid=bp(n,260,900,1)*(.42+.38*np.sin(2*np.pi*.17*tt+1.3*c)*np.sin(2*np.pi*.063*tt+.6)); hi=bp(n,1100,3600,1)*np.clip(.16+.20*np.sin(2*np.pi*.13*tt+2+c*.9),0,1)*.30
    wl[c]=lo*.9+mid*.5+hi*.45
wl/=np.sqrt((wl**2).mean());W_.add(wl*.05,0,1)
for i in range(58): W_.add(drop(300*2**(r.random()*2.0),.05+.13*r.random()),r.random()*(DUR-1),.008+.020*r.random()**2,r.uniform(-.9,.9))
dp=np.sin(2*np.pi*43.65*tt+.6*np.sin(2*np.pi*.09*tt))+.5*np.sin(2*np.pi*65.4*tt+np.sin(2*np.pi*.07*tt));W_.add(dp*.018*np.minimum(tt/2,1),0,1)
music=W_.b[:,:N]
sfx=fx.b[:,:N]
env=signal.sosfiltfilt(sos('low',7,1),np.abs(hp(sfx,250)).max(0));g=1-.25*np.clip(env/.11,0,1);low=signal.sosfiltfilt(sos('low',200,2),music);music=low*(.85+.15*g)+(music-low)*g
fade=np.ones(N);n=int(1.3*SR);fade[-n:]=np.cos(np.linspace(0,np.pi/2,n))**1.5
def rms(x,a,z): return np.sqrt((x[:,int(a*SR):int(z*SR)]**2).mean())
music*=.030/rms(music,4,18)*fade*np.minimum(np.arange(N)/(.25*SR),1);sfx=(sfx+.3*hp(sfx,4000,1))*.80*fade;mix=hp(music+sfx,26)
from scipy.ndimage import maximum_filter1d,uniform_filter1d
def lim(x,c): n=int(.004*SR);return x*uniform_filter1d(np.minimum(1,c/np.maximum(maximum_filter1d(np.abs(x).max(0),2*n+1),1e-6)),n)
G=2.5;mix=lim(mix*G,.70);only=lim(sfx*G,.70)
def w(p,x): wavfile.write(os.path.join(HERE,p),SR,(np.clip(x,-1,1).T*32767).astype(np.int16))
w('music.wav',music);w('sfx.wav',sfx);w('mix.wav',mix);w('sfx_only.wav',only)
mono=music.mean(0);f,tt,Z=signal.stft(np.pad(mono,(0,SR)),SR,nperseg=2048,noverlap=2048-800);mag=np.abs(Z);ed=np.geomspace(45,9000,17)
B=np.array([mag[(f>=a)&(f<max(b,a+24))].mean(0) for a,b in zip(ed[:-1],ed[1:])]);B=np.clip(B/np.percentile(B,97,axis=1,keepdims=True),0,1.1)**.6
for i in range(1,B.shape[1]): B[:,i]=np.maximum(B[:,i],B[:,i-1]*.9)
B=B[:,:int(DUR*60)+2]
json.dump({'bpm':120,'period':P,'offset':0,'duration':DUR,'beats':[i*P for i in range(48)],'kicks':kicks,'keys':KT,'text':TXT,'cues':sorted(cues),'bands':[[round(float(v),2) for v in B[:,i]] for i in range(B.shape[1])]},open(os.path.join(HERE,'..','beats.json'),'w'))
print('cues',len(cues),'music/sfx rms',20*np.log10(rms(music,4,18)),20*np.log10(rms(sfx,4,18)))
