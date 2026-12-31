// PRESS PLAY: a pure function of time. One dot ("the beat") travels through every scene.
import * as M from './lib/motion.js'; import * as G from './lib/gl.js'; import {loadType,word,fit} from './lib/type.js'; import * as S from './sets.js';
const {W,H,E,prog,lerp,clamp,springU,wobble,kf,TAU,font,text,fill,noise1}=M,C=S.C,X0=72,FW=936;
let D={},levels,backC,backX;
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const bandsAt=t=>{const f=clamp(t*60,0,levels.length-2),i=Math.floor(f),k=f-i;return levels[i].map((v,j)=>lerp(v,levels[i+1][j],k));};
const kick=u=>{const b=u-Math.floor(u);return Math.exp(-b*5);};
const circ=(c,x,y,r,col)=>{if(r<=0)return;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();};
const wave=(n,u,a=26,s=.9)=>Array.from({length:n},(_,i)=>a*Math.sin(u*Math.PI*.5*2-i*s));
const pulse=(n,u,a=60)=>{const f=u%n;return Array.from({length:n},(_,i)=>{let d=Math.abs(i-f);d=Math.min(d,n-d);return a*Math.exp(-d*d*1.4)-a*.3;});};
const small=(c,s,x,y,col,sz=38,al='center')=>text(c,s,x,y,font(sz,650,'UI'),col,al,sz*.02);
const FLOOD=(p,r0)=>r0*Math.pow(1240/r0,p);
// ---------------------------------------------------------------- S1 press play 0..8
const PY=880,PS=.56;
function s1(c,u){
  fill(c,C.ink);const press=u>=4?Math.exp(-(u-4)*3.2)*Math.cos((u-4)*7):E.inCubic(prog(u,3.55,4))*.9;
  const g=c.createRadialGradient(540,PY,40,540,PY,900);g.addColorStop(0,M.mix(C.ink,C.violet,.55+.2*kick(u)));g.addColorStop(.6,M.mix(C.ink,C.violet,.12));g.addColorStop(1,C.ink);c.globalAlpha=1-prog(u,5.5,7.4);c.fillStyle=g;c.fillRect(0,0,W,H);c.globalAlpha=1;
  for(let i=0;i<4;i++){const p=prog(u,4+i*.28,6+i*.28);if(p>0&&p<1){c.strokeStyle=C.lime;c.globalAlpha=(1-p)**1.5;c.lineWidth=lerp(26,2,p);c.beginPath();c.arc(540,PY,250+E.outCubic(p)*800,0,TAU);c.stroke();c.globalAlpha=1;}}
  const draw=(w,y,h,off)=>word(c,w,X0,y,FW,h,C.cream,{mod:pulse(w.length,u*1+off,64),fx:(i,gl,n)=>{
    const q=E.inBack(prog(u,5+((i*2+off)%n)*.2,6.5+((i*2+off)%n)*.2),1.1),hit=u<1?.14*wobble(u-i*.04,1.7,5):0,j=u>=4?-46*M.ring(u-4-i*.05,1.3,3.2)*(off?-1:1):0;if(q>=1)return false;
    return{dx:(540-X0-gl.cx)*q+Math.sin(q*3)*150*(i%2?1:-1),dy:(PY-(y+h/2))*q+j,s:(1+hit)*(1-q*.96),r:q*2.6*(i%2?1:-1)};}});
  draw('PRESS',250,330,0);draw('PLAY',1185,330,2);
  const m=E.inOutCubic(prog(u,5.2,7)),size=lerp(PS*(1+.05*kick(u)*(u<4)),.085*(1+.35*kick(u)*(u>7)),E.inOutCubic(prog(u,5.6,7.45)))*(1+.10*M.ring(u-4,1.5,3)); 
  G.renderSet(c,D.puck,0,u,{size,press,y:(960-PY)/960*2.126,rx:.32*Math.sin(u*.8+.6)*(1-m),ry:.45*Math.sin(u*.7+.5)*(1-m),morph:m});
}
// ---------------------------------------------------------------- S2 tunnel 8..16
const W2=['ANY','SONG','ANY','MOOD','ANY','TIME','ANY','WHERE'];
function s2(c,u,t){
  const B=bandsAt(t);fill(c,C.ink);const z=(u-8)*3.6+26*(1-Math.exp(-(u-8)*1.7))+E.inCubic(prog(u,14,16))*16;G.renderSet(c,D.tun,t,u,{bands:B,z});
  const v=c.createRadialGradient(540,900,60,540,900,620);v.addColorStop(0,'rgba(11,10,16,.92)');v.addColorStop(.55,'rgba(11,10,16,.6)');v.addColorStop(1,'rgba(11,10,16,0)');c.fillStyle=v;c.fillRect(0,0,W,H);
  for(let i=7;i>=0;i--){const b=8+i,k=springU(u,b-.24,{stiffness:420,damping:24}),o=E.inQuad(prog(u,b+.62,b+.98));if(u<b-.24||o>=1)continue;const s=lerp(.35,1,k)*(1+(u-b)*.05)*Math.pow(8,o);
    c.save();c.globalAlpha=clamp(k*2)*(1-o)**2;c.translate(540,900);c.scale(s,s);c.rotate((i%2?.05:-.05)*(1-k));const h=i===2?420:360;word(c,W2[i],-450,-h/2,900,h,i%4===3?C.lime:C.cream,{mod:pulse(W2[i].length,(u-b)*W2[i].length*1.1,58)});c.restore();}
  if(u<8.5)circ(c,540,PY,FLOOD(E.outCubic(prog(u,8,8.5)),28)*(1-prog(u,8.06,8.5)),C.lime);
  const f=prog(u,14.9,16);if(f>0)circ(c,540,900,FLOOD(E.inQuad(f),14)*(f<.12?f/.12:1),C.lime);
}
// ---------------------------------------------------------------- S3 minutes 16..24
function bars(c,u,t,col,y0,hmax){const B=bandsAt(t),n=18,w=FW/n;c.fillStyle=col;for(let i=0;i<n;i++){const q=B[i+2],h=26+hmax*q*q*(.75+.25*Math.sin(i*2.1));c.beginPath();c.roundRect(X0+i*w+w*.14,y0-h,w*.72,h+60,w*.36);c.fill();}}
// an original track list: abstract covers, invented titles; rows swap places on the beat
const ROWS=[['Night Bus',C.pink,C.violet],['Soft Riot',C.coral,C.cream],['Sugar Static',C.violet,C.lime],['Glass Summer',C.cream,C.coral]];
function art(c,x,y,q,i,a,b){c.save();M.rrect(c,x,y,q,q,34);c.clip();c.fillStyle=a;c.fillRect(x,y,q,q);c.fillStyle=b;c.beginPath();if(i===0)for(let k=0;k<4;k++)c.rect(x,y+k*q/3.5,q,q/8);else if(i===1)c.arc(x+q*.35,y+q*.6,q*.42,0,TAU);else if(i===2)for(let k=0;k<6;k++){c.moveTo(x+q/2,y+q/2);c.arc(x+q/2,y+q/2,q,k*TAU/6,k*TAU/6+.52);}else{c.moveTo(x,y+q);c.lineTo(x+q/2,y+q*.2);c.lineTo(x+q,y+q);}c.fill();c.restore();}
function shuffle(c,u){word(c,'SHUFFLE',X0,265,FW,230,C.coral,{mod:pulse(7,u*3,55)});
  const O=[[0,1,2,3],[2,0,3,1],[3,2,1,0]],k1=springU(u,22.42,M.SPRING.bouncy),k2=springU(u,22.92,M.SPRING.bouncy);
  ROWS.forEach(([n,a,b],i)=>{const p=lerp(lerp(O[0][i],O[1][i],k1),O[2][i],k2),mv=(1-Math.abs(2*prog(u,22.42,22.8)-1))+(1-Math.abs(2*prog(u,22.92,23.3)-1)),y=560+p*232,x=X0+(i%2?46:-46)*mv;c.fillStyle=C.ink;M.rrect(c,x,y,FW,208,56);c.fill();art(c,x+26,y+26,156,i,a,b);text(c,n,x+220,y+128,font(70,650,'UI'),C.cream);
    for(let e=0;e<4;e++){const h=22+52*Math.abs(Math.sin(u*4+e*1.3+i));c.fillStyle=C.lime;c.beginPath();c.roundRect(x+810+e*24,y+104-h/2,13,h,7);c.fill();}});}
