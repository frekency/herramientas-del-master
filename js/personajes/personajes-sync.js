import '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {$} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {cambiosPuerta,PJ,PJC,PJCKEY,pjCargado,pjLoad,PJX} from './personajes-motor.js';
import {grpSync,renderParty} from '../campana/grupos-campana.js';
import {pjRender} from './personajes.js';
import {renderCampana} from '../campana/campana.js';
import {esJug,jugSinPj,pjAvisos} from '../nucleo/jugador.js';
import {showView} from '../nucleo/paginas.js';
import {fondoAviso} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {campSoloLectura,MARCAS,SB,SB_DM,SB_USER,SC,scAvisoGrande,scAvisoPisadas,scAvisoVeto,scDisparador,scRechazos} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
/* ---------- personajes en la cuenta (tabla «personajes», supabase/personajes.sql) ----------
   Cada personaje es una fila con su dueño (dueno_id), quien lo creó (creado_por), la campaña a la que está unido (campana_id; null = libre),
   su estado en la campaña (activo/retirado, lo cambia solo el máster) y la ficha (valor). La biblioteca local (fichas-v1, repartida en PJ, PJC y
   PJX por personajes-motor.js) se sincroniza con ella por elemento (Sincro, clave «p:<id>»), con su propio estado en la raíz (pj-sync-v1):
   · BAJA lo que la cuenta deja ver (la RLS filtra: lo mío, lo que creé y lo unido a mis campañas de máster) cambiado desde la última vez; una
     ficha bajada se coloca en su lista (libre, campaña activa u otra campaña) con dueno, campana (id local) y campanaR (uuid) sacados de la fila.
     Si la campaña no está en este dispositivo queda en PJX con campanaR y sin id local («unida a una campaña que no está aquí»).
   · SUBE lo tocado aquí: altas, cambios, unir y quitar (campana_id) y borrados (lógicos: borrado=true). Las notas del máster (dm) nunca suben
     dentro de la ficha (viajan en «dmn:» de la campaña) y el estado de la columna solo lo manda el máster de esa campaña.
   · Un jugador en una campaña cerrada solo baja (B7): sus fichas unidas a ella no se suben. Si la cuenta rechaza un cambio por permisos (42501 o el
     disparador) se veta esa ficha en esta sesión y se avisa una vez, como en la campaña (P0001 de un límite, p. ej. 200 personajes por jugador, no es un permiso: va a «grande», ver scDisparador). Un rechazo por versión (otro dispositivo se adelantó) NO
     veta: dos en una pasada la dejan para la siguiente y tras RECH_MAX pasadas seguidas (scRechazos) solo se avisa. Si tras 0 filas la relectura ve la fila
     con la misma versión, o no la ve y no es mía, no fue una carrera sino un permiso (rls: se veta); si no la ve y es mía (dueño o creador) ya no existe y se
     repone (falta). Una ficha demasiado
     grande no se sube, no cuenta como pendiente y se avisa aparte (scAvisoGrande).
   Compañeros: de la vista personajes_companeros solo el resumen (nombre, retrato, clases, nivel y PG), aparte (pj-companeros-v1) y nunca en la
   biblioteca: son de solo lectura y no son fichas. pjsCompaneros() los da para el Grupo del jugador. */
