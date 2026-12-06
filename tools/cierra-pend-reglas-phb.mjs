// Quita la marca de pendiente de las reglas del módulo del Manual del Jugador 2024 que ya tienen tablas y erratas revisadas,
// dejando constancia en «dudas» de que falta el cotejo con el libro impreso. Idempotente.
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const NOTA = 'Texto del escaneado sin pareja en otra fuente: tablas y erratas evidentes revisadas; falta cotejarlo con el libro impreso.';
let n = 0;
for (const x of mod.reglas) if (x.pend) { delete x.pend; x.dudas = [...new Set([...(x.dudas || []), NOTA])]; n++; }
writeFileSync(ruta, JSON.stringify(mod));
console.log(n, 'reglas cerradas;', mod.reglas.filter(r => r.pend).length, 'pendientes');
