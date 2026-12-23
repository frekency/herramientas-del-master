// Las pantallas de un dispositivo (js/solo-app/pantallas-core.js): lo guardado se sanea, a los jugadores no les llega nada del máster y las operaciones del editor.
import test from 'node:test';
import assert from 'node:assert/strict';
import {anade,BLOQUES,cambia,cambiaModo,dePlantilla,duplica,esSerie,MAX_BL,MAX_PANT,mueve,norm,nuevaPantalla,nuevoBloque,paraModo,partesDe,quita,serie} from '../js/solo-app/pantallas-core.js';

const pantalla=(...bl)=>({id:'p1',n:'P',t:'bloques',bl:bl.map((b,i)=>({id:'b'+i,...b}))});

test('de serie: las del máster y la de los jugadores; un dispositivo de antes (sin pantallas) las recibe',()=>{
  assert.deepEqual(serie('master').map(p=>p.n),['Combate','Grupo','Ventana','Notas','Arte','Dados','Sonido']);
  assert.deepEqual(serie('ver').map(p=>[p.n,p.t]),[['Mesa','ventana']]);
  for(const x of [undefined,null,[],'x',[{t:'otra'}]])assert.deepEqual(norm(x,'ver'),serie('ver'));
  assert.deepEqual(norm(JSON.parse(JSON.stringify(serie('master'))),'master'),serie('master'));   // guardar y leer no cambia nada
});

test('lo guardado se sanea: tipos, topes, ids repetidos y ajustes',()=>{
  const l=norm([{id:'a',n:'x'.repeat(50),t:'bloques',bl:[{id:'1',t:'grupo',ca:false},{id:'1',t:'arte',nids:['n1','n1','<b>',7]},{t:'nada'},{t:'__proto__'},{t:'texto',tx:'a\nb\u0001'+'c'.repeat(2000)},{t:'nota',nid:'"><i>'}]},
    {id:'a',t:'escena',pl:'c1',extra:1},null,{t:'ventana'}],'master');
  assert.deepEqual(l.map(p=>p.t),['bloques','escena','ventana']);
  assert.equal(l[0].n.length,24);assert.notEqual(l[0].id,l[1].id);assert.ok(!('extra' in l[1]));
  const [g,a,t,n]=l[0].bl;
  assert.deepEqual([g.pg,g.esp,g.rec,g.ca],[true,true,true,false]);
  assert.notEqual(g.id,a.id);assert.deepEqual(a.nids,['n1']);
  assert.equal(t.tx.length,1000);assert.ok(t.tx.startsWith('a\nb c'));assert.equal(n.nid,'');
  assert.equal(norm(Array(30).fill({t:'ventana'}),'ver').length,MAX_PANT);
  assert.equal(norm([{t:'bloques',bl:Array(30).fill({t:'dados'})}],'master')[0].bl.length,MAX_BL);
});

test('a los jugadores no les llega ningún bloque del máster, ni una nota sin publicar, ni sus partes',()=>{
  const todos=pantalla(...Object.keys(BLOQUES).map(t=>({t,nid:'n1',nids:['n1'],tx:'hola'})));
  const [p]=paraModo([todos],'ver',{nota:()=>false});
  assert.deepEqual(p.bl.map(b=>b.t).sort(),['arte','cuentas','dados','grupo','orden','texto']);
  assert.ok(paraModo([todos],'ver')[0].bl.some(b=>b.t==='nota'));
  const permitidas=['mesa','ordenj','grupo','notas','arte','cuentas','dados'];
  for(const x of [todos,{t:'ventana'},{t:'escena',pl:'c1'}])for(const k of partesDe(x,'ver'))assert.ok(permitidas.includes(k),k);
  assert.equal(todos.bl.length,Object.keys(BLOQUES).length);   // la configuración no se toca
});

test('una pantalla sin nada que enseñar no sale; si no queda ninguna, la de serie, siempre igual',()=>{
  const l=[pantalla({t:'turno'}),pantalla({t:'nota',nid:''},{t:'arte',nids:[]},{t:'texto',tx:'  '}),{id:'e',n:'',t:'escena',pl:'ya-no'}];
  const f={escena:()=>false};
  assert.deepEqual(paraModo(l,'ver',f),serie('ver'));
  assert.equal(JSON.stringify(paraModo(l,'ver',f)),JSON.stringify(paraModo(l,'ver',f)));
  assert.deepEqual(paraModo(l,'master',f).map(p=>p.bl.map(b=>b.t)),[['turno']]);
});

test('qué necesita cada pantalla del máster',()=>{
  const [combate,,ventana]=serie('master');
  assert.deepEqual(partesDe(combate,'master').sort(),['cat','combate','ficha']);
  assert.deepEqual(partesDe(ventana,'master'),['escena','mesa']);
  assert.deepEqual(partesDe({t:'escena',pl:'x'},'master'),['mesa']);
  assert.deepEqual(partesDe(pantalla({t:'texto'}),'master'),[]);
});

test('al cambiar de modo, las de serie se cambian y las preparadas se respetan',()=>{
  assert.ok(esSerie(cambiaModo(serie('master'),'master','ver'),'ver'));
  const mias=cambia(serie('master'),'combate',{n:'Pelea'});
  assert.equal(cambiaModo(mias,'master','ver'),mias);
});

test('operaciones del editor: añadir, quitar, mover, duplicar y cambiar, sin tocar la lista de antes',()=>{
  const l=serie('master'),copia=JSON.stringify(l),ids=x=>x.map(p=>p.id);
  assert.deepEqual(ids(mueve(l,'grupo',-1)).slice(0,2),['grupo','combate']);
  assert.equal(mueve(l,'combate',-1),l);assert.equal(mueve(l,'sonido',1),l);
  assert.ok(!ids(quita(l,'notas')).includes('notas'));
  const d=duplica(l,'combate',MAX_PANT);assert.equal(d.length,8);assert.equal(d[1].n,'Combate');assert.equal(new Set(ids(d)).size,8);assert.notEqual(d[1].bl,l[0].bl);
  const m=anade(l,dePlantilla('combate'),MAX_PANT);assert.equal(new Set(ids(m)).size,8);
  assert.equal(anade(l,nuevaPantalla({t:'ventana'}),7),l);
  assert.equal(anade(l,nuevaPantalla({t:'nada'}),MAX_PANT),l);
  assert.equal(cambia(l,'grupo',{id:'otro',t:'escena',n:'G'})[1].id,'grupo');
  assert.deepEqual(anade([],nuevoBloque('nota',{nid:'n1'}),MAX_BL).map(b=>[b.t,b.nid]),[['nota','n1']]);
  assert.equal(JSON.stringify(l),copia);
});
