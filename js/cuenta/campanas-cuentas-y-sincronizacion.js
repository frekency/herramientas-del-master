import '../personajes/grimorio-ficha.js';
import {$,esc,ic} from '../nucleo/utilidades-iniciales.js';
import {IMG_TYPES} from '../compendio/bestiario-datos.js';
import {boot} from '../combate/estado-combate.js';
import {toast} from '../combate/combate.js';
import {render} from '../combate/combate-render.js';
import {_set_mesaIni,cuentasMesa,mesaEst,mesaPanelRender,mesaVent,MS,msVentTabs} from '../mesa/mesa-estudio.js';
import {MS_WEB_N,MS_WEB_PEDIR,msWebEstado} from '../mesa/mesa-estudio-inspector.js';
import {mesaResultado} from '../mesa/mesa-estudio-acciones.js';
import {openBest,syncModalOpen} from '../compendio/compendio-dar.js';
import {mtMesaEstado} from '../combate/mapas-tacticos.js';
import {_set_MODS,activeMods,activeModsG,cleanMods,imgKey,MKEY,modJugG,mods,OFFICIAL_BYO,refreshMods,TOKC,tokDB,tokExtraer,tokGuardar,tokKey} from '../compendio/modulos.js';
import {mergeSpells,PARTY,PRESETS,saveParty,savePresets} from '../compendio/conjuros-datos.js';
import {_set_GRP,GRP,grpPersonas,grpSave,grpSync,renderEnc,renderParty} from '../campana/grupos-campana.js';
import {renderMods} from '../compendio/modulos-pantalla.js';
import {hbcLoad,hbcSave,hbOn,hbSlug} from '../compendio/compendio.js';
import {gkRepinta} from '../compendio/compendio-libros.js';
import {renderHome} from '../nucleo/paginas.js';
import {grEstanteria} from '../portada/portada-estanteria.js';
import {grMovOn} from '../portada/portada-barra-y-vida.js';
import {curView} from '../compendio/compendio-rutas.js';
import {esJug,modVeJug,pjAvisos,refreshCompView} from '../nucleo/jugador.js';
import {_set_cpDirty,anDesdeNube,anLista,campDelPend,CP,cpFlush,CPKEY,cpLoad,cpSinVacias,cpToday} from '../campana/campana-datos.js';
import {cambiosPuerta,PJC,pjCargado,PJCFG,pjLoad} from '../personajes/personajes-motor.js';
import {DIA,diaEsDueno,diaFundeNube,diaLoad,diaNorm,diaSave} from '../diario/diario-datos.js';
import {diaSesAlLlegar,GD,gdPinta,gdT} from '../diario/diario-libro.js';
import {crAlLlegar} from '../cronica/cronica.js';
import {mapaAlLlegar} from '../mapas/consultar-mapa.js';
import {pjRender} from '../personajes/personajes.js';
import {_set_cpLoaded,cpDescActivo,cpLoaded,epRender,renderCampana} from '../campana/campana.js';
import {campModNombre,modsMios} from '../compendio/modulo-campana.js';
import {_set_REL,REL,RELKEY,relLoad,relRender} from '../campana/sesiones-y-reloj.js';
import {fondoAviso,PREFS,unitsIn} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {scVcPinta} from './control-versiones.js';
import {acEntradaNueva,acEscritorio,acSignedIn,recargaArr,scInvCarga,scTraer,scUnirse} from './invitaciones-y-acceso.js';
import {modPeso,SP} from './datos-personales.js';
import {loadCatalog} from './catalogo-comunidad.js';
import {pjsRun} from '../personajes/personajes-sync.js';
import {tiradaPubPon} from '../dados/historial-tiradas.js';
import {SB_KEY,SB_URL,SYNC_KEYS} from './claves-cuenta.js';   // hoja de literales: también la usa js/entrada.js (se reexportan)
import {mesaAlEstado} from '../mesa/mesa-envio.js';
// Estado de la cuenta: declarado antes de boot() porque las vistas lo consultan al pintar
let SB_DM=null;   // true/false una vez comprobado en la cuenta; null = no se sabe (sin sesión): no se esconde nada, la base de datos ya decide
let SB=null,SB_USER=null,SB_NAME='',CAT=null;
/* Avisos de cambio de la cuenta (js/cuenta/marcas.js, supabase/marcas.sql). ok: el canal Realtime de las marcas está suscrito y su última lectura
   respondió; mientras sea false (sin la tabla, sin conexión o con el canal caído) siguen los vigilantes por intervalo de siempre. Se declara aquí
   (y marcas.js lo reexporta) porque esos vigilantes viven en este archivo y en otros anteriores de la cadena. */
var MARCAS={ok:false};
var JUG_DM={l:[]};   // los jugadores del DM (jugDmCarga); declarado antes de boot() porque dmCarga y el cambio de sesión lo tocan
mergeSpells();   // estaba en js/compendio/conjuros-datos.js: usa esJug y mcCompartidos, que se declaran en archivos posteriores (entre archivos no se elevan las funciones); boot() también lo llama vía refreshMods
boot();
unitsIn(document.body);

/* ---------- campañas ---------- */
/* ¿Esta cuenta es DM? Solo el DM crea campañas (lo hace cumplir la base de datos; aquí solo se esconde lo que no podría usar). */
async function dmCarga(){
  if(!SB||!SB_USER)return;
  try{const {data,error}=await SB.from('dms').select('user_id').eq('user_id',SB_USER.id).maybeSingle();if(error)return;SB_DM=!!data;}catch{return;}
  try{renderCamps();}catch{}
  if(SB_DM)jugDmCarga();else JUG_DM.l=[];
  // módulos de la casa (modulos_dm): el DM sube los suyos; todos bajan los de sus DM (un DM también puede jugar en la campaña de otro)
  if(SB_DM)mdmSubirPronto();
  if(!(await mdmBajar())&&SB_DM===false)try{refreshMods();render();refreshCompView();}catch{}   // ya se sabe que juega: lo guardado de su DM cuenta
}
/* Los jugadores del DM (jugadores_dm: las cuentas que creó), estén o no en una campaña: a ellos puede entregar un personaje. La tabla solo la lee
   quien es el DM o el jugador; los nombres salen de perfiles (lectura pública). [{uid,n,usuario}], por nombre. */
async function jugDmCarga(){
  if(!SB||!SB_USER||SB_DM!==true){JUG_DM.l=[];return;}
  try{
    const {data:v,error}=await SB.from('jugadores_dm').select('jugador_id').eq('dm_id',SB_USER.id);if(error||!v)return;
    const ids=v.map(x=>String(x.jugador_id));if(!ids.length){JUG_DM.l=[];return;}
    const {data:p,error:e2}=await SB.from('perfiles').select('user_id,usuario').in('user_id',ids);if(e2||!p)return;
    JUG_DM.l=p.map(x=>({uid:String(x.user_id),n:String(x.usuario||''),usuario:String(x.usuario||'')})).sort((a,b)=>a.n.localeCompare(b.n));
  }catch{}
}
const jugadoresDM=()=>JUG_DM.l.map(x=>({...x}));
function renderCamps(){
  campPinta();
  scRemotas();
  if(!$('#view-inicio').hidden)try{grEstanteria();}catch(e){console.warn('grEstanteria',e);}   // renombrar, borrar, traer o cerrar el gestor: los lomos de campaña de la portada, al día
}
/* El gestor de campañas (la página «Campañas» del libro Mesa del máster, antes el diálogo #campmodal), sin ir a la cuenta. El selector de la cabecera (#camp) ya no existe: se cambia desde el índice del libro o desde el botón de Campaña */
function campPinta(){
  const C=Store.campaigns,act=C.active();
  {const f=$('#camp-first');if(f)f.hidden=C.visibles().length>0||SB_DM===false;}
  const lista=campVisibles();
  // sin campaña con nombre activa: «Sin campaña» (el espacio local) y el gestor, que con ninguna campaña se llama «Crear campaña…»
  $('#camp-list').innerHTML=lista.map(c=>`<li class="camprow${c.id===act?' on':''}"><input class="txt noi18n" data-camp="${esc(c.id)}" value="${esc(c.nombre)}" maxlength="60" aria-label="${esc(T('Nombre de la campaña'))}"><span class="inline">${campDistintivos(c.id).map(d=>`<span class="chip">${esc(d)}</span>`).join('')}${c.id===act?`<span class="chip">${esc(T('activa'))}</span>`:`<button class="btn sm" data-act="campgo" data-id="${esc(c.id)}">${esc(T('Abrir'))}</button>`}${SB_USER?(C.remote(c.id)?`<span class="chip" title="${esc(T('Sincronizada con tu cuenta'))}">${esc(T('Sincronizada'))}</span>`:`<button class="btn sm" data-act="scvinc" data-id="${esc(c.id)}">${esc(T('Sincronizar'))}</button>`):''}<button class="btn sm danger" data-act="campdel" data-id="${esc(c.id)}">${esc(T('Borrar'))}</button></span></li>`).join('');
  $('#camp-new').placeholder=T('Nombre de la nueva campaña');
  {const cf=$('#camp-form');if(cf)cf.hidden=SB_DM===false;}   // quien no es DM no crea campañas: se une con un código
}
/* ¿Quien está conectado no puede crear campañas (cuenta de jugador)? Se puede llamar antes de declarar SB_DM (arranque) */
function campNoCrea(){try{return SB_DM===false;}catch{return false;}}
/* Las campañas que se enseñan como tales: sin «local» mientras no tenga nombre y, en la web con campañas de la cuenta, sin la local que no esté en ella */
function campVisibles(){const C=Store.campaigns,l=C.visibles();return l.filter(c=>!(WEB_NUBE&&c.id===C.BASE&&!c.remoto&&C.list().some(x=>x.remoto)));}
/* Nombre de la campaña activa tal como la enseña el selector: solo si es una de campVisibles(); si no, '' (para títulos y etiquetas, no para los datos) */
function nombreCampVisible(){const C=Store.campaigns,a=C.active(),c=campVisibles().find(x=>x.id===a);return c&&c.nombre||'';}
/* One-shots y campañas cerradas (supabase/oneshot.sql). Distintivos para el selector, el gestor y la portada: «One-shot» y, si está cerrada,
   «Terminado» («Terminada» si es una campaña). Sin id, los de la activa */
function campDistintivos(id){const C=Store.campaigns,one=C.tipo(id)==='oneshot',l=[];if(one)l.push(T('One-shot'));if(C.cerrada(id))l.push(T(one?'Terminado':'Terminada'));return l;}
/* ¿Quien mira esta campaña (sin id, la activa) solo puede leerla? Un jugador en una campaña cerrada: la base de datos no le deja escribir
   (campana_abierta), así que la sincronización no sube nada suyo (ni diario, ni notas, ni fichas) y la campaña lo avisa. El máster sí escribe */
function campSoloLectura(id){const C=Store.campaigns;return C.rol(id)==='jugador'&&C.cerrada(id);}
/* Tras saber que cambió el tipo o el estado de una campaña: el selector, el gestor, la portada y, si es la activa, la campaña abierta */
function campInfoCambio(id){
  const C=Store.campaigns;
  try{campPinta();}catch{}
  if(!$('#view-inicio').hidden)try{grEstanteria();}catch{}
  if(id===C.active()){if(!$('#view-campana').hidden)try{renderCampana();}catch{}
    if(campSoloLectura(id))scAvisoSoloLectura();}
}
/* El máster cierra (cerrar=true) o reabre su campaña o one-shot: en la cuenta con la RPC cerrar_campana (solo el máster, lo comprueba la base
   de datos) y aquí en el índice. Una campaña que no está en la cuenta se cierra solo en este dispositivo. Al cerrar se pide confirmación */
async function campCerrar(cerrar,id){
  const C=Store.campaigns;id=id||C.active();
  if(!C.list().some(x=>x.id===id))return false;
  if(C.rol(id)==='jugador'){toast(T('Solo el máster puede cerrar o reabrir la campaña'));return false;}
  const one=C.tipo(id)==='oneshot',nom=(C.list().find(x=>x.id===id)||{}).nombre||'';
  if(cerrar&&typeof Dlg!=='undefined'&&!(await Dlg.si(T(one?'¿Cerrar el one-shot':'¿Cerrar la campaña')+' «'+nom+'»?\n\n'+T('Los jugadores podrán leerlo todo, pero no escribir en su diario ni en sus fichas, y nadie nuevo podrá unirse. Tú sigues pudiendo escribir (por ejemplo, el resumen final). Se puede reabrir cuando quieras.'),{aceptar:T(one?'Cerrar one-shot':'Cerrar campaña')})))return false;
  const rid=C.remote(id);
  if(rid){
    if(!SB||!SB_USER){toast(T('Entra con tu cuenta para cerrarla o reabrirla'));return false;}
    const {error}=await SB.rpc('cerrar_campana',{cid:rid,cerrar:!!cerrar});
    if(error){toast(T(cerrar?'No se ha podido cerrar':'No se ha podido reabrir')+': '+error.message,7000);return false;}
  }
  C.setInfo(id,{estado:cerrar?'cerrada':'abierta'});
  toast(T(cerrar?(one?'One-shot terminado: los jugadores ya solo pueden leerlo':'Campaña cerrada: los jugadores ya solo pueden leerla'):(one?'One-shot reabierto':'Campaña reabierta')),5000);
  campInfoCambio(id);
  return true;
}
/* Sin ninguna campaña (solo el espacio local, sin nombre) y sin nada preparado en él: la portada propone los primeros pasos */
function campVacia(){const C=Store.campaigns;if(C.visibles().length||C.remote(C.BASE))return false;
  try{if(Notas.cargar(Store.get('camp-notes-v1')).length)return false;}catch{}
  return !(typeof PARTY!=='undefined'&&PARTY.length)&&!(typeof PRESETS!=='undefined'&&PRESETS.length);}
let campPrimeraVista=false;
function campPrimera(){/* ya no se abre sola: la portada propone los primeros pasos */}
/* tanda 4: el gestor de campañas ya no es un diálogo, sino la página «Campañas» del libro Mesa del máster (#mm-campanas): campOpen lleva a ella
   (mmLleva, js/mesa/mesa-master.js, por el evento hdm-mmir). que='crear' (o sin decir, con el formulario a la vista): el foco en el nombre de
   la nueva; si no, en el título de la página */
function campOpen(que){renderCamps();const f=$('#camp-form'),crea=que!=='cambiar'&&f&&!f.hidden;
  document.dispatchEvent(new CustomEvent('hdm-mmir',{detail:{pag:'campanas',foco:crea?'#camp-new':'#camp-h'}}));}
