// Mapas tácticos (index.html, bloque mapas-tacticos-core): varios combates a la vez, foco, mover criaturas entre mapas, cerrar y migración.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const window={};new Function('window',PAGE.match(/<script id="mapas-tacticos-core">([\s\S]*?)<\/script>/)[1])(window);
const M=window.MapasTacticos;

const FACS=[{id:'pj',name:'Personajes',color:'#3b7',pc:true},{id:'al',name:'Aliados',color:'#37b',pc:false},{id:'en',name:'Enemigos',color:'#d0453c',pc:false}];
const cr=(id,init,extra={})=>({id,name:'C '+id,factionId:'en',init,initBonus:0,hp:10,maxHp:10,temp:0,ac:12,conds:[],notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0,...extra});
// estado de combate «de hoy», sin las claves de los mapas
const antiguo=(creatures=[],extra={})=>({example:false,factions:structuredClone(FACS),creatures,order:creatures.map(c=>c.id),active:false,turnIdx:0,round:1,total:0,
  skipDead:true,tickDur:true,hpRoll:false,hpMode:'media',iniMode:'tirada',autoRecharge:true,adv:0,lastRoll:null,log:[],expanded:null,
  ev:{lista:[],hecho:{},descartado:{},retorno:{},pend:[],reloj:{acum:0,corre:false,desde:0}},...extra});
// dos mapas: 'm1' en foco con a,b,c (activo, ronda 2) y otro dormido con x,y
function dos({activoOrigen=true,turno='b',activoDestino=false,turnoDestino=null}={}){
  const s=M.norm(antiguo([cr('a',18),cr('b',12),cr('c',5)],{active:activoOrigen,round:2}));
  s.turnIdx=s.order.indexOf(turno);
  const id=M.crear(s,{nombre:'Persecución'}).id;
  const d=s.mapasDormidos[id];d.creatures=[cr('x',15),cr('y',8)];d.order=['x','y'];d.active=activoDestino;
  if(turnoDestino)d.turnIdx=d.order.indexOf(turnoDestino);
  return {s,id};
}
const turnoDe=d=>d.active?d.order[d.turnIdx]:null;

test('norm: migra un estado antiguo a un solo mapa y es idempotente',()=>{
  const s=antiguo([cr('a',10),cr('b',5)],{active:true,round:3,turnIdx:1});
  const copia=structuredClone(s);
  M.norm(s);
  assert.deepEqual(s.mapasTacticos,[{id:'m1',nombre:'Combate',tipo:'combate',mesa:'sigue',ventana:1,capa:null,encId:null}]);
  assert.equal(s.mapaFoco,'m1');assert.deepEqual(s.mapasDormidos,{});
  // lo de hoy no cambia: solo se suman las tres claves (y summary, que faltaba, queda null)
  const {mapasTacticos,mapasDormidos,mapaFoco,summary,...resto}=s;
  assert.deepEqual(resto,copia);assert.equal(summary,null);
  const una=structuredClone(s);M.norm(s);assert.deepEqual(s,una);
  assert.deepEqual(M.verificar(s),[]);
});

test('norm: rellena datos que faltan y sanea los metadatos',()=>{
  const s=antiguo([cr('a',10)]);
  s.mapasTacticos=[{id:'m1',nombre:'Emboscada\u0007 ruidosa'+'x'.repeat(100),tipo:'raro',mesa:'otra',ventana:42,capa:'  capa1\n '},{id:'../mal',nombre:''},{id:'m1',nombre:'repe'},null,'x'];
  s.mapaFoco='m1';
  s.mapasDormidos={zz:{creatures:[cr('z',3)]},kk:'basura'};
  M.norm(s);
  const [a,b,c,d]=s.mapasTacticos;
  assert.equal(a.nombre.length,60);assert.ok(!/[\u0000-\u001f]/.test(a.nombre));assert.equal(a.tipo,'combate');assert.equal(a.mesa,'sigue');assert.equal(a.ventana,8);assert.equal(a.capa,'capa1');
  assert.match(b.id,/^[a-z0-9]{1,24}$/i);assert.notEqual(b.id,'../mal');assert.equal(b.nombre,'Combate');
  assert.match(c.id,/^[a-z0-9]{1,24}$/i);assert.notEqual(c.id,'m1');                 // id repetido: se le da otro
  assert.equal(d.id,'zz');                                                            // datos dormidos sin pestaña: se adoptan
  assert.equal(s.mapasTacticos.length,4);assert.ok(!('kk' in s.mapasDormidos));
  for(const m of s.mapasTacticos.slice(1)){const x=s.mapasDormidos[m.id];
    for(const k of M.CAMPOS)assert.ok(k in x,`${m.id}.${k}`);}
  assert.deepEqual(s.mapasDormidos.zz.order,['z']);assert.equal(s.mapasDormidos.zz.round,1);
  assert.deepEqual(M.verificar(s),[]);
  const una=structuredClone(s);M.norm(s);assert.deepEqual(s,una);
});

test('norm: foco inexistente pasa a un mapa válido',()=>{
  const s=M.norm(antiguo([cr('a',10)]));const id=M.crear(s,{}).id;
  s.mapaFoco='nada';M.norm(s);
  assert.equal(s.mapaFoco,'m1');assert.ok(s.mapasDormidos[id]);assert.deepEqual(M.verificar(s),[]);
});

test('norm: quita criaturas repetidas entre mapas y se queda con la primera aparición',()=>{
  const {s,id}=dos({activoOrigen:true,turno:'b'});
  const d=s.mapasDormidos[id];
  d.creatures.push(cr('b',1,{hp:1}),cr('p2',4,{fid:'f1'}));d.order.push('b','p2');
  s.creatures.push(cr('p1',9,{fid:'f1'}));s.order.push('p1');
  assert.ok(M.verificar(s).some(p=>p.startsWith('criatura repetida: b')));
  assert.ok(M.verificar(s).some(p=>p.startsWith('personaje repetido: f1')));
  M.norm(s);
  assert.equal(s.creatures.find(c=>c.id==='b').hp,10);                               // se queda la del mapa en foco
  assert.deepEqual(d.creatures.map(c=>c.id),['x','y']);assert.deepEqual(d.order,['x','y']);
  assert.equal(turnoDe(s),'b');assert.deepEqual(M.verificar(s),[]);
});

test('crear y renombrar',()=>{
  const s=M.norm(antiguo());
  const r=M.crear(s,{tipo:'combate'});assert.equal(r.ok,true);assert.match(r.id,/^[a-z0-9]{1,24}$/i);
  assert.equal(s.mapaFoco,'m1');                                                     // queda dormido
  assert.deepEqual(s.mapasDormidos[r.id],M.vacio());
  assert.equal(s.mapasTacticos[1].nombre,'Combate 2');
  assert.equal(M.crear(s,{tipo:'nada'}).ok,false);
  assert.deepEqual(M.renombrar(s,r.id,'  Tras el ladrón  '),{ok:true});assert.equal(s.mapasTacticos[1].nombre,'Tras el ladrón');
  assert.equal(M.renombrar(s,r.id,'   ').ok,false);assert.equal(M.renombrar(s,'nada','X').ok,false);
  while(s.mapasTacticos.length<M.MAX_MAPAS)M.crear(s,{});
  assert.deepEqual(M.crear(s,{}),{ok:false,error:'demasiados mapas'});
});

test('enfocar: ida y vuelta sin pérdida, sin copiar listas',()=>{
  const {s,id}=dos();
  const antes=structuredClone(s),listaA=s.creatures,listaX=s.mapasDormidos[id].creatures;
  assert.deepEqual(M.enfocar(s,id),{ok:true,cambiado:true});
  assert.equal(s.mapaFoco,id);assert.equal(s.creatures,listaX);assert.equal(s.mapasDormidos.m1.creatures,listaA);
  assert.ok(!(id in s.mapasDormidos));assert.equal(s.active,false);assert.equal(s.mapasDormidos.m1.round,2);
  assert.equal(s.factions.length,3);                                                 // lo compartido no se mueve
  assert.deepEqual(M.verificar(s),[]);
  M.enfocar(s,'m1');assert.deepEqual(s,antes);
  assert.deepEqual(M.enfocar(s,'m1'),{ok:true,cambiado:false});assert.deepEqual(s,antes);
  assert.equal(M.enfocar(s,'nada').ok,false);assert.deepEqual(s,antes);
});

test('mover: el que tiene el turno sale del origen activo y el turno pasa a quien ocupa su sitio',()=>{
  const {s,id}=dos({turno:'b'});
  const b=s.creatures.find(c=>c.id==='b');
  const r=M.mover(s,{desde:'m1',hasta:id,ids:['b']});
  assert.deepEqual(r,{ok:true,movidos:['b'],ignorados:[]});
  assert.deepEqual(s.order,['a','c']);assert.equal(turnoDe(s),'c');
  assert.equal(s.mapasDormidos[id].creatures.at(-1),b);                               // el mismo objeto
});

test('mover: si el del turno era el último, el turno vuelve al primero',()=>{
  const {s,id}=dos({turno:'c'});
  M.mover(s,{desde:'m1',hasta:id,ids:['c']});
  assert.deepEqual(s.order,['a','b']);assert.equal(s.turnIdx,0);assert.equal(turnoDe(s),'a');
});

test('mover: criatura antes o después del turno no se lo quita a nadie',()=>{
  let {s,id}=dos({turno:'b'});
  M.mover(s,{desde:'m1',hasta:id,ids:['a']});assert.equal(turnoDe(s),'b');assert.equal(s.turnIdx,0);
  ({s,id}=dos({turno:'b'}));
  M.mover(s,{desde:'m1',hasta:id,ids:['c']});assert.equal(turnoDe(s),'b');assert.equal(s.turnIdx,1);
});

test('mover: a un destino inactivo se reordena por iniciativa',()=>{
  const {s,id}=dos();
  M.mover(s,{desde:'m1',hasta:id,ids:['a','c']});
  const d=s.mapasDormidos[id];
  assert.deepEqual(d.order,['a','x','y','c']);assert.equal(d.active,false);
  assert.deepEqual(M.verificar(s),[]);
});

