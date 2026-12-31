import './consultar-mapa.js';   // cadena de evaluación (js/main.js): va tras Consultar mapa y antes de menu-escritorio
import {$} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {esJug} from '../nucleo/jugador.js';
import {curView} from '../compendio/compendio-rutas.js';
import {_set_cpDirty,CP,cpFlush} from '../campana/campana-datos.js';
import {sesCarga} from '../campana/sesiones-y-reloj.js';
import {mpUsarLugar} from '../combate/mapa-tactico.js';
import {PREFS} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {PREFKEY} from '../nucleo/impresion.js';
import {pintado} from './generador-mapas-pintado.js';
/* ---------- El Generador de mapas: #generador (solo máster) ----------
   Un libro a todo lo ancho (plantilla js/mapas/plantilla-vista-generador.js, estilos css/mapas/generador-mapas.css) sobre el núcleo puro
   window.GenMapas (js/mapas/generador-mapas-*-core.js; su API, en la cabecera de generador-mapas-core.js). Todo en METROS y solo cuadrícula.
   - Página izquierda: tipo (mazmorra, asentamiento, campamento), semilla, los parámetros de cada tipo (cada control lleva el name del
     parámetro del núcleo) y el dibujo (casilla de 1,5, 3 o 6 m, cuadrícula, rosa de los vientos y tema: Clásico, Moderno, Pintado o Pergamino, que en el código son 'tinta', 'ilustrado', 'pintado' y 'esquematico').
     Cambiar un parámetro vuelve a generar el mapa (los deslizadores, al soltarlos); cambiar el dibujo solo lo vuelve a pintar.
     El Pintado (generador-mapas-pintado.js) tarda unos segundos: mientras, se ve el Moderno; su imagen se guarda para la cuadrícula y la rosa.
   - Página derecha: la vista previa (el SVG del núcleo, con el pie: tipo, semilla y escala). Cámara propia {cx, cy, k} (centro en metros y
     píxeles por metro) que se escribe en el viewBox: rueda o pellizco para el zoom, arrastrar para moverse, teclado (+, −, 0 y flechas).
   - Guardar como lugar…: una nota «lugar» de la campaña con el mapa como imagen (sin pie ni rejilla: la cuadrícula la pone la app),
     campos.cuadricula a la medida exacta de esa imagen (casilla en píxeles enteros), campos.combate y campos.generado (tipo, semilla,
     parámetros, casilla y estilo) para poder volver a generarlo. La cuadrícula de un lugar admite casillas de 8 a 400 px y como mucho 200
     por lado (MapasTacticos.normMapa): si no cabe, se ofrece una casilla mayor o guardarlo sin combate; nunca se guarda roto.
   - Exportar…: SVG o PNG del mapa entero, con su pie.
   Lo elegido (tipo, semilla, los controles de los tres tipos, el dibujo y el encuadre) vive en este módulo mientras la app está abierta y,
   para que siga al recargar o en otro dispositivo, en las preferencias de la cuenta (PREFS.generador, como PREFS.tablero). El mapa no:
   con la semilla y los parámetros sale igual. */
const GM=()=>window.GenMapas;
const LIM_IMG=880000,LADO_IMG=2048,CASILLA_PX={min:8,max:400},LADO_MAX=200;   // lo mismo que cpMapImage (campana-datos.js) y MapasTacticos.MAPA
const G={tipo:'mazmorra',semilla:'',casilla:1.5,rejilla:true,rosa:true,estilo:'esquematico',P:null,modelo:null,T:null,Tk:'',
  cam:null,lienzo:null,listo:false,timer:0,ocupado:false,
  fondo:{m:null,u:''},pintando:false};   // fondo: la imagen del tema Pintado y el mapa del que es ('' si no se pudo hacer)
const coma=n=>String(n).replace('.',',');
const m1=v=>coma(Math.round(v*10)/10);   // metros con un decimal como mucho
const azar=()=>Math.random().toString(36).slice(2,8);
const V=()=>$('#view-generador');
const q=s=>V()&&V().querySelector(s);
const qa=s=>V()?[...V().querySelectorAll(s)]:[];

