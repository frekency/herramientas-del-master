// Persecuciones (js/core/persecucion-core.js, reglas de «Chases» del DMG 2024): avance y alcance, Dash y cansancio, modo manual, Sigilo en la cuenta 0,
// complicaciones con tablas inventadas (el módulo no lleva las del libro), fin por captura o escape, normalización y serialización. Puro: sin DOM.
// Las tablas de estas pruebas son de pega, no las del libro; el módulo nunca tira dados (se comprueba).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE,PAGE_RAW,read} from './lib.mjs';

const window={};new Function('window',PAGE.match(/<script id="persecucion-core">([\s\S]*?)<\/script>/)[1])(window);
const C=window.Persecucion;

const TABLA={id:'prueba12',nombre:'Tabla de prueba',dado:12,entradas:[
  {rango:'1',texto:'Un obstáculo de pega cierra el paso.',tirada:{tipo:'salvacion',caracteristicas:['DES'],cd:10},enFallo:{costeCas:2}},
  {rango:'2',texto:'Una multitud de pega.',tirada:{tipo:'salvacion',caracteristicas:['FUE','DES','CAR'],cd:12},enFallo:{costeCas:2,danio:'1d4 contundente'},enExito:{texto:'Se abre paso sin problema'}},
  {rango:'3',texto:'Suelo resbaladizo de pega.',tirada:{tipo:'salvacion',caracteristicas:['DES'],cd:10},enFallo:{condicion:'derribado',costeVel:0.5}},
  {rango:'4',texto:'Polvo de pega.',tirada:{tipo:'salvacion',caracteristicas:['CON'],cd:10},enFallo:{velFactor:0.5}},
  {rango:'5',texto:'Un bache de pega, sin tirada.',efecto:{costeCas:1}},
  {rango:'6–12',texto:'Nada de nada.',ninguna:true}]};
C.setTablas([TABLA]);

const P=(id,rol,vel,init,extra={})=>({id,nombre:id.toUpperCase(),rol,vel,init,...extra});
function armar(parts,{distancia=10,modo='auto',config={},entorno={}}={}){
  const s=C.vacia({modo,config,entorno});
  for(const p of parts)assert.ok(C.anadir(s,p).ok);
  const r=C.iniciar(s,{distancia});assert.ok(r.ok,r.error);
  return s;
}
const q=(s,id)=>s.participantes.find(x=>x.id===id);
// el participante en turno se mueve (con Dash) y cierra su turno; devuelve el resultado de cerrar (o del movimiento si la persecución acaba ahí)
function turno(s,{dashes=0,avance}={}){
  const r=C.mover(s,{dashes,avance});assert.ok(r.ok,r.error);
  return s.fase==='turnos'?C.terminarTurno(s):r;
}
function resolverTodo(s,total){
  let n=0;
  while(s.pendientes.length&&n++<20){const r=C.resolver(s,{id:s.pendientes[0].id,total});assert.ok(r.ok,r.error);}
}
const ok=r=>{assert.ok(r.ok,r.error);return r;};

test('unidades: casillas de 1,5 m (5 pies) y velocidades en metros, pies o casillas',()=>{
  assert.equal(C.casillas(9),6);assert.equal(C.casillas(10.5),7);assert.equal(C.casillas(13.5),9);assert.equal(C.casillas(0),0);assert.equal(C.casillas(1.4),0);
  assert.equal(C.aMetros(6),9);assert.equal(C.aMetros(7),10.5);
  assert.equal(C.velocidadDe(9),9);assert.equal(C.velocidadDe('9 m'),9);assert.equal(C.velocidadDe('9,5 m'),9.5);
  assert.equal(C.velocidadDe('30 ft.'),9);assert.equal(C.velocidadDe('30 pies'),9);assert.equal(C.velocidadDe('40 ft., fly 60 ft.'),12);
  assert.equal(C.velocidadDe('6 casillas'),9);assert.equal(C.velocidadDe('9 m, trepar 9 m'),9);
  assert.equal(C.velocidadDe('nada'),null);assert.equal(C.velocidadDe(null),null);assert.equal(C.velocidadDe(-3),null);
  assert.equal(C.modDe(10),0);assert.equal(C.modDe(16),3);assert.equal(C.modDe(7),-2);
});

test('avance y alcance: el más rápido se acerca por turnos y la presa es alcanzada',()=>{
  // la presa a 9 m (6 casillas) y el perseguidor a 12 m (8): empiezan a 10 casillas
  const s=armar([P('q','presa',9,15),P('a','perseguidor',12,10)],{distancia:10});
  assert.deepEqual(C.distancias(s).map(d=>d.gap),[10]);
  assert.equal(C.turnoActual(s).id,'q');
  const r=ok(C.mover(s,{}));
  assert.equal(r.avance,6);assert.equal(q(s,'q').pos,16);assert.match(r.registro[0],/avanza 6 casillas \(9 m\)/);
  ok(C.terminarTurno(s));assert.equal(C.turnoActual(s).id,'a');
  ok(C.mover(s,{}));assert.equal(q(s,'a').pos,8);
  assert.deepEqual(C.distancias(s).map(d=>d.gap),[8]);assert.deepEqual(C.lider(s),{id:'a',nombre:'A',pos:8});
  ok(C.terminarTurno(s));
  // tras el último turno la cuenta 0 sale sola (la presa sigue a la vista: falla sin tirar) y empieza la ronda 2
  assert.equal(s.fase,'turnos');assert.equal(s.ronda,2);assert.equal(C.turnoActual(s).id,'q');assert.equal(s.pendientes.length,0);
  for(const gap of [6,4,2]){turno(s);turno(s);assert.deepEqual(C.distancias(s).map(d=>d.gap),[gap]);}
  assert.equal(s.fase,'turnos','a 2 casillas aún no la alcanza (alcance de captura: 1)');
  turno(s);const f=turno(s);
  assert.equal(s.fase,'terminada');assert.equal(s.resultado.motivo,'captura');assert.equal(q(s,'q').fuera,'capturado');
  assert.ok(f.registro.some(t=>/alcanza a Q/.test(t)));
  assert.deepEqual(C.verificar(s),[]);
  assert.equal(C.mover(s,{}).ok,false);
});

