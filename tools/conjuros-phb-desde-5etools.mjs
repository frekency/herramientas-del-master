// Corrige los conjuros del módulo del Manual del Jugador 2024 con 5etools (XPHB): nivel, escuela, clases, ritual, concentración y
// componentes; arregla erratas de OCR en nombres y quita un duplicado. Idempotente.
import { readFileSync, writeFileSync } from 'node:fs';
const R = f => JSON.parse(readFileSync(new URL('../datos/privado/' + f, import.meta.url), 'utf8'));
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const sp = R('5etools/spells-xphb.json').spell.filter(s => s.source === 'XPHB');
const src = R('5etools/spells-sources.json').XPHB || {};
const ESC = { A: 'Abjuración', C: 'Conjuración', D: 'Adivinación', E: 'Encantamiento', V: 'Evocación', I: 'Ilusionismo', N: 'Nigromancia', T: 'Transmutación' };
const CLS = { Bard: 'Bardo', Cleric: 'Clérigo', Druid: 'Druida', Paladin: 'Paladín', Ranger: 'Explorador', Sorcerer: 'Hechicero', Warlock: 'Brujo', Wizard: 'Mago' };
const NOM = { 'Adiviniación': 'Adivinación', 'Arma magica': 'Arma mágica', 'Explosion solar': 'Explosión solar', 'Inflingir heridas': 'Infligir heridas', Poliformar: 'Polimorfar', 'Poliformar verdadero': 'Polimorfar verdadero', 'Resurreción': 'Resurrección', 'Baile irresistibile de Otto': 'Baile irresistible de Otto' };
const cambios = [];
// duplicado: «Hablar con animales» (sin clases, datos de otro conjuro) frente a «Hablar con los animales»
mod.conjuros = mod.conjuros.filter(c => !(c.n === 'Hablar con animales' && !(c.cls || []).length && mod.conjuros.some(o => o.n === 'Hablar con los animales')));
for (const c of mod.conjuros) {
  if (NOM[c.n]) { cambios.push(`nombre ${c.n} → ${NOM[c.n]}`); c.n = NOM[c.n]; }
  const e = sp.find(s => s.name.toLowerCase() === c.en.toLowerCase()); if (!e) continue;
  const set = (k, v) => { if (JSON.stringify(c[k]) !== JSON.stringify(v)) { cambios.push(`${c.n}: ${k} ${JSON.stringify(c[k])} → ${JSON.stringify(v)}`); c[k] = v; } };
  set('lv', e.level); set('sch', ESC[e.school]);
  set('cls', ((src[e.name] && src[e.name].class) || []).filter(x => x.source === 'XPHB' && CLS[x.name]).map(x => CLS[x.name]).sort((a, b) => a.localeCompare(b, 'es')));
  set('rit', !!(e.meta && e.meta.ritual)); set('conc', !!e.duration[0].concentration);
  const letras = ['v', 's', 'm'].filter(k => e.components[k]).map(k => k.toUpperCase());
  const mat = (/\(.*\)\*?/.exec(c.comp || '') || [''])[0];
  set('comp', letras.join(', ') + (letras.includes('M') && mat ? ' ' + mat : ''));
}
const dur = { 'Fragmento mental': 'Instant.', 'Comunión con la naturaleza': '1 min' };
for (const c of mod.conjuros) if (dur[c.n] && c.dur !== dur[c.n]) { cambios.push(`${c.n}: dur ${c.dur} → ${dur[c.n]}`); c.dur = dur[c.n]; }
writeFileSync(ruta, JSON.stringify(mod));
console.log(cambios.join('\n') + `\n\n${cambios.length} cambios; ${mod.conjuros.length} conjuros`);