/* ---------- los controles ---------- */
const panel=()=>q(`[data-gm-panel="${G.tipo}"]`);
// los parámetros del panel de un tipo (por defecto, el elegido), tal y como los pide el núcleo
function leePanel(t){
  const o={},p=t?q(`[data-gm-panel="${t}"]`):panel();if(!p)return o;
  for(const el of p.querySelectorAll('[name]')){
    if(el.type==='radio'){if(el.checked)o[el.name]=el.value;continue;}
    o[el.name]=el.type==='checkbox'?el.checked:el.type==='range'||el.name==='tiendas'?Number(el.value):el.value;
  }
  return o;
}
// pone en el panel de un tipo (por defecto, el elegido) unos parámetros (los que falten, o no sean un valor sencillo, no se tocan)
function ponPanel(P,t){
  const p=t?q(`[data-gm-panel="${t}"]`):panel();if(!p)return;
  for(const el of p.querySelectorAll('[name]')){
    if(!(el.name in P))continue;const v=P[el.name];if(!['string','number','boolean'].includes(typeof v))continue;
    if(el.tagName==='SELECT'&&![...el.options].some(o=>o.value===String(v)))continue;
    if(el.type==='range'&&(v===''||!Number.isFinite(Number(v))))continue;   // un rango con un valor que no es número volvería a su punto medio
    if(el.type==='radio')el.checked=el.value===String(v);else if(el.type==='checkbox')el.checked=!!v;else el.value=String(v);
  }
  salidas();
}
// el texto de cada deslizador: casillas y metros, porcentaje o número. El <output> va detrás del deslizador: delante, la etiqueta lo nombraría a él
function salidas(){
  for(const r of qa('.gm-rango input[type=range]')){
    const o=r.parentElement.querySelector('output');if(!o)continue;const v=Number(r.value);
    const t=r.hasAttribute('data-metros')?`${v} · ${m1(v*1.5)} m`:r.hasAttribute('data-pct')?Math.round(v*100)+' %':String(v);
    if(o.textContent!==t)o.textContent=t;r.setAttribute('aria-valuetext',t);
  }
  // en la cueva no hay puertas, y las salas son cámaras
  const cueva=G.tipo==='mazmorra'&&(q('[data-gm-panel="mazmorra"] [name=estilo]:checked')||{}).value==='cueva';
  for(const el of qa('[data-gm-solo]'))el.hidden=el.dataset.gmSolo!==(cueva?'cueva':'construida');
  const s=q('[data-gm-txt="salas"]');if(s)s.textContent=cueva?'Cámaras':'Salas';
  const c=q('[data-gm-txt="columnas"]');if(c)c.textContent=cueva?'Estalagmitas':'Columnas';
}
function ponTipo(t){
  G.tipo=GM().TIPOS.includes(t)?t:'mazmorra';
  for(const r of qa('[name="gm-tipo"]'))r.checked=r.value===G.tipo;
  for(const p of qa('[data-gm-panel]'))p.hidden=p.dataset.gmPanel!==G.tipo;
  salidas();
}

