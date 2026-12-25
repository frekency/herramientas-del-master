/* La Crónica (tanda 2, publicación): lo que el jugador puede ver de la campaña, en datos. Puro: sin DOM, sin almacenamiento y sin leer
   nada del máster. Necesita Harptos (reloj-core: fmNorm, fmCmp, fmOrdenar…) y Notas (notas-core: EV_TIPOS), que se cargan antes.

   1) Eventos (nota «evento», siempre de visibilidad 'dm'): su versión pública viaja como «pub:<id>» (jugadores.sql ya deja leerla). El evento
      completo (con «notas», privadas) NUNCA sale de «nota:<id>», que los jugadores no leen porque su visibilidad es 'dm'.
      CronicaDatos.contexto(sesiones) → {limite, ses, esc}
        sesiones: lo que scPub publica de cada sesión, con su id: [{id, estado, fm, fmFin, escenas:[{t}]}] (lo que no sea «jugada» no cuenta).
        limite: la fecha del mundo de FIN (fmFin; si no hay, fm) más tardía de las sesiones jugadas y publicadas; null si no hay ninguna
                con fecha del mundo. ses: Set de ids de esas sesiones. esc: Set de «id|título» de sus escenas publicadas.
      CronicaDatos.pubEvento(nota, ctx) → lo que el jugador recibe del evento o null:
        - no sale si no está marcado «pub», si no tiene tipo de evento válido, fecha del mundo válida o título;
        - sale entero si su fecha (o su FIN, si es un rango) es ≤ limite:
            {tipo:'evento', nombre, fecha, fin, ev, publico, sesion, escena, anuncio:false}
          (ev = tipo de evento; sesion/escena solo si esa sesión y esa escena ya están publicadas; si no, '');
        - si es posterior (o no hay límite) solo sale con «anuncia», y entonces SOLO título, fecha y tipo:
            {tipo:'evento', nombre, fecha, fin:null, ev, publico:'', sesion:'', escena:'', anuncio:true}
      CronicaDatos.copiaEvento(id, valor) → la nota «pub_<id>» del jugador (para Notas.norm) a partir de lo que llega por «pub:<id>».

   2) Datos del libro. CronicaDatos.libro(pubs, {hoy}) → el modelo que lee la Crónica. pubs = lo PÚBLICO de la campaña, con su id:
        en el máster (vista previa): CP.map(i => ({id:i.id, ini, ...scPub(i)})) sin los null (ini = campos.inicio, solo para numerar igual que el diario);
        en el jugador: CronicaDatos.desdeCopias(CP), que lee las copias «pub_<id>» (y nada más).
      Cada elemento: sesión {id, nombre, fecha, estado, publico, escenas:[{t,tipo,r,lugar,ok}], fm, fmFin} (sin «tipo» o tipo 'sesion');
      PNJ {id, tipo:'npc', nombre, publico, img, tok, estado, acompana, vercron}; misión {id, tipo:'mision', nombre, publico, img, verobj, estado, objetivos};
      evento {id, tipo:'evento', nombre, fecha, fin, ev, publico, sesion, escena, anuncio}. Los demás tipos se ignoran.
      Devuelve:
        caps      [{id, n, nombre, fecha, publico, escenas:[{t,tipo,r,lugar,ok,evs:[]}], fm, fmFin, evs:[], pausaEvs:[]}]
                  las jugadas, en el orden de diaSesJugadas (fecha de mesa, sin fecha al final; luego ini y id). n = su posición (1, 2…).
                  evs: eventos de la sesión entera o que caen en sus fechas del mundo; escenas[].evs: los vinculados a esa escena;
                  pausaEvs: los que caen entre la sesión anterior y esta («Mientras tanto»).
        trasfondo [evento]  los anteriores a la primera sesión («Antes de la Crónica»)
        proximas  [{id, nombre, fecha, estado, hora?, zona?}]  en curso primero y luego planeadas con fecha ≥ hoy, por fecha y hora. Solo nombre, fecha y hora.
        futura    la primera de proximas o null
        limite    fecha del mundo hasta la que ha llegado el grupo (o null)
        eventos   [evento] todos los recibidos (también los anunciados), por fecha del mundo (Harptos.fmOrdenar)
        anunciados [evento] los «Aún por llegar» (anuncio:true)
        linea     [{clase:'sesion', id, n, nombre, fecha, fm, fmFin} | {clase:'evento', …evento}] por fecha del mundo; las sesiones sin fm, al final
        pnj       [{id, tipo, nombre, publico, img, tok, estado, acompana}] por nombre (los que tienen «publico» o «vercron»; estado: Notas.PNJ_EST o ''); CronicaDatos.paginar(pnj, 4) los parte en páginas del álbum
        misiones  [{id, tipo, nombre, publico, img, verobj, estado, objetivos, cerrada}] pendientes primero (cerrada = completada o fallida)
      Fragmentos reservados del resumen (solo algunos jugadores): ver la sección 3 (analizar, repartir, componer, vistaMaster).
   La Crónica no recibe nunca el estado del máster en crudo: solo esto. */
