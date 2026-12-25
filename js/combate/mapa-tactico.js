import './persecucion.js';   // cadena de evaluación (js/main.js): el mapa propio de cada mapa táctico va tras la persecución (encadena `ganchos.pinta`)
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import {cTpl} from '../compendio/bestiario-datos.js';
import {save,state} from './estado-combate.js';
import {commit,fac,ganchos,get,getAny,isPC,toast} from './combate.js';
import {cbIr,render} from './combate-render.js';
import {mtCoord,mtD,mtEnfocar,mtFijaDe,mtMenuAbre,mtMesaVista,mtNombre,mtNombreLibre,mtPasar,mtTam,mtVeNombre} from './mapas-tacticos.js';
import {esJug} from '../nucleo/jugador.js';
import {TAC,mesaImagenes,mesaPanelRender,mesaTacDe,mesaTacRefresca,mesaTacRepite,mesaTactiza,mesaVent,mesaViva1,mesaVivaEdita,msCombate,msMapaDe,msMarcaMapa,msSrc,tacCaja,tacCajaDe} from '../mesa/mesa-estudio.js';
import {_set_cpDirty,CP,cpFlush,cpGet,cpName} from '../campana/campana-datos.js';
import {cpImage} from '../campana/sesion-en-juego.js';
import {mesaEnvia as mesaManda,mesaMedida} from '../mesa/mesa-envio.js';
import {xpClic,xpDestino,xpEfectos,xpPonEfecto,xpLlega,xpMarcada,xpMueve,xpPinta,xpRango,xpTapada} from './mapa-exploracion.js';   // van después en la cadena: solo se usan al pintar y al mover
import {xvRumbo} from './mapa-vision.js';
/* ---------- El mapa propio de cada mapa táctico (tanda M): página «Mapa» del libro del combate (#mappanel) ----------
   Datos y reglas: MapasTacticos (js/combate/mapas-tacticos-core.js): `state.mapa` = {nid|url, w, h, casilla, offx, offy, cuad, cols, filas, salidas} y `pos` {x,y} en cada criatura.
   Aquí solo la interfaz: la imagen con su cuadrícula, las fichas (arrastrar, flechas del teclado, clic para abrir su ficha), las que aún no tienen casilla y la cuadrícula.
   LA IMAGEN NO VA EN EL COMBATE: el mapa guarda una referencia. Subir una imagen la crea como un «handout» de la Galería de la campaña (cpImage la reduce a WebP de hasta 2048 px y
   880 KB) y el mapa guarda su id (`nid`), igual que las capas de la Pantalla del máster; así viaja con la campaña, que ya sincroniza cada elemento por separado con su tope de
   tamaño, y el combate (que va entero en un solo valor de la cuenta) no engorda. También vale un enlace https (`url`) o el mapa de un lugar «Apto como mapa de combate».
   Cada cambio pasa por commit (se deshace). Solo el máster; el jugador no ve el combate.
   Salidas (tanda D): el panel «Salidas» define las del mapa ({nombre, casilla o zona, mapa al que llevan}); se dibujan sobre el tablero (solo para el máster: nunca van a la mesa) y
   «Pasar por aquí…» lleva criaturas al mapa de destino (MapasTacticos.pasar, vía mtPasar de mapas-tacticos.js). «Un mapa táctico nuevo» como destino lo crea en el mismo paso.
   «Mostrar en la mesa» (solo en la app de escritorio) pone este mapa en una ventana como una capa «mapa» enlazada (js/mesa/mesa-estudio.js, «UN solo mapa»): la misma que añade la Pantalla
   del máster. Solo salen las fichas VISIBLES (nunca PG ni CA; con el modo seguro los enemigos van sin nombre), se renueva sola al mover fichas o pasar turno, y una ficha que se mueve en
   la mesa se mueve aquí. Un mapa táctico de mesa «fija» lo enseña en su ventana; si no, en la 1 (y sigue al foco). «Usar el de la mesa» hace lo contrario: trae aquí la imagen ya puesta.
   A tamaño real (por defecto, si se sabe lo que mide el monitor: desktop/monitores.js) cada casilla mide 2,5 cm en la ventana. Si el mapa no cabe, el marco «Mesa» del tablero dice qué zona
   se ve; se arrastra de casilla en casilla y NO sigue al zoom ni al turno, para que las miniaturas puestas encima no se queden descolocadas. Sin tamaño real, lo de siempre:
   Con zoom, la mesa enseña la zona del mapa que el máster ve en su tablero y se renueva al acercar o desplazarse; al 100 %, el mapa entero.
   Su ajuste de mesa (el menú del ojo de la cinta) decide si la sigue («La mesa sigue mi zoom», por defecto sí) y si lleva el rótulo con el nombre (por defecto no).
   Mediciones de áreas y capas («Medir áreas» y el panel «Capas»): de la sesión de mesa, sin guardar; la mesa lleva también las de las capas visibles. Ver su sección.
   En el libro a dos páginas (desde 900 px) y con mapa, el tablero ocupa el pliego entero (libro-mapa.css): los mandos en una franja arriba y el panel (medidas, capas,
   cuadrícula, salidas) a la derecha, plegable con «Panel». La página derecha (la ficha) se abre como un cajón sobre el lado derecho del mapa con «Ficha» o con doble clic en una ficha.
   La niebla de guerra, elegir varias fichas, el alcance del movimiento, los menús del clic derecho y el paso de explorar a combatir están en mapa-exploracion.js. */
