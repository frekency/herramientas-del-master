// Eventos de nivel de las clases y subclases (tools/niveles-clase.json) → x.niv y x.subniv de cada clase del compendio.
// Lo llama tools/prog-clases.mjs (conProg). Qué da y qué pide cada nivel, además de lo que ya dicen x.prog, x.recursos y x.ef:
//   x.niv    = {"2":[evento…]}                          eventos de la clase por nivel de clase
//   x.subniv = {"Círculo de la luna":{"3":[evento…]}}   eventos de cada subclase por nivel de clase
// Evento: {r?, da?:[…], pide?:[…], si?}
//   r      rasgo de la tabla (o de la subclase) al que pertenece; se comprueba que existe
//   da     lo que se aplica solo:  {t:'cj', l:[[nombre,nivel]…], via?}  conjuros siempre preparados (el script pone el nivel del conjuro)
//          {t:'vdformas', div}                       el VD máximo de las formas sube a nivel/div (Círculo de la luna)
//          {t:'comp', salvac?, habil?, otras?}       competencias fijas: salvaciones ['sab'], habilidades ['medicina'], otras {armas, armaduras, herramientas:[nombres]}, peri: habilidades con competencia doble
//          {t:'car', car:['fue','con'], n, tope}      suben esas características (Campeón primordial, Cuerpo y mente); se deshace al bajar de nivel
//          {t:'listas', cls:[…]}                     desde ese nivel, los conjuros nuevos de la clase también pueden ser de esas listas (Secretos mágicos)
//   pide   lo que hay que elegir antes de subir:
//            {t:'formas', n, vd, vuelo}                formas de Forma salvaje (bestias de VD ≤ vd; vuelo 1 = se permiten voladoras)
//            {t:'pericia', n}                          n habilidades en las que ya eres competente pasan a pericia
//            {t:'estilo', n}                           n dotes de estilo de combate
//            {t:'habilidad', n, de?}                   n habilidades nuevas (de: lista de claves; sin ella, cualquiera)
//            {t:'idioma', n, de?}                      n idiomas (de: 'estandar' = solo la tabla de idiomas estándar; 'todos' = también los inusuales)
//            {t:'herramienta', n, cat}                 n herramientas (cat: 'artesano' | 'instrumento' | 'juego')
//            La maestría con armas NO se declara: la pide la columna «maestrias» de la tabla de la clase.
//            {t:'opcion', id, n, et?, ops:[{v,n,d?}]}  una opción de rasgo (se guarda en f.eleg[id]; con et se añade el rasgo «et: opción»)
//            {t:'lista', id, n, et, cls, meta?}        n opciones de clase del compendio (invocaciones, metamagia, maniobras…) como rasgos «et: nombre»; meta: {nombre:{min,req,truco,rep}} (truco: 'dano' | 'ataque' | 'lejos', se elige para un truco de brujo que cumpla; rep: repetible con otro truco); fuera: opciones que no son de esta lista; con comp:'armas' son armas del compendio y además dan su competencia (kensei)
//            {t:'truco'|'conjuro'|'libro', n, cls (o lista de clases), nivelMax?, esc?}   conjuros elegidos de la lista de esa clase (esc = escuela)
//                                                      siempre: quedan siempre preparados; trucos: también valen trucos; guarda: se recuerda cuáles son en f.eleg (guarda+1, guarda+2…)
//            {t:'libroSp', n, nivel, ct?, guarda}      conjuros de ese nivel que ya están en el libro y pasan a estar siempre preparados (ct 'accion': solo los que se lanzan con una acción)
//            {t:'arcanum', n, nivel, cls}              conjuro de ese nivel exacto que se lanza una vez por descanso largo
//   tit    título que se enseña en la ventana (opcional)
//   si     {eleg:{id:valor}}: solo si se eligió esa opción antes
// Las columnas de la tabla (trucos, preparados…), los espacios, los recursos y la mejora de característica NO se declaran aquí: se leen de x.prog.
// Añadir una clase nueva = una entrada en tools/niveles-clase.json y ejecutar node tools/prog-clases.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DATOS = JSON.parse(readFileSync(new URL('./niveles-clase.json', import.meta.url), 'utf8'));
const fold = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const TIPOS_DA = new Set(['cj', 'vdformas', 'comp', 'car', 'listas']);
const TIPOS_PIDE = new Set(['formas', 'pericia', 'habilidad', 'idioma', 'herramienta', 'estilo', 'opcion', 'lista', 'truco', 'conjuro', 'libro', 'libroSp', 'arcanum']);

