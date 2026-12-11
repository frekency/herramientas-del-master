import './paginas.js';
import {$,esc,ic} from '../servicios/utilidades-iniciales.js';
import {allBest} from '../servicios/bestiario-datos.js';
import {combateEnCurso,combateEnCursoTxt} from './combate.js';
import {activeMods} from '../servicios/modulos.js';
import {SPELL_LIST} from '../servicios/conjuros-datos.js';
import {pendAll} from './modulos-pantalla.js';
import {CM_TABS,compList} from './compendio.js';
import {invArmas} from './inventario.js';
import {catDadosMide,grEstanteriaHTML} from './portada-catalogo.js';
import {grBarra,grDadosTablas} from './portada-barra-y-vida.js';
import {ctabs,esJug,JUG_NO,jugCampNombre,jugSinPj,pjCambios} from './jugador.js';
import {CP,cpName} from './campana-datos.js';
import {CLSC,CLSN,PJ,PJC,pjCargado,pjLoad} from './personajes-motor.js';
import {sesAhora,sesCarga,sesDur,sesHoy,sesUsa} from '../servicios/sesiones-y-reloj.js';
import {campDistintivos,campNoCrea,campVacia,campVisibles,mcCompartidos} from '../servicios/campanas-cuentas-y-sincronizacion.js';
import {crNovedades} from './cronica.js';
import {tiradaLee} from '../servicios/historial-tiradas.js';
import {PREFS} from '../servicios/descansos-bloqueo-y-aspecto.js';
let grEstUlt=null;
let catSec='camp',catPorId={},catVis={};const catSel={};
let catQ='',catOrden='uso',catVista='indice',catDado=null,catL=[];   // tanda 2: la búsqueda, el orden del índice, la vista del móvil (índice o libro), la última tirada de los dados y los libros del último pintado
function grEstanteria(){
  const g=$('#gr-estanteria');if(!g)return;
  const html=grEstanteriaHTML();
  if(html!==grEstUlt){   // sin cambios no se repinta (ni se pierde el foco); si cambia, el foco vuelve al mismo control
    const f=document.activeElement,clave=f&&g.contains(f)?catClaveFoco(f):null;
    g.removeAttribute('class');g.innerHTML=html;grEstUlt=html;
    if(clave){const n=g.querySelector(clave);if(n)try{n.focus({preventScroll:true});if(n.id==='cat-q')n.setSelectionRange(n.value.length,n.value.length);}catch{}}
  }
  g.hidden=false;
  catMide();catAjusta();catDadosMide();
  try{grBarra();}catch(e){console.warn('grBarra',e);}
}
function catClaveFoco(el){
  const c=el.closest('.cat-cinta[data-cat-sec]');if(c)return '.cat-cinta[data-cat-sec="'+CSS.escape(c.dataset.catSec)+'"]';
  const r=el.closest('.cat-renglon[data-cat-id]');if(r)return '.cat-renglon[data-cat-id="'+CSS.escape(r.dataset.catId)+'"]';
  const s=el.closest('.cat-renglon[data-cat-ir]');if(s)return '.cat-renglon[data-cat-ir="'+CSS.escape(s.dataset.catIr)+'"]';
  if(el.closest('.cat-abrir'))return '#cat-der .cat-abrir';
  if(el.id==='cat-q')return '#cat-q';
  const o=el.closest('[data-cat-orden]');if(o)return '[data-cat-orden="'+CSS.escape(o.dataset.catOrden)+'"]';
  if(el.closest('.cat-volver'))return '.cat-volver button';
  const d=el.closest('[data-cat-tirar]');if(d)return '[data-cat-tirar="'+CSS.escape(d.dataset.catTirar)+'"]';
  return null;
}
/* (El libro del combate, main.wrap con su cubierta cobalto y latón, también cuenta como libro a la vista para los efectos de libro; lleva sus
   propias medidas en css/libro-combate.css y no usa las --libro-*.)
   Una sola cubierta para los cuatro libros (portada, campaña, compendio y hoja del personaje): desde 900 px, la del catálogo para todos y en
   el mismo sitio. Ancho: lo que deja la página menos el margen izquierdo y el hueco de las cintas a la derecha (28 y 172 px; 14 y 136 de 900 a
   1199), hasta 1500 px y centrada. Alto: lo que queda entre la barra y el pie legal (con la línea de la app de la portada, si cabe), sin bajar de
   440 px. Arriba se reserva la barra con su fila más alta (con las subsecciones de Campaña o del Compendio, que en algunos anchos bajan a otra
   fila), así la cubierta no se mueve al cambiar de libro. Escribe en <html> las --libro-* (ver el CSS) y, para el libro abierto, los márgenes
   (--libro-ml, --libro-mt) que lo llevan a su sitio desde donde lo deja su vista; si algo de la vista (un aviso) lo empujara, el libro baja y
   encoge en vez de montarse. La app de escritorio descuenta su barra de título (el body la deja como relleno arriba) */