function player(c,u,k){c.save();c.globalAlpha=clamp(k);c.translate(0,(1-k)*260);const n=44,p=prog(u,28.2,33.5),y=1450;for(let i=0;i<n;i++){const h=16+58*Math.abs(Math.sin(i*1.9)*Math.cos(i*.57))*(1+.25*kick(u));c.fillStyle=i/n<p?C.lime:'rgba(255,243,226,.32)';c.beginPath();c.roundRect(X0+i*FW/n+4,y-h/2,12,h,6);c.fill();}circ(c,X0+FW*p,y,21,C.lime);
  const Y=1578;circ(c,540,Y,66*(1+.06*kick(u)),C.cream);c.fillStyle=C.ink;c.beginPath();c.roundRect(516,Y-26,16,52,6);c.roundRect(548,Y-26,16,52,6);c.fill();c.fillStyle=C.cream;for(const d of[-1,1]){const x=540+d*190;c.beginPath();c.moveTo(x-d*26,Y-28);c.lineTo(x+d*16,Y);c.lineTo(x-d*26,Y+28);c.closePath();c.fill();c.beginPath();c.roundRect(x+d*20-5,Y-28,10,56,5);c.fill();}c.restore();}
function s3(c,u,t){
  fill(c,C.lime);bars(c,u,t,C.ink,1900,330);
  const a=springU(u,15.7,M.SPRING.gentle),sw=E.inOutCubic(prog(u,21.72,22.28)),shift=sw*1240;
  c.save();c.translate(-shift,0);small(c,'find your',540,430+(1-a)*-300,C.ink,64);
  const N='PARTY',AZ='ABCDEFGHIJKLMNOPQRSTUVWXYZ',LK=[18.8,19.1,19.4,19.7,20],y=510,h=600,mod=[...N].map((_,i)=>38*M.bump(u,LK[i]+.1,.6)+24*Math.sin(u*2.2-i*.9)*prog(u,20,20.6));
  const hh=h*springU(u,15.7,{stiffness:130,damping:14}),gl=fit('HHHHH',FW,h,mod,.03);
  c.save();c.translate(0,y+h/2);c.scale(1,Math.max(.01,hh/h));c.translate(0,-y-h/2);
  gl.forEach((g,i)=>{const L=LK[i],k=prog(u,16.1,L),turns=(12+i*5)*(1-(1-k)**2.1)-(12+i*5)+(u>L?.10*M.ring(u-L,1.8,5):0),val=AZ.indexOf(N[i])+turns,b=Math.floor(val),f=val-b;
    c.save();c.beginPath();c.rect(X0+g.x-3,y-6,g.w+6,h+12);c.clip();for(let d=-1;d<=1;d++){const n=(((b+d)%26)+26)%26,yy=y+(d-f)*-(h+70)*-1;word(c,AZ[n],X0+g.x,yy,g.w,h,C.ink);}c.restore();});
  c.restore();
  if(u>19.8)word(c,'PLAYLIST',X0,1150,FW,170,C.ink,{mod:pulse(8,u*2,40),fx:(i)=>{const k=springU(u,19.95+i*.04,M.SPRING.bouncy);return k<=0?false:{dy:(1-k)*240,s:Math.max(0,k)};}});
  c.restore();
  if(sw>0){c.save();c.translate(1240-shift,0);shuffle(c,u);c.restore();}
  const f=prog(u,22.85,24);if(f>0)circ(c,540,900,FLOOD(E.inQuad(f),16),C.ink);
}
// ---------------------------------------------------------------- S4 records 24..32
const TR=[['MON','GYM MIX',C.pink],['TUE','FOCUS MIX',C.cream],['WED','CHILL MIX',C.violet],['THU','PARTY MIX',C.coral]];
function s4(c,u,t){
  fill(c,C.ink);const hero=springU(u,27.95,M.SPRING.gentle),g=c.createRadialGradient(540,820,60,540,820,1100),q=Math.min(3,Math.floor(u-24));g.addColorStop(0,M.mix(C.ink,u<28?TR[q][2]:C.lime,.34+.10*kick(u)));g.addColorStop(1,C.ink);c.fillStyle=g;c.fillRect(0,0,W,H);
  const dive=E.inOutCubic(prog(u,29.7,32))*.35+E.inCubic(prog(u,29.9,32))*.65;
  G.renderSet(c,D.rec,t,u,{dive});
  if(u>=28)word(c,'FRIDAY',X0,250-dive*900,FW,250,C.lime,{mod:pulse(6,u*2,50),fx:i=>{const k=springU(u,27.7+i*.04,M.SPRING.bouncy);return k<=0?false:{dy:(1-k)*-500};}});
  for(let i=0;i<4;i++){const b=24+i,k=springU(u,b-.3,{stiffness:300,damping:26}),o=E.inQuad(prog(u,b+.55,b+.82));if(u<b-.3||o>=1)continue;const d=i%2?1:-1;
    c.save();c.translate(d*(1-k)*900-d*o*1100,0);word(c,TR[i][0],X0,250,560,210,TR[i][2]==C.violet?C.lime:TR[i][2]);word(c,TR[i][1],X0,1290,FW,170,C.cream,{mod:pulse(TR[i][1].length,(u-b)*12,45)});c.restore();}
  if(u>=28&&dive<.9){c.save();c.translate(0,dive*1500);word(c,'NEW MUSIC',X0,1205,FW,150,C.cream,{mod:pulse(9,u*3,45),fx:i=>{const k=springU(u,27.8+i*.035,M.SPRING.bouncy);return k<=0?false:{dy:(1-k)*400};}});player(c,u,springU(u,28.75,M.SPRING.gentle));c.restore();}
  const f=E.inCubic(prog(u,31.1,32));if(f>0)circ(c,540,784,FLOOD(f,30),C.lime);
}
// ---------------------------------------------------------------- S5 the 3AM song 32..40
function s5(c,u,t){
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1b0f4d');g.addColorStop(.5,M.mix('#3a1a8c',C.coral,.18+.15*Math.sin(u*.7)));g.addColorStop(1,C.ink);c.fillStyle=g;c.fillRect(0,0,W,H);
  const dk=E.inCubic(prog(u,37.8,39.6));c.fillStyle=C.ink;c.globalAlpha=dk;c.fillRect(0,0,W,H);c.globalAlpha=1;
  const k=E.outExpo(prog(u,31.95,33.6)),r=Math.exp(lerp(Math.log(9),Math.log(.93),k)),end=E.inOutCubic(prog(u,38.2,39.6)),B=bandsAt(t),ten=E.inCubic(prog(u,36,38.8)),size=lerp(r*(1+.05*Math.sin(u*1.6)),.085,end),jx=ten*(1-end)*.09*noise1(u*22,4);
  const ring=(front)=>{const a=springU(u,36,M.SPRING.gentle)*(1-E.inCubic(prog(u,38,39)));if(a<=0)return;const s='ON REPEAT / ',n=s.length,rot=(u-36)*.5+E.inQuad(prog(u,36,39.4))*9;for(let i=0;i<n;i++){if(s[i]===' ')continue;const th=i/n*TAU-rot,z=Math.cos(th);if((z>0)!==front)continue;const sc=(.72+.28*z)*a,x=540+Math.sin(th)*500*(1+end*-.6),y=900+z*105-Math.sin(th)*70;c.save();c.translate(x,y);c.rotate(-.14);c.scale(Math.max(.12,Math.abs(z))*sc,sc);c.globalAlpha=(front?1:.4)*clamp(a);word(c,s[i],-92,-105,184,210,s[i]==='/'?C.lime:C.cream);c.restore();}};
  ring(false);G.renderSet(c,D.orb,t,u,{amp:lerp(.24+.25*B[8],.72,ten)*(1-end)*Math.min(1,k*1.2),size,y:.14,col:Math.min(clamp((u-32)*1.4),1-prog(u,39,39.6)),jx});ring(true);
  const line=(s,b,e,y,h,col,x=X0,w=FW)=>{const a=E.outQuint(prog(u,b-.1,b+.9)),o=E.inCubic(prog(u,e-.4,e));if(a<=0||o>=1)return;c.globalAlpha=a*(1-o);word(c,s,x,y+(1-a)*90-o*90,w,h,col,{mod:wave(s.length,u*.6,24,.7)});c.globalAlpha=1;};
  line('LYRICS',32.5,36.1,265,210,C.cream);line('THAT MOVE',34,36.1,1270,120,C.cream);line('WITH YOU',35.0,36.1,1415,150,C.lime);
}
// ---------------------------------------------------------------- S6 a genre a beat 40..48
const GEN=[
 (c,v,u)=>{fill(c,C.coral);const n=6,hs=Array.from({length:n},(_,i)=>1+1.5*Math.exp(-((i-(v*6-.3))**2)*.8)),s=hs.reduce((a,b)=>a+b);let y=40;hs.forEach((h,i)=>{const hh=h/s*(H-80);word(c,'HOUSE',64,y+8,W-128,hh-18,i%2?C.ink:C.cream,{mod:wave(5,u*2+i*.5,30)});y+=hh;});},
 (c,v,u)=>{fill(c,C.lime);[...'RAP'].forEach((l,i)=>{const k=springU(v,-.42+i*.09,{stiffness:300,damping:16});word(c,l,70+(1-k)*(i%2?900:-900),90+i*590,940,540,C.ink,{fx:()=>({k:.10*Math.sin(v*6+i)})});});},
 (c,v)=>{fill(c,C.pink);for(let i=7;i>0;i--)circ(c,540,900,(i*165+v*150)*(1+.08*wobble(v,2,4)),i%2?C.violet:C.pink);word(c,'P',60,640,290,520,C.cream,{fx:()=>({dy:40*wobble(v,2,4)})});word(c,'P',730,640,290,520,C.cream,{fx:()=>({dy:-40*wobble(v,2,4)})});circ(c,540,900,175*(1+.25*wobble(v,2.2,4)),C.lime);circ(c,540,900,66,C.violet);},
 (c,v)=>{fill(c,C.cream);c.save();c.translate(540,960);c.rotate(-.21);for(let i=-5;i<=5;i++){const x=((i%2?1:-1)*v*420)-(i%2?420:0);c.fillStyle=i%2?C.violet:C.ink;c.fillRect(-1200,i*240-108,2400,216);for(let k=-2;k<3;k++)word(c,'INDIE',k*640+x+40,i*240-76,570,152,i%2?C.lime:C.cream);}c.restore();},
 (c,v)=>{fill(c,C.violet);for(let y=0;y<H;y+=24){c.save();c.beginPath();c.rect(0,y,W,24.6);c.clip();c.translate(Math.sin(y*.006+v*7)*70*(1.2-v),0);for(let r=0;r<3;r++)word(c,'R&B',90,150+r*570,900,500,[C.pink,C.cream,C.coral][r]);c.restore();}},
 (c,v)=>{fill(c,C.ink);c.save();c.translate(540,900);for(let r=0;r<5;r++){const R=230+r*205,n=[2,3,5,6,7][r]*5,s='AFRO ';for(let i=0;i<n;i++){if(s[i%5]===' ')continue;c.save();c.rotate(i/n*TAU+(r%2?1:-1)*(v*.55+r));word(c,s[i%5],-62-r*5,-R-75,124+r*10,150,[C.lime,C.coral,C.pink,C.cream,C.violet][r]);c.restore();}}c.restore();},
 (c,v)=>{const s='LATIN',nx=5,ny=8,w=W/nx,h=H/ny,P=[C.coral,C.pink,C.lime,C.cream,C.violet];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const f=E.inOutCubic(prog(v,.02+(i+j)*.045,.3+(i+j)*.045)),sx=Math.abs(Math.cos(f*Math.PI)),b=(i*2+j+(f>.5?1:0))%5;c.fillStyle=P[b];c.fillRect(i*w,j*h,w+1,h+1);c.save();c.translate(i*w+w/2,j*h+h/2);c.scale(Math.max(.02,sx),1);word(c,s[i],-78,-84,156,168,b===4?C.lime:C.ink);c.restore();}},
 (c,v,u)=>{fill(c,C.cream);const st=Math.floor(v*8),m=Array.from({length:6},(_,i)=>i===st%6?120:-10);word(c,'TECH',50,70,W-100,870,C.ink,{mod:m.slice(0,4),gap:.02});word(c,'NO',50,980,W-100,870,C.ink,{mod:[m[4],m[5]],gap:.02});c.globalCompositeOperation='difference';c.fillStyle=C.cream;c.fillRect(0,(st*487)%1500,W,190);c.fillRect(0,(st*911+300)%1700,W,70);c.globalCompositeOperation='source-over';}];
