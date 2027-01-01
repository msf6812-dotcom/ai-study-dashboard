// One Tap: a single piece of glass flows through every scene without a cut. Pure function of time.
import * as M from './lib/motion.js';
const {W,H,E,prog,lerp,clamp,springU,springKeys,kf,TAU,font,noise1,mulberry32}=M;
const C={mint:'#5df2b4',teal:'#1fc7b6',deep:'#0b6b57',white:'#f6fbf9',dim:'rgba(236,250,245,.56)'};
const SOFT={stiffness:95,damping:17},SNAP={stiffness:210,damping:23},JELLY={stiffness:170,damping:14};
let D,bg,bx,cardC,cardX,art=[],logo=null;
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const io=(u,a,b,c,d)=>E.outCubic(prog(u,a,b))*(1-E.inCubic(prog(u,c,d)));
const bands=t=>Array.from({length:16},(_,i)=>.5+.5*noise1(t*5.2+i*7.3,i+3));
const kick=()=>0;
// ---------------------------------------------------------------- light
const HIT=[[1,.8],[4.9,1.1],[14.7,.7],[16,1.3],[24.3,.5],[26.3,.35],[27.8,.35],[29.3,.35],[30.8,.35],[36,1],[38,1.5]];let ID,AQ=-1,AC;
function aurora(c,u,t){const qf=Math.round(t*60);if(qf!==AQ){AQ=qf;water(qf/30,qf/60);}c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(AC,0,0,W,H);}
function water(u,t){const w=108,h=192;if(!ID){bg.width=w;bg.height=h;ID=bx.createImageData(w,h);}const d=ID.data,lift=.62+.38*springU(u,1,SOFT)+.35*M.bump(u,5.3,1.2)+.35*M.bump(u,16.5,1.8)+.45*M.bump(u,38.4,1.8);
  const R=HIT.filter(([b])=>u>b&&u<b+3.4).map(([b,a])=>[(u-b)*46,a*Math.exp(-(u-b)*1.15)]),T=t*.42;let o=0;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){let x=i/w*1.9,y=j/w*1.5;const dx=i-54,dy=j-90.5,D2=Math.sqrt(dx*dx+dy*dy)+.01;let hl=0;for(const[q,a]of R){const z=D2-q,e=a*Math.exp(-z*z/90)*Math.sin(z*.34);x+=dx/D2*e*.16;y+=dy/D2*e*.16;hl+=Math.max(0,e)*.16;}
    x+=.42*Math.sin(y*1.7+T)+.16*Math.sin(y*3.9-T*1.5+x);y+=.38*Math.sin(x*1.9-T*.8)+.15*Math.sin(x*4.3+T*1.2);
    const a=.5+.5*Math.sin(x*1.5+y*1.1+T*.7),b=.5+.5*Math.sin(y*2.1-x*1.2-T*.55+2),rib=Math.pow(1-Math.abs(Math.sin(x*1.35-y*1.05+T*.4)),5),vg=1-.55*Math.exp(-((dx/52)**2+(dy/64)**2));
    const m=(Math.pow(a*b,2.1)*.95+rib*.30)*vg*lift+hl*.55;d[o++]=3+m*26+rib*m*34;d[o++]=6+m*150+rib*m*50;d[o++]=6+m*92+b*m*30;d[o++]=255;}
  bx.putImageData(ID,0,0);if(!AC)AC=cv(360,640);const c=AC.getContext('2d');c.filter='blur(4.7px)';c.imageSmoothingQuality='high';c.drawImage(bg,-10,-10,380,660);}
