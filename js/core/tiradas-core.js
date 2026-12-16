/* Historial de tiradas. Puro: sin DOM, sin almacenamiento y sin red; solo da forma, recorta y funde.
   Dos piezas, las dos en la cuenta (nada se guarda solo en el dispositivo):
   - BLOQUE personal (datos_usuario, clave «tiradas»): {<id de campaña>: [tiradas, de la más antigua a la más reciente], _modos: {<id de campaña>: {pub, t}}}.
     Todas las tiradas de esa persona en esa campaña, con su visibilidad (pub: true solo en las que el máster hizo públicas). Tope de MAX_CAMP por campaña,
     de MAX_CAMPS campañas y de MAX_BYTES en total (el servidor corta en 1,9 MB: Sincro.MAX_VALOR). «_modos» (nombre reservado: no vale como campaña) guarda por
     campaña el modo por defecto del máster para las tiradas NUEVAS (pub: true = públicas) y la hora del cambio (t): va aquí y no en las preferencias porque
     las preferencias se sobrescriben enteras («gana el último») y un dispositivo desfasado podría volver a «Públicas» lo que se puso en «Privadas». Sin dato, privado.
   - LISTA pública (datos_campana, clave «pub:tiradas»): {v:1, l:[…]} con las últimas MAX_PUB tiradas públicas del máster en la campaña. La escribe solo
     el máster (la RLS ya lo impide al jugador) y la leen los jugadores; sale siempre del bloque personal del máster (publicas), nunca se edita aparte.
   Tirada: {id, t, quien, etq, det, total, nat20, nat1, tipo ('d20'|'daño'|'otra'), marcas, pub, pt?}. pt = hora del último cambio de pub hecho a mano (ponPub);
   sin pt (0) la visibilidad es la de nacimiento. El id permite fundir sin duplicar: las tiradas solo se añaden, así que si dos dispositivos guardan a la vez
   (fundir) se quedan las de los dos; la visibilidad de una repetida la decide el pt mayor (empate: la privada) y el modo de cada campaña, el t mayor (empate: privado).
   Recorte de una campaña (lim): si sobran, se conservan primero las últimas MAX_PUB públicas (una pública no se pierde por las privadas posteriores) y el
   resto de plazas, hasta MAX_CAMP, se rellena con las demás más recientes.
   Tiradas.norm(e) → tirada o null · normBloque(o) → bloque · lista(b, camp) · anade(b, camp, e) → bloque · ponPub(b, camp, id, pub, ahora?) → bloque ·
   modo(b, camp) → true si las nuevas son públicas · ponModo(b, camp, pub, ahora?) → bloque ·
   borra(b, camp) → bloque (la deja vacía: la lista pública también se vacía) · fundir(local, remoto) → bloque · publicas(b, camp) → {v:1,l} o null si el
   bloque no sabe nada de esa campaña · normPub(valor) → tiradas · visibles(propias, delMaster) → todas juntas, más antigua primero, las del máster con dm:true. */
