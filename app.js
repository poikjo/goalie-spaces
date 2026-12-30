{
const $=i=>document.getElementById(i),W=160,Hh=115,cv=$('cv'),c=cv.getContext('2d'),rk=$('rk'),r=rk.getContext('2d');
const mkc=(w,h)=>{const e=document.createElement('canvas');e.width=w;e.height=h;return e};
const names=['Vasen yläkulma','Ylhäällä keskellä','Oikea yläkulma','Vasen sivu','Keskusta','Oikea sivu','Vasen alakulma','Alhaalla keskellä','Oikea alakulma'];
const fmt=n=>Math.round(n)+' %',m1=n=>(n/100).toFixed(1).replace('.',',')+' m';
let mode='L',step=3,tool='lasso',A=null,base=null,saved=[],gone=null;
let P={src:null,img:null,w:1000,h:750,q:[],ops:[],demo:true};
let S={bx:-170,by:560,gx:-20,gy:90,ht:160,st:'perus',au:true};

/* ---- maalivahdin muoto: [ax,ay,bx,by,säde,osa], cm kun pituus 180 ---- */
const sym=a=>a.flatMap(s=>[s,[-s[0],s[1],-s[2],s[3],s[4],s[5]]]);
/* polviasennoissa molemmat sääret kääntyvät samaan suuntaan (+x) ja taempi sääri sulkee jalkojen välin; side() peilaa suunnan */
const KN=[[-36,8,23,6,6,'p'],[-10,33,-35,13,12,'p'],[33,9,80,7,7,'p'],[10,33,33,13,12,'p'],[-8,27,8,27,11,'p']];
const ST={
perus:['Polvillaan',[...KN,[0,50,0,66,21,'s'],...sym([[19,77,39,52,8,'a'],[39,52,45,60,6,'s'],[46,62,47,69,7,'h']]),[0,90,0,99,12,'m']]],
kadet:['Kädet ylhäällä',[...KN,[0,50,0,66,21,'s'],...sym([[19,77,43,68,8,'a'],[43,68,51,82,6,'s'],[52,85,53,92,7,'h']]),[0,90,0,99,12,'m']]],
levea:['Polvet leveänä',[[-42,8,22,6,6,'p'],[-10,28,-42,13,12,'p'],[42,9,90,7,7,'p'],[10,28,42,13,12,'p'],[-8,22,8,22,11,'p'],[0,44,0,60,21,'s'],...sym([[19,70,43,46,8,'a'],[43,46,55,45,6,'s'],[58,46,63,50,7,'h']]),[0,83,0,92,12,'m']]],
auki:['Jalat eri puolille',[...sym([[32,9,66,7,7,'p'],[10,34,32,13,12,'p']]),[-8,34,8,34,11,'p'],[0,50,0,66,21,'s'],...sym([[19,77,39,52,8,'a'],[39,52,45,60,6,'s'],[46,62,47,69,7,'h']]),[0,90,0,99,12,'m']]],
seisoo:['Seisoo',[...sym([[11,84,14,45,10,'p'],[14,45,17,7,8,'p']]),[0,92,0,132,20,'s'],...sym([[19,136,36,112,8,'s'],[36,112,42,90,7,'s'],[43,85,43,83,8,'h']]),[0,165,0,167,13,'m']]]};
/* kulmasta (yli noin 35°) perusasennon tolpan puoleinen käsi (-x) laskeutuu polven viereen */
const KULMA=[...KN,[0,50,0,66,21,'s'],[19,77,33,56,8,'a'],[33,56,44,57,6,'s'],[47,57,54,58,7,'h'],[-19,77,-34,49,8,'a'],[-34,49,-41,31,6,'s'],[-42,24,-43,16,7,'h'],[0,90,0,99,12,'m']];
const corner=s=>s.st=='perus'&&Math.abs(s.bx)>s.by*.7,pose=s=>corner(s)?KULMA:ST[s.st][1];
/* lähellä palloa vartalo laskeutuu ja kädet tulevat reisien viereen, jotta käsien ja jalkojen väli sulkeutuu */
const low=s=>!s.au||s.st=='seisoo'?0:Math.min(1,(1-narrow(s,1))*2);
const parts=s=>{const w=low(s),P=pose(s);if(!w)return P;const Y=y=>y<=14?y:14+(y-14)*(1-.25*w),D=(y,to)=>s.st=='kadet'?Y(y):Math.min(Y(y),Y(y)+(to-Y(y))*w);
 return P.map(([ax,ay,bx,by,R,k])=>k=='m'?[ax,Y(ay),bx,Y(ay)+by-ay,R,k]:k=='a'?[ax,Y(ay),bx,D(by,42),R,k]:k=='h'?[ax,D(ay,33),bx,D(by,28),R,k]:k=='s'&&ax?[ax,D(ay,42),bx,D(by,35),R,k]:[ax,Y(ay),bx,Y(by),R,k])};
/* ylhäältä: jalat [lonkka, polvi, jalkaterä] taempi ensin, sitten käsi; +y on palloon päin */
const KT=[[-10,-4,-35,20,23,-14],[10,-4,33,22,80,4]];
const TOP={perus:[KT,[46,26]],kadet:[KT,[52,16]],levea:[[[-10,-4,-42,18,22,-14],[10,-4,42,20,90,2]],[61,22]],auki:[[[-10,-4,-32,20,-66,-14],[10,-4,32,20,66,-14]],[46,26]],seisoo:[[[-10,-4,-14,8,-17,-2],[10,-4,14,8,17,-2]],[43,14]]};
/* jalkaterät kentän keskustan puolelle: 1 = kuvan oikealle, -1 = vasemmalle */
const side=s=>s.sd||((s.bx>0)!=!!s.fl?-1:1);
const cap=([ax,ay,bx,by,R])=>{const a=Math.atan2(by-ay,bx-ax),o=[];for(let i=0;i<=10;i++){const t=a+Math.PI/2+i*Math.PI/10;o.push([ax+R*Math.cos(t),ay+R*Math.sin(t)])}for(let i=0;i<=10;i++){const t=a-Math.PI/2+i*Math.PI/10;o.push([bx+R*Math.cos(t),by+R*Math.sin(t)])}return o};
/* pallosta katsottuna maaliviivan tasolle; kenttä: x oikealle, y maalista ulospäin */
const proj=s=>{const dx=s.gx-s.bx,dy=s.gy-s.by,L=Math.hypot(dx,dy)||1,px=-dy/L,py=dx/L,k=s.ht/180,z0=4;
 return([u,h])=>{const X=s.gx+u*k*px,Y=Math.min(s.gy+u*k*py,s.by-15),t=s.by/(s.by-Y);return[s.bx+(X-s.bx)*t+80,115-(z0+(Math.max(0,h*k)-z0)*t)]}};
/* automaattinen leveys: maalin puolikas vahdin kohdalla pallosta katsottuna. Mitä lähempänä palloa, sitä kapeampi; jalat seuraavat puolella vaikutuksella */
const narrow=(s,cos)=>Math.max(.15,Math.min(1,(80*cos*Math.max(15,s.by-s.gy)/s.by/(s.ht/180)-33)/21));
const tuck=s=>{if(!s.au)return[1,1];const g=narrow(s,s.by/Math.hypot(s.bx,s.by));return[g,1-(1-g)*.5]};
const pull=(x,b,g)=>Math.abs(x)<=b?x:Math.sign(x)*(b+(Math.abs(x)-b)*g),armX=(s,x)=>pull(x,19,tuck(s)[0]),legX=(s,x)=>pull(x,10,tuck(s)[1]);
const shapes=s=>{const p=proj(s),l=side(s),a=s.bx>0?-1:1;return parts(s).map(q=>{const g=q[5]=='p',e=g?l:a,X=g?legX:armX;return[cap([X(s,q[0])*e,q[1],X(s,q[2])*e,q[3],q[4]]).map(p),q[5]]})};
const path=(x,pts)=>{x.beginPath();pts.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath()};

/* ---- laskenta ---- */
const edt=(src,w,h,wx)=>{const INF=1e9,f=new Float64Array(w*h);for(let i=0;i<f.length;i++)f[i]=src[i]?0:INF;
 const n=Math.max(w,h),v=new Int32Array(n),z=new Float64Array(n+1),g=new Float64Array(n);
 const one=(o,st,len,a)=>{for(let i=0;i<len;i++)g[i]=f[o+i*st];let k=0;v[0]=0;z[0]=-INF*10;z[1]=INF*10;
  for(let q=1;q<len;q++){let s;for(;;){const p=v[k];s=((g[q]+a*q*q)-(g[p]+a*p*p))/(2*a*(q-p));if(s<=z[k]&&k>0)k--;else break}k++;v[k]=q;z[k]=s;z[k+1]=INF*10}
  k=0;for(let q=0;q<len;q++){while(z[k+1]<q)k++;f[o+q*st]=a*(q-v[k])**2+g[v[k]]}};
 for(let x=0;x<w;x++)one(x,w,h,1);for(let y=0;y<h;y++)one(y*w,1,w,wx*wx);return f};
const G=2,CW=W*G,CH=Hh*G;
function analyze(bl,cos,G=2){const W=160*G,Hh=115*G,R=3.6*G,w=W+2,h=Hh+2,b=new Uint8Array(w*h).fill(1);
 for(let y=0;y<Hh;y++)for(let x=0;x<W;x++)b[(y+1)*w+x+1]=bl[y*W+x];
 const d=edt(b,w,h,cos),fit=new Uint8Array(w*h);let g=0,gi=0;
 for(let i=0;i<d.length;i++){if(d[i]>=(R+.5)**2)fit[i]=1;if(d[i]>g){g=d[i];gi=i}}
 const any=fit.includes(1),e=any?edt(fit,w,h,cos):null,open=new Uint8Array(W*Hh),z=Array(9).fill(0),zn=Array(9).fill(0);let n=0;
 for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const k=Math.min(2,x*3/W|0)+3*Math.min(2,y*3/Hh|0);zn[k]++;if(any&&!b[(y+1)*w+x+1]&&e[(y+1)*w+x+1]<=(R+.6)**2){open[y*W+x]=1;z[k]++;n++}}
 return{open,total:100*n/(W*Hh),zones:z.map((v,i)=>100*v/zn[i]),share:z.map(v=>n?100*v/n:0),G,bl,gap:any?{r:(Math.sqrt(g)-.5)/G,x:(gi%w-.5)/G,y:((gi/w|0)-.5)/G,cos}:null}}
