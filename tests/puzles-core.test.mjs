// El núcleo de los puzles (window.Puzles, js/puzles/puzles-core.js): cada tipo se puede resolver tocando, no empieza resuelto, lo guardado vuelve igual y la solución no sale en la vista.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {ROOT} from './lib.mjs';
import path from 'node:path';

const ctx={window:{}};vm.runInNewContext(readFileSync(path.join(ROOT,'js/puzles/puzles-core.js'),'utf8'),ctx);
const P=ctx.window.Puzles,plano=x=>JSON.parse(JSON.stringify(x));
const azar=s=>()=>{s=(s*1664525+1013904223)>>>0;return s/2**32;};   // siempre el mismo azar
const {validar,validarAccion}=createRequire(import.meta.url)('../desktop/mesa.js');
function cada(fn){for(const [t] of P.TIPOS)for(const dif of [1,2,3])for(const conj of P.CON_CONJ.includes(t)?P.CONJ.map(c=>c[0]):[''])for(let s=1;s<=25;s++)fn(P.nuevo(t,{dif,conj,gira:s%2===0,ayuda:s%3>0,final:s%2===0},azar(s*7919+dif)),`${t} ${conj} ${dif} #${s}`);}
// lo que haría quien conoce la solución, tocando zonas como en la mesa
function juega(p){
  const T=z=>{const q=P.toca(p,z);assert.ok(q,'la zona '+z+' no hace nada');p=q;},d=p.d;
  if(p.t==='piezas')for(let i=0;i<d.c*d.f;i++){const j=p.e.o.indexOf(i);if(j!==i){T('c'+j);T('c'+i);}if(p.e.g[i]){T('c'+i);while(p.e.g[i]&&!p.ok)T('c'+i);if(!p.ok&&p.e.sel>=0&&i+1<d.c*d.f){/* soltar la elegida: se cambia consigo misma no; se elige otra y se deshace */const k=i+1;T('c'+k);T('c'+i);T('c'+k);}}}
  else if(p.t==='serie')for(const i of d.hue)T('o'+d.ops.indexOf(d.sol[i]));
  else if(p.t==='orden')for(const s of d.sol)T('s'+d.los.indexOf(s));
  else if(p.t==='codigo'){d.sol.forEach((s,i)=>{while(d.abc[p.e.v[i]]!==s)T('u'+i);});T('ok');}
  else if(p.t==='anillos'){assert.ok(!d.une);p.e.g.forEach((g,i)=>{while(p.e.g[i])T('l'+i);});}
  else if(p.t==='palancas')p.e.q.forEach((x,i)=>x&&!p.ok&&T('p'+i));   // puede haber un atajo
  else if(p.t==='ganzua')for(const i of d.sol)T('s'+i);
  else if(p.t==='canal')d.m.forEach((_,i)=>{while(p.e.g[i]&&!p.ok)T('c'+i);});
  else if(p.t==='balanza')for(const i of d.sol)T('c'+i);
  else if(p.t==='parejas')for(const s of new Set(d.L)){const [a,b]=d.L.map((x,i)=>x===s?i:-1).filter(i=>i>=0);T('c'+a);T('c'+b);}
  else for(let i=0;i<d.n**2;i++)if(p.e.pul[i])T('c'+i);
  return p;
}
test('cada puzle empieza sin resolver y se resuelve tocando',()=>cada((p,q)=>{
  assert.equal(p.ok,false,q);assert.ok(p.txt,q);
  if(p.t==='anillos'&&p.d.une||p.t==='desliza')return;   // esos, en su prueba
  assert.equal(juega(p).ok,true,q);
}));
test('unos anillos enlazados tienen solución',()=>{
  for(let s=1;s<=10;s++){const p=P.nuevo('anillos',{dif:1,conj:'runas',une:true},azar(s)),vis=new Set([p.e.g.join()]);let cola=[p],ok=false;
    while(cola.length&&!ok){const sig=[];for(const x of cola)for(let i=0;i<3&&!ok;i++){const y=P.toca(x,'r'+i);if(y.ok)ok=true;else if(!vis.has(y.e.g.join())){vis.add(y.e.g.join());sig.push(y);}}cola=sig;}
    assert.ok(ok,'#'+s);}
});
test('la imagen deslizante tiene solución',()=>{
  for(let s=1;s<=10;s++){const p=P.nuevo('desliza',{dif:1},azar(s)),vis=new Set([p.e.o.join()]);let cola=[p],ok=false;
    while(cola.length&&!ok){const sig=[];for(const x of cola)for(let i=0;i<6&&!ok;i++){const y=P.toca(x,'c'+i);if(!y)continue;if(y.ok)ok=true;else if(!vis.has(y.e.o.join())){vis.add(y.e.o.join());sig.push(y);}}cola=sig;}
    assert.ok(ok,'#'+s);}
});
test('los intentos: se gastan al fallar (o al tocar, donde no se falla), al acabarse no se puede seguir y reiniciar los devuelve',()=>{
  let p={...P.nuevo('ganzua',{dif:1},azar(4)),max:2,mko:'Suena un chasquido.',fin:'Se abre.'};const mal=p.d.sol[1],antes=p;
  assert.equal(p.abre,'puerta');assert.deepEqual(plano(P.vista(p).d.I),[2,2,1]);
  p=P.toca(p,'s'+p.d.sol[0]);assert.equal(P.paso(antes,p),'toque');assert.equal(p.fal,0);
  let q=P.toca(p,'s'+p.d.sol[2]);assert.equal(P.paso(p,q),'fallo');assert.equal(q.ko,false);p=q;q=P.toca(p,'s'+mal);
  assert.equal(P.paso(p,q),'fin');assert.equal(q.ko,true);assert.equal(P.toca(q,'s0'),null);const v=plano(P.vista(q));assert.equal(v.d.K,1);assert.equal(v.fin,'Suena un chasquido.');
  assert.equal(P.norm(plano(q)).ko,true);const r=P.reinicia(q);assert.equal(r.ko,false);assert.equal(r.fal,0);const f=juega(r);assert.equal(f.ok,true);assert.equal(P.vista(f).fin,'Se abre.');
  p={...P.nuevo('luces',{dif:1},azar(4)),max:1};assert.equal(P.toca(p,'c'+p.e.pul.findIndex(x=>!x)).ko,true);
  assert.equal(P.resuelve(q).ko,false);
});
test('lo que no se ve no sale: las losas tapadas, los pesos ocultos y el orden de los pernos',()=>{
  const p=P.toca(P.nuevo('parejas',{dif:1},azar(8)),'c0'),v=P.vista(p).d;assert.equal(v.L.filter(Boolean).length,1);
  const b=P.vista(P.nuevo('balanza',{dif:2,ver:false},azar(8))).d;assert.ok(!('pes' in b)&&!('obj' in b));
  assert.deepEqual(plano(P.vista(P.nuevo('ganzua',{},azar(8))).d),{n:4,on:[],mal:0,P:'puerta'});
  assert.ok(!('lig' in P.vista(P.nuevo('palancas',{},azar(8))).d));
});
test('lo guardado vuelve igual, y lo estropeado no rompe nada',()=>{
  cada((p,q)=>assert.deepEqual(plano(P.norm(plano(p))),plano(p),q));
  const p=plano(P.nuevo('orden',{},azar(3)));
  assert.equal(P.norm({...p,d:{...p.d,los:['#1']}}),null);assert.equal(P.norm({...p,t:'otro'}),null);assert.equal(P.norm(null),null);
  assert.deepEqual(plano(P.norm({...p,e:{on:[99]}}).e),{on:[],mal:0});
});
test('la vista no lleva la solución ni la clave, y la ventana de la mesa la acepta tal cual',()=>cada((p,q)=>{
  const v=plano(P.vista(p));
  for(const k of ['sol','lig','iq','m','clave','io','ip','iv','ig','pul','ani','id'])assert.ok(!(k in v)&&!(k in v.d),q+': '+k);
  if(p.t==='serie')for(const i of p.d.hue)assert.equal(v.d.L[i],'',q);
  if(p.t==='anillos')assert.ok(v.d.g.every(g=>g===0),q);
  const {k,n,t,fin,ok,tema,d}=v,o=validar({tipo:'escena',capas:[{tipo:'puzle',id:'c1',k,n,t,fin,ok,tema,d,sol:['x']}]}).capas[0];
  assert.deepEqual(o.d,v.d,q);assert.ok(!('sol' in o));
}));
test('fallar: la serie y el orden avisan y dejan volver a probar; la combinación cuenta los aciertos',()=>{
  let p=P.nuevo('orden',{dif:1,conj:'letras'},azar(5));const mal=p.d.los.findIndex(s=>s!==p.d.sol[0]);p=P.toca(p,'s'+mal);
  assert.equal(p.e.mal,1);assert.equal(p.e.on.length,0);assert.equal(juega(p).ok,true);
  p=P.nuevo('serie',{dif:1,conj:'numeros'},azar(6));p=P.toca(p,'o'+p.d.ops.findIndex(s=>s!==p.d.sol[p.d.hue[0]]));assert.equal(p.e.mal,1);assert.equal(juega(p).ok,true);
  p=P.conSol(P.nuevo('codigo',{dif:1,conj:'numeros'},azar(7)),['1','2','3'],azar(1));p={...p,e:{v:[1,3,5],his:[]}};p=P.toca(p,'ok');
  assert.deepEqual(plano(p.e.his[0]),['1','3','5',1,1]);assert.equal(p.ok,false);
});
test('la solución a mano, los huecos, reiniciar y dar por resuelto',()=>{
  for(const t of Object.keys(P.MAX_SOL)){const p=P.conSol(P.nuevo(t,{conj:'letras'},azar(9)),['S','O','L'],azar(2));assert.deepEqual([...p.d.sol],['S','O','L'],t);assert.ok(P.norm(plano(p)),t);assert.equal(p.ok,false,t);}
  assert.equal(P.conSol(P.nuevo('orden',{},azar(9)),['A','A','B']),null);assert.equal(P.conSol(P.nuevo('luces',{},azar(9)),['A','B']),null);
  let p=P.nuevo('serie',{conj:'numeros'},azar(9));const libre=p.d.sol.findIndex((_,i)=>!p.d.hue.includes(i));p=P.conHueco(p,libre,azar(1));assert.ok(p.d.hue.includes(libre)&&p.d.ops.includes(p.d.sol[libre]));
  cada((q,n)=>{const s=P.solucion(q);assert.ok(s&&typeof s.t==='string'&&!/undefined|NaN/.test(s.t),n);const r=P.resuelve(q);assert.equal(r.ok,true,n);assert.equal(P.toca(r,'ok'),null,n);assert.deepEqual(plano(P.reinicia(r)),plano(q),n);assert.ok(P.norm(plano(r)).ok,n);});
});
test('la ventana descarta lo que no es un puzle y acota lo demás',()=>{
  const de=d=>validar({tipo:'escena',capas:[{tipo:'puzle',id:'c1',k:'luces',d}]}).capas[0];
  assert.equal(validar({tipo:'escena',capas:[{tipo:'puzle',id:'c1',k:'raro',d:{}}]}).capas.length,0);assert.equal(de(null),undefined);assert.equal(de({L:Array(500).fill(Array(500).fill(1))}),undefined);
  const o=de({n:3,on:[1,NaN,{x:1}],S:'x'.repeat(90)});assert.equal(o.d.S.length,24);assert.deepEqual(o.d.on,[1,0,0]);
  assert.deepEqual(validarAccion({k:'puzle',id:'c1',z:'c3'}),{k:'puzle',id:'c1',z:'c3'});
});