const glow=(c,x,y,r,a,k='93,242,180')=>{if(a<=.003)return;const g=c.createRadialGradient(x,y,0,x,y,r);for(let i=0;i<=8;i++){const p=i/8;g.addColorStop(p,`rgba(${k},${(a*(1-p)**2.6).toFixed(4)})`);}c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);};
// ---------------------------------------------------------------- type: letters rise out of a blur
function say(c,s,x,y,sz,{in:a,out:b=99,w=600,col=C.white,al='center',st=.045,tr=-.022,dy=46,bl=16,lit=null}={}){
  if(u_<a-.05||u_>b+1.1)return;const f=font(sz,w,'UI'),L=M.layout(c,s,f,sz*tr),x0=al==='center'?x-L.width/2:al==='right'?x-L.width:x,n=L.glyphs.length;
  L.glyphs.forEach((g,i)=>{if(g.ch===' ')return;const k=E.outQuint(prog(u_,a+i*st,a+i*st+1.15)),o=E.inCubic(prog(u_,b+i*st*.4,b+i*st*.4+.6)),q=Math.max((1-k)*bl,o*bl),al2=Math.min(1,k*1.25)*(1-o);if(al2<=.004)return;
    c.save();c.globalAlpha*=al2;if(q>.5)c.filter=`blur(${q.toFixed(1)}px)`;c.font=f;c.textAlign='left';c.fillStyle=lit&&k<1?M.mix(C.mint,C.white,k):col;c.fillText(g.ch,x0+g.x,y+(1-k)*dy*(sz/90)-o*dy*.8);c.restore();});
  return{x0,w:L.width};}
let u_=0;
// ---------------------------------------------------------------- glass
function glass(c,x,y,w,h,r,{a=1,fillA=1,rim=1,ang=0,press=0}={}){
  if(a<=.004||w<2||h<2)return;const L=x-w/2,T=y-h/2;r=Math.min(r,w/2,h/2);c.save();c.globalAlpha*=a;
  c.save();c.shadowColor='rgba(0,0,0,.65)';c.shadowBlur=90;c.shadowOffsetY=44;c.fillStyle='rgba(6,16,13,.55)';M.rrect(c,L,T,w,h,r);c.fill();c.restore();
  let g=c.createLinearGradient(L,T,L+w*.55,T+h);g.addColorStop(0,`rgba(205,255,236,${.20*fillA})`);g.addColorStop(.42,`rgba(160,240,214,${.075*fillA})`);g.addColorStop(1,`rgba(120,230,200,${.10*fillA})`);c.fillStyle=g;M.rrect(c,L,T,w,h,r);c.fill();
  c.save();M.rrect(c,L,T,w,h,r);c.clip();g=c.createRadialGradient(L+w*.25,T-h*.05,0,L+w*.25,T-h*.05,Math.max(w,h)*.75);g.addColorStop(0,`rgba(235,255,248,${.16*fillA})`);g.addColorStop(1,'rgba(235,255,248,0)');c.fillStyle=g;c.fillRect(L,T,w,h);if(press){c.fillStyle=`rgba(93,242,180,${.35*press})`;c.fillRect(L,T,w,h);}c.restore();
  g=c.createConicGradient(ang,x,y);for(const[p,q]of[[0,.9],[.12,.18],[.3,.10],[.5,.55],[.62,.12],[.85,.14],[1,.9]])g.addColorStop(p,`rgba(228,255,246,${q*rim})`);c.strokeStyle=g;c.lineWidth=2.2;M.rrect(c,L+1,T+1,w-2,h-2,r-1);c.stroke();c.restore();}
function orb(c,x,y,r,a=1,sq=0){if(a<=.004||r<.5)return;c.save();c.globalAlpha*=a;glow(c,x,y,r*7,.34);glow(c,x,y,r*2.6,.5);c.translate(x,y);c.scale(1+sq,1-sq);
  const g=c.createRadialGradient(-r*.35,-r*.45,r*.05,0,0,r*1.05);g.addColorStop(0,'#f2fff9');g.addColorStop(.28,'#9dfbd2');g.addColorStop(.7,C.mint);g.addColorStop(1,C.teal);c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.restore();}
