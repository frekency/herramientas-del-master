import '../compendio/conjuros-datos.js';
import {$,AB,esc,mod,sgn,uid} from '../nucleo/utilidades-iniciales.js';
import {allBest,laMax,lrMax,tkey,tpl} from '../compendio/bestiario-datos.js';
import {state} from '../combate/estado-combate.js';
import {commit,d20,hpDados,hpFrom,isPC,log,sortInto,tiraCriaturas,tiraIniciativas,toast,todasCriaturas} from '../combate/combate.js';
import {compFind,renderBest} from '../compendio/bestiario.js';
import {fillCompDL,syncModalOpen} from '../compendio/compendio-dar.js';
import {secToText,textToSec} from '../compendio/editor-criatura.js';
import {visAutoDe,visCamposHTML,visLee,visPinta} from '../compendio/ficha-criatura.js';
import {addCreature,nextName} from '../combate/combate-acciones.js';
import {monAlCombate} from '../combate/monturas-datos.js';
import {fold,PARTY,pcSub,PRESETS,saveParty,savePresets,SPELL_LIST,SPELLS} from '../compendio/conjuros-datos.js';
import {esJug,jugVerComoLista} from '../nucleo/jugador.js';
import {_set_CP,_set_cpDirty,CP,cpCap,cpFlush,cpGet,cpGrupoPub,cpLoad,cpName,cpSel,cpTransEditor} from './campana-datos.js';
import {_set_PJC,cambiosPuerta,CLSN,PJC,pjCargado,PJCKEY,PJERR,pjLoad} from '../personajes/personajes-motor.js';
import {pjCls,pjClsIco,pjCol,pjCtx,pjProy} from '../personajes/personajes.js';
import {PJ_ABIERTO,pjCA} from '../personajes/ficha-completa.js';
import {_set_cpLoaded,cpLoaded,cpNpcFila} from './campana.js';
import {cpCrOptions,cpRenderDet} from './sesion-en-juego.js';
import {jugCrearCuenta,jugadoresDM,SB,SB_DM,SB_NAME,SB_USER,scPub} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {pjsCompaneros} from '../personajes/personajes-sync.js';
import {relRenombra} from '../notas/relaciones-editor.js';
/* El personaje de campaña que lleva un miembro jugador. Con cuenta (uid): la ficha activa cuyo dueño es esa cuenta (o, si aún no se migró, la de
   su pj antiguo). Sin cuenta: la asignada en pj. todos: también la asignada caída o retirada (para enseñarla y darla por caída). */
function pjDeMiembro(m,todos){
  if(!m||m.k!=='jugador')return null;if(!pjCargado)pjLoad();
  if(m.uid){const f=PJC.find(x=>x.dueno===m.uid&&x.estado==='activo');if(f)return f;}
  const f=m.pj?PJC.find(x=>x.id===m.pj):null;return f&&(todos||f.estado==='activo')?f:null;
}
/* ¿Puede llevar este miembro esta ficha? La suya (dueño = su cuenta) o una sin dueño que no lleve ya nadie. */
const pjLibrePara=(x,m)=>x.estado==='activo'&&(!!(m&&m.uid)&&x.dueno===m.uid||!x.dueno&&!Grupos.dueno(GRP,x));
/* Jugadores con cuenta a quienes puede entregar el máster un personaje al crearlo: los del grupo de la campaña activa (uid; solo lee lo guardado)
   y, estén o no en una campaña, los que él mismo dio de alta (jugadores_dm: una cuenta nueva aún no está en ninguna). */
function jugadoresConCuenta(){
  let l=[];try{l=Grupos.normLista(JSON.parse(Store.get(GKEY)||'[]'));}catch{}
  const vistos=new Set(),r=[];
  for(const g of l)if(g.tipo==='jugadores')for(const m of g.miembros)if(m.k==='jugador'&&m.uid&&!vistos.has(m.uid)){vistos.add(m.uid);const p=PARTY.find(x=>x.id===m.ref);r.push({uid:m.uid,n:(p&&p.n)||m.n||m.usuario||'',usuario:m.usuario||''});}
  for(const j of jugadoresDM())if(!vistos.has(j.uid)){vistos.add(j.uid);r.push(j);}
  return r;
}
/* El personaje de campaña que lleva el jugador de esta tarjeta (si lleva uno y está activo). */
function pjDeJugador(pid){
  if(!pjCargado)pjLoad();grpSync();
  const m=GRP.flatMap(g=>g.miembros).find(x=>x.k==='jugador'&&x.ref===pid);
  return pjDeMiembro(m);
}
/* Si el jugador lleva un personaje, el combate usa su ficha (PG, CA, iniciativa, espacios, conjuros); si no, la tarjeta del jugador. */
function addPC(p0){
  if(todasCriaturas().some(c=>c.pcId===p0.id))return false;   // ya está en este o en otro mapa táctico
  const pf=pjDeJugador(p0.id),p=pf?pjProy(pf.id):p0;
  let f=state.factions.find(x=>x.pc);
  if(!f){f={id:uid(),name:'Jugadores',color:'#3d7bd9',pc:true};state.factions.unshift(f);}
  const c={id:uid(),name:p.n,factionId:f.id,init:null,initBonus:(p.in||0)+(pf?Ficha.penTir(pf)||0:0),hp:Math.min(p.hp,p.cur??p.hp),maxHp:p.hp,temp:p.temp||0,ac:p.ac??null,
    conds:[],notes:'',ds:0,df:0,tpl:pf?'pj:'+pf.id:'pc:'+p0.id,pcId:p0.id,...(pf?{fid:pf.id}:{}),used:{},uses:{},la:0,lr:0};
  if(c.hp<=0)c.conds.push({key:'inconsciente',rounds:null});   // initBonus de una ficha lleva el cansancio: es la tirada del combate (como pjAlCombate)
  state.example=false;addCreature(c);log(`Entra ${p.n} (${c.hp}/${c.maxHp} PG)`);return true;
}
/* Un personaje de la campaña (ficha) entra al combate con su ficha: sus PG, CA e iniciativa, y enlazado (fid) para que siga sus cambios. Falso si ya está en algún mapa táctico. */
function addPJ(fid){
  if(!pjCargado)pjLoad();
  if(todasCriaturas().some(c=>c.fid===fid))return false;
  const pf=PJC.find(x=>x.id===fid),p=pf&&pjProy(fid);if(!p)return false;
  let f=state.factions.find(x=>x.pc);
  if(!f){f={id:uid(),name:'Jugadores',color:'#3d7bd9',pc:true};state.factions.unshift(f);}
  const c={id:uid(),name:p.n,factionId:f.id,init:null,initBonus:(p.in||0)+(Ficha.penTir(pf)||0),hp:Math.min(p.hp,p.cur??p.hp),maxHp:p.hp,temp:p.temp||0,ac:p.ac??null,
    conds:[],notes:'',ds:0,df:0,tpl:'pj:'+fid,fid,used:{},uses:{},la:0,lr:0};
  if(c.hp<=0)c.conds.push({key:'inconsciente',rounds:null});
  state.example=false;addCreature(c);log(`Entra ${p.n} (${c.hp}/${c.maxHp} PG)`);return true;
}
/* ---------- grupos de la campaña (bandos: jugadores, aliados, rivales…) ---------- */
const GKEY='camp-grupos-v1',GTIPO={jugadores:'Jugadores',aliados:'Aliados',rivales:'Rivales',neutral:'Neutrales'};
let GRP=[],grpForm=null;   // grpForm: id del grupo que tiene abierto el formulario de «añadir»
function grpSync(){
  let l=[];try{l=JSON.parse(Store.get(GKEY)||'[]');}catch{}
  let arreglado=false;for(const p of PARTY)if(typeof p.id!=='string'||!p.id||p.id.length>100){p.id=uid();arreglado=true;}   // datos antiguos o dañados sin id válido
  if(arreglado)saveParty();
  if(!pjCargado)pjLoad();
  const ids=PARTY.map(p=>p.id),antes=JSON.stringify(l);
  GRP=Grupos.sincronizar(l,ids,Object.fromEntries(PARTY.map(p=>[p.id,p.n])));
  for(const g of GRP)for(const m of g.miembros)if(m.k==='jugador'){const p=PARTY.find(x=>x.id===m.ref);if(p)m.n=p.n;}
  for(const g of GRP)for(const m of g.miembros)if(m.k==='jugador'&&m.pj&&!PJC.some(x=>x.id===m.pj))m.pj='';   // el personaje se borró
  /* Con cuenta (uid), el vínculo es el dueño de la ficha: el pj antiguo de un miembro con cuenta pasa a dueño de su ficha (si no tenía) y se vacía.
     D4 (solo tarjetas sin cuenta): la ficha guarda en «jugador» la tarjeta (pj:<id>) de quien la lleva, como espera es_dueno_diario; antes guardaba
     el id del miembro del grupo. Solo el máster lo corrige (el jugador no escribe fichas ajenas); sube con la ficha en la siguiente sincronización. */
  let fj=false;
  if(Store.campaigns.rol()!=='jugador')for(const g of GRP)for(const m of g.miembros)if(m.k==='jugador'&&m.pj){const i=PJC.findIndex(x=>x.id===m.pj);
    if(m.uid){if(i>=0&&!PJC[i].dueno){PJC[i]={...PJC[i],dueno:m.uid};fj=true;}m.pj='';}
    else if(i>=0&&PJC[i].jugador!==m.ref){PJC[i]={...PJC[i],jugador:m.ref};fj=true;}}
  if(JSON.stringify(GRP)!==antes)grpSave();
  if(fj)try{Store.set(PJCKEY,JSON.stringify(PJC));}catch{}
  grpNotas();
}
/* Cada grupo tiene su nota de campaña (tipo «grupo»: ubicación, estado, inventario…; ver Grupos.notaDe). Solo el máster la crea y la mantiene, con las notas ya
   cargadas: los grupos que aún no la tenían (también el de jugadores que crea Grupos.sincronizar) la reciben aquí y su nombre sigue al del grupo, nunca al revés
   (así renombrar no hace bucle). Si hubiera dos de un mismo grupo, manda la más antigua y no se crea otra. */
