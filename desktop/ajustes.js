'use strict';
// Ajustes de la propia app de escritorio (no de la cuenta): tamaño de la interfaz (zoom), no dejar que el equipo apague la pantalla durante la partida, abrir la ventana de mesa al iniciar y el ancho real de un monitor escrito a mano.
// Viven en un archivo de la carpeta de usuario del sistema; la página solo los pide y los cambia por IPC (ver main.js).
const fs = require('fs');
const atajos = require('./atajos');

const ZOOM_MIN = 0.5, ZOOM_MAX = 2.5, PASO = 0.1;
const DEFECTO = { zoom: 1, despierto: false, mesa: true, anchos: {}, atajos: atajos.normaliza(null) };

const limitaZoom = z => (Number.isFinite(z) ? Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z * 100) / 100)) : 1);
// dir: +1 acerca, -1 aleja, 0 vuelve al 100 %
const pasoZoom = (z, dir) => (dir === 0 ? 1 : limitaZoom(limitaZoom(z) + (dir > 0 ? PASO : -PASO)));

// La página nunca por debajo de ANCHO_MIN px (con menos salen la cabecera de arriba y las medidas del móvil, que son de la web): el zoom que cabe en una ventana de ese ancho
const ANCHO_MIN = 900;
const zoomQueCabe = (z, ancho) => (ancho > 0 ? Math.max(ZOOM_MIN, Math.min(z, Math.floor(ancho / (ANCHO_MIN + 1) * 1000) / 1000)) : z);

function normaliza(c) {
  const o = c && typeof c === 'object' ? c : {};
  return { zoom: limitaZoom(typeof o.zoom === 'number' ? o.zoom : 1), despierto: o.despierto === true, mesa: o.mesa !== false, atajos: atajos.normaliza(o.atajos),
    anchos: Object.fromEntries(Object.entries(o.anchos && typeof o.anchos === 'object' ? o.anchos : {}).filter(([k, v]) => k.length <= 90 && Number.isFinite(v) && v >= 10 && v <= 600).slice(0, 20)) };
}
function leer(f) { try { return normaliza(JSON.parse(fs.readFileSync(f, 'utf8'))); } catch { return normaliza(null); } }
function guardar(f, c) { try { fs.writeFileSync(f, JSON.stringify(normaliza(c))); } catch { /* sin permiso de escritura: el ajuste vale solo esta vez */ } }

module.exports = { ZOOM_MIN, ZOOM_MAX, PASO, DEFECTO, limitaZoom, pasoZoom, zoomQueCabe, normaliza, leer, guardar };
