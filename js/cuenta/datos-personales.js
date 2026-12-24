import './invitaciones-y-acceso.js';
import {toast} from '../combate/combate.js';
import {MKEY,MOD_TYPES} from '../compendio/modulos.js';
import {acStatus,canon,lsRaw,MARCAS,SB,SB_USER,scAvisoGrande,scAvisoPisadas,scClone,scDisparador,SYNC_KEYS} from './campanas-cuentas-y-sincronizacion.js';
import {acEntradaHecha,recargaArr} from './invitaciones-y-acceso.js';
import {SPKEY} from './claves-cuenta.js';
import {_set_MY,cleanList,normItem} from '../compendio/bestiario-datos.js';
import {Indice} from '../nucleo/paleta-comandos.js';
import {_set_TABLES,tbPintaLista} from '../compendio/tablas.js';
import {_set_PREFS,uPaint} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {refreshCompView} from '../nucleo/jugador.js';
import {renderEnc,renderParty} from '../campana/grupos-campana.js';
import {PREF_DEF} from '../nucleo/impresion.js';
import {_set_PARTY,_set_PRESETS,pcSub} from '../compendio/conjuros-datos.js';
import {boot} from '../combate/estado-combate.js';
import {histRepinta} from '../dados/historial-tiradas.js';
/* ---------- datos personales con control de versiones ----------
   Cada bloque (bestiario propio, tablas, módulos, preferencias, grupo, encuentros, fichas libres y combate) es una fila de datos_usuario
   con versión del servidor. Se usa el mismo motor que la campaña: lo que no se ha tocado aquí sigue a la cuenta, lo tocado aquí se sube si
   la cuenta no se movió, y si se movieron los dos gana el último que guarda (lo de aquí se sube sobre la versión de la cuenta). Necesita
   supabase/versiones.sql; sin él no se sincronizan (se avisa). */
// SPKEY ('combat-sync-v2'): en js/cuenta/claves-cuenta.js, porque js/entrada.js también escribe este registro
const SP_NOM={tracker:'Combate en curso',bestiario:'Bestiario propio',grupo:'Grupo de personajes',encuentros:'Encuentros guardados',tablas:'Tablas',modulos:'Módulos',preferencias:'Preferencias',fichas:'Fichas libres',tiradas:'Historial de tiradas',objetos:'Copias de objetos de mapa'};
const SP={l:Sincro.vacio(),base:false,bajada:false,uid:'',v2:null,busy:false,disp:{},fallo:false,grandes:new Set()};   // bajada: en esta sesión ya se bajó y fundió lo de la cuenta (no se guarda; scSnapshot no publica «pub:tiradas» antes); fallo: la última pasada no pudo subirlo todo (js/cuenta/marcas.js lo usa para el aviso «No guardado»); uid: cuenta dueña del registro cargado; grandes: claves que no caben en la cuenta (no cuentan como pendientes)
const spDisp=()=>window.__AppShell?'escritorio':'web';
/* El registro lleva el uid de su cuenta (como PJSKEY/PJS.uid). Si es de otra (entró otra cuenta en esta pestaña sin cerrar sesión; sin uid = registro antiguo,
   se acepta y se sella al guardar: un registro antiguo sin uid vale para cualquier cuenta, a propósito), no se hereda nada: ni versiones, ni ediciones
   pendientes, ni base. Con registro de otra cuenta Y sesión, el almacén (web, escritorio y también http de desarrollo) es el de la cuenta anterior y no
   datos de esta: se quita para que spRun('login') no lo tome como ediciones con base 0 y lo suba sobre esta cuenta. Sin uid o sin sesión no se toca nada
   (los tests siembran el almacén a mano). Devuelve true si el registro era de otra cuenta.
   Lo pendiente de la cuenta anterior se DESCARTA (subirlo a esta sería escribir en otra cuenta), pero con aviso: si el registro tenía claves dirty se deja la marca
   «sync-descartado» en sessionStorage (sobrevive a la recarga; js/entrada.js la deja igual cuando es ella quien cambia de cuenta) y spAvisoDescarte() la
   convierte en UN toast cuando la interfaz ya está viva y no se va a recargar. */
