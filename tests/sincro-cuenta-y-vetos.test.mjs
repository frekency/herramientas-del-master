// Tanda B (gana el último que guarda), revisión: registro de datos personales por cuenta (uid), rechazos por versión que no vetan (solo los permisos),
// lo que no cabe en la cuenta (rechazadas) aparte de los pendientes, y avisos distintos según el motivo. Sin navegador ni red: pruebas puras con las funciones
// extraídas del código (nada de importar los módulos de la interfaz, que evaluarían su estado) y comprobaciones por texto de lo que las une.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE,read} from './lib.mjs';

const window={};new Function('window',PAGE.match(/<script id="sync-core">([\s\S]*?)<\/script>/)[1])(window);
const S=window.Sincro;
const dp=read('js/servicios/datos-personales.js'),cc=read('js/servicios/campanas-cuentas-y-sincronizacion.js'),pj=read('js/servicios/personajes-sync.js');
const mj=read('js/servicios/marcas.js'),en=read('js/entrada.js'),inv=read('js/servicios/invitaciones-y-acceso.js');
const trozo=(t,re,n)=>{const m=re.exec(t);assert.ok(m,'no se encuentra '+n);return m[0];};

// ---- cambio de cuenta: el registro de datos personales lleva su uid
const SYNC_KEYS={bestiario:'combat-bestiary-v1',tablas:'combat-tables-v1'};
const SPLOAD=trozo(dp,/function spLoad\(\)\{[\s\S]*?\n\}\n(?=function spSave)/,'spLoad');
const SPDESC=trozo(dp,/const spMarcaDescarte=[^\n]*\nfunction spAvisoDescarte\(\)\{[\s\S]*?\n\}\n/,'spAvisoDescarte');
function cuentaDe(yo,registro,web=true,almacen={}){
  const datos=new Map([...Object.entries(almacen),...(registro?[['combat-sync-v2',JSON.stringify(registro)]]:[])]),quitadas=[];
  const Store={root:{get:k=>datos.has(k)?datos.get(k):null,remove:k=>{datos.delete(k);quitadas.push(k);}},sinAviso:f=>f()};
  const SP={l:null,base:null,uid:'',disp:null};
  const ss=new Map(),sessionStorage={setItem:(k,v)=>ss.set(k,v),getItem:k=>ss.has(k)?ss.get(k):null,removeItem:k=>ss.delete(k)},toasts=[],toast=(t)=>toasts.push(t);
  // WEB_NUBE se sigue pasando (web o http de desarrollo), pero spLoad ya no depende de él: el almacén de otra cuenta se quita en los dos casos
  const spLoad=new Function('Sincro','Store','SB_USER','WEB_NUBE','SP','SYNC_KEYS','SPKEY','sessionStorage','toast',SPDESC+SPLOAD+';return {spLoad,spAvisoDescarte};')(S,Store,yo?{id:yo}:null,web,SP,SYNC_KEYS,'combat-sync-v2',sessionStorage,toast);
  return {spLoad:spLoad.spLoad,spAvisoDescarte:spLoad.spAvisoDescarte,SP,quitadas,Store,ss,toasts};
}
const REG=uid=>({...(uid?{uid}:{}),l:{items:{bestiario:{valor:[1],bv:3,mod:5,dirty:true,del:false}}},base:true,disp:{bestiario:'web'}});