test('con la misma velocidad la distancia no cambia, y varios perseguidores: el líder es el más adelantado',()=>{
  const s=armar([P('q','presa',9,15),P('a','perseguidor',9,10),P('b','perseguidor',9,8)],{distancia:8});
  for(let i=0;i<3;i++){turno(s);turno(s);turno(s);}
  assert.deepEqual(C.distancias(s).map(d=>d.gap),[8]);
  C.corregir(s,'b',{pos:q(s,'a').pos+3});
  assert.equal(C.lider(s).id,'b');assert.deepEqual(C.distancias(s).map(d=>d.gap),[5]);
  assert.equal(C.resumen(s).distancia,5);assert.equal(C.resumen(s).distanciaM,7.5);
});

test('captura: alcance configurable, sin captura automática y escape opcional por distancia',()=>{
  let s=armar([P('q','presa',9,15),P('a','perseguidor',9,10)],{distancia:2,config:{captura:2}});
  assert.equal(s.fase,'terminada','a la distancia de captura al empezar: ya está alcanzada');assert.equal(s.resultado.motivo,'captura');
  s=armar([P('q','presa',9,15),P('a','perseguidor',9,10)],{distancia:1,config:{capturaAuto:false}});
  assert.equal(s.fase,'turnos','sin captura automática el máster decide');
  // la presa (8 casillas) gana 2 por ronda al perseguidor (6): de 3 pasa a 11, a 5 y, al volver a moverse, a 13 (más de 12)
  s=armar([P('q','presa',12,15),P('a','perseguidor',9,10)],{distancia:3,config:{escapeDist:12}});
  turno(s);assert.equal(s.fase,'turnos');turno(s);assert.deepEqual(C.distancias(s).map(d=>d.gap),[5]);turno(s);
  assert.equal(s.fase,'terminada');assert.equal(s.resultado.motivo,'escape');assert.equal(q(s,'q').fuera,'escapo');
  s=armar([P('q','presa',12,15),P('a','perseguidor',9,10)],{distancia:5});
  for(let i=0;i<5;i++){turno(s);turno(s);}
  assert.equal(s.fase,'turnos','sin escapeDist la distancia sola no basta (el libro no la da)');
});

test('Dash: 3 + CON gratis (mínimo 1); los de más piden salvación de CON CD 10 y dan cansancio',()=>{
  assert.equal(C.dashesGratis({con:0}),3);assert.equal(C.dashesGratis({con:2}),5);assert.equal(C.dashesGratis({con:-1}),2);
  assert.equal(C.dashesGratis({con:-4}),1,'mínimo una vez');assert.equal(C.dashesGratis({con:-5}),1);
  const s=armar([P('q','presa',9,15),P('a','perseguidor',12,10)],{distancia:40});
  for(let i=0;i<3;i++){
    const r=turno(s,{dashes:1});assert.equal(r.necesitaTirada.length,0,'los tres primeros Dash son gratis');
    assert.equal(q(s,'q').pos,40+12*(i+1));turno(s);}
  assert.equal(C.dashesRestantes(q(s,'q')),0);
  // el cuarto Dash: se mueve y al cerrar pide la salvación; el turno no pasa hasta resolverla
  ok(C.mover(s,{dashes:1}));
  const r=ok(C.terminarTurno(s));
  assert.equal(r.necesitaTirada.length,1);
  assert.deepEqual({m:r.necesitaTirada[0].motivo,t:r.necesitaTirada[0].tipo,c:r.necesitaTirada[0].caracteristicas,cd:r.necesitaTirada[0].cd,para:r.necesitaTirada[0].para},
    {m:'dash',t:'salvacion',c:['CON'],cd:10,para:'q'});
  assert.equal(C.turnoActual(s).id,'q');
  assert.equal(C.mover(s,{}).ok,false);assert.equal(C.terminarTurno(s).ok,false,'con tiradas pendientes no se avanza');
  const id=r.necesitaTirada[0].id;
  assert.equal(C.resolver(s,{id}).ok,false,'falta el total');
  const f=ok(C.resolver(s,{id,total:9}));
  assert.equal(q(s,'q').agot,1);assert.match(f.registro[0],/gana 1 nivel de cansancio: 1/);
  assert.equal(C.turnoActual(s).id,'a','resuelta la tirada, el turno pasa solo');
  turno(s);
  // el cansancio quita 1 casilla de velocidad por nivel: (6 − 1) × 2 = 10 con un Dash
  assert.equal(C.velCas(q(s,'q')),5);
  const pos=q(s,'q').pos;ok(C.mover(s,{dashes:1}));assert.equal(q(s,'q').pos,pos+10);
  // superar la salvación (total ≥ CD) no cuesta nada
  const t=ok(C.terminarTurno(s));ok(C.resolver(s,{id:t.necesitaTirada[0].id,total:10}));
  assert.equal(q(s,'q').agot,1);
});

test('Dash: el penalizador de cansancio va en el bono de la salvación y 5 niveles retiran al participante',()=>{
  const s=armar([P('q','presa',9,15,{agot:4,con:2}),P('r','presa',9,14),P('a','perseguidor',9,10)],{distancia:30});
  assert.equal(q(s,'q').agot,4);
  C.corregir(s,'q',{dashes:5});
  ok(C.mover(s,{dashes:1}));
  const r=ok(C.terminarTurno(s));
  assert.equal(r.necesitaTirada[0].bono,2-8,'mod. de CON +2 y −2 por cada nivel de cansancio');
  const f=ok(C.resolver(s,{id:r.necesitaTirada[0].id,total:3}));
  assert.equal(q(s,'q').agot,5);assert.equal(q(s,'q').fuera,'agotado');
  assert.ok(f.registro.some(t=>/5 niveles de cansancio/.test(t)));
  assert.equal(s.fase,'turnos','queda otra presa: la persecución sigue');
  assert.equal(C.turnoActual(s).id,'r');
  assert.deepEqual(C.verificar(s),[]);
  // sin presas en pista termina; si solo quedaba una presa, el motivo es el agotamiento
  const u=armar([P('q','presa',9,15,{agot:4}),P('a','perseguidor',9,10)],{distancia:30});
  C.corregir(u,'q',{dashes:3});
  ok(C.mover(u,{dashes:1}));const t=ok(C.terminarTurno(u));ok(C.resolver(u,{id:t.necesitaTirada[0].id,total:1}));
  assert.equal(u.fase,'terminada');assert.equal(u.resultado.motivo,'agotamiento');
});