const PJSKEY='pj-sync-v1',PJS_COMP_KEY='pj-companeros-v1';
const PJ_ID=/^[a-z0-9][a-z0-9_-]{0,39}$/,UUID=/^[0-9a-f-]{36}$/;
/* l: Sincro local; since: hora de la última fila bajada; m: lo último que dijo la cuenta de cada personaje {d: dueño, c: campaña, cp: quién lo creó} */
var PJS={l:Sincro.vacio(),since:null,m:{},uid:'',cargada:false,busy:false,veto:new Set(),rech:{},grandes:new Set(),falta:new Set(),vueltas:0,msg:'',avisoError:false,fallo:false};   // veto: fichas que la cuenta no deja escribir (permisos) o rechazadas por versión pasada tras pasada; rech: clave → pasadas seguidas con rechazo por versión; falta: fichas mías que se vio que ya no existían en la cuenta (se reponen; si no se puede, veto sin aviso de permisos); grandes: fichas que no caben en la cuenta; fallo: la última pasada no pudo subirlo todo (aviso «No guardado», js/cuenta/marcas.js)
var PJS_COMP={uid:'',l:[],cargada:false};
function pjsCargar(){
  const yo=(SB_USER&&SB_USER.id)||'';
  if(PJS.cargada&&PJS.uid===yo)return;
  PJS.cargada=true;PJS.uid=yo;PJS.l=Sincro.vacio();PJS.since=null;PJS.m={};PJS.veto=new Set();PJS.rech={};PJS.grandes=new Set();PJS.falta=new Set();
  try{const o=JSON.parse(Store.root.get(PJSKEY)||'null');
    if(o&&o.uid===yo){PJS.l=Sincro.norm(o.l);if(o.m&&typeof o.m==='object')PJS.m=o.m;}}catch{}   // otra cuenta en este dispositivo: se empieza de cero
}
function pjsGuardar(){try{Store.root.set(PJSKEY,JSON.stringify({uid:PJS.uid,l:PJS.l,m:PJS.m}));}catch{}}   // since no se guarda: al cargar se relee todo una vez
/* dónde está cada ficha en este dispositivo */
function pjsBuscar(id){
  for(const arr of [PJ,PJC,PJX]){const i=arr.findIndex(x=>x&&x.id===id);if(i>=0)return {arr,i,f:arr[i]};}
  return null;
}
/* la campaña del dispositivo a la que está unida (la activa si está en PJC) */
function pjsCampLocal(f){
  if(!f)return null;const C=Store.campaigns;
  if(PJC.some(x=>x.id===f.id))return C.list().find(c=>c.id===C.active())||null;
  if(f.origen!=='campana')return null;
  return C.list().find(c=>(f.campana&&c.id===f.campana)||(f.campanaR&&c.remoto===f.campanaR))||null;
}
/* uuid de la campaña (en la cuenta) a la que está unida, o '' si es libre o la campaña solo está en este dispositivo */
function pjsCampR(f){
  const C=Store.campaigns;
  if(PJC.some(x=>x.id===f.id))return C.remote(C.active())||(f.origen==='campana'?f.campanaR:'')||'';
  if(f.origen!=='campana')return '';
  if(UUID.test(f.campanaR||''))return f.campanaR;
  const c=pjsCampLocal(f);return c?C.remote(c.id):'';
}
const pjsSolo=f=>{const c=pjsCampLocal(f);return !!c&&campSoloLectura(c.id);};   // B7: jugador en una campaña cerrada
const pjsMaster=cid=>{if(!cid)return false;const c=Store.campaigns.list().find(x=>x.remoto===cid);return !!c&&Store.campaigns.rol(c.id)!=='jugador';};
/* Si se movieron los dos lados (Sincro.fusionar), ¿gana lo de aquí, el último que guarda? No cuando la cuenta no lo deja escribir (clave vetada, jugador en
   campaña cerrada), ni cuando cambió de dueño o de campaña (eso lo deciden el dueño o el máster y una edición de la ficha no debe deshacerlo): ahí sigue
   mandando la cuenta. Frente a un borrado de la cuenta (restaurar con mi edición), solo si la ficha es mía o la creé yo. (Un borrado mío frente a una
   cuenta que se movió ya no llega aquí: Sincro.fusionar deja ganar lo ajeno.) Solo se usa en conflicto: sin él (la cuenta no se movió) se sube lo mío,
   también un cambio de campaña o de dueño; las fichas vetadas o de solo lectura se saltan al subir. */
