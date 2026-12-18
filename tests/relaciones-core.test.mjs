// Relaciones entre notas (js/notas/relaciones-core.js): qué menciona a qué, con [[corchetes]], por nombre a secas, por campos y a mano; los [[enlaces]]
// sin destino quedan pendientes de crear; el jugador no ve lo del máster; los datos salen del grafo para dibujarlo. Puro: sin DOM.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const BLOQUE=PAGE.match(/<script id="relaciones-core">([\s\S]*?)<\/script>/);
assert.ok(BLOQUE,'falta <script id="relaciones-core"> en index.html');
const window={};new Function('window',BLOQUE[1])(window);
const R=window.Relaciones;

const nota=(id,tipo,nombre,extra={})=>({key:'nota:'+id,ambito:'nota',tipo,nombre,vis:'dm',textos:[],...extra});
const pj=(id,nombre,extra={})=>({key:'pj:'+id,ambito:'pj',tipo:'pj',nombre,vis:'jugadores',textos:[],...extra});
const comp=(ty,nombre,extra={})=>({key:ty+':'+nombre.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\W+/g,'-'),ambito:'comp',tipo:ty,nombre,vis:'jugadores',textos:[],...extra});
const keys=l=>l.map(x=>x.key).sort();

test('[[corchete]] y nombre a secas relacionan con el mismo personaje; sin tildes ni mayúsculas',()=>{
  const G=R.construir([pj(1,'Rhiavel'),nota('a','sesion','Sesión 1',{textos:['Llegó [[Rhiavel]] a la taberna.']}),nota('b','sesion','Sesión 2',{textos:['rhiavel se marchó']}),nota('c','sesion','Sesión 3',{textos:['Hablaron de otra cosa']})]);
  assert.deepEqual(keys(G.entrantes('pj:1')),['nota:a','nota:b']);
  assert.deepEqual(G.salientes('nota:a')[0].vias,['corchete']);
  assert.deepEqual(G.salientes('nota:b')[0].vias,['nombre']);
  assert.deepEqual(G.relacionadas('nota:c'),[]);
  const t=R.construir([pj(2,'Élowen'),nota('d','sesion','S',{textos:['saludó a ELOWEN']})]);
  assert.deepEqual(keys(t.entrantes('pj:2')),['nota:d'],'sin tildes ni mayúsculas');
});

test('«Rhiavel» y «Euterpe» a secas: personaje y PNJ; [[Nombre|texto]] usa solo el nombre',()=>{
  const G=R.construir([pj(1,'Rhiavel'),nota('e','npc','Euterpe'),nota('s','sesion','Sesión',{textos:['Rhiavel conoció a Euterpe. [[Euterpe|la bardo]] cantó.']})]);
  assert.deepEqual(keys(G.salientes('nota:s')),['nota:e','pj:1']);
  assert.deepEqual(G.salientes('nota:s').find(x=>x.key==='nota:e').vias.sort(),['corchete','nombre']);
});

test('enlaces sin destino: quedan pendientes de crear y se resuelven al existir la nota',()=>{
  const base=[nota('s','sesion','Sesión',{textos:['Fueron al [[Faro Viejo]] y vieron [[Faro Viejo]] otra vez. También [[Dama Gris]].']}),nota('t','sesion','Otra',{textos:['De nuevo el [[faro viejo]]']})];
  const G=R.construir(base);
  assert.deepEqual(G.pendientes().map(p=>p.nombre),['Dama Gris','Faro Viejo']);
  assert.deepEqual(G.pendientes().find(p=>/Faro/.test(p.nombre)).desde.sort(),['nota:s','nota:t'],'varias notas piden el mismo');
  assert.deepEqual(G.pendientes('nota:t').map(p=>p.nombre),['Faro Viejo'],'se guarda como se escribió la primera vez');
  const H=R.construir([...base,nota('f','lugar','Faro Viejo')]);
  assert.deepEqual(H.pendientes().map(p=>p.nombre),['Dama Gris']);
  assert.deepEqual(keys(H.entrantes('nota:f')),['nota:s','nota:t']);
});

