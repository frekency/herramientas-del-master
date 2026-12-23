import './compendio.js';
import {$,esc,ic} from '../nucleo/utilidades-iniciales.js';
import {fold,SPELL_LIST} from './conjuros-datos.js';
import {tbBorr,tbEntrada,tbPortadilla,tbVer} from './tablas.js';
import {CM_ALL,CM_ALL_TAB,CM_RES,CM_TABS,cmBody,cmNomF,cmTab,hbOn,LIBROS_CM,renderCompendio} from './compendio.js';
import {INV_ALL,INV_RES,invFiltra,invHechas,renderInv} from '../personajes/inventario.js';
import {libroMide} from '../portada/portada-estanteria.js';
import {grMovOn} from '../portada/portada-barra-y-vida.js';
import {libroPasa,libroPuedePasar,paginaTr} from '../libro/libro-hoja.js';
import {renderCreatureView,VC_ALL,VC_RES,vcFiltra} from './compendio-criaturas.js';
import {renderSpellView,VS_RES,vsFiltra} from './compendio-conjuros.js';
import {CTABS,curView,fichaHref,renderCmNav,slugOf} from './compendio-rutas.js';
import {esJug,fichaFind} from '../nucleo/jugador.js';
import {renderFicha} from '../nucleo/paleta-comandos.js';
import {renderHB,renderRef} from './reglas.js';
import {toast} from '../combate/combate.js';
import {PREFS} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {PREFKEY} from '../nucleo/impresion.js';
/* ---------- Libros del compendio (fase 3, tanda C1): la carcasa común sobre #view-compendio ----------
   Solo presentación y navegación; ningún dato, clave ni permiso cambia. Con la zona «grimorio-compendio» (siempre activa; desde C6 sin estilo «limpio» de respaldo) cada apartado servido
   por #view-compendio (LIBROS_CM[..].vista==='compendio') es un libro: página izquierda = índice (los nodos de siempre: #cm-q, los filtros,
   #cm-list con sus tr.sprow), página derecha = la entrada abierta (#gk-ent, pintada por renderFicha → bOtherView, la misma ficha de siempre con
   sus barras giveBar/itBar). La ruta #compendio/<apartado>/<slug> abre la entrada en el mismo libro (viewOf devuelve 'compendio'); sin slug, la
   página derecha es la portadilla del libro. Atrás, cm-last, los alias y la redirección del jugador no cambian (route/showView).
   - Cintas A–Z (gkCintas): «Todo», una por inicial real de la lista fusionada (CM_ALL) y «#» para cifras y signos; las iniciales se calculan una
     vez por nombre (GK_INI) y las cintas se rehacen solo si cambia el juego de letras. Son pestañas (role=tab, una tabulable, flechas, Inicio y
     Fin) que filtran el índice. Verticales por el borde derecho desde 900 px si caben (24 px de alto cada una); si no, en fila encima del libro.
   - Pasar de entrada (filas, ‹ ›, enlaces del libro) cambia location.hash, así que Atrás funciona; con efectos (grMovOn) y View Transitions,
     la página derecha gira (tipo «gk-pasa»). Dentro del mismo libro, en escritorio, la página no sube al principio (showView) ni se repinta
     el índice (refreshCompView(true)): solo la entrada, la fila marcada y el paginador. */
/* Tanda C2: la carcasa también envuelve #view-conjuros (sus nodos de siempre: #vs-q, los filtros, #vs-list). GK.tab es el libro que se ve
   (lo ponen renderCompendio y renderSpellView) y gkX() da su vista, su lista entera y filtrada, su índice y cómo repintarlo. Los ids propios
   de la carcasa de conjuros llevan «-conjuros»; dentro del libro todo se busca por clase o data-gk*.
   Tanda C3: lo mismo con #view-criaturas, el Bestiario (#vc-q, sus filtros, #vc-list; ids de la carcasa con «-criaturas»; solo máster,
   como siempre: showView manda al jugador a Conjuros).
   Tanda C4: y con #view-armas, la Armería (#inv-q, sus filtros, #inv-body con una tabla por categoría; ids de la carcasa con «-armas»). La
   entrada de un arma es su ficha de Objetos (renderFicha la sirve con bOtherView 'objetos:…'), con su franja de datos y sus acciones.
   Tanda C5: y con #view-referencia (#qr-q, #qr-cat, #qr-body) y #view-homebrew (#hb-q, #hb-cat, «+ Nueva regla», #hb-body), que no son
   apartados del compendio: tienen su ruta (LIBROS_CM[..].ruta: #referencia/<regla>, #homebrew/<regla>) y su página derecha es la regla
   (gkRegla: la de la referencia, con el enlace a su página del Libro de reglas; la propia, con sus acciones de siempre). Las sirve gkPropia
   desde showView (no refreshCompView). Ids de la carcasa con «-referencia» y «-homebrew». */
const GK={letra:'',slug:'',letras:null,cab:'',tab:'',ntxt:0};   // ntxt (C6): cuántas del índice solo coinciden en el texto
let QR_ALL=[],QR_RES=[],HB_ALL=[],HB_RES=[];   // Referencia y Homebrew (C5): la lista entera del libro y la que deja el índice, en su orden
// View Transitions con tipos (:active-view-transition-type): la misma comprobación para el compendio, la campaña, la ficha y el cambio de libro
const VT_TIPOS=!!document.startViewTransition&&!!(window.CSS&&CSS.supports&&CSS.supports('selector(:active-view-transition-type(forward))'));
const GK_INI=new Map(),GK_PASO=26,GK_VT=VT_TIPOS;
const GK_VISTAS=['compendio','conjuros','criaturas','armas','referencia','homebrew'];   // vistas con la carcasa del libro
const GK_PROPIAS=['conjuros','criaturas','armas','referencia','homebrew'];   // libros con vista propia: los ids de su carcasa llevan «-<libro>»
const gkTab=tab=>!!LIBROS_CM[tab]&&GK_VISTAS.includes(LIBROS_CM[tab].vista);   // C6: sin estilo «limpio»: la zona está siempre activa
/* Búsqueda por texto completo (C6, «nombre primero, texto después»): gkBusca(lista,q,nom,txt) parte la lista ya filtrada (en su orden) en las
   que coinciden por el nombre (nom: nombre, inglés…) y, detrás, las que solo coinciden en el cuerpo (txt). El cuerpo se normaliza (sin
   etiquetas, tildes ni mayúsculas) la primera vez que se busca y se guarda: por texto de origen (gkTxtF, para la descripción d, compartida por
   todas las copias de compList) o por objeto (gkTxtO, para lo que se compone de varios campos). Devuelve {res, n}: las n últimas de res son
   las del texto (y nom y txt, las dos partes, para ordenar cada una aparte); el índice las separa con «También en el texto» (gkSep) y la
   cuenta lo dice (GK.ntxt). */
