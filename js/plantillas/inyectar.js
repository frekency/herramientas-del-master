/* Rellena el HTML que index.html ya no lleva: cada <section class="vpage">, el <main class="wrap"> del combate y cada <dialog> llevan
   data-plantilla="nombre" y vacío; su contenido está en js/plantillas/<nombre>.js (un archivo por vista o ventana: se toca una sin tocar las demás) o, si la zona ya tiene carpeta propia,
   en ella (el combate: js/combate/plantilla.js).
   Es lo PRIMERO que evalúa js/main.js (su primer import), antes que cualquier módulo de la interfaz: unos cuantos leen el DOM al importarse.
   Solo rellena lo que está vacío (si una página ya lo trae, no se pisa). Si añades una plantilla: archivo nuevo aquí, su import y su entrada en
   PLANTILLAS, la etiqueta con data-plantilla en index.html y la ruta en JS_PRECARGA de sw.js. */
import combate from '../combate/plantilla.js';
import modalAcct from './modal-acct.js';
import modalAud from './modal-aud.js';
import modalBest from './modal-best.js';
import modalDel from './modal-del.js';
import modalEdit from './modal-edit.js';
import modalIo from './modal-io.js';
import modalIt from './modal-it.js';
import modalJug from './modal-jug.js';
import modalLanz from './modal-lanz.js';
import modalLockscr from './modal-lockscr.js';
import modalPal from './modal-pal.js';
import modalPc from './modal-pc.js';
import modalPj from './modal-pj.js';
import modalPjv from './modal-pjv.js';
import modalQr from './modal-qr.js';
import modalSes from './modal-ses.js';
import vistaArmas from './vista-armas.js';
import vistaCampana from './vista-campana.js';
import vistaCompendio from './vista-compendio.js';
import vistaConjuros from './vista-conjuros.js';
import vistaCriaturas from './vista-criaturas.js';
import vistaDiario from './vista-diario.js';
import vistaEncuentros from './vista-encuentros.js';
import vistaFicha from './vista-ficha.js';
import vistaHomebrew from './vista-homebrew.js';
import vistaInicio from './vista-inicio.js';
import vistaJugadores from './vista-jugadores.js';
import vistaMesaMaster from './vista-mesa-master.js';
import vistaPersonajes from './vista-personajes.js';
import vistaReferencia from './vista-referencia.js';

const PLANTILLAS={
  'combate':combate,
  'modal-acct':modalAcct,
  'modal-aud':modalAud,
  'modal-best':modalBest,
  'modal-del':modalDel,
  'modal-edit':modalEdit,
  'modal-io':modalIo,
  'modal-it':modalIt,
  'modal-jug':modalJug,
  'modal-lanz':modalLanz,
  'modal-lockscr':modalLockscr,
  'modal-pal':modalPal,
  'modal-pc':modalPc,
  'modal-pj':modalPj,
  'modal-pjv':modalPjv,
  'modal-qr':modalQr,
  'modal-ses':modalSes,
  'vista-armas':vistaArmas,
  'vista-campana':vistaCampana,
  'vista-compendio':vistaCompendio,
  'vista-conjuros':vistaConjuros,
  'vista-criaturas':vistaCriaturas,
  'vista-diario':vistaDiario,
  'vista-encuentros':vistaEncuentros,
  'vista-ficha':vistaFicha,
  'vista-homebrew':vistaHomebrew,
  'vista-inicio':vistaInicio,
  'vista-jugadores':vistaJugadores,
  'vista-mesa-master':vistaMesaMaster,
  'vista-personajes':vistaPersonajes,
  'vista-referencia':vistaReferencia
};
for(const el of document.querySelectorAll('[data-plantilla]')){
  const html=PLANTILLAS[el.dataset.plantilla];
  if(html==null)console.warn('plantilla desconocida: '+el.dataset.plantilla);
  else if(!el.firstChild)el.innerHTML=html;
}
export {PLANTILLAS};
