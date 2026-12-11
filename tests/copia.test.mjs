// Copia de seguridad completa: formato, claves que viajan, validación al restaurar y volcado/restauración del almacén (index.html).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const bloque=id=>PAGE.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1];
const nuevoCopia=()=>{const w={};new Function('window',bloque('copia-core'))(w);return w.Copia;};
// El almacén es el primer <script> sin id de la página: se prueba con un respaldo en memoria
function nuevoStore(inicial={}){
  const m=new Map(Object.entries(inicial)),w={__StoreBackend:{get:k=>m.has(k)?m.get(k):null,set:(k,v)=>m.set(k,v),remove:k=>m.delete(k),keys:()=>[...m.keys()]}};
  const src=PAGE.match(/<script>\s*\/\* Almacenamiento de datos de la app([\s\S]*?)<\/script>/)[0].replace(/^<script>/,'').replace(/<\/script>$/,'');
  new Function('window','localStorage',src)(w,{getItem:()=>null});
  return {Store:w.Store,m};
}
const Copia=nuevoCopia();

test('qué claves viajan en la copia y cuáles no',()=>{
  for(const k of ['fichas-v1','combat-party-v1','camp:c1abc:camp-notes-v1','combat-prefs-v1','camp-notes-v1'])assert.ok(Copia.claveOk(k),k);
  for(const k of ['sb-xyz-auth-token','bloqueo-v1','camp-sync-v1','camp:c1abc:camp-sync-v1','combat-campaigns-v1','__migrado_localstorage','__proto__','a b','','x'.repeat(200),5,'combat-theme','camp:c1abc:combat-theme','pj-sync-v1','pj-companeros-v1'])assert.ok(!Copia.claveOk(k),String(k));
});
test('una copia antigua con el tema guardado (combat-theme) se restaura sin error y el tema se ignora; las nuevas no lo escriben',()=>{
  const vieja=JSON.stringify({formato:'herramientas-del-master/copia',v:1,creada:'2026-01-01T00:00:00.000Z',app:'v1.100',campanas:[{id:'local',nombre:'Mi campaña'}],datos:{'fichas-v1':'[1]','combat-theme':'light','combat-prefs-v1':'{"dist":"m","theme":"light"}'}});
  const r=Copia.leer(vieja);
  assert.ok(r.ok);assert.deepEqual(Object.keys(r.datos).sort(),['combat-prefs-v1','fichas-v1']);assert.equal(r.claves,2);
  const t=Copia.empaquetar({'fichas-v1':'[1]','combat-theme':'dark'},[],Date.UTC(2026,11,4),'v1.134');
  assert.ok(!t.includes('combat-theme'),'la copia nueva escribe el tema');
});
test('empaquetar y leer devuelven lo mismo y dejan fuera lo que no debe viajar',()=>{
  const t=Copia.empaquetar({'fichas-v1':'[1]','bloqueo-v1':'{"pin":1}','sb-a-auth-token':'secreto','camp-sync-v1':'{}','x':5},[{id:'local',nombre:'Mi campaña'},{id:'c1',nombre:'Faro'}],Date.UTC(2026,10,20),'v1.44');
  assert.ok(!t.includes('secreto')&&!t.includes('pin'));
  const r=Copia.leer(t);
  assert.ok(r.ok);assert.deepEqual(r.datos,{'fichas-v1':'[1]'});assert.equal(r.claves,1);assert.deepEqual(r.campanas.map(c=>c.id),['local','c1']);assert.equal(r.creada,Date.UTC(2026,10,20));
});
test('leer rechaza lo que no es una copia y filtra claves malas de una copia manipulada',()=>{
  for(const t of ['no json','{}','{"formato":"otra","v":1,"datos":{}}','{"formato":"herramientas-del-master/copia","v":2,"datos":{}}','{"formato":"herramientas-del-master/copia","v":1,"datos":[]}','null','5'])assert.equal(Copia.leer(t).ok,false,t);
  const r=Copia.leer(JSON.stringify({formato:'herramientas-del-master/copia',v:1,datos:{'fichas-v1':'ok','sb-token':'x','bloqueo-v1':'x','__proto__':'x',malo:5,'a/b':'x'},campanas:[{id:'../x'},{id:'c1',nombre:'A'}]}));
  assert.ok(r.ok);assert.deepEqual(Object.keys(r.datos),['fichas-v1']);assert.deepEqual(r.campanas.map(c=>c.id),['c1']);
});
test('el nombre del archivo lleva fecha, hora y etiqueta',()=>{
  const d=new Date(2026,10,20,9,5,3).getTime();
  assert.equal(Copia.nombre(d),'hdm-copia-2026-11-20_090503.json');assert.equal(Copia.nombre(d,'antes-de-restaurar'),'hdm-copia-2026-11-20_090503-antes-de-restaurar.json');
});
test('el almacén vuelca solo lo propio y de sus campañas',()=>{
  const {Store}=nuevoStore({'fichas-v1':'[1]','camp:ghost:camp-notes-v1':'x'});
  Store.campaigns.rename('local','Mi campaña');   // «local» con nombre: Faro es otra campaña (si no, la adoptaría)
  const id=Store.campaigns.create('Faro');Store.campaigns.select(id);Store.set('camp-notes-v1','{"v":1}');
  const d=Store.dump();
  assert.equal(d.datos['fichas-v1'],'[1]');assert.equal(d.datos['camp:'+id+':camp-notes-v1'],'{"v":1}');
  assert.ok(!('camp:ghost:camp-notes-v1' in d.datos));   // datos de una campaña que ya no existe
  assert.deepEqual(d.campanas.map(c=>c.nombre),['Mi campaña','Faro']);
});
test('restaurar en un dispositivo limpio recrea las campañas y sus datos',()=>{
  const origen=nuevoStore();origen.Store.campaigns.rename('local','Mi campaña');const id=origen.Store.campaigns.create('Faro');origen.Store.campaigns.select(id);origen.Store.set('camp-notes-v1','{"v":1,"items":[]}');origen.Store.root.set('fichas-v1','[{"id":"a"}]');
  const t=Copia.empaquetar(origen.Store.dump().datos,origen.Store.dump().campanas,1,'v');
  const dest=nuevoStore();const r=Copia.leer(t);const n=dest.Store.restore(r.datos,r.campanas);
  assert.ok(n>=2);assert.deepEqual(dest.Store.campaigns.list().map(c=>c.nombre),['Mi campaña','Faro']);
  assert.equal(dest.Store.campaigns.active(),'local');   // no cambia la campaña activa
  assert.equal(dest.Store.root.get('fichas-v1'),'[{"id":"a"}]');
  dest.Store.campaigns.select(id);assert.equal(dest.Store.get('camp-notes-v1'),'{"v":1,"items":[]}');
});
test('la «local» sin nombre viaja con su indicador y restaurar lo respeta; una copia antigua con datos la nombra',()=>{
  // sin campaña: la copia lo dice y, al restaurar en limpio, sigue sin campaña (pero con sus datos)
  const a=nuevoStore();a.Store.set('combat-party-v1','[{"id":"p1"}]');
  const d=a.Store.dump();assert.deepEqual(d.campanas,[{id:'local',nombre:'',sinNombre:true}]);
  const r=Copia.leer(Copia.empaquetar(d.datos,d.campanas,1,'v'));assert.equal(r.campanas[0].sinNombre,true);
  const b=nuevoStore();b.Store.restore(r.datos,r.campanas);
  assert.equal(b.Store.campaigns.sinNombre(),true);assert.equal(b.Store.get('combat-party-v1'),'[{"id":"p1"}]');
  // con nombre: se restaura con él
  a.Store.campaigns.create('La cripta');const d2=a.Store.dump();
  const c=nuevoStore();c.Store.restore(d2.datos,Copia.leer(Copia.empaquetar(d2.datos,d2.campanas,1,'v')).campanas);
  assert.equal(c.Store.campaigns.activeName(),'La cripta');assert.equal(c.Store.get('combat-party-v1'),'[{"id":"p1"}]');
  // copia antigua (sin indicador): «Mi campaña» con datos sí es campaña; sin datos, no
  const e=nuevoStore();e.Store.restore({'camp-notes-v1':'{"v":1,"items":[{"id":"s1"}]}'},[{id:'local',nombre:'Mi campaña'}]);
  assert.equal(e.Store.campaigns.activeName(),'Mi campaña');
  const f=nuevoStore();f.Store.restore({'fichas-v1':'[1]'},[{id:'local',nombre:'Mi campaña'}]);
  assert.equal(f.Store.campaigns.sinNombre(),true);
  // una base ya nombrada aquí no se toca
  const g=nuevoStore();g.Store.campaigns.rename('local','Mía');g.Store.restore({},[{id:'local',nombre:'Otra',sinNombre:false}]);
  assert.equal(g.Store.campaigns.activeName(),'Mía');
});
test('restaurar no escribe en campañas que la copia no declara ni toca la sesión de cuenta',()=>{
  const {Store,m}=nuevoStore({'sb-a-auth-token':'mia'});
  Store.restore({'camp:zzz:camp-notes-v1':'x','sb-a-auth-token':'ajena','combat-campaigns-v1':'{}','fichas-v1':'[]',5:'x'},[]);assert.equal(m.get('sb-a-auth-token'),'mia');assert.ok(!m.has('combat-campaigns-v1')||m.get('combat-campaigns-v1')!=='{}');
  assert.ok(!m.has('camp:zzz:camp-notes-v1'));assert.equal(m.get('fichas-v1'),'[]');
  // lo que filtra Copia.leer protege el token; el almacén solo se fía de lo que ya pasó por ahí
  const r=Copia.leer(JSON.stringify({formato:'herramientas-del-master/copia',v:1,datos:{'sb-a-auth-token':'ajena','fichas-v1':'[]'}}));
  Store.restore(r.datos,r.campanas);assert.equal(m.get('sb-a-auth-token'),'mia');
});

