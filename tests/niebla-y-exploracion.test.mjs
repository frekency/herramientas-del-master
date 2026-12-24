// Explorar y combatir en el mismo mapa: la niebla de guerra (js/combate/niebla-core.js), quién se queda fuera de un combate y el hueco de los personajes en la mesa. Lógica pura, sin navegador.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {ROOT} from './lib.mjs';

const W={},read=f=>readFileSync(path.join(ROOT,f),'utf8');
new Function('window',read('js/combate/niebla-core.js'))(W);globalThis.Niebla=W.Niebla;   // en la página, los núcleos se ven entre sí por window
new Function('window',read('js/combate/objetos-mapa-core.js'))(W);new Function('window',read('js/combate/mapa-vivo-core.js'))(W);new Function('window',read('js/combate/plano-core.js'))(W);globalThis.Plano=W.Plano;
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
// una sala cerrada de 5 × 5 (10..14, 2..6) con puerta y ventana en un tablero de 20 × 9, y un personaje fuera
const conSala=(tipo='p',e=0)=>{
  const P=W.Plano,s={factions:[{id:'p',pc:true},{id:'e'}],creatures:[{id:'pj',factionId:'p',init:3},{id:'orco',factionId:'e',init:18}],order:['orco','pj']};M.norm(s);
  M.ponerMapa(s,'m1',{cols:20,filas:9,niebla:{...N.nueva(20,9),r:N.RMAX},plano:P.pon(P.habitacion(P.vacio(),10,2,5,5),[tipo,10,4,10,5,e])});M.colocar(s,'m1','orco',12,4);return s;};
const quien=(s,id)=>s.creatures.find(c=>c.id===id);
test('una habitación cerrada no se ve hasta abrir la puerta o acercarse a la ventana',()=>{
  const s=conSala(),o=quien(s,'orco');M.colocar(s,'m1','pj',5,4);M.colocar(s,'m1','pj',8,4);assert.ok(!N.visto(s.mapa.niebla,12,4)&&M.tapada(s,s,o));
  M.cambiaPlano(s,'m1',p=>W.Plano.cambia(p,p.m.findIndex(a=>a[0]==='p'),{e:1}));assert.ok(N.visto(s.mapa.niebla,12,4)&&!M.tapada(s,s,o));
  const v=conSala('v');M.colocar(v,'m1','pj',4,4);assert.ok(!N.visto(v.mapa.niebla,12,4),'de lejos, por la ventana no se ve');
  M.colocar(v,'m1','pj',5,4);M.colocar(v,'m1','pj',8,4);assert.ok(N.visto(v.mapa.niebla,12,4)&&!M.tapada(v,v,quien(v,'orco')));
});
test('se mira hacia donde se anda: lo de detrás deja de verse y sigue explorado; al girarse, vuelve',()=>{
  const s=conSala(),pj=quien(s,'pj'),v=(x,y)=>M.vista(s,s).ve[y*20+x];M.colocar(s,'m1','pj',5,4);assert.ok(!('dir' in pj)&&v(2,4)&&v(8,4),'recién puesto ve alrededor');
  M.colocar(s,'m1','orco',2,4);M.colocar(s,'m1','pj',6,4);assert.equal(pj.dir,90);assert.ok(!v(2,4)&&v(8,4)&&v(6,4));assert.ok(N.visto(s.mapa.niebla,2,4)&&M.tapada(s,s,quien(s,'orco')));
  assert.deepEqual(M.girar(s,'m1','pj',-90).giradas,['pj']);assert.equal(pj.dir,270);assert.ok(v(2,4)&&!v(8,4)&&!M.tapada(s,s,quien(s,'orco')));
  M.colocar(s,'m1','pj',7,4,1,{dir:false});assert.equal(pj.dir,270,'conservando la dirección');M.cambiaPlano(s,'m1',p=>({...p,cono:360}));assert.ok(v(8,4),'el cono del mapa');
  M.girar(s,'m1','pj',null);assert.ok(!('dir' in pj));
});
test('al rodear una pared se mira como en el último paso y se descubre lo del camino',()=>{
  const P=W.Plano,s=conSala('p',1);M.colocar(s,'m1','pj',9,4);M.colocar(s,'m1','pj',12,2);assert.ok(N.visto(s.mapa.niebla,14,4),'desde la puerta, el fondo');
  const t=conSala('p',1);M.ponerMapa(t,'m1',{plano:P.pon(P.vacio(),['m',3,0,3,3])});M.colocar(t,'m1','pj',2,0);M.colocar(t,'m1','pj',3,0);assert.equal(quien(t,'pj').dir,0,'rodea por abajo y llega subiendo');
});
test('la luz y los sentidos de cada una: la linterna sorda alumbra hacia donde mira y el alcance limita',()=>{
  const s=conSala(),pj=quien(s,'pj');M.cambiaPlano(s,'m1',p=>({...p,amb:0}));pj.luz='sorda';M.colocar(s,'m1','pj',5,4);M.girar(s,'m1','pj',270);
  const niv=()=>M.vista(s,s).niv;assert.ok(niv()[4*20+1]===2&&niv()[4*20+8]===0);M.girar(s,'m1','pj',90);assert.ok(niv()[4*20+1]===0&&niv()[4*20+8]===2);
  const g=M.GANCHO.sentidos;try{M.GANCHO.sentidos=()=>({tam:1,osc:0,ciega:0,alc:2,ang:360});const ve=M.vista(s,s).ve;assert.ok(ve[4*20+7]&&!ve[4*20+8]);}finally{M.GANCHO.sentidos=g;}
});
test('la luz de una criatura oculta no descubre nada a los jugadores; el máster sí la ve',()=>{
  const s=conSala(),o=quien(s,'orco'),i=2*20+8,v=()=>M.vista(s,s);M.cambiaPlano(s,'m1',p=>({...p,m:[],amb:0}));M.colocar(s,'m1','orco',8,2);Object.assign(o,{luz:'antorcha',oculto:true});M.colocar(s,'m1','pj',3,2);
  assert.ok(!N.visto(s.mapa.niebla,8,2)&&!v().ve[i]&&v().niv[i]===0&&M.tapada(s,s,o));assert.equal(v().todo[i],2,'los niveles de verdad, para el tablero del máster');
  delete o.oculto;M.mira(s,s);assert.ok(N.visto(s.mapa.niebla,8,2)&&v().ve[i]&&v().niv[i]===2);assert.equal(v().todo,v().niv);
  Object.assign(quien(s,'pj'),{luz:'antorcha',oculto:true});assert.equal(v().niv[2*20+3],2,'la de un personaje cuenta siempre');
});
test('en la mesa, los personajes son solo su hueco salvo que se pida la ficha',()=>{
  const s=estado();assert.ok(!('mesaPJ' in s.mapasTacticos[0]));
  assert.equal(M.ajustarMesaVista(s,'m1',{hueco:false}).hueco,false);M.norm(s);assert.equal(s.mapasTacticos[0].mesaPJ,true);
  assert.equal(M.ajustarMesaVista(s,'m1',{hueco:true}).hueco,true);assert.ok(!('mesaPJ' in s.mapasTacticos[0]));
});
