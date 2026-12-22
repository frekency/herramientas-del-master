import './datos-personales.js';   // cadena de evaluación (js/main.js): va tras datos-personales y antes de catalogo-comunidad
import {campSoloLectura,MARCAS,MDB,MDM,mdbVigila,mdmBajar,SB,SB_DM,SB_USER,SC,scRun,SYNC_KEYS} from './campanas-cuentas-y-sincronizacion.js';
import {PJS,pjsBuscar,pjsRun,pjsSolo} from '../personajes/personajes-sync.js';
import {SP,spRun,syncPush} from './datos-personales.js';
import {ANKEY,CPKEY} from '../campana/campana-datos.js';
import {PJCFG,PJCKEY,PJKEY} from '../personajes/personajes-motor.js';
import {DIAKEY} from '../diario/diario-datos.js';
import {GKEY} from '../campana/grupos-campana.js';
import {RELKEY} from '../campana/sesiones-y-reloj.js';
import {EKEY,MKEY,PKEY} from '../compendio/modulos.js';
import {HISTKEY} from '../dados/historial-tiradas.js';
/* ---------- avisos de cambio: sin vigilantes por intervalo ----------
   1. Lo editado AQUÍ: el almacén avisa de cada escritura (Store.alCambiar) y se programa la pasada de subida con espera (las ediciones seguidas se
      juntan; como mucho MAXW): los datos personales (spRun('bg') vía syncPush) y la campaña de la cuenta abierta (scRun, que hace antes los
      personajes) o, sin ella, solo los personajes (pjsRun). Lo que escribe la propia sincronización al poner lo bajado va con Store.sinAviso y
      no avisa: así no se vuelve a subir (ni hay bucle). Cada pasada respeta lo que ya impedía (ocupada, «ver como jugador», campaña cerrada,
      sin conexión); si está ocupada, se reintenta al segundo.
   2. Lo editado en OTROS dispositivos: la tabla marcas (supabase/marcas.sql) tiene un contador por ámbito que suben los disparadores al escribir
      ('c:<campaña>', 'u:<usuario>', 'd:<DM>') y se escucha por Realtime. Cada marca dice qué volver a leer (con la lectura incremental de siempre):
        c: de la campaña abierta → scRun · u: mía → datos personales (spRun('volver')), personajes (pjsRun) y módulos (mdbVigila) · d: de otro DM → mdmBajar.
      Las marcas que llevan el origen de esta pestaña (cabecera x-hdm-origen, window.__ORIGEN: js/entrada.js y sbInit) son cambios propios y no se
      siguen. Al conectar el canal (también al reconectar tras un corte), al volver a la pestaña, al volver la red y cada minuto se leen TODAS las
      marcas en una sola consulta (la RLS ya filtra) y se sigue solo lo que subió desde la última vez.
   3. Respaldo: MARCAS.ok es true solo con el canal suscrito y la última lectura bien. Si la tabla no existe o falla el canal o la lectura, queda
      en false y siguen los vigilantes por intervalo de siempre (scRun/pjsRun 10 s, mdbVigila 20 s, mdmBajar 60 s), que miran MARCAS.ok.
   4. Lo que quedó sin subir se reintenta con espera creciente (pendientes: 5 s, 15 s, 60 s y luego cada 60 s; también al volver la red y la pestaña),
      con o sin marcas, y una pasada que falla se reprograma sola con la misma escala (espera).
   5. Aviso «No guardado» (evalua): un único indicador discreto que aparece cuando hay cambios que no han podido subir (falta de red, una pasada que
      falla o sigue pendiente tras UMBRAL) y se quita solo cuando la cuenta lo confirma. Cuenta lo pendiente de las tres capas (datos personales,
      personajes y campaña) menos lo que la cuenta no deja escribir (claves vetadas, campaña cerrada, fichas de solo lectura) y lo que no cabe en la
      cuenta (SP/PJS/SC.grandes: se avisa aparte, una vez por clave y sesión, con scAvisoGrande; no es un pendiente que se arregle reintentando). */
