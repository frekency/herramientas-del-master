// Segunda tanda de erratas del módulo del Manual del Jugador 2024 (2026-12-22).
// Halladas buscando en los textos palabras partidas por el OCR («t ermine»), letras mal leídas («Hlusión», «pergamiho»),
// variantes rotas de «D&D», ceros leídos como «O» y restos de maqueta (cabeceras de página, rótulos de ilustraciones,
// «&gt;», «| |»). Lo dudoso se ha cotejado con las páginas del PDF del manual. También rehace como bloques de estadísticas
// las tres bestias primigenias del Señor de las bestias (estaban aplastadas en «Compartir conjuros» y van en
// «Compañero primigenio», p. 111). Idempotente: lo ya corregido no se vuelve a tocar.
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
let s = readFileSync(ruta, 'utf8');

// Reemplazos de texto exactos (se aplican a todo el archivo: clases y rasgos comparten texto).
const R = [
  // Palabras partidas por el OCR
  ['que son e specialmente', 'que son especialmente'], ['Sabiduría y C arisma', 'Sabiduría y Carisma'], ['hasta que t ermine', 'hasta que termine'],
  ['recipiente e mpleado', 'recipiente empleado'], ['de c ualesquiera tipos', 'de cualesquiera tipos'], ['daño p síquico', 'daño psíquico'],
  ['conjuro c ontingencia', 'conjuro contingencia'], ['cualquier o bjeto', 'cualquier objeto'], ['tirada de s alvación', 'tirada de salvación'],
  ['acción de m agia', 'acción de magia'], ['un e scudo cálido', 'un escudo cálido'], ['y c ausará', 'y causará'], ['sin c ausarle', 'sin causarle'],
  ['apresado o p aralizado', 'apresado o paralizado'], ['nuevo c uerpo', 'nuevo cuerpo'], ['salvación de D estreza', 'salvación de Destreza'],
  ['todas las h eridas', 'todas las heridas'], ['en la e sfera', 'en la esfera'], ['tareas s encillas', 'tareas sencillas'], ['ver d entro del alcance', 'ver dentro del alcance'],
  ['especie y r ecuerda', 'especie y recuerda'], ['24 h oras', '24 horas'], ['8 h oras', '8 horas'], ['más c ercano', 'más cercano'],
  ['teletransportes y a parecerá', 'teletransportes y aparecerá'], ['La magia de tujuramento', 'La magia de tu juramento'],
  // Letras mal leídas
  ['Adgquieres', 'Adquieres'], ["encontrarse a 3'm", 'encontrarse a 3 m'], ['<p>Aveces,', '<p>A veces,'], ['el pergamiho contiene', 'el pergamino contiene'],
  ['Hlusión sanadora', 'Ilusión sanadora'], ['rescatar a lreena', 'rescatar a Ireena'], ['antepasada de lreena', 'antepasada de Ireena'],
  ['destrabarme O como', 'destrabarme o como'], ['1 hora O hasta', '1 hora o hasta'], ['Fabricar:pergamino', 'Fabricar: pergamino'],
  ['tamaños. ésta bestia', 'tamaños. Esta bestia'], ['nivel 1o 2', 'nivel 1 o 2'], ['lista de cor de mago (consulta esa clase para ver la lista Se', 'lista de conjuros de mago (consulta esa clase para ver la lista). Se'],
  ['<h4>“tipos de daño</h4>', '<h4>Tipos de daño</h4>'], ['<h4>“transportar objetos</h4>', '<h4>Transportar objetos</h4>'], ['<h4>“tiradas de ataque</h4>', '<h4>Tiradas de ataque</h4>'],
  // «D&D» mal leído
  ['Dg£D', 'D&D'], ['Dg¿D', 'D&D'], ['D£D', 'D&D'], ['D«D', 'D&D'], ['Dé:D', 'D&D'],
  // Ceros leídos como «O»
  ['entre ese máximo y O, que', 'entre ese máximo y 0, que'], ['causar O de daño', 'causar 0 de daño'], ['tenga O puntos de golpe', 'tenga 0 puntos de golpe'],
  ['tienes O puntos de golpe', 'tienes 0 puntos de golpe'], ['con O puntos de golpe', 'con 0 puntos de golpe'], ['Daño con O puntos', 'Daño con 0 puntos'],
  ['tienes O puntos', 'tienes 0 puntos'], ['velocidad es O hasta', 'velocidad es 0 hasta'], ['Dos O representan', 'Dos 0 representan'], ['tiene O PX', 'tiene 0 PX'],
  // Ejemplo de exploración (p. 22: el «5» es la llamada numerada del margen; «40 l» son litros)
  ['el conjuro crear 15) o destruir agua!', 'el conjuro crear o destruir agua!'], ['Hace que 40 | de agua', 'Hace que 40 l de agua'],
  ['Cuando Auro encuentra una | puerta', 'Cuando Auro encuentra una puerta'], ['sortear el fuego. | Puede', 'sortear el fuego. Puede'],
  ['nos ayudas&gt;”', 'nos ayudas?”'], ['¿Qué podemos hacer por ti?”. CAPÍTULO 1 | CÓMO JUGAR Héctor:', '¿Qué podemos hacer por ti?”. Héctor:'],
  // Restos de maqueta: rótulos, flechas de recuadro, cabeceras de página
  ['objetivo Ñ [| común', 'objetivo común'], ['para sí? | J CREA LOS DETALLES FINALES Cuando', 'para sí?</p><h4>Crea los detalles finales</h4><p>Cuando'],
  ['crear tu personaje! a. nl</p>', 'crear tu personaje!</p>'], ['de destino.  ec |</p>', 'de destino.</p>'], ['<p>| Sabes cómo atacar', '<p>Sabes cómo atacar'],
  ['para restablecer su USO.</p><p>&gt; USENDA DEL CORATÓN SALVAJE</p>', 'para restablecer su uso.</p>'], ['andanada de ataques. &gt;</p>', 'andanada de ataques.</p>'],
  ['con CD 10. A &gt;” <b><i>Tiradas de salvación contra muerte.', 'con CD 10.</p><p><b><i>Tiradas de salvación contra muerte.'],
  ['no tienen alineamiento. — &gt;”</p>', 'no tienen alineamiento.</p>'], ['personaje de nivel 20. —— &gt;”</p>', 'personaje de nivel 20.</p>'],
  ['precio de mercado del objeto. —— &gt;</p>', 'precio de mercado del objeto.</p>'], ['lanzar conjuros. ——————— &gt;</p>', 'lanzar conjuros.</p>'],
  ['<p>a) 2 E Anota estos números en la hoja de personaje. 2 8 Tiradas de salvación. En las tiradas de salvación en las que 3 &gt; 5 eres competente, suma tu bonificador por competencia al ES modificador',
    '<p>Anota estos números en la hoja de personaje.</p><p><b><i>Tiradas de salvación.</i></b> En las tiradas de salvación en las que eres competente, suma tu bonificador por competencia al modificador'],
  ['<p>(UNIDADES)</p><p>&gt; INTERPRETAR EL RESULTADO DE LOS DADOS EN LA HISTORIA Gran parte', '<h4>Interpretar el resultado de los dados en la historia</h4><p>Gran parte'],
  ['<h4>238 capítulo 7 | conjuros</h4><h4>Emanación</h4><p>Y ESFERA</p>', ''], ['<h4>— dos línea cono cubo</h4><p><b><i>Punto de origen.</i></b></p>', ''],
  ['y\u00a0C arisma.', 'y Carisma.'], ['y C arisma.', 'y Carisma.'], ['dominarlos todos? _—— ”</p>', 'dominarlos todos?</p>'], ['terreno difícil. __—</p>', 'terreno difícil.</p>'],
  ['Cuando los . | personajes', 'Cuando los personajes'], ['no esté | haciendo', 'no esté haciendo'], ['proteger al grupo. |</p>', 'proteger al grupo.</p>'],
  ['personaje en la hoja. &gt;”</p>', 'personaje en la hoja.</p>'],
  ['<p>—Espacios de conjuro por cada Conjuros nivel de conjuro Canalizar divinidad Trucos preparados 1 2 3 4 5 6 7 8 9</p><p>3 4 E E A — usa R oo ou0o0o0go0uauaudaa ww Y YY www by.»</p>', ''],
  ['en esa habilidad. 104</p><p>—Espacios de conjuro por cada DD 7 nivel de conjuro— Enemigo DODOO Conjuros a predilecto preparados 2 3) 4 5</p>', 'en esa habilidad.</p>'],
  ['fuente de magia que nace z z e de tu interior', 'fuente de magia que nace de tu interior'], ['crear una</p><p>, A gran variedad', 'crear una gran variedad'],
  ['detalla | | cómo usar esas reglas con los conjuros de explorador,</p><p>Z z $ | que encontrarás más adelante en la lista de conjuros | de explorador',
    'detalla cómo usar esas reglas con los conjuros de explorador, que encontrarás más adelante en la lista de conjuros de explorador'],
  // Caballero arcano: la tabla aplastada sobraba (la tabla buena ya va al final del rasgo)
  ['tras finalizar un descanso largo. | |</p><p>—Espacios de conjuro por cada Nivel de Conjuros nivel de conjuro— guerrero preparados L 2 3 4</p><p>3 3 Z = — == 4 4 3 = = E 5 4 3 = 7 = 6 4 3 — == = de 5 4 2 + = 3 6 4 2 = = 9 6 4 2 = = 10 7 4 3 — = ” 8 4 3 = = 12 8 4 3 = - 13 9 4 3 2 - 14 10” 4 3 2 = 15 10 4 5) 2 = 16 Y 4 3 3 = 17 Al 4 3 3 = 18 v 4 3 3 = 19 12 4 3 3 1 20 13 4 3 2) 1 Conjuros preparados de nivel 1 y superiores. Preparas',
    'tras finalizar un descanso largo.</p><p><b><i>Conjuros preparados de nivel 1 y superiores.</i></b> Preparas'],
  // Críticos: el recuadro «Descansar» partía la frase (p. 27)
  ['tira 2d4 par o</p><h4>Descansar</h4><p>Los personajes', 'tira 2d4 para el daño en lugar de 1d4 y añade al total el modificador por característica apropiado. Si el ataque emplea dados de daño adicionales, como los del Ataque furtivo del pícaro, también los tirarás dos veces.</p><h4>Descansar</h4><p>Los personajes'],
  ['cortos y los largos. _ &gt; para el daño en lugar de 1d4 y añade al total el modificador por característica apropiado. Si el ataque emplea dados de daño adicionales, como los del Ataque furtivo del pícaro, también los tirarás dos veces.</p>', 'cortos y los largos.</p>'],
  // Componentes materiales: el pie de la ilustración cortaba la frase (p. 236)
  ['o sustituirlos por &gt; mm.</p><p><b><i>Crear componentes verbales.', 'o sustituirlos por un canalizador mágico si posee un rasgo que le permita reemplazarlos. Para usar un saquito de componentes, debes tener una mano libre para introducirla en él; para usar un canalizador mágico, debes sostenerlo salvo que su descripción indique algo distinto (consulta las descripciones en el capítulo 6).</p><p><b><i>Crear componentes verbales.'],
  ['<p><i>Una maga aasimar usa un cristal como componente material para canalizar la magia de un cono de frío.</i> un canalizador mágico si posee un rasgo que le permita reemplazarlos. Para usar un saquito de componentes, debes tener una mano libre para introducirla en él; para usar un canalizador mágico, debes sostenerlo salvo que su descripción indique algo distinto (consulta las descripciones en el capítulo 6).</p>', ''],
];
let n = 0;
for (const [a, b] of R) { const k = s.split(a).length - 1; if (k) { s = s.split(a).join(b); n += k; } else if (b && !s.includes(b)) console.log('no encontrada:', a.slice(0, 70)); }

