// Modelo del diario del personaje (D1): migración del modelo de páginas {t,x,f,c,k} al de entradas con bloques y marcas, sin perder texto
// e idempotente; topes (150 entradas, 40 bloques, 20.000 caracteres, 12 marcas); la guarda de tamaño de diaSave (1.500.000 caracteres: no
// guarda, avisa y conserva lo último guardado) y diaSemilla (rellena desde la hoja sin pisar lo escrito).
// D3: las entradas de sesión automáticas (diaSesFuente, diaSesJugadas, diaAutoCrea, diaSnapRefresca…), con una campaña falsa.
// Se ejecuta el bloque del modelo de index.html (de «const DIAKEY=» hasta «Lo que sigue usa la campaña cargada») con un Store en memoria.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const ini=PAGE.indexOf("const DIAKEY='camp-diarios-v1'"),fin=PAGE.indexOf('/* Lo que sigue usa la campaña cargada',ini);
const CODIGO=PAGE.slice(ini,fin);
function modelo(guardado){
  const mem=new Map(),avisos=[];if(guardado!==undefined)mem.set('camp-diarios-v1',typeof guardado==='string'?guardado:JSON.stringify(guardado));
  const Store={get:k=>mem.has(k)?mem.get(k):null,set:(k,v)=>{mem.set(k,v);}};
  const fold=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
  let n=0;const uid=()=>'u'+(++n).toString(36).padStart(6,'0');
  const Harptos={FIESTAS:[{k:'midwinter',n:'Pleno Invierno',tras:1},{k:'shieldmeet',n:'Escudo-encuentro',tras:7,bisiesto:true}],bis:a=>a%4===0};
  const api=new Function('Store','fold','uid','toast','T','Harptos',CODIGO+';return {DIA_MAXCAP,DIA_MAXB,DIA_MAXX,DIA_MAXMAR,DIA_MAXJSON,diaNorm,diaLoad,diaSave,diaGet,diaPon,diaSemilla,diaSesFuente,diaSesJugadas,diaSesNum,diaSesNuevas,diaSesEntrada,diaAutoCrea,diaSnapRefresca};')(Store,fold,uid,t=>avisos.push(t),t=>t,Harptos);
  return {...api,mem,avisos,leido:()=>JSON.parse(mem.get('camp-diarios-v1')||'{}')};
}
const VIEJO={cap:[{id:'d1',t:'Origen',x:'Nació en el puerto.',f:'2026-11-27',c:'Personaje',k:'trasfondo'},{id:'d2',t:'Llegada',x:'Llegamos a Phandalin.\nHabía goblins.',f:'2026-10-01',c:'Aventura'},
  {id:'d3',t:'Ideas',x:'Comprar cuerda.',f:'2026-10-02',c:'Notas'},{id:'d4',t:'Rumor',x:'Luces en el molino.',f:'2026-10-05',c:'Rumores'},{id:'d5',t:'Sin categoría',x:'Algo.',f:''}],sem:1};

