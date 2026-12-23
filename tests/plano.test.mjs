// El plano de un mapa táctico (js/combate/plano-core.js): paredes, puertas, ventanas, luces y objetos; qué dejan ver y cruzar, y qué parte llega a los jugadores. Lógica pura, sin navegador.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read} from './lib.mjs';

const W={};
new Function('window',read('js/combate/plano-core.js'))(W);globalThis.Plano=W.Plano;   // en la página, los núcleos se ven entre sí por window
new Function('window',read('js/combate/niebla-core.js'))(W);globalThis.Niebla=W.Niebla;
new Function('window',read('js/combate/mapas-tacticos-core.js'))(W);
new Function('window',read('js/notas/notas-core.js'))(W);
const P=W.Plano,M=W.MapasTacticos,N=W.Niebla;
// dos salas de 5 × 5 pegadas y, en la pared de en medio, a la altura de la fila 2, un hueco del tipo que toque
const casa=(e=0,tipo='p')=>P.pon(P.habitacion(P.habitacion(P.vacio(),0,0,5,5),5,0,5,5),[tipo,5,2,5,3,e]);
const en=(x,y)=>y*10+x,niv=p=>P.niveles(p,10,5),puerta=p=>p.m.findIndex(s=>s[0]!=='m');
const ve=(p,o={},n=niv(p))=>P.vista(p,10,5,{x:2,y:2,...o},n),va=(p,o={})=>P.distancias(p,10,5,{x:2,y:2,...o}).d;

