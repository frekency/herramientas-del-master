window.GenMapas.tipos.mazmorra=(()=>{
/* Generador de MAZMORRAS. Puro: sin DOM, sin Math.random; misma semilla y parámetros → mismo mapa. Se usa a través de la API de
   js/mapas/generador-mapas-core.js (se carga detrás de él).

   GenMapas.generar('mazmorra', parametros, semilla) → modelo
   parámetros (todos opcionales; se acotan):
     ancho, alto   tamaño en casillas (de 1,5 metros). Por defecto 48 × 36 (72 × 54 m).
     salas         cuántas salas se intentan colocar (2-60). Por defecto 12. Si no caben, salen menos (modelo.salas.length).
     tamMin,tamMax lado de las salas en casillas (3-16). Por defecto 4 y 9.
     bucles        0-1: probabilidad de añadir cada pasillo «extra» (fuera del árbol mínimo) que forma un bucle. Por defecto .25.
     puertas       0-1: en cada abertura entre pasillo y sala, probabilidad de puerta (si no, arco abierto). Por defecto .7.
     secretas      0-1: de esas puertas, cuántas son secretas. Por defecto .08.
     columnas      true/false: columnas en las salas grandes (estalagmitas en la cueva). Por defecto true.
     estilo        'construida' (salas y pasillos, por defecto) | 'cueva' (cavidades orgánicas sin puertas; ver generarCueva).

   Algoritmo (propio):
     1. Salas por muestreo con rechazo: rectángulos al azar que no se pisan y dejan al menos 2 casillas de roca entre sí.
     2. Grafo de vecindad relativa entre centros (une A y B si no hay C más cerca de ambos): contiene el árbol mínimo y da
        conexiones «naturales». Árbol mínimo (Kruskal) siempre; cada arista sobrante entra con probabilidad «bucles».
     3. Cada conexión se excava con A* en la rejilla (coste por giro, caro atravesar otras salas o rozar sus paredes, barato reutilizar
        pasillos ya excavados): los pasillos se juntan y no se pegan a las salas.
     4. Aberturas: donde el pasillo entra en una sala. Puerta, puerta secreta o arco. Entre pasillo y sala sin abertura hay pared.
     5. Entrada: la sala más cercana al borde inferior; salida: la más lejana a ella por número de conexiones.

   modelo: {tipo:'mazmorra', semilla, params, ancho, alto,
            celdas [ancho*alto] 0 roca | 1 sala | 2 pasillo,   sala [ancho*alto] id de sala o -1,
            salas [{id,x,y,w,h}], conexiones [{a,b,bucle}], aberturas [{x1,y1,x2,y2,tipo:'puerta'|'secreta'|'arco'}]
              (x1,y1 la casilla de pasillo; x2,y2 la de la sala; la abertura es el lado que comparten),
            columnas [{x,y}], entrada, salida, estilo:'construida'|'cueva'}
   En la cueva, además, cada sala lleva etiqueta {x,y} y escalera {x,y}|null (ver generarCueva). */
  const GM = window.GenMapas, RNG = GM.azar;

  const acota = (v, a, b, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; };

  const DEF = { ancho: 48, alto: 36, salas: 12, tamMin: 4, tamMax: 9, bucles: 0.25, puertas: 0.7, secretas: 0.08, columnas: true, estilo: 'construida' };

  const normaliza = p => {
    p = p || {};
    const o = {
      ancho: Math.round(acota(p.ancho, 16, 160, DEF.ancho)),
      alto: Math.round(acota(p.alto, 12, 120, DEF.alto)),
      salas: Math.round(acota(p.salas, 2, 60, DEF.salas)),
      tamMin: Math.round(acota(p.tamMin, 3, 16, DEF.tamMin)),
      tamMax: Math.round(acota(p.tamMax, 3, 16, DEF.tamMax)),
      bucles: acota(p.bucles, 0, 1, DEF.bucles),
      puertas: acota(p.puertas, 0, 1, DEF.puertas),
      secretas: acota(p.secretas, 0, 1, DEF.secretas),
      columnas: p.columnas === undefined ? DEF.columnas : !!p.columnas,
      estilo: p.estilo === 'cueva' ? 'cueva' : 'construida',
    };
    if (o.tamMax < o.tamMin) [o.tamMin, o.tamMax] = [o.tamMax, o.tamMin];
    // que una sala del tamaño máximo quepa con su margen
    o.tamMax = Math.min(o.tamMax, o.ancho - 4, o.alto - 4);
    o.tamMin = Math.min(o.tamMin, o.tamMax);
    return o;
  };

  /* montículo binario mínimo para A* */
  const monticulo = () => {
    const h = [];
    return {
      get n() { return h.length; },
      mete(p, v) {
        h.push([p, v]); let i = h.length - 1;
        while (i > 0) { const k = (i - 1) >> 1; if (h[k][0] <= h[i][0]) break; [h[k], h[i]] = [h[i], h[k]]; i = k; }
      },
      saca() {
        const top = h[0], fin = h.pop();
        if (h.length) {
          h[0] = fin; let i = 0;
          for (;;) {
            const a = 2 * i + 1, b = a + 1; let m = i;
            if (a < h.length && h[a][0] < h[m][0]) m = a;
            if (b < h.length && h[b][0] < h[m][0]) m = b;
            if (m === i) break; [h[m], h[i]] = [h[i], h[m]]; i = m;
          }
        }
        return top[1];
      },
    };
  };

  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

  function generar(semilla, parametros) {
    const P = normaliza(parametros);
    if (P.estilo === 'cueva') return generarCueva(semilla, P);
    const R = RNG.crear('mazmorra:' + String(semilla));
    const W = P.ancho, H = P.alto, N = W * H;
    const celdas = new Array(N).fill(0), salaDe = new Array(N).fill(-1);
    const idx = (x, y) => y * W + x;

    /* 1. salas. Si el mapa es tan apretado que no caben ni tres (o las pedidas, si son menos), se repite con salas más pequeñas */
    const HUECO = 2, minimo = Math.min(P.salas, 3);
    let salas = [];
    for (let ronda = 0, maxRonda = P.tamMax; ; ronda++, maxRonda = Math.max(P.tamMin, maxRonda - 1)) {
      salas = [];
      const intentos = P.salas * 80;
      for (let t = 0; t < intentos && salas.length < P.salas; t++) {
        // pasada la mitad de los intentos, salas más pequeñas: en los huecos que quedan caben más
        const tope = t > intentos / 2 ? P.tamMin + Math.floor((maxRonda - P.tamMin) / 3) : maxRonda;
        const w = R.ent(P.tamMin, tope);
        // proporción contenida: el alto, cerca del ancho
        const h = Math.max(P.tamMin, Math.min(tope, Math.round(w * R.rango(0.6, 1.4))));
        const x = R.ent(1, W - w - 1), y = R.ent(1, H - h - 1);
        if (x < 1 || y < 1 || x + w > W - 1 || y + h > H - 1) continue;
        const choca = salas.some(s => x < s.x + s.w + HUECO && x + w + HUECO > s.x && y < s.y + s.h + HUECO && y + h + HUECO > s.y);
        if (choca) continue;
        salas.push({ id: salas.length, x, y, w, h });
      }
      if (salas.length >= minimo || ronda >= P.tamMax - P.tamMin + 8) break;   // con el tamaño mínimo, aún unas rondas más
    }
    for (const s of salas) for (let yy = s.y; yy < s.y + s.h; yy++) for (let xx = s.x; xx < s.x + s.w; xx++) { celdas[idx(xx, yy)] = 1; salaDe[idx(xx, yy)] = s.id; }
    const centro = s => ({ x: s.x + Math.floor(s.w / 2), y: s.y + Math.floor(s.h / 2) });
    const dist = (a, b) => { const p = centro(a), q = centro(b); return Math.hypot(p.x - q.x, p.y - q.y); };

    /* 2. grafo de vecindad relativa + árbol mínimo + bucles */
    const aristas = [];
    for (let i = 0; i < salas.length; i++) for (let j = i + 1; j < salas.length; j++) {
      const d = dist(salas[i], salas[j]);
      let vecinos = true;
      for (let k = 0; k < salas.length && vecinos; k++) {
        if (k === i || k === j) continue;
        if (Math.max(dist(salas[i], salas[k]), dist(salas[j], salas[k])) < d) vecinos = false;
      }
      if (vecinos) aristas.push({ a: i, b: j, d });
    }
    aristas.sort((u, v) => u.d - v.d || u.a - v.a || u.b - v.b);
    const padre = salas.map((_, i) => i);
    const raiz = i => { while (padre[i] !== i) { padre[i] = padre[padre[i]]; i = padre[i]; } return i; };
    const conexiones = [], sobrantes = [];
    for (const e of aristas) {
      const ra = raiz(e.a), rb = raiz(e.b);
      if (ra !== rb) { padre[ra] = rb; conexiones.push({ a: e.a, b: e.b, bucle: false }); } else sobrantes.push(e);
    }
    for (const e of sobrantes) if (R.prob(P.bucles)) conexiones.push({ a: e.a, b: e.b, bucle: true });

    /* 3. pasillos con A* (estado = casilla × dirección de llegada, para cobrar los giros) */
    const pegadaASala = new Array(N).fill(false);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (celdas[idx(x, y)] !== 0) continue;
      for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (nx >= 0 && ny >= 0 && nx < W && ny < H && celdas[idx(nx, ny)] === 1) { pegadaASala[idx(x, y)] = true; break; } }
    }
    const aberturas = new Map();
    const excava = (sa, sb) => {
      const o = centro(sa), f = centro(sb);
      const coste = new Float64Array(N * 4).fill(Infinity), vino = new Int32Array(N * 4).fill(-1);
      const cola = monticulo();
      const hFin = (x, y) => (Math.abs(x - f.x) + Math.abs(y - f.y)) * 0.6;
      for (let d = 0; d < 4; d++) { const s = idx(o.x, o.y) * 4 + d; coste[s] = 0; cola.mete(hFin(o.x, o.y), s); }
      let fin = -1;
      while (cola.n) {
        const s = cola.saca(), c = s >> 2, d0 = s & 3, x = c % W, y = (c - x) / W;
        if (x === f.x && y === f.y) { fin = s; break; }
        for (let d = 0; d < 4; d++) {
          if (d === ((d0 + 2) & 3)) continue;
          const nx = x + DX[d], ny = y + DY[d];
          if (nx < 1 || ny < 1 || nx > W - 2 || ny > H - 2) continue;
          const nc = idx(nx, ny), sd = salaDe[nc];
          let paso;
          if (sd === sa.id || sd === sb.id) paso = 1;
          else if (sd >= 0) paso = 9;                       // atravesar otra sala: posible, pero caro
          else if (celdas[nc] === 2) paso = 0.6;            // reutilizar pasillo
          else paso = 1 + (pegadaASala[nc] ? 3.5 : 0) + R.sig() * 0.15;   // un poco de ruido: pasillos menos rectos
          if (d !== d0) paso += 1.6;
          const ns = nc * 4 + d, nuevo = coste[s] + paso;
          if (nuevo < coste[ns]) { coste[ns] = nuevo; vino[ns] = s; cola.mete(nuevo + hFin(nx, ny), ns); }
        }
      }
      if (fin < 0) return false;
      const camino = [];
      for (let s = fin; s >= 0; s = vino[s]) camino.push(s >> 2);
      camino.reverse();
      for (let i = 0; i < camino.length; i++) {
        const c = camino[i];
        if (celdas[c] === 0) celdas[c] = 2;
        if (i) {
          const p = camino[i - 1], rp = salaDe[p], rc = salaDe[c];
          if (rp !== rc) {   // entra o sale de una sala: abertura en el lado común
            const [pas, sal] = rp < 0 ? [p, c] : [c, p];
            const clave = Math.min(p, c) + '-' + Math.max(p, c);
            if (!aberturas.has(clave)) aberturas.set(clave, { x1: pas % W, y1: Math.floor(pas / W), x2: sal % W, y2: Math.floor(sal / W) });
          }
        }
      }
      return true;
    };
    // primero el árbol (garantiza conexión), después los bucles
    for (const c of conexiones) c.excavada = excava(salas[c.a], salas[c.b]);

    /* 4. tipo de cada abertura (en orden estable) */
    const lista = [...aberturas.values()].sort((u, v) => u.y1 - v.y1 || u.x1 - v.x1 || u.y2 - v.y2 || u.x2 - v.x2);
    for (const a of lista) a.tipo = R.prob(P.puertas) ? (R.prob(P.secretas) ? 'secreta' : 'puerta') : 'arco';

    /* 5. entrada y salida */
    let entrada = -1, salida = -1;
    if (salas.length) {
      entrada = salas.reduce((m, s) => (s.y + s.h > salas[m].y + salas[m].h ? s.id : m), 0);
      const ady = salas.map(() => []);
      for (const c of conexiones) if (c.excavada) { ady[c.a].push(c.b); ady[c.b].push(c.a); }
      const hop = salas.map(() => -1); hop[entrada] = 0; const q = [entrada];
      while (q.length) { const u = q.shift(); for (const v of ady[u]) if (hop[v] < 0) { hop[v] = hop[u] + 1; q.push(v); } }
      salida = hop.reduce((m, h, i) => (h > hop[m] ? i : m), entrada);
      // la entrada nunca lleva puerta secreta
      for (const a of lista) if (a.tipo === 'secreta' && salaDe[idx(a.x2, a.y2)] === entrada) a.tipo = 'puerta';
    }

    /* columnas en salas grandes (detalle) */
    const columnas = [];
    if (P.columnas) for (const s of salas) {
      if (Math.min(s.w, s.h) < 7 || !R.prob(0.4)) continue;
      const paso = Math.min(s.w, s.h) >= 10 ? 3 : 2;
      const xs = [], ys = [];
      for (let x = s.x + 2; x <= s.x + s.w - 3; x += paso) xs.push(x);
      for (let y = s.y + 2; y <= s.y + s.h - 3; y += paso) ys.push(y);
      // solo dos filas (a lo largo del lado mayor), como una nave
      const filasY = s.w >= s.h ? [ys[0], ys[ys.length - 1]] : ys;
      const filasX = s.w >= s.h ? xs : [xs[0], xs[xs.length - 1]];
      for (const y of new Set(filasY)) for (const x of new Set(filasX)) columnas.push({ x, y });
    }

    return {
      tipo: 'mazmorra', estilo: 'construida', semilla: String(semilla), params: P, ancho: W, alto: H,
      celdas, sala: salaDe, salas, conexiones: conexiones.map(({ a, b, bucle }) => ({ a, b, bucle })), aberturas: lista,
      columnas, entrada, salida,
    };
  }

  /* ------------------------------------------------------------------------------------------------------------ CUEVA
     Estilo «cueva»: cavidades irregulares sin líneas rectas ni puertas. Algoritmo (propio):
       1. Cámaras: manchas alargadas y giradas con borde ondulado (armónicos al azar), separadas entre sí. Dentro, casi todo suelo;
          en el borde, suelo con probabilidad decreciente; fuera, roca con alguna mota de suelo.
       2. Autómata celular (4 pasadas, vecindad de 8; fuera del mapa cuenta como roca): suelo si tiene ≥ 5 vecinos de suelo, roca si
          tiene ≤ 3; si no, se queda. Bordes irregulares y orgánicos.
       3. Regiones conexas (vecindad de 4); se borran las de menos de 10 casillas. Cada región es una cámara (sala numerada).
       4. Grafo de vecindad relativa entre centroides + árbol mínimo + bucles (como en la mazmorra construida).
       5. Galerías estrechas: un paseo con deriva hacia la casilla más cercana de la otra cámara (70 % hacia ella, 30 % al azar,
          solo pasos ortogonales: la galería queda conexa por lados). Si se alarga demasiado, remata en L.
       6. Redondeo: la roca con ≥ 6 vecinos de suelo pasa a suelo (quita dientes; solo añade suelo, no puede desconectar).
     Mismo modelo que la construida (celdas 1 = cámara, 2 = galería), con aberturas vacías, estilo:'cueva' y en cada sala
     etiqueta {x,y} (casilla para el número) y escalera {x,y}|null (dos casillas libres en horizontal para la entrada o la bajada).
     Las «columnas» son estalagmitas: casillas sueltas en el centro de zonas abiertas (rodeadas de suelo en 5 × 5). */
  function generarCueva(semilla, P) {
    const R = RNG.crear('cueva:' + String(semilla));
    const W = P.ancho, H = P.alto, N = W * H, idx = (x, y) => y * W + x;
    const dentro = (x, y) => x >= 1 && y >= 1 && x <= W - 2 && y <= H - 2;

    /* 1. cámaras */
    const camaras = [], rMax = Math.max(2, (Math.min(W, H) - 6) / 2);
    for (let t = 0; t < P.salas * 80 && camaras.length < P.salas; t++) {
      // pasada la mitad de los intentos, cámaras más pequeñas para que quepan las pedidas
      const r = Math.min(rMax, R.rango(P.tamMin, t > P.salas * 40 ? (P.tamMin + P.tamMax) / 2 : P.tamMax) * 0.75);
      const cx = R.rango(r + 2, W - r - 3), cy = R.rango(r + 2, H - r - 3);
      // separadas lo bastante para que sus bordes ruidosos no se fundan (las une una galería, no el autómata)
      if (camaras.some(c => Math.hypot(c.x - cx, c.y - cy) < (c.r * Math.max(c.e, 1 / c.e) + r * 1.35) + 2)) continue;
      camaras.push({ x: cx, y: cy, r, e: R.rango(0.7, 1.35), ang: R.rango(0, Math.PI), f: [R.rango(0, 6.283), R.rango(0, 6.283), R.rango(0, 6.283)] });
    }
    let suelo = new Uint8Array(N);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      let d = Infinity;
      for (const c of camaras) {
        const dx = x + 0.5 - c.x, dy = y + 0.5 - c.y, co = Math.cos(c.ang), si = Math.sin(c.ang);
        const u = (dx * co + dy * si) / c.e, v = (-dx * si + dy * co) * c.e, a = Math.atan2(v, u);
        const borde = c.r * (1 + 0.18 * Math.sin(3 * a + c.f[0]) + 0.1 * Math.sin(5 * a + c.f[1]) + 0.06 * Math.sin(7 * a + c.f[2]));
        d = Math.min(d, Math.hypot(u, v) / borde);
      }
      const p = d < 0.75 ? 0.95 : d < 1.15 ? 0.55 : d < 1.4 ? 0.2 : 0.03;
      suelo[idx(x, y)] = R.prob(p) ? 1 : 0;
    }
    /* 2. autómata celular */
    const vecinos = (s, x, y) => { let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < W && ny < H && s[idx(nx, ny)]) n++; } return n; };
    for (let it = 0; it < 4; it++) {
      const nuevo = new Uint8Array(N);
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const n = vecinos(suelo, x, y);
        nuevo[idx(x, y)] = n >= 5 ? 1 : n <= 3 ? 0 : suelo[idx(x, y)];
      }
      suelo = nuevo;
    }
    /* 3. regiones */
    const region = new Int32Array(N).fill(-1);
    let regiones = [];
    for (let i = 0; i < N; i++) {
      if (!suelo[i] || region[i] >= 0) continue;
      const celdas = [i], id = regiones.length; region[i] = id;
      for (let k = 0; k < celdas.length; k++) {
        const c = celdas[k], x = c % W, y = (c - x) / W;
        for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (!dentro(nx, ny)) continue; const n = idx(nx, ny); if (suelo[n] && region[n] < 0) { region[n] = id; celdas.push(n); } }
      }
      regiones.push(celdas);
    }
    // fuera las motas; las que quedan se renumeran en orden de lectura
    const validas = regiones.filter(r => r.length >= 10);
    region.fill(-1); suelo.fill(0);
    validas.forEach((r, id) => { for (const c of r) { region[c] = id; suelo[c] = 1; } });
    regiones = validas;
    if (!regiones.length) {   // caso extremo (mapa diminuto): una cámara redonda en el centro
      const cel = [];
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (Math.hypot(x + 0.5 - W / 2, y + 0.5 - H / 2) < Math.max(2, Math.min(W, H) / 4)) { const i = idx(x, y); cel.push(i); suelo[i] = 1; region[i] = 0; }
      regiones = [cel];
    }
    const centro = regiones.map(r => { let sx = 0, sy = 0; for (const c of r) { sx += c % W; sy += Math.floor(c / W); } return { x: sx / r.length, y: sy / r.length }; });

    /* 4. grafo: vecindad relativa + árbol mínimo + bucles */
    const n = regiones.length, dist = (i, j) => Math.hypot(centro[i].x - centro[j].x, centro[i].y - centro[j].y);
    const aristas = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const d = dist(i, j);
      let ok = true;
      for (let k = 0; k < n && ok; k++) if (k !== i && k !== j && Math.max(dist(i, k), dist(j, k)) < d) ok = false;
      if (ok) aristas.push({ a: i, b: j, d });
    }
    aristas.sort((u, v) => u.d - v.d || u.a - v.a || u.b - v.b);
    const padre = regiones.map((_, i) => i), raiz = i => { while (padre[i] !== i) { padre[i] = padre[padre[i]]; i = padre[i]; } return i; };
    const conexiones = [];
    for (const e of aristas) {
      const ra = raiz(e.a), rb = raiz(e.b);
      if (ra !== rb) { padre[ra] = rb; conexiones.push({ a: e.a, b: e.b, bucle: false }); } else if (R.prob(P.bucles)) conexiones.push({ a: e.a, b: e.b, bucle: true });
    }

    /* 5. galerías */
    const celdas = new Array(N).fill(0);
    for (let i = 0; i < N; i++) if (suelo[i]) celdas[i] = 1;
    const bordeDe = r => r.filter(c => { const x = c % W, y = (c - x) / W; for (let d = 0; d < 4; d++) if (!suelo[idx(x + DX[d], y + DY[d])]) return true; return false; });
    const bordes = regiones.map(bordeDe);
    const excava = (x, y) => { const i = idx(x, y); if (!celdas[i]) celdas[i] = 2; };
    for (const c of conexiones) {
      // la pareja de casillas más cercana entre las dos cámaras
      let mejor = null, md = Infinity;
      for (const p of bordes[c.a]) for (const q of bordes[c.b]) {
        const d = Math.abs(p % W - q % W) + Math.abs(Math.floor(p / W) - Math.floor(q / W));
        if (d < md) { md = d; mejor = [p, q]; }
      }
      let x = mejor[0] % W, y = Math.floor(mejor[0] / W);
      const bx = mejor[1] % W, by = Math.floor(mejor[1] / W), tope = md * 4 + 40;
      for (let paso = 0; (x !== bx || y !== by) && region[idx(x, y)] !== c.b; paso++) {
        const dx = bx - x, dy = by - y;
        let mx = 0, my = 0;
        if (paso > tope) { if (dx) mx = Math.sign(dx); else my = Math.sign(dy); }   // remate en L
        else if (R.prob(0.7)) { if (R.sig() * (Math.abs(dx) + Math.abs(dy)) < Math.abs(dx)) mx = Math.sign(dx); else my = Math.sign(dy); }
        else { const d = R.ent(0, 3); mx = DX[d]; my = DY[d]; }
        if (!dentro(x + mx, y + my)) continue;
        x += mx; y += my; excava(x, y);
      }
    }
    /* 6. redondeo (solo añade suelo) */
    const antes = celdas.slice(), esSuelo = i => antes[i] !== 0;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = idx(x, y); if (antes[i]) continue;
      let nS = 0, nC = 0, reg = -1;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = idx(x + dx, y + dy); if ((dx || dy) && esSuelo(j)) { nS++; if (antes[j] === 1) { nC++; reg = region[j]; } } }
      if (nS >= 6) { if (nC >= nS / 2) { celdas[i] = 1; region[i] = reg; } else celdas[i] = 2; }
    }
    const salaDe = Array.from(region, (r, i) => (celdas[i] === 1 ? r : -1));

    /* salas: caja, casilla para el número y sitio para escalera */
    const libre8 = i => { const x = i % W, y = (i - x) / W; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!celdas[idx(x + dx, y + dy)]) return false; return true; };
    const salas = regiones.map((_, id) => {
      const mias = []; for (let i = 0; i < N; i++) if (salaDe[i] === id) mias.push(i);
      let x0 = W, y0 = H, x1 = 0, y1 = 0;
      for (const c of mias) { const x = c % W, y = (c - x) / W; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      const cen = centro[id], dC = c => Math.hypot(c % W + 0.5 - cen.x - 0.5, Math.floor(c / W) + 0.5 - cen.y - 0.5);
      const abiertas = mias.filter(libre8), pool = abiertas.length ? abiertas : mias;
      const et = pool.reduce((m, c) => (dC(c) < dC(m) ? c : m));
      return { id, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, casillas: mias.length, etiqueta: { x: et % W, y: Math.floor(et / W) }, escalera: null, _abiertas: abiertas, _dC: dC };
    });
    let entrada = salas.reduce((m, s) => (s.y + s.h > salas[m].y + salas[m].h ? s.id : m), 0);
    const ady = salas.map(() => []);
    for (const c of conexiones) { ady[c.a].push(c.b); ady[c.b].push(c.a); }
    const hop = salas.map(() => -1); hop[entrada] = 0; const q = [entrada];
    while (q.length) { const u = q.shift(); for (const v of ady[u]) if (hop[v] < 0) { hop[v] = hop[u] + 1; q.push(v); } }
    const salida = hop.reduce((m, h, i) => (h > hop[m] ? i : m), entrada);
    for (const id of new Set([entrada, salida])) {
      const s = salas[id], et = s.etiqueta;
      // primero dos casillas rodeadas de suelo; si no hay, dos casillas de la cámara cualesquiera
      const lejos = c => Math.hypot(c % W - et.x, Math.floor(c / W) - et.y) >= 2;
      let cand = s._abiertas.filter(c => libre8(c + 1) && salaDe[c + 1] === id && lejos(c));
      if (!cand.length) { cand = []; for (let i = 0; i < N; i++) if (salaDe[i] === id && salaDe[i + 1] === id && i % W < W - 1 && lejos(i)) cand.push(i); }
      if (cand.length) { const c = cand.reduce((m, k) => (s._dC(k) < s._dC(m) ? k : m)); s.escalera = { x: c % W, y: Math.floor(c / W) }; }
    }
    /* estalagmitas */
    const columnas = [];
    if (P.columnas) {
      const ocupada = new Set();
      for (const s of salas) { ocupada.add(idx(s.etiqueta.x, s.etiqueta.y)); if (s.escalera) { ocupada.add(idx(s.escalera.x, s.escalera.y)); ocupada.add(idx(s.escalera.x + 1, s.escalera.y)); } }
      for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
        let abierta = true;
        for (let dy = -2; dy <= 2 && abierta; dy++) for (let dx = -2; dx <= 2; dx++) if (!celdas[idx(x + dx, y + dy)] || ocupada.has(idx(x + dx, y + dy))) { abierta = false; break; }
        if (abierta && R.prob(0.05) && !columnas.some(c => Math.abs(c.x - x) <= 2 && Math.abs(c.y - y) <= 2)) columnas.push({ x, y });
      }
    }
    for (const s of salas) { delete s._abiertas; delete s._dC; }
    return {
      tipo: 'mazmorra', estilo: 'cueva', semilla: String(semilla), params: P, ancho: W, alto: H,
      celdas, sala: salaDe, salas, conexiones, aberturas: [], columnas, entrada, salida,
    };
  }

  /* ¿qué hay en (x,y)? (en METROS: cada casilla del trazado mide 1,5) para las casillas tácticas */
  const CASILLA = GM.CASILLA_TRAZADO;
  function tipoEn(m) {
    const puerta = new Map(), col = new Set(m.columnas.map(c => c.y * m.ancho + c.x));
    for (const a of m.aberturas) if (a.tipo !== 'arco') puerta.set(a.y1 * m.ancho + a.x1, a.tipo);
    return (x, y) => {
      const cx = Math.floor(x / CASILLA), cy = Math.floor(y / CASILLA);
      if (cx < 0 || cy < 0 || cx >= m.ancho || cy >= m.alto) return 'roca';
      const i = cy * m.ancho + cx, c = m.celdas[i];
      if (c === 0) return 'roca';
      if (col.has(i)) return m.estilo === 'cueva' ? 'estalagmita' : 'columna';
      if (puerta.has(i)) return puerta.get(i) === 'secreta' ? 'puerta secreta' : 'puerta';
      return c === 1 ? 'sala' : 'pasillo';
    };
  }

  return { generar, normaliza, tipoEn, DEF };
})();