const mc=mkc(CW,CH),mx=mc.getContext('2d',{willReadFrequently:true});
function simMask(s,G){const w=W*G,h=Hh*G;mx.setTransform(1,0,0,1,0,0);mx.clearRect(0,0,CW,CH);mx.scale(G,G);mx.fillStyle='#000';for(const[p]of shapes(s)){path(mx,p);mx.fill()}
 const a=mx.getImageData(0,0,w,h).data,o=new Uint8Array(w*h);for(let i=0;i<o.length;i++)o[i]=a[i*4+3]>127?1:0;return o}
const simCos=s=>Math.max(.2,s.by/Math.hypot(s.bx,s.by));
const simA=(s,G=2)=>analyze(simMask(s,G),simCos(s),G);

/* neliö -> nelikulmio */
function homo(q){const[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q,a1=x1-x2,a2=x3-x2,a3=x0-x1+x2-x3,b1=y1-y2,b2=y3-y2,b3=y0-y1+y2-y3,D=a1*b2-a2*b1||1e-6,g=(a3*b2-a2*b3)/D,h=(a1*b3-a3*b1)/D;
 const a=x1-x0+g*x1,b=x3-x0+h*x3,d=y1-y0+g*y1,e=y3-y0+h*y3;return(x,y)=>{const u=x/W,v=y/Hh,k=g*u+h*v+1;return[(a*u+b*v+x0)/k,(d*u+e*v+y0)/k]}}
const mk=mkc(10,10),mkx=mk.getContext('2d',{willReadFrequently:true});
function renderMask(extra){mk.width=P.w;mk.height=P.h;mkx.lineCap=mkx.lineJoin='round';mkx.fillStyle=mkx.strokeStyle='#2ea8ff';
 for(const o of extra?[...P.ops,extra]:P.ops){if(o.clear){mkx.clearRect(0,0,P.w,P.h);continue}
  mkx.globalCompositeOperation=o.t=='erase'?'destination-out':'source-over';
  if(o.t=='auto'){const k=o.b[2]/256,a=o.r;for(let i=0;i<a.length;i+=3)mkx.fillRect(o.b[0]+a[i+1]*k,o.b[1]+a[i]*k,(a[i+2]-a[i+1])*k,k*1.1)}
  else if(o.t=='lasso'){if(o===extra)continue;path(mkx,o.p);mkx.fill()}
  else{mkx.lineWidth=o.w;mkx.beginPath();o.p.forEach((p,i)=>i?mkx.lineTo(...p):mkx.moveTo(...p));if(o.p.length<2)mkx.lineTo(o.p[0][0]+.1,o.p[0][1]);mkx.stroke()}}
 mkx.globalCompositeOperation='source-over'}
const quadCos=q=>{const D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);return Math.min(1,Math.max(.25,(D(q[0],q[1])+D(q[3],q[2]))/(D(q[0],q[3])+D(q[1],q[2]))*Hh/W))};
function cells(q,hit){const m=homo(q),o=new Uint8Array(CW*CH);for(let y=0;y<CH;y++)for(let x=0;x<CW;x++){const p=m((x+.5)/G,(y+.5)/G);if(hit(p[0],p[1]))o[y*CW+x]=1}return o}
function fotoA(){renderMask();const a=mkx.getImageData(0,0,P.w,P.h).data;return analyze(cells(P.q,(x,y)=>(x|=0,y|=0,x>=0&&y>=0&&x<P.w&&y<P.h&&a[(y*P.w+x)*4+3]>127)),quadCos(P.q))}

