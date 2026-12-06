// Reconstruye en el módulo del Manual del Jugador 2024 (privado) varias tablas numéricas de reglas que el OCR dejó aplastadas:
// puntuaciones y modificadores de característica, coste de puntos, avance de personaje (PX), espacios de conjuro de un lanzador multiclase
// y la tabla de armaduras. Cifras de 5etools (XPHB), textos en español del propio módulo. Idempotente.
import { readFileSync, writeFileSync } from 'node:fs';
const RAIZ = new URL('../', import.meta.url);
const R = f => JSON.parse(readFileSync(new URL(f, RAIZ), 'utf8'));
const ruta = process.argv[2] || new URL('datos/privado/libros/manual-del-jugador-2024.json', RAIZ).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const book = R('datos/privado/5etools/book-xphb.json').bookData[0].data;
const tablas = e => Array.isArray(e) ? e.flatMap(tablas) : e && typeof e === 'object' ? [...(e.type === 'table' ? [e] : []), ...['entries', 'items'].flatMap(k => e[k] ? tablas(e[k]) : [])] : [];
const todas = tablas(book);
const tab = cap => todas.find(t => t.caption === cap);
const T = (cap, cab, filas) => `<table class="cmtab"><caption>${cap}</caption><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr>${f.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const num = s => String(s).replace(/,/g, ' ').replace('−', '−');
const find = n => mod.reglas.find(r => r.n === n);
let hechas = 0;
const poner = (n, f) => { const r = find(n); if (!r) { console.log('no está', n); return; } if (/class="cmtab"/.test(r.d) && !/PUNTUACIONES|MODIFICADORES|PROGRESO|Puntuación Coste|LANZADOR DE CONJUROS/.test(r.d)) return; const t = f(r.d); if (t !== r.d) { r.d = t; hechas++; } };
// Las seis características
poner('Las seis características', d => d
  .replace(/\s*PUNTUACIONES DE CARACTERÍSTICA Puntuación Significado<\/p>[\s\S]*?las puntuaciones\.<\/p>/, '</p>' + T('Puntuaciones de característica', ['Puntuación', 'Significado'], [[1, 'Este es, por lo general, el mínimo que puede tener una puntuación. Si un efecto la reduce a 0, explica lo que ocurre.'], ['2–9', 'Representa una capacidad débil.'], ['10–11', 'Representa la media humana.'], ['12–19', 'Representa una capacidad fuerte.'], [20, 'Este es el máximo que pueden tener las puntuaciones de los aventureros salvo que un rasgo indique lo contrario.'], ['21–29', 'Representa una capacidad extraordinaria.'], [30, 'Este es el máximo que pueden tener las puntuaciones.']]))
  .replace(/\s*MODIFICADORES POR CARACTERÍSTICA<\/p>[\s\S]*?\+10<\/p>/, '</p>' + T('Modificadores por característica', ['Puntuación', 'Modificador'], [[1, '−5'], ['2–3', '−4'], ['4–5', '−3'], ['6–7', '−2'], ['8–9', '−1'], ['10–11', '+0'], ['12–13', '+1'], ['14–15', '+2'], ['16–17', '+3'], ['18–19', '+4'], ['20–21', '+5'], ['22–23', '+6'], ['24–25', '+7'], ['26–27', '+8'], ['28–29', '+9'], [30, '+10']])));
// Paso 3: coste de puntos y modificadores
poner('Paso 3: determinar las puntuaciones de característica', d => d
  .replace(/<p>Puntuación Coste Puntuación Coste<\/p><p>[^<]*<\/p>/, T('Coste en puntos de las puntuaciones de característica', ['Puntuación', 'Coste'], tab('Ability Score Point Costs').rows.map(r => [r[0], r[1]]))));
// Progresión de niveles (PX)
const xp = tab('Character Advancement').rows.map(r => [r[0], r[1].replace(/,/g, ' '), r[2]]);
poner('Progresión de niveles', d => d.replace(/\s*PROGRESO DE LOS PERSONAJES[\s\S]*?355\s?000 \+6/, '</p>' + T('Progreso de los personajes', ['Nivel', 'Puntos de experiencia', 'Bonificador por competencia'], xp) + '<p>'));
// Multiclase: espacios de conjuro del lanzador multiclase
const mc = tab('Multiclass Spellcaster: Spell Slots per Spell Level').rows.map(r => r.map(c => c === '—' ? '—' : c));
poner('Multiclase', d => d.replace(/<h4>De conjuro<\/h4><p>Nivel 1 7 3 4 &gt; 6 7 8 9 Espacios de conjuro\./, T('Lanzador de conjuros multiclase: espacios de conjuro por cada nivel', ['Nivel', '1', '2', '3', '4', '5', '6', '7', '8', '9'], mc) + '<p><b><i>Espacios de conjuro.</i></b>'));
// Armaduras
const base = R('datos/privado/5etools/items-base.json').baseitem.filter(x => x.source === 'XPHB' && /^(LA|MA|HA|S)\|/.test(x.type || ''));
const ES = { 'Padded Armor': 'Armadura acolchada', 'Leather Armor': 'Armadura de cuero', 'Studded Leather Armor': 'Armadura de cuero tachonado', 'Hide Armor': 'Armadura de pieles', 'Chain Shirt': 'Camisa de malla', 'Scale Mail': 'Cota de escamas', Breastplate: 'Coraza', 'Half Plate Armor': 'Media armadura', 'Ring Mail': 'Cota guarnecida', 'Chain Mail': 'Cota de malla', 'Splint Armor': 'Armadura de bandas', 'Plate Armor': 'Armadura de placas', Shield: 'Escudo' };
const kg = lb => String(lb / 2).replace('.', ',') + ' kg';
const gp = v => v / 100 + ' po';
const fila = x => {
  const t = x.type.split('|')[0], ac = t === 'LA' ? `${x.ac} + modificador por Des` : t === 'MA' ? `${x.ac} + modificador por Des (máx. 2)` : t === 'S' ? `+${x.ac}` : String(x.ac);
  return [ES[x.name], ac, x.strength ? `Fue ${x.strength}` : '—', x.stealth ? 'Desventaja' : '—', kg(x.weight), gp(x.value)];
};
const ORDEN = Object.keys(ES);
const grupo = (t, titulo) => `<tr><th colspan="6">${titulo}</th></tr>` + base.filter(x => x.type.startsWith(t + '|')).sort((a, b) => ORDEN.indexOf(a.name) - ORDEN.indexOf(b.name)).map(x => '<tr>' + fila(x).map(c => `<td>${c}</td>`).join('') + '</tr>').join('');
const tablaArm = `<table class="cmtab"><caption>Armaduras</caption><thead><tr>${['Armadura', 'Clase de armadura (CA)', 'Fuerza', 'Sigilo', 'Peso', 'Precio'].map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>` +
  grupo('LA', 'Armaduras ligeras (1 minuto para ponérselas o quitárselas)') + grupo('MA', 'Armaduras medias (5 minutos para ponérselas y 1 minuto para quitárselas)') +
  grupo('HA', 'Armaduras pesadas (10 minutos para ponérselas y 5 minutos para quitárselas)') + grupo('S', 'Escudos (acción de utilizar para ponérselos o quitárselos)') + '</tbody></table>';
poner('Armaduras', d => {
  if (!/^<p>Armadura Clase de armadura/.test(d)) return d;
  return d.replace(/^[\s\S]*?(?=<h4>Armaduras<\/h4>)/, tablaArm).replace(/ Fuerza Sigilo Peso Precio[\s\S]*$/, '</p>');
});
// entrada que solo contiene restos de la tabla de armaduras
const i = mod.reglas.findIndex(r => r.n === 'Armaduras pesadas' && /COTA DE MALLA 75 PO/.test(r.d));
if (i >= 0) { mod.reglas.splice(i, 1); hechas++; }
writeFileSync(ruta, JSON.stringify(mod));
console.log(hechas, 'cambios en reglas');
