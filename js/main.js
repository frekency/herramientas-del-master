/* Interfaz (módulos ES): la carga js/entrada.js (el único <script type="module"> de index.html) cuando ya ha bajado la cuenta y ha cargado idioma.js.
   Importa los 73 archivos de js/vistas y js/servicios (y, antes que ellos, js/plantillas/inyectar.js) en el orden de siempre (los otros cuatro, como relaciones.js o grafo-relaciones.js, los
   importa otro módulo).
   Orden de evaluación: un módulo se evalúa DESPUÉS de los que importa, así que con importaciones cruzadas el orden cambiaría (y habría
   constantes usadas antes de existir). Por eso cada archivo importa primero al anterior («cadena») y aquí se empieza por el ÚLTIMO:
   el recorrido baja por la cadena hasta el primero y se evalúan exactamente en el orden de antes (utilidades-iniciales … arranque).
   Las demás líneas ya no evalúan nada (están hechos) y dejan a la vista el orden. Si añades un archivo: va en la cadena (importa al
   anterior y el siguiente lo importa a él), aquí en su sitio y en JS_PRECARGA de sw.js. */
import './plantillas/inyectar.js';   // PRIMERO: rellena el HTML de las vistas, el combate y las ventanas (index.html solo trae sus etiquetas vacías)
import './servicios/arranque.js';   // arranque de la cadena (ver arriba)
import './servicios/utilidades-iniciales.js';
import './servicios/bestiario-datos.js';
import './combate/estado-combate.js';
import './combate/combate.js';
import './vistas/ficha-criatura.js';
import './servicios/dados-bandeja.js';
import './servicios/historial-tiradas.js';
import './combate/combate-render.js';
import './vistas/mesa-estudio.js';
import './vistas/mesa-estudio-inspector.js';
import './vistas/mesa-estudio-acciones.js';
import './combate/combate-iniciativa.js';
import './vistas/bestiario.js';
import './vistas/compendio-dar.js';
import './vistas/editor-criatura.js';
import './combate/combate-acciones.js';
import './combate/mapas-tacticos.js';
import './servicios/modulos.js';
import './servicios/conjuros-datos.js';
import './vistas/grupos-campana.js';
import './vistas/tablas.js';
import './vistas/modulos-pantalla.js';
import './vistas/compendio.js';
import './vistas/compendio-libros.js';
import './vistas/inventario.js';
import './vistas/acciones.js';
import './vistas/paginas.js';
import './vistas/portada-estanteria.js';
import './vistas/portada-catalogo.js';
import './vistas/portada-barra-y-vida.js';
import './vistas/compendio-criaturas.js';
import './vistas/compendio-conjuros.js';
import './vistas/libro-hoja.js';
import './vistas/libro-transiciones.js';
import './vistas/compendio-rutas.js';
import './vistas/jugador.js';
import './vistas/paleta-comandos.js';
import './vistas/campana-datos.js';
import './vistas/personajes-motor.js';
import './vistas/diario-datos.js';
import './vistas/diario-libro.js';
import './vistas/diario-acciones.js';
import './vistas/personajes.js';
import './vistas/creador-personaje.js';
import './vistas/creador-metodo.js';
import './vistas/ficha-completa.js';
import './vistas/ficha-inventario.js';
import './vistas/ficha-ventanas.js';
import './vistas/eventos.js';
import './vistas/campana.js';
import './vistas/sesion-en-juego.js';
import './vistas/reglas.js';
import './vistas/crear-contenido.js';
import './servicios/impresion.js';
import './servicios/copias.js';
import './servicios/sesiones-y-reloj.js';
import './servicios/descansos-bloqueo-y-aspecto.js';
import './vistas/grimorio-ficha.js';
import './servicios/claves-cuenta.js';   // hoja de literales, fuera de la cadena (sin dependencias): la importa antes js/entrada.js
import './servicios/campanas-cuentas-y-sincronizacion.js';
import './servicios/personajes-sync.js';
import './servicios/control-versiones.js';
import './servicios/invitaciones-y-acceso.js';
import './servicios/datos-personales.js';
import './servicios/marcas.js';
import './servicios/catalogo-comunidad.js';
import './vistas/cronica.js';
import './combate/combate-cronica.js';
import './combate/partida-encuentro.js';
import './servicios/menu-escritorio.js';   // Esc abre el menú de la app de escritorio (cerrar, bloquear, pantalla completa)
import './servicios/menu-contextual.js';   // clic derecho del juego (criatura del combate, Bestiario) en la app de escritorio
import './vistas/mesa-master.js';   // el libro «Mesa del máster» («Mi mesa» para el jugador): cuenta, historial de tiradas y novedades
import './servicios/arranque.js';
import './puente.js';          // nombres que usan los scripts clásicos (js/core, idioma.js)
import './exponer-tests.js';   // solo con window.__HDM_EXPONER===true
