// Personajes y campañas sin copia (js/core/personajes-core.js y Ficha.unir/quitar/enCampana de js/core/ficha-core.js):
// un personaje se une a una campaña sin copiarse, solo a una a la vez, vuelve a libre al quitarlo, y el formato antiguo (camp-fichas-v1) se sigue leyendo.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE,PAGE_RAW,read} from './lib.mjs';

function cargar(ids){
  const window={};
  for(const id of ids){
    const m=PAGE.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)</script>'));
    assert.ok(m,'falta <script id="'+id+'"> en index.html');
    new Function('window',m[1])(window);
  }
  return window;
}
const W=cargar(['ficha-core','personajes-core']);
const F=W.Ficha,P=W.Personajes;
const lyra=(o={})=>F.norm({id:'base1',nombre:'Lyra',dueno:'uid-1',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}],xp:300,...o});
const CTX={nombreCampana:'Strahd',quien:'Máster',ahora:1000};

test('personajes-core está enlazado en index.html y precargado en sw.js',()=>{
  assert.ok(PAGE_RAW.includes('<script id="personajes-core" src="js/core/personajes-core.js"></script>'));
  assert.ok(read('sw.js').includes("'js/core/personajes-core.js'"));
});

test('norm: dueno y campanaR nuevos, y la ficha antigua de campaña sin campanaR sigue valiendo',()=>{
  const f=lyra();assert.equal(f.dueno,'uid-1');assert.equal(f.campanaR,'');
  const v=F.norm({id:'v1',nombre:'Vieja',origen:'campana',campana:'local',estado:'caido'});
  assert.equal(v.origen,'campana');assert.equal(v.campana,'local');assert.equal(v.campanaR,'');assert.equal(v.estado,'caido');
  assert.equal(F.norm({origen:'libre',campanaR:'r1',campana:'c1'}).campanaR,'','una ficha libre no guarda campaña');
  assert.equal(F.norm({}).dueno,'');
});

test('unir no duplica: mismo id y mismo progreso, sin base, con su entrada en el registro',()=>{
  const b=F.dano(lyra(),2).f;
  const r=F.unir(b,{l:'c1',r:'uuid-c1'},CTX);
  assert.equal(r.ok,true);const u=r.f;
  assert.equal(u.id,'base1');assert.equal(u.origen,'campana');assert.equal(u.campana,'c1');assert.equal(u.campanaR,'uuid-c1');
  assert.equal(u.base,'');assert.equal(u.estado,'activo');assert.equal(u.dueno,'uid-1');
  assert.equal(u.hp,b.hp);assert.equal(u.xp,300);assert.deepEqual(u.niveles,b.niveles);
  assert.ok(u.registro.some(x=>x.a==='entra'&&x.d==='Strahd'));
  assert.equal(b.origen,'libre','la ficha de entrada no se toca');
});

test('un id suelto en unir se toma como el local',()=>{
  const u=F.unir(lyra(),'c1',CTX).f;
  assert.equal(u.campana,'c1');assert.equal(u.campanaR,'');
});

test('no puede estar en dos campañas a la vez; volver a unirla a la misma no cambia nada',()=>{
  const u=F.unir(lyra(),{l:'c1',r:'uuid-c1'},CTX).f;
  const otra=F.unir(u,{l:'c2',r:'uuid-c2'},CTX);
  assert.equal(otra.ok,false);assert.equal(otra.error,'otra_campana');assert.match(otra.msg,/otra campaña/);
  const misma=F.unir(u,{l:'c1'},CTX);
  assert.equal(misma.ok,true);assert.equal(misma.f.id,u.id);assert.equal(misma.f.registro.length,u.registro.length);
  const vieja=F.norm({id:'v1',nombre:'Vieja',origen:'campana',campana:'local'});   // formato antiguo: también cuenta como unida
  assert.equal(F.unir(vieja,{l:'c2'},CTX).error,'otra_campana');
  assert.equal(F.unir(lyra(),{},CTX).error,'sin_campana');
});

test('quitar la devuelve a libre con su id y su progreso; las notas del máster no la acompañan',()=>{
  let u=F.unir(lyra(),{l:'c1',r:'uuid-c1'},CTX).f;
  u=F.dmAnotar(u,{tipo:'nota',txt:'Debe un favor'},{...CTX,rol:'dm'}).f;assert.equal(u.dm.length,1);
  u=F.cambiarEstado(u,'retirado',CTX).f;
  const r=F.quitar(u,CTX);
  assert.equal(r.ok,true);const q=r.f;
  assert.equal(q.id,'base1');assert.equal(q.origen,'libre');assert.equal(q.campana,'');assert.equal(q.campanaR,'');
  assert.equal(q.estado,'activo');assert.equal(q.xp,300);assert.equal(q.dueno,'uid-1');assert.deepEqual(q.dm,[]);
  assert.ok(q.registro.some(x=>x.a==='entra')&&q.registro.some(x=>x.a==='sale'));
  assert.equal(F.quitar(lyra(),CTX).error,'solo_campana');
  assert.equal(F.unir(q,{l:'c2'},CTX).ok,true,'ya libre, puede unirse a otra');
});