/* ---------- generar y pintar ---------- */
function genera(){
  const semilla=(q('#gm-semilla').value||'').trim()||azar();
  if(q('#gm-semilla').value!==semilla)q('#gm-semilla').value=semilla;
  G.semilla=semilla;G.P=GM().parametros(G.tipo,leePanel());
  try{G.modelo=GM().generar(G.tipo,G.P,semilla);}catch(e){console.warn('GenMapas',e);toast('No se ha podido generar el mapa');return;}
  G.T=null;G.Tk='';pinta();
}
// las casillas del mapa con la casilla elegida (se guardan mientras no cambien mapa ni casilla)
function rejilla(){
  if(!G.T||G.Tk!==G.casilla){G.T=GM().rejilla(G.modelo,G.casilla);G.Tk=G.casilla;}
  return G.T;
}
function nombreMapa(m){
  if(!m)return '';
  if(m.tipo==='asentamiento')return m.nombre||'Asentamiento';
  if(m.tipo==='mazmorra')return m.estilo==='cueva'?'Cueva':'Mazmorra';
  return 'Campamento';
}
const ESCALA={aldea:'Aldea',pueblo:'Pueblo',ciudad:'Ciudad'};
// el tipo de lugar con que se guarda (campos.clase; Consultar mapa elige su dibujo por él)
const claseLugar=m=>m.tipo==='asentamiento'?ESCALA[m.escala]||'Pueblo':m.tipo==='mazmorra'?(m.estilo==='cueva'?'Cueva':'Mazmorra'):'Campamento';
// la imagen del tema Pintado para la vista previa: de una en una, y siempre la del último mapa. Mientras, la vista lo dice (aria-busy)
async function pideFondo(){
  if(G.pintando)return;G.pintando=true;
  const v=q('[data-gm-vista]');v.setAttribute('aria-busy','true');
  try{
    while(G.estilo==='pintado'&&G.modelo&&G.fondo.m!==G.modelo){
      const m=G.modelo;let u='';
      await new Promise(ok=>setTimeout(ok,60));   // que antes se vea el provisional
      if(m!==G.modelo)continue;
      try{const c=await pintado(m),b=await new Promise(ok=>c.toBlob(ok,'image/webp',.92));u=URL.createObjectURL(b);}
      catch(e){console.warn('mapa pintado',e);if(m===G.modelo)toast('No se ha podido pintar el mapa: se queda con el tema Moderno');}
      if(G.fondo.u)URL.revokeObjectURL(G.fondo.u);
      G.fondo={m,u};
    }
  }finally{G.pintando=false;v.removeAttribute('aria-busy');}
  if(G.estilo==='pintado')pinta();
}
function pinta(){
  const m=G.modelo,v=q('[data-gm-vista]');if(!m||!v)return;
  const T=rejilla();
  if(G.estilo==='pintado'&&G.fondo.m!==m)pideFondo();
  v.innerHTML=GM().svg(m,{estilo:G.estilo,fondo:G.fondo.m===m?G.fondo.u:'',rejilla:G.rejilla?T:false,casilla_m:G.casilla,rosa:G.rosa,prefijo:'gm'});
  const s=v.querySelector('svg');
  if(s){s.removeAttribute('width');s.removeAttribute('height');s.setAttribute('preserveAspectRatio','xMidYMid meet');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');}
  const Lz=GM().lienzo(m,{}),nuevo=!G.lienzo||G.lienzo.ancho!==Lz.ancho||G.lienzo.alto!==Lz.alto;
  G.lienzo=Lz;
  if(nuevo||!G.cam)ajusta();else camara();
  const {ancho,alto}=GM().metros(m);
  const med=q('[data-gm-medidas]');if(med)med.textContent=`${m1(ancho)} × ${m1(alto)} m · ${T.cols} × ${T.filas} casillas de ${coma(G.casilla)} m`;
  const nom=q('[data-gm-nombre]');if(nom)nom.textContent=`${nombreMapa(m)}${m.tipo==='asentamiento'?' · '+(ESCALA[m.escala]||'').toLowerCase():''} · semilla «${G.semilla}»`;
  guardaPref();
}

/* ---------- la cámara de la vista previa ---------- */
const tam=()=>{const v=q('[data-gm-vista]');return v?{w:v.clientWidth,h:v.clientHeight}:{w:0,h:0};};
function limites(){
  const {w,h}=tam(),L=G.lienzo;if(!L||!w||!h)return null;
  const fit=Math.min(w/L.ancho,h/L.alto)*.96;
  return {w,h,fit,min:fit*.6,max:Math.max(fit*2,90)};   // de lejos, poco más que entero; de cerca, hasta 90 px por metro (135 px la casilla de 1,5 m)
}
function camara(){
  const v=q('[data-gm-vista]'),s=v&&v.querySelector('svg'),B=limites();if(!s||!B||!G.cam)return;
  const c=G.cam,L=G.lienzo;
  c.k=Math.min(B.max,Math.max(B.min,c.k));
  c.cx=Math.min(L.ancho,Math.max(0,c.cx));c.cy=Math.min(L.alto,Math.max(0,c.cy));
  const vw=B.w/c.k,vh=B.h/c.k,r=n=>Math.round(n*1000)/1000;
  s.setAttribute('viewBox',`${r(c.cx-vw/2)} ${r(c.cy-vh/2)} ${r(vw)} ${r(vh)}`);
  guardaPref();
}
function ajusta(){
  const B=limites(),L=G.lienzo;if(!L)return;
  G.cam={cx:L.ancho/2,cy:L.alto/2,k:B?B.fit:1,ok:!!B,toc:false};   // ok: ya se ajustó con la vista visible (oculta mide 0); toc: el máster ya acercó o movió
  if(B)camara();
}
// acerca o aleja f veces manteniendo quieto el punto (px, py) de la vista (por defecto, el centro)
function zoom(f,px,py){
  const B=limites();if(!B||!G.cam)return;
  const c=G.cam,x=px==null?B.w/2:px,y=py==null?B.h/2:py;
  const wx=c.cx+(x-B.w/2)/c.k,wy=c.cy+(y-B.h/2)/c.k,k=Math.min(B.max,Math.max(B.min,c.k*f));
  c.cx=wx-(x-B.w/2)/k;c.cy=wy-(y-B.h/2)/k;c.k=k;c.toc=true;camara();
}
// la cámara en la vista de ahora: mientras el máster no haya acercado ni movido, el mapa entero (también si la vista crece al abrirse el libro); si no, lo que se miraba
function situa(){if(!G.lienzo)return;if(!G.cam||!G.cam.ok||!G.cam.toc)ajusta();else camara();}
function mueve(dx,dy){if(!G.cam)return;G.cam.cx-=dx/G.cam.k;G.cam.cy-=dy/G.cam.k;G.cam.toc=true;camara();}
function vistaEventos(v){
  const P=new Map();let pinza=null;
  const rel=e=>{const r=v.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
  v.addEventListener('wheel',e=>{e.preventDefault();const d=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?400:1),p=rel(e);zoom(Math.exp(-d*.0015),p.x,p.y);},{passive:false});
  v.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button!==0)return;
    try{v.setPointerCapture(e.pointerId);}catch{}
    P.set(e.pointerId,rel(e));v.classList.add('arr');
    if(P.size===2){const [a,b]=[...P.values()];pinza={d:Math.hypot(a.x-b.x,a.y-b.y)||1,x:(a.x+b.x)/2,y:(a.y+b.y)/2};}
  });
  v.addEventListener('pointermove',e=>{
    if(!P.has(e.pointerId))return;
    const ant=P.get(e.pointerId),p=rel(e);P.set(e.pointerId,p);
    if(P.size>=2&&pinza){const [a,b]=[...P.values()],d=Math.hypot(a.x-b.x,a.y-b.y)||1,x=(a.x+b.x)/2,y=(a.y+b.y)/2;
      mueve(x-pinza.x,y-pinza.y);zoom(d/pinza.d,x,y);pinza={d,x,y};return;}
    mueve(p.x-ant.x,p.y-ant.y);
  });
  const suelta=e=>{P.delete(e.pointerId);if(P.size<2)pinza=null;if(!P.size)v.classList.remove('arr');};
  v.addEventListener('pointerup',suelta);v.addEventListener('pointercancel',suelta);
  v.addEventListener('dblclick',e=>{const p=rel(e);zoom(2,p.x,p.y);});
  v.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const paso=Math.round(Math.min(v.clientWidth,v.clientHeight)*.15);
    const a={'+':()=>zoom(1.4),'=':()=>zoom(1.4),'-':()=>zoom(1/1.4),'0':ajusta,ArrowLeft:()=>mueve(paso,0),ArrowRight:()=>mueve(-paso,0),ArrowUp:()=>mueve(0,paso),ArrowDown:()=>mueve(0,-paso)}[e.key];
    if(a){e.preventDefault();a();}
  });
  // si cambia el tamaño de la vista (la ventana, la barra baja), se conserva lo que se miraba; la primera vez que tiene tamaño, el mapa entero
  if(window.ResizeObserver){let raf=0;new ResizeObserver(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(situa);}).observe(v);}
}