test('spLoad: el registro de la misma cuenta se hereda tal cual (versiones, ediciones pendientes y base)',()=>{
  const {spLoad,SP,quitadas}=cuentaDe('u1',REG('u1'));
  assert.equal(spLoad(),false);
  assert.equal(SP.uid,'u1');assert.equal(SP.base,true);assert.equal(SP.l.items.bestiario.dirty,true);assert.equal(SP.l.items.bestiario.bv,3);assert.deepEqual(SP.disp,{bestiario:'web'});
  assert.deepEqual(quitadas,[]);
});
test('spLoad: el registro de otra cuenta no se hereda (ni base ni dirty ni disp) y se quita lo que había en el almacén, en la web y también por http',()=>{
  const {spLoad,SP,quitadas}=cuentaDe('u2',REG('u1'));
  assert.equal(spLoad(),true,'avisa de que era de otra cuenta');
  assert.equal(SP.uid,'u2');assert.equal(SP.base,false,'baja de la cuenta como si fuera la primera vez');
  assert.deepEqual(SP.l,S.vacio());assert.deepEqual(SP.disp,{});
  assert.deepEqual(quitadas.sort(),['combat-bestiary-v1','combat-tables-v1'],'los bloques de la otra cuenta no suben a esta');
  // fuera de WEB_NUBE (http de desarrollo, file://) con cuenta ajena es el almacén de la cuenta anterior, no datos de esta: también se quita (antes se tomaba como ediciones con base 0 y se subía)
  const dev=cuentaDe('u2',REG('u1'),false);assert.equal(dev.spLoad(),true);assert.deepEqual(dev.quitadas.sort(),['combat-bestiary-v1','combat-tables-v1']);assert.equal(dev.SP.base,false);
});
test('cambio de cuenta: lo pendiente (dirty) de la anterior se descarta con UN aviso; sin pendientes, sin aviso; la misma cuenta no avisa',()=>{
  const sucio=cuentaDe('u2',REG('u1'));sucio.spLoad();
  assert.equal(sucio.ss.get('sync-descartado'),'1','el registro ajeno tenía claves dirty: se deja la marca');
  sucio.spAvisoDescarte();sucio.spAvisoDescarte();
  assert.deepEqual(sucio.toasts,['Se han descartado cambios sin guardar de la cuenta anterior.'],'un solo toast (la marca se gasta al mostrarlo)');
  const limpio=cuentaDe('u2',{uid:'u1',l:{items:{bestiario:{valor:[1],bv:3,mod:5,dirty:false,del:false}}},base:true,disp:{}});limpio.spLoad();limpio.spAvisoDescarte();
  assert.equal(limpio.ss.size,0);assert.deepEqual(limpio.toasts,[],'sin ediciones pendientes no hay nada que avisar');
  const misma=cuentaDe('u1',REG('u1'));misma.spLoad();misma.spAvisoDescarte();assert.deepEqual(misma.toasts,[]);assert.equal(misma.ss.size,0);
  // la marca sobrevive a la recarga (sessionStorage) y la deja también js/entrada.js, que carga antes que la interfaz (sin toast): lo muestra spAvisoDescarte
  assert.match(en,/if\(ajeno\)try\{if\(Object\.values\(\(prev\.l&&prev\.l\.items\)\|\|\{\}\)\.some\(v=>v&&v\.dirty\)\)sessionStorage\.setItem\('sync-descartado','1'\);\}catch\{\}/);
  assert.ok(en.indexOf("sync-descartado")>en.indexOf('if(du.error||'),'solo si la entrada sustituye de verdad el registro (tras comprobar que la cuenta respondió)');
  assert.match(dp,/spLoad\(\);spAvisoDescarte\(\);if\(!SP\.base\)return false;/);
  assert.match(dp,/recargaArr\(\);\}else spAvisoDescarte\(\);\}/,'con recarga el aviso se guarda para la carga siguiente');
});
test('spLoad + spSnapshot: lo de la cuenta anterior no llega a la detección de ediciones de la cuenta nueva (nada que subir), con y sin WEB_NUBE',()=>{
  const SNAP=trozo(dp,/function spSnapshot\(\)\{[^\n]*\n/,'spSnapshot');
  const almacen={'combat-bestiary-v1':JSON.stringify([{n:'Orco de la cuenta u1'}]),'combat-tables-v1':JSON.stringify([{n:'Tabla de u1'}])};
  const subirDe=(c,remoto)=>{   // lo que hace spRun('login') tras spLoad: el almacén pasa a ediciones y se funde con la cuenta
    const lsRaw=k=>c.Store.root.get(k);
    const snap=new Function('SYNC_KEYS','lsRaw',SNAP+';return spSnapshot();')(SYNC_KEYS,lsRaw);
    let l=c.SP.l;for(const [cl,v] of Object.entries(snap)){const r=S.editar(l,cl,JSON.parse(JSON.stringify(v)),5);if(r.ok)l=r.l;}
    return S.fusionar(l,remoto,10).subir;
  };
  const remoto={bestiario:{valor:[{n:'Mio de u2'}],version:4,actualizado:7,borrado:false}};
  for(const web of [true,false]){
    const c=cuentaDe('u2',REG('u1'),web,almacen);c.spLoad();
    assert.deepEqual(subirDe(c,remoto),[],'web='+web+': nada de u1 sube sobre u2 (ni sobre una fila existente ni como alta nueva)');
    assert.deepEqual(subirDe(c,{}),[],'web='+web+': ni sin filas en la cuenta nueva');
  }
  // sin uid en el registro o sin sesión no se toca el almacén (los tests de http lo siembran a mano)
  const sinSesion=cuentaDe(null,REG('u1'),false,almacen);assert.equal(sinSesion.spLoad(),false);assert.deepEqual(sinSesion.quitadas,[]);
  assert.deepEqual(subirDe(sinSesion,{}).map(x=>x.clave).sort(),['bestiario','tablas'],'sin sesión lo sembrado sigue siendo del usuario');
  const antiguo=cuentaDe('u2',REG(null),false,almacen);assert.equal(antiguo.spLoad(),false);assert.deepEqual(antiguo.quitadas,[],'registro antiguo sin uid: se acepta para cualquier cuenta (a propósito)');
});
test('spLoad: un registro antiguo sin uid se acepta (se sella al guardar) y sin registro se empieza de cero',()=>{
  const v=cuentaDe('u1',REG(null));assert.equal(v.spLoad(),false);assert.equal(v.SP.base,true);assert.equal(v.SP.uid,'u1');
  const n=cuentaDe('u1',null);assert.equal(n.spLoad(),false);assert.equal(n.SP.base,false);assert.deepEqual(n.SP.l,S.vacio());
});
test('el registro se guarda con su uid, spRun no sube lo de otra cuenta y la entrada tampoco hereda un registro ajeno',()=>{
  assert.match(dp,/function spSave\(\)\{try\{Store\.root\.set\(SPKEY,JSON\.stringify\(\{uid:SP\.uid\|\|\(SB_USER&&SB_USER\.id\)\|\|'',l:SP\.l,base:SP\.base,disp:SP\.disp\}\)\);\}catch\{\}\}/);
  assert.match(dp,/if\(modo!=='login'&&SP\.uid&&SP\.uid!==SB_USER\.id\)return;/,'bg y volver no suben con el registro de otra cuenta');
  assert.match(dp,/if\(modo==='login'\)ajeno=spLoad\(\);/);
  assert.match(dp,/if\(ajeno\)try\{Store\.sinAviso\(\(\)=>\{for\(const k of Object\.values\(SYNC_KEYS\)\)Store\.root\.remove\(k\);\}\);\}catch\{\}/,'spLoad quita el almacén ajeno sin depender de WEB_NUBE');
  assert.doesNotMatch(dp,/ajeno&&WEB_NUBE/);
  assert.match(dp,/if\(ajeno\)for\(const cl of Object\.keys\(SYNC_KEYS\)\)if\(!cambiadas\.includes\(cl\)\)cambiadas\.push\(cl\);/,'la página se recarga con lo de esta cuenta');
  assert.match(en,/const ajeno=!!\(prev&&prev\.uid&&prev\.uid!==u\.id\);\s*const nuevo=ajeno\|\|!\(prev&&prev\.base\);/);
  assert.match(en,/if\(ajeno\)for\(const k of Object\.values\(SYNC_KEYS\)\)Store\.root\.remove\(k\);/);
  assert.match(en,/Store\.root\.set\(SPKEY,JSON\.stringify\(\{uid:u\.id,l:\{items\},base:true,disp\}\)\)/);
});

// ---- rechazos por versión: no vetan de golpe
const RECHAZOS=trozo(cc,/const RECH_MAX=3;\nfunction scRechazos\(E,aparte\)\{[\s\S]*?\n\}\n/,'scRechazos');
test('scRechazos: tras RECH_MAX pasadas seguidas solo se avisa (nunca se veta una carrera por versión); una pasada limpia reinicia la cuenta',()=>{
  const avisos=[];const E={veto:new Set(),rech:{}};
  const rech=new Function('scAvisoVeto',RECHAZOS+';return scRechazos;')((k,m)=>avisos.push([k,m]));
  rech(E,new Set(['p:a']));rech(E,new Set(['p:a']));
  assert.equal(E.veto.size,0,'dos pasadas rechazadas por versión no vetan');assert.deepEqual(E.rech,{'p:a':2});assert.deepEqual(avisos,[]);
  rech(E,new Set());                                   // la carrera se resolvió: la cuenta vuelve a cero
  assert.deepEqual(E.rech,{});
  rech(E,new Set(['nota:x']));rech(E,new Set(['nota:x']));rech(E,new Set(['nota:x']));
  assert.equal(E.veto.size,0,'ni siquiera tras el tope: se sigue intentando, lo de aquí no se abandona');assert.deepEqual(avisos,[['nota:x','repetido']]);
});
test('un rechazo por versión ya no veta en personajes ni en la campaña: solo los permisos (42501 / disparador)',()=>{
  assert.match(pj,/if\(w\.rls\|\|w\.trig\)\{PJS\.veto\.add\(k\);if\(!PJS\.falta\.has\(k\)\)scAvisoVeto\(k\);continue;\}/);   // el permiso veta; solo se calla el aviso si la ficha ya se vio que no existía (falta)
  assert.match(pj,/if\(\(intentos\[k\]=\(intentos\[k\]\|\|0\)\+1\)>=2\)\{aparte\.add\(k\);diferida=true;continue;\}/);
  assert.doesNotMatch(pj,/>=2\)\{PJS\.veto\.add/);
  assert.match(pj,/scRechazos\(PJS,aparte\);/);
  assert.match(cc,/if\(w\.rls\|\|w\.trig\)\{SC\.veto\.add\(u\.clave\);scAvisoVeto\(u\.clave\);continue;\}/);
  // el tope por pasada vale para TODAS las claves de la campaña, no solo los diarios (dia:), como en pjsRun
  assert.match(cc,/if\(\(intentos\[u\.clave\]=\(intentos\[u\.clave\]\|\|0\)\+1\)>=2\)\{aparte\.add\(u\.clave\);diferida=true;continue;\}/);
  assert.doesNotMatch(cc,/startsWith\('dia:'\)&&\(intentos/);
  assert.doesNotMatch(cc,/>=2\)\)\{SC\.veto\.add/);
  assert.doesNotMatch(cc,/E\.veto\.add/,'scRechazos ya no veta');
  assert.match(cc,/scRechazos\(SC,aparte\);/);
  // lo que se dejó para la pasada siguiente sigue contando como «sin subir» (fallo), pero no hace repetir la vuelta
  assert.match(pj,/sinSubir=rechazo\|\|diferida;/);assert.match(cc,/sinSubir=rechazo\|\|diferida;/);
  // el veto de una ficha se quita cuando llega o se borra esa ficha (no el de la campaña: ese es de otro estado)
  assert.match(pj,/for\(const k of \[\.\.\.f\.bajados,\.\.\.f\.borrados\]\)\{PJS\.veto\.delete\(k\);delete PJS\.rech\[k\];\}/);
  assert.match(pj,/PJS\.veto=new Set\(\);PJS\.rech=\{\};PJS\.grandes=new Set\(\);/,'otra cuenta: todo a cero');
});
test('un jugador no intenta subir lo que no es su diario ni sin conflicto (noEscribe), así no hay 42501 ni veto engañoso',()=>{
  assert.match(cc,/noEscribe:k=>jug&&!k\.startsWith\('dia:'\)\}\);/);
  assert.match(cc,/localGana:k=>!solo&&!SC\.veto\.has\(k\)&&\(!jug\|\|k\.startsWith\('dia:'\)\),/);
});

