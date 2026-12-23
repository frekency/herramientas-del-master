import '../nucleo/menu-contextual.js';   // cadena de evaluación (js/main.js): va tras menu-contextual y antes de arranque
import {$,esc,ic} from '../nucleo/utilidades-iniciales.js';
import {histPinta} from '../dados/historial-tiradas.js';
import {campNoCrea,renderAcct,renderCamps,SB_USER} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {esJug} from '../nucleo/jugador.js';
import {curView,safeApply} from '../compendio/compendio-rutas.js';
import {libroPasa,libroPuedePasar,paginaTr} from '../libro/libro-hoja.js';
import {pendAll,renderMods,renderRev} from '../compendio/modulos-pantalla.js';
import {loadCatalog} from '../cuenta/catalogo-comunidad.js';
import {cjRender} from '../personajes/personajes.js';
import {msRender} from './mesa-estudio-inspector.js';
import {updRefresca} from '../cuenta/copias.js';
import {lkPrefs,PREFS} from '../nucleo/descansos-bloqueo-y-aspecto.js';
/* ---------- El libro «Mesa del máster» («Mi mesa» para el jugador), tanda 1 ----------
   Lo que colgaba de la cinta «Mesa del máster» del catálogo pasa a ser UN libro con la carcasa común (las clases gk- de los libros del compendio,
   con su tela en [data-gklibro="mesa"]: css/mesa/libro-mesa-master.css). #view-mesa-master en index.html; ruta #mesa-master[/<página>] (route,
   viewOf y showView; libroDe le da su clave de libro, «mesa-master», para el cierre y la apertura entre libros).
   - Página izquierda: el índice por grupos (MM_GRUPOS), cada página un enlace a su ruta, con aria-current en la abierta. Cintas por el borde
     derecho (desde 900 px): una por página, del color de su grupo. Sin página elegida, la derecha es la portadilla.
   - Página derecha: la página elegida. Son los nodos de siempre, movidos a index.html con sus ids y sus data-act (mismos oyentes):
       cuenta     Cuenta y preferencias: el panel «me» que vivía en #acctmodal (#ac-user, #ac-via, #ac-sync, #ac-apis-btn, acsync, openio, acout…).
                  El acceso con llave y los paneles in/signup/reset/newpass/name/apis siguen en #acctmodal; acOpen()/acPane('me') con la
                  sesión iniciada traen aquí (acMeIr). Los avisos de la cuenta con el diálogo cerrado salen en #ac-msg-cuenta (acMsg).
                  Tanda 3b: debajo, desplegadas, las Preferencias (lo que era el diálogo #prefmodal: #mm-prefs, con #pf-dist, #pf-view,
                  #pf-peso, #upd-box, #hs-app, #pf-pantalla con #safe-btn y #pf-dados, #pf-lock). pfPinta las rellena al abrir la página
                  (lo que hacía data-act="pfopen"); pfopen y el aviso «Pon un PIN» del bloqueo traen aquí con el evento hdm-pfir (pfIr), que
                  lleva la página hasta las preferencias y pone el foco en su título (o en «Nuevo PIN»).
       historial  Historial de tiradas: lo que era #histmodal (#hist-vis, #hist-quien, #hist-tipo, #hist-lista, #hist-borrar). histAbre
                  (data-act="histopen": #histfab, #histbtn, la barra baja, «Ver historial» de la bandeja) trae aquí.
       novedades  Novedades: lo que era #view-cambios (#changelog-full, #cl-count). #cambios lleva aquí (showView).
     Tanda 4 (grupo Cuenta y ajustes, también el jugador):
       campanas           Campañas: lo que era el diálogo #campmodal, el gestor (#camp-list para renombrar, abrir, sincronizar y borrar;
                          #camp-sc, #camp-remote «Traer», #camp-vc control de cambios del escritorio, #camp-inv códigos de invitación,
                          #camp-join «Unirme con un código», #camp-first y #camp-form para crear campaña u one-shot). renderCamps al abrirla.
                          campOpen (data-act="campopen": «Crear campaña» y «Cambiar de campaña» del catálogo, «Primeros pasos») trae aquí
                          con el evento hdm-mmir (mmLleva), con el foco en el nombre de la nueva o en el título.
     Tanda 3, solo del máster (grupo Sesión):
       pantalla           la Pantalla del máster: lo que era #view-mesa (el estudio de la ventana de mesa: #ms-web, #ms-app, #ms-bar, #ms-lib,
                          #ms-prev, #ms-ov, #ms-under, #ms-insp; sus oyentes cuelgan ahora de #mm-pantalla). msRender al abrirla. #mesa lleva
                          aquí. En la app es una página ancha: [data-mmancha] en el libro quita el índice y las cintas, el libro va al 100 % y la página trae las
                          suyas (izquierda, la escena que se prepara; derecha, la ventana elegida; ver msBarra en mesa-estudio-inspector.js), y <html>
                          lleva la clase mm-pantalla (el tablero y la paleta la tratan como antes data-page="mesa"). En la web, el aviso
                          #ms-web en una página normal (sale en el índice, como antes salía la ruta con el aviso).
     Tanda 2, solo del máster (grupo Revisar):
       cambios-jugadores  lo que era #view-cambios-jugadores (#cj-count, #cj-lista; cjRender). #cambios-jugadores lleva aquí.
       modulos            lo que era #view-modulos (#md-count, #md-camp, #md-byo, #md-hb, #md-file, #md-urlform, #cat-q, #cat-grid, #md-exp…;
                          renderMods y loadCatalog). #modulos lleva aquí (también #hs-nomods y los «Gestionar módulos» del compendio).
       revision           lo que era #view-revision (#rv-count, #rv-n, #rv-ty, #rv-o, #rv-mod, #rv-list; renderRev). #revision lleva aquí.
                          Sale en el índice solo con algo pendiente (pendAll), como antes en el menú; la ruta siempre abre.
   - Visibilidad: cada página dice si la ve el jugador (jug): el jugador, solo Registro y Cuenta.
   - Pasar de página dentro del libro (índice y cintas), desde 900 px y con efectos: la página derecha gira (libroPasa, como en el compendio);
     si no, el enlace de siempre. En estrecho (≤899 px) el índice se pliega al abrir una página y queda «← Volver al índice» (data-gkent). */
