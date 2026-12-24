import '../mapas/gestor-mapas.js';   // cadena de evaluación (js/main.js): va tras la sección «Mapas» y antes del Generador de PNJ
import {$,esc,ic} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {esJug} from '../nucleo/jugador.js';
import {MODTB} from '../compendio/modulos.js';
import {TABLES,tbRoll} from '../compendio/tablas.js';
import {fichaHref} from '../compendio/compendio-rutas.js';
import {_set_cpDirty,cpFlush,cpGet,cpName} from '../campana/campana-datos.js';
import {cpNew,cpRenderDet} from '../campana/sesion-en-juego.js';
import {sesCarga} from '../campana/sesiones-y-reloj.js';
import {MESA_VIVA,mesaEst,mesaViva1,mesaVivaEdita,mesaVent,MS,msApp} from '../mesa/mesa-estudio.js';
import {msAnade} from '../mesa/mesa-estudio-inspector.js';
/* ---------- «Tirar en una tabla»: el panel de tablas aleatorias por categorías (solo máster) ----------
   El mismo panel en tres sitios: la pestaña «Tablas» de la Pantalla del máster (ttMesa), el inventario de un PNJ, una tienda o un grupo (data-tta="inv") y la sesión en juego (data-tta="ses");
   los dos últimos, en una ventana (ttAbre). Tira en las tablas propias, las de los módulos activos y las de la app (TablasApp), repartidas por TablasCat; se abre por «Botín».
   Cada resultado se puede copiar, llevar al inventario abierto, guardar como nota o enseñar en una ventana de mesa. Los resultados son los mismos en los tres sitios y duran lo que la sesión de la app. */
