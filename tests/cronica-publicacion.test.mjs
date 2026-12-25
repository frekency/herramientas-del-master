// La Crónica, tanda 2 (publicación): lo que el jugador puede ver. Privacidad de los eventos (CronicaDatos.pubEvento con el límite
// anti-spoiler de CronicaDatos.contexto), su copia en el jugador (copiaEvento → Notas.norm → desdeCopias) y el modelo del libro
// (CronicaDatos.libro). Puro: sin DOM. Lo de scPub/scPubNota (módulo de la interfaz) se comprueba sobre el texto.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE,read} from './lib.mjs';

function cargar(ids){
  const window={};
  for(const id of ids){
    const m=PAGE.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)</script>'));
    assert.ok(m,'falta <script id="'+id+'"> en index.html');
    new Function('window',m[1])(window);
  }
  return window;
}
const W=cargar(['reloj-core','notas-core','cronica-datos-core']);
const N=W.Notas,C=W.CronicaDatos;
const F=(d,m,a)=>({a,m,d});
const SECRETO='SECRETO-DEL-MASTER';
/* un evento del máster, como lo guarda Notas (visibilidad siempre 'dm') */
const ev=(id,nombre,campos)=>N.norm({id,tipo:'evento',nombre,campos:{tipo:'giro',pub:true,publico:'Texto para la mesa de '+nombre,notas:SECRETO+' '+nombre,...campos}});
/* lo que scPub publica de una sesión jugada (con su id) */
const sesPub=(id,fm,fmFin,escenas=[])=>({id,nombre:'Sesión '+id,fecha:'2026-07-0'+id.slice(-1),estado:'jugada',publico:'Resumen '+id,escenas:escenas.map(t=>({t,tipo:'',r:'',lugar:'',ok:true})),fm,fmFin});
/* dos sesiones jugadas y publicadas: la última acaba el 3 de Kythorn de 1492 */
const SES=[sesPub('s1',F(2,5,1492),F(3,5,1492),['La fragua']),sesPub('s2',F(1,6,1492),F(3,6,1492),['El muelle'])];
const CTX=C.contexto(SES);
const nada=v=>!JSON.stringify(v).includes(SECRETO);

test('el límite es el fin del mundo (fmFin, o fm si no hay) de la última sesión jugada y publicada; sin ninguna, no hay límite',()=>{
  assert.deepEqual(CTX.limite,F(3,6,1492));
  assert.deepEqual([...CTX.ses],['s1','s2']);
  assert.ok(CTX.esc.has('s1|La fragua')&&CTX.esc.has('s2|El muelle'));
  assert.deepEqual(C.contexto([sesPub('s1',F(2,5,1492),null)]).limite,F(2,5,1492),'sin fmFin vale el fm de inicio');
  assert.deepEqual(C.contexto([...SES,{id:'s3',nombre:'x',fecha:'2026-12-31',estado:'en curso',publico:'',escenas:[],fm:F(1,12,1492)}]).limite,F(3,6,1492),'una sesión en curso o planeada no mueve el límite');
  assert.deepEqual(C.contexto([...SES,sesPub('s0',null,null)]).limite,F(3,6,1492),'una sesión sin fecha del mundo no mueve el límite');
  assert.equal(C.contexto([]).limite,null);
  assert.equal(C.contexto(null).limite,null);
});

test('un evento sin publicar no viaja, aunque esté dentro de lo jugado',()=>{
  assert.equal(C.pubEvento(ev('e1','Privado',{fecha:F(2,5,1492),pub:false}),CTX),null);
  assert.equal(C.pubEvento(ev('e1','Privado anunciado',{fecha:F(2,5,1492),pub:false,anuncia:true}),CTX),null,'anunciar no basta: hace falta publicar');
  assert.equal(C.pubEvento(ev('e2','Sin tipo',{fecha:F(2,5,1492),tipo:''}),CTX),null,'sin tipo de evento no se publica');
  assert.equal(C.pubEvento(ev('e3','Sin fecha',{fecha:null}),CTX),null,'sin fecha del mundo no se publica');
  assert.equal(C.pubEvento(ev('e4','',{fecha:F(2,5,1492)}),CTX),null,'sin título no se publica');
  assert.equal(C.pubEvento({...ev('e5','Compartido',{fecha:F(2,5,1492)}),visibilidad:'jugadores'},CTX),null,'solo se publica lo del máster');
  assert.equal(C.pubEvento(N.norm({id:'n1',tipo:'npc',nombre:'PNJ',campos:{publico:'x'}}),CTX),null,'solo eventos');
});

