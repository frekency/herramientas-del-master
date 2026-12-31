window.MapaVivo=(()=>{
/* Lo que se mueve en un mapa: los objetos con vida (el fuego, los árboles, el agua, los círculos mágicos) y los efectos puestos en casillas (arden, hay humo, hielo…). Se dibuja en un <canvas>, a unos
   12 fotogramas por segundo: parece animación dibujada y no carga el equipo. Lo usan la sección «Mapas», el tablero y la página de la mesa (desktop/mesa.html), que lo carga suelto: solo necesita
   ObjetosMapa (js/combate/objetos-mapa-core.js), ni Plano ni el `state`. Todo va en CASILLAS desde la esquina de A1.

   La escena (Plano.vivo la prepara): {est: 'tinta' | 'color' | 'pintado', q: 1 si va quieta, ob: [[k, x, y, t, g, a, off]…], fx: [[k, [x, y, x, y…], color]…]}
     ob: todos los objetos menos los rótulos, en su orden; a, su opacidad; off:1, un fuego apagado · fx: cada zona, con sus casillas seguidas
   MapaVivo.pinta(g, escena, seg, {ve}) dibuja un fotograma en un contexto 2D ya escalado a casillas · crea(canvas, {quieto}) → {pon(escena, {w, h, x, y, max}), fin()}, el que se repinta solo
   MapaVivo.late(el, fn(seg)) llama a fn en cada fotograma mientras `el` siga en la página y a la vista; vale para que las luces parpadeen: brillo(semilla, seg)
   Con «menos movimiento» en el sistema, un solo fotograma. La hora es la misma para todos: al rehacer la escena, la animación sigue por donde iba */
const O=window.ObjetosMapa,T=Math.PI*2,FPS=12;
/* n, nombre · c, su color (el borde de la zona y el icono) · i, su icono en un cuadro de 1×1 · luz: alumbra */
const EFECTOS=[
  {id:'fuego',n:'Fuego',c:'#e8662a',luz:true,i:'<path fill="#e8662a" d="M0-.36C.2-.14.28 0 .24.16A.25.25 0 0 1-.24.16C-.26 0-.14-.06-.12-.2C-.04-.14 0-.2 0-.36Z"/><path fill="#ffd36b" d="M0-.02C.1.08.14.14.12.22A.12.12 0 0 1-.12.22C-.13.12-.04.1 0-.02Z"/>'},
  {id:'humo',n:'Humo o niebla',c:'#8d949b',i:'<path fill="#aeb4ba" d="M-.26.2A.15.15 0 0 1-.24-.08A.2.2 0 0 1 .12-.18A.18.18 0 0 1 .28.2Z"/>'},
  {id:'veneno',n:'Nube venenosa',c:'#6f9a3a',i:'<path fill="#8db54f" d="M-.26.12A.15.15 0 0 1-.24-.14A.2.2 0 0 1 .12-.24A.18.18 0 0 1 .28.12Z"/><g fill="#4f7426"><circle cx="-.14" cy="-.02" r=".05"/><circle cx=".1" cy="-.06" r=".04"/><circle cx="0" cy=".26" r=".05"/></g>'},
  {id:'acido',n:'Ácido',c:'#9bb01e',i:'<path fill="#b7cc35" d="M-.32.02Q-.16-.18.04-.1T.34.06Q.32.26.04.28T-.32.02Z"/><g fill="none" stroke="#6c7d0f" stroke-width=".04"><circle cx="-.1" cy=".06" r=".07"/><circle cx=".14" cy="-.22" r=".05"/></g>'},
  {id:'inunda',n:'Agua',c:'#3f86ad',i:'<path fill="none" stroke="#3f86ad" stroke-width=".07" stroke-linecap="round" d="M-.3-.14q.1-.12.2 0t.2 0t.2 0M-.3.04q.1-.12.2 0t.2 0t.2 0M-.3.22q.1-.12.2 0t.2 0t.2 0"/>'},
  {id:'hielo',n:'Hielo',c:'#5fa9c9',i:'<path fill="none" stroke="#5fa9c9" stroke-width=".06" stroke-linecap="round" d="M0-.32V.32M-.28-.16L.28.16M.28-.16L-.28.16M-.08-.26L0-.18L.08-.26M-.08.26L0 .18L.08.26"/>'},
  {id:'rayos',n:'Electricidad',c:'#7a5fd0',i:'<path fill="#8d72e6" d="M.08-.36L-.2.06H-.02L-.1.36L.22-.1H.02Z"/>'},
  {id:'tela',n:'Telarañas',c:'#9a948a',i:'<path fill="none" stroke="#8a8479" stroke-width=".035" d="M0-.34V.34M-.34 0H.34M-.24-.24L.24.24M.24-.24L-.24.24M0-.2L.13-.13L.2 0L.13.13L0 .2L-.13.13L-.2 0L-.13-.13Z"/>'},
  {id:'zona',n:'Zona marcada',c:'#c0392b',i:'<path fill="none" stroke="#c0392b" stroke-width=".06" stroke-dasharray=".12 .07" d="M-.28-.28H.28V.28H-.28Z"/>'}];
const efecto=k=>EFECTOS.find(e=>e.id===k)||null;
/* ---------- los objetos con vida ---------- */
const HOJAS={arbol:1,arbusto:.8},AGUAS={agua:.3,estanque:.34,fuente:.27},MAGIA={circulo:'rgb(150 110 255/',pentaculo:'rgb(226 74 58/',triangulo:'rgb(96 170 255/'},LLAMAS=new Map();
// las llamas de un objeto, [x, y, tamaño] cada una (ObjetosMapa las marca al dibujarlas)
const llamas=k=>{let L=LLAMAS.get(k);if(!L){const e=O.elemento(k);LLAMAS.set(k,L=e?e.d.flatMap(([c,...F])=>c==='o'?F.map(f=>f.ll).filter(Boolean):[]):[]);}return L;};
const vive=k=>llamas(k).length>0||k in HOJAS||k in AGUAS||k in MAGIA||k==='noria';
/* ---------- azar y vaivén ---------- */
// un número fijo, 0 a 1, para cada casilla y cada cosa suya
const az=(a,b=0,c=0)=>{let h=Math.imul(Math.round(a*97)^0x9e3779b9,374761393)^Math.imul(Math.round(b*89)+7,668265263)^Math.imul(c+1,2246822519);h=Math.imul(h^h>>>13,1274126177);h^=h>>>16;return (h>>>0)/4294967296;};
// un vaivén suave que no se repite a simple vista, -1 a 1
const vai=(s,t)=>(Math.sin(t*2.1+s*37)+Math.sin(t*3.7+s*71)*.7+Math.sin(t*6.3+s*13)*.5)/2.2;
// cuánto alumbra una llama en este instante, .72 a 1
const brillo=(s,t)=>Math.max(.72,Math.min(1,.88+.11*vai(s,t*1.5)+.05*Math.sin(t*17+s*53)));
/* ---------- los dibujos fijos, como estampas: uno por objeto, tema, capas y tamaño ---------- */
const CAJA=1.24,ESTAMPAS=new Map();let alCargar=()=>{};
function estampa(k,est,px,capas){
  px=Math.min(1024,2**Math.ceil(Math.log2(Math.max(32,px))));const id=[k,est,px,capas].join();let e=ESTAMPAS.get(id);
  if(!e){
    if(ESTAMPAS.size>400)ESTAMPAS.clear();ESTAMPAS.set(id,e={cv:null});const im=new Image();
    im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=px;c.getContext('2d').drawImage(im,0,0,px,px);e.cv=c;alCargar();};
    im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="${-CAJA/2} ${-CAJA/2} ${CAJA} ${CAJA}"><style>${O.CSS}</style><g class="ob-${est}">${O.dibujo(k,est,capas)}</g></svg>`);}
  return e.cv;
}
const pon=(g,k,est,px,capas)=>{const c=estampa(k,est,px,capas);if(c)g.drawImage(c,-CAJA/2,-CAJA/2,CAJA,CAJA);};
/* ---------- el fuego ---------- */
const FUEGO={color:{b:'#3a1206',C:['#e2571e','#f79a2e','#ffe08a'],s:'#ffb84d'},tinta:{b:'#22313d',C:['#efa069','#f7cf94','#fdf6e0'],s:'#c8602c'}};FUEGO.pintado=FUEGO.color;
// una lengua de fuego con la base en (x, y), ancho w y alto h; la punta se va `d` a un lado
const lengua=(g,x,y,w,h,d)=>{g.moveTo(x,y);g.bezierCurveTo(x+w*1.1,y,x+w*.95,y-h*.42,x+w*.42+d*.4,y-h*.62);g.quadraticCurveTo(x+w*.2+d*.7,y-h*.8,x+d,y-h);g.quadraticCurveTo(x-w*.12+d*.5,y-h*.72,x-w*.5+d*.3,y-h*.52);g.bezierCurveTo(x-w*1.02,y-h*.3,x-w*1.05,y,x,y);};
function llama(g,x,y,k,s,t,est){
  const F=FUEGO[est]||FUEGO.tinta,v=vai(s,t*2.2),h=k*(.44+.09*vai(s+.3,t*2.8)),d=k*.1*v,y0=y+k*.17,l1=.5+.5*Math.sin(t*5.1+s*40),l2=.5+.5*Math.sin(t*4.3+s*90);
  g.beginPath();lengua(g,x-k*.075,y0,k*.085,h*(.4+.35*l1),-k*.05+d*.6);lengua(g,x+k*.08,y0,k*.08,h*(.4+.35*l2),k*.05+d*.6);lengua(g,x,y0+k*.01,k*.13,h,d);
  g.lineWidth=Math.max(.022,.05*k);g.strokeStyle=F.b;g.stroke();g.fillStyle=F.C[0];g.fill();
  g.beginPath();lengua(g,x+d*.1,y0-k*.012,k*.085,h*.66,d*.7);g.fillStyle=F.C[1];g.fill();
  g.beginPath();lengua(g,x+d*.1,y0-k*.02,k*.045,h*.36,d*.45);g.fillStyle=F.C[2];g.fill();
}
function chispas(g,x,y,k,s,t,est,n=2){
  g.fillStyle=(FUEGO[est]||FUEGO.tinta).s;for(let i=0;i<n;i++){const v=.55+.3*az(s,i),q=(t*v+az(s,i,3))%1,c=Math.floor(t*v+az(s,i,3)),r=.02*k*(1.2-q);
    g.beginPath();g.arc(x+k*(.22*(az(s,i,c+9)-.5)+.06*Math.sin(q*7+i)),y-k*(.1+q*.55),r,0,T);g.fill();}
}
function halo(g,x,y,r,col,a){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgb(${col}/${a})`);q.addColorStop(1,`rgb(${col}/0)`);g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,T);g.fill();}
/* ---------- un objeto ---------- */
function objeto(g,[k,x,y,t,gi,a,off],est,s,u){
  const L=llamas(k),px=t*u*CAJA,sem=az(x,y);g.save();g.translate(x,y);g.globalAlpha=a??1;const gira=()=>{if(gi)g.rotate(gi*Math.PI/180);g.scale(t,t);};
  if(L.length){
    g.save();gira();pon(g,k,est,px,'-o');g.restore();if(off){g.restore();return;}
    const A=(gi||0)*Math.PI/180,c=Math.cos(A),n=Math.sin(A);
    for(const [i,[lx,ly,lk]] of L.entries()){const X=(lx*c-ly*n)*t,Y=(lx*n+ly*c)*t,z=sem+i*.37;halo(g,X,Y,lk*t*.5,'255 150 50',.4*brillo(z,s));llama(g,X,Y,lk*t,z,s,est);chispas(g,X,Y,lk*t,z,s,est);}   // aunque el objeto esté girado, las llamas suben
  }else if(k in HOJAS){
    // el viento cruza el mapa en rachas: los árboles de al lado se mecen casi a la vez. La sombra queda quieta y las ramas de dentro se mueven más que la copa
    const f=x*.35+y*.22,r=.55+.45*Math.sin(s*.5-f*.3),w=(Math.sin(s*1.5-f)+.35*Math.sin(s*3.3-f*1.7+sem*6))*r*HOJAS[k];
    if(est!=='color'){g.save();gira();pon(g,k,est,px,'+so');g.restore();}
    g.transform(1+.012*w,.008*w,.022*w,1-.01*w,.02*w*t,.01*w*t);g.rotate(.018*w);gira();pon(g,k,est,px,'-so,l,k');g.translate(.016*w,.008*w);g.rotate(.03*w);pon(g,k,est,px,'+l,k');
  }else if(k in AGUAS){
    gira();pon(g,k,est,px,'');const R=AGUAS[k];g.lineWidth=.016;
    for(let i=0;i<3;i++){const q=(s*.28+i/3+sem)%1,c=Math.floor(s*.28+i/3+sem),r=R*(.08+.5*q),X=R*.5*(az(c,i,1)-.5),Y=R*.5*(az(c,i,2)-.5);g.strokeStyle=est!=='tinta'?`rgb(236 248 255/${.85*(1-q)})`:`rgb(34 49 61/${.7*(1-q)})`;g.beginPath();g.ellipse(X,Y,r,r*.8,0,0,T);g.stroke();}
  }else if(k in MAGIA){
    const p=.5+.5*Math.sin(s*1.6+sem*6),c=MAGIA[k];gira();const q=g.createRadialGradient(0,0,.1,0,0,.6);q.addColorStop(0,c+(.04+.1*p)+')');q.addColorStop(.72,c+(.16+.24*p)+')');q.addColorStop(1,c+'0)');
    g.save();if(k==='circulo')g.rotate(s*.12);pon(g,k,est,px,'');g.restore();g.fillStyle=q;g.beginPath();g.arc(0,0,.6,0,T);g.fill();
  }else if(k==='noria'){if(est!=='color'){g.save();gira();pon(g,k,est,px,'+so');g.restore();}gira();g.rotate(s*.35);pon(g,k,est,px,'-so');}
  else{gira();pon(g,k,est,px,'');}
  g.restore();
}
/* ---------- las zonas ---------- */
/* de un grupo de casillas: {L: [[x, y]…], ex: su contorno justo, por la cuadrícula, su: el mismo, redondeado y con el borde irregular, caja}. Se guarda: solo se hace al cambiar la zona */
const ZONAS=new Map();
function zona(c){
  const id=c.join();let z=ZONAS.get(id);if(z)return z;
  const L=[],S=new Set();for(let i=0;i+1<c.length;i+=2){L.push([c[i],c[i+1]]);S.add(c[i]+','+c[i+1]);}
  const M=new Map(),lado=(a,b,x,y)=>{const k=a+','+b;if(M.has(k))M.get(k).push([x,y]);else M.set(k,[[x,y]]);},no=(x,y)=>!S.has(x+','+y);
  for(const [x,y] of L){if(no(x,y-1))lado(x,y,x+1,y);if(no(x+1,y))lado(x+1,y,x+1,y+1);if(no(x,y+1))lado(x+1,y+1,x,y+1);if(no(x-1,y))lado(x,y+1,x,y);}
  const ex=new Path2D(),su=new Path2D();
  for(const k of [...M.keys()])while(M.has(k)){
    const P=[k.split(',').map(Number)];let u=P[0],de=null;
    for(;;){const K=u.join(),F=M.get(K);if(!F)break;
      let i=0;if(F.length>1&&de)i=Math.max(0,F.findIndex(q=>(u[0]-de[0])*(q[1]-u[1])-(u[1]-de[1])*(q[0]-u[0])>0));   // dos casillas que solo se tocan por la esquina: cada una, su contorno
      const n=F.splice(i,1)[0];if(!F.length)M.delete(K);de=u;u=n;if(u[0]===P[0][0]&&u[1]===P[0][1])break;P.push(u);}
    P.forEach((q,i)=>i?ex.lineTo(...q):ex.moveTo(...q));ex.closePath();
    const Q=P.flatMap((q,i)=>{const w=P[(i+1)%P.length];return [q,[(q[0]+w[0])/2,(q[1]+w[1])/2]];}).map(([x,y],i)=>[x+(az(x,y,i%7)-.5)*.13,y+(az(y,x,i%5+9)-.5)*.13]),m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
    su.moveTo(...m(Q[Q.length-1],Q[0]));Q.forEach((q,i)=>su.quadraticCurveTo(...q,...m(q,Q[(i+1)%Q.length])));su.closePath();}
  const X=L.map(q=>q[0]),Y=L.map(q=>q[1]),mn=A=>A.reduce((a,b)=>Math.min(a,b),1e9),mx=A=>A.reduce((a,b)=>Math.max(a,b),-1e9);
  if(ZONAS.size>120)ZONAS.clear();ZONAS.set(id,z={L:L.sort((a,b)=>a[1]-b[1]||a[0]-b[0]),ex,su,caja:[mn(X),mn(Y),mx(X)+1,mx(Y)+1]});return z;
}
// el borde justo de las casillas afectadas: se distinguen aunque el dibujo se salga un poco
function borde(g,z,col,a=1){g.lineJoin='round';g.globalAlpha*=a;g.strokeStyle='rgb(20 14 8/.55)';g.lineWidth=.09;g.stroke(z.ex);g.strokeStyle=col;g.lineWidth=.05;g.stroke(z.ex);g.globalAlpha/=a;}
// dibuja aparte y lo pone de una vez con esa opacidad: las formas de una nube no se transparentan unas sobre otras
let aux=null;
function junto(g,z,u,a,f){
  const [x0,y0,x1,y1]=z.caja,m=.5,k=Math.min(u,1600/Math.max(x1-x0+1,y1-y0+1)),W=Math.ceil((x1-x0+2*m)*k),H=Math.ceil((y1-y0+2*m)*k);
  aux=aux||document.createElement('canvas');if(aux.width<W||aux.height<H){aux.width=Math.max(aux.width,W);aux.height=Math.max(aux.height,H);}
  const h=aux.getContext('2d');h.setTransform(1,0,0,1,0,0);h.clearRect(0,0,W,H);h.setTransform(k,0,0,k,(m-x0)*k,(m-y0)*k);f(h);
  g.save();g.globalAlpha*=a;g.drawImage(aux,0,0,W,H,x0-m,y0-m,W/k,H/k);g.restore();
}
const nube=(N,I,B,puntos)=>(g,z,t,est,u,V)=>{
  const P=[];for(const [x,y] of V)for(let i=0;i<4;i++){const s=az(x,y,i),w=t*(.35+.3*s)+s*T;P.push([x+(i%2?.72:.28)+(az(x,y,i+4)-.5)*.26+.1*Math.cos(w),y+(i>1?.72:.28)+(az(x,y,i+8)-.5)*.26+.08*Math.sin(w*1.3),.25+.1*az(x,y,i+12)+.03*Math.sin(w*1.7)]);}   // una por cuarto de casilla: no queda ninguna sin nube
  g.fillStyle=N[est];g.globalAlpha*=.35;g.fill(z.ex);g.globalAlpha/=.35;
  const C=(h,r,dx=0,dy=0)=>{h.beginPath();for(const [x,y,q] of P){h.moveTo(x+dx+q*r[0]+r[1],y+dy);h.arc(x+dx,y+dy,q*r[0]+r[1],0,T);}h.fill();};
  junto(g,z,u,.66,h=>{h.fillStyle=I[est];C(h,[1,.022]);h.fillStyle=N[est];C(h,[1,0]);h.fillStyle=B[est];C(h,[.62,0],-.05,-.06);if(puntos){h.fillStyle=I[est];for(const [x,y] of V)for(let i=0;i<2;i++){const q=(t*.35+az(x,y,i+20))%1;h.globalAlpha=1-q;h.beginPath();h.arc(x+.2+.6*az(x,y,i+22),y+.85-q*.75,.03+.02*az(x,y,i+24),0,T);h.fill();}}});
};
const charco=(g,z,F)=>{g.fillStyle=F;g.fill(z.su);};
/* cada efecto: (g, zona, segundos, tema, píxeles por casilla, sus casillas a la vista, color) */
const PINTA={
  fuego(g,z,t,est,u,V){
    g.fillStyle=est==='color'?'rgb(70 18 4/.42)':'rgb(58 44 38/.3)';g.fill(z.su);g.globalAlpha*=.5+.5*brillo(z.L.length,t);g.fillStyle='rgb(255 118 28/.2)';g.fill(z.ex);g.globalAlpha/=.5+.5*brillo(z.L.length,t);
    const n=z.L.length>260?1:z.L.length>110?2:3;for(const [x,y] of V)for(let i=0;i<n;i++){const s=az(x,y,i),X=x+(i+.5)/n+(az(x,y,i+3)-.5)*.16,Y=y+(n>1?[.42,.62,.86][(i+Math.floor(az(x,y)*3))%3]:.7);llama(g,X,Y-.08,1+.32*s+.12*vai(s,t),s,t,est);}
    for(const [x,y] of V)chispas(g,x+.5,y+.45,1,az(x,y,6),t,est,1);
  },
  humo:nube({color:'#9aa1a8',tinta:'#e3e6e6'},{color:'#5d646b',tinta:'#22313d'},{color:'#b9bfc4',tinta:'#f6f6f1'}),
  veneno:nube({color:'#86ad48',tinta:'#c3d29a'},{color:'#3f5c1e',tinta:'#2f4420'},{color:'#a9c96d',tinta:'#dbe5bd'},true),
  acido(g,z,t,est,u,V){
    const c=est==='color';charco(g,z,c?'rgb(176 200 40/.66)':'rgb(212 220 140/.7)');g.lineWidth=.025;
    for(const [x,y] of V)for(let i=0;i<3;i++){const v=.35+.3*az(x,y,i),q=(t*v+az(x,y,i+3))%1,n=Math.floor(t*v+az(x,y,i+3)),X=x+.15+.7*az(x,y,n+i*7),Y=y+.15+.7*az(y,x,n+i*7),r=.09*az(x,n,i)+.04;
      if(q<.82){g.fillStyle=c?'#d6e86a':'#f3f5d2';g.strokeStyle=c?'#5f6e0c':'#22313d';g.beginPath();g.arc(X,Y,r*q/.82,0,T);g.fill();g.stroke();}
      else{g.strokeStyle=c?`rgb(95 110 12/${(1-q)*5})`:`rgb(34 49 61/${(1-q)*5})`;g.beginPath();g.arc(X,Y,r*(1+(q-.82)*4),0,T);g.stroke();}}
  },
  inunda(g,z,t,est,u,V){
    const c=est==='color';charco(g,z,c?'rgb(70 140 178/.6)':'rgb(196 217 226/.68)');g.lineWidth=.03;g.lineCap='round';
    for(const [x,y] of V)for(let i=0;i<2;i++){const s=az(x,y,i),f=.5+.5*Math.sin(t*.9+s*T),X=x+.22+.3*az(x,y,i+3)+.08*Math.sin(t*.6+y+s*3),Y=y+.28+i*.42+.04*Math.sin(t*1.2+x);
      g.strokeStyle=c?`rgb(230 246 255/${.25+.6*f})`:`rgb(34 49 61/${.2+.5*f})`;g.beginPath();g.moveTo(X,Y);g.quadraticCurveTo(X+.08,Y-.08,X+.16,Y);g.quadraticCurveTo(X+.24,Y+.08,X+.32,Y);g.stroke();}
  },
  hielo(g,z,t,est,u,V){
    const c=est==='color';charco(g,z,c?'rgb(190 228 242/.68)':'rgb(232 242 246/.74)');g.lineWidth=.018;g.strokeStyle=c?'rgb(70 130 160/.75)':'rgb(34 49 61/.6)';g.beginPath();
    for(const [x,y] of V){const X=x+.3+.4*az(x,y,1),Y=y+.3+.4*az(x,y,2);for(let i=0;i<3;i++){const a=T*(i/3+az(x,y,i+3)*.25),r=.2+.24*az(x,y,i+6),b=a+(az(x,y,i+9)-.5);g.moveTo(X,Y);g.lineTo(X+r*.55*Math.cos(a),Y+r*.55*Math.sin(a));g.lineTo(X+r*Math.cos(b),Y+r*Math.sin(b));}}g.stroke();
    g.fillStyle=c?'#ffffff':'#22313d';for(const [x,y] of V){const q=(t*.32+az(x,y,12))%1,n=Math.floor(t*.32+az(x,y,12));if(q>.4)continue;const r=.13*Math.sin(q/.4*Math.PI),X=x+.15+.7*az(x,y,n+13),Y=y+.15+.7*az(y,x,n+13);
      g.beginPath();for(let i=0;i<8;i++){const a=T*i/8,d=i%2?r*.22:r;g.lineTo(X+d*Math.cos(a),Y+d*Math.sin(a));}g.closePath();g.fill();}
  },
  rayos(g,z,t,est,u,V){
    const c=est==='color';g.fillStyle=c?'rgb(120 100 220/.24)':'rgb(214 208 240/.45)';g.fill(z.ex);const n=Math.floor(t*5),m=Math.max(1,Math.ceil(V.length*.38));g.lineJoin='round';
    for(let i=0;i<m;i++){const [x,y]=V[Math.floor(az(n+i,i,3)*V.length)]||V[0],w=V.filter(q=>Math.abs(q[0]-x)<=2&&Math.abs(q[1]-y)<=2),[x2,y2]=w[Math.floor(az(i,n,5)*w.length)],a=[x+.15+.7*az(n,i,6),y+.15+.7*az(n,i,7)],b=[x2+.15+.7*az(n,i,8),y2+.15+.7*az(n,i,9)];
      g.beginPath();g.moveTo(...a);for(let k=1;k<6;k++){const q=k/6;g.lineTo(a[0]+(b[0]-a[0])*q+(az(n,i*9+k,1)-.5)*.3,a[1]+(b[1]-a[1])*q+(az(n,i*9+k,2)-.5)*.3);}g.lineTo(...b);
      g.strokeStyle=c?'rgb(116 88 226/.85)':'#22313d';g.lineWidth=.09;g.stroke();g.strokeStyle=c?'#f4f0ff':'#fdfbf3';g.lineWidth=.036;g.stroke();}
  },
  tela(g,z,t,est,u,V){
    g.fillStyle='rgb(240 238 230/.26)';g.fill(z.ex);const D=()=>{g.beginPath();for(const [x,y] of V){const X=x+.5+(az(x,y,1)-.5)*.3+.014*vai(az(x,y),t),Y=y+.5+(az(x,y,2)-.5)*.3+.014*vai(az(y,x),t),R=[];
      for(let i=0;i<8;i++){const a=T*i/8,q=i%2?.7:.5;R.push([x+.5+q*Math.cos(a),y+.5+q*Math.sin(a)]);g.moveTo(X,Y);g.lineTo(...R[i]);}
      for(const f of [.32,.62,.9])for(let i=0;i<8;i++){const p=R[i],q=R[(i+1)%8],A=[X+(p[0]-X)*f,Y+(p[1]-Y)*f],B=[X+(q[0]-X)*f,Y+(q[1]-Y)*f];g.moveTo(...A);g.quadraticCurveTo((A[0]+B[0])/2*.86+X*.14,(A[1]+B[1])/2*.86+Y*.14,...B);}}g.stroke();};
    g.strokeStyle='rgb(34 30 26/.5)';g.lineWidth=.042;D();g.strokeStyle='rgb(252 250 244/.95)';g.lineWidth=.02;D();
  },
  // solo dice qué casillas son, del color que tuviera la medición
  zona(g,z,t,est,u,V,col){
    g.save();g.clip(z.ex);g.globalAlpha*=.2+.06*Math.sin(t*2);g.fillStyle=col;g.fill(z.ex);g.globalAlpha*=2.4;g.strokeStyle=col;g.lineWidth=.07;const [x0,y0,x1,y1]=z.caja,h=y1-y0,d=(t*.18)%.5;
    g.beginPath();for(let x=x0-h-.5+d;x<x1+.5;x+=.5){g.moveTo(x,y1);g.lineTo(x+h,y0);}g.stroke();g.restore();
  }
};
/* ---------- un fotograma ---------- */
/* ve: [x0, y0, x1, y1], lo que está a la vista (casillas): lo de fuera no se dibuja. u: píxeles por casilla */
function pinta(g,v,t,{ve=null,u=64}={}){
  const est=v.est==='color'||v.est==='pintado'?v.est:'tinta',fx=est==='tinta'?est:'color',dentro=(x,y,r)=>!ve||x+r>ve[0]&&y+r>ve[1]&&x-r<ve[2]&&y-r<ve[3];
  for(const o of v.ob||[])if(dentro(o[1],o[2],o[3]))objeto(g,o,est,t,u);
  for(const [k,c,col] of v.fx||[]){const e=efecto(k);if(!e||!c.length)continue;const z=zona(c),V=ve?z.L.filter(([x,y])=>dentro(x+.5,y+.5,1.2)):z.L;if(!V.length)continue;
    g.save();PINTA[k](g,z,t,fx,u,V,col||e.c);g.restore();g.save();borde(g,z,col||e.c,.9);g.restore();}
}
const mueve=v=>!v.q&&((v.fx||[]).length>0||(v.ob||[]).some(o=>vive(o[0])));
/* ---------- el reloj, uno para todos ---------- */
const VIVOS=new Set(),menos=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion:reduce)'):{matches:false};let reloj=0;
const ahora=()=>performance.now()/1000;
function vuelta(){
  reloj=0;const t=ahora();
  for(const x of [...VIVOS]){if(x.el.isConnected)x.puesto=true;else if(x.puesto||t-x.t0>20){VIVOS.delete(x);continue;}
    if(document.hidden||!x.puesto)continue;const r=x.el.getBoundingClientRect();if(!r.width||r.right<0||r.bottom<0||r.left>innerWidth||r.top>innerHeight)continue;
    try{x.f(t,r);}catch(e){console.warn('mapa vivo',e);VIVOS.delete(x);}}
  marcha();
}
function marcha(){if(!reloj&&VIVOS.size&&!menos.matches)reloj=setTimeout(()=>requestAnimationFrame(vuelta),1000/FPS-8);}
if(menos.addEventListener)menos.addEventListener('change',marcha);
function late(el,f){const x={el,f,t0:ahora(),puesto:false};VIVOS.add(x);marcha();return ()=>VIVOS.delete(x);}
/* un lienzo que se repinta solo. pon(escena, {w, h: lo que mide en casillas; x, y: dónde cae A1 dentro de él; max: su lado mayor en píxeles}). quieto(): si no hay que animar */
const LIENZOS=new Set();alCargar=()=>{for(const l of [...LIENZOS]){if(!l.cv.isConnected&&ahora()-l.t0>20)LIENZOS.delete(l);else l.toca();}};
function crea(cv,{quieto=()=>false}={}){
  let v=null,o=null,para=null,pend=0;const g=cv.getContext('2d');
  const dibuja=(t,r)=>{
    if(!v)return;const u=cv.width/o.w,X=o.x||0,Y=o.y||0;let ve=null;
    if(r&&r.width){const k=o.w/r.width,q=o.h/r.height;ve=[Math.max(0,-r.left)*k-X-1,Math.max(0,-r.top)*q-Y-1,Math.min(r.width,innerWidth-r.left)*k-X+1,Math.min(r.height,innerHeight-r.top)*q-Y+1];}   // una casilla de más: la junta queda fuera de la vista
    g.setTransform(1,0,0,1,0,0);if(ve)g.clearRect((ve[0]+X)*u-2,(ve[1]+Y)*u-2,(ve[2]-ve[0])*u+4,(ve[3]-ve[1])*u+4);else g.clearRect(0,0,cv.width,cv.height);
    g.setTransform(u,0,0,cv.height/o.h,X*u,Y*u);g.globalAlpha=1;g.save();if(ve){g.beginPath();g.rect(ve[0],ve[1],ve[2]-ve[0],ve[3]-ve[1]);g.clip();}pinta(g,v,t,{ve,u});g.restore();};
  const parado=()=>menos.matches||quieto()||!mueve(v),l={cv,t0:ahora(),toca:()=>{if(!pend)pend=requestAnimationFrame(()=>{pend=0;if(v)dibuja(parado()?0:ahora());});}};   // lo quieto se repinta cuando llega un dibujo
  LIENZOS.add(l);
  return {
    pon(e,d){
      v=e;o=d;l.t0=ahora();LIENZOS.add(l);const k=Math.min(110,(d.max||2560)/Math.max(d.w,d.h)),W=Math.max(1,Math.round(d.w*k)),H=Math.max(1,Math.round(d.h*k));if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
      const q=parado();if(para&&q){para();para=null;}else if(!para&&!q)para=late(cv,(t,r)=>{if(!quieto())dibuja(t,r);});
      dibuja(q?0:ahora());},
    fin(){if(para)para();para=null;v=null;LIENZOS.delete(l);}};
}
const icono=k=>{const e=efecto(k);return e?e.i:'';};
return {EFECTOS,efecto,icono,vive,llamas,brillo,az,zona,pinta,mueve,late,crea,menos};
})();