/* ---------- lo elegido, en las preferencias de la cuenta (PREFS.generador) ----------
   Se escribe al dejar de tocar (como el tablero) y solo si cambió algo; se lee una vez, al abrir el libro por primera vez en esta sesión.
   El encuadre solo si el máster acercó o movió la vista (si no, al abrir se ve el mapa entero). */
const PREF_V=1;
let tgPref=0,ultPref='';
function guardaPref(){
  clearTimeout(tgPref);tgPref=setTimeout(()=>{
    if(esJug()||!G.modelo)return;
    const r=n=>Math.round(n*1000)/1000,c=G.cam&&G.cam.toc?{cx:r(G.cam.cx),cy:r(G.cam.cy),k:r(G.cam.k)}:null;
    const o={v:PREF_V,tipo:G.tipo,semilla:G.semilla,casilla:G.casilla,rejilla:G.rejilla,rosa:G.rosa,estilo:G.estilo,paneles:Object.fromEntries(GM().TIPOS.map(t=>[t,leePanel(t)])),cam:c},j=JSON.stringify(o);
    if(j===ultPref)return;
    try{PREFS.generador=o;Store.set(PREFKEY,JSON.stringify(PREFS));ultPref=j;}catch(e){console.warn('generador: no se pudo guardar',e);}
  },600);
}
function leePref(){
  const p=PREFS&&PREFS.generador,num=v=>typeof v==='number'&&Number.isFinite(v);
  if(!p||typeof p!=='object'||p.v!==PREF_V)return null;
  const paneles={};for(const t of GM().TIPOS){const o=p.paneles&&p.paneles[t];if(o&&typeof o==='object'&&!Array.isArray(o))paneles[t]=o;}
  return {tipo:GM().TIPOS.includes(p.tipo)?p.tipo:'mazmorra',semilla:typeof p.semilla==='string'?p.semilla.trim().slice(0,80):'',
    casilla:GM().CASILLAS_M.includes(p.casilla)?p.casilla:1.5,rejilla:p.rejilla!==false,rosa:p.rosa!==false,estilo:['ilustrado','tinta','pintado'].includes(p.estilo)?p.estilo:'esquematico',paneles,
    cam:p.cam&&num(p.cam.cx)&&num(p.cam.cy)&&num(p.cam.k)&&p.cam.k>0?{cx:p.cam.cx,cy:p.cam.cy,k:p.cam.k}:null};
}
// pone en el libro lo leído (los controles de cada tipo, el dibujo, el tipo y la semilla); luego se genera
function aplicaPref(S){
  G.casilla=S.casilla;G.rejilla=S.rejilla;G.rosa=S.rosa;G.estilo=S.estilo;
  for(const x of qa('[name="gm-casilla"]'))x.checked=Number(x.value)===G.casilla;
  const rj=q('[name="gm-rejilla"]'),rs=q('[name="gm-rosa"]');if(rj)rj.checked=G.rejilla;if(rs)rs.checked=G.rosa;for(const x of qa('[name="gm-estilo"]'))x.checked=x.value===G.estilo;
  for(const [t,P] of Object.entries(S.paneles))ponPanel(P,t);
  ponTipo(S.tipo);
  q('#gm-semilla').value=S.semilla||azar();
}

