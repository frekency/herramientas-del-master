// Espacios creados de más, rasgos opcionales de El caldero de Tasha, bonos al daño de los trucos, lecciones repetidas, multiclase y Linaje personalizado.
import {testM as test,MANUAL as D} from './manual.mjs';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const window={};new Function('window',PAGE.match(/<script id="ficha-core">([\s\S]*?)<\/script>/)[1])(window);
const F=window.Ficha,fold=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
const datos=Object.fromEntries(D.clases.map(x=>[fold(x.n),x])),textos=D.rasgos;
const niv=(...l)=>l.flatMap(([c,n])=>Array.from({length:n},()=>({c,hp:5})));
const ficha=(l,x={})=>F.sincRecursos(F.norm({id:'a',nombre:'X',car:{fue:10,des:14,con:14,int:16,sab:16,car:18},niveles:niv(...l),...x}),datos);
const bien=r=>{assert.ok(r.ok,r.error);return r.f;},rec=(f,a)=>f.recursos.find(r=>r.a===a),cj=n=>D.conjuros.find(c=>c.n===n),cambio=(f,id)=>F.derivados(f,datos).cambios.find(x=>x.id===id);

test('Fuente de magia crea espacios por encima del máximo, que se van con el descanso largo y no suben el nivel de conjuro',()=>{
  let f=ficha([['hechicero',5]]);const x=cambio(f,'puntos_espacio');
  assert.deepEqual(F.cambioOpciones(f,x).ops,[1,2,3],'sin haber gastado ninguno; con 5 puntos, hasta nivel 3');
  f=bien(F.intercambiar(f,'puntos_espacio',3,datos,{}));
  assert.equal(F.espacios(f).slots[2],3);assert.equal(F.espacios(f).base[2],2);assert.equal(rec(f,'hechicero:hechiceria').uso,5);
  f=bien(F.usarSlot(bien(F.usarSlot(bien(F.usarSlot(f,3,{})),3,{})),3,{}));assert.equal(f.slotsUsados[2],3);assert.equal(F.usarSlot(f,3,{}).ok,false);
  f=bien(F.descansoLargo(f,{}));assert.equal(F.espacios(f).slots[2],2);assert.ok(!f.slotsMas);assert.equal(f.slotsUsados[2],0);
  let g=ficha([['hechicero',5]],{slotsUsados:[1]});g=bien(F.intercambiar(g,'puntos_espacio',1,datos,{}));assert.equal(g.slotsUsados[0],0);assert.ok(!g.slotsMas,'si había uno gastado, vuelve ese');
  let h=ficha([['hechicero',3]],{slotsMas:[0,0,0,1]});assert.equal(F.nivelConjMax(h),2);
});
test('druida: Resurgimiento salvaje y Mago de la naturaleza dan el espacio aunque no se haya gastado ninguno',()=>{
  let f=ficha([['druida',5]]);f=bien(F.intercambiar(f,'resurgir_espacio',0,datos,{}));assert.equal(F.espacios(f).slots[0],5);assert.equal(rec(f,'druida:forma_salvaje').uso,1);
  let g=ficha([['druida',20]]);assert.deepEqual(F.cambioOpciones(g,cambio(g,'mago_naturaleza')).ops,[1,2,3,4]);g=bien(F.intercambiar(g,'mago_naturaleza',4,datos,{}));assert.equal(F.espacios(g).slots[7],2);
});
test('Mano de misericordia suprema gasta su uso y además 5 puntos de concentración',()=>{
  let f=ficha([['monje',17]],{subclase:'Guerrero de la misericordia'});const c0=rec(f,'monje:concentracion').max;
  const pocos=JSON.parse(JSON.stringify(f));pocos.recursos.find(r=>r.a==='monje:concentracion').uso=c0-4;assert.equal(F.activar(F.norm(pocos),'suprema',datos,{}).error,'agotado');
  f=bien(F.activar(f,'suprema',datos,{}));assert.equal(rec(f,'monje:concentracion').uso,5);assert.equal(rec(f,'monje:suprema').uso,1);
});
test('Descarga agónica suma Carisma a su truco y Lanzamiento potente suma Sabiduría a los de la clase',()=>{
  const d=(f,n,x={})=>F.conjuroDados(cj(n),{nv:F.nivel(f),trucos:F.trucosMas(f),...x}).dado;
  const b=ficha([['brujo',5]],{rasgos:[{n:'Invocación: Descarga agónica (Descarga sobrenatural)'}]});
  assert.equal(d(b,'Descarga sobrenatural'),'1d10+4');assert.ok(!/\+/.test(d(b,'Toque helado')));assert.deepEqual(F.comoCombatiente(b).spc.trucos,[{v:4,n:'descarga sobrenatural'}]);
  const c=ficha([['clerigo',7]],{eleg:{golpes_benditos:'potente'}});assert.equal(d(c,'Llama sagrada'),'2d8+3');assert.ok(!/\+/.test(d(c,'Descarga de fuego')),'no es de su lista');
  assert.equal(d(ficha([['clerigo',7]],{eleg:{golpes_benditos:'golpe'}}),'Llama sagrada'),'2d8');
  const z=cj('Bola de fuego');assert.equal(F.conjuroDados(z,{L:3,trucos:[{v:3,cls:'mago'}]}).dado,'8d6','a los conjuros con nivel no');
});
test('Lecciones de los primeros: una dote de origen distinta cada vez, con lo que pide cada una',()=>{
  const f=ficha([['brujo',1]],{conjuros:['Descarga sobrenatural','Toque helado'],rasgos:[{n:'Invocación: Pacto del filo'}]}),dotes=D.dotes;
  const pick={invocaciones:0},base=F.nivelDa(f,'brujo',datos,{pick:{},dotes},textos),L=base.pide.find(p=>p.et==='Invocación');assert.equal(L.n,2);
  pick[L.id]=['Lecciones de los primeros (Habilidoso)','Lecciones de los primeros (Iniciado en la magia)'];delete pick.invocaciones;
  let nd=F.nivelDa(f,'brujo',datos,{pick,dotes},textos);assert.ok(nd.pide.some(p=>p.id==='dote.2.hh'));assert.ok(nd.pide.some(p=>p.id==='dote.3.lista'));
  Object.assign(pick,{'dote.2.hh':['sigilo','historia','medicina'],'dote.3.lista':['Druida'],'dote.3.apt':['sab']});nd=F.nivelDa(f,'brujo',datos,{pick,dotes},textos);
  assert.ok(nd.pide.some(p=>p.id==='dote.3.tr'));Object.assign(pick,{'dote.3.tr':['Druidismo','Saber druídico'].filter(cj).concat(['Guía','Resistencia']).slice(0,2),'dote.3.cj':['Enredar']});
  for(const p of nd.pide)if(!pick[p.id])pick[p.id]=D.conjuros.filter(c=>(p.t==='truco'?!c.lv:c.lv===1)&&(c.cls||[]).includes('Brujo')&&!f.conjuros.includes(c.n)).slice(0,p.n).map(c=>c.n);
  const g=bien(F.subirNivel(f,{c:'brujo',hp:5},{pick,dotes,lv:{Enredar:1}},datos,textos,null,{}));
  assert.deepEqual(g.dotes,['Habilidoso','Iniciado en la magia (Druida)']);assert.equal(g.habil.sigilo,1);assert.ok(g.magia.sp.includes('Enredar'));assert.ok(!g.eleg.dotepend);
  assert.ok(g.rasgos.some(r=>r.n==='Invocación: Lecciones de los primeros (Habilidoso)'));
  const h=bien(F.opcionSustituir(g,'Invocación','Lecciones de los primeros (Iniciado en la magia)','Vista del diablo',''));
  assert.deepEqual(h.dotes,['Habilidoso']);assert.ok(!h.conjuros.includes('Enredar'));assert.ok(!h.rasgos.some(r=>/^Iniciado/.test(r.n)));
});
test('una dote que llega sustituyendo a otra invocación deja lo suyo en «Decisiones»; las fichas de antes pasan al nombre nuevo',()=>{
  let f=ficha([['brujo',2]],{rasgos:[{n:'Invocación: Vista del diablo'}]});
  f=bien(F.opcionSustituir(f,'Invocación','Vista del diablo','Lecciones de los primeros (Iniciado en la magia)',''));
  const g=()=>F.claseFalta(f,datos).find(p=>p.t==='grupo');assert.deepEqual(g().pide.map(p=>p.id),['dote.lista']);
  f=bien(F.doteElegir(f,g().id,{pick:{'dote.lista':['Mago']}},datos));assert.deepEqual(g().pide.map(p=>p.id),['dote.apt','dote.tr','dote.cj']);
  f=bien(F.doteElegir(f,g().id,{pick:{'dote.apt':['int'],'dote.tr':['Luz','Mano de mago'],'dote.cj':['Escudo']},lv:{Escudo:1}},datos));
  assert.deepEqual(f.dotes,['Iniciado en la magia (Mago)']);assert.equal(g(),undefined);assert.ok(f.magia.sp.includes('Escudo'));
  const v=ficha([['brujo',2]],{dotes:['Músico'],eleg:{lecciones:'Músico'},rasgos:[{n:'Invocación: Lecciones de los primeros'}]});
  assert.ok(v.rasgos.some(r=>r.n==='Invocación: Lecciones de los primeros (Músico)'));assert.ok(!v.eleg.lecciones);
});
test('los brujos ya creados reciben los conjuros de sus invocaciones, y lo que se quita a mano no vuelve',()=>{
  let f=F.rasgosNivel(ficha([['brujo',5]],{rasgos:[{n:'Invocación: Armadura de sombras'},{n:'Invocación: Pacto de la cadena'}]}),datos,textos);
  for(const n of ['Armadura de mago','Encontrar familiar'])assert.ok(f.magia.sp.includes(n),n);
  f=F.rasgosNivel(bien(F.conjuroQuitar(f,'Armadura de mago')),datos,textos);assert.ok(!f.conjuros.includes('Armadura de mago'));
});
test('Servirse del poder divino: gasta Canalizar divinidad y devuelve un espacio gastado de nivel bajo',()=>{
  let f=bien(F.opcionalPoner(ficha([['clerigo',5]]),'Servirse del poder divino','<p>x</p>',datos));assert.equal(rec(f,'clerigo:servirse').max,1);
  assert.deepEqual(F.cambioOpciones(f,cambio(f,'servirse')).ops,[]);
  f=F.norm({...f,slotsUsados:[1,1,1]});assert.deepEqual(F.cambioOpciones(f,cambio(f,'servirse')).ops,[1,2],'competencia +3: hasta nivel 2');
  f=bien(F.intercambiar(f,'servirse',2,datos,{}));assert.deepEqual(f.slotsUsados.slice(0,3),[1,0,1]);assert.equal(rec(f,'clerigo:canalizar').uso,1);assert.equal(rec(f,'clerigo:servirse').uso,1);
  assert.equal(F.opcionalPoner(f,'Servirse del poder divino','',datos).error,'ya_esta');assert.equal(F.opcionalPoner(ficha([['clerigo',1]]),'Servirse del poder divino','',datos).error,'no_existe');
  assert.ok(!rec(bien(F.opcionalQuitar(f,'Servirse del poder divino',datos)),'clerigo:servirse'));
});
test('Oponente predilecto reemplaza a Enemigo predilecto, y al quitarlo vuelve',()=>{
  let f=F.rasgosNivel(ficha([['explorador',6]]),datos,textos);assert.ok(rec(f,'explorador:enemigo_predilecto'));assert.ok(f.conjuros.includes('Marca del cazador'));
  f=F.rasgosNivel(bien(F.opcionalPoner(f,'Oponente predilecto','',datos)),datos,textos);
  assert.ok(!rec(f,'explorador:enemigo_predilecto'));assert.ok(!f.conjuros.includes('Marca del cazador'));assert.ok(!f.rasgos.some(r=>fold(r.n)==='enemigo predilecto'));assert.equal(rec(f,'explorador:oponente').max,3);
  f=bien(F.activar(f,'oponente',datos,{}));assert.ok(F.derivados(f,datos).dano.some(x=>x.v==='1d6'));
  f=F.rasgosNivel(bien(F.opcionalQuitar(f,'Oponente predilecto',datos)),datos,textos);assert.ok(rec(f,'explorador:enemigo_predilecto'));assert.ok(f.conjuros.includes('Marca del cazador'));assert.ok(f.rasgos.some(r=>fold(r.n)==='enemigo predilecto'));
});
test('Conciencia primigenia: sus conjuros y sus usos llegan con el nivel',()=>{
  let f=F.rasgosNivel(bien(F.opcionalPoner(ficha([['explorador',4]]),'Conciencia primigenia','',datos)),datos,textos);assert.ok(f.magia.sp.includes('Hablar con los animales'));assert.ok(!f.conjuros.includes('Sentidos de la bestia'));
  f=F.rasgosNivel(F.norm({...f,niveles:niv(['explorador',9])}),datos,textos);assert.ok(f.magia.sp.includes('Hablar con las plantas'));assert.equal(f.recursos.filter(r=>/Conciencia/.test(r.n)).length,3);
});
test('monje: Curación acelerada, Golpes certeros y Arma propia; hechicero: Guía mágica',()=>{
  let f=ficha([['monje',5]]);for(const n of ['Curación acelerada','Golpes certeros','Arma propia'])f=bien(F.opcionalPoner(f,n,'',datos));
  const e=F.derivados(f,datos).estados.find(x=>x.id==='curacion_acelerada');assert.deepEqual([e.cura.dado,e.cura.mas],['1d8',3]);
  f=bien(F.activar(bien(F.activar(f,'curacion_acelerada',datos,{})),'certero_c',datos,{}));assert.equal(rec(f,'monje:concentracion').uso,5);
  f=bien(F.armaPropia(f,'Espada larga'));f=bien(F.armaPropia(f,'Espada larga'));assert.equal(f.rasgos.filter(r=>/^Arma propia: /.test(r.n)).length,1);
  const O=new Map(D.objetos.map(o=>[fold(o.n),o])),g=bien(F.invAnadir(f,{n:'Espada larga',q:1,ub:'equipado'}));
  assert.equal(F.statblock(F.norm({...g,car:{...g.car,des:18}}),datos,n=>O.get(fold(n)),()=>null).autos.find(a=>/^Espada larga/.test(a.n)).ab,'des');
  let h=bien(F.opcionalPoner(ficha([['hechicero',5]]),'Guía mágica','',datos));h=bien(F.activar(h,'guia_magica',datos,{}));assert.equal(rec(h,'hechicero:hechiceria').uso,1);
});
test('Técnica superior: su dado y una maniobra aparte de las del Maestro del combate',()=>{
  let f=bien(F.opcionalPoner(ficha([['guerrero',3]],{subclase:'Maestro del combate'}),'Técnica superior','',datos));assert.equal(rec(f,'guerrero:tecnica').max,1);
  const L=()=>F.claseFalta(f,datos).filter(p=>p.et==='Maniobra').map(p=>p.n);assert.deepEqual(L(),[1,3]);
  f=bien(F.elegir(f,{pide:[F.claseFalta(f,datos).find(p=>p.id==='tecnica')]},{pick:{tecnica:['Parada']}},datos));assert.deepEqual(L(),[3]);
  f=bien(F.opcionalQuitar(f,'Técnica superior',datos));assert.ok(!f.rasgos.some(r=>r.n==='Maniobra: Parada'));
});
test('Versatilidad marcial y bárdica: se ofrecen en los niveles con mejora de característica',()=>{
  let f=bien(F.opcionalPoner(ficha([['paladin',7]],{dotes:['Defensa']}),'Versatilidad marcial','',datos));const mej={mejora:{car:2}},sube=(g,c,n)=>bien(F.subir(F.norm({...g,car:{...g.car,car:14}}),{c,hp:5,...(n?mej:{})},null,{}));
  let g=sube(f,'paladin',true);assert.ok(g.dec['paladin-estilo']);g=bien(F.estiloSustituir(g,'Defensa','Duelo'));assert.ok(!g.dec['paladin-estilo']);assert.deepEqual(g.dotes[0],'Duelo');
  assert.ok(!sube(g,'paladin',false).dec['paladin-estilo']);
  let b=ficha([['bardo',4]],{habil:{sigilo:2,historia:1}});b=bien(F.periciaCambiar(b,'sigilo','historia'));assert.deepEqual([b.habil.sigilo,b.habil.historia],[1,2]);
});
test('multiclase: lo que falta por elegir se junta de todas las clases, cada una con su lista y su nivel',()=>{
  const f=ficha([['clerigo',3],['mago',2]],{habil:{sigilo:1}}),p=F.claseFalta(f,datos).map(x=>x.id);assert.ok(p.includes('orden'));assert.ok(F.claseFalta(ficha([['clerigo',3],['picaro',1]],{habil:{sigilo:1,historia:1}}),datos).some(x=>x.id==='pericia'&&x.n===2));
  const q=F.conjurosFaltan(f,datos);assert.equal(q.tr,6);assert.equal(q.pr,6+5);assert.deepEqual(q.de.map(o=>[o.c,o.max,o.libro]),[['clerigo',2,false],['mago',1,true]]);
  const e=ficha([['explorador',2],['druida',1]],{dotes:['Guerrero druídico']});assert.equal(F.claseFalta(e,datos).find(x=>x.id==='estilo.tr').n,2);assert.equal(F.conjurosFaltan(e,datos).tr,2);
  const e2=F.norm({...e,conjuros:['Guía','Resistencia']});assert.ok(!F.claseFalta(e2,datos).some(x=>x.id==='estilo.tr'));assert.equal(F.conjurosFaltan(e2,datos).tr,2);
});
test('Mente de hierro: quien ya salva con Sabiduría elige Inteligencia o Carisma',()=>{
  const f=ficha([['explorador',6]],{subclase:'Acechador en la penumbra',salvac:['sab'],dotes:['Resiliente']}),p=F.nivelDa(f,'explorador',datos,{},textos).pide.find(x=>x.t==='salva');assert.deepEqual(p.ops,['int','car']);
  assert.ok(!F.nivelDa(ficha([['explorador',6]],{subclase:'Acechador en la penumbra'}),'explorador',datos,{},textos).pide.some(x=>x.t==='salva'));
  let g=ficha([['explorador',8]],{subclase:'Acechador en la penumbra',salvac:['sab'],dotes:['Resiliente']});const q=F.claseFalta(g,datos).find(x=>x.t==='salva');g=bien(F.elegir(g,{pide:[q]},{pick:{salva:['car']}},datos));
  assert.ok(g.salvac.includes('car'));assert.ok(!F.claseFalta(g,datos).some(x=>x.t==='salva'));
});
test('Linaje personalizado: +2, tamaño, dote y visión en la oscuridad o habilidad; todo una sola vez',()=>{
  const hab=['sigilo','historia'].map(v=>({v,n:v})),esp={n:'Linaje personalizado',vel:'9 m',rs:[],el:[{id:'tam',n:'Tamaño',ef:'tam',ops:[{v:'Pequeño',n:'Pequeño'}]},{id:'mejora',n:'Mejora de característica',ef:'car',ops:[{v:'con',n:'Constitución +2'},{v:'ninguna',n:'Ninguna'}]},{id:'dote',n:'Dote',ef:'dote',ops:'dotes'},
    {id:'variante',n:'Rasgo variante',ops:[{v:'vision',n:'Visión en la oscuridad',d:'Tienes visión en la oscuridad con un alcance de 18 m.'},{v:'habilidad',n:'Competencia en una habilidad',d:''}]},{id:'habilidad',n:'Habilidad del linaje',ef:'hab',req:'variante',reqv:'habilidad',ops:hab}]};
  const pon=v=>F.sincEspecie(ficha([['mago',1]],{especie:esp.n,lin:{v}}),esp);
  let f=pon({tam:'Pequeño',mejora:'con',dote:'Alerta',variante:'vision',habilidad:'sigilo'});
  assert.equal(f.car.con,16);assert.equal(f.hp,F.hpMax(f));assert.equal(f.tamano,'Pequeño');assert.deepEqual(f.dotes,['Alerta']);assert.equal(F.visAuto(f).osc,18);assert.ok(!f.habil.sigilo,'eligió visión');
  f=F.sincEspecie(F.norm({...f,niveles:niv(['mago',2])}),esp);assert.equal(f.car.con,16,'el +2 no se repite al subir');
  const g=pon({mejora:'ninguna',variante:'habilidad',habilidad:'sigilo'});assert.equal(g.car.con,14);assert.equal(g.habil.sigilo,1);assert.equal(F.visAuto(g).osc,0);
});
test('Senda del corazón salvaje: sus conjuros de nivel 3 y 10; la opción de la furia se elige al enfurecerse, no al subir',()=>{
  const da=n=>F.nivelDa(ficha([['barbaro',n-1]],{subclase:'Senda del corazón salvaje'}),'barbaro',datos,{},textos);
  assert.deepEqual(da(3).da.flatMap(x=>x.l||[]).map(x=>[].concat(x)[0]),['Hablar con los animales','Sentidos de la bestia']);assert.deepEqual(da(10).da.flatMap(x=>x.l||[]).map(x=>[].concat(x)[0]),['Comunión con la naturaleza']);
  assert.ok(![...da(3).pide,...da(14).pide].some(x=>x.t==='opcion'));
});
test('gnomo de los bosques: Hablar con los animales queda como conjuro de nivel 1, también en las fichas que lo tenían como truco',()=>{
  const e=D.especies.find(x=>x.n==='Gnomo'),lv=n=>(cj(n)||{}).lv,f0=ficha([['brujo',1]],{especie:'Gnomo',lin:{v:{linaje:'gnomo_de_los_bosques',apt:'car'}}}),n='Hablar con los animales';
  assert.equal(F.sincEspecie(f0,e,lv).magia.niv[n],1);
  const vieja=F.sincEspecie(f0,e);assert.ok(!vieja.magia.niv[n]);const g=F.sincEspecie(vieja,e,lv);assert.equal(g.magia.niv[n],1);assert.ok(!g.magia.niv['Ilusión menor']);assert.ok(g.magia.sp.includes(n));
});
