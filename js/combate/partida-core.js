
window.Partida=(()=>{
/* Partida sin terminar de un mapa táctico, guardada dentro de un encuentro guardado (PRESETS): campo opcional `partida` del encuentro.
   Puro: no toca el DOM ni el `state` global. Los datos de un mapa tienen la forma de MapasTacticos.CAMPOS (creatures, order, active, turnIdx…).
   Foto: {v:1, ts, nombre, creatures, order, active, turnIdx, round, total, log, ev, factions}. Copia profunda (sin referencias vivas), solo los bandos
   que usan sus criaturas y sin los campos efímeros de las criaturas (los que empiezan por «_», como _init). El registro va del más nuevo al más viejo
   (log() hace unshift), así que «las últimas maxLog» son las primeras.
   Una PERSECUCIÓN en curso (mapa de tipo 'persecucion', estado de js/combate/persecucion-core.js en d.persecucion) usa la misma foto con dos campos más, SOLO en ella:
   tipo:'persecucion' y persecucion:{…} (copia profunda). Un combate no los lleva, así su foto no cambia.
   Si el mapa tenía su PROPIO mapa (campo `mapa` de MapasTacticos: referencia a la imagen, cuadrícula y salidas; nunca la imagen), la foto lo lleva también (campo `mapa`, solo entonces);
   las casillas de las criaturas (`pos`) ya van en sus criaturas.
   Las criaturas que HUYERON del combate (campo `huidas` del mapa, tanda D) van también, en el campo `huidas` de la foto, solo si hay alguna (copia profunda, sin los campos efímeros), y su bando cuenta como usado. */
const V=1,TOPE=300000;
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const arr=x=>Array.isArray(x)?x:[];
const int=(v,a,b,d)=>{v=Math.trunc(Number(v));return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;};
/* hay un combate empezado y sin terminar: criaturas, activo (Terminar y Nuevo encuentro lo apagan; tras cerrar el resumen el registro sigue con sus rondas),
   alguna ronda en el registro y sin resumen de fin */
function enCurso(d){
  return obj(d)&&arr(d.creatures).length>0&&!!d.active&&arr(d.log).some(l=>l&&l.round)&&!d.summary;
}
const FASES_PER=['turnos','cuenta0','alcanzada'];   // en marcha (la pausa «alcanzada» cuenta como en marcha); 'preparada' y 'terminada' no se guardan
/* hay una persecución empezada y sin terminar (con participantes): se guarda y se puede retomar. No hace falta resumen: al terminarla pasa a 'terminada' */
function enCursoPer(d){
  return obj(d)&&obj(d.persecucion)&&FASES_PER.includes(d.persecucion.fase)&&arr(d.creatures).length>0&&!d.summary;
}
const sinEfimeros=c=>{const r={};for(const k of Object.keys(c))if(!k.startsWith('_'))r[k]=c[k];return r;};
function foto(d,factions,{nombre='',ts=Date.now(),maxLog=40}={}){
  d=obj(d)?d:{};
  const per=obj(d.persecucion)&&FASES_PER.includes(d.persecucion.fase)?d.persecucion:null;
  const cs=arr(d.creatures).filter(obj).map(sinEfimeros),hu=arr(d.huidas).filter(obj).map(sinEfimeros),usados=new Set([...cs,...hu].map(c=>c.factionId));
  const p=JSON.parse(JSON.stringify({v:V,ts:int(ts,0,8.64e15,0),nombre:typeof nombre==='string'?nombre:'',creatures:cs,order:arr(d.order),active:!!d.active,
    turnIdx:int(d.turnIdx,0,1e6,0),round:int(d.round,1,1e6,1),total:int(d.total,0,1e9,0),log:arr(d.log).slice(0,Math.max(0,int(maxLog,0,1e6,40))),
    ev:obj(d.ev)?d.ev:null,factions:arr(factions).filter(f=>obj(f)&&usados.has(f.id))}));
  if(per){p.tipo='persecucion';p.persecucion=JSON.parse(JSON.stringify(per));}
  if(obj(d.mapa))p.mapa=JSON.parse(JSON.stringify(d.mapa));
  if(hu.length)p.huidas=JSON.parse(JSON.stringify(hu));
  // tope de tamaño (viaja a la nube con el encuentro): primero se recorta el registro a 10 líneas y, si no basta, se vacía
  if(JSON.stringify(p).length>TOPE)p.log=p.log.slice(0,10);
  if(JSON.stringify(p).length>TOPE)p.log=[];
  return p;
}
// foto saneada (copia superficial de las listas) o null si no vale
function norm(p){
  if(!obj(p)||p.v!==V||!Array.isArray(p.creatures))return null;
  const q={v:V,ts:int(p.ts,0,8.64e15,0),nombre:typeof p.nombre==='string'?p.nombre:'',creatures:p.creatures.filter(obj),order:arr(p.order).filter(x=>typeof x==='string'||typeof x==='number'),
    active:typeof p.active==='boolean'?p.active:false,turnIdx:int(p.turnIdx,0,1e6,0),round:int(p.round,1,1e6,1),total:int(p.total,0,1e9,0),
    log:arr(p.log).filter(obj),ev:obj(p.ev)?p.ev:null,factions:arr(p.factions).filter(f=>obj(f)&&typeof f.id==='string')};
  if(p.tipo==='persecucion'&&obj(p.persecucion)&&FASES_PER.includes(p.persecucion.fase)){q.tipo='persecucion';q.persecucion=p.persecucion;}
  if(obj(p.mapa))q.mapa=p.mapa;   // MapasTacticos.norm lo sanea al retomar
  if(Array.isArray(p.huidas)&&p.huidas.some(obj))q.huidas=p.huidas.filter(obj);   // ídem
  return q;
}
// lo que enseña la lista de partidas para retomar: enemigos = criaturas que no son personajes (sin pcId ni fid) ni de un bando de jugadores
function resumen(p){
  const q=norm(p);if(!q)return null;
  const pc=new Set(q.factions.filter(f=>f.pc).map(f=>f.id));
  const r={ronda:q.round,criaturas:q.creatures.length,enemigos:q.creatures.filter(c=>!c.pcId&&!c.fid&&!pc.has(c.factionId)).length,ts:q.ts,nombre:q.nombre};
  if(q.tipo==='persecucion'){r.tipo='persecucion';r.ronda=int(q.persecucion.ronda,1,1e6,1);r.criaturas=arr(q.persecucion.participantes).length||q.creatures.length;}   // una persecución cuenta sus participantes
  return r;
}
/* la lista `items` de un encuentro guardado a partir de criaturas (la de «Guardar el actual»): solo las que no son personajes ni sus monturas y transportes.
   esPJ(c): el predicado de la app (isPC); sin él, el bando de la criatura con pc */
function itemsDe(creatures,factions,esPJ){
  const F=arr(factions),fac=id=>F.find(f=>f&&f.id===id)||{name:'¿?',color:'#888',pc:false};
  const pj=typeof esPJ==='function'?esPJ:c=>!!fac(c.factionId).pc;
  return arr(creatures).filter(c=>obj(c)&&!c.pcId&&!c.mnt&&!pj(c)).map(c=>{const f=fac(c.factionId);
    return {tpl:c.tpl,name:c.name,fname:f.name,fcolor:f.color,maxHp:c.maxHp,ac:c.ac,initBonus:c.initBonus||0,notes:c.notes||''};});
}
// JSON con las claves ordenadas: la nube (jsonb) no conserva el orden de las claves y así una foto que vuelve igual no cuenta como cambio
function canon(x){
  if(Array.isArray(x))return '['+x.map(v=>v===undefined?'null':canon(v)).join(',')+']';
  if(obj(x))return '{'+Object.keys(x).filter(k=>x[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
  return JSON.stringify(x)??'null';
}
// huella de una foto sin la hora: dos fotos con la misma huella son la misma partida
const huella=p=>{if(!obj(p))return '';const {ts,...r}=p;return canon(r);};
return {V,TOPE,FASES_PER,enCurso,enCursoPer,foto,norm,resumen,itemsDe,canon,huella};
})();
