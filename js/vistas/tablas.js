import './grupos-campana.js';
import {$,esc,ic,uid} from '../servicios/utilidades-iniciales.js';
import {cleanList} from '../servicios/bestiario-datos.js';
import {exampleTables} from '../servicios/estado-combate.js';
import {roll,toast} from './combate.js';
import {btAcc} from './compendio-dar.js';
import {lsGet,lsSet,MODTB} from '../servicios/modulos.js';
import {fold} from '../servicios/conjuros-datos.js';
import {pendBar} from './modulos-pantalla.js';
import {cmTab,cmTb,renderCompendio} from './compendio.js';
import {gkEntrada} from './compendio-libros.js';
import {_set_grDadosUlt} from './portada-barra-y-vida.js';
import {fichaHref,route,slugOf} from './compendio-rutas.js';
import {fichaFind} from './jugador.js';
import {Indice} from './paleta-comandos.js';
import {SB,SB_STORED,SB_USER} from '../servicios/campanas-cuentas-y-sincronizacion.js';
/* ---------- tablas aleatorias ---------- */
// Tabla: {id,n,rows,mode:'col'|'row',fmt,cols:[{id,n}],cells:{colId:[texto por fila]}}. Las filas que sobran al reducir se conservan.
const TKEY='combat-tables-v1';
let TABLES=cleanList(lsGet(TKEY),false),tbSel=TABLES[0]?.id||null,tbHist=[],tbT;
/* D6: «+ Nueva tabla» abre un borrador (tbBorr): fuera de TABLES (ni lista, ni lo guardado, ni el índice) hasta el primer cambio de nombre,
   filas, celdas, columnas, formato o modo; entonces entra en TABLES y la lista se repinta (el editor no, para no perder el foco) */
let tbBorr=null,tbVer=null,tbFoco=false;   // D8: tbVer, la tabla que enseña la página derecha del libro (#compendio/tablas/<slug>); tbFoco, llevar el foco al nombre al abrirla
/* D8: en el libro las tablas se abren por el slug de su nombre; un nombre libre (también frente a las de módulo, para que ninguna se tape en el índice) */
const tbNomLibre=(n,yo)=>{const usa=k=>!slugOf(k)||[...TABLES,...MODTB].some(t=>t!==yo&&slugOf(t.n)===slugOf(k));if(!usa(n))return n;let i=2;while(usa(n+' '+i))i++;return n+' '+i;};
function tbBorrPersiste(){const b=tbBorr;if(!b||JSON.stringify(b.t)===b.ini)return;tbBorr=null;if(!TABLES.includes(b.t))TABLES.push(b.t);try{tbPintaLista();}catch{}}
const saveTables=()=>{clearTimeout(tbT);tbBorrPersiste();try{Indice.invalida();}catch{}if(!lsSet(TKEY,TABLES))toast('No se han podido guardar las tablas en este navegador');};
const saveTablesSoon=()=>{tbBorrPersiste();clearTimeout(tbT);tbT=setTimeout(saveTables,300);};
const curTable=()=>TABLES.find(x=>x.id===tbSel)||MODTB.find(x=>x.id===tbSel)||(tbBorr&&tbBorr.t.id===tbSel?tbBorr.t:undefined)||(tbVer&&tbVer.id===tbSel?tbVer:undefined);
function tbMake(n,rows,cols,data={},fmt='',mode='col'){
  const tb={id:uid(),n,rows,mode,fmt,cols:cols.map(c=>({id:uid(),n:c})),cells:{}};
  for(const c of tb.cols)tb.cells[c.id]=Array.from({length:rows},(_,i)=>(data[c.n]||[])[i]||'');
  return tb;
}
// {1d4} se tira; {@Otra tabla} tira en otra tabla (hasta 4 niveles)
function tbResolve(text,depth){
  return String(text??'').replace(/\{([^{}]+)\}/g,(m,inner)=>{
    const x=inner.trim();
    if(x.startsWith('@')){const o=[...TABLES,...MODTB].find(tb=>fold(tb.n)===fold(x.slice(1)));return o&&depth<4?tbRoll(o,depth+1).text:m;}
    const r=/^\d*d\d+([+-]\d+)?$/i.test(x.replace(/\s/g,''))?roll(x):null;return r?String(r.v):m;
  });
}
function tbRoll(tb,depth=0){
  const one=tb.mode==='row'?1+Math.floor(Math.random()*tb.rows):0;
  const parts=tb.cols.map(c=>{const r=one||1+Math.floor(Math.random()*tb.rows);return {c:c.n,r,v:tbResolve((tb.cells[c.id]||[])[r-1]||'',depth).trim()};});
  let text;
  if(tb.fmt.trim())text=tbResolve(tb.fmt.replace(/\{([^{}@]+)\}/g,(m,inner)=>{const q=parts.find(x=>fold(x.c)===fold(inner));return q?q.v:m;}),depth);
  else text=parts.map(x=>x.v).filter(Boolean).join(' ');
  return {text:text.replace(/\s+/g,' ').trim(),parts};
}
const tbHistHTML=()=>tbHist.map((h,i)=>`<li><span class="tbout">${esc(h.text)||'<span class="pcsub">(vacío)</span>'}</span><button type="button" class="btn sm ghost" data-act="tbcopy" data-i="${i}" title="Copiar">⧉</button><span class="tbparts">${esc(h.n)} · ${h.parts.map(x=>`${esc(x.c)} d${h.rows}: ${x.r}`).join(' · ')}</span></li>`).join('');
/* D8: la herramienta de Tablas vive en su libro (#compendio/tablas, LIBROS_CM.tablas): el índice es el del compendio (compList ya junta las
   propias, _hbt, y las de los módulos) y la página derecha, tbEntrada (abajo). renderTables, tras un cambio: rehace el índice y, si la tabla
   elegida no es la de la ruta (nueva, duplicada, borrada o renombrada), va a la suya; si no, repinta la entrada */
