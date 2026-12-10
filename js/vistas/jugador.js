import './compendio-rutas.js';
import {$,esc} from '../servicios/utilidades-iniciales.js';
import {allBest} from '../servicios/bestiario-datos.js';
import {state} from '../servicios/estado-combate.js';
import {combateEnCurso} from './combate.js';
import {fold,SPELL_LIST} from '../servicios/conjuros-datos.js';
import {pendAll} from './modulos-pantalla.js';
import {compList,LIBROS_CM,renderCompendio} from './compendio.js';
import {gkRender,gkTab} from './compendio-libros.js';
import {invArmas,renderInv} from './inventario.js';
import {renderCreatureView} from './compendio-criaturas.js';
import {renderSpellView} from './compendio-conjuros.js';
import {CTABS,renderCmNav,route,slugOf,viewOf} from './compendio-rutas.js';
import {renderFicha} from './paleta-comandos.js';
import {PJC,pjCargado,pjLoad} from './personajes-motor.js';
import {hbTodas,qrTodas} from './reglas.js';
/* ---- quien es jugador en la campaña: solo ve lo suyo y lo que no es spoiler (esto esconde y redirige; no es una barrera contra quien sepa abrir las herramientas del navegador) ---- */
function esJug(){return Store.campaigns.rol()==='jugador';}
/* Un jugador solo ve lo que viene en el Manual del Jugador (sin criaturas ni objetos mágicos): lo de la Guía del Máster, otros manuales o módulos del DM no. */
function modVeJug(md){return !esJug()||md.ref==='mdj'||md.id==='mdj'||fold(String(md.n||'')).includes('manual del jugador');}
const BLOQUE={campana:'campana',jugadores:'campana',encuentros:'campana',mesa:'campana',combate:'campana',personajes:'personajes',compendio:'compendio',armas:'compendio',criaturas:'compendio',conjuros:'compendio',ficha:'compendio',referencia:'compendio',homebrew:'compendio',utilidades:'utilidades',tablas:'utilidades',modulos:'utilidades',revision:'utilidades',cambios:'utilidades','cambios-jugadores':'personajes',diario:'personajes',cronica:'campana'};   // a qué bloque de la barra pertenece cada pantalla
function navSep(){const nv=$('.pagenav'),sep=nv&&nv.querySelector('.navsep');if(sep)sep.hidden=![...nv.querySelectorAll('a.sub.sv')].some(a=>!a.hidden);}
function navCombat(){const d=$('#nav-cbpill');if(!d)return;const w=$('main.wrap'),cb=combateEnCurso(),en=cb.n&&w&&w.hidden&&!esJug();   // el jugador no ve el combate: sin píldora
  // con un solo combate en curso, como siempre (la criatura en turno solo si es el mapa táctico en foco); con dos o más, cuántos
  d.hidden=!en;if(en){const c=state.active?state.creatures[state.turnIdx]:null;d.textContent=cb.n>1?cb.n+' combates en curso':T('Combate')+' · '+T('R')+cb.ronda+(c?' · '+c.name:'');d.title=T('Volver al combate')+' (C)';}
  // en el móvil la píldora no cabe: un punto rojo en el icono de Campaña (el CSS solo lo enseña ahí); su texto oculto completa el nombre del enlace
  const p=$('.pagenav a.main[href="#campana"] .navdot');if(p){p.hidden=!en;p.innerHTML=en?'<span class="sr-only">'+esc(cb.n>1?', '+cb.n+' combates en curso':', '+T('combate en curso en la ronda')+' '+cb.ronda)+'</span>':'';}}
