import './compendio-criaturas.js';
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import {SCHOOLS} from './modulos.js';
import {fold,SPELL_LIST,spellSrcFull,spellSrcLabel,spLevel} from './conjuros-datos.js';
import {LIBROS_CM} from './compendio.js';
import {GK,gkBusca,gkCintas,gkIni,gkMarcadas,gkSep,gkTab,gkTrasLista,gkTxtO} from './compendio-libros.js';
import {curView,goA,hvGo,hvKey} from './compendio-rutas.js';
function fillSpellFilters(){
  const cs=$('#vs-cls');if(cs.options.length>1||!SPELL_LIST.length)return;
  const cls=[...new Set(SPELL_LIST.flatMap(s=>s.cls))].sort((a,b)=>a.localeCompare(b,LANG));
  cs.innerHTML='<option value="">Cualquier clase</option>'+cls.map(c=>`<option>${esc(c)}</option>`).join('');
}
/* Libro de conjuros (C2): con la zona, #view-conjuros es un libro (la carcasa gk- de #view-compendio, gkX con GK.tab='conjuros'). Mismos
   filtros y criterios de siempre; además, la cinta de letra filtra, el índice lleva cabeceras (de letra, de nivel o de escuela según el orden)
   y cada fila sus chips de nivel y escuela y las marcas C y R. La entrada abierta es la ficha real (renderFicha → bOtherView → spellBody). */