function grpNotas(){
  if(Store.campaigns.rol()==='jugador')return;
  if(!cpLoaded){cpLoad();_set_cpLoaded(true);}
  let cambio=false;
  for(const g of GRP){
    const n=Grupos.notaDe(CP,g.id);
    if(!n){const x=Notas.norm(Grupos.notaNueva(g));if(x){CP.push(x);cambio=true;}}
    else if(n.nombre!==g.n){relRenombra(n.id,n.nombre,g.n);n.nombre=g.n;n.editado=Date.now();cambio=true;}   // relRenombra: lo que la nombraba ([[enlaces]], campos) sigue apuntándole
  }
  if(cambio){_set_cpDirty(true);cpFlush();}
}
/* Los jugadores de los grupos de jugadores, con el nombre con que se les ve (su personaje activo o, si no, su tarjeta). Lee lo guardado, no GRP, que puede estar
   sin cargar. m: el id del miembro en su grupo (estable, no es de ninguna cuenta); g: el id del grupo */
function grpPersonas(){
  let l=[];try{l=Grupos.normLista(JSON.parse(Store.get(GKEY)||'[]'));}catch{}
  return l.filter(g=>g.tipo==='jugadores').flatMap(g=>g.miembros.filter(m=>m.k==='jugador').map(m=>{const f=pjDeMiembro(m),p=PARTY.find(x=>x.id===m.ref);return {g:g.id,m:m.id,n:(f&&f.nombre)||(p&&p.n)||m.n||'Jugador'};}));
}
/* Las notas de los grupos de jugadores (con el grupo al que pertenecen: {n: nota, g: grupo}); ambas ya existen en el máster tras grpSync */
function grpNotasJugadores(){
  let l=[];try{l=Grupos.normLista(JSON.parse(Store.get(GKEY)||'[]'));}catch{}
  return l.filter(g=>g.tipo==='jugadores').map(g=>({g,n:Grupos.notaDe(CP,g.id)})).filter(x=>x.n);
}
/* Pone a un grupo (su nota) en un lugar, por su nombre; si venía viajando, ya ha llegado, y los jugadores apartados que estaban allí vuelven con él */
function grpPon(n,lugar){
  const k=s=>String(s||'').trim().toLowerCase();
  n.campos.lugar=lugar;n.campos.aparte=(n.campos.aparte||[]).filter(e=>k(e.l)!==k(lugar));
  if(n.campos.estado==='viajando'&&Notas.GRP_EST.includes('en un sitio')){n.campos.estado='en un sitio';n.campos.destino='';}
  n.editado=Date.now();
}
function grpSave(){try{Store.set(GKEY,JSON.stringify(GRP));}catch{toast(T('No se pudo guardar'));}}
const grpGet=id=>GRP.find(g=>g.id===id);
const grpKind={criatura:'Criatura',pnj:'PNJ',pj:'Personaje'};
/* Estado de la cuenta del jugador y, para el DM con sesión, el botón de crearla. */
function cuentaHTML(m){
  if(!m)return '';
  const ver=Store.campaigns.rol()!=='jugador'?` <button type="button" class="btn sm ghost" data-act="grpvercomo" data-id="${esc(m.id)}" title="${esc(T('Recarga la app como la vería este jugador'))}">${esc(T('Ver como jugador'))}</button>`:'';
  return cuentaBase(m)+(ver?`<div class="pcsub">${ver}</div>`:'');
}
function cuentaBase(m){
  if(m.usuario)return `<div class="pcsub pccuenta">${esc(T('Cuenta'))}: <b class="noi18n">${esc(m.usuario)}</b></div>`;
  const puede=SB&&SB_USER&&SB_DM!==false&&Store.campaigns.rol()!=='jugador';
  return `<div class="pcsub pccuenta">${esc(T('Sin cuenta'))}${puede?` <button type="button" class="btn sm" data-act="grpcuenta" data-id="${esc(m.id)}">${esc(T('Crear cuenta'))}</button>`:''}</div>`;
}
function pcCardHTML(p,m){
  if(!pjCargado)pjLoad();
  const f=m?pjDeMiembro(m,true):null,y=f&&f.estado==='activo'?pjProy(f.id):null;
  if(y)p={...p,n:y.n,hp:y.hp,cur:y.cur,temp:y.temp,ac:y.ac,in:y.in,spc:y.spc,tyl:y.tyl,inv:null};   // con personaje, la tarjeta enseña su ficha
  const pct=p.hp?(p.cur??p.hp)/p.hp:0,col=pct<=.25?'var(--crit)':pct<=.5?'var(--warn)':'var(--ok)';
  const sl=(p.spc?.slots||[]).map((n,i)=>n?`${i+1}:${n-(p.spc.used?.[i]||0)}/${n}`:'').filter(Boolean).join(' ');
  const libres=PJC.filter(x=>x.estado==='activo'&&(x.id===(f&&f.id)||pjLibrePara(x,m)));   // los activos sin dueño que no lleva nadie, o los de este jugador
  const pjl=m?`<div class="pcpj">${f?`<a class="noi18n" href="#personajes/${esc(f.id)}">${esc(f.nombre)}</a> <small>${esc(pjCls(f))}</small>`:`<span class="pcsub">${esc(T('Sin personaje'))}</span>`}
    <select data-grppj="${esc(m.id)}" aria-label="${esc(T('Personaje que lleva'))}"><option value="">${esc(T('— elegir personaje —'))}</option>${libres.map(x=>`<option value="${esc(x.id)}"${f&&x.id===f.id?' selected':''}>${esc(x.nombre)}</option>`).join('')}</select>
    ${f?`<button class="btn sm danger" data-act="grpmuere" data-id="${esc(m.id)}" data-confirm title="${esc(T('Queda en la campaña como caído y el jugador puede elegir otro'))}">${esc(T('Ha caído'))}</button>`:''}</div>`:'';
  if(m&&!y)return `<div class="pcard sinpj"><div class="pc-top"><div style="min-width:0"><b class="pn">${esc(p.n)}</b><div class="pcsub">${esc(T('Jugador'))}</div></div></div>
      ${pjl}
      ${cuentaHTML(m)}
      <div class="inline"><a class="btn sm" href="#personajes">${esc(T('Crear personaje'))}</a><button class="btn sm" data-act="pcedit" data-id="${p.id}">${T('Editar')}</button><button class="btn sm danger" data-act="pcdel" data-id="${p.id}" data-confirm>${T('Borrar')}</button></div></div>`;
  return `<div class="pcard"><div class="pc-top"><div style="min-width:0"><b class="pn">${esc(p.n)}</b><div class="pcsub">${esc(p.tyl)}</div></div><div class="shield">${p.ac??'–'}</div></div>
      <div class="hptext"><span><b>${p.cur??p.hp}</b> / ${p.hp} PG</span>${p.temp?`<span class="tmp">+${p.temp} temp</span>`:''}</div>
      <div class="hpbar"><i style="width:${Math.max(0,pct*100)}%;background:${col}"></i></div>
      <div class="pcsub">${T('Inic.')} ${sgn(p.in||0)}${p.spc?` · ${T(`${(p.spc.list||[]).length} conjuros`)}`:''}${p.inv?.length?` · ${T(`${p.inv.length} objeto${p.inv.length>1?'s':''}`)}`:''}${sl?` · ${T('espacios')} ${sl}`:''}</div>
      ${pjl}${cuentaHTML(m)}
      <div class="inline">      ${y?`<a class="btn sm" href="#personajes/${esc(f.id)}">${esc(T('Abrir ficha'))}</a>`:`<button class="btn sm" data-act="pcedit" data-id="${p.id}">Editar</button>`}<button class="btn sm danger" data-act="pcdel" data-id="${p.id}" data-confirm>Borrar</button></div></div>`;
}
function grpMiembroNombre(m){
  if(m.k==='criatura'){const t=tpl(m.ref);return m.n||(t&&t.n)||m.ref;}
  if(m.k==='pnj'){const it=cpGet(m.ref);return it?cpName(it):m.n;}
  if(m.k==='pj'){const f=PJC.find(x=>x.id===m.ref);return f?f.nombre:m.n;}
  return m.n;
}
function grpAddFormHTML(g){
  const npcs=CP.filter(x=>x.tipo==='npc'),pjs=PJC.filter(x=>x.estado==='activo'&&!Grupos.dueno(GRP,x));
  return `<form class="grpadd" data-grpadd="${esc(g.id)}"><label>${esc(T('Qué'))}<select data-grpk><option value="criatura">${esc(T('Criatura del bestiario'))}</option><option value="pnj">${esc(T('PNJ de la campaña'))}</option><option value="pj">${esc(T('Personaje de la campaña'))}</option></select></label>
    <label data-grpw="criatura">${esc(T('Criatura'))}<input data-grpcr list="grp-dl-cr" placeholder="${esc(T('Buscar criatura…'))}"></label>
    <label data-grpw="criatura">${esc(T('Cantidad'))}<input data-grpn type="number" min="1" max="40" value="1"></label>
    <label data-grpw="pnj" hidden>${esc(T('PNJ'))}<select data-grppnj>${npcs.map(x=>`<option value="${esc(x.id)}">${esc(cpName(x))}</option>`).join('')||`<option value="">${esc(T('No hay PNJ'))}</option>`}</select></label>
    <label data-grpw="pj" hidden>${esc(T('Personaje'))}<select data-grppjsel>${pjs.map(x=>`<option value="${esc(x.id)}">${esc(x.nombre)}</option>`).join('')||`<option value="">${esc(T('No hay personajes libres'))}</option>`}</select></label>
    <button type="submit" class="btn primary">${esc(T('Añadir'))}</button><button type="button" class="btn ghost" data-act="grpaddx">${esc(T('Cancelar'))}</button><datalist id="grp-dl-cr">${cpCrOptions()}</datalist></form>`;
}
/* Resumen en una línea de la nota del grupo: ubicación · estado (→ destino, viajando) · transporte · objetos del inventario */
function grpResumen(n){
  const c=n.campos,inv=(c.inventario||[]).length;
  return [c.lugar,c.estado?T(cpCap(c.estado))+(c.estado==='viajando'&&c.destino?' → '+c.destino:''):'',c.transporte,...(c.transportes||[]).map(t=>t.n+' ('+t.pg+'/'+t.pgMax+' PG)'),inv?T(`${inv} objeto${inv>1?'s':''}`):''].filter(Boolean).join(' · ');
}
function grpHTML(g){
  const jug=g.tipo==='jugadores',otros=GRP.filter(h=>h.id!==g.id),nota=Grupos.notaDe(CP,g.id),res=nota?grpResumen(nota):'';
  const mover=m=>{const d=otros.filter(h=>m.k!=='jugador'||h.tipo==='jugadores');return d.length?`<select data-grpmove="${esc(m.id)}" aria-label="${esc(T('Mover a otro grupo'))}"><option value="">${esc(T('Mover a…'))}</option>${d.map(h=>`<option value="${esc(h.id)}">${esc(h.n)}</option>`).join('')}</select>`:'';};
  const cuerpo=g.miembros.map(m=>{
    if(m.k==='jugador'){const p=PARTY.find(x=>x.id===m.ref);return p?`<div class="grpm">${pcCardHTML(p,m)}${mover(m)?`<div class="grpmv">${mover(m)}</div>`:''}</div>`:'';}
    return `<div class="grprow"><span class="grpk">${esc(T(grpKind[m.k]))}</span><b class="noi18n">${esc(grpMiembroNombre(m))}</b>${m.cant>1?`<span class="pcsub">×${m.cant}</span>`:''}${mover(m)}<button type="button" class="btn sm danger" data-act="grprm" data-id="${esc(m.id)}" data-confirm aria-label="${esc(T('Quitar'))}">×</button></div>`;
  }).join('');
  const hay=g.miembros.length>0,unico=jug&&GRP.filter(h=>h.tipo==='jugadores').length<2;
  return `<section class="grp" data-gid="${esc(g.id)}" style="--gc:${esc(g.color)}"><header class="grph"><span class="grpdot" aria-hidden="true"></span><input class="grpname noi18n" data-grpname value="${esc(g.n)}" maxlength="40" aria-label="${esc(T('Nombre del grupo'))}"><span class="pcsub">${esc(T(GTIPO[g.tipo]))} · ${g.miembros.length}</span>
    <span class="inline" style="margin-left:auto">${nota?`<a class="btn sm" href="${esc(Notas.href(nota))}">${esc(T('Ficha del grupo'))}</a>`:''}${hay&&!jug?`<button type="button" class="btn sm primary" data-act="grpcombat" data-id="${esc(g.id)}">${esc(T('Añadir al combate'))}</button>`:''}${jug?'':`<button type="button" class="btn sm" data-act="grpaddopen" data-id="${esc(g.id)}">+ ${esc(T('Añadir'))}</button>`}${unico?'':`<button type="button" class="btn sm danger" data-act="grpdel" data-id="${esc(g.id)}" data-confirm>${esc(T('Borrar grupo'))}</button>`}</span></header>
    ${res?`<p class="pcsub grpres noi18n">${esc(res)}</p>`:''}
    ${nota?`<details class="grptrans" data-pjdet="tr-${esc(g.id)}"${PJ_ABIERTO.has('tr-'+g.id)?' open':''}><summary>Transportes (${(nota.campos.transportes||[]).length})</summary>${cpTransEditor(nota)}</details>`:''}
    ${grpForm===g.id?grpAddFormHTML(g):''}
    <div class="${jug?'pgrid':'grplist'}">${cuerpo||`<p class="pcsub">${esc(T(jug?'Aún no hay jugadores. Crea el primero con «+ Nuevo jugador».':'Grupo vacío. Pulsa «+ Añadir».'))}</p>`}</div></section>`;
}
/* Guarda los transportes de la nota de un grupo y repinta donde se estén viendo (la nota abierta o la pestaña Grupo), salvo pinta=false. r: lo que devuelven Grupos.transporteAnadir,
   transporteEditar… Devuelve si se ha guardado. */