// ---- lo que no cabe en la cuenta
const GRANDE=trozo(cc,/const GRANDES_AVISADAS=new Set\(\);\nfunction scAvisoGrande\(k,nombre\)\{[\s\S]*?\n\}\n/,'scAvisoGrande');
test('scAvisoGrande: un solo toast por clave y sesión, en español y con la clave (o el nombre legible que se le pase)',()=>{
  const t=[];const av=new Function('toast',GRANDE+';return scAvisoGrande;')(x=>t.push(x));
  av('p:b1');av('p:b1');av('p:b2','la ficha «Zed»');
  assert.equal(t.length,2);assert.match(t[0],/^Algo es demasiado grande o supera un límite para guardarse en la cuenta: p:b1/);assert.match(t[1],/la ficha «Zed»/);
});
test('la campaña avisa de lo que no cabe con un nombre legible (scNomPisada), nunca con la clave cruda',()=>{
  const NOM=trozo(cc,/const SC_PIS_NOM=[^\n]*\nconst scNomPisada=[^\n]*\n/,'scNomPisada');
  const scNomPisada=new Function(NOM+';return scNomPisada;')();
  assert.equal(scNomPisada('nota:x'),'notas de la campaña');assert.equal(scNomPisada('dia:f1'),'diario de un personaje');assert.equal(scNomPisada('zzz:q'),'datos de la campaña');
  assert.match(cc,/for\(const k of grandes\)scAvisoGrande\('sc:'\+k,scNomPisada\(k\)\);/);
});
test('lo que no cabe se cuenta aparte en las tres capas y no es un pendiente (ni de marcas.js ni del aviso «No guardado»)',()=>{
  // detección: editar lo rechaza (demasiado_grande) y la fusión lo informa en rechazadas
  assert.match(dp,/else if\(r\.error==='demasiado_grande'\)grandes\.add\(cl\);/);assert.match(dp,/for\(const x of f\.rechazadas\)grandes\.add\(x\.clave\);/);
  assert.match(dp,/SP\.grandes=grandes;for\(const k of grandes\)scAvisoGrande\('sp:'\+k,spNombre\(k\)\);/);
  assert.match(cc,/else if\(r\.error==='demasiado_grande'\)grandes\.add\(k\);\}\}/);assert.match(cc,/for\(const x of f\.rechazadas\)grandes\.add\(x\.clave\);/);
  assert.match(cc,/SC\.grandes=grandes;for\(const k of grandes\)scAvisoGrande\('sc:'\+k,scNomPisada\(k\)\);/);
  assert.match(pj,/else if\(r\.error==='demasiado_grande'\)grandes\.add\(k\);\}/);assert.match(pj,/for\(const x of f\.rechazadas\)grandes\.add\(x\.clave\);/);
  assert.match(pj,/PJS\.grandes=grandes;for\(const k of grandes\)/);
  // marcas.js: ni en pend() ni en la firma de pendientes (que reintentaba cada minuto)
  assert.match(mj,/const sucios=\(l,\.\.\.vetos\)=>/);
  assert.match(mj,/sucios\(SP\.l,SP\.grandes\)/);assert.match(mj,/sucios\(PJS\.l,PJS\.veto,PJS\.grandes\)/);assert.match(mj,/sucios\(SC\.l,SC\.veto,SC\.grandes\)/);
  assert.match(mj,/sucio\(SP\.l,SP\.grandes\)/);assert.match(mj,/sucio\(PJS\.l,PJS\.veto,PJS\.grandes\)/);assert.match(mj,/sucio\(SC\.l,SC\.veto,SC\.grandes\)/);
  // el motor sigue sin subirlas y dejándolas dirty (la prueba pura, en tests/sincro-conflicto.test.mjs)
  const r=S.fusionar({items:{g:{valor:{t:'x'.repeat(S.MAX_VALOR+1)},bv:0,mod:1,dirty:true,del:false}}},{},5);
  assert.deepEqual(r.rechazadas.map(x=>x.clave),['g']);assert.deepEqual(r.subir,[]);assert.equal(S.pendientes(r.l),1);
});

