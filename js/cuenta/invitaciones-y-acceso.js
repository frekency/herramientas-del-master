import './control-versiones.js';
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import '../combate/estado-combate.js';
import {toast} from '../combate/combate.js';
import {renderMods} from '../compendio/modulos-pantalla.js';
import {soloAppListo} from '../nucleo/utilidades-iniciales.js';
import {showView} from '../nucleo/paginas.js';
import {cpDirty} from '../campana/campana-datos.js';
import {_set_SB_NAME,_set_SB_USER,acApiGuardar,AR_TAREAS,acClose,acCorreo,acDebeCambiar,acErr,acMsg,acOpen,acPane,LA,LA_TOPE,laEntra,laOn,MARCAS,renderAcct,renderCamps,SB,SB_NAME,SB_USER,SC,scRemotas,scRun} from './campanas-cuentas-y-sincronizacion.js';
import {SP,spFresca,syncPull,syncPush} from './datos-personales.js';
/* ---- invitaciones: el máster da un código (caduca a los 7 días, 10 usos) y el jugador lo canjea en «Unirme con un código» ---- */
const SC_INV={l:[]};
const scEsMaster=()=>{const C=Store.campaigns,c=C.list().find(x=>x.id===C.active());return !!(c&&C.remote(c.id)&&c.rol!=='jugador');};
function scInvPinta(){
  const b=$('#camp-inv');if(!b)return;
  if(!SB||!SB_USER||!scEsMaster()){b.innerHTML='';return;}
  b.innerHTML='<div class="scrow"><b>'+esc(T('Invitar jugadores'))+'</b> <button type="button" class="btn sm" data-act="scinv">'+esc(T('Crear código'))+'</button></div>'
   +(SC_INV.l.length?'<p class="hint" style="display:block;margin:0">'+esc(T('Pásale el código al jugador: lo escribe en «Unirme con un código». Caduca a los 7 días y sirve para 10 personas.'))+'</p>':'')
   +SC_INV.l.map(i=>'<div class="scrow"><code class="noi18n">'+esc(i.codigo)+'</code> <span class="pcsub">'+esc(T('caduca'))+' '+esc(new Date(i.caduca).toLocaleDateString())+' · '+i.usos+'/'+i.usos_max+'</span> '
     +'<button type="button" class="btn sm ghost" data-act="scinvcopia" data-c="'+esc(i.codigo)+'">'+esc(T('Copiar'))+'</button><button type="button" class="btn sm ghost" data-act="scinvdel" data-c="'+esc(i.codigo)+'">'+esc(T('Borrar'))+'</button></div>').join('');
}
async function scInvCarga(){
  const cid=Store.campaigns.remote(Store.campaigns.active());
  if(!SB||!SB_USER||!cid||!scEsMaster()){SC_INV.l=[];scInvPinta();return;}
  const {data,error}=await SB.from('invitaciones_campana').select('codigo,caduca,usos,usos_max').eq('campana_id',cid).gt('caduca',new Date().toISOString()).order('creado');
  SC_INV.l=!error&&Array.isArray(data)?data:[];scInvPinta();
}
async function scInvCrear(){
  const cid=Store.campaigns.remote(Store.campaigns.active());if(!SB||!SB_USER||!cid)return;
  const {error}=await SB.from('invitaciones_campana').insert({campana_id:cid});
  if(error){toast(T('No se ha podido crear el código')+': '+error.message);return;}
  await scInvCarga();
}
async function scUnirse(codigo){
  if(!SB||!SB_USER){toast(T('Inicia sesión para unirte'));return;}
  const c=String(codigo||'').trim();if(!c)return;
  const {data:rid,error}=await SB.rpc('unirse_campana',{c});
  if(error||!rid){toast(T('No se ha podido unir')+': '+(error&&error.message||T('Invitación no válida o caducada')));return;}
  if(Store.campaigns.list().some(x=>Store.campaigns.remote(x.id)===rid)){toast(T('Ya tienes esta campaña'));return;}
  const {data:cp}=await SB.from('campanas').select('nombre').eq('id',rid).maybeSingle();
  scTraer(rid,(cp&&cp.nombre)||'Campaña','callado','jugador');
  $('#camp-code').value='';renderCamps();toast(T('Te has unido: ábrela para bajar su contenido'),5000);
}
function scTraer(rid,nombre,callado,rol){
  try{const id=Store.campaigns.create(nombre,{aparte:true});Store.campaigns.setRemote(id,rid);/* la que llega de la cuenta no adopta la «local» sin nombre */if(rol==='jugador')Store.campaigns.setRol(id,'jugador');if(!callado){toast(T('Campaña traída: ábrela para bajar su contenido'));renderCamps();}}catch(err){if(!callado)toast(err.message);}
}
/* Respaldo de las marcas (js/cuenta/marcas.js): con ellas en marcha (MARCAS.ok) la campaña no se pregunta por intervalo */
setInterval(()=>{if(MARCAS.ok)return;if(!document.hidden&&SB_USER&&Store.campaigns.remote(Store.campaigns.active()))scRun(false);},10000);
addEventListener('online',()=>scRun(false));
addEventListener('visibilitychange',()=>{if(document.hidden&&SB_USER)scRun(false);});

