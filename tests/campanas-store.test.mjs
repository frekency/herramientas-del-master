// Lógica de campañas de Store (index.html): se ejecuta el bloque real contra un almacenamiento simulado.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const BLOQUE=PAGE.match(/window\.Store=\(\(\)=>\{[\s\S]*?\}\)\(\);/)[0];

function nuevo(inicial={},backend){
  const datos=new Map(Object.entries(inicial));
  const localStorage={getItem:k=>datos.has(k)?datos.get(k):null,setItem:(k,v)=>datos.set(k,String(v)),removeItem:k=>datos.delete(k),
    get length(){return datos.size;},key:i=>[...datos.keys()][i]??null};
  const window={};if(backend)window.__StoreBackend=backend;
  new Function('window','localStorage',BLOQUE)(window,localStorage);
  return {Store:window.Store,datos};
}
const T='combat-tracker-v1',P='combat-party-v1',E='combat-presets-v1',B='combat-bestiary-v1';

test('sin campañas creadas, todo funciona como antes (clave «local» = claves de siempre)',()=>{
  const {Store,datos}=nuevo({[T]:'{"a":1}'});
  assert.equal(Store.campaigns.active(),'local');
  assert.equal(Store.get(T),'{"a":1}');
  Store.set(P,'[1]');assert.equal(datos.get(P),'[1]');
  assert.deepEqual(Store.campaigns.list().map(c=>c.id),['local']);
});

// Nombra «local» (deja de estar sin nombre) para probar varias campañas de verdad
const conBase=(o={},n='Mi campaña')=>{const r=nuevo(o);r.Store.campaigns.rename('local',n);return r;};

test('instalación nueva: no hay campaña por defecto; «local» queda sin nombre y sin presentarse como campaña',()=>{
  const {Store,datos}=nuevo();
  assert.equal(Store.campaigns.active(),'local');
  assert.equal(Store.campaigns.sinNombre(),true);
  assert.equal(Store.campaigns.activeName(),'');
  assert.deepEqual(Store.campaigns.visibles(),[]);
  assert.deepEqual(Store.campaigns.list().map(c=>c.id),['local']);
  assert.equal(JSON.parse(datos.get('combat-campaigns-v1')).list[0].sinNombre,true,'el indicador se guarda en el índice');
  assert.ok(!datos.has(T)&&!datos.has(P),'no escribe en claves de datos');
});

test('la primera campaña creada adopta «local» con sus datos (no crea otra); las siguientes son nuevas',()=>{
  const {Store,datos}=nuevo();
  Store.set(P,'[1]');                                   // algo preparado sin campaña
  const id=Store.campaigns.create('La cripta');
  assert.equal(id,'local');assert.equal(Store.campaigns.sinNombre(),false);
  assert.deepEqual(Store.campaigns.list().map(c=>c.nombre),['La cripta']);
  assert.equal(Store.campaigns.activeName(),'La cripta');assert.equal(Store.get(P),'[1]');assert.equal(datos.get(P),'[1]');
  assert.ok(![...datos.keys()].some(k=>k.startsWith('camp:')),'no mueve datos');
  const otra=Store.campaigns.create('Otra');
  assert.notEqual(otra,'local');assert.deepEqual(Store.campaigns.visibles().map(c=>c.nombre),['La cripta','Otra']);
  // recargar conserva el estado
  const b=nuevo(Object.fromEntries(datos));assert.equal(b.Store.campaigns.sinNombre(),false);assert.equal(b.Store.campaigns.list()[0].nombre,'La cripta');
  // borrar (vaciar) la adoptada la devuelve a «Sin campaña»: sin nombre, sin rol y fuera de las visibles; las demás siguen
  Store.campaigns.setRol('local','jugador');
  Store.campaigns.vaciar('local');assert.equal(Store.campaigns.sinNombre(),true);assert.equal(Store.campaigns.list()[0].nombre,'');assert.equal(Store.campaigns.list()[0].rol,undefined);
  assert.deepEqual(Store.campaigns.visibles().map(c=>c.nombre),['Otra']);
  const c=nuevo(Object.fromEntries(datos));assert.equal(c.Store.campaigns.sinNombre(),true);assert.deepEqual(c.Store.campaigns.visibles().map(x=>x.nombre),['Otra']);
});

test('las campañas que llegan de la cuenta (aparte) no adoptan «local»',()=>{
  const {Store}=nuevo();
  const id=Store.campaigns.create('De la cuenta',{aparte:true});
  assert.notEqual(id,'local');assert.equal(Store.campaigns.sinNombre(),true);
  assert.deepEqual(Store.campaigns.visibles().map(c=>c.id),[id]);
});

