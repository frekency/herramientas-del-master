/* Entrada de la app: el único <script type="module"> de index.html. Carga idioma.js (clásico) y después la interfaz (js/main.js).
   Web y escritorio (WEB_NUBE): los datos viven en la cuenta y unos diez módulos leen su estado del almacén AL IMPORTARSE (idioma, bestiario propio,
   grupo, encuentros, tablas, preferencias, combate…). Por eso, ANTES de importar la interfaz, aquí se baja la cuenta y se deja en el almacén:
     1. supabase-js y EL cliente (window.__SB; sbInit lo reutiliza: dos GoTrueClient compiten al refrescar el token) y la sesión guardada;
     2. con sesión, a la vez: el perfil (nombre de usuario), los datos personales (datos_usuario) y las campañas de la cuenta (miembros_campana);
     3. los datos personales a Store.root con su registro de versiones (SPKEY, uid de la cuenta, base:true, como spRun('login') en la web), las campañas al índice
        (como scRemotas(true)) y la campaña activa elegida (la última abierta o la primera); y la marca 'sync-fresca' para que acSignedIn0 vaya
        por acFresca/spFresca sin volver a pedir nada ni recargar.
   Así la interfaz se evalúa ya con los datos de la cuenta: una sola carga. Si la cuenta no responde en TOPE (como LA_TOPE de
   campanas-cuentas-y-sincronizacion.js) o algo falla, se carga la interfaz igual y vale el camino de siempre (acSignedIn0 baja la cuenta).
   Sin sesión se anota (window.__ENTRADA.sesion=false): al entrar después por el libro del acceso, acSignedIn solo recarga y esta entrada baja la cuenta.
   http:// (desarrollo y tests) y file://: sin cuenta previa, solo idioma.js y la interfaz, como antes.
   NO importa nada de la cadena de módulos de la interfaz (evaluaría su estado al importarse): solo window.Store (js/nucleo/store.js, clásico, ya
   cargado) y la hoja de literales js/cuenta/claves-cuenta.js. */
import {SB_KEY,SB_URL,SPKEY,SYNC_KEYS} from './cuenta/claves-cuenta.js';

const TOPE=15000;
const marca=n=>{try{performance.mark(n);}catch{}};   // tiempos del arranque (performance.mark «hdm-…», desde que empezó la carga): los resume acTiempos en js/cuenta/invitaciones-y-acceso.js
/* Id aleatorio de esta pestaña: el cliente lo manda en la cabecera x-hdm-origen y los disparadores de supabase/marcas.sql lo guardan en la marca.
   Así js/cuenta/marcas.js no reacciona a sus propios cambios. sbInit genera el mismo si no hay entrada (http de desarrollo y tests). */
window.__ORIGEN=window.__ORIGEN||('t'+Date.now().toString(36)+Math.random().toString(36).slice(2,10));
const E=window.__ENTRADA={nube:typeof WEB_NUBE!=='undefined'&&WEB_NUBE===true,sesion:null,hecho:false,u:'',lista:null};
let lista;E.lista=new Promise(ok=>{lista=ok;});   // se cumple con la interfaz ya evaluada (los tests de navegador que cargan index.html tal cual la esperan)
let cancelada=false;   // pasado el tope ya no se escribe nada: la interfaz se está evaluando

