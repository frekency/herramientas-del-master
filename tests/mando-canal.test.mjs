// El canal cifrado entre la app y un dispositivo (js/mando/canal.js) y lo que compila la web para él (mando.html y mesa.html). Sin red: el cliente de Supabase es de mentira.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,mkdtempSync,rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {TROZO,nuevoSecreto,valeSecreto,claves,cifra,descifra,juntador,abreCanal} from '../js/mando/canal.js';
import {compilaWeb} from '../tools/compilar-web.mjs';
import {ROOT,read} from './lib.mjs';

test('el secreto del enlace: 22 caracteres, distinto cada vez; la sala no lo descubre',async()=>{
  const a=nuevoSecreto(),b=nuevoSecreto();
  assert.ok(valeSecreto(a)&&valeSecreto(b)&&a!==b);
  for(const x of ['',a+'a',a.slice(1),'<'+a.slice(1),null])assert.ok(!valeSecreto(x));
  const k=await claves(a);
  assert.match(k.sala,/^hdm-mando-[0-9a-f]{32}$/);assert.ok(!k.sala.includes(a));
  assert.notEqual(k.sala,(await claves(b)).sala);
});

test('lo cifrado solo se abre con el mismo secreto y sin tocar',async()=>{
  const a=await claves(nuevoSecreto()),b=await claves(nuevoSecreto()),o={t:'acc',n:'Ñandú «ok» 🎲'},t=await cifra(a.clave,o);
  assert.ok(!t.includes('acc'));
  assert.deepEqual(await descifra(a.clave,t),o);
  await assert.rejects(descifra(b.clave,t));
  await assert.rejects(descifra(a.clave,(t[30]==='A'?'':t.slice(0,30)+'A')+t.slice(31)));
});

test('los trozos se juntan en cualquier orden y los que no valen se ignoran',()=>{
  const j=juntador();
  assert.equal(j({i:'x',n:3,p:2,d:'c'}),null);assert.equal(j({i:'x',n:3,p:0,d:'a'}),null);assert.equal(j({i:'x',n:3,p:0,d:'a'}),null);
  assert.equal(j({i:'x',n:3,p:1,d:'b'}),'abc');
  assert.equal(j({i:'y',n:1,p:0,d:'solo'}),'solo');
  for(const m of [null,{},{i:'z',n:2,p:2,d:''},{i:'z',n:999,p:0,d:''},{i:'z',n:1,p:0,d:'a'.repeat(TROZO+1)}])assert.equal(j(m),null);
});

/* un servidor de mentira: reparte cada envío a los demás canales de la misma sala */
function salas(){
  const L=new Set();
  return {channel(sala){const c={sala,cb:null,on(_t,_f,cb){this.cb=cb;return this;},subscribe(f){L.add(this);queueMicrotask(()=>f('SUBSCRIBED'));return this;},
    async send(m){for(const x of L)if(x!==this&&x.sala===sala)x.cb({payload:JSON.parse(JSON.stringify(m.payload))});return 'ok';}};return c;},removeChannel(c){L.delete(c);}};
}
test('app y dispositivo se hablan, también con mensajes que no caben en un envío; otro secreto no oye nada',async()=>{
  const SB=salas(),s=nuevoSecreto(),A=[],M=[],X=[];
  const app=await abreCanal(SB,s,{soy:'app',alLlegar:o=>A.push(o)}),mov=await abreCanal(SB,s,{soy:'movil',alLlegar:o=>M.push(o)}),otro=await abreCanal(SB,nuevoSecreto(),{soy:'movil',alLlegar:o=>X.push(o)});
  await new Promise(r=>setTimeout(r,20));
  assert.ok(app.vivo()&&mov.vivo());
  const grande='x'.repeat(TROZO*1.5);
  await mov.manda({t:'hola'});await app.manda({t:'est',grande});await app.manda({t:'fin'});
  await new Promise(r=>setTimeout(r,60));
  assert.deepEqual(A.map(o=>[o.t,o.de]),[['hola','movil']]);
  assert.deepEqual(M.map(o=>o.t),['est','fin']);assert.equal(M[0].grande,grande);assert.equal(X.length,0);
  app.cierra();assert.equal(await app.manda({t:'est'}),false);mov.cierra();otro.cierra();
});

test('la web compilada lleva mando.html y mesa.html, y todo lo que enlaza mando.html existe',()=>{
  const d=mkdtempSync(path.join(os.tmpdir(),'hdm-mando-'));
  try{
    const o=path.join(d,'web');compilaWeb(o,ROOT,{minificar:false});
    for(const f of ['mando.html','jugador.html','mesa.html','js/mando/mando.js','js/mando/jugador.js','js/mando/llave.js','js/mando/canal.js','js/cuenta/claves-cuenta.js'])assert.ok(existsSync(path.join(o,f)),f);
    for(const m of (read('mando.html')+read('jugador.html')).matchAll(/(?:href|src)="((?:css|js|icons)\/[^"]+)"/g))assert.ok(existsSync(path.join(o,m[1])),m[1]);
  }finally{rmSync(d,{recursive:true,force:true});}
});
