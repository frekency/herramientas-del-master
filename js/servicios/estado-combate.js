import './bestiario-datos.js';
import {KEY,uid} from './utilidades-iniciales.js';
import {cleanList,cTpl,laMax,lrMax} from './bestiario-datos.js';
import {fixOrder,mtDatos,sortInto,todasCriaturas,undoLbls} from '../vistas/combate.js';
import {render} from '../vistas/combate-render.js';
import {refreshMods} from './modulos.js';
import {_set_PARTY,_set_PRESETS,PARTY,pcSub,PRESETS,saveParty,savePresets} from './conjuros-datos.js';
import {_set_TABLES,_set_tbHist,_set_tbSel,saveTables,TABLES,tbMake,tbSel} from '../vistas/tablas.js';
import {cambiosPuerta,PJC,pjCargado,pjLoad} from '../vistas/personajes-motor.js';
/* ---------- datos de ejemplo ----------
   Nada se mete solo: «Insertar datos de ejemplo» (en la ventana de la cuenta) añade personajes, un combate, un encuentro
   y tablas, si hay un manual activado con criaturas y conjuros. Los textos pasan por T(), así que se crean en el idioma de cada cual. */
const baseFactions=()=>[{id:'pj',name:T('Jugadores'),color:'#3d7bd9',pc:true},{id:'al',name:T('Aliados'),color:'#3fa266',pc:false},{id:'en',name:T('Enemigos'),color:'#d0453c',pc:false}];
function emptyState(){   // con un solo mapa táctico ('m1'); norm añade mapasTacticos, mapaFoco, mapasDormidos y summary:null
  return MapasTacticos.norm({example:false,factions:baseFactions(),creatures:[],order:[],active:false,turnIdx:0,round:1,total:0,skipDead:true,tickDur:true,hpRoll:false,hpMode:'media',iniMode:'tirada',autoRecharge:true,adv:0,lastRoll:null,log:[],expanded:null,ev:Eventos.crear([])});
}
function sample(pcs={}){
  const c=(name,fac,init,bonus,hp,max,ac,conds=[],t=null,pcId=null)=>({id:uid(),name,factionId:fac,init,initBonus:bonus,hp,maxHp:max,temp:0,ac,conds,notes:'',ds:0,df:0,tpl:t,used:{},uses:{},la:0,lr:0,ex:true,...(pcId?{pcId,tpl:'pc:'+pcId}:{})});
  const cr=[
    c(T('Lyra (maga)'),'pj',19,3,18,26,12,[{key:'concentracion',rounds:null}],null,pcs.lyra),
    c(T('Thorin (guerrero)'),'pj',15,1,44,44,18,[],null,pcs.thorin),
    c(T('Capitana Vex'),'al',14,0,52,52,18,[],'mod:mdj:Knight'),
    c(T('Ogro'),'en',8,-1,41,68,11,[{key:'derribado',rounds:null}],'mod:mdj:Ogre'),
    c(T('Goblin 1'),'en',17,2,10,10,15,[],'mod:mdj:Goblin Warrior'),
    c(T('Goblin 2'),'en',12,2,0,10,15,[],'mod:mdj:Goblin Warrior'),
    c(T('Cultista de la Llama'),'cu',11,1,9,9,12,[{key:'asustado',rounds:2}],'mod:mdj:Cultist'),
  ];
  cr[1].temp=5;
  return {...emptyState(),example:2,factions:[...baseFactions(),{id:'cu',name:T('Culto de la Llama'),color:'#9a5bd0',pc:false}],creatures:cr};
}
function examplePCs(){
  const lyra={id:uid(),ex:true,n:T('Lyra (maga)'),cls:T('Maga 5'),ac:12,hp:26,cur:18,temp:0,in:3,sp:'9 m',pp:11,
    ab:[8,16,14,18,12,10],sv:[-1,3,2,7,4,0],sk:T('Conocimiento arcano +7, Historia +7, Perspicacia +4'),
    a:[[T('Bastón'),T('Ataque: +2, alcance 1,5 m. Acierto: 1d6 - 1 de daño contundente.')]],
    t:[[T('Recuperación arcana (1/día)'),T('Tras un descanso corto recuperas espacios de conjuro por un total de 3 niveles.')]],
    spc:{ab:'INT',dc:15,atk:7,slots:[4,3,2,0,0,0,0,0,0],used:[0,1],
      list:DATA_LANG==='es'?['Mano de mago','Rayo de escarcha','Armadura de mago','Escudo','Proyectil mágico','Paso brumoso','Telaraña','Bola de fuego']
        :DATA_LANG==='it'?['Mano magica','Raggio di gelo','Armatura magica','Scudo','Dardo incantato','Passo velato','Ragnatela','Palla di fuoco']
        :DATA_LANG==='de'?['Magierhand','Kältestrahl','Magierrüstung','Schild','Magisches Geschoss','Nebelschritt','Spinnennetz','Feuerball']
        :DATA_LANG==='fr'?['Main du mage','Rayon de givre','Armure du mage','Bouclier','Projectile magique','Foulée brumeuse','Toile d’araignée','Boule de feu']
        :['Mage Hand','Ray of Frost','Mage Armor','Shield','Magic Missile','Misty Step','Web','Fireball']}};
  const thorin={id:uid(),ex:true,n:T('Thorin (guerrero)'),cls:T('Guerrero 5'),ac:18,hp:44,cur:44,temp:5,in:1,sp:'9 m',pp:14,
    ab:[16,12,14,10,13,8],sv:[6,1,5,0,1,-1],sk:T('Atletismo +6, Intimidación +2, Percepción +4'),
    a:[[T('Espada larga'),T('Ataque: +6, alcance 1,5 m. Acierto: 1d8 + 3 de daño cortante.')],[T('Arco largo'),T('Ataque: +4, alcance 45/180 m. Acierto: 1d8 + 1 de daño perforante.')]],
    t:[[T('Ataque adicional'),T('Atacas dos veces cuando realizas la acción de Ataque.')],
       [T('Tomar aliento (1/descanso corto)'),T('Como acción adicional recuperas 1d10 + 5 PG.')],
       [T('Oleada de acción (1/descanso corto)'),T('Realizas una acción más en tu turno.')]]};
  return [lyra,thorin];
}
const examplePreset=()=>({id:uid(),ex:true,n:T('Emboscada goblin'),items:[
  ...[1,2,3].map(i=>({tpl:'mod:mdj:Goblin Warrior',name:T(`Guerrero goblin ${i}`),fname:T('Enemigos'),fcolor:'#d0453c',maxHp:10,ac:15,initBonus:2})),
  {tpl:'mod:mdj:Goblin Boss',name:T('Jefe goblin'),fname:T('Enemigos'),fcolor:'#d0453c',maxHp:21,ac:17,initBonus:2}]});