function grpTransGuarda(nid,r,pinta=true){
  const n=cpGet(nid);if(!n||!r.ok){toast(T({sin_nombre:'Ponle un nombre',demasiados:'Ya tiene el máximo de transportes'}[r.error]||'Dato no válido'));return false;}
  if(r.lista.length)n.campos.transportes=r.lista;else delete n.campos.transportes;
  n.editado=Date.now();_set_cpDirty(true);cpFlush();monAlCombate();   // si está en el mapa, su ficha se pone al día
  if(pinta){if(cpSel===nid&&$('#cp-det [data-trn]'))cpRenderDet();if($('#grp-body [data-trn]'))renderParty();}
  return true;
}
/* Al cambiar un campo no se repinta (no se pierde el foco ni el clic que venía detrás): se ponen al día los campos de ese transporte, su título y el resumen del grupo */
document.addEventListener('change',e=>{const el=e.target,c=el.dataset?.trf&&el.closest('[data-trn]'),n=c&&cpGet(c.dataset.trn);if(!n)return;
  grpTransGuarda(n.id,Grupos.transporteEditar(n.campos.transportes,el.dataset.tid,el.dataset.trf,el.value),false);
  const t=(n.campos.transportes||[]).find(x=>x.id===el.dataset.tid),caja=el.closest('.cptr');if(!t)return;
  for(const i of caja.querySelectorAll('[data-trf]')){i.value=t[i.dataset.trf];if(i.dataset.trf==='pg')i.max=t.pgMax;}
  caja.querySelector('legend').textContent=t.n+(t.tipo&&t.tipo!==t.n?' ('+t.tipo+')':'');
  const res=el.closest('.grp')?.querySelector('.grpres');if(res)res.textContent=grpResumen(n);});
