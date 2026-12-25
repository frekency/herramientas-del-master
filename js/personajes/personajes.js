import '../diario/diario-acciones.js';
import {$,esc,ic,lgIco,KEY} from '../nucleo/utilidades-iniciales.js';
import {state} from '../combate/estado-combate.js';
import {todasCriaturas,toast} from '../combate/combate.js';
import {render} from '../combate/combate-render.js';
import {monAlCombate} from '../combate/monturas-datos.js';
import {fillCompDL} from '../compendio/compendio-dar.js';
import {fold} from '../compendio/conjuros-datos.js';
import {_set_GRP,GRP,grpSave,grpSync,jugadoresConCuenta} from '../campana/grupos-campana.js';
import {libroMide} from '../portada/portada-estanteria.js';
import {grMovOn} from '../portada/portada-barra-y-vida.js';
import {curView} from '../compendio/compendio-rutas.js';
import {esJug,jugDuenoAlUnir,PJ_VISTO,pjCambios} from '../nucleo/jugador.js';
import {Indice} from '../nucleo/paleta-comandos.js';
import {_set_pjEdit,_set_pjModo,_set_pjRest,_set_pjSel,ABK,cambiosPuerta,CLSC,CLSN,PJ,PJC,PJX,pjCargado,PJCFG,PJCKEY,PJERR,pjDatosClase,pjEdit,pjLoad,pjLvl,pjRest,PJROL,pjSel,pjSyncRec} from './personajes-motor.js';
import {_set_PJW,PJW} from './creador-personaje.js';
import {_set_pjMetodo,pjFormHTML,PJV} from './creador-metodo.js';
import {pjCA,pjSheetHTML,pjTab} from './ficha-completa.js';
import {pjInvDiaFila} from './ficha-inventario.js';
import {_set_pjIncSalta,pjDecHTML,pjInconsc,pjIncSalta,pjLevelHTML,pjModal} from './ficha-ventanas.js';
import {grFichaOn,grPagIni,grScrollLee} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {_set_grVista,grTinta,grvFocoLee,grvFocoPon,grVista} from './grimorio-ficha.js';
import {campSoloLectura,nombreCampVisible,SB_DM} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
function pjDiaAccesoHTML(f){const i=(f.inventario||[]).find(x=>x.dia)||{n:'Diario de '+(f.nombre||'')};return '<div class="pjbox"><h3>'+esc(T('Diario'))+'</h3><ul class="pjlist">'+pjInvDiaFila(i,f)+'</ul></div>';}
/* La criatura que representa a la ficha en el combate toma sus valores. (Efecto «combate» de la puerta; el combate llama a la puerta con origen 'combate', que lo omite: va en el otro sentido.) */
function pjAlCombate(){
  let cambio=false;
  for(const c of todasCriaturas()){if(!c.fid)continue;const f=PJC.find(x=>x.id===c.fid);if(!f)continue;   // en cualquier mapa táctico
    const mx=Ficha.hpMax(f),ib=Ficha.iniciativa(f)+(Ficha.penTir(f)||0);   // el combate tira d20 + initBonus: es el cálculo final, así que lleva el cansancio (la hoja enseña la iniciativa normal)
    if(c.name!==f.nombre||c.maxHp!==mx||c.hp!==f.hp||(c.temp||0)!==f.temp||c.ac!==pjCA(f).v||c.initBonus!==ib){c.name=f.nombre;c.maxHp=mx;c.hp=f.hp;c.temp=f.temp;c.ac=pjCA(f).v;c.initBonus=ib;cambio=true;}}
  if(cambio){try{Store.set(KEY,JSON.stringify(state));}catch{}render();}
  monAlCombate();   // y sus monturas, si están en el mapa
}
/* La ficha con la forma de la tarjeta de combate, para el panel de turno y la lista de grupos. */
function pjProy(id){if(!pjCargado)pjLoad();const f=PJC.find(x=>x.id===id);const rt=f?Ficha.retratoActual(f):null,tk=rt&&(rt.tok||rt.img);return f?{...Ficha.comoCombatiente(f),...(tk?{tok:tk}:{}),ac:pjCA(f).v,sp:pjCA(f).vel,tyl:pjCls(f)+(f.especie?' · '+f.especie:''),pen:Ficha.penTir(f)||0}:null;}   // pen: cansancio para los botones de d20 de su tarjeta (sbHTML)
const pjCtx=()=>({rol:PJROL,quien:PJROL==='dm'?T('Máster'):T('Jugador'),ahora:Date.now()});
const pjCfg=()=>{try{const o=JSON.parse(Store.get(PJCFG)||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:{};}catch{return {};}};
const pjCfgSet=patch=>{try{Store.set(PJCFG,JSON.stringify({...pjCfg(),...patch}));}catch{}try{Indice.invalida();}catch{}};
const pjPoliticas=()=>Ficha.normPoliticas(pjCfg().permisos);
const PJGRUPO={pg:'PG y agotamiento',gasto:'Espacios, recursos y dados gastados',identidad:'Nombre, especie y trasfondo',datos:'CA, velocidad y sentidos',texto:'Notas',inventario:'Inventario',monedas:'Monedas',conjuros:'Conjuros',progreso:'Nivel, características, dotes y experiencia'};
const PJPOL={libre:'Libre',propuesta:'Con aprobación',bloqueado:'Bloqueado'};
const pjCriterio=()=>{try{return JSON.parse(Store.get(PJCFG)||'{}').criterio==='xp'?'xp':'hito';}catch{return 'hito';}};
/* f es lo que se enseña y sobre lo que se calculan las operaciones: para el máster, la ficha aprobada; para el jugador, esa ficha con sus propuestas puestas. real siempre es la aprobada. */
function pjGet(id){let f=PJC.find(x=>x.id===id);if(f)return {f:PJROL==='dm'?f:Ficha.vista(f),real:f,lista:'campana'};f=PJ.find(x=>x.id===id);return f?{f,real:f,lista:'libre'}:null;}
/* Adaptador oficial de la hoja hacia la puerta única de cambios (cambios-core): recibe el resultado de una operación de Ficha y la puerta hace permisos, sustitución, guardado, combate, mesa y repintado. Nada guarda una ficha fuera de la puerta. */
function pjCommit(res,s,via){return cambiosPuerta().aplicar({res,lista:s&&s.lista,id:s&&s.real&&s.real.id,via,origen:'hoja'}).ok;}
/* Cambia el estado (activo, caído, retirado) de un personaje de la campaña. Lo usan el botón de la hoja (pjestado) y el clic derecho de la lista */
function pjCambiarEstado(id,e){
  const s=pjGet(id);if(!s||s.lista!=='campana')return false;
  const r=Ficha.cambiarEstado(s.f,e,pjCtx());
  if(r.ok&&e!=='activo'){const d=Grupos.dueno(GRP,s.real);if(d){_set_GRP(Grupos.asignarPj(GRP,d.m.id,'').lista);grpSave();}}   // el jugador queda libre para elegir otro
  return pjCommit(r,s);
}
const pjHpCls=p=>p>50?'ok':p>25?'warn':'crit';
const pjEstado=(hp,mx,muerto)=>{const p=mx?hp/mx:0;return muerto?'Muerto':hp<=0?'Inconsciente':p>=1?'Intacto':p>=.75?'Rasguñado':p>=.5?'Magullado':p>=.25?'Tocado':'Al borde';};
const pjCls=f=>Object.entries(Ficha.clases(f)).map(([c,n])=>T(CLSN[c])+' '+n).join(' / ')||T('Sin clase');
const pjCol=f=>f.niveles[0]?CLSC[f.niveles[0].c]:'#c9a14a';
/* Icono de la clase principal (sprite i-cls-…); sin clase conocida, el de persona. */
const pjClsIco=(f,cl)=>'<svg class="ic'+(cl?' '+cl:'')+'" aria-hidden="true"><use href="#i-'+(f.niveles[0]&&CLSC[f.niveles[0].c]?'cls-'+f.niveles[0].c:'user')+'"/></svg>';
const pjSgn=n=>(n>=0?'+':'')+n;
function pjRoute(slug){
  if(!pjCargado)pjLoad();
  if(slug&&!pjGet(slug)){const x=PJX.find(f=>f.id===slug),c=x&&pjCampDe(x);   // unido a otra campaña del dispositivo: se cambia a ella y se abre allí su hoja (como su etiqueta)
    if(c&&Store.campaigns.select(c.id)){recarga();return;}
    location.replace('#personajes');return;}
  _set_pjSel(slug||null);_set_pjEdit(null);_set_pjRest(null);_set_grVista(null);_set_pjIncSalta(null);
  if(slug)try{Store.root.set('pj-ultimo',slug);}catch{}   // D9: el «Último abierto» del libro de la lista
  /* sin ningún personaje, entrar en «Personajes» desde otra vista abre ya el creador (como el botón «+ Nuevo personaje»); dentro de la vista no se
     repite: cancelar, o borrar el último y volver a la lista, deja la lista vacía */
  const entra=!pjAutoNuevo;pjAutoNuevo=true;
  if(entra&&!slug&&PJ.length+PJC.length+PJX.length===0&&!PJV&&!Store.campaigns.vista())pjAbrirNuevo();
  pjRender();
}
var pjAutoNuevo=false;   // ya se está en «Personajes» (y el creador, si tocaba, ya se abrió solo); showView lo limpia al salir de la vista
function pjAbrirNuevo(){_set_PJW(null);_set_pjMetodo('');_set_pjEdit('new');_set_pjSel(null);}
var pjReint=0;
function pjRender(){
  if(!pjCargado)pjLoad();
  try{if(pjSyncRec())cambiosPuerta().aplicar({yaPuesto:true,origen:'hoja',efectos:['persistir','mesa']});}catch{}   // recursos y rasgos de clase al día antes de pintar (los datos de clase pueden llegar después, con los módulos): lo arreglado pasa por la puerta, solo guardar y mesa (ni combate ni repintar: ya se está pintando)
  const body=$('#pj-body');if(!body)return;
  $('#pj-count').textContent=(PJ.length+PJC.length+PJX.length)||'';
  const rs=$('#pj-rol');if(rs)rs.value=PJROL;
  const vr=$('#pj-ver');if(vr)vr.hidden=Store.campaigns.rol()==='jugador';   // quien es jugador en esta campaña no puede ponerse de máster
  const s=pjSel&&pjGet(pjSel);
  document.querySelector('#view-personajes .vhead .inline').hidden=!!s||pjEdit==='new';
  /* página del Grimorio (encargo G): sin hoja o con el Grimorio apagado se suelta (el flujo sigue en el diálogo de siempre); con él encendido y el
     descanso corto a medias, el descanso pasa a ser la página. El control con el foco en la página se recupera tras repintar. */
  const gvSuelta=grVista&&(!grFichaOn()||!s||pjEdit==='new'||Ficha.muerto(s.f)||grVista.id!==s.f.id)?grVista:null;if(gvSuelta)_set_grVista(null);
  if(!grVista&&pjRest&&s&&pjEdit!=='new'&&grFichaOn()&&!Ficha.muerto(s.f))_set_grVista({id:pjSel,modo:'corto',tit:T('Descanso corto'),sub:T('Gasta dados de golpe para recuperar puntos de golpe'),ver:'',tab:pjTab,foco:'[data-act="pjshort"]',scr:null});
  const gvFoco=grVista?grvFocoLee():null;
  const grScr=s?grScrollLee():null;
  /* T1: el libro del asistente tiene scroll propio en sus páginas (desde 900 px); al repintar dentro del mismo paso se conserva, y en un paso nuevo empieza arriba */
  const clAnt=pjEdit==='new'?body.querySelector(':scope>.cl-libro'):null,clScr=clAnt?{p:clAnt.dataset.paso,d:(clAnt.querySelector('.pjw-cuerpo')||{}).scrollTop||0,i:(clAnt.querySelector('.cl-izq')||{}).scrollTop||0}:null;
  body.innerHTML=pjEdit==='new'?pjFormHTML():s?pjSheetHTML(s.f,s.lista):pjListHTML();
  grPagIni(s?grScr:null);
  grTinta(s);   // efectos del Grimorio (encargo F2): si cambiaron los PG del mismo personaje, el número se escribe y el anillo se llena o vacía
  if(!s&&pjEdit!=='new'){pjlFiltra();try{libroMide();}catch{}}   // D9: la búsqueda del libro de la lista sigue puesta tras repintar y la cubierta común vuelve a su sitio (al salir del creador no hay cambio de vista que la mida)
  {const L=pjEdit==='new'?body.querySelector(':scope>.cl-libro'):null;   // T1: el libro del asistente también toma la cubierta común
    if(L){try{libroMide();}catch{}if(clScr){const iz=L.querySelector('.cl-izq'),cu=L.querySelector('.pjw-cuerpo');if(iz)iz.scrollTop=clScr.i;if(cu&&clScr.p===L.dataset.paso)cu.scrollTop=clScr.d;}}}
  if(pjIncSalta&&!(s&&s.f.id===pjIncSalta&&pjInconsc(s.f)))_set_pjIncSalta(null);   // el máster que miraba la hoja a 0 PG: al curarse, estabilizarse o morir, deja de hacer falta
  if(gvSuelta&&s&&gvSuelta.id===s.f.id&&!grFichaOn()){if(gvSuelta.modo==='nivel'&&pjLvl){_set_pjModo('nivel');pjModal(gvSuelta.ver,pjLevelHTML());}else if(gvSuelta.modo==='descanso'&&pjDecHTML()){_set_pjModo('descanso');pjModal(gvSuelta.ver,pjDecHTML());}}
  if(gvFoco)grvFocoPon(gvFoco);
  if(pjEdit==='new'&&PJW&&PJW.scr){PJW.scr=false;const e=body.querySelector('.pjw-bl.act');if(e)e.scrollIntoView({block:'nearest',behavior:'smooth'});}   // al completar un bloque, la vista baja hasta el siguiente
  pjMaxBoton();   // pantalla completa: el botón solo con una hoja abierta; sin hoja, el modo se apaga
  if(s){fillCompDL();   // objetos del compendio para el inventario
    const c0=s.f.niveles[0]&&s.f.niveles[0].c,dd=pjDatosClase();
    if(c0&&!(dd&&dd[c0])&&pjReint<8){pjReint++;const id=s.f.id;setTimeout(()=>{if(pjSel===id&&curView()==='personajes')pjRender();},1000);}else if(dd&&dd[c0])pjReint=0;   // aún no hay datos de su clase: se reintenta hasta que lleguen
  }
}
/* Ficha a pantalla completa (petición del Sr. Soto, pensada para el iPad): un modo de vista, no un dato. html.ficha-max deja sola la hoja; además
   se pide la pantalla completa del navegador sobre <html> (sobre la hoja sola, los avisos y popups que no son de la capa superior no se verían).
   Si la API no existe o la rechaza (iPhone, PWA, app de escritorio…), se queda el modo CSS. Se apaga al cambiar de ruta (otro personaje,
   combate, cerrar la ficha), con Esc y al salir de la pantalla completa del navegador por cualquier vía. No se guarda. */
let pjMaxOn=false,pjMaxApi=false;
function pjMaxBoton(){
  const b=$('#pj-max');if(!b)return;
  const s=pjSel&&pjGet(pjSel),ver=!!s&&pjEdit!=='new'&&curView()==='personajes';
  if(!ver&&pjMaxOn)pjMax(false);
  b.hidden=!ver;b.setAttribute('aria-pressed',String(pjMaxOn));
  const t=pjMaxOn?'Salir de pantalla completa':'Pantalla completa';b.title=t;const x=b.querySelector('.pjmaxt');if(x&&x.textContent!==t)x.textContent=t;
}
function pjMax(on){
  on=!!on;if(on===pjMaxOn)return;pjMaxOn=on;
  const d=document,el=d.documentElement,fe=()=>d.fullscreenElement||d.webkitFullscreenElement;
  el.classList.toggle('ficha-max',on);
  if(!on&&window.pantComp&&pantComp.cancela)pantComp.cancela();
  if(on){const rq=el.requestFullscreen||el.webkitRequestFullscreen;
    if(rq&&!fe()){pjMaxApi=true;try{const p=rq.call(el,{navigationUI:'hide'});if(p&&p.then)p.then(null,()=>{pjMaxApi=false;});}catch{pjMaxApi=false;}}   // rechazada: sigue el modo CSS
    const v=$('#view-personajes');if(v&&v.animate&&grMovOn())try{v.animate([{opacity:.4},{opacity:1}],{duration:180,easing:'ease-out'});}catch{}
  }else{const ex=d.exitFullscreen||d.webkitExitFullscreen;if(pjMaxApi&&fe()&&ex)try{const p=ex.call(d);if(p&&p.catch)p.catch(()=>{});}catch{}pjMaxApi=false;}
  pjMaxBoton();
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#pj-max');if(b)pjMax(!pjMaxOn);});
addEventListener('hashchange',()=>{if(pjMaxOn)pjMax(false);});
for(const ev of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,()=>{if(pjMaxOn&&pjMaxApi&&!(document.fullscreenElement||document.webkitFullscreenElement)){
  if(window.pantComp&&pantComp.cerradaPorTeclado&&pantComp.cerradaPorTeclado())return;   // lo cerró el teclado del iPad: sigue maximizada (modo CSS) y se vuelve a entrar al tocar fuera del campo
  pjMax(false);}});
for(const ev of ['fullscreenerror','webkitfullscreenerror'])document.addEventListener(ev,()=>{pjMaxApi=false;});
document.addEventListener('keydown',e=>{   // Esc en el modo CSS (con la API, Esc lo atiende el navegador y llega por fullscreenchange)
  if(!pjMaxOn||e.key!=='Escape'||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey)return;
  if(document.querySelector('dialog[open]')||(e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable]'))||document.querySelector('#pj-body>.pjsheet[data-grvista]'))return;
  pjMax(false);
});
const PJEST={activo:'Activo',caido:'Caído',retirado:'Retirado'};
/* Campañas y personajes (modelo sin copia, tanda B3): un personaje se UNE a una campaña o a un one-shot sin copiarse y solo está en una a la vez.
   pjCampDe: la campaña del dispositivo a la que está unido (por id local o uuid remoto), o null. pjCampNombre: su nombre para enseñarlo. */
const pjCampNom=c=>c.id===Store.campaigns.BASE&&c.sinNombre?T('Sin campaña'):c.nombre;
function pjCampDe(f){
  if(!f||f.origen!=='campana')return null;
  if(PJC.some(x=>x.id===f.id))return Store.campaigns.list().find(c=>c.id===Store.campaigns.active())||null;   // la lista de la campaña activa manda (en otro dispositivo, campana puede ser el id local del máster)
  return Store.campaigns.list().find(c=>(f.campana&&c.id===f.campana)||(f.campanaR&&c.remoto===f.campanaR))||null;
}
function pjCampNombre(f){if(!f||f.origen!=='campana')return '';const c=pjCampDe(f);return c?pjCampNom(c):T('Otra campaña');}
/* Campañas a las que se puede unir un personaje: las del dispositivo con nombre y ABIERTAS (campañas y one-shots; en una cerrada no entra nadie).
   La activa solo cuenta si es una campaña de verdad (no «Sin campaña») y está abierta. */
const pjCampsUnibles=()=>Store.campaigns.visibles().filter(c=>!Store.campaigns.cerrada(c.id));
const pjActUnible=()=>pjCampsUnibles().some(c=>c.id===Store.campaigns.active());
const pjListaDe=id=>{try{const a=JSON.parse(Store.campaigns.readIn(id,PJCKEY)||'[]');return Array.isArray(a)?a:[];}catch{return [];}};
/* Unir: la ficha libre se MUEVE (mismo id, mismo progreso). A la campaña activa pasa a PJC; a otra, a PJX y a la lista de fichas de esa campaña
   (la que manda al abrirla). Falla si ya está en otra (Ficha.unir: otra_campana). Devuelve si se unió. */
function pjUnir(id,cid){
  if(!pjCargado)pjLoad();
  const i=PJ.findIndex(x=>x.id===id),f=i>=0?PJ[i]:PJC.find(x=>x.id===id)||PJX.find(x=>x.id===id);
  if(!f){toast(T(PJERR.no_existe));return false;}
  const c=pjCampsUnibles().find(x=>x.id===cid);if(!c){toast(T(PJERR.sin_campana));return false;}
  const r=Ficha.unir(i>=0?jugDuenoAlUnir(f,c.id):f,{l:c.id,r:Store.campaigns.remote(c.id)},{...pjCtx(),nombreCampana:pjCampNom(c)});   // un jugador con cuenta se queda de dueño (jugDuenoAlUnir); el máster no
  if(!r.ok){toast(T(PJERR[r.error]||r.msg||PJERR.invalido));return false;}
  if(i<0){toast(T('Ya está en esa campaña'));return false;}
  PJ.splice(i,1);
  if(c.id===Store.campaigns.active())PJC.push(r.f);
  else{PJX.push(r.f);const l=pjListaDe(c.id).filter(x=>x&&x.id!==r.f.id);l.push(r.f);try{Store.campaigns.writeIn(c.id,PJCKEY,JSON.stringify(l));}catch{toast(T('No se pudo guardar'));}}
  cambiosPuerta().aplicar({yaPuesto:true,origen:'hoja',efectos:['arreglo','persistir','combate','mesa','pantalla']});
  toast(T('Unido a')+' '+pjCampNom(c));return true;
}
/* Quitar: la ficha unida vuelve a «Mis personajes» como libre, con su id y su progreso (las notas del máster y los cambios pendientes se quedan
   en la campaña: Ficha.quitar). Si era de otra campaña, sale también de la lista de fichas de esa campaña. */
function pjQuitar(id){
  if(!pjCargado)pjLoad();
  const j=PJC.findIndex(x=>x.id===id),k=j<0?PJX.findIndex(x=>x.id===id):-1,f=j>=0?PJC[j]:k>=0?PJX[k]:null;
  if(!f){toast(T(PJERR.no_existe));return false;}
  const c=pjCampDe(f),r=Ficha.quitar(f.origen==='campana'?f:{...f,origen:'campana'},{...pjCtx(),nombreCampana:c?pjCampNom(c):''});   // una ficha de la lista antigua sin origen también es de la campaña
  if(!r.ok){toast(T(PJERR[r.error]||PJERR.invalido));return false;}
  if(j>=0)PJC.splice(j,1);
  else{PJX.splice(k,1);if(c){const l=pjListaDe(c.id),m=l.filter(x=>!x||x.id!==id);if(m.length!==l.length)try{Store.campaigns.writeIn(c.id,PJCKEY,JSON.stringify(m));}catch{}}}
  PJ.push(r.f);
  cambiosPuerta().aplicar({yaPuesto:true,origen:'hoja',efectos:['arreglo','persistir','combate','mesa','pantalla']});
  try{grpSync();}catch{}   // quien lo llevaba en el grupo queda libre para elegir otro
  toast(T('Ha vuelto a Mis personajes'));return true;
}
/* Borrar una campaña (Opciones › Borrar o el gestor de campañas): sus personajes NO se borran. Cada uno vuelve a «Mis personajes» como libre,
   con su id, su progreso y su diario (Ficha.quitar, como pjQuitar); también los que solo estaban en la lista de fichas de esa campaña
   (camp-fichas-v1), que si no se perderían con ella. ajeno(f): los que hay que sacar de este dispositivo en vez de soltarlos (personajes de un
   jugador que, en la cuenta, vuelven a él: el máster deja de poder leerlos). No toca la cuenta: allí, al borrar la campaña, la columna
   campana_id se pone a null sola (supabase/personajes.sql: on delete set null). solo: no cambia nada, solo cuenta. Devuelve cuántos suelta
   (y en o.cuenta.ajenos, cuántos saca por ajenos). */
function pjLiberarDeCampana(cid,o){
  o=o||{};if(!pjCargado)pjLoad();
  const C=Store.campaigns,c=C.list().find(x=>x.id===cid);if(!c)return 0;
  const rid=C.remote(cid),act=cid===C.active(),ajeno=typeof o.ajeno==='function'?o.ajeno:()=>false;
  const de=(f,enPJC)=>!!f&&((act&&enPJC)||(f.origen==='campana'&&((f.campana&&f.campana===cid)||(!!rid&&f.campanaR===rid))));
  const ctx={...pjCtx(),nombreCampana:pjCampNom(c)};
  const suelta=f=>{const q=Ficha.quitar(f.origen==='campana'?f:{...f,origen:'campana'},ctx);return q.ok?q.f:null;};   // una ficha de la lista antigua sin origen también es de la campaña
  const ids=new Set([...PJ,...PJC,...PJX].map(f=>f&&f.id)),sueltas=[];let n=0,fuera=0;
  for(const arr of [PJC,PJX])for(let i=arr.length-1;i>=0;i--){const f=arr[i];if(!de(f,arr===PJC))continue;
    if(ajeno(f)){fuera++;if(!o.solo)arr.splice(i,1);continue;}
    const g=suelta(f);if(!g)continue;n++;if(!o.solo){arr.splice(i,1);sueltas.push(g);}}
  for(const x of pjListaDe(cid)){const f=Ficha.norm(x);if(!f||ids.has(f.id)||ajeno(f))continue;ids.add(f.id);
    const g=suelta(f);if(!g)continue;n++;if(!o.solo)sueltas.push(g);}
  if(o.cuenta&&typeof o.cuenta==='object')o.cuenta.ajenos=fuera;
  if(o.solo||(!sueltas.length&&!fuera))return n;
  PJ.push(...sueltas);
  cambiosPuerta().aplicar({yaPuesto:true,origen:'hoja',efectos:['arreglo','persistir','combate','mesa','pantalla']});
  try{grpSync();}catch{}
  return n;
}
/* Botones de la hoja: «Unir a esta campaña» (libre y con campaña activa), «Unir a…» (desplegable con las campañas del dispositivo) y, si está
   unido, «Quitar de la campaña» (pide confirmación; no para un jugador en una campaña cerrada, que solo la lee). Solo campañas abiertas. */
function pjUnirHTML(f){
  if(f.origen==='campana'||PJC.some(x=>x.id===f.id))return PJC.some(x=>x.id===f.id)&&campSoloLectura()?'':'<button type="button" class="btn" data-act="pjquitar" data-id="'+esc(f.id)+'" data-confirm title="'+esc(T('Quitar de la campaña: vuelve a «Mis personajes» con su progreso'))+'">'+esc(T('Quitar de la campaña'))+'</button>';
  const cs=pjCampsUnibles();
  return (pjActUnible()?'<button type="button" class="btn" data-act="pjunir">'+esc(T('Unir a esta campaña'))+'</button>':'')
    +(cs.length?'<label class="pjunir">'+esc(T('Unir a…'))+' <select id="pjunir-c" aria-label="'+esc(T('Campaña a la que unirlo'))+'"><option value="">'+esc(T('Elige campaña'))+'</option>'
      +cs.map(c=>'<option value="'+esc(c.id)+'" class="noi18n">'+esc(pjCampNom(c))+'</option>').join('')+'</select></label><button type="button" class="btn" data-act="pjunirsel">'+esc(T('Unir'))+'</button>':'');
}
/* Entregar (solo el máster, a un personaje libre): pasa a ser de la cuenta de uno de sus jugadores (dueno = su uid), esté o no en una campaña, o
   vuelve a ser suyo con uid ''. No se une a ninguna campaña. Lo que lo permite en la cuenta es el disparador de supabase/personajes.sql (el dueño
   actual se lo da a otro; el DM que lo creó, a uno de sus jugadores). Devuelve si cambió. */
function pjEntregar(id,uid){
  if(!pjCargado)pjLoad();
  const i=PJ.findIndex(x=>x.id===id);if(i<0){toast(T(PJERR.no_existe));return false;}
  const o=uid?jugadoresConCuenta().find(x=>x.uid===uid):null;
  if(uid&&!o&&PJ[i].dueno!==uid){toast(T('Ese jugador no está en tu lista'));return false;}
  if((PJ[i].dueno||'')===uid){toast(T('Ya estaba así'));return false;}
  PJ[i]={...PJ[i],dueno:uid};
  cambiosPuerta().aplicar({yaPuesto:true,origen:'hoja',efectos:['arreglo','persistir','combate','mesa','pantalla']});
  toast(uid?T('Entregado a')+' '+(o?o.n:T('otra cuenta')):T('Vuelve a ser tuyo'));return true;
}
/* «Entregar a…» en la hoja: solo el máster y solo un personaje libre (el unido a una campaña se asigna en el Grupo). Los jugadores salen de
   jugadoresConCuenta (el grupo de la campaña activa y los que dio de alta él, estén o no en una campaña). */
function pjEntregarHTML(f){
  if(esJug()||SB_DM===false||f.origen==='campana'||PJC.some(x=>x.id===f.id))return '';
  const js=jugadoresConCuenta();if(!js.length&&!f.dueno)return '';
  const ops=js.some(x=>x.uid===f.dueno)||!f.dueno?js:[...js,{uid:f.dueno,n:T('Otra cuenta'),usuario:''}];
  return '<label class="pjunir">'+esc(T('Entregar a…'))+' <select id="pjentregar-j" aria-label="'+esc(T('Jugador al que entregarlo'))+'"><option value="">'+esc(T('Nadie (para mí)'))+'</option>'
    +ops.map(o=>'<option value="'+esc(o.uid)+'"'+(f.dueno===o.uid?' selected':'')+' class="noi18n">'+esc(o.n+(o.usuario&&o.usuario!==o.n?' ('+o.usuario+')':''))+'</option>').join('')
    +'</select></label><button type="button" class="btn" data-act="pjentregar" title="'+esc(T('Pasa a ser del jugador y le aparece en su cuenta, aunque no esté en la campaña'))+'">'+esc(T('Entregar'))+'</button>';
}
/* D9: una fila del libro de la lista (antes, la tarjeta pjCard): enlace a su hoja con la marca de color de su clase, el retrato o icono, nombre,
   «Clase N · especie», etiquetas (estado, método, cambios pendientes, quién lo lleva) y PG */
const pjlTxt=f=>fold([f.nombre,pjCls(f),f.especie].filter(Boolean).join(' '));
function pjFila(f){
  const mx=Ficha.hpMax(f),pct=mx?Math.max(0,Math.min(100,Math.round(100*f.hp/mx))):0,camp=f.origen==='campana',d=camp?Grupos.dueno(GRP,f):null,muerto=Ficha.muerto(f);
  const rt0=Ficha.retratoActual(f);
  const tags=(f.metodo?'<span class="pjtag">'+esc(T(f.metodo==='prefab'?'Prefabricado':'Constructor rápido'))+'</span>':'')+(camp&&f.estado!=='activo'?'<span class="pjtag pjtag-'+f.estado+'">'+esc(T(PJEST[f.estado]))+'</span>':'')
    +(camp&&f.pendientes.length&&PJROL==='dm'?'<span class="pjtag pjtag-pend">'+f.pendientes.length+' '+esc(T(f.pendientes.length===1?'cambio pendiente':'cambios pendientes'))+'</span>':'')
    +(d?'<span class="pcsub">'+esc(T('Lo lleva'))+' <span class="noi18n">'+esc(d.m.n)+'</span></span>':'');
  return '<a class="pl-fila'+(muerto?' pl-muerto':camp&&f.estado!=='activo'?' pl-apagado':'')+'" href="#personajes/'+esc(f.id)+'" data-pl-clase="'+esc(f.niveles[0]?f.niveles[0].c:'')+'" style="--pj:'+pjCol(f)+'">'
    +'<span class="pl-av'+(rt0.tok?' pl-tok':'')+'">'+(rt0.tok?'<img src="'+esc(rt0.tok)+'" alt="">':pjClsIco(f))+'</span>'
    +'<span class="pl-tx"><span class="pl-nm"><b class="noi18n">'+esc(f.nombre)+'</b>'+(muerto?'<span class="pjtag pjmuertotag">'+esc(T('Muerto'))+'</span>':'')+'</span>'
    +'<small>'+esc(pjCls(f))+(f.especie?' · '+esc(f.especie):'')+'</small>'+(tags?'<span class="pl-tags">'+tags+'</span>':'')+'</span>'
    +'<span class="pl-pg" title="'+esc(T('Puntos de golpe'))+'"><b>'+f.hp+'</b><span>/'+mx+' '+esc(T('PG'))+'</span><i class="pjhp mini"><i class="'+pjHpCls(pct)+'" style="width:'+pct+'%"></i></i></span></a>';
}
/* La campaña (o one-shot) a la que está unido un personaje, con su NOMBRE, bajo su fila de «Mis personajes»: si es otra campaña del dispositivo,
   la etiqueta cambia a ella y abre su hoja; si la campaña no está en el dispositivo, se puede quitar de ella desde aquí. Libre: nada. */
function pjChip(f){
  if(!f||f.origen!=='campana')return '';
  const c=pjCampDe(f),txt=pjCampNombre(f)+' · '+T('Nv')+' '+Ficha.nivel(f)+(f.estado!=='activo'?' · '+T(PJEST[f.estado]):''),cls='pjchip'+(f.estado!=='activo'?' pjapagado':'');
  return '<div class="pjcopias"><span class="pcsub">'+esc(T('Unido a'))+'</span>'
    +(!c?'<span class="'+cls+' noi18n">'+esc(txt)+'</span><button type="button" class="btn sm" data-act="pjquitar" data-id="'+esc(f.id)+'" data-confirm title="'+esc(T('Quitar de la campaña: vuelve a «Mis personajes» con su progreso'))+'">'+esc(T('Quitar de la campaña'))+'</button>'
      :c.id===Store.campaigns.active()?'<a class="'+cls+' noi18n" href="#personajes/'+esc(f.id)+'">'+esc(txt)+'</a>'
      :'<button type="button" class="'+cls+' noi18n" data-act="pjircamp" data-camp="'+esc(c.id)+'" data-id="'+esc(f.id)+'" title="'+esc(T('Cambiar a esa campaña y abrir su hoja'))+'">'+esc(txt)+'</button>')+'</div>';
}
function pjCambiosHTML(){
  if(esJug())return '';
  const c=pjCambios();if(!c.ev.length&&!c.pend)return '';
  let visto=0;try{visto=+Store.get(PJ_VISTO)||0;}catch{}
  return '<div class="pjbox pjcambios"><h3>'+esc(T('Cambios de los jugadores'))+(c.pend?' <span class="pjtag pjtag-pend">'+c.pend+' '+esc(T('por aprobar'))+'</span>':'')+'</h3>'
   +(c.ev.length?'<ul class="pjlist">'+c.ev.slice(0,12).map(x=>'<li'+(x.r.t>visto?' class="nuevo"':'')+'><span style="flex:1 1 240px;min-width:0"><small class="pcsub noi18n">'+esc(new Date(x.r.t).toLocaleString())+'</small><br><a href="#personajes/'+esc(x.f.id)+'" class="noi18n">'+esc(x.f.nombre)+'</a>: <span class="noi18n">'+esc(x.r.a+(x.r.d?' · '+x.r.d:''))+'</span></span></li>').join('')+'</ul>'
     +(c.nuevos?'<button type="button" class="btn sm" data-act="pjvisto">'+esc(T('Marcar como vistos'))+'</button>':''):'')
   +'</div>';
}
/* D9: la lista de Personajes es un libro (clases pl-, zona del estilo base: el cuero de la hoja). Izquierda, «El grupo»: búsqueda, «+ Nuevo personaje»
   y las secciones (En esta campaña, Caídos y retirados, y Mis personajes: los libres y los unidos a otras campañas, cada uno con su campaña). Derecha, el
   panel de la cinta abierta: Resumen (cifras, grupo, último abierto con «Abrir su hoja», criterio de subida y atajos) y, solo máster, Máster
   (vista previa de jugador, cambios de los jugadores y permisos). Sin personajes, el selector de método se abre solo (pjRoute) y, si se cancela,
   el libro sale vacío. Lo que se teclea en la búsqueda y la cinta abierta se recuerdan al repintar (pjlQ, pjlCinta) */
let pjlCinta='resumen',pjlQ='',pjlBaja=false;
const PJL_CINTAS=[['resumen','Resumen','people'],['master','Máster','shield']];
function pjListHTML(){
  grpSync();
  const vj=Store.campaigns.vista(),crit=pjCriterio(),activos=PJC.filter(f=>f.estado==='activo'&&(!vj||f.id===vj.pj)),baja=PJC.filter(f=>f.estado!=='activo');
  const mios=[...PJ,...PJX],jug=Store.campaigns.rol()==='jugador',dm=PJROL==='dm',camp=nombreCampVisible()||T('Sin campaña');   // sin copias: cada personaje sale una sola vez
  if(jug&&pjlCinta==='master')pjlCinta='resumen';
  const cj=jug?{pend:0}:pjCambios(),total=activos.length+baja.length+mios.length;
  const ult=(()=>{let id='';try{id=Store.root.get('pj-ultimo')||'';}catch{}return id?pjGet(id):null;})();
  const li=(f,extra)=>'<li data-pl-t="'+esc(pjlTxt(f))+'">'+pjFila(f)+(extra||'')+'</li>';
  const izq='<section class="pl-pagina pl-izq" aria-label="'+esc(T('El grupo'))+'"><div class="pl-cab"><span class="pl-emb" aria-hidden="true">'+ic('people')+'</span><p class="pl-miga">'+esc(T('Personajes'))+' ›</p><h3 class="pl-titulo">'+esc(T('El grupo'))+'</h3></div>'
    +'<div class="pl-herr"><input id="pl-q" type="search" value="'+esc(pjlQ)+'" placeholder="'+esc(T('Nombre, clase o especie'))+'" aria-label="'+esc(T('Buscar personajes'))+'" autocomplete="off"><button type="button" class="btn primary pl-nuevo" data-act="pjnew" title="'+esc(T('Nuevo personaje'))+'">+ <span>'+esc(T('Nuevo personaje'))+'</span></button></div>'
    +'<p class="pl-cuenta" id="pl-n" aria-live="polite">'+total+' '+esc(T(total===1?'personaje':'personajes'))+'</p>'
    +'<div class="pl-cuerpo" id="pl-cuerpo">'
    +'<section class="pl-sec"><h4>'+esc(T('En esta campaña'))+' <span class="pcsub noi18n">'+esc(camp)+'</span></h4>'
    +(activos.length?'<ul class="pl-lista">'+activos.map(f=>li(f)).join('')+'</ul>':'<p class="pcsub">'+esc(T('Aún no hay personajes en esta campaña.'))+'</p>')+'</section>'
    +(baja.length?'<details class="pl-baja"'+(pjlBaja?' open':'')+'><summary>'+esc(T('Caídos y retirados'))+' ('+baja.length+')</summary><ul class="pl-lista">'+baja.map(f=>li(f)).join('')+'</ul></details>':'')
    +'<section class="pl-sec"><h4>'+esc(T('Mis personajes'))+'</h4>'
    +(mios.length?'<ul class="pl-lista">'+mios.map(f=>li(f,pjChip(f))).join('')+'</ul>':'<p class="pcsub">'+esc(T(PJC.length?'No hay personajes fuera de esta campaña.':'Todavía no has creado ninguno.'))+'</p>')+'</section>'
    +'<p class="pcsub pl-sinres" id="pl-sinres" hidden>'+esc(T('Ningún personaje coincide con la búsqueda.'))+'</p></div></section>';
  const cifras=[['Activos',activos.length],['Caídos y retirados',baja.length],['Mis personajes',mios.length]];
  const nvs=activos.map(f=>Ficha.nivel(f)).filter(n=>n>0);
  if(nvs.length)cifras.push(['Nivel medio',(nvs.reduce((a,b)=>a+b,0)/nvs.length).toFixed(1).replace(/\.0$/,'')]);
  const resumen='<p class="pl-rotulo">'+esc(T('Personajes'))+' · <span class="noi18n">'+esc(camp)+'</span></p><h3 class="pl-nombre">'+esc(T('Resumen del grupo'))+'</h3>'
    +'<dl class="pl-cifras">'+cifras.map(c=>'<div><dt>'+esc(T(c[0]))+'</dt><dd>'+c[1]+'</dd></div>').join('')+'</dl>'
    +(activos.length?'<ul class="pl-grupo">'+activos.map(f=>'<li><a href="#personajes/'+esc(f.id)+'" style="--pj:'+pjCol(f)+'" class="noi18n">'+esc(f.nombre)+'</a></li>').join('')+'</ul>':'')
    +(ult?'<div class="pl-ult"><p class="pl-rotulo">'+esc(T('Último abierto'))+'</p><p class="pl-ult-n"><b class="noi18n">'+esc(ult.f.nombre)+'</b> <small>'+esc(pjCls(ult.f))+'</small></p><a class="btn primary" href="#personajes/'+esc(ult.f.id)+'">'+esc(T('Abrir su hoja'))+'</a></div>'
      :total?'<div class="pl-ult"><p class="pcsub">'+esc(T('Elige un personaje de la lista para abrir su hoja.'))+'</p></div>':'<div class="pl-ult"><p class="pcsub">'+esc(T('Todavía no hay ninguna hoja que abrir: crea tu primer personaje.'))+'</p></div>')
    +'<label class="pl-crit">'+esc(T('Las subidas de nivel se dan por'))+' <select data-pjcfg><option value="hito"'+(crit==='hito'?' selected':'')+'>'+esc(T('Hito'))+'</option><option value="xp"'+(crit==='xp'?' selected':'')+'>'+esc(T('Experiencia'))+'</option></select></label>'
    +'<div class="pl-acc"><button type="button" class="btn primary" data-act="pjnew">+ '+esc(T('Nuevo personaje'))+'</button><button type="button" class="btn" data-act="pjimport">'+esc(T('Importar'))+'</button><button type="button" class="btn" data-act="pjprintblank">'+esc(T('Hoja en blanco'))+'</button></div>';
  const master='<p class="pl-rotulo">'+esc(T('Solo máster'))+'</p><h3 class="pl-nombre">'+esc(T('Acciones de máster'))+'</h3>'
    +'<label class="pjver pl-vista">'+esc(T('Vista previa'))+' <select data-pjrol><option value="dm"'+(dm?' selected':'')+'>'+esc(T('Máster'))+'</option><option value="jugador"'+(dm?'':' selected')+'>'+esc(T('Como jugador'))+'</option></select></label>'
    +(dm?pjCambiosHTML()+pjPermisosHTML():'<p class="pcsub">'+esc(T('Estás viendo la lista como la ve un jugador: vuelve a Máster para ver los cambios propuestos y los permisos.'))+'</p>');
  const cintas=PJL_CINTAS.filter(c=>c[0]!=='master'||!jug);
  const der='<section class="pl-pagina pl-der" id="pl-panel" role="tabpanel" aria-label="'+esc(T(PJL_CINTAS.find(c=>c[0]===pjlCinta)[1]))+'"><div class="pl-der-in">'+(pjlCinta==='master'&&!jug?master:resumen)+'</div><span class="pl-esquina" aria-hidden="true"></span></section>';
  return '<div class="pl-libro" data-pl-cinta="'+pjlCinta+'">'
    +'<div class="pl-cintas lgus" role="tablist" aria-label="'+esc(T('Secciones de la lista'))+'">'+cintas.map(c=>'<button type="button" class="pl-cinta lgu" role="tab" id="pl-t-'+c[0]+'" data-plcinta="'+c[0]+'" aria-selected="'+(pjlCinta===c[0])+'" aria-controls="pl-panel" tabindex="'+(pjlCinta===c[0]?'0':'-1')+'"><span class="pl-tela">'+lgIco(c[2])+esc(T(c[1]))+(c[0]==='master'&&cj.pend?'<b class="pl-tela-c">'+cj.pend+'</b>':'')+'</span></button>').join('')+'</div>'
    +'<div class="pl-cuero" aria-hidden="true"><i class="pl-cantonera pl-c1"></i><i class="pl-cantonera pl-c2"></i><i class="pl-cantonera pl-c3"></i><i class="pl-cantonera pl-c4"></i></div>'
    +'<div class="pl-lomo" aria-hidden="true"><span>'+esc(T('Personajes'))+'</span></div>'
    +'<div class="pl-pliego">'+izq+der+'</div></div>';
}
/* D9: lo que se escribe en la búsqueda filtra las filas sin repintar; una sección sin coincidencias se esconde y «Caídos y retirados» se abre si tiene alguna */
function pjlFiltra(){
  const c=$('#pl-cuerpo');if(!c)return;
  const q=fold(pjlQ),fs=[...c.querySelectorAll('li[data-pl-t]')];let n=0;
  for(const l of fs){const ok=!q||l.dataset.plT.includes(q);l.hidden=!ok;if(ok)n++;}
  for(const s of c.querySelectorAll('.pl-sec,.pl-baja')){const v=s.querySelectorAll('li[data-pl-t]:not([hidden])').length;s.hidden=!!q&&!v;if(q&&v&&s.matches('.pl-baja'))s.open=true;}
  const sr=$('#pl-sinres');if(sr)sr.hidden=!q||n>0;
  const cu=$('#pl-n');if(cu)cu.textContent=(q?n+' '+T('de')+' ':'')+fs.length+' '+T(fs.length===1?'personaje':'personajes');
}
/* La cinta con ←/→/↑/↓ (patrón de pestañas) y el clic; la búsqueda; el desplegable de «Caídos y retirados» */
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-plcinta]');if(!b||!b.closest('#view-personajes'))return;
  pjlCinta=b.dataset.plcinta;pjRender();const n=$('#pl-t-'+pjlCinta);if(n)n.focus();
});
document.addEventListener('keydown',e=>{
  const b=e.target.closest&&e.target.closest('[data-plcinta]');if(!b||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
  const l=[...b.parentElement.querySelectorAll('[data-plcinta]')],i=l.indexOf(b),n=e.key==='Home'?0:e.key==='End'?l.length-1:(i+(/Right|Down/.test(e.key)?1:-1)+l.length)%l.length;
  e.preventDefault();l[n].click();
});
document.addEventListener('input',e=>{const el=e.target;if(el&&el.id==='pl-q'){pjlQ=el.value;pjlFiltra();}});
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.matches&&d.matches('details.pl-baja'))pjlBaja=d.open;},true);
/* Qué puede cambiar el jugador en esta campaña. */
function pjPermisosHTML(){
  const P=pjPoliticas();
  return '<details class="pjbox pjperm"><summary>'+esc(T('Permisos de los jugadores'))+'</summary><p class="pcsub">'+esc(T('Libre: lo cambia el jugador y queda en el registro. Con aprobación: queda pendiente hasta que lo aceptes. Bloqueado: solo tú.'))+'</p><div class="pjpermg">'
   +Object.keys(PJGRUPO).map(g=>'<label>'+esc(T(PJGRUPO[g]))+'<select data-pjperm="'+g+'">'+Ficha.POLITICAS.map(v=>'<option value="'+v+'"'+(P[g]===v?' selected':'')+'>'+esc(T(PJPOL[v]))+'</option>').join('')+'</select></label>').join('')+'</div></details>';
}
/* Resumen legible de un cambio propuesto. */
function pjResumen(x){
  const nom=l=>l.map(i=>i.n+(i.q>1?' ×'+i.q:'')).join(', ');
  if(x.c==='inventario'){const a=x.antes||[],d=x.despues||[],nuevos=d.filter(i=>!a.some(j=>j.id===i.id)),quitados=a.filter(i=>!d.some(j=>j.id===i.id)),cambia=d.filter(i=>a.some(j=>j.id===i.id&&j.q!==i.q));
    return [nuevos.length?'+ '+nom(nuevos):'',quitados.length?'− '+nom(quitados):'',cambia.length?cambia.map(i=>i.n+' → ×'+i.q).join(', '):''].filter(Boolean).join(' · ');}
  if(x.c==='mon')return Ficha.MON.filter(k=>(x.antes||{})[k]!==(x.despues||{})[k]).map(k=>k.toUpperCase()+': '+((x.antes||{})[k]||0)+' → '+((x.despues||{})[k]||0)).join(' · ');
  if(x.c==='conjuros'){const a=x.antes||[],d=x.despues||[];return [d.filter(n=>!a.includes(n)).map(n=>'+ '+n).join(', '),a.filter(n=>!d.includes(n)).map(n=>'− '+n).join(', ')].filter(Boolean).join(' · ');}
  if(x.c==='niveles')return T('Nivel')+' '+(x.antes||[]).length+' → '+(x.despues||[]).length;
  if(x.c==='car')return Ficha.AB.filter(a=>(x.antes||{})[a]!==(x.despues||{})[a]).map(a=>T(ABK[a])+' '+(x.antes||{})[a]+' → '+(x.despues||{})[a]).join(' · ');
  if(x.c==='dotes'){const a=x.antes||[],d=x.despues||[];return d.filter(n=>!a.includes(n)).map(n=>'+ '+n).join(', ');}
  if(x.c==='vis')return T('Visión y sentidos')+': '+(Ficha.visTxt(x.antes,true)||T('automático'))+' → '+(Ficha.visTxt(x.despues,true)||T('automático'));
  if(typeof x.despues==='object')return T(PJGRUPO[Ficha.GRUPO_DE[x.c]]||x.c);
  return x.c+': '+String(x.antes)+' → '+String(x.despues);
}
/* Cambios propuestos: el máster los acepta o rechaza; el jugador ve los suyos y puede retirarlos. */
function pjPendientesHTML(f){
  if(f.origen!=='campana'||!f.pendientes.length)return '';
  const dm=PJROL==='dm';
  return '<div class="pjbox pjpend"><h3>'+esc(T(dm?'Cambios propuestos por el jugador':'Pendiente de aprobación'))+' <span class="pjtag pjtag-pend">'+f.pendientes.length+'</span></h3><ul class="pjlist">'
   +f.pendientes.map(p=>'<li><span style="flex:1 1 240px;min-width:0"><small class="pcsub noi18n">'+esc(new Date(p.t).toLocaleString())+(p.por?' · '+esc(p.por):'')+'</small><br>'+p.partes.map(x=>'<span class="noi18n">'+esc(pjResumen(x))+'</span>').join('<br>')+(dm&&Ficha.conflictos(f,p).length?'<br><small class="pjwarn">⚠ '+esc(T('Lo aprobado cambió después de proponerlo: aceptar sustituye ese cambio.'))+'</small>':'')+'</span>'
     +(dm?'<button type="button" class="btn sm primary" data-act="pjaceptar" data-id="'+esc(p.id)+'">'+esc(T('Aceptar'))+'</button><button type="button" class="btn sm danger" data-act="pjrechazar" data-id="'+esc(p.id)+'">'+esc(T('Rechazar'))+'</button>'
       :'<button type="button" class="btn sm" data-act="pjretirar" data-id="'+esc(p.id)+'">'+esc(T('Retirar'))+'</button>')+'</li>').join('')+'</ul>'
   +(dm&&f.pendientes.length>1?'<div class="pjrow"><button type="button" class="btn sm primary" data-act="pjaceptartodo">'+esc(T('Aceptar todo'))+'</button><button type="button" class="btn sm" data-act="pjrechazartodo" data-confirm>'+esc(T('Rechazar todo'))+'</button></div>':'')+'</div>';
}
/* ---- Cambios de jugadores (#cambios-jugadores, solo máster): todas las propuestas de la campaña, por personaje, campo a campo ----
   Cada propuesta guarda el valor aprobado al proponerla («antes») y el propuesto («después»); no guarda motivo ni texto del jugador. */