function mark(c,x,y,r,a=1,gl=.3){if(a<=.004||r<1)return;c.save();c.globalAlpha*=a;if(gl){glow(c,x,y,r*3.4,gl,'90,225,125');}c.imageSmoothingQuality='high';c.drawImage(logo,x-r,y-r,2*r,2*r);c.restore();}
function tri(c,x,y,s,col){c.fillStyle=col;c.beginPath();const r=s*.20,P=[[-.42,-.56],[.62,0],[-.42,.56]].map(p=>[x+p[0]*s,y+p[1]*s]);c.moveTo((P[0][0]+P[2][0])/2,(P[0][1]+P[2][1])/2);c.arcTo(...P[0],...P[1],r);c.arcTo(...P[1],...P[2],r);c.arcTo(...P[2],...P[0],r);c.closePath();c.fill();}
function playPause(c,x,y,s,k,col){ // k 0 play .. 1 pause
  if(k<1){c.save();c.globalAlpha*=1-k;tri(c,x,y,s*(1-.4*k),col);c.restore();}if(k>0){c.save();c.globalAlpha*=k;c.fillStyle=col;const h=s*1.0*(.6+.4*k);for(const d of[-1,1]){c.beginPath();c.roundRect(x+d*s*.27-s*.13,y-h/2,s*.26,h,s*.09);c.fill();}c.restore();}}
function heart(c,x,y,s){c.beginPath();c.moveTo(x,y+s*.42);c.bezierCurveTo(x-s*.72,y-.05*s,x-s*.42,y-s*.58,x,y-s*.20);c.bezierCurveTo(x+s*.42,y-s*.58,x+s*.72,y-.05*s,x,y+s*.42);c.closePath();}
// ---------------------------------------------------------------- original cover art (generated once)
async function makeArt(){return Promise.all([0,1,2,3,4].map(async n=>{const im=new Image();im.src=`assets/c${n}.jpg`;await im.decode();const k=cv(760,760),c=k.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(im,0,0,760,760);const g=c.createLinearGradient(0,0,760,760);g.addColorStop(0,'rgba(255,255,255,.13)');g.addColorStop(.38,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,760,760);return k;}));}
function cover(c,i,x,y,s,r,a=1,zoom=1){c.save();c.globalAlpha*=a;M.rrect(c,x-s/2,y-s/2,s,s,r);c.clip();const zz=zoom*s;c.drawImage(art[i],x-zz/2,y-zz/2,zz,zz);c.restore();c.save();c.globalAlpha*=a*.35;c.strokeStyle='#e8fff7';c.lineWidth=1.6;M.rrect(c,x-s/2+.8,y-s/2+.8,s-1.6,s-1.6,r);c.stroke();c.restore();}
// true perspective: draw an image as thin vertical strips, rotated about the vertical axis
let scr,scx;
function persp(c,img,cx,cy,w,h,ry,{f=1500,z=0,a=1}={}){if(Math.abs(ry)<.0015){const k=f/(f+z);c.save();c.globalAlpha*=a;c.drawImage(img,cx-w*k/2,cy-h*k/2,w*k,h*k);c.restore();return;}
  const co=Math.cos(ry),si=Math.sin(ry),e=q=>{const X=(q-.5)*w;return X*co*f/(f+z+X*si);},L=Math.ceil(e(0)),R=Math.floor(e(1)),hm=Math.ceil(h*1.35),wd=R-L;if(wd<1)return;if(!scr){scr=cv(1200,2000);scx=scr.getContext('2d');}scx.clearRect(0,0,wd+2,hm);
  for(let d=L;d<R;d++){const m=d+.5,X=m*(f+z)/(co*f-m*si),q=X/w+.5,k=f/(f+z+X*si),dq=Math.max(1,(f+z)*co*f/(co*f-m*si)**2/w*img.width),sx=clamp(q*img.width-dq/2,0,img.width-dq);scx.drawImage(img,sx,0,dq,img.height,d-L,hm/2-h*k/2,1,h*k);}c.save();c.globalAlpha*=a;c.drawImage(scr,0,0,wd,hm,cx+L,cy-hm/2,wd,hm);c.restore();}
