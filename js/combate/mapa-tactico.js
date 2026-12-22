import './persecucion.js';   // cadena de evaluación (js/main.js): el mapa propio de cada mapa táctico va tras la persecución (encadena `ganchos.pinta`)
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import {cTpl,safe} from '../compendio/bestiario-datos.js';
import {save,state} from './estado-combate.js';
import {commit,fac,ganchos,get,isPC,toast} from './combate.js';
import {cbIr,render} from './combate-render.js';
import {mtCoord,mtD,mtEnfocar,mtFijaDe,mtMenuAbre,mtNombre,mtNombreLibre,mtPasar,mtTam} from './mapas-tacticos.js';
import {esJug} from '../nucleo/jugador.js';
import {_set_mesaIni,mesaEst,mesaVent,msCombate,msSrc} from '../mesa/mesa-estudio.js';
import {_set_cpDirty,CP,cpFlush,cpGet,cpName} from '../campana/campana-datos.js';
import {cpImage} from '../campana/sesion-en-juego.js';
/* ---------- El mapa propio de cada mapa táctico (tanda M): página «Mapa» del libro del combate (#mappanel) ----------
   Datos y reglas: MapasTacticos (js/combate/mapas-tacticos-core.js): `state.mapa` = {nid|url, w, h, casilla, offx, offy, cuad, cols, filas, salidas} y `pos` {x,y} en cada criatura.
   Aquí solo la interfaz: la imagen con su cuadrícula, las fichas (arrastrar, flechas del teclado, clic para abrir su ficha), las que aún no tienen casilla y la cuadrícula.
   LA IMAGEN NO VA EN EL COMBATE: el mapa guarda una referencia. Subir una imagen la crea como un «handout» de la Galería de la campaña (cpImage la reduce a WebP de hasta 2048 px y
   880 KB) y el mapa guarda su id (`nid`), igual que las capas de la Pantalla del máster; así viaja con la campaña, que ya sincroniza cada elemento por separado con su tope de
   tamaño, y el combate (que va entero en un solo valor de la cuenta) no engorda. También vale un enlace https (`url`) o el mapa de un lugar «Apto como mapa de combate».
   Cada cambio pasa por commit (se deshace). Solo el máster; el jugador no ve el combate.
   Salidas (tanda D): el panel «Salidas» define las del mapa ({nombre, casilla o zona, mapa al que llevan}); se dibujan sobre el tablero (solo para el máster: nunca van a la mesa) y
   «Pasar por aquí…» lleva criaturas al mapa de destino (MapasTacticos.pasar, vía mtPasar de mapas-tacticos.js). «Un mapa táctico nuevo» como destino lo crea en el mismo paso.
   «Mostrar en la mesa» (solo en la app de escritorio) dibuja el mapa con su cuadrícula y las fichas VISIBLES en una imagen (nunca PG ni CA; las criaturas ocultas no salen; con el
   modo seguro los enemigos van sin nombre) y la manda por el canal de siempre (`tipo:'imagen'`, ya validado); mientras sea lo que enseña esa ventana se renueva sola al mover fichas
   o pasar turno. Un mapa táctico de mesa «fija» lo enseña en su ventana; si no, en la 1 (y sigue al foco). */
