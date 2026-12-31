import * as G from './lib/gl.js'; import * as M from './lib/motion.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const {THREE}=G,{lerp,clamp,E,prog,springU,hash01}=M;
export const C={ink:'#0b0a10',cream:'#fff3e2',lime:'#c8ff3a',coral:'#ff4a30',violet:'#6637ff',pink:'#ff8fdc'};
const col=h=>new THREE.Color(h);
const lights=(s,k=1)=>{const a=new THREE.DirectionalLight('#fff6ea',2.6*k);a.position.set(-3,6,6);const b=new THREE.DirectionalLight(C.pink,2.2*k);b.position.set(6,-1,-3);const c=new THREE.DirectionalLight(C.violet,2.4*k);c.position.set(-6,-4,1);s.add(a,b,c,new THREE.AmbientLight('#fff',.25));s.environment=G.ENV;s.environmentIntensity=.38;};
const glossy=(c,o={})=>new THREE.MeshPhysicalMaterial({color:c,roughness:.24,metalness:0,clearcoat:1,clearcoatRoughness:.08,...o});
export function puck(){ // the play button
  const scene=new THREE.Scene(),camera=G.camera(24);lights(scene,.8);scene.environmentRotation.set(.5,1.1,0);const g=new THREE.Group();scene.add(g);
  const pts=[[0,-.34]];for(let i=0;i<=20;i++){const a=-Math.PI/2+Math.PI*i/20;pts.push([1.02+.32*Math.cos(a),.34*Math.sin(a)]);}pts.push([.96,.27],[.9,.22],[0,.2]);
  const body=new THREE.Mesh(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),96),glossy(C.lime));body.rotation.x=Math.PI/2;g.add(body);
  const sh=new THREE.Shape(),r=.17,P=[[-.36,-.52],[.58,0],[-.36,.52]];for(let i=0;i<3;i++){const p=P[i],q=P[(i+1)%3],o=P[(i+2)%3],d=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[(b[0]-a[0])/l*r,(b[1]-a[1])/l*r];},u=d(p,o),v=d(p,q);i?sh.lineTo(p[0]+u[0],p[1]+u[1]):sh.moveTo(p[0]+u[0],p[1]+u[1]);sh.quadraticCurveTo(p[0],p[1],p[0]+v[0],p[1]+v[1]);}sh.closePath();
  const tg=new THREE.ExtrudeGeometry(sh,{depth:.16,bevelEnabled:true,bevelSize:.05,bevelThickness:.06,bevelSegments:6,curveSegments:14});const tri=new THREE.Mesh(tg,glossy(C.ink,{roughness:.2}));tri.position.z=.2;g.add(tri);
  const ball=new THREE.Mesh(new THREE.SphereGeometry(1.2,48,32),glossy(C.lime));g.add(ball);
  camera.position.set(0,0,10);
  return{scene,camera,update(t,u,{size=1,px=0,y=0,press=0,rx=0,ry=0,rz=0,morph=0}){g.position.set(px,y,0);g.scale.set(size*(1+.05*press),size*(1+.05*press),size*(1-.3*press));g.rotation.set(rx,ry,rz);tri.position.z=.2-.16*press-morph*.8;tri.scale.setScalar(Math.max(.001,1-prog(morph,0,.6)));ball.scale.setScalar(Math.max(.001,1.06*E.outCubic(prog(morph,.45,1))));body.scale.set(1-.12*morph,1,1-.12*morph);}};
}
export function tunnel(){
  const scene=new THREE.Scene(),camera=G.camera(74,.1,90);scene.fog=new THREE.Fog(C.ink,12,58);lights(scene,.8);const pl=new THREE.PointLight(C.cream,60,26);scene.add(pl);
  const RN=24,BN=18,m=new THREE.InstancedMesh(new RoundedBoxGeometry(1,1,1,3,.22),new THREE.MeshStandardMaterial({roughness:.3,metalness:.05}),RN*BN);m.frustumCulled=false;scene.add(m);
  const o=new THREE.Object3D(),pal=[C.lime,C.coral,C.violet,C.pink,C.cream].map(col);m.setColorAt(0,pal[0]);
  return{scene,camera,update(t,u,{bands,z}){const D=2.5,L=RN*D;for(let r=0;r<RN;r++){const wz=((r*D+z)%L+L)%L,id=Math.floor((r*D+z)/L)*-RN+r;for(let b=0;b<BN;b++){const a=b/BN*M.TAU+r*.16+u*.13,q=bands[(b<BN/2?b:BN-1-b)*2+1],len=.7+2.7*q*q,R=6.1-len/2;
      o.position.set(Math.cos(a)*R,Math.sin(a)*R*1.35,-L+wz+3);o.rotation.set(0,0,a);o.scale.set(len,.86,1.35);o.updateMatrix();m.setMatrixAt(r*BN+b,o.matrix);m.setColorAt(r*BN+b,pal[(r+(b%6===0?1:0))%5]);}}
    m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;pl.position.set(0,0,-2);camera.position.set(Math.sin(u*.5)*.7,Math.cos(u*.4)*.7,3);camera.rotation.set(0,0,Math.sin(u*.35)*.16);}};
}
const DISC=[[C.pink,C.violet,C.cream],[C.cream,C.coral,C.ink],[C.violet,C.lime,C.pink],[C.coral,C.pink,C.cream],[C.lime,C.ink,C.coral]];
export function records(){
  const scene=new THREE.Scene(),camera=G.camera(30);lights(scene,.9);scene.environmentIntensity=.4;
  const gc=document.createElement('canvas');gc.width=gc.height=1024;let x=gc.getContext('2d');x.fillStyle='#808080';x.fillRect(0,0,1024,1024);for(let r=180;r<505;r+=3){x.strokeStyle=(r%57<4)?'#fff':(r%2?'#3a3a3a':'#b0b0b0');x.lineWidth=1.6;x.beginPath();x.arc(512,512,r,0,7);x.stroke();}
  const bump=new THREE.CanvasTexture(gc);bump.anisotropy=8;
  const sc=document.createElement('canvas');sc.width=sc.height=512;x=sc.getContext('2d');const cg=x.createConicGradient(.5,256,256);[[0,0],[.06,.5],[.12,0],[.3,0],[.36,.22],[.42,0],[.5,0],[.56,.5],[.62,0],[.8,0],[.86,.22],[.92,0],[1,0]].forEach(([p,a])=>cg.addColorStop(p,`rgba(255,240,225,${a})`));x.fillStyle=cg;x.beginPath();x.arc(256,256,250,0,7);x.arc(256,256,96,0,7,true);x.fill();const sheen=new THREE.CanvasTexture(sc);
  const discs=DISC.map((c,i)=>{const g=new THREE.Group(),spin=new THREE.Group();g.add(spin);const body=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,.05,96),[glossy('#17151d'),new THREE.MeshPhysicalMaterial({color:'#17151d',roughness:.34,bumpMap:bump,bumpScale:1.2,clearcoat:.6,clearcoatRoughness:.2}),glossy('#17151d')]);body.rotation.x=Math.PI/2;spin.add(body);
    const lc=document.createElement('canvas');lc.width=lc.height=512;const y=lc.getContext('2d');y.fillStyle=c[0];y.fillRect(0,0,512,512);y.fillStyle=c[1];
    if(i===0){for(let k=0;k<5;k++)y.fillRect(0,k*110,512,52);}else if(i===1){y.beginPath();y.arc(120,256,190,0,7);y.fill();}else if(i===2){y.beginPath();for(let k=0;k<8;k++){y.moveTo(256,256);y.arc(256,256,300,k*.785,k*.785+.39);}y.fill();}else if(i===3){y.fillRect(256,0,256,256);y.fillRect(0,256,256,256);}else{for(let k=0;k<16;k++){const h=40+150*Math.abs(Math.sin(k*1.3));y.beginPath();y.roundRect(24+k*30,256-h/2,17,h,9);y.fill();}}
    y.fillStyle=c[2];y.beginPath();y.arc(256,256,i===4?46:58,0,7);y.fill();
    const lt=new THREE.CanvasTexture(lc);lt.colorSpace=THREE.SRGBColorSpace;lt.anisotropy=8;const lab=new THREE.Mesh(new THREE.CircleGeometry(.56,64),new THREE.MeshStandardMaterial({map:lt,roughness:.5}));lab.position.z=.03;spin.add(lab);
    const sh=new THREE.Mesh(new THREE.PlaneGeometry(3,3),new THREE.MeshBasicMaterial({map:sheen,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));sh.position.z=.034;g.add(sh);g.userData={spin};scene.add(g);return g;});
  return{scene,camera,update(t,u,{dive=0}){
    discs.forEach((g,i)=>{const b=24+i,k=springU(u,b-.3,{stiffness:150,damping:17}),later=[1,2,3,4].reduce((n,j)=>n+(i+j<5?springU(u,24+i+j-.25,{stiffness:150,damping:19}):0),0);g.visible=u>b-.35;
      const hero=i===4,side=i%2?1:-1;g.position.set(lerp(side*5,0,k)+(hero?0:side*.12*later),lerp(-1.5,hero?.35:.3,k)+later*.62,-later*1.5-(hero?.3*k:2.4*springU(u,27.75,{stiffness:150,damping:19})));
      g.rotation.set(-.5-.14*later+(hero?.5*E.inOutCubic(prog(u,28,30)):0),side*lerp(1.3,-.16,k)*(hero?1-E.inOutCubic(prog(u,28,30)):1),0);g.scale.setScalar(hero?.86:1);g.userData.spin.rotation.z=-u*1.25-(1-k)*5+i-(dive*dive)*7;});
    camera.position.set(0,.35*dive,lerp(9.6,.84,1-(1-dive)));if(dive>0)camera.position.z=9.6*Math.pow(.86/9.6,dive);camera.rotation.set(0,0,dive*.35);}};
}
export function orb(){
  const scene=new THREE.Scene(),camera=G.camera(28);camera.position.z=9;
  const u0={T:{value:0},A:{value:.2},S:{value:1},cs:{value:[C.lime,C.coral,C.violet,C.pink].map(col)}};
  const N=`vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453);}
  float ns(vec3 p){vec3 i=floor(p),f=fract(p),w=f*f*f*(f*(f*6.-15.)+10.);
  #define Q(a) dot(h3(i+a),f-a)
  return mix(mix(mix(Q(vec3(0,0,0)),Q(vec3(1,0,0)),w.x),mix(Q(vec3(0,1,0)),Q(vec3(1,1,0)),w.x),w.y),mix(mix(Q(vec3(0,0,1)),Q(vec3(1,0,1)),w.x),mix(Q(vec3(0,1,1)),Q(vec3(1,1,1)),w.x),w.y),w.z);}
  uniform float T,A;float dsp(vec3 p){return A*(ns(p*1.25+vec3(0,T*.5,T*.2))+.35*ns(p*2.6-vec3(T*.4)));}\n`;
  const mat=new THREE.ShaderMaterial({uniforms:u0,vertexShader:N+`varying vec3 n,v,p;varying float d;void main(){vec3 q=normalize(position);d=dsp(q);vec3 t=normalize(cross(q,vec3(.31,.9,.2))),b=cross(q,t);float e=.02;vec3 a0=q*(1.+d),a1=normalize(q+t*e);a1*=1.+dsp(a1);vec3 a2=normalize(q+b*e);a2*=1.+dsp(a2);vec3 nn=normalize(cross(a1-a0,a2-a0));if(dot(nn,q)<0.)nn=-nn;n=normalize(normalMatrix*nn);vec4 mv=modelViewMatrix*vec4(a0,1.);v=normalize(-mv.xyz);p=q;gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`uniform vec3 cs[4];uniform float T,S;varying vec3 n,v,p;varying float d;void main(){vec3 N=normalize(n);float f=1.-max(dot(N,v),0.);float k=.5+.5*sin(d*7.+N.y*2.4+T*.6),j=.5+.5*sin(N.x*2.8-T*.5+d*5.);vec3 c=mix(mix(cs[2],cs[1],k),mix(cs[3],cs[0],k),j);c*=.62+.5*max(dot(N,normalize(vec3(-.4,.8,.6))),0.);vec3 r=reflect(-v,N);float h=pow(max(dot(r,normalize(vec3(-.5,.75,.5))),0.),38.)+.45*smoothstep(.72,.8,r.y)*smoothstep(-.6,.1,r.x);c+=h*vec3(1.,.96,.9);c+=pow(f,3.)*mix(cs[3],cs[0],k)*1.1;c=mix(cs[0],c,S);gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
   }`,toneMapped:false});
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,160,110),mat);scene.add(m);
  return{scene,camera,update(t,u,{amp=.4,size=1,y=0,col:s=1,jx=0}){u0.T.value=t*1.5;u0.A.value=amp;u0.S.value=s;m.scale.setScalar(size);m.position.set(jx,y,0);m.rotation.y=t*.3;}};
}
export function city(){
  const scene=new THREE.Scene(),camera=G.camera(46,.1,80);scene.fog=new THREE.Fog(C.ink,14,34);lights(scene,.85);
  const NX=19,NZ=30,m=new THREE.InstancedMesh(new RoundedBoxGeometry(.82,1,.82,3,.13),new THREE.MeshStandardMaterial({roughness:.28}),NX*NZ);m.frustumCulled=false;scene.add(m);const o=new THREE.Object3D(),c=new THREE.Color(),st=[C.violet,C.coral,C.pink,C.lime].map(col);m.setColorAt(0,c);
  return{scene,camera,update(t,u,{bands}){const p=E.inOutSine(prog(u,47.6,56.4)),k=springU(u,47.9,{stiffness:70,damping:11});let n=0;for(let i=0;i<NX;i++)for(let j=0;j<NZ;j++,n++){const x=i-(NX-1)/2,z=-j+6,d=Math.hypot(x,z+7),w=.5+.5*Math.sin(d*.75-u*2.2),q=bands[Math.min(23,Math.floor(d*1.35))],h=(.35+3.1*q*q*(.35+.65*w)+1.0*w)*k+.05;o.position.set(x,h/2-2,z);o.scale.set(1,h,1);o.updateMatrix();m.setMatrixAt(n,o.matrix);const g=clamp(h/3.4)*2.99,a=Math.floor(g);c.copy(st[a]).lerp(st[a+1],g-a);m.setColorAt(n,c);}
    m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;const a=lerp(-.75,.55,p),r=lerp(13,15.5,p);camera.position.set(Math.sin(a)*r,lerp(4.4,10,p),-7+Math.cos(a)*r);camera.up.set(Math.sin(.10*Math.sin(u*.5)),1,0);camera.lookAt(0,lerp(.6,-1,p),-7);}};
}
export function card(front,back){
  const scene=new THREE.Scene(),camera=G.camera(26);camera.position.z=11;lights(scene,.78);const g=new THREE.Group();scene.add(g);
  const w=2.5,h=3.75,r=.2,s=new THREE.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.absarc(w/2-r,-h/2+r,r,-Math.PI/2,0);s.lineTo(w/2,h/2-r);s.absarc(w/2-r,h/2-r,r,0,Math.PI/2);s.lineTo(-w/2+r,h/2);s.absarc(-w/2+r,h/2-r,r,Math.PI/2,Math.PI);s.lineTo(-w/2,-h/2+r);s.absarc(-w/2+r,-h/2+r,r,Math.PI,1.5*Math.PI);
  const fg=new THREE.ShapeGeometry(s,16),uv=fg.attributes.uv,ps=fg.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,(ps.getX(i)+w/2)/w,(ps.getY(i)+h/2)/h);
  g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.08,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:4,curveSegments:16}).translate(0,0,-.04),glossy(C.cream)));
  const face=(cv,z,ry)=>{const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.Mesh(fg,new THREE.MeshPhysicalMaterial({map:t,roughness:.35,clearcoat:1,clearcoatRoughness:.1,iridescence:.25,envMapIntensity:.5}));m.position.z=z;m.rotation.y=ry;g.add(m);return t;};face(front,.074,0);const bt=face(back,-.074,Math.PI);
  return{scene,camera,bt,update(t,u,{x=0,y=0,s=1,rx=0,ry=0,rz=0}){g.position.set(x,y,0);g.scale.setScalar(Math.max(s,.001));g.rotation.set(rx,ry,rz);bt.needsUpdate=true;}};
}
