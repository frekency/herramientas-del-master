import './modulos.js';
import {$,esc,sgn} from '../nucleo/utilidades-iniciales.js';
import {cleanList,MY} from './bestiario-datos.js';
import {toast} from '../combate/combate.js';
import {rich} from './ficha-criatura.js';
import {separaPerfil} from './perfil-conjuro.js';
import {activeMods,EKEY,importModule,LBKEY,lsGet,lsSet,mods,offFold,PKEY,SCHOOLS,SKEY} from './modulos.js';
import {GRP,grpSync} from '../campana/grupos-campana.js';
import {mdRef,TABLES} from './tablas.js';
import {modPesoMio} from './modulo-campana.js';
import {pendBar} from './modulos-pantalla.js';
import {modVeJug,refreshCompView} from '../nucleo/jugador.js';
import {CP,cpLoad} from '../campana/campana-datos.js';
import {_set_cpLoaded,cpLoaded} from '../campana/campana.js';
import {mcCompartidos} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
let PARTY=lsGet(PKEY), PRESETS=lsGet(EKEY), SPELLS={}, SPELL_LIST=[];
PARTY=cleanList(PARTY,false);PRESETS=cleanList(PRESETS,false);
for(const p of PARTY)p.tyl=pcSub(p);
function pcSub(p){return [p.cls,p.esp,p.tf,p.jug].filter(Boolean).join(' · ')||'Personaje';}
function saveParty(){lsSet(PKEY,PARTY);}
function savePresets(){lsSet(EKEY,PRESETS);}
/* Encuentros «individuales»: los de la campaña «local» (BASE), que la cuenta sincroniza como 'encuentros', vistos desde otra campaña (en la web
   «local» se oculta y se abre otra; lo bajado de la cuenta queda en la clave de BASE). Con «local» activa no hay individuales: son PRESETS.
   presetsIndividuales: solo lectura, una copia nueva en cada llamada (sin efectos). Solo los que tienen id (texto) e items (lista).
   presetsIndividualesGuarda: escribe la lista en BASE (el vigilante de datos-personales.js la sube a la cuenta solo); lo que presetsIndividuales
   no enseña (sin id, sin items…) se conserva tal cual al final. Solo lo usa el «adoptar» de partida-encuentro.js. */
const presetValido=x=>!!x&&typeof x==='object'&&!Array.isArray(x)&&typeof x.id==='string'&&!!x.id&&Array.isArray(x.items);
function presetsIndividualesCrudos(){const C=Store.campaigns;try{const a=JSON.parse(C.readIn(C.BASE,EKEY)||'null');return Array.isArray(a)?a:[];}catch{return [];}}
function presetsIndividuales(){
  const C=Store.campaigns;if(C.active()===C.BASE)return [];
  return cleanList(presetsIndividualesCrudos(),false).filter(presetValido);
}
function presetsIndividualesGuarda(lista){
  const C=Store.campaigns;if(C.active()===C.BASE||!Array.isArray(lista))return false;   // con «local» activa, su clave es la de PRESETS: no se toca por aquí
  const resto=presetsIndividualesCrudos().filter(x=>x&&typeof x==='object'&&!Array.isArray(x)&&!presetValido(x));
  try{return C.writeIn(C.BASE,EKEY,JSON.stringify([...lista,...resto]));}catch{return false;}
}
function backupData(){if(!cpLoaded){cpLoad();_set_cpLoaded(true);}grpSync();return {bestiario:MY,grupo:PARTY,grupos:GRP,encuentros:PRESETS,tablas:TABLES,modulos:mods(),campana:{items:CP}};}