const ZOOMS=[.5,.75,1,1.5,2,3,4],MESA_TIT='Mapa táctico';
const tamDe=mtTam,coord=mtCoord;   // la huella en casillas y el nombre de una casilla («B3») viven en mapas-tacticos.js (también los usan la huida y las salidas)
const pc=(v,t)=>Math.round(v/t*1e4)/100;
const coma=n=>String(Math.round(n*10)/10).replace('.',',');
const iniciales=n=>String(n).split(/\s+/).filter(Boolean).map(w=>/^\d/.test(w)?w:w[0].toUpperCase()).join('').slice(0,3)||'?';
const fuente=m=>m.nid?(msSrc(m.nid)||''):(m.url||'');
const app=()=>!!(window.__AppShell&&window.__AppShell.mesa);
let zoom=1,firmaL='',firmaT='',firmaB='',firmaS='',fichas=new Map(),arrastre=null,fantasma=null;
let mesaMapa=null,mesaT=0,mesaFirma='';
/* ---------- pintar ---------- */
function svgCuad(m,W,H){
  const o=MapasTacticos.origen(m),x1=o.x+m.cols*m.casilla,y1=o.y+m.filas*m.casilla;let d='';
  for(let i=0;i<=m.cols;i++)d+=`M${Math.round((o.x+i*m.casilla)*10)/10} ${o.y}V${y1}`;
  for(let j=0;j<=m.filas;j++)d+=`M${o.x} ${Math.round((o.y+j*m.casilla)*10)/10}H${x1}`;
  return `<svg class="mp-cuad" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="s" d="${d}"/><path class="l" d="${d}"/></svg>`;
}
// la imagen ya cargada dice sus píxeles de verdad: si no coinciden con los guardados (la nota cambió de imagen), se corrigen sin más
function medidaReal(im,src){
  const m=state.mapa,nw=im.naturalWidth,nh=im.naturalHeight,L=MapasTacticos.MAPA.pxMax;
  if(!m||fuente(m)!==src||!nw||!nh||nw>L||nh>L||(nw===m.w&&nh===m.h))return;
  MapasTacticos.ponerMapa(state,state.mapaFoco,{w:nw,h:nh});save();render();
}
// las salidas del mapa, dibujadas sobre el tablero (rectángulos de una casilla o de una zona con su nombre)
function htmlSalidas(m,W,H){
  const o=MapasTacticos.origen(m),cs=m.casilla;
  return m.salidas.map(e=>{const nom=e.nombre||'Salida';
    return `<div class="mp-salida" style="left:${pc(o.x+e.x*cs,W)}%;top:${pc(o.y+e.y*cs,H)}%;width:${pc((e.w||1)*cs,W)}%;height:${pc((e.h||1)*cs,H)}%" title="${esc(`${nom} → «${mtNombre(e.destino)}» · ${coordSalida(e)}`)}" aria-hidden="true"><span>${esc(nom)}</span></div>`;}).join('');
}
const coordSalida=e=>(e.w||1)>1||(e.h||1)>1?`${coord(e.x,e.y)}–${coord(e.x+(e.w||1)-1,e.y+(e.h||1)-1)}`:coord(e.x,e.y);
function construye(m,W,H,src){
  const v=$('#mpvista'),t=document.createElement('div');
  t.className='mp-tab';t.id='mptab';t.style.width=(zoom*100)+'%';t.style.aspectRatio=W+' / '+H;
  if(src){const im=new Image();im.className='mp-img';im.alt='';im.draggable=false;im.addEventListener('load',()=>medidaReal(im,src));im.src=src;t.append(im);}
  if(m.cuad)t.insertAdjacentHTML('beforeend',svgCuad(m,W,H));
  if(m.salidas.length)t.insertAdjacentHTML('beforeend',htmlSalidas(m,W,H));
  const d=document.createElement('div');d.className='mp-destino';d.id='mpdestino';d.hidden=true;t.append(d);
  const capa=document.createElement('div');capa.className='mp-fichas';capa.id='mpfichas';t.append(capa);
  v.replaceChildren(t);fichas=new Map();firmaT='';
}
function pintaFichas(datos,m,W,H){
  const capa=$('#mpfichas');if(!capa)return;
  const o=MapasTacticos.origen(m),cs=m.casilla,vistos=new Set();
  for(const d of datos){
    vistos.add(d.id);
    let el=fichas.get(d.id);
    if(!el){el=document.createElement('button');el.type='button';el.dataset.id=d.id;capa.append(el);fichas.set(d.id,el);}
    el.className='mtk'+(d.pj?' pj':'')+(d.caido?' caido':'')+(d.oculto?' oculto':'')+(d.turno?' turno':'')+(d.sel?' sel':'');
    el.style.left=pc(o.x+d.x*cs,W)+'%';el.style.top=pc(o.y+d.y*cs,H)+'%';
    el.style.width=pc(d.t*cs,W)+'%';el.style.height=pc(d.t*cs,H)+'%';
    el.style.fontSize=`max(8px,${(d.t*cs/W*34).toFixed(2)}cqw)`;
    el.style.zIndex=d.sel?'20':d.turno?'15':String(10-d.t);
    el.style.setProperty('--fc',d.col);
    el.dataset.n=d.n;
    el.title=`${d.n} · ${coord(d.x,d.y)}`;
    el.setAttribute('aria-label',`${d.n}${d.oculto?' (oculta a los jugadores)':''}${d.caido?', caída':''}${d.turno?', en turno':''}, casilla ${coord(d.x,d.y)}`);
    if(el._tok!==d.tok||el._ini!==d.ini){el._tok=d.tok;el._ini=d.ini;el.style.backgroundImage=d.tok?`url("${d.tok}")`:'';el.textContent=d.tok?'':d.ini;}
  }
  for(const [id,el] of fichas)if(!vistos.has(id)){el.remove();fichas.delete(id);}
}
function pinta(){
  const p=$('#mappanel');if(!p||esJug())return;
  if(arrastre&&arrastre.mov)return;   // arrastrando: no se repinta por debajo de la ficha
  const m=state.mapa||null,conImg=!!(m&&(m.nid||m.url));
  $('#mpvacio').hidden=!!m;$('#mp-sinimg').hidden=!!m;$('#mp-quitar').hidden=!m;$('#mp-quitaimg').hidden=!conImg;
  {const t=p.querySelector('[data-mpt="subir"]'),x=conImg?'Cambiar la imagen':'Subir imagen';if(t.textContent!==x)t.textContent=x;}
  {const lu=m&&m.nid&&cpGet(m.nid),e=$('#mplugar'),ok=!!lu&&lu.tipo==='lugar';e.hidden=!ok;   // la imagen es el mapa de un lugar: enlace a Consultar mapa
    if(ok){const h='#mapa/'+encodeURIComponent(lu.id),a=e.querySelector('a'),n=e.querySelector('.noi18n'),nm=cpName(lu);if(a.getAttribute('href')!==h)a.setAttribute('href',h);if(n.textContent!==nm)n.textContent=nm;}}
  $('#mptools').hidden=!m;$('#mpvista').hidden=!m;$('#mpcfg').hidden=!m;$('#mpsal').hidden=!m;$('#mp-mesa').hidden=!(m&&app());
  if(!m){
    if(firmaL){$('#mpvista').replaceChildren();fichas=new Map();firmaL=firmaT=firmaB=firmaS='';}
    $('#mpbandeja').hidden=true;mesaViva();return;
  }
  const W=MapasTacticos.anchoPx(m),H=MapasTacticos.altoPx(m),src=fuente(m);
  const fl=[state.mapaFoco,m.nid||'',m.url||'',src.length+':'+src.slice(-16),W,H,m.cols,m.filas,m.casilla,m.offx,m.offy,m.cuad,zoom,m.salidas.map(e=>[e.id,e.x,e.y,e.w||1,e.h||1,e.nombre,mtNombre(e.destino)].join(',')).join(';')].join('|');
  if(fl!==firmaL){firmaL=fl;construye(m,W,H,src);}
  // fichas con casilla
  const cur=state.active?state.order[state.turnIdx]:null;
  const datos=state.creatures.filter(c=>c.pos).map(c=>{const mm=cTpl(c);
    return {id:c.id,x:c.pos.x,y:c.pos.y,t:tamDe(c),n:c.name,col:fac(c.factionId).color,tok:mm&&typeof mm.tok==='string'?mm.tok:'',
      caido:c.hp<=0,oculto:!!c.oculto,turno:c.id===cur,sel:c.id===state.expanded,ini:iniciales(c.name),pj:isPC(c)};});
  const ft=JSON.stringify(datos.map(({tok,...r})=>({...r,k:tok.length})));
  if(ft!==firmaT){firmaT=ft;pintaFichas(datos,m,W,H);}
  // las que aún no tienen casilla
  const sin=MapasTacticos.sinColocar(state,state.mapaFoco),fb=sin.map(id=>{const c=get(id);return id+':'+(c?c.name+fac(c.factionId).color:'');}).join('|');
  if(fb!==firmaB){firmaB=fb;const b=$('#mpbandeja');
    b.innerHTML=sin.length?`<p class="hint">Sin casilla (${sin.length}): arrástralas a la cuadrícula, o púlsalas para ponerlas en la primera casilla libre.</p><div class="mp-chips">${sin.map(id=>{const c=get(id);
      return c?`<button type="button" class="mp-chip" data-id="${esc(c.id)}" style="--fc:${esc(fac(c.factionId).color)}"><i aria-hidden="true"></i>${esc(c.name)}</button>`:'';}).join('')}</div>`:'';}
  $('#mpbandeja').hidden=!sin.length;$('#mp-colocar').disabled=!sin.length;
  // la cuadrícula
  for(const i of p.querySelectorAll('[data-mpc]')){const k=i.dataset.mpc;
    if(i.type==='checkbox')i.checked=!!m[k];
    else if(document.activeElement!==i)i.value=m[k];
    if(k==='offx'||k==='offy')i.disabled=!m.w;
    if(k==='cols'||k==='filas')i.disabled=!!m.w;}
  {const M=MapasTacticos.MAPA,pies=M.pies,x=m.cols*pies,y=m.filas*pies;
    $('#mpmedidas').textContent=`1 casilla = ${pies} pies (${coma(M.metros)} m). El tablero mide ${m.cols} × ${m.filas} casillas: ${x} × ${y} pies (${coma(m.cols*M.metros)} × ${coma(m.filas*M.metros)} m).`
      +(m.w?` Con imagen, las columnas y las filas salen de sus píxeles (${m.w} × ${m.h}).`:' Sin imagen, eliges las columnas y las filas.');}
  salidasPinta(m);
  $('#mpzoom').textContent=Math.round(zoom*100)+' %';
  {const b=$('#mp-mesa'),on=!!(mesaMapa&&mesaMapa.id===state.mapaFoco);b.setAttribute('aria-pressed',on);const t=on?'En la mesa: quitar':'Mostrar en la mesa';if(b.textContent!==t)b.textContent=t;}
  mesaViva();
}
/* ---------- colocar fichas ---------- */
function colocarEn(id,x,y){
  const c=get(id),m=state.mapa;if(!c||!m)return;
  const n=MapasTacticos.limitar(m,x,y,tamDe(c));
  if(c.pos&&c.pos.x===n.x&&c.pos.y===n.y){firmaT='';pinta();return;}   // la misma casilla: la ficha vuelve a su sitio
  commit(()=>{MapasTacticos.colocar(state,state.mapaFoco,id,n.x,n.y,tamDe(c));},`${c.name} ${c.pos?'se mueve a':'se coloca en'} ${coord(n.x,n.y)}`);
}
function colocarLibres(ids){
  const lista=ids||MapasTacticos.sinColocar(state,state.mapaFoco);if(!lista.length)return;
  let r=null;
  commit(()=>{r=MapasTacticos.autoColocar(state,state.mapaFoco,tamDe,lista);},lista.length===1?`${(get(lista[0])||{}).name||'La criatura'} se coloca en el mapa`:'Colocar a las criaturas en el mapa');
  if(r&&r.sinSitio&&r.sinSitio.length)toast(r.sinSitio.length===1?'No queda sitio libre en el mapa para una criatura':`No queda sitio libre en el mapa para ${r.sinSitio.length} criaturas`,6000,true);
}
// abrir (o cerrar) su ficha al pulsar una ficha: es la que se enseña en la página de la derecha
function selecciona(id){state.expanded=state.expanded===id?null:id;save();render();}
function celdaBajo(e){
  const tab=$('#mptab'),m=state.mapa,r=tab.getBoundingClientRect(),W=MapasTacticos.anchoPx(m),H=MapasTacticos.altoPx(m),a=arrastre;
  const px=(e.clientX-r.left)/r.width*W,py=(e.clientY-r.top)/r.height*H,dentro=px>=0&&py>=0&&px<=W&&py<=H;
  if(a.desdeBandeja){const c=MapasTacticos.celdaEn(m,px,py),k=Math.floor((a.t-1)/2);return {...MapasTacticos.limitar(m,c.x-k,c.y-k,a.t),dentro};}
  const o=MapasTacticos.origen(m),tx=px-a.gx/r.width*W,ty=py-a.gy/r.height*H;   // la esquina de la ficha, a la casilla más cercana
  return {...MapasTacticos.limitar(m,Math.round((tx-o.x)/m.casilla),Math.round((ty-o.y)/m.casilla),a.t),dentro:true};
}
function marcaDestino(cel){
  const d=$('#mpdestino'),m=state.mapa;if(!d||!m)return;
  if(!cel||!cel.dentro){d.hidden=true;return;}
  const W=MapasTacticos.anchoPx(m),H=MapasTacticos.altoPx(m),o=MapasTacticos.origen(m),t=arrastre?arrastre.t:1;
  d.style.left=pc(o.x+cel.x*m.casilla,W)+'%';d.style.top=pc(o.y+cel.y*m.casilla,H)+'%';d.style.width=pc(t*m.casilla,W)+'%';d.style.height=pc(t*m.casilla,H)+'%';d.hidden=false;
}
function finArrastre(){
  if(fantasma){fantasma.remove();fantasma=null;}
  const a=arrastre;arrastre=null;
  if(a&&a.el)a.el.classList.remove('arr');
  marcaDestino(null);
  return a;
}
document.addEventListener('pointerdown',e=>{
  if(esJug()||(e.button&&e.button>0))return;
  const k=e.target.closest&&e.target.closest('#mpfichas .mtk,#mpbandeja .mp-chip');if(!k||!state.mapa||!$('#mptab'))return;
  const c=get(k.dataset.id);if(!c)return;
  e.preventDefault();   // ni selección de texto ni arrastre nativo
  arrastre={id:c.id,el:k,desdeBandeja:k.classList.contains('mp-chip'),x0:e.clientX,y0:e.clientY,mov:false,t:tamDe(c),pid:e.pointerId,gx:0,gy:0};
  if(!arrastre.desdeBandeja){const r=k.getBoundingClientRect();arrastre.gx=e.clientX-r.left;arrastre.gy=e.clientY-r.top;}
  try{k.setPointerCapture(e.pointerId);}catch{}
});
document.addEventListener('pointermove',e=>{
  const a=arrastre;if(!a||e.pointerId!==a.pid)return;
  if(!a.mov){if(Math.hypot(e.clientX-a.x0,e.clientY-a.y0)<5)return;
    a.mov=true;a.el.classList.add('arr');
    if(a.desdeBandeja){fantasma=a.el.cloneNode(true);fantasma.className='mp-chip mp-fantasma';fantasma.removeAttribute('data-id');document.body.append(fantasma);}}
  const cel=celdaBajo(e),m=state.mapa,tab=$('#mptab');if(!m||!tab)return;
  if(fantasma){fantasma.style.left=e.clientX+'px';fantasma.style.top=e.clientY+'px';}
  else{const r=tab.getBoundingClientRect(),W=MapasTacticos.anchoPx(m),H=MapasTacticos.altoPx(m);   // la ficha sigue al puntero sin ajustarse; el recuadro marca la casilla de destino
    a.el.style.left=pc((e.clientX-r.left-a.gx)/r.width*W,W)+'%';a.el.style.top=pc((e.clientY-r.top-a.gy)/r.height*H,H)+'%';}
  marcaDestino(cel);
});
document.addEventListener('pointerup',e=>{
  const a=arrastre;if(!a||e.pointerId!==a.pid)return;
  const cel=a.mov&&state.mapa&&$('#mptab')?celdaBajo(e):null;
  finArrastre();
  if(!a.mov){if(a.desdeBandeja)colocarLibres([a.id]);else selecciona(a.id);return;}
  if(!cel||(a.desdeBandeja&&!cel.dentro)){firmaT='';pinta();return;}   // soltada fuera del tablero: nada cambia
  colocarEn(a.id,cel.x,cel.y);
});
document.addEventListener('pointercancel',e=>{const a=arrastre;if(!a||e.pointerId!==a.pid)return;finArrastre();firmaT='';pinta();});
document.addEventListener('keydown',e=>{
  const k=e.target.closest&&e.target.closest('#mpfichas .mtk');if(!k||esJug()||e.altKey||e.ctrlKey||e.metaKey)return;
  const c=get(k.dataset.id);if(!c||!c.pos)return;
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(d){e.preventDefault();colocarEn(c.id,c.pos.x+d[0],c.pos.y+d[1]);return;}
  if(e.key==='Enter'||e.key===' '){e.preventDefault();selecciona(c.id);}
});
/* ---------- la imagen: subir, enlace, de la campaña ---------- */
function medir(src){return new Promise(res=>{const im=new Image();im.onload=()=>res({w:im.naturalWidth,h:im.naturalHeight});im.onerror=()=>res(null);im.src=src;});}
/* la cuadrícula que el máster dejó puesta en el mapa de un lugar (Consultar mapa: campos.cuadricula), si es de esta misma imagen (mismos píxeles); si no, nada: queda la de siempre.
   Siempre a la vista: ocultarla en Consultar mapa es para ver el mapa limpio allí. Los cambios de cuadrícula que se hagan aquí en el combate no vuelven al lugar */