// ---------------------------------------------------------------- scenes
const CY=905,KEY=()=>[[0,[540,CY,184,184,92]],[2.4,[540,CY,300,300,150]],[6.2,[540,CY,900,164,82]],[14,[540,CY,900,1310,84]]];
function shape(u){let v=springKeys(u,KEY(),u<6?JELLY:SOFT);const pr=M.bump(u,4.95,.34);v[2]*=1-.11*pr;v[3]*=1-.11*pr;return v;}
function cardFace(u,t){const c=cardX,w=900,h=1310;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w+80,h+80);c.translate(40,40);const sv=u_;u_=u;const on=springU(u,16,SNAP),B=bands(t);
  const g=c.createLinearGradient(0,0,500,h);g.addColorStop(0,'rgba(205,255,236,.20)');g.addColorStop(.42,'rgba(160,240,214,.08)');g.addColorStop(1,'rgba(120,230,200,.11)');c.fillStyle='rgba(6,16,13,.55)';M.rrect(c,0,0,w,h,84);c.fill();c.fillStyle=g;c.fill();
  const q=c.createConicGradient(t*.5,w/2,h/2);for(const[p,k]of[[0,.9],[.12,.18],[.3,.1],[.5,.55],[.62,.12],[.85,.14],[1,.9]])q.addColorStop(p,`rgba(228,255,246,${k})`);c.strokeStyle=q;c.lineWidth=2.2;M.rrect(c,1,1,w-2,h-2,83);c.stroke();
  const ak=E.outQuint(prog(u,14.5,15.7)),s=780*(.97+.012*kick(u))*lerp(.86,1,ak);if(u<23.9){c.save();c.globalAlpha=ak;c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=60;c.shadowOffsetY=28;c.fillStyle='#0a1a16';M.rrect(c,450-s/2,450-s/2,s,s,52);c.fill();c.restore();cover(c,0,450,450,s,52,ak,lerp(1.16,1.0,E.inOutSine(prog(u,14.4,23.9))));}
  mark(c,108,984,46*springU(u,14.9,JELLY),1,0);say(c,'Feel So Close',178,962,76,{in:14.9,w:700,al:'left'});say(c,'Calvin Harris',178,1022,44,{in:15.2,w:500,col:C.dim,al:'left'});
  const hk=springU(u,20,{stiffness:320,damping:12}),hs=64*(1-.25*M.bump(u,19.95,.3)+.0*hk),ha=E.outCubic(prog(u,15.3,16));c.save();c.globalAlpha=ha;heart(c,796,960,hs*(1+.35*M.ring(u-20,1.6,4)));if(hk>0){c.fillStyle=C.mint;c.globalAlpha=ha*clamp(hk);c.fill();c.globalAlpha=ha;}c.strokeStyle=hk>.2?C.mint:'rgba(236,250,245,.75)';c.lineWidth=5;c.lineJoin='round';c.stroke();c.restore();
  for(let i=0;i<9;i++){const p=prog(u,20.02,21);if(p>0&&p<1){const a=i/9*TAU+.3,r=lerp(34,86,E.outCubic(p));c.globalAlpha=(1-p)**1.4;c.fillStyle=i%3?C.mint:'#fff';c.beginPath();c.arc(796+Math.cos(a)*r,958+Math.sin(a)*r,lerp(6,1,p),0,TAU);c.fill();c.globalAlpha=1;}}
  const n=52,p0=.18+.5*prog(u,16,30)*1.0;for(let i=0;i<n;i++){const k=E.outCubic(prog(u,15+i*.016,15.8+i*.016)),b=10+52*Math.abs(Math.sin(i*1.7)*Math.sin(i*.43+1))*(.75+.6*on*B[(i*5)%13]),hh=Math.max(7,b*k),x=66+i*(770/n);c.globalAlpha=k;c.fillStyle=i/n<p0?C.mint:'rgba(226,250,241,.26)';c.beginPath();c.roundRect(x,1106-hh/2,7.5,hh,4);c.fill();}c.globalAlpha=1;
  const bk=springU(u,15.1,JELLY),pr=M.bump(u,15.98,.32);if(bk>0){const R=62*bk*(1-.14*pr)*(1+.03*kick(u));glow(c,450,1214,190,.22*on);c.fillStyle=C.white;c.beginPath();c.arc(450,1214,R,0,TAU);c.fill();playPause(c,450,1214,50*bk,clamp(on),'#06120e');c.globalAlpha=clamp(bk)*.86;for(const d of[-1,1]){const x=450+d*186*lerp(.6,1,bk);c.save();c.translate(x,1214);c.scale(d,1);tri(c,-4,0,40,C.white);c.fillStyle=C.white;c.beginPath();c.roundRect(24,-22,7,44,3.5);c.fill();c.restore();}c.globalAlpha=1;}
  u_=sv;}
