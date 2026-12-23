// Modelo jugadores / personajes / grupos (index.html: bloques grupos-core y ficha-core).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const window={};
new Function('window',PAGE.match(/<script id="ficha-core">([\s\S]*?)<\/script>/)[1])(window);
new Function('window',PAGE.match(/<script id="grupos-core">([\s\S]*?)<\/script>/)[1])(window);
const F=window.Ficha,G=window.Grupos;
const lyra=(o={})=>F.norm({id:'base1',nombre:'Lyra',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}],...o});

// Sin copias (tanda B3): un personaje se UNE a una campaña con su id y su progreso (Ficha.unir); el detalle está en personajes-core.test.mjs
const unida=(f,ctx)=>F.unir(f,'c1',{nombreCampana:'Strahd',...ctx}).f;

test('unir a la campaña: la misma entidad pasa a la campaña con su jugador, sin versión base',()=>{
  const b=lyra(),c=unida(b,{jugador:'m1'});
  assert.equal(c.id,b.id);assert.equal(c.origen,'campana');assert.equal(c.base,'');assert.equal(c.campana,'c1');assert.equal(c.jugador,'m1');assert.equal(c.estado,'activo');
  assert.equal(F.unir(c,'c2',{}).error,'otra_campana');                                                // solo en una campaña a la vez
});

test('estado: caído y retirado solo existen en campaña',()=>{
  const b=lyra(),c=unida(b);
  assert.equal(F.cambiarEstado(b,'caido').error,'solo_campana');
  assert.equal(F.cambiarEstado(c,'muerto').error,'estado_invalido');
  const k=F.cambiarEstado(c,'caido').f;assert.equal(k.estado,'caido');assert.ok(k.registro.some(r=>r.a==='estado'));
  assert.equal(F.norm({...b,estado:'caido'}).estado,'activo');                                          // en un libre se ignora
});

test('sustituir: el viejo queda caído con su historial y el nuevo toma al jugador',()=>{
  const viejo=unida(lyra(),{jugador:'m1'}),nuevo=unida(lyra({id:'base2',nombre:'Brun'}));
  const r=F.sustituir([viejo,nuevo],viejo.id,nuevo.id,'caido');
  assert.ok(r.ok);const [v,n]=r.lista;
  assert.equal(v.estado,'caido');assert.equal(v.nombre,'Lyra');assert.equal(n.estado,'activo');assert.equal(n.jugador,'m1');
  assert.equal(F.sustituir([viejo],viejo.id,'zz','caido').error,'no_existe');
});

test('importar y exportar no se llevan lo de la campaña',()=>{
  const c=F.cambiarEstado(unida(lyra(),{jugador:'m1'}),'caido').f;
  const r=F.importar(F.exportar(c));assert.ok(r.ok);
  assert.equal(r.f.origen,'libre');assert.equal(r.f.base,'');assert.equal(r.f.jugador,'');assert.equal(r.f.estado,'activo');
});

test('el modelo de copias ya no existe: sin aCampana ni arbol',()=>{
  assert.equal(F.aCampana,undefined);assert.equal(F.arbol,undefined);
});

test('grupos: sincronizar migra el grupo único y siempre hay uno de jugadores',()=>{
  const l=G.sincronizar([],['p1','p2'],{p1:'Ana',p2:'Bea'});
  assert.equal(l.length,1);assert.equal(l[0].tipo,'jugadores');assert.deepEqual(l[0].miembros.map(m=>m.ref),['p1','p2']);assert.equal(l[0].miembros[0].n,'Ana');
  const m=G.sincronizar(l,['p2','p3'],{p3:'Cai'});                                                      // p1 se borró, p3 es nueva
  assert.deepEqual(m[0].miembros.map(x=>x.ref),['p2','p3']);
  assert.equal(G.sincronizar([{tipo:'rivales',n:'Orcos'}],[],{}).filter(g=>g.tipo==='jugadores').length,1);
});

