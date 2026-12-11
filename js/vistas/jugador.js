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
import {PJ,PJC,pjCargado,pjLoad} from './personajes-motor.js';
import {hbTodas,qrTodas} from './reglas.js';
import {diaEsDueno,diaLoad} from './diario-datos.js';
import {pjCampsUnibles,pjUnir} from './personajes.js';
import {nombreCampVisible,SB_USER} from '../servicios/campanas-cuentas-y-sincronizacion.js';
import {showView} from './paginas.js';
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
const ctabs=()=>esJug()?CTABS.filter(x=>x[0]!=='tablas'):CTABS;   // el jugador ve Criaturas (la ficha, censurada: crCensurada) pero no Tablas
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
/* ---- B6: un jugador solo entra en una campaña (o one-shot) con un personaje suyo unido a ella ----
   pjEsMio: ¿este personaje de la campaña activa es del usuario? Manda f.dueno (uid de la cuenta dueña); sin él, la cadena de siempre: el diario
   solo le llega a su dueño (gdEsDueno) o fch.jugador → pj: → perfiles (diaEsDueno). Con «Ver como jugador», el personaje de ese jugador.
   pjAqui: el jugador tiene al menos uno en PJC. jugSinPj: es jugador, hay campaña activa y no tiene ninguno: solo ve el nombre de la campaña y
   el aviso «Para entrar en … une uno de tus personajes» (#view-unir, en lugar de Campaña, Jugar, Grupo, su diario y La Crónica). */
const JUG_CAMP=['campana','jugadores','diario','cronica'];   // las pantallas de la campaña que el jugador sin personaje no ve
const jugUid=()=>{try{return String((SB_USER&&SB_USER.id)||'');}catch{return '';}};
const jugVista=()=>{try{return Store.campaigns.vista();}catch{return null;}};
function pjEsMio(f){
  if(!f)return false;
  const v=jugVista();if(v)return !!v.pj&&f.id===v.pj;
  const yo=jugUid();if(f.dueno&&yo)return f.dueno===yo;
  try{const d=diaLoad()[f.id];if(d&&(d.cap.length||d.sem))return true;}catch{}
  try{return diaEsDueno(f.origen==='campana'?f:{...f,origen:'campana'});}catch{return false;}
}
function jugCampAct(){try{const C=Store.campaigns,a=C.active();return C.list().find(c=>c.id===a)||null;}catch{return null;}}
function pjAqui(){
  if(!esJug()||!jugCampAct())return false;
  try{if(!pjCargado)pjLoad();}catch{}
  return PJC.some(pjEsMio);
}
function jugSinPj(){return esJug()&&!!jugCampAct()&&!pjAqui();}
const jugCampNombre=()=>{let n='';try{n=nombreCampVisible()||Store.campaigns.activeName();}catch{}return n||'esta campaña';};
/* la pantalla del aviso: se crea la primera vez (no está en index.html) junto a las demás páginas */
function jugUnirVista(){
  let s=document.getElementById('view-unir');
  if(!s){s=document.createElement('section');s.className='vpage';s.id='view-unir';s.hidden=true;
    const ref=document.getElementById('view-campana');if(ref)ref.after(s);else (document.querySelector('main.wrap')||document.body).before(s);}
  return s;
}
function jugUnirPinta(){
  const s=jugUnirVista(),nom=jugCampNombre(),vista=!!jugVista();
  if(!pjCargado)try{pjLoad();}catch{}
  const libres=PJ.filter(f=>f&&f.origen!=='campana'),puede=!vista&&pjCampsUnibles().some(c=>c.id===Store.campaigns.active());
  const lista=libres.length?'<ul class="ju-lista">'+libres.map(f=>'<li><span class="ju-nom noi18n">'+esc(f.nombre||'Sin nombre')+'</span>'
      +(puede?'<button type="button" class="ju-btn" data-act="jugunirpj" data-id="'+esc(f.id)+'">Unir</button>':'')+'</li>').join('')+'</ul>'
    :'<p class="ju-nada">Aún no tienes personajes libres en «Mis personajes».</p>';
  s.innerHTML='<div class="ju-aviso" role="region" aria-labelledby="ju-tit"><p class="ju-camp noi18n">'+esc(nom)+'</p>'
    +'<h2 id="ju-tit">Para entrar en <span class="noi18n">'+esc(nom)+'</span> une uno de tus personajes</h2>'
    +'<p class="ju-txt">Hasta que lleves un personaje en ella no verás su Crónica, las sesiones, el grupo ni tu diario.</p>'
    +(vista?'<p class="ju-nada">Vista previa: este jugador aún no lleva ningún personaje en la campaña.</p>'
      :'<details class="ju-unir" id="ju-unir"'+(libres.length?' open':'')+'><summary class="ju-btn ju-laton">Unir personaje</summary>'+lista
        +'<p class="ju-crear"><button type="button" class="ju-btn" data-act="pjnew">Crear un personaje nuevo</button></p></details>')
    +'</div>';
}
/* Dueño al unir (pjUnir lo usa en todas las vías: el aviso, «Unir a esta campaña» y «Unir a…»): una ficha sin dueño que se une a una campaña en
   la que el usuario es JUGADOR, con sesión y sin «Ver como jugador», pasa a ser suya (dueno = uid de la cuenta). Si es el máster, no se toca: el
   dueño lo pone el creador o «Asignar a». Devuelve la ficha (la misma o una copia con dueno). */