const LIBRO_MIN=440,LIBRO_MAX=1500,LIBRO_HUECO=16,LIBRO_PIE=18,LIBRO_APP=44,LIBRO_BLOQUES=['campana','compendio'];
function libroActual(){
  if(document.documentElement.classList.contains('ficha-max'))return null;   // a pantalla completa la hoja tiene sus medidas
  for(const s of ['#view-inicio:not([hidden]) #gr-estanteria .cat-libro','.vpage:not([hidden]) .gc-libro','.vpage:not([hidden]) .gk-libro','#view-diario:not([hidden]) .gd-libro:not([hidden])','#view-cronica:not([hidden]) .cr-vista','#view-personajes:not([hidden]) #pj-body>.pjsheet','#view-personajes:not([hidden]) #pj-body>.pl-libro','html[data-base="cuero"][data-page="combate"] main.wrap:not([hidden])']){
    const e=document.querySelector(s);if(e&&e.getClientRects().length)return e;}
  return null;
}
// dónde acaba en la página lo de arriba (la barra y las franjas de sesión y de vista), con la fila de subsecciones más alta de la barra
function libroCabecera(){
  const piezas=[...document.querySelectorAll('body>header.bar,body>.pagenav,#sesbar,#relbar,#vistabar')];
  const alto=()=>{let h=0;for(const e of piezas){const cs=getComputedStyle(e);if(cs.display==='none'||cs.position==='fixed'||cs.position==='absolute')continue;h+=e.offsetHeight+(parseFloat(cs.marginTop)||0)+(parseFloat(cs.marginBottom)||0);}return h;};
  let h=alto();
  const subs=[...document.querySelectorAll('.pagenav a.sub')],antes=subs.map(a=>a.classList.contains('sv'));
  if(subs.length){for(const b of LIBRO_BLOQUES){subs.forEach(a=>a.classList.toggle('sv',a.dataset.blk===b));h=Math.max(h,alto());}subs.forEach((a,i)=>a.classList.toggle('sv',antes[i]));}
  const bs=getComputedStyle(document.body);
  return document.body.getBoundingClientRect().top+scrollY+(parseFloat(bs.paddingTop)||0)+(parseFloat(bs.borderTopWidth)||0)+h;
}
function libroMide(){
  const R=document.documentElement,B=document.body;if(!B||innerWidth<900)return;
  const bs=getComputedStyle(B),pl=parseFloat(bs.paddingLeft)||0,br=B.getBoundingClientRect();
  const bl=parseFloat(bs.borderLeftWidth)||0,x0=br.left+scrollX+pl+bl,W=br.width-pl-bl-(parseFloat(bs.paddingRight)||0)-(parseFloat(bs.borderRightWidth)||0);
  const grande=innerWidth>=1200,ri=grande?28:14,rd=grande?172:136;
  const w=Math.max(0,Math.min(LIBRO_MAX,W-ri-rd)),x=Math.round(x0+ri+Math.max(0,(W-ri-rd-w)/2));
  let top=Math.round(libroCabecera()+LIBRO_HUECO);
  let pie=(parseFloat(bs.paddingBottom)||0)+(parseFloat(bs.borderBottomWidth)||0)+(parseFloat(bs.marginBottom)||0);
  {const lg=$('#legal');if(lg){const cs=getComputedStyle(lg);if(cs.display!=='none')pie+=lg.offsetHeight+(parseFloat(cs.marginTop)||0)+(parseFloat(cs.marginBottom)||0);}}
  // la línea de la app de escritorio (#hs-app, bajo la portada): su fila (LIBRO_APP) se reserva en todos los libros si la cubierta no baja de su
  // mínimo; en la portada solo se ve si cabe en esa fila (en ventanas estrechas se parte en dos y se quita)
  let app=0;
  {const a=$('#hs-app');if(a&&!a.hidden){app=innerHeight-top-pie-LIBRO_PIE-LIBRO_APP>=LIBRO_MIN?LIBRO_APP:0;
    let ve=!!app;if(ve&&a.closest('.vpage:not([hidden])')){a.classList.remove('cat-sin-sitio');ve=a.offsetHeight<=LIBRO_APP+1;}
    if(a.classList.contains('cat-sin-sitio')===ve)a.classList.toggle('cat-sin-sitio',!ve);}}
  let alto=Math.max(LIBRO_MIN,Math.round(innerHeight-top-pie-LIBRO_PIE-app)),ml=x-x0,mt=LIBRO_HUECO;
  const L=libroActual();
  if(L){const cs=getComputedStyle(L),r=L.getBoundingClientRect(),sl=r.left+scrollX-(parseFloat(cs.marginLeft)||0),st=r.top+scrollY-(parseFloat(cs.marginTop)||0);
    ml=x-sl;mt=top-st;if(mt<0){alto=Math.max(LIBRO_MIN,alto+Math.round(mt));top-=Math.round(mt);mt=0;}}
  const v={'--libro-ancho':Math.round(w)+'px','--libro-alto':alto+'px','--libro-x':x+'px','--libro-top':top+'px','--libro-ml':+ml.toFixed(2)+'px','--libro-mt':+mt.toFixed(2)+'px','--libro-reserva':rd+'px','--libro-app':app+'px'};
  for(const k in v)if(R.style.getPropertyValue(k)!==v[k])R.style.setProperty(k,v[k]);
}
addEventListener('resize',()=>{try{libroMide();}catch(e){console.warn('libroMide',e);}});
/* el libro ocupa el alto que queda entre la barra (con los avisos) y el pie legal: --cat-arriba es dónde empieza (en la portada la barra
   no es fija) y --cat-abajo, lo que queda debajo de él; así la página no se desplaza. Desde 900 px manda la cubierta común (libroMide) */
function catMide(){
  if(innerWidth>=900){libroMide();return;}
  const g=$('#gr-estanteria');if(!g||g.hidden||!g.offsetParent)return;
  // lo de debajo se mide por el contenido (los hijos del body en el flujo), no por scrollHeight: este nunca baja del alto de la ventana y no dejaría crecer el libro
  const r=g.getBoundingClientRect();let fin=r.bottom;
  for(const el of document.body.children){const cs=getComputedStyle(el);if(cs.display==='none'||cs.position==='fixed'||cs.position==='absolute')continue;fin=Math.max(fin,el.getBoundingClientRect().bottom+(parseFloat(cs.marginBottom)||0));}
  {const bs=getComputedStyle(document.body);fin+=(parseFloat(bs.paddingBottom)||0)+(parseFloat(bs.borderBottomWidth)||0)+(parseFloat(bs.marginBottom)||0);}
  const t=Math.max(0,Math.round(r.top+scrollY))+'px',b=Math.max(0,Math.round(fin-r.bottom))+'px';
  if(g.style.getPropertyValue('--cat-arriba')!==t)g.style.setProperty('--cat-arriba',t);
  if(g.style.getPropertyValue('--cat-abajo')!==b)g.style.setProperty('--cat-abajo',b);
  // la línea de la app de escritorio (#hs-app, bajo el libro) solo se queda si el libro conserva su alto mínimo (440 px) con ella debajo
  const app=$('#hs-app');if(!app||app.hidden)return;
  const fuera=app.classList.contains('cat-sin-sitio'),h=fuera?catAppH:app.offsetHeight;if(!fuera)catAppH=h;
  const cabe=innerHeight-(r.top+scrollY)-(parseFloat(b)-(fuera?0:h))-h>=440;
  if(cabe===fuera){app.classList.toggle('cat-sin-sitio',!cabe);catMide();}
}
let catAppH=0;
/* el título de la portada nunca se parte a media palabra ni se sale: se reduce hasta caber entero */
function catAjusta(){
  const p=document.querySelector('#cat-der .cat-portada');if(!p)return;
  const h=p.querySelector('.cat-ptit'),cara=p.querySelector('.cat-cara');if(!h||!cara)return;
  h.style.fontSize='';let v=parseFloat(p.style.getPropertyValue('--cat-fs'))||12;
  while(v>5&&(h.scrollWidth>h.clientWidth+1||cara.scrollHeight>cara.clientHeight+1)){v-=.4;h.style.fontSize=v+'cqi';}
}
// en el fotograma siguiente: medir cambia el tamaño de la cubierta (y de #gr-estanteria, observada); dentro de la entrega daría «ResizeObserver loop»
if(window.ResizeObserver){let roF=0;const ro=new ResizeObserver(()=>{cancelAnimationFrame(roF);roF=requestAnimationFrame(()=>{catMide();catAjusta();catDadosMide();});});for(const s of ['.bar','#view-inicio','#gr-estanteria','#legal','#sesbar','#relbar','#vistabar']){const x=$(s);if(x)ro.observe(x);}}
// al entrar o salir de pantalla completa, el renglón «Pantalla completa» de la portada dice el estado nuevo
for(const ev of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,()=>{const v=$('#view-inicio');if(v&&!v.hidden)try{grEstanteria();}catch(e){console.warn('grEstanteria',e);}});
const CAT_SECC=[{id:'camp',nombre:'Campañas',tela:'#2f5a3a',ico:'torre'},{id:'pj',nombre:'Personajes',tela:'#8e2a2a',ico:'casco'},
  {id:'comp',nombre:'Compendio',tela:'#1d4a75',ico:'libro'},{id:'mesa',nombre:'Mesa del máster',nombreJ:'Mi mesa',corto:'Mesa',tela:'#7a4f0c',ico:'pantalla'}];
