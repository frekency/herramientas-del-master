import '../combate/mapas-tacticos.js';
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import {allBest,cleanList,IMG_TYPES,MY,normItem} from './bestiario-datos.js';
import {toast} from '../combate/combate.js';
import {render} from '../combate/combate-render.js';
import {fold,getBooks,mergeSpells,parseBook,spellsFromCSV} from './conjuros-datos.js';
import {tbMake} from './tablas.js';
import {renderMods} from './modulos-pantalla.js';
import {refreshCompData} from './compendio.js';
import {navRev,refreshCompView} from '../nucleo/jugador.js';
import {Indice} from '../nucleo/paleta-comandos.js';
import {pjCfgSet} from '../personajes/personajes.js';
import {cioAbre,cioEs} from '../campana/campana-io.js';
import {imApply} from '../cuenta/copias.js';
import {mcCompartidos,mdbSubirPronto} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
/* ---------- grupo, encuentros y conjuros ---------- */
const PKEY='combat-party-v1', EKEY='combat-presets-v1', SKEY='combat-spells-v1', LBKEY='combat-books-v1';
const SCHOOLS=Object.fromEntries(Object.entries({abjuracion:'Abjuración',conjuracion:'Conjuración',adivinacion:'Adivinación',encantamiento:'Encantamiento',evocacion:'Evocación',ilusionismo:'Ilusionismo',nigromancia:'Nigromancia',transmutacion:'Transmutación'}).map(([k,v])=>[k,T(v)]));
function lsGet(k){try{const r=Store.get(k);return r?JSON.parse(r):null;}catch(e){return null;}}
function lsSet(k,v){try{Store.set(k,JSON.stringify(v));return true;}catch(e){return false;}}

/* ---------- módulos ---------- */
// Todo el contenido llega por módulos que cada usuario añade. Dos apartados: oficiales «trae tu copia» (aquí solo está la ficha; el contenido lo sube cada uno) y homebrew.
// Módulo: {id,n,ab,ref,autor,version,lic,desc,on,criaturas:[],conjuros:[],tablas:[],objetos:[],clases:[],especies:[],dotes:[],trasfondos:[]}
const MKEY='combat-modules-v1';
const MOD_TYPES=[['criaturas','criatura'],['conjuros','conjuro'],['tablas','tabla'],['objetos','objeto'],['clases','clase'],['rasgos','rasgo'],['especies','especie'],['dotes','dote'],['trasfondos','trasfondo'],['reglas','regla']];
const offFold=s=>fold(s).replace('dungeon master','master');   // «Guía del Dungeon Master» = «Guía del Máster»
const OFFICIAL_BYO=[
  {id:'mdj',n:'Manual del Jugador 2024',ab:'XPHB',k:'manual del jugador'},
  {id:'gdm',n:'Guía del Máster 2024',ab:'XDMG',k:'guia del master'},
  {id:'mdm',n:'Manual de Monstruos 2024',ab:'XMM',k:'manual de monstruos'},
  {id:'gxt',n:'Guía de Xanathar para todo',ab:'XGE',k:'xanathar'},
  {id:'ctt',n:'Caldero de Tasha para todo',ab:'TCE',k:'tasha'}];
