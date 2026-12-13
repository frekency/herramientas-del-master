
window.MapasTacticos=(()=>{
/* Varios mapas tácticos a la vez (combates; más adelante, persecuciones). Puro: no toca el DOM ni el `state` global; muta el objeto que recibe.
   El estado raíz `s` es el mapa EN FOCO con su forma de siempre (creatures, order, active, turnIdx…). En la raíz se añaden:
   mapasTacticos: [{id,nombre,tipo:'combate',mesa:'sigue'|'fija',ventana:1..8,capa,encId}] en orden de pestaña (incluye el que está en foco).
   encId: id del encuentro guardado (PRESETS) donde se guarda su partida sin terminar (js/servicios/partida-encuentro.js), o null
   mapaFoco: id del mapa en foco · mapasDormidos: {[id]:{creatures,order,active,turnIdx,round,total,log,summary,ev,expanded}} de los demás.
   Lo compartido (factions, skipDead, hpMode…) queda en la raíz. Invariante: cada criatura (id) y cada personaje (fid) en un solo mapa.
   Campo opcional de cada criatura: origen {tipo:'mapa'|'persecucion', id, nombre, ts}, de dónde viene si la han movido (marca visible «De: …»). `mover` lo pone,
   lo quita si vuelve a ese mapa, y `quitarOrigen` lo borra a mano. Una criatura sin el campo (datos antiguos) no lleva marca. Las persecuciones usarán la misma forma. */
const CAMPOS=['creatures','order','active','turnIdx','round','total','log','summary','ev','expanded'];
const TIPOS=['combate'],MESAS=['sigue','fija'],MAX_MAPAS=12,ORIGENES=['mapa','persecucion'];
const int=(v,a,b,d=0)=>{v=Math.trunc(Number(v));return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;};
const txt=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';
const idOk=x=>typeof x==='string'&&/^[a-z0-9]{1,24}$/i.test(x);
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const nombreDe=t=>t==='combate'?'Combate':'Mapa';
/* origen de una criatura saneado, o null si no vale. `aqui`: el mapa donde está ahora (una marca «viene de este mismo mapa» no tiene sentido y se quita) */
function normOrigen(o,aqui){
  if(!obj(o)||!ORIGENES.includes(o.tipo))return null;
  const id=idOk(o.id)?o.id:null,nombre=txt(o.nombre,60);
  if(o.tipo==='mapa'&&(!id||id===aqui))return null;
  if(!id&&!nombre)return null;
  return {tipo:o.tipo,id,nombre,ts:int(o.ts,0,8.64e15,0)};
}
// el nombre con que se enseña un origen: el actual del mapa si todavía existe (por si lo renombraron), si no el que se guardó
function nombreOrigen(s,o){
  if(!obj(o))return '';
  if(o.tipo==='mapa'&&Array.isArray(s.mapasTacticos)){const m=s.mapasTacticos.find(x=>x&&x.id===o.id);if(m&&m.nombre)return m.nombre;}
  return txt(o.nombre,60);
}
// los datos de un mapa vacío (ev con la misma forma que Eventos.crear([]))
const vacio=()=>({creatures:[],order:[],active:false,turnIdx:0,round:1,total:0,log:[],summary:null,
  ev:{lista:[],hecho:{},descartado:{},retorno:{},pend:[],reloj:{acum:0,corre:false,desde:0}},expanded:null});
// id nuevo que no choca con ninguno de `usados` (pestañas y datos dormidos)
function nuevoId(usados){let id;do id='m'+Math.random().toString(36).slice(2,9);while(usados.has(id));return id;}
const usadosDe=s=>new Set([...(Array.isArray(s.mapasTacticos)?s.mapasTacticos.map(m=>m&&m.id):[]),...Object.keys(obj(s.mapasDormidos)?s.mapasDormidos:{})]);
const meta=(id,m={})=>({id,nombre:txt(m.nombre,60)||nombreDe(TIPOS.includes(m.tipo)?m.tipo:'combate'),tipo:TIPOS.includes(m.tipo)?m.tipo:'combate',
  mesa:MESAS.includes(m.mesa)?m.mesa:'sigue',ventana:int(m.ventana,1,8,1),capa:txt(m.capa,60)||null,encId:idOk(m.encId)?m.encId:null});
// cada campo que falta o no encaja vuelve al valor de un mapa vacío (mismo criterio que load() de la app)
function rellenar(d){
  const e=vacio();
  for(const k of CAMPOS){if(e[k]===null){if(d[k]===undefined)d[k]=null;}
    else if(Array.isArray(e[k])!==Array.isArray(d[k])||typeof e[k]!==typeof d[k]||(typeof e[k]==='object'&&!d[k]))d[k]=e[k];}
  return d;
}
const datos=(s,id)=>id===s.mapaFoco?s:(obj(s.mapasDormidos)&&obj(s.mapasDormidos[id])?s.mapasDormidos[id]:null);
const existe=(s,id)=>Array.isArray(s.mapasTacticos)&&s.mapasTacticos.some(m=>m.id===id);
const asegurar=s=>{if(!Array.isArray(s.mapasTacticos)||!existe(s,s.mapaFoco)||!obj(s.mapasDormidos))norm(s);};
// orden sin repetidos ni ausentes, conservando a quien tiene el turno (como fixOrder)
function arreglarOrden(d){
  const ids=new Set(d.creatures.map(c=>c.id)),curId=d.order[d.turnIdx],vistos=new Set();
  d.order=d.order.filter(id=>ids.has(id)&&!vistos.has(id)&&vistos.add(id));
  for(const c of d.creatures)if(!vistos.has(c.id)){vistos.add(c.id);d.order.push(c.id);}
  const i=d.order.indexOf(curId);
  d.turnIdx=i>=0?i:Math.max(0,Math.min(int(d.turnIdx,0,1e6,0),d.order.length-1));
}
// mismo criterio que cmpInit de la app; los bandos son los de la raíz (comunes a todos los mapas)
function comparador(s){
  const fac=id=>(Array.isArray(s.factions)?s.factions:[]).find(f=>f&&f.id===id)||{pc:false};
  return (a,b)=>(b.init??-99)-(a.init??-99)||(b.initBonus||0)-(a.initBonus||0)||(fac(b.factionId).pc-fac(a.factionId).pc);
}

/* Idempotente. Migra un estado sin mapas a uno solo ('m1'), rellena lo que falte, quita criaturas repetidas entre mapas
   (se queda la primera: primero el mapa en foco y luego los demás en orden de pestaña) y deja mapaFoco válido. */
function norm(s){
  if(!obj(s))return s;
  const dorm=obj(s.mapasDormidos)?s.mapasDormidos:{};
  let lista=[];const vistos=new Set(),usados=usadosDe(s);
  for(const m of Array.isArray(s.mapasTacticos)?s.mapasTacticos:[]){
    if(!obj(m))continue;const id=idOk(m.id)&&!vistos.has(m.id)?m.id:nuevoId(usados);
    vistos.add(id);usados.add(id);lista.push(meta(id,m));}
  if(!lista.length){lista=[meta('m1',{nombre:'Combate',tipo:'combate'})];s.mapaFoco='m1';}
  // datos dormidos sin pestaña: se adoptan (no se pierden criaturas); los del mapa en foco mandan en la raíz
  for(const k of Object.keys(dorm))if(!lista.some(m=>m.id===k)&&idOk(k)&&obj(dorm[k]))lista.push(meta(k,{}));
  if(!lista.some(m=>m.id===s.mapaFoco)){
    const libre=lista.find(m=>!obj(dorm[m.id]));
    if(libre)s.mapaFoco=libre.id;else{const id=nuevoId(usados);lista.push(meta(id,{}));s.mapaFoco=id;}}
  const nuevos={};
  for(const m of lista)if(m.id!==s.mapaFoco)nuevos[m.id]=obj(dorm[m.id])?dorm[m.id]:{};
  // una ventana de mesa solo la fija un mapa: si dos la reclaman, el primero (por pestaña) se queda y los demás vuelven a «sigue»
  const fijadas=new Set();for(const m of lista){if(m.mesa!=='fija')continue;if(fijadas.has(m.ventana))m.mesa='sigue';else fijadas.add(m.ventana);}
  s.mapasTacticos=lista;s.mapasDormidos=nuevos;
  rellenar(s);for(const k in nuevos)rellenar(nuevos[k]);
  // unicidad de criaturas (id) y personajes (fid) entre mapas
  const ids=new Set(),fids=new Set();
  for(const id of [s.mapaFoco,...lista.map(m=>m.id).filter(x=>x!==s.mapaFoco)]){
    const d=datos(s,id),fidsAqui=new Set();
    d.creatures=d.creatures.filter(c=>{
      if(!obj(c)||ids.has(c.id)||(c.fid!=null&&fids.has(c.fid)))return false;
      ids.add(c.id);if(c.fid!=null)fidsAqui.add(c.fid);
      if('origen' in c){const o=normOrigen(c.origen,id);if(o)c.origen=o;else delete c.origen;}
      return true;});
    for(const f of fidsAqui)fids.add(f);
    arreglarOrden(d);}
  return s;
}
function crear(s,{tipo='combate',nombre}={}){
  asegurar(s);
  if(!TIPOS.includes(tipo))return {ok:false,error:'tipo no válido'};
  if(s.mapasTacticos.length>=MAX_MAPAS)return {ok:false,error:'demasiados mapas'};
  const id=nuevoId(usadosDe(s)),n=s.mapasTacticos.filter(m=>m.tipo===tipo).length;
  s.mapasTacticos.push(meta(id,{tipo,nombre:txt(nombre,60)||(nombreDe(tipo)+(n?' '+(n+1):''))}));
  s.mapasDormidos[id]=vacio();
  return {ok:true,id};
}
function renombrar(s,id,nombre){
  asegurar(s);const m=s.mapasTacticos.find(x=>x.id===id);
  if(!m)return {ok:false,error:'mapa inexistente'};
  const n=txt(nombre,60);if(!n)return {ok:false,error:'nombre vacío'};
  m.nombre=n;return {ok:true};
}
/* Ajuste de mesa de un mapa: 'sigue' (las ventanas muestran el combate en foco) o 'fija' en una ventana de 1 a 8 (su orden va solo a ella).
   Una ventana solo la puede fijar un mapa a la vez: si está ocupada no se cambia nada y se devuelve quién la tiene (por). Al volver a 'sigue' se conserva la ventana elegida. */
function ajustarMesa(s,id,{mesa,ventana}={}){
  asegurar(s);const m=s.mapasTacticos.find(x=>x.id===id);
  if(!m)return {ok:false,error:'mapa inexistente'};
  if(!MESAS.includes(mesa))return {ok:false,error:'ajuste no válido'};
  if(mesa==='sigue'){m.mesa='sigue';return {ok:true};}
  const n=Number.isInteger(ventana)&&ventana>=1&&ventana<=8?ventana:null;
  if(n==null)return {ok:false,error:'ventana no válida'};
  const otro=s.mapasTacticos.find(x=>x.id!==id&&x.mesa==='fija'&&x.ventana===n);
  if(otro)return {ok:false,error:'ventana ocupada',por:otro.id};
  m.mesa='fija';m.ventana=n;return {ok:true};
}
// intercambia los campos del mapa en foco con los del elegido (se mueven referencias, no se copian listas)
function enfocar(s,id){
  asegurar(s);
  if(id===s.mapaFoco)return {ok:true,cambiado:false};
  const d=existe(s,id)?s.mapasDormidos[id]:null;if(!d)return {ok:false,error:'mapa inexistente'};
  const sale={};for(const k of CAMPOS){sale[k]=s[k]===undefined?null:s[k];s[k]=d[k];}
  delete s.mapasDormidos[id];s.mapasDormidos[s.mapaFoco]=sale;s.mapaFoco=id;
  return {ok:true,cambiado:true};
}
/* Pasa criaturas de un mapa a otro conservando el objeto entero (iniciativa, PG, condiciones, usos, fid…).
   Origen activo: misma lógica que «sale del combate» (si se va quien tiene el turno, lo toma quien queda en su sitio, o el primero si era el último).
   Destino activo: cada una entra en su puesto según la iniciativa (como addCreature) sin quitar el turno a quien lo tiene; sin iniciativa queda
   pendiente (init null) al final. Destino inactivo: se reordena entero por iniciativa (como sortInto).
   El nombre no cambia; la criatura queda marcada con su origen (el mapa del que viene, el último), salvo que vuelva al mapa del que venía: entonces se le quita. `ahora`: la hora de la marca (para pruebas). */
function mover(s,{desde,hasta,ids,ahora}={}){
  asegurar(s);
  if(!existe(s,desde)||!existe(s,hasta))return {ok:false,error:'mapa inexistente'};
  if(!Array.isArray(ids))return {ok:false,error:'sin criaturas'};
  if(desde===hasta)return {ok:true,movidos:[],ignorados:[...ids]};
  const o=datos(s,desde),d=datos(s,hasta),cmp=comparador(s),movidos=[],ignorados=[];
  const ts=int(ahora??Date.now(),0,8.64e15,0),nomDesde=s.mapasTacticos.find(m=>m.id===desde).nombre;
  for(const cid of ids){
    const c=o.creatures.find(x=>x.id===cid);
    if(!c||movidos.includes(cid)){ignorados.push(cid);continue;}
    // sale del origen
    const i=o.order.indexOf(cid),curId=o.order[o.turnIdx];
    o.creatures=o.creatures.filter(x=>x!==c);if(i>=0)o.order.splice(i,1);
    if(o.active){if(curId===cid)o.turnIdx=i<0||i>=o.order.length?0:i;else o.turnIdx=Math.max(0,o.order.indexOf(curId));}
    else o.turnIdx=Math.max(0,Math.min(o.turnIdx,o.order.length-1));
    // entra en el destino, con la marca de de dónde viene (o sin ella si vuelve al mapa del que venía)
    if(c.origen&&c.origen.tipo==='mapa'&&c.origen.id===hasta)delete c.origen;
    else c.origen={tipo:'mapa',id:desde,nombre:nomDesde,ts};
    d.creatures.push(c);
    if(d.active){
      const cur=d.order[d.turnIdx];
      if(c.init==null){c.init=null;d.order.push(cid);}
      else{const get=id=>d.creatures.find(x=>x.id===id);
        let pos=d.order.findIndex(id=>cmp(c,get(id))<0);if(pos<0)pos=d.order.length;d.order.splice(pos,0,cid);}
      d.turnIdx=cur===undefined?0:d.order.indexOf(cur);}
    movidos.push(cid);}
  if(movidos.length&&!d.active)d.order=[...d.creatures].sort(cmp).map(c=>c.id);
  return {ok:true,movidos,ignorados};
}
/* Quita varias criaturas de un mapa (`d`: el raíz o uno dormido) de una vez, SIN tocar `d`: devuelve {creatures, order, turnIdx, expanded, quitadas} para que quien llama lo aplique
   (la app lo hace en un solo paso de deshacer). Mismo criterio que «sale del combate» de una en una: con el combate empezado, si se va quien tiene el turno lo toma la primera que
   quede detrás de él en el orden (la primera de todas si era el final de la lista); si no, sigue teniéndolo la misma criatura. Sin empezar, turnIdx solo se recorta.
   Los ids que no existen se ignoran; `quitadas` son los objetos de las criaturas quitadas, en el orden de iniciativa; `expanded` pasa a null si era una de ellas. */
function quitarCriaturas(d,ids){
  const cr=Array.isArray(d&&d.creatures)?d.creatures:[],ord=Array.isArray(d&&d.order)?d.order:[],pedidas=new Set(Array.isArray(ids)?ids:[]);
  const fuera=new Set(cr.filter(c=>pedidas.has(c.id)).map(c=>c.id));
  const creatures=cr.filter(c=>!fuera.has(c.id)),order=ord.filter(id=>!fuera.has(id));
  const rango=id=>{const i=ord.indexOf(id);return i<0?ord.length:i;};
  const quitadas=cr.filter(c=>fuera.has(c.id)).sort((a,b)=>rango(a.id)-rango(b.id));
  let t=int(d&&d.turnIdx,0,1e6,0);
  if(d&&d.active&&ord[t]!==undefined){
    const cur=ord[t];
    t=fuera.has(cur)?ord.slice(0,t).filter(id=>!fuera.has(id)).length:order.indexOf(cur);
    if(t>=order.length)t=0;
  }
  t=Math.max(0,Math.min(t,order.length-1));
  const expanded=d&&d.expanded!=null&&!fuera.has(d.expanded)?d.expanded:null;
  return {creatures,order,turnIdx:t,expanded,quitadas};
}
// quita la marca de origen de una criatura (en el mapa que sea): {ok,mapa} o {ok:false} si no existe o no la llevaba
function quitarOrigen(s,idCriatura){
  asegurar(s);
  const m=buscar(s,idCriatura);if(m==null)return {ok:false,error:'criatura inexistente'};
  const c=datos(s,m).creatures.find(x=>x.id===idCriatura);
  if(!c.origen)return {ok:false,error:'sin marca de origen'};
  delete c.origen;return {ok:true,mapa:m};
}
// cierra un mapa (nunca el único); sus criaturas pasan a `destino` o se descartan si no hay
function cerrar(s,id,{destino}={}){
  asegurar(s);
  if(!existe(s,id))return {ok:false,error:'mapa inexistente'};
  if(s.mapasTacticos.length<2)return {ok:false,error:'es el único mapa'};
  if(destino!=null&&(destino===id||!existe(s,destino)))return {ok:false,error:'destino no válido'};
  let movidos=[];
  if(destino!=null)movidos=mover(s,{desde:id,hasta:destino,ids:datos(s,id).creatures.map(c=>c.id)}).movidos;
  if(id===s.mapaFoco){const l=s.mapasTacticos,i=l.findIndex(m=>m.id===id);enfocar(s,destino??(l[i+1]||l[i-1]).id);}
  delete s.mapasDormidos[id];s.mapasTacticos=s.mapasTacticos.filter(m=>m.id!==id);
  return {ok:true,foco:s.mapaFoco,movidos};
}
// todas las criaturas de todos los mapas, en orden de pestaña: [{mapa,criatura}]
function criaturas(s){
  asegurar(s);const r=[];
  for(const m of s.mapasTacticos)for(const c of datos(s,m.id).creatures)r.push({mapa:m.id,criatura:c});
  return r;
}
function buscar(s,idCriatura){
  asegurar(s);
  for(const m of s.mapasTacticos)if(datos(s,m.id).creatures.some(c=>c.id===idCriatura))return m.id;
  return null;
}
const activos=s=>{asegurar(s);return s.mapasTacticos.filter(m=>datos(s,m.id).active).map(m=>m.id);};
const hayActivo=s=>activos(s).length>0;
const resumen=s=>{asegurar(s);return s.mapasTacticos.map(m=>{const d=datos(s,m.id);
  return {id:m.id,nombre:m.nombre,tipo:m.tipo,activo:!!d.active,ronda:d.round,n:d.creatures.length,enFoco:m.id===s.mapaFoco};});};
// problemas de coherencia (no corrige nada; para tests y migración)
function verificar(s){
  const p=[];
  if(!obj(s))return ['estado no válido'];
  const lista=Array.isArray(s.mapasTacticos)?s.mapasTacticos:null,dorm=obj(s.mapasDormidos)?s.mapasDormidos:null;
  if(!lista||!lista.length)p.push('no hay mapas');
  if(!dorm)p.push('faltan los mapas dormidos');
  const vistos=new Set();
  for(const m of lista||[]){
    if(!obj(m)||!idOk(m.id)){p.push('id de mapa no válido');continue;}
    if(vistos.has(m.id))p.push(`mapa repetido: ${m.id}`);vistos.add(m.id);
    if(m.id!==s.mapaFoco&&!(dorm&&obj(dorm[m.id])))p.push(`mapa sin datos: ${m.id}`);}
  const vent=new Set();
  for(const m of lista||[]){if(!obj(m)||m.mesa!=='fija')continue;if(vent.has(m.ventana))p.push(`ventana fijada por dos mapas: ${m.ventana}`);vent.add(m.ventana);}
  if(!vistos.has(s.mapaFoco))p.push(`foco inexistente: ${s.mapaFoco}`);
  for(const k of Object.keys(dorm||{})){if(!vistos.has(k))p.push(`datos sin mapa: ${k}`);else if(k===s.mapaFoco)p.push(`el mapa en foco también está dormido: ${k}`);}
  const ids=new Map(),fids=new Map();
  for(const id of vistos){
    const d=id===s.mapaFoco?s:dorm&&dorm[id];if(!obj(d))continue;
    if(!Array.isArray(d.creatures)){p.push(`mapa sin criaturas: ${id}`);continue;}
    for(const c of d.creatures){if(!obj(c))continue;
      if(ids.has(c.id))p.push(`criatura repetida: ${c.id} (${ids.get(c.id)} y ${id})`);else ids.set(c.id,id);
      if(c.fid!=null){if(fids.has(c.fid)&&fids.get(c.fid)!==id)p.push(`personaje repetido: ${c.fid} (${fids.get(c.fid)} y ${id})`);else fids.set(c.fid,id);}}}
  return p;
}
return {CAMPOS,TIPOS,MAX_MAPAS,ORIGENES,vacio,norm,crear,renombrar,ajustarMesa,enfocar,cerrar,mover,quitarCriaturas,quitarOrigen,nombreOrigen,criaturas,buscar,activos,hayActivo,resumen,verificar};
})();