test('un evento dentro de lo jugado viaja con su texto público y nada del máster; sesión y escena solo si están publicadas',()=>{
  const p=C.pubEvento(ev('e1','Trato con Orlan',{tipo:'alianza',fecha:F(2,5,1492),sesion:'s1',escena:'La fragua'}),CTX);
  assert.deepEqual(p,{tipo:'evento',nombre:'Trato con Orlan',fecha:F(2,5,1492),fin:null,ev:'alianza',publico:'Texto para la mesa de Trato con Orlan',sesion:'s1',escena:'La fragua',anuncio:false});
  assert.ok(nada(p),'las notas del máster nunca viajan');
  assert.deepEqual(Object.keys(p).sort(),['anuncio','escena','ev','fecha','fin','nombre','publico','sesion','tipo']);
  const igual=C.pubEvento(ev('e2','Justo en el límite',{fecha:F(3,6,1492)}),CTX);
  assert.ok(igual&&!igual.anuncio,'la fecha del límite cuenta como jugada');
  const sinEsc=C.pubEvento(ev('e3','Escena oculta',{fecha:F(2,5,1492),sesion:'s1',escena:'Lo que Orlan esconde'}),CTX);
  assert.equal(sinEsc.sesion,'s1');assert.equal(sinEsc.escena,'','una escena sin publicar no se nombra');
  const sinSes=C.pubEvento(ev('e4','Sesión oculta',{fecha:F(20,5,1492),sesion:'s9',escena:'Algo'}),CTX);
  assert.equal(sinSes.sesion,'');assert.equal(sinSes.escena,'','una sesión sin publicar no se enlaza');
});

test('un evento futuro no anunciado no viaja; anunciado, solo título, fecha y tipo (sin texto, fin ni vínculos)',()=>{
  assert.equal(C.pubEvento(ev('e1','El juicio',{fecha:F(4,6,1492)}),CTX),null,'un día después del límite ya es futuro');
  const a=C.pubEvento(ev('e2','El juicio de Orlan',{fecha:F(25,6,1492),fin:F(27,6,1492),anuncia:true,sesion:'s2',escena:'El muelle'}),CTX);
  assert.deepEqual(a,{tipo:'evento',nombre:'El juicio de Orlan',fecha:F(25,6,1492),fin:null,ev:'giro',publico:'',sesion:'',escena:'',anuncio:true});
  assert.ok(nada(a)&&!JSON.stringify(a).includes('Texto para la mesa'),'ni notas ni texto público');
});

test('sin ninguna sesión jugada publicada no viaja ningún evento, salvo lo anunciado (sin texto)',()=>{
  for(const ctx of [C.contexto([]),C.contexto([{id:'p',nombre:'P',fecha:'2099-01-01',estado:'planeada',publico:'',escenas:[]}]),null,undefined]){
    assert.equal(C.pubEvento(ev('e1','Trasfondo',{fecha:F(1,1,1400)}),ctx),null);
    const a=C.pubEvento(ev('e2','Anunciado',{fecha:F(1,1,1400),anuncia:true}),ctx);
    assert.equal(a.anuncio,true);assert.equal(a.publico,'');
  }
});

test('fiestas {a,f}: se comparan por su sitio en el calendario',()=>{
  const ctx=C.contexto([sesPub('s1',F(28,7,1492),{a:1492,f:'midsummer'})]);   // Pleno Verano va tras Flamerule (mes 7)
  assert.deepEqual(ctx.limite,{a:1492,f:'midsummer'});
  assert.ok(C.pubEvento(ev('e1','Fin de Flamerule',{fecha:F(30,7,1492)}),ctx),'30 de Flamerule es anterior a Pleno Verano');
  assert.ok(C.pubEvento(ev('e2','La fiesta',{fecha:{a:1492,f:'midsummer'}}),ctx),'la misma fiesta es el límite');
  assert.equal(C.pubEvento(ev('e3','Escudo-encuentro',{fecha:{a:1492,f:'shieldmeet'}}),ctx),null,'el Escudo-encuentro va justo después de Pleno Verano');
  assert.equal(C.pubEvento(ev('e4','1 de Eleasis',{fecha:F(1,8,1492)}),ctx),null);
  const ctx2=C.contexto([sesPub('s1',F(1,1,1492),F(30,1,1492))]);
  assert.equal(C.pubEvento(ev('e5','Solsticio',{fecha:{a:1492,f:'midwinter'}}),ctx2),null,'Solsticio de invierno va tras Martillo');
  assert.ok(C.pubEvento(ev('e6','Solsticio del año antes',{fecha:{a:1491,f:'midwinter'}}),ctx2));
});

