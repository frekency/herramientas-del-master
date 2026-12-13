import './invitaciones-y-acceso.js';
import {toast} from '../vistas/combate.js';
import {lsGet,lsSet,MKEY,MOD_TYPES} from './modulos.js';
import {_set_syncBusy,_set_syncT,acStatus,canon,hsh,lastRaw,lsRaw,SB,SB_USER,scClone,SYNC_KEYS,SYNC_META,syncBusy,syncT} from './campanas-cuentas-y-sincronizacion.js';
import {recargaArr} from './invitaciones-y-acceso.js';
/* ---------- datos personales con control de versiones ----------
   Cada bloque (bestiario propio, tablas, módulos, preferencias, grupo, encuentros, fichas libres y combate) es una fila de datos_usuario
   con versión del servidor. Se usa el mismo motor que la campaña: lo que no se ha tocado aquí sigue a la cuenta, lo tocado aquí se sube si
   la cuenta no se movió, y si se movieron los dos manda la cuenta. Necesita supabase/versiones.sql;
   sin él se sigue con el sistema antiguo. */
const SPKEY='combat-sync-v2';
const SP_NOM={tracker:'Combate en curso',bestiario:'Bestiario propio',grupo:'Grupo de personajes',encuentros:'Encuentros guardados',tablas:'Tablas',modulos:'Módulos',preferencias:'Preferencias',fichas:'Fichas libres'};
const SP={l:Sincro.vacio(),base:false,v2:null,busy:false,disp:{}};
const spDisp=()=>window.__AppShell?'escritorio':'web';
function spLoad(){try{const o=JSON.parse(Store.root.get(SPKEY)||'null');SP.l=Sincro.norm(o&&o.l);SP.base=!!(o&&o.base);SP.disp=(o&&o.disp&&typeof o.disp==='object')?o.disp:{};}catch{SP.l=Sincro.vacio();SP.base=false;SP.disp={};}}
function spSave(){try{Store.root.set(SPKEY,JSON.stringify({l:SP.l,base:SP.base,disp:SP.disp}));}catch{}}
async function spProbar(){
  if(SP.v2!==null)return SP.v2;
  try{const {error}=await SB.from('datos_usuario').select('version,dispositivo').limit(1);SP.v2=!error;}catch{SP.v2=false;}
  if(SP.v2)spLoad();
  return SP.v2;
}
/* Los módulos de la cuenta no pisan a los de este dispositivo si estos tienen más o están más revisados: se unen. */
const modPeso=md=>MOD_TYPES.reduce((n,[k])=>n+(md[k]||[]).length*2+(md[k]||[]).filter(x=>x&&!x.pend).length,0);
function spValorSeguro(k,valor){
  if(k!=='modulos'||!valor||!Array.isArray(valor.list))return valor;
  try{const loc=JSON.parse(lsRaw(MKEY)||'null');if(!loc||!Array.isArray(loc.list))return valor;
    const out={...valor,list:[...valor.list]};
    for(const m of loc.list){const i=out.list.findIndex(x=>x&&x.id===m.id);if(i<0)out.list.push(m);else if(modPeso(m)>modPeso(out.list[i]))out.list[i]=m;}
    return out;}catch{return valor;}
}
function spSnapshot(){const m={};for(const [cl,k] of Object.entries(SYNC_KEYS)){const raw=lsRaw(k);if(raw==null)continue;try{m[cl]=JSON.parse(raw);}catch{}}return m;}
async function spEscribir(u){
  const fila={valor:u.valor,dispositivo:spDisp()};
  if(u.base===0){
    const {data,error}=await SB.from('datos_usuario').insert({clave:u.clave,...fila}).select('version').single();
    if(error){if(error.code==='23505')return {ok:false};throw error;}
    return {ok:true,version:data.version};
  }
  const {data,error}=await SB.from('datos_usuario').update(fila).eq('user_id',SB_USER.id).eq('clave',u.clave).eq('version',u.base).select('version');
  if(error)throw error;
  return data&&data.length?{ok:true,version:data[0].version}:{ok:false};   // 0 filas = otro dispositivo se adelantó
}
/* modo 'login': lee todo, trae lo nuevo de la cuenta y recarga la página si cambió algo. Resto de modos: solo sube lo tocado aquí
   (nunca cambia datos que la página ya tiene en memoria, para no pisar lo que se está editando). */
