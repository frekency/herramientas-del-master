// Genera js/combate/objetos-pintado-core.js: el dibujo «Pintado» de los objetos del mapa (los de js/combate/objetos-mapa-core.js).
//   node tools/objetos-pintados.mjs [hoja.html]     con un nombre, deja además una hoja con todos para verlos (Moderno a la izquierda, Pintado a la derecha)
//
// Los de PIEZAS salen de Battlemat Atlas (vendor/battlemat-atlas, licencia MIT), ajustados al hueco y a la postura de nuestra figura; los demás, de nuestra figura pintada con la misma
// receta (contorno oscuro, luz de arriba a la izquierda y sombra abajo a la derecha). Un objeto nuevo sale solo por la segunda vía: basta con volver a pasar esto.
// Lo que sale no lleva filtros, degradados ni id: se repite muchas veces en un mapa y va dentro de otras imágenes. Necesita Edge o Chrome (variable BROWSER), para medir las piezas.
import {execFileSync} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), lee = f => readFileSync(path.join(RAIZ, f), 'utf8');
const W = {}; new Function('window', lee('js/combate/objetos-mapa-core.js'))(W);
const O = W.ObjetosMapa, tmp = mkdtempSync(path.join(os.tmpdir(), 'objetos-'));
writeFileSync(path.join(tmp, 'atlas.mjs'), lee('vendor/battlemat-atlas/atlas.min.js'));
const {paint: P, rng} = await import(pathToFileURL(path.join(tmp, 'atlas.mjs')));
const semilla = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 99991, 7);
const n3 = v => String(Math.round(v * 1000) / 1000).replace(/^(-?)0\./, '$1.');

/* ---------- las de Atlas: id → dibujo suyo (r, su azar). Se centran y se escalan solas hasta ocupar lo mismo que nuestra figura ---------- */
const PIEZAS = {
  mesa: () => P.table(0, 0, 2.15, 1.4),
  mesar: () => P.roundTable(0, 0),
  silla: () => P.chair(0, 0, 0),
  cama: r => P.bunk(0, 0, 0, r, {w: 1.15, d: 1.8, color: '#7d3b34'}),
  cofre: () => P.chest(0, 0),
  barril: () => P.barrel(0, 0),
  barriles: () => P.barrel(-.36, -.34) + P.barrel(.38, -.24) + P.barrel(-.03, .4),
  caja: () => P.crate(0, 0),
  estanteria: r => P.bookshelf(0, 0, 2, .7, r),
  estufa: r => P.stove(0, 0, 0, r, {lit: false}),
  columna: () => P.pillar(0, 0),
  estatua: () => P.statue(0, 0),
  escalera: () => P.stairs(0, 0, 1.6, 2, 'n'),
  escalerilla: () => P.ladder(0, 0),
  empalizada: r => P.palisade([[0, 0], [1.5, 0]], r),
  escombros: r => [[-.3, -.25, .3], [.25, -.3, .24], [-.35, .22, .2], [.08, .16, .34], [.4, .1, .17], [-.05, -.02, .13], [.33, .36, .12]].map(([x, y, s]) => P.boulder(x, y, s, r)).join('') + P.rubble(0, 0, r, 14, .5),
  trampilla: () => P.hatch(0, 0),
  altar: () => P.altar(0, 0, 2, 1.1),
  brasero: () => P.brazier(0, 0),
  canon: () => P.cannon(0, 0, 0),
  arbol: r => P.tree(0, 0, 1.4, r, {kind: 'oak'}),
  arbusto: r => P.tree(0, 0, .7, r),
  tocon: () => P.stump(0, 0),
  roca: r => P.boulder(0, 0, 1, r),
  hoguera: r => P.campfire(0, 0, r),
  campamento: r => P.campfire(0, .03, r) + P.logSeat(-.8, -.85, -45, .9) + P.logSeat(.85, -.75, 40, .9) + P.bedroll(-.95, .6, 12, r) + P.bedroll(1, .55, -10, r),
  tienda: r => P.tent(0, 0, 0, r, {w: 2.4, d: 2.1}),
  puesto: r => P.stall(0, 0, 0, r),
  carreta: r => P.cart(0, 0, 0, r),
};
const GIRO = {carreta: 90};   // grados que hay que girar la pieza para que mire como la nuestra