const ZOOMS=[.5,.75,1,1.5,2,3,4];
const tamDe=mtTam,coord=mtCoord;   // la huella en casillas y el nombre de una casilla («B3») viven en mapas-tacticos.js (también los usan la huida y las salidas)
const pc=(v,t)=>Math.round(v/t*1e4)/100;
const coma=n=>String(Math.round(n*10)/10).replace('.',',');
const iniciales=n=>String(n).split(/\s+/).filter(Boolean).map(w=>/^\d/.test(w)?w:w[0].toUpperCase()).join('').slice(0,3)||'?';
const fuente=m=>m.nid?(msSrc(m.nid)||''):(m.url||PlantillasMapa.src(m));   // la imagen, el enlace o el mapa de la propia app
const app=()=>!!(window.__AppShell&&window.__AppShell.mesa);
let zoom=1,firmaL='',firmaT='',firmaB='',firmaS='',fichas=new Map(),arrastre=null,fantasma=null;
const vistaEnc=new Map();   // por mapa táctico: la zona del tablero que ve el máster con zoom ({x0,y0,x1,y1}, fracciones del tablero); sin entrada, el mapa entero
let ladoVisto=true,fichaVista=false;   // el panel de la derecha y el cajón de la ficha (solo cuentan con el mapa a doble página)
/* las mediciones de áreas y las capas del tablero (ver «mediciones de áreas y capas», abajo): un almacén por mapa táctico, en memoria, y lo que se está haciendo con ellas */
const almacenes=new Map();
const med={on:false,colocando:false,forma:'circulo',sel:null,editando:null,triangulo:null,cursor:null,renombrando:null,mapa:null};
/* ---------- pintar ---------- */
function svgCuad(m,W,H){
  const o=MapasTacticos.origen(m),x1=o.x+m.cols*m.casilla,y1=o.y+m.filas*m.casilla;let d='';
  for(let i=0;i<=m.cols;i++)d+=`M${Math.round((o.x+i*m.casilla)*10)/10} ${o.y}V${y1}`;
  for(let j=0;j<=m.filas;j++)d+=`M${o.x} ${Math.round((o.y+j*m.casilla)*10)/10}H${x1}`;
  return `<svg class="mp-cuad${m.propia?' propia':''}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="s" d="${d}"/><path class="l" d="${d}"/></svg>`;
}
// la imagen ya cargada dice sus píxeles de verdad: si no coinciden con los guardados (la nota cambió de imagen), se corrigen sin más
function medidaReal(im,src){
  const m=state.mapa,nw=im.naturalWidth,nh=im.naturalHeight,L=MapasTacticos.MAPA.pxMax;
  if(!m||m.plant||fuente(m)!==src||!nw||!nh||nw>L||nh>L||(nw===m.w&&nh===m.h))return;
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
  t.className='mp-tab';t.id='mptab';t.style.aspectRatio=W+' / '+H;t.style.setProperty('--mp-ar',String(W/H));
  if(zoom===1)t.classList.add('ajusta');else t.style.width=(zoom*100)+'%';   // al 100 %, el CSS lo ajusta (a doble página, al ancho y al alto de la vista)
  if(src){const im=new Image();im.className='mp-img';im.alt='';im.draggable=false;im.addEventListener('load',()=>medidaReal(im,src));im.src=src;t.append(im);}
  if(m.cuad)t.insertAdjacentHTML('beforeend',svgCuad(m,W,H));
  if(m.salidas.length)t.insertAdjacentHTML('beforeend',htmlSalidas(m,W,H));
  const vm=vbMetros(m),vb=`${vm.x} ${vm.y} ${vm.w} ${vm.h}`;   // las mediciones, en metros desde la esquina de A1: bajo las fichas; las asas y la vista previa, encima
  t.insertAdjacentHTML('beforeend',`<svg class="mp-areas nou" id="mpareas" viewBox="${vb}" preserveAspectRatio="none" aria-hidden="true"></svg>`);
  const d=document.createElement('div');d.className='mp-destino nou';d.id='mpdestino';d.hidden=true;t.append(d);
  const capa=document.createElement('div');capa.className='mp-fichas';capa.id='mpfichas';t.append(capa);
  t.insertAdjacentHTML('beforeend',`<svg class="mp-sobre nou" id="mpsobre" viewBox="${vb}" preserveAspectRatio="none" aria-hidden="true"></svg>`);
  v.replaceChildren(t);fichas=new Map();firmaT='';
}
function pintaFichas(datos,m,W,H){
  const capa=$('#mpfichas');if(!capa)return;
  const o=MapasTacticos.origen(m),cs=m.casilla,vistos=new Set(),z=d=>d.sel?20:d.turno?15:10-d.t,zDe=new Map(datos.map(d=>[d.id,z(d)]));   // los jinetes, siempre por encima de su montura
  for(const d of datos){
    vistos.add(d.id);
    let el=fichas.get(d.id);
    if(!el){el=document.createElement('button');el.type='button';el.dataset.id=d.id;capa.append(el);fichas.set(d.id,el);}
    el.className='mtk'+(d.pj?' pj':'')+(d.caido?' caido':'')+(d.oculto?' oculto':'')+(d.turno?' turno':'')+(d.sel?' sel':'')+(d.marca?' marca':'')+(d.fuera?' fuera':'')+(d.tapada?' tapada':'')+(d.dir!=null?' mira':'')+(d.en?' monta':'')+(d.nom?' connom':'')+(d.y+d.t>=m.filas?' alfondo':'');
    el.style.left=pc(o.x+d.x*cs,W)+'%';el.style.top=pc(o.y+d.y*cs,H)+'%';
    el.style.width=pc(d.t*cs,W)+'%';el.style.height=pc(d.t*cs,H)+'%';
    el.style.fontSize=`max(8px,${(d.t*cs/W*34).toFixed(2)}cqw)`;
    el.style.zIndex=String(Math.max(z(d),d.en?zDe.get(d.en)+1:0));if(d.dir!=null)el.style.setProperty('--dir',d.dir+'deg');
    el.style.setProperty('--fc',d.col);
    el.dataset.n=d.n;
    el.title=`${d.n} · ${coord(d.x,d.y)}`;
    el.setAttribute('aria-label',`${d.n}${d.oculto?' (oculta a los jugadores)':''}${d.tapada?' (bajo la niebla)':''}${d.fuera?', fuera del combate':''}${d.marca?', seleccionada':''}${d.caido?', caída':''}${d.turno?', en turno':''}${d.sobre?`, va en ${d.sobre}`:''}${d.dir!=null?`, mira ${xvRumbo(d.dir)}`:''}, casilla ${coord(d.x,d.y)}`);
    if(el._tok!==d.tok||el._ini!==d.ini){el._tok=d.tok;el._ini=d.ini;el.style.backgroundImage=d.tok?`url("${d.tok}")`:'';el.textContent=d.tok?'':d.ini;el.append(Object.assign(document.createElement('i'),{className:'mt-dir'}));}   // la muesca que dice hacia dónde mira
  }
  for(const [id,el] of fichas)if(!vistos.has(id)){el.remove();fichas.delete(id);}
}
/* un fallo al pintar no puede dejar el mapa parado ni pasar en silencio: se dice una vez, con su causa, y lo demás se sigue pintando */
const fallos=new Set();
function falla(donde,e){console.warn('mapa táctico',donde,e);const t=`${donde}: ${e&&e.message||e}`;if(fallos.has(t))return;fallos.add(t);toast(`No se ha podido pintar ${t}`,12000);}
const prueba=(donde,f,otro)=>{try{return f();}catch(e){falla(donde,e);return otro;}};
function pinta(otra){   // otra: vuelve a poner las fichas en su sitio aunque nada haya cambiado (una que se soltó donde estaba)
  if(otra===true)firmaT='';
  const p=$('#mappanel');if(!p||esJug())return;
  if(arrastre&&arrastre.mov&&arrastre.el.isConnected)return;   // arrastrando: no se repinta por debajo de la ficha
  const m=state.mapa||null,conImg=!!(m&&(m.nid||m.url||m.plant)),fijo=!!(m&&m.plant&&PlantillasMapa.de(m.plant).fija);
  $('#mpvacio').hidden=!!m;$('#mp-sinimg').hidden=!!m;$('#mp-quitar').hidden=!m;$('#mp-quitaimg').hidden=!conImg;
  {const t=p.querySelector('[data-mpt="subir"]'),x=conImg?'Cambiar la imagen':'Subir imagen';if(t.textContent!==x)t.textContent=x;}
  {const lu=m&&m.nid&&cpGet(m.nid),e=$('#mplugar'),ok=!!lu&&lu.tipo==='lugar';e.hidden=!ok;   // la imagen es el mapa de un lugar: enlace a Consultar mapa
    if(ok){const h='#mapa/'+encodeURIComponent(lu.id),a=e.querySelector('a'),n=e.querySelector('.noi18n'),nm=cpName(lu);if(a.getAttribute('href')!==h)a.setAttribute('href',h);if(n.textContent!==nm)n.textContent=nm;}}
  $('#mptools').hidden=!m;$('#mpvista').hidden=!m;$('#mpcfg').hidden=!m;$('#mpsal').hidden=!m;$('#mpele').hidden=!m;$('#mp-mesa').hidden=!(m&&app());
  if(med.mapa!==state.mapaFoco){med.mapa=state.mapaFoco;med.sel=med.editando=med.renombrando=null;med.triangulo=med.cursor=null;med.colocando=false;listaCapas();}   // otro mapa táctico: otro almacén de mediciones
  $('#mpmedir').hidden=$('#mpmedirop').hidden=!(m&&med.on);$('#mpcapas').hidden=!m;$('#mp-medir').setAttribute('aria-pressed',String(!!(m&&med.on)));
  if(!m){
    if(firmaL){$('#mpvista').replaceChildren();fichas=new Map();firmaL=firmaT=firmaB=firmaS='';}
    $('#mpbandeja').hidden=true;xpPinta();mesaBoton();mesaViva();return;
  }
  const W=MapasTacticos.anchoPx(m),H=MapasTacticos.altoPx(m),src=fuente(m);
  const fl=[state.mapaFoco,m.nid||'',m.url||'',m.plant||'',src.length+':'+src.slice(-16),W,H,m.cols,m.filas,m.casilla,m.offx,m.offy,m.cuad,!!m.propia,zoom,m.salidas.map(e=>[e.id,e.x,e.y,e.w||1,e.h||1,e.nombre,mtNombre(e.destino)].join(',')).join(';')].join('|');
  if(fl!==firmaL){firmaL=fl;construye(m,W,H,src);pintaAreas();listaCapas();}
  // fichas con casilla
  const cur=state.active?state.order[state.turnIdx]:null;
  const datos=state.creatures.filter(c=>c.pos).map(c=>prueba(`la ficha de ${c.name}`,()=>{const mm=cTpl(c),j=MapasTacticos.montura(state,c),v=vistaDe(c,j);
    return {id:c.id,x:v.x,y:v.y,en:j?j.id:'',sobre:j?j.name:'',dir:Number.isFinite(c.dir)?c.dir:null,t:tamDe(c),n:c.name,col:fac(c.factionId).color,tok:mm&&typeof mm.tok==='string'?mm.tok:'',
      caido:c.hp<=0,oculto:!!c.oculto,turno:c.id===cur,sel:c.id===state.expanded,ini:iniciales(c.name),pj:isPC(c),marca:xpMarcada(c.id),nom:mtVeNombre(m,c),fuera:!!(state.active&&c.fuera),tapada:xpTapada(c)};},null)).filter(Boolean);
  const ft=JSON.stringify(datos.map(({tok,...r})=>({...r,k:tok.length})));
  if(ft!==firmaT){firmaT=ft;prueba('las fichas',()=>pintaFichas(datos,m,W,H));}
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
    if(k==='offx'||k==='offy')i.disabled=!m.w||fijo;if(k==='casilla')i.disabled=!!m.plant;
    if(k==='cols'||k==='filas')i.disabled=!!m.w;}
  {const M=MapasTacticos.MAPA,pies=M.pies,x=m.cols*pies,y=m.filas*pies;
    $('#mpmedidas').textContent=`1 casilla = ${pies} pies (${coma(M.metros)} m). El tablero mide ${m.cols} × ${m.filas} casillas: ${x} × ${y} pies (${coma(m.cols*M.metros)} × ${coma(m.filas*M.metros)} m).`
      +(m.plant?` Es un mapa de la app, «${PlantillasMapa.de(m.plant).n}»: `+(fijo?'trae sus propias casillas.':'elige las columnas y las filas que quieras.'):m.w?` Con imagen, las columnas y las filas salen de sus píxeles (${m.w} × ${m.h}).`:' Sin imagen, eliges las columnas y las filas.');}
  prueba('las salidas',()=>salidasPinta(m));
  prueba('el encuadre',leeEncuadre);
  $('#mpzoom').textContent=Math.round(zoom*100)+' %';
  prueba('el botón de la mesa',mesaBoton);
  prueba('el marco de la mesa',marcoPinta);
  prueba('las herramientas del mapa',xpPinta);
  mesaViva();
}
// dónde se dibuja: en su casilla; el único jinete de una montura, centrado sobre ella
function vistaDe(c,j=MapasTacticos.montura(state,c)){
  if(j&&j.pos&&j.mnt.t==='m'&&MapasTacticos.jinetes(state,j.id).length===1){const k=(j.mnt.tam-tamDe(c))/2;return {x:j.pos.x+k,y:j.pos.y+k};}
  return c.pos;
}
function mesaBoton(){
  $('#mp-traer').hidden=!!(state.mapa&&(state.mapa.nid||state.mapa.url||state.mapa.plant))||!app()||!mesaImagenes().length;
  {const b=$('#mp-mesa'),en=mesaTacDe(state.mapaFoco),on=!!en;b.setAttribute('aria-pressed',on);const t=on?`En la mesa${en.n>1?` (ventana ${en.n})`:''}: quitar`:'Mostrar en la mesa';if(b.textContent!==t)b.textContent=t;}
}
document.addEventListener('hdm-mesa',()=>{const p=$('#mappanel');if(p&&p.getClientRects().length&&!esJug()){mesaBoton();marcoPinta();}});   // la mesa cambió desde otro sitio (su ventana, un dispositivo, la tira de ventanas)
/* ---------- colocar fichas ---------- */
function colocarEn(id,x,y,mapa=state.mapaFoco){   // devuelve si la ficha existe
  const d=mtD(mapa),c=d&&d.creatures.find(k=>k.id===id),m=d&&d.mapa;if(!c||!m||esJug())return false;
  const n=MapasTacticos.limitar(m,x,y,tamDe(c));
  if(c.pos&&c.pos.x===n.x&&c.pos.y===n.y){firmaT='';pinta();return true;}   // la misma casilla: la ficha vuelve a su sitio
  commit(()=>{MapasTacticos.colocar(state,mapa,id,n.x,n.y,tamDe(c));},`${c.name} ${c.pos?'se mueve a':'se coloca en'} ${coord(n.x,n.y)}`);
  return true;
}
function colocarLibres(ids,mapa=state.mapaFoco){
  const lista=ids||MapasTacticos.sinColocar(state,mapa);if(!lista.length)return;
  let r=null;const m=mtD(mapa).mapa,z=mesaReal(mapa,m,tacCajaDe(mapa)),o=MapasTacticos.origen(m),   // con el mapa a tamaño real en la mesa, cerca del centro de lo que se ve: si no, caerían fuera
    cerca=z&&z.enc?{x:Math.floor(((z.enc.x0+z.enc.x1)/2*MapasTacticos.anchoPx(m)-o.x)/m.casilla),y:Math.floor(((z.enc.y0+z.enc.y1)/2*MapasTacticos.altoPx(m)-o.y)/m.casilla)}:undefined;
  commit(()=>{r=MapasTacticos.autoColocar(state,mapa,tamDe,lista,cerca);},lista.length===1?`${(getAny(lista[0])||{}).name||'La criatura'} se coloca en el mapa`:'Colocar a las criaturas en el mapa');
  if(r&&r.sinSitio&&r.sinSitio.length)toast(r.sinSitio.length===1?'No queda sitio libre en el mapa para una criatura':`No queda sitio libre en el mapa para ${r.sinSitio.length} criaturas`,6000,true);
}
// pulsar una ficha la elige (o la suelta): se ve su alcance y es la que enseña la página de la derecha. Esa página no se abre sola, que taparía medio mapa: con doble clic, «Ficha» o su menú
function selecciona(id){state.expanded=state.expanded===id?null:id;save();render();}
function abreFicha(id){state.expanded=id;ponFicha(true);save();render();}
/* a doble página: el panel de la derecha (plegable) y el cajón con la página derecha del libro (la ficha); fuera del pliego las clases no hacen nada */
function ponLado(on){ladoVisto=on;const p=$('#mappanel');if(p)p.classList.toggle('mp-sin-lado',!on);const b=$('#mp-lado');if(b)b.setAttribute('aria-pressed',String(on));}
function ponFicha(on){fichaVista=on;const w=$('main.wrap');if(w)w.classList.toggle('mp-ficha',on);const b=$('#mp-ficha');if(b)b.setAttribute('aria-pressed',String(on));}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.side [data-mpf=cerrar]'))ponFicha(false);});
function celdaBajo(e){
  const tab=$('#mptab'),m=state.mapa,r=tab.getBoundingClientRect(),W=MapasTacticos.anchoPx(m),H=MapasTacticos.altoPx(m),a=arrastre;
  const px=(e.clientX-r.left)/r.width*W,py=(e.clientY-r.top)/r.height*H,dentro=px>=0&&py>=0&&px<=W&&py<=H;
  if(a.desdeBandeja){const c=MapasTacticos.celdaEn(m,px,py),k=Math.floor((a.t-1)/2);return {...MapasTacticos.limitar(m,c.x-k,c.y-k,a.t),dentro};}
  const o=MapasTacticos.origen(m),tx=px-a.gx/r.width*W,ty=py-a.gy/r.height*H;   // la esquina de la ficha, a la casilla más cercana
  return {...MapasTacticos.limitar(m,Math.round((tx-o.x)/m.casilla-a.ox),Math.round((ty-o.y)/m.casilla-a.oy),a.t),dentro:true};
}
function marcaDestino(cel){
  const d=$('#mpdestino'),m=state.mapa;if(!d||!m)return;
  if(!cel||!cel.dentro){d.hidden=true;return;}
  const W=MapasTacticos.anchoPx(m),H=MapasTacticos.altoPx(m),o=MapasTacticos.origen(m),q=arrastre&&!arrastre.desdeBandeja?xpDestino(arrastre.id,cel):null,t=q&&q.tam||(arrastre?arrastre.t:1);if(q&&q.tam)cel={...cel,x:q.x,y:q.y};   // montado, dónde quedaría la montura entera
  d.style.left=pc(o.x+cel.x*m.casilla,W)+'%';d.style.top=pc(o.y+cel.y*m.casilla,H)+'%';d.style.width=pc(t*m.casilla,W)+'%';d.style.height=pc(t*m.casilla,H)+'%';d.hidden=false;
  d.className='mp-destino nou'+(q&&q.pasa?' '+q.pasa:'');d.textContent=q?q.txt:'';
}
// las fichas que van con `c` al arrastrarla: los jinetes de una montura o, desde su jinete, ella y los demás
function acompanan(c){
  const j=c.mnt?c:MapasTacticos.montura(state,c);if(!j||j!==c&&j.mnt.t!=='m')return [];
  return [j,...MapasTacticos.jinetes(state,j.id)].map(k=>k.id).filter(id=>id!==c.id);
}
function finArrastre(){
  if(fantasma){fantasma.remove();fantasma=null;}
  const a=arrastre;arrastre=null;
  if(a&&a.el){a.el.classList.remove('arr');for(const q of a.con)q.el.classList.remove('arr');}
  marcaDestino(null);
  return a;
}
document.addEventListener('pointerdown',e=>{
  if(esJug()||(e.button&&e.button>0))return;
  const k=e.target.closest&&e.target.closest('#mpfichas .mtk,#mpbandeja .mp-chip');if(!k||!state.mapa||!$('#mptab'))return;
  const c=get(k.dataset.id);if(!c)return;
  e.preventDefault();   // ni selección de texto ni arrastre nativo
  arrastre={id:c.id,el:k,desdeBandeja:k.classList.contains('mp-chip'),x0:e.clientX,y0:e.clientY,mov:false,t:tamDe(c),pid:e.pointerId,gx:0,gy:0,ox:0,oy:0,con:[]};
  if(!arrastre.desdeBandeja){const r=k.getBoundingClientRect();arrastre.gx=e.clientX-r.left;arrastre.gy=e.clientY-r.top;const v=vistaDe(c);arrastre.ox=v.x-c.pos.x;arrastre.oy=v.y-c.pos.y;arrastre.con=acompanan(c).map(id=>fichas.get(id)).filter(Boolean).map(el=>({el,x:parseFloat(el.style.left)-parseFloat(k.style.left),y:parseFloat(el.style.top)-parseFloat(k.style.top)}));}
  try{k.setPointerCapture(e.pointerId);}catch{}
});
document.addEventListener('pointermove',e=>{
  const a=arrastre;if(!a||e.pointerId!==a.pid)return;
  if(e.pointerType==='mouse'&&!e.buttons)return sueltaPerdida();
  if(!a.mov){if(Math.hypot(e.clientX-a.x0,e.clientY-a.y0)<5)return;
    a.mov=true;a.el.classList.add('arr');
    if(a.desdeBandeja){fantasma=a.el.cloneNode(true);fantasma.className='mp-chip mp-fantasma';fantasma.removeAttribute('data-id');document.body.append(fantasma);}}
  const cel=celdaBajo(e),m=state.mapa,tab=$('#mptab');if(!m||!tab)return;
  if(!a.desdeBandeja&&!a.rango){a.rango=true;xpRango(a.id);}
  if(fantasma){fantasma.style.left=e.clientX+'px';fantasma.style.top=e.clientY+'px';}
  else{const r=tab.getBoundingClientRect(),W=MapasTacticos.anchoPx(m),H=MapasTacticos.altoPx(m);   // la ficha sigue al puntero sin ajustarse; el recuadro marca la casilla de destino
    a.el.style.left=pc((e.clientX-r.left-a.gx)/r.width*W,W)+'%';a.el.style.top=pc((e.clientY-r.top-a.gy)/r.height*H,H)+'%';
    for(const q of a.con){q.el.classList.add('arr');q.el.style.left=parseFloat(a.el.style.left)+q.x+'%';q.el.style.top=parseFloat(a.el.style.top)+q.y+'%';}}
  marcaDestino(cel);
});
document.addEventListener('pointerup',e=>{
  const a=arrastre;if(!a||e.pointerId!==a.pid)return;
  const cel=prueba('la casilla',()=>a.mov&&state.mapa&&$('#mptab')?celdaBajo(e):null,null);
  finArrastre();
  if(!a.mov){if(a.desdeBandeja)colocarLibres([a.id]);else if(!xpClic(a.id,e))selecciona(a.id);return;}
  if(!cel||(a.desdeBandeja&&!cel.dentro)){firmaT='';pinta();return;}   // soltada fuera del tablero: nada cambia
  firmaT='';xpMueve(a.id,cel.x,cel.y,e.shiftKey||a.desdeBandeja,!a.desdeBandeja);
});
// el botón se soltó sin que la app se enterara (fuera de la ventana, al cambiar de programa): la ficha vuelve a su sitio. Un arrastre a medias dejaría el mapa sin repintar
function sueltaPerdida(){if(!arrastre)return;finArrastre();firmaT='';pinta();}
document.addEventListener('pointercancel',e=>{if(arrastre&&e.pointerId===arrastre.pid)sueltaPerdida();});
addEventListener('blur',sueltaPerdida);
document.addEventListener('keydown',e=>{
  const k=e.target.closest&&e.target.closest('#mpfichas .mtk');if(!k||esJug()||e.altKey||e.ctrlKey||e.metaKey)return;
  const c=get(k.dataset.id);if(!c||!c.pos)return;
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(d){e.preventDefault();xpMueve(c.id,c.pos.x+d[0],c.pos.y+d[1],e.shiftKey);return;}
  if(e.key==='Enter'||e.key===' '){e.preventDefault();selecciona(c.id);}
});
/* ---------- la imagen: subir, enlace, de la campaña ---------- */
function medir(src){return new Promise(res=>{const im=new Image();im.onload=()=>res({w:im.naturalWidth,h:im.naturalHeight});im.onerror=()=>res(null);im.src=src;});}
/* la cuadrícula y las paredes que el máster dejó puestas en ese mapa (la sección «Mapas», y la cuadrícula también en Consultar mapa), si son de esta misma imagen (mismos píxeles); si no, nada: queda la de siempre.
   Siempre a la vista: ocultarla en Consultar mapa es para ver el mapa limpio allí. Los cambios de cuadrícula que se hagan aquí en el combate no vuelven al lugar */
