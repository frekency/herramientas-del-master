import '../combate/monturas-datos.js';
import {relBox,relEnlaza} from '../notas/relaciones.js';
import {crearNotaDialogo} from '../notas/crear-nota.js';
import '../notas/grafo-relaciones.js';
import {relEditor} from '../notas/relaciones-editor.js';
import {$,esc,ic} from '../nucleo/utilidades-iniciales.js';
import {allBest} from '../compendio/bestiario-datos.js';
import {toast} from '../combate/combate.js';
import {rich} from '../compendio/ficha-criatura.js';
import {PRESETS} from '../compendio/conjuros-datos.js';
import {esJug} from '../nucleo/jugador.js';
import {cpLugAviso,_set_cpDirty,_set_cpFocus,_set_cpPinArm,_set_cpQ,CP,cpCap,cpEdit,cpEscAb,cpEscIds,cpEscKey,CP_PLAN,cpPlanP,cpEscenas,CPF,cpFlush,cpFocus,cpGet,cpHandout,CPIMG,CPLISTS,cpMapa,cpMapImage,cpMeta,cpMigas,cpName,cpPinArm,PUBF,cpPubBloque,cpPubVista,cpQ,cpSel,cpSoon,cpTab,cpTipo,cpToday,cpTransEditor,escTipoL,cpFmCampo,cpFmLee,evTipoL} from './campana-datos.js';
import {cambiosPuerta,PJC,pjCargado,PJERR,pjLoad,PJROL} from '../personajes/personajes-motor.js';
import {pjCtx} from '../personajes/personajes.js';
import {_set_pjTab} from '../personajes/ficha-completa.js';
import {cpChecks,cpCreature,cpDescEstado,cpEncs,cpField,cpInv,cpRef,cpRefSb,cpRenderList,cpRenderTabs,cpStats,cpTabsBar,cpTabsInit,encSum,gcOpcRender,gcResRender} from './campana.js';
import {xeEscCambia,xeJuegoDonde,xeJuegoMapas} from '../combate/exploracion.js';   // va después en la cadena: solo se usa al pintar
import {GC_NUEVO,sesMundo} from './sesiones-y-reloj.js';
import {desPJ} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {scPubCtx,scPubVista,scReservables} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {grpNotasJugadores,grpPon} from './grupos-campana.js';
/* ---------- sesión en juego: introducción → escenas → modo libre, con altas rápidas guardadas como notas ---------- */
const JUEGO_ADD=[['npc','PNJ'],['mision','Misión'],['encuentro','Encuentro'],['lugar','Lugar'],['nota','Nota']];
function juegoPasos(it){return [{k:'i',t:'Introducción'},...(it.campos.escenas||[]).map((e,n)=>({k:String(n),t:e.t||T('Escena')+' '+(n+1)})),{k:'l',t:'Modo libre'}];}
function juegoPaso(it){const p=juegoPasos(it),i=p.findIndex(x=>x.k===it.campos.paso);return i<0?0:i;}
function juegoVuelta(it){const e=it.campos.escenas||[],n=e.findIndex(x=>!x.ok);return n<0?'i':String(n);}
/* lo que el máster les cuenta o les lee a los jugadores: bien visible y nunca se publica */
const juegoLeer=t=>t&&t.trim()?'<div class="juegoleer"><b>'+esc(T('Lo que les cuentas'))+'</b><div class="juegotxt">'+rich(t)+'</div></div>':'';
/* «¿El grupo está ahora en X?»: al jugar una escena con lugar (una nota de lugar), si el grupo de jugadores consta en otro sitio se propone moverlo. Nunca se mueve solo;
   «No» la descarta para esa escena mientras no se recargue la app. Con varios grupos de jugadores se deja elegir cuál */
const juegoNoLugar=new Set(),juegoLugKey=(it,sc)=>it.id+':'+(sc.id||sc.t);
function juegoLugarAviso(it,sc){
  const ls=CP.filter(x=>x.tipo==='lugar'),lu=sc.lugar&&Notas.porNombre(ls,sc.lugar),k=juegoLugKey(it,sc);if(!lu||juegoNoLugar.has(k))return '';
  const gs=grpNotasJugadores().filter(x=>{const a=Notas.porNombre(ls,x.n.campos.lugar);return !a||a.id!==lu.id;});if(!gs.length)return '';
  const una=gs.length===1;
  return '<div class="cplugaviso" role="note"><span>'+(una?'¿El grupo está ahora en ':'¿Qué grupo está ahora en ')+'<b class="noi18n">'+esc(cpName(lu))+'</b>?</span> '
    +gs.map(x=>'<button type="button" class="btn sm primary" data-act="jlugmover" data-g="'+esc(x.n.id)+'" data-l="'+esc(lu.id)+'">'+(una?'Sí, moverlo':'Mover a «'+esc(x.g.n)+'»')+'</button>').join(' ')
    +' <button type="button" class="btn sm" data-act="jlugno" data-k="'+esc(k)+'">No</button></div>';
}
function cpJuego(it){
  if(cpEscIds(it))cpSoon();   // las escenas antiguas reciben su id: sus mapas y encuentros se abren por él
  const pasos=juegoPasos(it),i=juegoPaso(it),p=pasos[i],c=it.campos,sc=(c.escenas||[])[+p.k];
  const nav='<div class="juegonav"><button type="button" class="btn" data-act="jprev"'+(i===0?' disabled':'')+'>← '+esc(T('Atrás'))+'</button>'
    +'<span class="pcsub">'+esc(T(p.t))+' · '+(i+1)+'/'+pasos.length+'</span>'
    +'<button type="button" class="btn primary" data-act="jnext"'+(i===pasos.length-1?' disabled':'')+'>'+esc(T('Siguiente'))+' →</button>'
    +'<button type="button" class="btn'+(p.k==='l'?' on':'')+'" data-act="jgo" data-p="'+(p.k==='l'?juegoVuelta(it):'l')+'" aria-pressed="'+(p.k==='l')+'">'+esc(T(p.k==='l'?'Volver al guion':'Modo libre'))+'</button></div>';
  const chips='<div class="juegochips">'+pasos.slice(0,-1).map((x,n)=>'<button type="button" class="chip'+(n===i?' on':'')+(n>0&&(c.escenas||[])[n-1]&&(c.escenas||[])[n-1].ok?' hecha':'')+'" data-act="jgo" data-p="'+x.k+'">'+esc(x.t)+'</button>').join('')+'</div>';
  let cuerpo='';
  if(p.k==='i')cuerpo='<h3>'+esc(T('Introducción'))+'</h3>'+juegoLeer(c.lectura)+(it.texto&&it.texto.trim()?'<div class="juegotxt">'+rich(it.texto)+'</div>':'<p class="hint" style="display:block">'+esc(T('No hay plan escrito. Escríbelo en la pestaña Planificación (Plan de la sesión).'))+'</p>');
  else if(p.k==='l')cuerpo='<h3>'+esc(T('Modo libre'))+'</h3><p class="hint" style="display:block">'+esc(T('Fuera de la planificación: los jugadores han tomado otro camino. Añade lo que haga falta con los botones de abajo; todo queda guardado como notas y enlazado a esta sesión.'))+'</p>';
  else if(sc){
    const encs=(sc.enc||[]).map(id=>PRESETS.find(x=>x.id===id)).filter(Boolean);
    cuerpo='<h3>'+esc(sc.t||T('Escena'))+'</h3><p class="pcsub">'+[sc.tipo&&escTipoL(sc.tipo),sc.lugar,sc.pnj].filter(Boolean).map(esc).join(' · ')+'</p>'+juegoLugarAviso(it,sc)+juegoLeer(sc.l)
      +(sc.d&&sc.d.trim()?'<div class="juegotxt">'+rich(sc.d)+'</div>':'<p class="hint" style="display:block">'+esc(T('Esta escena no tiene plan escrito.'))+'</p>')
      +(sc.r&&sc.r.trim()?'<details><summary>'+esc(T('Resumen para los jugadores'))+'</summary><div class="juegotxt">'+rich(sc.r)+'</div></details>':'')
      +xeJuegoMapas(it,sc)
      +encs.map(e=>'<div class="cprow cpenc"><span class="cpencn"><b>'+esc(e.n)+'</b><small>'+esc([encSum(e),xeJuegoDonde(sc,e.id)].filter(Boolean).join(' · '))+'</small></span><button type="button" class="btn sm primary" data-xe="encuentro" data-juega="1" data-s="'+esc(it.id)+'" data-e="'+esc(sc.id||'')+'" data-p="'+esc(e.id)+'" title="El grupo pasa al mapa donde ocurre, con los enemigos listos para colocar">Empezar el encuentro</button></div>').join('')
      +'<label class="chk"><input type="checkbox" data-jhecha="'+p.k+'"'+(sc.ok?' checked':'')+'> '+esc(T('Escena hecha'))+'</label>';
  }
  const ex=(c.extras||[]).map(id=>CP.find(x=>x.id===id)).filter(Boolean);
  const add='<div class="juegoadd"><h4>'+esc(T('Añadir sobre la marcha'))+'</h4><div class="inline">'+JUEGO_ADD.map(([t,l])=>'<button type="button" class="btn sm" data-act="jadd" data-t="'+t+'">+ '+esc(T(l))+'</button>').join('')+'<button type="button" class="btn sm" data-tta="ses" data-id="'+esc(it.id)+'">'+ic('d20')+' Botín y tablas al azar</button></div>'
    +(ex.length?'<ul class="juegolist">'+ex.map(x=>'<li><a href="#campana/'+esc(x.tipo)+'/'+esc(x.id)+'">'+esc(cpName(x))+'</a> <span class="badge">'+esc(T(Notas.SING[x.tipo]))+'</span></li>').join('')+'</ul>':'')+'</div>';
  return '<div class="juego">'+nav+chips+'<div class="juegocuerpo">'+cuerpo+'</div>'+add+juegoNotasPJ()+'</div>';
}
/* Notas del máster sobre cada personaje, a mano desde la sesión en juego. Son las mismas de la hoja («Solo para el máster», f.dm):
   solo las ve y las toca el máster, y nunca viajan a los jugadores (ver scSnapshot: van en su propia clave «dmn:»). */
