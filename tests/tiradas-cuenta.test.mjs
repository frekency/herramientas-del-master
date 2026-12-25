// Historial de tiradas en la cuenta, con visibilidad (js/dados/tiradas-core.js y su uso en js/<zona>/*, supabase/tiradas.sql):
//  - lógica pura: recorte a 200 por campaña (y a 10 campañas y a un tope de bytes), tiradas públicas y privadas, lista pública de las últimas 100,
//    unión por id al fundir dos dispositivos (solo-añadir) y lo que ve un jugador (las suyas y las públicas del máster, marcadas dm)
//  - por texto: la clave nueva (SYNC_KEYS, SQL, marcas, nombres), «pub:tiradas» solo la escribe el máster, no queda rastro de camp-tiradas-v1
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE,read,INDEX_COMPLETO} from './lib.mjs';

function cargar(){
  const m=PAGE.match(/<script id="tiradas-core">([\s\S]*?)<\/script>/);
  assert.ok(m,'falta <script id="tiradas-core"> en index.html');
  const window={};new Function('window',m[1])(window);return window.Tiradas;
}
const Tr=cargar();
const T0=1_700_000_000_000;
const tir=(i,o={})=>({t:T0+i,quien:'Lyra',etq:'n'+i,det:'d20: 10 + 2',total:12,tipo:'d20',...o});
const llena=(c,n,o={})=>{let b={};for(let i=0;i<n;i++)b=Tr.anade(b,c,tir(i,o));return b;};

test('norm: solo hay tirada con hora y total numéricos; recorta los textos y da id',()=>{
  assert.equal(Tr.norm(null),null);assert.equal(Tr.norm({t:1}),null);assert.equal(Tr.norm({t:'1',total:3}),null);assert.equal(Tr.norm({t:1,total:NaN}),null);
  const x=Tr.norm({t:T0,total:7,quien:'x'.repeat(200),etq:'y'.repeat(500),det:'z'.repeat(900),tipo:'raro',marcas:['a',3,'','b','c','d','e','f','g'],nat20:1,pub:1});
  assert.equal(x.quien.length,80);assert.equal(x.etq.length,120);assert.equal(x.det.length,240);assert.equal(x.tipo,'otra');
  assert.deepEqual(x.marcas,['a','b','c','d','e','f']);assert.equal(x.nat20,true);assert.equal(x.nat1,false);assert.equal(x.pub,true);
  assert.ok(x.id&&/^[A-Za-z0-9_-]+$/.test(x.id));
  assert.equal(Tr.norm({t:T0,total:7}).id,Tr.norm({t:T0,total:7}).id,'sin id, el que se le da es estable');
});

test('recorte: 200 tiradas por campaña, las más antiguas se van y se conserva el orden aunque coincida la hora',()=>{
  assert.equal(Tr.MAX_CAMP,200);
  let b={};for(let i=0;i<210;i++)b=Tr.anade(b,'camp-1',{...tir(0),etq:'n'+i});   // todas a la misma hora
  const l=Tr.lista(b,'camp-1');
  assert.equal(l.length,200);assert.equal(l[0].etq,'n10');assert.equal(l[199].etq,'n209');
  assert.equal(new Set(l.map(x=>x.id)).size,200,'cada una con su id');
  assert.deepEqual(Tr.lista(b,'otra'),[]);
});