/* ---- piirto ---- */
function hall(x,w,h,hor){x.fillStyle='#d3e0f5';x.fillRect(0,0,w,h);x.fillStyle='#b9cdec';x.fillRect(0,hor-90,w,50);x.fillStyle='#3f7fe6';x.fillRect(0,hor-40,w,h);x.fillStyle='#2f6dd6';x.fillRect(0,hor+60,w,h)}
function goal(x,m){path(x,[m(0,0),m(W,0),m(W,Hh),m(0,Hh)]);x.fillStyle='#12305f';x.fill();x.strokeStyle='#ffffff2e';x.lineWidth=1.5;x.beginPath();for(let i=0;i<=W;i+=8){x.moveTo(...m(i,0));x.lineTo(...m(i,Hh))}for(let i=3;i<Hh;i+=8){x.moveTo(...m(0,i));x.lineTo(...m(W,i))}x.stroke()}
function posts(x,m,lw){x.strokeStyle='#e3202b';x.lineWidth=lw;x.lineJoin='round';x.beginPath();x.moveTo(...m(-1.5,Hh));x.lineTo(...m(-1.5,-1.5));x.lineTo(...m(W+1.5,-1.5));x.lineTo(...m(W+1.5,Hh));x.stroke()}
const col={p:'#2a3850',a:'#3d4f70',s:'#f1f4f9',h:'#c4dcf0',m:'#f1f4f9'};
function keeper(x,s,m){for(const[p,k]of shapes(s)){path(x,p.map(a=>m(...a)));x.fillStyle=col[k];x.strokeStyle='#10203a';x.lineWidth=2;x.stroke();x.fill()}
 const p=proj(s),mm=parts(s).at(-1),y=(mm[1]+mm[3])/2;path(x,cap([-2.5,y,2.5,y,6.5]).map(a=>m(...p(a))));x.fillStyle='#10203a';x.fill();x.strokeStyle='#c4dcf0';x.lineWidth=2;for(const[a,b,c,e]of[[-4,-5,-4,5],[0,-6,0,6],[4,-5,4,5],[-8,-2,8,-2],[-8,2,8,2]]){x.beginPath();x.moveTo(...m(...p([a,y+b])));x.lineTo(...m(...p([c,y+e])));x.stroke()}}
function runs(x,m,A,want){const g=A.G,w=W*g,h=Hh*g;x.beginPath();for(let y=0;y<h;y++)for(let i=0;i<w;i++)if(want(y*w+i)){let j=i;while(j<w&&want(y*w+j))j++;const t=y/g,b=Math.min(Hh,(y+1.15)/g);x.moveTo(...m(i/g,t));x.lineTo(...m(j/g,t));x.lineTo(...m(j/g,b));x.lineTo(...m(i/g,b));x.closePath();i=j}}
function result(x,m,A){runs(x,m,A,i=>A.open[i]);x.fillStyle='#ff7a1a'+(mode=='S'||O().demo?'e6':'8c');x.fill('nonzero');
 if(mode!='S'&&!O().demo){runs(x,m,A,i=>A.bl[i]);x.fillStyle='#1f63d673';x.fill('nonzero')}
 x.strokeStyle='#ffffffd0';x.lineWidth=2.5;x.setLineDash([10,8]);x.beginPath();for(const t of[1/3,2/3]){x.moveTo(...m(W*t,0));x.lineTo(...m(W*t,Hh));x.moveTo(...m(0,Hh*t));x.lineTo(...m(W,Hh*t))}x.stroke();x.setLineDash([]);
 if(A.gap){const g=A.gap,o=[],b=[];for(let i=0;i<40;i++){const t=i*Math.PI/20;o.push(m(g.x+g.r/g.cos*Math.cos(t),g.y+g.r*Math.sin(t)))}path(x,o);x.strokeStyle='#fff';x.lineWidth=4;x.stroke()}
 x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
 A.zones.forEach((v,i)=>{const X=(i%3+.5)*W/3,Y=((i/3|0)+.5)*Hh/3,p=m(X,Y),a=m(X,Y-Hh/6),b=m(X,Y+Hh/6),l=m(X-W/6,Y),rr=m(X+W/6,Y),f=Math.max(16,Math.min(Math.hypot(a[0]-b[0],a[1]-b[1])*.36,Math.hypot(l[0]-rr[0],l[1]-rr[1])*.34));
  x.font=`700 ${f}px "Barlow Condensed","Arial Narrow",sans-serif`;x.lineWidth=f*.2;x.strokeStyle='#0b1830';x.strokeText(fmt(v),...p);x.fillStyle=v<1?'#b9c6dc':'#fff';x.fillText(fmt(v),...p)})}
const simM=(x,y)=>[100+5*x,185+5*y];
let live=null,drag=null;const O=()=>mode=='L'?L:P,stp=()=>mode=='L'?L.step:step;
function scene(s){cv.width=1000;cv.height=800;hall(c,1000,800,722);goal(c,simM);keeper(c,s,simM);result(c,simM,A);posts(c,simM,15)}
function draw(){if(mode=='S'){scene(S);rink();return}
 const O_=O();if(mode=='L'&&L.demo){demoFrame();return}
 if(cv.width!=O_.w||cv.height!=O_.h){cv.width=O_.w;cv.height=O_.h}if(!O_.img)return;c.drawImage(O_.img,0,0,O_.w,O_.h);const st=stp(),m=homo(O_.q),k=O_.w/1000;
 if(st==2){renderMask(live);c.globalAlpha=.6;c.drawImage(mk,0,0);c.globalAlpha=1}
 if(st==3){if(A)result(c,m,A);path(c,O_.q);c.strokeStyle='#e3202b';c.lineWidth=5*k;c.stroke()}
 else{path(c,O_.q);c.strokeStyle='#ffffff';c.lineWidth=7*k;c.stroke();c.strokeStyle='#e3202b';c.lineWidth=4*k;c.stroke()}
 if(st==2&&live?.t=='lasso'){path(c,live.p);c.fillStyle='#2ea8ff55';c.fill();c.strokeStyle='#fff';c.lineWidth=4*k;c.stroke()}
 if(st==1){for(const q of O_.q){c.beginPath();c.arc(...q,24*k,0,7);c.fillStyle='#ffffff55';c.fill();c.strokeStyle='#e3202b';c.lineWidth=5*k;c.stroke();c.beginPath();c.arc(...q,4*k,0,7);c.fillStyle='#fff';c.fill()}
  if(drag){const q=O_.q[drag.i],R=120*k,X=q[0]<O_.w/2?O_.w-R-12:R+12,Y=R+12,z=3;c.save();c.beginPath();c.arc(X,Y,R,0,7);c.clip();c.fillStyle='#000';c.fillRect(X-R,Y-R,2*R,2*R);c.translate(X-q[0]*z,Y-q[1]*z);c.scale(z,z);c.drawImage(O_.img,0,0,O_.w,O_.h);c.restore();c.strokeStyle='#fff';c.lineWidth=5*k;c.beginPath();c.arc(X,Y,R,0,7);c.stroke();c.strokeStyle='#e3202b';c.lineWidth=2*k;c.beginPath();c.moveTo(X-R,Y);c.lineTo(X+R,Y);c.moveTo(X,Y-R);c.lineTo(X,Y+R);c.stroke()}}}
