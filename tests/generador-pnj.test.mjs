// Tablas por categorías (js/generadores/tablas-core.js), tablas de la app y generador de PNJ: núcleos puros, sin navegador.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read} from './lib.mjs';

const W=new Function('window',['tablas-core','tablas-app-core','generador-pnj-core'].map(f=>read('js/generadores/'+f+'.js')).join(';\n')+';return window;')({});
const {TablasCat:TC,TablasApp:TA,GenPNJ:GP}=W;
const azar=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const tira=az=>t=>Object.values(t.cells).map(l=>l[Math.floor(az()*l.length)]).join(' ').replace(/\{\d*d\d+\}/g,'3');
const amb=(s,tablas=TA.LISTA)=>{const az=azar(s);return {tablas,tira:tira(az),azar:az,usados:[]};};
const tb=(n,l,o={})=>({id:n,n,rows:l.length,cols:[{id:'c',n:'R'}],cells:{c:l},fmt:'',mode:'col',...o});

test('la categoría sale del nombre, salvo que la tabla diga la suya',()=>{
  for(const [n,c] of [['Botín de los goblins','botin'],['Piedras preciosas de 50 po','botin'],['Armamento raro','botin'],['Nombres: elfo, femenino','pnj-nombre'],['Oficios: puerto','pnj-oficio']])assert.equal(TC.auto(n),c,n);
  assert.equal(TC.de({n:'Cosas mías',tema:'botin'}),'botin');
  assert.equal(TC.de({n:'Botín de bolsillo',tema:'inventada'}),'botin');
  assert.equal(TC.nombre({n:'Botín de bolsillo'}),'Botín');
});
test('todas las tablas de la app tienen categoría, filas y resultados sin repetir',()=>{
  for(const t of TA.LISTA){assert.ok(TC.NOMBRE[t.tema],t.n);const l=Object.values(t.cells)[0];assert.equal(l.length,t.rows,t.n);if(t.tema!=='pnj-actitud')assert.equal(new Set(l).size,l.length,t.n);}   // la actitud repite a propósito: es su peso
  {const l=TA.LISTA.find(t=>t.tema==='pnj-actitud').cells.c,n=x=>l.filter(v=>v===x).length;assert.ok(n('Neutral')>n('Amistoso')&&n('Amistoso')===n('Receloso')&&n('Receloso')>n('Hostil'),'lo neutral sale más que lo hostil');}
  assert.ok(TC.enCat(TA.LISTA,'botin').length>=2);
});
test('en «cualquiera», lo legendario sale mucho menos que lo común',()=>{
  const l=[tb('Armamento común',['a']),tb('Armamento legendario',['b'])],az=azar(7);let leg=0;
  for(let i=0;i<5000;i++)if(TC.alguna(l,az)===l[1])leg++;
  assert.ok(leg>20&&leg<300,String(leg));
});
test('un PNJ sale completo, y los datos fijados o quitados se respetan',()=>{
  const a=amb(11);
  for(let i=0;i<500;i++){const p=GP.generar({},a);assert.ok(p.nombre&&p.especie);for(const [k] of GP.CAMPOS)assert.ok(p[k]&&!/[{}]/.test(p[k]),k+': '+p[k]);}
  const p=GP.generar({especie:'Enano',genero:'f',sin:['secreto']},a);
  assert.equal(p.especie,'Enano');assert.equal(p.genero,'f');assert.equal(p.secreto,'');
  const q=GP.generar({},a,p,['nombre','oficio']);assert.equal(q.nombre,p.nombre);assert.equal(q.oficio,p.oficio);
});
test('al cambiar el género, el oficio concuerda; lo escrito a mano se queda',()=>{
  const T=[...TA.LISTA.filter(t=>TC.de(t)!=='pnj-oficio'),tb('Oficios',['herrer{o/a}'])],a=amb(3,T);
  const p=GP.generar({genero:'m'},a);assert.equal(p.oficio,'Herrero');
  assert.equal(GP.otro('quien',p,{genero:'f'},a).oficio,'Herrera');
  assert.equal(GP.otro('quien',{...p,oficio:'Herrero real'},{genero:'f'},a).oficio,'Herrero real');
});
