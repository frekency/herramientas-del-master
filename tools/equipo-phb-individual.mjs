// Objetos individuales del equipo del Manual del Jugador 2024 que el escaneado solo recoge como lista o tabla: instrumentos musicales, juegos,
// monturas, arreos y vehículos tirados por animales, vehículos acuáticos y aéreos, comida y bebida. Nombres, cifras y textos salen del propio
// escaneado en español (no se traduce nada). Idempotente.
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const tablas = n => { const x = mod.reglas.find(r => r.n === n); return [...x.d.matchAll(/<table[\s\S]*?<\/table>/g)].map(t => ({ cap: t[0].match(/<caption>([^<]*)/)[1], pg: x.pg, filas: [...t[0].matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(r => [...r[1].matchAll(/<(th|td)[^>]*>([^<]*)/g)].map(a => a[2])) })); };
const cap = s => s[0].toUpperCase() + s.slice(1);
const nuevos = [];
const add = o => { if (!mod.objetos.some(x => x.n === o.n)) nuevos.push({ n: o.n, t: o.t, r: '', s: '', k: o.k, precio: o.precio || '', d: o.d, pg: o.pg || '' }); };
const p = (...a) => '<p>' + a.join(' ') + '</p>';

// Instrumentos y juegos: la variante lleva «nombre (precio, peso)»
for (const [nom, car] of [['Instrumento musical (variable)', 1], ['Juego (variable)', 2]]) {
  const x = mod.objetos.find(o => o.n === nom); if (!x) continue;
  const txt = x.d.replace(/<[^>]+>/g, ' ');
  const [, c, u, v] = txt.match(/Característica: (\S+) Utilizar: (.*?) Variantes: (.*?)(?: Peso:|$)/);
  for (const m of v.matchAll(/([a-záéíóúñ ]+) \(([^)]*)\)/g)) {
    const [pr, pe] = m[2].split(', ');
    add({ n: cap(m[1].trim()), t: 'Herramienta', k: 'herramienta', precio: pr, pg: x.pg || '221', d: p(`<b>Característica:</b> ${c}.`, `<b>Utilizar:</b> ${u}.`, pe ? `<b>Peso:</b> ${pe}.` : '', `Variante de «${x.n.replace(' (variable)', '')}».`) });
  }
}
// Monturas, arreos, vehículos
const mv = tablas('Monturas y vehículos');
for (const x of mv[0].filas.slice(1)) add({ n: x[0], t: 'Monturas y vehículos', k: 'equipo', precio: x[2], pg: mv[0].pg, d: p(`<b>Capacidad de carga:</b> ${x[1]}.`) });
let silla = '', hijos = 0;
for (const x of mv[1].filas.slice(1)) {
  if (x.length === 1) { silla = x[0]; hijos = 3; continue; }
  const n = hijos-- > 0 ? `${silla} ${x[0].toLowerCase()}` : x[0];
  add({ n, t: 'Monturas y vehículos', k: 'equipo', precio: x[2], pg: mv[1].pg, d: p(x[1] === '—' ? 'Sin peso indicado.' : `<b>Peso:</b> ${x[1]}.`) });
}
const cab = mv[2].filas[0];
for (const x of mv[2].filas.slice(1)) add({ n: x[0], t: 'Monturas y vehículos', k: 'equipo', precio: x[8], pg: mv[2].pg, d: p(...cab.slice(1, 8).map((c, i) => `<b>${c}:</b> ${x[i + 1]}.`)) });
// Comida y bebida
const cb = tablas('Servicios')[0];
let grupo = '';
for (const x of cb.filas.slice(1)) {
  if (x.length === 1) { grupo = x[0]; continue; }
  if (/^(Estancia|Comida)/.test(grupo)) continue;
  add({ n: grupo ? `${grupo.replace(/ \(botella\)/, '')} ${x[0].toLowerCase()} (botella)` : x[0], t: 'Comida, bebida y alojamiento', k: 'equipo', precio: x[1], pg: cb.pg, d: p('Precio de venta en una posada o mercado.') });
}
mod.objetos.push(...nuevos);
writeFileSync(ruta, JSON.stringify(mod));
console.log(nuevos.length, 'objetos nuevos:', nuevos.map(x => x.n + ' [' + x.precio + ']').join('; '));
