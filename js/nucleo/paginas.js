import './acciones.js';
import {$} from './utilidades-iniciales.js';
import '../compendio/bestiario-datos.js';
import '../combate/estado-combate.js';
import '../combate/combate.js';
import '../mesa/mesa-estudio-inspector.js';   // (el orden de siempre; msRender lo llama ahora la página Pantalla del máster de mesa-master.js)
import {MODTB} from '../compendio/modulos.js';
import '../compendio/conjuros-datos.js';
import {renderParty} from '../campana/grupos-campana.js';
import {_set_tbBorr,TABLES} from '../compendio/tablas.js';
import '../compendio/modulos-pantalla.js';
import {_set_cmTab,CM_TABS,cmTab,LIBROS_CM} from '../compendio/compendio.js';
import {GK,GK_PROPIAS,gkPropia,gkTab} from '../compendio/compendio-libros.js';
import {barraMide,_set_catSec,_set_catVista,grEstanteria,libroMide} from '../portada/portada-estanteria.js';
import {grBarra} from '../portada/portada-barra-y-vida.js';
import {fillSpellFilters} from '../compendio/compendio-conjuros.js';
import {CTABS,route,slugOf,viewOf} from '../compendio/compendio-rutas.js';
import {BLOQUE,esJug,JUG_CAMP,JUG_NO,jugSinPj,navCombat,navRev,refreshCompView} from './jugador.js';
import {_set_cpBorr} from '../campana/campana-datos.js';
import '../personajes/personajes-motor.js';
import {gdRuta,gdSale} from '../diario/diario-libro.js';
import {crRuta,crSale} from '../cronica/cronica.js';
import {mapaRuta,mapaSale} from '../mapas/consultar-mapa.js';
import {xeRuta} from '../combate/exploracion.js';
import {genRuta,genSale} from '../mapas/generador-mapas.js';
import {gesRuta,gesSale} from '../mapas/gestor-mapas.js';
import {gpnRuta} from '../generadores/generador-pnj.js';
import {mjRuta,mjSale} from '../generadores/minijuegos.js';
import {pzRuta,pzSale} from '../puzles/puzles.js';
import {mmNombre,mmPuede,mmRuta,mmSale} from '../mesa/mesa-master.js';
import {_set_pjAutoNuevo,pjRoute} from '../personajes/personajes.js';
import {renderCampana} from '../campana/campana.js';
import {sesRender} from '../campana/sesiones-y-reloj.js';
import {fondoAviso} from './descansos-bloqueo-y-aspecto.js';
import {campPrimera} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import '../cuenta/catalogo-comunidad.js';   // (el orden de evaluación de siempre; loadCatalog lo llama ahora la página Módulos de mesa-master.js)
/* ---------- páginas: #inicio, #jugadores, #criaturas y #conjuros ---------- */
function showView(){
  const r=route();
  // el jugador no ve Tablas en el compendio (ctabs, la paleta): tampoco escribiendo la ruta del libro (C5, Cm TRA-01); va a Conjuros.
  // Criaturas sí: el índice con nombre, tipo, tamaño e imagen, y la ficha censurada (crCensurada)
  if(esJug()&&(JUG_NO.includes(viewOf(r))||(r.page==='compendio'&&r.tab==='tablas'))){location.replace(r.page==='compendio'?'#compendio/conjuros':'#inicio');return;}
  // D8: la pantalla de Tablas es ahora el libro #compendio/tablas; #tablas y #tablas/<id o slug> de marcadores y enlaces antiguos llevan a él
  if(r.page==='tablas'){const k=(location.hash.split('/')[1]||'').trim(),t=k&&[...TABLES,...MODTB].find(x=>x.id===k);location.replace('#compendio/tablas'+(t?'/'+slugOf(t.n):k?'/'+k:''));return;}
  // Mesa del máster (tanda 1): las Novedades son una página de su libro; #cambios de marcadores y enlaces (la versión de Preferencias, Utilidades) lleva a ella.
  // Una página que este rol no ve (o que no existe) lleva al índice del libro
  if(r.page==='cambios'){location.replace('#mesa-master/novedades');return;}
  // tanda 2: Módulos, Revisión y Cambios de jugadores son páginas del mismo libro (solo del máster: al jugador ya lo ha sacado JUG_NO, arriba);
  // #modulos, #revision y #cambios-jugadores de enlaces, marcadores, la barra (#nav-rv), Utilidades (#hs-rvli) y #hs-nomods llevan a ellas
  if(r.page==='modulos'||r.page==='revision'||r.page==='cambios-jugadores'){location.replace('#mesa-master/'+r.page);return;}
  // tanda 3: la ventana de mesa es la página «Pantalla del máster» del mismo libro (solo del máster: JUG_NO ya ha sacado al jugador de #mesa)
  if(r.page==='mesa'){location.replace('#mesa-master/pantalla');return;}
  // tanda 4: sin la pantalla Utilidades: #utilidades (marcadores, la tecla 4, la barra baja de la app, la paleta) lleva al catálogo con la cinta Mesa del máster
  if(r.page==='utilidades'){_set_catSec('mesa');_set_catVista('indice');location.replace('#inicio');return;}
  if(r.page==='mesa-master'&&!mmPuede(r.slug)){location.replace('#mesa-master');return;}
  if(r.page==='compendio'&&!r.tab){let k=esJug()?'conjuros':'criaturas';try{k=Store.get('cm-last')||k;}catch{}location.replace('#compendio/'+(CTABS.some(x=>x[0]===k)?k:'criaturas'));return;}
  // libro del compendio (C1): ¿se sigue en el mismo libro (solo cambia la entrada)? Entonces no se repinta el índice ni sube la página (escritorio)
  // Referencia y Homebrew (C5) son libros con su ruta: lo mismo con #referencia/<regla> y #homebrew/<regla>
  const gkPr=(r.page==='referencia'||r.page==='homebrew')&&gkTab(r.page);
  const gkSigue=(r.page==='compendio'&&gkTab(r.tab)&&r.tab===GK.tab&&document.documentElement.dataset.page===LIBROS_CM[r.tab].vista)||(gkPr&&r.page===GK.tab&&document.documentElement.dataset.page===r.page);
  const mmSigue=r.page==='mesa-master'&&document.documentElement.dataset.page==='mesa-master';   // Mesa del máster: otra página del mismo libro (en escritorio no sube la ventana)
  if(gkPr&&GK.tab!==r.page){GK.letra='';const gi=$('#gk-indice-'+r.page);if(gi)gi.scrollTop=0;}   // de otro libro: la cinta vuelve a «Todo»
  if(r.page==='compendio'){
    try{Store.set('cm-last',r.tab);}catch{}
    if(CM_TABS.some(x=>x[0]===r.tab)&&cmTab!==r.tab){_set_cmTab(r.tab);$('#cm-q').value='';$('#cm-f1').value=$('#cm-f2').value=$('#cm-fu').value='';GK.letra='';const gi=$('#gk-indice');if(gi)gi.scrollTop=0;}
    if(gkTab(r.tab)&&GK.tab!==r.tab){GK.letra='';if(GK_PROPIAS.includes(r.tab)){const gi=$('#gk-indice-'+r.tab);if(gi)gi.scrollTop=0;}}   // otro libro (p. ej. de Reglas a Conjuros): la cinta vuelve a «Todo»
  }
  const v2=viewOf(r);
  // B6: el jugador sin personaje unido a la campaña activa no ve Campaña, Jugar, Grupo, su diario ni La Crónica: va a Campañas del catálogo, donde su libro
  // lleva el aviso «une uno de tus personajes» (sin página aparte)
  if(JUG_CAMP.includes(v2)&&jugSinPj()){_set_catSec('camp');_set_catVista('indice');location.replace('#inicio');return;}
  const pages=['inicio','campana','jugadores','encuentros','personajes','criaturas','conjuros','compendio','ficha','referencia','homebrew','armas','mesa-master','diario','cronica','mapa','generador','mapas','generador-pnj','minijuegos','puzles'],isPage=pages.includes(v2);   // D8: sin 'tablas' (su pantalla es el libro de #view-compendio); sin 'cambios', 'modulos', 'revision', 'cambios-jugadores' ni 'mesa' (páginas de #view-mesa-master)
  for(const id of pages)$('#view-'+id).hidden=v2!==id;
  if(r.page==='campana')renderCampana();
  $('main.wrap').hidden=isPage;
  // la sección de la pantalla (Campaña, Personajes, Compendio o «utilidades», la Mesa del máster) queda en <html data-blk> para la barra baja
  // de la app (js/solo-app/barra-baja.js), que marca su botón con ella
  document.documentElement.dataset.blk=!isPage?'campana':(BLOQUE[v2]||'');
  try{navCombat();}catch{}
  const paginaAntes=document.documentElement.dataset.page;   // con otra página, la barra puede cambiar de alto (la portada no lleva; el combate es más baja)
  document.documentElement.dataset.page=isPage?v2:'combate';
  // T4 (opción B): la portada no lleva cabecera (el libro es el menú); antes de medir el libro (libroMide, al final), que ocupa su sitio
  document.body.classList.toggle('en-portada',v2==='inicio');
  try{sesRender();}catch{}   // la franja de sesión no se pinta dentro del libro de campaña (A6) y vuelve al salir
  {const t=$('#bar-tit');if(t){const n=barTitulo(r,v2,isPage);if(t.textContent!==n)t.textContent=n;}}   // la barra de una fila: «Inicio» (#brand) y el título de la vista
  try{grBarra();}catch(e){console.warn('grBarra',e);}   // la píldora «Inicio», el tema y los efectos de la placa, en todas las páginas
  // T4: al cambiar de página la barra puede aparecer, desaparecer (portada) o cambiar de alto (combate); --barh se escribe ya (el ResizeObserver
  // lo hace un fotograma después), para que esta vista se pinte con la barra que se ve y la tapa no salte al cambiar de libro. Dentro de la
  // misma página (pestañas, entradas) no se mide: no fuerza el cálculo de la maqueta en cada paso
  if(paginaAntes!==document.documentElement.dataset.page)barraMide();
  if(v2==='inicio')renderHome();
  if(v2==='jugadores')renderParty();
  if(v2==='personajes')pjRoute(r.slug);else _set_pjAutoNuevo(false);
  if(v2==='diario')gdRuta(r.slug);else gdSale();
  if(v2==='cronica')crRuta(r.slug);else crSale();   // La Crónica (tanda 4): el libro del jugador
  if(v2==='mapa')mapaRuta(r.slug);else mapaSale();   // Consultar mapa
  if(v2==='explorar'||v2==='combate')xeRuta(v2);   // #explorar y #combate son el mismo libro: cada ruta enseña los mapas de su momento
  if(v2==='mapas')gesRuta(r.slug);else gesSale();   // la sección «Mapas» (solo máster)
  if(v2==='generador')genRuta();else genSale();   // el Generador de mapas (solo máster: JUG_NO)
  if(v2==='generador-pnj')gpnRuta();   // el Generador de PNJ (solo máster: JUG_NO)
  if(v2==='minijuegos')mjRuta();else mjSale();   // los Minijuegos (solo máster: JUG_NO)
  if(v2==='puzles')pzRuta(r.slug);else pzSale();   // los Puzles (solo máster: JUG_NO)
  if(r.page!=='campana')_set_cpBorr(null);if(!(r.page==='compendio'&&r.tab==='tablas'&&r.slug))_set_tbBorr(null);   // D6: los borradores de nota y de tabla no sobreviven a otra vista (D8: la de Tablas es su libro)
  if(r.page==='compendio'){if(v2==='conjuros')fillSpellFilters();refreshCompView(gkSigue);}
  if(v2==='referencia'||v2==='homebrew')gkPropia(r,gkSigue);   // libros de Referencia y Homebrew (C5); sin la zona, renderRef y renderHB
  if(v2==='campana')campPrimera();
  if(v2==='mesa-master')mmRuta(r.slug);else mmSale();   // el libro Mesa del máster: cada página pinta lo suyo (mmPinta: msRender, cjRender, renderMods y loadCatalog, renderRev, histPinta…)
  if(!((gkSigue||mmSigue)&&matchMedia('(min-width:900px)').matches))window.scrollTo(0,0);   // pasar de entrada dentro del libro no mueve el libro
  try{libroMide();}catch(e){console.warn('libroMide',e);}requestAnimationFrame(()=>{try{libroMide();}catch{}});   // la cubierta común, en el sitio de esta vista
}
/* el título de la vista en la barra de una fila (T4): el nombre de la pantalla; en el compendio, el del libro abierto */
const BAR_TIT={inicio:'Inicio',campana:'Campaña',jugadores:'Grupo',encuentros:'Encuentros',personajes:'Personajes',compendio:'Compendio',
  ficha:'Compendio',referencia:'Referencia',homebrew:'Homebrew',
  diario:'Diario',cronica:'La Crónica',mapa:'Mapa',generador:'Generador de mapas',mapas:'Mapas','generador-pnj':'Generador de PNJ',minijuegos:'Minijuegos',puzles:'Puzles'};