const GK_TXTF=new Map(),GK_TXTO=new WeakMap();
const gkLimpia=t=>fold(String(t).replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' '));
const gkTxtF=t=>{if(!t)return '';t=String(t);let f=GK_TXTF.get(t);if(f===undefined){f=gkLimpia(t);GK_TXTF.set(t,f);}return f;};
const gkPlano=v=>typeof v==='string'?v:Array.isArray(v)?v.map(gkPlano).join(' '):v&&typeof v==='object'?Object.values(v).map(gkPlano).join(' '):v==null?'':String(v);
const gkTxtO=(o,f)=>{let t=GK_TXTO.get(o);if(t===undefined){t=gkLimpia(gkPlano(f(o)));GK_TXTO.set(o,t);}return t;};
function gkBusca(l,q,nom,txt){
  if(!q)return {res:l,n:0,nom:l,txt:[]};
  const a=[],b=[];for(const x of l){if(nom(x))a.push(x);else if(txt(x).includes(q))b.push(x);}
  return {res:b.length?a.concat(b):a,n:b.length,nom:a,txt:b};
}
const gkSep=(n,cols)=>`<tr class="gk-sep"><td colspan="${cols}">También en el texto <span class="gk-sep-n">(${n})</span></td></tr>`;
const gkX=()=>GK.tab==='conjuros'?{tab:'conjuros',v:$('#view-conjuros'),all:SPELL_LIST,res:VS_RES,lista:$('#vs-list'),q:'#vs-q',pinta:()=>renderSpellView()}
  :GK.tab==='criaturas'?{tab:'criaturas',v:$('#view-criaturas'),all:VC_ALL,res:VC_RES,lista:$('#vc-list'),q:'#vc-q',pinta:()=>renderCreatureView()}
  :GK.tab==='armas'?{tab:'armas',v:$('#view-armas'),all:INV_ALL,res:INV_RES,lista:$('#inv-body'),q:'#inv-q',pinta:()=>renderInv()}
  :GK.tab==='referencia'?{tab:'referencia',v:$('#view-referencia'),all:QR_ALL,res:QR_RES,lista:$('#qr-body'),q:'#qr-q',pinta:()=>renderRef()}
  :GK.tab==='homebrew'?{tab:'homebrew',v:$('#view-homebrew'),all:HB_ALL,res:HB_RES,lista:$('#hb-body'),q:'#hb-q',pinta:()=>renderHB()}
  :{tab:cmTab,v:$('#view-compendio'),all:CM_ALL&&CM_ALL_TAB===cmTab?CM_ALL:[],res:CM_RES,lista:$('#cm-list'),q:'#cm-q',pinta:()=>renderCompendio(true)};
const gkLibro=()=>gkX().v.querySelector('.gk-libro');
const gkIndice=()=>{const L=gkLibro();return L&&L.querySelector('.gk-cuerpo');};
const gkAp=tab=>{const t=CTABS.find(x=>x[0]===tab);return t?t[1]:(LIBROS_CM[tab]||{}).ap||tab;};   // nombre del apartado, el mismo de la barra de apartados
const gkNoms=tab=>{const t=CM_TABS.find(x=>x[0]===tab);return t?[t[2],t[3]]:tab==='conjuros'?['conjuro','conjuros']:tab==='criaturas'?['criatura','criaturas']:tab==='armas'?['arma','armas']:tab==='referencia'?['regla','reglas']:tab==='homebrew'?['regla homebrew','reglas homebrew']:['entrada','entradas'];};
function gkIni(g,x){   // inicial de una entrada para las cintas: A–Z (sin tildes; la ñ va con la n) o «#»
  const n=String((g.nom?g.nom(x):x.n)||'');let l=GK_INI.get(n);
  if(l===undefined){const c=cmNomF(n).charAt(0);l=c>='a'&&c<='z'?c.toUpperCase():'#';GK_INI.set(n,l);}
  return l;
}
const gkGrupo=(g,x)=>g.orden==='clase'?String(x.cls||'Sin clase'):g.orden==='categoria'?String(x.cat||'Sin categoría'):gkIni(g,x);
const gkCintaId=l=>'gk-c-'+(GK_PROPIAS.includes(GK.tab)?GK.tab+'-':'')+(l===''?'todo':l==='#'?'num':l);
function gkCintas(all,g){
  const L=gkLibro(),box=L&&L.querySelector('[data-gkcintas]');if(!box)return;
  const ls=[...new Set(all.map(x=>gkIni(g,x)))].sort((a,b)=>a==='#'?1:b==='#'?-1:a.localeCompare(b,'es'));
  if(GK.letra&&!ls.includes(GK.letra))GK.letra='';
  const k=GK.tab+'|'+ls.join('');
  if(box.dataset.gkk!==k){   // cada libro guarda su juego de letras: solo se rehacen las cintas si cambia
    box.dataset.gkk=k;
    box.innerHTML=['',...ls].map((l,i)=>`<button type="button" class="gk-cinta lgu" role="tab" id="${gkCintaId(l)}" aria-controls="${gkIndice().id}" aria-selected="false" tabindex="-1" data-gkletra="${esc(l)}"${l==='#'?' aria-label="Cifras y signos"':''} style="--gk-tela:${g.cintas[i%g.cintas.length]}"><span class="gk-tela"><span>${l===''?'Todo':esc(l)}</span></span></button>`).join('');
    box.setAttribute('aria-label','Índice alfabético de '+gkAp(GK.tab));
  }
  gkCintaSel();
}
function gkCintaSel(){
  const L=gkLibro(),box=L&&L.querySelector('[data-gkcintas]');if(!box)return;
  for(const b of box.children){const on=b.dataset.gkletra===GK.letra;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;}
  const p=gkIndice();if(p)p.setAttribute('aria-labelledby',gkCintaId(GK.letra));
  gkAzPinta(L,box);
}
/* elegir letra (cintas y botón «A–Z»): filtra el índice y lo sube a su inicio */
function gkLetra(l){
  if(l===GK.letra)return;
  GK.letra=l;gkX().pinta();
  const p=gkIndice();if(!p)return;p.scrollTop=0;
  const bh=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--barh'))||0,y=p.getBoundingClientRect().top-bh-8;
  if(y<0)scrollBy(0,y);   // en estrecho la lista no tiene scroll propio: la ventana sube a su principio
}
/* «A–Z» (estrecho, ≤899 px, donde no se ven las cintas): botón en la fila de búsqueda con la letra elegida y una rejilla de letras
   («Todo», A–Z y «#»; las que no tienen entradas, desactivadas). Las letras reales son las de las cintas ([data-gkletra]); elegir una hace lo
   mismo que la cinta (gkLetra). Escape o un clic fuera cierran; el foco entra en la letra elegida y vuelve al botón; flechas por la rejilla. */