function pjsLocalGana(k,L,X,yo){
  if(PJS.veto.has(k))return false;
  const id=k.slice(2),x=pjsBuscar(id);if(x&&pjsSolo(x.f))return false;
  if(X.borrado){const M=PJS.m[id]||{};return !M.d||M.d===yo||M.cp===yo;}
  return !!L.valor&&!!X.valor&&L.valor.c===X.valor.c&&L.valor.d===X.valor.d;
}
/* La ficha tal como va a la cuenta: sin notas del máster, sin el id local de la campaña ni el dueño de este dispositivo (van en sus columnas) */
function pjsValor(f){const v=JSON.parse(JSON.stringify(f));v.campana='';v.dueno='';if(Array.isArray(v.dm))v.dm=[];return v;}
/* Lo que se compara y se sube de cada personaje: {f: ficha, c: campana_id, d: dueno_id, e: estado (solo si soy su máster)} */
function pjsPaquete(f){
  const yo=(SB_USER&&SB_USER.id)||'',M=PJS.m[f.id]||{},c=pjsCampR(f)||null;
  const p={f:pjsValor(f),c,d:UUID.test(f.dueno||'')?f.dueno:(M.d||yo)};
  if(c&&pjsMaster(c))p.e=f.estado==='retirado'?'retirado':'activo';
  return p;
}
function pjsRemoto(r){
  if(r.borrado)return {valor:null,version:r.version,actualizado:Date.parse(r.actualizado)||0,borrado:true};
  const p={f:r.valor,c:r.campana_id||null,d:r.dueno_id};if(p.c&&pjsMaster(p.c))p.e=r.estado==='retirado'?'retirado':'activo';
  return {valor:p,version:r.version,actualizado:Date.parse(r.actualizado)||0,borrado:false};
}
/* una ficha de la lista antigua de la campaña activa (sin origen) también es de la campaña, como en pjBiblioteca */
const pjsOrigen=f=>f.origen==='campana'||!PJC.some(x=>x.id===f.id)?f:{...f,origen:'campana'};
/* {m: clave → paquete de cada ficha de la biblioteca, solo: claves de fichas que este dispositivo no debe subir (B7)} */
function pjsSnapshot(){
  if(!pjCargado)pjLoad();
  const m={},solo=new Set(),lib=[...PJ,...PJC,...PJX];
  for(const f of lib){if(!f||!PJ_ID.test(f.id||''))continue;const k='p:'+f.id;if(k in m)continue;
    m[k]=pjsPaquete(pjsOrigen(f));if(pjsSolo(f))solo.add(k);}
  return {m,solo};
}
/* Marca como editada la ficha cuyo paquete difiere de la referencia (Sincro.igual: mismo contenido, da igual el orden) y como borrada la que ya no está en
   la biblioteca (un borrado así no pisa lo que otro dispositivo editó: Sincro.fusionar). Devuelve las claves que no caben en la cuenta (editar las rechaza) */
function pjsDetectar(){
  const s=pjsSnapshot(),now=Date.now(),grandes=new Set();let l=PJS.l;
  for(const [k,v] of Object.entries(s.m)){if(s.solo.has(k))continue;const it=l.items[k];
    if(!it||it.del||!Sincro.igual(it.valor,v)){const r=Sincro.editar(l,k,v,now);if(r.ok)l=r.l;else if(r.error==='demasiado_grande')grandes.add(k);}}
  for(const k of Object.keys(l.items))if(!(k in s.m)&&!l.items[k].del)l=Sincro.borrar(l,k,now).l;
  PJS.l=l;return grandes;
}
/* Dueño en la ficha local a partir de dueno_id. «Mío» se deja vacío donde la app lo entiende así (el máster: sin asignar a un jugador) y es mi
   uid donde la app lo necesita (un jugador en su campaña o una cuenta de jugador) */