test('migración de un índice antiguo: con datos o con nombre propio, «local» sigue siendo una campaña; vacía y con el nombre por defecto, no',()=>{
  const viejo=n=>JSON.stringify({v:1,active:'local',list:[{id:'local',nombre:n,creado:1}]});
  for(const [ini,sin] of [
    [{'combat-campaigns-v1':viejo('Mi campaña')},true],
    [{'combat-campaigns-v1':viejo('Mi campaña'),[T]:JSON.stringify({creatures:[],round:0,active:false,factions:[{id:'f',n:'Enemigos'}]})},true],   // combate vacío
    [{'combat-campaigns-v1':viejo('Mi campaña'),'camp-config-v1':'{}','camp-notes-v1':'{"v":1,"items":[]}'},true],
    [{'combat-campaigns-v1':viejo('Mi campaña'),'camp-notes-v1':'{"v":1,"items":[{"id":"s1"}]}'},false],
    [{'combat-campaigns-v1':viejo('Mi campaña'),[P]:'[{"id":"p1","n":"Ana"}]'},false],
    [{'combat-campaigns-v1':viejo('Mi campaña'),'camp-fichas-v1':'[{"id":"c1"}]'},false],
    [{'combat-campaigns-v1':viejo('Mi campaña'),'camp-homebrew-v1':'{"reglas":[{"n":"x"}]}'},false],
    [{'combat-campaigns-v1':viejo('Mi campaña'),[T]:JSON.stringify({creatures:[{id:'a'}]})},false],
    [{'combat-campaigns-v1':viejo('La mesa del jueves')},false],
    [{'combat-campaigns-v1':JSON.stringify({v:1,active:'local',list:[{id:'local',nombre:'Mi campaña',remoto:'11111111-1111-4111-8111-111111111111'}]})},false],
    [{[P]:'[{"id":"p1"}]'},false],                       // datos de antes de que existiera el índice
  ]){
    const {Store,datos}=nuevo(ini),antes=Object.fromEntries([...datos].filter(([k])=>k!=='combat-campaigns-v1'));
    assert.equal(Store.campaigns.sinNombre(),sin,JSON.stringify(ini));
    if(!sin)assert.ok(Store.campaigns.activeName().length>0);else assert.equal(Store.campaigns.activeName(),'');
    assert.deepEqual(Object.fromEntries([...datos].filter(([k])=>k!=='combat-campaigns-v1')),antes,'la migración no escribe en claves de datos');
    // idempotente: una segunda carga no cambia el indicador aunque cambien los datos
    datos.set(P,sin?'[{"id":"x"}]':'[]');
    const b=nuevo(Object.fromEntries(datos));assert.equal(b.Store.campaigns.sinNombre(),sin);
  }
  // el caso típico: «Mi campaña» con datos se ve con su nombre
  const {Store}=nuevo({'combat-campaigns-v1':viejo('Mi campaña'),'camp-notes-v1':'{"v":1,"items":[{"id":"s1"}]}'});
  assert.equal(Store.campaigns.activeName(),'Mi campaña');assert.deepEqual(Store.campaigns.visibles().map(c=>c.nombre),['Mi campaña']);
});

