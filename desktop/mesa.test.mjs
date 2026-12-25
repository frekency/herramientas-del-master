import { test } from 'node:test';
import assert from 'node:assert/strict';
import Module, { createRequire } from 'node:module';
const { validar, validarAccion } = createRequire(import.meta.url)('./mesa.js');

test('imagen: solo data: png/jpeg/webp', () => {
  assert.deepEqual(validar({ tipo: 'imagen', src: 'data:image/png;base64,AAAA', titulo: 'Mapa' }), { tipo: 'imagen', src: 'data:image/png;base64,AAAA', titulo: 'Mapa' });
  for (const src of ['data:image/svg+xml;base64,AAAA', 'javascript:alert(1)', 'https://x.test/a.png', 'file:///c:/a.png', 'data:text/html;base64,AAAA', 5, null])
    assert.equal(validar({ tipo: 'imagen', src }), null, String(src));
  assert.equal(validar({ tipo: 'imagen', src: 'data:image/png;base64,' + 'A'.repeat(6_000_001) }), null);
});

test('imagen: el título se recorta y debe ser texto', () => {
  assert.equal(validar({ tipo: 'imagen', src: 'data:image/png;base64,AAAA', titulo: 'x'.repeat(500) }).titulo.length, 200);
  assert.equal(validar({ tipo: 'imagen', src: 'data:image/png;base64,AAAA', titulo: { a: 1 } }).titulo, '');
});

test('iniciativa: solo nombre, turno, caído y color; nada más pasa', () => {
  const v = validar({ tipo: 'iniciativa', abrir: 1, activo: true, ronda: 3.7, lista: [
    { n: 'Lyra', actual: true, color: '#3d7bd9', hp: 12, ac: 15, notas: 'secreto' },
    { n: 'Goblin', caido: 1, color: 'red' }, { n: '' }, null, 'x'] });
  assert.deepEqual(v, { tipo: 'iniciativa', abrir: true, activo: true, ronda: 3, cuenta: null, lista: [
    { n: 'Lyra', actual: true, caido: false, color: '#3d7bd9', tok: '', oculto: false },
    { n: 'Goblin', actual: false, caido: true, color: '#888888', tok: '', oculto: false }] });
  assert.ok(!JSON.stringify(v).includes('secreto'));
});

const PNG = 'data:image/png;base64,iVBORw0KGgo=';
test('iniciativa: una criatura oculta sale como «Enemigo oculto», sin nombre, token ni estado', () => {
  const v = validar({ tipo: 'iniciativa', lista: [
    { n: 'Dragón rojo antiguo', oculto: true, caido: true, color: '#d0453c', tok: PNG, hp: 546, ac: 22, debilidades: ['frío'] },
    { n: 'Lyra', tok: PNG, color: '#3d7bd9' }] });
  assert.deepEqual(v.lista[0], { n: 'Enemigo oculto', actual: false, caido: false, color: '#888888', tok: '', oculto: true });
  assert.equal(v.lista[1].tok, PNG);
  const s = JSON.stringify(v);
  for (const x of ['Dragón', '546', 'debilidades', 'frío']) assert.ok(!s.includes(x), x);
  assert.equal(validar({ tipo: 'iniciativa', lista: [{ n: 'A', tok: 'data:text/html;base64,AAAA' }] }).lista[0].tok, '', 'solo imágenes data:');
});

test('ambiente: sin vídeo ni sonido por defecto; el volumen se acota y un sonido sin audio no llega activo', () => {
  const c = validar({ tipo: 'escena', capas: [{ tipo: 'ambiente', volumen: -5 }, { tipo: 'ambiente', sonido: 'si', efecto: 'lluvia' }, { tipo: 'ambiente', sonido: true, volumen: 700 }] }).capas;
  assert.deepEqual([c[0].visual, c[0].vsrc, c[0].sonido, c[0].volumen, c[0].audio], ['', '', false, 0, '']);
  assert.equal(c[1].sonido, false);
  assert.equal(c[2].sonido, false, 'pedir sonido sin tener audio no deja nada sonando');
  assert.equal(c[2].volumen, 100);
  for (const k of ['efecto', 'intensidad']) assert.ok(!(k in c[1]), 'los efectos de código ya no existen: ' + k);
  assert.notEqual(c[1].fuente, 'generado');
});

test('ambiente: la mezcla solo puede ser normal o pantalla', () => {
  const f = o => validar({ tipo: 'escena', capas: [{ tipo: 'ambiente', ...o }] }).capas[0].mezcla;
  assert.deepEqual([f({}), f({ mezcla: 'pantalla' }), f({ mezcla: 'difference' }), f({ mezcla: 5 })], ['normal', 'pantalla', 'normal', 'normal']);
});

test('ambiente: el sonido solo admite enlaces https o archivos de audio de la carpeta del usuario', () => {
  const f = o => validar({ tipo: 'escena', capas: [{ tipo: 'ambiente', sonido: true, ...o }] }).capas[0];
  assert.deepEqual([f({}).fuente, f({}).audio], ['', '']);
  const r = f({ fuente: 'url', url: 'https://ice1.somafm.com/dronezone-128-mp3' });
  assert.deepEqual([r.fuente, r.audio, r.sonido], ['url', 'https://ice1.somafm.com/dronezone-128-mp3', true]);
  for (const u of ['http://x.com/a.mp3', 'javascript:alert(1)', 'file:///c:/secreto.mp3', 'https://a b.com/x', 'https://x', 'data:audio/mp3;base64,AAAA', 'https://x.com/"onerror=1', 'https://' + 'a'.repeat(500) + '.com'])
    assert.deepEqual([f({ fuente: 'url', url: u }).fuente, f({ fuente: 'url', url: u }).audio], ['', ''], u);
  const a = f({ fuente: 'archivo', archivo: 'Lluvia fuerte (1).mp3' });
  assert.deepEqual([a.fuente, a.audio], ['archivo', 'app://local/__audios/Lluvia%20fuerte%20(1).mp3']);
  for (const n of ['../a.mp3', 'sub/a.mp3', 'a\\b.mp3', '.oculto.mp3', 'a.exe', 'a.mp3.exe', 'a.mp4', '', 5, null])
    assert.equal(f({ fuente: 'archivo', archivo: n }).fuente, '', String(n));
  assert.equal(f({ fuente: 'raro', url: 'https://x.com/a.mp3' }).audio, '');
});