test('Dash: dos Dash en un turno con un solo Dash gratis piden una salvación por cada Dash de más',()=>{
  const s=armar([P('q','presa',9,15,{con:-4}),P('a','perseguidor',9,10)],{distancia:40});
  assert.equal(C.dashesGratis(q(s,'q')),1);
  ok(C.mover(s,{dashes:3}));
  const r=ok(C.terminarTurno(s));
  assert.equal(r.necesitaTirada.length,2,'1 gratis y 2 de más');assert.equal(q(s,'q').pos,40+6*4);
});

test('modo manual: el máster fija el avance y corrige contadores, y queda anotado',()=>{
  const s=armar([P('q','presa',9,15),P('a','perseguidor',12,10)],{distancia:10,modo:'manual'});
  assert.equal(C.mover(s,{}).ok,false,'en manual hay que indicar el avance');
  ok(C.mover(s,{avance:4,dashes:1}));assert.equal(q(s,'q').pos,14);assert.equal(q(s,'q').dashes,1);
  ok(C.terminarTurno(s));
  assert.equal(C.turnoActual(s).id,'a','en manual no se calcula nada solo');
  ok(C.mover(s,{avance:0}));assert.equal(q(s,'a').pos,0);
  // ni siquiera con los Dash pasados se piden salvaciones: lo lleva el máster a mano
  C.corregir(s,'q',{dashes:9});
  assert.equal(ok(C.terminarTurno(s)).necesitaTirada.length,0);
  const r=ok(C.corregir(s,'q',{pos:20,dashes:2,agot:1},{nota:'se lo dio la escalera'}));
  assert.equal(q(s,'q').pos,20);assert.equal(q(s,'q').dashes,2);assert.equal(q(s,'q').agot,1);
  assert.match(r.registro[0],/A mano, Q: pos 14 → 20, dashes 9 → 2, agot 0 → 1 \(se lo dio la escalera\)/);
  assert.equal(s.registro.at(-1).t,r.registro[0]);
  assert.equal(ok(C.corregir(s,'q',{pos:20})).aviso,'sin cambios');
  // un valor no válido no cambia nada
  const antes=JSON.stringify(s);
  for(const mal of [{pos:'x'},{pos:''},{agot:9},{fuera:'huyó'},{nada:1},{vel:'rápido'},{enVista:'sí'}])assert.equal(C.corregir(s,'q',mal).ok,false,JSON.stringify(mal));
  assert.equal(JSON.stringify(s),antes);
  // la corrección también vale en modo auto, y el avance fijado a mano sustituye al cálculo
  C.ajustar(s,{modo:'auto'});assert.equal(s.modo,'auto');assert.match(s.registro.at(-1).t,/A mano, persecución: modo manual → auto/);
  ok(C.terminarTurno(s));assert.equal(C.turnoActual(s).id,'a');
  assert.equal(ok(C.mover(s,{id:'a'})).avance,8,'12 m son 8 casillas y en auto se calcula solo');
});

test('modo auto: el avance a mano queda anotado junto al cálculo',()=>{
  const s=armar([P('q','presa',9,15),P('a','perseguidor',12,10)],{distancia:10});
  const r=ok(C.mover(s,{avance:3}));
  assert.equal(r.avance,3);assert.match(r.registro[0],/a mano, el cálculo daba 6/);
  assert.equal(C.mover(s,{avance:1}).ok,false,'ya se movió');
  const u=armar([P('q','presa',9,15),P('a','perseguidor',12,10)],{distancia:10});
  assert.equal(C.mover(u,{id:'a'}).ok,false,'no es su turno');
  for(const mal of [-1,'x',1.5,10000])assert.equal(C.mover(u,{avance:mal}).ok,false,String(mal));
  assert.equal(C.mover(u,{dashes:5}).ok,false,'hasta 4 Dash por turno');assert.equal(C.mover(u,{dashes:-1}).ok,false);
  assert.equal(u.participantes[0].pos,10,'lo rechazado no mueve a nadie');
});

test('Sigilo en la cuenta 0: contra la mayor Percepción pasiva, solo si sale de la vista, escapa si la SUPERA',()=>{
  const parts=[P('q','presa',9,15,{enVista:false}),P('a','perseguidor',9,10,{pasiva:12}),P('b','perseguidor',9,5,{pasiva:15})];
  const s=armar(parts,{distancia:20});
  turno(s);turno(s);
  assert.equal(s.fase,'turnos');const f=turno(s);
  assert.equal(s.fase,'cuenta0');assert.equal(f.necesitaTirada.length,1);
  const t=f.necesitaTirada[0];
  assert.deepEqual({m:t.motivo,t:t.tipo,c:t.caracteristicas,h:t.habilidad,sup:t.superar,cd:t.cd,v:t.ventaja,para:t.para},
    {m:'sigilo',t:'prueba',c:['DES'],h:'sigilo',sup:15,cd:16,v:null,para:'q'});
  const e=ok(C.resolver(s,{id:t.id,total:15}));
  assert.equal(q(s,'q').fuera,null,'empatar con la pasiva no basta');assert.equal(s.fase,'turnos');assert.equal(s.ronda,2);assert.match(e.registro[0],/no logra esconderse/);
  turno(s);turno(s);const g=turno(s);
  assert.equal(g.necesitaTirada[0].superar,15);
  ok(C.resolver(s,{id:g.necesitaTirada[0].id,total:16}));
  assert.equal(s.fase,'terminada');assert.equal(s.resultado.motivo,'escape');assert.equal(q(s,'q').fuera,'escapo');
  // si el de pasiva más alta se retira, cuenta la siguiente
  const u=armar(parts.map(p=>({...p})),{distancia:20});
  C.corregir(u,'b',{fuera:'abandono'});
  turno(u);turno(u);assert.equal(u.pendientes[0].superar,12);
});