function exampleTables(){
  const t=T,ns=t('Nombre'),ap=t('Apellido'),ob=t('Objeto'),qn=t('Quién'),qh=t('Qué hace');
  return [
    tbMake(t('Nombres de aventureros'),10,[ns,ap],{[ns]:['Aldric','Bram','Corwin','Darian','Edric','Faelan','Garrick','Halvar','Ivo','Jareth'],[ap]:['Draven','Mornak','Velkar','Ostrel','Brannoc','Kesterly','Vael','Duskar','Harrow','Ilvane']},`{${ns}} {${ap}}`),
    tbMake(t('Botín de bolsillo'),6,[ob],{[ob]:['{1d4} po','{2d6} pp','{3d10} pc y una llave oxidada','Un dado de hueso tallado','Una gema que vale {1d4}0 po','Un mapa a medio quemar'].map(t)},`{${ob}}`),
    tbMake(t('Encuentro en el camino'),6,[qn,qh],{[qn]:['{1d4} bandidos','Un mercader y su mula','{1d6} lobos','Una patrulla de la guardia','Un peregrino herido','Un goblin perdido'].map(t),
      [qh]:['bloquea el paso','pide ayuda','huye de algo peor','vigila desde los árboles','ofrece un trato','os sigue en silencio'].map(t)},`{${qn}} {${qh}}.`)].map(x=>({...x,ex:true}));
}
function insertExamples(){
  const pcs=examplePCs().filter(p=>!PARTY.some(q=>q.n===p.n));
  for(const p of pcs){p.tyl=pcSub(p);PARTY.push(p);}saveParty();
  const ids={lyra:PARTY.find(p=>p.n===T('Lyra (maga)'))?.id,thorin:PARTY.find(p=>p.n===T('Thorin (guerrero)'))?.id};
  const pr=examplePreset();if(!PRESETS.some(x=>x.n===pr.n)){PRESETS.push(pr);savePresets();}
  const tbs=exampleTables().filter(x=>!TABLES.some(y=>y.n===x.n));TABLES.push(...tbs);if(tbs.length){_set_tbSel(tbs[0].id);saveTables();}
  undoStack.push(JSON.stringify(state));undoLbls.push(T('Insertar datos de ejemplo'));
  // el ejemplo entra en el mapa táctico en foco: los demás mapas tácticos siguen como estaban, con los bandos que usan sus criaturas
  const ej=sample(ids),fuera=todasCriaturas().filter(c=>!state.creatures.includes(c));
  ej.creatures=ej.creatures.filter(c=>!c.pcId||!fuera.some(x=>x.pcId===c.pcId));
  for(const f of state.factions)if(!ej.factions.some(x=>x.id===f.id)&&fuera.some(c=>c.factionId===f.id))ej.factions.push(f);
  ej.mapasTacticos=state.mapasTacticos;ej.mapaFoco=state.mapaFoco;ej.mapasDormidos=state.mapasDormidos;
  state=MapasTacticos.norm(ej);sortInto(state);save();render();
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
export {baseFactions,emptyState,sample,examplePCs,examplePreset,exampleTables,insertExamples,hasExamples,removeExamples,state,undoStack,load,save,migrate,boot,initCriaturas};