test('recorte: solo las 10 campañas con la tirada más reciente y, como mucho, MAX_BYTES en total',()=>{
  let b={};for(let c=0;c<12;c++)b=Tr.anade(b,'c'+c,tir(c*10));
  const cs=Object.keys(Tr.normBloque(b));
  assert.equal(cs.length,10);assert.ok(!cs.includes('c0')&&!cs.includes('c1'),'se van las dos más antiguas');
  // textos con caracteres de 2 bytes: 10 campañas × 200 tiradas pasarían del tope, y se descartan las más antiguas de todo el bloque
  const gordo={};
  for(let c=0;c<10;c++)gordo['k'+c]=Array.from({length:200},(_,i)=>({id:'i'+c+'_'+i,t:T0+i*10+c,total:1,quien:'ñ'.repeat(80),etq:'ñ'.repeat(120),det:'ñ'.repeat(240),marcas:Array(6).fill('ñ'.repeat(40))}));
  const n=Tr.normBloque(gordo);
  assert.ok(new TextEncoder().encode(JSON.stringify(n)).length<=Tr.MAX_BYTES,'cabe en el tope');
  assert.ok(Tr.MAX_BYTES<1900000,'y por debajo de lo que admite la cuenta (Sincro.MAX_VALOR, 1,9 MB)');
  assert.ok(Object.values(n).every(l=>l.length>0&&l.length<=200));
  assert.equal(Object.values(n).reduce((s,l)=>s+l.length,0)<2000,true,'perdió tiradas antiguas');
  assert.equal(n.k9[n.k9.length-1].t,T0+199*10+9,'las más recientes se conservan');
});

test('visibilidad: cada tirada lleva pub; se puede pasar de privada a pública y al revés; las privadas no salen en la lista pública',()=>{
  let b=Tr.anade({},'camp-1',tir(1));b=Tr.anade(b,'camp-1',tir(2,{pub:true}));b=Tr.anade(b,'camp-1',tir(3));
  const [x1,x2,x3]=Tr.lista(b,'camp-1');
  assert.deepEqual([x1.pub,x2.pub,x3.pub],[false,true,false]);
  assert.deepEqual(Tr.publicas(b,'camp-1').l.map(x=>x.etq),['n2']);
  b=Tr.ponPub(b,'camp-1',x3.id,true);b=Tr.ponPub(b,'camp-1',x2.id,false);
  assert.deepEqual(Tr.publicas(b,'camp-1').l.map(x=>x.etq),['n3']);
  assert.deepEqual(Tr.lista(b,'camp-1').map(x=>x.etq),['n1','n2','n3'],'cambiar la visibilidad no mueve ni quita nada');
  assert.deepEqual(Tr.lista(Tr.ponPub(b,'camp-1','no-existe',true),'camp-1').map(x=>x.pub),[false,false,true]);
  assert.deepEqual(Tr.lista(Tr.ponPub(b,'otra',x1.id,true),'camp-1').map(x=>x.pub),[false,false,true],'solo en su campaña');
});

test('lista pública: las últimas 100 públicas; sin nada de la campaña no se emite (no pisa lo publicado); borrar el historial la vacía',()=>{
  assert.equal(Tr.MAX_PUB,100);
  let b={};for(let i=0;i<150;i++)b=Tr.anade(b,'c',tir(i,{pub:i%2===0}));   // 75 públicas
  assert.equal(Tr.publicas(b,'c').l.length,75);
  b=llena('c',200,{pub:true});
  const p=Tr.publicas(b,'c');
  assert.equal(p.v,1);assert.equal(p.l.length,100);assert.equal(p.l[0].etq,'n100');assert.equal(p.l[99].etq,'n199');assert.ok(p.l.every(x=>x.pub===true));
  assert.equal(Tr.publicas({},'c'),null);assert.equal(Tr.publicas(b,'otra'),null);assert.equal(Tr.publicas(null,'c'),null);
  const v=Tr.borra(b,'c');
  assert.deepEqual(Tr.lista(v,'c'),[]);assert.deepEqual(Tr.publicas(v,'c'),{v:1,l:[]},'vacía, no ausente: los jugadores dejan de verlas');
});

