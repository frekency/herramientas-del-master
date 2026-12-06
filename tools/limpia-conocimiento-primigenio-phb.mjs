// «Conocimiento primigenio» (Bárbaro) del módulo del Manual del Jugador 2024 arrastra, tras su último párrafo, el encabezado y las cifras de la tabla
// «Rasgos de bárbaro» de la página (N.º de furias, Daño por furia, Maestría con armas). Aquí se cortan, en el rasgo y en la descripción de la clase.
// Solo toca rasgos y clases. Idempotente.
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
// encabezado de la tabla pegado al final del párrafo + párrafo suelto de cifras («2 +2 7) 2 +2 3 +2 …»)
const RESTO = /[  ]+N\. de Daño por Maestría furias furia con armas(<\/p>)(?:<p>[\d+)( ]+<\/p>)?/g;
let n = 0;
for (const k of ['rasgos', 'clases']) for (const x of mod[k]) {
  if (typeof x.d !== 'string') continue;
  const d = x.d.replace(RESTO, '$1');
  if (d !== x.d) { x.d = d; n++; }
}
writeFileSync(ruta, JSON.stringify(mod));
console.log(n, 'entradas limpiadas');