function s6(c,u){
  const i=clamp(Math.floor(u-40),0,7),v=u-40-i,p=i<7?E.inOutCubic(prog(v,.72,1.0)):0,scr=(j,vv,uu)=>{GEN[j](c,vv,uu);};
  const vert=i%2,sg=i%4<2?1:-1;const pane=(j,vv,o)=>{c.save();c.translate(vert?0:o*W*sg,vert?o*H*sg:0);c.beginPath();c.rect(0,0,W,H);c.clip();const z=1+.035*kick(vv);M.zoomAbout(c,z,540,960);scr(j,vv,u);c.restore();};
  pane(i,v,-p);if(p>0)pane(i+1,v-1,1-p);
  if(u<40.45)circ(c,540,900,FLOOD(E.outCubic(prog(u,40,40.4)),28)*(1-E.outQuad(prog(u,40,40.45)))**1.2,C.lime);
  const f=prog(u,47.45,48);if(f>0)circ(c,540,900,FLOOD(E.inQuad(f),20),C.ink);
}
// ---------------------------------------------------------------- S7 city + card 48..56
function cardFront(){const k=cv(1000,1500),c=k.getContext('2d');c.fillStyle=C.violet;c.fillRect(0,0,1000,1500);for(let i=0;i<9;i++){c.fillStyle=[C.coral,C.pink,C.lime,C.violet][i%4];c.beginPath();c.arc(500,1010,560-i*62,Math.PI,0);c.fill();}
  c.fillStyle=C.ink;c.fillRect(0,1008,1000,500);for(let i=0;i<9;i++){c.fillStyle=[C.coral,C.pink,C.lime,C.violet][i%4];c.fillRect(500-(560-i*62),1030+i*20,2*(560-i*62),9);}
  small(c,'your listener type',500,130,C.cream,56);word(c,'MIDNIGHT',70,185,860,150,C.cream);word(c,'DRIVER',70,1250,860,180,C.lime);return k;}
