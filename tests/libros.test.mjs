// Libros del inventario (ficha-core): objetos de la categoría «Libro» que se escriben (con una pluma) y se consultan. El texto vive en f.libros, no en el inventario.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const window={};new Function('window',PAGE.match(/<script id="ficha-core">([\s\S]*?)<\/script>/)[1])(window);
const F=window.Ficha;
const base=(o={})=>F.norm({id:'a',nombre:'Lyra',car:{fue:10,des:14,con:14,int:12,sab:10,car:16},niveles:[{c:'bardo',hp:8}],
  inventario:[{id:'i1',n:'Cuerda',q:1},{id:'b1',n:'Diario de canciones',q:1,lib:true}],...o});
const conPluma=f=>F.invAnadir(f,{n:'Pluma'}).f;

test('un libro es un ejemplar propio: no se suma a otro del mismo nombre ni al revés',()=>{
  let f=base();
  f=F.invAnadir(f,{n:'Diario de canciones',lib:true}).f;
  assert.equal(f.inventario.filter(i=>i.n==='Diario de canciones').length,2);
  assert.ok(f.inventario.every(i=>i.n!=='Diario de canciones'||(i.lib===true&&i.q===1)));
  f=F.invAnadir(f,{n:'Diario de canciones',q:3}).f;   // un alta sin marca tampoco lo apila en un libro
  assert.ok(f.inventario.filter(i=>i.n==='Diario de canciones').every(i=>i.q===1||!i.lib));
  assert.equal(F.norm({inventario:[{id:'x',n:'Cuerda',q:2}]}).inventario[0].lib,undefined);   // los objetos normales no llevan la marca
});

test('escribir pide una pluma; consultar y borrar, no',()=>{
  let f=base();
  assert.equal(F.tienePluma(f),false);
  assert.equal(F.libroEscribir(f,'b1',{t:'Balada',x:'la la'}).error,'sin_pluma');
  f=conPluma(f);assert.equal(F.tienePluma(f),true);
  assert.equal(F.tienePluma(F.norm({inventario:[{id:'p',n:'Ficha de pluma',q:1}]})),false);   // el nombre ha de empezar por «pluma»
  assert.equal(F.tienePluma(F.norm({inventario:[{id:'p',n:'Pluma de escribir',q:1}]})),true);
  const r=F.libroEscribir(f,'b1',{t:'Balada del lobo',x:'Línea 1\nLínea 2'});
  assert.ok(r.ok&&r.id);f=r.f;
  assert.deepEqual(f.libros.b1,[{id:r.id,t:'Balada del lobo',x:'Línea 1\nLínea 2'}]);
  f=F.invQuitar(f,f.inventario.find(i=>i.n==='Pluma').id).f;   // sin la pluma, ya no se escribe… pero lo escrito sigue ahí y se borra
  assert.equal(F.libroEscribir(f,'b1',{t:'Otra'}).error,'sin_pluma');
  assert.equal(F.libroEscribir(f,'b1',{id:r.id,t:'Corregida'}).error,'sin_pluma');
  assert.equal(f.libros.b1.length,1);
  const b=F.libroBorrar(f,'b1',r.id);assert.ok(b.ok);assert.deepEqual(b.f.libros,{});   // sin entradas, el libro no deja clave
});

test('añadir, corregir y borrar entradas; el título es obligatorio y todo se sanea',()=>{
  let f=conPluma(base());
  assert.equal(F.libroEscribir(f,'b1',{t:'  ',x:'x'}).error,'sin_titulo');
  assert.equal(F.libroEscribir(f,'nada',{t:'a'}).error,'no_existe');
  const a=F.libroEscribir(f,'b1',{t:'Uno',x:''});f=a.f;const b=F.libroEscribir(f,'b1',{t:'Dos',x:'dos'});f=b.f;
  assert.deepEqual(f.libros.b1.map(e=>e.t),['Uno','Dos']);
  const c=F.libroEscribir(f,'b1',{id:a.id,t:'Uno bis',x:'texto'});f=c.f;
  assert.equal(f.libros.b1.length,2);assert.equal(f.libros.b1[0].t,'Uno bis');assert.equal(f.libros.b1[0].x,'texto');assert.equal(c.id,a.id);
  assert.equal(F.libroEscribir(f,'b1',{id:'fantasma',t:'x'}).error,'no_existe');
  const g=F.norm({...f,libros:{b1:[{id:'e',t:'x'.repeat(200),x:'y'.repeat(9000)},{id:'e',t:'',x:''},'basura',null,{id:'e',t:'otra'}],zzz:[{id:'q',t:'huérfano'}],i1:'no es lista'}});
  assert.equal(g.libros.zzz,undefined);assert.equal(g.libros.i1,undefined);
  assert.equal(g.libros.b1.length,2);assert.equal(g.libros.b1[0].t.length,80);assert.equal(g.libros.b1[0].x.length,F.MAX_X_LIBRO);
  assert.notEqual(g.libros.b1[0].id,g.libros.b1[1].id);
  assert.deepEqual(F.norm(g),g);   // norm es idempotente
});

