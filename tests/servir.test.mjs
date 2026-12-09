// Servidor estático de tools/servir.mjs: tipos MIME, raíz y salida de la carpeta.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { crear } from '../tools/servir.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let srv;
before(async () => { srv = await crear(RAIZ, 0); });
after(async () => { await srv?.cerrar(); });

// http.get en crudo para que «..» no lo normalice el cliente antes de enviarlo.
function pedir(ruta) {
  return new Promise((resolve, reject) => {
    const req = http.get({ host: '127.0.0.1', port: srv.puerto, path: ruta }, (res) => {
      res.resume();
      res.on('end', () => resolve(res));
    });
    req.on('error', reject);
  });
}

function buscarWasm(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { const r = buscarWasm(p); if (r) return r; }
    else if (e.name.endsWith('.wasm')) return p;
  }
  return null;
}

test('la raíz sirve index.html sin caché', async () => {
  const res = await pedir('/');
  assert.equal(res.statusCode, 200);
  assert.match(res.headers['content-type'], /^text\/html/);
  assert.equal(res.headers['cache-control'], 'no-cache');
});

test('dice-box se sirve como JavaScript', async () => {
  const res = await pedir('/vendor/dice-box/dice-box.es.min.js');
  assert.equal(res.statusCode, 200);
  assert.match(res.headers['content-type'], /^text\/javascript/);
});

test('los .wasm de vendor salen como application/wasm', async (t) => {
  const wasm = buscarWasm(path.join(RAIZ, 'vendor'));
  if (!wasm) return t.skip('no hay .wasm en vendor');
  const ruta = '/' + path.relative(RAIZ, wasm).split(path.sep).map(encodeURIComponent).join('/');
  const res = await pedir(ruta);
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['content-type'], 'application/wasm');
});

test('no deja salir de la raíz', async () => {
  for (const ruta of ['/../package.json', '/%2e%2e/package.json', '/..%2fpackage.json', '/%2e%2e%5cpackage.json']) {
    const res = await pedir(ruta);
    assert.ok([403, 404].includes(res.statusCode), `${ruta} → ${res.statusCode}`);
  }
  // Fuera de la raíz de verdad: un archivo del directorio padre no debe servirse nunca.
  const fuera = path.basename(RAIZ);
  const res = await pedir(`/%2e%2e/${encodeURIComponent(fuera)}/package.json`);
  assert.ok([403, 404].includes(res.statusCode));
});

test('una ruta inexistente da 404', async () => {
  const res = await pedir('/no-existe-esto.html');
  assert.equal(res.statusCode, 404);
});