function evento(clase, ev, nv, spells, rasgos) {
  const e = { ...ev };
  if (e.r && !rasgos.has(fold(e.r))) throw new Error(`${clase} ${nv}: el rasgo «${e.r}» no existe en ese nivel`);
  if (e.da) e.da = e.da.map(d => {
    if (!TIPOS_DA.has(d.t)) throw new Error(`${clase} ${nv}: da.${d.t} desconocido`);
    if (d.t === 'vdformas') { if (!(d.div >= 1)) throw new Error(`${clase} ${nv}: vdformas sin divisor`); return d; }
    if (d.t === 'car') { if (!d.car || !d.car.length || !(d.n >= 1) || !(d.tope >= 20)) throw new Error(`${clase} ${nv}: car incompleto`); return d; }
    if (d.t === 'listas') { if (!d.cls || !d.cls.length) throw new Error(`${clase} ${nv}: listas vacío`); return d; }
    if (d.t === 'comp') { if (!d.salvac && !d.habil && !d.otras) throw new Error(`${clase} ${nv}: comp vacío`); return d; }
    return { ...d, l: d.l.map(n => { const q = spells.get(fold(Array.isArray(n) ? n[0] : n)); if (!q) throw new Error(`${clase} ${nv}: el conjuro «${n}» no está en el compendio`); return [q.n, q.lv]; }) };
  });
  if (e.pide) for (const p of e.pide) {
    if (!TIPOS_PIDE.has(p.t)) throw new Error(`${clase} ${nv}: pide.${p.t} desconocido`);
    if (!(p.n >= 1)) throw new Error(`${clase} ${nv}: pide.${p.t} sin cantidad`);
    if (p.t === 'opcion' && (!p.id || !Array.isArray(p.ops) || p.ops.length < 2)) throw new Error(`${clase} ${nv}: opción sin id u opciones`);
  }
  return e;
}

export function conNiveles(datos) {
  const spells = new Map((datos.conjuros || []).map(c => [fold(c.n), c]));
  for (const x of datos.clases || []) { delete x.niv; delete x.subniv; }
  for (const [k, v] of Object.entries(DATOS)) {
    if (k === '_') continue;
    const [cn, sn] = k.split(' > ');
    const x = (datos.clases || []).find(c => c.n === cn);
    if (!x) throw new Error(`niveles-clase.json: la clase «${cn}» no existe`);
    if (sn && !(x.sub || []).includes(sn)) throw new Error(`${cn}: subclase «${sn}» desconocida`);
    const filas = (x.prog && x.prog.filas) || [];
    const cab = sn ? new Set((datos.rasgos || []).filter(r => r.tipo === 'Rasgo de subclase' && r.cls === cn && r.sub === sn).map(r => r.nv + ':' + fold(r.base || r.n))) : null;
    const dest = {};
    for (const [nv, lista] of Object.entries(v)) {
      if (!(+nv >= 1 && +nv <= 20)) throw new Error(`${k}: nivel ${nv} fuera de 1-20`);
      const rasgos = new Set((filas[nv - 1] ? filas[nv - 1].rasgos : []).map(fold));
      if (sn) for (const r of lista) if (r.r && cab && !cab.has(nv + ':' + fold(r.r))) throw new Error(`${k} ${nv}: el rasgo de subclase «${r.r}» no está en el texto`);
      dest[nv] = lista.map(ev => evento(k, ev, nv, spells, sn ? new Set(lista.filter(r => r.r).map(r => fold(r.r))) : rasgos));
    }
    if (sn) (x.subniv = x.subniv || {})[sn] = dest; else x.niv = dest;
  }
  return datos;
}

// Uso:  node tools/niveles-clase.mjs [ruta.json]   (por defecto el Manual del Jugador del módulo privado; reescribe el archivo solo con x.niv y x.subniv)
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ruta = process.argv[2] || fileURLToPath(new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url));
  const d = conNiveles(JSON.parse(readFileSync(ruta, 'utf8')));
  writeFileSync(ruta, JSON.stringify(d));
  console.log(d.clases.filter(c => c.niv || c.subniv).map(c => `${c.n}: ${Object.keys(c.niv || {}).length} niveles de clase, ${Object.keys(c.subniv || {}).length} subclases`).join('\n'));
}
