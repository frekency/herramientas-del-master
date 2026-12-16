// D4: fusión del diario por entrada (diaFusiona), sellos u y lápidas (diaSella) y la sincronización de «dia:» con el gancho fundir de
// Sincro.fusionar: dos dispositivos que escriben a la vez no pierden nada. Funciones puras del bloque del modelo de index.html.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const ini=PAGE.indexOf("const DIAKEY='camp-diarios-v1'"),fin=PAGE.indexOf('/* Lo que sigue usa la campaña cargada',ini);
const CODIGO=PAGE.slice(ini,fin);
const fold=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
let n=0;const uid=()=>'u'+(++n).toString(36).padStart(6,'0');
const Harptos={FIESTAS:[{k:'midwinter',n:'Pleno Invierno',tras:1}],bis:a=>a%4===0};
const mem=new Map(),Store={get:k=>mem.has(k)?mem.get(k):null,set:(k,v)=>{mem.set(k,v);}};
const M=new Function('Store','fold','uid','toast','T','Harptos',CODIGO+';return {DIA_MAXCAP,DIA_MAXB,DIA_MAXMAR,DIA_MAXIT,DIA_LAPIDA_MS,diaNorm,diaFusiona,diaSella};')(Store,fold,uid,()=>{},t=>t,Harptos);
const window={};new Function('window',PAGE.match(/<script id="sync-core">([\s\S]*?)<\/script>/)[1])(window);
const S=window.Sincro;

const DIA=60*864e5,AHORA=1_000_000;   // «ahora» pequeño: con marcas de tiempo de ejemplo, ninguna lápida caduca salvo en su test
const E=(id,u,x,extra)=>({id,t:'E '+id,f:'2026-11-01',fm:null,tp:'nota',tg:[],b:[{id:'b'+id,tipo:'texto',x,...(u?{u}:{})}],ses:null,k:'',...(u?{u}:{}),...(extra||{})});
const D=(cap,extra)=>M.diaNorm({mar:[],cap,...(extra||{})});
const F=(a,b,ahora)=>M.diaFusiona(a,b,ahora||AHORA);
const ids=d=>d.cap.map(e=>e.id).sort();
const texto=(d,id)=>{const e=d.cap.find(x=>x.id===id);return e&&e.b.map(b=>b.x).join('|');};