if(window.__AppShell){/* modo app: título con la campaña y color de los botones de la ventana; la cabecera y las secciones son las de la web */
  const R=document.documentElement,S=window.__AppShell;
  /* ventana de mesa (lo que ven los jugadores): botón de orden en el combate */
  if(S.mesa){
    if(S.mesa.onResultado)S.mesa.onResultado(mesaResultado);
    mesaAlEstado(ids=>{
      const antes=mesaEst.abiertas||[];mesaEst.abiertas=ids;mesaEst.abierta=ids.includes(1);
      if(ids.some(i=>!antes.includes(i)))setTimeout(cuentasMesa,600);
      mtMesaEstado(antes,ids);
      if(!mesaEst.abierta){_set_mesaIni(false);mesaEst.que='nada';mesaEst.congelado=false;mesaEst.telon=false;}
      for(let n=2;n<=8;n++){const o=mesaVent(n);o.abierta=ids.includes(n);if(!o.abierta){o.que='nada';o.titulo='';o.telon=false;}}
      mesaPanelRender();msVentTabs();});
    const nav=document.querySelector('.bar .nav'),g=nav&&nav.querySelector('[data-act="openparty"]');
    if(nav&&g){const b=document.createElement('button');b.type='button';b.className='btn';b.dataset.act='mesaini';b.title=T('Mostrar el orden de iniciativa en la ventana de mesa');b.innerHTML=ic('eye')+' <span class="bl">'+T('Mesa')+'</span>';nav.insertBefore(b,g);}
  }
  /* buscador con filtros: Ctrl+F (⌘ en Mac) desde cualquier sitio, también escribiendo en un campo. Ctrl+K abre la paleta de comandos (web y escritorio, ver Paleta) */
  const mac=S.platform==='darwin',kb=mac?'⌘F':'Ctrl+F';
  const sb=document.querySelector('.bar [data-act="openbest"]');if(sb)sb.title=sb.title.replace(/\s*\(tecla B\)/,'')+' ('+kb+')';
  if(mac){const pk=document.querySelector('.bar [data-act="openpal"] .pal-kbd');if(pk)pk.textContent='⌘ K';}
  document.addEventListener('keydown',e=>{
    if(!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey||e.key.toLowerCase()!=='f')return;
    const abierto=!$('#bestmodal').hidden;
    if(document.body.classList.contains('modal-open')&&!abierto)return;
    e.preventDefault();
    if(abierto){const q=$('#b-q');q.focus();q.select();}else openBest();
  });
  const ct=$('#apptitle-c');if(ct){const n=nombreCampVisible();ct.textContent=n?'· '+n:'';}
  const tb=()=>{try{const c=getComputedStyle(R);S.titlebar(c.getPropertyValue('--surface').trim(),c.getPropertyValue('--fg').trim());}catch(e){}};
  tb();   // el tema es oscuro y único: la barra toma el papel y la tinta oscuros
}
$('#camp-list').addEventListener('change',e=>{const i=e.target.closest('[data-camp]');if(!i)return;if(!Store.campaigns.rename(i.dataset.camp,i.value))toast('Pon un nombre a la campaña');campModNombre();renderCamps();});
/* Descarga de la app de escritorio: solo en la web; elige el archivo según el sistema desde la última versión publicada en GitHub */
(()=>{
  const b=$('#hs-app');if(!b||window.__AppShell)return;
  const ua=navigator.userAgent||'',pl=(navigator.userAgentData&&navigator.userAgentData.platform)||navigator.platform||'';
  if(/Android|iPhone|iPad|iPod/i.test(ua))return;
  const so=/Mac/i.test(pl)||/Mac OS X/.test(ua)?'mac':/Win/i.test(pl)||/Windows/.test(ua)?'win':'';
  const REL='https://github.com/frekency/herramientas-del-master/releases/latest',a=$('#hs-app-dl');
  b.hidden=false;$('#hs-app-otros').href=REL;
  if(!so){a.hidden=true;return;}
  const txt=T(so==='mac'?'Descargar para Mac':'Descargar para Windows');a.href=REL;a.textContent=txt;
  fetch('https://api.github.com/repos/frekency/herramientas-del-master/releases/latest').then(r=>r.ok?r.json():null).then(r=>{
    const f=r&&(r.assets||[]).find(x=>so==='mac'?/\.dmg$/.test(x.name):/setup.*\.exe$/.test(x.name));
    if(f&&/^https:\/\/github\.com\//.test(f.browser_download_url)){a.href=f.browser_download_url;a.textContent=txt+(/^v\d/.test(r.tag_name)?' ('+r.tag_name+')':'');}
  }).catch(()=>{});
})();
$('#camp-form').addEventListener('submit',e=>{e.preventDefault();const n=$('#camp-new').value,tipo=($('#camp-tipo')||{}).value==='oneshot'?'oneshot':'campana';   // «Campaña» o «One-shot» (una sola sesión)
  (async()=>{try{const id=Store.campaigns.create(n,{tipo});Store.campaigns.select(id);if(WEB_NUBE&&SB_USER)await scVincular(id);   // en la web la campaña nace ya en la cuenta
    toast(tipo==='oneshot'?'One-shot creado':'Campaña creada');recarga();}catch(err){toast(T(tipo==='oneshot'?'No se ha podido crear el one-shot':'No se ha podido crear la campaña')+': '+err.message);}})();});
{const t=$('#camp-tipo'),b=$('#camp-crear');if(t&&b)t.addEventListener('change',()=>{b.textContent=T(t.value==='oneshot'?'Crear one-shot':'Crear campaña');});}   // el botón dice qué se va a crear
$('#del-in').addEventListener('input',e=>{const p=campDelPend;$('#del-ok').disabled=!(p&&e.target.value.trim()===p.nombre.trim());});
$('#del-in').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(!$('#del-ok').disabled)$('#del-ok').click();}});
$('#camp-join').addEventListener('submit',e=>{e.preventDefault();scUnirse($('#camp-code').value);});
renderCamps();

/* ---------- cuentas y sincronización (Supabase) ---------- */
// La clave publicable puede ir en la página:
// lo que protege los datos son las reglas de la base de datos (cada uno solo lee y escribe lo suyo).
// Proyecto de Supabase (SB_URL y SB_KEY): en js/cuenta/claves-cuenta.js. Para usar otro, define window.APP_CONFIG={supabaseUrl,supabaseKey} antes de cargar la página.
const APP_CONFIG=window.APP_CONFIG||{};
const SB_REF=(()=>{try{return new URL(SB_URL).hostname.split('.')[0];}catch(e){return '';}})();
// SYNC_KEYS (bloque de datos_usuario → clave del almacén): en js/cuenta/claves-cuenta.js, con literales; aquí se importa y se reexporta
const LICS=['CC-BY-4.0','CC-BY-SA-4.0','CC0','Todos los derechos reservados'];
const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(q=>[q,x[q]])):x);
const lsRaw=k=>{try{return Store.root.get(k);}catch{return null;}};   // la cuenta sincroniza la campaña «local»
const AC_ERR=[[/signups? not allowed|user not found/i,'Ese correo no tiene cuenta. Pide que te den de alta.'],[/token has expired|otp.*invalid/i,'El código no es correcto o ha caducado'],[/error sending|not authorized/i,'No se ha podido mandar el correo: hay que revisar el envío (SMTP) en Supabase'],[/invalid.*email|email.*invalid|unable to validate email/i,'Ese correo no es válido'],[/rate limit|too many|security purposes/i,'Demasiados intentos seguidos; espera unos minutos y vuelve a probar'],[/duplicate|unique/i,'Ese nombre de usuario ya está cogido'],[/fetch|network|load failed/i,'No hay conexión con el servidor']];
const acErr=e=>{const m=(AC_ERR.find(([r])=>r.test(e?.message||''))||[])[1];return m?T(m):'Error: '+(e?.message||e);};
/* El libro del acceso obligatorio (ver laMonta): abre = la sesión ya entró y el libro se está abriendo (acOpen, acPane, acMsg y acClose
   esperan); ocupado = la llave está en marcha; pend/msg = lo que se pidió mientras tanto; foco = enfocar el campo al acabar la intro;
   fin = la promesa de la apertura en curso (laAbre); listo = el aviso de que acSignedIn ha bajado los datos de la cuenta (laListo, solo web). */
var LA={abre:false,ocupado:false,pend:null,msg:null,foco:false,fin:null,listo:null};
var LA_TECLADO={listo:false,on:false};   // teclado en pantalla del acceso (laTecladoMide)
var AR_TAREAS={dm:null,mdb:null};   // lo que baja la sesión al entrar (¿es DM? + módulos de la casa, y módulos de la cuenta): acSignedIn espera a que acaben antes de quitar la pantalla de carga (acTodoCargado)
// con el diálogo cerrado (la cuenta iniciada es la página «Cuenta y copias» del libro Mesa del máster), el aviso va a esa página (#ac-msg-cuenta)
function acMsg(t,ok){if(LA.abre){LA.msg=[t,ok];return;}const m=($('#acctmodal').hidden&&$('#ac-msg-cuenta'))||$('#ac-msg');m.textContent=t||'';m.classList.toggle('ok',!!ok);}
/* La cuenta ya iniciada (el panel «me» de antes) es una página del libro «Mesa del máster» (js/mesa/mesa-master.js): acOpen() y acPane('me')
   con sesión cierran el diálogo (si estaba abierto) y llevan a #mesa-master/cuenta. El acceso con llave y los demás paneles siguen en #acctmodal */
const AC_PAGINA='#mesa-master/cuenta';
function acMeIr(){
  if(!$('#acctmodal').hidden)acClose();
  renderAcct();
  if(location.hash!==AC_PAGINA)location.hash=AC_PAGINA;
}
function acPane(p){
  if(LA.abre)return;   // a media apertura del libro no se cambia de panel (acOpen lo deja para el final)
  if(p==='me'){if(!acBloqueado()){acMeIr();return;}p='in';}   // sin poder salir del diálogo (acceso obligatorio), su panel
  if(p==='in'&&codPedido()){$('#ac-in-mail').value=codPedido();p='codigo';}   // con un código ya pedido, el segundo paso
  if(p==='codigo')$('#ac-cod-correo').textContent=$('#ac-in-mail').value;
  acMsg('');for(const el of document.querySelectorAll('#acctmodal [data-pane]'))el.hidden=el.dataset.pane!==p;
  $('#ac-h').textContent=T({in:'Entrar',codigo:'Entrar',name:'Tu nombre de usuario',me:'Tu cuenta',apis:'Claves de APIs'}[p]);
  if(p==='apis'&&campNoCrea()){acPane(SB_USER?'me':'in');return;}   // cuenta de jugador: sin claves de APIs
  if(p==='apis')acApisPintar();
  const f=document.querySelector(`#acctmodal [data-pane="${p}"] input`);if(f){if(laOn())laFoco();else setTimeout(()=>f.focus(),30);}
  renderAcct();
}
/* ---- claves de APIs de sonido (Cuenta → APIs): las guarda la app de escritorio, nunca la página ---- */
function acApisHTML(){
  const S=window.__AppShell&&window.__AppShell.sonidosWeb;
  if(!S||campNoCrea())return '';   // la web no tiene claves de APIs de sonido (son de la app) y las cuentas de jugador tampoco (solo la cuenta de DM): ni sección ni aviso
  return Object.keys(MS_WEB_N).map(p=>{
    const hay=!!MS.web.claves[p];
    return '<div class="acapi"><h4>'+esc(MS_WEB_N[p])+' <span class="pcsub">'+esc(p==='freesound'?T('sonidos sueltos (lluvia, taberna…)'):T('música con licencia CC'))+'</span></h4>'
      +'<p class="pcsub" role="status" style="margin:0">'+(hay?'✓ '+esc(T('Clave guardada')):esc(T('Sin clave')))+' · <a class="noi18n" href="'+MS_WEB_PEDIR[p]+'" target="_blank" rel="noopener noreferrer">'+esc(T('Conseguir una clave'))+'</a></p>'
      +'<div class="inline"><input type="password" data-apik="'+p+'" maxlength="80" autocomplete="off" spellcheck="false" aria-label="'+esc(T('Clave de')+' '+MS_WEB_N[p])+'" placeholder="'+esc(hay?'••••••••':T('Pega aquí la clave'))+'">'
      +'<button type="button" class="btn sm" data-act="acapisave" data-p="'+p+'">'+esc(T('Guardar'))+'</button>'
      +(hay?'<button type="button" class="btn sm danger" data-act="acapidel" data-p="'+p+'">'+esc(T('Borrar'))+'</button>':'')+'</div></div>';
  }).join('');
}
async function acApisPintar(){await msWebEstado();const c=$('#ac-apis-body');if(c)c.innerHTML=acApisHTML();}
async function acApiGuardar(p,valor){
  const S=window.__AppShell&&window.__AppShell.sonidosWeb;if(!S||campNoCrea()||!MS_WEB_N[p])return;
  const ok=await S.guardarClave(p,valor);
  acMsg(ok?(valor?T('Clave guardada en este equipo'):T('Clave borrada')):T('La clave no es válida'));
  await acApisPintar();
}
function acOpen(p){if(LA.abre){LA.pend=p||'me';return;}   // el libro se está abriendo: se abre al terminar
  if((p||(SB_USER?'me':'in'))==='me'&&!acBloqueado()){acMeIr();return;}   // la cuenta iniciada: su página del libro Mesa del máster
  if(acBloqueado())laMonta();else laDesmonta();
  $('#acctmodal').hidden=false;syncModalOpen();acPane(p||(SB_USER?'me':'in'));
  {const b=$('#ac-apis-btn');if(b)b.hidden=!(window.__AppShell&&window.__AppShell.sonidosWeb)||campNoCrea();}   // las claves de APIs son de la cuenta de DM: la de jugador no las ve
}
/* El acceso se pide la primera vez en cada equipo (después la sesión queda guardada). Los datos viven en la cuenta: sin conexión no se entra. */
const acBloqueado=()=>document.documentElement.classList.contains('gate-web')&&!SB_USER;
/* ---- Entrar con el correo y un código, sin contraseña ----
   acPideCodigo() manda el código al correo escrito en el panel «in» (solo si ya tiene cuenta: las crea el máster) y pasa al panel «codigo», donde la llave
   lo comprueba (laEntra). El correo se recuerda en el dispositivo hasta entrar, elegir otro o caducar el código: en el móvil, ir a mirar el correo puede
   recargar la app, y así vuelve a pedir el código en vez de empezar de nuevo (pedir otro anula el que se acaba de leer). */
const COD_KEY='hdm-codigo-pedido',COD_CADUCA=36e5;
function codPedido(){try{const c=JSON.parse(Store.native.get(COD_KEY)||'null');return c&&typeof c.correo==='string'&&Date.now()-c.t<COD_CADUCA?c.correo:'';}catch{return '';}}
const codRecuerda=correo=>{try{Store.native.set(COD_KEY,correo?JSON.stringify({correo,t:Date.now()}):'');}catch{}};   // '' = olvidarlo
/* sin respuesta en 20 s, como sin conexión */
function acRed(p){let tm=0;return Promise.race([p,new Promise((_,ko)=>{tm=setTimeout(()=>ko(new Error('network: el servidor no responde')),20000);})]).finally(()=>clearTimeout(tm));}
async function acPideCodigo(){
  const mail=$('#ac-in-mail'),correo=mail.value.trim().toLowerCase(),paso=document.querySelector('#acctmodal form:not([hidden])');
  if(!mail.checkValidity()){acMsg('Escribe un correo válido');mail.focus();return;}
  if(!SB){acSinRed();return;}   // supabase-js no llegó a cargar: sin conexión no se entra
  acMsg('Enviando el código…',true);
  let error;try{({error}=await acRed(SB.auth.signInWithOtp({email:correo,options:{shouldCreateUser:false}})));}catch(e){error=e;}
  if(LA.ocupado||paso.hidden)return;   // mientras tanto se ha girado la llave o se ha ido a «Cambiar correo»
  const espera=(/after (\d+) seconds/.exec(error&&error.message||'')||[])[1];   // la cuenta deja un minuto entre un código y el siguiente: el que se mandó sigue valiendo
  if(error&&!espera){acMsg(acErr(error));paso.querySelector('input').focus();return;}
  const otro=paso.dataset.pane==='codigo',cod=$('#ac-cod');
  mail.value=correo;codRecuerda(correo);acPane('codigo');
  if(espera)acMsg('Te acabamos de mandar uno. Para pedir otro, espera '+espera+' segundos.',true);
  else{cod.value='';if(otro)acMsg('Te hemos mandado otro código',true);}
  cod.focus({preventScroll:true});   // en el acto: así, en el móvil, no se cierra el teclado que ya estaba abierto
}
/* El máster da de alta a un jugador con su correo (función de Supabase «crear-jugador», que solo acepta a un DM): entrará con el código que le llegue ahí.
   Devuelve {usuario,user_id} y, si la cuenta se creó pero no entró en la campaña, {aviso} con el motivo (la cuenta vale igual). */
