import './eventos.js';
import {$,AB,esc,ic,lgIco,uid} from '../nucleo/utilidades-iniciales.js';
import {allBest,tkey,tpl} from '../compendio/bestiario-datos.js';
import {commit,toast,todasCriaturas} from '../combate/combate.js';
import {sbHTML} from '../compendio/ficha-criatura.js';
import {syncModalOpen} from '../compendio/compendio-dar.js';
import {lsGet} from '../compendio/modulos.js';
import {PARTY,PRESETS,presetsIndividuales,savePresets,SPELLS} from '../compendio/conjuros-datos.js';
import {addPC,GRP,grpSync,loadEncounter} from './grupos-campana.js';
import {xeAsegura} from '../combate/exploracion.js';   // va después en la cadena: solo se usa al lanzar
import {compList} from '../compendio/compendio.js';
import {VT_TIPOS} from '../compendio/compendio-libros.js';
import {grMovOn} from '../portada/portada-barra-y-vida.js';
import {libroPasa,libroPuedePasar,paginaTr} from '../libro/libro-hoja.js';
import {route} from '../compendio/compendio-rutas.js';
import {esJug,JUG_NO} from '../nucleo/jugador.js';
import {crActions} from '../nucleo/paleta-comandos.js';
import {_set_cpBorr,_set_cpEdit,_set_cpLastSel,_set_cpSel,_set_cpTab,_set_cpTipo,CP,CP_ACT,cpBorr,cpCap,cpGet,cpLastSel,cpLoad,cpMeta,cpName,cpQ,cpSel,cpSorted,cpTab,cpTipo,cpToday} from './campana-datos.js';
import {CLSN,PJC,pjCargado,pjDatosClase,pjEq,pjLoad,pjStatM} from '../personajes/personajes-motor.js';
import {diaGet} from '../diario/diario-datos.js';
import {gdEsDueno,gdNombreLibro} from '../diario/diario-libro.js';
import {pjwHabKey} from '../personajes/creador-personaje.js';
import {cpEvEstado,cpRenderDet} from './sesion-en-juego.js';
import {gcAnillo,gcFechaCorta,gcResumen,relLoad,sesAhora,sesDur} from './sesiones-y-reloj.js';
import {cioOpcHTML} from './campana-io.js';
import {campSoloLectura,nombreCampVisible,scPub,scPubCtx} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
/* ---------- planificador de encuentros (dentro de la Campaña; el combate solo los usa) ---------- */
var epSel=null,epDraft=null,epHits=[],epGen={dif:'moderado',max:6,variedad:3,tipo:''};
/* epInd: id del encuentro individual abierto (los de «local» vistos desde otra campaña: presetsIndividuales). Solo lectura: sin borrador (epDraft null).
   Vale mientras epSel sea ese mismo id (encnew, epdel… sueltan epSel y con él el modo individual) */
var epInd=null;
const epEsInd=()=>!!epInd&&epInd===epSel;
const epPlural=n=>n+' '+(n===1?'criatura':'criaturas');
const epXp=m=>m?(Number(m.xp)>0?Number(m.xp):Encuentros.xpDeVD(m.cr)):0;
function epGrupoCfg(){let g={usar:true,n:4,nivel:3};try{Object.assign(g,lsGet('enc-grupo-v1')||{});}catch{}return g;}
function epNiveles(){
  const g=epGrupoCfg(),pj=PARTY.map(p=>Encuentros.nivelDeTexto(p.cls)).filter(Boolean);
  if(g.usar&&pj.length)return {niveles:pj,deCampana:true,hayCampana:true};
  return {niveles:Array(Math.min(20,Math.max(1,+g.n||1))).fill(Math.min(20,Math.max(1,+g.nivel||1))),deCampana:false,hayCampana:pj.length>0};
}
const epEvNuevo=()=>Eventos.norm({n:T('Evento'),cuando:{tipo:'ronda',ronda:3,cada:0,seg:600}});
var epEvHits={i:-1,hits:[]};
function epFromPreset(p){const m=new Map();
  for(const it of p.items||[]){const base=String(it.name).replace(/ \d+$/,''),k=[it.tpl||'',base,it.maxHp,it.ac,it.fname].join('|');let r=m.get(k);
    if(r)r.cant++;else m.set(k,{tpl:it.tpl||null,name:base,cant:1,hp:it.maxHp,ac:it.ac,ib:it.initBonus||0,xp:epXp(tpl(it.tpl)),fname:it.fname,fcolor:it.fcolor,notes:it.notes||'',lock:false});}
  return [...m.values()];}
