// Partida sin terminar (index.html, bloque partida-core): cuándo hay un combate en curso, la foto que se guarda en el encuentro, su saneado, el resumen y los items.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const window={};new Function('window',PAGE.match(/<script id="partida-core">([\s\S]*?)<\/script>/)[1])(window);
const P=window.Partida;

const FACS=[{id:'pj',name:'Jugadores',color:'#3d7bd9',pc:true},{id:'al',name:'Aliados',color:'#3fa266',pc:false},{id:'en',name:'Enemigos',color:'#d0453c',pc:false},{id:'cu',name:'Cultistas',color:'#963',pc:false}];
const cr=(id,extra={})=>({id,name:'C '+id,factionId:'en',init:10,initBonus:1,hp:10,maxHp:10,temp:0,ac:12,conds:[],notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0,...extra});
const ev=()=>({lista:[],hecho:{},descartado:{},retorno:{},pend:[],reloj:{acum:0,corre:false,desde:0}});
// un mapa con un combate empezado (ronda 2) de un PJ, un aliado y dos enemigos
const mapa=(extra={})=>({creatures:[cr('p1',{factionId:'pj',pcId:'x1'}),cr('a1',{factionId:'al'}),cr('e1'),cr('e2',{_init:1,_tmp:'x'})],order:['p1','a1','e1','e2'],
  active:true,turnIdx:1,round:2,total:5,log:[{r:2,msg:'Ronda 2',round:true},{r:1,msg:'golpe',round:false},{r:1,msg:'Ronda 1',round:true}],summary:null,ev:ev(),expanded:null,...extra});

test('enCurso: empezado y sin terminar; no antes de empezar, ni con resumen, ni vacío, ni tras cerrar el resumen',()=>{
  assert.equal(P.enCurso(mapa()),true);
  assert.equal(P.enCurso(mapa({active:false,log:[]})),false,'sin empezar');
  assert.equal(P.enCurso(mapa({log:[{r:0,msg:'Goblin entra',round:false}]})),false,'sin ninguna ronda en el registro');
  assert.equal(P.enCurso(mapa({summary:{rondas:2}})),false,'terminado (con resumen)');
  assert.equal(P.enCurso(mapa({active:false})),false,'terminado y con el resumen ya cerrado: el registro sigue con rondas pero no está activo');
  assert.equal(P.enCurso(mapa({creatures:[]})),false,'sin criaturas');
  for(const x of [null,undefined,{},[],'x',{creatures:'no'}])assert.equal(P.enCurso(x),false,JSON.stringify(x));
});

test('foto: copia profunda, sin campos efímeros, solo los bandos usados',()=>{
  const d=mapa(),fo=P.foto(d,FACS,{nombre:'Emboscada',ts:1234});
  assert.equal(fo.v,1);assert.equal(fo.ts,1234);assert.equal(fo.nombre,'Emboscada');
  assert.deepEqual(Object.keys(fo).sort(),['active','creatures','ev','factions','log','nombre','order','round','total','ts','turnIdx','v']);
  assert.deepEqual(fo.factions.map(f=>f.id),['pj','al','en'],'el bando «cu» no lo usa nadie');
  assert.ok(!('_init' in fo.creatures[3])&&!('_tmp' in fo.creatures[3]),'sin campos que empiezan por _');
  assert.equal(d.creatures[3]._init,1,'el mapa no se toca');
  assert.equal(fo.round,2);assert.equal(fo.turnIdx,1);assert.equal(fo.total,5);assert.equal(fo.active,true);assert.deepEqual(fo.order,['p1','a1','e1','e2']);
  // sin referencias vivas
  fo.creatures[0].hp=1;fo.creatures[0].conds.push('x');fo.log[0].msg='otro';fo.ev.reloj.acum=99;fo.factions[0].name='Otro';fo.order.push('zz');
  assert.equal(d.creatures[0].hp,10);assert.deepEqual(d.creatures[0].conds,[]);assert.equal(d.log[0].msg,'Ronda 2');assert.equal(d.ev.reloj.acum,0);assert.equal(FACS[0].name,'Jugadores');assert.equal(d.order.length,4);
  // sobrevive a JSON tal cual
  assert.deepEqual(JSON.parse(JSON.stringify(fo)),fo);
});

