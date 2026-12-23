/* ===== La barra baja (SOLO la app de escritorio; la pide js/nucleo/arranque.js con cargaSoloApp('barra-baja',{css:true}) =====
   La placa de latón (libro-placa.css), que en la web va clavada sobre el borde superior del libro, en la app baja al borde de abajo de la ventana, al 100 % del
   ancho, y se puede ocultar: queda una pestaña de latón en el borde para volver a sacarla. Es la misma header.bar (sus ids y su JS intactos); aquí solo se
   le añaden los accesos rápidos y el botón de ocultar. El CSS (css/solo-app/barra-baja.css) la coloca; libroMide (portada-estanteria.js) sube el libro al
   quedar libre el borde de arriba y le deja a la barra su sitio (--bb-alto, 0 con la barra oculta).
   Accesos rápidos: las cuatro secciones (resaltada la actual), Combate (con la ronda cuando hay uno en curso), dados sueltos (d20 y los demás, a la bandeja de
   dados de siempre), ventanas de mesa abiertas (cuántas hay en un monitor y en un dispositivo, y su panel para manejarlas sin salir de donde se está), historial de tiradas, paleta de comandos (Ctrl K) y tablero del máster (tecla T). No toma ninguna tecla nueva.
   Los dados: el d20 siempre a mano y una flecha que despliega hacia arriba el resto (d4 a d100, y los botones − y + del número de dados). En la misma
   barra: el interruptor de visibilidad de las tiradas (solo el máster de una campaña de la cuenta: «Privadas» o «Públicas», el mismo modo que el historial),
   el selector Desv. · Normal · Vent. (solo vale para un d20 suelto: tira 2d20 y se queda con el menor o el mayor) y el indicador del número de dados
   (rueda del ratón, ↑ ↓ o los botones del desplegable; cuenta para el d20 y para el resto).
   Solo se ve donde ya se veía la placa (≥ 900 px y con un libro abierto); fuera de eso la cabecera sigue como estaba. */
import {$,esApp} from '../nucleo/utilidades-iniciales.js';
import {dadosBandeja} from '../dados/dados-bandeja.js';
import {mesaEst,mesaPanelToggle,mesaVent} from '../mesa/mesa-estudio.js';
import {mesaEsDisp} from '../mesa/mesa-envio.js';
import {histEsDM,histPublicasOn,histModo} from '../dados/historial-tiradas.js';

const KEY='hdm-barra-baja-oculta';
const SECCIONES=[['campana','#i-bq-camp','Campaña'],['personajes','#i-bq-pj','Personajes'],['compendio','#i-bq-comp','Compendio'],['utilidades','#i-bq-util','Mesa']];   // tanda 4: #utilidades lleva al catálogo con la cinta Mesa del máster
const DADOS=[4,6,8,10,12,100];   // los del desplegable; el d20, aparte y siempre a la vista
const MAXD=20;   // el tope de dados de una tirada desde la barra
let cant=1,adv=0;   // número de dados y ventaja (-1 desventaja, 0 normal, 1 ventaja): solo de la barra (la hoja y el combate llevan los suyos)
const etqD=n=>(cant>1?cant:'')+'d'+n;
const titD=n=>'Tirar '+(cant>1?cant+' ':'un ')+'d'+n+(n===20&&cant===1&&adv?' con '+(adv>0?'ventaja':'desventaja'):'')+' (sale en la bandeja de dados)';
const dado=d=>`<button type="button" class="bb-b bb-d${d===20?' bb-d20':''}" data-bb-dado="${d}" title="${titD(d)}">${d===20?svg('#i-d20'):''}<span>${etqD(d)}</span></button>`;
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
    +`<a class="bb-b" id="bb-xe" href="#explorar" title="Explorar un mapa, sin turnos ni iniciativa">${svg('#i-map')}<span>Explorar</span></a>`
    +`<div class="bb-dados" id="bb-dados" role="group" aria-label="Dados">`
      +`<button type="button" class="bb-b bb-d bb-vis" id="bb-vis" data-bb="vis" aria-pressed="false" hidden>${svg('#i-lock')}<span>Privadas</span></button>`
      +`<span class="bb-adv" id="bb-adv" role="group" aria-label="Ventaja del d20">`
        +[['-1','Desv.','D','Desventaja: tira dos d20 y te quedas con el menor'],['0','Normal','N','Normal: un d20'],['1','Vent.','V','Ventaja: tira dos d20 y te quedas con el mayor']]
          .map(([v,l,c,t])=>`<button type="button" data-bb-adv="${v}" aria-pressed="${+v===adv}" title="${t}"><span class="l">${l}</span><span class="c" aria-hidden="true">${c}</span></button>`).join('')+`</span>`
      +`<span class="bb-cant" id="bb-cant" role="spinbutton" tabindex="0" aria-label="Número de dados" aria-valuemin="1" aria-valuemax="${MAXD}" aria-valuenow="${cant}" title="Número de dados: rueda del ratón o ↑ ↓ (también en el desplegable)"><span id="bb-cant-n">×${cant}</span></span>`
      +`<button type="button" class="bb-b bb-mas" data-bb="mas" aria-expanded="false" aria-controls="bb-otros" aria-label="Más dados" title="Más dados">${svg('#i-up')}</button>`
      +dado(20)
      +`<div class="bb-otros" id="bb-otros" role="group" aria-label="Más dados">`
        +`<span class="bb-fila">`+DADOS.map(d=>dado(d)).join('')+`</span>`
        +`<span class="bb-paso" role="group" aria-label="Número de dados"><span class="bb-paso-t">Dados</span><button type="button" data-bb="menos" aria-label="Un dado menos">−</button><output id="bb-paso-n" aria-live="polite">${cant}</output><button type="button" data-bb="masuno" aria-label="Un dado más">+</button></span>`
      +`</div></div>`
    +`<button type="button" class="bb-b bb-mesas" id="bb-mesas" data-bb="mesas" aria-haspopup="dialog" hidden></button>`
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