const MAXW=5000;   // espera máxima de una pasada aunque se siga editando
const ESPERAS=[5000,15000,60000];   // reintento de lo que no se pudo subir: 5 s, 15 s, 60 s y luego cada 60 s (lo usan corre y pendientes)
const espera=n=>ESPERAS[Math.min(Math.max(n,0),ESPERAS.length-1)];
const UMBRAL=5000;   // un cambio sin confirmar tras este tiempo enseña el aviso «No guardado» (un fallo o la falta de red, enseguida)
const TOPE_LEER=15000;   // si la lectura de marcas no responde en este tiempo, se da por fallida (y la siguiente puede volver a intentarlo)
const ORIGEN=()=>window.__ORIGEN||'';
const PERSONALES=new Set(Object.values(SYNC_KEYS));                              // datos_usuario (claves del almacén sin prefijo de campaña; entre ellas HISTKEY, el historial de tiradas)
const DE_PJ=new Set([PJKEY,PJCKEY]);                                              // personajes (tabla personajes), con o sin campaña de la cuenta
const DE_CAMPANA=new Set([CPKEY,ANKEY,EKEY,PKEY,PJKEY,PJCKEY,PJCFG,DIAKEY,GKEY,RELKEY,MKEY,HISTKEY]);   // lo que lee scSnapshot (MKEY: reglas homebrew del máster; HISTKEY: de ahí sale «pub:tiradas», las tiradas públicas del máster)

/* ---- aviso «No guardado» ----
   AV.e[q]: hora de la última edición (de la pasada p o c) que aún no ha cubierto una pasada terminada bien; AV.desde: desde cuándo se espera;
   AV.t: temporizador que vuelve a mirar; AV.el: el indicador (se crea la primera vez que hace falta); AV.camp: la campaña activa cuando se anotó la última
   edición de c (al cambiar de campaña sin recargar, lo anotado era de la otra: camb()). Las capas ponen su .fallo al acabar cada pasada. */
const AV={el:null,t:0,desde:0,e:{p:0,c:0},camp:Store.campaigns.active()};
const enRed=()=>typeof navigator==='undefined'||navigator.onLine!==false;
const camb=()=>{const a=Store.campaigns.active();if(AV.camp!==a){AV.camp=a;AV.e.c=0;}};
const sucios=(l,...vetos)=>!l||!l.items?[]:Object.entries(l.items).filter(([k,it])=>it&&it.dirty&&!vetos.some(v=>v&&v.has(k)));   // sin lo vetado ni lo que no cabe en la cuenta
/* ficha que esta cuenta nunca sube (jugador en campaña cerrada; alta de un personaje que no es mío sin ser DM): no cuenta como pendiente */
const pjsSinSalida=(k,it)=>{const x=pjsBuscar(k.slice(2));if(x&&pjsSolo(x.f))return true;
  return !it.del&&it.bv===0&&!!it.valor&&!!SB_USER&&it.valor.d!==SB_USER.id&&SB_DM!==true;};
