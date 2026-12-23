import './combate-acciones.js';
import {$,esc,ic,uid} from '../nucleo/utilidades-iniciales.js';
import {save,state,undoStack} from './estado-combate.js';
import {commit,esPer,fac,fixOrder,ganchos,get,log,next,prev,toast,undoLbls} from './combate.js';
import {cbIr,cbOn,cbPag,cbPinta,render} from './combate-render.js';
import {mesaEst,mesaIni,mesaIniData,mesaVent} from '../mesa/mesa-estudio.js';
import {armed,undo} from './combate-acciones.js';
import {esJug} from '../nucleo/jugador.js';
import {PRESETS,presetsIndividuales} from '../compendio/conjuros-datos.js';
import {cTpl,safe} from '../compendio/bestiario-datos.js';
import {cpRenderTabs,epRender} from '../campana/campana.js';   // va después en la cadena: solo se usa al retomar
import {loadEncounter} from '../campana/grupos-campana.js';
import {partidasPendientes,partidaRetomar} from './partida-encuentro.js';   // va después en la cadena (js/main.js), pero ya está en la pila al evaluar este: solo se usa al pulsar o pintar
import {mesaEnvia,mesaMedida} from '../mesa/mesa-envio.js';
/* ---------- varios mapas tácticos (A2: sin interfaz todavía; la tira de pestañas de A3 usa estas funciones) ----------
   Enfocar no es un paso deshacible; crear, renombrar, mover y cerrar pasan por commit (un movimiento entre mapas tácticos se deshace entero). */
