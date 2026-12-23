window.Plano=(()=>{
/* El plano de un mapa: paredes, puertas, ventanas, habitaciones y luz. Puro: no toca el DOM ni el `state`; ninguna función cambia el plano que recibe, todas devuelven otro.
   Se DEFINE en la sección «Mapas» (js/mapas/gestor-mapas.js) y se guarda con el mapa (campos.plano de su nota, ver Notas); al usar el mapa pasa al campo opcional `plano` del mapa táctico
   (js/combate/mapas-tacticos-core.js), que es el que cambia en la partida (puertas abiertas, luces apagadas). Las coordenadas van en CASILLAS desde la esquina de A1.

   {m, z, l, e?, amb, dib?, viva?}
     m: [[tipo, x1, y1, x2, y2, estado]…], los tramos. tipo: 'm' pared, 'p' puerta, 's' puerta secreta (los jugadores ven pared), 'v' ventana.
        estado (puertas y ventanas): 0 cerrada, 1 abierta, 2 con llave (puerta) o con los postigos echados (ventana). Una ventana cerrada deja ver y no pasar.
     z: [{n, x, y, w, h, luz}], las habitaciones: un rectángulo de casillas con nombre y, si no es la del mapa, su luz ('' la del mapa, 0 a oscuras, 1 penumbra, 2 luz)
     l: [{x, y, k, off?, b?, p?, j?}], las luces: x, y su punto; k, qué es (FUENTES); b y p, el radio de luz y lo que añade de penumbra (solo la 'propia'); j: puesta durante la partida
     e: [{k, x, y, t, g?, oc?, n?}], los objetos dibujados encima (ELEMENTOS): x, y su centro; t, casillas de lado; g, el giro en grados; oc, solo lo ve el máster; n, el texto de un rótulo.
        Los macizos (una columna, una estatua) tapan la vista y el paso como una pared
     amb: la luz del mapa, 0, 1 o 2 · dib:true: las paredes se dibujan también en la mesa (el dibujo del mapa no las trae) · viva:false: lo explorado se sigue viendo entero aunque ya no lo mire nadie

   QUIÉN VE QUÉ (vista): hace falta línea de visión (paredes, puertas cerradas y postigos la cortan) y además luz o penumbra, o visión en la oscuridad que llegue. La oscuridad mágica (el
   conjuro) solo la atraviesan la visión ciega y la verdadera. QUIÉN CRUZA QUÉ (distancias, camino): de casilla en casilla, sin atravesar tramos que no dejen pasar ni cortar sus esquinas. */
const MAX={m:2500,z:120,l:80,e:300},LADO=200,E=1e-7;
const TIPOS=['m','p','s','v'],PUERTAS=['p','s'];
/* radios en casillas de 1,5 m: b, luz brillante; p, la penumbra que añade */
const FUENTES=[
  {id:'antorcha',n:'Antorcha',b:4,p:4},{id:'vela',n:'Vela',b:1,p:1},{id:'lampara',n:'Lámpara',b:3,p:6},{id:'linterna',n:'Linterna con capucha',b:6,p:6},{id:'hoguera',n:'Hoguera',b:6,p:6},
  {id:'luz',n:'Luz (truco)',b:4,p:4,c:true},{id:'danzantes',n:'Luces danzantes',b:0,p:2,c:true},{id:'llama',n:'Llama permanente',b:4,p:4,c:true},{id:'dia',n:'Luz del día',b:12,p:12,c:true},
  {id:'oscuridad',n:'Oscuridad',b:3,p:0,c:true,osc:true},{id:'propia',n:'Otra luz',b:4,p:4}];
/* los objetos: d, su dibujo en un cuadro de 1×1 con el centro en (0, 0), en trazos [clase, camino] (f, relleno; g, relleno oscuro; l, línea); s, [ancho, alto] de lo que tapa si es macizo */
const C=(r,x=0,y=0)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0z`,Q=(w,h,x=0,y=0)=>`M${x-w/2} ${y-h/2}h${w}v${h}h${-w}z`;
const ELEMENTOS=[
  {id:'mesa',n:'Mesa',d:[['f',Q(.86,.56)],['l','M-.43 0h.86']]},{id:'mesar',n:'Mesa redonda',d:[['f',C(.4)],['l',C(.3)]]},{id:'silla',n:'Silla',d:[['f',Q(.42,.42,0,.04)],['g',Q(.46,.1,0,-.2)]]},
  {id:'cama',n:'Cama',d:[['f',Q(.56,.92)],['g',Q(.42,.2,0,-.3)],['l','M-.28 -.12h.56']]},{id:'cofre',n:'Cofre',d:[['f',Q(.72,.48)],['l','M-.36 -.06h.72'],['g',Q(.14,.16)]]},
  {id:'barril',n:'Barril',d:[['f',C(.32)],['l',C(.22)],['l','M-.2 0h.4M0 -.2v.4']]},{id:'caja',n:'Caja',d:[['f',Q(.62,.62)],['l','M-.31 -.31L.31 .31M.31 -.31L-.31 .31']]},
  {id:'estanteria',n:'Estantería',s:[.96,.34],d:[['f',Q(.96,.34)],['l','M-.48 0h.96M-.24 -.17v.34M0 -.17v.34M.24 -.17v.34']]},{id:'altar',n:'Altar',d:[['f',Q(.9,.5)],['g','M-.05 -.18h.1v.1h.1v.1h-.1v.16h-.1v-.16h-.1v-.1h.1z']]},
  {id:'fuente',n:'Fuente o pozo',d:[['f',C(.44)],['g',C(.3)],['f',C(.09)]]},{id:'escalera',n:'Escalera',d:[['f',Q(.8,.94)],['l','M-.4 -.28h.8M-.4 -.09h.8M-.4 .1h.8M-.4 .29h.8']]},
  {id:'columna',n:'Columna',s:[.6,.6],d:[['g',C(.4)],['f',C(.28)]]},{id:'estatua',n:'Estatua',s:[.6,.6],d:[['g',Q(.74,.74)],['f','M0 -.3l.09 .19 .21 .03 -.15 .15 .04 .21L0 .18l-.19 .1 .04 -.21 -.15 -.15 .21 -.03z']]},
  {id:'roca',n:'Roca',s:[.64,.64],d:[['f','M-.42 .1L-.26 -.3 .06 -.4 .38 -.18 .42 .2 .14 .4 -.24 .36z'],['l','M-.26 -.3L-.04 -.06 .38 -.18M-.04 -.06L.14 .4']]},{id:'arbol',n:'Árbol',s:[.36,.36],d:[['v',C(.47)],['l',C(.3)],['g',C(.12)]]},
  {id:'arbusto',n:'Arbusto',d:[['v','M-.3 .2a.17 .17 0 0 1 -.02 -.32a.2 .2 0 0 1 .3 -.18a.2 .2 0 0 1 .32 .14a.18 .18 0 0 1 .02 .34a.2 .2 0 0 1 -.32 .1a.2 .2 0 0 1 -.3 -.08z']]},{id:'agua',n:'Charco',d:[['a','M-.44 .02C-.44 -.3 -.1 -.38 .12 -.32S.48 -.1 .42 .12 .1 .36 -.12 .34 -.44 .24 -.44 .02z']]},
  {id:'foso',n:'Foso',d:[['g',Q(.94,.94)],['l','M-.47 -.47L-.3 -.3M.47 -.47L.3 -.3M-.47 .47L-.3 .3M.47 .47L.3 .3'],['l',Q(.6,.6)]]},{id:'trampa',n:'Trampa',oc:true,d:[['r','M0 -.4L.42 .34H-.42z'],['l','M0 -.14v.24M0 .2v.04']]},
  {id:'marca',n:'Marca',d:[['r','M-.34 -.2l.14 -.14L0 -.14l.2 -.2 .14 .14L.14 0l.2 .2 -.14 .14L0 .14l-.2 .2 -.14 -.14L-.14 0z']]},{id:'texto',n:'Rótulo',d:[]}];
const elemento=k=>ELEMENTOS.find(e=>e.id===k)||null;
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
  return s[0]==='m'?['m',x1,y1,x2,y2]:[s[0],x1,y1,x2,y2,ent(s[5],0,2,0)];
}
function luzOk(l){
  if(!obj(l)||!fuente(l.k))return null;const x=num(l.x,-1,LADO+1),y=num(l.y,-1,LADO+1);if(x===null||y===null)return null;
  return {x,y,k:l.k,...(l.off?{off:true}:{}),...(l.k==='propia'?{b:num(l.b??4,0,40)??4,p:num(l.p??4,0,40)??4}:{}),...(l.j?{j:true}:{})};
}
const linea=v=>String(v??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,40);
function elemOk(e){
  if(!obj(e)||!elemento(e.k))return null;const x=num(e.x,-1,LADO+1),y=num(e.y,-1,LADO+1);if(x===null||y===null)return null;const n=e.k==='texto'?linea(e.n):'';if(e.k==='texto'&&!n)return null;
  const g=((ent(e.g,-3600,3600,0)%360)+360)%360;return {k:e.k,x,y,t:num(e.t??1,.25,12)??1,...(g?{g}:{}),...(e.oc?{oc:true}:{}),...(n?{n}:{})};
}
/* saneado, o null si no es un plano. Idempotente */
function norm(p){
  if(!obj(p))return null;const L=v=>Array.isArray(v)?v:[];
  const z=[];for(const e of L(p.z)){if(z.length>=MAX.z)break;if(!obj(e))continue;const x=ent(e.x,0,LADO-1,0),y=ent(e.y,0,LADO-1,0);
    z.push({n:linea(e.n),x,y,w:ent(e.w,1,LADO-x,1),h:ent(e.h,1,LADO-y,1),luz:nivel(e.luz)?e.luz:''});}
  const e=L(p.e).map(elemOk).filter(Boolean).slice(0,MAX.e);
  return {m:L(p.m).map(tramo).filter(Boolean).slice(0,MAX.m),z,l:L(p.l).map(luzOk).filter(Boolean).slice(0,MAX.l),...(e.length?{e}:{}),amb:nivel(p.amb)?p.amb:2,...(p.dib===true?{dib:true}:{}),...(p.viva===false?{viva:false}:{})};
}
const hay=p=>!!p&&(p.m.length>0||p.l.length>0||cosas(p).length>0||p.amb!==2||p.z.some(z=>z.luz!==''));   // ¿cambia algo respecto a un mapa sin plano?
const cosas=p=>p.e||[];
const dejaPasar=s=>s[0]!=='m'&&s[5]===1;
const dejaVer=s=>s[0]==='v'?s[5]!==2:dejaPasar(s);
/* ---------- editar ---------- */
// lo que sobresale de `b` a lo largo de `a`, si van por la misma recta y se pisan: [t0, t1] (0 a 1 de a), o null
function pisa(a,b){
  const dx=a[3]-a[1],dy=a[4]-a[2],L2=dx*dx+dy*dy,L=Math.sqrt(L2),lejos=(x,y)=>Math.abs(dx*(y-a[2])-dy*(x-a[1]))/L;
  if(lejos(b[1],b[2])>.03||lejos(b[3],b[4])>.03)return null;
  const t=(x,y)=>((x-a[1])*dx+(y-a[2])*dy)/L2,u=[t(b[1],b[2]),t(b[3],b[4])].sort((p,q)=>p-q);
  return u;
}
const parte=(a,t0,t1)=>tramo([a[0],a[1]+(a[3]-a[1])*t0,a[2]+(a[4]-a[2])*t0,a[1]+(a[3]-a[1])*t1,a[2]+(a[4]-a[2])*t1,a[5]]);
// lo que queda de `a` al quitarle lo que tapa `b`
function resta(a,b){
  const u=pisa(a,b);if(!u)return [a];const L=Math.hypot(a[3]-a[1],a[4]-a[2]),e=.02/L,t0=Math.max(0,u[0]),t1=Math.min(1,u[1]);
  if(t1-t0<=e)return [a];
  return [t0>e?parte(a,0,t0):null,t1<1-e?parte(a,t1,1):null].filter(Boolean);
}
/* añade un tramo. Una pared se une a las que siguen su recta y respeta las puertas y ventanas que ya haya; una puerta o una ventana se abre en la pared (o en lo que hubiera) */
function pon(p,s){
  s=tramo(s);if(!s)return p;let m=p.m;
  if(s[0]!=='m'){m=m.flatMap(a=>resta(a,s));return {...p,m:[...m,s].slice(-MAX.m)};}
  let nuevos=[s];for(const a of m)if(a[0]!=='m')nuevos=nuevos.flatMap(n=>resta(n,a));
  m=[...m];
  for(let n of nuevos){
    for(let i=0;i<m.length;i++){const a=m[i];if(a[0]!=='m')continue;const u=pisa(a,n);if(!u)continue;const e=.02/Math.hypot(a[3]-a[1],a[4]-a[2]);
      if(u[0]>1+e||u[1]<-e)continue;
      n=parte(a,Math.min(0,u[0]),Math.max(1,u[1]))||n;m.splice(i,1);i=-1;}   // unidas: se vuelve a mirar desde el principio
    m.push(n);}
  return m.length>MAX.m?p:{...p,m};
}
// quita lo que haya a lo largo de ese tramo
const corta=(p,s)=>{s=tramo(['m',...s.slice(1,5)]);return s?{...p,m:p.m.flatMap(a=>resta(a,s))}:p;};
const quita=(p,i)=>({...p,m:p.m.filter((_,k)=>k!==i)});
// quita una puerta o una ventana y deja la pared entera
const tapia=(p,i)=>{const s=p.m[i];return s?pon(quita(p,i),['m',...s.slice(1,5)]):p;};
const cambia=(p,i,o)=>{const s=p.m[i];if(!s||s[0]==='m')return p;const n=tramo([o.t||s[0],s[1],s[2],s[3],s[4],o.e??s[5]]);return {...p,m:p.m.map((a,k)=>k===i?n:a)};};
const habitacion=(p,x,y,w,h,o={})=>{
  let q=p;for(const s of [[x,y,x+w,y],[x,y+h,x+w,y+h],[x,y,x,y+h],[x+w,y,x+w,y+h]])q=pon(q,['m',...s]);
  return norm({...q,z:[...q.z,{n:o.n||'',x,y,w,h,luz:nivel(o.luz)?o.luz:''}]});
};
const ponLuz=(p,l)=>{l=luzOk(l);return l&&p.l.length<MAX.l?{...p,l:[...p.l,l]}:p;};
const cambiaLuz=(p,i,o)=>({...p,l:p.l.map((l,k)=>k===i?luzOk({...l,...o})||l:l)});
const quitaLuz=(p,i)=>({...p,l:p.l.filter((_,k)=>k!==i)});
const cambiaZona=(p,i,o)=>norm({...p,z:p.z.map((z,k)=>k===i?{...z,...o}:z)});
const quitaZona=(p,i)=>({...p,z:p.z.filter((_,k)=>k!==i)});
// el punto del tramo más cercano a (x, y): {d, t}
function aTramo(s,x,y){const dx=s[3]-s[1],dy=s[4]-s[2],t=Math.max(0,Math.min(1,((x-s[1])*dx+(y-s[2])*dy)/(dx*dx+dy*dy)));return {d:Math.hypot(s[1]+dx*t-x,s[2]+dy*t-y),t};}
/* el tramo más cercano a (x, y) a menos de r casillas: {i, d, t}, o null. `si(tramo)`, solo los que cumplan */
function cerca(p,x,y,r=.4,si){let b=null;p.m.forEach((s,i)=>{if(si&&!si(s))return;const q=aTramo(s,x,y);if(q.d<=r&&(!b||q.d<b.d))b={i,...q};});return b;}
const ponCosa=(p,e)=>{e=elemOk(e);return e&&cosas(p).length<MAX.e?{...p,e:[...cosas(p),e]}:p;};
const cambiaCosa=(p,i,o)=>norm({...p,e:cosas(p).map((e,k)=>k===i?elemOk({...e,...o})||e:e)});
const quitaCosa=(p,i)=>norm({...p,e:cosas(p).filter((_,k)=>k!==i)});
// lo que ocupa: un rótulo es más ancho que alto
const mide=e=>e.k==='texto'?[Math.max(1,e.n.length*.52)*e.t*.5,e.t*.5]:[e.t,e.t];
// el objeto que hay en (x, y), el último que se puso; -1 si no hay ninguno
function cosaEn(p,x,y){const L=cosas(p);for(let i=L.length-1;i>=0;i--){const [w,h]=mide(L[i]);if(Math.abs(L[i].x-x)<=w/2&&Math.abs(L[i].y-y)<=h/2)return i;}return -1;}
// las cuatro caras de un objeto macizo, como paredes
function caras(e){
  const s=elemento(e.k).s;if(!s)return [];const a=(e.g||0)*Math.PI/180,c=Math.cos(a),n=Math.sin(a),w=s[0]*e.t/2,h=s[1]*e.t/2,P=[[-w,-h],[w,-h],[w,h],[-w,h]].map(([u,v])=>[e.x+u*c-v*n,e.y+u*n+v*c]);
  return P.map((q,i)=>tramo(['m',...q,...P[(i+1)%4]])).filter(Boolean);
}
const luzEn=(p,x,y,r=.5)=>{let b=-1,bd=r;p.l.forEach((l,i)=>{const d=Math.hypot(l.x-x,l.y-y);if(d<=bd){bd=d;b=i;}});return b;};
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
/* borra lo que haya en (x, y): una luz, un objeto, una puerta o una ventana (queda la pared) o, de una pared, el trozo de esa casilla */
function borraEn(p,x,y,r=.35){
  const l=luzEn(p,x,y,r);if(l>=0)return quitaLuz(p,l);const o=cosaEn(p,x,y);if(o>=0)return quitaCosa(p,o);
  const c=cerca(p,x,y,r);if(!c)return p;const s=p.m[c.i];
  if(s[0]!=='m')return tapia(p,c.i);
  if(s[1]!==s[3]&&s[2]!==s[4])return quita(p,c.i);
  const v=s[1]===s[3],q=Math.floor(v?y:x);return corta(p,v?['m',s[1],q,s[1],q+1]:['m',q,s[2],q+1,s[2]]);
}
/* pasa un plano de una cuadrícula a otra de la misma imagen ({casilla, offx, offy} en píxeles): las paredes se quedan sobre el dibujo */
function reescala(p,de,a){
  const g=o=>[Number(o.casilla)||1,Number(o.offx)||0,Number(o.offy)||0],[c0,x0,y0]=g(de),[c1,x1,y1]=g(a);if(c0===c1&&x0===x1&&y0===y1)return p;
  const X=v=>(v*c0+x0-x1)/c1,Y=v=>(v*c0+y0-y1)/c1,k=c0/c1;
  return norm({...p,m:p.m.map(s=>[s[0],X(s[1]),Y(s[2]),X(s[3]),Y(s[4]),s[5]]),l:p.l.map(l=>({...l,x:X(l.x),y:Y(l.y)})),e:cosas(p).map(e=>({...e,x:X(e.x),y:Y(e.y),t:e.t*k})),
    z:p.z.map(z=>{const x=Math.max(0,Math.round(X(z.x))),y=Math.max(0,Math.round(Y(z.y)));return {...z,x,y,w:Math.max(1,Math.round(z.w*k)),h:Math.max(1,Math.round(z.h*k))};})});
}
/* el plano que se acaba de corregir en la sección «Mapas», en un mapa que ya se está jugando: `vivo` conserva lo que pasó en la partida (puertas abiertas, luces apagadas, las que se pusieron)
   salvo lo que se cambió a propósito (`antes` es el plano guardado hasta ahora) */
function fusiona(nuevo,vivo,antes){
  if(!vivo)return nuevo;const ig=(a,b)=>a.slice(1,5).every((v,i)=>Math.abs(v-b[i+1])<.02),busca=(p,s)=>p&&p.m.find(a=>a[0]!=='m'&&ig(a,s));
  const igL=(a,b)=>a.k===b.k&&Math.hypot(a.x-b.x,a.y-b.y)<.02,luz=(p,l)=>p&&p.l.find(a=>!a.j&&igL(a,l));
  return norm({...nuevo,amb:antes&&antes.amb!==nuevo.amb?nuevo.amb:vivo.amb,
    m:nuevo.m.map(s=>{if(s[0]==='m')return s;const v=busca(vivo,s),a=busca(antes,s);return v&&(!a||a[5]===s[5])?[...s.slice(0,5),v[5]]:s;}),
    l:[...nuevo.l.map(l=>{const v=luz(vivo,l),a=luz(antes,l);return v&&(!a||!!a.off===!!l.off)?{...l,off:v.off}:l;}),...vivo.l.filter(l=>l.j)]});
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
  return norm({m:s,z:cueva?[]:z,l:[],amb:2});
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
/* los tramos que cortan (la vista o el paso), repartidos por las casillas que tocan: un rayo solo mira los de las casillas por las que pasa. Se guarda con cada plano */
const IDX=new WeakMap();
function indice(p,cols,filas){
  let o=IDX.get(p);if(o&&o.cols===cols&&o.filas===filas)return o;
  const reparte=L=>{const m=new Map();for(const s of L){
    const x0=Math.max(0,Math.ceil(s[1]-E)-1),x1=Math.min(cols-1,Math.floor(s[3]+E)),y0=Math.max(0,Math.ceil(Math.min(s[2],s[4])-E)-1),y1=Math.min(filas-1,Math.floor(Math.max(s[2],s[4])+E));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const k=y*cols+x,l=m.get(k);if(l)l.push(s);else m.set(k,[s]);}}return m;};
  const M=cosas(p).flatMap(caras);o={cols,filas,ver:reparte([...p.m.filter(s=>!dejaVer(s)),...M]),pasar:reparte([...p.m.filter(s=>!dejaPasar(s)),...M]),bits:null};IDX.set(p,o);return o;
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
// ¿se ve algo de la casilla (i, j) desde alguno de los ojos?
const seVe=(I,ojos,i,j)=>{for(const [fx,fy] of MUESTRAS)for(const [ox,oy] of ojos)if(!corte(I,I.ver,ox,oy,i+fx,j+fy))return true;return false;};
const ojosDe=(x,y,t)=>t<=1?[[x+.5,y+.5]]:[[x+.5,y+.5],[x+t-.5,y+.5],[x+.5,y+t-.5],[x+t-.5,y+t-.5]];
const radios=l=>{const f=fuente(l.k);return l.k==='propia'?{b:l.b??f.b,p:l.p??f.p}:f;};
/* la luz de cada casilla: 2 luz, 1 penumbra, 0 a oscuras, -1 oscuridad mágica. `otras`: las luces que llevan las criaturas, con la misma forma */
function niveles(p,cols,filas,otras=[]){
  const n=new Int8Array(cols*filas).fill(p.amb),I=indice(p,cols,filas),L=[...p.l,...otras].filter(l=>!l.off);
  for(const z of p.z)if(z.luz!=='')for(let y=z.y;y<Math.min(filas,z.y+z.h);y++)for(let x=z.x;x<Math.min(cols,z.x+z.w);x++)n[y*cols+x]=z.luz;
  const cada=(l,R,f)=>{const ojo=[[l.x,l.y]];for(let y=Math.max(0,Math.floor(l.y-R-1));y<Math.min(filas,l.y+R+1);y++)for(let x=Math.max(0,Math.floor(l.x-R-1));x<Math.min(cols,l.x+R+1);x++){
    const d=Math.hypot(x+.5-l.x,y+.5-l.y);if(d<=R+.3)f(y*cols+x,d,()=>seVe(I,ojo,x,y));}};
  for(const l of L){const r=radios(l),f=fuente(l.k);if(f.osc)continue;cada(l,r.b+r.p,(i,d,ve)=>{const v=r.b&&d<=r.b+.3?2:1;if(n[i]<v&&ve())n[i]=v;});}
  for(const l of L){const f=fuente(l.k);if(f.osc)cada(l,f.b,(i,d,ve)=>{if(ve())n[i]=-1;});}
  return n;
}
/* las casillas que ve una criatura de tam×tam con la esquina en (x, y): Uint8Array de 0 y 1. o: {r: hasta dónde (casillas), osc: visión en la oscuridad, ciega: la ciega o la verdadera},
   niv: los niveles de luz */
function vista(p,cols,filas,{x,y,tam=1,r=LADO,osc=0,ciega=0},niv){
  const v=new Uint8Array(cols*filas),I=indice(p,cols,filas),ojos=ojosDe(x,y,tam),d1=(c,a)=>Math.max(a-c,0,c-(a+tam-1));
  for(let j=Math.max(0,y-r);j<=Math.min(filas-1,y+tam-1+r);j++)for(let i=Math.max(0,x-r);i<=Math.min(cols-1,x+tam-1+r);i++){
    const d=Math.hypot(d1(i,x),d1(j,y)),k=j*cols+i;if(d>r+.3)continue;if(!d){v[k]=1;continue;}
    if((niv[k]>=1||niv[k]===0&&d<=osc+.3||d<=ciega+.3)&&seVe(I,ojos,i,j))v[k]=1;}
  return v;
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
/* lo que ven los jugadores de un plano, para dibujarlo en la mesa: la puerta secreta es pared. `vista(x, y)`: solo lo que toca una casilla que ya conocen */
function publico(p,visto){
  return p.m.filter(s=>{if(!visto)return true;const L=Math.hypot(s[3]-s[1],s[4]-s[2]),n=Math.ceil(L*2),ux=(s[3]-s[1])/L*.3,uy=(s[4]-s[2])/L*.3;
    for(let i=0;i<=n;i++){const x=s[1]+(s[3]-s[1])*i/n,y=s[2]+(s[4]-s[2])*i/n;for(const [a,b] of [[-uy,ux],[uy,-ux]])if(visto(Math.floor(x+a),Math.floor(y+b)))return true;}return false;})
    .map(s=>s[0]==='s'?(s[5]===1?['p',...s.slice(1)]:['m',...s.slice(1,5)]):s);
}
/* el dibujo de los tramos en SVG, en casillas. Cada clase se distingue por su forma, no solo por el color: pared, línea gruesa; puerta, hoja con marco (girada si está abierta, con un
   cerrojo si tiene llave); secreta, hoja a rayas; ventana, doble línea (rellena con los postigos). pulsa:true, con una zona invisible más ancha para acertar con el puntero */
function svg(m,{pulsa}={}){
  const F=r3,li=(c,x1,y1,x2,y2,x='')=>`<path class="${c}" d="M${F(x1)} ${F(y1)}L${F(x2)} ${F(y2)}"${x}/>`;
  let a='',b='',h='';
  m.forEach((s,i)=>{const [t,x1,y1,x2,y2,e]=s,L=Math.hypot(x2-x1,y2-y1),u=(x2-x1)/L,v=(y2-y1)/L;
    if(t==='m'){a+=li('pl-b',x1,y1,x2,y2);b+=li('pl-m',x1,y1,x2,y2);}
    else{
      const mx=(x1+x2)/2,my=(y1+y2)/2,g=.09,jambas=[[x1,y1],[x2,y2]].map(([x,y])=>li('pl-j',x-v*g*1.6,y+u*g*1.6,x+v*g*1.6,y-u*g*1.6)).join('');
      if(t==='v')b+=(e===1?'':e===2?li('pl-vp',x1,y1,x2,y2):[-1,1].map(k=>li('pl-v',x1-v*g*k,y1+u*g*k,x2-v*g*k,y2+u*g*k)).join(''))+jambas;
      else{const c=t==='s'?'pl-s':'pl-p';
        b+=(e===1?li(c+' ab',x1,y1,x1-v*L*.9+u*L*.25,y1+u*L*.9+v*L*.25):li(c+'b',x1,y1,x2,y2)+li(c,x1,y1,x2,y2))+jambas+(e===2?`<circle class="pl-k" cx="${F(mx)}" cy="${F(my)}" r=".14"/>`:'');}
      if(pulsa)h+=li('pl-h',x1,y1,x2,y2,` data-pl="${i}"`);}
  });
  return a+b+h;
}
/* los objetos en SVG, en casillas. todos:true, también los que solo ve el máster; visto(x, y), solo los de una casilla que ya conocen */
function svgCosas(p,{todos,visto}={}){
  return cosas(p).map((e,i)=>{if(e.oc&&!todos||visto&&!visto(Math.floor(e.x),Math.floor(e.y)))return '';const c='pl-o'+(e.oc?' oc':'');
    if(e.k==='texto')return `<text class="${c}" data-ob="${i}" x="${e.x}" y="${e.y}" font-size="${r3(e.t*.5)}">${e.n.replace(/[&<>"]/g,q=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[q])}</text>`;
    return `<g class="${c}" data-ob="${i}" transform="translate(${e.x} ${e.y})${e.g?` rotate(${e.g})`:''} scale(${e.t})">${elemento(e.k).d.map(([k,d])=>`<path class="${k}" d="${d}"/>`).join('')}</g>`;}).join('');
}
/* cómo se pintan los tramos y los objetos: el mismo estilo en la app y en la imagen que va a la ventana de mesa */
const CSS=`.pl-b,.pl-m,.pl-p,.pl-pb,.pl-s,.pl-sb,.pl-v,.pl-vp,.pl-j{fill:none;stroke-linecap:round}.pl-b{stroke:#120d06;stroke-width:.24}.pl-m{stroke:#e9c17a;stroke-width:.11}.pl-pb,.pl-sb{stroke:#120d06;stroke-width:.32;stroke-linecap:butt}`
  +`.pl-p{stroke:#d9843b;stroke-width:.2;stroke-linecap:butt}.pl-p.ab,.pl-s.ab{stroke-width:.12;stroke:#8fd07a}.pl-s{stroke:#c79bf0;stroke-width:.2;stroke-linecap:butt;stroke-dasharray:.14 .1}.pl-v{stroke:#8fd3ff;stroke-width:.07}.pl-vp{stroke:#5c7f96;stroke-width:.2}.pl-j{stroke:#120d06;stroke-width:.09}.pl-k{fill:#ffe08a;stroke:#120d06;stroke-width:.05}`
  +`.pl-o path{stroke:#1d140a;stroke-width:.04;stroke-linejoin:round}.pl-o .f{fill:#c9a26b}.pl-o .g{fill:#5b4630}.pl-o .v{fill:#5f8a45}.pl-o .a{fill:#4f8fb8;fill-opacity:.8}.pl-o .r{fill:#d0432f}.pl-o .l{fill:none}.pl-o.oc{opacity:.6}`
  +`text.pl-o{font-family:Georgia,serif;font-weight:700;text-anchor:middle;dominant-baseline:central;fill:#fff8e6;stroke:#1d140a;stroke-width:.09;paint-order:stroke}`;
return {CSS,ELEMENTOS,elemento,cosas,ponCosa,cambiaCosa,quitaCosa,cosaEn,mide,svgCosas,MAX,FUENTES,LUCES,PUERTAS,fuente,radios,vacio,norm,hay,dejaPasar,dejaVer,pon,corta,quita,tapia,cambia,habitacion,ponLuz,cambiaLuz,quitaLuz,cambiaZona,quitaZona,cerca,luzEn,lado,hueco,borraEn,
  reescala,fusiona,deGenerador,niveles,vista,distancias,camino,publico,svg};
})();