const GK_AZ=['',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ','#'];
function gkAzPinta(L,box){
  const b=L.querySelector('[data-gkaz]'),p=L.querySelector('.gk-az');if(!b||!p)return;
  const hay=new Set([...box.children].map(c=>c.dataset.gkletra)),k=[...hay].join('');
  if(p.dataset.gkk!==k){p.dataset.gkk=k;
    p.innerHTML=GK_AZ.map(l=>`<button type="button" class="gk-azc" data-gkazc="${l}" aria-pressed="false"${l==='#'?' aria-label="Cifras y signos"':''}${hay.has(l)?'':' disabled'}>${l===''?'Todo':l}</button>`).join('');}
  for(const c of p.children)c.setAttribute('aria-pressed',String(c.dataset.gkazc===GK.letra));
  const t=GK.letra===''?'A–Z':GK.letra,s=b.querySelector('[data-gkazl]');if(s&&s.textContent!==t)s.textContent=t;
  b.setAttribute('aria-label','Ir a la letra'+(GK.letra?`: ${GK.letra==='#'?'cifras y signos':GK.letra}`:''));
}
function gkAzAbre(abre,foco){
  const L=gkLibro(),b=L&&L.querySelector('[data-gkaz]'),p=L&&L.querySelector('.gk-az');if(!b||!p)return;
  if(abre===!p.hidden)return;
  p.hidden=!abre;b.setAttribute('aria-expanded',String(abre));
  if(abre){const c=p.querySelector('[aria-pressed="true"]:not([disabled])')||p.querySelector('button:not([disabled])');if(c)c.focus();}else if(foco)b.focus();
}
document.addEventListener('click',e=>{
  if(!(e.target instanceof Element))return;
  const L=gkLibro(),p=L&&L.querySelector('.gk-az');if(!p)return;
  if(e.target.closest('.gk-libro [data-gkaz]')){gkAzAbre(p.hidden);return;}
  const c=e.target.closest('.gk-libro [data-gkazc]');if(c){if(!c.disabled){gkLetra(c.dataset.gkazc);gkAzAbre(false,true);}return;}
  if(!p.hidden&&!e.target.closest('.gk-az'))gkAzAbre(false);
});
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!(e.target instanceof Element)||!e.target.closest('.gk-libro .gk-az,.gk-libro [data-gkaz]'))return;
  const p=gkLibro()&&gkLibro().querySelector('.gk-az');if(!p||p.hidden)return;
  const k=e.key;
  if(k==='Escape'){e.preventDefault();e.stopPropagation();gkAzAbre(false,true);return;}
  const t=e.target.closest('[data-gkazc]');if(!t)return;
  const cs=[...p.children],i=cs.indexOf(t),n=getComputedStyle(p).gridTemplateColumns.split(' ').length||6;
  const d=k==='ArrowRight'?1:k==='ArrowLeft'?-1:k==='ArrowDown'?n:k==='ArrowUp'?-n:0;
  let j=k==='Home'?0:k==='End'?cs.length-1:d?i+d:-1;
  if(j<0&&!d&&k!=='Home')return;
  e.preventDefault();e.stopPropagation();
  const paso=d?Math.sign(d):k==='End'?-1:1;
  while(j>=0&&j<cs.length&&cs[j].disabled)j+=paso;   // salta las letras sin entradas (a la siguiente que tenga, en orden de lectura)
  if(j>=0&&j<cs.length)cs[j].focus();
},true);
addEventListener('hashchange',()=>gkAzAbre(false));
/* ¿Caben las cintas en vertical? (escritorio, una cinta de 24 px y 2 px de aire por letra a lo alto del pliego); si no, van en fila.
   El alto ya no se mide aquí: la cubierta es la común de los libros (libroMide, --libro-alto) y el pliego, --gk-alto; en fila el pliego baja
   GK_FILA px para dejar ver las cintas, así que se le suman para decidir (si no, nunca volverían a la vertical) */
const GK_FILA=20;
function gkCintasEncaja(){
  const L=gkLibro(),box=L&&L.querySelector('[data-gkcintas]');if(!box||!L.getClientRects().length)return;
  const pl=L.querySelector('.gk-pliego'),ancho=matchMedia('(min-width:900px)').matches;
  if(ancho)try{libroMide();}catch{}
  const h=pl.getBoundingClientRect().height+(L.hasAttribute('data-gkfila')?GK_FILA:0);
  const fila=!ancho||box.children.length*GK_PASO>h-24;
  if(fila!==L.hasAttribute('data-gkfila'))L.toggleAttribute('data-gkfila',fila);
  box.setAttribute('aria-orientation',fila?'horizontal':'vertical');
  if(L.style.getPropertyValue('--gk-alto'))L.style.removeProperty('--gk-alto');   // el alto en línea de antes (gkAlto) ya no manda
}
/* «N de M …» (y la letra elegida); en la Armería, también cuántas están revisadas (invCuenta la rehace al marcar una sin repintar); en
   Homebrew (C5), cuántas están activas en esta campaña (lo que decía #hb-count, que en el libro solo queda para el lector) */
function gkCuenta(L,tab,all,res){
  const ns=gkNoms(tab),c=L.querySelector('[data-gkcuenta]');if(!c)return;
  const nm=gkNMarcadas(tab,all);
  const t=`${res.length} de ${all.length} ${all.length===1?ns[0]:ns[1]}`+(tab==='armas'&&all.length?` · ${invHechas()} revisadas`:'')+(tab==='homebrew'&&all.length?` · ${all.filter(x=>hbOn(x.n)).length} activas en esta campaña`:'')+(nm?` · ${nm} con marcapáginas`:'')+(GK.ntxt?` · ${GK.ntxt} solo en el texto`:'')+(GK.letra?` · letra ${GK.letra}`:'');
  if(c.textContent!==t)c.textContent=t;
}
function gkTrasLista(g,all,res){
  const L=gkLibro();if(!L)return;
  const tab=GK.tab;
  if(L.dataset.gkcab!==tab){   // al cambiar de libro: su nombre, su emblema, su lomo y el ejemplo del buscador
    L.dataset.gkcab=tab;L.dataset.gklibro=tab;GK.cab=tab;
    // cabecera en UNA línea: emblema, «Compendio ›» y el título del libro (g.titulo, el mismo de la portadilla y el lomo; elipsis si no cabe)
    const ap=g.titulo;
    L.querySelector('[data-gkcab]').innerHTML=`<span class="gk-emblema">${ic(g.ic)}</span><div class="gk-cabt"><p class="gk-rotulo">Compendio<span aria-hidden="true"> ›</span></p><h2 class="gk-titulo" title="${esc(ap)}">${esc(ap)}</h2></div>`;
    L.querySelector('[data-gklomo]').textContent=g.titulo;
    $(gkX().q).placeholder=g.busca||'Buscar por nombre';
  }
  gkCuenta(L,tab,all,res);
  gkMarca(true);gkPager();gkFiltrosPinta();gkMarcasPinta();
  if(!GK.slug)gkEntrada(tab,'');
  gkCintasEncaja();
}
/* Índice compacto (C2, todos los libros): arriba una sola fila (búsqueda, «Filtros · N» y «+ Nuevo»); los filtros de siempre (los mismos
   nodos, ids, valores y oyentes: cmFilters, vsFiltra) van en un desplegable plegado por defecto (botón con aria-expanded; Escape, un clic
   fuera o cambiar de ruta lo cierran); los activos salen como chips que se quitan con ×; «Limpiar filtros» los deja como al principio.
   El orden (data-gknocuenta) no cuenta como filtro. */
