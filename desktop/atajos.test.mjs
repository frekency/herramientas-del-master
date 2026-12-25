// Atajos globales (desktop/atajos.js): qué combinaciones se admiten, lo guardado y el registro.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const A = createRequire(import.meta.url)('./atajos.js');

test('no admite combinaciones que les quitarían teclas a los demás programas', () => {
  const v = t => { const r = A.revisa(t); return r.ok ? r.tecla : '!' + r.error; };
  assert.deepEqual(['Control+C', 'Shift+A', 'A', 'F5', 'Alt+F4', 'Shift+F5'].map(v), Array(6).fill('!modificadores'));
  assert.equal(v('Control+Alt+E'), '!altgr');
  assert.deepEqual(['Hyper+A', 'Control+Control+F5', 'Control+Alt+Intro', null].map(v), Array(4).fill('!tecla'));
  assert.deepEqual(['F13', 'Alt+Control+Right', 'Control+F5', 'Control+Shift+A', ''].map(v), ['F13', 'Control+Alt+Right', 'Control+F5', 'Control+Shift+A', '']);
});
test('apagados de fábrica; lo dañado vuelve a la de fábrica y una combinación no sirve para dos acciones', () => {
  const d = A.normaliza(null);
  assert.equal(d.on, false);
  assert.deepEqual(d.teclas, A.FABRICA);
  assert.ok(Object.values(A.FABRICA).every(t => A.revisa(t).ok));
  const n = A.normaliza({ on: 1, teclas: { turno: 'F13', telon: 'F13', mudo: '', escena: 'Control+C', otra: 'F14' } });
  assert.deepEqual([n.on, n.teclas.turno, n.teclas.telon, n.teclas.mudo, n.teclas.escena, 'otra' in n.teclas], [false, 'F13', '', '', A.FABRICA.escena, false]);
});
test('registra, avisa de las ocupadas, no repite al mantener pulsada y suelta solo las suyas', () => {
  const reg = new Map(), fuera = [], van = [];
  let t = 1000;
  const g = { register: (k, f) => { if (k === 'F13') return false; if (k === 'F14') throw new Error('x'); reg.set(k, f); return true; }, unregister: k => { fuera.push(k); reg.delete(k); } };
  const a = A.crea(g, k => van.push(k), () => t);
  assert.deepEqual(a.pon({ on: false }), []);
  assert.equal(reg.size, 0);
  assert.deepEqual(a.pon({ on: true, teclas: { turno: 'F13', turnoatras: 'F14' } }), ['turno', 'turnoatras']);
  assert.equal(reg.size, A.ACCIONES.length - 2);
  const f = reg.get(A.FABRICA.telon);
  f(); t += 100; f(); t += 100; f(); t += 400; f();
  assert.deepEqual(van, ['telon', 'telon']);
  a.quita();
  assert.equal(reg.size, 0);
  assert.ok(!fuera.includes('F13'));
});
