import './portada-catalogo.js';
import {$,esc} from '../servicios/utilidades-iniciales.js';
import {roll,toast} from './combate.js';
import {dadosBandeja,dadosBandejaOn,dadosCuenta} from '../servicios/dados-bandeja.js';
import {tiradaDeDados} from '../servicios/historial-tiradas.js';
import {MODTB} from '../servicios/modulos.js';
import {_set_tbHist,_set_tbSel,renderTables,TABLES,tbRoll} from './tablas.js';
import {_set_catSec,_set_catVista} from './portada-estanteria.js';
import {catCambiaSec,catDadosCampo,catTira} from './portada-catalogo.js';
import {curView,fichaHref} from './compendio-rutas.js';
import {esJug,JUG_NO} from './jugador.js';
import {fondoEfectos,grEfectosPon,PREFS} from '../servicios/descansos-bloqueo-y-aspecto.js';
/* La barra de arriba (estilo base, en todas las páginas): el CSS restila la .bar y la .pagenav reales como la placa de cuero del
   prototipo. Aquí se añaden la píldora «Inicio» (#inicio, marcada como página actual solo en la portada) y el interruptor de efectos;
   es el único control de los efectos (ya no hay casilla en Preferencias): guarda PREFS.efectos con grEfectosPon. El tema es oscuro y único: no hay botón de tema.
   Se llama al cambiar de vista (showView) y al pintar la portada, así que siempre existen y están al día. */
/* la barra de una fila (desde 681 px): las secciones (.pagenav) van dentro de la placa, tras la marca, y la cuenta al final, tras las
   herramientas (así el orden del tabulador es el que se ve); en el móvil vuelven a su sitio (las secciones, bajo la placa). Igual en la
   app de escritorio */
let grBarraMq=null;
function grBarraFila(){
  const nav=$('.pagenav'),bi=$('.bar-in'),br=bi&&bi.querySelector('.brand'),ac=$('#acct-btn');
  if(!nav||!br||!window.matchMedia)return;
  if(!grBarraMq){grBarraMq=matchMedia('(min-width:681px)');grBarraMq.addEventListener?.('change',grBarraFila);}
  const hr=bi.querySelector('.nav');
  if(grBarraMq.matches){if(nav.parentElement!==bi)br.after(nav);if(ac&&hr&&ac.parentElement!==hr)hr.append(ac);}
  else{if(ac&&ac.parentElement!==nav)nav.querySelector('.navtoggle')?.before(ac);if(nav.parentElement===bi)bi.closest('.bar').after(nav);}
}
function grBarra(){
  let b=$('#grbar'),e=$('#grbar-est');
  if(!b){const nav=$('.bar .nav');if(nav){b=document.createElement('span');b.id='grbar';b.className='grbar';
    b.innerHTML='<label class="grbar-ef" title="Efectos del Grimorio en la hoja: borrón de tinta en un 20 natural y lacre al terminar un descanso largo"><input type="checkbox" role="switch"><span class="grbar-pista" aria-hidden="true"></span><span class="grbar-eft">Efectos</span></label>';
    nav.append(b);
    b.querySelector('.grbar-ef input').addEventListener('change',ev=>grEfectosPon(ev.target.checked));}}
  try{grBarraFila();}catch(err){console.warn('grBarraFila',err);}   // tras los efectos: la cuenta va detrás
  if(!e){const a=document.querySelector('.pagenav a.main');if(a){e=document.createElement('a');e.id='grbar-est';e.className='grbar-est';e.href='#inicio';e.textContent='Inicio';a.before(e);}}
  if(e){if(curView()==='inicio')e.setAttribute('aria-current','page');else e.removeAttribute('aria-current');}   // showView también se lo quita al recorrer la .pagenav
  if(b)b.querySelector('.grbar-ef input').checked=PREFS.efectos!==false;
  try{fondoEfectos();}catch{}   // la carta del fondo se mueve o se queda quieta con el mismo interruptor
}
/* Los cuatro enlaces de sección de la barra llevan a la portada con su cinta abierta: Campaña → Campañas, Personajes → Personajes,
   Compendio → Compendio y Utilidades → Mesa del máster («Mi mesa» para el jugador). Conservan su href (marca de la página actual y
   abrir en otra pestaña con Ctrl, Mayús, Alt o botón central, que navegan a la página de siempre). */
