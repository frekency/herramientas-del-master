import './jugador.js';
import {$,esc,ic,SIZE,tr,TYPE} from '../servicios/utilidades-iniciales.js';
import {allBest,crCensurada,safe,tkey} from '../servicios/bestiario-datos.js';
import {state,undoStack} from '../servicios/estado-combate.js';
import {applyHP,combateEnCurso,get,next,prev,toast,undoLbls} from './combate.js';
import {crCensuraHTML,sbHTML} from './ficha-criatura.js';
import {bOtherView,cmSub,TY_ONE} from './bestiario.js';
import {btAcc,openBest,syncModalOpen} from './compendio-dar.js';
import {undo} from './combate-acciones.js';
import {SCHOOLS} from '../servicios/modulos.js';
import {fold,SPELL_LIST,spLevel} from '../servicios/conjuros-datos.js';
import {_set_CM_ALL,CM_TABS,compList} from './compendio.js';
import {CTABS,fichaHref,slugOf} from './compendio-rutas.js';
import {esJug,fichaFind,JUG_NO} from './jugador.js';
import {lkActivo} from '../servicios/descansos-bloqueo-y-aspecto.js';
/* ---------- índice común del compendio y la campaña ----------
   Lista plana {ty,k,n,en,sub,nf,ef,ruta,href} de criaturas, conjuros y lo de cada pestaña del compendio, con los nombres ya normalizados
   (sin tildes ni mayúsculas) y una clave estable «pestaña:slug». Se hace la primera vez que se consulta y se tira cuando cambian los módulos
   (refreshMods), las criaturas propias, las tablas, el homebrew de la campaña o su configuración. Lo que puede ver cada rol y el modo seguro
   NO se guardan aquí: se aplican al consultar. Como un jugador ya lee otros módulos (modVeJug), el índice recuerda con qué campaña y rol
   se hizo y se rehace si cambian (con «Ver como jugador» el rol cambia sin recargar). Lo usa la paleta (Ctrl+K) y lo usarán los libros. */
const Indice=(()=>{
  let L=null,firma='';
  const firmaAhora=()=>{try{return Store.campaigns.active()+'|'+Store.campaigns.rol();}catch{return '';}};
  function hace(){
    const out=[],ya=new Set();
    const add=(ty,k,n,en,sub,extra)=>{
      n=String(n||'');if(!n)return;
      const ruta=ty+':'+slugOf(n);if(ya.has(ruta))return;ya.add(ruta);   // dos nombres con el mismo slug: la ficha abre el primero (fichaFind), así que solo se indexa ese
      en=en&&String(en)!==n?String(en):'';
      out.push({ty,k,n,en,sub:sub||'',nf:fold(n),ef:fold(en),ruta,href:fichaHref(ty,n),...extra});
    };
    for(const m of allBest())add('criaturas',tkey(m),m.n,m.en,[tr(SIZE,m.sz||''),tr(TYPE,m.ty||'')].filter(Boolean).join(' · '),{cr:m.cr});
    for(const s of SPELL_LIST)add('conjuros','conjuros:'+s.n,s.n,s.en,[spLevel(s.lv),SCHOOLS[s.sch],s.ab||s.book].filter(Boolean).join(' · '));
    for(const[tab] of CM_TABS)for(const x of compList(tab)){
      if(tab==='rasgos'&&x.tipo==='Subclase')continue;   // ya salen en Subclases
      add(tab,tab+':'+x.n,x.n,x.en,cmSub(tab,x),{mag:tab==='objetos'&&x.k==='magico',hb:tab==='reglas'&&!!x._mine});
    }
    return out;
  }
  function lista(){const f=firmaAhora();if(!L||f!==firma){try{L=hace();}catch(e){L=[];}firma=f;}return L;}
  // lo que un jugador no ve: tablas, objetos mágicos y las reglas homebrew propias del máster (las criaturas sí: su ficha sale censurada)
  const veJug=e=>e.ty!=='tablas'&&!e.mag&&!e.hb;
  // por nombre español o inglés: igual, empieza por, una palabra empieza por, lo contiene; y si no, todas las palabras en cualquier orden
  // («bola fuego», «rojo dragon»), primero si todas son comienzo de palabra
  function busca(q,max=50){
    const fq=fold(q).replace(/\s+/g,' ');if(!fq)return {total:0,res:[]};
    const jug=esJug(),out=[],w=' '+fq,ps=fq.split(' '),varias=ps.length>1,wp=ps.map(p=>' '+p);
    for(const e of lista()){
      if(jug&&!veJug(e))continue;
      let p=e.nf===fq||e.ef===fq?0:e.nf.startsWith(fq)?1:e.ef&&e.ef.startsWith(fq)?2:e.nf.includes(w)||e.ef.includes(w)?3:e.nf.includes(fq)||e.ef.includes(fq)?4:-1;
      if(p<0&&varias){const a=' '+e.nf+' '+e.ef;if(ps.every(x=>a.includes(x)))p=wp.every(x=>a.includes(x))?5:6;}
      if(p>=0)out.push([p,e]);
    }
    out.sort((a,b)=>a[0]-b[0]||a[1].n.localeCompare(b[1].n,'es'));
    return {total:out.length,res:out.slice(0,max).map(x=>x[1])};
  }
  return {lista,busca,veJug,invalida(){L=null;_set_CM_ALL(null);}};   // también la lista guardada del apartado abierto del compendio (renderCompendio)
})();
/* ---------- paleta de comandos (Ctrl+K, ⌘K en Mac) ----------
   Ir a una página, abrir la ficha de algo del compendio o, para el máster con un combate en marcha, pasar turno y aplicar daño o curación
   («daño goblin 2d6+3»). Los comandos usan las funciones de siempre (applyHP, next, prev, undo), así que quedan en el registro y se deshacen.
   No sustituye al buscador con filtros (B y Ctrl+F en la app de escritorio): lo complementa. */
