# /// script
# dependencies=["numpy","scipy"]
# ///
"""Drop: recorded sound effects (CC0) timed to, and mixed over, the song in song.wav (supplied by the owner, not in git).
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
# ================================================================ timed to the song: every move sits on its beat
P=T['P'];b=lambda x:x*P
def hit(t,g,sub=0,pan=0): S('impact-medium-hard',t,.55*g,pan);S('impact-heavy-hard',t,.55*g,pan,lo=90,hl=.05);S('foley-card-touch',t,.5*g,pan,.8)
for i in range(16): S('swipe-fast-firm',.04+.80*(i/16)**.85,.16+.02*i,r.uniform(-.9,.9),.85+.04*i,name='covers rush in');S('foley-card-slide',.08+.80*(i/16)**.8,.20+.02*i,r.uniform(-.9,.9),.9+.03*i)
S('reverse-whoosh-medium-strong',T['slam']-.02,.62,(-.5,0));hit(T['slam'],1.25);S('impact-deep-hard',T['slam'],1.0,hl=.15);blop(T['slam']+.05,.34,0)
tap(T['tap0'],1.0,0,.6);S('whoosh-medium-hard',b(3.45),.62,(-.6,.5));S('foley-glass-slide',b(3.6),.08);S('impact-light-firm',b(4),.34)
for i,t in enumerate(T['keys']): ch=T['text'][i];tap(t,(1.0 if ch!=' ' else 1.1)*r.uniform(.88,1.08),{'w':-.5,'h':.1,'e':-.35,'r':-.25,' ':0,'y':.1,'o':.5,'u':.3,'a':-.55}[ch]*.7,.16 if ch!=' ' else .32,'key')
S('swish-medium',T['kbout']+.08,.36,(0,.3))
for i,t in enumerate(T['rows']): S('foley-card-slide',t+.03,.34,-.3+.15*i,1+.05*i);S('foley-card-touch',t+.11,.40,-.3+.15*i,1+.04*i)
tap(T['pick'],1.0,-.15,.6);S('whoosh-medium-hard',T['pick']+.15,.58,(-.5,.5));S('impact-medium-firm',T['card'],.45)
for i,t in enumerate(T['bits']): S('foley-card-touch',t+.03,.38,(-.35,.1,.3)[i],.95+.1*i)
S('reverse-whoosh-long-strong',T['play']-.03,.55,(-.4,.1))
tap(T['play'],1.15,0,.7);hit(T['play'],1.3);S('whoosh-fast-hard',T['play']+.10,.62,(-.5,.5));S('whoosh-slow-hard',T['play']+.35,.42,(.7,-.7),1.1)
for i in range(10): S('foley-card-slide',T['play']+.05+.05*i,.26,r.uniform(-.9,.9),.9+.05*i,name='covers burst')
S('swish-medium',b(11.75),.40,(.3,-.3))
for i,t in enumerate(T['ticks']): S('click-rocker-soft',t,.85+.15*(i%4==0),-.5+i/15,.94+.018*i,name='scrub tick')
S('swish-medium',b(14.15),.42,(.4,-.1));tap(T['like'][0],1.0,.05,.4);tap(T['like'][1],1.1,.05,.6);S('impact-medium-hard',T['like'][1]+.01,.55);blop(T['like'][1]+.05,.62,2,-.1,1.1);S('swish-hard',T['like'][1]+.10,.42,(-.5,.5));S('whoosh-medium-hard',b(15.85),.6,(-.2,.5),1.1)
for i,t in enumerate(T['flicks']): tap(t-.03,.95,.3,.12,'flick touch');S('swipe-fast-firm' if i%2 else 'whoosh-fast-hard',t+.02,.80,(.8,-.8) if i%2 else (.8,-.5),1+.03*i);S('foley-card-slide',t+.01,.42,(.6,-.5),1.15);S('foley-card-touch',t+.08,.70,-.1,.92+.02*i)
S('whoosh-slow-hard',b(21.5),.66,(-.7,.7),1.3);hit(T['wallland'],.9)
for i in range(12): S('foley-card-touch',T['wall']+.03+.3*(i/12)**.8,.34,r.uniform(-.9,.9),r.uniform(.85,1.25),name='wall card')
for i in range(20): S('foley-card-touch',b(22.25+i*.125),.26+.012*i,(-.7,.5,-.3,.8)[i%4],.85+.025*i,name='wall riffle')
tap(T['walltap'],1.15,0,.7);S('reverse-whoosh-medium-strong',T['suck']+.03,.9,(-.7,0),1.15)
hit(T['ring'],1.2);S('whoosh-fast-hard',T['ring']+.08,.55,(0,.5));blop(T['ring']+.05,.5,0,-.2,.9)
c0,c1=T['count'];n=32
for i in range(n): q=np.interp((i+.5)/n,[4*x**3 if x<.5 else 1-(2-2*x)**3/2 for x in np.linspace(0,1,200)],np.linspace(0,1,200)); S('click-rocker-soft',c0+(c1-c0)*q,.62+.2*i/n,.4*np.sin(i*.7),.9+.012*i,name='count tick')
S('reverse-whoosh-short-strong',c1-.01,.45);hit(c1,1.1)
S('whoosh-slow-hard',T['storm']+.25,.70,(-.8,.8));
for i,t in enumerate(T['hits']): S('whoosh-medium-hard',t+.02,.62,((-.9,.9),(.9,-.9))[i%2],1+.08*i);hit(t,.62+.06*i,0,(-.3,.3)[i%2])
for i in range(22): S('foley-card-slide',T['storm']+.1+(T['gather']-T['storm'])*(i/22)**.8,.24+.01*i,np.sin(i*1.3)*.9,.85+.03*i,name='covers spiral')
S('riser-1s-strong',T['logo']-.02,.34);S('reverse-whoosh-medium-strong',T['logo']-.02,.85,(-.3,.1))
hit(T['logo'],1.4);S('impact-deep-hard',T['logo'],1.0,hl=.25);blop(T['logo']+.08,.45,1,.2,.85)
for i in range(14): S('foley-card-touch',T['logo']+.04+.035*i,.34-.012*i,r.uniform(-.9,.9),.85+.03*i,name='end wall')
S('swish-soft',T['tag']+.02,.42,(-.3,.3));S('foley-plastic-touch',b(38)+.03,.6);S('swish-soft',b(38),.3)
tap(T['end'],1.2,.05,.75);hit(T['end'],1.1);S('whoosh-slow-hard',T['end']+.28,.60,(-.8,.8),1.1);blop(T['end']+.06,.5,2,0,1)
for i in range(24): S('foley-card-slide',T['end']+.15+1.6*(i/24)**.8,.20,np.sin(i*1.7)*.9,.95+.025*i,name='end wall races')
S('whoosh-slow-hard',20.72,.70,(.8,-.8),1.2);S('whoosh-medium-hard',20.62,.45,(-.7,.7))
for i in range(9): S('foley-card-slide',20.45+.05*i,.30,r.uniform(-.9,.9),.9+.04*i,name='loop back to start')
# ================================================================ the song, cut on its own grid: the drop lands on the play tap
from scipy.signal import fftconvolve
from scipy.ndimage import maximum_filter1d,uniform_filter1d
sr,so=wavfile.read(H+'/song.wav');so=so.astype(float).T/32768
k0=int(17.854*SR)   # attack of the first kick, measured; every later kick sits within 4 ms of the 126 BPM grid
song=np.zeros((2,N));p0=int(round(T['play']*SR));src=k0-p0;song[:,:p0]=so[:,src:src+p0]
# nothing repeats: 16 beats of the drop, then the verse that comes before the build in the recording. It runs out
# exactly where the film starts, so a replay carries the song straight on.
B=P*SR;j0=p0+int(round(16*B));song[:,p0:j0]=so[:,k0:k0+j0-p0]
v0=k0-int(round(28*B));n=N-j0;verse=so[:,v0:v0+n].copy()
rms=lambda x:np.sqrt((x**2).mean())
verse*=.62*rms(so[:,k0:k0+j0-p0])/rms(verse)                      # lift it towards the drop
X=int(.03*SR);verse[:,:X]*=np.sin(np.linspace(0,np.pi/2,X));song[:,j0:]=verse
tl=int(.5*B);song[:,j0:j0+tl]+=so[:,k0+j0-p0:k0+j0-p0+tl]*np.cos(np.linspace(0,np.pi/2,tl))   # the drop rings out under the join
low=signal.sosfiltfilt(signal.butter(4,130,'low',fs=SR,output='sos'),so);kl=int(.20*SR);kw=np.ones(kl);kw[:48]=np.linspace(0,1,48);kw[-int(.08*SR):]=np.cos(np.linspace(0,np.pi/2,int(.08*SR)))
for q in range(1,16):                                                # the song's own kick keeps going, and leaves two beats early for the loop
    a=j0+int(round(q*B));b_=k0+int(round(q%16*B));song[:,a:a+kl]+=low[:,b_:b_+kl]*kw*.9
print('drop found at %.3f s in the recording'%(k0/SR))
pre_=np.linspace(0,1,p0)**2;song[:,:p0]*=(.9+.9*(1-pre_)*0+.75)          # lift the quiet intro a little so the build is heard on a phone
song[:,:int(.05*SR)]*=np.linspace(0,1,int(.05*SR))
song/=rms(song[:,p0:j0])*.97
sfx=(DRY+fftconvolve(RM,ROOM,axes=1)[:,:DRY.shape[1]]+fftconvolve(HL,HALL,axes=1)[:,:DRY.shape[1]]*1.1)[:,:N];sfx=filt(sfx,40)
# the song's mids and highs step back for a moment under each effect; its kick and bass never move
env=maximum_filter1d(np.abs(filt(sfx,500)).max(0),int(.02*SR));env=uniform_filter1d(env,int(.03*SR));duck=1-.42*np.clip(env/.30,0,1)
bass=signal.sosfiltfilt(signal.butter(2,220,'low',fs=SR,output='sos'),song);song=bass+(song-bass)*duck
f=np.ones(N);m=int(.02*SR);f[-m:]=np.cos(np.linspace(0,np.pi/2,m))
def master(x):
    y=np.tanh(x*.9)/.9;pk=np.abs(y).max(0);w=int(.004*SR);g=np.minimum(1,.72/np.maximum(maximum_filter1d(pk,2*w),1e-9));return y*uniform_filter1d(g,w)
A,Bq=.215,.74
for n_,x in(('mix',master((song*A+sfx*Bq)*f)),('sfx_only',master(sfx*1.6*f)),('songbus',song*A*f),('sfxbus',sfx*Bq*f)): wavfile.write(f'{H}/{n_}.wav',SR,(np.clip(x,-1,1).T*32767).astype(np.int16))
json.dump(sorted(cues),open(H+'/cues.json','w'));print('cues',len(cues))
