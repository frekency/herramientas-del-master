import '../compendio/compendio-conjuros.js';
import {libroActual} from '../portada/portada-estanteria.js';
import {grMovOn} from '../portada/portada-barra-y-vida.js';
/* ---------- La hoja del libro: las piezas comunes de los efectos de libro (clones, giro, sombreado, guardas) y el pase de página ----------
   Lo usan el cambio entre libros (libroCambia, libroCierra y libroAbre en libro-transiciones.js) y el pase de página dentro de un libro
   (libroPasa, aquí). Este módulo no importa compendio-libros.js ni libro-transiciones.js (solo la cadena de main.js): lo pueden importar los
   libros (compendio, campaña, hoja, diario) sin ciclos nuevos. libro-transiciones.js le dice con libroOcupadoPon si hay un cambio de libro en
   curso. Todo con la API de animaciones (element.animate), sin View Transitions, y solo desde 900 px, fuera de la pantalla completa, con
   efectos y sin «menos movimiento» (libroMueve); si no, el cambio es en el acto */
const LIBRO_ESPERA=120,LIBRO_TOPE=3500;
const LIBRO_K=5.5;   // la perspectiva: LIBRO_K × el ancho de la hoja que gira (proporcional, nunca fija)
// se mueve: con efectos y sin «menos movimiento» (grMovOn), con la pestaña a la vista, desde 900 px y fuera de la pantalla completa
function libroMueve(){
  return grMovOn()&&document.visibilityState!=='hidden'&&matchMedia('(min-width:900px)').matches&&!document.documentElement.classList.contains('ficha-max');
}
function libroVtActiva(){try{return document.documentElement.matches(':active-view-transition');}catch{return false;}}
const libroFotograma=()=>new Promise(r=>{const t=setTimeout(r,LIBRO_ESPERA);requestAnimationFrame(()=>{clearTimeout(t);r();});});
// un clon del libro: hermano suyo, sin foco ni lector (inert, aria-hidden); conserva los ids (el original va antes y es el que se encuentra)
function libroCopia(el,clase){
  const n=el.cloneNode(true);n.classList.add('libro-clon',clase);n.setAttribute('inert','');n.setAttribute('aria-hidden','true');
  // la copia no carga marcos: la vista previa de la Pantalla del máster (#ms-prev, mesa.html) no se abre otra vez ni duplica sus mensajes
  for(const f of n.querySelectorAll('iframe')){f.removeAttribute('src');f.removeAttribute('id');}
  return n;
}
/* coloca n (ya en el DOM) encima de la caja r del libro, desplazado dx y con w×h: primero en 0,0 y luego corregido por lo que mide. Fijo
   (position:fixed): lo que gira o se corre fuera de la ventana no crea barra de desplazamiento ni mueve la página */
function libroSitua(n,r,dx,w,h,z){
  const s=(k,v)=>n.style.setProperty(k,v,'important');
  for(const [k,v] of [['position','fixed'],['margin','0'],['box-sizing','border-box'],['left','0px'],['top','0px'],['right','auto'],['bottom','auto'],['width',w+'px'],['height',h+'px'],
    ['min-width','0'],['max-width','none'],['min-height','0'],['max-height','none'],['pointer-events','none'],['z-index',String(z)]])s(k,v);
  const q=n.getBoundingClientRect();
  s('left',+(r.left+dx-q.left).toFixed(2)+'px');s('top',+(r.top-q.top).toFixed(2)+'px');
}
// la hoja enseña lo mismo que el libro: desplazamientos y lo escrito en los campos
function libroCopiaEstado(el,n){
  const a=[el,...el.querySelectorAll('*')],b=[n,...n.querySelectorAll('*')];
  for(let i=0;i<a.length&&i<b.length;i++){const x=a[i],y=b[i];
    if(x.scrollTop>0)y.scrollTop=x.scrollTop;if(x.scrollLeft>0)y.scrollLeft=x.scrollLeft;
    if(x.tagName==='INPUT'||x.tagName==='TEXTAREA'||x.tagName==='SELECT')try{if(x.type==='checkbox'||x.type==='radio')y.checked=x.checked;else if(x.type!=='file'&&y.value!==x.value)y.value=x.value;}catch{}}
}
/* oculta el libro sin moverlo (visibility y opacity: nada de dentro asoma, ni lo que se declara visible) y devuelve cómo dejarlo como estaba.
   El original no se mueve ni se recorta: libroMide lo puede medir en cualquier momento y su sitio sigue siendo el bueno */