test('fundir: dos dispositivos que guardaron a la vez conservan las tiradas de los dos (por id); en una repetida sin cambios de visibilidad, la más restrictiva',()=>{
  const a=Tr.anade(Tr.anade({},'c',{...tir(1),id:'a1'}),'c',{...tir(3),id:'a3'});
  const b=Tr.anade(Tr.anade({},'c',{...tir(1),id:'a1',pub:true}),'c',{...tir(2),id:'b2'});
  const f=Tr.fundir(a,b);
  assert.deepEqual(Tr.lista(f,'c').map(x=>x.id),['a1','b2','a3']);
  assert.equal(Tr.lista(f,'c')[0].pub,false,'sin pt en ninguna, gana la privada');
  assert.equal(Tr.lista(Tr.fundir(b,a),'c')[0].pub,false,'y da igual quién sea el local');
  // otra campaña solo en uno de los lados
  const g=Tr.fundir(a,Tr.anade({},'d',{...tir(9),id:'d9'}));
  assert.deepEqual(Object.keys(g).sort(),['c','d']);
  // con la unión también se recorta a 200 y lo que no es un bloque se ignora
  const l150=Tr.lista(llena('c',150),'c'),otros=l150.map(x=>({...x,id:'z'+x.id,t:x.t+1000}));
  assert.equal(Tr.lista(Tr.fundir({c:l150},{c:otros}),'c').length,200);
  assert.deepEqual(Tr.normBloque('basura'),{});assert.deepEqual(Tr.normBloque([1,2]),{});assert.deepEqual(Tr.normBloque({c:'no es una lista'}),{});assert.deepEqual(Tr.fundir(null,undefined),{});
});

test('lo que ve cada uno: el máster, lo suyo; el jugador, lo suyo y las públicas del máster marcadas dm, por hora y sin repetir',()=>{
  const propias=[{...Tr.norm(tir(2)),id:'p2'},{...Tr.norm(tir(4)),id:'p4'}];
  const delMaster=Tr.normPub({v:1,l:[{...tir(1),id:'m1',pub:false},{...tir(3),id:'m3'},{...tir(2),id:'p2'}]});   // p2 está en las dos: sale una vez
  assert.ok(delMaster.every(x=>x.pub===true),'todo lo que llega en la lista pública es público');
  const v=Tr.visibles(propias,delMaster);
  assert.deepEqual(v.map(x=>x.id),['m1','p2','m3','p4']);
  assert.deepEqual(v.map(x=>!!x.dm),[true,false,true,false]);
  assert.deepEqual(Tr.visibles(propias,[]).map(x=>!!x.dm),[false,false],'el máster no recibe lista pública: las suyas ya son las propias');
  assert.deepEqual(Tr.normPub(null),[]);assert.deepEqual(Tr.normPub({l:'x'}),[]);assert.deepEqual(Tr.normPub([1]),[]);
  assert.equal(Tr.normPub({v:1,l:Array.from({length:150},(_,i)=>({...tir(i),id:'q'+i}))}).length,100);
});