// ---- avisos y beforeunload
const VETO=trozo(cc,/function scAvisoVeto\(k,motivo\)\{[\s\S]*?\n\}\n/,'scAvisoVeto');
test('scAvisoVeto: el texto depende del motivo y solo habla de permisos cuando lo son',()=>{
  const texto=(k,m)=>{const t=[];const SC={avisoVeto:{}};new Function('SC','toast',VETO+';scAvisoVeto(...arguments[2]);')(SC,x=>t.push(x),[k,m]);return t[0];};
  assert.match(texto('p:a'),/permisos/);assert.match(texto('nota:x'),/permisos/);
  assert.match(texto('dia:x'),/máster tiene que asignarte este personaje/);
  const r=texto('p:a','repetido');assert.match(r,/otro dispositivo/);assert.doesNotMatch(r,/no te deja|permisos/);
});
test('scAvisoVeto: el aviso es por motivo (repetido, diario, ficha, permiso genérico): uno no silencia a los demás y cada uno sale una sola vez',()=>{
  const t=[];const SC={avisoVeto:{}};const av=new Function('SC','toast',VETO+';return scAvisoVeto;')(SC,x=>t.push(x));
  av('p:a','repetido');av('nota:x','repetido');                 // «repetido» consume solo el suyo, aunque la clave sea de otro tipo
  assert.equal(t.length,1);
  av('p:a');av('p:b');av('nota:x');av('nota:y');av('dia:x');av('dia:y');   // los permisos posteriores sí avisan, una vez cada clase
  assert.equal(t.length,4);
  assert.match(t[1],/esta ficha \(permisos\)/);assert.match(t[2],/Hay un cambio que la cuenta no te deja guardar/);assert.match(t[3],/máster tiene que asignarte/);
  av('p:z','repetido');av('nota:q');assert.equal(t.length,4,'ni repetido ni los permisos avisan de nuevo');
  // un SC con el flag antiguo (false) o ausente no rompe
  const SC2={avisoVeto:false};const t2=[];new Function('SC','toast',VETO+';scAvisoVeto("a:b");')(SC2,x=>t2.push(x));assert.equal(t2.length,1);
});
test('beforeunload avisa solo si hay algo pendiente (window.__sinGuardar), no por una pasada en marcha; AV.e.c se reinicia al cambiar de campaña',()=>{
  const b=trozo(inv,/addEventListener\('beforeunload'[\s\S]*?\n\}\);/,'beforeunload');
  assert.doesNotMatch(b,/SC\.busy/);assert.match(b,/typeof cpDirty!=='undefined'&&cpDirty\|\|pend/);
  assert.match(mj,/const camb=\(\)=>\{const a=Store\.campaigns\.active\(\);if\(AV\.camp!==a\)\{AV\.camp=a;AV\.e\.c=0;\}\};/);
  assert.match(mj,/function anota\(q\)\{if\(q==='c'\)camb\(\);/);assert.match(mj,/camb\(\);\n  r\.p=SP\.v2===true/);
});

