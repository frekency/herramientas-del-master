# Mapa de `js/` y `css/`: una carpeta por zona

Cada zona tiene su `js/<zona>/` y, si la necesita, su `css/<zona>/`. Dentro de `js/<zona>/` conviven los módulos ES de la interfaz, los núcleos clásicos
(`*-core.js`, scripts sin `import` que `index.html` carga antes) y la plantilla del HTML (`plantilla-*.js`). **Tocar una zona no debería tocar otra.**

| Zona | Qué es |
|---|---|
| `combate/` | El combate: mapas tácticos, iniciativa, acciones, partida de encuentro, persecuciones, mapa propio con cuadrícula, registro para La Crónica |
| `campana/` | Campaña: Jugar, Grupo, Encuentros, planificador, sesión en juego, eventos y reloj |
| `compendio/` | Compendio y bestiario: criaturas, conjuros, reglas, tablas, módulos, crear contenido |
| `personajes/` | Personajes: hoja, ficha completa, inventario, creador, sincronización |
| `diario/` | El diario del personaje (libro) |
| `notas/` | Notas y relaciones entre ellas (`[[ ]]`, grafo) |
| `cronica/` | La Crónica de la campaña |
| `mapas/` | Consultar mapa: los lugares de la campaña y sus mapas anidados. Generador de mapas procedurales (`generador-mapas-*-core.js`, `window.GenMapas`; API en la cabecera de `generador-mapas-core.js`) y su libro del máster (`generador-mapas.js`, ruta `#generador`) |
| `mesa/` | El libro «Mesa del máster» y la ventana de mesa (Pantalla del máster) |
| `dados/` | Bandeja de dados, historial de tiradas |
| `portada/` | El catálogo (portada), su barra y la estantería |
| `libro/` | La carcasa común de los libros (transiciones, hoja, placa) |
| `cuenta/` | Cuenta, sesión, sincronización, invitaciones, marcas, copias |
| `nucleo/` | Lo compartido: arranque, utilidades, almacén (`store`), paleta de comandos, rutas de páginas, impresión, menús |
| `solo-app/` | Solo la app de escritorio (ver `solo-app/LEEME.md`) |
| `plantillas/` | Solo `inyectar.js` y las ventanas compartidas que no son de una zona |

Fuera de las zonas: `entrada.js`, `main.js` (la cadena de importaciones), `puente.js`, `exponer-tests.js`, `idioma.js` y `pwa.js`.

## Añadir un archivo
1. Créalo en la carpeta de su zona (`js/<zona>/` o `css/<zona>/`).
2. Enlázalo: un `.css` o un núcleo clásico, en `index.html`; un módulo ES, en la cadena de `js/main.js` (importa al anterior y el siguiente lo importa a él).
3. Anótalo en `CSS_PRECARGA` / `JS_PRECARGA` de `sw.js` (el test `archivos-externos` lo exige).
4. Una vista o ventana nueva con HTML: `js/<zona>/plantilla-<nombre>.js`, su import y entrada en `js/plantillas/inyectar.js` y la etiqueta con `data-plantilla` en `index.html`.

El HTML de las vistas, del combate y de las ventanas ya no está en `index.html`: está en esas plantillas.