test('fundir con pt: la visibilidad la decide el último cambio (pt mayor), da igual quién sea el local; con empate, la privada; sin pt sigue valiendo',()=>{
  const base=Tr.anade({},'c',{...tir(1),id:'x1'});
  const A=Tr.ponPub(base,'c','x1',true,T0+5000);                     // el dispositivo A la hace pública
  const B=Tr.anade(base,'c',{...tir(2),id:'x2'});                    // B tiene la misma tirada (privada, sin tocar) y otra nueva pendiente de subir
  for(const [l,r] of [[A,B],[B,A]]){
    const f=Tr.lista(Tr.fundir(l,r),'c'),x1=f.find(x=>x.id==='x1');
    assert.equal(x1.pub,true,'el «hacer pública» de A no se revierte');assert.equal(x1.pt,T0+5000);assert.deepEqual(f.map(x=>x.id),['x1','x2']);
    assert.deepEqual(Tr.publicas(Tr.fundir(l,r),'c').l.map(x=>x.id),['x1'],'y sigue en pub:tiradas');
  }
  const B2=Tr.ponPub(A,'c','x1',false,T0+9000);                      // luego B la vuelve privada: es más reciente
  for(const [l,r] of [[A,B2],[B2,A]])assert.equal(Tr.lista(Tr.fundir(l,r),'c')[0].pub,false);
  assert.deepEqual(Tr.publicas(Tr.fundir(A,B2),'c').l,[]);
  // empate de pt con distinta visibilidad: privada
  const P=Tr.lista(A,'c')[0],e1={c:[P]},e2={c:[{...P,pub:false}]};
  for(const [l,r] of [[e1,e2],[e2,e1]])assert.equal(Tr.lista(Tr.fundir(l,r),'c')[0].pub,false);
  // sin pt: lo que vale es la restrictiva si difieren; con pt contra sin pt, el que tiene pt
  const sinPt=pub=>({c:[{...tir(1),id:'x1',pub}]});
  assert.equal(Tr.lista(Tr.fundir(sinPt(true),sinPt(false)),'c')[0].pub,false);assert.equal(Tr.lista(Tr.fundir(sinPt(true),sinPt(true)),'c')[0].pub,true);
  assert.equal(Tr.lista(Tr.fundir(sinPt(false),A),'c')[0].pub,true);assert.equal(Tr.lista(Tr.fundir(A,sinPt(false)),'c')[0].pub,true);
  // ponPub: solo apunta pt si cambia, siempre mayor que el anterior (aunque el reloj vaya atrasado); norm ignora un pt que no es hora; sin pt, la tirada queda como antes
  assert.equal(Tr.lista(Tr.ponPub(A,'c','x1',true,T0+99999),'c')[0].pt,T0+5000,'sin cambio de visibilidad no se toca');
  assert.equal(Tr.lista(Tr.ponPub(A,'c','x1',false,T0),'c')[0].pt,T0+5001);
  assert.equal('pt' in Tr.norm({t:T0,total:1,pt:'x'}),false);assert.equal('pt' in Tr.norm({t:T0,total:1,pt:0}),false);assert.equal(Tr.norm({t:T0,total:1,pt:T0}).pt,T0);
  assert.equal('pt' in Tr.lista(base,'c')[0],false);
});

test('modo por campaña: vive en el bloque de tiradas (_modos), privado sin dato y gana el cambio más reciente al fundir',()=>{
  assert.equal(Tr.modo({},'c'),false);assert.equal(Tr.modo(null,'c'),false);assert.equal(Tr.modo('basura','c'),false);
  const a=Tr.ponModo({},'c',true,T0+100);
  assert.equal(Tr.modo(a,'c'),true);assert.equal(Tr.modo(a,'d'),false,'por campaña');
  assert.deepEqual(Object.keys(a),['_modos']);assert.deepEqual(a._modos,{c:{pub:true,t:T0+100}});
  assert.deepEqual(Tr.lista(a,'c'),[]);assert.equal(Tr.publicas(a,'c'),null,'un modo no es una campaña con historial: no pisa lo publicado');
  assert.deepEqual(Tr.normBloque(JSON.parse(JSON.stringify(a))),a,'sobrevive a la serialización');
  assert.equal(Tr.modo(Tr.anade(a,'c',tir(1)),'c'),true,'añadir tiradas, ponerles visibilidad o borrar no tocan el modo');
  assert.equal(Tr.modo(Tr.borra(Tr.ponPub(Tr.anade(a,'c',tir(1)),'c','x',true),'c'),'c'),true);
  assert.deepEqual(Tr.lista(Tr.anade({},'_modos',tir(1)),'_modos'),[],'«_modos» no vale como campaña');
  // el más reciente gana, en los dos órdenes
  const priv=Tr.ponModo(a,'c',false,T0+200),viejo=Tr.ponModo({},'c',false,T0+50);
  for(const [l,r] of [[a,priv],[priv,a]])assert.equal(Tr.modo(Tr.fundir(l,r),'c'),false);
  for(const [l,r] of [[a,viejo],[viejo,a]])assert.equal(Tr.modo(Tr.fundir(l,r),'c'),true,'un dispositivo desfasado con «Privadas» más antiguo no revierte el «Públicas» reciente');
  // empate: privado; campañas distintas se unen
  const e1={_modos:{c:{pub:true,t:T0+9}}},e2={_modos:{c:{pub:false,t:T0+9}}};
  for(const [l,r] of [[e1,e2],[e2,e1]])assert.equal(Tr.modo(Tr.fundir(l,r),'c'),false);
  const u=Tr.fundir(Tr.ponModo({},'c',true,T0+1),Tr.ponModo({},'d',true,T0+2));assert.equal(Tr.modo(u,'c')&&Tr.modo(u,'d'),true);
  // el reloj atrasado no impide que un cambio nuevo sea el más reciente; lo que no es un modo válido se descarta
  assert.equal(Tr.modo(Tr.ponModo(a,'c',false,T0),'c'),false);assert.equal(Tr.ponModo(a,'c',false,T0)._modos.c.t,T0+101);
  assert.deepEqual(Tr.normBloque({_modos:{c:{pub:'sí',t:T0},d:'x',e:{pub:true,t:'1'},f:{pub:true}}}),{_modos:{c:{pub:false,t:T0}}});
  assert.deepEqual(Tr.normBloque({_modos:[1]}),{});
  // el modo no cuenta como una de las 10 campañas y las campañas sin tiradas no lo hacen desaparecer
  let b=a;for(let c=0;c<12;c++)b=Tr.anade(b,'k'+c,tir(c));
  assert.equal(Object.keys(Tr.normBloque(b)).filter(k=>k!=='_modos').length,10);assert.equal(Tr.modo(b,'c'),true);
});

