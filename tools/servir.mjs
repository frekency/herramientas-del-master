// Servidor http estático mínimo (sin dependencias) para abrir la app con un clic.
//
// Por qué: los dados 3D (vendor/dice-box) usan módulos ES, fetch y workers, que el
// navegador bloquea al abrir index.html como file:///… Sirviendo la carpeta raíz del
// proyecto por http en la RAÍZ del servidor, /vendor/dice-box/… funciona.
//
// Uso:  node tools/servir.mjs [--puerto=NNNN] [--sin-abrir]   (o variable PORT)
//       npm run servir      ·      doble clic en iniciar-app.bat
//
// OJO, datos: el navegador guarda las campañas, personajes, etc. POR ORIGEN. Lo que
// hay guardado al abrir la app como file:///… NO aparece en http://localhost:8080 (ni
// en otro puerto: cada puerto es otro origen). Para pasar los datos, usa «Copias de
// seguridad» de la app: exportar en file:// e importar en localhost.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.pdf': 'application/pdf',
};

function texto(res, codigo, mensaje) {
  res.writeHead(codigo, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(mensaje);
}

// Devuelve la ruta absoluta dentro de `raiz` o null si se sale de ella.
function resolver(raiz, urlPath) {
  let ruta;
  try {
    ruta = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (ruta.includes('\0')) return null;
  const limpia = ruta.replace(/\\/g, '/');
  if (limpia.split('/').includes('..')) return null; // cualquier «..» (también %2e%2e) → 403
  const absoluta = path.resolve(raiz, '.' + path.posix.normalize('/' + limpia));
  if (absoluta !== raiz && !absoluta.startsWith(raiz + path.sep)) return null;
  return absoluta;
}

function atender(raiz, req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return texto(res, 405, 'Método no permitido');
  }
  // Se usa la ruta cruda: «..» (también codificado) se comprueba en resolver().
  let urlPath = (req.url || '/').split('?')[0].split('#')[0];
  if (urlPath === '/' || urlPath === '') urlPath = '/index.html';
  if (urlPath === '/mesa.html') urlPath = '/desktop/mesa.html';   // en la web compilada está en la raíz (tools/compilar-web.mjs)

  const absoluta = resolver(raiz, urlPath);
  if (!absoluta) return texto(res, 403, 'Prohibido');

  fs.stat(absoluta, (err, st) => {
    if (err) return texto(res, 404, 'No encontrado');
    let archivo = absoluta;
    if (st.isDirectory()) {
      // Sin listado: solo se sirve el index.html de la carpeta, si lo hay.
      archivo = path.join(absoluta, 'index.html');
      if (!fs.existsSync(archivo)) return texto(res, 404, 'No encontrado');
    }
    fs.stat(archivo, (err2, st2) => {
      if (err2 || !st2.isFile()) return texto(res, 404, 'No encontrado');
      const tipo = MIME[path.extname(archivo).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, {
        'Content-Type': tipo,
        'Content-Length': st2.size,
        'Cache-Control': 'no-cache',
      });
      if (req.method === 'HEAD') return res.end();
      const flujo = fs.createReadStream(archivo);
      flujo.on('error', () => res.destroy());
      flujo.pipe(res);
    });
  });
}

/**
 * Crea el servidor y lo pone a escuchar en 127.0.0.1.
 * Si el puerto está ocupado prueba los siguientes (hasta `intentos` veces).
 * Con puerto 0, el sistema elige uno libre.
 * @returns {Promise<{servidor: http.Server, puerto: number, url: string, cerrar: () => Promise<void>}>}
 */
export function crear(raiz = RAIZ, puerto = 8080, { intentos = 10 } = {}) {
  const raizAbs = path.resolve(raiz);
  const servidor = http.createServer((req, res) => atender(raizAbs, req, res));
  return new Promise((resolve, reject) => {
    let intento = 0;
    const probar = (p) => {
      const alError = (err) => {
        servidor.off('listening', alEscuchar);
        if (err.code === 'EADDRINUSE' && puerto !== 0 && intento < intentos - 1) {
          intento++;
          console.log(`El puerto ${p} está ocupado; pruebo el ${p + 1}…`);
          probar(p + 1);
        } else {
          reject(err);
        }
      };
      const alEscuchar = () => {
        servidor.off('error', alError);
        const real = servidor.address().port;
        resolve({
          servidor,
          puerto: real,
          url: `http://localhost:${real}/`,
          cerrar: () => new Promise((r) => { servidor.closeAllConnections?.(); servidor.close(() => r()); }),
        });
      };
      servidor.once('error', alError);
      servidor.once('listening', alEscuchar);
      servidor.listen(p, HOST);
    };
    probar(puerto);
  });
}

function abrirNavegador(url) {
  let cmd, args;
  if (process.platform === 'win32') { cmd = 'cmd'; args = ['/c', 'start', '""', url]; }
  else if (process.platform === 'darwin') { cmd = 'open'; args = [url]; }
  else { cmd = 'xdg-open'; args = [url]; }
  try {
    const hijo = spawn(cmd, args, { detached: true, stdio: 'ignore', windowsVerbatimArguments: process.platform === 'win32' });
    hijo.on('error', () => console.log('No he podido abrir el navegador; abre la dirección a mano.'));
    hijo.unref();
  } catch {
    console.log('No he podido abrir el navegador; abre la dirección a mano.');
  }
}

async function principal() {
  const argPuerto = process.argv.find((a) => a.startsWith('--puerto='));
  const puerto = Number(argPuerto ? argPuerto.split('=')[1] : process.env.PORT || 8080);
  if (!Number.isInteger(puerto) || puerto < 0 || puerto > 65535) {
    console.error('Puerto no válido. Usa --puerto=NNNN (por ejemplo --puerto=8080).');
    process.exit(1);
  }
  try {
    const { url } = await crear(RAIZ, puerto);
    console.log('');
    console.log('Herramientas del Máster en marcha:');
    console.log(`  ${url}`);
    console.log('');
    console.log('Ojo: los datos guardados al abrir la app como archivo (file:///) no salen aquí;');
    console.log('pásalos con «Copias de seguridad» (exportar allí e importar aquí).');
    console.log('');
    console.log('Pulsa Ctrl+C para parar.');
    if (!process.argv.includes('--sin-abrir')) abrirNavegador(url);
  } catch (err) {
    console.error(`No he podido arrancar el servidor: ${err.message}`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  principal();
}
