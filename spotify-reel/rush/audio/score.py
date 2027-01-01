# /// script
# dependencies=["numpy","scipy"]
# ///
"""Rush: sound design built only from recordings (CC0). No synth tones, bells or chimes.
Every tap is a different real touch from a recording of a finger on a phone. Reads the same clock as the film."""
import json,os,subprocess,numpy as np
from scipy import signal
from scipy.io import wavfile
H=os.path.dirname(os.path.abspath(__file__));SR=48000;B=json.load(open(H+'/../beats.json'));T=B['T'];DUR=B['duration'];N=int(DUR*SR)
SY=json.load(open(H+'/rec/sync.json'));r=np.random.default_rng(4);_c={}
def load(n):
    if n not in _c: _c[n]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{H}/rec/{n}.flac','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).astype(float)
    return _c[n]
def filt(x,lo=None,hi=None,o=2):
    if lo: x=signal.sosfilt(signal.butter(o,lo,'high',fs=SR,output='sos'),x,axis=-1)
    if hi: x=signal.sosfilt(signal.butter(o,hi,'low',fs=SR,output='sos'),x,axis=-1)
    return x
def rate(x,k): return x if k==1 else np.interp(np.arange(0,len(x)-1,k),np.arange(len(x)),x)
def room(d,hi,seed,pre=.006):    # small natural space that glues the recordings together
    g=np.random.default_rng(seed);n=int(d*SR);t=np.arange(n)/SR;x=filt(g.normal(size=(2,n)),180,hi)*np.exp(-t*6.9/d);x[:,:int(pre*SR)]=0;return x/np.sqrt((x**2).sum(1,keepdims=True))
ROOM,HALL=room(.38,6500,1),room(1.7,4200,2,.02);DRY,RM,HL,BED=[np.zeros((2,N+4*SR)) for _ in range(4)];cues=[]
def put(x,t,g=1,pan=0,rm=.16,hl=0,name='',sync=0,pk=True):
    if pk: x=x/(np.abs(x).max()+1e-9)
    a,b=pan if isinstance(pan,tuple) else (pan,pan);p=np.linspace(a,b,len(x));s=np.stack([x*np.cos((p+1)*np.pi/4),x*np.sin((p+1)*np.pi/4)])*g*1.2
    i=int(round((t-sync)*SR));
    if i<0: s=s[:,-i:];i=0
    s=s[:,:DRY.shape[1]-i];DRY[:,i:i+s.shape[1]]+=s;RM[:,i:i+s.shape[1]]+=s*rm;HL[:,i:i+s.shape[1]]+=s*hl
    if name: cues.append([round(t,3),name])
LEN={'bass-sub-drop-short':.16,'bass-sub-drop-medium':.20,'boom-hit-strong':.28,'boom-hit-medium':.28,'impact-deep-hard':.30,'impact-deep-firm':.26}   # short punches, no droning tails
def S(n,t,g=1,pan=0,k=1,lo=None,hi=None,rm=.14,hl=0,name=None):
    x=filt(rate(load(n),k),lo,hi)
    if n in LEN: q=np.arange(len(x))/SR;x=x*np.exp(-np.maximum(0,q-.03)/LEN[n]);x[-600:]*=np.linspace(1,0,600)
    put(x,t,g,pan,rm,hl,name or n,SY.get(n,0)/k)
# ---- cut the finger recording into single touches
F=load('finger');h=96;e=np.sqrt(np.convolve(F**2,np.ones(h)/h,'same'))[::h];on=[];k=2
while k<len(e)-60:
    if e[k]>.02 and e[k]>2.2*e[k-2]: on.append(k*h);k+=45
    k+=1
touch=[]
for a,b in zip(on,on[1:]+[len(F)]):
    x=F[max(0,a-240):min(a+int(.20*SR),b-300)].copy()
    if len(x)<3500: continue
    m=int(np.abs(x).argmax());x[-900:]*=np.linspace(1,0,900);x[:60]*=np.linspace(0,1,60);touch.append((x,m/SR,np.abs(x).max()))
touch=[q for q in touch if q[2]>.16];used=[0];print('separate real touches:',len(touch))
def tap(t,g=.8,pan=0,body=.0,name='tap',bright=None):
    x,m,_=touch[(used[0]*7+3)%len(touch)];used[0]+=1;x=filt(rate(x,1+r.uniform(-.03,.03)),70,bright);put(x,t,g,pan,.20,.02,name,m)
    if body: S('foley-fabric-touch',t,body*.5,pan,.8,hi=900,name='tap body');S('impact-light-soft',t,body,pan,.9,hi=700,name='tap weight')
def blop(t,g,i=0,pan=0,k=1):
    x=load('blop%d'%(1+i%3));m=int(np.abs(x).argmax());x=x[max(0,m-3500):m+15000].copy();x[:200]*=np.linspace(0,1,200);x[-3000:]*=np.linspace(1,0,3000);put(rate(x,k),t,g,pan,.15,.30,'water blop',min(m,3500)/SR/k)