/* ---------- exportar ---------- */
function descarga(blob,nombre){
  const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=nombre;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
}
const archivo=ext=>(nombreMapa(G.modelo).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w-]+/g,'-').replace(/^-+|-+$/g,'').toLowerCase()||'mapa')+'-'+String(G.semilla).replace(/[^\w-]+/g,'')+'.'+ext;
// un SVG a un lienzo de w × h píxeles
function lienzoDe(svg,w,h){
  return new Promise((ok,ko)=>{
    const u=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'})),im=new Image();
    im.onload=()=>{try{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,0,w,h);ok(c);}catch(e){ko(e);}finally{URL.revokeObjectURL(u);}};
    im.onerror=()=>{URL.revokeObjectURL(u);ko(new Error('svg'));};
    im.src=u;
  });
}
// la imagen del tema Pintado, metida en el propio SVG para exportarlo o guardarlo; en los demás temas, nada
const fondoDatos=async m=>G.estilo==='pintado'?(await pintado(m)).toDataURL('image/jpeg',.93):'';
const opDibujo=async()=>({estilo:G.estilo,fondo:await fondoDatos(G.modelo),rejilla:G.rejilla?rejilla():false,casilla_m:G.casilla,rosa:G.rosa,prefijo:'gmx'});
async function exporta(){
  if(!G.modelo)return;
  const r=await Dlg.elige('¿En qué formato lo exporto? El mapa entero, con la semilla y la escala al pie.',[{t:'SVG (vectorial)'},{t:'PNG (imagen)'}]);
  if(r===null)return;
  let op;try{op=await opDibujo();}catch(e){console.warn('mapa pintado',e);toast('No se ha podido pintar el mapa: prueba con otro tema');return;}
  if(r===0){descarga(new Blob([GM().svg(G.modelo,op)],{type:'image/svg+xml'}),archivo('svg'));return;}
  // PNG: 40 px por casilla de 1,5 m (o lo que quepa en 4096 px de lado)
  const Lz=GM().lienzo(G.modelo,{}),k=Math.min(40/1.5,4096/Math.max(Lz.ancho,Lz.alto)),w=Math.round(Lz.ancho*k),h=Math.round(Lz.alto*k);
  try{const c=await lienzoDe(GM().svg(G.modelo,{...op,anchoPx:w}),w,h);c.toBlob(b=>{if(b)descarga(b,archivo('png'));else toast('No se ha podido crear el PNG');},'image/png');}
  catch{toast('No se ha podido crear el PNG en este navegador: exporta el SVG');}
}