/* ¿qué capas tienen algo que esta sesión debe subir y todavía no está en la cuenta? {p: datos personales, pj: personajes, sc: campaña} */
function pend(){
  const r={p:false,pj:false,sc:false};
  if(!SB_USER)return r;
  const C=Store.campaigns,rem=!!C.remote(C.active());camb();
  r.p=SP.v2===true&&!!(AV.e.p||sucios(SP.l,SP.grandes).length);
  if(C.vista())return r;   // «ver como jugador»: no se sube nada de personajes ni de campaña
  r.pj=!!AV.e.c||sucios(PJS.l,PJS.veto,PJS.grandes).some(([k,it])=>!pjsSinSalida(k,it));
  r.sc=rem&&!campSoloLectura()&&(!!AV.e.c||sucios(SC.l,SC.veto,SC.grandes).length>0);
  return r;
}
const sinSubir=()=>{const r=pend();return r.p||r.pj||r.sc;};
const capaOk=q=>enRed()&&!(q==='p'?SP.fallo:q==='j'?PJS.fallo:PJS.fallo||(!!Store.campaigns.remote(Store.campaigns.active())&&SC.fallo));   // la última pasada de esa capa subió todo
function muestra(v){
  let el=AV.el;
  if(!v&&!el)return;
  if(!el){el=AV.el=document.createElement('div');el.id='sinc-aviso';el.className='sinc-aviso';el.setAttribute('popover','manual');el.setAttribute('role','status');
    el.textContent='No guardado';el.title='Hay cambios que aún no se han subido a tu cuenta. Se reintentará solo: no cierres la página.';document.body.appendChild(el);}
  try{if(v)el.showPopover();else el.hidePopover();}catch{}   // en la capa superior, como el aviso de siempre (#toast); sin popover, basta la clase
  el.classList.toggle('show',v);
}   // (SP.fallo, SC.fallo y PJS.fallo los ponen spRun, scRun y pjsRun al acabar cada pasada)
function evalua(){
  clearTimeout(AV.t);AV.t=0;
  const r=pend();
  if(!(r.p||r.pj||r.sc)){AV.desde=0;muestra(false);return;}
  const ahora=Date.now();if(!AV.desde)AV.desde=ahora;
  const fallo=!enRed()||(r.p&&SP.fallo)||(r.pj&&PJS.fallo)||(r.sc&&SC.fallo);   // fallo de la capa que tiene algo pendiente: lo de otra no cuenta
  const lim=SP.busy||SC.busy||PJS.busy?3*UMBRAL:UMBRAL;   // con una pasada en marcha se le da más margen antes de avisar
  if(fallo||ahora-AV.desde>=lim){muestra(true);return;}
  muestra(false);AV.t=setTimeout(evalua,Math.max(500,lim-(ahora-AV.desde)));
}
/* una edición que subirá la pasada q: se anota y se mira dentro de UMBRAL (sin recorrer las capas en cada escritura) */
function anota(q){if(q==='c')camb();AV.e[q]=Date.now();if(!AV.desde)AV.desde=AV.e[q];if(!AV.t)AV.t=setTimeout(evalua,UMBRAL);}
/* termina una pasada de p o c: si salió bien y no hubo ediciones durante ella, queda cubierto lo anotado */
function pasadaFin(q,t0,ok){
  const bien=ok&&capaOk(q);
  if(bien&&q in AV.e&&AV.e[q]<=t0)AV.e[q]=0;
  AV.desde=0;evalua();
  if(!bien)armaReintento();
}
window.__sinGuardar=sinSubir;   // lo consulta el aviso al cerrar la pestaña (js/cuenta/invitaciones-y-acceso.js), que no puede importar este módulo sin cambiar el orden de evaluación

/* ---- pasadas programadas: p = datos personales, c = campaña (o personajes), j = personajes, m = módulos de la cuenta, d = módulos de los DM ---- */
const PAS={
  p:{busy:()=>SP.busy,run:async x=>{const v=x.volver;x.volver=false;try{if(v){if(SP.v2===true)await spRun('volver');}else await syncPush();}catch(e){if(v)x.volver=true;throw e;}}},   // volver: baja lo nuevo y sube lo editado
  c:{busy:()=>SC.busy||PJS.busy,run:()=>{const C=Store.campaigns;return C.remote(C.active())?scRun(false):pjsRun(false);}},
  j:{busy:()=>PJS.busy||SC.busy,run:()=>pjsRun(false)},
  m:{busy:()=>MDB.ocupado,run:()=>mdbVigila()},
  d:{busy:()=>MDM.bajando,run:()=>mdmBajar()},
};
for(const x of Object.values(PAS))Object.assign(x,{t:0,desde:0,volver:false,esp:0,fallos:0});
function programa(q,ms){
  const x=PAS[q],ahora=Date.now();if(!x.desde)x.desde=ahora;
  clearTimeout(x.t);x.t=setTimeout(()=>corre(q),Math.max(0,Math.min(ms,x.desde+MAXW-ahora)));
}
async function corre(q){
  const x=PAS[q];x.t=0;
  if(!SB_USER){x.desde=0;x.volver=false;x.esp=0;x.fallos=0;return;}
  if(x.busy()){   // hay una pasada en marcha: lo de ahora se sube en la siguiente (si no termina, cada vez más espaciado y con aviso)
    if(++x.esp===30)console.warn('marcas: la pasada',q,'sigue esperando a otra que no termina; se vuelve a mirar cada 10 s');
    x.t=setTimeout(()=>corre(q),x.esp>30?10000:1000);return;}
  x.esp=0;x.desde=0;
  const t0=Date.now();let ok=false;
  try{await x.run(x);x.fallos=0;ok=true;}
  catch(e){console.warn('marcas: pasada',q,e);   // no se pierde: se reprograma con espera creciente (5 s, 15 s, 60 s y luego cada 60 s)
    x.fallos++;if(!x.t)x.t=setTimeout(()=>corre(q),espera(x.fallos-1));}
  if(q==='p'||q==='c'||q==='j')pasadaFin(q,t0,ok);
}
/* El historial de tiradas (HISTKEY) solo despierta a la campaña si cambia lo que el máster publica («pub:tiradas», las últimas 100 públicas): una tirada privada,
   o cualquiera de un jugador (que no puede publicar), no cuesta una pasada de la campaña. La primera vez de la sesión siempre cuenta */
