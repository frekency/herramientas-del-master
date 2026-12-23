// Explorar y combatir en el mismo mapa: la niebla de guerra (js/combate/niebla-core.js), quién se queda fuera de un combate y el hueco de los personajes en la mesa. Lógica pura, sin navegador.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {ROOT} from './lib.mjs';

const W={},read=f=>readFileSync(path.join(ROOT,f),'utf8');
new Function('window',read('js/combate/niebla-core.js'))(W);globalThis.Niebla=W.Niebla;   // en la página, los núcleos se ven entre sí por window
new Function('window',read('js/combate/mapas-tacticos-core.js'))(W);
const N=W.Niebla,M=W.MapasTacticos;
const estado=(cols=20,filas=15)=>{const s={factions:[{id:'p',pc:true},{id:'e'}],creatures:[{id:'pj',factionId:'p',init:3},{id:'orco',factionId:'e',init:18}],order:['orco','pj']};M.norm(s);M.ponerMapa(s,'m1',{cols,filas,niebla:N.nueva(cols,filas)});return s;};

test('destapar y tapar zonas, sin tocar la niebla que se recibe',()=>{
  const a=N.nueva(13,7),b=N.rect(a,4,3,2,1);
  assert.equal(N.descubiertas(a),0);assert.equal(N.descubiertas(b),9,'las esquinas valen en cualquier orden');
  assert.equal(N.descubiertas(N.rect(b,3,2,3,2,false)),8);
  assert.equal(N.descubiertas(N.rect(a,-5,-5,99,99)),91,'se recorta al tablero');
  assert.equal(N.descubiertas(N.todo(b,false)),0);
});
test('una criatura está tapada si lo está toda su huella, y nunca sin niebla',()=>{
  const n=N.rect(N.nueva(13,7),2,1,4,3);
  assert.ok(N.tapada(n,0,0,2));assert.ok(!N.tapada(n,1,0,2));
  assert.ok(!N.tapada({...n,on:false},0,0));assert.ok(!N.tapada(null,0,0));
});
test('la niebla se sanea y conserva lo descubierto al cambiar la cuadrícula',()=>{
  const n=N.rect(N.nueva(13,7),2,1,4,3);
  assert.equal(N.norm(n,13,7).v,n.v);assert.equal(N.descubiertas(N.norm(n,20,3)),6,'las filas que caben');
  assert.equal(N.norm({v:3},5,5),null);assert.equal(N.descubiertas(N.norm({v:'<x>'},5,5)),0);
});
test('un personaje despeja a su alrededor al colocarse; un enemigo, no',()=>{
  const s=estado();
  M.colocar(s,'m1','orco',10,7);assert.equal(N.descubiertas(s.mapa.niebla),0);
  M.colocar(s,'m1','pj',5,5);const k=N.descubiertas(s.mapa.niebla);assert.ok(k>40&&N.visto(s.mapa.niebla,9,5)&&!N.visto(s.mapa.niebla,10,5));
  M.colocar(s,'m1','pj',12,5);assert.ok(N.descubiertas(s.mapa.niebla)>k&&N.visto(s.mapa.niebla,5,5),'lo explorado sigue descubierto');
  const t=estado();t.mapa.niebla.r=0;M.autoColocar(t,'m1');assert.equal(N.descubiertas(t.mapa.niebla),0,'con visión 0 solo destapa el máster');
});
test('un mapa sin niebla conserva su forma de siempre y normalizar es idempotente',()=>{
  const s=estado();M.colocar(s,'m1','pj',5,5);const a=JSON.stringify(s);M.norm(s);assert.equal(JSON.stringify(s),a);
  M.ponerMapa(s,'m1',{niebla:null});assert.ok(!('niebla' in s.mapa));assert.deepEqual(M.verificar(s),[]);
});
test('«fuera» del combate: solo con el combate en marcha, al final del orden, y no viaja a otro mapa',()=>{
  const s=estado();s.creatures[1].fuera=true;M.norm(s);assert.ok(!('fuera' in s.creatures[1]),'sin combate no hay nadie fuera');
  s.active=true;s.creatures[1].fuera=true;M.norm(s);assert.equal(s.creatures[1].fuera,true);
  const {id}=M.crear(s,{nombre:'Otro'});M.mover(s,{desde:'m1',hasta:id,ids:['orco']});assert.ok(!('fuera' in s.mapasDormidos[id].creatures[0]));
});
test('en la mesa, los personajes son solo su hueco salvo que se pida la ficha',()=>{
  const s=estado();assert.ok(!('mesaPJ' in s.mapasTacticos[0]));
  assert.equal(M.ajustarMesaVista(s,'m1',{hueco:false}).hueco,false);M.norm(s);assert.equal(s.mapasTacticos[0].mesaPJ,true);
  assert.equal(M.ajustarMesaVista(s,'m1',{hueco:true}).hueco,true);assert.ok(!('mesaPJ' in s.mapasTacticos[0]));
});