const gkFiltrosCtl=L=>[...L.querySelectorAll('.gk-filtros :is(select,input[type=checkbox])')].filter(c=>!c.hidden&&!c.hasAttribute('data-gknocuenta'));
const gkFiltroTxt=c=>c.type==='checkbox'?c.closest('label').textContent.trim():(c.selectedOptions[0]||{}).textContent||c.value;
function gkFiltrosPinta(){
  const L=gkLibro();if(!L)return;
  const act=gkFiltrosCtl(L).filter(c=>c.type==='checkbox'?c.checked:c.value!=='');
  const n=L.querySelector('[data-gkfn]'),b=L.querySelector('[data-gkfiltros]'),ch=L.querySelector('[data-gkchips]');
  if(n)n.textContent=act.length?' · '+act.length:'';
  if(b)b.setAttribute('aria-label','Filtros'+(act.length?`: ${act.length} activo${act.length>1?'s':''}`:''));
  if(!ch)return;
  const h=act.map(c=>{const t=esc(gkFiltroTxt(c));return `<span class="gk-chip">${t}<button type="button" class="gk-chip-x" data-gkquita="${esc(c.id)}" aria-label="Quitar el filtro ${t}" title="Quitar el filtro">×</button></span>`;}).join('');
  ch.hidden=!act.length;if(ch.innerHTML!==h)ch.innerHTML=h;
}
function gkFiltrosAbre(abre,foco){
  const L=gkLibro(),b=L&&L.querySelector('[data-gkfiltros]'),p=L&&L.querySelector('.gk-filtros');if(!b||!p)return;
  if(abre===!p.hidden)return;
  p.hidden=!abre;b.setAttribute('aria-expanded',String(abre));
  if(abre){const c=p.querySelector('select:not([hidden]),input');if(c)c.focus();}else if(foco)b.focus();
}
function gkFiltrosQuita(cs){   // deja esos filtros como al principio y repinta una vez (como al cambiar uno a mano)
  for(const c of cs){if(c.type==='checkbox')c.checked=false;else c.value='';}
  if(GK.tab==='conjuros')vsFiltra();else if(GK.tab==='criaturas')vcFiltra();else if(GK.tab==='armas')invFiltra();else{gkX().pinta();const p=gkIndice();if(p)p.scrollTop=0;}   // Referencia y Homebrew (C5): renderRef y renderHB
}
document.addEventListener('click',e=>{
  if(!(e.target instanceof Element))return;
  const L=gkLibro();if(!L||!L.contains(e.target)&&!e.target.closest('[data-gkfiltros]'))return gkFiltrosAbre(false);
  if(e.target.closest('[data-gkfiltros]')){gkFiltrosAbre(L.querySelector('.gk-filtros').hidden);return;}
  const x=e.target.closest('[data-gkquita]');if(x){const c=document.getElementById(x.dataset.gkquita);if(c)gkFiltrosQuita([c]);const b=L.querySelector('[data-gkchips] button')||L.querySelector('[data-gkfiltros]');if(b)b.focus();return;}
  if(e.target.closest('[data-gklimpia]')){gkFiltrosQuita(gkFiltrosCtl(L));return;}
  if(!e.target.closest('.gk-filtros'))gkFiltrosAbre(false);
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!(e.target instanceof Element)||!e.target.closest('.gk-libro .gk-filtros,.gk-libro [data-gkfiltros]'))return;
  const p=gkLibro()&&gkLibro().querySelector('.gk-filtros');if(!p||p.hidden)return;
  e.preventDefault();e.stopPropagation();gkFiltrosAbre(false,true);
},true);
addEventListener('hashchange',()=>gkFiltrosAbre(false));
/* la fila de la entrada abierta lleva aria-current y, en escritorio, se ve dentro del índice (sin mover la ventana) */
function gkMarca(ver){
  const X=gkX(),l=X.lista;if(!l)return;
  l.querySelectorAll('[aria-current]').forEach(n=>n.removeAttribute('aria-current'));
  if(!GK.slug)return;
  let i=X.res.findIndex(x=>slugOf(x.n)===GK.slug);if(i<0&&X.tab==='tablas'&&tbVer)i=X.res.findIndex(x=>x._hbt===tbVer);if(i<0)return;   // D8: la tabla abierta, aunque su nombre (y su ruta) esté cambiando
  const f=l.querySelector(`tr.sprow[data-i="${i}"]`)||l.querySelector(`a.clcard[href="${fichaHref(X.tab,X.res[i].n)}"]`);if(!f)return;
  f.setAttribute('aria-current','true');
  const c=gkIndice();if(!ver||!c||c.scrollHeight<=c.clientHeight+1)return;
  const rc=c.getBoundingClientRect(),rf=f.getBoundingClientRect();
  if(rf.top<rc.top+32||rf.bottom>rc.bottom-32)c.scrollTop+=rf.top-rc.top-(rc.height-rf.height)/2;   // fuera de la vista (o bajo el borde que se desvanece): al centro
}
function gkPager(){
  const L=gkLibro(),pie=L&&L.querySelector('[data-gkpie]');if(!pie)return;
  pie.hidden=!GK.slug;if(!GK.slug)return;
  const R=gkX().res,n=R.length,t=pie.querySelector('[data-gkpager]');let i=R.findIndex(x=>slugOf(x.n)===GK.slug);if(i<0&&GK.tab==='tablas'&&tbVer)i=R.findIndex(x=>x._hbt===tbVer);   // D8: como gkMarca
  const nueva=GK.tab==='tablas'&&tbBorr&&slugOf(tbBorr.t.n)===GK.slug;   // D8: el borrador de «+ Nueva tabla» aún no está en el índice
  const txt=nueva?'tabla nueva (aún sin guardar)':i>=0?`entrada ${i+1} de ${n}`:n?`fuera del índice filtrado (${n})`:'sin entradas';if(t.textContent!==txt)t.textContent=txt;
  pie.querySelector('[data-gkmv="-1"]').setAttribute('aria-disabled',String(i<=0));
  pie.querySelector('[data-gkmv="1"]').setAttribute('aria-disabled',String(!n||(i>=0&&i>=n-1)));
}
function gkPortadilla(tab){
  const g=LIBROS_CM[tab],X=gkX(),tb=gkNoms(tab),n=X.tab===tab?X.all.length:0,p=n&&X.res.length;   // «Abrir al azar»: solo si el índice (con sus filtros) tiene entradas
  return `<div class="gk-portadilla"><span class="gk-emblema gk-emblema-g">${ic(g.ic)}</span><p class="gk-rotulo">${esc(g.rotulo)}</p><h3 class="gk-portit">${esc(g.titulo)}</h3>`
    +`<p class="gk-lema">${n?`${n} ${n===1?tb[0]:tb[1]} ${g.donde||'en tus módulos activos'}`:`Aún no hay ${tb[1]} ${g.donde||'en tus módulos activos'}`}</p>`
    +(n?`<p class="gk-ayuda">${esc(g.ayuda||'Elige una entrada en el índice o una letra en el borde del libro.')}</p>`:g.vacio?`<p class="gk-ayuda">${esc(g.vacio)}</p>`:esJug()?'':`<p class="gk-ayuda">Actívalos en <a href="#modulos">${ic('box')} Módulos</a>.</p>`)
    +(p?`<p><button type="button" class="btn gk-primera" data-gkazar>${ic('d20')}Abrir al azar</button></p>`:'')+(tab==='tablas'?tbPortadilla():'')+'</div>';
}
/* página derecha: la entrada abierta (la ficha real, renderFicha) o, sin slug, la portadilla del libro */
function gkEntrada(tab,slug){
  const L=gkLibro(),el=L&&L.querySelector('.gk-der>.gk-scroll');if(!L||!el)return;
  L.toggleAttribute('data-gkent',!!slug);
  const v=L.querySelector('[data-gkvolver]');if(v)v.setAttribute('href',LIBROS_CM[tab].ruta||'#compendio/'+tab);
  const antes=el.dataset.gkslug||'',y=el.scrollTop;el.dataset.gkslug=slug;
  if(!slug){el.innerHTML=gkPortadilla(tab);gkPager();gkMarcasPinta();return;}
  if(LIBROS_CM[tab].ruta)el.innerHTML=gkRegla(tab,slug);else if(tab==='tablas')tbEntrada(el,slug);else renderFicha(tab,slug,el,null);gkAcciones(el);   // D8: Tablas, con su editor   // Referencia y Homebrew (C5): la regla
  if(antes===slug)el.scrollTop=y;else{el.scrollTop=0;
    const R=gkX().res,x=fichaFind(tab,slug),i=x?R.findIndex(z=>z===x||slugOf(z.n)===slug):-1,a=L.querySelector('[data-gkaviso]');
    if(a&&x)a.textContent=(x.base||x.n)+(i>=0?`: entrada ${i+1} de ${R.length}`:'');
    // en reducido el índice se pliega al abrir una entrada: el foco no se queda en una fila escondida
    if(matchMedia('(max-width:899px)').matches&&document.activeElement&&L.contains(document.activeElement)&&!document.activeElement.getClientRects().length)try{el.focus({preventScroll:true});}catch{}
  }
  gkPager();gkMarcasPinta();
}
/* barra de acciones de la entrada (C2): las barras de la ficha (giveBar, itBar; crActions en el Bestiario, C3) van juntas en UNA fila,
   fija arriba de la página derecha (sticky) aunque se desplace el texto. Solo se agrupan (los mismos nodos, data-act y oyentes); el CSS pone
   icono + texto o, si la página derecha es estrecha (consulta de contenedor), solo el icono con su nombre en title y aria-label */