test('mover: a un destino activo entra en su puesto y conserva el turno; sin iniciativa queda pendiente',()=>{
  const {s,id}=dos({activoDestino:true,turnoDestino:'y'});
  const d=s.mapasDormidos[id];
  s.creatures.find(c=>c.id==='c').init=undefined;
  M.mover(s,{desde:'m1',hasta:id,ids:['b','a','c']});
  assert.deepEqual(d.order,['a','x','b','y','c']);
  assert.equal(turnoDe(d),'y');
  assert.equal(d.creatures.find(c=>c.id==='c').init,null);                           // pendiente: no se tiran dados
  assert.equal(d.creatures.find(c=>c.id==='a').init,18);
  assert.deepEqual(s.order,[]);assert.equal(s.turnIdx,0);
});

test('mover: empate de iniciativa con el mismo criterio que cmpInit (bonificador y luego personajes)',()=>{
  const {s,id}=dos();
  const d=s.mapasDormidos[id];d.creatures=[cr('x',12,{initBonus:1}),cr('y',12,{initBonus:2})];d.order=['y','x'];
  s.creatures.find(c=>c.id==='b').factionId='pj';s.creatures.find(c=>c.id==='b').initBonus=1;
  M.mover(s,{desde:'m1',hasta:id,ids:['b']});
  assert.deepEqual(d.order,['y','b','x']);
});

test('mover: un personaje con ficha conserva todo',()=>{
  const {s,id}=dos({activoDestino:true,turnoDestino:'x'});
  const pj=cr('pj1',14,{factionId:'pj',fid:'fichaA',pcId:'p1',hp:7,temp:3,conds:[{key:'concentracion',rounds:null},{key:'derribado',rounds:2}],
    uses:{'Oleada de acción':1},used:{r:true},ds:1,notes:'lleva la llave'});
  s.creatures.push(pj);s.order.splice(1,0,'pj1');s.turnIdx=s.order.indexOf('b');
  const foto=structuredClone(pj);
  M.mover(s,{desde:'m1',hasta:id,ids:['pj1']});
  const d=s.mapasDormidos[id];
  const movido=d.creatures.find(c=>c.id==='pj1');
  assert.equal(movido.origen.id,'m1');                                               // lo único que cambia es la marca de dónde viene
  delete movido.origen;
  assert.deepEqual(movido,foto);
  assert.deepEqual(d.order,['x','pj1','y']);assert.equal(turnoDe(d),'x');
  assert.equal(turnoDe(s),'b');
  assert.equal(M.buscar(s,'pj1'),id);assert.deepEqual(M.verificar(s),[]);
});

test('mover: ids inexistentes, mapas inexistentes y el mismo mapa',()=>{
  const {s,id}=dos();
  const antes=structuredClone(s);
  assert.deepEqual(M.mover(s,{desde:'m1',hasta:id,ids:['nada','x']}),{ok:true,movidos:[],ignorados:['nada','x']});
  assert.deepEqual(s,antes);
  assert.deepEqual(M.mover(s,{desde:'m1',hasta:'m1',ids:['a']}),{ok:true,movidos:[],ignorados:['a']});
  assert.deepEqual(s,antes);
  assert.equal(M.mover(s,{desde:'m1',hasta:'nada',ids:['a']}).ok,false);
  assert.equal(M.mover(s,{desde:'m1',hasta:id}).ok,false);
  assert.deepEqual(s,antes);
  const r=M.mover(s,{desde:'m1',hasta:id,ids:['a','a','nada']});
  assert.deepEqual(r,{ok:true,movidos:['a'],ignorados:['a','nada']});
});

test('mover: desde un mapa dormido hacia el que está en foco',()=>{
  const {s,id}=dos({turno:'a'});
  M.mover(s,{desde:id,hasta:'m1',ids:['x']});
  assert.deepEqual(s.order,['a','x','b','c']);assert.equal(turnoDe(s),'a');
  assert.deepEqual(s.mapasDormidos[id].order,['y']);
});

test('origen: mover marca la criatura con el mapa del que viene, sin cambiar su nombre ni su nombre repetido',()=>{
  const {s,id}=dos();
  s.mapasDormidos[id].creatures.push(cr('r',3,{name:'C a'}));s.mapasDormidos[id].order.push('r');   // en el destino ya hay otra con el mismo nombre
  assert.ok(!('origen' in s.creatures[0]));
  assert.deepEqual(M.mover(s,{desde:'m1',hasta:id,ids:['a'],ahora:1234}),{ok:true,movidos:['a'],ignorados:[]});
  const a=s.mapasDormidos[id].creatures.find(c=>c.id==='a');
  assert.deepEqual(a.origen,{tipo:'mapa',id:'m1',nombre:'Combate',ts:1234});
  assert.equal(a.name,'C a');assert.equal(s.mapasDormidos[id].creatures.find(c=>c.id==='r').name,'C a');
  assert.ok(!('origen' in s.mapasDormidos[id].creatures.find(c=>c.id==='r')));
  assert.equal(M.nombreOrigen(s,a.origen),'Combate');
  assert.deepEqual(M.verificar(s),[]);
  // un grupo entero: todas llevan la marca; sin `ahora` la hora es la actual
  const antes=Date.now();M.mover(s,{desde:'m1',hasta:id,ids:['b','c']});
  for(const k of ['b','c']){const o=s.mapasDormidos[id].creatures.find(c=>c.id===k).origen;assert.equal(o.id,'m1');assert.ok(o.ts>=antes);}
  // ids que no se mueven no se marcan
  assert.equal(M.mover(s,{desde:'m1',hasta:id,ids:['nada']}).movidos.length,0);
});

test('origen: si vuelve al mapa del que venía se quita la marca; si va a otro, el origen es el último mapa',()=>{
  const {s,id}=dos();const id3=M.crear(s,{nombre:'Tejados'}).id;
  M.mover(s,{desde:'m1',hasta:id,ids:['a'],ahora:1});
  M.mover(s,{desde:id,hasta:'m1',ids:['a']});
  assert.ok(!('origen' in s.creatures.find(c=>c.id==='a')));                          // de vuelta en casa: sin marca
  M.mover(s,{desde:'m1',hasta:id,ids:['a'],ahora:2});M.mover(s,{desde:id,hasta:id3,ids:['a'],ahora:3});
  assert.deepEqual(s.mapasDormidos[id3].creatures[0].origen,{tipo:'mapa',id,nombre:'Persecución',ts:3});   // viene de «Persecución», no de «Combate»
  M.mover(s,{desde:id3,hasta:id,ids:['a']});
  assert.ok(!('origen' in s.mapasDormidos[id].creatures.find(c=>c.id==='a')));
  assert.deepEqual(M.verificar(s),[]);
});

test('origen: renombrar el mapa se refleja, y cerrar el mapa de origen deja el nombre guardado; quitarOrigen la borra',()=>{
  const {s,id}=dos();
  M.mover(s,{desde:'m1',hasta:id,ids:['a'],ahora:5});
  const o=s.mapasDormidos[id].creatures.find(c=>c.id==='a').origen;
  M.renombrar(s,'m1','Emboscada');
  assert.equal(M.nombreOrigen(s,o),'Emboscada');
  M.enfocar(s,id);M.cerrar(s,'m1');                                                   // el mapa de origen desaparece: queda el nombre que se guardó
  assert.equal(M.nombreOrigen(s,o),'Combate');assert.equal(s.creatures.find(c=>c.id==='a').origen.id,'m1');
  assert.deepEqual(M.verificar(s),[]);
  assert.deepEqual(M.quitarOrigen(s,'a'),{ok:true,mapa:id});
  assert.ok(!('origen' in s.creatures.find(c=>c.id==='a')));
  assert.equal(M.quitarOrigen(s,'a').ok,false);assert.equal(M.quitarOrigen(s,'nada').ok,false);
});

test('origen: norm lo sanea (datos antiguos sin el campo, basura, persecución y marca del propio mapa) y es idempotente',()=>{
  const s=M.norm(antiguo([
    cr('a',10),                                                                       // datos de antes: sin el campo
    cr('b',9,{origen:'basura'}),cr('c',8,{origen:{tipo:'raro',id:'x1',nombre:'x'}}),cr('d',7,{origen:{tipo:'mapa'}}),
    cr('e',6,{origen:{tipo:'mapa',id:'otro',nombre:'Tejados\u0007'+'x'.repeat(80),ts:'7'}}),
    cr('f',5,{origen:{tipo:'persecucion',nombre:'Tras el ladrón',ts:-4}}),
    cr('g',4,{origen:{tipo:'mapa',id:'m1',nombre:'Combate',ts:1}}),                    // dice venir de este mismo mapa: no vale
    cr('h',3,{origen:{tipo:'persecucion',id:'../mal'}})]));
  const o=id=>s.creatures.find(c=>c.id===id).origen;
  for(const k of 'abcdgh')assert.ok(!('origen' in s.creatures.find(c=>c.id===k)),k);
  assert.equal(o('e').tipo,'mapa');assert.equal(o('e').id,'otro');assert.equal(o('e').nombre.length,60);assert.ok(!/[\u0000-\u001f]/.test(o('e').nombre));assert.equal(o('e').ts,7);
  assert.deepEqual(o('f'),{tipo:'persecucion',id:null,nombre:'Tras el ladrón',ts:0});
  assert.equal(M.nombreOrigen(s,o('f')),'Tras el ladrón');assert.equal(M.nombreOrigen(s,null),'');
  assert.deepEqual(M.ORIGENES,['mapa','persecucion']);
  const una=structuredClone(s);M.norm(s);assert.deepEqual(s,una);
  // un mapa dormido también se sanea, y el origen sobrevive a JSON
  const {s:t,id}=dos();M.mover(t,{desde:'m1',hasta:id,ids:['a'],ahora:9});
  t.mapasDormidos[id].creatures.push(cr('z',1,{origen:{tipo:'mapa',id,nombre:'yo mismo'}}));t.mapasDormidos[id].order.push('z');
  const u=JSON.parse(JSON.stringify(M.norm(t)));
  assert.ok(!('origen' in u.mapasDormidos[id].creatures.find(c=>c.id==='z')));
  assert.deepEqual(u.mapasDormidos[id].creatures.find(c=>c.id==='a').origen,{tipo:'mapa',id:'m1',nombre:'Combate',ts:9});
  assert.deepEqual(u,JSON.parse(JSON.stringify(M.norm(structuredClone(u)))));
});

