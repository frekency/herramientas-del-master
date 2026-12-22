import '../personajes/personajes-motor.js';
import {esc,uid} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {compFind} from '../compendio/bestiario.js';
import {fold,PARTY} from '../compendio/conjuros-datos.js';
import {GRP} from '../campana/grupos-campana.js';
import {hvText} from '../compendio/compendio-rutas.js';
import {esJug} from '../nucleo/jugador.js';
import {CP,cpLoad} from '../campana/campana-datos.js';
import {PJ,PJC} from '../personajes/personajes-motor.js';
import {pjGet} from '../personajes/personajes.js';
import {_set_cpLoaded,cpLoaded} from '../campana/campana.js';
import {SB_NAME,SB_USER,scPub} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
/* ---------- diario del personaje: un libro propio (#diario/<id de la ficha>), solo para su jugador y el máster ----------
   Un diario por ficha, guardado en DIAKEY (un mapa {id de la ficha: diario}; NO está en SCOPED: lo comparten las campañas del mismo
   dispositivo) y sincronizado como «dia:<id de la ficha>» (scSnapshot/scApply). Es el objeto «Diario de <nombre>» del inventario.
   Diario  {v:2, cap:[Entrada], mar:[Marca], auto, desc:[id de sesión descartada], ed, sem, ua (ms en que cambió auto), del:[{id,u}] (lápidas)}
           D4: entradas, bloques y marcas llevan u (ms de su última modificación; diaSella al guardar). Se sincroniza fundiendo (diaFusiona).
   Entrada {id, t, f (AAAA-MM-DD), fm ({d,m,a}: m = mes 1-12 o clave de fiesta de Harptos.FIESTAS; o null), tp ('sesion'|'nota'|'lista'|'compras'|
            'personaje'), tg:[id de marca], b:[Bloque], ses (id de la sesión de origen o null), k (clave de semilla: 'hoja', las de DIA_SEM o '')}
   Bloque  {id, tipo:'texto', x, et?, k?} · {id, tipo:'dm', ses, n, nombre, fecha, x, esc:[{t,tipo,r}], ed} (copia de lo publicado, solo lectura)
           · {id, tipo:'lista', t, it:[{id,x,ok}]} · {id, tipo:'compras', t, it:[{id,x,q,p,ok}]} (q cantidad, p precio por unidad en po)
   Marca   {id, n (≤ 20), c (DIA_COLORES), g (DIA_GLIFOS)}. auto: crear solas las entradas de sesión (por defecto sí; D3). desc: las que su dueño descartó o borró.
   Topes, para que la fila dia: no pase de Sincro.MAX_VALOR (1.900.000 caracteres): 150 entradas, 40 bloques por entrada, 20.000 caracteres por
   texto, 200 elementos por lista y 12 marcas; además diaSave no guarda un diario cuyo JSON pase de 1.500.000 caracteres (avisa y conserva
   lo que hay en pantalla y lo último que sí se guardó).
   Migración en diaNorm (idempotente, sin perder texto): una página antigua {t,x,f,c,k} pasa a entrada con un bloque de texto; Personaje (o con
   clave de semilla) → tipo personaje; Notas → nota; Aventura → nota con la marca «Aventura»; una categoría propia → marca con su nombre (si
   caben: hasta 12; si no, queda sin marca y el texto intacto). Un diario sin marcas guardadas recibe las de serie (editables y borrables). */
const DIAKEY='camp-diarios-v1',DIA_MAXCAP=150,DIA_MAXB=40,DIA_MAXX=20000,DIA_MAXIT=200,DIA_MAXMAR=12,DIA_MAXJSON=1500000,DIA_CATS=['Personaje','Aventura','Notas'];
const DIA_MAXDEL=2000,DIA_LAPIDA_MS=60*864e5;   // D4: lápidas guardadas como mucho y cuánto duran (60 días)
const DIA_COLORES={lacre:['Lacre','#8f1d1d'],vino:['Vino','#6b2233'],cuero:['Cuero','#7a4a22'],laton:['Latón viejo','#6e5a1e'],oliva:['Oliva','#4c5a26'],pino:['Pino','#1f4d3a'],tinta:['Tinta azul','#24406a'],ciruela:['Ciruela','#4e2a5a']};
const DIA_GLIFOS={
  espada:['Espada','<path d="M3 21 5.2 14.3 13 6.5l4.5 4.5-7.8 7.8L3 21Zm2.7-2.7 9.6-9.6" stroke-width="1.5"/><path d="m11.5 5 7.5 7.5M15.2 8.8l4.3-4.3m-1.2-1.2 2.4 2.4"/>'],
  gema:['Gema','<path d="M3 9 7 4h10l4 5-9 12L3 9ZM3 9h18M7 4l2 5 3 12 3-12 2-5"/>'],
  llave:['Llave','<circle cx="8" cy="8" r="4.5"/><path d="m11.3 11.3 8.8 8.8M15.8 15.8l2.5-2.5m0 5 2.5-2.5"/>'],
  pergamino:['Pergamino','<path d="M5 4h13a3 3 0 0 1 3 3v2h-4V5m0 4v10H6a3 3 0 0 1-3-3v-2h4v3M5 4a2 2 0 0 1 2 2v8M17 19a2 2 0 0 0 2-2M10 8h4m-4 4h4"/>'],
  estrella:['Estrella','<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>'],
  luna:['Luna','<path d="M20.5 15.5A9 9 0 0 1 8.5 3.5a9.2 9.2 0 1 0 12 12Z"/>'],
  calavera:['Calavera','<path d="M5 12a7 7 0 1 1 14 0v2.5L16 17v4H8v-4l-3-2.5V12Zm6 5 1-2 1 2m-2.5 1v3m3-3v3"/><circle cx="9" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.6" fill="currentColor" stroke="none"/>'],
  corazon:['Corazón','<path d="M12 20.5 4.7 13C.5 8.4 5.9 3 10 6l2 2 2-2c4.1-3 9.5 2.4 5.3 7L12 20.5Z"/>'],
  moneda:['Moneda','<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6.6" stroke-width="1.2"/><path d="M12 8.5 15.5 12 12 15.5 8.5 12Z"/>'],
  ojo:['Ojo','<path d="M2.5 12s3.5-6.1 9.5-6.1 9.5 6.1 9.5 6.1-3.5 6.1-9.5 6.1S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.6"/>'],
  bandera:['Bandera','<path d="M5 21V3m0 1c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>'],
  interrogacion:['Interrogación','<path d="M7.5 7a4.5 4.5 0 0 1 9 0c0 2.2-1.5 3-3 4.3-1.2 1-1.5 1.9-1.5 3.3"/><circle cx="12" cy="19" r="1.2" fill="currentColor" stroke="none"/>'],
  escudo:['Escudo','<path d="M12 3 21 6v5.5c0 4.7-3 7.4-9 10-6-2.6-9-5.3-9-10V6l9-3Zm0 3v12" stroke-width="1.65"/>'],
  pluma:['Pluma','<path d="M4 21 16 8M7 17C3.9 11 9 4 21 3c0 9-6 16-12 15M10 13.5v-4m0 4.5 5-.5M13 10.5l.5-3.5"/><path d="M3 21h5"/>'],
  bolsa:['Bolsa','<path d="M4 8h16l1 12H3L4 8Zm0 0 3 6h10l3-6M9 8V5a3 3 0 0 1 6 0v3"/><rect x="10" y="12.5" width="4" height="3.5" rx="0.5"/>'],
  persona:['Persona','<circle cx="12" cy="7" r="3.8"/><path d="M4.5 20v-2.4c0-3.1 3.1-5.3 7.5-5.3s7.5 2.2 7.5 5.3V20Z"/>']};