/* Orden del índice (tandas 2 y 3): Sesión (solo máster: la Pantalla del máster), Revisar, Registro, Cuenta y ajustes. Las páginas van en MM_PAGINAS en el orden en que se leen; ver (opcional) dice si sale en el índice y las cintas (la Revisión,
   solo con algo pendiente, como antes): aunque no salga, su ruta se puede abrir (no desaparece la página mientras se está en ella) */
const MM_GRUPOS=[{id:'sesion',t:'Sesión',tela:'#6b1f1f'},{id:'revisar',t:'Revisar',tela:'#2e4a5c'},{id:'registro',t:'Registro',tela:'#5b2f1d'},{id:'ajustes',t:'Cuenta y ajustes',tela:'#7a4f0c'}];
const MM_PAGINAS=[
  // ancha: la página ocupa el pliego entero, con sus dos páginas y sin el índice ([data-mmancha]); la Pantalla del máster solo en la app (en la web, el aviso #ms-web en una página normal)
  {id:'pantalla',g:'sesion',t:'Pantalla del máster',cinta:'Pantalla',ic:'image',d:'La ventana de mesa: prepara la escena y envíala a los jugadores',jug:false,ancha:()=>mmEnApp()},
  {id:'cambios-jugadores',g:'revisar',t:'Cambios de jugadores',cinta:'Cambios',ic:'people',d:'Lo que los jugadores han cambiado en sus fichas',jug:false},
  {id:'modulos',g:'revisar',t:'Módulos',cinta:'Módulos',ic:'box',d:'Manuales, homebrew y el catálogo de la comunidad',jug:false},
  {id:'revision',g:'revisar',t:'Revisión',cinta:'Revisión',ic:'eye',d:'Lo importado que está pendiente de comprobar',jug:false,ver:()=>{try{return pendAll().length>0;}catch{return false;}}},
  {id:'historial',g:'registro',t:'Historial de tiradas',cinta:'Tiradas',ic:'d20',d:'Las tiradas de la campaña activa',jug:true},
  {id:'novedades',g:'registro',t:'Novedades',cinta:'Novedades',ic:'scroll',d:'Lo que ha cambiado en cada versión',jug:true},
  {id:'campanas',g:'ajustes',t:'Campañas',cinta:'Campañas',ic:'books',d:'Crear, renombrar, unirse con un código e invitar',jug:true},
  {id:'cuenta',g:'ajustes',t:'Cuenta y preferencias',cinta:'Cuenta',ic:'user',d:'Sincronización, copias y preferencias',jug:true}];