function gkAcciones(el){
  const bs=[];for(const n of el.children){if(n.matches('.gvbar,.bactions'))bs.push(n);else break;}
  if(!bs.length)return;
  const w=document.createElement('div');w.className='gk-acciones';w.setAttribute('role','group');w.setAttribute('aria-label','Acciones de la entrada');
  el.insertBefore(w,bs[0]);w.append(...bs);
}
function gkRender(r,nav){   // refreshCompView con el libro: nav = mismo libro que antes, solo cambia la entrada
  GK.slug=r.slug||'';
  if(r.tab==='conjuros'){if(!nav||GK.tab!=='conjuros')renderSpellView();else{gkMarca(true);gkPager();}}   // libro de conjuros (C2): su vista y su lista
  else if(r.tab==='criaturas'){if(!nav||GK.tab!=='criaturas')renderCreatureView();else{gkMarca(true);gkPager();}}   // Bestiario (C3), igual
  else if(r.tab==='armas'){if(!nav||GK.tab!=='armas')renderInv();else{gkMarca(true);gkPager();}}   // Armería (C4), igual
  else if(!nav||!CM_ALL||CM_ALL_TAB!==r.tab)renderCompendio();else{gkMarca(true);gkPager();}
  gkEntrada(r.tab,GK.slug);
}
/* Referencia y Homebrew (C5), desde showView: lo mismo que gkRender con su ruta (#referencia[/<regla>], #homebrew[/<regla>]); sin la zona,
   su lista de siempre (tarjetas y el diálogo de la regla; reglas desplegables con sus botones) */
function gkPropia(r,nav){
  const t=r.page,pinta=t==='referencia'?renderRef:renderHB;
  if(!gkTab(t)){pinta();return;}
  GK.slug=r.slug||'';
  if(!nav||GK.tab!==t){pinta();renderCmNav(t);}else{gkMarca(true);gkPager();}
  gkEntrada(t,GK.slug);
}
/* repintar Referencia u Homebrew tras un cambio (activar, llevar a la referencia, editar, sincronizar): el índice y, en el libro, la regla
   abierta (la página derecha no sube si es la misma) */
function gkRepinta(t){
  (t==='referencia'?renderRef:renderHB)();
  if(gkTab(t)&&GK.tab===t&&curView()===t&&GK.slug)gkEntrada(t,GK.slug);
}
/* página derecha de Referencia y Homebrew: la regla (cmBody, como en el diálogo de la referencia y en la tarjeta de Homebrew) bajo su barra de
   acciones (gkAcciones): en la referencia, «Libro de reglas» (lo que era «Abrir su página →»); en Homebrew, los botones de siempre
   (hbcamp, hbref, itedit, itdel), con icono y un texto corto (el nombre completo, en title y aria-label) */