test('un rango se compara por su fin: no se ve hasta que se ha jugado entero (salvo anunciado)',()=>{
  const guerra=c=>ev('e1','La Guerra de la Ceniza',{tipo:'perdida',fecha:F(1,3,1470),...c});
  const p=C.pubEvento(guerra({fin:F(20,9,1478)}),CTX);
  assert.deepEqual([p.fecha,p.fin],[F(1,3,1470),F(20,9,1478)],'acabado antes del límite: viaja con su fin');
  assert.equal(C.pubEvento(guerra({fin:F(10,6,1492)}),CTX),null,'empezó antes pero acaba después de lo jugado');
  const a=C.pubEvento(guerra({fin:F(10,6,1492),anuncia:true}),CTX);
  assert.equal(a.anuncio,true);assert.equal(a.fin,null);
  assert.equal(C.pubEvento(guerra({fin:F(1,3,1470)}),CTX).fin,null,'un fin igual al inicio no es un rango');
});

test('la copia del jugador (pub_<id>): con Notas.norm no tiene notas y lo anunciado se recorta aunque llegue de más',()=>{
  const v=C.pubEvento(ev('e1','Trato',{fecha:F(2,5,1492),sesion:'s1',escena:'La fragua'}),CTX);
  const n=N.norm(C.copiaEvento('e1',v));
  assert.equal(n.id,'pub_e1');assert.equal(n.tipo,'evento','no se degrada a sesión');assert.equal(n.visibilidad,'jugadores');
  assert.equal(n.campos.notas,'');assert.ok(nada(n));
  assert.deepEqual(C.desdeCopias([n]),[{id:'e1',...v}],'ida y vuelta: lo mismo que publicó el máster');
  const m=N.norm(C.copiaEvento('e2',{tipo:'evento',nombre:'Anuncio',fecha:F(25,6,1492),fin:F(26,6,1492),ev:'giro',publico:'de más',sesion:'s1',escena:'x',anuncio:true,notas:SECRETO}));
  assert.deepEqual(C.desdeCopias([m]),[{id:'e2',tipo:'evento',nombre:'Anuncio',fecha:F(25,6,1492),fin:null,ev:'giro',publico:'',sesion:'',escena:'',anuncio:true}]);
  assert.ok(nada(m));
  assert.deepEqual(C.desdeCopias([ev('e3','Del máster',{fecha:F(2,5,1492)})]),[],'desdeCopias solo lee copias pub_');
});

test('scPub y scPubNota (interfaz): rama de eventos por CronicaDatos, tipos ocultos sin degradar, fm/fmFin de lo jugado y un solo contexto por instantánea',()=>{
  const src=read('js/cuenta/campanas-cuentas-y-sincronizacion.js');
  assert.match(src,/if\(i\.tipo==='evento'\)return CronicaDatos\.pubEvento\(i,/,'scPub no publica los eventos por CronicaDatos.pubEvento');
  assert.match(src,/Notas\.OCULTOS\.includes\(v\.tipo\)\?v\.tipo:'sesion'/,'scPubNota degrada los tipos ocultos a sesión');
  assert.match(src,/if\(tp==='evento'\)return Notas\.norm\(CronicaDatos\.copiaEvento\(id,v\)\)/);
  assert.match(src,/escenas:es,fm:c\.fm\|\|null,fmFin:c\.fmFin\|\|null\}/,'la sesión jugada no publica su fecha del mundo');
  assert.match(src,/fm:v\.fm,fmFin:v\.fmFin/,'la copia de la sesión no guarda la fecha del mundo');
  assert.match(src,/const m=\{\},ctx=scPubCtx\(CP\);/);assert.match(src,/scPub\(il,ctx\)/);
  // en curso o planeadas: solo nombre y fecha, con su hora si la tiene (sin fecha del mundo)
  assert.match(src,/return \{nombre:i\.nombre,fecha:c\.fecha\|\|'',\.\.\.\(c\.hora\?\{hora:c\.hora,zona:c\.zona\|\|''\}:\{\}\),estado:c\.estado,publico:'',escenas:\[\]\};/);
});