const cuadDe=(nid,dim)=>{const it=nid&&cpGet(nid),g=it&&it.tipo==='lugar'&&it.campos.cuadricula;return g&&g.w===dim.w&&g.h===dim.h?{casilla:g.casilla,offx:g.offx,offy:g.offy,cuad:true}:{};};
// la imagen medida, con lo que hay que cambiar en el mapa (null y un aviso si no se puede)
async function imagenLista(c){
  const src=c.nid?msSrc(c.nid):c.url||'';
  if(!src){toast('Esa imagen no se puede leer');return null;}
  const dim=await medir(src),L=MapasTacticos.MAPA.pxMax;
  if(!dim||!dim.w||!dim.h){toast('No se ha podido leer la imagen');return null;}
  if(dim.w>L||dim.h>L){toast(`La imagen es demasiado grande (más de ${L} píxeles de lado)`);return null;}
  return {...c,w:dim.w,h:dim.h,...cuadDe(c.nid,dim)};
}
async function ponerImagen(c){
  const q=await imagenLista(c);if(!q)return;
  const id=state.mapaFoco;
  commit(()=>{MapasTacticos.ponerMapa(state,id,q);},'Imagen del mapa');
}
/* «Usar en el combate» de Consultar mapa (solo máster): el mapa del lugar `id` (marcado «Sirve como mapa de combate») pasa al combate con su cuadrícula y lleva a la página «Mapa».
   Si algún mapa táctico ya usa ese lugar, va a él sin tocar nada; si el que está en foco no tiene imagen, la recibe; si ya tiene otra, se pregunta si se cambia o se abre otro mapa táctico.
   No toca iniciativa, criaturas ni rondas, y todo es un solo paso de deshacer. Las chinchetas y anotaciones del lugar no vienen: el combate solo guarda la imagen y la cuadrícula. */
