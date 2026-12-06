// Cuarta tanda de las reglas del Manual del Jugador 2024 (módulo privado): tabla de bagatelas dentro de «Multiclase», calificativos de las
// puntuaciones (Paso 3), tabla de cobertura (Combate) y erratas sueltas de estas reglas. Textos del escaneado en español; palabras que el OCR
// destrozó, deducidas de 5etools (marcadas en las dudas de la regla). Idempotente.
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const T = (cap, cab, filas) => `<table class="cmtab"><caption>${cap}</caption><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr>${f.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const reg = n => mod.reglas.find(r => r.n === n || r.n.startsWith(n));
let hechas = 0;
const sub = (nombre, re, nuevo) => { const x = reg(nombre); if (!x) { console.log('no está', nombre); return; } if (typeof re === 'string' ? !x.d.includes(re) : !re.test(x.d)) return; x.d = x.d.replace(re, nuevo); hechas++; };
const duda = (nombre, t) => { const x = reg(nombre); x.dudas = [...new Set([...(x.dudas || []), t])]; };

// Bagatelas dentro de Multiclase
const bag = mod.tablas.find(t => t.n === 'Bagatelas').columnas.Bagatela;
sub('Multiclase', /<h4>Bagatelas<\/h4><p>1d100 Bagatela<\/p>[\s\S]*$/, '<h4>Tabla de bagatelas</h4>' + T('Bagatelas', ['1d100', 'Bagatela'], bag.map((b, i) => [String((i + 1) % 100).padStart(2, '0'), b])));


// Calificativos (Paso 3)
const A = [
  ['Fuerza', [['Musculoso', 'Débil'], ['Fibroso', 'Flaco'], ['Protector', 'Apocado'], ['Directo', 'Evasivo']]],
  ['Destreza', [['Ágil', 'Nervioso'], ['Dinámico', 'Torpe'], ['Inquieto', 'Indeciso'], ['Equilibrado', 'Inseguro']]],
  ['Constitución', [['Enérgico', 'Frágil'], ['Sano', 'Aprensivo'], ['Afable', 'Apático'], ['Estable', 'Vulnerable']]],
  ['Inteligencia', [['Decidido', 'Tosco'], ['Lógico', 'Ilógico'], ['Instructivo', 'Ignorante'], ['Curioso', 'Frívolo']]],
  ['Sabiduría', [['Sereno', 'Impulsivo'], ['Considerado', 'Distraído'], ['Atento', 'Impasible'], ['Precavido', 'Ingenuo']]],
  ['Carisma', [['Encantador', 'Pedante'], ['Dominante', 'Soso'], ['Divertido', 'Reservado'], ['Inspirador', 'Insensible']]],
];
sub('Paso 3', /<h4>Fuerza<\/h4><p>1d4 Alta 1d4 Baja<\/p>[\s\S]*?(?=<p><b><i>Criaturas sin alineamiento)/,
  A.map(([h, f]) => `<h4>${h}</h4>` + T(h, ['1d4', h === 'Carisma' ? 'Alto' : 'Alta', h === 'Carisma' ? 'Bajo' : 'Baja'], f.map((r, i) => [i + 1, r[0], r[1]]))).join(''));
duda('Paso 3', 'Calificativos que el OCR dejó ilegibles deducidos de 5etools: Fibroso, Torpe, Sano, Atento y Reservado. Compáralos con el libro.');

// Cobertura (Combate)
const EJ = ' Por ejemplo, si tu objetivo está tras una criatura, que le proporciona cobertura media, y un tronco de un árbol que le proporciona cobertura tres cuartos, el objetivo disfrutará de cobertura tres cuartos.';
const tCob = T('Cobertura', ['Nivel', 'Beneficio para el objetivo', 'Qué lo ofrece'], [['Media', 'Bonificador de +2 a la CA y a las tiradas de salvación de Destreza', 'Otra criatura o un objeto que cubra al menos la mitad del objetivo'], ['Tres cuartos', 'Bonificador de +5 a la CA y a las tiradas de salvación de Destreza', 'Un objeto que cubra al menos tres cuartos del objetivo'], ['Completa', 'No puede ser objetivo directo de ataques ni conjuros', 'Un objeto que cubre todo el objetivo']]);
const cb = reg('Combate');
if (/<h4>Cobertura<\/h4><p>Beneficio para Nivel/.test(cb.d)) {
  cb.d = cb.d.replace(/<h4>Cobertura<\/h4><p>Beneficio para Nivel el objetivo Qué lo ofrece[\s\S]*?conjuros<\/p>/, '');
  cb.d = cb.d.replace(' — el (los niveles no se suman).' + EJ, '');
  cb.d = cb.d.replace(/solo se aplica el nivel más alto\.?<\/p>/, 'solo se aplica el nivel más alto (los niveles no se suman).' + EJ + '</p>' + tCob);
  hechas++;
}
sub('Combate', / o\] iaa ida/, '');

// Erratas sueltas
sub('El ritmo de juego', 'Alo largo de una aventura', 'A lo largo de una aventura');
sub('Ejemplo de exploración', 'monta guardia len la puerta', 'monta guardia en la puerta');
sub('Ejemplo de exploración', /Los personajes \| delos jugadores/, 'Los personajes de los jugadores');
sub('Acciones adicionales', / ei cid ?/, ' ');
sub('Paso 4', 'sea caótico Cutral!', 'sea caótico neutral.');
sub('Paso 4', 'neutral malvade.', 'neutral malvado.');
sub('Paso 4', 'proteja alos inocentes', 'proteja a los inocentes');
sub('Paso 4', 'El alineamiento de mas criatura', 'El alineamiento de una criatura');
sub('Paso 4', /DD da por hecho/, 'D&D da por hecho');
for (const x of mod.reglas) x.d = x.d.replace(/DÉD|DeD|D€D|DyD/g, 'D&D');
for (const k of ['rasgos', 'clases', 'especies', 'trasfondos', 'dotes']) for (const x of mod[k]) x.d = x.d.replace(/DÉD|DeD|D€D|DyD/g, 'D&D');
writeFileSync(ruta, JSON.stringify(mod));
console.log(hechas, 'sustituciones');
