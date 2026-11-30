// Monturas del personaje (ficha-core de index.html): del Manual del Jugador o propias, con inventario propio, tope de peso e imagen.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const window={};new Function('window',PAGE.match(/<script id="ficha-core">([\s\S]*?)<\/script>/)[1])(window);
const F=window.Ficha;
const base=(o={})=>F.norm({id:'a',nombre:'Lyra',car:{fue:10,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}],
  inventario:[{id:'i1',n:'Cuerda',q:3,peso:5},{id:'i2',n:'Yunque',q:1,peso:500},{id:'i3',n:'Ración',q:10,peso:1},{id:'i4',n:'Mochila',q:1,peso:2}],...o});
const IMG='data:image/png;base64,iVBORw0KGgo=';

test('las monturas del manual traen su capacidad de carga y las propias la que se les pone',()=>{
  assert.deepEqual(F.MONTURAS.map(m=>m[0]),['Caballo de guerra','Caballo de monta','Caballo de tiro','Camello','Elefante','Mastín','Mula','Poni']);
  assert.equal(F.MONTURAS.find(m=>m[0]==='Elefante')[1],660);
  let f=base();assert.deepEqual(f.mnt,[]);assert.deepEqual(f.mntImg,{});
  f=F.monturaAnadir(f,{tipo:'Mula',nombre:'Paco'}).f;
  assert.equal(f.mnt[0].cap,210);assert.equal(f.mnt[0].nombre,'Paco');assert.equal(f.mnt[0].tipo,'Mula');
  f=F.monturaAnadir(f,{tipo:'Mastín'}).f;assert.equal(f.mnt[1].nombre,'Mastín');assert.equal(f.mnt[1].cap,97.5);   // sin nombre: el del tipo
  f=F.monturaAnadir(f,{tipo:'',nombre:'Carro',cap:'300.5',desc:'a\nb'}).f;
  assert.equal(f.mnt[2].tipo,'');assert.equal(f.mnt[2].cap,300.5);assert.equal(f.mnt[2].desc,'a\nb');
  assert.equal(F.monturaAnadir(f,{tipo:'',nombre:''}).error,'sin_nombre');
});

test('hay un máximo de monturas y norm sanea lo que llega de fuera',()=>{
  let f=base();for(let i=0;i<9;i++){const r=F.monturaAnadir(f,{tipo:'Poni'});if(r.ok)f=r.f;else assert.equal(r.error,'demasiados');}
  assert.equal(f.mnt.length,F.MAX_MONTURAS);
  const g=F.norm({mnt:[{id:'m',tipo:'Mula',inv:[]},{id:'m',tipo:'raro',cap:-5,nombre:'x'.repeat(200),inv:[{n:'',q:3},{n:'Soga',q:-4,peso:99999,uso:2,ug:9}]},'basura',null]});
  assert.equal(g.mnt.length,2);assert.notEqual(g.mnt[0].id,g.mnt[1].id);
  assert.equal(g.mnt[1].tipo,'');assert.equal(g.mnt[1].cap,0);assert.equal(g.mnt[1].nombre.length,60);
  assert.equal(g.mnt[1].inv.length,1);assert.equal(g.mnt[1].inv[0].q,1);assert.equal(g.mnt[1].inv[0].peso,9999);assert.equal(g.mnt[1].inv[0].ug,2);
  assert.deepEqual(F.norm(JSON.parse(JSON.stringify(g))).mnt,g.mnt);   // norm es idempotente
});