function barTitulo(r,v2,isPage){
  if(!isPage)return v2==='explorar'?'Exploración':'Combate';
  if(v2==='mesa-master')return mmNombre();   // «Mesa del máster» o, para el jugador, «Mi mesa»
  if(r.page==='compendio'){const t=CTABS.find(x=>x[0]===r.tab);return t?t[1]:'Compendio';}
  return BAR_TIT[v2]||'';
}
function renderHome(){   // tanda 4: sin la portada de bloques ni #view-utilidades, la portada es solo el catálogo (su nota «Hoy», el aviso de módulos y las cintas los pinta grEstanteria)
  try{navRev();}catch{}
  try{grEstanteria();}catch(e){console.warn('grEstanteria',e);}
  fondoAviso();   // la portada ya ha cargado los personajes (pjLoad): la carta del fondo los enseña
}
/* La portada es «El catálogo» (opción B, prototipos/home-catalogo.html; estilo base, sin interruptor): el libro de registro de la biblioteca
   abierto sobre la mesa. Sustituye a las cuatro tarjetas (.bqs4 se queda, oculta por CSS, porque renderHome escribe en sus ids). Cuatro cintas
   (Campañas, Personajes, Compendio y Mesa del máster, «Mi mesa» para el jugador); la página izquierda es la nota «Hoy» y el índice de la
   cinta abierta (renglones con el título entero); la derecha, el libro elegido de frente o el objeto de la mesa. Es solo presentación: cada
   renglón y cada «Abrir» es un enlace a una ruta que ya existe o un botón con un data-act que ya existe, con los datos reales de la app, y lo
   que no ve el jugador sale de esJug(), ctabs() y JUG_NO, como en las tarjetas. Los renglones conservan data-grlomo (campana, pj, comp),
   data-grlib y data-grobj (pantalla, dados, modulos…) para la vida de la portada (B2: la animación de abrir y los dados).
   catSec y catSel (la cinta abierta y el libro elegido de cada una) sobreviven a los repintados (renderHome, renderCamps, refreshCompData);
   si el elegido desaparece, se cae al de por defecto o al primero. Tanda 1: estructura, datos y elegir (ratón, foco y clic) y cambiar de
   cinta. Tanda 2: la placa de búsqueda (catQ, «/» la enfoca; Ctrl K sigue siendo la paleta), el orden Uso/A–Z (catOrden), el teclado del
   índice, la vista índice/libro del móvil (catVista, data-cat-vista), abrir con la portada que crece (catAbreLibro) y los dados en la página derecha (catDado). */
export {showView,renderHome};
