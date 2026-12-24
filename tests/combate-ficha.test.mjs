// La ficha en el combate: proyección a tarjeta de combate, PG, espacios y conjuros que vuelven a la ficha.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const window={};new Function('window',PAGE.match(/<script id="ficha-core">([\s\S]*?)<\/script>/)[1])(window);
const F=window.Ficha;
const mago=(o={})=>F.norm({id:'m1',nombre:'Lyra',ca:12,car:{fue:8,des:14,con:14,int:16,sab:12,car:10},niveles:Array(5).fill({c:'mago',hp:4}),...o});
const brujo=(o={})=>F.norm({id:'b1',nombre:'Zed',car:{fue:8,des:12,con:14,int:10,sab:10,car:16},niveles:Array(3).fill({c:'brujo',hp:5}),...o});

test('comoCombatiente: PG, CA, iniciativa, salvaciones y conjuros de la ficha',()=>{
  const f=mago({temp:3,conjuros:['Bola de fuego','bola de fuego','Mano de mago']}),c=F.comoCombatiente(f);
  assert.equal(c.n,'Lyra');assert.equal(c.hp,F.hpMax(f));assert.equal(c.cur,f.hp);assert.equal(c.temp,3);assert.equal(c.ac,12);assert.equal(c.in,2);
  assert.deepEqual(c.sv,[-1,2,2,6,4,0]);                      // mago: salvaciones de Int y Sab con competencia +3
  assert.equal(c.pp,11);
  assert.equal(c.spc.ab,'Inteligencia');assert.equal(c.spc.dc,8+3+3);assert.equal(c.spc.atk,6);
  assert.deepEqual(c.spc.slots.slice(0,3),[4,3,2]);assert.deepEqual(c.spc.list,['Bola de fuego','Mano de mago']);   // sin repetidos
});

test('comoCombatiente: sin magia no hay bloque de conjuros; el pacto cuenta como espacios de su nivel',()=>{
  assert.equal(F.comoCombatiente(F.norm({niveles:[{c:'guerrero',hp:10}]})).spc,undefined);
  const c=F.comoCombatiente(brujo());assert.equal(c.spc.slots[1],2);assert.equal(c.spc.ab,'Carisma');
});

test('fijarPG: lo que pasa en combate vuelve a la ficha, acotado y sin anotación',()=>{
  const f=mago(),r=F.fijarPG(f,5,4).f;assert.equal(r.hp,5);assert.equal(r.temp,4);assert.equal(r.registro.length,f.registro.length);
  assert.equal(F.fijarPG(f,999,0).f.hp,F.hpMax(f));assert.equal(F.fijarPG(f,-5,0).f.hp,0);
});

test('fijarEspacios: las casillas del panel marcan cuántos hay gastados',()=>{
  let f=mago();f=F.fijarEspacios(f,1,3).f;assert.equal(f.slotsUsados[0],3);
  f=F.fijarEspacios(f,1,99).f;assert.equal(f.slotsUsados[0],4);f=F.fijarEspacios(f,1,0).f;assert.equal(f.slotsUsados[0],0);
  const b=F.fijarEspacios(brujo(),2,2).f;assert.equal(b.pactUsados,2);
});

test('lanzar: gasta del nivel del conjuro o del siguiente que tenga y avisa si no queda',()=>{
  let f=F.fijarEspacios(mago(),1,4).f;                          // sin espacios de nivel 1
  const r=F.lanzar(f,1);assert.ok(r.ok);assert.equal(r.nivel,2);assert.equal(r.f.slotsUsados[1],1);
  assert.equal(F.lanzar(f,3).nivel,3);assert.equal(F.lanzar(mago({niveles:[{c:'mago',hp:4}]}),3).error,'sin_espacio');
  const b=F.lanzar(brujo(),1);assert.equal(b.nivel,2);assert.equal(b.f.pactUsados,1);
});

test('conjuros: se añaden sin repetir y se quitan; el descanso largo devuelve los espacios',()=>{
  let f=F.conjuroAnadir(mago(),'  Escudo ').f;f=F.conjuroAnadir(f,'escudo').f;assert.deepEqual(f.conjuros,['Escudo']);
  assert.equal(F.conjuroAnadir(f,'  ').error,'vacio');assert.deepEqual(F.conjuroQuitar(f,'Escudo').f.conjuros,[]);
  const g=F.lanzar(f,1).f;assert.equal(F.descansoLargo(g).f.slotsUsados[0],0);
  assert.deepEqual(F.norm({conjuros:'no',niveles:[]}).conjuros,[]);
});

