// Web y app, una base de código y dos versiones: tools/compilar-web.mjs deja fuera lo de solo-app (js/solo-app y css/solo-app), quita las marcas
// <!--solo-app--> de index.html y avisa si algo de la web importa en estático un archivo de solo-app o si falta algo que index.html o el service worker piden.
// Sin navegador: solo ficheros.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {compilaWeb} from '../tools/compilar-web.mjs';
import {ROOT} from './lib.mjs';

function repo(extra = {}) {
  const d = mkdtempSync(path.join(os.tmpdir(), 'hdm-web-'));
  const w = (f, t) => { mkdirSync(path.dirname(path.join(d, f)), {recursive: true}); writeFileSync(path.join(d, f), t); };
  w('index.html', '<link rel="stylesheet" href="css/nucleo/base.css"><p>web</p><!--solo-app--><div id="solo">solo app</div><!--/solo-app--><script type="module" src="js/main.js"></script>');
  w('sw.js', "const CSS_PRECARGA=['css/nucleo/base.css'];const JS_PRECARGA=['js/main.js'];");
  w('manifest.webmanifest', '{}'); w('_headers', ''); w('icons/i.png', 'x'); w('vendor/v.js', 'x');
  w('css/nucleo/base.css', 'a{}'); w('css/solo-app/mesa.css', 'b{}');
  w('js/main.js', "import {cargaSoloApp} from './servicios/u.js';cargaSoloApp('mesa');");
  w('js/servicios/u.js', "export const cargaSoloApp=n=>import('../solo-app/'+n+'.js');");
  w('js/solo-app/mesa.js', "import {cargaSoloApp} from '../servicios/u.js';export default cargaSoloApp;");
  for (const [f, t] of Object.entries(extra)) w(f, t);
  return d;
}

test('la compilación de la web deja fuera solo-app, quita las marcas de index.html y no da problemas', () => {
  const d = repo(), o = path.join(d, '_out');
  try {
    const r = compilaWeb(o, d);
    assert.deepEqual(r.problemas, []);
    assert.ok(!existsSync(path.join(o, 'js/solo-app')) && !existsSync(path.join(o, 'css/solo-app')), 'solo-app no va en la web');
    assert.ok(existsSync(path.join(o, 'js/main.js')) && existsSync(path.join(o, 'css/nucleo/base.css')) && existsSync(path.join(o, 'vendor/v.js')) && existsSync(path.join(o, 'sw.js')));
    const h = readFileSync(path.join(o, 'index.html'), 'utf8');
    assert.ok(!h.includes('solo app') && !h.includes('solo-app') && h.includes('<p>web</p>'), 'index.html sin el bloque solo-app y con el resto');
  } finally { rmSync(d, {recursive: true, force: true}); }
});

test('si la web importa en estático un archivo de solo-app, o falta algo que pide el service worker, la compilación lo avisa', () => {
  const d = repo({'js/malo.js': "import x from './solo-app/mesa.js';export default x;", 'sw.js': "const CSS_PRECARGA=['css/nucleo/base.css','css/solo-app/mesa.css'];const JS_PRECARGA=['js/main.js'];"}), o = path.join(d, '_out');
  try {
    const p = compilaWeb(o, d).problemas.join('\n');
    assert.match(p, /malo\.js: importa en estático/);
    assert.match(p, /sw\.js: «css\/solo-app\/mesa\.css» no existe/);
  } finally { rmSync(d, {recursive: true, force: true}); }
});

test('la web de verdad se compila sin problemas', () => {
  const o = mkdtempSync(path.join(os.tmpdir(), 'hdm-web-real-'));
  try {
    const r = compilaWeb(path.join(o, 'dist'), ROOT);
    assert.deepEqual(r.problemas, []);
    assert.ok(r.archivos > 100, 'la web lleva sus archivos');
  } finally { rmSync(o, {recursive: true, force: true}); }
});