const CAT_GRUPOS=[['ref','Reglas y referencia'],['cc','Criaturas y conjuros'],['obj','Objetos y equipo'],['per','Personaje'],['mio','Mis cosas']];
const CAT_ROMANOS=['I','II','III','IV','V'];
// los emblemas: los del sprite de la app cuando lo hay (CAT_IC) y, si no, el trazo del prototipo en un SVG pequeño
const CAT_IC={garra:'claw',estrella:'star',escudo:'shield',rayo:'bolt',mapa:'map',chispa:'sparkle',pluma:'feather',dado:'d20',lista:'list',engranaje:'gear',pergamino:'scroll',lupa:'search'};
const CAT_EM={torre:'M5 21V9h2V6h2v3h2V6h2v3h2V6h2v3h2v12zM10 21v-4a2 2 0 0 1 4 0v4',casco:'M5 13a7 7 0 0 1 14 0v7h-4v-5H9v5H5zM12 6V3M8.5 12.5h7',
  libro:'M4 5c3-1.5 5.5-1.5 8 .5 2.5-2 5-2 8-.5v14c-3-1.5-5.5-1.5-8 .5-2.5-2-5-2-8-.5zM12 5.5v14',pantalla:'M2 6l6 2v11l-6-2zM8 8h8v11H8zM16 8l6-2v11l-6 2z',
  ventana:'M4.5 4h15A1.5 1.5 0 0 1 21 5.5v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 15.5v-10A1.5 1.5 0 0 1 4.5 4zM8 21h8M12 17v4M7 9l3 3 3-2 4 3',
  modulos:'M4 7l8-4 8 4-8 4zM4 12l8 4 8-4M4 17l8 4 8-4',sello:'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M8.5 12.2l2.5 2.5 4.6-5.2',cofre:'M3 11h18v9H3zM3 11a9 6 0 0 1 18 0M3 14.5h18M12 13v3',
  cambio:'M4 8h15l-4-4M20 16H5l4 4',mas:'M12 5v14M5 12h14',balanza:'M12 3v18M7.5 21h9M4 7h16M6 7l-3 7a3 3 0 0 0 6 0zM18 7l-3 7a3 3 0 0 0 6 0z',
  gema:'M6.5 4h11L21 9l-9 11L3 9zM3 9h18M9 4l3 5 3-5M12 9v11M7.5 9L12 20M16.5 9L12 20',laurel:'M7 9a5 5 0 1 0 10 0a5 5 0 1 0-10 0M9 13.5L7.5 21l4.5-2.5 4.5 2.5-1.5-7.5',
  ramas:'M12 21V11M12 11L6.5 5.5M12 11l5.5-5.5M12 15.5l-4-3M12 15.5l4-3M4.4 5a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M16.4 5a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0',
  hoja:'M5 19C5 10 10 5 20 4c0 10-5 15-14 15zM5 19l9-9',espadas:'M4 4l12 12M20 4L8 16M13.5 18.5l5-5M5.5 13.5l5 5M3 21l3-3M21 21l-3-3',cruz:'M5 5l10 10M19 5L9 15M14 17l3-3M7 14l3 3',
  reloj:'M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9',pantcomp:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'};
function catEm(k){if(CAT_IC[k])return ic(CAT_IC[k]);if(String(k).startsWith('cls-'))return ic(k);const d=CAT_EM[k];return d?`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`:'';}
// cada familia del compendio, con la piel y el metal de sus libros ([piel, metal, metal brillante], los del prototipo), su capítulo y su texto
const CAT_COMP={
  reglas:{g:'ref',c:['#35465a','#9aa8b8','#e4ebf3'],tx:'rejilla',em:'balanza',sub:'Glosario de reglas',u:'entradas',desc:'Estados, acciones, descansos, visión, ocultarse… cada entrada con sus referencias.'},
  referencia:{g:'ref',c:['#2f3e52','#9aa8b8','#e4ebf3'],tx:'rejilla',em:'rayo',sub:'Para la mesa',d:'chuleta',dl:'hojas de consulta',desc:'Lo que se consulta en mitad de la partida: acciones, turno y reacciones, estados, combate, movimiento y magia.'},
  criaturas:{g:'cc',c:['#3a2819','#8c6a3a','#d8bd86'],tx:'zarpazos',em:'garra',sub:'Bestiario',u:'criaturas',desc:'El bestiario, con valor de desafío, tipo y estadísticas de cada criatura; desde aquí van al combate.'},
  conjuros:{g:'cc',c:['#262a5c','#aab1c9','#eef0fb'],tx:'puntos',em:'estrella',sub:'Libro de conjuros',u:'conjuros',desc:'Los conjuros, con filtros por clase, nivel, escuela y componentes.'},
  objetos:{g:'obj',c:['#5c1d22','#c6a04a','#f6e3a4'],em:'gema',sub:'Tesoros y reliquias',u:'objetos',desc:'De la poción de curación a los artefactos: rareza, sintonización, peso y valor de cada objeto.'},
  armas:{g:'obj',c:['#4a1c1c','#9aa7b6','#e4ebf3'],em:'espadas',sub:'Armería',u:'armas',desc:'Armas sencillas y marciales con su daño, sus propiedades y su maestría.'},
  clases:{g:'per',c:['#2f4a3a','#c6a04a','#f6e3a4'],em:'escudo',sub:'Las clases',u:'clases',desc:'Cada clase con su tabla por nivel, sus rasgos y sus recursos.'},
  subclases:{g:'per',c:['#3a4a26','#a8834a','#ecd3a0'],em:'ramas',sub:'Caminos y juramentos',u:'subclases',desc:'Las subclases de cada clase, con sus rasgos por nivel y sus listas de conjuros.'},
  especies:{g:'per',c:['#24394a','#9aa8b8','#e4ebf3'],em:'hoja',sub:'Pueblos del mundo',u:'especies',desc:'Las especies jugables, con sus rasgos, su tamaño y su velocidad.'},
  trasfondos:{g:'per',c:['#574818','#d2b46a','#f8e7b4'],em:'mapa',sub:'Orígenes',u:'trasfondos',desc:'De dónde viene tu personaje: puntuaciones, dote de origen, competencias y equipo inicial.'},
  dotes:{g:'per',c:['#4a2f4f','#b69a62','#f1deae'],em:'laurel',sub:'Talentos',u:'dotes',desc:'Dotes de origen, generales, de estilo de combate y dones épicos, con sus requisitos.'},
  rasgos:{g:'per',c:['#5a3424','#c98a5a','#f6d6b8'],em:'chispa',sub:'Por clase y nivel',u:'rasgos',desc:'Cada rasgo de cada clase y subclase, explicado.'},
  homebrew:{g:'mio',c:['#dcc9a0','#7a5a2a','#2a1f14'],em:'pluma',sub:'De tu puño y letra',d:'de la casa',dl:'tus reglas de la casa',desc:'Tus reglas de la casa, escritas a tu manera.'},
  tablas:{g:'mio',c:['#3b4f6b','#9aa8b8','#e4ebf3'],tx:'rejilla',em:'dado',sub:'Para improvisar',u:'tablas',desc:'Nombres, tabernas, rumores, botines y encuentros: tira y sigue jugando.'}};
const CAT_ORDEN=['reglas','referencia','criaturas','conjuros','objetos','armas','clases','subclases','especies','trasfondos','dotes','rasgos','homebrew','tablas'];
const CAT_CAMP=[['#2b5240','#c9a54e','#f3dfa0'],['#35503a','#b69a62','#f1deae'],['#1f4a44','#c6a04a','#f6e3a4']];
const catLum=h=>{const c=[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255).map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2];};
const catMezcla=(a,b,p)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*p+parseInt(b.substr(i,2),16)*(1-p)).toString(16).padStart(2,'0')).join('');
// el metal de cada personaje según su oficio: acero los de armas, bronce el druida, amatista brujo y hechicero, oro el resto
function catMetal(k){return ['guerrero','paladin','barbaro','picaro','monje','explorador'].includes(k)?['#8f9cab','#dfe7ef']:k==='druida'?['#a8834a','#ecd3a0']:k==='brujo'||k==='hechicero'?['#b08ac0','#f0dcf6']:['#c6a04a','#f6e3a4'];}
/* todos los libros de las cuatro cintas, con los datos reales (permisos como en las tarjetas). el: el renglón (href o data-act + atributos);
   abrir: el texto del botón principal de la página derecha (mismo destino que el renglón); acc: botones secundarios; n: recuento real */