function cardBack(u){const c=backX;c.fillStyle=C.cream;c.fillRect(0,0,1000,1500);const R=[['top genre','HOUSE',C.coral],['peak hour','3AM',C.violet],['repeat score','99%',C.ink]];R.forEach(([a,b,col],i)=>{const k=springU(u,53.95+i*.35,M.SPRING.bouncy);if(k<=0)return;const y=70+i*475;c.save();c.translate((1-k)*900,0);c.fillStyle=col;c.beginPath();c.roundRect(50,y,900,435,60);c.fill();small(c,a,110,y+95,C.cream,56,'left');word(c,b,110,y+140,780,235,i===1?C.lime:i===2?C.lime:C.cream,{mod:pulse(b.length,u*2,30)});c.restore();});}
function s7(c,u,t){
  fill(c,C.ink);const g=c.createLinearGradient(0,0,0,900);g.addColorStop(0,'#2a1470');g.addColorStop(1,C.ink);c.fillStyle=g;c.fillRect(0,0,W,H);G.renderSet(c,D.city,t,u,{bands:bandsAt(t)});
  {const v=c.createLinearGradient(0,0,0,1250);v.addColorStop(0,'rgba(11,10,16,.85)');v.addColorStop(.75,'rgba(11,10,16,.72)');v.addColorStop(1,'rgba(11,10,16,0)');c.fillStyle=v;c.globalAlpha=prog(u,48.5,49.2);c.fillRect(0,0,W,1250);c.globalAlpha=1;}
  [['THEN',49,C.cream],["IT'S",50,C.cream],['WRAPPED',51,C.lime]].forEach(([s,b,col],i)=>{const k=springU(u,b-.26,{stiffness:380,damping:22}),o=E.inCubic(prog(u,51.75,52.05));if(u<b-.26||o>=1)return;word(c,s,X0,250+i*265,FW,235,col,{mod:pulse(s.length,(u-b)*4,55),fx:(j)=>({dy:-o*1000*(1+i*.1)+(1-k)*700,a:clamp(k*3)})});});
  if(u>51.5){const dim=prog(u,51.7,52.2)*.5;c.fillStyle=C.ink;c.globalAlpha=dim;c.fillRect(0,0,W,H);c.globalAlpha=1;cardBack(u);const k=springU(u,51.72,{stiffness:120,damping:13}),fl=springU(u,53.82,{stiffness:110,damping:14}),o=E.inCubic(prog(u,55.5,56));
    G.renderSet(c,D.card,t,u,{x:(1-k)*5,y:.18,s:.93*Math.pow(.03,o)*(1+.02*kick(u)),ry:(1-k)*-4.5+.22*Math.sin(u*1.3)+fl*Math.PI+o*5,rx:.10*Math.sin(u*1.1),rz:(1-k)*.8-.03+o*.6});
    if(o>0)circ(c,540,872,o>.75?FLOOD(E.inQuad(prog(o,.42,1)),20):0,C.lime);const f=prog(u,55.55,56);if(f>0)circ(c,540,872,FLOOD(E.inCubic(f),12),C.lime);}
}
// ---------------------------------------------------------------- S8 end 56..68
function s8(c,u,t){
  if(u<60){fill(c,C.lime);bars(c,u,t,C.coral,1900,260);const st=E.inOutCubic(prog(u,58.35,59.1));
    word(c,'PLAY IT',X0,lerp(330,265,st),FW,lerp(480,190,st),C.ink,{mod:pulse(7,u*2,40),fx:i=>{const k=springU(u,55.62+i*.035,M.SPRING.bouncy);return k<=0?false:{dy:(1-k)*-700};}});
    if(u>57.6)word(c,'LOUD',X0,lerp(860,490,st),FW,lerp(480,940,st),C.ink,{mod:pulse(4,u*3,60),fx:i=>{const k=springU(u,57.62+i*.04,M.SPRING.bouncy);return k<=0?false:{dy:(1-k)*900,dx:6*noise1(u*30,i)*st};}});
    const f=prog(u,59.2,60);if(f>0)circ(c,540,900,FLOOD(E.inQuad(f),14),C.ink);return;}
  fill(c,C.ink);const g=c.createRadialGradient(540,880,40,540,880,1000);g.addColorStop(0,M.mix(C.ink,C.violet,.6));g.addColorStop(1,C.ink);c.fillStyle=g;c.globalAlpha=1;c.fillRect(0,0,W,H);
  c.globalAlpha=prog(u,60.5,61.5)*(1-prog(u,65.6,67));bars(c,u,t,C.violet,1900,300);c.globalAlpha=1;
  for(let i=0;i<3;i++){const p=prog(u,60+i*.3,62.4+i*.3);if(p>0&&p<1){c.strokeStyle=[C.lime,C.pink,C.coral][i];c.globalAlpha=(1-p)**1.6;c.lineWidth=lerp(30,2,p);c.beginPath();c.arc(540,880,120+E.outCubic(p)*1000,0,TAU);c.stroke();c.globalAlpha=1;}}
  const out=u>65.6,h=250,y=740;
  word(c,'Spotify',X0,y,830,h,C.cream,{mod:pulse(7,(u-60)*2.4,46*Math.exp(-(u-60)*.35)+20),fx:(i,gl)=>{const k=springU(u,59.72+i*.03,{stiffness:260,damping:13}),q=E.inBack(prog(u,65.7+(6-i)*.13,66.7+(6-i)*.13),1.1);if(k<=0||q>=1)return false;return{dy:(1-k)*320+(PY-(y+h/2))*q,dx:(540-X0-gl.cx)*q,s:Math.max(.01,k)*(1-.96*q),r:q*2.4*(i%2?1:-1)};}});
  const a=E.outQuint(prog(u,61.5,62.5))*(1-prog(u,65.4,65.9));if(a>0){c.globalAlpha=a;word(c,'EVERY SONG. EVERY MOOD.',X0,1112+(1-a)*60,FW,86,C.lime,{gap:.05,mod:wave(23,u*.8,14,.5)});small(c,'fan-made concept',540,1285,C.cream,40);c.globalAlpha=1;}
  const dl=springU(u,60.62,{stiffness:240,damping:14}),mv=E.inOutCubic(prog(u,65.8,67.2)),gr=E.inOutCubic(prog(u,66.6,68)),dx=lerp(955,540,mv),dy=lerp(lerp(-200,y+h-46,dl),PY,mv),sz=lerp(.105,PS*1.05,gr);
  if(u>60.6)G.renderSet(c,D.puck,0,0,{size:sz,x:0,morph:1-E.inOutCubic(prog(u,66.9,67.9)),y:(960-dy)/960*2.126,rx:.32*Math.sin(.6)*gr,ry:.45*Math.sin(.5)*gr,px:(dx-540)/540*1.196});
}
const hits=[];
M.film({fonts:[font(40,650,'UI')],hits,samples:t=>{const u=M.U(t);return u<8?4:u<16?3:u<24?6:u<32?3:u<40?3:u<48?6:u<56?3:u<60?6:3;},
  async init(){await loadType();await G.initGL({exposure:1.0});G.R.toneMapping=G.THREE.NeutralToneMapping;levels=(await (await fetch('beats.json')).json()).bands;backC=cv(1000,1500);backX=backC.getContext('2d');
    D={puck:S.puck(),tun:S.tunnel(),rec:S.records(),orb:S.orb(),city:S.city(),card:S.card(cardFront(),backC)};},
  draw(c,u,t){const b=u<8?s1:u<16?s2:u<24?s3:u<32?s4:u<40?s5:u<48?s6:u<56?s7:s8;c.save();if([8,40,60].some(x=>u>=x&&u<x+1)){const e=Math.exp(-(u-Math.floor(u))/.16);M.zoomAbout(c,1+.07*e,540,960);M.shake(c,u,Math.floor(u),24,3,.16);};b(c,u,t);c.restore();},
  post(c,u,t){
    const gl=u<7.9?.55:u<8?.8:u<15.6?.42:u<24?0:u<31.4?.38:u<40?.5:u<48?0:u<55.6?.34:u<60?0:.6;
    if(gl){const b=D.bl||(D.bl=cv(270,480)),x=b.getContext('2d');x.globalCompositeOperation='copy';x.filter='brightness(.82) contrast(2.1) blur(9px)';x.drawImage(c.canvas,0,0,270,480);x.filter='none';c.save();c.globalCompositeOperation='screen';c.globalAlpha=gl;c.imageSmoothingQuality='high';c.drawImage(b,0,0,W,H);c.globalCompositeOperation='multiply';c.globalAlpha=1;const v=c.createRadialGradient(540,900,620,540,900,1300);v.addColorStop(0,'#fff');v.addColorStop(1,'#77708c');c.fillStyle=v;c.fillRect(0,0,W,H);c.restore();}
    const w=D.grain||(D.grain=(()=>{const k=cv(256,256),x=k.getContext('2d'),d=x.createImageData(256,256),r=M.mulberry32(5);for(let i=0;i<d.data.length;i+=4){const v=r()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=13;}x.putImageData(d,0,0);return k;})());const f=Math.round(t*60);c.save();c.translate(-(f*97%256),-(f*57%256));c.fillStyle=c.createPattern(w,'repeat');c.fillRect(0,0,W+256,H+256);c.restore();}});