function gkRegla(tab,slug){
  const x=fichaFind(tab,slug),R=LIBROS_CM[tab].ruta;
  if(!x)return `<div class="empty">No encuentro esta regla. <a href="${R}">Vuelve al índice</a>.</div>`;
  const hb=tab==='homebrew',hbt=x._mine||x._camp?' <span class="hbtag">Homebrew</span>':'';
  const bt=(act,i,corto,largo,cls,extra)=>`<button type="button" class="btn${cls||''}" data-act="${act}"${act.startsWith('it')?' data-ty="reglas"':''} data-n="${esc(x.n)}"${extra||''} title="${esc(largo)}" aria-label="${esc(largo)}">${ic(i)}<span class="gk-bt">${esc(corto)}</span></button>`;
  let bar,est='';
  if(hb){const ca=hbOn(x.n),en=x.ref!==false;
    bar='<div class="gvbar">'+bt('hbcamp',ca?'eyeoff':'eye',ca?'Desactivar':'Activar',T(ca?'Desactivar en esta campaña':'Activar en esta campaña'),ca?'':' primary')
      +bt('hbref','list',en?'Quitar de la referencia':'A la referencia',T(en?'Quitar de la referencia rápida':'Añadir a la referencia rápida'))
      +bt('itedit','pencil','Editar','Editar')+bt('itdel','trash','Borrar','Borrar',' danger',' data-confirm')+'</div>';
    est='<p class="gk-hbest">'+(ca?'<span class="gk-hbok">'+esc(T('Activa en esta campaña'))+'</span>':'<span class="hbnoc">'+esc(T('Desactivada en esta campaña'))+'</span>')
      +(en&&ca?'<span class="hbref">'+ic('list')+' '+esc(T('En la referencia'))+'</span>':'')+'</p>';}
  else bar=`<div class="gvbar"><a class="btn" href="${fichaHref('reglas',x.n)}" title="Abrir su página en el Libro de reglas" aria-label="Abrir su página en el Libro de reglas">${ic('book')}<span class="gk-bt">Libro de reglas</span></a></div>`;
  return bar+`<div class="sb" data-who="${esc(x.n)}"><h3>${esc(x.n)}${hbt}</h3><div class="sub">${esc((hb?[x.cat||'Regla homebrew']:['Regla',x.cat]).filter(Boolean).join(' · '))}</div>${est}<hr>${cmBody(x,'reglas')}</div>`;
}
function gkPliega(){const q=document.querySelector(':is(#view-compendio,#view-conjuros,#view-criaturas,#view-armas,#view-referencia,#view-homebrew):not([hidden]) .gk-esquina');if(!q||!q.animate||!grMovOn()||!q.getClientRects().length)return;
  try{q.animate([{transform:'scale(1)'},{transform:matchMedia('(max-width:899px)').matches?'scale(3.6)':'scale(2.4)',offset:.4},{transform:'scale(1)'}],{duration:650,easing:'ease-in-out'});}catch{}}
/* pasar a otra entrada del mismo libro: cambia location.hash (Atrás funciona) dentro de una View Transition que gira la página derecha;
   sin View Transitions, sin efectos o con menos movimiento, en el acto. Si la foto no llega en 120 ms, el cambio se hace igual */
function gkIr(h){
  if(!h||h===location.hash)return;
  const R=gkX().res,s=h.slice(h.lastIndexOf('/')+1),i0=R.findIndex(x=>slugOf(x.n)===GK.slug),i1=R.findIndex(x=>slugOf(x.n)===s),dir=i0<0||!GK.slug||i1>=i0?'forward':'backward';
  let ya=false;
  const cambia=()=>{if(ya)return Promise.resolve();ya=true;return new Promise(res=>{let fin=false;const f=()=>{if(fin)return;fin=true;res();};addEventListener('hashchange',f,{once:true});setTimeout(f,400);location.hash=h;});};
  /* desde 900 px (libroPuedePasar), la hoja de libroPasa: gira la página derecha (.gk-der) sobre su lomo. El índice (.gk-izq) no cambia entre
     entradas (solo la fila marcada), así que la hoja solo se levanta (izqCambia:false). Si no, la View Transition de siempre (gk-pasa) */
  if(paginaTr||libroPuedePasar()){
    const pg=c=>()=>{const L=gkLibro();return L&&L.querySelector(c);};
    libroPasa({dir,cambio:cambia,raiz:gkLibro,der:pg('.gk-der'),izq:pg('.gk-izq'),izqCambia:false}).then(gkPliega);
    return;}
  if(!GK_VT||!grMovOn()||document.visibilityState==='hidden'){location.hash=h;return;}
  try{const vt=document.startViewTransition({update:cambia,types:[dir,'interior','gk-pasa']});
    for(const p of [vt.ready,vt.finished])p.catch(()=>{});
    vt.updateCallbackDone.catch(()=>{}).then(gkPliega);
    setTimeout(()=>{if(ya)return;cambia();try{vt.skipTransition();}catch{}},120);
  }catch{cambia();}
}
/* abrir una fila de una lista del compendio: en el libro, con el giro de página; fuera, como siempre */
function cmIr(h){const t=GK.tab;if(gkTab(t)&&curView()===LIBROS_CM[t].vista&&h.startsWith((LIBROS_CM[t].ruta||'#compendio/'+t)+'/'))gkIr(h);else location.hash=h;}   // ruta: Referencia y Homebrew (C5)
function gkMueve(d){
  const X=gkX(),n=X.res.length,i=X.res.findIndex(x=>slugOf(x.n)===GK.slug),j=i<0?(d>0?0:-1):i+d;
  if(j<0||j>=n)return;gkIr(fichaHref(X.tab,X.res[j].n));
}
document.addEventListener('click',e=>{
  if(!(e.target instanceof Element))return;
  const c=e.target.closest('.gk-libro [data-gkcintas] [role="tab"]');
  if(c){gkLetra(c.dataset.gkletra||'');return;}
  const b=e.target.closest('.gk-libro [data-gkmv]');
  if(b){if(b.getAttribute('aria-disabled')!=='true')gkMueve(+b.dataset.gkmv);return;}
  // «Abrir al azar» (portadilla): una de las entradas que deja el índice con su búsqueda, filtros y cinta; como abrir una fila (cmIr)
  if(e.target.closest('.gk-libro [data-gkazar]')){const X=gkX(),R=X.res;if(R.length)cmIr(fichaHref(X.tab,R[Math.floor(Math.random()*R.length)].n));return;}
  // enlaces a otra entrada del mismo libro (portadilla, tarjetas de clase, «↗», enlaces del texto): con el giro de página
  if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const a=e.target.closest('.gk-libro a[href^="#compendio/"]');if(!a||!gkTab(GK.tab)||!gkLibro().contains(a))return;
  const h=a.getAttribute('href');if(!h.startsWith('#compendio/'+GK.tab+'/')||h===location.hash)return;
  e.preventDefault();gkIr(h);
});
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented||!(e.target instanceof Element))return;
  const t=e.target,k=e.key;
  if(t.closest('.gk-libro [data-gkcintas]')&&t.getAttribute('role')==='tab'){   // cintas A–Z: flechas, Inicio y Fin (en captura: no llegan a los atajos)
    const tabs=[...t.parentElement.children],i=tabs.indexOf(t);
    const j=k==='ArrowRight'||k==='ArrowDown'?(i+1)%tabs.length:k==='ArrowLeft'||k==='ArrowUp'?(i-1+tabs.length)%tabs.length:k==='Home'?0:k==='End'?tabs.length-1:null;
    if(j===null)return;e.preventDefault();e.stopPropagation();tabs[j].focus();try{tabs[j].scrollIntoView({block:'nearest',inline:'nearest'});}catch{}if(j!==i)tabs[j].click();return;
  }
  if(t.closest('.gk-libro [data-gkpie]')&&(k==='ArrowLeft'||k==='ArrowRight')){e.preventDefault();e.stopPropagation();gkMueve(k==='ArrowLeft'?-1:1);return;}
  if(gkTab(GK.tab)&&t.matches('.gk-libro .gk-cuerpo tr.sprow')&&(k==='ArrowDown'||k==='ArrowUp')){   // índice: flechas entre filas
    const fs=[...t.closest('.gk-cuerpo').querySelectorAll('tr.sprow')],i=fs.indexOf(t),n=fs[i+(k==='ArrowDown'?1:-1)];
    e.preventDefault();e.stopPropagation();if(n)n.focus();
  }
},true);
{let t=0;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(gkCintasEncaja,120);});}
/* «Cambiar de libro» (cabecera de la página izquierda): en el libro no se ven el título ni la barra de apartados de encima (siguen en el DOM,
   ocultos); este botón abre un desplegable con la misma lista que pinta renderCmNav (mismos apartados de ctabs(), recuentos y enlaces
   #compendio/<apartado>) y «Estantería» (la portada). Patrón de divulgación: botón con aria-expanded y una lista de enlaces. Al abrir, el foco
   va al libro actual; flechas, Inicio y Fin entre enlaces; Escape lo cierra y devuelve el foco al botón; un clic fuera, salir con Tab o
   cambiar de ruta lo cierran. */