const DIA_MARCAS0=[['m-imp','Importante','lacre','estrella'],['m-pis','Pista','tinta','ojo'],['m-mis','Misterio','ciruela','interrogacion'],['m-pnj','PNJ','cuero','persona'],['m-bot','Botín','laton','gema'],['m-com','Compras','oliva','moneda'],['m-pen','Pendiente','pino','bandera']];
const DIA_TIPOS={sesion:{n:'Sesión',ico:'t-sesion',rib:'#c0566a',desc:'Resumen del máster y tus notas'},nota:{n:'Nota libre',ico:'g-pluma',rib:'#b9a060',desc:'Texto libre'},
  lista:{n:'Lista de tareas',ico:'t-lista',rib:'#5fa07c',desc:'Casillas para marcar'},compras:{n:'Compras',ico:'g-bolsa',rib:'#c0903a',desc:'Artículos, cantidades y precio en po'},
  personaje:{n:'Personaje',ico:'g-persona',rib:'#6f90c0',desc:'Sobre tu personaje'}};
var DIA=null,DIA_OK={};   // DIA_OK: el último JSON que sí se guardó de cada diario (lo que queda si uno se pasa de tamaño)
const diaIdOk=v=>{const s=String(v==null?'':v).slice(0,40);return /^[A-Za-z0-9_-]+$/.test(s)?s:'';};
const diaTx=(v,n)=>String(v==null?'':v).slice(0,n);
const diaIso=v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v||''))?String(v):'';
const diaNum=(v,max)=>{const n=+v;return Number.isFinite(n)?Math.max(0,Math.min(max,Math.round(n*100)/100)):0;};
function diaFm(o){
  if(!o||typeof o!=='object')return null;const a=Math.max(0,Math.min(9999,Math.floor(+o.a)||0));
  if(typeof o.m==='string'){const f=Harptos.FIESTAS.find(x=>x.k===o.m);return f?{d:1,m:f.k,a}:null;}
  const m=Math.floor(+o.m);return m>=1&&m<=60?{d:Math.max(1,Math.min(400,Math.floor(+o.d)||1)),m,a}:null;   // solo la forma: cuántos meses y días hay lo dice el calendario de la campaña (puede ser otro que Harptos), que aquí aún puede no estar cargado
}
/* D4: cada entrada, bloque y marca puede llevar u (ms de su última modificación; sin u = 0, lo anterior a D4) */
const diaU=v=>{const n=Math.floor(+v);return Number.isFinite(n)&&n>0?n:0;};
/* lápidas {id,u}: la más reciente por id, como mucho max (las más nuevas), ordenadas por id */
const diaLapidas=(a,max)=>{const lap=new Map();for(const x of (Array.isArray(a)?a:[])){const id=x&&diaIdOk(x.id),u=x&&diaU(x.u);if(id&&u&&!(lap.get(id)>=u))lap.set(id,u);}
  return [...lap].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1)).slice(0,max).map(([id,u])=>({id,u})).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);};