window.Tiradas=(()=>{
'use strict';
const MAX_CAMP=200,MAX_PUB=100,MAX_CAMPS=10,MAX_MODOS=30,MAX_BYTES=1500000,TIPOS=['d20','daño','otra'],MODOS='_modos';
const txt=(v,n)=>String(v==null?'':v).slice(0,n);
const num=v=>typeof v==='number'&&Number.isFinite(v);
const nuevoId=t=>Math.floor(t).toString(36)+Math.random().toString(36).slice(2,6);
/* id estable para lo que llegó sin él (no debería): sale de la hora y el total, así dos normalizaciones seguidas dan el mismo */
const idDe=(t,total)=>Math.floor(t).toString(36)+'x'+Math.abs(Math.trunc(total)).toString(36);
function norm(e){
  if(!e||typeof e!=='object'||!num(e.t)||!num(e.total))return null;
  const id=txt(e.id,24).replace(/[^A-Za-z0-9_-]/g,'')||idDe(e.t,e.total);
  const x={id,t:e.t,quien:txt(e.quien,80),etq:txt(e.etq,120),det:txt(e.det,240),total:e.total,nat20:!!e.nat20,nat1:!!e.nat1,
    tipo:TIPOS.includes(e.tipo)?e.tipo:'otra',marcas:Array.isArray(e.marcas)?e.marcas.filter(m=>typeof m==='string'&&m).slice(0,6).map(m=>m.slice(0,40)):[],pub:!!e.pub};
  if(num(e.pt)&&e.pt>0)x.pt=e.pt;   // solo si la visibilidad se cambió a mano alguna vez: las demás quedan como siempre
  return x;
}
/* ordena por hora, sin repetir id (gana la primera que aparece) y se queda con n como mucho: si sobran, primero las últimas MAX_PUB públicas y, con las plazas
   que queden, las demás más recientes (así una pública no desaparece de la lista pública porque lleguen más de MAX_CAMP privadas después) */
function lim(a,n){
  const v=new Set(),o=[];
  for(const x of a){const y=norm(x);if(y&&!v.has(y.id)){v.add(y.id);o.push(y);}}
  o.sort((p,q)=>p.t-q.t);   // estable: a la misma hora se conserva el orden en que llegaron
  if(o.length<=n)return o;
  const guardadas=new Set(o.filter(x=>x.pub).slice(-Math.min(MAX_PUB,n)));
  const otras=o.filter(x=>!guardadas.has(x)),libres=n-guardadas.size;
  for(const x of otras.slice(Math.max(0,otras.length-libres)))guardadas.add(x);
  return o.filter(x=>guardadas.has(x));
}
const camp=c=>typeof c==='string'&&c&&c.length<=80&&c!=='__proto__'&&c!==MODOS?c:'';
const ultima=l=>l.length?l[l.length-1].t:0;
const bytes=b=>{try{return new TextEncoder().encode(JSON.stringify(b)).length;}catch{return Infinity;}};
/* los modos por campaña saneados: solo campañas válidas con hora, los MAX_MODOS más recientes */
function normModos(o){
  const r={};if(!o||typeof o!=='object'||Array.isArray(o))return r;
  const a=[];for(const [c,m] of Object.entries(o)){if(camp(c)&&m&&typeof m==='object'&&num(m.t)&&m.t>0)a.push([c,{pub:m.pub===true,t:m.t}]);}
  a.sort((p,q)=>q[1].t-p[1].t);
  for(const [c,m] of a.slice(0,MAX_MODOS))r[c]=m;
  return r;
}
/* bloque saneado: campañas válidas, MAX_CAMP por campaña, las MAX_CAMPS con la tirada más reciente y como mucho MAX_BYTES (si no, se descartan las tiradas más
   antiguas de todo el bloque). El orden es por la tirada más reciente, así que la campaña en uso (la que acaba de tirar) siempre está entre las primeras; solo una
   campaña sin tiradas (recién borrada) podría quedar fuera si hay más de MAX_CAMPS con historial, y entonces publicas() da null y no pisa lo ya publicado */
function normBloque(o){
  const r={};
  if(!o||typeof o!=='object'||Array.isArray(o))return r;
  const ent=[];
  for(const [c,a] of Object.entries(o)){if(!camp(c)||!Array.isArray(a))continue;ent.push([c,lim(a,MAX_CAMP)]);}
  ent.sort((p,q)=>ultima(q[1])-ultima(p[1]));
  for(const [c,l] of ent.slice(0,MAX_CAMPS))r[c]=l;
  const mo=normModos(o[MODOS]);
  let total=bytes(r)+(Object.keys(mo).length?bytes(mo):0);
  if(total>MAX_BYTES){   // fuera las más antiguas de todo el bloque hasta que quepa (el tamaño de cada una se resta una sola vez)
    const todas=[];for(const [c,l] of Object.entries(r))for(const x of l)todas.push({c,id:x.id,t:x.t,n:bytes(x)+1});
    todas.sort((p,q)=>p.t-q.t);
    const fuera=new Set();
    for(const y of todas){if(total<=MAX_BYTES-64)break;fuera.add(y.c+'\u0000'+y.id);total-=y.n;}
    for(const c of Object.keys(r))r[c]=r[c].filter(x=>!fuera.has(c+'\u0000'+x.id));
  }
  if(Object.keys(mo).length)r[MODOS]=mo;
  return r;
}
const lista=(b,c)=>{const n=normBloque(b);return camp(c)&&n[c]?n[c]:[];};
/* añade una tirada (la normaliza y le da id si no lo trae) al final de la campaña y devuelve el bloque nuevo (el mismo, saneado, si no es una tirada) */
function anade(b,c,e){
  if(!camp(c))return normBloque(b);
  const x=norm({...e,id:e&&e.id?e.id:nuevoId(e&&num(e.t)?e.t:Date.now())});if(!x)return normBloque(b);
  const n=normBloque(b);n[c]=lim([...(n[c]||[]),x],MAX_CAMP);
  return normBloque(n);
}
/* cambia la visibilidad de una tirada y apunta la hora del cambio (pt, siempre mayor que la anterior aunque el reloj vaya atrasado): así, al fundir dos dispositivos, gana el último cambio */
function ponPub(b,c,id,pub,ahora){
  const n=normBloque(b);if(!camp(c)||!n[c])return n;
  const t=num(ahora)?ahora:Date.now();
  n[c]=n[c].map(x=>x.id!==id||x.pub===!!pub?x:{...x,pub:!!pub,pt:Math.max(t,(x.pt||0)+1)});
  return n;
}
/* modo por defecto de las tiradas nuevas de una campaña: true = públicas. Sin dato (o con el bloque ilegible), privadas */
function modo(b,c){const m=normBloque(b)[MODOS];return !!(camp(c)&&m&&m[c]&&m[c].pub===true);}
function ponModo(b,c,pub,ahora){
  const n=normBloque(b);if(!camp(c))return n;
  const m={...(n[MODOS]||{})};
  m[c]={pub:!!pub,t:Math.max(num(ahora)?ahora:Date.now(),((m[c]&&m[c].t)||0)+1)};
  n[MODOS]=m;
  return normBloque(n);
}
function borra(b,c){const n=normBloque(b);if(camp(c))n[c]=[];return normBloque(n);}
/* visibilidad de una tirada que está en los dos lados: gana el cambio más reciente (pt mayor); con el mismo pt (o sin ninguno), la más restrictiva: privada */
function visGana(x,y){
  const px=x.pt||0,py=y.pt||0,w=px!==py?(px>py?x:y):(x.pub===y.pub?x:(x.pub?y:x));
  const r={...x,pub:w.pub};if(w.pt)r.pt=w.pt;else delete r.pt;
  return r;
}
/* igual con los modos: el t mayor; con el mismo t, privado */
function fundeModos(a,b){
  const o={};
  for(const c of new Set([...Object.keys(a||{}),...Object.keys(b||{})])){
    const x=a&&a[c],y=b&&b[c];
    o[c]=!x?y:!y?x:x.t!==y.t?(x.t>y.t?x:y):{pub:x.pub&&y.pub,t:x.t};
  }
  return o;
}
/* local y remoto, cada campaña con la unión por id (de una tirada que está en los dos, el resto de campos son los locales y la visibilidad la decide visGana) */
function fundir(a,b){
  const A=normBloque(a),B=normBloque(b),o={};
  for(const c of new Set([...Object.keys(A),...Object.keys(B)])){
    if(c===MODOS)continue;
    const la=A[c]||[],lb=B[c]||[],mb=new Map(lb.map(x=>[x.id,x]));
    o[c]=lim([...la.map(x=>{const y=mb.get(x.id);return y?visGana(x,y):x;}),...lb],MAX_CAMP);
  }
  const mo=fundeModos(A[MODOS],B[MODOS]);if(Object.keys(mo).length)o[MODOS]=mo;
  return normBloque(o);
}
/* lo que se publica: las últimas MAX_PUB tiradas públicas de la campaña (de todas las que retiene el bloque, no solo de las últimas MAX_CAMP), o null si el
   bloque aún no sabe nada de ella (así no se pisa lo ya publicado) */
function publicas(b,c){
  const n=normBloque(b);if(!camp(c)||!n[c])return null;
  return {v:1,l:n[c].filter(x=>x.pub).slice(-MAX_PUB).map(x=>({...x,pub:true}))};
}
const normPub=v=>v&&typeof v==='object'&&Array.isArray(v.l)?lim(v.l,MAX_PUB).map(x=>({...x,pub:true})):[];
/* lo que se ve en el historial: las propias y las públicas del máster, juntas por hora. Las del máster llevan dm:true */
function visibles(propias,delMaster){
  const ids=new Set((propias||[]).map(x=>x.id)),m=(delMaster||[]).filter(x=>!ids.has(x.id)).map(x=>({...x,dm:true}));
  return [...(propias||[]),...m].sort((p,q)=>p.t-q.t);
}
return {MAX_CAMP,MAX_PUB,MAX_CAMPS,MAX_BYTES,TIPOS,norm,normBloque,lista,anade,ponPub,modo,ponModo,borra,fundir,publicas,normPub,visibles};
})();