let juegoNpj='';
const JN_TIPOS={evento:['Evento','⚡'],nota:['Nota','✎'],secreto:['Secreto','🗝']};
function juegoNotasPJ(){
  if(esJug()||PJROL!=='dm')return '';
  const L=desPJ();if(!L.length)return '';
  const s=L.find(f=>f.id===juegoNpj)||null;
  let h='<div class="juegonpj"><h4>🔒 '+esc(T('Notas de los personajes'))+' <span class="pjtag">'+esc(T('Los jugadores no lo ven'))+'</span></h4>'
   +'<div class="juegochips">'+L.map(f=>'<button type="button" class="chip noi18n'+(s&&s.id===f.id?' on':'')+'" data-act="jnpj" data-id="'+esc(f.id)+'" aria-pressed="'+(!!s&&s.id===f.id)+'">'+esc(f.nombre)+(f.dm.length?' ('+f.dm.length+')':'')+'</button>').join('')+'</div>';
  if(!s)return h+'<p class="pcsub">'+esc(T('Elige un personaje para leer o añadir sus notas.'))+'</p></div>';
  h+='<div class="pjrow" style="align-items:stretch"><select id="jn-t" aria-label="'+esc(T('Tipo'))+'">'+Object.entries(JN_TIPOS).map(([k,v])=>'<option value="'+k+'">'+v[1]+' '+esc(T(v[0]))+'</option>').join('')+'</select>'
   +'<textarea id="jn-x" maxlength="3000" placeholder="'+esc(T('Qué ha pasado…'))+'" style="flex:1 1 260px;min-height:56px"></textarea>'
   +'<button type="button" class="btn primary" data-act="jnadd" data-id="'+esc(s.id)+'">'+esc(T('Anotar'))+'</button>'
   +'<button type="button" class="btn" data-act="jnficha" data-id="'+esc(s.id)+'" title="'+esc(T('Abre su hoja en la pestaña Notas'))+'">'+esc(T('Abrir su hoja'))+'</button></div>';
  return h+(s.dm.length?'<ul class="pjlist pjdmlist jnlist">'+s.dm.slice().reverse().map(x=>'<li class="pjdme"><span class="pjdmi">'+JN_TIPOS[x.tipo][1]+'</span><span style="flex:1 1 200px;min-width:0"><small class="pcsub noi18n">'+esc(new Date(x.t).toLocaleString())+' · </small><small class="pcsub">'+esc(T(JN_TIPOS[x.tipo][0]))+'</small><br><span class="noi18n" style="white-space:pre-wrap">'+esc(x.txt)+'</span></span><button type="button" class="btn sm ghost" data-act="jndel" data-id="'+esc(s.id)+'" data-n="'+esc(x.id)+'" aria-label="'+esc(T('Quitar'))+'">×</button></li>').join('')+'</ul>'
    :'<p class="pcsub">'+esc(T('Todavía no has anotado nada.'))+'</p>')+'</div>';
}
/* Anota o quita una nota del máster de un personaje de campaña y guarda la ficha (la sincronización la sube aparte, solo para el máster). */
function juegoNotaPJ(act,b){
  if(esJug()||PJROL!=='dm')return;
  if(!pjCargado)pjLoad();
  const i=PJC.findIndex(x=>x.id===b.dataset.id);if(i<0)return;
  if(act==='jnpj'){juegoNpj=juegoNpj===b.dataset.id?'':b.dataset.id;cpRenderDet();return;}
  if(act==='jnficha'){_set_pjTab('notas');location.hash='#personajes/'+b.dataset.id;return;}
  const r=act==='jnadd'?Ficha.dmAnotar(PJC[i],{tipo:($('#jn-t')||{}).value,txt:($('#jn-x')||{}).value},pjCtx()):Ficha.dmQuitar(PJC[i],b.dataset.n,pjCtx());
  if(!r.ok){toast(T(PJERR[r.error]||'No se ha podido'));return;}
  PJC[i]=r.f;cambiosPuerta().aplicar({yaPuesto:true,origen:'sesion',efectos:['arreglo','persistir','mesa']});juegoNpj=b.dataset.id;cpRenderDet();if(act==='jnadd')toast(T('Anotado'));
}
async function juegoAct(act,b){
  const it=cpSel&&cpGet(cpSel);if(!it||it.tipo!=='sesion')return;
  const pasos=juegoPasos(it);
  const ir=k=>{it.campos.paso=k;it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();};
  if(act==='jprev')ir(pasos[Math.max(0,juegoPaso(it)-1)].k);
  else if(act==='jnext')ir(pasos[Math.min(pasos.length-1,juegoPaso(it)+1)].k);
  else if(act==='jgo')ir(pasos.some(x=>x.k===b.dataset.p)?b.dataset.p:'i');
  else if(act==='jlugmover'){const g=cpGet(b.dataset.g),l=cpGet(b.dataset.l);if(!g||g.tipo!=='grupo'||!l||l.tipo!=='lugar')return;grpPon(g,l.nombre);_set_cpDirty(true);cpFlush();cpRenderDet();toast(cpName(g)+' está ahora en '+cpName(l));}
  else if(act==='jlugno'){juegoNoLugar.add(b.dataset.k);cpRenderDet();}
  else if(act==='jadd'){
    const t=b.dataset.t,tit=JUEGO_ADD.find(x=>x[0]===t)[1];
    const nombre=await Dlg.texto(T('Nombre')+' ('+T(tit)+')',{aceptar:T('Añadir')});if(!nombre||!nombre.trim())return;
    const n=cpNew(t==='encuentro'?'nota':t,(t==='encuentro'?T('Encuentro')+': ':'')+nombre.trim());
    n.texto=(n.texto?n.texto+String.fromCharCode(10):'')+T('Añadido durante la sesión')+' «'+cpName(it)+'».';
    it.campos.extras=[...(it.campos.extras||[]),n.id];it.editado=Date.now();n.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();toast(T('Añadido y guardado como nota'));
  }
}
document.addEventListener('change',e=>{const t=e.target.closest&&e.target.closest('[data-jhecha]');if(!t)return;const it=cpSel&&cpGet(cpSel),sc=it&&(it.campos.escenas||[])[+t.dataset.jhecha];if(sc){sc.ok=t.checked;it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();}});
function cpTabCuerpo(it){
  if(cpTab==='juego')return cpJuego(it);
  if(cpTab==='dm')return '<p class="hint" style="display:block">'+esc(T('Lo que ocurrió de verdad en la sesión, para ti. Solo lo ves tú.'))+'</p><label class="f">'+esc(T('Resumen del máster'))+'<textarea class="cptext" rows="18" data-cpf="campos.resumen" placeholder="'+esc(T('Qué pasó, decisiones de los jugadores, consecuencias, ganchos para la próxima…'))+'">'+esc(it.campos.resumen||'')+'</textarea></label>';
  const n=(it.campos.escenas||[]).filter(e=>e.pub&&e.t&&!e.cb).length;
  return '<p class="hint" style="display:block">'+esc(T('Esto es lo único de la sesión que ven los jugadores, y solo cuando la sesión ha terminado: este resumen y el de las escenas que marques como visibles en la planificación.'))+' ('+n+' '+esc(T(n===1?'escena visible':'escenas visibles'))+')</p><label class="f">'+esc(T('Resumen para los jugadores'))+'<textarea class="cptext" rows="18" data-cpf="campos.publico" placeholder="'+esc(T('Lo que saben o han vivido los jugadores'))+'">'+esc(it.campos.publico||'')+'</textarea></label>'+gcReservadosHTML(it)+gcVistaPrevia(it);
}
/* Libro de campaña (A3): vista previa de la pestaña «Para los jugadores». Se pinta con lo que devuelve scPub (no se toca: solo se lee), así
   que enseña exactamente lo que se compartiría de esta sesión, como una página del jugador (papel claro, sin cajas del máster). No publica
   nada ni cambia la visibilidad. Se pone al día al escribir el resumen (más abajo) */
