import './libro-hoja.js';
import {gkTab} from '../compendio/compendio-libros.js';
import {LIBROS_CM} from '../compendio/compendio.js';
import {showView} from '../nucleo/paginas.js';
import {libroActual} from '../portada/portada-estanteria.js';
import {esJug} from '../nucleo/jugador.js';
import {LIBRO_ESPERA,LIBRO_TOPE,libroMueve,libroVtActiva,libroFotograma,libroCopia,libroSitua,libroCopiaEstado,libroOculta,libroQuita,libroGira,libroOcupadoPon,paginaTr} from './libro-hoja.js';
/* ---------- Cerrar y abrir entre libros (tanda 7; efecto nuevo del prototipo transicion-libros.html) ----------
   Al pasar de un libro a otro (el catálogo, la campaña, cada libro del compendio, la lista, la hoja, el diario, La Crónica y el combate) el libro que sale
   se cierra como uno de verdad: su mitad derecha se levanta sobre el lomo (el centro de la caja) y cae sobre la izquierda enseñando por detrás
   la tapa (su cuero con el título), mientras el libro entero se corre W/4 a la derecha para quedar cerrado y centrado (480 ms). Un parpadeo
   oscuro (90 ms) tapa el cambio real (showView) y el libro que entra se abre al revés (520 ms). Unos 1,3 s en total.
   Cómo: el libro (libroActual) se parte con clones fijos hermanos suyos (mismo padre, así le siguen valiendo los selectores de su vista): la
   mitad izquierda (.libro-izq), la hoja (.libro-hoja, recortada a la mitad derecha) y la tapa (.libro-tapa, a la mitad izquierda y de la que
   solo se ve el cuero), girando con perspectiva proporcional a la hoja (LIBRO_K × W/2) y con su sombreado, y dos sombras (.libro-sombra). El
   original se oculta debajo sin moverse (libroMide lo sigue midiendo bien y nada desborda la ventana). Todo con la API de animaciones
   (element.animate), sin View Transitions. Ningún clon sobrevive a showView(): se quitan
   con el parpadeo al máximo, antes del cambio. Dentro de un mismo libro siguen gkIr, gcIr y grPasa con su pase de página. Solo desde 900 px
   (en el móvil no hay cubierta común), fuera de la pantalla completa, con efectos y sin «menos movimiento»; si no, el cambio es en el acto.
   Nunca bloquea: si los fotogramas no llegan en LIBRO_ESPERA ms se sigue igual, a los LIBRO_TOPE ms se corta y limpia, y Atrás u otro enlace
   durante el efecto lo cortan y pintan el destino. No se anida con otro cambio de libro ni con un pase de página (View Transition o libroPasa)
   en curso. Las piezas comunes (clones, giro, sombreado, guardas y constantes) están en libro-hoja.js, con el pase de página libroPasa */