async function acRetorno(r){
  if(!r||!SB)return;
  if(r.error){acOpen('in');acMsg(T('No se ha podido iniciar sesión')+': '+r.error);return;}
  const {error}=await SB.auth.exchangeCodeForSession(r.code);
  if(error){acOpen('in');acMsg(acErr(error));return;}
  acClose();
}
function acEscritorio(){const a=window.__AppShell&&window.__AppShell.auth;if(!a)return;a.onRetorno(acRetorno);a.pendiente().then(r=>{if(r)acRetorno(r);}).catch(()=>{});}
/* web sin datos en el navegador: si se cierra la pestaña con cambios sin subir, el navegador avisa. «Sin subir» = notas aún sin volcar (cpDirty) o algo
   pendiente en cualquiera de las tres capas (datos personales, personajes, campaña): lo calcula js/cuenta/marcas.js (window.__sinGuardar; una pasada en
   marcha no basta para avisar: lo que sube sigue siendo «dirty» hasta que la cuenta lo confirma) y no se importa aquí para no cambiar el orden de
   evaluación de los módulos. Aparte, al ocultar la pestaña ya se lanza un último envío de las tres capas (syncPush de datos-personales.js, scRun de aquí
   abajo —que incluye los personajes— y pjsRun de marcas.js) */
if(WEB_NUBE)addEventListener('beforeunload',e=>{
  let pend=false;try{pend=typeof window.__sinGuardar==='function'&&window.__sinGuardar();}catch{}
  if(typeof cpDirty!=='undefined'&&cpDirty||pend){e.preventDefault();e.returnValue='';}
});
/* Durante el arranque tras entrar, las recargas que piden la bajada de datos y la campaña abierta se juntan en una sola (ARR.recarga) al final de acSignedIn. */
var ARR={on:false,recarga:false};
function recargaArr(){if(ARR.on)ARR.recarga=true;else recarga();}
/* js/entrada.js (web y escritorio) baja la cuenta ANTES de cargar la interfaz y lo cuenta en window.__ENTRADA: acEntradaHecha = ya dejó en el almacén
   los datos personales y las campañas de esta cuenta, con la campaña activa elegida (no hace falta recargar para que la interfaz los lea);
   acEntradaNueva = la página se abrió sin sesión y se acaba de entrar (libro del acceso, otra pestaña, retorno del escritorio): basta recargar,
   la entrada de la carga siguiente baja la cuenta. Sin entrada (http de desarrollo y tests) las dos son false y todo va como siempre. */
