import '../compendio/bestiario-datos.js';
import {KEY} from '../nucleo/utilidades-iniciales.js';
import {cleanList,cTpl,laMax,lrMax} from '../compendio/bestiario-datos.js';
import {fixOrder,mtDatos,todasCriaturas} from './combate.js';
import {render} from './combate-render.js';
import {refreshMods} from '../compendio/modulos.js';
import {PARTY,saveParty} from '../compendio/conjuros-datos.js';
import '../compendio/tablas.js';
import {cambiosPuerta,PJC,pjCargado,pjLoad} from '../personajes/personajes-motor.js';
import {partidaProgramar} from './partida-encuentro.js';
import {monGuardaPG} from './monturas-datos.js';
/* ---------- estado inicial ---------- */
const baseFactions=()=>[{id:'pj',name:T('Jugadores'),color:'#3d7bd9',pc:true},{id:'al',name:T('Aliados'),color:'#3fa266',pc:false},{id:'en',name:T('Enemigos'),color:'#d0453c',pc:false}];
function emptyState(){   // con un solo mapa táctico ('m1'); norm añade mapasTacticos, mapaFoco, mapasDormidos y summary:null
  return MapasTacticos.norm({example:false,factions:baseFactions(),creatures:[],order:[],active:false,turnIdx:0,round:1,total:0,skipDead:true,tickDur:true,hpRoll:false,hpMode:'media',iniMode:'tirada',autoRecharge:true,adv:0,lastRoll:null,log:[],expanded:null,ev:Eventos.crear([])});
}
let state, undoStack=[];
function load(){
  try{const raw=Store.get(KEY); if(raw){const s=JSON.parse(raw); if(s&&typeof s==='object'&&!Array.isArray(s)&&s.example!==true){
    // un combate guardado con otra forma: cada campo que no encaja vuelve a su valor inicial
    const e=emptyState();
    for(const k in e)if(e[k]!==null&&(Array.isArray(e[k])!==Array.isArray(s[k])||typeof e[k]!==typeof s[k]))s[k]=e[k];
    // varios mapas tácticos: un combate antiguo queda como el único ('m1'); los dormidos se rellenan y se limpian igual que el que está en foco
    MapasTacticos.norm(s);for(const d of mtDatos(s)){d.creatures=cleanList(d.creatures,false);if(d.huidas)d.huidas=cleanList(d.huidas,false);}return s;}}}catch(e){}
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
  if(cs.some(c=>c.mnt)&&monGuardaPG(cs))dirtyF=true;   // y los de sus monturas y los transportes del grupo, a su ficha o a su nota
  if(dirty)saveParty();
  if(dirtyF)cambiosPuerta().aplicar({yaPuesto:true,origen:'combate',efectos:['arreglo','persistir','mesa']});   // vuelta a la ficha: una sola vez, sin eco al combate
  partidaProgramar();   // la partida sin terminar de cada mapa, a su encuentro guardado (js/combate/partida-encuentro.js), con un poco de espera
}
function migrate(s){
  MapasTacticos.norm(s);   // también un estado importado (boot(data)) o de una versión sin mapas tácticos
  for(const d of mtDatos(s))d.ev=Eventos.normEstado(d.ev);
  for(const d of mtDatos(s))if('persecucion' in d)d.persecucion=Persecucion.norm(d.persecucion)||Persecucion.vacia();   // el mapa de una persecución siempre lleva su estado (norm lo deja en null mientras no lo tiene)
  s.hpRoll??=false;s.hpMode??=(s.hpRoll?'tirada':'media');s.iniMode??='tirada';s.autoRecharge??=true;s.adv??=0;s.lastRoll??=null;
  for(const d of mtDatos(s))for(const c of [...d.creatures,...(d.huidas||[])]){c.used??={};c.uses??={};c.la??=0;c.lr??=0;c.tpl??=null;}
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
export {baseFactions,emptyState,state,undoStack,load,save,migrate,boot,initCriaturas};
