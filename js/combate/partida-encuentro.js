import './combate-cronica.js';   // cadena de evaluación (js/main.js): va tras combate-cronica y antes de arranque
import {uid} from '../nucleo/utilidades-iniciales.js';
import {save,state} from './estado-combate.js';
import {commit,isPC,mtDatos} from './combate.js';
import {mtEnfocar} from './mapas-tacticos.js';
import {esJug} from '../nucleo/jugador.js';
import {PARTY,PRESETS,presetsIndividuales,presetsIndividualesGuarda,savePresets} from '../compendio/conjuros-datos.js';
import {PJC,pjCargado,pjLoad} from '../personajes/personajes-motor.js';
/* ---------- partida sin terminar guardada en un encuentro (tanda 1: datos y lógica) ----------
   Cada mapa táctico con un combate en curso (Partida.enCurso) guarda sola una foto (Partida.foto) en el campo `partida` de un encuentro guardado
   (PRESETS), que ya viaja a la nube con los demás encuentros: el meta del mapa apunta a él con encId. Si el mapa no tenía encuentro, se crea uno
   con auto:true (temporal: se borra al terminar el combate); uno hecho a mano solo pierde la `partida`. Un encuentro con partida cuyo encId no es de
   ningún mapa de aquí (otro dispositivo, o un mapa cerrado sin terminar) es una partida para retomar: no se toca.
   save() llama a partidaProgramar: como mucho una pasada cada PARTIDA_MS, y en el acto al ocultar o dejar la página. Solo el máster.
   Encuentros individuales (los de la campaña «local», presetsIndividuales, vistos desde otra campaña): sus partidas también se listan para retomar
   (origen:'individual'). Una PERSECUCIÓN en marcha (mapa de tipo 'persecucion') se guarda y se retoma igual: su foto lleva tipo y persecucion (Partida.enCursoPer) y al
   retomarla vuelve como mapa de persecución. Al retomar una, primero se ADOPTA en la campaña activa y solo si el retomar sale bien: la temporal (auto) se mueve con su
   id (sale de «local» y entra en PRESETS); la hecha a mano se copia a PRESETS como temporal con id nuevo y la de «local» pierde solo su `partida`.
   Así partidaSincroniza sigue trabajando solo con PRESETS y nunca escribe en «local» durante el juego. Si el mismo combate sigue abierto en el
   otro dispositivo (en «local») y se retoma aquí, son dos copias que divergen (gana la última escritura): se acepta. */