const cuadDe=(nid,dim)=>{const it=nid&&cpGet(nid),g=it&&it.campos.cuadricula;return g&&g.w===dim.w&&g.h===dim.h?{casilla:g.casilla,offx:g.offx,offy:g.offy,cuad:true,propia:!!g.propia,plano:it.campos.plano||null}:{propia:false,plano:null};};
// la imagen medida, con lo que hay que cambiar en el mapa (null y un aviso si no se puede)
async function imagenLista(c){
  const src=c.nid?msSrc(c.nid):c.url||'';
  if(!src){toast('Esa imagen no se puede leer');return null;}
  const dim=await medir(src),L=MapasTacticos.MAPA.pxMax;
  if(!dim||!dim.w||!dim.h){toast('No se ha podido leer la imagen');return null;}
  if(dim.w>L||dim.h>L){toast(`La imagen es demasiado grande (más de ${L} píxeles de lado)`);return null;}
  return {...c,w:dim.w,h:dim.h,...cuadDe(c.nid,dim)};
}
async function ponerImagen(c,id=state.mapaFoco){
  const q=await imagenLista(c);if(!q||!mtD(id))return false;
  commit(()=>{MapasTacticos.ponerMapa(state,id,q);},'Imagen del mapa');msMarcaMapa(c.nid);return true;
}
/* «Usar en el combate» de Consultar mapa (solo máster): el mapa del lugar `id` (marcado «Sirve como mapa de combate») pasa al combate con su cuadrícula y lleva a la página «Mapa».
   Si algún mapa táctico ya usa ese lugar, va a él sin tocar nada; si el que está en foco no tiene imagen, la recibe; si ya tiene otra, se pregunta si se cambia o se abre otro mapa táctico.
   No toca iniciativa, criaturas ni rondas, y todo es un solo paso de deshacer. Las chinchetas y anotaciones del lugar no vienen: el combate solo guarda la imagen y la cuadrícula. */