async function spRun(modo){
  if(SP.busy||!SB_USER)return;
  if(typeof navigator!=='undefined'&&navigator.onLine===false)return;
  SP.busy=true;const cambiadas=[];
  try{
    if(modo==='login')spLoad();
    const ahora=Date.now(),snap=spSnapshot();let l=SP.l;
    for(const k of Object.keys(l.items))if(!(k in SYNC_KEYS))delete l.items[k];   // claves que ya no van aquí (las fichas: tabla personajes) se olvidan sin subirlas
    for(const [cl,v] of Object.entries(snap)){const it=l.items[cl];if(!it||it.del||canon(it.valor)!==canon(v)){const r=Sincro.editar(l,cl,scClone(v),ahora);if(r.ok)l=r.l;}}
    SP.l=l;for(const [cl,k] of Object.entries(SYNC_KEYS))lastRaw[cl]=lsRaw(k);   // el vigilante de cambios compara contra esto
    for(let vuelta=0;vuelta<4;vuelta++){
      const {data,error}=await SB.from('datos_usuario').select('clave,valor,version,actualizado,dispositivo').limit(50);
      if(error)throw error;
      let remoto={};
      for(const r of data)if(r.clave in SYNC_KEYS){remoto[r.clave]={valor:r.valor,version:r.version,actualizado:Date.parse(r.actualizado)||0,borrado:false};SP.disp[r.clave]=r.dispositivo||'';}
      if(modo==='login'&&WEB_NUBE&&!SP.base){   // en la web no hay datos propios: al empezar, lo de la cuenta es lo correcto
        for(const [cl,x] of Object.entries(remoto)){SP.l.items[cl]={valor:x.valor,bv:x.version,mod:x.actualizado,dirty:false,del:false};cambiadas.push(cl);}
        SP.base=true;
      }
      if(modo!=='login')remoto=Object.fromEntries(Object.entries(remoto).filter(([k])=>{const it=SP.l.items[k];return it&&it.dirty;}));
      const f=Sincro.fusionar(SP.l,remoto,Date.now(),{incremental:modo!=='login'});
      SP.l=f.l;
      if(modo==='login')for(const k of f.bajados){try{Store.root.set(SYNC_KEYS[k],JSON.stringify(spValorSeguro(k,SP.l.items[k].valor)));if(!cambiadas.includes(k))cambiadas.push(k);}catch{}}
      let rechazo=false;
      for(const u of f.subir){const w=await spEscribir(u);if(w.ok){SP.l=Sincro.confirmar(SP.l,{clave:u.clave,version:w.version});SP.disp[u.clave]=spDisp();}else rechazo=true;}
      spSave();
      if(!rechazo)break;
    }
    spSave();
    acStatus('Guardado en tu cuenta a las '+new Date().toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'}));
  }catch(err){acStatus('No se ha podido sincronizar tus datos: '+(err&&err.message||err));}
  finally{SP.busy=false;}
  if(!cambiadas.length){try{sessionStorage.removeItem('sync-reload');}catch{}}   // sin cambios, se libera el aviso para que la próxima bajada sí recargue
  else{let otra=false;try{otra=!!sessionStorage.getItem('sync-reload');sessionStorage.removeItem('sync-reload');}catch{}
    if(!otra){try{sessionStorage.setItem('sync-reload','1');}catch{}recargaArr();}}
}
/* Web, en la carga que sigue a la recarga del arranque (acFresca): la cuenta se bajó hace un momento y lo bajado sigue en la pestaña. Deja el
   mismo estado que syncPull (control de versiones, vigilante de cambios) sin volver a pedirlo. false si el registro de versiones no está (no se
   guardó o no cupo en la pestaña): entonces hay que hacer la bajada normal. */
function spFresca(){
  spLoad();if(!SP.base)return false;
  SP.v2=true;for(const [cl,k] of Object.entries(SYNC_KEYS))lastRaw[cl]=lsRaw(k);   // el vigilante de cambios compara contra esto
  try{sessionStorage.removeItem('sync-reload');}catch{}   // como una bajada sin cambios: la próxima que traiga algo sí recarga
  acStatus('Guardado en tu cuenta a las '+new Date().toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'}));
  startSync();return true;
}
const spNombre=k=>T(SP_NOM[k]||'Datos');
const spCuando=t=>t?new Date(t).toLocaleString():'—';
// Sincronización (sistema antiguo, sin versiones; solo si no está aplicado supabase/versiones.sql): una fila por clave de localStorage. Se compara por contenido (no por texto: la base de datos reordena las claves).
async function syncPull(){
  acStatus('Sincronizando…');
  if(await spProbar()){await spRun('login');startSync();return;}   // con versiones.sql: control de versiones
  const {data,error}=await SB.from('datos_usuario').select('clave,valor');
  if(error){acStatus('No se ha podido leer tu cuenta: '+error.message);return;}
  const meta=lsGet(SYNC_META)||{},same=meta.user===SB_USER.id;meta.user=SB_USER.id;if(!same||!meta.h)meta.h={};
  if(!data.length){lsSet(SYNC_META,meta);await syncPush(true);startSync();toast('Tus datos de este navegador se han guardado en tu cuenta');return;}
  const srv=Object.fromEntries(data.map(r=>[r.clave,r.valor]));
  const preferLocal=!WEB_NUBE&&!same&&Object.values(SYNC_KEYS).some(k=>lsRaw(k))&&!(await Dlg.si(T('Tu cuenta ya tiene datos guardados.\n\nElige qué versión es la correcta: la de tu cuenta, o la de este navegador.'),{aceptar:T('Usar la de mi cuenta'),cancelar:T('Guardar la de este navegador')}));
  let changed=false;
  for(const[cl,k] of Object.entries(SYNC_KEYS)){
    const raw=lsRaw(k);let loc=null;try{loc=raw==null?null:JSON.parse(raw);}catch{}
    const hl=loc==null?null:hsh(canon(loc)),hs=cl in srv?hsh(canon(srv[cl])):null;
    if(hl===hs){meta.h[cl]=hs;continue;}
    if(hs===null||preferLocal||(same&&hl!==null&&hl!==meta.h[cl]&&hs===meta.h[cl]))continue;   // se sube lo de aquí
    try{Store.root.set(k,JSON.stringify(srv[cl]));meta.h[cl]=hs;changed=true;}catch{}
  }
  lsSet(SYNC_META,meta);
  let again=false;try{again=!!sessionStorage.getItem('sync-reload');sessionStorage.removeItem('sync-reload');}catch{}
  if(changed&&!again){try{sessionStorage.setItem('sync-reload','1');}catch{}recarga();return;}
  await syncPush(preferLocal);startSync();
}
async function syncPush(all=false){
  if(!SB_USER)return;
  if(SP.v2)return spRun('bg');const meta=lsGet(SYNC_META)||{};const rows=[],hs={};
  for(const[cl,k] of Object.entries(SYNC_KEYS)){
    const raw=lsRaw(k);lastRaw[cl]=raw;if(raw==null)continue;let v;try{v=JSON.parse(raw);}catch{continue;}
    const c=hsh(canon(v));if(all||c!==meta.h?.[cl]){rows.push({user_id:SB_USER.id,clave:cl,valor:v,actualizado:new Date().toISOString()});hs[cl]=c;}
  }
  if(!rows.length){acStatus('Todo guardado en tu cuenta');return;}
  acStatus('Guardando…');
  const {error}=await SB.from('datos_usuario').upsert(rows);
  if(error){acStatus('No se ha podido guardar en tu cuenta: '+error.message);return;}
  const m2=lsGet(SYNC_META)||{};m2.user=SB_USER.id;m2.h={...(m2.h||{}),...hs};lsSet(SYNC_META,m2);
  acStatus('Guardado en tu cuenta a las '+new Date().toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'}));
}
function startSync(){
  clearInterval(syncT);
  _set_syncT(setInterval(()=>{if(!SB_USER||syncBusy)return;if(Object.entries(SYNC_KEYS).some(([cl,k])=>lsRaw(k)!==lastRaw[cl])){_set_syncBusy(true);syncPush().finally(()=>{_set_syncBusy(false);});}},4000));
}
addEventListener('visibilitychange',()=>{if(document.hidden&&SB_USER&&!syncBusy)syncPush();});
let spVisto=0;addEventListener('visibilitychange',()=>{if(!document.hidden&&SB_USER&&SP.v2&&Date.now()-spVisto>15000){spVisto=Date.now();spRun('login');}});   // al volver a la app (móvil en segundo plano) se baja lo nuevo de la cuenta
addEventListener('online',()=>{if(SB_USER&&!syncBusy)syncPush();});   // al volver internet, lo editado sin conexión se sube ya

export {SPKEY,SP_NOM,SP,spDisp,spLoad,spSave,spProbar,modPeso,spValorSeguro,spSnapshot,spEscribir,spRun,spFresca,spNombre,spCuando,syncPull,syncPush,startSync,spVisto};