test('recorte: una pública no desaparece por las privadas posteriores; se conservan primero las últimas 100 públicas y se rellena con las demás hasta 200',()=>{
  let b=Tr.anade({},'c',{...tir(0),pub:true,etq:'pub0'});
  for(let i=1;i<=250;i++)b=Tr.anade(b,'c',tir(i));   // 250 privadas después
  const l=Tr.lista(b,'c');
  assert.equal(l.length,200);assert.equal(l[0].etq,'pub0');assert.equal(l[1].etq,'n52');assert.equal(l[199].etq,'n250');
  assert.deepEqual(Tr.publicas(b,'c').l.map(x=>x.etq),['pub0'],'sigue en pub:tiradas');
  // 150 públicas y 150 privadas más recientes: quedan las últimas 100 públicas y las últimas 100 privadas
  let c2={};for(let i=0;i<300;i++)c2=Tr.anade(c2,'c',tir(i,{pub:i<150}));
  const l2=Tr.lista(c2,'c'),p2=Tr.publicas(c2,'c').l;
  assert.equal(l2.length,200);assert.equal(l2.filter(x=>x.pub).length,100);assert.equal(l2[0].etq,'n50');assert.equal(l2[99].etq,'n149');assert.equal(l2[100].etq,'n200');assert.equal(l2[199].etq,'n299');
  assert.equal(p2.length,100);assert.equal(p2[0].etq,'n50');assert.equal(p2[99].etq,'n149');
  assert.ok(l2.every((x,i)=>i===0||l2[i-1].t<=x.t),'el orden por hora se conserva');
  // idempotente (normBloque lo repite al leer y al guardar) y también al fundir dos dispositivos
  assert.deepEqual(Tr.normBloque(c2),c2);assert.deepEqual(Tr.fundir(c2,c2),c2);
  const mas=Tr.anade(c2,'c',tir(300,{id:'nuevo'}));assert.deepEqual(Tr.publicas(Tr.fundir(c2,mas),'c').l.map(x=>x.etq),p2.map(x=>x.etq));
  // la lista pública que reciben los jugadores sigue con el tope de 100
  assert.equal(Tr.normPub({v:1,l:Tr.lista(llena('c',150,{pub:true}),'c')}).length,100);
});

// ---------- por texto ----------
const SQL_CLAVES=f=>{const m=/clave in \(([^)]*)\)/.exec(read(f));assert.ok(m,'sin restricción de claves en '+f);return m[1].match(/\w+/g).sort();};
const CLAVES9=['bestiario','encuentros','fichas','grupo','modulos','objetos','preferencias','tablas','tiradas','tracker'];

