// Coteja las cifras del texto de cada conjuro del módulo (dados, CD, cantidades) con 5etools (XPHB).
import { readFileSync } from 'node:fs';
import { plano, nums } from './cotejo-numeros-5etools.mjs';
const R = f => JSON.parse(readFileSync(new URL('../datos/privado/' + f, import.meta.url), 'utf8'));
const quita = s => s.replace(/\{@[a-z]+ ([^|}]*)[^}]*\}/g, '$1').replace(/\{@[^}]*\}/g, '');
const m = R('libros/manual-del-jugador-2024.json');
const sp = R('5etools/spells-xphb.json').spell.filter(s => s.source === 'XPHB');
const ESU = /d+(?:[.,’']d+)?s*(?:m|km|cm|mm|kg|g|pies?|pulgadas?|yardas?|mi|libras?|cas|f|ºC|°)(?![a-záéíóúñ])/gi;
const solo = (l) => l.filter(x => /d/.test(x));
const dif = (x, y) => { const Y = [...y]; return x.filter(v => { const j = Y.indexOf(v); if (j >= 0) { Y.splice(j, 1); return false; } return true; }); };
let ok = 0; const out = [];
for (const c of m.conjuros) {
  const e = sp.find(s => s.name.toLowerCase() === c.en.toLowerCase()); if (!e) continue;
  const b = solo(nums(quita(plano([e.entries, e.entriesHigherLevel])), true).split(',').filter(Boolean).sort());
  const a = solo(nums(String(c.d).replace(/\n/g, ' ').replace(ESU, ' '), false).split(',').filter(Boolean).sort());
  if (a.join() === b.join()) ok++; else out.push(`${c.n}: falta [${dif(b, a)}] sobra [${dif(a, b)}]`);
}
console.log(out.join('\n') + `\n\n${ok}/${m.conjuros.length} conjuros con las mismas cifras en el texto`);
