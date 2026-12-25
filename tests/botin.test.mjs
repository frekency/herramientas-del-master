// El botín de la mesa (js/solo-app/botin-core.js): leer textos, repartir monedas y qué sale a la ventana de los jugadores.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {MON,VALE,aMesa,deLista,deTexto,hayMon,mete,monTxt,norm,normLista,plan,reparte} from '../js/solo-app/botin-core.js';
const {validar}=createRequire(import.meta.url)('../desktop/mesa.js');
const mon=o=>Object.fromEntries(MON.map(k=>[k,o[k]||0])),vale=m=>MON.reduce((t,k)=>t+m[k]*VALE[k],0);

test('deTexto: monedas, recipientes, precio y cantidad',()=>{
  const v=(t,m,o)=>assert.deepEqual(deTexto(t),{mon:mon(m),obj:o},t);
  v('7 pc y 3 pp',{pc:7,pp:3},[]);
  v('12 po y 34 pp en un cofre sin llave',{po:12,pp:34},[]);
  v('1.200 po',{po:1200},[]);
  v('Un saco de 120 pc',{pc:120},[]);
  v('5 pc y un botón de latón',{pc:5},[{n:'Un botón de latón',q:1,p:''}]);
  v('Rubí (50 po)',{},[{n:'Rubí',q:1,p:'50 po'}]);
  v('3 velas de sebo',{},[{n:'Velas de sebo',q:3,p:''}]);
  v('2x Poción de curación',{},[{n:'Poción de curación',q:2,p:''}]);
  v('Espada larga +1',{},[{n:'Espada larga +1',q:1,p:''}]);
  v('Nada, salvo agujeros en los bolsillos',{},[]);
  v('',{},[]);
});
test('reparte: a partes iguales, cambiando lo que sobra y sin perder valor',()=>{
  assert.deepEqual(reparte({po:100},4),{cada:mon({po:25}),resto:mon({})});
  assert.deepEqual(reparte({po:10},3),{cada:mon({po:3,pp:3,pc:3}),resto:mon({pc:1})});
  for(const m of [{ppt:1,po:7,pe:3,pp:9,pc:11},{pc:2},{pe:1},{ppt:13,pc:1}])for(const n of [1,2,3,4,5,6,7]){
    const r=reparte(m,n);assert.equal(vale(r.cada)*n+vale(r.resto),vale(mon(m)),JSON.stringify([m,n]));assert.ok(vale(r.resto)<n);}
  assert.deepEqual(reparte({po:5},0),{cada:mon({}),resto:mon({po:5})});
});
test('plan: cada uno con lo suyo, y lo entregado no se vuelve a entregar',()=>{
  const b=norm({mon:{po:9},obj:[{id:'a',n:'Espada',para:'p1'},{id:'b',n:'Escudo',para:'p2',dado:'Thor'},{id:'c',n:'Cuerda',para:'g:n1'},{id:'d',n:'Vela'}]});
  let r=plan(b,{modo:'igual',entre:['p1','p2']});
  assert.equal(monTxt(r.cada),'4 po y 5 pp');assert.deepEqual([...r.de.keys()],['p1','p2']);assert.deepEqual(r.de.get('p1').obj.map(o=>o.id),['a']);assert.deepEqual(r.de.get('p2').obj,[]);
  assert.deepEqual(r.grupos.get('n1').obj.map(o=>o.id),['c']);assert.ok(!hayMon(r.resto));
  r=plan(b,{modo:'p2'});assert.equal(r.de.get('p2').mon.po,9);assert.ok(!hayMon(r.resto));
  r=plan(b,{modo:''});assert.equal(r.resto.po,9);assert.deepEqual([...r.de.keys()],['p1']);
  r=plan(norm({mon:{pc:2}}),{modo:'igual',entre:['a','b','c']});assert.equal(r.cada,null);assert.equal(r.resto.pc,2);assert.equal(r.de.size,0);
});
test('mete: junta monedas, borra el reparto anterior y respeta el tope',()=>{
  const b=mete(norm({mon:{po:1},rep:'algo'}),deTexto('4 po'));assert.equal(b.mon.po,5);assert.equal(b.rep,'');
  assert.equal(mete(norm({obj:Array.from({length:40},(_,i)=>({n:'x'+i}))}),deTexto('Una vela')),null);
  assert.equal(new Set(normLista([{id:'z'},{id:'z'}]).map(x=>x.id)).size,2);
});
test('aMesa: cerrado no cuenta nada; abierto, solo lo que se deja ver',()=>{
  const b=norm({id:'b1',n:'Cofre',mon:{po:3},obj:[{id:'a',n:'Espada maldita',ver:false},{id:'c',n:'Gema',p:'50 po',para:'p1'}]});
  const c=aMesa(b);assert.ok(!/Espada|Gema|"po"/.test(JSON.stringify(c)));
  const a=aMesa({...b,abierto:true},()=>({n:'Lyra',col:'#3b82f6'}));
  assert.deepEqual(a.mon,[['po',3]]);assert.deepEqual(a.obj,[{id:'c',n:'Gema',q:1,p:'',para:'Lyra',col:'#3b82f6',dado:false}]);
  assert.equal(aMesa({...b,abierto:true,precios:true}).obj[0].p,'50 po');
});
test('la ventana de la mesa vuelve a comprobar la capa',()=>{
  const pasa=c=>validar({tipo:'escena',capas:[{tipo:'botin',id:'c1',...c}]}).capas[0];
  const c=pasa({cont:'baúl',n:'Tesoro',abierto:true,nota:'secreto',mon:[['po',12],['x',5],['pc','a']],obj:[{id:'a',n:'Gema',q:2,para:'Lyra',col:'rojo',secreto:1},{n:''},null]});
  assert.equal(c.cont,'cofre');assert.deepEqual(c.mon,[['po',12]]);
  assert.deepEqual(c.obj,[{id:'a',n:'Gema',q:2,p:'',para:'Lyra',col:'',dado:false}]);assert.ok(!JSON.stringify(c).includes('secreto'));
  const z=pasa({abierto:false,mon:[['po',12]],rep:'x',obj:[{n:'Gema'}]});assert.deepEqual([z.mon,z.obj,z.rep],[[],[],'']);
});

