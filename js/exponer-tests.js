/* Solo para los tests de navegador: si la página trae window.__HDM_EXPONER===true (lo pone el arnés antes de cargar), expone en window TODOS
   los nombres de los módulos de la interfaz con un acceso vivo (get) y, si el módulo tiene _set_NOMBRE, también para asignarlo (set).
   No pisa nada que window ya tenga como propiedad propia (salvo los del puente, que se amplían con el set). Sin esa marca no hace nada. */
import {PUENTE_NOMBRES} from './puente.js';
import * as m0 from './servicios/utilidades-iniciales.js';
import * as m1 from './servicios/bestiario-datos.js';
import * as m2 from './servicios/estado-combate.js';
import * as m3 from './vistas/combate.js';
import * as m4 from './vistas/ficha-criatura.js';
import * as m5 from './servicios/dados-bandeja.js';
import * as m6 from './servicios/historial-tiradas.js';
import * as m7 from './vistas/combate-render.js';
import * as m8 from './vistas/mesa-estudio.js';
import * as m9 from './vistas/mesa-estudio-inspector.js';
import * as m10 from './vistas/mesa-estudio-acciones.js';
import * as m11 from './vistas/combate-iniciativa.js';
import * as m12 from './vistas/bestiario.js';
import * as m13 from './vistas/compendio-dar.js';
import * as m14 from './vistas/editor-criatura.js';
import * as m15 from './vistas/combate-acciones.js';
import * as m16 from './vistas/mapas-tacticos.js';
import * as m17 from './servicios/modulos.js';
import * as m18 from './servicios/conjuros-datos.js';
import * as m19 from './vistas/grupos-campana.js';
import * as m20 from './vistas/tablas.js';
import * as m21 from './vistas/modulos-pantalla.js';
import * as m22 from './vistas/compendio.js';
import * as m23 from './vistas/compendio-libros.js';
import * as m24 from './vistas/inventario.js';
import * as m25 from './vistas/acciones.js';
import * as m26 from './vistas/paginas.js';
import * as m27 from './vistas/portada-estanteria.js';
import * as m28 from './vistas/portada-catalogo.js';
import * as m29 from './vistas/portada-barra-y-vida.js';
import * as m30 from './vistas/compendio-criaturas.js';
import * as m31 from './vistas/compendio-conjuros.js';
import * as m32 from './vistas/libro-transiciones.js';
import * as m33 from './vistas/compendio-rutas.js';
import * as m34 from './vistas/jugador.js';
import * as m35 from './vistas/paleta-comandos.js';
import * as m36 from './vistas/campana-datos.js';
import * as m37 from './vistas/personajes-motor.js';
import * as m38 from './vistas/diario-datos.js';
import * as m39 from './vistas/diario-libro.js';
import * as m40 from './vistas/diario-acciones.js';
import * as m41 from './vistas/personajes.js';
import * as m42 from './vistas/creador-personaje.js';
import * as m43 from './vistas/creador-metodo.js';
import * as m44 from './vistas/ficha-completa.js';
import * as m45 from './vistas/ficha-inventario.js';
import * as m46 from './vistas/ficha-ventanas.js';
import * as m47 from './vistas/eventos.js';
import * as m48 from './vistas/campana.js';
import * as m49 from './vistas/sesion-en-juego.js';
import * as m50 from './vistas/reglas.js';
import * as m51 from './vistas/crear-contenido.js';
import * as m52 from './servicios/impresion.js';
import * as m53 from './servicios/copias.js';
import * as m54 from './servicios/sesiones-y-reloj.js';
import * as m55 from './servicios/descansos-bloqueo-y-aspecto.js';
import * as m56 from './vistas/grimorio-ficha.js';
import * as m57 from './servicios/campanas-cuentas-y-sincronizacion.js';
import * as m58 from './servicios/control-versiones.js';
import * as m59 from './servicios/invitaciones-y-acceso.js';
import * as m60 from './servicios/datos-personales.js';
import * as m61 from './servicios/catalogo-comunidad.js';
import * as m62 from './servicios/arranque.js';
import * as m63 from './vistas/cronica.js';
import * as m64 from './vistas/libro-hoja.js';
import * as m65 from './vistas/combate-cronica.js';
import * as m66 from './servicios/personajes-sync.js';
import * as m67 from './servicios/partida-encuentro.js';
if(window.__HDM_EXPONER===true){
  for(const m of [m0,m1,m2,m3,m4,m5,m6,m7,m8,m9,m10,m11,m12,m13,m14,m15,m16,m17,m18,m19,m20,m21,m22,m23,m24,m25,m26,m27,m28,m29,m30,m31,m32,m33,m34,m35,m36,m37,m38,m39,m40,m41,m42,m43,m44,m45,m46,m47,m48,m49,m50,m51,m52,m53,m54,m55,m56,m57,m58,m59,m60,m61,m62,m63,m64,m65,m66,m67])for(const n of Object.keys(m)){
    if(n.startsWith('_set_')||(Object.prototype.hasOwnProperty.call(window,n)&&!PUENTE_NOMBRES.has(n)))continue;
    const s=m['_set_'+n];
    Object.defineProperty(window,n,{get:()=>m[n],set:typeof s==='function'?v=>{s(v);}:undefined,configurable:true});
  }
}
