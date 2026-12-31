// Variable-width display type: glyph outlines at three widths, interpolated per letter per frame.
let F; export async function loadType(){F=await (await fetch('fonts/type.json')).json();}
const mix=(a,b,t)=>a+(b-a)*t;
function pick(w){w=Math.max(50,Math.min(150,w));return w<100?[F.m[50],F.m[100],(w-50)/50]:[F.m[100],F.m[150],(w-100)/50];}
export const adv=(ch,w)=>{const[a,b,t]=pick(w);return mix(a[ch][0],b[ch][0],t);};
export function trace(ctx,ch,w,x,y,sx,sy=sx){ // baseline-left at x,y ; sx,sy = px per font unit
  const[a,b,t]=pick(w),A=a[ch][1],B=b[ch][1];
  for(let i=0;i<A.length;i++){const p=A[i],q=B[i],v=[];for(let k=1;k<p.length;k+=2)v.push(x+mix(p[k],q[k],t)*sx,y-mix(p[k+1],q[k+1],t)*sy);
    if(p[0]==='M')ctx.moveTo(...v);else if(p[0]==='L')ctx.lineTo(...v);else if(p[0]==='Q')ctx.quadraticCurveTo(...v);else if(p[0]==='C')ctx.bezierCurveTo(...v);else ctx.closePath();}
}
export const CAP=()=>F.cap;
// Fit str into width W at cap height H. mod[i] biases letter widths (wave). Returns placed glyphs.
export function fit(str,W,H,mod=null,gap=.02){
  const s=H/F.cap,ch=[...str],g=gap*H,need=(W-g*(ch.length-1))/s;
  const tot=c=>ch.reduce((n,k,i)=>n+adv(k,c+(mod?mod[i]:0)),0);
  let lo=-60,hi=260;for(let i=0;i<18;i++){const m=(lo+hi)/2;tot(m)<need?lo=m:hi=m;}
  const r=need/tot(lo);let x=0;
  return ch.map((k,i)=>{const wd=lo+(mod?mod[i]:0),w=adv(k,wd)*s*r,o={ch:k,wd,x,w,cx:x+w/2,sx:s*r,sy:s};x+=w+g;return o;});
}
export function word(ctx,str,x,yTop,W,H,color,{mod=null,gap=.02,fx=null}={}){
  const G=fit(str,W,H,mod,gap);ctx.fillStyle=color;
  G.forEach((g,i)=>{const e=fx?fx(i,g,G.length):null;if(e===false)return;ctx.save();ctx.translate(x+g.cx+(e?.dx||0),yTop+H/2+(e?.dy||0));
    if(e){ctx.rotate(e.r||0);if(e.k)ctx.transform(1,0,-e.k,1,0,0);ctx.scale(e.s??1,(e.s??1)*(e.sy??1));ctx.globalAlpha*=e.a??1;}
    ctx.beginPath();trace(ctx,g.ch,g.wd,-g.w/2,H/2,g.sx,g.sy);ctx.fill();ctx.restore();});
}