const spMarcaDescarte=()=>{try{sessionStorage.setItem('sync-descartado','1');}catch{}};
function spAvisoDescarte(){
  let h=false;try{h=!!sessionStorage.getItem('sync-descartado');sessionStorage.removeItem('sync-descartado');}catch{}
  if(h)toast('Se han descartado cambios sin guardar de la cuenta anterior.',9000);
}
function spLoad(){
  const yo=(SB_USER&&SB_USER.id)||'';let o=null,ajeno=false;
  try{o=JSON.parse(Store.root.get(SPKEY)||'null');}catch{}
  if(o&&o.uid&&yo&&o.uid!==yo){ajeno=true;try{if(Sincro.pendientes(Sincro.norm(o.l))>0)spMarcaDescarte();}catch{}o=null;}
  SP.uid=yo;if(ajeno)SP.bajada=false;
  try{SP.l=Sincro.norm(o&&o.l);SP.base=!!(o&&o.base);SP.disp=(o&&o.disp&&typeof o.disp==='object')?o.disp:{};}catch{SP.l=Sincro.vacio();SP.base=false;SP.disp={};}
  if(ajeno)try{Store.sinAviso(()=>{for(const k of Object.values(SYNC_KEYS))Store.root.remove(k);});}catch{}
  return ajeno;
}
function spSave(){try{Store.root.set(SPKEY,JSON.stringify({uid:SP.uid||(SB_USER&&SB_USER.id)||'',l:SP.l,base:SP.base,disp:SP.disp}));}catch{}}
async function spProbar(){
  if(SP.v2!==null)return SP.v2;
  try{const {error}=await SB.from('datos_usuario').select('version,dispositivo').limit(1);SP.v2=!error;}catch{SP.v2=false;}
  if(SP.v2)spLoad();
  return SP.v2;
}
/* Los módulos de la cuenta no pisan a los de este dispositivo si estos tienen más o están más revisados: se unen. */
const modPeso=md=>MOD_TYPES.reduce((n,[k])=>n+(md[k]||[]).length*2+(md[k]||[]).filter(x=>x&&!x.pend).length,0);
function spValorSeguro(k,valor){
  if(k!=='modulos'||!valor||!Array.isArray(valor.list))return valor;
  try{const loc=JSON.parse(lsRaw(MKEY)||'null');if(!loc||!Array.isArray(loc.list))return valor;
    const out={...valor,list:[...valor.list]};
    for(const m of loc.list){const i=out.list.findIndex(x=>x&&x.id===m.id);if(i<0)out.list.push(m);else if(modPeso(m)>modPeso(out.list[i]))out.list[i]=m;}
    return out;}catch{return valor;}
}
function spSnapshot(){const m={};for(const [cl,k] of Object.entries(SYNC_KEYS)){const raw=lsRaw(k);if(raw==null)continue;try{m[cl]=JSON.parse(raw);}catch{}}return m;}
async function spEscribir(u){
  const fila={valor:u.valor,dispositivo:spDisp()};
  if(u.base===0){
    const {data,error}=await SB.from('datos_usuario').insert({clave:u.clave,...fila}).select('version').single();
    if(error){const x=spErr(error);if(x)return x;if(error.code==='23505')return {ok:false};throw error;}
    return {ok:true,version:data.version};
  }
  const {data,error}=await SB.from('datos_usuario').update(fila).eq('user_id',SB_USER.id).eq('clave',u.clave).eq('version',u.base).select('version');
  if(error){const x=spErr(error);if(x)return x;throw error;}
  if(data&&data.length)return {ok:true,version:data[0].version};
  /* 0 filas sin error: otro dispositivo se adelantó (la versión cambió) o la fila ya no existe. Se relee: sin fila → falta (spRun la repone con base 0); con otra
     versión, carrera (el rechazo de siempre). Los permisos no entran aquí: la política es «solo el dueño» y siempre ve sus filas. Si la relectura falla: carrera */
  try{const {data:f,error:e2}=await SB.from('datos_usuario').select('version').eq('user_id',SB_USER.id).eq('clave',u.clave).maybeSingle();
    if(!e2&&!f)return {ok:false,falta:true};}catch{}
  return {ok:false};
}
/* Errores de la base que no son una carrera y no deben cortar la pasada de datos personales: 23514 (check de clave o de tamaño: octet_length del jsonb) → grande;
   P0001 (un disparador) → scDisparador (campanas-cuentas-y-sincronizacion.js, un único criterio: límite → grande, regla de permisos → trig; aquí no hay disparadores
   que lo lancen). spRun aparta los dos como lo que no cabe en la cuenta (sin contar como pendientes, un aviso por clave y sesión): en datos_usuario no hay
   «permisos» que vetar, la política es solo del dueño */
const spErr=e=>e&&e.code==='23514'?{ok:false,grande:true}:e&&e.code==='P0001'?scDisparador(e):null;
/* Lo bajado de la cuenta sin recargar la página: cada bloque se vuelve a leer del almacén y se pone en memoria con el setter de su módulo, igual
   que lo leyó al importarse. El grupo, los encuentros y el combate son de la campaña «local» (Store.root): solo si es la que está abierta. */