function pjsDuenoLocal(r,prev,loc,yo){
  if(r.dueno_id!==yo)return r.dueno_id||'';
  if(loc&&Store.campaigns.rol(loc.id)==='jugador')return yo;
  if(prev)return prev.dueno===yo?yo:'';
  if(loc)return '';
  return SB_DM===false?yo:'';
}
/* Listas de fichas de otra campaña del dispositivo (camp-fichas-v1, la que manda al abrirla) */
function pjsLista(cid,fn){
  try{let a=JSON.parse(Store.campaigns.readIn(cid,PJCKEY)||'[]');if(!Array.isArray(a))a=[];const b=fn(a.filter(x=>x&&typeof x==='object'));Store.campaigns.writeIn(cid,PJCKEY,JSON.stringify(b));}catch{}
}
const pjsCampDe=f=>f&&f.origen==='campana'?Store.campaigns.list().find(c=>(f.campana&&c.id===f.campana)||(f.campanaR&&c.remoto===f.campanaR))||null:null;
function pjsColocar(g,prev){
  const C=Store.campaigns,act=C.active(),actR=C.remote(act);
  const destino=g.origen!=='campana'?PJ:((g.campana&&g.campana===act)||(g.campanaR&&g.campanaR===actR))?PJC:PJX;
  if(prev&&prev.arr===PJX){const c=pjsCampDe(prev.f);if(c&&c.id!==act&&c.id!==g.campana)pjsLista(c.id,a=>a.filter(x=>x.id!==g.id));}
  if(destino===PJX&&g.campana&&g.campana!==act)pjsLista(g.campana,a=>{const i=a.findIndex(x=>x.id===g.id);if(i>=0)a[i]=g;else a.push(g);return a;});
  if(prev&&prev.arr===destino){destino[prev.i]=g;return;}
  if(prev)prev.arr.splice(prev.i,1);
  destino.push(g);
}
function pjsSacar(id){
  const x=pjsBuscar(id);if(!x)return false;
  if(x.arr===PJX){const c=pjsCampDe(x.f);if(c&&c.id!==Store.campaigns.active())pjsLista(c.id,a=>a.filter(y=>y.id!==id));}
  x.arr.splice(x.i,1);return true;
}
function pjsRepinta(antesSinPj){
  try{grpSync();}catch{}
  try{pjAvisos();}catch{}
  try{if(!$('#view-personajes').hidden)pjRender();}catch{}
  try{if(!$('#view-campana').hidden)renderCampana();}catch{}
  try{if(!$('#view-jugadores').hidden)renderParty();}catch{}
  try{fondoAviso();}catch{}
  try{if(esJug()&&antesSinPj!==jugSinPj())showView();}catch{}   // el jugador sin personaje aquí ve el aviso de unir: si ya llegó el suyo (o se fue), cambia la pantalla
}
/* Pone en la biblioteca lo que baja (f = resultado de Sincro.fusionar; filas = id → fila; fuera = ids que ya no puedo leer). Devuelve cuántos cambian */
function pjsAplicar(f,filas,fuera,yo){
  if(!f.bajados.length&&!f.borrados.length&&!fuera.length)return 0;
  if(!pjCargado)pjLoad();
  let antesSinPj=null;try{antesSinPj=jugSinPj();}catch{}
  let n=0;
  for(const k of f.bajados){const id=k.slice(2),r=filas[id];if(!r||!r.valor||typeof r.valor!=='object')continue;
    const prev=pjsBuscar(id),loc=r.campana_id?Store.campaigns.list().find(c=>c.remoto===r.campana_id)||null:null;
    const v={...JSON.parse(JSON.stringify(r.valor)),id,origen:r.campana_id?'campana':'libre',campanaR:r.campana_id||'',campana:loc?loc.id:'',dueno:pjsDuenoLocal(r,prev&&prev.f,loc,yo)};
    if(r.campana_id&&r.estado==='retirado')v.estado='retirado';   // la columna la pone el máster: manda sobre la ficha
    const g=Ficha.norm(v);if(!g)continue;
    if(g.origen==='campana')g.dm=loc&&Store.campaigns.rol(loc.id)!=='jugador'&&prev&&Array.isArray(prev.f.dm)?prev.f.dm:[];   // las notas del máster no vienen en la ficha: el máster conserva las suyas
    pjsColocar(g,prev);
    PJS.m[id]={d:r.dueno_id,c:r.campana_id||null,cp:r.creado_por||'',s:1};n++;}   // s: la cuenta me lo ha enseñado
  for(const k of f.borrados){const id=k.slice(2);if(pjsSacar(id))n++;delete PJS.m[id];}
  for(const id of fuera){if(pjsSacar(id))n++;delete PJS.m[id];}
  if(!n)return 0;
  try{cambiosPuerta().aplicar({yaPuesto:true,origen:'campana',efectos:['arreglo','persistir','mesa']});}catch{}
  for(const k of f.bajados){const it=PJS.l.items[k],x=pjsBuscar(k.slice(2));if(it&&!it.dirty&&x)it.valor=pjsPaquete(pjsOrigen(x.f));}   // lo que quedó aquí es la referencia: no cuenta como edición
  try{SC.veto.clear();}catch{}   // llegaron fichas: puede que ahora la campaña sí deje escribir el diario (veto de la campaña, no el de las fichas)
  for(const k of [...f.bajados,...f.borrados]){PJS.veto.delete(k);delete PJS.rech[k];}   // lo que acaba de bajar o borrarse ya no tiene un cambio mío que vetar
  pjsRepinta(antesSinPj);
  return n;
}
const pjsErr=e=>e&&e.code==='42501'?{ok:false,rls:true}:e&&e.code==='P0001'?{...scDisparador(e),msg:e.message}:e&&e.code==='23514'?{ok:false,grande:true}:null;   // 42501: la RLS; P0001: el disparador (scDisparador: un límite → grande; una regla de permisos o de estado → trig); 23514: el check de tamaño (octet_length del jsonb, en bytes)
/* Escribe un cambio en la cuenta. u = {clave, valor (paquete), borrado, base}. Devuelve {ok, version} o {ok:false[, rls|trig]}.
   oculto: tras escribir ya no puedo leer la fila (el máster quita de su campaña el personaje de un jugador): sin devolverla y con el recuento */
