// Monturas y transportes en el mapa táctico (js/combate/mapas-tacticos-core.js): subir, bajar, moverse juntos y pasar de mapa. Lógica pura, sin navegador.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read} from './lib.mjs';

const W={};for(const f of ['objetos-mapa-core','mapa-vivo-core','plano-core','niebla-core','mapas-tacticos-core','partida-core']){new Function('window',read(`js/combate/${f}.js`))(W);Object.assign(globalThis,W);}   // en la página, los núcleos se ven entre sí por window
const M=W.MapasTacticos;
// dos personajes, un orco, un poni (2 × 2, una plaza) en (3, 3) y un carro (3 × 3, cuatro plazas) en (12, 3)
const tam=c=>c.mnt?c.mnt.tam:1;
const estado=plano=>{const s={factions:[{id:'p',pc:true},{id:'a'},{id:'e'}],creatures:[{id:'lyra',factionId:'p',fid:'f1',init:9},{id:'borin',factionId:'p',fid:'f2',init:5},{id:'orco',factionId:'e',init:7},
    {id:'poni',factionId:'a',init:9,mnt:{t:'m',fid:'f1',mid:'q1',plazas:1,tam:2,sp:'12 m'}},{id:'carro',factionId:'a',init:1,mnt:{t:'t',nid:'n1',mid:'q2',plazas:4,tam:3,sp:'9 m'}}],order:['lyra','poni','orco','borin','carro']};
  M.norm(s);M.ponerMapa(s,'m1',{cols:20,filas:15,plano:plano||null});M.colocar(s,'m1','poni',3,3,2);M.colocar(s,'m1','carro',12,3,3);return s;};
const de=(s,id)=>s.creatures.find(c=>c.id===id),pos=(s,id)=>({...de(s,id).pos});
// ¿va `a` dentro de la huella de `b`? solo: aunque no vaya montado
const en=(s,a,b,solo)=>{const c=de(s,a),j=de(s,b);return (solo||c.mont===b)&&c.pos.x>=j.pos.x&&c.pos.y>=j.pos.y&&c.pos.x<j.pos.x+j.mnt.tam&&c.pos.y<j.pos.y+j.mnt.tam;};
const monta=(s,a,b)=>{const j=de(s,b);M.colocar(s,'m1',a,j.pos.x,j.pos.y);const r=M.montar(s,'m1',a,b);assert.ok(r.ok,r.error);};