test('ambiente: el vídeo o la imagen animada solo admiten enlaces https o archivos de vídeo e imagen de la carpeta', () => {
  const f = o => validar({ tipo: 'escena', capas: [{ tipo: 'ambiente', ...o }] }).capas[0];
  const v = f({ visual: 'url', vurl: 'https://cdn.ejemplo.com/lluvia.mp4?x=1' });
  assert.deepEqual([v.visual, v.vsrc, v.vtipo], ['url', 'https://cdn.ejemplo.com/lluvia.mp4?x=1', 'video']);
  assert.equal(f({ visual: 'url', vurl: 'https://cdn.ejemplo.com/nieve.gif' }).vtipo, 'imagen');
  assert.equal(f({ visual: 'url', vurl: 'https://cdn.ejemplo.com/niebla.webp?v=2' }).vtipo, 'imagen');
  for (const u of ['http://x.com/a.mp4', 'javascript:alert(1)', 'file:///c:/a.mp4', 'data:video/mp4;base64,AAAA', 'https://x', 'https://a b.com/x.mp4'])
    assert.deepEqual([f({ visual: 'url', vurl: u }).visual, f({ visual: 'url', vurl: u }).vsrc], ['', ''], u);
  const a = f({ visual: 'archivo', varchivo: 'Niebla densa.webm' });
  assert.deepEqual([a.visual, a.vsrc, a.vtipo], ['archivo', 'app://local/__audios/Niebla%20densa.webm', 'video']);
  assert.equal(f({ visual: 'archivo', varchivo: 'brasas.gif' }).vtipo, 'imagen');
  for (const n of ['../a.mp4', 'sub/a.mp4', 'a\\b.mp4', '.oculto.mp4', 'a.exe', 'a.mp4.exe', 'a.mp3', '', 5, null])
    assert.equal(f({ visual: 'archivo', varchivo: n }).visual, '', String(n));
});

test('pantalla de carga: imagen data:, texto acotado, movimiento conocido y el mismo filtro de vídeo y sonido que el ambiente', () => {
  const f = o => validar({ tipo: 'escena', capas: [{ tipo: 'carga', ...o }] }).capas[0], P = 'data:image/png;base64,AAAA';
  const v = f({});
  assert.deepEqual([v.src, v.t, v.mov, v.dado, v.unavez, v.vsrc, v.sonido], ['', '', '', false, false, '', false]);
  const c = f({ src: P, nid: 'secreto', t: 'x'.repeat(300), mov: 'izq', dado: true, unavez: true, visual: 'archivo', varchivo: 'hojas.webm', sonido: true, fuente: 'url', url: 'https://x.com/bosque.mp3' });
  assert.deepEqual([c.src, c.t.length, c.mov, c.dado, c.unavez, c.vsrc, c.vtipo, c.audio, c.sonido], [P, 200, 'izq', true, true, 'app://local/__audios/hojas.webm', 'video', 'https://x.com/bosque.mp3', true]);
  assert.ok(!('nid' in c));
  const m = f({ src: 'https://x.com/a.png', mov: 'girar', visual: 'archivo', varchivo: '../a.mp4', sonido: true, fuente: 'url', url: 'http://x.com/a.mp3' });
  assert.deepEqual([m.src, m.mov, m.vsrc, m.audio, m.sonido], ['', '', '', '', false]);
});

test('mapa de combate: cuadrícula acotada, fichas validadas y las ocultas no llegan nunca', () => {
  const e = validar({ tipo: 'escena', aspecto: 'auto', capas: [{ tipo: 'mapa', id: 'm', x: 0, y: 0, w: 100, h: 100, celda: 99, pantalla: 5, cuadOp: 9, fondo: 'verde',
    tokens: [{ id: 'a', x: 3, y: 4, tam: 2, n: 'Orco', color: '#d0453c', src: PNG, hp: 50 },
      { id: 'b', x: 1, y: 1, n: 'Asesino oculto', oculto: true, src: PNG }, null, { id: 'c', x: 9999, tam: 99, src: 'http://x/y.png' }] }] });
  const m = e.capas[0];
  assert.equal(e.aspecto, 'auto');
  assert.deepEqual([m.celda, m.pantalla, m.cuadOp, m.fondo], [20, 15, 1, '#2b2f26']);
  assert.deepEqual(m.tokens.map(t => t.id), ['a', 'c'], 'la ficha oculta se descarta');
  assert.deepEqual([m.tokens[1].x, m.tokens[1].tam, m.tokens[1].src], [400, 8, '']);
  assert.ok(!JSON.stringify(e).includes('Asesino') && !JSON.stringify(e).includes('hp'));
  assert.equal(validar({ tipo: 'escena', aspecto: 'raro', capas: [] }).aspecto, '16:9');
  const i = validar({ tipo: 'escena', capas: [{ tipo: 'iniciativa', orient: 'h', tokens: false }, { tipo: 'iniciativa', orient: 'x' }] }).capas;
  assert.deepEqual([i[0].orient, i[0].tokens, i[1].orient, i[1].tokens], ['h', false, 'v', true]);
});

test('mapa táctico de Combate: tablero acotado, enlace https, mediciones, turno y caído; las ocultas no llegan nunca', () => {
  const tac = { w: 2800, h: 1960, casilla: 70, ox: 0, oy: 0, cols: 40, filas: 28, x0: .25, y0: .25, x1: .75, y1: .75, real: true };
  const capa = c => validar({ tipo: 'escena', capas: [{ tipo: 'mapa', id: 'm', x: 0, y: 0, w: 100, h: 100, tac, ...c }] }).capas[0];
  const m = capa({ src: 'https://x.y/a.png', areas: PNG, titulo: 'Cripta', tokens: [{ id: 'a', x: 1, y: 2, n: '', ini: 'GOBL', turno: true, caido: 1, hp: 9 }, { id: 'b', n: 'Secreto', oculto: true }] });
  assert.deepEqual(m.tac, tac);
  assert.deepEqual([m.src, m.areas, m.titulo], ['https://x.y/a.png', PNG, 'Cripta']);
  assert.deepEqual([m.tokens.length, m.tokens[0].ini, m.tokens[0].turno, m.tokens[0].caido], [1, 'GOB', true, false]);
  assert.ok(!JSON.stringify(m).includes('Secreto') && !JSON.stringify(m).includes('hp'));
  assert.deepEqual((({ x0, y0, x1, y1 }) => [x0, y0, x1, y1])(capa({ tac: { ...tac, x0: .9, x1: .1 } }).tac), [0, 0, 1, 1], 'una zona imposible es el mapa entero');
  assert.deepEqual([capa({ src: 'http://x.y/a.png' }).src, capa({ areas: 'https://x.y/a.png' }).areas], ['', '']);
  assert.deepEqual([capa({ leyenda: PNG }).leyenda, capa({ leyenda: 'https://x.y/a.png' }).leyenda, capa({ leyEn: 'no' }).leyEn, capa({ leyEn: 'x' }).leyEn], [PNG, '', 'no', 'se']);
  assert.equal(capa({ tac: null, src: 'https://x.y/a.png' }).src, '', 'un mapa suelto solo admite imágenes incrustadas');
});