async function jugCrearCuenta(usuario,email,campanaRid){
  if(!SB||!SB_USER)throw new Error(T('Entra con tu cuenta'));
  if(campanaRid){   // la campaña vinculada tiene que existir en la cuenta y ser de quien está conectado; si no, se explica o se revincula en vez de fallar con «no es suya»
    const {data:cm}=await SB.from('campanas').select('id,master_id').eq('id',campanaRid).maybeSingle();
    if(!cm){   // el id guardado ya no existe en la cuenta (se borró o se recreó): se vuelve a vincular esta campaña a la cuenta actual
      const C=Store.campaigns,lid=C.active(),nom=C.activeName();C.setRemote(lid,null);SC.l=Sincro.vacio();SC.since=null;SC.rech={};
      const {data:mias}=await SB.from('campanas').select('id,nombre').eq('master_id',SB_USER.id);
      const igual=(mias||[]).find(x=>String(x.nombre).replace(/·+$/,'')===String(nom).trim());   // si ya hay una campaña suya con ese nombre, se enlaza a ella en vez de crear otra
      if(igual){C.setRemote(lid,igual.id);scSave();}else await scVincular(lid);
      campanaRid=C.remote(lid);if(!campanaRid)throw new Error(T('No se ha podido vincular la campaña con la cuenta'));
      toast(T('La campaña ya no existía en la cuenta: se ha vuelto a vincular'),5000);
    }else if(cm.master_id!==SB_USER.id)throw new Error(T('Esta campaña pertenece a otra cuenta. Entra con la cuenta que la creó o crea una campaña nueva desde esta'));
  }
  const {data,error}=await SB.functions.invoke('crear-jugador',{body:{usuario,email,campana_id:campanaRid||undefined}});
  if(error){let m=error.message;try{const j=await error.context.json();if(j&&j.error)m=j.error;}catch{}throw new Error(m);}
  jugDmCarga();   // la cuenta nueva ya cuenta como jugador suyo: se le puede entregar un personaje aunque no esté en ninguna campaña
  return data;
}
/* Intro de la pantalla de acceso: el d20 se dibuja, se rellena y deja paso al formulario. Siempre se ve entera (no se puede saltar); con «reducir movimiento» se enseña ya dibujada, sin animar. */
function introPlay(){
  const el=document.getElementById('intro');if(!el||!el.hidden)return;
  el.hidden=false;try{el.querySelectorAll('animateMotion').forEach(m=>m.beginElement());}catch{}   // el dado sale de A con la intro
  const d=$('#acctmodal');if(laOn())d.classList.add('la-tras-intro');   // el libro llega cuando se va el d20
  const fin=()=>{clearTimeout(t);el.removeEventListener('animationend',fin2);el.hidden=true;laIntroFin();
    setTimeout(()=>d.classList.remove('la-tras-intro'),1200);};   // cuando el libro ya ha llegado (quitarla antes lo haría saltar)
  const fin2=e=>{if(e.animationName==='introOut')fin();};
  const t=setTimeout(fin,4400);   // por si el navegador no avisa del fin de la animación
  el.addEventListener('animationend',fin2);
}
/* supabase-js no ha llegado a cargar (sin red al abrir): el libro de acceso solo enseña el aviso y «Reintentar», que recarga la página */
function acSinRed(){const b=$('#ac-sinred');if(b)b.hidden=false;acMsg('');}
function acClose(){if(LA.abre||acBloqueado())return;laDesmonta();$('#acctmodal').hidden=true;syncModalOpen();}   // a media apertura del libro, lo cierra laAbre al terminar
/* ---- Acceso obligatorio: el libro cerrado con llave (prototipos/acceso-libro-con-llave.html) ----
   Con html.gate-web y sin sesión, laMonta() mete la .mbox (paneles, campos y #ac-msg) en la hoja de la tapa y laDesmonta() la devuelve.
   La llave (#la-llave) llega con el código y envía el panel «codigo»: entra en la cerradura mientras se comprueba; si vale, gira, la tapa se abre,
   saluda y el libro se acerca y se desvanece sobre la app, que ya carga debajo. Si no, tintinea y vuelve a su sitio. */
const laOn=()=>$('#acctmodal').classList.contains('la-on');
const laRaiz=()=>$('#libro-acceso');
/* quieto: el sistema pide menos movimiento o «Efectos» está apagado (grMovOn); entonces ni giros ni zoom (.la-quieto) y pausas cortas */
const laReduce=()=>typeof grMovOn==='function'?!grMovOn():!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const laT=(ms,min=80)=>new Promise(r=>setTimeout(r,laReduce()?Math.min(ms,min):ms));
const laPausa=ms=>new Promise(r=>setTimeout(r,ms));
function laMonta(){
  const d=$('#acctmodal');d.classList.toggle('la-quieto',laReduce());
  if(laOn())return;
  d.classList.remove('la-tras-intro');$('#la-hueco').append(d.querySelector('.mbox'));d.classList.add('la-on');
  laTecladoInicia();
}
function laReinicia(){
  const r=laRaiz();r.dataset.tapa='cerrada';r.dataset.llave='reposo';delete r.dataset.vista;delete r.dataset.traba;delete r.dataset.espera;$('#la-pie').textContent='Abriendo el libro…';r.style.removeProperty('--dx');r.style.removeProperty('--dy');
  $('#la-frente').inert=false;$('#la-llave').disabled=false;$('#acctmodal [data-pane="codigo"]').removeAttribute('aria-busy');$('#la-estado').textContent='';laTecladoLimpia();
}
function laDesmonta(){
  if(!laOn())return;const d=$('#acctmodal');
  d.append(d.querySelector('.mbox'));d.classList.remove('la-on','la-tras-intro','la-quieto');document.documentElement.classList.remove('cargando');laReinicia();
}
/* foco al campo (el correo o el código) cuando el libro se ve (tras la intro); solo con ratón: en el móvil no se abre el teclado solo */
function laFoco(){setTimeout(()=>{
  if(!laOn()||$('#acctmodal').hidden||!(window.matchMedia&&matchMedia('(pointer: fine)').matches))return;
  const it=$('#intro');if(it&&!it.hidden){LA.foco=true;return;}
  const c=document.querySelector('#acctmodal form:not([hidden]) input');if(c)c.focus({preventScroll:true});},30);}
function laIntroFin(){if(LA.foco){LA.foco=false;laFoco();}}
/* Teclado en pantalla (móvil): sale encima de la página y se come media pantalla. Mientras está abierto, el libro mide solo lo que queda a la vista
   (visualViewport: --la-vv-top, --la-vv-h y --la-alto, que el CSS usa para el tamaño del libro) y se desplaza hasta el campo con foco y su botón. Sin
   teclado (o con el viewport que ya se encoge, interactive-widget=resizes-content) no hace nada. Solo el acceso: el resto de la app no se toca. */
function laTecladoMide(){
  const r=laRaiz(),v=window.visualViewport;if(!r||!v)return;
  const abre=laOn()&&v.scale<=1.01&&innerHeight-v.height>120;   // más de 120 px menos de alto = teclado (un pellizco de zoom no cuenta)
  if(abre){
    r.dataset.teclado='';r.style.setProperty('--la-vv-top',Math.round(v.offsetTop)+'px');r.style.setProperty('--la-vv-h',Math.round(v.height)+'px');r.style.setProperty('--la-alto',Math.round(v.height)+'px');
  }else laTecladoLimpia();
  if(abre&&!LA_TECLADO.on)laTecladoVe();   // acaba de salir: el campo con foco no puede quedar debajo
  LA_TECLADO.on=abre;
}
function laTecladoLimpia(){
  const r=laRaiz();if(!r)return;
  delete r.dataset.teclado;for(const p of ['--la-vv-top','--la-vv-h','--la-alto'])r.style.removeProperty(p);LA_TECLADO.on=false;
}
function laTecladoVe(){   // con el libro ya a la medida (un instante después: el diseño se asienta): el campo con foco y, debajo, «Enviar código» o la llave a la vista
  setTimeout(()=>{
    const r=laRaiz(),f=document.activeElement;if(!r||!laOn()||!LA_TECLADO.on)return;
    if(f&&f!==document.body&&r.contains(f)&&f.matches('input'))f.scrollIntoView({block:'nearest'});
    const k=[...r.querySelectorAll('form button:not([type=button])')].find(b=>b.offsetParent);if(k)k.scrollIntoView({block:'nearest'});
  },60);
}
function laTecladoInicia(){
  const v=window.visualViewport;if(!v||LA_TECLADO.listo)return;LA_TECLADO.listo=true;
  v.addEventListener('resize',laTecladoMide);v.addEventListener('scroll',()=>{if(LA_TECLADO.on)laTecladoMide();});
  document.addEventListener('focusin',e=>{if(laOn()&&e.target.closest&&e.target.closest('#libro-acceso'))setTimeout(()=>{laTecladoMide();laTecladoVe();},300);});   // el teclado tarda un poco en salir
}
/* sonido sintético (sin archivos): la llave entra, el cerrojo gira, tintinea si no abre y la tapa cruje. Calla con «Efectos» apagado (PREFS.efectos). */
const LA_SON=(()=>{
  let ctx=null;
  const audio=()=>{if(typeof PREFS!=='undefined'&&PREFS.efectos===false)return null;try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume();return ctx;}catch{return null;}};
  function ruido(c,dur,f0,f1,vol,delay=0){
    const n=c.sampleRate*dur|0,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
    const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime+delay;
    s.buffer=b;f.type='bandpass';f.frequency.setValueAtTime(f0,t);f.frequency.linearRampToValueAtTime(f1,t+dur);g.gain.value=vol;
    s.connect(f).connect(g).connect(c.destination);s.start(t);
  }
  function ping(c,hz,dur,vol,delay=0){
    const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+delay;
    o.type='triangle';o.frequency.setValueAtTime(hz,t);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g).connect(c.destination);o.start(t);o.stop(t+dur+.02);
  }
  const son=f=>()=>{const c=audio();if(c)try{f(c);}catch{}};
  return {
    mete:son(c=>{ruido(c,.3,1500,3400,.16);ping(c,2300,.09,.05,.3);}),
    gira:son(c=>{ruido(c,.12,900,400,.14);ping(c,1300,.07,.07,.02);ping(c,1000,.09,.06,.32);ruido(c,.05,2500,2500,.12,.32);}),
    traba:son(c=>{for(let i=0;i<3;i++){ruido(c,.05,2200,1500,.12,i*.17);ping(c,760-i*60,.06,.05,i*.17);}}),
    abre:son(c=>{const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.type='sawtooth';o.frequency.setValueAtTime(70,t);o.frequency.linearRampToValueAtTime(125,t+1.2);
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.035,t+.25);g.gain.linearRampToValueAtTime(.0001,t+1.3);o.connect(g).connect(c.destination);o.start(t);o.stop(t+1.4);ruido(c,1.1,300,700,.05);}),
  };
})();
/* la llave viaja del reposo a la cerradura: se mide dónde están las dos y entra */
function laGira(){
  const a=$('#la-ancla').getBoundingClientRect(),o=$('#la-ojo').getBoundingClientRect(),r=laRaiz();   // primero se mide; los avisos, después
  LA.ocupado=true;LA.abre=true;$('#acctmodal').classList.toggle('la-quieto',laReduce());
  $('#acctmodal [data-pane="codigo"]').setAttribute('aria-busy','true');$('#la-llave').disabled=true;
  r.style.setProperty('--dx',(o.left-a.left)+'px');r.style.setProperty('--dy',(o.top-a.top)+'px');
  r.dataset.llave='dentro';LA_SON.mete();
}
/* si algo inesperado corta la secuencia, el libro no se queda bloqueado: se cierra con llave y vuelve a pedir el código */
function laRescate(e){LA.abre=LA.ocupado=false;LA.pend=LA.msg=LA.listo=null;if(laOn())laReinicia();acMsg(acErr(e));}
async function laEntra(){
  if(LA.ocupado)return;
  const cod=$('#ac-cod'),token=cod.value.replace(/\D/g,'');   // vale pegado con espacios o con texto alrededor
  if(!token){acMsg('Escribe el código que te ha llegado');cod.focus();return;}
  if(!SB){acSinRed();return;}
  acMsg('');
  try{
    laGira();LA.listo=WEB_NUBE?laListo():null;   // en la web, la app no se enseña hasta que acSignedIn baja los datos (ver laEsperaDatos)
    const pausa=laT(850);let error;
    try{({error}=await acRed(SB.auth.verifyOtp({email:$('#ac-in-mail').value,token,type:'email'})));}catch(e){error=e;}
    await pausa;
    if(error){await laFallo(error);return;}
    cod.value='';codRecuerda('');
    const tarde=await laAbre(()=>SB_NAME||(SB_USER&&SB_USER.user_metadata&&SB_USER.user_metadata.usuario));
    if(tarde)toast('Tus datos están tardando en llegar: la mesa se abre y se irán cargando cuando responda la cuenta.',7000);else toast(T('Has entrado'));
  }catch(e){laRescate(e);}
}
/* la llave no abre: tintinea, el cierre tiembla, vuelve a su sitio y se pide otra vez el código */
async function laFallo(err){
  const r=laRaiz();LA.abre=false;LA.pend=LA.msg=LA.listo=null;
  r.dataset.traba='1';LA_SON.traba();await laT(650);delete r.dataset.traba;
  const pane=$('#acctmodal [data-pane="codigo"]');
  if(!pane.hidden)acMsg(acErr(err));   // si mientras tanto se fue a «Cambiar correo», el aviso no va ahí
  r.dataset.llave='reposo';await laT(750);
  $('#la-llave').disabled=false;pane.removeAttribute('aria-busy');LA.ocupado=false;
  if(!pane.hidden){const c=$('#ac-cod');c.focus();c.select();}   // seleccionado: se corrige una cifra o se pega otro encima
}
/* la llave gira, la tapa se abre, la primera página saluda y el libro se acerca y se desvanece. Al final siempre se desmonta y se cierra.
   LA.fin es la promesa en curso: acSignedIn la espera antes de recargar la página para no cortar la animación. */
function laAbre(nombre){const p=laAbre0(nombre);LA.fin=p;p.finally(()=>{if(LA.fin===p)LA.fin=null;});return p;}
/* Web: el aviso de acSignedIn. laEntra lo crea al girar la llave; acSignedIn lo marca al empezar (empezado) y lo cumple al acabar, con o sin
   error, diciendo si va a recargar la página (hecho, recarga). Así el libro no destapa la app vacía ni la enseña justo antes de recargar. */
function laListo(){let ok;const l={empezado:false,hecho:false,recarga:false};l.p=new Promise(r=>{ok=r;});l.fin=rec=>{l.hecho=true;l.recarga=!!rec;ok(l.recarga);};return l;}
const LA_TOPE=15000;   // si la cuenta no responde, la mesa se abre igual a los 15 s (con aviso): un fallo de red no deja la pantalla fija
/* el libro abierto espera a que bajen los datos de la cuenta; devuelve true si acSignedIn va a recargar la página (entonces la app no se enseña)
   y 'tope' si la cuenta no ha respondido a tiempo (laEntra lo avisa) */