test('puertas, puertas secretas y ventanas: qué dejan ver y qué dejan cruzar',()=>{
  for(const [tipo,e,cruza,mira] of [['p',0,0,0],['p',1,1,1],['p',2,0,0],['s',0,0,0],['s',1,1,1],['v',0,0,1],['v',1,1,1],['v',2,0,0]]){
    const p=casa(e,tipo);
    assert.equal(!!ve(p)[en(7,2)],!!mira,`${tipo}${e}: ver`);assert.equal(va(p)[en(7,2)]>=0,!!cruza,`${tipo}${e}: cruzar`);}
});
test('el camino rodea por la puerta, no corta esquinas y una criatura grande no cabe por un hueco de una casilla',()=>{
  const c=P.camino(P.distancias(casa(1),10,5,{x:0,y:0}),10,7,0);
  assert.ok(c.some(q=>q.x===5&&q.y===2),'pasa por la puerta');assert.equal(c.length,7);
  assert.equal(P.camino(P.distancias(casa(0),10,5,{x:0,y:0}),10,7,0),null);
  const esquina=P.pon(P.pon(P.vacio(),['m',1,0,1,1]),['m',0,1,1,1]);
  assert.equal(P.distancias(esquina,3,3,{x:0,y:0}).d[4],-1);
  assert.equal(va(casa(1),{x:1,y:1,tam:2})[en(6,1)],-1);
});
test('la luz: a oscuras no se ve sin visión en la oscuridad, la antorcha alumbra y las paredes la paran',()=>{
  const oscura={...casa(1),amb:0};
  assert.equal(ve(oscura)[en(3,2)],0);assert.ok(ve(oscura,{osc:12})[en(3,2)]);assert.equal(ve(oscura,{osc:2})[en(9,2)],0,'más allá de su alcance');
  assert.equal(ve({...casa(0),amb:0},{osc:12})[en(7,2)],0,'la visión en la oscuridad no atraviesa puertas');
  const con=e=>P.ponLuz({...casa(e),amb:0},{x:2.5,y:2.5,k:'antorcha'});
  assert.equal(niv(con(0))[en(2,2)],2);assert.equal(niv(con(0))[en(7,2)],0);assert.ok(niv(con(1))[en(7,2)]>0,'con la puerta abierta, pasa');
  assert.equal(niv(P.cambiaLuz(con(0),0,{off:true}))[en(2,2)],0,'apagada');
});
test('cada habitación puede tener su luz',()=>{
  const p=P.cambiaZona(casa(1),0,{luz:0,n:'Cripta'}),n=niv(p);
  assert.equal(p.z[0].n,'Cripta');assert.deepEqual([n[en(0,0)],n[en(7,0)]],[0,2]);
});
test('objetos: los macizos tapan la vista y el paso; se ponen y se quitan, y los desconocidos no entran',()=>{
  const c=P.ponCosa(P.vacio(),{k:'columna',x:4.5,y:2.5,t:1}),m=P.ponCosa(P.vacio(),{k:'mesa',x:4.5,y:2.5,t:1});
  assert.equal(va(c)[en(4,2)],-1);assert.equal(ve(c)[en(7,2)],0);assert.ok(va(m)[en(4,2)]>0,'una mesa no corta el paso');
  assert.equal(P.cosaEn(c,4.5,2.5),0);assert.equal(P.quitaCosa(c,0).e,undefined);
  assert.equal(P.ponCosa(P.vacio(),{k:'dragon',x:1,y:1}).e,undefined);
});
test('a los jugadores no les llega una puerta secreta cerrada, una trampa del máster ni lo que tapa la niebla',()=>{
  const f=(p,v)=>P.publico(p,v).map(s=>s[0]);
  assert.ok(!f(casa(0,'s')).some(t=>t!=='m'),'cerrada es una pared más');assert.ok(f(casa(1,'s')).includes('p'),'abierta, una puerta');
  assert.ok(!f(casa(0),x=>x>7).includes('p'));assert.ok(f(casa(0),x=>x<5).includes('p'));
  const c=P.ponCosa(P.ponCosa(P.vacio(),{k:'mesa',x:3,y:3,t:2}),{k:'trampa',x:1.5,y:1.5,oc:true});
  assert.match(P.svgCosas(c,{todos:true}),/translate\(1\.5 1\.5\)/);assert.doesNotMatch(P.svgCosas(c),/translate\(1\.5 1\.5\)/);assert.match(P.svgCosas(c),/translate\(3 3\)/);
});
test('el plano se sanea, y sanearlo otra vez no lo cambia',()=>{
  assert.equal(P.norm(null),null);
  const p=P.norm({m:[['m',0,0,3,0],['x',0,0,1,0],['m',1,1,1,1],['p',0,0,1,0,9],'no'],z:[{x:1,y:1,w:2,h:2,n:'a\u0000b',luz:7}],l:[{x:1,y:1,k:'sol'},{x:1,y:1,k:'antorcha'}],amb:8});
  assert.deepEqual(p,{m:[['m',0,0,3,0],['p',0,0,1,0,2]],z:[{n:'a b',x:1,y:1,w:2,h:2,luz:''}],l:[{x:1,y:1,k:'antorcha'}],amb:2});
  assert.deepEqual(P.norm(p),p);
});
test('borrar quita una casilla de pared; al cambiar la cuadrícula, las paredes siguen sobre el dibujo',()=>{
  assert.deepEqual(P.borraEn(P.pon(P.vacio(),['m',0,0,6,0]),2.5,0).m,[['m',0,0,2,0],['m',3,0,6,0]]);
  const a={casilla:50,offx:0,offy:0},b={casilla:25,offx:25,offy:0},p=P.reescala(casa(0),a,b);
  assert.deepEqual(p.m[0],['m',-1,0,-1,10]);assert.deepEqual(P.reescala(p,b,a).m,casa(0).m);
});
test('corregir un mapa en juego respeta las puertas abiertas en la partida, salvo que se cambien a propósito',()=>{
  const antes=casa(0),vivo=casa(1),e=p=>p.m[puerta(p)][5];
  assert.equal(e(P.fusiona(P.pon(antes,['m',2,1,3,1]),vivo,antes)),1);
  assert.equal(e(P.fusiona(P.cambia(antes,puerta(antes),{e:2}),vivo,antes)),2);
});
test('en el mapa táctico: la niebla se abre con lo que ven y una criatura tras una puerta cerrada está tapada',()=>{
  const s={factions:[{id:'p',pc:true},{id:'e'}],creatures:[{id:'pj',factionId:'p',init:3},{id:'orco',factionId:'e',init:18}],order:['orco','pj']};
  M.norm(s);M.ponerMapa(s,'m1',{cols:10,filas:5,plano:casa(0),niebla:{...N.nueva(10,5),r:200}});M.colocar(s,'m1','pj',2,2,1);M.colocar(s,'m1','orco',7,2,1);
  const orco=s.creatures.find(c=>c.id==='orco');
  assert.equal(N.descubiertas(s.mapa.niebla),25,'solo su sala');assert.ok(M.tapada(s,s,orco,1));
  M.cambiaPlano(s,'m1',p=>P.cambia(p,puerta(p),{e:1}));
  assert.ok(N.descubiertas(s.mapa.niebla)>25);assert.ok(!M.tapada(s,s,orco,1),'al abrir la puerta se le ve');
  M.cambiaPlano(s,'m1',p=>P.cambia(p,puerta(p),{e:0}));
  assert.ok(M.tapada(s,s,orco,1),'al cerrarla, aunque la casilla ya esté explorada');
});
test('las notas guardan el plano en lugares y documentos, y en ninguna más',()=>{
  const c=(tipo,campos)=>W.Notas.norm({id:'a',tipo,nombre:'A',campos}).campos,cuad={w:100,h:100,casilla:10,offx:0,offy:0,cuad:true};
  assert.deepEqual(c('lugar',{plano:casa(0)}).plano,P.norm(casa(0)));
  assert.equal('plano' in c('lugar',{plano:{m:'x'}}),false,'un plano vacío no se guarda');assert.equal('plano' in c('npc',{plano:casa(0)}),false);
  const h=c('handout',{doc:'Mapa',plano:casa(0),cuadricula:cuad});assert.deepEqual(h.cuadricula,cuad);assert.ok(h.plano);
});