const MOOD=['Feel So Close','Passionfruit','Where You Are','Levitating','Blinding Lights'],WHO=['Calvin Harris','Drake','John Summit','Dua Lipa','The Weeknd'];
function carousel(c,u,t){
  const k=E.inOutCubic(prog(u,24,25.3)),out=E.inOutCubic(prog(u,31.9,33.1)),pos=springKeys(u,[[24,0],[26,1],[27.5,2],[29,3],[30.5,4]],SNAP),Y=850;
  glow(c,540,Y,820,.16*k*(1-out));const L=[];for(let i=0;i<5;i++)L.push([i,i-pos]);L.sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
  for(const[i,d]of L){if(out>0&&i===4&&out>=.999)continue;const ad=Math.abs(d),sp=i===0?1:E.outQuint(prog(u,24.3+i*.1,25.7+i*.1)),s=560,x=540+Math.sign(d)*(Math.min(ad,1)*395+Math.max(0,ad-1)*150)*sp+(1-sp)*560*(i?1:0),ry=-clamp(d,-1,1)*1.02*sp,z=Math.min(ad,1)*330+Math.max(0,ad-1)*170,a0=0;let a=(i===0?1:sp)*clamp(1.12-ad*.26,0,1)*(i===4?1:1-out);if(a<=.01)continue;
    let xx=x,yy=Y,ss=s;if(i===0&&k<1){const S0=cardPos(23.9);xx=lerp(S0[0],x,k);yy=lerp(S0[1],Y,k);ss=lerp(757,s,k);}if(i===4&&out>0){xx=lerp(x,540,out);yy=lerp(Y,CY,out);ss=lerp(s,120,out);a*=1-E.inQuad(prog(out,.55,1));}
    c.save();c.globalAlpha=a*.5*(1-out);c.filter='blur(34px)';c.fillStyle='#000';c.beginPath();c.ellipse(xx,yy+ss*.56,ss*.42,26,0,0,TAU);c.fill();c.restore();
    if(k>.2&&out<1){c.save();c.globalAlpha=(k-.2)*1.1*(1-out)*a*.2;persp(c,refl[i],xx,yy+ss+14,ss,ss,ry,{z});c.restore();}
    persp(c,round[i],xx,yy,ss,ss,ry,{z:i===4?z*(1-out):z,a});if(ad>.05&&ad<4){}}
  MOOD.forEach((m,i)=>{const a=i?[26,27.5,29,30.5][i-1]+.02:24.9,b=i<4?[26,27.5,29,30.5][i]-.42:31.7;say(c,m,540,1318,100,{in:a,out:b,w:700,st:.024,bl:18});say(c,WHO[i],540,1392,52,{in:a+.12,out:b,w:500,col:C.dim,st:.02});});
  say(c,'On repeat',540,400,64,{in:24.7,out:31.6,w:500,col:'rgba(236,250,245,.72)',st:.03});
  for(let i=0;i<5;i++){const w=lerp(14,52,clamp(1-Math.abs(i-pos))),q=E.outCubic(prog(u,25,26))*(1-out),x=540+(i-2)*46+clamp(pos-i,-1,0)*19+clamp(i-pos,-1,0)*-19;c.globalAlpha=q;c.fillStyle=Math.abs(i-pos)<.5?C.mint:'rgba(226,250,241,.3)';c.beginPath();c.roundRect(540+(i-2)*54-w/2,1462,w,14,7);c.fill();c.globalAlpha=1;}
}
const cardPos=u=>[540,CY-205];
let round=[],refl=[];
function wrapped(c,u,t){const a=E.outCubic(prog(u,38.5,39.4)),col=E.inExpo(prog(u,42.9,44)),p=E.outCubic(prog(u,38.8,42)),R=lerp(330,0,col)*lerp(.8,1,E.outQuint(prog(u,38.5,40))),hit=M.ring(u-42,1.4,3.5);
  if(R>2){glow(c,540,CY,R*2.3,.13*a+.14*Math.max(0,1-Math.abs(u-42.2)));c.save();c.globalAlpha=a;c.lineCap='round';c.lineWidth=20*(1-col*.5);c.strokeStyle='rgba(226,250,241,.10)';c.beginPath();c.arc(540,CY,R*(1+.02*hit),0,TAU);c.stroke();const g=c.createConicGradient(-Math.PI/2,540,CY);g.addColorStop(0,C.teal);g.addColorStop(.5,C.mint);g.addColorStop(1,'#d8fff0');c.strokeStyle=g;c.beginPath();c.arc(540,CY,R*(1+.02*hit),-Math.PI/2,-Math.PI/2+TAU*Math.max(.001,p*.999));c.stroke();c.restore();
    const th=-Math.PI/2+TAU*p;orb(c,540+Math.cos(th)*R,CY+Math.sin(th)*R,17,a*(1-col));}
  const v=Math.round(52318*p).toLocaleString('en-US'),q=a*(1-E.inCubic(prog(u,42.7,43.4)));if(q>0){c.save();c.globalAlpha=q;const o=E.inCubic(prog(u,42.7,43.4));if(o>.05||a<.9)c.filter=`blur(${(Math.max(o,1-a)*16).toFixed(1)}px)`;const f=font(136,700,'UI');c.font=f;c.fillStyle=C.white;c.fontVariantNumeric='tabular-nums';const dw=82,s=[...v],wd=s.reduce((n,k)=>n+(k===','?36:dw),0);let x=540-wd/2;for(const k of s){const w=k===','?36:dw;c.textAlign='center';c.fillText(k,x+w/2,CY+34);x+=w;}c.restore();}
  say(c,'minutes',540,CY+112,48,{in:39,out:42.6,w:500,col:C.dim});say(c,'Your year, wrapped',540,440,84,{in:38.9,out:42.7,w:700,st:.03});
  for(let i=0;i<26;i++){const k=prog(u,42+(i%4)*.02,43.3);if(k>0&&k<1){const th=i/26*TAU+.1,r=345+E.outCubic(k)*(90+70*M.hash01(i,3));c.globalAlpha=(1-k)**1.6;c.fillStyle=i%3?C.mint:'#fff';c.beginPath();c.arc(540+Math.cos(th)*r,CY+Math.sin(th)*r,lerp(6,1,k),0,TAU);c.fill();c.globalAlpha=1;}}}