// ---- tamaño en bytes UTF-8 (la base mide octet_length(valor::text), no caracteres) y el mismo tope
test('Sincro: el tope se mide en bytes UTF-8 (un texto con acentos que pasa en caracteres pero no en bytes no cabe) y el valor del tope no cambia',()=>{
  assert.equal(S.MAX_VALOR,1900000);
  const acentos={t:'é'.repeat(1000000)};                 // ~1.000.000 caracteres, ~2.000.000 bytes
  assert.ok(JSON.stringify(acentos).length<S.MAX_VALOR,'en caracteres cabría');
  assert.equal(S.editar(S.vacio(),'dia:x',acentos,1).error,'demasiado_grande');
  const r=S.fusionar({items:{g:{valor:acentos,bv:0,mod:1,dirty:true,del:false}}},{},5);
  assert.deepEqual(r.rechazadas.map(x=>x.clave),['g']);assert.deepEqual(r.subir,[]);
  assert.equal(S.editar(S.vacio(),'dia:x',{t:'x'.repeat(S.MAX_VALOR-100)},1).ok,true,'ASCII justo por debajo sigue cabiendo');
  assert.equal(S.editar(S.vacio(),'dia:x',{t:'😀'.repeat(500000)},1).error,'demasiado_grande','los emojis (4 bytes) también cuentan por bytes');
  assert.match(read('js/core/sync-core.js'),/UTF8\.encode\(s\)\.length/);
});
test('Sincro: el tamaño aproxima el texto de un jsonb de Postgres (un espacio tras cada «,» y cada «:» fuera de las cadenas), no el JSON compacto',()=>{
  // lo que daría octet_length(valor::text) en la base: {"a": 1, "b": [1, 2], "c": "x, y: z"}
  const v={a:1,b:[1,2],c:'x, y: z'};const jsonb='{"a": 1, "b": [1, 2], "c": "x, y: z"}';
  const lleno=n=>({items:{g:{valor:{t:'x'.repeat(n)},bv:0,mod:1,dirty:true,del:false}}});
  // el valor mínimo que ya no cabe en el tope: con compacto {"t":"…"} serían n+8 bytes; en jsonb {"t": "…"} son n+9
  const tope=S.MAX_VALOR-9;
  assert.equal(S.editar(S.vacio(),'dia:x',{t:'x'.repeat(tope)},1).ok,true,'justo en el tope (jsonb: n+9 = MAX_VALOR)');
  assert.equal(S.editar(S.vacio(),'dia:x',{t:'x'.repeat(tope+1)},1).error,'demasiado_grande','un byte más y la base (con el espacio tras «:») lo cuenta de más; el JSON compacto aún cabría');
  assert.deepEqual(S.fusionar(lleno(tope+1),{},5).rechazadas.map(x=>x.clave),['g']);
  // muchos elementos: cada «, » suma 1 byte que el JSON compacto no cuenta
  const cifras=n=>({l:Array.from({length:n},(_,i)=>i%10)});            // [0,1,…]: n dígitos y n-1 comas (+8 de la envoltura)
  assert.equal(S.editar(S.vacio(),'dia:x',cifras(700000),1).error,'demasiado_grande','compacto ~1.400.007 bytes (cabría) + 700.000 de espacios de jsonb > tope');
  assert.equal(S.editar(S.vacio(),'dia:x',cifras(200000),1).ok,true);
  // las comas, los dos puntos y las comillas o barras escapadas DENTRO de una cadena no cuentan (cada vuelta «,:"\» pesa 6 bytes: «"» y «\» se escapan)
  const cad=n=>({t:',:"\\'.repeat(n)});                              // {"t": "…"}: 6n + 9 bytes en jsonb
  assert.equal(S.editar(S.vacio(),'dia:x',cad(316665),1).ok,true,'6·316665+9 = 1.899.999 ≤ tope');
  assert.equal(S.editar(S.vacio(),'dia:x',cad(316666),1).error,'demasiado_grande','6·316666+9 = 1.900.005 > tope');
  assert.equal(Buffer.byteLength(jsonb),Buffer.byteLength(JSON.stringify(v))+6,'la cuenta a mano: 6 separadores fuera de cadenas (: ×3 y , ×3)');
});