async function pjsEscribir(u,yo){
  const id=u.clave.slice(2),M=PJS.m[id]||{};
  const upd=async(campos,base,oculto)=>{
    let q=SB.from('personajes').update(campos,oculto?{count:'exact'}:undefined).eq('id',id).eq('version',base);
    if(!oculto)q=q.select('version');
    const {data,error,count}=await q;
    if(error){const x=pjsErr(error);if(x)return x;throw error;}
    if(oculto){const n=typeof count==='number'?count:(data&&data.length)||0;return n?{ok:true,version:base+1,oculto:true}:rele(base);}   // el disparador sube la versión de uno en uno; con 0 filas (tampoco se escribió nada) se relee como abajo
    if(data&&data.length)return {ok:true,version:data[0].version};
    return rele(base);
  };
  /* 0 filas sin error (también en el caso «oculto»): otro dispositivo se adelantó (la versión cambió) o la política filtró el UPDATE (no deja verla ni escribirla) o la
     fila no existe. Se relee la fila (como scEscribir): con la misma versión que yo conocía, no es una carrera sino un permiso (rls: se veta y se avisa); con otra
     versión, carrera (el rechazo de siempre). Sin fila: si es mía (dueño o quien la creó: la política de lectura me la enseñaría siempre) es que ya no existe →
     falta (pjsRun la repone con base 0, si la cuenta lo deja; si no, queda aparte sin culpar a los permisos); si no es mía, la cuenta ya no me la deja ver → rls.
     Si la relectura falla, también carrera: se reintenta */
  const rele=async base=>{
    try{const {data:f,error:e2}=await SB.from('personajes').select('version').eq('id',id).maybeSingle();
      if(!e2){if(!f)return M.d===yo||M.cp===yo?{ok:false,falta:true}:{ok:false,rls:true};if(f.version===base)return {ok:false,rls:true};}}catch{}
    return {ok:false};
  };
  if(u.borrado)return upd({borrado:true,valor:null},u.base,false);
  const p=u.valor,fila={valor:p.f,campana_id:p.c||null,dueno_id:p.d,...(p.e?{estado:p.e}:{})};
  if(u.base===0){
    const {data,error}=await SB.from('personajes').insert({id,...fila}).select('version').single();
    if(error){if(error.code==='23505')return {ok:false};const x=pjsErr(error);if(x)return x;throw error;}
    return {ok:true,version:data.version,cp:yo};
  }
  let base=u.base;
  if(M.c&&fila.campana_id&&M.c!==fila.campana_id){   // de una campaña a otra: primero se quita de la anterior (la cuenta no deja pasar directamente)
    const q=await upd({campana_id:null},base,fila.dueno_id!==yo&&M.cp!==yo);if(!q.ok)return q;
    base=q.version;PJS.m[id]={...M,c:null};const it=PJS.l.items[u.clave];if(it)it.bv=base;   // si lo siguiente falla, se reintenta sobre esta versión
  }
  return upd({...fila,borrado:false},base,!fila.campana_id&&fila.dueno_id!==yo&&M.cp!==yo);   // borrado:false: si la cuenta la tenía borrada y aquí se editó (gana lo último), se restaura
}
/* Una pasada: detectar, bajar, fundir, subir. No lanza: los errores quedan en PJS.msg (y un aviso por sesión). */
async function pjsRun(manual,agrupa){
  const res={bajados:0,subidas:0,pisadas:[]};   // pisadas: fichas subidas sobre un cambio de otro dispositivo (agrupa: las devuelve y no avisa, para que scRun las una al aviso de su pasada)
  if(PJS.busy||!SB||!SB_USER||Store.campaigns.vista())return res;   // en «ver como jugador» no se sube ni se baja nada
  if(typeof navigator!=='undefined'&&navigator.onLine===false)return res;
  PJS.busy=true;
  try{
    pjsCargar();const yo=SB_USER.id;
    const grandes=pjsDetectar();   // fichas que no caben en la cuenta (detección y fusión): se avisan aparte y no cuentan como pendientes
    if(++PJS.vueltas%6===0)PJS.since=null;   // de vez en cuando, lectura completa: así se nota lo que ya no se puede leer (un jugador quitó su personaje de mi campaña). Las marcas no lo cubren: la lectura incremental no ve las filas que dejan de ser legibles
    let completa=!PJS.since,cambio=false,sinSubir=false;const intentos={},aparte=new Set();   // sinSubir: la última vuelta aún tenía una escritura rechazada (queda pendiente para la pasada siguiente); aparte: fichas rechazadas por versión dos veces en esta pasada
    for(let vuelta=0;vuelta<5;vuelta++){
      let q=SB.from('personajes').select('id,dueno_id,creado_por,campana_id,estado,valor,borrado,version,actualizado');
      if(!completa)q=q.gt('actualizado',PJS.since);
      const {data,error}=await q.order('actualizado',{ascending:true}).limit(1000);
      if(error)throw error;
      const filas={},remoto={},lista=Array.isArray(data)?data:[];let max=PJS.since,maxMs=PJS.since?Date.parse(PJS.since):0;
      for(const r of lista){if(!r||!PJ_ID.test(r.id||''))continue;filas[r.id]=r;remoto['p:'+r.id]=pjsRemoto(r);const ms=Date.parse(r.actualizado)||0;if(ms>=maxMs){maxMs=ms;max=r.actualizado;}}
      const inc=!completa||lista.length>=1000;   // una lectura completa cortada no dice qué ya no existe
      const antes=Object.entries(PJS.l.items).filter(([,it])=>it.bv>0&&!it.dirty).map(([k])=>k);
      const f=Sincro.fusionar(PJS.l,remoto,Date.now(),{incremental:inc,localGana:(k,L,X)=>pjsLocalGana(k,L,X,yo)});   // en un conflicto gana el último que guarda (salvo lo que excluye pjsLocalGana)
      PJS.l=f.l;PJS.since=max;for(const x of f.rechazadas)grandes.add(x.clave);
      /* lo que la cuenta ya me enseñó y ahora no viene en una lectura completa: ya no lo puedo leer. Si no es mío ni lo creé yo, sale de aquí */
      const fuera=inc?[]:antes.filter(k=>!(k in remoto)&&!PJS.l.items[k]).map(k=>k.slice(2)).filter(id=>{const M=PJS.m[id];return !!M&&M.s===1&&!!M.d&&M.d!==yo&&M.cp!==yo;});
      res.bajados+=Store.sinAviso(()=>pjsAplicar(f,filas,fuera,yo));   // lo bajado no es una edición: sin avisos de cambio
      let rechazo=false,diferida=false;   // diferida: queda una ficha que se dejó para la pasada siguiente (también cuenta como «sin subir»)
      for(const u of f.subir){const k=u.clave,id=k.slice(2);
        if(PJS.veto.has(k))continue;
        if(aparte.has(k)){diferida=true;continue;}
        const x=pjsBuscar(id);if(x&&pjsSolo(x.f))continue;   // B7: jugador en una campaña cerrada, solo baja
        const M=PJS.m[id]||{};
        if(u.borrado&&M.d&&M.d!==yo&&M.cp!==yo){delete PJS.l.items[k];continue;}   // el personaje de otro no se borra de la cuenta: solo de aquí
        if(!u.borrado&&u.base===0&&u.valor.d!==yo&&SB_DM!==true)continue;          // solo un DM da de alta personajes de otros (para sus jugadores)
        const w=await pjsEscribir(u,yo);
        if(w.ok){res.subidas++;
          if(f.pisadas.includes(k)&&!u.borrado){const nom=u.valor&&u.valor.f&&u.valor.f.nombre;res.pisadas.push(nom?'la ficha «'+nom+'»':'una ficha');}
          if(w.oculto){delete PJS.l.items[k];delete PJS.m[id];if(pjsSacar(id))cambio=true;continue;}   // ya no es cosa de este dispositivo
          PJS.l=Sincro.confirmar(PJS.l,{clave:k,version:w.version});PJS.falta.delete(k);
          if(u.borrado)delete PJS.m[id];else PJS.m[id]={...M,d:u.valor.d,c:u.valor.c||null,cp:M.cp||w.cp||''};
          continue;}
        /* la cuenta no deja escribirlo (42501 o el disparador con una regla de permisos o de estado: un permiso): se deja de intentar en esta sesión y se avisa una vez.
           Si antes se vio que la fila ya no existía (falta) y reponerla tampoco se deja, no es un permiso sobre una ficha que existe: «ya no existe», se veta sin el aviso de permisos */
        if(w.rls||w.trig){PJS.veto.add(k);if(!PJS.falta.has(k))scAvisoVeto(k);continue;}
        if(w.grande){grandes.add(k);continue;}   // el check de tamaño de la base o un límite de cantidad (scDisparador): como lo que no cabe, aparte y sin contar como pendiente
        /* la fila mía ya no existe en la cuenta: se repone (base 0 → insertar) en la vuelta siguiente; un borrado mío ya no tiene nada que borrar (como scRun) */
        if(w.falta){PJS.falta.add(k);const it=PJS.l.items[k];if(it){if(it.del)delete PJS.l.items[k];else it.bv=0;}rechazo=true;continue;}
        /* rechazo por versión (otro dispositivo se adelantó; la fila que no puedo ver ya salió arriba como rls): no se veta. Dos veces en la misma pasada y se deja
           para la siguiente (ya releída); tras varias pasadas seguidas así (scRechazos) solo se avisa */
        if((intentos[k]=(intentos[k]||0)+1)>=2){aparte.add(k);diferida=true;continue;}
        rechazo=true;}
      pjsGuardar();
      sinSubir=rechazo||diferida;
      if(rechazo){completa=true;continue;}
      if(lista.length<1000)break;
      completa=false;
    }
    scRechazos(PJS,aparte);
    if(!agrupa)scAvisoPisadas(res.pisadas);
    PJS.grandes=grandes;for(const k of grandes){const x=pjsBuscar(k.slice(2));scAvisoGrande('pj:'+k,x&&x.f&&x.f.nombre?'la ficha «'+x.f.nombre+'»':k);}
    if(cambio){try{Store.sinAviso(()=>cambiosPuerta().aplicar({yaPuesto:true,origen:'campana',efectos:['arreglo','persistir','mesa']}));}catch{}pjsRepinta(null);}
    pjsGuardar();
    await pjsBajarCompaneros();
    PJS.msg='';PJS.fallo=sinSubir;
  }catch(err){
    PJS.fallo=true;PJS.msg=String(err&&err.message||err);pjsGuardar();
    if(!PJS.avisoError&&(manual||err&&err.code)){PJS.avisoError=true;
      /* solo si la tabla o la vista no existen se culpa a personajes.sql; en cualquier otro caso se dice el error real (sesión caducada, permisos, red...) */
      const falta=err&&(err.code==='42P01'||err.code==='PGRST205'||err.code==='PGRST200');
      const causa=falta?'Falta ejecutar supabase/personajes.sql en Supabase.':'Motivo: '+String(err&&err.message||err||'sin conexión').slice(0,160)+(err&&err.code?' ('+err.code+')':'')+'.';
      toast(T('No se han podido sincronizar los personajes con la cuenta. ')+causa,9000);}
  }finally{PJS.busy=false;}
  return res;
}
/* ---- compañeros: lo reducido que la vista personajes_companeros deja ver ---- */
const pjsTxt=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const pjsInt=(v,lo,hi)=>{const n=Math.trunc(+v);return Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):lo;};
const pjsImg=v=>typeof v==='string'&&/^data:image\/(webp|png|jpeg|gif);base64,[A-Za-z0-9+/=]+$/.test(v)?v:'';
function pjsResumen(r){
  const o=r&&typeof r==='object'?r:{},ret=o.ret&&typeof o.ret==='object'?o.ret:{},pg=o.pg&&typeof o.pg==='object'?o.pg:{},clases={};
  if(o.clases&&typeof o.clases==='object')for(const [c,n] of Object.entries(o.clases))if(Ficha.CLASES[c])clases[c]=pjsInt(n,1,20);
  const max=pjsInt(pg.max,0,9999);
  return {nombre:pjsTxt(o.nombre,80),ret:{tok:pjsImg(ret.tok),img:pjsImg(ret.img)},clases,nivel:pjsInt(o.nivel,0,20),pg:{cur:pjsInt(pg.cur,0,max),max,temp:pjsInt(pg.temp,0,999)}};
}
function pjsCompCargar(){
  const yo=(SB_USER&&SB_USER.id)||'';
  if(PJS_COMP.cargada&&PJS_COMP.uid===yo)return;
  PJS_COMP.cargada=true;PJS_COMP.uid=yo;PJS_COMP.l=[];
  try{const o=JSON.parse(Store.root.get(PJS_COMP_KEY)||'null');if(o&&o.uid===yo&&Array.isArray(o.l))PJS_COMP.l=o.l;}catch{}
}
/* Solo hace falta si juego en alguna campaña de la cuenta. Sin la vista (personajes.sql sin aplicar) no se toca lo guardado */
async function pjsBajarCompaneros(){
  if(!SB||!SB_USER)return false;
  if(!Store.campaigns.list().some(c=>c.remoto&&c.rol==='jugador'))return false;
  pjsCompCargar();
  try{
    const {data,error}=await SB.from('personajes_companeros').select('id,campana_id,dueno_id,estado,resumen').limit(1000);
    if(error||!Array.isArray(data))return false;
    const l=data.filter(r=>r&&PJ_ID.test(r.id||'')&&UUID.test(r.campana_id||'')).map(r=>({id:r.id,campana_id:r.campana_id,dueno_id:pjsTxt(r.dueno_id,60),estado:r.estado==='retirado'?'retirado':'activo',resumen:pjsResumen(r.resumen)}));
    if(Sincro.igual(l,PJS_COMP.l))return false;
    PJS_COMP.l=l;try{Store.root.set(PJS_COMP_KEY,JSON.stringify({uid:PJS_COMP.uid,l}));}catch{}
    try{if(esJug()&&!$('#view-jugadores').hidden)renderParty();}catch{}
    return true;
  }catch{return false;}
}
/* Compañeros de una campaña de la cuenta (sin argumento, la activa): [{id, campana_id, dueno_id, estado, resumen}], sin los personajes que ya
   tengo completos aquí (los míos) y sin los retirados. resumen = {nombre, ret:{tok,img}, clases:{clase:niveles}, nivel, pg:{cur,max,temp}} */
