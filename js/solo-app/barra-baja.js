/* ===== La barra baja (SOLO la app de escritorio; la pide js/servicios/arranque.js con cargaSoloApp('barra-baja',{css:true}) =====
   La placa de latón (libro-placa.css), que en la web va clavada sobre el borde superior del libro, en la app baja al borde de abajo de la ventana, al 100 % del
   ancho, y se puede ocultar: queda una pestaña de latón en el borde para volver a sacarla. Es la misma header.bar (sus ids y su JS intactos); aquí solo se
   le añaden los accesos rápidos y el botón de ocultar. El CSS (css/solo-app/barra-baja.css) la coloca; libroMide (portada-estanteria.js) sube el libro al
   quedar libre el borde de arriba y le deja a la barra su sitio (--bb-alto, 0 con la barra oculta).
   Accesos rápidos: las cuatro secciones (resaltada la actual), Combate (con la ronda cuando hay uno en curso), dados sueltos (d20 y los demás, a la bandeja de
   dados de siempre), historial de tiradas, paleta de comandos (Ctrl K) y tablero del máster (tecla T). No toma ninguna tecla nueva.
   Solo se ve donde ya se veía la placa (≥ 900 px y con un libro abierto); fuera de eso la cabecera sigue como estaba. */
import {$,esApp} from '../servicios/utilidades-iniciales.js';
import {dadosBandeja} from '../servicios/dados-bandeja.js';

const KEY='hdm-barra-baja-oculta';
const SECCIONES=[['campana','#i-bq-camp','Campaña'],['personajes','#i-bq-pj','Personajes'],['compendio','#i-bq-comp','Compendio'],['utilidades','#i-bq-util','Utilidades']];
const DADOS=[4,6,8,10,12,100,20];   // el d20 el último: el más a mano, junto a lo demás de la derecha; con poco ancho, los otros dados salen en una bandeja sobre la barra (botón «más»)
const dado=d=>`<button type="button" class="bb-b bb-d${d===20?' bb-d20':''}" data-bb-dado="${d}" title="Tirar un d${d} (sale en la bandeja de dados)">${d===20?svg('#i-d20'):''}<span>d${d}</span></button>`;
const cierraDados=()=>{const g=$('#bb-dados');if(!g||!g.classList.contains('abierto'))return false;g.classList.remove('abierto');const m=g.querySelector('.bb-mas');if(m)m.setAttribute('aria-expanded','false');return true;};
const R=document.documentElement;
const svg=(id,cl)=>`<svg class="ic${cl?' '+cl:''}" aria-hidden="true"><use href="${id}"/></svg>`;
let barra=null,pestana=null,iniciado=false;

const guardada=()=>{try{return localStorage.getItem(KEY)==='1';}catch{return false;}};
function oculta(v){   // oculta o muestra la barra; se recuerda entre sesiones
  R.classList.toggle('bb-oculta',!!v);
  try{localStorage.setItem(KEY,v?'1':'0');}catch{}
  if(pestana)pestana.setAttribute('aria-expanded',String(!v));
  const ob=$('#bb-ocultar');if(ob)ob.setAttribute('aria-expanded',String(!v));
  dispatchEvent(new Event('resize'));   // libroMide y el tablero vuelven a medir (la barra dejó o recuperó su sitio)
  if(v){cierraDados();if(barra&&barra.contains(document.activeElement))document.activeElement.blur();}
}

function monta(){
  barra=document.querySelector('header.bar .bar-in');if(!barra)return false;
  const brand=barra.querySelector('.brand'),q=barra.querySelector('.placa-q'),nav=barra.querySelector('.nav');
  const sec=document.createElement('nav');sec.className='bb-sec';sec.setAttribute('aria-label','Secciones');sec.setAttribute('data-solo-app','');
  sec.innerHTML=SECCIONES.map(([b,i,t])=>`<a class="bb-b" href="#${b}" data-bb-blk="${b}" title="${t}">${svg(i)}<span>${t}</span></a>`).join('');
  const rap=document.createElement('div');rap.className='bb-rap';rap.setAttribute('role','toolbar');rap.setAttribute('aria-label','Accesos rápidos');rap.setAttribute('data-solo-app','');
  rap.innerHTML=
    `<a class="bb-b bb-cb" id="bb-cb" href="#combate" title="Ir al combate (C)">${svg('#i-sword')}<span>Combate</span></a>`
    +`<div class="bb-dados" id="bb-dados" role="group" aria-label="Dados">`
      +`<span class="bb-otros" id="bb-otros">`+DADOS.filter(d=>d!==20).map(d=>dado(d)).join('')+`</span>`
      +`<button type="button" class="bb-b bb-mas" data-bb="mas" aria-expanded="false" aria-controls="bb-otros" aria-label="Más dados" title="Más dados">${svg('#i-up')}</button>`
      +dado(20)+`</div>`
    +`<button type="button" class="bb-b" data-act="histopen" title="Historial de tiradas">${svg('#i-list')}<span>Historial</span></button>`
    +`<button type="button" class="bb-b" id="bb-tab" data-bb="tablero" title="Mostrar u ocultar el tablero del máster (T)" hidden>${svg('#i-scroll')}<span>Tablero</span></button>`
    +`<button type="button" class="bb-b" data-act="openpal" title="Paleta de comandos: ir a una página, abrir una ficha o aplicar daño (Ctrl+K)" aria-keyshortcuts="Control+K Meta+K">${svg('#i-bolt')}<span>Ctrl K</span></button>`;
  const ob=document.createElement('button');ob.type='button';ob.id='bb-ocultar';ob.className='bb-b bb-ocultar';ob.setAttribute('data-solo-app','');
  ob.setAttribute('aria-label','Ocultar la barra');ob.setAttribute('aria-expanded','true');ob.title='Ocultar la barra (queda una pestaña abajo para sacarla)';ob.innerHTML=svg('#i-down');
  brand.after(sec);(q||sec).after(rap);if(nav)nav.after(ob);else barra.append(ob);
  pestana=document.createElement('button');pestana.type='button';pestana.id='bb-pestana';pestana.className='bb-pestana';pestana.setAttribute('data-solo-app','');
  pestana.setAttribute('aria-label','Mostrar la barra');pestana.setAttribute('aria-expanded','true');pestana.title='Mostrar la barra';pestana.innerHTML=svg('#i-up');
  document.body.append(pestana);
  return true;
}

