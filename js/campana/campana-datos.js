import '../nucleo/paleta-comandos.js';
import {$,esc,uid} from '../nucleo/utilidades-iniciales.js';
import {allBest} from '../compendio/bestiario-datos.js';
import {toast} from '../combate/combate.js';
import {lsSet} from '../compendio/modulos.js';
import {fold,PRESETS,savePresets} from '../compendio/conjuros-datos.js';
import {curView} from '../compendio/compendio-rutas.js';
import {_set_epEvHits,_set_epHits,cpRenderList,encSum,epDraft,epEvHits,epGen,epGrupoCfg,epHits,epRenderDet,epTotals} from './campana.js';
import {cpRenderDet,imgComprimir} from './sesion-en-juego.js';
import {sesRender} from './sesiones-y-reloj.js';
import {esJug} from '../nucleo/jugador.js';
import {xeEscDonde,xeEscMapas} from '../combate/exploracion.js';   // va después en la cadena: solo se usa al pintar
import {fondoAviso} from '../nucleo/descansos-bloqueo-y-aspecto.js';
/* ---------- campaña: sesiones, diario, PNJ, lugares, tiendas, misiones y notas ---------- */
let campDelPend=null;
let cpTab='plan';
let CP=[],cpTipo='sesion',cpSel=null,cpEdit=false,cpQ='',cpLastSel=null,cpTimer=0,cpDirty=false,cpFocus=false;
const CPKEY='camp-notes-v1';
const CPF={
  sesion:[['fecha','Fecha','date'],['hora','Hora (opcional)','time'],['estado','Estado','sel']],
  diario:[['fecha','Fecha','date'],['sesion','Sesión','link:sesion']],
  npc:[['rol','Rol o papel','area'],['lugar','Lugar','link:lugar'],['actitud','Actitud hacia los jugadores','act'],['aspecto','Aspecto y voz','area'],['quiere','Qué quiere','area'],['secreto','Secreto (solo máster)','area']],
  lugar:[['clase','Tipo de lugar','text'],['padre','Dentro de','link:lugar']],
  tienda:[['dueno','Dueño','link:npc'],['lugar','Lugar','link:lugar'],['oro','Oro de la tienda para comprar objetos (p. ej. 500 po)','text'],['descuento','Descuento (vacío = sin descuento; p. ej. 10 %)','text'],['mision','Descuento solo si se completa esta misión (opcional)','link:mision']],
  mision:[['estado','Estado','sel'],['encargo','Encargada por','link:npc'],['recompensa','Recompensa','text']],
  puzzle:[['estado','Estado','sel'],['clase','Qué es (puzzle, juego de taberna, combinación, prueba…)','text'],['lugar','Lugar','link:lugar'],['reglas','Reglas o desarrollo (cómo se juega o se resuelve)','area'],['solucion','Solución (solo máster)','area'],['fallo','Si fallan o pierden','area'],['recompensa','Recompensa','text']],
  handout:[['doc','Tipo de documento (carta, cartel, pista…)','text']],
  nota:[],
  grupo:[['estado','Estado','gest'],['lugar','Ubicación actual (un lugar de la campaña o texto libre)','link:lugar'],['destino','Destino del viaje','link:lugar'],['transporte','Transporte (carro, barco, caravana…)','text']]   // el destino solo se pide si el estado es «viajando» (cpRenderDet)
};
const CPLISTS={puzzle:[['pistas','Pistas (marca las que ya has dado: los jugadores ven solo esas)','Añadir pista']],mision:[['objetivos','Objetivos','Añadir objetivo']],npc:[['eventos','Eventos con los jugadores (marca los ya resueltos)','Añadir evento']]};
const CP_ACT=['Aliado','Amistoso','Neutral','Receloso','Hostil'];
const ESC_TIPOS=[['','Sin tipo'],['exploracion','Exploración'],['social','Social'],['combate','Combate'],['misterio','Misterio'],['descanso','Descanso'],['otra','Otra']];
const cpEscAb=new Set();
/* Planificador de la sesión (fase 4b). Cada escena tiene un id estable: nace con ella (cpEscIdNuevo) y las antiguas lo reciben la primera vez que
   el editor pinta la sesión (cpEscIds; se guarda enseguida para que no cambie en cada repintado). Notas.norm conserva el id, pero no lo inventa.
   cpEscAb guarda las escenas abiertas como «<id de la sesión>:<id de la escena>»: no se pierden al reordenar ni al quitar otra */
const ESC_ID=/^[A-Za-z0-9_-]{1,40}$/;
function cpEscIdNuevo(rows){let id;do id='e'+Notas.uid().slice(1);while((rows||[]).some(e=>e&&e.id===id));return id;}
function cpEscIds(it){
  const rows=it&&it.campos&&it.campos.escenas,vistos=new Set();let n=false;
  if(Array.isArray(rows))for(const e of rows){if(!e||typeof e!=='object')continue;
    if(typeof e.id!=='string'||!ESC_ID.test(e.id)||vistos.has(e.id)){e.id=cpEscIdNuevo(rows);n=true;}vistos.add(e.id);}
  return n;
}
const cpEscKey=(it,e)=>it.id+':'+(e&&e.id);
/* partes del plan de una sesión (pestañas dentro de «Planificación»); la elegida se recuerda mientras dure la página */
const CP_PLAN=[['guion','Guion'],['escenas','Escenas'],['implicados','Implicados'],['pendientes','Pendientes']];
let cpPlanP='guion';
function cpPlanVe(k){
  if(!CP_PLAN.some(x=>x[0]===k))return false;cpPlanP=k;
  const det=$('#cp-det');if(!det)return true;
  det.querySelectorAll('[data-act="cpplan"]').forEach(b=>{const on=b.dataset.p===k;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;});
  det.querySelectorAll('[data-cpplanp]').forEach(p=>{p.hidden=p.dataset.cpplanp!==k;});
  return true;
}
const escTipoL=t=>T((ESC_TIPOS.find(x=>x[0]===t)||ESC_TIPOS[0])[1]);
/* La Crónica (tanda 3, lado del máster): tipos de evento (Notas.EV_TIPOS) con su nombre */
const EV_NOMBRES={revelacion:'Revelación',descubrimiento:'Descubrimiento',alianza:'Alianza',traicion:'Traición',muerte:'Muerte',victoria:'Victoria',perdida:'Pérdida',giro:'Giro'};
const evTipoL=t=>EV_NOMBRES[t]?T(EV_NOMBRES[t]):'';
/* Selector de fecha del mundo (el calendario de la campaña: Harptos, gregoriano o propio): día, mes o fiesta y año. Lo usan el evento (fecha, fin) y la sesión (fm, fmFin).
   El <select> lleva los meses y las fiestas en el orden del calendario (valor «m5» o «f:midsummer»); con una fiesta, el día no cuenta.
   Lo que se escribe se valida con Harptos.fmNorm y solo se guarda una fecha válida (si no, null y el aviso debajo). */
