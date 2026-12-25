import './mapa-tactico.js';   // cadena de evaluación (js/main.js): va tras el mapa táctico
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import {cTpl} from '../compendio/bestiario-datos.js';
import {state} from './estado-combate.js';
import {askSorpresa,beginTurn,commit,esPer,esPNJ,fac,firstAlive,fueraCb,ganchos,get,isPC,log,sinTurno,skipped,sortInto,tiraIniciativas,tiraIniPNJ,toast} from './combate.js';
import {cbPag} from './combate-render.js';
import {mtD,mtMenuAbre,mtTam} from './mapas-tacticos.js';
import {mpAnclaEn,mpColocarEn,mpColocando,mpFicha,mpIcono,mpPinta} from './mapa-tactico.js';
import {xvAsa,xvItems,xvPinta} from './mapa-vision.js';   // van después en la cadena: solo se usan al pintar y al pulsar
import {monBajo,monItems,monMenu,monOfrece,monSiguen} from './monturas-mapa.js';
import {gesDesdeTablero} from '../mapas/gestor-mapas.js';   // va después en la cadena: solo se usa al pulsar
import {pideHaceDe} from '../mapas/propiedades-objeto.js';
import {sonidosMapa} from './sonidos-mapa.js';
import {PREFKEY} from '../nucleo/impresion.js';
import {esJug} from '../nucleo/jugador.js';
import {PREFS} from '../nucleo/descansos-bloqueo-y-aspecto.js';
/* ---------- Explorar y combatir en el mismo mapa (página «Mapa» del combate; solo el máster) ----------
   EXPLORACIÓN y COMBATE son dos momentos del mismo mapa táctico, no dos clases de mapa: sin `state.active` nadie tiene turno y las fichas se mueven libremente; cuando salta un combate
   entran las que estén (las elegidas o, sin elegir, las que se ven) y las demás siguen en el tablero con `fuera:true`. Al terminar, se sigue explorando donde se estaba.
   - Niebla de guerra (js/combate/niebla-core.js): «Niebla» la pone y la quita. El personaje de un jugador despeja a su alrededor al moverse (lo hace el núcleo, `despeja`); una sala entera se
     destapa o se tapa arrastrando un rectángulo. El máster ve a través de ella; en la mesa es opaca y lo que tapa no sale (tacTapada en mesa-estudio.js).
   - Selección de varias fichas: arrastrar sobre el fondo, o Mayús/Ctrl y clic. Mover una mueve a todas. Clic derecho, su menú (iniciar combate, entrar o salir de él, ocultar).
   - Iniciar combate: se pregunta la sorpresa, tiran las criaturas del máster (con desventaja si las sorprenden) y después se escriben las iniciativas que tiran los jugadores.
   - Alcance: con una ficha elegida, hasta dónde llega con su velocidad (y con la acción de Correr). En su turno se mide desde donde lo empezó (`_ini`, lo pone beginTurn).
   - El plano del mapa (js/combate/plano-core.js; se define en la sección «Mapas»): las paredes, las puertas cerradas y los objetos macizos cortan el paso y la vista. Aquí se usa: pulsar una
     puerta la abre o la cierra, el clic derecho pone, enciende y apaga luces, y cada criatura lleva la suya (`luz`) y su visión en la oscuridad (de su ficha, o `vosc`, en casillas).
     Hacia dónde mira cada una, lo que ve y sus sentidos: mapa-vision.js. Monturas y transportes: monturas-mapa.js. Quien va en una montura se mueve con ella (MapasTacticos.destino).
   La selección, la herramienta y el alcance son de la pantalla: no se guardan ni se deshacen. */
const marca=new Set();
let herr='',gesto=null,verRango=true,firma='',mapaDe='',empezando=false;
const vivo=()=>!esJug()&&!!state.mapa&&!!$('#mptab');
const enTablero=()=>state.creatures.filter(c=>c.pos);
const tapada=c=>!!(state.mapa&&c.pos&&!isPC(c)&&MapasTacticos.tapada(state,mtD(state.mapaFoco),c,mtTam(c)));
const plano=()=>state.mapa&&state.mapa.plano||null;
/* ---------- los sentidos ----------
   {tam, osc, ciega, alc?, ang?, dir?} en casillas, para el núcleo: lo del token, lo de su ficha (`vis`) y lo que digan sus «Sentidos» y sus rasgos (js/combate/sentidos-core.js) */
const sentidos=c=>({tam:mtTam(c),...Sentidos.de(c,cTpl(c))});
MapasTacticos.GANCHO.sentidos=sentidos;
/* ---------- el paso ---------- */
/* a cuántas casillas queda andando cada una para esa criatura, con las paredes de por medio (Plano.distancias), o null si el mapa no tiene ninguna. Se guarda la última: se pregunta a cada
   movimiento del puntero */
