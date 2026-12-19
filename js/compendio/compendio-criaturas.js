import '../portada/portada-barra-y-vida.js';
import {$,crNum,esc,SIZE,tr,TYPE} from '../nucleo/utilidades-iniciales.js';
import {allBest,crCensurada,safe,searchBest} from './bestiario-datos.js';
import {mods} from './modulos.js';
import {fold} from './conjuros-datos.js';
import {LIBROS_CM} from './compendio.js';
import {GK,gkBusca,gkCintas,gkIni,gkMarcadas,gkSep,gkTab,gkTrasLista,gkTxtO} from './compendio-libros.js';
import {curView,goA,hvGo,hvKey} from './compendio-rutas.js';
function crSrc(m){return m.src??'';}
const badge=(t,c='')=>`<span class="badge ${c}">${esc(t)}</span>`;
/* Etiquetas de fuente: el manual del módulo, los otros manuales que también lo recogen, y «Pendiente de revisar» en lo importado sin revisar. */
/* Etiqueta del manual: la abreviatura del módulo (XMM) y no el nombre entero */
function crSrcAb(m){const s=crSrc(m);if(s&&m._mk&&String(m._mk).startsWith('mod:')){const md=mods().list.find(x=>x.id===String(m._mk).split(':')[1]);if(md&&md.ab)return md.ab;}return s;}
function crBadges(m){const s=crSrc(m);return (s?badge(crSrcAb(m)):'')+(m._also||[]).map(a=>badge(a)).join('')+(m.pend?badge('Pendiente de revisar','pend'):'');}
/* Fuente en la tira de datos de la ficha de criatura (sbHTML, sin encuentro): la sigla del manual y la página, con el nombre completo en title.
   Solo se ve en el Bestiario (C3), en la misma fila que CA, PG, velocidad e iniciativa; fuera del libro sigue oculta (.sb .sb-fu) */
function sbFuente(m){const p=m.pg?` p. ${m.pg}`:'';return `<div class="ln sb-fu" data-l="Fuente" title="${esc(crSrc(m)+p)}"><b>Fuente</b> <span>${esc(crSrcAb(m)+p).replace(/ p\. /g,' p.&nbsp;')}</span></div>`;}
let VC_RES=[],VC_ALL=[];
/* El jugador no ordena ni filtra por VD, CA o PG, ni busca en el texto de la ficha (le sale censurada: el orden, el filtro o la búsqueda la
   delatarían). Se ocultan el filtro de VD y esas opciones del orden; si estaban puestos vuelven a «cualquiera» y a «nombre». Con el DM
   (también al salir de «Ver como jugador») reaparecen. */
const VC_ORD_DM=['cr','ac','hp'];
function vcJug(jv){
  const cr=$('#vc-cr'),so=$('#vc-sort'),lb=cr.closest('label');
  if(jv&&cr.value)cr.value='';cr.hidden=jv;if(lb)lb.hidden=jv;
  for(const o of so.options)if(VC_ORD_DM.includes(o.value)){o.hidden=jv;o.disabled=jv;}
  if(jv&&VC_ORD_DM.includes(so.value))so.value='name';
}
/* Bestiario (C3): con la zona, #view-criaturas es un libro (la carcasa gk-, gkX con GK.tab='criaturas'). Mismos filtros, búsqueda y orden de
   siempre (searchBest, #vc-src, #vc-cr, #vc-ty, #vc-sort y las cabeceras data-csort); además, la cinta de letra filtra, el índice lleva
   cabeceras (de letra, de VD o de tipo según el orden) y cada fila sus chips de tipo y VD (y CA o PG si se ordena por ellas, fuera del modo
   seguro). La entrada abierta es la ficha real (renderFicha → crActions + sbHTML), con sus tiradas y «Añadir al combate». Sin tope de filas,
   como siempre: el bestiario entero (unas 520 criaturas con los cinco manuales) se pinta en unos 8 ms. */
