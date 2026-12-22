
/* Almacenamiento de datos de la app. Es la única puerta de entrada a los datos persistentes.
   Usa window.__StoreBackend = {get(k)->string|null, set(k,v), remove(k), keys()->string[]} si existe (lo instala WEB_NUBE más abajo;
   los tests de lógica lo simulan) y, si no, localStorage.
   La interfaz es síncrona a propósito: así el resto del código no cambia.
   CAMPAÑAS: los datos de la mesa (SCOPED) se guardan por campaña. La campaña «local» usa las claves de siempre (así los
   datos anteriores siguen donde estaban); las demás usan «camp:<id>:<clave>». Todo lo demás (bestiario propio, tablas,
   módulos, preferencias) es de la persona usuaria y vale para todas las campañas.
   Store.root salta el reparto por campañas (la sincronización de la cuenta trabaja siempre sobre la campaña «local»);
   Store.native es el localStorage del navegador, para las claves de librerías ajenas como supabase-js. */
/* Web alojada (https) y app de escritorio (app://local/index.html): los datos viven solo en la cuenta (Supabase), no en el dispositivo.
   Aquí solo se guardan en sessionStorage, que se vacía al cerrar la pestaña o la app, para sobrevivir a una recarga mientras se trabaja.
   La sesión de la cuenta (supabase-js) sí queda en localStorage para no tener que entrar cada vez.
   http:// (localhost, tools/servir.mjs) y file:// siguen con localStorage SOLO como arnés de desarrollo y de los tests de navegador,
   que siembran ahí sus datos. No es un modo de uso: no hay copia local. */
const WEB_NUBE=typeof location!=='undefined'&&(location.protocol==='https:'||location.protocol==='app:');
/* En la web el navegador solo guarda lo esencial (sessionStorage: sesión y ajustes pequeños). Lo grande (los módulos, varios MB) vive en la
   cuenta (tabla modulos_usuario) y aquí solo en memoria mientras la pestaña está abierta; se vuelve a bajar al entrar. */
if(WEB_NUBE){
  /* sessionStorage solo guarda datos mientras la propia app recarga la página (cambiar de campaña, bajar la cuenta...): lo marca recarga().
     Al abrir la pestaña o refrescarla a mano se vacía, salvo el bloqueo de pantalla y el retorno del inicio de sesión, y todo se baja de la cuenta. */
  try{const interna=sessionStorage.getItem('recarga-interna');sessionStorage.removeItem('recarga-interna');
    if(!interna){const guarda=['bloqueo-v1','oauth-hash'].map(k=>[k,sessionStorage.getItem(k)]);sessionStorage.clear();for(const [k,v] of guarda)if(v!=null)sessionStorage.setItem(k,v);}}catch{}
  const BIG=new Map();
  window.__StoreBackend={
    get:k=>BIG.has(k)?BIG.get(k):sessionStorage.getItem(k),
    set:(k,v)=>{
      if(BIG.has(k)||v.length>300000){BIG.set(k,v);try{sessionStorage.removeItem(k);}catch{}return;}
      try{sessionStorage.setItem(k,v);}catch(e){BIG.set(k,v);}},
    remove:k=>{BIG.delete(k);sessionStorage.removeItem(k);},
    keys:()=>{const o=new Set(BIG.keys());for(let i=0;i<sessionStorage.length;i++)o.add(sessionStorage.key(i));return [...o];}};
}
if(WEB_NUBE)document.documentElement.classList.add('web-nube');
const recarga=()=>{try{sessionStorage.setItem('recarga-interna','1');
    /* web: con la pantalla de carga a la vista, la siguiente sigue donde iba esta (el trazo no vuelve a empezar): ver el script tras #loading en index.html */
    const L=document.getElementById('loading');if(WEB_NUBE&&L&&!L.classList.contains('out')&&document.documentElement.classList.contains('cargando'))sessionStorage.setItem('carga-desde',String(window.__cargaDesde||Date.now()));}catch{}
  location.reload();};   // recarga de la propia app: conserva los datos de la pestaña