let ultD=null;
function pasos(c,p=desde(c),m=state.mapa){
  const q=m&&m.plano;if(!q||!p||!(q.m.length||Plano.cosas(q).length))return null;
  const t=mtTam(c),f=[p.x,p.y,t,m.cols,m.filas].join();if(!ultD||ultD.q!==q||ultD.f!==f)ultD={q,f,d:Plano.distancias(q,m.cols,m.filas,{x:p.x,y:p.y,tam:t}).d};
  return ultD.d;
}
// ¿puede ir de donde está a (x, y) sin cruzar una pared? Montado, cuenta la montura. Sin casilla todavía, a cualquier sitio
function llega(c,x,y,id=state.mapaFoco){
  if(!c.pos)return true;const D=mtD(id),m=D.mapa,q=MapasTacticos.destino(state,id,c.id,x,y,mtTam(c));if(!q||q.modo==='asiento')return true;
  const k=q.id===c.id?c:D.creatures.find(z=>z.id===q.id),d=pasos(k,k.pos,m);return !d||d[q.y*m.cols+q.x]>=0;
}
// la que se mueve de verdad al mover a `c`: su montura, o ella (de un transporte se baja)
const quienMueve=c=>{const j=MapasTacticos.montura(state,c);return j&&j.mnt.t==='m'&&j.pos&&c.pos?j:c;};
const aLaVista=c=>!!c.pos&&!c.oculto&&!tapada(c)&&(c.hp>0||isPC(c));
const cuantas=(n,a='criatura',b='criaturas')=>`${n} ${n===1?a:b}`;
/* ---------- el alcance del movimiento ---------- */
/* {cas, txt}: las casillas que anda en un turno. La velocidad sale de su ficha (la del personaje ya trae restado su cansancio); sin ficha, 9 m. Agarrado, apresado…: 0; derribado: a rastras, la mitad */
function velocidad(c){
  const m=cTpl(c),sp=c.mnt&&c.mnt.sp?c.mnt.sp:m&&m.sp!=null?String(m.sp).trim():'',tiene=new Set((c.conds||[]).map(x=>x.key));
  let v=sp?Persecucion.velocidadDe(sp):null;
  if(v===0)v=Math.max(0,...sp.split(/[,;]/).map(x=>Persecucion.velocidadDe(x)||0));   // «0 m, volar 12 m»: la que tenga
  if(v==null)v=9;
  let cas=Persecucion.casillas(v),por='';
  const ag=c.fid?null:(c.conds||[]).find(x=>x.key==='agotamiento');if(ag)cas=Math.max(0,cas-(ag.lvl||1));
  if(c.hp<=0||['agarrado','apresado','paralizado','petrificado','inconsciente'].some(k=>tiene.has(k))){cas=0;por='no puede moverse';}
  else if(tiene.has('derribado')){cas=Math.floor(cas/2);por='a rastras';}
  return {cas,por,sin:!sp};
}
const metros=n=>String(Persecucion.aMetros(n)).replace('.',',')+' m';
const desde=c=>{const t=state.active?get(state.order[state.turnIdx]):null;return t&&(t.id===c.id||t.mont===c.id)&&c._ini||c.pos;};   // con jinete, la montura actúa en el turno de él
const pct=(v,t)=>Math.round(v/t*1e4)/100+'%';
// pone `el` sobre las casillas x0..x1, y0..y1 del tablero, recortado a él
function sitio(el,x0,y0,x1,y1){
  const m=state.mapa,W=MapasTacticos.anchoPx(m),H=MapasTacticos.altoPx(m),o=MapasTacticos.origen(m),k=m.casilla;
  x0=Math.max(0,x0);y0=Math.max(0,y0);x1=Math.min(m.cols-1,x1);y1=Math.min(m.filas-1,y1);
  el.style.left=pct(o.x+x0*k,W);el.style.top=pct(o.y+y0*k,H);el.style.width=pct((x1-x0+1)*k,W);el.style.height=pct((y1-y0+1)*k,H);
}
function rangoPinta(id){
  const e=$('#mprango');if(!e)return;
  const q=verRango&&!herr&&state.mapa&&(id?get(id):marca.size>1?null:get(state.expanded)),c=q&&quienMueve(q);
  $('#mp-rangob').setAttribute('aria-pressed',String(verRango));
  if(!c||!c.pos){e.replaceChildren();return;}
  const v=velocidad(c),p=desde(c),t=mtTam(c),caja=(n,cls,txt)=>{const d=document.createElement('div');d.className='mp-rango '+cls;sitio(d,p.x-n,p.y-n,p.x+t-1+n,p.y+t-1+n);const s=document.createElement('span');s.textContent=txt;d.append(s);return d;};
  e.style.setProperty('--fc',fac(c.factionId).color);
  const D=v.cas&&pasos(c,p);if(D){rangoReal(e,D,v,t);return;}
  e.replaceChildren(...(v.cas?[caja(v.cas*2,'corre','Con Correr, '+metros(v.cas*2)),caja(v.cas,'anda','Se mueve '+metros(v.cas)+(v.por?' ('+v.por+')':v.sin?' (sin ficha)':''))]:[caja(0,'anda','No puede moverse')]));
}
// el alcance con paredes: las casillas a las que llega de verdad, por filas
function rangoReal(e,D,v,t){
  const m=state.mapa,N=v.cas*2,cubre=[new Set(),new Set()];let x0=m.cols,y0=m.filas;
  for(let k=0;k<D.length;k++)if(D[k]>=0&&D[k]<=N){const x=k%m.cols,y=(k-x)/m.cols,q=cubre[D[k]<=v.cas?0:1];for(let j=0;j<t;j++)for(let i=0;i<t;i++)q.add((y+j)*m.cols+x+i);if(y<y0||y===y0&&x<x0){y0=y;x0=x;}}
  const cam=(q,no)=>{let d='';for(let y=0;y<m.filas;y++)for(let x=0,a=-1;x<=m.cols;x++){const si=x<m.cols&&q.has(y*m.cols+x)&&!(no&&no.has(y*m.cols+x));if(si&&a<0)a=x;else if(!si&&a>=0){d+=`M${a} ${y}H${x}V${y+1}H${a}z`;a=-1;}}return d;};
  const g=document.createElement('div');g.className='mp-rango mp-rango-r';sitio(g,0,0,m.cols-1,m.filas-1);
  g.innerHTML=`<svg viewBox="0 0 ${m.cols} ${m.filas}" preserveAspectRatio="none"><path class="corre" d="${cam(cubre[1],cubre[0])}"/><path class="anda" d="${cam(cubre[0])}"/></svg>`;
  const s=document.createElement('span');s.textContent=`Se mueve ${metros(v.cas)}${v.por?` (${v.por})`:v.sin?' (sin ficha)':''} · con Correr, ${metros(N)}`;s.style.left=pct(x0,m.cols);s.style.top=pct(y0,m.filas);g.append(s);
  e.replaceChildren(g);
}
// al arrastrar una ficha: lo que recorre hasta esa casilla (en diagonal, cada casilla cuenta una) y si se pasa de su velocidad
function destinoTxt(id,cel){
  const c=get(id);if(!c||!c.pos||marca.has(id)&&marca.size>1)return null;
  const q=MapasTacticos.destino(state,state.mapaFoco,id,cel.x,cel.y,mtTam(c)),k=get(q.id),sitio=q.modo==='monta'?{x:q.x,y:q.y,tam:q.tam}:{};   // sitio: dónde quedaría la montura entera
  {const j=monBajo(c,cel.x,cel.y);if(j)return {txt:'Subir a '+j.name,pasa:''};}
  if(q.modo==='asiento')return {txt:'Otro sitio',pasa:''};
  const p=desde(k),D=pasos(k,p),n=D?D[q.y*state.mapa.cols+q.x]:Math.max(Math.abs(q.x-p.x),Math.abs(q.y-p.y)),v=velocidad(k).cas;
  if(n<0)return {txt:'No hay paso',pasa:'lejos',...sitio};
  return {txt:(q.modo==='baja'?'Baja · ':'')+metros(n),pasa:n>v*2?'lejos':n>v?'corre':'',...sitio};
}
/* ---------- la selección ---------- */
function limpia(){if(!marca.size)return false;marca.clear();mpPinta();return true;}
// un clic en una ficha: con Mayús o Ctrl se suma o se quita de la selección (true: ya está atendido); sin ellos, la selección se suelta
function clicFicha(id,e){
  if(e.shiftKey||e.ctrlKey||e.metaKey){if(!marca.size&&state.expanded&&state.expanded!==id&&get(state.expanded)&&get(state.expanded).pos)marca.add(state.expanded);if(marca.has(id))marca.delete(id);else marca.add(id);mpPinta();return true;}
  marca.clear();return false;
}
// mueve la ficha a esa casilla, si hay paso (con Mayús, `libre`, se salta las paredes); si está en la selección, van todas a la vez, sin deshacer la formación ni salirse del tablero
const sinPaso=()=>{toast('Hay una pared o una puerta cerrada en medio. Con Mayús la pones igualmente',5000);mpPinta(true);return false;};
function mueve(id,x,y,libre,suelta){   // suelta: se ha soltado con el puntero (encima de una montura, se ofrece subir)
  const c=get(id),m=state.mapa,E=marca.has(id)&&marca.size>1&&c.pos?enTablero().filter(k=>marca.has(k.id)):[];
  if(E.length<2){
    if(!libre&&c){const n=MapasTacticos.limitar(m,x,y,mtTam(c));if(!llega(c,n.x,n.y))return sinPaso();if(suelta&&monOfrece(c,n.x,n.y,()=>mpColocarEn(id,x,y)))return true;}
    return mpColocarEn(id,x,y);}
  const L=[...new Set(E.map(quienMueve))].filter((k,_,A)=>{const j=MapasTacticos.montura(state,k);return !(j&&A.includes(j));});   // una montura y los suyos se mueven una sola vez, aunque estén elegidos todos
  let dx=x-c.pos.x,dy=y-c.pos.y;
  for(const k of L){const t=mtTam(k);dx=Math.max(-k.pos.x,Math.min(m.cols-t-k.pos.x,dx));dy=Math.max(-k.pos.y,Math.min(m.filas-t-k.pos.y,dy));}
  if(!dx&&!dy){mpPinta(true);return true;}
  if(!libre&&L.some(k=>!llega(k,k.pos.x+dx,k.pos.y+dy)))return sinPaso();
  commit(()=>{for(const k of L)MapasTacticos.colocar(state,state.mapaFoco,k.id,k.pos.x+dx,k.pos.y+dy,mtTam(k));},`Se mueven ${cuantas(E.length)}`);
  return true;
}
/* ---------- mover con botones, desde un dispositivo (js/solo-app/mandos-acciones.js) ---------- */
/* un paso de una casilla; montado, lo da la montura, y si la ficha está en la selección van todas. Al andar pasa a ser la elegida, como al pulsarla. Devuelve '' o por qué no se ha movido */
function unPaso(id,dx,dy){
  const c=get(id),m=state.mapa;if(esJug()||!m||!c||!c.pos)return 'Esa ficha ya no está en el mapa';
  const k=quienMueve(c),n=MapasTacticos.limitar(m,k.pos.x+dx,k.pos.y+dy,mtTam(k)),{x,y}=k.pos;if(n.x===x&&n.y===y)return 'Ahí se acaba el mapa';
  const D=pasos(k,k.pos),PARED='Hay una pared o una puerta cerrada';if(D&&D[n.y*m.cols+n.x]!==1)return PARED;   // aunque se pueda llegar dando un rodeo
  const grupo=marca.has(id)&&marca.size>1;if(!grupo)marca.clear();
  state.expanded=id;const ok=grupo?mueve(id,c.pos.x+dx,c.pos.y+dy):mueve(k.id,n.x,n.y),q=get(k.id);
  return !ok?PARED:q&&q.pos&&q.pos.x===x&&q.pos.y===y?'Ahí no caben todas las elegidas':'';
}
/* lo que lleva andado en su turno quien lo tiene: {t: «6 m de 9 m», pasa}; null si no es su turno */
function andado(c){
  const t=state.active?get(state.order[state.turnIdx]):null,k=t&&t.id===c.id&&c.pos&&state.mapa?quienMueve(c):null;if(!k||!k._ini)return null;
  const D=pasos(k,k._ini),n=D?D[k.pos.y*state.mapa.cols+k.pos.x]:Math.max(Math.abs(k.pos.x-k._ini.x),Math.abs(k.pos.y-k._ini.y)),v=velocidad(k).cas;
  return n<0?null:{t:`${metros(n)} de ${metros(v)}`,pasa:n>v};
}
/* ---------- la niebla ---------- */
const pon=(niebla,lbl,mira)=>commit(()=>{MapasTacticos.ponerMapa(state,state.mapaFoco,{niebla});if(mira&&plano())MapasTacticos.mira(state,mtD(state.mapaFoco));},lbl);
// alrededor de cada personaje; con plano, lo pone `mira`: lo que ven de verdad
const enTorno=q=>{if(!plano())for(const c of enTablero())if(isPC(c)&&q.r)q=Niebla.circulo(q,c.pos.x,c.pos.y,mtTam(c));return q;};
function nieblaOn(){
  const m=state.mapa,n=m.niebla;
  if(n&&n.on){herr='';pon({...n,on:false},'Quitar la niebla');return;}
  pon(n?{...n,on:true}:enTorno(Niebla.nueva(m.cols,m.filas,m.plano?{r:Niebla.RMAX}:{})),'Poner la niebla de guerra',true);   // la primera vez, todo tapado menos lo que ven los personajes: con paredes, hasta donde alcance la vista
}
const deFx=()=>herr.startsWith('fx');   // la herramienta es de los efectos, no de la niebla
function herramienta(h){herr=herr===h?'':h;const t=$('#mptab');if(t)t.classList.toggle('conniebla',!!herr);barra();rangoPinta();xvAsa();}
/* ---------- la barra de la página ---------- */
const elegibles=()=>(marca.size?state.creatures.filter(c=>marca.has(c.id)):enTablero().filter(aLaVista)).filter(c=>!sinTurno(c));   // las monturas con jinete van con él
function barra(){
  const m=state.mapa,n=m&&m.niebla&&m.niebla.on?m.niebla:null,cb=!!state.active,per=esPer(),b=$('#mp-inicia'),L=elegibles();
  $('#mpfase').textContent=per?'Persecución':cb?`Combate · ronda ${state.round}`:MapasTacticos.modo(state)==='explorar'?'Exploración':state.summary?'Combate terminado':'Combate sin empezar';$('#mpfase').classList.toggle('luchando',cb);
  const fu=cb?L.filter(c=>c.fuera).length:0;
  b.hidden=per||!!(state.summary&&ganchos.vuelta&&ganchos.vuelta())||cb&&!(marca.size&&fu);b.disabled=!L.length;
  {const t=cb?`Entran en el combate (${fu})`:marca.size?`Iniciar combate con ${marca.size}`:'Iniciar combate';if(b.textContent!==t)b.textContent=t;}
  {const o=$('#mp-oculta'),E=ocultables(elegidas()),v=E.length>0&&E.every(c=>c.oculto),t=(v?'Mostrar':'Ocultar')+(E.length>1?` (${E.length})`:'');o.disabled=!E.length;o.setAttribute('aria-pressed',String(v));if(o.textContent!==t)o.textContent=t;}
  $('#mp-niebla').setAttribute('aria-pressed',String(!!n));$('#mpniebla').hidden=!n;
  efectosBarra();
  if(n){for(const x of document.querySelectorAll('#mpniebla [data-h]'))x.setAttribute('aria-pressed',String(x.dataset.h===herr));const r=$('#mp-vision');if(document.activeElement!==r)r.value=String(n.r);}
}
/* ---------- los efectos en casillas ----------
   Lo que se queda en el mapa: casillas que arden, con humo, hielo, telarañas… o solo marcadas. Se ponen con la fila «Efectos» (pulsando casillas o arrastrando un rectángulo) o desde una medición, con su forma
   exacta (menuEfecto, mapa-tactico.js). Van en el plano del mapa táctico (Plano.ponEfecto): se guardan con el combate, se deshacen y los jugadores los ven en la mesa. Son solo un dibujo; el fuego, además, alumbra */