function libroOculta(el){
  const antes=['visibility','opacity'].map(k=>[k,el.style.getPropertyValue(k),el.style.getPropertyPriority(k)]);
  el.style.setProperty('visibility','hidden','important');el.style.setProperty('opacity','0','important');
  return ()=>{for(const [k,v,p] of antes)try{if(v)el.style.setProperty(k,v,p);else el.style.removeProperty(k);}catch{}};
}
// quita un efecto: c = {anims, nodos, vuelve}: cancela sus animaciones, borra sus clones y sombras y deja el libro como estaba
function libroQuita(c){
  if(!c)return;
  for(const a of c.anims)try{a.cancel();}catch{}
  for(const n of c.nodos)try{n.remove();}catch{}
  if(c.vuelve)c.vuelve();
}
// el sombreado de la hoja (a en grados: 0 = abierta, -180 = caída sobre la izquierda): la cara de delante se oscurece hasta .55 a medio giro
// (luego ya no se ve); la de detrás, su otra cara, se aclara desde .55
const libroBrilloCara=a=>a>=-90?1+.45*a/90:.55,libroBrilloDorso=a=>a<=-90?.55+.45*(-a-90)/90:.55;
/* el giro de a0 a a1 grados (0 = abierto, -180 = cerrado): la hoja gira sobre el lomo con perspectiva proporcional (LIBRO_K × W/2) y se
   oscurece hasta .55 a medio giro (luego ya no se ve); la tapa, su otra cara, va 180° por delante y se aclara desde .55; las sombras tienen su
   pico a -45° (la derecha) y a -135° (la izquierda); todo se corre a la derecha en proporción al giro (W/4 cerrado). Devuelve cuándo acaba */
function libroGira(c,a0,a1,dur,ease){
  const P=Math.round(LIBRO_K*c.W/2),q=c.W/4,o={duration:dur,easing:ease,fill:'both'};
  const ang=t=>a0+(a1-a0)*t,x=a=>+(q*-a/180).toFixed(2)+'px 0px',rot=a=>`perspective(${P}px) rotateY(${a}deg)`;
  const bH=libroBrilloCara,bT=libroBrilloDorso,so=(a,p)=>Math.abs(a-p)<.5?.55:0;
  const k=f=>[0,.25,.5,.75,1].map(t=>({offset:t,...f(ang(t))}));
  c.anims=[c.izq.animate(k(a=>({translate:x(a)})),o),
    c.hoja.animate(k(a=>({translate:x(a),transform:rot(a),filter:`brightness(${+bH(a).toFixed(3)})`})),o),
    c.tapa.animate(k(a=>({translate:x(a),transform:rot(a+180),filter:`brightness(${+bT(a).toFixed(3)})`})),o),
    c.sL.animate(k(a=>({translate:x(a),opacity:so(a,-135)})),o),
    c.sR.animate(k(a=>({translate:x(a),opacity:so(a,-45)})),o)];
  const p=Promise.all(c.anims.map(a=>a.finished));p.catch(()=>{});return p;
}
// ¿hay un cambio entre libros en curso? Lo pone libro-transiciones.js (libroOcupadoPon(()=>!!libroTr)); sin él, nunca
let libroOcupado=()=>false;
function libroOcupadoPon(f){libroOcupado=typeof f==='function'?f:()=>false;}