const CPFM={fecha:['Fecha del mundo',false],fin:['Hasta',true],fm:['Al empezar la sesión',true],fmFin:['Al terminar la sesión',true]};
function cpFmCampo(campo,v){
  const [etq,quita]=CPFM[campo]||[campo,true],f=Harptos.fmNorm(v),sel=f?(f.f?'f:'+f.f:'m'+f.m):'';
  const opts=[];Harptos.MESES.forEach((m,i)=>{opts.push(['m'+(i+1),m[1]]);for(const x of Harptos.FIESTAS)if(x.tras===i+1)opts.push(['f:'+x.k,x.n+' ('+T(x.bisiesto?'fiesta, solo en años bisiestos':'fiesta')+')']);});
  return `<fieldset class="cpfm" data-cpfm="${campo}"><legend>${esc(T(etq))}</legend><div class="cpfmrow">
    <label class="f cpfmd">${T('Día')}<input type="number" inputmode="numeric" min="1" max="${Harptos.diasMesMax()}" data-cpfmp="d" value="${f&&!f.f?f.d:''}"${f&&f.f?' disabled':''}></label>
    <label class="f cpfmm">${T('Mes o fiesta')}<select data-cpfmp="m"><option value="">—</option>${opts.map(([k,l])=>`<option value="${k}"${k===sel?' selected':''}>${esc(l)}</option>`).join('')}</select></label>
    <label class="f cpfma">${T('Año')}${Harptos.era()?' ('+esc(Harptos.era())+')':''}<input type="number" inputmode="numeric" min="-9999" max="9999" data-cpfmp="a" value="${f?f.a:''}"></label>
    <span class="cpfmbot"><button type="button" class="btn sm" data-act="cpfmreloj" data-campo="${campo}" title="${esc(T('Toma la fecha que marca ahora el reloj de la campaña'))}">${T('Usar reloj')}</button>${quita?`<button type="button" class="btn sm ghost" data-act="cpfmquita" data-campo="${campo}">${T('Quitar')}</button>`:''}</span></div>
    <p class="cpfmtx noi18n">${esc(f?Harptos.fmTexto(f):T('Sin fecha'))}</p><p class="cpfmerr" role="alert"${f||!v?' hidden':''}>${f||!v?'':esc(T('Fecha no válida'))}</p></fieldset>`;
}
/* lee un selector: {vacio} si no hay nada escrito; si no, la fecha tal cual ({a,m,d} o {a,f}) y el motivo si no vale */
function cpFmLee(fs){
  const g=k=>{const n=fs.querySelector('[data-cpfmp="'+k+'"]');return n?String(n.value).trim():'';},a=g('a'),m=g('m'),d=g('d');
  if(!a&&!m&&!d)return {vacio:true,v:null,error:''};
  const fi=m.startsWith('f:')?m.slice(2):'',raw=fi?{a,f:fi}:{a,m:m.slice(1),d},v=Harptos.fmNorm(raw);
  if(v)return {vacio:false,v,error:''};
  const an=/^-?\d+$/.test(a)?+a:NaN;
  const error=!Number.isInteger(an)||an<-9999||an>9999?'Falta el año (de -9999 a 9999).':!m?'Elige el mes o la fiesta.'
    :fi?(Harptos.FIESTAS.some(x=>x.k===fi&&x.bisiesto)?'El Escudo-encuentro solo cae en años bisiestos (divisibles entre 4).':'Esa fiesta no existe.'):'El día va de 1 a '+(Harptos.diasMes(+m.slice(1),an)||Harptos.diasMesMax())+'.';
  return {vacio:false,v:null,error:T(error)};
}
function cpEscEncs(it,e,n){
  const ids=e.enc||[],libres=PRESETS.filter(p=>!ids.includes(p.id));
  return `<div class="escenc"><h5>${T('Encuentros')}</h5>${ids.map((id,j)=>{const p=PRESETS.find(x=>x.id===id);
    return `<div class="cprow cpenc"><span class="cpencn">${p?`<b>${esc(p.n)}</b><small>${esc(encSum(p))}</small>`:`<i>${T('Encuentro borrado')}</i>`}</span>${p?`${xeEscDonde(e,id,n)}<button type="button" class="btn sm primary" data-xe="encuentro" data-s="${esc(it.id)}" data-e="${esc(e.id||'')}" data-p="${esc(id)}" title="Prepara el encuentro en el mapa donde ocurre">Preparar</button>`:''}<button type="button" class="btn sm ghost" data-act="cpescencrm" data-i="${n}" data-id="${esc(e.id||'')}" data-j="${j}" aria-label="${esc(T('Quitar'))}">✕</button></div>`;}).join('')}
    ${libres.length?`<select data-cpescenc="${n}" aria-label="${esc(T('Añadir encuentro…'))}"><option value="">${T('Añadir encuentro…')}</option>${libres.map(p=>`<option value="${esc(p.id)}">${esc(p.n)}</option>`).join('')}</select>`:(ids.length?'':`<p class="hint">${T('Aún no hay encuentros guardados. Guárdalos desde Combate.')}</p>`)}</div>`;
}
/* Escena de un combate terminado (js/combate/combate-cronica.js): solo para el máster. Lleva su resumen y el registro del combate para editarlos; no tiene nada para los jugadores */
function cpEscCombate(e,n,it,total){
  const k=f=>`data-cpesc="${n}:${f}"`,ab=cpEscAb.has(cpEscKey(it,e));
  return `<details class="esc esc-cb${e.ok?' hecha':''}" data-n="${n}" data-id="${esc(e.id||'')}" data-t="combate"${ab?' open':''}><summary>${cpEscAsa(e,n,total)}<span class="escn" aria-hidden="true">${n+1}</span><input type="checkbox" ${k('ok')}${e.ok?' checked':''} aria-label="${esc(T('Hecho'))}"><input type="text" class="esct" ${k('t')} value="${esc(e.t)}" placeholder="${esc(T('Título de la escena'))}" aria-label="${esc(T('Título de la escena'))}"><span class="esctipo">${esc(T('Combate'))}</span><span class="esctipo escpriv">${esc(T('Solo máster'))}</span><span class="escpub" hidden></span></summary>
    <div class="escbody"><p class="hint">${T('Guardado al terminar el combate. Solo lo ves tú: los jugadores no lo ven ni se publica.')}</p>
      <label class="f">${T('Resumen del combate')}<textarea rows="7" ${k('cbr')}>${esc(e.cbr||'')}</textarea></label>
      <label class="f">${T('Registro del combate')} <small>${T('(comprimido: puedes editarlo y usarlo para escribir la crónica; el registro original sigue en la página «Registro» del combate)')}</small><textarea class="escreg" rows="14" ${k('reg')} spellcheck="false">${esc(e.reg||'')}</textarea></label>
      <div class="escact">${cpEscMv(e,n,total)}
        <button type="button" class="btn sm ghost" data-act="cprm" data-f="escenas" data-i="${n}" aria-label="${esc(T('Quitar'))}">✕</button></div></div></details>`;
}
/* asa para arrastrar la escena (ratón y dedo, con Pointer Events) y para moverla con Alt + flechas; y los botones ↑/↓ de siempre */
const cpEscTit=e=>String(e&&e.t||'').trim()||'sin título';
const cpEscAsa=(e,n,total)=>`<button type="button" class="escasa" data-escasa data-id="${esc(e.id||'')}" aria-label="${esc('Mover la escena «'+cpEscTit(e)+'», '+(n+1)+' de '+total)}" aria-describedby="cp-esc-ayuda" aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown Alt+Home Alt+End" title="${esc(T('Arrastra para cambiar el orden (o Alt + flechas)'))}"${total>1?'':' disabled'}><span aria-hidden="true">⠿</span></button>`;
const cpEscMv=(e,n,total)=>`<button type="button" class="btn sm ghost" data-act="cpescmv" data-i="${n}" data-id="${esc(e.id||'')}" data-d="-1" aria-label="${esc(T('Subir'))}" aria-keyshortcuts="Alt+ArrowUp"${n?'':' disabled'}>↑</button><button type="button" class="btn sm ghost" data-act="cpescmv" data-i="${n}" data-id="${esc(e.id||'')}" data-d="1" aria-label="${esc(T('Bajar'))}" aria-keyshortcuts="Alt+ArrowDown"${n<total-1?'':' disabled'}>↓</button>`;
/* migración perezosa: las escenas sin id lo reciben al pintarlas en el editor y se guarda en seguida (sin tocar «editado»: no es un cambio del máster) */
/* escenas en lugares que los jugadores no conocen: en La Crónica dirán «Lugar desconocido». Se avisa al máster y, si ya lo conocen, se marca desde aquí
   (cplugconoce, en acciones.js). ts: los textos de lugar de una o varias escenas */