/* scPub y scPubNota de verdad (sacados del módulo de la interfaz) con lo mínimo alrededor: así se prueba lo que viaja de un PNJ */
function scReal(){
  const src=read('js/cuenta/campanas-cuentas-y-sincronizacion.js');
  const fn=n=>{const i=src.indexOf('function '+n+'(');assert.ok(i>=0,'falta '+n);const j=src.indexOf('\n}\n',i);return src.slice(i,j+2);};
  return new Function('Notas','CronicaDatos',`const CP=[],SC={l:{items:{}}},cpToday=()=>'2026-12-09',cpDescActivo=()=>false,pzNorm=t=>String(t||''),pzHash=()=>'h',scPubCtx=()=>({limite:null,ses:new Set(),esc:new Set()});
    ${fn('scPub')}\n${fn('scMisReservadas')}\n${fn('scPubNota')}\nreturn {scPub,scPubNota,SC};`)(N,C);
}
const PRIV={rol:'Bardo errante '+SECRETO,lugar:'Faro '+SECRETO,actitud:'Hostil',aspecto:'Voz '+SECRETO,quiere:'Oro '+SECRETO,secreto:SECRETO,criatura:'my:Commoner',equipo:'Laúd '+SECRETO,
  eventos:[{t:SECRETO,ok:true}],stats:{ca:15,ataques:SECRETO},ref:{c:'bardo',n:3,hab:SECRETO},inventario:[{n:SECRETO,p:'1',c:'1'}]};
const npc=(id,campos,extra={})=>N.norm({id,tipo:'npc',nombre:'Pip',texto:'Notas del máster '+SECRETO,visibilidad:'dm',campos:{...PRIV,...campos},...extra});
const sinPrivado=v=>{const s=JSON.stringify(v);return !s.includes(SECRETO)&&!s.includes('Bardo errante')&&!s.includes('Hostil')&&!s.includes('Commoner');};

test('PNJ: sale con «Lo que ven los jugadores» o con «Mostrar en La Crónica»; solo foto, nombre, estado, si acompaña y el texto público',()=>{
  const {scPub,scPubNota}=scReal();
  assert.equal(scPub(npc('n0',{})),null,'«Solo yo» sin publico ni vercron: no sale');
  assert.equal(scPub(npc('n0',{estado:'herido',acompana:true})),null,'el estado o acompañar no bastan para publicarlo');
  const v=scPub(npc('n1',{vercron:true,estado:'cautivo',acompana:true}));
  assert.deepEqual(v,{tipo:'npc',nombre:'Pip',publico:'',img:null,tok:null,estado:'cautivo',acompana:true,vercron:true});
  assert.ok(sinPrivado(v),'nada de la ficha privada viaja');
  const t=scPub(npc('n2',{publico:'**Mediano** que toca el laúd'}));
  assert.equal(t.publico,'**Mediano** que toca el laúd');assert.equal(t.vercron,false);assert.equal(t.estado,'');
  assert.deepEqual(Object.keys(t).sort(),['acompana','estado','img','nombre','publico','tipo','tok','vercron']);
  assert.ok(sinPrivado(t));
  assert.equal(scPub(npc('n3',{vercron:true},{visibilidad:'jugadores'})),null,'un PNJ ya compartido entero no pasa por la Crónica (habría duplicado en Campaña)');
  // copia del jugador: lo mismo, sin nada de más, y el libro igual en el máster y en el jugador
  const c=scPubNota('n1',v);
  assert.equal(c.id,'pub_n1');assert.equal(c.tipo,'npc');assert.equal(c.texto,'');
  assert.equal(c.campos.estado,'cautivo');assert.equal(c.campos.acompana,true);assert.equal(c.campos.vercron,true);
  assert.ok(sinPrivado(c));assert.equal(c.campos.secreto,'');assert.equal(c.campos.rol,'');
  const M=C.libro([{id:'n1',...v},{id:'n2',...t}],{hoy:'2026-12-09'}),J=C.libro(C.desdeCopias([c,scPubNota('n2',t)]),{hoy:'2026-12-09'});
  assert.deepEqual(J,M,'ida y vuelta máster/jugador igual');
  assert.deepEqual(M.pnj,[{id:'n1',tipo:'npc',nombre:'Pip',publico:'',img:null,tok:null,estado:'cautivo',acompana:true},{id:'n2',tipo:'npc',nombre:'Pip',publico:'**Mediano** que toca el laúd',img:null,tok:null,estado:'',acompana:false}]);
  assert.ok(sinPrivado(M));
});