async function laEsperaDatos(r){
  const l=LA.listo;LA.listo=null;
  if(!l||!SB_USER||!(l.empezado||l.hecho))return false;   // sin acSignedIn en marcha no hay nada que esperar
  if(!l.hecho){
    r.dataset.espera='1';$('#la-pie').textContent='Cargando tus datos…';$('#la-estado').textContent='Cargando tus datos.';
    let tm=0;const tope=new Promise(ok=>{tm=setTimeout(()=>ok('tope'),LA_TOPE);});
    const v=await Promise.race([l.p,tope]);clearTimeout(tm);
    if(v==='tope')return 'tope';
  }
  return l.recarga;
}
async function laAbre0(nombre){
  const r=laRaiz(),limite=Date.now()+1000;let recarga=false,tarde=false;
  try{
    $('#la-estado').textContent='Llave aceptada. Abriendo el libro.';
    r.dataset.llave='girada';LA_SON.gira();
    await laT(750);
    while(!nombre()&&Date.now()<limite)await laPausa(100);   // el nombre de usuario llega con la cuenta: se espera un poco (también sin movimiento)
    $('#la-nombre').textContent=$('#la-nombre2').textContent=nombre()||'viajero';
    $('#la-frente').inert=true;r.dataset.tapa='abierta';LA_SON.abre();   // la tapa ya no se puede tocar ni enfocar
    await laT(2200,900);   // sin movimiento también se deja leer el saludo
    const e=await laEsperaDatos(r);tarde=e==='tope';
    if(e===true){recarga=true;return;}   // va a recargar: el libro se queda abierto y la app sin enseñar hasta que la página se reinicia
    delete r.dataset.espera;
    r.dataset.vista='app';document.documentElement.classList.remove('cargando');   // se acerca a la página y se desvanece con la mesa: debajo está la app
    await laT(900,340);
  }catch{}
  finally{
    if(recarga)return;   // acSignedIn recarga en cuanto acaba esta promesa (LA.fin): no se desmonta nada
    for(let i=0;i<30&&acBloqueado();i++)await laPausa(100);   // la sesión la confirma onAuthStateChange
    LA.abre=LA.ocupado=false;
    const pend=LA.pend,msg=LA.msg;LA.pend=LA.msg=null;
    if(acBloqueado()){laReinicia();acMsg('No se ha podido abrir el libro');}   // sin sesión no se entra: el libro vuelve a cerrarse
    else{
      laDesmonta();acClose();
      if(pend){acOpen(pend);if(msg)acMsg(msg[0],msg[1]);}   // lo que se pidió a media apertura (elegir usuario…)
    }
  }
  return tarde;   // true: se abrió por el tope, sin los datos de la cuenta
}
const SB_STORED=()=>{try{return !!Store.native.get('sb-'+SB_REF+'-auth-token');}catch(e){return false;}};   // supabase-js guarda la sesión en el localStorage del navegador
function renderAcct(){
  const b=$('#acct-btn');b.hidden=!SB;
  const vv=SB_USER&&Store.campaigns.vista();   // «ver como jugador»: en la cuenta de abajo sale el jugador al que se mira, no el máster
  b.innerHTML=ic(vv?'eye':'user')+' '+(SB_USER?esc(vv?(vv.n||T('Jugador')):SB_NAME||T('Mi cuenta')):T('Entrar'));
  b.title=vv?T('Viendo como')+' '+(vv.n||T('un jugador'))+' · '+T('Tu cuenta')+': '+(SB_NAME||''):'';
  $('#ac-user').textContent=SB_NAME||'—';
  {$('#ac-via').textContent=!SB_USER?'':(SB_USER.email||'');}
}
const acStatus=t=>{$('#ac-sync').textContent=t;};
async function sbInit(){
  document.documentElement.classList.add('gate-web');   // acceso obligatorio (web y escritorio): solo entra quien tiene cuenta
  /* En la web (y el escritorio), js/entrada.js ya cargó supabase-js y creó EL cliente (window.__SB) antes de cargar la interfaz: aquí se reutiliza.
     Nunca dos clientes: dos GoTrueClient compiten al refrescar el token. Sin entrada (http de desarrollo y tests) o si no llegó a crearlo, se hace aquí. */
  if(!window.supabase)try{await new Promise((ok,ko)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js';s.integrity='sha384-2zrRDgDHSYB/GN3nFW3fsZXoxEhKIr3N2h63Tc6DEOB9JJdFIu8xMJT2Cph/gBil';s.crossOrigin='anonymous';s.onload=ok;s.onerror=ko;document.head.append(s);});}catch{loadDone(true);setTimeout(()=>{acOpen('in');acSinRed();},0);return;}   // sin internet no se entra: aviso y «Reintentar», sin abrir la app
  window.__ORIGEN=window.__ORIGEN||('t'+Date.now().toString(36)+Math.random().toString(36).slice(2,10));   // id de esta pestaña (cabecera x-hdm-origen, ver js/entrada.js y marcas.js)
  SB=window.__SB||window.supabase.createClient(SB_URL,SB_KEY,{auth:{flowType:'pkce',detectSessionInUrl:true},global:{headers:{'x-hdm-origen':window.__ORIGEN}}});
  if(new URLSearchParams(location.search).has('error_description')){const m=new URLSearchParams(location.search).get('error_description');history.replaceState(null,'',location.pathname+location.hash);toast('No se ha podido entrar: '+m);}
  renderAcct();if(location.hash==='#mesa-master/modulos'){renderMods();loadCatalog();}
  SB.auth.onAuthStateChange((ev,session)=>{
    const u=session?.user||null,was=SB_USER?.id;SB_USER=u;document.documentElement.classList.toggle('con-sesion',!!u);
    if(!u){loadDone(acBloqueado());SB_NAME='';renderAcct();if(acBloqueado()){setTimeout(()=>{acOpen('in');introPlay();},0);}if(location.hash==='#mesa-master/modulos')renderMods();return;}
    if(laOn()&&!LA.abre)setTimeout(()=>{if(laOn()&&!LA.abre){laDesmonta();acClose();}},0);   // la sesión entró por otro lado (otra pestaña) con el libro quieto: se quita
    if(u.id!==was&&acEntradaNueva()){setTimeout(acSignedIn,0);return;}   // web: se entra ahora (se abrió sin sesión): acSignedIn solo recarga y la entrada baja la cuenta en la carga siguiente
    if(u.id!==was){SB_DM=null;JUG_DM.l=[];AR_TAREAS.dm=dmCarga();setTimeout(acSignedIn,0);MDB.listo=false;AR_TAREAS.mdb=new Promise(ok=>setTimeout(()=>{mdbBajar().then(ok,ok);},0));}   // fuera del callback, como pide supabase-js; las promesas, para que el arranque las espere
  });
  acEscritorio();
}
/* ---------- sincronización de la campaña activa (por elemento: notas, encuentros y jugadores) ----------
   Se funde con la cuenta (ver Sincro): lo no tocado aquí sigue a la cuenta y, si se tocó el mismo elemento en dos sitios, gana el último que guarda. */
const SCKEY='camp-sync-v1';
var SC={l:Sincro.vacio(),since:null,base:false,busy:false,msg:'',cargada:false,veto:new Set(),rech:{},grandes:new Set(),diaMezcla:new Set(),avisoVeto:{},fallo:false};   // veto: claves que la base de datos no deja escribir (D4: 42501, disparador o fila que no se ve); rech: clave → pasadas seguidas con rechazo por versión (solo para avisar, no veta); grandes: claves que no caben en la cuenta (no cuentan como pendientes); fallo: la última pasada no pudo subirlo todo (aviso «No guardado», js/cuenta/marcas.js)
/* Un solo aviso por sesión Y POR MOTIVO (SC.avisoVeto[clase]: repetido, diario, ficha, permiso genérico): un aviso «repetido» no silencia un veto de permisos posterior.
   motivo 'repetido': no fue un permiso (esos se distinguen al escribir: scEscribir, spEscribir y pjsEscribir releen la fila tras 0 filas),
   sino la carrera por versión con otro dispositivo pasada tras pasada; no se veta, se sigue intentando */
function scAvisoVeto(k,motivo){
  const clase=motivo==='repetido'?'repetido':k.startsWith('dia:')?'diario':k.startsWith('p:')?'ficha':'permiso';
  const A=SC.avisoVeto&&typeof SC.avisoVeto==='object'?SC.avisoVeto:(SC.avisoVeto={});
  if(A[clase])return;A[clase]=true;
  toast(motivo==='repetido'?'Un cambio se ha rechazado varias veces seguidas porque la cuenta cambia a la vez en otro dispositivo; se sigue intentando y, mientras, se queda en este dispositivo.'
    :k.startsWith('dia:')?'Tu diario no se ha podido subir a la cuenta: el máster tiene que asignarte este personaje en Grupo. Se queda guardado en este dispositivo.'
    :k.startsWith('p:')?'La cuenta no deja guardar los cambios de esta ficha (permisos); se quedan en este dispositivo.'
    :'Hay un cambio que la cuenta no te deja guardar (permisos); se queda en este dispositivo.',7000);
}
/* Rechazos por versión (otro dispositivo se adelantó): no son un permiso y nunca vetan. Una clave de cualquier tipo que se rechaza dos veces en una pasada
   (aparte) se deja para la pasada siguiente, ya releída; tras RECH_MAX pasadas seguidas así se avisa una vez (scAvisoVeto 'repetido') y se sigue intentando
   en cada pasada, sin abandonar lo de aquí (gana el último que guarda, y un veto dejaría mandar a la cuenta y perder el cambio). Lo que no es carrera (la
   política no deja escribir, la fila no existe o no se ve) lo separa el propio escribir y sí veta o repone la fila. E = SC o PJS (rech) */
const RECH_MAX=3;
function scRechazos(E,aparte){
  const n={};
  for(const k of aparte){n[k]=(E.rech[k]||0)+1;if(n[k]>=RECH_MAX)scAvisoVeto(k,'repetido');}
  E.rech=n;
}
/* Algo no cabe en la cuenta (Sincro.MAX_VALOR): no se sube, no cuenta como pendiente (marcas.js) y se avisa una vez por clave y sesión */
const GRANDES_AVISADAS=new Set();
function scAvisoGrande(k,nombre){
  if(GRANDES_AVISADAS.has(k))return;GRANDES_AVISADAS.add(k);
  toast('Algo es demasiado grande o supera un límite para guardarse en la cuenta: '+(nombre||k)+'. Se queda solo en este dispositivo hasta que lo reduzcas.',9000);
}
/* «Gana el último que guarda»: lo que se acaba de subir pisó una versión distinta hecha desde otro dispositivo (Sincro.fusionar → pisadas, ya confirmadas por
   la cuenta). Un solo aviso por pasada (nombres agrupados, sin repetir) y, como mucho, uno cada 60 s para no saturar en ráfagas. Quien llama excluye el
   modo 'login' (la primera bajada al entrar no es un conflicto del usuario) y los diarios dia: (se funden) */
const PISADAS_ESPERA=60000;let pisadasT=0;
function scAvisoPisadas(nombres){
  const n=[...new Set((nombres||[]).filter(Boolean))];if(!n.length)return;
  const t=Date.now();if(t-pisadasT<PISADAS_ESPERA)return;pisadasT=t;
  toast('Has guardado sobre un cambio hecho desde otro dispositivo: '+(n.length>4?n.slice(0,4).join(', ')+' y '+(n.length-4)+' más':n.join(', '))+'.',9000);
}
/* Nombre legible de una clave de la campaña para ese aviso (sin jerga: nunca la clave tal cual) */
const SC_PIS_NOM=[['nota:','notas de la campaña'],['pub:','lo publicado para los jugadores'],['pubj:','lo reservado a cada jugador'],['enc:','encuentros de la campaña'],['pj:','jugadores de la campaña'],['grp:','grupos de la campaña'],['dmn:','notas del máster'],['anm:','anotaciones de los mapas'],['cfg:permisos','permisos de los jugadores'],['cfg:reloj','reloj de la campaña'],['hb:','reglas de la casa'],['dia:','diario de un personaje']];
const scNomPisada=k=>{const x=SC_PIS_NOM.find(([p])=>k.startsWith(p));return x?x[1]:'datos de la campaña';};
/* Una vez por campaña y pestaña: el jugador está en una campaña cerrada (solo lectura). Lo suyo no se sube (ver scRun) */
function scAvisoSoloLectura(){
  const C=Store.campaigns,a=C.active();if(SC.avisoSolo===a)return;SC.avisoSolo=a;
  toast(T(C.tipo(a)==='oneshot'?'Este one-shot ha terminado: puedes leerlo todo, pero ya no se guarda nada nuevo en la cuenta.':'Esta campaña está cerrada: puedes leerla, pero ya no se guarda nada nuevo en la cuenta.'),7000);
}
/* Tipo y estado de una campaña en la cuenta (sin oneshot.sql en Supabase, la consulta falla y no se toca nada): lo guarda y avisa si cambió */
async function scInfoRemota(id,rid){
  try{const {data,error}=await SB.from('campanas').select('tipo,estado').eq('id',rid).maybeSingle();if(error||!data)return null;
    if(Store.campaigns.setInfo(id,{tipo:data.tipo,estado:data.estado}))campInfoCambio(id);return data;}catch{return null;}
}
/* SC.rech a cero al cargar: los rechazos seguidos contados eran de otra campaña o de otra cuenta (como PJS.rech en pjsCargar) */
function scLoad(){SC.cargada=true;SC.rech={};try{const o=JSON.parse(Store.get(SCKEY)||'null');if(o){SC.l=Sincro.norm(o.l);SC.since=null;SC.base=true;}}catch{}   // la cuenta manda: se relee todo una vez
  for(const k of Object.keys(SC.l.items))if(k.startsWith('fch:'))delete SC.l.items[k];}   // las fichas ya no van por la campaña (tabla personajes): lo que quedara se olvida sin borrarlo de la cuenta
function scSave(){try{Store.set(SCKEY,JSON.stringify({l:SC.l,since:SC.since}));}catch{}}
const scClone=v=>JSON.parse(JSON.stringify(v));
/* La Crónica: con qué se publica un evento (límite anti-spoiler = fin del mundo de la última sesión jugada y publicada, y qué sesiones y escenas
   ya son visibles). Sale SOLO de lo que scPub publica de cada sesión. Se calcula de nuevo en cada scSnapshot: al publicar o retirar una sesión,
   los «pub:» de los eventos cambian solos (y un evento que deja de verse se borra de la cuenta) */
const scPubCtx=L=>CronicaDatos.contexto((Array.isArray(L)?L:[]).filter(i=>i&&i.tipo==='sesion'&&!String(i.id).startsWith('pub_')).map(s=>{const p=scPub(s);return p?{id:s.id,...p}:null;}).filter(Boolean));
/* Los jugadores de un grupo que están en otro lugar (scPub, nota de grupo con «Mostrar a los jugadores…»): su nombre y el lugar, y solo si los jugadores lo conocen
   (uno oculto no se nombra, ni siquiera como «Lugar desconocido»). Sin identificadores de miembro ni de cuenta. */
function scAparte(c){
  const ps=grpPersonas().filter(p=>p.g===c.grupo),r=[];
  for(const e of Array.isArray(c.aparte)?c.aparte:[]){const p=ps.find(x=>x.m===e.m);if(!p||!e.l)continue;const l=Notas.lugarPublico(CP,e.l);if(l===Notas.LUGAR_X||r.some(x=>x.n===p.n))continue;r.push({n:p.n,l});}
  return r;
}
/* Lo que el jugador puede ver de una sesión que es solo del máster: el resumen y las escenas marcadas como visibles. Nada más sale de su dispositivo.
   ctx (opcional, solo eventos): el de scPubCtx; sin él se calcula con la campaña cargada */
function scPub(i,ctx){
  if(i.visibilidad!=='dm')return null;
  const c=i.campos,pu=String(c.publico||'').trim();
  if(i.tipo==='evento')return CronicaDatos.pubEvento(i,ctx&&typeof ctx==='object'?ctx:scPubCtx(CP));   // nunca «notas»; lo futuro, solo anunciado
  if(i.tipo==='sesion'){
    /* Las próximas sesiones (con fecha) y la que está en curso se enseñan sin más que el nombre, la fecha y la hora: ni plan ni escenas. */
    if(c.estado==='en curso'||c.estado==='en pausa'||(c.estado==='planeada'&&c.fecha&&c.fecha>=cpToday()))return {nombre:i.nombre,fecha:c.fecha||'',...(c.hora?{hora:c.hora,zona:c.zona||''}:{}),estado:c.estado,publico:'',escenas:[]};
    if(c.estado!=='jugada')return null;   // los jugadores solo ven el resumen cuando la sesión ha terminado
    const es=(c.escenas||[]).filter(e=>e.pub&&e.t&&!e.cb).map(e=>({t:e.t,tipo:e.tipo||'',r:e.r||'',lugar:Notas.lugarPublico(CP,e.lugar),ok:!!e.ok}));   // un lugar que los jugadores no conocen sale como «Lugar desconocido»
    const todos=CronicaDatos.analizar(pu).publico;   // lo de todos: los bloques «:::para …» salen como una marca; su texto viaja aparte (scReservadas)
    if(!es.length&&!todos)return null;
    return {nombre:i.nombre,fecha:c.fecha||'',estado:c.estado||'planeada',publico:todos,escenas:es,fm:c.fm||null,fmFin:c.fmFin||null};   // fm/fmFin: fecha del mundo (La Crónica), solo de lo jugado
  }
  const rp=(Array.isArray(c.relaciones)?c.relaciones:[]).filter(r=>r&&r.p===true&&r.con&&String(r.con).trim()).map(r=>({t:r.t||'',con:r.con,p:true}));   // propiedades de relación marcadas «Jugadores»; el resto no sale
  const base={tipo:i.tipo,nombre:i.nombre,publico:pu,img:i.img||null,tok:i.tok||null,...(rp.length?{relaciones:rp}:{})};
  /* PNJ: sale con «Lo que ven los jugadores» o con «Mostrar en La Crónica»; además de la foto y el nombre, solo su estado actual y si acompaña.
     Nada más de la ficha (texto, rol, qué quiere, secreto, actitud, aspecto, lugar, estadísticas, equipo…) */
  if(i.tipo==='npc'){if(!pu&&!c.vercron)return null;return {...base,estado:Notas.PNJ_EST.includes(c.estado)?c.estado:'',acompana:!!c.acompana,vercron:!!c.vercron};}
  if(i.tipo==='lugar'){const m=c.vermapa&&i.mapa;if(!pu&&!m&&!c.conocido)return null;const pa=Notas.lugarPadreConocido(CP,i);return {...base,clase:c.clase||'',...(pa?{padre:pa.nombre}:{}),...(c.principal?{principal:true}:{}),mapa:m?i.mapa:null,pines:m?Notas.pinesConocidos(CP,i):[]};}   // las chinchetas de lugares ocultos no viajan: su nombre ya los delataría
  if(i.tipo==='tienda'){const v=c.verinv&&(c.inventario||[]).length;if(!pu&&!v)return null;return {...base,inventario:v?c.inventario:[],oro:v?(c.oro||''):'',descuento:v&&cpDescActivo(c)?c.descuento:''};}
  if(i.tipo==='puzzle'){const ps=(c.pistas||[]).filter(p=>p.ok&&p.t).map(p=>p.t),ra=pzNorm(c.respuesta),jug=!!c.jugable&&!!ra;if(!pu&&!ps.length&&!jug)return null;return {...base,estado:c.estado||'pendiente',pistas:ps,jugable:jug,hash:jug?pzHash(ra,i.id):''};}
  if(i.tipo==='mision'){if(!pu&&!c.verobj)return null;return {...base,verobj:!!c.verobj,estado:c.verobj?c.estado:'',objetivos:c.verobj?(c.objetivos||[]):[]};}
  /* Grupo: con «Mostrar a los jugadores…» sale dónde está, qué hace, cómo viaja y su inventario común (el destino, solo viajando); con solo la descripción, nada de eso. Nunca el texto (notas del máster) */
  if(i.tipo==='grupo'){const v=!!c.ver;if(!pu&&!v)return null;return {...base,grupo:c.grupo||'',estado:v?c.estado:'',lugar:v?Notas.lugarPublico(CP,c.lugar):'',destino:v&&c.estado==='viajando'?Notas.lugarPublico(CP,c.destino):'',transporte:v?c.transporte:'',...(v&&(c.transportes||[]).length?{transportes:c.transportes}:{}),inventario:v?(c.inventario||[]):[],aparte:v?scAparte(c):[]};}
  return null;
}
/* Fragmentos reservados del resumen (CronicaDatos.analizar/repartir). A quién se puede nombrar en «:::para …»: los jugadores con cuenta del grupo de
   jugadores (el nombre de su tarjeta, su usuario o el de su personaje). Sin cuenta no hay a quién entregarle nada, así que no salen */
function scReservables(){
  const r=[],vistos=new Set();
  for(const g of GRP)if(g&&g.tipo==='jugadores')for(const m of (g.miembros||[]))if(m&&m.k==='jugador'&&m.uid&&!vistos.has(m.uid)){
    vistos.add(m.uid);const p=PARTY.find(x=>x.id===m.ref),f=m.pj?PJC.find(x=>x.id===m.pj):null;
    r.push({uid:m.uid,n:m.n||(p&&p.n)||m.usuario||'Jugador',nombres:[m.n,p&&p.n,m.usuario,f&&f.nombre].filter(Boolean)});
  }
  return r;
}
/* Lo que sube el máster por jugador de una sesión jugada: {uid:{n:texto}}. Cada una va a su fila «pubj:<sesión>:<uid>», que solo lee esa cuenta */
function scReservadas(i){
  if(!i||i.tipo!=='sesion'||i.visibilidad!=='dm'||!i.campos||i.campos.estado!=='jugada')return {};
  return CronicaDatos.repartir(String(i.campos.publico||''),scReservables()).filas;
}
/* Lo mismo que scPub pero con los fragmentos reservados puestos, cada uno marcado con quién lo ve: solo para las vistas del máster (vista previa, Crónica).
   Nunca se publica: lo que viaja es scPub */
function scPubVista(i,ctx){
  const p=scPub(i,ctx);if(!p||!i||i.tipo!=='sesion'||!p.publico)return p;
  return {...p,publico:CronicaDatos.vistaMaster(String(i.campos.publico||''),scReservables())};
}
/* Lo reservado para esta cuenta de una sesión, de las filas «pubj:<sesión>:<uid>» que le ha entregado la cuenta: {n:{t,etiqueta}} */
function scMisReservadas(ses){
  const o={},pre='pubj:'+ses+':';
  for(const [k,it] of Object.entries((SC.l&&SC.l.items)||{}))if(k.startsWith(pre)&&!it.del&&it.valor&&typeof it.valor.r==='object'&&it.valor.r)
    for(const [n,t] of Object.entries(it.valor.r))if(typeof t==='string'&&t.trim())o[n]={t,etiqueta:'Solo para ti'};
  return o;
}
/* La respuesta nunca viaja: solo una huella con sal. Es una protección ligera (basta para una mesa de amigos, no para alguien decidido). */
const pzNorm=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
function pzHash(t,sal){let h1=0xdeadbeef^0,h2=0x41c6ce57^0;const x=String(sal)+'|'+t;for(let i=0;i<x.length;i++){const c=x.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677);}h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return (4294967296*(2097151&h2)+(h1>>>0)).toString(36);}
function scPubNota(id,v){
  const tp=Notas.TIPOS.some(x=>x[0]===v.tipo)||Notas.OCULTOS.includes(v.tipo)?v.tipo:'sesion';   // los tipos sin pestaña (evento) no se degradan a sesión
  if(tp==='evento')return Notas.norm(CronicaDatos.copiaEvento(id,v));
  if(tp==='sesion')return Notas.norm({id:'pub_'+id,tipo:'sesion',nombre:v.nombre,texto:CronicaDatos.componer(v.publico,scMisReservadas(id)),visibilidad:'jugadores',campos:{fecha:v.fecha,hora:v.hora,zona:v.zona,estado:v.estado,fm:v.fm,fmFin:v.fmFin,escenas:(Array.isArray(v.escenas)?v.escenas:[]).map(e=>({t:e.t,tipo:e.tipo,lugar:e.lugar,ok:e.ok,r:e.r||e.d||'',pub:true}))}});
  return Notas.norm({id:'pub_'+id,tipo:tp,nombre:v.nombre,texto:v.publico,visibilidad:'jugadores',img:v.img||null,tok:v.tok||undefined,mapa:v.mapa||undefined,campos:{pistas:(v.pistas||[]).map(t=>({t,ok:true})),jugable:!!v.jugable,hash:v.hash,clase:v.clase,padre:v.padre,principal:!!v.principal,pines:v.pines,inventario:v.inventario,oro:v.oro,descuento:v.descuento,estado:v.estado,objetivos:v.objetivos,verobj:!!v.verobj,acompana:!!v.acompana,vercron:!!v.vercron,grupo:v.grupo,lugar:v.lugar,destino:v.destino,transporte:v.transporte,transportes:v.transportes,aparte:v.aparte,relaciones:Array.isArray(v.relaciones)?v.relaciones:undefined}});
}
/* La Crónica: lo PÚBLICO de la campaña, ya montado para el libro (forma en CronicaDatos.libro). El jugador lo saca de sus copias «pub_<id>»;
   el máster (vista previa) de scPub de cada nota, o sea, lo mismo que vería un jugador. Nunca pasa CP en crudo */
function scCronica(){
  if(!cpLoaded){cpLoad();_set_cpLoaded(true);}
  const hoy=cpToday();
  if(Store.campaigns.rol()==='jugador')return CronicaDatos.libro(CronicaDatos.desdeCopias(CP),{hoy});
  const ctx=scPubCtx(CP),pubs=[];
  for(const i of CP){if(i.id.startsWith('pub_'))continue;const p=scPubVista(i,ctx);if(p)pubs.push({...p,id:i.id,ini:i.tipo==='sesion'?+i.campos.inicio||0:0});}   // ini: numerar como el diario
  return CronicaDatos.libro(pubs,{hoy});
}
function scSnapshot(){
  if(!cpLoaded){cpLoad();_set_cpLoaded(true);}cpFlush();
  if(!pjCargado)pjLoad();grpSync();   // antes de las notas: grpSync crea la de cada grupo que aún no la tiene
  const m={},ctx=scPubCtx(CP);   // ctx: una vez para todos los eventos
  for(const i of CP){
    if(i.id.startsWith('pub_')){const o=SC.l&&SC.l.items['pub:'+i.id.slice(4)];if(o&&!o.del&&o.valor)m['pub:'+i.id.slice(4)]=o.valor;continue;}   // copia de solo lectura de lo que el máster enseña
    const il=cpSinVacias(i);m['nota:'+i.id]=il;const pb=scPub(il,ctx);if(pb)m['pub:'+i.id]=pb;   // D6: sin las filas vacías
    if(pb&&i.tipo==='sesion'&&Store.campaigns.rol()!=='jugador')for(const [u,r] of Object.entries(scReservadas(il)))m['pubj:'+i.id+':'+u]={r};}   // los fragmentos reservados: una fila por jugador
  for(const p of PRESETS)if(p&&p.id&&!p.ex)m['enc:'+p.id]=p;
  for(const p of PARTY)if(p&&p.id&&!p.ex)m['pj:'+p.id]=p;
  /* Las fichas de los personajes ya no van por la campaña: viven en la tabla personajes (js/personajes/personajes-sync.js), sin las notas del
     máster (f.dm). Esas notas siguen aquí, en «dmn:<id>», una clave que los jugadores no pueden leer (solo el máster). */
  const soyDM=Store.campaigns.rol()!=='jugador';
  if(soyDM)for(const f of PJC)if(f&&f.id&&f.dm&&f.dm.length)m['dmn:'+f.id]={dm:f.dm};
  /* Anotaciones del máster sobre los mapas: una fila «anm:<lugar>» por mapa, aparte de la nota del lugar (que viaja entera a los jugadores si se comparte). La política de lectura de los
     jugadores (supabase/personajes.sql y reservados-cronica.sql) solo les deja pj:, pub:, hb:, cfg:permisos, cfg:reloj, nota:, grp:, dia: y pubj: suyos, y «anm:» no está: no la leen.
     Aquí tampoco la emite un dispositivo con rol de jugador (anLista da {} si esJug) */
  if(soyDM)for(const [id,a] of Object.entries(anLista()))m['anm:'+id]={a};
  /* diario de cada personaje de campaña. D4: el jugador solo el suyo (lo que acepta es_dueno_diario); con lápidas aunque se quede sin entradas */
  for(const f of PJC)if(f&&f.id&&(soyDM||diaEsDueno(f))){const d=diaLoad()[f.id];if(d&&(d.cap.length||(d.del&&d.del.length)))m['dia:'+f.id]=d;}
  for(const g of GRP)if(g&&g.id)m['grp:'+g.id]=g;                 // grupos (jugadores, aliados, rivales…)
  try{const c=Store.get(PJCFG);if(c){const o=JSON.parse(c);if(o&&typeof o==='object')m['cfg:permisos']=o;}}catch{}
  if(Store.campaigns.rol()!=='jugador'&&relLoad())m['cfg:reloj']=relLoad();   // el reloj lo mueve el máster; los jugadores lo leen   // qué puede tocar cada jugador
  if(Store.campaigns.rol()==='jugador'){for(const [k,it] of Object.entries((SC.l&&SC.l.items)||{}))if((k.startsWith('hb:')||k.startsWith('pubj:')||k==='pub:tiradas')&&!it.del&&it.valor)m[k]=it.valor;}   // copia de solo lectura de las reglas homebrew del máster, de sus tiradas públicas y de lo que se le reserva a este jugador
  else for(const x of [...modsMios()].reverse().flatMap(q=>q.reglas||[]))if(x&&x.n&&hbOn(x.n))m[hbSlug(x.n)]={n:x.n,cat:x.cat||'Homebrew',tag:x.tag||'',d:String(x.d||''),ref:x.ref!==false};   // las activas en esta campaña
  /* tiradas públicas del máster: salen de su historial personal (las que marcó como públicas, las últimas 100). No se emite nada mientras este dispositivo no haya bajado
     y fundido el historial de la cuenta en esta sesión (SP.bajada): un bloque local desfasado publicaría una lista vieja. Tampoco con nada de esta campaña en el historial.
     Sin emitir, scDetect no toca «pub:tiradas» (no la borra por ausencia): se conserva lo ya publicado. El jugador la recibe de solo lectura (arriba) */
  if(soyDM&&SP.bajada)try{const p=Tiradas.publicas(JSON.parse(Store.root.get(SYNC_KEYS.tiradas)||'null'),Store.campaigns.remote(Store.campaigns.active()));if(p)m['pub:tiradas']=p;}catch{}
  for(const k of Object.keys(m))if(!Sincro.CLAVE.test(k))delete m[k];
  return m;
}
/* Marca como editado lo que difiere de la referencia (canon: mismo contenido, da igual el orden de las claves) y como borrado lo que ya no está en memoria.
   Devuelve las claves que no caben en la cuenta (editar las rechaza: siguen con su valor anterior, sin marcar) */
function scDetect(){
  const snap=scSnapshot(),now=Date.now(),grandes=new Set();let l=SC.l;
  for(const [k,v] of Object.entries(snap)){const it=l.items[k],val=scClone(v);
    if(!it||it.del||canon(it.valor)!==canon(val)){const r=Sincro.editar(l,k,val,now);if(r.ok)l=r.l;else if(r.error==='demasiado_grande')grandes.add(k);}}
  for(const k of Object.keys(l.items))if(!(k in snap)&&!l.items[k].del&&k!=='pub:tiradas'&&!(k.startsWith('dia:')&&l.items[k].bv>0))l=Sincro.borrar(l,k,now).l;   // D4: un diario que ya está en la cuenta no se borra porque aquí no haya copia. Un borrado así no pisa lo que otro dispositivo editó (Sincro.fusionar)
  SC.l=l;return grandes;
}
/* El jugador rehace la copia «pub_<sesión>» con lo reservado para él (scMisReservadas); si la sesión aún no ha llegado, no hace nada */
function scRecompon(ses,put){
  const p=SC.l&&SC.l.items['pub:'+ses];if(!p||p.del||!p.valor||typeof p.valor!=='object')return false;
  const n=scPubNota(ses,p.valor);if(!n)return false;put(CP,n);return true;
}
function scApply(r){
  SC.diaMezcla=new Set();   // D4: diarios fundidos con cambios de aquí aún sin subir
  let nCP=false,nE=false,nP=false,nF=false,nG=false,nC=false,nH=false;
  const notasDM=[];   // notas del máster que bajan de otro dispositivo suyo (clave «dmn:»); se ponen en su ficha al acabar
  let nAN=false;      // anotaciones de los mapas que llegan de otro dispositivo del máster (clave «anm:»); un jugador las ignora, aunque le llegara la fila
  const put=(arr,x)=>{const i=arr.findIndex(y=>y.id===x.id);if(i>=0)arr[i]=x;else arr.push(x);};
  const quita=(arr,id)=>{const i=arr.findIndex(y=>y.id===id);if(i>=0){arr.splice(i,1);return true;}return false;};
  const parte=k=>[k.slice(0,k.indexOf(':')),k.slice(k.indexOf(':')+1)];
  Store.sinAviso(()=>{   // poner lo bajado no es una edición: sin avisos de cambio (no se vuelve a programar la subida). El diario que crea diaSesAlLlegar, más abajo, sí avisa
  for(const k of r.bajados){const it=SC.l.items[k];if(!it)continue;const [tp,id]=parte(k);
    if(tp==='nota'){const n=Notas.norm(it.valor);if(n){put(CP,n);nCP=true;}}
    else if(tp==='pub'&&id==='tiradas'&&it.valor&&typeof it.valor==='object'){if(Store.campaigns.rol()==='jugador')tiradaPubPon(it.valor);}   // las tiradas públicas del máster no son una nota: van al historial del jugador
    else if(tp==='pub'&&it.valor&&typeof it.valor==='object'){if(Store.campaigns.rol()==='jugador'){const n=scPubNota(id,it.valor);if(n){put(CP,n);nCP=true;}}}
    else if(tp==='pubj'&&it.valor&&typeof it.valor==='object'){if(Store.campaigns.rol()==='jugador'&&scRecompon(id.split(':')[0],put))nCP=true;}   // lo reservado a este jugador: se rehace el texto de la sesión con ello
    else if(tp==='enc'&&it.valor&&Array.isArray(it.valor.items)){put(PRESETS,{...scClone(it.valor),id});nE=true;}
    else if(tp==='pj'&&it.valor&&typeof it.valor==='object'){put(PARTY,{...scClone(it.valor),id});nP=true;}
    else if(tp==='dmn'&&it.valor&&typeof it.valor==='object'){if(Store.campaigns.rol()!=='jugador')notasDM.push([id,it.valor]);}
    else if(tp==='anm'&&it.valor&&typeof it.valor==='object'){if(Store.campaigns.rol()!=='jugador'&&anDesdeNube(id,it.valor.a))nAN=true;}
    else if(tp==='dia'&&it.valor&&typeof it.valor==='object'){diaLoad();   // D4: se funde con lo de aquí (nunca se pisa); si queda algo propio por subir, no se toma por referencia
      const nube=diaNorm(it.valor),m=DIA[id]?diaFundeNube(id,DIA[id],nube):nube;DIA[id]=m;diaSave(true);if(!Sincro.igual(m,nube))SC.diaMezcla.add(k);nF=true;
      try{if(curView()==='diario'&&GD.id===id&&!gdT&&!$('#view-diario').contains(document.activeElement))gdPinta();}catch{}}   // el libro abierto, sin escribir en él: se repinta
    else if(tp==='grp'&&it.valor&&typeof it.valor==='object'){const g=Grupos.normLista([{...scClone(it.valor),id}])[0];if(g){const l=GRP.slice();put(l,g);_set_GRP(l);nG=true;}}
    else if(tp==='hb'&&it.valor&&typeof it.valor==='object'){if(Store.campaigns.rol()==='jugador'){const l=hbcLoad(),n=String(it.valor.n||'').slice(0,120),x={id:k,n,cat:String(it.valor.cat||'Homebrew').slice(0,60),tag:String(it.valor.tag||'').slice(0,60),d:String(it.valor.d||'').slice(0,20000),ref:it.valor.ref!==false},i=l.findIndex(y=>y.id===k);if(n){if(i>=0)l[i]=x;else l.push(x);hbcSave(l);nH=true;}}}
    else if(tp==='cfg'&&id==='reloj'&&it.valor&&typeof it.valor==='object'){_set_REL(Harptos.norm(it.valor));try{Store.set(RELKEY,JSON.stringify(REL));}catch{}relRender();}
    else if(tp==='cfg'&&id==='permisos'&&it.valor&&typeof it.valor==='object'){try{Store.set(PJCFG,JSON.stringify(it.valor));nC=true;}catch{}}}
  for(const k of r.borrados){const [tp,id]=parte(k);
    if(tp==='hb'&&Store.campaigns.rol()==='jugador'){const l=hbcLoad().filter(y=>y.id!==k);if(l.length!==hbcLoad().length){hbcSave(l);nH=true;}}
    else if(tp==='pub'&&id==='tiradas'){if(Store.campaigns.rol()==='jugador')tiradaPubPon(null);}
    else if(tp==='pubj'){if(Store.campaigns.rol()==='jugador'&&scRecompon(id.split(':')[0],put))nCP=true;}   // el máster retiró un fragmento reservado
    else if(tp==='nota')nCP=quita(CP,id)||nCP;else if(tp==='pub')nCP=quita(CP,'pub_'+id)||nCP;else if(tp==='enc')nE=quita(PRESETS,id)||nE;else if(tp==='pj')nP=quita(PARTY,id)||nP;
    else if(tp==='grp'){const l=GRP.slice();if(quita(l,id)){_set_GRP(l);nG=true;}}
    else if(tp==='dmn'&&Store.campaigns.rol()!=='jugador'){const f=PJC.find(y=>y.id===id);if(f&&f.dm&&f.dm.length){f.dm=[];nF=true;}}   // otro dispositivo vació las notas
    else if(tp==='anm'&&Store.campaigns.rol()!=='jugador'){if(anDesdeNube(id,[]))nAN=true;}}   // otro dispositivo quitó todas las anotaciones de ese mapa (o el lugar)
  if(notasDM.length){if(!pjCargado)pjLoad();for(const [id,v] of notasDM){const f=PJC.find(y=>y.id===id);if(!f)continue;const n=Ficha.norm({...f,dm:Array.isArray(v.dm)?v.dm:[]});if(n){n.dm=n.dm.slice(0,300);put(PJC,n);nF=true;}}}
  if(nCP){_set_cpDirty(false);try{Store.set(CPKEY,Notas.guardar(CP));}catch{}}
  if(nP||nF)SC.veto.clear();   // D4: llegaron fichas o jugadores: puede que ahora sí deje escribir
  if(nE)savePresets();if(nP)saveParty();if(nF)cambiosPuerta().aplicar({yaPuesto:true,origen:'campana',efectos:['arreglo','persistir','mesa']});if(nG)grpSave();
  });
  const snap=scSnapshot();for(const k of r.bajados)if(snap[k]&&SC.l.items[k]&&!SC.diaMezcla.has(k))SC.l.items[k].valor=scClone(snap[k]);   // lo que quedó en local es la referencia: no cuenta como edición
  if(nCP){try{crAlLlegar();}catch{}}   // La Crónica abierta se rehace con lo que llega, en la misma página
  if(nCP||nAN)try{mapaAlLlegar();}catch{}
  if(nCP)try{diaSesAlLlegar();}catch{}   // D3: después de fijar la referencia, para que lo que cree el diario sí cuente como edición del jugador
  if(nC){refreshMods();render();renderHome();if(location.hash==='#mesa-master/modulos')renderMods();}   // la página Módulos del libro Mesa del máster (antes #view-modulos)
  if(nH){if(!$('#view-referencia').hidden)gkRepinta('referencia');if(!$('#view-homebrew').hidden)gkRepinta('homebrew');renderHome();}
  if(nCP||nE||nP||nF||nG||nC){
    if(nP||nF)grpSync();
    try{pjAvisos();}catch{}
    if(!$('#view-campana').hidden)renderCampana();if(!$('#view-encuentros').hidden)epRender();if(!$('#view-jugadores').hidden)renderParty();if(!$('#view-personajes').hidden)pjRender();renderEnc();
    if(nE&&!nC)render();   // tanda 2: un combate sin terminar que llega de otro dispositivo pone «Retomar» en el mapa vacío
  }
  if(nCP||nF)fondoAviso();   // notas o fichas de otro dispositivo (el reloj avisa desde relRender)
}
async function scEscribir(cid,u){
  const fila={valor:u.borrado?null:u.valor,borrado:!!u.borrado};
  if(u.base===0){
    const {data,error}=await SB.from('datos_campana').insert({campana_id:cid,clave:u.clave,...fila}).select('version').single();
    if(error){const x=scErr(error);if(x)return x;if(error.code==='23505')return {ok:false};throw error;}
    return {ok:true,version:data.version};
  }
  const {data,error}=await SB.from('datos_campana').update(fila).eq('campana_id',cid).eq('clave',u.clave).eq('version',u.base).select('version');
  if(error){const x=scErr(error);if(x)return x;throw error;}
  if(data&&data.length)return {ok:true,version:data[0].version};
  /* 0 filas sin error: puede ser que otro dispositivo se adelantara (la versión cambió) o que la política (RLS) filtrara el UPDATE (no deja verla o escribirla), o que la
     fila ya no exista. Se relee la fila: sin ella → falta (se repone: baja a base 0 y se inserta); con la misma versión que se conocía → no fue una carrera, es un permiso
     (rls); con otra → carrera (el rechazo de siempre). Si la relectura falla, también carrera: se reintenta. */
  try{const {data:f,error:e2}=await SB.from('datos_campana').select('version').eq('campana_id',cid).eq('clave',u.clave).maybeSingle();
    if(!e2){if(!f)return {ok:false,falta:true};if(f.version===u.base)return {ok:false,rls:true};}}catch{}
  return {ok:false};
}
/* P0001 = un «raise exception» de un disparador de supabase/*.sql. Un único criterio para las tres capas (campaña, personajes y datos personales), mirando lo que
   lanzan de verdad: (a) un LÍMITE de cantidad («Has llegado al límite de 300 datos por campaña» en campanas.sql, «…3000 elementos…» en sincro.sql, «…200 personajes
   por jugador» en personajes.sql) → no cabe en la cuenta: grande (aparte, sin vetar, sin contar como pendiente y con el aviso de scAvisoGrande); (b) una regla de
   permisos o de estado (personajes.sql: «Solo el dueño o el máster…», «La campaña está cerrada…», «El personaje ya está en otra campaña…») → trig: se veta y se
   avisa con el texto de permisos (scAvisoVeto). datos_usuario no tiene disparadores que lancen P0001 (solo el check 23514): ahí no ocurre, y si ocurriera
   (b) iría también a «aparte» (spRun). Un límite se reconoce por la palabra «límite» del mensaje: todos los límites de los .sql la llevan */
const scDisparador=e=>/l[ií]mite/i.test(String(e&&e.message||''))?{ok:false,grande:true}:{ok:false,trig:true};
/* Errores de la base que no son una carrera: 42501 (la política no deja escribir) → rls; P0001 (un disparador, ver scDisparador) → grande o trig; 23514 (check:
   tamaño de la fila, que la base mide en bytes del jsonb) → grande. Ninguno debe cortar la pasada entera */
const scErr=e=>e&&e.code==='42501'?{ok:false,rls:true}:e&&e.code==='P0001'?scDisparador(e):e&&e.code==='23514'?{ok:false,grande:true}:null;
/* ---------- módulos de la casa por DM (tabla modulos_dm, supabase/modulos-dm.sql) ----------
   De lo que un DM tiene activado en su cuenta, sus jugadores (los que creó él, jugadores_dm, y los de sus campañas) solo ven los módulos
   que él marca «Lo ven los jugadores» (modJugG; por defecto, solo el Manual del Jugador). Lo demás sube entero como 'dm': no sale de su cuenta. El DM lo sube troceado (menos de 1,4 MB por trozo) y separado por nivel:
   · 'publico' (p.…): lo que un jugador puede ver de los módulos oficiales: los tipos de MC_TIPOS (sin objetos mágicos) y las criaturas
     REDUCIDAS (mdmReducida: nombre, nombre en inglés, tipo, tamaño, token y página; nada de estadísticas, acciones, CA, PG ni VD).
   · 'dm' (d.…): todo lo demás: criaturas completas, objetos mágicos, tablas y los módulos que no son oficiales (homebrew).
   El jugador solo puede leer lo público (lo decide la base de datos); lo guarda en IndexedDB (clave «moddm|<dm>», por trozo y con su
   hora, para bajar solo lo que cambia) y mcCompartidos() lo suma a lo suyo en el compendio, los conjuros y el creador de fichas.
   Sustituye al canal anterior por campaña (claves «modc.…» de datos_campana), que el jugador nunca pudo leer. */
const MC_TIPOS=['conjuros','objetos','clases','rasgos','especies','dotes','trasfondos','reglas'];   // lo público de un módulo oficial, además de las criaturas reducidas
const MDM_PUB=[...MC_TIPOS,'criaturas'];
const mcSlug=id=>String(id).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,30)||'m';
const mcHash=t=>{let h=5381;for(let i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))|0;return t.length+':'+h;};
const mdmReducida=c=>{const r={n:String(c.n||'')};for(const f of ['en','ty','sz','pg','tok'])if(c[f]!=null&&c[f]!=='')r[f]=c[f];return r;};   // lo único de una criatura que sale de la cuenta del DM para sus jugadores
const mdmOficial=md=>OFFICIAL_BYO.some(o=>o.id===md.ref||o.id===md.id);
var MDM={t:null,ocupado:false,repite:false,bajando:false,avisado:false,aviso2:false,ver:0,cache:null};
/* Las entradas «moddm|…» de TOKC (que también guarda todos los tokens e ilustraciones): se recorre TOKC solo cuando cambia, no en cada
   llamada. Cambia al bajar (mdmBajar sube MDM.ver) o al cargar o extraer imágenes (cambia TOKC.size: tokBoot, tokExtraer). */
