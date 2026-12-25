// Lo propio de cada clase que tiene su apartado en la hoja (infusiones, elixires, cañón, compañeros, arma de pacto) y los usos que dan las dotes y las invocaciones.
import {testM as test,MANUAL as D} from './manual.mjs';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const window={};new Function('window',PAGE.match(/<script id="ficha-core">([\s\S]*?)<\/script>/)[1])(window);
const F=window.Ficha,fold=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
const datos={...Object.fromEntries(D.clases.map(x=>[fold(x.n),x])),artifice:{n:'Artífice',prog:{filas:Array.from({length:20},(_,i)=>({v:{imbuidos:i<1?0:i<5?2:i<9?3:4}}))}}};
const OBJ=new Map(D.objetos.map(o=>[fold(o.n),o])),eq=n=>{const o=OBJ.get(fold(n));return o?{arma:o.arma,arm:o.arm,r:o.r}:null;};
const it=(id,n,x={})=>({id,n,q:1,...x}),inf=(...l)=>l.map((n,i)=>({id:'g'+i,n:'Infusión: '+n,txt:''})),inv=(...l)=>l.map((n,i)=>({id:'v'+i,n:'Invocación: '+n,txt:''}));
const ficha=(c,n,x={})=>F.norm({id:'a',nombre:'X',car:{fue:10,des:14,con:14,int:16,sab:12,car:18},niveles:Array.from({length:n},()=>({c,hp:5})),...x});
const bien=r=>{assert.ok(r.ok,r.error);return r.f;},rec=(f,a)=>f.recursos.find(r=>r.a===a);