test('Sigilo: a la vista falla sin tirar; ventaja y desventaja por el entorno y por el máster se anulan entre sí',()=>{
  const s=armar([P('q','presa',9,15),P('a','perseguidor',9,10,{pasiva:11})],{distancia:20});
  const f=turno(s);turno(s);
  assert.equal(s.pendientes.length,0);assert.equal(s.ronda,2,'a la vista: sin tirada y sigue la persecución');
  assert.ok(s.registro.some(x=>/no puede escapar esta ronda/.test(x.t)));
  C.corregir(s,'q',{enVista:false});
  const cuenta=(cfg)=>{C.ajustar(s,cfg);turno(s);turno(s);const t=s.pendientes[0];ok(C.resolver(s,{id:t.id,total:1}));return t.ventaja;};
  assert.equal(cuenta({escondites:'normal'}),null);
  assert.equal(cuenta({escondites:'muchos'}),'ventaja');
  assert.equal(cuenta({escondites:'normal',gente:'multitud'}),'ventaja');
  assert.equal(cuenta({escondites:'pocos',gente:'normal'}),'desventaja');
  assert.equal(cuenta({escondites:'normal',gente:'vacia'}),'desventaja');
  assert.equal(cuenta({escondites:'muchos',gente:'vacia'}),null,'una ventaja y una desventaja se anulan');
  assert.equal(cuenta({escondites:'muchos',gente:'multitud'}),'ventaja','dos ventajas no se suman');
  C.corregir(s,'q',{ext:'desventaja'});
  assert.equal(cuenta({escondites:'normal',gente:'normal'}),'desventaja','p. ej. marcada por un conjuro, a criterio del máster');
  assert.equal(cuenta({escondites:'muchos'}),null);
  assert.ok(f.ok);
});

test('Sigilo: varias presas tiran por separado; una escapa y las demás siguen',()=>{
  const s=armar([P('q','presa',9,15,{enVista:false}),P('r','presa',9,14,{enVista:false,sigilo:3}),P('a','perseguidor',9,10,{pasiva:10})],{distancia:20});
  turno(s);turno(s);const f=turno(s);
  assert.equal(f.necesitaTirada.length,2);assert.deepEqual(f.necesitaTirada.map(t=>t.para),['q','r']);assert.equal(f.necesitaTirada[1].bono,3);
  ok(C.resolver(s,{id:f.necesitaTirada[0].id,total:20}));
  assert.equal(s.fase,'cuenta0','falta la otra');assert.equal(q(s,'q').fuera,'escapo');
  ok(C.resolver(s,{id:f.necesitaTirada[1].id,total:4}));
  assert.equal(s.fase,'turnos');assert.equal(s.ronda,2);assert.equal(q(s,'r').fuera,null);
  assert.deepEqual(C.verificar(s),[]);
});

test('complicaciones: el d12 de quien acaba afecta al SIGUIENTE en iniciativa',()=>{
  const s=armar([P('q','presa',9,15),P('a','perseguidor',12,10)],{distancia:20,config:{tabla:'prueba12'}});
  ok(C.mover(s,{}));
  const r=ok(C.terminarTurno(s));
  assert.equal(r.necesitaTirada.length,1);
  assert.deepEqual({m:r.necesitaTirada[0].motivo,t:r.necesitaTirada[0].tipo,d:r.necesitaTirada[0].dado,para:r.necesitaTirada[0].para,de:r.necesitaTirada[0].de,tabla:r.necesitaTirada[0].tabla},
    {m:'complicacion',t:'dado',d:12,para:'a',de:'q',tabla:'prueba12'});
  assert.equal(C.turnoActual(s).id,'q','hasta tirar el dado el turno no pasa');
  assert.equal(C.mover(s,{}).ok,false);
  // fuera del dado de la tabla
  for(const mal of [0,13,5.5])assert.equal(C.resolver(s,{id:r.necesitaTirada[0].id,total:mal}).ok,false,String(mal));
  // 1: salvación de DES CD 10; si falla, 2 casillas de movimiento menos en su turno
  const e=ok(C.resolver(s,{id:r.necesitaTirada[0].id,total:1}));
  assert.match(e.registro[0],/Complicación para A \(tirada 1\)/);
  assert.equal(s.pendientes.length,1);const t=s.pendientes[0];
  assert.deepEqual({m:t.motivo,t:t.tipo,c:t.caracteristicas,cd:t.cd,para:t.para},{m:'efecto',t:'salvacion',c:['DES'],cd:10,para:'a'});
  assert.equal(C.turnoActual(s).id,'q');
  const f=ok(C.resolver(s,{id:t.id,total:9}));
  assert.equal(q(s,'a').penMov,2);assert.match(f.registro[0],/falla la tirada de la complicación \(9 contra CD 10\)/);
  assert.equal(C.turnoActual(s).id,'a');
  const m=ok(C.mover(s,{}));
  assert.equal(m.avance,8-2,'12 m son 8 casillas y la complicación le quita 2');assert.equal(q(s,'a').pos,6);
  // al cerrar su turno la complicación es para el primero de la ronda siguiente (Q); sacando «nada», sigue la cuenta 0 sola
  const c=ok(C.terminarTurno(s));
  assert.equal(c.necesitaTirada[0].para,'q');
  const n=ok(C.resolver(s,{id:c.necesitaTirada[0].id,total:9}));
  assert.match(n.registro[0],/no hay complicación/);assert.equal(s.ronda,2);assert.equal(C.turnoActual(s).id,'q');
  assert.equal(q(s,'a').penMov,0,'lo que costaba la complicación se limpia al cerrar su turno');
});

test('complicaciones: éxito, elección de característica, condición, velocidad a la mitad y efecto sin tirada',()=>{
  const prueba=(entrada,totalTirada)=>{
    const s=armar([P('q','presa',9,15),P('a','perseguidor',12,10)],{distancia:30,config:{tabla:'prueba12'}});
    ok(C.mover(s,{}));
    const r=ok(C.terminarTurno(s));
    const e=ok(C.resolver(s,{id:r.necesitaTirada[0].id,total:entrada}));
    if(totalTirada!=null)ok(C.resolver(s,{id:s.pendientes[0].id,total:totalTirada,eleccion:'fue'}));
    return {s,e};
  };
  let x=prueba(1,10);assert.equal(q(x.s,'a').penMov,0,'con el total igual a la CD se supera');
  x=prueba(2,null);assert.deepEqual(x.s.pendientes[0].caracteristicas,['FUE','DES','CAR'],'a elegir');
  x=prueba(2,5);assert.equal(q(x.s,'a').penMov,2);assert.ok(x.s.registro.some(t=>/sufre 1d4 contundente/.test(t.t)));assert.ok(x.s.registro.some(t=>/con FUE/.test(t.t)));
  x=prueba(2,12);assert.ok(x.s.registro.some(t=>/Se abre paso sin problema/.test(t.t)));
  x=prueba(3,2);assert.equal(q(x.s,'a').penMov,4,'levantarse cuesta la mitad de su velocidad (8 casillas)');assert.ok(x.s.registro.some(t=>/queda derribado/.test(t.t)));
  x=prueba(4,1);assert.equal(q(x.s,'a').velFactor,0.5);
  ok(C.mover(x.s,{dashes:1}));assert.equal(q(x.s,'a').pos,8,'su velocidad (8) queda en 4 y con un Dash avanza 4 × 2');
  x=prueba(5,null);assert.equal(x.s.pendientes.length,0);assert.equal(q(x.s,'a').penMov,1,'efecto sin tirada');
  x=prueba(12,null);assert.equal(q(x.s,'a').penMov,0);assert.equal(x.s.pendientes.length,0);
  // lo de un turno no pasa al siguiente: velFactor y penMov se limpian al cerrar el turno
  ok(C.terminarTurno(x.s));
});