test('clave nueva: SYNC_KEYS, restricción de datos_usuario (schema.sql y supabase/tiradas.sql, idempotente) y nombre legible',()=>{
  const hoja=read('js/cuenta/claves-cuenta.js');
  assert.match(hoja,/tiradas:'combat-tiradas-v1'/);
  assert.match(read('js/dados/historial-tiradas.js'),/const HISTKEY='combat-tiradas-v1'/);
  assert.deepEqual(SQL_CLAVES('supabase/schema.sql'),CLAVES9);
  assert.deepEqual(SQL_CLAVES('supabase/tiradas.sql'),CLAVES9);
  assert.deepEqual(SQL_CLAVES('supabase/objetos.sql'),CLAVES9);
  const sql=read('supabase/tiradas.sql');
  assert.match(sql,/alter table public\.datos_usuario drop constraint if exists datos_usuario_clave;/);
  assert.match(sql,/alter table public\.datos_usuario add constraint datos_usuario_clave\s+check \(clave in \([^)]*'tiradas'\)\) not valid;/);
  assert.doesNotMatch(sql.replace(/--[^\n]*/g,''),/create (or replace )?(function|policy|trigger)|drop (policy|trigger)|datos_campana/i,'solo toca la restricción de claves: la lista pública usa las políticas de datos_campana tal cual');
  assert.match(read('js/cuenta/datos-personales.js'),/SP_NOM=\{[^}]*tiradas:'Historial de tiradas'/);
});

test('marcas y sincronización: el bloque tiradas se sube con los datos personales y se funden las que coinciden (solo-añadir)',()=>{
  const m=read('js/cuenta/marcas.js'),dp=read('js/cuenta/datos-personales.js');
  assert.match(m,/const PERSONALES=new Set\(Object\.values\(SYNC_KEYS\)\)/,'PERSONALES sale de SYNC_KEYS, que ya lleva la clave nueva');
  assert.match(m,/import \{HISTKEY\} from '\.\.\/dados\/historial-tiradas\.js';/);
  assert.match(m,/const DE_CAMPANA=new Set\(\[[^\]]*\bHISTKEY\b[^\]]*\]\)/,'de las tiradas del máster sale «pub:tiradas»: se sube la campaña');
  assert.match(m,/DE_CAMPANA\.has\(k\)&&\(k!==HISTKEY\|\|\(C\.rol\(\)!=='jugador'&&tiradasCambia\(\)\)\)/,'las tiradas de un jugador, o las privadas del máster, no despiertan la subida de la campaña');
  assert.match(m,/Tiradas\.publicas\(JSON\.parse\(Store\.root\.get\(HISTKEY\)\|\|'null'\),C\.remote\(C\.active\(\)\)\)/,'solo cuenta lo que cambia en la lista pública');
  assert.match(dp,/Sincro\.fusionar\(SP\.l,remoto,Date\.now\(\),\{incremental:modo!=='login',fundir:\(k,a,b\)=>k==='tiradas'\?Tiradas\.fundir\(a,b\):undefined\}\)/);
  assert.match(dp,/if\(claves\.includes\('tiradas'\)\)try\{histRepinta\(\);\}/,'lo bajado de la cuenta repinta el historial');
  // el motor de sincronización admite fundir por clave (las tiradas lo usan igual que los diarios de la campaña)
  assert.match(read('js/cuenta/sync-core.js'),/opts\.fundir\(k,L\.valor,X\.valor\)/);
});

