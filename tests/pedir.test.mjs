// Pedir a los jugadores (js/solo-app/pedir-core.js): cómo va una tirada, qué sale a la mesa y qué se calla.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {decisionMesa,estado,norm,normDecision,normTirada,relojesMesa,tiradaMesa,tiradaMovil} from '../js/solo-app/pedir-core.js';
const {validar,validarAccion}=createRequire(import.meta.url)('../desktop/mesa.js');
const G=[{id:'a',n:'Lía',col:'#3b82f6'},{id:'b',n:'Thor',col:''},{id:'c',n:'Mia',col:''}],ids=['a','b','c'],nom=i=>G.find(g=>g.id===i).n;
const pasa=p=>validar({tipo:'escena',capas:[{tipo:'pide',id:'c1',...p}]}).capas[0]||null;

test('estado: cada uno, en grupo y la más alta',()=>{
  let e=estado(normTirada({cd:12,res:{a:12,b:5}}),ids,nom);assert.deepEqual(e.faltan,['c']);assert.equal(e.pasa.get('a'),true);assert.equal(e.pasa.get('b'),false);assert.equal(e.txt,'');
  assert.equal(estado(normTirada({cd:12,res:{a:12,b:5,c:20}}),ids,nom).txt,'Lo consiguen 2 de 3');
  assert.equal(estado(normTirada({cd:12,res:{a:12}}),['a'],nom).txt,'Lo consigue');
  e=estado(normTirada({cd:12,modo:'grupo',res:{a:12,b:5}}),['a','b'],nom);assert.equal(e.fin,true);   // la mitad basta
  assert.equal(estado(normTirada({cd:12,modo:'grupo',res:{a:12,b:5,c:1}}),ids,nom).fin,false);
  assert.equal(estado(normTirada({modo:'alta',res:{a:9,b:15,c:3}}),ids,nom).txt,'Gana Thor');
  assert.equal(estado(normTirada({modo:'alta',res:{a:15,b:15,c:3}}),ids,nom).txt,'Empate: Lía y Thor');
  assert.equal(estado(normTirada({res:{a:3,b:4,c:5}}),ids,nom).txt,'');assert.equal(estado(normTirada({cd:10}),[],nom).txt,'');
});
test('tiradaMesa: la CD, los totales y el resultado solo salen si el máster quiere',()=>{
  const t=normTirada({h:'hab:percepcion',cd:17,res:{a:18,b:4,c:16}}),v=x=>tiradaMesa(normTirada({...t,...x}),G,'Percepción');
  let m=v({});assert.equal(m.cd,0);assert.deepEqual(m.gente.map(g=>[g.s,g.x]),[['si','18'],['no','4'],['no','16']]);assert.equal(v({vcd:true}).cd,17);
  m=v({ver:'pasa'});assert.deepEqual(m.gente.map(g=>[g.s,g.x]),[['si',''],['no',''],['no','']]);
  m=v({ver:'nada'});assert.deepEqual(m.gente.map(g=>[g.s,g.x]),[['ya',''],['ya',''],['ya','']]);assert.equal(m.ft+m.fin,'');assert.ok(!/17|18|16/.test(JSON.stringify({...m,k:''})));
  assert.equal(v({modo:'alta',vcd:true}).cd,0);assert.equal(v({n:'Oír la trampa'}).que,'Percepción');
});
test('tiradaMovil: a cada uno lo suyo, y en secreto ni una palabra de los demás',()=>{
  const t=normTirada({h:'hab:percepcion',cd:10,modo:'grupo',res:{a:18,b:4,c:16}}),v=(x,ids)=>tiradaMovil(normTirada({...t,...x}),G,'Percepción',ids);
  let m=v({},['a']);assert.deepEqual(m.gente.map(g=>g.id),['a']);assert.equal(m.sec,false);assert.ok(m.ft);assert.equal(v({},['z']),null);assert.equal(v({},[]),null);
  m=v({sec:true},['a']);assert.equal(m.sec,true);assert.equal(m.v+m.ft+m.fin,'');assert.ok(!/Thor|Mia|grupo/.test(JSON.stringify(m)));
  assert.equal(v({sec:true,modo:'alta'},['a']).gente[0].s,'ya');   // «gana» diría que hay más gente tirando
});
test('quién está tirando, y lo secreto solo está pedido si es secreto',()=>{
  assert.deepEqual(tiradaMesa(normTirada({res:{a:3}}),G,'',new Set(['a','b'])).gente.map(g=>g.s),['ya','rueda','']);
  assert.equal(normTirada({env:true}).env,false);assert.equal(normTirada({}).tj,true);assert.equal(normTirada({tj:false}).tj,false);
});
test('decisión y relojes: lo vacío no sale y lo oculto tampoco',()=>{
  assert.equal(decisionMesa(normDecision({})),null);
  const d=normDecision({p:'¿Puente o río?',op:[{id:'x',t:'Puente',v:3},{id:'y',t:'Río',v:1},{t:''}],fin:'x'});
  assert.deepEqual(decisionMesa(d).op.map(o=>o.v),[3,1]);assert.deepEqual(decisionMesa({...d,votos:false}).op.map(o=>o.v),[0,0]);
  const r=norm({r:[{id:'1',n:'Guardia',tot:6,va:9},{id:'1',n:'Traición',ver:false}]}).r;
  assert.equal(r[0].va,6);assert.notEqual(r[0].id,r[1].id);assert.ok(!/Traición/.test(JSON.stringify(relojesMesa(r))));assert.equal(relojesMesa([r[1]]),null);
});
test('norm aguanta datos rotos',()=>{for(const x of [null,1,'a',[],{t:[],d:4,r:{}},{t:{res:[1],fuera:'x',cd:'z'},d:{op:[null]},r:[null]}]){const n=norm(x);assert.equal(n.d.op.length,2);assert.equal(n.t.cd,0);}});
test('la ventana de la mesa vuelve a comprobar la capa',()=>{
  const t=pasa({q:'tirada',k:'k',n:'Sigilo',cd:12,secreto:1,gente:[{id:'a',n:'Lía',s:'raro',x:'<b>',col:'rojo',pg:9},null],fin:'x'});
  assert.deepEqual(t.gente,[{id:'a',n:'Lía',col:'',s:'',x:''}]);assert.ok(!('secreto' in t));assert.equal(t.fin,'');assert.equal(t.tj,false);
  assert.equal(pasa({q:'tirada',k:'k',n:'x',tj:true,gente:[{id:'a',n:'L',s:'rueda'}]}).gente[0].s,'rueda');
  assert.deepEqual(validarAccion({k:'pidetira',id:'f1',p:'p1'}),{k:'pidetira',id:'f1',p:'p1'});
  assert.equal(pasa({q:'decision',n:'¿?',op:[{id:'x',t:'Sí',v:2}],fin:'zz'}).fin,'');
  assert.deepEqual(pasa({q:'relojes',rel:[{id:'r',n:'A',tot:4,va:9}]}).rel,[{id:'r',n:'A',tot:4,va:4,mal:false}]);assert.equal(pasa({q:'relojes',rel:[]}),null);
});