def drop(t,g,i=0,pan=0,k=1):
    a=[.165,1.595,3.03,4.46,5.885,7.32,8.755,10.2,11.64,13.08][i%10];x=load('drops')[int((a-.02)*SR):int((a+.11)*SR)].copy();x[-2500:]*=np.linspace(1,0,2500);put(filt(rate(x,k),150,7000),t,g,pan,.15,.35,'water drop',.03)
# ================================================================ the film, moment by moment
S('reverse-whoosh-medium-strong',.34,.34,(-.3,.1));S('whoosh-medium-hard',.26,.55,(-.4,.2),.9)
S('impact-deep-hard',T['land'],.95,hl=.10);S('impact-medium-firm',T['land'],.5);blop(T['land']+.03,.34,0)
tap(T['tap0'],.95,0,.55);S('whoosh-medium-hard',1.34,.78,(-.1,.5),.85,hl=.05);S('bass-sub-drop-short',1.3,.42)
S('foley-glass-slide',T['pill'],.10,(-.5,.5));S('impact-medium-soft',T['pill']+.08,.45);S('swish-medium',T['kb']+.08,.34,(0,0),.9)
for i,t in enumerate(T['keys']):
    x={'f':-.1,'e':-.4,'l':.5,' ':0,'s':-.4,'o':.45,'c':-.15}[T['text'][i]];tap(t,(.95 if T['text'][i]!=' ' else 1.05)*r.uniform(.86,1.1),x*.7,.13 if T['text'][i]!=' ' else .3,'key')
S('swish-soft',T['kbout']+.1,.34,(0,.2))
for i,t in enumerate(T['rows']): S('foley-card-slide',t+.03,.36-.02*i,(-.3+.15*i),1+.05*i);S('foley-card-touch',t+.11,.36,(-.3+.15*i),1+.04*i)
tap(T['pick'],.95,-.15,.55);S('whoosh-medium-hard',T['pick']+.17,.62,(-.5,.5));S('foley-paper-slide',T['pick']+.05,.2,(.5,-.5));S('impact-heavy-firm',T['card']-.02,.5)
for i,t in enumerate(T['bits']): S('foley-card-touch',t+.04,.34,(-.35,.1,.3)[i],.95+.1*i)
tap(T['play'],1.0,0,.7);S('impact-deep-hard',T['play']+.012,1.0,hl=.14);S('bass-sub-drop-medium',T['play']+.02,.62);S('whoosh-fast-hard',T['play']+.09,.42,(-.2,.5));blop(T['play']+.10,.34,1,.2)
S('swish-medium',5.02,.34,(.3,-.3));S('foley-fabric-slide',5.38,.20,(-.4,.3),.8)
for i,t in enumerate(T['ticks']): S('click-rocker-soft',t,.55+.15*(i%3==0),-.45+.9*i/13,.94+.018*i,name='scrub tick')
S('swish-medium',6.24,.36,(.3,-.1))
tap(T['like'][0],.85,.05,.35);tap(T['like'][1],1.0,.05,.6);S('impact-medium-hard',T['like'][1]+.02,.50);blop(T['like'][1]+.05,.50,2,-.1,1.1);S('swish-hard',T['like'][1]+.10,.30,(-.4,.4))
S('swipe-fast-firm',T['fly']+.04,.34,(0,.5));S('foley-plastic-touch',T['likeland'],.45,.4);S('impact-light-firm',T['likeland'],.34,.4)
for i,t in enumerate(T['flicks']):
    tap(t-.03,.9,.3,.12,'flick touch');S('swipe-fast-firm' if i%2 else 'whoosh-fast-hard',t+.055,.60,(.75,-.75),1+.035*i);S('foley-card-slide',t+.03,.34,(.6,-.5),1.15);S('foley-card-touch',t+.13,.52,-.1,.92+.02*i);S('impact-light-firm',t+.12,.36,0,.95)
