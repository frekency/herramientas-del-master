// Artífice: clase de un módulo (no del Manual del Jugador). Datos inventados y mínimos: aquí no va contenido del libro.
import test from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const window={};new Function('window',PAGE.match(/<script id="ficha-core">([\s\S]*?)<\/script>/)[1])(window);
const F=window.Ficha;
const datos={artifice:{n:'Artífice',prog:{prep:{mod:'int',div:2},cols:[],filas:Array.from({length:20},(_,i)=>({rasgos:i===2?['Especialidad de prueba']:[],...(i===2?{sub:1}:{})})),esp:null},recursos:[],sub:['Una','Otra']}};
const ficha=(n,int=17,extra={})=>F.norm({id:'a',nombre:'X',car:{fue:10,des:12,con:14,int,sab:10,car:8},niveles:Array.from({length:n},()=>({c:'artifice',hp:5})),...extra});

test('conjuros preparados por fórmula: Inteligencia más la mitad del nivel, mínimo 1',()=>{
  const p=(n,int)=>F.prepFormula(ficha(n,int),datos.artifice,n);
  assert.deepEqual([p(1,17),p(2,17),p(5,17),p(20,20)],[3,4,5,15]);
  assert.equal(p(1,8),1);
  assert.equal(F.prepFormula(ficha(1),{prog:{}},1),null,'las demás clases siguen con su tabla');
});
test('la subclase se pide en el nivel marcado con «sub» aunque el rasgo se llame de otra forma',()=>{
  const pide=n=>F.nivelDa(ficha(n-1),'artifice',datos,{},[]).pide.map(p=>p.id);
  assert.ok(pide(3).includes('subclase'));assert.ok(!pide(2).includes('subclase'));
});
test('sintoniza más objetos a niveles 10, 14 y 18; las demás clases, tres',()=>{
  assert.deepEqual([9,10,14,18].map(n=>F.sintonia(ficha(n)).max),[3,4,5,6]);
  assert.equal(F.sintonia(F.norm({id:'a',nombre:'X',niveles:Array.from({length:18},()=>({c:'mago',hp:4}))})).max,3);
});
test('lanzador a medias con espacios desde el nivel 1 y dado de golpe d8',()=>{
  assert.equal(F.CLASES.artifice.d,8);
  assert.equal(F.espacios(ficha(1)).slots[0],2);
});