function mdmEntradas(){
  const firma=MDM.ver+'|'+TOKC.size;
  if(!MDM.cache||MDM.cache.firma!==firma){const l=[];for(const [k,v] of TOKC)if(k.startsWith('moddm|')&&v&&typeof v==='object')l.push(v);MDM.cache={firma,l};}
  return MDM.cache.l;
}
/* Módulos que llegan de los DM de quien está conectado (solo si juega: rol de jugador en la campaña o cuenta sin la marca DM, y con sesión:
   sin ella no se sabe de quién es lo bajado). Los que ya tiene activados él mismo con el mismo id mandan.
   Se deduplica por id del módulo y no por DM+id a propósito: a modulos_dm solo sube como 'publico' lo de los módulos OFICIALES (mdmFilas),
   cuyo id es el del catálogo (mdj, mdm…); un jugador con dos DM que tienen el mismo manual vería cada conjuro, objeto y criatura dos veces
   (y dos criaturas con la misma clave _mk 'mod:<id>:<nombre>'). El mismo id es el mismo libro: basta uno. */
function mcCompartidos(){
  try{
    if(Store.campaigns.vista()||!(esJug()||SB_DM===false))return [];
    const yo=SB_USER&&SB_USER.id;if(!yo)return [];
    const propios=new Set(activeMods().filter(modVeJug).map(m=>m.id)),ya=new Set(),out=[];
    for(const v of mdmEntradas()){
      if(v.u!==yo||v.dm===yo)continue;   // lo bajado con otra cuenta en este dispositivo no vale
      if(!Array.isArray(v.lista))v.lista=mdmLista(v.filas);
      for(const m of v.lista)if(m&&m.id&&!propios.has(m.id)&&!ya.has(m.id)){ya.add(m.id);out.push({...m,_comp:true});}
    }
    return out;
  }catch{return [];}   // al arrancar, antes de que exista lo que usa
}
/* Todas las filas de una consulta, por rangos de 1000 y con orden fijo: PostgREST corta en su máximo (1000 en Supabase) sin avisar.
   Con count:'exact' se sabe si se ha leído todo (completo); si no (se cortó, o cambió entre páginas), quien llama no debe dar nada por borrado. */
