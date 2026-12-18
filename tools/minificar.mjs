// Minifica los css/ y js/ de una carpeta YA COPIADA (dist-web/ o desktop/app/): nunca toca el código fuente del repositorio.
//
// Cada archivo se minifica por separado y conserva su ruta, así que index.html, js/main.js (la cadena de importaciones) y la lista de precarga de
// sw.js siguen valiendo tal cual. Dos casos de JS:
//   · módulo ES (tiene import/export): se minifica como módulo; los nombres que exporta no cambian (solo los locales y los de nivel superior no exportados).
//   · script clásico (js/core/*, idioma.js, pwa.js…): sus funciones y variables de nivel superior son GLOBALES que usan otros archivos, así que
//     esbuild no las renombra (sin «format» asume ámbito global); solo se renombran los locales de cada función.
// Los comentarios y el espaciado desaparecen; los textos (claves del idioma, atributos data-*, clases) no se tocan.
// Si «esbuild» no está instalado (npm install en la raíz), no se minifica y se avisa: la web y la app funcionan igual, solo pesan más.
//
// Uso desde código:  const r = minificaCarpeta('dist-web');  → {minificados, antes, despues, avisos}
// Uso suelto:        node tools/minificar.mjs <carpeta>

import {readFileSync, writeFileSync, readdirSync, existsSync} from 'node:fs';
import {join, resolve, dirname, relative, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const AQUI = dirname(fileURLToPath(import.meta.url));
const lista = d => readdirSync(d, {withFileTypes: true}).flatMap(f => f.isDirectory() ? lista(join(d, f.name)) : [join(d, f.name)]);

// esbuild de la raíz del proyecto o, en su defecto, el de desktop/ (por si solo se instaló allí)
export function cargaEsbuild() {
  for (const base of [join(AQUI, '..'), join(AQUI, '..', 'desktop')]) {
    try { return createRequire(join(base, 'package.json'))('esbuild'); } catch { /* siguiente */ }
  }
  return null;
}

const esModulo = t => /^\s*(import|export)\b/m.test(t);

export function minificaCarpeta(carpeta, {carpetas = ['css', 'js']} = {}) {
  const esbuild = cargaEsbuild();
  const r = {minificados: 0, antes: 0, despues: 0, avisos: []};
  if (!esbuild) { r.avisos.push('esbuild no está instalado (npm install en la raíz del proyecto): se copia sin minificar'); return r; }
  const raiz = resolve(carpeta);
  for (const c of carpetas) {
    const d = join(raiz, c);
    if (!existsSync(d)) continue;
    for (const f of lista(d)) {
      const css = f.endsWith('.css'), js = f.endsWith('.js');
      if (!css && !js) continue;
      const t = readFileSync(f, 'utf8');
      try {
        const o = css
          ? {loader: 'css', minify: true, legalComments: 'none'}
          : {loader: 'js', minify: true, legalComments: 'none', ...(esModulo(t) ? {format: 'esm'} : {})};
        const m = esbuild.transformSync(t, o).code;
        if (m.length >= t.length) continue;   // no ganaría nada (archivos diminutos)
        writeFileSync(f, m);
        r.minificados++; r.antes += Buffer.byteLength(t); r.despues += Buffer.byteLength(m);
      } catch (e) {
        r.avisos.push(`${relative(raiz, f).split(sep).join('/')}: no se minifica (${String(e.message).split('\n')[0]})`);
      }
    }
  }
  return r;
}

export const resumen = r => r.minificados
  ? `${r.minificados} archivos minificados · ${(r.antes / 1048576).toFixed(2)} MB → ${(r.despues / 1048576).toFixed(2)} MB (−${Math.round(100 - 100 * r.despues / r.antes)} %)`
  : 'sin minificar';

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const carpeta = process.argv[2];
  if (!carpeta) { console.error('Uso: node tools/minificar.mjs <carpeta con css/ y js/>'); process.exit(1); }
  const r = minificaCarpeta(carpeta);
  console.log(resumen(r));
  for (const a of r.avisos) console.warn('Aviso: ' + a);
}