const gkMenu=()=>{const L=gkLibro();return L&&L.querySelector('.gk-menu');};   // el desplegable del libro que se ve (#gk-libros o #gk-libros-conjuros)
function gkLibros(abre,foco){
  const L=gkLibro(),b=L&&L.querySelector('[data-gklibros]'),m=gkMenu();if(!b||!m)return;
  if(!abre)document.querySelectorAll('.gk-libro .gk-menu:not([hidden])').forEach(o=>{if(o===m)return;o.hidden=true;const ob=o.closest('.gk-cambia').querySelector('[data-gklibros]');if(ob)ob.setAttribute('aria-expanded','false');});   // el de otro libro que quedó abierto
  if(abre===!m.hidden)return;
  m.hidden=!abre;b.setAttribute('aria-expanded',String(abre));
  if(abre){m.scrollTop=0;const a=m.querySelector('a[aria-current]')||m.querySelector('a');if(a)a.focus();}
  else if(foco)b.focus();
}
document.addEventListener('click',e=>{
  if(!(e.target instanceof Element))return;
  const m=gkMenu();if(!m)return;
  if(e.target.closest('.gk-libro [data-gklibros]')){gkLibros(m.hidden);return;}
  if(m.hidden)return;
  if(e.target.closest('.gk-menu a'))gkLibros(false,true);   // elegido un libro: se cierra y el foco queda en el botón (la lista se repinta)
  else if(!e.target.closest('.gk-menu'))gkLibros(false);
});
document.addEventListener('keydown',e=>{
  const m=gkMenu();if(!m||m.hidden||!(e.target instanceof Element)||!e.target.closest('.gk-libro .gk-cambia'))return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();gkLibros(false,true);return;}
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  const as=[...m.querySelectorAll('a')],i=as.indexOf(document.activeElement),k=e.key;
  const j=k==='ArrowDown'?(i+1)%as.length:k==='ArrowUp'?(i<=0?as.length-1:i-1):k==='Home'?0:k==='End'?as.length-1:null;
  if(j===null||!as.length)return;e.preventDefault();e.stopPropagation();as[j].focus();
},true);
document.addEventListener('focusout',e=>{
  const m=gkMenu();if(!m||m.hidden||!(e.target instanceof Element)||!e.target.closest('.gk-libro .gk-cambia'))return;
  if(e.relatedTarget instanceof Element&&e.relatedTarget.closest('.gk-libro .gk-cambia'))return;
  if(e.relatedTarget)gkLibros(false);   // sale con Tab (un clic fuera lo resuelve el oyente de clic)
});
addEventListener('hashchange',()=>gkLibros(false));
/* Marcapáginas (☆/★ en la esquina de la página derecha, [data-gkmarca]): marcan la entrada abierta de cualquier libro. Cada persona los suyos; solo
   se guarda la clave de la entrada ({<libro>: [<slug>…]}, núcleo puro en js/compendio/marcapaginas-core.js, 200 en total). Viven en la cuenta, dentro de
   las preferencias (PREFS.marcasCompendio → datos_usuario «preferencias», como el marcapáginas de La Crónica): viajan entre dispositivos con ellas y no
   hay copia local. Se ven como una ★ en su fila del índice, «N con marcapáginas» en la cuenta y el filtro «Solo marcados» (cada libro, con su casilla).
   Una entrada marcada que ya no existe (módulo desactivado) no se ve y no estorba: solo cuenta para el tope. Viendo la app como jugador no se cambian. */