function grpTransAct(b){
  const c=b.closest('[data-trn]'),n=c&&cpGet(c.dataset.trn);if(!n)return;
  grpTransGuarda(n.id,b.dataset.act==='grptrdel'?{ok:true,lista:Grupos.transporteQuitar(n.campos.transportes,b.dataset.tid)}
    :Grupos.transporteAnadir(n.campos.transportes,{tipo:c.querySelector('[data-trtipo]').value,n:c.querySelector('[data-trnom]').value}));
}
/* ¿Esta tarjeta es la de quien usa la app (el jugador)? Por su cuenta (uid o usuario) o, viendo la app como un jugador, por el miembro elegido. */
function grpEsMio(m){
  const v=Store.campaigns.vista();if(v)return v.m===m.id;
  if(SB_USER&&SB_USER.id&&m.uid)return m.uid===SB_USER.id;
  const yo=String(SB_NAME||(SB_USER&&SB_USER.user_metadata&&SB_USER.user_metadata.usuario)||'').trim().toLowerCase();
  return !!yo&&String(m.usuario||'').trim().toLowerCase()===yo;
}
/* B5: el personaje de un compañero ya no llega entero (tabla personajes): de la vista personajes_companeros solo su resumen, por su cuenta (uid) */
function grpCompanero(m){
  if(!m||!m.uid)return null;
  try{return pjsCompaneros().find(x=>x.dueno_id===m.uid)||null;}catch{return null;}
}
function grpCompHTML(m,c){
  const r=c.resumen,cls=Object.entries(r.clases||{}),fx={niveles:cls.length?[{c:cls[0][0]}]:[]},foto=r.ret&&(r.ret.tok||r.ret.img);
  const ret='<span class="grpret"'+(cls.length?' style="--pj:'+esc(pjCol(fx))+'"':'')+'>'+(foto?'<img src="'+esc(foto)+'" alt="">':pjClsIco(fx))+'</span>';
  const txt=cls.map(([k,n])=>T(CLSN[k])+' '+n).join(' / ')||T('Sin clase');
  return '<div class="pcard grpcomp" data-grpm="'+esc(m.id)+'"><div class="pc-top">'+ret+'<div style="min-width:0"><b class="pn noi18n">'+esc(r.nombre||m.n||'')+'</b>'
    +'<div class="pcsub noi18n">'+esc(txt)+'</div></div></div><div class="hptext"><span><b>'+Math.max(0,r.pg.cur)+'</b> / '+r.pg.max+' PG</span></div></div>';
}
/* Bajo el nombre de su grupo, el jugador ve (solo lectura) lo que el máster publica de la nota del grupo: ubicación, estado, transporte, inventario común y su
   descripción. Sale de su copia «pub_»; viendo la app como un jugador (CP es el del máster) sale de lo que scPub publicaría de la nota. */
function grpPubHTML(g){
  const n=Grupos.notaDe(CP,g.id);if(!n)return '';
  const copia=n.id.startsWith('pub_'),c=copia?n.campos:scPub(n);if(!c)return '';
  const desc=copia?n.texto:c.publico,h=cpGrupoPub(c)+(desc?'<div class="cpmd">'+Notas.md(desc,[],{})+'</div>':'');
  return h?'<div class="grpinfo">'+h+'</div>':'';
}
/* El jugador ve su grupo en solo lectura, sin herramientas del máster. De sus compañeros, solo nombre, retrato, clase y PG (actuales / máximos):
   ni su hoja, ni enlace a su ficha, ni inventario ni notas. Su propia tarjeta, completa y con el enlace a su ficha. */