function pjsCompaneros(rid){
  pjsCompCargar();
  const C=Store.campaigns,r=rid===undefined?C.remote(C.active()):rid;if(!r)return [];
  const yo=(SB_USER&&SB_USER.id)||'',mios=new Set([...PJ,...PJC,...PJX].map(f=>f&&f.id));
  return PJS_COMP.l.filter(x=>x.campana_id===r&&x.estado!=='retirado'&&x.dueno_id!==yo&&!mios.has(x.id)).map(x=>JSON.parse(JSON.stringify(x)));
}
/* Sin campaña de la cuenta abierta no hay pasada de la campaña (scRun): los personajes se sincronizan solos. Con las marcas en marcha (MARCAS.ok)
   no hace falta: lo editado aquí lo programa js/cuenta/marcas.js y lo de otros dispositivos llega con las marcas c: y u: */
setInterval(()=>{if(MARCAS.ok)return;if(!document.hidden&&SB_USER&&!Store.campaigns.remote(Store.campaigns.active()))pjsRun(false);},10000);
export {PJSKEY,PJS_COMP_KEY,PJS,PJS_COMP,pjsCargar,pjsGuardar,pjsBuscar,pjsCampLocal,pjsCampR,pjsSolo,pjsValor,pjsPaquete,pjsRemoto,pjsSnapshot,pjsDetectar,pjsDuenoLocal,pjsColocar,pjsSacar,pjsAplicar,pjsEscribir,pjsRun,pjsResumen,pjsBajarCompaneros,pjsCompaneros};