function refresca(){
  if(!barra)return;
  // la sección actual (la marca paginas.js en la .pagenav, aunque no se vea)
  const on=document.querySelector('.pagenav a.main.on'),b=on?on.dataset.blk:'';
  barra.querySelectorAll('.bb-sec .bb-b').forEach(a=>{const es=a.dataset.bbBlk===b;a.classList.toggle('on',es);if(es)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  // el combate: con uno en curso, la píldora de la cabecera (#nav-cbpill, jugador.js) lleva su texto; sin él, el acceso va igual a la pantalla de combate
  const pill=$('#nav-cbpill'),cb=$('#bb-cb'),vivo=!!pill&&!pill.hidden&&!!pill.textContent.trim();
  if(cb){cb.classList.toggle('vivo',vivo);const t=cb.querySelector('span'),n=vivo?pill.textContent.trim():'Combate';if(t.textContent!==n)t.textContent=n;cb.classList.toggle('on',document.documentElement.dataset.page==='combate');}
  // el tablero: solo donde existe (Combate, Campaña y Pantalla del máster); resaltado si está a la vista
  const T=window.__Tablero,tb=$('#bb-tab');
  if(tb){let hay=false;try{hay=!!(T&&T.disponible());}catch{}tb.hidden=!hay;tb.classList.toggle('on',hay&&R.classList.contains('tab-on'));}
}
let raf=0;const luego=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;try{refresca();}catch(e){console.warn('barra-baja',e);}});};

function inicia(){
  if(iniciado||!esApp())return;iniciado=true;
  if(!monta())return;
  R.classList.add('barra-baja');
  if(guardada())R.classList.add('bb-oculta');
  pestana.setAttribute('aria-expanded',String(!R.classList.contains('bb-oculta')));
  barra.addEventListener('click',e=>{
    const d=e.target.closest('[data-bb-dado]');
    if(d){const n=+d.dataset.bbDado;cierraDados();dadosBandeja({grupos:[{qty:1,sides:n}],etq:'d'+n,tipo:'otra',boton:d});return;}
    const ms=e.target.closest('[data-bb="mas"]');
    if(ms){const g=$('#bb-dados'),ab=!g.classList.contains('abierto');g.classList.toggle('abierto',ab);ms.setAttribute('aria-expanded',String(ab));return;}
    const t=e.target.closest('[data-bb="tablero"]');
    if(t){try{window.__Tablero&&window.__Tablero.oculta();}catch{}luego();return;}
    if(e.target.closest('#bb-ocultar'))oculta(true);
  });
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('#bb-dados'))cierraDados();},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cierraDados()){e.preventDefault();const m=$('#bb-dados .bb-mas');if(m)m.focus();}},true);   // Esc cierra la bandeja de dados sueltos (y no abre el menú de la app)
  pestana.addEventListener('click',()=>{oculta(false);const b=$('#bb-ocultar');if(b)b.focus({preventScroll:true});});
  new MutationObserver(luego).observe(R,{attributes:true,attributeFilter:['data-page','class']});
  const pill=$('#nav-cbpill');if(pill)new MutationObserver(luego).observe(pill,{attributes:true,attributeFilter:['hidden'],childList:true,characterData:true,subtree:true});
  addEventListener('hashchange',luego);document.addEventListener('hdm-prefs',luego);
  refresca();
  dispatchEvent(new Event('resize'));   // libroMide: ahora con la clase puesta, el libro sube y deja sitio abajo
}
window.__BarraBaja={oculta,estado:()=>({activa:iniciado&&R.classList.contains('barra-baja'),oculta:R.classList.contains('bb-oculta')}),refresca};
export {inicia};