function renderGrupoJug(){
  if(!pjCargado)pjLoad();
  if(!cpLoaded){cpLoad();_set_cpLoaded(true);}
  try{GRP=Grupos.normLista(JSON.parse(Store.get(GKEY)||'[]'));}catch{}   // sin grpSync: el jugador no crea ni recoloca grupos
  const gs=GRP.filter(g=>g.tipo==='jugadores');
  const tarj=m=>{const p=PARTY.find(x=>x.id===m.ref),f=pjDeMiembro(m,true);if(f&&f.estado&&f.estado!=='activo')return '';
    const mio=grpEsMio(m);
    if(!f&&!mio){const c=grpCompanero(m);if(c)return grpCompHTML(m,c);}   // el compañero, reducido (personajes_companeros)
    const rt=f?Ficha.retratoActual(f):null,foto=rt&&(rt.tok||rt.img),mx=f?Ficha.hpMax(f):0;
    const ret=f?'<span class="grpret"'+(f.niveles[0]?' style="--pj:'+esc(pjCol(f))+'"':'')+'>'+(foto?'<img src="'+esc(foto)+'" alt="">':pjClsIco(f))+'</span>':'';
    const pg=f?'<div class="hptext"><span><b>'+Math.max(0,f.hp)+'</b> / '+mx+' PG</span>'+(mio&&f.temp?'<span class="tmp">+'+f.temp+' temp</span>':'')+'</div>':'';
    if(!mio)return '<div class="pcard grpcomp" data-grpm="'+esc(m.id)+'"><div class="pc-top">'+ret+'<div style="min-width:0"><b class="pn noi18n">'+esc(f?f.nombre:(p?p.n:m.n)||'')+'</b>'
      +'<div class="pcsub noi18n">'+(f?esc(pjCls(f)):esc(T('Aún sin personaje')))+'</div></div></div>'+pg+'</div>';
    return '<div class="pcard grpyo" data-grpm="'+esc(m.id)+'"><div class="pc-top">'+ret+'<div style="min-width:0"><b class="pn noi18n">'+esc(f?f.nombre:(p?p.n:m.n)||'')+'</b>'
      +'<div class="pcsub noi18n">'+(f?esc([f.especie,pjCls(f)].filter(Boolean).join(' · ')):esc(T('Aún sin personaje')))+'</div></div>'+(f?'<div class="shield">'+esc(String(pjCA(f).v??'–'))+'</div>':'')+'</div>'
      +pg+(p?'<div class="pcsub">'+esc(T('Jugador'))+': <span class="noi18n">'+esc(p.n)+'</span> · '+esc(T('Tú'))+'</div>':'')
      +(f?'<div class="inline"><a class="btn sm" href="#personajes/'+esc(f.id)+'">'+esc(T('Abrir ficha'))+'</a></div>':'')+'</div>';};
  const cuerpo=gs.map(g=>{const t=g.miembros.filter(m=>m.k==='jugador').map(tarj).join('');
    return '<section class="grp" style="--gc:'+esc(g.color)+'"><header class="grph"><span class="grpdot" aria-hidden="true"></span><b class="noi18n">'+esc(g.n)+'</b></header>'+grpPubHTML(g)+'<div class="grpjug">'+(t||'<p class="pcsub">'+esc(T('Aún no hay nadie en el grupo.'))+'</p>')+'</div></section>';}).join('');
  $('#grp-body').innerHTML=cuerpo||'<div class="empty">'+esc(T('El máster todavía no ha formado el grupo.'))+'</div>';
  const n=gs.reduce((s,g)=>s+g.miembros.filter(m=>m.k==='jugador').length,0);
  $('#vp-count').textContent=n+' '+T(n===1?'jugador':'jugadores');
}
function renderParty(){
  const jug=esJug();$('#view-jugadores').classList.toggle('jug',jug);
  if(jug){renderGrupoJug();return;}
  grpSync();
  $('#grp-body').innerHTML=GRP.map(grpHTML).join('');
  const nj=PARTY.length;
  $('#vp-count').textContent=`${GRP.length} ${T(GRP.length===1?'grupo':'grupos')} · ${nj} ${T(nj===1?'jugador':'jugadores')}`;
}
/* Pasa un grupo al combate: su bando (se crea si no está) y cada miembro. Los jugadores entran con su tarjeta. */
function grpAlCombate(g){
  if(!pjCargado)pjLoad();
  let n=0;
  const fid=()=>{let f=state.factions.find(x=>x.name===g.n);if(!f){f={id:uid(),name:g.n,color:g.color,pc:g.tipo==='jugadores',...(g.tipo==='aliados'?{aliado:true}:{})};state.factions.push(f);}return f.id;};
  const r=Grupos.aFilas(g,m=>{
    if(m.k==='criatura'){const t=tpl(m.ref);return t?{tpl:m.ref,name:m.n||t.n,ac:t.ac,initBonus:t.in??0}:null;}
    if(m.k==='pnj'){const it=cpGet(m.ref);return it?cpNpcFila(it):null;}
    if(m.k==='pj'){const f=PJC.find(x=>x.id===m.ref);return f?{name:f.nombre,maxHp:Ficha.hpMax(f),ac:pjCA(f).v,initBonus:Ficha.iniciativa(f)+(Ficha.penTir(f)||0),pj:true}:null;}   // con el cansancio: es la tirada del combate (como pjAlCombate)
    return null;});
  /* todos los dados del grupo (iniciativa y vida por dados de cada criatura) juntos en una sola tirada de la bandeja; el grupo entra al parar, en un solo paso de deshacer */
  const fx=state.factions.find(x=>x.name===g.n),rueda=state.active||!(fx?fx.pc:g.tipo==='jugadores'),items=[];
  for(const f of r.filas){const t=f.tpl?tpl(f.tpl):null,x=!f.maxHp&&t?hpDados(t):null,base=f.name,startN=f.cant>1||state.creatures.some(c=>c.name===base)?nextName(base):0;
    for(let i=0;i<f.cant;i++)items.push({ini:rueda?false:null,hp:x,nom:startN?`${base} ${startN+i}`:base,bono:f.initBonus||0});}
  tiraCriaturas(items,{quien:g.n},rs=>{
  let k=0;
  commit(()=>{
    if(g.tipo==='jugadores'){for(const m of g.miembros){const p=PARTY.find(x=>x.id===m.ref);if(p&&addPC(p))n++;}}
    for(const f of r.filas){
      const t=f.tpl?tpl(f.tpl):null,id=fid(),base=f.name,startN=f.cant>1||state.creatures.some(c=>c.name===base)?nextName(base):0;
      for(let i=0;i<f.cant;i++){
        const q=rs[k++],hp=f.maxHp||(t?hpFrom(t,q.hp):1);
        const c={id:uid(),name:startN?`${base} ${startN+i}`:base,factionId:id,init:q.ini!=null?q.ini+f.initBonus:null,initBonus:f.initBonus,hp,maxHp:hp,temp:0,ac:f.ac,conds:[],notes:f.notes||'',ds:0,df:0,tpl:t?f.tpl:null,used:{},uses:{},la:t?laMax(t):0,lr:t?lrMax(t):0,...(f.npc?{npc:f.npc}:{})};
        addCreature(c);n++;
      }
    }
    if(n){state.example=false;if(!state.active)sortInto(state);log(`Entra el grupo ${g.n} (${n})`);}
  });
  if(!n)toast(T('Nada que añadir: los miembros ya están o no se pueden resolver'));
  else toast(r.fallan.length?`${g.n}: ${n} · ${T('sin criatura vinculada')}: ${r.fallan.map(grpMiembroNombre).join(', ')}`:`${g.n}: ${n}`);
  });
}
/* «Ver como jugador»: la app se recarga con la vista de ese jugador (su personaje, sin criaturas ni combate, sin sincronizar). Solo el máster; quien ya está
   mirando como un jugador (y por tanto es el máster) puede pasar a otro desde la barra de arriba. */
