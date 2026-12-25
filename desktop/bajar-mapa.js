// Baja una imagen de internet para la sección «Mapas» (js/mapas/gestor-mapas.js). La página no puede leer la de otro sitio (CORS); la app sí.
// Solo https y solo imágenes (o, si se pide, también un vídeo WebM o MP4, para sacar de él la imagen del mapa), con tope de tamaño y de tiempo y sin cookies; ni la dirección ni ninguna de sus redirecciones puede apuntar a un equipo de la red de casa. Va con el fetch de
// Node, no con net.fetch: el de Electron no deja ver a dónde lleva una redirección.
const MAX = 40 * 1024 * 1024, TIEMPO = 25000, SALTOS = 5;
const MAX_VIDEO = 150 * 1024 * 1024, TIEMPO_VIDEO = 90000, VIDEOS = ['video/mp4', 'video/webm'];
const TIPOS = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/bmp', 'image/avif'];

// ¿es una dirección pública por https? Una IP escrita a mano no vale: ningún mapa se comparte así
function direccionOk(u) {
  let x;
  try { x = new URL(String(u)); } catch { return false; }
  if (x.protocol !== 'https:' || x.username || x.password || String(u).length > 4000) return false;
  const h = x.hostname.toLowerCase().replace(/\.$/, '');
  if (h.startsWith('[') || /^[\d.]+$/.test(h) || !h.includes('.')) return false;   // URL ya deja en decimal las IP en hexadecimal u octal
  return !/\.(localhost|local|lan|home|internal|intranet|corp|arpa)$/.test(h);
}
// el tipo de verdad, por los primeros bytes: hay servidores que mandan todo como «application/octet-stream»
function tipoDe(b) {
  const t = (i, n) => String.fromCharCode(...b.subarray(i, i + n));
  if (b.length < 12) return '';
  if (b[0] === 0x89 && t(1, 3) === 'PNG') return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (t(0, 4) === 'RIFF' && t(8, 4) === 'WEBP') return 'image/webp';
  if (t(0, 4) === 'GIF8') return 'image/gif';
  if (t(4, 4) === 'ftyp' && /^avi[fs]$/.test(t(8, 4))) return 'image/avif';
  if (t(4, 4) === 'ftyp') return 'video/mp4';
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return 'video/webm';
  if (t(0, 2) === 'BM') return 'image/bmp';
  return '';
}
async function lee(r, max) {
  if (Number(r.headers.get('content-length')) > max) return null;
  const trozos = [];
  let n = 0;
  const lector = r.body.getReader();
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    n += value.length;
    if (n > max) { try { await lector.cancel(); } catch {} return null; }
    trozos.push(value);
  }
  const b = new Uint8Array(n);
  let i = 0;
  for (const t of trozos) { b.set(t, i); i += t.length; }
  return b;
}
// {ok: true, tipo, datos: ArrayBuffer} o {ok: false, error: 'url' | 'red' | 'servicio' | 'pagina' | 'tipo' | 'grande'}
async function bajar(url, fetchFn, video = false) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), video ? TIEMPO_VIDEO : TIEMPO);
  try {
    let u = String(url || '').trim(), r;
    for (let k = 0; ; k++) {
      if (!direccionOk(u)) return { ok: false, error: 'url' };
      r = await fetchFn(u, { redirect: 'manual', credentials: 'omit', signal: ctl.signal, headers: { accept: video ? 'video/*,image/*,*/*;q=0.5' : 'image/*,*/*;q=0.5', 'user-agent': 'Mozilla/5.0' } });
      const a = r.status >= 300 && r.status < 400 && r.headers.get('location');
      if (!a) break;
      if (k >= SALTOS) return { ok: false, error: 'servicio' };
      u = new URL(a, u).href;
    }
    if (!r.ok) return { ok: false, error: 'servicio' };
    if (/^text\/html/i.test(r.headers.get('content-type') || '')) return { ok: false, error: 'pagina' };
    const b = await lee(r, video ? MAX_VIDEO : MAX);
    if (!b) return { ok: false, error: 'grande' };
    const tipo = tipoDe(b);
    return TIPOS.includes(tipo) || (video && VIDEOS.includes(tipo)) ? { ok: true, tipo, datos: b.buffer } : { ok: false, error: 'tipo' };
  } catch { return { ok: false, error: 'red' }; } finally { clearTimeout(t); }
}
module.exports = { bajar, direccionOk, tipoDe, MAX };