test('grupos: una tarjeta de jugador no puede estar en dos grupos ni en uno que no es de jugadores',()=>{
  let l=G.sincronizar([],['p1'],{});const orcos=G.crear(l,{n:'Orcos',tipo:'rivales'});l=orcos.lista;
  assert.equal(G.agregar(l,orcos.g.id,{k:'jugador',ref:'p9'}).error,'jugador_en_grupo_no_jugador');
  assert.equal(G.agregar(l,l[0].id,{k:'jugador',ref:'p1'}).error,'ya_esta');
  assert.equal(G.mover(l,l[0].miembros[0].id,orcos.g.id).error,'jugador_en_grupo_no_jugador');
  const r=G.agregar(l,orcos.g.id,{k:'criatura',ref:'my:Orc',n:'Orco',cant:3});assert.ok(r.ok);assert.equal(r.m.cant,3);
  assert.equal(G.agregar(l,orcos.g.id,{k:'criatura',ref:''}).error,'miembro_invalido');
});

test('grupos: borrar protege al último de jugadores y a los grupos con jugadores',()=>{
  let l=G.sincronizar([],['p1'],{});
  assert.equal(G.borrar(l,l[0].id).error,'ultimo_jugadores');
  const o=G.crear(l,{n:'Aliados',tipo:'aliados'});l=o.lista;
  assert.ok(G.borrar(l,o.g.id).ok);
});

test('grupos: el jugador lleva un personaje y se sabe quién lleva cada uno',()=>{
  let l=G.sincronizar([],['p1'],{});const mid=l[0].miembros[0].id;
  l=G.asignarPj(l,mid,'ficha1').lista;
  assert.equal(G.dueno(l,'ficha1').m.id,mid);assert.equal(G.dueno(l,'otra'),null);
  assert.equal(G.asignarPj(l,'nada','x').error,'no_existe');
  assert.equal(G.asignarPj(l,mid,'').lista[0].miembros[0].pj,'');
});

test('grupos: con cuenta (uid), quien lleva el personaje sale del dueño de la ficha',()=>{
  let l=G.sincronizar([],['p1','p2'],{});
  l=l.map(g=>({...g,miembros:g.miembros.map(m=>m.ref==='p1'?{...m,uid:'u-ana',usuario:'ana'}:m)}));
  l=G.normLista(l);
  const ana=l[0].miembros.find(m=>m.ref==='p1'),bea=l[0].miembros.find(m=>m.ref==='p2');
  assert.equal(ana.uid,'u-ana');assert.equal(bea.uid,undefined);                                          // el uid se conserva al sanear; sin cuenta no hay campo
  assert.equal(G.dueno(l,{id:'f1',dueno:'u-ana'}).m.id,ana.id);                                          // la ficha entera, con su dueño
  assert.equal(G.dueno(l,'f1','u-ana').m.id,ana.id);                                                     // o el id y el dueño aparte
  assert.equal(G.dueno(l,'f1'),null);                                                                    // solo con el id no se sabe
  assert.equal(G.dueno(l,{id:'f1',dueno:'u-nadie'}),null);
  l=G.asignarPj(l,bea.id,'f2').lista;
  assert.equal(G.dueno(l,{id:'f2',dueno:''}).m.id,bea.id);                                               // sin cuenta sigue valiendo pj
  assert.equal(G.normMiembro({k:'jugador',ref:'p9',uid:'x'.repeat(200)}).uid.length,60);
});

test('grupos: sanea todo',()=>{
  const l=G.normLista([{id:'a b',n:'x'.repeat(200),tipo:'raro',color:'rojo',miembros:[null,{k:'dragon',ref:'x'},{k:'criatura',ref:'my:Orc',cant:999}]},{id:'g2'},'x']);
  assert.equal(l.length,2);assert.equal(l[0].n.length,40);assert.equal(l[0].tipo,'neutral');assert.equal(l[0].color,G.COLOR.neutral);
  assert.equal(l[0].miembros.length,1);assert.equal(l[0].miembros[0].cant,40);
  assert.match(l[0].id,/^g[a-z0-9]+$/);
});