const NAV_CINTA={campana:'camp',personajes:'pj',compendio:'comp',utilidades:'mesa'};
document.addEventListener('click',e=>{
  if(!(e.target instanceof Element))return;
  const a=e.target.closest('.pagenav a.main[data-blk]');
  if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const sec=NAV_CINTA[a.dataset.blk];if(!sec)return;
  e.preventDefault();
  {const n=$('.pagenav');if(n){n.classList.remove('open');n.querySelector('.navtoggle')?.setAttribute('aria-expanded','false');}}
  if(curView()==='inicio')catCambiaSec(sec,false);
  else{_set_catSec(sec);_set_catVista('indice');location.hash='#inicio';}
});
/* ---------- Vida de la portada (encargo B2): sacar el libro, dados rápidos, círculo arcano y entrada directa a la campaña ----------
   Presentación encima de la navegación de siempre: el destino es la misma ruta (location.hash) y el mismo tirador de tablas. Nunca bloquea:
   cada animación tiene topes (a los GR_MOV_TOPE ms se navega pase lo que pase y la capa no dura más de 2 s), una excepción navega igual y
   las capas (aria-hidden, sin pulsaciones) se quitan siempre al acabar. Mientras una corre, otro clic en la portada no navega otra vez.
   Se salta entera (navegación instantánea, como antes) con «menos movimiento» del sistema, con el interruptor «Efectos» apagado, con
   Ctrl/Cmd/Mayús/Alt o botón central (abrir en otra pestaña), si otro manejador ya canceló el clic o si el elemento no se ve.
   No usa grEfectosOn(): esa exige además la zona «grimorio-ficha», y la portada es del estilo base (sin zona). */
