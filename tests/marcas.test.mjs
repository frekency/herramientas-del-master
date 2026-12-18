// Avisos de cambio (js/servicios/marcas.js y supabase/marcas.sql), por texto y con el bloque real de Store:
// sin vigilantes por intervalo cuando las marcas funcionan; el almacén avisa de cada escritura (Store.alCambiar) salvo lo que escribe la propia
// sincronización (Store.sinAviso); el cliente de Supabase manda el origen de la pestaña; y si las marcas fallan, vuelven los intervalos de siempre.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import path from 'node:path';
import {ROOT,PAGE,read,grafoModulos} from './lib.mjs';

const MARCAS_JS='js/servicios/marcas.js';
const sinComentarios=t=>t.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[\s;{}])\/\/[^\n]*/g,'$1');

test('marcas.js existe, está en la cadena de main.js y en la precarga de sw.js',()=>{
  assert.ok(existsSync(path.join(ROOT,MARCAS_JS)),'falta '+MARCAS_JS);
  assert.match(read('js/main.js'),/^import '\.\/servicios\/marcas\.js';$/m,'main.js no importa marcas.js');
  assert.ok(grafoModulos('js/main.js').includes(MARCAS_JS),'marcas.js no está en el grafo de main.js');
  assert.match(read(MARCAS_JS),/^import '\.\/datos-personales\.js';/,'marcas.js sigue la cadena tras datos-personales');
  assert.match(read('js/servicios/catalogo-comunidad.js'),/^import '\.\/marcas\.js';/,'catalogo-comunidad sigue la cadena tras marcas');
  const sw=read('sw.js'),m=/const JS_PRECARGA=\[([^\]]*)\]/.exec(sw);assert.ok(m,'falta JS_PRECARGA en sw.js');
  assert.ok(m[1].includes("'"+MARCAS_JS+"'"),'marcas.js no está en JS_PRECARGA de sw.js');
  assert.match(read('js/servicios/arranque.js'),/import \{marcasArranca\} from '\.\/marcas\.js';/);
  assert.match(read('js/servicios/arranque.js'),/sbInit\(\)\.then\(marcasArranca\);/,'las marcas arrancan cuando sbInit ya creó el cliente');
});

