// Coteja los números de las reglas del módulo del Manual del Jugador (glosario y capítulos) con las del glosario/libro de 5etools (XPHB).
// Empareja por parecido de cifras; solo se miran las entradas que llevan cifras. Imprime lo que no coincide.
import { readFileSync } from 'node:fs';
import { plano, nums } from './cotejo-numeros-5etools.mjs';
const R = f => JSON.parse(readFileSync(new URL('../datos/privado/' + f, import.meta.url), 'utf8'));
const quita = s => s.replace(/\{@[a-z]+ ([^|}]*)[^}]*\}/g, '$1').replace(/\{@[^}]*\}/g, '');
const m = R('libros/manual-del-jugador-2024.json');
const en = R('5etools/variantrules.json').variantrule.filter(x => x.source === 'XPHB').map(x => ({ name: x.name, s: nums(quita(plano(x.entries)), true).split(',').filter(Boolean) }));
// secciones del libro con nombre
const b = R('5etools/book-xphb.json').bookData[0].data;
const w = (e, o) => { if (Array.isArray(e)) e.forEach(x => w(x, o)); else if (e && typeof e === 'object') { if (e.name && e.type === 'entries') o.push({ name: e.name, s: nums(quita(plano(e.entries)), true).split(',').filter(Boolean) }); if (e.entries) w(e.entries, o); } };
const sec = []; w(b, sec);
const todo = [...en, ...sec];
const sim = (a, c) => { const B = [...c]; let k = 0; for (const x of a) { const i = B.indexOf(x); if (i >= 0) { k++; B.splice(i, 1); } } return (2 * k) / (a.length + c.length || 1); };
const dif = (x, y) => { const Y = [...y]; return x.filter(v => { const j = Y.indexOf(v); if (j >= 0) { Y.splice(j, 1); return false; } return true; }); };
let ok = 0, n = 0; const out = [];
for (const r of m.reglas) {
  const a = nums(r.d || '', false).split(',').filter(Boolean);
  if (!a.length) continue; n++;
  const mejor = todo.slice().sort((x, y) => sim(a, y.s) - sim(a, x.s))[0];
  if (a.join() === mejor.s.slice().sort().join()) { ok++; continue; }
  out.push(`${r.cat.replace('Manual del Jugador: ', '')} · ${r.n} ~ ${mejor.name} | falta en el módulo: [${dif(mejor.s, a).slice(0, 10)}] | sobra: [${dif(a, mejor.s).slice(0, 10)}]`);
}
console.log(out.join('\n') + `\n\n${ok}/${n} reglas con cifras que coinciden`);