test('complicaciones: sin tabla, tabla sin cargar, desactivadas o con un solo participante en pista',()=>{
  let s=armar([P('q','presa',9,15),P('a','perseguidor',12,10)],{distancia:20});
  assert.equal(turno(s).necesitaTirada.length,0,'sin tabla configurada no hay complicaciones');
  s=armar([P('q','presa',9,15),P('a','perseguidor',12,10)],{distancia:20,config:{tabla:'noexiste'}});
  ok(C.mover(s,{}));const r=ok(C.terminarTurno(s));
  assert.match(r.aviso,/no está cargada/);assert.equal(C.turnoActual(s).id,'a');
  assert.ok(C.verificar(s).some(p=>/no cargada/.test(p)));
  s=armar([P('q','presa',9,15),P('a','perseguidor',12,10)],{distancia:20,config:{tabla:'prueba12',complicaciones:false}});
  assert.equal(turno(s).necesitaTirada.length,0);
  // el siguiente es el siguiente ACTIVO: salta a quien ya no está
  s=armar([P('q','presa',9,15),P('b','presa',9,12),P('a','perseguidor',12,10)],{distancia:20,config:{tabla:'prueba12'}});
  C.corregir(s,'b',{fuera:'abandono'});
  ok(C.mover(s,{}));assert.equal(ok(C.terminarTurno(s)).necesitaTirada[0].para,'a');
});

test('complicaciones: una complicación para quien se retira antes de tirar no hace nada',()=>{
  const s=armar([P('q','presa',9,15),P('r','presa',9,12),P('a','perseguidor',12,10)],{distancia:20,config:{tabla:'prueba12'}});
  ok(C.mover(s,{}));const r=ok(C.terminarTurno(s));
  assert.equal(r.necesitaTirada[0].para,'r');
  C.corregir(s,'r',{fuera:'abandono'});
  const e=ok(C.resolver(s,{id:r.necesitaTirada[0].id,total:1}));
  assert.match(e.registro[0],/ya no está en la persecución/);assert.equal(s.pendientes.length,0);
  assert.equal(C.turnoActual(s).id,'a');
});

test('tablas: normTablas acepta array, {tablas} y mapa, rangos en texto, y es idempotente; verificarTabla detecta huecos',()=>{
  const fila=(rango,texto)=>({rango,texto});
  const t={id:'x',dado:6,entradas:[fila('4–6','c'),fila('1','a'),fila(' 2 - 3 ','b'),{rango:[2,2],texto:'solape'},fila('9','fuera del dado'),fila('abc','mal'),null,{texto:'sin rango'}]};
  const a=C.normTablas([t]),b=C.normTablas({tablas:[t]}),c=C.normTablas({x:{dado:6,entradas:t.entradas}});
  assert.deepEqual(a,b);assert.deepEqual(a,c);
  assert.deepEqual(a[0].entradas.map(e=>[e.desde,e.hasta]),[[1,1],[2,2],[2,3],[4,6]]);
  assert.deepEqual(C.normTablas(a),a,'idempotente');
  assert.deepEqual(C.normTablas(JSON.parse(JSON.stringify(a))),a);
  assert.ok(C.verificarTabla(a[0]).some(p=>/se solapa/.test(p)));
  const h=C.normTablas([{id:'h',dado:6,entradas:[fila('1-2','a'),fila('5','b')]}])[0];
  assert.deepEqual(C.verificarTabla(h),['h: faltan los resultados 3-4','h: faltan los resultados 6-6']);
  assert.deepEqual(C.verificarTabla(C.normTablas([TABLA])[0]),[]);
  assert.deepEqual(C.normTablas(null),[]);assert.deepEqual(C.normTablas('x'),[]);assert.deepEqual(C.normTablas([{entradas:[]},{id:'mal id',entradas:[]},{id:'a'},{id:'a'}]).map(x=>x.id),['a']);
  // tirada y efecto: lo no válido se descarta, las características en inglés se traducen
  const e=C.normTablas([{id:'t',dado:12,entradas:[{rango:'1',texto:'x',tirada:{tipo:'salvacion',caracteristicas:['dex','STR','xx'],cd:99},enFallo:{costeCas:-3,velFactor:2,condicion:'  tumbado ',foo:1}},
    {rango:'2',texto:'y',tirada:{tipo:'tirada',caracteristicas:['DES']}},{rango:'3',texto:'z',tirada:{tipo:'prueba',habilidad:'Atletismo',cd:12}}]}])[0].entradas;
  assert.deepEqual(e[0].tirada,{tipo:'salvacion',caracteristicas:['DES','FUE'],habilidad:null,cd:40});assert.deepEqual(e[0].enFallo,{condicion:'tumbado'});
  assert.equal(e[1].tirada,null);assert.deepEqual(e[2].tirada,{tipo:'prueba',caracteristicas:[],habilidad:'Atletismo',cd:12});
  // setTablas: sustituye, o suma con anadir; informa de los problemas
  const r=C.setTablas([{id:'solo',dado:4,entradas:[fila('1-2','a')]}]);
  assert.deepEqual(r.ids,['solo']);assert.equal(r.problemas.length,1);assert.deepEqual(C.tablas().map(x=>x.id),['solo']);
  C.setTablas([TABLA],{anadir:true});assert.deepEqual(C.tablas().map(x=>x.id),['solo','prueba12']);
  C.setTablas([TABLA]);assert.deepEqual(C.tablas().map(x=>x.id),['prueba12']);assert.equal(C.tabla('prueba12').dado,12);assert.equal(C.tabla('nada'),null);
});

