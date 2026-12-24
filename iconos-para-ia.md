# INSTRUCTIONS FOR THE AI (read this first)

You are an icon designer. This file is a complete brief for an icon set for a fantasy tabletop RPG companion app. Your job is to **produce every icon listed below and deliver them all at the end in a single `.zip` file**.

Rules:

1. Use the style brief in section 1 («Encargo de estilo») for every icon. Keep the whole set visually consistent: same line weight, same corner style, same level of detail. Every section is monochrome except section 3 (classes), section 9 (app icons) and section 10 (map objects), which may use colour.
2. Work family by family, in the order of the sections. Within a family, draw the icons in grids of up to 16 per image (4×4) so the style stays consistent, then crop each cell into its own file. Do not stop to ask questions or to confirm: keep going until every family is done.
3. Output, one file per icon, square, 1024×1024 px, transparent background (monochrome icons: pure black glyph; if transparency is impossible, black on pure white). Prefer **SVG** when you can produce clean vector paths on a 24×24 `viewBox` using `currentColor` for stroke or fill; otherwise PNG.
4. File names: exactly the `id` in the first column of each table, e.g. `home.svg`, `cls-barbaro.png`, `h-muerte.svg`. For the Diario glyphs (section 5, listed without ids) use `g-<name>`, e.g. `g-espada`. Put each family in its own folder: `generales/`, `barra-baja/`, `clases/`, `cronica/`, `diario/`, `mapa/`, `portada/`, `sueltos/`, `aplicacion/`, `objetos-tinta/`, `objetos-color/`.
5. Where an icon repeats across sections (magnifying glass, close, trash, filter, arrows, plus, check, book, folded map, person, people, pencil, eye, shield, heart, moon, hourglass, crossed swords, fullscreen corners), draw it once and copy it to every folder where it is needed, renamed to the `id` of that section.
6. Add `manifest.csv` to the zip with the columns `folder,file,id,subject`.
7. **Section 10 (map objects) has its own style brief: use it instead of the one in section 1.** Every object is drawn twice, once per style, into `objetos-tinta/` and `objetos-color/`. Those files may use the colours stated there.
8. At the very end, package everything (all folders plus `manifest.csv`) into **`iconos.zip`** and give it to me as a downloadable file. If you cannot create a zip, say so explicitly, then list every file with a download link instead. Do not claim a file exists if you did not produce it, and list any icon you could not finish.

