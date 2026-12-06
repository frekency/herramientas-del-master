// Arregla el arranque de la descripción de las 12 clases del Manual del Jugador 2024 (módulo privado): el OCR perdió la primera frase
// (capitular suelta, versalitas, restos de la ficha). Se reconstruye a partir del texto inglés de 5etools (XPHB); revisar la redacción.
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const INI = {
  Bárbaro: ['Los bárbaros son poderosos combatientes', 'que se alimentan de las fuerzas'],
  Bardo: ['Los bardos, que invocan la magia mediante', 'la música, la danza y la poesía'],
  Brujo: ['Los brujos rastrean el conocimiento que', 'yace escondido'],
  Clérigo: ['Los clérigos extraen poder de los reinos', 'de los dioses y lo emplean'],
  Druida: ['Los druidas pertenecen a antiguas órdenes', 'que recurren a las fuerzas de la naturaleza'],
  Explorador: ['Lejos del bullicio de las ciudades, entre los', 'bosques que carecen de sendero'],
  Guerrero: ['Los guerreros dominan numerosos campos', 'de batalla. Caballeros'],
  Hechicero: ['Los hechiceros emplean una magia innata', 'que está grabada en su ser'],
  Mago: ['Los magos se definen por su estudio', 'exhaustivo de los mecanismos'],
  Monje: ['Los monjes siguen un entrenamiento marcial', 'riguroso y una férrea disciplina'],
  Paladín: ['Los paladines están unidos por sus', 'juramentos, que les llevan'],
  Pícaro: ['Los pícaros se apoyan en la astucia, el sigilo', 'y a explotar las debilidades'],
};
let n = 0;
for (const c of mod.clases) {
  const [ini, desde] = INI[c.n] || []; if (!ini) continue;
  const i = c.d.indexOf(desde), fin = c.d.indexOf('<h3>');
  if (i < 0 || (fin >= 0 && i > fin)) { console.log('no encuentro el arranque de', c.n); continue; }
  if (c.d.startsWith('<p>' + ini)) continue;
  c.d = '<p>' + ini + ' ' + c.d.slice(i); n++;
  c.dudas = (c.dudas || []).filter(d => !/OCR: compruébala/.test(d));
  c.dudas.push('La primera frase de la descripción estaba rota en el escaneado y se ha reconstruido a partir del inglés de 5etools: revisa la redacción.');
}
writeFileSync(ruta, JSON.stringify(mod));
console.log(n, 'clases con el arranque arreglado');