test('segunda revisión (defRev): «Mi campaña» vacía que quedó con nombre desaparece una sola vez; con datos no se toca',()=>{
  const idx=(b,extra={})=>JSON.stringify({v:1,active:'local',...extra,list:[{id:'local',creado:1,...b}]});
  // el caso del navegador del Sr. Soto: índice ya migrado (sinNombre:false), nombre por defecto, sin cuenta, sin rol y sin datos
  {const {Store,datos}=nuevo({'combat-campaigns-v1':idx({nombre:'Mi campaña',sinNombre:false})});
   assert.equal(Store.campaigns.sinNombre(),true);assert.equal(Store.campaigns.activeName(),'');assert.deepEqual(Store.campaigns.visibles(),[]);
   const g=JSON.parse(datos.get('combat-campaigns-v1'));assert.equal(g.defRev,1,'el marcador se guarda');assert.equal(g.list[0].nombre,'');
   // si luego la nombra «Mi campaña» a propósito (o crea otra), una segunda carga ya no la oculta
   Store.campaigns.create('Mi campaña');assert.equal(Store.campaigns.activeName(),'Mi campaña');
   const b=nuevo(Object.fromEntries(datos));assert.equal(b.Store.campaigns.sinNombre(),false);assert.deepEqual(b.Store.campaigns.visibles().map(c=>c.nombre),['Mi campaña']);}
  // con datos en las claves de mesa de «local», nunca se toca
  for(const dat of [{[P]:'[{"id":"p1","n":"Ana"}]'},{'camp-notes-v1':'{"v":1,"items":[{"id":"s1"}]}'},{[T]:JSON.stringify({creatures:[{id:'a'}]})}]){
    const {Store,datos}=nuevo({'combat-campaigns-v1':idx({nombre:'Mi campaña',sinNombre:false}),...dat}),antes=JSON.stringify([...datos].filter(([k])=>k!=='combat-campaigns-v1'));
    assert.equal(Store.campaigns.sinNombre(),false,JSON.stringify(dat));assert.deepEqual(Store.campaigns.visibles().map(c=>c.nombre),['Mi campaña']);
    assert.equal(JSON.stringify([...datos].filter(([k])=>k!=='combat-campaigns-v1')),antes,'no escribe en claves de datos');}
  // con otro nombre, en la cuenta o con rol de jugador tampoco
  for(const b of [{nombre:'La mesa del jueves',sinNombre:false},{nombre:'Mi campaña',sinNombre:false,remoto:'11111111-1111-4111-8111-111111111111'},{nombre:'Mi campaña',sinNombre:false,rol:'jugador'}])
    assert.equal(nuevo({'combat-campaigns-v1':idx(b)}).Store.campaigns.sinNombre(),false,JSON.stringify(b));
  // con el marcador ya puesto, no vuelve a actuar aunque esté vacía
  assert.equal(nuevo({'combat-campaigns-v1':idx({nombre:'Mi campaña',sinNombre:false},{defRev:1})}).Store.campaigns.sinNombre(),false);
});

test('cada campaña tiene sus propios datos de mesa; el resto es común',()=>{
  const {Store,datos}=conBase({[T]:'local',[B]:'bestiario'});
  const id=Store.campaigns.create('La Mina Perdida');Store.campaigns.select(id);
  assert.equal(Store.get(T),null,'la campaña nueva no hereda el combate de otra');
  Store.set(T,'mina');Store.set(P,'[2]');Store.set(E,'[3]');
  assert.equal(datos.get(`camp:${id}:${T}`),'mina');
  assert.equal(datos.get(T),'local','no pisa la campaña local');
  assert.equal(Store.get(B),'bestiario','el bestiario es común a todas');
  Store.set(B,'nuevo');Store.campaigns.select('local');assert.equal(Store.get(B),'nuevo');
  assert.equal(Store.get(T),'local');
});

test('Store.root ignora la campaña activa (la sincronización de cuenta trabaja sobre «local»)',()=>{
  const {Store}=conBase({[T]:'local'});
  Store.campaigns.select(Store.campaigns.create('Otra'));
  assert.equal(Store.get(T),null);assert.equal(Store.root.get(T),'local');
  Store.root.set(T,'cambiado');Store.campaigns.select('local');assert.equal(Store.get(T),'cambiado');
});

test('la selección persiste al recargar la página',()=>{
  const a=conBase();const id=a.Store.campaigns.create('Persistente');a.Store.campaigns.select(id);a.Store.set(T,'x');
  const b=nuevo(Object.fromEntries(a.datos));
  assert.equal(b.Store.campaigns.active(),id);assert.equal(b.Store.get(T),'x');
  assert.equal(b.Store.campaigns.activeName(),'Persistente');
});

test('borrar una campaña borra sus datos, no los de las demás; «local» no se puede borrar',()=>{
  const {Store,datos}=conBase({[T]:'local'});
  const a=Store.campaigns.create('A'),b=Store.campaigns.create('B');
  Store.campaigns.select(a);Store.set(T,'a');Store.campaigns.select(b);Store.set(T,'b');
  assert.equal(Store.campaigns.remove(a),true);
  assert.ok(![...datos.keys()].some(k=>k.startsWith(`camp:${a}:`)),'quedan datos de A');
  assert.equal(datos.get(`camp:${b}:${T}`),'b');
  assert.equal(Store.campaigns.remove('local'),false);assert.equal(datos.get(T),'local');
  assert.equal(Store.campaigns.remove(b),true);       // era la activa
  assert.equal(Store.campaigns.active(),'local');assert.equal(Store.get(T),'local');
  assert.equal(Store.campaigns.remove('noexiste'),false);
});