async function mdmPaginas(q,max=40){
  const out=[];let total=null;
  for(let p=0;p<max;p++){
    const {data,error,count}=await q().range(out.length,out.length+999);if(error)throw error;
    if(typeof count==='number')total=count;
    const d=data||[];out.push(...d);
    if(!d.length||total!=null&&out.length>=total)break;
  }
  return {filas:out,completo:total!=null&&out.length===total};
}
function mdmLista(filas){
  const por=new Map(),ids=Object.keys(filas||{}).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
  for(const id of ids){const v=filas[id]&&filas[id].v;if(!v||!v.m||!v.m.id||!MDM_PUB.includes(v.t)||!Array.isArray(v.items))continue;
    const md=por.get(v.m.id)||{id:String(v.m.id),n:String(v.m.n||''),ab:String(v.m.ab||''),ref:String(v.m.ref||'')};
    // por si acaso, aquí también: de una criatura solo lo reducido (marcada _cen: se ve censurada) y ningún objeto mágico
    const items=v.t==='criaturas'?v.items.filter(c=>c&&c.n).map(c=>({...mdmReducida(c),_cen:1})):v.t==='objetos'?v.items.filter(x=>x&&x.k!=='magico'):v.items;
    md[v.t]=(md[v.t]||[]).concat(items);por.set(v.m.id,md);}
  return cleanMods([...por.values()]);
}
/* Las filas que el DM quiere en modulos_dm: {id:{nivel,datos:{m,t,items}}}. Las ilustraciones grandes (img) no se suben aquí: ya
   viajan en modulos_usuario; las criaturas llevan su token. */
function mdmFilas(){
  const f={};
  const pon=(nivel,md,t,items)=>{
    if(!items.length)return;
    const m={id:md.id,n:md.n,ab:md.ab||'',ref:md.ref||''},pre=(nivel==='publico'?'p.':'d.')+mdbSlug(md.id)+'.'+t+'.';
    let parte=[],tam=0,i=0;
    const vuelca=()=>{if(parte.length){f[pre+(i++)]={nivel,datos:{m,t,items:parte}};parte=[];tam=0;}};
    for(const x of items){const n=JSON.stringify(x).length;
      if(n>1400000){console.warn('Módulos de la casa: «'+String(x.n).slice(0,80)+'» ('+md.n+') es demasiado grande para compartirlo con tus jugadores; se omite');continue;}   // solo no cabría en ningún trozo: no bloquea a los demás
      if(tam+n>1400000)vuelca();parte.push(x);tam+=n;}
    vuelca();
  };
  const limpio=(md,t,x)=>{const y={...mdbConImg(md,t,x)};delete y.dudas;delete y.img;return y;};
  for(const md of activeModsG()){
    const vis=modJugG(md);   // oficial u homebrew: lo decide el DM; de lo que deja ver, igualmente solo sube como 'publico' lo de MC_TIPOS y las criaturas reducidas
    for(const [t,v] of Object.entries(md)){
      if(!Array.isArray(v)||!/^[a-z]+$/.test(t))continue;
      const items=v.filter(x=>x&&typeof x==='object'&&x.n);if(!items.length)continue;
      if(!vis){pon('dm',md,t,items.map(x=>limpio(md,t,x)));continue;}   // lo que el DM no deja ver a sus jugadores: solo para él
      if(t==='criaturas'){pon('publico',md,t,items.map(x=>mdmReducida(mdbConImg(md,t,x))));pon('dm',md,t,items.map(x=>limpio(md,t,x)));}
      else if(t==='objetos'){pon('publico',md,t,items.filter(x=>x.k!=='magico').map(x=>{const y=limpio(md,t,x);delete y.pag;delete y.uni;return y;}));pon('dm',md,t,items.filter(x=>x.k==='magico').map(x=>limpio(md,t,x)));}
      else pon(MC_TIPOS.includes(t)?'publico':'dm',md,t,items.map(x=>limpio(md,t,x)));   // tablas y cualquier tipo nuevo: solo para el DM
    }
  }
  return f;
}
/* El DM sube sus módulos de la casa: solo con la marca DM, con los módulos de la cuenta ya bajados (MDB.listo: no se borra nada por
   arrancar vacío) y nunca en «ver como jugador». Primero se retira lo que sobra (así no cuenta para el límite de 400 trozos) y luego se
   sube lo que cambia (huella por trozo en este dispositivo). Un trozo rechazado no frena a los demás: se sigue y al final se avisa del primero. */