function gcVistaPrevia(it){
  const c=it.campos,p=it.visibilidad==='dm'?scPubVista(it):null;   // con los fragmentos reservados puestos y marcados con quién los ve
  let h;
  if(it.visibilidad!=='dm')h='<p class="gc-prev-nada">Esta sesión es visible entera para los jugadores.</p>';
  else if(!p)h='<p class="gc-prev-nada">'+esc(c.estado==='jugada'?'Todavía no ven nada: escribe el resumen para los jugadores o marca alguna escena como visible en la planificación.':'Todavía no ven nada: el resumen les llega cuando la sesión ha terminado.')+'</p>';
  else{
    const es=p.escenas||[];
    h='<h3 class="gc-prev-t noi18n">'+esc(cpName(it))+'</h3><p class="gc-prev-meta noi18n">'+esc(cpMeta(it))+'</p>'
     +(p.estado!=='jugada'?'<p class="gc-prev-nada">'+esc(T(p.estado==='en curso'?'Sesión en curso. El resumen llegará cuando termine.':p.estado==='en pausa'?'Sesión en pausa. El resumen llegará cuando termine.':'Sesión programada. Todavía no hay resumen.'))+'</p>':'')
     +(p.publico?'<div class="cpmd">'+Notas.md(p.publico,[],{})+'</div>':'')
     +(es.length?'<ol class="pubesc">'+es.map(x=>'<li data-t="'+esc(x.tipo||'')+'"><b>'+esc(x.t)+'</b>'+(x.tipo?' <span class="esctipo">'+esc(escTipoL(x.tipo))+'</span>':'')+(x.lugar?' <span class="pcsub">'+esc(x.lugar)+'</span>':'')+(x.r?'<p>'+esc(x.r)+'</p>':'')+'</li>').join('')+'</ol>':'');
  }
  return '<section class="gc-prev" aria-label="Vista previa: lo que ven los jugadores"><p class="gc-prev-r">Vista previa · lo que ven los jugadores</p>'+h+(p?cpLugAviso((c.escenas||[]).filter(e=>e.pub&&e.t&&!e.cb).map(e=>e.lugar)):'')+'</section>';
}
document.addEventListener('input',e=>{const t=e.target;if(!t.matches||!t.matches('#cp-det [data-cpf="campos.publico"]'))return;
  const v=document.querySelector('#cp-det .gc-prev'),it=cpSel&&cpGet(cpSel);if(v&&it&&it.tipo==='sesion'){v.outerHTML=gcVistaPrevia(it);const l=document.getElementById('gc-res-lista');if(l)l.innerHTML=gcResLista(it);}});
/* Fragmentos reservados del resumen: «:::para Nombre, Nombre» … «:::» solo lo ven esos jugadores (CronicaDatos.repartir; sus filas «pubj:» se
   suben en scSnapshot). Aquí, el botón que inserta el bloque con los jugadores marcados y la lista de lo que hay escrito, con un aviso si un nombre
   no se reconoce (entonces ese bloque no lo ve nadie: falla cerrado) */
function gcResLista(it){
  const r=CronicaDatos.repartir(String((it.campos||{}).publico||''),scReservables());if(!r.bloques.length)return '';
  return '<ul class="gc-res-l">'+r.bloques.map(b=>{
    const quien=[...b.para,...b.desconocidos.map(x=>x+' (sin reconocer)')],mal=!b.uids.length;
    return '<li'+(mal?' class="mal"':'')+'><b>Fragmento '+b.n+'</b> · Solo para '+esc(quien.join(', ')||'nadie')+(mal?' · no lo ve nadie':b.desconocidos.length?' · revisa el nombre sin reconocer':'')+'</li>';
  }).join('')+'</ul>'+(r.sinCerrar?'<p class="hint" style="display:block">Falta el «:::» de cierre: el fragmento llega hasta el final del resumen.</p>':'');
}
function gcReservadosHTML(it){
  const js=scReservables();
  const panel=js.length
    ?'<fieldset class="gc-res-js"><legend>¿Quién lo ve?</legend>'+js.map(j=>'<label class="chk"><input type="checkbox" data-gcres-n="'+esc(String(j.n).replace(/[,;]/g,' '))+'"> '+esc(j.n)+'</label>').join('')+'</fieldset><button type="button" class="btn primary" data-gcres="insertar">Insertar el fragmento</button>'
    :'<p class="hint" style="display:block">Aún no hay jugadores con cuenta en el grupo de jugadores: sin cuenta no se les puede reservar nada.</p>';
  return '<div class="gc-res"><p class="hint" style="display:block">¿Algo que solo deban saber algunos jugadores? Escríbelo entre <code>:::para Nombre, Nombre</code> y <code>:::</code>, cada uno en su línea. El resto del resumen lo ven todos.</p>'
    +'<button type="button" class="btn" data-gcres="abrir" aria-expanded="false" aria-controls="gc-res-p">Reservar un fragmento…</button>'
    +'<div class="gc-res-p" id="gc-res-p" hidden>'+panel+'</div><div id="gc-res-lista" aria-live="polite">'+gcResLista(it)+'</div></div>';
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('#cp-det [data-gcres]'),p=document.getElementById('gc-res-p');if(!b||!p)return;
  if(b.dataset.gcres==='abrir'){p.hidden=!p.hidden;b.setAttribute('aria-expanded',String(!p.hidden));return;}
  const ta=document.querySelector('#cp-det [data-cpf="campos.publico"]'),ns=[...p.querySelectorAll('input[data-gcres-n]:checked')].map(x=>x.dataset.gcresN);
  if(!ta)return;if(!ns.length){toast('Marca al menos un jugador');return;}
  const v=ta.value,a=ta.selectionStart,z=ta.selectionEnd,sel=v.slice(a,z).trim(),ant=v.slice(0,a),pos=v.slice(z);
  const pre=!ant||/\n\n$/.test(ant)?'':ant.endsWith('\n')?'\n':'\n\n',cab=':::para '+ns.join(', ')+'\n',post=!pos||/^\n\n/.test(pos)?'':pos.startsWith('\n')?'\n':'\n\n';
  ta.value=ant+pre+cab+sel+'\n:::'+(pos?'':'\n')+post+pos;   // se completan solo los saltos de línea que falten, para que el bloque quede en párrafo aparte
  const c=(ant+pre+cab+sel).length;ta.setSelectionRange(c,c);ta.focus();
  p.querySelectorAll('input:checked').forEach(x=>{x.checked=false;});p.hidden=true;document.querySelector('#cp-det [data-gcres="abrir"]').setAttribute('aria-expanded','false');
  ta.dispatchEvent(new Event('input',{bubbles:true}));
});
/* «Iniciar esta sesión» en la entrada de una sesión planeada (antes se iniciaba desde la franja #sesbar); solo el máster. Con otra en curso, el
   botón sale desactivado con el motivo */
function cpIniciaHTML(it){
  if(it.tipo!=='sesion'||it.campos.estado!=='planeada'||esJug())return '';
  const a=Notas.activa(CP);
  return '<div class="cpinicia"><button type="button" class="btn primary" data-act="sesini" data-id="'+esc(it.id)+'"'+(a?' disabled aria-describedby="cpinicia-m"':'')+'>'+esc(T('Iniciar esta sesión'))+'</button>'
    +(a?'<small class="pcsub" id="cpinicia-m">'+esc(T(Notas.enPausa(a)?'Hay otra sesión en pausa: reanúdala y finalízala antes de iniciar esta.':'Hay otra sesión en curso: finalízala antes de iniciar esta.'))+'</small>':'')+'</div>';
}
/* ---------- Planificador de la sesión (fase 4b): la pestaña «Planificación» en cuatro partes ----------
   Guion (arco, plan, introducción y objetivos), Escenas, Implicados (PNJ, lugares y encuentros sin escena) y Pendientes. Todo es solo del máster:
   nada de esto sale en scPub (lista blanca). Los cuatro paneles se pintan siempre; el elegido (cpPlanP) se ve y los demás quedan ocultos (hidden) */