function epToItems(rows){const o=[];for(const r of rows)for(let i=1;i<=r.cant;i++)o.push({tpl:r.tpl,name:r.cant>1?r.name+' '+i:r.name,fname:r.fname,fcolor:r.fcolor,maxHp:r.hp,ac:r.ac,initBonus:r.ib,notes:r.notes});return o;}
function epRowFromMon(m,cant=1){return {tpl:tkey(m),name:m.n,cant,hp:Math.max(1,Number(m.hp)||1),ac:m.ac??null,ib:m.in??0,xp:epXp(m),fname:T('Enemigos'),fcolor:'#d0453c',notes:'',lock:false};}
// los individuales que se enseñan: un id que ya está en la campaña no se repite (manda el de la campaña)
const epIndividuales=()=>presetsIndividuales().filter(p=>!PRESETS.some(x=>x.id===p.id));
function epAbre(p){epSel=p.id;epInd=null;epDraft={id:p.id,n:p.n,rows:epFromPreset(p),eventos:Eventos.normLista(p.eventos)};}
function epRoute(slug){
  if(slug){
    const p=PRESETS.find(x=>x.id===slug);
    if(p){if(slug!==epSel||epEsInd()||!epDraft)epAbre(p);}
    else if(epIndividuales().some(x=>x.id===slug)){epSel=epInd=slug;epDraft=null;}   // individual: solo lectura, sin borrador
    else{epSel=null;epInd=null;if(epDraft&&epDraft.id)epDraft=null;}   // no existe (borrado, o de otra campaña): sin selección; un borrador nuevo sin guardar se conserva
  }
  else if(epSel&&!epDraft?.id&&!epEsInd()){/* borrador nuevo */}
  else{epSel=null;epInd=null;}
  if(!epDraft&&!epEsInd())epDraft={id:null,n:'',rows:[],eventos:[]};
  epRender();
}
function epRender(){
  if(PRESETS.some(p=>!p.id)){PRESETS.forEach(p=>{p.id=p.id||uid();});savePresets();}
  const niv=epNiveles().niveles,ind=epIndividuales();
  // el individual abierto ya no lo es (adoptado al retomarlo, o borrado): pasa a ser el de la campaña con ese id o se suelta
  if(epEsInd()&&!ind.some(x=>x.id===epInd)){const p=PRESETS.find(x=>x.id===epInd);if(p)epAbre(p);else{epSel=epInd=null;epDraft={id:null,n:'',rows:[],eventos:[]};}}
  const enInd=epEsInd();
  // «en curso · ronda N»: el encuentro tiene una partida sin terminar guardada (partida-encuentro.js)
  const fila=(p,deInd)=>{const rows=epFromPreset(p),ev=Encuentros.evaluar(niv,rows),n=rows.reduce((s,r)=>s+r.cant,0),rs=Partida.resumen(p.partida);
    return '<li><a href="#campana/encuentros/'+esc(p.id)+'"'+(p.id===epSel&&deInd===enInd?' aria-current="true"':'')+'><b>'+esc(p.n)+'</b><small>'+n+' '+esc(T('criaturas'))+' · '+ev.xp+' XP · '+esc(T(EPV[ev.veredicto]))+(rs?' · en curso · ronda '+rs.ronda:'')+'</small></a></li>';};
  const camp=PRESETS.length?PRESETS.map(p=>fila(p,false)).join(''):'<li><small>'+esc(T('Aún no hay encuentros. Crea uno o genéralo.'))+'</small></li>';
  // con individuales (solo desde otra campaña que «local»), dos grupos con su cabecera (sin enlace: no cuenta como fila para gcIr); si no, la lista de siempre
  $('#ep-list').innerHTML=ind.length?'<li class="eplist-grupo">De la campaña</li>'+camp+'<li class="eplist-grupo">Individuales</li>'+ind.map(p=>fila(p,true)).join(''):camp;
  epRenderDet();
}
/* detalle de un encuentro individual: solo lectura (nada de data-epf/epr/epg/eve), con «Cargar al combate» y, si tiene partida, «Retomar» */
function epRenderInd(){
  const p=epIndividuales().find(x=>x.id===epInd);
  if(!p){$('#ep-det').innerHTML='<div class="epbox"><p class="epbud">Ese encuentro individual ya no existe.</p></div>';return;}
  const N=epNiveles(),rows=epFromPreset(p),ev=Encuentros.evaluar(N.niveles,rows),rs=Partida.resumen(p.partida);
  $('#ep-det').innerHTML=
   '<div class="epbox" data-epind><h3 class="noi18n">'+esc(p.n)+'</h3><p class="epbud">Encuentro individual: es tuyo y vale en todas tus campañas.</p>'
   +(rs?'<p class="epbud" data-epcurso><b>En curso · ronda '+rs.ronda+' · '+epPlural(rs.criaturas)+'</b></p>':'')+'</div>'
  +'<div class="epbox"><h3>'+esc(T('Criaturas'))+'</h3>'
   +(rows.length?'<table class="eptab"><thead><tr><th>'+esc(T('Nombre'))+'</th><th>Bando</th><th>'+esc(T('Cant.'))+'</th><th>'+esc(T('PG'))+'</th><th>'+esc(T('CA'))+'</th><th>XP</th></tr></thead><tbody>'
     +rows.map(r=>'<tr><td>'+esc(r.name)+'</td><td>'+esc(r.fname||'')+'</td><td>'+r.cant+'</td><td>'+esc(r.hp??'')+'</td><td>'+esc(r.ac??'')+'</td><td>'+r.xp+'</td></tr>').join('')+'</tbody></table>'
    :'<p class="epbud">'+esc(T('Sin criaturas'))+'</p>')+'</div>'
  +'<div class="epbox"><div class="eprow"><span>'+esc(T('Total'))+': <b>'+ev.xp+' XP</b></span><span>'+ev.pct+'% '+esc(T('del moderado'))+'</span><span class="epv epv-'+ev.veredicto+'">'+esc(T(EPV[ev.veredicto]))+'</span></div>'
   +'<div class="epfoot"><button type="button" class="btn primary" data-act="cpencloadind" data-id="'+esc(p.id)+'">Cargar al combate</button>'
   +(rs?'<button type="button" class="btn" data-act="retomarid" data-id="'+esc(p.id)+'">Retomar</button>':'')+'</div></div>';
}
const EPV={trivial:'Trivial',bajo:'Bajo',moderado:'Moderado',alto:'Alto',mortal:'Mortal',sin_grupo:'Sin grupo',vacio:'Vacío'};
function epRenderDet(){
  if(epEsInd()){epRenderInd();return;}
  const d=epDraft;if(!d)return;
  const G=epGrupoCfg(),N=epNiveles(),tipos=[...new Set(allBest().map(m=>m.ty).filter(Boolean))].sort();
  // un encuentro guardado con un combate sin terminar (o temporal, creado al empezar el combate): aviso y «Retomar» / «Guardar como plantilla»
  const pp=d.id?PRESETS.find(x=>x.id===d.id):null,rs=pp&&Partida.resumen(pp.partida);
  const curso=pp&&(rs||pp.auto)?'<div class="epbox" data-epcurso>'+(rs?'<p class="eprow"><b>En curso · ronda '+rs.ronda+' · '+epPlural(rs.criaturas)+'</b></p>':'')
    +(pp.auto?'<p class="epbud">Encuentro temporal creado al empezar el combate: se borra al terminarlo.</p>':'')
    +'<div class="epfoot">'+(rs?'<button type="button" class="btn primary" data-act="retomarid" data-id="'+esc(pp.id)+'">Retomar</button>':'')
    +(pp.auto?'<button type="button" class="btn" data-act="epplantilla" data-id="'+esc(pp.id)+'">Guardar como plantilla</button>':'')+'</div></div>':'';
  $('#ep-det').innerHTML=curso+
   '<div class="epbox"><div class="eprow"><label style="flex:1 1 220px">'+esc(T('Nombre del encuentro'))+'<input data-epf="n" value="'+esc(d.n)+'" maxlength="80"></label></div></div>'
  +'<div class="epbox"><h3>'+esc(T('Grupo'))+'</h3><div class="eprow">'
   +(N.hayCampana?'<label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" data-epg="usar"'+(G.usar?' checked':'')+'> '+esc(T('Usar los jugadores de la campaña'))+'</label>':'')
   +(N.deCampana?'<span class="epbud"><span>'+N.niveles.length+' '+esc(T('jugadores'))+'</span></span>':'<label>'+esc(T('Jugadores'))+'<input type="number" min="1" max="20" data-epg="n" value="'+(+G.n||4)+'"></label><label>'+esc(T('Nivel'))+'<input type="number" min="1" max="20" data-epg="nivel" value="'+(+G.nivel||3)+'"></label>')
   +'</div><div class="epbud" id="ep-bud"></div></div>'
  +'<div class="epbox"><h3>'+esc(T('Criaturas'))+'</h3>'
   +(d.rows.length?'<table class="eptab"><thead><tr><th>'+esc(T('Nombre'))+'</th><th>'+esc(T('Cant.'))+'</th><th>'+esc(T('PG'))+'</th><th>'+esc(T('CA'))+'</th><th>XP</th><th>'+esc(T('Fijar'))+'</th><th></th></tr></thead><tbody>'
     +d.rows.map((r,i)=>'<tr><td><input class="epn" data-epr="name" data-i="'+i+'" value="'+esc(r.name)+'" maxlength="60"></td><td><input type="number" min="1" max="40" data-epr="cant" data-i="'+i+'" value="'+r.cant+'"></td>'
       +'<td><input type="number" min="1" data-epr="hp" data-i="'+i+'" value="'+r.hp+'"></td><td><input type="number" min="0" data-epr="ac" data-i="'+i+'" value="'+(r.ac??'')+'"></td><td><input type="number" min="0" data-epr="xp" data-i="'+i+'" value="'+r.xp+'"></td>'
       +'<td><input type="checkbox" data-epr="lock" data-i="'+i+'"'+(r.lock?' checked':'')+' aria-label="'+esc(T('Fijar'))+'"></td><td><button type="button" class="btn sm ghost" data-act="eprm" data-i="'+i+'" aria-label="'+esc(T('Quitar'))+'">×</button></td></tr>').join('')+'</tbody></table>'
    :'<p class="epbud">'+esc(T('Sin criaturas'))+'</p>')
   +'<div class="eprow"><input id="ep-q" type="search" placeholder="'+esc(T('Añadir criatura…'))+'" style="flex:1 1 220px" autocomplete="off"></div><div class="ephits" id="ep-hits"></div></div>'
  +'<div class="epbox"><h3>'+esc(T('Generador aleatorio'))+'</h3><div class="eprow">'
   +'<label>'+esc(T('Dificultad'))+'<select data-epgen="dif">'+['bajo','moderado','alto'].map(k=>'<option value="'+k+'"'+(epGen.dif===k?' selected':'')+'>'+esc(T(EPV[k]))+'</option>').join('')+'</select></label>'
   +'<label>'+esc(T('Máx. criaturas'))+'<input type="number" min="1" max="40" data-epgen="max" value="'+epGen.max+'"></label>'
   +'<label>'+esc(T('Variedad'))+'<input type="number" min="1" max="6" data-epgen="variedad" value="'+epGen.variedad+'"></label>'
   +'<label>'+esc(T('Tipo'))+'<select data-epgen="tipo"><option value="">'+esc(T('Cualquiera'))+'</option>'+tipos.map(x=>'<option'+(epGen.tipo===x?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>'
   +'<button type="button" class="btn" data-act="epgen">'+esc(d.rows.length?T('Volver a tirar'):T('Generar'))+'</button></div></div>'
  +epEventosHTML()
  +'<div class="epbox"><div class="eprow" id="ep-tot"></div>'
   +'<div class="epfoot"><button type="button" class="btn primary" data-act="eplaunch">'+esc(T('Lanzar en el combate'))+'</button>'
   +'<button type="button" class="btn" data-act="eplaunchsave">'+esc(T('Lanzar y guardar'))+'</button>'
   +'<button type="button" class="btn" data-act="epsave">'+esc(T('Guardar'))+'</button>'
   +(d.id?'<button type="button" class="btn danger" data-act="epdel" data-confirm>'+esc(T('Borrar encuentro'))+'</button>':'')+'</div></div>';
  epTotals();
}
function epEventosHTML(){
  const ev=epDraft.eventos||[],imgs=CP.filter(x=>x.img);
  const sel=(k,v,opts)=>'<select data-eve="'+k+'" data-i="$I">'+opts.map(([o,l])=>'<option value="'+o+'"'+(v===o?' selected':'')+'>'+esc(l)+'</option>').join('')+'</select>';
  return '<div class="epbox"><h3>'+esc(T('Eventos'))+'</h3>'
   +(ev.length?'':'<p class="epbud">'+esc(T('Algo puede ocurrir durante el combate: más enemigos, un derrumbe…'))+'</p>')
   +ev.map((x,i)=>{const c=x.cuando,I=String(i);
     return '<div class="epev"><div class="eprow"><label style="flex:1 1 200px">'+esc(T('Evento'))+'<input data-eve="n" data-i="'+i+'" value="'+esc(x.n)+'" maxlength="80"></label>'
      +'<label>'+esc(T('Cuándo'))+sel('tipo',c.tipo,[['ronda',T('Por ronda')],['tiempo',T('Por tiempo real')],['manual',T('Manual')]]).replace('$I',I)+'</label>'
      +(c.tipo==='ronda'?'<label>'+esc(T('Ronda'))+'<input type="number" min="1" max="99" data-eve="ronda" data-i="'+i+'" value="'+c.ronda+'"></label><label>'+esc(T('Repetir cada'))+'<input type="number" min="0" max="99" data-eve="cada" data-i="'+i+'" value="'+c.cada+'"></label>':'')
      +(c.tipo==='tiempo'?'<label>'+esc(T('Minutos'))+'<input type="number" min="1" max="1440" data-eve="min" data-i="'+i+'" value="'+Math.round(c.seg/60)+'"></label>':'')
      +'<button type="button" class="btn sm ghost" data-act="epevrm" data-i="'+i+'" aria-label="'+esc(T('Quitar'))+'">×</button></div>'
      +'<label class="eprow" style="flex-direction:column;align-items:stretch;font-size:12px;color:var(--muted)">'+esc(T('Aviso (opcional)'))+'<input data-eve="texto" data-i="'+i+'" value="'+esc(x.aviso.texto)+'" maxlength="400"></label>'
      +'<div class="eprow"><label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" data-eve="mesa" data-i="'+i+'"'+(x.aviso.mesa?' checked':'')+'> '+esc(T('Mostrar el aviso en la mesa'))+'</label>'
      +(c.tipo==='tiempo'?'<label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" data-eve="cuentaMesa" data-i="'+i+'"'+(x.cuentaMesa?' checked':'')+'> '+esc(T('Mostrar la cuenta atrás en la mesa'))+'</label>':'')+'</div>'
      +'<div class="eprow"><span class="epbud"><b>'+esc(T('Refuerzos'))+':</b></span>'+x.refuerzos.map((r,j)=>'<span class="epbud" style="display:inline-flex;gap:4px;align-items:center"><input type="number" min="1" max="40" data-evr="cant" data-i="'+i+'" data-j="'+j+'" value="'+r.cant+'" style="width:56px"> '+esc(r.name)+' <button type="button" class="btn sm ghost" data-act="epevrfx" data-i="'+i+'" data-j="'+j+'" aria-label="'+esc(T('Quitar'))+'">×</button></span>').join('')
      +'<input type="search" data-evq="'+i+'" placeholder="'+esc(T('Añadir refuerzo…'))+'" style="flex:1 1 160px" autocomplete="off"></div><div class="ephits" id="ep-evhits-'+i+'"></div>'
      +(imgs.length?'<label class="eprow" style="flex-direction:column;align-items:stretch;font-size:12px;color:var(--muted)">'+esc(T('Imagen para la mesa'))+'<select data-eve="imagen" data-i="'+i+'"><option value="">'+esc(T('Ninguna'))+'</option>'+imgs.map(n=>'<option value="'+esc(n.id)+'"'+(x.imagen===n.id?' selected':'')+'>'+esc(n.nombre)+'</option>').join('')+'</select></label>':'')
      +'<label class="eprow" style="flex-direction:column;align-items:stretch;font-size:12px;color:var(--muted)">'+esc(T('Nota privada'))+'<textarea data-eve="nota" data-i="'+i+'" maxlength="800">'+esc(x.nota)+'</textarea></label></div>';}).join('')
   +'<div><button type="button" class="btn sm" data-act="epevnew">+ '+esc(T('Nuevo evento'))+'</button></div></div>';
}
function epTotals(){
  const N=epNiveles(),pres=Encuentros.presupuesto(N.niveles),rows=epDraft.rows,ev=Encuentros.evaluar(N.niveles,rows);
  const b=$('#ep-bud');if(b)b.innerHTML=['bajo','moderado','alto'].map(k=>esc(T(EPV[k]))+': <b>'+pres[k]+' XP</b>').join(' · ');
  const t=$('#ep-tot');if(t)t.innerHTML='<span>'+esc(T('Total'))+': <b>'+ev.xp+' XP</b></span><span>'+ev.pct+'% '+esc(T('del moderado'))+'</span><span class="epv epv-'+ev.veredicto+'">'+esc(T(EPV[ev.veredicto]))+'</span>';
}
function epAddMon(m){const i=epDraft.rows.findIndex(r=>r.tpl===tkey(m)&&!r.lock&&r.hp===(Number(m.hp)||1));if(i>=0)epDraft.rows[i].cant++;else epDraft.rows.push(epRowFromMon(m));epHits=[];epRenderDet();}
function epGenerar(){
  const N=epNiveles(),pool=allBest().map(m=>({n:m.n,xp:epXp(m),ty:m.ty,_m:m})).filter(c=>c.xp>0),byN=new Map(pool.map(c=>[c.n,c._m]));
  const fijas=epDraft.rows.filter(r=>r.lock).map(r=>({n:r.name,xp:r.xp,ty:'',cant:r.cant}));
  const r=Encuentros.generar(pool,{grupo:N.niveles,dificultad:epGen.dif,max:epGen.max,variedad:epGen.variedad,tipos:epGen.tipo?[epGen.tipo]:[],bloqueadas:fijas});
  if(!r.criaturas.length){toast(T('Nada que generar con esos criterios'));return;}
  const nuevas=r.criaturas.filter(c=>!fijas.some(f=>f.n===c.n)).map(c=>epRowFromMon(byN.get(c.n),c.cant));
  epDraft.rows=[...epDraft.rows.filter(x=>x.lock),...nuevas];epRenderDet();
}
function epGuardar(silencioso){
  const d=epDraft;if(!d.rows.length){toast(T('Sin criaturas'));return null;}
  const name=(d.n||'').trim()||(T('Encuentro')+' '+(PRESETS.length+1)),items=epToItems(d.rows);
  let p=d.id&&PRESETS.find(x=>x.id===d.id);
  const eventos=Eventos.normLista(d.eventos);
  if(p){p.n=name;p.items=items;p.eventos=eventos;}else{p={id:uid(),n:name,items,eventos};PRESETS.push(p);}
  savePresets();d.id=p.id;d.n=name;epSel=p.id;
  if(!silencioso){toast(T('Encuentro guardado')+': '+name);location.hash='campana/encuentros/'+p.id;epRender();}
  return p;
}
/* Al lanzar un encuentro se elige qué jugadores entran (no siempre van todos); los demás se pueden añadir después. */
let lanzGuardar=false;
function epLanzar(guardar){
  const d=epDraft;if(!d.rows.length){toast(T('Sin criaturas'));return;}
  if(!pjCargado)pjLoad();
  const libres=PARTY.filter(p=>!todasCriaturas().some(c=>c.pcId===p.id));
  if(!libres.length){epLanzarYa(guardar,[]);return;}
  lanzGuardar=guardar;
  $('#lanz-list').innerHTML=libres.map(p=>'<label class="chk"><input type="checkbox" data-pid="'+esc(p.id)+'" checked> '+esc(p.n)+'</label>').join('');
  $('#lanzmodal').hidden=false;syncModalOpen();
}
function epLanzarYa(guardar,ids){
  const d=epDraft;if(guardar)epGuardar(true);
  xeAsegura('combate');   // si se está explorando un mapa, el encuentro va a uno de combate
  if(ids.length)commit(()=>{for(const id of ids){const p=PARTY.find(x=>x.id===id);if(p)addPC(p);}});
  loadEncounter({items:epToItems(d.rows),eventos:Eventos.normLista(d.eventos)});location.hash='combate';
}

const CPTABS=()=>[['resumen','Resumen','hourglass'],...Notas.TIPOS.slice(0,2),['jugadores','Jugadores','shield'],...Notas.TIPOS.slice(2,6),['encuentros','Encuentros','d20'],...Notas.TIPOS.slice(6),['evento','Eventos','star'],['opciones','Opciones','sliders']];
/* las pestañas de la campaña: cinco segmentos (Resumen, Jugar, Preparar, Grupo y Opciones, este solo del máster); el segmento elegido enseña solo sus pestañas */
const GC_ICO={Resumen:'compass',Jugar:'d20',Preparar:'pencil',Grupo:'people',Opciones:'gear'};   // los iconos de las lengüetas del libro
const CP_GRUPOS=[['Resumen',['resumen']],['Jugar',['sesion','diario','encuentros']],['Preparar',['npc','lugar','tienda','mision','puzzle','handout','nota','grupo','evento']],['Grupo',['jugadores']],['Opciones',['opciones']]];
/* El jugador solo ve Resumen, Jugar y Grupo. En Jugar: sesiones, su diario y, si el máster ha enseñado algo de ese tipo (PNJ, lugares, misiones…), la pestaña correspondiente. */
const cpGrupos=()=>esJug()?[['Resumen',['resumen']],['Jugar',['sesion','diario',...['npc','lugar','tienda','mision','puzzle','handout','grupo'].filter(k=>CP.some(x=>x.tipo===k))]],['Grupo',['jugadores']]]:CP_GRUPOS;
const cpMisPJ=()=>PJC.filter(f=>f&&f.origen==='campana'&&gdEsDueno(f));   // el diario solo llega a su dueño (o el grupo dice que el personaje es suyo)
function cpRenderTabs(sel,q){
  const all=CPTABS(),cnt=k=>(k==='jugadores'?(esJug()?GRP.filter(g=>g.tipo==='jugadores').reduce((s,g)=>s+g.miembros.filter(m=>m.k==='jugador').length,0):PARTY.length):k==='encuentros'?PRESETS.length:k==='diario'&&esJug()?cpMisPJ().reduce((s,f)=>s+diaGet(f.id).cap.length,0):CP.filter(x=>x.tipo===k).length)||'';
  const tab=([k,l,i])=>`<a href="#campana/${k}" role="tab" aria-selected="${k===sel&&!q}">${ic(i)} ${T(l)}<span class="pcsub">${cnt(k)}</span></a>`;
  const gs=cpGrupos().map(([g,ks])=>[g,ks.map(k=>all.find(t=>t[0]===k)).filter(t=>t&&!(esJug()&&JUG_NO.includes(t[0])))]).filter(([,ts])=>ts.length);
  const cur=gs.find(([,ts])=>ts.some(t=>t[0]===sel))||gs[0]||['',[]];
  const seg=gs.length>1?'<div class="cpseg" role="group" aria-label="'+esc(T('Grupos de la campaña'))+'">'+gs.map(([g,ts])=>`<a class="cpsg" href="#campana/${ts[0][0]}"${g===cur[0]?' aria-current="true"':''}>${T(g)}</a>`).join('')+'</div>':'';
  const tabs=cur[1].length>1?'<div class="cpt" role="tablist">'+cur[1].map(tab).join('')+'</div>':'';
  /* Libro de campaña (A1): dentro del libro (#view-campana) los grupos son cintas (role=tab, con tabindex móvil y el mismo enlace) y las
     pestañas del grupo, apartados de la página izquierda; mismas clases (.cpseg, .cpsg, .cpt) y rutas. Fuera del libro, lo de siempre */
  const on=Math.max(0,cur[1].findIndex(t=>t[0]===sel&&!q));
  const gcSeg=gs.length>1?'<div class="cpseg gc-cintas lgus" role="tablist" aria-label="Secciones del libro de campaña">'+gs.map(([g,ts])=>`<a class="cpsg gc-cinta lgu" data-gccinta="${esc(g.toLowerCase())}" href="#campana/${ts[0][0]}" role="tab" aria-selected="${g===cur[0]}" tabindex="${g===cur[0]?0:-1}"><span class="gc-tela">${lgIco(GC_ICO[g])}<span>${T(g)}</span>${g==='Opciones'?(Notas.activa(CP)?'<span class="gc-encurso" data-gcencurso><span class="sr-only">, sesión en curso</span></span>':'<span class="gc-encurso" data-gcencurso hidden></span>'):''}</span></a>`).join('')+'</div>':'';
  const gcTabs=cur[1].length>1?'<div class="cpt gc-apartados" role="tablist" aria-label="'+esc('Apartados de '+T(cur[0]))+'">'+cur[1].map((t,j)=>tab(t).replace('<a ',`<a tabindex="${j===on?0:-1}" `)).join('')+'</div>':'';
  /* A7: cabecera de la página izquierda, como la del prototipo: nombre de la campaña en versalitas y el título del apartado (en Grupo el
     título ya es el «Jugadores» de su cabecera de siempre) */
  const tl=(all.find(t=>t[0]===sel)||[])[1]||cur[0],rot='<p class="gc-rotulo"><span class="noi18n">'+esc(nombreCampVisible()||'Libro de campaña')+'</span>'+(tl!==T(cur[0])&&cur[0]?' · '+esc(T(cur[0])):'')+'</p>';   // el grupo (la pestaña del libro) delante del título del apartado
  /* La Crónica (tanda 5): el jugador, en Jugar, tiene a mano su libro (fuera de las pestañas: no es un apartado). El máster ya la tiene en la
     estantería como vista previa */
  const crAcc=esJug()&&cur[0]==='Jugar'?'<p class="cp-cracceso"><a class="btn" href="#cronica" data-cpcronica>'+ic('scroll')+' Abrir la Crónica</a></p>':'';
  /* Consultar mapa (#mapa): en Lugares y, para el jugador, también en Jugar */
  const mpAcc=sel==='lugar'||(esJug()&&cur[0]==='Jugar'&&CP.some(i=>i.tipo==='lugar'&&i.mapa&&Notas.lugarConocido(i)))?'<p class="cp-cracceso"><a class="btn" href="#mapa">'+ic('map')+' Consultar mapa</a></p>':'';
  /* one-shot terminado o campaña cerrada: el jugador solo lee (ver campSoloLectura); se lo dice la propia campaña */
  const solo=campSoloLectura()?'<p class="cp-sololect" role="status" data-cpsolo>'+ic('warn')+' '+esc(T(Store.campaigns.tipo()==='oneshot'?'Este one-shot ha terminado: puedes leerlo todo, pero ya no se guarda nada nuevo.':'Esta campaña está cerrada: puedes leerla, pero ya no se guarda nada nuevo.'))+'</p>':'';
  document.querySelectorAll('[data-cptabs]').forEach(n=>{if(n.closest('.libro-clon'))return;n.innerHTML=(n.closest('.gc-libro')?gcSeg+rot+(n.closest('#view-jugadores')?'':'<h2 class="gc-titulo">'+esc(T(tl))+'</h2>')+gcTabs:seg+tabs)+solo+crAcc+mpAcc;});
  try{gcResumen(sel);}catch{}
  {const c=nombreCampVisible();document.querySelectorAll('[data-gclomo]').forEach(n=>{n.textContent=c?c+' · Libro de campaña':'Libro de campaña';});}
}
/* El diario personal del jugador (el de su personaje) es la pestaña Diario de Jugar: sus personajes con «Abrir diario» (el libro, #diario/<id>). */
function cpRenderDiarioJug(){
  const ls=cpMisPJ();
  $('#cp-det').innerHTML=ls.length?'<div class="pjbox"><h3>'+esc(T('Diario'))+'</h3><p class="pcsub">Tu diario es un libro aparte: ábrelo para escribir, marcar entradas y leer los resúmenes del máster.</p><ul class="pjlist">'
    +ls.map(f=>{const n=diaGet(f.id).cap.length;return '<li class="pjit pjdiaobj"><span class="pjitn noi18n">📖 '+esc(gdNombreLibro(f))+'</span><span class="pjitc"><span class="pcsub">'+n+' '+(n===1?'entrada':'entradas')+'</span><a class="btn primary" href="#diario/'+encodeURIComponent(f.id)+'">Abrir diario</a></span></li>';}).join('')+'</ul></div>':'<div class="empty">'+esc(T('Tu diario aún no ha llegado. Aparece cuando tu personaje está en la campaña; búscalo como objeto en su inventario.'))+' <a href="#personajes">'+esc(T('Ir a Personajes'))+'</a></div>';
}
function cpRefrescaDet(){if(esJug()&&route().tab==='diario')cpRenderDiarioJug();else cpRenderDet();}
function renderCampana(){
  if(!pjCargado)pjLoad();
  const r=route(),jug=esJug();
  if(cpBorr&&r.slug!==cpBorr.it.id)_set_cpBorr(null);   // D6: salir del borrador sin cambios lo descarta
  if(!cpLoaded){cpLoad();cpLoaded=true;}
  if(r.tab==='grupo'&&!jug)grpSync();   // la nota de cada grupo se crea aquí si aún no la tenía
  {const nb=document.querySelector('#view-campana [data-act="cpnew"]');if(nb)nb.hidden=jug||r.tab==='grupo';   // el jugador no crea sesiones ni notas del máster; los grupos se crean en su pestaña (Grupo)
   const g=document.querySelector('#view-campana .cpgrid');if(g)g.classList.toggle('solodet',jug&&r.tab==='diario');
   const cb=document.querySelector('#view-campana .cpbar');if(cb)cb.hidden=r.tab==='opciones'||r.tab==='resumen';   // en Opciones y en Resumen no hay búsqueda ni «+ Nuevo»
   const qi=$('#cp-q');if(qi&&cpQ&&qi.hidden)gcBusca(true,false);}   // con una búsqueda escrita, el campo sigue abierto
  if(r.tab==='jugadores'){cpRenderTabs('jugadores',false);return;}
  if(r.tab==='encuentros'){epRoute(r.slug);cpRenderTabs('encuentros',false);return;}
  if(r.tab==='opciones'&&!jug){_set_cpTipo('opciones');_set_cpSel(null);try{Store.set('cp-last','opciones');}catch{}cpRenderTabs('opciones',false);gcOpcRender();return;}
  if(r.tab==='resumen'){_set_cpTipo('resumen');_set_cpSel(null);try{Store.set('cp-last','resumen');}catch{}cpRenderTabs('resumen',false);gcResRender();return;}   // A8: Resumen, también para el jugador (con lo que le llega)
  const ok=Notas.TIPOS.some(t=>t[0]===r.tab)||(r.tab==='evento'&&!jug);   // Eventos (La Crónica): apartado de Preparar, solo del máster
  if(!ok){let k='sesion';try{k=Store.get('cp-last')||k;}catch{}location.replace('#campana/'+(Notas.TIPOS.some(t=>t[0]===k)||k==='resumen'||((k==='opciones'||k==='evento')&&!jug)?k:'sesion'));return;}   // un jugador que entre por #campana/opciones cae en Sesiones
  if(jug&&r.tab==='diario'){_set_cpTipo('diario');_set_cpSel(null);cpRenderTabs('diario',false);cpRenderDiarioJug();return;}
  _set_cpTipo(r.tab);try{Store.set('cp-last',cpTipo);}catch{}
  _set_cpSel(r.slug&&cpGet(r.slug)&&cpGet(r.slug).tipo===cpTipo?r.slug:null);
  if(cpSel!==cpLastSel){_set_cpLastSel(cpSel);const it=cpSel&&cpGet(cpSel);_set_cpEdit(!!it&&!it.texto);}
  cpRenderTabs(cpTipo,cpQ);
  cpRenderList();cpRenderDet();
}
let cpLoaded=false;
/* A7: filas como las del prototipo: título, debajo la fecha real (sesiones) o lo de siempre (cpMeta), y a la derecha las marcas (acompaña,
   visibilidad) y el chip de estado de la sesión. En una búsqueda, el subtítulo dice además de qué tipo es */
const gcSubFila=i=>cpQ?T(Notas.SING[i.tipo])+(cpMeta(i)?' · '+cpMeta(i):''):i.tipo==='sesion'?[gcFechaCorta(i.campos.fecha)||T('Sin fecha'),Notas.horaTxt(i.campos)].filter(Boolean).join(' · '):cpMeta(i);
const gcEstFila=(i,ctx)=>{
  if(i.tipo==='evento'){const s=cpEvEstado(i,ctx);return '<span class="gc-est" data-gcest="ev-'+s.k+'" title="'+esc(s.txt)+'">'+(s.k==='oculto'||s.k==='incompleto'?ic('warn')+' ':'')+esc(s.l)+'</span>';}   // La Crónica: privado, publicado, anunciado o aviso
  const e=i.tipo==='sesion'?String(i.campos.estado||''):'';return e?'<span class="gc-est" data-gcest="'+esc(e.replace(' ','-'))+'">'+esc(T(cpCap(e)))+'</span>':'';};
function cpRenderList(){
  const base=cpQ?Notas.buscar(CP,cpQ):CP.filter(i=>i.tipo===cpTipo);
  const rows=cpSorted(base),ctx=rows.some(i=>i.tipo==='evento')?scPubCtx(CP):null;   // ctx: el límite de lo jugado, una vez para todos los eventos
  $('#cp-items').innerHTML=rows.length?rows.map(i=>`<li><a class="cpit${i.id===cpSel?' on':''}${i.tipo==='handout'?' ho':''}" href="${esc(Notas.href(i))}" data-gctipo="${esc(i.tipo)}"${i.tipo==='sesion'?` data-gcest="${esc(String(i.campos.estado||'').replace(' ','-'))}"`:i.tipo==='evento'?` data-gcest="ev-${cpEvEstado(i,ctx).k}"`:''}>${i.tipo==='handout'&&i.img?`<img class="cpthumb" src="${i.img}" alt="" loading="lazy">`:''}<span class="nm">${esc(cpName(i))}</span><small>${esc(gcSubFila(i))}</small><span class="gc-marcas">${i.tipo==='npc'&&i.campos.acompana?`<span class="cpacb" title="${esc(T('Acompaña ahora al grupo'))}">${esc(T('Acompaña'))}</span>`:''}${i.visibilidad!=='dm'?`<span class="pub" title="${esc(i.visibilidad==='enlace'?T('Lo verá cualquiera con el enlace'):T('Lo verán los jugadores'))}">${ic(i.visibilidad==='enlace'?'chain':'eye')}</span>`:i.tipo!=='evento'&&scPub(i)?`<span class="pub parcial" title="${esc(T('Los jugadores ven solo una parte'))}">${ic('eye')}</span>`:''}${gcEstFila(i,ctx)}</span></a></li>`).join(''):(cpQ?`<li class="empty">${T('Nada coincide con la búsqueda.')}</li>`:'');
  gcPagina();   // Libro de campaña (A1): la lista, de 6 en 6
  if(cpTipo!=='opciones')gcResumen(cpTipo);   // A7: la línea de resumen de la cabecera
  {const ib=document.querySelector('#view-campana .cpbar [data-act="sesstart"]');if(ib)ib.hidden=esJug()||cpTipo!=='sesion'||!!Notas.activa(CP);}   // «Iniciar sesión» (antes en la franja): solo el máster, en Sesiones y sin otra en curso
  if(cpTipo==='opciones')gcOpcRender();
  if(cpTipo==='resumen')gcResRender();
}
/* Cinta «Opciones» del libro (A6, solo el máster): lo que antes estaba en la franja de sesión (#sesbar), que ya no se pinta dentro del libro.
   Página izquierda: el índice de apartados (Sesión · Descansos · Reloj) como filas de la lista; derecha: el apartado elegido
   (#campana/opciones/<apartado>). Solo presentación: los botones llevan los mismos data-act que la franja y el reloj (sesstart, sesjuego,
   sesend, relcorto, rellargo, relabrir), así que hacen lo mismo (sesActuar, relActuar → descAbre). */
const GC_OPC=[['sesion','Sesión'],['descansos','Descansos'],['reloj','Reloj'],['estado','Estado'],['archivo','Importar y exportar'],['borrar','Borrar']];   // Estado: cerrar o reabrir la campaña o el one-shot. Borrar: al final y aparte (acción destructiva)
function gcOpcRender(){
  const det=$('#cp-det'),ul=$('#cp-items');if(!det||!ul||esJug())return;
  const C=Store.campaigns,opc=GC_OPC.filter(x=>x[0]!=='borrar'||!(C.active()===C.BASE&&C.sinNombre()));   // «Sin campaña» no es una campaña: no hay nada que borrar
  const r=route(),k=opc.some(x=>x[0]===r.slug)?r.slug:'sesion',a=Notas.activa(CP),rl=relLoad();
  const ae=document.activeElement,foco=ae&&(det.contains(ae)||ul.contains(ae))?(ae.dataset.act?'[data-act="'+ae.dataset.act+'"]':ae.getAttribute('href')?'a[href="'+ae.getAttribute('href')+'"]':''):'';
  const desc=rl?T(Harptos.puedeLargo(rl)?'Descanso largo disponible':'Próximo descanso largo en')+(Harptos.puedeLargo(rl)?'':' '+Harptos.desc(Harptos.proximoLargo(rl)-rl.min)):T('Reloj de campaña sin configurar');
  const one=Store.campaigns.tipo()==='oneshot',cerr=Store.campaigns.cerrada();
  const pausa=!!a&&Notas.enPausa(a);
  const meta={sesion:a?T(pausa?'En pausa':'En curso')+' · '+cpName(a):T('Sin sesión activa'),descansos:desc,reloj:rl?Harptos.texto(Harptos.fecha(Math.floor(rl.min/1440)))+' · '+Harptos.hora(rl.min):T('Sin configurar'),
    estado:T(one?'One-shot':'Campaña')+' · '+T(cerr?(one?'terminado':'cerrada'):(one?'abierto':'abierta')),archivo:T('La campaña en un archivo .json'),borrar:T('Los personajes se conservan')};
  ul.innerHTML=opc.map(([q,l])=>`<li${q==='borrar'?' class="gc-opc-peligro"':''}><a class="cpit${q===k?' on':''}" href="#campana/opciones/${q}" data-gctipo="opciones"${q==='sesion'&&a?` data-gcest="${pausa?'en-pausa':'en-curso'}"`:''}><span class="nm">${esc(T(l))}</span><small class="noi18n">${esc(meta[q])}</small></a></li>`).join('');
  gcPagina();
  let h='<div class="cpopc"><h2 class="cpopct">'+esc(T(k==='borrar'?(one?'Borrar one-shot':'Borrar campaña'):(GC_OPC.find(x=>x[0]===k)||GC_OPC[0])[1]))+'</h2>';
  if(k==='sesion'){
    if(a){const ini=+a.campos.inicio?new Date(+a.campos.inicio).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'';
      h+='<p class="cpopcest noi18n"><span class="cpopcpunto'+(pausa?' pausa':' on')+'" aria-hidden="true"></span><span><b>'+esc(T(pausa?'Sesión en pausa':'Sesión en curso'))+':</b> <a href="'+esc(Notas.href(a))+'">'+esc(cpName(a))+'</a>'+(ini?' · '+esc(T('desde las'))+' '+ini:'')+'</span></p>'
        +(ini?'<p class="pcsub noi18n">'+esc(T(pausa?'Lleva jugado':'Lleva'))+' <span data-gcopcdur>'+esc(sesDur(Notas.minutosDe(a,sesAhora())))+'</span></p>':'')
        +(pausa?'<p class="pcsub">'+esc(T('La sesión está en pausa: su tiempo no cuenta y los descansos de la sesión esperan. Los jugadores ven «Sesión en pausa».'))+'</p>':'')
        +'<div class="cpopcbot"><button type="button" class="btn'+(pausa?' primary':'')+'" data-act="'+(pausa?'sesreanuda':'sespausa')+'">'+esc(T(pausa?'Reanudar':'Pausar'))+'</button><button type="button" class="btn" data-act="sesjuego" data-id="'+esc(a.id)+'">'+esc(T('Sesión en juego'))+'</button><button type="button" class="btn primary" data-act="sesend">'+esc(T('Finalizar sesión'))+'</button></div>';}
    else h+='<p class="cpopcest"><span class="cpopcpunto" aria-hidden="true"></span><span>'+esc(T('Sin sesión activa'))+'</span></p>'
        +'<p class="pcsub">'+esc(T('Elige la sesión que toca o crea una nueva. Mientras esté en curso, el plan y los encuentros se usan desde ella.'))+'</p>'
        +'<div class="cpopcbot"><button type="button" class="btn primary" data-act="sesstart">'+esc(T('Iniciar sesión'))+'</button></div>';
  }else if(k==='descansos'){
    h+='<p class="cpopcest noi18n"><span class="cpopcpunto'+(rl&&Harptos.puedeLargo(rl)?' on':'')+'" aria-hidden="true"></span><span>'+esc(desc)+'</span></p>'
      +'<p class="pcsub">'+esc(T(rl?'Cada descanso suma su tiempo al reloj y enseña qué hace y qué recupera cada personaje.':'Sin reloj, el descanso enseña qué hace y qué recupera cada personaje, pero el tiempo no se mueve.'))+'</p>'
      +'<div class="cpopcbot"><button type="button" class="btn" data-act="relcorto" title="'+esc(T('Suma 1 hora y enseña qué hace y qué recupera cada personaje'))+'">'+esc(T('Descanso corto'))+'</button><button type="button" class="btn" data-act="rellargo" title="'+esc(T('Suma 8 horas y enseña qué hace y qué recupera cada personaje'))+'">'+esc(T('Descanso largo'))+'</button></div>';
  }else if(k==='estado'){
    /* cerrar o reabrir (solo el máster: esta cinta no la ve el jugador). Lo hace campCerrar con la RPC cerrar_campana */
    h+='<p class="cpopcest"><span class="cpopcpunto'+(cerr?'':' on')+'" aria-hidden="true"></span><span><b>'+esc(T(one?'One-shot':'Campaña'))+'</b> · '+esc(T(cerr?(one?'Terminado':'Cerrada'):(one?'Abierto':'Abierta')))+'</span></p>'
      +'<p class="pcsub">'+esc(T(cerr?'Los jugadores solo pueden leerla: no escriben en su diario ni en sus fichas, y nadie nuevo puede unirse. Tú sigues pudiendo escribir (por ejemplo, el resumen final).':(one?'Un one-shot es una campaña de una sola sesión. Al terminarla, ciérralo: los jugadores podrán leerlo todo, pero no escribir en su diario ni en sus fichas, y nadie nuevo podrá unirse. Se puede reabrir.':'Al cerrarla, los jugadores podrán leerla, pero no escribir en su diario ni en sus fichas, y nadie nuevo podrá unirse. Se puede reabrir.')))+'</p>'
      +'<div class="cpopcbot">'+(cerr?'<button type="button" class="btn primary" data-act="campreabrir">'+esc(T('Reabrir'))+'</button>':'<button type="button" class="btn" data-act="campcerrar">'+esc(T(one?'Cerrar one-shot':'Cerrar campaña'))+'</button>')+'</div>';
  }else if(k==='archivo'){h+=cioOpcHTML();
  }else if(k==='borrar'){
    /* solo el máster (esta cinta no la ve el jugador): abre el diálogo de siempre (#delmodal, data-act campdel), que enseña qué se pierde y pide el nombre */
    h+='<div class="cpopcpeligro"><p class="pcsub">'+esc(T(one?'Borra el one-shot con sus sesiones, encuentros, grupo, notas y combate.':'Borra la campaña con sus sesiones, encuentros, grupo, notas y combate.'))+'</p>'
      +'<p class="pcsub"><b>'+esc(T('Los personajes no se borran:'))+'</b> '+esc(T('pasan a «Mis personajes», sin campaña, con su ficha, su progreso y su diario.'))+'</p>'
      +'<p class="pcsub">'+esc(T('Antes de borrar verás qué se pierde y tendrás que escribir el nombre. No se puede deshacer.'))+'</p>'
      +'<div class="cpopcbot"><button type="button" class="btn danger" data-act="campdel" data-id="'+esc(C.active())+'">'+esc(T(one?'Borrar one-shot…':'Borrar campaña…'))+'</button></div></div>';
  }else{
    if(rl){const f=Harptos.fecha(Math.floor(rl.min/1440));
      h+='<p class="cpopcest noi18n">'+gcAnillo(rl.min)+'<span><b>'+esc(Harptos.texto(f))+'</b> · '+esc(Harptos.hora(rl.min))+' · '+esc(T(f.estacion.charAt(0).toUpperCase()+f.estacion.slice(1)))+(rl.clima?' · '+esc(rl.clima):'')+'</span></p>'
        +'<p class="pcsub noi18n">'+esc(T(Harptos.nombreCalendario()))+(Harptos.semana().length?' · '+esc(T('semana de'))+' '+Harptos.semana().length+' '+esc(T('días')):'')+'</p>'
        +'<p class="pcsub">'+esc(T('Suma o resta días u horas, sortea el clima, cambia el calendario o la fecha de inicio.'))+'</p>';}
    else h+='<p class="cpopcest"><span class="cpopcpunto" aria-hidden="true"></span><span>'+esc(T('Reloj de campaña sin configurar'))+'</span></p>';
    h+='<div class="cpopcbot"><button type="button" class="btn'+(rl?'':' primary')+'" data-act="relabrir">'+esc(T(rl?'Reloj…':'Configurar reloj'))+'</button></div>';
  }
  det.innerHTML=h+'</div>';
  if(foco){let n=null;try{n=document.querySelector('#view-campana '+foco);}catch{}if(n)try{n.focus({preventScroll:true});}catch{}}
}
/* lo que cambia solo con el paso del tiempo o al iniciar o acabar la sesión: el punto «en curso» de la cinta y los minutos que lleva */
function gcOpcVivo(a){
  const p=!!a&&Notas.enPausa(a),txt=a?(p?', sesión en pausa':', sesión en curso'):'';
  document.querySelectorAll('[data-gcencurso]').forEach(n=>{const h=a?'<span class="sr-only">'+txt+'</span>':'';if(n.hidden===!a&&n.dataset.gcpausa===(p?'1':'')&&n.innerHTML===h)return;n.hidden=!a;if(p)n.dataset.gcpausa='1';else delete n.dataset.gcpausa;n.innerHTML=h;});   // el texto oculto, solo con sesión abierta (así el nombre de la cinta es «Opciones» a secas); en pausa, el punto cambia de color
  const d=document.querySelector('#cp-det [data-gcopcdur]');if(d&&a){const t=sesDur(Notas.minutosDe(a,sesAhora()));if(d.textContent!==t)d.textContent=t;}
}
/* Cinta «Resumen» del libro (A8, la primera; máster y jugador): solo lectura de lo que ya hay. Página izquierda: el índice (Fecha y hora ·
   Sesiones · Campaña · Preparación, esta solo del máster) con la cifra principal de cada apartado; derecha: el apartado elegido
   (#campana/resumen/<apartado>) en tarjetas. Datos: el reloj (relLoad, Harptos), las sesiones (Notas.estadisticas), las notas de la campaña
   (CP) y los encuentros (PRESETS). El jugador solo cuenta lo que le ha llegado publicado (visibilidad distinta de «dm»): nunca lo oculto */
const GC_RES=[['fecha','Fecha y hora'],['sesiones','Sesiones'],['campana','Campaña'],['preparacion','Preparación']];
const GC_RES_PREP=[['npc',['PNJ','PNJ']],['lugar',['lugar','lugares']],['mision',['misión','misiones']],['puzzle',['puzzle o juego','puzzles y juegos']],['encuentros',['encuentro','encuentros']],['nota',['nota','notas']]];
function gcResRender(){
  const det=$('#cp-det'),ul=$('#cp-items');if(!det||!ul)return;
  const jug=esJug(),secs=GC_RES.filter(x=>!jug||x[0]!=='preparacion'),r=route(),k=secs.some(x=>x[0]===r.slug)?r.slug:'fecha';
  const ae=document.activeElement,foco=ae&&ul.contains(ae)&&ae.getAttribute('href')?'a[href="'+ae.getAttribute('href')+'"]':'';
  const rl=relLoad(),f=rl&&Harptos.fecha(Math.floor(rl.min/1440)),cap=s=>T(s.charAt(0).toUpperCase()+s.slice(1));
  const L=jug?CP.filter(i=>i.visibilidad&&i.visibilidad!=='dm'):CP,st=Notas.estadisticas(L),hoy=cpToday();
  const prox=L.filter(i=>i.tipo==='sesion'&&i.campos.estado==='planeada'&&(i.campos.fecha||'')>=hoy).sort((a,b)=>(a.campos.fecha||'').localeCompare(b.campos.fecha||''))[0];
  const dias=rl?Math.floor(rl.min/1440)-Math.floor(rl.inicio/1440):0,n=(x,[a,b])=>x+' '+T(x===1?a:b);
  const tj=(t,v,d,c)=>'<li class="cpresc'+(c?' '+c:'')+'"><span class="cpresl">'+esc(T(t))+'</span><b class="cpresn'+(typeof v==='number'||String(v).length<=8?'':' cpresx')+'">'+esc(String(v))+'</b>'+(d?'<span class="cpresd">'+esc(d)+'</span>':'')+'</li>';
  const sinReloj='<p class="cpopcest"><span class="cpopcpunto" aria-hidden="true"></span><span>'+esc(T('Reloj de campaña sin configurar'))+'</span></p>'+(jug?'':'<p><a href="#campana/opciones/reloj">'+esc(T('Configurarlo en Opciones › Reloj'))+'</a></p>');
  const meta={fecha:rl?Harptos.texto(f)+' · '+Harptos.hora(rl.min):T('Sin configurar'),
    sesiones:n(st.jugadas,['jugada','jugadas'])+' · '+n(st.planeadas,['planeada','planeadas']),
    campana:rl?n(dias,['día','días'])+' '+T('de campaña'):T('Sin reloj'),preparacion:''};
  if(!jug){const P=CP.filter(i=>GC_RES_PREP.some(x=>x[0]===i.tipo));meta.preparacion=n(P.length,['entrada','entradas'])+' · '+n(P.filter(i=>i.visibilidad&&i.visibilidad!=='dm').length,['visible','visibles'])+' · '+n(PRESETS.length,['encuentro','encuentros']);}
  ul.innerHTML=secs.map(([q,l])=>`<li><a class="cpit${q===k?' on':''}" href="#campana/resumen/${q}" data-gctipo="resumen"><span class="nm">${esc(T(l))}</span><small class="noi18n">${esc(meta[q])}</small></a></li>`).join('');
  gcPagina();
  let h='<div class="cpopc" data-gcres="'+k+'"><h2 class="cpopct">'+esc(T((secs.find(x=>x[0]===k)||secs[0])[1]))+'</h2>';
  if(k==='fecha'){
    if(rl){const ok=Harptos.puedeLargo(rl);
      h+='<p class="cpopcest noi18n">'+gcAnillo(rl.min)+'<span><b>'+esc(Harptos.texto(f))+'</b> · '+esc(Harptos.hora(rl.min))+' · '+esc(cap(f.estacion))+'</span></p>'
        +'<ul class="cpres noi18n">'+tj('Hora',Harptos.hora(rl.min))+tj('Estación',cap(f.estacion))+(rl.clima?tj('Clima',rl.clima):'')
        +tj('Descanso largo',ok?T('Disponible'):Harptos.desc(Harptos.proximoLargo(rl)-rl.min),ok?'':T('hasta el próximo'))+'</ul>';}
    else h+=sinReloj;
  }else if(k==='sesiones'){
    h+='<ul class="cpres noi18n">'+tj('Jugadas',st.jugadas)+tj('Planeadas',st.planeadas)
      +(st.conTiempo?tj('Tiempo total',sesDur(st.minutos),n(st.conTiempo,['sesión con tiempo','sesiones con tiempo']))+tj('Media',sesDur(st.media))+tj('La más larga',sesDur(st.maxima)):'')
      +tj('Próxima sesión',prox?cpName(prox):T('Sin planear'),prox?[gcFechaCorta(prox.campos.fecha)||T('Sin fecha'),Notas.horaTxt(prox.campos)].filter(Boolean).join(' · '):'','ancha')+'</ul>'
      +(st.conTiempo||jug?'':'<p class="pcsub">'+esc(T('El tiempo de juego solo cuenta en las sesiones iniciadas y finalizadas con los botones.'))+'</p>');
  }else if(k==='campana'){
    if(rl){const fi=Harptos.fecha(Math.floor(rl.inicio/1440));
      h+='<ul class="cpres noi18n">'+tj('Días de campaña',dias,T('desde el')+' '+Harptos.texto(fi))+tj('Mes',f.nombre)+tj('Estación',cap(f.estacion))+'</ul>';}
    else h+=sinReloj;
  }else{
    h+='<ul class="cpres noi18n">'+GC_RES_PREP.map(([t,c])=>{
      if(t==='encuentros')return tj(cap(c[1]),PRESETS.length,T('solo del máster'));
      const ls=CP.filter(i=>i.tipo===t),v=ls.filter(i=>i.visibilidad&&i.visibilidad!=='dm').length;
      const ab=t==='mision'?ls.filter(i=>['pendiente','activa'].includes(i.campos.estado||'pendiente')).length:-1;
      return tj(t==='npc'?'PNJ':cap(c[1]),ls.length,(ab>=0?n(ab,['abierta','abiertas'])+' · ':'')+n(v,['visible','visibles'])+' '+T('para los jugadores'));
    }).join('')+'</ul>';
  }
  det.innerHTML=h+'</div>';
  if(foco){let x=null;try{x=ul.querySelector(foco);}catch{}if(x)try{x.focus({preventScroll:true});}catch{}}
}
/* Libro de campaña (fase 4a, tanda A1): solo presentación sobre la vista de siempre. Nada de esto cambia datos, rutas ni permisos.
   - Paginado (gcPagina): la lista de la página izquierda va de 6 en 6 con «‹ página X de N ›». Las filas que no tocan llevan hidden (siguen en
     el DOM); al cambiar de pestaña, de búsqueda o de entrada abierta, vuelve a la página de la fila abierta (o a la primera).
   - Pasar página (gcIr): las cintas, los apartados y las filas de la lista siguen siendo enlaces; al pulsarlos se cambia location.hash como
     siempre, pero dentro de una View Transition (tipos forward/backward, «interior» en la lista y «gc-pasa» para el CSS) que gira la página
     derecha. Sin View Transitions, sin efectos (grMovOn) o con menos movimiento, el cambio es inmediato. El foco vuelve al mismo enlace.
     Desde la tanda A2, Grupo (#view-jugadores) y Encuentros (#view-encuentros) llevan la misma carcasa de libro en su propia vista: la página
     gira también al pasar de una a otra (la transición captura la página derecha visible antes y después). La lista de encuentros (#ep-list)
     cuenta como filas de lista.
   - Teclado de las cintas y los apartados (role=tablist): flechas, Inicio y Fin; en captura, para que las flechas no lleguen al atajo del combate. */
const GC_POR_PAG=6,GC_VT=VT_TIPOS;
let gcPag={k:null,p:0,sel:null};
function gcPagina(){
  const pie=document.querySelector('#view-campana [data-gcpie]'),ul=$('#cp-items');if(!pie||!ul)return;
  const ls=[...ul.children].filter(li=>!li.classList.contains('empty')),n=Math.max(1,Math.ceil(ls.length/GC_POR_PAG)),k=cpTipo+'|'+(cpQ||'');
  if(gcPag.k!==k||gcPag.sel!==cpSel){const i=ls.findIndex(li=>li.querySelector('.cpit.on'));gcPag.p=i>=0?Math.floor(i/GC_POR_PAG):gcPag.k===k?gcPag.p:0;gcPag.k=k;gcPag.sel=cpSel;}
  const p=gcPag.p=Math.min(Math.max(0,gcPag.p),n-1);
  ls.forEach((li,i)=>{li.hidden=n>1&&Math.floor(i/GC_POR_PAG)!==p;});
  if(n<=1){pie.hidden=true;pie.textContent='';return;}
  if(!pie.firstChild)pie.innerHTML='<nav class="gc-pager" aria-label="Páginas de la lista"><button type="button" class="btn gc-pag-b" data-gcpag="-1" aria-label="Página anterior">‹</button>'
    +'<p class="gc-pager-t" aria-live="polite"></p><button type="button" class="btn gc-pag-b" data-gcpag="1" aria-label="Página siguiente">›</button></nav>';
  pie.hidden=false;
  const t=pie.querySelector('.gc-pager-t'),txt='página '+(p+1)+' de '+n;if(t.textContent!==txt)t.textContent=txt;
  const [a,b]=pie.querySelectorAll('.gc-pag-b');a.setAttribute('aria-disabled',String(p===0));b.setAttribute('aria-disabled',String(p===n-1));
}
/* A7: la búsqueda de la campaña (#cp-q, la de siempre: global y con el mismo comportamiento) queda plegada tras la lupa de la cabecera para
   que la página izquierda respire como en el prototipo. Abrirla enfoca el campo; cerrarla (lupa o Escape) borra lo buscado y vuelve a la lista */
function gcBusca(abre,foco=true){
  const q=$('#cp-q'),b=document.querySelector('#view-campana [data-gcbusca]');if(!q)return;
  q.hidden=!abre;if(b)b.setAttribute('aria-expanded',String(abre));
  if(abre){if(foco)try{q.focus();}catch{}return;}
  if(q.value){q.value='';q.dispatchEvent(new Event('input',{bubbles:true}));}
  if(foco&&b)try{b.focus();}catch{}
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#view-campana [data-gcbusca]');if(b)gcBusca($('#cp-q').hidden);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&e.target&&e.target.id==='cp-q'&&!e.target.hidden){e.preventDefault();gcBusca(false);}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#view-campana [data-gcpag]');if(!b||b.getAttribute('aria-disabled')==='true')return;gcPag.p+=+b.dataset.gcpag;gcPagina();});
function gcPliega(){const q=document.querySelector('.vpage:not([hidden]) .gc-libro .gc-esquina');if(!q||!q.animate||!grMovOn()||!q.getClientRects().length)return;
  try{q.animate([{transform:'scale(1)'},{transform:matchMedia('(max-width:899px)').matches?'scale(3.6)':'scale(2.4)',offset:.4},{transform:'scale(1)'}],{duration:650,easing:'ease-in-out'});}catch{}}
function gcIr(a){
  const h=a.getAttribute('href'),box=a.closest('.cpseg,.cpt,.cpul,.eplist'),lista=!!box&&(box.classList.contains('cpul')||box.classList.contains('eplist'));
  const ls=box?[...box.querySelectorAll(lista?'a[href]':'[role="tab"]')]:[],i1=ls.indexOf(a),i0=ls.findIndex(x=>x.getAttribute('aria-selected')==='true'||x.getAttribute('aria-current')==='true'||x.classList.contains('on'));
  const dir=i0<0||i1>i0?'forward':'backward',caja=box?'.'+['cpseg','cpt','cpul','eplist'].find(c=>box.classList.contains(c)):'';
  const sel='.vpage:not([hidden]) .gc-libro '+caja+' a[href="'+(window.CSS&&CSS.escape?CSS.escape(h):h)+'"]',enfoca=()=>{let n=null;try{n=document.querySelector(sel);}catch{}if(n&&document.activeElement!==n)try{n.focus({preventScroll:true});}catch{}};
  let ya=false;
  /* showView sube al principio de la página en cada cambio de ruta (window.scrollTo(0,0)); dentro del libro eso hacía saltar el libro entero
     tantos píxeles como estuviera desplazada la página. Aquí se repone el desplazamiento de antes nada más pintarse la ruta nueva (y antes de la
     foto nueva de la transición). En reducido (≤ 899 px, páginas apiladas), al abrir una fila de la lista se baja a la página derecha */
  const y0=scrollY,repon=()=>{
    const der=lista&&matchMedia('(max-width:899px)').matches?document.querySelector('.vpage:not([hidden]) .gc-libro .gc-der'):null;
    if(der){const b=document.querySelector('.bar'),cb=b&&/sticky|fixed/.test(getComputedStyle(b).position)?Math.max(0,b.getBoundingClientRect().bottom):0;scrollTo(0,Math.max(0,der.getBoundingClientRect().top+scrollY-cb-8));}
    else if(Math.abs(scrollY-y0)>1)scrollTo(0,y0);};
  const cambia=()=>{if(ya)return Promise.resolve();ya=true;return new Promise(res=>{let fin=false;const f=()=>{if(fin)return;fin=true;repon();res();};addEventListener('hashchange',f,{once:true});setTimeout(f,400);location.hash=h;});};
  /* desde 900 px (libroPuedePasar), la hoja de libroPasa sobre la página derecha (.gc-der) de la vista visible: con una fila de la lista solo
     cambian la marca y la derecha (la hoja se levanta, izqCambia:false); con un apartado o una cinta cambian las dos (giro completo). Si el
     destino es otra vista (Campaña, Grupo, Encuentros), los clones del libro viejo se esconderían con su vista: ahí sigue la View Transition */
  const t1=h.split('/')[1]||'',v1='view-'+(t1==='jugadores'||t1==='encuentros'?t1:'campana'),v0=a.closest('.vpage');
  if(paginaTr||(libroPuedePasar()&&!!v0&&v0.id===v1)){
    const pg=c=>()=>document.querySelector('.vpage:not([hidden]) .gc-libro'+c);
    libroPasa({dir,cambio:()=>cambia().then(enfoca),raiz:pg(''),der:pg(' .gc-der'),izq:pg(' .gc-izq'),izqCambia:!lista}).then(gcPliega);
    return;}
  if(!GC_VT||!grMovOn()||document.visibilityState==='hidden'){cambia().then(enfoca);return;}
  try{const vt=document.startViewTransition({update:cambia,types:lista?[dir,'interior','gc-pasa']:[dir,'gc-pasa']});
    for(const p of [vt.ready,vt.finished])p.catch(()=>{});
    vt.updateCallbackDone.catch(()=>{}).then(()=>{enfoca();gcPliega();});
    setTimeout(()=>{if(ya)return;cambia().then(enfoca);try{vt.skipTransition();}catch{}},120);   // si la transición no llega a empezar, el cambio se hace igual
  }catch{cambia().then(enfoca);}
}
document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!(e.target instanceof Element))return;
  const a=e.target.closest('.gc-libro .cpsg[href],.gc-libro .cpt a[href],.gc-libro .cpit[href],.gc-libro .eplist a[href]');if(!a||!a.closest('.vpage'))return;
  const h=a.getAttribute('href');if(!/^#campana\//.test(h)||h===location.hash)return;
  e.preventDefault();gcIr(a);
});
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented)return;
  const t=e.target;if(!(t instanceof Element)||t.getAttribute('role')!=='tab'||!t.closest('.gc-libro .cpseg,.gc-libro .cpt'))return;
  const ls=t.closest('[role="tablist"]');if(!ls)return;
  const tabs=[...ls.querySelectorAll('[role="tab"]')],i=tabs.indexOf(t),k=e.key;if(i<0)return;
  const j=k==='ArrowRight'||k==='ArrowDown'?(i+1)%tabs.length:k==='ArrowLeft'||k==='ArrowUp'?(i-1+tabs.length)%tabs.length:k==='Home'?0:k==='End'?tabs.length-1:null;
  if(j===null)return;e.preventDefault();e.stopPropagation();tabs[j].focus();if(j!==i)tabs[j].click();
},true);
function cpField(i,[k,lbl0,kind]){
  const mh=/^(.*?)\s*\((.*)\)\s*$/.exec(lbl0),lbl=mh?mh[1]:lbl0,ph=mh?mh[2]:'',pha=ph?` placeholder="${esc(T(ph))}"`:'';
  const v=i.campos[k]||'';
  if(kind==='sel')return `<label class="f">${T(lbl)}<select data-cpf="campos.${k}">${Notas.ESTADOS[i.tipo].map(o=>`<option value="${o}"${o===v?' selected':''}>${esc(T(cpCap(o)))}</option>`).join('')}</select></label>`;
  if(kind==='act')return `<label class="f">${T(lbl)}<select data-cpf="campos.${k}"><option value="">—</option>${CP_ACT.map(o=>`<option value="${o}"${o===v?' selected':''}>${esc(T(o))}</option>`).join('')}</select></label>`;
  if(kind==='gest')return `<label class="f">${T(lbl)}<select data-cpf="campos.${k}"><option value="">—</option>${Notas.GRP_EST.map(o=>`<option value="${o}"${o===v?' selected':''}>${esc(T(cpCap(o)))}</option>`).join('')}</select></label>`;   // estado del grupo (Notas.GRP_EST)
  if(kind==='area'){const sec=/solo máster|secreto/i.test(lbl);return `<label class="f cparea${sec?' cpsecreto':''}"><span>${T(lbl)}${sec?` <em class="cpsolo">${ic('lock')} ${esc(T('solo tú'))}</em>`:''}</span><textarea rows="3" data-cpf="campos.${k}"${pha}>${esc(v)}</textarea></label>`;}
  if(kind==='date')return `<label class="f">${T(lbl)}<input type="date" data-cpf="campos.${k}" value="${esc(v)}"></label>`;
  if(kind==='time')return `<label class="f">${T(lbl)}<input type="time" data-cpf="campos.${k}" value="${esc(v)}"></label>`;
  if(kind.startsWith('link:')){
    const t=kind.slice(5),hit=Notas.porNombre(CP,v);
    return `<label class="f">${T(lbl)}<span class="cplink"><input type="text" list="cp-dl-${t}" data-cpf="campos.${k}" value="${esc(v)}" placeholder="${esc(T(Notas.SING[t]))}">${hit?`<a class="wl" href="${esc(Notas.href(hit))}" title="${esc(T('Abrir'))}">↗</a>`:''}</span></label>`;
  }
  return `<label class="f">${T(lbl)}<input type="text" data-cpf="campos.${k}" value="${esc(v)}"${pha}></label>`;
}
/* ¿está activo el descuento de la tienda? Sin misión vinculada, sí; con misión, solo si está completada */
function cpDescActivo(c){if(!c.descuento)return false;if(!c.mision)return true;const m=Notas.porNombre(CP,c.mision);return !!m&&m.campos.estado==='completada';}
function cpDescEstado(i){const c=i.campos;if(!c.descuento||!c.mision)return '';const m=Notas.porNombre(CP,c.mision);
  return `<p class="hint">${cpDescActivo(c)?'✔ '+T('Descuento activo: misión completada.'):'⏳ '+(m?T('Descuento aún no activo: la misión no está completada.'):T('No se encuentra esa misión.'))}</p>`;}
