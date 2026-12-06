// Coteja trasfondos del Manual del Jugador 2024 (módulo privado) con 5etools (XPHB): características, habilidades, herramienta, dote y oro.
// Uso: node tools/cotejo-origenes-5etools.mjs   (solo imprime)
import { readFileSync } from 'node:fs';
const R = f => JSON.parse(readFileSync(new URL('../datos/privado/' + f, import.meta.url), 'utf8'));
const fold = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const m = R('libros/manual-del-jugador-2024.json');
const NOM = { Acolyte: 'Acólito', Artisan: 'Artesano', Charlatan: 'Charlatán', Criminal: 'Criminal', Entertainer: 'Animador', Farmer: 'Campesino', Guard: 'Guardia', Guide: 'Guía', Hermit: 'Ermitaño', Merchant: 'Comerciante', Noble: 'Noble', Sage: 'Erudito', Sailor: 'Marinero', Scribe: 'Escriba', Soldier: 'Soldado', Wayfarer: 'Vagabundo' };
const CAR = { str: 'Fuerza', dex: 'Destreza', con: 'Constitución', int: 'Inteligencia', wis: 'Sabiduría', cha: 'Carisma' };
const HAB = { acrobatics: 'Acrobacias', 'animal handling': 'Trato con animales', arcana: 'Conocimiento arcano', athletics: 'Atletismo', deception: 'Engaño', history: 'Historia', insight: 'Perspicacia', intimidation: 'Intimidación', investigation: 'Investigación', medicine: 'Medicina', nature: 'Naturaleza', perception: 'Percepción', performance: 'Interpretación', persuasion: 'Persuasión', religion: 'Religión', 'sleight of hand': 'Juego de manos', stealth: 'Sigilo', survival: 'Supervivencia' };
const bgs = R('5etools/backgrounds.json').background.filter(b => b.source === 'XPHB');
const out = [];
for (const b of bgs) {
  const x = m.trasfondos.find(t => t.n === NOM[b.name]);
  if (!x) { out.push(`${b.name}: no está en el módulo`); continue; }
  const bad = s => out.push(`${x.n}: ${s}`);
  const car = [...new Set(b.ability.flatMap(a => a.choose ? a.choose.weighted.from : Object.keys(a)))].map(k => CAR[k]);
  if (car.some(c => !fold(x.car).includes(fold(c))) || car.length !== (x.car.match(/,| y /g) || []).length + 1) bad(`características: 5etools ${car.join(', ')}; módulo «${x.car}»`);
  const hab = Object.keys(b.skillProficiencies[0]).map(k => HAB[k]);
  if (hab.some(h => !fold(x.hab).includes(fold(h)))) bad(`habilidades: 5etools ${hab.join(', ')}; módulo «${x.hab}»`);
  const dote = Object.keys(b.feats[0])[0].split('|')[0];
  const oro = b.startingEquipment[0].A.find(i => i.value).value / 100, oroB = b.startingEquipment[0].B[0].value / 100;
  const ms = [...x.equipo.matchAll(/(\d+)\s*po/g)].map(r => +r[1]);
  if (ms[0] !== oro || ms[ms.length - 1] !== oroB) bad(`oro: 5etools A ${oro} / B ${oroB}; módulo ${ms.join(' / ')}`);
  out.push(`  ok? ${x.n}: dote 5etools «${dote}», módulo «${x.dote}»; herramienta módulo «${x.herr}»`);
}
console.log(out.join('\n'));
