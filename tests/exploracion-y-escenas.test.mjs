// La exploración aparte del combate: qué pantalla toca a cada mapa, ir a un combate en otro mapa y volver a la misma casilla, y los mapas de las escenas. Lógica pura, sin navegador.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {ROOT} from './lib.mjs';

const W={},read=f=>readFileSync(path.join(ROOT,f),'utf8');
for(const f of ['js/combate/niebla-core.js','js/combate/mapas-tacticos-core.js','js/notas/notas-core.js'])new Function('window',read(f))(W);
globalThis.Niebla=W.Niebla;
const M=W.MapasTacticos,N=W.Notas,copia=o=>JSON.parse(JSON.stringify(o));
function mundo(){
  const s={factions:[{id:'p',pc:true},{id:'e'}],creatures:[{id:'lyra',factionId:'p'},{id:'borin',factionId:'p'},{id:'tabernero',factionId:'e'}],order:[]};
  M.norm(s);M.ponerMapa(s,'m1',{cols:20,filas:15});M.explorar(s,'m1');
  M.colocar(s,'m1','lyra',5,6);M.colocar(s,'m1','borin',7,6);M.colocar(s,'m1','tabernero',1,1);return s;
}
test('cada mapa se ve en su pantalla: explorar mientras no haya combate ni un final sin cerrar',()=>{
  const s=mundo();
  assert.equal(M.modo(s),'explorar');assert.equal(s.mapasTacticos[0].nombre,'Exploración');
  s.active=true;assert.equal(M.modo(s),'combate');
  s.active=false;s.summary={r:1};assert.equal(M.modo(s),'combate');
  s.summary=null;assert.equal(M.modo(s),'explorar');
  M.explorar(s,'m1',false);assert.equal(M.modo(s),'combate');assert.equal(s.mapasTacticos[0].nombre,'Combate');
});
test('un mapa que no se explora conserva su forma, y normalizar no pierde ni inventa nada',()=>{
  const s={creatures:[],order:[]};M.norm(s);
  assert.deepEqual(Object.keys(s.mapasTacticos[0]).sort(),['capa','encId','id','mesa','nombre','tipo','ventana']);
  const e=mundo();const b=M.crear(e,{nombre:'Bodega',escena:{s:'ses1',e:'esc1',m:'m2'}}).id;e.mapasTacticos[1].vuelta='m1';
  const a=copia(e);M.norm(e);assert.deepEqual(copia(e),a);
  assert.deepEqual(e.mapasTacticos[1].escena,{s:'ses1',e:'esc1',m:'m2'});
  M.cerrar(e,'m1',{destino:b});assert.ok(!('vuelta' in e.mapasTacticos[0]),'no se vuelve a un mapa cerrado');
});
test('el grupo va a un combate en otro mapa y vuelve a la casilla en la que estaba',()=>{
  const s=mundo(),b=M.crear(s,{nombre:'Bodega'}).id;M.ponerMapa(s,b,{cols:10,filas:10});
  assert.ok(M.llevar(s,{desde:'m1',hasta:b,ids:['lyra','borin']}).ok);
  assert.deepEqual(s.creatures.map(c=>c.id),['tabernero'],'quien no va se queda');
  assert.ok(s.mapasDormidos[b].creatures.every(c=>c.pos),'llegan colocados');
  M.enfocar(s,b);M.colocar(s,b,'lyra',9,9);M.norm(s);
  assert.ok(M.llevar(s,{desde:b,hasta:'m1',ids:['lyra','borin']}).ok);M.enfocar(s,'m1');
  assert.deepEqual(Object.fromEntries(s.creatures.map(c=>[c.id,c.pos])),{tabernero:{x:1,y:1},lyra:{x:5,y:6},borin:{x:7,y:6}});
  assert.ok(!s.mapasTacticos[0].sitios,'los sitios se gastan');assert.deepEqual(M.verificar(s),[]);
});
test('las escenas guardan sus mapas y dónde ocurre cada encuentro, y nada más',()=>{
  const ses=e=>N.norm({id:'s1',tipo:'sesion',nombre:'S',campos:{escenas:[e]}}).campos.escenas[0];
  const e=ses({t:'La taberna',enc:['p1','p2','p3'],mapas:[{id:'m1',nid:'nota1',x:9},{id:'m2',plant:'ajedrez'},{id:'m2',nid:'otra'},{id:'m3'},{nid:'nota1'}],encm:{p1:'m2',p2:'aparte',p3:'noexiste',px:'m1'}});
  assert.deepEqual(e.mapas,[{id:'m1',nid:'nota1'},{id:'m2',plant:'ajedrez'}]);assert.deepEqual(e.encm,{p1:'m2',p2:'aparte'});
  const v=ses({t:'Sin mapas'});assert.ok(!('mapas' in v)&&!('encm' in v),'una escena sin mapas conserva su forma');
  assert.ok(ses({mapas:[{id:'m1',plant:'hierba'}]}),'una escena que solo tiene un mapa no se pierde');
});
test('el nombre de una ficha: manda lo suyo y, si no, lo del mapa',()=>{
  const s={factions:[{id:'p',pc:true}],creatures:[],order:[]};M.norm(s);M.ponerMapa(s,'m1',{cols:10,filas:10});
  const v=(c,pj)=>M.verNombre(s.mapa,c,pj);
  assert.ok(v({},false),'de serie, todas');
  M.ponerMapa(s,'m1',{nombres:'pj'});assert.ok(v({},true));assert.ok(!v({},false));assert.ok(v({nomb:true},false));
  M.ponerMapa(s,'m1',{nombres:'no'});assert.ok(!v({},true));assert.equal(M.normMapa(s.mapa).nombres,'no');
  M.ponerMapa(s,'m1',{nombres:''});assert.ok(!('nombres' in s.mapa));assert.ok(!v({nomb:false},true));
});
