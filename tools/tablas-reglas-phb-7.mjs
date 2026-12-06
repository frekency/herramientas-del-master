// Séptima tanda: entradas del glosario del módulo del Manual del Jugador 2024 con tablas aplastadas (consumo de agua y de alimentos, búsqueda)
// y restos de título. Cifras de 5etools (agua: 1/4 de galón = 1 l, 1, 4, 16, 64 galones = 4, 16, 64, 256 l). Idempotente.
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const T = (cap, cab, filas) => `<table class="cmtab"><caption>${cap}</caption><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr>${f.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const poner = (n, esperado, html) => { const x = mod.reglas.find(r => r.n === n); if (x && x.d.startsWith('<p>' + esperado)) { x.d = html; return 1; } return 0; };
let h = 0;
h += poner('Búsqueda', 'Habilidad Objeto de detección', T('Búsqueda', ['Habilidad', 'Objeto de detección'], [['Medicina', 'Dolencia o causa de la muerte de una criatura'], ['Percepción', 'Criatura u objeto ocultos'], ['Perspicacia', 'Estado mental de una criatura'], ['Supervivencia', 'Huellas o alimentos']]));
h += poner('Consumo de agua al día', 'Tamaño Agua', T('Consumo de agua al día', ['Tamaño', 'Agua'], [['Diminuto', '1 l'], ['Pequeño', '4 l'], ['Mediano', '4 l'], ['Grande', '16 l'], ['Enorme', '64 l'], ['Gargantuesco', '256 l']]));
h += poner('Consumo de alimentos al día', 'Tamaño Alimentos', T('Consumo de alimentos al día', ['Tamaño', 'Alimentos'], [['Diminuto', '125 g'], ['Pequeño', '0,5 kg'], ['Mediano', '0,5 kg'], ['Grande', '2 kg'], ['Enorme', '8 kg'], ['Gargantuesco', '32 kg']]));
const x = mod.reglas.find(r => r.n === 'Puntuación de característica'); if (x && x.d.startsWith('<p>Y MODIFICADOR ')) { x.d = '<p>' + x.d.slice('<p>Y MODIFICADOR '.length); h++; }
writeFileSync(ruta, JSON.stringify(mod));
console.log(h, 'entradas del glosario arregladas');
