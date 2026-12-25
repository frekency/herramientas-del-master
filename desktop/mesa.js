// Validación de lo que la página del máster manda a la ventana de la mesa (la que ven los jugadores).
// Solo pasan imágenes data: y datos mínimos del orden de iniciativa: nunca PG, CA ni notas.
const IMG = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const COLOR = /^#[0-9a-f]{3,8}$/i;
const MAX_IMG = 6_000_000;

// ---- escenas: capas con posición y tamaño relativos (en %) sobre un lienzo 16:9 ----
const CAPAS = ['imagen', 'texto', 'iniciativa', 'cuentas', 'dados', 'mapa', 'ambiente', 'grupo', 'nota', 'retrato', 'turno', 'tiradas', 'carga', 'relato', 'puzle', 'botin', 'pide'];
// ambiente: vídeo o imagen animada en bucle y, aparte, un sonido; ambos de un enlace https o de la carpeta de ambientes del usuario
const URL_AUDIO = /^https:\/\/[^\s"'<>\\]{4,480}$/;
const ARCHIVO_AUDIO = /^[^\\/:*?"<>|\u0000-\u001f]{1,120}\.(?:mp3|ogg|oga|opus|wav|m4a|aac|flac)$/i;
const ARCHIVO_VISUAL = /^[^\\/:*?"<>|\u0000-\u001f]{1,120}\.(?:mp4|webm|ogv|m4v|gif|webp|png|jpe?g|apng|avif)$/i;
const ES_IMAGEN = /\.(?:gif|webp|png|jpe?g|avif|apng)(?:[?#].*)?$/i;
const ASPECTOS = ['16:9', 'auto', '21:9', '16:10', '4:3'];
const MAX_TOK = 200_000;   // un token de criatura o de jugador (imagen pequeña)
const MAX_TOKENS_MAPA = 60;
const MAX_SOMBRA = 600_000;
// Tirada: «2d6+3», «1d20», «1d20+1d4+2». Solo d4, d6, d8, d10, d12, d20 y d100, hasta 20 dados.
const DADO = '(?:\\d{1,2}d(?:4|6|8|10|12|20|100|2))';
const NOTACION = new RegExp('^' + DADO + '(?:[+-](?:' + DADO + '|\\d{1,3}))*$');
function notacionValida(n) {
  if (typeof n !== 'string' || n.length > 60 || !NOTACION.test(n)) return false;
  return (n.match(/\d{1,2}d/g) || []).reduce((t, x) => t + parseInt(x, 10), 0) <= 20;
}
const FUENTES = ['sans', 'serif', 'manuscrita'];
const AJUSTES = ['contener', 'cubrir'];
const ALIN = ['izq', 'centro', 'der'];
const MAX_CAPAS = 40;
const MAX_ESCENA_IMG = 24_000_000;
const num = (v, min, max, def) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def; };
const idDe = v => (typeof v === 'string' && /^[\w-]{1,60}$/.test(v) ? { id: v } : {});   // para mandar cambios desde la propia ventana (mesa:accion)
const txt = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');

// ambiente (también el de una pantalla de carga): rellena en `o` el vídeo o la imagen animada y el sonido de `c`
function ambienteDe(c, o) {
  const vu = c.visual === 'url' && typeof c.vurl === 'string' && URL_AUDIO.test(c.vurl);
  const va = c.visual === 'archivo' && sano(c.varchivo) && ARCHIVO_VISUAL.test(c.varchivo);
  o.visual = vu ? 'url' : va ? 'archivo' : '';
  o.vsrc = vu ? c.vurl : va ? 'app://local/__audios/' + encodeURIComponent(c.varchivo) : '';
  o.vtipo = ES_IMAGEN.test(o.vsrc) ? 'imagen' : 'video';
  o.mezcla = c.mezcla === 'pantalla' ? 'pantalla' : 'normal';   // «pantalla» aclara lo que hay debajo: ideal para luces, luciérnagas y rayos de sol
  const url = c.fuente === 'url' && typeof c.url === 'string' && URL_AUDIO.test(c.url);
  const arch = c.fuente === 'archivo' && sano(c.archivo) && ARCHIVO_AUDIO.test(c.archivo);
  o.fuente = url ? 'url' : arch ? 'archivo' : '';
  o.audio = url ? c.url : arch ? 'app://local/__audios/' + encodeURIComponent(c.archivo) : '';
  o.sonido = c.sonido === true && !!o.audio;
  o.volumen = num(c.volumen, 0, 100, 40);
}

// un puzle (js/puzles/puzles-core.js, Puzles.vista): su dibujo son números, símbolos cortos y listas de ellos; nada más pasa
const PUZLES = ['piezas', 'serie', 'orden', 'codigo', 'anillos', 'luces', 'palancas', 'ganzua', 'canal', 'balanza', 'parejas', 'desliza'];
function datosPuzle(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  let quedan = 1500;
  const de = (v, n) => {
    quedan--;
    if (Array.isArray(v)) return n && quedan > 0 ? v.slice(0, 100).map(x => de(x, n - 1)) : [];
    return typeof v === 'string' ? v.slice(0, 24) : typeof v === 'boolean' ? v : num(typeof v === 'number' ? v : 0, -1e6, 1e6, 0);
  };
  const o = {};
  for (const [k, v] of Object.entries(d).slice(0, 12)) if (/^[A-Za-z]{1,8}$/.test(k)) o[k] = de(v, 3);
  return quedan > 0 ? o : null;
}
function validarCapa(c, i) {
  if (!c || typeof c !== 'object' || !CAPAS.includes(c.tipo)) return null;
  const o = {
    tipo: c.tipo,
    id: typeof c.id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(c.id) ? c.id : 'c' + i,
    x: num(c.x, -50, 150, 0), y: num(c.y, -50, 150, 0),
    w: num(c.w, 1, 200, 50), h: num(c.h, 1, 200, 50),
    visible: c.visible !== false,
    op: num(c.op, 0, 1, 1),
  };
  if (c.tipo === 'dados') {
    o.fondo = c.fondo === '' ? '' : typeof c.fondo === 'string' && COLOR.test(c.fondo) ? c.fondo : '#1d3a2b';   // '' = tablero transparente
    o.limpia = num(c.limpia, 0, 120, 10);   // segundos hasta que los dados se retiran solos (0 = nunca)
    o.color = typeof c.color === 'string' && COLOR.test(c.color) ? c.color : '#b3262d';
    o.escala = num(c.escala, 2, 12, 8);
    return o;
  }
  if (c.tipo === 'ambiente') {
    ambienteDe(c, o);
    return o;
  }
  if (c.tipo === 'carga') {
    // pantalla de carga: lo que se ve mientras el máster narra una transición. Una imagen con un movimiento lento, un texto y, encima, un ambiente
    ambienteDe(c, o);
    o.src = typeof c.src === 'string' && c.src.length <= MAX_IMG && IMG.test(c.src) ? c.src : '';
    o.t = txt(c.t, 200);
    o.mov = ['acercar', 'izq', 'der'].includes(c.mov) ? c.mov : '';
    o.dado = c.dado === true;
    o.unavez = c.unavez === true;   // el sonido, sin repetirse
    return o;
  }
  if (c.tipo === 'relato') {
    // un paso de «Anteriormente en…» (js/solo-app/anteriormente.js): una imagen, un rótulo y un texto; o un trozo de mapa con el camino recorrido (paradas en % de la imagen)
    o.src = typeof c.src === 'string' && c.src.length <= MAX_IMG && IMG.test(c.src) ? c.src : '';
    o.cab = txt(c.cab, 160);
    o.t = txt(c.t, 400);
    o.gr = c.gr === true;
    o.mov = ['acercar', 'izq', 'der'].includes(c.mov) ? c.mov : '';
    o.ms = num(c.ms, 1000, 60000, 8000);
    o.pts = o.src && Array.isArray(c.pts) ? c.pts.filter(Array.isArray).slice(0, 14).map(p => [num(p[0], 0, 100, 50), num(p[1], 0, 100, 50), txt(p[2], 60)]) : [];
    return o;
  }
  if (c.tipo === 'botin') {
    // un cofre o una bolsa (js/solo-app/botin.js). Cerrado, nada de lo que hay dentro
    o.k = typeof c.k === 'string' && /^[\w-]{1,40}$/.test(c.k) ? c.k : '';
    o.cont = c.cont === 'bolsa' ? 'bolsa' : 'cofre';
    o.n = txt(c.n, 60);
    o.abierto = c.abierto === true;
    o.velo = c.velo !== false;
    o.mim = o.abierto && o.cont === 'cofre' && c.mim === true;   // un mímico: enseña los dientes, no el botín
    const ve = o.abierto && !o.mim;
    o.rep = ve ? txt(c.rep, 120) : '';
    o.mon = (ve && Array.isArray(c.mon) ? c.mon : []).filter(m => Array.isArray(m) && ['ppt', 'po', 'pe', 'pp', 'pc'].includes(m[0]) && Number.isFinite(m[1]) && m[1] > 0).slice(0, 5).map(m => [m[0], Math.trunc(num(m[1], 1, 9999999, 1))]);
    o.obj = (ve && Array.isArray(c.obj) ? c.obj : []).filter(x => x && typeof x === 'object' && txt(x.n, 80)).slice(0, 40).map((x, k) => ({
      id: typeof x.id === 'string' && /^[\w-]{1,40}$/.test(x.id) ? x.id : 'o' + k, n: txt(x.n, 80), q: Math.trunc(num(x.q, 1, 99999, 1)), p: txt(x.p, 30),
      para: txt(x.para, 60), col: typeof x.col === 'string' && COLOR.test(x.col) ? x.col : '', dado: x.dado === true,
    }));
    return o;
  }
  if (c.tipo === 'pide') {
    // lo que se pide a los jugadores (js/solo-app/pedir-core.js): una tirada, una decisión o los relojes de progreso. Lo que el máster se calla no llega aquí
    const L = (v, n) => (Array.isArray(v) ? v : []).filter(x => x && typeof x === 'object').slice(0, n), id = (x, k) => (typeof x.id === 'string' && /^[\w-]{1,60}$/.test(x.id) ? x.id : 'p' + k), ent = (v, a, b) => Math.trunc(num(v, a, b, a));
    o.q = ['decision', 'relojes'].includes(c.q) ? c.q : 'tirada';
    o.k = typeof c.k === 'string' && /^[\w-]{1,60}$/.test(c.k) ? c.k : '';
    if (o.q === 'relojes') {
      o.rel = L(c.rel, 8).map((r, k) => { const tot = ent(r.tot, 2, 12); return { id: id(r, k), n: txt(r.n, 60), tot, va: ent(r.va, 0, tot), mal: r.mal === true }; });
      return o.rel.length ? o : null;
    }
    o.n = txt(c.n, 160);
    if (o.q === 'decision') {
      o.op = L(c.op, 6).map((x, k) => ({ id: id(x, k), t: txt(x.t, 80), v: ent(x.v, 0, 99) }));
      o.fin = o.op.some(x => x.id === c.fin) ? c.fin : '';
      return o;
    }
    o.que = txt(c.que, 60);
    o.t = txt(c.t, 160);
    o.cd = ent(c.cd, 0, 60);
    o.v = txt(c.v, 60);
    o.tj = c.tj === true;   // los jugadores pueden tirar tocando su nombre
    o.gente = L(c.gente, 12).map((g, k) => ({ id: id(g, k), n: txt(g.n, 60), col: typeof g.col === 'string' && COLOR.test(g.col) ? g.col : '', s: ['ya', 'si', 'no', 'rueda'].includes(g.s) ? g.s : '', x: typeof g.x === 'string' && /^-?\d{1,3}$/.test(g.x) ? g.x : '' }));
    o.fin = ['si', 'no'].includes(c.fin) ? c.fin : '';
    o.ft = txt(c.ft, 200);
    return o;
  }
  if (c.tipo === 'grupo') {
    // resumen del grupo: qué se enseña de cada jugador (vida, espacios de conjuro, recursos como la furia) y cuántas columnas
    o.pg = c.pg !== false;
    o.esp = c.esp !== false;
    o.rec = c.rec !== false;
    o.ca = c.ca === true;
    o.cols = Math.trunc(num(c.cols, 0, 4, 0));   // 0 = automático
    return o;
  }
  if (c.tipo === 'nota') {
    // el texto de una nota de la campaña, ya filtrado por la app (js/mesa/mesa-estudio.js, msNotaPublica): título, apartados en texto liso y una imagen
    let resto = 12000;
    o.n = txt(c.n, 120);
    o.sec = (Array.isArray(c.sec) ? c.sec : []).slice(0, 40).map(s => { const x = txt(s && s.x, resto); resto -= x.length; return { t: txt(s && s.t, 120), x }; }).filter(s => s.t || s.x);
    o.src = typeof c.src === 'string' && c.src.length <= MAX_IMG && IMG.test(c.src) ? c.src : '';
    o.tam = num(c.tam, 2, 20, 5);
    o.color = typeof c.color === 'string' && COLOR.test(c.color) ? c.color : '';   // '' = la tinta de su fondo
    o.fondo = ['papel', 'oscuro', 'ninguno'].includes(c.fondo) ? c.fondo : 'papel';
    return o.n || o.src || o.sec.length ? o : null;
  }
  if (c.tipo === 'retrato') {
    if (typeof c.src !== 'string' || c.src.length > MAX_IMG || !IMG.test(c.src)) return null;
    o.src = c.src;
    o.n = txt(c.n, 120);   // la placa; vacía, sin placa
    o.forma = ['marco', 'redondo', 'libre'].includes(c.forma) ? c.forma : 'marco';
    o.ajuste = c.ajuste === 'contener' ? 'contener' : 'cubrir';
    return o;
  }
  if (c.tipo === 'turno') {
    // sin datos propios: los del último orden de iniciativa que recibió la ventana
    o.sig = Math.trunc(num(c.sig, 0, 3, 1));   // cuántos de los siguientes
    o.tokens = c.tokens !== false;
    o.ronda = c.ronda !== false;
    return o;
  }
  if (c.tipo === 'tiradas') {
    o.n = Math.trunc(num(c.n, 1, 10, 5));
    o.lista = (Array.isArray(c.lista) ? c.lista : []).filter(r => r && typeof r === 'object' && typeof r.total === 'number' && Number.isFinite(r.total)).slice(0, o.n)
      .map(r => ({ quien: txt(r.quien, 60), etq: txt(r.etq, 80), det: txt(r.det, 160), total: Math.trunc(num(r.total, -99999, 99999, 0)), nat20: r.nat20 === true, nat1: r.nat1 === true }));
    return o;
  }
  if (c.tipo === 'puzle') {
    o.d = PUZLES.includes(c.k) ? datosPuzle(c.d) : null;
    if (!o.d) return null;
    o.k = c.k;
    o.n = txt(c.n, 80);
    o.t = txt(c.t, 600);
    o.fin = txt(c.fin, 200);
    o.ok = c.ok === true;
    o.tema = typeof c.tema === 'string' && /^[a-z]{1,12}$/.test(c.tema) ? c.tema : 'piedra';
    o.fondo = c.fondo !== false;
    o.src = typeof c.src === 'string' && c.src.length <= MAX_IMG && IMG.test(c.src) ? c.src : '';
    return o;
  }
  if (c.tipo === 'iniciativa') {
    o.orient = c.orient === 'h' ? 'h' : 'v';   // v = lista en columna, h = tarjetas en fila
    o.tokens = c.tokens !== false;
    return o;
  }
  if (c.tipo === 'mapa') {
    // mapa de combate: color base (o imagen) con cuadrícula calibrada en centímetros reales de la pantalla y fichas encima
    o.fondo = typeof c.fondo === 'string' && COLOR.test(c.fondo) ? c.fondo : '#2b2f26';
    o.src = typeof c.src === 'string' && c.src.length <= MAX_IMG && IMG.test(c.src) ? c.src : '';
    o.ajuste = AJUSTES.includes(c.ajuste) ? c.ajuste : 'cubrir';
    o.cuad = c.cuad !== false;
    o.cuadColor = typeof c.cuadColor === 'string' && COLOR.test(c.cuadColor) ? c.cuadColor : '#ffffff';
    o.cuadOp = num(c.cuadOp, 0.05, 1, 0.3);
    o.celda = num(c.celda, 0.5, 20, 2.5);        // cm de una casilla sobre la pantalla (2,5 cm = 1 pulgada)
    o.pantalla = num(c.pantalla, 15, 600, 122);  // cm de ancho real de la pantalla (una tele de 55" mide unos 122 cm)
    o.auto = c.auto === true;   // la medida la da el monitor en el que está la ventana; `pantalla` queda para la vista previa y para cuando no se sabe
    o.offx = num(c.offx, 0, 1, 0); o.offy = num(c.offy, 0, 1, 0);   // desplazamiento de la cuadrícula, en fracción de casilla
    // el mapa táctico de Combate: el tablero en píxeles de su imagen, la zona que se ve y si cada casilla mide 2,5 cm de verdad
    const z = c.tac && typeof c.tac === 'object' ? c.tac : null;
    if (z) {
      const w = num(z.w, 1, 20000, 1), h = num(z.h, 1, 20000, 1);
      o.tac = { w, h, casilla: num(z.casilla, 1, 5000, 70), ox: num(z.ox, 0, 5000, 0), oy: num(z.oy, 0, 5000, 0), cols: Math.trunc(num(z.cols, 1, 400, 1)), filas: Math.trunc(num(z.filas, 1, 400, 1)),
        x0: num(z.x0, 0, 1, 0), y0: num(z.y0, 0, 1, 0), x1: num(z.x1, 0, 1, 1), y1: num(z.y1, 0, 1, 1), real: z.real === true,
        ...(typeof z.niebla === 'string' && z.niebla.length <= 8000 && /^[A-Za-z0-9+/]*={0,2}$/.test(z.niebla) ? { niebla: z.niebla } : {}),   // lo descubierto: un bit por casilla (js/combate/niebla-core.js)
        ...(typeof z.sombra === 'string' && z.sombra.length <= MAX_SOMBRA && IMG.test(z.sombra) ? { sombra: z.sombra } : {}),
        ...(Array.isArray(z.lumbre) && z.lumbre.slice(0, 3).some(u => typeof u === 'string' && u.length <= MAX_SOMBRA && IMG.test(u)) ? { lumbre: z.lumbre.slice(0, 3).map(u => (typeof u === 'string' && u.length <= MAX_SOMBRA && IMG.test(u) ? u : '')) } : {}) };   // la visión, la luz y su color: una imagen pequeña (tacSombra, js/mesa/mesa-estudio.js)
      if (!(o.tac.x1 > o.tac.x0 && o.tac.y1 > o.tac.y0)) Object.assign(o.tac, { x0: 0, y0: 0, x1: 1, y1: 1 });
      if (!o.src && typeof c.src === 'string' && URL_AUDIO.test(c.src)) o.src = c.src;   // un mapa por enlace https
      o.areas = typeof c.areas === 'string' && c.areas.length <= MAX_IMG && IMG.test(c.areas) ? c.areas : '';
      const viv = validarVivo(c.vivo); if (viv) o.vivo = viv;
      const ims = validarImgs(c.imgs); if (ims.length) o.imgs = ims;
      const med = validarMedios(c.med); if (med) o.med = med;
      o.leyenda = typeof c.leyenda === 'string' && c.leyenda.length <= MAX_IMG && IMG.test(c.leyenda) ? c.leyenda : '';
      o.leyEn = ['se', 'so', 'ne', 'no'].includes(c.leyEn) ? c.leyEn : 'se';
      o.titulo = txt(c.titulo, 200);
    }
    o.tokens = (Array.isArray(c.tokens) ? c.tokens : []).filter(t => t && typeof t === 'object' && !t.oculto).slice(0, MAX_TOKENS_MAPA).map((t, k) => ({
      id: typeof t.id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(t.id) ? t.id : 't' + k,
      x: num(t.x, -10, 400, 0), y: num(t.y, -10, 400, 0), tam: num(t.tam, 0.5, 8, 1),
      n: txt(t.n, 40),
      color: typeof t.color === 'string' && COLOR.test(t.color) ? t.color : '#888888',
      src: typeof t.src === 'string' && t.src.length <= MAX_TOK && IMG.test(t.src) ? t.src : '',
      ...(z ? { ini: txt(t.ini, 3), hueco: t.hueco === true, caido: t.caido === true, turno: t.turno === true, ...(t.herido === true ? { herido: true } : {}),   // malherida: solo un tinte
        ...(Number.isFinite(t.dir) ? { dir: ((Math.round(t.dir) % 360) + 360) % 360 } : {}),   // hacia dónde mira
        ...(['m', 't'].includes(t.mnt) ? { mnt: t.mnt } : {}) } : {}),   // montura o transporte: va debajo de quien la monta
    }));   // las fichas ocultas no llegan nunca a la ventana de los jugadores
    return o;
  }
  if (c.tipo === 'cuentas') {
    o.cid = typeof c.cid === 'string' && /^[a-z0-9]{1,24}$/i.test(c.cid) ? c.cid : '';
    o.fin = c.fin === 'quitar' ? 'quitar' : 'mantener';
  }
  if (c.tipo === 'imagen') {
    if (typeof c.src !== 'string' || c.src.length > MAX_IMG || !IMG.test(c.src)) return null;
    o.src = c.src;
    o.ajuste = AJUSTES.includes(c.ajuste) ? c.ajuste : 'contener';
    o.titulo = txt(c.titulo, 200);
    o.marco = !!c.marco;
  } else if (c.tipo === 'texto') {
    o.t = txt(c.t, 2000);
    o.tam = num(c.tam, 1, 60, 6);
    o.color = typeof c.color === 'string' && COLOR.test(c.color) ? c.color : '#f1ece0';
    o.fondo = typeof c.fondo === 'string' && COLOR.test(c.fondo) ? c.fondo : '';
    o.alin = ALIN.includes(c.alin) ? c.alin : 'centro';
    o.fuente = FUENTES.includes(c.fuente) ? c.fuente : 'sans';
    o.negrita = !!c.negrita;
  }
  return o;
}

/* lo que se mueve en el mapa táctico (Plano.vivo, js/combate/plano-core.js): los objetos [qué, x, y, tamaño, giro, opacidad, apagado] y las casillas con efecto [cuál, [x, y…], color]. La página dibuja lo que conoce */
function validarVivo(v) {
  if (!v || typeof v !== 'object') return null;
  const id = k => typeof k === 'string' && /^[a-z]{1,20}$/.test(k);
  const ob = (Array.isArray(v.ob) ? v.ob : []).filter(e => Array.isArray(e) && id(e[0])).slice(0, 300)
    .map(e => [e[0], num(e[1], -1, 401, 0), num(e[2], -1, 401, 0), num(e[3], 0.25, 12, 1), num(e[4], 0, 360, 0), num(e[5], 0, 1, 1), e[6] ? 1 : 0]);
  const fx = (Array.isArray(v.fx) ? v.fx : []).filter(e => Array.isArray(e) && id(e[0]) && Array.isArray(e[1])).slice(0, 60)
    .map(e => [e[0], e[1].slice(0, 12000).map(n => Math.trunc(num(n, 0, 400, 0))), ...(typeof e[2] === 'string' && COLOR.test(e[2]) ? [e[2]] : [])]);
  return ob.length || fx.length ? { est: v.est === 'color' ? 'color' : 'tinta', ...(v.q ? { q: 1 } : {}), ob, fx } : null;
}

// la dirección de un archivo del máster: un enlace https o «a:» y el nombre de uno de su carpeta de ambientes. '' si no vale
const sano = n => typeof n === 'string' && !n.startsWith('.') && !n.includes('..');
function medioDe(u) {
  if (typeof u !== 'string') return '';
  if (URL_AUDIO.test(u)) return u;
  return u.startsWith('a:') && sano(u.slice(2)) && ARCHIVO_VISUAL.test(u.slice(2)) ? 'app://local/__audios/' + encodeURIComponent(u.slice(2)) : '';
}
/* los vídeos y las imágenes animadas del mapa (Plano.medios): el fondo, lo que va bajo las fichas y lo que va encima. Cada pieza, en tanto por ciento del mapa */
function validarMedios(m) {
  if (!m || typeof m !== 'object') return null;
  const L = (l, n) => (Array.isArray(l) ? l : []).slice(0, n).map(i => {
    const src = i && typeof i === 'object' ? medioDe(i.src) : '';
    return src && { src, ...(i.v ? { v: 1 } : {}), x: num(i.x, -400, 400, 0), y: num(i.y, -400, 400, 0), w: num(i.w, 0.05, 1200, 100), h: num(i.h, 0.05, 1200, 100), g: num(i.g, 0, 360, 0), o: num(i.o, 0, 1, 1),
      ...(i.m === 'pantalla' ? { m: i.m } : {}), f: ['fill', 'cover'].includes(i.f) ? i.f : 'contain', ...(i.rep ? { rep: 1 } : {}) };
  }).filter(Boolean);
  const r = { fondo: L(m.fondo, 1), medio: L(m.medio, 310), sobre: L(m.sobre, 10), ...(m.q ? { q: 1 } : {}) };
  return r.fondo.length || r.medio.length || r.sobre.length ? r : null;
}

/* los objetos que son una imagen del máster (Plano.imagenes): cada imagen, por enlace https, de su carpeta o incrustada, y dónde sale [x, y, tamaño, giro] */
function validarImgs(L) {
  return (Array.isArray(L) ? L : []).filter(i => i && typeof i === 'object' && typeof i.src === 'string' && (medioDe(i.src) || (i.src.length <= MAX_SOMBRA && IMG.test(i.src))) && Array.isArray(i.o)).slice(0, 100)
    .map(i => ({ src: medioDe(i.src) || i.src, o: i.o.filter(Array.isArray).slice(0, 300).map(e => [num(e[0], -40, 440, 0), num(e[1], -40, 440, 0), num(e[2], 0.05, 48, 1), num(e[3], 0, 360, 0)]) })).filter(i => i.o.length);
}

function validarEscena(p) {
  if (!Array.isArray(p.capas)) return null;
  const capas = [];
  let bytes = 0;
  for (const c of p.capas.slice(0, MAX_CAPAS)) {
    const v = validarCapa(c, capas.length);
    if (!v) continue;
    if (v.src) { bytes += v.src.length; if (bytes > MAX_ESCENA_IMG) return null; }
    if (v.tipo === 'mapa') { bytes += (v.areas || '').length + (v.leyenda || '').length; if (v.tac && v.tac.sombra) bytes += v.tac.sombra.length; for (const i of v.imgs || []) bytes += i.src.length; if (v.tac && v.tac.lumbre) bytes += v.tac.lumbre.join('').length; for (const t of v.tokens) bytes += t.src.length; if (bytes > MAX_ESCENA_IMG) return null; }
    if (capas.some(x => x.id === v.id)) v.id = v.id + '_' + capas.length;
    capas.push(v);
  }
  // fondo: color liso, degradado (segundo color y ángulo) y/o una imagen debajo
  let fsrc = '';
  if (typeof p.fsrc === 'string' && p.fsrc.length <= MAX_IMG && IMG.test(p.fsrc)) { fsrc = p.fsrc; bytes += fsrc.length; if (bytes > MAX_ESCENA_IMG) fsrc = ''; }
  return {
    tipo: 'escena',
    nombre: txt(p.nombre, 80),
    fondo2: typeof p.fondo2 === 'string' && COLOR.test(p.fondo2) ? p.fondo2 : '',
    ang: num(p.ang, 0, 360, 180),
    fsrc,
    fajuste: p.fajuste === 'contener' ? 'contener' : 'cubrir',
    aspecto: ASPECTOS.includes(p.aspecto) ? p.aspecto : '16:9',
    fondo: typeof p.fondo === 'string' && COLOR.test(p.fondo) ? p.fondo : '#0b0a09',
    fundido: num(p.fundido, 0, 3000, 300),
    capas,
  };
}

function validar(p) {
  if (!p || typeof p !== 'object') return null;
  if (p.tipo === 'limpiar') return { tipo: 'limpiar' };
  if (p.tipo === 'escena') return validarEscena(p);
  if (p.tipo === 'imagen') {
    if (typeof p.src !== 'string' || p.src.length > MAX_IMG || !IMG.test(p.src)) return null;
    return { tipo: 'imagen', src: p.src, titulo: typeof p.titulo === 'string' ? p.titulo.slice(0, 200) : '' };
  }
  if (p.tipo === 'dados') {
    if (!notacionValida(p.notacion)) return null;
    return { tipo: 'dados', notacion: p.notacion, etiqueta: typeof p.etiqueta === 'string' ? p.etiqueta.slice(0, 60) : '' };
  }
  if (p.tipo === 'momento') {
    // un instante del combate (js/solo-app/momentos.js): un título, una línea y, si acaso, un retrato
    if (!['jefe', 'critico', 'victoria'].includes(p.q)) return null;
    const linea = (v, n) => txt(v, n).replace(/\s+/g, ' ').trim(), n = linea(p.n, 80);
    return n ? { tipo: 'momento', q: p.q, n, sub: linea(p.sub, 120), src: typeof p.src === 'string' && p.src.length <= MAX_IMG && IMG.test(p.src) ? p.src : '' } : null;
  }
  if (p.tipo === 'telon') return { tipo: 'telon', activo: p.activo === true, texto: typeof p.texto === 'string' ? p.texto.replace(/[ -]/g, ' ').trim().slice(0, 80) : '' };
  if (p.tipo === 'sonidogen') return { tipo: 'sonidogen', vol: Math.round(num(p.vol, 0, 100, 100)), mudo: p.mudo === true };   // volumen general y silencio de los ambientes
  if (p.tipo === 'cuentas') {
    const lista = (Array.isArray(p.lista) ? p.lista : []).slice(0, 8).map(c => {
      const s = Math.trunc(Number(c && c.seg));
      return { id: typeof (c && c.id) === 'string' && /^[a-z0-9]{1,24}$/i.test(c.id) ? c.id : '', n: String((c && c.n) || '').slice(0, 60), seg: Number.isFinite(s) ? Math.max(0, Math.min(86400, s)) : 0, pausa: !!(c && c.pausa), fin: !!(c && c.fin) };
    });
    return { tipo: 'cuentas', lista };
  }
  if (p.tipo === 'grupo') {
    // solo cifras y nombres de los personajes de la campaña: nada del máster (notas, secretos, registro)
    const ent = (v, a, b) => Math.trunc(num(v, a, b, a));
    const lista = (Array.isArray(p.lista) ? p.lista : []).slice(0, 8).map(j => {
      j = j && typeof j === 'object' ? j : {};
      return {
        ...idDe(j.id), n: txt(j.n, 40), cls: txt(j.cls, 60), col: typeof j.col === 'string' && COLOR.test(j.col) ? j.col : '',
        pg: ent(j.pg, 0, 9999), max: ent(j.max, 0, 9999), tmp: ent(j.tmp, 0, 9999), ca: ent(j.ca, 0, 99), agot: ent(j.agot, 0, 6),
        esp: (Array.isArray(j.esp) ? j.esp : []).slice(0, 9).map(e => ({ lv: ent(e && e.lv, 1, 9), max: ent(e && e.max, 0, 9), uso: ent(e && e.uso, 0, 9) })).filter(e => e.max > 0),
        pacto: j.pacto && typeof j.pacto === 'object' ? { nivel: ent(j.pacto.nivel, 1, 9), max: ent(j.pacto.max, 0, 9), uso: ent(j.pacto.uso, 0, 9) } : null,
        rec: (Array.isArray(j.rec) ? j.rec : []).slice(0, 8).map(r => ({ ...idDe(r && r.id), n: txt(r && r.n, 30), max: ent(r && r.max, 0, 99), uso: ent(r && r.uso, 0, 99) })).filter(r => r.n && r.max > 0),
      };
    });
    return { tipo: 'grupo', lista };
  }
  if (p.tipo === 'aviso') {
    const texto = typeof p.texto === 'string' ? p.texto.trim().slice(0, 400) : '';
    const titulo = typeof p.titulo === 'string' ? p.titulo.trim().slice(0, 80) : '';
    return texto || titulo ? { tipo: 'aviso', titulo, texto } : null;
  }
  if (p.tipo === 'iniciativa') {
    // de cada combatiente solo pasan nombre, turno, caído, color de banda y token. Una criatura oculta se ve como «Enemigo oculto»,
    // sin nombre, token ni estado, hasta que el máster la muestre. Nunca PG, CA, debilidades ni notas.
    const lista = (Array.isArray(p.lista) ? p.lista : []).slice(0, 80).map(e => {
      const oculto = !!(e && e.oculto);
      return {
        n: oculto ? 'Enemigo oculto' : String((e && e.n) || '').slice(0, 80),
        actual: !!(e && e.actual),
        caido: oculto ? false : !!(e && e.caido),
        color: oculto ? '#888888' : e && typeof e.color === 'string' && COLOR.test(e.color) ? e.color : '#888888',
        tok: !oculto && e && typeof e.tok === 'string' && e.tok.length <= MAX_TOK && IMG.test(e.tok) ? e.tok : '',
        oculto,
        ...(!oculto && e && e.herido === true ? { herido: true } : {}),   // malherida: solo un tinte, nunca la cifra
      };
    }).filter(e => e.n);
    const r = Math.trunc(Number(p.ronda));
    // cuenta atrás opcional (la que el máster decide enseñar): solo etiqueta, segundos y si está en pausa
    let cuenta = null;
    if (p.cuenta && typeof p.cuenta === 'object') {
      const s = Math.trunc(Number(p.cuenta.seg));
      if (Number.isFinite(s)) cuenta = { n: String(p.cuenta.n || '').slice(0, 80), seg: Math.max(0, Math.min(86400, s)), pausa: !!p.cuenta.pausa };
    }
    return { tipo: 'iniciativa', abrir: !!p.abrir, activo: !!p.activo, ronda: Number.isFinite(r) ? Math.max(0, Math.min(9999, r)) : 0, lista, cuenta };
  }
  return null;
}

// Lo que se toca en una ventana de mesa (pasar turno, mover una ficha o una capa, la vida de un personaje…). Aquí solo se comprueba la forma: un objeto plano y
// corto, con una acción de la lista; quién es quién y si se puede lo decide la página del máster (js/solo-app/mandos-acciones.js).
const ACCIONES = ['turno', 'telon', 'limpiar', 'capa', 'ver', 'ficha', 'cuenta', 'pj', 'pjslot', 'pjpact', 'pjrec', 'puzle', 'pidetira'];
function validarAccion(a) {
  if (!a || typeof a !== 'object' || !ACCIONES.includes(a.k)) return null;
  const o = {};
  for (const [k, v] of Object.entries(a).slice(0, 12)) {
    if (!/^[a-z]{1,8}$/.test(k)) continue;
    if (typeof v === 'string') o[k] = v.slice(0, 60);
    else if (typeof v === 'boolean' || Number.isFinite(v)) o[k] = v;
  }
  return o;
}

module.exports = { validar, notacionValida, validarAccion };