function renderTables(){
  if(tbBorr&&tbSel!==tbBorr.t.id)tbBorr=null;   // D6: elegir otra tabla descarta el borrador sin cambios
  const r=route();if(!(r.page==='compendio'&&r.tab==='tablas'))return;
  const tb=curTable(),h=tb?fichaHref('tablas',tb.n):'#compendio/tablas';
  renderCompendio();
  if(location.hash!==h){if(tb&&tb===tbVer)location.replace(h);else location.hash=h;return;}   // renombrada: la ruta nueva sustituye a la vieja (sin otra entrada en Atrás)
  gkEntrada('tablas',r.slug);
}
function tbPintaLista(){   // D8: el índice del libro (el borrador que se guarda entra en él sin repintar la página derecha)
  const r=route();if(r.page==='compendio'&&r.tab==='tablas'&&cmTab==='tablas')renderCompendio();
}
/* D8: página derecha del libro de Tablas: la barra de acciones (iconos, gkAcciones), el título y, en #tb-main, el editor de la tabla propia o la
   tabla de módulo de solo lectura, las dos con «Tirar» ×1, ×5 y ×10 y su historial. Busca la tabla por el slug: el borrador (D6), una propia
   (primero la elegida, si dos se llaman igual) o la de un módulo (MODTB; si no está, una copia de solo lectura de la del compendio) */