const mtExiste=id=>state.mapasTacticos.some(m=>m.id===id);
const mtNombre=id=>(state.mapasTacticos.find(m=>m.id===id)||{}).nombre||'';
const mtD=id=>id===state.mapaFoco?state:state.mapasDormidos[id];   // los datos de un mapa táctico (la raíz si está en foco)
// apunta en el registro de cualquier mapa táctico (el que está en foco, con log() de siempre)
function mtLog(id,msg){if(id===state.mapaFoco){log(msg);return;}const d=mtD(id);if(!d)return;d.log.unshift({r:d.active?d.round:0,msg,round:false});d.log=d.log.slice(0,1000);}
function mtEnfocar(id){
  if(id===state.mapaFoco||!mtExiste(id))return false;
  if(state.ev&&state.ev.reloj&&state.ev.reloj.corre)state.ev=Eventos.pausar(state.ev,Date.now());   // el reloj de eventos del que sale se para y no vuelve a correr solo
  if(!MapasTacticos.enfocar(state,id).ok)return false;
  fixOrder();save();render();return true;
}
/* tipo 'persecucion': el mapa nace con su persecución vacía (js/combate/persecucion-core.js) */
function mtCrear(nombre,tipo='combate'){
  if(state.mapasTacticos.length>=MapasTacticos.MAX_MAPAS)return {ok:false,error:'demasiados mapas'};
  let r;commit(()=>{r=MapasTacticos.crear(state,{tipo,nombre});if(r.ok&&tipo==='persecucion')mtD(r.id).persecucion=Persecucion.vacia();},tipo==='persecucion'?'Nueva persecución':'Nuevo mapa táctico');return r;
}
function mtRenombrar(id,nombre){
  const n=String(nombre??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim(),viejo=mtNombre(id);
  if(!mtExiste(id))return {ok:false,error:'mapa inexistente'};if(!n)return {ok:false,error:'nombre vacío'};
  let r;commit(()=>{r=MapasTacticos.renombrar(state,id,n);},`«${viejo}» pasa a llamarse «${n.slice(0,60)}»`);return r;
}
function mtMover(desde,hasta,ids){
  if(desde===hasta||!mtExiste(desde)||!mtExiste(hasta))return {ok:false,error:'mapa no válido'};
  const cs=(mtD(desde).creatures||[]).filter(c=>Array.isArray(ids)&&ids.includes(c.id));if(!cs.length)return {ok:false,error:'sin criaturas'};
  const de=mtNombre(desde),a=mtNombre(hasta);let r;
  commit(()=>{r=MapasTacticos.mover(state,{desde,hasta,ids});
    if(r.ok&&ganchos.quita)ganchos.quita(desde,r.movidos);   // si el origen es una persecución, los que se van dejan de ser participantes
    for(const c of cs)if(r.ok&&r.movidos.includes(c.id)){mtLog(desde,`${c.name} pasa a «${a}»`);mtLog(hasta,`${c.name} llega desde «${de}»`);}},
    cs.length===1?`${cs[0].name} pasa a «${a}»`:`${cs.length} criaturas pasan a «${a}»`);
  return r;
}
function mtCerrar(id,destino){
  if(!mtExiste(id))return {ok:false,error:'mapa inexistente'};if(state.mapasTacticos.length<2)return {ok:false,error:'es el único mapa'};
  if(destino!=null&&(destino===id||!mtExiste(destino)))return {ok:false,error:'destino no válido'};
  const nom=mtNombre(id),cs=[...mtD(id).creatures];let r;
  commit(()=>{r=MapasTacticos.cerrar(state,id,{destino});
    if(r.ok&&destino!=null)for(const c of cs)if(r.movidos.includes(c.id))mtLog(destino,`${c.name} llega desde «${nom}»`);},`Cerrar «${nom}»`);
  return r;
}
/* ---------- ajuste de mesa por mapa táctico (A4) ----------
   «sigue» (por defecto): las ventanas de mesa muestran el combate en foco. «fija»: el orden de ese mapa va solo a su ventana (1 a 8) aunque el foco esté en otro mapa
   y siga llegando mientras su combate cambie, esté dormido o no; ningún otro mapa pisa esa ventana. Una ventana, un solo mapa (la ocupada no se ofrece: hay que soltarla en el otro mapa).
   Solo en la app de escritorio: la web no tiene ventana de mesa. mtMesaSync (desde render) lo envía todo; cerrar el mapa, volver a «sigue» o deshacer sueltan la ventana. */
const MT_SIN_MESA='La ventana de mesa solo existe en la app de escritorio';
var mesaFija={},mesaFijaUlt={};   /* por ventana: qué mapa la tenía fijada y si su combate estaba en curso · último mensaje enviado (para no repetirlo) */
const mtMesaOk=()=>!!(window.__AppShell&&window.__AppShell.mesa);
function mtFijaDe(n){return state.mapasTacticos.find(m=>m.mesa==='fija'&&m.ventana===n)||null;}
function mtFijaId(n){const m=mtFijaDe(n);return m?m.id:undefined;}
function mtVentanasFijas(){return [...new Set(state.mapasTacticos.filter(m=>m.mesa==='fija').map(m=>m.ventana))].sort((a,b)=>a-b);}
function mtFocoFijo(){const m=state.mapasTacticos.find(x=>x.id===state.mapaFoco);return !!m&&m.mesa==='fija';}
/* envía el orden de un mapa fijo a su ventana (solo a ella). Sin «abrir» solo si la ventana está abierta y enseña el orden o una escena (nunca pisa una imagen ni abre la ventana) */
function mesaFijaEnvia(id,abrir,forzar){
  const S=window.__AppShell,m=state.mapasTacticos.find(x=>x.id===id);
  if(!S||!S.mesa||!m||m.mesa!=='fija'||!mtD(id))return false;
  const n=m.ventana,v=mesaVent(n);
  if(!abrir&&!(v.abierta&&(v.que==='iniciativa'||v.que==='escena')))return false;
  if(!abrir&&n===1&&mesaEst.congelado)return false;
  const msg={...mesaIniData(id),abrir:!!abrir,ventana:n},j=JSON.stringify(msg);
  if(!abrir&&!forzar&&mesaFijaUlt[n]===j)return false;
  mesaFijaUlt[n]=j;
  if(abrir){v.que='iniciativa';if(n===1)mesaEst.congelado=false;}
  mesaEnvia(msg);return true;
}
/* suelta una ventana que ya no tiene mapa fijo: si enseñaba su orden, se limpia solo ella (salvo la 1 cuando «Mesa» sigue al foco: ese orden vuelve a ser el del foco) */
function mtMesaSuelta(n){
  const v=mesaVent(n);delete mesaFijaUlt[n];
  if(v.abierta&&v.que==='iniciativa'&&!(n===1&&mesaIni)){v.que='nada';mesaEnvia({tipo:'limpiar',ventana:n});}
}
/* pone al día todas las ventanas fijas: orden de cada mapa fijo (en foco o dormido), limpieza al terminar su combate y liberación de las que ya no tienen mapa */
function mtMesaSync(){
  if(!mtMesaOk())return;
  const fj=state.mapasTacticos.filter(m=>m.mesa==='fija');
  for(const k of Object.keys(mesaFija)){const n=+k;if(!fj.some(m=>m.ventana===n&&m.id===mesaFija[k].id)){delete mesaFija[k];mtMesaSuelta(n);}}
  for(const m of fj){
    const n=m.ventana,act=!!mtD(m.id).active,prev=mesaFija[n],v=mesaVent(n);
    mesaFija[n]={id:m.id,act};
    if(prev&&prev.id===m.id&&prev.act&&!act&&v.que==='iniciativa'){v.que='nada';delete mesaFijaUlt[n];mesaEnvia({tipo:'limpiar',ventana:n});continue;}   /* terminó su combate: se limpia solo su ventana */
    mesaFijaEnvia(m.id,false);
  }
}
/* ventanas que se abren o se cierran: una cerrada olvida lo enviado; una recién abierta con mapa fijo muestra su orden (la página tarda un momento en estar lista) */
function mtMesaEstado(antes,ids){
  for(const n of antes)if(!ids.includes(n))delete mesaFijaUlt[n];
  const nuevas=ids.filter(n=>!antes.includes(n)&&mtFijaDe(n));
  if(nuevas.length)setTimeout(()=>{for(const n of nuevas){const m=mtFijaDe(n),v=mesaVent(n);if(!m||!v.abierta)continue;if(v.que==='nada')v.que='iniciativa';mesaFijaEnvia(m.id,false,true);}},700);
}
function mtMesaAjusta(id,mesa,ventana){
  const m=state.mapasTacticos.find(x=>x.id===id);if(!m)return {ok:false,error:'mapa inexistente'};
  if(!mtMesaOk())return {ok:false,error:MT_SIN_MESA};
  if(mesa!=='sigue'&&mesa!=='fija')return {ok:false,error:'ajuste no válido'};
  if(mesa==='fija'){
    if(!(Number.isInteger(ventana)&&ventana>=1&&ventana<=8))return {ok:false,error:'ventana no válida'};
    const o=state.mapasTacticos.find(x=>x.id!==id&&x.mesa==='fija'&&x.ventana===ventana);if(o)return {ok:false,error:'ventana ocupada',por:o.id};}
  if(m.mesa===mesa&&(mesa==='sigue'||m.ventana===ventana))return {ok:true,cambiado:false};
  const nom=m.nombre;let r;
  commit(()=>{r=MapasTacticos.ajustarMesa(state,id,{mesa,ventana});},mesa==='fija'?`«${nom}» fija en la ventana ${ventana}`:`«${nom}» vuelve a seguir al foco`);
  if(r.ok&&mesa==='fija'){const v=mesaVent(ventana);if(v.abierta&&v.que==='nada')v.que='iniciativa';mesaFijaEnvia(id,false,true);}   /* al fijar, su ventana recibe el orden */
  return r;
}
function mtMesaHaz(id,mesa,ventana){
  const nom=mtNombre(id),r=mtMesaAjusta(id,mesa,ventana);
  if(!r.ok){toast(r.error==='ventana ocupada'?`La ventana ${ventana} ya la tiene fijada «${mtNombre(r.por)}»`:'No se ha podido cambiar el ajuste de mesa');return;}
  if(r.cambiado===false)return;
  mtFocoTab();
  const msg=mesa==='fija'?`«${nom}» queda fija en la ventana ${ventana}`+((mesaEst.abiertas||[]).includes(ventana)?'':' (la ventana está cerrada: se abre con «Mesa»)'):`«${nom}» vuelve a seguir al foco`;
  mtAnuncia(msg);toast(msg,6000,true);
}
function mtMesaVista(id,op){
  const nom=mtNombre(id);
  commit(()=>{MapasTacticos.ajustarMesaVista(state,id,op);},'nombre' in op?(op.nombre?`La mesa enseña el nombre de «${nom}»`:`La mesa no enseña el nombre de «${nom}»`):'hueco' in op?(op.hueco?`En la mesa, los personajes de «${nom}» son solo su hueco`:`La mesa enseña las fichas de los personajes de «${nom}»`):'real' in op?(op.real?`«${nom}» a tamaño real en la mesa`:`«${nom}» ajustado a la ventana de mesa`):(op.zoom?`La mesa sigue el zoom en «${nom}»`:`La mesa enseña «${nom}» entero`));
}
function mtMesaUI(an){
  const id=state.mapaFoco,m=state.mapasTacticos.find(x=>x.id===id);if(!m)return;
  if(!mtMesaOk()){toast(MT_SIN_MESA);return;}
  const ab=mesaEst.abiertas||[],items=[{t:`${m.mesa==='sigue'?'● ':''}Sigue al foco: las ventanas muestran el combate en foco`,fn:()=>mtMesaHaz(id,'sigue')}];
  for(let n=1;n<=8;n++){
    const o=state.mapasTacticos.find(x=>x.id!==id&&x.mesa==='fija'&&x.ventana===n),es=m.mesa==='fija'&&m.ventana===n;
    items.push({t:`${es?'● ':''}Fija en la ventana ${n}${ab.includes(n)?' (abierta)':''}${o?` · fijada por «${o.nombre}»`:''}`,off:!!o,titulo:o?`La ventana ${n} ya la tiene fijada «${o.nombre}»: suéltala primero en ese mapa`:'',fn:()=>mtMesaHaz(id,'fija',n)});}
  // y lo que enseña la mesa con «Mostrar en la mesa» de la página «Mapa»: el nombre (por defecto, no) y la zona del zoom del máster (por defecto, sí)
  const nom=m.mesaNombre===true,zm=m.mesaZoom!==false,md=mesaMedida(m.mesa==='fija'?m.ventana:1),real=m.mesaReal!==false&&!!(md&&md.cm);
  items.push({t:`${nom?'☑':'☐'} Mostrar el nombre en la mesa`,marcado:nom,titulo:'Encima del mapa, el rótulo «Mapa táctico: nombre»',fn:()=>mtMesaVista(id,{nombre:!nom})},
    {t:`${zm?'☑':'☐'} La mesa sigue mi zoom`,marcado:zm,off:real,titulo:real?'A tamaño real la zona se elige con el marco del tablero':'Con zoom, la mesa enseña la zona del mapa que ves en tu tablero; sin él, el mapa entero',fn:()=>mtMesaVista(id,{zoom:!zm})},
    {t:`${m.mesaPJ!==true?'☑':'☐'} Personajes: solo el hueco de su miniatura`,marcado:m.mesaPJ!==true,titulo:'En la mesa, el sitio de cada personaje queda libre para su miniatura; aquí sigues viendo y moviendo su ficha',fn:()=>mtMesaVista(id,{hueco:m.mesaPJ===true})});
  mtMenuAbre(an,`Mesa de «${m.nombre}»: «sigue» enseña el combate en foco; «fija» ata este mapa a una ventana`,items);
}
function mtMesaBtn(m){
  if(!mtMesaOk())return '';   // la ventana de mesa es de la app: en la web no hay botón (ni aviso de que no lo hay)
  const est=m.mesa==='fija'?`fija en la ventana ${m.ventana}`:'sigue al foco';
  return `<button type="button" class="mtx" data-tac="mesa" aria-label="${esc(`Ajuste de mesa de «${m.nombre}»: ${est}`)}" title="${esc(`Mesa: ${est} (cambiar)`)}">${ic('eye')}</button>`;
}
/* ---------- tira de mapas tácticos (A3, provisional: L la sustituye por las cintas del libro del combate) ----------
   Pestañas (role=tablist), «+ Combate», renombrar, cerrar y mover criaturas. Solo para el máster. Usa mtEnfocar, mtCrear, mtRenombrar, mtMover y mtCerrar. */
let mtTiraH='',mtEditando=null,mtMenuFn=[],mtMenuAn=null,mtMenuRef=null;
const mtEstado=m=>m.tipo==='persecucion'?(m.fase==='turnos'||m.fase==='cuenta0'?`Ronda ${m.ronda}`:m.fase==='alcanzada'?'Alcanzada':m.fase==='terminada'?'Terminada':'Sin empezar'):m.activo?`Ronda ${m.ronda}`:(mtD(m.id)||{}).summary?'Terminado':'Sin empezar';
const mtTab=id=>document.getElementById('mt-t-'+id);
const mtPlural=n=>`${n} ${n===1?'criatura':'criaturas'}`;
function mtFocoTab(){const t=mtTab(state.mapaFoco);if(t)t.focus({preventScroll:true});}
function mtAnuncia(msg){const l=$('#mtlive');if(!l)return;l.textContent='';setTimeout(()=>{l.textContent=msg;},30);}
function mtNombreLibre(tipo='combate'){
  const u=new Set(state.mapasTacticos.map(m=>m.nombre.toLowerCase())),b=tipo==='persecucion'?'Persecución':'Combate';
  if(tipo==='persecucion'&&!u.has(b.toLowerCase()))return b;
  for(let k=2;k<200;k++)if(!u.has(b.toLowerCase()+' '+k))return b+' '+k;
  return b+' '+uid();
}
function mtTira(){
  const bar=$('#mtbar'),lista=$('#mtlist');if(!bar||!lista)return;
  const jug=esJug();bar.hidden=jug;
  if(jug){mtTiraH='';lista.innerHTML='';return;}
  if(mtEditando&&mtExiste(mtEditando))return;   /* renombrando: no se repinta, se perdería lo escrito */
  mtEditando=null;
  const todos=MapasTacticos.resumen(state),md=MapasTacticos.modo(state),exp=md==='explorar',res=todos.filter(m=>MapasTacticos.modo(state,m.id)===md);   // explorando, las pestañas de los mapas que se exploran; en Combate, las demás
  const multi=todos.length>1,lleno=todos.length>=MapasTacticos.MAX_MAPAS,nb=$('#mtnew'),np=$('#mtnewp');
  {const t=nb.querySelector('.mtnw'),x=exp?'Exploración':'Combate';if(t.textContent!==x)t.textContent=x;np.hidden=exp;}
  nb.disabled=lleno;nb.title=lleno?`Ya hay ${todos.length} mapas tácticos, que es el máximo`:exp?'Otro mapa para explorar':'Crea otro mapa táctico (otro combate a la vez) y lo pone en foco';
  np.disabled=lleno;np.title=lleno?`Ya hay ${todos.length} mapas tácticos, que es el máximo`:'Crea una persecución (reglas del DMG 2024) en otro mapa táctico y la pone en foco';
  const h=res.map(m=>{const mm=state.mapasTacticos.find(x=>x.id===m.id)||{},e=(exp?mtPlural(m.n):mtEstado(m))+(mm.mesa==='fija'?` · Ventana ${mm.ventana}`:'');
    return `<span class="mtt${m.enFoco?' on':''}" role="presentation" data-tipo="${m.tipo}"><button type="button" role="tab" id="mt-t-${m.id}" data-tac="tab" data-id="${m.id}" aria-selected="${m.enFoco}" tabindex="${m.enFoco?0:-1}" title="${esc(`${m.nombre} · ${e}${exp?'':' · '+mtPlural(m.n)}`)}"><b class="noi18n">${esc(m.nombre)}</b><small>${e}</small></button>`
      +(m.enFoco?`<button type="button" class="mtx" data-tac="ren" aria-label="Renombrar «${esc(m.nombre)}»" title="Renombrar (doble clic, F2 o Intro sobre la pestaña)">${ic('pencil')}</button>`
        +(multi&&m.tipo!=='persecucion'?mtMesaBtn(mm):'')
        +(multi?`<button type="button" class="mtx" data-tac="cerrar" aria-label="Cerrar «${esc(m.nombre)}»" title="Cerrar este mapa táctico">✕</button>`:''):'')+'</span>';}).join('');
  if(h===mtTiraH)return;
  const act=document.activeElement,had=lista.contains(act),key=had&&act.dataset.tac?{t:act.dataset.tac,id:act.dataset.id||''}:null;
  lista.innerHTML=h;mtTiraH=h;
  if(had)(key&&lista.querySelector(`[data-tac="${key.t}"]${key.id?`[data-id="${key.id}"]`:''}`)||mtTab(state.mapaFoco)||nb).focus({preventScroll:true});
  const t=mtTab(state.mapaFoco),w=t&&t.parentElement;
  if(w&&lista.scrollWidth>lista.clientWidth)lista.scrollLeft=Math.max(0,w.offsetLeft-Math.max(0,(lista.clientWidth-w.offsetWidth)/2));
  if(w&&lista.scrollHeight>lista.clientHeight)lista.scrollTop=Math.max(0,w.offsetTop-lista.offsetTop-Math.max(0,(lista.clientHeight-w.offsetHeight)/2));   /* en columna (desde 900 px): la activa, a la vista */
  {const o=matchMedia('(min-width:900px)').matches?'vertical':'horizontal';if(lista.getAttribute('aria-orientation')!==o)lista.setAttribute('aria-orientation',o);}
}
/* menú pequeño de elección (destino de un movimiento, qué hacer al cerrar): botones, flechas arriba y abajo, Esc cierra */
function mtMenuCierra(volver){
  const m=$('#mtmenu');if(m.hidden)return;
  m.hidden=true;m.innerHTML='';mtMenuFn=[];const r=mtMenuRef;mtMenuAn=null;mtMenuRef=null;
  if(volver&&r){const el=r.el&&r.el.isConnected?r.el:r.act?document.querySelector(`[data-act="${r.act}"]`):r.rowId?document.querySelector(`.row[data-id="${r.rowId}"] [data-tac="${r.tac}"]`):(document.querySelector(`#mtbar [data-tac="${r.tac}"]`)||document.querySelector(`[data-tac="${r.tac}"]`));if(el)el.focus({preventScroll:true});}
}
/* an puede ser null (el menú sale centrado, sin botón al que volver); opc.cancelar cambia el rótulo del último botón */
function mtMenuAbre(an,titulo,items,opc={}){
  const m=$('#mtmenu');
  if(an&&!m.hidden&&mtMenuAn===an){mtMenuCierra(true);return;}
  mtMenuCierra(false);
  mtMenuAn=an;mtMenuRef=an?{tac:an.dataset.tac,act:an.dataset.tac?'':an.dataset.act||'',el:an,rowId:(an.closest('.row')||{dataset:{}}).dataset.id||''}:null;
  mtMenuFn=items.map(x=>x.fn);m.setAttribute('aria-label',titulo);
  m.innerHTML=`<p class="mtq">${esc(titulo)}</p>`+items.map((x,i)=>`<button type="button" class="btn${x.peligro?' danger':''}" data-tac="op" data-i="${i}"${x.confirmar?' data-confirm':''}${x.off?' disabled':''}${x.marcado!=null?` aria-pressed="${!!x.marcado}"`:''}${x.titulo?` title="${esc(x.titulo)}"`:''}>${x.img?`<img src="${esc(x.img)}" alt="">`:''}${esc(x.t)}</button>`).join('')+`<button type="button" class="btn ghost" data-tac="menucancel">${esc(opc.cancelar||'Cancelar')}</button>`;
  m.hidden=false;
  const w=m.offsetWidth,h=m.offsetHeight;
  if(an){const r=an.getBoundingClientRect();
    m.style.left=Math.max(12,Math.min(r.left,innerWidth-w-12))+'px';
    m.style.top=(r.bottom+8+h<=innerHeight-8?r.bottom+8:Math.max(8,r.top-h-8))+'px';}
  else{m.style.left=Math.max(12,(innerWidth-w)/2)+'px';m.style.top=Math.max(8,(innerHeight-h)/3)+'px';}
  const p=m.querySelector('button:not(:disabled)');if(p)p.focus({preventScroll:true});
}
/* ---------- retomar un combate sin terminar (tanda 2): portada y lista del mapa vacío (data-act="retomar") y menú de mtEncElegir ----------
   Las partidas que ya tiene abiertas un mapa de aquí no cuentan: ya están en su pestaña. De la más reciente a la más antigua. Sin partida-encuentro.js
   evaluado todavía (un render temprano), ninguna. */
function mtPartidas(){
  try{const aqui=new Set(state.mapasTacticos.map(m=>m.encId).filter(Boolean));
    return partidasPendientes().filter(x=>x.resumen&&!aqui.has(x.preset.id)).sort((a,b)=>(b.resumen.ts||0)-(a.resumen.ts||0));}
  catch{return [];}
}
const mtEsPer=x=>x.resumen.tipo==='persecucion';
const mtPartidaNom=x=>x.resumen.nombre||x.preset.n||(mtEsPer(x)?'Persecución':'Combate');
const mtPartidaTxt=x=>mtEsPer(x)?`Persecución «${mtPartidaNom(x)}» · ronda ${x.resumen.ronda} · ${x.resumen.criaturas} ${x.resumen.criaturas===1?'participante':'participantes'}`:`«${mtPartidaNom(x)}» · ronda ${x.resumen.ronda} · ${mtPlural(x.resumen.criaturas)}`;
/* retoma una partida y lo cuenta; fin(): tras un retomar que deja paso de deshacer (para juntarlo con el de crear o vaciar el combate) */
function mtRetomar(x,fin){
  const nom=mtPartidaNom(x),u0=undoStack.length,r=partidaRetomar(x.preset.id);
  if(!r.ok){const m={sin_hueco:`Ya hay ${state.mapasTacticos.length} mapas tácticos, que es el máximo`,sin_criaturas:'Todas las criaturas de esa partida ya están en otro mapa',sin_partida:'Esa partida ya no existe',sin_encuentro:'Esa partida ya no existe'}[r.motivo];if(m)toast(m,5000);return r;}
  const hecho=undoStack.length>u0,d=r.descartadas||0;if(hecho&&fin)fin();
  if(r.adoptado){const v=$('#view-encuentros');if(v&&!v.hidden){epRender();cpRenderTabs('encuentros',false);}}   // un individual adoptado pasa a la campaña: la lista de Encuentros cambia
  mtFocoTab();mtAnuncia(`«${nom}» retomado en «${mtNombre(state.mapaFoco)}»`);
  toast(`«${nom}» retomado`+(d?`. ${d===1?'1 criatura no se ha traído porque ya está':`${d} criaturas no se han traído porque ya están`} en otro mapa`:''),d?8000:6000,hecho);
  return r;
}
/* «Retomar»: ninguna partida, un aviso; una, se retoma; varias, menú para elegir */
function mtRetomarElegir(an){
  if(esJug())return false;
  if(an&&!an.getClientRects().length)an=null;
  const pts=mtPartidas();
  if(!pts.length){toast('No hay combates sin terminar');return false;}
  if(pts.length===1){mtRetomar(pts[0]);return true;}
  mtMenuAbre(an,'¿Qué combate retomas?',pts.map(x=>({t:mtPartidaTxt(x),fn:()=>mtRetomar(x)})),{cancelar:'Cancelar'});
  return true;
}
/* Encuentros guardados al empezar un combate nuevo: solo si hay alguno. «nuevo» (combate recién creado o vaciado): el último botón es
   «Empezar vacío» y cargar uno deja un solo paso de deshacer (el de antes de crear el combate). Sin «nuevo» (botón del combate vacío o de la barra) es «Cancelar».
   Sin encuentros guardados, «nuevo» (aparece solo al crear el combate) no pregunta nada; con el botón, el menú lo dice y ofrece ir a crearlos.
   Las partidas sin terminar van primero («▶ Retomar…»); los encuentros temporales (auto) con partida no se ofrecen para cargar, solo para retomar.
   Tras las plantillas de la campaña, las individuales (presetsIndividuales: las de «local» vistas desde otra campaña), con la misma regla. */
function mtEncElegir(an,{nuevo=false}={}){
  if(esJug())return false;
  if(an&&!an.getClientRects().length)an=null;   /* anclado a un botón que no se ve: sale centrado */
  const pts=mtPartidas(),plant=PRESETS.filter(p=>p&&!(p.auto&&p.partida));
  let ind=[];try{ind=presetsIndividuales().filter(p=>!(p.auto&&p.partida)&&!PRESETS.some(x=>x&&x.id===p.id));}catch{}
  if(!pts.length&&!plant.length&&!ind.length){
    if(nuevo)return false;
    mtMenuAbre(an,'Todavía no hay encuentros guardados. Puedes prepararlos en La Crónica (pestaña «Encuentros») o guardar este combate en la página «Encuentros» del libro.',[{t:'Ir a los encuentros de La Crónica',fn:()=>{location.hash='campana/encuentros';}}],{cancelar:'Cerrar'});
    return true;
  }
  const n0=undoStack.length;
  const uno=lbl=>{if(nuevo&&n0>0&&undoStack.length===n0+1){undoStack.pop();undoLbls.pop();undoLbls[undoLbls.length-1]=lbl;}};   /* crear/vaciar y cargar (o retomar): un solo deshacer */
  const items=[...pts.map(x=>({t:`▶ Retomar ${mtPartidaTxt(x)}`,fn:()=>mtRetomar(x,()=>uno(`Retomar «${mtPartidaNom(x)}»`))})),
    ...plant.map(p=>({t:`${p.n} · ${mtPlural(p.items.length)}`,fn:()=>{loadEncounter(p,{replace:false,fin:()=>uno(`Cargar «${p.n}»`)});}})),
    ...ind.map(p=>({t:`«${p.n}» · ${mtPlural(p.items.length)} · individual`,fn:()=>{loadEncounter(p,{replace:false,fin:()=>uno(`Cargar «${p.n}»`)});}}))];
  mtMenuAbre(an,'¿Cargar un encuentro guardado?',items,nuevo?{cancelar:'Empezar vacío'}:{});
  return true;
}
function mtNuevoUI(){
  if(state.mapasTacticos.length>=MapasTacticos.MAX_MAPAS){toast(`Ya hay ${state.mapasTacticos.length} mapas tácticos, que es el máximo`);return;}
  if(MapasTacticos.modo(state)==='explorar'){if(ganchos.explorarNuevo)ganchos.explorarNuevo();return;}
  const r=mtCrear(mtNombreLibre());if(!r.ok){toast('No se ha podido crear otro mapa táctico');return;}
  mtEnfocar(r.id);mtFocoTab();mtAnuncia(`Mapa táctico «${mtNombre(r.id)}» creado y en foco`);
  toast(`«${mtNombre(r.id)}» creado`,6000,true);
  mtEncElegir($('#mtbar [data-tac="nuevo"]'),{nuevo:true});
}
/* «+ Persecución» de las cintas: un mapa táctico nuevo de tipo persecución, en foco */
function mtNuevoPerUI(){
  if(state.mapasTacticos.length>=MapasTacticos.MAX_MAPAS){toast(`Ya hay ${state.mapasTacticos.length} mapas tácticos, que es el máximo`);return;}
  const r=mtCrear(mtNombreLibre('persecucion'),'persecucion');if(!r.ok){toast('No se ha podido crear la persecución');return;}
  mtEnfocar(r.id);mtFocoTab();mtAnuncia(`Persecución «${mtNombre(r.id)}» creada y en foco`);
  toast(`«${mtNombre(r.id)}» creada: añade presas y perseguidores`,6000,true);
}
/* «Crear persecución» de la entrada del mapa vacío del libro: este mismo mapa (vacío) pasa a ser una persecución */
function mtPerAqui(){
  if(esJug())return;
  const id=state.mapaFoco;
  if(state.creatures.length||state.active||(state.huidas&&state.huidas.length)){toast('Solo un mapa táctico vacío se convierte en persecución: crea una nueva con «+ Persecución»');return;}
  let r;commit(()=>{r=MapasTacticos.cambiarTipo(state,id,'persecucion');if(r.ok&&!state.persecucion)state.persecucion=Persecucion.vacia();},'Crear persecución');
  if(!r.ok){toast('No se ha podido crear la persecución');return;}
  mtFocoTab();mtAnuncia(`«${mtNombre(id)}» es ahora una persecución`);toast(`«${mtNombre(id)}» es ahora una persecución: añade presas y perseguidores`,6000,true);
}
function mtRenombrarUI(){
  const id=state.mapaFoco,w=mtTab(id)&&mtTab(id).parentElement;if(!w||mtEditando)return;
  const viejo=mtNombre(id);mtEditando=id;
  w.innerHTML=`<input type="text" class="mtin noi18n" maxlength="60" value="${esc(viejo)}" aria-label="Nombre del mapa táctico">`;
  const inp=w.firstElementChild;let fin=false;
  const cierra=(guardar,foco)=>{if(fin)return;fin=true;const v=inp.value.trim();mtEditando=null;mtTiraH='';
    if(guardar&&v&&v!==viejo&&mtRenombrar(id,v).ok){toast(`«${viejo}» pasa a llamarse «${mtNombre(id)}»`,6000,true);}else mtTira();
    if(foco)mtFocoTab();};
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();cierra(true,true);}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cierra(false,true);}});
  inp.addEventListener('blur',()=>cierra(true,false));
  inp.focus();inp.select();
}
function mtCerrarHaz(id,destino){
  const nom=mtNombre(id),n=mtD(id).creatures.length+(mtD(id).huidas||[]).length,dn=destino?mtNombre(destino):'';
  const r=mtCerrar(id,destino);if(!r.ok){toast(`No se ha podido cerrar «${nom}»`);return;}
  mtFocoTab();mtAnuncia(`Mapa táctico «${nom}» cerrado; en foco «${mtNombre(state.mapaFoco)}»`);
  toast(destino?`«${nom}» cerrado: ${mtPlural(n)} ${n===1?'pasa':'pasan'} a «${dn}»`:`«${nom}» cerrado`+(n?` y ${mtPlural(n)} ${n===1?'descartada':'descartadas'}`:''),6000,true);
}
function mtCerrarUI(an){
  const id=state.mapaFoco,nom=mtNombre(id),n=state.creatures.length+(state.huidas||[]).length,otros=state.mapasTacticos.filter(m=>m.id!==id);
  if(!otros.length)return;
  if(!n){mtCerrarHaz(id,null);return;}
  const items=otros.map(m=>({t:`Moverlas a «${m.nombre}»`,fn:()=>mtCerrarHaz(id,m.id)}));
  items.push({t:`Descartarlas y cerrar «${nom}»`,peligro:true,confirmar:true,fn:()=>mtCerrarHaz(id,null)});
  mtMenuAbre(an,`«${nom}» tiene ${mtPlural(n)}. ¿Qué hago con ellas al cerrarlo?`,items);
}
function mtMoverHaz(ids,hasta){
  const desde=state.mapaFoco,cs=state.creatures.filter(c=>ids.includes(c.id));if(!cs.length)return;
  let id=hasta;const nuevo=id==null;
  if(nuevo){const r=mtCrear(mtNombreLibre());if(!r.ok){toast('No se ha podido crear otro mapa táctico');return;}id=r.id;}
  const a=mtNombre(id),r=mtMover(desde,id,ids);
  if(!r.ok||!r.movidos.length){toast('No se ha podido mover');return;}
  const msg=r.movidos.length===1?`${cs.find(c=>c.id===r.movidos[0]).name} pasa a «${a}»`:`${r.movidos.length} criaturas pasan a «${a}»`;
  /* crear y mover son dos pasos de commit: se queda la instantánea de antes de crear, para deshacer de una vez */
  if(nuevo&&undoStack.length>1){undoStack.pop();undoLbls.pop();undoLbls[undoLbls.length-1]=msg;}
  if(state.expanded&&ids.includes(state.expanded)){state.expanded=null;save();render();}
  mtFocoTab();toast(msg+(nuevo?' (mapa nuevo)':''),6000,true);
}
function mtMoverMenu(an,ids,titulo){
  const desde=state.mapaFoco,res=MapasTacticos.resumen(state),lleno=res.length>=MapasTacticos.MAX_MAPAS;
  const items=res.filter(m=>m.id!==desde).map(m=>({t:`«${m.nombre}» · ${mtEstado(m)} · ${mtPlural(m.n)}`,fn:()=>mtMoverHaz(ids,m.id)}));
  items.push({t:`Un mapa táctico nuevo («${mtNombreLibre()}»)`,off:lleno,titulo:lleno?'Ya hay el máximo de mapas tácticos':'',fn:()=>mtMoverHaz(ids,null)});
  mtMenuAbre(an,titulo,items);
}
/* ---------- huida y transiciones entre mapas (tanda D) ----------
   Huye: la criatura sale de la iniciativa del combate sin contarse como caída ni derrotada y queda en `state.huidas` (con su marca «huyó» y la ronda), anotada en el registro (y,
   por él, en La Crónica); puede volver al combate o llevarse a otro mapa. Pasar por una salida del mapa (página «Mapa») o «Seguir a…» otra criatura lleva a las criaturas al mapa de destino
   como «mover» (PG, estados, iniciativa y su orden relativo) y las coloca en su cuadrícula. Cada acción es un solo paso de deshacer; todo pasa por MapasTacticos (puro). */