test('nombres: se limpian, no pueden quedar vacíos y se pueden cambiar (también el de «local»)',()=>{
  const {Store}=conBase();
  assert.throws(()=>Store.campaigns.create('   '));
  const id=Store.campaigns.create('  Muchos    espacios  ');
  assert.equal(Store.campaigns.list().find(c=>c.id===id).nombre,'Muchos espacios');
  assert.equal(Store.campaigns.create('x'.repeat(200)).length>0,true);
  assert.equal(Store.campaigns.list().at(-1).nombre.length,60);
  assert.equal(Store.campaigns.rename(id,''),false);assert.equal(Store.campaigns.rename(id,'Nuevo'),true);
  assert.equal(Store.campaigns.rename('local','Mi mesa'),true);
  assert.equal(Store.campaigns.list()[0].nombre,'Mi mesa');
  assert.equal(Store.campaigns.select('noexiste'),false);
});

test('límite de campañas',()=>{
  const {Store}=conBase();
  for(let i=0;i<49;i++)Store.campaigns.create('c'+i);   // 49 + «local» = 50
  assert.throws(()=>Store.campaigns.create('una más'),/demasiadas/);
});

test('un índice de campañas dañado no rompe la página ni pierde los datos de «local»',()=>{
  for(const roto of ['{no es json','null','{"list":"x"}','{"active":"zzz","list":[{"id":"zzz","nombre":"Sin local"}]}']){
    const {Store}=nuevo({'combat-campaigns-v1':roto,[T]:'datos'});
    assert.equal(Store.campaigns.active(),'local',roto);assert.equal(Store.get(T),'datos',roto);
    assert.ok(Store.campaigns.list().some(c=>c.id==='local'));
    assert.equal(Store.campaigns.sinNombre(),false,'con datos, la base recreada es una campaña con nombre: '+roto);assert.equal(Store.campaigns.activeName(),'Mi campaña');
    assert.equal(nuevo({'combat-campaigns-v1':roto}).Store.campaigns.sinNombre(),true,'sin datos, sin nombre: '+roto);
  }
});

test('funciona con un backend distinto (el de escritorio con SQLite)',()=>{
  const m=new Map();
  const be={get:k=>m.has(k)?m.get(k):null,set:(k,v)=>void m.set(k,v),remove:k=>void m.delete(k),keys:()=>[...m.keys()]};
  const {Store}=nuevo({},be);Store.campaigns.rename('local','Mi campaña');
  const id=Store.campaigns.create('Escritorio');Store.campaigns.select(id);Store.set(T,'sqlite');
  assert.equal(m.get(`camp:${id}:${T}`),'sqlite');
  Store.campaigns.remove(id);assert.ok(![...m.keys()].some(k=>k.startsWith('camp:')));
});

test('Store.native usa el localStorage del navegador aunque haya otro backend',()=>{
  const be={get:()=>null,set(){},remove(){},keys:()=>[]};
  const {Store,datos}=nuevo({'sb-abc-auth-token':'jwt'},be);
  assert.equal(Store.native.get('sb-abc-auth-token'),'jwt');assert.equal(Store.get('sb-abc-auth-token'),null);
});

test('las claves por campaña son las de la mesa y las claves de Supabase son válidas',()=>{
  const scoped=BLOQUE.match(/SCOPED=new Set\(\[([^\]]*)\]\)/)[1].match(/combat-[\w-]+/g).sort();
  assert.deepEqual(scoped,[E,P,T].sort());
  // El formato camp:<id>:<clave> cabe en datos_campana (clave ~ ^[a-z0-9][a-z0-9._:-]{0,79}$)
  const {Store,datos}=conBase();const id=Store.campaigns.create('x');Store.campaigns.select(id);Store.set(T,'1');
  const k=[...datos.keys()].find(x=>x.startsWith('camp:'));assert.match(k,/^camp:[a-z0-9]+:combat-[a-z-]+-v1$/);
});

test('el rol es de cada campaña: quien la crea es máster y puede ser jugador en otra',()=>{
  const {Store}=conBase();
  const mia=Store.campaigns.create('La mía'),ajena=Store.campaigns.create('La de otro');
  assert.equal(Store.campaigns.rol('local'),'master');assert.equal(Store.campaigns.rol(mia),'master');   // por defecto, máster
  assert.equal(Store.campaigns.setRol(ajena,'jugador'),true);
  Store.campaigns.select(ajena);assert.equal(Store.campaigns.rol(),'jugador');
  Store.campaigns.select(mia);assert.equal(Store.campaigns.rol(),'master');                              // la misma persona, otro rol
  assert.equal(Store.campaigns.setRol(ajena,'admin'),false);assert.equal(Store.campaigns.setRol('nada','jugador'),false);
  assert.equal(Store.campaigns.setRol(ajena,'master'),true);assert.equal(Store.campaigns.rol(ajena),'master');
  assert.equal(Store.campaigns.rol('no-existe'),'master');
});