/* ---------- Pasar página dentro de un libro: libroPasa (el modo «Nuevo» de paginaNuevo en prototipos/transicion-libros.html) ----------
   Una hoja de dos caras gira sobre el lomo de la página (el borde izquierdo de la página derecha), con perspectiva proporcional a la página
   (LIBRO_K × su ancho), el sombreado de libroGira y dos sombras en degradado (pico a -45° sobre la derecha y a -135° sobre la izquierda):
   - Avanzar ('forward'), cambian las dos páginas: la derecha vieja (clon) gira de 0 a -180° y cae sobre la izquierda enseñando por detrás la
     izquierda nueva (clon, rotateY(a+180)); debajo, la derecha nueva de verdad queda al descubierto y un clon quieto de la izquierda vieja la
     tapa hasta que cae la hoja (640 ms).
   - Retroceder ('backward'): al revés. La derecha nueva (clon) gira de -180 a 0 con la izquierda vieja (clon) por detrás; debajo, un clon
     quieto de la derecha vieja hasta que la hoja la cubre, y la izquierda nueva de verdad asoma al irse la hoja.
   - Si la izquierda no cambia, la hoja solo se levanta: hasta -92° (de canto ya no se ve; nada cae sobre la izquierda) o de -92 a 0 (510 ms).
   Uso: libroPasa({dir, cambio, raiz, der, izq, izqCambia, izqClave, raizNueva}) → Promise<boolean>
     dir        'forward' | 'backward'
     cambio     () => void | Promise: el repintado real. Se ejecuta UNA vez, siempre, y en el acto (dentro de la llamada a libroPasa); si
                devuelve una promesa, el giro espera a que se cumpla. Si cambia location.hash, que devuelva una promesa que se cumpla con su
                hashchange: mientras está pendiente, ese hashchange (del mismo libro) no corta el pase
     raiz       () => Element: el libro que se clona entero (por defecto libroActual()); se evalúa antes del cambio
     der, izq   () => Element | DOMRect: la página derecha (la que gira) y la izquierda, en coordenadas de la ventana; se evalúan antes y
                después del cambio. Con un Element se toman también sus esquinas redondeadas y (izq) su texto para 'auto'
     izqCambia  true (por defecto) | false | 'auto': si la izquierda cambia (giro completo) o no (solo se levanta). 'auto' lo decide tras el
                cambio comparando izqClave() o, sin ella, el textContent de izq()
     raizNueva  () => Element (opcional): el libro tras el cambio, si puede ser otro elemento (por defecto el mismo, si sigue en el documento)
   Devuelve una promesa que se cumple al acabar (o al cortarse): true si hubo giro; false si el cambio fue en el acto. Sin giro (y sin
   clones) si no se puede (libroPuedePasar: libroMueve, sin cambio de libro ni View Transition en curso) o si falta el libro o una página.
   Los clones (.libro-clon.libro-pag, inert y aria-hidden) son hermanos fijos del libro, siempre DETRÁS de él en el documento (getElementById
   y querySelector siguen dando el original), recortados a su página con un clip-path en línea (!important): las cintas, las solapas y el cuero
   no giran y el libro de verdad se repinta debajo, vivo. paginaTr = {finished, enCambio, corta()} mientras dura: corta() quita los clones sin
   pintar nada (el cambio ya está hecho). Un segundo libroPasa encima corta el primero y hace su cambio en el acto; un cambio de tamaño de la
   ventana también corta. Pase lo que pase (error, corte o el tope de LIBRO_TOPE ms), no queda ningún clon ni recorte */