const irAlMapa=()=>{cbIr('mapa');location.hash='#'+MapasTacticos.modo(state);};   // #explorar o #combate, según el mapa en foco
async function usarLugar(id,{explora}={}){   // desde la sección «Mapas» vale también una imagen de la Galería, y `explora` abre el mapa nuevo en Exploración
  if(esJug())return {ok:false};
  const it=cpGet(id);
  if(!it||!(it.tipo==='handout'?it.img:it.tipo==='lugar'&&it.mapa&&it.campos.combate)){toast('Marca el lugar como «Sirve como mapa de combate» para usarlo en el combate');return {ok:false};}
  const ya=state.mapasTacticos.find(m=>{const d=mtD(m.id);return d&&d.mapa&&d.mapa.nid===id;});
  if(ya){const f=ya.id===state.mapaFoco||mtEnfocar(ya.id);if(f){irAlMapa();toast(`«${cpName(it)}» ya está en «${ya.nombre}»`);}return {ok:!!f,ya:ya.id};}
  const q=await imagenLista({nid:id,url:null});if(!q)return {ok:false};
  let nuevo=false;
  if(state.mapa&&(state.mapa.nid||state.mapa.url||state.mapa.plant)){
    const lleno=state.mapasTacticos.length>=MapasTacticos.MAX_MAPAS;
    const r=await Dlg.elige(`«${mtNombre(state.mapaFoco)}» ya tiene un mapa. ¿Qué hago con «${cpName(it)}»?`,[{t:'Cambiar el mapa actual'},{t:'Abrir un mapa táctico nuevo',off:lleno,titulo:lleno?`Ya hay ${state.mapasTacticos.length} mapas tácticos, que es el máximo`:''}]);
    if(r===null)return {ok:false,cancelado:true};
    nuevo=r===1;
  }
  const nom=cpName(it);let nid='';
  if(nuevo){
    commit(()=>{const c=MapasTacticos.crear(state,{tipo:'combate',nombre:explora?nom:mtNombreLibre(),explora:!!explora});if(!c.ok)return;nid=c.id;MapasTacticos.ponerMapa(state,c.id,q);},`«${nom}» en un mapa táctico nuevo`);
    if(!nid){toast('No se ha podido abrir otro mapa táctico');return {ok:false};}
    mtEnfocar(nid);
  }else{const f=state.mapaFoco;commit(()=>{MapasTacticos.ponerMapa(state,f,q);if(explora&&!state.active&&!state.summary)MapasTacticos.explorar(state,f,true);},`«${nom}» en el mapa del combate`);nid=f;}
  msMarcaMapa(id);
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
/* «De la campaña»: solo mapas (msMapaDe); la última opción enseña también las demás imágenes */
function menuCampana(an,todo){
  const sirve=i=>i&&typeof i.id==='string'&&!i.id.startsWith('pub_')&&(msCombate(i)||i.img),L=CP.filter(i=>sirve(i)&&(todo||msMapaDe(i,true)))
    .sort((a,b)=>msCombate(b)-msCombate(a)||cpName(a).localeCompare(cpName(b),'es')).slice(0,24);
  const mas=!todo&&CP.some(i=>sirve(i)&&!msMapaDe(i,true));
  if(!L.length&&!mas){toast('La campaña no tiene mapas: sube uno, o marca el mapa de un lugar como «Apto como mapa de combate»',7000);return;}
  mtMenuAbre(an,L.length?'¿Qué imagen usa este mapa?':'Aún no hay mapas en la campaña',L.map(i=>({t:`${msCombate(i)?'Lugar':'Imagen'} · ${cpName(i)}`.slice(0,70),fn:()=>ponerImagen({nid:i.id,url:null})})).concat(mas?[{t:'Ver toda la Galería…',fn:()=>menuCampana(an,true)}]:[]));
}
/* «Plantillas»: los mapas de la propia app (js/combate/plantillas-mapa-core.js). Las que no tienen un tamaño fijo se ponen con las casillas de 2,5 cm que caben enteras en la ventana de
   mesa del mapa, si se sabe lo que mide; si no, con las de siempre. Una ficha que se quedaría fuera del tablero nuevo vuelve a la lista de «Sin casilla», en vez de amontonarse en el borde */
function ponerPlantilla(plant,id=state.mapaFoco){
  const p=PlantillasMapa.de(plant),d=mtD(id);if(!p||!d)return false;
  const cj=tacCajaDe(id)||mesaMedida(mesaVentana(id)),M=MapasTacticos.MAPA,cabe=cm=>Math.max(1,Math.min(M.lado.max,Math.floor(cm/CASILLA_CM+.01)));
  const t=cj&&cj.cm&&cj.alto?{cols:cabe(cj.cm),filas:cabe(cj.alto)}:{cols:M.colsDef,filas:M.filasDef};
  commit(()=>{const antes=d.creatures.filter(c=>c.pos).map(c=>[c.id,c.pos.x,c.pos.y,tamDe(c)]);
    MapasTacticos.ponerMapa(state,id,{plant,cuad:p.cuad,casilla:M.casilla.def,...t});
    const m=mtD(id).mapa;for(const [k,x,y,n] of antes)if(x+n>m.cols||y+n>m.filas)MapasTacticos.quitarPos(state,id,[k]);},`Mapa: ${p.n}`);
  return true;
}
const menuPlantillas=an=>mtMenuAbre(an,'Mapas de la app',PlantillasMapa.LISTA.map(p=>({t:p.n,titulo:p.d,img:PlantillasMapa.mini(p.id),marcado:state.mapa?state.mapa.plant===p.id:null,fn:()=>ponerPlantilla(p.id)})));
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
    case 'plantillas':menuPlantillas(b);break;
    case 'sinimg':commit(()=>{MapasTacticos.ponerMapa(state,id,{});},'Mapa sin imagen');break;
    case 'quitaimg':commit(()=>{MapasTacticos.ponerMapa(state,id,{nid:null,url:null,plant:null,w:0,h:0});},'Quitar la imagen del mapa');break;
    case 'quitar':
      if(await Dlg.si(`¿Quitar el mapa de «${mtNombre(id)}»? Las criaturas pierden su casilla (la imagen sigue en la Galería).`,{aceptar:'Quitar el mapa',peligro:true}))
        commit(()=>{MapasTacticos.quitarMapa(state,id);},'Quitar el mapa');
      break;
    case 'zmenos':cambiaZoom(-1);break;
    case 'zmas':cambiaZoom(1);break;
    case 'zajusta':zoom=1;pinta();break;
    case 'colocar':sueltaPerdida();colocarLibres();break;
    case 'mesa':mesaMostrar(id);break;
    case 'traer':mesaTraer(b);break;
    case 'real':{const t=state.mapasTacticos.find(x=>x.id===state.mapaFoco);if(t)mtMesaVista(t.id,{real:t.mesaReal===false});break;}
    case 'medir':ponMedir(!med.on);break;
    case 'lado':ponLado(!ladoVisto);break;
    case 'ficha':ponFicha(!fichaVista);break;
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
/* ---------- mediciones de áreas y capas (de la sesión de mesa: no van en el combate, ni se deshacen, ni se guardan en la nube) ----------
   Núcleos: AreasTablero (js/combate/areas-core.js: formas en metros, corte a casillas, magnético, duración, dibujo) y CapasTablero (js/combate/capas-core.js: capas al estilo de
   Inkarnate y clases de elemento ampliables). Un almacén por mapa táctico, en memoria: al recargar la página se pierden. Todo en metros (1 casilla = 1,5 m, el origen en la esquina
   de A1): el SVG #mpareas (bajo las fichas) dibuja las formas de las capas visibles; #mpsobre (encima) las asas de la elegida, la vista previa y, al colocar, recibe el puntero.
   Las formas reciben el clic (elegir), el clic derecho y la pulsación larga (su menú); las de una capa bloqueada no. «Mostrar en la mesa» las dibuja también (las ocultas no). */
const IMAN_PX=12,PRESION_MS=550;
let gestoA=null,presionA=0,menuA=0,anulaClic=0,latiendo=false,listaPend=false;
function almacen(id=state.mapaFoco){
  let a=almacenes.get(id);
  if(!a){const C=CapasTablero.crear({capas:['Mediciones']});a={C,E:AreasTablero.estado({capas:C})};C.escucha(()=>{if(id===state.mapaFoco)programaLista();});almacenes.set(id,a);}
  return a;
}
const rej=m=>AreasTablero.rejilla(m.cols,m.filas);
// el tablero en metros (respecto a la esquina de A1): dónde empieza y cuánto mide
function vbMetros(m){const W=MapasTacticos.anchoPx(m),H=MapasTacticos.altoPx(m),o=MapasTacticos.origen(m),k=AreasTablero.aMetros(1,m.casilla);return {x:-o.x*k,y:-o.y*k,w:W*k,h:H*k};}
// el punto del tablero (en metros) bajo el puntero, y los metros por píxel de pantalla
function aTablero(e){const r=$('#mptab').getBoundingClientRect(),v=vbMetros(state.mapa);return {x:v.x+(e.clientX-r.left)/r.width*v.w,y:v.y+(e.clientY-r.top)/r.height*v.h};}
function uPant(){const t=$('#mptab'),m=state.mapa,w=t&&m?t.getBoundingClientRect().width:0;return w?vbMetros(m).w/w:.05;}
const elegida=()=>(med.sel&&almacen().E.forma(med.sel))||null;
const capaDeF=f=>almacen().C.elemento(f.id).capa;
const editable=f=>{if(!f)return false;const C=almacen().C,c=capaDeF(f);return C.visible(c)&&!C.bloqueada(c)&&C.elemento(f.id).visible;};
const numM=id=>Math.max(0,Number(String($(id).value).replace(',','.'))||0);
const colorElegido=()=>$('#mpa-color').value;
const duracionElegida=()=>($('#mpa-temporal').checked?Math.max(1,Math.min(600,Math.round(Number($('#mpa-segundos').value))||5)):0);
const redondea=v=>String(Math.round(v*100)/100);
const imanOn=()=>$('#mpa-iman').checked;
const imanta=(tipo,p)=>(imanOn()&&state.mapa?AreasTablero.puntoMagnetico(tipo,rej(state.mapa),p):p);
const avisoA=t=>{const a=$('#mpa-aviso');a.textContent=t;a.hidden=!t;};
const triVert=()=>med.forma==='triangulo'&&$('#mpa-modo').value==='vertices';
function leeParams(tipo){
  const dir=AreasTablero.norm(Number($('#mpa-dir').value)||0);
  switch(tipo){
    case 'cuadrado':return {lado:numM('#mpa-lado'),anclaje:$('#mpa-anclaje').value,dir};
    case 'circulo':return {radio:numM('#mpa-radio')};
    case 'cono':return {longitud:numM('#mpa-longitud'),angulo:Math.min(360,Math.max(1,numM('#mpa-angulo')||90)),dir};
    case 'linea':return {longitud:numM('#mpa-longitud'),grosor:numM('#mpa-grosor'),dir};
    case 'triangulo':return {modo:$('#mpa-modo').value,base:numM('#mpa-base'),altura:numM('#mpa-altura'),dir};
  }
  return {};
}
// los campos que tocan a la forma del panel, y el aviso de «Editando…»
function muestraCampos(){
  for(const b of document.querySelectorAll('#mpmedir [data-forma]'))b.setAttribute('aria-pressed',String(b.dataset.forma===med.forma));
  for(const el of document.querySelectorAll('#mpmedirop [data-para]')){
    let ver=el.dataset.para.split(' ').includes(med.forma);
    if(ver&&el.dataset.modo&&med.forma==='triangulo')ver=$('#mpa-modo').value===el.dataset.modo;
    if(ver&&el.querySelector('#mpa-dir')&&med.forma==='cuadrado')ver=$('#mpa-anclaje').value==='esquina';
    el.hidden=!ver;
  }
  const ed=med.editando&&almacen().E.forma(med.editando);
  $('#mpa-editando').hidden=!ed;
  if(ed)$('#mpa-editando b').textContent=AreasTablero.describe(ed);
}
function marcaColor(){
  const p=$('#mpa-colores');
  if(!p.firstChild)p.innerHTML=AreasTablero.COLORES.map(([c,n])=>`<button type="button" data-color="${c}" style="--mc:${c}" aria-label="${n}" title="${n}" aria-pressed="false"></button>`).join('');
  for(const b of p.querySelectorAll('[data-color]'))b.setAttribute('aria-pressed',String(b.dataset.color===colorElegido().toLowerCase()));
}
// el panel enseña los valores de la forma elegida: forma, tamaños, dirección, color y duración
function sincroniza(f){
  med.forma=f.tipo;
  const pon=(id,v)=>{const e=$(id);if(v!=null&&document.activeElement!==e)e.value=typeof v==='number'?redondea(v):v;};
  pon('#mpa-lado',f.lado);pon('#mpa-anclaje',f.anclaje);pon('#mpa-radio',f.radio);pon('#mpa-longitud',f.longitud);pon('#mpa-angulo',f.angulo);
  pon('#mpa-grosor',f.grosor);pon('#mpa-modo',f.modo);pon('#mpa-base',f.base);pon('#mpa-altura',f.altura);pon('#mpa-dir',f.dir);
  if(f.color)$('#mpa-color').value=f.color;
  $('#mpa-fijo').checked=!f.duracion;$('#mpa-temporal').checked=!!f.duracion;
  if(f.duracion&&document.activeElement!==$('#mpa-segundos'))$('#mpa-segundos').value=f.duracion;
  marcaColor();muestraCampos();
}
/* ---- pintar: las formas, lo de encima, el panel y la lista de capas */
function pintaAreas(){
  const g=$('#mpareas'),m=state.mapa;
  if(g&&m){
    const {C,E}=almacen(),R=rej(m),u=uPant(),opacidad=f=>E.opacidad(f),limites=vbMetros(m);   // las etiquetas, aparte y encima de todo: así no se pisan entre capas
    g.innerHTML=C.dibuja({R,u,opacidad,seleccion:med.sel,etiquetas:false})
      .map(r=>`<g class="mp-capa${C.bloqueada(r.capa)?' bloq':''}" data-capa="${esc(r.capa)}"${r.visible?'':' display="none"'}>${r.svg}</g>`).join('')
      +`<g class="mp-etiquetas">${AreasTablero.placasCapas(C,R,{u,opacidad,limites})}</g>`;
  }
  pintaSobre();pintaEstado();
}
function pintaSobre(){
  const s=$('#mpsobre'),t=$('#mptab');if(!s||!t)return;
  const u=uPant(),sel=elegida(),col=colorElegido(),F=n=>Math.round(n*1000)/1000;
  let o=sel&&editable(sel)?AreasTablero.svgAsas(sel,u):'';
  if(med.triangulo){
    const pts=[...med.triangulo,...(med.cursor&&med.triangulo.length<3?[[med.cursor.x,med.cursor.y]]:[])];
    o+=`<path d="M${pts.map(q=>F(q[0])+' '+F(q[1])).join('L')}${pts.length>=3?'Z':''}" fill="${col}" fill-opacity=".15" stroke="${col}" stroke-width="${F(2*u)}" stroke-dasharray="${F(6*u)} ${F(4*u)}"/>`
      +med.triangulo.map(q=>`<circle cx="${F(q[0])}" cy="${F(q[1])}" r="${F(5*u)}" fill="${col}"/>`).join('');
  }
  if(med.colocando&&med.cursor&&imanOn())o+=`<circle class="mp-iman" cx="${F(med.cursor.x)}" cy="${F(med.cursor.y)}" r="${F(6*u)}" fill="none" stroke="${col}" stroke-width="${F(2*u)}"/><circle cx="${F(med.cursor.x)}" cy="${F(med.cursor.y)}" r="${F(2*u)}" fill="${col}"/>`;
  s.innerHTML=o;
  t.classList.toggle('colocando',med.colocando);
}
function pintaEstado(){
  const m=state.mapa;if(!m)return;
  const {C,E}=almacen(),sel=elegida(),n=E.formas.length;
  let x=n?`${n} ${n===1?'forma':'formas'} en el tablero`:'Sin formas en el tablero';
  if(sel)x+=` · elegida: ${AreasTablero.etiqueta(sel,rej(m))}${sel.duracion?` (desaparece a los ${sel.duracion} s)`:''}`;
  if(med.triangulo)x+=` · triángulo: faltan ${3-med.triangulo.length} vértices`;
  x+=`. Se colocan en la capa «${C.capa(C.activa()).nombre}».`;
  const e=$('#mpa-estado');if(e.textContent!==x)e.textContent=x;
  $('#mpa-borrar').disabled=!editable(sel);$('#mpa-efecto').hidden=!sel;$('#mpa-todas').disabled=!n;
  $('#mpa-colocar').setAttribute('aria-pressed',String(med.colocando));
}
// tras cada cambio de las mediciones: se repintan y, si el mapa está en la mesa, se renueva
const cambioA=()=>{pintaAreas();programaLista();mesaViva();};
function elige(id){
  med.sel=id;
  if(med.editando&&med.editando!==id)med.editando=null;
  const f=elegida();
  if(f)sincroniza(f);else muestraCampos();
  pintaAreas();programaLista();
}
const cambiaSel=nueva=>{const f=almacen().E.cambia(med.sel,nueva);if(f)sincroniza(f);return f;};
function ponMedir(on){
  med.on=!!on;
  if(!med.on){ponColocar(false);med.editando=null;}
  $('#mpmedir').hidden=$('#mpmedirop').hidden=!(state.mapa&&med.on);$('#mp-medir').setAttribute('aria-pressed',String(med.on));
  if(med.on){marcaColor();muestraCampos();}
  pintaAreas();
}
function ponColocar(on){
  med.colocando=!!on;
  if(!on){med.triangulo=null;med.cursor=null;avisoA('');}
  pintaSobre();pintaEstado();
}
function edita(id){
  ponMedir(true);
  med.editando=id;elige(id);
  const p=$('#mpmedirop');p.scrollIntoView({block:'nearest'});
  const primero=p.querySelector('[data-para]:not([hidden]) :is(input,select)');if(primero)primero.focus({preventScroll:true});
}
function borra(id){
  if(!id||!almacen().E.quita(id))return;
  if(med.sel===id)med.sel=null;if(med.editando===id)med.editando=null;
  muestraCampos();cambioA();
}
const borraElegida=()=>{const f=elegida();if(editable(f))borra(f.id);};
/* duración: un temporizador quita cada forma temporal al cumplirse su tiempo, en todos los mapas tácticos (también con la ventana en segundo plano, que no pinta
   fotogramas: la mesa debe verla desaparecer igual); mientras se ve, el desvanecido se pinta a cada fotograma */
let purgaT=0;
function quitadas(fuera){
  if(fuera.some(f=>f.id===med.sel))med.sel=null;
  if(fuera.some(f=>f.id===med.editando)){med.editando=null;muestraCampos();}
}
function programaPurga(){
  clearTimeout(purgaT);purgaT=0;
  const t=Date.now();let min=Infinity;
  for(const a of almacenes.values())for(const f of a.E.formas)if(f.duracion)min=Math.min(min,a.E.resta(f,t));
  if(min===Infinity)return;
  purgaT=setTimeout(()=>{
    let algo=false;
    for(const [id,a] of almacenes){const fuera=a.E.purga();if(fuera.length){algo=true;if(id===state.mapaFoco)quitadas(fuera);}}
    if(algo)cambioA();
    programaPurga();
  },Math.max(0,min*1000)+15);
}
function latido(){
  const {E}=almacen(),fuera=E.purga();
  quitadas(fuera);
  if(fuera.length)cambioA();else if(E.formas.some(f=>E.opacidad(f)<1))pintaAreas();
  if(E.temporales())requestAnimationFrame(latido);else latiendo=false;
}
const arranca=()=>{programaPurga();if(!latiendo&&almacen().E.temporales()){latiendo=true;requestAnimationFrame(latido);}};
function nuevaForma(props){
  const f=almacen().E.anade({...props,color:colorElegido(),duracion:duracionElegida()});
  med.sel=f.id;med.editando=null;arranca();sincroniza(f);
  return f;
}
// el asa de la forma elegida bajo el puntero (a menos de IMAN_PX px de pantalla), la más cercana
function asaEn(f,p){
  const u=uPant();let mejor=null,dm=IMAN_PX*u;
  for(const h of AreasTablero.asas(f)){const d=Math.hypot(h.x-p.x,h.y-p.y);if(d<=dm){dm=d;mejor=h;}}
  return mejor;
}
/* ---- gestos sobre el tablero */
function empiezaPresion(e,id){
  clearTimeout(presionA);presionA=0;
  if(e.pointerType==='mouse'||med.colocando)return;
  const x=e.clientX,y=e.clientY;
  presionA=setTimeout(()=>{presionA=0;if(!gestoA||gestoA.tipo!=='tocar'||gestoA.id!==id)return;gestoA=null;menuA=Date.now();anulaClic=Date.now();abreMenuForma(id,x,y);},PRESION_MS);
}
const cancelaPresion=()=>{clearTimeout(presionA);presionA=0;};
document.addEventListener('pointerdown',e=>{
  if(esJug()||!state.mapa||(e.button&&e.button>0))return;
  const tab=e.target.closest&&e.target.closest('#mptab');if(!tab||e.target.closest('.mtk'))return;
  const {C}=almacen(),p=aTablero(e),sel=elegida(),enSobre=!!e.target.closest('#mpsobre'),forma=e.target.closest('#mpareas .mp-area');
  const base={pid:e.pointerId,x0:e.clientX,y0:e.clientY};
  const h=editable(sel)&&asaEn(sel,p);
  if(h){
    e.preventDefault();
    gestoA={...base,tipo:'asa',asa:h,desfase:h.tipo==='origen'?{x:sel.origen.x-p.x,y:sel.origen.y-p.y}:null};
    try{tab.setPointerCapture(e.pointerId);}catch{}
    return;
  }
  if(med.colocando&&enSobre){
    e.preventDefault();$('#mpvista').focus({preventScroll:true});
    const c=C.capa(C.activa());
    if(!c.visible||c.bloqueada){avisoA(`La capa «${c.nombre}» está ${c.visible?'bloqueada':'oculta'}: elige otra en «Capas» o ${c.visible?'desbloquéala':'muéstrala'}.`);return;}
    avisoA('');
    try{tab.setPointerCapture(e.pointerId);}catch{}
    if(triVert()){
      const q=imanta('triangulo',p);
      med.triangulo=[...(med.triangulo||[]),[q.x,q.y]];med.cursor=q;gestoA={...base,tipo:'tri'};pintaSobre();pintaEstado();
      return;
    }
    nuevaForma({tipo:med.forma,...leeParams(med.forma),origen:imanta(med.forma,p)});
    gestoA={...base,tipo:'nueva'};cambioA();
    return;
  }
  if(forma){const f=almacen().E.forma(forma.dataset.id);if(f&&editable(f)){gestoA={...base,tipo:'tocar',id:f.id};empiezaPresion(e,f.id);}return;}
  if(med.sel)elige(null);   // el fondo del tablero suelta la elegida
});
document.addEventListener('pointermove',e=>{
  const g=gestoA;
  if(!g){   // al colocar, sin pulsar: el punto magnético (y el triángulo por vértices) siguen al puntero
    if(med.colocando&&state.mapa&&e.target.closest&&e.target.closest('#mpsobre')){med.cursor=imanta(triVert()?'triangulo':med.forma,aTablero(e));pintaSobre();}
    return;
  }
  if(e.pointerId!==g.pid||!state.mapa||!$('#mptab'))return;
  const lejos=Math.hypot(e.clientX-g.x0,e.clientY-g.y0)>4,p=aTablero(e),sel=elegida();
  if(lejos&&presionA&&Math.hypot(e.clientX-g.x0,e.clientY-g.y0)>8)cancelaPresion();
  if(g.tipo==='nueva'&&sel&&lejos){const q=imanta(sel.tipo,p);cambiaSel(AreasTablero.estira(sel,q.x,q.y));pintaAreas();}
  else if(g.tipo==='asa'&&sel){
    const a=g.asa;
    if(a.tipo==='origen'){const q=imanta(sel.tipo,{x:p.x+g.desfase.x,y:p.y+g.desfase.y});cambiaSel(AreasTablero.mueve(sel,q.x-sel.origen.x,q.y-sel.origen.y));}
    else if(a.tipo==='vertice'){const q=imanta('triangulo',p);cambiaSel({...sel,puntos:sel.puntos.map((v,i)=>(i===a.i?[q.x,q.y]:v))});}
    else{const q=imanta(sel.tipo,p);cambiaSel(AreasTablero.estira(sel,q.x,q.y));}
    pintaAreas();
  }else if(g.tipo==='tri'){med.cursor=imanta('triangulo',p);pintaSobre();}
  else if(g.tipo==='tocar'&&lejos)g.movido=true;
});
function finGestoA(e,cancelado){
  const g=gestoA;if(!g||e.pointerId!==g.pid)return;
  gestoA=null;cancelaPresion();
  if(cancelado||!state.mapa||!$('#mptab')){pintaAreas();return;}
  const lejos=Math.hypot(e.clientX-g.x0,e.clientY-g.y0)>4;
  if(g.tipo==='tri'&&med.triangulo){
    if(lejos&&med.triangulo.length===1){const q=imanta('triangulo',aTablero(e));med.triangulo.push([q.x,q.y]);}   // arrastrar desde el primer vértice marca también el segundo
    if(med.triangulo.length>=3){nuevaForma({tipo:'triangulo',modo:'vertices',puntos:med.triangulo.slice(0,3)});med.triangulo=null;med.cursor=null;}
    cambioA();
  }else if(g.tipo==='tocar'){if(!lejos&&!g.movido)elige(g.id);}
  else cambioA();
}
document.addEventListener('pointerup',e=>finGestoA(e,false));
document.addEventListener('pointercancel',e=>finGestoA(e,true));
// tras abrir el menú con una pulsación larga, el clic que viene al soltar no debe cerrarlo
window.addEventListener('click',e=>{if(anulaClic&&Date.now()-anulaClic<800&&!(e.target.closest&&e.target.closest('#mtmenu'))){e.stopPropagation();e.preventDefault();}anulaClic=0;},true);
document.addEventListener('contextmenu',e=>{
  if(esJug()||!state.mapa)return;
  const forma=e.target.closest&&e.target.closest('#mptab #mpareas .mp-area');if(!forma)return;   // fuera de las formas, los menús de mapa-exploracion.js
  const f=almacen().E.forma(forma.dataset.id);if(!editable(f))return;
  e.preventDefault();
  if(Date.now()-menuA<1000)return;   // la pulsación larga ya lo abrió
  abreMenuForma(f.id,e.clientX,e.clientY);
});
document.addEventListener('keydown',e=>{
  if(esJug()||!state.mapa||e.altKey||e.ctrlKey||e.metaKey)return;
  const t=e.target;if(t.closest&&(t.closest('input,select,textarea,[contenteditable],#mtmenu,dialog')||(t!==document.body&&!t.closest('#mappanel'))))return;
  const p=$('#mappanel');if(!p||!p.getClientRects().length)return;
  if(e.key==='Escape'){
    if(med.colocando||med.triangulo){e.preventDefault();ponColocar(false);}
    else if(med.editando){e.preventDefault();med.editando=null;muestraCampos();}
    else if(med.sel){e.preventDefault();elige(null);}
  }else if((e.key==='Delete'||e.key==='Backspace')&&editable(elegida())){e.preventDefault();borraElegida();}
});
/* ---- menú de una forma: clic derecho o pulsación larga. Usa el menú de los mapas tácticos (#mtmenu), anclado al punto del tablero */
function anclaEn(cx,cy){
  const t=$('#mptab');let a=$('#mpancla');
  if(!a){a=document.createElement('span');a.id='mpancla';a.className='mp-ancla';a.setAttribute('aria-hidden','true');}
  if(a.parentNode!==t)t.append(a);
  const r=t.getBoundingClientRect();a.style.left=((cx-r.left)/r.width*100)+'%';a.style.top=((cy-r.top)/r.height*100)+'%';
  return a;
}
/* una medición pasa a ser un efecto del mapa (fuego, hielo, una zona marcada…) en las casillas que cubre: a diferencia de la medición, se guarda con el combate. La medición se va: ya no hace falta */
function menuEfecto(an,id){
  const f=almacen().E.forma(id);if(!f||!state.mapa)return;const C=AreasTablero.casillas(f,rej(state.mapa)).celdas.map(c=>[c.i,c.j]);
  if(!C.length){toast('Esa forma no cubre ni media casilla: hazla más grande');return;}
  mtMenuAbre(an,'Dejar un efecto en su área',xpEfectos().map(e=>({t:e.n,img:e.img,fn:()=>{if(!xpPonEfecto(e.id,C,e.id==='zona'?f.color:null))return;if(editable(almacen().E.forma(id)))borra(id);}})));
}
function ponDur(id,s){const f=almacen().E.cambiaDuracion(id,s);if(f&&med.sel===id)sincroniza(f);arranca();cambioA();}
function abreMenuForma(id,cx,cy,vista='principal'){
  const {C,E}=almacen(),f=E.forma(id);if(!f||!$('#mptab'))return;
  const marca=(on,t)=>(on?'✓ ':'')+t,volver={t:'‹ Volver',fn:()=>abreMenuForma(id,cx,cy)},FIJAS=[3,5,10,30];
  let items;
  if(vista==='duracion')items=[{t:marca(!f.duracion,'Fija (hasta borrarla)'),fn:()=>ponDur(id,0)},...FIJAS.map(s=>({t:marca(f.duracion===s,`Desaparece en ${s} s`),fn:()=>ponDur(id,s)})),
    {t:marca(!!f.duracion&&!FIJAS.includes(f.duracion),'Otra duración…'),fn:async()=>{
      const v=await Dlg.texto('Segundos hasta que desaparezca (de 1 a 600)',{valor:String(f.duracion||15),aceptar:'Aplicar'});if(v===null)return;
      const s=Math.round(Number(String(v).replace(',','.')));if(!(s>=1&&s<=600)){toast('Escribe un número de segundos entre 1 y 600');return;}
      if(almacen().E.forma(id))ponDur(id,s);}},volver];
  else if(vista==='capa'){const mia=C.elemento(id).capa;items=[...C.capas().reverse().map(c=>({t:marca(c.id===mia,c.nombre),fn:()=>{C.mueveA(id,c.id);if(!editable(E.forma(id))&&med.sel===id)med.sel=null;cambioA();}})),volver];}
  else{
    items=[{t:'Dejar un efecto en sus casillas…',fn:()=>menuEfecto(anclaEn(cx,cy),id)},{t:'Editar',fn:()=>edita(id)},{t:'Cambiar duración…',fn:()=>abreMenuForma(id,cx,cy,'duracion')}];
    if(C.capas().length>1)items.push({t:'Mover a otra capa…',fn:()=>abreMenuForma(id,cx,cy,'capa')});
    items.push({t:'Borrar',peligro:true,fn:()=>borra(id)});
  }
  mtMenuAbre(anclaEn(cx,cy),AreasTablero.etiqueta(f,rej(state.mapa)),items);
  const q=$('#mtmenu .mtq');if(q)q.classList.add('nou');   // el título va en metros: que el conversor de unidades de la app no lo cambie (se marca antes de que lo vea)
}
/* ---- panel «Medir áreas» */
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('#mpmedir [data-forma],#mpmedir [data-mpm],#mpmedirop [data-mpm],#mpmedirop [data-color]');if(!b||esJug()||!state.mapa)return;
  const sel=elegida();
  if(b.dataset.forma){
    // editando una forma, el botón la convierte en otra (conserva sitio, color y duración)
    if(med.editando&&sel&&sel.id===med.editando){
      if(sel.tipo!==b.dataset.forma&&editable(sel)){med.forma=b.dataset.forma;muestraCampos();cambiaSel(AreasTablero.convierte(sel,med.forma,leeParams(med.forma)));cambioA();}
      return;
    }
    med.forma=b.dataset.forma;med.triangulo=null;
    if(sel&&sel.tipo!==med.forma)med.sel=null;   // los campos pasan a ser los de la forma nueva
    muestraCampos();ponColocar(true);pintaAreas();return;
  }
  if(b.dataset.color){ponColor(b.dataset.color);return;}
  switch(b.dataset.mpm){
    case 'colocar':ponColocar(!med.colocando);break;
    case 'listo':med.editando=null;muestraCampos();break;
    case 'borrar':borraElegida();break;
    case 'efecto':if(sel)menuEfecto(b,sel.id);break;
    case 'todas':almacen().E.borraTodas();med.sel=med.editando=null;med.triangulo=null;muestraCampos();cambioA();break;
  }
});
function ponColor(c){if(!AreasTablero.colorOk(c))return;$('#mpa-color').value=c;marcaColor();const sel=elegida();if(editable(sel)){cambiaSel({...sel,color:c});cambioA();}else pintaSobre();}
// la duración también vale para la forma elegida (de fija a temporal y al revés; el tiempo cuenta desde el cambio)
const aplicaDuracion=()=>{const sel=elegida();if(!editable(sel))return;ponDur(sel.id,duracionElegida());};
document.addEventListener('input',e=>{
  const t=e.target;if(!t.closest||!t.closest('#mpmedirop')||esJug()||!state.mapa)return;
  if(t.id==='mpa-color'){ponColor(t.value);return;}
  if(t.id==='mpa-segundos'){$('#mpa-temporal').checked=true;aplicaDuracion();return;}
  if(!t.closest('[data-para]'))return;
  muestraCampos();
  const sel=elegida();
  if(!editable(sel)||sel.tipo!==med.forma)return;
  const p=leeParams(sel.tipo);
  if(sel.tipo==='triangulo'&&p.modo!==sel.modo){if(med.editando===sel.id){cambiaSel(AreasTablero.convierte(sel,'triangulo',p));cambioA();}return;}
  if(sel.tipo==='triangulo'&&sel.modo==='vertices')return;
  cambiaSel({...sel,...p});cambioA();
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t.closest||!t.closest('#mpmedirop')||esJug()||!state.mapa)return;
  if(t.id==='mpa-fijo'||t.id==='mpa-temporal')aplicaDuracion();
  else if(t.id==='mpa-iman')pintaSobre();
});
/* ---- la lista de capas (arriba, la que se dibuja encima). Se rehace cuando cambia el almacén */
const ICONO={
  ojo:'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>',
  oculto:'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2" opacity=".45"/><path d="M4 4l16 16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  cerrado:'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  abierto:'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V8a4 4 0 0 1 7.6-1.7" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
};
function programaLista(){if(listaPend)return;listaPend=true;requestAnimationFrame(()=>{listaPend=false;listaCapas();});}
function listaCapas(){
  const ul=$('#mpcapaslista');if(!ul||!state.mapa)return;
  const {C}=almacen(),capas=C.capas().reverse(),act=C.activa();
  let h='';
  for(const c of capas){
    const n=C.cuenta(c.id),nom=esc(c.nombre),es=c.id===act,ci=esc(c.id);
    h+=`<li class="mp-capa-li" data-capa="${ci}" aria-current="${es}"><div class="mp-capa-fila">`
      +`<button type="button" class="btn sm mp-ic" data-accion="ver" aria-pressed="${!c.visible}" aria-label="${c.visible?'Ocultar':'Mostrar'} la capa ${nom}" title="${c.visible?'Ocultar':'Mostrar'}">${c.visible?ICONO.ojo:ICONO.oculto}</button>`
      +`<button type="button" class="btn sm mp-ic" data-accion="bloquear" aria-pressed="${c.bloqueada}" aria-label="${c.bloqueada?'Desbloquear':'Bloquear'} la capa ${nom}" title="${c.bloqueada?'Desbloquear':'Bloquear'}">${c.bloqueada?ICONO.cerrado:ICONO.abierto}</button>`
      +(med.renombrando===c.id
        ?`<input type="text" class="mp-renombre" value="${nom}" maxlength="${CapasTablero.NOMBRE_MAX}" aria-label="Nombre de la capa" data-capa="${ci}">`
        :`<button type="button" class="btn sm mp-capa-nom" data-accion="activar" aria-label="Capa ${nom}${es?' (activa)':''}: ${n} ${n===1?'elemento':'elementos'}" title="Hacerla la capa activa">${nom}</button>`)
      +`<span class="mp-capa-n" aria-hidden="true">${n}</span>`
      +`<button type="button" class="btn sm mp-ic" data-accion="mas" aria-haspopup="menu" aria-label="Más de la capa ${nom}: subir, bajar, renombrar, borrar" title="Subir, bajar, renombrar o borrar">⋯</button></div>`;
    if(es){
      h+='<ul class="mp-capa-els">'+C.lista(c.id).map(e=>{
        const cl=C.clase(e.clase),t=esc(cl.describe?cl.describe(e):e.tipo),ei=esc(e.id);
        return `<li${e.id===med.sel?' aria-current="true"':''}><button type="button" class="btn sm mp-ic" data-accion="ver-el" data-id="${ei}" aria-pressed="${!e.visible}" aria-label="${e.visible?'Ocultar':'Mostrar'} ${t}">${e.visible?ICONO.ojo:ICONO.oculto}</button><button type="button" class="btn sm mp-el-nom" data-accion="elegir" data-id="${ei}">${t}</button></li>`;
      }).join('')+'</ul>';
    }
    h+='</li>';
  }
  $('#mpcapasn').textContent=`(${capas.length})`;
  if(ul.dataset.html===h)return;
  const a=document.activeElement,foco=a&&ul.contains(a)?[a.dataset.accion,(a.closest('[data-capa]')||{dataset:{}}).dataset.capa,a.dataset.id||null]:null;
  ul.innerHTML=h;ul.dataset.html=h;
  if(foco){const el=[...ul.querySelectorAll('[data-accion]')].find(b=>b.dataset.accion===foco[0]&&b.closest('[data-capa]').dataset.capa===foco[1]&&(b.dataset.id||null)===foco[2]);if(el)el.focus({preventScroll:true});}
  const r=ul.querySelector('.mp-renombre');if(r){r.focus();r.select();}
}
function terminaRenombre(guardar){
  const r=$('#mpcapaslista .mp-renombre'),id=med.renombrando;if(!r||!id)return;   // sin id: ya terminado (el focusout que sigue al Enter al rehacer la lista)
  med.renombrando=null;
  if(guardar)almacen().C.renombra(id,r.value);
  listaCapas();pintaEstado();
}
document.addEventListener('keydown',e=>{
  if(!e.target.classList||!e.target.classList.contains('mp-renombre'))return;
  if(e.key==='Enter'){e.preventDefault();terminaRenombre(true);}
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();terminaRenombre(false);}
});
document.addEventListener('focusout',e=>{if(e.target.classList&&e.target.classList.contains('mp-renombre'))terminaRenombre(true);});
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('#mpcapas [data-accion],#mpcapas [data-mpk]');if(!b||esJug()||!state.mapa)return;
  const {C}=almacen();
  if(b.dataset.mpk==='nueva'){const c=C.nuevaCapa(`Capa ${C.capas().length+1}`);med.renombrando=c.id;listaCapas();cambioA();return;}
  const id=b.closest('[data-capa]').dataset.capa;
  if(b.dataset.accion==='mas'){menuCapa(b,id);return;}
  accionCapa(id,b.dataset.accion,b.dataset.id);
});
// «⋯» de una capa: subir, bajar, renombrar y borrar, en el menú de siempre (así cada fila de la lista es de una sola línea)
function menuCapa(an,id){
  const {C}=almacen(),cs=C.capas(),i=cs.findIndex(c=>c.id===id),c=cs[i],n=C.cuenta(id);if(!c)return;
  mtMenuAbre(an,`Capa «${c.nombre}»`,[
    {t:'Subir (se dibuja encima)',off:i===cs.length-1,fn:()=>accionCapa(id,'subir')},
    {t:'Bajar',off:i===0,fn:()=>accionCapa(id,'bajar')},
    {t:'Renombrar',fn:()=>accionCapa(id,'renombrar')},
    {t:'Borrar todo de esta capa',off:!n,fn:()=>accionCapa(id,'vaciar')},
    {t:'Borrar la capa',peligro:true,off:!!n||cs.length===1,titulo:'Solo se puede borrar vacía y si hay otra',fn:()=>accionCapa(id,'borrar-capa')},
  ]);
  const t=document.querySelector('#mtmenu .mtq');if(t)t.classList.add('nou');
}
// doble clic en el nombre: renombrar
document.addEventListener('dblclick',e=>{const b=e.target.closest&&e.target.closest('#mpcapas [data-accion=activar]');if(b&&!esJug()&&state.mapa)accionCapa(b.closest('[data-capa]').dataset.capa,'renombrar');});
function accionCapa(id,accion,el){
  const {C,E}=almacen(),sel=elegida(),dejaSiEsDe=()=>{if(sel&&capaDeF(sel)===id)elige(null);};
  if(!C.capa(id))return;
  switch(accion){
    case 'ver':C.ponVisible(id,!C.visible(id));if(!C.visible(id))dejaSiEsDe();break;
    case 'bloquear':C.ponBloqueada(id,!C.bloqueada(id));if(C.bloqueada(id))dejaSiEsDe();break;
    case 'activar':C.ponActiva(id);break;
    case 'subir':C.mueveCapa(id,1);break;
    case 'bajar':C.mueveCapa(id,-1);break;
    case 'vaciar':C.vacia(id);if(sel&&!E.forma(sel.id)){med.sel=med.editando=null;muestraCampos();}break;
    case 'renombrar':med.renombrando=id;listaCapas();return;
    case 'borrar-capa':if(sel&&capaDeF(sel)===id)med.sel=med.editando=null;C.borraCapa(id);break;
    case 'ver-el':C.cambia(el,{visible:!C.elemento(el).visible});if(med.sel===el&&!C.elemento(el).visible)elige(null);break;
    case 'elegir':if(C.bloqueada(id)||!C.visible(id)||!C.elemento(el).visible){toast('Esa medición está en una capa oculta o bloqueada, o está oculta');break;}elige(el);break;
  }
  cambioA();
}
// al cambiar el tamaño del tablero (la ventana, la página; a doble página, al 100 % sigue también al alto de la vista), las letras y los bordes de las mediciones siguen a su tamaño en pantalla
if(typeof ResizeObserver==='function'){let w='';new ResizeObserver(en=>{const r=en[0].contentRect,x=Math.round(r.width)+'x'+Math.round(r.height);if(x!==w){w=x;if(state.mapa&&$('#mptab')){pintaAreas();leeEncuadre();mesaViva();}}}).observe($('#mpvista'));}
/* ---- la mesa: las mediciones de las capas visibles, dibujadas en el lienzo (bajo las fichas) */
function areasFirma(id){
  const a=almacenes.get(id);if(!a)return '';
  a.E.purga();
  const C=a.C;
  return C.capas().filter(c=>c.visible).map(c=>[c.id,C.lista(c.id).filter(e=>e.visible).map(e=>[e.id,e.tipo,e.datos])]).filter(x=>x[1].length);
}
async function areasEnLienzo(g,id,m,cw,ch){
  const a=almacenes.get(id),pl=planoMesa(m);if(!a&&!pl)return;if(a)a.E.purga();
  const v=vbMetros(m),R=rej(m),u=v.w/cw*1.3,capas=a?a.C.dibuja({R,u,etiquetas:false}).filter(r=>r.visible&&r.svg):[];
  if(!capas.length&&!pl)return;
  const s=`<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="${ch}" viewBox="${v.x} ${v.y} ${v.w} ${v.h}" preserveAspectRatio="none">${pl?`<style>${Plano.CSS}</style><g transform="scale(${AreasTablero.aMetros(1,1)})">${pl}</g>`:''}${capas.map(r=>r.svg).join('')}${capas.length?AreasTablero.placasCapas(a.C,R,{u,limites:v}):''}</svg>`;
  const im=await cargaImg('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s));
  if(im)g.drawImage(im,0,0,cw,ch);
}
/* ---- la zona del tablero que ve el máster (para que la mesa siga su zoom): la parte de #mptab que cabe en #mpvista, en fracciones del tablero y redondeada (que un
   píxel de más no vuelva a mandar la imagen). Al 100 % (ajustado), o si se ve entero, no hay zona: la mesa recibe el mapa entero. Si el tablero no está a la vista
   (otra página del libro), se queda la última zona que vio. Se lee al pintar, al desplazar la vista y al cambiar su tamaño. */
function leeEncuadre(){
  const id=state.mapaFoco,v=$('#mpvista'),t=$('#mptab');
  if(!state.mapa||!v||!t||!v.getClientRects().length)return;
  if(zoom===1){vistaEnc.delete(id);return;}
  const r=t.getBoundingClientRect(),c=v.getBoundingClientRect();if(!r.width||!r.height||!v.clientWidth||!v.clientHeight)return;
  const L=c.left+v.clientLeft,T=c.top+v.clientTop,q=n=>Math.round(Math.min(1,Math.max(0,n))*1000)/1000;
  const e={x0:q((L-r.left)/r.width),y0:q((T-r.top)/r.height),x1:q((L+v.clientWidth-r.left)/r.width),y1:q((T+v.clientHeight-r.top)/r.height)};
  if(e.x1-e.x0>=.999&&e.y1-e.y0>=.999||e.x1<=e.x0||e.y1<=e.y0)vistaEnc.delete(id);else vistaEnc.set(id,e);
}
$('#mpvista').addEventListener('scroll',()=>{leeEncuadre();mesaViva();},{passive:true});
// la zona que enseña la mesa de un mapa: la del zoom del máster, salvo que su ajuste diga «el mapa entero» (mesaZoom:false)
const mesaEncuadre=id=>{const m=state.mapasTacticos.find(x=>x.id===id);return m&&m.mesaZoom===false?null:vistaEnc.get(id)||null;};
/* ---------- la mesa: qué zona enseña y sus mediciones (el mapa y las fichas los pone js/mesa/mesa-estudio.js, tacCapa) ---------- */
const cargaImg=src=>new Promise(res=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>res(null);im.src=src;});
/* las mediciones de las capas visibles, como una imagen transparente del tablero entero. Se dibuja aparte: mientras tanto vale la anterior y, al acabar, la mesa se renueva */
const areasMesa=new Map();   // por mapa táctico: {f: lo dibujado (o dibujándose), src}
/* lo que ven los jugadores del plano: puertas, ventanas y objetos (los que no son solo del máster), y las paredes si el dibujo no las trae (`dib`, en la sección «Mapas»). Con niebla, solo lo que
   toca una casilla descubierta: ni una puerta sin descubrir sale de la app */