test('montar: hace falta sitio, plaza y estar al lado; una montura no se monta en otra',()=>{
  const s=estado();M.colocar(s,'m1','lyra',8,8);
  assert.equal(M.montar(s,'m1','lyra','poni').ok,false,'está lejos');M.colocar(s,'m1','lyra',5,4);
  assert.equal(M.montar(s,'m1','lyra','orco').ok,false);assert.equal(M.montar(s,'m1','carro','poni').ok,false);
  assert.ok(M.montar(s,'m1','lyra','poni').ok);assert.ok(en(s,'lyra','poni'));assert.equal(M.montar(s,'m1','lyra','poni').ok,false,'ya va en ella');
  M.colocar(s,'m1','borin',2,3);assert.equal(M.montar(s,'m1','borin','poni').ok,false,'solo una plaza');assert.deepEqual(M.jinetes(s,'poni').map(c=>c.id),['lyra']);
  assert.deepEqual(M.verificar(s),[]);
});
test('mover la montura lleva al jinete, y mover al jinete mueve la montura; en su huella, cambia de sitio',()=>{
  const s=estado();monta(s,'lyra','poni');const p=pos(s,'lyra');
  M.colocar(s,'m1','poni',6,3,2);assert.deepEqual(pos(s,'lyra'),{x:p.x+3,y:p.y});assert.equal(de(s,'lyra').dir,90);assert.equal(de(s,'poni').dir,90);
  assert.equal(M.destino(s,'m1','lyra',7,4,1).modo,'asiento');M.colocar(s,'m1','lyra',7,4);assert.deepEqual(pos(s,'poni'),{x:6,y:3},'la montura no se mueve');
  const r=M.colocar(s,'m1','lyra',7,9);assert.equal(r.movido,'poni');assert.deepEqual(r.pos,{x:7,y:9});assert.deepEqual(pos(s,'poni'),{x:6,y:8});assert.equal(de(s,'lyra').dir,180);
  M.colocar(s,'m1','lyra',0,9);assert.deepEqual(pos(s,'poni'),{x:0,y:8},'la huella no se sale del tablero');assert.ok(en(s,'lyra','poni'));
  M.girar(s,'m1',['poni'],0);assert.equal(de(s,'lyra').dir,0);M.girar(s,'m1','lyra',45);assert.equal(de(s,'poni').dir,0,'el jinete se gira solo');
});
test('de un transporte se baja quien se mueve fuera; el transporte lleva a todos',()=>{
  const s=estado();monta(s,'lyra','carro');monta(s,'borin','carro');assert.notDeepEqual(pos(s,'lyra'),pos(s,'borin'),'cada uno en su casilla');
  M.colocar(s,'m1','carro',10,10,3);assert.ok(en(s,'lyra','carro')&&en(s,'borin','carro'));
  M.colocar(s,'m1','lyra',5,5);assert.ok(!('mont' in de(s,'lyra')));assert.deepEqual(pos(s,'lyra'),{x:5,y:5});assert.deepEqual(pos(s,'carro'),{x:10,y:10});
  assert.deepEqual(M.desmontar(s,'m1','borin').bajados,['borin']);assert.ok(!('mont' in de(s,'borin'))&&!en(s,'borin','carro',true));assert.deepEqual(M.verificar(s),[]);
});
test('con paredes: la montura no se mete donde no cabe y quien baja lo hace por donde hay paso',()=>{
  let p=W.Plano.habitacion(W.Plano.vacio(),2,2,4,4);const s=estado(p);monta(s,'lyra','poni');
  M.colocar(s,'m1','lyra',5,3);assert.deepEqual(pos(s,'poni'),{x:4,y:3},'pegada a la pared, sin cruzarla');
  M.desmontar(s,'m1',['lyra']);const q=pos(s,'lyra');assert.ok(q.x>=2&&q.x<6&&q.y>=2&&q.y<6,'dentro de la sala');
});
test('pasar de mapa, huir y quitar del tablero: juntos y sin que nadie quede en una montura que no está',()=>{
  const s=estado();monta(s,'lyra','poni');monta(s,'borin','carro');const {id}=M.crear(s,{nombre:'Otro'});M.ponerMapa(s,id,{cols:12,filas:12});
  const r=M.pasar(s,{desde:'m1',hasta:id,ids:['lyra'],tamDe:tam});assert.deepEqual([...r.movidos].sort(),['lyra','poni']);
  M.enfocar(s,id);assert.equal(de(s,'lyra').mont,'poni');assert.ok(en(s,'lyra','poni'));assert.ok(!('dir' in de(s,'lyra')));
  assert.deepEqual([...M.quitarPos(s,id,['poni']).quitadas].sort(),['lyra','poni']);assert.ok(!('mont' in de(s,'lyra')));
  M.enfocar(s,'m1');M.mover(s,{desde:'m1',hasta:id,ids:['borin']});assert.ok(de(s,'carro'),'el transporte se queda');assert.ok(!('mont' in s.mapasDormidos[id].creatures.find(c=>c.id==='borin')));
  const t=estado();monta(t,'lyra','carro');M.huir(t,{mapa:'m1',ids:['carro']});assert.deepEqual(t.huidas.map(c=>c.id).sort(),['carro','lyra']);assert.ok(t.huidas.every(c=>!('mont' in c)));
  const u=estado();monta(u,'lyra','poni');const q=M.quitarCriaturas(u,['poni']);assert.ok(!('mont' in q.creatures.find(c=>c.id==='lyra')));assert.equal(de(u,'lyra').mont,'poni','sin tocar el mapa que recibe');
});
test('de la exploración al combate y vuelta: montados, y la montura donde estaba',()=>{
  const s=estado();M.explorar(s,'m1');monta(s,'lyra','poni');const p=pos(s,'poni'),{id}=M.crear(s,{});M.ponerMapa(s,id,{cols:12,filas:12});
  assert.ok(M.llevar(s,{desde:'m1',hasta:id,ids:['lyra'],tamDe:tam}).ok);const d=s.mapasDormidos[id],j=d.creatures.find(c=>c.id==='poni'),l=d.creatures.find(c=>c.id==='lyra');assert.equal(l.mont,'poni');assert.ok(j.pos&&l.pos);
  M.llevar(s,{desde:id,hasta:'m1',ids:['poni'],tamDe:tam});assert.deepEqual(pos(s,'poni'),p);assert.ok(en(s,'lyra','poni'));
});
test('lo guardado se sanea y vuelve igual: norm es idempotente y la partida conserva los campos nuevos',()=>{
  const s=estado();monta(s,'lyra','poni');Object.assign(de(s,'lyra'),{dir:-90,vosc:4,vciega:2,valc:9,vang:500,luz:'sorda'});M.norm(s);
  const c=de(s,'lyra');assert.deepEqual([c.dir,c.vang,c.mont,c.luz],[270,360,'poni','sorda']);const a=JSON.stringify(s);M.norm(s);assert.equal(JSON.stringify(s),a);
  const f=W.Partida.norm(JSON.parse(JSON.stringify(W.Partida.foto(s,s.factions))));assert.deepEqual(f.creatures,JSON.parse(JSON.stringify(s.creatures)));
  de(s,'borin').mont='nadie';de(s,'orco').mont='poni';de(s,'carro').mnt={t:'x'};de(s,'borin').dir='n';M.norm(s);
  assert.ok(!('mont' in de(s,'borin'))&&!('mont' in de(s,'orco'))&&!('mnt' in de(s,'carro'))&&!('dir' in de(s,'borin')),'montura inexistente, sin plaza, mal hecha');
  M.quitarMapa(s,'m1');assert.ok(s.creatures.every(c=>!('mont' in c)));
});