test('pasar objetos a la montura y de vuelta: parcial, completo, con suma y sin pasarse de su capacidad',()=>{
  let f=F.monturaAnadir(base(),{tipo:'Mula',nombre:'Paco'}).f;const m=f.mnt[0].id;
  f=F.monturaPasar(f,m,'i3',4,'a').f;
  assert.equal(f.inventario.find(i=>i.id==='i3').q,6);assert.equal(f.mnt[0].inv[0].q,4);
  assert.equal(F.monturaPasar(f,m,'i2',1,'a').error,'montura_llena');                        // 500 kg no caben en 210
  f=F.monturaPasar(f,m,'i3',99,'a').f;                                                         // el resto de las raciones: se suman a las que ya lleva
  assert.ok(!f.inventario.some(i=>i.id==='i3'));assert.equal(f.mnt[0].inv.length,1);assert.equal(f.mnt[0].inv[0].q,10);
  f=F.monturaPasar(f,m,'i1',3,'a').f;
  const c=F.monturaCarga(f.mnt[0]);assert.equal(c.total,25);assert.equal(c.capacidad,210);assert.equal(c.libre,185);assert.equal(c.lleno,false);
  assert.equal(F.carga(f,{}).total,502);                                                        // lo que lleva la montura ya no pesa al personaje (quedan el yunque y la mochila)
  const id=f.mnt[0].inv.find(i=>i.n==='Ración').id;
  f=F.monturaPasar(f,m,id,3,'de').f;
  assert.equal(f.inventario.find(i=>i.n==='Ración').q,3);assert.equal(f.mnt[0].inv.find(i=>i.n==='Ración').q,7);
  f=F.monturaPasar(f,m,id,7,'de').f;assert.ok(!f.mnt[0].inv.some(i=>i.n==='Ración'));assert.equal(f.inventario.find(i=>i.n==='Ración').q,10);
  assert.equal(F.monturaPasar(f,m,'no-existe',1,'a').error,'no_existe');assert.equal(F.monturaPasar(f,'nada','i1',1,'a').error,'no_existe');
});

test('el peso del compendio manda: opts.peso se copia a la montura y sigue con el objeto',()=>{
  let f=F.monturaAnadir(base(),{tipo:'Poni'}).f;const m=f.mnt[0].id;                           // 112,5 kg
  assert.equal(F.monturaPasar(f,m,'i1',3,'a',{peso:()=>40}).error,'montura_llena');           // 3 × 40 = 120
  f=F.monturaPasar(f,m,'i1',2,'a',{peso:()=>40}).f;assert.equal(f.mnt[0].inv[0].peso,40);
  f=F.monturaPasar(f,m,f.mnt[0].inv[0].id,2,'de').f;assert.equal(f.inventario.find(i=>i.n==='Cuerda').q,3);
});

test('no se pasan el diario ni un contenedor con cosas dentro; un objeto con usos conserva los suyos',()=>{
  let f=F.monturaAnadir(base({inventario:[{id:'dia',n:'Diario de Lyra',q:1,dia:true},{id:'z',n:'Saco',q:1,peso:1},{id:'y',n:'Cosa',q:1,peso:1,en:'z'},{id:'v',n:'Varita',q:1,peso:1,uso:3,ug:1,sint:true,eq:true,sin:true}]}),{tipo:'Mula'}).f;const m=f.mnt[0].id;
  assert.equal(F.monturaPasar(f,m,'dia',1,'a').error,'simbolico');assert.equal(F.monturaPasar(f,m,'z',1,'a').error,'contiene');
  f=F.monturaPasar(f,m,'y',1,'a').f;assert.ok(!f.inventario.some(i=>i.id==='y'));                // sale del contenedor al pasarlo
  f=F.monturaPasar(f,m,'v',1,'a').f;const v=f.mnt[0].inv.find(i=>i.n==='Varita');
  assert.equal(v.uso,3);assert.equal(v.ug,1);assert.equal(v.sint,true);
  assert.ok(!f.inventario.some(i=>i.n==='Varita'));                                           // desequipada y sin sintonía: ya no la lleva
  f=F.monturaPasar(f,m,v.id,1,'de').f;const w=f.inventario.find(i=>i.n==='Varita');
  assert.equal(w.ug,1);assert.equal(w.eq,false);assert.equal(w.sin,false);
});