function diaBloqueNorm(b,i,eid){const o=diaBloqueNorm0(b,i,eid);if(o&&diaU(b.u))o.u=diaU(b.u);return o;}
function diaBloqueNorm0(b,i,eid){
  if(!b||typeof b!=='object')return null;
  const id=diaIdOk(b.id)||('b'+eid+'-'+i);
  if(b.tipo==='dm')return {id,tipo:'dm',ses:diaTx(b.ses,80),n:Math.max(0,Math.min(9999,Math.floor(+b.n)||0)),nombre:diaTx(b.nombre,120),fecha:diaIso(b.fecha),x:diaTx(b.x,DIA_MAXX),
    esc:(Array.isArray(b.esc)?b.esc:[]).filter(s=>s&&typeof s==='object').slice(0,40).map(s=>({t:diaTx(s.t,120),tipo:diaTx(s.tipo,20),r:diaTx(s.r,600)})),ed:diaIso(b.ed)||null};
  if(b.tipo==='lista'||b.tipo==='compras'){const c=b.tipo==='compras',vistos=new Set();let ult=-1;
    /* D5: cada elemento lleva id (los antiguos sin id: <id del bloque>-<posición>, igual en todos los clientes), o (orden: el que no lo tiene
       va detrás del anterior) y u; el bloque lleva sus lápidas de elementos (del) */
    const it=(Array.isArray(b.it)?b.it:[]).filter(x=>x&&typeof x==='object').slice(0,DIA_MAXIT).map((x,k)=>{let iid=diaIdOk(x.id)||(id+'-'+k);if(vistos.has(iid))iid=id+'-'+k;vistos.add(iid);
      const o={id:iid,x:diaTx(x.x,c?120:200),ok:!!x.ok};if(c){o.q=diaNum(x.q,99999);o.p=diaNum(x.p,10000000);const rf=diaTx(x.ref,140).trim();if(/^objetos:./.test(rf))o.ref=rf;}   // D7: ref al objeto del compendio
      const oo=x.o!=null&&x.o!==''&&Number.isFinite(+x.o)?Math.floor(+x.o):ult+1;o.o=oo;ult=Math.max(ult,oo);if(diaU(x.u))o.u=diaU(x.u);return o;});
    const r={id,tipo:b.tipo,t:diaTx(b.t,80),it},dl=diaLapidas(b.del,400);if(dl.length)r.del=dl;return r;}
  const o={id,tipo:'texto',x:diaTx(b.x,DIA_MAXX)},et=diaTx(b.et,60).trim();if(et)o.et=et;if(/^[a-z]{1,20}$/.test(b.k||''))o.k=b.k;return o;
}
function diaNorm(d){
  d=d&&typeof d==='object'?d:{};
  const mar=[],usadas=new Set();
  const ponMarca=(id,n,c,g,u)=>{n=diaTx(n,20).trim();if(!n||mar.length>=DIA_MAXMAR||mar.some(x=>fold(x.n)===fold(n)))return null;
    id=diaIdOk(id);if(!id||usadas.has(id))id='m'+uid();usadas.add(id);const m={id,n,c:DIA_COLORES[c]?c:'vino',g:DIA_GLIFOS[g]?g:'estrella'};if(diaU(u))m.u=diaU(u);mar.push(m);return m;};
  if(Array.isArray(d.mar)){for(const m of d.mar)if(m&&typeof m==='object')ponMarca(m.id,m.n,m.c,m.g,m.u);}
  else for(const [id,n,c,g] of DIA_MARCAS0)ponMarca(id,n,c,g);   // diario nuevo o del modelo de páginas: las marcas de serie
  const CICLO=['tinta','ciruela','oliva','pino','laton','cuero','lacre','vino'];
  const marcaCat=n=>{n=diaTx(n,20).trim();const ya=mar.find(x=>fold(x.n)===fold(n));if(ya)return ya.id;const m=ponMarca('',n,CICLO[mar.length%CICLO.length],fold(n)==='aventura'?'espada':'pergamino');return m?m.id:null;};
  const ids=new Set(),cap=[],sesUsadas=new Set();
  for(const c of (Array.isArray(d.cap)?d.cap:[])){
    if(cap.length>=DIA_MAXCAP)break;if(!c||typeof c!=='object')continue;
    let id=diaIdOk(c.id);if(!id||ids.has(id))id=uid();ids.add(id);
    const f=diaIso(c.f),k=/^[a-z]{1,20}$/.test(c.k||'')?c.k:'';
    if(!Array.isArray(c.b)){   // página del modelo antiguo {t,x,f,c,k}: entrada con un bloque de texto
      const cat=String(c.c||'').trim().slice(0,40)||(/^(trasfondo|lugar de origen)$/i.test(String(c.t||'').trim())?'Personaje':'Aventura'),fc=fold(cat);
      const tp=fc==='personaje'||k?'personaje':'nota',tg=[];
      if(fc!=='personaje'&&fc!=='notas'){const m=marcaCat(cat);if(m)tg.push(m);}
      const b={id:'b'+id,tipo:'texto',x:diaTx(c.x,DIA_MAXX)};if(k)b.k=k;
      cap.push({id,t:diaTx(c.t,120),f,fm:null,tp,tg,b:[b],ses:null,k});continue;}
    const tg=[...new Set((Array.isArray(c.tg)?c.tg:[]).map(String))].filter(x=>mar.some(m=>m.id===x));
    let ses=c.ses?diaTx(c.ses,80):null;if(ses&&sesUsadas.has(ses))ses=null;if(ses)sesUsadas.add(ses);   // una entrada por sesión (la primera se queda el id)
    const e={id,t:diaTx(c.t,120),f,fm:diaFm(c.fm),tp:DIA_TIPOS[c.tp]?c.tp:'nota',tg,b:c.b.slice(0,DIA_MAXB).map((b,i)=>diaBloqueNorm(b,i,id)).filter(Boolean),ses,k};
    if(diaU(c.u))e.u=diaU(c.u);cap.push(e);
  }
  // desc: sesiones que el dueño descartó o cuya entrada borró (no se vuelven a crear ni a avisar)
  const desc=[...new Set((Array.isArray(d.desc)?d.desc:[]).map(x=>diaTx(x,80).trim()).filter(Boolean))].slice(-300);
  // del (D4): lápidas {id,u} de entradas, bloques y marcas borrados, para que la fusión no los resucite (la más reciente por id)
  const lap=new Map();for(const x of (Array.isArray(d.del)?d.del:[])){const id=x&&diaIdOk(x.id),u=x&&diaU(x.u);if(id&&u&&!(lap.get(id)>=u))lap.set(id,u);}
  const del=[...lap].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1)).slice(0,DIA_MAXDEL).map(([id,u])=>({id,u})).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  return {v:2,cap,mar,auto:d.auto!==false,desc,ed:+d.ed||0,sem:d.sem?1:0,ua:diaU(d.ua),del};
}
function diaLoad(){if(DIA)return DIA;DIA={};try{const o=JSON.parse(Store.get(DIAKEY)||'{}');if(o&&typeof o==='object')for(const [k,v] of Object.entries(o)){if(/^[A-Za-z0-9_-]{1,60}$/.test(k)){DIA[k]=diaNorm(v);try{DIA_OK[k]=JSON.stringify(v);}catch{}}}}catch{}return DIA;}
/* Guarda el mapa entero. Un diario que pase de DIA_MAXJSON caracteres no se guarda (se avisa y se conserva su última versión guardada) */
function diaSave(sinSello){
  const L=diaLoad(),partes=[],ahora=Date.now();let grande=false;
  for(const [k,v] of Object.entries(L)){let s='';try{s=JSON.stringify(v);}catch{s='';}
    if(s&&!sinSello&&s!==DIA_OK[k]){let p=null;try{p=DIA_OK[k]?diaNorm(JSON.parse(DIA_OK[k])):null;}catch{}diaSella(p,v,ahora);try{s=JSON.stringify(v);}catch{s='';}}   // D4: sella lo editado aquí (lo que llega de la nube no)
    if(!s||s.length>DIA_MAXJSON){grande=grande||!!s;if(DIA_OK[k])partes.push(JSON.stringify(k)+':'+DIA_OK[k]);continue;}
    DIA_OK[k]=s;partes.push(JSON.stringify(k)+':'+s);}
  if(grande)toast(T('El diario es demasiado grande y no se ha guardado el último cambio. Borra entradas o texto largo.'));
  try{Store.set(DIAKEY,'{'+partes.join(',')+'}');}catch{toast(T('No se pudo guardar'));return false;}
  return !grande;
}
const diaGet=id=>diaLoad()[id]||diaNorm({});
function diaPon(id,d){diaLoad();d.ed=Date.now();DIA[id]=diaNorm(d);return diaSave();}
/* D4: sella lo que cambió desde la última versión guardada p (u = ahora en la entrada, el bloque o la marca) y deja lápida de lo borrado.
   Sin versión anterior (diario nuevo), lo que no tenga u recibe ahora. Cambia d en el sitio. */