const conj=(lv,d)=>({lv,d}),SUP='\nCon un espacio de conjuro de nivel superior. ';
test('conjuroDados: el daño y la curación suben con el espacio',()=>{
  const bola=conj(3,'La criatura sufrirá 8d6 de daño de fuego si falla.'+SUP+'El daño aumenta en 1d6 por cada nivel por encima de 3 que tenga el espacio.');
  assert.deepEqual(F.conjuroDados(bola),{dado:'8d6',dmg:'fuego',cura:false,nota:'',otro:null,sube:true});
  assert.equal(F.conjuroDados(bola,{L:5}).dado,'10d6');assert.equal(F.conjuroDados(bola,{L:1}).dado,'8d6');   // nunca por debajo del suyo
  assert.equal(F.conjuroDados(conj(6,'Sufre 10d6 + 40 de daño de fuerza.'+SUP+'El daño aumenta en 3d6 por cada nivel por encima de 6 que tenga el espacio.'),{L:7}).dado,'13d6+40');
  const cura=F.conjuroDados(conj(1,'Recupera una cantidad de puntos de golpe igual a 2d8 más tu modificador por aptitud mágica.'+SUP+'La curación aumenta en 2d8 por cada nivel por encima de 1 que tenga el espacio.'),{L:3,mod:4});
  assert.equal(cura.dado,'6d8+4');assert.equal(cura.cura,true);
  assert.equal(F.conjuroDados(conj(4,'Sufre 4d10 de daño psíquico. Usar un espacio de conjuro mayor aumenta el daño en 1d10 por cada nivel superior a 4.'),{L:6}).dado,'6d10');
  assert.equal(F.conjuroDados(conj(7,'Recibe 7d8 + 3d0 de daño necrótico.')).dado,'7d8+30');   // errata del texto
  assert.equal(F.conjuroDados(conj(2,'La criatura queda invisible.')),null);
});
test('conjuroDados: dardos en una sola tirada, rayos de uno en uno y el segundo daño',()=>{
  const dardos=conj(1,'Creas tres dardos. Cada dardo inflige 1d4 +1 de daño de fuerza al objetivo. Todos los dardos aciertan a la vez.'+SUP+'El conjuro crea un dardo adicional por cada nivel por encima de 1 que tenga el espacio.');
  assert.equal(F.conjuroDados(dardos).dado,'3d4+3');{const x=F.conjuroDados(dardos,{L:3});assert.equal(x.dado,'5d4+5');assert.equal(x.nota,'5 dardos');}
  const rayos=F.conjuroDados(conj(2,'Lanzas tres rayos. El objetivo recibe 2d6 de daño de fuego.'+SUP+'Creas un rayo adicional por cada nivel de espacio de conjuro superior a 2.'),{L:4});
  assert.equal(rayos.dado,'2d6');assert.equal(rayos.nota,'5 rayos');
  const hielo=F.conjuroDados(conj(1,'Recibe 1d10 de daño perforante. Los demás recibirán 2d6 de daño de frío.'+SUP+'El daño de frío aumenta en 1d6 por cada nivel por encima de 1 que tenga el espacio.'),{L:2});
  assert.equal(hielo.dado,'1d10');assert.deepEqual(hielo.otro,{dado:'3d6',dmg:'frío'});
});
test('conjuroDados: los trucos suben con el nivel del personaje, no con el espacio',()=>{
  const t=conj(0,'Sufre 1d8 de daño radiante. Mejora de truco. El daño aumenta en 1d8 a nivel 5 (2d8), 11 (3d8) y 17 (4d8).');
  assert.deepEqual([1,5,11,17].map(nv=>F.conjuroDados(t,{nv,L:9}).dado),['1d8','2d8','3d8','4d8']);
});
test('conjuroNiveles: solo los espacios que quedan, desde el nivel del conjuro; los del pacto cuentan',()=>{
  const spc=f=>F.comoCombatiente(f).spc;let f=F.fijarEspacios(mago(),2,3).f;f=F.fijarEspacios(f,1,1).f;
  assert.deepEqual(F.conjuroNiveles(spc(f),1),[{L:1,quedan:3},{L:3,quedan:2}]);assert.deepEqual(F.conjuroNiveles(spc(f),4),[]);assert.deepEqual(F.conjuroNiveles(spc(f),0),[]);
  assert.deepEqual(F.conjuroNiveles(spc(brujo()),1),[{L:2,quedan:2}]);
  assert.equal(spc(f).nv,5);assert.equal(spc(f).mod,3);
});
