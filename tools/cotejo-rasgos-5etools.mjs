// Coteja los números de los rasgos de clase y subclase del módulo del Manual del Jugador con 5etools (XPHB).
// Empareja subclases y rasgos por nivel y parecido de cifras (el nombre va en otro idioma). Solo imprime.
import { readFileSync } from 'node:fs';
import { plano, nums } from './cotejo-numeros-5etools.mjs';
const R = f => JSON.parse(readFileSync(new URL('../datos/privado/' + f, import.meta.url), 'utf8'));
const m = R('libros/manual-del-jugador-2024.json');
const CL = { Bárbaro: 'barbarian', Bardo: 'bard', Clérigo: 'cleric', Druida: 'druid', Guerrero: 'fighter', Monje: 'monk', Paladín: 'paladin', Explorador: 'ranger', Pícaro: 'rogue', Hechicero: 'sorcerer', Brujo: 'warlock', Mago: 'wizard' };
const quita = s => s.replace(/\{@[a-z]+ ([^|}]*)[^}]*\}/g, '$1').replace(/\{@[^}]*\}/g, '');
const sig = (t, en) => nums(quita(t), en).split(',').filter(Boolean);
const sim = (a, b) => { const A = [...a], B = [...b]; let c = 0; for (const x of A) { const i = B.indexOf(x); if (i >= 0) { c++; B.splice(i, 1); } } return (2 * c + 1) / (a.length + b.length + 1); };
const out = []; let n = 0, ok = 0;
for (const [es, en] of Object.entries(CL)) {
  const d = R(`5etools/class-${en}.json`);
  const cf = d.classFeature.filter(f => f.source === 'XPHB' && f.className === d.class.find(c => c.source === 'XPHB').name);
  const sf = d.subclassFeature.filter(f => f.source === 'XPHB');
  const rs = m.rasgos.filter(r => r.cls === es);
  // subclases
  const subsEs = [...new Set(rs.filter(r => r.sub).map(r => r.sub))];
  const subsEn = d.subclass.filter(s => s.source === 'XPHB').map(s => s.shortName);
  const firmaEs = Object.fromEntries(subsEs.map(s => [s, rs.filter(r => r.sub === s).flatMap(r => sig(r.d || '', false))]));
  const firmaEn = Object.fromEntries(subsEn.map(s => [s, sf.filter(f => f.subclassShortName === s).flatMap(f => sig(plano(f.entries), true))]));
  const par = {};
  const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
  const mejorP = perms(subsEn).map(p => ({ p, v: subsEs.reduce((t, s, i) => t + sim(firmaEs[s], firmaEn[p[i]]), 0) })).sort((x, y) => y.v - x.v)[0];
  subsEs.forEach((s, i) => { par[s] = mejorP.p[i]; });
  const usados = new Set(Object.values(par));
  if (usados.size !== subsEs.length) out.push(`${es}: subclases mal emparejadas ${JSON.stringify(par)}`);
  // rasgos
  for (const r of rs) {
    if (r.tipo === 'Opción de clase' || r.tipo === 'Subclase') continue;
    const pool = r.sub ? sf.filter(f => f.subclassShortName === par[r.sub] && f.level === r.nv) : cf.filter(f => f.level === r.nv);
    if (!pool.length) { out.push(`${es} · ${r.n}: sin rasgo de nivel ${r.nv} en 5etools`); continue; }
    const a = sig(r.d || '', false);
    const mejor = pool.slice().sort((x, y) => sim(a, sig(plano(y.entries), true)) - sim(a, sig(plano(x.entries), true)))[0];
    const b = sig(plano(mejor.entries), true); n++;
    const dif = (x, y) => { const Y = [...y]; return x.filter(v => { const j = Y.indexOf(v); if (j >= 0) { Y.splice(j, 1); return false; } return true; }); };
    if (a.join() === b.join()) ok++; else out.push(`${es} · ${r.n.replace(/ \(.*/, '')} (${r.sub || 'clase'} nv ${r.nv}) ~ ${mejor.name} | falta en el módulo: [${dif(b, a)}] | sobra en el módulo: [${dif(a, b).slice(0, 12)}]`);
  }
}
console.log(out.join('\n') + `\n\n${ok}/${n} rasgos con las mismas cifras`);