function renderSpellView(){
  fillSpellFilters();
  const gk=gkTab('conjuros')&&curView()==='conjuros'?LIBROS_CM.conjuros:null;if(gk)GK.tab='conjuros';
  if(!SPELL_LIST.length){$('#vs-count').textContent='';VS_RES=[];$('#vs-list').innerHTML='<div class="empty">Sin conjuros: activa un módulo en <a href="#modulos">Módulos</a>.</div>';if(gk)gkTrasLista(gk,[],[]);return;}
  if(gk)gkCintas(SPELL_LIST,gk);
  const q=$('#vs-q').value.trim().toLowerCase(),lv=$('#vs-lv').value,cl=$('#vs-cls').value,sc=$('#vs-sch').value,co=$('#vs-conc').checked,ri=$('#vs-rit').checked,fu=$('#vs-fu').value,le=gk&&GK.letra,mk=gk&&gkMarcadas('conjuros');
  const fil=SPELL_LIST.filter(s=>(lv===''||s.lv===+lv)&&(!cl||s.cls.includes(cl))&&(!sc||s.sch===sc)&&(!co||s.conc)&&(!ri||s.rit)&&(!fu||'b:'+(s.book||'Libro')===fu)&&(!le||gkIni(gk,s)===le)&&(!mk||mk(s)));
  // C6: primero por el nombre o el inglés (como siempre) y, detrás, los que solo lo dicen en su texto; cada parte en el orden elegido
  const fq=fold(q),bus=gkBusca(fil,q&&fq,s=>s.n.toLowerCase().includes(q)||s.en.toLowerCase().includes(q),s=>gkTxtO(s,s=>[s.fl,s.d,s.hl]));
  const orden=(a,b)=>{const k=$('#vs-sort').value,n=a.n.localeCompare(b.n,'es');return k==='lv'?a.lv-b.lv||n:k==='sch'?(SCHOOLS[a.sch]||'').localeCompare(SCHOOLS[b.sch]||'','es')||n:n;};
  const ntx=bus.n,itx=bus.nom.length,res=bus.nom.sort(orden).concat(bus.txt.sort(orden));GK.ntxt=gk?ntx:0;
  $('#vs-count').textContent=`${res.length} conjuros`;
  VS_RES=res;
  const srt=$('#vs-sort').value,th=(k,l)=>`<th><button type="button" data-vsort="${k}"${srt===k?' aria-sort="ascending"':''}>${l}</button></th>`;
  const tick=v=>v?'<span class="yes" title="Sí">✓</span>':'<span class="no" aria-label="No">–</span>';
  const comp=s=>{const c=s.comp||'',base=c.split('(')[0].split(',').map(x=>x.trim()),cost=c.includes('(');return `<span class="cp" title="${esc(c)}">${['V','S','M'].map(k=>`<i class="${base.includes(k)?(k==='M'&&cost?'cost':''):'off'}">${k}</i>`).join('')}</span>`;};
  // con el libro: cabecera de grupo (letra, nivel o escuela, según el orden), chips de nivel y escuela (data-gkver) y marcas C y R con su nombre
  let grp=null;const gv=gk?' data-gkver':'',grupo=srt==='lv'?s=>spLevel(s.lv):srt==='sch'?s=>SCHOOLS[s.sch]||'Sin escuela':s=>gkIni(gk,s);
  const cab=s=>{if(!gk)return '';const g=grupo(s);if(g===grp)return '';grp=g;return `<tr class="gk-grupo" aria-hidden="true"><td colspan="7">${esc(g)}</td></tr>`;};
  const sep=i=>ntx&&i===itx?(grp=null,gkSep(ntx,7)):'';   // C6: «También en el texto»
  const marca=(l,n)=>`<span class="gk-crm" title="${n}"><span aria-hidden="true">${l}</span><span class="sr-only">${n}</span></span>`;
  const marcas=s=>gk&&(s.conc||s.rit)?`<span class="gk-cr">${s.conc?marca('C','Concentración'):''}${s.rit?marca('R','Ritual'):''}</span>`:'';
  $('#vs-list').innerHTML=res.length?`<div class="sptwrap"><table class="sptable"><thead><tr>${th('name','Nombre')}${th('lv','Nivel')}${th('sch','Escuela')}<th class="c">Ritual</th><th class="c">Concentración</th><th>Componentes</th><th>Fuente</th></tr></thead><tbody>${res.slice(0,400).map((s,i)=>`${sep(i)}${cab(s)}<tr class="sprow" data-i="${i}" tabindex="0" aria-expanded="false"><td>${esc(s.n)}${goA('conjuros',s.n)}${marcas(s)}${s.en?`<i class="ven">${esc(s.en)}</i>`:''}</td><td data-l="Nivel"${gv}>${spLevel(s.lv)}</td><td data-l="Escuela"${gv}${s.sch?'':' data-e'}>${s.sch?SCHOOLS[s.sch]:''}</td><td class="c" data-l="Ritual">${tick(s.rit)}</td><td class="c" data-l="Concentración">${tick(s.conc)}</td><td data-l="Componentes">${comp(s)}</td><td class="src" data-l="Fuente" title="${esc(spellSrcFull(s))}">${esc(spellSrcLabel(s))}</td></tr>`).join('')}</tbody></table></div>`+(res.length>400?`<p class="hint" style="display:block">Mostrando 400 de ${res.length}. Afina los filtros.</p>`:''):'<div class="empty">Nada coincide con esos filtros.</div>';
  if(gk)gkTrasLista(gk,SPELL_LIST,res);
}
const vsFiltra=()=>{renderSpellView();const p=$('#gk-indice-conjuros');if(p)p.scrollTop=0;};   // al cambiar un filtro, el índice del libro vuelve arriba
{let t=0;$('#vs-q').addEventListener('input',()=>{clearTimeout(t);t=setTimeout(vsFiltra,150);});}   // al teclear, un respiro de 150 ms antes de filtrar (como #cm-q)
for(const id of ['#vs-lv','#vs-cls','#vs-sch','#vs-fu','#vs-conc','#vs-rit','#vs-sort'])$(id).addEventListener('input',vsFiltra);
let VS_RES=[];
$('#vs-list').addEventListener('click',e=>{
  const h=e.target.closest('[data-vsort]');if(h){$('#vs-sort').value=h.dataset.vsort;renderSpellView();return;}
  hvGo(e,()=>'conjuros',()=>VS_RES);
});
$('#vs-list').addEventListener('keydown',e=>hvKey(e,()=>'conjuros',()=>VS_RES));
$('#vs-sch').innerHTML='<option value="">Cualquier escuela</option>'+Object.entries(SCHOOLS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
export {fillSpellFilters,renderSpellView,vsFiltra,VS_RES};