function grpEntraComo(mid){
  grpSync();const m=GRP.flatMap(x=>x.miembros).find(x=>x.id===mid&&x.k==='jugador');if(!m)return;
  const vp=pjDeMiembro(m),pj=vp?vp.id:'',p=PARTY.find(x=>x.id===m.ref);
  Store.campaigns.verComo({m:m.id,n:(p&&p.n)||m.n||m.usuario||'',pj});
  location.hash=pj?'#personajes/'+pj:'#inicio';recarga();
}
/* Botón «Ver como…» de la cabecera: elegir a qué jugador de la campaña activa mirar. */
function grpVerComoElige(){
  if(esJug()||Store.campaigns.vista())return;
  grpSync();const l=jugVerComoLista();if(!l.length){toast(T('Esta campaña aún no tiene jugadores'));return;}
  const d=document.createElement('dialog');d.className='ask';d.setAttribute('aria-labelledby','vc-t');
  const fila=x=>{const m=GRP.flatMap(g=>g.miembros).find(y=>y.id===x.id),pf=m&&pjDeMiembro(m);
    return `<button type="button" class="btn" data-vc="${esc(x.id)}"><b class="noi18n">${esc(x.n)}</b>${pf?` <span class="pcsub noi18n">· ${esc(pf.nombre)}</span>`:` <span class="pcsub">· ${esc(T('sin personaje'))}</span>`}</button>`;};
  d.innerHTML=`<form method="dialog"><p id="vc-t" class="askt">${esc(T('Ver y usar la app como…'))}</p><div class="vclist">${l.map(fila).join('')}</div><p class="pcsub">${esc(T('Se recarga la app como la vería esa persona. Sin sincronizar: lo que toques no se guarda en la cuenta. Arriba tendrás «Volver a mi cuenta de DM».'))}</p><div class="inline askrow"><button type="submit" class="btn ghost">${esc(T('Cancelar'))}</button></div></form>`;
  d.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-vc]');if(b){d.close();grpEntraComo(b.dataset.vc);}});
  d.addEventListener('close',()=>d.remove());
  document.body.append(d);try{d.showModal();}catch{d.remove();}
}
document.addEventListener('change',e=>{   // barra de «ver como jugador»: pasar a otro jugador sin volver al máster
  const el=e.target;if(!el||el.id!=='vistabar-sel'||!el.value||!Store.campaigns.vista())return;
  grpEntraComo(el.value);
});
function grpAct(act,b){
  const g=grpGet(b.dataset.id);
  switch(act){
    case 'grpnew':$('#grp-new').hidden=false;$('#grp-new-n').focus();break;
    case 'grpnewx':$('#grp-new').hidden=true;break;
    case 'grpaddopen':grpForm=b.dataset.id;renderParty();break;
    case 'grpaddx':grpForm=null;renderParty();break;
    case 'grptradd':case 'grptrdel':grpTransAct(b);break;
    case 'grpdel':{const r=Grupos.borrar(GRP,b.dataset.id);if(!r.ok){toast(T(r.error==='tiene_jugadores'?'Mueve antes a los jugadores a otro grupo':'Debe quedar al menos un grupo de jugadores'));break;}GRP=r.lista;grpSave();_set_CP(CP.filter(x=>!(x.tipo==='grupo'&&x.campos.grupo===b.dataset.id)));_set_cpDirty(true);cpFlush();renderParty();break;}   // su nota se va con él
    case 'grprm':{const r=Grupos.quitar(GRP,b.dataset.id);if(r.ok){GRP=r.lista;grpSave();renderParty();}break;}
    case 'grpcombat':if(g)grpAlCombate(g);break;
    case 'grpvistasalir':{Store.campaigns.verComo(null);location.hash='#jugadores';recarga();break;}
    case 'grpvercomo':{if(Store.campaigns.rol()==='jugador')break;grpEntraComo(b.dataset.id);break;}
    case 'grpvercomoelige':grpVerComoElige();break;
    case 'grpcuenta':{
      const m=GRP.flatMap(x=>x.miembros).find(x=>x.id===b.dataset.id);if(!m||m.usuario)break;
      const base=String(m.n||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9_.-]+/g,'').slice(0,24);
      Dlg.texto(T('Usuario para entrar (3 a 24: letras, números, punto, guion)'),{aceptar:T('Crear cuenta')}).then(async u=>{
        u=String(u||'').trim()||base;if(!u)return;
        try{
          const r=await jugCrearCuenta(u,Store.campaigns.remote(Store.campaigns.active()));
          m.usuario=r.usuario;if(r.user_id)m.uid=String(r.user_id);grpSave();renderParty();   // con uid, el personaje que lleva sale del dueño de la ficha (grpSync migra su pj)
          const NL=String.fromCharCode(10)+String.fromCharCode(10);
          if(await Dlg.si((r.aviso?T('Aviso')+': '+r.aviso+NL:'')+T('Cuenta creada. Dale al jugador estos datos; la contraseña solo se muestra ahora y tendrá que cambiarla al entrar.')+NL+T('Usuario')+': '+r.usuario+String.fromCharCode(10)+T('Contraseña')+': '+r.password,{aceptar:T('Copiar contraseña'),cancelar:T('Cerrar')})){try{await navigator.clipboard.writeText(r.password);toast(T('Copiada'));}catch{}}
        }catch(err){toast(T('No se ha podido crear la cuenta')+': '+(err&&err.message||err),6000);}
      });break;}
    case 'grpmuere':{
      if(!pjCargado)pjLoad();
      const m=GRP.flatMap(x=>x.miembros).find(x=>x.id===b.dataset.id),f=pjDeMiembro(m,true);if(!f)break;
      const r=Ficha.cambiarEstado(f,'caido',pjCtx());if(!r.ok){toast(T(PJERR[r.error]||'No se ha podido'));break;}
      PJC[PJC.findIndex(x=>x.id===f.id)]=r.f;cambiosPuerta().aplicar({yaPuesto:true,origen:'grupo',efectos:['arreglo','persistir','combate','mesa']});GRP=Grupos.asignarPj(GRP,m.id,'').lista;grpSave();renderParty();toast(`${f.nombre}: ${T('caído. Elige otro personaje para el jugador')}`);break;}
  }
}
$('#grp-new').addEventListener('submit',e=>{
  e.preventDefault();const r=Grupos.crear(GRP,{n:$('#grp-new-n').value,tipo:$('#grp-new-t').value});
  if(!r.ok){toast(T('Hay demasiados grupos'));return;}
  GRP=r.lista;grpSave();grpNotas();$('#grp-new-n').value='';$('#grp-new').hidden=true;renderParty();
});
document.addEventListener('change',e=>{
  const el=e.target;if(!el.closest||!el.closest('#view-jugadores'))return;
  if(el.dataset.grpk!==undefined){const f=el.closest('form');for(const w of f.querySelectorAll('[data-grpw]'))w.hidden=w.dataset.grpw!==el.value;return;}
  if(el.dataset.grpname!==undefined){const g=grpGet(el.closest('.grp').dataset.gid);if(g){g.n=el.value.trim().slice(0,40)||g.n;grpSave();renderParty();}return;}
  if(el.dataset.grpmove!==undefined){if(!el.value)return;const r=Grupos.mover(GRP,el.dataset.grpmove,el.value);if(r.ok){GRP=r.lista;grpSave();}renderParty();return;}
  if(el.dataset.grppj!==undefined){
    if(!pjCargado)pjLoad();
    const m=GRP.flatMap(x=>x.miembros).find(x=>x.id===el.dataset.grppj);if(!m)return;
    const viejo=pjDeMiembro(m,true),nuevo=el.value&&PJC.find(x=>x.id===el.value);
    if(nuevo&&viejo&&viejo.id!==nuevo.id){const r=Ficha.sustituir(PJC,viejo.id,nuevo.id,'retirado',pjCtx());if(r.ok){_set_PJC(r.lista);cambiosPuerta().aplicar({yaPuesto:true,origen:'grupo',efectos:['arreglo','persistir','combate','mesa']});}}   // el que deja pasa a «retirado»; si murió, usa «Ha caído»
    if(m.uid){   // con cuenta: el vínculo es el dueño de la ficha (no se escribe pj ni «jugador»); «sin personaje» le quita el dueño al que llevaba
      const pon=(id,d)=>{const i=PJC.findIndex(x=>x.id===id);if(i>=0&&PJC[i].dueno!==d){PJC[i]={...PJC[i],dueno:d};return true;}return false;};
      let cambia=false;
      if(nuevo)cambia=pon(nuevo.id,m.uid);else if(viejo&&viejo.estado==='activo')cambia=pon(viejo.id,'');
      if(m.pj){GRP=Grupos.asignarPj(GRP,m.id,'').lista;}
      if(cambia)cambiosPuerta().aplicar({yaPuesto:true,origen:'grupo',efectos:['arreglo','persistir','combate','mesa']});
    }else{
      GRP=Grupos.asignarPj(GRP,m.id,el.value).lista;
      if(nuevo){const i=PJC.findIndex(x=>x.id===nuevo.id);if(i>=0&&PJC[i].jugador!==m.ref){PJC[i]={...PJC[i],jugador:m.ref};/* D4: la tarjeta del jugador (pj:<id>), que es lo que mira es_dueno_diario */cambiosPuerta().aplicar({yaPuesto:true,origen:'grupo',efectos:['arreglo','persistir','combate','mesa']});}}
    }
    grpSave();renderParty();
  }
});
document.addEventListener('submit',e=>{
  const f=e.target;if(!f.dataset||f.dataset.grpadd===undefined)return;e.preventDefault();
  const k=f.querySelector('[data-grpk]').value;let m=null;
  if(k==='criatura'){const v=(f.querySelector('[data-grpcr]').value||'').trim().toLowerCase(),t=v&&allBest().find(x=>x.n.toLowerCase()===v||(x.en&&x.en.toLowerCase()===v));
    if(!t){toast(T('No encuentro esa criatura'));return;}m={k:'criatura',ref:tkey(t),n:t.n,cant:+f.querySelector('[data-grpn]').value||1};}
  else if(k==='pnj'){const id=f.querySelector('[data-grppnj]').value,it=id&&cpGet(id);if(!it)return;m={k:'pnj',ref:id,n:cpName(it)};}
  else{const id=f.querySelector('[data-grppjsel]').value,x=id&&PJC.find(y=>y.id===id);if(!x)return;m={k:'pj',ref:id,n:x.nombre};}
  const r=Grupos.agregar(GRP,f.dataset.grpadd,m);if(!r.ok){toast(T('No se ha podido'));return;}
  GRP=r.lista;grpSave();grpForm=null;renderParty();
});
let pcEditId=null,pcSpells=[],pcInv=[];
function renderPcInv(){
  $('#pc-invlist').innerHTML=pcInv.length?pcInv.map((it,i)=>`<button type="button" class="chip${it.at?' conc':''}" data-act="pcinvrm" data-i="${i}" title="Quitar">${esc(it.n)}${it.q>1?` <span class="r">×${it.q}</span>`:''} ×</button>`).join(''):'<span class="pcsub">Sin objetos.</span>';
}
function addPcInv(){
  const inp=$('#pc-invin'),v=inp.value.trim();if(!v)return;
  const x=compFind('objetos',v),n=x?x.n:v,it=pcInv.find(i=>fold(i.n)===fold(n));
  if(it)it.q=(it.q||1)+1;else pcInv.push({n});
  inp.value='';renderPcInv();inp.focus();
}
function renderPcSpells(){
  $('#pc-splist').innerHTML=pcSpells.length?pcSpells.map((n,i)=>{const s=SPELLS[n.toLowerCase()];return `<button type="button" class="chip" data-act="pcsprm" data-i="${i}" title="Quitar">${esc(n)} <span class="r">${s?(s.lv?'N'+s.lv:'T'):'?'}</span> ×</button>`;}).join(''):'<span class="pcsub">Sin conjuros.</span>';
  $('#pc-sphint').textContent=SPELL_LIST.length?`${SPELL_LIST.length} conjuros disponibles para buscar.`:'Aún no hay conjuros: activa un módulo; también puedes escribirlos a mano.';
}
/* Alta y edición de un jugador (la persona): nombre, nick y, si se quiere, su cuenta. Sus personajes van aparte. */
let jugEditId=null;
function openJug(id){
  const p=id?PARTY.find(x=>x.id===id):null;jugEditId=p?p.id:null;
  $('#jg-h').textContent=p?T('Editar jugador')+' · '+p.n:T('Nuevo jugador');
  $('#jg-n').value=p?p.n:'';$('#jg-u').value=p&&p.nick||'';$('#jg-e').value='';
  const m=p&&GRP.flatMap(x=>x.miembros).find(x=>x.k==='jugador'&&x.ref===p.id),puede=!!(SB&&SB_USER&&SB_DM!==false&&Store.campaigns.rol()!=='jugador'&&!(m&&m.usuario));
  $('#jg-cw').hidden=$('#jg-ew').hidden=!puede;$('#jg-c').checked=puede&&!p;
  const gs=GRP.filter(g=>g.tipo==='jugadores'),act=m&&GRP.find(g=>g.miembros.some(y=>y.id===m.id));
  $('#jg-g').innerHTML=gs.map(g=>`<option value="${esc(g.id)}">${esc(g.n)}</option>`).join('');$('#jg-g').value=act?act.id:(gs[0]?gs[0].id:'');$('#jg-gw').hidden=gs.length<2;
  $('#jugmodal').hidden=false;syncModalOpen();setTimeout(()=>$('#jg-n').focus(),0);
}
$('#jugform').addEventListener('submit',async e=>{
  e.preventDefault();
  const n=$('#jg-n').value.trim(),nick=$('#jg-u').value.trim(),mail=$('#jg-e').value.trim(),crear=$('#jg-c').checked&&!$('#jg-cw').hidden;
  if(!n){toast(T('Ponle un nombre'));return;}
  if(nick&&!/^[A-Za-z0-9_.-]{3,24}$/.test(nick)){toast(T('El nick debe tener de 3 a 24 letras, números, punto, guion o guion bajo'));return;}
  const old=jugEditId?PARTY.find(x=>x.id===jugEditId):null,p=old||{id:uid(),hp:10,cur:10,ab:[10,10,10,10,10,10],sv:[0,0,0,0,0,0],in:0};
  p.n=n;if(nick)p.nick=nick;else delete p.nick;p.tyl=pcSub(p);
  if(!old)PARTY.push(p);
  saveParty();grpSync();
  {const gid=$('#jg-g').value,mm=GRP.flatMap(x=>x.miembros).find(x=>x.k==='jugador'&&x.ref===p.id),act=mm&&GRP.find(g=>g.miembros.some(y=>y.id===mm.id));
   if(gid&&mm&&act&&act.id!==gid&&GRP.some(g=>g.id===gid&&g.tipo==='jugadores')){const r=Grupos.mover(GRP,mm.id,gid);if(r.ok){GRP=r.lista;grpSave();}}}
  $('#jugmodal').hidden=true;syncModalOpen();renderParty();
  toast(`«${p.n}» ${T(old?'guardado':'añadido a la campaña')}`);
  if(crear){
    const m=GRP.flatMap(x=>x.miembros).find(x=>x.k==='jugador'&&x.ref===p.id);if(!m)return;
    const base=n.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9_.-]+/g,'').slice(0,24),u=nick||(base.length>=3?base:'');
    if(!u){toast(T('Para crear la cuenta hace falta un nick de al menos 3 caracteres'));return;}
    try{
      const r=await jugCrearCuenta(u,Store.campaigns.remote(Store.campaigns.active()),mail);
      m.usuario=r.usuario;if(r.user_id)m.uid=String(r.user_id);grpSave();renderParty();
      const NL=String.fromCharCode(10);
      if(await Dlg.si((r.aviso?T('Aviso')+': '+r.aviso+NL+NL:'')+T('Cuenta creada. Dale al jugador estos datos; la contraseña solo se muestra ahora y tendrá que cambiarla al entrar.')+NL+NL+T('Usuario')+': '+r.usuario+(mail?NL+T('Correo')+': '+mail:'')+NL+T('Contraseña')+': '+r.password,{aceptar:T('Copiar contraseña'),cancelar:T('Cerrar')})){try{await navigator.clipboard.writeText(r.password);toast(T('Copiada'));}catch{}}
    }catch(err){toast(T('El jugador se ha guardado, pero no se ha podido crear la cuenta')+': '+(err&&err.message||err),7000);}
  }
});
function openPC(id){
  const p=id?PARTY.find(x=>x.id===id):{n:'',hp:10,ab:[10,10,10,10,10,10],in:0};
  pcEditId=id||null;pcSpells=[...(p.spc?.list||[])];pcInv=(p.inv||[]).map(i=>({...i}));fillCompDL();
  $('#pc-h').textContent=id?`Editar · ${p.n}`:'Nuevo jugador';
  const set=(s,v)=>$(s).value=v??'';
  set('#pc-n',p.n);set('#pc-jug',p.jug);set('#pc-cls',p.cls);set('#pc-esp',p.esp);set('#pc-tf',p.tf);set('#pc-ac',p.ac);set('#pc-hp',p.hp);set('#pc-cur',p.cur??p.hp);set('#pc-in',p.in);set('#pc-sp',p.sp);set('#pc-pp',p.pp);
  set('#pc-sk',p.sk);set('#pc-se',p.se);set('#pc-re',p.re);
  const ab=p.ab||[10,10,10,10,10,10];
  $('#pc-ab').innerHTML=AB.map((l,i)=>`<label class="f">${l}<input id="pc-ab${i}" type="number" value="${ab[i]}"></label><label class="f">Salv. ${l}<input id="pc-sv${i}" type="number" value="${p.sv?p.sv[i]:mod(ab[i])}"></label>`).join('');
  for(const k of 'abrt')set('#pc-'+k,secToText(p[k]));
  $('#pc-vis').innerHTML=visCamposHTML(p.vis,pcVisAuto());
  set('#pc-sab',p.spc?.ab);set('#pc-sdc',p.spc?.dc);set('#pc-satk',p.spc?.atk);
  $('#pc-slots').innerHTML=Array.from({length:9},(_,i)=>`<label class="f">Nv ${i+1}<input id="pc-sl${i}" type="number" min="0" max="9" value="${p.spc?.slots?.[i]||''}"></label>`).join('');
  renderPcSpells();renderPcInv();
  $('#pcmodal').hidden=false;syncModalOpen();setTimeout(()=>$('#pc-n').focus(),0);
}
const pcVisAuto=()=>visAutoDe($('#pc-se').value,$('#pc-t').value);
$('#pcform').addEventListener('input',e=>{if(e.target.id==='pc-se'||e.target.id==='pc-t')visPinta($('#pc-vis'),pcVisAuto());});
function addPcSpell(){
  const inp=$('#pc-spin'),v=inp.value.trim();if(!v)return;
  const s=SPELLS[v.toLowerCase()],name=s?s.n:v;
  if(!pcSpells.some(n=>n.toLowerCase()===name.toLowerCase()))pcSpells.push(name);
  inp.value='';renderPcSpells();inp.focus();
}
$('#pc-spin').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addPcSpell();}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='pj-spin'){e.preventDefault();document.querySelector('[data-act="pjspadd"]').click();}
  else if(e.key==='Enter'&&e.target&&e.target.dataset&&e.target.dataset.pjenter!==undefined){e.preventDefault();const b=e.target.closest('.pjrow').parentElement.querySelector('[data-act^="pj"][data-act$="add"]');const mine=e.target.closest('.pjrow').querySelector('[data-act$="add"]');(mine||b)?.click();}});
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.pjdet){if(d.open)PJ_ABIERTO.add(d.dataset.pjdet);else PJ_ABIERTO.delete(d.dataset.pjdet);}},true);
/* alto de la barra superior fija: la columna de la hoja y la barra de vida se pegan justo debajo, sin quedar tapadas.
   ResizeObserver solo avisa y se escribe --barh en el siguiente fotograma, y solo si cambió: --barh da el alto del libro del combate, que puede hacer
   aparecer la barra de desplazamiento y cambiar el ancho de la propia barra; hacerlo dentro de la entrega daba «ResizeObserver loop» */
