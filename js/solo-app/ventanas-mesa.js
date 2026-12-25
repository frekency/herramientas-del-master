/* ===== Las ventanas de mesa abiertas, siempre a mano (SOLO la app de escritorio; la pide js/nucleo/arranque.js con cargaSoloApp('ventanas-mesa',{css:true}) =====
   Fuera de la Pantalla del máster (que ya tiene sus pestañas), una tira pegada sobre la barra baja (#mesatira) enseña cada ventana abierta: dónde está, qué enseña y si tiene el
   telón bajado. Sin ninguna abierta no hay tira. Al pulsar una se abre #mesaflota: una ventana flotante, NO modal, con lo que ven los jugadores en directo y sus mandos. No cambia de
   página ni se lleva el foco del teclado (los botones no lo toman y el marco lo devuelve): se sigue jugando debajo, con sus atajos. Se mueve por su cabecera y se queda abierta hasta
   que se cierra. Las fichas del mapa se arrastran también en ella (mesaFichaMueve). El hueco de la tira lo reserva --bb-alto (barra-baja.css, html.vt-on). */
import {esc,ic} from '../nucleo/utilidades-iniciales.js';
import {esJug} from '../nucleo/jugador.js';
import {msCargasHTML,msCargaVer,mesaEst,mesaFichaMueve,mesaPanelToggle,mesaQue,mesaTelon,mesaVent,mpPonHTML,msEspejo,msVentana} from '../mesa/mesa-estudio.js';
import {mesaAbre,mesaCierra,mesaEsDisp} from '../mesa/mesa-envio.js';

const R=document.documentElement,espejo=msEspejo();
let tira=null,flota=null,n=0,listo=false,antes=null;   // n: la ventana que enseña la flotante (0: cerrada); antes: quién tenía el foco
const enPantalla=()=>R.classList.contains('mm-pantalla');
const abiertas=()=>mesaEst.abiertas||[];
const info=k=>mesaEsDisp(k)&&window.__Mandos?window.__Mandos.info(k):null;
const nombre=k=>{const i=info(k);return i&&i.nombre||'Ventana '+k;};
const pon=(e,h)=>{if(e.dataset.h!==h){e.dataset.h=h;e.innerHTML=h;}};

