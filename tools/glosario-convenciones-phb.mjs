// «Convenciones del glosario» del módulo del Manual del Jugador 2024: separa los apartados, corrige «[acción)» y rehace la tabla de abreviaciones
// (el OCR mezcló las dos columnas). Idempotente.
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const x = mod.reglas.find(r => r.n === 'Convenciones del glosario');
if (!x.d.includes('BC Bonificador por N Neutral')) { console.log('ya está hecho'); process.exit(0); }
const AB = [['BC', 'Bonificador por competencia'], ['C', 'Concentración'], ['CA', 'Clase de armadura'], ['Car', 'Carisma'], ['CB', 'Caótico bueno'], ['CD', 'Clase de dificultad'], ['CM', 'Caótico malvado'], ['CN', 'Caótico neutral'], ['Con', 'Constitución'], ['Des', 'Destreza'], ['DM', 'Dungeon Master'], ['Fue', 'Fuerza'], ['Int', 'Inteligencia'], ['LB', 'Legal bueno'], ['LM', 'Legal malvado'], ['LN', 'Legal neutral'], ['M', 'Componente material'], ['N', 'Neutral'], ['NB', 'Neutral bueno'], ['NM', 'Neutral malvado'], ['pc', 'Pieza(s) de cobre'], ['pe', 'Pieza(s) de electro'], ['Pg', 'Punto(s) de golpe'], ['PNJ', 'Personaje no jugador'], ['po', 'Pieza(s) de oro'], ['pp', 'Pieza(s) de plata'], ['ppt', 'Pieza(s) de platino'], ['PX', 'Punto(s) de experiencia'], ['R', 'Ritual'], ['S', 'Componente somático'], ['Sab', 'Sabiduría'], ['V', 'Componente verbal'], ['VD', 'Valor de desafío']];
const t = `<table class="cmtab"><caption>Abreviaciones</caption><thead><tr><th>Abreviación</th><th>Significado</th></tr></thead><tbody>${AB.map(a => `<tr><td>${a[0]}</td><td>${a[1]}</td></tr>`).join('')}</tbody></table>`;
let d = x.d.replace(/ BC Bonificador por N Neutral[\s\S]*$/, '</p>' + t).replace('[acción)', '[acción]');
for (const k of ['Etiquetas entre corchetes.', '“Tú”.', '“Consulta también”.', 'Ningún término obsoleto.', 'Abreviaciones.']) d = d.replace(' ' + k, '</p><p><b><i>' + k + '</i></b>');
d = d.replace('<p>El glosario utiliza las siguientes convenciones:</p><p><b><i>Etiquetas', '<p>El glosario utiliza las siguientes convenciones:</p><p><b><i>Etiquetas');
x.d = d;
writeFileSync(ruta, JSON.stringify(mod));
console.log('hecho');