test('libro: un PNJ sin texto ni «Mostrar en La Crónica» no entra; un estado desconocido se queda vacío',()=>{
  const L=C.libro([{id:'a',tipo:'npc',nombre:'A',publico:'',vercron:false},{id:'b',tipo:'npc',nombre:'B',publico:'',vercron:true,estado:'zombi'}],{hoy:'2026-12-09'});
  assert.deepEqual(L.pnj.map(x=>[x.id,x.estado]),[['b','']]);
});

test('libro: una sesión en pausa es la sesión abierta (va primera en las próximas, aunque su fecha sea pasada) y no mueve el límite',()=>{
  const L=C.libro([{id:'p1',nombre:'Pausada',fecha:'2026-12-01',estado:'en pausa',publico:'',escenas:[]},{id:'p2',nombre:'Futura',fecha:'2026-12-19',estado:'planeada',publico:'',escenas:[]},{id:'p3',nombre:'Pasada',fecha:'2026-11-01',estado:'planeada',publico:'',escenas:[]}],{hoy:'2026-12-09'});
  assert.deepEqual(L.proximas.map(p=>[p.id,p.estado]),[['p1','en pausa'],['p2','planeada']]);
  assert.equal(L.futura.id,'p1');assert.equal(L.caps.length,0);
  assert.equal(C.contexto([{id:'p1',nombre:'x',fecha:'2026-12-01',estado:'en pausa',publico:'',escenas:[],fm:F(1,12,1492)}]).limite,null,'en pausa no mueve el límite');
});

