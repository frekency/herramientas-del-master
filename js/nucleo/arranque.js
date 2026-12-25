import '../mesa/mesa-master.js';   // cadena de evaluación (js/main.js): va tras mesa-master (que va tras menu-contextual)
import {tokBoot} from '../compendio/modulos.js';
import {showView} from './paginas.js';
import {grIrCampana} from '../portada/portada-barra-y-vida.js';
import {libroAbre} from '../libro/libro-transiciones.js';
import {safeApply} from '../compendio/compendio-rutas.js';
import {navRev} from './jugador.js';
import {imCarga} from '../cuenta/copias.js';
import {sbInit} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {cargaSoloApp} from './utilidades-iniciales.js';
import {marcasArranca} from '../cuenta/marcas.js';
// Estaba en js/nucleo/jugador.js: un temporizador de 0 ms se dispara en cuanto el hilo queda libre, y entre archivos eso puede pasar antes de que carguen los demás; aquí, al final, equivale a lo de siempre (sale al acabar el script)
setTimeout(()=>{tokBoot();try{safeApply();}catch(e){}try{imCarga();}catch(e){}try{navRev();}catch(e){}},0);
sbInit().then(marcasArranca);   // con el cliente creado, los avisos de cambio de la cuenta (js/cuenta/marcas.js)
let grEntra=false;try{grEntra=grIrCampana();}catch(e){console.warn('grIrCampana',e);}   // tras cambiar de campaña desde su lomo, se entra en ella
showView();
cargaSoloApp('tablero',{css:true}).then(m=>m&&m.inicia());   // el tablero del máster: solo la app (js/solo-app/); en la web no hace nada
cargaSoloApp('barra-baja',{css:true}).then(m=>m&&m.inicia());   // la placa de latón abajo del todo, al 100 % y ocultable, con accesos rápidos: solo la app (js/solo-app/barra-baja.js)
cargaSoloApp('ventanas-mesa',{css:true}).then(m=>m&&m.inicia());   // la tira de ventanas de mesa abiertas, en todas las pantallas, y la ventana flotante que las maneja: solo la app
cargaSoloApp('momentos').then(m=>m&&m.inicia());   // combate con momentos: el jefe, el crítico y la victoria en la mesa: solo la app
cargaSoloApp('anteriormente',{css:true}).then(m=>m&&m.inicia());   // «Anteriormente en…»: la apertura de la sesión en la mesa: solo la app
cargaSoloApp('botin',{css:true}).then(m=>m&&m.inicia());   // el cofre o la bolsa del botín: se abre en la mesa y se reparte a las fichas: solo la app
cargaSoloApp('pedir',{css:true}).then(m=>m&&m.inicia());   // pedir a los jugadores una tirada o una decisión, y los relojes de progreso, en la mesa: solo la app
cargaSoloApp('moviles',{css:true}).then(m=>m&&m.inicia());   // el personaje de cada jugador en su móvil (código QR) y las notas solo para él: solo la app
cargaSoloApp('tomo',{css:true}).then(m=>m&&m.inicia());   // el tomo de la campaña en PDF: solo la app
cargaSoloApp('atajos',{css:true}).then(m=>m&&m.inicia());   // atajos globales (turno, escena, telón, silencio) aunque la app no esté delante: solo la app
cargaSoloApp('mandos',{css:true}).then(m=>m&&m.inicia());   // ventanas de mesa en un móvil o un iPad (código QR) y lo que se toca en la propia ventana: solo la app
if(grEntra)requestAnimationFrame(()=>{try{libroAbre();}catch(e){console.warn('libroAbre',e);}});   // y su tapa se abre (la del libro de antes se cerró al recargar)
export {grEntra};