test('menciones a secas: el nombre más largo gana, palabras enteras y sin enlazarse a sí mismo',()=>{
  const G=R.construir([nota('1','lugar','Faro'),nota('2','lugar','Faro Viejo'),nota('s','sesion','S',{textos:['Subieron al Faro Viejo.']}),
    nota('3','npc','Orla',{textos:['Orla vive en Orlando y odia a Orla.']}),nota('4','npc','Orlando')]);
  assert.deepEqual(keys(G.salientes('nota:s')),['nota:2'],'«Faro Viejo» gana a «Faro»');
  assert.deepEqual(keys(G.salientes('nota:3')),['nota:4'],'«Orlando» no es «Orla» y nadie se enlaza a sí mismo');
});

test('política de nombres: personajes y notas de 3+ letras sí; sesiones, diario y notas solo a mano; compendio solo varias palabras',()=>{
  const G=R.construir([pj(1,'Al'),nota('1','npc','Ana'),nota('2','sesion','Mercado'),nota('3','nota','Fuego'),
    comp('conjuros','Luz'),comp('conjuros','Bola de fuego'),comp('criaturas','Dragón rojo adulto'),
    nota('s','sesion','S',{textos:['Al llegó con Ana al Mercado; hubo Fuego y Luz. Lanzó bola de fuego contra el dragon rojo adulto.']})]);
  assert.deepEqual(keys(G.salientes('nota:s')),['conjuros:bola-de-fuego','criaturas:dragon-rojo-adulto','nota:1']);
  const H=R.construir([comp('conjuros','Luz'),nota('2','sesion','Mercado'),nota('s','sesion','S',{textos:['[[Luz]] y [[Mercado]]']})]);
  assert.deepEqual(keys(H.salientes('nota:s')),['conjuros:luz','nota:2'],'a mano sí se enlaza lo que a secas no');
});

test('un [[enlace]] gana el nombre de nota antes que el personaje y el compendio',()=>{
  const G=R.construir([comp('conjuros','Orlan el Sabio'),pj(1,'Orlan el Sabio'),nota('1','npc','Orlan el Sabio'),nota('s','sesion','S',{textos:['[[Orlan el Sabio]]']})]);
  assert.deepEqual(keys(G.salientes('nota:s')),['nota:1']);
});

test('campos que guardan un nombre (lugar, dueño…) relacionan por su valor exacto',()=>{
  const G=R.construir([nota('l','lugar','Mercado'),nota('n','npc','Marta',{refs:['mercado','otro sitio']})]);
  assert.deepEqual(G.salientes('nota:n').map(x=>[x.key,x.vias]),[['nota:l',['campo']]]);
  assert.deepEqual(keys(G.entrantes('nota:l')),['nota:n']);
});

test('relaciones a mano (tablero, propiedades) y sentido: sale, entra o ambos',()=>{
  const G=R.construir([nota('a','npc','Ana'),nota('b','lugar','Bosque'),nota('c','mision','Misión uno',{textos:['Ir a ver a Ana']})],{manuales:[['nota:a','nota:b'],['nota:a','nota:zzz'],{de:'nota:b',a:'nota:c',tipo:'sitio'}]});
  const ra=G.relacionadas('nota:a').map(x=>[x.key,x.sentido]);
  assert.deepEqual(ra,[['nota:b','sale'],['nota:c','entra']]);
  assert.equal(G.relacionadas('nota:b').find(x=>x.key==='nota:c').tipo,'sitio');
  const H=R.construir([nota('a','npc','Ana',{textos:['[[Bosque]]']}),nota('b','lugar','Bosque',{textos:['[[Ana]]']})]);
  assert.equal(H.relacionadas('nota:a')[0].sentido,'ambos');
});

test('el jugador no ve nodos del máster: ni como origen ni como destino ni como pendiente',()=>{
  const nodos=[pj(1,'Rhiavel'),nota('x','npc','Villano',{vis:'dm',textos:['Odia a Rhiavel y a [[Secreto]]']}),nota('p','npc','Posadera',{vis:'jugadores',textos:['Conoce a Rhiavel y al Villano.']})];
  const dm=R.construir(nodos),j=R.construir(nodos,{rol:'jugador'});
  assert.deepEqual(keys(dm.entrantes('pj:1')),['nota:p','nota:x']);
  assert.deepEqual(keys(j.entrantes('pj:1')),['nota:p']);
  assert.deepEqual(j.salientes('nota:p').map(x=>x.key),['pj:1'],'el Villano no existe para el jugador');
  assert.equal(j.nodo('nota:x'),null);
  assert.deepEqual(j.pendientes(),[]);
  assert.ok(dm.pendientes().some(p=>p.nombre==='Secreto'));
});