const MM={pag:''};
const mmEnApp=()=>!!(window.__AppShell&&window.__AppShell.mesa);   // la app de escritorio (la ventana de mesa existe): lo mismo que msApp del estudio
const mmAncha=p=>!!(p&&p.ancha&&p.ancha());
const mmDelRol=()=>{const j=esJug();return MM_PAGINAS.filter(p=>!j||p.jug);};   // las que este rol puede abrir
const mmVisibles=()=>mmDelRol().filter(p=>!p.ver||p.ver()||p.id===MM.pag);   // las del índice y las cintas (y la abierta)
const mmPuede=id=>!id||mmDelRol().some(p=>p.id===id);   // ¿se puede abrir esta página? (sin página: la portadilla)
const mmAbierta=id=>curView()==='mesa-master'&&MM.pag===id;   // ¿está abierta esta página del libro? (para repintarla cuando cambian sus datos)
/* la paleta de comandos (Ctrl K): el libro y sus páginas, con el nombre de este rol */
const mmPaleta=()=>[{n:mmNombre(),h:'mesa-master'},...mmVisibles().map(p=>({n:p.t,h:'mesa-master/'+p.id,sub:mmNombre()}))];
const mmNombre=()=>esJug()?'Mi mesa':'Mesa del máster';
const mmHref=id=>'#mesa-master'+(id?'/'+id:'');
const mmLibro=()=>$('#view-mesa-master .mm-libro');
function mmTexto(el,t){if(el&&el.textContent!==t)el.textContent=t;}
/* el nombre del libro (máster o jugador) en el lomo, la cabecera del índice, la portadilla y el título para el lector */
function mmCabecera(L){
  const n=mmNombre();
  mmTexto(L.querySelector('[data-mmtit]'),n);mmTexto(L.querySelector('[data-mmlomo]'),n);mmTexto(L.querySelector('[data-mmportit]'),n);
  mmTexto($('#view-mesa-master [data-mmh]'),n);
  mmTexto(L.querySelector('[data-mmlema]'),esJug()?'Tu cuenta, tus tiradas y lo nuevo de la app':'La pantalla de los jugadores, lo que revisar, tus tiradas, tu cuenta y lo nuevo de la app');
}
/* índice por grupos y cintas; solo se rehacen si cambian las páginas visibles o la abierta (no se pierde el foco al repintar lo mismo) */
function mmIndice(L,ps){
  const k=ps.map(p=>p.id).join()+'|'+MM.pag;
  if(L.dataset.mmk===k)return;
  L.dataset.mmk=k;
  const f=document.activeElement,foco=f&&L.contains(f)?f.getAttribute('href'):null,donde=f&&f.closest('[data-mmcintas]')?'[data-mmcintas]':'[data-mmindice]';
  const ind=L.querySelector('[data-mmindice]'),ci=L.querySelector('[data-mmcintas]');
  if(ind)ind.innerHTML=MM_GRUPOS.map(g=>{const l=ps.filter(p=>p.g===g.id);if(!l.length)return '';
    return `<section class="mm-grupo" aria-labelledby="mm-g-${g.id}"><h3 class="mm-grupo-t" id="mm-g-${g.id}">${esc(g.t)}</h3><ul class="mm-lista">`
      +l.map(p=>`<li><a class="mm-ent" href="${mmHref(p.id)}"${p.id===MM.pag?' aria-current="page"':''}>${ic(p.ic)}<span class="mm-ent-tx"><span class="mm-ent-t">${esc(p.t)}</span><span class="mm-ent-d">${esc(p.d)}</span></span></a></li>`).join('')
      +'</ul></section>';}).join('');
  if(ci)ci.innerHTML=ps.map(p=>{const g=MM_GRUPOS.find(x=>x.id===p.g)||MM_GRUPOS[0];
    return `<a class="gk-cinta mm-cinta" href="${mmHref(p.id)}"${p.id===MM.pag?' aria-current="page"':''} aria-label="${esc(p.t)}" title="${esc(p.t)}" style="--gk-tela:${g.tela}"><span class="gk-tela"><span>${esc(p.cinta)}</span></span></a>`;}).join('');
  if(foco){const n=L.querySelector(donde+' a[href="'+foco+'"]');if(n)try{n.focus({preventScroll:true});}catch{}}
}
/* lo que pinta cada página al abrirse (los datos de siempre: renderAcct, histPinta y la cuenta de versiones) */
function mmPinta(id){
  if(id==='cuenta'){
    try{renderAcct();}catch(e){console.warn('renderAcct',e);}
    const con=!!SB_USER,me=$('#mm-cuenta-me'),sin=$('#mm-cuenta-sin');if(me)me.hidden=!con;if(sin)sin.hidden=con;
    const b=$('#ac-apis-btn');if(b)b.hidden=!(window.__AppShell&&window.__AppShell.sonidosWeb)||campNoCrea();   // lo que hacía acOpen: las claves de APIs, solo en la app y solo la cuenta de DM
    pfPinta();
  }
  else if(id==='campanas'){try{renderCamps();}catch(e){console.warn('renderCamps',e);}}   // tanda 4: el gestor de campañas
  else if(id==='historial'){try{histPinta();}catch(e){console.warn('histPinta',e);}}
  else if(id==='novedades'){const l=$('#changelog-full'),n=l?l.children.length:0;mmTexto($('#cl-count'),`${n} versiones`);}
  // tanda 2: lo que pintaba showView al entrar en #modulos, #revision y #cambios-jugadores
  else if(id==='modulos'){try{renderMods();}catch(e){console.warn('renderMods',e);}try{loadCatalog();}catch(e){console.warn('loadCatalog',e);}}
  else if(id==='revision'){try{renderRev();}catch(e){console.warn('renderRev',e);}}
  else if(id==='cambios-jugadores'){try{cjRender();}catch(e){console.warn('cjRender',e);}}
  // tanda 3: lo que hacía showView al entrar en #mesa (msRender: en la web, el aviso #ms-web; en la app, el estudio y su vista previa)
  else if(id==='pantalla'){try{msRender();}catch(e){console.warn('msRender',e);}}
}
/* las Preferencias de la página Cuenta (tanda 3b): lo que hacía data-act="pfopen" al abrir el diálogo, sin abrir nada */
function pfPinta(){
  try{updRefresca();}catch(e){console.warn('updRefresca',e);}
  const v=$('#pf-view'),vw=$('#view');if(v&&vw)v.value=vw.value;
  {const d=$('#pf-dist');if(d)d.value=PREFS.dist;const p=$('#pf-peso');if(p)p.value=PREFS.peso;const c=$('#pf-dados');if(c)c.checked=PREFS.bandejaDados!==false;}
  try{lkPrefs();}catch(e){console.warn('lkPrefs',e);}
  try{safeApply();}catch(e){console.warn('safeApply',e);}   // el modo seguro y la bandeja (#pf-pantalla), según el rol de la campaña activa: el jugador no los ve
}
/* llevar a una página del libro con el foco en un elemento suyo (mmLleva): las preferencias (data-act="pfopen", el aviso «Pon un PIN» del
   bloqueo: la página Cuenta, desplazada hasta #mm-prefs y con el foco en su título o en «Nuevo PIN»; evento hdm-pfir) y el gestor de campañas
   (data-act="campopen": la página Campañas, con el foco en el nombre de la nueva o en su título; evento hdm-mmir). Si se llega desde otro
   libro, espera a que la página se vea (el cambio de libro tapa un momento) */
