/* ===== Combate con momentos (SOLO la app de escritorio; la pide js/nucleo/arranque.js con cargaSoloApp('momentos')) =====
   Instantes que se enseñan en la mesa por encima de lo que haya y se van solos: la presentación de un jefe, un crítico y la victoria. No cambian la escena ni se recuerdan.
   - Presentar: a mano, desde el menú de clic derecho de la criatura o el botón de su ficha en el combate (data-act="presenta"). Si estaba oculta, además la muestra.
   - Crítico: solo, con un 20 natural en un ataque de la app (ganchos.critico, historial-tiradas.js); a mano, con «¡Crítico!» del panel, para los dados físicos.
   - Victoria: sola, al terminar el combate sin enemigos en pie; o a mano.
   Qué sale solo se elige en el panel de ventanas de mesa («Momentos del combate») y va en las preferencias de la cuenta (PREFS.momentos). El tinte de las fichas malheridas lo ponen
   mesaIniData y tacFichas (js/mesa/mesa-estudio.js) con mesaHerido. */
import {esc} from '../nucleo/utilidades-iniciales.js';
import {esJug} from '../nucleo/jugador.js';
import {PREFS} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {PREFKEY} from '../nucleo/impresion.js';
import {cTpl} from '../compendio/bestiario-datos.js';
import {state} from '../combate/estado-combate.js';
import {commit,esAliada,esPer,fac,ganchos,get,isPC,log,todasCriaturas,toast} from '../combate/combate.js';
import {render} from '../combate/combate-render.js';
import {mesaEst,mesaPanelRender,mesaTacRefresca,mesaVent,mesaViva1,tacTapada} from '../mesa/mesa-estudio.js';
import {mesaEnvia} from '../mesa/mesa-envio.js';
import {critico,gana,jefe,norm,victoria} from './momentos-core.js';

const pref=()=>norm(PREFS&&PREFS.momentos);
const abiertas=()=>mesaEst.abiertas||[];
/* las ventanas donde se está viendo el combate; el resto (una carta, una imagen en un iPad…) no se interrumpe */
const delCombate=()=>abiertas().filter(n=>{const E=mesaViva1(n);return mesaVent(n).que==='iniciativa'||!!E&&E.capas.some(c=>c.visible&&(['iniciativa','turno'].includes(c.tipo)||c.tipo==='mapa'));});
function manda(m,L){for(const n of L)mesaEnvia({...m,ventana:n});return L.length;}
/* a mano: donde se ve el combate o, si no se ve en ninguna, en todas. Avisa si no lo va a ver nadie */
function aMano(m){
  const A=abiertas();if(!A.length){toast('Abre una ventana de mesa para que lo vean los jugadores',4000);return false;}
  const L=delCombate(),D=L.length?L:A;
  if(D.every(n=>mesaVent(n).telon)){toast('El telón está bajado: súbelo para que se vea',4000);return false;}
  manda(m,D);return true;
}
function presenta(id){
  const c=get(id);if(!c||esJug())return;
  const m=cTpl(c)||{},img=[m.img,m.tok].find(s=>typeof s==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(s))||'';
  if(!aMano(jefe(c.name,img)))return;
  if(c.oculto)commit(()=>{c.oculto=false;if(state.mapa)MapasTacticos.mira(state,state);log(`${c.name} se muestra a los jugadores`);});
}

/* ---------- lo que sale solo ---------- */
/* un 20 natural en un ataque. De una criatura que los jugadores no ven no se dice nada: ni que ha atacado */
function alCritico(quien,cid){
  if(esJug()||!pref().critico)return;
  const c=cid?get(cid):todasCriaturas().find(x=>x.name===quien);
  if(c&&!isPC(c)&&(c.oculto||tacTapada(state,c)))return;
  if(cid&&!c)return;
  manda(critico(quien),delCombate());
}
let antes=null;
function foto(){
  if(esPer())return null;   // una persecución tiene su propio final
  const L=state.creatures.filter(c=>!c.fuera&&!c.mnt),en=L.filter(c=>!esAliada(c)),hu=(state.huidas||[]).filter(c=>!esAliada(c)&&!fac(c.factionId).pc);
  return {id:state.mapaFoco,activo:!!state.active,final:!!state.summary,enemigos:en.length+hu.length,enPie:en.filter(c=>c.hp>0).length,aliados:L.filter(c=>esAliada(c)&&c.hp>0).length,ronda:state.round};
}
function repasa(){   // tras cada pintado del combate
  const f=foto(),a=antes;antes=f;
  if(gana(a,f)&&pref().victoria&&!esJug())manda(victoria(a.ronda),SITIOS.length?SITIOS.filter(n=>abiertas().includes(n)):delCombate());
  if(f&&f.activo)SITIOS=delCombate();
}
let SITIOS=[];   // dónde se veía el combate: al terminarlo, el orden de iniciativa puede haberse retirado ya de la mesa

/* ---------- el panel de ventanas de mesa ---------- */
let abierto=false;
const OPC=[['critico','Un 20 natural al atacar'],['victoria','La victoria al terminar'],['herido','Teñir las fichas malheridas']];
function panel(){
  if(esJug())return '';const p=pref();
  return '<details class="mpmom"'+(abierto?' open':'')+'><summary>Momentos del combate</summary>'
    +'<div class="mpbtns"><button type="button" class="btn sm" data-mp="mom-critico">¡Crítico!</button><button type="button" class="btn sm" data-mp="mom-victoria">Victoria</button></div>'
    +'<p class="mpcon">Para presentar a una criatura, clic derecho sobre ella en el combate. Si su nombre lleva una coma, lo de detrás sale debajo como título.</p>'
    +'<fieldset class="mpmomf"><legend>Sale solo en la mesa</legend>'+OPC.map(([k,t])=>'<label class="chk"><input type="checkbox" data-mompref="'+k+'"'+(p[k]?' checked':'')+'> '+esc(t)+'</label>').join('')+'</fieldset></details>';
}
function accion(a){
  if(esJug())return;
  if(a==='critico'){const c=state.active&&!esPer()?get(state.order[state.turnIdx]):null;aMano(critico(c&&!c.oculto&&!tacTapada(state,c)?c.name:''));}
  else if(a==='victoria')aMano(victoria(0));
}
function inicia(){
  if(!window.__AppShell||!window.__AppShell.mesa||window.__Momentos)return;
  ganchos.momentos=repasa;ganchos.critico=alCritico;antes=foto();
  document.addEventListener('toggle',e=>{if(e.target instanceof Element&&e.target.matches('.mpmom')&&e.target.isConnected)abierto=e.target.open;},true);
  document.addEventListener('change',e=>{
    const k=e.target instanceof Element&&e.target.dataset.mompref;if(!k||esJug())return;
    PREFS.momentos={...pref(),[k]:e.target.checked};try{Store.set(PREFKEY,JSON.stringify(PREFS));}catch(x){console.warn('momentos',x);}
    if(k==='herido'){render();mesaTacRefresca();}
  });
  window.__Momentos={presenta,panel,accion};mesaPanelRender();
}
export {inicia,presenta,panel,accion};