test('grupos: aFilas pasa un grupo rival a filas de encuentro y avisa de lo que no se resuelve',()=>{
  let l=G.crear([],{n:'Bandidos',tipo:'rivales'});const gid=l.g.id;l=l.lista;
  for(const m of [{k:'criatura',ref:'my:Bandido',n:'Bandido',cant:4},{k:'pnj',ref:'n1',n:'Jefe'},{k:'pj',ref:'f9',n:'Renegado'}])l=G.agregar(l,gid,m).lista;
  const r=G.aFilas(l[0],m=>m.ref==='n1'?null:{tpl:m.k==='criatura'?m.ref:null,name:m.n,maxHp:11,ac:12});
  assert.equal(r.filas.length,2);assert.equal(r.filas[0].cant,4);assert.equal(r.filas[0].fname,'Bandidos');assert.equal(r.filas[1].pj,true);
  assert.equal(r.fallan.length,1);assert.equal(r.fallan[0].k,'pnj');
});

test('«Jugadores» no se acumula: id fijo al crearse y los repetidos se funden en uno',()=>{
  const a=G.sincronizar([],[],{}),b=G.sincronizar([],[],{});
  assert.equal(a[0].id,b[0].id);                                   // dos dispositivos vacíos crean el mismo grupo
  const dup=[{id:'x1',n:'Jugadores',tipo:'jugadores',miembros:[{k:'jugador',ref:'p1',n:'Ana'}]},{id:'x2',n:'Jugadores',tipo:'jugadores',miembros:[{k:'jugador',ref:'p2',n:'Luis'}]},{id:'x3',n:'Jugadores',tipo:'jugadores',miembros:[]},{id:'r1',n:'Rivales',tipo:'rivales',miembros:[]}];
  const l=G.sincronizar(dup,['p1','p2'],{p1:'Ana',p2:'Luis'});
  assert.equal(l.filter(g=>g.tipo==='jugadores').length,1);
  assert.equal(l.find(g=>g.tipo==='jugadores').miembros.length,2);  // nadie se pierde
  assert.ok(l.some(g=>g.id==='r1'));                               // los demás grupos no se tocan
  assert.deepEqual(G.sincronizar(l,['p1','p2'],{}).map(g=>g.id),l.map(g=>g.id));   // estable: sincronizar otra vez no cambia nada
});

test('grupos: la nota de cada grupo se localiza por campos.grupo y su id sale del del grupo',()=>{
  assert.equal(G.idNota('g-jugadores'),'ng_g-jugadores');
  assert.equal(G.idNota('g'.repeat(40)).length,40);
  assert.equal(G.idNota('abc'),G.idNota('abc'));                   // dos dispositivos que la crean a la vez escriben la misma nota
  const j=G.sincronizar([],[],{})[0];
  assert.deepEqual(G.notaNueva(j),{id:'ng_g-jugadores',tipo:'grupo',nombre:'Jugadores',campos:{grupo:'g-jugadores',ver:true}});
  const r=G.normGrupo({id:'r1',n:'Cuervos',tipo:'rivales'});
  assert.equal(G.notaNueva(r).campos.ver,false);                   // solo los de jugadores nacen publicando su ubicación
  const n=(id,grupo,creado,tipo='grupo')=>({id,tipo,campos:{grupo},creado});
  assert.equal(G.notaDe([n('a','g1',5),n('b','g2',1)],'g2').id,'b');
  assert.equal(G.notaDe([n('a','g1',5)],'g9'),null);
  assert.equal(G.notaDe([n('x','g1',9,'npc')],'g1'),null);          // solo las de tipo «grupo»
  assert.equal(G.notaDe([n('nueva','g1',9),n('vieja','g1',2),n('media','g1',5)],'g1').id,'vieja');   // dos del mismo grupo: la más antigua
  assert.equal(G.notaDe([n('b','g1',3),n('a','g1',3)],'g1').id,'a');                                  // a igual fecha, la de menor id
  assert.equal(G.notaDe(null,'g1'),null);
});