function spRehidratar(claves){
  const lee=cl=>{try{return JSON.parse(Store.root.get(SYNC_KEYS[cl])||'null');}catch{return null;}};
  const local=Store.campaigns.active()===Store.campaigns.BASE;
  Store.sinAviso(()=>{   // lo bajado no es una edición: sin avisos de cambio
  for(const cl of claves){try{
    if(cl==='bestiario'){_set_MY(cleanList(lee(cl)||[]).map(x=>normItem('criaturas',x)));try{Indice.invalida();}catch{}}
    else if(cl==='tablas')_set_TABLES(cleanList(lee(cl),false));
    else if(cl==='preferencias')_set_PREFS({...PREF_DEF(LANG),...(lee(cl)||{}),lang:LANG});
    else if(!local)continue;
    else if(cl==='grupo'){for(const p of _set_PARTY(cleanList(lee(cl),false)))p.tyl=pcSub(p);}
    else if(cl==='encuentros')_set_PRESETS(cleanList(lee(cl),false));
    else if(cl==='tracker')boot();   // vuelve a leer el combate guardado y lo pinta
  }catch(e){console.warn('spRehidratar',cl,e);}}
  });
  if(claves.includes('preferencias'))document.dispatchEvent(new CustomEvent('hdm-prefs'));   // las preferencias nuevas ya están en memoria (el tablero de la app rehace sus notas)
  if(claves.includes('objetos'))document.dispatchEvent(new CustomEvent('hdm-objetos'));   // las copias de los objetos de mapa
  if(claves.includes('tiradas'))try{histRepinta();}catch(e){console.warn('spRehidratar','tiradas',e);}   // el historial abierto y su insignia, aunque haya un campo en uso
  /* Repintado mínimo de la vista abierta. Con un campo en uso (editor de tabla, nombre, notas…) no se repinta nada: lo nuevo ya está en memoria
     y sale en el siguiente pintado. Tablas: solo el índice del libro (tbPintaLista no toca la página derecha, donde está el editor) */
  const a=document.activeElement;if(a&&a!==document.body&&a.closest&&a.closest('input,textarea,select,[contenteditable]'))return;
  const vis=id=>{const v=document.getElementById(id);return !!v&&!v.hidden;};
  const rp=(k,f)=>{if(claves.includes(k))try{f();}catch(e){console.warn('spRehidratar',k,e);}};
  rp('preferencias',()=>document.querySelectorAll('.u').forEach(uPaint));
  rp('tablas',tbPintaLista);
  rp('bestiario',()=>{if(!/^#compendio\/tablas/.test(location.hash))refreshCompView();});
  if(local){rp('grupo',()=>{if(vis('view-jugadores'))renderParty();});rp('encuentros',()=>{if(vis('view-encuentros'))renderEnc();});}
}
/* modo 'login': lee todo y trae lo nuevo de la cuenta. Si cambió algo, recarga la página, salvo cuando js/entrada.js ya bajó la cuenta en esta
   carga (acEntradaHecha): entonces lo bajado se pone en memoria (spRehidratar). modo 'volver' (al volver a la pestaña): nunca recarga; baja cada
   bloque cuya versión en la cuenta es mayor y que aquí no tiene edición pendiente, y lo pone en memoria; lo editado aquí no se pisa (lo sube como
   'bg'). Resto de modos ('bg'): solo sube lo tocado aquí; si a la vez cambió en la cuenta, gana el último que guarda: lo de aquí se sube sobre la
   versión de la cuenta (no baja nada por conflicto). Lo demás no se toca (la página ya lo tiene en memoria y se podría estar editando). */
async function spRun(modo){
  if(SP.busy||!SB_USER)return;
  if(typeof navigator!=='undefined'&&navigator.onLine===false)return;
  if(modo!=='login'&&SP.uid&&SP.uid!==SB_USER.id)return;   // entró otra cuenta y aún no se cargó su registro (lo hace spRun('login') de syncPull): nunca se sube lo de la anterior
  SP.busy=true;const cambiadas=[],volver=modo==='volver',grandes=new Set(),pis=new Set();let ajeno=false;   // grandes: bloques que no caben en la cuenta (se avisa aparte y no cuentan como pendientes)
  try{
    if(modo==='login')ajeno=spLoad();
    const ahora=Date.now(),snap=spSnapshot();let l=SP.l;
    for(const k of Object.keys(l.items))if(!(k in SYNC_KEYS))delete l.items[k];   // claves que ya no van aquí (las fichas: tabla personajes) se olvidan sin subirlas
    for(const [cl,v] of Object.entries(snap)){const it=l.items[cl];if(!it||it.del||canon(it.valor)!==canon(v)){const r=Sincro.editar(l,cl,scClone(v),ahora);if(r.ok)l=r.l;else if(r.error==='demasiado_grande')grandes.add(cl);}}
    SP.l=l;
    let sinSubir=false;   // la última vuelta aún tenía una escritura rechazada (otro dispositivo se adelantó): se queda pendiente y se reintenta en la pasada siguiente
    for(let vuelta=0;vuelta<4;vuelta++){
      const {data,error}=await SB.from('datos_usuario').select('clave,valor,version,actualizado,dispositivo').limit(50);
      if(error)throw error;
      let remoto={};
      for(const r of data)if(r.clave in SYNC_KEYS){remoto[r.clave]={valor:r.valor,version:r.version,actualizado:Date.parse(r.actualizado)||0,borrado:false};SP.disp[r.clave]=r.dispositivo||'';}
      if(modo==='login'&&WEB_NUBE&&!SP.base){   // en la web no hay datos propios: al empezar, lo de la cuenta es lo correcto
        for(const [cl,x] of Object.entries(remoto)){SP.l.items[cl]={valor:x.valor,bv:x.version,mod:x.actualizado,dirty:false,del:false};cambiadas.push(cl);
          try{Store.sinAviso(()=>Store.root.set(SYNC_KEYS[cl],JSON.stringify(spValorSeguro(cl,x.valor))));}catch{}}   // también al almacén: fusionar no lo da por bajado (misma versión)
        SP.base=true;
      }
      if(volver)for(const [cl,x] of Object.entries(remoto)){const it=SP.l.items[cl];if(it&&(it.dirty||!(x.version>it.bv)))continue;   // con edición pendiente o sin nada nuevo: se deja
        SP.l.items[cl]={valor:x.valor,bv:x.version,mod:x.actualizado,dirty:false,del:false};
        try{Store.sinAviso(()=>Store.root.set(SYNC_KEYS[cl],JSON.stringify(spValorSeguro(cl,x.valor))));if(!cambiadas.includes(cl))cambiadas.push(cl);}catch{}}
      if(modo!=='login')remoto=Object.fromEntries(Object.entries(remoto).filter(([k])=>{const it=SP.l.items[k];return it&&it.dirty;}));
      const f=Sincro.fusionar(SP.l,remoto,Date.now(),{incremental:modo!=='login',fundir:(k,a,b)=>k==='tiradas'?Tiradas.fundir(a,b):undefined});   // las tiradas solo se añaden: si dos dispositivos guardaron a la vez, se quedan las de los dos (a: local, b: la cuenta)
      SP.l=f.l;for(const x of f.rechazadas)grandes.add(x.clave);
      if(modo!=='bg')SP.bajada=true;   // 'login' y 'volver' leen y funden lo de la cuenta; 'bg' solo sube lo tocado aquí
      /* Lo que baja la fusión (en 'login' lo nuevo de la cuenta; ya no los bloques editados aquí y en otro dispositivo a la vez: ahí gana lo de aquí y
         se sube) va también al almacén: si solo cambiara SP.l, la pasada siguiente vería el almacén distinto y volvería a subirlo sobre la versión remota */
      for(const k of f.bajados){try{Store.sinAviso(()=>Store.root.set(SYNC_KEYS[k],JSON.stringify(spValorSeguro(k,SP.l.items[k].valor))));if(!cambiadas.includes(k))cambiadas.push(k);}catch{}}
      let rechazo=false;
      for(const u of f.subir){const w=await spEscribir(u);if(w.ok){SP.l=Sincro.confirmar(SP.l,{clave:u.clave,version:w.version});SP.disp[u.clave]=spDisp();
          if(f.pisadas.includes(u.clave))pis.add(spNombre(u.clave).toLowerCase());}   // «gana el último que guarda»: se avisa al final de la pasada (no en 'login')
        else if(w.grande||w.trig)grandes.add(u.clave);   // la base no lo acepta (check/disparador): aparte y sin cortar la pasada
        else if(w.falta){const it=SP.l.items[u.clave];if(it){if(it.del)delete SP.l.items[u.clave];else it.bv=0;}rechazo=true;}   // la fila ya no existe: se repone en la vuelta siguiente (base 0 → insertar); un borrado mío ya no tiene nada que borrar
        else rechazo=true;}
      spSave();
      sinSubir=rechazo;
      if(!rechazo)break;
    }
    if(ajeno)for(const cl of Object.keys(SYNC_KEYS))if(!cambiadas.includes(cl))cambiadas.push(cl);   // el almacén era de otra cuenta: se recarga (o se rehidrata) con lo de esta
    spSave();
    if(modo!=='login')scAvisoPisadas([...pis]);   // la primera bajada al entrar no es un conflicto del usuario
    SP.grandes=grandes;for(const k of grandes)scAvisoGrande('sp:'+k,spNombre(k));
    SP.fallo=sinSubir;
    acStatus(sinSubir?'No se ha podido guardar todo en tu cuenta; se reintentará solo':'Guardado en tu cuenta a las '+new Date().toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'}));
  }catch(err){SP.fallo=true;acStatus('No se ha podido sincronizar tus datos: '+(err&&err.message||err));}
  finally{SP.busy=false;}
  if(modo!=='login'||acEntradaHecha()){if(!volver)try{sessionStorage.removeItem('sync-reload');}catch{}if(cambiadas.length)spRehidratar(cambiadas);spAvisoDescarte();return;}   // sin recargar: a memoria
  if(!cambiadas.length){try{sessionStorage.removeItem('sync-reload');}catch{}spAvisoDescarte();}   // sin cambios, se libera el aviso para que la próxima bajada sí recargue
  else{let otra=false;try{otra=!!sessionStorage.getItem('sync-reload');sessionStorage.removeItem('sync-reload');}catch{}
    if(!otra){try{sessionStorage.setItem('sync-reload','1');}catch{}recargaArr();}else spAvisoDescarte();}   // con recarga, el aviso se queda en sessionStorage para la carga siguiente
}
/* Web, en la carga que sigue a la recarga del arranque (acFresca): la cuenta se bajó hace un momento y lo bajado sigue en la pestaña. Deja el
   mismo estado que syncPull (control de versiones) sin volver a pedirlo. false si el registro de versiones no está (no se
   guardó o no cupo en la pestaña): entonces hay que hacer la bajada normal. */
function spFresca(){
  spLoad();spAvisoDescarte();if(!SP.base)return false;   // spAvisoDescarte: js/entrada.js pudo descartar lo pendiente de otra cuenta antes de cargar la interfaz
  SP.v2=true;SP.bajada=true;
  try{sessionStorage.removeItem('sync-reload');}catch{}   // como una bajada sin cambios: la próxima que traiga algo sí recarga
  acStatus('Guardado en tu cuenta a las '+new Date().toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'}));
  return true;
}
const spNombre=k=>T(SP_NOM[k]||'Datos');
const spCuando=t=>t?new Date(t).toLocaleString():'—';
/* Sincronización de los datos personales: solo con control de versiones (supabase/versiones.sql). Si a la cuenta le faltan las columnas
   version/dispositivo de datos_usuario, no se sincroniza: se avisa (una vez) de que falta ejecutar el SQL. */
let spAvisado=false;
async function syncPull(){
  acStatus('Sincronizando…');
  if(await spProbar()){await spRun('login');return;}
  acStatus('Tus datos no se sincronizan: falta ejecutar supabase/versiones.sql en Supabase');
  if(!spAvisado){spAvisado=true;toast(T('Tus datos no se sincronizan con la cuenta: falta ejecutar supabase/versiones.sql en Supabase o no hay conexión.'),9000);}
}
async function syncPush(){
  if(!SB_USER||!SP.v2)return;   // sin control de versiones (o antes de comprobarlo en syncPull) no se sube nada
  return spRun('bg');
}
/* Ya no hay vigilante por intervalo: lo editado aquí lo sube js/cuenta/marcas.js cuando avisa el almacén (Store.alCambiar), y lo de otros
   dispositivos llega con la marca u:<usuario>. Al salir de la pestaña y al volver la red se sube ya (spRun no se solapa: SP.busy) */
addEventListener('visibilitychange',()=>{if(document.hidden&&SB_USER)syncPush();});
let spVisto=0;addEventListener('visibilitychange',()=>{if(MARCAS.ok)return;if(!document.hidden&&SB_USER&&SP.v2&&Date.now()-spVisto>15000){spVisto=Date.now();spRun('volver');}});   // al volver a la app (móvil en segundo plano) se baja lo nuevo de la cuenta, sin recargar nunca; con las marcas en marcha baja solo si avisa la marca u:
addEventListener('online',()=>{if(SB_USER)syncPush();});   // al volver internet, lo editado sin conexión se sube ya

export {SPKEY,SP_NOM,SP,spDisp,spLoad,spSave,spProbar,modPeso,spValorSeguro,spSnapshot,spEscribir,spRehidratar,spRun,spFresca,spNombre,spCuando,syncPull,syncPush,spVisto};