const TAM_CAS={Tiny:1,Small:1,Medium:1,Large:2,Huge:3,Gargantuan:4,T:1,S:1,M:1,L:2,H:3,G:4};   // huella en casillas por tamaño de la criatura
const mtTam=c=>{if(c&&c.mnt)return c.mnt.tam;const m=cTpl(c);return TAM_CAS[m&&m.sz]||1;};
/* ¿lleva su nombre debajo la ficha de `c` en el mapa `m`? En el tablero y en la mesa vale lo mismo; con el modo seguro, solo los personajes */
const mtVeNombre=(m,c)=>(!safe()||isPC(c))&&MapasTacticos.verNombre(m,c,isPC(c));
const colLetra=n=>{let s='';for(n++;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s;};
const mtCoord=(x,y)=>colLetra(x)+(y+1);   // la casilla (0, 0) es «A1»
const mtSalidas=()=>(state.mapa&&state.mapa.salidas)||[];
function mtHuir(ids){
  if(esJug()||esPer())return {ok:false};
  const cs=state.creatures.filter(c=>ids.includes(c.id));if(!cs.length)return {ok:false};
  let r;
  commit(()=>{r=MapasTacticos.huir(state,{mapa:state.mapaFoco,ids});
    for(const c of cs)if(r.ok&&r.huidos.includes(c.id))log(`${c.name} huye del combate`);},
    cs.length===1?`${cs[0].name} huye del combate`:`${cs.length} criaturas huyen del combate`);
  if(r.ok&&r.huidos.length){mtFocoTab();toast(cs.length===1?`${cs[0].name} huye del combate`:`${r.huidos.length} criaturas huyen del combate`,6000,true);}
  return r;
}
/* Pasa criaturas del mapa en foco a otro: por una salida (`salida`, su id; con `huye` es una huida por ella), o a `hasta` («Seguir a…»: `sigue` es la criatura a la que siguen y `cerca`, su casilla) */
function mtPasar(ids,{salida=null,hasta=null,huye=false,sigue=null,cerca}={}){
  if(esJug())return {ok:false};
  const desde=state.mapaFoco,sal=salida?mtSalidas().find(x=>x.id===salida):null;
  const cs=state.creatures.filter(c=>ids.includes(c.id));
  if(!cs.length||(salida&&!sal))return {ok:false,error:'sin criaturas o salida'};
  const dest=sal?sal.destino:hasta,de=mtNombre(desde),a=mtNombre(dest),por=sal&&sal.nombre?` por «${sal.nombre}»`:'',quien=sigue?` siguiendo a ${sigue}`:'';
  let r;
  commit(()=>{r=MapasTacticos.pasar(state,{desde,salida,hasta,ids,tamDe:mtTam,cerca});
    if(!r.ok)return;
    if(ganchos.quita)ganchos.quita(desde,r.movidos);   // si el origen es una persecución, los que se van dejan de ser participantes
    if(state.expanded&&r.movidos.includes(state.expanded))state.expanded=null;
    for(const c of cs)if(r.movidos.includes(c.id)){
      mtLog(desde,huye?`${c.name} huye${por} hacia «${a}»`:`${c.name} pasa a «${a}»${por}${quien}`);
      mtLog(dest,huye?`${c.name} llega huyendo desde «${de}»${por}`:`${c.name} llega desde «${de}»${por}${quien}`);}},
    cs.length===1?`${cs[0].name} ${huye?'huye':'pasa'} a «${a}»`:`${cs.length} criaturas ${huye?'huyen':'pasan'} a «${a}»`);
  if(!r.ok||!r.movidos.length){toast('No se ha podido pasar');return r;}
  const m=r.movidos.length,n=m===1?cs.find(c=>c.id===r.movidos[0]).name:`${m} criaturas`;
  mtFocoTab();
  toast(`${n} ${huye?(m===1?'huye':'huyen'):(m===1?'pasa':'pasan')} a «${a}»${por}`+(r.sinSitio.length?`. No había sitio libre para ${r.sinSitio.length===1?'una':r.sinSitio.length} en su cuadrícula: quedan sin casilla`:''),r.sinSitio.length?8000:6000,true);
  return r;
}
// «Seguir a…»: elige a quién (en otro mapa) y las criaturas pasan a su mapa, junto a él si el mapa tiene cuadrícula
function mtSeguirMenu(an,ids){
  const desde=state.mapaFoco,otros=state.mapasTacticos.filter(m=>m.id!==desde).map(m=>({m,cs:mtD(m.id).creatures||[]})).filter(x=>x.cs.length);
  if(!otros.length){toast('No hay criaturas en otros mapas tácticos a las que seguir');return;}
  const sigue=(m,c)=>mtPasar(ids,{hasta:m.id,sigue:c.name,cerca:c.pos&&mtD(m.id).mapa?c.pos:undefined});
  const lista=({m,cs})=>mtMenuAbre(otros.length>1?null:an,`Seguir a… (en «${m.nombre}»)`,cs.slice(0,24).map(c=>({t:`${c.name}${c.pos?' · '+mtCoord(c.pos.x,c.pos.y):''}`,fn:()=>sigue(m,c)})));
  if(otros.length===1)lista(otros[0]);
  else mtMenuAbre(an,'¿En qué mapa está a quien sigue?',otros.map(o=>({t:`«${o.m.nombre}» · ${mtPlural(o.cs.length)}`,fn:()=>lista(o)})));
}
// «Por una salida…» de la fila: pasa por una salida del mapa o huye por ella
function mtSalidaMenu(an,id){
  const c=get(id);if(!c)return;
  const items=[];
  for(const e of mtSalidas()){const t=`«${e.nombre||'Salida'}» → «${mtNombre(e.destino)}»`;
    items.push({t:`Pasa por ${t}`,fn:()=>mtPasar([id],{salida:e.id})},{t:`Huye por ${t}`,fn:()=>mtPasar([id],{salida:e.id,huye:true})});}
  if(!items.length){toast('Este mapa no tiene salidas: se definen en la página «Mapa»');return;}
  mtMenuAbre(an,`${c.name}: ¿por qué salida?`,items);
}
/* las que huyeron: vuelven al combate, pasan a otro mapa (o a uno nuevo) o se descartan */
function mtReaparecer(ids,destino){
  if(esJug()||esPer())return {ok:false};
  const desde=state.mapaFoco,hu=(state.huidas||[]).filter(c=>ids.includes(c.id));if(!hu.length)return {ok:false};
  const nuevo=destino&&typeof destino==='object'?destino.nuevo:null;let hasta=nuevo?null:destino||desde;
  if(nuevo&&state.mapasTacticos.length>=MapasTacticos.MAX_MAPAS){toast(`Ya hay ${state.mapasTacticos.length} mapas tácticos, que es el máximo`);return {ok:false};}
  const nom=hu.length===1?hu[0].name:`${hu.length} criaturas`;let r,nombre='';
  commit(()=>{
    if(nuevo){nombre=mtNombreLibre(nuevo);const c=MapasTacticos.crear(state,{tipo:nuevo,nombre});hasta=c.id;if(nuevo==='persecucion')mtD(hasta).persecucion=Persecucion.vacia();}
    r=MapasTacticos.reaparecer(state,{desde,hasta,ids});
    if(!r.ok)return;
    const a=mtNombre(hasta),de=mtNombre(desde);
    for(const c of hu)if(r.reaparecidos.includes(c.id)){
      if(hasta===desde)log(`${c.name} vuelve al combate`);
      else{mtLog(desde,`${c.name} reaparece en «${a}»`);mtLog(hasta,`${c.name} llega desde «${de}»`);}}
    if(hasta!==desde&&mtD(hasta).mapa)MapasTacticos.autoColocar(state,hasta,mtTam,r.reaparecidos);},
    hasta===desde?`${nom} vuelve al combate`:`${nom} reaparece en otro mapa`);
  if(!r.ok||!r.reaparecidos.length){toast('No se ha podido hacer reaparecer');return r;}
  mtFocoTab();
  toast(hasta===desde?`${nom} vuelve al combate`:`${nom} reaparece en «${mtNombre(hasta)}»`,6000,true);
  return r;
}
function mtHuidaMenu(an,ids){
  const desde=state.mapaFoco,res=MapasTacticos.resumen(state),lleno=res.length>=MapasTacticos.MAX_MAPAS;
  const items=res.filter(m=>m.id!==desde).map(m=>({t:`«${m.nombre}» · ${mtEstado(m)} · ${mtPlural(m.n)}`,fn:()=>mtReaparecer(ids,m.id)}));
  items.push({t:`Un mapa táctico nuevo («${mtNombreLibre()}»)`,off:lleno,titulo:lleno?'Ya hay el máximo de mapas tácticos':'',fn:()=>mtReaparecer(ids,{nuevo:'combate'})},
    {t:`Una persecución nueva («${mtNombreLibre('persecucion')}»): la perseguirán desde allí`,off:lleno,titulo:lleno?'Ya hay el máximo de mapas tácticos':'',fn:()=>mtReaparecer(ids,{nuevo:'persecucion'})});
  mtMenuAbre(an,ids.length===1?`Llevar a ${((state.huidas||[]).find(c=>c.id===ids[0])||{}).name||'la criatura'} a…`:`Llevar ${ids.length} criaturas a…`,items);
}
function mtHuidaDescartar(ids){
  const hu=(state.huidas||[]).filter(c=>ids.includes(c.id));if(!hu.length)return;
  commit(()=>{MapasTacticos.descartarHuidas(state,{mapa:state.mapaFoco,ids});for(const c of hu)log(`${c.name} deja el combate para siempre`);},
    hu.length===1?`Descartar a ${hu[0].name}`:`Descartar a ${hu.length} criaturas`);
  toast(hu.length===1?`${hu[0].name} ya no está en el combate`:`${hu.length} criaturas ya no están en el combate`,6000,true);
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-tac]');if(!b||esJug())return;
  if(!armed(b))return;
  switch(b.dataset.tac){
    case 'tab':{const id=b.dataset.id;if(id!==state.mapaFoco&&mtEnfocar(id))mtAnuncia(`Mapa táctico «${mtNombre(id)}» en foco`);break;}
    case 'nuevo':mtNuevoUI();break;
    case 'nuevaper':mtNuevoPerUI();break;
    case 'perqui':mtPerAqui();break;
    case 'ren':mtRenombrarUI();break;
    case 'cerrar':mtCerrarUI(b);break;
    case 'mesa':mtMesaUI(b);break;
    case 'mover':{const c=get((b.closest('.row')||{dataset:{}}).dataset.id);if(c)mtMoverMenu(b,[c.id],`Mover «${c.name}» a…`);break;}
    case 'bando':{const c=get((b.closest('.row')||{dataset:{}}).dataset.id);if(!c)break;
      const ids=state.creatures.filter(x=>x.factionId===c.factionId).map(x=>x.id);mtMoverMenu(b,ids,`Mover el bando «${fac(c.factionId).name}» entero (${mtPlural(ids.length)}) a…`);break;}
    case 'huye':{const c=get((b.closest('.row')||{dataset:{}}).dataset.id);if(c)mtHuir([c.id]);break;}
    case 'salir':mtSalidaMenu(b,(b.closest('.row')||{dataset:{}}).dataset.id);break;
    case 'seguir':{const c=get((b.closest('.row')||{dataset:{}}).dataset.id);if(c)mtSeguirMenu(b,[c.id]);break;}
    case 'hreap':{const h=b.closest('[data-hid]');if(h)mtReaparecer([h.dataset.hid]);break;}
    case 'hmapa':{const h=b.closest('[data-hid]');if(h)mtHuidaMenu(b,[h.dataset.hid]);break;}
    case 'hdescarta':{const h=b.closest('[data-hid]');if(h)mtHuidaDescartar([h.dataset.hid]);break;}
    case 'hreaptodas':mtReaparecer((state.huidas||[]).map(c=>c.id));break;
    case 'op':{const f=mtMenuFn[+b.dataset.i];mtMenuCierra(false);if(f)f();break;}
    case 'menucancel':mtMenuCierra(true);break;
  }
});
document.addEventListener('click',e=>{const m=$('#mtmenu');if(m.hidden||e.target.closest('#mtmenu,#cpop')||(mtMenuAn&&mtMenuAn.contains(e.target)))return;mtMenuCierra(false);},true);
$('#mtmenu').addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();mtMenuCierra(true);return;}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){const bs=[...e.currentTarget.querySelectorAll('button:not(:disabled)')];if(!bs.length)return;e.preventDefault();
    bs[(bs.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1)+bs.length)%bs.length].focus({preventScroll:true});}
});
$('#mtlist').addEventListener('keydown',e=>{
  const t=e.target.closest('[role="tab"]');if(!t)return;
  const tabs=[...$('#mtlist').querySelectorAll('[role="tab"]')],i=tabs.indexOf(t);let j=-1;
  if(e.key==='ArrowRight'||e.key==='ArrowDown')j=(i+1)%tabs.length;else if(e.key==='ArrowLeft'||e.key==='ArrowUp')j=(i-1+tabs.length)%tabs.length;   /* ↑/↓ también: desde 900 px las cintas van en columna (B1) */else if(e.key==='Home')j=0;else if(e.key==='End')j=tabs.length-1;
  if(j>=0){e.preventDefault();tabs.forEach((x,k)=>{x.tabIndex=k===j?0:-1;});tabs[j].focus();return;}   /* las flechas solo mueven el foco; Intro o Espacio activa la pestaña */
  if((e.key==='Enter'||e.key==='F2')&&t.getAttribute('aria-selected')==='true'){e.preventDefault();mtRenombrarUI();}
});
$('#mtlist').addEventListener('dblclick',e=>{const t=e.target.closest('[role="tab"]');if(t&&t.getAttribute('aria-selected')==='true')mtRenombrarUI();});
{const cierraMenu=()=>mtMenuCierra($('#mtmenu').contains(document.activeElement));   /* si el foco estaba en el menú, vuelve a quien lo abrió */
  addEventListener('scroll',cierraMenu,{passive:true});addEventListener('resize',cierraMenu);addEventListener('hashchange',cierraMenu);}