test('editar la montura: nombre, descripción, tipo y capacidad (solo las propias)',()=>{
  let f=base();f=F.monturaAnadir(f,{tipo:'Mula',nombre:'Paco'}).f;f=F.monturaAnadir(f,{tipo:'',nombre:'Carro',cap:100}).f;const [a,b]=f.mnt;
  assert.equal(F.monturaEditar(f,a.id,'nombre','').error,'sin_nombre');
  assert.equal(F.monturaEditar(f,a.id,'nombre','Trueno').f.mnt[0].nombre,'Trueno');
  assert.equal(F.monturaEditar(f,a.id,'desc','Gris\ncon manchas').f.mnt[0].desc,'Gris\ncon manchas');
  assert.equal(F.monturaEditar(f,a.id,'cap',5).error,'invalido');                              // la capacidad de las del manual no se toca
  assert.equal(F.monturaEditar(f,b.id,'cap',1000).f.mnt[1].cap,1000);
  assert.equal(F.monturaEditar(f,a.id,'tipo','Elefante').f.mnt[0].cap,660);
  assert.equal(F.monturaEditar(f,a.id,'tipo','').f.mnt[0].tipo,'');                            // pasa a personalizada y conserva la capacidad
  assert.equal(F.monturaEditar(f,a.id,'raro','x').error,'invalido');
});

test('imagen de la montura: se guarda aparte, se valida y se va con la montura',()=>{
  let f=F.monturaAnadir(base(),{tipo:'Camello'}).f;const id=f.mnt[0].id;
  f=F.monturaImg(f,id,IMG).f;assert.equal(f.mntImg[id],IMG);assert.ok(!('img' in f.mnt[0]));
  assert.equal(F.monturaImg(f,id,'data:image/png;base64,'+'A'.repeat(300000)).error,'demasiado_grande');
  assert.equal(F.norm({...f,mntImg:{[id]:'javascript:alert(1)'}}).mntImg[id],undefined);
  assert.deepEqual(F.norm({...f,mntImg:{fantasma:IMG}}).mntImg,{});
  assert.deepEqual(F.monturaImg(f,id,'').f.mntImg,{});
  f=F.monturaQuitar(f,id).f;assert.deepEqual(f.mntImg,{});
});

test('quitar una montura devuelve al inventario todo lo que llevaba',()=>{
  let f=F.monturaAnadir(base(),{tipo:'Mula'}).f;const m=f.mnt[0].id;
  f=F.monturaPasar(f,m,'i3',10,'a').f;f=F.monturaPasar(f,m,'i1',3,'a').f;assert.equal(f.inventario.length,2);
  f=F.monturaQuitar(f,m).f;
  assert.equal(f.mnt.length,0);assert.equal(f.inventario.find(i=>i.n==='Ración').q,10);assert.equal(f.inventario.find(i=>i.n==='Cuerda').q,3);
  assert.equal(F.monturaQuitar(f,m).error,'no_existe');
});

test('personaje de campaña: pasar objetos a la montura pasa por el permiso del inventario y la imagen por el de identidad',()=>{
  assert.equal(F.GRUPO_DE.mnt,'inventario');assert.equal(F.GRUPO_DE.mntImg,'identidad');
  const real=F.norm({...F.monturaAnadir(base(),{tipo:'Mula'}).f,origen:'campana',campana:'c',jugador:'j'});
  const nueva=F.monturaPasar(real,real.mnt[0].id,'i4',1,'a').f;
  const libre=F.cambiar(real,nueva,{rol:'jugador'},{inventario:'libre'});
  assert.ok(libre.ok);assert.deepEqual(libre.aplicados.slice().sort(),['inventario','mnt']);
  const prop=F.cambiar(real,nueva,{rol:'jugador'},{inventario:'propuesta'});
  assert.ok(prop.ok);assert.equal(prop.f.pendientes.length,1);assert.deepEqual(prop.propuestos.slice().sort(),['inventario','mnt']);
  assert.equal(prop.f.mnt[0].inv.length,0);                                                     // lo aprobado no cambia hasta que el máster acepte
  assert.equal(F.vista(prop.f).mnt[0].inv.length,1);                                            // el jugador ve ya su propuesta
  const bloq=F.cambiar(real,nueva,{rol:'jugador'},{inventario:'bloqueado'});assert.equal(bloq.ok,false);
  const img=F.monturaImg(real,real.mnt[0].id,IMG).f;
  assert.deepEqual(F.cambiar(real,img,{rol:'jugador'},{identidad:'libre'}).aplicados,['mntImg']);
});
