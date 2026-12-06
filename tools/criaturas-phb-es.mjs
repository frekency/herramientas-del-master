// Traduce al español las 15 criaturas del apéndice B del Manual del Jugador 2024 (conjuros de invocar, objeto animado…) que el módulo
// tenía en inglés (datos de 5etools). Las cifras no se tocan; solo textos, idiomas, resistencias e inmunidades.
// Uso: node tools/criaturas-phb-es.mjs [modulo.json]
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = process.argv[2] || new URL('../datos/privado/libros/manual-del-jugador-2024.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const mod = JSON.parse(readFileSync(ruta, 'utf8'));
const CUERPO = 'Tirada de ataque cuerpo a cuerpo: bonificador igual al modificador de ataque de tu conjuro, alcance ';
const DIST = 'Tirada de ataque a distancia: bonificador igual al modificador de ataque de tu conjuro, alcance ';
const NIV = 'el nivel del conjuro';
const MULTI = (x, n = 'ataques') => `${x} realiza una cantidad de ${n} igual a la mitad del nivel del conjuro (redondeando hacia abajo).`;
const ES = {
  'Beast of the Land': {
    la: 'entiende los idiomas que tú conozcas',
    t: [['Vínculo primigenio', 'Suma tu bonificador por competencia a cualquier prueba de característica o tirada de salvación que realice la bestia.']],
    a: [['Golpe de la bestia', `${CUERPO}1,5 m. Acierto: 1d8 + 2 más tu modificador por Sabiduría de daño contundente, perforante o cortante (a tu elección cuando invoques a la bestia). Si la bestia se ha movido al menos 6 m en línea recta hacia el objetivo antes del impacto, este sufre 1d6 de daño adicional del mismo tipo y, si es de tamaño Grande o menor, tiene el estado de derribado.`]],
  },
  'Beast of the Sea': {
    la: 'entiende los idiomas que tú conozcas',
    t: [['Anfibio', 'La bestia puede respirar tanto dentro como fuera del agua.'], ['Vínculo primigenio', 'Suma tu bonificador por competencia a cualquier prueba de característica o tirada de salvación que realice la bestia.']],
    a: [['Golpe de la bestia', `${CUERPO}1,5 m. Acierto: 1d6 + 2 más tu modificador por Sabiduría de daño contundente o perforante (a tu elección cuando invoques a la bestia), y el objetivo tiene el estado de agarrado (CD de escapatoria igual a tu CD de salvación de conjuros).`]],
  },
  'Beast of the Sky': {
    la: 'entiende los idiomas que tú conozcas',
    t: [['Pasada rasante', 'La bestia no provoca ataques de oportunidad cuando sale volando del alcance de un enemigo.'], ['Vínculo primigenio', 'Suma tu bonificador por competencia a cualquier prueba de característica o tirada de salvación que realice la bestia.']],
    a: [['Golpe de la bestia', `${CUERPO}1,5 m. Acierto: 1d4 + 3 más tu modificador por Sabiduría de daño cortante.`]],
  },
  'Animated Object': {
    la: 'entiende los idiomas que tú conozcas',
    a: [['Golpetazo', `${CUERPO}1,5 m. Acierto: daño de fuerza igual a (nivel del conjuro − 4)d4 + 3 (Diminuto o Pequeño), (nivel del conjuro − 3)d6 + 3 + tu modificador de aptitud mágica (Grande) o (nivel del conjuro − 3)d12 + 3 + tu modificador de aptitud mágica (Enorme).`]],
  },
  'Otherworldly Steed': {
    la: 'telepatía 1,5 km (solo funciona contigo)',
    t: [['Vínculo vital', 'Cuando recuperas puntos de golpe con un conjuro de nivel 1 o superior, la montura recupera la misma cantidad si está a 1,5 m o menos de ti.']],
    a: [['Golpetazo de otro mundo', `${CUERPO}1,5 m. Acierto: 1d8 + el nivel del conjuro de daño radiante (celestial), psíquico (feérico) o necrótico (infernal).`]],
    b: [['Mirada atroz (solo infernal; se recupera tras un descanso largo)', 'Tirada de salvación de Sabiduría: CD igual a tu CD de salvación de conjuros, una criatura que la montura pueda ver a 18 m o menos. Fallo: el objetivo tiene el estado de asustado hasta el final de tu siguiente turno.'],
      ['Paso feérico (solo feérico; se recupera tras un descanso largo)', 'La montura se teletransporta, junto con su jinete, a un espacio desocupado de tu elección situado a 18 m o menos de ella.'],
      ['Toque curativo (solo celestial; se recupera tras un descanso largo)', 'Una criatura a 1,5 m o menos de la montura recupera una cantidad de puntos de golpe igual a 2d8 + el nivel del conjuro.']],
  },
  'Giant Insect': {
    la: 'entiende los idiomas que tú conozcas',
    t: [['Trepar como una araña', 'El insecto puede trepar por superficies difíciles, incluso por el techo, sin necesidad de realizar una prueba de característica.']],
    a: [['Ataque múltiple', MULTI('El insecto', 'ataques')],
      ['Pinchazo venenoso', `${CUERPO}3 m. Acierto: 1d6 + 3 + el nivel del conjuro de daño perforante, más 1d4 de daño de veneno.`],
      ['Proyectil de telaraña (solo araña)', `${DIST}18 m. Acierto: 1d10 + 3 + el nivel del conjuro de daño contundente, y la velocidad del objetivo se reduce a 0 hasta el comienzo del siguiente turno del insecto.`]],
    b: [['Vómito venenoso (solo ciempiés)', 'Tirada de salvación de Constitución: tu CD de salvación de conjuros, una criatura que el insecto pueda ver a 3 m o menos. Fallo: el objetivo tiene el estado de envenenado hasta el comienzo del siguiente turno del insecto.']],
  },
  'Aberrant Spirit': {
    la: 'habla en profundo, entiende los idiomas que tú conozcas', im: 'psíquico',
    t: [['Regeneración (solo slaad)', 'El espíritu recupera 5 puntos de golpe al comienzo de su turno si tiene al menos 1 punto de golpe.'],
      ['Aura susurrante (solo azotamentes)', 'Al comienzo de cada uno de los turnos del espíritu, este emite energía psiónica si no tiene el estado de incapacitado. Tirada de salvación de Sabiduría: CD igual a tu CD de salvación de conjuros, cada criatura (salvo tú) a 1,5 m o menos del espíritu. Fallo: 2d6 de daño psíquico.']],
    a: [['Ataque múltiple', MULTI('El espíritu')],
      ['Garra (solo slaad)', `${CUERPO}1,5 m. Acierto: 1d10 + 3 + el nivel del conjuro de daño cortante, y el objetivo no puede recuperar puntos de golpe hasta el comienzo del siguiente turno del espíritu.`],
      ['Rayo ocular (solo beholderkin)', `${DIST}45 m. Acierto: 1d8 + 3 + el nivel del conjuro de daño psíquico.`],
      ['Golpetazo psíquico (solo azotamentes)', `${CUERPO}1,5 m. Acierto: 1d8 + 3 + el nivel del conjuro de daño psíquico.`]],
  },
  'Bestial Spirit': {
    la: 'entiende los idiomas que tú conozcas',
    t: [['Pasada rasante (solo aire)', 'El espíritu no provoca ataques de oportunidad cuando sale volando del alcance de un enemigo.'],
      ['Atacar en manada (solo tierra y agua)', 'El espíritu tiene ventaja en las tiradas de ataque contra una criatura si al menos uno de sus aliados está a 1,5 m o menos de ella y no tiene el estado de incapacitado.'],
      ['Respiración acuática (solo agua)', 'El espíritu solo puede respirar bajo el agua.']],
    a: [['Ataque múltiple', 'El espíritu realiza una cantidad de ataques de Desgarrar igual a la mitad del nivel del conjuro (redondeando hacia abajo).'],
      ['Desgarrar', `${CUERPO}1,5 m. Acierto: 1d8 + 4 + el nivel del conjuro de daño perforante.`]],
  },
  'Celestial Spirit': {
    la: 'celestial, entiende los idiomas que tú conozcas', re: 'radiante', im: 'hechizado, asustado',
    a: [['Ataque múltiple', MULTI('El espíritu')],
      ['Arco radiante (solo vengador)', `${DIST}180 m. Acierto: 2d6 + 2 + el nivel del conjuro de daño radiante.`],
      ['Maza radiante (solo defensor)', `${CUERPO}1,5 m. Acierto: 1d10 + 3 + el nivel del conjuro de daño radiante, y el espíritu puede elegirse a sí mismo o a otra criatura que pueda ver a 3 m o menos del objetivo. La criatura elegida gana 1d10 puntos de golpe temporales.`],
      ['Toque curativo', 'El espíritu toca a otra criatura. El objetivo recupera una cantidad de puntos de golpe igual a 2d8 + el nivel del conjuro.', '1/día']],
  },
  'Construct Spirit': {
    la: 'entiende los idiomas que tú conozcas', re: 'veneno', im: 'hechizado, agotamiento, asustado, paralizado, envenenado',
    t: [['Cuerpo candente (solo metal)', 'Una criatura que acierte al espíritu con un ataque cuerpo a cuerpo o que comience su turno agarrada por el espíritu sufre 1d10 de daño de fuego.'],
      ['Letargo pétreo (solo piedra)', 'Cuando una criatura comienza su turno a 3 m o menos del espíritu, este puede designarla con energía mágica si la ve. Tirada de salvación de Sabiduría: CD igual a tu CD de salvación de conjuros, el objetivo. Fallo: hasta el comienzo de su siguiente turno, el objetivo no puede realizar ataques de oportunidad y su velocidad se reduce a la mitad.']],
    a: [['Ataque múltiple', 'El espíritu realiza una cantidad de ataques de Golpetazo igual a la mitad del nivel del conjuro (redondeando hacia abajo).'],
      ['Golpetazo', `${CUERPO}1,5 m. Acierto: 1d8 + 4 + el nivel del conjuro de daño contundente.`]],
    r: [['Azote frenético (solo arcilla)', 'Desencadenante: el espíritu recibe daño de una criatura. Respuesta: el espíritu realiza un ataque de Golpetazo contra esa criatura, si es posible, o se mueve hasta la mitad de su velocidad hacia ella sin provocar ataques de oportunidad.']],
  },
  'Draconic Spirit': {
    la: 'dracónico, entiende los idiomas que tú conozcas', re: 'ácido, frío, fuego, relámpago, veneno', im: 'hechizado, asustado, envenenado',
    t: [['Resistencias compartidas', 'Cuando invocas al espíritu, elige una de sus resistencias. Tienes resistencia a ese tipo de daño hasta que el conjuro termine.']],
    a: [['Ataque múltiple', 'El espíritu realiza una cantidad de ataques de Desgarrar igual a la mitad del nivel del conjuro (redondeando hacia abajo) y usa Aliento de dragón.'],
      ['Desgarrar', `${CUERPO}3 m. Acierto: 1d6 + 4 + el nivel del conjuro de daño perforante.`],
      ['Aliento de dragón', 'Tirada de salvación de Destreza: CD igual a tu CD de salvación de conjuros, cada criatura en un cono de 9 m. Fallo: 2d6 de daño de un tipo al que este espíritu tenga resistencia (a tu elección cuando lances el conjuro). Éxito: la mitad del daño.']],
  },
  'Elemental Spirit': {
    la: 'primigenio, entiende los idiomas que tú conozcas', re: 'relámpago, trueno, perforante, cortante, ácido', im: 'veneno, fuego; agotamiento, paralizado, petrificado, envenenado',
    t: [['Forma amorfa (solo aire, fuego y agua)', 'El espíritu puede moverse por un espacio de apenas 2,5 cm de ancho sin que cuente como terreno difícil.']],
    a: [['Ataque múltiple', 'El espíritu realiza una cantidad de ataques de Golpetazo igual a la mitad del nivel del conjuro (redondeando hacia abajo).'],
      ['Golpetazo', `${CUERPO}1,5 m. Acierto: 1d10 + 4 + el nivel del conjuro de daño contundente (solo tierra), de frío (solo agua), de relámpago (solo aire) o de fuego (solo fuego).`]],
  },
  'Fey Spirit': {
    la: 'silvano, entiende los idiomas que tú conozcas', im: 'hechizado',
    a: [['Ataque múltiple', 'El espíritu realiza una cantidad de ataques de Espada feérica igual a la mitad del nivel del conjuro (redondeando hacia abajo).'],
      ['Espada feérica', `${CUERPO}1,5 m. Acierto: 2d6 + 3 + el nivel del conjuro de daño de fuerza.`]],
    b: [['Paso feérico', 'El espíritu se teletransporta mágicamente hasta 9 m a un espacio desocupado que pueda ver. Después se produce uno de los siguientes efectos, según el humor elegido por el espíritu:\n- Furioso. El espíritu tiene ventaja en la siguiente tirada de ataque que haga antes del final de este turno.\n- Alegre. Tirada de salvación de Sabiduría: CD igual a tu CD de salvación de conjuros, una criatura que el espíritu pueda ver a 3 m o menos de sí mismo. Fallo: el objetivo queda hechizado por ti y por el espíritu durante 1 minuto o hasta que sufra algún daño.\n- Travieso. El espíritu llena un cubo de 3 m a 1,5 m o menos de él con oscuridad mágica, que dura hasta el final de su siguiente turno.']],
  },
  'Fiendish Spirit': {
    la: 'abisal, infernal, telepatía 18 m', re: 'fuego', im: 'veneno; envenenado',
    t: [['Últimos estertores (solo demonio)', 'Cuando el espíritu muere o el conjuro termina, el espíritu explota. Tirada de salvación de Destreza: CD igual a tu CD de salvación de conjuros, cada criatura en una emanación de 3 m que parta del espíritu. Fallo: 2d10 más el nivel del conjuro de daño de fuego. Éxito: la mitad del daño.'],
      ['Visión diabólica (solo diablo)', 'La oscuridad mágica no impide la visión en la oscuridad del espíritu.'],
      ['Resistencia mágica', 'El espíritu tiene ventaja en las tiradas de salvación contra conjuros y otros efectos mágicos.']],
    a: [['Ataque múltiple', MULTI('El espíritu')],
      ['Mordisco (solo demonio)', `${CUERPO}1,5 m. Acierto: 1d12 + 3 + el nivel del conjuro de daño necrótico.`],
      ['Garras (solo yugoloth)', `${CUERPO}1,5 m. Acierto: 1d8 + 3 + el nivel del conjuro de daño cortante. Inmediatamente después de que el ataque acierte o falle, el espíritu puede teletransportarse hasta 9 m a un espacio desocupado que pueda ver.`],
      ['Golpe ígneo (solo diablo)', 'Tirada de ataque cuerpo a cuerpo o a distancia: bonificador igual al modificador de ataque de tu conjuro, alcance 1,5 m o 45 m. Acierto: 2d6 + 3 + el nivel del conjuro de daño de fuego.']],
  },
  'Undead Spirit': {
    la: 'entiende los idiomas que tú conozcas', im: 'necrótico, veneno; agotamiento, asustado, paralizado, envenenado',
    t: [['Aura pútrida (solo pútrido)', 'Tirada de salvación de Constitución: CD igual a tu CD de salvación de conjuros, cualquier criatura (salvo tú) que comience su turno en una emanación de 1,5 m que parta del espíritu. Fallo: la criatura tiene el estado de envenenado hasta el comienzo de su siguiente turno.'],
      ['Paso incorpóreo (solo fantasmal)', 'El espíritu puede moverse a través de otras criaturas y objetos como si fueran terreno difícil. Si termina su turno dentro de un objeto, es expulsado al espacio desocupado más cercano y sufre 1d10 de daño de fuerza por cada 1,5 m recorridos.']],
    a: [['Ataque múltiple', MULTI('El espíritu')],
      ['Toque mortal (solo fantasmal)', `${CUERPO}1,5 m. Acierto: 1d8 + 3 + el nivel del conjuro de daño necrótico, y el objetivo tiene el estado de asustado hasta el final de su siguiente turno.`],
      ['Rayo sepulcral (solo esquelético)', `${DIST}45 m. Acierto: 2d4 + 3 + el nivel del conjuro de daño necrótico.`],
      ['Garra putrefacta (solo pútrido)', `${CUERPO}1,5 m. Acierto: 1d6 + 3 + el nivel del conjuro de daño cortante. Si el objetivo tiene el estado de envenenado, tiene el estado de paralizado hasta el final de su siguiente turno.`]],
  },
};
let n = 0;
for (const c of mod.criaturas) {
  const t = ES[c.en]; if (!t) { console.log('sin traducción:', c.n); continue; }
  for (const k of ['la', 're', 'im']) if (t[k] != null) c[k] = t[k];
  for (const k of ['t', 'a', 'b', 'r']) if (t[k]) c[k] = t[k];
  if (c.re && /[a-z]/.test(c.re) && /\n/.test(c.re)) c.re = c.re.replace(/\n/g, ' ');
  delete c.pend;
  c.dudas = ['Estas invocaciones no existen en ningún texto en español disponible: redactadas con la terminología del bestiario a partir del inglés de 5etools (XPHB). Compáralas con el libro.'];
  n++;
}
writeFileSync(ruta, JSON.stringify(mod));
console.log(n, 'criaturas traducidas');