test('foto: el registro se queda con las últimas líneas (las primeras: log() añade arriba) y respeta el tope de tamaño',()=>{
  const log=Array.from({length:100},(_,i)=>({r:1,msg:'línea '+i,round:i===99}));
  assert.deepEqual(P.foto(mapa({log}),FACS).log.map(l=>l.msg),log.slice(0,40).map(l=>l.msg));
  assert.equal(P.foto(mapa({log}),FACS,{maxLog:5}).log.length,5);
  // registro enorme: se recorta a 10
  const largo=Array.from({length:40},(_,i)=>({r:1,msg:'x'.repeat(9000)+i,round:false}));
  const f1=P.foto(mapa({log:largo}),FACS);
  assert.equal(f1.log.length,10);assert.ok(JSON.stringify(f1).length<=P.TOPE);
  // aun así no cabe (criaturas enormes): registro vacío
  const f2=P.foto(mapa({log:largo,creatures:[cr('e1',{notes:'n'.repeat(P.TOPE)})]}),FACS);
  assert.deepEqual(f2.log,[]);assert.equal(f2.creatures.length,1);
});

test('foto: datos raros no rompen (criaturas que no son objeto, campos que faltan)',()=>{
  const fo=P.foto({creatures:[null,7,cr('e1')],log:'no'},null,{ts:5});
  assert.deepEqual(fo.creatures.map(c=>c.id),['e1']);assert.deepEqual(fo.log,[]);assert.deepEqual(fo.order,[]);assert.deepEqual(fo.factions,[]);
  assert.equal(fo.ev,null);assert.equal(fo.round,1);assert.equal(fo.turnIdx,0);assert.equal(fo.active,false);
});

test('norm: inválidos dan null; los campos con tipo equivocado vuelven a su valor vacío',()=>{
  for(const x of [null,undefined,7,'x',[],{},{v:2,creatures:[]},{v:1},{v:1,creatures:{}}])assert.equal(P.norm(x),null,JSON.stringify(x));
  const n=P.norm({v:1,ts:'nada',nombre:4,creatures:[cr('e1'),null,'x',[1]],order:'no',active:'sí',turnIdx:-3,round:0,total:'mucho',log:[{r:1,msg:'a'},null,3],ev:[],factions:[FACS[2],{id:3},null]});
  assert.deepEqual(n.creatures.map(c=>c.id),['e1']);assert.deepEqual(n.order,[]);assert.equal(n.active,false);assert.equal(n.turnIdx,0);assert.equal(n.round,1);assert.equal(n.total,0);
  assert.equal(n.ts,0);assert.equal(n.nombre,'');assert.equal(n.log.length,1);assert.equal(n.ev,null);assert.deepEqual(n.factions.map(f=>f.id),['en']);
  // una foto buena sale igual
  const fo=P.foto(mapa(),FACS,{nombre:'E',ts:9});
  assert.deepEqual(P.norm(fo),fo);
});

test('resumen: ronda, criaturas y enemigos (sin personajes ni bando de jugadores)',()=>{
  const d=mapa();d.creatures.push(cr('f1',{factionId:'en',fid:'ficha1',pcId:'y'}));
  assert.deepEqual(P.resumen(P.foto(d,FACS,{nombre:'Emboscada',ts:77})),{ronda:2,criaturas:5,enemigos:3,ts:77,nombre:'Emboscada'});
  assert.equal(P.resumen(null),null);assert.equal(P.resumen({v:1}),null);
});

test('itemsDe: solo las que no son personajes, con su bando; mismo resultado que «Guardar el actual»',()=>{
  const cs=[cr('p1',{factionId:'pj'}),cr('p2',{factionId:'al',pcId:'x'}),cr('e1',{tpl:'goblin',notes:'ojo',initBonus:2}),cr('e2',{factionId:'nada',initBonus:0,notes:undefined})];
  const it=P.itemsDe(cs,FACS);
  assert.deepEqual(it,[{tpl:'goblin',name:'C e1',fname:'Enemigos',fcolor:'#d0453c',maxHp:10,ac:12,initBonus:2,notes:'ojo'},
    {tpl:null,name:'C e2',fname:'¿?',fcolor:'#888',maxHp:10,ac:12,initBonus:0,notes:''}]);
  // el predicado de la app manda sobre el bando
  assert.deepEqual(P.itemsDe(cs,FACS,c=>c.id==='e1').map(x=>x.name),['C p1','C e2']);
  assert.deepEqual(P.itemsDe(null,null),[]);assert.deepEqual(P.itemsDe([null,3],FACS),[]);
});

