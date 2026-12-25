/* Rellena el HTML que index.html ya no lleva: cada <section class="vpage">, el <main class="wrap"> del combate y cada <dialog> llevan
   data-plantilla="nombre" y vacío; su contenido está en js/plantillas/<nombre>.js (un archivo por vista o ventana: se toca una sin tocar las demás) o, si la zona ya tiene carpeta propia,
   en ella (el combate: js/combate/plantilla-combate.js).
   Es lo PRIMERO que evalúa js/main.js (su primer import), antes que cualquier módulo de la interfaz: unos cuantos leen el DOM al importarse.
   Solo rellena lo que está vacío (si una página ya lo trae, no se pisa). Si añades una plantilla: archivo nuevo aquí, su import y su entrada en
   PLANTILLAS, la etiqueta con data-plantilla en index.html y la ruta en JS_PRECARGA de sw.js. */
import combate from '../combate/plantilla-combate.js';
import modalAcct from '../cuenta/plantilla-modal-acct.js';
import modalAud from '../nucleo/plantilla-modal-aud.js';
import modalBest from '../compendio/plantilla-modal-best.js';
import modalDel from '../campana/plantilla-modal-del.js';
import modalEdit from '../compendio/plantilla-modal-edit.js';
import modalIo from '../nucleo/plantilla-modal-io.js';
import modalIt from '../compendio/plantilla-modal-it.js';
import modalJug from '../campana/plantilla-modal-jug.js';
import modalLanz from '../campana/plantilla-modal-lanz.js';
import modalLockscr from '../cuenta/plantilla-modal-lockscr.js';
import modalPal from '../nucleo/plantilla-modal-pal.js';
import modalPc from '../campana/plantilla-modal-pc.js';
import modalPj from '../personajes/plantilla-modal-pj.js';
import modalPjv from '../personajes/plantilla-modal-pjv.js';
import modalQr from '../compendio/plantilla-modal-qr.js';
import modalSes from '../campana/plantilla-modal-ses.js';
import vistaArmas from '../compendio/plantilla-vista-armas.js';
import vistaCampana from '../campana/plantilla-vista-campana.js';
import vistaCompendio from '../compendio/plantilla-vista-compendio.js';
import vistaConjuros from '../compendio/plantilla-vista-conjuros.js';
import vistaCriaturas from '../compendio/plantilla-vista-criaturas.js';
import vistaDiario from '../diario/plantilla-vista-diario.js';
import vistaEncuentros from '../campana/plantilla-vista-encuentros.js';
import vistaFicha from '../compendio/plantilla-vista-ficha.js';
import vistaGenerador from '../mapas/plantilla-vista-generador.js';
import vistaGeneradorPnj from '../generadores/plantilla-vista-generador-pnj.js';
import vistaMinijuegos from '../generadores/plantilla-vista-minijuegos.js';
import vistaPuzles from '../puzles/plantilla-vista-puzles.js';
import vistaMapas from '../mapas/plantilla-vista-mapas.js';
import vistaHomebrew from '../compendio/plantilla-vista-homebrew.js';
import vistaInicio from '../portada/plantilla-vista-inicio.js';
import vistaJugadores from '../campana/plantilla-vista-jugadores.js';
import vistaMesaMaster from '../mesa/plantilla-vista-mesa-master.js';
import vistaPersonajes from '../personajes/plantilla-vista-personajes.js';
import vistaReferencia from '../compendio/plantilla-vista-referencia.js';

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
  'vista-generador':vistaGenerador,
  'vista-generador-pnj':vistaGeneradorPnj,
  'vista-minijuegos':vistaMinijuegos,
  'vista-puzles':vistaPuzles,
  'vista-mapas':vistaMapas,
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
