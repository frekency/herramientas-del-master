import '../compendio/compendio-rutas.js';
import {$,esc} from './utilidades-iniciales.js';
import {allBest} from '../compendio/bestiario-datos.js';
import {state} from '../combate/estado-combate.js';
import {combateEnCurso} from '../combate/combate.js';
import {PARTY,SPELL_LIST} from '../compendio/conjuros-datos.js';
import {modJugG} from '../compendio/modulos.js';
import {pendAll} from '../compendio/modulos-pantalla.js';
import {compList,LIBROS_CM,renderCompendio} from '../compendio/compendio.js';
import {gkRender,gkTab} from '../compendio/compendio-libros.js';
import {invArmas,renderInv} from '../personajes/inventario.js';
import {renderCreatureView} from '../compendio/compendio-criaturas.js';
import {renderSpellView} from '../compendio/compendio-conjuros.js';
import {CTABS,renderCmNav,route,slugOf,viewOf} from '../compendio/compendio-rutas.js';
import {renderFicha} from './paleta-comandos.js';
import {PJ,PJC,pjCargado,pjLoad} from '../personajes/personajes-motor.js';
import {hbTodas,qrTodas} from '../compendio/reglas.js';
import {diaEsDueno,diaLoad} from '../diario/diario-datos.js';
import {pjCampsUnibles,pjUnir} from '../personajes/personajes.js';
import {nombreCampVisible,SB_USER} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {showView} from './paginas.js';
/* ---- quien es jugador en la campaña: solo ve lo suyo y lo que no es spoiler (esto esconde y redirige; no es una barrera contra quien sepa abrir las herramientas del navegador) ---- */
function esJug(){return Store.campaigns.rol()==='jugador';}
/* Un jugador solo ve los módulos que su DM le deja ver (modJugG; si no ha dicho nada, solo el Manual del Jugador) y sin criaturas
   ni objetos mágicos. En «ver como jugador» el DM ve justo lo que ha dejado ver. */
function modVeJug(md){return !esJug()||modJugG(md);}
const BLOQUE={campana:'campana',jugadores:'campana',encuentros:'campana',combate:'campana',explorar:'campana',personajes:'personajes',compendio:'compendio',armas:'compendio',criaturas:'compendio',conjuros:'compendio',ficha:'compendio',referencia:'compendio',homebrew:'compendio','mesa-master':'utilidades',diario:'personajes',cronica:'campana',mapa:'campana',generador:'utilidades',mapas:'utilidades','generador-pnj':'utilidades'};   // a qué bloque de la barra pertenece cada pantalla (la ventana de mesa, Módulos, Revisión y Cambios de jugadores son páginas de 'mesa-master')
function navCombat(){const d=$('#nav-cbpill');if(!d)return;const w=$('main.wrap'),cb=combateEnCurso(),en=cb.n&&w&&w.hidden&&!esJug();   // el jugador no ve el combate: sin píldora
  // con un solo combate en curso, como siempre (la criatura en turno solo si es el mapa táctico en foco); con dos o más, cuántos
  // tanda 5: la píldora va en la cabecera (la placa de latón desde 900 px, también en el móvil), ya no en la barra de secciones ni con el punto rojo
  d.hidden=!en;if(en){const c=state.active?state.creatures[state.turnIdx]:null;d.textContent=cb.n>1?cb.n+' combates en curso':T('Combate')+' · '+T('R')+cb.ronda+(c?' · '+c.name:'');d.title=T('Volver al combate')+' (C)';}}
