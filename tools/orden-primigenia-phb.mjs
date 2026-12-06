// Varios rasgos y las clases del módulo del Manual del Jugador 2024 arrastran la tabla de espacios de conjuro de la página, leída por OCR como dos párrafos sueltos
// («—Espacios de conjuro por cada nivel de conjuro— Conjuros…» y una fila de cifras con «== ———»). Pasa en Orden primigenia, Hechicería innata y Castigo de paladín. Aquí se cortan. Idempotente.
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const RESTO = /<p>—Espacios de conjuro por cada nivel[^<]*<\/p><p>[^<]*<\/p>/g;
let n = 0;
for (const k of ['rasgos', 'clases']) for (const x of mod[k]) if (RESTO.test(x.d || '')) { RESTO.lastIndex = 0; x.d = x.d.replace(RESTO, ''); n++; }
RESTO.lastIndex = 0;
if (n) writeFileSync(ruta, JSON.stringify(mod));
console.log('Restos de tabla quitados en', n, 'entradas');