function cpPlanCuentas(it){
  const c=it.campos,hay=x=>x&&String(x.t||'').trim(),obj=(c.objetivos||[]).filter(hay),pen=(c.pendientes||[]).filter(hay);
  return {escenas:(c.escenas||[]).length,implicados:(c.pnj||[]).length+(c.lugares||[]).length+(c.encuentros||[]).length,
    pendientes:pen.filter(x=>!x.ok).length,pendTotal:pen.length,objHechos:obj.filter(x=>x.ok).length,objTotal:obj.length};
}
const cpCuentaObj=n=>n.objTotal?n.objHechos+' de '+n.objTotal:'';
const cpCuentaPen=n=>n.pendTotal?(n.pendientes?n.pendientes+' sin hacer de '+n.pendTotal:'Todo hecho'):'';
/* al marcar o escribir un objetivo o un pendiente: los contadores, sin repintar */
function cpPlanCuentasPinta(it){
  const det=$('#cp-det');if(!det)return;const n=cpPlanCuentas(it);
  det.querySelectorAll('[data-cpplan-n]').forEach(s=>{const v=n[s.dataset.cpplanN]||0;s.textContent=v?String(v):'';s.hidden=!v;});
  const o=det.querySelector('[data-cpcuenta="objetivos"]');if(o)o.textContent=cpCuentaObj(n);
  const p=det.querySelector('[data-cpcuenta="pendientes"]');if(p)p.textContent=cpCuentaPen(n);
}
/* PNJ o lugares de la sesión: enlaces a su nota, con «Quitar», y un desplegable con los que aún no están */
function cpImplicados(it,k,tipo,tit,add,vacio){
  const ids=Array.isArray(it.campos[k])?it.campos[k]:[],todos=CP.filter(x=>x.tipo===tipo&&!String(x.id).startsWith('pub_'));
  const libres=todos.filter(x=>!ids.includes(x.id)).sort((a,b)=>cpName(a).localeCompare(cpName(b),LANG));
  const filas=ids.map((id,n)=>{const x=todos.find(y=>y.id===id),meta=x?cpMeta(x):'';
    return '<div class="cprow cpimp">'+(x?'<a class="wl" href="'+esc(Notas.href(x))+'">'+esc(cpName(x))+'</a>'+(meta?'<small class="noi18n">'+esc(meta)+'</small>':''):'<i>'+esc(T('Nota borrada'))+'</i>')
      +'<button type="button" class="btn sm ghost" data-act="cprm" data-f="'+k+'" data-i="'+n+'" aria-label="'+esc(T('Quitar')+(x?' '+cpName(x):''))+'">✕</button></div>';}).join('');
  const sel=libres.length?'<div class="cplink bfilters"><select data-cpimp="'+k+'" aria-label="'+esc(T(add))+'"><option value="">'+esc(T(add))+'</option>'+libres.map(x=>'<option value="'+esc(x.id)+'">'+esc(cpName(x))+'</option>').join('')+'</select></div>'
    :(todos.length?'':'<p class="hint">'+esc(T(vacio))+'</p>');
  return '<div class="cpck" data-f="'+k+'"><h4>'+esc(T(tit))+'</h4>'+filas+sel+'</div>';
}
function cpPlanHTML(it,plan){
  const c=it.campos,p=CP_PLAN.some(x=>x[0]===cpPlanP)?cpPlanP:'guion',n=cpPlanCuentas(it);
  const tabs='<div class="cpplantabs" role="tablist" aria-label="'+esc(T('Partes del plan'))+'">'+CP_PLAN.map(([k,l])=>'<button type="button" role="tab" class="cpplantab'+(k===p?' on':'')+'" id="cpplan-t-'+k+'" aria-controls="cpplan-'+k+'" aria-selected="'+(k===p)+'" tabindex="'+(k===p?0:-1)+'" data-act="cpplan" data-p="'+k+'">'+esc(T(l))
    +(k in n?'<small data-cpplan-n="'+k+'"'+(n[k]?'':' hidden')+'>'+(n[k]||'')+'</small>':'')+'</button>').join('')+'</div>';
  const panel=(k,h)=>'<div class="cpplanp" role="tabpanel" id="cpplan-'+k+'" aria-labelledby="cpplan-t-'+k+'" data-cpplanp="'+k+'"'+(k===p?'':' hidden')+'>'+h+'</div>';
  const guion='<label class="f">'+esc(T('Arco de la sesión'))+' <small>'+esc(T('(solo tú)'))+'</small><textarea rows="3" data-cpf="campos.arco" placeholder="'+esc(T('Qué cuenta esta sesión y hacia dónde empuja la historia'))+'">'+esc(c.arco||'')+'</textarea></label>'
    +plan
    +'<label class="f">'+T('Introducción para los jugadores')+' <small>'+T('(lo cuentas tú; no se publica)')+'</small><textarea class="cptext" rows="4" data-cpf="campos.lectura" placeholder="'+esc(T('Lo que les lees o les cuentas al empezar la sesión…'))+'">'+esc(c.lectura||'')+'</textarea></label>'
    +cpChecks(it,['objetivos','Objetivos de la sesión','Añadir objetivo']).replace('</h4>',' <small class="cpcuenta" data-cpcuenta="objetivos">'+cpCuentaObj(n)+'</small></h4>');
  const impl='<p class="hint">'+esc(T('Lo que entra en juego en esta sesión. Solo lo ves tú.'))+'</p>'
    +cpImplicados(it,'pnj','npc','PNJ','Añadir PNJ…','Aún no hay PNJ en la campaña.')
    +cpImplicados(it,'lugares','lugar','Lugares','Añadir lugar…','Aún no hay lugares en la campaña.')
    +cpEncs(it);
  const pend='<p class="hint">'+esc(T('Lo que tienes que preparar antes de jugar (imprimir el mapa, preparar voces…). Solo lo ves tú.'))+'</p>'
    +cpChecks(it,['pendientes','Para preparar antes de jugar','Añadir pendiente']).replace('</h4>',' <small class="cpcuenta" data-cpcuenta="pendientes">'+cpCuentaPen(n)+'</small></h4>');
  return '<div class="cpplan">'+tabs+panel('guion',guion)+panel('escenas',cpEscenas(it))+panel('implicados',impl)+panel('pendientes',pend)+'</div>';
}
function cpRenderDet(){
  if(cpTipo==='opciones'){gcOpcRender();return;}
  if(cpTipo==='resumen'){gcResRender();return;}
  const el=$('#cp-det'),it=cpSel&&cpGet(cpSel);
  if(!it&&cpTipo==='evento'&&!esJug()){el.innerHTML=cpEvAyuda(!CP.some(i=>i.tipo==='evento'));return;}   // La Crónica: sin evento abierto, cómo funcionan
  if(!it){const vacio=!cpQ&&!CP.some(i=>i.tipo===cpTipo);el.innerHTML=`<div class="empty">${T(esJug()?(vacio?'Todavía no hay nada aquí. Lo que el máster comparta saldrá en esta pantalla.':'Elige algo de la lista.'):vacio?'La página está en blanco. Pulsa «'+(GC_NUEVO[cpTipo]||'+ Nuevo')+'» para escribir la primera.':'Elige algo de la lista o crea uno nuevo.')}</div>`;return;}
  if(it.id.startsWith('pub_')||(it.tipo==='handout'&&Store.campaigns.rol()==='jugador')){el.innerHTML=cpPubVista(it);return;}
  if(it.tipo==='evento'){el.innerHTML=cpEvento(it);cpFmRevisa(it);if(cpFocus){_set_cpFocus(false);const t=el.querySelector('.cptitle');if(t)t.focus();}return;}
  const ses=it.tipo==='sesion';
  const plan=()=>`<div class="cptoolbar"><h4>${ses?T('Plan de la sesión'):it.tipo==='diario'?T('Resumen'):it.tipo==='handout'?T('Texto del documento'):T('Notas')}</h4>${ses?`<button type="button" class="btn sm" data-act="sesprint">${T('Imprimir la sesión')}</button>`:''}<button type="button" class="btn sm" data-act="cpmode">${cpEdit?T('Vista'):T('Editar')}</button></div>
    ${cpEdit?`<div class="cpwrap"><textarea class="cptext" rows="14" data-cpf="texto" placeholder="${esc(T('Escribe en Markdown. Enlaza con [[Nombre]].'))}">${esc(it.texto)}</textarea><ul class="cpac" id="cp-ac" role="listbox" hidden></ul></div>`:`<div class="cpmd">${it.texto?Notas.md(it.texto,CP,{auto:true,self:it.id}):`<p class="hint">${T('Sin texto todavía.')}</p>`}</div>`}`;
  const lists=()=>ses?cpPlanHTML(it,plan()):(CPLISTS[it.tipo]||[]).map(l=>cpChecks(it,l)).join('');   // la sesión: sus partes del plan (Guion, Escenas, Implicados, Pendientes); solo se montan si se pintan
  const dl=['sesion','npc','lugar','mision','puzzle'].map(t=>`<datalist id="cp-dl-${t}">${CP.filter(x=>x.tipo===t).map(x=>`<option value="${esc(x.nombre)}">`).join('')}</datalist>`).join('');
  /* la nota de un grupo no cambia de tipo ni de nombre aquí: ni se ofrece «Grupo» a las demás, y su nombre es el del grupo (se cambia en la pestaña Grupo) */
  const head=it.tipo==='grupo'?`<div class="cphead bfilters"><h3 class="cptitle ro noi18n">${esc(cpName(it))}</h3><a class="btn sm" href="#campana/jugadores">${esc(T('Ir al grupo'))}</a></div>`
    :`<div class="cphead bfilters"><input class="cptitle" data-cpf="nombre" value="${esc(it.nombre)}" placeholder="${esc(T('Nombre'))}" aria-label="${esc(T('Nombre'))}">
    <select data-cpf="tipo" aria-label="${esc(T('Tipo'))}">${Notas.TIPOS.filter(([k])=>k!=='grupo').map(([k])=>`<option value="${k}"${k===it.tipo?' selected':''}>${esc(T(Notas.SING[k]))}</option>`).join('')}</select></div>`;
  const cpf=CPF[it.tipo].filter(f=>f[0]!=='destino'||it.campos.estado==='viajando');   // el destino solo cuenta viajando
  if(it.tipo==='sesion')cpTabsInit();
  const tabs=it.tipo==='sesion'?cpTabsBar()+cpIniciaHTML(it):'';
  if(it.tipo==='sesion'&&cpTab!=='plan'){el.innerHTML=`${dl}${head}${tabs}${cpTabCuerpo(it)}<div class="cpfoot"><button type="button" class="btn danger sm" data-act="cpdel" data-confirm>${T('Borrar')}</button></div>`;return;}
  el.innerHTML=`${dl}${it.tipo==='lugar'?cpMigas(it):''}${head}${tabs}${it.tipo==='npc'?`<label class="cpacomp"><input type="checkbox" data-cpf="campos.acompana"${it.campos.acompana?' checked':''}> <span><b>${esc(T('Acompaña ahora al grupo'))}</b><small>${esc(T('Al empezar un combate se te preguntará si entra con los jugadores.'))}</small></span></label><label class="f cpnpcest">Estado actual<select data-cpf="campos.estado"><option value="">—</option>${Notas.PNJ_EST.map(o=>`<option value="${o}"${o===it.campos.estado?' selected':''}>${esc(cpCap(o))}</option>`).join('')}</select></label>`:''}
    <div class="cpfields">${cpf.filter(f=>f[2]!=='area').map(f=>cpField(it,f)).join('')}</div>${cpf.some(f=>f[2]==='area')?`<div class="cpareas">${cpf.filter(f=>f[2]==='area').map(f=>cpField(it,f)).join('')}</div>`:''}${it.tipo==='tienda'?cpDescEstado(it):''}${it.tipo==='sesion'?cpFmSesion(it):''}
    ${CPIMG.includes(it.tipo)?`<div class="cpimgbox">${it.img?`<img class="cpimg" src="${it.img}" alt="">`:''}<label class="btn sm">${it.img?T('Cambiar imagen'):T('Añadir imagen')}<input type="file" accept="image/*" id="cp-img" hidden></label>${it.img?`<button type="button" class="btn sm ghost" data-act="cpimgrm">${T('Quitar imagen')}</button>`:''}${it.img&&window.__AppShell?`<button type="button" class="btn sm primary" data-act="cpmesa">${T('Mostrar en la mesa')}</button><button type="button" class="btn sm ghost" data-act="cpmesaclear">${T('Limpiar la mesa')}</button>`:''}</div>`:''}${it.tipo==='npc'?cpTokBox(it):''}
    ${it.tipo==='npc'?cpStats(it)+cpRef(it)+cpCreature(it):''}
    ${it.tipo==='lugar'?cpMapa(it):''}
    ${it.tipo==='handout'?cpHandout(it):''}
    ${it.tipo==='tienda'||it.tipo==='npc'||it.tipo==='grupo'?cpInv(it):''}
    ${it.tipo==='grupo'?cpTransEditor(it):''}
    ${lists()}
    ${it.tipo==='npc'?`<label class="f">${T('Equipo')}<textarea rows="2" data-cpf="campos.equipo">${esc(it.campos.equipo)}</textarea></label>`:''}
    ${cpPubBloque(it)}
    ${ses?'':plan()}
    ${relEditor(it)}
    ${relBox('nota:'+it.id)}
    <div class="cpfoot">${it.tipo==='sesion'||it.tipo==='puzzle'||it.tipo==='grupo'?'<span></span>':`<label class="f cpvis">${T('Quién puede verlo')}<select data-cpf="visibilidad">${[['dm','Solo yo (máster)'],['jugadores','Jugadores de la campaña'],['enlace','Cualquiera con el enlace']].map(([k,l])=>`<option value="${k}"${k===it.visibilidad?' selected':''}>${esc(T(l))}</option>`).join('')}</select><small class="hint">${T('Todavía no se comparte nada: se aplicará al publicar la campaña.')}</small></label>`}
      ${it.tipo==='grupo'?'':`<button type="button" class="btn danger sm" data-act="cpdel" data-confirm>${T('Borrar')}</button>`}</div>
    <datalist id="cp-dl-cr">${cpCrOptions()}</datalist>`;
  relEnlaza(el);   // los [[enlaces]] a un personaje o a algo del compendio dejan de salir «por crear»
  if(it.tipo==='sesion')cpFmRevisa(it);
  if(cpFocus){_set_cpFocus(false);const t=el.querySelector('.cptitle');if(t)t.focus();}
}
/* ---------- La Crónica (tanda 3, lado del máster): eventos en Preparar y fecha del mundo de la sesión ----------
   El evento es una nota «evento» de Notas (se guarda y sincroniza como las demás: «nota:<id>» entera para el máster y, si se publica,
   «pub:<id>» con lo que sale de CronicaDatos.pubEvento). Aquí solo se edita: qué ve el jugador lo decide siempre pubEvento */
