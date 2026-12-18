// Copia la web (index.html con sus css/ y js/) a desktop/app para empaquetarla.
// No se empaqueta ningún dato: los módulos (también datos/privado/, con copyright y de uso personal) los importa cada usuario.
// Los libros del usuario se importan desde la app y viven en su perfil, no en el instalador. Tampoco tests/ ni tools/.
import { cpSync, rmSync, mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { minificaCarpeta, resumen } from '../tools/minificar.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const out = join(here, 'app');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const EXCLUIR = new Set(['package.json']);
const incluir = f =>
  !EXCLUIR.has(f) && f === 'index.html';

for (const f of readdirSync(root, { withFileTypes: true })) {
  if (f.isFile() && incluir(f.name)) cpSync(join(root, f.name), join(out, f.name));
}
// Archivos de la página separados de index.html (hojas de estilo y scripts clásicos); js/ solo existe cuando ya se ha separado algo
for (const d of ['css', 'js']) {
  if (existsSync(join(root, d))) cpSync(join(root, d), join(out, d), { recursive: true });
}
cpSync(join(here, 'mesa.html'), join(out, 'mesa.html'));
// Dados 3D de la mesa (dice-box, MIT): librería y su tema, sin descargar nada al ejecutar
cpSync(join(root, 'vendor'), join(out, 'vendor'), { recursive: true });

// Al empaquetar (npm run dist*, con --minificar) los css/ y js/ de la copia se minifican; con `npm start` se dejan legibles para depurar.
// El código fuente del repositorio no se toca. Sin esbuild instalado (npm install en la raíz) se copia sin minificar y se avisa.
if (process.argv.includes('--minificar')) {
  const m = minificaCarpeta(out);
  console.log('Minificado:', resumen(m));
  for (const a of m.avisos) console.warn('Aviso:', a);
}

// Sincroniza la versión con el fichero VERSION de la web
const v = readFileSync(join(root, 'VERSION'), 'utf8').trim();
const pkgPath = join(here, 'package.json');
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
if (pkg.version !== v) { pkg.version = v; writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n'); }

console.log('App preparada en', out, '· versión', v);