$('#next').onclick=next;$('#prev').onclick=prev;$('#undo').onclick=undo;
$('#view').value=document.documentElement.dataset.view||'';
$('#view').addEventListener('change',e=>{const v=e.target.value;if(v)document.documentElement.dataset.view=v;else delete document.documentElement.dataset.view;try{Store.set('combat-view',v);}catch(err){}try{cbPinta();}catch(err){console.warn('cbPinta',err);}});   /* «Registro» (Minimalista) sale o no según la vista */
$('#cfgbtn').addEventListener('click',e=>{if(cbOn){cbIr(cbPag==='opciones'?'iniciativa':'opciones');return;}   /* en el libro, «Ajustes» pasa a la página «Opciones» (y vuelve a la de Iniciativa); el aria-expanded lo pone cbPinta */
  const r=document.documentElement,on=r.dataset.cfg!=='1';if(on)r.dataset.cfg='1';else delete r.dataset.cfg;e.currentTarget.setAttribute('aria-expanded',on);if(on&&!document.documentElement.hasAttribute('data-mesa'))document.querySelector('.cfg').scrollIntoView({behavior:'smooth',block:'start'});});

export {mtTam,mtVeNombre,mtCoord,mtSalidas,mtHuir,mtPasar,mtSeguirMenu,mtSalidaMenu,mtReaparecer,mtHuidaMenu,mtHuidaDescartar,mtNuevoPerUI,mtPerAqui,mtEsPer,mtEncElegir,mtPartidas,mtPartidaNom,mtPartidaTxt,mtRetomar,mtRetomarElegir,mtExiste,mtMesaVista,mtNombre,mtD,mtLog,mtEnfocar,mtCrear,mtRenombrar,mtMover,mtCerrar,MT_SIN_MESA,mesaFija,mesaFijaUlt,mtMesaOk,mtFijaDe,mtFijaId,mtVentanasFijas,mtFocoFijo,mesaFijaEnvia,mtMesaSuelta,mtMesaSync,mtMesaEstado,mtMesaAjusta,mtMesaHaz,mtMesaUI,mtMesaBtn,mtTiraH,mtEditando,mtMenuFn,mtMenuAn,mtMenuRef,mtEstado,mtTab,mtPlural,mtFocoTab,mtAnuncia,mtNombreLibre,mtTira,mtMenuCierra,mtMenuAbre,mtNuevoUI,mtRenombrarUI,mtCerrarHaz,mtCerrarUI,mtMoverHaz,mtMoverMenu};