test('el diario simbólico no es un libro y hay topes de entradas y de texto',()=>{
  let f=conPluma(F.norm({id:'a',nombre:'Lyra',niveles:[{c:'bardo',hp:8}],inventario:[{id:'dia',n:'Diario de Lyra',q:1,dia:true},{id:'b1',n:'Libro',q:1,lib:true}]}));
  assert.equal(F.libroEscribir(f,'dia',{t:'a'}).error,'no_existe');
  for(let k=0;k<F.MAX_ENT_LIBRO;k++){const r=F.libroEscribir(f,'b1',{t:'e'+k});assert.ok(r.ok,'entrada '+k);f=r.f;}
  assert.equal(F.libroEscribir(f,'b1',{t:'una más'}).error,'demasiados');
  let g=conPluma(F.norm({id:'a',nombre:'L',inventario:[{id:'b1',n:'Libro',q:1,lib:true}]}));let n=0,err='';
  for(let k=0;k<100;k++){const r=F.libroEscribir(g,'b1',{t:'t'+k,x:'x'.repeat(F.MAX_X_LIBRO)});if(!r.ok){err=r.error;break;}g=r.f;n++;}
  assert.equal(err,'libros_llenos');assert.ok(n*F.MAX_X_LIBRO<=F.MAX_TEXTO_LIBROS&&(n+1)*F.MAX_X_LIBRO>F.MAX_TEXTO_LIBROS-100*10);
});

test('quitar un libro borra su texto; con un libro con texto no se pasa a una montura',()=>{
  let f=conPluma(base());f=F.libroEscribir(f,'b1',{t:'Himno',x:'…'}).f;
  const m=F.monturaAnadir(f,{tipo:'Mula'}).f;
  assert.equal(F.monturaPasar(m,m.mnt[0].id,'b1',1,'a',{}).error,'libro');
  assert.equal(F.invQuitar(f,'b1').f.libros.b1,undefined);
  assert.equal(F.invCantidad(f,'b1',0).f.libros.b1,undefined);
  f=F.invGuardar(f,'b1','i1',{cap:0}).f;   // guardar en un contenedor no afecta al texto
  assert.equal(f.libros.b1.length,1);
});

test('en campaña, escribir es del grupo «texto» (libre por defecto) y no es una propuesta al máster',()=>{
  const c=F.norm({id:'c',nombre:'Bardo',origen:'campana',campana:'x',niveles:[{c:'bardo',hp:8}],inventario:[{id:'p',n:'Pluma',q:1},{id:'b1',n:'Libro',q:1,lib:true}]});
  assert.equal(F.GRUPO_DE.libros,'texto');
  const w=F.libroEscribir(c,'b1',{t:'Canción',x:'…'});
  const r=F.cambiar(c,w.f,{rol:'jugador',quien:'ana'},F.POLITICAS_DEFECTO);
  assert.ok(r.ok);assert.deepEqual(r.propuestos,[]);assert.ok(r.aplicados.includes('libros'));assert.equal(r.f.libros.b1.length,1);
  const b=F.cambiar(c,w.f,{rol:'jugador',quien:'ana'},{...F.POLITICAS_DEFECTO,texto:'bloqueado'});
  assert.equal(b.ok,false);   // si el máster bloquea los textos, el libro también
  const p=F.cambiar(c,w.f,{rol:'jugador',quien:'ana'},{...F.POLITICAS_DEFECTO,texto:'propuesta'});
  assert.ok(p.ok&&p.propuestos.includes('libros'));
});

test('un libro añadido con aprobación pendiente no pierde lo que se escribe antes de aprobarlo',()=>{
  const real=F.norm({id:'c',nombre:'Bardo',origen:'campana',campana:'x',niveles:[{c:'bardo',hp:8}],inventario:[{id:'p',n:'Pluma',q:1}]});
  const alta=F.invAnadir(F.vista(real),{n:'Libro',lib:true});
  const c1=F.cambiar(real,alta.f,{rol:'jugador',quien:'ana'},F.POLITICAS_DEFECTO);
  assert.ok(c1.ok&&c1.propuestos.includes('inventario'));
  const v=F.vista(c1.f),id=v.inventario.find(i=>i.n==='Libro').id;
  const w=F.libroEscribir(v,id,{t:'Canción',x:'…'});
  const c2=F.cambiar(c1.f,w.f,{rol:'jugador',quien:'ana'},F.POLITICAS_DEFECTO);
  assert.ok(c2.ok);assert.equal(c2.f.libros[id].length,1);   // el objeto aún no está aprobado, pero su texto se conserva
  const ap=F.resolver(c2.f,c2.f.pendientes[0].id,true,{rol:'dm'});
  assert.ok(ap.ok&&ap.f.inventario.some(i=>i.id===id)&&ap.f.libros[id].length===1);
});