/* kenttä: 1000 px = 1000 cm, maaliviiva y=90 */
const kx=x=>500+x,ky=y=>90+y;
function rink(){const x=r;x.fillStyle='#4a88ea';x.fillRect(0,0,1000,860);x.strokeStyle='#fff';x.lineWidth=5;x.strokeRect(250,25,500,400);x.strokeRect(375,90,250,100);
 x.fillStyle='#ff7a1a55';path(x,[[kx(S.bx),ky(S.by)],[420,90],[580,90]]);x.fill();
 const p=proj(S),pts=shapes(S).flatMap(q=>q[0].map(a=>a[0])),a=Math.max(0,Math.min(...pts)),b=Math.min(W,Math.max(...pts));if(b>a){path(x,[[kx(S.bx),ky(S.by)],[420+a,90],[420+b,90]]);x.fillStyle='#12305fa0';x.fill()}
 x.fillStyle='#12305f';x.fillRect(420,30,160,60);x.strokeStyle='#e3202b';x.lineWidth=9;x.beginPath();x.moveTo(420,92);x.lineTo(420,30);x.lineTo(580,30);x.lineTo(580,92);x.stroke();
 const an=Math.atan2(S.by-S.gy,S.bx-S.gx)-Math.PI/2,k=S.ht/180;x.save();x.translate(kx(S.gx),ky(S.gy));x.rotate(an);x.fillStyle='#f1f4f9';x.strokeStyle='#10203a';x.lineWidth=5;const[legs,hand]=TOP[S.st],e=side(S),limb=(w,cl,...q)=>{for(const[lw,sc]of[[w+7,'#10203a'],[w,cl]]){x.beginPath();q.forEach(([u,v],i)=>i?x.lineTo(u*k,v*k):x.moveTo(u*k,v*k));x.lineWidth=lw*k;x.strokeStyle=sc;x.stroke()}};x.lineCap=x.lineJoin='round';for(const l of legs)limb(13,col.p,[l[0]*e,l[1]],[legX(S,l[2])*e,l[3]],[legX(S,l[4])*e,l[5]]);for(const n of[-1,1]){const h=corner(S)?n==(S.bx>0?1:-1)?[43,12]:[52,20]:hand;limb(12,col.s,[n*20,0],[n*armX(S,h[0]),h[1]])}x.lineCap='butt';x.lineJoin='miter';x.strokeStyle='#10203a';x.lineWidth=5;x.beginPath();x.ellipse(0,0,27*k,18*k,0,0,7);x.fill();x.stroke();x.beginPath();x.arc(0,0,15*k,0,7);x.fillStyle='#e3202b';x.fill();x.stroke();x.restore();
 x.beginPath();x.arc(kx(S.bx),ky(S.by),46,0,7);x.fillStyle='#ffffff50';x.fill();x.beginPath();x.arc(kx(S.bx),ky(S.by),20,0,7);x.fillStyle='#fff';x.fill();x.stroke();
 x.font='600 34px Barlow,sans-serif';x.fillStyle='#fff';x.textAlign='center';x.fillText('Pallo '+m1(Math.hypot(S.bx,S.by)),Math.min(880,Math.max(120,kx(S.bx))),ky(S.by)+(S.by>690?-60:84))}

/* ---- tekstit ---- */
function bestX(){let b=null;for(let x=-120;x<=120;x+=4){const s={...S,gx:x},t=simA(s,1).total;if(!b||t<b.t-.05)b={x,t}}return b}
let bt=0;
function tip(){clearTimeout(bt);if(mode=='S'){$('tip').textContent='';bt=setTimeout(()=>{const b=bestX(),d=b.x-S.gx;$('tip').textContent=A.total-b.t<1?'Sivusuunnassa vahti on hyvässä kohdassa. Kokeile seuraavaksi syvyyttä tai asentoa.':`Siirrä vahtia ${Math.abs(Math.round(d))} cm kuvan ${d<0?'vasemmalle':'oikealle'}: vapaa tila pienenee ${fmt(A.total)} → ${fmt(b.t)}.`},180);return}
 if(mode=='L'&&!L.pz){$('tip').textContent=L.demo?'':'Pysäytä kuva, niin saat vinkin tästä hetkestä.';return}
 const s=A.share,Lf=s[0]+s[3]+s[6],Q=s[2]+s[5]+s[8],T=s[0]+s[1]+s[2],B=s[6]+s[7]+s[8];
 $('tip').textContent=mode=='F'&&!P.ops.length?'Maalivahtia ei ole vielä rajattu. Avaa vaihe Vahti.':A.total<1?'Vahti peittää koko maalin tästä kulmasta.':Math.abs(Lf-Q)>18?`Tilaa on enemmän kuvan ${Lf>Q?'vasemmalla':'oikealla'} (${fmt(Math.max(Lf,Q))}). Vahti voi siirtyä omasta suunnastaan ${Lf>Q?'oikealle':'vasemmalle'}.`:T>55?'Suurin osa tilasta on ylhäällä. Kokeilkaa pystympää ryhtiä, korkeampia käsiä tai askelta vastaan.':B>45?'Alhaalla on paljon tilaa. Tarkistakaa polvien ja jalkojen leveys.':'Puolet ovat tasapainossa. Vastaan tuleminen pienentää tilaa joka puolelta.'}
const m2=v=>(1.84*v/100).toFixed(2).replace('.',',')+' m²';
function readout(){const t=A?Math.round(A.total):0,z=A?1:0;$('split').firstChild.style.width=t+'%';$('oP').textContent=z?fmt(t):'–';$('oM').textContent=z?m2(A.total):'';$('cP').textContent=z?fmt(100-t):'–';$('cM').textContent=z?m2(100-A.total):''}
function texts(){$('res').hidden=!A;if(!A){readout();return}readout();const g=A.gap;$('gap').textContent=g?`Suurin aukko on ${Math.round(2*g.r)} cm: ${names[Math.min(2,g.x*3/W|0)+3*Math.min(2,g.y*3/Hh|0)].toLowerCase()}. Se on ympyröity kuvaan.`:'Pallo ei mahdu suoraan mistään aukosta.';
 const bi=saved.find(s=>s.id==base),d=bi?Math.round(A.total)-Math.round(bi.total):0;$('cmp').hidden=!bi;if(bi)$('cmp').textContent=d?`${Math.abs(d)} prosenttiyksikköä ${d<0?'vähemmän':'enemmän'} kuin ”${bi.name}”.`:`Sama kuin ”${bi.name}”.`;
 const lv=mode=='L',mxv=lv?40:Math.max(1,...A.share);$('bars').innerHTML=A.share.map((v,i)=>[v,i]).sort((a,b)=>lv?0:b[0]-a[0]).map(([v,i])=>`<div><span>${names[i]}</span><span><i style="display:block;width:${Math.min(100,100*v/mxv)}%"></i></span><b>${fmt(v)}</b></div>`).join('');tip()}
