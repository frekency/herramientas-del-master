import '../dados/historial-tiradas.js';
import {$,CLABEL,esc,ic} from '../nucleo/utilidades-iniciales.js';
import {cTpl,safe} from '../compendio/bestiario-datos.js';
import {state,undoStack} from './estado-combate.js';
import {esPer,fac,ganchos,get,hpModo,isPC,skipped,todasCriaturas} from './combate.js';
import {sbHTML} from '../compendio/ficha-criatura.js';
import {_set_mesaIni,_set_mesaWasActive,mesaEst,mesaIni,mesaSendIni,mesaWasActive,msCambio,msMapaCombate} from '../mesa/mesa-estudio.js';
import {_set_lastTurnKey,_set_lastTurnMapa,lastTurnKey,lastTurnMapa,mesaEscIniOn} from '../mesa/mesa-estudio-acciones.js';
import {huidasHTML,MOB,railPinta,rowHTML,selPinta,selSync,sumHTML} from './combate-iniciativa.js';
import {renderBest} from '../compendio/bestiario.js';
import {mtEsPer,mtFijaDe,mtFocoFijo,mtMesaSync,mtNombre,mtPartidaNom,mtPartidas,mtPartidaTxt,mtTira} from './mapas-tacticos.js';
import {renderEnc,renderParty} from '../campana/grupos-campana.js';
import {PRESETS} from '../compendio/conjuros-datos.js';
import {renderHome} from '../nucleo/paginas.js';
import {esJug,navCombat,refreshCompView} from '../nucleo/jugador.js';
import {pjRender} from '../personajes/personajes.js';
import {evCheck,evRender} from '../campana/eventos.js';
import {cpRenderTabs,epRender} from '../campana/campana.js';
import {mesaEnvia} from '../mesa/mesa-envio.js';
/* ---------- libro del combate (css/combate/libro-combate.css): desde 681 px, con el estilo de cuero, en #combate y fuera de la ficha a pantalla completa.
   Los nodos no se copian: cambian de contenedor (con una marca para volver a su sitio al salir del libro). La banda de turnos (#rail)
   cubre las dos páginas; el resumen del final (#endsum) pasa a la página derecha; Registro, Opciones, Bandos y Añadir criatura (con los encuentros
   guardados) son páginas finales de la izquierda (lengüetas por el borde derecho y paginador «página N de M»); la ficha de la derecha no cambia.
   Un mapa táctico de tipo PERSECUCIÓN (js/combate/persecucion.js, que rellena `ganchos` de combate.js) usa el mismo libro: la primera página («Iniciativa» en un combate) pasa a ser
   «Persecución» (pista y turno a la izquierda, participantes y complicaciones a la derecha, #perpag y #perlado), «Opciones» enseña las de la persecución (#peropc) y
   «Bandos» no sale ---------- */
