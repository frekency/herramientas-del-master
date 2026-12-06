// Sexta tanda de tablas y erratas de las reglas del Manual del Jugador 2024 (módulo privado): ritmo de viaje, CA y puntos de golpe de objetos,
// títulos de párrafo rotos por el OCR («Dados percentiles a. veces…») y dados mal leídos. Textos del escaneado; sustancias de objetos de 5etools. Idempotente.
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const T = (cap, cab, filas) => `<table class="cmtab"><caption>${cap}</caption><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr>${f.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const reg = n => mod.reglas.find(r => r.n === n);
let hechas = 0;
const sub = (nombre, re, nuevo) => { const x = reg(nombre); if (!x) { console.log('no está', nombre); return; } if (typeof re === 'string' ? !x.d.includes(re) : !re.test(x.d)) return; x.d = x.d.replace(re, nuevo); hechas++; };

sub('Exploración', /<p>Distancia recorrida por\.\.\. Ritmo Minuto Hora Día Rápido 120 m 6 km 45 km Normal 90m 4,5 km 36 km Lento 60 m 3 km 27 km Cada ritmo/,
  T('Ritmo de viaje', ['Ritmo', 'Minuto', 'Hora', 'Día'], [['Rápido', '120 m', '6 km', '45 km'], ['Normal', '90 m', '4,5 km', '36 km'], ['Lento', '60 m', '3 km', '27 km']]) + '<p>Cada ritmo');
sub('Clase de armadura de objetos', /^<p>CA Sustancia CA Sustancia 11 Tela, papel, cuerda 19 Hierro, acero 13 Cristal, vidrio, hielo 21 Mithral 15 Madera 23 Adamantina 17 Piedra<\/p><p>/,
  T('Clase de armadura de objetos', ['CA', 'Sustancia'], [[11, 'Tela, papel, cuerda'], [13, 'Cristal, vidrio, hielo'], [15, 'Madera'], [17, 'Piedra'], [19, 'Hierro, acero'], [21, 'Mithral'], [23, 'Adamantina']]) + '<p>');
sub('Clase de armadura de objetos', /<b><i>Puntos de golpe de objetos\.<\/i><\/b> Tamaño Frágil Resistente Diminuto \(botella, cerradura\) 2 \(1d4\) 5\/\(2d4\) Pequeño \(cofre, laúd\) 3 \(1d6\) 10 \(3d6\) Mediano \(barril, candelabro\) 4 \(1d8\) 13 \(4d8\) Grande \(carreta, mesa de comedor\) 5 \(1d10\) 27 \(5d10\)<\/p>/,
  '</p>' + T('Puntos de golpe de objetos', ['Tamaño', 'Frágil', 'Resistente'], [['Diminuto (botella, cerradura)', '2 (1d4)', '5 (2d4)'], ['Pequeño (cofre, laúd)', '3 (1d6)', '10 (3d6)'], ['Mediano (barril, candelabro)', '4 (1d8)', '13 (4d8)'], ['Grande (carreta, mesa de comedor)', '5 (1d10)', '27 (5d10)']]));
sub('Dados', /<b><i>Dados percentiles a\.<\/i><\/b> veces/, '<b><i>Dados percentiles.</i></b> A veces');
sub('Dados', /<b><i>Porcentajes de probabilidad a\.<\/i><\/b> veces/, '<b><i>Porcentajes de probabilidad.</i></b> A veces');
sub('Dados', 'tirar 14100 consiste', 'tirar un d100 consiste');
sub('Dados', 'numeradas del O al 9', 'numeradas del 0 al 9');
for (const x of mod.reglas) x.d = x.d.replace(/<p><\/p>/g, '');
writeFileSync(ruta, JSON.stringify(mod));
console.log(hechas, 'sustituciones');