test('los dos createClient mandan el origen de la pestaña (x-hdm-origen) y no hay un segundo cliente',()=>{
  const en=read('js/entrada.js'),cc=read('js/servicios/campanas-cuentas-y-sincronizacion.js');
  assert.match(en,/window\.__SB=window\.supabase\.createClient\(SB_URL,SB_KEY,\{[^;]*global:\{headers:\{'x-hdm-origen':window\.__ORIGEN\}\}\}\);/);
  assert.match(cc,/SB=window\.__SB\|\|window\.supabase\.createClient\(SB_URL,SB_KEY,\{[^;]*global:\{headers:\{'x-hdm-origen':window\.__ORIGEN\}\}\}\);/);
  // el origen existe antes de crear el cliente, en la entrada y en sbInit (sin entrada: http de desarrollo y tests)
  for(const [n,t] of [['entrada',en],['sbInit',cc]]){
    const i=t.indexOf('window.__ORIGEN=window.__ORIGEN||'),j=t.indexOf('createClient(');
    assert.ok(i>=0&&i<j,n+': window.__ORIGEN se genera antes de createClient');
  }
  const todos=[...grafoModulos('js/main.js'),'js/entrada.js'].map(f=>(sinComentarios(read(f)).match(/createClient\(/g)||[]).length).reduce((a,b)=>a+b,0);
  assert.equal(todos,2,'createClient solo en js/entrada.js y en sbInit (que reutiliza window.__SB)');
  // el origen que lee marcas.js es el mismo
  assert.match(read(MARCAS_JS),/const ORIGEN=\(\)=>window\.__ORIGEN\|\|'';/);
});

test('los vigilantes por intervalo antiguos solo actúan sin las marcas (MARCAS.ok)',()=>{
  const cc=read('js/servicios/campanas-cuentas-y-sincronizacion.js'),inv=read('js/servicios/invitaciones-y-acceso.js'),pjs=read('js/servicios/personajes-sync.js');
  assert.match(inv,/setInterval\(\(\)=>\{if\(MARCAS\.ok\)return;if\(!document\.hidden&&SB_USER&&Store\.campaigns\.remote\(Store\.campaigns\.active\(\)\)\)scRun\(false\);\},10000\);/);
  assert.match(pjs,/setInterval\(\(\)=>\{if\(MARCAS\.ok\)return;if\(!document\.hidden&&SB_USER&&!Store\.campaigns\.remote\(Store\.campaigns\.active\(\)\)\)pjsRun\(false\);\},10000\);/);
  assert.match(cc,/MDB\.vig=setInterval\(\(\)=>\{if\(MARCAS\.ok\)return;if\(!document\.hidden\)mdbVigila\(\);\},20000\);/);
  assert.match(cc,/MDM\.vig=setInterval\(\(\)=>\{if\(MARCAS\.ok\)return;if\(!document\.hidden\)mdmBajar\(\);\},60000\);/);
  // ningún otro setInterval de la interfaz llama a una pasada de sincronización sin la guarda
  for(const f of grafoModulos('js/main.js').filter(f=>/^js\/(vistas|servicios)\/|^js\/combate\/(?!plantilla\.js)/.test(f))){
    if(f===MARCAS_JS)continue;
    for(const m of sinComentarios(read(f)).matchAll(/setInterval\(\(\)=>\{([^\n]*?)\},\d+\)/g))
      if(/\b(scRun|pjsRun|spRun|syncPush|mdbVigila|mdmBajar)\(/.test(m[1]))assert.match(m[1],/^if\(MARCAS\.ok\)return;/,f+': intervalo de sincronización sin la guarda MARCAS.ok');
  }
  // MARCAS se declara una vez (campanas-cuentas-y-sincronizacion.js) y marcas.js lo reexporta
  assert.match(cc,/^var MARCAS=\{ok:false\};/m);
  assert.match(cc,/export \{[^}]*\bMARCAS\b/);
  assert.match(read(MARCAS_JS),/export \{MARCAS,marcasArranca\};/);
  // marcas.js: la única consulta periódica es la lectura de marcas, y solo pone MARCAS.ok con el canal suscrito
  const mj=read(MARCAS_JS);
  assert.equal((mj.match(/setInterval\(/g)||[]).length,1);
  assert.match(mj,/setInterval\(\(\)=>\{if\(document\.hidden\)return;leer\(\);pendientes\(\);\},60000\);/);
  assert.match(mj,/from\('marcas'\)\.select\('ambito,version,actualizado,origen'\)/);
  assert.match(mj,/M\.base=true;MARCAS\.ok=M\.suscrito;/);
  assert.match(mj,/catch\(e\)\{\s*if\(M\.gen!==gen\)return;\s*MARCAS\.ok=false;/,'si la lectura falla (de esta sesión), vuelven los intervalos');
  assert.match(mj,/'postgres_changes',\{event:'\*',schema:'public',table:'marcas'\}/);
});

test('el vigilante de 4 s de los datos personales ya no existe: lo sustituye Store.alCambiar',()=>{
  const dp=read('js/servicios/datos-personales.js');
  assert.doesNotMatch(dp,/function startSync\b/);
  assert.doesNotMatch(dp,/\b4000\)/);
  assert.doesNotMatch(dp,/lastRaw/);
  const cc=read('js/servicios/campanas-cuentas-y-sincronizacion.js');
  assert.doesNotMatch(cc,/\b(syncT|syncBusy|lastRaw)\b/);
  // marcas.js programa la subida al avisar el almacén
  assert.match(read(MARCAS_JS),/Store\.alCambiar\(\(k,f,camp\)=>\{/);
  // la propia sincronización escribe sin avisar
  assert.match(cc,/Store\.sinAviso\(\(\)=>\{   \/\/ poner lo bajado no es una edición/,'scApply');
  assert.match(cc,/Store\.sinAviso\(\(\)=>Store\.root\.set\(MKEY,/,'mdbBajar');
  assert.match(read('js/servicios/personajes-sync.js'),/res\.bajados\+=Store\.sinAviso\(\(\)=>pjsAplicar\(f,filas,fuera,yo\)\);/,'pjsRun');
  assert.equal((dp.match(/Store\.sinAviso\(\(\)=>Store\.root\.set\(SYNC_KEYS\[/g)||[]).length,3,'spRun');
  assert.match(dp,/function spRehidratar\(claves\)\{[\s\S]*?Store\.sinAviso\(\(\)=>\{/,'spRehidratar');
  assert.match(read('js/entrada.js'),/if\(nuevo\)Store\.sinAviso\(\(\)=>\{/,'entrada');
});

// ---- Store.alCambiar y Store.sinAviso con el bloque real de Store
const BLOQUE=PAGE.match(/window\.Store=\(\(\)=>\{[\s\S]*?\}\)\(\);/)[0];
function nuevo(){
  const datos=new Map();
  const localStorage={getItem:k=>datos.has(k)?datos.get(k):null,setItem:(k,v)=>datos.set(k,String(v)),removeItem:k=>datos.delete(k),
    get length(){return datos.size;},key:i=>[...datos.keys()][i]??null};
  const window={};
  new Function('window','localStorage',BLOQUE)(window,localStorage);
  return window.Store;
}

test('Store.alCambiar avisa de set y remove (también Store.root y writeIn) con la clave sin prefijo, la real y la campaña',()=>{
  const S=nuevo(),l=[];
  assert.equal(typeof S.alCambiar,'function');assert.equal(typeof S.sinAviso,'function');
  const quita=S.alCambiar((k,f,c)=>l.push([k,f,c]));
  S.set('combat-party-v1','[]');                 // de mesa, en «local»: sin prefijo
  S.root.set('combat-bestiary-v1','[]');         // de la persona
  const id=S.campaigns.create('Strahd',{aparte:true});S.campaigns.select(id);
  S.set('camp-notes-v1','[]');                   // de mesa, en otra campaña: con prefijo
  S.remove('camp-notes-v1');
  S.root.remove('combat-bestiary-v1');
  S.campaigns.writeIn('local','camp-fichas-v1','[]');
  assert.deepEqual(l,[['combat-party-v1','combat-party-v1','local'],['combat-bestiary-v1','combat-bestiary-v1',''],
    ['camp-notes-v1','camp:'+id+':camp-notes-v1',id],['camp-notes-v1','camp:'+id+':camp-notes-v1',id],['combat-bestiary-v1','combat-bestiary-v1',''],
    ['camp-fichas-v1','camp-fichas-v1','local']]);
  // lo que escribe la sincronización no avisa (y sinAviso devuelve lo que devuelve la función, también anidado)
  l.length=0;
  assert.equal(S.sinAviso(()=>{S.set('camp-notes-v1','[1]');S.sinAviso(()=>S.root.set('x','1'));S.root.set('y','2');return 7;}),7);
  assert.deepEqual(l,[]);
  S.root.set('z','3');assert.deepEqual(l,[['z','z','']],'después de sinAviso vuelve a avisar');
  // aunque la función lance, el silencio se acaba
  assert.throws(()=>S.sinAviso(()=>{throw new Error('x');}));
  S.root.set('w','4');assert.equal(l.length,2);
  // un suscriptor que falla no corta a los demás; quitarlo deja de avisarle
  const l2=[];S.alCambiar(()=>{throw new Error('mal');});S.alCambiar(k=>l2.push(k));
  const warn=console.warn;console.warn=()=>{};
  try{
    S.root.set('v','5');assert.deepEqual(l2,['v']);
    quita();S.root.set('u','6');assert.equal(l.length,3,'quitado: ya no recibe');assert.deepEqual(l2,['v','u']);
  }finally{console.warn=warn;}
});

// ---- correcciones de la revisión de A4+A5 (comprobaciones por texto)
test('datos personales: lo que baja la fusión en bg y volver también va al almacén y a memoria (no se vuelve a subir encima de la cuenta)',()=>{
  const dp=read('js/servicios/datos-personales.js');
  assert.match(dp,/\n      for\(const k of f\.bajados\)\{try\{Store\.sinAviso\(\(\)=>Store\.root\.set\(SYNC_KEYS\[k\],JSON\.stringify\(spValorSeguro\(k,SP\.l\.items\[k\]\.valor\)\)\)\);if\(!cambiadas\.includes\(k\)\)cambiadas\.push\(k\);\}catch\{\}\}/,'f.bajados se escribe en todos los modos');
  assert.doesNotMatch(dp,/if\(modo==='login'\)for\(const k of f\.bajados\)/);
  // fuera de 'login' no se recarga nunca: lo bajado se pone en memoria
  assert.match(dp,/if\(modo!=='login'\|\|acEntradaHecha\(\)\)\{if\(!volver\)try\{sessionStorage\.removeItem\('sync-reload'\);\}catch\{\}if\(cambiadas\.length\)spRehidratar\(cambiadas\);spAvisoDescarte\(\);return;\}/);
});

test('marcas.js: reintento de pendientes sin marcas, pasadas que se reprograman, topes y generación de sesión',()=>{
  const mj=read(MARCAS_JS);
  // pendientes() ya no sale sin MARCAS.ok (los datos personales no tienen otro vigilante) y lo llaman la lectura (finally) y el intervalo de 60 s
  assert.match(mj,/function pendientes\(ya\)\{\s*clearTimeout\(R\.t\);R\.t=0;\s*if\(!SB_USER\)return;/);
  assert.doesNotMatch(mj,/function pendientes\(\)\{\s*if\(!MARCAS\.ok/);
  assert.match(mj,/c=!MARCAS\.ok\?';':\[/,'sin marcas, campaña y personajes siguen con sus intervalos');
  assert.match(mj,/finally\{clearTimeout\(tm\);if\(M\.gen===gen\)\{M\.leyendo=false;try\{pendientes\(\);\}/);
  // corre: un fallo reprograma la pasada con espera creciente; esperar a una pasada colgada se espacia y avisa
  assert.match(mj,/catch\(e\)\{console\.warn\('marcas: pasada',q,e\);[^\n]*\n\s*x\.fallos\+\+;if\(!x\.t\)x\.t=setTimeout\(\(\)=>corre\(q\),espera\(x\.fallos-1\)\);\}/);
  // escala de reintentos única (5 s, 15 s, 60 s y luego cada 60 s), compartida por corre y pendientes; también al volver la red y la pestaña
  assert.match(mj,/const ESPERAS=\[5000,15000,60000\];/);
  assert.match(mj,/const espera=n=>ESPERAS\[Math\.min\(Math\.max\(n,0\),ESPERAS\.length-1\)\];/);
  assert.match(mj,/addEventListener\('online',\(\)=>\{leer\(\);pendientes\(true\);evalua\(\);\}\);/);
  assert.match(mj,/addEventListener\('visibilitychange',\(\)=>\{if\(!document\.hidden\)\{leer\(\);pendientes\(true\);evalua\(\);\}else if\(SB_USER\)pjsRun\(false\);\}\);/);
  assert.match(mj,/if\(\+\+x\.esp===30\)console\.warn\(/);
  assert.match(mj,/x\.t=setTimeout\(\(\)=>corre\(q\),x\.esp>30\?10000:1000\);/);
  assert.match(mj,/catch\(e\)\{if\(v\)x\.volver=true;throw e;\}/,'si falla una pasada «volver», no se pierde');
  // lectura con tope y generación de sesión
  assert.match(mj,/const TOPE_LEER=15000;/);
  assert.match(mj,/new AbortController\(\)/);
  assert.match(mj,/q\.abortSignal\(ac\.signal\)/);
  assert.match(mj,/await Promise\.race\(\[q,tope\]\);/);
  assert.match(mj,/quitaCanal\(\);MARCAS\.ok=false;M\.uid=id;M\.gen\+\+;M\.leyendo=false;/,'sesion reinicia la lectura en curso');
  assert.doesNotMatch(mj,/M\.uid!==uid/);
  // un suscriptor tardío de onAuthStateChange mira la sesión actual (sesion es idempotente)
  assert.match(mj,/SB\.auth\.getSession\(\)/);
  assert.match(mj,/if\(u&&!M\.uid\)sesion\(u\);/);
  assert.equal((mj.match(/onAuthStateChange\(/g)||[]).length,1,'una sola suscripción');
  // un cambio propio solo se ignora si es la versión siguiente (también en vivo)
  assert.match(mj,/if\(mio&&v===\(antes===undefined\?1:antes\+1\)\)return;/);
  assert.doesNotMatch(mj,/mio&&\(vivo\|\|/);
});

test('cerrar sesión sube también lo pendiente de campaña y personajes, sin bloquear',()=>{
  const inv=read('js/servicios/invitaciones-y-acceso.js');
  assert.match(inv,/case 'acout':\{let tm=0;try\{await Promise\.race\(\[Promise\.allSettled\(\[syncPush\(\),scRun\(false\)\]\),new Promise\(ok=>\{tm=setTimeout\(ok,LA_TOPE\);\}\)\]\);\}catch\{\}clearTimeout\(tm\);\}/);
  assert.match(inv,/\n      await SB\.auth\.signOut\(\);/);
});