test('transportes: los del catálogo traen su perfil, los propios se nombran y hay un máximo',()=>{
  assert.ok(G.TRANSPORTES.every(t=>t.ca>0&&t.pg>0&&t.vel&&t.tam>=1&&t.cap>=0));
  let r=G.transporteAnadir([],{tipo:'Velero',n:'La Gaviota'});assert.ok(r.ok);
  assert.deepEqual(r.t,{id:r.t.id,n:'La Gaviota',tipo:'Velero',ca:15,pg:300,pgMax:300,ud:15,vel:'6 m',tam:6,plazas:40,cap:100000,desc:r.t.desc});
  assert.equal(G.transporteAnadir(r.lista,{tipo:'',n:' '}).error,'sin_nombre');
  let l=r.lista;for(let i=0;i<9;i++){const x=G.transporteAnadir(l,{tipo:'',n:'Trasto '+i});if(x.ok)l=x.lista;else assert.equal(x.error,'demasiados');}
  assert.equal(l.length,G.MAX_TRANSPORTES);assert.equal(new Set(l.map(t=>t.id)).size,l.length);
  assert.equal(G.transporteQuitar(l,r.t.id).length,G.MAX_TRANSPORTES-1);
});

test('transportes: el saneado limita, reparte ids y es idempotente',()=>{
  const l=G.normTransportes([{id:'a',tipo:'Carro',pg:99,ca:-4},{id:'a',n:'x'.repeat(200),tipo:'raro',pgMax:10,pg:-3,tam:99,plazas:0},null,7]);
  assert.equal(l.length,2);assert.notEqual(l[0].id,l[1].id);assert.deepEqual([l[0].n,l[0].pg,l[0].pgMax,l[0].ca],['Carro',27,27,0]);
  assert.deepEqual([l[1].tipo,l[1].pg,l[1].tam,l[1].plazas,l[1].n.length],['',0,12,0,60]);
  assert.deepEqual(G.normTransportes(JSON.parse(JSON.stringify(l))),l);assert.deepEqual(G.normTransportes('no'),[]);
});

test('transportes: editar, encontrarlos y fijar sus PG desde el combate',()=>{
  const {lista,t}=G.transporteAnadir([],{tipo:'Carro'}),ed=(l,c,v)=>G.transporteEditar(l,t.id,c,v);
  const a=ed(lista,'pgMax','40').lista;assert.deepEqual([a[0].pg,a[0].pgMax],[40,40]);           // intacto, sigue intacto
  assert.equal(ed(a,'vel','15').lista[0].vel,'15 m');assert.equal(ed(a,'pg','').error,'invalido');assert.equal(ed(a,'raro',1).error,'invalido');
  assert.equal(G.transporteEditar(a,'zz','pg',1).error,'no_existe');
  const nota={id:'n1',tipo:'grupo',campos:{ver:true,transportes:a}};
  assert.equal(G.transporteDe([nota],'n1',t.id).t.n,'Carro');assert.equal(G.transporteDe([{...nota,id:'pub_n1'}],'n1',t.id).nota.id,'pub_n1');
  assert.equal(G.transporteDe([nota],'n1','zz'),null);assert.equal(G.transporteDe([nota],'n2',t.id),null);assert.equal(G.transporteDe(null,'n1',t.id),null);
  const r=G.fijarPGTransporte(nota,t.id,12);assert.equal(r.campos.transportes[0].pg,12);assert.equal(r.campos.ver,true);assert.equal(nota.campos.transportes[0].pg,40,'la nota no se toca');
  assert.equal(G.fijarPGTransporte(nota,t.id,-9).campos.transportes[0].pg,0);assert.equal(G.fijarPGTransporte(null,t.id,1).ok,false);
});