test('fin: cuando un bando lo deja, cuando no quedan perseguidores y a mano',()=>{
  let s=armar([P('q','presa',9,15),P('a','perseguidor',9,10),P('b','perseguidor',9,8)],{distancia:20});
  C.corregir(s,'a',{fuera:'abandono'});assert.equal(s.fase,'turnos');
  const r=ok(C.corregir(s,'b',{fuera:'abandono'}));
  assert.equal(s.fase,'terminada');assert.equal(s.resultado.motivo,'sin-perseguidores');assert.ok(r.registro.some(t=>/Nadie sigue/.test(t)));
  s=armar([P('q','presa',9,15),P('a','perseguidor',9,10)],{distancia:20});
  const t=ok(C.terminar(s,{motivo:'abandono',texto:'Los guardias se rinden.'}));
  assert.equal(s.resultado.texto,'Los guardias se rinden.');assert.equal(C.terminar(s).ok,false);assert.equal(t.necesitaTirada.length,0);
  assert.deepEqual(C.verificar(s),[]);
  // una presa alcanzada y otra que escapa: resultado mixto
  s=armar([P('q','presa',9,15,{enVista:false}),P('r','presa',9,14),P('a','perseguidor',9,10)],{distancia:20});
  C.corregir(s,'r',{fuera:'capturado'});assert.equal(s.fase,'turnos');
  turno(s);const f=turno(s);ok(C.resolver(s,{id:f.necesitaTirada[0].id,total:30}));
  assert.equal(s.resultado.motivo,'mixto');
  // quitar a alguien que cierra la persecución, y cambio de rol (los perseguidores se vuelven presa)
  s=armar([P('q','presa',9,15),P('a','perseguidor',9,10)],{distancia:20});
  ok(C.quitar(s,'a'));assert.equal(s.fase,'terminada');
  s=armar([P('q','presa',9,15),P('a','perseguidor',9,10),P('b','perseguidor',9,8)],{distancia:20});
  ok(C.cambiarRol(s,'b','presa'));assert.equal(q(s,'b').rol,'presa');assert.equal(C.cambiarRol(s,'b','otro').ok,false);
});

test('orden y turnos: iniciativa con desempate, ronda, cuenta 0 y participantes que llegan después',()=>{
  const s=C.vacia();
  for(const p of [P('q','presa',9,null),P('a','perseguidor',9,null,{ib:3}),P('b','perseguidor',9,null,{ib:1})])ok(C.anadir(s,p));
  assert.equal(C.necesitaIniciativa(s).length,3);
  assert.deepEqual(C.necesitaIniciativa(s).map(n=>[n.para,n.tipo,n.bono]),[['q','iniciativa',0],['a','iniciativa',3],['b','iniciativa',1]]);
  const f=C.iniciar(s,{distancia:10});assert.equal(f.ok,false);assert.equal(f.necesitaTirada.length,3);
  assert.equal(C.iniciar(C.vacia(),{}).ok,false);
  ok(C.ponerIniciativa(s,{id:'q',total:12}));ok(C.ponerIniciativa(s,{id:'a',total:12}));ok(C.ponerIniciativa(s,{id:'b',total:12}));
  assert.equal(C.ponerIniciativa(s,{id:'b',total:''}).ok,false);assert.equal(C.ponerIniciativa(s,{id:'zz',total:3}).ok,false);
  assert.deepEqual(s.orden,['a','b','q'],'a igual iniciativa, gana el bono');
  assert.equal(C.iniciar(s,{distancia:0}).ok,false);
  ok(C.iniciar(s,{distancia:10}));
  assert.equal(s.fase,'turnos');assert.equal(s.ronda,1);assert.equal(C.turnoActual(s).id,'a');
  assert.equal(C.iniciar(s,{}).ok,false,'ya en marcha');
  // alguien llega a mitad de ronda: entra en su sitio sin quitar el turno
  turno(s);assert.equal(C.turnoActual(s).id,'b');
  const n=ok(C.anadir(s,P('c','perseguidor',9,20)));assert.equal(s.orden[0],'c');assert.equal(C.turnoActual(s).id,'b');
  const m=ok(C.anadir(s,P('d','perseguidor',9,null)));assert.equal(m.necesitaIniciativa.length,1);assert.ok(n.id);
  assert.equal(C.anadir(s,P('d','perseguidor',9,3)).ok,false,'id repetido');
  ok(C.ponerIniciativa(s,{id:'d',total:1}));assert.equal(s.orden.at(-1),'d');assert.equal(C.turnoActual(s).id,'b');
  // la ronda 1 acaba tras q, c y d: no hay cuenta 0 hasta el último; luego, ronda 2 empezando por el primero
  turno(s);assert.equal(C.turnoActual(s).id,'q');turno(s);assert.equal(C.turnoActual(s).id,'d');
  assert.equal(s.ronda,1);turno(s);
  assert.equal(s.ronda,2);assert.equal(C.turnoActual(s).id,'c');
  // quien cae fuera se salta
  C.corregir(s,'a',{fuera:'abandono'});turno(s);assert.equal(C.turnoActual(s).id,'b');
  assert.deepEqual(C.verificar(s),[]);
  // cambiar la iniciativa en marcha reordena sin quitar el turno
  C.corregir(s,'q',{init:30});assert.equal(s.orden[0],'q');assert.equal(C.turnoActual(s).id,'b');
  ok(C.ajustar(s,{turno:0}));assert.equal(C.turnoActual(s).id,'q');ok(C.ajustar(s,{ronda:5}));assert.equal(s.ronda,5);
  for(const mal of [{turno:99},{turno:''},{ronda:0},{captura:-1},{escondites:'x'},{escapeDist:0},{capturaAuto:'sí'}])assert.equal(C.ajustar(s,mal).ok,false,JSON.stringify(mal));
  assert.equal(C.ajustar(s,{modo:'raro'}).ok,false);assert.equal(C.ajustar(s,{nada:1}).ok,false);
});

test('desdeCriatura: reutiliza el id de la criatura y el fid del personaje, y el cansancio de las condiciones',()=>{
  const c={id:'c7',name:'Goblin',init:14,initBonus:2,fid:'pj1',conds:[{key:'derribado'},{key:'agotamiento',lvl:2}]};
  const x=C.desdeCriatura(c,{rol:'presa',vel:'30 ft.',con:1,pasiva:13});
  const s=C.vacia({participantes:[x]});
  const p=s.participantes[0];
  assert.deepEqual(p.origen,{tipo:'personaje',id:'c7',fid:'pj1'});assert.equal(p.id,'c7');assert.equal(p.nombre,'Goblin');assert.equal(p.vel,9);
  assert.deepEqual({init:p.init,ib:p.ib,agot:p.agot,con:p.con,pasiva:p.pasiva,rol:p.rol},{init:14,ib:2,agot:2,con:1,pasiva:13,rol:'presa'});
  assert.equal(C.velCas(p),4,'6 casillas menos 2 por el cansancio');
  assert.equal(C.desdeCriatura({id:'z',name:'Lobo'}).origen.tipo,'criatura');
  assert.equal(C.vacia({participantes:[C.desdeCriatura(null)]}).participantes.length,0,'sin id no hay participante');
});