let MODS=null,MODCR=[],MODTB=[];
function loadMods(){
  let m=lsGet(MKEY);if(m&&m.on&&typeof m.on==='object'&&Array.isArray(m.list)){m.list=cleanMods(m.list);return m;}
  // Primera vez: sus libros pasan a ser módulos.
  m={on:{},list:[]};
  for(const bk of getBooks()){const o=OFFICIAL_BYO.find(x=>offFold(bk.n).includes(x.k));
    m.list.push({id:o?o.id:modSlug(bk.n),n:o?o.n:bk.n,ab:o?o.ab:bk.ab,ref:o?o.id:'',on:true,conjuros:bk.spells});}
  lsSet(MKEY,m);return m;
}
function cleanMods(list){return cleanList(list).map(md=>{for(const[k] of MOD_TYPES)if(k in md)md[k]=cleanList(md[k]).map(x=>normItem(k,x));return md;});}
const mods=()=>MODS||(MODS=loadMods());
const modOnG=id=>id in mods().on?!!mods().on[id]:!!mods().list.find(m=>m.id===id)?.on;   // activado en tu cuenta
/* El módulo propio de la campaña abierta va aparte (modulo-campana.js): el suyo vale siempre y el de otra campaña, nunca. */
/* Manuales por campaña: la configuración de la campaña guarda qué manuales (de los activados en la cuenta) se aplican a ella. Sin ajuste valen todos. Viaja con la campaña. */
let _mc={raw:null,l:null,m:''};
function mcLee(){
  const raw=Store.get('camp-config-v1');if(raw===_mc.raw)return;_mc.raw=raw;_mc.l=null;_mc.m='';
  try{const o=JSON.parse(raw||'{}');_mc.l=Array.isArray(o.manuales)?o.manuales:null;_mc.m=typeof o.modulo==='string'?o.modulo:'';}catch{}
}
function campModId(){try{mcLee();return _mc.m;}catch{return '';}}   // id del módulo de la campaña abierta ('' si aún no tiene)
function campMan(id){
  try{mcLee();}catch{return true;}
  if(_mc.m===id)return true;
  if((mods().list.find(m=>m.id===id)||{}).camp)return false;
  return !_mc.l||_mc.l.includes(id);
}
const modOn=id=>modOnG(id)&&campMan(id);
/* Qué módulos ven los jugadores: lo decide el DM módulo a módulo (mods().jug, viaja con la cuenta). Si no ha dicho nada, solo el Manual del Jugador. */
const esManualJug=md=>md.ref==='mdj'||md.id==='mdj'||fold(String(md.n||'')).includes('manual del jugador');
const modJugG=md=>{if(md.camp)return false;const j=mods().jug;return j&&typeof j==='object'&&md.id in j?!!j[md.id]:esManualJug(md);};
const activeModsG=()=>mods().list.filter(m=>m.on);
const activeMods=()=>activeModsG().filter(m=>campMan(m.id));
const manDisponibles=()=>mods().list.filter(x=>modOnG(x.id)&&!x.camp);
function manSet(id,on){
  let l;
  try{const c=JSON.parse(Store.get('camp-config-v1')||'{}');l=Array.isArray(c.manuales)?c.manuales.slice():manDisponibles().map(x=>x.id);}catch{l=manDisponibles().map(x=>x.id);}
  l=l.filter(k=>k!==id);if(on)l.push(id);
  pjCfgSet({manuales:l});
}
const modSlug=n=>'hb-'+fold(n).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const modAbbr=n=>String(n).split(/\s+/).filter(w=>w.length>2).map(w=>w[0].toUpperCase()).join('').slice(0,5)||String(n).slice(0,4);
function saveMods(){
  if(lsSet(MKEY,mods())){mdbSubirPronto();return true;}
  Dlg.si(T('No se han podido guardar los módulos: el navegador se ha quedado sin espacio. Lo que acabas de importar o revisar SOLO durará hasta que cierres esta ventana.')+'\n\n'+T('Libera espacio quitando módulos que no uses (Módulos → Quitar) y vuelve a intentarlo, o haz una copia de seguridad ahora.'),{aceptar:T('Entendido'),cancelar:T('Cerrar')});
  return false;
}
/* ---- imágenes (tokens) de los módulos: viven en IndexedDB y no en localStorage, que solo da unos 5 MB y con ellas se llenaba ---- */
const TOKC=new Map();   // 'idmodulo|nombre' → imagen
const tokKey=(md,c)=>md.id+'|'+fold(c.en||c.n);
const imgKey=(md,k,x)=>md.id+'|'+k+'|'+fold(x.n);
function tokDB(){return new Promise((ok,ko)=>{try{const r=indexedDB.open('hdm-tokens',1);r.onupgradeneeded=()=>r.result.createObjectStore('t');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error);}catch(e){ko(e);}});}
function tokExtraer(list){
  const pend=[];
  for(const md of list)for(const c of md.criaturas||[])if(c&&typeof c.tok==='string'&&c.tok.startsWith('data:')){const k=tokKey(md,c);TOKC.set(k,c.tok);pend.push([k,c.tok]);delete c.tok;}
  for(const md of list)for(const t of IMG_TYPES)for(const x of md[t]||[])if(x&&typeof x.img==='string'&&x.img.startsWith('data:')){const k=imgKey(md,t,x);TOKC.set(k,x.img);pend.push([k,x.img]);delete x.img;}
  return pend;
}
async function tokGuardar(pend){
  if(!pend.length)return true;
  try{const db=await tokDB();await new Promise((ok,ko)=>{const tx=db.transaction('t','readwrite'),st=tx.objectStore('t');for(const [k,v] of pend)st.put(v,k);tx.oncomplete=ok;tx.onerror=()=>ko(tx.error);tx.onabort=()=>ko(tx.error);});return true;}catch{return false;}
}
async function tokBoot(){
  try{const db=await tokDB();await new Promise(res=>{const q=db.transaction('t').objectStore('t').openCursor();q.onsuccess=()=>{const c=q.result;if(c){TOKC.set(c.key,c.value);c.continue();}else res();};q.onerror=()=>res();});}catch{}
  // módulos ya guardados con las imágenes dentro: se pasan a IndexedDB y, solo si ha salido bien, se aligera el módulo
  const pend=tokExtraer(mods().list);
  if(pend.length){
    if(await tokGuardar(pend))saveMods();
    else for(const md of mods().list){for(const c of md.criaturas||[]){const t=TOKC.get(tokKey(md,c));if(t&&!c.tok)c.tok=t;}for(const ty of IMG_TYPES)for(const x of md[ty]||[]){const t=TOKC.get(imgKey(md,ty,x));if(t&&!x.img)x.img=t;}}   // no se pudo: todo sigue como estaba
  }
  try{refreshMods();render();refreshCompView();}catch{}
}
/* Al importar de nuevo un manual no se pierde lo ya revisado ni lo que añadiste: gana la ficha revisada; lo nuevo se añade. */
const CLASE_MEC=['prog','conj','recursos','subrec','ef','subef','niv','subniv'];   // lo que la hoja calcula con cada clase: viene siempre del archivo importado
function modClaseMec(e,x){const r={...e};for(const f of CLASE_MEC){if(f in x)r[f]=x[f];else delete r[f];}return r;}
function modFusionar(viejo,nuevo){
  const r={...nuevo};
  for(const [k] of MOD_TYPES){
    const a=viejo[k]||[],b=nuevo[k]||[];if(!a.length&&!b.length)continue;
    const por=new Map(a.map(x=>[fold(x.en||x.n),x])),visto=new Set(),out=[];
    for(const x of b){const key=fold(x.en||x.n),e=por.get(key);visto.add(key);
      // lo revisado se conserva, pero los datos de mecánica de la especie (rasgos y elecciones) vienen del archivo nuevo: sin ellos el creador no ofrece la subespecie
      // y lo mismo con la mecánica de las clases (tabla, recursos de clase y de subclase, efectos y eventos de nivel): sin esto, reimportar el manual no actualizaba nada de lo que calcula la hoja
      out.push(e&&!e.pend?(k==='especies'&&(x.rs||x.el)?{...e,...(x.rs?{rs:x.rs}:{}),...(x.el?{el:x.el}:{})}:k==='clases'?modClaseMec(e,x):k==='rasgos'&&('mec' in x||'mec' in e)?{...e,mec:x.mec}:e):x);}   // rasgos: la mecánica de las subclases (mec), igual
    for(const e of a)if(!visto.has(fold(e.en||e.n)))out.push(e);
    r[k]=out;
  }
  return r;
}
// Tablas de módulo: {n,formato,modo,columnas:{Col:[...]}} o el formato interno de 🎲 Tablas
function modTable(x,i,md){
  if(!x||!x.n)return null;let tb;
  if(Array.isArray(x.cols)&&x.cells)tb=JSON.parse(JSON.stringify(x));
  else{const cols=Object.keys(x.columnas||{});if(!cols.length)return null;
    tb=tbMake(String(x.n),Math.max(1,...cols.map(c=>(x.columnas[c]||[]).length)),cols,x.columnas,String(x.formato||x.fmt||''),x.modo==='fila'||x.mode==='row'?'row':'col');
    if(TablasCat.NOMBRE[x.tema])tb.tema=x.tema;}
  if(md){tb.id='mod:'+md.id+':'+i;tb._mod=md.n;}
  return tb;
}
const tableToMod=tb=>({n:tb.n,...(tb.tema?{tema:tb.tema}:null),formato:tb.fmt,modo:tb.mode==='row'?'fila':'columna',columnas:Object.fromEntries(tb.cols.map(c=>[c.n,(tb.cells[c.id]||[]).slice(0,tb.rows)]))});
function refreshMods(){
  for(const md of mods().list){const o=OFFICIAL_BYO.find(x=>x.id===md.id);if(o&&md.ab!==o.ab)md.ab=o.ab;}   // abreviaturas antiguas (MdM, MM2024, GXT…) a las de 5etools
  // con las de los módulos de la casa del máster (mcCompartidos): reducidas y marcadas _cen, se ven censuradas
  MODCR=[...activeMods(),...(()=>{try{return mcCompartidos();}catch{return [];}})()].flatMap(md=>(md.criaturas||[]).filter(c=>c&&c.n).map(c=>({...c,id:undefined,tok:c.tok||TOKC.get(tokKey(md,c)),src:md.n,_mk:'mod:'+md.id+':'+(c.cid||c.en||c.n)})));
  {const mia=new Set(MY.map(x=>fold(x.n)));const deCamp=c=>!!campModId()&&c._mk.startsWith('mod:'+campModId()+':');
   MODCR=MODCR.filter(c=>deCamp(c)||!mia.has(fold(c.n)));
   const abOf=c=>{const md=mods().list.find(x=>x.id===String(c._mk).split(':')[1]);return (md&&(md.ab||md.n))||c.src;};
   // la misma criatura en varios manuales: manda la ya revisada (después, la primera) y las demás solo dan su etiqueta
   {const ord=[...MODCR.filter(deCamp),...MODCR.filter(c=>!c.pend&&!deCamp(c)),...MODCR.filter(c=>c.pend&&!deCamp(c))],keep=new Map(),out=new Set();
    for(const c of ord){const ks=[fold(c.n),c.en&&fold(c.en)].filter(Boolean),w=ks.map(k=>keep.get(k)).find(Boolean);
      if(w){w._also=[...new Set([...(w._also||[]),abOf(c)])];for(const f of ['tok','img'])if(!w[f]&&c[f])w[f]=c[f];continue;}
      c._also=[];for(const k of ks)keep.set(k,c);out.add(c);}
    MODCR=MODCR.filter(c=>out.has(c));}
  }
  try{imApply();}catch(e){}
  try{navRev();}catch(e){}
  MODTB=activeMods().flatMap(md=>(md.tablas||[]).map((x,i)=>x&&x.rel&&x.rel.n?null:modTable(x,i,md)).filter(Boolean));   // las de un objeto o rasgo viven en su ficha
  if($('#types'))$('#types').innerHTML=[...new Set(allBest().map(m=>m.ty))].map(t=>`<option value="${esc(t)}">`).join('');
  if(typeof mergeSpells==='function')mergeSpells();
  try{Indice.invalida();}catch{}   // el índice de la paleta se rehace la próxima vez que se consulte
  refreshCompData();
}
// Lee un módulo (JSON del formato de módulo, el antiguo de libro de conjuros, una lista de conjuros o el CSV).
function parseModule(text,fileName,ref=''){
  const s=String(text).trim();let d;
  if(/^[\[{]/.test(s))d=JSON.parse(s);else d={conjuros:spellsFromCSV(s)};
  if(Array.isArray(d))d={conjuros:d};
  if(!MOD_TYPES.some(([k])=>Array.isArray(d[k]))&&!Array.isArray(d.spells))throw new Error('no trae contenido (criaturas, conjuros, tablas…)');
  let n=String(d.modulo||d.libro||d.nombre||d.book||'').trim();
  const sp=d.conjuros||d.spells,groups=sp?parseBook({libro:n||undefined,abrev:d.abrev,conjuros:sp},fileName):[];
  n=n||groups[0]?.n||String(fileName||'Módulo importado').replace(/\.[^.]+$/,'');
  const o=OFFICIAL_BYO.find(x=>x.id===ref)||OFFICIAL_BYO.find(x=>offFold(n).includes(x.k));
  // Un libro oficial solo entra en su sitio: si el archivo dice ser de otro manual (la Guía del DM en el Manual del Jugador…), se rechaza.
  if(ref){const slot=OFFICIAL_BYO.find(x=>x.id===ref),dec=OFFICIAL_BYO.find(x=>offFold(n).includes(x.k));
    if(slot&&n&&dec&&dec.id!==ref)throw new Error('ese archivo es de «'+dec.n+'», no de «'+slot.n+'»');
    if(slot&&n&&!dec)throw new Error('ese archivo se llama «'+n+'» y no parece ser «'+slot.n+'»');}
  const main={id:o?o.id:modSlug(n),n:o?o.n:n,ab:o?o.ab:String(d.abrev||d.abreviatura||'').trim()||modAbbr(n),ref:o?o.id:'',
    autor:String(d.autor||'').trim(),version:String(d.version||'').trim(),lic:String(d.licencia||d.license||'').trim(),desc:String(d.descripcion||'').trim(),on:true};
  for(const[k] of MOD_TYPES)if(Array.isArray(d[k])&&k!=='conjuros')main[k]=cleanList(d[k]);
  const out=[main];
  for(const g of groups){if(fold(g.n)===fold(n)||groups.length===1)main.conjuros=g.spells;
    else out.push({id:modSlug(g.n),n:g.n,ab:g.ab,ref:'',on:true,conjuros:g.spells});}
  return cleanMods(out);
}
function importModule(text,fileName,ref=''){
  if(cioEs(text)){if(ref)throw new Error('es una campaña, no un manual');cioAbre(text);return [];}   // una campaña es un módulo: se carga desde aquí igual, con su vista previa
  const add=parseModule(text,fileName,ref),M=mods();
  for(let j=0;j<add.length;j++){const md=add[j],i=M.list.findIndex(x=>x.id===md.id);if(i>=0){add[j]=modFusionar(M.list[i],md);M.list[i]=add[j];}else M.list.push(md);}
  const pend=tokExtraer(add),guardado=saveMods();
  refreshMods();render();renderMods();
  tokGuardar(pend).then(ok=>{if(!ok)Dlg.si(T('Las imágenes del manual no se han podido guardar y solo durarán esta sesión. Las fichas sí se han guardado.'),{aceptar:T('Entendido'),cancelar:T('Cerrar')});});
  setTimeout(()=>{if(guardado)toast(add.map(md=>`«${md.n}» añadido y activado (${modCounts(md)||'vacío'})`).join(' · '));},0);
  return add;
}
const modCounts=md=>{const c=[];
  for(const[k,one]of MOD_TYPES){
    if(k==='rasgos'){const r=md.rasgos||[],sb=r.filter(x=>x&&x.tipo==='Subclase').length,op=r.filter(x=>x&&x.tipo==='Opción de clase').length,rs=r.length-sb-op;
      if(sb)c.push(`${sb} ${sb===1?'subclase':'subclases'}`);if(rs)c.push(`${rs} ${rs===1?'rasgo':'rasgos'}`);if(op)c.push(`${op} ${op===1?'opción de clase':'opciones de clase'}`);continue;}
    const n=(md[k]||[]).length;if(n)c.push(`${n} ${n===1?one:k}`);}
  return c.join(' · ');};
export function _set_MODS(v){return MODS=v;}
export {PKEY,EKEY,SKEY,LBKEY,SCHOOLS,lsGet,lsSet,MKEY,MOD_TYPES,offFold,OFFICIAL_BYO,MODS,MODCR,MODTB,loadMods,cleanMods,mods,modOnG,esManualJug,modJugG,_mc,campMan,campModId,modOn,activeModsG,activeMods,manDisponibles,manSet,modSlug,modAbbr,saveMods,TOKC,tokKey,imgKey,tokDB,tokExtraer,tokGuardar,tokBoot,CLASE_MEC,modClaseMec,modFusionar,modTable,tableToMod,refreshMods,parseModule,importModule,modCounts};
