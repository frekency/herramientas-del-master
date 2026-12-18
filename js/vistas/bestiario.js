import '../combate/combate-iniciativa.js';
import {$,esc,ic,SIZE,tr,TYPE} from '../servicios/utilidades-iniciales.js';
import {allBest,crCensurada,safe,searchBest,tkey,tpl} from '../servicios/bestiario-datos.js';
import {crCensuraHTML,sbHTML} from './ficha-criatura.js';
import {giveBar} from './compendio-dar.js';
import {SCHOOLS} from '../servicios/modulos.js';
import {fold,SPELL_LIST,spellBody,SPELLS,spLevel} from '../servicios/conjuros-datos.js';
import {CM_TABS,cmBody,cmTb,compList,OBJ_KIND} from './compendio.js';
import {goP} from './compendio-rutas.js';
import {esJug} from './jugador.js';
import {crActions} from './paleta-comandos.js';
import {itBar} from './crear-contenido.js';
/* ---------- bestiario: vista ---------- */
let bSel=null;
// Tipos del buscador: las criaturas usan su clave del bestiario; el resto, «tipo:nombre»
const BTY=[['todo','Todo'],['criaturas','Criaturas','claw'],['conjuros','Conjuros','sparkle'],['objetos','Objetos','bag'],['dotes','Dotes','star'],['clases','Clases','shield'],['rasgos','Rasgos de clase','bolt'],['especies','Especies','people'],['trasfondos','Trasfondos','scroll'],['reglas','Reglas','book']];
const TY_ONE={criaturas:'Criatura',conjuros:'Conjuro',objetos:'Objeto',dotes:'Dote',clases:'Clase',subclases:'Subclase',rasgos:'Rasgo',especies:'Especie',trasfondos:'Trasfondo',reglas:'Regla',tablas:'Tabla aleatoria'};
let bTy=(()=>{try{return Store.get('b-ty')||'todo';}catch{return 'todo';}})();
const bTyOf=k=>{const p=String(k||'').split(':')[0];return TY_ONE[p]&&p!=='criaturas'?p:'criaturas';};
function cmSub(tab,x,sinPrecio){   // sinPrecio: la ficha del objeto ya lo enseña en su franja de datos (objDatos)
  if(tab==='subclases')return [x.cls,x._src].filter(Boolean).join(' · ');
  if(tab==='tablas')return [x.cat,'d'+cmTb(x).rows,x.rel&&x.rel.n&&('en «'+x.rel.n+'»'),x._camp&&'Homebrew',x._src&&!x._camp&&x._src].filter(Boolean).join(' · ');
  const s=tab==='objetos'?[x.t||OBJ_KIND[x.k],x.r,!sinPrecio&&x.precio]:tab==='dotes'?[x.cat&&'Dote '+(fold(x.cat)==='origen'?'de origen':x.cat.toLowerCase()),x.req]:tab==='clases'?[(x.info?.['Dado de puntos de golpe']||'').replace(/ (por nivel|per ).*/i,''),x.info?.['Característica principal']]:tab==='reglas'?[x.cat,(x._mine||x._camp)&&'Homebrew']:tab==='rasgos'?[x.cls+(x.sub?': '+x.sub:''),x.nv?'nivel '+x.nv:'opción']:tab==='especies'?[String(x.tam||'').replace(/\s*\(.*?\)/g,''),x.vel]:[x.dote];
  return [...s,x._src].filter(Boolean).join(' · ');
}
function bItem(k){
  const ty=bTyOf(k);
  if(ty==='criaturas')return tpl(k);
  const n=k.slice(ty.length+1);
  return ty==='conjuros'?SPELLS[n.toLowerCase()]||null:compFind(ty,n);
}
// peso en kg de un objeto del compendio: el campo `peso` o, si el módulo solo lo trae en la descripción («<b>Peso:</b> 2,5 kg» / «125 g»), sacado de ella
function objPeso(x){
  if(!x)return null;
  if(x.peso!=null&&Number.isFinite(Number(x.peso)))return Number(x.peso);
  const m=String(x.d||'').match(/Peso:<\/b>\s*([\d.,]+)\s*(kg|g)\b/i);
  if(m){const v=parseFloat(m[1].replace(',','.'));if(Number.isFinite(v))return m[2].toLowerCase()==='g'?v/1000:v;}
  return null;
}
/* Ficha de un objeto del compendio (bOtherView: libro, ficha suelta y buscador): el peso y el valor van en una franja de datos bajo el
   subtítulo (objFranja), no en el subtítulo ni en la descripción. Solo presentación (los datos no cambian): el peso sale del texto tal como
   viene («3 kg», «125 g», «variable», «—») o, si el módulo solo lo trae en el campo, de `peso` (kg); el valor, de `precio` o del texto. De la
   descripción que se pinta se quitan la celda «Peso: …» de la tabla de datos (herramientas), los párrafos «<b>Peso:</b> …» y «<b>Precio:</b> …»
   (armas, armaduras, equipo) y el «<b>Peso:</b> … .» suelto (instrumentos). Las tablas de referencia con columna «Peso» no se tocan, ni el
   inventario del personaje, la revisión o la ventana flotante, que pintan el objeto a su manera. Las unidades las convierte unitsIn, como siempre. */
