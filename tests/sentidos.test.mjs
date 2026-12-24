// Los sentidos de una ficha y de su token en el mapa (js/combate/sentidos-core.js). Lógica pura, sin navegador.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read} from './lib.mjs';

const W={};for(const f of ['objetos-mapa-core','mapa-vivo-core','plano-core','sentidos-core'])new Function('window',read(`js/combate/${f}.js`))(W);
const S=W.Sentidos,plano=x=>JSON.parse(JSON.stringify(x));   // lo que viene del contexto de la página, comparable con lo de aquí

test('vis: se sanea, el 0 cuenta y lo vacío no se guarda',()=>{
  assert.equal(S.norm(null),null);assert.equal(S.norm({osc:'',ang:null,luz:'sol',otra:1}),null);
  const v=S.norm({osc:'18',ciega:0,verd:-3,alc:9999,ang:10,luz:'antorcha'});assert.deepEqual(plano(v),{osc:18,ciega:0,verd:0,alc:1500,ang:30,luz:'antorcha'});assert.deepEqual(S.norm(v),v);
});
test('el texto de una ficha: en metros o en pies, el mayor alcance de cada sentido',()=>{
  assert.deepEqual(plano(S.deTexto('vista ciega 9 m, visión en la oscuridad 36 m')),{osc:36,ciega:9,verd:0});
  assert.deepEqual(plano(S.deTexto('Visión en la oscuridad 60 pies; visión verdadera 13,5 m')),{osc:18,ciega:0,verd:13.5});
  assert.deepEqual(plano(S.deTexto('Percepción pasiva 13')),{osc:0,ciega:0,verd:0});assert.deepEqual(plano(S.deTexto()),{osc:0,ciega:0,verd:0});
});
test('quién manda: el token, la ficha y el texto, por ese orden',()=>{
  const m={se:'visión en la oscuridad 18 m',t:[['Sentidos agudos','tiene vista ciega 3 m']]},de=(c,v)=>plano(S.de(c,v?{...m,vis:v}:m));
  assert.deepEqual(de({}),{osc:12,ciega:2});assert.deepEqual(de({},{osc:0,verd:9}),{osc:0,ciega:6},'0 es ninguna, y vale la mayor de la ciega y la verdadera');
  assert.deepEqual(de({},{alc:12,ang:120}),{osc:12,ciega:2,alc:8,ang:120});assert.deepEqual(de({vosc:4,vciega:0,valc:5,vang:90,dir:270},{osc:0,alc:12,ang:120}),{osc:4,ciega:0,alc:5,ang:90,dir:270});
  assert.deepEqual(plano(S.de({vosc:3},null)),{osc:3,ciega:0});assert.deepEqual(plano(S.de(null,m)),{osc:12,ciega:2});
  m.se='';assert.equal(de({}).osc,0,'si el texto cambia, se vuelve a leer');
});
test('al sacar el token, la luz que lleva encendida',()=>{
  assert.deepEqual(plano(S.alSacar({vis:{luz:'sorda'}})),{luz:'sorda'});assert.deepEqual(plano(S.alSacar({vis:{osc:9}})),{});assert.deepEqual(plano(S.alSacar(null)),{});
});
