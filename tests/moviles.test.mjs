// Los móviles de los jugadores: las notas de cada uno (js/solo-app/moviles-core.js) y la entrega de su clave (js/mando/llave.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAX_NOTAS,porVer,responde,vistas,envia,leida,norm,notasDe,retira,sinLeer} from '../js/solo-app/moviles-core.js';
import {abreCon,cierraPara,parLlaves,valePub} from '../js/mando/llave.js';

const SEC='A'.repeat(22);
test('una nota llega solo a quien va dirigida, y no dice a quién más',()=>{
  let S=envia(norm({sala:SEC}),{para:['lia','thor'],t:'Sello',x:'Es el de tu padre'},5);S=envia(S,{para:['thor'],x:'Lía te oculta algo'},6);
  assert.deepEqual(notasDe(S,'lia').map(n=>n.t),['Sello']);assert.equal(notasDe(S,'thor').length,2);assert.equal(notasDe(S,'otro').length,0);
  assert.ok(!/thor|oculta|para/.test(JSON.stringify(notasDe(S,'lia'))));
});
test('leída: solo la marca quien la recibe, y retirarla la quita',()=>{
  const S=envia(norm(null),{para:['lia'],x:'Hola'},5),id=S.m[0].id;
  assert.equal(leida(S,'thor',[id],9),S);const T=leida(S,'lia',[id],9);
  assert.equal(sinLeer(S,'lia'),1);assert.equal(sinLeer(T,'lia'),0);assert.equal(T.m[0].visto.lia,9);assert.equal(leida(T,'lia',[id],12),T);assert.equal(notasDe(retira(T,id),'lia').length,0);
});
test('sin destinatario o sin nada que decir no hay nota; lo guardado se sanea y tiene tope',()=>{
  const S=norm(null);assert.equal(envia(S,{para:[],x:'a'},1),null);assert.equal(envia(S,{para:['a'],x:'  '},1),null);
  assert.deepEqual(norm({sala:'corta',j:{a:SEC,b:'mal','c d':SEC},m:[null,{para:'x'}]}),{sala:'',j:{a:SEC},m:[]});
  let T=S;for(let i=0;i<MAX_NOTAS+5;i++)T=envia(T,{para:['a'],x:'n'+i},i);assert.equal(T.m.length,MAX_NOTAS);assert.equal(T.m.at(-1).sec[0].x,'n'+(MAX_NOTAS+4));
  assert.deepEqual(norm(JSON.parse(JSON.stringify(T))),T);
});
test('contestar: una opción o un texto, una sola vez y sin que lo vean los demás',()=>{
  const S=envia(norm(null),{para:['lia','thor'],x:'¿Lo robas?',op:['Sí',' ','No'],lib:true},5),id=S.m[0].id;assert.deepEqual(S.m[0].op,['Sí','No']);
  assert.equal(responde(S,'otro',id,{o:0},9),S);assert.equal(responde(S,'lia',id,{o:7,x:' '},9),S);
  const T=responde(S,'lia',id,{o:1,x:'Hoy no'},9);assert.deepEqual(notasDe(T,'lia')[0].resp,{o:1,x:'Hoy no'});assert.equal(notasDe(T,'thor')[0].resp,null);assert.ok(!/Hoy no/.test(JSON.stringify(notasDe(T,'thor'))));
  assert.equal(responde(T,'lia',id,{o:0},10),T);assert.equal(porVer(T),1);assert.equal(porVer(vistas(T)),0);assert.deepEqual(norm(JSON.parse(JSON.stringify(T))),T);
  const U=envia(norm(null),{para:['lia'],x:'Lee',op:['A','B']},5);assert.equal(responde(U,'lia',U.m[0].id,{x:'texto'},9),U);
});
test('la clave de un móvil solo la abre ese móvil',async()=>{
  const a=await parLlaves(),b=await parLlaves();assert.ok(valePub(a.pub)&&!valePub('x'));
  const m=await cierraPara(a.pub,{sec:SEC});assert.ok(!JSON.stringify(m).includes(SEC));assert.deepEqual(await abreCon(a,m),{sec:SEC});await assert.rejects(abreCon(b,m));
});