const PAGINA_GIRO=640,PAGINA_LEVANTA=510,PAGINA_ALZA=-92,PAGINA_EC='cubic-bezier(.45,.05,.3,1)';
let paginaTr=null;
const libroPuedePasar=()=>libroMueve()&&!libroOcupado()&&!libroVtActiva();
const paginaEl=f=>{try{const v=typeof f==='function'?f():f;return v&&v.nodeType===1?v:null;}catch{return null;}};
const paginaRect=f=>{try{const v=typeof f==='function'?f():f;if(!v)return null;const r=v.getBoundingClientRect?v.getBoundingClientRect():v;return r&&r.width>0&&r.height>0?r:null;}catch{return null;}};
// las esquinas de la página para el recorte (inset(... round …)): las suyas si es un elemento; si no, en ángulo recto
function paginaRadio(e){
  if(!e)return '0px';const s=getComputedStyle(e),f=k=>String(s[k]||'0px').split(' ')[0]||'0px';
  return [f('borderTopLeftRadius'),f('borderTopRightRadius'),f('borderBottomRightRadius'),f('borderBottomLeftRadius')].join(' ');
}
/* un clon del libro el (puesto sobre su caja r, W×H) recortado a la página p (rectángulo de la ventana) con las esquinas rad; rol: libro-pag-hoja
   (la cara que gira), libro-pag-dorso (su otra cara) o libro-pag-bajo (quieto, debajo de la hoja) */
function paginaClon(el,r,W,H,p,rad,rol,z){
  const n=libroCopia(el,'libro-pag'),px=v=>+v.toFixed(2)+'px';n.classList.add(rol);
  el.after(n);libroSitua(n,r,0,W,H,z);
  n.style.setProperty('clip-path',`inset(${px(p.top-r.top)} ${px(W-(p.right-r.left))} ${px(H-(p.bottom-r.top))} ${px(p.left-r.left)} round ${rad})`,'important');
  // el primer hijo, donde en el libro: su margen de arriba, si se sale del libro (márgenes que colapsan: la hoja en #pj-body), no colapsa en el clon fijo
  {const a=el.firstElementChild,b=n.firstElementChild,d=a&&b?b.getBoundingClientRect().top-a.getBoundingClientRect().top:0;if(Math.abs(d)>.5)b.style.setProperty('margin-top',px(parseFloat(getComputedStyle(b).marginTop)-d),'important');}
  libroCopiaEstado(el,n);
  return n;
}
// la sombra en degradado sobre la página p ('izq': oscura junto al lomo, a su derecha; 'der': a su izquierda), detrás del libro el
function paginaSombra(el,p,lado,rad){
  const s=document.createElement('div');s.className='libro-sombra libro-pag-sombra '+lado;s.setAttribute('aria-hidden','true');
  el.after(s);libroSitua(s,p,0,p.width,p.height,60);s.style.setProperty('border-radius',rad,'important');return s;
}
/* el giro de la hoja de a0 a a1 grados sobre el lomo: la cara (h.frente) con rotateY(a) y su otra cara (h.dorso) con rotateY(a+180), las dos
   con perspective(h.P) y su brillo; las sombras (pico de sin(2a): -45° la derecha, -135° la izquierda). Devuelve cuándo acaba */