function diaSella(p,d,ahora){
  if(!d||typeof d!=='object'||!Array.isArray(d.cap))return d;
  const sin=o=>{const r={...o};delete r.u;return JSON.stringify(r);},lap=new Map((Array.isArray(d.del)?d.del:[]).map(x=>[x.id,x.u]));
  const borra=id=>{if(!(lap.get(id)>=ahora))lap.set(id,ahora);};
  const itNuevos=b=>{if(Array.isArray(b.it))for(const i of b.it)if(!i.u)i.u=ahora;};
  const itSella=(x,b)=>{   // D5: elemento a elemento en listas y compras; lápida (en el bloque) de los quitados
    if(!Array.isArray(b.it)||!x||!Array.isArray(x.it)){itNuevos(b);return;}
    const pi=new Map(x.it.map(i=>[i.id,i])),lb=new Map((Array.isArray(b.del)?b.del:[]).map(z=>[z.id,z.u]));
    for(const i of b.it){const q=pi.get(i.id);if(!q||sin(q)!==sin(i))i.u=ahora;}
    for(const q of x.it)if(!b.it.some(i=>i.id===q.id)&&!(lb.get(q.id)>=ahora))lb.set(q.id,ahora);
    const dl=[...lb].filter(([,u])=>u>=ahora-DIA_LAPIDA_MS).map(([id,u])=>({id,u}));if(dl.length)b.del=dl;else delete b.del;};
  if(!p||!Array.isArray(p.cap)){for(const e of d.cap){if(!e.u)e.u=ahora;for(const b of e.b){if(!b.u)b.u=ahora;itNuevos(b);}}for(const m of d.mar||[])if(!m.u)m.u=ahora;}
  else{
    const pe=new Map(p.cap.map(e=>[e.id,e]));
    for(const e of d.cap){const q=pe.get(e.id);
      if(!q){e.u=ahora;for(const b of e.b){b.u=ahora;itNuevos(b);}continue;}
      const pb=new Map(q.b.map(b=>[b.id,b]));let cambio=false;
      for(const b of e.b){const x=pb.get(b.id);itSella(x,b);if(!x||sin(x)!==sin(b)){b.u=ahora;cambio=true;}}
      for(const x of q.b)if(!e.b.some(b=>b.id===x.id)){borra(x.id);cambio=true;}
      if(!cambio){const a={...e,b:e.b.map(b=>b.id)},c={...q,b:q.b.map(b=>b.id)};delete a.u;delete c.u;cambio=JSON.stringify(a)!==JSON.stringify(c);}
      if(cambio)e.u=ahora;}
    for(const q of p.cap)if(!d.cap.some(e=>e.id===q.id))borra(q.id);
    const pm=new Map((p.mar||[]).map(m=>[m.id,m]));
    for(const m of d.mar||[]){const x=pm.get(m.id);if(!x||sin(x)!==sin(m))m.u=ahora;}
    for(const x of p.mar||[])if(!(d.mar||[]).some(m=>m.id===x.id))borra(x.id);
    if(!!p.auto!==!!d.auto)d.ua=ahora;
  }
  d.del=[...lap].filter(([,u])=>u>=ahora-DIA_LAPIDA_MS).map(([id,u])=>({id,u}));
  return d;
}
/* D4: fusión determinista de dos copias del mismo diario (la de este dispositivo y la de la cuenta). Conmutativa e idempotente con el mismo
   «ahora». Entradas, bloques y marcas se unen por id; con el mismo id gana la de u más reciente (si empatan con contenido distinto, en los
   bloques se guardan las dos: la otra como «<id>-c»). Una lápida quita lo que no se editó después de borrarse; caducan a los 60 días. desc se
   une; auto sigue al último que lo cambió (ua); el orden de entradas y marcas, al diario tocado el último (ed). Una sesión con dos entradas
   (dos dispositivos del dueño) se queda con la de menor id; la otra solo se conserva si tiene algo escrito, ya sin ses. Si se pasa de los
   topes, se queda lo más reciente y lo demás sale en fuera (para guardarlo aparte y avisar). → {d, fuera:{cap,mar,b}} */