const JUG_NO=['combate','explorar','encuentros','mesa','tablas','modulos','revision','cambios-jugadores','generador','mapas','generador-pnj','minijuegos','puzles'];   // pantallas que no son para el jugador (mesa, modulos, revision y cambios-jugadores ya son páginas del libro Mesa del máster: siguen aquí para esconderle sus enlaces y su ruta vieja)
const ctabs=()=>esJug()?CTABS.filter(x=>x[0]!=='tablas'):CTABS;   // el jugador ve Criaturas (la ficha, censurada: crCensurada) pero no Tablas
function jugNav(){   // tanda 5: sin la barra de secciones, lo que depende del rol en la cabecera es la píldora del combate (y los avisos, navRev)
  try{navCombat();}catch{}   // la píldora del combate tampoco es para el jugador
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
  if(b){b.hidden=!c.pend;const n=b.querySelector('[data-n]');if(n)n.textContent=c.pend||'';const t=c.pend?c.pend+' '+T('cambios por aprobar')+' · '+T('Cambios de jugadores'):'';b.title=t;if(t)b.setAttribute('aria-label',t);else b.removeAttribute('aria-label');}   // tanda 5: en la cabecera, a la página Cambios de jugadores
  const h=$('#hs-cambios');if(h){h.innerHTML='';h.hidden=true;}   // la franja de la portada ya no se usa: el aviso vive en la Mesa del máster («Cambios de jugadores») y en la píldora Personajes
}
/* «Ver como jugador»: los jugadores de la campaña activa a quienes el máster puede mirar (los de los grupos guardados, con o sin cuenta). */
function jugVerComoLista(){
  let l=[];try{l=Grupos.normLista(JSON.parse(Store.get('camp-grupos-v1')||'[]'));}catch{}
  const r=[],vistos=new Set();
  for(const g of l)for(const m of g.miembros)if(m.k==='jugador'&&!vistos.has(m.id)){vistos.add(m.id);const p=PARTY.find(x=>x.id===m.ref);r.push({id:m.id,n:(p&&p.n)||m.n||m.usuario||T('Jugador'),usuario:m.usuario||''});}
  return r;
}
/* Con la vista de jugador puesta: la barra de arriba (a quién se mira, selector para pasar a otro jugador y «Volver a mi cuenta de DM»).
   Sin ella: el botón «Ver como…» de la cabecera, solo para el máster de una campaña con jugadores. */
function vistaBar(){
  const v=Store.campaigns.vista(),b=$('#vistabar'),nv=$('#nav-vc');
  if(nv){let hay=false;try{hay=!v&&!esJug()&&jugVerComoLista().length>0;}catch{}nv.hidden=!hay;}
  if(!b)return;
  b.hidden=!v;if(!v)return;
  b.firstElementChild.textContent=T('Estás viendo la app como')+' '+(v.n||T('un jugador'))+'. '+T('Sin sincronizar; lo que toques aquí no se guarda en la cuenta.');
  const s=$('#vistabar-sel');if(s){const otros=jugVerComoLista().filter(x=>x.id!==v.m);
    s.hidden=!otros.length;s.innerHTML='<option value="">'+esc(T('Cambiar a otro jugador…'))+'</option>'+otros.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.n)+'</option>').join('');}
}
function navRev(){try{vistaBar();}catch{}
  // tanda 5: el aviso de revisión, en la cabecera (la placa de latón desde 900 px), con cuántos hay pendientes; lleva a la página Revisión
  const a=$('#nav-rv');if(a){let n=0;try{n=esJug()?0:pendAll().length;}catch{}a.hidden=!n;const e=a.querySelector('[data-n]');if(e)e.textContent=n||'';
    const t=n?n+' '+T(n===1?'pendiente de revisar':'pendientes de revisar')+' · '+T('Revisión'):'';a.title=t;if(t)a.setAttribute('aria-label',t);else a.removeAttribute('aria-label');}
  try{jugNav();}catch{}try{pjAvisos();}catch{}}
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
   el aviso «Para entrar en … une uno de tus personajes» en el libro de la campaña del catálogo (Campaña, Jugar, Grupo, su diario y La Crónica llevan allí). */
const JUG_CAMP=['campana','jugadores','diario','cronica','mapa'];   // las pantallas de la campaña que el jugador sin personaje no ve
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
/* «Unir personaje» (del libro de la campaña, en el catálogo): una ventana con sus personajes libres y «Crear un personaje nuevo». No hay página aparte:
   el aviso «Para entrar en … une uno de tus personajes» es de la ficha de la campaña en el catálogo (portada-estanteria.js). */