const CJ_CAMPO={hp:'PG',temp:'PG temporales',muertes:'Salvaciones de muerte',muerte:'Salvaciones de muerte',agot:'Agotamiento',insp:'Inspiración',defensas:'Defensas',ca:'CA',vel:'Velocidad',vis:'Visión y sentidos',
  ataques:'Ataques',rasgos:'Rasgos',otras:'Otras competencias',xp:'Experiencia',concedidas:'Niveles concedidos',niveles:'Nivel',car:'Características',dotes:'Dotes',habil:'Habilidades',
  salvac:'Salvaciones',eleg:'Elecciones de clase',pgn:'PG por nivel',nombre:'Nombre',especie:'Especie',trasfondo:'Trasfondo',subclase:'Subclase',tamano:'Tamaño',lin:'Linaje',ret:'Retrato',
  mntImg:'Imagen de montura',libros:'Libros',notas:'Notas',pers:'Personalidad e historia',rsinc:'Notas',esinc:'Notas',inventario:'Inventario',mnt:'Monturas',mon:'Monedas',conjuros:'Conjuros',magia:'Magia',
  dgUsados:'Dados de golpe gastados',slotsUsados:'Espacios de conjuro gastados',slotsMas:'Espacios de conjuro creados',pactUsados:'Espacios de pacto gastados',recursos:'Recursos',activos:'Efectos activos',maestrias:'Maestrías con armas',
  maesCambio:'Cambio de maestría',formas:'Formas',dec:'Decisiones pendientes'};