const hints={1:'Raahaa punaiset ympyrät maalin sisäkulmiin. Suurennus näyttää tarkan kohdan. Jatka sitten vaiheeseen Vahti.',lasso:'Sininen alue on tunnistettu maalivahti. Korjaa tarvittaessa: Rajaa lisää alueen, Kumi poistaa. Lopuksi avaa Tulos.',brush:'Maalaa puuttuvat kohdat, esimerkiksi kädet.',erase:'Pyyhi pois se, mikä ei ole maalivahtia.',3:'Oranssi on tilaa, josta pallo mahtuu maaliin.'};
function ui(){$('tL').className=mode=='L'?'on':'';$('sL').hidden=mode!='L';lui();$('tF').className=mode=='F'?'on':'';$('tS').className=mode=='S'?'on':'';$('sF').hidden=mode!='F';$('sS').hidden=mode!='S';$('tools').hidden=step!=2;$('bl').hidden=tool=='lasso';
 document.querySelectorAll('[data-s]').forEach(b=>b.className=b.dataset.s==step?'on':'');document.querySelectorAll('[data-t]').forEach(b=>b.className=b.dataset.t==tool?'on':'');
 $('undo').disabled=!P.ops.length;$('hint').textContent=(P.demo?'Tämä on piirretty esimerkki. ':'')+(hints[step==2?tool:step]);
 cv.style.touchAction=mode!='S'&&stp()<3?'none':'auto';
 document.querySelectorAll('#pre button').forEach((b,i)=>b.className=PRE[i][1]==S.bx&&PRE[i][2]==S.by?'on':'');document.querySelectorAll('#st button').forEach(b=>b.className=b.dataset.k==S.st?'on':'');
 $('au').checked=!!S.au;const tk=tuck(S);$('auo').textContent=S.au?`Kädet ${fmt(100*tk[0])}, jalat ${fmt(100*tk[1])} täydestä leveydestä${low(S)?`, vartalo ${fmt(25*low(S))} matalampana`:''}`:'';$('flip').disabled=S.st=='seisoo'||S.st=='auki';$('ht').value=S.ht;$('hto').textContent=S.ht+' cm';$('dp').value=S.gy;$('dpo').textContent=m1(S.gy)}
function all(){if(mode=='L'){if(L.demo||!L.res)A=null;if(L.demo)demoStep();else if(L.step==3)A=L.res}else A=mode=='S'?simA(S):fotoA();draw();texts();ui()}

/* ---- kuvan syöttö ---- */
const loadImg=src=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=src});
async function take(e){const f=e.target.files[0];e.target.value='';if(!f)return;const u=URL.createObjectURL(f);
 try{const i=await loadImg(u),k=Math.min(1,1000/Math.max(i.naturalWidth,i.naturalHeight)),w=Math.round(i.naturalWidth*k),h=Math.round(i.naturalHeight*k),t=mkc(w,h);t.getContext('2d').drawImage(i,0,0,w,h);
  const gw=Math.min(w*.7,h*.6*W/Hh),gh=gw*Hh/W,x=(w-gw)/2,y=(h-gh)/2;P={src:t.toDataURL('image/jpeg',.75),img:t,w,h,q:[[x,y],[x+gw,y],[x+gw,y+gh],[x,y+gh]],ops:[],demo:false};mode='F';step=1;tool='lasso';$('msg').textContent='';all()}
 catch{$('msg').textContent='Kuvaa ei voitu avata. Kokeile JPG- tai PNG-kuvaa.'}URL.revokeObjectURL(u)}
$('cam').onchange=$('gal').onchange=take;
function demo(){const t=mkc(1000,750),x=t.getContext('2d'),q=[[165,130],[850,165],[842,610],[172,655]],m=homo(q),s={bx:-120,by:520,gx:2,gy:95,ht:165,st:'perus'};hall(x,1000,750,600);goal(x,m);posts(x,m,14);keeper(x,s,m);
 P={src:null,img:t,w:1000,h:750,q,ops:shapes(s).map(([p])=>({t:'lasso',p:p.map(a=>m(...a).map(Math.round))})),demo:true}}

const at=(e,el)=>{const b=el.getBoundingClientRect();return[(e.clientX-b.left)*el.width/b.width,(e.clientY-b.top)*el.height/b.height]};
let raf=0;const soon=f=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;f()})};
cv.onpointerdown=e=>{if(mode=='S'||stp()==3||L.demo&&mode=='L'||!e.isPrimary)return;const P=O();cv.setPointerCapture(e.pointerId);const p=at(e,cv);
 if(stp()==1){let i=0,b=1e9;P.q.forEach((q,j)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<b){b=d;i=j}});drag={i,o:[P.q[i][0]-p[0],P.q[i][1]-p[1]]}}
 else live={t:tool,w:+$('bw').value*P.w/1000,p:[p.map(Math.round)]};draw()};
cv.onpointermove=e=>{const p=at(e,cv),P=O();if(drag)P.q[drag.i]=[Math.max(0,Math.min(P.w,p[0]+drag.o[0])),Math.max(0,Math.min(P.h,p[1]+drag.o[1]))];else if(live){const l=live.p.at(-1);if(Math.hypot(l[0]-p[0],l[1]-p[1])>4)live.p.push(p.map(Math.round))}else return;soon(draw)};
cv.onpointerup=cv.onpointercancel=e=>{if(!drag&&!live)return;if(live&&e.type=='pointerup'&&(live.t!='lasso'||live.p.length>3))P.ops.push(live);live=drag=null;if(mode=='F')all()};
let rd=null;
const clampS=()=>{S.bx=Math.max(-470,Math.min(470,S.bx));S.by=Math.max(100,Math.min(740,S.by));S.gx=Math.max(-150,Math.min(150,S.gx));S.gy=Math.max(10,Math.min(330,S.gy,S.by-80))};
rk.style.touchAction='none';
rk.onpointerdown=e=>{if(!e.isPrimary)return;rk.setPointerCapture(e.pointerId);const p=at(e,rk),x=p[0]-500,y=p[1]-90,b=Math.hypot(x-S.bx,y-S.by)<Math.hypot(x-S.gx,y-S.gy);rd={b,o:b?[S.bx-x,S.by-y]:[S.gx-x,S.gy-y]}};
rk.onpointermove=e=>{if(!rd)return;const p=at(e,rk),x=Math.round(p[0]-500+rd.o[0]),y=Math.round(p[1]-90+rd.o[1]);if(rd.b){S.bx=x;S.by=y}else{S.gx=x;S.gy=y}clampS();soon(all)};
rk.onpointerup=rk.onpointercancel=()=>rd=null;