function cpLugAviso(ts){
  const ls=[...new Map(ts.flatMap(t=>Notas.lugaresOcultos(CP,t)).map(l=>[l.id,l])).values()];if(!ls.length)return '';
  return `<div class="cplugaviso" role="note"><span>Los jugadores leerán «Lugar desconocido»: no conocen <b class="noi18n">${esc(ls.map(cpName).join(', '))}</b>.</span> <button type="button" class="btn sm" data-act="cplugconoce" data-ids="${esc(ls.map(l=>l.id).join(' '))}">${ls.length>1?'Ya los conocen':'Ya lo conocen'}</button></div>`;
}
function cpEscMigra(){cpDirty=true;clearTimeout(cpTimer);cpTimer=setTimeout(cpFlush,400);}
function cpEscenas(it){
  if(PRESETS.some(p=>!p.id)){PRESETS.forEach(p=>{p.id=p.id||uid();});savePresets();}
  if(cpEscIds(it))cpEscMigra();
  const rows=it.campos.escenas||[];
  return `<div class="cpck cpesc" data-f="escenas"><h4>${T('Escenas')}</h4><p class="hint">${T('Cada escena es un capítulo de la sesión: su plan es solo tuyo y su resumen puede verlo el jugador.')}</p>${rows.length>1?`<p class="hint" id="cp-esc-ayuda">${T('Ordénalas con ↑ y ↓, con Alt + flechas (Alt + Inicio o Fin para llevarlas al principio o al final) o arrastrando el asa ⠿.')}</p>`:''}<div class="esclista">${rows.map((e,n)=>{
    if(e.cb)return cpEscCombate(e,n,it,rows.length);
    const k=f=>`data-cpesc="${n}:${f}"`,ab=cpEscAb.has(cpEscKey(it,e))||(!e.t&&!e.d&&!e.r);
    return `<details class="esc${e.ok?' hecha':''}" data-n="${n}" data-id="${esc(e.id||'')}" data-t="${esc(e.tipo||'')}"${ab?' open':''}><summary>${cpEscAsa(e,n,rows.length)}<span class="escn" aria-hidden="true">${n+1}</span><input type="checkbox" ${k('ok')}${e.ok?' checked':''} aria-label="${esc(T('Hecho'))}"><input type="text" class="esct" ${k('t')} value="${esc(e.t)}" placeholder="${esc(T('Título de la escena'))}" aria-label="${esc(T('Título de la escena'))}"><span class="esctipo"${e.tipo?'':' hidden'}>${esc(escTipoL(e.tipo))}</span><span class="escpub"${e.pub?'':' hidden'}>${T('Visible')}</span></summary>
      <div class="escbody"><div class="escgrid">
        <label class="f">${T('Tipo')}<select ${k('tipo')}>${ESC_TIPOS.map(([v,l])=>`<option value="${v}"${v===(e.tipo||'')?' selected':''}>${esc(T(l))}</option>`).join('')}</select></label>
        <label class="f">${T('Lugar')}<input type="text" list="cp-dl-lugar" ${k('lugar')} value="${esc(e.lugar||'')}"></label>
        <label class="f">${T('PNJ')}<input type="text" list="cp-dl-npc" ${k('pnj')} value="${esc(e.pnj||'')}"></label></div>
        <label class="f">${T('Texto para los jugadores')} <small>${T('(lo cuentas tú; no se publica)')}</small><textarea rows="3" ${k('l')} placeholder="${esc(T('Lo que les lees o les cuentas al empezar la escena…'))}">${esc(e.l||'')}</textarea></label>
        <label class="f">${T('Plan de la escena')} <small>${T('(solo máster)')}</small><textarea rows="4" ${k('d')} placeholder="${esc(T('Qué ocurre, qué se descubre, cómo se resuelve…'))}">${esc(e.d||'')}</textarea></label>
        <label class="f">${T('Resumen para los jugadores')}<textarea rows="2" ${k('r')} placeholder="${esc(T('Lo que saben o han vivido los jugadores en esta escena'))}">${esc(e.r||'')}</textarea></label>
        <div data-cplugaviso>${cpLugAviso([e.lugar])}</div>
        ${xeEscMapas(it,e,n)}
        ${cpEscEncs(it,e,n)}
        <div class="escact"><label class="chk"><input type="checkbox" ${k('pub')}${e.pub?' checked':''}> ${T('Mostrar el resumen a los jugadores')}</label>
          <button type="button" class="btn sm" data-act="cpescev" data-i="${n}" title="${esc(T('Un hito de la Crónica con la fecha del mundo de la sesión, enlazado a esta escena. Nace privado.'))}">${e.t&&CP.some(x=>x.tipo==='evento'&&x.campos.sesion===it.id&&x.campos.escena===e.t)?T('Editar evento'):T('Marcar como evento')}</button>
          ${cpEscMv(e,n,rows.length)}
          <button type="button" class="btn sm ghost" data-act="cprm" data-f="escenas" data-i="${n}" aria-label="${esc(T('Quitar'))}">✕</button></div></div></details>`;}).join('')}</div><button type="button" class="btn sm" data-act="cpadd" data-f="escenas">+ ${T('Añadir escena')}</button></div>`;
}
/* ---- reordenar escenas: botones ↑/↓, Alt + flechas (Inicio/Fin) y arrastre. Todo pasa por cpEscMueve: guarda, repinta, devuelve el foco
   al mismo control de la escena movida y lo anuncia en una región aria-live propia (fuera de #cp-det, que se repinta entero) ---- */
function cpAnuncia(t){
  let v=document.getElementById('cp-vivo');
  if(!v){v=document.createElement('p');v.id='cp-vivo';v.className='sr-only';v.setAttribute('aria-live','polite');v.setAttribute('role','status');document.body.append(v);}
  clearTimeout(cpAnuncia.t);v.textContent='';cpAnuncia.t=setTimeout(()=>{v.textContent=t;},120);   // vaciar y volver a escribir: el lector lo repite aunque el texto sea igual
}
/* qué control de la escena tenía el foco, para dárselo al mismo tras repintar */
function cpEscFocoSel(el){
  if(!el||!el.closest||!el.closest('details.esc'))return '[data-escasa]';
  if(el.matches('[data-escasa]'))return '[data-escasa]';
  if(el.matches('[data-act="cpescmv"]'))return '[data-act="cpescmv"][data-d="'+(el.dataset.d==='-1'?'-1':'1')+'"]';
  if(el.dataset&&el.dataset.cpesc)return '[data-cpesc$=":'+el.dataset.cpesc.split(':')[1]+'"]';
  if(el.matches('summary'))return 'summary';
  return '[data-escasa]';
}
function cpEscMueve(id,j,origen){
  const it=cpSel&&cpGet(cpSel),l=it&&it.campos.escenas;if(!Array.isArray(l)||!id)return false;
  const i=l.findIndex(e=>e&&e.id===id);if(i<0)return false;
  j=Math.max(0,Math.min(l.length-1,j|0));if(i===j)return false;
  const sel=cpEscFocoSel(origen);
  const [x]=l.splice(i,1);l.splice(j,0,x);
  it.editado=Date.now();cpDirty=true;cpFlush();cpRenderDet();
  const d=document.querySelector('#cp-det details.esc[data-id="'+id+'"]');
  if(d){let f=d.querySelector(sel);
    if(f&&f.disabled&&f.matches('[data-act="cpescmv"]'))f=d.querySelector('[data-act="cpescmv"]:not([disabled])');   // en un extremo, el otro botón
    if(!f||f.disabled)f=d.querySelector('[data-escasa]:not([disabled])')||d.querySelector('summary');
    try{f.focus({preventScroll:true});}catch{}try{(f.closest('summary')||f).scrollIntoView({block:'nearest'});}catch{}}
  cpAnuncia('Escena «'+cpEscTit(x)+'» movida a la posición '+(j+1)+' de '+l.length+'.');
  return true;
}
/* Alt + ↑/↓ mueve una posición; Alt + Inicio/Fin, al principio o al final. No desde los campos de texto ni las listas (ahí las teclas son suyas) */
document.addEventListener('keydown',e=>{
  const t=e.target;if(!(t instanceof Element)||!t.closest('#cp-det'))return;
  /* pestañas del plan: flechas, Inicio y Fin (patrón de pestañas) */
  if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&t.matches('[data-act="cpplan"]')){
    const tabs=[...t.parentElement.querySelectorAll('[data-act="cpplan"]')],i=tabs.indexOf(t),k=e.key;
    const j=k==='ArrowRight'||k==='ArrowDown'?(i+1)%tabs.length:k==='ArrowLeft'||k==='ArrowUp'?(i-1+tabs.length)%tabs.length:k==='Home'?0:k==='End'?tabs.length-1:null;
    if(j===null||i<0)return;e.preventDefault();e.stopPropagation();tabs[j].focus();cpPlanVe(tabs[j].dataset.p);return;}
  if(!e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
  const d=t.closest('details.esc');if(!d||!d.closest('.esclista')||t.matches('textarea,select,input:not([type=checkbox])'))return;
  const it=cpSel&&cpGet(cpSel),l=it&&it.campos.escenas,id=d.dataset.id;if(!l||!id)return;
  const i=l.findIndex(x=>x&&x.id===id);if(i<0)return;
  e.preventDefault();e.stopPropagation();
  const j=e.key==='ArrowUp'?i-1:e.key==='ArrowDown'?i+1:e.key==='Home'?0:l.length-1;
  if(j<0||j>=l.length||j===i){cpAnuncia('La escena «'+cpEscTit(l[i])+'» ya está '+(j<0||e.key==='Home'?'la primera':'la última')+'.');return;}
  cpEscMueve(id,j,t);
},true);
/* arrastre con el asa: Pointer Events (ratón, dedo y lápiz), con captura del puntero, marca de dónde caerá, desplazamiento solo cerca de los
   bordes y Escape para cancelar. Mientras se arrastra no se repinta nada: solo al soltar (cpEscMueve) */