const LIBRO_CIERRA=480,LIBRO_VELO=90,LIBRO_ABRE=520,LIBRO_EC='cubic-bezier(.5,0,.25,1)',LIBRO_EA='cubic-bezier(.3,0,.2,1)';
let libroTr=null,libroHecho='';
libroOcupadoPon(()=>!!libroTr);   // libroPasa no gira con un cambio de libro en curso
// qué libro enseña una dirección: catalogo, campana, compendio:<libro>, hoja o combate; null si no es un libro (utilidades, la mesa, los módulos…)
function libroDe(url){
  const s=String(url||''),i=s.indexOf('#'),[a,b]=(i<0?'':s.slice(i+1)).split('/').map(x=>{try{return decodeURIComponent(x);}catch{return x;}});
  if(!a||a==='inicio')return 'catalogo';
  if(a==='combate'||a==='explorar')return esJug()?null:'combate';   /* el libro del combate (fase L): main.wrap con la cubierta cobalto y latón; solo parte desde 900 px y con el estilo de cuero (libroActual); el jugador no lo ve (showView lo redirige: sin efecto) */
  if(a==='mapas')return esJug()?null:'mapas';   // la sección «Mapas» (solo máster)
  if(a==='generador-pnj')return esJug()?null:'generador-pnj';   // el Generador de PNJ (solo máster)
  if(a==='minijuegos')return esJug()?null:'minijuegos';   // los Minijuegos (solo máster)
  if(a==='puzles')return esJug()?null:'puzles';   // los Puzles (solo máster)
  if(a==='generador')return esJug()?null:'generador';   // el Generador de mapas (solo máster): un libro a todo lo ancho
  if(a==='campana'||a==='jugadores')return 'campana';
  if(a==='personajes')return b?'hoja':'lista';   // D9: la lista de personajes también es un libro
  if(a==='diario')return b?'diario:'+b:null;   // el libro del diario de un personaje
  if(a==='cronica')return 'cronica';   // La Crónica (tanda 4), con su cinta o capítulo dentro
  if(a==='mesa-master'||a==='cambios')return 'mesa-master';   // el libro Mesa del máster (tanda 1), con su página dentro; #cambios lleva a sus Novedades
  if((a==='modulos'||a==='revision'||a==='cambios-jugadores'||a==='mesa')&&!esJug())return 'mesa-master';   // tandas 2 y 3: las rutas viejas llevan a sus páginas (al jugador, a la portada)
  if(a==='criaturas'||a==='conjuros'||a==='referencia'||a==='homebrew')return 'compendio:'+a;
  if(a==='compendio'){let t=b||'';if(!t)try{t=Store.get('cm-last')||'';}catch{}return gkTab(t)?'compendio:'+t:null;}   // sin apartado, showView lleva al último
  return null;
}
// el título de la tapa de cada libro (por la clave de libroDe); los del compendio, el de su libro (LIBROS_CM)
function libroTitulo(k){
  k=String(k||'');
  if(k==='catalogo')return 'Catálogo';if(k==='campana')return 'Campaña';if(k==='hoja')return 'Hoja de personaje';if(k==='lista')return 'Personajes';
  if(k==='cronica')return 'La Crónica';if(k.startsWith('diario:'))return 'Diario';if(k==='combate')return 'Combate';if(k==='generador')return 'Generador de mapas';if(k==='mapas')return 'Mapas';if(k==='generador-pnj')return 'Generador de PNJ';if(k==='minijuegos')return 'Minijuegos';if(k==='puzles')return 'Puzles';
  if(k==='mesa-master')return esJug()?'Mi mesa':'Mesa del máster';
  if(k.startsWith('compendio:')){const t=k.slice(10),L=LIBROS_CM[t];return (L&&L.titulo)||t.charAt(0).toUpperCase()+t.slice(1);}
  return '';
}
// se anima el cambio de a a b si son dos libros distintos, no hay un pase de página en curso (libroPasa) y se mueve (libroMueve)
function libroAnima(a,b){
  return !!a&&!!b&&a!==b&&!paginaTr&&libroMueve();
}
// el libro a la vista, si se puede partir (no lo es La Crónica con su portada cerrada: es una tapa sola, sin páginas)
function libroPartible(){
  const el=libroActual();if(!el||!el.offsetWidth||!el.offsetHeight)return null;
  if(el.classList.contains('cr-vista')){const p=el.querySelector('.cr-portada');if(p&&!p.hidden&&p.getClientRects().length)return null;}
  return el;
}
/* parte el libro en clones fijos encima de él: la mitad izquierda (.libro-izq), la hoja (mitad derecha), la tapa (mitad izquierda, solo el
   cuero y el título) y dos sombras; el original, oculto debajo (las solapas del diario sobresalen por la izquierda; las cintas, por la
   derecha: los recortes dejan margen) */