const vistoDe=m=>{const n=m.niebla&&m.niebla.on?m.niebla:null;return n?(x,y)=>Niebla.visto(n,x,y):null;};
const planoMesa=m=>m.plano?Plano.svgMesa(m.plano,vistoDe(m)):'';
function mesaAreas(id,m){
  const F=areasFirma(id),pl=planoMesa(m);if(!(F&&F.length)&&!pl){areasMesa.delete(id);return '';}
  const f=JSON.stringify([F,pl,m.w,m.h,m.casilla,m.offx,m.offy,m.cols,m.filas]),a=areasMesa.get(id);if(a&&a.f===f)return a.src;
  const n={f,src:a?a.src:''};areasMesa.set(id,n);
  (async()=>{const W=MapasTacticos.anchoPx(m),H=MapasTacticos.altoPx(m),k=2048/Math.max(W,H),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(W*k));cv.height=Math.max(1,Math.round(H*k));
    await areasEnLienzo(cv.getContext('2d'),id,m,cv.width,cv.height);if(areasMesa.get(id)!==n)return;
    n.src=cv.toDataURL('image/webp',.9);if(!n.src.startsWith('data:image/webp'))n.src=cv.toDataURL('image/png');mesaViva();})().catch(e=>console.warn('mediciones en la mesa',e));
  return n.src;
}
/* ---- a tamaño real: la parte del mapa que cabe en la mesa con casillas de 2,5 cm. cj: lo que mide la capa en el monitor (tacCaja). {real, enc: la zona (null: cabe entero)}, o null si no se
   sabe lo que mide el monitor o el mapa lo tiene quitado. La esquina de la zona (en píxeles de la imagen) se recuerda por mapa; de partida, el centro */