const irAlMapa=()=>{cbIr('mapa');location.hash='#combate';};
async function usarLugar(id){
  if(esJug())return {ok:false};
  const it=cpGet(id);
  if(!it||it.tipo!=='lugar'||!it.mapa||!it.campos.combate){toast('Marca el lugar como «Sirve como mapa de combate» para usarlo en el combate');return {ok:false};}
  const ya=state.mapasTacticos.find(m=>{const d=mtD(m.id);return d&&d.mapa&&d.mapa.nid===id;});
  if(ya){const f=ya.id===state.mapaFoco||mtEnfocar(ya.id);if(f){irAlMapa();toast(`«${cpName(it)}» ya está en «${ya.nombre}»`);}return {ok:!!f,ya:ya.id};}
  const q=await imagenLista({nid:id,url:null});if(!q)return {ok:false};
  let nuevo=false;
  if(state.mapa&&(state.mapa.nid||state.mapa.url)){
    const lleno=state.mapasTacticos.length>=MapasTacticos.MAX_MAPAS;
    const r=await Dlg.elige(`«${mtNombre(state.mapaFoco)}» ya tiene un mapa. ¿Qué hago con «${cpName(it)}»?`,[{t:'Cambiar el mapa actual'},{t:'Abrir un mapa táctico nuevo',off:lleno,titulo:lleno?`Ya hay ${state.mapasTacticos.length} mapas tácticos, que es el máximo`:''}]);
    if(r===null)return {ok:false,cancelado:true};
    nuevo=r===1;
  }
  const nom=cpName(it);let nid='';
  if(nuevo){
    commit(()=>{const c=MapasTacticos.crear(state,{tipo:'combate',nombre:mtNombreLibre()});if(!c.ok)return;nid=c.id;MapasTacticos.ponerMapa(state,c.id,q);},`«${nom}» en un mapa táctico nuevo`);
    if(!nid){toast('No se ha podido abrir otro mapa táctico');return {ok:false};}
    mtEnfocar(nid);
  }else{const f=state.mapaFoco;commit(()=>{MapasTacticos.ponerMapa(state,f,q);},`«${nom}» en el mapa del combate`);nid=f;}
  irAlMapa();toast(`«${nom}» está en «${mtNombre(nid)}», con su cuadrícula`,6000,true);
  return {ok:true,mapa:nid,nuevo};
}
function subirImagen(file){
  if(!file)return;
  const it=Notas.nuevo('handout',`Mapa de «${mtNombre(state.mapaFoco)}»`.slice(0,80));
  cpImage(file,it,()=>{CP.push(it);_set_cpDirty(true);cpFlush();ponerImagen({nid:it.id,url:null});toast('Imagen guardada también en la Galería de la campaña',5000);});
}
async function pedirEnlace(){
  const v=await Dlg.texto('Enlace https de la imagen del mapa',{valor:'https://',aceptar:'Usar'});
  if(v===null)return;
  const q=MapasTacticos.normMapa({url:v.trim()});
  if(!q||!q.url){toast('Pega un enlace que empiece por https://');return;}
  ponerImagen({url:q.url,nid:null});
}
function menuCampana(an){
  const L=CP.filter(i=>i&&typeof i.id==='string'&&!i.id.startsWith('pub_')&&(msCombate(i)||i.img))
    .sort((a,b)=>msCombate(b)-msCombate(a)||cpName(a).localeCompare(cpName(b),'es')).slice(0,24);
  if(!L.length){toast('La campaña no tiene imágenes: sube una, o marca el mapa de un lugar como «Apto como mapa de combate»',7000);return;}
  mtMenuAbre(an,'¿Qué imagen usa este mapa?',L.map(i=>({t:`${msCombate(i)?'Lugar':'Imagen'} · ${cpName(i)}`.slice(0,70),fn:()=>ponerImagen({nid:i.id,url:null})})));
}
/* ---------- las salidas (tanda D): lista editable, nueva y «Pasar por aquí…» ---------- */
function filaSalida(m,e,otros){
  const f=k=>`${e.id}-${k}`,num=(k,et,v,max)=>`<label class="f">${et}<input type="number" min="1" max="${max}" step="1" inputmode="numeric" data-sal="${k}" data-fk="${f(k)}" value="${v}"></label>`;
  return `<li class="mp-sal-f" data-sid="${esc(e.id)}"><p class="mp-sal-t"><b class="noi18n">${esc(e.nombre||'Salida')}</b> <span>${coordSalida(e)} → «${esc(mtNombre(e.destino))}»</span></p>
    <div class="mp-campos"><label class="f">Nombre<input type="text" maxlength="40" data-sal="nombre" data-fk="${f('n')}" value="${esc(e.nombre)}"></label>
      ${num('x','Columna',e.x+1,m.cols)}${num('y','Fila',e.y+1,m.filas)}${num('w','Ancho (casillas)',e.w||1,m.cols)}${num('h','Alto (casillas)',e.h||1,m.filas)}
      <label class="f">Lleva a<select data-sal="destino" data-fk="${f('d')}">${otros.map(o=>`<option value="${esc(o.id)}"${o.id===e.destino?' selected':''}>${esc(o.nombre)}</option>`).join('')}</select></label></div>
    <div class="mp-acts"><button type="button" class="btn" data-mpa="salir" data-sid="${esc(e.id)}" data-fk="${f('p')}" title="Lleva criaturas de este mapa al mapa de destino, con sus PG, estados e iniciativa">Pasar por aquí…</button><button type="button" class="btn ghost" data-mpa="salidaquita" data-sid="${esc(e.id)}" data-fk="${f('q')}" aria-label="Quitar la salida ${esc(e.nombre||'')}">Quitar la salida</button></div></li>`;
}
function salidasPinta(m){
  const ul=$('#mpsalidas');if(!ul)return;
  const otros=state.mapasTacticos.filter(x=>x.id!==state.mapaFoco),n=m.salidas.length;
  const h=n?m.salidas.map(e=>filaSalida(m,e,otros)).join(''):'<li class="hint">Este mapa no tiene salidas. Crea una con «+ Salida» para llevar criaturas a otro mapa táctico.</li>';
  const k=h+'|'+m.cols+'x'+m.filas;
  $('#mpsaln').textContent=n?`(${n})`:'';$('#mp-salida').disabled=n>=MapasTacticos.MAPA.salidasMax;
  if(k===firmaS)return;firmaS=k;
  const a=document.activeElement,fk=a&&ul.contains(a)?a.dataset.fk:null;
  ul.innerHTML=h;
  if(fk){const x=ul.querySelector(`[data-fk="${CSS.escape(fk)}"]`);if(x)x.focus({preventScroll:true});}
}
function salidaNueva(an){
  const m=state.mapa;if(!m)return;
  const lleno=state.mapasTacticos.length>=MapasTacticos.MAX_MAPAS;
  mtMenuAbre(an,'¿A qué mapa táctico lleva la salida?',[...state.mapasTacticos.filter(x=>x.id!==state.mapaFoco).map(x=>({t:`«${x.nombre}»`,fn:()=>salidaCrea(x.id)})),
    {t:'Un mapa táctico nuevo',off:lleno,titulo:lleno?'Ya hay el máximo de mapas tácticos':'',fn:()=>salidaCrea(null)}]);
}
async function salidaCrea(destino){
  const id=state.mapaFoco;if(!state.mapa)return;
  const nom=await Dlg.texto('Nombre de la salida',{valor:'Salida',aceptar:'Crear'});
  if(nom===null||id!==state.mapaFoco||!state.mapa)return;
  let r=null,nuevo='';
  commit(()=>{let d=destino;
    if(d==null){nuevo=mtNombreLibre();const c=MapasTacticos.crear(state,{tipo:'combate',nombre:nuevo});if(!c.ok)return;d=c.id;}   // el mapa nuevo y la salida, en un solo paso de deshacer
    r=MapasTacticos.salidaPoner(state,id,{nombre:nom.trim()||'Salida',x:state.mapa.cols-1,y:0,destino:d});},`Salida «${nom.trim()||'Salida'}»`);
  if(!r||!r.ok){toast('No se ha podido crear la salida');return;}
  toast(`Salida «${r.salida.nombre||'Salida'}» creada en ${coordSalida(r.salida)}: cambia su casilla en la lista`+(nuevo?`. «${nuevo}» es un mapa táctico nuevo: dale su mapa para que las criaturas lleguen a una cuadrícula`:''),nuevo?9000:6000,true);
}
function salidaPasaMenu(an,sid){
  const m=state.mapa,e=m&&m.salidas.find(x=>x.id===sid);if(!e)return;
  const cs=state.creatures;if(!cs.length){toast('No hay criaturas en este mapa táctico');return;}
  const en=MapasTacticos.enSalida(state,state.mapaFoco,sid,tamDe),items=[];
  if(en.length)items.push({t:`Las que están en la salida (${en.length})`,fn:()=>mtPasar(en,{salida:sid})});
  items.push({t:`Todas (${cs.length})`,fn:()=>mtPasar(cs.map(c=>c.id),{salida:sid})});
  for(const c of cs.slice(0,18))items.push({t:c.name+(en.includes(c.id)?' · en la salida':''),fn:()=>mtPasar([c.id],{salida:sid})});
  mtMenuAbre(an,`Pasar por «${e.nombre||'Salida'}» a «${mtNombre(e.destino)}»`,items);
}
document.addEventListener('change',e=>{
  const t=e.target.closest&&e.target.closest('#mappanel [data-sal]');if(!t||esJug()||!state.mapa)return;
  const f=t.closest('[data-sid]'),k=t.dataset.sal;let v=t.value;
  if(k==='nombre')v=v.trim();
  else if(k!=='destino'){const n=Number(v);if(v.trim()===''||!Number.isFinite(n)){firmaS='';pinta();return;}v=k==='x'||k==='y'?n-1:n;}   // columna y fila se escriben desde 1
  commit(()=>{MapasTacticos.salidaPoner(state,state.mapaFoco,{id:f.dataset.sid,[k]:v});},'Cambiar una salida');
});
/* ---------- acciones del panel ---------- */
const cambiaZoom=d=>{const i=Math.max(0,Math.min(ZOOMS.length-1,ZOOMS.indexOf(zoom)+d));zoom=ZOOMS[i];pinta();};
document.addEventListener('click',async e=>{
  const b=e.target.closest&&e.target.closest('#mappanel [data-mpa]');if(!b||esJug())return;
  const id=state.mapaFoco;
  switch(b.dataset.mpa){
    case 'subir':$('#mp-file').click();break;
    case 'enlace':pedirEnlace();break;
    case 'campana':menuCampana(b);break;
    case 'sinimg':commit(()=>{MapasTacticos.ponerMapa(state,id,{});},'Mapa sin imagen');break;
    case 'quitaimg':commit(()=>{MapasTacticos.ponerMapa(state,id,{nid:null,url:null,w:0,h:0});},'Quitar la imagen del mapa');break;
    case 'quitar':
      if(await Dlg.si(`¿Quitar el mapa de «${mtNombre(id)}»? Las criaturas pierden su casilla (la imagen sigue en la Galería).`,{aceptar:'Quitar el mapa',peligro:true}))
        commit(()=>{MapasTacticos.quitarMapa(state,id);},'Quitar el mapa');
      break;
    case 'zmenos':cambiaZoom(-1);break;
    case 'zmas':cambiaZoom(1);break;
    case 'zajusta':zoom=1;pinta();break;
    case 'colocar':colocarLibres();break;
    case 'mesa':mesaMostrar();break;
    case 'salida':salidaNueva(b);break;
    case 'salir':salidaPasaMenu(b,b.dataset.sid);break;
    case 'salidaquita':commit(()=>{MapasTacticos.salidaQuitar(state,id,b.dataset.sid);},'Quitar una salida');break;
  }
});
$('#mp-file').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];e.target.value='';subirImagen(f);});
document.addEventListener('change',e=>{
  const t=e.target.closest&&e.target.closest('#mappanel [data-mpc]');if(!t||esJug()||!state.mapa)return;
  const k=t.dataset.mpc,v=t.type==='checkbox'?t.checked:Number(t.value);
  if(t.type!=='checkbox'&&(t.value.trim()===''||!Number.isFinite(v))){pinta();return;}   // vacío o no numérico: se vuelve al valor guardado
  commit(()=>{MapasTacticos.ponerMapa(state,state.mapaFoco,{[k]:v});},'Mapa: cuadrícula');
});
/* ---------- la mesa: el mapa con sus fichas visibles, como imagen ---------- */
const cargaImg=(src,cors)=>new Promise(res=>{const im=new Image();if(cors)im.crossOrigin='anonymous';im.onload=()=>res(im);im.onerror=()=>res(null);im.src=src;});
/* Dibuja el mapa de `d` (los datos de un mapa táctico) en un lienzo de hasta 2048 px y devuelve {src, sinImg}: src es un data URL (WebP, o JPEG si el navegador no tiene WebP) o ''
   si no se pudo (un enlace sin permiso CORS ensucia el lienzo); sinImg, que la imagen no cargó y solo salen la cuadrícula y las fichas. Solo fichas visibles; nunca PG, CA ni notas. */
