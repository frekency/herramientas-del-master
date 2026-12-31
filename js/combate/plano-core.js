window.Plano=(()=>{
/* El plano de un mapa: paredes, puertas, ventanas, habitaciones y luz. Puro: no toca el DOM ni el `state`; ninguna función cambia el plano que recibe, todas devuelven otro.
   Se DEFINE en la sección «Mapas» (js/mapas/gestor-mapas.js) y se guarda con el mapa (campos.plano de su nota, ver Notas); al usar el mapa pasa al campo opcional `plano` del mapa táctico
   (js/combate/mapas-tacticos-core.js), que es el que cambia en la partida (puertas abiertas, luces apagadas). Las coordenadas van en CASILLAS desde la esquina de A1.

   {m, z, l, e?, im?, fx?, vid?, enc?, quieto?, amb, vent?, cono?, dib?, viva?, est?, ley?, leyno?}
     m: [[tipo, x1, y1, x2, y2, estado]…], los tramos. tipo: 'm' pared, 'p' puerta, 's' puerta secreta (los jugadores ven pared), 'v' ventana.
        estado (puertas y ventanas): 0 cerrada, 1 abierta, 2 con llave (puerta) o con los postigos echados (ventana). Una ventana cerrada deja ver y no pasar.
        estado (paredes; el 0 no se guarda): 1 traspasable (se cruza y no se ve al otro lado), 2 baja (se ve y no se cruza). PAREDES
     z: [{n, x, y, w, h, luz}], las habitaciones: un rectángulo de casillas con nombre y, si no es la del mapa, su luz ('' la del mapa, 0 a oscuras, 1 penumbra, 2 luz)
     l: [{x, y, k, off?, b?, p?, a?, g?, c?, j?}], las luces: x, y su punto; k, qué es (FUENTES); b y p, el radio de luz y lo que añade de penumbra (si faltan, los de su fuente); a, su apertura en
        grados si alumbra en cono, y g, hacia dónde (0 arriba, 90 a la derecha); c, su color '#rrggbb'; j: puesta durante la partida. radios(l) da los que valen
     e: [{k, x, y, t, g?, oc?, n?, b?, lz?, so?}], los objetos dibujados encima (ELEMENTOS): x, y su centro; t, casillas de lado; g, el giro en grados; oc, solo lo ve el máster; n, el texto de un rótulo o de una letra (conTexto).
        b, qué corta: 0 nada, 1 el paso, 2 la vista, 3 las dos cosas; si falta, lo de su clase: los macizos (una columna, una estatua) las dos, como una pared, y los demás nada (bloqueo).
        so, el sonido que hace (ObjetosMapa.sonidoOk). lz:true, la luz de su sitio es suya aunque no sea un fuego: van juntos (luzDe). Se cambian con configura. Los que tienen fuego (`luz`) se dibujan apagados si la luz que hay en su sitio está apagada (apagado)
     im: {id: {n, g, t, u, v?}}, los objetos que son una imagen o un vídeo del máster (ObjetosMapa.propioOk) y que usa este mapa: así va completo aunque cambien de catálogo
     fx: [{k, c, n?, col?}], los efectos en casillas (EFECTOS, js/combate/mapa-vivo-core.js): k, cuál; c, sus casillas, cada una y*LADO+x; n, de qué es (un conjuro, una habilidad); col, su color '#rrggbb'.
        Solo se dibujan: ni cortan la vista ni el paso ni hacen daño. El fuego alumbra (luces)
     vid: {u, v?}, el fondo en movimiento: un vídeo (v:1 si su dirección no lo dice) o una imagen animada del mismo mapa, justo encima de su imagen, que sigue valiendo para todo lo demás (la miniatura, la
        cuadrícula, cuando el vídeo no llega). enc: [{u, v?, n, o?, m?, b?}], los efectos que cubren el mapa entero, de abajo arriba: n, su nombre; o, su opacidad (5 a 100; 100 si falta); m:'pantalla', aclara lo de
        debajo; b:true, por debajo de las fichas. u es siempre una dirección de ObjetosMapa.medioOk. Los dibuja MapaVideo (js/combate/mapa-video-core.js) con lo que prepara medios
     quieto:true, nada se mueve: el dibujo de siempre, sin vid ni enc
     amb: la luz del mapa, 0, 1 o 2 · vent: a cuántas casillas hay que estar de una ventana para ver por ella (VENT si falta; 0, desde cualquier sitio) · cono: los grados que abarca la vista de quien
     mira hacia un lado (CONO si falta; 360, alrededor) · dib:true: las paredes se dibujan también en la mesa (el dibujo del mapa no las trae) · est:'color' o 'pintado': los objetos y, en la mesa, las paredes y las puertas se dibujan en color o pintados; sin él, a tinta (ESTILOS) · ley: la esquina de la leyenda, si no es la de abajo a la derecha (ESQUINAS) · leyno: quién NO la ve, 'yo' (el máster), 'mesa' (los jugadores) o 'todos' · viva:false: lo explorado se sigue viendo entero aunque ya no lo mire nadie

   QUIÉN VE QUÉ (vista): hace falta línea de visión (paredes, puertas cerradas y postigos la cortan, y las ventanas a quien está lejos), que quede delante, y además luz o penumbra, o visión en la oscuridad que llegue. La oscuridad mágica (el
   conjuro) solo la atraviesan la visión ciega y la verdadera, que tampoco dependen de hacia dónde se mire. La luz cruza las ventanas desde cualquier distancia. QUIÉN CRUZA QUÉ (distancias, camino): de casilla en casilla, sin atravesar tramos que no dejen pasar ni cortar sus esquinas. */
const MAX={m:2500,z:120,l:80,e:300,fx:60,c:6000,enc:6},LADO=200,E=1e-7,VENT=3,CONO=180;
const TIPOS=['m','p','s','v'],PUERTAS=['p','s'];
const PAREDES=[{e:0,n:'Normal',d:'Ni se ve ni se pasa al otro lado'},{e:1,n:'Traspasable',d:'Se cruza, pero no se ve al otro lado: una cortina, follaje, un muro ilusorio'},{e:2,n:'Baja',d:'Se ve por encima, pero no se cruza: un murete, una verja, un barranco'}];
/* radios en casillas de 1,5 m: b, luz brillante; p, la penumbra que añade; a, los grados que abarca si no alumbra alrededor */
const FUENTES=[
  {id:'antorcha',n:'Antorcha',b:4,p:4},{id:'vela',n:'Vela',b:1,p:1},{id:'lampara',n:'Lámpara',b:3,p:6},{id:'linterna',n:'Linterna con capucha',b:6,p:6},{id:'sorda',n:'Linterna sorda',b:12,p:12,a:60},{id:'hoguera',n:'Hoguera',b:6,p:6},
  {id:'luz',n:'Luz (truco)',b:4,p:4,c:true},{id:'danzantes',n:'Luces danzantes',b:0,p:2,c:true},{id:'llama',n:'Llama permanente',b:4,p:4,c:true},{id:'dia',n:'Luz del día',b:12,p:12,c:true},
  {id:'oscuridad',n:'Oscuridad',b:3,p:0,c:true,osc:true},{id:'propia',n:'Otra luz',b:4,p:4}];
/* los objetos y sus dibujos (js/combate/objetos-mapa-core.js, que se carga antes) */
const {LISTA:ELEMENTOS,elemento,ESTILOS}=window.ObjetosMapa;
const {EFECTOS,efecto,vive}=window.MapaVivo;   // js/combate/mapa-vivo-core.js, que también se carga antes
const fuente=k=>FUENTES.find(f=>f.id===k)||null;
const LUCES=['A oscuras','Penumbra','Luz'];
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const r3=v=>Math.round(v*1000)/1000;
const num=(v,a,b)=>{v=Number(v);return Number.isFinite(v)?r3(Math.min(b,Math.max(a,v))):null;};
const ent=(v,a,b,d)=>{v=Math.trunc(Number(v));return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;};
const nivel=v=>v===0||v===1||v===2;
const vacio=()=>({m:[],z:[],l:[],amb:2});
function tramo(s){
  if(!Array.isArray(s)||!TIPOS.includes(s[0]))return null;
  let [x1,y1,x2,y2]=s.slice(1,5).map(v=>num(v,-1,LADO+1));
  if([x1,y1,x2,y2].includes(null)||Math.hypot(x2-x1,y2-y1)<.05)return null;
  if(x2<x1||x2===x1&&y2<y1)[x1,y1,x2,y2]=[x2,y2,x1,y1];   // siempre en el mismo sentido: así se comparan
  const e=ent(s[5],0,2,0);return s[0]==='m'&&!e?['m',x1,y1,x2,y2]:[s[0],x1,y1,x2,y2,e];
}
const giro=g=>((ent(g,-3600,3600,0)%360)+360)%360,dado=v=>v!=null&&v!=='';
function luzOk(l){
  if(!obj(l)||!fuente(l.k))return null;const x=num(l.x,-1,LADO+1),y=num(l.y,-1,LADO+1);if(x===null||y===null)return null;
  const f=fuente(l.k),pr=l.k==='propia',R=(v,d)=>{v=dado(v)?num(v,0,40):null;return v===null?pr?d:null:v===d&&!pr?null:v;},b=R(l.b,f.b),p=R(l.p,f.p),a=dado(l.a)?ent(l.a,10,360,null):null,g=giro(l.g);
  return {x,y,k:l.k,...(l.off?{off:true}:{}),...(b!==null?{b}:{}),...(p!==null?{p}:{}),...(a!==null&&a!==(f.a??360)?{a}:{}),...(g?{g}:{}),...(/^#[0-9a-f]{6}$/i.test(l.c)?{c:l.c.toLowerCase()}:{}),...(l.j?{j:true}:{})};
}
const linea=v=>String(v??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,40);
const conTexto=k=>k==='texto'||k==='letra',LETRAS=3;   // los que son lo que llevan escrito; una letra o un número, dentro de un círculo y de pocos signos
function elemOk(e){
  if(!obj(e)||!elemento(e.k))return null;const x=num(e.x,-1,LADO+1),y=num(e.y,-1,LADO+1);if(x===null||y===null)return null;const n=conTexto(e.k)?linea(e.k==='letra'?linea(e.n).slice(0,LETRAS):e.n):'';if(conTexto(e.k)&&!n)return null;
  const g=giro(e.g);return {k:e.k,x,y,t:num(e.t??1,.25,12)??1,...(g?{g}:{}),...(e.oc?{oc:true}:{}),...(n?{n}:{}),...(conTexto(e.k)?{}:hace(e))};
}
// lo que hace, además de verse: qué corta, si no es lo de su clase; si su luz es suya, y su sonido
const deClase=k=>elemento(k).s?3:0,bloqueo=e=>e.b??deClase(e.k);
function hace(e){const so=window.ObjetosMapa.sonidoOk(e.so),b=[0,1,2,3].includes(e.b)?e.b:null;return {...(b!==null&&b!==deClase(e.k)?{b}:{}),...(e.lz?{lz:true}:{}),...(so?{so}:{})};}
// lo que hay que saber de las imágenes de internet que usan esos objetos
function imDe(L){const im={};for(const e of L){const x=elemento(e.k);if(x.propio)im[e.k]={n:x.n,g:x.g,t:x.t,u:x.u,...(x.v?{v:1}:{}),...(x.z?{z:x.z}:{}),...(x.dx?{dx:x.dx}:{}),...(x.dy?{dy:x.dy}:{})};}return Object.keys(im).length?{im}:{};}
// un archivo animado: su dirección y, si hace falta decirlo, que es un vídeo
const medio=o=>obj(o)&&window.ObjetosMapa.medioOk(o.u)?{u:o.u,...(o.v?{v:1}:{})}:null;
function encOk(L){
  return (Array.isArray(L)?L:[]).map(o=>{const q=medio(o),op=obj(o)?ent(o.o??100,5,100,100):100;return q&&{...q,n:linea(o.n)||'Efecto',...(op<100?{o:op}:{}),...(o.m==='pantalla'?{m:o.m}:{}),...(o.b===true?{b:true}:{})};}).filter(Boolean).slice(0,MAX.enc);
}
// las zonas con efecto: casillas enteras, sin repetir y en orden
function efectosOk(L){
  const r=[];let n=0;for(const f of Array.isArray(L)?L:[]){if(r.length>=MAX.fx||n>=MAX.c)break;if(!obj(f)||!efecto(f.k)||!Array.isArray(f.c))continue;
    const c=[...new Set(f.c.filter(v=>Number.isInteger(v)&&v>=0&&v<LADO*LADO))].sort((a,b)=>a-b).slice(0,MAX.c-n);if(!c.length)continue;n+=c.length;
    const t=linea(f.n);r.push({k:f.k,c,...(t?{n:t}:{}),...(/^#[0-9a-f]{6}$/i.test(f.col)?{col:f.col.toLowerCase()}:{})});}
  return r;
}
/* saneado, o null si no es un plano. Idempotente */
function norm(p){
  if(!obj(p))return null;const L=v=>Array.isArray(v)?v:[];
  const z=[];for(const e of L(p.z)){if(z.length>=MAX.z)break;if(!obj(e))continue;const x=ent(e.x,0,LADO-1,0),y=ent(e.y,0,LADO-1,0);
    z.push({n:linea(e.n),x,y,w:ent(e.w,1,LADO-x,1),h:ent(e.h,1,LADO-y,1),luz:nivel(e.luz)?e.luz:''});}
  if(obj(p.im))for(const k of Object.keys(p.im).slice(0,MAX.e))window.ObjetosMapa.registra(k,p.im[k]);
  const e=L(p.e).map(elemOk).filter(Boolean).slice(0,MAX.e),fx=efectosOk(p.fx),vid=medio(p.vid),enc=encOk(p.enc),vent=dado(p.vent)?num(p.vent,0,40)??VENT:VENT,cono=dado(p.cono)?ent(p.cono,30,360,CONO):CONO;
  return {m:L(p.m).map(tramo).filter(Boolean).slice(0,MAX.m),z,l:L(p.l).map(luzOk).filter(Boolean).slice(0,MAX.l),...(e.length?{e,...imDe(e)}:{}),...(fx.length?{fx}:{}),...(vid?{vid}:{}),...(enc.length?{enc}:{}),...(p.quieto===true?{quieto:true}:{}),amb:nivel(p.amb)?p.amb:2,...(vent!==VENT?{vent}:{}),...(cono!==CONO?{cono}:{}),...(p.dib===true?{dib:true}:{}),...(p.viva===false?{viva:false}:{}),...(p.est==='color'||p.est==='pintado'?{est:p.est}:{}),...(['so','ne','no'].includes(p.ley)?{ley:p.ley}:{}),...(['yo','mesa','todos'].includes(p.leyno)?{leyno:p.leyno}:{})};
}
const hay=p=>!!p&&(p.m.length>0||p.l.length>0||cosas(p).length>0||efectos(p).length>0||!!p.vid||encima(p).length>0||p.amb!==2||p.cono!=null||p.z.some(z=>z.luz!==''));   // ¿cambia algo respecto a un mapa sin plano?
const cosas=p=>p.e||[],efectos=p=>p.fx||[],encima=p=>p.enc||[];
/* ---------- las capas: lo que hay en el plano, por clases ---------- */
/* Cada capa es una clase de elemento: las del plano y, de los objetos, una por grupo (ObjetosMapa.GRUPOS). No se guardan: salen de lo que hay, así que aparecen al poner lo primero y se van
   al quitar lo último. capas(p): [{id: su nombre, n: cuántos, oc: cuántos ocultos a los jugadores, ob: es de objetos, tipos: [{k, n: su nombre, L: sus índices, oc}]}] */
const CAPAS=['Habitaciones','Paredes','Puertas','Ventanas','Luces','Efectos',...window.ObjetosMapa.GRUPOS],TRAMO={m:['Paredes','Pared'],m1:['Paredes','Pared traspasable'],m2:['Paredes','Pared baja'],p:['Puertas','Puerta'],s:['Puertas','Puerta secreta'],v:['Ventanas','Ventana']};
// el tipo de un tramo dentro de su capa (el `k` de capas): las paredes que no son normales, aparte
const tipoT=s=>s[0]==='m'&&s[5]?'m'+s[5]:s[0],capaT=s=>TRAMO[s[0]][0],capaO=e=>elemento(e.k).g;
function capas(p){
  const M=new Map(),mete=(id,k,n,i,ob,oc)=>{let c=M.get(id);if(!c)M.set(id,c={id,n:0,oc:0,ob,tipos:[]});let t=c.tipos.find(x=>x.k===k);if(!t)c.tipos.push(t={k,n,L:[],oc:0});c.n++;t.L.push(i);if(oc){c.oc++;t.oc++;}};
  p.z.forEach((z,i)=>mete('Habitaciones','z','Habitación',i,false));p.m.forEach((s,i)=>mete(capaT(s),tipoT(s),TRAMO[tipoT(s)][1],i,false));p.l.forEach((l,i)=>mete('Luces',l.k,fuente(l.k).n,i,false));efectos(p).forEach((f,i)=>mete('Efectos',f.k,efecto(f.k).n,i,false));
  cosas(p).forEach((e,i)=>mete(capaO(e),e.k,elemento(e.k).n,i,true,e.oc));
  return CAPAS.filter(c=>M.has(c)).map(c=>M.get(c));
}
// oculta a los jugadores (o les enseña) los objetos que cumplan si(objeto)
const ocultaCosas=(p,si,oc)=>norm({...p,e:cosas(p).map(e=>si(e)?{...e,oc}:e)});
const dejaPasar=s=>s[5]===1;   // una puerta o una ventana abiertas, una pared traspasable
const dejaVer=s=>s[0]==='v'?s[5]!==2:s[0]==='m'?s[5]===2:s[5]===1;
/* ---------- editar ---------- */
// lo que sobresale de `b` a lo largo de `a`, si van por la misma recta y se pisan: [t0, t1] (0 a 1 de a), o null. tol: cuánto se puede apartar de la recta
function pisa(a,b,tol=.03){
  const dx=a[3]-a[1],dy=a[4]-a[2],L2=dx*dx+dy*dy,L=Math.sqrt(L2),lejos=(x,y)=>Math.abs(dx*(y-a[2])-dy*(x-a[1]))/L;
  if(lejos(b[1],b[2])>tol||lejos(b[3],b[4])>tol)return null;
  const t=(x,y)=>((x-a[1])*dx+(y-a[2])*dy)/L2,u=[t(b[1],b[2]),t(b[3],b[4])].sort((p,q)=>p-q);
  return u;
}
const parte=(a,t0,t1)=>tramo([a[0],a[1]+(a[3]-a[1])*t0,a[2]+(a[4]-a[2])*t0,a[1]+(a[3]-a[1])*t1,a[2]+(a[4]-a[2])*t1,a[5]]);
// lo que queda de `a` al quitarle lo que tapa `b`
function resta(a,b,tol){
  const u=pisa(a,b,tol);if(!u)return [a];const L=Math.hypot(a[3]-a[1],a[4]-a[2]),e=.02/L,t0=Math.max(0,u[0]),t1=Math.min(1,u[1]);
  if(t1-t0<=e)return [a];
  return [t0>e?parte(a,0,t0):null,t1<1-e?parte(a,t1,1):null].filter(Boolean);
}
/* añade un tramo. Una pared se une a las de su mismo estado que siguen su recta, ocupa el sitio de las de otro y respeta las puertas y ventanas que ya haya; una puerta o una ventana se abre en la pared (o en lo que hubiera) */
function pon(p,s){
  s=tramo(s);if(!s)return p;let m=p.m;
  if(s[0]!=='m'){m=m.flatMap(a=>resta(a,s));return {...p,m:[...m,s].slice(-MAX.m)};}
  let nuevos=[s];for(const a of m)if(a[0]!=='m')nuevos=nuevos.flatMap(n=>resta(n,a));
  m=m.flatMap(a=>a[0]==='m'&&a[5]!==s[5]?resta(a,s):[a]);
  for(let n of nuevos){
    for(let i=0;i<m.length;i++){const a=m[i];if(a[0]!=='m'||a[5]!==s[5])continue;const u=pisa(a,n);if(!u)continue;const e=.02/Math.hypot(a[3]-a[1],a[4]-a[2]);
      if(u[0]>1+e||u[1]<-e)continue;
      n=parte(a,Math.min(0,u[0]),Math.max(1,u[1]))||n;m.splice(i,1);i=-1;}   // unidas: se vuelve a mirar desde el principio
    m.push(n);}
  return m.length>MAX.m?p:{...p,m};
}
// quita lo que haya a lo largo de ese tramo
const corta=(p,s)=>{s=tramo(['m',...s.slice(1,5)]);return s?{...p,m:p.m.flatMap(a=>resta(a,s))}:p;};
const quita=(p,i)=>({...p,m:p.m.filter((_,k)=>k!==i)});
// quita una puerta o una ventana y deja la pared entera: del estado de la que tiene a los lados (en una verja, verja) o, si no hay o no coinciden, normal
function tapia(p,i){
  const s=p.m[i];if(!s)return p;const q=quita(p,i),K=new Set();
  for(const a of q.m)if(a[0]==='m'){const u=pisa(s,a),e=.02/Math.hypot(s[3]-s[1],s[4]-s[2]);if(u&&u[0]<=1+e&&u[1]>=-e)K.add(a[5]||0);}
  return pon(q,['m',...s.slice(1,5),K.size===1?[...K][0]:0]);
}
// cambia el estado de un tramo (`e`) o el tipo de una puerta (`t`); una pared sigue siendo pared
const cambia=(p,i,o)=>{const s=p.m[i];if(!s)return p;const n=tramo([s[0]!=='m'&&o.t||s[0],s[1],s[2],s[3],s[4],o.e??s[5]]);return {...p,m:p.m.map((a,k)=>k===i?n:a)};};
/* ---------- paredes a mano: trazos y vértices ---------- */
const lej=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),MIN=.05;   // por debajo de MIN un tramo no se guarda
// los puntos que hacen falta para no apartarse más de `tol` del trazo (Douglas-Peucker)
function simplifica(P,tol){
  const si=new Uint8Array(P.length),Q=[[0,P.length-1]];si[0]=si[P.length-1]=1;
  while(Q.length){const [a,b]=Q.pop(),A=P[a],B=P[b],dx=B[0]-A[0],dy=B[1]-A[1],L=dx*dx+dy*dy;let k=-1,d=tol;
    for(let i=a+1;i<b;i++){const t=L?Math.max(0,Math.min(1,((P[i][0]-A[0])*dx+(P[i][1]-A[1])*dy)/L)):0,q=Math.hypot(A[0]+dx*t-P[i][0],A[1]+dy*t-P[i][1]);if(q>d){d=q;k=i;}}
    if(k>0){si[k]=1;Q.push([a,k],[k,b]);}}
  return P.filter((_,i)=>si[i]);
}
// lo mismo con un trazo cerrado (sin repetir el primero), en dos mitades desde el punto más alejado del primero. También sin repetirlo
function simplificaCerrado(Q,tol){let k=0;Q.forEach((q,i)=>{if(lej(q,Q[0])>lej(Q[k],Q[0]))k=i;});return [...simplifica(Q.slice(0,k+1),tol),...simplifica([...Q.slice(k),Q[0]],tol).slice(1,-1)];}
// sin los puntos tan pegados al anterior que su tramo no se guardaría
const junta=L=>{const r=[];for(const q of L)if(!r.length||lej(q,r[r.length-1])>=MIN)r.push(q);return r;};
/* añade una pared quebrada que pasa por esos puntos [[x, y]…]. e, su estado; cierra, vuelve al primero; tol, simplifica antes un trazo a mano alzada. Sus tramos no se unen a los que sigan su recta: las
   esquinas quedan justo donde se dibujaron y no se abre ninguna rendija. Respeta las puertas y ventanas; si no cabe en el plano, no se añade nada */
function trazo(p,puntos,{e=0,cierra,tol=0}={}){
  let Q=junta((Array.isArray(puntos)?puntos:[]).map(q=>Array.isArray(q)?[num(q[0],-1,LADO+1),num(q[1],-1,LADO+1)]:[null]).filter(q=>!q.includes(null)));
  if(Q.length<2)return p;
  if(cierra&&Q.length>2){
    while(Q.length>2&&lej(Q[0],Q[Q.length-1])<MIN)Q.pop();
    if(tol>0)Q=simplificaCerrado(Q,tol);
    Q=junta(Q);while(Q.length>2&&lej(Q[0],Q[Q.length-1])<MIN)Q.pop();if(Q.length>2)Q.push(Q[0]);}
  else if(tol>0){const z=Q[Q.length-1];Q=junta(simplifica(Q,tol));if(Q[Q.length-1]!==z&&Q.length>1)Q[Q.length-1]=z;}
  const H=p.m.filter(a=>a[0]!=='m'),nuevos=[];let m=p.m;
  for(let i=1;i<Q.length;i++){const s=tramo(['m',...Q[i-1],...Q[i],e]);if(!s)continue;
    m=m.flatMap(a=>a[0]==='m'?resta(a,s,.002):[a]);let N=[s];for(const a of H)N=N.flatMap(n=>resta(n,a));nuevos.push(...N);}
  return m.length+nuevos.length>MAX.m?p:{...p,m:[...m,...nuevos]};
}
// parte la pared i en dos por el punto suyo más cercano a (x, y): quedan en i e i+1. Si no da para dos, el mismo plano
function parteEn(p,i,x,y){
  const s=p.m[i];if(!s||s[0]!=='m'||p.m.length>=MAX.m)return p;const {t}=aTramo(s,x,y),q=[r3(s[1]+(s[3]-s[1])*t),r3(s[2]+(s[4]-s[2])*t)],a=tramo(['m',s[1],s[2],...q,s[5]]),b=tramo(['m',...q,s[3],s[4],s[5]]);
  return a&&b?{...p,m:[...p.m.slice(0,i),a,b,...p.m.slice(i+1)]}:p;
}
const JUNTO=.015;   // dos extremos a menos de esto son el mismo vértice
// lleva a (nx, ny) todos los extremos que coinciden en (x, y); un tramo que se queda en nada desaparece
function mueveVertice(p,x,y,nx,ny){
  nx=num(nx,-1,LADO+1);ny=num(ny,-1,LADO+1);if(nx===null||ny===null)return p;const en=(a,b)=>Math.hypot(a-x,b-y)<=JUNTO;let hay=false;
  const m=p.m.map(s=>{const a=en(s[1],s[2]),b=en(s[3],s[4]);if(!a&&!b)return s;hay=true;return tramo([s[0],...(a?[nx,ny]:[s[1],s[2]]),...(b?[nx,ny]:[s[3],s[4]]),s[5]]);}).filter(Boolean);
  return hay?{...p,m}:p;
}
// los extremos de los tramos, sin repetir: [{x, y, n}], n cuántos se juntan ahí
function vertices(p){
  const M=new Map(),L=[],K=v=>Math.round(v/JUNTO);
  for(const s of p.m)for(const [x,y] of [[s[1],s[2]],[s[3],s[4]]]){let v=null;
    for(let i=-1;i<=1&&!v;i++)for(let j=-1;j<=1&&!v;j++)v=(M.get((K(x)+i)+','+(K(y)+j))||[]).find(q=>Math.hypot(q.x-x,q.y-y)<=JUNTO)||null;
    if(v){v.n++;continue;}
    v={x,y,n:1};L.push(v);const k=K(x)+','+K(y);if(M.has(k))M.get(k).push(v);else M.set(k,[v]);}
  return L;
}
const habitacion=(p,x,y,w,h,o={})=>{
  let q=p;for(const s of [[x,y,x+w,y],[x,y+h,x+w,y+h],[x,y,x,y+h],[x+w,y,x+w,y+h]])q=pon(q,['m',...s]);
  return norm({...q,z:[...q.z,{n:o.n||'',x,y,w,h,luz:nivel(o.luz)?o.luz:''}]});
};
const ponLuz=(p,l)=>{l=luzOk(l);return l&&p.l.length<MAX.l?{...p,l:[...p.l,l]}:p;};
// si pasa a ser otra fuente, toma los radios y la apertura de la nueva
const cambiaLuz=(p,i,o)=>({...p,l:p.l.map((l,k)=>k===i?luzOk({...l,...(o.k&&o.k!==l.k?{b:null,p:null,a:null}:{}),...o})||l:l)});
const quitaLuz=(p,i)=>({...p,l:p.l.filter((_,k)=>k!==i)});
const cambiaZona=(p,i,o)=>norm({...p,z:p.z.map((z,k)=>k===i?{...z,...o}:z)});
const quitaZona=(p,i)=>({...p,z:p.z.filter((_,k)=>k!==i)});
// el punto del tramo más cercano a (x, y): {d, t}
function aTramo(s,x,y){const dx=s[3]-s[1],dy=s[4]-s[2],t=Math.max(0,Math.min(1,((x-s[1])*dx+(y-s[2])*dy)/(dx*dx+dy*dy)));return {d:Math.hypot(s[1]+dx*t-x,s[2]+dy*t-y),t};}
/* el tramo más cercano a (x, y) a menos de r casillas: {i, d, t}, o null. `si(tramo)`, solo los que cumplan */
function cerca(p,x,y,r=.4,si){let b=null;p.m.forEach((s,i)=>{if(si&&!si(s))return;const q=aTramo(s,x,y);if(q.d<=r&&(!b||q.d<b.d))b={i,...q};});return b;}
const ponCosa=(p,e)=>{e=elemOk(e);if(!e||cosas(p).length>=MAX.e)return p;const L=[...cosas(p),e];return {...p,e:L,...imDe(L)};};
const cambiaCosa=(p,i,o)=>norm({...p,e:cosas(p).map((e,k)=>k===i?elemOk({...e,...o})||e:e)});
const quitaCosa=(p,i)=>norm({...p,e:cosas(p).filter((_,k)=>k!==i)});
/* quita todo lo de un tipo (la capa y el `k` de capas) o, con i, solo ese. Como al borrar en el mapa: un fuego se va con su luz y al revés (salvo que si(capa, tipo) no deje tocarlo), en el
   sitio de una puerta o una ventana queda la pared y las paredes de una habitación se quedan */
function quitaTipo(p,c,k,i=-1,si=()=>true){
  const x=capas(p).find(a=>a.id===c),t=x&&x.tipos.find(a=>a.k===k);if(!t||i>=0&&!t.L.includes(i))return p;const L=i>=0?[i]:t.L;
  if(c==='Puertas'||c==='Ventanas'){if(i>=0)return tapia(p,i);for(let n=L.length,j;n>0&&(j=p.m.findIndex(s=>tipoT(s)===k))>=0;n--)p=tapia(p,j);return p;}
  if(c==='Paredes')return {...p,m:p.m.filter((_,j)=>!L.includes(j))};
  for(const j of [...L].reverse()){
    if(c==='Habitaciones')p=quitaZona(p,j);else if(c==='Efectos')p=quitaEfecto(p,j);
    else if(c==='Luces'){const f=fuegoDe(p,p.l[j]),e=f>=0&&cosas(p)[f];p=quitaLuz(e&&elemento(e.k).luz&&si(capaO(e),e.k)?quitaCosa(p,f):p,j);}
    else{const l=luzDe(p,cosas(p)[j]),u=l>=0&&p.l[l];p=quitaCosa(p,j);if(u&&si('Luces',u.k))p=quitaLuz(p,l);}
  }
  return p;
}
// lo que ocupa: un rótulo es más ancho que alto
const mide=e=>e.k==='texto'?[Math.max(1,e.n.length*.52)*e.t*.5,e.t*.5]:[e.t,e.t];
// el objeto que hay en (x, y), el último que se puso; -1 si no hay ninguno. `si(objeto)`, solo los que cumplan
function cosaEn(p,x,y,si){const L=cosas(p);for(let i=L.length-1;i>=0;i--){if(si&&!si(L[i]))continue;const [w,h]=mide(L[i]);if(Math.abs(L[i].x-x)<=w/2&&Math.abs(L[i].y-y)<=h/2)return i;}return -1;}
/* ---------- fuego y luz ---------- */
// las luces que son fuego: parpadean
const FLAMEA=new Set(['antorcha','vela','lampara','linterna','sorda','hoguera','llama']),flamea=l=>FLAMEA.has(l.k)||!!l.fx;
// la luz puesta en el sitio de un objeto con fuego, o que da luz (`lz`) (su índice, o -1) y, al revés, el objeto del que es una luz: van juntos
const suya=(e,l)=>(e.lz||elemento(e.k).luz&&FLAMEA.has(l.k))&&Math.hypot(l.x-e.x,l.y-e.y)<.3;
const luzDe=(p,e)=>e?p.l.findIndex(l=>suya(e,l)):-1;
const fuegoDe=(p,l)=>l?cosas(p).findIndex(e=>suya(e,l)):-1;
const apagado=(p,e)=>{const i=luzDe(p,e);return i>=0&&!!p.l[i].off;};
/* cambia lo que hace el objeto i: luz (una de FUENTES; '', ninguna), b y so; lo que no se diga se queda igual. Su luz es una más del plano, en su sitio: se apaga, se ajusta y se quita como las otras */
function configura(p,i,o){
  const e=cosas(p)[i];if(!e||conTexto(e.k))return p;const c={};let q=p;
  if('b' in o)c.b=o.b;if('so' in o)c.so=o.so;
  if('luz' in o){const l=fuente(o.luz)?o.luz:'',j=luzDe(p,l?{...e,lz:true}:e);
    q=!l?j>=0?quitaLuz(p,j):p:j>=0?p.l[j].k===l?p:cambiaLuz(p,j,{k:l}):ponLuz(p,{x:e.x,y:e.y,k:l});c.lz=!!l&&!(elemento(e.k).luz&&FLAMEA.has(l));}
  return cambiaCosa(q,i,c);
}
/* lo que se oye del plano desde esos puntos [[x, y]…]: [{s, v}], cada sonido una vez, tan alto como el que más (v, de 0 a 1). Baja con la distancia al más cercano; sin nadie que escuche, todo suena
   como al lado. Un fuego apagado no crepita */
function suenan(p,oidos){
  const M=new Map();for(const e of cosas(p)){if(!e.so||e.so.s==='fuego'&&apagado(p,e))continue;
    const d=oidos.length?Math.max(0,Math.min(...oidos.map(([x,y])=>Math.hypot(x-e.x,y-e.y)))-1):0,v=e.so.v/100*Math.max(0,1-d/e.so.r);if(v>.01)M.set(e.so.s,Math.max(v,M.get(e.so.s)||0));}
  return [...M].map(([s,v])=>({s,v:r3(v)}));
}
/* todas las luces del plano: las puestas y las de las zonas que arden, una cada pocas casillas. Las mismas mientras no cambien, que lo que alumbra cada una se guarda aparte */
const ARDE=new WeakMap();
function luces(p){
  if(!p.fx)return p.l;let L=ARDE.get(p.fx);
  if(!L){L=[];for(const f of p.fx)if(efecto(f.k).luz)for(const v of f.c){const x=v%LADO+.5,y=Math.floor(v/LADO)+.5;if(L.length<24&&!L.some(l=>Math.hypot(l.x-x,l.y-y)<3))L.push({x,y,k:'propia',b:3,p:3,c:null,fx:true});}ARDE.set(p.fx,L);}
  return L.length?[...p.l,...L]:p.l;
}
/* ---------- los efectos en casillas ---------- */
const celda=(x,y)=>Math.floor(y)*LADO+Math.floor(x),celdas=f=>f.c.map(v=>[v%LADO,Math.floor(v/LADO)]);
/* pone un efecto en esas casillas [[x, y]…]. Sin nombre se suma a la zona del mismo efecto que toque (tampoco con nombre): pintando casilla a casilla sale una sola. o: {n, col, sola: siempre una zona nueva} */
function ponEfecto(p,k,C,{n,col,sola}={}){
  const c=C.filter(([x,y])=>x>=0&&y>=0&&x<LADO&&y<LADO).map(([x,y])=>celda(x,y));if(!efecto(k)||!c.length)return p;
  const F=efectos(p),S=new Set(c.flatMap(v=>[v,v-1,v+1,v-LADO,v+LADO])),junta=f=>!sola&&!n&&!f.n&&f.k===k&&(f.col||'')===(col||'')&&f.c.some(v=>S.has(v)),J=F.filter(junta);
  if(F.length-J.length>=MAX.fx||F.reduce((a,f)=>a+f.c.length,0)+c.length>MAX.c)return p;
  return norm({...p,fx:[...F.filter(f=>!junta(f)),{k,c:[...J.flatMap(f=>f.c),...c],n,col}]});
}
// quita los efectos de esas casillas; una zona que se queda sin ninguna desaparece
const borraEfecto=(p,C)=>{const S=new Set(C.map(([x,y])=>celda(x,y)));return efectos(p).some(f=>f.c.some(v=>S.has(v)))?norm({...p,fx:efectos(p).map(f=>({...f,c:f.c.filter(v=>!S.has(v))}))}):p;};
const quitaEfecto=(p,i)=>norm({...p,fx:efectos(p).filter((_,k)=>k!==i)}),cambiaEfecto=(p,i,o)=>norm({...p,fx:efectos(p).map((f,k)=>k===i?{...f,...o}:f)});
// la zona que hay en (x, y), la última que se puso; -1 si no hay ninguna
const efectoEn=(p,x,y,si)=>{const v=celda(x,y),F=efectos(p);if(x<0||y<0||x>=LADO)return -1;for(let i=F.length-1;i>=0;i--)if((!si||si(F[i]))&&F[i].c.includes(v))return i;return -1;};
// las cuatro caras de un objeto que corta el paso o la vista, como paredes
function caras(e){
  const s=window.ObjetosMapa.huella(elemento(e.k)),a=(e.g||0)*Math.PI/180,c=Math.cos(a),n=Math.sin(a),w=s[0]*e.t/2,h=s[1]*e.t/2,P=[[-w,-h],[w,-h],[w,h],[-w,h]].map(([u,v])=>[e.x+u*c-v*n,e.y+u*n+v*c]);
  return P.map((q,i)=>tramo(['m',...q,...P[(i+1)%4]])).filter(Boolean);
}
const luzEn=(p,x,y,r=.5,si)=>{let b=-1,bd=r;p.l.forEach((l,i)=>{if(si&&!si(l))return;const d=Math.hypot(l.x-x,l.y-y);if(d<=bd){bd=d;b=i;}});return b;};
// el lado de casilla más cercano a (x, y): [x1, y1, x2, y2]
function lado(x,y){
  const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,m=Math.min(fx,1-fx,fy,1-fy);
  return m===fx?[i,j,i,j+1]:m===1-fx?[i+1,j,i+1,j+1]:m===fy?[i,j,i+1,j]:[i,j+1,i+1,j+1];
}
/* dónde va una puerta o una ventana de `n` casillas pulsando en (x, y): en la pared que haya al lado, encajada en la cuadrícula si la pared va por ella; sin pared, en el lado de casilla */
function hueco(p,x,y,n=1){
  const c=cerca(p,x,y,.6,s=>s[0]==='m');if(!c)return lado(x,y);
  const s=p.m[c.i],L=Math.hypot(s[3]-s[1],s[4]-s[2]),w=Math.min(n,L),recta=(s[1]===s[3]&&Number.isInteger(s[1]))||(s[2]===s[4]&&Number.isInteger(s[2])),ini=s[1]===s[3]?s[2]:s[1];
  let a=c.t*L-w/2;if(recta){const g=Math.floor(ini+c.t*L-(n-1)/2)-ini;if(g>=-E&&g+w<=L+E)a=g;}
  a=Math.max(0,Math.min(L-w,a));const u=(s[3]-s[1])/L,v=(s[4]-s[2])/L;return [s[1]+u*a,s[2]+v*a,s[1]+u*(a+w),s[2]+v*(a+w)].map(r3);
}
/* borra lo que haya en (x, y): una luz, un objeto, una puerta o una ventana (queda la pared) o, de una pared, el trozo de esa casilla (de una en diagonal o de un trazo, solo ese tramo). si(capa, tipo): solo lo que se pueda tocar */
function borraEn(p,x,y,r=.35,si=()=>true){
  const l=luzEn(p,x,y,r,a=>si('Luces',a.k));if(l>=0){const f=fuegoDe(p,p.l[l]),e=f>=0&&cosas(p)[f];return quitaLuz(e&&si(capaO(e),e.k)?quitaCosa(p,f):p,l);}const o=cosaEn(p,x,y,e=>si(capaO(e),e.k));if(o>=0){const i=luzDe(p,cosas(p)[o]);return i>=0?quitaLuz(quitaCosa(p,o),i):quitaCosa(p,o);}
  const c=cerca(p,x,y,r,s=>si(capaT(s),tipoT(s)));if(!c)return efectoEn(p,x,y,f=>si('Efectos',f.k))>=0?borraEfecto(p,[[x,y]]):p;const s=p.m[c.i];
  if(s[0]!=='m')return tapia(p,c.i);
  if(s[1]!==s[3]&&s[2]!==s[4])return quita(p,c.i);
  const v=s[1]===s[3],q=Math.floor(v?y:x);return corta(p,v?['m',s[1],q,s[1],q+1]:['m',q,s[2],q+1,s[2]]);
}
/* pasa un plano de una cuadrícula a otra de la misma imagen ({casilla, offx, offy} en píxeles): las paredes se quedan sobre el dibujo */
function reescala(p,de,a){
  const g=o=>[Number(o.casilla)||1,Number(o.offx)||0,Number(o.offy)||0],[c0,x0,y0]=g(de),[c1,x1,y1]=g(a);if(c0===c1&&x0===x1&&y0===y1)return p;
  const X=v=>(v*c0+x0-x1)/c1,Y=v=>(v*c0+y0-y1)/c1,k=c0/c1;
  const fx=efectos(p).map(f=>{const S=new Set(f.c),c=[],x=celdas(f);   // cada casilla nueva cuyo centro cae en una de las suyas
    const A=[Math.min(...x.map(q=>q[0])),Math.min(...x.map(q=>q[1])),Math.max(...x.map(q=>q[0]))+1,Math.max(...x.map(q=>q[1]))+1];
    for(let j=Math.max(0,Math.floor(Y(A[1])));j<Math.min(LADO,Y(A[3]));j++)for(let i=Math.max(0,Math.floor(X(A[0])));i<Math.min(LADO,X(A[2]));i++){const u=((i+.5)*c1+x1-x0)/c0,v=((j+.5)*c1+y1-y0)/c0;if(u>=0&&v>=0&&u<LADO&&S.has(celda(u,v)))c.push(j*LADO+i);}
    return {...f,c};});
  return norm({...p,fx,m:p.m.map(s=>[s[0],X(s[1]),Y(s[2]),X(s[3]),Y(s[4]),s[5]]),l:p.l.map(l=>({...l,x:X(l.x),y:Y(l.y)})),e:cosas(p).map(e=>({...e,x:X(e.x),y:Y(e.y),t:e.t*k})),
    z:p.z.map(z=>{const x=Math.max(0,Math.round(X(z.x))),y=Math.max(0,Math.round(Y(z.y)));return {...z,x,y,w:Math.max(1,Math.round(z.w*k)),h:Math.max(1,Math.round(z.h*k))};})});
}
/* el plano que se acaba de corregir en la sección «Mapas», en un mapa que ya se está jugando: `vivo` conserva lo que pasó en la partida (puertas abiertas, paredes que cambiaron de estado, luces apagadas, las que se pusieron, trampas descubiertas)
   salvo lo que se cambió a propósito (`antes` es el plano guardado hasta ahora) */
function fusiona(nuevo,vivo,antes){
  if(!vivo)return nuevo;const ig=(a,b)=>(a[0]==='m')===(b[0]==='m')&&[1,2,3,4].every(i=>Math.abs(a[i]-b[i])<.02),est=a=>a[5]||0;
  // los tramos de un plano por la columna en que empiezan: una cueva trae miles
  const busca=p=>{const M=new Map();if(p)for(const a of p.m){const k=Math.floor(a[1]);if(M.has(k))M.get(k).push(a);else M.set(k,[a]);}
    return s=>{for(const k of new Set([Math.floor(s[1]-.02),Math.floor(s[1]+.02)])){const a=(M.get(k)||[]).find(a=>ig(a,s));if(a)return a;}return null;};},enVivo=busca(vivo),enAntes=busca(antes),op=k=>antes&&antes[k]!==nuevo[k]?nuevo[k]:vivo[k],igF=(a,b)=>JSON.stringify(efectos(a))===JSON.stringify(efectos(b));
  const igL=(a,b)=>a.k===b.k&&Math.hypot(a.x-b.x,a.y-b.y)<.02,luz=(p,l)=>p&&p.l.find(a=>!a.j&&igL(a,l)),cosa=(p,e)=>p&&cosas(p).find(a=>igL(a,e));
  return norm({...nuevo,ley:op('ley'),leyno:op('leyno'),amb:op('amb'),vent:op('vent'),cono:op('cono'),quieto:op('quieto'),fx:antes&&!igF(antes,nuevo)?nuevo.fx:vivo.fx,   // los efectos de la partida siguen ahí, salvo que se cambien los del mapa
    m:nuevo.m.map(s=>{const v=enVivo(s),a=enAntes(s);return v&&(!a||est(a)===est(s))?[...s.slice(0,5),v[5]]:s;}),
    l:[...nuevo.l.map(l=>{const v=luz(vivo,l),a=luz(antes,l);return v&&(!a||!!a.off===!!l.off)?{...l,off:v.off}:l;}),...vivo.l.filter(l=>l.j)],
    e:cosas(nuevo).map(e=>{const v=cosa(vivo,e),a=cosa(antes,e);if(!v)return e;const ig=f=>!a||JSON.stringify(f(a)??null)===JSON.stringify(f(e)??null);
      return {...e,...(ig(q=>!!q.oc)?{oc:v.oc}:{}),...(ig(q=>q.b)?{b:v.b}:{}),...(ig(q=>q.so)?{so:v.so}:{})};})});
}
/* las paredes de una cueva: los mismos bordes que en el dibujo (GenMapas.contornoCueva), con menos puntos. Los que hagan falta para que quepan; si ni así, null */
function bordesCueva(M,casilla_m){
  const A=window.GenMapas.contornoCueva(M).map(a=>a.map(([x,y])=>[x/casilla_m,y/casilla_m]));
  for(const tol of [.05,.08,.12,.17]){
    const m=A.flatMap(a=>{const Q=junta(simplificaCerrado(a,tol*1.5/casilla_m).map(q=>q.map(r3)));while(Q.length>2&&lej(Q[0],Q[Q.length-1])<MIN)Q.pop();return Q.length>2?Q.map((q,i)=>['m',...q,...Q[(i+1)%Q.length]]):[];});
    if(m.length<=MAX.m)return m;}
  return null;
}
/* las paredes de una mazmorra del Generador de mapas (GenMapas.generar): roca, muros entre sala y pasillo, puertas y salas numeradas. casilla_m: la de la cuadrícula del mapa */
function deMazmorra(M,casilla_m=1.5){
  if(!M||M.tipo!=='mazmorra')return null;const W=M.ancho,H=M.alto,k=1.5/casilla_m,q={},C=(x,y)=>x<0||y<0||x>=W||y>=H?0:M.celdas[y*W+x],cueva=M.estilo==='cueva';
  for(const a of M.aberturas||[])q[a.x1+','+a.y1+','+a.x2+','+a.y2]=q[a.x2+','+a.y2+','+a.x1+','+a.y1]=a.tipo;
  const entre=(x,y,x2,y2)=>{const a=C(x,y),b=C(x2,y2),t=q[[x,y,x2,y2]];if(t)return t==='puerta'?'p':t==='secreta'?'s':'';if(!a!==!b)return 'm';
    return !cueva&&a&&b&&a!==b?'m':'';};
  const m=[],tira=(largo,f)=>{for(let i=0,t='';i<=largo;i++){const n=i<largo?f(i):'';if(n!==t||n==='p'||n==='s'){if(t)m.push([t,tira.a,i]);tira.a=i;t=n;}}};
  const s=[];
  for(let x=0;x<=W;x++){m.length=0;tira(H,y=>entre(x-1,y,x,y));for(const [t,a,b] of m)s.push([t,x*k,a*k,x*k,b*k,0]);}
  for(let y=0;y<=H;y++){m.length=0;tira(W,x=>entre(x,y-1,x,y));for(const [t,a,b] of m)s.push([t,a*k,y*k,b*k,y*k,0]);}
  // el número de cada sala es el que lleva en el dibujo (generador-mapas-render-core.js): desde la entrada, por cercanía
  const S=M.salas||[],ady=S.map(()=>[]);for(const c of M.conexiones||[])if(ady[c.a]&&ady[c.b]){ady[c.a].push(c.b);ady[c.b].push(c.a);}
  const orden=[],Q=M.entrada>=0?[M.entrada]:[],vis=new Set(Q);
  while(Q.length){const u=Q.shift();orden.push(u);for(const v of ady[u].slice().sort((a,b)=>a-b))if(!vis.has(v)){vis.add(v);Q.push(v);}}
  for(const r of S)if(!vis.has(r.id))orden.push(r.id);
  const z=k===1?orden.map((id,i)=>[S.find(r=>r.id===id),i]).map(([r,i])=>({n:'Sala '+(i+1),x:r.x,y:r.y,w:r.w,h:r.h,luz:''})):[];
  return norm({m:cueva&&bordesCueva(M,casilla_m)||s,z:cueva?[]:z,l:[],amb:2});
}
/* las casas de un asentamiento (cuatro paredes y una puerta cada una) y la hoguera de un campamento. Con más casas de las que caben en un plano, ninguna: a medias engañaría */
function deExterior(M,casilla_m){
  const m=[],l=[];
  if(M.tipo==='asentamiento'){const E=M.edificios||[];if(!E.length||E.length*6>MAX.m)return null;
    for(const e of E){const c=Math.cos(e.ang),s=Math.sin(e.ang),P=(u,v)=>[(e.x+u*c-v*s)/casilla_m,(e.y+u*s+v*c)/casilla_m],w=e.w/2,h=e.h/2,g=Math.min(.75,w*.6);
      const T=(t,a,b)=>m.push([t,...P(...a),...P(...b),0]);
      T('m',[-w,-h],[w,-h]);T('m',[w,-h],[w,h]);T('m',[-w,-h],[-w,h]);T('m',[-w,h],[-g,h]);T('p',[-g,h],[g,h]);T('m',[g,h],[w,h]);}}
  else if(M.fogata)l.push({x:M.fogata.x/casilla_m,y:M.fogata.y/casilla_m,k:'hoguera'});
  return m.length||l.length?norm({m,z:[],l,amb:2}):null;
}
// el plano de cualquier mapa del Generador de mapas, o null si no hay nada que poner
const deGenerador=(M,casilla_m=1.5)=>M?M.tipo==='mazmorra'?deMazmorra(M,casilla_m):deExterior(M,casilla_m):null;
/* ---------- línea de visión y paso ---------- */
// ¿el segmento a→b toca el tramo s? Tocar un extremo cuenta (las esquinas cierran); salir de una pared en la que ya se está, no
function cruza(ax,ay,bx,by,s){
  const dx=bx-ax,dy=by-ay,p=dx*(s[2]-ay)-dy*(s[1]-ax),q=dx*(s[4]-ay)-dy*(s[3]-ax);if(p>E&&q>E||p<-E&&q<-E)return false;
  const ux=s[3]-s[1],uy=s[4]-s[2],a=ux*(ay-s[2])-uy*(ax-s[1]),b=ux*(by-s[2])-uy*(bx-s[1]);if(a>-E&&a<E)return false;if(a>0&&b>E||a<0&&b<-E)return false;
  return true;
}
/* los tramos que cortan (la vista o el paso), repartidos por las casillas que tocan: un rayo solo mira los de las casillas por las que pasa. Se guarda con cada plano. `ver` vale tal cual para la luz; a
   quien mira se le suman las ventanas que tiene lejos (lejanas), que dependen de dónde esté */
const IDX=new WeakMap();
const reparte=(L,cols,filas)=>{const m=new Map();for(const s of L){
    const x0=Math.max(0,Math.ceil(s[1]-E)-1),x1=Math.min(cols-1,Math.floor(s[3]+E)),y0=Math.max(0,Math.ceil(Math.min(s[2],s[4])-E)-1),y1=Math.min(filas-1,Math.floor(Math.max(s[2],s[4])+E));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const k=y*cols+x,l=m.get(k);if(l)l.push(s);else m.set(k,[s]);}}return m;};
function indice(p,cols,filas){
  let o=IDX.get(p);if(o&&o.cols===cols&&o.filas===filas)return o;
  const M=n=>cosas(p).filter(e=>bloqueo(e)&n).flatMap(caras),tapan=[...p.m.filter(s=>!dejaVer(s)),...M(2)];
  o={cols,filas,tapan,ver:reparte(tapan,cols,filas),pasar:reparte([...p.m.filter(s=>!dejaPasar(s)),...M(1)],cols,filas),vent:p.m.filter(s=>s[0]==='v'&&dejaVer(s)),bits:null,niv:null,nudos:null};IDX.set(p,o);return o;
}
/* el plano para lo que alumbra desde (x, y): sin el objeto que tapa la vista en cuyo centro está esa luz, que si no la encerraría (una estatua que brilla). Casi siempre, el mismo */
const LIBRE=new WeakMap();
function sinEncierro(p,x,y){
  const S=cosas(p).filter(e=>Math.hypot(e.x-x,e.y-y)<.3&&bloqueo(e)&2);if(!S.length)return p;
  let M=LIBRE.get(p);if(!M)LIBRE.set(p,M=new Map());const k=x+','+y;if(!M.has(k))M.set(k,{...p,e:cosas(p).filter(e=>!S.includes(e))});return M.get(k);
}
// las ventanas por las que no se ve desde ninguno de esos puntos, por estar lejos
const lejanas=(p,I,ojos)=>{const v=p.vent??VENT;return v?I.vent.filter(s=>ojos.every(([x,y])=>aTramo(s,x,y).d>v+E)):[];};
// ¿cae (x, y) en el cono que se abre desde (cx, cy) hacia `dir`? null si se abarca todo
function conoDe(cx,cy,dir,ang){
  if(dir==null||!(ang<360))return null;const a=dir*Math.PI/180,u=Math.sin(a),v=-Math.cos(a),c=Math.cos(ang*Math.PI/360)-E;
  return (x,y)=>(x-cx)*u+(y-cy)*v>=c*Math.hypot(x-cx,y-cy);
}
// ¿algo del índice corta el camino recto de a a b?
function corte(I,m,ax,ay,bx,by){
  if(!m.size)return false;
  let x=Math.floor(ax),y=Math.floor(ay);const x1=Math.floor(bx),y1=Math.floor(by),dx=bx-ax,dy=by-ay,sx=dx>0?1:-1,sy=dy>0?1:-1;
  const ix=dx?Math.abs(1/dx):Infinity,iy=dy?Math.abs(1/dy):Infinity;let tx=dx?(dx>0?x+1-ax:ax-x)*ix:Infinity,ty=dy?(dy>0?y+1-ay:ay-y)*iy:Infinity;
  for(let n=Math.abs(x1-x)+Math.abs(y1-y)+2;n>0;n--){
    const l=x>=0&&y>=0&&x<I.cols&&y<I.filas&&m.get(y*I.cols+x);if(l)for(const s of l)if(cruza(ax,ay,bx,by,s))return true;
    if(x===x1&&y===y1)return false;
    if(tx<ty){x+=sx;tx+=ix;}else{y+=sy;ty+=iy;}
    if(Math.min(tx,ty)===Infinity&&!(x===x1&&y===y1))return false;}
  return false;
}
const MUESTRAS=[[.5,.5],[.14,.14],[.86,.14],[.14,.86],[.86,.86]];
// ¿se ve algo de la casilla (i, j) desde alguno de los ojos? con: solo lo que cae en ese cono; mas: otros tramos que también cortan
const seVe=(I,ojos,i,j,con,mas)=>{for(const [fx,fy] of MUESTRAS){if(con&&!con(i+fx,j+fy))continue;for(const [ox,oy] of ojos)if(!corte(I,I.ver,ox,oy,i+fx,j+fy)&&!(mas&&corte(I,mas,ox,oy,i+fx,j+fy)))return true;}return false;};
const ojosDe=(x,y,t)=>t<=1?[[x+.5,y+.5]]:[[x+.5,y+.5],[x+t-.5,y+.5],[x+.5,y+t-.5],[x+t-.5,y+t-.5]];
// lo que alumbra una luz de verdad: {b, p, a}, con la apertura en grados (360, alrededor)
const radios=l=>{const f=fuente(l.k);return {b:l.b??f.b,p:l.p??f.p,a:l.a??f.a??360};};
/* la luz de cada casilla: 2 luz, 1 penumbra, 0 a oscuras, -1 oscuridad mágica. `otras`: las luces que llevan las criaturas, con la misma forma */
function niveles(p,cols,filas,otras=[]){
  const I=indice(p,cols,filas),viva=l=>!l.off,osc=l=>!!fuente(l.k).osc;
  const cada=(l,R,f)=>{const I=indice(sinEncierro(p,l.x,l.y),cols,filas),ojo=[[l.x,l.y]],con=conoDe(l.x,l.y,l.g||0,radios(l).a),lx=Math.floor(l.x),ly=Math.floor(l.y);for(let y=Math.max(0,Math.floor(l.y-R-1));y<Math.min(filas,l.y+R+1);y++)for(let x=Math.max(0,Math.floor(l.x-R-1));x<Math.min(cols,l.x+R+1);x++){
    const d=Math.hypot(x+.5-l.x,y+.5-l.y);if(d<=R+.3)f(y*cols+x,d,()=>seVe(I,ojo,x,y,x===lx&&y===ly?null:con));}};
  const alumbra=(n,L)=>{for(const l of L){const r=radios(l);cada(l,r.b+r.p,(i,d,ve)=>{const v=r.b&&d<=r.b+.3?2:1;if(n[i]<v&&ve())n[i]=v;});}return n;};
  if(!I.niv){I.niv=new Int8Array(cols*filas).fill(p.amb);   // lo que no cambia mientras las criaturas se mueven: se calcula una vez
    for(const z of p.z)if(z.luz!=='')for(let y=z.y;y<Math.min(filas,z.y+z.h);y++)for(let x=z.x;x<Math.min(cols,z.x+z.w);x++)I.niv[y*cols+x]=z.luz;
    alumbra(I.niv,luces(p).filter(l=>viva(l)&&!osc(l)));}
  const O=otras.filter(viva),n=alumbra(I.niv.slice(),O.filter(l=>!osc(l)));
  for(const l of [...p.l.filter(viva),...O])if(osc(l))cada(l,radios(l).b,(i,d,ve)=>{if(ve())n[i]=-1;});
  return n;
}
/* las casillas que ve una criatura de tam×tam con la esquina en (x, y): Uint8Array de 0 y 1. o: {r: hasta dónde (casillas), alc: hasta dónde llegan sus ojos (la ciega, no cuenta), osc: visión en la
   oscuridad, ciega: la ciega o la verdadera, dir: hacia dónde mira y ang: cuántos grados abarca (si falta, el cono del plano); sin dir, alrededor}, niv: los niveles de luz. Lo que ocupa se ve siempre */
function vista(p,cols,filas,{x,y,tam=1,r=LADO,alc=LADO*2,osc=0,ciega=0,dir,ang=p.cono??CONO},niv){
  r=Math.ceil(r);const v=new Uint8Array(cols*filas),I=indice(p,cols,filas),ojos=ojosDe(x,y,tam),con=conoDe(x+tam/2,y+tam/2,dir,ang),lej=lejanas(p,I,ojos),mas=lej.length?reparte(lej,cols,filas):null,d1=(c,a)=>Math.max(a-c,0,c-(a+tam-1));
  for(let j=Math.max(0,y-r);j<=Math.min(filas-1,y+tam-1+r);j++)for(let i=Math.max(0,x-r);i<=Math.min(cols-1,x+tam-1+r);i++){
    const d=Math.hypot(d1(i,x),d1(j,y)),k=j*cols+i;if(d>r+.3)continue;if(!d){v[k]=1;continue;}
    if(d<=ciega+.3){if(seVe(I,ojos,i,j,null,mas))v[k]=1;}
    else if(d<=alc+.3&&(niv[k]>=1||niv[k]===0&&d<=osc+.3)&&seVe(I,ojos,i,j,con,mas))v[k]=1;}
  return v;
}
// hasta dónde llega un rayo desde (ox, oy) hacia (ux, uy), sin pasar de tm. Si el punto está sobre un tramo, ese no lo para
function rayo(I,mapas,ox,oy,ux,uy,tm){
  let x=Math.floor(ox),y=Math.floor(oy),b=tm;const sx=ux>0?1:-1,sy=uy>0?1:-1,ix=ux?Math.abs(1/ux):Infinity,iy=uy?Math.abs(1/uy):Infinity;let tx=ux?(ux>0?x+1-ox:ox-x)*ix:Infinity,ty=uy?(uy>0?y+1-oy:oy-y)*iy:Infinity;
  for(;;){
    if(x>=0&&y>=0&&x<I.cols&&y<I.filas)for(const m of mapas){const l=m.get(y*I.cols+x);if(l)for(const s of l){
      const vx=s[3]-s[1],vy=s[4]-s[2],D=ux*vy-uy*vx;if(D<1e-9&&D>-1e-9)continue;const px=s[1]-ox,py=s[2]-oy,t=(px*vy-py*vx)/D,w=(px*uy-py*ux)/D;if(t>1e-6&&t<b&&w>-1e-6&&w<1+1e-6)b=t;}}
    if(Math.min(tx,ty)>=b)return b;
    if(tx<ty){x+=sx;tx+=ix;}else{y+=sy;ty+=iy;}}
}
// los puntos donde cambia lo que se ve: los extremos de lo que tapa y los cruces entre dos tramos
function nudosDe(I){
  if(I.nudos)return I.nudos;const M=new Map(),mete=(x,y)=>M.set(r3(x)+','+r3(y),[x,y]);for(const s of I.tapan){mete(s[1],s[2]);mete(s[3],s[4]);}
  for(const l of I.ver.values())for(let i=1;i<l.length;i++)for(let j=0;j<i;j++){const a=l[i],b=l[j],ax=a[3]-a[1],ay=a[4]-a[2],bx=b[3]-b[1],by=b[4]-b[2],D=ax*by-ay*bx;if(Math.abs(D)<1e-9)continue;
    const px=b[1]-a[1],py=b[2]-a[2],t=(px*by-py*bx)/D,w=(px*ay-py*ax)/D;if(t>.001&&t<.999&&w>.001&&w<.999)mete(a[1]+ax*t,a[2]+ay*t);}
  return I.nudos=[...M.values()];
}
/* lo que se abarca desde el punto (x, y), como polígono [[x, y]…]: para dibujar una luz o un cono de visión sin escalones. r, hasta dónde; dir y ang, el cono (sin dir, alrededor); luz:true, es una luz
   (las ventanas la dejan pasar desde lejos). No cuenta si está oscuro, solo lo que tapa. Se recorta al tablero */
function poligono(p,cols,filas,{x,y,r=LADO,dir,luz,ang=luz?360:p.cono??CONO}={}){
  if(luz)p=sinEncierro(p,x,y);r=Math.min(r,LADO*2);const I=indice(p,cols,filas),L=luz?[]:lejanas(p,I,[[x,y]]),mapas=L.length?[I.ver,reparte(L,cols,filas)]:[I.ver],G=Math.PI/180,todo=dir==null||!(ang<360),a0=todo?0:(dir-ang/2)*G,A=todo?Math.PI*2:ang*G,T=[];
  const dentro=x>=0&&y>=0&&x<=cols&&y<=filas,mete=a=>{a=((a-a0)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);if(a<=A)T.push(a);};
  const nudo=(u,v)=>{const dx=u-x,dy=v-y;if(dx*dx+dy*dy>r*r+E||!dx&&!dy)return;const a=Math.atan2(dx,-dy);mete(a-2e-5);mete(a+2e-5);};
  for(const [u,v] of nudosDe(I))nudo(u,v);for(const s of L){nudo(s[1],s[2]);nudo(s[3],s[4]);}
  if(dentro)for(const [u,v] of [[0,0],[cols,0],[cols,filas],[0,filas]])nudo(u,v);
  const n=Math.ceil(A/(4*G));for(let i=0;i<(todo?n:n+1);i++)T.push(A*i/n);   // el arco
  T.sort((a,b)=>a-b);
  const P=todo?[]:[[r3(x),r3(y)]];
  for(const t of T){const a=a0+t,u=Math.sin(a),v=-Math.cos(a);let tm=r;if(dentro){if(u)tm=Math.min(tm,((u>0?cols:0)-x)/u);if(v)tm=Math.min(tm,((v>0?filas:0)-y)/v);}
    const d=rayo(I,mapas,x,y,u,v,Math.max(0,tm)),q=[r3(x+u*d),r3(y+v*d)],b=P[P.length-1];if(b&&b[0]===q[0]&&b[1]===q[1])continue;
    const c=P[P.length-2];if(c&&b&&P.length>(todo?2:3)){const X=q[0]-c[0],Y=q[1]-c[1],h=Math.hypot(X,Y),k=(b[0]-c[0])*X+(b[1]-c[1])*Y;if(h&&Math.abs(X*(b[1]-c[1])-Y*(b[0]-c[0]))/h<.002&&k>=0&&k<=h*h)P.pop();}   // sobra: está en la misma recta
    P.push(q);}
  return P;
}
/* de cada casilla, si se puede pasar a la de la derecha (1), la de abajo (2) y las diagonales de abajo a la derecha (4) y a la izquierda (8). Un bit puesto: cortado */
function pasos(p,cols,filas){
  const I=indice(p,cols,filas);if(I.bits)return I.bits;const b=new Uint8Array(cols*filas);
  if(I.pasar.size)for(let y=0;y<filas;y++)for(let x=0;x<cols;x++){let v=0;[[1,0,1],[0,1,2],[1,1,4],[-1,1,8]].forEach(([dx,dy,k])=>{if(corte(I,I.pasar,x+.5,y+.5,x+dx+.5,y+dy+.5)||corte(I,I.pasar,x+dx+.5,y+dy+.5,x+.5,y+.5))v|=k;});b[y*cols+x]=v;}
  return I.bits=b;
}
function cabePaso(b,cols,x,y,dx,dy,t){
  for(let j=0;j<t;j++)for(let i=0;i<t;i++){let a=x+i,c=y+j,ex=dx,ey=dy;if(ey<0||ey===0&&ex<0){a+=ex;c+=ey;ex=-ex;ey=-ey;}
    if(b[c*cols+a]&(ey===0?1:ex===0?2:ex>0?4:8))return false;}
  if(t>1){const X=x+dx,Y=y+dy;for(let j=0;j<t;j++)for(let i=0;i<t;i++){const v=b[(Y+j)*cols+X+i];if(i<t-1&&v&1||j<t-1&&v&2)return false;}}   // ni con una pared por el medio
  return true;
}
/* a cuántas casillas queda andando cada una (las diagonales cuentan una) para una criatura de tam×tam en (x, y): {d: Int16Array (-1, no se llega), de: de dónde se viene}. max: no buscar más lejos */
function distancias(p,cols,filas,{x,y,tam=1,max=32000}){
  const b=pasos(p,cols,filas),d=new Int16Array(cols*filas).fill(-1),de=new Int32Array(cols*filas).fill(-1),Q=[y*cols+x];d[Q[0]]=0;
  for(let q=0;q<Q.length;q++){const k=Q[q],i=k%cols,j=(k-i)/cols;if(d[k]>=max)continue;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const X=i+dx,Y=j+dy;if(X<0||Y<0||X+tam>cols||Y+tam>filas)continue;const n=Y*cols+X;
      if(d[n]>=0||!cabePaso(b,cols,i,j,dx,dy,tam))continue;d[n]=d[k]+1;de[n]=k;Q.push(n);}}
  return {d,de};
}
// las casillas del camino hasta (x, y), sin la de salida: [{x, y}…]; null si no se llega
function camino(D,cols,x,y){let k=y*cols+x;if(D.d[k]<0)return null;const r=[];while(D.de[k]>=0){r.push({x:k%cols,y:Math.floor(k/cols)});k=D.de[k];}return r.reverse();}
/* lo que ven los jugadores de un plano, para dibujarlo en la mesa: la puerta secreta es pared, y una pared traspasable, una como las demás. `vista(x, y)`: solo lo que toca una casilla que ya conocen */
function publico(p,visto){
  return p.m.filter(s=>{if(!visto)return true;const L=Math.hypot(s[3]-s[1],s[4]-s[2]),n=Math.ceil(L*2),ux=(s[3]-s[1])/L*.3,uy=(s[4]-s[2])/L*.3;
    for(let i=0;i<=n;i++){const x=s[1]+(s[3]-s[1])*i/n,y=s[2]+(s[4]-s[2])*i/n;for(const [a,b] of [[-uy,ux],[uy,-ux]])if(visto(Math.floor(x+a),Math.floor(y+b)))return true;}return false;})
    .map(s=>s[0]==='s'?(s[5]===1?['p',...s.slice(1)]:['m',...s.slice(1,5)]):s[0]==='m'&&s[5]===1?s.slice(0,5):s);
}
/* el dibujo de los tramos en SVG, en casillas. Cada clase se distingue por su forma, no solo por el color: pared, línea gruesa; traspasable, línea de puntos; baja, línea fina con travesaños, como una verja; puerta, hoja con marco (girada si está abierta, con un
   cerrojo si tiene llave); secreta, hoja a rayas; ventana, doble línea (rellena con los postigos). pulsa:true, con una zona invisible más ancha para acertar con el puntero */
function svg(m,{pulsa}={}){
  const F=r3,li=(c,x1,y1,x2,y2,x='')=>`<path class="${c}" d="M${F(x1)} ${F(y1)}L${F(x2)} ${F(y2)}"${x}/>`;
  let a='',b='',h='';
  m.forEach((s,i)=>{const [t,x1,y1,x2,y2,e]=s,L=Math.hypot(x2-x1,y2-y1),u=(x2-x1)/L,v=(y2-y1)/L;
    if(t==='m'&&e===1){a+=li('pl-tb',x1,y1,x2,y2);b+=li('pl-t',x1,y1,x2,y2);}
    else if(t==='m'&&e===2){const n=Math.max(1,Math.round(L/.4)),d=Array.from({length:n},(_,i)=>{const k=L*(i+.5)/n,x=x1+u*k,y=y1+v*k;return `M${F(x-v*.13)} ${F(y+u*.13)}L${F(x+v*.13)} ${F(y-u*.13)}`;}).join('');
      a+=li('pl-wb',x1,y1,x2,y2)+`<path class="pl-wb" d="${d}"/>`;b+=li('pl-w',x1,y1,x2,y2)+`<path class="pl-w" d="${d}"/>`;}
    else if(t==='m'){a+=li('pl-b',x1,y1,x2,y2);b+=li('pl-m',x1,y1,x2,y2);}
    else{
      const mx=(x1+x2)/2,my=(y1+y2)/2,g=.09,jambas=[[x1,y1],[x2,y2]].map(([x,y])=>li('pl-j',x-v*g*1.6,y+u*g*1.6,x+v*g*1.6,y-u*g*1.6)).join('');
      if(t==='v')b+=(e===1?'':e===2?li('pl-vp',x1,y1,x2,y2):[-1,1].map(k=>li('pl-v',x1-v*g*k,y1+u*g*k,x2-v*g*k,y2+u*g*k)).join(''))+jambas;
      else{const c=t==='s'?'pl-s':'pl-p';
        b+=(e===1?li(c+' ab',x1,y1,x1-v*L*.9+u*L*.25,y1+u*L*.9+v*L*.25):li(c+'b',x1,y1,x2,y2)+li(c,x1,y1,x2,y2))+jambas+(e===2?`<circle class="pl-k" cx="${F(mx)}" cy="${F(my)}" r=".14"/>`:'');}
      if(pulsa)h+=li('pl-h',x1,y1,x2,y2,` data-pl="${i}"`);}
  });
  return a+b+h;
}
/* los objetos en SVG, en casillas. todos:true, también los que solo ve el máster; visto(x, y), solo los de una casilla que ya conocen; como(objeto): 'no', no se dibuja; otro texto, su clase. vivo:true, los dibuja el lienzo (vivo) y medios:true, los que son un vídeo los pone MapaVideo: aquí solo queda su sitio, para señalarlos. Cada dibujo va una vez en <defs> y se repite con <use>. Los ocultos a los jugadores llevan un marco a rayas y un ojo tachado (data-ojo) */
const estilo=p=>p.est==='color'||p.est==='pintado'?p.est:'tinta';
const OJO='<circle r=".21"/><path d="M-.13 0Q0 -.13 .13 0Q0 .13 -.13 0M-.11 .11L.11 -.11"/>',ojo=(e,i)=>{const [w,h]=mide(e);return `<rect class="pl-oco" x="${r3(e.x-w/2)}" y="${r3(e.y-h/2)}" width="${r3(w)}" height="${r3(h)}"/><g class="pl-ojo" data-ojo="${i}" transform="translate(${r3(e.x+w/2-.1)} ${r3(e.y-h/2+.1)})">${OJO}</g>`;};
const escribe=t=>t.replace(/[&<>"]/g,q=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[q]);
const letra=(n,est)=>`<g class="pl-le t-${est}"><circle r=".42"/><text font-size="${[.6,.48,.35][Math.min(n.length,LETRAS)-1]}">${escribe(n)}</text></g>`;
function svgCosas(p,{todos,visto,como,vivo:vv,medios:mm}={}){
  const est=estilo(p),D=new Set(),o=cosas(p).map((e,i)=>{if(e.oc&&!todos||visto&&!visto(Math.floor(e.x),Math.floor(e.y)))return '';const cl=como?como(e):'';if(cl==='no')return '';const c='pl-o'+(e.oc?' oc':'')+(vv&&!conTexto(e.k)?' pl-vv':'')+(cl?' '+cl:''),fin=e.oc&&!cl?ojo(e,i):'';
    if(e.k==='texto')return `<text class="${c} t-${est}" data-ob="${i}" x="${e.x}" y="${e.y}" font-size="${r3(e.t*.5)}">${escribe(e.n)}</text>`+fin;
    if(e.k==='letra')return `<g class="${c}" data-ob="${i}" transform="translate(${e.x} ${e.y}) scale(${e.t})">${letra(e.n,est)}</g>`+fin;
    if(elemento(e.k).propio)return `<g class="${c.replace(' pl-vv','')}" data-ob="${i}" transform="translate(${e.x} ${e.y})${e.g?` rotate(${e.g})`:''} scale(${e.t})">${mm&&window.ObjetosMapa.esVideo(elemento(e.k))?'<rect x="-.5" y="-.5" width="1" height="1" fill="none"/>':window.ObjetosMapa.imagen(elemento(e.k))}</g>`+fin;
    const k=e.k+(apagado(p,e)?'-x':'');D.add(k);return `<use class="${c}" data-ob="${i}" href="#ob-${est}-${k}" transform="translate(${e.x} ${e.y})${e.g?` rotate(${e.g})`:''} scale(${e.t})"/>`+fin;}).join('');
  return (D.size?`<defs>${[...D].map(k=>`<g id="ob-${est}-${k}" class="ob-${est}">${window.ObjetosMapa.dibujo(...(k.endsWith('-x')?[k.slice(0,-2),est,'-o']:[k,est]))}</g>`).join('')}</defs>`:'')+o;
}
/* ¿hace falta el lienzo de lo que se mueve? Con él, todos los objetos van en el lienzo, también los quietos: así se tapan unos a otros en su orden. Las imágenes y los vídeos del máster no caben en él y van encima, sueltos (imagenes y medios): con una, los demás también van al lienzo, para que en la mesa quede como aquí */
const anima=p=>efectos(p).length>0||cosas(p).some(e=>elemento(e.k).propio)||!p.quieto&&cosas(p).some(e=>vive(e.k)&&!apagado(p,e));
/* la escena para MapaVivo: los objetos y los efectos que tocan, o null. Mismas opciones que svgCosas. Lo que va a los jugadores no lleva los nombres de los efectos ni lo que tapa la niebla */
function vivo(p,{todos,visto,como}={}){
  if(!anima(p))return null;const S=x=>x&&x!=='no'?.3:1,ob=[],fx=[];
  for(const e of cosas(p)){if(conTexto(e.k)||elemento(e.k).propio||e.oc&&!todos||visto&&!visto(Math.floor(e.x),Math.floor(e.y)))continue;const c=como?como(e):'';if(c!=='no')ob.push([e.k,e.x,e.y,e.t,e.g||0,S(c)*(e.oc?.75:1),apagado(p,e)?1:0]);}
  for(const f of efectos(p)){const c=celdas(f).filter(q=>!visto||visto(...q)).flat();if(c.length)fx.push([f.k,c,...(f.col?[f.col]:[])]);}
  return ob.length||fx.length?{est:estilo(p),...(p.quieto?{q:1}:{}),ob,fx}:null;
}
/* los objetos que son una imagen o un vídeo del máster, con el sitio de su dibujo ya ajustado (z, dx, dy): [{x: el objeto del catálogo, k, o: [x, y, tamaño, giro] en casillas, a: su opacidad}]. Mismas opciones que svgCosas */
function colocadas(p,{visto,todos,como}={}){
  return cosas(p).flatMap(e=>{const x=elemento(e.k);if(!x.propio||e.oc&&!todos||visto&&!visto(Math.floor(e.x),Math.floor(e.y)))return [];const c=como?como(e):'';if(c==='no')return [];
    const a=(e.g||0)*Math.PI/180,X=(x.dx||0)*e.t,Y=(x.dy||0)*e.t;return [{x,k:e.k,o:[r3(e.x+X*Math.cos(a)-Y*Math.sin(a)),r3(e.y+X*Math.sin(a)+Y*Math.cos(a)),r3(e.t*(x.z||1)),e.g||0],a:(c?.3:1)*(e.oc?.75:1)}];});
}
/* las imágenes que ven los jugadores, para la mesa, cada una una vez: [{src, o: [[x, y, tamaño, giro]…]}]. x, y y tamaño son los de la imagen, no los del hueco. Los vídeos van en medios */
function imagenes(p,visto){
  const M=new Map();for(const {x,k,o} of colocadas(p,{visto})){if(window.ObjetosMapa.esVideo(x))continue;if(!M.has(k))M.set(k,{src:x.c||x.u,o:[]});M.get(k).o.push(o);}
  return [...M.values()];
}
/* lo que pone MapaVideo, por alturas: {fondo, medio, sobre, q?}, o null si no hay nada. d: {W, H, X, Y}, lo que mide la imagen del mapa en casillas y dónde cae A1 en ella; y las mismas opciones que
   svgCosas. Cada pieza, en tanto por ciento del mapa. Con niebla (tapa:true) los efectos van todos bajo las fichas: así la niebla los tapa donde no se ha descubierto */
function medios(p,{W,H,X=0,Y=0,tapa,...o}){
  const esV=window.ObjetosMapa.esVideo,pc=v=>r3(v*100),obs=colocadas(p,o).filter(c=>esV(c.x)).map(({x,o:[cx,cy,t,g],a})=>({src:x.u,v:1,x:pc((X+cx-t/2)/W),y:pc((Y+cy-t/2)/H),w:pc(t/W),h:pc(t/H),...(g?{g}:{}),...(a<1?{o:r3(a)}:{}),f:'contain',rep:1}));
  const todo=(q,f)=>({src:q.u,...(esV(q)?{v:1}:{}),x:0,y:0,w:100,h:100,...(q.o?{o:q.o/100}:{}),...(q.m?{m:q.m}:{}),f}),E=p.quieto?[]:encima(p),bajo=q=>!!q.b||!!tapa;
  const r={fondo:p.vid&&!p.quieto?[todo(p.vid,'fill')]:[],medio:[...obs,...E.filter(bajo).map(q=>todo(q,'cover'))],sobre:E.filter(q=>!bajo(q)).map(q=>todo(q,'cover')),...(p.quieto?{q:1}:{})};
  return r.fondo.length||r.medio.length||r.sobre.length?r:null;
}
/* lo que llega a la mesa como imagen: los objetos (si alguno se mueve van aparte, en `vivo`) y los tramos, con el estilo del plano. En la app, los tramos van siempre con sus colores de trabajo (svg), que se distinguen de un vistazo */
function svgMesa(p,visto){const t=svg(publico(p,visto).filter(s=>p.dib||s[0]!=='m'));return svgCosas(p,{visto,como:anima(p)?e=>conTexto(e.k)?'':'no':null})+(t&&estilo(p)==='tinta'?`<g class="pl-tinta">${t}</g>`:t);}
/* ---------- la leyenda ---------- */
// el dibujo de un tipo de elemento (el `k` de capas), centrado en 0, 0 y de una casilla de lado. trabajo:true, las puertas y ventanas con los colores que tienen en la app (svg)
function icono(k,est='tinta',trabajo){
  if(k==='z')return '<rect class="pl-iz" x="-.4" y="-.3" width=".8" height=".6"/>';
  if(TRAMO[k]){const t=svg([[k[0],-.45,0,.45,0,+k[1]||0]]);return est==='tinta'&&!trabajo?`<g class="pl-tinta">${t}</g>`:t;}
  if(efecto(k))return efecto(k).i;
  if(elemento(k)&&elemento(k).propio){const x=elemento(k);return trabajo||x.c?window.ObjetosMapa.imagen(x,true):`<image href="${window.ObjetosMapa.REPUESTO}" x="-.5" y="-.5" width="1" height="1"/>`;}   // en la leyenda de la mesa, que es una imagen, solo cabe lo que ya se tiene: la copia
  if(!elemento(k))return `<circle class="pl-il${fuente(k).osc?' osc':''}" r=".3"/>`;
  if(k==='letra')return letra('A',est);
  return k==='texto'?`<text class="pl-o t-${est}" font-size=".7">Aa</text>`:`<g class="ob-${est}">${window.ObjetosMapa.dibujo(k,est)}</g>`;
}
/* lo que sale en la leyenda del mapa, por orden alfabético: [{k, n, oc?}]. Sin los rótulos ni las letras, que se leen solos, y vacía mientras no haya ningún objeto. Para los jugadores, ni lo oculto ni lo que
   tapa la niebla (visto): su nombre ya sería una pista. todos:true, la del máster: también lo oculto (oc) y las puertas secretas */
function leyenda(p,{visto,todos}={}){
  const V=new Map();for(const e of cosas(p))if(!conTexto(e.k)&&(todos||!e.oc)&&(!visto||visto(Math.floor(e.x),Math.floor(e.y))))V.set(e.k,!!e.oc&&V.get(e.k)!==false);
  if(!V.size)return [];
  const T=todos?p.m:publico(p,visto),L=['p','s','v'].filter(k=>T.some(s=>s[0]===k)).map(k=>({k,n:TRAMO[k][1]}));
  return [...L,...[...V].map(([k,oc])=>({k,n:elemento(k).n,...(oc?{oc}:{})}))].sort((a,b)=>a.n.localeCompare(b.n,'es'));
}
// dónde va: una esquina del mapa ('se', abajo a la derecha, si no se dice otra)
const ESQUINAS=[['se','Abajo a la derecha'],['so','Abajo a la izquierda'],['ne','Arriba a la derecha'],['no','Arriba a la izquierda']],esquina=p=>p.ley||'se';
// quién la ve: 'yo' (el máster) o 'mesa' (los jugadores), cada uno por su lado
const veLeyenda=(p,q)=>p.leyno!=='todos'&&p.leyno!==q;
function ponLeyenda(p,q,si){const no=['yo','mesa'].filter(x=>x===q?!si:!veLeyenda(p,x));return norm({...p,leyno:no.length>1?'todos':no[0]});}
/* la leyenda, como la de los manuales: un recuadro de pergamino con marco doble y una columna de casillas con su dibujo. {w, h, g}, o null. Pasa a otra columna cada 14 */
function cajaLeyenda(p,o={}){
  const L=veLeyenda(p,o.todos?'yo':'mesa')?leyenda(p,o):[],F=52,est=estilo(p);if(!L.length)return null;
  const cols=Math.ceil(L.length/14),filas=Math.ceil(L.length/cols),an=Math.max(...L.map(x=>x.n.length))*13.5+F+34,w=Math.round(cols*an+42),h=filas*F+52,tinta='#22313d';
  const adorno=(x,y,a,b)=>`<path transform="translate(${x} ${y}) scale(${a} ${b})" d="M0 0H22Q12 3 11 11Q3 12 0 22Z" fill="${tinta}"/>`;
  return {w,h,g:`<rect x="2" y="2" width="${w-4}" height="${h-4}" fill="#e8dcbd" stroke="${tinta}" stroke-width="4"/><rect x="9" y="9" width="${w-18}" height="${h-18}" fill="#efe5ca" stroke="${tinta}" stroke-width="1.5"/>${adorno(9,9,1,1)+adorno(w-9,9,-1,1)+adorno(9,h-9,1,-1)+adorno(w-9,h-9,-1,-1)}${
    L.map((x,i)=>{const cx=26+Math.floor(i/filas)*an,cy=26+(i%filas)*F;return `<rect x="${cx}" y="${cy}" width="${F}" height="${F}" fill="${est==='tinta'?'#dccfab':'#c9bd9c'}" stroke="${tinta}" stroke-width="2.5"/><g transform="translate(${cx+F/2} ${cy+F/2}) scale(43)">${icono(x.k,est,o.todos)}</g>${
      x.oc?`<g class="pl-ojo" transform="translate(${cx+F-9} ${cy+10}) scale(42)">${OJO}</g>`:''}<text class="pl-ley" x="${cx+F+14}" y="${cy+F/2}">${x.n}</text>`;}).join('')}`};
}
// suelta, como imagen para la mesa: {w, h, svg}
function svgLeyenda(p,visto){const c=cajaLeyenda(p,{visto});return c&&{w:c.w,h:c.h,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${c.w}" height="${c.h}" viewBox="0 0 ${c.w} ${c.h}"><style>${CSS}</style>${c.g}</svg>`};}
// sobre el mapa del máster, en su esquina: el mapa ocupa W×H casillas desde (x0, y0). De un tamaño que se lea con el mapa entero a la vista, sin pasar de media imagen
function leyendaEn(p,x0,y0,W,H){
  const c=cajaLeyenda(p,{todos:true});if(!c)return '';const q=esquina(p),k=Math.min(Math.min(W,H)*.05/52,H*.7/c.h,W*.5/c.w),w=r3(c.w*k),h=r3(c.h*k),m=Math.min(W,H)*.015;
  return `<svg class="pl-leyenda" x="${r3(q[1]==='e'?x0+W-w-m:x0+m)}" y="${r3(q[0]==='s'?y0+H-h-m:y0+m)}" width="${w}" height="${h}" viewBox="0 0 ${c.w} ${c.h}">${c.g}</svg>`;
}
/* cómo se pintan los tramos y los objetos: el mismo estilo en la app y en la imagen que va a la ventana de mesa */
const CSS=`.pl-b,.pl-m,.pl-t,.pl-tb,.pl-w,.pl-wb,.pl-p,.pl-pb,.pl-s,.pl-sb,.pl-v,.pl-vp,.pl-j{fill:none;stroke-linecap:round}.pl-b{stroke:#120d06;stroke-width:.24}.pl-m{stroke:#e9c17a;stroke-width:.11}.pl-pb,.pl-sb{stroke:#120d06;stroke-width:.32;stroke-linecap:butt}`
  +`.pl-tb,.pl-t{stroke-dasharray:0 .3}.pl-tb{stroke:#120d06;stroke-width:.24}.pl-t{stroke:#e9c17a;stroke-width:.13}.pl-wb{stroke:#120d06;stroke-width:.13}.pl-w{stroke:#e9c17a;stroke-width:.05}`
  +`.pl-p{stroke:#d9843b;stroke-width:.2;stroke-linecap:butt}.pl-p.ab,.pl-s.ab{stroke-width:.12;stroke:#8fd07a}.pl-s{stroke:#c79bf0;stroke-width:.2;stroke-linecap:butt;stroke-dasharray:.14 .1}.pl-v{stroke:#8fd3ff;stroke-width:.07}.pl-vp{stroke:#5c7f96;stroke-width:.2}.pl-j{stroke:#120d06;stroke-width:.09}.pl-k{fill:#ffe08a;stroke:#120d06;stroke-width:.05}`
  +`.pl-tinta .pl-b{stroke:#22313d;stroke-width:.26}.pl-tinta .pl-m{stroke:#aab5bf;stroke-width:.12}.pl-tinta :is(.pl-tb,.pl-wb){stroke:#22313d}.pl-tinta :is(.pl-t,.pl-w){stroke:#fdfbf3}.pl-tinta :is(.pl-pb,.pl-sb){stroke:#22313d;stroke-width:.34}.pl-tinta :is(.pl-p,.pl-s){stroke:#fdfbf3;stroke-width:.24;stroke-dasharray:none}.pl-tinta :is(.pl-p,.pl-s).ab{stroke:#22313d;stroke-width:.08}`
  +`.pl-tinta .pl-v{stroke:#22313d;stroke-width:.05}.pl-tinta .pl-vp,.pl-tinta .pl-j{stroke:#22313d}.pl-tinta .pl-k{fill:#22313d;stroke:none}`
  +`.pl-o.oc{opacity:.75}.pl-o.pl-vv{opacity:0}.pl-o.pl-vv.avisa{opacity:1}.pl-oco{fill:none;stroke:#b3261e;stroke-width:.05;stroke-dasharray:.14 .1}.pl-ojo circle{fill:#b3261e;stroke:#fff;stroke-width:.03}.pl-ojo path{fill:none;stroke:#fff;stroke-width:.045;stroke-linecap:round}.pl-iz{fill:none;stroke:#22313d;stroke-width:.06;stroke-dasharray:.12 .08}.pl-il{fill:#ffcf5c;stroke:#22313d;stroke-width:.06}.pl-il.osc{fill:#3a1a5e}.pl-ley{font:26px Georgia,serif;fill:#22313d;dominant-baseline:central}`+window.ObjetosMapa.CSS
  +`text.pl-o{font-family:Georgia,serif;font-weight:700;text-anchor:middle;dominant-baseline:central;fill:#fff8e6;stroke:#1d140a;stroke-width:.09;paint-order:stroke}text.pl-o.t-tinta{fill:#22313d;stroke:#fdfbf3}.pl-le circle{fill:#1d140a;stroke:#fff8e6;stroke-width:.05}.pl-le text{font-family:Georgia,serif;font-weight:700;font-variant-numeric:lining-nums;text-anchor:middle;dominant-baseline:central;fill:#fff8e6}.pl-le.t-tinta circle{fill:#fdfbf3;stroke:#22313d}.pl-le.t-tinta text{fill:#22313d}`;
return {bloqueo,configura,suenan,EFECTOS,efecto,efectos,celdas,ponEfecto,borraEfecto,quitaEfecto,cambiaEfecto,efectoEn,flamea,luzDe,fuegoDe,luces,anima,vivo,imagenes,medios,encima,CSS,CAPAS,capas,capaT,tipoT,capaO,ocultaCosas,quitaTipo,conTexto,LETRAS,icono,leyenda,leyendaEn,svgLeyenda,ESQUINAS,esquina,veLeyenda,ponLeyenda,ELEMENTOS,ESTILOS,elemento,estilo,svgMesa,cosas,ponCosa,cambiaCosa,quitaCosa,cosaEn,mide,svgCosas,MAX,VENT,CONO,FUENTES,LUCES,PUERTAS,PAREDES,fuente,radios,vacio,norm,hay,dejaPasar,dejaVer,pon,trazo,parteEn,mueveVertice,vertices,corta,quita,tapia,cambia,habitacion,ponLuz,cambiaLuz,quitaLuz,cambiaZona,quitaZona,cerca,luzEn,lado,hueco,borraEn,
  reescala,fusiona,deGenerador,niveles,vista,poligono,distancias,camino,publico,svg};
})();
