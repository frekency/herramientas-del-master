# Formato de campaña (`hdm-campana`, versión 1)

Un archivo `.json` con una campaña entera: sus notas y su **módulo**, es decir, todo el contenido creado para ella (criaturas, objetos, conjuros, reglas, tablas…). Se exporta y se importa desde **Mesa del máster › Módulos** o desde **Campaña › Opciones › «Importar y exportar»** (solo el máster). En el escritorio también vale soltar el archivo sobre la ventana.

## Reglas generales

- **Se importa en la campaña abierta y solo añade.** Lo que ya existe con el mismo tipo y nombre se conserva tal cual. Si lo quieres aparte, crea antes una campaña nueva y ábrela.
- Antes de guardar nada se enseña qué entraría y los avisos. Si hay un error, **no se importa nada**.
- **Las referencias van por nombre** (o por el `id` que lleve el elemento dentro del archivo): `lugar`, `padre`, `dueno`, `pnj`, `encuentros`, `sesion`…
- **El contenido entra en el módulo de la campaña abierta**, que se crea si no existe. Solo se usa con esa campaña abierta; no toca «Mi contenido» ni «Mi bestiario».
- Al exportar sale el módulo entero y, de lo demás que tenga la cuenta, solo lo que la campaña usa.
- Los ids se ponen nuevos al importar. Los `id` del archivo solo sirven para enlazar dentro de él.
- El reloj del mundo solo entra si la campaña no tiene uno. Una sesión que estaba en curso entra como jugada.
- **El archivo exportado lleva los secretos del máster.** No se lo pases a los jugadores.
- Las fichas completas de los personajes no van dentro: solo su tarjeta (nombre, clase, CA, PG…). Cada ficha se exporta desde su hoja.

## Estructura

```jsonc
{
  "formato": "hdm-campana",   // obligatorio
  "version": 1,                // obligatorio
  "campana": { "nombre": "…", "tipo": "campana" },
  "reloj": { },
  "jugadores": [], "grupos": [], "encuentros": [],
  "criaturas": [], "objetos": [], "conjuros": [], "tablas": [], "reglas": [],          // el módulo de la campaña
  "clases": [], "rasgos": [], "especies": [], "dotes": [], "trasfondos": [],
  "sesiones": [], "diario": [], "pnj": [], "lugares": [], "tiendas": [], "misiones": [],
  "puzzles": [], "documentos": [], "notas": [], "eventos": []
}
```

Todas las secciones son opcionales.

### Notas (de `sesiones` a `eventos`)

```jsonc
{ "nombre": "Droop", "texto": "Notas del máster", "visibilidad": "dm", "img": "data:image/jpeg;base64,…",
  "campos": { "rol": "Goblin fugitivo", "lugar": "Phandalin", "estado": "vivo", "secreto": "…", "publico": "Lo que leen los jugadores",
              "relaciones": [ { "t": "amigo de", "con": "Euterpe", "p": true } ] } }
```

- `campos` son los mismos de cada tipo de nota en la aplicación.
- `relaciones`: `t` es el vínculo, `con` el nombre del otro y `p: true` si los jugadores pueden verla.
- **Cuidado con `visibilidad: "jugadores"`:** la nota entera viaja a los jugadores, incluido `secreto`. Para enseñar solo una parte, deja `"dm"` y rellena `publico`.
- **Un lugar con texto en `publico` ya lo conocen los jugadores**, aunque lleve `conocido: false`. Si es secreto, deja `publico` vacío.
- `lugares`: `mapa` es la imagen de su mapa; `anotaciones`, las del máster sobre él.

### Sesiones escritas a mano

Sin `campos`, con las mismas claves que en [FORMATO-SESION.md](FORMATO-SESION.md) y además `pnj` y `lugares` (nombres), `arco`, `objetivos` y `pendientes` (`{ "t": "…", "ok": false }`). Sin `fecha`, queda vacía.

### Eventos (hitos de La Crónica)

`campos`: `tipo` (`revelacion`, `descubrimiento`, `alianza`, `traicion`, `muerte`, `victoria`, `perdida`, `giro`), `sesion`, `escena`, `publico`, `notas` y `pub` (si está publicado).

### Encuentros

`{ "nombre": "…", "criaturas": [ { "nombre": "Guerrero goblin", "cantidad": 4, "faccion": "…", "color": "#5a8a3a", "notas": "…" } ] }`. El nombre se busca en las criaturas del archivo y en el bestiario; si no está, entra con 1 PG y avisa.

### Jugadores y grupos

- Jugador: `nombre, jugador, clase, especie, trasfondo, ca, pg, iniciativa, caracteristicas[6], salvaciones[6]`.
- Grupo: `nombre, tipo` (`jugadores`, `aliados`, `rivales`, `neutral`), `color, miembros[{ tipo: "jugador" | "pnj" | "criatura", nombre, cantidad }], texto, campos`.

### El contenido del módulo

Las mismas secciones que cualquier módulo del compendio. Van con la forma interna del compendio (`n` nombre, `k` categoría, `d` descripción…). Un objeto de categoría `libro` puede traer sus páginas escritas: `"pag": [ { "t": "Capítulo I", "x": "Texto…" } ]`. Al darlo a un personaje, las páginas pasan a su inventario.
