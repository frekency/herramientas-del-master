# Formato de sesión (`hdm-sesion`, versión 1)

Un archivo `.json` con una sesión completa: la sesión con sus escenas, los PNJ, lugares, tiendas, misiones, puzzles, documentos y notas que usa, y los encuentros con criaturas y eventos. Se importa desde **Campaña › Sesiones › «+ Nueva sesión» › «Importar sesión desde un archivo»** (archivo o texto pegado). El botón «Descargar plantilla» de ese diálogo baja un ejemplo completo.

**Con Claude:** en el mismo diálogo, escribe tu resumen en «1. Tu resumen» y pulsa «Copiar prompt para Claude»; pégalo en Claude y pega su respuesta en «2. La sesión organizada» (vale con las vallas de código y las frases que añada alrededor). El prompt lo genera la propia herramienta (`SesionIO.prompt`) con las reglas y este mismo formato.

## Reglas generales

- **Solo añade.** La sesión entra siempre como una sesión nueva (si ya había otra con ese nombre, avisa y crea otra). Un PNJ, lugar, tienda… con el **mismo tipo y nombre** que uno que ya tienes **se conserva tal cual** y no se duplica; lo mismo con un encuentro del mismo nombre.
- **Los enlaces son por nombre**, como en el resto de la campaña: `[[Nombre]]` en los textos, y los campos `lugar`, `pnj`, `dueno`, `encargo`… escriben el nombre exacto del elemento. Las escenas piden el nombre de un encuentro en `encuentros`.
- **Los ids no se escriben**: los pone la aplicación (si el archivo trae `id`, se ignora).
- Los textos admiten Markdown mínimo (títulos `#`, listas, citas, `**negrita**`, `*cursiva*`).
- Si algo falla (JSON roto, falta `nombre`, un encuentro sin criaturas…) **no se importa nada** y se explica qué y dónde. Lo dudoso pero no grave (una clave que no existe, un lugar que no se encuentra, un estado raro) se importa y se avisa.

## Estructura

```jsonc
{
  "formato": "hdm-sesion",          // obligatorio, tal cual
  "version": 1,                      // obligatorio
  "sesion": { … },                   // obligatorio
  "encuentros": [ … ],               // opcional
  "pnj": [ … ], "lugares": [ … ], "tiendas": [ … ],
  "misiones": [ … ], "puzzles": [ … ], "documentos": [ … ], "notas": [ … ]   // todas opcionales
}
```

### `sesion`

| Clave | Qué es |
|---|---|
| `nombre` | Nombre (si falta, «Sesión N»). |
| `fecha` | `AAAA-MM-DD` (si falta o es inválida, hoy). Es la fecha de la mesa (cuándo se juega). |
| `hora` | Opcional. Hora a la que se juega, `HH:MM` en 24 horas, en la zona horaria de quien importa. |
| `fechaMundo` | Opcional. Fecha **dentro del juego** al empezar la sesión, en el calendario de Harptos (abajo). La Crónica coloca la sesión en su línea del tiempo con ella. Si falta, se rellena sola con el reloj de la campaña al iniciar la sesión. |
| `fechaMundoFin` | Opcional. Fecha dentro del juego al terminar (misma forma). Si falta, se rellena al finalizarla. El fin de la última sesión jugada y publicada marca hasta dónde ha llegado el grupo en la Crónica. |
| `estado` | `planeada` (por defecto), `jugada` o `cancelada`. No se puede importar «en curso». |
| `plan` | El cuerpo de la sesión (solo máster), Markdown con `[[enlaces]]`. |
| `introduccion` | Lo que lees a los jugadores al empezar. No se publica. |
| `resumen` | Resumen del máster (útil si importas una ya jugada). |
| `resumenJugadores` | Resumen que ven los jugadores. |
| `encuentros` | Lista de **nombres** de encuentros (del archivo o de los que ya tienes). |
| `escenas` | Lista de escenas (abajo). |

#### Fecha del mundo (`fechaMundo`, `fechaMundoFin`)

Dos formas, en el calendario de Harptos:

- **Día de un mes:** `{ "a": 1492, "m": 5, "d": 2 }` → 2 de Mirtul de 1492 DR. `a` es el año DR (de -9999 a 9999), `m` el mes (1 a 12) y `d` el día (1 a 30).
- **Fiesta:** `{ "a": 1492, "f": "midsummer" }` → Pleno Verano de 1492 DR. `f` es la clave de la fiesta: `midwinter`, `greengrass`, `midsummer`, `shieldmeet` (solo en años bisiestos), `highharvest` o `moon`.

Una fecha con forma no válida (sin año, mes 13, día 31…) se ignora con un aviso; el resto de la sesión se importa igual. Escribe las claves de fiesta tal cual: una clave que no existe, o el Escudo-encuentro en un año no bisiesto, también da un aviso y la sesión se importa sin esa fecha.