const mdmPuedeSubir=()=>mdbOn()&&MDB.listo&&SB_DM===true&&!Store.campaigns.vista();
function mdmSubirPronto(){if(!mdmPuedeSubir())return;clearTimeout(MDM.t);MDM.t=setTimeout(()=>{MDM.t=null;mdmSubir().catch(e=>{if(!MDM.avisado){MDM.avisado=true;toast(T('Tus jugadores no reciben tus módulos: falta ejecutar supabase/modulos-dm.sql en Supabase o no hay conexión.')+' '+(e&&e.message||''),9000);}});},4000);}
async function mdmSubir(){
  if(!mdmPuedeSubir())return;
  if(MDM.ocupado){MDM.repite=true;return;}
  MDM.ocupado=true;
  try{
    const yo=SB_USER.id,f=mdmFilas(),hk='mdm-hash-'+yo;let hs={};try{hs=JSON.parse(Store.root.get(hk)||'{}')||{};}catch{}
    // el índice entero, por rangos (si se queda corto, lo que falte se vuelve a subir: no se pierde nada)
    const {filas:ex}=await mdmPaginas(()=>SB.from('modulos_dm').select('id',{count:'exact'}).eq('dm_id',yo).order('id'));
    const hay=new Set(ex.map(r=>r.id));let err1=null;
    const sobran=[...hay].filter(id=>!(id in f));   // solo se borra lo que ya no está en sus módulos
    for(let i=0;i<sobran.length;i+=100){const {error}=await SB.from('modulos_dm').delete().eq('dm_id',yo).in('id',sobran.slice(i,i+100));if(error)err1=err1||error;}
    for(const id of Object.keys(hs))if(!(id in f))delete hs[id];
    try{Store.root.set(hk,JSON.stringify(hs));}catch{}
    for(const [id,v] of Object.entries(f)){
      const h=mcHash(v.nivel+JSON.stringify(v.datos));
      if(hay.has(id)&&hs[id]===h)continue;
      const {error}=await SB.from('modulos_dm').upsert({dm_id:yo,id,nivel:v.nivel,datos:v.datos},{onConflict:'dm_id,id'});
      if(error){err1=err1||error;delete hs[id];continue;}   // ese trozo se reintentará la próxima vez; los demás siguen
      hs[id]=h;try{Store.root.set(hk,JSON.stringify(hs));}catch{}
    }
    try{Store.root.set(hk,JSON.stringify(hs));}catch{}
    if(err1)throw err1;   // mdmSubirPronto avisa (una vez)
  }finally{MDM.ocupado=false;if(MDM.repite){MDM.repite=false;mdmSubirPronto();}}
}
/* Quien juega baja lo público de sus DM (lo filtra la base de datos): primero el índice (id y hora de cada trozo, poca cosa) y luego
   solo los trozos nuevos o cambiados. Al iniciar sesión, al volver a la pestaña y cada minuto. */
async function mdmBajar(){
  if(!mdbOn()||MDM.bajando)return false;
  MDM.bajando=true;
  try{
    const yo=SB_USER.id;
    // sin las filas propias (un DM no se baja lo suyo; sí lo de otro DM en cuya campaña juegue) y por rangos: el índice puede pasar de 1000
    const {filas:ix,completo}=await mdmPaginas(()=>SB.from('modulos_dm').select('dm_id,id,actualizado',{count:'exact'}).eq('nivel','publico').neq('dm_id',yo).order('dm_id').order('id'));
    const por={};for(const r of ix)if(r&&r.dm_id&&r.dm_id!==yo)(por[r.dm_id]||(por[r.dm_id]={}))[r.id]=r.actualizado;
    const borrar=[],poner=[];
    // DM que ya no es suyo, o lo de otra cuenta. Con el índice incompleto no se da por desaparecido ningún DM (sí se tira lo de otra cuenta)
    for(const [k,v] of TOKC)if(k.startsWith('moddm|')&&(!v||v.u!==yo||completo&&!por[k.slice(6)]))borrar.push(k);
    for(const [dm,horas] of Object.entries(por)){
      const k='moddm|'+dm,ant=TOKC.get(k),prev=ant&&ant.u===yo&&ant.filas||{},filas={},cambian=[];
      if(!completo)for(const id in prev)if(!(id in horas))filas[id]=prev[id];   // índice cortado: los trozos que no ha traído se conservan
      for(const [id,a] of Object.entries(horas)){if(prev[id]&&prev[id].a===a)filas[id]=prev[id];else cambian.push(id);}
      if(!cambian.length&&Object.keys(prev).length===Object.keys(filas).length)continue;
      for(let i=0;i<cambian.length;i+=4){   // de pocos en pocos: cada trozo puede pesar más de 1 MB
        const {data,error}=await SB.from('modulos_dm').select('id,datos,actualizado').eq('dm_id',dm).eq('nivel','publico').in('id',cambian.slice(i,i+4));if(error)throw error;
        for(const r of data||[])filas[r.id]={a:r.actualizado,v:r.datos};}
      poner.push([k,{u:yo,dm,filas}]);
    }
    if(!borrar.length&&!poner.length)return false;
    for(const k of borrar)TOKC.delete(k);
    for(const [k,v] of poner)TOKC.set(k,{...v,lista:mdmLista(v.filas)});
    MDM.ver++;   // mcCompartidos vuelve a mirar TOKC
    await Promise.race([tokGuardar(poner),new Promise(r=>setTimeout(r,8000))]);
    if(borrar.length)try{const db=await tokDB();await new Promise(ok=>{const tx=db.transaction('t','readwrite'),st=tx.objectStore('t');for(const k of borrar)st.delete(k);tx.oncomplete=ok;tx.onerror=ok;tx.onabort=ok;});}catch{}
    try{refreshMods();render();refreshCompView();}catch{}
    return true;
  }catch(e){
    if(!MDM.aviso2){MDM.aviso2=true;console.warn('Módulos de tu máster: no se han podido bajar (¿falta supabase/modulos-dm.sql o no hay conexión?)',e&&e.message||e);}
    return false;
  }finally{MDM.bajando=false;}
}
/* Con las marcas en marcha (MARCAS.ok) no se pregunta por intervalo: avisa la marca d:<DM> (js/cuenta/marcas.js). Sin ellas, como siempre */
MDM.vig=setInterval(()=>{if(MARCAS.ok)return;if(!document.hidden)mdmBajar();},60000);
addEventListener('visibilitychange',()=>{if(MARCAS.ok)return;if(!document.hidden)mdmBajar();});
/* ---------- módulos de la cuenta (modulos_usuario) ----------
   Los módulos viven en Supabase y son los mismos en la web y en la app de escritorio: lo que subes o cambias en un sitio llega al otro tal cual
   (fichas, páginas e ilustraciones) y lo que quitas se quita en los dos. Una fila por módulo y por tipo (troceado a ~2 MB), más «cfg» con lo
   activado, el orden y una marca de versión (v) que cada dispositivo vigila para saber cuándo bajar. Solo su dueño las lee o escribe.
   Mientras no se haya bajado la cuenta no se sube nada (no se borra lo ajeno). La copia local sirve solo para arrancar sin conexión. */