function jugDuenoAlUnir(f,cid){
  if(!f||f.dueno||jugVista())return f;
  const yo=jugUid();if(!yo)return f;
  let rol='';try{rol=Store.campaigns.rol(cid);}catch{}
  return rol==='jugador'?{...f,dueno:yo}:f;
}
/* unir desde el aviso: la ficha libre pasa a ser del usuario (dueno, si tiene cuenta: jugDuenoAlUnir, dentro de pjUnir) y se une a la campaña
   activa (pjUnir, B3); la ruta en la que estaba (Crónica, Jugar…) se vuelve a pintar ya con el personaje */
function jugUnir(id){
  if(jugVista())return false;
  if(!pjCargado)try{pjLoad();}catch{}
  const i=PJ.findIndex(f=>f&&f.id===id);if(i<0)return false;
  if(!pjUnir(id,Store.campaigns.active()))return false;
  try{showView();}catch(e){console.warn('showView',e);}
  return true;
}
document.addEventListener('click',e=>{
  const b=e.target instanceof Element&&e.target.closest('[data-act="jugunirpj"],[data-act="jugunir"]');if(!b)return;
  if(b.dataset.act==='jugunirpj'){jugUnir(b.dataset.id);return;}
  if(location.hash==='#campana')try{showView();}catch{}else location.hash='#campana';   // «Unir personaje» del catálogo: el aviso de la campaña, con sus personajes libres
});
function fichaFind(tab,slug){
  if(tab==='criaturas')return allBest().find(m=>slugOf(m.n)===slug)||allBest().find(m=>m.en&&slugOf(m.en)===slug);
  if(tab==='conjuros')return SPELL_LIST.find(s=>slugOf(s.n)===slug)||SPELL_LIST.find(s=>s.en&&slugOf(s.en)===slug);
  if(tab==='armas')return invArmas().find(x=>slugOf(x.n)===slug);   // un arma es un objeto (Armería, C4)
  if(tab==='referencia')return qrTodas().find(x=>slugOf(x.n)===slug);   // Referencia y Homebrew (C5): sus reglas
  if(tab==='homebrew')return hbTodas().find(x=>slugOf(x.n)===slug);
  return compList(tab).find(x=>slugOf(x.n)===slug);
}
export {esJug,modVeJug,BLOQUE,navSep,navCombat,JUG_NO,ctabs,jugNav,PJ_VISTO,pjCambios,pjAvisos,vistaBar,navRev,refreshCompView,fichaFind,JUG_CAMP,pjEsMio,pjAqui,jugSinPj,jugCampNombre,jugUnirPinta,jugUnir,jugDuenoAlUnir};
