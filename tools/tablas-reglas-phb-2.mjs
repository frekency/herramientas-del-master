// Reconstruye las tablas aplastadas del capítulo de equipo del Manual del Jugador 2024 (módulo privado): monturas, arreos y vehículos tirados,
// vehículos acuáticos y aéreos, comida/bebida/alojamiento, viajes, asalariados, lanzamiento de conjuros y costes de pergaminos.
// Los nombres salen del texto en español del propio escaneado; las cifras se cotejan con 5etools (XPHB) y se pasan a unidades métricas.
import { readFileSync, writeFileSync } from 'node:fs';
const RAIZ = new URL('../', import.meta.url);
const ruta = process.argv[2] || new URL('datos/privado/libros/manual-del-jugador-2024.json', RAIZ).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const T = (cap, cab, filas) => `<table class="cmtab"><caption>${cap}</caption><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.map(f => Array.isArray(f) ? `<tr>${f.map(c => `<td>${c}</td>`).join('')}</tr>` : `<tr><th colspan="${cab.length}">${f}</th></tr>`).join('')}</tbody></table>`;
const n = s => String(s).replace(/(\d)(?=(\d{3})+$)/, '$1 ');
const r = (nombre, f) => mod.reglas.find(x => x.n === nombre);
let hechas = 0;
const sub = (nombre, re, nuevo) => { const x = r(nombre); if (!x) { console.log('no está', nombre); return; } if (!re.test(x.d)) return; x.d = x.d.replace(re, nuevo); hechas++; };

// Monturas y vehículos
sub('Monturas y vehículos', /<p>Animal Capacidad de carga Precio[\s\S]*?Trineo 150 kg<\/p>/,
  T('Monturas y otros animales', ['Animal', 'Capacidad de carga', 'Precio'], [['Caballo de guerra', '270 kg', '400 po'], ['Caballo de monta', '240 kg', '75 po'], ['Caballo de tiro', '270 kg', '50 po'], ['Camello', '225 kg', '50 po'], ['Elefante', '660 kg', '200 po'], ['Mastín', '97,5 kg', '25 po'], ['Mula', '210 kg', '8 po'], ['Poni', '112,5 kg', '30 po']]) +
  T('Arreos, arneses y vehículos tirados por animales', ['Elemento', 'Peso', 'Precio'], [['Alimento (por día)', '5 kg', '5 pc'], ['Carreta', '100 kg', '15 po'], ['Carro', '200 kg', '35 po'], ['Carro de guerra', '50 kg', '250 po'], ['Carruaje', '300 kg', '100 po'], ['Estabulado por día', '—', '5 pp'], 'Silla', ['De monta', '12,5 kg', '10 po'], ['Exótica', '20 kg', '60 po'], ['Militar', '15 kg', '20 po'], ['Trineo', '150 kg', '20 po']]));
sub('Monturas y vehículos', /<h4>Vehículos acuáticos y aéreos<\/h4><p>Vehículo Velocidad[\s\S]*?Velero 3 km\/h 20 20<\/p>/,
  '<h4>Vehículos acuáticos y aéreos</h4>' + T('Vehículos acuáticos y aéreos', ['Vehículo', 'Velocidad', 'Tripulación', 'Pasajeros', 'Cargamento (toneladas)', 'CA', 'PG', 'Umbral de daño', 'Precio'], [
    ['Aeronave', '12 km/h', 10, 20, 1, 13, 300, '—', '40 000 po'], ['Barcaza', '1,5 km/h', 1, 6, '1/2', 15, 100, 10, '3 000 po'], ['Bote de remos', '2,25 km/h', 1, 3, '—', 11, 50, '—', '50 po'],
    ['Drakkar', '4,5 km/h', 40, 150, 10, 15, 300, 15, '10 000 po'], ['Galera', '6 km/h', 80, '—', 150, 15, 500, 20, '30 000 po'], ['Navío de guerra', '3,75 km/h', 60, 60, 200, 15, 500, 20, '25 000 po'], ['Velero', '3 km/h', 20, 20, 100, 15, 300, 15, '10 000 po']]));
