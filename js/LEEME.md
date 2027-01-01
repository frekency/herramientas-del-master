# Mapa de `js/` y `css/`: una carpeta por zona

Cada zona tiene su `js/<zona>/` y, si la necesita, su `css/<zona>/`. Dentro de `js/<zona>/` conviven los módulos ES de la interfaz, los núcleos clásicos
(`*-core.js`, scripts sin `import` que `index.html` carga antes) y la plantilla del HTML (`plantilla-*.js`). **Tocar una zona no debería tocar otra.**

| Zona | Qué es |
|---|---|
| `combate/` | El combate: mapas tácticos, iniciativa, acciones, partida de encuentro, persecuciones, mapa propio con cuadrícula, explorar y combatir en él (`mapa-exploracion.js`, `plano-core.js`, `window.Plano`: paredes, puertas, ventanas, luces, objetos y efectos en casillas, qué dejan ver y cruzar, sus capas y su leyenda; `mapa-vivo-core.js`, `window.MapaVivo`: dibuja en un lienzo lo que se mueve, llamas, árboles y efectos, y hace parpadear las luces; lo usan el tablero, «Mapas» y la mesa; las imágenes de internet que añade el máster las conoce `ObjetosMapa` y se gestionan en `mapas/objetos-propios.js`; la luz, el obstáculo y el sonido de cada objeto se piden en `mapas/propiedades-objeto.js` y `sonidos-mapa.js` los hace sonar en el equipo del máster; `sentidos-core.js`, `window.Sentidos`: qué ve cada ficha y qué luz lleva (`vis`), para que el token salga ya preparado; `objetos-mapa-core.js`, `window.ObjetosMapa`: los objetos y su dibujo a tinta o en color; `mapa-vision.js`: hacia dónde mira cada ficha, su cono, las luces y sus sentidos; `monturas-datos.js` y `monturas-mapa.js`: monturas y transportes en el mapa, con sus PG de ida y vuelta; `niebla-core.js`: niebla de guerra, selección, alcance, «Iniciar combate», ocultar fichas y sus nombres), la exploración aparte y los mapas de las escenas (`exploracion.js`, ruta `#explorar`), los mapas de la propia app (`plantillas-mapa-core.js`: ajedrez, cuadrícula en blanco, suelos), registro para La Crónica |
| `campana/` | Campaña: Jugar, Grupo, Encuentros, planificador, sesión en juego, eventos, reloj importar/exportar la campaña (`campana-io*.js`, formato en `FORMATO-CAMPANA.md`) y «Revisar», el repaso de Claude a los textos largos (`revisar-texto.js` y `revisar-partes.js`; la función, en `supabase/functions/revisar-texto`) |
| `compendio/` | Compendio y bestiario: criaturas, conjuros, reglas, tablas, módulos (el de cada campaña, `modulo-campana.js`), crear contenido |
| `personajes/` | Personajes: hoja, ficha completa, inventario, creador, sincronización; `hojas/`: el PDF del personaje (oficial, avanzada y cartas), que se carga al pedirlo con su CSS de `css/personajes/hoja-avanzada/` |
| `diario/` | El diario del personaje (libro) |
| `notas/` | Notas y relaciones entre ellas (`[[ ]]`, grafo) |
| `cronica/` | La Crónica de la campaña |
| `mapas/` | Consultar mapa: los lugares de la campaña y sus mapas anidados. Planear un viaje sobre el mapa (`planear-viaje.js`; las reglas, en `campana/viaje-core.js`, `window.Viajes`). Generador de mapas procedurales (`generador-mapas-*-core.js`, `window.GenMapas`; API en la cabecera de `generador-mapas-core.js`) y su libro del máster (`generador-mapas.js`, ruta `#generador`). Mapas: todos los de la campaña en un sitio, traerlos del ordenador, de internet o de la app y editar su plano por capas (`gestor-mapas.js`, ruta `#mapas`), con la cuadrícula que ya traiga dibujada (`cuadricula-core.js`, `window.CuadDibujo`). Los vídeos y las imágenes animadas de un mapa (fondo, efectos y objetos): `medios-mapa.js` los elige y `combate/mapa-video-core.js` (`window.MapaVideo`) los reproduce |
| `generadores/` | Tablas aleatorias por categorías y lo que se genera con ellas. `tablas-core.js` (`window.TablasCat`: qué categoría tiene cada tabla, por su `tema` o por su nombre), `tablas-app-core.js` (las tablas de la propia app, originales), `generador-pnj-core.js` (`window.GenPNJ`) y su libro del máster (`generador-pnj.js`, ruta `#generador-pnj`). `minijuegos-core.js` (`window.Minijuegos`: fases, tiradas, CD, marcador y los minijuegos de la app) y su libro del máster (`minijuegos.js`, ruta `#minijuegos`), con cartel en la ventana de mesa. `tirar-tabla.js` es el panel «Tirar en una tabla» de la Pantalla del máster y de la campaña (botín al azar) |
| `puzles/` | Los puzles que se ven y se resuelven en la ventana de mesa. `puzles-core.js` (`window.Puzles`: tipos, generarlos, tocarlos, intentos y lo que ven los jugadores), `puzles-dibujo-core.js` (`window.PuzlesDibujo`: el tablero; lo carga también `desktop/mesa.html`), `puzles-datos.js` (los guardados, en `PREFS.puzles`), `puzles-sonido.js` y su libro del máster (`puzles.js`, ruta `#puzles`). En la mesa son la capa `puzle`; un toque llega por `HAZ.puzle` (`solo-app/mandos-acciones.js`). A los jugadores solo les llega `Puzles.vista`: nunca la solución |
| `mesa/` | El libro «Mesa del máster» y la ventana de mesa (Pantalla del máster). Todo lo que va a una ventana, esté en un monitor o en un dispositivo, pasa por `mesa-envio.js`. El mapa táctico de la mesa es el de Combate (capa `mapa` con `mt`: `tacCapa` y `mesaFichaMueve` en `mesa-estudio.js`); no se copia |
| `mando/` | La página de los dispositivos (`mando.html`, fuera de `index.html`): lo que se abre en un móvil o un iPad al escanear el código QR de una ventana de mesa. `mando.js` lleva la conexión y las pantallas, `bloques.js` las de notas, imágenes, dados y cuentas, `pintar.js` el repintado; `canal.js` (cifrado y transporte) lo comparte con la app (`solo-app/mandos.js`). `jugador.js` es la de `jugador.html`, el personaje de cada jugador en su móvil, y `llave.js` le entrega su clave (`solo-app/moviles.js`) |
| `dados/` | Bandeja de dados, historial de tiradas |
| `portada/` | El catálogo (portada), su barra y la estantería |
| `libro/` | La carcasa común de los libros (transiciones, hoja, placa) y las tiras que se deslizan (`tiras.js`) |
| `cuenta/` | Cuenta, sesión, sincronización, invitaciones, marcas, copias y el enlace del calendario de partidas (`enlace-calendario.js`; la función, en `supabase/functions/calendario`) |
| `nucleo/` | Lo compartido: arranque, utilidades, almacén (`store`), paleta de comandos, rutas de páginas, impresión, menús |
| `solo-app/` | Solo la app de escritorio (ver `solo-app/LEEME.md`) |
| `plantillas/` | Solo `inyectar.js` y las ventanas compartidas que no son de una zona |

Fuera de las zonas: `entrada.js`, `main.js` (la cadena de importaciones), `puente.js`, `exponer-tests.js`, `idioma.js` y `pwa.js`.

## Añadir un archivo
1. Créalo en la carpeta de su zona (`js/<zona>/` o `css/<zona>/`).
2. Enlázalo: un `.css` o un núcleo clásico, en `index.html`; un módulo ES, en la cadena de `js/main.js` (importa al anterior y el siguiente lo importa a él).
3. Ejecuta `npm run precarga`: regenera `CSS_PRECARGA` / `JS_PRECARGA` de `sw.js` a partir de `index.html` y `js/main.js` (el test `archivos-externos` comprueba que está al día).
4. Una vista o ventana nueva con HTML: `js/<zona>/plantilla-<nombre>.js`, su import y entrada en `js/plantillas/inyectar.js` y la etiqueta con `data-plantilla` en `index.html`.

El HTML de las vistas, del combate y de las ventanas ya no está en `index.html`: está en esas plantillas.