function cjFecha(t){
  const d=new Date(t),m=Math.max(0,Math.round((Date.now()-t)/60000)),p=n=>String(n).padStart(2,'0');
  const rel=m<1?T('ahora mismo'):m<60?T('hace')+' '+m+' min':m<1440?T('hace')+' '+Math.round(m/60)+' h':T('hace')+' '+Math.round(m/1440)+' '+T(Math.round(m/1440)===1?'día':'días');
  return '<time datetime="'+esc(d.toISOString())+'">'+esc(rel)+' · '+d.getDate()+'/'+(d.getMonth()+1)+'/'+d.getFullYear()+' '+p(d.getHours())+':'+p(d.getMinutes())+'</time>';
}
/* Un valor suelto, legible: sí/no, números, texto recortado, listas por nombre. */
function cjValor(v){
  if(v==null||v==='')return '—';
  if(typeof v==='boolean')return v?T('Sí'):T('No');
  if(typeof v==='number'||typeof v==='string'){const s=String(v);return s.length>90?s.slice(0,88)+'…':s;}
  if(Array.isArray(v))return v.length?v.map(cjNombre).join(', ').slice(0,120):'—';
  const k=Object.keys(v).filter(x=>v[x]!=null&&v[x]!==''&&v[x]!==0&&v[x]!==false);return k.length?k.map(x=>x+' '+cjValor(v[x])).join(', ').slice(0,120):'—';
}
const cjNombre=i=>typeof i==='string'||typeof i==='number'?String(i):i&&(i.n||i.nombre||i.name||i.t)?String(i.n||i.nombre||i.name||i.t)+(i.q>1?' ×'+i.q:''):JSON.stringify(i).slice(0,40);
/* Una fila «etiqueta: antes → después»; lo de dentro ya viene escapado. */
const cjFila=(et,html)=>'<li class="cj-campo"><span class="cj-et noi18n">'+esc(et)+'</span><span class="cj-val noi18n">'+html+'</span></li>';
const cjPasa=(a,d)=>'<del>'+esc(a)+'</del><span aria-hidden="true">→</span><ins>'+esc(d)+'</ins>';
/* Diferencia de dos listas por id (o por nombre): lo que entra, lo que sale y lo que cambia de cantidad. */
function cjLista(a,d){
  a=Array.isArray(a)?a:[];d=Array.isArray(d)?d:[];
  const k=i=>i&&typeof i==='object'?(i.id||cjNombre(i).replace(/ ×\d+$/,'')):String(i),ka=new Map(a.map(i=>[k(i),i])),kd=new Map(d.map(i=>[k(i),i]));
  const out=[];
  for(const [id,i] of kd){const v=ka.get(id);
    if(!v)out.push('<ins>+ '+esc(cjNombre(i))+'</ins>');
    else if(JSON.stringify(v)!==JSON.stringify(i)){const qa=+v.q||1,qd=+i.q||1;out.push(qa!==qd?'<span>'+esc(cjNombre({...i,q:0}))+' '+cjPasa('×'+qa,'×'+qd)+'</span>':'<span>'+esc(cjNombre(i))+' <ins>'+esc(T('modificado'))+'</ins></span>');}}
  for(const [id,i] of ka)if(!kd.has(id))out.push('<del class="cj-quita">− '+esc(cjNombre(i))+'</del>');
  return out.length?out.join(''):'<span class="pcsub">'+esc(T('reordenado'))+'</span>';
}
/* Las filas de una parte de la propuesta. */
function cjParteHTML(x){
  const et=T(CJ_CAMPO[x.c]||x.c),a=x.antes,d=x.despues;
  if(x.c==='car')return Ficha.AB.filter(k=>(a||{})[k]!==(d||{})[k]).map(k=>cjFila(T(ABK[k]),cjPasa((a||{})[k]??'—',(d||{})[k]??'—'))).join('')||cjFila(et,'<span class="pcsub">'+esc(T('sin cambios visibles'))+'</span>');
  if(x.c==='mon')return cjFila(et,Ficha.MON.filter(k=>((a||{})[k]||0)!==((d||{})[k]||0)).map(k=>'<span>'+k.toUpperCase()+' '+cjPasa((a||{})[k]||0,(d||{})[k]||0)+'</span>').join('')||'—');
  if(x.c==='niveles'){const cl=l=>Object.entries(Ficha.clases({niveles:Array.isArray(l)?l:[]})).map(([c,n])=>T(CLSN[c]||c)+' '+n).join(' / ')||T('Sin clase');
    return cjFila(et,cjPasa((Array.isArray(a)?a.length:0)+' ('+cl(a)+')',(Array.isArray(d)?d.length:0)+' ('+cl(d)+')'));}
  if(Array.isArray(a)||Array.isArray(d))return cjFila(et,cjLista(a,d));
  if(x.c==='vis')return cjFila(et,cjPasa(Ficha.visTxt(a,true)||T('automático'),Ficha.visTxt(d,true)||T('automático')));
  if((a&&typeof a==='object')||(d&&typeof d==='object')){
    const ks=[...new Set([...Object.keys(a||{}),...Object.keys(d||{})])].filter(k=>JSON.stringify((a||{})[k])!==JSON.stringify((d||{})[k]));
    return cjFila(et,ks.length?ks.slice(0,8).map(k=>'<span>'+esc(k)+' '+cjPasa(cjValor((a||{})[k]),cjValor((d||{})[k]))+'</span>').join(''):'—');}
  return cjFila(et,cjPasa(cjValor(a),cjValor(d)));
}
function cjRender(){
  const L=$('#cj-lista'),N=$('#cj-count');if(!L)return;
  if(esJug()){L.innerHTML='';if(N)N.textContent='';return;}
  try{grpSync();}catch{}
  const c=pjCambios(),fs=PJC.filter(f=>f.origen==='campana'&&f.pendientes.length);
  if(N)N.textContent=c.pend+' '+T('por aprobar')+(c.nuevos?' · '+c.nuevos+' '+T(c.nuevos===1?'nuevo':'nuevos'):'');
  const jug=f=>{const d=Grupos.dueno(GRP,f);return d?d.m.n:'';};
  let h=fs.length?fs.map(f=>{const j=jug(f);
    return '<section class="pjbox pjpend cj-pj" aria-labelledby="cj-pj-'+esc(f.id)+'"><div class="cj-pjcab"><h3 id="cj-pj-'+esc(f.id)+'"><a class="noi18n" href="#personajes/'+esc(f.id)+'">'+esc(f.nombre||T('Sin nombre'))+'</a></h3>'
      +'<span class="pcsub noi18n">'+esc(pjCls(f))+' · '+esc(T('Nv'))+' '+Ficha.nivel(f)+'</span><span class="pcsub">'+esc(T('Jugador'))+': <b class="noi18n">'+esc(j||T('sin asignar'))+'</b></span>'
      +'<span class="pjtag pjtag-pend">'+f.pendientes.length+' '+esc(T('por aprobar'))+'</span></div>'
      +f.pendientes.map(p=>'<div class="cj-prop"><div class="cj-meta"><span>'+esc(T('Propone'))+' <b class="noi18n">'+esc(p.por==='Jugador'&&j?j:(p.por||T('Jugador')))+'</b></span>'+cjFecha(p.t)+'</div>'
        +'<ul class="cj-campos">'+p.partes.map(cjParteHTML).join('')+'</ul>'
        +(Ficha.conflictos(f,p).length?'<small class="pjwarn">⚠ '+esc(T('Lo aprobado cambió después de proponerlo: aceptar sustituye ese cambio.'))+'</small>':'')
        +'<div class="cj-acc"><button type="button" class="btn sm primary" data-act="cjaceptar" data-f="'+esc(f.id)+'" data-id="'+esc(p.id)+'">'+esc(T('Aceptar'))+'</button>'
        +'<button type="button" class="btn sm danger" data-act="cjrechazar" data-f="'+esc(f.id)+'" data-id="'+esc(p.id)+'">'+esc(T('Rechazar'))+'</button></div></div>').join('')
      +(f.pendientes.length>1?'<div class="cj-acc"><button type="button" class="btn sm primary" data-act="cjaceptartodo" data-f="'+esc(f.id)+'" data-confirm>'+esc(T('Aceptar todo'))+'</button>'
        +'<button type="button" class="btn sm" data-act="cjrechazartodo" data-f="'+esc(f.id)+'" data-confirm>'+esc(T('Rechazar todo'))+'</button></div>':'')+'</section>';}).join('')
    :'<div class="pjbox cj-vacio"><b>'+esc(T('Nada pendiente'))+'</b><span class="pcsub">'+esc(T('Cuando un jugador proponga un cambio que necesite tu aprobación, aparecerá aquí.'))+'</span></div>';
  if(c.ev.length){let visto=0;try{visto=+Store.get(PJ_VISTO)||0;}catch{}
    h+='<details class="pjbox"'+(c.nuevos?' open':'')+'><summary>'+esc(T('Cambios libres recientes'))+(c.nuevos?' <span class="pjtag pjtag-pend">'+c.nuevos+' '+esc(T(c.nuevos===1?'nuevo':'nuevos'))+'</span>':'')+'</summary>'
      +'<p class="pcsub">'+esc(T('Lo que los jugadores cambian sin necesitar aprobación; queda en el registro de cada ficha.'))+'</p><ul class="pjlist">'
      +c.ev.slice(0,12).map(x=>'<li'+(x.r.t>visto?' class="nuevo"':'')+'><span style="flex:1 1 240px;min-width:0"><small class="pcsub">'+cjFecha(x.r.t)+'</small><br><a href="#personajes/'+esc(x.f.id)+'" class="noi18n">'+esc(x.f.nombre)+'</a>: <span class="noi18n">'+esc(x.r.a+(x.r.d?' · '+x.r.d:''))+'</span></span></li>').join('')+'</ul>'
      +(c.nuevos?'<button type="button" class="btn sm" data-act="pjvisto">'+esc(T('Marcar como vistos'))+'</button>':'')+'</details>';}
  L.innerHTML=h;
}
const pjPend=(f,...cs)=>f.pendientes&&f.pendientes.some(p=>p.partes.some(x=>cs.includes(x.c)))?' <span class="pjtag pjtag-pend">'+esc(T('pendiente'))+'</span>':'';
/* Relación del personaje con su campaña y su jugador (sin copias: un personaje libre no tiene versiones en campañas). */
function pjRelHTML(f){
  if(f.origen==='campana'){
    const d=Grupos.dueno(GRP,f);   // la ficha entera: con dueño (uid) manda el miembro de esa cuenta
    return '<div class="pjbox pjrel"><div class="pjrow"><span class="pjtag pjtag-'+f.estado+'">'+esc(T(PJEST[f.estado]))+'</span>'
      +'<span>'+esc(T('Campaña'))+': <span class="noi18n">'+esc(pjCampNombre(f))+'</span></span>'
      +'<span>'+esc(T('Jugador'))+': '+(d?'<span class="noi18n">'+esc(d.m.n)+'</span> <span class="pcsub noi18n">('+esc(d.g.n)+')</span>':'<span class="pcsub">'+esc(T('sin asignar'))+'</span>')+'</span>'
      +(f.estado==='activo'?'<button type="button" class="btn sm danger" data-act="pjestado" data-e="caido" data-confirm>'+esc(T('Ha caído'))+'</button><button type="button" class="btn sm" data-act="pjestado" data-e="retirado">'+esc(T('Retirar'))+'</button>'
        :'<button type="button" class="btn sm" data-act="pjestado" data-e="activo">'+esc(T('Reactivar'))+'</button>')+'</div></div>';
  }
  return '';
}
export function _set_pjAutoNuevo(v){return pjAutoNuevo=v;}
export function _set_pjReint(v){return pjReint=v;}   // solo los tests de navegador (cortan la espera de los datos de clase)
export {pjCambiarEstado,pjDiaAccesoHTML,pjAlCombate,pjProy,pjCtx,pjCfg,pjCfgSet,pjPoliticas,PJGRUPO,PJPOL,pjCriterio,pjGet,pjCommit,pjHpCls,pjEstado,pjCls,pjCol,pjClsIco,pjSgn,pjRoute,pjAutoNuevo,pjAbrirNuevo,pjReint,pjRender,pjMaxOn,pjMaxApi,pjMaxBoton,pjMax,PJEST,pjCampNom,pjCampDe,pjCampNombre,pjCampsUnibles,pjActUnible,pjUnir,pjQuitar,pjLiberarDeCampana,pjUnirHTML,pjEntregar,pjEntregarHTML,pjlTxt,pjFila,pjChip,pjCambiosHTML,pjlCinta,pjlQ,pjlBaja,PJL_CINTAS,pjListHTML,pjlFiltra,pjPermisosHTML,pjResumen,pjPendientesHTML,CJ_CAMPO,cjFecha,cjValor,cjNombre,cjFila,cjPasa,cjLista,cjParteHTML,cjRender,pjPend,pjRelHTML};
