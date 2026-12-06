// En el módulo del Manual del Jugador 2024 faltan dos rasgos de la tabla del Druida: «Druídico» (nivel 1) y «Don épico» (nivel 19); sin ellos la hoja los muestra vacíos.
// Se añaden con el texto del libro (cotejado con 5etools, traducido): el resto de clases ya tienen su «Don épico». Idempotente.
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const dudas = ['traducido del texto en inglés (5etools, XPHB): compruébalo con el libro'];
const nuevos = [
  { n: 'Druídico (Druida)', base: 'Druídico', cls: 'Druida', sub: '', nv: 1, tipo: 'Rasgo de clase', pg: '80',
    d: '<p>Conoces el druídico, el idioma secreto de los druidas. Mientras aprendías esta lengua ancestral, también descubriste la magia de comunicarte con los animales: siempre tienes preparado el conjuro hablar con animales.</p><p>Puedes usar el druídico para dejar mensajes ocultos. Tú y quienes conozcan el druídico detectáis automáticamente esos mensajes. Los demás perciben que hay un mensaje con una prueba de Inteligencia (Investigación) con éxito CD 15, pero no pueden descifrarlo sin magia.</p>', dudas },
  { n: 'Don épico (Druida)', base: 'Don épico', cls: 'Druida', sub: '', nv: 19, tipo: 'Rasgo de clase', pg: '81',
    d: '<p>Obtienes una dote de don épico (consulta el capítulo 5) u otra dote de tu elección para la que cumplas las condiciones. Se recomienda Don del viaje dimensional.</p>', dudas }
];
let n = 0;
for (const x of nuevos) if (!mod.rasgos.some(r => r.cls === x.cls && r.base === x.base)) { mod.rasgos.push(x); n++; }
if (n) writeFileSync(ruta, JSON.stringify(mod));
console.log('Rasgos del druida añadidos:', n);