const acEntradaHecha=()=>{const E=window.__ENTRADA;return !!(WEB_NUBE&&E&&E.nube&&E.hecho&&SB_USER&&E.u===SB_USER.id);};
const acEntradaNueva=()=>{const E=window.__ENTRADA;return !!(WEB_NUBE&&E&&E.nube&&E.sesion===false);};
/* Con la entrada hecha, la campaña activa de la cuenta la baja el primer scRun (el de aquí o el que ya lanzó acSignedIn0): la pantalla de carga
   espera a que acabe (como mucho LA_TOPE), para no destapar la campaña vacía. Se queda en memoria, sin recargar. */
async function acPrimeraCampana(){
  const fin=Date.now()+LA_TOPE;   // sin campaña de la cuenta, scRun baja solo los personajes
  if(!SC.busy){let tm=0;try{await Promise.race([scRun(false),new Promise(ok=>{tm=setTimeout(ok,LA_TOPE);})]);}catch{}clearTimeout(tm);}
  while(SC.busy&&Date.now()<fin)await new Promise(ok=>setTimeout(ok,100));
}
/* Lo primero que se ve tras entrar (o al abrir la app con la sesión guardada) ya está todo cargado: además de la campaña abierta y los personajes
   (acPrimeraCampana), se espera a lo demás que baja la sesión (si es DM y los módulos de la casa, los módulos de la cuenta) y a los módulos de la
   app de escritorio (tablero, barra baja), que cambian el hueco del libro. Todo a la vez y con el mismo tope (LA_TOPE): si la cuenta no responde, la
   app se abre igual y lo que falte se va cargando, como siempre. */
async function acTodoCargado(){
  let tm=0,agotado=false;const tope=new Promise(ok=>{tm=setTimeout(()=>{agotado=true;ok();},LA_TOPE);});
  const m=n=>{try{performance.mark(n);}catch{}},con=(p,n)=>Promise.resolve(p).catch(()=>{}).then(()=>m(n));   // cada parte deja su marca de tiempo (acTiempos)
  const tareas=[con(AR_TAREAS.dm,'hdm-dm'),con(AR_TAREAS.mdb,'hdm-modulos')];
  try{await Promise.race([Promise.allSettled([con(acPrimeraCampana(),'hdm-campana'),con(soloAppListo(),'hdm-app'),...tareas]),tope]);}catch{}
  clearTimeout(tm);
  await new Promise(ok=>{requestAnimationFrame(()=>ok());setTimeout(ok,120);});   // un fotograma (o 120 ms si la pestaña está oculta): lo que acaba de pintarse (barra baja, libro) ya está en su sitio al quitar la carga
  m('hdm-todo');acTiempos(agotado);
}
/* Lo que tardó el arranque, para saber si la espera de acTodoCargado molesta y qué parte pesa: las marcas hdm-* (entrada.js: cuenta e interfaz; aquí: campaña,
   módulos de la cuenta, DM y módulos de la casa, módulos de la app, todo) en segundos desde que empezó la carga. Se guardan en window.__TIEMPOS_ARRANQUE y se
   enseñan en Preferencias («Último arranque»). agotado: se llegó al tope de LA_TOPE y la app se abrió sin esperar a lo que faltaba. */