function diaFusiona(A,B,ahora){
  A=diaNorm(A);B=diaNorm(B);ahora=+ahora||0;
  const J=x=>JSON.stringify(x),U=x=>x.u||0;
  const gana=(x,y)=>U(x)!==U(y)?(U(x)>U(y)?x:y):(J(x)>=J(y)?x:y);
  const lap=new Map();for(const x of [...A.del,...B.del]){if(ahora&&x.u<ahora-DIA_LAPIDA_MS)continue;if(!(lap.get(x.id)>=x.u))lap.set(x.id,x.u);}
  const vive=o=>!lap.has(o.id)||U(o)>lap.get(o.id);
  const P=A.ed!==B.ed?(A.ed>B.ed?A:B):(J(A)>=J(B)?A:B),Q=P===A?B:A;
  const unir=(pl,ql,fn)=>{const out=[],qm=new Map(ql.map(y=>[y.id,y]));for(const x of pl){const y=qm.get(x.id);out.push(...(y?fn(x,y):[x]));}
    const ps=new Set(pl.map(x=>x.id));for(const y of ql)if(!ps.has(y.id))out.push(y);return out;};
  /* D5: una lista o compra se funde elemento a elemento: por id, gana el de u más reciente; sus lápidas quitan lo no editado después; orden
     por o y luego id; el título del bloque, del más reciente */
  const elementos=(x,y)=>{
    const lp=new Map();for(const z of [...(x.del||[]),...(y.del||[])]){if(ahora&&z.u<ahora-DIA_LAPIDA_MS)continue;if(!(lp.get(z.id)>=z.u))lp.set(z.id,z.u);}
    const m=new Map();for(const i of [...x.it,...y.it]){const p=m.get(i.id);m.set(i.id,p?(J(p)===J(i)?p:gana(p,i)):i);}
    const it=[...m.values()].filter(i=>!lp.has(i.id)||U(i)>lp.get(i.id)).sort((a,b)=>(a.o-b.o)||(a.id<b.id?-1:a.id>b.id?1:0));
    const r={...gana(x,y),it},u=Math.max(U(x),U(y));if(u)r.u=u;else delete r.u;const dl=[...lp].map(([id,v])=>({id,u:v}));if(dl.length)r.del=dl;else delete r.del;return r;};
  const bloque=(x,y)=>{if(J(x)===J(y))return [x];if((x.tipo==='lista'||x.tipo==='compras')&&x.tipo===y.tipo)return [elementos(x,y)];const w=gana(x,y);if(U(x)!==U(y))return [w];const l=w===x?y:x;return [w,{...l,id:l.id.slice(0,37)+'-c'}];};
  const entrada=(x,y)=>{if(J(x)===J(y))return [x];const w=gana(x,y),l=w===x?y:x;return [{...w,b:unir(w.b,l.b,bloque)}];};
  let cap=unir(P.cap,Q.cap,entrada).filter(vive).map(e=>({...e,b:e.b.filter(vive)}));
  // marcas: por id y, si dos tienen el mismo nombre, la de menor id (las entradas pasan a ella)
  let mar=unir(P.mar,Q.mar,(x,y)=>[gana(x,y)]).filter(vive);const cambia=new Map(),pornom=new Map();
  for(const m of mar){const k=fold(m.n),ya=pornom.get(k);if(!ya||m.id<ya.id)pornom.set(k,m);}
  mar=mar.filter(m=>{const k=pornom.get(fold(m.n));if(k!==m)cambia.set(m.id,k.id);return k===m;});
  if(cambia.size)cap=cap.map(e=>({...e,tg:[...new Set(e.tg.map(t=>cambia.get(t)||t))]}));
  // una entrada por sesión
  const algo=e=>e.tg.length||e.fm||e.b.some(b=>b.tipo==='texto'?b.x.trim():b.tipo==='lista'||b.tipo==='compras'?b.it.length:false);
  const can=new Map();for(const e of cap)if(e.ses&&(!can.has(e.ses)||e.id<can.get(e.ses).id))can.set(e.ses,e);
  cap=cap.filter(e=>!e.ses||can.get(e.ses)===e||algo(e)).map(e=>e.ses&&can.get(e.ses)!==e?{...e,ses:null}:e);
  // topes: se queda lo más reciente
  const fuera={cap:[],mar:[],b:[],it:[]};
  const recientes=(l,n)=>{if(l.length<=n)return [l,[]];const s=new Set(l.slice().sort((x,y)=>U(y)-U(x)||(x.id<y.id?-1:1)).slice(0,n));return [l.filter(x=>s.has(x)),l.filter(x=>!s.has(x))];};
  let r=recientes(mar,DIA_MAXMAR);mar=r[0];fuera.mar=r[1];
  cap=cap.map(e=>{const q=recientes(e.b,DIA_MAXB);for(const b of q[1])fuera.b.push({e:e.id,...b});return q[1].length?{...e,b:q[0]}:e;});
  cap=cap.map(e=>e.b.some(b=>Array.isArray(b.it)&&b.it.length>DIA_MAXIT)?{...e,b:e.b.map(b=>{if(!Array.isArray(b.it)||b.it.length<=DIA_MAXIT)return b;const q=recientes(b.it,DIA_MAXIT);for(const i of q[1])fuera.it.push({e:e.id,b:b.id,...i});return {...b,it:q[0]};})}:e);
  r=recientes(cap,DIA_MAXCAP);cap=r[0];fuera.cap=r[1];
  const desc=[...new Set([...A.desc,...B.desc])].sort();
  const auto=A.ua!==B.ua?(A.ua>B.ua?A.auto:B.auto):(A.auto&&B.auto);
  const del=[...lap].map(([id,u])=>({id,u}));
  let d=diaNorm({cap,mar,auto,desc,ed:Math.max(A.ed,B.ed),sem:Math.max(A.sem,B.sem),ua:Math.max(A.ua,B.ua),del});
  while(d.cap.length&&J(d).length>DIA_MAXJSON){const v=d.cap.slice().sort((x,y)=>U(x)-U(y)||(x.id<y.id?1:-1))[0];fuera.cap.push(v);d={...d,cap:d.cap.filter(e=>e!==v)};}
  return {d,fuera};
}
const diaHoy=()=>new Date().toISOString().slice(0,10);
/* El diario nace con lo que dice la hoja del personaje: trasfondo, lugar de origen, aspecto, personalidad, ideales, vínculos, defectos, historia y notas.
   Solo añade lo que falta (nunca pisa lo escrito); «Rellenar desde la hoja» la vuelve a llamar. Desde el libro (D1) todo va en UNA entrada
   «Quién es <nombre>» (k:'hoja', tipo personaje) con un bloque de texto por sección (et = título, k = clave); una sección ya está si alguna
   entrada o bloque tiene su clave o su título (así no se duplican las páginas sueltas del modelo antiguo). Devuelve cuántas secciones añadió. */