let verFx=false;
const svgFx=e=>`<svg viewBox="-.5 -.5 1 1" aria-hidden="true">${e.i}</svg>`,efImg=new Map(),efectosOps=()=>Plano.EFECTOS.map(e=>{let u=efImg.get(e.id);if(!u)efImg.set(e.id,u='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="-.5 -.5 1 1"><rect x="-.5" y="-.5" width="1" height="1" fill="#eee7d4"/>${e.i}</svg>`));return {...e,img:u};});
const enCas=n=>`${n} ${n===1?'casilla':'casillas'}`;
// pone un efecto en esas casillas [[x, y]…]. col: su color (el de la medición). El nombre se le pone luego, con el clic derecho o en la lista: aquí no se abre nada
function ponEfecto(k,C,col){
  const p=plano()||Plano.vacio(),n=Plano.ponEfecto(p,k,C,{sola:true,col});if(Plano.efectos(n).length===Plano.efectos(p).length){toast('En este mapa ya no caben más efectos: quita alguno');return false;}
  cambiaP(q=>Plano.ponEfecto(q,k,C,{sola:true,col}),`${Plano.efecto(k).n} en ${enCas(C.length)}`);return true;
}
function efectosBarra(){
  const F=plano()?Plano.efectos(plano()):[],ul=$('#mpefec');ul.hidden=!verFx;$('#mp-efectos').setAttribute('aria-pressed',String(verFx));if(!verFx)return;
  for(const x of ul.querySelectorAll('[data-h]'))x.setAttribute('aria-pressed',String(x.dataset.h===herr));$('#mp-anima').checked=!(plano()&&plano().quieto);$('#mp-suena').checked=!PREFS.mapaCallado;
  $('#mpfxmas').textContent=F.length?`En el mapa (${F.length})`:'Más';const l=$('#mpfxlista'),h=F.map((f,i)=>{const e=Plano.efecto(f.k);return `<li><button type="button" class="mp-fx-ve" data-fx="ve" data-i="${i}" title="Señalar en el mapa" aria-label="Señalar en el mapa: ${esc(f.n||e.n)}">${svgFx(e)}</button><input type="text" class="noi18n" data-i="${i}" maxlength="40" value="${esc(f.n||'')}" placeholder="${e.n}" aria-label="De qué es: el conjuro o la habilidad"><small>${enCas(f.c.length)}</small><button type="button" class="btn sm mp-ic" data-fx="quita" data-i="${i}" aria-label="Quitar: ${esc(f.n||e.n)}" title="Quitar">✕</button></li>`;}).join('');
  if(l._h===h)return;const a=document.activeElement,i=l.contains(a)&&a.matches('input')?a.dataset.i:null;l._h=h;l.innerHTML=h;if(i!==null){const x=l.querySelector(`input[data-i="${i}"]`);if(x)x.focus({preventScroll:true});}
}
const quitaFx=i=>{const f=Plano.efectos(plano())[i];if(f)cambiaP(p=>Plano.quitaEfecto(p,i),`Quitar: ${f.n||Plano.efecto(f.k).n}`);};
function menuFx(i,x,y){
  const f=Plano.efectos(plano())[i],e=Plano.efecto(f.k);
  mtMenuAbre(mpAnclaEn(x,y),`${f.n||e.n} · ${enCas(f.c.length)}`,[{t:'Ponerle nombre…',fn:async()=>{const v=await Dlg.texto('De qué es: el conjuro, la habilidad…',{valor:f.n||'',aceptar:'Poner'});if(v!==null)cambiaP(p=>Plano.cambiaEfecto(p,i,{n:v}),'Nombre del efecto');}},{t:'Quitar',fn:()=>quitaFx(i)},...efectosOps().filter(o=>o.id!==f.k).map(o=>({t:`Cambiar a ${o.n.toLowerCase()}`,img:o.img,fn:()=>cambiaP(p=>Plano.cambiaEfecto(p,i,{k:o.id}),`${f.n||e.n}: ${o.n.toLowerCase()}`)}))]);
}
// recuadra un momento las casillas de una zona
function senalaFx(i){
  const s=$('#mpplano'),f=plano()&&Plano.efectos(plano())[i];if(!s||!f)return;const N='http://www.w3.org/2000/svg',r=document.createElementNS(N,'path');r.setAttribute('d',Plano.celdas(f).map(([x,y])=>`M${x} ${y}h1v1h-1z`).join(''));r.setAttribute('class','mp-fx-aqui avisa');s.append(r);r.scrollIntoView({block:'nearest',inline:'nearest'});setTimeout(()=>r.remove(),2400);
}
document.addEventListener('click',e=>{const b=vivo()&&e.target.closest&&e.target.closest('#mpfxlista [data-fx]');if(b)(b.dataset.fx==='ve'?senalaFx:quitaFx)(+b.dataset.i);});
document.addEventListener('change',e=>{const t=e.target;if(!vivo()||!t.closest)return;
  if(t.id==='mp-anima')cambiaP(p=>({...p,quieto:!t.checked}),t.checked?'Animar el mapa':'Dejar quieto el mapa');
  else if(t.id==='mp-suena'){PREFS.mapaCallado=!t.checked;Store.set(PREFKEY,JSON.stringify(PREFS));sonidosMapa();}
  else if(t.closest('#mpfxlista'))cambiaP(p=>Plano.cambiaEfecto(p,+t.dataset.i,{n:t.value}),'Nombre del efecto');});
/* ---------- el plano en el tablero: paredes, puertas, objetos y luz ---------- */
let planoP=null,planoF='',verComo='',lienzoV=null,medV=null;
const cambiaP=(f,lbl)=>commit(()=>{MapasTacticos.cambiaPlano(state,state.mapaFoco,f);},lbl);
function planoPinta(t){
  leyendaPinta();const m=state.mapa,p=m.plano;let s=$('#mpplano'),k=$('#mpsombra');
  if(!p){if(s)s.remove();if(k)k.remove();if(lienzoV){lienzoV.cv.remove();lienzoV.l.fin();lienzoV=null;}if(medV){medV.quita();medV=null;}planoP=null;return;}
  if(!$('#pl-css')){const c=document.createElement('style');c.id='pl-css';c.textContent=Plano.CSS;document.head.append(c);}
  if(!s){t.insertAdjacentHTML('beforeend','<svg id="mpplano" class="mp-plano nou" preserveAspectRatio="none" aria-hidden="true"></svg>');s=$('#mpplano');planoP=null;}
  const f=[m.casilla,m.offx,m.offy,m.w,m.h,m.cols,m.filas].join();
  if(planoP!==p||planoF!==f){planoP=p;planoF=f;const o=MapasTacticos.origen(m),c=m.casilla;
    s.setAttribute('viewBox',`${-o.x/c} ${-o.y/c} ${MapasTacticos.anchoPx(m)/c} ${MapasTacticos.altoPx(m)/c}`);
    const W=MapasTacticos.anchoPx(m)/c,H=MapasTacticos.altoPx(m)/c,v=Plano.vivo(p,{todos:true});   // con algo que se mueva, los objetos los dibuja el lienzo
    if(!v){if(lienzoV){lienzoV.cv.remove();lienzoV.l.fin();lienzoV=null;}}
    else{if(!lienzoV){const cv=document.createElement('canvas');cv.id='mpvivo';cv.className='mp-vivo nou';lienzoV={cv,l:MapaVivo.crea(cv,{quieto:()=>PREFS.efectos===false})};}if(!lienzoV.cv.isConnected)t.insertBefore(lienzoV.cv,s);lienzoV.l.pon(v,{w:W,h:H,x:o.x/c,y:o.y/c});}
    const med=Plano.medios(p,{W,H,X:o.x/c,Y:o.y/c,todos:true});   // los vídeos: el fondo sobre la imagen, los objetos bajo el plano y los efectos sobre las fichas
    if(!med){if(medV){medV.quita();medV=null;}}
    else{if(!medV)medV=MapaVideo.estratos({quieto:()=>PREFS.efectos===false||!!(plano()||{}).quieto});const el=medV.el,im=t.querySelector('.mp-img');
      if(!el.medio.isConnected||el.medio.parentNode!==t){if(im)im.after(el.fondo);else t.prepend(el.fondo);t.insertBefore(el.medio,s);t.append(el.sobre);}medV.pon(med);}
    s.innerHTML=Plano.svgCosas(p,{todos:true,vivo:!!v,medios:true})+Plano.svg(p.m,{pulsa:true})+p.l.map((l,i)=>`<circle class="mp-luz${l.off?' off':''}${Plano.fuegoDe(p,l)>=0?' ll':''}" data-luz="${i}" cx="${l.x}" cy="${l.y}" r=".22"><title>${Plano.fuente(l.k).n}${l.off?' (apagada)':''}</title></circle>`).join('')+Plano.leyendaEn(p,-o.x/c,-o.y/c,MapasTacticos.anchoPx(m)/c,MapasTacticos.altoPx(m)/c);}
  // la luz de cada casilla o, con «Ver lo que ve», solo lo que alcanza a ver esa criatura
  const d=mtD(state.mapaFoco),c=verComo&&get(verComo),{todo:niv}=MapasTacticos.vista(state,d),v=c&&c.pos?MapasTacticos.veDe(d,c,niv):null;if(!v)verComo='';
  if(!v&&!niv.some(n=>n<2)){if(k)k.remove();return;}
  if(!k){k=document.createElement('canvas');k.id='mpsombra';k.className='mp-sombra';t.append(k);}
  k.width=m.cols;k.height=m.filas;const g=k.getContext('2d');
  for(let i=0;i<niv.length;i++){const a=v?(v[i]?(niv[i]===2?0:.22):.82):niv[i]===2?0:niv[i]===1?.26:niv[i]===0?.5:.74;if(a){g.fillStyle=`rgb(6 8 20/${a})`;g.fillRect(i%m.cols,Math.floor(i/m.cols),1,1);}}
  sitio(k,0,0,m.cols-1,m.filas-1);
}
/* la leyenda del panel: lo que hay en el mapa, por capas, y si los jugadores lo ven */
const LSEL={Puertas:i=>`.pl-h[data-pl="${i}"]`,Ventanas:i=>`.pl-h[data-pl="${i}"]`,Luces:i=>`[data-luz="${i}"]`};
let leyC=[];
function leyendaPinta(){
  const p=plano(),ul=$('#mpelelista'),l=$('#mp-leyenda');
  leyC=p?Plano.capas(p).filter(c=>c.ob||LSEL[c.id]):[];const n=leyC.reduce((a,c)=>a+c.n,0);
  $('#mpelen').textContent=n?`(${n})`:'';$('#mpeleley').hidden=!p||!Plano.leyenda(p,{todos:true}).length;if(p){l.value=Plano.esquina(p);for(const c of document.querySelectorAll('[data-leyquien]'))c.checked=Plano.veLeyenda(p,c.dataset.leyquien);}
  const ojo=(x,i,j,de)=>{const v=x.oc===x.n2,tx=v?'Mostrar a los jugadores':'Ocultar a los jugadores';return `<button type="button" class="btn sm mp-ic" data-ley="${i}.${j}" aria-pressed="${v}" aria-label="${tx}: ${de}" title="${tx}${x.oc&&!v?` (ocultos, ${x.oc} de ${x.n2})`:''}">${v?mpIcono.oculto:mpIcono.ojo}</button>`;};
  const h=leyC.map((c,i)=>`<li><div class="mp-ele-c"><b>${c.id}</b>${c.ob&&c.tipos.length>1?ojo({oc:c.oc,n2:c.n},i,'',c.id):''}</div><ul>${c.tipos.map((x,j)=>`<li><button type="button" class="btn sm mp-el-nom" data-leyve="${i}.${j}" title="Señalar en el mapa"><svg viewBox="-.56 -.56 1.12 1.12" aria-hidden="true">${Plano.icono(x.k,Plano.estilo(p),true)}</svg><span>${x.n}</span></button><span class="mp-capa-n">${x.L.length}</span>${c.ob?ojo({oc:x.oc,n2:x.L.length},i,j,x.n):''}</li>`).join('')}</ul></li>`).join('')||'<li class="hint">Este mapa no tiene objetos, puertas ni luces.</li>';
  if(ul._h===h)return;const a=document.activeElement,k=ul.contains(a)&&a.dataset.ley;ul._h=h;ul.innerHTML=h;if(k){const b=ul.querySelector(`[data-ley="${k}"]`);if(b)b.focus({preventScroll:true});}
}
const leyendaVer=(q,si)=>cambiaP(p=>Plano.ponLeyenda(p,q,si),(si?'Mostrar':'Ocultar')+' la leyenda');
const VEN=oc=>oc?'Ocultar a los jugadores':'Mostrar a los jugadores';
function leyendaOjo(k){
  const [i,j]=k.split('.'),c=leyC[+i],x=c&&(j===''?c:c.tipos[+j]);if(!x)return;const oc=x.oc!==(j===''?c.n:x.L.length);
  cambiaP(p=>Plano.ocultaCosas(p,e=>j===''?Plano.capaO(e)===c.id:e.k===x.k,oc),`${VEN(oc)}: ${j===''?c.id:x.n}`);
}
function senala(k){
  const [i,j]=k.split('.'),c=leyC[+i],s=$('#mpplano');if(!c||!s)return;const E=c.tipos[+j].L.map(n=>s.querySelector(LSEL[c.id]?LSEL[c.id](n):`[data-ob="${n}"]`)).filter(Boolean);
  for(const e of E){e.classList.remove('avisa');void e.getBoundingClientRect();e.classList.add('avisa');setTimeout(()=>e.classList.remove('avisa'),2400);}
  if(E[0])E[0].scrollIntoView({block:'nearest',inline:'nearest'});
}
// el objeto que hay bajo el puntero, y si los jugadores lo ven
const cosaBajo=ev=>{const p=plano();if(!p)return -1;const m=state.mapa,q=punto(ev),o=MapasTacticos.origen(m);return Plano.cosaEn(p,(q.x-o.x)/m.casilla,(q.y-o.y)/m.casilla);};
const nomCosa=e=>e.n||Plano.elemento(e.k).n;
const cosaItem=(i,con)=>{const e=Plano.cosas(plano())[i],n=nomCosa(e),t=VEN(!e.oc);return {t:con?`${n}: ${t.charAt(0).toLowerCase()+t.slice(1)}`:t,fn:()=>cambiaP(p=>Plano.cambiaCosa(p,i,{oc:!e.oc}),`${t}: ${n}`)};};
// si corta el paso o la vista y su sonido; su luz se enciende, se apaga y se quita con el menú de las luces
const cosaHace=i=>({t:'Obstáculo y sonido…',fn:async()=>{const n=nomCosa(Plano.cosas(plano())[i]),f=await pideHaceDe(plano(),i,{conLuz:false});if(f&&plano())cambiaP(f,`Obstáculo y sonido: ${n}`);}});
const menuCosa=(i,x,y)=>{const e=plano()&&Plano.cosas(plano())[i];if(e)mtMenuAbre(mpAnclaEn(x,y),nomCosa(e)+(e.oc?': solo lo ves tú':''),[cosaItem(i),cosaHace(i)]);};
const NOM_P=s=>s[0]==='v'?'ventana':'puerta';
// ¿tiene ese tramo a una casilla o menos de su huella?
function juntoA(c,s){
  const t=mtTam(c),p=c.pos;for(let i=0;i<=8;i++){const x=s[1]+(s[3]-s[1])*i/8,y=s[2]+(s[4]-s[2])*i/8;if(Math.max(p.x-x,x-p.x-t,p.y-y,y-p.y-t)<=1.001)return true;}
  return false;
}
// pulsar una puerta o una ventana la abre o la cierra, si la ficha elegida la tiene al lado (sin ninguna elegida, siempre); con llave (o con los postigos echados) se pregunta
function pulsaPuerta(i,x,y,libre){
  const s=plano()&&plano().m[i];if(!s)return;const E=elegidas();
  if(!libre&&E.length&&!E.some(c=>juntoA(c,s))){toast(`${E.length===1?E[0].name+' no tiene':'Ninguna de las elegidas tiene'} esa ${NOM_P(s)} al lado: hay que acercarse. Con Mayús la abres o la cierras igualmente`,6000);return;}
  if(s[5]===2)return menuPuerta(i,x,y);
  cambiaP(p=>Plano.cambia(p,i,{e:s[5]?0:1}),`${s[5]?'Cerrar':'Abrir'} la ${NOM_P(s)}`);
}
function menuPuerta(i,x,y){
  const s=plano()&&plano().m[i];if(!s)return;const v=s[0]==='v',E=v?['Cerrada','Abierta','Con los postigos']:['Cerrada','Abierta','Cerrada con llave'];
  mtMenuAbre(mpAnclaEn(x,y),v?'Ventana':s[0]==='s'?'Puerta secreta: los jugadores ven una pared':'Puerta',[...E.map((t,e)=>({t,marcado:s[5]===e,fn:()=>cambiaP(p=>Plano.cambia(p,i,{e}),`${v?'Ventana':'Puerta'}: ${t.toLowerCase()}`)})),
    ...(s[0]==='s'?[{t:'La han descubierto: pasa a ser una puerta normal',fn:()=>cambiaP(p=>Plano.cambia(p,i,{t:'p'}),'Descubrir la puerta secreta')}]:[])]);
}
// una pared: si se ve y si se cruza. El menú del mapa, desde la última opción
function menuPared(i,x,y,ev){
  const s=plano().m[i];mtMenuAbre(mpAnclaEn(x,y),'Pared',[...Plano.PAREDES.map(q=>({t:`${q.n}: ${q.d.charAt(0).toLowerCase()+q.d.slice(1)}`,marcado:(s[5]||0)===q.e,fn:()=>cambiaP(p=>Plano.cambia(p,i,{e:q.e}),`Pared ${q.n.toLowerCase()}`)})),{t:'Otras opciones del mapa…',fn:()=>menuTablero(x,y,ev)}]);
}
const menuLuz=(i,x,y)=>{const l=plano().l[i],n=Plano.fuente(l.k).n;mtMenuAbre(mpAnclaEn(x,y),n,[{t:l.off?'Encender':'Apagar',fn:()=>cambiaP(p=>Plano.cambiaLuz(p,i,{off:!l.off}),`${l.off?'Encender':'Apagar'}: ${n}`)},{t:'Quitar',fn:()=>cambiaP(p=>Plano.quitaLuz(p,i),`Quitar: ${n}`)}]);};
const casTxt=n=>n?metros(n):'Nada',fuentes=()=>Plano.FUENTES.filter(f=>f.id!=='propia'),fTxt=f=>`${f.n} (${f.b?metros(f.b):''}${f.b&&f.p?' + ':''}${f.p?metros(f.p)+(f.b?'':' de penumbra'):''})`;
function menuPonLuz(x,y,ev){
  const q=punto(ev),c=MapasTacticos.celdaEn(state.mapa,q.x,q.y);
  mtMenuAbre(mpAnclaEn(x,y),'¿Qué luz pones aquí?',fuentes().map(f=>({t:fTxt(f),fn:()=>cambiaP(p=>Plano.ponLuz(p,{x:c.x+.5,y:c.y+.5,k:f.id,j:true}),`Poner: ${f.n}`)})));
}
const cadaUna=(L,f,lbl)=>commit(()=>{for(const c of L)f(c);if(plano())MapasTacticos.mira(state,mtD(state.mapaFoco));},lbl);
const menuLleva=(L,x,y)=>mtMenuAbre(mpAnclaEn(x,y),'¿Qué luz lleva?',[{t:'Ninguna',marcado:L.every(c=>!c.luz),fn:()=>cadaUna(L,c=>{delete c.luz;},'Apagar su luz')},...fuentes().map(f=>({t:fTxt(f),marcado:L.every(c=>c.luz===f.id),fn:()=>cadaUna(L,c=>{c.luz=f.id;},`Llevar: ${f.n}`)}))]);
const menuOsc=(L,x,y)=>mtMenuAbre(mpAnclaEn(x,y),'Visión en la oscuridad',[{t:'La de su ficha'+(L.length===1?`: ${casTxt(Sentidos.de(null,cTpl(L[0])).osc).toLowerCase()}`:''),marcado:L.every(c=>c.vosc==null),fn:()=>cadaUna(L,c=>{delete c.vosc;},'Visión en la oscuridad de su ficha')},
  ...[0,6,12,24,40,80].map(n=>({t:casTxt(n),marcado:L.every(c=>c.vosc===n),fn:()=>cadaUna(L,c=>{c.vosc=n;},'Visión en la oscuridad')}))]);
const menuAmb=(x,y)=>mtMenuAbre(mpAnclaEn(x,y),'Luz del mapa, donde no haya otra',Plano.LUCES.map((t,amb)=>({t,marcado:(plano()?plano().amb:2)===amb,fn:()=>cambiaP(p=>({...p,amb}),`Luz del mapa: ${t.toLowerCase()}`)})));
/* se llama al final de cada pintado del mapa (mapa-tactico.js) */
function pinta(){
  if(mapaDe!==state.mapaFoco||!state.mapa){mapaDe=state.mapaFoco;marca.clear();herr='';}
  for(const id of [...marca]){const c=get(id);if(!c||!c.pos)marca.delete(id);}
  const t=$('#mptab'),n=state.mapa&&state.mapa.niebla;if((!n||!n.on)&&!deFx()||deFx()&&!verFx)herr='';
  if(!state.mapa){$('#mpniebla').hidden=$('#mpefec').hidden=true;xvPinta();return;}
  sonidosMapa();barra();if(!t)return;
  t.classList.toggle('conniebla',!!herr);
  planoPinta(t);
  let cv=$('#mpnieblac');
  if(!n||!n.on){if(cv)cv.remove();firma='';}
  else{
    if(!cv){cv=document.createElement('canvas');cv.id='mpnieblac';cv.className='mp-niebla';t.insertBefore(cv,$('#mpdestino'));firma='';}
    const m=state.mapa,f=[n.v,m.casilla,m.offx,m.offy,m.w,m.h].join('|');
    if(f!==firma){firma=f;cv.width=m.cols;cv.height=m.filas;const g=cv.getContext('2d');g.fillStyle='#0d0c0a';for(let y=0;y<m.filas;y++)for(let x=0;x<m.cols;x++)if(!Niebla.visto(n,x,y))g.fillRect(x,y,1,1);sitio(cv,0,0,m.cols-1,m.filas-1);}
  }
  if(!$('#mprango')){const r=document.createElement('div');r.id='mprango';r.className='mp-rangos nou';r.setAttribute('aria-hidden','true');t.insertBefore(r,$('#mpdestino'));}
  rangoPinta();xvPinta();
}
/* ---------- arrastrar sobre el fondo: elegir varias fichas o, con una herramienta de niebla, destapar y tapar zonas ---------- */
const punto=e=>{const r=$('#mptab').getBoundingClientRect(),m=state.mapa;return {x:(e.clientX-r.left)/r.width*MapasTacticos.anchoPx(m),y:(e.clientY-r.top)/r.height*MapasTacticos.altoPx(m)};};
function cajaPinta(){
  const g=gesto,m=state.mapa;let d=$('#mpcaja');if(!d){d=document.createElement('div');d.id='mpcaja';$('#mptab').append(d);}
  d.className='mp-caja '+(g.h?.startsWith('fx')?'fx':g.h||'sel');
  if(g.h){const a=MapasTacticos.celdaEn(m,g.a.x,g.a.y),b=MapasTacticos.celdaEn(m,g.b.x,g.b.y);sitio(d,Math.min(a.x,b.x),Math.min(a.y,b.y),Math.max(a.x,b.x),Math.max(a.y,b.y));return;}
  const W=MapasTacticos.anchoPx(m),H=MapasTacticos.altoPx(m);
  d.style.left=pct(Math.min(g.a.x,g.b.x),W);d.style.top=pct(Math.min(g.a.y,g.b.y),H);d.style.width=pct(Math.abs(g.a.x-g.b.x),W);d.style.height=pct(Math.abs(g.a.y-g.b.y),H);
}
function empieza(e,h){gesto={h,pid:e.pointerId,a:punto(e),b:punto(e),x0:e.clientX,y0:e.clientY,mov:!!h,suma:e.shiftKey||e.ctrlKey||e.metaKey};try{$('#mptab').setPointerCapture(e.pointerId);}catch{}if(h)cajaPinta();}
document.addEventListener('pointerdown',e=>{   // la niebla va primero: con su herramienta puesta, ni las fichas ni las mediciones reciben el puntero
  if(!herr||!vivo()||e.button||!(e.target.closest&&e.target.closest('#mptab'))||e.target.closest('.mp-marco button'))return;
  e.preventDefault();e.stopImmediatePropagation();empieza(e,herr);
},true);
document.addEventListener('pointerdown',e=>{
  if(gesto||!vivo()||e.button||e.pointerType!=='mouse'||mpColocando())return;
  const t=e.target;if(!t.closest||!t.closest('#mptab')||t.closest('.mtk,.mp-marco button,.mp-area-forma,.mp-asa,.mp-gira,.pl-h,.mp-luz,.pl-ojo'))return;
  empieza(e,'');
});
document.addEventListener('pointermove',e=>{
  const g=gesto;if(!g||e.pointerId!==g.pid||!vivo())return;
  if(!g.mov&&Math.hypot(e.clientX-g.x0,e.clientY-g.y0)<5)return;
  g.mov=true;g.b=punto(e);cajaPinta();
});
function acaba(e,cancela){
  const g=gesto;if(!g||e.pointerId!==g.pid)return;
  gesto=null;const d=$('#mpcaja');if(d)d.remove();if(cancela||!vivo())return;
  const m=state.mapa;
  if(g.h&&g.h.startsWith('fx')){
    const a=MapasTacticos.celdaEn(m,g.a.x,g.a.y),b=MapasTacticos.celdaEn(m,g.b.x,g.b.y),k=g.h.slice(3),C=[];for(let y=Math.min(a.y,b.y);y<=Math.max(a.y,b.y);y++)for(let x=Math.min(a.x,b.x);x<=Math.max(a.x,b.x);x++)C.push([x,y]);
    const f=g.h==='fxborra'?p=>Plano.borraEfecto(p,C):p=>Plano.ponEfecto(p,k,C),p0=plano()||Plano.vacio();
    if(f(p0)!==p0)cambiaP(f,g.h==='fxborra'?`Limpiar ${enCas(C.length)}`:`${Plano.efecto(k).n} en ${enCas(C.length)}`);else if(g.h!=='fxborra')toast('En este mapa ya no caben más efectos: quita alguno');
    return;}
  if(g.h){const a=MapasTacticos.celdaEn(m,g.a.x,g.a.y),b=MapasTacticos.celdaEn(m,g.b.x,g.b.y);pon(Niebla.rect(m.niebla,a.x,a.y,b.x,b.y,g.h==='destapa'),g.h==='destapa'?'Destapar una zona':'Tapar una zona');return;}
  if(!g.mov){if(!g.suma)limpia();return;}
  const o=MapasTacticos.origen(m),k=m.casilla,x0=Math.min(g.a.x,g.b.x),x1=Math.max(g.a.x,g.b.x),y0=Math.min(g.a.y,g.b.y),y1=Math.max(g.a.y,g.b.y);
  if(!g.suma)marca.clear();
  for(const c of enTablero()){const t=mtTam(c)*k,x=o.x+c.pos.x*k,y=o.y+c.pos.y*k;if(x<x1&&x+t>x0&&y<y1&&y+t>y0)marca.add(c.id);}
  mpPinta();
}
document.addEventListener('pointerup',e=>acaba(e,false));
document.addEventListener('pointercancel',e=>acaba(e,true));
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||e.defaultPrevented||!vivo()||!$('#mappanel').getClientRects().length||(e.target.closest&&e.target.closest('input,select,textarea,#mtmenu,dialog')))return;
  if(herr){e.preventDefault();herramienta('');}else if(limpia())e.preventDefault();
});
/* ---------- iniciar el combate, entrar en él y salir ---------- */
const nombres=(L,n=6)=>L.slice(0,n).map(c=>c.name).join(', ')+(L.length>n?` y ${L.length-n} más`:'');
/* las iniciativas que tiran los jugadores en la mesa: un campo por personaje. Map id → total (solo las escritas), o null si se cancela */
function pideIniciativas(L,sor,boton){
  return new Promise(res=>{
    const d=document.createElement('dialog');d.className='ask mp-inis';d.setAttribute('aria-labelledby','mpi-t');
    d.innerHTML=`<form><p class="askt" id="mpi-t">Iniciativa de los jugadores: escribe el total de cada uno, con su bonificador.</p><div class="mp-inis-l">${L.map(c=>`<label><span class="noi18n">${esc(c.name)}</span>${sor.has(c.factionId)?'<small>Sorprendido: tira con desventaja</small>':''}<input type="text" inputmode="numeric" maxlength="3" autocomplete="off" data-id="${esc(c.id)}"></label>`).join('')}</div>
      <p class="hint">Si dejas alguno vacío, lo tira la app.</p><div class="inline askrow"><button type="button" class="btn ghost">Cancelar</button><button type="submit" class="btn primary">${esc(boton)}</button></div></form>`;
    const I=[...d.querySelectorAll('input')];let hecho=false;
    const fin=ok=>{if(hecho)return;hecho=true;const v=new Map();for(const i of I){const n=parseInt(i.value,10);if(Number.isFinite(n))v.set(i.dataset.id,n);}res(ok?v:null);try{d.close();}catch{}d.remove();};
    d.querySelector('.ghost').addEventListener('click',()=>fin(false));
    d.addEventListener('keydown',e=>{const k=I.indexOf(e.target);if(e.key==='Enter'&&k>=0&&k<I.length-1){e.preventDefault();I[k+1].focus();}});   // Intro pasa al siguiente; en el último, empieza
    d.querySelector('form').addEventListener('submit',e=>{e.preventDefault();fin(true);});
    d.addEventListener('cancel',()=>fin(false));d.addEventListener('close',()=>fin(false));
    document.body.append(d);try{d.showModal();I[0].focus();}catch{fin(false);}
  });
}
/* las iniciativas de esas criaturas: primero las del máster (con la bandeja), luego las de los jugadores. Map id → total, o null si se cancela. No cambia nada por su cuenta */
async function iniciativas(L,sor,boton){
  L=L.filter(c=>!sinTurno(c));   // las monturas con jinete y los transportes no tiran
  const ids=[...sor],pnj=L.filter(esPNJ),pj=L.filter(c=>!esPNJ(c));
  const v=await new Promise(res=>tiraIniPNJ(pnj,ids,{},res,()=>res(null)));if(!v)return null;
  if(!pj.length)return v;
  const j=await pideIniciativas(pj,sor,boton);if(!j)return null;
  const sin=pj.filter(c=>!j.has(c.id));
  if(sin.length){const r=await new Promise(res=>tiraIniciativas(sin.map(c=>sor.has(c.factionId)),{quien:'Jugadores',nombres:sin.map(c=>c.name),bonos:sin.map(c=>c.initBonus||0)},res,()=>res(null)));if(!r)return null;sin.forEach((c,i)=>j.set(c.id,r[i]+(c.initBonus||0)));}
  for(const [id,n] of j)v.set(id,n);
  return v;
}
/* empieza el combate con esas criaturas (sin las que ya cayeron); las demás del mapa quedan fuera, en su sitio. Todo en un solo paso de deshacer, al tener todas las iniciativas */
async function iniciaCombate(ids){
  if(empezando||state.active||esPer())return;
  const L=state.creatures.filter(c=>ids.includes(c.id)&&(c.hp>0||isPC(c))&&!sinTurno(c));
  if(!L.length){toast('Elige qué criaturas entran en el combate');return;}
  empezando=true;
  try{
    const mapa=state.mapaFoco,r=await askSorpresa({texto:`Empieza un combate con ${cuantas(L.length)}: ${nombres(L)}. ¿Quién lleva la sorpresa? Quien la sufre tira la iniciativa con desventaja.`,bandos:[...new Set(L.map(c=>c.factionId))]});if(!r)return;
    const sor=new Set(r.ids),v=await iniciativas(L,sor,'Empezar el combate');if(!v)return;
    if(state.mapaFoco!==mapa||state.active){toast('El combate en foco ha cambiado: vuelve a iniciarlo');return;}
    marca.clear();
    commit(()=>{
      state.summary=null;for(const c of state.creatures){if(v.has(c.id)){c.init=v.get(c.id);delete c.fuera;}else{c.fuera=!(sinTurno(c)&&ids.includes(c.id));if(!c.fuera)delete c.fuera;c.init=null;}}monSiguen();
      state.active=true;state.turnIdx=0;sortInto(state);state.round=1;state.total=1;   // antes de ordenar: sin combate en marcha, sortInto borra las marcas «fuera»
      log(`Empieza el combate: ${nombres(L,40)}${sor.size?` · sorpresa: ${r.ids.map(id=>fac(id).name).join(', ')}`:''}`);
      state.turnIdx=firstAlive(0,1);log('Ronda 1',true);beginTurn(get(state.order[state.turnIdx]));
    },'Iniciar el combate');
    const q=state.creatures.filter(c=>c.fuera).length;toast(q?`Combate en marcha. ${cuantas(q)} del mapa ${q===1?'queda':'quedan'} fuera: con el clic derecho ${q===1?'entra':'entran'} cuando quieras`:'Combate en marcha',6000,true);
  }finally{empezando=false;}
}
async function entraCombate(ids){
  const L=state.creatures.filter(c=>ids.includes(c.id)&&fueraCb(c));if(!L.length||empezando)return;
  empezando=true;
  try{
    const mapa=state.mapaFoco,v=await iniciativas(L,new Set(),'Entrar en el combate');if(!v||state.mapaFoco!==mapa||!state.active)return;
    marca.clear();
    commit(()=>{for(const c of state.creatures)if(v.has(c.id)&&c.fuera){delete c.fuera;c.init=v.get(c.id);log(`${c.name} entra en el combate`);}for(const c of L)if(sinTurno(c))delete c.fuera;monSiguen();sortInto(state);},L.length===1?`${L[0].name} entra en el combate`:`Entran ${cuantas(L.length)} en el combate`);
  }finally{empezando=false;}
}
function saleCombate(ids){
  const L=state.creatures.filter(c=>ids.includes(c.id)&&!c.fuera);if(!state.active||!L.length)return;
  const van=new Set(L.map(c=>c.id)),n=state.order.length;let sig=null;
  for(let k=0;k<n&&!sig;k++){const c=get(state.order[(state.turnIdx+k)%n]);if(c&&!van.has(c.id)&&!skipped(c))sig=c.id;}   // si se va quien tiene el turno, pasa al siguiente
  if(!sig){toast('No quedaría nadie en el combate: termínalo');return;}
  marca.clear();
  commit(()=>{const cur=state.order[state.turnIdx];for(const c of L){c.fuera=true;log(`${c.name} sale del combate y sigue en el mapa`);}monSiguen();state.turnIdx=state.order.indexOf(sig);sortInto(state);if(cur!==sig)beginTurn(get(sig));},L.length===1?`${L[0].name} sale del combate`:`Salen ${cuantas(L.length)} del combate`);
}
/* «Empezar», pulsado en la página «Mapa»: si hay fichas elegidas, o alguna que no se ve, el combate empieza solo con las que tocan. Devuelve si se encarga */
ganchos.empezar=()=>{
  if(cbPag!=='mapa'||!vivo()||esPer())return false;
  const L=elegibles();if(!L.length||(!marca.size&&L.length===state.creatures.filter(c=>!sinTurno(c)).length&&!L.some(c=>c.init==null&&!isPC(c))))return false;   // con todas a la vista y la iniciativa de las del máster ya tirada, el «Empezar» de siempre
  iniciaCombate(L.map(c=>c.id));return true;
};
ganchos.entra=entraCombate;   // el botón de su fila en la lista de iniciativa
/* ---------- las fichas: ocultarlas a los jugadores y enseñar o no su nombre ----------
   Las ocultas no salen de la app (mesa-estudio.js, mandos.js) y el máster las ve medio transparentes, con un ojo tachado. El personaje de un jugador no se oculta. El nombre vale igual en este tablero y en la mesa. */
