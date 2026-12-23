'use strict';
// Lo que mide de verdad cada monitor, para que una casilla de 2,5 cm mida 2,5 cm en la pantalla. Electron solo da los píxeles; los milímetros los dice el propio
// monitor en su ficha EDID, que Windows guarda en el registro. En otros sistemas, o si el monitor no lo dice (o miente, como muchas teles y proyectores), el máster escribe el ancho a mano.
const { execFile } = require('node:child_process');

const RAMA = 'HKLM\\SYSTEM\\CurrentControlSet\\Enum\\DISPLAY';
const MENTIRAS = ['1600x900', '160x90', '1600x1000', '160x100', '1150x650', '708x398'];   // medidas de relleno muy vistas en teles y capturadoras: no se creen

// La ficha: resolución propia y milímetros (primer bloque detallado) y el nombre (descriptor FC), que es el mismo que enseña Electron en display.label
function leerEdid(hex) {
  const b = Buffer.from(String(hex), 'hex');
  if (b.length < 128 || b.readUInt32BE(0) !== 0x00ffffff) return null;
  const d = b.subarray(54, 72);
  if (!d.readUInt16LE(0)) return null;
  let nombre = '';
  for (let i = 72; i <= 108; i += 18) if (!b.readUInt16LE(i) && b[i + 3] === 0xfc) nombre = b.toString('latin1', i + 5, i + 18).split('\n')[0].trim();
  return { nombre, w: d[2] | (d[4] & 0xf0) << 4, h: d[5] | (d[7] & 0xf0) << 4, mm: d[12] | (d[14] & 0xf0) << 4, mmAlto: d[13] | (d[14] & 0x0f) << 8 };
}
function deRegistro(txt) {
  const l = [];
  for (const m of String(txt).matchAll(/\bEDID\s+REG_BINARY\s+([0-9A-F]+)/gi)) {
    const e = leerEdid(m[1]);
    if (e && !l.some(x => x.nombre === e.nombre && x.w === e.w && x.h === e.h && x.mm === e.mm)) l.push(e);
  }
  return l;
}
function leerMonitores() {
  if (process.platform !== 'win32') return Promise.resolve([]);
  return new Promise(res => execFile('reg', ['query', RAMA, '/s', '/v', 'EDID'], { windowsHide: true, timeout: 5000, maxBuffer: 4e6 }, (_e, out) => res(deRegistro(out || ''))));
}
const fiable = (e, pw, ph) => e.mm >= 100 && e.mmAlto >= 50 && !MENTIRAS.includes(e.mm + 'x' + e.mmAlto) && Math.abs(e.mm / e.mmAlto / (pw / ph) - 1) < 0.06;

/* La medida de una pantalla de Electron: {clave, nombre, w, h (píxeles), cm, alto (cm), fuente}. fuente: 'mano' (lo escribió el máster), 'monitor' (su ficha) o '' (no se sabe: cm 0) */
function medida(pantalla, fichas, anchos = {}) {
  if (!pantalla || !pantalla.bounds || !pantalla.bounds.width) return null;
  const f = pantalla.scaleFactor || 1, w = Math.round(pantalla.bounds.width * f), h = Math.round(pantalla.bounds.height * f), nombre = String(pantalla.label || '').slice(0, 60);
  const clave = nombre + '|' + w + 'x' + h, girada = pantalla.rotation === 90 || pantalla.rotation === 270, mano = anchos[clave];
  let cm = 0, fuente = '';
  if (mano) { cm = mano; fuente = 'mano'; } else {
    const [pw, ph] = girada ? [h, w] : [w, h], buenas = fichas.filter(e => fiable(e, pw, ph)), porNombre = nombre ? buenas.filter(e => e.nombre === nombre) : [];
    const l = porNombre.length ? porNombre : nombre && fichas.some(e => e.nombre === nombre) ? [] : buenas.filter(e => e.w === pw && e.h === ph);
    if (l.length && l.every(e => e.mm === l[0].mm)) { cm = (girada ? l[0].mmAlto : l[0].mm) / 10; fuente = 'monitor'; }   // dos monitores iguales de nombre y distintos de medida: no se adivina
  }
  return { clave, nombre, w, h, cm, alto: Math.round(cm * h / w * 100) / 100, fuente };
}
module.exports = { leerEdid, deRegistro, leerMonitores, medida };