function cpEvEstado(it,ctx){
  const c=it.campos;ctx=ctx||scPubCtx(CP);
  if(!c.pub)return {k:'privado',l:T('Privado'),txt:T('Solo lo ves tú. Marca «Publicar al jugador» para que salga en su Crónica.')+(c.anuncia?' '+T('«Anunciar» solo cuenta si además lo publicas.'):'')};
  const falta=[!String(it.nombre||'').trim()&&T('el título'),!Notas.EV_TIPOS.includes(c.tipo)&&T('el tipo'),!Harptos.fmValida(c.fecha)&&T('la fecha')].filter(Boolean);
  if(falta.length)return {k:'incompleto',l:T('Incompleto'),txt:T('Está marcado para publicar, pero falta')+' '+falta.join(', ')+': '+T('el jugador no lo ve hasta que lo completes.')};
  const p=CronicaDatos.pubEvento(it,ctx);
  if(p&&!p.anuncio)return {k:'publicado',l:T('Publicado'),txt:T('El jugador lo ve entero: título, fecha, tipo y texto.')
    +(c.sesion&&!p.sesion?' '+T('La sesión vinculada aún no está jugada y publicada: el enlace a ella no se ve todavía.'):p.sesion&&c.escena&&!p.escena?' '+T('La escena vinculada no está marcada como visible: el enlace a ella no se ve.'):'')};
  if(p)return {k:'anunciado',l:T('Anunciado'),txt:T('El grupo aún no ha llegado a esta fecha: el jugador solo ve el título, la fecha y el tipo, como «Aún por llegar». El texto y el vínculo saldrán cuando llegue.')};
  return {k:'oculto',l:T('Oculto · futuro'),txt:T('Está publicado, pero el grupo aún no ha llegado a esta fecha y el jugador no lo ve. Marca «Anunciar» si quieres que vea ya el título y la fecha.')};
}
/* hasta dónde ha llegado el grupo: el límite de lo que el jugador ve */
function cpEvLimite(ctx){
  const lim=(ctx||scPubCtx(CP)).limite;
  return lim?T('Hasta dónde ha llegado el grupo')+': '+Harptos.fmTexto(lim)+' ('+T('fin de la última sesión jugada y publicada')+'). '+T('Lo que caiga después no se ve, salvo lo anunciado.')
    :T('Todavía no hay ninguna sesión jugada y publicada con fecha del mundo: los eventos publicados no se ven y los anunciados salen solo con título y fecha.');
}
function cpEvVisHTML(it){
  const ctx=scPubCtx(CP),s=cpEvEstado(it,ctx);
  return '<p class="cpevest" data-gcest="ev-'+s.k+'">'+(s.k==='oculto'||s.k==='incompleto'?ic('warn')+' ':'')+'<b>'+esc(s.l)+'.</b> '+esc(s.txt)+'</p><p class="hint" style="display:block">'+esc(cpEvLimite(ctx))+'</p>';
}
const cpEvVisRefresca=it=>{const b=document.querySelector('#cp-det .cpevvis');if(b)b.innerHTML=cpEvVisHTML(it);};
const cpEvFinAb=new Set();   // eventos con «Dura más de un día» marcado aunque aún no tengan fin válido
function cpEvEscSel(it){
  const c=it.campos,s=c.sesion&&CP.find(x=>x.id===c.sesion&&x.tipo==='sesion'),es=s?(s.campos.escenas||[]).filter(e=>e.t):[];
  return `<div class="cpevesc"><label class="f">${T('Escena (opcional)')}<select data-cpf="campos.escena"${s?'':' disabled'}><option value="">${esc(T(s?'Toda la sesión':'Elige antes la sesión'))}</option>${es.map(e=>`<option value="${esc(e.t)}"${e.t===c.escena?' selected':''}>${esc(e.t)}</option>`).join('')}${c.escena&&!es.some(e=>e.t===c.escena)?`<option value="${esc(c.escena)}" selected>${esc(c.escena)} (${esc(T('ya no está en la sesión'))})</option>`:''}</select></label>${s?`<a class="wl" href="${esc(Notas.href(s))}">${T('Abrir la sesión')} ↗</a>`:''}</div>`;
}
function cpEvento(it){
  const c=it.campos,fin=!!c.fin||cpEvFinAb.has(it.id),sv=c.sesion||'';
  const ses=CP.filter(x=>x.tipo==='sesion').sort((a,b)=>(a.campos.fecha||'9999').localeCompare(b.campos.fecha||'9999')||a.creado-b.creado);
  return `<div class="cphead bfilters"><input class="cptitle" data-cpf="nombre" value="${esc(it.nombre)}" maxlength="80" placeholder="${esc(T('Título del evento'))}" aria-label="${esc(T('Título del evento'))}"></div>
    <p class="pcsub">${esc(T('Evento de la Crónica: un hito de la historia con su fecha del mundo. No hace falta que sea una escena.'))}</p>
    <div class="cpfields"><label class="f">${T('Tipo')}<select data-cpf="campos.tipo"><option value="">${esc(T('Sin tipo (no se publica)'))}</option>${Notas.EV_TIPOS.map(k=>`<option value="${k}"${k===c.tipo?' selected':''}>${esc(evTipoL(k))}</option>`).join('')}</select></label></div>
    ${cpFmCampo('fecha',c.fecha)}
    <label class="chk"><input type="checkbox" data-cpevfin${fin?' checked':''}> ${T('Dura más de un día (hasta otra fecha)')}</label>
    ${fin?cpFmCampo('fin',c.fin):''}
    <div class="cpfields cpevvinc"><label class="f">${T('Sesión vinculada (opcional)')}<select data-cpf="campos.sesion"><option value="">${esc(T('Sin vincular (solo por fecha)'))}</option>${ses.map(x=>`<option value="${esc(x.id)}"${x.id===sv?' selected':''}>${esc(cpName(x)+(x.campos.fecha?' · '+x.campos.fecha:''))}</option>`).join('')}${sv&&!ses.some(x=>x.id===sv)?`<option value="${esc(sv)}" selected>${esc(T('Sesión borrada'))}</option>`:''}</select></label>${cpEvEscSel(it)}</div>
    <div class="cppubbox cpevpub"><h4>${T('Lo que ve el jugador')}</h4>
      <label class="f">${T('Texto para los jugadores')} <small>${T('(opcional; como mucho 400 caracteres)')}</small><textarea rows="3" maxlength="400" data-cpf="campos.publico" placeholder="${esc(T('Lo que saben los personajes de este hito'))}">${esc(c.publico||'')}</textarea></label>
      <label class="chk"><input type="checkbox" data-cpf="campos.pub"${c.pub?' checked':''}> ${T('Publicar al jugador')}</label>
      <label class="chk"><input type="checkbox" data-cpf="campos.anuncia"${c.anuncia?' checked':''}> ${T('Anunciar antes de que llegue (solo título y fecha)')}</label>
      <div class="cpevvis" aria-live="polite">${cpEvVisHTML(it)}</div></div>
    <label class="f cparea cpsecreto"><span>${T('Notas del máster')} <em class="cpsolo">${ic('lock')} ${esc(T('solo tú'))}</em></span><textarea rows="4" data-cpf="campos.notas" placeholder="${esc(T('Lo que hay detrás. Nunca se publica.'))}">${esc(c.notas||'')}</textarea></label>
    <div class="cpfoot"><span></span><button type="button" class="btn danger sm" data-act="cpdel" data-confirm>${T('Borrar')}</button></div>`;
}
function cpEvAyuda(vacio){
  return '<div class="cpopc cpevayuda"><h2 class="cpopct">'+esc(T('Cómo funcionan'))+'</h2>'
    +'<p>'+esc(T('Un evento es un hito de la historia con su fecha del mundo (el calendario de la campaña'+(Harptos.FIESTAS.length?'; las fiestas también valen':'')+'). No tiene por qué ser una escena: basta un título, un tipo y una fecha. Si lo vinculas a una sesión o a una escena, la Crónica lo pone en ese pasaje; si no, por su fecha: antes de la campaña, entre dos sesiones o dentro de una.'))+'</p>'
    +'<p>'+esc(T('Qué ve el jugador: nada mientras sea privado. Publicado, lo ve entero cuando el grupo ha llegado a su fecha (el fin, en el mundo, de la última sesión jugada y publicada). Si es posterior, solo lo ve si lo anuncias, y entonces únicamente el título, la fecha y el tipo. Las notas del máster nunca se publican.'))+'</p>'
    +'<p>'+esc(T('Atajo: en cada escena de una sesión, «Marcar como evento».'))+'</p>'
    +'<p class="pcsub">'+esc(cpEvLimite())+'</p>'
    +'<p class="pcsub">'+esc(T(vacio?'Pulsa «+ Nuevo evento» para escribir el primero.':'Elige un evento de la lista o crea uno nuevo.'))+'</p></div>';
}
/* fecha del mundo de la sesión (plan): al empezar y al terminar; se rellena sola con el reloj (iniciar, finalizar, marcarla jugada a mano) */
function cpFmSesion(it){
  return '<div class="cpck cpfmses" data-f="mundo"><h4>'+esc(T('Fecha del mundo'))+'</h4><p class="hint" style="display:block">'
    +esc(T('Se rellena sola con el reloj de la campaña al iniciar y al finalizar la sesión, y al marcarla como jugada a mano si no tiene fin. Puedes cambiarla. La Crónica coloca la sesión en la línea del tiempo con ella, y el fin de la última sesión jugada y publicada marca hasta dónde ha llegado el grupo.'))+'</p>'
    +cpFmCampo('fm',it.campos.fm)+cpFmCampo('fmFin',it.campos.fmFin)+'</div>';
}
/* valida los selectores de fecha abiertos (cada uno y el par inicio-fin) y guarda solo lo válido; pinta los avisos */
const CPFM_PAR={evento:['fecha','fin'],sesion:['fm','fmFin']};
function cpFmRevisa(it){
  const par=CPFM_PAR[it&&it.tipo],det=$('#cp-det');if(!par||!det)return;
  const L={},[a,b]=par;
  for(const k of par){const fs=det.querySelector('[data-cpfm="'+k+'"]');if(fs)L[k]={fs,...cpFmLee(fs)};}
  if(L[a]&&L[a].vacio&&it.tipo==='evento')L[a].error=T('Sin fecha, el evento no se publica.');
  if(L[b]&&L[b].v){const ini=L[a]?L[a].v:it.campos[a];if(ini&&Harptos.fmCmp(L[b].v,ini)<0){L[b].v=null;L[b].error=T('No puede ser anterior a la fecha de inicio.');}}
  let cambia=false;
  for(const k of Object.keys(L)){const r=L[k],fs=r.fs,d=fs.querySelector('[data-cpfmp="d"]'),m=fs.querySelector('[data-cpfmp="m"]');
    if(d&&m)d.disabled=m.value.startsWith('f:');   // una fiesta no tiene día
    const tx=fs.querySelector('.cpfmtx');if(tx)tx.textContent=r.v?Harptos.fmTexto(r.v):T('Sin fecha');
    const er=fs.querySelector('.cpfmerr');if(er){if(er.textContent!==r.error)er.textContent=r.error;er.hidden=!r.error;}
    fs.toggleAttribute('data-cpfmmal',!!r.error);
    const v=r.v||null;if(JSON.stringify(v)!==JSON.stringify(it.campos[k]||null)){it.campos[k]=v;cambia=true;}}
  if(cambia){it.editado=Date.now();cpSoon();cpRenderList();}
  if(it.tipo==='evento')cpEvVisRefresca(it);
}
/* «Usar reloj» y «Quitar» de un selector de fecha */
function cpFmReloj(campo){
  const it=cpSel&&cpGet(cpSel);if(!it||!CPFM_PAR[it.tipo]||!CPFM_PAR[it.tipo].includes(campo))return;
  const m=sesMundo();if(!m){toast(T('El reloj de la campaña no está configurado: ponlo en Opciones › Reloj'));return;}
  it.campos[campo]=m;if(campo==='fin')cpEvFinAb.add(it.id);it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();cpRenderList();
  const b=document.querySelector('#cp-det [data-act="cpfmreloj"][data-campo="'+campo+'"]');if(b)try{b.focus();}catch{}
}
function cpFmQuita(campo){
  const it=cpSel&&cpGet(cpSel);if(!it||!CPFM_PAR[it.tipo]||!CPFM_PAR[it.tipo].includes(campo)||campo==='fecha')return;
  it.campos[campo]=null;if(campo==='fin')cpEvFinAb.delete(it.id);it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();cpRenderList();
}
/* Atajo «Marcar como evento» en una escena: crea el evento (privado) con el título de la escena, la fecha del mundo de la sesión (o del
   reloj) y el vínculo sesión + escena, y abre su editor. Si la escena ya tiene evento, lo abre */
