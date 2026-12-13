import './bestiario-datos.js';
import {KEY} from './utilidades-iniciales.js';
import {cleanList,cTpl,laMax,lrMax} from './bestiario-datos.js';
import {fixOrder,mtDatos,sortInto,todasCriaturas,undoLbls} from '../vistas/combate.js';
import {render} from '../vistas/combate-render.js';
import {refreshMods} from './modulos.js';
import {_set_PARTY,_set_PRESETS,PARTY,PRESETS,saveParty,savePresets} from './conjuros-datos.js';
import {_set_TABLES,_set_tbHist,_set_tbSel,saveTables,TABLES,tbSel} from '../vistas/tablas.js';
import {cambiosPuerta,PJC,pjCargado,pjLoad} from '../vistas/personajes-motor.js';
import {partidaProgramar} from './partida-encuentro.js';
/* ---------- estado inicial ----------
   La app ya no ofrece crear datos de ejemplo. Lo que quede de versiones anteriores (marcado con ex / state.example) se puede borrar
   desde la ventana de la cuenta con removeExamples, que solo se ofrece si hasExamples() es verdadero. */
const baseFactions=()=>[{id:'pj',name:T('Jugadores'),color:'#3d7bd9',pc:true},{id:'al',name:T('Aliados'),color:'#3fa266',pc:false},{id:'en',name:T('Enemigos'),color:'#d0453c',pc:false}];
function emptyState(){   // con un solo mapa táctico ('m1'); norm añade mapasTacticos, mapaFoco, mapasDormidos y summary:null
  return MapasTacticos.norm({example:false,factions:baseFactions(),creatures:[],order:[],active:false,turnIdx:0,round:1,total:0,skipDead:true,tickDur:true,hpRoll:false,hpMode:'media',iniMode:'tirada',autoRecharge:true,adv:0,lastRoll:null,log:[],expanded:null,ev:Eventos.crear([])});
}
// Quita solo lo marcado como ejemplo (ex); lo que hayas creado tú no se toca. Mira las criaturas de todos los mapas tácticos.
const hasExamples=()=>PARTY.some(p=>p.ex)||PRESETS.some(x=>x.ex)||TABLES.some(x=>x.ex)||todasCriaturas().some(c=>c.ex);
function removeExamples(){
  const gone=new Set(PARTY.filter(p=>p.ex).map(p=>p.id));
  _set_PARTY(PARTY.filter(p=>!p.ex));saveParty();_set_PRESETS(PRESETS.filter(x=>!x.ex));savePresets();
  _set_TABLES(TABLES.filter(x=>!x.ex));if(!TABLES.some(x=>x.id===tbSel))_set_tbSel(TABLES[0]?.id||null);_set_tbHist([]);saveTables();
  undoStack.push(JSON.stringify(state));undoLbls.push(T('Eliminar datos de ejemplo'));
  for(const d of mtDatos())d.creatures=d.creatures.filter(c=>!c.ex&&!gone.has(c.pcId));
  MapasTacticos.norm(state);   // rehace el orden de los mapas tácticos dormidos
  if(!todasCriaturas().length){const {mapasTacticos,mapaFoco,mapasDormidos}=state;state=Object.assign(emptyState(),{mapasTacticos,mapaFoco,mapasDormidos});}
  else{state.example=false;state.factions=state.factions.filter(f=>f.id!=='cu'||todasCriaturas().some(c=>c.factionId==='cu'));}
  sortInto(state);save();render();
}

let state, undoStack=[];
function load(){
  try{const raw=Store.get(KEY); if(raw){const s=JSON.parse(raw); if(s&&typeof s==='object'&&!Array.isArray(s)&&s.example!==true){
    // un combate guardado con otra forma: cada campo que no encaja vuelve a su valor inicial
    const e=emptyState();
    for(const k in e)if(e[k]!==null&&(Array.isArray(e[k])!==Array.isArray(s[k])||typeof e[k]!==typeof s[k]))s[k]=e[k];
    // varios mapas tácticos: un combate antiguo queda como el único ('m1'); los dormidos se rellenan y se limpian igual que el que está en foco
    MapasTacticos.norm(s);for(const d of mtDatos(s))d.creatures=cleanList(d.creatures,false);return s;}}}catch(e){}
  return emptyState();
}
function save(){
  try{Store.set(KEY,JSON.stringify(state));}catch(e){}
  // los PG de los personajes del grupo siguen a su criatura en el combate (en cualquier mapa táctico)
  let dirty=false,dirtyF=false;const cs=todasCriaturas();
  if(cs.some(c=>c.fid)&&!pjCargado)pjLoad();
  for(const c of cs){if(!c.pcId)continue;
    if(c.fid){const f=PJC.find(x=>x.id===c.fid);   // quien lleva un personaje: la ficha es la fuente de los PG
      if(f&&(f.hp!==c.hp||f.temp!==(c.temp||0))){const r=Ficha.fijarPG(f,c.hp,c.temp||0);if(r.ok){PJC[PJC.indexOf(f)]=r.f;dirtyF=true;}}continue;}
    const p=PARTY.find(x=>x.id===c.pcId);
    if(p&&(p.cur!==c.hp||(p.temp||0)!==(c.temp||0))){p.cur=c.hp;p.temp=c.temp||0;dirty=true;}}
  if(dirty)saveParty();
  if(dirtyF)cambiosPuerta().aplicar({yaPuesto:true,origen:'combate',efectos:['arreglo','persistir','mesa']});   // vuelta a la ficha: una sola vez, sin eco al combate
  partidaProgramar();   // la partida sin terminar de cada mapa, a su encuentro guardado (js/servicios/partida-encuentro.js), con un poco de espera
}
function migrate(s){
  MapasTacticos.norm(s);   // también un estado importado (boot(data)) o de una versión sin mapas tácticos
  for(const d of mtDatos(s))d.ev=Eventos.normEstado(d.ev);
  s.hpRoll??=false;s.hpMode??=(s.hpRoll?'tirada':'media');s.iniMode??='tirada';s.autoRecharge??=true;s.adv??=0;s.lastRoll??=null;
  for(const d of mtDatos(s))for(const c of d.creatures){c.used??={};c.uses??={};c.la??=0;c.lr??=0;c.tpl??=null;}
  return s;
}
function boot(data){
  state=migrate(data&&data.creatures?data:load()); refreshMods(); initCriaturas(); fixOrder(); render();
}
// Legendarias y reacciones de las criaturas del combate que vienen de una ficha de un manual (se rellenan al arrancar y cuando llega el contenido)
function initCriaturas(){
  for(const c of todasCriaturas()){const m=cTpl(c);if(m&&!c._init){c.la=c.la||laMax(m);c.lr=c.lr||lrMax(m);c._init=1;}}
}

export function _set_state(v){return state=v;}
export {baseFactions,emptyState,hasExamples,removeExamples,state,undoStack,load,save,migrate,boot,initCriaturas};