const GR_MOV_TOPE=1300;
let grAbriendo=false,grTrCurso=null;
function grMovOn(){return PREFS.efectos!==false&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)&&typeof Element.prototype.animate==='function';}
function grMovSalta(e,el){
  if(!grMovOn()||!e||e.defaultPrevented||(e.button||0)!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return true;
  const r=el&&el.getBoundingClientRect();return !r||r.width<2||r.height<2||r.bottom<0||r.top>innerHeight||getComputedStyle(el).visibility==='hidden';
}
/* 1) Abrir el libro: catAbreLibro (la portada del catálogo que crece hacia el centro, más arriba) */
/* 3) Círculo arcano: el objeto del combate (la tablilla de iniciativa) se cierra y se encoge hacia el centro, se traza un círculo de metal con runas y un
   sello de lacre (sin vela), a mitad se navega y el círculo se expande y se disipa sobre el destino (1 s). grTransicion({desde,hacia,alTerminar})
   es reutilizable («Empezar», «Cargar en el combate»…): desde = elemento que se cierra (opcional), hacia = ruta (#combate) o función que
   navega, alTerminar({animada}) al acabar; devuelve una promesa con lo mismo. Sin movimiento navega al instante y avisa igual. */
const GR_RUNAS=['M3 29V1M3 10L12 2M3 19L12 11','M3 29V1L12 10V29','M3 1V29M3 8L12 15L3 22','M3 1V29M3 3L12 11M3 12L12 20','M3 1V29M3 3H8L12 7L8 13H3M3 13L12 29','M12 5L3 15L12 25',
  'M3 5L11 25M11 5L3 25','M3 1V29M11 1V29M3 11L11 19','M10 1L3 12L11 17L3 29','M7 29V1M7 1L2 10M7 1L12 10','M7 1L2 9L7 15L12 9ZM7 15L2 29M7 15L12 29','M3 5L11 25V5L3 25Z'];
let grCirculoSvg='';
function grCirculoHTML(){
  if(grCirculoSvg)return grCirculoSvg;
  const anillo=(r,n,d0,e)=>Array.from({length:n},(_,i)=>`<path d="${GR_RUNAS[(i+d0)%GR_RUNAS.length]}" transform="rotate(${(360/n*i).toFixed(1)}) translate(0 ${-r}) scale(${e}) translate(-7 -15)"/>`).join('');
  const poli=(r,n,a0)=>Array.from({length:n},(_,i)=>{const a=(a0+360/n*i)*Math.PI/180;return (i?'L':'M')+(r*Math.cos(a)).toFixed(1)+' '+(r*Math.sin(a)).toFixed(1);}).join('')+'Z';
  return grCirculoSvg='<svg class="grtr-svg" viewBox="-200 -200 400 400" focusable="false" aria-hidden="true"><g class="grtr-trazos"><g transform="rotate(-90)">'
    +[190,184,168,136,96,62,46].map((r,i)=>`<circle class="grtr-d" data-o="${[0,0,1,1,2,2,0][i]}" r="${r}" pathLength="1"/>`).join('')+'</g>'
    +'<circle class="grtr-marcas" r="177" stroke-dasharray="1.3 14.2"/>'
    +`<g class="grtr-runas">${anillo(152,12,0,1)}</g>`
    +`<path class="grtr-d" data-o="2" d="${poli(120,3,-90)}" pathLength="1"/><path class="grtr-d" data-o="2" d="${poli(120,3,90)}" pathLength="1"/>`
    +`<g class="grtr-runas grtr-int">${anillo(79,8,4,.8)}</g></g>`
    +'<circle class="grtr-sello" r="30"/><path class="grtr-estrella" d="M0 -21L5 -5L21 0L5 5L0 21L-5 5L-21 0L-5 -5Z"/></svg>';
}
function grTransicion({desde=null,hacia,alTerminar}={}){
  if(grTrCurso)return grTrCurso;   // ya hay una en curso: no se navega dos veces
  const h0=location.hash;let navegado=false;
  const navega=()=>{if(navegado)return;navegado=true;try{if(typeof hacia==='function')hacia();else if(hacia&&hacia!==h0&&location.hash===h0)location.hash=hacia;}catch(err){console.warn('grTransicion',err);}};
  const avisa=animada=>{try{alTerminar&&alTerminar({animada});}catch(err){console.warn('grTransicion',err);}return {animada};};
  if(!grMovOn()){navega();return Promise.resolve(avisa(false));}
  let capa=null,fin=false,listo;
  const p=new Promise(ok=>listo=ok);
  const acaba=()=>{if(fin)return;fin=true;clearTimeout(tMitad);clearTimeout(tIr);clearTimeout(tFin);navega();try{capa&&capa.remove();}catch{}if(desde)desde.style.visibility='';grTrCurso=null;listo(avisa(true));};
  const D=1000,tMitad=setTimeout(navega,D*.52),tIr=setTimeout(navega,GR_MOV_TOPE),tFin=setTimeout(acaba,GR_MOV_TOPE+500);
  grTrCurso=p;
  try{
    const d=Math.min(.78*Math.min(innerWidth,innerHeight),520),fin2=(Math.hypot(innerWidth,innerHeight)*.55/(.475*d)).toFixed(3);
    capa=document.createElement('div');capa.className='grtr';capa.setAttribute('aria-hidden','true');
    capa.innerHTML='<div class="grtr-velo"></div>'+(desde?'<div class="grtr-libro"></div>':'')+`<div class="grtr-circulo" style="--d:${d.toFixed(1)}px">${grCirculoHTML()}</div>`;
    document.body.append(capa);
    const an=[],A=(el,kf,o)=>{if(el)an.push(el.animate(kf,{duration:D,fill:'forwards',...o}));};
    A(capa.querySelector('.grtr-velo'),[{opacity:0},{opacity:.8,offset:.32},{opacity:.8,offset:.6},{opacity:0}]);
    if(desde){const r=desde.getBoundingClientRect(),L=capa.querySelector('.grtr-libro');Object.assign(L.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});desde.style.visibility='hidden';
      const mv=`translate(${(innerWidth/2-r.left-r.width/2).toFixed(1)}px,${(innerHeight/2-r.top-r.height/2).toFixed(1)}px)`;
      A(L,[{transform:'translate(0px,0px) perspective(900px) rotateY(0deg) scale(1)',opacity:1},{transform:'translate(0px,0px) perspective(900px) rotateY(-70deg) scale(1)',opacity:1,offset:.2,easing:'ease-in'},
        {transform:mv+' perspective(900px) rotateY(-80deg) scale(.35)',opacity:1,offset:.38},{transform:mv+' perspective(900px) rotateY(-80deg) scale(.15)',opacity:0,offset:.46},{transform:mv+' perspective(900px) rotateY(-80deg) scale(.15)',opacity:0}]);}
    A(capa.querySelector('.grtr-circulo'),[{opacity:0,transform:'scale(.55)'},{opacity:0,transform:'scale(.55)',offset:.28,easing:'cubic-bezier(.16,.8,.24,1)'},{opacity:1,transform:'scale(.8)',offset:.4},
      {opacity:1,transform:'scale(1)',offset:.6,easing:'cubic-bezier(.62,0,.3,1)'},{opacity:.9,transform:`scale(${(1+(fin2-1)*.45).toFixed(3)})`,offset:.85},{opacity:0,transform:`scale(${fin2})`}]);
    A(capa.querySelector('.grtr-trazos'),[{strokeWidth:1.6},{strokeWidth:1.6,offset:.6},{strokeWidth:(1.6/fin2).toFixed(3)}]);   // al expandirse, el trazo no engorda
    for(const c of capa.querySelectorAll('.grtr-d')){const k=+c.dataset.o*.05;
      A(c,[{strokeDashoffset:1},{strokeDashoffset:1,offset:.3+k,easing:'cubic-bezier(.62,0,.3,1)'},{strokeDashoffset:0,offset:.56+k},{strokeDashoffset:0}]);}
    capa.querySelectorAll('.grtr-runas,.grtr-marcas').forEach((g,i)=>A(g,[{opacity:0,transform:'rotate(-30deg)'},{opacity:0,transform:`rotate(${i===1?10:-12}deg)`,offset:.38+i*.04},{opacity:1,transform:`rotate(${i===1?-10:8}deg)`,offset:.6+i*.04},{opacity:0,transform:`rotate(${i===1?-40:40}deg)`}]));
    A(capa.querySelector('.grtr-sello'),[{opacity:0},{opacity:0,offset:.3},{opacity:1,offset:.4},{opacity:1,offset:.8},{opacity:0}]);
    A(capa.querySelector('.grtr-estrella'),[{opacity:0},{opacity:0,offset:.3},{opacity:1,offset:.4},{opacity:1,offset:.8},{opacity:0}]);
    Promise.all(an.map(x=>x.finished)).then(acaba,acaba);
  }catch(err){console.warn('grTransicion',err);acaba();}
  return p;
}
/* 2) Dados rápidos (solo máster: el objeto sale con ve('tablas')): menú anclado al objeto. La tabla al azar se elige con roll() y se tira con
   tbRoll(), los mismos dados de #tablas; el resultado sale en el aviso (role=status) con «Ver tabla». d20 y d100 son roll() con su aviso */