const gkMarcasLee=()=>Marcapaginas.norm(PREFS.marcasCompendio);
function gkMarcasGuarda(m){
  if(Object.keys(m).length)PREFS.marcasCompendio=m;else delete PREFS.marcasCompendio;
  try{Store.set(PREFKEY,JSON.stringify(PREFS));}catch{toast('No se pudo guardar');}   // la memoria ya manda: el botón y el índice siguen bien aunque no se guarde
}
const gkSlugMarca=x=>slugOf(x.n);
const gkNMarcadas=(tab,all)=>{const s=new Set(Marcapaginas.lista(gkMarcasLee(),tab));return s.size?all.reduce((n,x)=>n+(s.has(gkSlugMarca(x))?1:0),0):0;};
/* «Solo marcados» (casilla del panel de filtros; la lee cada índice al filtrar, como la letra de las cintas): null si no filtra; si filtra, la función
   que dice si una entrada está marcada. #view-compendio sirve a varios libros con el mismo panel: al cambiar de libro la casilla vuelve a empezar apagada */
function gkMarcadas(tab){
  const L=gkLibro(),c=L&&L.querySelector('[data-gkmarcados]');if(!c)return null;
  if(c.dataset.gktab!==tab){c.dataset.gktab=tab;c.checked=false;}
  if(!c.checked)return null;
  const s=new Set(Marcapaginas.lista(gkMarcasLee(),tab));return x=>s.has(gkSlugMarca(x));
}
const gkSoloOn=L=>{const c=L.querySelector('[data-gkmarcados]');return !!c&&c.checked&&c.dataset.gktab===GK.tab;};
/* el botón de la página derecha (visible solo con una entrada que existe), la ★ de las filas del índice (una celda más, o un adorno en las tarjetas de
   clase) y, en la cuenta, cuántas hay en el libro. Se llama al pintar el índice, al abrir una entrada o portadilla y al cambiar un marcapáginas */
function gkMarcasPinta(){
  const L=gkLibro();if(!L)return;
  const X=gkX(),en=new Set(Marcapaginas.lista(gkMarcasLee(),X.tab)),b=L.querySelector('[data-gkmarca]');
  if(b){
    const x=GK.slug?fichaFind(X.tab,GK.slug):null,nueva=X.tab==='tablas'&&!!tbBorr&&slugOf(tbBorr.t.n)===GK.slug;   // D8: el borrador de «+ Nueva tabla» aún no es una entrada
    b.hidden=!x||nueva;
    if(!b.hidden){
      const on=en.has(gkSlugMarca(x)),g=b.firstElementChild,t=on?'★':'☆';
      b.setAttribute('aria-pressed',String(on));b.title=on?'Quitar el marcapáginas':'Marcar con marcapáginas';if(g.textContent!==t)g.textContent=t;
    }
  }
  const l=X.lista;if(!l)return;
  for(const r of l.querySelectorAll('tr.sprow[data-i]')){
    const x=X.res[+r.dataset.i],on=!!x&&en.has(gkSlugMarca(x));let c=r.querySelector(':scope>td.gk-est');
    if(on&&!c){c=document.createElement('td');c.className='gk-est';c.innerHTML='<span class="sr-only">Con marcapáginas</span><span aria-hidden="true">★</span>';r.append(c);}
    else if(!on&&c)c.remove();
  }
  for(const a of l.querySelectorAll('a.clcard')){
    const h=a.getAttribute('href')||'',on=en.has(h.slice(h.lastIndexOf('/')+1)),n=a.querySelector('.clnm');let c=a.querySelector('.gk-estrella');
    if(!n)continue;
    if(on&&!c){c=document.createElement('span');c.className='gk-estrella';c.innerHTML='<span class="sr-only">Con marcapáginas</span><span aria-hidden="true">★</span>';n.prepend(c);}
    else if(!on&&c)c.remove();
  }
}
function gkMarcaAlterna(){
  const X=gkX(),x=GK.slug?fichaFind(X.tab,GK.slug):null;if(!x)return;
  let vista=false;try{vista=!!Store.campaigns.vista();}catch{}
  if(vista){toast('Estás viendo la app como un jugador: sus marcapáginas no se cambian desde aquí.');return;}
  const r=Marcapaginas.alterna(gkMarcasLee(),X.tab,gkSlugMarca(x));
  if(r.lleno){toast(`Ya tienes ${Marcapaginas.MAX} marcapáginas, que es el máximo. Quita alguno para marcar otra entrada.`,5000);return;}
  gkMarcasGuarda(r.m);
  gkMarcasAviso(x,r.on);
}
/* tras cambiar los marcapáginas (aquí o desde otro dispositivo): se repinta lo que los muestra y, con «Solo marcados», el índice entero */
function gkMarcasAviso(x,on){
  const L=gkLibro();if(!L)return;
  gkMarcasPinta();gkCuenta(L,GK.tab,gkX().all,gkX().res);
  if(x){const a=L.querySelector('[data-gkaviso]');if(a)a.textContent=`«${x.base||x.n}» ${on?'con':'sin'} marcapáginas.`;}
  if(gkSoloOn(L))gkX().pinta();
}
document.addEventListener('click',e=>{if(e.target instanceof Element&&e.target.closest('.gk-libro [data-gkmarca]'))gkMarcaAlterna();});
document.addEventListener('change',e=>{
  if(!(e.target instanceof Element)||!e.target.matches('.gk-libro [data-gkmarcados]'))return;
  gkX().pinta();const p=gkIndice();if(p)p.scrollTop=0;
});
document.addEventListener('hdm-prefs',()=>{const L=gkLibro();if(L&&L.getClientRects().length)gkMarcasAviso(null,false);});   // llegan preferencias de la cuenta (otro dispositivo): lo marcado aquí cambia solo

export function _set_HB_ALL(v){return HB_ALL=v;}
export function _set_HB_RES(v){return HB_RES=v;}
export function _set_QR_ALL(v){return QR_ALL=v;}
export function _set_QR_RES(v){return QR_RES=v;}
export {GK,QR_ALL,QR_RES,HB_ALL,HB_RES,VT_TIPOS,GK_INI,GK_PASO,GK_VT,GK_VISTAS,GK_PROPIAS,gkTab,GK_TXTF,GK_TXTO,gkLimpia,gkTxtF,gkPlano,gkTxtO,gkBusca,gkSep,gkX,gkLibro,gkIndice,gkAp,gkNoms,gkIni,gkGrupo,gkCintaId,gkCintas,gkCintaSel,gkLetra,GK_AZ,gkAzPinta,gkAzAbre,GK_FILA,gkCintasEncaja,gkCuenta,gkTrasLista,gkFiltrosCtl,gkFiltroTxt,gkFiltrosPinta,gkFiltrosAbre,gkFiltrosQuita,gkMarca,gkPager,gkPortadilla,gkEntrada,gkAcciones,gkRender,gkPropia,gkRepinta,gkRegla,gkPliega,gkIr,cmIr,gkMueve,gkMenu,gkLibros,gkMarcadas,gkMarcasPinta};