function cpEvDesdeEscena(n){
  const s=cpSel&&cpGet(cpSel);if(!s||s.tipo!=='sesion'||esJug())return;
  const e=(s.campos.escenas||[])[n];if(!e)return;
  const ya=e.t&&CP.find(x=>x.tipo==='evento'&&x.campos.sesion===s.id&&x.campos.escena===e.t);
  if(ya){location.hash=Notas.href(ya);return;}
  if(!CP.includes(s))CP.push(s);   // una sesión aún en borrador pasa a la campaña (el evento la enlaza)
  const ev=Notas.norm({tipo:'evento',nombre:(String(e.t||'').trim()||T('Escena')+' '+(n+1)).slice(0,80),campos:{fecha:s.campos.fm||s.campos.fmFin||sesMundo(),sesion:s.id,escena:e.t||'',pub:false}});
  if(!ev)return;
  CP.push(ev);_set_cpDirty(true);cpFlush();_set_cpFocus(true);location.hash=Notas.href(ev);toast(T('Evento creado. Es privado hasta que lo publiques'));
}
let cpCrHtml='',cpCrN=-1;
function cpCrOptions(){const l=allBest();if(l.length!==cpCrN){cpCrN=l.length;cpCrHtml=l.map(m=>`<option value="${esc(m.n)}">`).join('');}return cpCrHtml;}
function cpNew(tipo,nombre){
  const it=Notas.nuevo(tipo,nombre||'');if(tipo==='sesion'||tipo==='diario')it.campos.fecha=cpToday();
  CP.push(it);_set_cpDirty(true);cpFlush();return it;
}
function cpSet(it,path,v){
  if(path==='nombre')it.nombre=v.slice(0,120);else if(path==='texto')it.texto=v;else if(path==='visibilidad'&&Notas.VIS.includes(v))it.visibilidad=v;
  else if(path.startsWith('campos.'))it.campos[path.slice(7)]=v;
  it.editado=Date.now();cpSoon();
}
/* Reduce una imagen elegida: «token» (cuadrado 160 px, conserva transparencia) o «ambientación» (hasta 800 px). Devuelve un data URL o null. */
function imgReduce(file,tok){
  return new Promise(res=>{
    if(!file||!/^image\/(png|jpeg|webp|gif|bmp)$/.test(file.type)){toast('Elige una imagen PNG, JPG o WebP');return res(null);}
    const u=URL.createObjectURL(file),im=new Image();
    im.onload=()=>{URL.revokeObjectURL(u);
      const cv=document.createElement('canvas'),cx=cv.getContext('2d');
      if(tok){const s=Math.min(im.naturalWidth,im.naturalHeight),S=160;cv.width=cv.height=S;cx.drawImage(im,(im.naturalWidth-s)/2,(im.naturalHeight-s)/2,s,s,0,0,S,S);
        let q=.85,d=cv.toDataURL('image/webp',q);while(d.length>58000&&q>.3){q-=.1;d=cv.toDataURL('image/webp',q);}return res(d.length>58000?null:d);}
      const k=Math.min(1,800/Math.max(im.naturalWidth,im.naturalHeight));cv.width=Math.round(im.naturalWidth*k);cv.height=Math.round(im.naturalHeight*k);cx.drawImage(im,0,0,cv.width,cv.height);
      let q=.85,d=cv.toDataURL('image/jpeg',q);while(d.length>390000&&q>.3){q-=.08;d=cv.toDataURL('image/jpeg',q);}
      res(d.length>390000?(toast('La imagen es demasiado grande'),null):d);};
    im.onerror=()=>{URL.revokeObjectURL(u);toast('No se pudo leer la imagen');res(null);};im.src=u;
  });
}
const cpTokBox=it=>`<div class="cpimgbox">${it.tok?`<img class="tokimg" src="${it.tok}" alt="">`:''}<label class="btn sm">${it.tok?T('Cambiar token'):T('Añadir token')}<input type="file" accept="image/*" id="cp-tok" hidden></label>${it.tok?`<button type="button" class="btn sm ghost" data-act="cptokrm">${T('Quitar token')}</button>`:''}<span class="pcsub">${T('Token: imagen redonda para el combate y la mesa. La imagen de arriba es la de ambientación.')}</span></div>`;
/* Comprime una imagen cargada a WebP (≈30 % menos que JPEG con la misma calidad y conserva la transparencia). Prueba primero la mayor calidad y tamaño posibles
   y va bajando la calidad hasta un mínimo razonable y, si aún no cabe en el límite, reduce las dimensiones. Devuelve un data URL o '' si no hay forma. */