window.CronicaDatos=(()=>{
'use strict';
const H=()=>window.Harptos,N=()=>window.Notas;
const lista=v=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[];
const txt=(v,n)=>typeof v==='string'?(n?v.slice(0,n):v):'';
const fmOk=v=>!!H()&&H().fmValida(v);
const fmN=v=>fmOk(v)?H().fmNorm(v):null;
const fmCmp=(a,b)=>H().fmCmp(a,b);
const evTipoOk=t=>!!N()&&Array.isArray(N().EV_TIPOS)&&N().EV_TIPOS.includes(t);
const PNJ_EST=()=>N()&&Array.isArray(N().PNJ_EST)?N().PNJ_EST:[];
const conHora=c=>txt(c.hora)?{hora:txt(c.hora),zona:txt(c.zona)}:{};   // la hora de la partida, si la tiene
const esSesion=x=>!x.tipo||x.tipo==='sesion';
const sinPub=id=>String(id||'').replace(/^pub_/,'');

/* ---------- 1) eventos ---------- */
function contexto(sesiones){
  let limite=null;const ses=new Set(),esc=new Set();
  for(const s of lista(sesiones)){
    if(esSesion(s)===false||s.estado!=='jugada'||!s.id)continue;
    const id=sinPub(s.id);ses.add(id);
    for(const e of lista(s.escenas))if(e.t)esc.add(id+'|'+e.t);
    const f=fmN(s.fmFin)||fmN(s.fm);   // la fecha del mundo de fin; si no la hay, la de inicio
    if(f&&(!limite||fmCmp(f,limite)>0))limite=f;
  }
  return {limite,ses,esc};
}
function pubEvento(i,ctx){
  if(!i||i.tipo!=='evento'||i.visibilidad!=='dm'||!H())return null;
  const c=i.campos&&typeof i.campos==='object'?i.campos:{},nombre=txt(i.nombre,120).trim(),fecha=fmN(c.fecha);
  if(!c.pub||!evTipoOk(c.tipo)||!fecha||!nombre)return null;
  const f2=fmN(c.fin),fin=f2&&fmCmp(f2,fecha)>0?f2:null;   // un fin anterior o igual al inicio no es un rango
  const lim=ctx&&ctx.limite?fmN(ctx.limite):null;
  if(!lim||fmCmp(fin||fecha,lim)>0)   // posterior a lo jugado (un rango cuenta por su fin): solo si se anuncia, y sin texto ni vínculos
    return c.anuncia?{tipo:'evento',nombre,fecha,fin:null,ev:c.tipo,publico:'',sesion:'',escena:'',anuncio:true}:null;
  const ses=ctx.ses instanceof Set&&c.sesion&&ctx.ses.has(c.sesion)?c.sesion:'';
  const escena=ses&&c.escena&&ctx.esc instanceof Set&&ctx.esc.has(ses+'|'+c.escena)?txt(c.escena,300):'';
  return {tipo:'evento',nombre,fecha,fin,ev:c.tipo,publico:txt(c.publico,400).trim(),sesion:ses,escena,anuncio:false};
}
/* la copia del jugador («pub_<id>»): lo anunciado se vuelve a recortar aquí por si llegara algo de más; «notas» no existe en lo que viaja */
function copiaEvento(id,v){
  v=v&&typeof v==='object'?v:{};const an=!!v.anuncio;
  return {id:'pub_'+id,tipo:'evento',nombre:v.nombre,texto:'',visibilidad:'jugadores',
    campos:{tipo:v.ev,fecha:v.fecha,fin:an?null:v.fin,publico:an?'':v.publico,pub:true,anuncia:an,sesion:an?'':v.sesion,escena:an?'':v.escena}};
}

/* ---------- 2) datos del libro ---------- */
/* las copias «pub_<id>» del jugador → la misma forma que scPub (con su id sin «pub_»). Solo lee las copias: lo demás de CP se ignora */
function desdeCopias(items){
  const out=[];
  for(const x of lista(items)){
    if(!String(x.id||'').startsWith('pub_'))continue;
    const id=sinPub(x.id),c=x.campos&&typeof x.campos==='object'?x.campos:{};
    if(x.tipo==='sesion')out.push({id,nombre:txt(x.nombre),fecha:txt(c.fecha),...conHora(c),estado:txt(c.estado),publico:txt(x.texto).trim(),
      escenas:lista(c.escenas).filter(e=>e.t).map(e=>({t:txt(e.t),tipo:txt(e.tipo),r:txt(e.r),lugar:txt(e.lugar),ok:!!e.ok})),fm:fmN(c.fm),fmFin:fmN(c.fmFin)});
    else if(x.tipo==='npc')out.push({id,tipo:'npc',nombre:txt(x.nombre),publico:txt(x.texto).trim(),img:x.img||null,tok:x.tok||null,estado:txt(c.estado),acompana:!!c.acompana,vercron:!!c.vercron});
    else if(x.tipo==='mision'){const v=!!c.verobj;out.push({id,tipo:'mision',nombre:txt(x.nombre),publico:txt(x.texto).trim(),img:x.img||null,tok:x.tok||null,verobj:v,estado:v?txt(c.estado):'',objetivos:v?lista(c.objetivos):[]});}
    else if(x.tipo==='evento'){const an=!!c.anuncia;out.push({id,tipo:'evento',nombre:txt(x.nombre),fecha:fmN(c.fecha),fin:an?null:fmN(c.fin),ev:txt(c.tipo),publico:an?'':txt(c.publico).trim(),sesion:an?'':txt(c.sesion),escena:an?'':txt(c.escena),anuncio:an});}
  }
  return out;
}
const paginar=(l,n)=>{n=Math.max(1,n|0||4);const o=[];l=Array.isArray(l)?l:[];for(let i=0;i<l.length;i+=n)o.push(l.slice(i,i+n));return o;};
const porNombre=(a,b)=>String(a.nombre||'').localeCompare(String(b.nombre||''),'es');
function libro(pubs,op){
  op=op||{};const hoy=typeof op.hoy==='string'&&op.hoy?op.hoy:(d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'))(new Date());
  const L=lista(pubs).map(x=>({...x,id:sinPub(x.id)})).filter(x=>x.id);
  const ses=L.filter(esSesion);
  const caps=ses.filter(s=>s.estado==='jugada'&&(txt(s.publico).trim()||lista(s.escenas).length))
    .sort((a,b)=>(a.fecha||'9999').localeCompare(b.fecha||'9999')||(+a.ini||0)-(+b.ini||0)||a.id.localeCompare(b.id))
    .map((s,i)=>({id:s.id,n:i+1,nombre:txt(s.nombre),fecha:txt(s.fecha),publico:txt(s.publico).trim(),
      escenas:lista(s.escenas).map(e=>({t:txt(e.t),tipo:txt(e.tipo),r:txt(e.r),lugar:txt(e.lugar),ok:!!e.ok,evs:[]})),fm:fmN(s.fm),fmFin:fmN(s.fmFin),evs:[],pausaEvs:[]}));
  const abierta=s=>s.estado==='en curso'||s.estado==='en pausa';   // la sesión que se está jugando, también en pausa
  const proximas=ses.filter(s=>abierta(s)||(s.estado==='planeada'&&s.fecha&&s.fecha>=hoy))
    .map(s=>({id:s.id,nombre:txt(s.nombre),fecha:txt(s.fecha),...conHora(s),estado:s.estado}))
    .sort((a,b)=>abierta(b)-abierta(a)||(a.fecha||'9999').localeCompare(b.fecha||'9999')||(a.hora||'99').localeCompare(b.hora||'99')||a.id.localeCompare(b.id));
  const {limite}=contexto(caps.map(c=>({...c,estado:'jugada'})));
  const eventos=H()?H().fmOrdenar(L.filter(x=>x.tipo==='evento'&&fmOk(x.fecha)&&x.nombre).map(x=>({id:x.id,tipo:'evento',nombre:txt(x.nombre),fecha:fmN(x.fecha),
    fin:x.anuncio?null:fmN(x.fin),ev:txt(x.ev),publico:x.anuncio?'':txt(x.publico).trim(),sesion:x.anuncio?'':txt(x.sesion),escena:x.anuncio?'':txt(x.escena),anuncio:!!x.anuncio})),e=>e.fecha):[];
  /* reparto en la lectura (como el prototipo): escena vinculada › sesión vinculada o la que lo contiene en sus fechas › pausa antes de la siguiente › trasfondo */
  const trasfondo=[];
  for(const e of eventos.filter(x=>!x.anuncio)){
    const c=(e.sesion&&caps.find(x=>x.id===e.sesion))||caps.find(x=>x.fm&&fmCmp(x.fm,e.fecha)<=0&&fmCmp(e.fecha,x.fmFin||x.fm)<=0);
    if(c){const es=e.escena?c.escenas.find(x=>x.t===e.escena):null;(es?es.evs:c.evs).push(e);continue;}
    const sig=caps.find(x=>x.fm&&fmCmp(x.fm,e.fecha)>0);
    if(!caps.length||sig===caps[0])trasfondo.push(e);else if(sig)sig.pausaEvs.push(e);else caps[caps.length-1].evs.push(e);
  }
  const linea=H()?H().fmOrdenar([...caps.map(c=>({clase:'sesion',id:c.id,n:c.n,nombre:c.nombre,fecha:c.fecha,fm:c.fm,fmFin:c.fmFin})),...eventos.map(e=>({clase:'evento',...e}))],
    x=>x.clase==='sesion'?x.fm:x.fecha):[];
  const pnj=L.filter(x=>x.tipo==='npc'&&(txt(x.publico).trim()||x.vercron)).map(x=>({id:x.id,tipo:'npc',nombre:txt(x.nombre),publico:txt(x.publico).trim(),img:x.img||null,tok:x.tok||null,
    estado:PNJ_EST().includes(x.estado)?x.estado:'',acompana:!!x.acompana})).sort(porNombre);
  const misiones=L.filter(x=>x.tipo==='mision').map(x=>{const v=!!x.verobj,estado=v?txt(x.estado):'';
    return {id:x.id,tipo:'mision',nombre:txt(x.nombre),publico:txt(x.publico).trim(),img:x.img||null,verobj:v,estado,objetivos:v?lista(x.objetivos).map(o=>({t:txt(o.t),ok:!!o.ok})):[],cerrada:estado==='completada'||estado==='fallida'};})
    .filter(x=>x.publico||x.verobj).sort((a,b)=>a.cerrada-b.cerrada||porNombre(a,b));
  return {caps,trasfondo,proximas,futura:proximas[0]||null,limite,eventos,anunciados:eventos.filter(e=>e.anuncio),linea,pnj,misiones};
}

/* ---------- 3) fragmentos reservados del resumen ---------- */
/* El máster escribe en «Resumen para los jugadores» bloques que solo ven algunos jugadores:
       :::para Aelar, Brisa
       Solo ellos lo saben.
       :::
   Lo que viaja a TODOS (fila «pub:<id>») es el texto con una marca de línea en lugar de cada bloque (":::r1:::"); el contenido de cada bloque viaja
   aparte, en una fila por jugador («pubj:<id>:<uid>», que la cuenta solo entrega a su dueño). Cada jugador recompone su texto con lo suyo (componer).
     analizar(texto) → {publico, bloques:[{n, nombres:[…], t}], sinCerrar}      publico = texto con las marcas; n empieza en 1
     repartir(texto, jugadores) → {publico, filas:{uid:{n:t}}, bloques:[{n, t, nombres, para:[nombre visible], uids:[…], desconocidos:[…]}], sinCerrar}
       jugadores = [{uid, n, nombres:[…]}] (nombres: con qué se les puede nombrar: su nombre, usuario, personaje…); sin acentos ni mayúsculas
       Un bloque sin ningún jugador reconocido no lo ve nadie (se falla cerrado: nunca pasa al texto de todos)
     componer(publico, textos) → publico con cada marca sustituida por su cita («> **Solo para …**» + el texto); textos = {n:{t, etiqueta}};
       las marcas sin texto desaparecen
     vistaMaster(texto, jugadores) → el texto con TODOS los fragmentos puestos, cada uno marcado con quién lo ve (vista previa del máster) */
const R_ABRE=/^:::\s*para\s+(\S.*?)\s*$/i,R_CIERRA=/^:::\s*$/,R_MARCA=/^:::r(\d{1,3}):::$/;
const clave=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const trozos=s=>String(s).split(/\s*[,;]\s*/).map(x=>x.trim()).filter(Boolean);
function analizar(texto){
  const out=[],bloques=[];let cur=null,sinCerrar=false;
  const cierra=()=>{
    if(!cur)return;const t=cur.l.join('\n').trim();
    if(t){const n=bloques.length+1;bloques.push({n,nombres:cur.nombres,t});out.push('',':::r'+n+':::','');}
    cur=null;
  };
  for(const raw of String(texto==null?'':texto).replace(/\r/g,'').split('\n')){
    const l=raw.trim();
    if(cur){if(R_CIERRA.test(l))cierra();else if(!R_MARCA.test(l))cur.l.push(raw);continue;}
    let m;
    if((m=l.match(R_ABRE))){cur={nombres:trozos(m[1]),l:[]};continue;}
    if(R_MARCA.test(l))continue;   // una marca escrita a mano no vale: solo las pone esta función
    out.push(raw);
  }
  if(cur){sinCerrar=true;cierra();}   // sin «:::» de cierre el bloque llega hasta el final, y sigue siendo reservado
  return {publico:out.join('\n').replace(/\n{3,}/g,'\n\n').trim(),bloques,sinCerrar};
}
function repartir(texto,jugadores){
  const a=analizar(texto),js=lista(jugadores).filter(j=>j.uid),filas={};
  const bloques=a.bloques.map(b=>{
    const uids=[],para=[],desconocidos=[];
    const hallar=nm=>{const k=clave(nm);return k?js.find(x=>[x.n].concat(Array.isArray(x.nombres)?x.nombres:[]).some(y=>clave(y)===k)):null;};
    const piezas=[];   // «Aelar y Brisa»: si el nombre entero no es de nadie, se parte por « y »
    for(const nm of b.nombres)if(hallar(nm))piezas.push(nm);else piezas.push(...nm.split(/\s+y\s+/i).map(x=>x.trim()).filter(Boolean));
    for(const nm of piezas){
      const j=hallar(nm);
      if(!j){desconocidos.push(nm);continue;}
      if(!uids.includes(j.uid)){uids.push(j.uid);para.push(j.n||nm);}
    }
    for(const u of uids)(filas[u]=filas[u]||{})[b.n]=b.t;
    return {...b,uids,para,desconocidos};
  });
  return {publico:a.publico,filas,bloques,sinCerrar:a.sinCerrar};
}
const citar=(etq,t)=>'> **'+String(etq).replace(/\*/g,'')+'**\n'+String(t).split('\n').map(x=>x.trim()).filter(Boolean).map(x=>'> '+x).join('\n');
function componer(publico,textos){
  const tx=textos&&typeof textos==='object'?textos:{};
  return String(publico==null?'':publico).replace(/\r/g,'').split('\n').map(raw=>{
    const m=raw.trim().match(R_MARCA);if(!m)return raw;
    const x=tx[m[1]];return x&&typeof x.t==='string'&&x.t.trim()?'\n'+citar(x.etiqueta||'Solo para ti',x.t)+'\n':'';
  }).join('\n').replace(/\n{3,}/g,'\n\n').trim();
}
const unir=l=>l.length<2?(l[0]||''):l.slice(0,-1).join(', ')+' y '+l[l.length-1];
function vistaMaster(texto,jugadores){
  const r=repartir(texto,jugadores),tx={};
  for(const b of r.bloques){
    const quien=[...b.para,...b.desconocidos.map(x=>x+' (sin reconocer)')];
    tx[b.n]={t:b.t,etiqueta:'Solo para '+(unir(quien)||'nadie')+(b.uids.length?'':' (no lo ve nadie)')};
  }
  return componer(r.publico,tx);
}
return {contexto,pubEvento,copiaEvento,desdeCopias,libro,paginar,analizar,repartir,componer,vistaMaster};
})();
