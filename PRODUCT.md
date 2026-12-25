# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Másteres de D&D 2024 en general, sobre todo hispanohablantes pero también en inglés, francés, portugués, italiano y alemán. Lo usan en dos momentos:

- **En la mesa, durante la sesión**: en un portátil junto a la pantalla del máster, o con una tablet o un móvil en la mano. Llevan el combate (iniciativa, PG, estados, tiradas), consultan reglas y criaturas y tiran en tablas, todo sin perder el ritmo de la partida.
- **En casa, preparando**: crean encuentros, criaturas y tablas, dan de alta a los personajes de los jugadores y consultan el compendio.

La versión pública es el producto principal. La personal es la misma página con contenido privado añadido.

## Product Purpose

Reúne en una sola página web las herramientas que un máster necesita para dirigir: tracker de combate, jugadores, tablas aleatorias, referencia rápida de reglas y compendio de los manuales (criaturas, conjuros, objetos, dotes, clases, especies y trasfondos). Funciona en cuanto se abre, sin instalar nada, con la cuenta del máster o del jugador. Tiene éxito cuando el máster puede llevar un combate entero, y encontrar cualquier regla o criatura, sin salir de la página ni frenar la mesa.

## Positioning

- **Todo en una página**: combate, jugadores, tablas, referencia y compendio juntos, sin instalar nada.
- **Español primero**: reglas 2024 y el Manual del Jugador oficial en español.
- **Gratis y con tu cuenta**: el acceso es por invitación y lo tuyo (personajes, encuentros, tablas, criaturas y módulos) se guarda en la cuenta y te sigue a cualquier dispositivo.
- **Tus propios contenidos**: módulos homebrew, criaturas y tablas propias, y la copia personal de los manuales del usuario.

## Operating Context

- Se usa en directo, con los jugadores delante. Las acciones frecuentes (siguiente turno, daño o curación, aplicar estados, tirar dados) tienen que ser rápidas e inequívocas.
- Mismo uso en portátil, tablet y móvil.
- Los datos viven en la cuenta (Supabase; se entra con el correo y un código que llega a él, sin contraseña): una sola fuente en web y escritorio. Hace falta conexión para entrar.
- Se publica en GitHub Pages (`index.html`) y como app de escritorio.

## Capabilities and Constraints

- Un solo archivo HTML (HTML + CSS + JS vanilla), sin dependencias ni compilación. Los datos van en JSON aparte (`datos/<idioma>/*.json`, `i18n/*.json`).
- Rutas por hash (`#combate`, `#jugadores`, `#compendio/tablas`, `#referencia`, `#modulos`, páginas de elemento del compendio; `#tablas` sigue valiendo como alias de `#compendio/tablas`).
- La lista de personajes (`#personajes`) es un libro («El grupo»: búsqueda, secciones, cinta Resumen y, solo máster, cinta Máster); la hoja (`#personajes/<id>`) es otro libro y el paso de uno a otro se anima como el resto.
- i18n: el español está en la página; el resto de idiomas se traduce con diccionarios `i18n/<lang>.json` (clave en español) y un MutationObserver. Todo texto nuevo de la interfaz necesita entrada en los 5 diccionarios, y cada versión su entrada de changelog en los 6 idiomas. **En pausa desde 2026-11-27** (decisión del Sr. Soto): de momento la app no es multilingüe y los textos nuevos van solo en español, sin diccionarios.
- Nada viene cargado de serie: el contenido son módulos que cada usuario activa.
- Unidades configurables: m/kg o pies/libras.
- Un solo tema, oscuro (papel envejecido oscuro con tinta clara); impreso, tinta oscura sobre papel claro.
- Versionado semántico, con `VERSION`, `CHANGELOG.md`, el historial dentro de la página y una etiqueta git por versión.
- Notación de dados `d` en todos los idiomas (forma parte de la entrada de datos).

## Brand Commitments

- Nombre: «Herramientas del Máster».
- Voz: español cercano, de tú, frases cortas y claras. La terminología es la oficial de D&D 2024 en español.
- Licencia: los manuales tienen copyright de Wizards of the Coast; se usan solo en privado y no se publican ni se empaquetan.
- No se publica contenido oficial (manuales) ni se copia texto de otras webs de referencia.

## Evidence on Hand

- Contenido real del Manual del Jugador 2024 en español como módulo privado: clases, especies, trasfondos, dotes, objetos, conjuros y reglas.
- Datos de ejemplo integrados: dos PJ (Lyra y Thorin), un combate, un encuentro y tres tablas.
- No hay testimonios, cifras de usuarios ni prensa: no inventarlos.

## Product Principles

1. **La mesa manda**: nada debe frenar la partida. Lo frecuente va a un toque y lo destructivo se confirma.
2. **Abre y funciona**: sin instalación y sin esperas. Entras con tu cuenta y lo tuyo está ahí.
3. **Las reglas a mano**: cualquier regla, criatura o conjuro, a dos toques desde donde estés.
4. **Lo tuyo es tuyo**: el contenido propio convive con el oficial sin mezclarse y se puede sacar o eliminar.
5. **Multilingüe de verdad**: cada texto existe en todos los idiomas. El español nunca es una traducción. (En pausa: ver «Capabilities and Constraints».)
6. **Nuevo no crea hasta que se modifica algo**: «+ Nuevo…» abre un borrador en memoria. Solo se guarda y se sincroniza cuando se escribe o se cambia algo con contenido; si se sale sin tocar nada, se descarta sin avisar. Una fila añadida y vacía se ve para escribir, pero no se guarda.

## Accessibility & Inclusion

- Uso en mesas con poca luz y a distancia de lectura de portátil: buen contraste en el tema oscuro (≥ 4,5:1 en el texto).
- Objetivos táctiles cómodos en tablet y móvil.