function pinta(){
  if(!tira)return;
  const L=abiertas(),ver=L.length>0&&!esJug()&&!enPantalla();
  if(R.classList.contains('vt-on')!==ver){R.classList.toggle('vt-on',ver);tira.hidden=!ver;dispatchEvent(new Event('resize'));}   // libroMide y el tablero le hacen sitio
  if(n&&(!ver||!L.includes(n)))cierra();
  if(!ver)return;
  pon(tira,'<span class="vt-t">En la mesa</span>'+L.map(k=>{const i=info(k),v=mesaVent(k),q=mesaQue(k),sin=i&&!i.con.length;
    return '<button type="button" class="vt-b" data-vt="'+k+'" aria-pressed="'+(k===n)+'" title="'+esc(nombre(k)+': '+q+(v.telon?' (telón bajado)':'')+(sin?' (sin ningún dispositivo conectado)':'')+'. Púlsala para verla y manejarla sin salir de aquí')+'">'
      +ic(mesaEsDisp(k)?'movil':'pantalla')+'<b>'+esc(nombre(k))+'</b><span>'+esc((v.telon?'Telón · ':'')+(sin?'Sin conectar · ':'')+q)+'</span></button>';}).join('')
    +'<button type="button" class="vt-b vt-mas" data-vt="panel" title="Abrir otra ventana, telón en todas y cuentas atrás">'+ic('plusc')+'<span>Más</span></button>');
  if(n)pintaFlota();
}
function monta(){
  const f=document.createElement('section');f.id='mesaflota';f.className='mesaflota';f.setAttribute('role','region');f.hidden=true;
  f.innerHTML='<header class="mf-cab"><b class="mf-n"></b><span class="mf-q"></span><button type="button" class="mf-x" data-mf="x" aria-label="Cerrar esta vista" title="Cerrar esta vista (la ventana de la mesa sigue abierta)">✕</button></header>'
    +'<div class="mf-ver"><iframe title="Lo que ven los jugadores" tabindex="-1"></iframe></div><div class="mf-act"></div>';
  document.body.append(f);flota=f;
  f.addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault();});   // el foco se queda donde estaba
  f.addEventListener('click',e=>{const b=e.target.closest('[data-mf]');if(b)hace(b.dataset.mf,b.dataset.id);});
  f.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();cierra();}});
  {const c=f.querySelector('.mf-cab');let a=null;   // moverla
    c.addEventListener('pointerdown',e=>{if(e.button||e.target.closest('button'))return;e.preventDefault();const r=f.getBoundingClientRect();a={x:e.clientX-r.left,y:e.clientY-r.top};c.setPointerCapture(e.pointerId);f.classList.add('arr');});
    c.addEventListener('pointermove',e=>{if(a)coloca(e.clientX-a.x,e.clientY-a.y);});
    const fin=()=>{a=null;f.classList.remove('arr');};c.addEventListener('pointerup',fin);c.addEventListener('pointercancel',fin);}
  f.querySelector('iframe').src='mesa.html';
}
function coloca(x,y){
  const r=flota.getBoundingClientRect();
  flota.style.left=Math.round(Math.max(4,Math.min(innerWidth-r.width-10,x)))+'px';flota.style.top=Math.round(Math.max(4,Math.min((tira.hidden?innerHeight:tira.getBoundingClientRect().top)-r.height-8,y)))+'px';flota.dataset.sitio='1';
}
function pintaFlota(){
  const v=mesaVent(n),d=mesaEsDisp(n),b=(a,t,p)=>'<button type="button" class="btn sm" data-mf="'+a+'"'+(p!==undefined?' aria-pressed="'+p+'"':'')+'>'+t+'</button>',f=flota.querySelector('.mf-n'),q=flota.querySelector('.mf-q');
  if(f.textContent!==nombre(n))f.textContent=nombre(n);
  const t=(v.telon?'Telón bajado · ':'')+mesaQue(n);if(q.textContent!==t)q.textContent=t;
  flota.setAttribute('aria-label',nombre(n)+': lo que ven los jugadores');
  const A=flota.querySelector('.mf-act');if(A.contains(document.activeElement))return;   // eligiendo en el desplegable
  pon(A,mpPonHTML(n)+msCargasHTML(n,id=>'data-mf="carga" data-id="'+esc(id)+'"')+(window.__Botin?window.__Botin.mandos(n):'')+(window.__Pedir?window.__Pedir.mandos(n):'')+b('telon',v.telon?'Subir el telón':'Bajar el telón',!!v.telon)+b('frente',d?'Ver el QR':'Traer al frente')+b('prepara','Preparar la escena')+b('cierra','Cerrar la ventana'));
}
function abre(k){
  if(k===n){cierra();return;}
  if(!flota)monta();
  if(window.__Mandos)window.__Mandos.carga();   // las escenas guardadas, para el desplegable
  n=k;espejo.reinicia();flota.hidden=false;pinta();
  if(!flota.dataset.sitio){coloca(innerWidth,innerHeight);delete flota.dataset.sitio;}   // la primera vez, abajo a la derecha (los mandos del turno quedan libres); si se movió, donde se dejó
  else{const r=flota.getBoundingClientRect();coloca(r.left,r.top);}
}
function cierra(){n=0;if(flota)flota.hidden=true;pinta();}
function hace(a,id){
  const k=n;
  if(a==='x')cierra();
  else if(a==='telon')mesaTelon(k);
  else if(a==='carga')msCargaVer(k,id);
  else if(a==='frente')mesaAbre(k);
  else if(a==='cierra')mesaCierra(k);
  else if(a==='prepara'){msVentana(k);location.hash='#mesa-master/pantalla';}
}
let iniciado=false;
function inicia(){
  if(iniciado||!window.__AppShell||!window.__AppShell.mesa)return;iniciado=true;
  tira=document.createElement('nav');tira.id='mesatira';tira.className='mesatira';tira.setAttribute('aria-label','Ventanas de mesa abiertas');tira.hidden=true;document.body.append(tira);
  tira.addEventListener('mousedown',e=>e.preventDefault());
  tira.addEventListener('click',e=>{const b=e.target.closest('[data-vt]');if(!b)return;if(b.dataset.vt==='panel')mesaPanelToggle();else abre(+b.dataset.vt);});
  document.addEventListener('hdm-mesa',pinta);
  new MutationObserver(pinta).observe(R,{attributes:true,attributeFilter:['class','data-page']});
  const marco=()=>flota&&flota.querySelector('iframe');
  addEventListener('message',e=>{const f=marco();if(!f||e.source!==f.contentWindow||e.origin!==location.origin||!e.data)return;
    if(e.data.mesaListo){listo=true;espejo.reinicia();}
    if(e.data.mesaToken&&n)mesaFichaMueve(n,e.data.mesaToken);});
  document.addEventListener('focusin',e=>{if(e.target!==marco())antes=e.target;});
  addEventListener('blur',()=>{setTimeout(()=>{if(document.activeElement!==marco()||!marco())return;marco().blur();window.focus();if(antes&&antes.isConnected&&antes!==document.body)antes.focus({preventScroll:true});},0);});   // tocar el mapa del marco no se queda con el teclado
  setInterval(()=>{if(n&&listo){const k=n;espejo.pasa(marco().contentWindow,k,()=>n===k);}},200);
  addEventListener('resize',()=>{if(!n)return;const s=flota.dataset.sitio,r=flota.getBoundingClientRect();if(s)coloca(r.left,r.top);else{coloca(innerWidth,innerHeight);delete flota.dataset.sitio;}});
  pinta();
}
export {inicia};