function cpChecks(i,[k,lbl,add]){
  const rows=i.campos[k]||[];
  return `<div class="cpck" data-f="${k}"><h4>${T(lbl)}</h4>${rows.map((e,n)=>`<div class="cprow bfilters"><input type="checkbox" data-cpck="${k}:${n}:ok"${e.ok?' checked':''} aria-label="${esc(T('Hecho'))}"><input type="text" data-cpck="${k}:${n}:t" value="${esc(e.t)}"><button type="button" class="btn sm ghost" data-act="cprm" data-f="${k}" data-i="${n}" aria-label="${esc(T('Quitar'))}">✕</button></div>`).join('')}<button type="button" class="btn sm" data-act="cpadd" data-f="${k}">+ ${T(add)}</button></div>`;
}
function cpInv(i){
  const rows=i.campos.inventario||[];
  return `<div class="cpck" data-f="inventario"><h4>${T('Inventario')}</h4>${rows.length?`<div class="cprow hd"><span>${T('Objeto')}</span><span>${T('Precio')}</span><span>${T('Cant.')}</span><span></span></div>`:''}${rows.map((e,n)=>`<div class="cprow inv bfilters"><input type="text" data-cpinv="${n}:n" value="${esc(e.n)}"><input type="text" data-cpinv="${n}:p" value="${esc(e.p)}"><input type="text" data-cpinv="${n}:c" value="${esc(e.c)}"><button type="button" class="btn sm ghost" data-act="cprm" data-f="inventario" data-i="${n}" aria-label="${esc(T('Quitar'))}">✕</button></div>`).join('')}<button type="button" class="btn sm" data-act="cpadd" data-f="inventario">+ ${T('Añadir objeto')}</button> <button type="button" class="btn sm" data-tta="inv" data-id="${esc(i.id)}">${ic('d20')} Botín al azar</button></div>`;
}
function encSum(p){const cnt={};for(const it of p.items||[]){const k=(tpl(it.tpl)?.n)||String(it.name||'').replace(/ \d+$/,'');cnt[k]=(cnt[k]||0)+1;}return Object.entries(cnt).map(([k,v])=>(v>1?v+'× ':'')+k).join(', ');}
function cpEncs(it){
  if(PRESETS.some(p=>!p.id)){PRESETS.forEach(p=>{p.id=p.id||uid();});savePresets();}
  const ids=it.campos.encuentros||[];
  const rows=ids.map((id,n)=>{const p=PRESETS.find(x=>x.id===id);
    return '<div class="cprow cpenc"><span class="cpencn">'+(p?'<b>'+esc(p.n)+'</b><small>'+esc(encSum(p))+'</small>':'<i>'+T('Encuentro borrado')+'</i>')+'</span>'+(p?'<button type="button" class="btn sm primary" data-act="cpencload" data-id="'+esc(id)+'">'+T('Cargar en el combate')+'</button>':'')+'<button type="button" class="btn sm ghost" data-act="cprm" data-f="encuentros" data-i="'+n+'" aria-label="'+esc(T('Quitar'))+'">✕</button></div>';}).join('');
  const libres=PRESETS.filter(p=>!ids.includes(p.id));
  return '<div class="cpck" data-f="encuentros"><h4>'+T('Encuentros sin escena')+'</h4>'+rows+(libres.length?'<div class="cplink bfilters"><select id="cp-encsel" aria-label="'+T('Añadir encuentro…')+'"><option value="">'+T('Añadir encuentro…')+'</option>'+libres.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.n)+'</option>').join('')+'</select></div>':'<p class="hint">'+T('Aún no hay encuentros guardados. Guárdalos desde Combate.')+'</p>')+'</div>';
}
/* PNJ con clase de referencia: de clase, nivel, características, habilidades y equipo sale una ficha efímera y de ella su statblock */
function pjRefFicha(it){
  const r=it&&it.campos&&it.campos.ref,dd=pjDatosClase();
  if(!r||!r.c||!dd||!dd[r.c]||!Ficha.CLASES[r.c])return null;
  const d=Ficha.CLASES[r.c].d,habil={};
  for(const t of String(r.hab||'').split(',')){const k=pjwHabKey(t.trim());if(k)habil[k]=1;}
  const eq=String(r.eq||'').split(',').map(x=>x.trim()).filter(Boolean).map((n,i)=>({id:'e'+i,n,q:1,eq:true}));
  return Ficha.norm({id:'npc_'+it.id,nombre:cpName(it),subclase:r.sub||'',car:Object.fromEntries(Ficha.AB.map((a,i)=>[a,r.car[i]||10])),habil,
    niveles:Array.from({length:r.n},(_,i)=>({c:r.c,hp:i?Math.floor(d/2)+1:d})),inventario:eq});
}
function cpRefM(it){const f=pjRefFicha(it);return f?pjStatM(f):null;}
function cpRefSb(it){const m=cpRefM(it);return m?sbHTML(m,null,{compact:true}):'<p class="hint">'+esc(T('Elige una clase para generar su statblock.'))+'</p>';}
function cpRef(it){
  const r=it.campos.ref||{c:'',n:1,sub:'',car:[],hab:'',eq:''},dd=pjDatosClase()||{},ks=Object.keys(dd);
  const eqNombres=compList('objetos').filter(x=>x.arma||x.arm).map(x=>x.n);
  const subs=(dd[r.c]&&dd[r.c].sub)||[];
  return `<div class="cpref"><h4>${esc(T('Clase de referencia'))}</h4>
    <p class="hint" style="display:block">${esc(T('En vez de escribir un statblock, dale una clase, un nivel y un equipo: se genera solo (CA, ataques, acciones, reacciones, conjuros) y es lo que entra al combate si no has rellenado estadísticas propias.'))}</p>
    <div class="cpst4"><label class="f">${esc(T('Clase'))}<select data-cpref="c" id="cpref-c"><option value="">—</option>${ks.map(k=>`<option value="${k}"${k===r.c?' selected':''}>${esc(CLSN[k]||k)}</option>`).join('')}</select></label>
      <label class="f">${esc(T('Nivel'))}<input type="number" min="1" max="20" data-cpref="n" value="${r.n}"></label>
      <label class="f">${esc(T('Subclase'))}<input type="text" list="cpref-subs" data-cpref="sub" value="${esc(r.sub)}" maxlength="80"><datalist id="cpref-subs">${subs.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label></div>
    <div class="cpst6">${Ficha.AB.map((a,i)=>`<label class="f"><span>${a.toUpperCase()}</span><input type="number" inputmode="numeric" data-cpref="car:${i}" value="${r.car[i]==null?'':r.car[i]}" placeholder="10" aria-label="${a}"></label>`).join('')}</div>
    <label class="f">${esc(T('Habilidades competentes (separadas por comas)'))}<input type="text" data-cpref="hab" value="${esc(r.hab)}" placeholder="Atletismo, Percepción"></label>
    <label class="f">${esc(T('Equipo equipado (armas y armaduras del compendio, separadas por comas)'))}<input type="text" list="cpref-eq" data-cpref="eq" value="${esc(r.eq)}" placeholder="Cota de malla, Escudo, Espada larga"><datalist id="cpref-eq">${eqNombres.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>
    <div id="cpref-sb">${r.c?cpRefSb(it):''}</div></div>`;
}
function cpCreature(i){
  const k=i.campos.criatura,m=k&&tpl(k);
  if(!m)return `<div class="cpcr"><h4>${T('Ficha de criatura')}</h4><p class="hint">${T('Vincula una criatura del bestiario (de un manual o la tuya) y usa sus estadísticas, acciones y equipo.')}</p><div class="cplink bfilters"><input type="text" id="cp-cr" list="cp-dl-cr" placeholder="${esc(T('Buscar criatura…'))}"><button type="button" class="btn" data-act="cpcrlink">${T('Vincular')}</button></div>${k?`<p class="hint">${T('La criatura vinculada ya no está disponible.')}</p>`:''}</div>`;
  return `<div class="cpcr"><h4>${T('Ficha de criatura')}: ${esc(m.n)}</h4>${crActions(m)}${sbHTML(m,null)}<div class="inline"><button type="button" class="btn sm" data-act="cpstcopy">${T('Copiar sus estadísticas al bloque del PNJ')}</button><button type="button" class="btn sm ghost" data-act="cpcrunlink">${T('Quitar vínculo')}</button></div></div>`;
}
/* Bloque de estadísticas propio del PNJ (lo que entra al combate). Una criatura vinculada sirve de punto de partida: se copia y luego se ajusta. */
function cpStatsVacio(s){return !s||(s.ca==null&&s.pg==null&&s.bi==null&&!s.vel&&!s.ataques&&!s.notas&&!(s.ab||[]).some(x=>x!=null));}
function cpStats(it){
  const s=it.campos.stats||{},ab=s.ab||[],v=x=>x==null?'':esc(x);
  const num=(k,l)=>`<label class="f">${esc(T(l))}<input type="number" inputmode="numeric" data-cpst="${k}" value="${v(s[k])}"></label>`;
  return `<div class="cpst"><h4>${esc(T('Estadísticas de combate'))}</h4>
    <p class="hint" style="display:block">${esc(T(cpStatsVacio(s)?'Opcional. Rellena lo básico para que el PNJ pueda entrar al combate, o vincula abajo una criatura y copia sus datos como punto de partida.':'Esto es lo que entra al combate. Los PG son los máximos.'))}</p>
    <div class="cpst4">${num('ca','CA')}${num('pg','PG')}${num('bi','Iniciativa (bonificador)')}<label class="f">${esc(T('Velocidad'))}<input type="text" data-cpst="vel" value="${v(s.vel)}" placeholder="9 m"></label></div>
    <div class="cpst6">${AB.map((a,i)=>`<label class="f"><span>${a}</span><input type="number" inputmode="numeric" data-cpst="ab:${i}" value="${v(ab[i])}" placeholder="10" aria-label="${a}"></label>`).join('')}</div>
    <label class="f cparea"><span>${esc(T('Ataques y acciones'))}</span><textarea rows="3" data-cpst="ataques" placeholder="${esc(T('Espada corta: +4 al ataque, 1d6+2 perforante'))}">${v(s.ataques)}</textarea></label>
    <label class="f cparea"><span>${esc(T('Notas de combate'))}</span><textarea rows="2" data-cpst="notas" placeholder="${esc(T('Resistencias, rasgos, tácticas…'))}">${v(s.notas)}</textarea></label></div>`;
}
/* ¿Qué entra al combate de este PNJ? Sus estadísticas propias mandan; lo que falte sale de la criatura vinculada. */
function cpNpcFila(it){
  const s=it.campos.stats||{},k=it.campos.criatura,t=k?tpl(k):null,propio=!cpStatsVacio(s);
  const rf=!propio?pjRefFicha(it):null;
  if(rf){
    const sb=Ficha.statblock(rf,pjDatosClase()||{},pjEq,n=>SPELLS[String(n).toLowerCase()]||null);
    const atq=sb.acciones.filter(a=>/^Tirada de ataque/.test(a.t)&&a.n!=='Ataque sin armas').slice(0,4).map(a=>{const b=/: ([+-]\d+),/.exec(a.t),dm=/\(([^)]+)\)/.exec(a.t);return a.n+' '+(b?b[1]:'')+(dm?' ('+dm[1]+')':'');});
    return {tpl:null,name:cpName(it),ac:sb.ca.v,initBonus:sb.ini.v,maxHp:sb.pg.max,notes:[sb.cls,atq.join('; ')].filter(Boolean).join(' · ').slice(0,300),npc:it.id};
  }
  if(!t&&!propio)return null;
  const notas=[s.ataques,s.notas].filter(Boolean).join(' · ').replace(/\s*\n\s*/g,' · ').slice(0,300);
  return {tpl:t?k:null,name:cpName(it),ac:s.ca!=null?s.ca:(t?t.ac:null),initBonus:s.bi!=null?s.bi:(t?(t.in??0):0),maxHp:s.pg!=null?s.pg:(t?null:1),notes:notas,npc:it.id};
}