test('deLista: varias cosas escritas de una vez, sin partir los paréntesis',()=>{
  const x=deLista('Rubí (50 po), 3 antorchas, 100 po, 7 pp; Anillo (roto, sin gema)');
  assert.deepEqual(x.obj.map(o=>[o.n,o.q,o.p]),[['Rubí',1,'50 po'],['Antorchas',3,''],['Anillo (roto, sin gema)',1,'']]);
  assert.equal(x.mon.po,100);assert.equal(x.mon.pp,7);
});

test('un mímico: cerrado no se delata, abierto enseña los dientes y el botín solo sale al vencerlo',()=>{
  const b=norm({id:'b1',mim:'si',mon:{po:3},obj:[{n:'Gema'}]}),pasa=c=>validar({tipo:'escena',capas:[{tipo:'botin',id:'c1',...c}]}).capas[0];
  assert.equal(aMesa(b).mim,false);
  const a=aMesa({...b,abierto:true});assert.deepEqual([a.mim,a.mon,a.obj],[true,[],[]]);assert.equal(pasa(a).mim,true);
  assert.deepEqual(pasa({...a,mon:[['po',3]],obj:[{n:'Gema'}]}).obj,[]);assert.equal(pasa({...a,abierto:false}).mim,false);
  const v=aMesa({...b,abierto:true,mim:'fuera'});assert.deepEqual([v.mim,v.mon.length,v.obj.length],[false,1,1]);
  assert.equal(norm({cont:'bolsa',mim:'si'}).mim,'');
});
