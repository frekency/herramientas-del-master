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