test('«pub:tiradas»: la publica solo el máster (sale de su historial) y el jugador la recibe de solo lectura, sin tocar las notas',()=>{
  const cc=read('js/cuenta/campanas-cuentas-y-sincronizacion.js');
  // snapshot: el máster la calcula; el jugador solo copia lo que bajó (no la fabrica ni la cambia: nunca queda como edición suya)
  assert.match(cc,/if\(soyDM&&SP\.bajada\)try\{const p=Tiradas\.publicas\(JSON\.parse\(Store\.root\.get\(SYNC_KEYS\.tiradas\)\|\|'null'\),Store\.campaigns\.remote\(Store\.campaigns\.active\(\)\)\);if\(p\)m\['pub:tiradas'\]=p;\}catch\{\}/);
  assert.match(cc,/if\(Store\.campaigns\.rol\(\)==='jugador'\)\{for\(const \[k,it\] of Object\.entries\(\(SC\.l&&SC\.l\.items\)\|\|\{\}\)\)if\(\(k\.startsWith\('hb:'\)\|\|k\.startsWith\('pubj:'\)\|\|k==='pub:tiradas'\)&&!it\.del&&it\.valor\)m\[k\]=it\.valor;\}/);
  // la subida del jugador nunca incluye nada salvo su diario: ni siquiera sin conflicto se intenta escribir
  assert.match(cc,/noEscribe:k=>jug&&!k\.startsWith\('dia:'\)\}\)/);
  assert.match(cc,/localGana:k=>!solo&&!SC\.veto\.has\(k\)&&\(!jug\|\|k\.startsWith\('dia:'\)\)/);
  // no se borra por ausencia (un dispositivo del máster sin el historial aún no vacía lo publicado) y no se trata como una nota
  assert.match(cc,/!l\.items\[k\]\.del&&k!=='pub:tiradas'&&/);
  assert.match(cc,/tp==='pub'&&id==='tiradas'&&it\.valor&&typeof it\.valor==='object'\)\{if\(Store\.campaigns\.rol\(\)==='jugador'\)tiradaPubPon\(it\.valor\);\}/);
  assert.ok(cc.indexOf("tp==='pub'&&id==='tiradas'")<cc.indexOf("tp==='pub'&&it.valor&&typeof it.valor==='object'){if(Store.campaigns.rol()==='jugador'){const n=scPubNota"),'va antes de la rama de las notas publicadas');
  // en la base de datos: la lee quien tenga personaje en la campaña (pub:%), pero crear/editar/borrar es del máster; el jugador solo su diario
  const sql=read('supabase/personajes.sql');
  assert.match(sql,/clave like 'pj:%' or clave like 'pub:%'/);
  assert.match(sql,/create policy "el master crea" on public\.datos_campana\s+for insert to authenticated\s+with check \(public\.rol_en\(campana_id\) = 'master'\);/);
  assert.match(sql,/create policy "el master borra" on public\.datos_campana\s+for delete to authenticated\s+using \(public\.rol_en\(campana_id\) = 'master'\);/);
  assert.match(sql,/create policy "el jugador crea su diario"[\s\S]*?es_dueno_diario\(campana_id, clave\)/);
  assert.match(sql,/for update to authenticated\s+using \(public\.rol_en\(campana_id\) = 'master'\s+or \(public\.rol_en\(campana_id\) = 'jugador' and editable_jugador/,'el jugador solo edita filas que el máster marcó como editables');
  assert.match(read('supabase/sincro.sql'),/if public\.rol_en\(old\.campana_id\) <> 'master' then new\.editable_jugador := old\.editable_jugador; end if;/,'y no puede marcarlas él');
  assert.doesNotMatch(cc,/editable_jugador\s*[:=]/,'el cliente nunca marca filas como editables por el jugador');
});