/* ---------- guardar como lugar ---------- */
// píxeles enteros por casilla para que el lado mayor del mapa quepa en LADO_IMG
const pxCasilla=(m,L)=>{const {ancho,alto}=GM().metros(m);return Math.min(CASILLA_PX.max,Math.floor(LADO_IMG*L/Math.max(ancho,alto)));};
// la imagen (sin pie ni rejilla) y su cuadrícula con casillas de L metros y px píxeles: {w, h, cuadricula}
function medidaImagen(m,L,px){
  const md=GM().medidas(m,{casilla_m:L,casillaPx:px,pie:false}),w=Math.round(md.cuadricula.w),h=Math.round(md.cuadricula.h);
  return {w,h,cuadricula:{...md.cuadricula,w,h},cols:Math.floor((w-md.cuadricula.offx)/px),filas:Math.floor((h-md.cuadricula.offy)/px)};
}
// ¿sirve como mapa de combate con casillas de L metros? (de 8 a 400 px y como mucho 200 casillas por lado)
function cabe(m,L){const px=pxCasilla(m,L);if(px<CASILLA_PX.min)return false;const d=medidaImagen(m,L,px);return d.cols<=LADO_MAX&&d.filas<=LADO_MAX;}
// el mapa como imagen comprimida (PNG si cabe; si no, WebP o JPEG, como imgComprimir). Si no cabe en LIM_IMG, con menos píxeles
async function imagen(m,combate,L){
  const {ancho,alto}=GM().metros(m),fondo=await fondoDatos(m);
  let px=combate?pxCasilla(m,L):0,k=LADO_IMG/Math.max(ancho,alto);
  for(let paso=0;paso<8;paso++){
    let w,h,cuadricula=null,svg;
    if(combate){if(px<CASILLA_PX.min)break;const d=medidaImagen(m,L,px);({w,h,cuadricula}=d);svg=GM().svg(m,{estilo:G.estilo,fondo,casilla_m:L,casillaPx:px,pie:false,prefijo:'gmx'});}
    else{w=Math.round(ancho*k);h=Math.round(alto*k);svg=GM().svg(m,{estilo:G.estilo,fondo,anchoPx:w,pie:false,prefijo:'gmx'});}
    const c=await lienzoDe(svg,w,h);
    let d=c.toDataURL('image/png');
    if(d.length>LIM_IMG){let fmt='image/webp';d=c.toDataURL(fmt,.92);if(!d.startsWith('data:image/webp')){fmt='image/jpeg';d=c.toDataURL(fmt,.92);}
      for(let qq=.92;d.length>LIM_IMG&&qq>.55;){qq-=.07;d=c.toDataURL(fmt,qq);}}
    if(d.length<=LIM_IMG)return {mapa:d,w,h,cuadricula};
    if(combate)px=Math.floor(px*.85);else k*=.85;   // aún grande: menos píxeles antes que una calidad fea (la casilla, siempre en píxeles enteros)
  }
  return null;
}
// los objetos que se pongan luego encima nacen con el tema del mapa
const conTema=p=>{const est={ilustrado:'color',pintado:'pintado'}[G.estilo];return est?{...(p||Plano.vacio()),est}:p;};
/* Los diálogos van a <body> y el conversor de unidades (unitsIn) pasaría los metros a pies: se marcan .nou antes de que corra su observador. */
const enMetros=p=>{const d=[...document.querySelectorAll('dialog.ask')].pop();if(d)d.classList.add('nou');return p;};
async function guarda(){
  if(esJug()||!G.modelo||G.ocupado)return;
  const m=G.modelo,{ancho,alto}=GM().metros(m);
  let L=G.casilla,combate=true;
  if(!cabe(m,L)){
    const mayor=GM().CASILLAS_M.find(x=>x>L&&cabe(m,x)),n=v=>Math.ceil(v/L-1e-9);
    const ops=[...(mayor?[{t:`Guardarlo con casillas de ${coma(mayor)} m`}]:[]),{t:'Guardarlo sin combate'}];
    const r=await enMetros(Dlg.elige(`Este mapa mide ${m1(ancho)} × ${m1(alto)} m: con casillas de ${coma(L)} m son ${n(ancho)} × ${n(alto)} casillas, y un mapa de combate admite como mucho ${LADO_MAX} por lado. `
      +(mayor?`Con casillas de ${coma(mayor)} m sí cabe. `:'')+'Sin combate se guarda solo como mapa para consultar, sin cuadrícula.',ops));
    if(r===null)return;
    if(mayor&&r===0){L=mayor;G.casilla=mayor;for(const x of qa('[name="gm-casilla"]'))x.checked=Number(x.value)===mayor;pinta();}
    else combate=false;
  }
  const def=m.tipo==='asentamiento'?nombreMapa(m):`${nombreMapa(m)} «${G.semilla}»`;
  const nombre=await Dlg.texto('¿Con qué nombre guardo el lugar?',{valor:def,aceptar:'Guardar'});
  if(nombre===null)return;
  const b=q('[data-gm="guardar"]');G.ocupado=true;if(b){b.disabled=true;b.setAttribute('aria-busy','true');}
  try{
    const img=await imagen(m,combate,L);
    if(!img){toast('El mapa es demasiado grande para guardarlo como imagen');return;}
    sesCarga();
    const it=Notas.norm({tipo:'lugar',nombre:String(nombre).trim()||def,mapa:img.mapa,campos:{clase:claseLugar(m),combate,...(combate?{cuadricula:{...img.cuadricula,cuad:true}}:{}),
      generado:{tipo:m.tipo,semilla:G.semilla,parametros:G.P,casilla_m:L,estilo:G.estilo},plano:combate?conTema(Plano.deGenerador(m,L)):null}});
    if(!it||!it.mapa||(combate&&!it.campos.cuadricula)){toast('No se ha podido guardar el lugar');return;}
    CP.push(it);_set_cpDirty(true);cpFlush();
    const r=await enMetros(Dlg.elige(`«${it.nombre}» ya es un lugar de la campaña${combate?`, listo para el combate con casillas de ${coma(L)} m`:' (sin combate)'}.`,
      [{t:'Verlo en Consultar mapa'},...(combate?[{t:'Usar en el combate'},{t:'Sus paredes y luces'}]:[])],{cancelar:'Seguir aquí'}));
    if(r===0)location.hash='#mapa/'+encodeURIComponent(it.id);
    else if(r===1)mpUsarLugar(it.id);
    else if(r===2)location.hash='#mapas/'+encodeURIComponent(it.id);   // la sección «Mapas»: ya lleva las paredes, las puertas y las salas del generador
  }catch(e){console.warn('guardar lugar',e);toast('No se ha podido guardar el lugar');}
  finally{G.ocupado=false;if(b){b.disabled=false;b.removeAttribute('aria-busy');}}
}