function acTiempos(agotado){
  try{
    const t={};for(const e of performance.getEntriesByType('mark'))if(e.name.startsWith('hdm-'))t[e.name.slice(4)]=Math.round(e.startTime);
    t.tope=!!agotado;window.__TIEMPOS_ARRANQUE=t;
    const s=ms=>(ms/1000).toFixed(1).replace('.',',');
    const ord=[['cuenta','cuenta'],['interfaz','interfaz'],['campana','campaña'],['dm','DM'],['modulos','módulos'],['app','app']].filter(([k])=>typeof t[k]==='number').map(([k,n])=>n+' '+s(t[k]));
    const el=document.getElementById('pf-arranque');
    if(el&&typeof t.todo==='number'){el.textContent='Último arranque: '+s(t.todo)+' s ('+ord.join(' · ')+')'+(agotado?' · se abrió sin esperar a todo (la cuenta tardó más de 15 s)':'');el.hidden=false;}
  }catch{}
}
async function acSignedIn(){
  ARR.on=true;ARR.recarga=false;
  const listo=LA.listo;if(listo)listo.empezado=true;   // entrada con la llave en la web: el libro abierto espera a que esto acabe (laEsperaDatos)
  let fallo=null;
  try{await acSignedIn0();if(!ARR.recarga)await acTodoCargado();}catch(e){fallo=e;}
  finally{ARR.on=false;}
  if(listo)listo.fin(ARR.recarga);   // con o sin error: el libro deja de esperar (si va a recargar, no enseña la app)
  if(ARR.recarga){ARR.recarga=false;
    if(listo)for(let i=0;i<50&&!LA.fin&&LA.ocupado;i++)await new Promise(r=>setTimeout(r,100));   // la cuenta respondió antes de que el libro empezara a abrirse (laAbre): se le deja abrirse
    if(LA.fin)await LA.fin;
    if(!fallo&&WEB_NUBE&&SB_USER&&SB_NAME&&SP.v2===true)try{sessionStorage.setItem('sync-fresca',JSON.stringify({t:Date.now(),u:SB_USER.id,n:SB_NAME}));}catch{}   // la cuenta ya está bajada: tras recargar no se vuelve a pedir (acFresca)
    recarga();return;}   // la pantalla de carga sigue puesta hasta que la página se reinicia (tras abrirse el libro del acceso, si se está abriendo)
  loadDone();
  if(fallo)throw fallo;
}
/* Web: la recarga del arranque (ARR.recarga) llega justo después de bajar la cuenta (perfil, datos y campañas), y lo bajado sigue en la pestaña
   (sessionStorage). acSignedIn deja la marca sync-fresca antes de recargar; en la carga siguiente, si es de hace menos de un minuto y del mismo
   usuario, no se repiten esas consultas: se monta el estado con lo guardado y la app se enseña ya (una sola carga continua). La marca se gasta al
   leerla: cualquier otra carga baja la cuenta como siempre. Devuelve el nombre de usuario guardado, o '' si hay que hacer la bajada normal. */