function tbEntrada(el,slug){
  if(tbBorr&&slugOf(tbBorr.t.n)!==slug)tbBorr=null;   // D6: abrir otra entrada descarta el borrador sin cambios
  const x=fichaFind('tablas',slug);
  let tb=tbBorr?tbBorr.t:TABLES.find(t=>t.id===tbSel&&slugOf(t.n)===slug)||TABLES.find(t=>slugOf(t.n)===slug)||null;
  if(!tb&&x)tb=MODTB.find(t=>String(t.id).startsWith('mod:'+x._mid+':')&&fold(t.n)===fold(x.n))||{...cmTb(x),_mod:x._book||x._src||'Módulo'};
  if(!tb){tbVer=null;el.innerHTML='<div class="empty">No encuentro esta tabla entre las tuyas ni en tus módulos activos. <a href="#compendio/tablas">Volver al índice</a>.</div>';return;}
  if(tb.id!==tbSel){tbSel=tb.id;tbHist=[];_set_grDadosUlt(tb.id);}   // como elegirla en la lista de antes (tbsel): historial nuevo y «Repetir la última»
  tbVer=tb;
  const mod=!!tb._mod,nc=tb.cols.length;
  el.innerHTML=`<div class="bactions">${mod?`<button type="button" class="btn" data-act="tbdup" title="Duplicar para editarla" aria-label="Duplicar para editarla">${btAcc('copy','Duplicar para editarla')}</button>`
      :`<button type="button" class="btn" data-act="tbdup" title="Duplicar" aria-label="Duplicar">${btAcc('copy','Duplicar')}</button><button type="button" class="btn danger" data-act="tbdel" data-confirm title="Borrar tabla" aria-label="Borrar tabla">${btAcc('trash','Borrar tabla')}</button>`}</div>`
    +`<div class="sb tbent"><h3>${esc(tb.n)}</h3><div class="sub">${mod?'Tabla de '+esc(tb._mod):'Tabla propia'} · d${tb.rows} · ${nc} columna${nc>1?'s':''}</div><hr>`
    +`${mod&&x&&x.pend?pendBar('tablas',x):''}<div id="tb-main" class="tbmain"></div>${mod&&x?`<p class="cmsrc">Fuente: ${esc(x._full)}</p>`:''}</div>`;
  tbPintaMain(tb);
  if(tbFoco&&!mod){tbFoco=false;const n=$('#tb-n');if(n){n.focus({preventScroll:true});n.select();}}
}
// D8: lo que la portadilla del libro añade en Tablas: crear una, las de ejemplo (sin tablas propias) y el aviso de «sin cuenta» de la pantalla de antes
function tbAvisoLocal(){   // el aviso de «sin cuenta» de la pantalla de antes (se oculta con lwhide y no vuelve)
  const lw=(()=>{try{return Store.get('combat-localwarn-off')!=='1'&&!!SB&&!SB_USER&&!SB_STORED();}catch{return false;}})();
  return lw?'<p class="quietnote localwarn"><span>Sin cuenta, lo que creas se guarda solo en este navegador.</span> <button type="button" class="linkbtn" data-act="acopen">Entrar para guardarlo</button><button type="button" class="qclose" data-act="lwhide" title="Ocultar aviso" aria-label="Ocultar aviso">✕</button></p>':'';
}
function tbPortadilla(){
  return `<p class="tbporta"><button type="button" class="btn gk-primera" data-act="tbnew">+ Nueva tabla</button>${TABLES.length?'':'<button type="button" class="btn gk-primera" data-act="tbexamples">Crear tablas de ejemplo</button>'}</p>`+tbAvisoLocal();
}
// filas de una tabla de solo lectura: las seguidas iguales (rangos del libro) se juntan en una, 01–02
function tbFilasRO(tb){
  const filas=[];
  for(let r=0;r<tb.rows;r++){const cs=tb.cols.map(c=>(tb.cells[c.id]||[])[r]||''),k=cs.join(''),u=filas[filas.length-1];if(u&&u.k===k)u.h=r+1;else filas.push({k,cs,d:r+1,h:r+1});}
  return filas.map(f=>`<tr><td class="num">${f.d===f.h?f.d:f.d+'–'+f.h}</td>${f.cs.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('');
}
function tbPintaMain(tb){
  if(tb._mod){$('#tb-main').innerHTML=`<div class="tbcard">
    <div class="tbroll"><button type="button" class="btn primary" data-act="tbroll" data-k="1">${ic('d20')} Tirar d${tb.rows}</button><button type="button" class="btn" data-act="tbroll" data-k="5">×5</button><button type="button" class="btn" data-act="tbroll" data-k="10">×10</button>${tbHist.length?'<button type="button" class="btn ghost" data-act="tbclearhist">Limpiar</button>':''}</div>
    <ol class="tbres" id="tb-res" aria-live="polite">${tbHistHTML()}</ol></div>
  <div class="tbcard"><h4 class="tbh3">Contenido · d${tb.rows}</h4>
    ${tb.fmt?`<p class="hint" style="display:block;margin:0">Formato: <code>${esc(tb.fmt)}</code></p>`:''}
    <div class="sptwrap"><table class="sptable tbgrid tbro"><thead><tr><th class="num">d${tb.rows}</th>${tb.cols.map(c=>`<th>${esc(c.n)}</th>`).join('')}</tr></thead>
    <tbody>${tbFilasRO(tb)}</tbody></table></div></div>`;return;}
  const ph=tb.cols.map(c=>`{${c.n}}`).join(' ');
  $('#tb-main').innerHTML=`<div class="tbcard">
    <div class="tbroll"><button type="button" class="btn primary" data-act="tbroll" data-k="1">${ic('d20')} Tirar d${tb.rows}</button><button type="button" class="btn" data-act="tbroll" data-k="5">×5</button><button type="button" class="btn" data-act="tbroll" data-k="10">×10</button>${tbHist.length?'<button type="button" class="btn ghost" data-act="tbclearhist">Limpiar</button>':''}</div>
    <ol class="tbres" id="tb-res" aria-live="polite">${tbHistHTML()}</ol>
  </div>
  <div class="tbcard">
    <div class="tbhead">
      <label class="f wide">Nombre de la tabla<input id="tb-n" value="${esc(tb.n)}"></label>
      <label class="f">Filas = dado (d${tb.rows})<input id="tb-rows" type="number" min="1" max="1000" value="${tb.rows}"></label>
      <label class="f">Tirada<select id="tb-mode"><option value="col"${tb.mode!=='row'?' selected':''}>Una por columna</option><option value="row"${tb.mode==='row'?' selected':''}>Una para toda la fila</option></select></label>
      <label class="f wide">Formato de salida<input id="tb-fmt" value="${esc(tb.fmt)}" placeholder="${esc(ph)}"></label>
      <div class="tbchips">Insertar: ${tb.cols.map(c=>`<button type="button" class="chip" data-act="tbchip" data-v="{${esc(c.n)}}">{${esc(c.n)}}</button>`).join('')}<button type="button" class="chip" data-act="tbchip" data-v="{1d4}">{1d4}</button><button type="button" class="chip" data-act="tbchip" data-v="{@}">{@tabla}</button></div>
      <p class="hint wide" style="display:block;margin:0">Pon <code>{Columna}</code> donde quieras el resultado de esa columna (si lo dejas vacío se unen con espacios). En las celdas y en el formato, <code>{1d4}</code> se tira al salir (<code>{2d6} po</code> → «7 po») y <code>{@Nombre de otra tabla}</code> tira en esa tabla.</p>
    </div>
  </div>
  <div class="tbcard">
    <div class="inline" style="justify-content:space-between"><h4 class="tbh3">Contenido · d${tb.rows}</h4><button type="button" class="btn sm" data-act="tbaddcol">+ Columna</button></div>
    <div class="sptwrap"><table class="sptable tbgrid"><thead><tr><th class="num">d${tb.rows}</th>${tb.cols.map(c=>`<th><div class="tbcolh"><input data-tbcol="${c.id}" value="${esc(c.n)}" aria-label="Nombre de la columna">${tb.cols.length>1?`<button type="button" class="btn sm ghost" data-act="tbdelcol" data-id="${c.id}" data-confirm title="Quitar columna" aria-label="Quitar columna ${esc(c.n)}">✕</button>`:''}</div></th>`).join('')}</tr></thead>
    <tbody>${Array.from({length:tb.rows},(_,r)=>`<tr><td class="num">${r+1}</td>${tb.cols.map(c=>`<td><input data-tbc="${c.id}" data-r="${r}" value="${esc((tb.cells[c.id]||[])[r]||'')}" aria-label="${esc(c.n)}, fila ${r+1}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <details class="tbfill"><summary>Rellenar una columna pegando una lista</summary><div class="tbfill-b">
      <label class="f">Columna<select id="tbf-col">${tb.cols.map(c=>`<option value="${c.id}">${esc(c.n)}</option>`).join('')}</select></label>
      <textarea id="tbf-text" rows="7" placeholder="Un valor por línea" aria-label="Lista de valores"></textarea>
      <label class="chk"><input type="checkbox" id="tbf-fit" checked> Ajustar el número de filas a la lista</label>
      <div class="inline"><button type="button" class="btn sm primary" data-act="tbfill">Rellenar</button></div></div></details>
  </div>`;
}
function tbSetRows(tb,n){tb.rows=Math.max(1,Math.min(1000,n|0||1));for(const c of tb.cols){const a=tb.cells[c.id]||(tb.cells[c.id]=[]);while(a.length<tb.rows)a.push('');}}
function tbAct(act,b){
  const tb=curTable();
  if(tb?._mod&&!['tbnew','tbsel','tbexamples','tbroll','tbclearhist','tbcopy','tbdup'].includes(act))return true;
  switch(act){
    case 'tbnew':{const n=tbMake(tbNomLibre('Nueva tabla'),20,['Resultado']);tbBorr={t:n,ini:JSON.stringify(n)};tbSel=n.id;tbHist=[];tbFoco=true;break;}   // D6: borrador; D8: con un nombre libre y el foco en el nombre
    case 'tbsel':tbSel=b.dataset.id;tbHist=[];_set_grDadosUlt(tbSel);break;   // «Repetir la última» de los dados de la portada: la última abierta o tirada
    case 'tbexamples':{const n=exampleTables();TABLES.push(...n);tbSel=n[0].id;break;}

    case 'tbroll':{if(!tb)return;_set_grDadosUlt(tb.id);const k=+b.dataset.k||1;for(let i=0;i<k;i++){const r=tbRoll(tb);tbHist.unshift({n:tb.n,rows:tb.rows,...r});}tbHist=tbHist.slice(0,60);
      $('#tb-res').innerHTML=tbHistHTML();if(!$('[data-act="tbclearhist"]'))b.parentElement.insertAdjacentHTML('beforeend','<button type="button" class="btn ghost" data-act="tbclearhist">Limpiar</button>');return;}
    case 'tbclearhist':tbHist=[];break;
    case 'tbcopy':{const h=tbHist[+b.dataset.i];if(h)navigator.clipboard?.writeText(h.text).then(()=>toast('Copiado')).catch(()=>toast('No se ha podido copiar'));return;}
    case 'tbchip':{const f=$('#tb-fmt'),v=b.dataset.v,s=f.selectionStart??f.value.length,e2=f.selectionEnd??s;f.value=f.value.slice(0,s)+v+f.value.slice(e2);tb.fmt=f.value;saveTables();f.focus();const at=v==='{@}'?s+2:s+v.length;f.setSelectionRange(at,at);return;}
    case 'tbaddcol':{const c={id:uid(),n:'Columna '+(tb.cols.length+1)};tb.cols.push(c);tb.cells[c.id]=Array(tb.rows).fill('');break;}
    case 'tbdelcol':{tb.cols=tb.cols.filter(c=>c.id!==b.dataset.id);delete tb.cells[b.dataset.id];break;}
    case 'tbdup':{const d=JSON.parse(JSON.stringify(tb));delete d._mod;d.id=uid();d.n=tbNomLibre(tb.n+' (copia)');TABLES.push(d);tbSel=d.id;tbHist=[];break;}
    case 'tbdel':{TABLES=TABLES.filter(x=>x.id!==tb.id);tbSel=null;tbHist=[];toast(`«${tb.n}» borrada`);break;}   // D8: el libro vuelve a su portadilla
    case 'tbfill':{const lines=$('#tbf-text').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(!lines.length){toast('Pega al menos un valor');return;}
      const cid=$('#tbf-col').value;if($('#tbf-fit').checked)tbSetRows(tb,lines.length);else tbSetRows(tb,Math.max(tb.rows,lines.length));
      const a=tb.cells[cid];lines.forEach((x,i)=>a[i]=x);toast(`${lines.length} valores en «${tb.cols.find(c=>c.id===cid).n}»`);break;}
    default:return false;
  }
  saveTables();renderTables();return true;
}
// D8: #tb-main lo pinta el libro (tbEntrada) y cambia: los oyentes van en document y solo atienden lo que pasa dentro de #tb-main
const tbDentro=e=>e.target instanceof Element&&!!e.target.closest('#tb-main');
document.addEventListener('input',e=>{
  if(!tbDentro(e))return;const tb=curTable(),el=e.target;if(!tb)return;
  if(el.dataset.tbc){tb.cells[el.dataset.tbc][+el.dataset.r]=el.value;saveTablesSoon();}
  else if(el.id==='tb-fmt'){tb.fmt=el.value;saveTablesSoon();}
  else if(el.id==='tb-n'){tb.n=el.value;saveTablesSoon();const h=document.querySelector('#gk-ent .tbent>h3');if(h)h.textContent=el.value;}
});
document.addEventListener('change',e=>{
  if(!tbDentro(e))return;const tb=curTable(),el=e.target;if(!tb)return;
  if(el.dataset.tbcol){const c=tb.cols.find(x=>x.id===el.dataset.tbcol);const old=c.n;c.n=el.value.trim()||old;
    if(tb.fmt&&old!==c.n)tb.fmt=tb.fmt.split('{'+old+'}').join('{'+c.n+'}');saveTables();renderTables();}
  else if(el.id==='tb-rows'){tbSetRows(tb,+el.value);saveTables();renderTables();}
  else if(el.id==='tb-mode'){tb.mode=el.value;saveTables();}
  else if(el.id==='tb-n'){let n=el.value.trim()||'Sin nombre';if(slugOf(n)!==route().slug){const l=tbNomLibre(n,tb);if(l!==n)toast(`Ya hay una tabla con ese nombre: se queda en «${l}»`);n=l;}tb.n=n;saveTables();renderTables();}   // D8: el nombre es su ruta en el libro, sin repetir
});
// Intro en una celda baja a la fila siguiente (para escribir listas largas de corrido)
document.addEventListener('keydown',e=>{
  if(!tbDentro(e))return;const el=e.target;if(e.key!=='Enter'||!el.dataset?.tbc)return;e.preventDefault();
  const nx=$(`[data-tbc="${el.dataset.tbc}"][data-r="${+el.dataset.r+(e.shiftKey?-1:1)}"]`);if(nx){nx.focus();nx.select();}
});
let mdRef='';
export function _set_mdRef(v){return mdRef=v;}
export function _set_TABLES(v){return TABLES=v;}
export function _set_tbBorr(v){return tbBorr=v;}
export function _set_tbHist(v){return tbHist=v;}
export function _set_tbSel(v){return tbSel=v;}
export {TKEY,TABLES,tbSel,tbHist,tbT,tbBorr,tbVer,tbFoco,tbNomLibre,tbBorrPersiste,saveTables,saveTablesSoon,curTable,tbMake,tbResolve,tbRoll,tbHistHTML,renderTables,tbPintaLista,tbEntrada,tbAvisoLocal,tbPortadilla,tbFilasRO,tbPintaMain,tbSetRows,tbAct,tbDentro,mdRef};