/* ---------- enganche ---------- */
let programa=0;
function engancha(){
  if(G.listo||!V())return;G.listo=true;
  const f=q('[data-gm-form]');
  f.addEventListener('submit',e=>{e.preventDefault();genera();});
  f.addEventListener('input',e=>{if(e.target.type==='range')salidas();});
  f.addEventListener('change',e=>{
    const el=e.target,n=el.name;
    if(n==='gm-tipo'){ponTipo(el.value);G.cam=null;genera();return;}
    if(n==='gm-casilla'){G.casilla=Number(el.value);pinta();return;}
    if(n==='gm-rejilla'){G.rejilla=el.checked;pinta();return;}
    if(n==='gm-rosa'){G.rosa=el.checked;pinta();return;}
    if(n==='gm-estilo'){G.estilo=el.value;pinta();return;}
    if(el.id==='gm-semilla'){genera();return;}
    // otra escala del asentamiento: sus valores por defecto (edificios, densidad, muralla y tamaño)
    if(n==='escala'&&G.tipo==='asentamiento'){const P=GM().parametros('asentamiento',{escala:el.value});ponPanel({edificios:P.edificios,densidad:P.densidad,muralla:P.muralla,ancho:P.ancho,alto:P.alto});}
    salidas();clearTimeout(programa);programa=setTimeout(genera,40);
  });
  q('#gm-semilla').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();genera();}});
  V().addEventListener('click',e=>{
    const b=e.target.closest('[data-gm]');if(!b||b.disabled)return;
    const a={azar:()=>{q('#gm-semilla').value=azar();genera();},regenerar:genera,guardar:guarda,exportar:exporta,mas:()=>zoom(1.4),menos:()=>zoom(1/1.4),ajustar:ajusta}[b.dataset.gm];
    if(a)a();
  });
  vistaEventos(q('[data-gm-vista]'));
}
function genRuta(){
  if(esJug())return;
  engancha();
  if(!G.modelo){   // la primera vez en esta sesión: lo que había en la cuenta, o un mapa nuevo
    const S=leePref();if(S)aplicaPref(S);else{ponTipo(G.tipo);q('#gm-semilla').value=azar();}
    genera();
    if(S&&S.cam&&G.cam)G.cam={...G.cam,...S.cam,ok:true,toc:true};
  }
  requestAnimationFrame(()=>{if(curView()==='generador')situa();});
}
function genSale(){clearTimeout(programa);}
// para los tests de navegador: el estado de solo lectura
const genEstado=()=>({pref:()=>PREFS.generador,tipo:G.tipo,semilla:G.semilla,casilla:G.casilla,P:G.P,modelo:G.modelo,cam:G.cam&&{...G.cam},lienzo:G.lienzo,cabe:L=>cabe(G.modelo,L),pxCasilla:L=>pxCasilla(G.modelo,L)});
export {genRuta,genSale,genEstado};