test('vaciar deja la campaña «local» sin datos ni vínculo con la cuenta, y no toca a las demás',()=>{
  const {Store,datos}=nuevo({[T]:'{"a":1}',[P]:'[1]','camp-notes-v1':'{"items":[1]}'});
  const id=Store.campaigns.create('Otra');Store.campaigns.select(id);Store.set(P,'[2]');Store.campaigns.select('local');
  Store.campaigns.setRemote('local','11111111-1111-1111-1111-111111111111');
  assert.ok(Store.campaigns.vaciar('local'));
  assert.equal(datos.has(T),false);assert.equal(datos.has(P),false);assert.equal(datos.has('camp-notes-v1'),false);
  assert.equal(Store.campaigns.remote('local'),'');
  assert.equal(datos.get('camp:'+id+':'+P),'[2]');            // la otra campaña sigue intacta
  assert.deepEqual(Store.campaigns.list().map(c=>c.id).sort(),['local',id].sort());   // «local» no sale de la lista
  assert.equal(Store.campaigns.vaciar('no-existe'),false);
});

test('one-shots y campañas cerradas: tipo y estado en el índice, con «campaña abierta» por defecto',()=>{
  const {Store,datos}=nuevo({'combat-campaigns-v1':JSON.stringify({v:1,active:'local',defRev:1,list:[{id:'local',nombre:'Vieja',creado:1,sinNombre:false},{id:'cvieja',nombre:'Sin tipo',creado:2}]})});
  // las guardadas antes de existir el tipo y el estado valen campaña abierta
  assert.equal(Store.campaigns.tipo('cvieja'),'campana');assert.equal(Store.campaigns.estado('cvieja'),'abierta');assert.equal(Store.campaigns.cerrada('cvieja'),false);
  assert.equal(Store.campaigns.tipo(),'campana','sin id, la activa');
  // crear: por defecto campaña; con {tipo:'oneshot'}, one-shot. Las dos nacen abiertas y se guardan en el índice
  const c=Store.campaigns.create('La cripta'),o=Store.campaigns.create('Noche en la posada',{tipo:'oneshot'});
  assert.equal(Store.campaigns.tipo(c),'campana');assert.equal(Store.campaigns.tipo(o),'oneshot');assert.equal(Store.campaigns.estado(o),'abierta');
  const idx=JSON.parse(datos.get('combat-campaigns-v1'));
  assert.deepEqual([idx.list.find(x=>x.id===o).tipo,idx.list.find(x=>x.id===o).estado],['oneshot','abierta']);
  assert.equal(idx.list.find(x=>x.id===c).tipo,'campana');
  assert.equal(Store.campaigns.create('Raro',{tipo:'otro'})&&Store.campaigns.tipo(Store.campaigns.list().at(-1).id),'campana','un tipo desconocido es campaña');
  // setInfo: guarda lo que manda la cuenta y dice si cambió algo
  assert.equal(Store.campaigns.setInfo(o,{estado:'cerrada'}),true);assert.equal(Store.campaigns.cerrada(o),true);
  assert.equal(Store.campaigns.setInfo(o,{tipo:'oneshot',estado:'cerrada'}),false,'sin cambios');
  assert.equal(Store.campaigns.setInfo(o,{estado:'rara'}),false,'un estado desconocido no se guarda');assert.equal(Store.campaigns.cerrada(o),true);
  assert.equal(Store.campaigns.setInfo('cvieja',{tipo:'campana',estado:'abierta'}),false,'lo mismo que el valor por defecto no es un cambio');
  assert.equal(JSON.parse(datos.get('combat-campaigns-v1')).list.find(x=>x.id==='cvieja').estado,'abierta','pero queda guardado');
  assert.equal(Store.campaigns.setInfo(o,{estado:'abierta'}),true);assert.equal(Store.campaigns.cerrada(o),false);
  assert.equal(Store.campaigns.setInfo('no-existe',{estado:'cerrada'}),false);
});

test('one-shot: la «local» sin nombre lo adopta y vaciarla le quita tipo y estado',()=>{
  const {Store}=nuevo();
  const id=Store.campaigns.create('Una noche',{tipo:'oneshot'});
  assert.equal(id,'local');assert.equal(Store.campaigns.tipo('local'),'oneshot');
  Store.campaigns.setInfo('local',{estado:'cerrada'});
  assert.ok(Store.campaigns.vaciar('local'));
  assert.equal(Store.campaigns.tipo('local'),'campana');assert.equal(Store.campaigns.estado('local'),'abierta');
});