test('huella y canon: no dependen del orden de las claves ni de la hora',()=>{
  const a=P.foto(mapa(),FACS,{nombre:'E',ts:1}),b=JSON.parse(JSON.stringify({...a,ts:2}));
  // como vuelve de la nube (jsonb reordena las claves)
  const reordena=x=>Array.isArray(x)?x.map(reordena):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).reverse().map(k=>[k,reordena(x[k])])):x;
  assert.equal(P.huella(a),P.huella(reordena(b)));
  b.creatures[2].hp=3;assert.notEqual(P.huella(a),P.huella(b));
  assert.equal(P.canon({b:1,a:[1,{d:2,c:undefined}]}),'{"a":[1,{"d":2}],"b":1}');
  assert.equal(P.huella(undefined),'');
});

// ---------- una persecución en marcha (mapa de tipo 'persecucion'): misma foto con tipo y persecucion, solo en ella ----------
const per=(fase='turnos',extra={})=>({v:1,fase,modo:'auto',ronda:3,turno:0,orden:['e1','p1'],participantes:[{id:'e1',nombre:'C e1',rol:'perseguidor'},{id:'p1',nombre:'C p1',rol:'presa'}],pendientes:[],registro:[],...extra});
const mapaPer=(fase,extra={})=>({creatures:[cr('p1'),cr('e1')],order:['p1','e1'],active:false,turnIdx:0,round:1,total:0,log:[{r:3,msg:'Ronda 3',round:true}],summary:null,ev:ev(),expanded:null,persecucion:per(fase),...extra});

test('enCursoPer: turnos, cuenta 0 y alcanzada cuentan; preparada, terminada, sin criaturas o con resumen no',()=>{
  for(const f of ['turnos','cuenta0','alcanzada'])assert.equal(P.enCursoPer(mapaPer(f)),true,f);
  for(const f of ['preparada','terminada'])assert.equal(P.enCursoPer(mapaPer(f)),false,f);
  assert.equal(P.enCursoPer(mapaPer('turnos',{creatures:[]})),false);
  assert.equal(P.enCursoPer(mapaPer('turnos',{summary:{tipo:'persecucion'}})),false);
  assert.equal(P.enCursoPer(mapa()),false,'un combate no es una persecución');
  for(const x of [null,undefined,{},[],'x',{creatures:[cr('a')],persecucion:'no'}])assert.equal(P.enCursoPer(x),false,JSON.stringify(x));
  assert.equal(P.enCurso(mapaPer('turnos')),false,'el mapa de una persecución no está «activo» como un combate');
});

test('foto de una persecución: lleva tipo y su estado (copia profunda); la de un combate no cambia de forma',()=>{
  const d=mapaPer('turnos'),fo=P.foto(d,FACS,{nombre:'El mercado',ts:5});
  assert.equal(fo.tipo,'persecucion');assert.deepEqual(fo.persecucion,d.persecucion);assert.notEqual(fo.persecucion,d.persecucion);
  fo.persecucion.participantes[0].nombre='Otro';assert.equal(d.persecucion.participantes[0].nombre,'C e1');
  assert.deepEqual(JSON.parse(JSON.stringify(fo)),fo);
  assert.ok(!('tipo' in P.foto(mapa(),FACS))&&!('persecucion' in P.foto(mapa(),FACS)),'un combate no lleva tipo ni persecucion');
  assert.ok(!('persecucion' in P.foto(mapaPer('terminada'),FACS)),'una persecución que no está en marcha no deja su estado en la foto');
});

