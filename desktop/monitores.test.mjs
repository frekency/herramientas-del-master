// La medida real de cada monitor (desktop/monitores.js): la ficha EDID que guarda Windows y cuándo no hay que fiarse de ella.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const M = createRequire(import.meta.url)('./monitores.js');

// ficha inventada: 1920 × 1080, nombre «PRUEBA», mm × mmAlto
function edid(mm, mmAlto, nombre = 'PRUEBA', w = 1920, h = 1080) {
  const b = Buffer.alloc(128); b.writeUInt32BE(0x00ffffff, 0); b.writeUInt32BE(0xffffff00, 4);
  b.writeUInt16LE(14850, 54); b[56] = w & 255; b[58] = (w >> 8) << 4; b[59] = h & 255; b[61] = (h >> 8) << 4;
  b[66] = mm & 255; b[67] = mmAlto & 255; b[68] = (mm >> 8) << 4 | mmAlto >> 8;
  b[75] = 0xfc; b.write((nombre + '\n').padEnd(13), 77, 'latin1');
  return b.toString('hex').toUpperCase();
}
const reg = (...l) => l.map(x => '    EDID    REG_BINARY    ' + x).join('\r\n');
const pant = (o = {}) => ({ label: 'PRUEBA', scaleFactor: 1, rotation: 0, bounds: { width: 1920, height: 1080 }, ...o });

test('lee nombre, resolución y milímetros, y no repite el mismo monitor', () => {
  assert.deepEqual(M.deRegistro(reg(edid(544, 303), edid(544, 303))), [{ nombre: 'PRUEBA', w: 1920, h: 1080, mm: 544, mmAlto: 303 }]);
  assert.deepEqual(M.deRegistro('nada'), []);
  assert.equal(M.leerEdid('00FF'), null);
});
test('la medida sale por el nombre, también con escala de Windows y con la pantalla girada', () => {
  const F = M.deRegistro(reg(edid(544, 303)));
  assert.equal(M.medida(pant(), F).cm, 54.4);
  assert.equal(M.medida(pant({ scaleFactor: 1.5, bounds: { width: 1280, height: 720 } }), F).w, 1920);
  assert.equal(M.medida(pant({ rotation: 90, bounds: { width: 1080, height: 1920 } }), F).cm, 30.3);
});
test('una medida de relleno o con otra forma no se cree; la escrita a mano manda', () => {
  const F = M.deRegistro(reg(edid(1600, 900)));
  assert.equal(M.medida(pant(), F).cm, 0);
  assert.equal(M.medida(pant(), M.deRegistro(reg(edid(400, 400)))).cm, 0);
  const r = M.medida(pant(), F, { 'PRUEBA|1920x1080': 121.8 });
  assert.deepEqual([r.cm, r.fuente, r.alto], [121.8, 'mano', 68.51]);
});