const DIA_SEM=[['trasfondo','Trasfondo',f=>f.trasfondo?'Trasfondo: '+f.trasfondo:''],['lugar','Lugar de origen',f=>f.pers.lugar],
  ['aspecto','Aspecto',f=>[f.pers.aspecto,...[['edad','Edad'],['altura','Altura'],['peso','Peso'],['ojos','Ojos'],['piel','Piel'],['pelo','Pelo'],['alineamiento','Alineamiento']].map(([k,l])=>f.pers[k]?l+': '+f.pers[k]:'')].filter(Boolean).join('\n')],
  ['personalidad','Personalidad',f=>f.pers.personalidad],['ideales','Ideales',f=>f.pers.ideales],['vinculos','Vínculos',f=>f.pers.vinculos],['defectos','Defectos',f=>f.pers.defectos],['historia','Historia',f=>f.pers.historia],['notas','Notas de la hoja',f=>f.notas]];
function diaSemilla(f){
  if(!f||!f.id)return 0;const d=diaGet(f.id);
  const tiene=(k,t)=>d.cap.some(e=>e.k===k||(e.tp==='personaje'&&fold(e.t)===fold(t))||e.b.some(b=>b.tipo==='texto'&&(b.k===k||fold(b.et||'')===fold(t))));
  const nb=[];
  for(const [k,t,fn] of DIA_SEM){const x=String(fn(f)||'').trim();if(!x||tiene(k,t))continue;nb.push({id:'b'+uid(),tipo:'texto',et:t,k,x:x.slice(0,DIA_MAXX)});}
  let e=d.cap.find(x=>x.k==='hoja'),n=0;
  if(nb.length&&!e&&d.cap.length<DIA_MAXCAP){e={id:uid(),t:diaTx('Quién es '+(f.nombre||'tu personaje'),120),f:diaHoy(),fm:null,tp:'personaje',tg:[],b:[],ses:null,k:'hoja'};d.cap.push(e);}
  if(e){const sit=nb.slice(0,Math.max(0,DIA_MAXB-e.b.length));e.b.push(...sit);n=sit.length;}
  if(!n&&d.sem)return 0;
  d.sem=1;diaPon(f.id,d);return n;
}
/* D3: las sesiones publicadas. L = las notas de la campaña (CP); pub = scPub (lo que el jugador ve de una sesión del máster). Solo se lee lo
   publicado y solo de sesiones jugadas: en el cliente del máster, scPub(sesión); en el del jugador, la copia pub_<id>. Nunca campos.resumen
   ni escenas sin publicar. diaSesFuente → {nombre,fecha,x,esc} o null (no existe, no está jugada o el máster retiró lo publicado) */
const diaEscs=a=>(Array.isArray(a)?a:[]).filter(s=>s&&s.t&&s.pub!==false).slice(0,40).map(s=>({t:diaTx(s.t,120),tipo:diaTx(s.tipo,20),r:diaTx(s.r||s.d||'',600)}));
function diaSesFuente(L,ses,pub){
  const id=String(ses||'').replace(/^pub_/,'');if(!id||!Array.isArray(L))return null;
  const own=L.find(x=>x&&x.tipo==='sesion'&&x.id===id);
  if(own){const p=typeof pub==='function'?pub(own):null;if(!p||p.estado!=='jugada')return null;
    const x=diaTx(p.publico,DIA_MAXX).trim(),esc=diaEscs(p.escenas);return x||esc.length?{nombre:diaTx(p.nombre,120),fecha:diaIso(p.fecha),x,esc}:null;}
  const c=L.find(x=>x&&x.tipo==='sesion'&&x.id==='pub_'+id),k=c&&c.campos||{};if(!c||k.estado!=='jugada')return null;
  const x=diaTx(c.texto,DIA_MAXX).trim(),esc=diaEscs(k.escenas);return x||esc.length?{nombre:diaTx(c.nombre,120),fecha:diaIso(k.fecha),x,esc}:null;
}
/* las jugadas y publicadas, en orden: por fecha (sin fecha, al final), luego por la hora de inicio (solo la sabe el máster) y por id.
   Su posición es el número de sesión (no hay campo: se calcula al pintar; 0 = no se puede calcular) */
function diaSesJugadas(L,pub){
  const out=[],vistos=new Set();
  for(const x of (Array.isArray(L)?L:[])){if(!x||x.tipo!=='sesion')continue;const id=String(x.id).replace(/^pub_/,'');if(vistos.has(id))continue;vistos.add(id);
    const f=diaSesFuente(L,id,pub);if(f)out.push({id,f,ini:+((L.find(y=>y&&y.id===id)||{}).campos||{}).inicio||0});}
  return out.sort((a,b)=>(a.f.fecha||'9999').localeCompare(b.f.fecha||'9999')||a.ini-b.ini||a.id.localeCompare(b.id)).map((s,i)=>({...s,n:i+1}));
}
const diaSesNum=(L,ses,pub)=>{const id=String(ses||'').replace(/^pub_/,''),s=diaSesJugadas(L,pub).find(x=>x.id===id);return s?s.n:0;};
/* las publicadas que aún no tienen entrada en el diario d (ses único) ni las ha descartado su dueño (d.desc) */
function diaSesNuevas(d,L,pub){
  const ya=new Set(d.desc);for(const e of d.cap){if(e.ses)ya.add(e.ses);for(const b of e.b)if(b.tipo==='dm'&&b.ses)ya.add(b.ses);}
  return diaSesJugadas(L,pub).filter(s=>!ya.has(s.id));
}
/* la entrada de una sesión: la hoja del máster (bloque dm: el id de la sesión y la última versión vista, que es el respaldo) y «Mis notas de
   la sesión» vacío; sin fecha del mundo (se pone a mano) */
function diaSesEntrada(s){
  const f=s.f||{};
  return {id:uid(),t:diaTx(f.nombre||('Sesión '+(s.n||'')).trim(),120),f:f.fecha||diaHoy(),fm:null,tp:'sesion',tg:[],ses:s.id,k:'',
    b:[diaBloqueNorm({id:'b'+uid(),tipo:'dm',ses:s.id,nombre:f.nombre,fecha:f.fecha,x:f.x,esc:f.esc,ed:null},0,''),{id:'b'+uid(),tipo:'texto',et:'Mis notas de la sesión',x:''}]};
}
/* con auto, crea las que falten (idempotente: nunca duplica ni toca lo escrito). Devuelve [{e,n}] */
function diaAutoCrea(d,L,pub){
  if(!d||!d.auto)return [];const hechas=[];
  for(const s of diaSesNuevas(d,L,pub)){if(d.cap.length>=DIA_MAXCAP)break;const e=diaSesEntrada(s);d.cap.push(e);hechas.push({e,n:s.n});}
  return hechas;
}
/* pone al día la versión guardada de cada hoja del máster con lo publicado ahora (si el máster lo corrigió: ed = hoy). Lo retirado no se
   toca: su versión guardada es el respaldo. Solo cambia bloques dm; nunca lo del jugador. Devuelve si cambió algo */