function imgComprimir(im,maxLado,lim){
  let w=im.naturalWidth,h=im.naturalHeight;const s0=Math.min(1,maxLado/Math.max(w,h));w=Math.max(1,Math.round(w*s0));h=Math.max(1,Math.round(h*s0));
  for(let paso=0;paso<6;paso++){
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(im,0,0,w,h);
    let fmt='image/webp',d=cv.toDataURL(fmt,.92);if(!d.startsWith('data:image/webp')){fmt='image/jpeg';d=cv.toDataURL(fmt,.92);}   // un navegador sin WebP cae a JPEG
    for(let q=.92;d.length>lim&&q>.55;){q-=.07;d=cv.toDataURL(fmt,q);}
    if(d.length<=lim)return d;
    w=Math.max(1,Math.round(w*.85));h=Math.max(1,Math.round(h*.85));   // aún grande: menos píxeles antes que una calidad fea
  }
  return '';
}
function cpImage(file,it,hecho){
  if(!file||!/^image\/(png|jpeg|webp|gif|bmp)$/.test(file.type))return toast('Elige una imagen PNG, JPG o WebP');
  const u=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{
    URL.revokeObjectURL(u);
    const big=it.tipo==='handout',d=imgComprimir(im,big?2048:480,big?880000:390000);
    if(!d)return toast('La imagen es demasiado grande');
    it.img=d;it.editado=Date.now();_set_cpDirty(true);cpFlush();if(hecho)hecho();else cpRenderDet();
  };
  im.onerror=()=>{URL.revokeObjectURL(u);toast('No se pudo leer la imagen');};
  im.src=u;
}
{
  const det=$('#cp-det');
  det.addEventListener('input',e=>{
    const it=cpGet(cpSel);if(!it)return;const t=e.target;
    if(t.dataset.cpf){cpSet(it,t.dataset.cpf,t.type==='checkbox'?t.checked:t.value);if(it.tipo==='sesion'&&t.dataset.cpf==='campos.hora')Notas.ponHora(it.campos,t.value);if(t.dataset.cpf==='nombre'||t.dataset.cpf.startsWith('campos.'))cpRenderList();
      if(it.tipo==='sesion'&&t.dataset.cpf==='campos.estado'&&t.value==='jugada'&&!it.campos.fmFin){const m=sesMundo();   // jugada a mano y sin fin del mundo: el del reloj (como al finalizarla)
        if(m){it.campos.fmFin=m;cpSoon();const fs=det.querySelector('[data-cpfm="fmFin"]');if(fs){fs.outerHTML=cpFmCampo('fmFin',m);cpFmRevisa(it);}toast(T('Fecha del mundo al terminar: la del reloj'));}}
      if(it.tipo==='evento'){if(t.dataset.cpf==='campos.sesion'){it.campos.escena='';const x=det.querySelector('.cpevesc');if(x)x.outerHTML=cpEvEscSel(it);}cpEvVisRefresca(it);}}
    else if(t.dataset.cpfmp)cpFmRevisa(it);
    else if(t.dataset.cpck){const [f,n,w]=t.dataset.cpck.split(':'),r=it.campos[f]?.[+n];if(r){if(w==='ok')r.ok=t.checked;else r.t=t.value;it.editado=Date.now();cpSoon();if(it.tipo==='sesion')cpPlanCuentasPinta(it);}}
    else if(t.dataset.cpesc){const [n,f]=t.dataset.cpesc.split(':'),r=it.campos.escenas?.[+n];if(r){
      r[f]=(f==='ok'||f==='pub')?t.checked:t.value;it.editado=Date.now();cpSoon();
      const d=t.closest('details');if(d){d.classList.toggle('hecha',!!r.ok);d.dataset.t=r.tipo||'';const tp=d.querySelector('.esctipo'),pb=d.querySelector('.escpub');tp.textContent=escTipoL(r.tipo);tp.hidden=!r.tipo;pb.hidden=!r.pub;}}}
    else if(t.dataset.cpst){const st=it.campos.stats=it.campos.stats&&typeof it.campos.stats==='object'?it.campos.stats:{};st.ab=Array.isArray(st.ab)?st.ab:[null,null,null,null,null,null];
      const k=t.dataset.cpst,val=t.type==='number'?(t.value===''?null:+t.value):t.value;
      if(k.startsWith('ab:'))st.ab[+k.slice(3)]=val;else st[k]=val;
      it.editado=Date.now();cpSoon();}
    else if(t.dataset.cpref){const r=it.campos.ref=it.campos.ref&&typeof it.campos.ref==='object'?it.campos.ref:{c:'',n:1,sub:'',car:[null,null,null,null,null,null],hab:'',eq:''};
      r.car=Array.isArray(r.car)?r.car:[null,null,null,null,null,null];
      const k=t.dataset.cpref,v=t.type==='number'?(t.value===''?null:+t.value):t.value;
      if(k.startsWith('car:'))r.car[+k.slice(4)]=v;else if(k==='n')r.n=Math.min(20,Math.max(1,v||1));else if(k==='c'){r.c=v;r.sub='';}else r[k]=v;
      it.editado=Date.now();cpSoon();
      if(k==='c')cpRenderDet();else{const sb=$('#cpref-sb');if(sb&&r.c)sb.innerHTML=cpRefSb(it);}}
    else if(t.dataset.cpinv){const [n,w]=t.dataset.cpinv.split(':'),r=it.campos.inventario?.[+n];if(r){r[w]=t.value;it.editado=Date.now();cpSoon();}}
  });
  det.addEventListener('toggle',e=>{const d=e.target;if(d.classList&&d.classList.contains('esc')&&d.dataset.id){const k=cpSel+':'+d.dataset.id;if(d.open)cpEscAb.add(k);else cpEscAb.delete(k);}},true);   // por id de escena: no salta al reordenar
  det.addEventListener('change',e=>{
    const it=cpGet(cpSel);if(!it)return;const t=e.target;
    if(t.dataset.cpref==='c'){t.dispatchEvent(new Event('input',{bubbles:true}));return;}
    if(t.hasAttribute('data-cpevfin')&&it.tipo==='evento'){   // «Dura más de un día»: abre el fin (empieza en la misma fecha) o lo quita
      if(t.checked){cpEvFinAb.add(it.id);if(!it.campos.fin&&it.campos.fecha)it.campos.fin={...it.campos.fecha};}else{cpEvFinAb.delete(it.id);it.campos.fin=null;}
      it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();cpRenderList();const n=$('#cp-det [data-cpfm="fin"] [data-cpfmp="d"]')||$('#cp-det [data-cpevfin]');if(n)try{n.focus();}catch{}return;}
    if(t.dataset.cpf==='tipo'){
      const n=Notas.norm({...it,tipo:t.value,campos:it.campos});if(!n)return;
      Object.assign(it,n,{id:it.id});it.editado=Date.now();_set_cpDirty(true);cpFlush();location.hash=Notas.href(it);
    }else if(t.dataset.cpf==='visibilidad'){cpRenderList();if(it.tipo in PUBF){cpFlush();cpRenderDet();const s=$('#cp-det [data-cpf="visibilidad"]');if(s)try{s.focus();}catch{}}}   // el bloque «Lo que ven los jugadores» cambia con ella
    else if(it.tipo==='grupo'&&t.dataset.cpf==='campos.estado'){cpFlush();cpRenderDet();const s=$('#cp-det [data-cpf="campos.estado"]');if(s)try{s.focus();}catch{}}   // el destino aparece o se esconde según el estado
    else if(t.id==='cp-encsel'&&t.value){(it.campos.encuentros=it.campos.encuentros||[]).push(t.value);it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();}
    else if((t.dataset.cpesc||'').endsWith(':lugar')){const av=t.closest('.escbody').querySelector('[data-cplugaviso]');if(av)av.innerHTML=cpLugAviso([t.value]);}
    else if(t.dataset.cpescenc&&t.value){const e=it.campos.escenas[+t.dataset.cpescenc];if(e){(e.enc=e.enc||[]).push(t.value);cpEscAb.add(cpEscKey(it,e));it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();}}
    else if(xeEscCambia(t,it)){it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();}   // los mapas de la escena y dónde ocurre cada encuentro
    else if(t.dataset.cpimp&&t.value&&it.tipo==='sesion'){const k=t.dataset.cpimp;if(k!=='pnj'&&k!=='lugares')return;   // Implicados: PNJ y lugares de la sesión (ids de nota)
      const l=it.campos[k]=Array.isArray(it.campos[k])?it.campos[k]:[];if(!l.includes(t.value))l.push(t.value);
      it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();const s=det.querySelector('[data-cpimp="'+k+'"]');if(s)try{s.focus();}catch{}}
    else if(t.id==='cp-mapimg')cpMapImage(t.files[0],it);
    else if(t.id==='cp-img')cpImage(t.files[0],it);
    else if(t.id==='cp-tok')imgReduce(t.files[0],true).then(d=>{if(d){it.tok=d;it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();}});
  });
  det.addEventListener('click',e=>{
    const pn=e.target.closest('.pin');
    if(pn&&!cpPinArm){const it=cpGet(cpSel),q=it&&(it.campos.pines||[])[+pn.dataset.pin],d=q&&Notas.lugarDePin(CP,q);if(d)location.hash=Notas.href(d);return;}
    const mp=e.target.closest('#cp-map img');
    if(mp&&cpPinArm){const it=cpGet(cpSel);if(!it)return;const r=mp.getBoundingClientRect();
      (it.campos.pines=it.campos.pines||[]).push({x:Math.round((e.clientX-r.left)/r.width*1000)/10,y:Math.round((e.clientY-r.top)/r.height*1000)/10,l:cpPinArm,...(d=>d?{id:d.id}:{})(Notas.lugarDePin(CP,{l:cpPinArm}))});
      _set_cpPinArm('');it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();return;}
    const a=e.target.closest('a.wl.nuevo');
    if(a){e.preventDefault();crearNotaDialogo(a.dataset.nuevo).then(it=>{if(it){_set_cpFocus(true);location.hash=Notas.href(it);}});return;}   // un [[enlace]] sin destino: se pregunta el tipo y se crea
  });
}
/* autocompletado de [[enlaces]]: al escribir «[[» se ofrecen los nombres existentes */
let cpAcSt=null;
function cpAcHide(){cpAcSt=null;const u=$('#cp-ac');if(u)u.hidden=true;}
function cpAcShow(ta){
  const u=$('#cp-ac');if(!u)return;
  const before=ta.value.slice(0,ta.selectionStart),m=before.match(/\[\[([^\[\]\n|]*)$/);
  if(!m){cpAcHide();return;}
  const q=m[1].trim().toLowerCase(),list=CP.filter(i=>i.id!==cpSel&&i.nombre&&i.nombre.toLowerCase().includes(q)).slice(0,8);
  if(!list.length){cpAcHide();return;}
  cpAcSt={ta,start:ta.selectionStart-m[1].length,names:list.map(i=>i.nombre),i:0};
  u.innerHTML=list.map((i,n)=>'<li role="option" data-n="'+n+'"'+(n?'':' class="on"')+'><span>'+esc(i.nombre)+'</span><small>'+esc(T(Notas.SING[i.tipo]))+'</small></li>').join('');u.hidden=false;
}
function cpAcPick(n){
  const s=cpAcSt;if(!s)return;const ta=s.ta,name=s.names[n],end=ta.selectionStart;
  ta.value=ta.value.slice(0,s.start)+name+']]'+ta.value.slice(end);
  const p=s.start+name.length+2;ta.setSelectionRange(p,p);cpAcHide();ta.focus();ta.dispatchEvent(new Event('input',{bubbles:true}));
}
{
  const det=$('#cp-det');
  det.addEventListener('keydown',e=>{
    if(!cpAcSt||e.target!==cpAcSt.ta)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const L=cpAcSt.names.length;cpAcSt.i=(cpAcSt.i+(e.key==='ArrowDown'?1:L-1))%L;$('#cp-ac').querySelectorAll('li').forEach((li,n)=>li.classList.toggle('on',n===cpAcSt.i));}
    else if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();cpAcPick(cpAcSt.i);}
    else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cpAcHide();}
  });
  det.addEventListener('mousedown',e=>{const li=e.target.closest('#cp-ac li');if(li){e.preventDefault();cpAcPick(+li.dataset.n);}});
  det.addEventListener('input',e=>{if(e.target.dataset.cpf==='texto')cpAcShow(e.target);});
  det.addEventListener('focusout',e=>{if(e.target.dataset?.cpf==='texto')setTimeout(cpAcHide,150);});
}
$('#cp-q').addEventListener('input',e=>{_set_cpQ(e.target.value.trim());cpRenderList();cpRenderTabs(cpTipo,cpQ);});

export {cpEvEstado,cpEvLimite,cpEvVisHTML,cpEvVisRefresca,cpEvFinAb,cpEvEscSel,cpEvento,cpEvAyuda,cpFmSesion,CPFM_PAR,cpFmRevisa,cpFmReloj,cpFmQuita,cpEvDesdeEscena,JUEGO_ADD,juegoPasos,juegoPaso,juegoVuelta,juegoLeer,cpJuego,juegoNpj,JN_TIPOS,juegoNotasPJ,juegoNotaPJ,juegoAct,cpTabCuerpo,gcVistaPrevia,cpIniciaHTML,cpRenderDet,cpCrHtml,cpCrN,cpCrOptions,cpNew,cpSet,imgReduce,cpTokBox,imgComprimir,cpImage,cpAcSt,cpAcHide,cpAcShow,cpAcPick};