test('mapa táctico: la niebla solo entra en base64 acotada y el hueco de los personajes llega como sí o no', () => {
  const tac = { w: 2800, h: 1960, casilla: 70, ox: 0, oy: 0, cols: 40, filas: 28, x0: 0, y0: 0, x1: 1, y1: 1, real: false };
  const capa = (t, tokens = []) => validar({ tipo: 'escena', capas: [{ tipo: 'mapa', id: 'm', x: 0, y: 0, w: 100, h: 100, tac: { ...tac, ...t }, tokens }] }).capas[0];
  assert.equal(capa({ niebla: 'AAD/+w==' }).tac.niebla, 'AAD/+w==');
  for (const n of ['<img>', 'A'.repeat(8004), 5, null]) assert.ok(!('niebla' in capa({ niebla: n }).tac), String(n).slice(0, 9));
  assert.equal(capa({ sombra: PNG }).tac.sombra, PNG, 'la visión y la luz, una imagen incrustada y pequeña');
  for (const n of ['<img>', 'AAD/+w==', 'https://x.y/a.png', PNG + 'A'.repeat(600_001), '', 5, null]) assert.ok(!('sombra' in capa({ sombra: n }).tac), String(n).slice(0, 9));
  assert.deepEqual(capa({}, [{ id: 'a', hueco: true }, { id: 'b', hueco: 'si' }]).tokens.map(t => t.hueco), [true, false]);
  assert.deepEqual(capa({}, [{ id: 'a', dir: 450.2, mnt: 'm' }, { id: 'b', dir: 'x', mnt: 'coche' }, { id: 'c', dir: 90, oculto: true }]).tokens.map(t => [t.id, t.dir, t.mnt]), [['a', 90, 'm'], ['b', undefined, undefined]], 'hacia dónde mira, en grados, y si es montura; de una oculta, nada');
});

test('mapa táctico: lo que se mueve y su resplandor llegan acotados, y lo que no se entiende no entra', () => {
  const tac = { w: 2800, h: 1960, casilla: 70, ox: 0, oy: 0, cols: 40, filas: 28, x0: 0, y0: 0, x1: 1, y1: 1, real: false };
  const capa = (vivo, t = {}) => validar({ tipo: 'escena', capas: [{ tipo: 'mapa', id: 'm', x: 0, y: 0, w: 100, h: 100, tac: { ...tac, ...t }, tokens: [], vivo }] }).capas[0];
  const v = { est: 'color', ob: [['hoguera', 2.5, 3.5, 1, 0, 1, 0]], fx: [['fuego', [1, 1, 2, 1]], ['zona', [4, 4], '#8e44ad']] };
  assert.deepEqual(capa(v).vivo, v);
  assert.deepEqual(capa({ ob: [['<img>', 1, 1], 5, ['arbol', 9999, 'x', 99, 0, 7, 'si']], fx: [['fuego', 'x'], ['zona', [1, 1], 'url(x)']] }).vivo, { est: 'tinta', ob: [['arbol', 401, 0, 12, 0, 1, 1]], fx: [['zona', [1, 1]]] });
  for (const n of [null, 5, {}, { ob: 'x' }]) assert.ok(!('vivo' in capa(n)));
  assert.deepEqual(capa(v, { lumbre: [PNG, '', 'https://x.y/a.png', PNG] }).tac.lumbre, [PNG, '', '']);
  assert.ok(!('lumbre' in capa(v, { lumbre: ['', 5] }).tac));
});

test('mapa táctico: los objetos que son una imagen entran por enlace https o incrustados, y con sitio y tamaño acotados', () => {
  const tac = { w: 2800, h: 1960, casilla: 70, ox: 0, oy: 0, cols: 40, filas: 28, x0: 0, y0: 0, x1: 1, y1: 1, real: false };
  const capa = imgs => validar({ tipo: 'escena', capas: [{ tipo: 'mapa', id: 'm', x: 0, y: 0, w: 100, h: 100, tac, tokens: [], imgs }] }).capas[0];
  assert.deepEqual(capa([{ src: 'https://x.y/a.gif', o: [[1.5, 2, 3, 90], 'x', [9999, 'x', 99, -5]], n: 'secreto' }, { src: PNG, o: [[1, 1, 1, 0]] }]).imgs, [{ src: 'https://x.y/a.gif', o: [[1.5, 2, 3, 90], [440, 0, 48, 0]] }, { src: PNG, o: [[1, 1, 1, 0]] }]);
  for (const src of ['http://x.y/a.gif', 'javascript:alert(1)', 'https://x.y/a"b', 'data:image/svg+xml;base64,AAAA', 5]) assert.ok(!('imgs' in capa([{ src, o: [[1, 1, 1, 0]] }])), String(src));
  assert.ok(!('imgs' in capa('x')));
});