let tiradasPub=null;
function tiradasCambia(){
  try{const C=Store.campaigns,p=Tiradas.publicas(JSON.parse(Store.root.get(HISTKEY)||'null'),C.remote(C.active())),f=p?JSON.stringify(p):'';
    if(f===tiradasPub)return false;tiradasPub=f;return true;}catch{return true;}
}
/* 1. ediciones locales */
Store.alCambiar((k,f,camp)=>{
  if(!SB_USER)return;
  const C=Store.campaigns;
  if(f===k&&PERSONALES.has(k)){programa('p',800);anota('p');}
  if(DE_PJ.has(k)||((!camp||camp===C.active())&&C.remote(C.active())&&DE_CAMPANA.has(k)&&(k!==HISTKEY||(C.rol()!=='jugador'&&tiradasCambia())))){programa('c',1500);anota('c');}
});

/* ---- 2. marcas ---- */
const M={uid:'',gen:0,canal:null,suscrito:false,visto:{},base:false,leyendo:false,falta:false,avisado:false,arrancado:false};
const R={firma:'',cuando:0,n:0,t:0};   // reintento de lo que quedó sin subir (una pasada fallida ya no la repite ningún intervalo): n = intentos con esta misma firma
function despacha(a){
  const C=Store.campaigns,t=a[0],id=a.slice(2);
  if(t==='c'){if(id===C.remote(C.active()))programa('c',300);}
  else if(t==='u'){if(id===M.uid){PAS.p.volver=true;programa('p',300);programa('j',300);programa('m',1000);}}
  else if(t==='d'){if(id!==M.uid)programa('d',1500);}   // los módulos de la casa de los DM en cuyas campañas juego (los míos no se bajan)
}
/* r: fila de marcas; vivo: llega por Realtime (si no, de la lectura) */
function llega(r,vivo){
  if(!r||typeof r.ambito!=='string'||!/^[cud]:/.test(r.ambito)||!M.uid)return;
  const a=r.ambito,v=+r.version||0,antes=M.visto[a],mio=!!r.origen&&r.origen===ORIGEN();
  if(antes!==undefined&&v<=antes)return;
  M.visto[a]=v;
  if(!vivo&&!M.base)return;   // primera lectura de la sesión: solo se toma nota (lo de ahora ya lo bajó el arranque)
  if(mio&&v===(antes===undefined?1:antes+1))return;   // cambio propio (también en vivo), solo si no hubo otros entremedias: con salto de versión se trata como ajeno y se baja
  despacha(a);
}
function quitaCanal(){const c=M.canal;M.canal=null;M.suscrito=false;if(c)try{SB.removeChannel(c);}catch{}}
async function leer(){
  if(!M.uid||M.falta||M.leyendo||!SB)return;
  if(typeof navigator!=='undefined'&&navigator.onLine===false)return;
  M.leyendo=true;const gen=M.gen;let tm=0;   // gen: cada sesión nueva (sesion) es otra generación; una lectura de la anterior no toca el estado de esta
  try{
    const ac=typeof AbortController==='function'?new AbortController():null;
    let q=SB.from('marcas').select('ambito,version,actualizado,origen');if(ac&&typeof q.abortSignal==='function')q=q.abortSignal(ac.signal);
    const tope=new Promise((_,no)=>{tm=setTimeout(()=>{try{if(ac)ac.abort();}catch{}no(new Error('sin respuesta en '+TOPE_LEER/1000+' s'));},TOPE_LEER);});
    const {data,error}=await Promise.race([q,tope]);
    if(error)throw error;
    if(M.gen!==gen)return;
    for(const r of Array.isArray(data)?data:[])llega(r,false);
    M.base=true;MARCAS.ok=M.suscrito;
  }catch(e){
    if(M.gen!==gen)return;
    MARCAS.ok=false;
    const falta=!!e&&(e.code==='42P01'||e.code==='PGRST205'||/marcas.*(does not exist|not find)/i.test(String(e.message||'')));
    if(falta){M.falta=true;quitaCanal();}   // sin supabase/marcas.sql: no se vuelve a intentar en esta sesión
    if(!M.avisado){M.avisado=true;console.warn('Marcas de cambio: '+(falta?'falta ejecutar supabase/marcas.sql en Supabase':'no responden')+'; se sigue preguntando por intervalo',e&&e.message||e);}
  }finally{clearTimeout(tm);if(M.gen===gen){M.leyendo=false;try{pendientes();}catch(e){console.warn('marcas: pendientes',e);}}}
}
/* Lo que quedó sin subir (la pasada falló: red, servidor…) se reintenta con su propio temporizador y tras cada lectura de marcas y cada minuto
   (también sin marcas, o sin sesión de Realtime): enseguida y luego a los 5 s, 15 s, 60 s y cada 60 s mientras siga igual (espera). ya=true (vuelve la
   red o la pestaña): se empieza de nuevo por un reintento inmediato. Los datos personales ya no tienen otro vigilante; la campaña y los personajes,
   sin marcas, los reintentan además los vigilantes por intervalo (10 s), por eso aquí solo con marcas. */