/* conjuros: CSV propio (en este navegador) o el archivo del tracker */
function parseCSV(t){
  const rows=[];let row=[],f='',q=false;
  for(let i=0;i<t.length;i++){const ch=t[i];
    if(q){if(ch==='"'){if(t[i+1]==='"'){f+='"';i++;}else q=false;}else f+=ch;}
    else if(ch==='"')q=true;
    else if(ch===','){row.push(f);f='';}
    else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;row.push(f);rows.push(row);row=[];f='';}
    else f+=ch;}
  if(f||row.length){row.push(f);rows.push(row);}
  return rows.filter(r=>r.some(x=>x.trim()));
}
function spellsFromCSV(text){
  const rows=parseCSV(text.replace(/^﻿/,''));if(rows.length<2)throw new Error('el archivo está vacío');
  const H=rows[0].map(h=>h.trim().toLowerCase()),col=k=>H.indexOf(k);
  if(col('name')<0||col('level')<0)throw new Error('faltan las columnas «name» y «level»');
  const yes=v=>/^(true|sí|si|x|1)$/i.test(String(v||'').trim());
  return rows.slice(1).map(r=>{
    const g=k=>{const i=col(k);return i<0?'':String(r[i]??'').trim();};
    const det=g('details').split('\n').map(s=>s.trim()).filter(Boolean);
    const lvRaw=g('level'),comp=[yes(g('verbal'))&&'V',yes(g('somatic'))&&'S',yes(g('material'))&&('M'+(g('cost')&&g('cost')!=='~'?` (${g('cost')})`:''))].filter(Boolean).join(', ');
    return {n:g('name'),en:g('name_ingles'),lv:/truco/i.test(lvRaw)?0:(parseInt(lvRaw,10)||0),fl:g('flavour'),d:g('description'),
      dur:det[0]||'',rg:det[1]||'',ct:det[2]||'',comp,conc:yes(g('concentration')),rit:yes(g('ritual')),use:g('como_usar'),
      cls:g('clase del hechizo').split(',').map(s=>s.trim()).filter(Boolean),sch:Object.keys(SCHOOLS).find(k=>yes(g(k)))||'',pg:g('page')};
  }).filter(s=>s.n);
}
// Conjuros: los de los módulos activos. Un conjuro de un manual sustituye al de otro con el mismo nombre.
const fold=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
// Libros registrados: [{n:'Manual del Jugador 2024',ab:'XPHB',spells:[…]}], guardados solo en este navegador.
const KNOWN_BOOKS=[['manual del jugador','XPHB'],['guia del master','XDMG'],['manual de monstruos','XMM'],['xanathar','XGE'],['tasha','TCE']];
const bookAbbr=n=>(KNOWN_BOOKS.find(([k])=>offFold(n).includes(k))||[])[1]||n;
const ABBR_BOOK={mdj:'Manual del Jugador 2024',gdm:'Guía del Máster 2024',mdm:'Manual de Monstruos 2024'};
const pgNum=pg=>(String(pg??'').match(/\d+/)||[''])[0];
const spellSrcLabel=s=>`${s.ab||s.book||'Libro'}${pgNum(s.pg)?` p. ${pgNum(s.pg)}`:''}`;
const spellSrcFull=s=>`${s.book||'Libro'}${pgNum(s.pg)?`, p. ${pgNum(s.pg)}`:''}`;
function getBooks(){
  let b=lsGet(LBKEY);if(Array.isArray(b))return b;
  const old=lsGet(SKEY)||[];b=[];   // migración del formato anterior (una sola lista sin nombre)
  if(old.length){const ab=(String(old[0].pg||'').match(/[A-Za-z]+$/)||[''])[0];const n=ABBR_BOOK[ab.toLowerCase()]||'Libro importado';b=[{n,ab:ab||bookAbbr(n),spells:old}];lsSet(LBKEY,b);lsSet(SKEY,[]);}
  return b;
}
function saveBooks(b){if(!lsSet(LBKEY,b))toast('El navegador no deja guardar tantos datos; el libro solo durará esta sesión');}
function setSpells(arr){
  SPELL_LIST=[...arr].sort((a,b)=>a.n.localeCompare(b.n,'es'));
  SPELLS=Object.fromEntries(SPELL_LIST.map(s=>[s.n.toLowerCase(),s]));
  for(const s of SPELL_LIST)if(s.en)SPELLS[s.en.toLowerCase()]??=s;
  $('#spells-dl').innerHTML=SPELL_LIST.map(s=>`<option value="${esc(s.n)}">${s.lv?'Nivel '+s.lv:'Truco'}${s.en?' · '+esc(s.en):''}</option>`).join('');
  const txt=SPELL_LIST.length?`${SPELL_LIST.length} conjuros`:'Sin conjuros: activa un módulo';
  for(const id of ['#spcount','#bk-count'])if($(id))$(id).textContent=txt;
  const fu=$('#vs-fu'),cur=fu.value,names=[...new Set(SPELL_LIST.map(s=>s.book||'Libro'))];
  fu.innerHTML='<option value="">Todas las fuentes</option>'+names.map(n=>`<option value="b:${esc(n)}">${esc(n)}</option>`).join('');
  fu.value=[...fu.options].some(o=>o.value===cur)?cur:'';
  try{refreshCompView();}catch{}   // al cargar aún no existe la vista; showView la pinta después
}
function mergeSpells(){
  const by=new Map();
  const mds=[...activeMods().filter(modVeJug),...mcCompartidos()],
    listas=mds.flatMap(md=>(md.clases||[]).filter(c=>c&&Array.isArray(c.conj)).map(c=>[c.n,new Set(c.conj.map(fold))]));   // clase de un módulo que trae su lista (x.conj): se añade a los conjuros de los demás manuales
  const lib=mds.sort((a,b)=>modPesoMio(a)-modPesoMio(b)).flatMap(md=>(md.conjuros||[]).map(s=>({...s,book:md.n,ab:md.ab,_mid:md.id,_mine:!!modPesoMio(md)})));
  for(const s of lib){
    const b={...s,src:'lib'};
    for(const [n,L] of listas)if(L.has(fold(b.n))&&!(b.cls||[]).some(c=>fold(c)===fold(n)))b.cls=[...(b.cls||[]),n];
    by.set(fold(b.n),b);
  }
  setSpells([...by.values()]);
}
const SCH_KEY=s=>{const f=fold(s);return Object.keys(SCHOOLS).find(k=>k===f||fold(SCHOOLS[k])===f)||'';};
const yesNo=v=>v===true||/^(true|s[ií]|si|x|1)$/i.test(String(v??'').trim());
function normSpell(x){
  const lv=/truco|cantrip/i.test(String(x.lv))?0:Math.max(0,Math.min(9,parseInt(x.lv,10)||0));
  const cls=Array.isArray(x.cls)?x.cls:String(x.cls||'').split(',');
  const str=v=>v==null?'':String(v).trim();
  return {n:str(x.n),en:str(x.en),lv,fl:str(x.fl),d:str(x.d),dur:str(x.dur),rg:str(x.rg),ct:str(x.ct),comp:str(x.comp),
    conc:yesNo(x.conc),rit:yesNo(x.rit),use:str(x.use),cls:cls.map(c=>String(c).trim()).filter(Boolean),sch:SCH_KEY(x.sch),pg:str(x.pg),
    ...(x.pend?{pend:true}:{}),...(Array.isArray(x.dudas)&&x.dudas.length?{dudas:x.dudas.map(String)}:{})};
}
// Devuelve [{n,ab,spells}]. Acepta {libro,abrev,conjuros:[…]}, una lista (cada conjuro puede llevar su «libro») o el CSV.
function parseBook(data,fileName){
  let top={},list;
  if(typeof data==='string'){const s=data.trim();if(/^[\[{]/.test(s))data=JSON.parse(s);else list=spellsFromCSV(s);}
  if(!list){if(Array.isArray(data))list=data;else{top=data||{};list=top.conjuros||top.spells;}
    if(!Array.isArray(list))throw new Error('el JSON debe tener la lista de conjuros en «conjuros»');}
  const guess=()=>{const ab=(String(list.find(x=>x&&x.pg)?.pg||'').match(/[A-Za-z]+$/)||[''])[0];return ABBR_BOOK[ab.toLowerCase()]||String(fileName||'Libro importado').replace(/\.[^.]+$/,'');};
  const dflt=String(top.libro||top.nombre||top.book||'').trim()||guess();
  const groups=new Map();
  for(const x of list){if(!x||!x.n)continue;const n=String(x.libro||dflt).trim();
    if(!groups.has(n))groups.set(n,{n,ab:String((n===dflt&&(top.abrev||top.abreviatura))||bookAbbr(n)).trim(),spells:[]});
    groups.get(n).spells.push(normSpell(x));}
  if(!groups.size)throw new Error('ningún conjuro tiene «n» (nombre)');
  return [...groups.values()];
}
for(const id of ['#md-file','#md-byofile'])$(id).addEventListener('change',e=>{
  const f=e.target.files[0];if(!f)return;const rd=new FileReader(),ref=id==='#md-byofile'?mdRef:'';
  rd.onload=()=>{try{importModule(String(rd.result),f.name,ref);}catch(err){toast('No he podido leer ese archivo: '+err.message);}e.target.value='';};
  rd.readAsText(f,'utf-8');
});
$('#md-urlform').addEventListener('submit',e=>{
  e.preventDefault();const u=$('#md-url').value.trim();if(!u)return;
  fetch(u).then(r=>{if(!r.ok)throw new Error('respuesta '+r.status);return r.text();}).then(x=>{importModule(x,new URL(u).pathname.split('/').pop()||new URL(u).hostname);$('#md-url').value='';})
    .catch(err=>toast(/fetch|network|Failed/i.test(err.message)?'No he podido descargarlo (el sitio no lo permite). Descárgalo y usa «Cargar archivo».':'No he podido leerlo: '+err.message));
});
const spLevel=lv=>lv?T(`Nivel ${lv}`):T('Truco');
/* cada línea del texto, un párrafo; las filas de una tabla («| a | b |») y las viñetas seguidas van juntas, que si no rich() haría una tabla o una lista de cada una */
const parrafos=t=>String(t||'').replace(/^• ?/gm,'- ').replace(/\n+/g,'\n\n').replace(/\|\n\n(?=\|)/g,'|\n').replace(/^(- .*)\n\n(?=- )/gm,'$1\n').replace(/\|\n(?=(\|[^\n]*\|)\n\|(?: -{3,} \|)+)/g,'|\n\n').replace(/^\| (\d+)–(\d+) \|/gm,'| $1\u2060–\u2060$2 |');   // «9–10» no se parte
function spellBody(s,dc){
  if(!s)return '<p class="hint" style="display:block">Este conjuro no está en ningún módulo activo. Actívalo o añade tu copia del libro en <a href="#modulos"><svg class="ic" aria-hidden="true"><use href="#i-box"/></svg> Módulos</a> para ver la descripción.</p>';
  const {texto,perfil}=separaPerfil(s.d,rich),use=s.use||'',tds=use.match(/TdS\s*(\w+)/i);
  return `${pendBar('conjuros',s)}${s.fl?`<p class="spfl">${esc(s.fl)}</p>`:''}
    <div class="spmeta">${[['Lanzamiento',s.ct,'lanz'],['Alcance',s.rg,'alc'],['Duración',s.dur,'dur'],['Componentes',s.comp,'comp'],['Escuela',SCHOOLS[s.sch],'esc'],['Clases',s.cls.join(', '),'cls'],['Fuente',spellSrcFull(s),'fu']].filter(x=>x[1]).map(([l,v,k])=>k==='fu'
      // la fuente no se parte: «p. 239» con espacio duro; en el libro, si la columna es estrecha, sale la sigla del módulo (spellSrcLabel) y el nombre completo queda en title
      ?`<span data-sp="fu" title="${esc(v)}"><b>${l}</b> <span class="sp-fu-l">${esc(v).replace(/ p\. /g,' p.&nbsp;')}</span><span class="sp-fu-c">${esc(spellSrcLabel(s)).replace(/ p\. /g,' p.&nbsp;')}</span></span>`
      :`<span data-sp="${k}"><b>${l}</b> ${esc(v)}</span>`).join('')}
    ${tds?`<span data-sp="ts"><b>Salvación</b> ${esc(tds[1])}${dc?` · <span class="dc">CD ${dc}</span>`:''}</span>`:''}</div>
    <div class="spdesc">${rich(parrafos(texto)).replace(/<\/table>\s*<br>/g,'</table>')}${perfil}</div>`;
}
/* Con qué espacio se lanzó el último conjuro de cada personaje: {id → {n, L}}. Mientras dura la sesión de la app, los dados de ese conjuro son los de su espacio, hasta que lance otro o recupere
   el espacio en un descanso (usados: los gastados por nivel) */
const LANZADO=new Map();
const spLanzado=(id,n,usados)=>{const x=LANZADO.get(id);return x&&x.n===fold(n)&&(usados||[])[x.L-1]>0?x.L:0;};
const spLanza=(id,n,L)=>{LANZADO.set(id,{n:fold(n),L});};
/* lo que se puede elegir al lanzar uno: un renglón por nivel de espacio que quede, con sus dados. fn(L) */
function spOpciones(sp,spc,lv,fn){
  return Ficha.conjuroNiveles(spc,lv).map(({L,quedan})=>{const d=sp&&Ficha.conjuroDados(sp,{L,mod:spc.mod}),x=d&&(d.otro||d);
    return {t:`Nivel ${L}`+(d&&d.sube?` · ${/rayo/.test(d.nota)?d.nota:x.dado}`:'')+` · ${quedan===1?'queda 1':'quedan '+quedan}`,fn:()=>fn(L)};});
}
function spellsHTML(p,c){
  const s=p.spc;if(!s)return '';
  const by={};for(const n of s.list||[]){const sp=SPELLS[n.toLowerCase()];(by[sp?sp.lv:'?']??=[]).push({n,sp});}
  const slots=(s.slots||[]).map((mx,i)=>mx?`<span class="slot" title="Espacios de nivel ${i+1}"><b>${i+1}</b><span class="pips">${Array.from({length:mx},(_,k)=>`<button type="button" class="pip u ${k<(s.used?.[i]||0)?'on':''}" data-act="slot" data-lv="${i+1}" data-v="${k+1}" aria-label="Espacio de nivel ${i+1} gastado"></button>`).join('')}</span></span>`:'').join('');
  const atk=s.atk!=null&&s.atk!==''?` <button type="button" class="rl" data-roll="hit" data-mod="${+s.atk}" data-lbl="ataque de conjuro" title="Ataque de conjuro">${sgn(+s.atk)}</button>`:'';
  const lvls=Object.keys(by).sort((a,b)=>(a==='?')-(b==='?')||a-b);
  return `<div data-pc="${p.id}"><h4><span>${T('Conjuros')}${s.ab?` · ${esc(T(s.ab))}`:''}</span><span class="spmeta-h">${s.dc?`<span class="dc">CD ${s.dc}</span>`:''}${atk}</span></h4>
    ${slots?`<div class="slots">${slots}</div>`:''}
    ${lvls.map(lv=>`<div class="lvl">${lv==='?'?'Sin datos':spLevel(+lv)}</div>`+by[lv].map(({n,sp})=>{
      const use=sp?.use||'',L=sp?spLanzado(p.id,sp.n,s.used):0,d=sp&&(sp.lv||s.nv)?Ficha.conjuroDados(sp,{L:L||sp.lv,nv:s.nv,mod:s.mod,trucos:s.trucos}):null;
      const tira=(x,cura)=>`<button type="button" class="rl" data-roll="dmg" data-ex="${esc(x.dado)}" data-ty="${esc(cura?'curación':x.dmg.toLowerCase())}" data-lbl="${esc(sp.n)}"${cura?' data-cura':''} title="${cura?'Tirar curación':'Tirar daño'}${x.dmg?': '+esc(x.dmg):''}">${esc(x.dado)}</button>`;
      return `<details class="spell"><summary><b>${esc(sp?sp.n:n)}</b><span class="spm">${esc([sp?.ct,(sp?.rg||'').split(' / ')[0]].filter(Boolean).join(' · '))}</span>${sp?.conc?'<span class="tag" title="Concentración">C</span>':''}${sp?.rit?'<span class="tag" title="Ritual">R</span>':''}
        ${/ata/i.test(use)&&atk?atk:''}${/TdS/i.test(use)&&s.dc?`<span class="dc">${esc(use.replace(/TdS\s*/i,'').replace(/\.$/,''))} CD ${s.dc}</span>`:''}${d?tira(d,d.cura)+(d.otro?tira(d.otro):''):''}${d&&d.nota||L>sp?.lv?`<span class="spm">${esc([d&&d.nota,L>sp.lv?'espacio de nivel '+L:''].filter(Boolean).join(' · '))}</span>`:''}
        <button type="button" class="btn sm" data-act="cast" data-sp="${esc(sp?sp.n:n)}" data-lv="${sp?sp.lv:0}">Lanzar</button></summary>
        <div class="spbody">${spellBody(sp,s.dc)}</div></details>`;}).join('')).join('')}
  </div>`;
}

export function _set_PARTY(v){return PARTY=v;}
export function _set_PRESETS(v){return PRESETS=v;}
export {PARTY,PRESETS,SPELLS,SPELL_LIST,pcSub,saveParty,savePresets,presetsIndividuales,presetsIndividualesGuarda,backupData,parseCSV,spellsFromCSV,fold,KNOWN_BOOKS,bookAbbr,ABBR_BOOK,pgNum,spellSrcLabel,spellSrcFull,getBooks,saveBooks,setSpells,mergeSpells,SCH_KEY,yesNo,normSpell,parseBook,spLevel,spellBody,spellsHTML,spLanzado,spLanza,spOpciones};