const Paleta=(()=>{
  const MAX=50,VISTAS=[['combate','Combate'],['campana','Campaña'],['personajes','Personajes'],['compendio','Compendio'],['utilidades','Utilidades']];
  const VERBO={dano:'dmg',danar:'dmg',curar:'heal',cura:'heal',temporales:'temp',temp:'temp'},ETQ={dmg:'Daño',heal:'Curar',temp:'PG temporales'};
  const sinPG=s=>String(s||'').replace(/\s*\(\d+ a PG temporales\)/g,'').replace(/\s*→\s*\d+\/\d+/g,'');   // modo seguro: sin los PG que deja el registro
  let items=[],act=-1,tmr=0;
  const enCombate=()=>!esJug()&&combateEnCurso().n>0&&state.creatures.length>0;   // «daño …» actúa sobre las criaturas del mapa táctico en foco
  function comandos(){
    const c=[{tag:'Comando',n:'Abrir el buscador con filtros',sub:'Tecla B',run:()=>openBest()}];
    if(esJug())return c;   // nada de combate para el jugador
    if(undoStack.length){const l=undoLbls[undoLbls.length-1]||'';c.push({tag:'Comando',n:'Deshacer',sub:safe()?sinPG(l):l,run:()=>undo()});}
    if(state.active)c.push({tag:'Combate',n:'Siguiente turno',sub:'→ o espacio',run:()=>next()},{tag:'Combate',n:'Turno anterior',sub:'←',run:()=>prev()});
    return c;
  }
  const vistas=()=>VISTAS.filter(([h])=>!(esJug()&&JUG_NO.includes(h))).map(([h,l])=>({tag:'Ir a',n:l,sub:'#'+h,h,run:()=>{location.hash='#'+h;}}));
  // «daño <criatura> <cantidad>»: la criatura que mejor coincida del combate actual (hasta tres opciones)
  function dano(q){
    const m=fold(q).match(/^(\S+)\s+(.+?)\s+(\d*[dw]\d+(?:\s*[+-]\s*\d+)?|\d+)$/);
    if(!m||!VERBO[m[1]])return null;
    if(!enCombate())return [];
    const kind=VERBO[m[1]],nom=m[2].trim(),expr=m[3].replace(/\s/g,'');
    const sc=c=>{const f=fold(c.name);return f===nom?0:f.startsWith(nom)?1:f.split(/\s+/).some(w=>w.startsWith(nom))?2:f.includes(nom)?3:-1;};
    return state.creatures.map(c=>[sc(c),c]).filter(x=>x[0]>=0).sort((a,b)=>a[0]-b[0]).slice(0,3)
      .map(([,c])=>({tag:'Combate',n:`${ETQ[kind]} ${expr} a ${c.name}`,sub:(safe()?'':`PG ${c.hp}/${c.maxHp}${c.temp?` +${c.temp}`:''} · `)+'Queda en el registro y se puede deshacer',run:()=>aplica(c.id,kind,expr)}));
  }
  function aplica(id,kind,expr){
    const c=get(id);if(!c)return;
    const top=state.log[0];
    applyHP(c,kind,expr);   // tira los dados, pasa por commit (deshacer) y apunta en el registro
    if(state.log[0]===top)return;   // no se aplicó: applyHP ya ha avisado
    const i=state.log.indexOf(top),nw=(i<0?state.log:state.log.slice(0,i)).map(x=>x.msg).reverse();
    toast((safe()?nw.map(sinPG):nw).join(' · '),5200,true);
  }
  const fila=e=>{const cr=e.ty==='criaturas';   // con modo seguro, de una criatura solo el nombre
    return {tag:T(TY_ONE[e.ty]||e.ty),n:e.n,en:e.en,sub:cr&&safe()?'':[cr&&e.cr!=null?'VD '+e.cr:'',e.sub].filter(Boolean).join(' · '),run:()=>{location.hash=e.href;}};};
  function calcula(q){
    const t=q.trim();
    if(!t){const r=[...vistas(),...comandos()];return {r,total:r.length,aviso:'Escribe para buscar en el compendio, o elige una página o un comando'};}
    const fq=fold(t),hit=s=>fold(s).includes(fq),d=dano(t);
    if(d&&d.length)return {r:d,total:d.length,aviso:''};
    // sin combate (o para el jugador) «cura heridas 2» sigue siendo una búsqueda normal
    const fijos=[...vistas().filter(v=>hit(v.n)||hit(v.h)),...comandos().filter(c=>hit(c.n))],b=Indice.busca(t,MAX),total=fijos.length+b.total;
    return {r:[...fijos,...b.res.map(fila)].slice(0,MAX),total,aviso:d&&!total&&!esJug()?(enCombate()?'Ninguna criatura del combate se llama así':'No hay un combate en marcha'):''};
  }
  function marca(){
    const ul=$('#pal-list'),q=$('#pal-q');
    ul.querySelectorAll('[role="option"]').forEach(li=>li.setAttribute('aria-selected',String(+li.dataset.i===act)));
    const o=act>=0&&$('#pal-o'+act);
    if(o){q.setAttribute('aria-activedescendant',o.id);o.scrollIntoView({block:'nearest'});}else q.removeAttribute('aria-activedescendant');
  }
  function pinta(){
    clearTimeout(tmr);tmr=0;
    const q=$('#pal-q').value,{r,total,aviso}=calcula(q);
    items=r;act=r.length?0:-1;
    $('#pal-list').innerHTML=r.map((it,i)=>`<li role="option" id="pal-o${i}" data-i="${i}" aria-selected="false"><span class="pal-nm">${esc(it.n)}</span><span class="pal-tag">${esc(it.tag)}</span>${it.en||it.sub?`<span class="pal-sub">${it.en?`<i>${esc(it.en)}</i>${it.sub?' · ':''}`:''}${esc(it.sub||'')}</span>`:''}</li>`).join('');
    $('#pal-q').setAttribute('aria-expanded',String(r.length>0));marca();
    $('#pal-n').textContent=aviso||(total?`${total} resultado${total===1?'':'s'}${total>r.length?` (se muestran ${r.length})`:''}`:'Nada coincide');
  }
  function cierra(){$('#palmodal').hidden=true;syncModalOpen();}
  function ejecuta(i){if(tmr)pinta();const it=items[i];if(!it)return;cierra();it.run();}
  const bloqueada=()=>{try{return lkActivo();}catch{return false;}};   // pantalla de bloqueo con PIN (app de escritorio)
  function abre(){
    if(bloqueada())return;
    const d=$('#palmodal'),q=$('#pal-q');
    if(!d.hidden){q.focus();q.select();return;}
    q.value='';d.hidden=false;syncModalOpen();pinta();setTimeout(()=>q.focus(),0);
  }
  $('#pal-q').addEventListener('input',()=>{clearTimeout(tmr);tmr=setTimeout(pinta,150);});   // con ~3 000 entradas, se busca al dejar de teclear
  $('#pal-q').addEventListener('keydown',e=>{
    if(e.isComposing)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(tmr)pinta();if(!items.length)return;act=(act+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;marca();}
    else if(e.key==='Enter'){e.preventDefault();if(tmr)pinta();ejecuta(act);}
  });
  $('#pal-list').addEventListener('click',e=>{const li=e.target.closest('[role="option"]');if(li)ejecuta(+li.dataset.i);});
  $('#palmodal').addEventListener('click',e=>{if(e.target.id==='palmodal')cierra();});   // clic fuera de la caja, como en el buscador
  try{new MutationObserver(()=>{if(bloqueada()&&!$('#palmodal').hidden)cierra();}).observe($('#lockscr'),{attributes:true,attributeFilter:['hidden']});}catch{}   // si se bloquea con la paleta abierta, se cierra
  // Ctrl+K / ⌘K desde cualquier sitio, también escribiendo en un campo; con otro modal abierto o la pantalla bloqueada no hace nada
  document.addEventListener('keydown',e=>{
    if(!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey||String(e.key||'').toLowerCase()!=='k')return;
    if(bloqueada())return;
    const abierta=!$('#palmodal').hidden;
    if(document.body.classList.contains('modal-open')&&!abierta)return;
    e.preventDefault();abre();
  });
  return {abre,cierra,busca:q=>calcula(q)};
})();
function crActions(m){
  const def=(state.factions.find(x=>!x.pc&&/enem/i.test(x.name))||state.factions.find(x=>!x.pc)||{}).id;
  return `<div class="bactions" data-k="${esc(tkey(m))}">
      <label class="f">Bando<select class="bv-fac" title="Bando">${state.factions.map(f=>`<option value="${f.id}" ${f.id===def?'selected':''}>${esc(f.name)}</option>`).join('')}</select></label>
      <label class="f">Cantidad<input class="bv-qty" title="Cantidad" type="number" min="1" max="20" value="1"></label>
      <button class="btn primary" data-act="badd" title="Añadir al combate" aria-label="Añadir al combate">${btAcc('sword','Añadir al combate')}</button>
      <button class="btn" data-act="bclone" title="Clonar y editar" aria-label="Clonar y editar">${btAcc('copy','Clonar y editar')}</button>
      ${m.id?`<button class="btn" data-act="bedit" title="Editar" aria-label="Editar">${btAcc('pencil','Editar')}</button><button class="btn danger" data-act="bdel" data-confirm title="Borrar" aria-label="Borrar">${btAcc('trash','Borrar')}</button>`:''}
    </div>`;
}
function renderFicha(tab,slug,el=$('#fc-body'),migas=$('#fc-crumbs')){   // el libro del compendio la pinta en su página derecha (#gk-ent), sin migas
  const t=CTABS.find(x=>x[0]===tab),x=fichaFind(tab,slug);
  if(migas)migas.innerHTML=`<a href="#compendio/${t[0]}">← ${ic(t[2])} ${t[1]}</a>`;
  if(!x){
    el.innerHTML=`<div class="empty">${T('No encuentro esta entrada en tus módulos activos. Revisa')} <a href="#modulos">${ic('box')} ${T('Módulos')}</a> ${T('o vuelve al listado.')}</div>`;return;
  }
  if(tab==='armas')tab='objetos';   // Armería (C4): la entrada de un arma es su ficha de Objetos (franja de datos, «Dar a…», clonar, editar)
  el.innerHTML=tab==='criaturas'?(crCensurada(x)?crCensuraHTML(x):crActions(x)+sbHTML(x,null)):bOtherView(tab+':'+x.n,false);   // el jugador: la criatura censurada, sin acciones
}

export {Indice,Paleta,crActions,renderFicha};