function firmaPend(){   // lo que cada pasada tendría que subir: p = datos personales, c = personajes y campaña (esta, solo con marcas); firma = todo junto, con la hora de cada edición
  const sucio=(l,...vetos)=>sucios(l,...vetos).filter(([k,it])=>l!==PJS.l||!pjsSinSalida(k,it)).map(([k,it])=>k+'@'+(it.mod||0)).join(',');
  /* «!»: una edición de datos personales que ninguna pasada ha cubierto aún (sin conexión no llega a ser «sucia»: la pasada ni mira el almacén) */
  const C=Store.campaigns,p=SP.v2===true?sucio(SP.l,SP.grandes)+(AV.e.p?'!':''):'',c=!MARCAS.ok?';':[sucio(PJS.l,PJS.veto,PJS.grandes),C.remote(C.active())&&!campSoloLectura()?sucio(SC.l,SC.veto,SC.grandes):''].join(';');
  return {p,c,firma:p+'|'+c};
}
/* Una pasada que acaba mal (o con algo aún sin subir) arma el primer reintento a los 5 s sin esperar a la lectura de marcas ni al minuto */
function armaReintento(){
  if(R.t||!SB_USER)return;
  const f=firmaPend();if(f.firma==='|;')return;
  R.firma=f.firma;R.n=1;R.cuando=Date.now();R.t=setTimeout(pendientes,espera(0));
}
function pendientes(ya){
  clearTimeout(R.t);R.t=0;
  if(!SB_USER)return;
  const {p,c,firma}=firmaPend(),ahora=Date.now();
  if(firma==='|;'){R.firma='';R.n=0;return;}
  if(SP.busy||SC.busy||PJS.busy){R.t=setTimeout(pendientes,1000);return;}   // hay una pasada en marcha: se mira al acabar (sus cambios aún no son «sin subir»)
  if(ya===true||firma!==R.firma){R.firma=firma;R.n=0;}
  else if(ahora<R.cuando+espera(R.n-1)){R.t=setTimeout(pendientes,R.cuando+espera(R.n-1)-ahora);return;}
  R.n++;R.cuando=ahora;R.t=setTimeout(pendientes,espera(R.n-1));
  if(p)programa('p',0);
  if(c!==';')programa('c',0);
}
/* Sesión de la cuenta: con usuario, canal de Realtime a la tabla marcas (la RLS deja ver solo las mías); sin él, nada */
function sesion(u){
  const id=(u&&u.id)||'';if(id===M.uid)return;
  quitaCanal();MARCAS.ok=false;M.uid=id;M.gen++;M.leyendo=false;M.visto={};M.base=false;M.falta=false;R.firma='';R.n=0;
  AV.e.p=AV.e.c=0;AV.desde=0;evalua();   // otra sesión (o ninguna): lo anotado era de la anterior
  if(!id||!SB||typeof SB.channel!=='function')return;
  try{
    const canal=SB.channel('hdm-marcas-'+ORIGEN());M.canal=canal;
    canal.on('postgres_changes',{event:'*',schema:'public',table:'marcas'},p=>{if(M.canal===canal)llega(p&&p.new,true);})
      .subscribe(st=>{if(M.canal!==canal)return;
        if(st==='SUBSCRIBED'){M.suscrito=true;leer();}   // también al reconectar tras un corte: lo que cambió entretanto
        else if(st==='CHANNEL_ERROR'||st==='TIMED_OUT'||st==='CLOSED'){M.suscrito=false;MARCAS.ok=false;}});   // mientras tanto, los intervalos
  }catch(e){quitaCanal();MARCAS.ok=false;console.warn('Marcas de cambio: sin canal Realtime; se sigue preguntando por intervalo',e&&e.message||e);}
}
/* La llama js/nucleo/arranque.js cuando sbInit ya creó el cliente: sigue las entradas y salidas de la sesión */
function marcasArranca(){
  if(M.arrancado||!SB||!SB.auth||typeof SB.auth.onAuthStateChange!=='function')return;
  M.arrancado=true;
  try{SB.auth.onAuthStateChange((ev,s)=>{const u=(s&&s.user)||null;setTimeout(()=>sesion(u),0);});}   // fuera del callback, como pide supabase-js
  catch(e){console.warn('Marcas de cambio: sin aviso de sesión',e);}
  /* Un suscriptor tardío puede no recibir INITIAL_SESSION: se mira la sesión actual (idempotente: sesion ignora el mismo usuario y no se suscribe otra vez) */
  try{const r=typeof SB.auth.getSession==='function'?SB.auth.getSession():null;
    if(r&&typeof r.then==='function')r.then(x=>{const u=x&&x.data&&x.data.session&&x.data.session.user;if(u&&!M.uid)sesion(u);}).catch(()=>{});}
  catch(e){console.warn('Marcas de cambio: sin lectura de la sesión',e);}
}
/* Al volver a la pestaña o la red: marcas y, si queda algo sin subir, reintento inmediato (la escala de espera empieza de nuevo). Al ocultar la pestaña
   los últimos envíos ya los lanzan syncPush (datos-personales.js) y scRun (invitaciones-y-acceso.js, que incluye los personajes); aquí se añade pjsRun por si scRun
   estaba ocupada y no lo hizo (pjsRun no se solapa: PJS.busy) */
addEventListener('visibilitychange',()=>{if(!document.hidden){leer();pendientes(true);evalua();}else if(SB_USER)pjsRun(false);});
addEventListener('online',()=>{leer();pendientes(true);evalua();});
addEventListener('offline',()=>evalua());
setInterval(()=>{if(document.hidden)return;leer();pendientes();},60000);   // la única consulta periódica: una lectura de marcas (sin sesión o sin la tabla, ninguna); y el reintento de lo pendiente

export {MARCAS,marcasArranca};
