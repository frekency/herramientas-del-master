# Changelog

Todas las versiones de «Herramientas del Máster». El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa [versionado semántico](https://semver.org/lang/es/).

Artifact publicado: https://claude.ai/artifact/N4KWLLNZUVYXCYNriSYwtP

## [1.178.0] - 2027-01-01
### Añadido
- **Planear viaje:** en «Consultar mapa», el máster traza la ruta del grupo sobre el mapa, pone el terreno de cada tramo y compara alternativas. Calcula los días, las raciones y el agua, también para los animales, a pie, a caballo o en carro.
- **Orientarse en el viaje:** en los tramos sin camino se anota la tirada hecha a mano o se tira en la app. Si el grupo se pierde, se recalculan los días y los suministros.
### Corregido
- Las tablas anchas del compendio caben en su página.

## [1.177.0] - 2026-12-31
### Añadido
- **Mapas pintados:** un tema nuevo en el Generador de mapas, «Pintado», con texturas, sombras y volumen. Vale para mazmorras, cuevas, campamentos y asentamientos. Los otros tres temas siguen igual.
- **Objetos pintados:** todos los objetos del mapa tienen también su dibujo «Pintado». Se elige en «Mapas», en «Dibujo y leyenda».

## [1.176.0] - 2026-12-25
### Cambiado
- **Entrar sin contraseña:** escribes tu correo, te llega un código y con él giras la llave. La sesión sigue abierta en cada dispositivo, como hasta ahora.
- **Cuentas de jugador:** el máster las crea con el correo del jugador, que entra con su código. Ya no hay contraseña provisional.
- Hace falta un SMTP propio y la plantilla del código en Supabase (pasos 3 y 4 de «Cuentas y catálogo» en el README).

## [1.175.0] - 2026-12-25
### Añadido
- **Ejemplar único:** casilla al crear un objeto propio. Si se da otra vez, la app avisa al máster de quién lo tiene ya.
### Corregido
- En iPhone, iPad y pantallas táctiles, el fondo del mapa y la vela del acceso ya no parpadean: se quedan quietos.

## [1.174.0] - 2026-12-25
### Añadido
- **Móviles de los jugadores:** con un código QR, cada uno ve su personaje en su móvil y recibe notas solo para él, que puede contestar en secreto.
- **Pedir a los jugadores:** tiradas en la mesa, en su móvil o en secreto, votaciones del grupo y relojes de progreso.
- **Puzles:** 12 tipos para la ventana de mesa, con intentos, sonidos y puertas que se abren.
- **Minijuegos:** 9 preparados y los que se creen, con normas, fases, tiradas y CD, y su cartel en la mesa.
- **Botín en la mesa:** un cofre o una bolsa que se abre, reparto de monedas y entrega a las fichas o al inventario del grupo. El cofre puede ser un mímico.
- **Mapas con vídeo:** fondo animado, efectos con transparencia y objetos en vídeo.
- **Momentos del combate:** presentar a un jefe, crítico y victoria en la ventana de mesa.
- **«Anteriormente en…»:** apertura de la sesión con lo publicado y el mapa con la ruta.
- **Atajos globales** en la app de escritorio, apagados de fábrica: turno, escena guardada, telón, silencio y crítico.
- **PDF:** hoja avanzada, cartas de conjuro, tomo de la campaña y libros del inventario.
- **Calendario de partidas:** en «Cuenta», un enlace para ver las próximas sesiones en Google Calendar, iCloud u Outlook. Las sesiones admiten hora.
- **«Revisar»:** propuesta de Claude para los textos del máster, que se acepta o se descarta. Necesita la clave de Anthropic en Supabase; sin ella, el botón avisa.
- **Mover fichas desde el móvil del máster** con botones de dirección.
### Cambiado
- **Móvil:** los libros son una hoja de pergamino a todo el ancho, con la cabecera en una fila y flechas en lo que se desliza de lado.
- Web y app tienen que ser de la misma versión: cambia lo que se envía a la mesa y a los dispositivos.
### Corregido
- En la app instalada en iPhone y iPad, la cabecera ya no queda bajo la barra de estado.

## [1.173.0] - 2026-12-25
### Añadido
- **Páginas propias en la hoja** para el artífice, el brujo y el explorador.
- **Reglas opcionales:** rasgos opcionales de clase de Tasha, Linaje personalizado, lecciones repetidas, espacios por encima del máximo y elecciones pendientes en multiclase.
- **Creador:** elecciones de nivel 1 de cada clase, y otra habilidad a elegir cuando la clase y el trasfondo dan la misma.
### Cambiado
- La armadura del equipo inicial entra ya equipada.
- Hay que volver a importar el Manual, Tasha, Xanathar y los módulos «(2017)» y «(2020)» para tener todos los cambios.
### Corregido
- **Las 13 clases del nivel 1 al 20**, las especies y los trasfondos, revisados contra el Manual: recursos, rasgos, conjuros y descansos.
- Las armas en plural del equipo inicial («Dagas», «Hachas de mano») ya tienen su ataque.
- El constructor rápido termina el artífice, y el rasgo Fabricante ofrece solo las herramientas de su tabla.

## [1.172.0] - 2026-12-24
### Añadido
- **Lanzar conjuros a nivel superior:** «Lanzar», en la hoja y en el combate, deja elegir el nivel del espacio, con los dados de cada uno y los espacios que quedan. Gasta ese espacio y los dados del conjuro pasan a ser los de ese nivel.
- **Curaciones:** los conjuros que curan tienen su tirada, con el modificador por aptitud mágica.
- **Rituales:** desde la hoja se pueden lanzar sin gastar espacio.
### Cambiado
- Proyectil mágico tira todos sus dardos juntos. En los conjuros de rayos se indica cuántos son; cada uno se tira por separado.
### Corregido
- «Tirar en una tabla»: al cerrar la ventana, desaparece en el acto.

## [1.171.0] - 2026-12-24
### Añadido
- **Luz, obstáculo y sonido en los objetos de los mapas**, de la app o de internet: cada uno puede dar luz, cortar el paso, tapar la vista y sonar (fuego, agua, viento, goteo, zumbido, un enlace o un archivo de la carpeta de sonidos). El sonido sale en el equipo del máster y sube al acercarse un personaje; se calla con «Oír los objetos».
- **Letras y números** en un círculo para marcar el mapa: al ponerlos, pasan solos al siguiente.
- **Ajuste del dibujo** en los objetos de internet: agrandarlo y centrarlo sin cambiar las casillas que ocupa.
- **Quitar desde la lista del mapa:** uno o todos los de un tipo, y se puede deshacer.
### Cambiado
- **Mapas:** los ajustes de la página izquierda van en apartados plegables, con su resumen a la vista.
- **Barra inferior:** solo la pantalla abierta va en cuero oscuro.
- Al explorar, la cabecera dice qué mapa es en vez de «Combate sin empezar».
- Web y app tienen que ser de la misma versión: cambia lo que se envía a la mesa.
### Corregido
- **La Crónica se abre mucho antes** con muchos capítulos, y el tablero de escritorio deja de medir sin parar.
- Retoques de contraste, tamaños y accesibilidad en toda la app. Retirado el estilo antiguo «limpio».

## [1.170.0] - 2026-12-24
### Añadido
- **Objetos de internet en los mapas:** «Mapas» › «Objeto» › «Añadir de internet…». Se pega el enlace de un PNG, GIF o WebP y queda en el catálogo, en su categoría, para todas las campañas. Los GIF se mueven también en la mesa y en los dispositivos.
- **Copia opcional** de cada uno en la cuenta, por si el enlace deja de funcionar. Hace falta ejecutar `supabase/objetos.sql`; los enlaces no necesitan nada.
### Cambiado
- Web y app tienen que ser de la misma versión: cambia lo que se envía a la mesa.

## [1.169.0] - 2026-12-24
### Añadido
- **Mapas con movimiento:** hogueras, campamentos, braseros, forjas y velas arden, los árboles se mecen y la luz parpadea con las llamas; si se apaga la luz, se apaga la llama. Objeto nuevo, «Antorcha de pared». Se puede dejar quieto por mapa.
- **Efectos en casillas:** fuego, humo, nube venenosa, ácido, agua, hielo, electricidad, telarañas o zona marcada. En Combate y Explorar, con el botón «Efectos» o el clic derecho; en Mapas, dentro de «Objeto». El fuego alumbra.
- **De la medición al efecto:** una forma medida puede dejar un efecto en las casillas que toca, y se le puede poner nombre (solo lo ve el máster).
- **Pantalla de carga en la mesa:** elemento de escena para narrar un viaje u otra transición, con imagen en movimiento lento, texto, animación encima y sonido que entra y sale poco a poco. Tapa la escena y, al quitarla, vuelve lo que había. Guardada como plantilla, se puede poner sobre cualquier escena desde «Ventanas».
### Cambiado
- Web y app tienen que ser de la misma versión: cambia lo que se envía a la mesa.

## [1.168.0] - 2026-12-24
### Añadido
- **Subclases con su mecánica en la hoja:** las 48 del Manual del Jugador y las que traigan los módulos importados dan solas sus recursos, conjuros, competencias, estados, ataques y bonos fijos (iniciativa, PG y habilidades). La subida de nivel ofrece también las subclases de los módulos.
- **Artífice** como clase elegible si un módulo activo la trae: creación, prefabricado, subida de 1 a 20, infusiones y especialidades.
- Un módulo puede traer la lista de conjuros de una clase y ampliar la de una subclase.
### Cambiado
- Los PG, la iniciativa y las habilidades de fichas ya creadas pueden cambiar: lo que da la subclase se suma solo.
- Para tenerlo hay que quitar el módulo del Manual del Jugador e importarlo de nuevo. En Supabase, volver a ejecutar `resumen_companero` de `supabase/personajes.sql` para que los compañeros vean el nivel y los PG del Artífice.

## [1.167.0] - 2026-12-23
### Añadido
- **Visión según hacia dónde mira cada ficha** en Explorar y Combate: 180° por defecto (se cambia por mapa o por ficha), se gira con un asa o con Q y E, y lo que nadie mira queda en niebla suave, también en la mesa. Las ventanas solo dejan ver de cerca y para abrir una puerta hay que estar al lado (con Mayús, igualmente).
- **Visión y sentidos** en personajes, criaturas y monturas: visión en la oscuridad, ciega, verdadera, alcance, ángulo y luz que llevan. El token sale ya preparado y se puede cambiar solo en el mapa.
- **Muros** rectos, por puntos o a mano alzada; normales, traspasables o bajos; con vértices que se mueven y se parten.
- **Luces** con radio, color y dirección; sus sombras cambian al arrastrarlas. Herramienta «Visión» en Mapas para probar qué se ve desde un punto.
- **Monturas y transportes en el mapa:** con CA, PG, velocidad y plazas. Los personajes suben y se desplazan con ellos; el daño vuelve a la ficha o a la nota del grupo. La nota del grupo lleva una lista de transportes.
- **Temas de mapa** Clásico y Moderno, 74 objetos, capas, leyenda dibujada en el mapa y objetos que solo ve el máster.
- **Cuadrícula del dibujo:** se detecta en los mapas que ya la traen o se marca un cuadro a mano.
- **Generador de PNJ** (`#generador-pnj`) y tablas aleatorias por categorías, con «Botín al azar» en la mesa y en la campaña.
- **Pantallas de los dispositivos:** cada ventana por QR lleva las pantallas que se elijan, hechas con bloques. Elementos nuevos de escena: nota, retrato, turno y últimas tiradas.
### Cambiado
- Las paredes de las cuevas generadas siguen el contorno dibujado; alguna cueva cambia un poco con la misma semilla.
- La sombra de la mesa sigue la forma de los muros. Web y app tienen que ser de la misma versión para entenderse.
### Corregido
- El mapa del combate podía quedarse sin repintar («Combate sin empezar»); ahora se recupera solo y avisa si algo no se puede pintar.
- En el editor de Mapas, el puntero iba desviado 2 px y los números disparaban atajos de la app.

## [1.166.0] - 2026-12-23
### Cambiado
- **Pestañas de los libros:** las mismas lengüetas en todos, por el borde derecho, con icono y el mismo texto que el título de su página. «Configuración DM» pasa a llamarse «Configuración». Por debajo de 900 px siguen las cintas en fila.
- **Páginas desiguales** desde 1200 px: el índice es más estrecho que el contenido en Compendio, Campaña, Mesa del máster, Iniciativa y ficha del personaje.
- **La Crónica** llena mejor cada página y necesita menos.
- **Barra inferior de la app:** la mitad de controles a la vista; los demás, en el desplegable del d20 y en «Más». Sale en todas las pantallas, también en las que no tienen libro, y el zoom se limita a lo que cabe en la ventana.
- **Combate:** libro más ancho; los encuentros guardados pasan debajo de «Añadir criatura» y dejan de tener página propia.
- **Tablero del máster:** vacío no reserva sitio; el libro se aparta al fijar la primera nota.
### Corregido
- Los espacios de conjuro de la ficha del combate no se veían.
- La ficha a pantalla completa se salía por la derecha en ventanas de 900 a 1300 px.

## [1.165.0] - 2026-12-23
### Añadido
- **Mapas (`#mapas`, solo máster):** libro para gestionar todos los mapas de la campaña. Se traen del ordenador (también arrastrando o pegando), de internet, de la app o del generador; se abren, duplican y borran. Editor de habitaciones, paredes, puertas (cerradas, abiertas, con llave o secretas), ventanas, luces, objetos y cuadrícula, con deshacer y guardado automático.
- **Visión, luz y paso en el mapa táctico:** paredes y puertas cerradas cortan la vista y el movimiento; zonas a oscuras o en penumbra, antorchas y otras luces, visión en la oscuridad de cada criatura. Las correcciones de un mapa llegan al que se está jugando. Las trampas, las puertas secretas cerradas y las criaturas que nadie ve no salen en la mesa.
- **Explorar (`#explorar`):** exploración sin turnos con niebla de guerra y alcance de movimiento; «Iniciar combate» con las criaturas elegidas y vuelta al mapa al terminar. Los mapas y el lugar de cada encuentro se eligen al planificar la escena.
- **Mapas de la propia app:** tablero de ajedrez, cuadrículas en blanco y oscura, hierba, losas, madera y arena.
- **Ventanas en dispositivos:** un código QR abre una ventana de mesa en un móvil o una tableta (`mando.html`), para los jugadores o para que el máster lleve combate, grupo, ficha, escena y sonido.
- **Mesa en el segundo monitor:** la app abre la ventana al iniciar y muestra los mapas a tamaño real (casillas de 2,5 cm). Las ventanas abiertas se ven y se manejan desde la barra baja.
- **Importar y exportar campaña** en un archivo `.json` (formato en `FORMATO-CAMPANA.md`). Cada campaña tiene su propio módulo de contenido.
### Cambiado
- La Pantalla del máster ocupa un libro a dos páginas.
- La mesa y Combate comparten un único mapa táctico, no una copia.
- El generador guarda los mapas con sus paredes, puertas y salas.

## [1.164.0] - 2026-12-22
### Añadido
- **Generador de mapas (`#generador`, cinta Mesa, solo máster):** libro con mazmorras (construidas o cuevas), aldeas, pueblos y ciudades (estilo esquemático o ilustrado) y campamentos con la hoguera siempre en el centro. Todo en metros y con cuadrícula de 1,5 m (o 3 y 6 m); la misma semilla da el mismo mapa. «Guardar como lugar» crea un lugar con la imagen, la cuadrícula y los datos para rehacerlo, listo para «Usar en el combate»; también exporta SVG y PNG. Lo elegido se conserva en las preferencias de la cuenta. Entrada en la paleta de comandos.
- **Medir áreas en el tablero del combate:** cuadrado, círculo, cono, línea y triángulo en metros, con las casillas que cubren; magnético a los vértices (el círculo, también al centro de la casilla), color, duración fija o temporal y menú de clic derecho (editar, cambiar duración, mover de capa, borrar).
- **Capas en el tablero:** crear, renombrar, reordenar, ocultar y bloquear; las capas ocultas no salen en la mesa. Las mediciones son de la sesión y no se guardan en el combate.
### Cambiado
- La página «Mapa» del combate ocupa el libro entero; la ficha se consulta en un cajón.
- La mesa enseña la zona que el máster ve con zoom (se puede desactivar) y ya no muestra el nombre del mapa salvo que se pida.

## [1.163.1] - 2026-12-22
### Añadido
- **Colores en las chinchetas de «Consultar mapa»:** cada chincheta permite elegir el color del fondo, del icono y del borde, y el de la letra, el fondo y el borde del letrero; cada uno con la opción «Auto».

## [1.163.0] - 2026-12-22
### Añadido
- **Consultar mapa (`#mapa`):** los lugares de la campaña, con o sin mapa propio y anidados unos en otros. Se navega por sus chinchetas y cada lugar muestra qué grupo, personajes y PNJ están en él. Cuando la escena cambia de sitio, la app propone mover al grupo y el máster confirma.
- **Chinchetas personalizables:** se añaden con clic derecho en el punto exacto; icono, tamaño y letrero (posición, tamaño de letra, fondo, borde, sombra u oculto).
- **Cronología del viaje** sobre el mapa, con reproducción y enlaces «Ver en el mapa» desde La Crónica.
- **Visibilidad y anotaciones:** un lugar nuevo solo lo ve el máster hasta que lo marca como conocido; una escena en un lugar oculto sale a los jugadores como «Lugar desconocido». Las anotaciones del mapa son solo del máster.
- **Lugares como mapa táctico:** cuadrícula propia y «Usar en el combate».
- **Ficha del grupo:** cada grupo tiene su nota (ubicación, estado, destino, transporte e inventario común), que se puede mencionar y que los jugadores leen si el máster lo permite.
- **Libros del inventario:** categoría «Libro» con entradas de título y texto; se escribe con una pluma en el inventario y se consulta siempre.
- **Fragmentos reservados del resumen:** `:::para Nombre` … `:::` deja una parte del resumen solo para algunos jugadores. Requiere aplicar `supabase/reservados-cronica.sql`; hasta entonces ningún jugador recibe esos fragmentos.
### Cambiado
- Iconos de la app, La Crónica y el diario redibujados con un mismo trazo.
### Corregido
- Las etiquetas de los campos de las notas de campaña salían vacías.

## [1.162.0] - 2026-12-19
### Añadido
- **Persecuciones en el libro del combate:** un mapa táctico de tipo persecución (se crea desde la portada del mapa vacío o con «+ Persecución») con pista de distancias, presas y perseguidores, iniciativa, Dash y cansancio, complicaciones de las tablas que tengas cargadas, presa alcanzada, y su entrada en La Crónica al terminar. Se guarda, se sincroniza y se retoma como un combate.
- **Mapa propio en cada mapa táctico:** nueva cinta «Mapa» del libro del combate con imagen de fondo (subida o enlace https; la imagen se guarda como handout de la Galería y el mapa solo guarda la referencia) y cuadrícula configurable (casilla, desplazamiento, columnas y filas, visible u oculta; 1 casilla = 5 pies). Las criaturas se colocan sobre la cuadrícula (arrastrando, con las flechas o desde la bandeja de sin colocar) y la posición viaja con el combate, la sincronización y los encuentros guardados. «Mostrar en la mesa» enseña el mapa con las fichas visibles (sin las ocultas y, en modo seguro, sin nombres de enemigos).
- **Huida y transiciones entre mapas:** el máster marca «Huye» a una criatura (un clic, con deshacer): sale de la iniciativa sin contarse como caída, queda anotada como «huyó» en el registro y en La Crónica y aparece en «Han huido», desde donde puede volver al combate o llevarse a otro mapa. En la cinta «Mapa» se definen «Salidas» (nombre, casilla o zona y mapa de destino, existente o nuevo); las criaturas pasan por una salida o «siguen a» otra a otro mapa conservando PG, estados, iniciativa y orden, y se anota en el registro de ambos. Las huidas se guardan, se sincronizan y se retoman con la partida.
- **Sesión en pausa:** la sesión en curso se puede pausar y reanudar (franja de sesión, Opciones del máster o portada); en pausa el contador de minutos jugados se detiene y el jugador ve «Sesión en pausa».
- **Retroceso del reloj** de la campaña (Opciones › Reloj, con confirmación y tope en el inicio de la campaña) y **calendario configurable por campaña:** Harptos (por defecto), Gregoriano o Propio (meses con sus días, días de la semana y era a elección del máster). Viaja en `cfg:reloj` para que los jugadores vean las fechas bien.
- **Imprimir la sesión** incluye arco, objetivos y pendientes (sin secciones vacías; nada para el jugador).
- **Marcapáginas en el compendio:** cinta ☆/★ en cada libro (Conjuros, Bestiario, Armería, Referencia, Homebrew y los de Héroes, Reglas y Objetos), estrella en el índice y casilla «Solo marcados». Se guardan en las preferencias de la cuenta (hasta 200) y viajan entre dispositivos.
- **Paleta de comandos (Ctrl+K):** grupo «En el combate» para encontrar y desplegar una criatura que ya está en la iniciativa (solo máster).
- **Exportación en Markdown de la ficha** con una sección «Monturas» (carga, capacidad e inventario).
### Cambiado
- «Añadir conjuro» de la hoja (Configuración DM) ya no ofrece ni admite conjuros de un nivel que el personaje aún no puede lanzar (los trucos siempre); un personaje que no lanza conjuros conserva la lista completa.
- Se retira la zona de estilo muerta `mesa-arcana` (el combate es un libro) y se limpian los restos de `.pagenav` y `--base-madera-img` (−30 KB de CSS).
- Interior: el guardado de la hoja pasa siempre por la puerta única de cambios (`pjSave` y `pjGuardar` desaparecen).
### Corregido
- Al terminar un combate se pintaba mal el resumen final (error de JavaScript al renderizar).
- «Mostrar en la mesa» del mapa táctico no enviaba la imagen si se repintaba mientras se preparaba.
- «Terminar turno» en una persecución no avanzaba si el participante ya se había movido.
- Las cintas de mapas del libro del combate ya no se solapan con la séptima cinta de página.

## [1.161.0] - 2026-12-19
### Añadido
- **Selector «Ver como…» en la cabecera:** permite ver la mesa como uno de tus jugadores y volver con «Volver a mi cuenta de DM».
### Cambiado
- **La web y los instaladores de escritorio van minificados:** `css/` y `js/` se minifican archivo a archivo al compilar (−25 % en bruto, −29 % comprimido). Cloudflare compila con `npm install && node tools/compilar-web.mjs`.
- **«Unir personaje» es una ventana** en vez de una vista aparte.
- **Código reorganizado por zonas** (`js/<zona>/` y `css/<zona>/`) y el HTML de las vistas sale de `index.html` a plantillas (1.965 → 229 líneas); sin cambios de comportamiento.
### Corregido
- Test del inicio de sesión intermitente (el observador del acceso cerraba el diálogo que abría el propio test).

## [1.160.0] - 2026-12-18
### Añadido
- **Un solo libro «Mesa del máster» (para el jugador, «Mi mesa»):** Cuenta y preferencias, Campañas, Historial de tiradas y Novedades son páginas del libro, igual que, solo para el máster, Pantalla del máster (ventana de mesa), Cambios de jugadores, Módulos y Revisión. El índice va por grupos: Sesión, Revisar, Registro y Cuenta y ajustes; la cinta «Mesa del máster» del catálogo los sigue y la paleta de comandos los encuentra.
- **Preferencias desplegadas en la página Cuenta:** distancias, vista del combate, peso, actualizaciones, modo seguro, bandeja de dados y bloqueo con PIN, con los mismos controles de siempre.
- **La cabecera lo reúne todo:** el acceso a la cuenta («Entrar» o tu nombre), la pastilla «Combate · R3» del combate en curso y los avisos de revisión y de cambios de jugadores, visibles desde cualquier libro.
### Cambiado
- Quitado el diseño antiguo: la barra de secciones, la portada de bloques, Utilidades, el botón «Campañas: cambiar y crear» de las cabeceras de Campaña y las ventanas de Cuenta, Historial, Preferencias y Campañas. Las rutas viejas (`#utilidades`, `#modulos`, `#revision`, `#cambios-jugadores`, `#mesa`, `#cambios`) llevan a las páginas nuevas.
### Corregido
- Al volver al libro «Mesa del máster» a la misma página tras salir de él (por ejemplo «Ver historial» desde la bandeja de dados), el foco entra en la página.
- El aviso «Sin módulos» del catálogo lleva directo a Módulos.

## [1.159.0] - 2026-12-18
### Añadido
- **Planificador de la sesión:** «Planificación» se organiza en cuatro partes: Guion (arco, plan, introducción y objetivos), Escenas, Implicados (PNJ y lugares de la campaña, con enlace a su nota) y Pendientes (con contador de lo que falta). Se recorren con las flechas, Inicio y Fin.
- **Reordenar escenas arrastrando** con el asa ⠿ (ratón o dedo, con marca de dónde caerá y Escape para cancelar), con **Alt + ↑/↓** y **Alt + Inicio/Fin**; los botones ↑/↓ siguen. El foco vuelve a la escena movida y se anuncia el cambio a los lectores de pantalla.
- **Id estable de escena:** cada escena lleva su propio id (las antiguas lo reciben al abrir la sesión), de modo que la escena abierta ya no salta al reordenar.
- **Modelo de sesión:** `arco`, `objetivos`, `pendientes`, `pnj`, `lugares` y `minutos` se conservan al guardar y cargar. Nada de esto llega a los jugadores.
### Corregido
- El desplegable «Añadir encuentro…» de una sesión no hacía nada desde la v1.143.0 (un comentario se comía la línea siguiente).

## [1.158.1] - 2026-12-18
### Cambiado
- **Cabecera:** se quita del todo el antiguo selector de campañas (arriba a la derecha). La campaña se cambia desde el índice del libro, el botón de Campaña o «Campañas» en la portada.

## [1.158.0] - 2026-12-18
### Añadido
- **Barra baja de dados rediseñada:** solo el d20 y una flecha que despliega hacia arriba el resto de dados; indicador del número de dados (rueda, flechas y teclado), selector desventaja · normal · ventaja (2d20 y se queda con el menor o el mayor) y botón para que las tiradas sean privadas o públicas (solo el máster). Corregido el botón ↑ que no hacía nada y tapaba el d100 a partir de 1600 px.
- **Arranque medible:** Preferencias muestra «Último arranque» con el tiempo de cada fase (cuenta, interfaz, campaña, DM, módulos, app).
- **Compilación de escritorio vigilada:** se lanza cada día sin publicar y abre una incidencia si Windows o Mac fallan; la suite prueba también `desktop/` simulando macOS; `tools/estado-compilacion.mjs` y `tools/pasar-tests.mjs` (repite en solitario solo lo que falla con carga).
### Cambiado
- **Primera carga completa:** tras iniciar sesión, la pantalla de carga espera a campaña, personajes, DM, módulos y funciones de la app, de modo que lo primero que se ve ya está todo cargado (con tope de 15 s).
- **Acceso con teclado en el móvil:** el libro mide el teclado con `visualViewport` y deja a la vista correo, contraseña y llave, sin depender de `requestAnimationFrame`.

## [1.157.1] - 2026-12-17
### Corregido
- **App de escritorio (Mac):** la prueba de `mesa.test.mjs` simulaba Electron sin `Menu.buildFromTemplate`, que en macOS usa `main.js` para la barra de menús; fallaba solo allí y cancelaba la compilación del instalador de Mac desde la 1.155. Sin cambios en el programa.

## [1.157.0] - 2026-12-17
### Añadido
- **Barra baja (solo app):** la placa de la cuenta se baja al borde inferior, al 100 % del ancho, ocultable y con accesos rápidos; el libro sube y el tablero la respeta.
### Corregido
- **Acceso en el móvil:** el teclado en pantalla ya no tapa los campos ni la llave; el libro mide lo que queda a la vista (`visualViewport`) y se desplaza hasta el campo con foco.
- **Primera sincronización de la sesión:** solo baja lo de la cuenta y no marca como edición propia el grupo creado por defecto, así que ya no sale el aviso falso de «has guardado sobre un cambio de otro dispositivo» ni se pisa el grupo de la cuenta con uno vacío.
### Cambiado
- Los avisos de confirmación del reloj de la campaña y del tablero usan el diálogo de la casa en vez del del navegador.

## [1.156.0] - 2026-12-17
### Añadido
- **Grafo de relaciones (app y web):** Alt+Mayús+G, la paleta, un botón en la barra de la campaña y «Ver en el grafo» en cada nota. Filtros por tipo, estado y actitud, búsqueda, ficha lateral y leyenda.
- **Propiedades de relación** en PNJ, lugares, tiendas, misiones, puzzles y notas («miembro de», «padre o madre de», «enemigo de»…): se leen al revés desde el otro lado y se dibujan con flecha, etiqueta y color por familia. Los jugadores solo ven las marcadas «Jugadores».
- **Estado y actitud del PNJ en el grafo:** los muertos y desaparecidos salen atenuados y el anillo marca la actitud.
- **Posibles notas:** el panel «Relacionadas» propone los nombres propios del texto que aún no son nota, para crearlos o descartarlos.
- **Relacionadas** también en la hoja del personaje y en la portadilla del diario; las pastillas del tablero muestran el tipo de relación.
### Cambiado
- Al renombrar una nota se actualizan las relaciones, los campos de nombre y los `[[enlaces]]` que la nombraban.

## [1.155.0] - 2026-12-17
### Añadido
- **Tablero del máster (solo app):** una pizarra a la derecha del libro, en Combate, Campaña y la ventana de mesa, para dejar a mano fichas del compendio, listas y notas propias, y enlazarlas entre sí. Se fija con Mayús+Intro en la paleta, «Fijar» en una ventana flotante o la bandeja del tablero. Está siempre a la vista: el libro se aparta a la izquierda y la pizarra queda reservada aunque esté vacía (la tecla T la oculta). Se guarda en las preferencias de la cuenta.
- **Fichas flotantes desde la paleta** en el combate, en la campaña y en la ventana de mesa.
- **Menú de Esc en la app de escritorio:** volver, bloquear, pantalla completa, zoom, mantener la pantalla encendida, uso de memoria y CPU y cerrar la aplicación. Soltar un `.json` de sesión sobre la ventana la importa.
- **Clic derecho propio en la app:** criaturas del combate (daño, curar, estados, duplicar, ocultar a jugadores…), Bestiario, personajes (abrir, añadir al combate, retirar, quitar de la campaña…), conjuros y objetos del compendio (darlos a cada jugador) y notas del tablero.
- **Escritorio:** zoom con teclado, menú nativo en macOS, mesa en un segundo monitor y Electron fijado en la 45.4.1.
### Cambiado
- **La web es solo de consulta y preparación:** lo que solo tiene sentido en la app (tablero, ventana de mesa) no se pinta ni avisa de que falta. Nuevo `tools/compilar-web.mjs` (`dist-web`) que deja fuera `js/solo-app/` y `css/solo-app/`.
- **Menos CPU:** el fondo animado ya no gasta de forma continua; solo se anima con la pantalla bloqueada, al cargar o tras 30 s de reposo (y con «Efectos» activado).

## [1.154.0] - 2026-12-16
### Cambiado
- **La cuenta es la única fuente de datos:** la web y el escritorio trabajan siempre en línea contra la cuenta. Se acabaron la copia local, el modo «copia local», los datos de ejemplo, `window.claude`, el almacén SQLite del escritorio y las copias automáticas. Sin conexión, la app dice «Hace falta conexión a internet» y ofrece reintentar. Se conserva descargar y restaurar la copia completa en JSON a mano.
- **Arranque sin doble carga:** la sesión y los datos de la cuenta se bajan antes de pintar la app (`js/entrada.js`); ya no hay recarga al entrar ni el aviso repetido de «se ha añadido una campaña a tu cuenta».
- **Sincronización por avisos en tiempo real:** una tabla `marcas` y Realtime avisan de los cambios; sustituye a los vigilantes por intervalo (si no está disponible vuelven los intervalos antiguos). Las subidas salen solas poco después de editar.
- **Gana el último que guarda:** ante una edición en dos dispositivos se queda la última; se avisa («Has guardado sobre un cambio hecho desde otro dispositivo»). Los diarios se siguen fundiendo por entrada y la cuenta sigue mandando donde no se puede escribir (permisos, campaña cerrada).
- **Aviso «No guardado»:** si no hay red o la cuenta no deja guardar, un indicador abajo a la izquierda lo dice y se reintenta solo (5 s, 15 s, 60 s). Cerrar la pestaña con cambios sin subir pide confirmación.
- **Historial de tiradas en la cuenta:** el máster elige si sus tiradas son públicas o privadas (por defecto privadas, interruptor en el historial y botón por tirada). Las públicas las ven también sus jugadores como «Del máster». Hasta 200 tiradas por campaña.
### Base de datos
- Ejecutar en Supabase `supabase/versiones.sql`, `supabase/marcas.sql` (tabla de avisos y Realtime) y `supabase/tiradas.sql` (nueva clave `tiradas` en `datos_usuario`).
### Quitado
- Avisos y botones de «copia local», los datos de ejemplo, las copias automáticas del escritorio y su SQLite. En el escritorio el PIN del bloqueo hay que ponerlo otra vez.

## [1.153.0] - 2026-12-13
### Cambiado
- **App de escritorio a pantalla completa y sin barra de título:** arranca siempre a pantalla completa con todo el alto para el libro. F11 entra y sale; Ctrl+Q cierra.
- **Bloqueo de pantalla con la carta de cartógrafo viva:** bloqueada y en reposo solo se ve el fondo animado; el formulario del PIN aparece al pulsar una tecla. Ahora también funciona en el navegador (a mano con Ctrl+Mayús+L o por inactividad).
### Corregido
- **Aviso de sincronización de personajes:** dejaba siempre la culpa en `supabase/personajes.sql`. Ahora solo la menciona si la tabla no existe y, en cualquier otro caso, dice el motivo real y su código (sesión caducada, permisos, red…).

## [1.152.0] - 2026-12-13
### Cambiado
- **Tira de turnos como rueda:** en el libro del combate, la criatura con el turno ocupa siempre la zona fija del centro (sobre el lomo del libro), resaltada y algo más grande, y las demás giran a su alrededor en el orden de iniciativa, cada vez más tenues cuanto más lejos del turno. Al pasar turno la rueda gira con una animación (con «Efectos» encendido). Se quitan las flechas y el desplazamiento del carrusel; los círculos recuperan su tamaño de siempre (44, 56 y 68 px).

## [1.151.0] - 2026-12-13
### Cambiado
- **Combate sin contadores por bando:** la banda de «Turnos» ya no muestra las píldoras de Enemigos, Jugadores y Aliados; los círculos de iniciativa son más grandes (64 y 84 px con pantalla amplia) y se reparten por todo el lado derecho de la banda.

## [1.150.0] - 2026-12-13
### Cambiado
- **Bloqueo de pantalla con el mapa vivo:** al bloquear, la aplicación se oculta y se ve la carta de cartógrafo del fondo (con ruta, rosa y marcas en movimiento si «Efectos» está encendido) bajo la placa del PIN, en vez de un color plano. Solo con la base de cuero.

## [1.149.0] - 2026-12-13
### Añadido
- **Retomar combates sin terminar en cualquier dispositivo:** un combate empezado se guarda solo (con un breve retardo) como una «partida» dentro de un encuentro, que viaja a la cuenta como el resto de encuentros. Un combate iniciado en el Mac se puede retomar desde la web.
- **Entrada al mapa táctico:** con el mapa vacío, «Crear encuentro», «Cargar encuentro» y «Retomar» (solo si hay combates sin terminar). «Retomar» también aparece al principio del menú de cargar encuentros.
- **Encuentros individuales y de campaña:** en Campaña → Encuentros, desde una campaña con nombre se ven los grupos «De la campaña» e «Individuales» (los de la campaña local), con la marca «en curso · ronda N», «Cargar al combate» y «Retomar». Retomar un individual lo adopta la campaña activa (un temporal se mueve; uno hecho a mano se copia).
### Cambiado
- Los encuentros temporales que crea la app al empezar un combate se borran al terminarlo; uno hecho a mano conserva el encuentro y solo pierde la partida.

## [1.148.0] - 2026-12-13
### Añadido
- **Quitar varias criaturas del combate a la vez:** un botón de papelera en la barra de la lista activa casillas en cada fila y una barra con «Todas», «Ninguna», «Caídas» y un atajo por bando; «Quitar N» pide una sola confirmación, deja una sola línea en el registro, reajusta el turno y se deshace entero con un solo Deshacer.
### Cambiado
- **Combate más compacto en portátiles pequeños (13"):** en ventanas de 860 px de alto o menos las fuentes del libro del combate bajan (un 10 % y un 16 % por debajo de 760 px), el aviso de «Sin cuenta» y la cabecera de la página ocupan una línea, los botones con ratón miden 34 px, las filas de iniciativa son más bajas y caben 4 filas a 1440×780 (antes 2). La barra de selección queda fija arriba al desplazar la lista. Con pantalla táctil y en ventanas grandes no cambia nada.

## [1.147.2] - 2026-12-13
### Corregido
- **Una sola carga al refrescar con sesión guardada:** si los datos de la cuenta se acaban de bajar, la segunda carga no vuelve a pedirlos a la red; el dado de carga gira sin parar, la carta aparece desde el primer fotograma y la animación del trazo se reanuda donde iba.

## [1.147.1] - 2026-12-12
### Corregido
- **Doble carga al iniciar sesión en la web:** el libro de acceso se queda abierto con «Cargando tus datos…» hasta que bajan los datos de la cuenta y la app se muestra una sola vez, ya con datos; si hay que recargar, se recarga sin haber enseñado la app vacía. Si la cuenta tarda más de 15 s, se abre igual y avisa.

## [1.147.0] - 2026-12-12
### Añadido
- **Placa de latón en el libro:** en escritorio la cabecera desaparece de las pantallas-libro y sus funciones pasan a una placa a caballo sobre el borde superior del libro, con «Inicio», un campo de búsqueda (en el catálogo filtra los libros; en los demás abre la paleta, también con Ctrl K) y «Entrar». Siempre queda por encima de la animación al cambiar de libro.
- **Borrar campaña:** nueva opción «Borrar» en la cinta Opciones del libro de campaña (solo para el máster), con diálogo que resume lo que se borra, copia previa opcional y confirmación escribiendo el nombre. Los personajes de la campaña se conservan y pasan a «Mis personajes», sin campaña.
- **Flecha de desplazamiento:** cuando una página del libro no cabe, una flecha de latón centrada abajo avisa y avanza al pulsarla.
- **Historial y pantalla completa flotantes** abajo a la derecha (solo el icono en ventanas reducidas). El aviso de descarga de la app de escritorio pasa a las Preferencias.
### Cambiado
- **Un solo tamaño de libro en toda la app** y a todo el alto de la ventana (proporción entre 1,1 y 1,414), centrado y sin estirarse en pantallas anchas.
- **Todos los libros con el acabado del catálogo:** páginas izquierda y derecha siempre iguales, canal dorado central con remaches, marco interior con esquinas y cantoneras; cada libro conserva su color y su decoración.
- **Crear personaje, como libro:** método, paso a paso, constructor rápido y prefabricados en un libro de dos páginas con cintas y la ficha en construcción a la izquierda.
- **Combate:** las pestañas de mapas pasan a cintas en el borde derecho del libro.
- Sombra del pliegue más suave y más aire entre el contenido y el centro del libro.

## [1.146.0] - 2026-12-11
### Añadido
- **Roles DM y jugador:** el DM crea cuentas de jugador y puede crear personajes y asignárselos; el jugador crea los suyos. El jugador ve sus personajes, sus campañas con su Crónica, el Compendio, preferencias básicas y el buscador.
- **Módulos de la casa por DM:** lo que el DM activa (p. ej. su Manual del Jugador) les llega a todos sus jugadores sin que añadan nada. Las criaturas se ven (nombre, tipo, tamaño, imagen) pero sus estadísticas quedan en «Contenido censurado»; el jugador tampoco puede ordenar ni filtrar por VD, CA o PG. Nuevo `supabase/modulos-dm.sql` y la función `crear-jugador` liga al jugador con su DM.
- **Personajes sin copia:** un personaje se une a una sola campaña o one-shot sin duplicarse (mismo progreso); «Unir a…», «Unir a esta campaña» y «Quitar de la campaña» en la hoja; el creador permite crearlo ya unido y el DM asignarlo a un jugador. Los personajes se sincronizan en la tabla `personajes` (nuevo `supabase/personajes.sql`).
- **One-shots:** campaña de una sola sesión que se crea, se cierra y se reabre; los jugadores quedan en solo lectura al cerrarla. Nuevo `supabase/oneshot.sql`.
- **La Crónica por pertenencia:** el jugador solo ve la campaña si tiene un personaje unido; sin él ve el nombre y el aviso «Unir personaje». De sus compañeros solo ve nombre, retrato, clase y PG.
- **El libro como menú:** Grupo, Buscar, Ctrl K, historial de tiradas, Efectos y pantalla completa tienen su renglón en el catálogo.
### Cambiado
- **Cabecera:** la portada va sin cabecera y el resto de pantallas tiene una barra de una sola fila con «Inicio» y el título de la vista.
- El aviso «No tienes ningún módulo activado» pasa a ser una nota dentro del libro y, para el jugador, avisa de que su máster aún no ha compartido módulos.
### Corregido
- `crear-jugador` avisa si la cuenta se crea pero falla el alta en la campaña.
- Diario: «Mis notas de la sesión» ya no saltan enteras a la segunda página; hoja del Grimorio: una página que cabía ya no se desplaza 10 px; `--barh` se actualiza al entrar o salir de la portada sin un fotograma de retraso.
### Para aplicar en Supabase
- Por este orden: `oneshot.sql`, `modulos-dm.sql`, `personajes.sql`; y redesplegar `crear-jugador`. Sin `personajes.sql` aplicado las fichas no se sincronizan.


## [1.145.0] - 2026-12-11
### Añadido
- **Pantalla completa para móvil y tablet:** botón en la barra de secciones (junto a «Entrar») para ver la app como una aplicación. Solo aparece con pantalla táctil y fuera de la app instalada; en el iPhone, donde Safari no permite pantalla completa, explica cómo añadirla a la pantalla de inicio.

## [1.144.0] - 2026-12-11
### Añadido
- **El combate como libro:** libro de dos páginas (desde 681 px) con el orden de iniciativa y la ficha del turno, registro y opciones en páginas finales; se abre desde «Mapa táctico» en la Mesa del máster. Cabecera de «Turnos» con ronda y turno, círculos centrados con carrusel y turno actual en grande; mandos («Empezar», «Siguiente», «Anterior», «Terminar», deshacer) al pie del libro; barra superior siempre de una sola fila.
- **Varios combates a la vez (mapas tácticos):** cada mapa táctico es una cinta con su combate; mover criaturas entre mapas deja la marca «De: mapa»; cada mapa sigue o fija una ventana de la mesa de jugadores.
- **Bandeja de dados en todo:** iniciativa, PG, recargas, dado de golpe, 4d6 del creador y clima, tiradas masivas de golpe con un dado por criatura y cartel sin suma. «Tirar iniciativa PNJ» solo tira a quien no tiene iniciativa.
- **Salvaciones contra muerte:** tirada desde el rótulo (dado negro) o a mano; con tres fallos, jugadores y aliados quedan muertos y se saltan sus turnos. Estados plegados.
- **Encuentros y La Crónica:** «Cargar encuentro» en cada combate nuevo; nombres repetidos numerados; el combate terminado se guarda en La Crónica como entrada oculta (solo máster) con su registro resumido.
- **Persecuciones (núcleo de reglas):** reglas del DMG 2024 con captura a 1 casilla, modo manual completo y añadir perseguidor; sin pantalla todavía.
### Cambiado
- Se quitan los datos de ejemplo de toda la app.
- «Jugar en mesa» pasa a llamarse «Mapa táctico».

## [1.143.0] - 2026-12-10
### Corregido
- **«Mostrar en La Crónica» en fichas compartidas:** la casilla y el bloque «Lo que ven los jugadores» ahora se ven también en fichas compartidas con los jugadores (PNJ, lugares, tiendas, misiones), con un botón «Pasar a «Solo yo»»; la ficha se repinta al cambiar «Quién puede verlo», así la casilla aparece sin cerrar y reabrir la ficha.

## [1.142.0] - 2026-12-10
### Añadido
- **PNJ en La Crónica:** cada PNJ puede mostrarse en el libro con su foto, nombre, estado actual (Vivo, Herido, Cautivo, Desaparecido, Muerto), si acompaña al grupo y el texto «Lo que ven los jugadores» en Markdown; se activa con la casilla «Mostrar en La Crónica». El resto de la ficha del PNJ sigue siendo solo del máster.
- **Markdown en «Lo que ven los jugadores»:** el bloque admite Markdown en lugares, tiendas, misiones y puzzles; la descripción pública de las misiones también se pinta con Markdown en La Crónica.
### Corregido
- **Atajos de turno del combate:** →, Espacio, n, ←, p solo actúan en la pantalla de combate; antes, pulsarlos en cualquier otra pantalla (p. ej. La Crónica) arrancaba un combate en silencio y, con un PNJ que acompaña al grupo, abría el diálogo «¿Entran también en el combate?» y robaba el foco.

## [1.141.0] - 2026-12-10
### Añadido
- **Portada cerrada de La Crónica:** el libro se ve primero cerrado, con tapa de cuero negro y plata, título, nombre de la campaña, progreso de lectura y «N nuevos»; se abre con «Empezar a leer» o «Continuar donde lo dejé» y gira por el lomo (sin animación con «menos movimiento»). Las rutas a una cinta o capítulo y el enlace del diario abren el libro directamente.
### Cambiado
- **Importar sesión:** avisa si la fecha del mundo trae una fiesta que no existe o el Escudo-encuentro en un año no bisiesto (la sesión se importa sin esa fecha); el aviso de novedades de la portada ya no recalcula todo el libro al pintar la estantería.

## [1.140.0] - 2026-12-10
### Añadido
- **La Crónica, el libro de la campaña para los jugadores:** un libro propio (`#cronica`, en la estantería de la portada) con un capítulo por sesión jugada (su fecha del mundo, el resumen compartido y las escenas publicadas) y cintas PNJ, Misiones, Próximas, Eventos y Línea del tiempo. Solo enseña lo que el máster ha publicado: nada de sus notas, secretos ni planes. El marcapáginas (dónde se quedó leyendo cada uno) se guarda en la cuenta y viaja entre dispositivos.
- **Eventos del máster:** sección «Eventos» en Preparar para los hitos de la campaña (revelación, descubrimiento, alianza, traición, muerte, victoria, pérdida o giro) con fecha del calendario del juego (día y mes o fiesta, también rangos y años antiguos), un texto breve para los jugadores, notas privadas y la sesión o escena con la que van. Cada evento se publica o se anuncia antes de que llegue; un límite anti-spoiler impide que la Crónica enseñe lo que aún no ha pasado en la partida.
- **Fecha del mundo de la sesión:** al empezar y al terminar una sesión se apunta sola la fecha del reloj de la campaña, y el máster la puede cambiar en la propia sesión.
- **«Marcar como evento» desde una escena:** en la sesión en juego, una escena se convierte en evento con su fecha y su sesión ya puestas.
- **«Copiar a mi diario» y «Leer en la Crónica»:** cada capítulo crea en el diario del personaje del jugador la entrada de esa sesión con lo publicado (una por sesión; si ya está, «Ver en mi diario» la abre), y la hoja del máster del diario lleva «Leer en la Crónica» al capítulo.
- **Acceso desde Campaña y aviso de novedades en la portada:** el jugador tiene «Abrir la Crónica» en Campaña › Jugar, y el libro de la Crónica en la portada lleva una chapita con los capítulos sin leer o, si no hay, la próxima sesión; el máster la abre como vista previa.
### Cambiado
- **Importar sesión:** el formato `hdm-sesion` acepta los campos opcionales `sesion.fechaMundo` y `sesion.fechaMundoFin` (`{"a":1492,"m":5,"d":2}` o una fiesta, `{"a":1492,"f":"midsummer"}`); una fecha no válida se ignora con un aviso.

## [1.139.0] - 2026-12-09
### Añadido
- **Importar una sesión completa desde un archivo `.json`:** en «+ Nueva sesión» → «Importar sesión desde un archivo» (o pegando el texto). El formato `hdm-sesion` (versión 1) trae la sesión con sus escenas, PNJ, lugares, tiendas, misiones, puzzles, documentos, notas y encuentros con criaturas y eventos. Solo añade: lo que ya existe con el mismo nombre se conserva y se enlaza, la sesión entra siempre nueva y los errores o avisos se explican antes de tocar nada. Incluye «Descargar plantilla» con un ejemplo y el formato documentado en `FORMATO-SESION.md`. El mismo diálogo permite **escribir el resumen de la sesión y copiar un prompt ya montado para Claude** (reglas, formato y resumen); la respuesta de Claude se pega tal cual, con vallas de código y frases alrededor, y se importa.
- **El cansancio se aplica en la ficha:** cada nivel resta 2 a toda tirada de d20 (pruebas, habilidades, salvaciones, ataques e iniciativa) al final de la tirada, a la vista en el resultado («d20 14 + 3 − 4 cansancio»), en la hoja, el Grimorio y la tarjeta de combate del personaje; los modificadores de la hoja se ven normales. La velocidad sí aparece reducida 1,5 m por nivel (nunca por debajo de 0) y la iniciativa del combate ya lo lleva; el daño, la percepción pasiva y las CD no cambian. Con cansancio, la franja de datos lo avisa.
- **Bandeja de dados 3D:** cada tirada de la hoja, las fichas (ataque, prueba, daño y PG), la salvación contra muerte y los d20/d100 rápidos se lanza en una bandeja de cuero que aparece en el centro de la pantalla con dados 3D de verdad (dice-box, que se carga con la primera tirada) y, cuando paran, el total sale en grande encima con su desglose («Natural 20», «Pifia», «− 4 cansancio»). A los 3 s se va la bandeja y el cartel se queda solo con una barra dorada que baja durante 10 s (se pausa con el ratón encima o el foco dentro); se cierra al acabar, con su ✕, con Esc o con un clic fuera de él (un clic dentro ya no lo cierra), y la siguiente tirada lo quita. Sin 3D (la app abierta como archivo, sin WebGL o si dice-box falla o tarda) la bandeja sale igual con dados dibujados que se lanzan desde un borde y rebotan hasta su cara; con «menos movimiento», solo el resultado grande; se apaga en Preferencias → «Bandeja de dados 3D» y vuelve el aviso de siempre. Con la ventana de mesa en vivo y su capa de dados, las tiradas siguen yendo a la mesa.
- **Historial de tiradas:** se abre desde el botón flotante «Historial» de la esquina inferior izquierda, que está en todas las páginas (también en la hoja del personaje) y lleva una insignia con las tiradas de la campaña; desde «Ver historial» en el cartel del resultado de cada tirada, y desde el botón del dado de la barra del combate. Muestra la lista de las tiradas hechas en este dispositivo, de la más reciente a la más antigua y agrupadas por día («Hoy», «Ayer», la fecha), con la hora, quién tiró y qué, el desglose y el total (dorado con 20 natural, rojo con pifia). Se filtra por personaje y por tipo (d20 o daño), cuenta las tiradas y se borra con «Borrar historial». Se apuntan las tiradas con o sin bandeja de dados y las que vuelven de la ventana de mesa; las canceladas no. Se guarda por campaña, solo en este dispositivo (no se sincroniza con la cuenta), con las 300 últimas.
- **Abrir la app con un clic (`iniciar-app.bat`):** doble clic y se sirve la app en `http://localhost:8080/` (servidor mínimo `tools/servir.mjs`, también `npm run servir`), necesario para los dados 3D, que no funcionan abriendo `index.html` como archivo. Si el puerto está ocupado usa el siguiente. Los datos guardados en `file:///` no aparecen en `localhost`: se pasan con «Copias de seguridad» (exportar allí e importar aquí).
- **Ventaja y desventaja en la hoja del personaje:** junto a los puntos de vida (a la vista en todas las pestañas, también en el Grimorio) hay un selector «Desv. / Normal / Vent.» como el de los statblocks para las tiradas de d20 de la hoja (pruebas, habilidades, salvaciones, iniciativa y ataques). Se mantiene entre tiradas hasta que se cambia y vuelve a Normal al recargar; las tarjetas del combate siguen con su propio selector. Los efectos de clase activos dan ventaja solos: con la Furia, las pruebas de Fuerza (también Atletismo) y las salvaciones de Fuerza van con ventaja y un chip «Ventaja: Furia» lo indica; si además se elige Desv., se cancelan y la tirada es normal. Con ventaja o desventaja se tiran dos d20 y el desglose dice el origen («Ventaja (Furia)», «Desventaja (elegida)»). El +2 de daño de la Furia sale aparte con su origen («d12: 5 + 5 + 2 (Furia)»), solo cuerpo a cuerpo con Fuerza (también el ataque sin armas), y no se dobla con un crítico. Superviviente da ventaja en las salvaciones contra muerte.
### Cambiado
- **Código separado en archivos y módulos:** `index.html` pasa de ~23.700 a ~1.900 líneas; el CSS va en `css/` (17 hojas) y el JS en `js/` (núcleos como scripts clásicos; interfaz y servicios como módulos ES con `js/main.js` como punto de entrada). Sin cambios visibles; la app ya no puede abrirse como archivo suelto (`file://`): se usa la web, la app de escritorio o `iniciar-app.bat`. Los dados 3D, antes sin efecto por `file://`, ya no tienen esa limitación.
### Corregido
- **Vista previa de la ficha por campaña:** «Como jugador» se recuerda solo en la campaña donde se eligió, así que ya no esconde las herramientas del máster (Configuración DM, notas, devolver a la vida…) en las demás; si la cuenta devuelve a una campaña el rol de máster, su vista previa se quita.
- **Cansancio en los ataques manuales:** los ataques añadidos a mano enseñan su bono de siempre y, como los demás, restan el cansancio al tirar.
- **Cansancio en la salvación contra muerte:** resta al total del d20 (éxito con 10 o más) y el aviso lo muestra («d20 N − X = total»); el 1 y el 20 naturales siguen decidiéndose por el dado.

## [1.138.0] - 2026-12-06
### Añadido
- **Diario del personaje como libro:** el diario pasa a un libro burdeos propio (`#diario/<id>`) con entradas por bloques, plantillas, marcas de colores como cintas en el lomo que filtran el índice (hasta 12), entrada de sesión en dos páginas (hoja del máster | mis notas) y resumen de sesión automático.
- **Diario:** la sincronización une las ediciones por entrada, con lápidas para los borrados, así que dos dispositivos que escriben a la vez no pierden nada; las compras buscan el artículo en el compendio y rellenan nombre y precio.
- **Acceso como libro con llave:** la pantalla de entrada es un libro cerrado que se abre girando la llave.
- **Personajes y Tablas como libros:** la lista de personajes es un libro con «El grupo» y su panel, y las Tablas aleatorias viven en `#compendio/tablas` (los enlaces antiguos de `#tablas` redirigen).
### Cambiado
- **Borradores:** «Nuevo» no crea ni sube nada hasta que se escribe algo (notas de campaña, tablas, escenas, objetivos, objetos y entradas del diario).
- **Barra de navegación:** secciones Campaña, Personajes, Compendio y Utilidades, con la ventana de mesa y el combate como accesos propios.
- **Tests:** ajustados a la portada, los libros y la app de escritorio nuevos.

## [1.137.0] - 2026-12-06
### Añadido
- **Portada «El catálogo»:** la portada es un libro de cuero con cintas (Campañas, Personajes, Compendio y Mesa del máster), índice con los títulos completos, búsqueda (tecla `/`) y orden A–Z; en pantallas estrechas, vista de índice o de libro.
- **Mesa del máster:** Combate y Pantalla del máster (la ventana de mesa) por separado; dados rápidos en 3D sobre una bandeja, de 1d2 a 1d100, con varios dados y modificador.
- **Cambios de jugadores:** página nueva con lo que los jugadores han cambiado en sus fichas, el antes → después de cada cambio y aceptar o rechazar por cambio o por personaje.
### Cambiado
- **Libros:** todos comparten la misma cubierta; al pasar de un libro a otro, el primero se cierra y el siguiente se abre.
- **Barra superior:** una sola fila a todo el ancho.
- **Sesión en curso:** se muestra en la nota «Hoy» de la portada, sin franja arriba.
### Corregido
- Al borrar la campaña local ya no aparece una campaña «Mi campaña» fantasma.
- En ventanas bajas, la nota de Grupo ya no se sale del libro de campaña (el libro saltaba al volver de Grupo a Jugar).

## [1.136.0] - 2026-12-05
### Añadido
- **Libro de campaña:** la campaña pasa a ser un libro verde con cintas Resumen, Jugar, Preparar, Grupo y Opciones (Opciones solo para el máster); Grupo y Encuentros quedan dentro del mismo libro.
- **Resumen de la campaña:** fecha y hora del mundo con anillo de 24 h, estadísticas de sesiones y recuentos de preparación (el jugador solo ve lo publicado).
- **Opciones de la campaña:** sesión en curso, descansos y reloj en un mismo sitio.
- **Sesiones:** lista con cabecera, resumen y estados; «+ Nueva sesión» pide la fecha; vista previa «Lo que ven los jugadores».
- **Libros del compendio (primera tanda):** Reglas, Objetos, Clases, Subclases, Rasgos, Especies, Trasfondos, Dotes y Tablas se muestran como libros con estilo propio, cintas A–Z, índice con filtros y paginador; las rutas `#compendio/...` no cambian.
- **Ficha a pantalla completa:** botón «Pantalla completa» en Personajes, pensado para el iPad.
### Cambiado
- **Calendario:** tocar un día ya no crea sesiones; se retira el calendario del libro y la fecha se pide al crear la sesión.
- **Franjas de sesión y reloj:** la franja de la sesión desaparece con la sesión parada y pasa a Opciones dentro del libro; la del reloj solo se muestra en Resumen y Opciones.
### Corregido
- Las cintas del libro de campaña ya no se montan entre sí y el libro no salta al cambiar de página.

## [1.135.0] - 2026-12-04
### Añadido
- **Nueva portada:** estantería de libros de cuero sobre mesa de madera, con una balda «Mesa del máster» solo para el máster (Jugar en mesa, dados rápidos, Módulos, Revisión, Preferencias, Cuenta, Novedades); torre de libros en pantallas estrechas; los libros aparecen según hay contenido; animación al abrir un libro, círculo arcano al jugar en mesa y menú de dados rápidos.
### Cambiado
- **Estilo único en toda la app:** madera, cuero y papel; tema oscuro único (se quita la opción de tema claro; la impresión sigue en claro).
- **Sin campaña por defecto:** ya no se crea «Mi campaña»; la balda de campañas ofrece «Crear campaña».
- **Personajes:** si no hay ninguno, al entrar se abre directamente «Nuevo personaje».
- **Estilos siempre activos:** el Grimorio (ficha, compendio, campaña), la Mesa arcana y los anillos de combate quedan siempre activos; se quita «Estilos en preparación» y la casilla de efectos de Preferencias (el interruptor «Efectos» queda en la barra).
- **Preferencias:** más ancha y baja, en dos columnas, con Modo seguro, Bloquear y Novedades; «Copias de seguridad» pasa a Mi cuenta; desaparece el menú «Más».
- **Móvil:** barra superior solo con iconos y punto rojo en Campaña con combate en curso.
- **Contraste y foco:** bordes de controles legibles, foco de latón y mejor contraste en toda la app.
- **Escritorio:** la ventana de mesa usa la paleta de cuero.

## [1.134.1] - 2026-12-04
### Cambiado
- **Cambios del personaje:** los cambios a un personaje (PG, objetos, descansos, subida de nivel, grupo, importar o copiar a la campaña) entran por una sola puerta que guarda, avisa a la mesa y actualiza el combate siempre en el mismo orden; el combate devuelve los PG a la ficha por la misma puerta.
### Corregido
- Si falla poner al día la ficha, avisar a la mesa o actualizar el combate, ahora se avisa en vez de callar.

## [1.134.0] - 2026-12-03
### Añadido
- **Ficha como libro (estilo Grimorio):** la hoja del personaje se muestra como un libro de dos páginas con cintas de pestañas, paleta de comandos y anillos de recurso, con interruptor de estilo.
- **Inconsciente a 0 PG:** la hoja se sustituye por una página completa del libro con las salvaciones contra muerte (panel explicativo, círculos de éxitos y fallos y controles de PG), sin cintas ni paginador activos. Desaparece al curarse o estabilizarse. Si el personaje muere, el aviso pasa a la columna izquierda y la derecha queda solo con el inventario.
### Cambiado
- **Columna izquierda de la hoja:** recursos, gemas y huecos de conjuro alineados a la derecha; píldora de estado ajustada al contenido; sello redondo y sutil de «De campaña»; retrato de clase más grande; nombre de solo lectura en la hoja (se edita en Notas › Identidad); sin el rótulo «Hoja de personaje»; Descanso bajo Cansancio.
- **Rasgos:** sin círculos de uso en pantalla (siguen en el PDF). El libro es más estrecho (tope de 1260 px).
- **Inventario:** filas en dos líneas y controles más pequeños con ratón (44 px en táctil); caben de 3 a 6 objetos por página en lugar de 2.
### Corregido
- La píldora «Equipado» mostraba el checkbox nativo en la ficha bloqueada de un personaje muerto.

## [1.133.1] - 2026-12-02
### Corregido
- **Arranque de la web:** al abrir la app aparecían tres «minicargas» seguidas porque la página se recargaba sola hasta dos veces (bajada de datos de la cuenta y apertura de la campaña). Ahora esas recargas se juntan en una y la pantalla de carga se mantiene continua hasta que el arranque termina.

## [1.133.0] - 2026-12-02
### Cambiado
- **Hoja del personaje en móvil:** los PG, con Daño, Curar y Temporales, aparecen en la primera pantalla y la barra de PG queda fija bajo la cabecera en Combate. Orden: identidad, PG, espacios, descansos, salvaciones y contenido; las acciones de hoja van al final. Las casillas de espacios y salvaciones tienen 44 px de pulsación, los espacios se agrupan por nivel y las características van en 3×2 compactas. La pestaña elegida se centra al pulsarla.
- **Hoja del personaje en escritorio:** la columna izquierda queda bajo la cabecera con el retrato pequeño junto al nombre y se desplaza dentro de sí misma si no cabe. Statblock, Exportar e Imprimir pasan al menú «Hoja»; «Subir de nivel» sigue a la vista.
- **Notas de la hoja:** Notas y Diario a la vista; Retrato, Identidad, Experiencia y Personalidad plegados (al tocar el retrato se abre su sección). Los estados, resistencias, inmunidades y vulnerabilidades se añaden desde un único «+ Añadir…». Los campos de ataque manual tienen etiqueta visible.
- **Configuración DM:** el estado del personaje (Ha caído, Retirar), la copia de origen y el jugador asignado salen de la hoja y viven aquí; el jugador no los ve.
- **Textos:** «Inspiración» en lugar de «Insp.», monedas con su nombre, «Copia de» y «Jugador: sin asignar», y la nota de efectos de clase ya no habla del ratón.
- **Quitar un rasgo** pide confirmación y nombra el rasgo.
### Corregido
- El campo «Lugar de origen» de la personalidad no tenía etiqueta.
- Dos campos de la hoja (anotación del máster y nombre del recurso) no tenían nombre accesible.

## [1.132.0] - 2026-12-01
### Añadido
- **Subir de nivel, completo:** el diálogo pide además idiomas (Explorador), herramientas (Maestro del combate), la maestría con armas que sube la tabla y aplica las competencias fijas del nivel (salvaciones, habilidades, armas, armaduras y herramientas). Las invocaciones del brujo que exigen un truco que cause daño o pida ataque solo se ofrecen si lo tienes.
- **Dotes al subir de nivel:** solo se ofrecen las que cumples (requisitos y característica que suben, leídos del texto de la dote) y se aplican sus efectos (Resiliente, Experto en habilidades, Maestro de armas, Influencia feérica y sombría, Telepático, Telequinético, Lanzador ritual, Versado en un elemento, Don de la habilidad…).
- **Efectos de dotes en la hoja:** Duro (+2 PG por nivel), Veloz (+3 m de velocidad) y Alerta (competencia a la iniciativa), también en el resumen del creador, el combate y la hoja impresa.
- **Alto elfo:** tras un descanso largo se ofrece cambiar el truco del linaje; el cambio no se deshace al subir de nivel.
### Corregido
- **Especie:** el recurso del linaje se enlaza al rasgo de su nivel y lo que se borra a mano ya no reaparece al subir.
- **Conocimiento primigenio** pasa a la clase Bárbaro (lo eligen todas las sendas).
- **Diario del personaje:** borrar una página con texto pide confirmación.
- **Decisiones de descanso:** el botón para dejarlo como está se llama «No cambiar nada y cerrar el aviso».

## [1.131.1] - 2026-11-30
### Corregido
- **Hoja de personaje impresa:** los rasgos de clase salen agrupados por nivel («Especie y otros», «Nivel 1», «Nivel 2»…) tanto en la lista de la hoja como en las páginas finales con su texto completo. Con varias clases, el título lleva el nombre de la clase.

## [1.131.0] - 2026-11-30
### Añadido
- **Subir de nivel guiado.** El diálogo detecta lo que da cada nivel de clase, subclase y especie (rasgos, dotes, conjuros, recursos, formas de Forma salvaje…); los PG se eligen entre tirada y valor fijo, y todo lo que se decide al subir es obligatorio antes de confirmar. Incluye los lanzadores de un tercio (Caballero arcano y Embaucador arcano).
- **Tres métodos para crear personaje:** paso a paso, constructor rápido (clase, especie y trasfondo; el resto al azar) y prefabricados (12 fichas de nivel 1 con «Ver ficha» y «Reclamar»).
- **Monturas** en la hoja: las del Manual del Jugador con su capacidad o propias, con nombre, descripción, imagen e inventario propio con paso de objetos.
- **Diario del personaje** como objeto simbólico del inventario, con categorías y páginas que se rellenan desde la hoja. **Objetos propios** con ataque, usos, cargas, propiedades mágicas y contenedores que reducen peso.
- **Campaña vista por el jugador:** solo «Jugar» y «Grupo», con su diario y lo que el máster enseñe. **Panel de descanso** por personaje (qué recupera, decisiones pendientes y anotación de crafteo).
- **Notas del máster por personaje** en «En juego», solo para el máster. Viajan en una clave aparte (`dmn:`): antes iban dentro de la ficha sincronizada y los jugadores podían leerlas por red.
- **Recursos de subclase** (Guerrero de los dioses de la Senda del fanático) y rasgos de la hoja agrupados por nivel.
### Cambiado
- **Hoja de personaje impresa con el diseño de la hoja oficial de 2024:** cabecera con óvalo de nivel y escudo, columnas de características, página de magia, aspecto, equipo y monedas. «Rasgos de clase» lleva solo los nombres (con casillas de uso) y los textos completos van en páginas finales, junto con lo que no cabe en las cajas (conjuros, equipo, historia, notas).
- **Maestría con armas:** una elegida no se quita, solo se cambia por otra tras un descanso largo, desde la ventana del asistente.
- **Creador:** obliga a elegir trucos y conjuros de nivel 1 y nunca ofrece uno de un nivel que no se tiene.
### Corregido
- «Conocimiento primigenio» del Bárbaro ya no arrastra la tabla de la página; las fichas ya creadas se limpian al cargarse.

## [1.130.0] - 2026-11-27
### Añadido
- **Salvaciones contra muerte.** A 0 PG el personaje cae inconsciente en vez de morir: botón «Tirar salvación contra muerte» (10 o más, éxito; 9 o menos, fallo; 1 natural, dos fallos; 20 natural, recupera 1 PG) con el contador de éxitos y fallos y la regla desplegable. El daño a 0 PG es un fallo (dos si es crítico) y quita el estado estable; la muerte instantánea se aplica cuando el daño que sobra iguala o supera los PG máximos.
- **Personaje muerto.** Con tres fallos o seis niveles de cansancio la ficha se bloquea (solo se ve el inventario) y la tarjeta lo marca. El máster puede anotar la causa y devolverlo a la vida (Revivir, Resurrección o a mano); el historial de muertes se conserva.
- **Estados que te afectan** en la ficha: el cansancio con sus penalizadores por nivel y cada estado marcado con lo que provoca, tomado de su regla del compendio.
- **Equipo inicial en el creador:** la clase y el trasfondo ofrecen sus opciones (A, B o C); lo elegido pasa al inventario y el oro a la bolsa.
### Cambiado
- **Creador de personajes por bloques plegables:** cada bloque se cierra al completarse y se abre el siguiente; el pie indica qué falta para avanzar. Cada clase indica su manual de origen (Manual del Jugador 2024) y avisa si una versión viene de otro manual.
- **Tarjetas de personaje** con el token o el icono de su clase, barra de PG y color de clase; la hoja usa ese color solo en detalles.
- Tests del creador y de la ficha actualizados al nuevo flujo y a las reglas de muerte.

## [1.129.0] - 2026-11-27
### Añadido
- **Conjuros de la ficha por niveles** (Trucos, Nivel I…), sin elegir el nivel: lo da el compendio. Tabla con cabecera de columnas (nombre y escuela, alcance, ataque o CD, daño y notas) y fichas emergentes del compendio sobre el conjuro, Concentración y Ritual.
- **Conjuros siempre preparados** (por especie, rasgo o dote): no cuentan para los que se eligen y se indica de dónde vienen. Bardo, hechicero y brujo cambian los preparados solo al subir de nivel.
- **Automáticos mágicos** en Combate, separados de los físicos: trucos y conjuros preparados que hacen daño, con su tirada de ataque o CD y su dado.
- **Herramientas e instrumentos en el creador:** la clase y el trasfondo piden elegir su cupo (instrumentos musicales, juegos, herramientas de artesano) con el listado y el total a elegir.
- **PG temporales:** botón «Temporales» junto a Daño y Curar; no se acumulan (vale el mayor) y se pueden quitar.
### Cambiado
- **Aptitud mágica** de la hoja: resumen de aptitud, CD de salvación y ataque; se fija al crear el personaje y ya no se elige.
- La cabecera de la hoja muestra la subespecie («Gnomo de los bosques») y desaparece el bloque de especie de Rasgos.
- La hoja sigue el tema claro u oscuro; recursos y espacios de conjuro solo se recuperan con los descansos; más aire entre las secciones de Ataques.
- Paso Detalles del creador rediseñado y «Siguiente» corregido.

## [1.128.2] - 2026-11-26
### Cambiado
- **La web ya no guarda tus datos en la pestaña entre refrescos.** Al abrir o refrescar la página, el navegador solo conserva el inicio de sesión (más el bloqueo de pantalla) y todo —campañas, personajes, ajustes— se baja de la cuenta, igual que al volver a entrar. Los datos de la pestaña solo sobreviven a las recargas que provoca la propia app (cambiar de campaña, bajar la cuenta). Sustituye al proceso de reconstrucción al refrescar de la 1.128.1.

## [1.128.1] - 2026-11-26
### Corregido
- **Al refrescar la página en la web, el móvil vuelve a tener todo lo de la cuenta**, sin cerrar sesión y volver a entrar. Al refrescar se sube lo que haya pendiente y, si todo quedó guardado, se descarta lo que la pestaña tenía a medias (campañas, fichas y estado de sincronización) y se baja de nuevo desde la cuenta, volviendo a la campaña que estaba abierta. Si algo no se puede subir (sin conexión o con error), no se toca nada.

## [1.128.0] - 2026-11-26
### Añadido
- **Armas, en el Compendio.** Sección nueva (Compendio › Armas) para revisar contra el manual las armas de los módulos activos: categoría (cuerpo a cuerpo o a distancia, sencillas o marciales), daño, propiedades con su alcance, maestría, peso y precio, rellenados desde el compendio. Cada arma se puede marcar como revisada, filtrar por módulo o por datos que faltan, y la tabla se copia para pegarla en una hoja de cálculo.

## [1.127.1] - 2026-11-26
### Corregido
- **Los datos de la cuenta llegan al móvil al refrescar o al volver a la app.** Si la bajada no recargaba la página, las fichas se quedaban sin leer; ahora se vuelven a leer, el aviso de recarga se libera cuando no hay cambios y la app baja lo nuevo de la cuenta al volver a primer plano.

## [1.127.0] - 2026-11-26
### Cambiado
- **Ficha del jugador rediseñada**: resumen fijo (retrato por estado, vida, recursos, descansos corto/largo, inspiración, salvaciones de muerte y cansancio) y pestañas Combate, Rasgos, Conjuros, Inventario y Notas, sobre fondo de cuero. La CA y la velocidad se calculan desde la clase, la armadura y el escudo; ya no se editan.
- **Inventario con peso**: mochila separada de lo equipado, carga frente al límite, sintonía (máx. 3) y total de la bolsa. Pesos extraídos del compendio.
- **Rasgos por nivel** al crear, subir de nivel o elegir subclase; las fichas anteriores los reciben al cargar. Especie, trasfondo y subclase quedan fijas una vez elegidas (solo el tamaño se edita); la subclase se elige de una lista.
- **Pestaña «Configuración DM»** (solo máster): añadir recursos y rasgos propios y ver el registro de cambios.

## [1.126.0] - 2026-11-26
### Cambiado
- **Los módulos viven en tu cuenta, iguales en la web y en la app de escritorio.** Lo que añades, cambias o quitas en un sitio se ve tal cual en el otro (fichas, páginas e ilustraciones incluidas). Cada dispositivo vigila la cuenta y baja los cambios solo; ya no hay módulos distintos en cada lado. La primera vez que un dispositivo se une, lo suyo que la cuenta no tenga se suma en lugar de perderse.

## [1.125.1] - 2026-11-26
### Corregido
- **Asistente de personaje:** las especies, los trasfondos y las clases salen de tus módulos activos (por ejemplo el Manual del Jugador) y no de una lista fija.

## [1.125.0] - 2026-11-26
### Cambiado
### Añadido
- **Revisor de JSON** (`tools/revision-json.html`): cuadro de página editable en cada ficha, casilla para ver todos los elementos y no solo los pendientes.
### Corregido
- Conjuro «Zona de la verdad»: su descripción arrastraba un glosario entero.
- Test de revisión de JSON estable bajo carga (espera por sondeo en lugar de tiempos fijos).

## [1.124.0] - 2026-11-25
### Añadido
- **Recursos de clase desde los datos:** furia, inspiración bárdica, forma salvaje, acción súbita, canalizar divinidad, etc. se crean, ajustan y recargan solos según clase, nivel y características; descanso corto y largo devuelven lo que toca.
- **Efectos de los rasgos:** las 12 clases y sus subclases tienen sus efectos como datos (`tools/efectos-clase.json`): botones de estado (furia, ataque temerario…), usos instantáneos, inmunidades, ventajas, CD y avisos, cada uno con su origen.
- **Armas y armaduras estructuradas** (`tools/equipo.mjs`): daño, propiedades, alcance, maestría, CA, límite de Destreza y Fuerza mínima.
- **Statblock de personaje:** botón «Statblock» en la hoja; CA del equipo, ataques con tirada, multiataque, acciones, acciones adicionales, reacciones y lista de conjuros; se imprime.
- **PNJ con clase de referencia:** clase, nivel, subclase, características, habilidades y equipo generan su statblock y lo que entra al combate.
- **Progresión de clase estructurada** (`tools/prog-clases.mjs`) para los 20 niveles de cada clase.
### Corregido
- Tablas de progresión de las clases (Paladín nivel 20 y cinco subclases) y reglas de tablas de conjuros.

## [1.123.2] - 2026-11-25
### Corregido
- **Campos de formulario:** el buscador y los campos de dados de la mesa salían con la caja gris del navegador; ahora todo campo sin diseño propio usa la línea inferior.
- **Selectores:** la lista desplegada ya no hereda el amarillo del foco.

## [1.123.1] - 2026-11-25
### Cambiado
- **Mesa:** los botones de «Añadir a la escena» van uno por fila a todo el ancho.
- **Tablas del compendio:** las cabeceras de varias palabras se reparten en dos líneas centradas.
### Corregido
- **Paladín:** el texto «Romper un juramento» estaba mezclado en la fila del nivel 20 de la tabla; se recompone debajo de ella (con aviso «Revisar»).

## [1.123.0] - 2026-11-25
### Añadido
- **Ficha reducida al pasar el ratón:** filas de los listados y enlaces a elementos del compendio (clases, conjuros, criaturas, reglas…) enseñan un resumen flotante. Solo con ratón.
### Cambiado
- **Listados del compendio:** ya no se despliegan; pulsar una fila abre directamente su página.

## [1.122.0] - 2026-11-25
### Cambiado
- **Compendio de clases:** el listado es una cuadrícula con un recuadro por clase (dado de golpe, característica principal, salvaciones y subclase).
### Corregido
- **Tablas de las clases:** 43 tablas de conjuros reconstruidas desde la lista de conjuros, tablas de prosa, cabeceras, equipo y Cinturón corregidos. Las 37 fichas tocadas llevan el aviso «Revisar» (la columna Especial de 29 conjuros está deducida).

## [1.121.9] - 2026-11-25
### Cambiado
- **Tablas del compendio:** las cabeceras salen centradas y las largas («Bonificador por competencia», «Conjuros preparados»…) se reparten en dos líneas.

## [1.121.8] - 2026-11-25
### Cambiado
- **Fichas del compendio:** las que llevan tablas anchas (progresión de clases) usan todo el ancho disponible; el texto corrido mantiene una medida legible.
### Corregido
- **Cabeceras de espacios de conjuro:** 7 tablas mostraban «Espacios de conjuro por cada nivel de conjuro» en la columna de un nivel; ahora solo el número.

## [1.121.7] - 2026-11-25
### Añadido
- **Mesa: capa «Resumen del grupo»:** una tarjeta por jugador con vida (barra y PG temporales), espacios de conjuro y de pacto, recursos como la furia, y opcionalmente CA y agotamiento. Se actualiza sola al cambiar las fichas. Los jugadores solo ven nombres y cifras.
- **Herramienta de revisión de JSON** (`tools/revision-json.html`): abre un .json del compendio, muestra lo pendiente de revisar y guarda el resultado.

## [1.121.6] - 2026-11-25
### Cambiado
- **Tablas del compendio:** en pantallas de hasta 1000 px las tablas de 4 o más columnas (progresión de clases) se ven como una tarjeta por nivel; las de 3 columnas caben en 360 px y, si hace falta, se desplazan con sombra de aviso. Al imprimir salen siempre como tabla.
- **Limpieza de CSS:** 38 reglas sin uso retiradas.
- **Pantallas de la mesa:** el sonido ambiente gestiona tu lista de enlaces de audio.
### Corregido
- Editor de tablas aleatorias en móvil: las columnas caben y avisan si hay más a los lados.
- El contador de rondas de los estados mide 12 px en escritorio.
- Aviso «Revisar» (solo máster) preparado para fichas del compendio reconstruidas.

## [1.121.5] - 2026-11-25
### Corregido
- **Campos de formulario:** al enfocar (fondo amarillo), el texto de ayuda y el cursor pasan a tinta en vez de quedarse en gris, en claro y en oscuro.

## [1.121.4] - 2026-11-25
### Cambiado
- **Menú «Más» más corto:** se quitan Audio y Preferencias. Las preferencias se abren desde el botón del usuario (la cuenta) y la tarjeta de Utilidades; la tarjeta de Audio desaparece.

## [1.121.3] - 2026-11-25
### Corregido
- **Móvil:** la cabecera vuelve a quedar fija arriba al desplazarte.
- **Modo oscuro en la PWA:** los colores de la barra del sistema y del arranque de la app usan la paleta actual (antes eran los marrones del tema antiguo), y el fondo y el esquema de color se declaran desde el primer fotograma, para que no salga claro al abrir.

## [1.121.2] - 2026-11-25
### Corregido
- **iPhone:** la cabecera (título y buscador) ya no queda tapada por la franja de la barra de estado.

## [1.121.1] - 2026-11-25
### Corregido
- **Móvil:** la cabecera ya no se queda fija tapando las pestañas de arriba (en combate sí, porque lleva el turno) y la pestaña de la sección actual se lee: amarillo con tinta oscura, también en modo oscuro.

## [1.121.0] - 2026-11-25
### Cambiado
- **Móvil sin sobresaltos:** ninguna pantalla se sale del ancho; las tablas del compendio pasan a ser fichas (nombre grande y datos con su etiqueta), los filtros se reparten bien y los botones, pestañas, selectores y enlaces miden al menos 44 px.
- **Costura con la portada:** la cabecera lleva una tira de cuero, y los títulos de cada pantalla van a mano con subrayado amarillo.
- **Movimiento suave:** las notas de la portada caen sobre el cuero y se levantan al pasar el ratón (respeta «reducir movimiento»).
- **Estados vacíos con carácter:** un hueco discontinuo con letra a mano en combate y campaña.
- **Primeros pasos:** una campaña vacía ya no abre sola una ventana; la portada propone ponerle nombre, crear un personaje o probar con datos de ejemplo.
- **Accesibilidad y ligereza:** selectores con nombre accesible y solo dos familias tipográficas cargadas (Inter y Kalam).
- **Limpieza:** paleta de reserva igual a la del diseño actual y animaciones sin uso eliminadas.

## [1.120.0] - 2026-11-25
### Cambiado
- **Portada «pantalla del máster»:** la trasera de la pantalla del máster en cuero con costura y pliegues, con cuatro notas distintas clavadas (post-it con chincheta, nota con pliegue, hoja de cuaderno con cinta y ficha con la marca de un café), escritas a mano. Se ve igual en claro y oscuro.
- **El resto de la app, más sencillo:** títulos en tinta (el rojo queda para avisos), botones con borde fino y esquinas redondeadas, y el aviso de la app de escritorio como una línea discreta.
- **Campos de formulario:** línea inferior, como rellenar un impreso; al escribir se resaltan en amarillo.
- **Resaltado amarillo nuevo:** `#f0dc7c` en claro y `#e9cf55` en oscuro, con el texto en tinta oscura; el aviso de abajo usa el mismo amarillo.
- Se documenta el sistema de diseño en `DESIGN.md`.

## [1.119.0] - 2026-11-25
### Cambiado
- **Un solo estilo visual: «Limpio»** (colores y adornos de Cuaderno con una sola tipografía sans, escala corta y títulos rectos). Se quitan Cuaderno, Libro de reglas, Pantalla del máster, Clásico, Arcano, Taberna y Escritorio, y el selector de estilo.
- **Sincronización: manda siempre la cuenta (Supabase).** Si algo cambió en la cuenta y en este dispositivo, se queda lo de la cuenta. Sin conexión (app de escritorio) todo se guarda en local y se sube en cuanto vuelve internet.

### Eliminado
- Los conflictos de datos: el modo manual con elegir «la de este dispositivo / la de la cuenta», las copias de conflicto recuperables, sus avisos y pantallas, y la unión automática de módulos entre dispositivos.

## [1.118.0] - 2026-11-25
### Añadido
- **Reloj de campaña con el calendario de Harptos** (Reinos Olvidados): fecha de inicio de la campaña, hora del día, estación, descanso corto (+1 h), descanso largo (+8 h), horas o días de viaje y de exploración, y aviso de cuándo se puede hacer el siguiente descanso largo (24 h). Al finalizar una sesión se indican los días que han pasado en el juego. Sortea el clima del día según la estación. Los jugadores ven el reloj; solo el máster lo mueve.
- **Diario del personaje**: capítulos propios de cada personaje de campaña, que solo ven su jugador y el máster. Nace con el trasfondo y el lugar de origen. Pendiente de aplicar `supabase/diario-personaje.sql` para que el jugador lo sincronice.
- Los descansos de la ficha de un personaje de campaña preguntan al máster si suman su hora al reloj. En Campaña, el jugador ve la tarjeta «Mi diario» con acceso a su diario.
- **Lugar de origen** en el creador de personajes y en la hoja.
- **Inventario desde el compendio**: añade objetos del compendio a la ficha, con marca de sintonizable, usos (cargas) que se gastan y se recargan, y munición que se gasta de uno en uno.

## [1.117.2] - 2026-11-24
### Corregido
- Un jugador que entraba en un dispositivo donde ya estaba el máster veía la campaña como máster (criaturas, módulos, combate) y vacía. El rol (máster o jugador) ahora lo manda la cuenta en cada campaña, y si cambia, la app se recarga una vez.
- La sincronización de un jugador ya no quita en su copia local lo que no le llega: un jugador solo lee una parte de los datos y eso no significa que esté borrado.
- Crear la cuenta de un jugador: la función de Supabase no tenía permisos sobre las tablas y veía la campaña como inexistente; corregido en Supabase (permisos del rol de servicio).

## [1.117.1] - 2026-11-24
### Corregido
- Crear la cuenta de un jugador fallaba con «esa campaña no es tuya» cuando el enlace de la campaña guardado en el dispositivo apuntaba a un id que no existe en la cuenta. Ahora se comprueba antes: se enlaza a tu campaña de la nube con el mismo nombre (o se crea una) y, si la campaña es de otra cuenta, el mensaje lo explica.

## [1.117.0] - 2026-11-24
### Cambiado
- Sincronización: la cuenta manda. Ya no hay conflictos que resolver a mano: si algo cambia en dos sitios gana lo más reciente y la otra versión queda como copia recuperable. Sin conexión se sigue trabajando en local y, al volver la red, todo sube solo. Se sincroniza cada 10 s con la app abierta.
### Corregido
- El aviso de «conflictos por resolver» que reaparecía tras resolverlo: lo que se descarga de la cuenta ya no se confunde con una edición propia.
- Compendio: «Referencia rápida» vuelve a verse con ese nombre en la portada y en la propia vista.

## [1.116.2] - 2026-11-24
### Corregido
- Portada: en la app de escritorio las cuatro columnas se desbordaban y cortaban los títulos. Ahora son cuatro tarjetas grandes en cuadrícula 2×2, con «¿Qué hacemos hoy?» y la campaña activa arriba, y accesos rápidos compactos al pie de cada tarjeta.

## [1.116.1] - 2026-11-24
### Corregido
- En el móvil y en la app instalada no había forma de abrir Campañas (cambiar de campaña y resolver conflictos de sincronización): ahora hay un botón con la campaña activa en la portada y una tarjeta «Campañas» en Utilidades, con aviso «⚠ N conflictos por resolver».
- iOS ya no hace zoom al escribir (por ejemplo, al iniciar sesión) y no se queda ampliado: los campos de texto miden 16 px en pantallas táctiles.
- Barras del móvil más compactas: «Más» y la cuenta pasan a icono y la franja «Sin sesión activa» solo se ve en Campaña (o con una sesión en curso).

## [1.116.0] - 2026-11-24
### Añadido
- La web se puede instalar como aplicación (PWA): icono propio, pantalla completa sin la barra del navegador y apertura sin conexión con lo ya visitado. En el iPhone: Compartir > Añadir a pantalla de inicio. Primero la red, así las versiones nuevas llegan siempre.

## [1.115.1] - 2026-11-24
### Corregido
- Portada en móvil: las tarjetas van en una columna, sin estirarse ni dejar huecos, con los accesos en dos columnas, y caben los cuatro bloques en poco más de una pantalla.
- Las cuatro pestañas de la barra se reparten el ancho en el móvil y «Más» con la cuenta bajan juntos a la fila siguiente.
- La franja «Sin sesión activa» ya no ocupa una fila en la portada (sí se ve con una sesión en curso).

## [1.115.0] - 2026-11-24
### Cambiado
- Navegación en cuatro bloques: Campaña, Personajes, Compendio y Utilidades, en la barra y en la portada (cuatro tarjetas a pantalla completa). Combate y Ventana de mesa quedan dentro de Campaña; Referencia y Homebrew, en Compendio; Tablas, Módulos y Revisión, en Utilidades.
- Nueva página Utilidades con preferencias, audio y cuenta. Las rutas no cambian.
- Cada tarjeta de la portada lleva accesos de un toque (Combate, Ventana de mesa, Criaturas, Tablas…, y los primeros personajes).
- Con un combate en curso, una pastilla «Combate · R3 · turno» en la barra vuelve a él desde cualquier pantalla. Atajos: C para el combate y 1 a 4 para los bloques.
- Accesibilidad: la barra marca la página actual con `aria-current`, y los enlaces secundarios y las pestañas de Campaña miden 44 px en móvil.
- Cabecera del combate en una sola fila (sin el botón Grupo; las etiquetas de los botones se ven desde 1000 px de ancho y Terminar queda separado).
- Las pestañas de Campaña pasan a tres segmentos (Jugar, Preparar y Grupo) que muestran solo sus pestañas; el Diario va en Jugar.
- Utilidades usa un solo patrón de tarjetas (herramientas y ajustes), con una línea de descripción cada una.

## [1.114.0] - 2026-11-24
### Añadido
- Lugares: casilla «Apto como mapa de combate»; los marcados se ofrecen en el estudio de la mesa con su mapa. El mapa de un lugar usa la nueva compresión WebP (hasta 2048 px).

## [1.113.0] - 2026-11-24
### Cambiado
- Subida de imágenes: compresión a WebP (calidad alta, hasta 2048 px, conserva la transparencia) con reducción de calidad y después de tamaño solo si no cabe en el límite; mismo almacenamiento para web y escritorio.

## [1.112.0] - 2026-11-24
### Añadido
- Estudio de la mesa: botón «Quitar ventana» para las ventanas 2 a 8 (con confirmación; cierra la real y borra su escena).

## [1.111.1] - 2026-11-24
### Cambiado
- Nueva publicación de la 1.111 (el instalador de Windows no se generó). Sin cambios de funcionamiento.

## [1.111.0] - 2026-11-24
### Añadido
- Capa de ambiente: selector de mezcla (normal o pantalla) validado en la ventana de mesa; prueba opcional con webm transparente en la app real (`WEBM_ALFA`).

## [1.110.0] - 2026-11-24
### Añadido
- Creador de personajes: motor de rasgos con elecciones pendientes (clase y especie), con Druida (Orden primigenia) y Elfo (linaje, aptitud mágica, Sentidos agudos) como primeros casos; sus efectos y rasgos pasan a la hoja.

## [1.109.0] - 2026-11-24
### Añadido
- Creador de personajes: idiomas del Manual del Jugador (común, dos estándar a elegir, druídico del druida, jerga de ladrones y un idioma extra del pícaro), guardados en la hoja (`otras.idiomas`) y en el resumen.

## [1.108.0] - 2026-11-24
### Cambiado
- Creador de personajes: 5 pasos (Clase, Origen, Características, Detalles, Resumen). Detalles reúne nombre, alineamiento, personalidad, ideales, vínculos, defectos e historia; el Resumen va en bloques y el desglose del origen queda plegado.

## [1.107.0] - 2026-11-24
### Añadido
- Creador de personajes: cuarto método de características, la tabla «Conjunto estándar por clase» del Manual del Jugador, con opción de ajustarla a mano.
### Cambiado
- Creador de personajes: los puntos del trasfondo se reparten con botones +2/+1 por característica (o +1 a las tres) y se bloquean al completarse.

## [1.106.0] - 2026-11-24
### Cambiado
- Ambiente: se retiran los efectos hechos con código (niebla, lluvia, nieve, tormenta, noche, brasas) y los sonidos generados. La capa muestra un vídeo o imagen animada en bucle (enlace https o carpeta de ambientes del usuario) y un sonido aparte (enlace, archivo o búsqueda). La carpeta ahora admite también vídeos e imágenes.
### Añadido
- Biblioteca de ambientes guardados (clave `mesa-ambientes-v1`): nombre, imagen o vídeo, sonido y volumen, reutilizables en cualquier escena.

## [1.105.0] - 2026-11-24
### Añadido
- Cuenta: pestaña «Claves de APIs» (Freesound y Jamendo), guardadas solo en el equipo; el buscador de la capa de ambiente remite a ella.
- Iniciativa horizontal con el aspecto del raíl de fichas de la Pantalla del máster; al elegirla, la capa se coloca como franja arriba o abajo.
### Corregido
- Mesa: mover una ficha del mapa ya no hace parpadear la escena (sin fundido entre versiones de la misma escena; imágenes de fichas decodificadas antes de mostrarlas).

## [1.104.1] - 2026-11-24
### Cambiado
- Creador de personajes: los pasos siguen los 5 del Manual del Jugador (Clase, Origen con especie y trasfondo juntos, Características, Alineamiento, Detalles) más el Resumen.

## [1.104.0] - 2026-11-24
### Añadido
- Creador de personajes por pasos (Clase, Especie, Trasfondo, Características, Detalles, Resumen) con Siguiente/Atrás: habilidades de clase, puntos del trasfondo, conjunto estándar, 4d6 o compra de puntos, y desglose del origen de cada valor en el registro de la ficha. Sustituye al formulario único.

## [1.103.0] - 2026-11-24
### Añadido
- Ambiente: buscador de sonidos de Freesound y Jamendo con la clave del usuario (guardada en la carpeta de datos, no en la página ni en las escenas), con autor, licencia, duración, escucha previa y crédito en la capa.

## [1.102.0] - 2026-11-24
### Añadido
- Ambiente: el sonido puede venir de un enlace https (mp3 o radio en directo; atajos a SomaFM) o de una carpeta de sonidos del usuario servida por app://local/__audios/ (con rangos y bucle). Solo audios, un nivel, sin salirse de la carpeta.

## [1.101.1] - 2026-11-23
### Añadido
- Capa de ambiente: enlace a Tabletop Audio (no se incrusta: su web no lo permite).

## [1.101.0] - 2026-11-23
### Añadido
- Mesa: capa «Ambiente» (niebla, lluvia, nieve, tormenta, noche, brasas) con intensidad y sonido de ambiente opcional generado con Web Audio, silenciado con el telón bajado.

## [1.100.0] - 2026-11-23
### Añadido
- Mesa: capa «Mapa de combate» (color o imagen, cuadrícula calibrada en cm reales de la pantalla, fichas en casillas que se arrastran; fichas del combate y de la galería).
- Mesa: orden de iniciativa en horizontal con tokens; solo se enseña si la escena lleva la capa.
- Combate: «Ocultar a los jugadores»; la mesa muestra «Enemigo oculto» y nunca recibe PG, CA ni debilidades.
- Mesa: proporción de la pantalla por escena (16:9, 21:9, 16:10, 4:3, toda la ventana).
- Prueba de extremo a extremo con la app real de Electron (desktop/e2e-mesa.cjs).

## [1.99.2] - 2026-11-23
### Corregido
- Publicación: la v1.99.1 no llegó a subir los archivos de Windows y la app no podía comprobar actualizaciones. Mismo código, publicada de nuevo.

## [1.99.1] - 2026-11-23
### Cambiado
- Estudio de la mesa: enviar abre la ventana con el telón bajado (texto en la barra); quitado el panel flotante y «Abrir la ventana»; botón «Cerrar mesa». Galería: títulos editables, título al subir, búsqueda por título y texto, arte de criaturas.

## [1.99.0] - 2026-11-23
### Añadido
- Mesa: hasta 8 ventanas, cada una con su escena (pestañas en el estudio) y su telón; telón en la ventana elegida o en todas.

## [1.98.3] - 2026-11-23
### Añadido
- Bandeja de dados: d2 (cae un d6; 1-3 vale 1 y 4-6 vale 2).
### Añadido
- Mesa: telón (pausa con animación y texto personalizado).
### Quitado
- Panel de la mesa: «Mostrar el orden» y «Mostrar el orden automáticamente» (lo toma la capa de iniciativa y el combate activo).

## [1.98.2] - 2026-11-23
### Corregido
- «Tirar iniciativa PNJ» no tiraba las criaturas puestas en la banda de los jugadores; ahora tira a todas las que no son personajes y pregunta quién lleva la sorpresa (desventaja), ordenando al final.

## [1.98.1] - 2026-11-23
### Cambiado
- Bandeja de dados: tablero transparente, ocupar toda la ventana, retirada automática de los dados y de la tirada escrita; rediseño de «Añadir a la escena».

## [1.98.0] - 2026-11-23
### Añadido
- Mesa: redimensión proporcional de las capas; cuenta atrás configurable dentro de su capa (con opción de retirarla al llegar a 0); fondo de escena con degradado e imagen; «Probar» dados y cuentas en la vista previa.

## [1.97.0] - 2026-11-23
### Añadido
- Mesa: capa «Bandeja de dados». Los dados (d4 a d100) se tiran en 3D con física real dentro del recuadro de la capa y se muestra el resultado; el máster tira desde el estudio (`2d6+3`, `1d20+1d4`…) y el resultado vuelve a su panel. Usa dice-box 1.1.4 (MIT), incluido en `vendor/dice-box/`. Solo escritorio.

## [1.96.0] - 2026-11-23
### Añadido
- Compendio: pestaña «Subclases» (con los rasgos de cada una por nivel) y pestaña «Tablas aleatorias» en la barra, que existía pero no se enseñaba.
- Tablas de dados dentro de un objeto: botón de tirada que da la fila del rango.
### Corregido
- Al pulsar el dado de la cabecera de una tabla se cerraba la ficha.
- Las filas con el mismo resultado seguidas se juntan en rangos también en tablas de varias columnas.

## [1.95.5] - 2026-11-23
### Cambiado
- Compendio: «Abrir su página», «Dar a…» y «Clonar y editar» son botones pequeños arriba a la derecha de la ficha, sin ocupar líneas.

## [1.95.4] - 2026-11-23
### Cambiado
- Compendio: la ficha desplegada usa todo el ancho y «Abrir su página» pasa a ser un botón dentro de la ficha, arriba a la derecha.

## [1.95.3] - 2026-11-23
### Cambiado
- Módulos de la cuenta: trozos más pequeños (2 MB) y SQL con límite de filas y hora de cambio.

## [1.95.2] - 2026-11-23
### Corregido
- Compendio: las descripciones de módulos en HTML se enseñaban con las etiquetas visibles; ahora salen como texto con negritas y párrafos.

## [1.95.1] - 2026-11-23
### Añadido
- Nuevo jugador: selector de grupo cuando hay varios grupos de jugadores.

## [1.95.0] - 2026-11-23
### Cambiado
- Web: los módulos se guardan en la cuenta (tabla `modulos_usuario`, ver `supabase/modulos_usuario.sql`) y no en el navegador; en el escritorio siguen en el disco.

## [1.94.0] - 2026-11-23
### Corregido
- Web: los módulos grandes se guardan en IndexedDB y ya no sale «el navegador se ha quedado sin espacio» al importar los manuales completos.

## [1.93.0] - 2026-11-23
### Añadido
- Los módulos activos en la cuenta y en la campaña del máster se comparten con los jugadores de la campaña (compendio, conjuros y creador de fichas), sin criaturas, tablas ni objetos mágicos. Al desactivarlos, dejan de verse.

## [1.92.1] - 2026-11-23
### Cambiado
- Las tablas que pertenecen a un objeto o rasgo ya no salen en la lista de tablas aleatorias ni en la herramienta Tablas: solo en su ficha.

## [1.92.0] - 2026-11-23
### Añadido
- Las tablas de un módulo pueden pertenecer a un objeto o rasgo (`rel`) y salen incrustadas, con tirada, en su ficha del compendio.

## [1.91.0] - 2026-11-23
### Añadido
- Compendio: pestaña «Tablas aleatorias» con las tablas de los módulos (tirada y filas por rangos) y tus tablas propias como Homebrew.
- Las tablas de un módulo entran en la Revisión; «Corregir» crea una copia propia en Tablas.

## [1.90.0] - 2026-11-23
### Añadido
- Los módulos pueden traer ilustraciones (campo `img`) en conjuros, especies, trasfondos, dotes, clases, subclases y objetos; se guardan aparte (IndexedDB) y se ven en la ficha del compendio.
- Criaturas de otros manuales (espíritus, bestias invocadas, objetos animados…) con su token.

## [1.89.1] - 2026-11-23
### Cambiado
- Las etiquetas de los manuales oficiales siguen las de 5etools: XPHB, XDMG, XMM, XGE y TCE (las antiguas se migran solas).
- En el compendio, el filtro de fuente pasa a ser de módulo y muestra la sigla con el nombre del libro.
- Las tarjetas de módulo cuentan las subclases y las opciones de clase aparte, y la ficha de cada clase lista las subclases de los manuales.

### Corregido
- Un manual oficial solo entra en su sitio: si el archivo es de otro libro (por ejemplo la Guía del DM en el Manual del Jugador) se rechaza con un aviso.

## [1.89.0] - 2026-11-22
### Añadido
- Los módulos pueden traer rasgos de clase y de subclase (clase, subclase, nivel); se ven en el compendio y en la Revisión.
- Herramientas de extracción de libros propios (conjuros, dotes, trasfondos, especies y subclases) que generan módulos privados con todo pendiente de revisar.

### Corregido
- Un módulo añadido en la web con la app de escritorio abierta ya no se pierde: si dos dispositivos cambian los módulos a la vez, se unen solos en lugar de pedir que elijas una versión.
- Los conjuros importados en un módulo conservan la marca «pendiente de revisar» y sus dudas.

## [1.88.0] - 2026-11-22
### Cambiado
- «Nuevo jugador» pide nombre, nick y correo (opcional) en lugar de la ficha de combate, y puede crear la cuenta al guardar. La función crear-jugador acepta un correo real.

## [1.87.2] - 2026-11-22
### Corregido
- Módulos que desaparecían tras importarlos: las imágenes pasan a IndexedDB, reimportar fusiona (gana lo revisado), la sincronización no pisa un módulo local más completo y el aviso de falta de espacio es un diálogo.

## [1.87.1] - 2026-11-22
### Añadido
- Revisión: la página del manual aparece en cada elemento pendiente (aunque no esté verificada) y es editable.

## [1.87.0] - 2026-11-22
### Añadido
- «Ver como jugador» para el DM (recarga la app con la vista de un jugador, sin sincronizar).
- Revisión: categoría y orden elegibles, hasta 50 elementos y descarga del manual corregido.

## [1.86.0] - 2026-11-22
### Cambiado
- Un jugador solo ve del compendio lo que viene en el Manual del Jugador; los módulos de otros manuales (Guía del Máster…) y los propios del DM quedan ocultos.

## [1.85.0] - 2026-11-22
### Añadido
- Avisos del DM sobre cambios de los jugadores (insignia, Inicio y lista en Personajes).
### Cambiado
- Quien es jugador en una campaña no ve Combate, Ventana de mesa, Tablas, Módulos ni Revisión, y en el compendio no ve criaturas ni objetos mágicos.

## [1.84.0] - 2026-11-22
### Cambiado
- Jugadores: sin botones de combate; cada jugador enseña su cuenta y el DM puede crearla (usuario + contraseña provisional). «Añadir el grupo» y «Descanso largo» pasan a Combate.

## [1.83.0] - 2026-11-22
### Añadido
- Función de Supabase «crear-jugador» (supabase/functions): solo un DM crea cuentas de jugador con contraseña provisional.
- Se puede entrar con usuario o con correo; una cuenta con contraseña provisional debe cambiarla antes de seguir.

## [1.82.0] - 2026-11-22
### Añadido
- Marca «DM» en las cuentas (supabase/dm.sql): solo el DM crea campañas; la regla está en la base de datos. Un DM puede dar la marca con dar_dm('usuario').
- La web esconde «Crear campaña» a quien no es DM.

## [1.81.2] - 2026-11-22
### Corregido
- La app de escritorio no arrancaba («Cannot find module ./imagenes»): faltaba ese archivo en el paquete.

## [1.81.1] - 2026-11-22
### Corregido
- El grupo «Jugadores» se multiplicaba al sincronizar entre dispositivos: cada uno creaba el suyo con un id distinto. Ahora tiene id fijo y los duplicados se funden en uno.

## [1.81.0] - 2026-11-22
### Cambiado
- Menú reorganizado: grupos Preparar / Jugar / Biblioteca, Revisión en el menú (solo si hay pendientes) y un menú «Más» con Audio, Modo seguro, Bloquear, Preferencias y versión. Vista y Estilo salen de la barra superior (siguen en Preferencias).

## [1.80.0] - 2026-11-22
### Añadido
- Campo «Texto para los jugadores» (lo que el DM les cuenta) en la sesión (introducción) y en cada escena, visible en «En juego» y nunca publicado.

## [1.79.1] - 2026-11-22
### Cambiado
- Los jugadores solo reciben el resumen de una sesión cuando está «jugada» (terminada). Antes lo recibían también mientras estaba planeada o en curso.

## [1.79.0] - 2026-11-22
### Añadido
- **Sesión en juego**: pestaña «En juego» con introducción → escenas (Siguiente/Atrás), modo libre y altas rápidas (PNJ, misión, encuentro, lugar, nota) guardadas como notas enlazadas a la sesión. Campos nuevos de la sesión: paso y extras.

## [1.78.0] - 2026-11-22
### Añadido
- Carpeta de imágenes de criaturas en la app de escritorio (Preferencias): tokens y ambientaciones a tamaño completo por nombre en inglés. Solo se sirven tok/, img/ e index.json de la carpeta elegida.

## [1.77.0] - 2026-11-22
### Añadido

## [1.76.0] - 2026-11-22
### Cambiado
- La misma criatura en varios manuales: manda la ya revisada (si no, la primera); las demás solo dan su etiqueta.

## [1.75.0] - 2026-11-22
### Cambiado
- Abreviatura del Manual de Monstruos: MM2024.

## [1.74.0] - 2026-11-22
### Cambiado
- La etiqueta de manual del bestiario usa la abreviatura del módulo (MM2024).

## [1.73.0] - 2026-11-22
### Añadido
- **Modo seguro**: oculta PG, CA, estadísticas y acciones de las criaturas (ficha, bestiario, combate). Botón para el DM; siempre activo para jugadores.

## [1.72.0] - 2026-11-22
### Añadido
- **Ficha editable por criatura en el encuentro** («Editar ficha» / «Volver al original»): copia propia `sb` por criatura; el compendio sigue de solo lectura (se clona).
- Calculadora en el editor de criaturas: bonificador de competencia por VD, PG por dados y CON, iniciativa, salvaciones y percepción pasiva.
- Variables en los textos de acciones: `{atq:FUE}`, `{dmg:2d8+FUE}`, `{cd:CAR}`, `{pb}`.

## [1.71.0] - 2026-11-22
### Añadido
- Opciones del combate: **vida de las criaturas** (media, tirada, tirada con mínimo la media, máxima) e **iniciativa de las criaturas** (d20 por cada una, por tipo o fija). Sustituye a la casilla de tirar dados de golpe; los combates guardados se migran solos.

## [1.70.0] - 2026-11-22
### Añadido
- **Revisión de lo importado**: vista `#revision` con una muestra aleatoria (3/5/10/20, filtrable por tipo) de elementos de módulos con `pend:true`, para comprobarlos con el manual y marcarlos como revisados; el aviso con su botón aparece también en la ficha de criatura (encuentros, bestiario) y en el compendio y los conjuros. Solo para el DM.
- **Token e imagen de ambientación** en NPC (`tok`) y criaturas propias (`tok`, `img`).
- `tools/mm_extraer.py`: extractor local (OCR de Windows) del Manual de Monstruos; su salida va a `datos/privado/` (fuera de git).

## [1.69.0] - 2026-11-22
### Añadido
- **Manuales por campaña**: la configuración de la campaña guarda qué manuales se le aplican (panel «Manuales de esta campaña» en Módulos). Sin ajuste valen todos los activados en la cuenta, como hasta ahora. Quitar un manual lo oculta de esa campaña (criaturas, conjuros, compendio, referencia, buscador y tablas del módulo) sin desactivarlo en la cuenta. Solo el DM cambia la selección; los jugadores la reciben con la campaña. Los manuales y módulos se siguen activando o desactivando en la cuenta como siempre.

## [1.68.0] - 2026-11-22
### Añadido
- **Las reglas homebrew llegan a los jugadores**: el DM publica con la campaña las reglas que tiene activas (clave `hb:`), y los jugadores las reciben como copia de solo lectura. Les salen en la Referencia rápida (respetando «Añadir a la referencia rápida»), en el Compendio y en el buscador de esa campaña, con la etiqueta Homebrew. Un jugador no ve en esa campaña sus propias reglas, solo las del DM.
### Cambiado
- En el contenido en español y en los textos de la app, «GM», «Game Master» y «director de juego» pasan a **DM** / Dungeon Master.

## [1.67.0] - 2026-11-22
### Añadido
- **Reglas homebrew por campaña**: botón «Activar/Desactivar en esta campaña» en cada regla. Sin ajuste, todas están activas (como hasta ahora); con ajuste, solo las marcadas. Una regla desactivada desaparece de la Referencia rápida, el Compendio y el buscador de esa campaña, y sigue en la sección Homebrew. El ajuste se guarda en la configuración de la campaña y se sincroniza con ella; las reglas nuevas quedan activas donde ya había ajuste.

## [1.66.0] - 2026-11-22
### Añadido
- **Sección «Reglas homebrew»** (menú Herramientas y portada): lista, filtra, crea, edita y borra tus reglas de la casa. Todas llevan la etiqueta **Homebrew**, con la categoría que quieras o la nueva categoría «Homebrew».
- **Añadir a la Referencia rápida**: casilla en el editor y botón en la sección. Las reglas propias que no quieras ver ahí se pueden quitar; las que ya tenías siguen saliendo hasta que lo cambies.
- La etiqueta Homebrew también sale en el Compendio › Reglas, en las tarjetas de la referencia y en su ventana.

## [1.65.1] - 2026-11-22
### Corregido
- El **pergamino de conjuro** (objeto mágico) quedaba oculto por el del equipo de aventurero, que tenía el mismo nombre. El de equipo pasa a «Pergamino de conjuro (truco o nivel 1)».
### Añadido
- Test que impide nombres repetidos en cualquier pestaña del compendio, el bestiario o los conjuros, para que cada entrada tenga su página.

## [1.65.0] - 2026-11-22
### Añadido
- **Pestaña «Rasgos de clase» en el Compendio**: los 270 rasgos de las 12 clases, de sus subclases y las opciones de clase (invocaciones sobrenaturales, metamagia…), cada uno con su clase y nivel. Filtro por clase y por tipo, y aparecen en el buscador global.

## [1.64.0] - 2026-11-22
### Añadido
- **PNJ con bloque de estadísticas propio**: CA, PG, bonificador de iniciativa, velocidad, seis características, ataques y notas de combate. Una criatura vinculada sirve de punto de partida («Copiar sus estadísticas al bloque del PNJ»). Los PNJ añadidos desde un grupo ya no necesitan criatura vinculada.
- **Inventario del PNJ** (objeto, valor, cantidad).
- **«Acompaña ahora al grupo»** en el PNJ: al empezar un combate se pregunta si los PNJ que acompañan entran también, como aliados y con sus datos. Nada de esto lo ven los jugadores.

## [1.63.1] - 2026-11-21
### Cambiado
- La intro del acceso se ve **siempre entera**: ya no se salta con un clic o una tecla y sale cada vez que aparece la pantalla de acceso. Con «reducir movimiento» se enseña el logo ya dibujado, sin animar.

## [1.63.0] - 2026-11-21
### Añadido
- **Intro en la pantalla de acceso**: antes del formulario, el d20 se dibuja con trazo, se rellena, aparece el nombre «Herramientas del Máster» y todo se desvanece dejando paso al login (unos 3,6 s). Sale una vez por sesión; cualquier clic, toque o tecla la salta; con «reducir movimiento» activado no se muestra.

### Corregido
- Un diálogo que se cerraba y se volvía a abrir enseguida podía cerrarse solo por un evento de cierre tardío del navegador. Ya no.

## [1.62.0] - 2026-11-21
### Cambiado
- **Ventanas nativas**: los 14 cuadros de diálogo (cuenta, bestiario, copias, sesiones, preferencias…), el bloqueo de pantalla, el visor de documentos y la vista previa de impresión usan el elemento `<dialog>` del navegador: la página de detrás queda inerte, el foco no se escapa, Esc cierra, y el aviso («toast») y la confirmación flotante quedan siempre por encima. Se eliminan los parches de foco hechos a mano.
- Las confirmaciones y preguntas (`confirm`/`prompt` del navegador) son ahora ventanas propias con el mismo aspecto que la app, con la opción segura seleccionada por defecto.
- Las alturas de pantalla completa usan `dvh`, para que la barra del navegador del móvil no tape la parte baja; el desplazamiento no se «escapa» a la página de detrás.

## [1.61.1] - 2026-11-21
### Cambiado
- **Fichas de la campaña más claras** (PNJ, lugares, tiendas, misiones, puzzles…): los datos cortos van en una fila de rejilla con etiquetas breves (las aclaraciones pasan a ser el texto de ayuda dentro del campo) y los textos largos, debajo y a ancho completo. Lo que es solo del máster (secreto, solución) se distingue con un recuadro suave y un candado.

## [1.61.0] - 2026-11-21
### Añadido
- **Puzzles y juegos**: nueva sección en la campaña para diseñar eventos: un juego de taberna, un puzzle, una combinación para pasar una prueba. Lleva estado, reglas, solución (solo máster), qué pasa si fallan, recompensa y pistas. Los jugadores ven la descripción y solo las pistas que marques como dadas.
- **Probar una respuesta desde el móvil**: si lo activas, el jugador escribe su respuesta o combinación en su dispositivo y la app le dice si es correcta (sin distinguir mayúsculas, acentos ni signos). La respuesta no viaja: solo una huella.
### Corregido
- Las pestañas de la sesión (1.60) se mezclaban con el estilo de la barra de la campaña y de las tablas; ahora tienen estilo propio.

## [1.60.2] - 2026-11-21
### Corregido
- Los instaladores de escritorio (Windows y Mac) no se compilaban desde que se retiraron los idiomas: el empaquetado buscaba la carpeta `i18n`, que ya no existe. Corregido; esta versión vuelve a generar instalador.

## [1.60.1] - 2026-11-21
### Cambiado
- Al finalizar una sesión, el resumen ya no crea una entrada en el Diario: se guarda en la propia sesión (pestaña «Resumen del máster» y, si se marca compartir, también «Para los jugadores»). Si ya había texto, se añade debajo.

## [1.60.0] - 2026-11-21
### Añadido
- **Sesiones con tres pestañas**: Planificación (lo de siempre), Resumen del máster (qué ocurrió de verdad, solo para ti) y Para los jugadores (lo único de la sesión que ven ellos, además de las escenas marcadas como visibles). Los dos resúmenes admiten textos largos.
### Cambiado
- Una sesión es siempre del máster: ya no se elige «Quién puede verlo». Los jugadores solo reciben su pestaña.

## [1.59.0] - 2026-11-21
### Añadido
- **Control de versiones de los datos personales** (bestiario propio, tablas, módulos, preferencias, grupo, encuentros, fichas libres y combate): mismo modelo que la campaña. Cada bloque lleva una versión del servidor; si cambia aquí y en la cuenta a la vez no se pisa nada y se abre un conflicto en «Tu cuenta» (o en Campañas) para elegir cuál es la correcta, con copia recuperable de la otra. Se anota desde qué dispositivo (escritorio o web) se escribió cada versión.
- Si dos dispositivos llegan al mismo contenido no se considera conflicto.
- Necesita ejecutar `supabase/versiones.sql` en Supabase; sin él, sigue el sistema anterior.

## [1.58.2] - 2026-11-21
### Cambiado
- Conflictos: los botones y el aviso dejan claro que la versión elegida pasa a ser la correcta para todos los dispositivos («La de este dispositivo es la correcta» / «La de la cuenta es la correcta»).

## [1.58.1] - 2026-11-21
### Cambiado
- **Web con el mismo control de versiones**: ya no resuelve los conflictos sola. Una nota sin tocar en la web se actualiza a la versión más nueva del escritorio; si la web tiene un cambio sin subir y el escritorio avanzó por otro lado, hay conflicto y se elige qué conservar. En la web solo aparece el aviso cuando hay un conflicto.

## [1.58.0] - 2026-11-21
### Añadido
- **Control de versiones de la campaña** (escritorio): si un elemento cambia aquí y en la cuenta a la vez, ya no se decide solo «lo más reciente»: no se pisa nada y el conflicto queda abierto en Campañas, con la hora de cada versión, para elegir «Quedarme con lo mío» o «Quedarme con lo de la cuenta» (la otra versión queda como copia recuperable).
- **Control de cambios**: cuántos cambios hay sin subir y botones **Subir todo lo de este dispositivo** y **Descargar todo lo de la cuenta**, que antes de actuar enseñan cuántos elementos son nuevos, distintos o se perderían, y guardan copias recuperables de lo que se sustituye.

## [1.57.8] - 2026-11-21
### Cambiado
- Inicio (web): el cuadro de descarga de la app de escritorio pasa al final de la página.

## [1.57.7] - 2026-11-21
### Cambiado
- **Pantalla de acceso**: una caja sencilla y centrada con solo correo y contraseña (más «Olvidé mi contraseña»), sobre un fondo suave en movimiento que respeta «reducir movimiento».

## [1.57.6] - 2026-11-21
### Cambiado
- **Borrar campañas**: se puede borrar cualquiera, también la principal del escritorio (queda vacía). Para confirmar hay que escribir el nombre de la campaña y se explica qué se pierde; si la campaña es suya y está en la cuenta, se borra también de Supabase y de todos los dispositivos.
- **Sin campañas**: al entrar en Campaña por primera vez, si no hay ninguna, se abre directamente la creación de la primera. En la web, la campaña nueva nace ya en la cuenta.

## [1.57.5] - 2026-11-21
### Cambiado
- Preferencias: el bloque «Bloqueo de pantalla», solo de la app de escritorio, pasa al final.

## [1.57.4] - 2026-11-21
### Cambiado
- Web: el gestor de campañas ya no muestra las etiquetas «activa» y «Sincronizada» ni el botón «Sincronizar».

## [1.57.3] - 2026-11-21
### Corregido
- Web: el gestor de campañas ya no enseña la campaña local vacía, y al entrar manda siempre la cuenta (ya no pregunta «navegador o cuenta»). Sin avisos de actualización de la app en la web.

## [1.57.2] - 2026-11-21
### Cambiado
- **Web sin datos en el navegador**: los datos viven en la cuenta y solo se guardan, de forma temporal, mientras la pestaña está abierta. Al iniciar sesión se abre sola la primera campaña de la cuenta, ya no aparece la campaña local vacía y al cerrar la pestaña con cambios sin subir el navegador avisa.

## [1.57.1] - 2026-11-21
### Corregido
- Contraseña olvidada: el enlace del correo ahora abre siempre la pantalla de «contraseña nueva», y ya se puede cambiar la contraseña desde «Tu cuenta» (botón «Cambiar contraseña»).

## [1.57.0] - 2026-11-21
### Añadido
- **Acceso solo con cuenta** (web y escritorio): la primera vez en cada equipo se pide correo y contraseña, sin crear cuentas ni Discord; entra quien tenga invitación. Sin conexión, la copia local solo se ofrece en un equipo donde ya se haya entrado.
- **Distancias en tres unidades a la vez** (metros · pies · casillas), con una opción nueva «Todas a la vez» en Preferencias, que es la predeterminada.
### Eliminado
- Idiomas distintos del español (interfaz y datos), el acceso con Discord y las páginas de condiciones y privacidad.

## [1.56.0] - 2026-11-21
### Añadido
- **Tiendas**: oro disponible para comprar objetos, descuento y, opcionalmente, una misión que lo activa (los jugadores solo ven el descuento cuando la misión está completada).
- **PNJ**: actitud hacia los jugadores y lista de eventos con ellos (con casilla de resuelto); Rol, Aspecto, Qué quiere y Secreto pasan a cajas de varias líneas.
### Corregido
- Ventana de mesa: con pocos combatientes, el orden de iniciativa ya no se ve enorme.

## [1.55.0] - 2026-11-21
### Añadido
- **Subir imágenes desde el estudio de la mesa**: con el botón «Subir una imagen» o arrastrando un archivo sobre el lienzo. La imagen se reduce como en la Galería y queda guardada allí como documento, además de ponerse en la zona elegida.
- Ctrl+Intro envía la escena a la mesa.

## [1.54.0] - 2026-11-21
### Añadido
- **Estudio de la ventana de mesa** (app de escritorio): una página nueva, «Ventana de mesa», para preparar la escena antes de enseñarla, como en una mesa de mezclas. Vista previa 16:9 fiel a lo que verán los jugadores; capas de imagen, texto, orden de iniciativa y cuentas atrás que se arrastran, se redimensionan (con imán a los bordes y al centro; Alt lo desactiva) y se mueven con las flechas; zonas de imágenes que se rellenan con un clic desde la galería; orden, visibilidad, opacidad, marco de fotografía y tipografías para el texto. «Enviar a la mesa» manda la escena con una transición (corte, fundido); con «En vivo» los cambios llegan solos. Plantillas de escena por campaña (y cuatro ejemplos). En el navegador la página explica que es de escritorio.
- La ventana de los jugadores pinta las escenas con el orden de iniciativa y las cuentas atrás en vivo dentro de sus capas; lo que entra se valida con una lista blanca (solo imágenes png/jpeg/webp, colores y fuentes conocidos, tope de capas y de peso), así que nunca llegan PG, CA ni notas.

### Cambiado
- El Inicio ya no repite las novedades: se ven al pulsar la versión.
- El acceso «Ventana de mesa» de la barra lateral abre el estudio; el panel de cuentas atrás y del orden sigue disponible desde él.

## [1.53.0] - 2026-11-21
### Añadido
- **Galería de documentos** en Campaña: handouts, cartas, carteles e ilustraciones (imagen de hasta 1600 px). Visor a pantalla completa, «Mostrar en la mesa» en la app de escritorio y compartir con los jugadores cuando quieras (nacen ocultos). Un documento solo de texto se muestra como carta sobre pergamino.

## [1.52.0] - 2026-11-21
### Cambiado
- **Encuentros de la campaña con aire de cuaderno**: el constructor es un folio con secciones separadas por filetes y la lista, un índice. Las nueve pestañas de Campaña caben en una fila.

## [1.51.0] - 2026-11-21
### Añadido
- **PNJ, lugares, tiendas y misiones: el máster decide qué ven los jugadores.** Una descripción pública y, según el caso, el mapa con sus chinchetas, el inventario con precios o el estado y los objetivos. El resto de la ficha sigue siendo solo del máster.
- PNJ con aspecto y voz, qué quiere y secreto (el secreto no sale nunca).
### Cambiado
- La lista de la campaña marca lo que el jugador ve (completo o en parte) y el progreso de las misiones.

## [1.50.0] - 2026-11-21
### Añadido
- **Las escenas son capítulos**: cada una tiene plan (solo máster), resumen para los jugadores y encuentros propios. A los jugadores solo llega el resumen de las escenas marcadas.
- **Mapas en los lugares**: un lugar puede llevar un mapa con chinchetas que enlazan a los lugares que contiene (región, pueblo, taberna…), con ruta de migas y lista de lugares dentro. El mapa sale en la hoja impresa.
- **Vista previa de impresión** de la sesión (se actualiza al marcar apartados) y de las hojas de personaje.
### Cambiado
- En Jugadores, quien no tiene personaje se muestra como jugador, con su tarjeta de combate aparte, y no como un personaje.

## [1.49.0] - 2026-11-21
### Cambiado
- **Campaña con aire de cuaderno**: pestañas como separadores, lista de notas en forma de índice y retratos como fotos pegadas.

## [1.48.0] - 2026-11-21
### Añadido
- **Escenas con ficha** en el plan de la sesión: tipo, lugar, PNJ y descripción; se pueden reordenar.
- **Lo que ven los jugadores**: un resumen y las escenas marcadas como visibles. El resto del plan sigue siendo solo del máster.
### Seguridad
- Un jugador solo puede leer lo compartido de la campaña (notas visibles, fichas, grupo de jugadores). Requiere ejecutar `supabase/jugadores.sql`.
### Cambiado
- El detalle de las sesiones y notas se presenta como un folio, con títulos de sección manuscritos.

## [1.47.0] - 2026-11-21
### Cambiado
- **Aspecto de papel y tinta por defecto**, también en la app de escritorio (antes era oscuro con ámbar). El oscuro sigue en Preferencias → Estilo.
- **Portada**: sin tarjetas. Un índice como el de un manual, con puntos conductores y el estado de cada herramienta, y arriba, si lo hay, el combate o la sesión en curso o la de hoy.
- **App de escritorio**: la cabecera solo aparece en el combate; en las demás pantallas manda su propio título. «Buscar» (Ctrl K) pasa a la barra lateral, que ahora nombra sus botones de abajo (Audio, Bloquear, Preferencias). Campaña, vista y estilo se cambian desde Preferencias.
- Estados vacíos más sobrios y con la acción principal a la vista; el mes del calendario se escribe «Noviembre de 2026»; la rareza de los objetos lleva su color; los enlaces con forma de botón ya no salen violetas.

## [1.46.0] - 2026-11-21
### Añadido
- **Invitaciones a la campaña**: el máster crea un código en «Campañas» (caduca a los 7 días, sirve para 10 personas) y el jugador lo escribe en «Unirme con un código». La campaña aparece en su dispositivo con el rol de jugador. Las campañas de tu cuenta donde eres jugador también se traen solas al iniciar sesión.
- Botón de descarga de la app de escritorio en Inicio (solo en la web).
- **Al lanzar un encuentro al combate se elige qué jugadores entran** (no siempre van todos); los demás se pueden añadir después desde Jugadores o desde el combate.
### Cambiado
- **El combate se puede usar siempre**, también en una campaña con sesiones y sin ninguna activa. Ya no pide iniciar una sesión.

## [1.45.5] - 2026-11-21
### Añadido
- En la web, botón de descarga de la app de escritorio en Inicio: detecta Mac o Windows y enlaza el instalador de la última versión.
### Corregido
- Mac: la app se llama `HerramientasDelMaster` (sin tilde) para evitar un cierre al arrancar.

## [1.45.4] - 2026-11-21
### Corregido
- El instalador de Mac es ahora universal (Intel y Apple Silicon): el anterior solo abría en Macs con chip Apple.

## [1.45.3] - 2026-11-21
### Cambiado
- Versión de prueba de la actualización automática: sin cambios para el usuario.

## [1.45.2] - 2026-11-21
### Corregido
- El actualizador decía «aún no configuradas» en la app instalada: electron-builder quita la sección `build` del `package.json` empaquetado. Ahora el repositorio va en un campo propio que se conserva.

## [1.45.1] - 2026-11-21
### Cambiado
- Versión de prueba del actualizador automático: sin cambios para el usuario.

## [1.45.0] - 2026-11-21
### Añadido
- **Actualizaciones automáticas** de la app de escritorio desde las versiones de GitHub: en Windows se descargan solas y se instalan al cerrar; en Mac y en la versión portable solo avisan y abren la página de la versión. Se comprueban al arrancar, cada 6 horas y con «Buscar actualizaciones» en Preferencias.
- **Copias de conflicto** en la campaña: cuando dos dispositivos cambian lo mismo, la versión perdida se puede ver, recuperar o descartar.
### Cambiado
- Los instaladores ya no incluyen nunca `datos/privado/`. Los libros se importan desde la app y viven en el perfil del usuario.
- Las versiones se compilan y publican en GitHub al subir una etiqueta `v*`.

## [1.44.0] - 2026-11-20
### Añadido
- **Hoja de personaje en PDF de 2 páginas**, al estilo de la hoja oficial: datos, combate, características con salvaciones y habilidades, armas, recursos, rasgos y magia con tabla de conjuros. También en blanco.
- **Importar desde Roliando**: «Importar» en Personajes acepta el JSON de Roliando y avisa de lo que no entra (formas salvajes, monturas, compañeros).
- **Sincronización de campañas**: ahora también viajan las fichas de personaje, los grupos y los permisos de los jugadores; la biblioteca de la cuenta incluye los personajes libres (ejecutar `supabase/schema.sql`).
- **Discord en la app de escritorio**: se entra en el navegador del sistema y se vuelve a la app (`herramientasdelmaster://auth`).
- Ficha: encabezado y bloque de vida más ordenados en escritorio.
- **Grupos** en cada campaña (antes «Jugadores»): el de los jugadores (lo normal, uno solo), aliados, rivales o neutrales. Sus miembros pueden ser criaturas del bestiario, PNJ o personajes, y cada grupo se lleva al combate como bando propio.
- **Cada jugador lleva un personaje** de la campaña y se ve en su tarjeta. «Ha caído» deja al personaje en la campaña como caído, con su historial, y el jugador elige otro; si cambia de personaje sin más, el anterior queda retirado.
- **Personajes**: meter un personaje en una campaña crea una copia con progreso propio, enlazada a su versión base. La vista global enseña cada personaje base con sus versiones en todas las campañas y permite abrirlas; los caídos y retirados van aparte, y una copia cuyo original se borró sigue funcionando.
- **El combate usa la ficha del personaje**: si el jugador lleva uno, entra con sus PG, CA, iniciativa, espacios de conjuro y conjuros; lo que pasa en el combate (daño, conjuros lanzados, descanso largo) vuelve a la ficha y lo que cambias en la ficha se refleja en el combate. La ficha tiene ahora su lista de conjuros. Sin personaje, el jugador sigue usando su tarjeta.
- **Permisos y cambios propuestos** en los personajes de campaña: el máster decide por grupo de campos si el jugador los cambia **libre**, **con aprobación** o **bloqueado** (por defecto: PG, espacios, notas y nombre libres; inventario, monedas, conjuros, CA y velocidad con aprobación; nivel, características, dotes y experiencia bloqueados, salvo la subida guiada, que se propone). El jugador ve sus cambios pendientes y puede retirarlos; el máster tiene una bandeja con el antes y el después para aceptar o rechazar, uno a uno o todo. Los personajes fuera de campaña los toca todo el jugador. Selector «Ver como» máster o jugador, a la espera de las cuentas.
- La ficha tiene **monedas e inventario**.
- **Ficha completa**, todo opcional y de entrada libre: habilidades con competencia y pericia (y percepción pasiva), salvaciones competentes, ataques con tirada de ataque y de daño, rasgos con usos que los descansos recuperan, magia con característica de lanzamiento, CD, nivel y preparados por conjuro, estados, resistencias e inmunidades, idiomas y competencias, y personalidad e historia. Cada apartado tiene su grupo de permisos y el combate recibe lo que le hace falta.
- **Bloqueo de pantalla** en la app de escritorio, para dejar la mesa un momento: botón de candado en la barra o Ctrl+Mayús+L. Tapa toda la aplicación, como un salvapantallas, con un mensaje que eliges, y solo se abre con el PIN. El PIN se pone o se cambia en Preferencias sin más (si lo olvidas, entras y pones otro), se guarda solo como huella con sal y, si cierras la aplicación bloqueada, sigue bloqueada al abrirla. Autobloqueo opcional tras 1 a 60 minutos sin usarla, y espera creciente tras fallar el PIN.
- **Sesiones de campaña**: una barra bajo el menú muestra la sesión activa (con su hora y duración) o permite iniciar la que toca, o crear una nueva. Con la sesión en curso, la barra da acceso a su plan, y «Finalizar sesión» marca la sesión como jugada y ofrece escribir un resumen opcional de lo ocurrido, que se guarda como entrada del diario (privada o compartida con los jugadores). Solo puede haber una sesión en curso. **Calendario de sesiones** en la pestaña Sesiones: marca las planeadas, en curso y jugadas, y al pulsar un día se abre su sesión o se planea una nueva. Si hoy toca una sesión, la barra ofrece iniciarla directamente, como un cronómetro: se guardan la hora de inicio y de fin, y la pestaña muestra estadísticas (jugadas, tiempo total, duración media y la más larga). Al finalizar se puede indicar la fecha de la próxima sesión y queda planeada en el calendario. En una campaña con sesiones, **el combate pide una sesión activa**; la mesa suelta (sin campaña ni sesiones) se usa libremente.
- **Imprimir la sesión**: un botón en cada sesión genera el cuaderno del máster para trabajar sobre papel (en el navegador y en la app, a papel o a PDF). Cada apartado empieza en una página nueva para poder separarlos: plan y escenas con casillas, encuentros con la ficha de cada criatura y su tabla de iniciativa y PG, hoja de iniciativa en blanco, y los PNJ, lugares, tiendas y misiones que la sesión menciona. También **hoja de personaje** para imprimir, rellenada con la ficha o en blanco (una o varias copias).
- **Copia de seguridad completa** en un solo archivo: campañas con sus sesiones y diario, personajes, grupos, encuentros, tablas, módulos y preferencias (sin tu sesión de cuenta ni el PIN del bloqueo). Se descarga, y se restaura en este u otro dispositivo: antes de restaurar se descarga una copia de lo actual, y se recrean las campañas que falten. En la app de escritorio, **copia automática** a la carpeta que elijas cada vez que finalizas una sesión, conservando las últimas 30; en el navegador se ve, pero bloqueada.
- **Enlaces de audio** (botón ♪ de la barra): guarda con la campaña los enlaces de tu música y ambientes (YouTube, Spotify…) y ábrelos con un clic en tu navegador externo. La herramienta no reproduce nada, así que no hay anuncios ni dependencias. Viajan en la copia de seguridad.
- **Corregida la tabla de presupuesto de XP por nivel** (dificultad de encuentros): los valores moderado y alto de varios niveles estaban escritos de memoria y no coincidían con la Guía del DM 2024 (p. ej. nivel 10 moderado 2300, nivel 20 alto 22000). Revisada contra fuentes secundarias.
- Si el máster rechaza o el jugador retira un rasgo propuesto con usos, ya no queda un recurso suelto. Si el máster cambió algo después de que se propusiera, al aceptar se avisa de que se sustituye ese cambio. La exportación a Markdown incluye ahora habilidades, salvaciones, ataques, rasgos, conjuros, defensas, idiomas, inventario y personalidad.
- **Al iniciar sesión, las campañas de tu cuenta que faltan en ese dispositivo se añaden solas** (antes había que pulsar «Traer»). Su contenido baja al abrirlas. Las que quites a propósito de un dispositivo no vuelven solas. Nuevo `supabase/permisos.sql` con los permisos de las tablas, que faltaban y daban «permission denied».
- **Entrar con correo y contraseña** (además de Discord): crear cuenta con nombre de usuario, confirmar el correo, entrar, y recuperar la contraseña con un enlace. Funciona en la web y en la app de escritorio (el enlace del correo se abre en el navegador; después se entra en la app con la contraseña).
### Cambiado
- «Nuevo personaje» de la pestaña de jugadores pasa a llamarse «Nuevo jugador», para distinguirlo de las fichas de Personajes.
- La copia de seguridad incluye los grupos.

## [1.43.0] - 2026-11-20
### Añadido
- **Personajes**: nueva sección con fichas de personaje. Separa «En esta campaña» y «Mis personajes» (libres, para probar). Hoja con características, vida, CA, velocidad, dados de golpe, descansos corto y largo, espacios de conjuro, recursos, experiencia o hitos (se elige por campaña) y dotes.
- **Subida de nivel guiada** con PG, mejora de característica o dote, y bloqueos en los personajes de campaña.
- **Sección solo para el máster** en cada personaje de campaña: eventos, secretos y notas que no se exportan ni se comparten.
- **Exportar** a Markdown o JSON en seis idiomas, e importar siempre como personaje libre.

## [1.42.0] - 2026-11-19
### Añadido
- **Sincronización de campañas con tu cuenta**, por elemento (notas, encuentros y jugadores), con copia local y versiones: sin conexión todo sigue funcionando y se sube al volver; si dos dispositivos tocan lo mismo gana la versión más reciente y la otra queda guardada. Un elemento borrado no reaparece. Se activa por campaña desde «Gestionar campañas» y las campañas de tu cuenta se pueden traer a otro dispositivo.

## [1.41.0] - 2026-11-19
### Añadido
- **Cuentas atrás** sueltas para la ventana de mesa (una trampa, un puzle, «decidid en 5 minutos»): se crean desde el panel de la mesa, con iniciar, pausar, reiniciar y mostrar u ocultar en la mesa. Se superponen a lo que haya en pantalla, o van centradas y grandes si la mesa está vacía. Al llegar a cero avisan.

## [1.40.0] - 2026-11-19
### Añadido
- **Eventos de encuentro**: algo puede ocurrir por ronda (una vez o repetido), por tiempo real o a mano: más enemigos, un derrumbe… Cada evento puede llevar aviso (opcional), refuerzos, imagen para la mesa y una nota privada. En el combate sale una tarjeta con opciones y el máster decide: disparar, posponer o descartar; nada ocurre solo.
- Reloj de tiempo real con pausa manual; al cerrar la aplicación queda en pausa.
- La ventana de mesa puede mostrar la cuenta atrás de un evento y los avisos.
- Sincronización por elemento: motor de fusión con versiones, conflictos y borrados (aún sin conectar) y migración SQL.

## [1.39.0] - 2026-11-19
### Añadido
- **Encuentros** dentro de la Campaña: calculadora de dificultad con el presupuesto de XP de D&D 2024 para el grupo (los jugadores de la campaña o un grupo manual), generador aleatorio por dificultad, tipo, máximo y variedad (con criaturas fijables) y edición de última hora antes de lanzar, sin tocar el encuentro guardado. El combate solo los usa.
- Ventana de mesa: panel de control (qué se envía, limpiar, congelar, abrir y cerrar) y envío automático del orden al empezar el combate.
- Motor de ficha de personaje (núcleo, sin interfaz todavía).

## [1.38.0] - 2026-11-19
### Añadido
- **Ventana de mesa** (app de escritorio): una segunda ventana, para otro monitor o proyector, que muestra imágenes de la campaña («Mostrar en la mesa») y el **orden de iniciativa simplificado** (solo nombres, turno y ronda; nunca PG, CA ni notas), que se actualiza sola. F11 o doble clic para pantalla completa.
- Sesiones: **encuentros guardados enlazados** al plan, con botón para cargarlos en el combate.
- Visibilidad por elemento: solo el máster (por defecto), jugadores de la campaña o cualquiera con el enlace. De momento solo se guarda; se aplicará al publicar la campaña.
- El grupo de **Jugadores** pasa a ser una pestaña de Campaña.
### Cambiado
- Los controles de Campaña usan el aspecto de cada estilo, como el resto de la aplicación.

## [1.37.0] - 2026-11-19
### Añadido
- Sección **Campaña**: sesiones (planificación con escenas), diario (resúmenes), PNJ, lugares, tiendas con inventario, misiones con objetivos y notas. Texto en Markdown, enlaces `[[Nombre]]` con autocompletado al escribir «[[» y detección automática de menciones por nombre (clicables), «Mencionado en», búsqueda en toda la campaña, imagen opcional y marca «visible para los jugadores». Un PNJ puede vincular una criatura del bestiario (de un manual o propia) con su ficha y añadirse al combate. Cada campaña tiene sus propias notas y entran en la copia de seguridad.
- App de escritorio: estilo propio «Escritorio», barra lateral plegable, atajo Ctrl+K / Ctrl+F para buscar y panel del turno también para criaturas sin ficha.

## [1.36.0] - 2026-11-19
### Añadido
- Campañas: combate, grupo y encuentros son por campaña; selector en la barra y ventana para crear, abrir, renombrar y borrar. La campaña «local» conserva los datos de siempre.
- App de escritorio para Windows y Mac (Electron, carpeta `desktop/`) con almacén SQLite local y copias de seguridad automáticas.
- Esquema de Supabase para campañas con permisos por rol (`supabase/campanas.sql`).
- Supabase configurable con `window.APP_CONFIG`; la web apunta a una cuenta nueva.
### Corregido
- Etiqueta viewport: el diseño móvil no se activaba al servir la página sola.

## [1.35.0] - 2026-11-04
### Añadido
- Tests automáticos (`npm test`, `node --test tests/`): datos de cada idioma, traducciones, versión, seguridad estática y ataque real en Edge sin ventana. El hook `.githooks/pre-push` los pasa antes de cada subida.
- `_headers` con cabeceras de seguridad.
### Corregido
- Seguridad: los módulos del catálogo ya no pueden colar HTML ni código en objetos, dotes, clases, especies, trasfondos y reglas; los datos guardados, los módulos y las copias de seguridad se sanean al cargarlos (antes un dato mal formado dejaba la página rota) y la copia no puede tocar el prototipo de los interruptores de módulos.
- supabase-js se carga con integridad (SRI).
- Supabase: solo las claves que sincroniza la página y 5 MB por fila en `datos_usuario`, 30 módulos por autor y una descarga por cuenta y módulo.
- Datos: descripción de Greater Invisibility, ficha de Kalte Hand, Evoca creature boschive, guiones blandos en las criaturas alemanas y rareza de dos objetos italianos.

## [1.34.0] - 2026-11-04
### Añadido
- Las tiradas reconocen el formato francés («Corps à corps : +9», «dégâts de feu», «DD 14»).
### Corregido
- Iconos de la referencia rápida para los nombres de reglas en inglés y francés.
- El tipo de entrada («Clase», «Objeto»…) del subtítulo de las fichas del compendio salía sin traducir; también el título «Tirar ataque».

## [1.33.0] - 2026-11-04
### Cambiado
- Referencia rápida: iconos SVG del sprite (49 símbolos nuevos) en lugar de emojis en `QR_SECS` y `QR_ICON`; el desplegable de categorías va sin iconos.
- Tarjetas de la referencia sin franja lateral de color; el color de la categoría lo lleva el icono. Cuaderno y Libro de reglas las muestran como entradas sin caja.

## [1.32.0] - 2026-11-04
### Añadido
- Estilo «Cuaderno» (claro y oscuro), ahora el de serie: letra a mano, fluorescente en el turno, renglones como separadores y PG anteriores tachados (se guardan los tres últimos en `hph`; se borran al empezar un encuentro nuevo).
- Estilo «Libro de reglas» (claro y oscuro): EB Garamond, versalitas y rúbricas, iniciativa en el margen, sin tarjetas.
- Estilo «Pantalla del máster» (oscuro): hojas con bisagra y raíl de fichas de iniciativa (`#rail`), con la del turno levantada; pulsar una ficha lleva a su criatura.
- Ajuste «Tema» en ⚙ Preferencias (automático, claro u oscuro), guardado en `combat-theme`.
- Juego de iconos SVG propio (sprite `#i-*`, helper `ic()`) en lugar de emojis en menú, portada, barra, cuenta, buscador y compendio.
### Cambiado
- Quien no tenía estilo guardado pasa a ver «Cuaderno»; quien eligió otro (Clásico incluido) lo conserva.

## [1.31.0] - 2026-11-04
### Cambiado
- Nuevo diseño: el estilo Clásico pasa a «Tinta y cuero» (papel crema en modo claro, cuero oscuro en modo oscuro, rúbricas rojas, filetes y sello de iniciativa). Esos recursos de manual se aplican también a Arcano y Taberna.
- Móvil y tablet: barra de turno inferior, menú ☰ plegable, lista de iniciativa que gira con el turno, franja «Después» y ficha del turno plegable dentro de la lista; objetivos táctiles de 44 px.
- Las confirmaciones se hacen en una ventanita junto al botón en lugar de cambiar su texto.
- − y + de vida con el campo vacío restan/suman 1 (o usan la última tirada para el daño).
### Añadido
- Aviso con «Deshacer» tras quitar una criatura, terminar, empezar un nuevo encuentro o vaciar el combate; «Deshecho» indica qué se ha deshecho.
- Resumen al terminar el combate (rondas, turnos, caídos, quién sigue en pie, PG del grupo) con descanso largo y nuevo encuentro.
- Estado «Maltrecho» escrito junto a los PG, anuncio del turno para lectores de pantalla, Vista y Estilo también en ⚙ Preferencias.
### Eliminado
- Estilo «Pergamino» (quien lo tuviera guardado pasa a Clásico).

## [1.30.0] - 2026-11-04
### Cambiado
### Añadido
- Aviso en Combate, Jugadores y Tablas cuando no hay sesión: lo tuyo se guarda solo en este navegador.

## [1.29.1] - 2026-11-04
### Añadido
- Botón «Eliminar datos de ejemplo» en la ventana de la cuenta: quita solo lo marcado como ejemplo (`ex: true` en personajes, encuentros, tablas y criaturas del combate) y deja intacto lo demás.

## [1.29.0] - 2026-11-04
### Cambiado
- La web empieza vacía: sin combate, grupo, encuentros ni tablas de ejemplo.
### Añadido
- Botón «Insertar datos de ejemplo» en la ventana de la cuenta: dos personajes (con su ficha enlazada en el combate), un combate, un encuentro guardado y tres tablas, creados en el idioma de la interfaz. Solo con un manual activado.
- Más textos traducidos en la tarjeta y la ficha de los personajes.

## [1.28.0] - 2026-11-04
### Añadido
- Idiomas francés (`fr`), portugués (`pt`), italiano (`it`) y alemán (`de`) en ⚙ Preferencias, con la terminología oficial de cada edición de D&D.
- Historial de cambios por idioma: `i18n/changelog.<idioma>.html` (en, fr, pt, it, de); el español sigue dentro de la página.
### Cambiado
- El código ya no tiene casos especiales para el inglés: todo texto generado pasa por `T()` y el diccionario se carga de forma síncrona antes que el resto. `DATA_LANG` elige el idioma de los datos (por ahora `es` o `en`; fr, pt, it y de usan los ingleses).
- Pantalla de carga en los seis idiomas.

## [1.27.0] - 2026-11-03
### Cambiado
- El diccionario de la interfaz sale de la página a `i18n/<idioma>.json` (una entrada por línea, clave en español); solo se descarga si el idioma no es el español.
### Añadido
- Pantalla de carga breve mientras la página (y, en otro idioma, su diccionario) está lista.

## [1.26.0] - 2026-11-03
### Añadido
- Idioma de la web: español (por defecto) o inglés, en ⚙ Preferencias (`lang` dentro de `preferencias`, sincronizado con la cuenta). En inglés, un observador traduce la interfaz con un diccionario (textos, `placeholder`, `title` y `aria-label`; `#` = cualquier número).
- Las unidades por defecto dependen del idioma (pies y libras en inglés).
### Limitaciones
- Lo que ya hayas guardado (personajes, encuentros, nombres de objetos o conjuros añadidos) se queda en el idioma en que lo escribiste. El historial de cambios sigue en español.

## [1.25.0] - 2026-11-03
### Añadido
- «Clonar y editar» y «+ Nuevo» en conjuros, objetos, dotes, clases, especies, trasfondos y reglas. Se guardan en el módulo «Mi contenido» (`mine: true`), que tiene prioridad sobre los demás si un nombre coincide.
- Las descripciones admiten tablas en formato `| a | b |`; al clonar se conservan.
- Los módulos pueden traer `reglas`.

## [1.24.0] - 2026-11-03
### Añadido
- Referencia rápida (`#referencia`, en Herramientas): las reglas de 2024 en tarjetas por categoría, con resumen y la regla completa al pulsar.
- Apartado «Reglas» del compendio: 173 entradas (glosario y secciones clave de «Cómo jugar») con categoría, filtro y página propia; las referencias «Consulta también» enlazan entre reglas.
- El buscador incluye las reglas y filtra por categoría en reglas, dotes y objetos.

## [1.23.0] - 2026-11-03
### Cambiado
- Menú en dos partes: Herramientas (combate, jugadores, tablas) y Consulta (compendio, módulos). Criaturas y conjuros son apartados del Compendio (`#compendio/criaturas`, `#compendio/conjuros`; `#criaturas` y `#conjuros` siguen funcionando).
### Añadido
- Página propia para cada elemento del compendio: `#compendio/<apartado>/<nombre>`, con enlace ↗ desde los listados y el buscador.
- Preferencias (⚙): distancias en metros, pies o casillas (5 pies = 1,5 m = 1 casilla) y peso en kilos o libras (1 lb = 0,5 kg). Las medidas se reconocen en cualquier texto y se convierten al mostrarse; se sincronizan con la cuenta (`preferencias`).
### Corregido
- El alcance de las armas arrojadizas y de munición lleva su unidad (metros).

## [1.22.0] - 2026-11-03
### Añadido
- El botón «Bestiario» pasa a ser «🔎 Buscar» (tecla B): busca a la vez en criaturas, conjuros, objetos, dotes, clases, especies y trasfondos, o en un solo tipo.
- Herramientas del compendio: dar objetos, dotes y conjuros a un personaje; aplicarle una especie o un trasfondo (rasgos, velocidad y dote); crear un personaje de nivel 1 a partir de una clase.
- La ficha del personaje muestra sus objetos y la sintonización (máximo 3). El formulario guarda especie, trasfondo y objetos.

## [1.21.0] - 2026-11-03
### Añadido
- Página **Compendio** (`#compendio`) con pestañas de objetos, dotes, clases, especies y trasfondos, filtros, búsqueda y detalle desplegable con dados clicables.
- Los módulos homebrew pueden aportar `objetos`, `dotes`, `clases`, `especies` y `trasfondos`; una entrada con el mismo nombre sustituye a la de otro módulo.

## [1.20.0] - 2026-11-03
### Añadido
- `terminos.html` (condiciones del servicio) y `privacidad.html` (política de privacidad), enlazadas en el pie y en la ventana de cuenta.

## [1.19.2] - 2026-11-03
### Cambiado
- Las cuentas son solo con Discord: se quitan el registro por correo, las contraseñas, los códigos por email y sus plantillas.

## [1.19.1] - 2026-11-03
### Añadido
- «Entrar con Discord» (OAuth con PKCE). La primera vez se pide el nombre de usuario.
- Política `crear mi perfil` en `supabase/schema.sql`.

## [1.19.0] - 2026-11-03
### Añadido
- Cuentas con Supabase (solo en la versión web): registro con usuario y correo, código de 6 dígitos por email, elección de contraseña y recuperación con código.
- Sincronización de combate, bestiario, grupo, encuentros, tablas y módulos con la cuenta (tabla `datos_usuario`, cada uno solo ve lo suyo).
- Catálogo de la comunidad en Módulos: publicar homebrew con licencia, añadir y actualizar módulos de otros, retirar los propios y denunciar.
- `supabase/schema.sql` y plantillas de correo en español en `supabase/emails/`.

## [1.18.0] - 2026-11-03
### Añadido
- Página «Módulos»: el contenido llega por módulos que activa cada usuario. Nada viene activado de serie.
- Oficiales «trae tu copia» (MdJ, GdM, MdM, GXT, CTT) y homebrew.
- Un módulo trae criaturas, conjuros y tablas; objetos, clases, especies, dotes y trasfondos se guardan para el futuro Compendio.
- «Crear un módulo con tu contenido»: exporta tus criaturas y tablas como JSON con autor, versión y licencia.
### Cambiado
- Los libros de conjuros registrados se convierten en módulos. Se elimina el `conjuros.json` alojado junto a la página.
### Corregido
- Abrir la página directamente en `#conjuros` con libros cargados detenía la carga.

## [1.17.0] - 2026-11-03
### Cambiado
- La portada muestra solo las tres últimas versiones; el historial completo tiene su propia página `#cambios`, enlazada desde «Ver historial completo» y desde el número de versión del menú.

## [1.16.0] - 2026-11-03
### Añadido
- Sección «🎲 Tablas aleatorias» (`#tablas`). El número de filas es el dado (80 filas = d80) y se pueden añadir tantas columnas como se quiera.
- Tirada por columna (independiente) o una sola para toda la fila; el resultado se combina con un formato de salida como `{Nombre} {Apellido}`.
- Fórmulas en celdas y formato: `{1d4} po` se tira al salir y `{@Otra tabla}` tira en otra tabla (hasta 4 niveles).
- Rellenar una columna pegando una lista (ajustando filas), Intro para bajar de fila, duplicar y borrar tablas, tiradas ×5 y ×10, historial con copiar y tablas de ejemplo.
- Las tablas entran en la copia de seguridad; reducir filas conserva el contenido de las que sobran.

## [1.15.0] - 2026-11-03
### Añadido
- Registro de libros: cada libro importado queda guardado con su nombre y abreviatura; el panel 📚 los lista con su número de conjuros y se pueden quitar uno a uno. Se pueden tener varios a la vez.
- El JSON admite `libro` y `abrev` (`{"libro": "Manual del Jugador 2024", "abrev": "MdJ", "conjuros": [...]}`) o un campo `libro` en cada conjuro.
- El filtro de fuente permite elegir cada libro registrado.
### Cambiado
- La columna Fuente muestra «MdJ p. 249» y la ficha el nombre completo del libro. `pg` pasa a ser solo el número de página.
- Lo cargado con versiones anteriores se migra solo al registro.

## [1.14.0] - 2026-11-03
### Añadido
- 📚 Libros opcionales explica el formato del JSON: tabla de campos y ejemplo con botón para copiarlo.
### Cambiado
- El importador JSON acepta la escuela escrita normal («Evocación»), el nivel «Truco», las clases como texto y sí/no en concentración y ritual. También admite un objeto con la lista en `conjuros`.

## [1.13.0] - 2026-11-03
### Añadido
- Libros opcionales: importación de conjuros de los manuales desde archivo (CSV o JSON) o enlace, guardada solo en el navegador. Un conjuro de libro sustituye al equivalente, también los de nombre genérico («Cofre oculto» → «Cofre oculto de Leomund»).
- Columna y filtro «Fuente» en la tabla de conjuros.
### Cambiado

## [1.12.0] - 2026-11-03
### Cambiado
- El listado de criaturas pasa a ser una tabla con columnas separadas: nombre, tipo, tamaño, VD, CA, PG (con sus dados) y manual. Al pulsar una fila se despliega la ficha con el botón de añadir al combate, y los encabezados ordenan la tabla.
- Nuevos órdenes por CA, PG y tipo.
### Añadido

## [1.11.0] - 2026-11-03
### Cambiado
- El listado de conjuros pasa a ser una tabla con nombre, nivel, escuela, ritual, concentración y componentes (V, S, M; la M en dorado indica material con coste). Al pulsar una fila se despliega la descripción, y los encabezados ordenan la tabla.
- Nuevo orden por escuela.
- Los conjuros vuelven a publicarse con el tracker (artifact privado).

## [1.10.0] - 2026-11-03
### Cambiado
- La gestión de jugadores pasa de ventana emergente a página propia (`#jugadores`). El botón «🛡 Grupo» del combate lleva a ella.

## [1.9.0] - 2026-11-03
### Añadido
- Los conjuros vienen incluidos en el tracker (`conjuros.json`); ya no hace falta importar el CSV en cada navegador.
### Cambiado
- La cabecera solo muestra «Iniciativa» y los controles de turno en el tracker de combate; en el resto de páginas muestra «Herramientas del Máster» y enlaza al inicio.

## [1.8.0] - 2026-11-03
### Añadido
- Página principal «Herramientas útiles para el Máster» con acceso a combate, jugadores, criaturas y conjuros, y el historial de cambios.
- Enlace directo a la gestión de jugadores (`#jugadores`).
- El título de la página pasa a ser «Herramientas del Máster».

## [1.7.0] - 2026-11-03
### Añadido
- Grupo de jugadores: fichas con características, salvaciones, habilidades, ataques, acciones adicionales, reacciones y rasgos.
- Conjuros por personaje con espacios por nivel; «Lanzar» gasta el espacio más bajo disponible y aplica la concentración.
- Los PG actuales de cada personaje se conservan entre combates; «Descanso largo» los restablece junto con los espacios.
- Carga de conjuros desde CSV propio (se guarda solo en el navegador).
- Encuentros guardados: guardar y cargar configuraciones de combate.
- Páginas `#criaturas` y `#conjuros` con búsqueda y filtros.
- Los dados sueltos del texto (`1d8 + 4`, `8d6 de daño de fuego`) son botones de tirada.
- La copia de seguridad incluye bestiario, grupo y encuentros.

## [1.6.0] - 2026-11-03
### Añadido
- Vista minimalista; «⚙ Ajustes» muestra bandos y opciones.

## [1.5.0] - 2026-11-03
### Añadido
- Selector de estilo: Clásico, Arcano, Pergamino y Taberna.

## [1.4.0] - 2026-11-03
### Añadido
- Tiradas de habilidades, PG (dados de golpe) e iniciativa desde la ficha; PG e iniciativa tirados se aplican solo a esa criatura.

## [1.3.0] - 2026-11-03
### Cambiado

## [1.2.0] - 2026-11-03
### Añadido
- Editor de criaturas propias: crear, clonar y editar.

## [1.0.0] - 2026-11-03
### Añadido
- Tracker de iniciativa con bandos, PG, PG temporales, estados con duración, salvaciones contra muerte, rondas, deshacer y registro.
