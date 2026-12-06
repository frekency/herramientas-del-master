// Tercera tanda de tablas aplastadas de las reglas del Manual del Jugador 2024 (módulo privado): resumen de clases, trasfondos por característica,
// idiomas, conjunto estándar, rasgos de personalidad por alineamiento, puntos de golpe, equipo inicial a niveles superiores, preparación de conjuros,
// escuelas de magia y tamaño de criaturas. Los textos son los del escaneado en español; las cifras que el OCR estropeó se toman de 5etools (XPHB).
import { readFileSync, writeFileSync } from 'node:fs';
const RAIZ = new URL('../', import.meta.url);
const ruta = process.argv[2] || new URL('datos/privado/libros/manual-del-jugador-2024.json', RAIZ).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const T = (cap, cab, filas) => `<table class="cmtab"><caption>${cap}</caption><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr>${f.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const EN = (cap, cab, filas) => '</p>' + T(cap, cab, filas) + '<p>';
let hechas = 0;
const sub = (nombre, re, nuevo) => { const x = mod.reglas.find(r => r.n === nombre); if (!x) { console.log('no está', nombre); return; } if (!re.test(x.d)) { return; } x.d = x.d.replace(re, nuevo); hechas++; };

// Paso 1
sub('Paso 1: elegir una clase', /<p>Característica Clase Preferencia principal Complejidad [\s\S]*?(?=Un GRUPO EQUILIBRADO)/,
  T('Resumen de las clases', ['Clase', 'Preferencia', 'Característica principal', 'Complejidad'], [
    ['Bárbaro', 'Batalla', 'Fuerza', 'Media'], ['Bardo', 'Actuación', 'Carisma', 'Alta'], ['Brujo', 'Ocultismo', 'Carisma', 'Alta'], ['Clérigo', 'Dioses', 'Sabiduría', 'Media'],
    ['Druida', 'Naturaleza', 'Sabiduría', 'Alta'], ['Explorador', 'Supervivencia', 'Destreza y Sabiduría', 'Media'], ['Guerrero', 'Armas', 'Fuerza o Destreza', 'Baja'],
    ['Hechicero', 'Poderes', 'Carisma', 'Alta'], ['Mago', 'Libros de conjuros', 'Inteligencia', 'Media'], ['Monje', 'Combate sin armas', 'Destreza y Sabiduría', 'Alta'],
    ['Paladín', 'Defensa', 'Fuerza y Carisma', 'Media'], ['Pícaro', 'Sigilo', 'Destreza', 'Baja']]) + '<p>');
// Paso 2
sub('Paso 2: definir el origen', /\s*PUNTUACIONES DE CARACTERÍSTICA Y TRASFONDOS<\/p><p>Característica Trasfondos Fuerza ([\s\S]*?) Destreza ([\s\S]*?) Constitución ([\s\S]*?) Inteligencia ([\s\S]*?) Sabiduría ([\s\S]*?) Carisma ([\s\S]*?) Anota tu dote\./,
  (_, ...g) => EN('Puntuaciones de característica y trasfondos', ['Característica', 'Trasfondos'], ['Fuerza', 'Destreza', 'Constitución', 'Inteligencia', 'Sabiduría', 'Carisma'].map((c, i) => [c, g[i].replace(/[”"“]/g, '').trim()])) + '<b><i>Anota tu dote.</i></b>');
sub('Paso 2: definir el origen', /<h4>Idiomas estándar<\/h4><p>1d12 Idioma Origen[\s\S]*?Orco Orcos<\/p>/,
  '<h4>Idiomas estándar</h4>' + T('Idiomas estándar', ['1d12', 'Idioma', 'Origen'], [['—', 'Común', 'Sigil'], ['1', 'Dracónico', 'Dragones'], ['2–3', 'Elfo', 'Elfos'], ['4–5', 'Enano', 'Enanos'], ['6', 'Gigante', 'Gigantes'], ['7', 'Gnomo', 'Gnomos'], ['8', 'Goblin', 'Trasgos'], ['9', 'Lenguaje de signos común', 'Sigil'], ['10–11', 'Mediano', 'Medianos'], ['12', 'Orco', 'Orcos']]));
sub('Paso 2: definir el origen', /<p>Idioma Origen Abisal Demonios del Abismo[\s\S]*?Silvano Los Parajes Feéricos /,
  T('Idiomas inusuales', ['Idioma', 'Origen'], [['Abisal', 'Demonios del Abismo'], ['Celestial', 'Celestiales'], ['Druídico', 'Círculos druídicos'], ['Habla de las profundidades', 'Aberraciones'], ['Infernal', 'Diablos de los Nueve Infiernos'], ['Infracomún', 'La Infraoscuridad'], ['Jerga de ladrones', 'Diversos gremios criminales'], ['Primordial*', 'Elementales'], ['Silvano', 'Los Parajes Feéricos']]) + '<p>');
// Paso 3: conjunto estándar (cifras de 5etools)
sub('Paso 3: determinar las puntuaciones de característica', /<p>Clase Fue Des Con Int Sab Car Bárbaro[\s\S]*?Pícaro 12 15 13 14 10 3 /,
  T('Conjunto estándar por clase', ['Clase', 'Fue', 'Des', 'Con', 'Int', 'Sab', 'Car'], [['Bárbaro', 15, 13, 14, 10, 12, 8], ['Bardo', 8, 14, 12, 13, 10, 15], ['Brujo', 8, 14, 13, 12, 10, 15], ['Clérigo', 14, 8, 13, 10, 15, 12], ['Druida', 8, 12, 14, 13, 15, 10], ['Explorador', 12, 15, 13, 8, 14, 10], ['Guerrero', 15, 14, 13, 8, 10, 12], ['Hechicero', 10, 13, 14, 8, 12, 15], ['Mago', 8, 12, 13, 15, 14, 10], ['Monje', 12, 15, 13, 10, 14, 8], ['Paladín', 15, 10, 13, 8, 12, 14], ['Pícaro', 12, 15, 13, 14, 10, 8]]) + '<p>');
// Paso 4
sub('Paso 4: elegir un alineamiento', /\s*RASGOS DE PERSONALIDAD POR ALINEAMIENTO Alineamiento 1d4 Rasgo asociado[\s\S]*?Pragmático<\/p>/,
  '</p>' + T('Rasgos de personalidad por alineamiento', ['Alineamiento', '1d4', 'Rasgo asociado'], [
    ['Caótico', 1, 'Engreído'], ['', 2, 'Impulsivo'], ['', 3, 'Rebelde'], ['', 4, 'Egocéntrico'], ['Bueno', 1, 'Compasivo'], ['', 2, 'Servicial'], ['', 3, 'Honesto'], ['', 4, 'Amable'],
    ['Malvado', 1, 'Deshonesto'], ['', 2, 'Vengativo'], ['', 3, 'Cruel'], ['', 4, 'Avaro'], ['Legal', 1, 'Cooperativo'], ['', 2, 'Leal'], ['', 3, 'Crítico'], ['', 4, 'Metódico'],
    ['Neutral', 1, 'Egoísta'], ['', 2, 'Indiferente'], ['', 3, 'Lacónico'], ['', 4, 'Pragmático']]));
// Puntos de golpe
const FILAS_PG = n => [['Bárbaro', n[0]], ['Explorador, guerrero o paladín', n[1]], ['Bardo, brujo, clérigo, druida, monje o pícaro', n[2]], ['Hechicero o mago', n[3]]].map(([c, v]) => [c, `${v} + modificador por Con`]);
sub('Paso 5: completar los detalles', /\s*PUNTOS DE GOLPE EN EL NIVEL 1 POR CLASE Clase Puntos de golpe máximos[\s\S]*?Hechicero o mago 6 \+ modificador por Con /, EN('Puntos de golpe en el nivel 1 por clase', ['Clase', 'Puntos de golpe máximos'], FILAS_PG([12, 10, 8, 6])));
sub('Subir de nivel', /\s*PUNTOS DE GOLPE ESTABLECIDOS POR CLASE Clase Puntos de golpe por nivel[\s\S]*?Hechicero o mago 4 \+ modificador por Con /, EN('Puntos de golpe establecidos por clase', ['Clase', 'Puntos de golpe por nivel'], FILAS_PG([7, 6, 5, 4])));
// Equipo inicial a niveles superiores
sub('Escalones del juego', /\s*EQUIPO INICIAL A NIVELES SUPERIORES<\/p><p>Nivel inicial Equipo y dinero<\/p><p>2-4[\s\S]*?equipo inicial normal<\/p>/,
  '</p>' + T('Equipo inicial a niveles superiores', ['Nivel inicial', 'Equipo y dinero', 'Objetos mágicos'], [['2–4', 'Equipo inicial normal', '1 común'], ['5–10', '500 po más 1d10 × 25 po más equipo inicial normal', '1 común y 1 infrecuente'], ['11–16', '5 000 po más 1d10 × 250 po más equipo inicial normal', '2 comunes, 3 infrecuentes y 1 raro'], ['17–20', '20 000 po más 1d10 × 250 po más equipo inicial normal', '2 comunes, 4 infrecuentes, 3 raros y 1 muy raro']]));
sub('Equipo inicial', /<\/p><p>Objetos mágicos 1 común[\s\S]*?1 muy raro<\/p>/, '</p>');
// Preparación de conjuros
sub('Preparar conjuros', /<p>Cantidad Clase ¿Cuándo cambia\? de conjuros Bardo[\s\S]*?Paladín Al finalizar un descanso largo Uno /,
  T('Preparación de conjuros según clase', ['Clase', '¿Cuándo cambia?', 'Cantidad de conjuros'], [['Bardo', 'Al subir de nivel', 'Uno'], ['Brujo', 'Al subir de nivel', 'Uno'], ['Clérigo', 'Al finalizar un descanso largo', 'Cualquiera'], ['Druida', 'Al finalizar un descanso largo', 'Cualquiera'], ['Explorador', 'Al finalizar un descanso largo', 'Uno'], ['Hechicero', 'Al subir de nivel', 'Uno'], ['Mago', 'Al finalizar un descanso largo', 'Cualquiera'], ['Paladín', 'Al finalizar un descanso largo', 'Uno']]) + '<p>');
// Escuelas
sub('Lanzar conjuros', /\s*ESCUELAS MÁGICAS<\/p><p>Escuela Efectos típicos Abjuración[\s\S]*?Transforma criaturas u objetos\.<\/p>/,
  '</p>' + T('Escuelas mágicas', ['Escuela', 'Efectos típicos'], [['Abjuración', 'Impide o deshace efectos dañinos.'], ['Adivinación', 'Revela información.'], ['Conjuración', 'Transporta criaturas u objetos.'], ['Encantamiento', 'Influye en las mentes.'], ['Evocación', 'Canaliza la energía para crear efectos a menudo destructivos.'], ['Ilusionismo', 'Engaña a la mente o los sentidos.'], ['Nigromancia', 'Manipula la vida y la muerte.'], ['Transmutación', 'Transforma criaturas u objetos.']]));
// Tamaño y espacio
sub('Combate', /\s*TAMAÑO Y ESPACIO DE LAS CRIATURAS Tamaño Espacio \(metros\) Espacio \(casillas\)[\s\S]*?16 casillas \(4 por 4\) /,
  EN('Tamaño y espacio de las criaturas', ['Tamaño', 'Espacio (metros)', 'Espacio (casillas)'], [['Diminuto', '0,75 por 0,75 m', '4 por casilla'], ['Pequeño', '1,5 por 1,5 m', '1 casilla'], ['Mediano', '1,5 por 1,5 m', '1 casilla'], ['Grande', '3 por 3 m', '4 casillas (2 por 2)'], ['Enorme', '4,5 por 4,5 m', '9 casillas (3 por 3)'], ['Gargantuesco', '6 por 6 m', '16 casillas (4 por 4)']]));
for (const x of mod.reglas) if (/<p><\/p>/.test(x.d)) x.d = x.d.replace(/<p><\/p>/g, '');
writeFileSync(ruta, JSON.stringify(mod));
console.log(hechas, 'sustituciones');
