// Compila la WEB: copia a dist-web/ lo que lleva la web y deja fuera lo que es solo de la app de escritorio.
//
// Una sola base de código, dos versiones: la app (desktop/prepare.mjs copia css/ y js/ enteros, con js/solo-app/ y css/solo-app/) es la completa; la web
// es la de consulta y preparación de la campaña, sin esos archivos. En ejecución, esApp() (js/nucleo/utilidades-iniciales.js) decide si se pide algo
// de solo-app con cargaSoloApp(); en la web no se pide nada, así que no faltan archivos ni salen errores.
//
// Qué hace:
//   · copia index.html, jugador.html, mando.html (con mesa.html, que vive en desktop/), sw.js, manifest.webmanifest, _headers, icons/, vendor/, css/ y js/;
//   · deja fuera css/solo-app/ y js/solo-app/;
//   · quita de index.html lo que esté entre <!--solo-app--> y <!--/solo-app--> (maquetación que solo existe en la app);
//   · comprueba que nada de la web importa en estático un archivo de solo-app (se rompería la web) y que lo que enlazan index.html y el service worker existe.
//   · minifica los css/ y los js/ de la copia (tools/minificar.mjs; el código fuente no se toca). `--sin-minificar` lo salta;
//   · sale con código 1 y lista los problemas si algo no cuadra.
//
// Uso:  node tools/compilar-web.mjs [--salida=dist-web] [--sin-minificar]       (en Cloudflare: comando de compilación `npm install && node tools/compilar-web.mjs`, directorio de salida `dist-web`)

import {cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, statSync} from 'node:fs';
import {join, dirname, resolve, relative, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {minificaCarpeta, resumen} from './minificar.mjs';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ARCHIVOS = ['index.html', 'mando.html', 'jugador.html', 'sw.js', 'manifest.webmanifest', '_headers'];
const CARPETAS = ['icons', 'vendor', 'css', 'js'];
const SOLO_APP = ['css/solo-app', 'js/solo-app'];

const lista = d => readdirSync(d, {withFileTypes: true}).flatMap(f => f.isDirectory() ? lista(join(d, f.name)) : [join(d, f.name)]);
const rel = (base, f) => relative(base, f).split(sep).join('/');

export function compilaWeb(salida = join(RAIZ, 'dist-web'), raiz = RAIZ, {minificar = false} = {}) {
  const out = resolve(salida), problemas = [];
  rmSync(out, {recursive: true, force: true});
  mkdirSync(out, {recursive: true});
  for (const f of ARCHIVOS) if (existsSync(join(raiz, f))) cpSync(join(raiz, f), join(out, f));
  if (existsSync(join(raiz, 'desktop', 'mesa.html'))) cpSync(join(raiz, 'desktop', 'mesa.html'), join(out, 'mesa.html'));   // la página de la mesa: mando.html enseña con ella la escena
  for (const d of CARPETAS) if (existsSync(join(raiz, d))) cpSync(join(raiz, d), join(out, d), {recursive: true});
  for (const d of SOLO_APP) rmSync(join(out, d), {recursive: true, force: true});
  // maquetación solo de la app en index.html
  const ih = join(out, 'index.html');
  let h = readFileSync(ih, 'utf8');
  const antes = h.length;
  h = h.replace(/<!--solo-app-->[\s\S]*?<!--\/solo-app-->/g, '');
  if (/<!--\/?solo-app-->/.test(h)) problemas.push('index.html: marca <!--solo-app--> sin cerrar o sin abrir');
  if (h.length !== antes) writeFileSync(ih, h);
  // nada de la web importa en estático un archivo de solo-app
  for (const f of lista(join(out, 'js')).filter(f => f.endsWith('.js'))) {
    const t = readFileSync(f, 'utf8');
    if (/(^|\n)\s*(import|export)\b[^\n;]*\bfrom\s*['"][^'"]*solo-app\//.test(t) || /(^|\n)\s*import\s*['"][^'"]*solo-app\//.test(t))
      problemas.push(`${rel(out, f)}: importa en estático un archivo de solo-app (usa cargaSoloApp)`);
  }
  // lo que enlaza index.html y lo que precarga el service worker existe
  const falta = (ruta, de) => { if (!existsSync(join(out, ruta))) problemas.push(`${de}: «${ruta}» no existe en la web`); };
  for (const m of h.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="((?:css|js)\/[^"]+)"/g)) falta(m[1], 'index.html');
  for (const m of h.matchAll(/<script[^>]*src="((?:css|js)\/[^"]+)"/g)) falta(m[1], 'index.html');
  const sw = readFileSync(join(out, 'sw.js'), 'utf8');
  for (const m of sw.matchAll(/'((?:css|js)\/[^']+\.(?:css|js))'/g)) falta(m[1], 'sw.js');
  // al final: lo anterior comprueba el código tal cual está escrito
  const min = minificar && !problemas.length ? minificaCarpeta(out) : null;
  const n = lista(out).length;
  return {salida: out, archivos: n, problemas, min, bytes: lista(out).reduce((a, f) => a + statSync(f).size, 0)};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.find(x => x.startsWith('--salida='));
  const r = compilaWeb(a ? resolve(a.slice(9)) : undefined, RAIZ, {minificar: !process.argv.includes('--sin-minificar')});
  console.log(`Web compilada en ${r.salida} · ${r.archivos} archivos · ${(r.bytes / 1048576).toFixed(1)} MB${r.min ? ' · ' + resumen(r.min) : ''}`);
  for (const av of r.min?.avisos || []) console.warn('Aviso: ' + av);
  if (r.problemas.length) { console.error('Problemas:\n  ' + r.problemas.join('\n  ')); process.exit(1); }
}