test('el modelo existe en index.html y no depende de nada de la vista',()=>{
  assert.ok(ini>0&&fin>ini,'no se encuentra el bloque del modelo del diario');
  assert.ok(!/\$\(|document\./.test(CODIGO),'el modelo no toca el DOM');
});

test('migración {t,x,f,c,k}: cada página pasa a entrada con un bloque de texto, sin perder texto',()=>{
  const M=modelo(),d=M.diaNorm(VIEJO);
  assert.equal(d.v,2);assert.equal(d.cap.length,5);
  const por=id=>d.cap.find(e=>e.id===id),marca=n=>d.mar.find(m=>m.n===n);
  for(const p of VIEJO.cap){const e=por(p.id);assert.ok(e,'falta la entrada '+p.id);assert.equal(e.t,p.t);assert.equal(e.f,p.f);
    assert.equal(e.b.length,1);assert.equal(e.b[0].tipo,'texto');assert.equal(e.b[0].x,p.x,'el texto de «'+p.t+'» llega entero');}
  assert.equal(por('d1').tp,'personaje','Personaje → entrada de personaje');assert.equal(por('d1').k,'trasfondo','conserva la clave de la semilla');assert.equal(por('d1').b[0].k,'trasfondo');
  assert.deepEqual(por('d1').tg,[],'Personaje no lleva marca');
  assert.equal(por('d3').tp,'nota');assert.deepEqual(por('d3').tg,[],'Notas → nota sin marca');
  assert.ok(marca('Aventura'),'Aventura pasa a marca');assert.deepEqual(por('d2').tg,[marca('Aventura').id]);assert.equal(marca('Aventura').g,'espada');
  assert.ok(marca('Rumores'),'una categoría propia pasa a marca con su nombre');assert.deepEqual(por('d4').tg,[marca('Rumores').id]);
  assert.deepEqual(por('d5').tg,[marca('Aventura').id],'sin categoría, como en el modelo antiguo: Aventura');
  for(const n of ['Importante','Pista','Misterio','PNJ','Botín','Compras','Pendiente'])assert.ok(marca(n),'marca de serie «'+n+'»');
  assert.equal(d.sem,1);assert.equal(d.auto,true);
});

test('la migración es idempotente: normalizar dos veces no cambia nada',()=>{
  const M=modelo(),a=M.diaNorm(VIEJO),b=M.diaNorm(JSON.parse(JSON.stringify(a))),c=M.diaNorm(JSON.parse(JSON.stringify(b)));
  assert.deepEqual(b,a);assert.deepEqual(c,a);
  // y a través del almacenamiento: guardar, volver a leer y guardar otra vez deja lo mismo
  const S=modelo({c1:VIEJO});const d1=S.diaGet('c1');S.diaSave();const otra=modelo(S.mem.get('camp-diarios-v1'));
  assert.deepEqual(otra.diaGet('c1'),d1);
});

test('categorías propias: hasta 12 marcas; las que no caben dejan la entrada sin marca y el texto intacto',()=>{
  const cap=Array.from({length:10},(_,i)=>({id:'p'+i,t:'Pág '+i,x:'Texto '+i,f:'2026-01-0'+(i%9+1),c:'Cat'+i}));
  const M=modelo(),d=M.diaNorm({cap});
  assert.equal(d.mar.length,M.DIA_MAXMAR,'nunca más de 12 marcas');
  const sin=d.cap.filter(e=>!e.tg.length);
  assert.equal(sin.length,10-(12-7),'las categorías que no caben quedan sin marca');
  assert.ok(d.cap.every((e,i)=>e.b[0].x==='Texto '+i),'ningún texto se pierde');
  // un diario nuevo con marcas propias no recibe las de serie; con «mar» vacío tampoco
  assert.deepEqual(M.diaNorm({mar:[]}).mar,[]);
  assert.equal(M.diaNorm({mar:Array.from({length:20},(_,i)=>({id:'m'+i,n:'M'+i,c:'vino',g:'luna'}))}).mar.length,12);
  // nombres repetidos (sin tildes ni mayúsculas) no duplican marca
  assert.equal(M.diaNorm({mar:[{id:'a',n:'Botín',c:'laton',g:'gema'},{id:'b',n:'botin',c:'vino',g:'luna'}]}).mar.length,1);
});

test('topes: 150 entradas, 40 bloques, 20.000 caracteres por texto; colores, glifos y tipos desconocidos se corrigen',()=>{
  const M=modelo();
  const largo='x'.repeat(30000);
  const d=M.diaNorm({mar:[{id:'m1',n:'Mía',c:'fucsia',g:'dragón'}],cap:[...Array.from({length:200},(_,i)=>({id:'e'+i,t:'E'+i,f:'2026-01-01',tp:'raro',tg:['m1','inexistente'],b:[{id:'b1',tipo:'texto',x:largo}]})),
    ]});
  assert.equal(d.cap.length,M.DIA_MAXCAP);
  assert.equal(d.cap[0].b[0].x.length,M.DIA_MAXX);
  assert.equal(d.cap[0].tp,'nota');assert.deepEqual(d.cap[0].tg,['m1'],'las marcas que no existen se quitan de la entrada');
  assert.equal(d.mar[0].c,'vino');assert.equal(d.mar[0].g,'estrella');
  const e=M.diaNorm({mar:[],cap:[{id:'e',t:'Muchos',b:Array.from({length:60},(_,i)=>({id:'b'+i,tipo:i%3?'lista':'texto',x:'a',it:[{id:'i',x:'cosa',ok:1}]}))}]}).cap[0];
  assert.equal(e.b.length,M.DIA_MAXB);
  assert.equal(e.b[1].tipo,'lista');assert.equal(e.b[1].it[0].ok,true);
  // compras: cantidad y precio numéricos y sin negativos
  const c=M.diaNorm({mar:[],cap:[{id:'c',t:'Compras',b:[{id:'b',tipo:'compras',it:[{id:'i',x:'Cuerda',q:'3',p:-5}]}]}]}).cap[0].b[0].it[0];
  assert.equal(c.q,3);assert.equal(c.p,0);
  // fecha del mundo: mes (solo la forma, 1-60: qué meses hay lo dice el calendario de la campaña) o fiesta conocida; si no, sin fecha
  const fm=x=>M.diaNorm({mar:[],cap:[{id:'f',t:'F',fm:x,b:[]}]}).cap[0].fm;
  assert.deepEqual(fm({d:12,m:3,a:1491}),{d:12,m:3,a:1491});assert.deepEqual(fm({m:'midwinter',a:1492}),{d:1,m:'midwinter',a:1492});
  assert.deepEqual(fm({d:31,m:12,a:2026}),{d:31,m:12,a:2026});   // un día 31 de otro calendario (gregoriano) no se recorta a 30
  assert.equal(fm({d:1,m:61,a:1491}),null);assert.equal(fm({m:'inventada',a:1}),null);
  // el bloque del máster se conserva tal cual (solo lectura)
  const dm=M.diaNorm({mar:[],cap:[{id:'s',t:'S',tp:'sesion',ses:'s1',b:[{id:'b',tipo:'dm',ses:'s1',n:2,nombre:'La cueva',fecha:'2026-11-20',x:'Resumen',esc:[{t:'Emboscada',r:'Goblins'}]}]}]}).cap[0];
  assert.equal(dm.tp,'sesion');assert.equal(dm.b[0].tipo,'dm');assert.equal(dm.b[0].n,2);assert.equal(dm.b[0].esc[0].t,'Emboscada');
});

test('guarda de tamaño: un diario de más de 1.500.000 caracteres no se guarda, se avisa y queda lo último guardado',()=>{
  const M=modelo({c1:VIEJO,c2:{cap:[{id:'x',t:'Otro',x:'Del otro personaje',f:'2026-01-01',c:'Notas'}]}});
  const d=M.diaGet('c1');
  // 150 entradas con 40 bloques de 20.000 caracteres: muy por encima del límite
  d.cap=Array.from({length:150},(_,i)=>({id:'g'+i,t:'G',f:'2026-01-01',tp:'nota',tg:[],b:Array.from({length:3},(_,j)=>({id:'b'+j,tipo:'texto',x:'y'.repeat(20000)}))}));
  const ok=M.diaPon('c1',d);
  assert.equal(ok,false,'diaPon avisa de que no ha guardado');
  assert.equal(M.avisos.length,1);assert.match(M.avisos[0],/demasiado grande/);
  const L=M.leido();
  assert.equal(L.c1.cap.length,5,'en el almacenamiento queda la última versión que sí cabía');
  assert.equal(L.c2.cap[0].b[0].x,'Del otro personaje','los demás diarios se guardan igual');
  assert.ok(M.mem.get('camp-diarios-v1').length<M.DIA_MAXJSON);
  // vuelve a caber: se guarda sin aviso
  const d2=M.diaGet('c1');d2.cap=d2.cap.slice(0,2);assert.equal(M.diaPon('c1',d2),true);assert.equal(M.leido().c1.cap.length,2);assert.equal(M.avisos.length,1);
});

test('diaSemilla rellena desde la hoja en una entrada «Quién es…», sin pisar ni duplicar',()=>{
  const f={id:'c1',nombre:'Lyra Velamar',trasfondo:'Sabia',notas:'',pers:{lugar:'Aguas Profundas',aspecto:'Alta',ideales:'Saber',personalidad:'',vinculos:'',defectos:'',historia:'Huérfana'}};
  const M=modelo();
  assert.equal(M.diaSemilla(f),5,'trasfondo, lugar, aspecto, ideales e historia');
  let d=M.diaGet('c1');const e=d.cap.find(x=>x.k==='hoja');
  assert.ok(e&&e.tp==='personaje'&&e.t==='Quién es Lyra Velamar');
  assert.deepEqual(e.b.map(b=>b.et),['Trasfondo','Lugar de origen','Aspecto','Ideales','Historia']);
  assert.equal(d.sem,1);
  // lo escrito no se pisa y lo que ya está no se repite
  e.b[0].x='Lo cambié yo';M.diaPon('c1',d);
  assert.equal(M.diaSemilla(f),0);d=M.diaGet('c1');
  assert.equal(d.cap.find(x=>x.k==='hoja').b[0].x,'Lo cambié yo');assert.equal(d.cap.length,1);
  // una sección nueva en la hoja se añade a la misma entrada
  f.pers.vinculos='Su maestro';assert.equal(M.diaSemilla(f),1);d=M.diaGet('c1');
  assert.equal(d.cap.length,1);assert.ok(d.cap[0].b.some(b=>b.et==='Vínculos'&&b.x==='Su maestro'));
  // las páginas sueltas del modelo antiguo cuentan como ya puestas (por clave o por título), y las marcas no se pierden
  const V=modelo({c1:VIEJO}),antes=V.diaGet('c1').mar.length;
  V.diaSemilla({id:'c1',nombre:'Lyra',trasfondo:'Sabia',notas:'',pers:{lugar:'',aspecto:'',ideales:'',personalidad:'',vinculos:'',defectos:'',historia:''}});
  const dv=V.diaGet('c1');
  assert.ok(!dv.cap.some(x=>x.k==='hoja'),'el trasfondo ya estaba (página «Origen» con clave trasfondo): no crea otra entrada');
  assert.equal(dv.mar.length,antes,'rellenar no toca las marcas');
});

/* D3: una campaña falsa. pubFalso imita a scPub para las sesiones (solo jugadas; solo «publico» y escenas con pub) */
const pubFalso=i=>{if(i.visibilidad!=='dm'||i.tipo!=='sesion')return null;const c=i.campos,pu=String(c.publico||'').trim();if(c.estado!=='jugada')return null;
  const es=(c.escenas||[]).filter(e=>e.pub&&e.t).map(e=>({t:e.t,tipo:e.tipo||'',r:e.r||'',lugar:'',ok:!!e.ok}));if(!es.length&&!pu)return null;
  return {nombre:i.nombre,fecha:c.fecha||'',estado:c.estado,publico:pu,escenas:es};};
const SES=(id,nombre,fecha,estado,publico,escenas,extra)=>({id,tipo:'sesion',nombre,texto:'',visibilidad:'dm',campos:{fecha,estado,publico,escenas:escenas||[],...(extra||{})}});
const campana=()=>[
  SES('s2','La cueva Colmillo','2026-11-13','jugada','Rescatasteis a Sildar.',[{t:'La cueva',r:'Rescate.',pub:true},{t:'ESCENA-SECRETA',r:'El Araña Negra.',pub:false}],{resumen:'RESUMEN-PRIVADO',inicio:2}),
  SES('s1','La emboscada goblin','2026-11-06','jugada','Una emboscada goblin.',[{t:'Emboscada',r:'Cuatro goblins.',pub:true}]),
  SES('s3','Phandalin','2026-11-20','jugada','',[{t:'Oculta',r:'x',pub:false}],{resumen:'RESUMEN-PRIVADO 3'}),
  SES('s4','La mansión','2026-12-30','planeada','Plan secreto',[]),
  {id:'n1',tipo:'npc',nombre:'Sildar',texto:'',visibilidad:'dm',campos:{}}];
// lo que tiene el jugador: las copias pub_<id> que hace scPubNota
const comoJugador=L=>L.map(x=>[x.id,pubFalso(x)]).filter(x=>x[1]).map(([id,v])=>({id:'pub_'+id,tipo:'sesion',nombre:v.nombre,texto:v.publico,visibilidad:'jugadores',campos:{fecha:v.fecha,estado:v.estado,escenas:v.escenas.map(e=>({...e,pub:true}))}}));

test('D3: solo las sesiones jugadas y publicadas, numeradas por fecha; nunca el resumen privado ni escenas sin publicar',()=>{
  const M=modelo();
  for(const [L,pub,quien] of [[campana(),pubFalso,'máster'],[comoJugador(campana()),null,'jugador']]){
    const j=M.diaSesJugadas(L,pub);
    assert.deepEqual(j.map(s=>s.id+':'+s.n),['s1:1','s2:2'],quien+': s3 (sin nada publicado) y s4 (planeada) no cuentan');
    assert.equal(M.diaSesNum(L,'s2',pub),2);assert.equal(M.diaSesNum(L,'pub_s2',pub),2,'el id con pub_ también vale');
    assert.equal(M.diaSesNum(L,'s3',pub),0,'sin publicar: sin número');
    const f=M.diaSesFuente(L,'s2',pub);
    assert.equal(f.x,'Rescatasteis a Sildar.');assert.deepEqual(f.esc.map(e=>e.t),['La cueva']);
    assert.ok(!/PRIVADO|SECRETA|Araña/.test(JSON.stringify(f)),quien+': ni el resumen privado ni las escenas sin publicar');
    assert.equal(M.diaSesFuente(L,'s4',pub),null);assert.equal(M.diaSesFuente(L,'nada',pub),null);
  }
  // la hora de inicio desempata dos sesiones del mismo día (en el cliente del máster)
  const L=[SES('a','A','2026-11-06','jugada','x',[],{inicio:20}),SES('b','B','2026-11-06','jugada','y',[],{inicio:10})];
  assert.deepEqual(M.diaSesJugadas(L,pubFalso).map(s=>s.id),['b','a']);
});

test('D3: la creación automática es idempotente y nunca pisa lo escrito',()=>{
  const M=modelo(),L=campana();let d=M.diaNorm({});
  const h=M.diaAutoCrea(d,L,pubFalso);
  assert.deepEqual(h.map(x=>x.e.ses+':'+x.n),['s1:1','s2:2']);
  const e=d.cap.find(x=>x.ses==='s2');
  assert.equal(e.tp,'sesion');assert.equal(e.t,'La cueva Colmillo');assert.equal(e.f,'2026-11-13');assert.equal(e.fm,null);
  assert.deepEqual(e.b.map(b=>b.tipo),['dm','texto']);assert.equal(e.b[1].et,'Mis notas de la sesión');assert.equal(e.b[1].x,'');
  assert.equal(e.b[0].ses,'s2');assert.equal(e.b[0].x,'Rescatasteis a Sildar.');
  assert.ok(!/PRIVADO|SECRETA/.test(JSON.stringify(d)),'la copia guardada tampoco lleva nada privado');
  e.b[1].x='Mis sospechas';e.t='Mi título';
  for(let i=0;i<3;i++)assert.deepEqual(M.diaAutoCrea(d,L,pubFalso),[],'otra pasada no crea nada');
  d=M.diaNorm(JSON.parse(JSON.stringify(d)));
  assert.deepEqual(M.diaAutoCrea(d,L,pubFalso),[],'tampoco tras guardar y releer');
  assert.equal(d.cap.length,2);const e2=d.cap.find(x=>x.ses==='s2');assert.equal(e2.b[1].x,'Mis sospechas');assert.equal(e2.t,'Mi título');
  // una sesión nueva publicada sí entra
  L.push(SES('s5','Los bandidos','2026-11-27','jugada','Capas Rojas.',[]));
  assert.deepEqual(M.diaAutoCrea(d,L,pubFalso).map(x=>x.e.ses+':'+x.n),['s5:3']);
  // ses único: dos entradas con la misma sesión se quedan en una al normalizar
  const dup=M.diaNorm({mar:[],cap:[{id:'a',t:'A',tp:'sesion',ses:'s1',b:[]},{id:'b',t:'B',tp:'sesion',ses:'s1',b:[]}]});
  assert.equal(dup.cap.filter(x=>x.ses==='s1').length,1);
});

test('D3: con auto apagado no se crea nada; lo descartado no vuelve',()=>{
  const M=modelo(),L=campana();
  const d=M.diaNorm({auto:false});
  assert.equal(d.auto,false);assert.deepEqual(M.diaAutoCrea(d,L,pubFalso),[]);assert.equal(d.cap.length,0);
  assert.deepEqual(M.diaSesNuevas(d,L,pubFalso).map(s=>s.id),['s1','s2'],'quedan pendientes para el aviso');
  d.desc.push('s1');
  const r=M.diaNorm(JSON.parse(JSON.stringify(d)));
  assert.deepEqual(r.desc,['s1'],'el descarte se guarda');
  assert.deepEqual(M.diaSesNuevas(r,L,pubFalso).map(s=>s.id),['s2']);
  r.auto=true;assert.deepEqual(M.diaAutoCrea(r,L,pubFalso).map(x=>x.e.ses),['s2'],'ni con auto encendido vuelve lo descartado');
  assert.deepEqual(M.diaNorm({desc:['s1','s1','',7]}).desc,['s1','7'],'desc sin repetidos ni vacíos');
});

test('D3: la copia guardada se pone al día con lo publicado y sirve de respaldo si se retira',()=>{
  const M=modelo(),L=campana(),d=M.diaNorm({});M.diaAutoCrea(d,L,pubFalso);
  const b=()=>d.cap.find(x=>x.ses==='s2').b[0];
  assert.equal(M.diaSnapRefresca(d,L,pubFalso),false,'sin cambios no toca nada');
  L[0].campos.publico+=' Os pide escolta.';
  assert.equal(M.diaSnapRefresca(d,L,pubFalso),true);assert.match(b().x,/escolta/);assert.ok(b().ed,'marca la corrección');
  d.cap.find(x=>x.ses==='s2').b[1].x='Lo mío';
  // el máster retira lo publicado: la copia guardada se queda como estaba
  L[0].campos.publico='';L[0].campos.escenas=[];
  assert.equal(M.diaSesFuente(L,'s2',pubFalso),null);
  assert.equal(M.diaSnapRefresca(d,L,pubFalso),false);
  assert.match(b().x,/escolta/,'la versión guardada no se pierde');assert.equal(d.cap.find(x=>x.ses==='s2').b[1].x,'Lo mío');
  // y si la sesión desaparece, igual; la entrada sigue en el diario
  L.splice(0,1);M.diaSnapRefresca(d,L,pubFalso);assert.ok(d.cap.some(x=>x.ses==='s2'));assert.match(b().x,/escolta/);
});