const PRE=[['Keskeltä',0,650],['Vasen siipi',-330,420],['Oikea siipi',330,420],['Läheltä',60,260],['Jyrkkä kulma',-300,130]];
$('pre').innerHTML=PRE.map(p=>`<button>${p[0]}</button>`).join('');$('st').innerHTML=Object.entries(ST).map(([k,v])=>`<button data-k="${k}">${v[0]}</button>`).join('');
$('pre').onclick=e=>{const i=[...$('pre').children].indexOf(e.target);if(i<0)return;S.bx=PRE[i][1];S.by=PRE[i][2];clampS();all()};
$('st').onclick=e=>{if(e.target.dataset.k){S.st=e.target.dataset.k;all()}};
$('ht').oninput=e=>{S.ht=+e.target.value;all()};$('dp').oninput=e=>{S.gy=+e.target.value;clampS();all()};
$('au').onchange=e=>{S.au=e.target.checked;all()};$('flip').onclick=()=>{S.fl=!S.fl;all()};$('best').onclick=()=>{S.gx=bestX().x;all()};
$('tL').onclick=()=>{mode='L';all();loop()};$('tF').onclick=()=>{mode='F';all()};$('tS').onclick=()=>{mode='S';all()};
document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{step=+b.dataset.s;all();if(step==2&&!P.ops.length&&!P.demo)autoFoto()});document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{tool=b.dataset.t;ui()});
$('auto').onclick=()=>autoFoto();
$('undo').onclick=()=>{P.ops.pop();all()};$('clr').onclick=()=>{if(P.ops.length){P.ops.push({clear:1,p:[]});all()}};
$('bw').oninput=e=>$('bwo').textContent=e.target.value;

/* ---- tallennus ---- */
const KEY='mv-tilat-1';try{const d=JSON.parse(localStorage.getItem(KEY));if(d){saved=d.saved||[];base=d.base}}catch{}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify({saved,base}));return true}catch{return false}};
function finalCanvas(){const s=step;if(mode=='F')step=3;draw();const t=mkc(cv.width,cv.height);t.getContext('2d').drawImage(cv,0,0);step=s;draw();return t}
$('save').onclick=()=>{if(!A)return;const f=finalCanvas(),k=360/f.width,t=mkc(360,Math.round(f.height*k));t.getContext('2d').drawImage(f,0,0,t.width,t.height);const n=new Date,z=v=>String(v).padStart(2,'0');
 const pr=PRE.find(p=>p[1]==S.bx&&p[2]==S.by);
 const lv=mode=='L',pd=lv?{src:L.demo?null:fr.toDataURL('image/jpeg',.75),w:L.w,h:L.h,q:L.q,ops:L.demo?[]:[autoOp(L.mask,L.box)],demo:L.demo}:P;
 saved.unshift({id:+n,k:mode=='S'?'S':'F',name:mode=='S'?`${pr?pr[0]:'Pallo '+m1(Math.hypot(S.bx,S.by))}, ulkona ${m1(S.gy)}`:`${lv?'Live':'Kuva'} ${n.getDate()}.${n.getMonth()+1}. klo ${n.getHours()}.${z(n.getMinutes())}`,total:A.total,th:t.toDataURL('image/jpeg',.75),d:mode=='S'?{...S}:{src:pd.src,w:pd.w,h:pd.h,q:pd.q,ops:pd.ops,demo:pd.demo}});
 if(!store()){saved.shift();$('msg').textContent='Tallennus ei onnistunut: selaimen tila on täynnä tai estetty. Poista vanhoja tilanteita.'}else $('msg').textContent='Tallennettu alle listaan.';list();texts()};
function list(){$('empty').hidden=!!saved.length;$('list').replaceChildren(...saved.map(s=>{const d=document.createElement('div');d.className='it';d.innerHTML='<img alt=""><div><input aria-label="Tilanteen nimi" maxlength="60"><strong></strong><span class="row"><button>Avaa</button><button></button><button>Poista</button></span></div>';
 d.querySelector('img').src=s.th;const i=d.querySelector('input'),[a,b,x]=d.querySelectorAll('button');i.value=s.name;i.onchange=()=>{s.name=i.value.trim()||s.name;store();texts()};d.querySelector('strong').textContent=fmt(s.total)+' vapaana';
 b.textContent=base==s.id?'Vertailukohta':'Vertaa tähän';b.className=base==s.id?'on':'';b.onclick=()=>{base=base==s.id?null:s.id;store();list();texts();$('msg').textContent=base?'Vertailukohta valittu.':''};
 a.onclick=async()=>{if(s.k=='S'){S={...s.d};mode='S'}else{const o=JSON.parse(JSON.stringify(s.d));if(o.src)o.img=await loadImg(o.src);else{demo();o.img=P.img}P=o;mode='F';step=3}all();scrollTo({top:0})};
 x.onclick=()=>{const at=saved.indexOf(s),wb=base==s.id;saved.splice(at,1);if(wb)base=null;store();list();texts();const p=document.createElement('p'),u=document.createElement('button');p.style.gridColumn='1/-1';p.append('Tilanne poistettu. ',u);u.textContent='Kumoa';u.onclick=()=>{saved.splice(at,0,s);if(wb)base=s.id;store();list();texts()};$('list').prepend(p)};return d}))}
/* ---- tunnistus: MediaPipe, ajetaan selaimessa ---- */
const js=u=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=u;e.onload=ok;e.onerror=no;document.head.append(e)});
const WASM='selfie_segmentation_solution_simd_wasm_bin.wasm';let segP=null,segOut=null;
function seg(say){return segP||=(async()=>{const bytes={},f0=window.fetch.bind(window),abs=new URL('seg/',document.baseURI).href;
  await Promise.all([js('seg/model.js'),js('seg/selfie_segmentation.js')]);
  for(const k in SEGDATA)bytes[k]=Uint8Array.from(atob(SEGDATA[k]),c=>c.charCodeAt(0));
  const rs=await f0('seg/'+WASM);if(!rs.ok)throw Error('wasm '+rs.status);const rd=rs.body.getReader(),parts=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;say?.(Math.min(99,Math.round(n/5694839*100)))}
  bytes[WASM]=new Uint8Array(await new Blob(parts).arrayBuffer());
  window.fetch=(u,o)=>{const k=String(u?.url||u).split('/').pop();return bytes[k]?Promise.resolve(new Response(bytes[k],{headers:{'Content-Type':k.endsWith('wasm')?'application/wasm':'application/octet-stream'}})):f0(u,o)};
  const s=new SelfieSegmentation({locateFile:f=>abs+f});s.setOptions({modelSelection:0});s.onResults(r=>{segOut=r.segmentationMask});await s.initialize();return s})().catch(e=>{segP=null;throw e})}
