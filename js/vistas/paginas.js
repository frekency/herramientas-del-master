import './acciones.js';
import {$,esc} from '../servicios/utilidades-iniciales.js';
import {allBest} from '../servicios/bestiario-datos.js';
import {state} from '../servicios/estado-combate.js';
import {combateEnCurso,combateEnCursoTxt} from './combate.js';
import {msRender} from './mesa-estudio-inspector.js';
import {activeMods,MODTB} from '../servicios/modulos.js';
import {PARTY,SPELL_LIST} from '../servicios/conjuros-datos.js';
import {renderParty} from './grupos-campana.js';
import {_set_tbBorr,TABLES} from './tablas.js';
import {pendAll,renderMods,renderRev} from './modulos-pantalla.js';
import {_set_cmTab,CM_TABS,cmTab,compList,LIBROS_CM} from './compendio.js';
import {GK,GK_PROPIAS,gkPropia,gkTab} from './compendio-libros.js';
import {grEstanteria,libroMide} from './portada-estanteria.js';
import {grBarra} from './portada-barra-y-vida.js';
import {fillSpellFilters} from './compendio-conjuros.js';
import {CTABS,route,slugOf,viewOf} from './compendio-rutas.js';
import {BLOQUE,esJug,JUG_NO,navCombat,navRev,navSep,refreshCompView} from './jugador.js';
import {_set_cpBorr,CP,cpName} from './campana-datos.js';
import {PJ,PJC,pjCargado,pjLoad} from './personajes-motor.js';
import {gdRuta,gdSale} from './diario-libro.js';
import {crRuta,crSale} from './cronica.js';
import {_set_pjAutoNuevo,cjRender,pjRoute} from './personajes.js';
import {renderCampana} from './campana.js';
import {sesHoy,sesRender,sesUsa} from '../servicios/sesiones-y-reloj.js';
import {fondoAviso} from '../servicios/descansos-bloqueo-y-aspecto.js';
import {campNoCrea,campPrimera,campVacia,nombreCampVisible} from '../servicios/campanas-cuentas-y-sincronizacion.js';
import {loadCatalog} from '../servicios/catalogo-comunidad.js';
/* ---------- páginas: #inicio, #jugadores, #criaturas y #conjuros ---------- */
function showView(){
  const r=route();
  // el jugador no ve Criaturas ni Tablas en el compendio (ctabs, la paleta): tampoco escribiendo la ruta del libro (C5, Cm TRA-01); va a Conjuros
  if(esJug()&&(JUG_NO.includes(viewOf(r))||(r.page==='compendio'&&(r.tab==='criaturas'||r.tab==='tablas')))){location.replace(r.page==='compendio'?'#compendio/conjuros':'#inicio');return;}
  // D8: la pantalla de Tablas es ahora el libro #compendio/tablas; #tablas y #tablas/<id o slug> de marcadores y enlaces antiguos llevan a él
  if(r.page==='tablas'){const k=(location.hash.split('/')[1]||'').trim(),t=k&&[...TABLES,...MODTB].find(x=>x.id===k);location.replace('#compendio/tablas'+(t?'/'+slugOf(t.n):k?'/'+k:''));return;}
  if(r.page==='compendio'&&!r.tab){let k=esJug()?'conjuros':'criaturas';try{k=Store.get('cm-last')||k;}catch{}location.replace('#compendio/'+(CTABS.some(x=>x[0]===k)?k:'criaturas'));return;}
  // libro del compendio (C1): ¿se sigue en el mismo libro (solo cambia la entrada)? Entonces no se repinta el índice ni sube la página (escritorio)
  // Referencia y Homebrew (C5) son libros con su ruta: lo mismo con #referencia/<regla> y #homebrew/<regla>
  const gkPr=(r.page==='referencia'||r.page==='homebrew')&&gkTab(r.page);
  const gkSigue=(r.page==='compendio'&&gkTab(r.tab)&&r.tab===GK.tab&&document.documentElement.dataset.page===LIBROS_CM[r.tab].vista)||(gkPr&&r.page===GK.tab&&document.documentElement.dataset.page===r.page);
  if(gkPr&&GK.tab!==r.page){GK.letra='';const gi=$('#gk-indice-'+r.page);if(gi)gi.scrollTop=0;}   // de otro libro: la cinta vuelve a «Todo»
  if(r.page==='compendio'){
    try{Store.set('cm-last',r.tab);}catch{}
    if(CM_TABS.some(x=>x[0]===r.tab)&&cmTab!==r.tab){_set_cmTab(r.tab);$('#cm-q').value='';$('#cm-f1').value=$('#cm-f2').value=$('#cm-fu').value='';GK.letra='';const gi=$('#gk-indice');if(gi)gi.scrollTop=0;}
    if(gkTab(r.tab)&&GK.tab!==r.tab){GK.letra='';if(GK_PROPIAS.includes(r.tab)){const gi=$('#gk-indice-'+r.tab);if(gi)gi.scrollTop=0;}}   // otro libro (p. ej. de Reglas a Conjuros): la cinta vuelve a «Todo»
  }
  const v2=viewOf(r);
  const pages=['inicio','utilidades','campana','jugadores','encuentros','personajes','criaturas','conjuros','compendio','ficha','referencia','homebrew','revision','armas','modulos','mesa','cambios','cambios-jugadores','diario','cronica'],isPage=pages.includes(v2);   // D8: sin 'tablas' (su pantalla es el libro de #view-compendio)
  for(const id of pages)$('#view-'+id).hidden=v2!==id;
  if(r.page==='campana')renderCampana();
  $('main.wrap').hidden=isPage;
  const nav=!isPage?'combate':r.page==='compendio'?'compendio':r.page==='campana'?'campana':v2;
  const blk=!isPage?'campana':(BLOQUE[v2]||'');
  document.querySelectorAll('.pagenav a:not(.navver)').forEach(a=>{const h=a.getAttribute('href');a.classList.toggle('on',a.classList.contains('sub')?h==='#'+nav:h==='#'+blk);a.classList.toggle('sv',a.classList.contains('sub')&&a.dataset.blk===blk);if(a.classList.contains('on'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  $('.pagenav').dataset.blk=blk;navSep();
  try{navCombat();}catch{}
  {const n=$('.pagenav');n.classList.remove('open');n.querySelector('.navtoggle').setAttribute('aria-expanded','false');}
  document.documentElement.dataset.page=isPage?v2:'combate';
  try{sesRender();}catch{}   // la franja de sesión no se pinta dentro del libro de campaña (A6) y vuelve al salir
  $('#brand').textContent=isPage?'Herramientas del Máster':'Iniciativa';
  try{grBarra();}catch(e){console.warn('grBarra',e);}   // la píldora «Inicio», el tema y los efectos de la placa, en todas las páginas
  if(v2==='inicio'||v2==='utilidades')renderHome();
  if(v2==='jugadores')renderParty();
  if(v2==='personajes')pjRoute(r.slug);else _set_pjAutoNuevo(false);
  if(v2==='diario')gdRuta(r.slug);else gdSale();
  if(v2==='cronica')crRuta(r.slug);else crSale();   // La Crónica (tanda 4): el libro del jugador
  if(r.page!=='campana')_set_cpBorr(null);if(!(r.page==='compendio'&&r.tab==='tablas'&&r.slug))_set_tbBorr(null);   // D6: los borradores de nota y de tabla no sobreviven a otra vista (D8: la de Tablas es su libro)
  if(r.page==='compendio'){if(v2==='conjuros')fillSpellFilters();refreshCompView(gkSigue);}
  if(v2==='referencia'||v2==='homebrew')gkPropia(r,gkSigue);   // libros de Referencia y Homebrew (C5); sin la zona, renderRef y renderHB
  if(v2==='revision')renderRev();
  if(v2==='cambios-jugadores')cjRender();
  if(v2==='modulos'){renderMods();loadCatalog();}
  if(v2==='campana')campPrimera();
  if(v2==='mesa')msRender();
  if(v2==='cambios')$('#cl-count').textContent=`${$('#changelog-full').children.length} versiones`;
  if(!(gkSigue&&matchMedia('(min-width:900px)').matches))window.scrollTo(0,0);   // pasar de entrada dentro del libro no mueve el libro
  try{libroMide();}catch(e){console.warn('libroMide',e);}requestAnimationFrame(()=>{try{libroMide();}catch{}});   // la cubierta común, en el sitio de esta vista
}
function renderHome(){
  const n=state.creatures.length,cbN=combateEnCurso().n;   // cbN: mapas tácticos con combate en curso
  {const h=$('#hs-hoy');let html='';
   try{
     if(cbN){}   // con un combate en curso, la franja queda vacía y oculta: ya lo dicen la píldora de la barra (#nav-cbpill) y la pantalla de la mesa
     else if(sesUsa()){const a=Notas.activa(CP),hoy=a?null:sesHoy();
       if(a)html='<b>'+esc(T('Sesión en curso'))+'</b><span class="pcsub noi18n">'+esc(cpName(a))+'</span><a class="btn primary" href="'+esc(Notas.href(a))+'">'+esc(T('Abrir la sesión'))+'</a>';
       else if(hoy)html='<b>'+esc(T('Hoy toca'))+'</b><span class="pcsub noi18n">'+esc(cpName(hoy))+'</span><button type="button" class="btn primary" data-act="seshoy">'+esc(T('Iniciar la de hoy'))+'</button>';}
     if(!html&&!cbN&&campVacia())html='<b>'+esc(T('Primeros pasos'))+'</b><span class="pcsub">'+esc(T('Aún no tienes ninguna campaña.'))+'</span>'+(campNoCrea()?'':'<button type="button" class="btn primary" data-act="campopen">'+esc(T('Crear campaña'))+'</button>')+'<a class="btn" href="#personajes">'+esc(T('Crear un personaje'))+'</a><button type="button" class="btn" data-act="acexample">'+esc(T('Probar con datos de ejemplo'))+'</button>';
   }catch{}
   h.innerHTML=html;h.hidden=!html;}
  {const e=$('#hs-camps');if(e)e.textContent='';}
  {const c=nombreCampVisible();$('#hs-t-camp').textContent=(c?c+' · ':'')+(cbN?combateEnCursoTxt():'sin combate en curso');}
  $('#hs-t-pj').textContent=PARTY.length?`${PARTY.length} personaje${PARTY.length>1?'s':''} en el grupo`:'Sin personajes en el grupo';
  {const n=CM_TABS.reduce((s,[k])=>s+compList(k).length,0);$('#hs-t-comp').textContent=esJug()?`${SPELL_LIST.length} conjuros y las reglas`:allBest().length||SPELL_LIST.length?`${allBest().length} criaturas · ${SPELL_LIST.length} conjuros${n?` · ${n} más`:''}`:'Sin módulos activos';}
  {const n=activeMods().length;$('#hs-mods').textContent=n?`${n} activado${n>1?'s':''}`:'Ninguno activado';$('#hs-nomods').hidden=n>0;
   $('#hs-t-util').textContent=esJug()?'Preferencias y cuenta':`${TABLES.length} tabla${TABLES.length===1?'':'s'} · ${n} módulo${n===1?'':'s'}`;}
  try{navRev();}catch{}
  {const h2=$('#hs-rv');if(h2){const n=pendAll().length;h2.textContent=n?n+' pendientes':'Nada pendiente';$('#hs-rvli').hidden=!n||Store.campaigns.rol()==='jugador';}}
  $('#hs-tables').textContent=TABLES.length?`${TABLES.length} tabla${TABLES.length>1?'s':''}`:'Sin tablas';
  {const v=document.querySelector('.navver');$('#hs-ver').textContent=v?v.textContent:'';}
  {if(!pjCargado)try{pjLoad();}catch{}const box=$('#bql-pj');
   if(box){const ps=(PJ.concat(PJC)).slice(0,3);box.innerHTML=ps.map(f=>`<a class="bqc noi18n" href="#personajes/${esc(f.id)}">${esc(f.nombre||'Sin nombre')}</a>`).join('')+`<a class="bqc" href="#personajes">${esc(T(ps.length?'Todos los personajes':'Crear un personaje'))}</a>`;}
   document.querySelectorAll('#view-inicio .bql .bqc').forEach(a=>{const h=(a.getAttribute('href')||'').slice(1);a.hidden=esJug()&&(JUG_NO.includes(h)||h==='compendio/criaturas'||h==='compendio/tablas');});}
  document.querySelectorAll('#view-utilidades a.ucard[href]').forEach(a=>{const h=a.getAttribute('href').slice(1);if(a.id!=='hs-rvli')a.hidden=esJug()&&(JUG_NO.includes(h)||h==='compendio/tablas');});
  try{grEstanteria();}catch(e){console.warn('grEstanteria',e);}
  fondoAviso();   // la portada ya ha cargado los personajes (pjLoad): la carta del fondo los enseña
}
/* La portada es «El catálogo» (opción B, prototipos/home-catalogo.html; estilo base, sin interruptor): el libro de registro de la biblioteca
   abierto sobre la mesa. Sustituye a las cuatro tarjetas (.bqs4 se queda, oculta por CSS, porque renderHome escribe en sus ids). Cuatro cintas
   (Campañas, Personajes, Compendio y Mesa del máster, «Mi mesa» para el jugador); la página izquierda es la nota «Hoy» y el índice de la
   cinta abierta (renglones con el título entero); la derecha, el libro elegido de frente o el objeto de la mesa. Es solo presentación: cada
   renglón y cada «Abrir» es un enlace a una ruta que ya existe o un botón con un data-act que ya existe, con los datos reales de la app, y lo
   que no ve el jugador sale de esJug(), ctabs() y JUG_NO, como en las tarjetas. Los renglones conservan data-grlomo (campana, pj, comp),
   data-grlib y data-grobj (pantalla, dados, modulos…) para la vida de la portada (B2: la animación de abrir, los dados y el círculo arcano).
   catSec y catSel (la cinta abierta y el libro elegido de cada una) sobreviven a los repintados (renderHome, renderCamps, refreshCompData);
   si el elegido desaparece, se cae al de por defecto o al primero. Tanda 1: estructura, datos y elegir (ratón, foco y clic) y cambiar de
   cinta. Tanda 2: la placa de búsqueda (catQ, «/» la enfoca; Ctrl K sigue siendo la paleta), el orden Uso/A–Z (catOrden), el teclado del
   índice, la vista índice/libro del móvil (catVista, data-cat-vista), abrir con la portada que crece (catAbreLibro) o el círculo arcano
   (la pantalla, grTransicion) y los dados en la página derecha (catDado). */
export {showView,renderHome};