let grDadosUlt=null,grDadosMenu=null;   // la última tabla tirada o abierta (en esta pestaña) y el menú abierto
const grDadosTablas=()=>[...TABLES,...MODTB].filter(t=>t&&t.rows>0&&Array.isArray(t.cols)&&t.cols.length);
function grDadosTira(tb){
  if(!tb)return;const r=tbRoll(tb);grDadosUlt=tb.id;
  toast(`${tb.n} (d${tb.rows}): ${r.text||'(vacío)'}`,9000);
  const t=$('#toast'),a=document.createElement('a');t.classList.add('act');a.className='tundo';a.href=fichaHref('tablas',tb.n);a.textContent='Ver tabla';   // D8: su página en el libro de Tablas
  a.addEventListener('click',()=>{_set_tbSel(tb.id);_set_tbHist([{n:tb.n,rows:tb.rows,...r}]);t.classList.remove('show','act');if(location.hash===a.getAttribute('href'))renderTables();});   // abre esa tabla con la tirada en su historial
  t.append(' ',a);
}
function grDadosDado(n){if(dadosBandejaOn()){dadosBandeja({grupos:[{qty:1,sides:n}],etq:'d'+n});return;}const r=roll('1d'+n);if(r){toast(`d${n}: ${r.v}`,5000);const p={etq:'d'+n},g=[{qty:1,sides:n}];tiradaDeDados(p,g,dadosCuenta(p,g,[[r.v]]));}}
function grDadosCierra(enfoca){
  const m=grDadosMenu;grDadosMenu=null;if(!m)return;
  const b=m.parentElement&&m.parentElement.querySelector('[data-grobj="dados"]');m.remove();
  if(b){b.setAttribute('aria-expanded','false');b.removeAttribute('aria-controls');if(enfoca)b.focus();}
}
function grDadosAbre(b){
  if(esJug())return;
  const abierto=!!grDadosMenu&&grDadosMenu.isConnected;grDadosCierra(false);if(abierto)return;   // el propio botón también lo cierra
  const w=b.closest('.cat-dados-w');if(!w)return;
  const tbs=grDadosTablas(),ult=grDadosUlt&&tbs.find(x=>x.id===grDadosUlt);
  const it=(k,t)=>`<button type="button" role="menuitem" class="grdm-i" data-grdm="${k}">${t}</button>`;
  let h='';
  if(tbs.length)h+=it('azar','Tirar una tabla al azar')+(ult?it('ultima','Repetir la última: <span class="noi18n">'+esc(ult.n)+'</span>'):'');
  else h+='<p class="grdm-vacio" id="grdm-vacio">No hay tablas: añade las tuyas o activa un módulo</p>';
  h+=it('d20','Tirar un d20')+it('d100','Tirar un d100')+'<span class="grdm-sep" role="separator"></span>'
    +`<a role="menuitem" class="grdm-i" href="#compendio/tablas" data-grdm="tablas">${tbs.length?'Todas las tablas':'Ir a Tablas'}</a>`
    +(!tbs.length&&!(esJug()&&JUG_NO.includes('modulos'))?'<a role="menuitem" class="grdm-i" href="#modulos" data-grdm="modulos">Ir a Módulos</a>':'');
  const m=document.createElement('div');m.id='cat-dados-m';m.className='grdm';m.setAttribute('role','menu');m.setAttribute('aria-label','Dados rápidos');
  if(!tbs.length)m.setAttribute('aria-describedby','grdm-vacio');
  m.innerHTML=h;w.append(m);grDadosMenu=m;
  b.setAttribute('aria-expanded','true');b.setAttribute('aria-controls',m.id);
  // hacia arriba (la mesa está al pie); si no cabe en la ventana, hacia abajo; y de lado, sin salirse de la pantalla
  if(m.getBoundingClientRect().top<8)m.classList.add('abajo');
  {const r=m.getBoundingClientRect(),dx=r.left<8?8-r.left:r.right>innerWidth-8?innerWidth-8-r.right:0;if(dx)m.style.marginLeft=dx+'px';}
  m.querySelector('[role="menuitem"]').focus();
}
document.addEventListener('keydown',e=>{
  const m=grDadosMenu;if(!m||!m.isConnected)return;
  const its=[...m.querySelectorAll('[role="menuitem"]')],i=its.indexOf(document.activeElement),dentro=i>=0;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();grDadosCierra(dentro||document.activeElement===document.body);return;}
  if(!dentro)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();its[(i+(e.key==='ArrowDown'?1:-1)+its.length)%its.length].focus();}
  else if(e.key==='Home'||e.key==='End'){e.preventDefault();its[e.key==='Home'?0:its.length-1].focus();}
  else if(e.key===' '&&document.activeElement.tagName==='A'){e.preventDefault();document.activeElement.click();}
  else if(e.key==='Tab')grDadosCierra(false);
},true);
document.addEventListener('pointerdown',e=>{if(grDadosMenu&&!(e.target instanceof Element&&e.target.closest('.cat-dados-w')))grDadosCierra(false);},true);
addEventListener('hashchange',()=>grDadosCierra(false));
$('#gr-estanteria').addEventListener('click',e=>{
  if(!(e.target instanceof Element))return;
  const it=e.target.closest('#cat-dados-m [data-grdm]');
  if(it){const k=it.dataset.grdm,tbs=grDadosTablas();
    if(k==='tablas'||k==='modulos'){grDadosCierra(false);return;}   // el enlace navega solo
    e.preventDefault();grDadosCierra(true);
    if(k==='azar'&&tbs.length)grDadosTira(tbs[Math.min(tbs.length,Math.max(1,roll('1d'+tbs.length).v))-1]);
    else if(k==='ultima')grDadosTira(tbs.find(x=>x.id===grDadosUlt));
    else if(k==='d20'||k==='d100')grDadosDado(+k.slice(1));
    return;}
  const d=e.target.closest('button[data-grobj="dados"]');if(d){grDadosAbre(d);return;}
});   // el combate (círculo arcano) y los libros (la portada que crece) los abre catAbre, en el catálogo
// el selector de los dados: escribir guarda la configuración; Intro en un campo tira
$('#gr-estanteria').addEventListener('input',e=>{if(e.target instanceof Element&&e.target.closest('.cat-dcampos'))catDadosCampo();});
$('#gr-estanteria').addEventListener('change',e=>{if(e.target instanceof Element&&e.target.id==='cat-d100')catDadosCampo();});
$('#gr-estanteria').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target instanceof Element&&e.target.matches('.cat-dcampo input')){e.preventDefault();catTira('libre');}});
/* 4) Entrada directa: el lomo de otra campaña (data-act="campgo" dentro de la estantería) deja, antes de recargar, una marca de un solo uso
   con el id de la campaña. Al arrancar se consume siempre (caduca en ese arranque) y, si esa campaña existe y es la activa, la ruta es la
   portada y el rol puede ver la campaña, se entra en #campana (sin animación: no hay lomo de origen; «Atrás» vuelve a la portada).
   El selector de la barra y «Abrir» del gestor no la ponen: siguen volviendo a la portada. */