try{const b=document.querySelector('.bar');if(b&&window.ResizeObserver){let raf=0;
  new ResizeObserver(()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;const h=b.offsetHeight+'px',st=document.documentElement.style;if(st.getPropertyValue('--barh')!==h)st.setProperty('--barh',h);});}).observe(b);}}catch{}
$('#pc-invin').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addPcInv();}});
$('#pcform').addEventListener('submit',e=>{
  e.preventDefault();
  const v=id=>$(id).value.trim(),n=id=>{const x=parseInt($(id).value,10);return isNaN(x)?undefined:x;};
  const old=pcEditId?PARTY.find(x=>x.id===pcEditId):null,p=old||{id:uid()};
  const hp=Math.max(1,n('#pc-hp')||1);
  Object.assign(p,{n:v('#pc-n'),jug:v('#pc-jug'),cls:v('#pc-cls'),esp:v('#pc-esp'),tf:v('#pc-tf'),ac:n('#pc-ac'),hp,cur:Math.max(0,Math.min(hp,n('#pc-cur')??hp)),in:n('#pc-in')??0,
    sp:v('#pc-sp'),pp:n('#pc-pp'),sk:v('#pc-sk'),se:v('#pc-se'),re:v('#pc-re'),
    ab:AB.map((_,i)=>n('#pc-ab'+i)??10),sv:AB.map((_,i)=>n('#pc-sv'+i)??mod(n('#pc-ab'+i)??10))});
  for(const k of 'abrt'){const s=textToSec($('#pc-'+k).value);if(s.length)p[k]=s;else delete p[k];}
  const slots=Array.from({length:9},(_,i)=>Math.max(0,n('#pc-sl'+i)||0));
  if(v('#pc-sab')||pcSpells.length||slots.some(Boolean))p.spc={ab:v('#pc-sab'),dc:n('#pc-sdc'),atk:n('#pc-satk'),slots,used:(old?.spc?.used||[]).map((u,i)=>Math.min(u||0,slots[i])),list:[...pcSpells]};
  else delete p.spc;
  if(pcInv.length)p.inv=pcInv;else delete p.inv;
  for(const k of ['jug','cls','esp','tf','sp','sk','se','re'])if(!p[k])delete p[k];
  {const v=visLee($('#pc-vis'));if(v)p.vis=v;else delete p.vis;}
  if(!p.n){toast('Ponle un nombre');return;}
  p.tyl=pcSub(p);
  if(!old)PARTY.push(p);
  saveParty();
  commit(()=>{for(const c of todasCriaturas())if(c.pcId===p.id){c.name=p.n;c.maxHp=p.hp;c.hp=p.cur;c.ac=p.ac??c.ac;c.initBonus=p.in;}});
  $('#pcmodal').hidden=true;syncModalOpen();renderParty();if(!$('#bestmodal').hidden)renderBest();toast(`«${p.n}» guardado en el grupo`);
});