let cpArr=null;
function cpScrollDe(el){
  for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement){const o=getComputedStyle(p).overflowY;if((o==='auto'||o==='scroll')&&p.scrollHeight>p.clientHeight+1)return p;}
  return document.scrollingElement||document.documentElement;
}
function cpArrSitua(){
  const a=cpArr;if(!a)return;
  const r=a.ol.getBoundingClientRect(),y=Math.min(Math.max(a.y,r.top),r.bottom),hijos=[...a.ol.children];
  let ref=null;for(const n of hijos){if(n===a.li)continue;const b=n.getBoundingClientRect();if(b.top+b.height/2>y){ref=n;break;}}
  a.ref=ref;a.noop=ref===a.li.nextElementSibling||(!ref&&a.li===a.ol.lastElementChild);
  const otros=hijos.filter(n=>n!==a.li),marca=a.noop?null:(ref||otros[otros.length-1]);
  for(const n of hijos){n.classList.toggle('escantes',n===marca&&!!ref);n.classList.toggle('escdespues',n===marca&&!ref);}
  a.li.style.translate='0 '+Math.round(a.y-a.y0+(a.sc.scrollTop-a.st0))+'px';
}
function cpArrBucle(t){
  const a=cpArr;if(!a)return;
  const dt=a.t?Math.min(48,t-a.t):16,sc=a.sc;a.t=t;
  if(sc.scrollHeight>sc.clientHeight+1){
    const doc=sc===document.scrollingElement||sc===document.documentElement,r=doc?{top:0,bottom:innerHeight,height:innerHeight}:sc.getBoundingClientRect();
    const zona=Math.max(24,Math.min(a.li.offsetHeight,r.height/3));let v=0;
    if(a.y<r.top+zona)v=-Math.min(2,(r.top+zona-a.y)/zona);else if(a.y>r.bottom-zona)v=Math.min(2,(a.y-(r.bottom-zona))/zona);
    if(v){const antes=sc.scrollTop;sc.scrollTop=antes+v*.5*dt;if(sc.scrollTop!==antes)cpArrSitua();}
  }
  a.raf=requestAnimationFrame(cpArrBucle);
}
function cpArrLimpia(){
  const a=cpArr;if(!a)return null;cpArr=null;
  cancelAnimationFrame(a.raf);document.removeEventListener('keydown',cpArrTecla,true);
  a.li.classList.remove('escalzada');a.ol.classList.remove('escarrastre');
  for(const n of a.ol.children)n.classList.remove('escantes','escdespues');
  try{if(a.asa.hasPointerCapture(a.pid))a.asa.releasePointerCapture(a.pid);}catch{}
  return a;
}
function cpArrCancela(){const a=cpArrLimpia();if(a)a.li.style.translate='';}
function cpArrTecla(e){if(e.key!=='Escape'||!cpArr)return;e.preventDefault();e.stopPropagation();cpArrCancela();cpAnuncia('Movimiento cancelado.');}
document.addEventListener('pointerdown',e=>{
  const asa=e.target instanceof Element&&e.target.closest('#cp-det [data-escasa]');
  if(!asa||asa.disabled||cpArr||e.button!==0||e.isPrimary===false)return;
  const li=asa.closest('details.esc'),ol=li&&li.parentElement;if(!li||!ol||!ol.classList.contains('esclista')||ol.children.length<2)return;
  e.preventDefault();
  try{asa.setPointerCapture(e.pointerId);}catch{}
  const sc=cpScrollDe(ol);
  cpArr={li,ol,asa,sc,pid:e.pointerId,y0:e.clientY,y:e.clientY,st0:sc.scrollTop,ref:undefined,noop:true,t:0,raf:0};
  li.classList.add('escalzada');ol.classList.add('escarrastre');
  document.addEventListener('keydown',cpArrTecla,true);
  cpArr.raf=requestAnimationFrame(cpArrBucle);
});
document.addEventListener('pointermove',e=>{if(!cpArr||e.pointerId!==cpArr.pid)return;cpArr.y=e.clientY;cpArrSitua();});
document.addEventListener('pointercancel',e=>{if(cpArr&&e.pointerId===cpArr.pid)cpArrCancela();});
document.addEventListener('pointerup',e=>{
  if(!cpArr||e.pointerId!==cpArr.pid)return;
  const a=cpArrLimpia();a.li.style.translate='';
  if(a.noop||a.ref===undefined)return;
  const it=cpSel&&cpGet(cpSel),l=it&&it.campos.escenas,id=a.li.dataset.id;if(!l)return;
  const i=l.findIndex(x=>x&&x.id===id);if(i<0)return;
  let j=a.ref?l.findIndex(x=>x&&x.id===a.ref.dataset.id):l.length;if(j<0)return;
  if(j>i)j--;   // al sacarla de su sitio, las de detrás suben una
  cpEscMueve(id,j,a.asa);
});
/* el asa no abre ni cierra la escena al pulsarla (está dentro del summary) */
document.addEventListener('click',e=>{if(e.target instanceof Element&&e.target.closest('#cp-det [data-escasa]'))e.preventDefault();});
function cpHandout(it){
  const S=!!window.__AppShell,hay=it.img||it.texto;
  return `<div class="cpck cpho" data-f="handout"><h4>${T('Documento')}</h4>${it.img?`<button type="button" class="hoimg" data-act="cpzoom" aria-label="${esc(T('Ver a pantalla completa'))}"><img src="${it.img}" alt="${esc(cpName(it))}"></button>`
    :`<p class="hint">${T('Sube una imagen del documento (una carta, un mapa del tesoro, un cartel de «se busca», una ilustración) o escribe su texto abajo y muéstralo como carta.')}</p>`}
    <div class="cpimgbox"><label class="btn sm">${it.img?T('Cambiar imagen'):T('Añadir imagen')}<input type="file" accept="image/*" id="cp-img" hidden></label>${it.img?`<button type="button" class="btn sm ghost" data-act="cpimgrm">${T('Quitar imagen')}</button><button type="button" class="btn sm" data-act="cpzoom">${T('Ver a pantalla completa')}</button>`:''}
    ${S&&hay?`<button type="button" class="btn sm primary" data-act="cpmesa">${T('Mostrar en la mesa')}</button><button type="button" class="btn sm ghost" data-act="cpmesaclear">${T('Limpiar la mesa')}</button>`:''}</div>
  </div>`;
}
/* Un documento sin imagen se puede enseñar como carta: el texto sobre pergamino. */
function cpCartaImg(it){
  const W=1100,H=1500,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  const gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,'#f1e4c3');gr.addColorStop(1,'#e2cfa0');g.fillStyle=gr;g.fillRect(0,0,W,H);
  g.strokeStyle='#8a6d3b';g.lineWidth=6;g.strokeRect(36,36,W-72,H-72);g.fillStyle='#3b2a14';g.textBaseline='top';
  const wrap=(t,font,mw)=>{g.font=font;const out=[];for(const par of String(t).split('\n')){let l='';for(const w of par.split(/\s+/)){const q=l?l+' '+w:w;if(g.measureText(q).width>mw&&l){out.push(l);l=w;}else l=q;}out.push(l);}return out;};
  let y=100;g.font='700 64px Georgia,serif';
  for(const l of wrap(it.nombre||'','700 64px Georgia,serif',W-200)){g.font='700 64px Georgia,serif';g.fillText(l,100,y);y+=78;}
  y+=24;g.fillRect(100,y,W-200,3);y+=40;
  for(const l of wrap(it.texto.replace(/[#*_>`]/g,''),'44px Georgia,serif',W-200)){if(y>H-120)break;g.font='44px Georgia,serif';g.fillText(l,100,y);y+=62;}
  return cv.toDataURL('image/jpeg',.9);
}
function cpZoomCierra(){const z=$('#cpzoom');if(z){z.hidden=true;z.textContent='';}if(cpZ){try{cpZ.focus();}catch{}cpZ=null;}}
function cpZoom(it){
  let z=$('#cpzoom');
  if(!z){z=document.createElement('dialog');z.id='cpzoom';z.className='cpzoom';z.setAttribute('aria-label',T('Documento a pantalla completa'));z.hidden=true;z.tabIndex=-1;Capa.une(z);
    z.addEventListener('click',cpZoomCierra);z.addEventListener('keydown',e=>{if(e.key==='Escape')cpZoomCierra();});document.body.append(z);}
  z.textContent='';const im=new Image();im.src=it.img;im.alt=cpName(it);z.append(im);
  const p=document.createElement('p');p.textContent=cpName(it);z.append(p);
  const b=document.createElement('button');b.type='button';b.className='btn';b.textContent='✕';b.setAttribute('aria-label',T('Cerrar'));z.append(b);
  cpZ=document.activeElement;z.hidden=false;z.focus();
}
function cpMapa(it){
  const dentro=Notas.lugaresDentro(CP,it),pins=it.campos.pines||[];
  const mapa=it.mapa?`<div class="cpmap${cpPinArm?' arm':''}" id="cp-map"><img src="${it.mapa}" alt="${esc(T('Mapa'))}: ${esc(cpName(it))}">${pins.map((q,n)=>esJug()&&!Notas.pinConocido(CP,q)?'':`<button type="button" class="pin" data-pin="${n}" style="left:${q.x}%;top:${q.y}%"><span>${esc(q.l)}</span></button>`).join('')}</div>`:'';
  return `<div class="cpck cpmapbox" data-f="mapa"><h4>${T('Mapa y lugares')}</h4><p><a class="btn sm" href="#mapa/${esc(it.id)}">Ver en el mapa</a></p>
    ${it.mapa?`<label class="cpacomp"><input type="checkbox" data-cpf="campos.combate"${it.campos.combate?' checked':''}> ${T('Apto como mapa de combate (se ofrece en la pantalla de la mesa)')}</label>`:''}
    ${it.mapa?`<div class="cplink bfilters"><input type="text" id="cp-pinl" list="cp-dl-lugar" placeholder="${esc(T('Lugar de este mapa (existente o nuevo)'))}" aria-label="${esc(T('Lugar de este mapa (existente o nuevo)'))}"><button type="button" class="btn" data-act="cppinarm">${cpPinArm?T('Pulsa en el mapa…'):T('Colocar en el mapa')}</button></div>`:`<p class="hint">${T('Añade el mapa de este lugar (una región, una ciudad, una mazmorra) y marca en él los lugares que contiene.')}</p>`}
    ${mapa}
    <div class="cpimgbox"><label class="btn sm">${it.mapa?T('Cambiar mapa'):T('Añadir mapa')}<input type="file" accept="image/*" id="cp-mapimg" hidden></label>${it.mapa?`<button type="button" class="btn sm ghost" data-act="cpmaprm">${T('Quitar mapa')}</button>`:''}</div>
    ${pins.length?`<div class="cppins">${pins.map((q,n)=>`<span class="chip">${esc(q.l)} <button type="button" class="btn sm ghost" data-act="cppinrm" data-i="${n}" aria-label="${esc(T('Quitar'))}">✕</button></span>`).join('')}</div>`:''}
    ${dentro.length?`<div class="cpdentro"><h5>${T('Lugares dentro')}</h5><ul>${dentro.map(d=>`<li><a class="wl" href="${esc(Notas.href(d))}">${esc(cpName(d))}</a>${d.campos.clase?` <small>${esc(d.campos.clase)}</small>`:''}</li>`).join('')}</ul></div>`:''}</div>`;
}
let cpPinArm='';
function cpMapImage(file,it,hecho){   // hecho: qué repintar después (por defecto, la ficha)
  if(!file||!/^image\/(png|jpeg|webp|gif|bmp)$/.test(file.type))return toast('Elige una imagen PNG, JPG o WebP');
  const u=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{
    URL.revokeObjectURL(u);
    const d=imgComprimir(im,2048,880000);
    if(!d)return toast('La imagen es demasiado grande');
    it.mapa=d;it.editado=Date.now();cpDirty=true;cpFlush();if(hecho)hecho();else cpRenderDet();
  };
  im.onerror=()=>{URL.revokeObjectURL(u);toast('No se pudo leer la imagen');};
  im.src=u;
}
function cpMigas(it){
  const r=Notas.ruta(CP,it);
  return r.length?`<nav class="cpmigas" aria-label="${esc(T('Dentro de'))}">${r.map(x=>`<a class="wl" href="${esc(Notas.href(x))}">${esc(cpName(x))}</a>`).join(' <span aria-hidden="true">›</span> ')} <span aria-hidden="true">›</span></nav>`:'';
}
const PUBF={npc:['vercron','Mostrar en La Crónica (foto, nombre, estado y si acompaña)'],lugar:['vermapa','Mostrar el mapa y sus chinchetas'],tienda:['verinv','Mostrar el inventario y los precios'],mision:['verobj','Mostrar el estado y los objetivos'],puzzle:['jugable','Dejar que prueben una respuesta desde su dispositivo'],grupo:['ver','Mostrar a los jugadores ubicación, estado, transporte e inventario']};
/* «Los jugadores conocen este lugar»: sin ella no aparece en su mapa y las escenas que pasan en él dicen «Lugar desconocido». Con descripción para
   ellos o con el mapa a la vista ya lo conocen: la casilla sale marcada y fija, y dice por qué */
function cpConocido(it){
  const ya=!it.campos.conocido&&Notas.lugarConocido(it);
  return `<label class="chk"><input type="checkbox" data-cpf="campos.conocido"${it.campos.conocido||ya?' checked':''}${ya?' disabled':''}> Los jugadores conocen este lugar</label><small class="hint">${ya?(it.visibilidad!=='dm'?'Ya lo conocen: la ficha está compartida.':'Ya lo conocen: tiene descripción para ellos o su mapa está a la vista.'):'Verán su nombre, su tipo y su imagen. Si no, en La Crónica pondrá «Lugar desconocido».'}</small>`;
}
function cpPubBloque(it){
  if(!(it.tipo in PUBF))return '';
  /* Con la ficha compartida («Jugadores» o «Enlace») el bloque se ve igual, para que el máster lo prepare, pero avisa de que ahora la ficha
     viaja entera y no se publica nada de aquí (scPub solo publica las de «Solo yo»); «Pasar a «Solo yo»» (cpsoloyo, en acciones.js) lo arregla */
  const f=PUBF[it.tipo],todo=it.visibilidad!=='dm',cron=it.tipo==='npc'||it.tipo==='mision';
  const ocultas=it.tipo==='lugar'&&it.mapa?(it.campos.pines||[]).filter(q=>!Notas.pinConocido(CP,q)).map(q=>q.l):[];
  return `<div class="cppubbox"><h4>${T('Lo que ven los jugadores')}</h4>${todo?`<div class="cppubaviso" role="note"><p class="hint">Ahora los jugadores ven esta ficha entera. Para que solo vean lo de aquí${cron?' (y La Crónica)':''}, pásala a «Solo yo».</p><button type="button" class="btn sm primary" data-act="cpsoloyo">Pasar a «Solo yo»</button></div>`:''}
    <label class="f">${T('Descripción para los jugadores')}<textarea rows="3" data-cpf="campos.publico" placeholder="Admite Markdown: **negrita**, *cursiva*, listas con -" aria-describedby="cppub-md">${esc(it.campos.publico||'')}</textarea></label><small class="hint" id="cppub-md">Admite Markdown (**negrita**, *cursiva*, listas con «-», títulos con «#»).${cron?' Así se lee también en La Crónica.':''}</small>${it.tipo==='lugar'?cpConocido(it):''}${f?`<label class="chk"><input type="checkbox" data-cpf="campos.${f[0]}"${it.campos[f[0]]?' checked':''}> ${T(f[1])}</label>`:''}${ocultas.length?`<small class="hint">Los jugadores no verán estas chinchetas mientras no conozcan esos lugares: <span class="noi18n">${esc(ocultas.join(', '))}</span>.</small>`:''}<small>${todo?'Esto solo se publica cuando la ficha está en «Solo yo».':T(it.tipo==='grupo'?'Los jugadores ven únicamente esto; tus notas y las relaciones son solo tuyas.':'Con «Solo yo», los jugadores ven únicamente esto; el resto de la ficha es solo tuyo.')}</small></div>`;
}
/* Lo que ve el jugador de un grupo (c: estado, lugar, destino, transporte e inventario, de su copia «pub_» o de lo que publica scPub): ubicación, estado,
   transporte e inventario común, solo lectura. Se pinta igual en la nota del grupo (cpPubVista) y bajo el nombre de su grupo en la pestaña Grupo. */
/* Los transportes de un grupo en solo lectura: PG, CA y lo demás de cada uno (el jugador, en cpGrupoPub) */
function cpTransVista(l){
  const n=v=>String(v).replace('.',',');
  return (l||[]).length?`<ul class="cptrans">${l.map(t=>`<li><b class="noi18n">${esc(t.n)}</b>${t.tipo&&t.tipo!==t.n?` <span class="pcsub">${esc(t.tipo)}</span>`:''}<span class="pcsub">PG ${t.pg}/${t.pgMax} · CA ${t.ca}${t.ud?` · Umbral de daño ${t.ud}`:''} · ${esc(t.vel)} · ${t.tam}×${t.tam} casillas · ${t.plazas} ${t.plazas===1?'plaza':'plazas'}${t.cap?` · Carga ${n(t.cap)} kg`:''}</span>${t.desc?`<span class="noi18n">${esc(t.desc)}</span>`:''}</li>`).join('')}</ul>`:'';
}
/* El editor de los transportes de un grupo (la nota y la pestaña Grupo): cada campo se guarda al cambiarlo (en grupos-campana.js, sin repintar) */
function cpTransEditor(nota){
  const l=nota.campos.transportes||[],a=(t,k)=>`data-trf="${k}" data-tid="${esc(t.id)}"`,
    num=(t,k,lbl,min,max)=>`<label class="f">${lbl}<input type="number" ${a(t,k)} min="${min}" max="${max}" value="${t[k]}"></label>`;
  return `<div class="cpck cptred" data-trn="${esc(nota.id)}"><h4>Transportes</h4>${l.map(t=>`<fieldset class="cptr"><legend class="noi18n">${esc(t.n)}${t.tipo&&t.tipo!==t.n?` (${esc(t.tipo)})`:''}</legend><div class="egrid">
      <label class="f w2">Nombre<input type="text" ${a(t,'n')} maxlength="60" value="${esc(t.n)}"></label>${num(t,'pg','PG actuales',0,t.pgMax)}${num(t,'pgMax','PG máximos',1,99999)}${num(t,'ca','CA',0,40)}${num(t,'ud','Umbral de daño',0,999)}
      <label class="f">Velocidad<input type="text" ${a(t,'vel')} maxlength="40" value="${esc(t.vel)}"></label>${num(t,'tam','Tamaño (casillas de lado)',1,12)}${num(t,'plazas','Plazas',0,500)}${num(t,'cap','Carga (kg)',0,9999999)}
      <label class="f full">Descripción<textarea rows="2" ${a(t,'desc')} maxlength="600">${esc(t.desc)}</textarea></label></div>
      <button type="button" class="btn sm danger" data-act="grptrdel" data-tid="${esc(t.id)}" data-confirm>Quitar transporte</button></fieldset>`).join('')}
    ${l.length<Grupos.MAX_TRANSPORTES?`<div class="cptrnew"><label class="f">Tipo<select data-trtipo>${Grupos.TRANSPORTES.map(t=>`<option value="${esc(t.tipo)}">${esc(t.tipo)} · CA ${t.ca} · ${t.pg} PG</option>`).join('')}<option value="">Propio</option></select></label><label class="f">Nombre<input type="text" data-trnom maxlength="60" placeholder="Opcional si es de la lista"></label><button type="button" class="btn sm" data-act="grptradd">+ Añadir transporte</button></div>`:'<p class="hint">Ya tiene el máximo de transportes.</p>'}
    <small class="hint">Es lo que lleva al salir al mapa; los jugadores lo ven, con su descripción, si les muestras el transporte. Los datos de los barcos son del Manual del Jugador; los de los carros, orientativos.</small></div>`;
}
function cpGrupoPub(c){
  const f=(l,v)=>v?`<p class="pcsub">${esc(T(l))}: <b class="noi18n">${esc(v)}</b></p>`:'';
  const est=c.estado?T(cpCap(c.estado))+(c.estado==='viajando'&&c.destino?' → '+c.destino:''):'',inv=c.inventario||[],precio=inv.some(r=>r.p);
  return f('Ubicación',c.lugar)+f('Estado',est)+f('Transporte',c.transporte)+cpTransVista(c.transportes)
    +(inv.length?`<table class="cptab"><thead><tr><th>${T('Objeto')}</th>${precio?`<th>${T('Precio')}</th>`:''}<th>${T('Cant.')}</th></tr></thead><tbody>${inv.map(r=>`<tr><td>${esc(r.n)}</td>${precio?`<td>${esc(r.p)}</td>`:''}<td>${esc(r.c)}</td></tr>`).join('')}</tbody></table>`:'');
}
function cpPubVista(it){
  const e=it.campos.escenas||[],c=it.campos;
  const mapa=it.mapa?`<div class="cpmap" id="cp-map"><img src="${it.mapa}" alt="${esc(T('Mapa'))}: ${esc(cpName(it))}">${(c.pines||[]).map((q,n)=>Notas.pinConocido(CP,q)?`<button type="button" class="pin" data-pin="${n}" style="left:${q.x}%;top:${q.y}%"><span>${esc(q.l)}</span></button>`:'').join('')}</div>`:'';   // al pulsar una chincheta se abre ese lugar (cpEvents, #cp-det)
  const inv=it.tipo!=='grupo'&&(c.inventario||[]).length?`${c.oro?`<p class="pcsub">💰 ${esc(T('Oro de la tienda'))}: <span class="noi18n">${esc(c.oro)}</span></p>`:''}${c.descuento?`<p class="pcsub">🏷 ${esc(T('Descuento'))}: <span class="noi18n">${esc(c.descuento)}</span></p>`:''}<table class="cptab"><thead><tr><th>${T('Objeto')}</th><th>${T('Precio')}</th><th>${T('Cant.')}</th></tr></thead><tbody>${c.inventario.map(r=>`<tr><td>${esc(r.n)}</td><td>${esc(r.p)}</td><td>${esc(r.c)}</td></tr>`).join('')}</tbody></table>`:'';
  const pz=it.tipo==='puzzle'?`<p class="pcsub">${esc(T(cpCap(c.estado)))}</p>${(c.pistas||[]).length?`<h4>${T('Pistas')}</h4><ul class="prtck pubobj">${c.pistas.map(p=>`<li>💡 ${esc(p.t)}</li>`).join('')}</ul>`:''}${c.jugable&&c.hash?`<div class="pzbox" data-hash="${esc(c.hash)}" data-sal="${esc(it.id.replace(/^pub_/,''))}"><label>${esc(T('Tu respuesta o combinación'))}<input type="text" id="pz-in" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="text"></label><button type="button" class="btn primary" data-act="pzprobar">${esc(T('Probar'))}</button><p class="pzres" id="pz-res" role="status"></p></div>`:''}`:'';
  const obj=it.tipo==='mision'&&c.verobj?`<p class="pcsub">${esc(T(cpCap(c.estado)))}</p>${(c.objetivos||[]).length?`<ul class="prtck pubobj">${c.objetivos.map(o=>`<li>${o.ok?'☑':'☐'} ${esc(o.t)}</li>`).join('')}</ul>`:''}`:'';
  return `<div class="cphead"><h3 class="cptitle ro">${esc(cpName(it))}</h3></div><p class="pcsub noi18n">${esc(it.tipo==='sesion'?cpMeta(it):T(Notas.SING[it.tipo]))}</p>
    ${it.img?(it.tipo==='handout'?`<button type="button" class="hoimg" data-act="cpzoom" aria-label="${esc(T('Ver a pantalla completa'))}"><img src="${it.img}" alt="${esc(cpName(it))}"></button>`:`<img class="cpimg" src="${it.img}" alt="">`):''}
    ${it.tipo==='sesion'&&c.estado!=='jugada'?`<p class="pcsub">${esc(T(c.estado==='en curso'?'Sesión en curso. El resumen llegará cuando termine.':c.estado==='en pausa'?'Sesión en pausa. El resumen llegará cuando termine.':'Sesión programada. Todavía no hay resumen.'))}</p>`:''}
    ${it.texto?`<div class="cpmd">${Notas.md(it.texto,[],{})}</div>`:''}${it.tipo==='lugar'?`<p><a class="btn sm" href="#mapa/${esc(it.id)}">Ver en el mapa</a></p>`:''}${mapa}${inv}${it.tipo==='grupo'?cpGrupoPub(c):''}${obj}${pz}
    ${e.length?`<ol class="pubesc">${e.map(x=>`<li data-t="${esc(x.tipo||'')}"><b>${esc(x.t)}</b>${x.tipo?` <span class="esctipo">${esc(escTipoL(x.tipo))}</span>`:''}${x.lugar?` <span class="pcsub">${esc(x.lugar)}</span>`:''}${x.r?`<p>${esc(x.r)}</p>`:''}</li>`).join('')}</ol>`:''}`;
}
const CPIMG=['npc','lugar','tienda','mision','puzzle'];
let cpZ=null;
/* Anotaciones del máster sobre los mapas (Notas.anotNorm): su propio almacén por campaña (ANKEY, {v,l:{<id del lugar>:[…]}}) y su propia fila «anm:<lugar>» en la cuenta
   (scSnapshot). Aparte de las notas A PROPÓSITO: la ficha de un lugar compartida viaja entera a los jugadores. Un dispositivo con rol de jugador (también «Ver como jugador»)
   ni las lee, ni las guarda, ni las acepta de la cuenta: todo pasa por esJug(). La caché guarda las filas tal cual se editan (una nota recién creada aún sin texto está en ella);
   solo lo que sale de aquí (al almacén y a la cuenta) pasa por anotNorm, que descarta las vacías */
const ANKEY='camp-anot-v1';
let AN=null,anTimer=0;
function anLoad(){
  AN={};if(esJug())return;
  try{const o=JSON.parse(Store.get(ANKEY)||'null'),l=o&&typeof o==='object'&&o.l&&typeof o.l==='object'?o.l:{};
    for(const [id,a] of Object.entries(l)){const n=Notas.anotLugarOk(id)?Notas.anotNorm(a):[];if(n.length)AN[id]=n;}}catch{}
}
const anTodas=()=>{if(esJug())return {};if(!AN)anLoad();return AN;};
const anGet=id=>anTodas()[id]||[];
/* lo que sube a la cuenta: {<lugar>:[…]} normalizado, sin lugares sin anotaciones (vacío para un jugador) */
function anLista(){const r={};for(const [id,a] of Object.entries(anTodas())){const n=Notas.anotLugarOk(id)?Notas.anotNorm(a):[];if(n.length)r[id]=n;}return r;}
/* al almacén (con retardo mientras se escribe); un jugador no guarda nada */
function anGuarda(luego){
  clearTimeout(anTimer);if(luego){anTimer=setTimeout(anGuarda,500);return;}
  if(esJug()||!AN)return;
  try{const l=anLista();if(Object.keys(l).length)Store.set(ANKEY,JSON.stringify({v:1,l}));else Store.remove(ANKEY);}catch{toast('No se han podido guardar las anotaciones');}
}
/* añade o cambia una anotación del mapa «lu» (sin normalizar: puede estar a medio escribir) */
function anPon(lu,a,luego){
  if(esJug()||!Notas.anotLugarOk(lu)||!a||!a.id)return false;
  const l=anTodas()[lu]||(AN[lu]=[]),i=l.findIndex(x=>x.id===a.id);
  if(i>=0)l[i]=a;else{if(l.length>=Notas.ANOT_MAX)return false;l.push(a);}
  anGuarda(luego);return true;
}
function anBorra(lu,id){
  if(esJug())return;const l=anTodas()[lu];if(!l)return;
  const i=l.findIndex(x=>x.id===id);if(i>=0)l.splice(i,1);if(!l.length)delete AN[lu];anGuarda();
}
/* un lugar borrado, o su mapa quitado: se van todas sus anotaciones */
function anQuita(lu){if(esJug()||!anTodas()[lu])return;delete AN[lu];anGuarda();}
/* lo que baja de la cuenta (otro dispositivo del máster): solo para el máster; sin avisar de cambio (quien llama ya está en Store.sinAviso) */
function anDesdeNube(lu,lista){
  if(esJug()||!Notas.anotLugarOk(lu))return false;
  const n=Notas.anotNorm(lista),t=anTodas();if(n.length)t[lu]=n;else delete t[lu];anGuarda();return true;
}
/* «Descargar todo» de Control de versiones: este dispositivo queda como la cuenta, sin anotaciones propias */
function anVacia(){clearTimeout(anTimer);AN={};try{Store.remove(ANKEY);}catch{}}
addEventListener('pagehide',()=>anGuarda());
function cpLoad(){AN=null;try{CP=Notas.cargar(Store.get(CPKEY));}catch{CP=[];}cpDirty=false;try{document.dispatchEvent(new CustomEvent('hdm-campana'));}catch{}}   // la campaña (sus notas) se acaba de cargar o cambiar: el tablero repinta sus notas de campaña
/* D6: «+ Nuevo» abre un borrador (cpBorr): la nota no está en CP (ni en la lista, los contadores, lo guardado ni lo que se sube) hasta que
   cambia algo con contenido respecto a como nació (cpFirma: la nota normalizada, sin fechas de edición; las filas vacías no cuentan). Al
   pasar a CP se guarda con su id, sin repintar el detalle. Salir de ella sin cambios (otra nota, otro apartado, otra vista) la descarta. */
let cpBorr=null;
const cpFirma=i=>JSON.stringify(Notas.norm({...i,creado:0,editado:0}));
function cpBorrPersiste(){const b=cpBorr;if(!b||cpFirma(b.it)===b.ini)return false;cpBorr=null;if(!CP.includes(b.it))CP.push(b.it);try{if(curView()==='campana')cpRenderList();}catch{}return true;}
/* D6: una fila añadida y aún vacía (escena, objetivo, pista, evento, objeto) se ve para escribir en ella, pero no se guarda ni se sube */
const cpSinVacias=i=>{const c=i&&i.campos;if(!c)return i;let o=null;const s=v=>String(v==null?'':v).trim();
  for(const k of ['escenas','objetivos','pendientes','pistas','eventos','inventario','relaciones']){const a=c[k];if(!Array.isArray(a))continue;
    const f=a.filter(k==='inventario'?e=>e&&s(e.n):k==='relaciones'?e=>e&&s(e.con):k==='escenas'?e=>e&&(s(e.t)||e.ok||s(e.d)||s(e.r)||s(e.l)):e=>e&&(s(e.t)||e.ok));
    if(f.length!==a.length){o=o||{...c};o[k]=f;}}
  return o?{...i,campos:o}:i;};
function cpFlush(){clearTimeout(cpTimer);cpBorrPersiste();if(!cpDirty)return;cpDirty=false;try{Store.set(CPKEY,Notas.guardar(CP.map(cpSinVacias)));}catch(e){toast('No se pudo guardar la campaña');}try{sesRender();}catch{}fondoAviso();}   // las sesiones pueden aparecer o desaparecer al editar; la carta del fondo enseña lugares, ruta y misiones
function cpSoon(){cpBorrPersiste();cpDirty=true;clearTimeout(cpTimer);cpTimer=setTimeout(cpFlush,400);}
addEventListener('pagehide',cpFlush);
const cpGet=id=>CP.find(i=>i.id===id)||(cpBorr&&cpBorr.it.id===id?cpBorr.it:null);
const cpName=i=>i.nombre||T('Sin título');
const cpToday=()=>Notas.fechaDe(Date.now());   // la fecha de aquí, no la UTC
const cpCap=s=>s?s[0].toUpperCase()+s.slice(1):'';
function cpMeta(i){
  const c=i.campos;
  if(i.tipo==='sesion')return [c.estado&&T(cpCap(c.estado)),c.fecha,Notas.horaTxt(c)].filter(Boolean).join(' · ');
  if(i.tipo==='diario')return c.fecha||'';
  if(i.tipo==='npc')return c.rol||'';
  if(i.tipo==='handout')return c.doc||'';
  if(i.tipo==='lugar')return c.clase||'';
  if(i.tipo==='tienda')return c.dueno||c.lugar||'';
  if(i.tipo==='puzzle')return [c.clase,T(cpCap(c.estado))].filter(Boolean).join(' · ');
  if(i.tipo==='mision'){const o=c.objetivos||[];return [T(cpCap(c.estado)),o.length&&o.filter(x=>x.ok).length+'/'+o.length].filter(Boolean).join(' · ');}
  if(i.tipo==='grupo')return [c.estado&&T(cpCap(c.estado)),c.lugar].filter(Boolean).join(' · ');
  if(i.tipo==='evento')return [evTipoL(c.tipo)||T('Sin tipo'),Harptos.fmRango(c.fecha,c.fin)||T('Sin fecha')].join(' · ');
  return '';
}
function cpSorted(list){
  if(list.length&&list.every(i=>i.tipo==='evento'))return Harptos.fmOrdenar([...list].sort((a,b)=>cpName(a).localeCompare(cpName(b),LANG)),i=>i.campos.fecha);   // los eventos, por fecha del mundo (sin fecha, al final)
  const fecha=i=>i.campos.fecha||'';
  return [...list].sort((a,b)=>(a.tipo==='sesion'||a.tipo==='diario')&&a.tipo===b.tipo?(fecha(b).localeCompare(fecha(a))||b.editado-a.editado):cpName(a).localeCompare(cpName(b),LANG));
}
/* pestañas de la campaña: las notas y, en medio, el grupo de jugadores (que tiene su propia vista) */
document.addEventListener('input',e=>{
  const el=e.target;if(!epDraft||!el.closest||!el.closest('#view-encuentros'))return;
  if(el.dataset.epf==='n')epDraft.n=el.value;
  else if(el.dataset.epr){const r=epDraft.rows[+el.dataset.i];if(!r)return;const k=el.dataset.epr;
    if(k==='name')r.name=el.value;else if(k==='lock')r.lock=el.checked;else if(k==='ac')r.ac=el.value===''?null:Math.max(0,+el.value||0);
    else r[k]=Math.max(k==='cant'||k==='hp'?1:0,Math.min(k==='cant'?40:99999,Math.trunc(+el.value)||0))||(k==='cant'||k==='hp'?1:0);epTotals();}
  else if(el.dataset.epg){const g=epGrupoCfg();g[el.dataset.epg]=el.type==='checkbox'?el.checked:Math.trunc(+el.value)||1;lsSet('enc-grupo-v1',g);if(el.type==='checkbox')epRenderDet();else epTotals();}
  else if(el.dataset.epgen){epGen[el.dataset.epgen]=el.tagName==='SELECT'?el.value:Math.max(1,Math.trunc(+el.value)||1);}
  else if(el.dataset.eve!==undefined){const x=epDraft.eventos[+el.dataset.i];if(!x)return;const k=el.dataset.eve;
    if(k==='tipo'){x.cuando.tipo=el.value;if(el.value!=='tiempo')x.cuentaMesa=false;epRenderDet();return;}
    if(k==='ronda'||k==='cada')x.cuando[k]=Math.trunc(+el.value)||0;else if(k==='min')x.cuando.seg=Math.max(1,Math.round((+el.value||1)*60));
    else if(k==='texto')x.aviso.texto=el.value;else if(k==='mesa')x.aviso.mesa=el.checked;else if(k==='cuentaMesa')x.cuentaMesa=el.checked;
    else if(k==='imagen')x.imagen=el.value;else if(k==='n'||k==='nota')x[k]=el.value;}
  else if(el.dataset.evr!==undefined){const x=epDraft.eventos[+el.dataset.i],r=x&&x.refuerzos[+el.dataset.j];if(r)r.cant=Math.min(40,Math.max(1,Math.trunc(+el.value)||1));}
  else if(el.dataset.evq!==undefined){const q=fold(el.value);_set_epEvHits({i:+el.dataset.evq,hits:q.length<2?[]:allBest().filter(m=>fold(m.n).includes(q)).slice(0,8)});
    const h=$('#ep-evhits-'+el.dataset.evq);if(h)h.innerHTML=epEvHits.hits.map((m,j)=>'<button type="button" class="btn sm" data-act="epevadd" data-i="'+el.dataset.evq+'" data-j="'+j+'">'+esc(m.n)+'</button>').join('');}
  else if(el.id==='ep-q'){const q=fold(el.value);_set_epHits(q.length<2?[]:allBest().filter(m=>fold(m.n).includes(q)).slice(0,8));
    $('#ep-hits').innerHTML=epHits.map((m,i)=>'<button type="button" class="btn sm" data-act="epadd" data-i="'+i+'">'+esc(m.n)+(m.cr!=null?' · VD '+esc(m.cr):'')+'</button>').join('');}
});
export function _set_campDelPend(v){return campDelPend=v;}
export function _set_CP(v){return CP=v;}
export function _set_cpBorr(v){return cpBorr=v;}
export function _set_cpDirty(v){return cpDirty=v;}
export function _set_cpEdit(v){return cpEdit=v;}
export function _set_cpFocus(v){return cpFocus=v;}
export function _set_cpLastSel(v){return cpLastSel=v;}
export function _set_cpPinArm(v){return cpPinArm=v;}
export function _set_cpQ(v){return cpQ=v;}
export function _set_cpSel(v){return cpSel=v;}
export function _set_cpTab(v){return cpTab=v;}
export function _set_cpTipo(v){return cpTipo=v;}
export function _set_cpPlanP(v){return cpPlanP=v;}
export {ANKEY,anLoad,anGet,anLista,anGuarda,anPon,anBorra,anQuita,anDesdeNube,anVacia,cpLugAviso,campDelPend,cpTab,CP,cpTipo,cpSel,cpEdit,cpQ,cpLastSel,cpTimer,cpDirty,cpFocus,CPKEY,CPF,CPLISTS,CP_ACT,ESC_TIPOS,cpEscAb,cpEscIdNuevo,cpEscIds,cpEscKey,CP_PLAN,cpPlanP,cpPlanVe,cpAnuncia,cpEscMueve,escTipoL,EV_NOMBRES,evTipoL,CPFM,cpFmCampo,cpFmLee,cpEscEncs,cpEscenas,cpHandout,cpCartaImg,cpZoomCierra,cpZoom,cpMapa,cpPinArm,cpMapImage,cpMigas,PUBF,cpPubBloque,cpGrupoPub,cpTransEditor,cpPubVista,CPIMG,cpZ,cpLoad,cpBorr,cpFirma,cpBorrPersiste,cpSinVacias,cpFlush,cpSoon,cpGet,cpName,cpToday,cpCap,cpMeta,cpSorted};