test('cerrar: con destino, sin destino y el único mapa',()=>{
  let {s,id}=dos();
  assert.deepEqual(M.cerrar(s,id,{destino:'m1'}),{ok:true,foco:'m1',movidos:['x','y']});
  assert.deepEqual(s.mapasTacticos.map(m=>m.id),['m1']);assert.deepEqual(s.mapasDormidos,{});
  assert.deepEqual(s.order,['a','x','b','y','c']);assert.equal(turnoDe(s),'b');
  assert.deepEqual(M.cerrar(s,'m1'),{ok:false,error:'es el único mapa'});
  ({s,id}=dos());
  const r=M.cerrar(s,'m1');                                                          // el que está en foco, sin destino: se descartan
  assert.deepEqual(r,{ok:true,foco:id,movidos:[]});
  assert.deepEqual(s.creatures.map(c=>c.id),['x','y']);assert.equal(M.buscar(s,'a'),null);
  assert.deepEqual(s.mapasDormidos,{});assert.deepEqual(M.verificar(s),[]);
  ({s,id}=dos());
  assert.equal(M.cerrar(s,id,{destino:id}).ok,false);assert.equal(M.cerrar(s,id,{destino:'nada'}).ok,false);assert.equal(M.cerrar(s,'nada').ok,false);
  M.cerrar(s,'m1',{destino:id});
  assert.equal(s.mapaFoco,id);assert.deepEqual(s.order,['a','x','b','y','c']);assert.deepEqual(M.verificar(s),[]);
});

test('criaturas, buscar, activos y resumen',()=>{
  const {s,id}=dos({activoOrigen:true,activoDestino:false});
  assert.deepEqual(M.criaturas(s).map(x=>[x.mapa,x.criatura.id]),[['m1','a'],['m1','b'],['m1','c'],[id,'x'],[id,'y']]);
  assert.equal(M.criaturas(s)[3].criatura,s.mapasDormidos[id].creatures[0]);
  assert.equal(M.buscar(s,'y'),id);assert.equal(M.buscar(s,'a'),'m1');assert.equal(M.buscar(s,'nada'),null);
  assert.deepEqual(M.activos(s),['m1']);assert.equal(M.hayActivo(s),true);
  s.mapasDormidos[id].active=true;assert.deepEqual(M.activos(s),['m1',id]);
  s.active=false;s.mapasDormidos[id].active=false;assert.equal(M.hayActivo(s),false);
  s.mapasDormidos[id].active=true;s.mapasDormidos[id].round=4;
  assert.deepEqual(M.resumen(s),[
    {id:'m1',nombre:'Combate',tipo:'combate',activo:false,ronda:2,n:3,enFoco:true},
    {id,nombre:'Persecución',tipo:'combate',activo:true,ronda:4,n:2,enFoco:false}]);
});

test('sobrevive a JSON y sigue funcionando',()=>{
  const {s,id}=dos({activoDestino:true,turnoDestino:'x'});
  s.mapasTacticos[1].capa='capa7';s.mapasTacticos[1].mesa='fija';s.mapasTacticos[1].ventana=3;
  const t=JSON.parse(JSON.stringify(s));
  assert.deepEqual(t,JSON.parse(JSON.stringify(M.norm(structuredClone(t)))));
  assert.deepEqual(M.verificar(t),[]);
  M.enfocar(t,id);M.mover(t,{desde:id,hasta:'m1',ids:['x']});
  assert.equal(M.buscar(t,'x'),'m1');assert.equal(turnoDe(t),'y');
  assert.deepEqual(t.mapasTacticos[1],{id,nombre:'Persecución',tipo:'combate',mesa:'fija',ventana:3,capa:'capa7',encId:null});
  assert.deepEqual(M.verificar(JSON.parse(JSON.stringify(t))),[]);
});

test('verificar detecta corrupción',()=>{
  const {s,id}=dos();
  assert.deepEqual(M.verificar(s),[]);
  let t=structuredClone(s);t.mapaFoco='nada';assert.ok(M.verificar(t).includes('foco inexistente: nada'));
  t=structuredClone(s);delete t.mapasDormidos[id];assert.ok(M.verificar(t).includes(`mapa sin datos: ${id}`));
  t=structuredClone(s);t.mapasDormidos[id].creatures.push(cr('a',1));assert.ok(M.verificar(t).some(p=>p.startsWith('criatura repetida: a')));
  t=structuredClone(s);t.mapasTacticos.push({...t.mapasTacticos[1]});assert.ok(M.verificar(t).includes(`mapa repetido: ${id}`));
  t=structuredClone(s);t.mapasDormidos.huerfano=M.vacio();assert.ok(M.verificar(t).includes('datos sin mapa: huerfano'));
  t=structuredClone(s);t.mapasTacticos=[];assert.ok(M.verificar(t).includes('no hay mapas'));
  assert.deepEqual(M.verificar(null),['estado no válido']);
});

test('ajustarMesaVista: el nombre en la mesa (por defecto no) y seguir el zoom del máster (por defecto sí); solo se guarda lo que no es por defecto',()=>{
  const {s,id}=dos();
  assert.ok(s.mapasTacticos.every(m=>!('mesaNombre' in m)&&!('mesaZoom' in m)),'un mapa sin tocar no lleva los campos');
  assert.deepEqual(M.ajustarMesaVista(s,id,{nombre:true}),{ok:true,nombre:true,zoom:true,real:true,hueco:true});
  assert.deepEqual(M.ajustarMesaVista(s,id,{zoom:false}),{ok:true,nombre:true,zoom:false,real:true,hueco:true});
  assert.deepEqual([s.mapasTacticos[1].mesaNombre,s.mapasTacticos[1].mesaZoom],[true,false]);
  assert.ok(!('mesaNombre' in s.mapasTacticos[0]),'solo cambia el mapa pedido');
  // lo que no llega como booleano no se toca
  M.ajustarMesaVista(s,id,{nombre:'no',zoom:1});
  assert.deepEqual([s.mapasTacticos[1].mesaNombre,s.mapasTacticos[1].mesaZoom],[true,false]);
  assert.equal(M.ajustarMesaVista(s,'nada',{nombre:true}).error,'mapa inexistente');
  // sobreviven a normalizar y al cambiar de foco; los valores raros se descartan
  M.enfocar(s,id);M.norm(s);
  assert.deepEqual([s.mapasTacticos[1].mesaNombre,s.mapasTacticos[1].mesaZoom],[true,false]);
  assert.deepEqual(M.verificar(s),[]);
  const t=structuredClone(s);t.mapasTacticos[1].mesaNombre='sí';t.mapasTacticos[1].mesaZoom=0;M.norm(t);
  assert.ok(!('mesaNombre' in t.mapasTacticos[1])&&!('mesaZoom' in t.mapasTacticos[1]));
  // volver a lo de por defecto quita el campo
  M.ajustarMesaVista(s,id,{real:false});assert.equal(s.mapasTacticos[1].mesaReal,false);M.ajustarMesaVista(s,id,{real:true});assert.ok(!('mesaReal' in s.mapasTacticos[1]),'el tamaño real va por defecto y no se guarda');
  M.ajustarMesaVista(s,id,{nombre:false,zoom:true});
  assert.ok(!('mesaNombre' in s.mapasTacticos[1])&&!('mesaZoom' in s.mapasTacticos[1]));
});

test('ajustarMesa: «fija» en una ventana de 1 a 8, una ventana solo para un mapa, y «sigue» conserva la ventana elegida',()=>{
  const {s,id}=dos();
  assert.deepEqual(M.ajustarMesa(s,id,{mesa:'fija',ventana:2}),{ok:true});
  assert.deepEqual(s.mapasTacticos.map(m=>[m.mesa,m.ventana]),[['sigue',1],['fija',2]]);
  // la ventana 2 ya está ocupada: no cambia nada y dice quién la tiene
  const r=M.ajustarMesa(s,'m1',{mesa:'fija',ventana:2});
  assert.deepEqual(r,{ok:false,error:'ventana ocupada',por:id});
  assert.equal(s.mapasTacticos[0].mesa,'sigue');
  // otra ventana libre sí; el mismo mapa puede volver a fijar la suya
  assert.equal(M.ajustarMesa(s,'m1',{mesa:'fija',ventana:3}).ok,true);
  assert.equal(M.ajustarMesa(s,id,{mesa:'fija',ventana:2}).ok,true);
  assert.deepEqual(M.verificar(s),[]);
  // ventanas y ajustes no válidos
  for(const ventana of [0,9,1.5,'2',null,undefined])assert.equal(M.ajustarMesa(s,'m1',{mesa:'fija',ventana}).ok,false,String(ventana));
  assert.equal(M.ajustarMesa(s,'m1',{mesa:'otra'}).error,'ajuste no válido');
  assert.equal(M.ajustarMesa(s,'nada',{mesa:'sigue'}).error,'mapa inexistente');
  // volver a «sigue» libera la ventana pero la recuerda
  assert.equal(M.ajustarMesa(s,id,{mesa:'sigue'}).ok,true);
  assert.deepEqual([s.mapasTacticos[1].mesa,s.mapasTacticos[1].ventana],['sigue',2]);
  assert.equal(M.ajustarMesa(s,'m1',{mesa:'fija',ventana:2}).ok,true);
  // no depende de qué mapa esté en foco y viaja con él
  M.enfocar(s,id);
  assert.deepEqual(s.mapasTacticos.map(m=>[m.mesa,m.ventana]),[['fija',2],['sigue',2]]);
  assert.deepEqual(M.verificar(JSON.parse(JSON.stringify(s))),[]);
});

