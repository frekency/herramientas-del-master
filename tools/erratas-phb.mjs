// Erratas sueltas del escaneado (palabras cortadas o pegadas) halladas comparando el vocabulario del módulo del Manual del Jugador 2024
// con el texto de otras fuentes en español. Cada corrección se ha comprobado a mano en su contexto. Idempotente.
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
let s = readFileSync(ruta, 'utf8');
const R = [
  ['la edad nece: para', 'la edad necesaria para'], ['respeto por suira', 'respeto por su ira'], ['Mientras recori bares. y antros', 'Mientras recorrías bares y antros'],
  ['tener ciert: cualidades', 'tener ciertas cualidades'], ['el dañoo quizá', 'el daño o quizá'], ['Si la fálla,', 'Si la falla,'], ['este especto majestuoso', 'este aspecto majestuoso'],
  ['Lapiel de un oso', 'La piel de un oso'], ['Unatablilla', 'Una tablilla'], ['Desafiar a la miserte', 'Desafiar a la muerte'], ['el truco ilu: n menor', 'el truco ilusión menor'],
  ['Silos puntos de golpe', 'Si los puntos de golpe'], ['en lugar de 2 atu CA', 'en lugar de 2 a tu CA'],
];
let n = 0;
for (const [a, b] of R) { const k = s.split(a).length - 1; if (k) { s = s.split(a).join(b); n += k; } else console.log('no encontrada:', a); }
JSON.parse(s); writeFileSync(ruta, s);
console.log(n, 'erratas corregidas');
