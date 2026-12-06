// Coteja las clases del compendio (Manual del Jugador en español) con los datos de 5etools (XPHB, inglés) guardados en datos/privado/5etools.
// Solo mira lo marcado como srd52 en 5etools. No escribe nada: imprime las discrepancias.
// Uso: node tools/cotejo-5etools.mjs
import { readFileSync } from 'node:fs';
const RAIZ = new URL('../', import.meta.url);
const comp = JSON.parse(readFileSync(new URL('datos/privado/libros/manual-del-jugador-2024.json', RAIZ), 'utf8'));
const NOM = { barbarian: 'Bárbaro', bard: 'Bardo', cleric: 'Clérigo', druid: 'Druida', fighter: 'Guerrero', monk: 'Monje', paladin: 'Paladín', ranger: 'Explorador', rogue: 'Pícaro', sorcerer: 'Hechicero', warlock: 'Brujo', wizard: 'Mago' };
const quita = s => String(s).replace(/\{@[a-z]+ ([^|}]*)[^}]*\}/g, '$1').replace(/<[^>]*>/g, '');
const dif = [];
for (const [en, es] of Object.entries(NOM)) {
  const d = JSON.parse(readFileSync(new URL(`datos/privado/5etools/class-${en}.json`, RAIZ), 'utf8'));
  const c = d.class.find(x => x.source === 'XPHB'), x = comp.clases.find(y => y.n === es);
  const bad = m => dif.push(`${es}: ${m}`);
  if (!c.srd52) bad('la clase no está marcada como srd52 en 5etools');
  // dado de golpe
  const dado = `d${c.hd.faces}`; if (!(x.info['Dado de puntos de golpe'] || '').includes(dado)) bad(`dado de golpe: 5etools ${dado}, compendio «${x.info['Dado de puntos de golpe']}»`);
  // tabla por nivel
  const grupos = c.classTableGroups, cols = [];
  for (const g of grupos) {
    if (g.rowsSpellProgression) g.rowsSpellProgression.forEach((r, i) => cols.push(['slots', i + 1, r]));
    else if (g.rows) g.colLabels.forEach((l, j) => g.rows.forEach((r, i) => cols.push([quita(l), i + 1, r[j]])));
  }
  const filas = x.prog.filas;
  if (filas.length !== 20) bad(`el compendio tiene ${filas.length} niveles`);
  // competencia
  filas.forEach((f, i) => { const pb = 2 + Math.floor(i / 4); if (f.pb !== pb) bad(`nivel ${i + 1}: competencia ${f.pb}, debería ser ${pb}`); });
  // columnas propias
  const norm = v => v == null ? null : typeof v === 'object' ? (v.type === 'bonus' ? '+' + v.value : v.type === 'dice' ? v.toRoll.map(t => `${t.number}d${t.faces}`).join('+') : JSON.stringify(v)) : String(v).replace(/^\+/, '');
  const cl = x.prog.cols;
  for (const g of grupos.filter(g => g.colLabels && g.rows)) g.colLabels.forEach((l, j) => {
    const lab = quita(l), pos = ['Cantrips', 'Prepared Spells'].includes(lab);
    // emparejar por posición lógica
    let ids = { Cantrips: 'trucos', 'Prepared Spells': 'preparados' }[lab];
    if (!ids) { const k = cl.find(cc => cc.n && cc.n.toLowerCase() !== 'nivel'); }
    const col = ids ? cl.find(cc => cc.id === ids) : null;
    g.rows.forEach((r, i) => {
      const v = norm(r[j]);
      if (col) { const w = filas[i].v[col.id]; if (String(w ?? '') !== String(v ?? '') && !(w == null && (v === '0' || v == null || v === '—'))) bad(`nivel ${i + 1}, «${lab}»: 5etools ${v}, compendio ${w}`); }
    });
  });
  // columnas sin pareja automática: se listan los valores para ojo
  const otras = grupos.filter(g => g.colLabels && g.rows).flatMap(g => g.colLabels.map((l, j) => ({ l: quita(l), j, g }))).filter(o => !['Cantrips', 'Prepared Spells'].includes(o.l));
  const prop = cl.filter(cc => !['trucos', 'preparados'].includes(cc.id));
  if (otras.length !== prop.length) bad(`columnas propias: 5etools ${otras.map(o => o.l).join(' / ') || '—'}; compendio ${prop.map(p => p.n).join(' / ') || '—'}`);
  else otras.forEach((o, k) => o.g.rows.forEach((r, i) => { const v = norm(r[o.j]), w = filas[i].v[prop[k].id]; const a = String(v ?? '').replace('—', ''), b = String(w ?? '').replace('—', '').replace(/^\+/, ''); if (a !== b && !(/^[\d.,+ m-]+$/.test(String(w || '')) && String(w).replace(',', '.').replace(/[^\d.]/g, '') === a.replace(/[^\d.]/g, ''))) bad(`nivel ${i + 1}, «${o.l}» → «${prop[k].n}»: 5etools ${v}, compendio ${w}`); }));
  // espacios de conjuro
  const sp = grupos.find(g => g.rowsSpellProgression);
  if (sp) sp.rowsSpellProgression.forEach((r, i) => { const e = (filas[i].esp || []).concat(Array(9).fill(0)).slice(0, 9); if (r.join() !== e.join()) bad(`nivel ${i + 1}: espacios 5etools [${r}] compendio [${e}]`); });
  // rasgos por nivel (solo cuántos: los nombres van en otro idioma)
  const rf = Array.from({ length: 20 }, () => 0);
  for (const f of c.classFeatures) { const s = typeof f === 'string' ? f : f.classFeature; rf[+s.split('|')[3] - 1]++; }
  filas.forEach((f, i) => { if (rf[i] !== f.rasgos.length) bad(`nivel ${i + 1}: ${rf[i]} rasgos en 5etools, ${f.rasgos.length} en el compendio (${f.rasgos.join(', ') || '—'})`); });
  // subclase marcada srd52
  const subs = d.subclass.filter(s => s.source === 'XPHB' && s.srd52);
  if (subs.length !== (x.sub || []).length) bad(`subclases: 5etools ${subs.map(s => s.name).join(', ')}; compendio ${(x.sub || []).join(', ')}`);
  for (const s of subs) {
    const fs = d.subclassFeature.filter(f => f.subclassShortName === s.shortName && f.source === 'XPHB' && f.className === c.name);
    const por = {}; fs.forEach(f => (por[f.level] = por[f.level] || []).push(f.name));
    const niv = Object.keys(por).map(Number).sort((a, b) => a - b);
    const heads = [...(x.d || '').matchAll(/<h[2-5][^>]*>Nivel (\d+): ([^<]*)<\/h[2-5]>/g)].map(m => +m[1]);
    const iSub = (x.d || '').lastIndexOf('<h3>Subclase de');
    const hs = [...(x.d || '').slice(iSub).matchAll(/<h[2-5][^>]*>Nivel (\d+): ([^<]*)<\/h[2-5]>/g)].map(m => +m[1]);
    const en = fs.filter(f => !f.isClassFeatureVariant).map(f => f.level).sort((a, b) => a - b).join(','), es2 = hs.sort((a, b) => a - b).join(',');
    if (en !== es2) bad(`subclase ${s.name}: rasgos en niveles ${en} (5etools) vs ${es2} (compendio)`);
  }
}
console.log(dif.join('\n') || 'Sin discrepancias');
console.log(`\n${dif.length} discrepancias`);