function paginaGira(c,h,a0,a1,dur){
  const o={duration:dur,easing:PAGINA_EC,fill:'both'},ang=t=>a0+(a1-a0)*t,rot=a=>`perspective(${h.P}px) rotateY(${a}deg)`;
  const so=(a,s)=>+(.55*Math.max(0,s*Math.sin(a*Math.PI/90))).toFixed(3);
  const k=f=>[0,.25,.5,.75,1].map(t=>({offset:t,...f(ang(t))}));
  const an=[];
  if(h.frente)an.push(h.frente.animate(k(a=>({transform:rot(a),filter:`brightness(${+libroBrilloCara(a).toFixed(3)})`})),o));
  if(h.dorso)an.push(h.dorso.animate(k(a=>({transform:rot(a+180),filter:`brightness(${+libroBrilloDorso(a).toFixed(3)})`})),o));
  if(h.sD)an.push(h.sD.animate(k(a=>({opacity:so(a,-1)})),o));
  if(h.sI)an.push(h.sI.animate(k(a=>({opacity:so(a,1)})),o));
  c.anims.push(...an);
  const p=Promise.all(an.map(a=>a.finished));p.catch(()=>{});return p;
}
// el cambio en el acto, sin clones (con sus errores en la consola, como en el resto de efectos)
function paginaEnActo(f){
  try{return Promise.resolve(f()).then(()=>false,e=>{console.warn('libroPasa',e);return false;});}catch(e){console.warn('libroPasa',e);return Promise.resolve(false);}
}
function libroPasa(op){
  op=op||{};
  let hecho=false;
  const cambia=()=>{if(hecho)return;hecho=true;return op.cambio?op.cambio():undefined;};
  if(paginaTr){try{paginaTr.corta();}catch{}return paginaEnActo(cambia);}   // un pase encima de otro: fuera el anterior y este, en el acto
  const raiz=op.raiz||libroActual,el=libroPuedePasar()?paginaEl(raiz):null,rD=el&&paginaRect(op.der),rI=el&&paginaRect(op.izq);
  if(!el||!el.offsetWidth||!el.offsetHeight||!rD||!rI)return paginaEnActo(cambia);
  const ade=op.dir!=='backward',modo=op.izqCambia===false?false:op.izqCambia==='auto'?'auto':true;
  const clave=()=>{try{if(op.izqClave)return String(op.izqClave());const e=paginaEl(op.izq);return e?e.textContent:null;}catch{return null;}};
  const k0=modo==='auto'?clave():null,c={anims:[],nodos:[],vuelve:null};
  let vivo=true,animo=false,fin=null;
  const tr={finished:new Promise(r=>{fin=r;}),enCambio:false,corta:()=>acaba()};
  const acaba=()=>{
    if(!vivo)return;vivo=false;clearTimeout(tTope);
    libroQuita(c);c.anims=[];c.nodos=[];
    if(paginaTr===tr)paginaTr=null;
    fin(animo);
  };
  const tTope=setTimeout(acaba,LIBRO_TOPE);
  paginaTr=tr;
  (async()=>{
    try{
      const W=el.offsetWidth,H=el.offsetHeight,r=el.getBoundingClientRect(),radD=paginaRadio(paginaEl(op.der)),radI=paginaRadio(paginaEl(op.izq));
      // antes del cambio, tapando el repintado: la derecha vieja (la hoja al avanzar; quieta debajo al retroceder) y la izquierda vieja (quieta
      // debajo al avanzar; la otra cara de la hoja al retroceder)
      const derV=paginaClon(el,r,W,H,rD,radD,ade?'libro-pag-hoja':'libro-pag-bajo',ade?61:59);c.nodos.push(derV);
      const izqV=modo?paginaClon(el,r,W,H,rI,radI,ade?'libro-pag-bajo':'libro-pag-dorso',ade?59:61):null;if(izqV)c.nodos.push(izqV);
      tr.enCambio=true;
      try{await cambia();}finally{tr.enCambio=false;}
      if(!vivo)return;
      await libroFotograma();await libroFotograma();if(!vivo)return;   // el libro ya repintado (y medido) debajo
      const el1=paginaEl(op.raizNueva)||(el.isConnected?el:paginaEl(raiz)),rD1=paginaRect(op.der),rI1=paginaRect(op.izq);
      const mismo=(a,b)=>Math.abs(a.left-b.left)<=2&&Math.abs(a.top-b.top)<=2&&Math.abs(a.width-b.width)<=2&&Math.abs(a.height-b.height)<=2;
      if(!el1||!el1.offsetWidth||!el1.offsetHeight||!rD1||!rI1||!mismo(rD,rD1)||!c.nodos.every(n=>n.isConnected))return;   // el libro se ha movido o rehecho: sin giro
      const lleno=modo===true||(modo==='auto'&&clave()!==k0);
      if(izqV&&!lleno){izqV.remove();c.nodos=c.nodos.filter(n=>n!==izqV);}
      // tras el cambio: la izquierda nueva (la otra cara de la hoja al avanzar) o la derecha nueva (la hoja al retroceder)
      const W1=el1.offsetWidth,H1=el1.offsetHeight,r1=el1.getBoundingClientRect();
      let frente=derV,dorso=null;
      if(ade){if(lleno){dorso=paginaClon(el1,r1,W1,H1,rI1,radI,'libro-pag-dorso',61);c.nodos.push(dorso);}}
      else{frente=paginaClon(el1,r1,W1,H1,rD1,radD,'libro-pag-hoja',61);c.nodos.push(frente);if(lleno)dorso=izqV;}
      // el eje: el lomo (el borde izquierdo de la página derecha) a media altura, en la caja de cada clon
      const y=rD.top+rD.height/2;
      for(const n of [frente,dorso])if(n){const b=n===derV||n===izqV?r:r1;n.style.setProperty('transform-origin',+(rD.left-b.left).toFixed(2)+'px '+(+(y-b.top).toFixed(2))+'px','important');}
      const sD=paginaSombra(el1,rD1,'der',radD),sI=lleno?paginaSombra(el1,rI1,'izq',radI):null;c.nodos.push(sD);if(sI)c.nodos.push(sI);
      const a0=ade?0:lleno?-180:PAGINA_ALZA,a1=ade?(lleno?-180:PAGINA_ALZA):0;
      animo=true;
      await paginaGira(c,{frente,dorso,sD,sI,P:Math.round(LIBRO_K*rD.width)},a0,a1,lleno?PAGINA_GIRO:PAGINA_LEVANTA);
    }catch(e){if(vivo)console.warn('libroPasa',e);}
    finally{if(!hecho)try{await cambia();}catch(e){console.warn('libroPasa',e);}acaba();}
  })();
  return tr.finished;
}
// la ventana cambia de tamaño durante el pase: los clones ya no casan con el libro; fuera (el cambio ya está hecho)
addEventListener('resize',()=>{if(paginaTr)try{paginaTr.corta();}catch{}});