test('libro: capítulos numerados por posición, próximas, eventos repartidos, línea del tiempo, PNJ y misiones; lo mismo en el máster y en el jugador',()=>{
  const HOY='2026-12-09';
  const pubs=[
    {...sesPub('s2',F(1,6,1492),F(3,6,1492),['El muelle']),fecha:'2026-07-18'},
    {...sesPub('s1',F(2,5,1492),F(3,5,1492),['La fragua']),fecha:'2026-07-04'},
    {id:'s3',nombre:'En curso',fecha:'2026-12-09',estado:'en curso',publico:'',escenas:[]},
    {id:'s4',nombre:'Planeada',fecha:'2026-12-19',estado:'planeada',publico:'',escenas:[]},
    {id:'s5',nombre:'Aplazada',fecha:'2026-11-28',estado:'planeada',publico:'',escenas:[]},
    {id:'n2',tipo:'npc',nombre:'Pico',publico:'Chico de los muelles',img:null,tok:null},
    {id:'n1',tipo:'npc',nombre:'Calia',publico:'Sacerdotisa',img:null,tok:null},
    {id:'m1',tipo:'mision',nombre:'El yunque',publico:'Recuperarlo',img:null,tok:null,verobj:true,estado:'completada',objetivos:[{t:'Encontrarlo',ok:true}]},
    {id:'m2',tipo:'mision',nombre:'La marea',publico:'Una voz',img:null,tok:null,verobj:false,estado:'',objetivos:[]},
    ...[['e1','Guerra',{tipo:'perdida',fecha:F(1,3,1470),fin:F(20,9,1478)}],['e2','Trato',{fecha:F(2,5,1492),sesion:'s1',escena:'La fragua'}],
      ['e3','Mientras tanto',{fecha:F(20,5,1492)}],['e4','Dentro de la s2',{fecha:F(2,6,1492)}],['e5','El juicio',{fecha:F(25,6,1492),anuncia:true}],['e6','Oculto',{fecha:F(26,6,1492)}]]
      .map(([id,n,c])=>{const p=C.pubEvento(ev(id,n,c),CTX);return p&&{id,...p};}).filter(Boolean)
  ];
  const L=C.libro(pubs,{hoy:HOY});
  assert.deepEqual(L.caps.map(c=>[c.id,c.n]),[['s1',1],['s2',2]],'por fecha de mesa, numeradas por posición');
  assert.deepEqual(L.proximas.map(p=>p.id),['s3','s4'],'en curso primero; la aplazada (fecha pasada) no sale');
  assert.deepEqual(Object.keys(L.proximas[1]).sort(),['estado','fecha','id','nombre']);
  assert.equal(L.futura.id,'s3');
  assert.deepEqual(L.limite,F(3,6,1492));
  assert.deepEqual(L.eventos.map(e=>e.id),['e1','e2','e3','e4','e5'],'por fecha del mundo; el oculto no llegó');
  assert.deepEqual(L.anunciados.map(e=>e.id),['e5']);
  assert.deepEqual(L.trasfondo.map(e=>e.id),['e1']);
  assert.deepEqual(L.caps[0].escenas[0].evs.map(e=>e.id),['e2'],'vinculado a la escena');
  assert.deepEqual(L.caps[1].pausaEvs.map(e=>e.id),['e3'],'entre sesiones: «Mientras tanto»');
  assert.deepEqual(L.caps[1].evs.map(e=>e.id),['e4'],'dentro de las fechas de la sesión');
  assert.deepEqual(L.linea.map(x=>x.clase+':'+x.id),['evento:e1','sesion:s1','evento:e2','evento:e3','sesion:s2','evento:e4','evento:e5']);
  assert.deepEqual(L.pnj.map(x=>x.nombre),['Calia','Pico']);
  assert.deepEqual(C.paginar(L.pnj,1).length,2);
  assert.deepEqual(L.misiones.map(x=>[x.id,x.estado,x.cerrada]),[['m2','',false],['m1','completada',true]],'pendientes primero; sin verobj no hay estado');
  assert.ok(nada(L));
  // el jugador recibe esto mismo como copias pub_<id> (scPubNota): el libro tiene que salir igual
  const copia=p=>p.tipo==='evento'?N.norm(C.copiaEvento(p.id,p)):p.tipo?N.norm({id:'pub_'+p.id,tipo:p.tipo,nombre:p.nombre,texto:p.publico,visibilidad:'jugadores',campos:{estado:p.estado,objetivos:p.objetivos,verobj:p.verobj}})
    :N.norm({id:'pub_'+p.id,tipo:'sesion',nombre:p.nombre,texto:p.publico,visibilidad:'jugadores',campos:{fecha:p.fecha,estado:p.estado,fm:p.fm,fmFin:p.fmFin,escenas:p.escenas.map(e=>({...e,pub:true}))}});
  const J=C.libro(C.desdeCopias(pubs.map(copia)),{hoy:HOY});
  assert.deepEqual(J,L);
});

/* ---------- fragmentos reservados del resumen (solo algunos jugadores) ---------- */
const JUGS=[{uid:'u1',n:'Pablo',nombres:['Pablo','Aelar']},{uid:'u2',n:'Lola',nombres:['Lola','Brisa']},{uid:'u3',n:'Ana',nombres:['Ana']}];
const RES='Llegasteis al faro.\n\n:::para Aelar y Brisa\nEl farero os dio una llave '+SECRETO+'.\n:::\n\nFuera llovía.';

test('reservados: lo de todos lleva una marca y el texto va aparte, solo a quien se nombra (sin acentos ni mayúsculas, por jugador o por personaje)',()=>{
  const r=C.repartir(RES,JUGS);
  assert.equal(r.publico,'Llegasteis al faro.\n\n:::r1:::\n\nFuera llovía.');
  assert.ok(!r.publico.includes(SECRETO),'el texto de todos no lleva el fragmento');
  assert.deepEqual(Object.keys(r.filas).sort(),['u1','u2']);
  assert.equal(r.filas.u1[1],'El farero os dio una llave '+SECRETO+'.');
  assert.equal(C.repartir(':::para ANA\nx\n:::',JUGS).bloques[0].uids[0],'u3');
  assert.deepEqual(C.repartir(':::para Ana, Zoe\nx\n:::',JUGS).bloques[0].desconocidos,['Zoe']);
});