test('la copia conserva el tipo one-shot y el estado cerrado de cada campaña (y nada raro)',()=>{
  const r=Copia.leer(Copia.empaquetar({},[{id:'local',nombre:'A',sinNombre:false},{id:'c1',nombre:'Posada',tipo:'oneshot',estado:'cerrada'},{id:'c2',nombre:'B',tipo:'raro',estado:'x'}],1,'v'));
  assert.deepEqual(r.campanas,[{id:'local',nombre:'A',sinNombre:false},{id:'c1',nombre:'Posada',tipo:'oneshot',estado:'cerrada'},{id:'c2',nombre:'B'}]);
  const origen=nuevoStore();const o=origen.Store.campaigns.create('Base');const p=origen.Store.campaigns.create('Posada',{tipo:'oneshot'});origen.Store.campaigns.setInfo(p,{estado:'cerrada'});
  const d=origen.Store.dump();
  assert.deepEqual(d.campanas.find(c=>c.id===p),{id:p,nombre:'Posada',tipo:'oneshot',estado:'cerrada'});
  assert.equal(o,'local');assert.ok(!('tipo' in d.campanas.find(c=>c.id==='local')),'una campaña abierta normal no lleva tipo ni estado en la copia');
  const dest=nuevoStore();dest.Store.restore(d.datos,Copia.leer(Copia.empaquetar(d.datos,d.campanas,1,'v')).campanas);
  assert.equal(dest.Store.campaigns.tipo(p),'oneshot');assert.equal(dest.Store.campaigns.cerrada(p),true);
});