/* ---------- las nuestras, pintadas ---------- */
const TINTE = {f: '#8a6236', p: '#7d766a', m: '#777d85', b: '#cdb98d', v: '#4c7a35', a: '#3b7386', g: '#4a3826', r: '#a43c2c', k: '#17110c'}, BORDE = '#17100a';
const PROPIO = {circulo: {b: '#3a3247', l: '#cdb6ff', k: '#cdb6ff'}, pentaculo: {b: '#40262a', l: '#ff9c84'}, triangulo: {b: '#25374b', l: '#a8d3ff'}, hongos: {v: '#a8452f', b: '#f0e2c4'},
  tapiz: {l: '#8f2f2a'}, sepultura: {b: '#6e5535'}, cercado: {b: '#7c6a42'}, trampillas: {b: '#8b8375'}, foso: {b: '#7b7263'}, rampa: {b: '#a08c6c'}};
const traza = (p, c) => p.map(([x, y], i) => (i ? 'L' : 'M') + n3(x) + ' ' + n3(y)).join('') + (c ? 'z' : '');
// los lados que miran a la luz y los que le dan la espalda, un poco hacia dentro
function bisel(p, d) {
  let A = 0; p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % p.length]; A += x * v - u * y; });
  const s = A > 0 ? 1 : -1, luz = [], som = [], curva = p.length > 8; let ult = '';   // en una curva, de corrido
  p.forEach((q, i) => {
    const w = p[(i + 1) % p.length], l = Math.hypot(w[0] - q[0], w[1] - q[1]); if (l < 1e-6) return;
    const nx = (w[1] - q[1]) / l * s, ny = -(w[0] - q[0]) / l * s, k = -(nx + ny), g = curva ? 0 : Math.min(d, l / 3), t = [(w[0] - q[0]) / l * g, (w[1] - q[1]) / l * g];   // (nx, ny): hacia fuera
    const hasta = `${n3(w[0] - nx * d - t[0])} ${n3(w[1] - ny * d - t[1])}`, S = lado => (curva && ult === lado ? '' : `M${n3(q[0] - nx * d + t[0])} ${n3(q[1] - ny * d + t[1])}`) + 'L' + hasta;
    if (k > .35) { luz.push(S('luz')); ult = 'luz'; } else if (k < -.35) { som.push(S('som')); ult = 'som'; } else ult = '';
  });
  return [luz.join(''), som.join('')];
}
const mide = F => { const q = F.flatMap(f => f.p), X = q.map(a => a[0]), Y = q.map(a => a[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; };
function nuestra(e) {
  const r = rng(semilla(e.id)), tinte = {...TINTE, ...PROPIO[e.id]}, linea = tinte.l; let c = '';
  for (const [k, ...F] of e.d) {
    if (k === 'o') continue;
    if (k === 'l') {
      const d = F.map(f => traza(f.p, f.c)).join('');
      c += linea ? `<path d="${d}" fill="none" stroke="${BORDE}" stroke-width=".05"/><path d="${d}" fill="none" stroke="${linea}" stroke-width=".024"/>`
        : `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width=".016" transform="translate(.012 .014)"/><path d="${d}" fill="none" stroke="${BORDE}" stroke-opacity=".8" stroke-width=".02"/>`;
      continue;
    }
    const d = F.map(f => traza(f.p, true)).join('');
    if (k === 'k') { c += `<path d="${d}" fill="${tinte.k}"/>`; continue; }
    c += `<path d="${d}" fill="${tinte[k]}" stroke="${BORDE}" stroke-width=".036"/>`;
    let luz = '', som = '', veta = '';
    for (const f of F) {
      const [x0, y0, x1, y1] = mide([f]), w = x1 - x0, h = y1 - y0, lado = Math.min(w, h); if (lado < .07) continue;
      const [a, b] = bisel(f.p, Math.min(.034, lado / 5)); luz += a; som += b;
      const recta = f.p.length === 4 && f.p.every(([x, y]) => (Math.abs(x - x0) < 1e-6 || Math.abs(x - x1) < 1e-6) && (Math.abs(y - y0) < 1e-6 || Math.abs(y - y1) < 1e-6));
      if (k === 'f' && recta && lado > .16) for (let i = 0; i < 5; i++) { const t = .15 + .7 * r(), l = .2 + .3 * r(), o = .1 + r() * (.8 - l); veta += w >= h ? `M${n3(x0 + w * o)} ${n3(y0 + h * t)}h${n3(w * l)}` : `M${n3(x0 + w * t)} ${n3(y0 + h * o)}v${n3(h * l)}`; }
      if ((k === 'p' || k === 'b') && lado > .3) for (let i = 0; i < 9; i++) { const a = r() * 6.28, q = r() * .36; veta += `M${n3((x0 + x1) / 2 + Math.cos(a) * w * q)} ${n3((y0 + y1) / 2 + Math.sin(a) * h * q)}h${n3(.01 + r() * .03)}`; }
      if (k === 'a' && lado > .2) for (let i = 0; i < 4; i++) veta += `M${n3(x0 + w * (.25 + r() * .35))} ${n3(y0 + h * (.25 + r() * .5))}q${n3(w * .06)} ${n3(-h * .05)} ${n3(w * .13)} 0`;
    }
    const agua = k === 'a';   // el agua está hundida: la sombra le cae por arriba
    if (luz) c += `<path d="${agua ? som : luz}" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width=".022"/>`;
    if (som) c += `<path d="${agua ? luz : som}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".028"/>`;
    if (veta) c += `<path d="${veta}" fill="none" stroke="${agua ? '#d8f0f4' : '#000'}" stroke-opacity="${agua ? .4 : .28}" stroke-width=".012"/>`;
  }
  const cuerpo = e.plano ? null : e.d.find(([k]) => k !== 'l' && k !== 'k');
  return {s: cuerpo ? `<path d="${cuerpo.slice(1).map(f => traza(f.p.map(([x, y]) => [x + .045, y + .06]), true)).join('')}" opacity=".32"/>` : '', c: `<g stroke-linejoin="round" stroke-linecap="round">${c}</g>`};
}
// el fuego, igual en todos: donde arde nuestra figura (ahí lo anima MapaVivo)
function fuego(e) {
  return e.d.filter(([k]) => k === 'o').flatMap(([, ...F]) => F).filter(f => f.ll).map(({ll: [x, y, k]}) => {
    const L = (q, dy) => { const w = .13 * k * q, h = .34 * k * q, b = y + .17 * k + dy; return `M${n3(x)} ${n3(b)}c${n3(w * 1.2)} 0 ${n3(w * 1.2)} ${n3(-h * .45)} ${n3(w * .6)} ${n3(-h * .66)}q${n3(-w * .1)} ${n3(-h * .2)} ${n3(-w * .6)} ${n3(-h * .4)}q${n3(-w * .05)} ${n3(h * .3)} ${n3(-w * .6)} ${n3(h * .44)}c${n3(-w * .7)} ${n3(h * .25)} ${n3(-w * .6)} ${n3(h * .62)} ${n3(w * .6)} ${n3(h * .62)}z`; };
    return `<circle cx="${n3(x)}" cy="${n3(y)}" r="${n3(.3 * k)}" fill="#ff9a2e" opacity=".22"/><path d="${L(1.15, 0)}" fill="#df561c" stroke="#3a1206" stroke-width="${n3(.03 * k)}"/><path d="${L(.74, -.012 * k)}" fill="#ffb347"/><path d="${L(.4, -.02 * k)}" fill="#fff0b0"/>`;
  }).join('');
}

/* ---------- medir las piezas en el navegador: fuera filtros y degradados, la sombra aparte y todo en su hueco ---------- */
const PLANO = {stoneTop: '#767062', canopy: '#3f6f2b', fire: '#e8591a', abyss: '#3d5068', weave: 'none', warm: 'none', daylight: 'none'};
const conLinea = {carreta: 1};   // las que ocupan también lo de sus líneas sueltas (las varas)
const pide = Object.entries(PIEZAS).map(([id, f]) => { const e = O.elemento(id); return {id, svg: f(rng(semilla(id))), giro: GIRO[id] || 0, caja: mide(e.d.filter(([k]) => conLinea[id] || k !== 'l').flatMap(([, ...F]) => F)), plano: !!e.plano}; });
const EN_PAGINA = (pide, PLANO) => {
  const NS = 'http://www.w3.org/2000/svg', X = document.body.appendChild(document.createElementNS(NS, 'svg')), sale = {}, raros = new Set();
  const r1 = s => s.replace(/-?\d*\.?\d+(?:e-?\d+)?/g, n => String(Math.round(n * 10) / 10).replace(/^(-?)0\./, '$1.'));
  for (const {id, svg, giro, caja, plano} of pide) {
    X.innerHTML = `<g>${svg}</g>`; const raiz = X.firstChild, som = [], lejos = [];
    for (const el of [...raiz.querySelectorAll('*')]) {
      if (/^(clipPath|defs|mask)$/.test(el.localName)) { raros.add(id + ': ' + el.localName); continue; }
      for (const a of ['fill', 'stroke']) { const m = /^url\(#(.+)\)$/.exec(el.getAttribute(a) || ''); if (m) { if (!(m[1] in PLANO)) raros.add(id + ': ' + m[1]); el.setAttribute(a, PLANO[m[1]] || 'none'); if (m[1] === 'warm') lejos.push(el); } }
      const fi = el.getAttribute('filter'); if (!fi) continue; el.removeAttribute('filter'); if (!/soft|blur/.test(fi)) continue;
      const negro = [el.getAttribute('fill'), el.getAttribute('stroke'), el.closest('[fill]')?.getAttribute('fill')].some(c => /^#(000|0{6}|120c08|0b0f1c)$/.test(c || ''));
      if (negro) som.push(el); else lejos.push(el);
    }
    lejos.forEach(el => el.remove());
    const inv = raiz.getCTM().inverse(), sombra = som.map(el => { const m = inv.multiply(el.getCTM()), q = el.cloneNode(true); el.remove(); q.removeAttribute('transform'); q.setAttribute('opacity', Math.min(.3, (+el.getAttribute('opacity') || .4) * .75)); return `<g transform="matrix(${[m.a, m.b, m.c, m.d, m.e, m.f].map(v => Math.round(v * 1000) / 1000).join(' ')})">${q.outerHTML}</g>`; }).join('');
    if (giro) raiz.innerHTML = `<g transform="rotate(${giro})">${raiz.innerHTML}</g>`;
    const b = raiz.getBBox(), k = Math.min((caja[2] - caja[0]) / b.width, (caja[3] - caja[1]) / b.height), dx = (caja[0] + caja[2]) / 2 - k * (b.x + b.width / 2), dy = (caja[1] + caja[3]) / 2 - k * (b.y + b.height / 2), r5 = v => Math.round(v * 1e5) / 1e5;
    let mx = 0, my = 0;
    if (sombra) { const g = X.appendChild(document.createElementNS(NS, 'g')); g.innerHTML = sombra; const q = g.getBBox(); g.remove(); mx = Math.min(0, .6 - k * (q.x + q.width) - dx); my = Math.min(0, .6 - k * (q.y + q.height) - dy); }   // la sombra no se sale de la estampa de MapaVivo
    const pon = (s, x = 0, y = 0) => { if (!s) return ''; s = s.replace(/ xmlns="[^"]*"/g, '').replace(/>\s+</g, '><').replace(/\s+/g, ' ').replace(/ (d|points|x|y|cx|cy|r|rx|ry|width|height|x1|x2|y1|y2)="([^"]*)"/g, (t, a, v) => ` ${a}="${r1(v)}"`).replace(/<(\w+)([^<>]*)><\/\1>/g, '<$1$2/>'); return `<g transform="matrix(${r5(k)} 0 0 ${r5(k)} ${r5(dx + x)} ${r5(dy + y)})">${s}</g>`; };
    sale[id] = {s: plano ? '' : pon(giro ? `<g transform="rotate(${giro})">${sombra}</g>` : sombra, mx, my), c: pon(raiz.innerHTML)};
  }
  document.body.innerHTML = '<pre id="sale"></pre>'; document.getElementById('sale').textContent = btoa(unescape(encodeURIComponent(JSON.stringify({sale, raros: [...raros]}))));
};
const BROWSER = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean).find(b => existsSync(b));
if (!BROWSER) { console.error('Hace falta Edge o Chrome'); process.exit(1); }
const navega = (args, html) => { const f = path.join(tmp, 'p.html'); writeFileSync(f, html); return execFileSync(BROWSER, ['--headless', '--mute-audio', '--disable-gpu', '--user-data-dir=' + path.join(tmp, 'perfil'), ...args, pathToFileURL(f).href], {encoding: 'utf8', maxBuffer: 1 << 28, timeout: 60000, stdio: ['ignore', 'pipe', 'ignore']}); };
const vuelta = navega(['--dump-dom'], `<!doctype html><meta charset="utf-8"><body><script>(${EN_PAGINA})(${JSON.stringify(pide).replace(/</g, '\\u003c')},${JSON.stringify(PLANO)})</script>`);
const {sale, raros} = JSON.parse(Buffer.from(/<pre id="sale">([^<]*)</.exec(vuelta)[1], 'base64').toString('utf8'));
if (raros.length) console.warn('Sin traducir:', raros.join(', '));

/* ---------- el archivo ---------- */
const D = {};
for (const e of O.LISTA) { if (!e.d.length) continue; const {s, c} = sale[e.id] || nuestra(e), o = fuego(e); D[e.id] = {...(s ? {s} : {}), c, ...(o ? {o} : {})}; if (/NaN|undefined|url\(|id="/.test(s + c + o)) throw new Error('dibujo roto: ' + e.id); }
const f = path.join(RAIZ, 'js/combate/objetos-pintado-core.js');
writeFileSync(f, `/* Los objetos del mapa en el estilo «Pintado»: {id: {s: la sombra, c: el cuerpo, o: el fuego}}, cada uno en su cuadro de 1×1. Lo usa js/combate/objetos-mapa-core.js, que se carga después.
   Archivo generado con tools/objetos-pintados.mjs: no se edita a mano. Parte de las piezas son de Battlemat Atlas (c) 2026 Battlecorp, licencia MIT (vendor/battlemat-atlas/LICENSE) */
window.ObjetosPintado={
${Object.entries(D).map(([k, v]) => `${k}:${JSON.stringify(v).replace(/"(s|c|o)":/g, '$1:').replace(/\\"/g, '\u0001').replace(/"((?:[^"])*)"/g, "'$1'").replace(/\u0001/g, '"')}`).join(',\n')}};
`);
console.log(`${path.relative(RAIZ, f)}: ${Object.keys(D).length} objetos, ${Math.round(readFileSync(f).length / 1024)} KB`);
if (process.argv[2]) {
  const Z = 150, C = 8, L = O.LISTA.filter(e => D[e.id]);
  writeFileSync(process.argv[2], `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#8d8069;font:13px sans-serif}div{display:inline-block;width:${Z * 1.6}px;text-align:center}${O.CSS}</style>` + L.map(e => `<div><svg width="${Z * 1.55}" height="${Z * .8}" viewBox="-.6 -.6 2.4 1.2"><g class="ob-color">${O.dibujo(e.id, 'color')}</g><g transform="translate(1.2 0)">${(D[e.id].s || '') + D[e.id].c + (D[e.id].o || '')}</g></svg><br>${e.id}</div>`).join(''));
}
rmSync(tmp, {recursive: true, force: true, maxRetries: 5});