const JUG_NO=['combate','encuentros','mesa','tablas','modulos','revision','cambios-jugadores'];   // pantallas que no son para el jugador
const ctabs=()=>esJug()?CTABS.filter(x=>x[0]!=='criaturas'&&x[0]!=='tablas'):CTABS;
function jugNav(){
  const j=esJug(),nav=document.querySelector('.pagenav');if(!nav)return;
  nav.querySelectorAll('a[href]').forEach(a=>{const h=a.getAttribute('href').slice(1);if(JUG_NO.includes(h)||h==='compendio/tablas')a.hidden=j;});   // D8: Tablas es el libro #compendio/tablas, solo del máster
  navSep();
  try{navCombat();}catch{}   // la píldora del combate tampoco es para el jugador
  document.querySelectorAll('#view-utilidades a.ucard[href]').forEach(a=>{const h=a.getAttribute('href').slice(1);if(a.id!=='hs-rvli'&&(JUG_NO.includes(h)||h==='compendio/tablas'))a.hidden=j;});
}
/* ---- avisos para el DM: lo que los jugadores han tocado en sus fichas ---- */
const PJ_VISTO='pj-visto-v1';
function pjCambios(){
  let visto=0;try{visto=+Store.get(PJ_VISTO)||0;}catch{}
  if(!pjCargado)pjLoad();
  const ev=[];let pend=0;
  for(const f of PJC){if(f.origen!=='campana')continue;pend+=f.pendientes.length;for(const r of f.registro)if(r.por==='Jugador')ev.push({f,r});}
  ev.sort((a,b)=>b.r.t-a.r.t);
  return {pend,ev,nuevos:ev.filter(x=>x.r.t>visto).length};
}
function pjAvisos(){
  const dm=!esJug(),c=dm?pjCambios():{pend:0,nuevos:0},b=$('#nav-pjb');
  if(b){b.hidden=!c.pend;b.textContent=c.pend||'';b.title=c.pend?c.pend+' '+T('cambios por aprobar'):'';}
  const h=$('#hs-cambios');if(h){h.innerHTML='';h.hidden=true;}   // la franja de la portada ya no se usa: el aviso vive en la Mesa del máster («Cambios de jugadores») y en la píldora Personajes
}
function vistaBar(){
  const v=Store.campaigns.vista(),b=$('#vistabar');if(!b)return;
  b.hidden=!v;if(v)b.firstElementChild.textContent=T('Estás viendo la app como')+' '+(v.n||T('un jugador'))+'. '+T('Sin sincronizar; lo que toques aquí queda en este dispositivo.');
}
function navRev(){try{vistaBar();}catch{}const a=$('#nav-rv');if(a)a.hidden=esJug()||!pendAll().length;try{jugNav();}catch{}try{pjAvisos();}catch{}}
function refreshCompView(nav){   // nav (solo desde showView): se sigue en el mismo libro del compendio y solo cambia la entrada abierta
  const r=route();if(r.page!=='compendio'||!r.tab)return;
  const v=viewOf(r),libro=gkTab(r.tab)&&v===LIBROS_CM[r.tab].vista;
  if(!(nav===true&&libro))renderCmNav(r.tab);   // los apartados y sus recuentos no cambian al pasar de entrada
  if(v==='ficha')renderFicha(r.tab,r.slug);else if(v==='compendio'){if(libro)gkRender(r,nav===true);else renderCompendio();}else if(v==='criaturas'){if(libro)gkRender(r,nav===true);else renderCreatureView();}else if(v==='conjuros'){if(libro)gkRender(r,nav===true);else renderSpellView();}else if(v==='armas'){if(libro)gkRender(r,nav===true);else renderInv();}   // Armería (C4)
}
function fichaFind(tab,slug){
  if(tab==='criaturas')return allBest().find(m=>slugOf(m.n)===slug)||allBest().find(m=>m.en&&slugOf(m.en)===slug);
  if(tab==='conjuros')return SPELL_LIST.find(s=>slugOf(s.n)===slug)||SPELL_LIST.find(s=>s.en&&slugOf(s.en)===slug);
  if(tab==='armas')return invArmas().find(x=>slugOf(x.n)===slug);   // un arma es un objeto (Armería, C4)
  if(tab==='referencia')return qrTodas().find(x=>slugOf(x.n)===slug);   // Referencia y Homebrew (C5): sus reglas
  if(tab==='homebrew')return hbTodas().find(x=>slugOf(x.n)===slug);
  return compList(tab).find(x=>slugOf(x.n)===slug);
}
export {esJug,modVeJug,BLOQUE,navSep,navCombat,JUG_NO,ctabs,jugNav,PJ_VISTO,pjCambios,pjAvisos,vistaBar,navRev,refreshCompView,fichaFind};