const CB_PAGS=[['iniciativa','Iniciativa','sword'],['mapa','Mapa','map'],['registro','Registro','hourglass'],['opciones','Opciones','d20'],['bandos','Bandos','people'],['anadir','Añadir criatura','plusc']];
let cbPag='iniciativa',cbOn=false,cbVer=true;   // cbVer: al entrar en el libro (o al cargar) se busca el turno una vez
let cbFichaId=null;
const cbMQ=matchMedia('screen and (min-width:681px)'),cbMarcas=new Map();
const cbModo=()=>{const R=document.documentElement;return cbMQ.matches&&R.dataset.base==='cuero'&&R.dataset.page==='combate'&&!R.classList.contains('ficha-max');};
function cbMueve(el,haz){if(!el)return;if(!cbMarcas.has(el)){const m=document.createComment('libro del combate');el.before(m);cbMarcas.set(el,m);}haz(el);}
function cbSync(){   /* true si ha cambiado entre libro y una columna */
  const on=cbModo();if(on===cbOn)return false;cbOn=on;
  const W=$('main.wrap'),sec=$('#cbizq'),side=$('.side');if(!W||!sec||!side)return false;
  if(on){
    cbMueve($('.cb-banda'),el=>sec.before(el));
    cbMueve($('#endsum'),el=>side.querySelector('.cb-portada').after(el));
    for(const k of ['mapa','registro','opciones','peropc','bandos','anadir','encuentros'])cbMueve(side.querySelector(`[data-cbp="${k}"]`),el=>$('#cbfinales').append(el));
    /* los mandos del turno salen de la barra de arriba y viven abajo, en la barra de acciones del libro; el último daño tirado, bajo la cabecera de la página izquierda.
       Son los mismos nodos (ids, onclick y data-act no cambian): los atajos de teclado y los tests de siempre siguen funcionando */
    cbMueve($('#undo'),el=>$('#cbacc-izq').append(el));
    cbMueve($('#prev'),el=>$('#cbacc-cen').append(el));
    cbMueve($('#next'),el=>$('#cbacc-cen').append(el));
    cbMueve($('#endbtn'),el=>$('#cbacc-der').append(el));
    cbMueve($('#lastroll'),el=>$('.cb-cab').after(el));
    sec.setAttribute('role','tabpanel');cbVer=true;
  }else{
    for(const [el,m] of cbMarcas)m.after(el);
    sec.removeAttribute('role');sec.removeAttribute('aria-labelledby');
  }
  cbPinta();return true;
}
/* las páginas que se ven: en la vista Minimalista, «Registro» (cinta y página) no sale hasta que tenga entradas (decisión del Sr. Soto, 2026-12-11) */
/* explorando (js/combate/exploracion.js) no hay bandos, encuentros ni opciones de combate, y la primera página es «Presentes» */
const cbExp=()=>MapasTacticos.modo(state)==='explorar';
/* «Añadir criatura» (con los encuentros guardados debajo del formulario) se abre con «+ Criatura»: su lengüeta y su página solo están mientras se está en ella */
const cbPagsVis=(pag=cbPag)=>CB_PAGS.filter(p=>(!cbExp()||!['bandos','opciones'].includes(p[0]))&&(!esPer()||p[0]!=='bandos')&&(p[0]!=='anadir'||pag==='anadir')&&(p[0]!=='registro'||document.documentElement.dataset.view!=='mini'||state.log.length>0));
const cbPerSub=p=>!p?'Sin empezar':p.fase==='turnos'||p.fase==='cuenta0'?`Ronda ${p.ronda}`:p.fase==='alcanzada'?'Alcanzada':p.fase==='terminada'?'Terminada':'Sin empezar';   // el estado de una persecución, para la cabecera
function cbIr(p,foco){
  if(!cbPagsVis(p).some(x=>x[0]===p))return;cbPag=p;cbPinta();
  if(foco)$('#cbp-'+p)?.focus();
  const sc=$('#cbscroll');if(sc)sc.scrollTop=0;
}
// cabecera de la página izquierda, cintas de páginas, paginador y portadilla de la derecha
function cbPinta(){
  const W=$('main.wrap');if(!W)return;
  const V=cbPagsVis();if(!V.some(x=>x[0]===cbPag))cbPag='iniciativa';   /* la página en que se estaba ya no se ve (Registro en Minimalista): a la primera */
  W.dataset.cbpag=cbPag;
  W.toggleAttribute('data-cbexp',cbExp());
  const i=V.findIndex(x=>x[0]===cbPag),s=state,per=esPer(),exp=cbExp();
  const P0=per?['iniciativa','Persecución','wind']:exp?['iniciativa','Presentes','people']:CB_PAGS[0],P=i===0?P0:V[i];   // en una persecución, la primera página es «Persecución» (misma cinta, otro nombre e icono)
  for(const [k,nm0] of CB_PAGS){const b=$('#cbp-'+k);if(b){const on=k===cbPag,nm=k==='iniciativa'?P0[1]:nm0;b.hidden=!V.some(x=>x[0]===k);b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;if(b.title!==nm)b.title=nm;
    if(k==='iniciativa'){const t=b.querySelector('.cb-tx'),u=b.querySelector('use'),h='#i-'+P0[2];if(t&&t.textContent!==nm)t.textContent=nm;if(u&&u.getAttribute('href')!==h)u.setAttribute('href',h);}}}
  {const lg=$('.logpanel');if(lg)lg.toggleAttribute('data-sinlog',!s.log.length);}   /* en una columna (Minimalista), el panel del registro tampoco sale vacío */
  if(cbOn)$('#cbizq').setAttribute('aria-labelledby','cbp-'+cbPag);
  {const t=`página ${i+1} de ${V.length}`,e=$('#cbpn');if(e.textContent!==t)e.textContent=t;}   // aria-live: solo cuando cambia
  W.querySelectorAll('[data-act="cbpaso"]').forEach(b=>{const d=+b.dataset.d;b.setAttribute('aria-disabled',i+d<0||i+d>=V.length);});
  $('#cbemb').setAttribute('href','#i-'+P[2]);
  const nom=mtNombre(s.mapaFoco)||T('Combate'),n=s.order.length;
  const sub=s.summary?`Terminado en la ronda ${s.summary.r}`:T('Sin empezar');
  /* el título es el de la lengüeta; encima, de qué mapa táctico es y en qué está (el turno va en la cabecera de «Turnos») */
  $('#cbrot').textContent=exp?(nom==='Exploración'?nom:'Exploración · '+nom):nom+' · '+(per?cbPerSub(s.persecucion):s.active?`${T('Ronda')} ${s.round}`:sub);
  $('#cbtit').textContent=P[1];
  $('#cbptit').textContent=nom;$('#cbplema').textContent=s.active?'':s.summary?'Terminado':T('Sin empezar');
  const nb=new Set(s.creatures.map(c=>c.factionId)).size,ent=!n&&!esJug(),pts=ent?mtPartidas():[];   /* la entrada del mapa vacío: Crear, Cargar y (si hay combates sin terminar) Retomar */
  $('#cbptxt').textContent=n?`${n} ${n===1?'criatura':'criaturas'} en ${nb} ${nb===1?'bando':'bandos'}. Tira la iniciativa de los PNJ y pulsa «Empezar»; la ficha de quien tenga el turno aparecerá en esta página.`:`Sin criaturas todavía: crea el encuentro añadiéndolas desde la página «Añadir criatura» o con «Añadir el grupo», carga un encuentro guardado${pts.length?' o retoma un combate sin terminar':''}. También puedes crear una persecución.`;
  W.toggleAttribute('data-cbvacio',!n);$('#cbpenc').hidden=!ent;
  {const rb=$('#cbpret'),cb=$('#cbpenc [data-act="encpick"]');rb.hidden=!pts.length;rb.classList.toggle('primary',!!pts.length);if(cb)cb.classList.toggle('primary',!pts.length);   /* el destacado: Retomar si lo hay; si no, Cargar */
    if(pts.length){const hp=pts.some(mtEsPer),t=pts.length===1?`Retomar ${mtEsPer(pts[0])?'la persecución ':''}«${mtPartidaNom(pts[0])}» · ronda ${pts[0].resumen.ronda}`:`Retomar (${pts.length} ${hp?'partidas':'combates'} sin terminar)`,ti=pts.length===1?`Retoma ${mtPartidaTxt(pts[0])} donde se quedó`:`Elige qué ${hp?'partida':'combate'} sin terminar retomas`;
      if($('#cbpretl').textContent!==t)$('#cbpretl').textContent=t;if(rb.title!==ti)rb.title=ti;if(pts.length>1)rb.setAttribute('aria-haspopup','dialog');else rb.removeAttribute('aria-haspopup');}}
  if(ganchos.libro)ganchos.libro(exp);   // la portada y los botones de la exploración
  if(cbOn)$('#cfgbtn').setAttribute('aria-expanded',cbPag==='opciones');   /* «Ajustes» de la vista Minimalista: abierto = la página de Opciones */
}
/* al entrar o salir del libro hay que repintar: el statblock de la criatura desplegada está en la página derecha (libro) o dentro de su fila (una columna) */
cbMQ.addEventListener('change',()=>{try{if(cbSync())render();}catch(e){console.warn('cbSync',e);}});
new MutationObserver(()=>{try{if(cbSync())render();}catch(e){console.warn('cbSync',e);}}).observe(document.documentElement,{attributes:true,attributeFilter:['data-base','data-page','class']});
// deja a la vista, dentro de la página izquierda, la fila del turno (sin mover la ventana)
function cbVeTurno(){
  const sc=$('#cbscroll'),c=sc&&sc.querySelector('.row.cur');if(!c)return;
  const a=c.getBoundingClientRect(),b=sc.getBoundingClientRect();if(a.top>=b.top&&a.bottom<=b.bottom)return;
  const top=sc.scrollTop+a.top-b.top-(a.height>=b.height?0:Math.min(48,(b.height-a.height)/2));
  sc.scrollTop=Math.max(0,top);   /* sin animación: se pasa turno a menudo */
}
/* ---------- render ---------- */
/* si algo falla a mitad, el mapa y las páginas del libro se ponen al día igualmente (sin esto se quedaban como estaban); el error sigue saliendo como tal */
function render(){
  try{renderTodo();}
  catch(e){try{if(ganchos.pinta)ganchos.pinta();cbPinta();}catch(x){console.warn('render',x);}reportError(e);}
}
function renderTodo(){
  try{navCombat();}catch{}
  try{mtTira();}catch(e){console.warn('mtTira',e);}
  try{cbSync();}catch(e){console.warn('cbSync',e);}
  const s=state, n=s.order.length, cur=s.active?get(s.order[s.turnIdx]):null;
  {const r=$('#rail'),rs=esPer()&&ganchos.rail?ganchos.rail():s;r.hidden=!rs.order.length;if(rs.order.length)railPinta(r,rs);}   // en una persecución, la tira es la de sus participantes por iniciativa
  {const e=$('#endsum'),x=!s.active&&!esPer()?s.summary:null;e.hidden=!x;e.innerHTML=x?sumHTML(x):'';}   // el final de una persecución lo enseña su propia página derecha
  document.documentElement.toggleAttribute('data-mesa',!!s.active);
  $('#round').textContent=s.active?s.round:'–';
  $('#turn').textContent=s.active?`${s.order.slice(0,s.turnIdx+1).filter(id=>!skipped(get(id))||id===s.order[s.turnIdx]).length}/${s.order.filter(id=>!skipped(get(id))).length}`:'–';
  $('#total').textContent=s.total||0;
  const exp=cbExp();   // explorando no hay turnos: la cabecera dice qué mapa es
  $('#nowlbl').textContent=exp?'Explorando, sin turnos':cur?`En turno · ${fac(cur.factionId).name}`:'Combate sin empezar';
  $('#who').textContent=exp?mtNombre(s.mapaFoco)||'Mapa':cur?cur.name:(n?'Pulsa «Empezar»':'Añade criaturas');
  if(cur){let i=s.turnIdx;let nx=null;for(let k=0;k<n;k++){i=(i+1)%n;if(!skipped(get(s.order[i]))){nx=get(s.order[i]);break;}}$('#nx').textContent=nx&&nx!==cur?`Siguiente: ${nx.name}`:'';}
  else $('#nx').textContent='';
  {/* cabecera de «Turnos» del libro: ronda, turno y total; quién tiene el turno (grande) y su bando y quién sigue (discreto) */
    const nm=cur?cur.name:s.summary?'Combate terminado':n?'Sin empezar':'Sin criaturas',nxt=$('#nx').textContent;
    $('#cbronda').textContent=s.active?`Ronda ${s.round} · Turno ${$('#turn').textContent}`:'';
    $('#cbquien').textContent=nm;$('#cbquien').title=nm;
    $('#cbsig').textContent=cur?`${fac(cur.factionId).name}${nxt?' · '+nxt:''}`:s.summary?`Terminado en la ronda ${s.summary.r}`:n?'Pulsa «Empezar»':'';
    $('#cbtot').textContent=s.active?`Total ${s.total||0}`:'';
  }
  $('#next').innerHTML=(s.active?'Siguiente ':'Empezar ')+ic('next');
  $('#prev').disabled=!s.active;
  $('#undo').disabled=!undoStack.length;
  if(ganchos.cabecera)ganchos.cabecera();   // persecución: sus textos y botones de turno (y los de siempre si el mapa en foco es un combate)
  {const eb=document.querySelector('.listhead [data-act="encpick"]');if(eb)eb.hidden=esJug();}
  $('#o-skip').checked=s.skipDead;$('#o-dur').checked=s.tickDur;$('#o-hpmode').value=hpModo();$('#o-inimode').value=s.iniMode||'tirada';$('#o-recharge').checked=s.autoRecharge;$('#o-rotate').checked=s.rotate!==false;
  const lr=$('#lastroll');lr.hidden=!s.lastRoll;
  if(s.lastRoll)lr.innerHTML=cbOn
    ?`<span class="lr-txt"><span class="lr-et">Último daño tirado</span> <b>${s.lastRoll.v}</b> <span class="lr-lbl">${esc(s.lastRoll.lbl)}</span> <span class="lr-ayuda">Pulsa − en una criatura, con su casilla vacía, para aplicarlo</span></span><button type="button" class="more" data-act="clearroll" aria-label="Descartar el daño tirado" title="Descartar">✕</button>`
    :`<b>${s.lastRoll.v}</b><span>${esc(s.lastRoll.lbl)}</span><button class="more" data-act="clearroll" aria-label="Descartar tirada" style="font-size:14px;padding:2px 6px">✕</button>`;

  /* ficha de la página derecha (#curpanel): en el libro, la de la criatura desplegada (state.expanded) y, si no hay ninguna, la del turno; en una columna
     (móvil, hasta 680 px, fuera del libro) solo la del turno, y el statblock de la desplegada sigue dentro de su fila (rowHTML/detHTML) */
  const selC=cbOn&&s.expanded?get(s.expanded):null,fc=selC||cur,esT=fc===cur;
  const mf=fc&&cTpl(fc),m=mf&&!mf.sinFicha?mf:null;   // sinFicha: una montura propia o un transporte, sin características
  $('#curpanel').hidden=!fc;try{$('#curpanel').classList.toggle('folded',Store.get('combat-sheet-folded')==='1');}catch(e){}$('#gosheet').hidden=!(cur&&cTpl(cur));
  if(m){$('#curtitle').textContent=`${esT?T('Ficha del turno'):T('Ficha')} · ${fc.name}`;$('#cursb').innerHTML=sbHTML(m,fc,{compact:true});}
  else if(fc){/* sin ficha: lo esencial de la criatura */
    let nx=null;if(esT)for(let k=1;k<n&&!nx;k++){const c=get(s.order[(s.turnIdx+k)%n]);if(c&&!skipped(c)&&c!==fc)nx=c;}
    $('#curtitle').textContent=`${esT?T('En turno'):T('Ficha')} · ${fc.name}`;
    $('#cursb').innerHTML=`<div class="nostat">${safe()&&!isPC(fc)?'':`<div><span>${T('CA')}</span><b>${fc.ac??'–'}</b></div><div><span>${T('PG')}</span><b>${fc.hp}/${fc.maxHp}${fc.temp?` +${fc.temp}`:''}</b></div>`}${mf&&mf.sp?`<div><span>Velocidad</span><b>${esc(mf.sp)}</b></div>`:''}<div><span>${T('Condiciones')}</span><b>${fc.conds.length?fc.conds.map(x=>esc(x.key==='agotamiento'?`${T('Agotamiento')} ${x.lvl||1}`:(CLABEL[x.key]||x.label))).join(', '):T('Sin condiciones')}</b></div>${esT?`<div><span>${T('Siguiente')}</span><b>${nx?esc(nx.name):'–'}</b></div>`:`<div><span>${T('Iniciativa')}</span><b>${fc.init??'–'}</b></div>`}</div>`;}
  {const k=fc?fc.id:null;if(cbOn&&k!==cbFichaId){const sd=$('.side');if(sd)sd.scrollTop=0;}cbFichaId=k;}   /* otra criatura en la página derecha: se vuelve a su principio */

  selSync();   /* modo «Quitar varias»: sale si cambió el mapa táctico o se vació la lista, y poda lo marcado que ya no exista */
  const L=$('#list');
  if(!n){const pts=cbOn||esJug()?[]:mtPartidas();   /* «Retomar…» en la columna (en el libro va en la portada) */
    L.innerHTML=`<li class="empty">El campo de batalla está en calma. Añade jugadores, aliados y enemigos desde «Añadir criatura» o desde ${ic('search')} Buscar.${esJug()?'':`<br><button type="button" class="btn" data-act="encpick" aria-haspopup="dialog" title="${PRESETS.length?`${PRESETS.length} ${PRESETS.length===1?'encuentro guardado':'encuentros guardados'}`:'Todavía no hay encuentros guardados'}" style="margin-top:12px;min-height:44px">Cargar un encuentro guardado…</button>`}${pts.length?`<br><button type="button" class="btn primary" data-act="retomar"${pts.length>1?' aria-haspopup="dialog"':''} title="${esc(pts.length===1?`Retoma ${mtPartidaTxt(pts[0])} donde se quedó`:`${pts.length} combates sin terminar`)}" style="margin-top:8px;min-height:44px">Retomar…</button>`:''}</li>`;}
  else{
    const rows=s.order.map((id,idx)=>rowHTML(get(id),idx,cur&&cur.id===id));
    const rot=s.active&&s.rotate!==false&&s.turnIdx>0;
    const cp=$('#curpanel');if(cp.parentElement!==$('.side'))$('.side').prepend(cp);
    const seq=rot?[...rows.slice(s.turnIdx),`<li class="rsep" role="separator"><span>${T('Ronda')} ${s.round+1}</span></li>`,...rows.slice(0,s.turnIdx)]:rows;
    const mob=MOB.matches&&s.active&&cur;
    if(mob){
      const nx=[];for(let k=1;k<n&&nx.length<3;k++){const c=get(s.order[(s.turnIdx+k)%n]);if(c&&!skipped(c))nx.push(c);}
      const up=nx.length?`<li class="nextup" aria-label="${T('Después')}"><span class="nl">${T('Después')}</span>${nx.map((c,i)=>`<span class="nn${i?'':' first'}" style="--fc:${fac(c.factionId).color}"><span class="dot"></span>${esc(c.name)}</span>`).join('<span class="ar" aria-hidden="true">→</span>')}</li>`:'';
      seq.splice(rot?1:s.turnIdx+1,0,up,'<li class="sheetslot"></li>');
    }
    L.innerHTML=seq.join('');
    if(mob)L.querySelector('.sheetslot').append(cp);
    // al pasar turno, si la lista quedó fuera de la vista, se vuelve a su principio
    const key=s.active?`${s.round}:${s.turnIdx}`:'',mismoMapa=lastTurnMapa===s.mapaFoco;_set_lastTurnMapa(s.mapaFoco);   /* cambiar de mapa táctico (o deshacer a otro) no es pasar turno: ni desplazamiento ni aviso */
    if(!mismoMapa)_set_lastTurnKey(null);
    if(cbOn){if(s.active&&cbPag==='iniciativa'&&(cbVer||key!==lastTurnKey&&lastTurnKey!==null))cbVeTurno();cbVer=false;}   /* en el libro, el turno se busca dentro del desplazamiento de la página izquierda */
    else if(s.active&&s.rotate!==false&&key!==lastTurnKey&&lastTurnKey!==null){const h=document.querySelector('main.wrap .listhead'),r=h&&h.getBoundingClientRect();if(r&&(r.top<0||r.top>innerHeight*.6))h.scrollIntoView({behavior:'smooth',block:'start'});}
    if(s.active&&key!==lastTurnKey&&lastTurnKey!==null){const c=s.creatures.find(x=>x.id===s.order[s.turnIdx]);if(c)$('#turnlive').textContent=`${T('Ronda')} ${s.round}: ${c.name}`;}
    _set_lastTurnKey(key);
  }

  {const h=$('#huidas'),hs=!esJug()&&!esPer()&&Array.isArray(s.huidas)?s.huidas:[],html=hs.length?huidasHTML(s):'';   // las que han huido del combate, bajo la lista (solo si se cambia, para no perder el foco)
    h.hidden=!hs.length;if(h._h!==html){h.innerHTML=html;h._h=html;}}
  selPinta();
  const sel=$('#a-fac'),v=sel.value;
  sel.innerHTML=s.factions.map(f=>`<option value="${f.id}">${esc(f.name)}</option>`).join('');
  if(s.factions.some(f=>f.id===v))sel.value=v;
  $('#flist').innerHTML=s.factions.map(f=>{
    const used=todasCriaturas().some(c=>c.factionId===f.id);   // también las de otros mapas tácticos: un bando en uso no se borra
    return `<div class="frow" data-fid="${f.id}"><input type="color" id="fc-${f.id}" value="${f.color}" data-fact="color" aria-label="Color"><input type="text" id="fn-${f.id}" value="${esc(f.name)}" data-fact="name" aria-label="Nombre del bando"><label><input type="checkbox" data-fact="pc" ${f.pc?'checked':''}>PJ</label><label title="${esc(T('Los aliados caen inconscientes a 0 PG y juegan salvaciones contra muerte, como los jugadores'))}"><input type="checkbox" data-fact="aliado" ${f.aliado||f.id==='al'?'checked':''}${f.id==='al'?' disabled':''}>${esc(T('Aliado'))}</label><button class="more" data-fact="del" ${used?'disabled title="Tiene criaturas"':'title="Borrar bando"'}>×</button></div>`;
  }).join('');

  $('#log').innerHTML=s.log.length?s.log.map(e=>e.round?`<li class="round">— ${esc(e.msg)} —</li>`:`<li><span class="r">${e.r?'R'+e.r:''}</span><span>${esc(e.msg)}</span></li>`).join(''):'<li class="hint" style="display:block">Aquí aparecerá lo que pase en el combate.</li>';
  if(!$('#bestmodal').hidden)renderBest();
  renderEnc();
  if(!$('#view-jugadores').hidden){renderParty();cpRenderTabs('jugadores',false);}
  if(!$('#view-encuentros').hidden){epRender();cpRenderTabs('encuentros',false);}
  if(!$('#view-personajes').hidden)pjRender();
  refreshCompView();
  if(!$('#view-inicio').hidden)renderHome();
  /* ventana de mesa: al empezar un combate el orden pasa a la mesa (si está abierta) y al terminarlo se limpia */
  if(window.__AppShell){
    if(!mtFocoFijo()){   /* con el foco en un mapa de mesa fija, las ventanas «sigue» se quedan como están: su orden lo lleva mtMesaSync */
      if(!state.active&&mesaWasActive&&mesaIni){_set_mesaIni(false);if(!mtFijaDe(1)){mesaEst.que='nada';mesaEnvia({tipo:'limpiar'});}}   /* la ventana 1 de un mapa fijo no se limpia */
      _set_mesaWasActive(!!state.active);
      if(mesaIni||mesaEscIniOn())mesaSendIni(false);
    }
    if(typeof msMapaCombate==='function'&&msMapaCombate())msCambio();
    mtMesaSync();
  }
  if(ganchos.momentos)ganchos.momentos();   // la victoria en la mesa (js/solo-app/momentos.js)
  if(ganchos.pinta)ganchos.pinta();   // persecución: pista, turno, participantes y opciones
  evCheck();evRender();
  cbPinta();
}

export {render,cbIr,cbPinta,cbPagsVis,cbPag,cbOn,CB_PAGS};