// var (no const/let): save() de estado-combate.js, que va antes en la cadena, puede llamar a partidaProgramar antes de que este módulo se evalúe
var PARTIDA_MS=2000,pTimer=null,pSync=false;
const fechaCorta=(t=Date.now())=>new Date(t).toLocaleString('es-ES',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
// el nombre del encuentro nuevo: el del mapa y, si ya hay un encuentro que se llama igual, con la fecha
function partidaNombre(n){
  const base=String(n||'').trim()||'Combate',l=base.toLowerCase();
  return PRESETS.some(p=>p&&typeof p.n==='string'&&p.n.toLowerCase()===l)?base+' · '+fechaCorta():base;
}
/* Pone al día las partidas de los mapas de este estado. Idempotente: solo guarda encuentros (savePresets) o el combate (save, una vez) si algo cambió de verdad.
   Devuelve true si cambió algo. */
function partidaSincroniza(){
  if(!state||!Array.isArray(state.mapasTacticos)||esJug())return false;
  let cambioP=false,cambioS=false;const vistos=new Set();
  pSync=true;
  try{
    for(const m of state.mapasTacticos){
      const d=m.id===state.mapaFoco?state:(state.mapasDormidos||{})[m.id];if(!d)continue;
      if(m.encId&&vistos.has(m.encId)){m.encId=null;cambioS=true;}   // dos mapas con el mismo encuentro: el segundo se suelta (y tendrá el suyo)
      let p=m.encId?PRESETS.find(x=>x&&x.id===m.encId):null;
      if(m.tipo==='persecucion'?Partida.enCursoPer(d):Partida.enCurso(d)){
        const items=Partida.itemsDe(d.creatures,state.factions,isPC);
        if(!p){p={id:uid(),n:partidaNombre(m.nombre),items,eventos:[],auto:true};PRESETS.push(p);m.encId=p.id;cambioP=cambioS=true;}
        vistos.add(p.id);
        // la huella no cuenta la hora ni el orden de las claves: si no cambia, la foto guardada no se toca (el reloj de eventos y cada clic llaman a save())
        const f=Partida.foto(d,state.factions,{nombre:m.nombre});   // una persecución lleva además tipo y persecucion
        if(Partida.huella(f)!==Partida.huella(p.partida)){p.partida=f;cambioP=true;}
        if(p.auto&&Partida.canon(p.items)!==Partida.canon(items)){p.items=items;cambioP=true;}
      }else if(m.encId){
        if(p){if(p.auto){PRESETS.splice(PRESETS.indexOf(p),1);cambioP=true;}else if('partida' in p){delete p.partida;cambioP=true;}}
        m.encId=null;cambioS=true;
      }
    }
  }finally{pSync=false;}
  if(cambioP)savePresets();
  if(cambioS){pSync=true;try{save();}finally{pSync=false;}}   // el encId del meta va con el combate; sin volver a programar otra pasada
  return cambioP||cambioS;
}
function partidaVuelca(){
  if(pTimer==null)return false;
  clearTimeout(pTimer);pTimer=null;
  try{return partidaSincroniza();}catch(e){console.warn('partida',e);return false;}
}
// no se reinicia con cada save(): con guardados seguidos la pasada sale igual a los PARTIDA_MS del primero
function partidaProgramar(){
  if(pSync||pTimer!=null)return;
  pTimer=setTimeout(partidaVuelca,PARTIDA_MS);
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')partidaVuelca();});
addEventListener('pagehide',partidaVuelca);
// los encuentros con una partida válida, para la lista de «Retomar» (tanda 2): los de la campaña y después los individuales (un individual con el
// mismo id que uno de la campaña no cuenta: manda el de la campaña)
const partidasPendientes=()=>{
  const de=(p,origen)=>({preset:p,resumen:Partida.resumen(p.partida),origen});
  return [...PRESETS.filter(p=>p&&Partida.norm(p.partida)).map(p=>de(p,'campana')),
    ...presetsIndividuales().filter(p=>Partida.norm(p.partida)&&!PRESETS.some(x=>x&&x.id===p.id)).map(p=>de(p,'individual'))];
};
/* Retoma la partida de un encuentro. Si ya hay un mapa con ella, solo lo enfoca. Si no, la pone en el mapa en foco si está vacío o en un mapa nuevo
   (un solo paso de deshacer). Las criaturas (id) y personajes (fid) que ya están en otro mapa no se traen (descartadas). Los PG de los personajes
   salen de su ficha o del grupo de ahora: una foto vieja no pisa lo que haya pasado después. Un id que no está en PRESETS pero sí entre los
   individuales se adopta primero (ver la cabecera); entonces devuelve también adoptado:true e id (el del encuentro ya en PRESETS). */
function partidaRetomar(presetId){
  if(esJug())return {ok:false,motivo:'jugador',descartadas:0};
  clearTimeout(pTimer);pTimer=null;partidaSincroniza();   // al día antes de mirar qué mapa tiene qué encuentro (p. ej. el mapa en foco recién terminado suelta el suyo)
  if(presetId&&!PRESETS.some(x=>x&&x.id===presetId)){const ind=presetsIndividuales().find(x=>x.id===presetId);if(ind)return partidaAdopta(ind);}
  return partidaRetomarYa(presetId);
}
/* adoptar un individual: entra en PRESETS solo mientras se intenta; si el retomar no sale, se quita sin haberse guardado y «local» no cambia */
function partidaAdopta(ind){
  if(!Partida.norm(ind.partida))return {ok:false,motivo:'sin_partida',descartadas:0};
  const p=ind.auto?ind:{id:uid(),n:ind.n,items:ind.items,eventos:Array.isArray(ind.eventos)?ind.eventos:[],auto:true,partida:ind.partida};
  PRESETS.push(p);
  let r=null;
  try{r=partidaRetomarYa(p.id);}
  finally{if(!r||!r.ok){const i=PRESETS.indexOf(p);if(i>=0)PRESETS.splice(i,1);}}
  if(!r.ok)return r;
  savePresets();   // la pasada final de partidaRetomarYa solo guarda si la foto cambió: el encuentro adoptado se guarda siempre
  // «local» se relee ahora (otra pestaña puede haberlo cambiado); si ya no lo tiene, nada que hacer
  const L=presetsIndividuales(),i=L.findIndex(x=>x.id===ind.id);
  if(i>=0){if(ind.auto)L.splice(i,1);else delete L[i].partida;presetsIndividualesGuarda(L);}
  return {...r,adoptado:true,id:p.id};
}
function partidaRetomarYa(presetId){
  const ya=presetId?state.mapasTacticos.find(m=>m.encId===presetId):null;
  if(ya){mtEnfocar(ya.id);return {ok:true,mapa:ya.id,descartadas:0};}
  const p=PRESETS.find(x=>x&&x.id===presetId);if(!p)return {ok:false,motivo:'sin_encuentro',descartadas:0};
  const f=Partida.norm(p.partida);if(!f)return {ok:false,motivo:'sin_partida',descartadas:0};
  const enFoco=!state.creatures.length&&!(Array.isArray(state.huidas)&&state.huidas.length);
  if(!enFoco&&state.mapasTacticos.length>=MapasTacticos.MAX_MAPAS)return {ok:false,motivo:'sin_hueco',descartadas:0};
  const per=f.tipo==='persecucion',tipo=per?'persecucion':'combate';
  const q=JSON.parse(JSON.stringify(f)),nombre=q.nombre||p.n||(per?'Persecución':'Combate');
  // los que ya están en otro mapa (si va al mapa en foco, los demás; si va a uno nuevo, todos)
  const ids=new Set(),fids=new Set();
  for(const d of enFoco?mtDatos().slice(1):mtDatos())for(const c of [...(d.creatures||[]),...(d.huidas||[])]){ids.add(c.id);if(c.fid!=null)fids.add(c.fid);}
  let descartadas=0;
  q.creatures=q.creatures.filter(c=>{if(ids.has(c.id)||(c.fid!=null&&fids.has(c.fid))){descartadas++;return false;}ids.add(c.id);if(c.fid!=null)fids.add(c.fid);return true;});
  if(Array.isArray(q.huidas))q.huidas=q.huidas.filter(c=>{if(ids.has(c.id)||(c.fid!=null&&fids.has(c.fid))){descartadas++;return false;}ids.add(c.id);if(c.fid!=null)fids.add(c.fid);return true;});   // las que habían huido, igual
  if(!q.creatures.length)return {ok:false,motivo:'sin_criaturas',descartadas};   // sin nadie que traer el combate no estaría en curso y se borraría la partida
  // persecución: la de la foto, saneada y sin los participantes cuya criatura no se trae (ya está en otro mapa)
  let persec=null;
  if(per){
    persec=Persecucion.norm(q.persecucion);
    for(const x of [...persec.participantes])if(!q.creatures.some(c=>c.id===x.id))Persecucion.quitar(persec,x.id);
    if(persec.fase==='terminada'||!persec.participantes.length)return {ok:false,motivo:'sin_criaturas',descartadas};}
  // PG de los personajes: la ficha (fid) o el grupo (pcId) de ahora, que es lo que save() tomaría como bueno
  const todas=[...q.creatures,...(q.huidas||[])];
  if(todas.some(c=>c.fid)&&!pjCargado)pjLoad();
  for(const c of todas){if(!c.pcId)continue;
    if(c.fid){const fi=PJC.find(x=>x.id===c.fid);if(fi){c.hp=fi.hp;c.temp=fi.temp||0;}continue;}
    const pp=PARTY.find(x=>x.id===c.pcId);if(pp){c.hp=pp.cur;c.temp=pp.temp||0;}}
  for(const c of todas){c.used??={};c.uses??={};c.la??=0;c.lr??=0;c.tpl??=null;if(c.tpl)c._init=1;}   // ya traen sus legendarias y reacciones: initCriaturas no las rellena
  // el reloj de eventos se queda parado a la hora de la foto (como al cambiar de mapa)
  let ev=Eventos.normEstado(q.ev);const rj=q.ev&&q.ev.reloj;
  if(rj&&rj.corre){ev.reloj={acum:Math.max(0,+rj.acum||0),corre:true,desde:+rj.desde||0};ev=Eventos.pausar(ev,Math.max(ev.reloj.desde,f.ts||Date.now()));}
  let mapa=null;
  commit(()=>{
    if(enFoco){mapa=state.mapaFoco;MapasTacticos.cambiarTipo(state,mapa,tipo);MapasTacticos.renombrar(state,mapa,nombre);}
    else{
      if(state.ev&&state.ev.reloj&&state.ev.reloj.corre)state.ev=Eventos.pausar(state.ev,Date.now());
      mapa=MapasTacticos.crear(state,{tipo,nombre}).id;MapasTacticos.enfocar(state,mapa);}
    Object.assign(state,{creatures:q.creatures,order:q.order,active:q.active,turnIdx:q.turnIdx,round:q.round,total:q.total,log:q.log,summary:null,expanded:null,ev});
    if(per)state.persecucion=persec;
    if(!per&&q.huidas&&q.huidas.length)state.huidas=q.huidas;else delete state.huidas;   // las que habían huido del combate (tanda D)
    if(q.mapa)state.mapa=q.mapa;   // el mapa propio de la foto (MapasTacticos.norm lo sanea abajo); sin él, el mapa conserva el que tuviera
    for(const fc of q.factions)if(!state.factions.some(x=>x.id===fc.id))state.factions.push(fc);
    state.mapasTacticos.find(m=>m.id===mapa).encId=p.id;
    MapasTacticos.norm(state);   // orden sin huecos ni repetidos e invariantes entre mapas
  },`Retomar «${nombre}»`);
  partidaSincroniza();
  return {ok:true,mapa,descartadas};
}

export {PARTIDA_MS,partidaNombre,partidaSincroniza,partidaVuelca,partidaProgramar,partidasPendientes,partidaRetomar};