function diaSnapRefresca(d,L,pub){
  let c=false;
  for(const e of d.cap)for(const b of e.b){if(b.tipo!=='dm'||!b.ses)continue;const f=diaSesFuente(L,b.ses,pub);if(!f)continue;
    const otro=b.x!==f.x||JSON.stringify(b.esc)!==JSON.stringify(f.esc);
    if(otro&&(b.x||b.esc.length))b.ed=diaHoy();
    if(otro||b.nombre!==f.nombre||b.fecha!==f.fecha){b.nombre=f.nombre;b.fecha=f.fecha;b.x=f.x;b.esc=f.esc;c=true;}}
  return c;
}
/* Lo que sigue usa la campaña cargada (CP, scPub). diaBloqueDm / diaEntradaSesion: el bloque y la entrada de una sesión por su id */
const diaCP=()=>{try{if(!cpLoaded){cpLoad();_set_cpLoaded(true);}}catch{}return Array.isArray(CP)?CP:[];};
function diaBloqueDm(ses){const s=diaSesJugadas(diaCP(),scPub).find(x=>x.id===String(ses||'').replace(/^pub_/,''));return s?diaSesEntrada(s).b[0]:null;}
function diaEntradaSesion(ses){const s=diaSesJugadas(diaCP(),scPub).find(x=>x.id===String(ses||'').replace(/^pub_/,''));return s?diaSesEntrada(s):null;}
/* quién crea entradas de sesión en un diario: solo su dueño. El jugador, en el del personaje de campaña vinculado a su cuenta; el máster, solo
   en un personaje de campaña sin jugador vinculado (el suyo). El máster nunca crea ni retoca nada en el diario de un jugador.
   D4: la misma cadena que es_dueno_diario (supabase/diario-personaje.sql): fch:<id>.jugador → pj:<jugador> → su usuario (o, si no, su nick)
   → perfiles.usuario de la cuenta, sin mayúsculas. Así el cliente solo sube un dia: que la base de datos acepta.
   B6: si la ficha lleva «dueno» (el uid de la cuenta dueña), manda eso: es del jugador conectado si coincide con su uid (SB_USER.id) y de otro
   si no; sin «dueno» (fichas de antes) o sin sesión, la cadena de siempre queda de respaldo. */
const diaUid=()=>String((SB_USER&&SB_USER.id)||'');
const diaYo=()=>String(SB_NAME||(SB_USER&&SB_USER.user_metadata&&SB_USER.user_metadata.usuario)||'').trim().toLowerCase();
function diaCuenta(f){   // la cuenta (usuario) del jugador que lleva el personaje, por f.jugador; '' si no hay
  if(!f||f.origen!=='campana'||!f.jugador)return '';const p=PARTY.find(x=>x&&x.id===f.jugador);if(!p)return '';
  return String(p.usuario!=null?p.usuario:p.nick||'').trim().toLowerCase();
}
function diaVinculado(f){   // ¿lo lleva un jugador con cuenta? (también por el grupo, para fichas de antes de que f.jugador fuera la tarjeta)
  if(f&&f.dueno&&f.dueno!==diaUid())return true;   // B6: es de otra cuenta
  if(diaCuenta(f))return true;let m=null;try{m=Grupos.dueno(GRP,f);}catch{}   // la ficha entera: con dueño, el miembro de esa cuenta
  if(m&&m.m.uid&&m.m.uid!==diaUid())return true;   // lo lleva un miembro con cuenta (otra que la de quien mira)
  const p=m&&PARTY.find(x=>x&&x.id===m.m.ref);return !!(p&&String(p.usuario!=null?p.usuario:p.nick||'').trim());
}
/* D4: funde la copia de aquí con la de la cuenta (diaFusiona). Lo que no cabe en los topes no se pierde: se guarda aparte en este dispositivo
   (DIA_FUERAKEY, por diario) y se avisa una vez */