test('reservados: sin nadie reconocido no lo ve nadie; sin cierre llega al final; una marca escrita a mano no vale',()=>{
  const r=C.repartir(':::para Zoe\nsecreto\n:::',JUGS);
  assert.deepEqual(r.filas,{});assert.ok(!r.publico.includes('secreto'));assert.equal(r.bloques[0].uids.length,0);
  const s=C.repartir('Hola\n:::para Ana\nsin cerrar',JUGS);
  assert.equal(s.sinCerrar,true);assert.equal(s.filas.u3[1],'sin cerrar');assert.ok(!s.publico.includes('sin cerrar'));
  assert.equal(C.analizar('a\n:::r1:::\nb').publico,'a\nb');
  assert.deepEqual(C.analizar(':::para Ana\n\n:::').bloques,[],'un bloque vacío no existe');
});

test('reservados: cada jugador recompone su texto; el de los demás queda sin marcas ni rastro',()=>{
  const r=C.repartir(RES,JUGS);
  const suyo=C.componer(r.publico,{1:{t:r.filas.u1[1]}});
  assert.match(suyo,/> \*\*Solo para ti\*\*\n> El farero os dio una llave/);
  const ajeno=C.componer(r.publico,{});
  assert.equal(ajeno,'Llegasteis al faro.\n\nFuera llovía.');
  assert.ok(!/:::/.test(ajeno)&&!ajeno.includes(SECRETO));
  const m=C.vistaMaster(RES,JUGS);
  assert.match(m,/\*\*Solo para Pablo y Lola\*\*/);assert.ok(m.includes(SECRETO),'el máster ve todo en su vista previa');
});

test('reservados (interfaz): scPub publica solo marcas; scPubNota pone lo reservado de este jugador; las filas pubj: solo salen del máster',()=>{
  const {scPub,scPubNota,SC}=scReal();
  const ses=N.norm({id:'s9',tipo:'sesion',nombre:'El faro',campos:{estado:'jugada',fecha:'2026-12-01',publico:RES}});
  const p=scPub(ses);
  assert.ok(!JSON.stringify(p).includes(SECRETO),'lo que viaja a todos no lleva el fragmento');
  assert.match(p.publico,/:::r1:::/);
  // el jugador: sin su fila, texto limpio; con ella, su fragmento
  assert.ok(!scPubNota('s9',p).texto.includes(':::'));assert.ok(!scPubNota('s9',p).texto.includes(SECRETO));
  SC.l.items['pubj:s9:u1']={valor:{r:{1:'Solo tuyo '+SECRETO}}};
  assert.ok(scPubNota('s9',p).texto.includes('Solo tuyo '+SECRETO));
  SC.l.items['pubj:s9:u1'].del=true;
  assert.ok(!scPubNota('s9',p).texto.includes(SECRETO),'un fragmento retirado deja de verse');
  const src=read('js/cuenta/campanas-cuentas-y-sincronizacion.js');
  assert.match(src,/for\(const \[u,r\] of Object\.entries\(scReservadas\(il\)\)\)m\['pubj:'\+i\.id\+':'\+u\]=\{r\}/,'scSnapshot no sube las filas pubj:');
  assert.match(src,/pb&&i\.tipo==='sesion'&&Store\.campaigns\.rol\(\)!=='jugador'/,'las filas pubj: las sube solo el máster');
});

test('reservados (SQL): la lectura de pubj: solo es del destinatario y conserva la regla vigente',()=>{
  const sql=read('supabase/reservados-cronica.sql');
  assert.match(sql,/split_part\(k, ':', 3\) = \(select auth\.uid\(\)\)::text/);
  assert.match(sql,/public\.es_destinatario_pubj\(clave\)/);
  for(const x of ["clave like 'pub:%'","public.tiene_pj_en(campana_id)","public.es_dueno_diario(campana_id, clave)","clave = 'cfg:reloj'"])assert.ok(sql.includes(x),'se perdió de la política: '+x);
});