/* encuentros guardados */
function renderEnc(){
  $('#enclist').innerHTML=PRESETS.length?PRESETS.map((p,i)=>{
    const cnt={};for(const it of p.items){const k=(tpl(it.tpl)?.n)||it.name.replace(/ \d+$/,'');cnt[k]=(cnt[k]||0)+1;}
    return `<li><div style="min-width:0"><b>${esc(p.n)}</b><span class="encsum">${Object.entries(cnt).map(([k,v])=>`${v>1?v+'× ':''}${esc(k)}`).join(', ')}</span></div>
      <div class="inline" style="flex:none"><button class="btn sm primary" data-act="encload" data-i="${i}">Cargar</button><button class="btn sm danger" data-act="encdel" data-i="${i}" data-confirm title="Borrar">×</button></div></li>`;
  }).join(''):'<li class="encsum" style="border:none;padding:0">Aún no hay encuentros. Prepara uno en el tracker y pulsa «Guardar el actual».</li>';
}
function saveEncounter(){
  const items=Partida.itemsDe(state.creatures,state.factions,isPC);   // las que no son jugadores (js/combate/partida-core.js; también la usa la partida guardada)
  if(!items.length){toast('No hay criaturas (que no sean jugadores) que guardar');return;}
  const name=$('#enc-name').value.trim()||`Encuentro ${PRESETS.length+1}`;
  const ex=PRESETS.find(p=>p.n.toLowerCase()===name.toLowerCase());
  if(ex)ex.items=items;else PRESETS.push({id:uid(),n:name,items});
  savePresets();$('#enc-name').value='';renderEnc();toast(`Encuentro «${name}» guardado (${items.length} criaturas)`);
}
/* opc.replace fuerza «reemplazar» o «añadir» (si no, lo que diga la casilla del panel); opc.fin se llama al terminar de cargar */
function loadEncounter(p,opc={}){
  const replace=opc.replace??$('#enc-replace').checked;
  const tira=opc.sinIni?(n,d,f)=>f(null):tiraIniciativas;   // sinIni: llegan sin iniciativa (el combate empieza en el mapa y la pide entonces); marca: el id del encuentro, en cada criatura
  tira(p.items.map(()=>false),{quien:p.n,nombres:p.items.map(it=>it.name),bonos:p.items.map(it=>it.initBonus||0)},rs=>{   /* los d20 de todas las criaturas del encuentro, juntos en una sola tirada de la bandeja */
  commit(()=>{
    {const ya=replace?[]:state.ev.lista,nuevos=Eventos.normLista(p.eventos).filter(e=>!ya.some(y=>y.id===e.id));
     state.ev=Eventos.crear([...ya,...nuevos]);}
    if(replace){state.creatures=state.creatures.filter(c=>c.pcId||c.mnt||isPC(c));state.active=false;state.round=1;state.total=0;state.turnIdx=0;state.lastRoll=null;}
    state.example=false;
    p.items.forEach((it,i)=>{
      let f=state.factions.find(x=>x.name===it.fname);
      if(!f){f={id:uid(),name:it.fname||'Enemigos',color:it.fcolor||'#d0453c',pc:false};state.factions.push(f);}
      const m=tpl(it.tpl);
      const c={id:uid(),name:it.name,factionId:f.id,init:rs?(rs[i]??d20())+(it.initBonus||0):null,initBonus:it.initBonus||0,hp:it.maxHp,maxHp:it.maxHp,temp:0,ac:it.ac,conds:[],notes:it.notes||'',ds:0,df:0,
        tpl:m?it.tpl:null,used:{},uses:{},la:m?laMax(m):0,lr:m?lrMax(m):0,...(opc.marca?{encDe:opc.marca}:{})};
      addCreature(c);
    });
    if(!state.active)sortInto(state);
    log(`Encuentro cargado: ${p.n} (${p.items.length} criaturas)`);
  });
  toast(`«${p.n}» cargado`);
  if(opc.fin)opc.fin();
  });
}

export function _set_GRP(v){return GRP=v;}
export {grpTransGuarda,grpPersonas,grpNotasJugadores,grpPon,addPJ,pjDeMiembro,pjLibrePara,jugadoresConCuenta,grpEsMio,pjDeJugador,addPC,GKEY,GTIPO,GRP,grpForm,grpSync,grpSave,grpGet,grpKind,cuentaHTML,cuentaBase,pcCardHTML,grpMiembroNombre,grpAddFormHTML,grpHTML,renderGrupoJug,renderParty,grpAlCombate,grpAct,pcEditId,pcSpells,pcInv,renderPcInv,addPcInv,renderPcSpells,jugEditId,openJug,openPC,addPcSpell,renderEnc,saveEncounter,loadEncounter};
