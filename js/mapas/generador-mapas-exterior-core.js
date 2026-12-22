window.GenMapas.tipos.asentamiento=(()=>{
/* Generador de ASENTAMIENTOS: aldea, pueblo y ciudad son tres escalas del mismo generador. Puro: sin DOM ni Math.random.
   Todas las medidas van en METROS. El mapa es un rectángulo de ancho × alto casillas de 1,5 m (por defecto, el cuadrado «tam» de la
   escala) con el centro del asentamiento en medio. El casco se estira con el mapa (una elipse proporcional a la del tamaño por defecto)
   y las calles, edificios, campos y árboles se reparten en ese espacio; las medidas de calles y casas no cambian.

   GenMapas.generar('asentamiento', parametros, semilla) → modelo
   parámetros (opcionales):
     escala     'aldea' | 'pueblo' | 'ciudad' (por defecto 'pueblo'). Fija tamaño, separación de calles, medidas de casas, etc.
     trama      'organica' | 'cuadricula' (por defecto 'organica').
     edificios  máximo de edificios (por defecto, el de la escala: 30 / 170 / 1100).
     densidad   0-1: cuánto se llenan las calles y si se rellenan los patios (por defecto el de la escala).
     plaza      true/false: plaza central con pozo o fuente (y templo y puestos en pueblo y ciudad).
     muralla    true/false: empalizada (aldea, pueblo) o muralla con torres y puertas (ciudad). Por defecto solo en la ciudad.
     rio        true/false: un río que cruza el mapa sin pasar por la plaza; puentes donde lo cruzan los caminos.
     camino     true/false: los caminos principales salen hasta el borde del mapa (si no, mueren a las afueras).

   Algoritmo (propio):
     contorno   radio con armónicos al azar alrededor del centro (forma de mancha).
     orgánica   caminos principales que salen de la plaza con un rumbo que deriva; calles secundarias que brotan en perpendicular a
                intervalos, avanzan con algo de deriva y se detienen al cruzar otra calle (cruce en T), al acercarse a una (se enganchan),
                en el contorno, el río o la plaza. Hasta 2-4 generaciones según la escala.
     cuadrícula una trama girada con el centro en medio de una manzana (la plaza), recortada por el contorno; las dos calles que
                rodean la plaza son los caminos principales.
     edificios  «por fachada»: a lo largo de cada calle, a ambos lados, parcelas de frente y fondo al azar; se aceptan de dentro afuera
                (más probables cerca del centro) si no pisan otro edificio, calle, río, plaza ni muralla. En densidad alta, relleno de
                patios. Fuera de la muralla, arrabales dispersos a lo largo de los caminos.
     manzanas   no se calculan como polígonos: son el suelo que queda entre calles (limitación conocida).

   modelo: {tipo:'asentamiento', escala, semilla, params, nombre, ancho, alto, centro:{x,y}, contorno:[[x,y]], plaza:{x,y,r,forma,ang}|null,
            pozo:{x,y,tipo}|null, rio:{puntos:[[x,y]],ancho}|null, puentes:[{x,y,ang,largo,ancho}], calles:[{puntos,ancho,tipo}],
            muralla:{tipo,puntos,torres,puertas:[{x,y,ang}]}|null, edificios:[{x,y,w,h,ang,tipo}], puestos:[{x,y,w,h,ang}],
            campos:[{x,y,w,h,ang,surco}], arboles:[{x,y,r}]} */
  const GM = window.GenMapas, RNG = GM.azar, G = GM.geo;

  const ESCALAS = {
    aldea:  { tam: 276,  radio: 55,  sep: 30,   anchoP: 4.5, anchoS: 3,   frente: [5.5, 9], fondo: [5, 8],     plaza: 10, rio: 8,    templo: [7, 11.5], edificios: 30,  densidad: 0.5,  principales: 3, generaciones: 2, pSemilla: 0.7,  campos: 10, arboles: 260, muralla: false },
    pueblo: { tam: 426,  radio: 120, sep: 29,   anchoP: 5.5, anchoS: 3.5, frente: [5, 8.5], fondo: [6, 10.5],  plaza: 15, rio: 11,   templo: [10.5, 17], edificios: 170, densidad: 0.62, principales: 3, generaciones: 3, pSemilla: 0.7,  campos: 12, arboles: 320, muralla: false },
    ciudad: { tam: 609,  radio: 215, sep: 25.5, anchoP: 6.5, anchoS: 3.5, frente: [5, 8.5], fondo: [7.5, 12], plaza: 20, rio: 14.5, templo: [13.5, 22], edificios: 1100, densidad: 0.82, principales: 5, generaciones: 4, pSemilla: 0.85, campos: 8,  arboles: 380, muralla: true },
  };
  const NOMBRES_A = ['Villa', 'Puente', 'Vado', 'Torre', 'Fuente', 'Casas', 'Campo', 'Molino', 'Roble', 'Piedra', 'Cruz', 'Alto'];
  const NOMBRES_B = ['del Roble', 'Hondo', 'del Cuervo', 'de la Niebla', 'Viejo', 'del Rey', 'Gris', 'de las Zarzas', 'Claro', 'del Lobo', 'Quebrado', 'de la Sal'];

  const acota = (v, a, b, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; };
  const normaliza = p => {
    p = p || {};
    const escala = ESCALAS[p.escala] ? p.escala : 'pueblo', E = ESCALAS[escala];
    return {
      escala,
      trama: p.trama === 'cuadricula' ? 'cuadricula' : 'organica',
      edificios: Math.round(acota(p.edificios, 3, 2000, E.edificios)),
      densidad: acota(p.densidad, 0, 1, E.densidad),
      plaza: p.plaza === undefined ? true : !!p.plaza,
      muralla: p.muralla === undefined ? E.muralla : !!p.muralla,
      rio: p.rio === undefined ? false : !!p.rio,
      camino: p.camino === undefined ? true : !!p.camino,
      // tamaño del mapa en casillas de 1,5 m (como la mazmorra); por defecto, el de la escala
      ancho: Math.round(acota(p.ancho, 40, 700, E.tam / 1.5)),
      alto: Math.round(acota(p.alto, 40, 700, E.tam / 1.5)),
    };
  };

  function generar(semilla, parametros) {
    const P = normaliza(parametros), E = ESCALAS[P.escala];
    const R = RNG.crear('asentamiento:' + P.escala + ':' + String(semilla));
    // W × H: el mapa. kx, ky: cuánto se estira respecto al tamaño por defecto de la escala (1 y 1 por defecto: el mapa de siempre)
    const W = P.ancho * 1.5, H = P.alto * 1.5, S = Math.max(W, H), C = { x: W / 2, y: H / 2 }, kx = W / E.tam, ky = H / E.tam;
    const RB = E.radio, RBm = RB * Math.sqrt(kx * ky), ST = E.sep / 3.2;
    const generaciones = E.generaciones + (Math.max(kx, ky) > 1 ? Math.round(Math.log2(Math.max(kx, ky)) * 2) : 0);
    const espacio = G.indice(18);
    const caja = (x0, y0, x1, y1, m) => [Math.min(x0, x1) - m, Math.min(y0, y1) - m, Math.max(x0, x1) + m, Math.max(y0, y1) + m];

    /* contorno */
    const fa = [0, 1, 2].map(() => R.rango(0, 2 * Math.PI));
    const elipse = kx === ky ? () => RB * kx : a => { const rx = RB * kx, ry = RB * ky; return rx * ry / Math.hypot(ry * Math.cos(a), rx * Math.sin(a)); };
    const radioEn = a => elipse(a) * (1 + 0.12 * Math.sin(2 * a + fa[0]) + 0.07 * Math.sin(3 * a + fa[1]) + 0.04 * Math.sin(5 * a + fa[2]));
    const rel = (x, y) => { const dx = x - C.x, dy = y - C.y; return Math.hypot(dx, dy) / radioEn(Math.atan2(dy, dx)); };
    const contorno = [];
    for (let i = 0; i < 72; i++) { const a = i / 72 * 2 * Math.PI, r = radioEn(a); contorno.push([C.x + r * Math.cos(a), C.y + r * Math.sin(a)]); }
    const enMapa = (x, y, m = 0) => x >= m && y >= m && x <= W - m && y <= H - m;

    /* plaza (en la cuadrícula se decide con la trama) */
    const angTrama = R.rango(0, Math.PI / 2), sepG = E.sep * 0.9 + E.anchoS;   // cuadrícula: distancia entre ejes de calle
    let plaza = null;
    if (P.plaza) plaza = P.trama === 'cuadricula'
      ? { x: C.x, y: C.y, r: sepG / 2 - 0.6, forma: 'cuadrada', ang: angTrama }
      : { x: C.x, y: C.y, r: E.plaza, forma: 'circulo', ang: 0 };
    const enPlaza = (x, y, m = 0) => {
      if (!plaza) return false;
      if (plaza.forma === 'circulo') return Math.hypot(x - plaza.x, y - plaza.y) < plaza.r + m;
      const c = Math.cos(-plaza.ang), s = Math.sin(-plaza.ang), dx = x - plaza.x, dy = y - plaza.y;
      return Math.abs(dx * c - dy * s) < plaza.r + m && Math.abs(dx * s + dy * c) < plaza.r + m;
    };

    /* río */
    let rio = null;
    if (P.rio) {
      const th = R.rango(0, Math.PI), d = [Math.cos(th), Math.sin(th)], n = [-d[1], d[0]];
      const lado = R.prob(0.5) ? 1 : -1, amp = RBm * R.rango(0.06, 0.16), fr = R.rango(1.2, 2.6) * 2 * Math.PI / E.tam, ph = R.rango(0, 6.283);
      const libre = (plaza ? plaza.r * 1.5 : 0) + E.rio / 2 + 9;
      let off = lado * RBm * R.rango(0.32, 0.62);
      if (Math.abs(off) - amp < libre) off = lado * (libre + amp);
      const puntos = [];
      for (let t = -S; t <= S; t += 4.5) {
        const o = off + amp * Math.sin(t * fr + ph) + amp * 0.35 * Math.sin(t * fr * 2.7 + ph * 1.3);
        const x = C.x + n[0] * o + d[0] * t, y = C.y + n[1] * o + d[1] * t;
        if (x > -18 && y > -18 && x < W + 18 && y < H + 18) puntos.push([x, y]);
      }
      rio = { puntos, ancho: E.rio };
      for (let i = 1; i < puntos.length; i++) {
        const [ax, ay] = puntos[i - 1], [bx, by] = puntos[i];
        espacio.mete({ k: 'rio', ax, ay, bx, by, hw: E.rio / 2 }, caja(ax, ay, bx, by, E.rio / 2));
      }
    }
    const distRio = (x, y) => {
      if (!rio) return Infinity;
      let m = Infinity;
      for (const o of espacio.busca([x - 36, y - 36, x + 36, y + 36])) if (o.k === 'rio') m = Math.min(m, G.distPtoSeg(x, y, o.ax, o.ay, o.bx, o.by) - o.hw);
      return m;
    };

    /* calles */
    const calles = [];
    const anade = (puntos, tipo, ancho) => {
      const calle = { puntos, ancho, tipo, id: calles.length };
      calles.push(calle);
      for (let i = 1; i < puntos.length; i++) {
        const [ax, ay] = puntos[i - 1], [bx, by] = puntos[i];
        espacio.mete({ k: 'calle', ax, ay, bx, by, hw: ancho / 2, calle: calle.id }, caja(ax, ay, bx, by, ancho / 2));
      }
      return calle;
    };
    // primer cruce del tramo con una calle (no la «excluida» en su arranque); null si no hay
    const primerCruce = (ax, ay, bx, by, excluida) => {
      let mejor = null;
      for (const o of espacio.busca(caja(ax, ay, bx, by, 0.6))) {
        if (o.k !== 'calle') continue;
        const c = G.cruce(ax, ay, bx, by, o.ax, o.ay, o.bx, o.by);
        if (!c || c.t < 0.02) continue;
        if (o.calle === excluida && c.t < 0.5) continue;
        if (!mejor || c.t < mejor.t) mejor = c;
      }
      return mejor;
    };
    const masCercana = (x, y, radio, excluida) => {
      let mejor = null, md = radio;
      for (const o of espacio.busca([x - radio, y - radio, x + radio, y + radio])) {
        if (o.k !== 'calle' || o.calle === excluida) continue;
        const p = G.proyecta(x, y, o.ax, o.ay, o.bx, o.by), d = Math.hypot(p.x - x, p.y - y);
        if (d < md) { md = d; mejor = p; }
      }
      return mejor;
    };

    const principales = [];
    const semillas = [];   // {x,y,ang,gen,padre}
    const siembra = calle => {
      const gen = calle.gen || 0;
      if (gen >= generaciones) return;
      const L = G.largoPoli(calle.puntos);
      for (const lado of [-1, 1]) {
        let s = E.sep * R.rango(0.45, 0.9);
        while (s < L - E.sep * 0.3) {
          const q = G.enPoli(calle.puntos, s);
          if (rel(q.x, q.y) < 0.9 && !enPlaza(q.x, q.y, 6) && R.prob(E.pSemilla * (0.6 + 0.5 * P.densidad))) {
            semillas.push({ x: q.x, y: q.y, ang: Math.atan2(q.dy, q.dx) + lado * Math.PI / 2 + R.rango(-0.18, 0.18), gen: gen + 1, padre: calle.id });
          }
          s += E.sep * R.rango(0.85, 1.25);
        }
      }
    };

    if (P.trama === 'organica') {
      const base = R.rango(0, 2 * Math.PI), k = E.principales;
      for (let i = 0; i < k; i++) {
        const ang = base + i * 2 * Math.PI / k + R.rango(-0.3, 0.3);
        const r0 = plaza ? plaza.r * 0.9 : 0;
        let x = C.x + r0 * Math.cos(ang), y = C.y + r0 * Math.sin(ang), h = ang;
        const pts = [[x, y]];
        for (let n = 0; n < 600; n++) {
          h += R.normal() * 0.09 + (ang - h) * 0.06;
          x += 6.5 * Math.cos(h); y += 6.5 * Math.sin(h);
          pts.push([x, y]);
          if (!enMapa(x, y, -9)) break;
          if (!P.camino && rel(x, y) > 1.12) break;
        }
        const c = anade(pts, 'principal', E.anchoP); c.gen = 0; principales.push(c);
      }
      principales.forEach(siembra);
      // crecimiento de las secundarias, en orden de llegada
      for (let qi = 0; qi < semillas.length && qi < 4000; qi++) {
        const sm = semillas[qi];
        let x = sm.x, y = sm.y, h = sm.ang, largo = 0, cerrada = false;
        const pts = [[x, y]], hw = E.anchoS / 2;
        const maxL = E.sep * (sm.gen === 1 ? R.rango(1.6, 3.8) : R.rango(1, 2.6));
        // si arranca ya pegada a otra calle (que no es la madre), no nace
        if (masCercana(x + Math.cos(h) * ST, y + Math.sin(h) * ST, E.sep * 0.3, sm.padre)) continue;
        while (largo < maxL) {
          h += R.normal() * 0.08;
          const nx = x + ST * Math.cos(h), ny = y + ST * Math.sin(h);
          if (rel(nx, ny) > 0.97 || enPlaza(nx, ny, hw + 1.2) || distRio(nx, ny) < hw + 1.8) break;
          const c = primerCruce(x, y, nx, ny, sm.padre);
          if (c) { pts.push([c.x, c.y]); cerrada = true; break; }
          const cerca = largo > E.sep * 0.25 ? masCercana(nx, ny, E.sep * 0.4, sm.padre) : null;
          if (cerca) {
            if (!primerCruce(x, y, cerca.x, cerca.y, -1)) { pts.push([cerca.x, cerca.y]); cerrada = true; }
            break;
          }
          pts.push([nx, ny]); x = nx; y = ny; largo += ST;
        }
        const L = G.largoPoli(pts);
        if (pts.length < 2 || (!cerrada && L < E.sep * 0.6) || L < 2.5) continue;
        const calle = anade(pts, 'secundaria', E.anchoS); calle.gen = sm.gen;
        siembra(calle);
      }
    } else {
      /* cuadrícula girada; el centro cae en medio de una manzana */
      const u = [Math.cos(angTrama), Math.sin(angTrama)], v = [-u[1], u[0]], sep = sepG;
      const K = Math.ceil(S / sep) + 2;
      for (const [eje, otro] of [[u, v], [v, u]]) {
        for (let kk = -K; kk <= K; kk++) {
          const off = (kk + 0.5) * sep;
          const principal = kk === 0;   // una calle principal por eje, junto a la plaza
          let tramo = [];
          const cierra = () => {
            if (tramo.length >= 2 && G.largoPoli(tramo) > sep * 0.5) anade(tramo, principal ? 'principal' : 'secundaria', principal ? E.anchoP : E.anchoS).gen = principal ? 0 : 1;
            tramo = [];
          };
          for (let t = -S; t <= S; t += ST) {
            const x = C.x + otro[0] * off + eje[0] * t, y = C.y + otro[1] * off + eje[1] * t;
            const dentro = principal ? (P.camino ? enMapa(x, y, -9) : rel(x, y) < 1.12) : rel(x, y) < 0.97;
            const agua = !principal && distRio(x, y) < E.anchoS / 2 + 1.8;
            if (dentro && !agua) tramo.push([x, y]); else cierra();
          }
          cierra();
        }
      }
      for (const c of calles) if (c.tipo === 'principal') principales.push(c);
    }

    /* puentes: donde una calle cruza el río */
    const puentes = [];
    if (rio) for (const c of calles) for (let i = 1; i < c.puntos.length; i++) {
      const [ax, ay] = c.puntos[i - 1], [bx, by] = c.puntos[i];
      for (let j = 1; j < rio.puntos.length; j++) {
        const [cx, cy] = rio.puntos[j - 1], [dx, dy] = rio.puntos[j];
        const k = G.cruce(ax, ay, bx, by, cx, cy, dx, dy);
        if (k) puentes.push({ x: k.x, y: k.y, ang: Math.atan2(by - ay, bx - ax), largo: rio.ancho + 4.5, ancho: c.ancho + 1.2 });
      }
    }

    /* muralla o empalizada */
    let muralla = null;
    if (P.muralla) {
      const n = P.escala === 'ciudad' ? 30 : 44, puntos = [];
      for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, r = radioEn(a) * 1.05 + 3; puntos.push([C.x + r * Math.cos(a), C.y + r * Math.sin(a)]); }
      const puertas = [];
      for (const c of calles) for (let i = 1; i < c.puntos.length; i++) {
        const [ax, ay] = c.puntos[i - 1], [bx, by] = c.puntos[i];
        for (let j = 0; j < n; j++) {
          const [cx, cy] = puntos[j], [dx, dy] = puntos[(j + 1) % n];
          const k = G.cruce(ax, ay, bx, by, cx, cy, dx, dy);
          if (k) puertas.push({ x: k.x, y: k.y, ang: Math.atan2(dy - cy, dx - cx), ancho: c.ancho + 1.8 });
        }
      }
      const torres = P.escala === 'ciudad' ? puntos.filter(([x, y]) => !puertas.some(p => Math.hypot(p.x - x, p.y - y) < 12)) : [];
      muralla = { tipo: P.escala === 'ciudad' ? 'muralla' : 'empalizada', puntos, torres, puertas, grosor: P.escala === 'ciudad' ? 3 : 1.5 };
      for (let j = 0; j < n; j++) {
        const [ax, ay] = puntos[j], [bx, by] = puntos[(j + 1) % n];
        espacio.mete({ k: 'muro', ax, ay, bx, by, hw: muralla.grosor / 2 }, caja(ax, ay, bx, by, muralla.grosor));
      }
    }
    const dentroMuralla = (x, y) => !muralla || G.dentroPoli(x, y, muralla.puntos);

    /* ¿cabe un rectángulo? (edificio, campo, puesto) */
    const libre = (r, m = 0.45, opciones = {}) => {
      const esq = G.esquinas(r), esqM = G.esquinas(r, m);
      for (const [x, y] of esq) if (!enMapa(x, y, 1.2) || enPlaza(x, y, opciones.plazaLibre ? -1e9 : 0.6)) return false;
      if (!opciones.plazaLibre && enPlaza(r.x, r.y, 0.6)) return false;
      if (muralla) {
        const lado = dentroMuralla(r.x, r.y);
        for (const [x, y] of esq) if (dentroMuralla(x, y) !== lado) return false;
      }
      for (const o of espacio.busca(G.caja(esqM).map((v, i) => v + (i < 2 ? -9 : 9)))) {
        if (o.k === 'rect') { if (G.solapanConvexos(esqM, o.esq)) return false; continue; }
        const extra = o.k === 'rio' ? 1.8 : o.k === 'muro' ? 1.8 : 0.15;
        if (G.distSegPoli(o.ax, o.ay, o.bx, o.by, esq) < o.hw + extra) return false;
      }
      return true;
    };
    const ocupa = (r, k = 'rect') => { const esq = G.esquinas(r); espacio.mete({ k, esq, ref: r }, G.caja(esq)); };

    /* pozo / fuente y templo junto a la plaza; puestos de mercado */
    let pozo = null;
    const edificios = [], puestos = [];
    if (plaza) {
      pozo = { x: plaza.x, y: plaza.y, tipo: P.escala === 'ciudad' ? 'fuente' : 'pozo' };
      if (P.escala !== 'aldea' || R.prob(0.5)) {
        let [tw, th] = P.escala === 'aldea' ? [E.templo[0] * 0.7, E.templo[1] * 0.7] : E.templo;
        const cuad = P.trama === 'cuadricula', manzana = sepG - E.anchoP - 1.8;   // en la cuadrícula, cabe en la manzana de al lado
        if (cuad) { tw = Math.min(tw, manzana); th = Math.min(th, manzana); }
        const a0 = R.rango(0, 2 * Math.PI);
        for (let i = 0; i < 16; i++) {
          const a = cuad ? plaza.ang + (i % 4) * Math.PI / 2 : a0 + i * 2 * Math.PI / 16;
          const d = cuad ? sepG / 2 + E.anchoP / 2 + 1 + th / 2 : plaza.r + th / 2 + 2.5;
          const t = { x: plaza.x + d * Math.cos(a), y: plaza.y + d * Math.sin(a), w: th, h: tw, ang: a, tipo: 'templo' };
          if (libre(t, 0.6)) { edificios.push(t); ocupa(t); break; }
        }
      }
      if (P.escala !== 'aldea') {
        const n = P.escala === 'ciudad' ? 12 : 6;
        for (let i = 0, t = 0; i < n && t < 200; t++) {
          const a = R.rango(0, 2 * Math.PI), d = R.rango(plaza.r * 0.35, plaza.r * 0.8);
          const p = { x: plaza.x + d * Math.cos(a), y: plaza.y + d * Math.sin(a), w: 2.5, h: 1.8, ang: a + Math.PI / 2 };
          const esq = G.esquinas(p, 0.45);
          if (!esq.every(([x, y]) => enPlaza(x, y, -1))) continue;
          if (puestos.some(q => G.solapanConvexos(esq, G.esquinas(q, 0.45)))) continue;
          puestos.push(p); i++;
        }
      }
    }

    /* edificios por fachada, de dentro afuera */
    const candidatos = [];
    for (const c of calles) {
      const L = G.largoPoli(c.puntos), hw = c.ancho / 2;
      for (const lado of [-1, 1]) {
        let s = R.rango(0, 1.8);
        while (s < L - 1.8) {
          const w = R.rango(E.frente[0], E.frente[1]), d = R.rango(E.fondo[0], E.fondo[1]) * (0.85 + 0.3 * P.densidad);
          const q = G.enPoli(c.puntos, s + w / 2), nx = -q.dy * lado, ny = q.dx * lado, off = hw + R.rango(0.3, 1) + d / 2;
          const cand = { x: q.x + nx * off, y: q.y + ny * off, w, h: d, ang: Math.atan2(q.dy, q.dx), tipo: 'casa', principal: c.tipo === 'principal' };
          cand.orden = Math.hypot((cand.x - C.x) / kx, (cand.y - C.y) / ky) + R.rango(0, 12);   // de dentro afuera, según la forma del casco
          candidatos.push(cand);
          // en densidad alta, una segunda fila detrás (patios ocupados, como en una ciudad apretada)
          if (P.densidad > 0.6 && R.prob(P.densidad)) {
            const d2 = R.rango(E.fondo[0], E.fondo[1]) * 0.8, off2 = off + d / 2 + R.rango(0.45, 1.2) + d2 / 2;
            candidatos.push({ x: q.x + nx * off2, y: q.y + ny * off2, w: w * R.rango(0.7, 1), h: d2, ang: cand.ang, tipo: 'casa', principal: false, orden: cand.orden + 7.5 });
          }
          s += w + (R.prob(0.12 + P.densidad * 0.8) ? R.rango(0.15, 0.6) : R.rango(1.8, 5.5));
        }
      }
    }
    candidatos.sort((a, b) => a.orden - b.orden);
    for (const cand of candidatos) {
      if (edificios.length >= P.edificios) break;
      const r = rel(cand.x, cand.y);
      let p;
      if (r <= 1) p = P.densidad * (1.15 - 0.6 * r * r) + 0.1;
      else if (cand.principal && r < 1.7) p = 0.28 * P.densidad;   // arrabal junto al camino
      else p = 0;
      if (!R.prob(p)) continue;
      if (!libre(cand, 0.35)) continue;
      delete cand.orden; delete cand.principal;
      edificios.push(cand); ocupa(cand);
    }
    // relleno de patios (densidad alta): edificios orientados como la calle más cercana
    if (P.densidad > 0.55) {
      const intentos = P.edificios * 4;
      for (let t = 0; t < intentos && edificios.length < P.edificios; t++) {
        const a = R.rango(0, 2 * Math.PI), rr = Math.sqrt(R.sig()) * 0.92, rad = radioEn(a) * rr;
        const x = C.x + rad * Math.cos(a), y = C.y + rad * Math.sin(a);
        let mejor = null, md = E.sep * 0.8;
        for (const o of espacio.busca([x - md, y - md, x + md, y + md])) {
          if (o.k !== 'calle') continue;
          const d = G.distPtoSeg(x, y, o.ax, o.ay, o.bx, o.by);
          if (d < md) { md = d; mejor = o; }
        }
        if (!mejor) continue;
        const cand = { x, y, w: R.rango(E.frente[0], E.frente[1]) * 0.9, h: R.rango(E.fondo[0], E.fondo[1]) * 0.7, ang: Math.atan2(mejor.by - mejor.ay, mejor.bx - mejor.ax), tipo: 'casa' };
        if (R.prob(0.4)) cand.ang += Math.PI / 2;
        if (!libre(cand, 0.45)) continue;
        edificios.push(cand); ocupa(cand);
      }
    }

    /* campos de labor a las afueras, junto a los caminos */
    const campos = [];
    const nCampos = Math.round((P.escala === 'ciudad' && P.muralla ? Math.round(E.campos / 2) : E.campos) * kx * ky);
    for (let t = 0, hechos = 0; t < nCampos * 20 && hechos < nCampos && principales.length; t++) {
      const c = R.elige(principales), L = G.largoPoli(c.puntos), q = G.enPoli(c.puntos, R.rango(0, L));
      const r = rel(q.x, q.y);
      if (r < 1.15 || r > 2.2) continue;
      const lado = R.prob(0.5) ? 1 : -1, w = R.rango(21, 46), h = R.rango(15, 33), off = c.ancho / 2 + 2.5 + h / 2;
      const f = { x: q.x - q.dy * lado * off, y: q.y + q.dx * lado * off, w, h, ang: Math.atan2(q.dy, q.dx) + R.rango(-0.15, 0.15), surco: R.prob(0.5) ? 0 : 1 };
      if (!libre(f, 1.8)) continue;
      campos.push(f); ocupa(f, 'rect'); hechos++;
    }

    /* árboles: en bosquecillos fuera del casco */
    const arboles = [];
    const fb = [0, 1, 2, 3].map(() => R.rango(0, 6.283)), fr = 2 * Math.PI / E.tam, nArboles = Math.min(4000, Math.round(E.arboles * kx * ky));
    const bosque = (x, y) => Math.sin(x * fr * 3 + fb[0]) + Math.sin(y * fr * 2.3 + fb[1]) + 0.6 * Math.sin((x + y) * fr * 5 + fb[2]);
    for (let t = 0; t < nArboles * 6 && arboles.length < nArboles; t++) {
      const x = R.rango(0, W), y = R.rango(0, H), r0 = R.rango(2, 4.3);
      const rr = rel(x, y);
      if (rr < 1.08) { if (!R.prob(0.04) || P.densidad > 0.7) continue; }
      else if (bosque(x, y) < 0.4 && !R.prob(0.06)) continue;
      const box = { x, y, w: r0 * 1.6, h: r0 * 1.6, ang: 0 };
      if (!libre(box, 0.6)) continue;
      arboles.push({ x, y, r: r0 }); ocupa(box, 'arbol');
    }

    const nombre = R.elige(NOMBRES_A) + ' ' + R.elige(NOMBRES_B);
    return {
      tipo: 'asentamiento', escala: P.escala, semilla: String(semilla), params: P, nombre,
      ancho: W, alto: H, centro: C, contorno, plaza, pozo, rio, puentes,
      calles: calles.map(({ puntos, ancho, tipo }) => ({ puntos, ancho, tipo })),
      muralla, edificios, puestos, campos, arboles,
    };
  }

  /* ¿qué hay en (x,y)? para las casillas tácticas. Reconstruye índices desde el modelo (que es JSON puro) */
  function tipoEn(m) {
    const esp = G.indice(18);
    const mete = (o, cx) => esp.mete(o, cx);
    for (const c of m.calles) for (let i = 1; i < c.puntos.length; i++) { const [ax, ay] = c.puntos[i - 1], [bx, by] = c.puntos[i]; mete({ k: 'calle', ax, ay, bx, by, hw: c.ancho / 2 }, [Math.min(ax, bx) - c.ancho, Math.min(ay, by) - c.ancho, Math.max(ax, bx) + c.ancho, Math.max(ay, by) + c.ancho]); }
    if (m.rio) for (let i = 1; i < m.rio.puntos.length; i++) { const [ax, ay] = m.rio.puntos[i - 1], [bx, by] = m.rio.puntos[i], hw = m.rio.ancho / 2; mete({ k: 'rio', ax, ay, bx, by, hw }, [Math.min(ax, bx) - hw, Math.min(ay, by) - hw, Math.max(ax, bx) + hw, Math.max(ay, by) + hw]); }
    if (m.muralla) { const p = m.muralla.puntos; for (let i = 0; i < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], hw = m.muralla.grosor / 2; mete({ k: 'muro', ax, ay, bx, by, hw }, [Math.min(ax, bx) - hw, Math.min(ay, by) - hw, Math.max(ax, bx) + hw, Math.max(ay, by) + hw]); } }
    for (const p of m.puentes) mete({ k: 'puente', esq: G.esquinas({ x: p.x, y: p.y, w: p.ancho, h: p.largo, ang: p.ang + Math.PI / 2 }) }, [p.x - p.largo, p.y - p.largo, p.x + p.largo, p.y + p.largo]);
    for (const p of (m.muralla ? m.muralla.puertas : [])) mete({ k: 'puerta', x: p.x, y: p.y, r: p.ancho / 2 + 0.6 }, [p.x - 6, p.y - 6, p.x + 6, p.y + 6]);
    for (const e of m.edificios) { const esq = G.esquinas(e); mete({ k: 'edificio', esq }, G.caja(esq)); }
    for (const f of m.campos) { const esq = G.esquinas(f); mete({ k: 'campo', esq }, G.caja(esq)); }
    for (const a of m.arboles) mete({ k: 'arbol', x: a.x, y: a.y, r: a.r }, [a.x - a.r, a.y - a.r, a.x + a.r, a.y + a.r]);
    const pl = m.plaza;
    const enPlaza = (x, y) => {
      if (!pl) return false;
      if (pl.forma === 'circulo') return Math.hypot(x - pl.x, y - pl.y) < pl.r;
      const c = Math.cos(-pl.ang), s = Math.sin(-pl.ang), dx = x - pl.x, dy = y - pl.y;
      return Math.abs(dx * c - dy * s) < pl.r && Math.abs(dx * s + dy * c) < pl.r;
    };
    // por prioridad: edificio > puente > puerta > muro > agua > calle > plaza > árbol > campo > terreno
    const ORDEN = { edificio: 9, puente: 8, puerta: 7, muro: 6, rio: 5, calle: 4, arbol: 2, campo: 1 };
    const NOMBRE = { rio: 'agua', muro: 'muralla' };
    return (x, y) => {
      let mejor = null, pm = 0;
      for (const o of esp.busca([x - 0.3, y - 0.3, x + 0.3, y + 0.3])) {
        if ((ORDEN[o.k] || 0) <= pm) continue;
        let dentro = false;
        if (o.esq) dentro = G.dentroPoli(x, y, o.esq);
        else if (o.r !== undefined) dentro = Math.hypot(x - o.x, y - o.y) < o.r;
        else dentro = G.distPtoSeg(x, y, o.ax, o.ay, o.bx, o.by) < o.hw;
        if (dentro) { mejor = o.k; pm = ORDEN[o.k]; }
      }
      if (mejor && pm >= 3) return NOMBRE[mejor] || mejor;
      if (enPlaza(x, y)) return 'plaza';
      return mejor ? (NOMBRE[mejor] || mejor) : 'terreno';
    };
  }

  return { generar, normaliza, tipoEn, ESCALAS };
})();