let mmPend=null;
function mmFoco(o){
  const s=o.seccion?$(o.seccion):null,n=$(o.foco);if(!n)return;
  let i=0;const prueba=()=>{
    if(!n.closest('[hidden]')&&n.getClientRects().length){if(s)try{s.scrollIntoView({block:'start'});}catch{}try{n.focus({preventScroll:!!s});}catch{}if(document.activeElement===n)return;}
    if(++i<30)setTimeout(prueba,60);};
  prueba();
}
function mmLleva(pag,o){
  if(!mmPuede(pag))return;
  if(mmAbierta(pag)){mmFoco(o);return;}
  mmPend={pag,o};location.hash=mmHref(pag);
}
function pfIr(foco){mmLleva('cuenta',{seccion:'#mm-prefs',foco:foco==='pin'?'#lk-new':'#pf-h'});}
document.addEventListener('hdm-pfir',e=>pfIr(e.detail&&e.detail.foco));
document.addEventListener('hdm-mmir',e=>{const d=e.detail||{};if(d.pag)mmLleva(d.pag,{seccion:d.seccion||'',foco:d.foco||'#mm-pag'});});
/* desde showView (#mesa-master[/<página>]): pinta el libro con la página elegida o, sin ella (o si no se puede ver), la portadilla */
function mmRuta(slug){
  const L=mmLibro();if(!L)return;
  const p=slug?mmDelRol().find(x=>x.id===slug)||null:null,antes=MM.pag;
  MM.pag=p?p.id:'';
  mmCabecera(L);mmIndice(L,mmVisibles());
  L.toggleAttribute('data-gkent',!!p);   // en estrecho: el índice se pliega y queda «Volver al índice» (como la entrada del compendio)
  // página ancha (la Pantalla del máster en la app): el libro a todo lo ancho ([data-libro-pleno]: libroMide), sin índice ni cintas, con sus propias dos páginas. La clase de <html> avisa al tablero de la app y a la
  // paleta (antes miraban data-page="mesa"); el tablero ya escucha los cambios de clase de <html>
  {const an=mmAncha(p);L.toggleAttribute('data-mmancha',an);L.toggleAttribute('data-libro-pleno',an);document.documentElement.classList.toggle('mm-pantalla',!!p&&p.id==='pantalla');}
  for(const s of L.querySelectorAll('.mm-pag'))s.hidden=!p||s.dataset.mm!==p.id;
  {const po=L.querySelector('[data-mmporta]');if(po)po.hidden=!!p;}
  {const d=L.querySelector('[data-mmder]');if(d)d.setAttribute('aria-label',p?p.t:'Portadilla');}
  if(p)mmPinta(p.id);
  if(antes!==MM.pag){
    const sc=$('#mm-pag');if(sc)sc.scrollTop=0;
    // otra página: si el foco no está en el libro (llega del catálogo, del botón flotante, de la bandeja…) o se ha quedado en un enlace del
    // índice plegado (estrecho), pasa a la página abierta, sin mover la ventana
    const f=document.activeElement;
    if(p&&sc&&(!f||f===document.body||!L.contains(f)||!f.getClientRects().length))try{sc.focus({preventScroll:true});}catch{}
  }
  if(mmPend&&p&&p.id===mmPend.pag){const o=mmPend.o;mmPend=null;mmFoco(o);}   // venía de mmLleva: hasta lo pedido (las preferencias, el nombre de la campaña nueva…)
  else if(mmPend&&MM.pag!==mmPend.pag)mmPend=null;
}
/* pasar a otra página del libro con el giro de la página derecha (desde 900 px y con efectos: libroPasa); el índice no cambia (solo se levanta la hoja) */
function mmIr(h){
  if(!h||h===location.hash)return;
  const ids=mmVisibles().map(p=>p.id),i0=ids.indexOf(MM.pag),i1=ids.indexOf(h.split('/')[1]||''),dir=i0<0||i1>=i0?'forward':'backward';
  const cambia=()=>new Promise(res=>{let fin=false;const f=()=>{if(fin)return;fin=true;res();};addEventListener('hashchange',f,{once:true});setTimeout(f,400);location.hash=h;});
  if(!(paginaTr||libroPuedePasar())){location.hash=h;return;}
  // a o desde una página ancha (la Pantalla del máster) la maqueta cambia (aparece o se va el índice): sin giro de hoja, el cambio en el acto
  {const de=MM_PAGINAS.find(p=>p.id===MM.pag),a=MM_PAGINAS.find(p=>p.id===(h.split('/')[1]||''));if(mmAncha(de)||mmAncha(a)){location.hash=h;return;}}
  const pg=c=>()=>{const L=mmLibro();return L&&L.querySelector(c);};
  libroPasa({dir,cambio:cambia,raiz:mmLibro,der:pg('.gk-der'),izq:pg('.gk-izq'),izqCambia:false});
}
document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!(e.target instanceof Element))return;
  const a=e.target.closest('.mm-libro a[href^="#mesa-master/"]');if(!a)return;
  const L=mmLibro();if(!L||!L.contains(a)||curView()!=='mesa-master')return;
  const h=a.getAttribute('href');if(h===location.hash)return;
  e.preventDefault();mmIr(h);
});
/* al salir del libro (showView, otra vista): fuera la marca de la Pantalla del máster en <html> (el tablero y la paleta la miran) */
function mmSale(){document.documentElement.classList.remove('mm-pantalla');MM.pag='';}   // al volver al libro, aunque sea a la misma página, cuenta como llegar (el foco pasa a la página)
export {MM_GRUPOS,MM_PAGINAS,mmVisibles,mmPuede,mmAbierta,mmPaleta,mmNombre,mmHref,mmRuta,mmSale,mmIr,pfPinta,pfIr};