function libroParte(el,titulo){
  const W=el.offsetWidth,H=el.offsetHeight,r=el.getBoundingClientRect();
  const izq=libroCopia(el,'libro-izq'),hoja=libroCopia(el,'libro-hoja'),tapa=libroCopia(el,'libro-tapa'),sL=document.createElement('div'),sR=document.createElement('div');
  sL.className='libro-sombra izq';sR.className='libro-sombra der';
  const t=document.createElement('div');t.className='libro-tapa-tit';t.textContent=titulo||'';t.style.fontSize=Math.round(Math.max(18,Math.min(42,W*.035)))+'px';tapa.append(t);
  const c={el,W,H,r,izq,hoja,tapa,sL,sR,nodos:[izq,sL,sR,tapa,hoja],anims:[],vuelve:null};
  el.after(izq,sL,sR,tapa,hoja);
  libroSitua(izq,r,0,W,H,59);libroSitua(hoja,r,0,W,H,61);libroSitua(tapa,r,0,W,H,61);libroSitua(sL,r,0,W/2,H,60);libroSitua(sR,r,W/2,W/2,H,60);
  libroCopiaEstado(el,izq);libroCopiaEstado(el,hoja);
  c.vuelve=libroOculta(el);
  return c;
}
// el parpadeo oscuro sobre el libro cerrado (la mitad de la caja, centrada): tapa el cambio real
function libroVeloSitio(v,c){
  Object.assign(v.style,{left:(c.r.left+c.W/4)+'px',top:c.r.top+'px',width:(c.W/2)+'px',height:c.H+'px'});
}
function libroVelo(c){
  const v=document.createElement('div');v.className='libro-velo';v.setAttribute('aria-hidden','true');libroVeloSitio(v,c);document.body.append(v);return v;
}
const libroVeloVa=(v,a,b)=>v.animate([{opacity:a},{opacity:b}],{duration:LIBRO_VELO,fill:'forwards'}).finished;
/* el motor: op.sale (cerrar el libro a la vista, con la tapa op.titulo0), op.cambio (el cambio real, una vez) y op.entra (abrir el libro que
   quede a la vista). Cada mitad solo si el libro se puede partir; si no, en el acto en ese punto. libroTr = {finished, skipTransition}
   mientras dura: skipTransition corta, hace el cambio si faltaba y limpia; corta() (Atrás u otro enlace) limpia sin hacerlo. Pase lo que
   pase (error, corte o tope), no queda ningún clon ni libro oculto */