### Escena

| Clave | Qué es |
|---|---|
| `titulo` | Título de la escena. |
| `tipo` | `exploracion`, `social`, `combate`, `misterio`, `descanso` u `otra` (o vacío). |
| `lugar`, `pnj` | Nombre de un Lugar / PNJ. |
| `textoJugadores` | Lo que cuentas al empezar la escena (no se publica). |
| `plan` | Plan de la escena (solo máster). |
| `resumenJugadores` | Resumen para los jugadores. |
| `mostrarResumen` | `true` para enseñarlo a los jugadores. |
| `hecha` | `true` si ya está hecha. |
| `encuentros` | Nombres de encuentros de esa escena. |

### Encuentro

```json
{
  "nombre": "Emboscada goblin",
  "criaturas": [
    { "nombre": "Goblin", "cantidad": 4, "faccion": "Goblins", "color": "#5a8a3a" },
    { "nombre": "Hobgoblin", "pg": 15, "ca": 17, "iniciativa": 1, "notas": "El jefe" }
  ],
  "eventos": [
    { "n": "Llegan refuerzos", "cuando": { "tipo": "ronda", "ronda": 3, "cada": 0 },
      "aviso": { "texto": "Dos goblins más", "mesa": false },
      "refuerzos": [ { "name": "Goblin", "cant": 2 } ], "nota": "Solo si va bien" }
  ]
}
```

- `criaturas[].nombre`: si está en tu bestiario (en español o en inglés) toma de él su ficha, PG, CA e iniciativa; `pg`, `ca` e `iniciativa` los sustituyen. Si no está, entra sin ficha y con 1 PG si no pones `pg` (avisa).
- `cantidad` de 1 a 40: con más de una, se numeran («Goblin 1», «Goblin 2»…). `faccion` (por defecto «Enemigos»), `color` (`#rrggbb`, por defecto rojo), `notas` (hasta 300 caracteres).
- `eventos`: mismo formato que los eventos del planificador de encuentros. `cuando.tipo` es `ronda` (`ronda`, `cada`), `tiempo` (`seg`) o `manual`. En `refuerzos`, `name` + `cant` (y opcionalmente `hp`, `ac`, `ib`, `fname`, `fcolor`, `notes`); si `name` está en el bestiario se rellena solo.

### Elementos de apoyo (`pnj`, `lugares`, `tiendas`, `misiones`, `puzzles`, `documentos`, `notas`)

Cada uno: `nombre` (obligatorio), `texto` (Markdown), `visibilidad` (`dm` por defecto, `jugadores` o `enlace`), `campos` y, opcionalmente, imágenes como data URL (`img`; `mapa` en lugares; `tok` en PNJ): `"data:image/png|jpeg|webp;base64,…"`.

`campos` según el tipo (las claves que no existan se ignoran con un aviso):

| Sección | `campos` |
|---|---|
| `pnj` | `rol`, `lugar`, `actitud` (Aliado, Amistoso, Neutral, Receloso, Hostil), `aspecto`, `quiere`, `secreto`, `criatura` (nombre de una criatura del bestiario), `equipo`, `eventos` (lista `{t, ok}`), `publico` (lo que ven los jugadores), `stats` (`ca`, `pg`, `bi`, `vel`, `ab`: seis números, `ataques`, `notas`), `ref`, `inventario` (lista `{n, p, c}`), `acompana` (`true`/`false`) |
| `lugares` | `clase`, `padre` (nombre del lugar que lo contiene), `pines` (lista `{x, y, l}` en % sobre el mapa), `publico`, `vermapa`, `combate` |
| `tiendas` | `dueno`, `lugar`, `oro`, `descuento`, `mision`, `inventario` (lista `{n, p, c}`), `publico`, `verinv` |
| `misiones` | `estado` (`pendiente`, `activa`, `completada`, `fallida`), `encargo` (nombre de un PNJ), `recompensa`, `objetivos` (lista `{t, ok}`), `publico`, `verobj` |
| `puzzles` | `estado` (`pendiente`, `en juego`, `resuelto`, `fallido`), `clase`, `lugar`, `reglas`, `solucion`, `fallo`, `recompensa`, `pistas` (lista `{t, ok}`), `respuesta`, `jugable`, `publico` |
| `documentos` | `doc` (tipo: carta, cartel, pista…) |
| `notas` | — |

## Ejemplo mínimo

```json
{
  "formato": "hdm-sesion",
  "version": 1,
  "sesion": { "nombre": "Sesión 1", "fecha": "2026-12-12", "fechaMundo": { "a": 1492, "m": 5, "d": 2 }, "plan": "Los héroes llegan a [[Puerto Gris]]." }
}
```
