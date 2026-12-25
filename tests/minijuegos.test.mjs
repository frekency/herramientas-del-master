// Minijuegos (js/generadores/minijuegos-core.js): núcleo puro, sin navegador.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read} from './lib.mjs';

const W={};new Function('window',read('js/generadores/minijuegos-core.js'))(W);const M=W.Minijuegos;
const gente=(...n)=>n.map(x=>({id:x,n:x}));
const juego=(t,o={})=>M.norm({id:'j',n:'Prueba',fases:[{id:'f',n:'Una',tiradas:[{id:'t',n:'Tirar',...t}]}],...o});

test('los datos dañados se sanean y siempre queda una fase',()=>{
  assert.equal(M.norm(null),null);
  const j=M.norm({n:'  ',clase:'x',meta:-4,tope:'999',fases:[{tiradas:[{dados:'9000d9',h:'salv:xx',modo:'z',cd:'a',sube:-1}]}]}),t=j.fases[0].tiradas[0];
  assert.equal(j.n,'Minijuego sin nombre');assert.equal(j.clase,'otro');assert.equal(j.meta,0);assert.equal(j.tope,20);
  assert.deepEqual([t.dados,t.h,t.modo,t.cd,t.sube],['1d20','','cd',12,0]);
  assert.equal(M.norm({}).fases.length,1);
  assert.equal(M.lista([{id:'a'},{id:'a'},3]).length,1,'sin repetidos');
});
test('los dados',()=>{
  assert.deepEqual(M.dado('2D6 + 1'),{n:2,d:6,k:1});assert.deepEqual(M.dado('d20'),{n:1,d:20,k:0});
  for(const x of ['','hola','0d6','21d6','1d1','1d101'])assert.equal(M.dado(x),null,x);
});
test('la CD sube con la ronda y tres fallos eliminan',()=>{
  const j=juego({cd:10,sube:2},{tope:3}),t=j.fases[0].tiradas[0],P=M.nueva('c',gente('a','b'));
  for(const [r,c] of [[1,10],[2,12],[3,14]]){P.ronda=r;assert.equal(M.cd(t,r),c);M.apunta(j,P,t,{a:c,b:c-1});}
  assert.deepEqual(P.gente.map(p=>[p.ok,p.no]),[[3,0],[0,3]]);
  assert.ok(M.fuera(j,P.gente[1]));assert.equal(M.estado(j,P).txt,'Solo queda en pie a');
});
test('repetir una tirada en la misma ronda cambia su marca, no suma otra',()=>{
  const j=juego({cd:10}),t=j.fases[0].tiradas[0],P=M.nueva('c',gente('a'));
  M.apunta(j,P,t,{a:4});M.apunta(j,P,t,{a:15});assert.deepEqual([P.gente[0].ok,P.gente[0].no],[1,0]);
});
test('«la más alta»: espera a todos y en empate no gana nadie',()=>{
  const j=juego({modo:'alta'},{meta:1}),t=j.fases[0].tiradas[0],P=M.nueva('c',gente('a','b'));
  M.apunta(j,P,t,{a:9});assert.equal(P.gente[0].ok,0);
  M.apunta(j,P,t,{b:9});assert.deepEqual(P.gente.map(p=>p.ok),[0,0]);
  M.apunta(j,P,t,{b:12});assert.deepEqual(P.gente.map(p=>p.ok),[0,1]);assert.equal(M.estado(j,P).txt,'Gana b');
});
test('lo que no puntúa solo enseña el resultado',()=>{
  const j=juego({cd:10,pts:false}),t=j.fases[0].tiradas[0],P=M.nueva('c',gente('a'));
  M.apunta(j,P,t,{a:3});assert.equal(P.gente[0].no,0);assert.equal(M.salen(j,P,t).a,-1);
});
test('la partida guardada vuelve igual, sin restos de quien ya no está',()=>{
  const j=juego({cd:10}),t=j.fases[0].tiradas[0],P=M.nueva('c',gente('a','b'));P.ronda=2;M.apunta(j,P,t,{a:11,b:2});
  assert.deepEqual(M.partida(JSON.parse(JSON.stringify(P)),j),P);
  M.quita(P,'b');assert.deepEqual(P.res.t.t,{a:11});
  assert.deepEqual(M.partida({...P,fase:99,res:{otra:{r:1,t:{a:1}}}},j).res,{});
});
test('la ventana de mesa: ni notas del máster, ni desenlaces, ni tiradas ocultas; la CD, solo si se pide',()=>{
  const j=M.norm({n:'Cartas',normas:'Se reparte',master:'SECRETO',meta:2,fases:[{n:'Mano',t:'Cartas arriba',tiradas:[{n:'Jugar',cd:17,ok:'BIEN',no:'MAL'},{n:'Trampa',ver:false}]}]}),P=M.nueva('c',gente('Ada'));
  for(const que of ['normas','fase','marcador'])for(const cd of [true,false]){
    const L=M.mesa(j,P,{que,cd,marcador:true}),s=JSON.stringify(L);
    assert.doesNotMatch(s,/SECRETO|BIEN|MAL|Trampa/);assert.equal(/CD 17/.test(s),que==='fase'&&cd);assert.ok(L.every(M.esCapa));assert.match(s,/Ada: 0\/2 aciertos/);
    for(const c of L)assert.ok(c.t&&c.tam>=1&&c.tam<=60&&c.y+c.h<=100);}
  assert.ok(M.cabe('x'.repeat(1500),84,50)<M.cabe('x'.repeat(100),84,50),'un texto largo sale más pequeño');
});
test('los minijuegos de la app están completos y se pueden copiar',()=>{
  const F=read('js/personajes/ficha-core.js'),hab=new Set([...F.slice(F.indexOf('const HABIL='),F.indexOf('const HAB_AB')).matchAll(/\['(\w+)','\w+'\]/g)].map(m=>m[1])),ids=new Set();
  assert.ok(M.MODELOS.length>=9);assert.ok(hab.size===18);
  for(const j of M.MODELOS){
    assert.ok(j.app&&j.normas&&j.master&&j.apuesta&&j.premio&&(j.meta||j.tope),j.n);
    for(const x of [j,...j.fases,...j.fases.flatMap(f=>f.tiradas)]){assert.ok(!ids.has(x.id),'repetido '+x.id);ids.add(x.id);}
    const T=j.fases.flatMap(f=>f.tiradas);assert.ok(T.some(t=>t.pts),j.n+': nada puntúa');
    for(const t of T){assert.ok(t.n&&t.ok,t.id);if(t.h.startsWith('hab:'))assert.ok(hab.has(t.h.slice(4)),t.h);}
    const c=M.copia(j);assert.notEqual(c.id,j.id);assert.ok(!c.app);assert.equal(c.fases[0].tiradas[0].cd,j.fases[0].tiradas[0].cd);
  }
});
test('como nota de la campaña: puzle con sus normas y lo del máster aparte',()=>{
  const n=M.nota(M.MODELOS[0],h=>'['+h+']');assert.equal(n.tipo,'puzzle');assert.match(n.campos.reglas,/\*\*2\. ¡Arriba!\*\*/);assert.match(n.campos.reglas,/\[salv:con\] · CD 10 \(\+2 por ronda\)/);assert.ok(!n.campos.reglas.includes(M.MODELOS[0].master));assert.equal(n.campos.solucion,M.MODELOS[0].master);
});
