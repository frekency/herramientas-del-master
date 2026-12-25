// Lo que salió de llevar cuatro druidas del nivel 1 al 20: conjuros siempre preparados de la clase, huecos que se liberan, terreno, recuperación de espacios e intercambios.
import {testM as test,MANUAL as D} from './manual.mjs';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const window={};new Function('window',PAGE.match(/<script id="ficha-core">([\s\S]*?)<\/script>/)[1])(window);
const F=window.Ficha,fold=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
const datos=Object.fromEntries(D.clases.map(x=>[fold(x.n),x])),textos=D.rasgos;
const ficha=(c,n,extra={})=>F.rasgosNivel(F.norm({id:'a',nombre:'X',car:{fue:10,des:12,con:14,int:12,sab:18,car:14},niveles:Array.from({length:n},()=>({c,hp:5})),...extra}),datos,textos);
const rec=(f,k)=>f.recursos.find(r=>r.a===k),con=(f,g)=>F.norm({...JSON.parse(JSON.stringify(f)),...g});

test('conjuros siempre preparados que da la clase: druida, explorador, paladín, brujo y bardo',()=>{
  for(const [c,n,l] of [['druida',1,['Hablar con los animales']],['explorador',1,['Marca del cazador']],['paladin',1,[]],['paladin',5,['Castigo divino','Hallar corcel']],['brujo',9,['Contactar con otro plano']],['bardo',20,['Palabra de poder: matar','Palabra de poder: sanar']]])
    assert.deepEqual(ficha(c,n).magia.sp.slice().sort(),l,c+' '+n);
});
test('una ficha de antes recibe el conjuro que faltaba, pero ni él ni un rasgo borrados a mano vuelven',()=>{
  const v=con(ficha('druida',1),{conjuros:[],dacj:[]});assert.equal(F.daFaltan(v,datos).length,1);
  const sin=con(v,{rasgos:v.rasgos.filter(r=>r.n!=='Druídico')}),g=F.rasgosNivel(sin,datos,textos);
  assert.ok(g.magia.sp.includes('Hablar con los animales'));assert.ok(!g.rasgos.some(r=>r.n==='Druídico'));
  const q=F.conjuroQuitar(g,'Hablar con los animales').f;assert.equal(F.daFaltan(q,datos).length,0);
});
test('el conjuro elegido que pasa a ser siempre preparado deja su hueco, y lo que da el nivel no se ofrece',()=>{
  const f=ficha('druida',2,{conjuros:['Curar heridas','Guía'],magia:{niv:{'Curar heridas':1},prep:['Curar heridas']}});
  const nd=F.nivelDa(f,'druida',datos,{subclase:'Círculo de la luna'},textos),p=nd.pide.find(x=>x.id==='preparados');
  assert.equal(p.libre,1);assert.equal(p.n,F.nivelDa(f,'druida',datos,{subclase:'Círculo del mar'},textos).pide.find(x=>x.id==='preparados').n+1);assert.ok(p.no.includes('Curar heridas'));
  const e=F.nivelDa(f,'druida',datos,{subclase:'Círculo de las estrellas'},textos);assert.equal(e.pide.find(x=>x.id==='trucos').n,1);
  assert.ok(F.nivelFalta({pide:[{id:'preparados',t:'conjuro',n:1,no:['Rayo lunar']}]},{pick:{preparados:['Rayo lunar']}}).length);
  assert.ok(F.nivelFalta({pide:[{id:'a',t:'truco',n:1},{id:'b',t:'truco',n:1}]},{pick:{a:['Guía'],b:['guia']}}).includes('b'),'el mismo en dos apartados');
});
test('Furia elemental: la opción se guarda con su texto y su efecto cambia a nivel 15',()=>{
  const f=n=>ficha('druida',n,{eleg:{furia_elemental:'golpe'},rasgos:[{id:'g',n:'Furia elemental: Golpe primordial',txt:''}]});
  assert.match(f(7).rasgos.find(r=>r.id==='g').txt,/1d8/);assert.doesNotMatch(f(7).rasgos.find(r=>r.id==='g').txt,/Lanzamiento potente/);
  assert.equal(F.derivados(f(7),datos).dano[0].v,'1d8');assert.equal(F.derivados(f(15),datos).dano[0].v,'2d8');
});
test('descansos: dados de golpe y PG temporales; cada dado cura al menos 1',()=>{
  const f=con(ficha('druida',10),{temp:7,hp:5,dgUsados:{druida:9}}),g=F.descansoLargo(f).f;assert.equal(g.dgUsados.druida,0);assert.equal(g.temp,0);
  const d=con(ficha('druida',3,{car:{con:6}}),{hp:1,dgUsados:{}});assert.equal(F.descansoCorto(d,[{c:'druida',v:1}]).f.hp,2);
});
test('Círculo de la tierra: el descanso largo ofrece cambiar de terreno y se cambian sus conjuros y la resistencia',()=>{
  const f=F.descansoLargo(ficha('druida',10,{subclase:'Círculo de la tierra',eleg:{terreno:'árido'}})).f;assert.ok(F.decisiones(f,datos,'largo').some(d=>d.id==='druida-terreno'));
  const g=F.opcionCambiar(f,'druida-terreno','polar',datos,textos).f;
  assert.ok(g.magia.sp.includes('Cono de frío')&&!g.conjuros.includes('Bola de fuego'));assert.ok(g.magia.sp.includes('Hablar con los animales'));
  assert.deepEqual(F.derivados(g,datos).resiste.map(x=>x.tipos[0]),['frío']);assert.ok(!g.dec['druida-terreno']);assert.equal(F.opcionCambiar(f,'druida-terreno','luna',datos,textos).ok,false);
});
test('Recuperación natural y arcana: hasta la mitad del nivel hacia arriba, nivel 5 o menos, una vez por descanso largo',()=>{
  const m=con(ficha('mago',7),{slotsUsados:[4,3,3,1]});assert.equal(F.recEspacios(m,'mago-recuperacion').tope,4);
  assert.equal(F.recuperarEspacios(m,'mago-recuperacion',[1,0,0,1]).error,'demasiados_espacios');const g=F.recuperarEspacios(m,'mago-recuperacion',[1,0,1]).f;
  assert.deepEqual(g.slotsUsados.slice(0,4),[3,3,2,1]);assert.equal(F.recuperarEspacios(g,'mago-recuperacion',[1]).error,'agotado');
  assert.ok(!F.descansoCorto(g,[]).f.dec['mago-recuperacion'],'con el uso gastado no se ofrece');assert.ok(F.descansoCorto(m,[]).f.dec['mago-recuperacion']);
  assert.ok(!F.descansoLargo(F.descansoCorto(m,[]).f).f.dec['mago-recuperacion']);
});
test('intercambios del druida: Resurgimiento salvaje, Forma perenne, Mago de la naturaleza y Paso de la luz lunar',()=>{
  const f=ficha('druida',20,{subclase:'Círculo de la luna'}),fs='druida:forma_salvaje',usa=(g,k,n)=>con(g,{recursos:g.recursos.map(r=>r.a===k?{...r,uso:n}:r)});
  assert.equal(F.intercambiar(f,'resurgir_uso',1,datos).ok,false,'aún le quedan usos');
  let g=F.intercambiar(usa(f,fs,4),'resurgir_uso',1,datos).f;assert.equal(rec(g,fs).uso,3);assert.equal(g.slotsUsados[0],1);
  g=F.intercambiar(g,'resurgir_espacio',0,datos).f;assert.equal(rec(g,fs).uso,4);assert.equal(g.slotsUsados[0],0);assert.equal(F.intercambiar(con(g,{slotsUsados:[1]}),'resurgir_espacio',0,datos).ok,false);
  assert.equal(rec(F.intercambiar(g,'perenne',0,datos).f,fs).uso,3);
  g=F.intercambiar(con(f,{slotsUsados:[0,0,0,0,0,1]}),'mago_naturaleza',3,datos).f;assert.equal(rec(g,fs).uso,3);assert.equal(g.slotsUsados[5],0);
  assert.equal(F.intercambiar(usa(f,'druida:paso_lunar',1),'paso_uso',1,datos).ok,false,'pide nivel 2 o superior');assert.equal(rec(F.intercambiar(usa(f,'druida:paso_lunar',1),'paso_uso',2,datos).f,'druida:paso_lunar').uso,0);
});
test('mejora de característica: también se ofrecen las dotes de origen, con sus elecciones',()=>{
  const f=ficha('druida',7,{dotes:['Iniciado en la magia (Clérigo)']}),l=F.dotesElegibles(f,D.dotes,datos,8).map(d=>d.n);
  for(const d of D.dotes.filter(x=>x.cat==='Origen'))assert.ok(l.includes(d.n),d.n);assert.ok(!D.dotes.some(x=>x.cat==='Estilo de combate'&&l.includes(x.n)));
  const mi=D.dotes.find(x=>x.n==='Iniciado en la magia');assert.deepEqual(F.doteDa(f,mi,8).pide[0].ops,['Druida','Mago']);assert.equal(F.doteDa(f,mi,8,{'dote.lista':['Mago']}).pide.length,4);
  assert.equal(F.hpMax(con(f,{dotes:['Don de la fortaleza']})),F.hpMax(con(f,{dotes:[]}))+40);
});
