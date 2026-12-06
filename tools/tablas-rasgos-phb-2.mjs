// Segunda tanda de tablas de rasgos del Manual del Jugador 2024 (módulo privado): formas de bestia, protección de la naturaleza,
// dados de energía psiónica (guerrero psiónico y rebanaalmas) y crear espacios de conjuro. Cifras de 5etools (XPHB). Idempotente.
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const T = (cap, cab, filas) => `<table class="cmtab"><caption>${cap}</caption><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr>${f.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const find = (cls, base, sub) => mod.rasgos.find(r => r.cls === cls && r.base === base && (sub == null || r.sub === sub));
let n = 0;
const poner = (r, fn) => { if (!r) { console.log('no encuentro el rasgo'); return; } if (/<table/.test(r.d)) return; const t = fn(r.d); if (t !== r.d) { r.d = t; n++; } else console.log('sin cambios en', r.n); };
const dados = (nivel, tit) => T(tit, [`Nivel de ${nivel}`, 'Tamaño del dado', 'Cantidad'], [[3, 'd6', 4], [5, 'd8', 6], [9, 'd8', 8], [11, 'd10', 8], [13, 'd10', 10], [17, 'd12', 12]]);
poner(find('Guerrero', 'Poder psiónico', 'Guerrero psiónico'), d => d.replace(/\s*DADOS DE ENERGÍA DEL [A-ZÁÉÍÓÚÑ ]+<\/p><p>Nivel de \w+ Tamaño del dado Cantidad<\/p><p>[\s\S]*?\s*(?=Cualquier rasgo de esta subclase)/, '</p>' + dados('guerrero', 'Dados de energía del guerrero psiónico') + '<p>'));
poner(find('Pícaro', 'Poder psiónico', 'Rebanaalmas'), d => d.replace(/\s*DADOS DE ENERGÍA DEL [A-ZÁÉÍÓÚÑ ]+<\/p><p>Nivel de [^<]+ Tamaño del dado Cantidad<\/p><p>[\s\S]*?\s*(?=Cualquier rasgo de esta subclase)/, '</p>' + dados('pícaro', 'Dados de energía del rebanaalmas') + '<p>'));
poner(find('Druida', 'Protección de la naturaleza', 'Círculo de la tierra'), d => d.replace(/\s*PROTECCIÓN DE LA NATURALEZA Tipo de terreno[\s\S]*?Veneno<\/p>$/, '</p>' + T('Protección de la naturaleza', ['Tipo de terreno', 'Resistencia'], [['Árido', 'Fuego'], ['Polar', 'Frío'], ['Templado', 'Relámpago'], ['Tropical', 'Veneno']])));
poner(find('Hechicero', 'Fuente de magia'), d => d.replace('<p>Cualquier espacio creado', T('Crear espacios de conjuro', ['Nivel del espacio de conjuro', 'Coste en puntos de hechicería', 'Nivel mínimo de hechicero'], [[1, 2, 2], [2, 3, 3], [3, 5, 5], [4, 6, 7], [5, 7, 9]]) + '<p>Cualquier espacio creado'));
poner(find('Druida', 'Forma salvaje'), d => d.replace(/(<p>Cuando alcances determinados niveles de druida, la cantidad de formas[\s\S]*?<\/p>)/, '$1' + T('Formas de bestia', ['Nivel de druida', 'Formas conocidas', 'VD máximo', 'Velocidad volando'], [[2, 4, '1/4', 'No'], [4, 6, '1/2', 'No'], [8, 8, 1, 'Sí']])));
writeFileSync(ruta, JSON.stringify(mod));
console.log(n, 'rasgos con tabla nueva');
