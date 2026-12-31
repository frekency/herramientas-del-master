Object.assign(window.GenMapas,(()=>{
/* Dibujo en SVG de los mapas generados. Puro: modelo → cadena SVG, sin DOM. Estilo de mapa de mesa: papel, tinta parda, rayado alrededor
   de los muros; ese es el tema «Pergamino» ('esquematico'). Hay otros dos, con el mismo trazado: «Clásico» ('tinta', pluma
   azulada sobre blanco, como los mapas de los manuales antiguos: roca rayada a mano) y «Moderno» ('ilustrado', a color: suelos de losas,
   puertas de madera, hierba; en los asentamientos, vista cenital pintada). Un cuarto, «Pintado» ('pintado'), no se dibuja aquí: su imagen la
   hace generador-mapas-pintado.js, llega en `fondo` y encima van la cuadrícula, los números y los nombres; sin ella sale el Moderno. Se carga detrás de
   generador-mapas-core.js y de los generadores, y añade a GenMapas (ver la API en la cabecera de generador-mapas-core.js):
     svg(modelo, opciones)            el mapa, con rejilla, rosa de los vientos y franja del pie con barra de escala si se piden
     rosa(cx, cy, r, op)              la rosa de los vientos suelta
     lienzo(modelo, opciones)         {ancho, alto, mapa, franja} en metros
     contornoCueva(modelo)            los bordes de una cueva: anillos [[x, y]…] en metros
     COLORES                          color de cada tipo de casilla (leyenda) */
  const GM = window.GenMapas, RNG = GM.azar, G = GM.geo;
  const PAPEL = '#f1e6c8', TINTA = '#3b2a1a', ROCA = '#dccba2', SUELO = '#f8f1dc', AGUA = '#9db9b2', AGUA_BORDE = '#5f7f7a';
  const f = n => (Math.round(n * 100) / 100);
  const coma = n => String(n).replace('.', ',');   // 1.5 → «1,5»
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ruta = (pts, cerrar) => pts.map(([x, y], i) => (i ? 'L' : 'M') + f(x) + ' ' + f(y)).join('') + (cerrar ? 'Z' : '');
  // curva suave (Catmull-Rom → Bézier) por los puntos
  const suave = (pts, cerrar) => {
    if (pts.length < 3) return ruta(pts, cerrar);
    const n = pts.length, P = i => pts[cerrar ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
    let d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    const fin = cerrar ? n : n - 1;
    for (let i = 0; i < fin; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      d += 'C' + f(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + f(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f(p2[0]) + ' ' + f(p2[1]);
    }
    return d + (cerrar ? 'Z' : '');
  };
  const rect = (r, extra) => `<path d="${ruta(G.esquinas(r), true)}" ${extra}/>`;

  const COLORES = {
    roca: '#6b5a44', sala: '#f3d27a', pasillo: '#e8b65a', puerta: '#c0392b', 'puerta secreta': '#8e44ad', columna: '#555', estalagmita: '#555',
    terreno: '#c9d6a0', calle: '#e0c48a', plaza: '#f0a050', edificio: '#7a4b2a', agua: '#4f8fb0', puente: '#b07a3c', muralla: '#444',
    arbol: '#3f7a3a', campo: '#d6c25a', puerta_muralla: '#c0392b',
    fogata: '#e2401c', tienda: '#d9a441', petate: '#c98d5a', asiento: '#8a5a2b', claro: '#f2e7b0', sendero: '#c8a26a', maleza: '#7aa35a',
  };

  /* contorno orgánico de la cueva: «marching squares» sobre los centros de casilla (suelo = 1) y suavizado de Chaikin.
     Los cruces en diagonal (caso silla) se separan: dos suelos que solo se tocan por la esquina no se unen, igual que en la
     conectividad por lados. Para que no queden tramos rectos, los anillos se subdividen y se deforman con un campo suave (el mismo
     para todos los puntos cercanos: las dos paredes de una galería se mueven a la vez y no se cierra), salvo donde taparía el camino
     entre dos casillas de suelo: allí se deforma menos. Devuelve anillos en metros. De aquí salen el dibujo y las paredes del plano
     (Plano.deGenerador), para que coincidan. */
  function contornoCueva(m) {
    const K = GM.CASILLA_TRAZADO, R = RNG.crear('contorno:' + m.semilla), W = m.ancho, H = m.alto, v = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : m.celdas[y * W + x] ? 1 : 0);
    const vecinos = new Map(), une = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) { const l = vecinos.get(p); if (l) l.push(q); else vecinos.set(p, [q]); } };
    // puntos medios de las aristas entre centros, como clave entera (doble de la coordenada en casillas)
    const k = (x2, y2) => x2 * 100000 + y2;
    for (let j = -1; j < H; j++) for (let i = -1; i < W; i++) {
      const c = v(i, j) | v(i + 1, j) << 1 | v(i + 1, j + 1) << 2 | v(i, j + 1) << 3;
      if (!c || c === 15) continue;
      const T = k(2 * i + 2, 2 * j + 1), D = k(2 * i + 3, 2 * j + 2), B = k(2 * i + 2, 2 * j + 3), I = k(2 * i + 1, 2 * j + 2);
      const segs = { 1: [[I, T]], 2: [[T, D]], 3: [[I, D]], 4: [[D, B]], 5: [[I, T], [D, B]], 6: [[T, B]], 7: [[I, B]], 8: [[B, I]], 9: [[T, B]], 10: [[T, D], [B, I]], 11: [[D, B]], 12: [[I, D]], 13: [[T, D]], 14: [[I, T]] }[c];
      for (const [a, b] of segs) une(a, b);
    }
    const anillos = [], visto = new Set();
    for (const inicio of vecinos.keys()) {
      if (visto.has(inicio)) continue;
      const anillo = []; let prev = null, act = inicio;
      while (!visto.has(act)) {
        visto.add(act); anillo.push(act);
        const [a, b] = vecinos.get(act), sig = a !== prev && !visto.has(a) ? a : b;
        prev = act; act = sig;
        if (act === undefined) break;
      }
      if (anillo.length > 2) anillos.push(anillo.map(c => [Math.floor(c / 100000) / 2, (c % 100000) / 2]));
    }
    // deformación suave (en casillas): ondas de 3-5 casillas, amplitud ≤ 0,3 casillas
    const fa = Array.from({ length: 6 }, () => R.rango(0, 6.283));
    const campo = (x, y, o) => 0.3 * (Math.sin(x * 1.3 + y * 0.4 + fa[o]) * 0.55 + Math.sin(y * 1.7 - x * 0.6 + fa[o + 1]) * 0.45);
    // cada punto: [x, y, lo que se aparta en x, en y]
    const deforma = a => {
      const o = [];
      for (let i = 0; i < a.length; i++) {
        const [ax, ay] = a[i], [bx, by] = a[(i + 1) % a.length], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.5));
        for (let s = 0; s < n; s++) { const x = ax + (bx - ax) * s / n, y = ay + (by - ay) * s / n; o.push([x, y, campo(x, y, 0), campo(x, y, 2)]); }
      }
      return o;
    };
    const chaikin = pts => { const o = [], mez = (p, q, t) => p.map((c, i) => c * t + q[i] * (1 - t)); for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; o.push(mez(p, q, 0.75), mez(p, q, 0.25)); } return o; };
    // a cuántas casillas queda (x, y) de los caminos rectos entre centros de casillas de suelo vecinas
    const alCamino = (x, y) => {
      const i = Math.floor(x), j = Math.floor(y); let d = 9;
      for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) if (v(a, b)) {
        const X = x - a - 0.5, Y = y - b - 0.5;
        d = Math.min(d, Math.hypot(X - (v(a + 1, b) ? Math.max(0, Math.min(1, X)) : 0), Y), Math.hypot(X, Y - (v(a, b + 1) ? Math.max(0, Math.min(1, Y)) : 0)));
      }
      return d;
    };
    const HOLGURA = 0.2;
    return anillos.map(a => {
      const P = chaikin(chaikin(deforma(a))), n = P.length;
      const t = P.map(([x, y, dx, dy]) => { let k = 1; while (k > 0 && alCamino(x + dx * k, y + dy * k) < HOLGURA) k -= 0.1; return Math.max(0, k); });
      for (let z = 0; z < 2; z++) { for (let i = 0; i < 2 * n; i++) t[(i + 1) % n] = Math.min(t[(i + 1) % n], t[i % n] + 0.1); t.reverse(); }   // sin escalón entre lo que se aparta y lo que no
      return P.map(([x, y, dx, dy], i) => [(x + dx * t[i]) * K, (y + dy * t[i]) * K]);
    });
  }

  /* --------------------------------------------------------------------------------------------------------------- TINTA */
  /* Un azar por posición (no por orden): el mismo punto tiembla siempre igual, se llegue por donde se llegue */
  const ruido = (x, y, s) => { let h = Math.imul(Math.round(x * 97) ^ s, 374761393) ^ Math.imul(Math.round(y * 89) + s, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  /* la roca: una malla torcida de parches alrededor del suelo, cada uno rayado en su dirección. `dist(x, y)` dice a cuántos metros queda el suelo.
     {fondo, rayas}: la mancha y el rayado */
  function rocaTinta(ancho, alto, dist) {
    const L = 1.05, V = (i, j) => [i * L + (ruido(i, j, 11) - .5) * L * .75, j * L + (ruido(i, j, 23) - .5) * L * .75];
    let fondo = '', rayas = '';
    for (let j = -1; j * L < alto + L; j++) for (let i = -1; i * L < ancho + L; i++) {
      const q = [V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1)], cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2, d = dist(cx, cy), borde = 1.15 + ruido(i, j, 5) * 1.2;
      if (d > borde) continue;
      if (d < borde - .35) fondo += ruta(q, true);
      // rayado en su dirección, cortado por el parche
      const a = ruido(i, j, 37) * Math.PI, nx = -Math.sin(a), ny = Math.cos(a), s = q.map(p => p[0] * nx + p[1] * ny), s1 = Math.max(...s);
      for (let t = Math.min(...s) + .1; t < s1; t += .19 + ruido(t, i + j, 41) * .07) {
        const X = [];
        for (let k = 0; k < 4; k++) { const m = s[k] - t, n = s[(k + 1) % 4] - t; if (m < 0 !== n < 0) { const u = m / (m - n), A = q[k], B = q[(k + 1) % 4]; X.push([A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u]); } }
        if (X.length === 2) rayas += ruta(X);
      }
    }
    return { fondo, rayas };
  }
  // un trazo «M x y h|v largo» de muro, hecho a mano: los extremos se apartan un poco, igual para todos los que llegan a ese punto
  const muroTinta = d => d.replace(/M([\d.]+) ([\d.]+)([hv])([\d.]+)/g, (_, x, y, e, l) => {
    x = +x; y = +y; l = +l; const t = (a, b) => [a + (ruido(a, b, 53) - .5) * .13, b + (ruido(a, b, 59) - .5) * .13], x2 = e === 'h' ? x + l : x, y2 = e === 'v' ? y + l : y;
    return ruta([t(x, y), t((x + x2) / 2, (y + y2) / 2), t(x2, y2)]);
  });
  // la copa de un árbol o una mata vista desde arriba: borde de lóbulos y unos rizos dentro
  const copaTinta = (x, y, r) => {
    const n = Math.max(6, Math.min(13, Math.round(r * 5))), g = ruido(x, y, 7) * 6.283, p = i => { const a = g + i * 6.2832 / n, q = r * (.86 + ruido(x + i % n, y, 71) * .14); return [x + q * Math.cos(a), y + q * Math.sin(a)]; };
    let d = 'M' + p(0).map(f).join(' ');
    for (let i = 0; i < n; i++) { const [u, v] = p(i + 1), l = f(r * 3.4 / n); d += `A${l} ${l} 0 0 1 ${f(u)} ${f(v)}`; }
    d += 'Z';
    for (let k = 0; k < 5; k++) { const a = g + k * 1.257 + ruido(x, y + k, 83) * .5, q = r * (k % 2 ? .4 : .62), u = .32, P = v => f(x + q * Math.cos(v)) + ' ' + f(y + q * Math.sin(v)); d += `M${P(a)}A${f(r * .16)} ${f(r * .16)} 0 0 1 ${P(a + u)}`; }   // siguen la vuelta de la copa
    return `<path d="${d}"/>`;
  };
  // los árboles y las matas, con la copa a mano en vez de un círculo
  const copas = (s, fuera, dentro) => s.replace(/<g fill="#(a6ad78|9fb070|7f9a58)" stroke="#\w+"([^>]*)>(.*?)<\/g>/g, (_, h, x, c) => `<g fill="${fuera(h)}" stroke="${dentro}"${x}>` + c.replace(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"\/>/g, (_, a, b, d) => copaTinta(+a, +b, +d)) + '</g>');
  /* pasa los colores de un dibujo a la pluma: del papel a la tinta azulada según lo claro que sea cada uno; los árboles y las matas, a mano */
  const aTinta = s => copas(s, () => PAPEL, TINTA).replace(/#([0-9a-f]{6}|[0-9a-f]{3})(?=["';])/gi, (_, h) => {
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    const c = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)), l = (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255, t = c[0] > c[1] * 2 ? 0 : Math.pow(Math.max(0, Math.min(1, (l - .2) / .62)), .6);   // los rojos (entrada, salida, el norte), tinta entera
    return '#' + [[34, 253], [49, 252], [61, 247]].map(([a, b]) => Math.round(a + (b - a) * t).toString(16).padStart(2, '0')).join('');
  });

  /* el campamento, a color: hierba, tierra, agua y copas verdes */
  const VIVO = { '#e7e2b6': '#b3c67c', '#dcdcac': '#9fb869', '#efe5c2': '#d6c08e', '#c9b98a': '#a98f5f', '#e8d9ad': '#dcc592', '#b39a68': '#94784a', '#7e8a50': '#55753a', '#8a6a44': '#7a6238', [AGUA]: '#5aa3bd', [AGUA_BORDE]: '#39697c', '#c4d8d1': '#c3e4ec' };
  const aColor = s => copas(s, h => h === '9fb070' ? '#7da552' : '#56894a', '#26421f').replace(/#[0-9a-f]{6}/g, h => VIVO[h] || h);

  /* --------------------------------------------------------------------------------------------------------------- MAZMORRA */
  function mazmorra(m, R, tema) {
    const tinta = tema === 'tinta', pintado = tema === 'pintado', color = tema === 'ilustrado' || pintado;
    const K = GM.CASILLA_TRAZADO, W = m.ancho, H = m.alto, suelo = i => m.celdas[i] !== 0;   // K: metros por casilla del trazado
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : m.celdas[y * W + x]);
    const salaDe = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : m.sala[y * W + x]);
    let o = '';
    const cueva = m.estilo === 'cueva';
    // suelo como rectángulos por filas (compacto; sirve también de recorte para la rejilla); en la cueva, el contorno curvo
    let dSuelo = '';
    if (cueva) dSuelo = contornoCueva(m).map(a => ruta(a, true)).join('');
    else for (let y = 0; y < H; y++) for (let x = 0; x < W;) {
      if (!suelo(y * W + x)) { x++; continue; }
      let x2 = x; while (x2 < W && suelo(y * W + x2)) x2++;
      dSuelo += `M${x * K} ${y * K}h${(x2 - x) * K}v${K}h${-(x2 - x) * K}Z`;
      x = x2;
    }
    // el suelo del tema moderno: losas de varios tonos (los pasillos, algo más oscuros) con sus juntas
    const losas = () => {
      const T = ['', '', ''], j = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const c = at(x, y); if (!c) continue;
        const n = ruido(x, y, 3), q = `M${x * K} ${y * K}h${K}v${K}h${-K}z`;
        if (c === 2) T[0] += q;
        if (n < .3) T[1] += q; else if (n > .8) T[2] += q;
        j.push(`M${x * K} ${y * K}h${K}v${K}`);
      }
      return `<path d="${T[0]}" fill="#7d6748" opacity=".22"/><path d="${T[1]}" fill="#7d6748" opacity=".14"/><path d="${T[2]}" fill="#fff3d6" opacity=".3"/><path d="${j.join('')}" stroke="#7d6748" stroke-width=".06" fill="none" opacity=".45"/>`;
    };
    // rayado de la roca pegada al suelo
    let rayas = '';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (at(x, y)) continue;
      let cerca = false;
      for (let dy = -1; dy <= 1 && !cerca; dy++) for (let dx = -1; dx <= 1; dx++) if (at(x + dx, y + dy)) { cerca = true; break; }
      if (!cerca) continue;
      const a = R.rango(0, Math.PI), c = Math.cos(a), s = Math.sin(a);
      for (let k = -1; k <= 1; k++) {
        const cx = (x + 0.5) * K + k * 0.42 * -s + R.rango(-0.12, 0.12), cy = (y + 0.5) * K + k * 0.42 * c + R.rango(-0.12, 0.12), l = R.rango(0.48, 0.72);
        rayas += `M${f(cx - c * l)} ${f(cy - s * l)}L${f(cx + c * l)} ${f(cy + s * l)}`;
      }
    }
    // muros: entre suelo y roca, y entre sala y pasillo salvo en las aberturas (las secretas llevan muro)
    const abiertas = new Set();
    for (const a of m.aberturas) if (a.tipo !== 'secreta') abiertas.add(Math.min(a.y1 * W + a.x1, a.y2 * W + a.x2) + '-' + Math.max(a.y1 * W + a.x1, a.y2 * W + a.x2));
    let muros = '';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = at(x, y); if (!c) continue;
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const n = at(x + dx, y + dy);
        let muro;
        if (!n) muro = true;
        else if (n !== c && (dx > 0 || dy > 0)) {   // sala↔pasillo, una vez por lado
          const i1 = y * W + x, i2 = (y + dy) * W + (x + dx);
          muro = !abiertas.has(Math.min(i1, i2) + '-' + Math.max(i1, i2));
        } else muro = false;
        if (!muro) continue;
        if (dx === 1) muros += `M${(x + 1) * K} ${y * K}v${K}`;
        if (dx === -1) muros += `M${x * K} ${y * K}v${K}`;
        if (dy === 1) muros += `M${x * K} ${(y + 1) * K}h${K}`;
        if (dy === -1) muros += `M${x * K} ${y * K}h${K}`;
      }
    }
    if (tinta || color) {
      const dist = (x, y) => {   // al centro o al borde de la casilla de suelo más cercana, en metros
        const i = Math.floor(x / K), j = Math.floor(y / K); let b = 99;
        for (let v = j - 2; v <= j + 2; v++) for (let u = i - 2; u <= i + 2; u++) if (at(u, v)) b = Math.min(b, Math.hypot(Math.max(u * K - x, 0, x - (u + 1) * K), Math.max(v * K - y, 0, y - (v + 1) * K)));
        return b;
      }, r = rocaTinta(W * K, H * K, dist);
      if (color) o += `<rect width="${W * K}" height="${H * K}" fill="#3a302a"/><path d="${r.fondo}" fill="#6a594b"/><path d="${r.rayas}" stroke="#2b2019" stroke-width=".07" stroke-linecap="round" fill="none" opacity=".45"/>`;
      else o += `<rect width="${W * K}" height="${H * K}" fill="${PAPEL}"/><path d="${r.fondo}" fill="#6f6f6f" opacity=".5"/><path d="${r.rayas}" stroke="${TINTA}" stroke-width=".075" stroke-linecap="round" fill="none"/>`;
    } else {
      o += `<rect width="${W * K}" height="${H * K}" fill="${ROCA}"/>`;
      o += `<path d="${rayas}" stroke="${TINTA}" stroke-width=".1" stroke-linecap="round" opacity=".55"/>`;
    }
    o += `<path d="${dSuelo}" fill="${TINTA}" fill-rule="evenodd" opacity=".25" transform="translate(.2 .2)"/>`;
    o += `<path d="${dSuelo}" fill="${color ? (cueva ? '#c4a982' : '#d3c09a') : cueva ? '#efe3c4' : SUELO}" fill-rule="evenodd"/>`;
    if (color && !cueva) o += losas();
    if (cueva) {   // guijarros sueltos por el suelo
      let g = '';
      for (let i = 0; i < W * H; i++) if (m.celdas[i] && R.prob(0.06)) g += `<circle cx="${f((i % W + R.rango(0.2, 0.8)) * K)}" cy="${f((Math.floor(i / W) + R.rango(0.2, 0.8)) * K)}" r="${f(R.rango(0.05, 0.13))}"/>`;
      o += `<g fill="#8c7a5c" opacity=".7">${g}</g>`;
    }
    return { capa: o, despues: () => {
      let d = pintado ? '' : cueva ? `<path d="${dSuelo}" stroke="${TINTA}" stroke-width=".3" stroke-linejoin="round" fill="none"/>`
        : color ? `<path d="${muros}" stroke="#2b2019" stroke-width=".46" stroke-linecap="square" fill="none"/><path d="${muros}" stroke="#a08c72" stroke-width=".22" stroke-linecap="square" fill="none"/>`
        : tinta ? `<path d="${muroTinta(muros)}" stroke="${TINTA}" stroke-width=".25" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
          : `<path d="${muros}" stroke="${TINTA}" stroke-width=".27" stroke-linecap="square" fill="none"/>`;
      // puertas
      for (const a of m.aberturas) {
        const vertical = a.x1 !== a.x2;   // el lado común es vertical
        const ex = (Math.max(a.x1, a.x2)) * K, ey = (Math.max(a.y1, a.y2)) * K;
        const cx = vertical ? ex : (a.x1 + 0.5) * K, cy = vertical ? (a.y1 + 0.5) * K : ey;
        if (a.tipo === 'puerta') { if (!pintado) d += `<rect x="${f(cx - (vertical ? 0.21 : 0.51))}" y="${f(cy - (vertical ? 0.51 : 0.21))}" width="${vertical ? 0.42 : 1.02}" height="${vertical ? 1.02 : 0.42}" fill="${color ? '#b9742f' : SUELO}" stroke="${TINTA}" stroke-width=".14"/>`; }
        else if (a.tipo === 'secreta') d += `<text x="${f(cx)}" y="${f(cy + 0.33)}" font-size=".9" font-family="Georgia,serif" font-weight="700" text-anchor="middle" fill="${TINTA}" stroke="${SUELO}" stroke-width=".15" paint-order="stroke">S</text>`;
      }
      if (!pintado) for (const c of m.columnas) {
        if (!cueva && tinta) {   // columna rayada, con su sombra
          const x = (c.x + .5) * K, y = (c.y + .5) * K; let h = '';
          for (let t = -.36; t < .4; t += .15) { const l = Math.sqrt(.2 - t * t) * .92, u = Math.SQRT1_2; h += ruta([[x + t * u - l * u, y + t * u + l * u], [x + t * u + l * u, y + t * u - l * u]]); }
          d += `<circle cx="${f(x + .13)}" cy="${f(y + .15)}" r=".5" fill="${TINTA}" opacity=".3"/><circle cx="${x}" cy="${y}" r=".46" fill="#b0b0b0" stroke="${TINTA}" stroke-width=".11"/><path d="${h}" stroke="${TINTA}" stroke-width=".07" fill="none"/>`; continue;
        }
        if (!cueva && color) { const x = (c.x + .5) * K, y = (c.y + .5) * K; d += `<circle cx="${f(x + .14)}" cy="${f(y + .16)}" r=".52" fill="#2b2019" opacity=".35"/><circle cx="${x}" cy="${y}" r=".48" fill="#a39c8d" stroke="#2b2019" stroke-width=".1"/><circle cx="${f(x - .06)}" cy="${f(y - .06)}" r=".27" fill="#c6bfae"/>`; continue; }
        if (!cueva) { d += `<circle cx="${(c.x + 0.5) * K}" cy="${(c.y + 0.5) * K}" r=".4" fill="${TINTA}" opacity=".85"/>`; continue; }
        // estalagmita: piedra irregular con un punto de luz
        const pts = []; for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * Math.PI, r = R.rango(0.32, 0.55); pts.push([(c.x + 0.5) * K + r * Math.cos(a), (c.y + 0.5) * K + r * Math.sin(a)]); }
        d += `<path d="${ruta(pts, true)}" fill="#8a7b66" stroke="${TINTA}" stroke-width=".08"/><circle cx="${f((c.x + 0.42) * K)}" cy="${f((c.y + 0.42) * K)}" r=".1" fill="#d8ccb4"/>`;
      }
      // escaleras de entrada y salida
      const escalera = (s, txt) => {
        if (cueva && !s.escalera) return '';
        const x = cueva ? (s.escalera.x + 0.5) * K : (s.x + 0.5) * K, y = cueva ? (s.escalera.y + 0.5) * K : (s.y + s.h - 1.5) * K;
        let e = pintado ? '' : `<rect x="${f(x - 0.75)}" y="${f(y - 0.75)}" width="3" height="1.5" fill="${color ? '#b3aa98' : SUELO}" stroke="${TINTA}" stroke-width=".12"/>`;
        if (tinta) for (let i = 0; i < 11; i++) { const l = .68 * (1 - i / 12); e += `<path d="M${f(x - 0.6 + i * .26)} ${f(y - l)}v${f(l * 2)}" stroke="${TINTA}" stroke-width=".07"/>`; }   // peldaños que se estrechan hacia abajo
        else if (!pintado) for (let i = 1; i < 6; i++) e += `<path d="M${f(x - 0.75 + i * 3 / 6)} ${f(y - 0.75)}v1.5" stroke="${TINTA}" stroke-width=".09"/>`;
        return e + `<text x="${f(x + 0.75)}" y="${f(y - 1.02)}" font-size=".78" text-anchor="middle" font-family="Georgia,serif" font-style="italic" fill="${TINTA}"${pintado ? ` stroke="${SUELO}" stroke-width=".18" paint-order="stroke"` : ''}>${txt}</text>`;
      };
      // números de sala: desde la entrada, por cercanía en el grafo
      const ady = m.salas.map(() => []);
      for (const c of m.conexiones) { ady[c.a].push(c.b); ady[c.b].push(c.a); }
      const orden = [], visto = new Set([m.entrada]), q = m.entrada >= 0 ? [m.entrada] : [];
      while (q.length) { const u = q.shift(); orden.push(u); for (const v of ady[u].slice().sort((a, b) => a - b)) if (!visto.has(v)) { visto.add(v); q.push(v); } }
      for (const s of m.salas) if (!visto.has(s.id)) orden.push(s.id);
      orden.forEach((id, i) => {
        const s = m.salas[id];
        const lx = s.etiqueta ? (s.etiqueta.x + 0.5) * K : (s.x + 0.9) * K, ly = s.etiqueta ? (s.etiqueta.y + 0.5) * K + 0.45 : (s.y + 1.1) * K;
        d += `<text x="${f(lx)}" y="${f(ly)}" font-size="1.32" font-family="Georgia,serif" font-weight="700" text-anchor="middle" fill="${id === m.entrada || id === m.salida ? '#8b2a1a' : TINTA}" stroke="${SUELO}" stroke-width=".24" paint-order="stroke">${i + 1}</text>`;
      });
      if (m.entrada >= 0) d += escalera(m.salas[m.entrada], 'entrada');
      if (m.salida >= 0 && m.salida !== m.entrada) d += escalera(m.salas[m.salida], 'bajada');
      return d;
    }, recorte: dSuelo };
  }

  /* --------------------------------------------------------------------------------------------------------------- ASENTAMIENTO */
  function asentamiento(m) {
    let o = `<rect width="${m.ancho}" height="${m.alto}" fill="${PAPEL}"/>`;
    o += `<path d="${suave(m.contorno, true)}" fill="#e6d6ab" stroke="#cdb98a" stroke-width=".6"/>`;
    for (const c of m.campos) {
      const esq = G.esquinas(c);
      o += `<path d="${ruta(esq, true)}" fill="#e3d79a" stroke="#a9975e" stroke-width=".36"/>`;
      // surcos
      const [a, b, cc, dd] = esq, n = Math.max(4, Math.round((c.surco ? c.w : c.h) / 2.7));
      let s = '';
      for (let i = 1; i < n; i++) {
        const t = i / n;
        const p = c.surco ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] : [a[0] + (dd[0] - a[0]) * t, a[1] + (dd[1] - a[1]) * t];
        const q = c.surco ? [dd[0] + (cc[0] - dd[0]) * t, dd[1] + (cc[1] - dd[1]) * t] : [b[0] + (cc[0] - b[0]) * t, b[1] + (cc[1] - b[1]) * t];
        s += `M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`;
      }
      o += `<path d="${s}" stroke="#a9975e" stroke-width=".24" opacity=".7"/>`;
    }
    if (m.rio) {
      const d = suave(m.rio.puntos, false);
      o += `<path d="${d}" fill="none" stroke="${AGUA_BORDE}" stroke-width="${f(m.rio.ancho + 1.5)}" stroke-linecap="round"/>`;
      o += `<path d="${d}" fill="none" stroke="${AGUA}" stroke-width="${m.rio.ancho}" stroke-linecap="round"/>`;
      o += `<path d="${d}" fill="none" stroke="#c4d8d1" stroke-width=".36" stroke-dasharray="4.2 6.6" opacity=".8"/>`;
    }
    if (m.plaza) {
      const p = m.plaza;
      o += p.forma === 'circulo'
        ? `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(p.r)}" fill="#efe2bd" stroke="#a88d5c" stroke-width=".45"/>`
        : rect({ x: p.x, y: p.y, w: p.r * 2, h: p.r * 2, ang: p.ang }, `fill="#efe2bd" stroke="#a88d5c" stroke-width=".45"`);
    }
    // muralla bajo las calles: las calles pasan por las puertas
    if (m.muralla) {
      const mu = m.muralla, d = ruta(mu.puntos, true);
      o += mu.tipo === 'muralla'
        ? `<path d="${d}" fill="none" stroke="${TINTA}" stroke-width="${mu.grosor}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#8d7b5e" stroke-width="${f(mu.grosor - 1.2)}" stroke-linejoin="round"/>`
        : `<path d="${d}" fill="none" stroke="${TINTA}" stroke-width="${mu.grosor}" stroke-dasharray=".9 .5" stroke-linejoin="round"/>`;
    }
    // calles: borde oscuro y relleno claro, primero todas las de borde
    let bordes = '', rellenos = '';
    for (const c of m.calles) {
      const d = suave(c.puntos, false);
      bordes += `<path d="${d}" stroke-width="${f(c.ancho + 0.9)}"/>`;
      rellenos += `<path d="${d}" stroke-width="${c.ancho}"${c.tipo === 'principal' ? ' stroke="#f3e7c6"' : ''}/>`;
    }
    o += `<g fill="none" stroke="#9c8358" stroke-linecap="round" stroke-linejoin="round">${bordes}</g>`;
    o += `<g fill="none" stroke="#ecdfb9" stroke-linecap="round" stroke-linejoin="round">${rellenos}</g>`;
    if (m.plaza && m.plaza.forma === 'circulo') o += `<circle cx="${f(m.plaza.x)}" cy="${f(m.plaza.y)}" r="${f(m.plaza.r - 0.3)}" fill="#efe2bd"/>`;
    if (m.plaza && m.plaza.forma !== 'circulo') o += rect({ x: m.plaza.x, y: m.plaza.y, w: m.plaza.r * 2 - 0.6, h: m.plaza.r * 2 - 0.6, ang: m.plaza.ang }, `fill="#efe2bd"`);
    for (const p of m.puentes) {
      const r = { x: p.x, y: p.y, w: p.largo, h: p.ancho, ang: p.ang };
      o += rect(r, `fill="#c79b62" stroke="${TINTA}" stroke-width=".42"`);
    }
    if (m.muralla) {
      for (const [x, y] of m.muralla.torres) o += `<circle cx="${f(x)}" cy="${f(y)}" r="2.7" fill="#8d7b5e" stroke="${TINTA}" stroke-width=".6"/>`;
      for (const p of m.muralla.puertas) {
        const c = Math.cos(p.ang), s = Math.sin(p.ang), h = p.ancho / 2 + 1.5;
        for (const k of [-1, 1]) o += rect({ x: p.x + c * h * k, y: p.y + s * h * k, w: 3, h: 4.2, ang: p.ang }, `fill="#8d7b5e" stroke="${TINTA}" stroke-width=".48"`);
      }
    }
    // edificios: sombra, cuerpo y caballete
    let sombras = '', cuerpos = '', caballetes = '';
    for (const e of m.edificios) {
      const esq = G.esquinas(e);
      sombras += `<path d="${ruta(esq.map(([x, y]) => [x + 0.6, y + 0.6]), true)}"/>`;
      cuerpos += `<path d="${ruta(esq, true)}"${e.tipo === 'templo' ? ' fill="#a27b52"' : ''}/>`;
      const largo = e.w >= e.h, c = Math.cos(e.ang), s = Math.sin(e.ang), l = (largo ? e.w : e.h) / 2 - Math.min(e.w, e.h) / 2;
      const ux = largo ? c : -s, uy = largo ? s : c;
      if (l > 0.15) caballetes += `M${f(e.x - ux * l)} ${f(e.y - uy * l)}L${f(e.x + ux * l)} ${f(e.y + uy * l)}`;
      if (e.tipo === 'templo') caballetes += `M${f(e.x - 1.2)} ${f(e.y)}h2.4M${f(e.x)} ${f(e.y - 1.2)}v2.4`;
    }
    o += `<g fill="${TINTA}" opacity=".3">${sombras}</g>`;
    o += `<g fill="#c9a77a" stroke="${TINTA}" stroke-width=".4" stroke-linejoin="round">${cuerpos}</g>`;
    o += `<path d="${caballetes}" stroke="${TINTA}" stroke-width=".27" opacity=".7"/>`;
    for (const p of m.puestos) o += rect(p, `fill="#e9c27e" stroke="${TINTA}" stroke-width=".24"`);
    if (m.pozo) o += m.pozo.tipo === 'fuente'
      ? `<circle cx="${f(m.pozo.x)}" cy="${f(m.pozo.y)}" r="2.7" fill="${AGUA}" stroke="${TINTA}" stroke-width=".48"/><circle cx="${f(m.pozo.x)}" cy="${f(m.pozo.y)}" r=".75" fill="${TINTA}"/>`
      : `<circle cx="${f(m.pozo.x)}" cy="${f(m.pozo.y)}" r="1.35" fill="${AGUA}" stroke="${TINTA}" stroke-width=".48"/>`;
    // árboles
    let copas = '', somb = '';
    for (const a of m.arboles) {
      somb += `<circle cx="${f(a.x + 0.6)}" cy="${f(a.y + 0.6)}" r="${f(a.r)}"/>`;
      copas += `<circle cx="${f(a.x)}" cy="${f(a.y)}" r="${f(a.r)}"/>`;
    }
    o += `<g fill="${TINTA}" opacity=".22">${somb}</g><g fill="#a6ad78" stroke="#5f6a3e" stroke-width=".3">${copas}</g>`;
    // cartela y escala
    const t = m.escala.charAt(0).toUpperCase() + m.escala.slice(1);
    o += `<g font-family="Georgia,serif" fill="${TINTA}"><text x="${m.ancho * 0.04}" y="${m.alto * 0.06}" font-size="${f(m.ancho * 0.03)}" font-weight="700" font-style="italic" stroke="${PAPEL}" stroke-width="${f(m.ancho * 0.006)}" paint-order="stroke">${esc(m.nombre)}</text>`;
    o += `<text x="${m.ancho * 0.04}" y="${m.alto * 0.06 + m.ancho * 0.025}" font-size="${f(m.ancho * 0.016)}" stroke="${PAPEL}" stroke-width="${f(m.ancho * 0.004)}" paint-order="stroke">${t} · ${m.edificios.length} edificios</text></g>`;
    return { capa: o };
  }

  /* --------------------------------------------------------------------------------------------- ASENTAMIENTO ILUSTRADO
     Mismo modelo, otro dibujo: vista cenital pintada (hierba moteada, copas de árbol en capas con sombra, río con orilla de arena
     y brillos, puentes de tablones, tejados a dos aguas con color, campos arados y caminos de tierra). Solo cambia el render: la
     distribución es idéntica a la del esquemático. Los colores de tejado salen de un azar propio del dibujo («render:ilustrado»). */
  const tono = (hex, d) => {   // aclara (d > 0) u oscurece (d < 0) un color #rrggbb
    const n = parseInt(hex.slice(1), 16), c = v => Math.max(0, Math.min(255, Math.round(d >= 0 ? v + (255 - v) * d : v * (1 + d))));
    return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => c(v).toString(16).padStart(2, '0')).join('');
  };
  const TEJADOS = [['#b0683f', 0.3], ['#9a5a36', 0.22], ['#b98a55', 0.14], ['#8a6a54', 0.12], ['#6e7e94', 0.14], ['#5f6b7c', 0.08]];
  // polilínea desplazada a un lado (para los brillos del río)
  const desplaza = (pts, d) => pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [p[0] - dy / l * d, p[1] + dx / l * d];
  });

  function asentamientoIlustrado(m, pre) {
    const R = RNG.crear('render:ilustrado:' + m.semilla), S = m.ancho, semillaRuido = RNG.semillaNum(m.semilla) % 1000;
    const defs = `<filter id="${pre}-i-difuso" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation=".7"/></filter>`
      + `<filter id="${pre}-i-suave" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f(S * 0.012)}"/></filter>`
      + `<filter id="${pre}-i-manchas" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${f(12 / S)}" numOctaves="3" seed="${semillaRuido}"/>`
      + `<feColorMatrix type="matrix" values="0 0 0 0 .17  0 0 0 0 .3  0 0 0 0 .13  0 0 0 1.6 -.62"/></filter>`
      + `<filter id="${pre}-i-grano" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${semillaRuido + 1}"/>`
      + `<feColorMatrix type="matrix" values="0 0 0 0 .95  0 0 0 0 .97  0 0 0 0 .8  0 0 0 .9 -.38"/></filter>`
      + `<radialGradient id="${pre}-i-torre" cx=".38" cy=".35" r=".75"><stop offset="0" stop-color="#cfc8ba"/><stop offset="1" stop-color="#77706a"/></radialGradient>`
      + `<radialGradient id="${pre}-i-cupula" cx=".38" cy=".35" r=".75"><stop offset="0" stop-color="#a9b7c8"/><stop offset="1" stop-color="#4f5d70"/></radialGradient>`
      + `<radialGradient id="${pre}-i-fuente" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8fd0de"/><stop offset="1" stop-color="#3d8aa2"/></radialGradient>`;
    let o = `<rect width="${S}" height="${m.alto}" fill="#8fb068"/>`;
    o += `<rect width="${S}" height="${m.alto}" filter="url(#${pre}-i-manchas)"/>`;
    o += `<rect width="${S}" height="${m.alto}" filter="url(#${pre}-i-grano)" opacity=".35"/>`;
    // el casco: hierba más clara y pisada, de borde difuso
    o += `<path d="${suave(m.contorno, true)}" fill="#a9c27e" opacity=".75" filter="url(#${pre}-i-suave)"/>`;
    // campos arados
    for (const c of m.campos) {
      const esq = G.esquinas(c);
      o += `<path d="${ruta(esq.map(([x, y]) => [x + 0.8, y + 0.8]), true)}" fill="#1f2a1a" opacity=".25" filter="url(#${pre}-i-difuso)"/>`;
      o += `<path d="${ruta(esq, true)}" fill="#7b6550" stroke="#4d3d2e" stroke-width=".35" stroke-linejoin="round"/>`;
      const [a, b, cc, dd] = esq, n = Math.max(6, Math.round((c.surco ? c.w : c.h) / 1.1));
      let s = '';
      for (let i = 1; i < n; i++) {
        const t = i / n;
        const p = c.surco ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] : [a[0] + (dd[0] - a[0]) * t, a[1] + (dd[1] - a[1]) * t];
        const q = c.surco ? [dd[0] + (cc[0] - dd[0]) * t, dd[1] + (cc[1] - dd[1]) * t] : [b[0] + (cc[0] - b[0]) * t, b[1] + (cc[1] - b[1]) * t];
        s += `M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`;
      }
      o += `<path d="${s}" stroke="#56442f" stroke-width=".28" opacity=".8"/><path d="${s}" stroke="#9a8268" stroke-width=".12" opacity=".6" transform="translate(.3 .3)"/>`;
    }
    // río: orilla de arena, borde oscuro, agua, centro más claro y brillos
    if (m.rio) {
      const d = suave(m.rio.puntos, false), a = m.rio.ancho;
      o += `<path d="${d}" fill="none" stroke="#d8cc98" stroke-width="${f(a + 4)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      o += `<path d="${d}" fill="none" stroke="#2d6476" stroke-width="${f(a + 0.8)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      o += `<path d="${d}" fill="none" stroke="#4a95ad" stroke-width="${f(a)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      o += `<path d="${d}" fill="none" stroke="#69afc3" stroke-width="${f(a * 0.5)}" stroke-linecap="round" stroke-linejoin="round" opacity=".75" filter="url(#${pre}-i-difuso)"/>`;
      for (const k of [-0.3, 0.3]) o += `<path d="${suave(desplaza(m.rio.puntos, a * k), false)}" fill="none" stroke="#e9f6f8" stroke-width="${f(a * 0.04 + 0.15)}" stroke-dasharray="${f(a * 1.6)} ${f(a * 0.7)} ${f(a * 0.4)} ${f(a * 1.1)}" stroke-linecap="round" opacity=".6"/>`;
    }
    // plaza empedrada
    if (m.plaza) {
      const p = m.plaza, forma = p.forma === 'circulo'
        ? (extra, dr = 0) => `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(p.r + dr)}" ${extra}/>`
        : (extra, dr = 0) => rect({ x: p.x, y: p.y, w: p.r * 2 + dr * 2, h: p.r * 2 + dr * 2, ang: p.ang }, extra);
      o += forma(`fill="#cdbf98" stroke="#a8966c" stroke-width=".4"`);
      o += forma(`fill="none" stroke="#b9ab84" stroke-width=".25" stroke-dasharray=".6 .5" opacity=".8"`, -1.2);
    }
    // muralla (bajo los caminos, que pasan por las puertas)
    if (m.muralla) {
      const mu = m.muralla, d = ruta(mu.puntos, true);
      o += `<path d="${d}" fill="none" stroke="#1e2a1a" stroke-width="${f(mu.grosor + 1)}" stroke-linejoin="round" opacity=".35" filter="url(#${pre}-i-difuso)" transform="translate(.8 .8)"/>`;
      o += mu.tipo === 'muralla'
        ? `<path d="${d}" fill="none" stroke="#4f4a42" stroke-width="${f(mu.grosor + 0.6)}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#a39c8d" stroke-width="${f(mu.grosor)}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#c9c2b2" stroke-width="${f(mu.grosor * 0.3)}" stroke-linejoin="round" stroke-dasharray="1.2 .8"/>`
        : `<path d="${d}" fill="none" stroke="#3e2a18" stroke-width="${f(mu.grosor + 0.4)}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#7a5534" stroke-width="${f(mu.grosor)}" stroke-dasharray=".55 .25" stroke-linejoin="round"/>`;
    }
    // caminos de tierra
    let bordes = '', tierra = '', huella = '';
    for (const c of m.calles) {
      const d = suave(c.puntos, false);
      bordes += `<path d="${d}" stroke-width="${f(c.ancho + 0.9)}"/>`;
      tierra += `<path d="${d}" stroke-width="${f(c.ancho)}"/>`;
      huella += `<path d="${d}" stroke-width="${f(c.ancho * 0.35)}"/>`;
    }
    o += `<g fill="none" stroke="#a88f63" stroke-linecap="round" stroke-linejoin="round" opacity=".9">${bordes}</g>`;
    o += `<g fill="none" stroke="#d6c193" stroke-linecap="round" stroke-linejoin="round">${tierra}</g>`;
    o += `<g fill="none" stroke="#e4d4ac" stroke-linecap="round" stroke-linejoin="round" opacity=".55">${huella}</g>`;
    if (m.plaza && m.plaza.forma === 'circulo') o += `<circle cx="${f(m.plaza.x)}" cy="${f(m.plaza.y)}" r="${f(m.plaza.r - 0.3)}" fill="#cdbf98"/>`;
    if (m.plaza && m.plaza.forma !== 'circulo') o += rect({ x: m.plaza.x, y: m.plaza.y, w: m.plaza.r * 2 - 0.6, h: m.plaza.r * 2 - 0.6, ang: m.plaza.ang }, `fill="#cdbf98"`);
    // puentes de tablones
    for (const p of m.puentes) {
      const r = { x: p.x, y: p.y, w: p.largo, h: p.ancho, ang: p.ang }, c = Math.cos(p.ang), s = Math.sin(p.ang);
      o += rect({ ...r, x: r.x + 0.9, y: r.y + 0.9 }, `fill="#132018" opacity=".4" filter="url(#${pre}-i-difuso)"`);
      o += rect(r, `fill="#8a5a33" stroke="#3b2414" stroke-width=".3"`);
      let tablas = '';
      for (let t = -p.largo / 2 + 0.6; t < p.largo / 2; t += 0.6) {
        const x = p.x + c * t, y = p.y + s * t;
        tablas += `M${f(x + s * p.ancho / 2)} ${f(y - c * p.ancho / 2)}L${f(x - s * p.ancho / 2)} ${f(y + c * p.ancho / 2)}`;
      }
      o += `<path d="${tablas}" stroke="#5a3a20" stroke-width=".1"/>`;
      for (const k of [-1, 1]) { const ox = -s * k * (p.ancho / 2 - 0.2), oy = c * k * (p.ancho / 2 - 0.2); o += `<path d="M${f(p.x + ox - c * p.largo / 2)} ${f(p.y + oy - s * p.largo / 2)}l${f(c * p.largo)} ${f(s * p.largo)}" stroke="#4a2e18" stroke-width=".35"/>`; }
    }
    if (m.muralla) {
      for (const [x, y] of m.muralla.torres) o += `<circle cx="${f(x + 0.8)}" cy="${f(y + 0.8)}" r="2.9" fill="#1e2a1a" opacity=".35" filter="url(#${pre}-i-difuso)"/><circle cx="${f(x)}" cy="${f(y)}" r="2.7" fill="url(#${pre}-i-torre)" stroke="#3f3a33" stroke-width=".35"/>`;
      for (const p of m.muralla.puertas) {
        const c = Math.cos(p.ang), s = Math.sin(p.ang), h = p.ancho / 2 + 1.5;
        for (const k of [-1, 1]) o += rect({ x: p.x + c * h * k, y: p.y + s * h * k, w: 3, h: 4.2, ang: p.ang }, `fill="#a39c8d" stroke="#3f3a33" stroke-width=".35"`);
      }
    }
    // edificios: sombra difusa, tejado a dos aguas (cara clara y oscura), tejas y caballete
    let sombras = '', tejados = '';
    for (const e of m.edificios) {
      const esq = G.esquinas(e);
      sombras += `<path d="${ruta(esq.map(([x, y]) => [x + 1, y + 1.1]), true)}"/>`;
      let base = e.tipo === 'templo' ? '#66768c' : null;
      if (!base) { let t = R.sig(); for (const [col, p] of TEJADOS) { t -= p; if (t <= 0) { base = col; break; } } base = base || TEJADOS[0][0]; }
      base = tono(base, R.rango(-0.08, 0.08));
      const largo = e.w >= e.h, c = Math.cos(e.ang), s = Math.sin(e.ang);
      const ux = largo ? c : -s, uy = largo ? s : c, L = (largo ? e.w : e.h) / 2, A = (largo ? e.h : e.w) / 2;   // u: caballete
      const vx = -uy, vy = ux, P = (a, b) => [e.x + ux * a + vx * b, e.y + uy * a + vy * b];
      const claro = tono(base, 0.18), oscuro = tono(base, -0.22), linea = tono(base, -0.45);
      tejados += `<path d="${ruta([P(-L, 0), P(L, 0), P(L, -A), P(-L, -A)], true)}" fill="${claro}"/>`;
      tejados += `<path d="${ruta([P(-L, 0), P(L, 0), P(L, A), P(-L, A)], true)}" fill="${oscuro}"/>`;
      let tejas = '';
      for (const k of [-0.66, -0.33, 0.33, 0.66]) tejas += `M${f(P(-L, A * k)[0])} ${f(P(-L, A * k)[1])}L${f(P(L, A * k)[0])} ${f(P(L, A * k)[1])}`;
      tejados += `<path d="${tejas}" stroke="${linea}" stroke-width=".1" opacity=".45"/>`;
      tejados += `<path d="${ruta(esq, true)}" fill="none" stroke="#21170f" stroke-width=".22" stroke-linejoin="round"/>`;
      tejados += `<path d="M${f(P(-L, 0)[0])} ${f(P(-L, 0)[1])}L${f(P(L, 0)[0])} ${f(P(L, 0)[1])}" stroke="${linea}" stroke-width=".25"/>`;
      if (e.tipo === 'templo') {   // torre redonda con cúpula en un extremo
        const [tx, ty] = P(L - A * 0.6, 0), tr = A * 0.55;
        tejados += `<circle cx="${f(tx)}" cy="${f(ty)}" r="${f(tr)}" fill="url(#${pre}-i-cupula)" stroke="#21170f" stroke-width=".22"/><circle cx="${f(tx)}" cy="${f(ty)}" r="${f(tr * 0.5)}" fill="none" stroke="#3a4656" stroke-width=".12"/>`;
      }
    }
    o += `<g fill="#132018" opacity=".45" filter="url(#${pre}-i-difuso)">${sombras}</g>${tejados}`;
    // puestos del mercado: toldos a rayas
    for (const p of m.puestos) {
      const col = R.elige(['#b8463a', '#3f6f9a', '#c99a3a']);
      o += rect(p, `fill="${col}" stroke="#2a1d12" stroke-width=".12"`) + rect({ ...p, w: p.w * 0.33 }, `fill="#efe4c8" opacity=".85"`);
    }
    if (m.pozo) {
      const r = m.pozo.tipo === 'fuente' ? 2.7 : 1.35;
      o += `<circle cx="${f(m.pozo.x)}" cy="${f(m.pozo.y)}" r="${f(r + 0.5)}" fill="#9c958a" stroke="#3f3a33" stroke-width=".25"/><circle cx="${f(m.pozo.x)}" cy="${f(m.pozo.y)}" r="${f(r)}" fill="url(#${pre}-i-fuente)"/>`;
    }
    // árboles: sombra difusa, copa en lóbulos con contorno, capa media y brillo (las copas cercanas se funden en manchas)
    let somb = '', base = '', medio = '', luz = '';
    for (const a of m.arboles) {
      const r = a.r * 1.3, g0 = R.rango(0, 6.283);   // copas algo mayores que en el esquemático: se funden en manchas de bosque
      somb += `<circle cx="${f(a.x + r * 0.35)}" cy="${f(a.y + r * 0.45)}" r="${f(r * 1.05)}"/>`;
      base += `<circle cx="${f(a.x)}" cy="${f(a.y)}" r="${f(r * 0.8)}"/>`;
      for (let k = 0; k < 5; k++) { const ang = g0 + k * 1.2566; base += `<circle cx="${f(a.x + Math.cos(ang) * r * 0.5)}" cy="${f(a.y + Math.sin(ang) * r * 0.5)}" r="${f(r * R.rango(0.42, 0.55))}"/>`; }
      medio += `<circle cx="${f(a.x - r * 0.15)}" cy="${f(a.y - r * 0.15)}" r="${f(r * 0.55)}"/>`;
      for (let k = 0; k < 3; k++) { const ang = g0 + k * 2.09 + 0.5; medio += `<circle cx="${f(a.x - r * 0.15 + Math.cos(ang) * r * 0.35)}" cy="${f(a.y - r * 0.15 + Math.sin(ang) * r * 0.35)}" r="${f(r * 0.32)}"/>`; }
      luz += `<circle cx="${f(a.x - r * 0.32)}" cy="${f(a.y - r * 0.34)}" r="${f(r * 0.24)}"/>`;
    }
    o += `<g fill="#0f1a12" opacity=".5" filter="url(#${pre}-i-difuso)">${somb}</g>`;
    o += `<g fill="#2c5644" stroke="#16291f" stroke-width=".25">${base}</g><g fill="#3c7258">${medio}</g><g fill="#5c977a" opacity=".85">${luz}</g>`;
    return { capa: o + cartela(m) + `<rect width="${S}" height="${m.alto}" fill="none" stroke="#1c2a20" stroke-width="${f(S * 0.006)}"/>`, defs };
  }
  // el nombre del asentamiento y cuántos edificios tiene, arriba a la izquierda
  function cartela(m) {
    const t = m.escala.charAt(0).toUpperCase() + m.escala.slice(1);
    return `<g font-family="Georgia,serif" fill="#2a1d12"><text x="${m.ancho * 0.04}" y="${m.alto * 0.06}" font-size="${f(m.ancho * 0.03)}" font-weight="700" font-style="italic" stroke="#f3ead2" stroke-width="${f(m.ancho * 0.006)}" paint-order="stroke">${esc(m.nombre)}</text>`
      + `<text x="${m.ancho * 0.04}" y="${m.alto * 0.06 + m.ancho * 0.025}" font-size="${f(m.ancho * 0.016)}" stroke="#f3ead2" stroke-width="${f(m.ancho * 0.004)}" paint-order="stroke">${t} · ${m.edificios.length} edificios</text></g>`;
  }

  /* --------------------------------------------------------------------------------------------------------------- CAMPAMENTO */
  function campamento(m, R) {
    const P = m.params;
    let o = `<rect width="${m.ancho}" height="${m.alto}" fill="${P.alrededor === 'despejado' ? '#e7e2b6' : '#dcdcac'}"/>`;
    // curvas de nivel y trazos de pendiente (hacia fuera)
    if (m.curvas.length) {
      let curvas = '', trazos = '';
      m.curvas.forEach((c, i) => {
        curvas += `<path d="${suave(c.puntos, true)}" stroke-width="${i % 3 === 2 ? 0.21 : 0.12}"/>`;
        for (let k = 0; k < c.puntos.length; k += 3) {
          const [x, y] = c.puntos[k], dx = x - m.centro.x, dy = y - m.centro.y, l = Math.hypot(dx, dy) || 1;
          trazos += `M${f(x)} ${f(y)}l${f(dx / l * 0.66)} ${f(dy / l * 0.66)}`;
        }
      });
      o += `<g fill="none" stroke="#8a6a44" opacity=".75">${curvas}</g><path d="${trazos}" stroke="#8a6a44" stroke-width=".09" opacity=".6"/>`;
    }
    // claro (más claro) y sendero
    o += `<path d="${suave(m.claro.puntos, true)}" fill="#efe5c2" stroke="#c9b98a" stroke-width=".18"/>`;
    o += `<path d="${suave(m.sendero.puntos, false)}" fill="none" stroke="#e8d9ad" stroke-width="${m.sendero.ancho}" stroke-linecap="round"/>`;
    o += `<path d="${suave(m.sendero.puntos, false)}" fill="none" stroke="#b39a68" stroke-width=".1" stroke-dasharray=".36 .48"/>`;
    // hierba
    let h = '';
    for (const p of m.hierba) h += `M${f(p.x - 0.18)} ${f(p.y)}l.18 -.36l.18 .36`;
    o += `<path d="${h}" fill="none" stroke="#7e8a50" stroke-width=".08" opacity=".7"/>`;
    if (m.rio) {
      const d = suave(m.rio.puntos, false);
      o += `<path d="${d}" fill="none" stroke="${AGUA_BORDE}" stroke-width="${f(m.rio.ancho + 0.6)}" stroke-linecap="round"/>`;
      o += `<path d="${d}" fill="none" stroke="${AGUA}" stroke-width="${f(m.rio.ancho)}" stroke-linecap="round"/>`;
      o += `<path d="${d}" fill="none" stroke="#c4d8d1" stroke-width=".15" stroke-dasharray="1.5 2.7" opacity=".9"/>`;
    }
    // rocas y matas
    for (const r of m.rocas) {
      const n = 6, pts = [];
      for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, k = r.r * R.rango(0.75, 1.1); pts.push([r.x + k * Math.cos(a), r.y + k * Math.sin(a)]); }
      o += `<path d="${ruta(pts, true)}" fill="#b9b2a0" stroke="${TINTA}" stroke-width=".1"/>`;
    }
    let matas = '';
    for (const a of m.matas) matas += `<circle cx="${f(a.x)}" cy="${f(a.y)}" r="${f(a.r)}"/>`;
    o += `<g fill="#9fb070" stroke="#56653a" stroke-width=".09">${matas}</g>`;
    // objetos del campamento
    for (const s of m.asientos) o += s.tipo === 'tronco'
      ? rect(s, `fill="#9a6b3e" stroke="${TINTA}" stroke-width=".09"`) + `<path d="${ruta(G.esquinas({ ...s, h: 0.01 }).slice(0, 2), false)}" stroke="${TINTA}" stroke-width=".05" opacity=".6"/>`
      : `<circle cx="${f(s.x)}" cy="${f(s.y)}" r="${f(s.w / 2)}" fill="#b9b2a0" stroke="${TINTA}" stroke-width=".09"/>`;
    for (const t of m.tiendas) {
      if (t.tipo === 'tienda') {
        o += rect(t, `fill="#d8c08a" stroke="${TINTA}" stroke-width=".1"`);
        // caballete hacia el fuego
        const c = Math.cos(t.ang), s = Math.sin(t.ang), l = t.w / 2;
        o += `<path d="M${f(t.x - c * l)} ${f(t.y - s * l)}L${f(t.x + c * l)} ${f(t.y + s * l)}" stroke="${TINTA}" stroke-width=".09"/>`;
      } else {
        o += rect(t, `fill="#b07c55" stroke="${TINTA}" stroke-width=".09"`);
        o += rect({ x: t.x + Math.sin(t.ang) * (t.h / 2 - 0.3), y: t.y - Math.cos(t.ang) * (t.h / 2 - 0.3), w: t.w - 0.24, h: 0.36, ang: t.ang }, `fill="#efe5c2" stroke="${TINTA}" stroke-width=".06"`);
      }
    }
    if (m.lena) {
      const c = Math.cos(m.lena.ang), s = Math.sin(m.lena.ang);
      for (let k = -1; k <= 1; k++) o += rect({ x: m.lena.x - s * k * 0.24, y: m.lena.y + c * k * 0.24, w: 1.2, h: 0.21, ang: m.lena.ang }, `fill="#8a5a2b" stroke="${TINTA}" stroke-width=".05"`);
    }
    for (const b of m.bultos) o += `<circle cx="${f(b.x)}" cy="${f(b.y)}" r="${f(b.r)}" fill="#8d6b45" stroke="${TINTA}" stroke-width=".08"/>`;
    // hoguera: anillo de piedras y llama, en el centro exacto
    const F = m.fogata;
    let piedras = '';
    for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * Math.PI; piedras += `<circle cx="${f(F.x + 0.9 * Math.cos(a))}" cy="${f(F.y + 0.9 * Math.sin(a))}" r=".22"/>`; }
    o += `<g fill="#9a9384" stroke="${TINTA}" stroke-width=".06">${piedras}</g>`;
    o += `<circle cx="${F.x}" cy="${F.y}" r="${F.r}" fill="#3a2414"/>`;
    const llama = [];
    for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * Math.PI, k = i % 2 ? F.r * 0.45 : F.r * 0.95; llama.push([F.x + k * Math.cos(a), F.y + k * Math.sin(a)]); }
    o += `<path d="${ruta(llama, true)}" fill="#f08a24" stroke="#b83a12" stroke-width=".06"/><circle cx="${F.x}" cy="${F.y}" r="${f(F.r * 0.35)}" fill="#ffd45a"/>`;
    // árboles al final: copas por encima de todo
    let sombras = '', copas = '', troncos = '';
    for (const a of m.arboles) {
      sombras += `<circle cx="${f(a.x + 0.36)}" cy="${f(a.y + 0.36)}" r="${f(a.r)}"/>`;
      copas += `<circle cx="${f(a.x)}" cy="${f(a.y)}" r="${f(a.r)}"/>`;
      troncos += `<circle cx="${f(a.x)}" cy="${f(a.y)}" r=".2"/>`;
    }
    o += `<g fill="${TINTA}" opacity=".25">${sombras}</g><g fill="#7f9a58" stroke="#3f4f2a" stroke-width=".1" fill-opacity=".92">${copas}</g><g fill="#5a3e22">${troncos}</g>`;
    return { capa: o };
  }
  /* --------------------------------------------------------------------------------------------------------------- rejilla */
  /* Casillas cuadradas: líneas en x0 + n·lado (y0 + n·lado) y el marco del mapa. El grosor y la opacidad se pueden ajustar desde fuera con
     --mp-trazo-rejilla (en metros) y --mp-opacidad-rejilla; sin ellas, los de siempre. */
  const f4 = n => Math.round(n * 1e4) / 1e4;
  const trazoBase = lado => f(lado < 2.5 ? 0.055 : lado * 0.03);
  function lineas(T) {
    const L = T.casilla_m, estilo = `stroke-width:var(--mp-trazo-rejilla,${trazoBase(L)}px);opacity:var(--mp-opacidad-rejilla,.45)`;
    let d = '';
    for (let n = Math.ceil(-T.x0 / L - 1e-9); T.x0 + n * L <= T.ancho + 1e-9; n++) d += `M${f(T.x0 + n * L)} 0V${T.alto}`;
    for (let n = Math.ceil(-T.y0 / L - 1e-9); T.y0 + n * L <= T.alto + 1e-9; n++) d += `M0 ${f(T.y0 + n * L)}H${T.ancho}`;
    d += `M0 0H${T.ancho}V${T.alto}H0z`;
    return `<path d="${d}" fill="none" stroke="${TINTA}" style="${estilo}"/>`;
  }

  /* Relleno por tipo (opción colorear): no casilla a casilla (en una ciudad con casillas de 1,5 m serían 160 000 rectángulos), sino el
     contorno de cada región del mismo color. Cada casilla aporta sus bordes con vecinas de otro color, orientados siempre en el mismo
     sentido; se encadenan en lazos y los huecos salen en sentido contrario, así que la regla «nonzero» los deja vacíos. */
  const DIR_BORDE = [[0, -1], [1, 0], [0, 1], [-1, 0]];   // lados del polígono de la casilla: arriba, derecha, abajo, izquierda
  const num = v => String(v).replace(/^(-?)0\./, '$1.');
  function colores(T) {
    const color = new Map();
    for (const c of T.celdas) color.set(c.q + ',' + c.r, COLORES[c.t] || '#999');
    const regiones = new Map();   // color → (vértice de salida → bordes que salen de él)
    const clave = p => Math.round(p[0] * 1000) + ',' + Math.round(p[1] * 1000);
    for (const c of T.celdas) {
      const col = color.get(c.q + ',' + c.r);
      if (!regiones.has(col)) regiones.set(col, new Map());
      const salidas = regiones.get(col), p = T.poligono(c);
      DIR_BORDE.forEach(([dq, dr], i) => {
        if (color.get((c.q + dq) + ',' + (c.r + dr)) === col) return;
        const a = p[i], b = p[(i + 1) % p.length], k = clave(a);
        if (!salidas.has(k)) salidas.set(k, []);
        salidas.get(k).push({ a, b, kb: clave(b) });
      });
    }
    let o = '';
    for (const [col, salidas] of regiones) {
      let d = '';
      for (const lista of salidas.values()) while (lista.length) {
        // un lazo: coordenadas redondeadas a centímetros y pasos relativos entre puntos ya redondeados (no se acumula error)
        let e = lista.pop(), px = Math.round(e.a[0] * 100), py = Math.round(e.a[1] * 100);
        const pasos = [];
        d += `M${num(px / 100)} ${num(py / 100)}`;
        for (;;) {
          const nx = Math.round(e.b[0] * 100), ny = Math.round(e.b[1] * 100), dx = nx - px, dy = ny - py, u = pasos[pasos.length - 1];
          if (u && u[0] * dy === u[1] * dx && u[0] * dx + u[1] * dy > 0) { u[0] += dx; u[1] += dy; } else pasos.push([dx, dy]);   // bordes en línea recta: uno solo
          px = nx; py = ny;
          const sig = salidas.get(e.kb);
          if (!sig || !sig.length) break;
          e = sig.pop();
        }
        d += 'l' + pasos.map(([x, y]) => [x, y].map(v => (v < 0 ? '' : ' ') + num(v / 100)).join('')).join('') + 'z';
      }
      o += `<path d="${d}" fill="${col}" opacity=".45"/>`;
    }
    return o;
  }

  /* Rosa de los vientos (diseño propio): norte siempre arriba. Centro (cx, cy) y radio r de las puntas, en las unidades de quien la
     pinta (metros en la franja del mapa; lo que sea si se pinta suelta). Con letras llega hasta ~1,55·r del centro.
       esquemático: anillo sencillo, 4 puntas de dos tonos (la del norte en rojo) y las letras N, E, S, O.
       ilustrado:   doble anillo con 32 marcas, 4 puntas largas y 4 intermedias más cortas; letras NE, SE, SO, NO si se pide. */
  function rosa(cx, cy, r, op = {}) {
    const ilu = op.estilo === 'ilustrado' || op.estilo === 'pintado', ROJO = '#8b2a1a', CLARO = ilu ? '#efe3c4' : PAPEL;
    const P = (ang, d) => [cx + d * Math.sin(ang), cy - d * Math.cos(ang)];   // ángulo desde el norte, en el sentido del reloj
    const pt = p => `${f4(p[0])} ${f4(p[1])}`, g = Math.PI / 180, sw = r * (ilu ? 0.035 : 0.04);
    let o = `<g class="${op.clase || 'mp-rosa'}" font-family="Georgia,serif" stroke-linejoin="round">`;
    o += `<circle cx="${f4(cx)}" cy="${f4(cy)}" r="${f4(r * 0.78)}" fill="${CLARO}" stroke="${TINTA}" stroke-width="${f4(sw)}"/>`;
    if (ilu) {
      o += `<circle cx="${f4(cx)}" cy="${f4(cy)}" r="${f4(r * 0.68)}" fill="none" stroke="${TINTA}" stroke-width="${f4(sw * 0.6)}"/>`;
      let d = '';
      for (let i = 0; i < 32; i++) { const a = i * 11.25 * g, d0 = i % 4 ? 0.72 : 0.68; d += `M${pt(P(a, r * d0))}L${pt(P(a, r * 0.78))}`; }
      o += `<path d="${d}" stroke="${TINTA}" stroke-width="${f4(sw * 0.5)}"/>`;
    }
    // una punta: dos triángulos (mitad oscura y mitad clara) del centro a la punta
    const punta = (a, largo, ancho, oscuro) => {
      const t = P(a, largo), iz = P(a - 45 * g, ancho), de = P(a + 45 * g, ancho), c = [cx, cy];
      return `<path d="M${pt(c)}L${pt(t)}L${pt(iz)}Z" fill="${oscuro}" stroke="${TINTA}" stroke-width="${f4(sw * 0.7)}"/><path d="M${pt(c)}L${pt(t)}L${pt(de)}Z" fill="${CLARO}" stroke="${TINTA}" stroke-width="${f4(sw * 0.7)}"/>`;
    };
    if (ilu) for (const a of [45, 135, 225, 315]) o += punta(a * g, r * 0.6, r * 0.12, '#7a6a4f');
    for (const a of [90, 180, 270, 0]) o += punta(a * g, r, r * 0.17, a === 0 ? ROJO : TINTA);
    o += `<circle cx="${f4(cx)}" cy="${f4(cy)}" r="${f4(r * 0.06)}" fill="${CLARO}" stroke="${TINTA}" stroke-width="${f4(sw * 0.6)}"/>`;
    const letra = (txt, a, d, tam, color) => { const p = P(a, d); return `<text x="${f4(p[0])}" y="${f4(p[1] + tam * 0.36)}" font-size="${f4(tam)}" text-anchor="middle" fill="${color}" font-weight="700" stroke="${CLARO}" stroke-width="${f4(tam * 0.18)}" paint-order="stroke">${txt}</text>`; };
    o += letra('N', 0, r * 1.3, r * 0.5, ROJO) + letra('E', 90 * g, r * 1.32, r * 0.44, TINTA) + letra('S', 180 * g, r * 1.3, r * 0.44, TINTA) + letra('O', 270 * g, r * 1.32, r * 0.44, TINTA);
    if (ilu && op.intermedias) for (const [t, a] of [['NE', 45], ['SE', 135], ['SO', 225], ['NO', 315]]) o += letra(t, a * g, r * 1.12, r * 0.2, TINTA);
    return o + '</g>';
  }

  /* el lienzo entero (mapa + franja de papel del pie), en metros. Sin pie (pie:false), la franja mide 0 */
  const FRANJA = 0.065;
  function lienzo(m, op = {}) {
    const { ancho, alto } = GM.metros(m), franja = op.pie === false ? 0 : f(ancho * FRANJA);
    return { ancho, alto: alto + franja, mapa: alto, franja };
  }

  function svg(m, op = {}) {
    const pre = /^[A-Za-z][\w-]{0,30}$/.test(op.prefijo || '') ? op.prefijo : 'mp';
    // el pintado sin su imagen (aún se está haciendo) es el Moderno
    const pintado = op.estilo === 'pintado' && !!op.fondo, estilo = op.estilo === 'pintado' ? 'ilustrado' : ['tinta', 'ilustrado'].includes(op.estilo) ? op.estilo : 'esquematico';
    const R = RNG.crear('render:' + m.tipo + ':' + m.semilla);
    const dib = m.tipo === 'mazmorra' ? mazmorra(m, R, pintado ? 'pintado' : estilo)
      : pintado ? { capa: '', despues: m.tipo === 'asentamiento' ? () => cartela(m) : null }
      : m.tipo === 'asentamiento' ? (estilo === 'ilustrado' ? asentamientoIlustrado(m, pre) : asentamiento(m)) : campamento(m, R);
    const T = op.rejilla ? (op.rejilla.celdas ? op.rejilla : GM.rejilla(m, op.casilla_m)) : null;
    const Lz = lienzo(m, op), ancho = Lz.ancho, alto = Lz.mapa, total = Lz.alto;
    const k = GM.escalaPx(m, { ...op, casilla_m: T ? T.casilla_m : op.casilla_m });
    let o = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ancho} ${f(total)}" width="${f(ancho * k)}" height="${f(total * k)}">`;
    o += `<defs><clipPath id="${pre}-marco"><rect width="${ancho}" height="${alto}"/></clipPath>${dib.recorte ? `<clipPath id="${pre}-suelo"><path d="${dib.recorte}" clip-rule="evenodd"/></clipPath>` : ''}${dib.defs || ''}</defs>`;
    o += `<rect width="${ancho}" height="${f(total)}" fill="${PAPEL}"/>`;
    o += `<g clip-path="url(#${pre}-marco)">` + (pintado ? `<image href="${esc(op.fondo)}" width="${ancho}" height="${alto}" preserveAspectRatio="none"/>` : estilo === 'ilustrado' && m.tipo === 'campamento' ? aColor(dib.capa) : dib.capa);
    // la rejilla es una capa encima del dibujo (en la mazmorra, recortada al suelo): no cambia el mapa
    if (T) o += `<g class="mp-rejilla" data-casilla-m="${T.casilla_m}"${dib.recorte && !op.colorear ? ` clip-path="url(#${pre}-suelo)"` : ''}>${op.colorear ? colores(T) : ''}${lineas(T)}</g>`;
    if (dib.despues) o += dib.despues();
    o += `</g>`;
    if (op.pie !== false) {
      // franja de papel bajo el mapa con el pie (tipo y semilla) y la barra de escala: así nunca tapan el mapa
      const banda = Lz.franja;
      o += `<path d="M0 ${alto}H${ancho}" stroke="${TINTA}" stroke-width="${f(ancho * 0.002)}"/>`;
      const largo = ancho > 400 ? 50 : ancho > 150 ? 25 : ancho > 60 ? 10 : 5, gr = ancho * 0.004, by = alto + banda * 0.62, bx = ancho - largo - ancho * 0.03;
      const pie = { mazmorra: m.estilo === 'cueva' ? 'Cueva' : 'Mazmorra', asentamiento: 'Asentamiento', campamento: 'Campamento' }[m.tipo] + ' · semilla «' + esc(m.semilla) + '»' + (T ? ` · casillas de ${coma(T.casilla_m)} m` : '');
      o += `<g font-family="Georgia,serif" fill="${TINTA}" font-size="${f(gr * 3.5)}"><text x="${f(ancho * 0.03)}" y="${f(by + gr)}" font-style="italic">${pie}</text>`;
      o += `<path d="M${f(bx)} ${f(by)}h${largo}" stroke="${TINTA}" stroke-width="${f(gr)}"/><path d="M${f(bx)} ${f(by - gr * 1.5)}v${f(gr * 3)}M${f(bx + largo)} ${f(by - gr * 1.5)}v${f(gr * 3)}" stroke="${TINTA}" stroke-width="${f(gr * 0.6)}"/><text x="${f(bx + largo / 2)}" y="${f(by - gr * 2)}" text-anchor="middle">${largo} m</text></g>`;
      // rosa de los vientos en la franja, entre el pie y la barra de escala (la franja es papel: no tapa el mapa)
      if (op.rosa !== false) { const rr = banda * 0.3; o += rosa(Math.max(ancho * 0.5, bx - ancho * 0.04 - rr * 1.6), alto + banda / 2, rr, { estilo }); }
    }
    return (estilo === 'tinta' ? aTinta(o) : o) + `</svg>`;
  }

  return { svg, rosa, lienzo, contornoCueva, COLORES };
})());