const GR_IR_CAMPANA='gr-ir-campana';
function grIrCampanaMarca(id){try{sessionStorage.setItem(GR_IR_CAMPANA,String(id));}catch{}}
function grIrCampana(){
  let id=null;try{id=sessionStorage.getItem(GR_IR_CAMPANA);sessionStorage.removeItem(GR_IR_CAMPANA);}catch{}
  if(!id)return false;
  const h=location.hash;if(h&&h!=='#'&&h!=='#inicio')return false;
  try{const C=Store.campaigns;if(C.active()!==id||!C.list().some(c=>c.id===id)||(esJug()&&JUG_NO.includes('campana')))return false;}catch{return false;}
  history.pushState(null,'','#campana');return true;
}
export function _set_grAbriendo(v){return grAbriendo=v;}
export function _set_grDadosUlt(v){return grDadosUlt=v;}
export {grBarraMq,grBarraFila,grBarra,NAV_CINTA,GR_MOV_TOPE,grAbriendo,grTrCurso,grMovOn,grMovSalta,GR_RUNAS,grCirculoSvg,grCirculoHTML,grTransicion,grDadosUlt,grDadosMenu,grDadosTablas,grDadosTira,grDadosDado,grDadosCierra,grDadosAbre,GR_IR_CAMPANA,grIrCampanaMarca,grIrCampana};