// ---- 0 filas tras un UPDATE: carrera, fila que falta o permiso (relectura), y errores de la base que no cortan la pasada
const DISP=trozo(cc,/const scDisparador=[^\n]*\n/,'scDisparador');   // P0001: un único criterio para las tres capas
const ESC_SC=trozo(cc,/async function scEscribir\(cid,u\)\{[\s\S]*?\n\}\n/,'scEscribir')+DISP+trozo(cc,/const scErr=[^\n]*\n/,'scErr');
const ESC_SP=trozo(dp,/async function spEscribir\(u\)\{[\s\S]*?\n\}\n/,'spEscribir')+DISP+trozo(dp,/const spErr=[^\n]*\n/,'spErr');
/* Cliente falso: update e insert devuelven lo que diga r.update / r.insert; un select sin update ni insert (la relectura) devuelve r.relee en maybeSingle */
function SBfalso(r){
  return {from:()=>{let modo='select';const q={};
    for(const m of ['eq','limit','order','neq'])q[m]=()=>q;
    q.update=()=>{modo='update';return q;};q.insert=()=>{modo='insert';return q;};q.select=()=>q;
    q.single=()=>Promise.resolve(r.insert);
    q.maybeSingle=()=>{if(r.relee instanceof Error)return Promise.reject(r.relee);return Promise.resolve(r.relee);};
    q.then=(ok,ko)=>Promise.resolve(modo==='update'?r.update:r.insert).then(ok,ko);
    return q;}};
}
const cero={data:[],error:null},fila=(version)=>({data:{version},error:null});
test('scEscribir: 0 filas se distingue por relectura (fila que falta, permiso o carrera) y 42501/P0001/23514 no cortan la pasada',async()=>{
  const esc=r=>new Function('SB',ESC_SC+';return scEscribir;')(SBfalso(r));
  const u={clave:'nota:a',valor:{x:1},borrado:false,base:5};
  assert.deepEqual(await esc({update:{data:[{version:6}],error:null}})('c',u),{ok:true,version:6});
  assert.deepEqual(await esc({update:cero,relee:fila(5)})('c',u),{ok:false,rls:true},'misma versión: la política filtró el UPDATE, no es una carrera');
  assert.deepEqual(await esc({update:cero,relee:{data:null,error:null}})('c',u),{ok:false,falta:true},'sin fila: se repone');
  assert.deepEqual(await esc({update:cero,relee:fila(7)})('c',u),{ok:false},'otra versión: carrera, el rechazo de siempre');
  assert.deepEqual(await esc({update:cero,relee:{data:null,error:{code:'x'}}})('c',u),{ok:false},'si la relectura falla, carrera (se reintenta)');
  assert.deepEqual(await esc({update:cero,relee:new Error('red')})('c',u),{ok:false});
  assert.deepEqual(await esc({update:{data:null,error:{code:'23514'}}})('c',u),{ok:false,grande:true});
  assert.deepEqual(await esc({update:{data:null,error:{code:'P0001'}}})('c',u),{ok:false,trig:true});
  assert.deepEqual(await esc({update:{data:null,error:{code:'42501'}}})('c',u),{ok:false,rls:true});
  await assert.rejects(esc({update:{data:null,error:{code:'XX000',message:'raro'}}})('c',u));
  // altas (base 0): duplicada = rechazo por versión; el límite de 300 datos (disparador) y el check no lanzan
  const alta={...u,base:0};
  assert.deepEqual(await esc({insert:{data:null,error:{code:'23505'}}})('c',alta),{ok:false});
  assert.deepEqual(await esc({insert:{data:null,error:{code:'P0001'}}})('c',alta),{ok:false,trig:true});
  // P0001 con un límite de cantidad (campanas.sql, sincro.sql): no es un permiso, no cabe → grande (aparte, sin vetar); con otra regla, trig (veto con aviso de permisos)
  assert.deepEqual(await esc({insert:{data:null,error:{code:'P0001',message:'Has llegado al límite de 300 datos por campaña'}}})('c',alta),{ok:false,grande:true});
  assert.deepEqual(await esc({update:{data:null,error:{code:'P0001',message:'Has llegado al límite de 3000 elementos por campaña'}}})('c',u),{ok:false,grande:true});
  assert.deepEqual(await esc({update:{data:null,error:{code:'P0001',message:'Solo el dueño o el máster de la campaña pueden quitar el personaje de ella'}}})('c',u),{ok:false,trig:true});
  assert.deepEqual(await esc({insert:{data:null,error:{code:'42501'}}})('c',alta),{ok:false,rls:true});
  assert.deepEqual(await esc({insert:{data:{version:1},error:null}})('c',alta),{ok:true,version:1});
});
test('spEscribir: 0 filas sin fila en la cuenta = falta (se repone); con fila = carrera; 23514/P0001 no lanzan; el resto de errores sí',async()=>{
  const esc=r=>new Function('SB','SB_USER','spDisp',ESC_SP+';return spEscribir;')(SBfalso(r),{id:'u1'},()=>'web');
  const u={clave:'bestiario',valor:[1],base:3};
  assert.deepEqual(await esc({update:{data:[{version:4}],error:null}})(u),{ok:true,version:4});
  assert.deepEqual(await esc({update:cero,relee:{data:null,error:null}})(u),{ok:false,falta:true});
  assert.deepEqual(await esc({update:cero,relee:fila(9)})(u),{ok:false});
  assert.deepEqual(await esc({update:cero,relee:new Error('red')})(u),{ok:false});
  assert.deepEqual(await esc({update:{data:null,error:{code:'23514'}}})(u),{ok:false,grande:true});
  assert.deepEqual(await esc({update:{data:null,error:{code:'P0001'}}})(u),{ok:false,trig:true});
  assert.deepEqual(await esc({update:{data:null,error:{code:'P0001',message:'Has llegado al límite de 400 trozos'}}})(u),{ok:false,grande:true},'mismo criterio que la campaña');
  await assert.rejects(esc({update:{data:null,error:{code:'42501',message:'rls'}}})(u));
  assert.deepEqual(await esc({insert:{data:null,error:{code:'23514'}}})({...u,base:0}),{ok:false,grande:true});
  assert.deepEqual(await esc({insert:{data:null,error:{code:'23505'}}})({...u,base:0}),{ok:false});
  assert.deepEqual(await esc({insert:{data:{version:1},error:null}})({...u,base:0}),{ok:true,version:1});
});
test('las pasadas reaccionan: falta repone con base 0 (o descarta un borrado), grande va aparte y sin pendiente, y personajes distingue permiso de carrera por relectura',()=>{
  assert.match(cc,/if\(w\.grande\)\{grandes\.add\(u\.clave\);continue;\}/);
  assert.match(cc,/if\(w\.falta\)\{const it=SC\.l\.items\[u\.clave\];if\(it\)\{if\(it\.del\)delete SC\.l\.items\[u\.clave\];else it\.bv=0;\}rechazo=true;continue;\}/);
  assert.match(dp,/else if\(w\.grande\|\|w\.trig\)grandes\.add\(u\.clave\);/);
  assert.match(dp,/else if\(w\.falta\)\{const it=SP\.l\.items\[u\.clave\];if\(it\)\{if\(it\.del\)delete SP\.l\.items\[u\.clave\];else it\.bv=0;\}rechazo=true;\}/);
  assert.match(pj,/if\(w\.grande\)\{grandes\.add\(k\);continue;\}/);
  assert.match(pj,/if\(w\.falta\)\{PJS\.falta\.add\(k\);const it=PJS\.l\.items\[k\];if\(it\)\{if\(it\.del\)delete PJS\.l\.items\[k\];else it\.bv=0;\}rechazo=true;continue;\}/);
  assert.match(pj,/if\(w\.rls\|\|w\.trig\)\{PJS\.veto\.add\(k\);if\(!PJS\.falta\.has\(k\)\)scAvisoVeto\(k\);continue;\}/,'repuesta o no, una ficha que ya no existía no se veta con el texto de permisos');
  assert.match(pj,/PJS\.veto=new Set\(\);PJS\.rech=\{\};PJS\.grandes=new Set\(\);PJS\.falta=new Set\(\);/);
  const PE=trozo(pj,/const pjsErr=[^\n]*\n/,'pjsErr');const pjsErr=new Function(DISP+PE+';return pjsErr;')();
  assert.deepEqual(pjsErr({code:'23514'}),{ok:false,grande:true});assert.equal(pjsErr({code:'P0001',message:'m'}).trig,true);assert.equal(pjsErr({code:'42501'}).rls,true);assert.equal(pjsErr({code:'x'}),null);
  assert.equal(pjsErr({code:'P0001',message:'Has llegado al límite de 200 personajes por jugador'}).grande,true,'un límite no es un permiso');
  assert.equal(pjsErr({code:'P0001',message:'La campaña está cerrada: no se le pueden unir personajes'}).trig,true);
});
test('pjsEscribir: 0 filas se relee (también en «oculto»): misma versión = permiso, otra = carrera, sin fila y mía = falta (se repone), sin fila y ajena = permiso',async()=>{
  const PES=trozo(pj,/async function pjsEscribir\(u,yo\)\{[\s\S]*?\n\}\n/,'pjsEscribir')+DISP+trozo(pj,/const pjsErr=[^\n]*\n/,'pjsErr');
  const esc=(r,M)=>new Function('SB','PJS',PES+';return pjsEscribir;')(SBfalso(r),{m:{p1:M},l:{items:{}}});
  const u={clave:'p:p1',valor:{f:{nombre:'Z'},c:null,d:'yo'},borrado:false,base:5};
  const mia={d:'yo',cp:'yo'},ajena={d:'otro',cp:'otro'},sinM={};
  assert.deepEqual(await esc({update:{data:[{version:6}],error:null}},mia)(u,'yo'),{ok:true,version:6});
  assert.deepEqual(await esc({update:cero,relee:fila(5)},mia)(u,'yo'),{ok:false,rls:true},'misma versión: permiso');
  assert.deepEqual(await esc({update:cero,relee:fila(8)},mia)(u,'yo'),{ok:false},'otra versión: carrera');
  assert.deepEqual(await esc({update:cero,relee:new Error('red')},mia)(u,'yo'),{ok:false},'relectura fallida: carrera');
  assert.deepEqual(await esc({update:cero,relee:{data:null,error:null}},mia)(u,'yo'),{ok:false,falta:true},'sin fila y la creé yo: ya no existe');
  assert.deepEqual(await esc({update:cero,relee:{data:null,error:null}},{d:'yo',cp:'otro'})(u,'yo'),{ok:false,falta:true},'sin fila y soy el dueño: ya no existe');
  assert.deepEqual(await esc({update:cero,relee:{data:null,error:null}},ajena)(u,'yo'),{ok:false,rls:true},'sin fila y no es mía: la cuenta ya no me la enseña');
  assert.deepEqual(await esc({update:cero,relee:{data:null,error:null}},sinM)(u,'yo'),{ok:false,rls:true});
  // «oculto» (el máster quita de su campaña el personaje de un jugador): con el recuento a 0 también se relee; con filas escritas, sigue siendo éxito
  const oc={...u,valor:{f:{nombre:'Z'},c:null,d:'otro'}};
  assert.deepEqual(await esc({update:{data:null,count:1,error:null}},ajena)(oc,'yo'),{ok:true,version:6,oculto:true});
  assert.deepEqual(await esc({update:{data:null,count:0,error:null},relee:fila(5)},ajena)(oc,'yo'),{ok:false,rls:true});
  assert.deepEqual(await esc({update:{data:null,count:0,error:null},relee:fila(9)},ajena)(oc,'yo'),{ok:false});
  assert.deepEqual(await esc({update:{data:null,count:0,error:null},relee:{data:null,error:null}},{d:'yo',cp:'otro'})(oc,'yo'),{ok:false,falta:true},'oculto, sin fila y yo era el dueño: ya no existe');
});