window.GenMapas.tipos.campamento=(()=>{
/* Generador de CAMPAMENTOS: el sitio donde descansa el grupo en plena naturaleza. Puro: sin DOM ni Math.random.
   Medidas en METROS. Mapa de ancho × alto casillas de 1,5 m (49 × 49 por defecto: 73,5 m). Siempre un número IMPAR de casillas por
   lado, para que la casilla central sea única. El claro con el fuego y las tiendas no cambia de tamaño; el entorno (árboles, matas,
   rocas, hierba, río, sendero, curvas de nivel) se reparte por todo el mapa, con la misma densidad que en el de 49 × 49.

   Siempre tiene lo mismo: un claro, la HOGUERA EN EL CENTRO EXACTO (centro del mapa; nunca se mueve), asientos alrededor del fuego,
   tiendas o petates mirando a la hoguera, leña y un sendero de salida. La semilla solo cambia el detalle (cuántas tiendas y dónde, la
   forma del claro, los árboles, rocas, matas, el trazado del río y del sendero).

   GenMapas.generar('campamento', parametros, semilla) → modelo
   parámetros (opcionales):
     terreno     'auto' | 'llano' | 'elevado'      (auto: lo decide la semilla). Elevado: el claro en lo alto de un otero (curvas de nivel).
     alrededor   'auto' | 'bosque' | 'parcial' | 'despejado'   bosque denso alrededor, árboles solo en algunos tramos, o sin árboles.
     rio         'auto' | 'si' | 'no'              río que cruza el mapa de borde a borde SIN tocar el claro.
     tiendas     0 = auto (3-6) o un número 1-8.
     ancho, alto casillas de 1,5 m por lado, impares (15-151; un número par sube al impar siguiente).

   modelo: {tipo:'campamento', semilla, params (ya resueltos: terreno, alrededor, rio, tiendas), ancho, alto, centro:{x,y},
            fogata:{x,y,r}, claro:{r, puntos:[[x,y]]}, asientos:[{x,y,w,h,ang,tipo:'tronco'|'roca'}], tiendas:[{x,y,w,h,ang,tipo:'tienda'|'petate'}],
            lena:{x,y,ang}, bultos:[{x,y,r}], sendero:{puntos,ancho}, rio:{puntos,ancho}|null, arboles:[{x,y,r}], matas:[{x,y,r}],
            rocas:[{x,y,r}], curvas:[{puntos}] (solo elevado), hierba:[{x,y}]} */
  const GM = window.GenMapas, RNG = GM.azar, G = GM.geo;

  const LADO = 73.5;   // metros
  const TERRENOS = ['llano', 'elevado'], ALREDEDORES = ['bosque', 'parcial', 'despejado'];
  const resuelve = (v, opciones, R) => (opciones.includes(v) ? v : R.elige(opciones));
  const casillas = v => { const n = Math.round(Number(v)); if (!Number.isFinite(n)) return LADO / 1.5; const k = Math.min(151, Math.max(15, n)); return k % 2 ? k : k + 1; };
  // parámetros completos sin resolver: 'auto' (y tiendas 0) los decide la semilla al generar
  const normaliza = p => {
    p = p || {};
    return {
      terreno: TERRENOS.includes(p.terreno) ? p.terreno : 'auto',
      alrededor: ALREDEDORES.includes(p.alrededor) ? p.alrededor : 'auto',
      rio: p.rio === 'si' || p.rio === true ? 'si' : p.rio === 'no' || p.rio === false ? 'no' : 'auto',
      tiendas: Number(p.tiendas) >= 1 ? Math.min(8, Math.round(Number(p.tiendas))) : 0,
      ancho: p.ancho === undefined ? LADO / 1.5 : casillas(p.ancho),
      alto: p.alto === undefined ? LADO / 1.5 : casillas(p.alto),
    };
  };

  function generar(semilla, parametros) {
    const N = normaliza(parametros);
    const raiz = RNG.crear('campamento:' + String(semilla));
    const Rt = raiz.hijo('tipo');
    const P = {
      terreno: resuelve(N.terreno, TERRENOS, Rt),
      alrededor: resuelve(N.alrededor, ALREDEDORES, Rt),
      rio: N.rio === 'si' ? true : N.rio === 'no' ? false : Rt.prob(0.45),
      tiendas: N.tiendas || 3 + Math.floor(Rt.sig() * 4),
      ancho: N.ancho,
      alto: N.alto,
    };
    // k: superficie respecto al mapa de 49 × 49 (las cantidades de árboles, matas, rocas y hierba van en proporción)
    const W = P.ancho * 1.5, H = P.alto * 1.5, C = { x: W / 2, y: H / 2 }, k = (W * H) / (LADO * LADO), D = Math.max(W, H);

    /* hoguera: SIEMPRE en el centro exacto */
    const fogata = { x: C.x, y: C.y, r: 0.65 };   // cabe en una casilla de 1,5 m

    /* claro: contorno suave alrededor del centro */
    const Rc = raiz.hijo('claro');
    const rc = Math.min(Rc.rango(10.5, 12.5), Math.min(W, H) / 2 / 1.25), fc = [0, 1, 2].map(() => Rc.rango(0, 6.283));
    const radioClaro = a => rc * (1 + 0.1 * Math.sin(2 * a + fc[0]) + 0.06 * Math.sin(3 * a + fc[1]) + 0.04 * Math.sin(5 * a + fc[2]));
    const claro = { r: rc, puntos: [] };
    for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * Math.PI, r = radioClaro(a); claro.puntos.push([C.x + r * Math.cos(a), C.y + r * Math.sin(a)]); }
    const relClaro = (x, y) => { const dx = x - C.x, dy = y - C.y; return Math.hypot(dx, dy) / radioClaro(Math.atan2(dy, dx)); };

    /* río: nunca a menos de (claro + 6,5 m + medio cauce) del centro */
    let rio = null;
    const Rr = raiz.hijo('rio');
    if (P.rio) {
      const ancho = Rr.rango(3.5, 6), th = Rr.rango(0, Math.PI), d = [Math.cos(th), Math.sin(th)], n = [-d[1], d[0]];
      const min = rc * 1.2 + 6.5 + ancho / 2, lado = Rr.prob(0.5) ? 1 : -1;
      const borde = Math.min(Math.abs(n[0]) > 1e-9 ? W / 2 / Math.abs(n[0]) : Infinity, Math.abs(n[1]) > 1e-9 ? H / 2 / Math.abs(n[1]) : Infinity);   // del centro al borde, en la normal del río
      const off = lado * Rr.rango(min + 2, Math.max(min + 2.5, (W === LADO && H === LADO ? W / 2 : borde) - 5.5));
      let amp = Rr.rango(2, 5);
      const fr = Rr.rango(1.4, 2.6) * 2 * Math.PI / LADO, ph = Rr.rango(0, 6.283);
      const traza = a => {
        const pts = [];
        for (let t = -D; t <= D; t += 2) {
          const o = off + a * Math.sin(t * fr + ph) + a * 0.3 * Math.sin(t * fr * 2.9 + ph);
          const x = C.x + n[0] * o + d[0] * t, y = C.y + n[1] * o + d[1] * t;
          if (x > -9 && y > -9 && x < W + 9 && y < H + 9) pts.push([x, y]);
        }
        return pts;
      };
      let puntos = traza(amp);
      // si un meandro se acerca demasiado, se aplana hasta que no
      const distMin = pts => { let m = Infinity; for (let i = 1; i < pts.length; i++) m = Math.min(m, G.distPtoSeg(C.x, C.y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); return m; };
      while (distMin(puntos) < min && amp > 0.15) { amp *= 0.7; puntos = traza(amp); }
      rio = { puntos, ancho };
    }
    const distRio = (x, y) => {
      if (!rio) return Infinity;
      let m = Infinity;
      for (let i = 1; i < rio.puntos.length; i++) m = Math.min(m, G.distPtoSeg(x, y, rio.puntos[i - 1][0], rio.puntos[i - 1][1], rio.puntos[i][0], rio.puntos[i][1]));
      return m - rio.ancho / 2;
    };

    /* sendero: del borde del claro hacia el río (si lo hay) o hacia un borde del mapa */
    const Rs = raiz.hijo('sendero');
    let angS = Rs.rango(0, 2 * Math.PI);
    if (rio) {   // hacia el punto del río más cercano
      let mejor = null, md = Infinity;
      for (const [x, y] of rio.puntos) { const dd = Math.hypot(x - C.x, y - C.y); if (dd < md) { md = dd; mejor = [x, y]; } }
      angS = Math.atan2(mejor[1] - C.y, mejor[0] - C.x) + Rs.rango(-0.35, 0.35);
    }
    const sendero = { ancho: 1.2, puntos: [] };
    {
      let h = angS, r0 = radioClaro(angS) * 0.75;
      let x = C.x + r0 * Math.cos(angS), y = C.y + r0 * Math.sin(angS);
      sendero.puntos.push([x, y]);
      for (let i = 0; i < Math.max(80, Math.ceil(D / 1.5) + 10); i++) {
        h += Rs.normal() * 0.18 + (angS - h) * 0.12;
        x += 1.5 * Math.cos(h); y += 1.5 * Math.sin(h);
        sendero.puntos.push([x, y]);
        if (x < -2 || y < -2 || x > W + 2 || y > H + 2) break;
        if (rio && distRio(x, y) < 0.3) break;
      }
    }
    const distSendero = (x, y) => {
      let m = Infinity; const s = sendero.puntos;
      for (let i = 1; i < s.length; i++) m = Math.min(m, G.distPtoSeg(x, y, s[i - 1][0], s[i - 1][1], s[i][0], s[i][1]));
      return m - sendero.ancho / 2;
    };

    /* dentro del claro: asientos, tiendas, leña, bultos (todo mirando al fuego) */
    const Rd = raiz.hijo('detalle');
    const ocupados = [];   // rectángulos ya puestos, para que nada se pise
    const cabe = (r, m = 0.3) => { const e = G.esquinas(r, m); return !ocupados.some(o => G.solapanConvexos(e, o)) && distSendero(r.x, r.y) > Math.max(r.w, r.h) / 2; };
    const pon = r => { ocupados.push(G.esquinas(r)); return r; };
    // anillo de piedras de la hoguera (reservado)
    ocupados.push(G.esquinas({ x: C.x, y: C.y, w: 2.1, h: 2.1, ang: 0 }));

    const asientos = [];
    const nA = Rd.ent(3, 4), a0 = Rd.rango(0, 2 * Math.PI);
    for (let i = 0; i < nA; i++) {
      const a = a0 + i * 2 * Math.PI / nA + Rd.rango(-0.25, 0.25), d = Rd.rango(2.2, 2.9);
      const tronco = Rd.prob(0.7);
      const s = { x: C.x + d * Math.cos(a), y: C.y + d * Math.sin(a), w: tronco ? Rd.rango(1.5, 2.1) : 0.8, h: tronco ? 0.55 : 0.7, ang: a + Math.PI / 2, tipo: tronco ? 'tronco' : 'roca' };
      if (cabe(s, 0.1)) asientos.push(pon(s));
    }
    const tiendas = [];
    const t0 = Rd.rango(0, 2 * Math.PI);
    for (let i = 0; i < P.tiendas; i++) {
      for (let k = 0; k < 30; k++) {
        const a = t0 + (i + (k ? Rd.rango(-0.45, 0.45) : 0)) * 2 * Math.PI / P.tiendas, lim = radioClaro(a) - 1.8;
        const tienda = Rd.prob(0.6);
        const w = tienda ? Rd.rango(2.1, 2.7) : 0.9, h = tienda ? Rd.rango(2.1, 2.7) : 2.1;
        const d = Rd.rango(4.5, Math.max(4.8, lim - h / 2));
        const t = { x: C.x + d * Math.cos(a), y: C.y + d * Math.sin(a), w, h, ang: a + Math.PI / 2, tipo: tienda ? 'tienda' : 'petate' };
        if (relClaro(t.x, t.y) < 0.85 && cabe(t, 0.3)) { tiendas.push(pon(t)); break; }
      }
    }
    let lena = null;
    for (let k = 0; k < 40 && !lena; k++) {
      const a = Rd.rango(0, 2 * Math.PI), d = Rd.rango(3.3, 4.8);
      const l = { x: C.x + d * Math.cos(a), y: C.y + d * Math.sin(a), w: 1.2, h: 0.75, ang: a + Math.PI / 2 };
      if (cabe(l, 0.15)) { pon(l); lena = { x: l.x, y: l.y, ang: l.ang }; }
    }
    const bultos = [];
    for (let k = 0; k < 40 && bultos.length < Rd.ent(2, 5); k++) {
      const a = Rd.rango(0, 2 * Math.PI), d = Rd.rango(3, rc * 0.8), r = Rd.rango(0.3, 0.5);
      const b = { x: C.x + d * Math.cos(a), y: C.y + d * Math.sin(a), w: 2 * r, h: 2 * r, ang: 0 };
      if (cabe(b, 0.12)) { pon(b); bultos.push({ x: b.x, y: b.y, r }); }
    }

    /* curvas de nivel (elevado): anillos alrededor del claro, cada vez más ondulados */
    const curvas = [];
    if (P.terreno === 'elevado') {
      const Re = raiz.hijo('relieve');
      const fe = [0, 1, 2, 3].map(() => Re.rango(0, 6.283));
      const n = 6 + (D > LADO ? Math.ceil((D - LADO) / 2 / 5.15) : 0);   // más anillos si el mapa es más grande
      // los seis primeros, como siempre; a partir del séptimo (mapas grandes), cada anillo algo más lejos que el anterior y con la
      // misma ondulación en metros que el sexto, para que no se crucen
      let previo = 0, amplitud = 0;
      for (let i = 0; i < n; i++) {
        const paso = Re.rango(4.5, 5.8), base = i < 6 ? rc * 1.05 + 1.8 + i * paso : previo + paso;
        const ond = i < 6 ? 0.06 + i * 0.025 : amplitud / base, puntos = [];
        previo = Math.max(previo, base); if (i === 5) amplitud = ond * base;
        for (let k = 0; k < 96; k++) {
          const a = k / 96 * 2 * Math.PI;
          const r = base * (1 + ond * Math.sin(2 * a + fe[0] + i * 0.3) + ond * 0.6 * Math.sin(3 * a + fe[1]) + ond * 0.4 * Math.sin(5 * a + fe[2] + i * 0.5));
          puntos.push([C.x + r * Math.cos(a), C.y + r * Math.sin(a)]);
        }
        curvas.push({ puntos });
      }
    }

    /* vegetación y piedras fuera del claro */
    const Rv = raiz.hijo('vegetacion');
    const fv = [0, 1, 2].map(() => Rv.rango(0, 6.283));
    // en «parcial», los árboles solo donde este ruido angular-espacial es positivo
    const tramo = (x, y) => Math.sin(Math.atan2(y - C.y, x - C.x) * 2 + fv[0]) + 0.6 * Math.sin(x * 0.15 + fv[1]) * Math.sin(y * 0.165 + fv[2]);
    const arboles = [], matas = [], rocas = [], hierba = [];
    const separadoDe = (lista, x, y, r, extra) => lista.every(o => Math.hypot(o.x - x, o.y - y) > o.r + r + extra);
    const fuera = (x, y, r) => relClaro(x, y) > 1 + (r + 0.6) / rc && distRio(x, y) > r * 0.6 + 0.6 && distSendero(x, y) > r * 0.5 + 0.45;
    if (P.alrededor !== 'despejado') {
      const objetivo = Math.round((P.alrededor === 'bosque' ? 900 : 360) * k), sep = P.alrededor === 'bosque' ? 0.45 : 0.9;   // metros entre copas
      for (let t = 0; t < objetivo * 6 && arboles.length < objetivo; t++) {
        const x = Rv.rango(-2.5, W + 2.5), y = Rv.rango(-2.5, H + 2.5), r = Rv.rango(1.2, 2.3);
        if (!fuera(x, y, r)) continue;
        if (P.alrededor === 'parcial' && tramo(x, y) < 0.35) continue;
        if (!separadoDe(arboles, x, y, r * 0.55, sep)) continue;
        arboles.push({ x, y, r });
      }
    }
    const nMatas = Math.round((P.alrededor === 'despejado' ? 70 : 40) * k);
    for (let t = 0; t < nMatas * 8 && matas.length < nMatas; t++) {
      const x = Rv.rango(0, W), y = Rv.rango(0, H), r = Rv.rango(0.45, 0.9);
      if (!fuera(x, y, r) || !separadoDe(arboles, x, y, r, 0) || !separadoDe(matas, x, y, r, 0.3)) continue;
      matas.push({ x, y, r });
    }
    const nRocas = Math.max(2, Math.round((P.terreno === 'elevado' ? 26 : 12) * k));
    for (let t = 0; t < nRocas * 10 && rocas.length < nRocas; t++) {
      const a = Rv.rango(0, 2 * Math.PI), d = P.terreno === 'elevado' ? Rv.rango(rc + 3, rc + 24 * Math.max(1, Math.sqrt(k))) : Rv.rango(rc + 1.2, D * 0.7), r = Rv.rango(0.45, 1.2);
      const x = C.x + d * Math.cos(a), y = C.y + d * Math.sin(a);
      if (x < 0.6 || y < 0.6 || x > W - 0.6 || y > H - 0.6) continue;
      if (!fuera(x, y, r) || !separadoDe(arboles, x, y, r, 0.3) || !separadoDe(rocas, x, y, r, 0.6) || !separadoDe(matas, x, y, r, 0.15)) continue;
      rocas.push({ x, y, r });
    }
    for (let t = 0, nH = Math.round(220 * k); t < 900 * Math.max(1, k) && hierba.length < nH; t++) {
      const x = Rv.rango(0, W), y = Rv.rango(0, H);
      if (distRio(x, y) < 0.3 || distSendero(x, y) < 0.15) continue;
      if (relClaro(x, y) < 0.75) continue;
      hierba.push({ x, y });
    }

    return {
      tipo: 'campamento', semilla: String(semilla), params: P, ancho: W, alto: H, centro: C,
      fogata, claro, asientos, tiendas, lena, bultos, sendero, rio, arboles, matas, rocas, curvas, hierba,
    };
  }

  /* ¿qué hay en (x,y)? para las casillas tácticas */
  function tipoEn(m) {
    const dentroRect = (r, x, y) => G.dentroPoli(x, y, G.esquinas(r));
    const distPoli = (pts, x, y) => { let d = Infinity; for (let i = 1; i < pts.length; i++) d = Math.min(d, G.distPtoSeg(x, y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); return d; };
    const claroPoli = m.claro.puntos;
    return (x, y) => {
      if (Math.hypot(x - m.fogata.x, y - m.fogata.y) <= m.fogata.r + 1e-9) return 'fogata';
      for (const t of m.tiendas) if (dentroRect(t, x, y)) return t.tipo;
      for (const s of m.asientos) if (dentroRect(s, x, y)) return 'asiento';
      if (m.rio && distPoli(m.rio.puntos, x, y) < m.rio.ancho / 2) return 'agua';
      for (const a of m.arboles) if (Math.hypot(x - a.x, y - a.y) < a.r * 0.35) return 'arbol';
      for (const r of m.rocas) if (Math.hypot(x - r.x, y - r.y) < r.r) return 'roca';
      if (distPoli(m.sendero.puntos, x, y) < m.sendero.ancho / 2) return 'sendero';
      if (G.dentroPoli(x, y, claroPoli)) return 'claro';
      for (const a of m.arboles) if (Math.hypot(x - a.x, y - a.y) < a.r) return 'maleza';
      for (const a of m.matas) if (Math.hypot(x - a.x, y - a.y) < a.r) return 'maleza';
      return 'terreno';
    };
  }

  return { generar, normaliza, tipoEn, LADO };
})();