test('norm y resumen de una foto de persecución: conserva tipo y estado; el resumen cuenta rondas y participantes de la persecución',()=>{
  const fo=P.foto(mapaPer('cuenta0'),FACS,{ts:9}),q=P.norm(fo);
  assert.equal(q.tipo,'persecucion');assert.equal(q.persecucion.fase,'cuenta0');
  assert.deepEqual(P.resumen(fo),{ronda:3,criaturas:2,enemigos:2,ts:9,nombre:'',tipo:'persecucion'});
  assert.equal(P.norm({...fo,persecucion:{fase:'inventada'}}).tipo,undefined,'una persecución sin fase conocida se trata como un combate');
  assert.equal(P.norm({...fo,tipo:'persecucion',persecucion:null}).persecucion,undefined);
  assert.equal(P.resumen(P.foto(mapa(),FACS)).tipo,undefined);
  const a=P.huella(P.foto(mapaPer('turnos'),FACS,{ts:1})),b=P.huella(P.foto(mapaPer('turnos'),FACS,{ts:2}));assert.equal(a,b,'la huella sigue sin contar la hora');
});

// ---------- el mapa propio del mapa táctico (tanda M): la foto lleva su referencia y las casillas, nunca la imagen ----------
test('foto: un mapa con mapa propio lo lleva (copia) y sus criaturas, con su casilla; sin mapa propio la foto no cambia',()=>{
  const m={v:1,nid:'img1',url:null,w:1400,h:700,casilla:70,offx:0,offy:0,cuad:true,cols:20,filas:10,salidas:[]};
  const d=mapa({mapa:m,creatures:[cr('p1',{factionId:'pj',pcId:'x1',pos:{x:2,y:3}}),cr('e1')]});
  const fo=P.foto(d,FACS,{ts:1});
  assert.deepEqual(fo.mapa,m);assert.notEqual(fo.mapa,m,'copia profunda');assert.deepEqual(fo.creatures[0].pos,{x:2,y:3});
  assert.ok(!('mapa' in P.foto(mapa(),FACS)),'sin mapa propio, la foto es la de siempre');
  const q=P.norm(JSON.parse(JSON.stringify(fo)));assert.deepEqual(q.mapa,m);
  for(const raro of [null,5,'x',[]])assert.ok(!('mapa' in P.norm({...fo,mapa:raro})),JSON.stringify(raro));
  assert.notEqual(P.huella(fo),P.huella(P.foto({...d,mapa:{...m,casilla:50}},FACS,{ts:1})),'cambiar el mapa cambia la huella (se vuelve a guardar)');
  assert.ok(JSON.stringify(fo).length<5000,'la imagen no va en la foto');
  // una persecución también puede llevarlo
  const per=P.foto(mapaPer('turnos',{mapa:m}),FACS);assert.equal(per.tipo,'persecucion');assert.deepEqual(per.mapa,m);
});

// ---------- las criaturas que huyeron (tanda D): van en la foto, en su campo, solo si hay alguna ----------
test('foto y norm: las huidas viajan en su campo (copia, sin efímeros, su bando cuenta); sin huidas la foto no cambia',()=>{
  const huyo={ts:5,r:2};
  const d=mapa({huidas:[cr('h1',{factionId:'cu',hp:3,huyo,_init:1,_tmp:'x'}),null,7]});
  const fo=P.foto(d,FACS,{ts:1});
  assert.equal(fo.huidas.length,1,'solo objetos');
  assert.equal(fo.huidas[0].id,'h1');assert.deepEqual(fo.huidas[0].huyo,huyo);assert.equal(fo.huidas[0].hp,3);
  assert.ok(!('_init' in fo.huidas[0])&&!('_tmp' in fo.huidas[0]),'sin campos efímeros');
  assert.notEqual(fo.huidas[0],d.huidas[0],'copia profunda');
  assert.ok(fo.factions.some(f=>f.id==='cu'),'el bando de quien huyó cuenta como usado');
  assert.ok(!('huidas' in P.foto(mapa(),FACS))&&!('huidas' in P.foto(mapa({huidas:[]}),FACS)),'sin huidas, la foto es la de siempre');
  const q=P.norm(JSON.parse(JSON.stringify(fo)));assert.equal(q.huidas.length,1);assert.deepEqual(q.huidas[0].huyo,huyo);
  for(const raro of [null,5,'x',[],[null,3]])assert.ok(!('huidas' in P.norm({...fo,huidas:raro})),JSON.stringify(raro));
  assert.notEqual(P.huella(fo),P.huella(P.foto({...d,huidas:[]},FACS,{ts:1})),'que alguien huya cambia la huella (se vuelve a guardar)');
});
