/* Interfaz (módulos ES): la carga js/entrada.js (el único <script type="module"> de index.html) cuando ya ha bajado la cuenta y ha cargado idioma.js.
   Importa los 90 archivos de las zonas js/<zona>/ (y, antes que ellos, js/plantillas/inyectar.js) en el orden de siempre (los otros cuatro, como relaciones.js o grafo-relaciones.js, los
   importa otro módulo).
   Orden de evaluación: un módulo se evalúa DESPUÉS de los que importa, así que con importaciones cruzadas el orden cambiaría (y habría
   constantes usadas antes de existir). Por eso cada archivo importa primero al anterior («cadena») y aquí se empieza por el ÚLTIMO:
   el recorrido baja por la cadena hasta el primero y se evalúan exactamente en el orden de antes (utilidades-iniciales … arranque).
   Las demás líneas ya no evalúan nada (están hechos) y dejan a la vista el orden. Si añades un archivo: va en la cadena (importa al
   anterior y el siguiente lo importa a él), aquí en su sitio y ejecuta «npm run precarga» (regenera la precarga de sw.js). */
import './plantillas/inyectar.js';   // PRIMERO: rellena el HTML de las vistas, el combate y las ventanas (index.html solo trae sus etiquetas vacías)
import './nucleo/arranque.js';   // arranque de la cadena (ver arriba)
import './nucleo/utilidades-iniciales.js';
import './compendio/bestiario-datos.js';
import './combate/estado-combate.js';
import './combate/combate.js';
import './compendio/ficha-criatura.js';
import './dados/dados-bandeja.js';
import './dados/historial-tiradas.js';
import './combate/combate-render.js';
import './mesa/mesa-estudio.js';
import './mesa/mesa-estudio-inspector.js';
import './mesa/mesa-estudio-acciones.js';
import './combate/combate-iniciativa.js';
import './compendio/bestiario.js';
import './compendio/compendio-dar.js';
import './compendio/editor-criatura.js';
import './combate/combate-acciones.js';
import './combate/mapas-tacticos.js';
import './compendio/modulos.js';
import './compendio/conjuros-datos.js';
import './campana/grupos-campana.js';
import './compendio/tablas.js';
import './compendio/modulos-pantalla.js';
import './compendio/compendio.js';
import './compendio/compendio-libros.js';
import './personajes/inventario.js';
import './nucleo/acciones.js';
import './nucleo/paginas.js';
import './portada/portada-estanteria.js';
import './portada/portada-catalogo.js';
import './portada/portada-barra-y-vida.js';
import './compendio/compendio-criaturas.js';
import './compendio/compendio-conjuros.js';
import './libro/libro-hoja.js';
import './libro/libro-transiciones.js';
import './libro/tiras.js';   // las filas de pestañas y las tablas que se deslizan de lado: cuándo enseñar la flecha
import './compendio/compendio-rutas.js';
import './nucleo/jugador.js';
import './nucleo/paleta-comandos.js';
import './campana/campana-datos.js';
import './personajes/personajes-motor.js';
import './diario/diario-datos.js';
import './diario/diario-libro.js';
import './diario/diario-acciones.js';
import './personajes/personajes.js';
import './personajes/creador-personaje.js';
import './personajes/creador-metodo.js';
import './personajes/ficha-completa.js';
import './personajes/ficha-inventario.js';
import './personajes/ficha-ventanas.js';
import './personajes/ficha-clase.js';
import './personajes/ficha-libro.js';
import './personajes/ejemplar-unico.js';
import './campana/eventos.js';
import './campana/campana.js';
import './combate/monturas-datos.js';   // de dónde salen las monturas y los transportes del mapa y sus PG: antes de boot(), que pinta el combate guardado
import './campana/sesion-en-juego.js';
import './compendio/reglas.js';
import './compendio/crear-contenido.js';
import './compendio/modulo-campana.js';   // el módulo propio de cada campaña
import './nucleo/impresion.js';
import './cuenta/copias.js';
import './campana/sesiones-y-reloj.js';
import './campana/campana-io.js';
import './nucleo/descansos-bloqueo-y-aspecto.js';
import './personajes/grimorio-ficha.js';
import './cuenta/claves-cuenta.js';   // hoja de literales, fuera de la cadena (sin dependencias): la importa antes js/entrada.js
import './cuenta/campanas-cuentas-y-sincronizacion.js';
import './personajes/personajes-sync.js';
import './cuenta/control-versiones.js';
import './cuenta/invitaciones-y-acceso.js';
import './cuenta/datos-personales.js';
import './cuenta/marcas.js';
import './cuenta/enlace-calendario.js';   // el enlace para suscribirse a las próximas partidas (página «Cuenta»)
import './cuenta/catalogo-comunidad.js';
import './cronica/cronica.js';
import './combate/combate-cronica.js';
import './combate/partida-encuentro.js';
import './combate/persecucion.js';   // la pantalla de la persecución (rellena `ganchos` de combate.js)
import './combate/mapa-tactico.js';   // el mapa propio de cada mapa táctico (página «Mapa» del libro): la última de las del combate
import './combate/mapa-exploracion.js';   // explorar y combatir en el mismo mapa: niebla, selección, alcance e «Iniciar combate»
import './combate/mapa-vision.js';   // hacia dónde mira cada ficha, qué ve y sus sentidos
import './combate/monturas-mapa.js';   // monturas y transportes en el mapa: sacarlas, subir y bajar
import './combate/exploracion.js';   // la pantalla de exploración (#explorar) y los mapas de las escenas de la sesión
import './mapas/consultar-mapa.js';   // Consultar mapa (#mapa): los lugares de la campaña y sus mapas anidados
import './mapas/generador-mapas.js';   // el Generador de mapas (#generador, solo máster): un libro a todo lo ancho
import './combate/sonidos-mapa.js';   // el sonido de los objetos del mapa en juego
import './mapas/propiedades-objeto.js';   // la luz, el obstáculo y el sonido de un objeto: sus campos y su ventana
import './mapas/medios-mapa.js';   // los vídeos y las imágenes animadas de un mapa: de dónde salen y su ventana
import './mapas/objetos-propios.js';   // los objetos de mapa del máster: imágenes de internet en su catálogo
import './mapas/gestor-mapas.js';   // la sección «Mapas» (#mapas, solo máster): todos los mapas de la campaña, con sus paredes, puertas, luces y objetos
import './generadores/tirar-tabla.js';   // «Tirar en una tabla»: las tablas aleatorias por categorías en la Pantalla del máster y en la campaña (botín, nombres, encuentros…)
import './generadores/generador-pnj.js';   // el Generador de PNJ (#generador-pnj, solo máster)
import './generadores/minijuegos.js';   // los Minijuegos (#minijuegos, solo máster)
import './campana/revisar-partes.js';   // «Revisar»: partir el texto, juntarlo y comparar (puro)
import './campana/revisar-texto.js';   // «Revisar»: el repaso de Claude a los textos del máster (función revisar-texto de Supabase)
import './puzles/puzles.js';   // los Puzles (#puzles, solo máster), que se enseñan y se juegan en la ventana de mesa
import './nucleo/menu-escritorio.js';   // Esc abre el menú de la app de escritorio (cerrar, bloquear, pantalla completa)
import './nucleo/menu-contextual.js';   // clic derecho del juego (criatura del combate, Bestiario) en la app de escritorio
import './mesa/mesa-master.js';   // el libro «Mesa del máster» («Mi mesa» para el jugador): cuenta, historial de tiradas y novedades
import './nucleo/arranque.js';
import './puente.js';          // nombres que usan los scripts clásicos (los núcleos *-core.js, idioma.js)
import './exponer-tests.js';   // solo con window.__HDM_EXPONER===true
