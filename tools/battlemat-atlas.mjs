// Regenera vendor/battlemat-atlas/atlas.min.js: las piezas de Battlemat Atlas (https://github.com/battlecorp/battlemat-atlas, licencia MIT) con que se
// dibuja el tema «Pintado» de los mapas, en un solo módulo para el navegador.
//
// Es una copia fija: el proyecto original cambia deprisa. Para rehacerla, clónalo en otra carpeta, deja la revisión de REVISION (o cámbiala aquí) y:
//   node tools/battlemat-atlas.mjs <carpeta del clon>
// Después, mira que los mapas pintados sigan bien y vuelve a hacer los objetos (tools/objetos-pintados.mjs).
//
// Los módulos de Node que usa para incrustar sus letras (fs, zlib, async_hooks) se sustituyen por huecos: aquí no se escribe nada con ellas.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {cargaEsbuild} from './minificar.mjs';

const REVISION = '932bf6e59cd4435263f4904efb6e266bca6593a6';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clon = process.argv[2] && path.resolve(process.argv[2]);
if (!clon) { console.error('Uso: node tools/battlemat-atlas.mjs <carpeta del clon>'); process.exit(1); }
const rev = execFileSync('git', ['-C', clon, 'rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
if (rev !== REVISION) { console.error(`El clon está en ${rev} y se espera ${REVISION}`); process.exit(1); }

const ENTRADA = `
export * as paint from './src/paint.mjs';
export {svg as hoja} from './src/paint/drawing.mjs';
export {rng, seedAt} from './src/core/random.mjs';
export {townMap} from './src/town/map.mjs';
export {roof, dome, chimney} from './src/town/roofs.mjs';
export {shadeOf} from './src/town/buildings.mjs';
export {paving, PAVED, fountain, well, stall} from './src/town/streets.mjs';
export {wall, turret} from './src/town/walls.mjs';
export {tree, fields} from './src/town/greens.mjs';
export {canal, bridge} from './src/town/waterside.mjs';
`;
const HUECOS = {
  'node:fs': 'export default {readFileSync(){throw new Error("sin letras")}}',
  'node:zlib': 'export const brotliDecompressSync=()=>{throw new Error("sin letras")}',
  'node:async_hooks': 'export class AsyncLocalStorage{run(v,f){return f()}getStore(){}}',
};
const r = await cargaEsbuild().build({
  stdin: {contents: ENTRADA, resolveDir: clon, loader: 'js'},
  bundle: true, minify: true, format: 'esm', platform: 'browser', target: 'es2022', charset: 'utf8', legalComments: 'none', write: false,
  banner: {js: `/* Battlemat Atlas (https://github.com/battlecorp/battlemat-atlas), revisión ${REVISION.slice(0, 7)}. Copyright (c) 2026 Battlecorp. Licencia MIT: vendor/battlemat-atlas/LICENSE. Hecho con tools/battlemat-atlas.mjs */`},
  plugins: [{name: 'huecos', setup(b) {
    b.onResolve({filter: /^node:/}, a => ({path: a.path, namespace: 'hueco'}));
    b.onLoad({filter: /.*/, namespace: 'hueco'}, a => ({contents: HUECOS[a.path], loader: 'js'}));
  }}],
});
const f = path.join(RAIZ, 'vendor', 'battlemat-atlas', 'atlas.min.js');
writeFileSync(f, r.outputFiles[0].text);
console.log(`${path.relative(RAIZ, f)}: ${Math.round(r.outputFiles[0].contents.length / 1024)} KB`);