test('existe en index.html, dentro del modelo y sin DOM',()=>{
  assert.ok(ini>0&&fin>ini);assert.ok(/function diaFusiona\(/.test(CODIGO)&&/function diaSella\(/.test(CODIGO));
  assert.ok(!/\$\(|document\./.test(CODIGO));
});

test('ediciones a la vez en entradas distintas: se unen las dos',()=>{
  const base=[E('a',10,'A'),E('b',10,'B')];
  const L=D([E('a',20,'A local'),E('b',10,'B'),E('l',20,'nueva local')],{ed:20}),R=D([E('a',10,'A'),E('b',30,'B nube'),E('r',30,'nueva nube')],{ed:30});
  const {d}=F(L,R);
  assert.deepEqual(ids(d),['a','b','l','r']);
  assert.equal(texto(d,'a'),'A local');assert.equal(texto(d,'b'),'B nube');
  assert.ok(base.length);
});

test('la misma entrada: gana la más reciente, y los bloques se funden por id',()=>{
  const L=D([{...E('a',20,'uno'),b:[{id:'b1',tipo:'texto',x:'uno local',u:20},{id:'b2',tipo:'texto',x:'dos',u:5}]}]);
  const R=D([{...E('a',30,'uno'),t:'Título nuevo',b:[{id:'b1',tipo:'texto',x:'uno',u:5},{id:'b2',tipo:'texto',x:'dos nube',u:30},{id:'b3',tipo:'texto',x:'tres',u:30}]}]);
  const {d}=F(L,R),e=d.cap[0];
  assert.equal(e.t,'Título nuevo','los campos de la entrada, de la versión más reciente');
  assert.deepEqual(e.b.map(b=>b.id+'='+b.x),['b1=uno local','b2=dos nube','b3=tres'],'cada bloque, el más reciente');
  // mismo bloque con la misma marca y distinto contenido (datos sin u): se guardan los dos
  const {d:d2}=F(D([E('c',0,'mío')]),D([E('c',0,'suyo')]));
  assert.deepEqual(d2.cap[0].b.map(b=>b.x).sort(),['mío','suyo'],'sin u no se pierde ninguna versión');
  assert.ok(d2.cap[0].b.some(b=>b.id==='bc-c'));
});

test('borrado frente a edición: la lápida quita lo no editado después; lo editado después sigue',()=>{
  const ambos=[E('y',10,'y'),E('v',10,'v')];
  const L=D([],{del:[{id:'y',u:50},{id:'v',u:50}],ed:50});            // aquí se borraron las dos
  const R=D([E('y',10,'y'),E('v',60,'v editada después')],{ed:60});      // allí se editó v después del borrado
  const {d}=F(L,R);
  assert.deepEqual(ids(d),['v']);assert.equal(texto(d,'v'),'v editada después');
  assert.ok(d.del.some(x=>x.id==='y'),'la lápida viaja con el diario');
  // un bloque borrado en una entrada que sigue
  const L2=D([{...E('a',40,'x'),b:[{id:'b1',tipo:'texto',x:'queda',u:10}]}],{del:[{id:'b2',u:40}]}),R2=D([{...E('a',10,'x'),b:[{id:'b1',tipo:'texto',x:'queda',u:10},{id:'b2',tipo:'texto',x:'borrado',u:10}]}]);
  assert.deepEqual(F(L2,R2).d.cap[0].b.map(b=>b.id),['b1']);
  assert.ok(ambos.length);
});

test('las lápidas caducan a los 60 días',()=>{
  const T=1e11,L=D([],{del:[{id:'viejo',u:T-M.DIA_LAPIDA_MS-1},{id:'nuevo',u:T-1000}]}),R=D([E('viejo',5,'vuelve'),E('nuevo',5,'no vuelve')]);
  const {d}=F(L,R,T);
  assert.deepEqual(ids(d),['viejo'],'pasados 60 días, la lápida ya no borra');
  assert.deepEqual(d.del.map(x=>x.id),['nuevo']);
  assert.ok(DIA>0);
});

test('idempotente y conmutativa',()=>{
  const A=D([E('a',20,'A'),E('b',10,'B'),{...E('c',15,'c'),tg:[]}],{ed:20,desc:['s1'],del:[{id:'z',u:12}],mar:[{id:'m1',n:'Pista',c:'tinta',g:'ojo',u:3}]});
  const B=D([E('a',10,'A vieja'),E('z',5,'borrada'),E('d',30,'D'),E('c',0,'c sin u')],{ed:30,desc:['s2'],auto:false,ua:25,mar:[{id:'m2',n:'Botín',c:'laton',g:'gema',u:9}]});
  const ab=F(A,B).d,ba=F(B,A).d;
  assert.deepEqual(ab,ba,'fusionar A con B da lo mismo que B con A');
  assert.deepEqual(F(ab,ab).d,ab,'con sí misma no cambia');
  assert.deepEqual(F(ab,B).d,ab,'volver a fundir con una de las partes no cambia');
  assert.deepEqual(F(A,ab).d,ab);
  assert.deepEqual(ab.desc,['s1','s2'],'desc por unión');assert.equal(ab.auto,false,'auto sigue al último que lo cambió');
  assert.deepEqual(ab.mar.map(m=>m.id).sort(),['m1','m2']);
});

test('entradas sin u (anteriores a D4) cuentan como 0 y no se pierde nada',()=>{
  const viejo=D([{id:'p1',t:'Origen',x:'Nació en el puerto.',f:'2026-11-27',c:'Personaje'}].map(x=>x));   // modelo de páginas, sin u
  const nuevo=D([E('p2',100,'escrito ahora')]);
  const {d}=F(viejo,nuevo);
  assert.deepEqual(ids(d),['p1','p2']);assert.equal(texto(d,'p1'),'Nació en el puerto.');
  // la versión con u gana a la que no tiene
  const {d:d2}=F(D([E('a',0,'sin u')]),D([E('a',1,'con u')]));
  assert.equal(texto(d2,'a'),'con u');
});

test('marcas por id; dos con el mismo nombre se quedan en una y las entradas pasan a ella',()=>{
  const A=D([{...E('a',10,'x'),tg:['mA']}],{mar:[{id:'mA',n:'Viajes',c:'pino',g:'luna',u:10}]}),B=D([{...E('b',10,'y'),tg:['mB']}],{mar:[{id:'mB',n:'viajes',c:'lacre',g:'luna',u:20}]});
  const {d}=F(A,B);
  assert.deepEqual(d.mar.map(m=>m.id),['mA']);
  assert.ok(d.cap.every(e=>e.tg.join()==='mA'));
});

test('una sesión con dos entradas (dos dispositivos del dueño): se queda una; la otra solo si tiene algo escrito',()=>{
  const S1=(id,nota)=>({id,t:'Sesión',f:'2026-11-06',fm:null,tp:'sesion',tg:[],ses:'s1',k:'',u:10,b:[{id:'d'+id,tipo:'dm',ses:'s1',x:'Resumen'},{id:'t'+id,tipo:'texto',et:'Mis notas de la sesión',x:nota}]});
  const vacia=F(D([S1('e1','')]),D([S1('e2','')])).d;
  assert.deepEqual(vacia.cap.map(e=>e.id+':'+e.ses),['e1:s1']);
  const escrita=F(D([S1('e1','')]),D([S1('e2','lo que anoté')])).d;
  assert.deepEqual(escrita.cap.map(e=>e.id+':'+e.ses).sort(),['e1:s1','e2:null'],'lo escrito no se pierde (sin ses, para no duplicar la sesión)');
});

test('topes: si la unión se pasa, se queda lo más reciente y lo demás sale aparte',()=>{
  const A=D(Array.from({length:100},(_,i)=>E('a'+i,1000+i,'A'+i))),B=D(Array.from({length:100},(_,i)=>E('b'+i,2000+i,'B'+i)));
  const {d,fuera}=F(A,B);
  assert.equal(d.cap.length,M.DIA_MAXCAP);assert.equal(fuera.cap.length,50);
  assert.ok(fuera.cap.every(e=>e.id.startsWith('a')&&e.u<1050),'salen las 50 más antiguas');
  const mA=Array.from({length:8},(_,i)=>({id:'ma'+i,n:'A'+i,c:'vino',g:'luna',u:10+i})),mB=Array.from({length:8},(_,i)=>({id:'mb'+i,n:'B'+i,c:'vino',g:'luna',u:100+i}));
  const r=F(D([],{mar:mA}),D([],{mar:mB}));
  assert.equal(r.d.mar.length,M.DIA_MAXMAR);assert.equal(r.fuera.mar.length,4);assert.ok(r.fuera.mar.every(m=>m.id.startsWith('ma')));
  const bl=k=>Array.from({length:30},(_,i)=>({id:k+i,tipo:'texto',x:k+i,u:(k==='x'?1:500)+i}));
  const r2=F(D([{...E('e',10,''),b:bl('x')}]),D([{...E('e',10,''),b:bl('y')}]));
  assert.equal(r2.d.cap[0].b.length,M.DIA_MAXB);assert.equal(r2.fuera.b.length,20);
});

test('diaSella: marca lo editado, deja lápida de lo borrado y no toca lo demás',()=>{
  const p=D([E('a',10,'A'),E('b',10,'B'),E('c',10,'C')],{auto:true});
  const d=JSON.parse(JSON.stringify(p));
  d.cap.find(e=>e.id==='a').b[0].x='A editada';d.cap=d.cap.filter(e=>e.id!=='c');d.cap.push(E('n',0,'nueva'));d.auto=false;
  M.diaSella(p,d,500);
  const u=id=>d.cap.find(e=>e.id===id).u;
  assert.equal(u('a'),500);assert.equal(d.cap.find(e=>e.id==='a').b[0].u,500);
  assert.equal(u('b'),10,'lo que no cambió conserva su u');
  assert.equal(u('n'),500);assert.deepEqual(d.del.map(x=>x.id+':'+x.u),['c:500']);assert.equal(d.ua,500);
});

/* la sincronización: servidor con versión (como tests/sincro.test.mjs) y el gancho fundir para «dia:» */
function servidor(){const filas={};let reloj=1000;return {filas,leer:()=>Object.fromEntries(Object.entries(filas).map(([k,f])=>[k,{...f}])),
  escribir({clave,valor,borrado,base}){const f=filas[clave];if(!f){if(base!==0)return {ok:false};}else if(f.version!==base)return {ok:false};
    filas[clave]={valor:borrado?null:valor,version:(f?f.version:0)+1,actualizado:++reloj,borrado:!!borrado};return {ok:true,version:filas[clave].version};}};}
const fundir=(k,a,b)=>k.startsWith('dia:')?M.diaFusiona(a,b,AHORA).d:undefined;
function dispositivo(srv){const d={l:S.vacio(),
  editar(k,v,t){d.l=S.editar(d.l,k,v,t).l;},
  sync(t){for(let i=0;i<6;i++){const r=S.fusionar(d.l,srv.leer(),t,{fundir});d.l=r.l;if(!r.subir.length)return;let rech=false;
    for(const u of r.subir){const w=srv.escribir(u);if(w.ok)d.l=S.confirmar(d.l,{clave:u.clave,version:w.version});else rech=true;}if(!rech)return;}},
  dia:k=>d.l.items[k]&&d.l.items[k].valor};return d;}

test('sincronización: máster y jugador escriben a la vez y los dos acaban con todo, sin que mande la cuenta',()=>{
  const srv=servidor(),dm=dispositivo(srv),jug=dispositivo(srv);
  dm.editar('dia:c1',D([E('a',10,'A')],{ed:10}),1);dm.sync(2);jug.sync(3);
  assert.deepEqual(ids(jug.dia('dia:c1')),['a']);
  jug.editar('dia:c1',D([E('a',10,'A'),E('j',20,'del jugador')],{ed:20}),4);
  dm.editar('dia:c1',D([E('a',30,'A del máster'),E('m',30,'del máster')],{ed:30}),5);
  jug.sync(6);dm.sync(7);jug.sync(8);
  const a=jug.dia('dia:c1'),b=dm.dia('dia:c1'),nube=srv.filas['dia:c1'].valor;
  assert.deepEqual(ids(a),['a','j','m']);assert.deepEqual(ids(b),['a','j','m']);assert.deepEqual(ids(nube),['a','j','m']);
  assert.equal(texto(nube,'a'),'A del máster');
  // sin el gancho (y ya sin que mande la cuenta) gana el último que guarda: lo local se sube entero sobre la versión de la cuenta, sin fundir las entradas
  const r=S.fusionar({items:{'dia:x':{valor:{v:1},bv:1,mod:1,dirty:true,del:false}}},{'dia:x':{valor:{v:2},version:2,actualizado:9,borrado:false}},10);
  assert.deepEqual(r.subir.map(u=>[u.clave,u.base,u.valor]),[['dia:x',2,{v:1}]],'sin fundir, gana lo local');
  // lo fundido igual a la nube no se sube
  const igual=S.fusionar({items:{'dia:y':{valor:D([E('a',5,'A')]),bv:1,mod:1,dirty:true,del:false}}},{'dia:y':{valor:D([E('a',9,'A nueva')]),version:2,actualizado:9,borrado:false}},10,{fundir});
  assert.equal(igual.subir.length,0);assert.equal(igual.l.items['dia:y'].dirty,false);
});

/* D5: listas y compras se funden elemento a elemento (id, u y o por elemento; lápidas del en el bloque) */
const C=x=>JSON.parse(JSON.stringify(x));
const conLista=(bl,tp)=>D([{id:'e',t:'E',f:'2026-11-01',fm:null,tp:tp||'lista',tg:[],ses:null,k:'',u:1,b:[bl]}],{ed:1});
const BASE=conLista({id:'L',tipo:'lista',t:'Tareas',u:1,it:[{id:'i1',x:'uno',ok:false,o:0,u:1},{id:'i2',x:'dos',ok:false,o:1,u:1},{id:'i3',x:'tres',ok:false,o:2,u:1}]});
const edita=(base,t,f)=>{const d=C(base);f(d.cap[0].b[0]);M.diaSella(base,d,t);return M.diaNorm(d);};   // lo que hace diaSave en un dispositivo
const its=d=>d.cap[0].b[0].it.map(i=>i.id+(i.ok?'✓':'')+':'+i.x);

test('D5: dos clientes marcan elementos distintos de la misma lista: se quedan las dos marcas',()=>{
  const A=edita(BASE,100,b=>{b.it[0].ok=true;}),B=edita(BASE,200,b=>{b.it[2].ok=true;});
  assert.deepEqual(A.cap[0].b[0].it.map(i=>i.u),[100,1,1],'diaSella sella solo el elemento tocado');
  const ab=F(A,B).d;
  assert.deepEqual(its(ab),['i1✓:uno','i2:dos','i3✓:tres']);
  assert.deepEqual(ab,F(B,A).d,'conmutativa');
  assert.deepEqual(F(ab,ab).d,ab,'idempotente');assert.deepEqual(F(ab,B).d,ab);assert.deepEqual(F(A,ab).d,ab);
  assert.ok(!ab.cap[0].b.some(b=>/-c$/.test(b.id)),'sin copia de conflicto del bloque');
});

test('D5: uno añade un elemento y el otro borra otro: se añade y se borra',()=>{
  const A=edita(BASE,100,b=>{b.it.push({id:'i4',x:'cuatro',ok:false});}),B=edita(BASE,200,b=>{b.it.splice(1,1);});
  assert.equal(A.cap[0].b[0].it[3].o,3,'el nuevo va detrás del último');
  assert.deepEqual(B.cap[0].b[0].del,[{id:'i2',u:200}],'la lápida del elemento, en el bloque');
  const ab=F(A,B).d;
  assert.deepEqual(its(ab),['i1:uno','i3:tres','i4:cuatro']);
  assert.deepEqual(ab,F(B,A).d);assert.deepEqual(F(ab,A).d,ab);assert.deepEqual(F(ab,B).d,ab);
});

test('D5: editar frente a borrar el mismo elemento: gana lo más reciente',()=>{
  const borra=edita(BASE,200,b=>{b.it.splice(1,1);});
  const tarde=F(edita(BASE,300,b=>{b.it[1].x='dos editado';}),borra).d;
  assert.deepEqual(its(tarde),['i1:uno','i2:dos editado','i3:tres'],'editado después de borrarse: sigue');
  const antes=F(edita(BASE,100,b=>{b.it[1].x='dos editado';}),borra).d;
  assert.deepEqual(its(antes),['i1:uno','i3:tres'],'editado antes: lo quita la lápida');
  assert.deepEqual(antes,F(borra,edita(BASE,100,b=>{b.it[1].x='dos editado';})).d);
});

test('D5: los mismos elementos sin id (antiguos) en dos clientes reciben los mismos ids y no se duplican',()=>{
  const viejo={mar:[],cap:[{id:'e',t:'E',f:'2026-11-01',tp:'lista',tg:[],b:[{id:'L',tipo:'lista',t:'',it:[{x:'a',ok:false},{x:'b',ok:true},{x:'a',ok:false}]}]}]};
  const m1=M.diaNorm(C(viejo)),m2=M.diaNorm(C(viejo));
  assert.deepEqual(m1.cap[0].b[0].it.map(i=>i.id+'/'+i.o),['L-0/0','L-1/1','L-2/2'],'id = bloque-posición; o en orden');
  assert.deepEqual(m1,m2);assert.deepEqual(M.diaNorm(m1),m1,'normalizar otra vez no cambia nada');
  assert.deepEqual(its(F(m1,m2).d),['L-0:a','L-1✓:b','L-2:a']);
  // un id repetido en la misma lista también se arregla igual en todos
  const rep=M.diaNorm({mar:[],cap:[{id:'e',t:'E',f:'2026-11-01',tp:'lista',tg:[],b:[{id:'L',tipo:'lista',t:'',it:[{id:'x',x:'a'},{id:'x',x:'b'}]}]}]});
  assert.deepEqual(rep.cap[0].b[0].it.map(i=>i.id),['x','L-1']);
});

test('D5: compras elemento a elemento; orden por o y luego id; lápidas de elementos que caducan',()=>{
  const CB=conLista({id:'K',tipo:'compras',t:'',u:1,it:[{id:'k1',x:'cuerda',ok:false,q:1,p:100,o:0,u:1},{id:'k2',x:'antorcha',ok:false,q:5,p:1,o:1,u:1}]},'compras');
  const A=edita(CB,50,b=>{b.it[0].ok=true;}),B=edita(CB,60,b=>{b.it[1].q=9;});
  assert.deepEqual(F(A,B).d.cap[0].b[0].it.map(i=>i.id+':'+i.ok+':'+i.q),['k1:true:1','k2:false:9']);
  // dos elementos nuevos a la vez con el mismo o: los dos, ordenados por id
  const X=edita(CB,70,b=>{b.it.push({id:'kz',x:'pan',ok:false});}),Y=edita(CB,80,b=>{b.it.push({id:'ka',x:'agua',ok:false});});
  assert.deepEqual(F(X,Y).d.cap[0].b[0].it.map(i=>i.id),['k1','k2','ka','kz']);assert.deepEqual(F(X,Y).d,F(Y,X).d);
  // la lápida de un elemento caduca a los 60 días
  const T=1e11,L1=conLista({id:'L',tipo:'lista',t:'',u:5,del:[{id:'i1',u:T-M.DIA_LAPIDA_MS-1},{id:'i2',u:T-1000}],it:[]}),L2=conLista({id:'L',tipo:'lista',t:'',u:5,it:[{id:'i1',x:'uno',o:0,u:5},{id:'i2',x:'dos',o:1,u:5}]});
  const r=M.diaFusiona(L1,L2,T).d.cap[0].b[0];
  assert.deepEqual(r.it.map(i=>i.id),['i1']);assert.deepEqual(r.del.map(x=>x.id),['i2']);
});

test('D5: tope de elementos por bloque: si la unión se pasa, se quedan los más recientes y el resto sale aparte',()=>{
  const mk=(k,u0)=>conLista({id:'L',tipo:'lista',t:'',u:u0,it:Array.from({length:150},(_,i)=>({id:k+String(i).padStart(3,'0'),x:k+i,o:i,u:u0+i}))});
  const {d,fuera}=F(mk('a',100),mk('b',1000));
  assert.equal(d.cap[0].b[0].it.length,M.DIA_MAXIT);assert.equal(fuera.it.length,100);
  assert.ok(fuera.it.every(i=>i.id.startsWith('a')&&i.u<200&&i.b==='L'),'salen los 100 más antiguos, con su bloque');
});
