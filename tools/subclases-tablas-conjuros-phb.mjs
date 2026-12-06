// Tablas de lanzamiento de conjuros del caballero arcano y del embaucador arcano (módulo privado del Manual del Jugador 2024): el escaneado dejó
// los números sueltos. Cifras de 5etools (XPHB). Además quita dos restos sueltos de página en «Explorador hábil» y «Reagrupar». Idempotente.
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const t5 = f => JSON.parse(readFileSync(new URL('../datos/privado/5etools/class-' + f + '.json', import.meta.url), 'utf8'));
const tabla = (cap, f, sub, cls) => {
  const g = t5(f).subclass.find(x => x.name === sub && x.source === 'XPHB').subclassTableGroups;
  const prep = g[0].rows, sl = g[1].rowsSpellProgression, v = x => x ? x : '—';
  const filas = prep.map((r, i) => [i + 1, v(r[0]), ...sl[i].map(v)]).slice(2).map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('');
  return `<table class="cmtab"><caption>${cap}</caption><thead><tr><th>Nivel de ${cls}</th><th>Conjuros preparados</th><th>Espacios de nivel 1</th><th>Nivel 2</th><th>Nivel 3</th><th>Nivel 4</th></tr></thead><tbody>${filas}</tbody></table>`;
};
const quitaTabla = d => d.replace(/<table class="cmtab"><caption>Lanzamiento[\s\S]*$/, '');
let n = 0;
for (const x of mod.rasgos) {
  const o = x.d;
  if (/^Lanzamiento de conjuros \(Pícaro: Embaucador/.test(x.n)) x.d = quitaTabla(x.d.replace(/<p>—Espacios de conjuro por cada[\s\S]*$/, '')) + tabla('Lanzamiento de conjuros del embaucador arcano', 'rogue', 'Arcane Trickster', 'pícaro');
  if (/^Lanzamiento de conjuros \(Guerrero: Caballero/.test(x.n)) x.d = quitaTabla(x.d) + tabla('Lanzamiento de conjuros del caballero arcano', 'fighter', 'Eldritch Knight', 'guerrero');
  if (/^Explorador hábil/.test(x.n)) x.d = x.d.replace(/ 104<\/p><p>—Espacios[^<]*<\/p>$/, '</p>');
  if (/^Reagrupar \(Guerrero\)/.test(x.n)) x.d = x.d.replace(/<p>a\] Y = = =<\/p><p>O\) ob NY[^<]*<\/p>$/, '');
  if (x.d !== o) n++;
}
writeFileSync(ruta, JSON.stringify(mod));
console.log(n, 'rasgos arreglados');