/* los dados: lo que dice cada botón (nº de dados), el indicador, el selector de ventaja y la visibilidad de las tiradas */
function tira(n,boton){
  cierraDados();
  const q=cant,conAdv=n===20&&q===1&&adv!==0;   // la ventaja solo vale para un d20 suelto
  dadosBandeja(conAdv?{grupos:[{qty:2,sides:20}],elige:adv>0?'max':'min',etq:'d20 con '+(adv>0?'ventaja':'desventaja'),tipo:'otra',boton}
    :{grupos:[{qty:q,sides:n}],etq:etqD(n),tipo:'otra',boton});
}
function cambia(n){cant=Math.max(1,Math.min(MAXD,Math.trunc(+n)||1));pintaDados();}
function pintaDados(){
  if(!barra)return;
  barra.querySelectorAll('[data-bb-dado]').forEach(b=>{const n=+b.dataset.bbDado,s=b.querySelector('span');if(s.textContent!==etqD(n))s.textContent=etqD(n);b.title=titD(n);});
  const i=$('#bb-cant'),t=$('#bb-cant-n'),p=$('#bb-paso-n');
  if(t)t.textContent='×'+cant;if(p)p.textContent=String(cant);
  if(i){i.setAttribute('aria-valuenow',String(cant));i.classList.toggle('multi',cant>1);}
  const a=$('#bb-adv');
  if(a){a.classList.toggle('inerte',cant>1);a.querySelectorAll('[data-bb-adv]').forEach(b=>{const on=+b.dataset.bbAdv===adv;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});}
}
function visPinta(){
  const v=$('#bb-vis');if(!v)return;
  let dm=false,pub=false;try{dm=histEsDM();pub=dm&&histPublicasOn();}catch{}
  v.hidden=!dm;if(!dm)return;   // solo el máster de una campaña de la cuenta elige la visibilidad de sus tiradas
  v.classList.toggle('pub',pub);v.setAttribute('aria-pressed',String(pub));
  const s=v.querySelector('span'),n=pub?'Públicas':'Privadas';if(s.textContent!==n)s.textContent=n;
  v.querySelector('use').setAttribute('href',pub?'#i-eye':'#i-lock');
  v.title=pub?'Tiradas públicas: tus jugadores ven las nuevas. Pulsa para hacerlas privadas.':'Tiradas privadas: solo las ves tú. Pulsa para hacerlas públicas.';
}
/* las ventanas de mesa abiertas: cuántas hay en un monitor y cuántas en un dispositivo (atenuado si no hay ninguno conectado) */
function mesasPinta(){
  const b=$('#bb-mesas');if(!b)return;
  b.hidden=!(window.__AppShell&&window.__AppShell.mesa)||Store.campaigns.rol()==='jugador';if(b.hidden)return;
  const ab=mesaEst.abiertas||[],mon=ab.filter(n=>!mesaEsDisp(n)),dis=ab.filter(mesaEsDisp),info=n=>window.__Mandos?window.__Mandos.info(n):null,con=dis.some(n=>{const i=info(n);return i&&i.con.length;});
  const h=svg('#i-pantalla',mon.length?'':'apagado')+'<span class="bb-n">'+mon.length+'</span>'+(dis.length?svg('#i-movil',con?'':'apagado')+'<span class="bb-n'+(con?'':' apagado')+'">'+dis.length+'</span>':'');
  if(b.dataset.h!==h){b.dataset.h=h;b.innerHTML=h;}
  b.classList.toggle('on',ab.length>0);
  const t=ab.length?'Ventanas de mesa abiertas: '+ab.map(n=>{const i=mesaEsDisp(n)?info(n):null;return n+' ('+(mesaEsDisp(n)?(i&&i.con.length?i.con.join(', '):'dispositivo sin conectar'):'monitor')+(mesaVent(n).telon?', telón bajado':'')+')';}).join(' · '):'No hay ninguna ventana de mesa abierta';
  b.title=t;b.setAttribute('aria-label',t);
}
function refresca(){
  if(!barra)return;
  visPinta();mesasPinta();
  // la sección actual: <html data-blk> (la pone showView en paginas.js; antes, la marca de la barra de secciones, que ya no existe)
  const b=R.dataset.blk||'';
  barra.querySelectorAll('.bb-sec .bb-b').forEach(a=>{const es=a.dataset.bbBlk===b;a.classList.toggle('on',es);if(es)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  // el combate: con uno en curso, la píldora de la cabecera (#nav-cbpill, jugador.js) lleva su texto; sin él, el acceso va igual a la pantalla de combate
  const pill=$('#nav-cbpill'),cb=$('#bb-cb'),vivo=!!pill&&!pill.hidden&&!!pill.textContent.trim();
  if(cb){cb.hidden=Store.campaigns.rol()==='jugador';   // el jugador (también el máster en «ver como jugador») no entra al combate
    cb.classList.toggle('vivo',vivo);const t=cb.querySelector('span'),n=vivo?pill.textContent.trim():'Combate';if(t.textContent!==n)t.textContent=n;const en=document.documentElement.dataset.page==='combate',xe=$('#bb-xe'),exp=en&&/^#explorar/.test(location.hash);cb.classList.toggle('on',en&&!exp);xe.classList.toggle('on',exp);xe.hidden=cb.hidden;}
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
    if(d){tira(+d.dataset.bbDado,d);return;}
    const av=e.target.closest('[data-bb-adv]');if(av){adv=+av.dataset.bbAdv;pintaDados();return;}
    const vs=e.target.closest('[data-bb="vis"]');if(vs){if(histEsDM())histModo(!histPublicasOn());visPinta();return;}
    const mn=e.target.closest('[data-bb="menos"],[data-bb="masuno"]');if(mn){cambia(cant+(mn.dataset.bb==='menos'?-1:1));return;}
    const ms=e.target.closest('[data-bb="mas"]');
    if(ms){const g=$('#bb-dados'),ab=!g.classList.contains('abierto');g.classList.toggle('abierto',ab);ms.setAttribute('aria-expanded',String(ab));return;}
    const t=e.target.closest('[data-bb="tablero"]');
    if(t){try{window.__Tablero&&window.__Tablero.oculta();}catch{}luego();return;}
    if(e.target.closest('[data-bb="mesas"]')){mesaPanelToggle();return;}
    if(e.target.closest('#bb-ocultar'))oculta(true);
  });
  const ind=$('#bb-cant');
  ind.addEventListener('wheel',e=>{e.preventDefault();cambia(cant+(e.deltaY<0?1:-1));},{passive:false});
  ind.addEventListener('keydown',e=>{
    const k=e.key,n=k==='ArrowUp'||k==='ArrowRight'||k==='+'?cant+1:k==='ArrowDown'||k==='ArrowLeft'||k==='-'?cant-1:k==='Home'?1:k==='End'?MAXD:/^[1-9]$/.test(k)?+k:0;
    if(!n||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();e.stopPropagation();cambia(n);});   // sus teclas no llegan a los atajos del combate (flechas, 1-4…)
  barra.addEventListener('pointerenter',visPinta);barra.addEventListener('focusin',visPinta);   // la campaña activa o el rol pueden haber cambiado desde la última vez
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('#bb-dados'))cierraDados();},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cierraDados()){e.preventDefault();const m=$('#bb-dados .bb-mas');if(m)m.focus();}},true);   // Esc cierra la bandeja de dados sueltos (y no abre el menú de la app)
  pestana.addEventListener('click',()=>{oculta(false);const b=$('#bb-ocultar');if(b)b.focus({preventScroll:true});});
  new MutationObserver(luego).observe(R,{attributes:true,attributeFilter:['data-page','data-blk','class']});
  const pill=$('#nav-cbpill');if(pill)new MutationObserver(luego).observe(pill,{attributes:true,attributeFilter:['hidden'],childList:true,characterData:true,subtree:true});
  addEventListener('hashchange',luego);document.addEventListener('hdm-prefs',luego);document.addEventListener('hdm-mesa',mesasPinta);
  refresca();pintaDados();
  dispatchEvent(new Event('resize'));   // libroMide: ahora con la clase puesta, el libro sube y deja sitio abajo
}
window.__BarraBaja={oculta,estado:()=>({activa:iniciado&&R.classList.contains('barra-baja'),oculta:R.classList.contains('bb-oculta')}),refresca};
export {inicia};