test('norm: si dos mapas fijan la misma ventana, el primero se queda y el otro vuelve a «sigue» (idempotente); verificar lo avisa',()=>{
  const {s,id}=dos();
  s.mapasTacticos[0].mesa='fija';s.mapasTacticos[0].ventana=4;
  s.mapasTacticos[1].mesa='fija';s.mapasTacticos[1].ventana=4;
  assert.ok(M.verificar(s).includes('ventana fijada por dos mapas: 4'));
  M.norm(s);
  assert.deepEqual(s.mapasTacticos.map(m=>[m.id,m.mesa,m.ventana]),[['m1','fija',4],[id,'sigue',4]]);
  assert.deepEqual(M.verificar(s),[]);
  const copia=JSON.parse(JSON.stringify(s));M.norm(s);
  assert.deepEqual(JSON.parse(JSON.stringify(s)),copia);
});

test('encId: la pestaña conserva el encuentro de su partida y descarta un id no válido',()=>{
  const {s,id}=dos();
  s.mapasTacticos[0].encId='e1';s.mapasTacticos[1].encId='../mal';
  M.norm(s);
  assert.equal(s.mapasTacticos[0].encId,'e1');assert.equal(s.mapasTacticos[1].encId,null);
  for(const v of [42,'',null,undefined,{},'x'.repeat(25),'a b'])assert.equal(M.norm(antiguo([],{mapasTacticos:[{id:'m1',encId:v}],mapaFoco:'m1'})).mapasTacticos[0].encId,null,String(v));
  assert.deepEqual(M.verificar(s),[]);
});