function acFresca(){
  let m=null;try{m=JSON.parse(sessionStorage.getItem('sync-fresca')||'null');sessionStorage.removeItem('sync-fresca');}catch{}
  if(!WEB_NUBE||!m||!SB_USER||m.u!==SB_USER.id||typeof m.n!=='string'||!m.n)return '';
  const edad=Date.now()-(+m.t||0);if(!(edad>=0&&edad<60000))return '';
  if(location.search.includes('code='))return '';
  const C=Store.campaigns;if(C.active()===C.BASE&&!C.remote(C.BASE)&&C.list().some(c=>c.remoto))return '';   // la primera campaña de la cuenta aún no se abrió: bajada normal
  return m.n;
}
async function acSignedIn0(){
  if(acEntradaNueva()){   // A2: se entra ahora en la web. Solo el nombre (el saludo del libro); los datos los baja la entrada tras recargar
    try{const {data}=await SB.from('perfiles').select('usuario').eq('user_id',SB_USER.id).maybeSingle();_set_SB_NAME(data?.usuario||'');}catch{}
    ARR.recarga=true;return;}
  const fresca=acFresca();
  if(fresca){
    _set_SB_NAME(fresca);renderAcct();if(location.hash==='#mesa-master/modulos')renderMods();
    if(!spFresca())await syncPull();   // lo de la cuenta no sobrevivió a la recarga (p. ej. no cupo en la pestaña): se baja como siempre
    if(ARR.recarga)return;
    let tm=0;try{await Promise.race([scRemotas(true),new Promise(ok=>{tm=setTimeout(ok,LA_TOPE);})]);}catch{}clearTimeout(tm);   // la lista de campañas (rol, invitaciones) ANTES de enseñar la app: si cambia el rol de la activa recarga ahora (ARR) y no con la app a la vista. La campaña abierta y los personajes los baja acTodoCargado
    return;
  }
  const {data}=await SB.from('perfiles').select('usuario').eq('user_id',SB_USER.id).maybeSingle();
  _set_SB_NAME(data?.usuario||'');
  if(location.search.includes('code=')){let h='';try{h=sessionStorage.getItem('oauth-hash')||'';sessionStorage.removeItem('oauth-hash');}catch{}history.replaceState(null,'',location.pathname+(h||location.hash));showView();}
  if(!data){const meta=SB_USER.user_metadata||{},sug=String(meta.usuario||meta.custom_claims?.global_name||meta.full_name||meta.name||'').normalize('NFD').replace(/[^A-Za-z0-9_.-]/g,'').slice(0,24);
    if(meta.usuario){const {error}=await SB.from('perfiles').insert({user_id:SB_USER.id,usuario:meta.usuario});if(!error)_set_SB_NAME(meta.usuario);}
    if(!SB_NAME){acOpen('name');$('#ac-nm-user').value=sug;acMsg('Bienvenido. Antes de seguir, elige tu nombre de usuario',true);}}
  renderAcct();if(location.hash==='#mesa-master/modulos')renderMods();
  await syncPull();
  await scRemotas(true);
  if(WEB_NUBE&&!acEntradaHecha()){   // en la web la campaña local está vacía: se abre sola la primera campaña de la cuenta (tras recargar, ya queda activa y no se repite). Con la entrada hecha ya la eligió ella
    const C=Store.campaigns;if(C.active()===C.BASE&&!C.remote(C.BASE)){let ult='';try{ult=Store.native.get('hdm-ult-camp')||'';}catch{}const r=C.list().find(c=>c.remoto&&c.remoto===ult)||C.list().find(c=>c.remoto);if(r&&C.select(r.id)){ARR.recarga=true;return;}}
  }
  if(ARR.recarga)return;   // ya se va a recargar: no se arranca la sincronización de la campaña con datos a medio bajar
  scRun(false);
}
$('#acctmodal').addEventListener('submit',async e=>{
  e.preventDefault();const p=e.target.dataset.pane,v=id=>$(id).value.trim(),btn=e.target.querySelector('button:not([type=button])');
  if(btn)btn.disabled=true;
  try{
    const web=/^https?:$/.test(location.protocol),vuelta=web?{emailRedirectTo:location.origin+location.pathname}:{};
    if(p==='in'&&laOn()){await laEntra();return;}   // acceso obligatorio: la llave del libro
    if(p==='in'){const {error}=await SB.auth.signInWithPassword({email:acCorreo(v('#ac-in-mail')),password:$('#ac-in-pass').value});if(error)throw error;$('#ac-in-pass').value='';acClose();toast(T('Has entrado'));}
    else if(p==='signup'){const u=v('#ac-su-user'),pw=$('#ac-su-pass').value;
      if(!/^[A-Za-z0-9_.-]{3,24}$/.test(u)){acMsg(T('El usuario debe tener de 3 a 24 letras, números, punto, guion o guion bajo'));return;}
      if(pw.length<8){acMsg(T('La contraseña debe tener al menos 8 caracteres'));return;}
      if(pw!==$('#ac-su-pass2').value){acMsg(T('Las contraseñas no coinciden'));return;}
      let libre=true;try{const r=await SB.rpc('usuario_libre',{u});if(r.data===false)libre=false;}catch{}
      if(!libre){acMsg(T('Ese nombre de usuario ya está cogido'));return;}
      const {data,error}=await SB.auth.signUp({email:v('#ac-su-mail'),password:pw,options:{data:{usuario:u},...vuelta}});if(error)throw error;
      if(data.session){acClose();toast(T('Cuenta creada'));}
      else if(data.user&&Array.isArray(data.user.identities)&&!data.user.identities.length){acMsg(T('Ese correo ya tiene una cuenta'));}
      else{$('#ac-in-mail').value=v('#ac-su-mail');$('#ac-su-pass').value=$('#ac-su-pass2').value='';acPane('in');acMsg(T('Te hemos enviado un correo para confirmar la cuenta. Ábrelo y después entra aquí.'),true);}}
    else if(p==='reset'){const {error}=await SB.auth.resetPasswordForEmail(v('#ac-rs-mail'),web?{redirectTo:location.origin+location.pathname+'?tipo=recovery'}:{});if(error)throw error;acPane('in');acMsg(T('Si ese correo tiene cuenta, te hemos enviado un enlace para elegir otra contraseña.'),true);}
    else if(p==='newpass'){const pw=$('#ac-np-pass').value;
      if(pw.length<8){acMsg(T('La contraseña debe tener al menos 8 caracteres'));return;}
      if(pw!==$('#ac-np-pass2').value){acMsg(T('Las contraseñas no coinciden'));return;}
      const {data:ud,error}=await SB.auth.updateUser(acDebeCambiar()?{password:pw,data:{cambiar_pass:false}}:{password:pw});if(error)throw error;if(ud&&ud.user)_set_SB_USER(ud.user);$('#ac-np-pass').value=$('#ac-np-pass2').value='';acPane(SB_USER?'me':'in');acMsg(T('Contraseña cambiada'),true);}
    else if(p==='name'){const u=v('#ac-nm-user');if(!/^[A-Za-z0-9_.-]{3,24}$/.test(u)){acMsg('El usuario debe tener de 3 a 24 letras, números, punto, guion o guion bajo');return;}
      const {data:free}=await SB.rpc('usuario_libre',{u});if(free===false){acMsg('Ese nombre de usuario ya está cogido');return;}
      const {error}=await SB.from('perfiles').insert({user_id:SB_USER.id,usuario:u});if(error)throw error;_set_SB_NAME(u);renderAcct();acPane('me');acMsg('Listo, ya tienes tu cuenta',true);}
  }catch(err){acMsg(acErr(err));}finally{if(btn)btn.disabled=false;}
});
async function acAct(act,b){
  switch(act){
    case 'acopen':acOpen();break;
    case 'acver':{const i=$('#ac-in-pass'),ver=i.type==='password';i.type=ver?'text':'password';b.setAttribute('aria-pressed',String(ver));break;}   // «Mostrar contraseña» pulsado o no
    case 'acclose':acClose();break;
    case 'acgo':if($('#acctmodal').hidden)acOpen(b.dataset.to);else acPane(b.dataset.to);break;   // desde la página «Cuenta y copias» (Mesa del máster), el diálogo con ese panel
    case 'acapis':if($('#acctmodal').hidden)acOpen('apis');else acPane('apis');break;
    case 'acapisback':if(SB_USER&&!acDebeCambiar())acClose();else acPane(SB_USER?'me':'in');break;   // con sesión, «Volver» cierra el diálogo y deja donde se estaba (la página de la cuenta o la ventana de mesa)
    case 'acapisave':{const i=document.querySelector('[data-apik="'+b.dataset.p+'"]');acApiGuardar(b.dataset.p,i?i.value:'');break;}
    case 'acapidel':acApiGuardar(b.dataset.p,'');break;
    case 'acreintentar':location.reload();break;   // sin conexión al abrir: se vuelve a intentar cargar la cuenta
    case 'acsync':await syncPush(true);break;
    case 'acout':{let tm=0;try{await Promise.race([Promise.allSettled([syncPush(),scRun(false)]),new Promise(ok=>{tm=setTimeout(ok,LA_TOPE);})]);}catch{}clearTimeout(tm);}   // antes de cerrar, lo pendiente de datos personales, campaña y personajes (scRun sube también los personajes); sin bloquear si falla o tarda
      await SB.auth.signOut();if(WEB_NUBE){try{sessionStorage.clear();}catch{}try{indexedDB.deleteDatabase('hdm-tokens');}catch{}location.reload();break;}acClose();toast('Sesión cerrada');break;
  }
}
export {SC_INV,scEsMaster,scInvPinta,scInvCarga,scInvCrear,scUnirse,scTraer,acRetorno,acEscritorio,ARR,recargaArr,acEntradaHecha,acEntradaNueva,acPrimeraCampana,acSignedIn,acSignedIn0,acAct};