test('historial: modo de visibilidad por campaña en el bloque de tiradas (privadas por defecto), solo el máster de una campaña de la cuenta la elige y no queda rastro de la clave local',()=>{
  const h=read('js/dados/historial-tiradas.js');
  assert.match(h,/const histEsDM=\(\)=>\{const C=Store\.campaigns;return C\.rol\(\)!=='jugador'&&!!C\.remote\(C\.active\(\)\);\};/);
  assert.match(h,/const histPublicasOn=\(\)=>histEsDM\(\)&&Tiradas\.modo\(histBloque\(\),histCamp\(\)\);/,'el modo sale del bloque de tiradas; sin elegir nada, privadas');
  assert.match(h,/histGuarda\(Tiradas\.ponModo\(histBloque\(\),histCamp\(\),p\)\);/,'cambiar el modo se guarda en el bloque de tiradas, no en las preferencias');
  assert.doesNotMatch(h,/PREFS|SYNC_KEYS\.preferencias|tiradasPub\[/,'el modo ya no viaja con las preferencias');
  assert.match(h,/pub:!e\.priv&&histPublicasOn\(\)\}\);/,'cada tirada nueva lleva su visibilidad, y la que se pide en secreto nunca es pública');
  assert.match(h,/function histModo\(p\)\{\s*if\(!histEsDM\(\)\)return;/);
  assert.match(h,/function histVisAlterna\(id\)\{\s*if\(!histEsDM\(\)\)return;/);
  assert.match(h,/const histCamp=\(\)=>\{const C=Store\.campaigns;return C\.remote\(C\.active\(\)\)\|\|C\.active\(\);\};/,'la clave de campaña es la de la cuenta (igual en todos los dispositivos)');
  assert.match(h,/Store\.root\.set\(HISTKEY/,'sin copia local por campaña: clave personal');
  const idx=INDEX_COMPLETO;
  assert.match(idx,/<div class="hist-vis-fila" id="hist-vis" hidden>/,'el interruptor nace oculto: lo muestra histVisPinta solo al máster');
  assert.match(idx,/data-hist="modo" data-v="0" aria-pressed="true" class="on">Privadas<\/button><button type="button" data-hist="modo" data-v="1" aria-pressed="false">Públicas/);
  assert.match(idx,/id="hist-nota">Se guarda en tu cuenta, por campaña \(últimas 200\)\./);
  // la clave antigua (local, por campaña) no figura en ningún sitio, ni en el texto de ayuda
  for(const f of ['js/nucleo/store.js','js/dados/historial-tiradas.js','js/cuenta/claves-cuenta.js','js/portada/portada-estanteria.js','index.html'])
    assert.doesNotMatch(read(f),/camp-tiradas-v1/,f);
  assert.doesNotMatch(INDEX_COMPLETO.match(/<section class="mm-pag" id="mm-historial"[\s\S]*?<\/section>/)[0],/en este dispositivo/);
  assert.doesNotMatch(read('js/portada/portada-estanteria.js'),/tiradas hechas en este dispositivo/);
  assert.match(read('js/nucleo/store.js'),/'camp-homebrew-v1','camp-tiradas-pub-v1'\]\)/,'solo la copia de solo lectura de las públicas del máster es de campaña');
});

test('«pub:tiradas» no se emite antes de bajar la cuenta en esta sesión (SP.bajada) y mientras tanto se conserva lo publicado',()=>{
  const cc=read('js/cuenta/campanas-cuentas-y-sincronizacion.js'),dp=read('js/cuenta/datos-personales.js');
  assert.match(cc,/import \{modPeso,SP\} from '\.\/datos-personales\.js';/);
  assert.match(cc,/if\(soyDM&&SP\.bajada\)try\{const p=Tiradas\.publicas\(/,'sin bajada, el snapshot no lleva «pub:tiradas»');
  assert.match(cc,/!l\.items\[k\]\.del&&k!=='pub:tiradas'&&/,'y scDetect no la borra por ausencia: queda lo ya publicado');
  assert.match(dp,/const SP=\{l:Sincro\.vacio\(\),base:false,bajada:false,/,'nace sin bajar y no se guarda en el registro (spSave)');
  assert.doesNotMatch(dp.match(/function spSave\(\)\{[^\n]*/)[0],/bajada/);
  assert.match(dp,/if\(modo!=='bg'\)SP\.bajada=true;/,'solo lo ponen las pasadas que leen y funden lo de la cuenta (login, volver), después de fundir');
  assert.ok(dp.indexOf('Sincro.fusionar(SP.l,remoto')<dp.indexOf("if(modo!=='bg')SP.bajada=true;"));
  assert.match(dp,/SP\.v2=true;SP\.bajada=true;/,'la web, tras recargar con la cuenta ya bajada (spFresca)');
  assert.match(dp,/SP\.uid=yo;if\(ajeno\)SP\.bajada=false;/,'otra cuenta en la pestaña: vuelve a empezar');
});
