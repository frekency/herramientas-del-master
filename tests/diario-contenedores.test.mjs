// Objeto simbólico «Diario de <nombre>» y contenedores que reducen el peso (ficha-core de index.html).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const window={};new Function('window',PAGE.match(/<script id="ficha-core">([\s\S]*?)<\/script>/)[1])(window);
const F=window.Ficha;
const base=(o={})=>F.norm({id:'c1',nombre:'Lyra',car:{fue:10,des:14,con:14,int:16,sab:12,car:10},niveles:[{c:'mago',hp:6}],...o});

test('sincDiario crea un único objeto «Diario de <nombre>» sin peso y se queda con el nombre actual',()=>{
  const f=F.sincDiario(base()),d=f.inventario.filter(i=>i.dia);
  assert.equal(d.length,1);assert.equal(d[0].n,'Diario de Lyra');assert.equal(d[0].peso,0);assert.equal(d[0].q,1);
  assert.equal(F.sincDiario(f),f);                                     // ya está: no cambia nada
  const g=F.norm({...f,nombre:'Lyra Sol'});assert.equal(g.inventario.find(i=>i.dia).n,'Diario de Lyra Sol');   // sigue al nombre
  const dup=F.norm({...f,inventario:[...f.inventario,{id:'otro',n:'Diario falso',dia:true}]});assert.equal(dup.inventario.filter(i=>i.dia).length,1);
});

test('el diario no se quita, no cambia de cantidad ni de peso ni se equipa',()=>{
  const f=F.sincDiario(base());
  assert.equal(F.invQuitar(f,'dia').error,'simbolico');
  assert.equal(F.invCantidad(f,'dia',0).error,'simbolico');
  assert.equal(F.invPeso(f,'dia',5).error,'simbolico');
  assert.equal(F.invMarcar(f,'dia','eq',true).ok,false);
  assert.equal(F.carga(f,{}).total,0);
});

test('objeto propio gastable con ataque (bomba): sale en los ataques sin equiparlo y se resuelve con salvación o con tirada',()=>{
  const bomba={n:'Bomba',arma:{cat:'otra',dist:true,dano:'3d6',tipo:'fuego',props:[],alc:[6,18],sv:'des',cd:13,cons:true}};
  const lanza={n:'Lanzabombas',arma:{cat:'otra',dist:true,dano:'2d6',tipo:'ácido',props:[],alc:[6,18],comp:true,cons:true}};
  const eq=n=>({Bomba:bomba,Lanzabombas:lanza}[n]||null);
  let f=base();for(const x of [{n:'Bomba',q:2},{n:'Lanzabombas',q:1}])f=F.invAnadir(f,x).f;
  const a=F.statblock(f,{},eq,()=>null).autos;
  const b=a.find(x=>x.n==='Bomba'),l=a.find(x=>x.n==='Lanzabombas');
  assert.equal(b.sv,'des');assert.equal(b.cd,13);assert.equal(b.dano,'3d6');
  assert.equal(l.sinComp,false);assert.equal(typeof l.b,'number');
  const g=F.invCantidad(f,f.inventario.find(i=>i.n==='Bomba').id,0).f;                  // sin bombas no hay ataque
  assert.ok(!F.statblock(g,{},eq,()=>null).autos.some(x=>x.n==='Bomba'));
});

test('contenedor: lo de dentro pesa menos, va donde va el contenedor y la capacidad se respeta',()=>{
  let f=base();
  for(const x of [{n:'Bolsa',q:1,peso:1},{n:'Piedra',q:4,peso:2}])f=F.invAnadir(f,x).f;
  const bolsa=f.inventario.find(i=>i.n==='Bolsa').id,piedra=f.inventario.find(i=>i.n==='Piedra').id;
  const cont=i=>i.n==='Bolsa'?{cap:10,red:75}:null;
  assert.equal(F.carga(f,{monedas:false,cont}).total,9);                                  // 1 + 4×2 sin guardar
  const g=F.invGuardar(f,piedra,bolsa,{cap:10}).f;
  assert.equal(F.carga(g,{monedas:false,cont}).total,3);                                  // 1 + 8×25%
  assert.equal(F.invGuardar(f,piedra,bolsa,{cap:7}).error,'sin_capacidad');                // 8 kg no caben en 7
  assert.equal(F.invGuardar(g,bolsa,bolsa,{cap:10}).ok,false);                             // no se guarda en sí mismo
  assert.equal(F.invGuardar(g,piedra,'',{}).f.inventario.find(i=>i.id===piedra).en,'');   // sacarlo
  assert.equal(F.invQuitar(g,bolsa).f.inventario.find(i=>i.id===piedra).en,'');           // quitar la bolsa devuelve lo de dentro a la mochila
});