function renderCreatureView(){
  const gk=gkTab('criaturas')&&curView()==='criaturas'?LIBROS_CM.criaturas:null;if(gk)GK.tab='criaturas';
  VC_ALL=allBest();
  const types=[...new Set(VC_ALL.map(m=>m.ty).filter(Boolean))].sort((a,b)=>tr(TYPE,a).localeCompare(tr(TYPE,b),'es'));
  const ts=$('#vc-ty');if(ts.options.length<=1)ts.innerHTML='<option value="">Cualquier tipo</option>'+types.map(t=>`<option value="${esc(t)}">${esc(tr(TYPE,t))}</option>`).join('');
  if(gk)gkCintas(VC_ALL,gk);
  const jv=crCensurada(null);vcJug(jv);   // el jugador: sin VD, CA ni PG en filtros, orden ni búsqueda (ni en la columna VD)
  const ty=ts.value,so=$('#vc-sort').value,sort=jv&&VC_ORD_DM.includes(so)?'name':so,le=gk&&GK.letra,mk=gk&&gkMarcadas('criaturas');
  // C6: primero las que coinciden como siempre (searchBest: nombre, inglés y tipo) y, detrás, las que solo lo dicen en su ficha (rasgos,
  // acciones, sentidos, idiomas…); cada parte en el orden elegido
  const q=$('#vc-q').value.trim(),fq=fold(q),src=$('#vc-src').value,crv=jv?'':$('#vc-cr').value,si=new Set(q?searchBest(q,src,crv):[]);
  // el jugador: la parte «también en el texto» solo mira el tamaño (nombre, inglés y tipo ya van en searchBest); nada de rasgos, acciones,
  // sentidos ni idiomas. Sin gkTxtO: su caché es por criatura y guarda el texto completo del DM
  const txJ=m=>fold(tr(SIZE,m.sz||'')+' '+(m.sz||''));
  const bus=gkBusca(searchBest('',src,crv).filter(m=>(!ty||m.ty===ty)&&(!le||gkIni(gk,m)===le)&&(!mk||mk(m))),q&&fq,m=>si.has(m),jv?txJ:m=>gkTxtO(m,m=>[m.tyl,m.sp,m.sk,m.im,m.re,m.vu,m.in,m.se,m.la,m.eq,m.t,m.a,m.b,m.r,m.l]));
  const byN=(a,b)=>a.n.localeCompare(b.n,'es');
  const orden=sort==='cr'?(a,b)=>crNum(a.cr)-crNum(b.cr)||byN(a,b):sort==='ac'?(a,b)=>(b.ac??-1)-(a.ac??-1)||byN(a,b):sort==='hp'?(a,b)=>(b.hp??-1)-(a.hp??-1)||byN(a,b)
    :sort==='ty'?(a,b)=>tr(TYPE,a.ty||'').localeCompare(tr(TYPE,b.ty||''),'es')||byN(a,b):byN;
  const ntx=bus.n,itx=bus.nom.length,res=bus.nom.sort(orden).concat(bus.txt.sort(orden));GK.ntxt=gk?ntx:0;
  VC_RES=res;
  $('#vc-count').textContent=VC_ALL.length?`${res.length} criaturas`:'';
  const th=(k,l,c='')=>`<th${c?` class="${c}"`:''}><button type="button" data-csort="${k}"${sort===k?' aria-sort="ascending"':''}>${l}</button></th>`;
  // con el libro: cabecera de grupo (letra, VD o tipo, según el orden; sin cabeceras al ordenar por CA o PG) y chips (data-gkver) de tipo y VD
  const sf=safe(),gv=gk?' data-gkver':'',gn=gk&&!sf?{ac:sort==='ac',hp:sort==='hp'}:{};
  const nc=(sf?5:7)-(jv?1:0);   // el jugador: sin la columna VD (de la criatura solo ve nombre, tipo, tamaño e imagen)
  let grp=null;const grupo=sort==='cr'&&!jv?m=>'VD '+(m.cr??'–'):sort==='ty'?m=>tr(TYPE,m.ty||'')||'Sin tipo':sort==='ac'||sort==='hp'?null:m=>gkIni(gk,m);
  const cab=m=>{if(!gk||!grupo)return '';const g=grupo(m);if(g===grp)return '';grp=g;return `<tr class="gk-grupo" aria-hidden="true"><td colspan="${nc}">${esc(g)}</td></tr>`;};
  const sep=i=>ntx&&i===itx?(grp=null,gkSep(ntx,nc)):'';   // C6: «También en el texto»
  $('#vc-list').innerHTML=res.length?`<div class="sptwrap"><table class="sptable crtable"><thead><tr>${th('name','Nombre')}${th('ty','Tipo')}<th>Tamaño</th>${jv?'':th('cr','VD','num')}${sf?'':th('ac','CA','num')+th('hp','PG','num')}<th>Manual</th></tr></thead><tbody>${res.map((m,i)=>`${sep(i)}${cab(m)}<tr class="sprow" data-i="${i}" tabindex="0" aria-expanded="false"><td>${esc(m.n)}${goA('criaturas',m.n)}${m.id?'<span class="mine">mía</span>':''}${m.en&&m.en!==m.n?`<i class="ven">${esc(m.en)}</i>`:''}</td><td data-l="Tipo"${gv}${m.ty?'':' data-e'}>${esc(tr(TYPE,m.ty||''))}</td><td data-l="Tamaño">${esc(tr(SIZE,m.sz||''))}</td>${jv?'':`<td class="num" data-l="VD"${gv}>${esc(m.cr??'–')}</td>`}${sf?'':`<td class="num" data-l="CA"${gn.ac?gv:''}>${m.ac??'–'}</td><td class="num" data-l="PG"${gn.hp?gv:''}>${m.hp??'–'}${m.hd?`<small>${esc(m.hd)}</small>`:''}</td>`}<td class="src" data-l="Manual">${crBadges(m)||'–'}</td></tr>`).join('')}</tbody></table></div>`:VC_ALL.length?'<div class="empty">Nada coincide con esos filtros.</div>':'<div class="empty">No hay criaturas: activa un módulo en <a href="#modulos"><svg class="ic" aria-hidden="true"><use href="#i-box"/></svg> Módulos</a>, o crea las tuyas desde el bestiario.</div>';
  if(gk)gkTrasLista(gk,VC_ALL,res);
}
$('#vc-list').addEventListener('click',e=>{
  const h=e.target.closest('[data-csort]');if(h){$('#vc-sort').value=h.dataset.csort;renderCreatureView();return;}
  hvGo(e,()=>'criaturas',()=>VC_RES);
});
$('#vc-list').addEventListener('keydown',e=>hvKey(e,()=>'criaturas',()=>VC_RES));
const vcFiltra=()=>{renderCreatureView();const p=$('#gk-indice-criaturas');if(p)p.scrollTop=0;};   // al cambiar un filtro, el índice del libro vuelve arriba
{let t=0;$('#vc-q').addEventListener('input',()=>{clearTimeout(t);t=setTimeout(vcFiltra,150);});}   // al teclear, un respiro de 150 ms antes de filtrar (como #cm-q y #vs-q)
for(const id of ['#vc-src','#vc-cr','#vc-ty','#vc-sort'])$(id).addEventListener('input',vcFiltra);
export {crSrc,badge,crSrcAb,crBadges,sbFuente,VC_RES,VC_ALL,renderCreatureView,vcFiltra};