test('norm: idempotente con datos viejos, parciales o corruptos',()=>{
  const sucio={fase:'rara',modo:7,ronda:'3',turno:99,orden:['x','x','a','zz'],cerrado:true,seq:'no',participantes:[null,5,{id:'a',rol:'presa',vel:'30 ft',init:'12',agot:9,pos:'7.9',con:99,extra:1},
    {id:'a',nombre:'repetido'},{id:'mal id!'},{id:'b',nombre:'  B\u0000  ',rol:'zzz',origen:{tipo:'dragón',id:'b!',fid:'f1'},velFactor:7,ext:'x',init:null},{id:'c',rol:'perseguidor',init:''}],
    pendientes:[{id:'p1',motivo:'dash',para:'zzz'},{id:'p2',motivo:'dash',para:'a',cd:'10',tipo:'salvacion'},{id:'p2',motivo:'sigilo',para:'a'},{id:'p3',motivo:'otra',para:'a'},null],
    registro:'no',config:{captura:'abc',escapeDist:'',tabla:'prueba12',capturaAuto:0},entorno:{escondites:'x'},resultado:{motivo:1}};
  const copia=structuredClone(sucio);
  const s=C.norm(sucio);
  assert.equal(s.fase,'preparada');assert.equal(s.modo,'auto');assert.equal(s.ronda,3);assert.deepEqual(s.pendientes,[],'preparada no tiene tiradas pendientes');
  assert.deepEqual(s.participantes.map(p=>p.id),['a','b','c']);
  const a=s.participantes[0];
  assert.deepEqual({vel:a.vel,init:a.init,agot:a.agot,fuera:a.fuera,pos:a.pos,con:a.con,rol:a.rol},{vel:9,init:12,agot:5,fuera:'agotado',pos:7,con:10,rol:'presa'},'5 niveles de cansancio: fuera');
  const b=s.participantes[1];
  assert.deepEqual({nombre:b.nombre,rol:b.rol,origen:b.origen,vf:b.velFactor,ext:b.ext,init:b.init},{nombre:'B',rol:'perseguidor',origen:{tipo:null,id:null,fid:'f1'},vf:1,ext:null,init:null});
  assert.deepEqual(s.config,{captura:1,capturaAuto:true,escapeDist:null,tabla:'prueba12',complicaciones:true});assert.equal(s.cerrado,false);assert.equal(s.resultado,null);
  const una=structuredClone(s);C.norm(s);assert.deepEqual(s,una,'idempotente');
  assert.deepEqual(C.verificar(s),[]);
  assert.notDeepEqual(copia,s);
  // basura entera
  for(const x of [null,undefined,0,'x',[],{}]){const r=C.norm(x);if(r&&typeof r==='object'&&!Array.isArray(r)){const y=structuredClone(r);C.norm(r);assert.deepEqual(r,y);}}
  assert.deepEqual(C.verificar(C.vacia()),[]);assert.equal(C.vacia().fase,'preparada');
  assert.deepEqual(C.verificar(null),['estado no válido']);
  assert.ok(C.verificar({}).length>0);
  // un estado en marcha dañado se repara: orden, turno y pendientes huérfanos
  const m=armar([P('q','presa',9,15),P('a','perseguidor',12,10)],{distancia:10,config:{tabla:'prueba12'}});
  ok(C.mover(m,{}));ok(C.terminarTurno(m));
  const roto=structuredClone(m);roto.orden=['a','zz','a'];roto.turno=-4;roto.pendientes.push({id:'p99',motivo:'dash',para:'nadie'});roto.participantes[0].agot=-3;
  C.norm(roto);assert.deepEqual(roto.orden,['q','a'],'lo que falta entra por iniciativa');assert.equal(roto.turno,0);assert.equal(roto.participantes[0].agot,0);
  assert.equal(roto.seq,m.seq);assert.deepEqual(C.verificar(roto),[]);
});

test('serialización: el estado es JSON puro y la ida y vuelta no cambia el comportamiento',()=>{
  const s=armar([P('q','presa',9,15,{enVista:false}),P('r','presa',12,13),P('a','perseguidor',12,10,{pasiva:11})],{distancia:12,config:{tabla:'prueba12'}});
  const roundtrip=x=>JSON.parse(JSON.stringify(x));
  assert.deepEqual(roundtrip(s),s,'sin undefined ni tipos que se pierdan');
  // se avanza con el original y con una copia que se serializa en cada paso con tiradas pendientes de por medio
  let u=roundtrip(s);
  for(let i=0;i<6;i++){
    for(const x of [s,u]){
      if(x.pendientes.length)C.resolver(x,{id:x.pendientes[0].id,total:i%2?4:15});
      else if(x.fase==='turnos'){C.mover(x,{dashes:i%2});C.terminarTurno(x);}}
    u=roundtrip(u);
    assert.deepEqual(u,s,'paso '+i);
    assert.deepEqual(C.verificar(s),[],'paso '+i);}
  assert.ok(s.registro.length>3);
  assert.deepEqual(C.resumen(roundtrip(s)),C.resumen(s));
  assert.ok(roundtrip(C.resumen(s)).presas.length===2);
  const r=C.resumen(armar([P('q','presa',9,15),P('a','perseguidor',12,10)],{distancia:10}));
  assert.deepEqual({f:r.fase,ronda:r.ronda,t:r.turno,l:r.lider.id,d:r.distancia,dm:r.distanciaM,p:r.pendientes,res:r.resultado},{f:'turnos',ronda:1,t:{id:'q',nombre:'Q'},l:'a',d:10,dm:15,p:0,res:null});
  assert.equal(r.presas[0].velCas,6);assert.equal(r.perseguidores[0].dashesGratis,3);
});