/* ---------- «Hay más abajo»: la flecha de las páginas que se desplazan por dentro (carcasa común, tanda A2) ----------
   Cada zona de página con scroll propio (LIBRO_DESLIZA; solo cuenta si de verdad se desplaza: overflow-y auto/scroll y contenido de más)
   lleva una flecha .lb-desliza (aria-hidden: el contenido sigue a mano con la rueda, el dedo y el teclado), abajo y en el centro, sobre un
   degradado del papel (libro-carcasa.css). Sale solo mientras queda contenido por debajo (scrollTop + clientHeight < scrollHeight) y se va al
   llegar al final; al pulsarla, la zona avanza un 80 % de su alto (sin animación con «menos movimiento»). La flecha es hermana de la zona
   (posición absoluta respecto a su bloque contenedor), así no entra en las rejillas ni en el flujo de nadie; si el libro se repinta y la
   pierde, se vuelve a poner. Se revisa con un fotograma tras cada cambio del DOM, scroll o cambio de tamaño */
const LIBRO_DESLIZA='.cat-int,.cat-cuerpo,.pl-cuerpo,.pl-der-in,.cl-izq,.cl-libro .pjw-cuerpo,.cl-der-in,.gk-cuerpo,.gk-der>.gk-scroll,.gc-izq,.gc-cuerpo,.gc-der>.gc-scroll,.gc-grpizq>.hint,.gd-int,.cr-cuerpo.cr-scroll,main.wrap .cb-scroll,main.wrap>.side,#pj-body>.pjsheet .pjres,#pj-body>.pjsheet .pjmain,#pj-body>.pjsheet .grcu';
const libroFlechas=new Map();   // zona → su flecha
const libroDeslizaMq=matchMedia('(min-width:900px)');   // solo el libro de dos páginas (en una columna, cada libro como estaba)
let libroDeslizaPend=0;
function libroDeslizaUna(z){
  let a=libroFlechas.get(z);
  const cs=getComputedStyle(z),sc=libroDeslizaMq.matches&&/^(auto|scroll)$/.test(cs.overflowY)&&z.getClientRects().length>0&&!z.closest('.libro-clon,[hidden],[inert]');
  let mas=sc&&z.scrollHeight-z.clientHeight>4&&Math.ceil(z.scrollTop+z.clientHeight)<z.scrollHeight-2;
  // dentro de otra zona que se desplaza (el índice del catálogo dentro de su página): si su borde de abajo no se ve, la flecha es la de fuera
  if(mas)for(let p=z.parentElement;p&&p!==document.body;p=p.parentElement)if(/^(auto|scroll)$/.test(getComputedStyle(p).overflowY)){if(z.getBoundingClientRect().bottom>p.getBoundingClientRect().bottom+1)mas=false;break;}
  if(!mas){if(a)a.hidden=true;return;}
  const padre=z.parentElement;if(!padre)return;
  if(!a||a.parentElement!==padre){
    if(a)a.remove();
    a=document.createElement('div');a.className='lb-desliza';a.setAttribute('aria-hidden','true');a.innerHTML='<span></span>';
    a.firstChild.addEventListener('click',()=>{z.scrollBy({top:Math.round(z.clientHeight*.8),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});});
    padre.appendChild(a);libroFlechas.set(z,a);
  }
  a.hidden=false;
  // colocada sobre el borde de abajo de la zona, respecto al bloque contenedor de la flecha (su offsetParent), con lo que este se haya
  // desplazado y con su zoom (la hoja del personaje lleva zoom: los rectángulos van en px de la ventana y left/top en los suyos)
  const cb=a.offsetParent||document.body,rz=z.getBoundingClientRect(),rc=cb.getBoundingClientRect(),k=cb.offsetWidth?rc.width/cb.offsetWidth||1:1;
  const x=(rz.left-rc.left)/k-cb.clientLeft+cb.scrollLeft,y=(rz.bottom-rc.top)/k-cb.clientTop+cb.scrollTop-a.offsetHeight;
  const ponte=(k,v)=>{if(a.style[k]!==v)a.style[k]=v;};
  ponte('left',Math.round(x)+'px');ponte('top',Math.round(y)+'px');ponte('width',Math.round(z.clientWidth)+'px');
}
function libroDesliza(){
  libroDeslizaPend=0;
  for(const [z,a] of libroFlechas)if(!z.isConnected){a.remove();libroFlechas.delete(z);}
  for(const z of document.querySelectorAll(LIBRO_DESLIZA))try{libroDeslizaUna(z);}catch(e){console.warn('libroDesliza',e);}
  // una sola flecha por página: si una zona que se desplaza contiene otra que también enseña la suya (el índice del catálogo, .cat-cuerpo,
  // dentro de su .cat-int cuando las dos sobran un poco), se queda la de dentro y la de fuera se esconde
  const vivas=[...libroFlechas].filter(([,a])=>!a.hidden);
  for(const [z,a] of vivas)if(vivas.some(([y])=>y!==z&&z.contains(y)))a.hidden=true;
}
const libroDeslizaPide=()=>{if(!libroDeslizaPend)libroDeslizaPend=requestAnimationFrame(libroDesliza);};
// las mutaciones que causan las propias flechas (su hidden, ponerlas y quitarlas) no cuentan: solo las de fuera de ellas
const libroEsFlecha=n=>!!(n&&n.classList&&n.classList.contains('lb-desliza'));
new MutationObserver(ms=>{if(ms.some(m=>m.type==='attributes'?!libroEsFlecha(m.target):![...m.addedNodes,...m.removedNodes].every(libroEsFlecha)))libroDeslizaPide();})
  .observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open','class']});
addEventListener('scroll',libroDeslizaPide,{capture:true,passive:true});
addEventListener('resize',libroDeslizaPide);
addEventListener('load',libroDeslizaPide);
if(document.readyState==='complete')libroDeslizaPide();   // js/entrada.js puede cargar este módulo cuando «load» ya pasó

export {LIBRO_ESPERA,LIBRO_TOPE,LIBRO_K,libroMueve,libroVtActiva,libroFotograma,libroCopia,libroSitua,libroCopiaEstado,libroOculta,libroQuita,libroBrilloCara,libroBrilloDorso,libroGira,libroOcupadoPon,PAGINA_GIRO,PAGINA_LEVANTA,paginaTr,libroPuedePasar,libroPasa,LIBRO_DESLIZA,libroDesliza};