S('whoosh-slow-hard',T['wall']+.22,.72,(-.6,.6),1.25);
for i in range(16): S('foley-card-touch',T['wall']+.05+.45*(i/16)**.8,.24+.1*r.random(),r.uniform(-.9,.9),r.uniform(.85,1.25),name='wall card')
S('impact-deep-firm',T['wallland'],.95,hl=.12);S('impact-heavy-firm',T['wallland'],.42);S('foley-fabric-slide',10.5,.14,(-.6,.6),.6)
for i in range(13): S('foley-card-touch',10.12+1.3*(i/13)**.72,.20+.02*i,(-.7,.5,-.3,.8)[i%4],.85+.035*i,name='wall riffle')
S('whoosh-slow-hard',11.15,.26,(.7,-.7),.8)
tap(T['walltap'],1.0,0,.7);S('reverse-whoosh-medium-strong',T['suck']+.03,.85,(-.7,0),1.15)
for i in range(18): S('foley-card-slide',T['walltap']+.12+.36*(i/18)**.65,.15+.014*i,r.uniform(-.8,.8)*(1-i/18),1+.045*i,name='wall sucked in')
S('impact-deep-hard',T['ring'],1.0,hl=.16);S('bass-sub-drop-short',T['ring']+.01,.55);S('whoosh-fast-hard',T['ring']+.08,.5,(0,.5));blop(T['ring']+.05,.42,0,-.2,.9)
c0,c1=T['count']; n=30
for i in range(n): q=np.interp((i+.5)/n,[4*x**3 if x<.5 else 1-(2-2*x)**3/2 for x in np.linspace(0,1,200)],np.linspace(0,1,200)); S('click-rocker-soft',c0+(c1-c0)*q,.42+.16*i/n,.35*np.sin(i*.7),.9+.012*i,name='count tick')
S('reverse-whoosh-short-strong',c1-.01,.32);S('impact-heavy-hard',c1,.80,hl=.10);S('impact-deep-firm',c1,.62)
S('swish-hard',13.86,.50,(-.5,.5))
for i,t in enumerate(T['bars']): S('swipe-fast-firm',t+.03,.26,-.5+.25*i,1+.06*i);S('impact-medium-firm',t+.10,.66-.05*i,-.5+.25*i,.9+.07*i);S('foley-card-touch',t+.19,.4,-.5+.25*i,1+.05*i)
S('whoosh-medium-hard',T['barsout']+.14,.55,(-.6,.6),1.1)
for i,t in enumerate(T['words']): S('whoosh-fast-hard',t+.0,.58,((.8,-.8),(-.8,.8),(0,0))[i],.95+.05*i);S('impact-medium-hard',t+.05,.62,0,.9+.06*i);S('impact-deep-firm',t+.05,.52);S('foley-plastic-touch',t+.05,.30)
S('reverse-whoosh-short-strong',T['logo']-.02,.42);S('whoosh-medium-hard',T['logo']-.06,.45,(.4,-.4))
S('impact-deep-hard',T['logo'],1.1,0,.92,hl=.22);S('boom-hit-strong',T['logo'],.75,hl=.1);S('impact-heavy-hard',T['logo'],.55);blop(T['logo']+.08,.42,1,.2,.85);S('whoosh-slow-hard',T['logo']+.35,.30,(-.8,.8),.9)
S('swish-soft',T['tag']+.08,.30,(-.3,.3))
tap(T['end'],1.0,0,.7);S('reverse-whoosh-short-strong',T['end']+.33,.6)
for i in range(14): S('foley-card-slide',T['end']+.06+.018*i,.17+.01*i,.7*np.cos(i*.9),1+.05*i,name='tiles in')
S('impact-deep-hard',T['end']+.36,.9,hl=.3);blop(T['end']+.40,.5,2,0,.9);drop(19.55,.10,3,.3)
# ================================================================ background: a real underwater recording, kept low
u=load('underwater');n=N+SR
for c in(0,1): x=u[int((2+5.3*c)*SR):int((2+5.3*c)*SR)+n].copy();x/=np.sqrt((x**2).mean());BED[c,:n]+=filt(x,70,3200)
for i,(t,g) in enumerate(((.7,.05),(2.6,.05),(4.45,.06),(5.8,.05),(8.9,.05),(10.3,.08),(10.95,.07),(12.9,.05),(14.75,.07),(16.2,.05),(18.2,.08))): drop(t,g,i,(-.6,.5,-.3,.7)[i%4],.9+.06*(i%4))
from scipy.signal import fftconvolve
sfx=(DRY+fftconvolve(RM,ROOM,axes=1)[:,:DRY.shape[1]]*1.0+fftconvolve(HL,HALL,axes=1)[:,:DRY.shape[1]]*1.1)[:,:N];sfx=filt(sfx,28)
env=np.abs(sfx).max(0);env=signal.sosfiltfilt(signal.butter(1,7,'low',fs=SR,output='sos'),env);env/=np.percentile(env,97)
bed=BED[:,:N]*.020*(1-.55*np.clip(env,0,1));f=np.ones(N);f[:int(.15*SR)]=np.linspace(0,1,int(.15*SR));m=int(.75*SR);f[-m:]=np.cos(np.linspace(0,np.pi/2,m))**1.5
def master(x,G):
    y=x*G;y=np.tanh(y*.9)/.9;pk=np.abs(y).max(0);w=int(.004*SR);from scipy.ndimage import maximum_filter1d,uniform_filter1d
    g=np.minimum(1,.74/np.maximum(maximum_filter1d(pk,2*w),1e-9));return y*uniform_filter1d(g,w)
G=1.75;mix=master((sfx+bed)*f,G)
for n,x in(('mix',mix),('bed',bed*f*G),('sfx',sfx*f*G)): wavfile.write(f'{H}/{n}.wav',SR,(np.clip(x,-1,1).T*32767).astype(np.int16))
json.dump(sorted(cues),open(H+'/cues.json','w'));print('cues',len(cues),'peak',round(float(np.abs(mix).max()),3))