const CASILLA_CM=2.5,zonas=new Map();
function mesaReal(id,m,cj){
  const t=state.mapasTacticos.find(x=>x.id===id);if(!m||!cj||t&&t.mesaReal===false)return null;
  const W=MapasTacticos.anchoPx(m),H=MapasTacticos.altoPx(m),cs=m.casilla,o=MapasTacticos.origen(m),w=Math.min(W,cj.cm/CASILLA_CM*cs),h=Math.min(H,cj.alto/CASILLA_CM*cs);
  const z=zonas.get(id)||{x:(W-w)/2,y:(H-h)/2},enc0=(v,o0,tope)=>Math.min(tope,Math.max(0,o0+Math.round((v-o0)/cs)*cs));   // de casilla en casilla, sin salirse
  const x=enc0(z.x,o.x,W-w),y=enc0(z.y,o.y,H-h);
  return {real:true,enc:w<W||h<H?{x0:x/W,y0:y/H,x1:(x+w)/W,y1:(y+h)/H}:null};
}
TAC.zona=(id,m,cj)=>mesaReal(id,m,cj)||{real:false,enc:mesaEncuadre(id)};
TAC.mueve=(id,dx,dy,cj)=>{const m=mtD(id).mapa,z=mesaReal(id,m,cj);if(!z||!z.enc)return;zonas.set(id,{x:z.enc.x0*MapasTacticos.anchoPx(m)+dx*m.casilla,y:z.enc.y0*MapasTacticos.altoPx(m)+dy*m.casilla});marcoPinta();mesaViva();};
TAC.areas=mesaAreas;
TAC.vivo=(id,m)=>m.plano?Plano.vivo(m.plano,{visto:vistoDe(m)}):null;   // lo que se mueve: los objetos y los efectos que ya ven los jugadores; lo dibuja la propia mesa (MapaVivo)
TAC.imgs=(id,m)=>m.plano?Plano.imagenes(m.plano,vistoDe(m)):[];   // los objetos que son una imagen del máster
TAC.medios=(id,m)=>{if(!m.plano)return null;const c=m.casilla,o=MapasTacticos.origen(m);return Plano.medios(m.plano,{W:MapasTacticos.anchoPx(m)/c,H:MapasTacticos.altoPx(m)/c,X:o.x/c,Y:o.y/c,visto:vistoDe(m),tapa:!!(m.niebla&&m.niebla.on)});};   // y los vídeos: el fondo, los objetos y los efectos sobre todo el mapa (MapaVideo)
/* la leyenda de la mesa, como imagen: la del mapa, solo con lo que ya ven los jugadores. Igual que las mediciones: mientras se dibuja vale la anterior */
const leyendas=new Map();   // por mapa táctico: {f: su dibujo, src}
TAC.leyenda=(id,m)=>{
  const L=m.plano&&Plano.svgLeyenda(m.plano,vistoDe(m));if(!L){leyendas.delete(id);return '';}
  const a=leyendas.get(id);if(a&&a.f===L.svg)return a.src;
  const n={f:L.svg,src:a?a.src:''};leyendas.set(id,n);
  cargaImg('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(L.svg)).then(im=>{if(!im||leyendas.get(id)!==n)return;
    const cv=document.createElement('canvas');cv.width=L.w;cv.height=L.h;cv.getContext('2d').drawImage(im,0,0);n.src=cv.toDataURL('image/png');mesaViva();}).catch(e=>console.warn('leyenda en la mesa',e));
  return n.src;
};
/* una ficha soltada en la propia ventana de mesa (o en un dispositivo): lo mismo que en este tablero. Si hay una pared en medio, vuelve a su sitio */
TAC.coloca=(mapa,id,x,y)=>{
  const d=mtD(mapa),c=d&&d.creatures.find(k=>k.id===id),m=d&&d.mapa,n=c&&m&&MapasTacticos.limitar(m,Math.round(x),Math.round(y),tamDe(c));
  if(n&&!xpLlega(c,n.x,n.y,mapa)){toast(`${c.name}: hay una pared o una puerta cerrada en medio`,5000);mesaTacRepite();return false;}
  return colocarEn(id,x,y,mapa);
};
/* el marco del tablero: qué zona ve la mesa. Se mueve arrastrando su etiqueta o con las flechas */
const mesaCaja=()=>{const en=state.mapa&&mesaTacDe(state.mapaFoco);return en?tacCaja(en.c,en.n,en.E):null;};   // lo que mide en el monitor el sitio del mapa en foco, si está puesto
function marcoPinta(){
  {const b=$('#mp-real'),t=state.mapasTacticos.find(x=>x.id===state.mapaFoco),cj=mesaCaja();b.hidden=!cj;b.setAttribute('aria-pressed',String(!(t&&t.mesaReal===false)));}
  const tab=$('#mptab');let f=$('#mpmarco');
  const r=tab&&state.mapa?mesaReal(state.mapaFoco,state.mapa,mesaCaja()):null;
  if(!r||!r.enc){if(f)f.remove();return;}
  if(!f){f=document.createElement('div');f.id='mpmarco';f.className='mp-marco';f.innerHTML='<button type="button" title="Lo que se ve en la mesa a tamaño real. Arrástralo, o muévelo con las flechas, para enseñar otra zona">✥ Mesa</button>';tab.append(f);marcoMueve(f.firstChild);}
  const e=r.enc,p=v=>Math.round(v*1e4)/100+'%';f.style.left=p(e.x0);f.style.top=p(e.y0);f.style.width=p(e.x1-e.x0);f.style.height=p(e.y1-e.y0);
}
function marcoMueve(b){
  const pone=(dx,dy,z)=>{zonas.set(state.mapaFoco,{x:z.x+dx,y:z.y+dy});marcoPinta();},ahora=()=>{const e=(mesaReal(state.mapaFoco,state.mapa,mesaCaja())||{}).enc||{x0:0,y0:0},W=MapasTacticos.anchoPx(state.mapa),H=MapasTacticos.altoPx(state.mapa);return {x:e.x0*W,y:e.y0*H};};
  let a=null;
  b.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();e.stopPropagation();b.focus({preventScroll:true});a={x:e.clientX,y:e.clientY,z:ahora()};try{b.setPointerCapture(e.pointerId);}catch{}});
  b.addEventListener('pointermove',e=>{if(!a)return;const r=$('#mptab').getBoundingClientRect();pone((e.clientX-a.x)/r.width*MapasTacticos.anchoPx(state.mapa),(e.clientY-a.y)/r.height*MapasTacticos.altoPx(state.mapa),a.z);});
  const fin=()=>{if(!a)return;a=null;mesaViva();};b.addEventListener('pointerup',fin);b.addEventListener('pointercancel',fin);
  b.addEventListener('click',e=>e.stopPropagation());
  b.addEventListener('keydown',e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;e.preventDefault();e.stopPropagation();const cs=state.mapa.casilla;pone(d[0]*cs,d[1]*cs,ahora());mesaViva();});
}
document.addEventListener('hdm-mesa-medida',()=>{marcoPinta();mesaViva();});   // se abrió la ventana, cambió de monitor o se corrigió su medida
const mesaVentana=id=>{const m=state.mapasTacticos.find(x=>x.id===id);return m&&m.mesa==='fija'?m.ventana:1;};
/* «Mostrar en la mesa»: el mapa en foco va a su ventana. Si la escena puesta ya tiene un sitio para el mapa táctico (preparada en la Pantalla del máster), usa ese y respeta el resto;
   si no, una escena solo con él. Otra vez, lo quita */