/* Una sesión tiene tres pestañas: planificación, resumen del máster y resumen para los jugadores (lo único que ven ellos). */
const CP_TABS=[['plan','Planificación'],['juego','En juego'],['dm','Resumen del máster'],['jug','Para los jugadores']];
function cpTabsInit(){if(!CP_TABS.some(t=>t[0]===cpTab))_set_cpTab('plan');}
function cpTabsBar(){return '<div class="sestabs" role="tablist">'+CP_TABS.map(([k,l])=>'<button type="button" role="tab" class="sestab'+(k===cpTab?' on':'')+'" aria-selected="'+(k===cpTab)+'" data-act="cptab" data-t="'+k+'">'+esc(T(l))+'</button>').join('')+'</div>';}
export function _set_cpLoaded(v){return cpLoaded=v;}
export function _set_epDraft(v){return epDraft=v;}
export function _set_epEvHits(v){return epEvHits=v;}
export function _set_epHits(v){return epHits=v;}
export function _set_epSel(v){return epSel=v;}
export {epSel,epDraft,epInd,epEsInd,epHits,epGen,epXp,epGrupoCfg,epNiveles,epEvNuevo,epEvHits,epFromPreset,epToItems,epRowFromMon,epIndividuales,epAbre,epRoute,epRender,epRenderInd,EPV,epRenderDet,epEventosHTML,epTotals,epAddMon,epGenerar,epGuardar,lanzGuardar,epLanzar,epLanzarYa,CPTABS,CP_GRUPOS,cpGrupos,cpMisPJ,cpRenderTabs,cpRenderDiarioJug,cpRefrescaDet,renderCampana,cpLoaded,gcSubFila,gcEstFila,cpRenderList,GC_OPC,gcOpcRender,gcOpcVivo,GC_RES,GC_RES_PREP,gcResRender,GC_POR_PAG,GC_VT,gcPag,gcPagina,gcBusca,gcPliega,gcIr,cpField,cpDescActivo,cpDescEstado,cpChecks,cpInv,encSum,cpEncs,pjRefFicha,cpRefM,cpRefSb,cpRef,cpCreature,cpStatsVacio,cpStats,cpNpcFila,CP_TABS,cpTabsInit,cpTabsBar};