test('enCampana: por id local o remoto, y nunca una ficha libre',()=>{
  const u=F.unir(lyra(),{l:'c1',r:'uuid-c1'},CTX).f;
  assert.equal(F.enCampana(u,'c1'),true);assert.equal(F.enCampana(u,'uuid-c1'),true);
  assert.equal(F.enCampana(u,{l:'x',r:'uuid-c1'}),true);assert.equal(F.enCampana(u,{l:'c1'}),true);
  assert.equal(F.enCampana(u,'c2'),false);assert.equal(F.enCampana(u,''),false);
  assert.equal(F.enCampana(lyra(),'c1'),false);
  assert.equal(F.enCampana(F.norm({origen:'campana',campana:'local'}),'local'),true,'formato antiguo');
});

test('cambiarEstado y sustituir siguen funcionando con fichas unidas',()=>{
  const a=F.unir(lyra(),{l:'c1'},CTX).f,b=F.unir(lyra({id:'base2',nombre:'Brun'}),{l:'c1'},CTX).f;
  assert.equal(F.cambiarEstado(a,'caido',CTX).f.estado,'caido');
  const s=F.sustituir([a,F.cambiarEstado(b,'retirado',CTX).f],'base1','base2','caido',CTX);
  assert.equal(s.ok,true);assert.equal(s.lista[0].estado,'caido');assert.equal(s.lista[1].estado,'activo');
});

test('importar nunca trae campaña ni dueño',()=>{
  const u=F.unir(lyra(),{l:'c1',r:'uuid-c1'},CTX).f;
  const g=F.importar(F.exportar(u)).f;
  assert.equal(g.origen,'libre');assert.equal(g.campanaR,'');assert.equal(g.dueno,'');
});

test('repartir: unidas a la activa, libres y unidas a otras',()=>{
  const libre=lyra({id:'l1'}),
    activa=F.unir(lyra({id:'a1'}),{l:'c1',r:'uuid-c1'},CTX).f,
    activaR=F.norm({id:'a2',nombre:'Remota',origen:'campana',campana:'otra-local',campanaR:'uuid-c1'}),
    otra=F.unir(lyra({id:'o1'}),{l:'c2'},CTX).f,
    perdida=F.norm({id:'p1',nombre:'Sin campaña',origen:'campana'});
  const r=P.repartir([libre,activa,otra,activaR,perdida,null],{l:'c1',r:'uuid-c1'});
  assert.deepEqual(r.PJC.map(f=>f.id),['a1','a2']);
  assert.deepEqual(r.PJ.map(f=>f.id),['l1']);
  assert.deepEqual(r.PJX.map(f=>f.id),['o1','p1']);
  assert.equal(r.PJC[0],activa,'no copia las fichas');
  assert.deepEqual(P.repartir([libre,activa],'c1').PJC.map(f=>f.id),['a1'],'id suelto');
  const sin=P.repartir([libre,activa],null);assert.deepEqual(sin.PJC,[]);assert.deepEqual(sin.PJX.map(f=>f.id),['a1']);
  assert.deepEqual(P.repartir(undefined,'c1'),{PJC:[],PJ:[],PJX:[]});
});

test('formato antiguo: las fichas de camp-fichas-v1 sin campanaR quedan unidas a la campaña dada',()=>{
  const viejas=[{id:'v1',nombre:'A',origen:'campana',campana:'local'},{id:'v2',nombre:'B'},
    {id:'n1',nombre:'C',origen:'campana',campana:'c9',campanaR:'uuid-c9'},'basura',null];
  const antes=JSON.stringify(viejas);
  const r=P.desdeFormatoAntiguo(viejas,'c1');
  assert.equal(JSON.stringify(viejas),antes,'no toca la lista original');
  assert.deepEqual(r.map(f=>[f.id,f.origen,f.campana]),[['v1','campana','c1'],['v2','campana','c1'],['n1','campana','c9']]);
  assert.equal(r[2],viejas[2],'la de formato nuevo se deja tal cual');
  const norm=r.map(F.norm);
  assert.deepEqual(P.repartir(norm,{l:'c1'}).PJC.map(f=>f.id),['v1','v2']);
  assert.deepEqual(P.desdeFormatoAntiguo(null,'c1'),[]);
});
