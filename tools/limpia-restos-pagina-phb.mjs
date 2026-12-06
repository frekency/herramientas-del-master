// Los rasgos de subclase y las clases del módulo del Manual del Jugador 2024 arrastran restos del escaneado: las pestañas «SUBCLASE DE …» de cada página,
// y en el último rasgo de cada clase, el comienzo de la clase siguiente (atributos básicos, introducción, capítulo siguiente). Aquí se cortan.
// Solo toca rasgos y clases. Idempotente.
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const MARCA = /(?:S[Uu]?[Bb][Cc][Ll][Aa][Ss][Ee]|UBCLASE) DE[L!]?(?: (?:[A-ZÁÉÍÓÚÑ]{2,}|DE|LA|DEL|LAS|LOS|EL|AB|Y|J)(?=[ <]|$))*/g;
const cierra = d => { const a = (d.match(/<p>/g) || []).length, b = (d.match(/<\/p>/g) || []).length; return a > b ? d + '</p>' : d; };
let n = 0, cortados = 0;
for (const k of ['rasgos', 'clases']) for (const x of mod[k]) {
  const o = x.d; let d = o;
  // 1) lo que viene a partir de «ATRIBUTOS BÁSICOS DE …» o del capítulo siguiente es de otra clase
  const corte = [/ATRIBUTOS BÁSICOS DE [A-ZÁÉÍÓÚÑ]+/, /CAPÍTULO:? ?\d? ?(?:>|&gt;)? ?ORÍGENES DE PERSONAJE/].map(re => re.exec(d)).filter(Boolean).map(m => m.index);
  if (corte.length) {
    let i = Math.min(...corte);
    const pre = d.slice(0, i), j = pre.search(new RegExp(MARCA.source + '[^<]{0,12}$'));
    if (j >= 0) i = j;
    d = d.slice(0, i); cortados++;
    d = d.replace(/<p>[^<]{0,40}$/, '');
    d = d.replace(/(?<=\.)[  ]+[A-Za-z=>&;|0-9 ]{1,4}(?=<\/p>$)/, '');
  }
  // 2) pestañas «SUBCLASE DE …» sueltas y restos de la página
  d = d.replace(MARCA, '').replace(/ ?= Ni SIQUIERA LA IRA[^<]*/, '').replace(/MAN NOO KE ?/, '');
  d = d.replace(/<p>\s*(?:[^<a-záéíóúñ]{0,12}|[ae]|[A-Za-z]{1,2} ?\|?[^<]{0,6})\s*<\/p>/g, '');
  d = d.replace(/(?:<p>[^<]{0,25}(?<![.!?”:)])<\/p>)+$/, '');
  d = d.replace(/<p>\s*<\/p>/g, '').replace(/ +<\/p>/g, '</p>').replace(/<p> +/g, '<p>');
  d = cierra(d);
  if (d !== o) { x.d = d; n++; }
}
writeFileSync(ruta, JSON.stringify(mod));
console.log(n, 'entradas limpiadas;', cortados, 'con el comienzo de otra clase cortado');
