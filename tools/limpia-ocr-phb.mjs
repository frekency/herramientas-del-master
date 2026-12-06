// Arregla fallos típicos de OCR en el módulo del Manual del Jugador 2024: pies de página, líneas cortadas a mitad de frase,
// palabras partidas con guion, «O» por «0» e «Id6» por «1d6». Idempotente. Uso: node tools/limpia-ocr-phb.mjs [modulo.json]
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const L = 'a-záéíóúñü';
function limpia(h, x) {
  let s = h;
  s = s.replace(/\s*CAP[ÍI]TULO \d+\s*\|[^<]{0,60}?\d+\s*(?=<|$)/g, '').replace(/\s*\d{3}\s*\|\s*[A-ZÁÉÍÓÚÑ ]{4,}(?=<|$)/g, '');
  s = s.replace(new RegExp(`([${L}])-</p><p>([${L}])`, 'g'), '$1$2');
  s = s.replace(new RegExp(`([${L},])</p><p>([${L}¿])`, 'g'), '$1 $2');
  s = s.replace(/(\b(?:a|de|ser|en)) O(?=[ .,)<])/g, '$1 0').replace(/\bI(d\d+)\b/g, '1$1').replace(/\b14(4|6|8)\b(?!\s*(?:m|po|pg|pc)(?![a-záéíóúñ]))/g, '1d$1').replace(/\b14(10|12)\b/g, '1d$1')
    .replace(/\b246\b/g, '2d6').replace(/\b143\b/g, '1d3').replace(/\b(al|el|un|del) 420\b/g, '$1 d20');
  if (x && x.cat === 'Don épico') s = s.replace(/máximo de 0\b/g, 'máximo de 30');
  return s;
}
let n = 0;
for (const k of Object.keys(mod)) if (Array.isArray(mod[k])) for (const x of mod[k]) if (typeof x.d === 'string') { const t = limpia(x.d, x); if (t !== x.d) { n++; x.d = t; } }
// Aasimar: las tres opciones de la Revelación celestial salían en un solo párrafo
const aa = mod.especies.find(x => x.n === 'Aasimar');
if (aa && !/<b><i>Alas celestiales/.test(aa.d)) {
  aa.d = aa.d.replace(/<p>Estas son las opciones de transformación: ([\s\S]*?)<\/p>$/, (m, t) => {
    const p = t.split(/\s+(?=(?:Fulgor interior|Mortaja necrótica)\.)/);
    return '<p>Estas son las opciones de transformación:</p>' + p.map(q => q.replace(/^([^.]+\.)\s*/, '<p><b><i>$1</i></b> ') + '</p>').join('');
  });
}
writeFileSync(ruta, JSON.stringify(mod));
console.log(n, 'entradas limpiadas');