sub('Monturas y vehículos', / 5 pc transportar una quinta parte de ese número de pasajeros\. 15 po Un pasajero suele pagar 5 pp al día por una hamaca, pero los precios pueden variar de un vehículo a otro\. 35 po<\/p>/, ' transportar una quinta parte de ese número de pasajeros. Un pasajero suele pagar 5 pp al día por una hamaca, pero los precios pueden variar de un vehículo a otro.</p>');
sub('Monturas y vehículos', /glosario 5pp de reglas/, 'glosario de reglas');
sub('Monturas y vehículos', /<p>10 po<\/p><p>Se pueden hacer reparaciones a un vehículo dañado 60 po mientras esté atracado\. Reparar 1 punto de golpe de daño 20 po requiere dedicar 1 día e invertir 20 po por los materiales 20 po y la mano de obra\./, '<p>Se pueden hacer reparaciones a un vehículo dañado mientras esté atracado. Reparar 1 punto de golpe de daño requiere dedicar 1 día e invertir 20 po por los materiales y la mano de obra.');

// Servicios
sub('Servicios', /(?:<\/p><p>)?Cargamento \(toneladas\)[\s\S]*?COMPRAS/, '');
sub('Servicios', /\s*COMIDA, BEBIDA Y ALOJAMIENTO<\/p><p>Elemento Precio[\s\S]*?De calidad 10 po<\/p>/, '</p>' + T('Comida, bebida y alojamiento', ['Elemento', 'Precio'], [['Cerveza (jarra)', '4 pc'], ['Pan (hogaza)', '2 pc'], ['Queso (cuña)', '1 pp'], 'Estancia en posada por día', ['Miserable', '7 pc'], ['Pobre', '1 pp'], ['Modesta', '5 pp'], ['Cómoda', '8 pp'], ['Lujosa', '2 po'], ['Aristocrática', '4 po'], 'Comida', ['Miserable', '1 pc'], ['Pobre', '2 pc'], ['Modesta', '1 pp'], ['Copiosa', '2 pp'], ['Lujosa', '3 pp'], ['Aristocrática', '6 pp'], 'Vino (botella)', ['Común', '2 pp'], ['De calidad', '10 po']]));
sub('Servicios', /\s*VIAJES Servicio Remuneración[\s\S]*?2 pc por kilómetro<\/p>/, '</p>' + T('Viajes', ['Servicio', 'Remuneración'], [['Pasaje en un barco', '6 pc por kilómetro'], ['Peaje por camino o entrada', '1 pc'], ['Viaje en carruaje dentro de una ciudad', '1 pc por kilómetro'], ['Viaje en carruaje entre poblaciones', '2 pc por kilómetro']]));
sub('Servicios', /<h4>Asalariados<\/h4><p>Servicio Remuneración[\s\S]*?por kilómetro<\/p>/, '<h4>Asalariados</h4>' + T('Asalariados', ['Servicio', 'Remuneración'], [['Asalariado cualificado', '2 po al día'], ['Asalariado no cualificado', '2 pp al día'], ['Mensajero', '1 pc por kilómetro']]));
sub('Servicios', /\s*SERVICIOS DE LANZAMIENTO DE CONJUROS<\/p><p>Nivel del conjuro[\s\S]*?100 000 po<\/p>/, '</p>' + T('Servicios de lanzamiento de conjuros', ['Nivel del conjuro', 'Disponibilidad', 'Remuneración'], [['Truco', 'Aldea, pueblo o ciudad', '30 po'], ['1', 'Aldea, pueblo o ciudad', '50 po'], ['2', 'Aldea, pueblo o ciudad', '200 po'], ['3', 'Solo pueblo o ciudad', '300 po'], ['4–5', 'Solo pueblo o ciudad', '2 000 po'], ['6–8', 'Solo ciudad', '20 000 po'], ['9', 'Solo ciudad', '100 000 po']]));

// Fabricar equipo
sub('Fabricar equipo', /\s*COSTES DE PERGAMINOS DE CONJURO<\/p><p>Nivel del conjuro Tiempo Coste<\/p><p>Truco[\s\S]*?(?:50\.000 po|120 días 50[. ]?000 po)[^<]*<\/p>/, '</p>' + T('Costes de pergaminos de conjuro', ['Nivel del conjuro', 'Tiempo', 'Coste'], [['Truco', '1 día', '15 po'], ['1', '1 día', '25 po'], ['2', '3 días', '100 po'], ['3', '5 días', '150 po'], ['4', '10 días', '1 000 po'], ['5', '25 días', '1 500 po'], ['6', '40 días', '10 000 po'], ['7', '50 días', '12 500 po'], ['8', '60 días', '15 000 po'], ['9', '120 días', '50 000 po']]));
for (const nom of ['Monturas y vehículos', 'Servicios', 'Fabricar equipo']) { const x = r(nom); x.d = x.d.replace(/<p><\/p>/g, ''); }
writeFileSync(ruta, JSON.stringify(mod));
console.log(hechas, 'sustituciones');
