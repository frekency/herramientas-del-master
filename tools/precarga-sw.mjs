// Genera las listas CSS_PRECARGA y JS_PRECARGA de sw.js a partir de lo que de verdad carga la página: ya no se escriben a mano.
//
// De dónde salen (la misma regla que comprueba tests/archivos-externos.test.mjs):
//   · CSS: los <link rel="stylesheet" href="css/…"> de index.html, en su orden;
//   · JS: los <script src="js/…"> de index.html (núcleos clásicos y js/entrada.js), lo que importa la entrada, js/idioma.js (la entrada lo carga
//     como clásico), js/main.js y todo lo que importa js/main.js, recursivo, sin repetir.
//
// Uso:  node tools/precarga-sw.mjs              reescribe las dos listas de sw.js si han cambiado
//       node tools/precarga-sw.mjs --comprobar  no escribe; sale con código 1 si sw.js no está al día
// El test archivos-externos exige que sw.js sea exactamente su salida.

import {readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Grafo estático de un módulo ES (ruta desde la raíz): sus import relativos, recursivo, sin repetir y sin el propio módulo
function grafoModulos(raiz, f) {
  const imps = g => {
    const t = readFileSync(path.join(raiz, g), 'utf8');
    const l = [...t.matchAll(/^\s*import\s+(?:[^'";]*?\s+from\s+)?['"]([^'"]+)['"]/gm)]
      .map(m => path.posix.normalize(path.posix.join(path.posix.dirname(g), m[1])));
    return l.filter((x, i) => l.lastIndexOf(x) === i);
  };
  const out = [];
  for (let cola = [f]; cola.length;) {
    const g = cola.shift();
    for (const x of imps(g)) if (x !== f && !out.includes(x)) { out.push(x); cola.push(x); }
  }
  return out;
}

export function listaPrecarga(raiz = RAIZ, html = readFileSync(path.join(raiz, 'index.html'), 'utf8')) {
  const css = [...html.matchAll(/<link\b[^>]*>/g)].map(m => m[0]).filter(t => /\brel="stylesheet"/.test(t))
    .map(t => /\bhref="(css\/[^"]+)"/.exec(t)).filter(Boolean).map(m => m[1]);
  const clasicos = [...html.matchAll(/<script\b[^>]*>/g)].map(m => /\bsrc="(js\/[^"]+)"/.exec(m[0])).filter(Boolean).map(m => m[1]);
  const modulos = [...html.matchAll(/<script\b[^>]*\btype="module"[^>]*>/g)].map(m => /\bsrc="(js\/[^"]+)"/.exec(m[0])).filter(Boolean).map(m => m[1]);
  const js = [...clasicos, ...modulos.flatMap(f => grafoModulos(raiz, f)), 'js/idioma.js', 'js/main.js', ...grafoModulos(raiz, 'js/main.js')]
    .filter((f, i, a) => a.indexOf(f) === i);
  return {css, js};
}

const LINEA = n => new RegExp('\\bconst ' + n + '=\\[[^\\]]*\\];');
const escribeLista = (n, l) => `const ${n}=[${l.map(f => `'${f}'`).join(',')}];`;

// Devuelve el texto de sw.js con las listas al día (lanza si sw.js no tiene las dos líneas)
export function swAlDia(sw, {css, js}) {
  for (const n of ['CSS_PRECARGA', 'JS_PRECARGA']) if (!LINEA(n).test(sw)) throw new Error(`sw.js: falta la línea «const ${n}=[…];»`);
  return sw.replace(LINEA('CSS_PRECARGA'), () => escribeLista('CSS_PRECARGA', css)).replace(LINEA('JS_PRECARGA'), () => escribeLista('JS_PRECARGA', js));
}

// Reescribe sw.js de la carpeta indicada si hace falta; devuelve true si ya estaba al día
export function actualizaSw(raiz = RAIZ, {comprobar = false} = {}) {
  const f = path.join(raiz, 'sw.js');
  const antes = readFileSync(f, 'utf8');
  const despues = swAlDia(antes, listaPrecarga(raiz));
  if (despues === antes) return true;
  if (!comprobar) writeFileSync(f, despues);
  return false;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const comprobar = process.argv.includes('--comprobar');
  const ok = actualizaSw(RAIZ, {comprobar});
  if (ok) console.log('sw.js: la precarga ya estaba al día.');
  else if (comprobar) { console.error('sw.js: la precarga no está al día. Ejecuta «npm run precarga».'); process.exit(1); }
  else console.log('sw.js: precarga actualizada.');
}