function catLibros(){
  const jug=esJug(),C=Store.campaigns,act=C.active(),ve=h=>!(jug&&JUG_NO.includes(h)),L=[];
  const sinPj=jug&&jugSinPj();   // B6: el jugador sin personaje unido a la campaña activa: de ella solo el nombre y «Unir personaje»
  // Campañas: la activa abre la campaña; las demás cambian a ella (data-act="campgo", que recarga y entra en ella)
  const lista=campVisibles(),camps=[lista.find(c=>c.id===act),...lista.filter(c=>c.id!==act)].filter(Boolean);
  let nSes=0;if(!sinPj)try{sesCarga();nSes=CP.filter(i=>i.tipo==='sesion').length;}catch{}
  camps.forEach((c,i)=>{const nom=c.nombre||'Sin nombre',col=CAT_CAMP[i%CAT_CAMP.length];
    /* distintivos «One-shot» y «Terminado» (cerrada): en el dato del renglón, el subtítulo de la portada, la línea de arriba de la ficha y la etiqueta */
    const one=C.tipo(c.id)==='oneshot',ds=campDistintivos(c.id),dsl=ds.map(x=>x.toLowerCase()),libro=one?'One-shot':'Libro de campaña',quien=one?'One-shot':'Campaña';
    const fin=C.cerrada(c.id)?' '+(one?'Ha terminado: los jugadores solo pueden leerlo.':'Está cerrada: los jugadores solo pueden leerla.'):'';
    /* B6: sin personaje suyo unido, la activa lleva al aviso de #campana (data-act="jugunir") y no hay Crónica, Grupo, diario ni acciones de sesión */
    if(c.id===act&&sinPj)L.push({id:'camp:'+c.id,s:'camp',t:nom,d:'sin personaje',dl:'une uno de tus personajes para entrar',cls:'cat-chip',c:col,em:'torre',sub:[libro,...(C.cerrada(c.id)?[ds[ds.length-1]]:[])].join(' · '),rot:[quien,'activa',...(C.cerrada(c.id)?[dsl[dsl.length-1]]:[])].join(' · '),
      desc:'Para entrar en '+jugCampNombre()+' une uno de tus personajes.',n:'',el:{act:'jugunir',attrs:' data-grlomo="campana"'},abrir:'Unir personaje',acc:[{t:'Crear un personaje nuevo',act:'pjnew'}]});
    else if(c.id===act){const acc=[];
      try{if(!jug&&combateEnCurso().n&&ve('combate'))acc.push({t:'Seguir el combate',href:'#combate'});
        else if(sesUsa()){const a=Notas.activa(CP);if(a)acc.push({t:'Abrir la sesión',href:Notas.href(a)});else if(sesHoy())acc.push({t:'Iniciar la de hoy',act:'seshoy'});}
        // con una sesión en curso, el máster tiene aquí lo que daba la franja #sesbar (que ya no se pinta en la portada): los mismos data-act
        if(!jug&&sesUsa()&&Notas.activa(CP))acc.push({t:'Descanso corto',act:'relcorto',attrs:' title="Suma 1 hora y enseña qué hace y qué recupera cada personaje"'},
          {t:'Descanso largo',act:'rellargo',attrs:' title="Suma 8 horas y enseña qué hace y qué recupera cada personaje"'},{t:'Finalizar sesión',act:'sesend'});}catch{}
      if(jug)acc.push({t:'Ver el diario',href:'#campana/diario'});   // el jugador: Campaña › Jugar › Diario
      L.push({id:'camp:'+c.id,s:'camp',t:nom,d:['activa',...ds].join(' · '),dl:['la campaña activa',...dsl].join(', '),cls:'cat-chip',c:col,em:'torre',sub:[libro,...(C.cerrada(c.id)?[ds[ds.length-1]]:[])].join(' · '),rot:[quien,'activa',...(C.cerrada(c.id)?[dsl[dsl.length-1]]:[])].join(' · '),
        desc:'El libro de la campaña: sesiones, lugares, personajes no jugadores y notas, con su calendario.'+fin,n:nSes?nSes+(nSes===1?' sesión':' sesiones'):'',
        el:{href:'#campana',attrs:' data-grlomo="campana"'},abrir:'Abrir',acc});
      // La Crónica (tanda 4): el libro del jugador de la campaña activa; el máster la abre como vista previa. Tanda 5: al jugador, la chapita
      // «N nuevos» si hay capítulos sin leer desde su marcapáginas o, si no, la próxima sesión; sin novedades, «leer» (nunca nombres ni texto)
      let nov={nuevos:0,prox:''};if(jug)try{nov=crNovedades();}catch{}
      const crN=nov.nuevos?nov.nuevos+(nov.nuevos===1?' nuevo':' nuevos'):'',crP=!crN&&nov.prox?(/^(hoy|en curso)$/.test(nov.prox)?'sesión '+nov.prox:'próxima: '+nov.prox):'';
      L.push({id:'cronica',s:'camp',t:'La Crónica',d:crN||crP||(jug?'leer':'vista previa'),cls:crN?'cat-chapita':'',n:crN?(nov.nuevos===1?'1 capítulo sin leer':nov.nuevos+' capítulos sin leer'):'',
        dl:jug?'lo que ha vivido el grupo, sesión a sesión'+(crN?'; '+(nov.nuevos===1?'1 capítulo sin leer':nov.nuevos+' capítulos sin leer'):crP?'; '+crP:''):'la vista previa de lo que leen tus jugadores',c:['#2f2d33','#c3c8cf','#f3f5f8'],em:'reloj',sub:'De '+nom,rot:'Campaña · crónica',
        desc:jug?'Lo que el grupo ha vivido, contado por el máster sesión a sesión: capítulos, línea del tiempo, eventos, PNJ, misiones y próximas sesiones. Se abre donde lo dejaste.':'Lo que leen tus jugadores: solo lo publicado de cada sesión jugada, sus eventos, PNJ y misiones públicas.',
        el:{href:'#cronica',attrs:' data-grlomo="cronica"'},abrir:jug?'Leer':'Ver la vista previa',acc:[{t:'Índice',href:'#cronica/indice'},{t:'Próximas sesiones',href:'#cronica/proximas'}]});}
    else L.push({id:'camp:'+c.id,s:'camp',t:nom,d:ds.join(' · ')||'cambiar',dl:[...dsl,'cambiar a esta campaña (se recarga la página)'].join(', '),c:col,em:'torre',sub:[libro,...(C.cerrada(c.id)?[ds[ds.length-1]]:[])].join(' · '),rot:[quien,...(C.cerrada(c.id)?[dsl[dsl.length-1]]:[])].join(' · '),
      desc:'Al abrirla pasa a ser la campaña activa (la página se recarga): la cabecera, la nota de hoy y el combate la siguen.'+fin,
      el:{act:'campgo',attrs:` data-grlomo="campana" data-id="${esc(c.id)}"`},abrir:'Abrir',
      acc:[{t:'Cambiar a esta campaña',act:'campgo',attrs:` data-id="${esc(c.id)}" data-cat-solo=""`}]});});   // «Abrir» entra en ella; «Cambiar», solo la activa (vuelve a la portada)
  // el Grupo de la campaña activa (el botón «Grupo» de la cabecera, #jugadores): solo el máster y con alguna campaña
  if(!jug&&camps.length)L.push({id:'grupo',s:'camp',hueco:true,t:'Grupo',d:'jugadores',dl:'los personajes jugadores de la campaña activa',em:'escudo',sub:'Grupo de la campaña',rot:'Campaña',
    desc:'Los personajes jugadores de la campaña activa, repartidos en sus grupos, con sus fichas a mano.',el:{href:'#jugadores'},abrir:'Abrir el grupo'});
  // «Crear campaña» quien puede crearlas; «Cambiar de campaña» si hay otra o si no puede crearlas (el jugador: unirse con un código)
  const crea=!jug&&!campNoCrea();
  if(crea)L.push({id:'camp-crear',s:'camp',hueco:true,t:'Crear campaña',d:'nueva',dl:lista.length?'crear otra campaña o gestionar las campañas':'crear tu primera campaña',em:'mas',sub:'Libro en blanco',rot:'Acción',
    desc:'Empieza un libro de campaña nuevo en el gestor de campañas.',el:{act:'campopen',attrs:' data-grlomo="campana" data-grcamp="crear"'},abrir:'Crear campaña'});
  if(!crea||lista.some(c=>c.id!==act))L.push({id:'camp-cambiar',s:'camp',hueco:true,t:'Cambiar de campaña',d:'elegir',dl:'cambiar de campaña, crear otra o gestionar las campañas',em:'cambio',sub:'Campaña activa',rot:'Acción',
    desc:jug||!crea?'Elige qué campaña es la activa o únete a otra con el código que te dé tu máster.':'Elige qué campaña es la activa: la cabecera, la nota de hoy y el combate siguen a la que elijas.',
    el:{act:'campopen',attrs:' data-grlomo="campana" data-grcamp="cambiar"'},abrir:'Elegir campaña'});
  // Personajes: los de la persona y los de la campaña, con el color y el emblema de su clase
  if(!pjCargado)try{pjLoad();}catch{}
  const fs=sinPj?PJ.slice():PJ.concat(PJC);   // B6: sin personaje suyo unido, las fichas de la campaña activa (de otros jugadores) no salen
  for(const f of fs){const k=(f.niveles&&f.niveles[0]&&f.niveles[0].c)||'',nv=(f.niveles||[]).length,cl=CLSN[k]||'',nom=f.nombre||'Sin nombre',met=catMetal(k);
    let pg=0;try{pg=Ficha.hpMax(f);}catch{}
    L.push({id:'pj:'+f.id,s:'pj',t:nom,d:[nv?'Nv '+nv:'',cl].filter(Boolean).join(' · '),dl:cl?cl+' de nivel '+nv:'personaje',c:[catMezcla(CLSC[k]||'#c9a14a','#2a1d14',.38),met[0],met[1]],
      em:CLSC[k]?'cls-'+k:'casco',sub:cl?cl+' · nivel '+nv:'Personaje',rot:'Personaje',desc:'Su hoja: características, combate, conjuros, inventario y diario.',n:pg?pg+' PG máximos':'',
      el:{href:'#personajes/'+f.id,attrs:' data-grlomo="pj"'+(CLSC[k]?` data-clase="${esc(k)}"`:'')},abrir:'Abrir'});}
  if(fs.length)L.push({id:'pj-todos',s:'pj',hueco:true,t:'Todos los personajes',d:String(fs.length),dl:fs.length+(fs.length===1?' personaje':' personajes'),em:'lista',sub:'Estantería completa',rot:'Acción',
    desc:'La lista completa: tus personajes y los de la campaña.',n:fs.length+(fs.length===1?' personaje':' personajes'),el:{href:'#personajes',attrs:' data-grlomo="pj"'},abrir:'Ver todos'});
  L.push({id:'pj-crear',s:'pj',hueco:true,t:'Crear un personaje',d:'nuevo',dl:'una hoja en blanco',em:'mas',sub:'Hoja en blanco',rot:'Acción',
    desc:'Paso a paso, con el constructor rápido o a partir de un prefabricado. Al terminar tendrá su propio libro aquí.',el:{act:'pjnew',attrs:' data-grlomo="pj"'},abrir:'Crear un personaje'});
  // Compendio: un libro por apartado de ctabs() (el jugador no tiene Criaturas ni Tablas), más Referencia y Homebrew, por capítulos
  const n={criaturas:allBest().length,conjuros:SPELL_LIST.length};for(const[k] of CM_TABS)n[k]=compList(k).length;try{n.armas=invArmas().length;}catch{}try{n.tablas=grDadosTablas().length;}catch{}
  const libs=ctabs().map(([k,l])=>({k,l,href:'#compendio/'+k})).concat([{k:'referencia',l:'Referencia rápida',href:'#referencia'},{k:'homebrew',l:'Homebrew',href:'#homebrew'}]);
  const pos=k=>{const i=CAT_ORDEN.indexOf(k);return i<0?99:i;};
  libs.sort((a,b)=>pos(a.k)-pos(b.k));
  for(const{k,l,href} of libs){const m=CAT_COMP[k]||{g:'ref',c:['#35465a','#9aa8b8','#e4ebf3'],em:'libro',sub:'Compendio',desc:'Un libro del compendio.'},num=typeof n[k]==='number'?n[k]:null;
    const cuenta=num!=null?num+' '+(m.u||'entradas'):'';
    L.push({id:'comp:'+k,s:'comp',g:m.g,t:l,d:num!=null?String(num):(m.d||''),dl:cuenta||m.dl||'',num,c:m.c,tx:m.tx,em:m.em,sub:m.sub,rot:'Compendio · '+((CAT_GRUPOS.find(x=>x[0]===m.g)||[])[1]||''),
      desc:m.desc,n:cuenta,el:{href,attrs:` data-grlomo="comp" data-grlib="${esc(k)}"`},abrir:'Abrir'});}
  // el buscador con filtros (el «Buscar» de la cabecera, data-act="openbest"), al final del capítulo I
  {const que=jug?'conjuros, objetos, dotes, clases, especies y trasfondos':'criaturas, conjuros, objetos, dotes, clases, especies y trasfondos';
    L.push({id:'buscar',s:'comp',g:'ref',hueco:true,t:'Buscar en el compendio',d:'con filtros',dl:que,em:'lupa',sub:'Buscador con filtros',rot:'Acción',
      desc:'Busca '+que+' con filtros, sin salir de donde estás.',el:{act:'openbest'},abrir:'Buscar'});}
  // Mesa: objetos, no libros (el jugador, «Mi mesa»: preferencias, cuenta y novedades)
  const rot=jug?'Sobre tu mesa':'Sobre la mesa del máster';
  // el combate (id «pantalla», data-grobj y clase cat-pantalla de B2: entra sin animación) y la pantalla del máster, que es la ventana de mesa
  const cb=combateEnCurso();   // en cualquier mapa táctico; con dos o más, «N combates en curso»
  if(ve('combate'))L.push({id:'pantalla',s:'mesa',obj:'combate',em:'espadas',t:'Mapa táctico',d:cb.n>1?cb.n+' combates':cb.n?'ronda '+cb.ronda:'iniciativa y turnos',dl:cb.n?combateEnCursoTxt():'iniciativa y turnos',rot,
    desc:'Iniciativa, puntos de golpe, estados y turnos de todos, a la vista solo de ti.',n:cb.n?combateEnCursoTxt(' · '):'',
    el:{href:'#combate',attrs:' data-grobj="pantalla"'},abrir:cb.n?'Seguir el combate':'Abrir el mapa táctico',pantalla:true});
  if(ve('mesa'))L.push({id:'ventana',s:'mesa',obj:'pantalla',em:'pantalla',t:'Pantalla del máster',d:'ventana de mesa',dl:'ventana de mesa para la tele o el proyector',rot,
    desc:'La ventana de mesa: lo que ven los jugadores en la tele o el proyector, en otra ventana.',el:{href:'#mesa',attrs:' data-grobj="ventana"'},abrir:'Abrir la pantalla'});
  if(ve('tablas'))L.push({id:'dados',s:'mesa',obj:'dados',em:'dado',t:'Dados rápidos',d:'d2 a d100',dl:'cualquier dado de d2 a d100 o una tabla al azar',rot,dados:true,
    desc:'Una tirada sin abrir nada: de 1 a 20 dados de 2 a 100 caras, con modificador, o una tabla al azar.',el:null});
  // el historial de tiradas (el botón del d20 de la cabecera, data-act="histopen"): también el jugador
  {let k=0;try{k=tiradaLee().length;}catch{}const kt=k+(k===1?' tirada guardada':' tiradas guardadas');
    L.push({id:'historial',s:'mesa',obj:'perg',em:'dado',t:'Historial de tiradas',d:k?String(k):'sin tiradas',dl:k?kt:'aún no hay tiradas',rot,n:k?kt:'',
      desc:'Las tiradas hechas en este dispositivo en la campaña activa: quién tiró, qué y cuánto sacó, con filtros.',el:{act:'histopen',attrs:' data-grobj="historial"'},abrir:'Ver el historial'});}
  if(ve('cambios-jugadores')&&!jug){let c={pend:0,nuevos:0};try{c=pjCambios();}catch{}   // lo que antes era la franja de la portada; la chapita solo con propuestas
    const r=[c.pend+' por aprobar',c.nuevos?c.nuevos+(c.nuevos===1?' nuevo':' nuevos'):''].filter(Boolean).join(' · ');
    L.push({id:'cambios',s:'mesa',obj:'cartas',em:'pergamino',t:'Cambios de jugadores',d:c.pend?String(c.pend):c.nuevos?c.nuevos+(c.nuevos===1?' nuevo':' nuevos'):'nada pendiente',
      dl:c.pend?r:c.nuevos?r:'nada pendiente',cls:c.pend?'cat-chapita':'',rot,num:c.pend,n:c.pend||c.nuevos?r:'',
      desc:'Lo que los jugadores han cambiado en sus fichas: acepta o rechaza cada propuesta viendo qué valía antes y qué quedaría.',el:{href:'#cambios-jugadores',attrs:' data-grobj="cambios"'},abrir:'Revisar'});}
  if(ve('modulos')){let k=0;try{k=activeMods().length;}catch{}
    L.push({id:'modulos',s:'mesa',obj:'modulos',em:'modulos',t:'Módulos',d:k+(k===1?' activo':' activos'),dl:k+(k===1?' módulo activo':' módulos activos'),rot,
      desc:'Tus manuales y módulos: actívalos para que su contenido aparezca en el compendio.',n:k+(k===1?' activo':' activos'),el:{href:'#modulos',attrs:' data-grobj="modulos"'},abrir:'Abrir módulos'});}
  {let p=0;try{p=pendAll().length;}catch{}
    if(ve('revision')&&p)L.push({id:'revision',s:'mesa',obj:'revision',em:'sello',t:'Revisión',d:String(p),dl:p+' pendientes',cls:'cat-chapita',rot,num:p,
      desc:'Contenido importado que espera a que lo compruebes.',n:p+' pendientes',el:{href:'#revision',attrs:' data-grobj="revision"'},abrir:'Revisar ahora'});}
  // la paleta de comandos (el «Ctrl K» de la cabecera, data-act="openpal"), con el atajo que enseñe la cabecera (⌘ K en el Mac de escritorio)
  {const kb=(document.querySelector('.bar [data-act="openpal"] .pal-kbd')?.textContent||'').trim()||'Ctrl K';
    L.push({id:'paleta',s:'mesa',hueco:true,em:'rayo',t:'Paleta de comandos',d:kb,dl:(jug?'ir a una página o abrir una ficha':'ir a una página, abrir una ficha o aplicar daño')+' ('+kb+')',rot,
      desc:jug?'Escribe y salta: ir a una página o abrir una ficha sin pasar por los menús.':'Escribe y salta: ir a una página, abrir una ficha o aplicar daño sin pasar por los menús.',
      el:{act:'openpal',attrs:' aria-keyshortcuts="Control+K Meta+K"'},abrir:'Abrir la paleta'});}
  L.push({id:'prefs',s:'mesa',obj:'prefs',em:'engranaje',t:'Preferencias',d:'vista y unidades',dl:'vista, unidades, modo seguro y PIN',rot,
    desc:'Vista, unidades, modo seguro y PIN.',el:{act:'pfopen',attrs:' data-grobj="preferencias"'},abrir:'Abrir preferencias'});
  // los efectos (el interruptor «Efectos» de la cabecera, #grbar): el mismo PREFS.efectos, que cambia grEfectosPon (data-act="grefectos")
  {const on=PREFS.efectos!==false,est=on?'activados':'desactivados';
    L.push({id:'efectos',s:'mesa',obj:'prefs',em:'chispa',t:'Efectos',d:est,dl:est+': borrón de tinta, lacre y animaciones de los libros',rot,
      desc:'Los efectos del Grimorio: el borrón de tinta en un 20 natural, el lacre al terminar un descanso largo, la carta del fondo en movimiento y las animaciones al abrir y cambiar de libro.',
      el:{act:'grefectos',attrs:' data-grobj="efectos"'},abrir:on?'Desactivar los efectos':'Activar los efectos'});}
  // pantalla completa (el botón #pant-comp de la barra de secciones): solo donde js/pwa.js lo ofrece (móvil y tablet, fuera de la app instalada)
  {const pc=window.pantComp;if(pc&&pc.ve()){const on=pc.on();
    L.push({id:'pantcomp',s:'mesa',hueco:true,em:'pantcomp',t:'Pantalla completa',d:on?'activada':'como una app',dl:on?'salir de la pantalla completa':'ver la app a pantalla completa, como una aplicación',rot,
      desc:'Quita las barras del navegador para verla como una aplicación. En el iPhone explica cómo añadirla a la pantalla de inicio.',
      el:{act:'pantcomp'},abrir:on?'Salir de pantalla completa':'Pantalla completa'});}}
  L.push({id:'cuenta',s:'mesa',obj:'cofre',em:'cofre',t:'Cuenta y copias',d:'sincronización',dl:'sincronización y copias de seguridad',rot,
    desc:'Tu cuenta, la sincronización entre dispositivos y las copias de seguridad.',el:{act:'acopen',attrs:' data-grobj="cuenta"'},abrir:'Abrir la cuenta'});
  {const v=(document.querySelector('.navver')?.textContent||'').trim();
    L.push({id:'novedades',s:'mesa',obj:'perg',em:'pergamino',t:'Novedades',d:v,dl:v?'versión '+v:'lo que ha cambiado',ver:v,rot,
      desc:'Lo que ha cambiado en cada versión.',el:{href:'#cambios',attrs:' data-grobj="novedades"'},abrir:'Leer novedades'});}
  return L;
}
const catNombreSec=(s,jug)=>(jug&&s.nombreJ)||s.nombre;
// el elegido de una cinta: el guardado si sigue ahí; si no, el de por defecto (la campaña activa, Criaturas o Conjuros, la pantalla) o el primero
function catElegido(sec,L,jug){
  const ls=L.filter(l=>l.s===sec),s=catSel[sec];
  if(s&&ls.some(l=>l.id===s))return s;
  const def={camp:'camp:'+Store.campaigns.active(),comp:jug?'comp:conjuros':'comp:criaturas',mesa:'pantalla'}[sec];
  return (ls.find(l=>l.id===def)||ls[0]||{}).id||null;
}
function catAtrs(el){return !el?'type="button"':el.href?`href="${esc(el.href)}"${el.attrs||''}`:`type="button" data-act="${esc(el.act)}"${el.attrs||''}`;}
function catMini(l){
  if(l.obj)return `<span class="cat-mini cat-objeto" aria-hidden="true">${catEm(l.em)}</span>`;
  if(l.hueco)return `<span class="cat-mini cat-hueco" aria-hidden="true">${catEm(l.em)}</span>`;
  return `<span class="cat-mini${l.tx?' cat-tx-'+l.tx:''}" aria-hidden="true" style="--cat-lomo:${l.c[0]};--cat-m:${l.c[1]};--cat-mb:${l.c[2]}">${catEm(l.em)}</span>`;
}
// un renglón: título entero, guía de puntos y el dato; el renglón es el mismo enlace o botón que «Abrir» (salto: solo cambia de cinta)
function catRenglon(l,sel,salto,jug){
  const tag=!salto&&l.el&&l.el.href?'a':'button',sn=salto?catNombreSec(CAT_SECC.find(s=>s.id===l.s),jug):'';
  const at=salto?`type="button" data-cat-ir="${esc(l.id)}"`:`${catAtrs(l.el)} data-cat-id="${esc(l.id)}"`;
  const dato=salto?'en '+sn:l.d,cls=salto?'':l.cls?' '+l.cls:'';
  const et=salto?`${l.t}: ir a ${sn}`:l.dl?`${l.t}, ${l.dl}`:l.t;
  return `<li><${tag} class="cat-renglon${l.hueco?' cat-accion':''}${salto?' cat-salto':''}" ${at} aria-label="${esc(et)}"${!salto&&l.id===sel?' aria-current="true"':''}>`
    +`${catMini(l)}<span class="cat-linea"><span class="cat-tit"><span class="${l.hueco||l.obj||l.s==='comp'?'':'noi18n'}">${esc(l.t)}</span></span><span class="cat-guia" aria-hidden="true"></span>`
    +(dato?`<span class="cat-dato${cls}" aria-hidden="true">${esc(dato)}</span>`:'')+`</span></${tag}></li>`;
}
// la nota «Hoy», con la lógica de renderHome: combate en curso, sesión en curso o de hoy, y «Primeros pasos» sin campañas; sin nada, no sale
function catHoyHTML(jug){
  let p='',b='';
  try{
    let ses='';
    if(sesUsa()&&!(jug&&jugSinPj())){const a=Notas.activa(CP),h=a?null:sesHoy();   // B6: el jugador sin personaje unido no ve la sesión de la campaña
      if(a){ses=cpName(a);const ini=+a.campos.inicio?new Date(+a.campos.inicio).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'';   // lo que decía la franja #sesbar: desde cuándo y cuánto lleva
        p='Sesión en curso: <b class="noi18n">'+esc(ses)+'</b>'+(ini?'<span class="cat-hoy-t noi18n"> · desde las '+esc(ini)+' · '+esc(sesDur(Notas.minutosDe(a,sesAhora())))+'</span>':'');
        // el máster entra en la pestaña «En juego» de la sesión (lo que hacía «Sesión en juego» de la franja); el jugador, a la sesión como siempre
        b=`<a class="cat-btn cat-laton" href="${esc(Notas.href(a))}"${jug?'':` data-act="sesjuego" data-id="${esc(a.id)}"`}>${catEm('libro')}Abrir la sesión</a>`;}
      else if(h){ses=cpName(h);p='Hoy toca: <b class="noi18n">'+esc(ses)+'</b>';b=`<button type="button" class="cat-btn cat-laton" data-act="seshoy">${catEm('libro')}Iniciar la de hoy</button>`;}}
    {const cb=combateEnCurso();if(cb.n&&!jug){if(!p)p=cb.n>1?`Hay ${cb.n} combates en curso.`:'Hay un combate en curso.';b=`<a class="cat-btn cat-sello" href="#combate">${catEm('cruz')}Seguir el combate · ${cb.n>1?esc(cb.n+' combates en curso'):'ronda '+esc(String(cb.ronda))}</a>`;}}
    if(!p&&campVacia()){p='<small>Primeros pasos</small>Aún no tienes ninguna campaña: empieza por la primera.';
      b=(campNoCrea()?'':`<button type="button" class="cat-btn cat-laton" data-act="campopen">${catEm('mas')}Crear campaña</button>`);}
  }catch{}
  return p?`<div class="cat-hoy${(b.match(/class="cat-btn/g)||[]).length>1?' cat-hoy-2':''}" role="note" aria-label="Hoy"><p>${p}</p>${b}</div>`:'';
}
/* el aviso «No tienes ningún módulo…» (T4): era la franja #hs-nomods bajo la cabecera; sin cabecera en la portada va en el libro, como una
   nota más tras la de «Hoy» (misma regla que renderHome: sin módulos propios NI compartidos por el máster; el jugador, sin enlace a Módulos) */