function libroEfecto(op){
  let vivo=true,hecho=false,c=null,velo=null,oculto=null,fin=null;
  const tr={finished:new Promise(r=>{fin=r;}),skipTransition:()=>acaba(true),corta:()=>acaba(false)};
  const cambia=()=>{if(hecho)return;hecho=true;if(op.cambio)op.cambio();};
  const muestra=()=>{if(oculto){const v=oculto;oculto=null;v();}};
  const acaba=conCambio=>{
    if(!vivo)return;vivo=false;clearTimeout(tTope);
    libroQuita(c);c=null;
    if(velo){try{velo.remove();}catch{}velo=null;}
    if(conCambio)try{cambia();}catch(e){console.warn('libroCambia',e);}
    muestra();
    if(libroTr===tr)libroTr=null;
    fin();
  };
  const tTope=setTimeout(()=>acaba(true),LIBRO_TOPE);
  libroTr=tr;
  (async()=>{
    try{
      const el0=op.sale?libroPartible():null;
      if(el0){   // cierre, con la vista vieja viva
        c=libroParte(el0,op.titulo0);
        await libroGira(c,0,-180,LIBRO_CIERRA,LIBRO_EC);if(!vivo)return;
        velo=libroVelo(c);
        await libroVeloVa(velo,0,.9);if(!vivo)return;
        libroQuita(c);c=null;   // con el parpadeo al máximo: fuera los clones antes de showView
      }
      cambia();
      const el1=op.entra?libroPartible():null;
      if(el1){   // apertura: el libro nuevo, oculto hasta que libroMide lo coloca (dos fotogramas) y se parte ya cerrado
        oculto=libroOculta(el1);
        await libroFotograma();await libroFotograma();if(!vivo)return;
        muestra();
        if(libroPartible()===el1){
          c=libroParte(el1,libroTitulo(libroDe(location.href)));
          const g=libroGira(c,-180,0,LIBRO_ABRE,LIBRO_EA);for(const a of c.anims)a.pause();
          if(velo){libroVeloSitio(velo,c);await libroVeloVa(velo,.9,0);if(!vivo)return;}
          for(const a of c.anims)a.play();
          await g;return;
        }
      }
      if(velo)await libroVeloVa(velo,.9,0);
    }catch(e){if(vivo)console.warn('libroCambia',e);}
    finally{acaba(true);}
  })();
  return tr;
}
function libroCambia(a,b){
  let hecho=false;
  // el cambio: showView una vez; si redirige (location.replace: el jugador, #compendio sin apartado), se pinta aquí el destino y su hashchange ya no repinta
  const f=()=>{if(hecho)return;hecho=true;
    for(let i=0;i<3;i++){const h=location.hash;showView();if(location.hash===h)break;libroHecho=location.hash;}};
  try{libroEfecto({sale:true,titulo0:libroTitulo(a),cambio:f,entra:true});}catch(e){console.warn('libroCambia',e);libroTr=null;f();}
}
/* cambiar de campaña (campgo) recarga la página: no cabe un efecto continuo. Antes de recargar, el libro visible se cierra (solo el cierre del
   efecto; se queda cerrado hasta que la página se va) y, tras recargar, si se entra directo en la campaña (la marca de grIrCampana), se abre
   (libroAbre, solo la apertura). Sin movimiento, en el móvil o sin libro a la vista, en el acto; si la animación no acaba, a los
   LIBRO_CIERRA_TOPE ms se recarga igual (y si la página siguiera, a los LIBRO_TOPE ms se quitan los clones) */
const LIBRO_CIERRA_TOPE=700;
function libroCierra(luego){
  let ya=false,c=null;const el=libroPartible(),sigue=()=>{if(ya)return;ya=true;clearTimeout(t);try{luego();}finally{setTimeout(()=>libroQuita(c),LIBRO_TOPE);}},t=setTimeout(sigue,LIBRO_CIERRA_TOPE);
  if(!el||!libroMueve()){sigue();return;}
  try{c=libroParte(el,libroTitulo(libroDe(location.href)));libroGira(c,0,-180,LIBRO_CIERRA,LIBRO_EC).then(sigue,sigue);}catch{libroQuita(c);c=null;sigue();}
}
function libroAbre(){
  if(libroTr||!libroMueve()||!libroPartible())return;
  try{libroEfecto({sale:false,cambio:null,entra:true});}catch(e){console.warn('libroAbre',e);libroTr=null;}
}
addEventListener('hashchange',e=>{
  if(libroHecho){const ya=location.hash===libroHecho;libroHecho='';if(ya)return;}   // la redirección ya pintada dentro de libroCambia
  if(paginaTr&&!(paginaTr.enCambio&&libroDe(e.oldURL)===libroDe(e.newURL))){try{paginaTr.corta();}catch{}}   // un pase de página en curso: fuera sus clones antes de pintar (salvo el hashchange de su propio cambio)
  if(libroTr){try{libroTr.corta();}catch{}}   // Atrás u otro enlace durante el efecto: se corta (sin clones ni libro oculto) y se pinta el destino
  else if(!libroVtActiva()&&libroAnima(libroDe(e.oldURL),libroDe(e.newURL))){libroCambia(libroDe(e.oldURL),libroDe(e.newURL));return;}
  showView();
});

export {LIBRO_ESPERA,LIBRO_TOPE,libroTr,libroHecho,libroDe,libroAnima,libroVtActiva,libroCambia,LIBRO_CIERRA_TOPE,libroCierra,libroAbre};