The Spanish text is for the human reader (the app's developer). The only parts you must follow are the tables (id, usage and subject) and the style brief. Follow also the lines that start with «Design note». Ignore the «Consejos» list in section 1 and the whole of section 11.

---

# Iconos de la app para una IA generativa de imágenes

Inventario de los iconos que la app dibuja con código (SVG propios, sin librería externa) y un encargo listo para pasar a una IA de imágenes. Hoy son trazos de 1,7 px (1,9 px en el Diario y en Consultar mapa) sobre una cuadrícula de 24×24, un solo color (`currentColor`), esquinas redondeadas y sin relleno.

Dónde viven: `index.html` (sprite `i-…`), `js/cronica/cronica.js` (`ICONOS`), `js/diario/diario-datos.js` (`DIA_GLIFOS`) `js/diario/diario-libro.js` (`GD_ICO`), `js/mapas/consultar-mapa.js` (`IC`) y `js/portada/portada-estanteria.js` (`CAT_EM`); los sueltos de la sección 8, cada uno en el archivo que indica su tabla. Los iconos de la aplicación están en `desktop/icono/*.svg` e `icons/icon.svg`.

**Cuenta rápida:** 82 iconos generales + 4 de la barra baja + 12 de clase + 17 de la Crónica (+6 tipos de sesión y 8 hitos) + 16 glifos y 10 de interfaz del Diario + 27 de Consultar mapa + 17 emblemas de la portada + 8 sueltos + 2 iconos de aplicación = 209 dibujos, más 74 objetos de mapa y 6 puertas y ventanas en dos estilos. Muchos se repiten entre secciones (lupa, cerrar, papelera, filtro, flechas, más, check, libro, mapa, persona, ojo, escudo, corazón, luna…): se dibujan una vez y se copian.

---

## 1. Encargo de estilo (pégalo al principio de cada petición)

> Set of consistent UI icons for a dark-fantasy tabletop RPG companion app (D&D 5e style). Monochrome single-colour glyph, flat vector look with a subtle hand-inked, engraved feel, like a medieval grimoire marginalia. Uniform line weight, rounded caps and joins, simple readable silhouette at 24 px and 48 px, centered on a square canvas with generous padding, transparent background, no text, no drop shadow, no gradients, no border or frame. Same visual language across the whole set. Subject:

Consejos para que sirva en la app:

- Pide **SVG** si la herramienta puede (Recraft, Illustrator Generative Vector, Adobe Firefly Vector). Si solo da PNG, pide **negro sobre fondo blanco**, 1024×1024, y vectoriza después (Vectorizer.ai, Inkscape «Trace bitmap»). Así el icono sigue tomando el color del tema con `currentColor`.
- Genera cada familia (por ejemplo «condiciones») en **una sola tirada** con una cuadrícula de 4×4 y el mismo prompt: la coherencia entre iconos mejora mucho.
- Fija una **semilla** o una imagen de referencia con el primer icono aprobado y úsala en el resto.
- Los iconos de clase y los de la aplicación sí admiten color y relieve; el resto deben quedar monocromos.

---

## 2. Iconos generales (sprite de `index.html`, 82)

Formato: `id` · dónde se usa · sujeto para el prompt (en inglés).

### Navegación y secciones
| id | Dónde | Sujeto |
|---|---|---|
| `home` | Inicio | small cottage seen from the front |
| `sword` | Combate (emblema) | broadsword pointing down-left |
| `shield` | Esquivar, defensa | heater shield |
| `d20` | Tiradas, iniciativa | twenty-sided die, faceted |
| `books` | Biblioteca / libros | three books standing, one leaning |
| `book` | Reglas, estudiar | closed book with ribbon |
| `box` | Módulos | wooden crate / cube in perspective |
| `map` | Mapa, ritmo de viaje | folded parchment map |
| `compass` | Exploración | compass rose in a circle |
| `search` | Buscar | magnifying glass |
| `grafo` | Relaciones entre notas | three connected nodes |
| `user` | Cuenta, personaje | person bust |
| `people` | Grupo, jugadores | two people side by side |
| `gear` | Ajustes | cog |
| `sliders` | Preferencias | three slider tracks |
| `menu` | Menú | three horizontal lines (hamburger) |
| `list` | Listas | bulleted list |
| `sort` | Ordenar | sort arrows beside lines |
| `funnel` | Filtrar | funnel |
| `scroll` | Pergamino, reglas | unrolled scroll |
| `image` | Imagen | framed landscape picture |
| `lock` | Bloqueado | padlock |
| `star` | Favorito | five-point star |
| `eye` / `eyeoff` | Mostrar / ocultar | open eye / eye with slash |
| `focus` | Concentración, acción | viewfinder corners around a dot |
| `speech` | Hablar, diálogo | speech bubble |
| `bubbles` | Asfixia, aire | air bubbles rising |

### Acciones de interfaz
| id | Sujeto |
|---|---|
| `prev` / `next` | thin chevron left / right |
| `up` / `down` | arrow up / arrow down (ventaja / desventaja, derribado) |
| `undo` | curved undo arrow |
| `stop` | rounded square stop |
| `plusc` | plus inside circle (acción adicional) |
| `copy` | two overlapping sheets |
| `pencil` | quill-like pencil (editar) |
| `trash` | wastebasket |
| `give` | person with a plus (dar / invitar) |
| `move` | arrow with speed lines (mover) |
| `hourglass` | hourglass (turno, tiempo) |
| `moon` | crescent moon (descanso largo) |
| `cup` | steaming mug (descanso corto) |
| `bag` | leather satchel (objetos) |
| `tool` | wrench (utilizar objeto) |

### Criaturas, magia y combate
| id | Sujeto |
|---|---|
| `claw` | beast claw / paw with three claws (criaturas) |
| `sparkle` | magic sparkle stars (conjuros) |
| `spiral` | hypnotic spiral (estados) |
| `target` | archery target (atacar) |
| `heart` | heart (vida, hechizado) |
| `bolt` | lightning bolt (ataque de oportunidad) |
| `burst` | spiky explosion (golpe crítico, sorpresa) |
| `wall` | brick wall (cobertura) |
| `warn` | warning triangle (peligros) |
| `flask` | potion flask (envenenado, pociones) |
| `fire` | flame (fuego, ardiendo) |
| `disengage` | arrow looping away backwards (destrabarse) |
| `wind` | wind swirls (correr, persecución) |
| `fog` | layered mist (esconderse) |

### Condiciones (se eligen por nombre de condición en `js/compendio/reglas.js`)
| id | Condición | Sujeto |
|---|---|---|
| `grab` | Agarrado | open hand gripping |
| `chain` | Apresado | chain links |
| `scared` | Asustado | frightened face, wide eyes |
| `daze` | Aturdido | dazed face with X eyes |
| `battery` | Cansancio | low battery |
| `mute` | Ensordecido | speaker crossed out |
| `ban` | Incapacitado | prohibition sign |
| `zzz` | Inconsciente | Z letters sleeping |
| `ghost` | Invisible | friendly sheet ghost |
| `snow` | Paralizado | snowflake / frozen |
| `rock` | Petrificado | rough boulder |
| `fall` | Caída | arrow falling onto a ground line |

### Movimiento y terreno
| id | Sujeto |
|---|---|
| `jump` | arc over a ground line (saltar) |
| `ladder` | ladder (trepar) |
| `wave` | two water waves (nadar) |
| `feather` | feather (volar) |
| `rubble` | jagged rubble (terreno difícil) |

### Formas de área de efecto
| id | Sujeto |
|---|---|
| `area` | triangle zone with ticks (zona) |
| `cone` | cone from a point |
| `sphere` | sphere with equator ring |
| `cyl` | cylinder |
| `line` | line with end caps |
| `emanate` | concentric rings from a centre (emanación) |

### Barra baja de la app (4)
| id | Etiqueta | Sujeto |
|---|---|---|
| `bq-camp` | Campaña | adventurer tent |
| `bq-pj` | Personajes | person bust |
| `bq-comp` | Compendio | open book with page lines |
| `bq-util` | Mesa | wrench |

---

## 3. Las 12 clases (admiten un diseño más rico y algo de color)

Se usan en la ficha y en las listas de personajes. Hoy son glifos distintos de trazo; aquí conviene un emblema por clase.

| id | Clase | Sujeto |
|---|---|---|
| `cls-barbaro` | Bárbaro | double-bladed battle axe |
| `cls-bardo` | Bardo | lute |
| `cls-brujo` | Brujo | eldritch eye with radiating spikes |
| `cls-clerigo` | Clérigo | holy sunburst symbol |
| `cls-druida` | Druida | oak leaf and acorn |
| `cls-explorador` | Explorador | crossed arrows over a target ring |
| `cls-guerrero` | Guerrero | sword inside a round shield |
| `cls-hechicero` | Hechicero | living flame / arcane flame |
| `cls-mago` | Mago | wizard hat or spellbook with star |
| `cls-monje` | Monje | open palm / fist |
| `cls-paladin` | Paladín | shield with a cross |
| `cls-picaro` | Pícaro | crossed daggers |

---

## 4. La Crónica (`js/cronica/cronica.js`)

### Interfaz
`emblema` (reloj de arena con aro punteado, emblema del libro), `lupa`, `filtro`, `marcador` (marcapáginas), `cerrar`, `cal` (calendario), `mundo` (globo), `pin` (chincheta de lugar), `ok` (check), `pluma`, `libro`, `hilo` (tres nodos en vertical), `indice` (lista con puntos), `retrato` (marco con busto), `bandera`, `silueta` (busto relleno).
Aparte: `orla`, una cenefa decorativa horizontal de 90×12 (divisor de capítulo, con rombo central y volutas); pídela como «ornamental divider, symmetrical, thin, medieval manuscript».

### Tipos de sesión
| id | Sujeto |
|---|---|
| `t-exploracion` | compass |
| `t-social` | two speech bubbles |
| `t-combate` | two crossed swords |
| `t-misterio` | eye |
| `t-descanso` | campfire with logs |
| `t-otra` | diamond with a dot |

### Hitos de la historia
| id | Sujeto |
|---|---|
| `h-revelacion` | radiant sun-eye opening |
| `h-descubrimiento` | magnifying glass with a key-like handle |
| `h-alianza` | two interlocking rings |
| `h-traicion` | dagger planted in a crossguard |
| `h-muerte` | skull |
| `h-victoria` | trophy cup |
| `h-perdida` | broken heart |
| `h-giro` | circular arrow with a clock hand (plot twist) |

---

## 5. El Diario del personaje (`js/diario/`)

### Glifos que el jugador elige como marca (16)
espada, gema, llave, pergamino, estrella, luna, calavera, corazón, moneda, ojo, bandera, interrogación, escudo, pluma, bolsa, persona.

### Interfaz
`libro`, `lupa`, `arriba`, `abajo`, `papelera`, `mas`, `cerrar`, `impreso` (hoja con dos notas), `t-sesion` (d20), `t-lista` (checklist).
Casi todos ya existen arriba: genéralos una vez y reutilízalos.

---

## 6. Consultar mapa (`js/mapas/consultar-mapa.js`, `IC`, 27)

Design note: the ten place icons are map-pin glyphs. They are shown inside a filled circle as small as 24 px, so the glyph itself can be only 13 px wide. Use very few strokes, a bold and distinct silhouette, and no interior detail. The ten must be easy to tell apart from each other.

### Tipos de lugar (chinchetas, 10)
El máster los elige para cada chincheta; en automático salen del tipo de lugar.

| id | Lugar | Sujeto |
|---|---|---|
| `m-mapa` | Lugar con mapa propio | folded map, three panels |
| `m-region` | Región, o tipo sin reconocer | compass needle inside a circle |
| `m-ciudad` | Ciudad, pueblo, aldea, puerto | two medieval town houses side by side, one taller |
| `m-taberna` | Taberna, posada | foaming ale tankard |
| `m-tienda` | Tienda, mercado, herrería | market stall with awning |
| `m-templo` | Templo, santuario | small temple with a pointed roof and a generic holy finial (no real-world religious symbol) |
| `m-ruina` | Ruina, mazmorra, torre, castillo | broken crenellated wall with a doorway |
| `m-natural` | Bosque, montaña, río, cueva | two mountain peaks |
| `m-casa` | Casa, edificio, mansión | single gabled house with a door |
| `m-sala` | Sala, cámara, pasillo | arched dungeon door |

### Controles del mapa (17)
| id | Dónde | Sujeto |
|---|---|---|
| `m-indice` | Lista de lugares | indented tree list |
| `m-crono` | Cronología del viaje | winding route between two waypoints |
| `m-rejilla` | Cuadrícula, usar en el combate | square battle grid |
| `m-lapiz` | Colocar chinchetas | pencil |
| `m-nota` | Anotación del máster, abrir ficha | sticky note with a folded corner |
| `m-mas` / `m-menos` | Acercar / alejar | plus / minus |
| `m-cabe` | Ver el mapa entero | four corner brackets |
| `m-sube` | Subir al mapa que lo contiene | arrow up |
| `m-ant` / `m-sig` | Parada anterior / siguiente | chevron left / right |
| `m-play` / `m-pausa` | Reproducir / pausar el viaje | play triangle / pause bars |
| `m-libro` | Abrir en La Crónica | closed book |
| `m-check` | Color elegido | check mark |
| `m-gente` | Grupo o jugadores en el lugar (se ve a 12 px) | two people |
| `m-persona` | Personaje, PNJ | person bust |

---

## 7. Emblemas de la portada (`js/portada/portada-estanteria.js`, `CAT_EM`, 17)

Van grabados en los lomos y cubiertas de los libros del catálogo y en algunos botones. El resto de emblemas de la portada reutiliza los generales de la sección 2. `CAT_EM` tiene además `ventana` y `reloj`, que hoy no usa ningún libro: no hace falta dibujarlos.

Design note: these are stamped on leather book covers, so they are seen both small (about 18 px) and large. Keep the silhouette clear, slightly more heraldic than the interface icons.

| id | Sujeto |
|---|---|
| `cat-torre` | crenellated tower with a gate (campañas) |
| `cat-casco` | knight helmet (personajes) |
| `cat-libro` | open book (compendio, abrir) |
| `cat-pantalla` | three-panel game master screen (mesa) |
| `cat-modulos` | three stacked layers (módulos) |
| `cat-sello` | round seal with a check mark (revisión) |
| `cat-cofre` | treasure chest (cuenta y preferencias) |
| `cat-cambio` | two opposite arrows (cambiar de campaña) |
| `cat-mas` | plus |
| `cat-balanza` | balance scales (reglas) |
| `cat-gema` | faceted gem (objetos) |
| `cat-laurel` | rosette medal with ribbons (dotes) |
| `cat-ramas` | branching stem with buds (subclases) |
| `cat-hoja` | single leaf (especies) |
| `cat-espadas` | two crossed swords (armas, combate) |
| `cat-cruz` | two small crossed blades (seguir el combate) |
| `cat-pantcomp` | four corner brackets (pantalla completa) |

---

## 8. Iconos sueltos (8)

| id | Dónde | Sujeto |
|---|---|---|
| `s-marca` | Junto a «Inicio» en la cabecera (`css/nucleo/estilo-cuero.css`) | open book with text lines on one page |
| `s-dado` | Pantalla de acceso (`js/cuenta/plantilla-modal-acct.js`) | twenty-sided die, engraved |
| `s-ver` | Mostrar la contraseña (mismo archivo) | open eye; the slash is added by code |
| `s-inspiracion` | Inspiración del personaje (`js/personajes/ficha-completa.js`) | single drop, solid silhouette, 24×30 |
| `s-guardado` | Objeto guardado en un contenedor (`js/personajes/ficha-inventario.js`) | small travel bag with a handle |
| `s-equipado` | Objeto equipado (mismo archivo) | plain heater shield |
| `s-ampliar` | Entrar en pantalla completa (`js/personajes/plantilla-vista-personajes.js`) | four corner brackets pointing outwards |
| `s-reducir` | Salir de pantalla completa (mismo archivo) | four corner brackets pointing inwards |

No son iconos y quedan fuera: las ilustraciones y adornos (objetos de la portada, cerradura y llave del acceso, texturas, anillo del reloj de campaña, marco del escudo de CA) y los dibujos del mapa de fondo.

---

## 9. Iconos de la aplicación (color, 1024×1024)

| Archivo | Descripción actual | Encargo |
|---|---|---|
| `desktop/icono/a-dado.svg` | cuadrado redondeado marrón oscuro con un d20 crema y un triángulo rojo central con «20» | «App icon, rounded square, dark leather brown, cream twenty-sided die with a crimson inner triangle, subtle emboss, premium fantasy» |
| `desktop/icono/b-pantalla.svg` | pantalla del máster en tres paneles rojos sobre fondo crema | «App icon, game master screen with three crimson leather panels standing on a cream parchment background» |
| `icons/icon.svg` / `icon-512.png` | **otro diseño**: pantalla de tres paneles con un d20 crema, a sangre | icono publicado de la web (PWA) y del escritorio; no se sustituye |

Paleta de la marca: marrón cuero `#3a281f` / `#1c120d`, crema `#f1e6cd`, rojo lacre `#a52a22` / `#8f2a20`.

---

## 10. Objetos de los mapas (75, en dos temas)

Se ponen encima de los mapas en la sección «Mapas» (`js/combate/objetos-mapa-core.js`). La app ya los dibuja todos en los dos temas de mapa, «Clásico» y «Moderno»; estas imágenes los sustituirían. El máster elige el tema de cada mapa.

**Style brief for this section** (paste it at the start of every request about map objects):

> Set of props for a tabletop RPG battle map, drawn by hand as in the map legends of old adventure books. Strict top-down view, straight from above: no perspective, no isometric angle, no horizon. Flat ink drawing, simple and readable: a slightly wobbly pen outline of even weight, few inner lines, diagonal pen hatching for the dark parts. It must look drawn, never realistic: no 3D render, no photographic texture, no glossy highlights, no gradients, no airbrush, no painterly detail. Original designs: do not copy the symbols of any published book. One isolated object, centred, on a transparent background, no frame, no grid, no caption, no letters unless the subject asks for one. Same pen and same level of detail across the whole set.

Then add ONE of these two lines, depending on the folder:

- `objetos-tinta/` (theme «Clásico», like old adventure books): > Only blue-black ink (#22313d) on plain off-white paper fill (#fdfbf3) inside the object. Pale blue-grey (#d5dce0) under the hatched areas. A short flat shadow, offset to the lower right, also blue-grey. No other colour.
- `objetos-color/` (theme «Moderno», more colourful): > The same ink drawing in dark sepia (#1d140a) with flat, lively colour washes, one tone per material: wood #c08f55, stone #b0a898, metal #8f98a1, cloth or paper #ece0c4, plants #6d9450, water #5f9dbd, fire #ec8a32, warnings #d9654f. No shading beyond the hatching.

Production notes:

- Draw the ink version first. The colour version is the same drawing, washed: same outline, same position.
- Square canvas, 1024×1024 PNG with alpha (SVG if you can produce clean paths). The canvas is the space the object takes on the map: the «Casillas» column says how many grid squares per side (1 square = 1.5 m).
- Objects fill about 90 % of the canvas. Those that say «spans the full width» must touch the left and right edges exactly, so that several copies placed side by side join without a gap.
- They are seen at 40-70 px per grid square: if a detail disappears at 48 px, leave it out.
- Everything that has a direction points up.

### Muebles
| id | Objeto | Casillas | Sujeto |
|---|---|---|---|
| `mesa` | Mesa | 1×1 | rectangular plank table |
| `mesar` | Mesa redonda | 1×1 | round plank table |
| `silla` | Silla | 1×1 | simple wooden chair, backrest at the top |
| `cama` | Cama | 1×1 | single bed with pillow and blanket |
| `litera` | Litera | 1×1 | wooden bunk bed with corner posts and a side ladder |
| `cofre` | Cofre | 1×1 | closed treasure chest with a lock |
| `barril` | Barril | 1×1 | one barrel seen from its lid |
| `barriles` | Barriles | 1×1 | cluster of three barrels |
| `caja` | Caja | 1×1 | nailed wooden crate with a diagonal brace |
| `estanteria` | Estantería | 1×1 | narrow bookshelf along a wall, full of books, spans the full width |
| `trono` | Trono | 1×1 | throne on a small stone dais, backrest at the top |
| `tapiz` | Tapiz o cortina | 1×1 | wavy curtain hanging from a rod, thin strip, spans the full width |
| `hogar` | Hogar o chimenea | 1×1 | stone fireplace set in a wall with a small fire, opening at the bottom |
| `antorcha` | Antorcha de pared | 1×1 | wall torch in an iron bracket, fixed at the top edge, flame towards the centre |
| `estufa` | Estufa | 1×1 | iron stove with two rings and a chimney pipe |
| `forja` | Forja | 1×1 | blacksmith's stone forge with glowing coals |
| `yunque` | Yunque | 1×1 | anvil on a round wooden block |
| `letrina` | Letrina | 1×1 | wooden latrine seat with a hole |

### Construcción
| id | Objeto | Casillas | Sujeto |
|---|---|---|---|
| `columna` | Columna o pilar | 1×1 | round stone pillar, cut section with diagonal hatching |
| `estatua` | Estatua | 1×1 | round statue base marked with a five-pointed star |
| `escalera` | Escalera | 1×1 | straight stone staircase, steps get narrower towards the way down |
| `caracol` | Escalera de caracol | 1×1 | spiral staircase |
| `escalones` | Escalones toscos | 1×1 | rough natural stone steps, curved |
| `escalerilla` | Escalerilla de mano | 1×1 | wooden ladder |
| `almena` | Almena | 1×1 | crenellated battlement, spans the full width |
| `aspillera` | Aspillera o saetera | 1×1 | arrow slit in a thick wall, spans the full width |
| `ventanab` | Ventana con barrotes | 1×1 | barred window in a wall, spans the full width |
| `verja` | Verja o rastrillo | 1×1 | portcullis or iron bars, thin strip, spans the full width |
| `puertarota` | Puerta destrozada | 1×1 | smashed wooden door with splinters between two jambs, spans the full width |
| `barandilla` | Barandilla | 1×1 | wooden railing with posts, spans the full width |
| `empalizada` | Empalizada | 1×1 | palisade of round logs, spans the full width |
| `valla` | Valla | 1×1 | rustic rope-and-post fence, spans the full width |
| `cercado` | Cercado | 2×2 | square livestock pen with corner posts |
| `escombros` | Escombros | 1×1 | scattered rubble and broken stones |

### Suelo y desniveles
| id | Objeto | Casillas | Sujeto |
|---|---|---|---|
| `tarima` | Tarima | 2×2 | raised square stone platform with a bevelled edge |
| `rampa` | Rampa | 1×1 | ramp with an arrow pointing down the slope |
| `cornisa` | Cornisa de acantilado | 1×1 | cliff ledge drawn with short slope strokes, spans the full width |
| `socavon` | Socavón | 1×1 | sinkhole with cracked edges and a dark centre |
| `pozo` | Pozo abierto | 1×1 | open square pit, dark inside |
| `fuente` | Fuente o pozo de agua | 1×1 | round stone well full of water |
| `estanque` | Estanque | 2×2 | round pool with a stone rim |
| `agua` | Charco | 1×1 | irregular puddle |
| `trampilla` | Trampilla | 1×1 | wooden trapdoor with a ring |
| `trampillas` | Trampilla secreta | 1×1 | secret trapdoor marker: a circle with the letter S |
| `agujero` | Agujero en el techo | 1×1 | hole in the ceiling: dashed circle with a small cross in the centre |
| `estalagmita` | Estalagmita | 1×1 | stalagmite seen from above, irregular rings of rock |
| `estalactita` | Estalactita | 1×1 | stalactite outline with a dot in the centre |

### Trampas y armas
| id | Objeto | Casillas | Sujeto |
|---|---|---|---|
| `foso` | Trampa de pozo tapada | 1×1 | covered pit trap: a square crossed by two diagonals |
| `trampa` | Trampa | 1×1 | trap marker: a square with the letter T |
| `polimorfia` | Trampa de polimorfar | 1×1 | polymorph trap marker: a square with the letter P |
| `balista` | Balista | 1×1 | ballista pointing up |
| `canon` | Cañón | 1×1 | cannon pointing up, two wheels |

### Magia y culto
| id | Objeto | Casillas | Sujeto |
|---|---|---|---|
| `altar` | Altar | 1×1 | rectangular stone altar with two candles and a round bowl (no real-world religious symbol) |
| `sarcofago` | Sarcófago | 1×1 | stone sarcophagus with a carved lying figure on the lid |
| `sepultura` | Sepultura | 1×1 | grave mound with a headstone at the top |
| `dolmen` | Dolmen | 2×2 | megalithic dolmen: a big flat slab over two stones |
| `brasero` | Brasero | 1×1 | round iron brazier on four legs with a small flame |
| `vela` | Vela | 1×1 | lit candle with short light strokes around it |
| `circulo` | Círculo mágico | 2×2 | magic circle: two rings with invented runes and a star |
| `pentaculo` | Pentáculo | 2×2 | five-pointed star inside a circle |
| `triangulo` | Triángulo taumatúrgico | 2×2 | triangle inside a circle with a smaller circle in the centre |

### Exterior
| id | Objeto | Casillas | Sujeto |
|---|---|---|---|
| `arbol` | Árbol | 2×2 | leafy tree crown seen from above |
| `hongos` | Hongos | 1×1 | cluster of round spotted mushroom caps |
| `noria` | Noria o rueda de molino | 2×2 | wooden waterwheel with paddles, spokes and a dark hub |
| `arbusto` | Arbusto | 1×1 | small bush seen from above |
| `tocon` | Tocón | 1×1 | tree stump with rings and roots |
| `roca` | Roca | 1×1 | boulder with two or three facets |
| `hoguera` | Hoguera | 1×1 | campfire: ring of stones, crossed logs, flame |
| `campamento` | Campamento | 2×2 | small camp: a campfire with logs and bedrolls around it |
| `tienda` | Tienda de campaña | 2×2 | camping tent seen from above, ridge in the centre, guy ropes |
| `puesto` | Puesto de mercado | 2×2 | market stall with a striped awning and goods in front |
| `carreta` | Carreta | 2×2 | two-wheeled cart, shafts at the top |
| `rail` | Raíles | 1×1 | mine rails with wooden sleepers, spans the full width |
| `vagoneta` | Vagoneta minera | 1×1 | mine cart full of ore on its rails, spans the full width |

### Señales
| id | Objeto | Casillas | Sujeto |
|---|---|---|---|
| `marca` | Marca | 1×1 | big X mark on the ground |

### Puertas y ventanas
Van sobre una pared: horizontales, de lado a lado del lienzo y centradas en vertical.

| id | Objeto | Sujeto |
|---|---|---|
| `hueco-puerta` | Puerta | closed door: plain white rectangle between two jambs |
| `hueco-llave` | Puerta con llave | the same door with a dot in the centre |
| `hueco-doble` | Puerta de doble hoja (2 casillas) | two door leaves between two jambs |
| `hueco-abierta` | Puerta abierta | door leaf turned 90 degrees on its hinge |
| `hueco-secreta` | Puerta secreta | piece of wall with the letter S over it |
| `hueco-ventana` | Ventana | two thin parallel lines between two jambs |

---

## 11. Cómo volver a meterlos

Cuando tengas los SVG, pásalos sin fondo, con `viewBox="0 0 24 24"` (o cuadrado), trazos o rellenos en `currentColor` y sin atributos de color fijos. Los sustituimos en el sprite de `index.html`, en `ICONOS` (Crónica), en `DIA_GLIFOS`/`GD_ICO` (Diario), en `IC` (Consultar mapa, sin el prefijo `m-`) y en `CAT_EM` (portada, sin `cat-`; ahí cada icono es un único atributo `d`, así que hay que unir los trazos en un solo `path`). Si salen como relleno en vez de trazo, habrá que revisar la regla `.ic` de `css/nucleo/vistas-y-movil.css:78` (hoy `fill:none; stroke:currentColor; stroke-width:1.7`).

Los objetos de los mapas (sección 10) no se tocan: llegan como imágenes, una por estilo, con su `id` como nombre, y se conectan en `js/combate/objetos-mapa-core.js`.