function objDatos(x){
  const txt=v=>String(v).replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim().replace(/\.$/,'');
  let peso='',valor='',d=typeof x.d==='string'?x.d:null;   // un módulo con otra cosa en d: no se toca
  const pon=(v,o)=>{if(o==='v'){if(!valor)valor=txt(v);}else if(!peso)peso=txt(v);return '';};
  if(d!=null)d=d.replace(/<td>\s*Peso:\s*([^<]*)<\/td>/i,(m,v)=>pon(v))
    .replace(/<p><b>Peso:<\/b>\s*([^<]*)<\/p>/i,(m,v)=>pon(v))
    .replace(/<p><b>Precio:<\/b>\s*([^<]*)<\/p>/i,(m,v)=>pon(v,'v'))
    .replace(/\s*<b>Peso:<\/b>\s*(\d+(?:[.,]\d+)?\s*(?:kg|g|lb)|—|variable)\s*\.?/i,(m,v)=>pon(v));
  if(!peso&&x.peso!=null&&x.peso!==''&&Number.isFinite(+x.peso))peso=+x.peso?String(Math.round(+x.peso*1000)/1000).replace('.',',')+' kg':'—';
  if((typeof x.precio==='string'||typeof x.precio==='number')&&String(x.precio).trim())valor=String(x.precio).trim();
  return {peso,valor,d};
}
/* Armas (C4): el daño, las propiedades y la maestría del texto («<b>Daño:</b> …» y compañía) pasan a la misma franja, delante del peso y el valor
   (o.arma: [[etiqueta, dato], …]); el texto pintado ya no los repite. Solo presentación, como objDatos: los datos no cambian */
