// El perfil de criatura de algunos conjuros, que llega como texto corrido, se recompone (js/compendio/perfil-conjuro.js).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MANUAL,testM} from './manual.mjs';
import {separaPerfil} from '../js/compendio/perfil-conjuro.js';
const llano=h=>h.replace(/<tr>|<\/t[hdr]>|<\/p>|<\/h\d>/g,' ').replace(/<[^>]*>/g,'').replace(/\s+/g,' ');
const fin='\nSentidos: Percepción pasiva 11 Idiomas: los tuyos VD: ninguno (BC igual al\ntuyo)\nAcciones\nGolpe (solo grande). Pega\nfuerte.';
test('las características valen en las dos formas en que vienen',()=>{
  const a=separaPerfil('Texto.\nBicho\nBestia, neutral\nCA: 15 PG: 5\nVelocidad: 9 m\nMOD. SALV.\nFue 16 +3 +3 Des 10 +0 +0 Con 10 +0 +0\nInt 3 −4 −4 Sab 3 −4 −4 Car 1 −5 −5'+fin),
    b=separaPerfil('Texto.\nBicho\nBestia, neutral\nCA: 15 PG: 5\nVelocidad: 9 m\nFue 16 Int 3\nMOD. SALV.\n+3 +3 −4 −4\nDes 10 Sab 3\n+0 +0 −4 −4\nCon 10 Car 1\n+0 +0 −5 −5'+fin);
  assert.equal(a.texto,'Texto.');assert.equal(a.perfil,b.perfil);
  const t=llano(a.perfil);assert.match(t,/Fue 16 \+3 \+3 Des 10 \+0 \+0 Con 10 \+0 \+0/);assert.match(t,/CA 15 PG 5 Velocidad 9 m/);assert.match(t,/VD ninguno \(BC igual al tuyo\)/);assert.match(t,/Golpe \(solo grande\)\. Pega fuerte\./);assert.ok(!/MOD\. SALV/.test(t));
});
test('un conjuro sin perfil, o con uno que no se entiende, se queda como está, y el texto va escapado',()=>{
  for(const d of ['Suma 2 a tu CA: mucho.','A\nB\nCA: 15\nFue 16 +3 +3',''])assert.deepEqual(separaPerfil(d),{texto:d,perfil:''});
  assert.ok(!separaPerfil('T\n<img src=x>\nB\nCA: 1\nFue 1 +0 +0 Des 1 +0 +0 Con 1 +0 +0\nInt 1 +0 +0 Sab 1 +0 +0 Car 1 +0 +0').perfil.includes('<img'));
});
testM('todos los perfiles del Manual salen, sin perder palabras',()=>{
  const con=MANUAL.conjuros.filter(c=>/MOD\. SALV/.test(c.d));assert.ok(con.length>=4);
  for(const c of con){const r=separaPerfil(c.d),t=r.texto+' '+llano(r.perfil),n=s=>s.match(/[\p{L}\d]+/gu)||[],hay=new Map();assert.ok(r.perfil,c.n);
    for(const w of n(t))hay.set(w,(hay.get(w)||0)+1);
    for(const w of n(c.d.replace(/MOD\. SALV\./g,''))){assert.ok(hay.get(w)>0,c.n+': falta «'+w+'»');hay.set(w,hay.get(w)-1);}}
});
testM('los conjuros con tabla la traen entera, con todas sus filas (Teletransporte, Confusión, Reencarnar…)',()=>{
  const filas=n=>(MANUAL.conjuros.find(c=>c.n===n).d.match(/^\|.*\|$/gm)||[]).filter(l=>!/---/.test(l)).map(l=>l.split('|').length-2);
  const espera={'Augurio':[5,2],'Confusión':[5,2],'Controlar el clima':[19,2],'Creación':[6,2],'Palabra divina':[5,2],'Rociada prismática':[9,2],'Muro prismático':[8,2],'Reencarnar':[11,2],'Escudriñar':[8,2],'Teletransporte':[7,5]};
  for(const [n,[f,c]] of Object.entries(espera))assert.deepEqual(filas(n),Array(f).fill(c),n);
});
testM('todo conjuro que dice «usa el perfil del espíritu…» trae ese perfil',()=>{
  const L=MANUAL.conjuros.filter(c=>/^Invocar /.test(c.n)&&/usa el perfil del espíritu/.test(c.d));assert.equal(L.length,9);
  for(const c of L)assert.ok(separaPerfil(c.d).perfil,c.n);
});