async function mpComponer(d){
  const m=d.mapa;if(!m)return {src:'',sinImg:false};
  const W=MapasTacticos.anchoPx(m),H=MapasTacticos.altoPx(m),k=Math.min(1,2048/Math.max(W,H)),cw=Math.max(1,Math.round(W*k)),ch=Math.max(1,Math.round(H*k));
  const cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const g=cv.getContext('2d');
  g.fillStyle='#2b2f26';g.fillRect(0,0,cw,ch);
  let sinImg=false;const src=fuente(m);
  if(src){const im=await cargaImg(src,!!m.url);if(im)g.drawImage(im,0,0,cw,ch);else sinImg=true;}
  const o=MapasTacticos.origen(m),cs=m.casilla*k;
  if(m.cuad){
    const x0=o.x*k,y0=o.y*k,x1=x0+m.cols*cs,y1=y0+m.filas*cs;g.beginPath();
    for(let i=0;i<=m.cols;i++){g.moveTo(x0+i*cs,y0);g.lineTo(x0+i*cs,y1);}
    for(let j=0;j<=m.filas;j++){g.moveTo(x0,y0+j*cs);g.lineTo(x1,y0+j*cs);}
    g.lineWidth=Math.max(2,cs*.05);g.strokeStyle='rgba(0,0,0,.35)';g.stroke();
    g.lineWidth=Math.max(1,cs*.025);g.strokeStyle='rgba(255,255,255,.5)';g.stroke();}
  const cur=d.active?d.order[d.turnIdx]:null,seguro=safe();
  for(const c of d.creatures){
    if(!c.pos||c.oculto)continue;   // las ocultas no llegan nunca a los jugadores
    const t=tamDe(c),px=(o.x+c.pos.x*m.casilla)*k,py=(o.y+c.pos.y*m.casilla)*k,s=t*cs,col=fac(c.factionId).color;
    g.save();g.globalAlpha=c.hp<=0?.45:1;
    g.beginPath();g.arc(px+s/2,py+s/2,s/2*.92,0,Math.PI*2);g.fillStyle=col;g.fill();
    const mm=cTpl(c),tok=mm&&typeof mm.tok==='string'&&mm.tok?await cargaImg(mm.tok,false):null;
    if(tok){g.save();g.clip();g.drawImage(tok,px,py,s,s);g.restore();}
    else{g.fillStyle='#fff';g.font=`700 ${Math.max(9,s*.4)}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(iniciales(c.name),px+s/2,py+s/2);}
    g.beginPath();g.arc(px+s/2,py+s/2,s/2*.92,0,Math.PI*2);g.lineWidth=Math.max(2,s*.07);g.strokeStyle=c.id===cur?'#ffd24a':'#fff';g.stroke();
    if(c.hp<=0){g.beginPath();g.moveTo(px+s*.25,py+s*.25);g.lineTo(px+s*.75,py+s*.75);g.moveTo(px+s*.75,py+s*.25);g.lineTo(px+s*.25,py+s*.75);g.lineWidth=Math.max(2,s*.08);g.strokeStyle='#e8584b';g.stroke();}
    g.restore();
    if(!(seguro&&!isPC(c))){   // con el modo seguro, los enemigos van sin nombre
      const fs=Math.max(10,Math.min(s*.28,cs*.3));g.font=`700 ${fs}px sans-serif`;g.textAlign='center';g.textBaseline='top';
      g.lineWidth=Math.max(2,fs*.22);g.strokeStyle='rgba(0,0,0,.75)';g.strokeText(c.name,px+s/2,py+s+2);g.fillStyle='#fff';g.fillText(c.name,px+s/2,py+s+2);}
  }
  let out='';
  try{out=cv.toDataURL('image/webp',.86);if(!out.startsWith('data:image/webp'))out=cv.toDataURL('image/jpeg',.86);}catch{return {src:'',sinImg};}
  return {src:out,sinImg};
}
// lo que cambia lo que ve la mesa (si no cambia, no se vuelve a mandar nada)
function mpFirmaMesa(d){
  const m=d.mapa;if(!m)return '';const cur=d.active?d.order[d.turnIdx]:null;
  return JSON.stringify([m,fuente(m).length,safe(),d.creatures.filter(c=>c.pos&&!c.oculto).map(c=>{const mm=cTpl(c);return [c.id,c.name,c.pos.x,c.pos.y,c.hp<=0,fac(c.factionId).color,c.id===cur,mm&&mm.tok?mm.tok.length:0,isPC(c)];})]);
}
const mesaVentana=id=>{const m=state.mapasTacticos.find(x=>x.id===id);return m&&m.mesa==='fija'?m.ventana:1;};
async function mesaEnvia(forzar){
  const S=window.__AppShell;if(!mesaMapa||!S||!S.mesa)return;
  const {id,n}=mesaMapa,d=mtD(id);if(!d||!d.mapa){mesaMapa=null;return;}
  const f=mpFirmaMesa(d);if(!forzar&&f===mesaFirma)return;
  mesaFirma=f;
  const r=await mpComponer(d);
  if(!mesaMapa||mesaMapa.id!==id)return;   // mientras se dibujaba, se quitó o cambió
  if(!r.src){mesaMapa=null;toast('No se ha podido preparar el mapa para la mesa: el enlace de la imagen no permite copiarla. Sube la imagen en vez de usar el enlace.',9000);pinta();return;}
  if(r.sinImg&&forzar)toast('No se ha podido cargar la imagen: en la mesa salen solo la cuadrícula y las fichas',7000);
  const nom=mtNombre(id);
  S.mesa.enviar({tipo:'imagen',src:r.src,titulo:`${MESA_TIT}: ${nom}`.slice(0,200),ventana:n});
  const v=mesaVent(n);v.que='imagen';v.titulo=`${MESA_TIT}: ${nom}`;
  mesaMapa.enviado=true;
  if(n===1){_set_mesaIni(false);mesaEst.congelado=false;}
  if(forzar)toast(`«${nom}» en la mesa`+(n>1?` (ventana ${n})`:''),4000);
  pinta();
}
function mesaMostrar(){
  if(!app()){toast('La ventana de mesa solo existe en la app de escritorio');return;}
  const id=state.mapaFoco,S=window.__AppShell;
  if(!state.mapa){toast('Este mapa táctico no tiene mapa');return;}
  if(mesaMapa&&mesaMapa.id===id){   // ya se enseña: se quita de la ventana
    const n=mesaMapa.n;mesaMapa=null;mesaFirma='';S.mesa.enviar({tipo:'limpiar',ventana:n});const v=mesaVent(n);v.que='nada';pinta();return;}
  const n=mesaVentana(id),o=mtFijaDe(1);
  if(n===1&&o&&o.id!==id){toast(`La ventana 1 la tiene fijada «${o.nombre}»: cambia su ajuste de mesa o fija este mapa en otra ventana`,6000);return;}
  const m=state.mapasTacticos.find(x=>x.id===id);
  mesaMapa={id,n,sigue:!m||m.mesa!=='fija',visto:false,enviado:false};mesaFirma='';
  mesaEnvia(true);
}
// al día mientras sea lo que enseña la ventana: si alguien la cambió (otra imagen, limpiar) se deja; con el mapa «sigue», va al mapa que tenga el foco
function mesaViva(){
  if(!mesaMapa||!mesaMapa.enviado)return;   // mientras se prepara la primera imagen, la ventana aún no tiene nada que comparar: un repintado no debe soltar el mapa
  const v=mesaVent(mesaMapa.n),ab=(mesaEst.abiertas||[]).includes(mesaMapa.n);
  if(ab)mesaMapa.visto=true;
  if(v.que!=='imagen'||!String(v.titulo||'').startsWith(MESA_TIT)||(mesaMapa.visto&&!ab)){mesaMapa=null;return;}
  if(mesaMapa.sigue&&mesaMapa.n===1&&state.mapa&&mesaMapa.id!==state.mapaFoco){
    const f=state.mapasTacticos.find(x=>x.id===state.mapaFoco);if(f&&f.mesa!=='fija')mesaMapa.id=state.mapaFoco;}
  clearTimeout(mesaT);mesaT=setTimeout(()=>{mesaEnvia(false).catch(e=>console.warn('mesa mapa',e));},350);
}
// chaining: persecucion.js ya rellenó ganchos.pinta; el mapa se pinta después de él
{const antes=ganchos.pinta;ganchos.pinta=()=>{if(antes)antes();try{pinta();}catch(e){console.warn('mapa táctico',e);}};}

export {tamDe as mpTamDe,coord as mpCoord,svgCuad as mpSvgCuad,pinta as mpPinta,colocarEn as mpColocarEn,colocarLibres as mpColocarLibres,mpComponer,mpFirmaMesa,mesaMostrar as mpMesaMostrar,ponerImagen as mpPonerImagen,usarLugar as mpUsarLugar};