// Bestias primigenias del Señor de las bestias (p. 111)
const m = JSON.parse(s);
const est = v => `<table class="cmtab"><thead><tr><th></th><th></th><th>Mod.</th><th>Salv.</th></tr></thead><tbody>${v.map(([c, p, mo]) => `<tr><td>${c}</td><td>${p}</td><td>${mo}</td><td>${mo}</td></tr>`).join('')}</tbody></table>`;
const vinculo = '<p><b><i>Vínculo primigenio.</i></b> Suma tu bonificador por competencia a cualquier prueba de característica o tirada de salvación que realice la bestia.</p>';
const golpe = '<p><b><i>Golpe de bestia.</i></b> <i>Tirada de ataque cuerpo a cuerpo:</i> bonificador igual a tu modificador de ataque de conjuros, alcance 1,5 m. <i>Acierto:</i> ';
const bloque = (nom, tipo, pg, vel, carac, sent, atrib, acierto) => `<h4>${nom}</h4><p><i>${tipo}</i></p><p><b>CA:</b> 13 más tu modificador por Sabiduría</p><p><b>PG:</b> ${pg}</p><p><b>Velocidad:</b> ${vel}</p>${est(carac)}<p><b>Sentidos:</b> visión en la oscuridad ${sent}, Percepción pasiva 12</p><p><b>Idiomas:</b> entiende los idiomas que conozcas</p><p><b>VD:</b> ninguno (0 PX; BC igual a tu bonificador por competencia)</p><p><b>Atributos</b></p>${atrib}${vinculo}<p><b>Acciones</b></p>${golpe}${acierto}`;
const pg5 = '5 más cinco veces tu nivel de explorador (la bestia tiene una cantidad de dados de golpe [d8] igual a tu nivel de explorador)';
const BESTIAS = bloque('Bestia de tierra firme', 'Bestia Mediana, neutral', pg5, '12 m, trepar 12 m', [['Fue', 14, '+2'], ['Des', 14, '+2'], ['Con', 15, '+2'], ['Int', 8, '−1'], ['Sab', 14, '+2'], ['Car', 11, '+0']], '18 m', '',
    '1d8 + 2 más tu modificador por Sabiduría de daño contundente, cortante o perforante (a tu elección cuando invocas a la bestia).</p><p>Si la bestia recorrió al menos 6 m en línea recta hacia el objetivo antes de acertarle, este recibe 1d6 de daño adicional del mismo tipo y, si es una criatura Grande o más pequeña, tendrá el estado de derribada.</p>')
  + bloque('Bestia de los mares', 'Bestia Mediana, neutral', pg5, '1,5 m, nadar 18 m', [['Fue', 14, '+2'], ['Des', 14, '+2'], ['Con', 15, '+2'], ['Int', 8, '−1'], ['Sab', 14, '+2'], ['Car', 11, '+0']], '27 m',
    '<p><b><i>Anfibia.</i></b> La bestia puede respirar tanto dentro como fuera del agua.</p>',
    '1d6 + 2 más tu modificador por Sabiduría de daño contundente o perforante (a tu elección cuando invocas a la bestia) y el objetivo tendrá el estado de agarrado (CD para escapar igual a tu CD de salvación de conjuros).</p>')
  + bloque('Bestia del cielo', 'Bestia Pequeña, neutral', '4 más cuatro veces tu nivel de explorador (la bestia tiene una cantidad de dados de golpe [d6] igual a tu nivel de explorador)', '3 m, volar 18 m',
    [['Fue', 6, '−2'], ['Des', 16, '+3'], ['Con', 13, '+1'], ['Int', 8, '−1'], ['Sab', 14, '+2'], ['Car', 11, '+0']], '18 m',
    '<p><b><i>Pasar volando.</i></b> La bestia no provoca ataques de oportunidad cuando vuela para ponerse fuera del alcance de un enemigo.</p>',
    '1d4 + 3 más tu modificador por Sabiduría de daño cortante.</p>');
const compartir = m.rasgos.find(x => x.n === 'Compartir conjuros (Explorador: Señor de las bestias)');
const companero = m.rasgos.find(x => x.n === 'Compañero primigenio (Explorador: Señor de las bestias)');
if (compartir && compartir.d.includes('BESTIA DE LOS MARES')) {
  compartir.d = '<p>Cuando lances un conjuro que te haga objetivo, puedes hacer que también afecte a tu bestia primigenia si se encuentra a 9 m o menos de ti.</p>';
  n++;
}
if (companero && !companero.d.includes('<h4>Bestia de tierra firme</h4>')) { companero.d += BESTIAS; n++; }

writeFileSync(ruta, JSON.stringify(m));
console.log(n, 'correcciones');