const sc=mkc(256,256),sx=sc.getContext('2d'),so=mkc(256,256),sq=so.getContext('2d',{willReadFrequently:true});
const cropBox=q=>{const X=q.map(p=>p[0]),Y=q.map(p=>p[1]),a=Math.min(...X),b=Math.max(...X),t=Math.min(...Y),u=Math.max(...Y),s=Math.max((b-a)*1.15,(u-t)*1.45);return[(a+b-s)/2,u+(u-t)*.1-s,s]};
/* palauttaa 256x256 varmuudet 0..255 rajatusta alueesta */
async function segment(img,b){const s=await seg();sx.fillStyle='#777';sx.fillRect(0,0,256,256);sx.drawImage(img,b[0],b[1],b[2],b[2],0,0,256,256);await s.send({image:sc});sq.clearRect(0,0,256,256);sq.drawImage(segOut,0,0,256,256);const d=sq.getImageData(0,0,256,256).data,o=new Uint8Array(65536);for(let i=0;i<65536;i++)o[i]=d[i*4+3];return o}
const thr=()=>255*(1-$('th').value/100);
const maskHit=(m,b,t)=>(x,y)=>{const u=(x-b[0])/b[2]*256-.5,v=(y-b[1])/b[2]*256-.5,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>254||j>254)return false;const f=u-i,g=v-j,k=j*256+i;return(m[k]*(1-f)+m[k+1]*f)*(1-g)+(m[k+256]*(1-f)+m[k+257]*f)*g>t};
function autoOp(m,b){const r=[],t=thr();for(let y=0;y<256;y++)for(let x=0;x<256;x++)if(m[y*256+x]>t){let j=x;while(j<256&&m[y*256+j]>t)j++;r.push(y,x,j);x=j}return{t:'auto',b:b.map(Math.round),r,p:[]}}
async function autoFoto(){const p=P,h=$('hint');h.textContent='Tunnistan maalivahtia…';try{await seg(n=>h.textContent=`Ladataan tunnistusta ${n} %`);const b=cropBox(p.q),m=await busy(()=>segment(p.img,b)),o=autoOp(m,b);if(p!==P)return;if(o.r.length)p.ops.push(o);all();if(!o.r.length)h.textContent='Maalivahtia ei löytynyt automaattisesti. Rajaa hänet sormella.'}catch{h.textContent='Automaattinen tunnistus ei käynnistynyt. Rajaa maalivahti sormella.'}}
let q0=Promise.resolve();const busy=f=>{const p=q0.then(f);q0=p.catch(()=>{});return p};

/* ---- live ---- */
const fr=mkc(1000,750),fx=fr.getContext('2d',{willReadFrequently:true}),vd=document.createElement('video');vd.muted=vd.playsInline=vd.loop=true;vd.setAttribute('playsinline','');vd.setAttribute('muted','');
const L={demo:true,step:3,q:[],w:1000,h:750,img:fr,res:null,mask:null,box:null,pz:false,file:false,hist:[],run:0,lost:0,note:''};
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;let DS={bx:-120,by:520,gx:-14,gy:95,ht:165,st:'perus',sd:1};
function demoStep(){const t=still?0:performance.now()/1000;DS={...DS,bx:-120+170*Math.sin(t*.5),gx:-22+34*Math.sin(t*.5-.35)+4,gy:95+30*Math.sin(t*.37),st:'perus'};A=simA(DS,2)}
function demoFrame(){if(A)scene(DS)}
const grab=()=>{const w=vd.videoWidth,h=vd.videoHeight;if(!w)return false;const k=Math.min(1,960/Math.max(w,h)),W2=Math.round(w*k),H2=Math.round(h*k);if(fr.width!=W2||fr.height!=H2){const sw=W2/L.w,sh=H2/L.h;fr.width=L.w=W2;fr.height=L.h=H2;if(L.q.length)L.q=L.q.map(p=>[p[0]*sw,p[1]*sh]);trk=null}fx.drawImage(vd,0,0,W2,H2);return true};
/* kulmien seuranta: jokaisen kulman ympäristöä verrataan alkuperäiseen */
let trk=null;const tc=mkc(320,240),tx=tc.getContext('2d',{willReadFrequently:true});
function gray(){const w=320,h=Math.round(320*L.h/L.w);if(tc.height!=h)tc.height=h;tx.drawImage(fr,0,0,w,h);const d=tx.getImageData(0,0,w,h).data,g=new Float32Array(w*h);for(let i=0;i<g.length;i++)g[i]=d[i*4]*.5+d[i*4+1]*.4+d[i*4+2]*.1;return{g,w,h}}
const patch=(I,x,y)=>{if(x<12||y<12||x>=I.w-12||y>=I.h-12)return null;const o=new Float32Array(169);let s=0,n=0;for(let j=-12;j<=12;j+=2)for(let i=-12;i<=12;i+=2){const v=I.g[(y+j)*I.w+x+i];o[n++]=v;s+=v}s/=169;let e=0;for(let i=0;i<169;i++){o[i]-=s;e+=o[i]*o[i]}e=Math.sqrt(e);if(e<40)return null;for(let i=0;i<169;i++)o[i]/=e;return o};
function track(){const I=gray(),k=I.w/L.w;if(!trk){trk={t:L.q.map(p=>patch(I,Math.round(p[0]*k),Math.round(p[1]*k)))};L.lost=0;return}
 const D=L.q.map((p,n)=>{const T=trk.t[n],X=Math.round(p[0]*k),Y=Math.round(p[1]*k);if(!T)return null;let b=.8,o=null;for(let y=-8;y<=8;y++)for(let x=-8;x<=8;x++){const c=patch(I,X+x,Y+y);if(!c)continue;let s=0;for(let i=0;i<169;i++)s+=c[i]*T[i];s-=(x*x+y*y)*.0004;if(s>b){b=s;o=[(x+X)/k-p[0],(y+Y)/k-p[1]]}}return o});
 const ok=D.filter(Boolean);if(!ok.length){L.lost++;return}L.lost=0;const md=i=>ok.map(d=>d[i]).sort((a,b)=>a-b)[ok.length>>1],mm=[md(0),md(1)],lim=5/k;
 L.q=L.q.map((p,n)=>{const d=D[n]&&Math.hypot(D[n][0]-mm[0],D[n][1]-mm[1])<lim?D[n]:mm;return Math.hypot(...d)<1.2/k?p:[p[0]+d[0]*.8,p[1]+d[1]*.8]})}
let lt=0;
async function measure(run){if($('trk').checked)track();const b=cropBox(L.q),q=L.q,m=await busy(()=>segment(fr,b));if(run!=L.run||L.demo)return false;
 if(L.mask&&L.mask.length==m.length&&!L.file)for(let i=0;i<m.length;i++)m[i]=m[i]*.7+L.mask[i]*.3;L.mask=m;L.box=b;again(q);
 const t=performance.now();L.hist.push([t,A?A.total:L.res.total]);while(L.hist.length&&t-L.hist[0][0]>30000)L.hist.shift();return true}
function again(q=L.q){if(!L.mask)return;L.res=analyze(cells(q,maskHit(L.mask,L.box,thr())),quadCos(q));if(mode=='L'&&L.step==3)A=L.res}
let looping=false;
async function loop(){if(looping)return;looping=true;let err=0;while(mode=='L'){
  if(document.hidden)await new Promise(r=>setTimeout(r,300));else await new Promise(requestAnimationFrame);
  if(L.demo){if(still)break;demoStep();demoFrame();const t=performance.now();if(t-lt>200){lt=t;texts()}await new Promise(r=>setTimeout(r,60));continue}
  if(L.pz||vd.readyState<2)continue;const seekNow=L.file&&document.activeElement!=$('sk');
  if(L.step==1){if(!drag||!L.file)grab();draw();continue}
  if(!grab())continue;try{if(await measure(L.run)&&mode=='L'&&L.step==3){draw();const t=performance.now();if(t-lt>200){lt=t;texts();hist();if(seekNow){$('sk').value=vd.currentTime/vd.duration*1000;$('sko').textContent=vd.currentTime.toFixed(1).replace('.',',')+' s'}lui()}}err=0}
  catch(e){if(++err>2){L.step=1;L.note='Tunnistus keskeytyi. Kokeile aloittaa mittaus uudelleen.';all()}}
 }looping=false}