const TT={cat:'botin',tabla:'',vent:0,res:[],n:0};
const TT_MAX=30,TT_CAPA='tabla-azar';
const ttTodas=()=>[...TABLES,...MODTB,...window.TablasApp.LISTA].filter(t=>t&&t.rows>0&&Array.isArray(t.cols)&&t.cols.length);
/* el resultado tal cual lo da la tabla (con «{o/a}» sin resolver) y listo para leer */
const ttCrudo=t=>tbRoll(t).text;
const ttTira=t=>TablasCat.genero(ttCrudo(t),'');
/* tira y, si lo que sale solo manda a otra tabla que se tiene («Tira en la tabla "Obras de arte de 25 po".»), tira en esa */
function ttSaca(t){
  let x=ttTira(t);
  for(let k=0;k<3;k++){const m=/^Tira en la tabla ["«“]([^"»”]+)["»”]\.?$/.exec(x),o=m&&ttTodas().find(y=>y.n.trim().toLowerCase()===m[1].trim().toLowerCase());if(!o)break;t=o;x=ttTira(t);}
  return {n:t.n,app:!!t._app,t:x||'(vacío)'};
}
const ttOrigen=t=>t._app?'De la app':t._mod||'Tus tablas';
const ttDeCat=()=>TablasCat.enCat(ttTodas(),TT.cat);
const ttVentanas=()=>msApp()?(mesaEst.abiertas||[]).filter(n=>mesaVent(n).abierta):[];

function ttMandosHTML(){
  const T=ttTodas(),n={};for(const t of T){const k=TablasCat.de(t);n[k]=(n[k]||0)+1;}
  const L=ttDeCat(),por=new Map();for(const t of L){const o=ttOrigen(t);if(!por.has(o))por.set(o,[]);por.get(o).push(t);}
  if(TT.tabla&&!L.some(t=>t.id===TT.tabla))TT.tabla='';
  const V=ttVentanas();if(!V.includes(TT.vent))TT.vent=V[0]||0;
  return `<div class="tt-ctl">
    <label class="f">Categoría<select data-tt="cat">${TablasCat.CATS.filter(([k])=>n[k]||k===TT.cat).map(([k,t])=>`<option value="${k}"${k===TT.cat?' selected':''}>${esc(t)} (${n[k]||0})</option>`).join('')}</select></label>
    <label class="f">Tabla<select data-tt="tabla"><option value="">Cualquiera (lo raro sale menos)</option>${[...por].map(([o,l])=>`<optgroup label="${esc(o)}">${l.map(t=>`<option value="${esc(t.id)}"${t.id===TT.tabla?' selected':''}>${esc(t.n)} (d${t.rows})</option>`).join('')}</optgroup>`).join('')}</select></label></div>
    <div class="tt-tira"><button type="button" class="btn primary" data-tta="tira" data-k="1">${ic('d20')} Tirar</button><button type="button" class="btn" data-tta="tira" data-k="3">×3</button><button type="button" class="btn" data-tta="tira" data-k="5">×5</button>${V.length>1?`<label class="tt-vent">Enseñar en <select data-tt="vent">${V.map(k=>`<option value="${k}"${k===TT.vent?' selected':''}>Ventana ${k}</option>`).join('')}</select></label>`:''}</div>`;
}
function ttResHTML(c){
  if(!TT.res.length)return '<li class="tt-nada">Aquí salen los resultados. Tus tablas entran en su categoría por el nombre, o por la que les pongas en <a href="#compendio/tablas">Tablas aleatorias</a>.</li>';
  const V=ttVentanas(),b=(a,t,r,p)=>`<button type="button" class="btn sm${p?' primary':' ghost'}" data-tta="${a}" data-i="${r.i}">${t}</button>`;
  return TT.res.map(r=>`<li><p class="tt-txt">${esc(r.t)}</p><p class="tt-de">${r.app?esc(r.n):`<a href="${esc(fichaHref('tablas',r.n))}">${esc(r.n)}</a>`}</p><div class="tt-acts">`
    +(c.inv?(r.inv===c.inv?'<span class="tt-ok">En el inventario</span>':b('guarda','Al inventario',r,1)):'')
    +(c.mesa?b('escena','Añadir a la escena',r,1):'')+(V.length?b('ensena','Enseñar'+(V.length===1&&V[0]>1?' en la ventana '+V[0]:' ya'),r):'')
    +(r.nota?`<a class="tt-ok" href="#campana/nota/${esc(r.nota)}">Guardada como nota</a>`:b('nota','Guardar como nota',r))+b('copia','Copiar',r)+'</div></li>').join('');
}
/* lo que hay en cada panel abierto: {inv: id de la nota del inventario, ses: id de la sesión, mesa: en la Pantalla del máster} */
const ttCtx=new WeakMap();
function ttPinta(el,c){
  if(c)ttCtx.set(el,c);else c=ttCtx.get(el)||{};
  el.innerHTML=(c.mesa?'<h4>Tirar en una tabla</h4>':'')+ttMandosHTML()+`<ol class="tt-res" aria-live="polite">${ttResHTML(c)}</ol>`;
}
const ttRepinta=()=>{for(const el of document.querySelectorAll('.tt-panel'))ttPinta(el);};
/* la pestaña «Tablas» de la Pantalla del máster */
function ttMesa(el){if(!el||esJug())return;el.classList.add('tt-panel');ttPinta(el,{mesa:true});}
document.addEventListener('ms-pinta',()=>ttMesa($('#ms-tablasp')));   // msLibHTML
/* la ventana, desde la campaña */
function ttAbre(c,tit){
  if(esJug())return;
  const d=document.createElement('dialog');d.className='ask tt-dlg';d.setAttribute('aria-labelledby','tt-t');
  d.innerHTML=`<div class="tt-cab"><h3 id="tt-t">${esc(tit||'Tirar en una tabla')}</h3><button type="button" class="btn sm" data-tta="cierra">Cerrar</button></div><div class="tt-panel"></div>`;
  d.addEventListener('close',()=>d.remove());
  ttPinta(d.querySelector('.tt-panel'),c);
  document.body.append(d);try{d.showModal();}catch{d.remove();return;}
  const b=d.querySelector('[data-tta="tira"]');if(b)b.focus();
}

/* «Rubí (50 po)» o una fila de «Obras de arte de 25 po»: el precio, a su casilla */
function ttObjeto(r){
  const m=/\s*\((\d[\d .]*\s*p[cpeol])\)\s*$/.exec(r.t),t=/ de (\d[\d .]*\s*p[cpeol])$/.exec(r.n);
  return {n:(m?r.t.slice(0,m.index):r.t).slice(0,120),p:m?m[1]:t?t[1]:'',c:''};
}
/* enseña el texto en la ventana n sin tocar lo que se prepara: un cartel propio (TT_CAPA), que el siguiente resultado sustituye */
function ttEnsena(n,t){
  if(!n||!mesaVent(n).abierta)return false;
  const capa={tipo:'texto',id:TT_CAPA,x:10,y:66,w:80,h:26,t,tam:5,fuente:'serif',fondo:'#14110d'};
  if(!mesaViva1(n))return mesaVivaEdita(n,null,{fondo:'#14110d',capas:[{...capa,y:20,h:60,tam:7,fondo:''}]});
  const viva=MESA_VIVA[n].capas,b=n===MS.vent?MS:MS.otros[n],misma=!!b&&b.capas.some(x=>viva.some(y=>y.id===x.id));   // también en lo que se prepara, si es la misma escena: si no, el siguiente «Enviar» lo quitaría
  return mesaVivaEdita(n,L=>{const x=L.find(k=>k.id===TT_CAPA);if(x){x.t=t;x.visible=true;}else if(L===viva?L.length<40:misma&&L.length<40)L.push({...msCartel(capa)});else if(L===viva)return false;});
}
const msCartel=c=>({visible:true,op:1,color:'#f1ece0',alin:'centro',negrita:false,...c});

// cierra la ventana y la quita en el acto: el aviso «close» del navegador puede tardar, y hasta entonces habría dos si se abre otra
const ttCierra=d=>{d.close();d.remove();};
function ttAct(b){
  const a=b.dataset.tta,el=b.closest('.tt-panel'),c=el&&ttCtx.get(el)||{};
  if(a==='inv'||a==='ses'){const it=cpGet(b.dataset.id);if(it){if(a==='inv')TT.cat='botin';ttAbre({[a]:it.id},a==='inv'?'Botín para «'+cpName(it)+'»':'Tirar en una tabla');}return;}
  if(a==='cierra'){ttCierra(b.closest('dialog'));return;}
  if(a==='tira'){
    const L=ttDeCat(),t1=L.find(t=>t.id===TT.tabla);if(!L.length){toast('No hay tablas en esta categoría');return;}
    for(let i=0;i<(+b.dataset.k||1);i++){const t=t1||TablasCat.alguna(L);TT.res.unshift({i:++TT.n,...ttSaca(t)});}
    TT.res.length=Math.min(TT.res.length,TT_MAX);
    for(const p of document.querySelectorAll('.tt-panel'))p.querySelector('.tt-res').innerHTML=ttResHTML(ttCtx.get(p)||{});   // los mandos no se repintan: el foco sigue en «Tirar»
    return;
  }
  const r=TT.res.find(x=>x.i===+b.dataset.i);if(!r)return;
  if(a==='copia'){navigator.clipboard?.writeText(r.t).then(()=>toast('Copiado')).catch(()=>toast('No se ha podido copiar'));return;}
  if(a==='guarda'){const it=cpGet(c.inv);if(!it)return;(it.campos.inventario=it.campos.inventario||[]).push(ttObjeto(r));it.editado=Date.now();_set_cpDirty(true);cpFlush();r.inv=c.inv;cpRenderDet();toast('Añadido al inventario de '+cpName(it));}
  else if(a==='nota'){
    sesCarga();const n=cpNew('nota',r.t.slice(0,80)),s=c.ses&&cpGet(c.ses);n.texto=r.t+'\n\nTabla: '+r.n+'.';
    if(s){s.campos.extras=[...(s.campos.extras||[]),n.id];s.editado=Date.now();}
    n.editado=Date.now();_set_cpDirty(true);cpFlush();r.nota=n.id;if(s)cpRenderDet();toast('Guardada en la campaña como nota');}
  else if(a==='escena'){if(msAnade('texto',{t:r.t,tam:6,fuente:'serif'}))toast('Añadido a la escena');return;}
  else if(a==='ensena'){toast(ttEnsena(TT.vent||ttVentanas()[0],r.t)?'En la ventana de mesa':'No se ha podido enseñar: abre la ventana de mesa');return;}
  ttRepinta();
}
document.addEventListener('click',e=>{const b=e.target instanceof Element&&e.target.closest('[data-tta]');if(b){ttAct(b);return;}
  const a=e.target instanceof Element&&e.target.closest('.tt-dlg a[href]');if(a)ttCierra(a.closest('dialog'));});   // un enlace de la ventana lleva a su página: la ventana sobra
document.addEventListener('change',e=>{
  const s=e.target instanceof Element&&e.target.closest('select[data-tt]');if(!s)return;const k=s.dataset.tt;
  if(k==='vent'){TT.vent=+s.value;return;}
  TT[k]=s.value;if(k==='cat')TT.tabla='';
  const p=s.closest('.tt-panel');ttRepinta();const n=p&&p.querySelector(`select[data-tt="${k}"]`);if(n)n.focus();
});
document.addEventListener('hdm-mesa',()=>{const p=$('#ms-tablasp');if(p&&p.firstChild&&!p.contains(document.activeElement))ttPinta(p);});   // se ha abierto o cerrado una ventana de mesa
export {TT,ttTodas,ttCrudo,ttTira,ttSaca,ttMesa,ttAbre,ttObjeto,ttEnsena};
