// Coteja los números (cifras, dados, distancias) de cada entrada del módulo del Manual del Jugador con los de 5etools (XPHB).
// Si los números del texto en español no coinciden con los del inglés, hay un error de OCR casi seguro. Solo imprime.
// Uso: node tools/cotejo-numeros-5etools.mjs [dotes|trasfondos|especies]
import { readFileSync } from 'node:fs';
const R = f => JSON.parse(readFileSync(new URL('../datos/privado/' + f, import.meta.url), 'utf8'));
export const plano = e => typeof e === 'string' ? e : Array.isArray(e) ? e.map(plano).join(' ') : e && typeof e === 'object' ? [e.name, e.entry, e.entries, e.items, e.rows, e.caption, e.colLabels].filter(Boolean).map(plano).join(' ') : '';
const quita = s => s.replace(/\{@[a-z]+ ([^|}]*)[^}]*\}/g, '$1').replace(/\{@[^}]*\}/g, '');
// medidas: pies→metros, libras→kg, millas→km se descartan (solo se comparan dados y números sueltos que no son unidades)
export const nums = (s, en) => {
  s = s.replace(/<[^>]+>/g, ' ').replace(/cap[ií]tulo \d+|chapter \d+/gi, ' ');
  if (en) s = s.replace(/d+-foot/gi, ' ').replace(/\b\d+(?:\.\d+)?\s*(?:feet|foot|ft\.?|miles?|pounds?|lb\.?)\b/gi, ' ').replace(/\b(?:\d+(?:st|nd|rd|th))\b/g, m => parseInt(m));
  else s = s.replace(/\b\d+(?:[.,]\d+)?\s*(?:m|km|kg)(?![a-záéíóúñ])/gi, ' ').replace(/\b\d+\.º\b/g, m => parseInt(m));
  return (s.match(/\d+d\d+|\d+/g) || []).filter(x => !/^\d{4,}$/.test(x) && !['1', '20'].includes(x)).sort().join(',');
};
const NOM = {
  dotes: { Acechador: 'Skulker', Actor: 'Actor', 'Atacante a la carga': 'Charger', Atleta: 'Athlete', 'Azote de magos': 'Mage Slayer', Centinela: 'Sentinel', Chef: 'Chef', 'Combatiente con dos armas': 'Dual Wielder', 'Combatiente montado': 'Mounted Combatant', 'Duelista defensivo': 'Defensive Duelist', 'Entrenamiento con armas marciales': 'Martial Weapon Training', Envenenador: 'Poisoner', 'Experto en ballestas': 'Crossbow Expert', 'Experto en habilidades': 'Skill Expert', 'Influencia feérica': 'Fey-Touched', 'Influencia sombría': 'Shadow-Touched', 'Lanzador en combate': 'War Caster', 'Lanzador preciso': 'Spell Sniper', 'Lanzador ritual': 'Ritual Caster', 'Líder inspirador': 'Inspiring Leader', 'Ligeramente acorazado': 'Lightly Armored', 'Maestro de armas': 'Weapon Master', 'Maestro en armaduras medias': 'Medium Armor Master', 'Maestro en armaduras pesadas': 'Heavy Armor Master', 'Maestro en armas de asta': 'Polearm Master', 'Maestro en armas pesadas': 'Great Weapon Master', 'Maestro en escudos': 'Shield Master', 'Mente aguda': 'Keen Mind', 'Moderadamente acorazado': 'Moderately Armored', 'Muy acorazado': 'Heavily Armored', Observador: 'Observant', Perforador: 'Piercer', Rebanador: 'Slasher', Resiliente: 'Resilient', Resistente: 'Durable', Telepático: 'Telepathic', Telequinético: 'Telekinetic', 'Tirador de primera': 'Sharpshooter', Triturador: 'Crusher', Veloz: 'Speedy', 'Versado en un elemento': 'Elemental Adept', Afortunado: 'Lucky', Duro: 'Tough', Fabricante: 'Crafter', 'Matón de taberna': 'Tavern Brawler', Músico: 'Musician', Sanador: 'Healer', 'Combate con armas arrojadizas': 'Thrown Weapon Fighting', 'Combate sin armas': 'Unarmed Fighting', Duelo: 'Dueling', Intercepción: 'Interception', 'Lucha a ciegas': 'Blind Fighting', Protección: 'Protection', 'Don de la fortaleza': 'Boon of Fortitude', 'Don de la habilidad': 'Boon of Skill', 'Don de la recuperación': 'Boon of Recovery', 'Don de la resistencia a energías': 'Boon of Energy Resistance', 'Don de la velocidad': 'Boon of Speed' },
  especies: { Aasimar: 'Aasimar' },
  trasfondos: { Animador: 'Entertainer', Artesano: 'Artisan', Campesino: 'Farmer', Charlatán: 'Charlatan', Comerciante: 'Merchant', Ermitaño: 'Hermit', Escriba: 'Scribe', Guardia: 'Guard', Guía: 'Guide', Marinero: 'Sailor', Noble: 'Noble', Vagabundo: 'Wayfarer' },
};
export const CLAVE = { dotes: ['feats.json', 'feat'], especies: ['races.json', 'race'], trasfondos: ['backgrounds.json', 'background'] };
export function pares(k) {
  const m = R('libros/manual-del-jugador-2024.json'), [f, c] = CLAVE[k], en = R('5etools/' + f)[c].filter(x => x.source === 'XPHB');
  return m[k].filter(x => x.pend).map(x => ({ x, e: en.find(y => y.name === NOM[k][x.n]) }));
}
if (process.argv[1] && process.argv[1].endsWith('cotejo-numeros-5etools.mjs')) {
  for (const k of process.argv[2] ? [process.argv[2]] : ['dotes', 'trasfondos', 'especies']) {
    for (const { x, e } of pares(k)) {
      if (!e) { console.log(`${k}: sin pareja para «${x.n}»`); continue; }
      const a = nums(quita(plano(e.entries)), true), b = nums(x.d, false);
      if (a !== b) console.log(`${k} · ${x.n}\n   5etools: ${a}\n   módulo : ${b}`);
    }
  }
}