test('mapa táctico: los vídeos del mapa entran por enlace https o de la carpeta, y con sitio y mezcla acotados', () => {
  const tac = { w: 2800, h: 1960, casilla: 70, ox: 0, oy: 0, cols: 40, filas: 28, x0: 0, y0: 0, x1: 1, y1: 1, real: false };
  const capa = med => validar({ tipo: 'escena', capas: [{ tipo: 'mapa', id: 'm', x: 0, y: 0, w: 100, h: 100, tac, tokens: [], med }] }).capas[0];
  const m = capa({ fondo: [{ src: 'https://x.y/a.mp4', v: 1, x: 0, y: 0, w: 100, h: 100, f: 'fill', n: 'secreto' }], medio: [{ src: 'a:mi hoguera.webm', v: 1, x: 'x', y: 9999, w: 0, h: 5, g: 90, o: 7, f: 'otra', m: 'otra', rep: 1 }], sobre: [{ src: 'https://x.y/l.gif', o: 0.5, m: 'pantalla', f: 'cover' }], q: 1 }).med;
  assert.deepEqual(m, { fondo: [{ src: 'https://x.y/a.mp4', v: 1, x: 0, y: 0, w: 100, h: 100, g: 0, o: 1, f: 'fill' }], medio: [{ src: 'app://local/__audios/mi%20hoguera.webm', v: 1, x: 0, y: 400, w: 0.05, h: 5, g: 90, o: 1, f: 'contain', rep: 1 }],
    sobre: [{ src: 'https://x.y/l.gif', x: 0, y: 0, w: 100, h: 100, g: 0, o: 0.5, m: 'pantalla', f: 'cover' }], q: 1 });
  for (const src of ['http://x.y/a.mp4', 'javascript:alert(1)', 'a:../x.mp4', 'a:.oculto.mp4', 'a:programa.exe', 'data:video/mp4;base64,AAAA', 5]) assert.ok(!('med' in capa({ fondo: [{ src }] })), String(src));
  assert.ok(!('med' in capa('x')) && !('med' in capa(null)));
});

test('iniciativa: tope de filas y ronda acotada', () => {
  const v = validar({ tipo: 'iniciativa', ronda: 1e9, lista: Array.from({ length: 500 }, (_, i) => ({ n: 'c' + i })) });
  assert.equal(v.lista.length, 80);
  assert.equal(v.ronda, 9999);
});

test('tipos desconocidos o basura se rechazan; limpiar pasa', () => {
  assert.equal(validar({ tipo: 'script' }), null);
  assert.equal(validar(null), null);
  assert.equal(validar('x'), null);
  assert.deepEqual(validar({ tipo: 'limpiar' }), { tipo: 'limpiar' });
});

test('aviso: texto y título acotados; vacío se rechaza', () => {
  assert.deepEqual(validar({ tipo: 'aviso', titulo: 'Derrumbe', texto: 'El techo cruje' }), { tipo: 'aviso', titulo: 'Derrumbe', texto: 'El techo cruje' });
  assert.equal(validar({ tipo: 'aviso', texto: 'x'.repeat(900) }).texto.length, 400);
  assert.equal(validar({ tipo: 'aviso', titulo: 'y'.repeat(300) }).titulo.length, 80);
  assert.equal(validar({ tipo: 'aviso', texto: '  ', titulo: '' }), null);
  assert.equal(validar({ tipo: 'aviso', texto: { a: 1 } }), null);
});

test('iniciativa: la cuenta atrás es opcional y solo lleva etiqueta, segundos y pausa', () => {
  const v = validar({ tipo: 'iniciativa', lista: [], cuenta: { n: 'La cueva aguanta', seg: 125.9, pausa: 1, secreto: 'x' } });
  assert.deepEqual(v.cuenta, { n: 'La cueva aguanta', seg: 125, pausa: true });
  assert.equal(validar({ tipo: 'iniciativa', lista: [] }).cuenta, null);
  assert.equal(validar({ tipo: 'iniciativa', lista: [], cuenta: { seg: 'x' } }).cuenta, null);
  assert.equal(validar({ tipo: 'iniciativa', lista: [], cuenta: { seg: -50 } }).cuenta.seg, 0);
  assert.equal(validar({ tipo: 'iniciativa', lista: [], cuenta: { seg: 1e9 } }).cuenta.seg, 86400);
  assert.equal(validar({ tipo: 'iniciativa', lista: [], cuenta: 'x' }).cuenta, null);
});

test('cuentas: máximo ocho, solo etiqueta, segundos, pausa y fin', () => {
  const v = validar({ tipo: 'cuentas', lista: [{ n: 'Trampa', seg: 90.7, pausa: 1, fin: 0, x: 'secreto' }, { n: 'a'.repeat(200), seg: -5 }, null, { seg: 'x' }, { n: 'e' }, ...Array(6).fill({ n: 'z' })] });
  assert.equal(v.lista.length, 8);
  assert.deepEqual(v.lista[0], { id: '', n: 'Trampa', seg: 90, pausa: true, fin: false });
  assert.equal(validar({ tipo: 'cuentas', lista: [{ id: 'ab12', n: 'x', seg: 5 }, { id: '<x>', n: 'y', seg: 5 }] }).lista.map(c => c.id).join('|'), 'ab12|');
  assert.equal(v.lista[1].n.length, 60);assert.equal(v.lista[1].seg, 0);
  assert.equal(validar({ tipo: 'cuentas', lista: [{ n: 'x', seg: 1e9 }] }).lista[0].seg, 86400);
  assert.deepEqual(validar({ tipo: 'cuentas' }), { tipo: 'cuentas', lista: [] });
  assert.ok(!JSON.stringify(v).includes('secreto'));
});