const elegidas=()=>state.creatures.filter(c=>c.pos&&(marca.size?marca.has(c.id):c.id===state.expanded)),ocultables=L=>L.filter(c=>!isPC(c));
function ocultar(L){
  L=ocultables(L);if(!L.length)return;
  const v=!L.every(c=>c.oculto);commit(()=>{for(const c of L)c.oculto=v;if(!v&&state.mapa)MapasTacticos.mira(state,mtD(state.mapaFoco));},v?'Ocultar a los jugadores':'Mostrar a los jugadores');
}
function nombreItems(L){
  const v=!L.every(c=>MapasTacticos.verNombre(state.mapa,c,isPC(c))),n=L.length>1?`los nombres (${L.length})`:'el nombre',pon=(x,t)=>commit(()=>{for(const c of L)if(x===null)delete c.nomb;else c.nomb=x;},t),r=[{t:(v?'Mostrar ':'Quitar ')+n,fn:()=>pon(v,v?'Mostrar el nombre':'Quitar el nombre')}];
  if(L.some(c=>typeof c.nomb==='boolean'))r.push({t:'Nombre como el resto del mapa',fn:()=>pon(null,'Nombre como el resto del mapa')});
  return r;
}
function menuNombres(b){
  const L=elegidas(),a=state.mapa.nombres||'',op=(k,t)=>({t,marcado:a===k,fn:()=>commit(()=>{MapasTacticos.ponerMapa(state,state.mapaFoco,{nombres:k});},'Nombres de las fichas')});
  const de=L.length===1?L[0].name+': ':'';
  mtMenuAbre(b,'Nombre debajo de las fichas',[op('','En todas'),op('pj','Solo en los personajes'),op('no','En ninguna'),...(L.length?nombreItems(L).map(x=>({...x,t:de?de+x.t.charAt(0).toLowerCase()+x.t.slice(1):x.t})):[])]);
}
/* ---------- los menús del clic derecho ---------- */
function menuFicha(id,x,y){
  const antes=elegidas().filter(c=>c.id!==id);if(!marca.has(id)&&!get(id).mnt)marca.clear();   // sobre una montura, las elegidas siguen: se les puede subir
  const L=marca.has(id)?state.creatures.filter(c=>marca.has(c.id)):[get(id)],ids=L.map(c=>c.id),una=L.length===1?L[0]:null,items=[],oc=ocultables(L).every(c=>c.oculto);
  if(!esPer()){
    if(!state.active)items.push({t:una?'Iniciar combate con ella':`Iniciar combate con estas ${L.length}`,fn:()=>iniciaCombate(ids)});
    else{const f=L.filter(c=>c.fuera).length;
      if(f)items.push({t:f===1?'Entra en el combate':`Entran en el combate (${f})`,fn:()=>entraCombate(ids)});
      if(f<L.length)items.push({t:L.length-f===1?'Sale del combate (sigue en el mapa)':`Salen del combate (${L.length-f})`,fn:()=>saleCombate(ids)});}
  }
  items.push(...monItems(L,antes,x,y),...xvItems(L,x,y));
  if(una)items.push({t:'Abrir su ficha',fn:()=>mpFicha(id)});
  if(ocultables(L).length)items.push({t:oc?'Mostrar a los jugadores':'Ocultar a los jugadores',fn:()=>ocultar(L)});
  items.push(...nombreItems(L));
  items.push({t:'Luz que lleva…',fn:()=>menuLleva(L,x,y)},{t:'Visión en la oscuridad…',fn:()=>menuOsc(L,x,y)});
  if(una&&plano())items.push({t:verComo===id?'Dejar de ver lo que ve':'Ver lo que ve',marcado:verComo===id,fn:()=>{verComo=verComo===id?'':id;mpPinta();}});
  items.push({t:una?'Quitar del tablero':`Quitar del tablero (${L.length})`,fn:()=>commit(()=>{MapasTacticos.quitarPos(state,state.mapaFoco,ids);},'Quitar del tablero')});
  if(marca.size>1)items.push({t:'Soltar la selección',fn:limpia});
  mtMenuAbre(mpAnclaEn(x,y),una?una.name:cuantas(L.length),items);
}
function menuTablero(x,y,ev){
  const T0=enTablero(),V=T0.filter(aLaVista),n=state.mapa.niebla,items=[],elige=L=>{marca.clear();L.forEach(c=>marca.add(c.id));mpPinta();},ob=cosaBajo(ev);
  if(ob>=0){items.push(cosaItem(ob,true));if(!Plano.conTexto(Plano.cosas(plano())[ob].k))items.push(cosaHace(ob));}
  {const q=punto(ev),c=MapasTacticos.celdaEn(state.mapa,q.x,q.y),i=plano()?Plano.efectoEn(plano(),c.x,c.y):-1;if(i>=0){const f=Plano.efectos(plano())[i];items.push({t:`Efecto «${f.n||Plano.efecto(f.k).n}»…`,fn:()=>menuFx(i,x,y)});}}
  if(!state.active&&!esPer()&&V.length)items.push({t:`Iniciar combate con las que se ven (${V.length})`,fn:()=>iniciaCombate(V.map(c=>c.id))});
  if(!state.active&&!esPer()&&T0.length>V.length)items.push({t:`Iniciar combate con todas (${T0.length})`,fn:()=>iniciaCombate(T0.map(c=>c.id))});
  if(T0.length)items.push({t:'Seleccionar todas',fn:()=>elige(T0)});
  if(T0.some(isPC))items.push({t:'Seleccionar a los personajes',fn:()=>elige(T0.filter(isPC))});
  const P=plano();if(P&&Plano.leyenda(P,{todos:true}).length)for(const [q,t] of [['yo','la leyenda en mi mapa'],['mesa','la leyenda a los jugadores']]){const si=Plano.veLeyenda(P,q);items.push({t:(si?'Ocultar ':'Mostrar ')+t,fn:()=>leyendaVer(q,!si)});}
  if(verComo)items.push({t:'Dejar de ver lo que ve',fn:()=>{verComo='';mpPinta();}});
  items.push({t:n&&n.on?'Quitar la niebla':'Poner la niebla de guerra',fn:nieblaOn},{t:'Poner una luz aquí…',fn:()=>menuPonLuz(x,y,ev)},{t:'Poner un efecto en las casillas…',fn:()=>{verFx=true;barra();$('#mpefec [data-h]').focus();}},{t:'Luz del mapa…',fn:()=>menuAmb(x,y)},{t:'Monturas y transportes…',fn:()=>monMenu(mpAnclaEn(x,y))},{t:'Paredes, puertas y objetos…',fn:()=>gesDesdeTablero(state.mapaFoco)});
  mtMenuAbre(mpAnclaEn(x,y),'Mapa',items);
}
document.addEventListener('contextmenu',e=>{
  if(e.defaultPrevented||!vivo()||mpColocando()||!(e.target.closest&&e.target.closest('#mptab'))||e.target.closest('.mp-area'))return;
  e.preventDefault();const k=e.target.closest('.mtk');
  if(herr){herramienta('');return;}
  const pu=e.target.closest('.pl-h'),lz=e.target.closest('.mp-luz'),oj=e.target.closest('.pl-ojo');
  if(oj)return menuCosa(+oj.dataset.ojo,e.clientX,e.clientY);if(pu)return menuPuerta(+pu.dataset.pl,e.clientX,e.clientY);if(lz)return menuLuz(+lz.dataset.luz,e.clientX,e.clientY);
  if(k)return menuFicha(k.dataset.id,e.clientX,e.clientY);
  const ev={clientX:e.clientX,clientY:e.clientY},q=punto(ev),o=MapasTacticos.origen(state.mapa),cs=state.mapa.casilla,w=plano()&&cosaBajo(ev)<0?Plano.cerca(plano(),(q.x-o.x)/cs,(q.y-o.y)/cs,.22,s=>s[0]==='m'):null;
  if(w)menuPared(w.i,e.clientX,e.clientY,ev);else menuTablero(e.clientX,e.clientY,ev);
});
document.addEventListener('click',e=>{
  if(herr||!vivo()||!e.target.closest||!e.target.closest('#mpplano'))return;const pu=e.target.closest('.pl-h'),lz=e.target.closest('.mp-luz'),oj=e.target.closest('.pl-ojo');
  if(oj)menuCosa(+oj.dataset.ojo,e.clientX,e.clientY);else if(pu)pulsaPuerta(+pu.dataset.pl,e.clientX,e.clientY,e.shiftKey);else if(lz)menuLuz(+lz.dataset.luz,e.clientX,e.clientY);
});
document.addEventListener('dblclick',e=>{const k=!herr&&vivo()&&e.target.closest&&e.target.closest('#mpfichas .mtk');if(k)mpFicha(k.dataset.id);});
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('#mappanel [data-mpx]');if(!b||!vivo())return;
  const n=state.mapa.niebla;
  switch(b.dataset.mpx){
    case 'inicia':{const ids=elegibles().map(c=>c.id);if(state.active)entraCombate(ids);else iniciaCombate(ids);break;}
    case 'rango':verRango=!verRango;rangoPinta();break;
    case 'niebla':nieblaOn();break;
    case 'efectos':verFx=!verFx;if(!verFx&&deFx())herramienta('');else barra();break;
    case 'oculta':ocultar(elegidas());break;
    case 'nombres':menuNombres(b);break;
    case 'monturas':monMenu(b);break;
    case 'herr':herramienta(b.dataset.h);break;
    case 'todo':pon(Niebla.todo(n,true),'Destapar todo el mapa');break;
    case 'nada':pon(enTorno(Niebla.todo(n,false)),'Tapar todo el mapa',true);break;
    case 'plano':gesDesdeTablero(state.mapaFoco);break;
  }
});
document.addEventListener('click',e=>{const b=vivo()&&e.target.closest&&e.target.closest('#mpelelista button');if(!b)return;if(b.dataset.ley)leyendaOjo(b.dataset.ley);else senala(b.dataset.leyve);});
document.addEventListener('change',e=>{const q=e.target.dataset&&e.target.dataset.leyquien;if(q&&vivo())leyendaVer(q,e.target.checked);});
document.addEventListener('change',e=>{if(e.target.id==='mp-leyenda'&&vivo()){const v=e.target.value;cambiaP(p=>({...p,ley:v}),'Leyenda del mapa');}});
document.addEventListener('change',e=>{if(e.target.id==='mp-vision'&&vivo()&&state.mapa.niebla)pon({...state.mapa.niebla,r:+e.target.value},'Visión de los personajes',true);});
const enMarca=id=>marca.has(id);
const enPantalla=(x,y)=>{const r=$('#mptab').getBoundingClientRect(),m=state.mapa,o=MapasTacticos.origen(m);return {x:r.left+(o.x+x*m.casilla)/MapasTacticos.anchoPx(m)*r.width,y:r.top+(o.y+y*m.casilla)/MapasTacticos.altoPx(m)*r.height};};   // un punto del tablero, en casillas
const luzOps=()=>fuentes().map(f=>({id:f.id,t:fTxt(f)}));
export {efectosOps as xpEfectos,ponEfecto as xpPonEfecto,elegidas as xpElegidas,punto as xpPunto,sitio as xpSitio,metros as xpMetros,cadaUna as xpCadaUna,luzOps as xpFuentes,enPantalla as xpEnPantalla,llega as xpLlega,sentidos as xpSentidos,pinta as xpPinta,rangoPinta as xpRango,destinoTxt as xpDestino,clicFicha as xpClic,mueve as xpMueve,unPaso as xpPaso,andado as xpAndado,enMarca as xpMarcada,tapada as xpTapada,velocidad as xpVelocidad,iniciaCombate as xpIniciaCombate,entraCombate as xpEntraCombate,saleCombate as xpSaleCombate};
