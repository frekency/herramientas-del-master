// Los títulos «en versalitas» de las reglas del Manual del Jugador 2024 salieron del escaneado en MAYÚSCULAS dentro del párrafo
// («DADOS PERCENTILES A veces…»). Se pasan a negrita con mayúscula inicial; los pies de foto largos, a cursiva. Idempotente (solo toca MAYÚSCULAS).
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const SIGLAS = new Set(['DM', 'PNJ', 'CD', 'CA', 'D20', 'DÉD', 'D&D', 'PX', 'PG', 'PJ']);
const U = 'A-ZÁÉÍÓÚÑÜ';
const re = new RegExp(String.raw`(^|[.:?!”»)]\s+|>)((?:[${U}]{2,}|[${U}]\d+)(?:\s+(?:[${U}]{2,}[.,]?|\d+|Y|DE|LA|EL|A|O|[${U}]\d+|\([${U}]+\))){1,}|(?:Los|Un|Una|Las|El|La)\s+(?:[${U}]{3,}[.,]?\s*){1,6})(?=\s+[A-ZÁÉÍÓÚÑa-z¿¡“]|\s*<|$)`, 'g');
const frase = s => s.toLowerCase().split(/\s+/).map(w => SIGLAS.has(w.toUpperCase()) ? w.toUpperCase() : w).join(' ').replace(/^./, c => c.toUpperCase());
let n = 0;
for (const r of mod.reglas) {
  if (!r.pend && !/Convenciones|Armaduras|Monturas/.test(r.n)) continue;
  const partes = r.d.split(/(<table[\s\S]*?<\/table>)/);
  for (let i = 0; i < partes.length; i += 2) {
    partes[i] = partes[i].replace(re, (m, pre, t) => {
      const ini = /^(Los|Un|Una|Las|El|La)\s/.exec(t); const limpio = ini ? t.slice(ini[0].length) : t;
      if (!/[A-ZÁÉÍÓÚÑ]{3}/.test(limpio)) return m;
      const palabras = limpio.trim().split(/\s+/).length; n++;
      const txt = ini ? ini[0].trim() + ' ' + limpio.toLowerCase().trim() : frase(limpio.trim());
      const t2 = txt.replace(/^./, c => c.toUpperCase()).replace(/[.,]$/, '');
      return pre + (palabras > 8 ? `<i>${t2}.</i>` : `<b><i>${t2}.</i></b>`);
    });
  }
  r.d = partes.join('');
}
writeFileSync(ruta, JSON.stringify(mod));
console.log(n, 'títulos corregidos');