function armaDatos(o){
  if(o.d==null)return o;const fs=[];
  for(const l of ['Daño','Propiedades','Maestría'])o.d=o.d.replace(new RegExp('<p><b>'+l+':</b>\\s*([^<]*)</p>','i'),(m,v)=>{const t=v.replace(/\s+/g,' ').trim().replace(/\.$/,'');if(t)fs.push([l,t]);return t?'':m;});
  o.arma=fs;return o;
}
const objFranja=o=>o.peso||o.valor||(o.arma||[]).length?`<dl class="objdatos">${[...(o.arma||[]),['Peso',o.peso],['Valor',o.valor]].filter(r=>r[1]).map(([l,v])=>`<div class="objdato"><dt>${l}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`:'';
function compFind(tab,n){const f=fold(n);return compList(tab).find(x=>fold(x.n)===f)||null;}
function searchAll(ty,q,cat=''){
  const fq=fold(q),hit=n=>!fq||fold(n).includes(fq),out=[];
  if(ty==='conjuros'||ty==='todo')for(const s of SPELL_LIST)if(hit(s.n)||(s.en&&hit(s.en)))out.push({ty:'conjuros',k:'conjuros:'+s.n,n:s.n,en:s.en,sub:[spLevel(s.lv),SCHOOLS[s.sch],s.ab||s.book].filter(Boolean).join(' · ')});
  for(const[tab] of CM_TABS)if(ty===tab||ty==='todo')for(const x of compList(tab))if((hit(x.n)||(tab==='reglas'&&x.cat&&hit(x.cat)))&&(!cat||(tab==='objetos'?x.k===cat:x.cat===cat)))out.push({ty:tab,k:tab+':'+x.n,n:x.n,sub:cmSub(tab,x)});
  if(ty==='todo')for(const m of searchBest(q))out.push({ty:'criaturas',k:tkey(m),n:m.n,en:m.en,cr:esJug()?undefined:m.cr,sub:`${tr(SIZE,m.sz||'')} · ${tr(TYPE,m.ty||'')}`});   // el jugador también las encuentra (sin VD): su ficha sale censurada
  return out.sort((a,b)=>(fold(b.n).startsWith(fq)-fold(a.n).startsWith(fq))||a.n.localeCompare(b.n,'es'));
}
function renderBest(){
  $('#b-ty').innerHTML=BTY.map(([k,l,i])=>`<button type="button" role="tab" data-bty="${k}" aria-selected="${k===bTy}">${i?ic(i)+' ':''}${l}</button>`).join('');
  const cr=bTy==='criaturas';$('#b-src').hidden=!cr;$('#b-cr').hidden=!cr||esJug();   // el jugador no filtra por VD (searchBest también lo ignora)
  if(esJug())$('#b-cr').value='';
  {const sel=$('#b-cat'),on=['objetos','dotes','reglas'].includes(bTy);sel.hidden=!on;
   if(on&&sel.dataset.ty!==bTy){const L=compList(bTy),cats=bTy==='objetos'?Object.entries(OBJ_KIND):[...new Set(L.map(x=>x.cat).filter(Boolean))].sort((a,b)=>a.localeCompare(b,LANG)).map(c=>[c,c]);
     sel.innerHTML='<option value="">Cualquier categoría</option>'+cats.map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join('');sel.dataset.ty=L.length?bTy:'';}}
  $('#b-q').placeholder=cr?'Buscar (nombre, en inglés o tipo)':bTy==='todo'?'Buscar en todo el compendio':`Buscar ${BTY.find(x=>x[0]===bTy)[1].toLowerCase()} por nombre`;
  if(!cr)renderBestOther();else{
  const res=searchBest($('#b-q').value,$('#b-src').value,$('#b-cr').value);
  $('#b-count').textContent=allBest().length?`${res.length} criaturas`:'Sin criaturas: activa un módulo en Módulos o crea las tuyas';
  $('#blist').innerHTML=res.slice(0,400).map(m=>{const k=tkey(m);return `<li><button type="button" data-act="bpick" data-k="${esc(k)}" class="${bSel===k?'on':''}"><span class="bn">${esc(m.n)}${m.id?'<span class="mine">mía</span>':''}</span><span class="bc">${esJug()?'':`VD ${esc(m.cr??'–')}`}</span><span class="bt">${m.en&&m.en!==m.n?`<i>${esc(m.en)}</i> · `:''}${esc(tr(SIZE,m.sz||''))} · ${esc(tr(TYPE,m.ty||''))} ${safe()?'':` · CA ${m.ac??'–'} · PG ${m.hp??'–'}`}</span></button></li>`;}).join('')||'<li class="hint" style="padding:12px">Nada coincide. Puedes crearla con «+ Nueva criatura».</li>';}
  if(bSel&&bTyOf(bSel)!=='criaturas'){$('#bview').innerHTML=bOtherView(bSel);return;}
  const m=tpl(bSel);
  $('#bview').innerHTML=m?(crCensurada(m)?goP('criaturas',m.n)+crCensuraHTML(m):crActions(m)+goP('criaturas',m.n)+sbHTML(m,null)):'<div class="empty">Elige algo de la lista para ver su ficha.<br><span class="hint">Las criaturas se añaden al combate; los conjuros, objetos, dotes, especies y trasfondos se dan a un personaje del grupo, y con una clase puedes crear uno nuevo.</span></div>';
}
function renderBestOther(){
  const q=$('#b-q').value.trim();
  if(bTy==='todo'&&!q){
    const n=[[allBest().length,'criaturas'],[SPELL_LIST.length,'conjuros'],...CM_TABS.map(([k])=>[compList(k).length,k])].filter(x=>x[0]);
    $('#b-count').textContent='';
    $('#blist').innerHTML=`<li class="hint" style="padding:12px">${n.length?`Escribe para buscar entre ${n.map(([c,l])=>`${c} ${l}`).join(', ')}.`:'No hay contenido: activa un módulo en Módulos.'}</li>`;return;
  }
  const res=searchAll(bTy,q,$('#b-cat').hidden?'':$('#b-cat').value),one=bTy==='todo';
  $('#b-count').textContent=`${res.length} resultado${res.length===1?'':'s'}${res.length>400?' (se muestran 400)':''}`;
  $('#blist').innerHTML=res.slice(0,400).map(r=>`<li><button type="button" data-act="bpick" data-k="${esc(r.k)}" class="${bSel===r.k?'on':''}"><span class="bn">${esc(r.n)}</span><span class="bc">${r.ty==='criaturas'?(esJug()?'':`VD ${esc(r.cr??'–')}`):one?`<span class="bk">${TY_ONE[r.ty]}</span>`:''}</span><span class="bt">${r.ty==='criaturas'&&one?'<span class="bk">Criatura</span> · ':''}${r.en&&r.en!==r.n?`<i>${esc(r.en)}</i> · `:''}${esc(r.sub)}</span></button></li>`).join('')||`<li class="hint" style="padding:12px">Nada coincide.</li>`;
}
function bOtherView(k,link=true){
  const ty=bTyOf(k),x=bItem(k);
  if(!x)return '<div class="empty">No está en ningún módulo activo.</div>';
  const ob=ty==='objetos'?objDatos(x):null;   // objetos: peso y valor en su franja, bajo el subtítulo (y fuera del subtítulo y del texto)
  if(ob&&(x.k==='arma'||x.arma))armaDatos(ob);   // armas: también daño, propiedades y maestría (C4)
  const sub=ty==='conjuros'?[spLevel(x.lv),SCHOOLS[x.sch],x.rit&&'ritual',x.conc&&'concentración'].filter(Boolean).join(' · '):[T(TY_ONE[ty]),cmSub(ty,x,!!ob)].filter(Boolean).join(' · ');
  return `${giveBar(ty,x.n)}${itBar(ty,x)}${link?goP(ty,x.n):''}<div class="sb" data-who="${esc(x.n)}"><h3>${esc(x.n)}</h3><div class="sub">${esc(sub)}</div>${ob?objFranja(ob):''}<hr>${ty==='conjuros'?spellBody(x):cmBody(ob&&ob.d!=null?{...x,d:ob.d}:x,ty)}</div>`;
}
export function _set_bSel(v){return bSel=v;}
export function _set_bTy(v){return bTy=v;}
export {bSel,BTY,TY_ONE,bTy,bTyOf,cmSub,bItem,objPeso,objDatos,armaDatos,objFranja,compFind,searchAll,renderBest,renderBestOther,bOtherView};