function catNoModsHTML(jug){
  let n=1;try{n=activeMods().length+mcCompartidos().length;}catch{}
  if(n)return '';
  return jug?'<div class="cat-hoy cat-nomods" role="note" aria-label="Sin módulos"><p>Tu máster aún no ha compartido ningún módulo contigo, así que no hay conjuros ni reglas de los manuales.</p></div>'
    :`<div class="cat-hoy cat-nomods" role="note" aria-label="Sin módulos"><p>No tienes ningún módulo activado, así que no hay criaturas ni conjuros. Añade tu copia del Manual del Jugador 2024 en Módulos.</p><a class="cat-btn cat-fino" href="#modulos">${catEm('modulos')}Ir a Módulos</a></div>`;
}
function catPortada(l){
  const n=l.t.length,fs=n>38?'9.4cqi':n>26?'10.4cqi':n>16?'12cqi':n>9?'14cqi':'16cqi',nc=l.hueco||l.s==='comp'?'':' noi18n';
  if(l.hueco)return `<div class="cat-portada cat-phueco" style="--cat-fs:${fs};--cat-m:var(--cat-laton)"><div class="cat-cara"><span class="cat-emb" aria-hidden="true">${catEm(l.em)}</span><h2 class="cat-ptit">${esc(l.t)}</h2><span class="cat-filete" aria-hidden="true"></span><p class="cat-psub">${esc(l.sub)}</p></div></div>`;
  const [lomo,m,mb]=l.c,claro=catLum(lomo)>.35;
  return `<div class="cat-portada${l.tx?' cat-tx-'+l.tx:''}${claro?' cat-claro':''}" style="--cat-lomo:${lomo};--cat-m:${m};--cat-mb:${mb};--cat-tx:${claro?'#2a1f14':'#f6ecd2'};--cat-fs:${fs}">`
    +`<span class="cat-marco" aria-hidden="true"></span><div class="cat-cara"><span class="cat-emb" aria-hidden="true">${catEm(l.em)}</span><h2 class="cat-ptit${nc}">${esc(l.t)}</h2><span class="cat-filete" aria-hidden="true"></span><p class="cat-psub">${esc(l.sub)}</p></div>`
    +(l.num>0&&l.s==='comp'?`<span class="cat-placa-n" aria-hidden="true">${l.num}</span>`:'')+'</div>';
}
/* Dados en CSS 3D (el enfoque de prototipos/grimorio-vivo.html, sin librerías): cada poliedro sale de sus vértices; cada cara es un SVG
   colocado con translate3d (en em: el dado mide lo que diga su font-size) y una rotación; el resultado se pone de frente a la cámara con la
   rotación inversa de la base de su cara (e1, abajo, normal), así el número queda derecho y legible. Colores de la mesa por tipo de dado. */
export function _set_catDado(v){return catDado=v;}
export function _set_catL(v){return catL=v;}
export function _set_catOrden(v){return catOrden=v;}
export function _set_catPorId(v){return catPorId=v;}
export function _set_catQ(v){return catQ=v;}
export function _set_catSec(v){return catSec=v;}
export function _set_catVista(v){return catVista=v;}
export function _set_grEstUlt(v){return grEstUlt=v;}
export {grEstUlt,catSec,catPorId,catVis,catSel,catQ,catOrden,catVista,catDado,catL,grEstanteria,catClaveFoco,LIBRO_MIN,LIBRO_MAX,LIBRO_HUECO,LIBRO_PIE,LIBRO_APP,LIBRO_BLOQUES,libroActual,libroCabecera,libroMide,catMide,catAppH,catAjusta,CAT_SECC,CAT_GRUPOS,CAT_ROMANOS,CAT_IC,CAT_EM,catEm,CAT_COMP,CAT_ORDEN,CAT_CAMP,catLum,catMezcla,catMetal,catLibros,catNombreSec,catElegido,catAtrs,catMini,catRenglon,catHoyHTML,catNoModsHTML,catPortada};
