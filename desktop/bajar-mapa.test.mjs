// Bajar un mapa de internet para la sección «Mapas» (bajar-mapa.js): a qué direcciones se va y qué se acepta. Sin red.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { bajar, direccionOk, tipoDe } = createRequire(import.meta.url)('./bajar-mapa.js');

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0, 0, 0, 0]);
const web = paginas => { const vistas = []; return { vistas, f: async u => { vistas.push(u); return paginas[u]?.() ?? new Response('', { status: 404 }); } }; };
const imagen = (cuerpo = PNG, tipo = 'application/octet-stream') => () => new Response(cuerpo, { headers: { 'content-type': tipo } });
const salta = a => () => new Response(null, { status: 302, headers: { location: a } });

test('solo direcciones públicas por https', () => {
  for (const u of ['https://i.ejemplo.com/mapa.png?x=1', 'https://ejemplo.com/']) assert.ok(direccionOk(u), u);
  for (const u of ['http://ejemplo.com/a.png', 'https://localhost/a', 'https://127.0.0.1/a', 'https://0x7f000001/a', 'https://[::1]/a', 'https://nas.local/a', 'https://router.lan./a', 'https://u:c@ejemplo.com/a', 'file:///c:/a.png', '', null]) assert.ok(!direccionOk(u), String(u));
});
test('el tipo sale de los primeros bytes, no de lo que diga el servidor', async () => {
  assert.equal(tipoDe(PNG), 'image/png');
  const { f } = web({ 'https://a.es/m': imagen(), 'https://a.es/svg': imagen('<svg xmlns="http://www.w3.org/2000/svg"/>', 'image/png') });
  const r = await bajar('https://a.es/m', f);
  assert.deepEqual([r.ok, r.tipo, r.datos.byteLength], [true, 'image/png', PNG.length]);
  assert.deepEqual(await bajar('https://a.es/svg', f), { ok: false, error: 'tipo' });
});
test('sigue las redirecciones, pero nunca hasta la red de casa ni sin fin', async () => {
  const w = web({ 'https://a.es/1': salta('/2'), 'https://a.es/2': imagen(), 'https://a.es/casa': salta('https://192.168.1.1/x'), 'https://a.es/http': salta('http://a.es/2'), 'https://a.es/bucle': salta('https://a.es/bucle') });
  assert.equal((await bajar('https://a.es/1', w.f)).ok, true);
  assert.deepEqual(await bajar('https://a.es/casa', w.f), { ok: false, error: 'url' });
  assert.deepEqual(await bajar('https://a.es/http', w.f), { ok: false, error: 'url' });
  assert.ok(!w.vistas.some(u => u.includes('192.168')), 'ni siquiera se pide');
  assert.deepEqual(await bajar('https://a.es/bucle', w.f), { ok: false, error: 'servicio' });
});
test('una página, un error del sitio, un archivo enorme o la red caída se distinguen', async () => {
  const { f } = web({ 'https://a.es/web': imagen('<html>', 'text/html; charset=utf-8'), 'https://a.es/enorme': () => new Response(PNG, { headers: { 'content-length': String(1e9) } }) });
  assert.equal((await bajar('https://a.es/web', f)).error, 'pagina');
  assert.equal((await bajar('https://a.es/nada', f)).error, 'servicio');
  assert.equal((await bajar('https://a.es/enorme', f)).error, 'grande');
  assert.equal((await bajar('https://a.es/x', async () => { throw new Error('sin red'); })).error, 'red');
});
test('un vídeo solo se baja si se pide, y solo WebM o MP4', async () => {
  const webm = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0, 0]), mp4 = new Uint8Array([0, 0, 0, 24, ...Buffer.from('ftypisom'), 0]);
  const { f } = web({ 'https://a.es/w': imagen(webm), 'https://a.es/m': imagen(mp4), 'https://a.es/txt': imagen('hola, esto no es un vídeo') });
  assert.deepEqual(await bajar('https://a.es/w', f), { ok: false, error: 'tipo' });
  assert.deepEqual([(await bajar('https://a.es/w', f, true)).tipo, (await bajar('https://a.es/m', f, true)).tipo], ['video/webm', 'video/mp4']);
  assert.deepEqual(await bajar('https://a.es/txt', f, true), { ok: false, error: 'tipo' });
});