function jugUnirAbre(){
  if(document.getElementById('ju-dlg'))return;
  const nom=jugCampNombre(),vista=!!jugVista();
  if(!pjCargado)try{pjLoad();}catch{}
  const libres=PJ.filter(f=>f&&f.origen!=='campana'),puede=!vista&&pjCampsUnibles().some(c=>c.id===Store.campaigns.active());
  const lista=libres.length?'<ul class="ju-lista">'+libres.map(f=>'<li><span class="ju-nom noi18n">'+esc(f.nombre||'Sin nombre')+'</span>'
      +(puede?'<button type="button" class="btn sm primary" data-act="jugunirpj" data-id="'+esc(f.id)+'">Unir</button>':'')+'</li>').join('')+'</ul>'
    :'<p class="pcsub">Aún no tienes personajes libres en «Mis personajes».</p>';
  const d=document.createElement('dialog');d.id='ju-dlg';d.className='ask';d.setAttribute('aria-labelledby','ju-tit');
  d.innerHTML='<form method="dialog"><p class="askt" id="ju-tit">Para entrar en <b class="noi18n">'+esc(nom)+'</b> une uno de tus personajes</p>'
    +'<p class="pcsub">Hasta que lleves un personaje en ella no verás su Crónica, las sesiones, el grupo ni tu diario.</p>'
    +(vista?'<p class="pcsub">Vista previa: este jugador aún no lleva ningún personaje en la campaña.</p>':lista+'<p><button type="button" class="btn" data-act="pjnew">Crear un personaje nuevo</button></p>')
    +'<div class="inline askrow"><button type="submit" class="btn ghost">Cerrar</button></div></form>';
  d.addEventListener('click',e=>{if(e.target instanceof Element&&e.target.closest('[data-act]'))setTimeout(()=>{try{d.close();}catch{}},0);});
  d.addEventListener('close',()=>d.remove());
  document.body.append(d);try{d.showModal();}catch{d.remove();}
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
  {const d=document.getElementById('ju-dlg');if(d)try{d.close();}catch{}}
  if(!pjCargado)try{pjLoad();}catch{}
  const i=PJ.findIndex(f=>f&&f.id===id);if(i<0)return false;
  if(!pjUnir(id,Store.campaigns.active()))return false;
  try{showView();}catch(e){console.warn('showView',e);}
  return true;
}
document.addEventListener('click',e=>{
  const b=e.target instanceof Element&&e.target.closest('[data-act="jugunirpj"],[data-act="jugunir"]');if(!b)return;
  if(b.dataset.act==='jugunirpj'){jugUnir(b.dataset.id);return;}
  jugUnirAbre();   // «Unir personaje» del catálogo: la ventana con sus personajes libres
});
function fichaFind(tab,slug){
  if(tab==='criaturas')return allBest().find(m=>slugOf(m.n)===slug)||allBest().find(m=>m.en&&slugOf(m.en)===slug);
  if(tab==='conjuros')return SPELL_LIST.find(s=>slugOf(s.n)===slug)||SPELL_LIST.find(s=>s.en&&slugOf(s.en)===slug);
  if(tab==='armas')return invArmas().find(x=>slugOf(x.n)===slug);   // un arma es un objeto (Armería, C4)
  if(tab==='referencia')return qrTodas().find(x=>slugOf(x.n)===slug);   // Referencia y Homebrew (C5): sus reglas
  if(tab==='homebrew')return hbTodas().find(x=>slugOf(x.n)===slug);
  return compList(tab).find(x=>slugOf(x.n)===slug);
}
export {jugVerComoLista,esJug,modVeJug,BLOQUE,navCombat,JUG_NO,ctabs,jugNav,PJ_VISTO,pjCambios,pjAvisos,vistaBar,navRev,refreshCompView,fichaFind,JUG_CAMP,pjEsMio,pjAqui,jugSinPj,jugCampNombre,jugUnirAbre,jugUnir,jugDuenoAlUnir};