var MDB={listo:false,hash:{},t:null,avisado:false,v:0,ocupado:false};
const mdbOn=()=>!!(SB&&SB_USER);
const mdbSlug=id=>mcSlug(id).slice(0,24)+'-'+Math.abs(parseInt(mcHash(String(id)).split(':')[1])||0).toString(36);
const mdbCfg=m=>({on:m.on||{},jug:m.jug||{},orden:m.list.map(x=>x.id)});   // jug: qué módulos ven sus jugadores (modJugG)
const mdbConImg=(md,t,x)=>{   // las ilustraciones viven aparte en este dispositivo: a la cuenta se suben dentro de cada ficha
  if(!x||typeof x!=='object')return x;
  if(t==='criaturas'){if(!x.tok){const g=TOKC.get(tokKey(md,x));if(g)return {...x,tok:g};}}
  else if(IMG_TYPES.includes(t)&&!x.img){const g=TOKC.get(imgKey(md,t,x));if(g)return {...x,img:g};}
  return x;
};
function mdbFilas(){
  const m=mods(),f={cfg:mdbCfg(m)};
  for(const md of m.list){
    const sl=mdbSlug(md.id),meta={},tipos=[];
    for(const [k,v] of Object.entries(md)){if(Array.isArray(v))tipos.push(k);else meta[k]=v;}
    f['m.'+sl+'.meta']={meta};
    for(const t of tipos){
      let parte=[],tam=0,i=0;
      const vuelca=()=>{if(parte.length){f[`m.${sl}.${t}.${i++}`]={t,items:parte};parte=[];tam=0;}};
      for(const x0 of md[t]){const x=mdbConImg(md,t,x0),n=JSON.stringify(x).length;if(tam+n>2000000)vuelca();parte.push(x);tam+=n;}
      vuelca();
    }
  }
  return f;
}
function mdbSubirPronto(){if(!mdbOn()||!MDB.listo)return;clearTimeout(MDB.t);MDB.t=setTimeout(()=>{MDB.t=null;mdbSubir().catch(e=>toast(T('No se han podido guardar los módulos en tu cuenta')+': '+(e&&e.message||e),6000));},1500);mdmSubirPronto();}   // y, si es DM, a sus jugadores (modulos_dm)
async function mdbSubir(){
  if(!mdbOn()||!MDB.listo)return;
  if(MDB.ocupado){MDB.repite=true;return;}   // hay una subida o una bajada en marcha: se repite al acabar para no perder este cambio
  MDB.ocupado=true;
  try{
    const f=mdbFilas(),nuevo={},cambian=[];
    for(const [k,v] of Object.entries(f)){const h=mcHash(JSON.stringify(v));nuevo[k]=h;if(MDB.hash[k]!==h)cambian.push(k);}
    const sobran=Object.keys(MDB.hash).filter(k=>!(k in nuevo));
    if(!cambian.length&&!sobran.length)return;
    for(const k of cambian){if(k==='cfg')continue;
      const {error}=await SB.from('modulos_usuario').upsert({clave:k,valor:f[k]},{onConflict:'user_id,clave'});if(error)throw error;MDB.hash[k]=nuevo[k];}
    if(sobran.length){const {error}=await SB.from('modulos_usuario').delete().in('clave',sobran);if(error)throw error;for(const k of sobran)delete MDB.hash[k];}
    const v=Date.now();   // el último en subirse es cfg: quien vigila ve la marca nueva cuando ya está todo lo demás
    const {error}=await SB.from('modulos_usuario').upsert({clave:'cfg',valor:{...f.cfg,v}},{onConflict:'user_id,clave'});if(error)throw error;
    MDB.hash.cfg=nuevo.cfg;MDB.v=v;
  }finally{MDB.ocupado=false;if(MDB.repite){MDB.repite=false;mdbSubirPronto();}}
}
async function mdbBajar(){
  if(!mdbOn()||MDB.ocupado)return;
  MDB.ocupado=true;
  try{
    const {data,error}=await SB.from('modulos_usuario').select('clave,valor').limit(3000);if(error)throw error;
    const hash={},por={},cfg=data.find(r=>r.clave==='cfg');
    for(const r of data){hash[r.clave]=mcHash(JSON.stringify(r.valor));const p=r.clave.match(/^m\.([^.]+)\.(?:meta|([a-z]+)\.(\d+))$/);if(!p)continue;
      const e=por[p[1]]||(por[p[1]]={meta:null,partes:[]});if(r.valor&&r.valor.meta)e.meta=r.valor.meta;else if(r.valor&&Array.isArray(r.valor.items))e.partes.push([r.valor.t,+p[3],r.valor.items]);}
    let list=[];
    for(const e of Object.values(por)){if(!e.meta||!e.meta.id)continue;const md={...e.meta};
      for(const [t,,items] of e.partes.sort((a,b)=>a[1]-b[1]))md[t]=(md[t]||[]).concat(items);list.push(md);}
    const orden=cfg&&cfg.valor&&Array.isArray(cfg.valor.orden)?cfg.valor.orden:[];
    list.sort((a,b)=>(orden.indexOf(a.id)+1||999)-(orden.indexOf(b.id)+1||999));
    let on=(cfg&&cfg.valor&&cfg.valor.on)||{},subir=false;
    if(!list.length&&!cfg){MDB.hash={};MDB.v=0;MDB.listo=true;if(mods().list.length)mdbSubirPronto();return;}   // cuenta vacía: lo que haya aquí es lo primero
    // la primera vez que este dispositivo se une a la cuenta no se pierde lo suyo: se suma lo que la cuenta no tiene (o tiene más revisado aquí)
    let unido=false;try{unido=Store.root.get('combat-mdb-union-v1')==='1';}catch{}
    if(!unido){
      for(const m of mods().list){const i=list.findIndex(x=>x.id===m.id);if(i<0){list.push({...m});on[m.id]??=true;subir=true;}else if(modPeso(m)>modPeso(list[i])){list[i]={...m};subir=true;}}
      try{Store.root.set('combat-mdb-union-v1','1');}catch{}
    }
    const pend=tokExtraer(list);   // las ilustraciones vienen dentro de las fichas: se guardan en este dispositivo y la ficha queda ligera
    await Promise.race([tokGuardar(pend),new Promise(r=>setTimeout(r,8000))]);   // si el almacén de imágenes se atasca, la sincronización no se queda parada
    const jug=(cfg&&cfg.valor&&cfg.valor.jug)||mods().jug||{};
    Store.sinAviso(()=>Store.root.set(MKEY,JSON.stringify({on,jug,list})));_set_MODS(null);   // lo bajado: sin aviso de cambio
    MDB.hash=hash;MDB.v=(cfg&&cfg.valor&&cfg.valor.v)||0;MDB.listo=true;
    try{const h=mdbFilas();for(const k of Object.keys(h))if(k in hash||k==='cfg')MDB.hash[k]=mcHash(JSON.stringify(h[k]));}catch{}   // lo que se sube se compara con lo que se vería aquí, no con el orden de las claves de la nube
    if(subir){delete MDB.hash.cfg;mdbSubirPronto();}else mdmSubirPronto();   // el DM, con la cuenta ya bajada, pone al día lo que ven sus jugadores
    try{refreshMods();render();refreshCompView();if(location.hash==='#mesa-master/modulos')renderMods();}catch{}
  }catch(e){
    if(!MDB.avisado){MDB.avisado=true;toast(T('No se han podido bajar tus módulos de la cuenta. Falta ejecutar supabase/modulos_usuario.sql en Supabase o no hay conexión.')+' '+(e&&e.message||''),9000);}
  }finally{MDB.ocupado=false;}
}
/* Cada dispositivo mira la marca de versión de la cuenta: si otro dispositivo cambió los módulos, se bajan (salvo que haya algo propio por subir). */
async function mdbVigila(){
  if(!mdbOn()||!MDB.listo||MDB.t||MDB.ocupado)return;
  try{const {data}=await SB.from('modulos_usuario').select('valor').eq('clave','cfg').maybeSingle();
    const v=data&&data.valor&&data.valor.v;if(v&&v!==MDB.v)await mdbBajar();}catch{}
}
/* Con las marcas en marcha (MARCAS.ok) avisa la marca u:<usuario> (js/cuenta/marcas.js); sin ellas, se vigila como siempre */
MDB.vig=setInterval(()=>{if(MARCAS.ok)return;if(!document.hidden)mdbVigila();},20000);
addEventListener('visibilitychange',()=>{if(MARCAS.ok)return;if(!document.hidden)mdbVigila();});
function scEstado(m){SC.msg=m;const e=$('#camp-sc');if(e)e.textContent=m;scVcPinta();}
async function scRun(manual){
  if(SC.busy||!SB||!SB_USER||Store.campaigns.vista())return;   // en «ver como jugador» no se sube ni se baja nada
  const cid=Store.campaigns.remote(Store.campaigns.active());if(!cid){await pjsRun(manual);return;}   // sin campaña de la cuenta, solo los personajes
  if(typeof navigator!=='undefined'&&navigator.onLine===false){scEstado(T('Sin conexión: los cambios se guardan aquí y se subirán al volver'));return;}
  SC.busy=true;if(!SC.cargada)scLoad();
  const res={bajados:0,subidas:0,rechazadas:0},intentos={},aparte=new Set(),act=Store.campaigns.active();   // aparte: claves rechazadas por versión dos veces en esta pasada (se dejan para la siguiente)
  const primera=!SC.base;   // primera pasada de la sesión (ver más abajo)
  const pis=new Set();   // nombres de lo que esta pasada subió sobre un cambio de otro dispositivo (aviso único al final: scAvisoPisadas)
  try{
    /* Primero los personajes (tabla personajes): unir uno a la campaña es lo que deja al jugador leerla y escribir su diario (tiene_pj_en) */
    {const p=await pjsRun(manual,true);res.bajados+=p.bajados;res.subidas+=p.subidas;for(const n of p.pisadas||[])pis.add(n);}   // true: el aviso de pisadas lo da esta pasada, agrupado con el de la campaña
    /* Jugador en una campaña cerrada: solo baja (la base de datos no le deja escribir). Mientras tanto se mira si el máster la reabrió */
    let solo=campSoloLectura(act);
    if(solo){await scInfoRemota(act,cid);solo=campSoloLectura(act);if(solo)scAvisoSoloLectura();}
    /* Primera pasada de la sesión: sin copia local, SC.l está vacío y aún no se ha leído la cuenta. Comparar lo que hay en memoria (p. ej. el grupo «Jugadores» que grpSync
       crea por defecto) con una referencia vacía lo marcaría como edición propia sobre algo que la cuenta ya tiene: aviso falso de «has guardado sobre un cambio de otro
       dispositivo» en cada entrada y, peor, el grupo de la cuenta pisado con uno vacío. Por eso la primera vez solo se baja; las ediciones se detectan en la pasada siguiente */
    const grandes=solo||primera?new Set():scDetect();   // grandes: lo que no cabe en la cuenta (de la detección y de la fusión): se avisa aparte y no cuenta como pendiente
    /* Si se movieron los dos lados, gana lo de aquí (el último que guarda) salvo donde esta cuenta no puede escribir: claves vetadas, campaña cerrada
       (solo se vuelve true más abajo si un rechazo revela el cierre) y, siendo jugador, todo lo que no sea su diario (dia:), que es lo único que la RLS le deja subir.
       Lo mismo vale sin conflicto para lo que un jugador nunca puede escribir (noEscribe): no se intenta subir, así no hay 42501 ni veto engañoso.
       (La RLS también deja al jugador editar las claves con editable_jugador, pero el cliente no las conoce ni las marca nunca: no se tienen en cuenta) */
    const jug=Store.campaigns.rol(act)==='jugador';
    let sinSubir=false;                                   // la última vuelta aún tenía una escritura rechazada: queda pendiente para la pasada siguiente
    let completa=false;                                   // tras un rechazo se vuelve a leer todo: la fila en disputa puede no estar en la lectura incremental
    for(let vuelta=0;vuelta<5;vuelta++){
      let q=SB.from('datos_campana').select('clave,valor,version,actualizado,borrado').eq('campana_id',cid).not('clave','like','modc.%');
      if(SC.since&&!completa)q=q.gt('actualizado',SC.since);
      const {data,error}=await q.order('actualizado',{ascending:true}).limit(1000);
      if(error)throw error;
      const remoto={};let max=SC.since,maxMs=SC.since?Date.parse(SC.since):0;
      for(const r of data){const ms=Date.parse(r.actualizado)||0;if(ms>=maxMs){maxMs=ms;max=r.actualizado;}if(String(r.clave).startsWith('fch:'))continue;   // fichas antiguas de la campaña: ya no se usan (tabla personajes)
        remoto[r.clave]={valor:r.valor,version:r.version,actualizado:ms,borrado:!!r.borrado};}
      const f=Sincro.fusionar(SC.l,remoto,Date.now(),{incremental:(!!SC.since&&!completa)||Store.campaigns.rol(Store.campaigns.active())==='jugador',manual:false,
        fundir:(k,a,b)=>k.startsWith('dia:')?diaFundeNube(k.slice(4),a,b):undefined,   // D4: los diarios se funden por entrada; lo demás, gana el último que guarda
        localGana:k=>!solo&&!SC.veto.has(k)&&(!jug||k.startsWith('dia:')),
        noEscribe:k=>jug&&!k.startsWith('dia:')});
      completa=false;
      SC.l=f.l;SC.since=max;res.bajados+=f.bajados.length+f.borrados.length;res.rechazadas+=f.rechazadas.length;for(const x of f.rechazadas)grandes.add(x.clave);
      scApply(f);
      if(f.bajados.length){   // lo bajado se guarda tal como queda en este dispositivo (ya normalizado): así no se confunde con una edición propia
        try{const snap=scSnapshot();for(const k of f.bajados){const it=SC.l.items[k];if(it&&!it.dirty&&snap[k]!==undefined&&!(SC.diaMezcla&&SC.diaMezcla.has(k)))it.valor=scClone(snap[k]);}}catch{}}
      let rechazo=false,diferida=false;   // diferida: queda una clave que se dejó para la pasada siguiente (también cuenta como «sin subir»)
      for(const u of f.subir){if(solo)break;if(SC.veto.has(u.clave))continue;
        if(aparte.has(u.clave)){diferida=true;continue;}
        const w=await scEscribir(cid,u);if(w.ok){SC.l=Sincro.confirmar(SC.l,{clave:u.clave,version:w.version});res.subidas++;
          if(f.pisadas.includes(u.clave)&&!u.clave.startsWith('dia:'))pis.add(scNomPisada(u.clave));continue;}
        /* un jugador rechazado: puede que el máster haya cerrado la campaña. Si es así, se deja de subir y se avisa de la solo lectura (no del veto) */
        if(w.rls&&Store.campaigns.rol(act)==='jugador'){await scInfoRemota(act,cid);if(campSoloLectura(act)){solo=true;scAvisoSoloLectura();break;}}
        /* D4: la base de datos no deja escribir esta clave (42501 o un disparador: un permiso; también el UPDATE filtrado por la política, que scEscribir distingue
           de una carrera): se deja de intentar en esta sesión, sin cortar lo demás, y se avisa una vez */
        if(w.rls||w.trig){SC.veto.add(u.clave);scAvisoVeto(u.clave);continue;}
        if(w.grande){grandes.add(u.clave);continue;}   // el check de tamaño de la base (en bytes del jsonb): como lo que no cabe, aparte y sin contar como pendiente
        /* la fila ya no existe en la cuenta: se repone (base 0 → insertar) en la vuelta siguiente; un borrado mío ya no tiene nada que borrar */
        if(w.falta){const it=SC.l.items[u.clave];if(it){if(it.del)delete SC.l.items[u.clave];else it.bv=0;}rechazo=true;continue;}
        /* rechazo por versión de cualquier clave (carrera con otro dispositivo): dos veces en la misma pasada y se deja para la siguiente, ya releída; tras varias
           seguidas (scRechazos) solo se avisa, no se veta (como pjsRun) */
        if((intentos[u.clave]=(intentos[u.clave]||0)+1)>=2){aparte.add(u.clave);diferida=true;continue;}
        rechazo=true;}
      scSave();
      sinSubir=rechazo||diferida;
      if(rechazo)completa=true;
      if(!rechazo&&data.length<1000)break;
    }
    SC.base=true;   // ya se ha leído la cuenta: desde aquí lo que difiera de la referencia sí es una edición de esta sesión
    scRechazos(SC,aparte);
    scAvisoPisadas([...pis]);
    SC.grandes=grandes;for(const k of grandes)scAvisoGrande('sc:'+k,scNomPisada(k));   // nombre legible (nunca la clave cruda)
    scSave();
    SC.fallo=sinSubir;
    const hora=new Date().toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'});
    scEstado(sinSubir?T('No se ha podido guardar todo; se reintentará solo'):T(campSoloLectura(act)?'Solo lectura (campaña cerrada) · al día':'Sincronizada')+' '+hora);
    if(manual)toast(T('Sincronizada')+': '+res.subidas+' ↑ · '+res.bajados+' ↓');
    // los módulos de la casa del máster ya no van por la campaña: ver mdmSubir y mdmBajar (modulos_dm)
  }catch(err){SC.fallo=true;scEstado(T('No se ha podido sincronizar')+': '+(err&&err.message||err));scSave();}
  finally{SC.busy=false;}
  if(primera&&SC.base)setTimeout(()=>scRun(false),0);   // lo que se editó mientras tanto (o lo que el arranque añadió) se sube ahora, ya contra lo que dice la cuenta
  return res;
}
async function scVincular(localId){
  if(!SB||!SB_USER)return;
  if(SB_DM===false){toast(T('Solo un DM puede crear campañas en la cuenta'));return;}const C=Store.campaigns,c=C.list().find(x=>x.id===localId);if(!c)return;
  const one=C.tipo(localId)==='oneshot';   // el tipo solo se manda si es un one-shot: así crear campañas sigue funcionando aunque falte oneshot.sql
  const {data,error}=await SB.from('campanas').insert({nombre:c.nombre.padEnd(2,'·'),...(one?{tipo:'oneshot'}:{})}).select('id').single();
  if(error){toast(T('No se ha podido sincronizar')+': '+(one&&/tipo/.test(error.message||'')?T('falta ejecutar supabase/oneshot.sql en Supabase'):error.message));return;}
  C.setRemote(localId,data.id);renderCamps();
  if(localId===C.active()){SC.l=Sincro.vacio();SC.since=null;SC.rech={};SC.base=true;scSave();scRun(true);}else toast(T('Se sincronizará al abrirla'));   // campaña recién creada: la cuenta está vacía, no hay nada que bajar antes de subir
}
/* Campañas de la cuenta que esta persona quitó a propósito de este dispositivo: no se vuelven a traer solas. */
const scSoltadas=()=>{try{const a=JSON.parse(Store.root.get('camp-soltadas-v1')||'[]');return Array.isArray(a)?a.filter(x=>typeof x==='string').slice(-200):[];}catch{return [];}};
const scSoltar=rid=>{if(!rid)return;try{Store.root.set('camp-soltadas-v1',JSON.stringify([...new Set([...scSoltadas(),rid])]));}catch{}};
async function scRemotas(auto){
  const box=$('#camp-remote');if(!box)return;
  const jf=$('#camp-join');if(jf)jf.hidden=!(SB&&SB_USER);
  if(!SB||!SB_USER){box.textContent='';const iv=$('#camp-inv');if(iv)iv.textContent='';return;}
  // con el tipo y el estado de cada una (one-shot, cerrada); sin oneshot.sql en Supabase esas columnas no existen: se piden solo los nombres
  let {data:mi,error}=await SB.from('miembros_campana').select('campana_id,rol,campanas(nombre,tipo,estado)').eq('user_id',SB_USER.id);
  if(error)({data:mi,error}=await SB.from('miembros_campana').select('campana_id,rol,campanas(nombre)').eq('user_id',SB_USER.id));
  if(error||!mi){return;}
  const data=mi.filter(m=>m.campanas).map(m=>({id:m.campana_id,nombre:m.campanas.nombre,rol:m.rol,tipo:m.campanas.tipo,estado:m.campanas.estado})).sort((a,b)=>a.nombre.localeCompare(b.nombre));
  /* tipo y estado al índice local (las que ya están aquí y las que se acaban de traer); si cambia el de alguna, se repinta lo que lo enseña */
  const scInfo=()=>{for(const c of Store.campaigns.list()){if(!c.remoto)continue;const f=data.find(x=>x.id===c.remoto);if(f&&Store.campaigns.setInfo(c.id,{tipo:f.tipo,estado:f.estado}))campInfoCambio(c.id);}};
  {let cambio=false;   // el rol (máster/jugador) lo manda la cuenta, no lo que haya quedado guardado en este dispositivo: así un jugador que entra aquí no ve lo del máster
   for(const c of Store.campaigns.list()){if(!c.remoto)continue;const f=data.find(x=>x.id===c.remoto);if(!f)continue;
     const quiere=f.rol==='jugador'?'jugador':'master';
     if((c.rol==='jugador')!==(quiere==='jugador')){Store.campaigns.setRol(c.id,quiere);if(quiere==='master')try{Store.root.remove('pj-rol:'+c.id);}catch{}   // de vuelta a máster: sin vista previa de jugador heredada
       if(c.id===Store.campaigns.active())cambio=true;}}
   if(cambio){scInfo();recargaArr();return;}}
  scInfo();
  const ya=new Set(Store.campaigns.list().map(c=>c.remoto).filter(Boolean));let libres=data.filter(c=>!ya.has(c.id));
  if(auto){   // al iniciar sesión, las campañas de la cuenta que faltan aquí se añaden solas; su contenido baja al abrirlas
    const sol=new Set(scSoltadas()),nuevas=libres.filter(c=>!sol.has(c.id));
    if(nuevas.length){for(const c of nuevas)scTraer(c.id,c.nombre,true,c.rol);scInfo();renderCamps();return;}
  }
  box.innerHTML=libres.length?'<span class="scrow">'+esc(T('Campañas de tu cuenta que aún no están aquí'))+'</span>'+libres.map(c=>'<div class="scrow"><b class="noi18n">'+esc(c.nombre)+'</b><button type="button" class="btn sm" data-act="sctraer" data-id="'+esc(c.id)+'" data-n="'+esc(c.nombre)+'" data-rol="'+esc(c.rol)+'">'+esc(T('Traer'))+'</button></div>').join(''):'';
  const hay=Store.campaigns.remote(Store.campaigns.active());
  $('#camp-sc').innerHTML=hay?esc(SC.msg||'')+' <button type="button" class="btn sm ghost" data-act="scahora">'+esc(T('Sincronizar ahora'))+'</button>':'';
  if(!SC.cargada)scLoad();scVcPinta();scInvCarga();
}
export function _set_SB(v){return SB=v;}   // solo los tests de navegador (sustituyen el cliente de Supabase)
export function _set_SB_DM(v){return SB_DM=v;}   // solo los tests de navegador
export function _set_CAT(v){return CAT=v;}
export function _set_SB_NAME(v){return SB_NAME=v;}
export function _set_SB_USER(v){return SB_USER=v;}
export {AR_TAREAS,SB_DM,SB,SB_USER,SB_NAME,MARCAS,CAT,dmCarga,renderCamps,campNoCrea,campVisibles,nombreCampVisible,campDistintivos,campSoloLectura,campInfoCambio,campCerrar,campPinta,scAvisoSoloLectura,scInfoRemota,campVacia,campPrimeraVista,campPrimera,campOpen,APP_CONFIG,SB_URL,SB_KEY,SB_REF,SYNC_KEYS,LICS,canon,lsRaw,AC_ERR,acErr,LA,acMsg,acPane,acApisHTML,acApisPintar,acApiGuardar,acOpen,acMeIr,AC_PAGINA,acBloqueado,codRecuerda,acPideCodigo,jugCrearCuenta,jugadoresDM,jugDmCarga,introPlay,acSinRed,acClose,laOn,laRaiz,laReduce,laT,laPausa,laMonta,laReinicia,laDesmonta,laFoco,laIntroFin,LA_SON,laGira,laRescate,laEntra,laFallo,laAbre,laAbre0,LA_TOPE,SB_STORED,renderAcct,acStatus,sbInit,SCKEY,SC,scAvisoVeto,scAvisoGrande,scDisparador,scAvisoPisadas,scRechazos,scLoad,scSave,scClone,scPubCtx,scPub,scPubVista,scReservables,pzNorm,pzHash,scPubNota,scCronica,scSnapshot,scDetect,scApply,scEscribir,MC_TIPOS,mcSlug,mcHash,mcCompartidos,MDM_PUB,mdmReducida,mdmOficial,MDM,mdmLista,mdmFilas,mdmPuedeSubir,mdmSubirPronto,mdmSubir,mdmBajar,MDB,mdbOn,mdbSlug,mdbCfg,mdbConImg,mdbFilas,mdbSubirPronto,mdbSubir,mdbBajar,mdbVigila,scEstado,scRun,scVincular,scSoltadas,scSoltar,scRemotas};