test('cargas que se recuperan con el descanso y objeto con ataque que se gasta por cargas',()=>{
  const varita={n:'Varita de bolas',arma:{cat:'otra',dist:true,dano:'2d6',tipo:'fuego',props:[],alc:[6,18],sv:'des',cd:13,cgs:true}};
  let f=base();f=F.invAnadir(f,{n:'Varita de bolas',q:1,uso:3,rec:'largo'}).f;f=F.invAnadir(f,{n:'Cuerno',q:1,uso:2,rec:'corto'}).f;
  const id=n=>f.inventario.find(i=>i.n===n).id,eq=n=>n==='Varita de bolas'?varita:null;
  assert.ok(F.statblock(f,{},eq,()=>null).autos.some(a=>a.n==='Varita de bolas'&&a.inv===id('Varita de bolas')));   // con cargas sale en Combate sin equiparla
  f=F.invUsar(F.invUsar(F.invUsar(f,id('Varita de bolas'),1).f,id('Varita de bolas'),1).f,id('Varita de bolas'),1).f;f=F.invUsar(f,id('Cuerno'),2).f;
  assert.ok(!F.statblock(f,{},eq,()=>null).autos.some(a=>a.n==='Varita de bolas'));                                   // sin cargas ya no
  const c=F.descansoCorto(f,[],{}).f;
  assert.equal(c.inventario.find(i=>i.n==='Cuerno').ug,0);assert.equal(c.inventario.find(i=>i.n==='Varita de bolas').ug,3);   // el corto solo recarga lo suyo
  const l=F.descansoLargo(f,{}).f;assert.ok(l.inventario.every(i=>i.ug===0));
});

test('bono mágico: suma al ataque, al daño y a la CA; con sintonización solo si está sintonizado',()=>{
  const espada={n:'Espada +1',s:'requiere sintonización',mag:1,arma:{cat:'marcial',dist:false,dano:'1d8',tipo:'cortante',props:[]}};
  const cota={n:'Cota +2',mag:2,arm:{tipo:'media',ca:14,des:true,desMax:2,fue:0,sig:false}};
  const anillo={n:'Anillo de protección',bca:1,arm:undefined};
  const eq=n=>({'Espada +1':espada,'Cota +2':cota,'Anillo de protección':anillo}[n]||null);
  let f=base();for(const n of ['Espada +1','Cota +2','Anillo de protección'])f=F.invAnadir(f,{n,q:1}).f;
  const id=n=>f.inventario.find(i=>i.n===n).id;
  for(const n of ['Espada +1','Cota +2','Anillo de protección'])f=F.invMarcar(f,id(n),'eq',true).f;
  const ca0=F.statblock(F.invMarcar(F.invMarcar(F.invMarcar(f,id('Espada +1'),'eq',false).f,id('Cota +2'),'eq',false).f,id('Anillo de protección'),'eq',false).f,{},eq,()=>null).ca.v;
  const a=F.statblock(f,{},eq,()=>null);
  assert.equal(a.ca.v,F.statblock(f,{},n=>n==='Cota +2'?{...cota,mag:0}:n==='Anillo de protección'?{...anillo,bca:0}:eq(n),()=>null).ca.v+3);   // +2 de la cota y +1 del anillo
  assert.ok(a.ca.v>ca0);
  const sin=F.statblock(f,{},eq,()=>null).autos.find(x=>x.n==='Espada +1');
  assert.ok(sin===undefined||sin.b===F.statblock(f,{},n=>n==='Espada +1'?{...espada,mag:0}:eq(n),()=>null).autos.find(x=>x.n==='Espada +1').b);   // sin sintonizar no suma
  f=F.invMarcar(f,id('Espada +1'),'sin',true).f;
  const c=F.statblock(f,{},eq,()=>null).autos.find(x=>x.n==='Espada +1'),z=F.statblock(f,{},n=>n==='Espada +1'?{...espada,mag:0}:eq(n),()=>null).autos.find(x=>x.n==='Espada +1');
  assert.equal(c.b,z.b+1);assert.ok(c.dano!==z.dano);                                                                  // sintonizada: +1 al ataque y al daño
});