const clasico=src=>new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=ko;document.head.append(s);});
// el mismo supabase-js que sbInit (tests/claves-cuenta.test.mjs comprueba que coinciden la dirección y la integridad)
const sdk=()=>new Promise((ok,ko)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js';s.integrity='sha384-2zrRDgDHSYB/GN3nFW3fsZXoxEhKIr3N2h63Tc6DEOB9JJdFIu8xMJT2Cph/gBil';s.crossOrigin='anonymous';s.onload=ok;s.onerror=ko;document.head.append(s);});

async function cuenta(){
  if(!window.supabase)await sdk();
  if(cancelada||!window.supabase)return;
  const SB=window.__SB=window.supabase.createClient(SB_URL,SB_KEY,{auth:{flowType:'pkce',detectSessionInUrl:true},global:{headers:{'x-hdm-origen':window.__ORIGEN}}});
  const {data:sd,error:se}=await SB.auth.getSession();
  if(cancelada||se)return;   // sin saber si hay sesión: el camino de siempre
  const ses=sd&&sd.session;E.sesion=!!ses;if(!ses)return;
  const u=ses.user;E.u=u.id;
  // con el tipo y el estado de cada campaña; sin oneshot.sql en Supabase esas columnas no existen: solo los nombres (igual que scRemotas)
  const camps=async()=>{let r=await SB.from('miembros_campana').select('campana_id,rol,campanas(nombre,tipo,estado)').eq('user_id',u.id);
    if(r.error)r=await SB.from('miembros_campana').select('campana_id,rol,campanas(nombre)').eq('user_id',u.id);return r;};
  /* datos personales: solo si la pestaña no trae ya su registro. En una recarga de la propia app (cambiar de campaña…) lo de la pestaña puede tener
     ediciones sin subir: no se piden aquí (spRun('login') los lee y los funde sin pisarlos) */
  let prev=null;try{prev=JSON.parse(Store.root.get(SPKEY)||'null');}catch{}
  /* el registro lleva el uid de su cuenta: si es de otra (entró otra cuenta en esta pestaña sin cerrar sesión), no se hereda ni su base ni sus ediciones
     pendientes y lo que quedó en el almacén (era de la otra cuenta) se quita antes de poner lo de esta. Sin uid = registro antiguo: se acepta */
  const ajeno=!!(prev&&prev.uid&&prev.uid!==u.id);
  const nuevo=ajeno||!(prev&&prev.base);
  const [pf,du,mc]=await Promise.all([SB.from('perfiles').select('usuario').eq('user_id',u.id).maybeSingle(),
    nuevo?SB.from('datos_usuario').select('clave,valor,version,actualizado,dispositivo').limit(50):{data:[],error:null},camps()]);
  if(cancelada)return;
  if(du.error||!Array.isArray(du.data)||mc.error||!Array.isArray(mc.data))return;   // sin datos personales con versiones o sin campañas: el camino de siempre
  /* lo pendiente de la cuenta anterior se descarta (subirlo a esta sería escribir en otra cuenta), pero con aviso: aquí aún no hay toast (la interfaz no está
     cargada), así que se deja la marca «sync-descartado» en sessionStorage y js/cuenta/datos-personales.js (spAvisoDescarte) la muestra al arrancar */
  if(ajeno)try{if(Object.values((prev.l&&prev.l.items)||{}).some(v=>v&&v.dirty))sessionStorage.setItem('sync-descartado','1');}catch{}
  if(nuevo)Store.sinAviso(()=>{const items={},disp={};   // lo bajado no es una edición: sin avisos de cambio (aún no escucha nadie, pero así queda claro)
    if(ajeno)for(const k of Object.values(SYNC_KEYS))Store.root.remove(k);
    for(const r of du.data){if(!(r.clave in SYNC_KEYS))continue;
      items[r.clave]={valor:r.valor,bv:r.version,mod:Date.parse(r.actualizado)||0,dirty:false,del:false};disp[r.clave]=r.dispositivo||'';
      Store.root.set(SYNC_KEYS[r.clave],JSON.stringify(r.valor));}   // tal cual: spValorSeguro solo cambia 'modulos', que no está en SYNC_KEYS
    Store.root.set(SPKEY,JSON.stringify({uid:u.id,l:{items},base:true,disp}));});
  /* campañas de la cuenta al índice (como scRemotas(true) y scTraer): el rol y el tipo/estado los manda la cuenta; las que faltan se añaden,
     salvo las que se quitaron a propósito de este dispositivo (camp-soltadas-v1) */
  const C=Store.campaigns;
  const lst=mc.data.filter(m=>m&&m.campanas).map(m=>({id:m.campana_id,nombre:m.campanas.nombre,rol:m.rol,tipo:m.campanas.tipo,estado:m.campanas.estado})).sort((a,b)=>String(a.nombre).localeCompare(String(b.nombre)));
  let sol=[];try{const a=JSON.parse(Store.root.get('camp-soltadas-v1')||'[]');if(Array.isArray(a))sol=a;}catch{}
  const ya=new Set(C.list().map(c=>c.remoto).filter(Boolean));
  for(const c of lst){if(ya.has(c.id)||sol.includes(c.id))continue;
    try{const id=C.create(c.nombre,{aparte:true});C.setRemote(id,c.id);if(c.rol==='jugador')C.setRol(id,'jugador');}catch{}}
  for(const c of C.list()){if(!c.remoto)continue;const f=lst.find(x=>x.id===c.remoto);if(!f)continue;
    const jug=f.rol==='jugador';if((c.rol==='jugador')!==jug){C.setRol(c.id,jug?'jugador':'master');if(!jug)try{Store.root.remove('pj-rol:'+c.id);}catch{}}   // de vuelta a máster: sin vista previa de jugador heredada
    C.setInfo(c.id,{tipo:f.tipo,estado:f.estado});}
  // la campaña local está vacía en la web: se abre la última que se abrió en este navegador o, si no, la primera de la cuenta
  if(C.active()===C.BASE&&!C.remote(C.BASE)){let ult='';try{ult=Store.native.get('hdm-ult-camp')||'';}catch{}
    const r=C.list().find(c=>c.remoto&&c.remoto===ult)||C.list().find(c=>c.remoto);if(r)C.select(r.id);}
  E.hecho=true;
  const n=pf&&!pf.error&&pf.data&&pf.data.usuario;
  if(nuevo&&n)try{sessionStorage.setItem('sync-fresca',JSON.stringify({t:Date.now(),u:u.id,n}));}catch{}   // acFresca: la cuenta ya está bajada
}

/* El enlace de una invitación de Supabase (Authentication → Users) vuelve aquí con la sesión en el hash. El cliente (pkce) no la acepta y, además, borra la que haya
   guardada en cada carga mientras siga en la dirección: se quita. La cuenta ya ha quedado confirmada y se entra con el código, como siempre */
if(/[#&](access_token|error_description)=/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);
/* Sin token guardado de supabase-js ni retorno de un enlace o de OAuth en la dirección no hay sesión que buscar: ni SDK ni getSession, directo a la
   interfaz (el libro del acceso; al entrar, acSignedIn recarga y esta entrada baja la cuenta) */
const conAuth=()=>{let ref='';try{ref=new URL(SB_URL).hostname.split('.')[0];}catch{}
  let tok=false;try{tok=!!Store.native.get('sb-'+ref+'-auth-token');}catch{}
  return tok||/[?&](code|error_description)=/.test(location.search);};
// acceso obligatorio (sbInit lo vuelve a poner: classList.add no duplica). Ya aquí, en web y en http, para que la pantalla de carga (loadHold de
// idioma.js) siga hasta que arranque la interfaz y se sepa si hay sesión
document.documentElement.classList.add('gate-web');
if(E.nube&&!conAuth())E.sesion=false;
else if(E.nube){
  let tm=0;
  try{await Promise.race([cuenta(),new Promise(ok=>{tm=setTimeout(ok,TOPE);})]);}catch(e){console.warn('entrada: la cuenta no ha respondido',e);}
  clearTimeout(tm);cancelada=true;marca('hdm-cuenta');   // cuenta bajada (o tope)
}
try{await clasico(new URL('./idioma.js',import.meta.url).href);}catch(e){console.warn('entrada: idioma.js',e);}   // ya con las preferencias de la cuenta en el almacén
try{if(typeof LANG==='string')document.documentElement.lang=LANG;}catch{}   // el script en línea de index.html lo leyó antes de bajar las preferencias
try{await import('./main.js');marca('hdm-interfaz');}finally{lista();}   // interfaz evaluada