// ---- escenas ----
test('escena: capas válidas con posición y tamaño acotados', () => {
  const v = validar({ tipo: 'escena', nombre: 'Taberna', fondo: '#112233', capas: [
    { id: 'a', tipo: 'imagen', src: PNG, x: 10, y: 20, w: 50, h: 60, ajuste: 'cubrir', titulo: 'Mapa' },
    { id: 'b', tipo: 'texto', t: 'Hola', tam: 8, color: '#fff', alin: 'der', fuente: 'serif', negrita: true, x: 0, y: 0, w: 100, h: 10 },
    { id: 'c', tipo: 'iniciativa', x: 70, y: 0, w: 30, h: 100 },
    { id: 'd', tipo: 'cuentas', x: 70, y: 80, w: 30, h: 20 },
  ] });
  assert.equal(v.tipo, 'escena');
  assert.equal(v.fondo, '#112233');
  assert.equal(v.capas.length, 4);
  assert.equal(v.capas[0].ajuste, 'cubrir');
  assert.equal(v.capas[1].alin, 'der');
  assert.equal(v.capas[1].fuente, 'serif');
});
test('escena: números fuera de rango se acotan y lo que no es número vuelve al valor por defecto', () => {
  const v = validar({ tipo: 'escena', capas: [{ tipo: 'texto', t: 'x', x: 9999, y: -9999, w: 0, h: 'abc', tam: 1000, op: 7 }] });
  const c = v.capas[0];
  assert.equal(c.x, 150); assert.equal(c.y, -50); assert.equal(c.w, 1); assert.equal(c.h, 50); assert.equal(c.tam, 60); assert.equal(c.op, 1);
});
test('escena: solo pasan imágenes data: y tipos de capa conocidos; el resto se descarta', () => {
  const v = validar({ tipo: 'escena', capas: [
    { tipo: 'imagen', src: 'https://evil.example/x.png' },
    { tipo: 'imagen', src: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' },
    { tipo: 'script', src: PNG },
    { tipo: 'imagen', src: PNG },
    null, 7,
  ] });
  assert.equal(v.capas.length, 1);
  assert.equal(v.capas[0].tipo, 'imagen');
});
test('escena: textos y colores se limpian; nada de HTML ni estilos inventados', () => {
  const v = validar({ tipo: 'escena', fondo: 'url(javascript:alert(1))', capas: [{ tipo: 'texto', t: '<img src=x onerror=1>'.repeat(300), color: 'red;position:fixed', fondo: 'expression(1)', fuente: 'Comic Sans; x', alin: 'abajo' }] });
  assert.equal(v.fondo, '#0b0a09');
  const c = v.capas[0];
  assert.ok(c.t.length <= 2000);
  assert.equal(c.color, '#f1ece0'); assert.equal(c.fondo, ''); assert.equal(c.fuente, 'sans'); assert.equal(c.alin, 'centro');
});
test('escena: tope de capas, ids únicos y campos ajenos descartados', () => {
  const capas = Array.from({ length: 80 }, () => ({ tipo: 'iniciativa', id: 'igual', extra: 'x', datos: { pg: 5 } }));
  const v = validar({ tipo: 'escena', capas });
  assert.equal(v.capas.length, 40);
  assert.equal(new Set(v.capas.map(c => c.id)).size, 40);
  assert.ok(!('extra' in v.capas[0]) && !('datos' in v.capas[0]));
});
test('escena: el peso total de imágenes tiene tope y una escena sin capas es válida', () => {
  const grande = 'data:image/png;base64,' + 'A'.repeat(5_900_000);
  assert.equal(validar({ tipo: 'escena', capas: Array.from({ length: 5 }, () => ({ tipo: 'imagen', src: grande })) }), null);
  assert.deepEqual(validar({ tipo: 'escena', capas: [] }).capas, []);
  assert.equal(validar({ tipo: 'escena', capas: 'no' }), null);
});

test('escena: fondo con degradado e imagen, y cuenta atrás propia de la capa', () => {
  const e = validar({ tipo: 'escena', fondo: '#112233', fondo2: '#445566', ang: 999, fsrc: PNG, fajuste: 'contener', capas: [{ tipo: 'cuentas', x: 1, y: 1, w: 20, h: 20, cid: 'ab12', fin: 'quitar' }, { tipo: 'cuentas', cid: '<x>', fin: 'raro' }] });
  assert.deepEqual([e.fondo, e.fondo2, e.ang, e.fsrc, e.fajuste], ['#112233', '#445566', 360, PNG, 'contener']);
  assert.deepEqual([e.capas[0].cid, e.capas[0].fin, e.capas[1].cid, e.capas[1].fin], ['ab12', 'quitar', '', 'mantener']);
  const n = validar({ tipo: 'escena', fondo2: 'rojo', fsrc: 'http://x/y.png', capas: [] });
  assert.deepEqual([n.fondo2, n.fsrc, n.ang, n.fajuste], ['', '', 180, 'cubrir']);
});

test('telón: se baja con un texto corto y se sube', () => {
  assert.deepEqual(validar({ tipo: 'telon', activo: true, texto: ' Ahora volvemos' }), { tipo: 'telon', activo: true, texto: 'Ahora volvemos' });
  assert.deepEqual(validar({ tipo: 'telon', activo: 'si', texto: 'x'.repeat(300) }).texto.length, 80);
  assert.equal(validar({ tipo: 'telon', activo: 'si' }).activo, false);
});

test('grupo: solo nombres y cifras de los personajes, acotadas y saneadas', () => {
  const v = validar({ tipo: 'grupo', lista: [
    { n: 'Brakka', cls: 'Bárbaro 5', col: '#b3262d', pg: 31.9, max: 52, tmp: -4, ca: 16, agot: 9, notas: 'secreto del máster', dm: ['x'],
      esp: [{ lv: 1, max: 4, uso: 1 }, { lv: 2, max: 0, uso: 0 }, { lv: 12, max: 3, uso: 1 }],
      pacto: { nivel: 3, max: 2, uso: 1, x: 1 }, rec: [{ n: 'Furia', max: 3, uso: 1 }, { n: '', max: 2, uso: 0 }, { n: 'Sin usos', max: 0, uso: 0 }] },
    null, 'x',
  ] });
  assert.equal(v.tipo, 'grupo');
  assert.equal(v.lista.length, 3);
  const j = v.lista[0];
  assert.deepEqual(j, { n: 'Brakka', cls: 'Bárbaro 5', col: '#b3262d', pg: 31, max: 52, tmp: 0, ca: 16, agot: 6,
    esp: [{ lv: 1, max: 4, uso: 1 }, { lv: 9, max: 3, uso: 1 }], pacto: { nivel: 3, max: 2, uso: 1 }, rec: [{ n: 'Furia', max: 3, uso: 1 }] });
  assert.equal('notas' in j || 'dm' in j, false);
  assert.equal(validar({ tipo: 'grupo', lista: Array.from({ length: 30 }, () => ({ n: 'a' })) }).lista.length, 8);
  assert.deepEqual(validar({ tipo: 'grupo' }), { tipo: 'grupo', lista: [] });
});

test('escena: la capa del resumen del grupo guarda qué se enseña y las columnas', () => {
  const e = validar({ tipo: 'escena', capas: [{ tipo: 'grupo', id: 'g', x: 1, y: 2, w: 90, h: 80, pg: false, ca: true, cols: 9 }] });
  const c = e.capas[0];
  assert.equal(c.tipo, 'grupo');
  assert.deepEqual([c.pg, c.esp, c.rec, c.ca, c.cols], [false, true, true, true, 4]);
});

// ===== iniciativa por ventana (mapas tácticos con la mesa «fija»): el reparto del proceso principal, con Electron simulado =====
// Carga main.js de verdad con un «electron» de mentira: las ventanas son objetos que apuntan lo que reciben. Cada carga es un proceso principal nuevo.
const requerir = createRequire(import.meta.url);
function cargarMain(monitores = 1) {
  const canales = {}, ventanas = [];
  let arranque = null;
  class Ventana {
    constructor(op) {
      this.titulo = op && op.title; this.cerrada = false; this.recibido = []; this.ev = {};
      this.webContents = { send: (c, v) => this.recibido.push([c, v]), setWindowOpenHandler() {}, on() {}, isLoading: () => false };
      ventanas.push(this);
    }
    loadURL() {} setMenu() {} getPosition() { return [0, 0]; } setPosition() {} isMinimized() { return !!this.min; } minimize() { this.min = true; } restore() { this.min = false; } show() {} focus() {} getBounds() { return {}; } showInactive() {} isFocused() { return false; }
    setFullScreen(v) { this.completa = v; }
    isDestroyed() { return this.cerrada; }
    on(ev, f) { this.ev[ev] = f; }
    close() { this.cerrada = true; if (this.ev.closed) this.ev.closed(); }
    static getAllWindows() { return ventanas.filter(w => !w.cerrada); }
  }
  const electron = {
    app: { requestSingleInstanceLock: () => true, quit() {}, whenReady: () => ({ then: f => { arranque = f; } }), on() {}, setAsDefaultProtocolClient() {}, getPath: () => '.' },
    BrowserWindow: Ventana, protocol: { registerSchemesAsPrivileged() {}, handle() {} }, net: {}, shell: {}, Menu: { setApplicationMenu() {}, buildFromTemplate: t => ({ t, popup() {} }) }, dialog: {},   // buildFromTemplate: en macOS main.js monta la barra de menús del sistema
    ipcMain: { on: (c, f) => { canales[c] = f; }, handle() {} },
    screen: { on() {}, getDisplayMatching: () => ({ id: 1 }), getAllDisplays: () => Array.from({ length: monitores }, (_, i) => ({ id: i + 1, workArea: { x: i * 1000, y: 0 } })) },
  };
  const original = Module._load;
  Module._load = function (peticion, padre, ...resto) {
    if (peticion === 'electron') return electron;
    if (padre && /main\.js$/.test(padre.filename || '')) {
      if (peticion === './updater') return { registrar() {} };
    }
    if (peticion === 'electron-updater') return { autoUpdater: {} };
    return original.call(this, peticion, padre, ...resto);
  };
  try {
    delete requerir.cache[requerir.resolve('./main.js')];
    requerir('./main.js');
    arranque();
  } finally { Module._load = original; }
  const master = ventanas[0];
  const delMaster = { senderFrame: { url: 'app://local/index.html' }, sender: master.webContents };
  const de = n => ventanas.find(w => w.titulo === 'Mesa ' + n && !w.cerrada) || null;
  const api = {
    enviar: p => canales['mesa:enviar'](delMaster, p),
    abrir: n => canales['mesa:abrir'](delMaster, n),
    cerrar: n => canales['mesa:cerrar'](delMaster, n),
    auto: n => canales['mesa:auto'](delMaster, n),
    cierraMaster: () => master.close(),
    listo: n => canales['mesa:listo']({ sender: de(n).webContents }),
    de,
    /* lo que ha recibido la ventana n desde la última vez que se miró (y lo vacía) */
    recibido: n => { const w = de(n); const r = w ? w.recibido.filter(([c]) => c === 'mesa:mostrar').map(([, v]) => v) : []; if (w) w.recibido.length = 0; return r; },
    estado: () => master.recibido.filter(([c]) => c === 'mesa:estado').map(([, v]) => v),
  };
  api.abierta = n => { api.abrir(n); api.listo(n); api.recibido(n); return de(n); };
  return api;
}
const ORDEN = (n, extra = {}) => ({ tipo: 'iniciativa', activo: true, ronda: 1, lista: [{ n }], ...extra });
const nombresDe = v => v.lista.map(x => x.n).join(',');
const ESCENA = { tipo: 'escena', capas: [{ tipo: 'iniciativa' }] };

test('iniciativa sin ventana o con «todas»: llega a todas las ventanas abiertas, como siempre', () => {
  const M = cargarMain();
  M.abierta(1); M.abierta(2); M.abierta(3);
  M.enviar(ORDEN('A'));
  for (const n of [1, 2, 3]) assert.deepEqual(M.recibido(n).map(nombresDe), ['A'], 'sin ventana, ventana ' + n);
  M.enviar(ORDEN('B', { ventana: 'todas' }));
  for (const n of [1, 2, 3]) assert.deepEqual(M.recibido(n).map(nombresDe), ['B'], 'todas, ventana ' + n);
  assert.equal(M.de(4), null, 'no abre ninguna ventana por su cuenta');
});

test('iniciativa sin «abrir»: una ventana cerrada no se abre', () => {
  const M = cargarMain();
  M.abierta(1);
  M.enviar(ORDEN('A'));
  M.enviar(ORDEN('B', { ventana: 2 }));
  assert.equal(M.de(2), null);
  assert.equal(M.recibido(1).length, 1, 'solo el envío general llegó a la 1');
});

test('iniciativa con una ventana concreta: llega solo a ella y las demás conservan su orden', () => {
  const M = cargarMain();
  M.abierta(1); M.abierta(2); M.abierta(3);
  M.enviar(ORDEN('común'));
  M.recibido(1); M.recibido(2); M.recibido(3);
  M.enviar(ORDEN('fijo', { ventana: 2 }));
  assert.deepEqual(M.recibido(2).map(nombresDe), ['fijo']);
  assert.deepEqual(M.recibido(1), []);
  assert.deepEqual(M.recibido(3), []);
});

test('«excepto»: el orden común no llega a las ventanas que otro mapa tiene fijadas', () => {
  const M = cargarMain();
  M.abierta(1); M.abierta(2); M.abierta(3);
  M.enviar(ORDEN('común', { ventana: 'todas', excepto: [2] }));
  assert.deepEqual(M.recibido(1).map(nombresDe), ['común']);
  assert.deepEqual(M.recibido(3).map(nombresDe), ['común']);
  assert.deepEqual(M.recibido(2), []);
  M.enviar(ORDEN('otro', { excepto: [1, 3] }));
  assert.deepEqual([1, 2, 3].map(n => M.recibido(n).map(nombresDe)), [[], ['otro'], []]);
  M.enviar(ORDEN('mal', { excepto: 'x' }));   /* un valor que no es lista se ignora: llega a todas */
  assert.deepEqual([1, 2, 3].map(n => M.recibido(n).length), [1, 1, 1]);
});

test('el último orden se recuerda por ventana: al recargar o reabrir cada ventana recibe el suyo', () => {
  const M = cargarMain();
  M.abierta(1); M.abierta(2);
  M.enviar(ESCENA); M.enviar({ ...ESCENA, ventana: 2 });
  M.enviar(ORDEN('común', { ventana: 'todas', excepto: [2] }));
  M.enviar(ORDEN('fijo', { ventana: 2 }));
  M.recibido(1); M.recibido(2);
  M.listo(2);
  assert.deepEqual(M.recibido(2).filter(v => v.tipo === 'iniciativa').map(nombresDe), ['fijo'], 'la 2 recibe el suyo');
  M.listo(1);
  assert.deepEqual(M.recibido(1).filter(v => v.tipo === 'iniciativa').map(nombresDe), ['común'], 'la 1 recibe el común');
  /* cerrar y reabrir la 2: sigue recordando el suyo */
  M.cerrar(2);
  assert.equal(M.de(2), null);
  M.enviar({ ...ESCENA, ventana: 2 });
  M.listo(2);
  assert.deepEqual(M.recibido(2).filter(v => v.tipo === 'iniciativa').map(nombresDe), ['fijo']);
  /* una ventana nueva que nunca recibió el suyo recibe el común */
  M.enviar({ ...ESCENA, ventana: 3 });
  M.listo(3);
  assert.deepEqual(M.recibido(3).filter(v => v.tipo === 'iniciativa').map(nombresDe), ['común']);
});

test('la iniciativa a una ventana cerrada se recuerda, pero no la abre', () => {
  const M = cargarMain();
  M.abierta(1);
  M.enviar(ORDEN('fijo', { ventana: 4 }));
  assert.equal(M.de(4), null);
  M.enviar({ ...ESCENA, ventana: 4 });   /* una escena sí abre la ventana */
  assert.ok(M.de(4));
  M.listo(4);
  assert.deepEqual(M.recibido(4).filter(v => v.tipo === 'iniciativa').map(nombresDe), ['fijo']);
});

test('limpiar una ventana suelta su orden fijo: vuelve a recibir el común', () => {
  const M = cargarMain();
  M.abierta(1); M.abierta(2);
  M.enviar(ESCENA); M.enviar({ ...ESCENA, ventana: 2 });
  M.enviar(ORDEN('común', { ventana: 'todas', excepto: [2] }));
  M.enviar(ORDEN('fijo', { ventana: 2 }));
  M.enviar({ tipo: 'limpiar', ventana: 2 });
  M.recibido(2);
  M.enviar({ ...ESCENA, ventana: 2 });
  M.listo(2);
  assert.deepEqual(M.recibido(2).filter(v => v.tipo === 'iniciativa').map(nombresDe), ['común']);
  M.recibido(1);
  M.listo(1);
  assert.deepEqual(M.recibido(1).filter(v => v.tipo === 'iniciativa').map(nombresDe), ['común'], 'la 1 no se vio afectada');
});

test('fuera de una escena, el orden fijo pasa a ser lo que se ve en esa ventana; en una escena solo se actualizan sus datos', () => {
  const M = cargarMain();
  M.abierta(1); M.abierta(2);
  M.enviar({ tipo: 'imagen', src: 'data:image/png;base64,AAAA', ventana: 2 });
  M.enviar(ORDEN('fijo', { ventana: 2 }));
  M.recibido(2);
  M.listo(2);
  assert.deepEqual(M.recibido(2).map(v => v.tipo), ['iniciativa', 'cuentas', 'grupo'], 'la ventana sin escena reabre mostrando el orden');
  M.enviar({ ...ESCENA, ventana: 2 });
  M.enviar(ORDEN('nuevo', { ventana: 2 }));
  M.recibido(2);
  M.listo(2);
  assert.equal(M.recibido(2)[0].tipo, 'escena', 'con escena, lo que se ve sigue siendo la escena');
});

test('«abrir» con una ventana concreta abre esa ventana y no toca el orden común', () => {
  const M = cargarMain();
  M.abierta(1);
  M.enviar(ORDEN('común', { ventana: 'todas' }));
  M.enviar(ORDEN('fijo', { ventana: 2, abrir: true }));
  assert.ok(M.de(2), 'se abre la 2');
  M.listo(2);
  assert.deepEqual(M.recibido(2).filter(v => v.tipo === 'iniciativa').map(nombresDe), ['fijo']);
  M.enviar({ ...ESCENA, ventana: 3 });
  M.listo(3);
  assert.deepEqual(M.recibido(3).filter(v => v.tipo === 'iniciativa').map(nombresDe), ['común'], 'el global sigue siendo el común');
  /* sin ventana, «abrir» sigue yendo a la 1 */
  M.cerrar(1);
  M.enviar(ORDEN('uno', { abrir: true }));
  assert.ok(M.de(1));
});

test('el orden de iniciativa por ventana sigue pasando por la lista blanca: nada de PG ni notas', () => {
  const M = cargarMain();
  M.abierta(2);
  M.enviar({ ...ORDEN('Lyra', { ventana: 2 }), lista: [{ n: 'Lyra', hp: 12, ac: 15, notas: 'secreto' }], excepto: [3] });
  const [v] = M.recibido(2);
  assert.ok(!JSON.stringify(v).includes('secreto') && !('hp' in v.lista[0]) && !('ventana' in v) && !('excepto' in v));
});

test('acciones desde la ventana de la mesa: solo las conocidas y con datos con sentido', () => {
  for (const a of [{ k: 'turno', d: 1 }, { k: 'telon' }, { k: 'limpiar' }, { k: 'ficha', capa: 'c1', id: 't1', x: 3, y: 4 }, { k: 'pj', id: 'p1', m: 'dmg', n: 5 }])
    assert.equal(validarAccion(a)?.k, a.k, JSON.stringify(a));
  for (const a of [null, 5, 'turno', {}, { k: 'borrarTodo' }, { k: 'tira', ex: '1d20' }, { k: 'constructor' }])
    assert.equal(validarAccion(a), null, JSON.stringify(a));
});

test('al iniciar con dos monitores, la mesa se abre sola a pantalla completa, una sola vez', () => {
  const M = cargarMain(2);
  M.auto(1);
  assert.equal(M.de(1).completa, true);
  M.cerrar(1);
  M.auto(1);
  assert.equal(M.de(1), null, 'si el máster la cierra, no vuelve a salir sola');
});
test('al iniciar con un solo monitor queda abierta y minimizada, sin tapar la app', () => {
  const M = cargarMain(1);
  M.auto(1);
  assert.equal(M.de(1).min, true);
  assert.ok(!M.de(1).completa);
});
test('al cerrar la ventana del máster se cierran las de mesa', () => {
  const M = cargarMain(2);
  M.auto(1); M.abrir(2);
  M.cierraMaster();
  assert.equal(M.de(1), null); assert.equal(M.de(2), null);
});

test('nota: solo título, apartados en texto e imagen data:; todo se acota y sin nada que enseñar no hay capa', () => {
  const f = o => validar({ tipo: 'escena', capas: [{ tipo: 'nota', ...o }] }).capas[0];
  const v = f({ id: 'n1', nid: 'npc1', priv: true, secreto: 'SECRETO', n: 'Carta', sec: [{ t: 'Pista', x: 'uno\ndos', z: 'SECRETO' }, null, 'x', {}], src: PNG, tam: 900, color: 'red', fondo: 'raro' });
  assert.deepEqual(v, { tipo: 'nota', id: 'n1', x: 0, y: 0, w: 50, h: 50, visible: true, op: 1, n: 'Carta', sec: [{ t: 'Pista', x: 'uno\ndos' }], src: PNG, tam: 20, color: '', fondo: 'papel' });
  assert.equal(f({ n: 'x'.repeat(500) }).n.length, 120);
  assert.equal(f({ sec: Array.from({ length: 60 }, () => ({ t: '', x: 'a'.repeat(900) })) }).sec.reduce((t, s) => t + s.x.length, 0), 12000);
  assert.equal(f({ n: 'a', src: 'https://x.test/a.png' }).src, '');
  for (const o of [{}, { sec: 'x' }, { sec: [{ t: 5, x: {} }] }, { src: 'javascript:alert(1)' }]) assert.equal(f(o), undefined, JSON.stringify(o));
});

test('retrato: sin una imagen data: no hay capa; la placa se acota y la forma sale de la lista', () => {
  const f = o => validar({ tipo: 'escena', capas: [{ tipo: 'retrato', src: PNG, ...o }] }).capas[0];
  assert.deepEqual([f({}).n, f({}).forma, f({}).ajuste], ['', 'marco', 'cubrir']);
  const v = f({ n: 'y'.repeat(300), forma: 'redondo', ajuste: 'contener', nid: 'npc1', nombre: 'SECRETO' });
  assert.deepEqual([v.n.length, v.forma, v.ajuste, 'nid' in v, 'nombre' in v], [120, 'redondo', 'contener', false, false]);
  assert.equal(f({ forma: 'x' }).forma, 'marco');
  for (const src of ['', null, 'data:image/svg+xml;base64,AAAA', 'https://x.test/a.png']) assert.equal(f({ src }), undefined, String(src));
});

test('turno: no lleva datos propios, solo cómo se ve', () => {
  const f = o => validar({ tipo: 'escena', capas: [{ tipo: 'turno', id: 't', ...o }] }).capas[0];
  assert.deepEqual(f({ lista: [{ n: 'Goblin', hp: 7 }], sig: 9 }), { tipo: 'turno', id: 't', x: 0, y: 0, w: 50, h: 50, visible: true, op: 1, sig: 3, tokens: true, ronda: true });
  assert.deepEqual([f({}).sig, f({ sig: 0 }).sig, f({ tokens: false }).tokens, f({ ronda: false }).ronda], [1, 0, false, false]);
});

test('tiradas: tantas como se piden, con cifras de verdad y nada más', () => {
  const f = o => validar({ tipo: 'escena', capas: [{ tipo: 'tiradas', ...o }] }).capas[0];
  const v = f({ n: 2, lista: [{ quien: 'Lyra', etq: 'Ataque', det: '1d20: 20', total: 25, nat20: true, nota: 'SECRETO' }, null, { total: 'x' }, { total: 3.7, nat1: 1 }, { total: 9 }] });
  assert.deepEqual(v.lista, [{ quien: 'Lyra', etq: 'Ataque', det: '1d20: 20', total: 25, nat20: true, nat1: false }, { quien: '', etq: '', det: '', total: 3, nat20: false, nat1: false }]);
  assert.deepEqual([f({}).n, f({ n: 99 }).n, f({ n: -1 }).n, f({}).lista], [5, 10, 1, []]);
});

test('sonido general: volumen acotado y silencio; llega a las ventanas abiertas y se repite, antes que la escena, en la que se abre después', () => {
  assert.deepEqual(validar({ tipo: 'sonidogen', vol: 250, mudo: 1, x: 5 }), { tipo: 'sonidogen', vol: 100, mudo: false });
  assert.deepEqual(validar({ tipo: 'sonidogen', vol: -3, mudo: true }), { tipo: 'sonidogen', vol: 0, mudo: true });
  assert.equal(validar({ tipo: 'sonidogen' }).vol, 100);
  const M = cargarMain();
  M.abierta(1);
  M.enviar({ tipo: 'sonidogen', vol: 40, mudo: false, ventana: 'todas' });
  assert.deepEqual(M.recibido(1), [{ tipo: 'sonidogen', vol: 40, mudo: false }]);
  assert.equal(M.de(2), null, 'no abre ninguna ventana');
  M.abrir(2); M.listo(2);
  const r = M.recibido(2).map(x => x.tipo);
  assert.equal(r[0], 'sonidogen');
  assert.ok(r.includes('limpiar'), 'y no sustituye a lo que enseña');
});
