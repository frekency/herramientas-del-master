import './compendio-conjuros.js';
import {gkTab,VT_TIPOS} from './compendio-libros.js';
import {showView} from './paginas.js';
import {libroActual} from './portada-estanteria.js';
import {grMovOn} from './portada-barra-y-vida.js';
/* ---------- Cerrar y abrir entre libros (tanda 7) ----------
   Al pasar de un libro a otro (el catálogo, la campaña, cada libro del compendio y la hoja de un personaje) la cubierta común (libroMide) se
   queda quieta: la tapa del libro que sale se cierra hacia el lomo y se abre la del que entra. Es una View Transition de tipo libro-cambia
   (el CSS solo nombra el libro, «libro», durante ella) con showView() como cambio; la foto de cada libro la hace el navegador, sin clones.
   Dentro de un mismo libro siguen gkIr, gcIr y grPasa con su pase de página. Solo desde 900 px (en el móvil no hay cubierta común), fuera de
   la pantalla completa, con View Transitions con tipos (VT_TIPOS), con efectos y sin «menos movimiento»; si no, el cambio es en el acto, como
   siempre. Nunca bloquea: si la foto no llega en LIBRO_ESPERA ms se pinta igual, y a los LIBRO_TOPE ms la transición se salta. No se anida:
   con otra transición en curso (la de un libro o un pase de página), el cambio es en el acto */
const LIBRO_ESPERA=120,LIBRO_TOPE=1500;
let libroTr=null,libroHecho='';
// qué libro enseña una dirección: catalogo, campana, compendio:<libro> o hoja; null si no es un libro (combate, utilidades, la lista de personajes…)
function libroDe(url){
  const s=String(url||''),i=s.indexOf('#'),[a,b]=(i<0?'':s.slice(i+1)).split('/').map(x=>{try{return decodeURIComponent(x);}catch{return x;}});
  if(!a||a==='inicio')return 'catalogo';
  if(a==='campana'||a==='jugadores')return 'campana';
  if(a==='personajes')return b?'hoja':'lista';   // D9: la lista de personajes también es un libro
  if(a==='diario')return b?'diario:'+b:null;   // el libro del diario de un personaje
  if(a==='cronica')return 'cronica';   // La Crónica (tanda 4), con su cinta o capítulo dentro
  if(a==='criaturas'||a==='conjuros'||a==='referencia'||a==='homebrew')return 'compendio:'+a;
  if(a==='compendio'){let t=b||'';if(!t)try{t=Store.get('cm-last')||'';}catch{}return gkTab(t)?'compendio:'+t:null;}   // sin apartado, showView lleva al último
  return null;
}
function libroAnima(a,b){
  return !!a&&!!b&&a!==b&&VT_TIPOS&&grMovOn()&&document.visibilityState!=='hidden'&&matchMedia('(min-width:900px)').matches&&!document.documentElement.classList.contains('ficha-max');
}
function libroVtActiva(){try{return document.documentElement.matches(':active-view-transition');}catch{return false;}}
function libroCambia(){
  let hecho=false,vt=null;
  // el cambio: showView una vez; si redirige (location.replace: el jugador, #compendio sin apartado), se pinta aquí el destino y su hashchange ya no repinta
  const f=()=>{if(hecho)return;hecho=true;
    for(let i=0;i<3;i++){const h=location.hash;showView();if(location.hash===h)break;libroHecho=location.hash;}};
  try{vt=document.startViewTransition({update:f,types:['libro-cambia']});}catch{f();return;}
  libroTr=vt;
  const suelta=()=>{clearTimeout(tTope);if(libroTr===vt)libroTr=null;};
  const tTope=setTimeout(()=>{try{vt.skipTransition();}catch{}suelta();},LIBRO_TOPE);
  for(const p of [vt.updateCallbackDone,vt.ready])p.catch(()=>{});
  vt.finished.then(suelta,suelta);
  setTimeout(()=>{if(hecho)return;f();try{vt.skipTransition();}catch{}},LIBRO_ESPERA);   // si la transición no llega a empezar, el cambio se hace igual
}
/* cambiar de campaña (campgo) recarga la página: no cabe una transición continua. Antes de recargar, la tapa del libro visible se cierra
   (como libro-cierra) y, tras recargar, si se entra directo en la campaña (la marca de grIrCampana), su tapa se abre (libroAbre). Sin movimiento,
   en el móvil o sin libro a la vista, en el acto; si la animación no acaba, a los LIBRO_CIERRA_TOPE ms se recarga igual */
const LIBRO_CIERRA_TOPE=600;
function libroCierra(luego){
  let ya=false;const el=libroActual(),sigue=()=>{if(ya)return;ya=true;clearTimeout(t);luego();},t=setTimeout(sigue,LIBRO_CIERRA_TOPE);
  if(!el||!grMovOn()||!matchMedia('(min-width:900px)').matches){sigue();return;}
  try{el.animate([{transform:'perspective(2600px) rotateY(0deg)',filter:'brightness(1)'},{transform:'perspective(2600px) rotateY(90deg)',filter:'brightness(.45)'}],
    {duration:380,easing:'cubic-bezier(.5,0,.75,.4)',fill:'forwards'}).finished.then(sigue,sigue);}catch{sigue();}
}
function libroAbre(){
  const el=libroActual();if(!el||!grMovOn()||!matchMedia('(min-width:900px)').matches)return;
  try{el.animate([{transform:'perspective(2600px) rotateY(-90deg)',filter:'brightness(.45)'},{transform:'perspective(2600px) rotateY(0deg)',filter:'brightness(1)'}],
    {duration:420,easing:'cubic-bezier(.2,.6,.3,1)'});}catch{}
}
addEventListener('hashchange',e=>{
  if(libroHecho){const ya=location.hash===libroHecho;libroHecho='';if(ya)return;}   // la redirección ya pintada dentro de libroCambia
  if(!libroTr&&!libroVtActiva()&&libroAnima(libroDe(e.oldURL),libroDe(e.newURL))){libroCambia();return;}
  showView();
});

export {LIBRO_ESPERA,LIBRO_TOPE,libroTr,libroHecho,libroDe,libroAnima,libroVtActiva,libroCambia,LIBRO_CIERRA_TOPE,libroCierra,libroAbre};