window.Store=(()=>{
  const B=window.__StoreBackend||{get:k=>localStorage.getItem(k),set:(k,v)=>localStorage.setItem(k,v),remove:k=>localStorage.removeItem(k),
    keys:()=>{const o=[];for(let i=0;i<localStorage.length;i++)o.push(localStorage.key(i));return o;}};
  const IDX='combat-campaigns-v1',BASE='local',MAX=50;
  const SCOPED=new Set(['combat-tracker-v1','combat-party-v1','combat-presets-v1','camp-notes-v1','camp-sync-v1','camp-fichas-v1','camp-config-v1','camp-grupos-v1','camp-anot-v1','camp-homebrew-v1','camp-tiradas-pub-v1']);   // camp-anot-v1: las anotaciones del máster sobre los mapas (solo máster; ver campana-datos.js). camp-tiradas-pub-v1: las tiradas públicas que el máster de esta campaña enseña a sus jugadores (copia de solo lectura de «pub:tiradas»; el historial propio va en la clave personal combat-tiradas-v1)
  let idx=null;
  /* Avisos de cambio (Store.alCambiar(fn)): cada escritura por set/remove (también Store.root, writeIn y restore) llama a fn(clave, fisica, camp):
     clave = la clave sin el prefijo de campaña, fisica = la clave real del almacén, camp = id de la campaña de la clave ('' si no es de campaña;
     las de mesa sin prefijo son de «local»). La sincronización sube lo editado con estos avisos, sin vigilar por intervalo.
     Store.sinAviso(fn): lo que escribe fn (síncrono) no avisa; lo usa la propia sincronización al poner lo bajado, para no volver a subirlo. */
  const avisos=[];let mudo=0;
  const avisa=f=>{if(mudo||!avisos.length)return;const m=/^camp:([^:]+):(.*)$/.exec(f),k=m?m[2]:f,camp=m?m[1]:SCOPED.has(f)?BASE:'';
    for(const fn of avisos.slice())try{fn(k,f,camp);}catch(e){console.warn('Store.alCambiar',e);}};
  const alCambiar=fn=>{if(typeof fn==='function')avisos.push(fn);return ()=>{const i=avisos.indexOf(fn);if(i>=0)avisos.splice(i,1);};};
  const sinAviso=fn=>{mudo++;try{return fn();}finally{mudo--;}};
  // La campaña «local» es el espacio de siempre. Mientras nadie le ponga nombre (sinNombre:true) no se presenta como campaña: la app funciona
  // igual sobre ella y la primera campaña que se crea la adopta. DEF es el nombre que llevaba por defecto antes de existir el indicador.
  const DEF='Mi campaña';
  const lleno=v=>v==null?false:typeof v==='string'?v.trim()!=='':typeof v==='number'?v!==0:typeof v==='boolean'?v:Array.isArray(v)?v.some(lleno):typeof v==='object'?Object.entries(v).some(([k,x])=>k!=='v'&&lleno(x)):false;   // «v» es la versión del formato, no un dato
  // ¿Hay algo guardado en las claves de mesa de «local»? (get: clave sin prefijo → texto). El combate cuenta si tiene criaturas o está en curso.
  // (las tiradas públicas del máster no hacen de «local» una campaña). Con varios mapas tácticos, también cuentan los que no están en foco (mapasDormidos).
  const conDatos=get=>{for(const k of SCOPED){if(k==='camp-sync-v1'||k==='camp-tiradas-pub-v1')continue;const s=get(k);if(s==null||s==='')continue;let v;try{v=JSON.parse(s);}catch(e){return true;}
    const mtCon=d=>!!d&&typeof d==='object'&&Array.isArray(d.creatures)&&(d.creatures.length>0||!!d.active);
    if(k==='combat-tracker-v1'&&v&&typeof v==='object'&&Array.isArray(v.creatures)?(mtCon(v)||(!!v.mapasDormidos&&typeof v.mapasDormidos==='object'&&Object.values(v.mapasDormidos).some(mtCon))):lleno(v))return true;}return false;};
  const load=()=>{if(idx)return idx;let v=null;try{v=JSON.parse(B.get(IDX)||'null');}catch(e){}
    if(!v||!Array.isArray(v.list)||!v.list.some(c=>c&&c.id===BASE))v={v:1,active:BASE,list:[{id:BASE,nombre:'',creado:Date.now()}].concat((v&&Array.isArray(v.list)?v.list:[]).filter(c=>c&&c.id!==BASE))};
    if(!v.list.some(c=>c.id===v.active))v.active=BASE;
    // Migración (una vez): sin indicador, «local» solo queda sin nombre si conserva el nombre por defecto, no está en la cuenta y no tiene datos
    const b=v.list.find(c=>c.id===BASE);
    if(typeof b.sinNombre!=='boolean'){const n=clean(b.nombre);b.sinNombre=(!n||n===DEF)&&!b.remoto&&!b.rol&&!conDatos(k=>B.get(k));b.nombre=b.sinNombre?'':n||DEF;
      idx=v;try{B.set(IDX,JSON.stringify(v));}catch(e){}}
    // Segunda revisión (una vez, marcador defRev): una «local» que quedó con el nombre por defecto («Mi campaña»), sin cuenta, sin rol y sin
    // ningún dato vuelve a «Sin campaña». Con datos, con otro nombre, en la cuenta o con rol no se toca; después del marcador, nunca más.
    if(!v.defRev){if(b.sinNombre===false&&clean(b.nombre)===DEF&&!b.remoto&&!b.rol&&!conDatos(k=>B.get(k))){b.sinNombre=true;b.nombre='';}
      v.defRev=1;idx=v;try{B.set(IDX,JSON.stringify(v));}catch(e){}}
    return idx=v;};
  const save=()=>{B.set(IDX,JSON.stringify(idx));try{if(typeof WEB_NUBE!=='undefined'&&WEB_NUBE){const a=idx.list.find(c=>c.id===idx.active);if(a&&/^[0-9a-f-]{36}$/.test(a.remoto||''))localStorage.setItem('hdm-ult-camp',a.remoto);}}catch(e){}};   // la web olvida el registro al refrescar: así vuelve a la campaña abierta
  const map=k=>{const a=load().active;return a!==BASE&&SCOPED.has(k)?'camp:'+a+':'+k:k;};
  const clean=n=>String(n==null?'':n).replace(/\s+/g,' ').trim().slice(0,60);
  const campaigns={
    BASE,
    list:()=>load().list.map(c=>({...c})),
    active:()=>load().active,
    activeName:()=>{const c=load().list.find(x=>x.id===load().active);return c&&!c.sinNombre?c.nombre||'':'';},
    // ¿«local» sigue sin nombre (sin ninguna campaña propia de verdad)? Y las campañas que se enseñan como tales
    sinNombre:()=>!!load().list.find(c=>c.id===BASE).sinNombre,
    visibles:()=>load().list.filter(c=>!(c.id===BASE&&c.sinNombre)).map(c=>({...c})),
    // Crear: si «local» sigue sin nombre, la primera campaña la adopta (se le pone el nombre; sus datos se quedan donde están).
    // o.aparte: siempre una campaña nueva (las que llegan de la cuenta no se quedan con «local»)
    // o.tipo: 'oneshot' (campaña de una sola sesión) o 'campana' (por defecto). Toda campaña nace abierta.
    create(n,o){n=clean(n);if(!n)throw new Error('nombre vacío');const b=load().list.find(c=>c.id===BASE),tipo=o&&o.tipo==='oneshot'?'oneshot':'campana';
      if(b.sinNombre&&!(o&&o.aparte)){b.nombre=n;b.sinNombre=false;b.tipo=tipo;b.estado='abierta';save();return BASE;}
      if(idx.list.length>=MAX)throw new Error('demasiadas campañas');
      const id='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);idx.list.push({id,nombre:n,creado:Date.now(),tipo,estado:'abierta'});save();return id;},
    // Tipo (campaña o one-shot) y estado (abierta o cerrada) de una campaña (sin id, la activa). Las guardadas antes de existir valen 'campana' y 'abierta'.
    // El estado lo manda la cuenta (campanas.estado): scRemotas lo trae y setInfo lo guarda aquí. setInfo devuelve si cambió algo.
    tipo:id=>{const c=load().list.find(x=>x.id===(id||load().active));return c&&c.tipo==='oneshot'?'oneshot':'campana';},
    estado:id=>{const c=load().list.find(x=>x.id===(id||load().active));return c&&c.estado==='cerrada'?'cerrada':'abierta';},
    cerrada:id=>campaigns.estado(id)==='cerrada',
    setInfo(id,o){const c=load().list.find(x=>x.id===id);if(!c||!o)return false;let cambio=false,guarda=false;
      if(o.tipo==='oneshot'||o.tipo==='campana'){if((c.tipo==='oneshot'?'oneshot':'campana')!==o.tipo)cambio=true;if(c.tipo!==o.tipo){c.tipo=o.tipo;guarda=true;}}
      if(o.estado==='abierta'||o.estado==='cerrada'){if((c.estado==='cerrada'?'cerrada':'abierta')!==o.estado)cambio=true;if(c.estado!==o.estado){c.estado=o.estado;guarda=true;}}
      if(guarda)save();return cambio;},
    // Lee una clave de otra campaña (solo lectura): el listado global de personajes enseña las copias de todas.
    readIn:(id,k)=>{if(!load().list.some(c=>c.id===id)||!SCOPED.has(k))return null;return B.get(id===BASE?k:'camp:'+id+':'+k);},
    // Escribe una clave de otra campaña sin cambiar de campaña: unir un personaje a otra campaña (o quitarlo de ella) toca su lista de fichas.
    writeIn:(id,k,v)=>{if(!load().list.some(c=>c.id===id)||!SCOPED.has(k))return false;const f=id===BASE?k:'camp:'+id+':'+k;B.set(f,v);avisa(f);return true;},
    // El rol es de cada campaña, no de la cuenta: quien la crea es su máster y quien entra por invitación es jugador. Cualquiera puede ser máster en una y jugador en otra.
    // «Ver como jugador» (solo el máster, solo esta pestaña): la campaña activa se comporta como la vería ese jugador. No toca datos ni sincroniza.
    vista:()=>{try{const o=JSON.parse(sessionStorage.getItem('ver-como-jugador')||'null');return o&&typeof o==='object'?o:null;}catch{return null;}},
    verComo(o){try{if(o)sessionStorage.setItem('ver-como-jugador',JSON.stringify(o));else sessionStorage.removeItem('ver-como-jugador');}catch{}},
    rol:id=>{const c=load().list.find(x=>x.id===(id||load().active));if(c&&c.rol==='jugador')return 'jugador';return campaigns.vista()&&(!id||id===load().active)?'jugador':'master';},
    setRol(id,rol){const c=load().list.find(x=>x.id===id);if(!c||!['master','jugador'].includes(rol))return false;if(rol==='jugador')c.rol='jugador';else delete c.rol;save();return true;},
    remote:id=>{const c=load().list.find(x=>x.id===id);return c&&/^[0-9a-f-]{36}$/.test(c.remoto||'')?c.remoto:'';},
    setRemote(id,uuid){const c=load().list.find(x=>x.id===id);if(!c)return false;if(uuid&&!/^[0-9a-f-]{36}$/.test(uuid))return false;if(uuid)c.remoto=uuid;else delete c.remoto;save();return true;},
    // Borra todo el contenido de una campaña y su vínculo con la cuenta; la local se queda vacía en la lista.
    // Vaciar «local» la devuelve a «Sin campaña» (sin nombre ni rol), como recién estrenada: si no, quedaba en la lista una campaña vacía con su nombre.
    vaciar(id){const c=load().list.find(x=>x.id===id);if(!c)return false;for(const k of SCOPED)B.remove(id===BASE?k:'camp:'+id+':'+k);delete c.remoto;
      if(id===BASE){c.nombre='';c.sinNombre=true;delete c.rol;delete c.tipo;delete c.estado;}save();return true;},
    rename(id,n){n=clean(n);const c=load().list.find(x=>x.id===id);if(!c||!n)return false;c.nombre=n;if(id===BASE)c.sinNombre=false;save();return true;},   // con nombre, «local» ya es una campaña (y no vuelve a quedarse sin él)
    select(id){if(!load().list.some(c=>c.id===id))return false;idx.active=id;save();return true;},
    // La campaña «local» no se borra (es donde viven los datos de siempre y los de la cuenta); las demás sí, con sus datos.
    remove(id){if(id===BASE||!load().list.some(c=>c.id===id))return false;
      const pre='camp:'+id+':';for(const k of (B.keys?B.keys():[]))if(k.startsWith(pre))B.remove(k);
      idx.list=idx.list.filter(c=>c.id!==id);if(idx.active===id)idx.active=BASE;save();return true;},
  };
  // Copia completa: todas las claves de la persona y de sus campañas. La librería de la cuenta (sb-…) no se toca aquí.
  const dump=()=>{const ids=new Set(load().list.map(c=>c.id)),d={};
    for(const k of (B.keys?B.keys():[])){if(k.startsWith('camp:')&&!ids.has(k.split(':')[1]))continue;const v=B.get(k);if(typeof v==='string')d[k]=v;}
    const info=c=>({...(c.tipo==='oneshot'?{tipo:'oneshot'}:{}),...(c.estado==='cerrada'?{estado:'cerrada'}:{})});   // solo lo que no es lo de por defecto (campaña abierta)
    return {datos:d,campanas:load().list.map(c=>c.id===BASE?{id:c.id,nombre:c.nombre,sinNombre:!!c.sinNombre,...info(c)}:{id:c.id,nombre:c.nombre,...info(c)})};};
  // Restaurar: las campañas que falten se crean y lo que traiga la copia sustituye a lo de esas campañas; no se tocan la campaña activa ni los vínculos con la cuenta.
  // «local» solo cambia si aquí sigue sin nombre y en la copia era una campaña (indicador sinNombre:false o, en copias antiguas sin él, nombre propio o datos)
  const restore=(datos,campanas)=>{load();
    for(const c of campanas||[])if(c&&/^[a-z0-9]{1,40}$/i.test(c.id)&&c.id!==BASE&&!idx.list.some(x=>x.id===c.id)&&idx.list.length<MAX)idx.list.push({id:c.id,nombre:clean(c.nombre)||'Campaña',creado:Date.now(),tipo:c.tipo==='oneshot'?'oneshot':'campana',estado:c.estado==='cerrada'?'cerrada':'abierta'});
    {const b=idx.list.find(c=>c.id===BASE),cb=(campanas||[]).find(c=>c&&c.id===BASE);
     if(b.sinNombre&&cb&&cb.sinNombre!==true){const n=clean(cb.nombre);
       if(cb.sinNombre===false||(n&&n!==DEF)||conDatos(k=>datos&&typeof datos[k]==='string'?datos[k]:null)){b.nombre=n||DEF;b.sinNombre=false;
         if(cb.tipo==='oneshot')b.tipo='oneshot';if(cb.estado==='cerrada')b.estado='cerrada';}}}
    save();const ids=new Set(idx.list.map(c=>c.id));let n=0;
    for(const [k,v] of Object.entries(datos||{})){if(typeof v!=='string'||/^(sb-|__)/.test(k)||k===IDX)continue;if(k.startsWith('camp:')&&!ids.has(k.split(':')[1]))continue;B.set(k,v);avisa(k);n++;}
    return n;};
  return{dump,restore,get:k=>B.get(map(k)),set:(k,v)=>{const f=map(k);B.set(f,v);avisa(f);},remove:k=>{const f=map(k);B.remove(f);avisa(f);},
    root:{get:k=>B.get(k),set:(k,v)=>{B.set(k,v);avisa(k);},remove:k=>{B.remove(k);avisa(k);}},
    alCambiar,sinAviso,
    native:{get:k=>localStorage.getItem(k),set:(k,v)=>localStorage.setItem(k,v)},
    campaigns};})();