function ripple(c,u,u0,x,y,r0,n=3){for(let i=0;i<n;i++){const p=prog(u,u0+i*.22,u0+i*.22+2.3);if(p>0&&p<1){c.save();c.globalAlpha=(1-p)**2*.75;c.strokeStyle=i?'rgba(190,255,230,.9)':C.mint;c.lineWidth=lerp(9,1,p);c.beginPath();c.arc(x,y,r0+E.outCubic(p)*560,0,TAU);c.stroke();c.restore();}}}
function ending(c,u,t){
  const f=font(196,700,'UI'),L=M.layout(c,'Spotify',f,-7),rise=springU(u,45,SOFT),nm=springU(u,48.9,SOFT),dn=springU(u,49.3,{stiffness:150,damping:15}),tw=L.width+60,x0=540-tw/2,by=CY+50;
  const oy=lerp(lerp(CY,690,rise),CY-60,dn),r=lerp(lerp(60,96,rise)*(1+.03*Math.sin(u*2.2)*rise),215,dn),k=springU(u,43.8,JELLY);ripple(c,u,44,540,CY,40);mark(c,540,oy,r*k,1,.34);
  say(c,'Every mood.',540,930,112,{in:44.9,out:48.2,w:700});say(c,'One tap.',540,1054,112,{in:45.8,out:48.35,w:700,col:C.mint});
  say(c,'Your sound, everywhere.',540,1205,58,{in:50.1,w:500,col:'rgba(236,250,245,.7)',st:.025});say(c,'fan-made concept',540,1480,32,{in:50.8,w:500,col:'rgba(236,250,245,.42)',st:.02});}