test('infusiones: cada una en lo que le toca, sin pasar del cupo ni repetirse, y al terminar no queda rastro',()=>{
  let f=ficha('artifice',2,{inventario:[it('b','Ballesta ligera'),it('c','Armadura de cuero',{eq:true})],rasgos:inf('Arma mejorada','Armadura resistente','Botas del sendero sinuoso')});
  assert.deepEqual(F.imbuirEn(f,'Arma mejorada',eq).l.map(i=>i.id),['b']);assert.deepEqual(F.imbuirEn(f,'Armadura resistente',eq).l.map(i=>i.id),['c']);
  assert.equal(F.imbuir(f,{inf:'Arma mejorada',id:'c'},datos,eq).error,'no_existe');
  assert.equal(F.imbuir(f,{inf:'Armadura resistente',id:'c'},datos,eq).error,'falta_tipo');
  f=bien(F.imbuir(f,{inf:'Armadura resistente',id:'c',res:'fuego'},datos,eq));assert.ok(f.inventario.find(i=>i.id==='c').sin,'queda sintonizada');
  f=bien(F.imbuir(f,{inf:'Arma mejorada',id:'b'},datos,eq));
  assert.equal(F.imbuir(f,{inf:'Arma mejorada',id:'b'},datos,eq).error,'ya_imbuida');
  assert.equal(F.imbuir(f,{inf:'Botas del sendero sinuoso',crear:1},datos,eq).error,'sin_cupo_imb');
  f=bien(F.imbuirFin(f,'c'));const c=f.inventario.find(i=>i.id==='c');assert.ok(!c.imb&&!c.imbR&&!c.sin&&!c.sint);
  f=bien(F.imbuir(f,{inf:'Botas del sendero sinuoso',crear:1},datos,eq));const b=f.inventario.find(i=>i.n==='Botas');assert.ok(b.eq&&b.sin);
  f=bien(F.imbuirFin(f,b.id));assert.ok(!f.inventario.some(i=>i.n==='Botas'),'lo que creó la infusión desaparece');
});
test('Alquimista: los elixires gastan su uso o un espacio, se amontonan y se van con el descanso largo',()=>{
  let f=ficha('artifice',3,{subclase:'Alquimista',recursos:[{id:'e',n:'Elixir experimental',max:1,uso:0,rec:'largo',a:'artifice:elixir'}]});
  f=bien(F.elixirCrear(f,0,0,{}));assert.equal(F.elixirCrear(f,0,0,{}).error,'agotado');
  f=bien(F.elixirCrear(f,0,1,{}));assert.equal(f.slotsUsados[0],1);
  const e=f.inventario.filter(i=>/^Elixir/.test(i.n));assert.equal(e.length,1);assert.equal(e[0].q,2);assert.match(e[0].nota,/2d4\+3/);
  assert.ok(!F.descansoLargo(f).f.inventario.some(i=>/^Elixir/.test(i.n)));
});
test('compañeros del artífice: sus números salen del nivel y se ponen al día al subir',()=>{
  let f=bien(F.companeroLlevar(ficha('artifice',4,{subclase:'Herrero de batalla'}),'defensor'));
  assert.deepEqual([f.mnt[0].ca,f.mnt[0].pgMax],[15,2+3+20]);
  f=F.sincRecursos(bien(F.subir(f,{c:'artifice',hp:5},null,{})),datos);assert.equal(f.mnt[0].pgMax,2+3+25);assert.equal(f.mnt[0].pg,30);
  assert.equal(F.companeroLlevar(ficha('artifice',3,{subclase:'Alquimista'}),'defensor').error,'no_existe');
  const k=n=>ficha('artifice',n,{subclase:'Artillero',recursos:[{id:'c',n:'Cañón sobrenatural',max:1,uso:0,rec:'largo',a:'artifice:canon'}]});
  let g=bien(F.canonCrear(k(3),0,{}));assert.equal(g.mnt[0].pg,15);assert.equal(F.canonCrear(g,0,{}).error,'agotado');
  g=bien(F.canonCrear(g,1,{}));assert.equal(g.mnt.length,1,'antes del 15, el nuevo sustituye al anterior');
  assert.equal(bien(F.canonCrear(bien(F.canonCrear(k(15),0,{})),1,{})).mnt.length,2);
});
test('Pacto del filo: el arma conjurada pega con Carisma y al romper el vínculo desaparece; una propia se conserva',()=>{
  let f=ficha('brujo',1,{rasgos:inv('Pacto del filo'),inventario:[it('m','Daga')]});
  f=bien(F.pactoArma(f,{n:'Espada larga',tipo:'radiante'}));const a=f.inventario.find(i=>i.pac);assert.equal(a.pacT,'radiante');assert.ok(a.eq);
  f=bien(F.pactoArma(f,{id:'m'}));assert.deepEqual(f.inventario.map(i=>[i.n,!!i.pac]),[['Daga',true]],'el vínculo anterior se rompe');
  f=bien(F.pactoArma(f,{}));assert.deepEqual(f.inventario.map(i=>[i.n,!!i.pac]),[['Daga',false]]);
  assert.equal(F.pactoArma(ficha('brujo',1),{n:'Daga'}).error,'no_existe');
});
test('dotes e invocaciones con usos: su recurso aparece con el máximo y la recarga que tocan y se va con ellas',()=>{
  let f=F.sincRecursos(ficha('brujo',5,{dotes:['Afortunado'],rasgos:inv('Don de las profundidades')}),datos);
  const s=rec(f,'dote:afortunado_suerte');assert.deepEqual([s.max,s.rec],[3,'largo']);assert.equal(f.recursos.filter(r=>r.a&&r.a.startsWith('opc:')).length,1);
  f=F.sincRecursos(F.norm({...f,dotes:[],rasgos:[]}),datos);assert.ok(!f.recursos.some(r=>/^(dote|opc):/.test(r.a||'')));
});
test('lanzar sin gastar espacio: a voluntad con la invocación, con usos con la dote, y nada en los demás',()=>{
  const f=F.sincRecursos(ficha('brujo',5,{rasgos:inv('Armadura de sombras','Don de las profundidades'),conjuros:['Armadura de mago','Respirar bajo el agua','Maleficio']}),datos);
  assert.deepEqual(F.sinEspacio(f,'Armadura de mago').map(x=>x.id),['']);
  const r=F.sinEspacio(f,'Respirar bajo el agua');assert.equal(r[0].quedan,1);assert.equal(F.sinEspacio(bien(F.usarRecurso(f,r[0].id,{})),'Respirar bajo el agua')[0].quedan,0);
  assert.deepEqual(F.sinEspacio(f,'Maleficio'),[]);
});
test('lo que la clase dejó elegir y no está en la hoja: orden, estilo e invocaciones',()=>{
  const ids=(c,n,x)=>F.claseFalta(ficha(c,n,x),datos).map(p=>p.id);
  assert.ok(ids('clerigo',1).includes('orden'));assert.ok(!ids('clerigo',1,{rasgos:[{id:'o',n:'Orden divina: Protector',txt:''}]}).includes('orden'));
  assert.ok(ids('guerrero',1).includes('estilo'));assert.ok(!ids('guerrero',1,{dotes:['Defensa']}).includes('estilo'));
  assert.ok(ids('brujo',1).some(i=>i.startsWith('lista:')));assert.ok(!ids('brujo',1,{rasgos:inv('Armadura de sombras')}).some(i=>i.startsWith('lista:')));
});