test('registro: cada línea lleva su ronda y se limita a 300',()=>{
  const s=armar([P('q','presa',9,15),P('a','perseguidor',9,10)],{distancia:20});
  turno(s);turno(s);turno(s);
  assert.ok(s.registro.every(l=>Number.isInteger(l.r)&&typeof l.t==='string'&&l.t));
  assert.equal(s.registro[0].r,1);assert.ok(s.registro.some(l=>l.r===2&&/ronda 2/.test(l.t)));
  for(let i=0;i<400;i++)C.corregir(s,'q',{pos:i%2?5:6});
  assert.equal(s.registro.length,300);assert.deepEqual(C.verificar(s),[]);
});

test('no tira dados por sí solo: el módulo no usa aleatoriedad y pide siempre la tirada',()=>{
  const fuente=read('js/core/persecucion-core.js');
  assert.ok(!/Math\.random|crypto|getRandomValues|rng/i.test(fuente.replace(/\/\*[\s\S]*?\*\//g,'')),'el núcleo no debe tirar dados');
  const real=Math.random;Math.random=()=>{throw new Error('el módulo tiró un dado');};
  try{
    const s=armar([P('q','presa',9,15,{enVista:false}),P('a','perseguidor',12,10,{pasiva:9})],{distancia:12,config:{tabla:'prueba12'}});
    for(let i=0;i<5&&s.fase!=='terminada';i++){
      if(s.pendientes.length){const t=s.pendientes[0];assert.ok(['dash','complicacion','efecto','sigilo'].includes(t.motivo));C.resolver(s,{id:t.id,total:t.motivo==='complicacion'?9:5});}
      else{C.mover(s,{dashes:1});C.terminarTurno(s);}}
    C.norm(s);C.verificar(s);C.resumen(s);
  }finally{Math.random=real;}
});

test('mutación: cada función actúa sobre el estado recibido y deja el resultado en él',()=>{
  const s=armar([P('q','presa',9,15),P('a','perseguidor',12,10)],{distancia:10});
  const antes=JSON.stringify(s);
  C.verificar(s);C.resumen(s);C.lider(s);C.distancias(s);C.pendientes(s);C.turnoActual(s);C.necesitaIniciativa(s);
  assert.equal(JSON.stringify(s),antes,'las consultas no cambian nada');
  const r=ok(C.mover(s,{}));
  assert.notEqual(JSON.stringify(s),antes);
  // lo devuelto es una copia: modificarlo no toca el estado
  r.necesitaTirada.push({});r.registro.push('x');
  assert.equal(s.pendientes.length,0);
  const p=C.pendientes(s);p.push({});assert.equal(s.pendientes.length,0);
  assert.equal(C.mover(null,{}).ok,false);
});

test('fuzz: acciones al azar (con generador propio) no rompen la coherencia ni la idempotencia',()=>{
  let seed=12345;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return (seed>>>10)%n;};
  const vistos=new Set();
  for(let ronda=0;ronda<40;ronda++){
    const modo=rnd(3)?'auto':'manual';
    const s=armar([P('q','presa',6+rnd(7),15,{con:rnd(5)-2}),P('r','presa',9,13,{enVista:!!rnd(2)}),P('a','perseguidor',9+rnd(4),10,{pasiva:8+rnd(8)}),P('b','perseguidor',9,6)],
      {distancia:4+rnd(30),modo,config:{tabla:rnd(2)?'prueba12':null,captura:rnd(3),escapeDist:rnd(4)?null:20+rnd(20)},entorno:{escondites:['muchos','normal','pocos'][rnd(3)]}});
    let nuevos=0;
    for(let i=0;i<120&&s.fase!=='terminada';i++){
      const k=rnd(12);let r;
      if(k<3)r=C.mover(s,{dashes:rnd(3),avance:modo==='manual'||!rnd(5)?rnd(14):undefined});
      else if(k<6)r=C.terminarTurno(s);
      else if(k<9&&s.pendientes.length){const t=s.pendientes[rnd(s.pendientes.length)];vistos.add(t.motivo);r=C.resolver(s,{id:t.id,total:1+rnd(t.motivo==='complicacion'?12:25)});}
      else if(k===9)r=C.corregir(s,s.participantes[rnd(s.participantes.length)].id,[{pos:rnd(60)},{dashes:rnd(9)},{agot:rnd(6)},{enVista:!!rnd(2)},{fuera:rnd(2)?null:'abandono'},{init:rnd(30)},{ext:['ventaja','desventaja',null][rnd(3)]}][rnd(7)]);
      else if(k===10)r=C.ajustar(s,[{escondites:['muchos','pocos','normal'][rnd(3)]},{ronda:1+rnd(9)},{turno:rnd(4)},{gente:['multitud','vacia','normal'][rnd(3)]},{modo:rnd(2)?'auto':'manual'}][rnd(5)]);
      else if(nuevos<3&&rnd(3)===0)r=C.anadir(s,P('n'+(nuevos++),rnd(2)?'presa':'perseguidor',9,rnd(25)));
      else if(rnd(6)===0)r=C.cambiarRol(s,s.participantes[rnd(s.participantes.length)].id,rnd(2)?'presa':'perseguidor');
      else if(rnd(8)===0&&s.participantes.length>2)r=C.quitar(s,s.participantes[rnd(s.participantes.length)].id);
      else if(s.pendientes.length&&rnd(5)===0)r=C.descartar(s,s.pendientes[0].id);
      if(r)assert.ok(r.ok===true||r.ok===false);
      const p=C.verificar(s);
      assert.deepEqual(p,[],`ronda ${ronda} paso ${i}: ${p.join('; ')}`);
      const y=JSON.parse(JSON.stringify(s));C.norm(y);
      assert.deepEqual(y,s,`norm cambia el estado (ronda ${ronda} paso ${i})`);}}
  assert.deepEqual([...vistos].sort(),['complicacion','dash','efecto','sigilo'],'el fuzz ha pasado por todos los tipos de tirada: '+[...vistos]);
});

test('registrado: index.html carga el núcleo antes de los módulos de la interfaz y el service worker lo precachea',()=>{
  const i=PAGE_RAW.indexOf('<script id="persecucion-core" src="js/core/persecucion-core.js"></script>');
  assert.ok(i>0,'falta el <script> en index.html');
  assert.ok(i>PAGE_RAW.indexOf('id="mapas-tacticos-core"'),'va tras los núcleos de combate');
  assert.ok(i<PAGE_RAW.indexOf('<script type="module" src="js/main.js">'),'va antes de la interfaz');
  assert.ok(read('sw.js').includes("'js/core/persecucion-core.js'"));
});