test('encId: sobrevive a norm, crear, renombrar, mover, enfocar, cerrar otro y deshacer (norm de JSON)',()=>{
  const {s,id}=dos();
  s.mapasTacticos[0].encId='abc123';s.mapasTacticos[1].encId='def456';
  M.norm(s);M.norm(s);
  const n=M.crear(s,{nombre:'Otro'}).id;
  assert.equal(s.mapasTacticos.find(m=>m.id===n).encId,null,'un mapa nuevo nace sin encuentro');
  M.renombrar(s,'m1','Emboscada');M.mover(s,{desde:'m1',hasta:id,ids:['a']});M.enfocar(s,id);M.cerrar(s,n);
  assert.deepEqual(s.mapasTacticos.map(m=>[m.id,m.encId]),[['m1','abc123'],[id,'def456']]);
  // deshacer: la app guarda JSON.stringify(state) y lo vuelve a normalizar
  const t=M.norm(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(t.mapasTacticos.map(m=>[m.id,m.encId]),[['m1','abc123'],[id,'def456']]);
  assert.deepEqual(M.verificar(t),[]);
});

// ---------- mapas de tipo «persecucion»: lo que se guarda y cómo viaja el campo opcional `persecucion` ----------
const PER={v:1,fase:'turnos',modo:'auto',ronda:2,participantes:[],pendientes:[],registro:[]};
test('crear una persecución: nace con su campo `persecucion` (null) y un combate no lo lleva',()=>{
  const s=M.norm(antiguo([cr('a',10)]));
  const r=M.crear(s,{tipo:'persecucion'});
  assert.equal(r.ok,true);
  const m=s.mapasTacticos.find(x=>x.id===r.id);
  assert.equal(m.tipo,'persecucion');assert.equal(m.nombre,'Persecución');
  assert.equal(s.mapasDormidos[r.id].persecucion,null);
  assert.deepEqual(Object.keys(M.vacio('persecucion')).filter(k=>!M.CAMPOS.includes(k)),['persecucion']);
  assert.deepEqual(Object.keys(M.vacio()).filter(k=>!M.CAMPOS.includes(k)),[],'un combate no trae campos de más');
  assert.ok(!('persecucion' in s),'el mapa en foco (un combate) no lo lleva');
  assert.equal(M.crear(s,{tipo:'persecucion'}).ok&&s.mapasTacticos.at(-1).nombre,'Persecución 2');
  assert.deepEqual(M.verificar(s),[]);
});

test('norm: pone o quita `persecucion` según el tipo y conserva su estado',()=>{
  const s=M.norm(antiguo([cr('a',10)]));
  const id=M.crear(s,{tipo:'persecucion'}).id;
  s.mapasDormidos[id].persecucion=structuredClone(PER);
  s.persecucion=structuredClone(PER);                          // un combate con el campo de más: se borra
  delete s.mapasDormidos[id].persecucion.v;
  M.norm(s);
  assert.ok(!('persecucion' in s));assert.equal(s.mapasDormidos[id].persecucion.fase,'turnos');
  const t=M.norm(structuredClone(s));assert.deepEqual(t,s,'idempotente');
  delete s.mapasDormidos[id].persecucion;M.norm(s);assert.equal(s.mapasDormidos[id].persecucion,null,'una persecución sin el campo lo recupera (null)');
  assert.deepEqual(M.verificar(s),[]);
});

test('enfocar una persecución: el campo viaja con el mapa y ida y vuelta no pierde nada ni lo añade a los combates',()=>{
  const s=M.norm(antiguo([cr('a',10)]));
  const id=M.crear(s,{tipo:'persecucion'}).id;s.mapasDormidos[id].persecucion=structuredClone(PER);
  const antes=structuredClone(s);
  assert.equal(M.enfocar(s,id).ok,true);
  assert.equal(s.persecucion.ronda,2);assert.ok(!('persecucion' in s.mapasDormidos.m1),'el combate que se duerme no gana el campo');
  assert.deepEqual(M.verificar(s),[]);
  assert.equal(M.enfocar(s,'m1').ok,true);
  assert.ok(!('persecucion' in s));assert.deepEqual(s,antes);
});

test('cambiarTipo: solo un mapa vacío; el nombre genérico sigue al tipo y uno propio se conserva',()=>{
  const s=M.norm(antiguo([]));
  assert.deepEqual(M.cambiarTipo(s,'m1','persecucion'),{ok:true,cambiado:true});
  assert.equal(s.mapasTacticos[0].tipo,'persecucion');assert.equal(s.mapasTacticos[0].nombre,'Persecución');assert.equal(s.persecucion,null);
  assert.deepEqual(M.cambiarTipo(s,'m1','persecucion'),{ok:true,cambiado:false});
  assert.deepEqual(M.verificar(s),[]);
  assert.equal(M.cambiarTipo(s,'m1','combate').ok,true);assert.ok(!('persecucion' in s));assert.equal(s.mapasTacticos[0].nombre,'Combate');
  M.renombrar(s,'m1','El mercado');M.cambiarTipo(s,'m1','persecucion');assert.equal(s.mapasTacticos[0].nombre,'El mercado');
  const lleno=M.norm(antiguo([cr('a',10)]));assert.deepEqual(M.cambiarTipo(lleno,'m1','persecucion'),{ok:false,error:'el mapa no está vacío'});assert.equal(lleno.mapasTacticos[0].tipo,'combate');
  assert.equal(M.cambiarTipo(s,'nada','combate').ok,false);assert.equal(M.cambiarTipo(s,'m1','otro').ok,false);
});

test('resumen: una persecución añade su fase y su ronda; las filas de un combate no cambian',()=>{
  const s=M.norm(antiguo([cr('a',10)],{active:true,round:4}));
  const id=M.crear(s,{tipo:'persecucion'}).id;
  const filas=M.resumen(s);
  assert.deepEqual(Object.keys(filas[0]).sort(),['activo','enFoco','id','n','nombre','ronda','tipo'],'la fila de un combate es la de siempre');
  assert.equal(filas[1].fase,'preparada');assert.equal(filas[1].activo,false);
  s.mapasDormidos[id].persecucion=structuredClone(PER);
  assert.deepEqual([M.resumen(s)[1].fase,M.resumen(s)[1].ronda,M.resumen(s)[1].activo],['turnos',2,false]);
  assert.ok(M.OPCIONALES.includes('persecucion')&&!M.CAMPOS.includes('persecucion'));
});

test('verificar: un combate con datos de persecución o una persecución sin su campo se denuncian',()=>{
  const s=M.norm(antiguo([cr('a',10)]));
  const id=M.crear(s,{tipo:'persecucion'}).id;
  let t=structuredClone(s);delete t.mapasDormidos[id].persecucion;assert.ok(M.verificar(t).includes(`persecución sin su campo: ${id}`));
  t=structuredClone(s);t.persecucion=null;assert.ok(M.verificar(t).includes('un combate lleva datos de persecución: m1'));
  t=structuredClone(s);t.mapasTacticos[1].tipo='cosa';assert.ok(M.verificar(t).includes(`tipo de mapa no válido: ${id}`));
});

/* ---------- el mapa propio de cada mapa táctico (tanda M): `mapa` y la casilla `pos` de cada criatura ---------- */
const conMapa=(extra={},creatures=[cr('a',10),cr('b',9),cr('c',8)])=>{const s=M.norm(antiguo(creatures));assert.equal(M.ponerMapa(s,'m1',extra).ok,true);return s;};

test('mapa: un combate sin mapa propio no lleva `mapa` ni `pos` y su forma guardada es la de siempre',()=>{
  const s=M.norm(antiguo([cr('a',10)]));
  assert.ok(!('mapa' in s)&&!('pos' in s.creatures[0]));
  assert.ok(!Object.keys(M.vacio()).includes('mapa')&&!Object.keys(M.vacio('persecucion')).includes('mapa'),'un mapa vacío no trae el campo hasta que se le pone uno');
  assert.ok(M.OPCIONALES.includes('mapa')&&!M.CAMPOS.includes('mapa'));
  assert.deepEqual(M.sinColocar(s,'m1'),[]);assert.equal(M.colocar(s,'m1','a',1,1).ok,false);assert.equal(M.autoColocar(s,'m1').ok,false);
  assert.deepEqual(M.verificar(s),[]);
  // datos viejos con basura: sin mapa, una `pos` suelta se quita
  const v=antiguo([cr('a',10,{pos:{x:3,y:4}})]);M.norm(v);assert.ok(!('pos' in v.creatures[0]));
  // un `mapa` que no es un objeto se descarta
  for(const raro of [null,5,'x',[],true]){const t=antiguo([cr('a',10)],{mapa:raro});M.norm(t);assert.ok(!('mapa' in t),JSON.stringify(raro));}
});

test('normMapa: valores por defecto, límites, nid sobre url y píxeles de la imagen',()=>{
  const d=M.normMapa({});
  assert.deepEqual(d,{v:1,nid:null,url:null,w:0,h:0,casilla:70,offx:0,offy:0,cuad:true,cols:30,filas:20,salidas:[]});
  assert.equal(M.normMapa(null),null);assert.equal(M.normMapa([]),null);assert.equal(M.normMapa('x'),null);
  const q=M.normMapa({nid:'abc_1-2',url:'https://x.y/z.png',casilla:9999,cuad:false,cols:999,filas:0});
  assert.equal(q.nid,'abc_1-2');assert.equal(q.url,null,'el nid manda sobre el enlace');assert.equal(q.casilla,400);assert.equal(q.cuad,false);assert.equal(q.cols,200);assert.equal(q.filas,1);
  assert.equal(M.normMapa({casilla:2}).casilla,8);assert.equal(M.normMapa({casilla:'x'}).casilla,70);
  for(const malo of ['http://x.y/z.png','javascript:alert(1)','https://x y','https://a','ftp://x.y/a'])assert.equal(M.normMapa({url:malo}).url,null,malo);
  assert.equal(M.normMapa({nid:'a b'}).nid,null);assert.equal(M.normMapa({nid:'x'.repeat(81)}).nid,null);
  assert.equal(M.normMapa({url:'https://x.y/z.png'}).url,'https://x.y/z.png');
  // los píxeles van de dos en dos y con tope; con imagen, las casillas salen de ellos
  assert.deepEqual([M.normMapa({w:500}).w,M.normMapa({w:500}).h],[0,0]);
  const i=M.normMapa({w:1400,h:700,casilla:70,offx:35,offy:0,cols:3,filas:3});
  assert.deepEqual([i.w,i.h,i.cols,i.filas],[1400,700,19,10],'con imagen mandan los píxeles, no cols y filas');
  assert.equal(M.normMapa({w:99999,h:99999}).w,8192);
  assert.equal(M.normMapa({w:20,h:20,casilla:70}).cols,1,'al menos una casilla');
});

test('normMapa: el desplazamiento se queda dentro de una casilla, es idempotente y sobrevive a JSON',()=>{
  const m=M.normMapa({w:1400,h:700,casilla:70,offx:-5,offy:150.26});
  assert.deepEqual([m.offx,m.offy],[65,10.26]);
  assert.equal(M.normMapa({casilla:70,offx:70}).offx,0);assert.equal(M.normMapa({casilla:70,offx:'x'}).offx,0);
  const dos=M.normMapa(m);assert.deepEqual(dos,m);
  assert.deepEqual(M.normMapa(JSON.parse(JSON.stringify(m))),m);
  assert.deepEqual(M.origen(M.normMapa({casilla:70,offx:30,offy:20})),{x:0,y:0},'sin imagen el tablero empieza en la esquina');
  assert.deepEqual(M.origen(m),{x:65,y:10.26});
  assert.deepEqual([M.anchoPx(M.normMapa({cols:4,filas:3,casilla:50})),M.altoPx(M.normMapa({cols:4,filas:3,casilla:50}))],[200,150]);
  assert.deepEqual([M.anchoPx(m),M.altoPx(m)],[1400,700]);
  assert.deepEqual(M.celdaEn(m,65+70*3+1,10.26+70*2+69),{x:3,y:2});assert.deepEqual(M.celdaEn(m,0,0),{x:-1,y:-1});
  assert.deepEqual([m.cols,m.filas],[19,9]);assert.deepEqual(M.limitar(m,-4,99),{x:0,y:8});assert.deepEqual(M.limitar(m,30,30,2),{x:17,y:7},'la huella grande cabe entera');
});

test('ponerMapa y quitarMapa: fusionan, cambiar de imagen borra los píxeles y recortan las casillas',()=>{
  const s=conMapa({nid:'img1',w:700,h:700,casilla:70});M.colocar(s,'m1','a',9,9);
  assert.deepEqual([s.mapa.nid,s.mapa.cols,s.mapa.filas],['img1',10,10]);
  assert.deepEqual(s.creatures[0].pos,{x:9,y:9});
  M.ponerMapa(s,'m1',{casilla:140});assert.deepEqual([s.mapa.cols,s.mapa.filas,s.mapa.nid,s.mapa.w],[5,5,'img1',700]);
  assert.deepEqual(s.creatures[0].pos,{x:4,y:4},'la casilla se recorta al tablero nuevo');
  M.ponerMapa(s,'m1',{url:'https://x.y/z.png'});assert.deepEqual([s.mapa.nid,s.mapa.url,s.mapa.w,s.mapa.h],[null,'https://x.y/z.png',0,0],'otra imagen: sin píxeles hasta medirla');
  M.ponerMapa(s,'m1',{nid:'img2',w:1000,h:500});assert.deepEqual([s.mapa.nid,s.mapa.url,s.mapa.w,s.mapa.h],['img2',null,1000,500]);
  M.ponerMapa(s,'m1',{nid:'img2'});assert.equal(s.mapa.w,1000,'la misma imagen conserva sus píxeles');
  M.ponerMapa(s,'m1',{nid:null,url:null,w:0,h:0});assert.deepEqual([s.mapa.nid,s.mapa.url,s.mapa.w],[null,null,0]);assert.ok(s.mapa.cols>=1);
  assert.equal(M.ponerMapa(s,'nada',{}).ok,false);assert.equal(M.ponerMapa(s,'m1',null).ok,false);
  assert.deepEqual(M.quitarMapa(s,'m1'),{ok:true});assert.ok(!('mapa' in s));assert.ok(s.creatures.every(c=>!('pos' in c)),'sin mapa, sin casillas');
  assert.equal(M.quitarMapa(s,'nada').ok,false);assert.deepEqual(M.verificar(s),[]);
  // en un mapa dormido
  const id=M.crear(s,{}).id;assert.equal(M.ponerMapa(s,id,{cols:5,filas:4}).ok,true);assert.deepEqual([s.mapasDormidos[id].mapa.cols,s.mapasDormidos[id].mapa.filas],[5,4]);assert.ok(!('mapa' in s));
});

test('colocar, quitarPos, sinColocar y autoColocar: casillas enteras dentro del tablero y huellas grandes',()=>{
  const s=conMapa({cols:6,filas:4},[cr('a',10),cr('b',9),cr('g',8),cr('d',7)]);
  assert.deepEqual(M.sinColocar(s,'m1'),['a','b','g','d'],'en el orden de la lista');
  assert.deepEqual(M.colocar(s,'m1','a',2,1),{ok:true,pos:{x:2,y:1}});
  assert.deepEqual(M.colocar(s,'m1','b',99,-3).pos,{x:5,y:0});
  assert.deepEqual(M.colocar(s,'m1','g',5,3,2).pos,{x:4,y:2},'una criatura Grande necesita sus 2×2 casillas dentro');
  assert.deepEqual(M.sinColocar(s,'m1'),['d']);
  assert.equal(M.colocar(s,'m1','nadie',0,0).ok,false);assert.equal(M.colocar(s,'nada','a',0,0).ok,false);
  const lib=conMapa({cols:3,filas:2},[cr('a',10),cr('b',9),cr('c',8),cr('d',7),cr('e',6),cr('f',5),cr('g',4)]);
  const r=M.autoColocar(lib,'m1');
  assert.deepEqual(r.colocadas,['a','b','c','d','e','f']);assert.deepEqual(r.sinSitio,['g'],'sin sitio libre se queda sin casilla');
  assert.deepEqual(lib.creatures.slice(0,4).map(c=>c.pos),[{x:0,y:0},{x:1,y:0},{x:2,y:0},{x:0,y:1}]);
  // huellas: la grande ocupa 2×2 y las demás esquivan sus casillas; las ya colocadas no se tocan; `solo` limita a quiénes
  const t=conMapa({cols:4,filas:2},[cr('o',10),cr('a',9),cr('b',8)]);
  M.colocar(t,'m1','a',0,0);
  const g=M.autoColocar(t,'m1',c=>c.id==='o'?2:1,['o']);
  assert.deepEqual(g,{ok:true,colocadas:['o'],sinSitio:[]});assert.deepEqual(t.creatures[0].pos,{x:1,y:0});assert.deepEqual(M.sinColocar(t,'m1'),['b']);
  assert.deepEqual(t.creatures[1].pos,{x:0,y:0});
  assert.deepEqual(M.quitarPos(t,'m1',['o']).quitadas,['o']);assert.ok(!('pos' in t.creatures[0])&&'pos' in t.creatures[1]);
  assert.deepEqual(M.quitarPos(t,'m1').quitadas,['a']);assert.deepEqual(M.verificar(t),[]);
});

test('norm: la casilla de cada criatura se recorta al tablero, se quita si no vale y la huella no estorba',()=>{
  const s=M.norm(antiguo([cr('a',10,{pos:{x:99,y:2.9}}),cr('b',9,{pos:{x:'x',y:1}}),cr('c',8,{pos:null}),cr('d',7,{pos:{x:-4,y:-4}}),cr('e',6)],{mapa:{cols:5,filas:5}}));
  const por=Object.fromEntries(s.creatures.map(c=>[c.id,c.pos]));
  assert.deepEqual(por,{a:{x:4,y:2},b:undefined,c:undefined,d:{x:0,y:0},e:undefined});
  assert.deepEqual(M.norm(structuredClone(s)),s,'norm es idempotente con mapa y casillas');
  // verificar denuncia lo que norm arreglaría
  const t=structuredClone(s);t.creatures[0].pos={x:7,y:0};assert.ok(M.verificar(t).includes('casilla fuera del tablero: a'));
  const u=structuredClone(s);delete u.mapa;assert.ok(M.verificar(u).includes('criatura con casilla en un mapa sin mapa propio: a'));
  const v=structuredClone(s);v.mapa=5;assert.ok(M.verificar(v).includes('mapa propio no válido: m1'));
});

test('mapa y casillas viajan con enfocar; mover y cerrar quitan la casilla de la criatura que cambia de mapa',()=>{
  const s=conMapa({cols:8,filas:8,nid:'img1',w:560,h:560},[cr('a',10),cr('b',9)]);
  M.colocar(s,'m1','a',3,3);M.colocar(s,'m1','b',4,4);
  const id=M.crear(s,{}).id;
  assert.equal(M.ponerMapa(s,id,{cols:4,filas:4}).ok,true);
  M.enfocar(s,id);
  assert.ok(s.mapa&&s.mapa.cols===4&&!s.mapasDormidos[id]);assert.deepEqual(s.mapasDormidos.m1.mapa.nid,'img1');
  assert.deepEqual(s.mapasDormidos.m1.creatures.map(c=>c.pos),[{x:3,y:3},{x:4,y:4}]);
  M.enfocar(s,'m1');assert.equal(s.mapa.nid,'img1');assert.equal(s.mapasDormidos[id].mapa.cols,4);assert.ok(M.verificar(s).length===0);
  // enfocar un mapa que no tiene mapa propio quita el campo de la raíz (no se queda el del anterior)
  const sin=M.crear(s,{}).id;M.enfocar(s,sin);assert.ok(!('mapa' in s));M.enfocar(s,'m1');assert.ok('mapa' in s);
  // mover: la casilla era de la cuadrícula del mapa de origen
  const r=M.mover(s,{desde:'m1',hasta:id,ids:['a']});assert.deepEqual(r.movidos,['a']);
  const a=s.mapasDormidos[id].creatures.find(c=>c.id==='a');assert.ok(!('pos' in a));assert.deepEqual(s.creatures[0].pos,{x:4,y:4},'la que se queda conserva la suya');
  assert.deepEqual(M.verificar(s),[]);
  // cerrar un mapa moviendo sus criaturas: llegan sin casilla
  M.colocar(s,'m1','b',1,1);M.cerrar(s,'m1',{destino:id});
  assert.ok(M.criaturas(s).every(x=>!('pos' in x.criatura)));assert.deepEqual(M.verificar(s),[]);
});

test('salidas (preparadas para la tanda D): se sanean y solo valen con destino en otro mapa que exista',()=>{
  const s=M.norm(antiguo([cr('a',10)]));const id=M.crear(s,{}).id;
  M.ponerMapa(s,'m1',{cols:10,filas:6,salidas:[
    {id:'p1',x:3,y:2,destino:id,nombre:'Puerta\u0007 norte'},{x:99,y:-4,destino:id},{destino:'m1'},{destino:'zzz'},{x:1,y:1},'basura',null,{id:'p1',x:0,y:0,destino:id}]});
  const sa=s.mapa.salidas;
  assert.equal(sa.length,3,'sin destino válido, a sí mismo o a un mapa inexistente no cuentan');
  assert.deepEqual(sa[0],{id:'p1',x:3,y:2,destino:id,nombre:'Puerta  norte'});
  assert.deepEqual([sa[1].x,sa[1].y],[9,0],'recortada al tablero');assert.ok(new Set(sa.map(x=>x.id)).size===3,'ids únicos');
  // cerrar el mapa destino: la salida deja de valer en cuanto se normaliza
  M.cerrar(s,id);M.norm(s);assert.deepEqual(s.mapa.salidas,[]);
  // tope de salidas
  const t=M.norm(antiguo([]));const o=M.crear(t,{}).id;
  M.ponerMapa(t,'m1',{salidas:Array.from({length:60},(_,i)=>({x:i%5,y:0,destino:o}))});assert.equal(t.mapa.salidas.length,M.MAPA.salidasMax);
  assert.deepEqual([M.MAPA.pies,M.MAPA.metros],[5,1.5],'una casilla: 5 pies, 1,5 m (la de la persecución)');
});

test('un estado con mapa propio pasa por JSON sin cambios y no engorda con la imagen (solo lleva su referencia)',()=>{
  const s=conMapa({nid:'img1',w:2048,h:1365,casilla:64,cuad:true});M.colocar(s,'m1','a',2,3);
  const id=M.crear(s,{tipo:'persecucion'}).id;M.ponerMapa(s,id,{url:'https://x.y/mapa.webp'});
  const j=JSON.stringify(s);assert.ok(j.length<6000,'el combate no lleva la imagen: '+j.length);
  const t=M.norm(JSON.parse(j));assert.deepEqual(t,JSON.parse(JSON.stringify(s)));assert.deepEqual(M.verificar(t),[]);
  assert.equal(t.mapasDormidos[id].mapa.url,'https://x.y/mapa.webp');assert.ok('persecucion' in t.mapasDormidos[id],'una persecución también puede tener mapa');
});

/* ---------- tanda D: huida, reaparecer y transiciones por salidas ---------- */
test('huir: sale de la iniciativa sin contarse como muerta ni en pie, con su marca y su turno resuelto; deshacer es volver a la copia',()=>{
  const s=M.norm(antiguo([cr('a',18,{hp:3}),cr('b',12,{conds:[{key:'cegado',rounds:2}]}),cr('c',5)],{active:true,round:2}));
  s.turnIdx=1;s.expanded='b';
  assert.ok(!('huidas' in s),'un combate sin huidas no lleva el campo');
  const r=M.huir(s,{mapa:'m1',ids:['b','zz','b'],ahora:777});
  assert.deepEqual(r,{ok:true,huidos:['b'],ignorados:['zz']});
  assert.deepEqual(s.creatures.map(c=>c.id),['a','c']);assert.deepEqual(s.order,['a','c']);
  assert.equal(turnoDe(s),'c','el turno de quien huye pasa a quien ocupa su sitio');assert.equal(s.expanded,null);
  assert.equal(s.huidas.length,1);
  const h=s.huidas[0];
  assert.deepEqual([h.id,h.hp,h.init,h.conds,h.huyo],['b',10,12,[{key:'cegado',rounds:2}],{ts:777,r:2}],'conserva PG, iniciativa y estados');
  assert.equal(M.buscar(s,'b'),null,'ya no está en ninguna iniciativa');assert.equal(M.buscarHuida(s,'b'),'m1');
  assert.deepEqual(M.huidas(s).map(x=>[x.mapa,x.criatura.id]),[['m1','b']]);
  assert.deepEqual(M.verificar(s),[]);
  const una=structuredClone(s);M.norm(s);assert.deepEqual(s,una,'norm es idempotente con huidas');
  assert.deepEqual(M.norm(JSON.parse(JSON.stringify(s))),s,'sobrevive a JSON');
  // el último de la lista, con el turno: vuelve al primero
  const t=M.norm(antiguo([cr('a',18),cr('b',12)],{active:true,round:1}));t.turnIdx=1;
  M.huir(t,{mapa:'m1',ids:['b']});assert.equal(turnoDe(t),'a');
  // sin combate empezado: marca de ronda 0
  const u=M.norm(antiguo([cr('a',18)]));M.huir(u,{mapa:'m1',ids:['a'],ahora:5});assert.deepEqual(u.huidas[0].huyo,{ts:5,r:0});assert.deepEqual(u.creatures,[]);
});

test('huir: varias a la vez, un mapa dormido, una persecución no tiene huidas y no se pierde nada por el camino',()=>{
  const {s,id}=dos({activoOrigen:true,turno:'b'});
  assert.deepEqual(M.huir(s,{mapa:id,ids:['x','y']}).huidos,['x','y'],'mapa dormido');
  assert.deepEqual(s.mapasDormidos[id].creatures,[]);assert.equal(s.mapasDormidos[id].huidas.length,2);
  assert.ok(!('huidas' in s),'el mapa en foco no las tiene');
  assert.equal(M.huir(s,{mapa:'nada',ids:['a']}).ok,false);assert.equal(M.huir(s,{mapa:'m1'}).ok,false);
  const p=M.crear(s,{tipo:'persecucion'}).id;assert.deepEqual(M.huir(s,{mapa:p,ids:[]}),{ok:false,error:'una persecución no tiene huidas'});
  // viajan con enfocar, ida y vuelta
  M.enfocar(s,id);assert.equal(s.huidas.length,2);assert.ok(!('huidas' in s.mapasDormidos.m1));
  M.enfocar(s,'m1');assert.equal(s.mapasDormidos[id].huidas.length,2);assert.ok(!('huidas' in s));
  assert.deepEqual(M.verificar(s),[]);
  // resumen y criaturas siguen contando solo las que están en la iniciativa
  assert.equal(M.resumen(s).find(m=>m.id===id).n,0);assert.equal(M.criaturas(s).filter(x=>x.mapa===id).length,0);
  // cambiar un mapa con huidas a persecución no vale: perdería a esas criaturas
  assert.equal(M.cambiarTipo(s,id,'persecucion').ok,false);
});

test('reaparecer: en su combate entra por iniciativa sin quitar el turno; sin empezar, se reordena; ya no lleva la marca',()=>{
  const s=M.norm(antiguo([cr('a',18),cr('b',12),cr('c',5)],{active:true,round:3}));
  s.turnIdx=2;                                                                        // turno de c
  M.huir(s,{mapa:'m1',ids:['b']});
  assert.deepEqual(M.reaparecer(s,{desde:'m1',ids:['b','zz']}),{ok:true,reaparecidos:['b'],ignorados:['zz']});
  assert.ok(!('huidas' in s),'sin huidas, el campo desaparece');
  assert.deepEqual(s.order,['a','b','c']);assert.equal(turnoDe(s),'c');
  const b=s.creatures.find(c=>c.id==='b');assert.ok(!('huyo' in b)&&!('origen' in b)&&b.init===12&&b.hp===10);
  assert.deepEqual(M.verificar(s),[]);
  // sin iniciativa: queda pendiente al final
  M.huir(s,{mapa:'m1',ids:['a']});s.creatures.find(c=>c.id==='b').init=12;
  const a0=M.huidas(s)[0].criatura;a0.init=null;
  M.reaparecer(s,{desde:'m1',ids:['a']});assert.deepEqual(s.order,['b','c','a']);assert.equal(s.creatures.find(c=>c.id==='a').init,null);
  // combate sin empezar
  const t=M.norm(antiguo([cr('a',5),cr('b',9)]));M.huir(t,{mapa:'m1',ids:['b']});M.reaparecer(t,{desde:'m1',hasta:'m1',ids:['b']});
  assert.deepEqual(t.order,['b','a']);
  // ya estaba (o nunca huyó): nada que hacer
  assert.deepEqual(M.reaparecer(t,{desde:'m1',ids:['a']}),{ok:true,reaparecidos:[],ignorados:['a']});
  assert.equal(M.reaparecer(t,{desde:'nada',ids:['a']}).ok,false);assert.equal(M.reaparecer(t,{desde:'m1',hasta:'nada',ids:['a']}).ok,false);
});

test('reaparecer en otro mapa: marca de origen, sin casilla, por iniciativa y sin duplicarse; volver al de origen quita la marca',()=>{
  const {s,id}=dos({activoOrigen:true,turno:'b',activoDestino:true,turnoDestino:'x'});
  M.huir(s,{mapa:'m1',ids:['a']});
  const r=M.reaparecer(s,{desde:'m1',hasta:id,ids:['a'],ahora:42});
  assert.deepEqual(r.reaparecidos,['a']);assert.ok(!('huidas' in s));
  const d=s.mapasDormidos[id];assert.deepEqual(d.order,['a','x','y']);assert.equal(turnoDe(d),'x');
  assert.deepEqual(d.creatures.find(c=>c.id==='a').origen,{tipo:'mapa',id:'m1',nombre:'Combate',ts:42});
  assert.equal(M.buscar(s,'a'),id);assert.equal(M.buscarHuida(s,'a'),null);assert.deepEqual(M.verificar(s),[]);
  // vuelve a huir de allí y reaparece en el mapa de donde venía: sin marca
  M.enfocar(s,id);M.huir(s,{mapa:id,ids:['a']});
  M.reaparecer(s,{desde:id,hasta:'m1',ids:['a']});
  assert.ok(!('origen' in s.mapasDormidos.m1.creatures.find(c=>c.id==='a')));assert.deepEqual(M.verificar(s),[]);
  // una huida y la misma criatura en otro mapa no pueden coexistir: norm se queda con la primera
  const t=M.norm(antiguo([cr('a',10),cr('b',5)]));M.huir(t,{mapa:'m1',ids:['b']});
  const o=M.crear(t,{}).id;t.mapasDormidos[o].creatures.push(cr('b',1));t.mapasDormidos[o].order.push('b');
  assert.ok(M.verificar(t).some(p=>p.startsWith('criatura repetida: b')));
  M.norm(t);assert.equal(t.huidas.length,1);assert.deepEqual(t.mapasDormidos[o].creatures,[]);assert.deepEqual(M.verificar(t),[]);
  // y un personaje (fid) huido tampoco se repite entre las criaturas de otro mapa
  const u=M.norm(antiguo([cr('p',10,{fid:'f1',factionId:'pj'})]));M.huir(u,{mapa:'m1',ids:['p']});
  const q=M.crear(u,{}).id;u.mapasDormidos[q].creatures.push(cr('p2',1,{fid:'f1'}));M.norm(u);
  assert.deepEqual(u.mapasDormidos[q].creatures,[]);assert.equal(u.huidas[0].id,'p');
});

test('descartarHuidas, cerrar con huidas y norm de huidas viejas o con basura',()=>{
  const {s,id}=dos();
  M.huir(s,{mapa:id,ids:['x','y']});
  assert.deepEqual(M.descartarHuidas(s,{mapa:id,ids:['y','nada']}),{ok:true,descartados:['y']});
  assert.deepEqual(s.mapasDormidos[id].huidas.map(c=>c.id),['x']);
  assert.equal(M.descartarHuidas(s,{mapa:'nada',ids:['x']}).ok,false);
  // cerrar el mapa con destino: las huidas pasan a las del destino (con su marca de origen)
  const r=M.cerrar(s,id,{destino:'m1'});assert.deepEqual(r,{ok:true,foco:'m1',movidos:[],huyeron:['x']});
  assert.deepEqual(s.huidas.map(c=>c.id),['x']);assert.equal(s.huidas[0].origen.id,id);assert.ok(s.huidas[0].huyo);
  assert.deepEqual(M.verificar(s),[]);
  // sin destino se van con el mapa
  const {s:t,id:i2}=dos();M.huir(t,{mapa:i2,ids:['x']});assert.deepEqual(M.cerrar(t,i2),{ok:true,foco:'m1',movidos:[]});assert.ok(!('huidas' in t));
  // basura en datos viejos o a mano: sin criaturas válidas el campo se va; marca, casilla y origen se sanean; un combate sin huidas no cambia
  const v=antiguo([cr('a',10)],{huidas:[null,5,{id:'h1',name:'H',pos:{x:1,y:1},huyo:'x',origen:{tipo:'mapa',id:'m1'}},cr('a',3),{id:'h1',name:'otra'}]});
  M.norm(v);assert.deepEqual(v.huidas.map(c=>c.id),['h1'],'sin objetos que no lo son, ni repetidas con las del combate ni entre sí');
  assert.deepEqual(v.huidas[0].huyo,{ts:0,r:0});assert.ok(!('pos' in v.huidas[0])&&!('origen' in v.huidas[0]),'origen hacia el propio mapa no vale');
  assert.deepEqual(M.verificar(v),[]);const una=structuredClone(v);M.norm(v);assert.deepEqual(v,una);
  for(const raro of [null,5,'x',{},[],[null]]){const w=antiguo([cr('a',10)],{huidas:raro});M.norm(w);assert.ok(!('huidas' in w),JSON.stringify(raro));}
  // una persecución no puede llevarlas
  const p=M.norm(antiguo([]));const pid=M.crear(p,{tipo:'persecucion'}).id;p.mapasDormidos[pid].huidas=[cr('z',1)];M.norm(p);assert.ok(!('huidas' in p.mapasDormidos[pid]));
  // verificar denuncia lo que norm arreglaría
  const w=structuredClone(s);w.huidas[0].pos={x:0,y:0};delete w.huidas[0].huyo;
  assert.ok(M.verificar(w).includes('criatura huida con casilla: x')&&M.verificar(w).includes('criatura huida sin marca: x'));
  assert.ok(M.OPCIONALES.includes('huidas')&&!M.CAMPOS.includes('huidas'));
});

test('salidaPoner y salidaQuitar: nombre, casilla o zona, destino que exista; ids estables; una zona cabe en el tablero y se guarda solo si pasa de 1',()=>{
  const s=M.norm(antiguo([cr('a',10)]));const id=M.crear(s,{}).id;
  assert.deepEqual(M.salidaPoner(s,'m1',{destino:id}),{ok:false,error:'el mapa no tiene mapa'});
  M.ponerMapa(s,'m1',{cols:10,filas:6});
  assert.equal(M.salidaPoner(s,'m1',{destino:'m1'}).ok,false);assert.equal(M.salidaPoner(s,'m1',{destino:'zzz'}).ok,false);assert.equal(M.salidaPoner(s,'m1',{id:'nada',destino:id}).error,'salida inexistente');
  const a=M.salidaPoner(s,'m1',{nombre:'Puerta norte',x:3,y:0,destino:id}).salida;
  assert.deepEqual(a,{id:'s1',x:3,y:0,destino:id,nombre:'Puerta norte'},'una casilla no guarda w ni h');
  const b=M.salidaPoner(s,'m1',{nombre:'Escaleras',x:9,y:5,w:3,h:2,destino:id}).salida;
  assert.deepEqual(b,{id:'s2',x:7,y:4,w:3,h:2,destino:id,nombre:'Escaleras'},'la zona se recorta para caber');
  const c=M.salidaPoner(s,'m1',{id:'s1',x:5,nombre:'Portón'}).salida;
  assert.deepEqual(c,{id:'s1',x:5,y:0,destino:id,nombre:'Portón'},'cambia solo lo dado y conserva el id');
  assert.equal(M.salidaPoner(s,'m1',{id:'s1',destino:'zzz'}).ok,false);
  assert.deepEqual(s.mapa.salidas.map(x=>x.id),['s1','s2']);
  assert.deepEqual(M.salidaQuitar(s,'m1','s1'),{ok:true});assert.deepEqual(s.mapa.salidas.map(x=>x.id),['s2']);
  assert.equal(M.salidaQuitar(s,'m1','s1').ok,false);
  assert.equal(M.salidaPoner(s,'m1',{nombre:'Otra',destino:id}).salida.id,'s1','un id libre se reutiliza');
  assert.deepEqual(M.verificar(s),[]);assert.deepEqual(M.norm(JSON.parse(JSON.stringify(s))),s);
  // datos antiguos (salidas sin w ni h) no cambian
  const v=antiguo([cr('a',10)],{mapa:{v:1,cols:8,filas:8,salidas:[{id:'p1',x:2,y:2,destino:id,nombre:'Vieja'}]}});v.mapasTacticos=[{id:'m1',nombre:'Combate'},{id:id,nombre:'X'}];v.mapaFoco='m1';v.mapasDormidos={[id]:{}};
  M.norm(v);assert.deepEqual(v.mapa.salidas,[{id:'p1',x:2,y:2,destino:id,nombre:'Vieja'}]);
  // el tope y cerrar el mapa de destino las quita
  M.cerrar(s,id);assert.deepEqual(s.mapa.salidas,[],'sin el mapa de destino, la salida desaparece sin esperar a norm');
});

test('enSalida: las criaturas cuya huella toca la salida (casilla o zona)',()=>{
  const s=conMapa({cols:8,filas:6},[cr('a',10),cr('b',9),cr('g',8),cr('d',7)]);const id=M.crear(s,{}).id;
  const sa=M.salidaPoner(s,'m1',{nombre:'Zona',x:2,y:2,w:2,h:2,destino:id}).salida;
  M.colocar(s,'m1','a',2,2);M.colocar(s,'m1','b',3,3);M.colocar(s,'m1','g',0,1,2);M.colocar(s,'m1','d',5,5);
  assert.deepEqual(M.enSalida(s,'m1',sa.id),['a','b']);
  assert.deepEqual(M.enSalida(s,'m1',sa.id,c=>c.id==='g'?3:1),['a','b','g'],'una criatura grande que roza la zona cuenta');
  assert.deepEqual(M.enSalida(s,'m1','nada'),[]);assert.deepEqual(M.enSalida(s,'nada',sa.id),[]);
});

test('autoColocar con `cerca`: la casilla libre más próxima, las huellas grandes respetadas y sin `cerca` es lo de siempre',()=>{
  const s=conMapa({cols:6,filas:4},[cr('a',10),cr('b',9),cr('c',8)]);
  M.colocar(s,'m1','a',5,3);
  assert.deepEqual(M.autoColocar(s,'m1',null,['b'],{x:5,y:3}),{ok:true,colocadas:['b'],sinSitio:[]});
  assert.deepEqual(s.creatures[1].pos,{x:5,y:2},'la libre más cercana, no la primera del tablero; a igualdad, la primera en el orden de lectura');
  M.autoColocar(s,'m1',null,['c'],{x:5,y:3});assert.deepEqual(s.creatures[2].pos,{x:4,y:3},'la siguiente más próxima');
  const dg=conMapa({cols:5,filas:5},[cr('a',10)]);M.autoColocar(dg,'m1',null,null,{x:2,y:2});assert.deepEqual(dg.creatures[0].pos,{x:2,y:2},'la propia casilla si está libre');
  const dg2=conMapa({cols:5,filas:5},[cr('a',10),cr('b',9)]);M.colocar(dg2,'m1','a',2,2);M.autoColocar(dg2,'m1',null,null,{x:3,y:3});assert.deepEqual(dg2.creatures[1].pos,{x:3,y:3},'más cerca en diagonal que en línea');
  const t=conMapa({cols:6,filas:4},[cr('a',10)]);M.autoColocar(t,'m1');assert.deepEqual(t.creatures[0].pos,{x:0,y:0});
  const g=conMapa({cols:4,filas:4},[cr('g',10)]);M.autoColocar(g,'m1',()=>2,null,{x:3,y:3});assert.deepEqual(g.creatures[0].pos,{x:2,y:2});
});

/* dos mapas con su cuadrícula: m1 («Sala», 10×6, con la salida «Puerta» a «Pasillo» en (9,2)) y «Pasillo» (8×8, con la salida «Vuelta» a «Sala» en (0,7)) */
function conSalidas({activoOrigen=true,activoDestino=false}={}){
  const s=M.norm(antiguo([cr('a',18,{hp:4}),cr('b',12,{conds:[{key:'cegado',rounds:2}],uses:{x:1}}),cr('c',5),cr('d',3)],{active:activoOrigen,round:2}));
  M.renombrar(s,'m1','Sala');const id=M.crear(s,{nombre:'Pasillo'}).id;
  M.ponerMapa(s,'m1',{cols:10,filas:6});M.ponerMapa(s,id,{cols:8,filas:8});
  M.salidaPoner(s,'m1',{nombre:'Puerta',x:9,y:2,destino:id});M.salidaPoner(s,id,{nombre:'Vuelta',x:0,y:7,destino:'m1'});
  const d=s.mapasDormidos[id];d.creatures=[cr('x',15),cr('y',8)];d.order=['x','y'];d.active=activoDestino;
  return {s,id,salida:s.mapa.salidas[0].id};
}

test('pasar por una salida: conserva PG, estados, usos e iniciativa, marca el origen, y las coloca junto a la salida de vuelta',()=>{
  const {s,id,salida}=conSalidas({activoOrigen:true,activoDestino:true});
  s.turnIdx=s.order.indexOf('b');M.colocar(s,'m1','a',9,2);M.colocar(s,'m1','b',8,2);
  const r=M.pasar(s,{desde:'m1',salida,ids:['b','a'],ahora:9});
  assert.deepEqual([r.ok,r.hasta,r.movidos,r.ignorados,r.colocadas,r.sinSitio],[true,id,['a','b'],[],['a','b'],[]],'en el orden de iniciativa del origen, no en el que se pidió');
  assert.deepEqual(r.salida,{id:salida,x:9,y:2,destino:id,nombre:'Puerta'});
  assert.deepEqual(s.creatures.map(c=>c.id),['c','d']);assert.equal(turnoDe(s),'c','el turno de quien se va pasa a quien ocupa su sitio');
  const d=s.mapasDormidos[id],b=d.creatures.find(c=>c.id==='b');
  assert.deepEqual([b.hp,b.init,b.conds,b.uses],[10,12,[{key:'cegado',rounds:2}],{x:1}]);
  assert.deepEqual(d.creatures.find(c=>c.id==='a').origen,{tipo:'mapa',id:'m1',nombre:'Sala',ts:9});
  assert.deepEqual(d.order,['a','x','b','y'],'cada una en su puesto de iniciativa, sin cambiar el orden entre ellas');
  assert.deepEqual([d.creatures.find(c=>c.id==='a').pos,b.pos],[{x:0,y:7},{x:0,y:6}],'junto a «Vuelta» (0,7), la salida que regresa a «Sala»: la propia casilla y la libre más cercana');
  assert.ok(M.verificar(s).length===0,M.verificar(s).join('|'));
  assert.equal(M.buscar(s,'a'),id,'una criatura está en un solo mapa');
});

test('pasar: destino sin mapa propio (sin casillas), destino con la salida de vuelta ocupada, `cerca`, sin sitio, hasta un mapa cualquiera («Seguir a…»)',()=>{
  const {s,id,salida}=conSalidas();
  const sinMapa=M.norm(antiguo([cr('a',10),cr('b',9)]));M.ponerMapa(sinMapa,'m1',{cols:5,filas:5});const o=M.crear(sinMapa,{}).id;
  M.salidaPoner(sinMapa,'m1',{x:1,y:1,destino:o});M.colocar(sinMapa,'m1','a',1,1);
  const r0=M.pasar(sinMapa,{desde:'m1',salida:'s1',ids:['a']});
  assert.deepEqual([r0.ok,r0.colocadas],[true,[]]);assert.ok(!('pos' in sinMapa.mapasDormidos[o].creatures[0]),'el destino no tiene cuadrícula: sin casilla');
  // con `cerca`
  M.colocar(s,'m1','c',2,2);
  const r1=M.pasar(s,{desde:'m1',salida,ids:['c'],cerca:{x:4,y:4}});assert.deepEqual(s.mapasDormidos[id].creatures.find(c=>c.id==='c').pos,{x:4,y:4});
  // la casilla de la salida de vuelta ocupada: la siguiente libre más próxima
  const r2=M.pasar(s,{desde:'m1',salida,ids:['d']});assert.deepEqual(s.mapasDormidos[id].creatures.find(c=>c.id==='d').pos,{x:0,y:7});
  assert.deepEqual([r1.ok,r2.ok],[true,true]);
  // sin sitio libre
  const t=conSalidas().s;const idT=t.mapasTacticos[1].id;M.ponerMapa(t,idT,{cols:1,filas:1});
  const r3=M.pasar(t,{desde:'m1',salida:t.mapa.salidas[0].id,ids:['a','b']});assert.deepEqual([r3.colocadas,r3.sinSitio],[['a'],['b']]);
  assert.ok(!('pos' in t.mapasDormidos[idT].creatures.find(c=>c.id==='b')),'sin sitio, sin casilla (queda en la bandeja)');
  // «Seguir a…»: a un mapa que no es el de ninguna salida, junto a otra criatura
  const u=conSalidas().s;const idU=u.mapasTacticos[1].id;M.colocar(u,idU,'x',4,4);
  const r4=M.pasar(u,{desde:'m1',hasta:idU,ids:['a'],cerca:u.mapasDormidos[idU].creatures[0].pos});
  assert.deepEqual([r4.ok,r4.salida,r4.hasta],[true,null,idU]);assert.deepEqual(u.mapasDormidos[idU].creatures.find(c=>c.id==='a').pos,{x:4,y:3},'a un paso de a quien sigue');
});

test('pasar: errores (mapa, salida o destino que no valen) no cambian nada; destino que ya no existe; criaturas que no están',()=>{
  const {s,id,salida}=conSalidas();const copia=JSON.stringify(s);
  assert.equal(M.pasar(s,{desde:'nada',salida,ids:['a']}).ok,false);
  assert.deepEqual(M.pasar(s,{desde:'m1',salida:'zz',ids:['a']}),{ok:false,error:'salida inexistente'});
  assert.deepEqual(M.pasar(s,{desde:'m1',hasta:'m1',ids:['a']}),{ok:false,error:'destino no válido'});
  assert.deepEqual(M.pasar(s,{desde:'m1',hasta:'nada',ids:['a']}),{ok:false,error:'destino no válido'});
  assert.equal(M.pasar(s,{desde:'m1',salida}).ok,false);
  assert.equal(JSON.stringify(s),copia);
  const r=M.pasar(s,{desde:'m1',salida,ids:['nadie','a','a']});assert.deepEqual([r.movidos,r.ignorados],[['a'],['nadie']]);
  assert.deepEqual(M.pasar(s,{desde:'m1',salida,ids:['nadie']}).movidos,[]);
  // un mapa sin mapa propio no tiene salidas
  assert.deepEqual(M.pasar(s,{desde:id,salida:'s1',ids:['x']}).ok,true,'«Pasillo» sí tiene «Vuelta» (s1)');
  const sin=M.norm(antiguo([cr('a',1)]));M.crear(sin,{});assert.deepEqual(M.pasar(sin,{desde:'m1',salida:'s1',ids:['a']}),{ok:false,error:'salida inexistente'});
});

test('una criatura que huyó no pasa por una salida ni se cuenta en el mapa; un huido llevado a otro mapa y vuelto no se duplica',()=>{
  const {s,id,salida}=conSalidas();
  M.huir(s,{mapa:'m1',ids:['c']});
  assert.deepEqual(M.pasar(s,{desde:'m1',salida,ids:['c']}).movidos,[],'huida: ya no está en la iniciativa');
  M.reaparecer(s,{desde:'m1',hasta:id,ids:['c']});M.pasar(s,{desde:id,salida:s.mapasDormidos[id].mapa.salidas[0].id,ids:['c']});
  assert.equal(M.buscar(s,'c'),'m1');assert.deepEqual(M.verificar(s),[]);
  assert.equal(M.criaturas(s).filter(x=>x.criatura.id==='c').length,1);
});