// ---------------------------------------------------------------- film
function draw(c,u,t){u_=u;aurora(c,u,t);
  const cam=1+.022*Math.sin(t*.35)+.012*kick(u);c.save();M.zoomAbout(c,cam,540,CY);
  if(u<14.9){const v=shape(u),[x,y,w,h,r]=v,fall=u<1?E.inQuad(prog(u,.05,1)):1,bo=u>=1?Math.abs(M.ring(u-1,.68,1.9))*150:0,oy=lerp(-120,CY,fall)-bo,g=springU(u,2.4,SOFT),ok=1-prog(u,2.3,3);
    glow(c,540,CY,640,.20*g*(1-prog(u,13.5,15)));
    if(ok>0)mark(c,540,oy,92*(1+.5*(1-ok)),ok,.38);
    ripple(c,u,1,540,CY+20,20,1);ripple(c,u,5,540,CY,140);
    const pr=M.bump(u,5,.4);if(u>2.3)glass(c,x,y,w,h,r,{a:prog(u,2.3,2.7)*(1-prog(u,14.35,14.9)),ang:t*1.1,press:pr+.7*M.bump(u,12.95,.35)});
    const tk=springU(u,2.7,JELLY),to=E.inCubic(prog(u,6,6.5));if(tk>0&&to<1){c.save();c.globalAlpha=clamp(tk)*(1-to);if(to>.05)c.filter=`blur(${to*12}px)`;tri(c,552,CY,98*tk*(1-.12*pr),C.white);c.restore();}
    say(c,'It starts with',540,500,92,{in:2.7,out:5.4,w:600});say(c,'one tap.',540,606,92,{in:3.3,out:5.5,w:700,col:C.mint});
    say(c,'Find your sound',540,700,92,{in:7,out:13.3,w:700});
    const sk=springU(u,6.9,JELLY),so=E.inCubic(prog(u,13.4,14));if(sk>0&&so<1){c.save();c.globalAlpha=clamp(sk)*(1-so);if(so>.05)c.filter=`blur(${so*12}px)`;c.strokeStyle=C.white;c.lineWidth=7;c.lineCap='round';c.beginPath();c.arc(170,CY-5,22*sk,0,TAU);c.moveTo(187,CY+12);c.lineTo(203,CY+28);c.stroke();
      const f=font(56,500,'UI'),L=M.layout(c,D.text,f,-.8);let cx=232;L.glyphs.forEach((gl,i)=>{const p=prog(u,D.keys[i],D.keys[i]+.28);if(p<=0)return;cx=232+gl.x+gl.adv;c.save();c.globalAlpha*=p;c.font=f;c.textAlign='left';c.fillStyle=C.white;c.fillText(gl.ch,232+gl.x,CY+19+(1-E.outCubic(p))*16);c.restore();});
      if(!D.keys.some(k=>u>=k-.02)&&u>7){c.font=f;c.textAlign='left';c.fillStyle='rgba(236,250,245,.34)';c.fillText('What do you feel like?',246,CY+19);}
      const bl=u>7.3&&u<12.1?1:(Math.floor(u*1.6)%2?.15:1);c.save();mark(c,930,CY,46*sk,1,.12);c.restore();c.globalAlpha*=bl;c.fillStyle=C.mint;c.beginPath();c.roundRect(cx+7,CY-33,5,66,3);c.fill();c.restore();}}
  if(u>14.3&&u<24.5){cardFace(Math.min(u,24.4),t);const a=prog(u,14.35,14.9)*(1-E.inOutCubic(prog(u,23.9,24.5))),s=springKeys(u,KEY(),SOFT),ty=.20*Math.sin((u-14)*.55)*E.inOutCubic(prog(u,15,17))*(1-E.inOutCubic(prog(u,22.6,23.9)));
    glow(c,540,CY-180,900,.14*a);c.save();c.globalAlpha=a;c.filter='blur(50px)';c.fillStyle='rgba(0,0,0,.55)';M.rrect(c,130,CY-560,820,1290,90);c.fill();c.restore();
    const hs=clamp(s[3]/1310,.1,1.05);if(Math.abs(ty)<.002){c.save();c.globalAlpha=a;c.translate(540,CY);c.scale(1,hs);c.drawImage(cardC,-490,-695);c.restore();}else persp(c,cardC,540,CY,980,1390*hs,ty,{f:2600,a});}
  if(u>=23.9&&u<33.1)carousel(c,u,t);
  if(u>24.6&&u<37.6)mark(c,540,264,56*springU(u,24.7,JELLY),1-E.inCubic(prog(u,36.7,37.4)),.22);
  if(u>=32.2)u_=u+6;
  if(u>=32.4&&u<38)wrapped(c,u+6,t);
  if(u>=37.8)ending(c,u+6,t);
  c.restore();
  const e=E.inCubic(prog(u,46.9,48));if(e>0){c.fillStyle=`rgba(0,0,0,${e})`;c.fillRect(0,0,W,H);}
}
M.film({fonts:[font(40,500,'UI'),font(40,600,'UI'),font(40,700,'UI')],samples:5,
 async init(){D=await (await fetch('beats.json')).json();bg=cv(135,240);bx=bg.getContext('2d');cardC=cv(980,1390);cardX=cardC.getContext('2d');art=await makeArt();
  round=art.map((_,i)=>{const k=cv(700,700),c=k.getContext('2d');cover(c,i,350,350,700,48);return k;});
  refl=round.map(r=>{const k=cv(700,700),c=k.getContext('2d');c.translate(0,700);c.scale(1,-1);c.drawImage(r,0,0);c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='destination-in';const g=c.createLinearGradient(0,0,0,700);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.45,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,700,700);return k;});
  // an official logo file supplied by the user goes in assets/ and is listed in film.json as "logo"
  const cfg=await (await fetch('film.json')).json();if(cfg.logo){const im=new Image();im.src=cfg.logo;await im.decode();logo=im;}},
 draw,post(c,u,t){ // fine dither: keeps the dark gradients free of banding
  const k=D.gr||(D.gr=(()=>{const k=cv(256,256),x=k.getContext('2d'),d=x.createImageData(256,256),r=mulberry32(5);for(let i=0;i<d.data.length;i+=4){const v=r()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=7;}x.putImageData(d,0,0);return k;})());const f=Math.round(t*60);c.save();c.translate(-(f*97%256),-(f*57%256));c.fillStyle=c.createPattern(k,'repeat');c.fillRect(0,0,W+256,H+256);c.restore();}});
