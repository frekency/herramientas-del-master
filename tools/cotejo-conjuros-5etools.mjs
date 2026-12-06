// Coteja los conjuros del módulo del Manual del Jugador con 5etools (XPHB): nivel, escuela, clases, tiempo, alcance, componentes,
// duración, concentración y ritual. Solo imprime lo que no coincide.
import { readFileSync } from 'node:fs';
const R = f => JSON.parse(readFileSync(new URL('../datos/privado/' + f, import.meta.url), 'utf8'));
const fold = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const m = R('libros/manual-del-jugador-2024.json');
const sp = R('5etools/spells-xphb.json').spell.filter(s => s.source === 'XPHB');
const src = R('5etools/spells-sources.json').XPHB || {};
const ESC = { A: 'abjuracion', C: 'conjuracion', D: 'adivinacion', E: 'encantamiento', V: 'evocacion', I: 'ilusionismo', N: 'nigromancia', T: 'transmutacion' };
const CLS = { Bard: 'Bardo', Cleric: 'Clérigo', Druid: 'Druida', Paladin: 'Paladín', Ranger: 'Explorador', Sorcerer: 'Hechicero', Warlock: 'Brujo', Wizard: 'Mago' };
const out = [];
for (const c of m.conjuros) {
  const e = sp.find(s => s.name.toLowerCase() === c.en.toLowerCase()); if (!e) { out.push(`${c.n}: sin pareja (${c.en})`); continue; }
  const bad = s => out.push(`${c.n} (${c.en}): ${s}`);
  if (c.lv !== e.level) bad(`nivel ${c.lv} / ${e.level}`);
  const esc = ESC[e.school]; if (esc && !fold(c.sch).startsWith(esc.slice(0, 6))) bad(`escuela ${c.sch} / ${e.school}`);
  const cl = (src[e.name] && src[e.name].class || []).filter(x => x.source === 'XPHB' && CLS[x.name]).map(x => CLS[x.name]).sort();
  if (cl.map(fold).join() !== [...(c.cls || [])].map(fold).sort().join()) bad(`clases [${(c.cls || []).join(',')}] / [${cl.join(',')}]`);
  const t = e.time[0], tn = { action: 'accion', bonus: 'accion adicional', reaction: 'reaccion', minute: 'minuto', hour: 'hora' }[t.unit] || t.unit;
  const ct = fold(c.ct); if (!ct.includes(tn.split(' ')[0].slice(0, 3)) || (t.unit === 'bonus' && !ct.includes('adicional')) || (['minute', 'hour'].includes(t.unit) && !ct.includes(String(t.number)))) bad(`tiempo «${c.ct}» / ${t.number} ${t.unit}`);
  const rit = !!(e.meta && e.meta.ritual); if (!!c.rit !== rit) bad(`ritual ${c.rit} / ${rit}`);
  const d = e.duration[0], conc = !!d.concentration; if (!!c.conc !== conc) bad(`concentración ${c.conc} / ${conc}`);
  const cm = (c.comp || '').replace(/\([^)]*\)/g, '').replace(/\s/g, '').split(',').filter(Boolean).sort().join(), em = ['v', 's', 'm'].filter(k => e.components[k]).map(k => k.toUpperCase()).sort().join();
  if (cm !== em) bad(`componentes «${c.comp}» / ${em}`);
  if (e.range.type === 'point' && e.range.distance && ['feet', 'miles'].includes(e.range.distance.type)) {
    const f = e.range.distance.amount * (e.range.distance.type === 'miles' ? 5280 : 1), mm = (/^([\d.,]+) ?(m|km)/.exec(c.rg || '') || []);
    const v = mm[1] ? parseFloat(mm[1].replace(',', '.')) * (mm[2] === 'km' ? 1000 : 1) : NaN;
    if (!(Math.abs(v - f * 0.3) <= 1 || Math.abs(v - f * 0.3048) <= 1)) bad(`alcance «${c.rg}» / ${f} pies`);
  }
  if (d.duration && d.duration.amount) {
    const n = d.duration.amount, ds = String(c.dur || ''); if (!new RegExp('(^|[^0-9])' + n + '([^0-9]|$)').test(ds)) bad(`duración «${ds}» / ${n} ${d.duration.type}`);
  } else if (d.type === 'instant' && !/instant/i.test(c.dur || '')) bad(`duración «${c.dur}» / instantánea`);
  else if (d.type === 'permanent' && !/hasta|perman|disip/i.test(c.dur || '')) bad(`duración «${c.dur}» / permanente`);
}
for (const e of sp) if (!m.conjuros.find(c => c.en.toLowerCase() === e.name.toLowerCase())) out.push(`falta en el módulo: ${e.name}`);
console.log(out.join('\n') + `\n\n${out.length} discrepancias en ${m.conjuros.length} conjuros`);