function hist(){const h=$('hc'),x=h.getContext('2d'),w=h.width,H=h.height,a=L.hist;x.clearRect(0,0,w,H);x.font='600 22px Barlow,sans-serif';x.fillStyle='#c9d8f3';x.textAlign='left';for(const p of[0,50,100]){const y=H-20-(H-40)*p/100;x.fillRect(62,y,w-62,1);x.fillText(p+' %',4,y+7)}if(a.length<2)return;const t=a.at(-1)[0];x.beginPath();a.forEach((p,i)=>{const X=w-8-(t-p[0])/30000*(w-78),Y=H-20-(H-40)*p[1]/100;i?x.lineTo(X,Y):x.moveTo(X,Y)});x.strokeStyle='#ff7a1a';x.lineWidth=5;x.lineJoin='round';x.stroke();
 const v=a.map(p=>p[1]);$('ht2').textContent=`Pienin ${fmt(Math.min(...v))}, keskiarvo ${fmt(v.reduce((s,n)=>s+n,0)/v.length)}, suurin ${fmt(Math.max(...v))}`}
function lui(){const d=L.demo,run=L.step==3;$('lc').hidden=d;$('lo').hidden=d||!run;$('hs').hidden=d||!run;$('skl').hidden=d||!L.file;$('lrun').hidden=run;$('lpz').hidden=!run;$('lco').hidden=!run;$('lpz').textContent=L.pz?'Jatka':'Pysäytä';$('go').hidden=!d&&!L.file;
 const t=L.note||(d?'Piirretty esimerkki. Käynnistä kamera, niin sama näkyy oikeasta maalivahdista livenä.':!run?'Raahaa ympyrät maalin sisäkulmiin ja paina Aloita mittaus.':L.lost>15?'Maalin kulmat ovat hukassa. Paina Kulmat ja aseta ne uudelleen.':'Oranssi on avoinna, sininen on peitossa.');if($('lh').textContent!=t)$('lh').textContent=t}
function stop(){L.run++;vd.pause();vd.srcObject?.getTracks().forEach(t=>t.stop());vd.srcObject=null;if(vd.src){URL.revokeObjectURL(vd.src);vd.removeAttribute('src')}Object.assign(L,{demo:true,step:3,res:null,mask:null,pz:false,file:false,hist:[],note:''});trk=null}
async function begin(file){await vd.play();for(let i=0;i<100&&!vd.videoWidth;i++)await new Promise(r=>setTimeout(r,50));L.q=[];grab();const w=L.w,h=L.h,gw=Math.min(w*.6,h*.6*W/Hh),gh=gw*Hh/W,x=(w-gw)/2,y=(h-gh)/2;Object.assign(L,{demo:false,file,step:1,res:null,mask:null,q:[[x,y],[x+gw,y],[x+gw,y+gh],[x,y+gh]]});$('noc').hidden=true;all();loop();seg().catch(()=>{})}
$('go').onclick=async()=>{stop();try{if(!navigator.mediaDevices?.getUserMedia)throw{name:'None'};const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});vd.srcObject=s;s.getVideoTracks()[0].onended=()=>{if(!L.demo&&!L.file){stop();L.note='Kamera sammui. Käynnistä se uudelleen.';all()}};await begin(false)}
 catch(e){stop();L.note=e?.name=='NotFoundError'?'Kameraa ei löytynyt tästä laitteesta.':'Kamera ei ole käytettävissä tässä näkymässä. Avaa sivu puhelimen selaimessa https-osoitteesta ja salli kamera, tai kuvaa video ja avaa se tähän.';$('noc').hidden=false;all()}};
$('vid').onchange=$('vcam').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;stop();vd.src=URL.createObjectURL(f);try{await begin(true)}catch{stop();L.note='Videota ei voitu avata. Kokeile MP4-videota.';all()}};
$('lrun').onclick=async()=>{const b=$('lrun');b.disabled=true;try{await seg(n=>{L.note=`Ladataan tunnistusta ${n} %`;lui()});L.note='';trk=null;L.hist=[];L.mask=L.res=null;L.pz=false;L.step=3;L.run++;if(L.file)vd.play();all();loop()}catch{L.note='Tunnistus ei käynnistynyt tällä selaimella. Päivitä selain tai käytä Kuva-välilehteä ja rajaa vahti käsin.';lui()}b.disabled=false};
$('lpz').onclick=()=>{L.pz=!L.pz;L.pz?vd.pause():vd.play();texts();lui()};
$('lco').onclick=()=>{L.step=1;L.pz=false;L.run++;L.res=null;if(!L.file)vd.play();all()};
$('lend').onclick=()=>{stop();all();loop()};
$('sk').oninput=e=>{L.hist=[];vd.currentTime=e.target.value/1000*(vd.duration||0);$('sko').textContent=vd.currentTime.toFixed(1).replace('.',',')+' s'};
vd.onseeked=async()=>{if(L.file&&(L.pz||L.step==1)&&grab()){if(L.step==3){trk=null;await measure(L.run).catch(()=>{})}draw();texts()}};
$('th').oninput=e=>{$('tho').textContent=e.target.value;if(L.pz){again();draw();texts()}};
$('cp').onclick=()=>navigator.clipboard.writeText(location.href).then(()=>$('cp').textContent='Linkki kopioitu').catch(()=>{$('cp').textContent='Kopiointi ei onnistunut'});
addEventListener('pagehide',()=>vd.srcObject?.getTracks().forEach(t=>t.stop()));

const cl=window.claude;
/* Omalla palvelimella kuva ladataan tavallisena latauslinkkinä */
const saveFile={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}};
(cl?.use?cl.use('downloads'):Promise.resolve(saveFile)).then(d=>{if(!d)return;$('dl').hidden=false;$('dl').onclick=()=>finalCanvas().toBlob(async b=>{try{await d.save({filename:'maalivahdin-tilat.png',data:b});$('msg').textContent='Kuva ladattu.'}catch{$('msg').textContent='Kuvaa ei tallennettu.'}},'image/png')}).catch(()=>{});
demo();
async function start(d){if(d?.S){S=d.S;mode=d.mode||'L';step=d.step||3;if(d.P?.src){P={...d.P,img:await loadImg(d.P.src)}}}all();list();loop()}
cl?.hot?.snapshot?.(()=>({S,mode,step,P:{...P,img:null}}));
cl?.hot?.ready?cl.hot.ready(start):start(cl?.hot?.data);
document.fonts?.ready.then(()=>A&&draw());
}