test('desdeNotas: el máster aporta todo lo escrito; el jugador solo lo público y de lo visible',()=>{
  const items=[
    {id:'1',tipo:'npc',nombre:'Elda',visibilidad:'jugadores',texto:'Dueña de la [[Posada]]',campos:{publico:'Sirve cerveza en el Mercado',secreto:'Espía de Orlan',lugar:'Posada'}},
    {id:'2',tipo:'lugar',nombre:'Posada',visibilidad:'dm',texto:'',campos:{}},
    {id:'3',tipo:'lugar',nombre:'Mercado',visibilidad:'jugadores',texto:'',campos:{}},
    {id:'4',tipo:'sesion',nombre:'Sesión uno',visibilidad:'dm',texto:'',campos:{escenas:[{t:'Llegada',d:'Se ve a Elda',lugar:'Mercado',pnj:'Elda'}]}}];
  const dm=R.construir(R.desdeNotas(items)),j=R.construir(R.desdeNotas(items,{rol:'jugador'}),{rol:'jugador'});
  assert.deepEqual(keys(dm.salientes('nota:1')),['nota:2','nota:3'],'el máster: [[Posada]] y el campo lugar (mismo destino) y el «Mercado» de su texto público');
  assert.deepEqual(keys(dm.salientes('nota:4')),['nota:1','nota:3']);
  assert.deepEqual(keys(j.salientes('nota:1')),['nota:3'],'el jugador: solo «Mercado» del texto público');
  assert.equal(j.nodo('nota:4'),null);
});

test('desdePersonajes y desdeCompendio: llaves y alias',()=>{
  const nodos=[...R.desdePersonajes([{id:'p9',nombre:'Rhiavel'},{id:'x'}]),...R.desdeCompendio([{ruta:'conjuros:bola-de-fuego',ty:'conjuros',n:'Bola de fuego',en:'Fireball'},{ty:'x',n:'sin ruta'}])];
  assert.deepEqual(nodos.map(n=>n.key),['pj:p9','conjuros:bola-de-fuego']);
  const G=R.construir([...nodos,nota('s','sesion','S',{textos:['Lanzó [[Fireball]] y Bola de Fuego']})]);
  assert.deepEqual(keys(G.salientes('nota:s')),['conjuros:bola-de-fuego']);
});

test('grafo: solo nodos con relaciones (o todos), con su ámbito y tipo',()=>{
  const G=R.construir([nota('a','npc','Ana',{textos:['Vive en Bosque']}),nota('b','lugar','Bosque'),nota('c','lugar','Aislado')]);
  const g=G.grafo();
  assert.deepEqual(g.nodos.map(n=>n.key).sort(),['nota:a','nota:b']);
  assert.deepEqual(g.aristas,[{de:'nota:a',a:'nota:b',vias:['nombre'],tipos:[]}]);
  assert.equal(G.grafo({todos:true}).nodos.length,3);
});

test('mencionesEn: lo que un texto nombra, con la vía; entradas raras no rompen',()=>{
  const G=R.construir([pj(1,'Rhiavel'),nota('e','npc','Euterpe')]);
  assert.deepEqual(G.mencionesEn('Rhiavel y [[Euterpe]] y [[Nadie]]'),[{key:'nota:e',nombre:'Euterpe',via:'corchete'},{key:'pj:1',nombre:'Rhiavel',via:'nombre'}]);
  const V=R.construir(null);assert.deepEqual(V.relacionadas('nada'),[]);
  const W=R.construir([null,{},{key:'nota:z',nombre:'Zeta',textos:[1,null,'[[']}]);assert.equal(W.nodo('nota:z').nombre,'Zeta');
});

test('candidatos: nombres propios del texto que aún no son nota, sin abrir frase ni [[enlaces]]',()=>{
  const t='Llegaron a Puerto de la Luna. Euterpe habló con Faro Viejo y la Torre de Marfil; luego Mara se fue. Mara volvió. Hoy es Lunes. Mira [[Dama Gris]] y a Aldric.';
  const nombres=R.candidatos([t],n=>n==='Aldric').map(c=>c.nombre);
  assert.deepEqual(nombres,['Mara','Faro Viejo','Puerto de la Luna','Torre de Marfil']);
  assert.ok(!R.candidatos([t],()=>false,{ignorar:['Mara']}).some(c=>c.nombre==='Mara'),'lo ignorado no se propone');
});