function mesaMostrar(id=state.mapaFoco){
  if(!app()){toast('La ventana de mesa solo existe en la app de escritorio');return;}
  const nom=mtNombre(id),en=mesaTacDe(id);
  if(!mtD(id).mapa){toast('Este mapa táctico no tiene mapa');return;}
  if(en){
    if(en.E.capas.filter(c=>c.visible).length>1)mesaVivaEdita(en.n,L=>{const c=L.find(x=>x.id===en.c.id);if(!c)return false;c.visible=false;});
    else{const v=mesaVent(en.n);v.que='nada';v.titulo='';mesaManda({tipo:'limpiar',ventana:en.n});mesaPanelRender();}
    pinta();return;}
  const n=mesaVentana(id),o=mtFijaDe(1),m=state.mapasTacticos.find(x=>x.id===id),mt=m&&m.mesa==='fija'?id:'foco';
  if(n===1&&o&&o.id!==id){toast(`La ventana 1 la tiene fijada «${o.nombre}»: cambia su ajuste de mesa o fija este mapa en otra ventana`,6000);return;}
  const v=mesaViva1(n),c=v&&v.capas.find(x=>x.tipo==='mapa'&&x.mt);
  if(c)mesaVivaEdita(n,L=>{const x=L.find(k=>k.id===c.id);if(!x)return false;x.mt=mt;x.visible=true;});
  else mesaVivaEdita(n,null,{aspecto:'auto',fondo:'#2b2f26',capas:[{tipo:'mapa',mt,x:0,y:0,w:100,h:100}]},{telon:false});
  toast(`«${nom}» en la mesa`+(n>1?` (ventana ${n})`:''),4000);pinta();
}
const mesaViva=mesaTacRefresca;   // al día: la mesa enseña este mismo mapa y se renueva sola con cada cambio
/* «Usar el de la mesa»: la imagen que ya está puesta (o preparada) en una ventana pasa a ser el mapa de este combate, y en la mesa queda enlazada con él */
function mesaTraer(an){
  const id=state.mapaFoco,L=mesaImagenes(),usa=async x=>{if(await ponerImagen({nid:x.nid,url:null},id)){mesaTactiza(x.nid,id);toast('La mesa y el combate enseñan ya el mismo mapa: lo que muevas en uno se mueve en el otro',7000);}};
  if(!L.length){toast('No hay ninguna imagen en las ventanas de mesa que sirva de mapa');return;}
  if(L.length===1){usa(L[0]);return;}
  mtMenuAbre(an,'¿Cuál uso de mapa?',L.map(x=>({t:`${cpName(cpGet(x.nid))} · ventana ${x.n}`.slice(0,70),fn:()=>usa(x)})));
}
// chaining: persecucion.js ya rellenó ganchos.pinta; el mapa se pinta después de él
{const antes=ganchos.pinta;ganchos.pinta=()=>{if(antes)antes();prueba('el mapa',pinta);};}

const colocando=()=>med.colocando;
export {ICONO as mpIcono,anclaEn as mpAnclaEn,abreFicha as mpFicha,colocando as mpColocando,ponFicha as mpPonFicha,imagenLista as mpImagenLista,tamDe as mpTamDe,coord as mpCoord,svgCuad as mpSvgCuad,pinta as mpPinta,colocarEn as mpColocarEn,colocarLibres as mpColocarLibres,irAlMapa as mpIrAlMapa,mesaMostrar as mpMesaMostrar,ponerImagen as mpPonerImagen,ponerPlantilla as mpPonerPlantilla,usarLugar as mpUsarLugar};
