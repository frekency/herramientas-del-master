// Corrige las erratas evidentes del escaneado en las 48 introducciones de subclase del Manual del Jugador 2024 (módulo privado),
// da el mismo formato a todas (frase inicial en negrita cursiva, principios del paladín en lista) y quita la marca de pendiente.
// No traduce nada: solo repara palabras rotas por el OCR. Idempotente.
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const ERR = [
  [/inspiran alas nuevas/, 'inspiran a las nuevas'], [/convertir alas personas/, 'convertir a las personas'], [/traer la luz ala oscuridad\.”/, 'traer la luz a la oscuridad.'],
  [/maestría marcial ípica/, 'maestría marcial típica'], [/protección icional/, 'protección adicional'],
  [/ UN GUERRERO SE INTERPONE ENTRE UN ALIADO Y EL ATAQUE DE UN DRAGÓN NEGRO\./, ''],
  [/ \/ SUBCLASE DE <\/p><p>HECHICERÍA pracónica/, ''], [/ SUBCLASE DE GUERRERO DE LA SOMBRA/, ''],
  [/eincorporan/, 'e incorporan'], [/Ayuda alos perjudicados/, 'Ayuda a los perjudicados'],
  [/<p>unos pícaros usan/, '<p>Algunos pícaros usan'], [/en sus metidos/, 'en sus cometidos'], [/sus entos como/, 'sus talentos como'], [/también como omistas/, 'también como bromistas'],
];
let n = 0;
for (const r of mod.rasgos) {
  if (r.tipo !== 'Subclase') continue;
  let d = r.d, o = d;
  for (const [a, b] of ERR) d = d.replace(a, b);
  // principios del paladín: «Estos paladines comparten los siguientes principios: + A. + B. + C.»
  d = d.replace(/(<p>Estos paladines comparten los siguientes principios:) ((?:\+ [^+<]+)+)<\/p>/, (_, ini, lista) => ini + '</p><ul>' + lista.split(/ ?\+ /).filter(Boolean).map(x => `<li>${x.trim()}</li>`).join('') + '</ul>');
  // frase inicial en negrita cursiva
  if (/^<p>(?!<b>)/.test(d)) d = d.replace(/^<p>([^<]*?\.)(?= |<)/, '<p><b><i>$1</i></b>');
  if (r.n.startsWith('Ádivino')) r.n = r.n.replace('Ádivino', 'Adivino');
  if (d !== o) n++;
  r.d = d;
  if (r.pend) { delete r.pend; r.dudas = ['Introducción leída de un escaneado con OCR; erratas evidentes corregidas a mano: compárala con el libro.']; }
}
writeFileSync(ruta, JSON.stringify(mod));
console.log(n, 'subclases retocadas;', mod.rasgos.filter(r => r.pend).length, 'rasgos pendientes');