const DIA_FUERAKEY='camp-diarios-fuera-v1';
function diaFundeNube(id,local,remoto){
  const r=diaFusiona(local,remoto,Date.now()),n=r.fuera.cap.length+r.fuera.mar.length+r.fuera.b.length+(r.fuera.it||[]).length;
  if(n){try{const o=JSON.parse(Store.get(DIA_FUERAKEY)||'{}')||{},l=Array.isArray(o[id])?o[id]:[];l.push({cuando:Date.now(),...r.fuera});o[id]=l.slice(-20);Store.set(DIA_FUERAKEY,JSON.stringify(o));}catch{}
    let nom='';try{const s=pjGet(id);nom=s&&s.f?s.f.nombre:'';}catch{}
    toast('Al juntar el diario'+(nom?' de '+nom:'')+' con el de la cuenta se pasaba del máximo: '+n+(n===1?' elemento antiguo se ha guardado':' elementos antiguos se han guardado')+' aparte en este dispositivo.',8000);}
  return r.d;
}
function diaEsDueno(f){
  if(!f||f.origen!=='campana')return false;
  if(esJug()){const u=diaUid();if(f.dueno&&u)return f.dueno===u;   // B6: el uid de la cuenta dueña manda
    const c=diaCuenta(f),yo=diaYo();return !!(c&&yo&&c===yo);}
  return !diaVinculado(f);
}
/* en el cliente dueño: pone al día las hojas guardadas y, con auto, crea las entradas que falten; guarda solo si cambió algo */
function diaSesSincro(fid){
  let f=null;try{const s=pjGet(fid);f=s&&s.f;}catch{}if(!diaEsDueno(f))return [];
  const L=diaCP(),d=diaGet(fid),hechas=diaAutoCrea(d,L,scPub),c=diaSnapRefresca(d,L,scPub);
  if(hechas.length||c)diaPon(fid,d);
  return hechas;
}
/* Fichas ya existentes: el objeto Diario en el inventario y sus páginas de partida. Solo lo hace el máster (el jugador lo recibe sincronizado). */
function pjSyncDiario(){
  if(esJug())return false;let cambio=false;
  for(const L of [PJ,PJC])for(let i=0;i<L.length;i++){const g=Ficha.sincDiario(L[i]);if(g!==L[i]){L[i]=g;cambio=true;}if(!diaGet(L[i].id).sem)diaSemilla(L[i]);}
  return cambio;
}
/* usos y munición de un objeto del inventario */
// resumen de una línea del objeto (daño, propiedades, CA, precio) leído del compendio
function pjInvResumen(i){
  const x=compFind('objetos',i.n);if(!x)return '';
  const cap=s=>String(s).replace(/_/g,' '),p=[];
  if(x.arma){p.push([x.arma.dano,x.arma.tipo].filter(Boolean).join(' '));if(x.arma.props&&x.arma.props.length)p.push(x.arma.props.map(cap).join(', '));}
  else if(x.arm&&x.arm.bono!=null)p.push('CA '+(x.arm.tipo==='escudo'?'+':'')+x.arm.bono);
  else if(x.arm&&x.arm.ca!=null)p.push('CA '+x.arm.ca+(x.arm.des?(x.arm.desMax!=null?' + Des (máx. '+x.arm.desMax+')':' + Des'):'')+(x.arm.fue?' · Fue '+x.arm.fue:'')+(x.arm.sig?' · Sigilo con desventaja':''));
  if(x.mag)p.unshift('+'+x.mag);if(x.bca)p.push('CA +'+x.bca);
  return p.filter(Boolean).join(' · ');
}
// Contenedor: «En un estuche para virotes de ballesta caben hasta 20 virotes.» → contiene 20 virotes (la info sale de la descripción del compendio)
function pjInvCont(i){const x=compFind('objetos',i.n);if(!x||x.k==='magico')return null;const m=hvText(x.d).match(/caben hasta (\d+) ([a-záéíóúñ]{3,})\./i);return m?{n:m[2],cap:+m[1]*Math.max(1,i.q)}:null;}
const pjInvCqAct=(i,c)=>i.cq==null?c.cap:Math.min(i.cq,c.cap);
function pjInvExtra(i){
  let h='';
  if(i.uso)h+='<span class="pjtag">'+esc(T('Usos'))+' '+(i.uso-i.ug)+'/'+i.uso+'</span><button type="button" class="btn sm" data-act="pjinvuso" data-id="'+esc(i.id)+'" data-d="1"'+(i.ug>=i.uso?' disabled':'')+'>'+esc(T('Usar'))+'</button><button type="button" class="btn sm ghost" data-act="pjinvrec" data-id="'+esc(i.id)+'"'+(i.ug?'':' disabled')+'>'+esc(T('Recargar'))+'</button>';
  const cx=compFind('objetos',i.n);   // conjuros que lanza el objeto: cada uno gasta sus cargas
  if(cx&&Array.isArray(cx.conj)&&cx.conj.length)h+='<span class="pjinvconj">'+cx.conj.map((c,k)=>'<button type="button" class="btn sm" data-act="pjinvconj" data-id="'+esc(i.id)+'" data-k="'+k+'" title="'+esc(T('Lanzar'))+' '+esc(c.n)+'"><span class="noi18n">✨ '+esc(c.n)+'</span> · '+c.c+'</button>').join('')+'</span>';
  if(i.mun)h+='<span class="pjtag">'+esc(T('Munición'))+'</span><button type="button" class="btn sm" data-act="pjinvuso" data-id="'+esc(i.id)+'" data-d="1"'+(i.q?'':' disabled')+'>'+esc(T('Gastar 1'))+'</button>';
  return h;
}
/* —— El libro del diario (D1, prototipos/grimorio-diario.html) ——
   Ruta #diario/<id de la ficha> (vista #view-diario). Cuero burdeos con latón; cintas Diario y Marcas por el borde derecho (Pendientes llega
   en D2); las marcas son solapas que asoman por el borde izquierdo de la tapa y filtran el índice (se combinan: todas a la vez); con más de 7
   o si no caben, se compactan (glifo y número; el nombre al pasar o enfocar). En estrecho (< 900 px), una fila de chips sobre el índice. El
   índice es un pliego (índice | portadilla) y cada entrada otro: la de sesión, cabecera y hoja del máster | «Mis notas de la sesión» a página
   completa (y el resto de bloques); las demás, cabecera y los primeros bloques que quepan | el resto. Lo que no cabe en una página se pagina
   dentro de ella («página X de N»: columnas CSS de una página de ancho), sin scroll. En estrecho, una página cada vez («‹ Anterior /
   Siguiente ›»). El jugador solo abre el de su personaje de campaña (gdPuede); el máster, cualquiera. El estado de la vista vive en GD (y la
   entrada abierta en sessionStorage), nunca en la clave del diario. Acciones con data-gd y campos con data-gdcampo (no pasan por data-act) */
export {DIAKEY,DIA_MAXCAP,DIA_MAXB,DIA_MAXX,DIA_MAXIT,DIA_MAXMAR,DIA_MAXJSON,DIA_CATS,DIA_MAXDEL,DIA_LAPIDA_MS,DIA_COLORES,DIA_GLIFOS,DIA_MARCAS0,DIA_TIPOS,DIA,DIA_OK,diaIdOk,diaTx,diaIso,diaNum,diaFm,diaU,diaLapidas,diaBloqueNorm,diaBloqueNorm0,diaNorm,diaLoad,diaSave,diaGet,diaPon,diaSella,diaFusiona,diaHoy,DIA_SEM,diaSemilla,diaEscs,diaSesFuente,diaSesJugadas,diaSesNum,diaSesNuevas,diaSesEntrada,diaAutoCrea,diaSnapRefresca,diaCP,diaBloqueDm,diaEntradaSesion,diaUid,diaYo,diaCuenta,diaVinculado,DIA_FUERAKEY,diaFundeNube,diaEsDueno,diaSesSincro,pjSyncDiario,pjInvResumen,pjInvCont,pjInvCqAct,pjInvExtra};
