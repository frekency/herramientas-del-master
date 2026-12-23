import './generador-mapas.js';   // cadena de evaluación (js/main.js): va tras el Generador de mapas y antes de menu-escritorio
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import {save,state} from '../combate/estado-combate.js';
import {toast} from '../combate/combate.js';
import {render} from '../combate/combate-render.js';
import {mtD,mtMenuAbre} from '../combate/mapas-tacticos.js';
import {mpSvgCuad,mpUsarLugar} from '../combate/mapa-tactico.js';
import {msMapaDe} from '../mesa/mesa-estudio.js';
import {esJug} from '../nucleo/jugador.js';
import {curView} from '../compendio/compendio-rutas.js';
import {anQuita,_set_CP,_set_cpDirty,CP,cpFlush,cpGet,cpName} from '../campana/campana-datos.js';
import {imgComprimir} from '../campana/sesion-en-juego.js';
import {sesCarga} from '../campana/sesiones-y-reloj.js';
/* ---------- La sección «Mapas»: #mapas (solo máster) ----------
   Todos los mapas de la campaña en un sitio, para explorar y para el combate, y su editor. #mapas/<id> abre ese mapa. El Generador de mapas (#generador) los crea y el mapa táctico
   (#explorar y #combate) los juega; aquí se guardan, se preparan y se cambian.
   - La lista: los mapas de los lugares y las imágenes de la Galería que son mapas (msMapaDe). Se añaden del ordenador (elegir, arrastrar o pegar), de internet (la dirección de una imagen),
     de la propia app (suelos con cuadrícula) o con el Generador. Los añadidos son un «handout» de la Galería con el tipo «Mapa». Se pueden duplicar y borrar.
   - El editor: habitaciones, paredes, puertas, ventanas, luces y objetos (js/combate/plano-core.js) y la cuadrícula. Se guarda solo en la nota (campos.plano y campos.cuadricula) y los mapas
     tácticos que ya usan esa imagen reciben el cambio sin perder lo que pasó en la partida (Plano.fusiona).
   En Explorar y en Combate esto se usa (abrir puertas, encender luces); se define aquí. */
const LADO=2048,LIM=880000,HIST=60;   // el tope de las imágenes de la Galería (cpImage)
const V=()=>$('#view-mapas'),q=s=>V()&&V().querySelector(s),qa=s=>V()?[...V().querySelectorAll(s)]:[];
const ic=i=>`<svg class="ic" aria-hidden="true"><use href="#i-${i}"/></svg>`;
const coma=n=>String(Math.round(n*100)/100).replace('.',','),met=n=>coma(n*1.5)+' m';
const O={sala:{luz:'',paredes:true},puerta:{t:'p',e:0,n:1},ventana:{e:0,n:1},luz:{k:'antorcha',b:4,p:4},cosa:{k:'mesa',t:1,oc:false,g:0},cuad:{n:4}};   // las opciones de cada herramienta
let listo=false,pide='',busca='',E=null,g=null,tg=0,verLuz=true,verCuad=true;
const imagenDe=it=>it?it.mapa||it.img||'':'';
const mapas=()=>CP.filter(i=>msMapaDe(i)).sort((a,b)=>(b.editado||0)-(a.editado||0));

/* ---------- las herramientas del editor ---------- */
const HERR=[
  ['mano','Elegir','Arrastra el fondo para mover el mapa, y una luz o un objeto para cambiarlo de sitio; pulsa cualquier cosa para ver qué se puede hacer con ella','M5 3l6 15 2.2-6L19 10z'],
  ['sala','Habitación','Arrastra un rectángulo de casillas: le pone sus cuatro paredes','M4 5h16v14H4zM8 19v-5h4v5'],
  ['pared','Pared','Arrastra de una esquina de casilla a otra. Con Mayús, por donde quieras','M3 7h18v10H3zM3 12h18M9 7v5M15 12v5'],
  ['puerta','Puerta','Pulsa sobre una pared para abrir una puerta en ella','M6 21V3h12v18M3 21h18M14.5 12v1'],
  ['ventana','Ventana','Pulsa sobre una pared: deja ver y no deja pasar','M4 4h16v16H4zM12 4v16M4 12h16'],
  ['luz','Luz','Pulsa donde haya una antorcha, una hoguera u otra luz','M12 3c3 4 5 6 5 9.5a5 5 0 0 1-10 0C7 10 9.5 9 12 3zM12 17v4'],
  ['cosa','Objeto','Pulsa donde vaya. R lo gira antes de ponerlo','M4 9l8-4 8 4v8l-8 4-8-4zM4 9l8 4 8-4M12 13v8'],
  ['borra','Borrar','Pulsa o arrastra por encima de lo que quieras quitar. Al quitar una puerta o una ventana queda la pared','M4 16l9-10 7 6-7 8H8zM9 11l7 6'],
];
const plantIzq=()=>`<p class="gm-sub">Los mapas de la campaña, para explorar y para el combate.</p>
  <div class="gs-alta" role="group" aria-label="Añadir un mapa">
    <button type="button" class="gm-b" data-gs="pc">${ic('pantalla')}Del ordenador…</button><button type="button" class="gm-b" data-gs="web">${ic('compass')}De internet…</button>
    <button type="button" class="gm-b" data-gs="app" aria-haspopup="dialog">${ic('area')}De la app…</button><button type="button" class="gm-b" data-gs="generar">${ic('d20')}Generar uno…</button></div>
  <label class="gm-campo"><span class="gm-sr">Buscar un mapa</span><input type="search" class="gs-busca" placeholder="Buscar un mapa…" value="${esc(busca)}"></label>
  <ul class="gs-lista"></ul>`;
function resumen(it){
  const c=it.campos.cuadricula,p=it.campos.plano,t=[it.tipo==='lugar'?'Lugar':'Galería'];
  if(c){const m=MapasTacticos.normMapa(c);t.push(`${m.cols} × ${m.filas} casillas`);}
  const n=f=>p.m.filter(f).length;
  if(p){const pu=n(s=>Plano.PUERTAS.includes(s[0]));t.push(n(s=>s[0]==='m')?'con paredes':'',pu?`${pu} ${pu===1?'puerta':'puertas'}`:'',p.l.length?`${p.l.length} ${p.l.length===1?'luz':'luces'}`:'',Plano.cosas(p).length?`${Plano.cosas(p).length} ${Plano.cosas(p).length===1?'objeto':'objetos'}`:'',p.amb===0?'a oscuras':'');}else t.push('sin paredes');
  return t.filter(Boolean).join(' · ');
}
function lista(){
  const u=q('.gs-lista');if(!u)return;
  const L=mapas(),b=busca.trim().toLowerCase(),F=b?L.filter(i=>cpName(i).toLowerCase().includes(b)):L;
  u.innerHTML=F.map(i=>`<li><button type="button" class="gs-mapa" data-gs="abre" data-id="${esc(i.id)}"${E&&E.id===i.id?' aria-current="true"':''}><img src="${esc(imagenDe(i))}" alt="" loading="lazy" decoding="async"><span><b class="noi18n">${esc(cpName(i))}</b><small>${esc(resumen(i))}</small></span></button><button type="button" class="gm-b gs-mas" data-gs="menu" data-id="${esc(i.id)}" aria-haspopup="dialog" aria-label="Más de «${esc(cpName(i))}»" title="Duplicar, borrar…">⋯</button></li>`).join('')
    ||`<li class="gm-nota">${L.length?'Ningún mapa se llama así.':'Todavía no hay mapas en la campaña: añade el primero.'}</li>`;
}

/* ---------- añadir mapas ---------- */
const abreImg=src=>new Promise(ok=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>ok(null);im.src=src;});
/* muchos mapas de internet dicen sus casillas en el nombre del archivo («cripta_30x40.jpg»): si cuadran con la forma de la imagen, ya sale con su cuadrícula */
function casillaDelNombre(n,w,h){
  for(const m of String(n).matchAll(/(?:^|[^\d])(\d{1,3})\s*[x×]\s*(\d{1,3})(?=$|[^\d])/gi)){const c=+m[1],f=+m[2];if(c>=4&&f>=4&&c<=200&&f<=200&&Math.abs(w/c/(h/f)-1)<.03)return w/c;}
  return 0;
}
const limpio=n=>{let s=String(n||'');try{s=decodeURIComponent(s);}catch{}return s.replace(/\.[a-z0-9]{2,5}$/i,'').replace(/[_+]+/g,' ').replace(/\s+/g,' ').trim().slice(0,80);};
// guarda la imagen como mapa de la Galería. Devuelve la nota, o null con su aviso
async function sube(blob,nombre){
  if(!blob||!/^image\/(png|jpeg|webp|gif|bmp|avif)$/.test(blob.type)){toast('Elige una imagen PNG, JPG o WebP');return null;}
  const u=URL.createObjectURL(blob);
  try{
    const im=await abreImg(u);if(!im||!im.naturalWidth){toast('No se pudo leer la imagen');return null;}
    const d=imgComprimir(im,LADO,LIM);if(!d){toast('La imagen es demasiado grande');return null;}
    const f=await abreImg(d),w=f.naturalWidth,h=f.naturalHeight,c=casillaDelNombre(nombre,w,h);
    sesCarga();
    const it=Notas.norm({tipo:'handout',nombre:limpio(nombre)||'Mapa',img:d,campos:{doc:'Mapa',...(c?{cuadricula:{w,h,casilla:c,offx:0,offy:0,cuad:true}}:{})}});
    if(!it||!it.img){toast('No se ha podido guardar el mapa');return null;}
    CP.push(it);_set_cpDirty(true);cpFlush();return it;
  }finally{URL.revokeObjectURL(u);}
}
async function subeVarios(F){
  let ult=null,n=0;for(const f of F){const it=await sube(f,f.name);if(it){ult=it;n++;}}
  if(ult){ve(ult.id);toast(n>1?`${n} mapas añadidos a la campaña`:`«${cpName(ult)}» ya está en la campaña`);}
}
const NO_WEB='Ese sitio no deja que otra página lea sus imágenes. Copia la imagen (clic derecho, «Copiar imagen») y pégala aquí con Ctrl+V, o descárgala y usa «Del ordenador»';
const ERR={url:'Pega la dirección de una imagen: empieza por https://',red:'No se ha podido descargar: revisa la dirección y la conexión',servicio:'Ese sitio no ha dado la imagen',pagina:'Esa dirección es de una página, no de la imagen: clic derecho sobre el mapa y «Copiar dirección de la imagen»',tipo:'En esa dirección no hay una imagen PNG, JPG o WebP',grande:'La imagen pasa de 40 MB'};
let bajando=false;
async function deInternet(url){
  url=String(url||'').trim();if(!/^https:\/\/\S+$/i.test(url)){toast(ERR.url);return;}
  if(bajando)return;bajando=true;toast('Descargando el mapa…');
  try{
    let b=null,e='';const S=window.__AppShell&&window.__AppShell.mapas;
    if(S){const r=await S.bajar(url);if(r&&r.ok)b=new Blob([r.datos],{type:r.tipo});else e=ERR[r&&r.error]||ERR.red;}
    else try{const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'});b=await r.blob();if(!r.ok){b=null;e=ERR.servicio;}else if(/^text\/html/.test(b.type)){b=null;e=ERR.pagina;}}catch{e=NO_WEB;}
    if(!b){toast(e,9000);return;}
    let n='';try{n=new URL(url).pathname.split('/').pop();}catch{}
    const it=await sube(b,n);if(it){ve(it.id);toast(`«${cpName(it)}» ya está en la campaña`);}
  }finally{bajando=false;}
}
async function pideUrl(){const v=await Dlg.texto('Dirección de la imagen del mapa. En el navegador: clic derecho sobre el mapa y «Copiar dirección de la imagen»',{valor:'https://',aceptar:'Descargar'});if(v!==null)deInternet(v);}
async function deLaApp(p){
  let cols=30,filas=20;
  if(!p.fija){
    const v=await Dlg.texto(`«${p.n}»: ¿cuántas casillas de ancho y de alto?`,{valor:'30 × 20',aceptar:'Crear'});if(v===null)return;
    const m=v.match(/(\d+)\D+(\d+)/);if(!m){toast('Escribe las columnas y las filas: 30 × 20');return;}
    cols=Math.max(4,Math.min(200,+m[1]));filas=Math.max(4,Math.min(200,+m[2]));}
  const c=p.fija?p.fija.casilla:Math.min(70,Math.floor(LADO/Math.max(cols,filas))),w=p.fija?p.fija.w:cols*c,h=p.fija?p.fija.h:filas*c;   // la casilla, en píxeles enteros
  const im=await abreImg(PlantillasMapa.src({plant:p.id,cols,filas}));if(!im){toast('No se ha podido crear el mapa');return;}
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(im,0,0,w,h);
  const b=await new Promise(ok=>cv.toBlob(ok,'image/png')),it=await sube(b,p.n);if(!it)return;
  it.campos.cuadricula={w,h,casilla:c,offx:p.fija?p.fija.offx:0,offy:p.fija?p.fija.offy:0,cuad:p.cuad};it.campos.plano={...Plano.vacio(),dib:true};_set_cpDirty(true);cpFlush();ve(it.id);   // en un suelo liso, las paredes las dibuja la app también en la mesa
}

/* ---------- el mapa abierto ---------- */
/* E: {id, src, w, h, c: su cuadrícula {casilla, offx, offy}, p: su plano, herr: la herramienta, cam: {x, y, k} (el píxel del centro y los píxeles de pantalla por píxel), atras, adelante, sel} */
const ve=id=>{const h='#mapas/'+encodeURIComponent(id);if(location.hash===h)abre(id);else location.hash=h;};
const g0=()=>({casilla:E.c.casilla,offx:E.c.offx,offy:E.c.offy});
const tab=()=>MapasTacticos.normMapa({w:E.w,h:E.h,...g0(),cuad:true});
async function abre(id){
  guarda();
  const it=cpGet(id),src=imagenDe(it);if(!it||!src||!msMapaDe(it)&&it.tipo!=='handout'){toast('Ese mapa ya no está en la campaña');cierra();return;}
  if(E&&E.id===id&&E.src===src){pinta();return;}
  pide=id;const im=await abreImg(src);if(pide!==id)return;   // entretanto se ha abierto otro, o se ha salido
  if(!im){toast('No se ha podido leer la imagen del mapa');return;}
  const w=im.naturalWidth,h=im.naturalHeight,k=it.campos.cuadricula,ok=k&&k.w===w&&k.h===h,n=MapasTacticos.normMapa({w,h,...(ok?k:{})});
  E={id,src,w,h,c:{casilla:n.casilla,offx:n.offx,offy:n.offy},p:ok&&it.campos.plano||null,herr:'mano',cam:null,atras:[],adelante:[],sel:-1,ob:-1,sucio:false};
  let auto=false;
  if(!E.p&&ok&&it.campos.generado){E.p=paredesGeneradas(it);auto=!!E.p;}   // los guardados antes de que hubiera paredes
  if(!E.p)E.p=Plano.vacio();
  editor();if(auto){E.sucio=true;guarda();toast('Paredes, puertas y salas sacadas del generador');}
}
function paredesGeneradas(it){
  const o=it.campos.generado;if(!o||!window.GenMapas)return null;
  try{return Plano.deGenerador(GenMapas.generar(o.tipo,GenMapas.parametros(o.tipo,o.parametros),o.semilla),o.casilla_m);}catch(e){console.warn('paredes del generador',e);return null;}
}
const cierra=()=>{if(location.hash==='#mapas'){guarda();E=null;g=null;portada();}else location.hash='#mapas';};
/* ---- cambios: cada uno es un paso de deshacer y se guarda al dejar de tocar */
const foto=()=>({p:E.p,c:E.c});
function cambio(p,c){
  if(!E||(p===E.p&&!c))return;
  E.atras.push(foto());if(E.atras.length>HIST)E.atras.shift();E.adelante=[];
  if(c){const m=MapasTacticos.normMapa({w:E.w,h:E.h,...c}),n={casilla:m.casilla,offx:m.offx,offy:m.offy};p=Plano.reescala(p,E.c,n);E.c=n;}   // otra cuadrícula: las paredes siguen sobre el dibujo
  E.p=p;tocado();
}
function tocado(){E.sucio=true;clearTimeout(tg);tg=setTimeout(guarda,500);pinta();}
function deshace(rehace){const a=rehace?E.adelante:E.atras,b=rehace?E.atras:E.adelante;if(!a.length)return;b.push(foto());Object.assign(E,a.pop());tocado();}
function guarda(){
  clearTimeout(tg);if(!E||!E.sucio)return;E.sucio=false;
  const it=cpGet(E.id);if(!it||imagenDe(it)!==E.src)return;
  const c=it.campos,antes={p:c.plano||null,c:c.cuadricula||null};
  c.cuadricula={w:E.w,h:E.h,...g0(),cuad:!antes.c||antes.c.cuad!==false};
  if(Plano.hay(E.p)||E.p.z.length||E.p.dib)c.plano=E.p;else delete c.plano;
  it.editado=Date.now();_set_cpDirty(true);cpFlush();alTablero(it,antes);
}
/* los mapas tácticos que ya usan esta imagen: la cuadrícula, si seguían la de la nota, y las paredes nuevas con las puertas y las luces como estén en la partida */
function alTablero(it,antes){
  const ig=(a,b)=>['casilla','offx','offy'].every(k=>Math.abs(a[k]-b[k])<.05);let hay=false;
  for(const t of state.mapasTacticos){
    let m=(mtD(t.id)||{}).mapa;if(!m||m.nid!==it.id||m.w!==E.w||m.h!==E.h)continue;
    if(antes.c&&ig(m,antes.c)&&!ig(m,E.c)){MapasTacticos.ponerMapa(state,t.id,g0());m=mtD(t.id).mapa;}
    const p=it.campos.plano?Plano.reescala(it.campos.plano,E.c,m):null,a=antes.p&&antes.c?Plano.reescala(antes.p,antes.c,m):null;
    MapasTacticos.cambiaPlano(state,t.id,()=>p&&Plano.fusiona(p,m.plano||null,a));hay=true;}
  if(hay){save();render();}
}
/* ---------- pintar ---------- */
function editor(){
  const it=cpGet(E.id);
  q('[data-gs-izq]').innerHTML=`<button type="button" class="gm-b gs-vuelve" data-gs="cierra">${ic('prev')}Todos los mapas</button>
    <label class="gm-campo">Nombre<input type="text" class="gs-nombre noi18n" maxlength="80" value="${esc(cpName(it))}"></label>
    <section class="gm-sec"><h3 class="gm-h">Luz del mapa</h3><fieldset class="gm-seg"><legend class="gm-sr">Luz del mapa</legend>${Plano.LUCES.map((n,i)=>`<label><input type="radio" name="gs-amb" value="${i}"><span>${n}</span></label>`).join('')}</fieldset>
      <p class="gm-nota gs-ambn"></p><label class="gm-chk"><input type="checkbox" data-gp="dib">Dibujar las paredes en la mesa</label><p class="gm-nota">Quítalo si la imagen ya las trae: a los jugadores les sobran.</p></section>
    <section class="gm-sec"><h3 class="gm-h">Habitaciones</h3><ul class="gs-salas"></ul></section>
    <section class="gm-sec"><h3 class="gm-h">Cuadrícula</h3>
      <p class="gm-nota">Para que coincida con la del dibujo, marca en el mapa un cuadro de <input type="number" class="gs-num" data-go="cuad.n" min="1" max="100" value="${O.cuad.n}" aria-label="Casillas de lado del cuadro que marcas"> casillas de lado.</p>
      <button type="button" class="gm-b" data-gs="h" data-h="cuad" aria-pressed="false">${ic('area')}Marcar casillas en el mapa</button>
      <div class="gs-tres"><label class="gm-campo">Casillas a lo ancho<input type="number" class="gs-num" data-gc="cols" min="1" max="200" step="1"></label><label class="gm-campo">Desplazar →<input type="number" class="gs-num" data-gc="offx" step="1" min="0"></label><label class="gm-campo">Desplazar ↓<input type="number" class="gs-num" data-gc="offy" step="1" min="0"></label></div></section>`;
  q('[data-gs-pie]').innerHTML=`<button type="button" class="gm-b gm-prim" data-gs="explora">Explorar con este mapa</button><button type="button" class="gm-b" data-gs="combate">${ic('sword')}Usarlo en el combate</button>`;
  q('[data-gs-der]').innerHTML=`<div class="gs-barra" role="toolbar" aria-label="Herramientas del plano">${HERR.map(([k,n,d,s],i)=>`<button type="button" class="gm-b gs-h" data-gs="h" data-h="${k}" aria-pressed="false" title="${esc(n+' ('+(i+1)+'). '+d)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${s}"/></svg><span>${n}</span></button>`).join('')}</div>
    <div class="gs-op"></div>
    <div class="gm-vista gs-lienzo" tabindex="0" role="application" aria-label="El mapa: rueda para acercar, botón central o Espacio para moverlo, 1 a 8 para las herramientas, Ctrl+Z para deshacer"><div class="gs-hoja nou" style="width:${E.w}px;height:${E.h}px"><img alt="" draggable="false" src="${esc(E.src)}"><canvas class="gs-luz"></canvas><div class="gs-cuad"></div><svg class="gs-plano" aria-hidden="true"></svg></div></div>
    <div class="gm-bajo"><p class="gm-medidas gs-med" aria-live="polite"></p><label class="gm-chk"><input type="checkbox" data-gv="cuad"${verCuad?' checked':''}>Cuadrícula</label><label class="gm-chk"><input type="checkbox" data-gv="luz"${verLuz?' checked':''}>Ver la luz</label>
      <div class="gm-zoom" role="group" aria-label="Deshacer y zoom"><button type="button" class="gm-b" data-gs="des" aria-label="Deshacer" title="Deshacer (Ctrl+Z)">${ic('undo')}</button><button type="button" class="gm-b gs-re" data-gs="reh" aria-label="Rehacer" title="Rehacer (Ctrl+Y)">${ic('undo')}</button>
      <button type="button" class="gm-b" data-gs="menos" aria-label="Alejar" title="Alejar (−)">−</button><button type="button" class="gm-b" data-gs="mas" aria-label="Acercar" title="Acercar (+)">+</button><button type="button" class="gm-b" data-gs="ajusta" title="Ver el mapa entero (0)">Ajustar</button></div></div>`;
  lienzo(q('.gs-lienzo'));herr('mano');pinta();requestAnimationFrame(ajusta);
}
const icoLuz=(l,i,u)=>{const r=Plano.radios(l),osc=Plano.fuente(l.k).osc,F=n=>Math.round(n*1000)/1000;
  return (i===E.sel?`<circle class="gs-r1" cx="${l.x}" cy="${l.y}" r="${F(r.b)}"/>${r.p?`<circle class="gs-r2" cx="${l.x}" cy="${l.y}" r="${F(r.b+r.p)}"/>`:''}`:'')+`<circle class="gs-l${l.off?' off':''}${osc?' osc':''}" cx="${l.x}" cy="${l.y}" r="${F(Math.max(.2,7*u))}"/>`;};
// el recuadro del objeto elegido
const marco=()=>{const o=E.ob>=0&&Plano.cosas(E.p)[E.ob];if(!o)return '';const [w,h]=Plano.mide(o);return `<rect class="gs-sel" x="${o.x-w/2}" y="${o.y-h/2}" width="${w}" height="${h}"/>`;};
function pinta(){
  if(!E||!q('.gs-hoja'))return;
  const m=tab(),c=E.c.casilla,u=E.cam?1/(E.cam.k*c):.02,s=q('.gs-plano');   // u: casillas por píxel de pantalla
  q('.gs-cuad').innerHTML=verCuad||E.herr==='cuad'?mpSvgCuad(m,E.w,E.h):'';
  s.setAttribute('viewBox',`${-E.c.offx/c} ${-E.c.offy/c} ${E.w/c} ${E.h/c}`);
  s.innerHTML=E.p.z.map((z,i)=>`<g class="gs-z${z.luz===''?'':' l'+z.luz}"><rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}"/><text x="${z.x+z.w/2}" y="${z.y+z.h/2}" font-size="${Math.min(.8,z.w/Math.max(4,z.n.length)*1.5)}">${esc(z.n||String(i+1))}</text></g>`).join('')
    +Plano.svgCosas(E.p,{todos:true})+Plano.svg(E.p.m)+E.p.l.map((l,i)=>icoLuz(l,i,u)).join('')+marco()+previa();
  const cv=q('.gs-luz'),con=verLuz&&(E.p.amb!==2||E.p.l.length>0||E.p.z.some(z=>z.luz!==''));cv.hidden=!con;
  if(con){cv.width=m.cols;cv.height=m.filas;cv.style.cssText=`left:${E.c.offx}px;top:${E.c.offy}px;width:${m.cols*c}px;height:${m.filas*c}px`;
    const x=cv.getContext('2d'),n=Plano.niveles(E.p,m.cols,m.filas);for(let i=0;i<n.length;i++)if(n[i]<2){x.fillStyle=n[i]<0?'rgb(30 0 50/.85)':n[i]?'rgb(6 8 20/.4)':'rgb(6 8 20/.72)';x.fillRect(i%m.cols,Math.floor(i/m.cols),1,1);}}
  const pu=E.p.m.filter(t=>Plano.PUERTAS.includes(t[0])).length,ve=E.p.m.filter(t=>t[0]==='v').length,L=E.p.l.length;
  const t=`${m.cols} × ${m.filas} casillas · ${met(m.cols)} × ${met(m.filas)} · ${pu} ${pu===1?'puerta':'puertas'}, ${ve} ${ve===1?'ventana':'ventanas'}, ${L} ${L===1?'luz':'luces'}`,M=q('.gs-med');if(M.textContent!==t)M.textContent=t;
  q('[data-gs="des"]').disabled=!E.atras.length;q('[data-gs="reh"]').disabled=!E.adelante.length;
  for(const r of qa('[name="gs-amb"]'))r.checked=+r.value===E.p.amb;q('[data-gp="dib"]').checked=!!E.p.dib;
  q('.gs-ambn').textContent=E.p.amb===2?'Se ve todo lo que no tapen las paredes. Cada habitación puede tener la suya.':E.p.amb===1?'Penumbra en todo el mapa, salvo donde haya luz.':'Quien no tenga visión en la oscuridad solo ve donde llegue una luz: la suya, la de otro o la del sitio.';
  for(const [k,v] of [['cols',m.cols],['offx',E.c.offx],['offy',E.c.offy]]){const i=q(`[data-gc="${k}"]`);if(document.activeElement!==i)i.value=v;}
  salas();
}
function salas(){
  const u=q('.gs-salas'),a=document.activeElement,k=u.contains(a)&&a.dataset.gz;
  const h=E.p.z.map((z,i)=>`<li><input type="text" class="noi18n" data-gz="n.${i}" maxlength="40" value="${esc(z.n)}" placeholder="Habitación ${i+1}" aria-label="Nombre de la habitación ${i+1}"><select data-gz="luz.${i}" aria-label="Luz de la habitación ${i+1}"><option value="">Como el mapa</option>${Plano.LUCES.map((n,v)=>`<option value="${v}"${z.luz===v?' selected':''}>${n}</option>`).join('')}</select><button type="button" class="gm-b" data-gs="quitasala" data-i="${i}" aria-label="Quitar la habitación ${i+1}" title="La quita de la lista; sus paredes se quedan">${ic('trash')}</button></li>`).join('')
    ||'<li class="gm-nota">Ninguna: dibújalas con «Habitación».</li>';
  if(u._h===h)return;u._h=h;u.innerHTML=h;if(k){const x=u.querySelector(`[data-gz="${k}"]`);if(x)x.focus({preventScroll:true});}
}
const sel=(k,v,L,et)=>`<label>${et}<select data-go="${k}">${L.map(([x,n])=>`<option value="${x}"${String(x)===String(v)?' selected':''}>${n}</option>`).join('')}</select></label>`;
const ANCHO=[[1,met(1)],[2,met(2)],[3,met(3)]];
function herr(h){
  if(!E)return;E.herr=h;if(h!=='mano')E.sel=E.ob=-1;
  for(const b of qa('[data-gs="h"]'))b.setAttribute('aria-pressed',String(b.dataset.h===h));
  q('.gs-lienzo').dataset.h=h;const F=Plano.FUENTES,l=O.luz,d=HERR.find(x=>x[0]===h);
  const m=v=>coma(v*1.5);
  q('.gs-op').innerHTML=`<p>${h==='cuad'?`Arrastra sobre el mapa un cuadro que ocupe justo ${O.cuad.n} × ${O.cuad.n} casillas del dibujo.`:d[2]+'.'}</p>`
    +(h==='sala'?sel('sala.luz',O.sala.luz,[['','La del mapa'],...Plano.LUCES.map((n,i)=>[i,n])],'Luz')+`<label><input type="checkbox" data-go="sala.paredes"${O.sala.paredes?' checked':''}>Con paredes</label>`
    :h==='puerta'?sel('puerta.t',O.puerta.t,[['p','Normal'],['s','Secreta']],'Tipo')+sel('puerta.e',O.puerta.e,[[0,'Cerrada'],[1,'Abierta'],[2,'Con llave']],'Está')+sel('puerta.n',O.puerta.n,ANCHO,'Ancho')
    :h==='ventana'?sel('ventana.e',O.ventana.e,[[0,'Cerrada'],[1,'Abierta'],[2,'Con los postigos']],'Está')+sel('ventana.n',O.ventana.n,ANCHO,'Ancho')
    :h==='luz'?sel('luz.k',l.k,F.map(f=>[f.id,f.n+(f.id==='propia'?'…':f.p?` (${m(f.b)} + ${m(f.p)} m)`:` (${m(f.b)} m)`)]),'Qué es')+(l.k==='propia'?`<label>Luz<input type="number" data-go="luz.b" min="0" max="60" step="1.5" value="${l.b*1.5}">m</label><label>Penumbra<input type="number" data-go="luz.p" min="0" max="60" step="1.5" value="${l.p*1.5}">m más</label>`:'')
    :h==='cosa'?sel('cosa.k',O.cosa.k,Plano.ELEMENTOS.map(x=>[x.id,x.n]),'Qué es')+(O.cosa.k==='texto'?`<label>Texto<input type="text" class="noi18n" data-go="cosa.n" maxlength="40" value="${esc(O.cosa.n||'')}"></label>`:'')+sel('cosa.t',O.cosa.t,[.5,1,2,3,4].map(n=>[n,met(n)]),'Tamaño')+`<button type="button" class="gm-b" data-gs="gira">Girar</button><label><input type="checkbox" data-go="cosa.oc"${O.cosa.oc?' checked':''}>Solo lo veo yo</label>`:'');
  pinta();camara();   // las opciones cambian el alto del lienzo: se recoloca ya, sin esperar al ResizeObserver, para que el puntero siga cuadrando con el dibujo
}
/* ---------- la cámara ---------- */
function camara(){
  const v=q('.gs-lienzo'),h=q('.gs-hoja');if(!v||!E||!E.cam)return;const c=E.cam,W=v.clientWidth,H=v.clientHeight;if(!W||!H)return;
  const fit=Math.min(W/E.w,H/E.h);c.k=Math.max(fit*.6,Math.min(Math.max(fit*2,140/E.c.casilla),c.k));c.x=Math.max(0,Math.min(E.w,c.x));c.y=Math.max(0,Math.min(E.h,c.y));
  h.style.transform=`translate(${W/2-c.x*c.k}px,${H/2-c.y*c.k}px) scale(${c.k})`;
}
function ajusta(){const v=q('.gs-lienzo');if(!v||!E||!v.clientWidth)return;E.cam={x:E.w/2,y:E.h/2,k:Math.min(v.clientWidth/E.w,v.clientHeight/E.h)*.97};camara();pinta();}
function zoom(f,px,py){
  const v=q('.gs-lienzo'),c=E&&E.cam;if(!c)return;px=px==null?v.clientWidth/2:px;py=py==null?v.clientHeight/2:py;
  const wx=c.x+(px-v.clientWidth/2)/c.k,wy=c.y+(py-v.clientHeight/2)/c.k;c.k*=f;camara();c.x=wx-(px-v.clientWidth/2)/c.k;c.y=wy-(py-v.clientHeight/2)/c.k;camara();
  if(E.p.l.length&&!g)pinta();   // las luces se dibujan siempre del mismo tamaño en pantalla
}
const mueve=(dx,dy)=>{const c=E&&E.cam;if(!c)return;c.x-=dx/c.k;c.y-=dy/c.k;camara();};
/* ---------- los gestos ---------- */
const rel=e=>{const r=q('.gs-lienzo').getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
// el punto del mapa bajo el puntero, en casillas (con decimales); d: a cuántas casillas equivalen 12 píxeles de pantalla
function punto(e){const v=q('.gs-lienzo'),p=rel(e),c=E.cam,k=E.c.casilla;return {x:(c.x+(p.x-v.clientWidth/2)/c.k-E.c.offx)/k,y:(c.y+(p.y-v.clientHeight/2)/c.k-E.c.offy)/k,d:Math.min(.6,12/(c.k*k))};}
const vert=(p,libre)=>libre?{x:p.x,y:p.y}:{x:Math.round(p.x),y:Math.round(p.y)};
const caja=(a,b)=>{const m=tab(),X=v=>Math.max(0,Math.min(m.cols-1,Math.floor(v))),Y=v=>Math.max(0,Math.min(m.filas-1,Math.floor(v))),x=Math.min(X(a.x),X(b.x)),y=Math.min(Y(a.y),Y(b.y));return {x,y,w:Math.abs(X(a.x)-X(b.x))+1,h:Math.abs(Y(a.y)-Y(b.y))+1};};
const hueco=(p,h)=>{const o=O[h],s=Plano.hueco(E.p,p.x,p.y,+o.n);return [h==='ventana'?'v':o.t,...s,+o.e];};
const luzNueva=(p,libre)=>({x:libre?p.x:Math.floor(p.x)+.5,y:libre?p.y:Math.floor(p.y)+.5,k:O.luz.k,...(O.luz.k==='propia'?{b:O.luz.b,p:O.luz.p}:{})});
// un objeto se encaja en la cuadrícula según lo que mide: el de 2 casillas, con el centro en una esquina
const cosaNueva=(p,libre)=>{const o=O.cosa,n=Math.round(o.t),en=v=>libre?v:n%2||o.t<1?Math.floor(v)+.5:Math.round(v);return {k:o.k,x:en(p.x),y:en(p.y),t:o.t,g:o.g,oc:o.oc,n:o.n};};
// lo que se va a poner, dibujado antes de soltar
function previa(){
  const R=(x,y,w,h)=>`<rect class="gs-pre" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  if(g&&g.a&&g.b){
    if(g.h==='sala'){const c=caja(g.a,g.b);return R(c.x,c.y,c.w,c.h)+`<text class="gs-cota" x="${c.x+c.w/2}" y="${c.y+c.h/2}" font-size=".6">${met(c.w)} × ${met(c.h)}</text>`;}
    if(g.h==='pared'){const a=vert(g.a,g.libre),b=vert(g.b,g.libre);return `<path class="gs-pre" d="M${a.x} ${a.y}L${b.x} ${b.y}"/>`;}
    if(g.h==='cuad'){const l=Math.max(Math.abs(g.a.x-g.b.x),Math.abs(g.a.y-g.b.y)),x=g.b.x<g.a.x?g.a.x-l:g.a.x,y=g.b.y<g.a.y?g.a.y-l:g.a.y,n=O.cuad.n;let d='';for(let i=1;i<n;i++)d+=`M${x+l*i/n} ${y}v${l}M${x} ${y+l*i/n}h${l}`;return R(x,y,l,l)+`<path class="gs-pre f" d="${d}"/>`;}
    return '';}
  if(g||!E.cur)return '';
  if(E.herr==='puerta'||E.herr==='ventana')return `<g class="gs-fant">${Plano.svg([hueco(E.cur,E.herr)])}</g>`;
  if(E.herr==='pared'){const v=vert(E.cur);return `<circle class="gs-pre" cx="${v.x}" cy="${v.y}" r=".12"/>`;}
  if(E.herr==='cosa'){const c=Plano.ponCosa(Plano.vacio(),cosaNueva(E.cur));return `<g class="gs-fant">${Plano.svgCosas(c,{todos:true})}</g>`;}
  if(E.herr==='luz'){const l=luzNueva(E.cur),r=Plano.radios(l);return `<circle class="gs-r1" cx="${l.x}" cy="${l.y}" r="${r.b}"/>${r.p?`<circle class="gs-r2" cx="${l.x}" cy="${l.y}" r="${r.b+r.p}"/>`:''}`;}
  return '';
}
let raf=0;const luego=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(E&&q('.gs-plano')){const s=q('.gs-plano');s.querySelectorAll('.gs-pre,.gs-cota,.gs-fant,.gs-r1,.gs-r2').forEach(x=>x.remove());s.insertAdjacentHTML('beforeend',previa());}});};
function borra(p){const n=Plano.borraEn(E.p,p.x,p.y,p.d);if(n===E.p)return;if(!g.foto){g.foto=foto();}E.p=n;pinta();}
function suelta(e){
  const G=g;g=null;if(!G||!E)return;
  if(G.h==='borra'){if(G.foto){const n=E.p;E.p=G.foto.p;cambio(n);}return;}
  if(G.h==='mano'){
    if(G.foto){const n=E.p;E.p=G.foto.p;cambio(n);return;}   // se ha movido una luz o un objeto
    if(!G.mov&&!G.pan){const p=punto(e),que=enPunto(p);elige(que);if(que)setTimeout(()=>{if(E)menu(que,e);});}   // después del «click» de esta pulsación, que cierra los menús abiertos
    return;}
  if(!G.b)return;
  if(G.h==='sala'){const c=caja(G.a,G.b),o=O.sala,d={n:'',luz:o.luz};cambio(o.paredes?Plano.habitacion(E.p,c.x,c.y,c.w,c.h,d):Plano.norm({...E.p,z:[...E.p.z,{...d,...c}]}));}
  else if(G.h==='pared'){const a=vert(G.a,G.libre),b=vert(G.b,G.libre);cambio(Plano.pon(E.p,['m',a.x,a.y,b.x,b.y]));}   // sin arrastrar no hay pared
  else if(G.h==='cuad'){const l=Math.max(Math.abs(G.a.x-G.b.x),Math.abs(G.a.y-G.b.y)),k=E.c.casilla;
    if(l*k<8){pinta();return;}const c=l*k/O.cuad.n,x=(G.b.x<G.a.x?G.a.x-l:G.a.x)*k+E.c.offx,y=(G.b.y<G.a.y?G.a.y-l:G.a.y)*k+E.c.offy;
    if(c<MapasTacticos.MAPA.casilla.min||Math.max(E.w,E.h)/c>200){toast('Esas casillas saldrían demasiado pequeñas: marca un cuadro mayor o menos casillas');pinta();return;}
    cambio(E.p,{casilla:c,offx:x,offy:y});}
  pinta();
}
const elige=que=>{E.sel=que&&que.luz!=null?que.luz:-1;E.ob=que&&que.ob!=null?que.ob:-1;pinta();};
const enPunto=p=>{const l=Plano.luzEn(E.p,p.x,p.y,Math.max(.3,p.d));if(l>=0)return {luz:l};const t=Plano.cerca(E.p,p.x,p.y,p.d);if(t)return {t:t.i};const o=Plano.cosaEn(E.p,p.x,p.y);return o>=0?{ob:o}:null;};
/* el menú de lo que hay en ese punto */
function ancla(e){const v=q('.gs-lienzo'),p=rel(e);let a=v.querySelector('.gs-ancla');if(!a){a=document.createElement('span');a.className='gs-ancla';v.append(a);}a.style.left=p.x+'px';a.style.top=p.y+'px';return a;}
function menu(que,e){
  const an=ancla(e);
  if(que.luz!=null){const i=que.luz,l=E.p.l[i],f=Plano.fuente(l.k);
    mtMenuAbre(an,f.n,[{t:l.off?'Encender':'Apagar',fn:()=>cambio(Plano.cambiaLuz(E.p,i,{off:!l.off}))},{t:'Cambiar por la de «Luz»: '+Plano.fuente(O.luz.k).n,off:l.k===O.luz.k&&l.k!=='propia',fn:()=>cambio(Plano.cambiaLuz(E.p,i,{k:O.luz.k,b:O.luz.b,p:O.luz.p}))},{t:'Quitar',fn:()=>{E.sel=-1;cambio(Plano.quitaLuz(E.p,i));}}]);return;}
  if(que.ob!=null){const i=que.ob,c=Plano.cosas(E.p)[i],f=Plano.elemento(c.k),T=[.5,1,2,3,4,6,8],k=T.findIndex(t=>t>=c.t-.01),pon=o=>()=>{cambio(Plano.cambiaCosa(E.p,i,o));elige({ob:i});};
    mtMenuAbre(an,c.n||f.n,[...(c.k==='texto'?[{t:'Cambiar el texto…',fn:async()=>{const v=await Dlg.texto('Texto del rótulo',{valor:c.n,aceptar:'Cambiar'});if(v&&v.trim())pon({n:v})();}}]:[{t:'Girar (R)',fn:pon({g:(c.g||0)+45})}]),
      {t:'Más grande',off:k<0||k>=T.length-1,fn:pon({t:T[k+1]})},{t:'Más pequeño',off:k===0,fn:pon({t:T[k<0?T.length-1:k-1]})},{t:c.oc?'Enseñar a los jugadores':'Que solo lo vea yo',fn:pon({oc:!c.oc})},{t:'Quitar',fn:()=>{E.ob=-1;cambio(Plano.quitaCosa(E.p,i));}}]);return;}
  const i=que.t,s=E.p.m[i],pon=o=>()=>cambio(Plano.cambia(E.p,i,o));
  if(s[0]==='m'){const p=punto(e);mtMenuAbre(an,'Pared',[{t:'Abrir una puerta aquí',fn:()=>cambio(Plano.pon(E.p,hueco(p,'puerta')))},{t:'Abrir una ventana aquí',fn:()=>cambio(Plano.pon(E.p,hueco(p,'ventana')))},{t:'Quitar toda la pared',fn:()=>cambio(Plano.quita(E.p,i))}]);return;}
  const v=s[0]==='v',est=v?['Cerrada','Abierta','Con los postigos']:['Cerrada','Abierta','Con llave'];
  mtMenuAbre(an,v?'Ventana':s[0]==='s'?'Puerta secreta':'Puerta',[...est.map((t,k)=>({t,marcado:s[5]===k,fn:pon({e:k})})),...(v?[]:[{t:s[0]==='s'?'Puerta normal':'Puerta secreta',fn:pon({t:s[0]==='s'?'p':'s'})}]),{t:'Quitar y dejar la pared',fn:()=>cambio(Plano.tapia(E.p,i))},{t:'Quitar y dejar el hueco',fn:()=>cambio(Plano.quita(E.p,i))}]);
}
// lleva la luz o el objeto cogido a otro sitio, encajado en la cuadrícula; con Mayús, libre
function arrastra(e){
  const p=punto(e),x=g.que;if(!g.foto){g.foto=foto();E.sel=x.luz!=null?x.luz:-1;E.ob=x.ob!=null?x.ob:-1;}
  if(x.luz!=null){E.p=Plano.cambiaLuz(E.p,x.luz,e.shiftKey?{x:p.x,y:p.y}:{x:Math.floor(p.x)+.5,y:Math.floor(p.y)+.5});return pinta();}
  const c=Plano.cosas(E.p)[x.ob],n=Math.round(c.t),en=v=>e.shiftKey?v:n%2||c.t<1?Math.floor(v)+.5:Math.round(v);E.p=Plano.cambiaCosa(E.p,x.ob,{x:en(p.x),y:en(p.y)});pinta();
}
function gira(){if(E.ob>=0){const c=Plano.cosas(E.p)[E.ob];cambio(Plano.cambiaCosa(E.p,E.ob,{g:(c.g||0)+45}));}else{O.cosa.g=(O.cosa.g+45)%360;luego();}}
function quitaElegido(){if(E.ob>=0){const i=E.ob;E.ob=-1;cambio(Plano.quitaCosa(E.p,i));}else if(E.sel>=0){const i=E.sel;E.sel=-1;cambio(Plano.quitaLuz(E.p,i));}}
function lienzo(v){
  const P=new Map();let pinza=null,espacio=false;
  v.addEventListener('wheel',e=>{e.preventDefault();const p=rel(e),d=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?400:1);zoom(Math.exp(-d*.0015),p.x,p.y);},{passive:false});
  v.addEventListener('pointerdown',e=>{
    if(!E||!E.cam||e.button===2)return;if(e.button===1)e.preventDefault();
    try{v.setPointerCapture(e.pointerId);}catch{}
    P.set(e.pointerId,rel(e));
    if(P.size===2){if(g&&g.foto)E.p=g.foto.p;g=null;const [a,b]=[...P.values()];pinza={d:Math.hypot(a.x-b.x,a.y-b.y)||1,x:(a.x+b.x)/2,y:(a.y+b.y)/2};pinta();return;}   // dos dedos: mover y acercar, sin dibujar
    const p=punto(e),pan=e.button===1||espacio;g={h:pan?'mano':E.herr,pan,pid:e.pointerId,a:p,x0:e.clientX,y0:e.clientY,libre:e.shiftKey};
    v.classList.toggle('arr',g.h==='mano');
    if(g.h==='mano'&&!pan){const x=enPunto(p);if(x&&x.t==null)g.que=x;}
    if(g.h==='borra')borra(p);
    else if(g.h==='cosa'){g=null;const c=cosaNueva(p,e.shiftKey),n=Plano.ponCosa(E.p,c);if(n!==E.p)cambio(n);else if(c.k==='texto'){toast('Escribe primero el texto del rótulo');const t=q('[data-go="cosa.n"]');if(t)t.focus();}else toast(`Como mucho ${Plano.MAX.e} objetos por mapa`);}
    else if(g.h==='puerta'||g.h==='ventana'){const s=hueco(p,g.h);g=null;cambio(Plano.pon(E.p,s));}
    else if(g.h==='luz'){const l=luzNueva(p,e.shiftKey);g=null;if(E.p.l.length>=Plano.MAX.l)toast(`Como mucho ${Plano.MAX.l} luces por mapa`);else cambio(Plano.ponLuz(E.p,l));}
    else if(g.h==='sala'){g.b=p;luego();}
  });
  v.addEventListener('pointermove',e=>{
    if(!E||!E.cam)return;const ant=P.get(e.pointerId);
    if(ant){const p=rel(e);P.set(e.pointerId,p);
      if(pinza&&P.size>=2){const [a,b]=[...P.values()],d=Math.hypot(a.x-b.x,a.y-b.y)||1,x=(a.x+b.x)/2,y=(a.y+b.y)/2;mueve(x-pinza.x,y-pinza.y);zoom(d/pinza.d,x,y);pinza={d,x,y};return;}
      if(!g)return;
      if(!g.mov&&Math.hypot(e.clientX-g.x0,e.clientY-g.y0)<4)return;
      g.mov=true;g.libre=e.shiftKey;
      if(g.h==='mano'&&g.que)arrastra(e);else if(g.h==='mano')mueve(p.x-ant.x,p.y-ant.y);else if(g.h==='borra')borra(punto(e));else{g.b=punto(e);luego();}
      return;}
    E.cur=punto(e);if(['puerta','ventana','luz','pared','cosa'].includes(E.herr))luego();
  });
  const fin=(e,no)=>{if(!P.delete(e.pointerId))return;v.classList.remove('arr');if(P.size<2)pinza=null;if(g&&g.pid===e.pointerId){if(no){if(g.foto)E.p=g.foto.p;g=null;pinta();}else suelta(e);}};
  v.addEventListener('pointerup',e=>fin(e));v.addEventListener('pointercancel',e=>fin(e,true));
  v.addEventListener('pointerleave',()=>{if(E&&!g){E.cur=null;luego();}});
  v.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();if(!E||!E.cam)return;const x=enPunto(punto(e));if(x)menu(x,e);else herr('mano');});
  v.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||!E)return;const n=Math.round(Math.min(v.clientWidth,v.clientHeight)*.15);
    if(e.key==='r'||e.key==='R'){e.preventDefault();gira();return;}
    if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();quitaElegido();return;}
    if(e.key===' '){espacio=true;e.preventDefault();return;}
    if(e.key==='Escape'){if(g){if(g.foto)E.p=g.foto.p;g=null;pinta();}else if(E.herr!=='mano')herr('mano');else if(E.sel>=0||E.ob>=0)elige(null);else return;e.preventDefault();e.stopPropagation();return;}
    const a=HERR[+e.key-1]?()=>herr(HERR[+e.key-1][0]):{'+':()=>zoom(1.4),'=':()=>zoom(1.4),'-':()=>zoom(1/1.4),'0':ajusta,ArrowLeft:()=>mueve(n,0),ArrowRight:()=>mueve(-n,0),ArrowUp:()=>mueve(0,n),ArrowDown:()=>mueve(0,-n)}[e.key];
    if(a){e.preventDefault();a();}
  });
  v.addEventListener('keyup',e=>{if(e.key===' ')espacio=false;});v.addEventListener('blur',()=>{espacio=false;});
  if(window.ResizeObserver)new ResizeObserver(()=>{if(E&&E.cam)camara();else ajusta();}).observe(v);
}
/* ---------- usarlo ---------- */
function usa(explora){
  const it=E&&cpGet(E.id);if(!it)return;E.sucio=true;guarda();
  if(it.tipo==='lugar'&&!it.campos.combate){it.campos.combate=true;_set_cpDirty(true);cpFlush();}
  mpUsarLugar(it.id,{explora});
}
/* «Paredes y luces» del tablero (mapa-exploracion.js): abre aquí el mapa de ese mapa táctico. Si aún no es de la campaña (un suelo de la app, una cuadrícula lisa o un enlace), primero se guarda
   como imagen, con las mismas casillas: las fichas no se mueven */
async function desdeTablero(id){
  const m=(mtD(id)||{}).mapa;if(!m||esJug())return;if(m.nid&&imagenDe(cpGet(m.nid)))return ve(m.nid);
  let b=null,w=m.w,h=m.h,c=m.casilla,offx=m.offx,offy=m.offy;const t=state.mapasTacticos.find(x=>x.id===id);
  if(m.url)try{const S=window.__AppShell&&window.__AppShell.mapas,r=S?await S.bajar(m.url):await fetch(m.url,{credentials:'omit',referrerPolicy:'no-referrer'});b=S?r&&r.ok&&new Blob([r.datos],{type:r.tipo}):r.ok&&await r.blob();}catch{}
  else{if(!m.w){c=Math.min(70,Math.floor(LADO/Math.max(m.cols,m.filas)));w=m.cols*c;h=m.filas*c;offx=offy=0;}
    const im=await abreImg(PlantillasMapa.src(m.plant?m:{plant:'blanco',cols:m.cols,filas:m.filas}));if(im){const cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(im,0,0,w,h);b=await new Promise(ok=>cv.toBlob(ok,'image/png'));}}
  if(!b){toast(NO_WEB,9000);return;}
  const it=await sube(b,t?t.nombre:'Mapa');if(!it||(mtD(id)||{}).mapa!==m)return;
  const f=await abreImg(it.img),k=f.naturalWidth/w,q={w:f.naturalWidth,h:f.naturalHeight,casilla:c*k,offx:offx*k,offy:offy*k,cuad:m.cuad};   // la imagen puede haberse guardado con menos píxeles
  it.campos.cuadricula=q;it.campos.plano=Plano.norm({...(m.plano||Plano.vacio()),dib:!m.url});_set_cpDirty(true);cpFlush();
  MapasTacticos.ponerMapa(state,id,{nid:it.id,...q,plano:it.campos.plano});save();render();ve(it.id);
}
/* ---------- el libro ---------- */
function portada(){   // sin mapa abierto: la lista
  if(!V())return;
  q('[data-gs-pie]').innerHTML='';q('[data-gs-izq]').innerHTML=plantIzq();lista();
  q('[data-gs-der]').innerHTML=`<div class="gs-vacio"><p><b>Elige un mapa</b> para definir sus paredes, puertas, ventanas, luces y objetos, o añade uno.</p><p>También puedes soltar aquí una imagen o pegarla con Ctrl+V.</p></div>`;
}
function duplica(id){
  const it=cpGet(id);if(!it)return;const c=it.campos,n=Notas.norm({tipo:'handout',nombre:`${cpName(it)} (copia)`.slice(0,80),img:imagenDe(it),campos:{doc:'Mapa',cuadricula:c.cuadricula,plano:c.plano}});
  if(!n||!n.img){toast('No se ha podido duplicar el mapa');return;}CP.push(n);_set_cpDirty(true);cpFlush();lista();toast(`«${cpName(n)}» añadido a la campaña`);
}
// una imagen de la Galería se borra entera; del lugar solo se quita su mapa (con sus chinchetas), que el lugar es una nota de la campaña
async function quitaMapa(id){
  const it=cpGet(id);if(!it)return;const lu=it.tipo==='lugar',en=state.mapasTacticos.filter(t=>((mtD(t.id)||{}).mapa||{}).nid===id).map(t=>`«${t.nombre}»`);
  if(!await Dlg.si((lu?`¿Quitar su mapa a «${cpName(it)}»? El lugar sigue en la campaña, sin mapa ni chinchetas.`:`¿Borrar «${cpName(it)}»? También desaparece de la Galería.`)+(en.length?` Lo usa ${en.join(', ')}, que se quedará sin imagen.`:''),{aceptar:lu?'Quitar el mapa':'Borrar',peligro:true}))return;
  if(lu){delete it.mapa;for(const k of ['cuadricula','plano','generado'])delete it.campos[k];it.campos.combate=it.campos.vermapa=it.campos.principal=false;it.campos.pines=[];anQuita(id);it.editado=Date.now();}else _set_CP(CP.filter(x=>x!==it));
  _set_cpDirty(true);cpFlush();lista();toast(lu?'Mapa quitado':'Mapa borrado');
}
function menuMapa(b){
  const it=cpGet(b.dataset.id);if(!it)return;
  mtMenuAbre(b,cpName(it),[{t:'Abrir y configurar',fn:()=>ve(it.id)},{t:'Duplicar',fn:()=>duplica(it.id)},{t:it.tipo==='lugar'?'Ver en Consultar mapa':'Ver en la Galería',fn:()=>{location.hash=it.tipo==='lugar'?'#mapa/'+encodeURIComponent(it.id):Notas.href(it);}},{t:it.tipo==='lugar'?'Quitar el mapa…':'Borrar…',peligro:true,fn:()=>quitaMapa(it.id)}]);
}
const ACC={
  pc:()=>q('.gs-file').click(),web:pideUrl,app:b=>mtMenuAbre(b,'¿Qué suelo quieres?',PlantillasMapa.LISTA.map(p=>({t:p.n,img:PlantillasMapa.mini(p.id),fn:()=>deLaApp(p)}))),generar:()=>{location.hash='#generador';},menu:menuMapa,gira:()=>{O.cosa.g=(O.cosa.g+45)%360;toast(`Girado ${O.cosa.g}°`);},
  abre:b=>ve(b.dataset.id),cierra,h:b=>herr(E.herr===b.dataset.h?'mano':b.dataset.h),des:()=>deshace(),reh:()=>deshace(true),mas:()=>zoom(1.4),menos:()=>zoom(1/1.4),ajusta,
  quitasala:b=>cambio(Plano.quitaZona(E.p,+b.dataset.i)),explora:()=>usa(true),combate:()=>usa(false),
};
function opcion(t){
  const [h,k]=t.dataset.go.split('.');let v=t.type==='checkbox'?t.checked:t.value;
  if(t.type==='number'){v=Number(v);if(!Number.isFinite(v)||String(t.value).trim()==='')return;v=h==='cuad'?Math.max(1,Math.min(100,Math.round(v))):Math.max(0,Math.min(40,v/1.5));}
  else if(k==='t'&&h==='cosa'||k==='luz'&&v!=='')v=+v;
  if(h==='cosa'&&k==='k')O.cosa.oc=!!Plano.elemento(v).oc;
  O[h][k]=v;if(h!=='cuad'||E.herr==='cuad')herr(E.herr);
}
function engancha(){
  if(!$('#pl-css')){const s=document.createElement('style');s.id='pl-css';s.textContent=Plano.CSS;document.head.append(s);}   // el estilo del plano: también lo usa el tablero
  if(listo||!V())return;listo=true;const R=V();
  R.addEventListener('click',e=>{const b=e.target.closest('[data-gs]');if(b&&!b.disabled&&ACC[b.dataset.gs])ACC[b.dataset.gs](b);});
  R.addEventListener('input',e=>{
    const t=e.target;if(t.matches('.gs-busca')){busca=t.value;lista();}
    else if(t.matches('.gs-nombre')&&E){const it=cpGet(E.id);if(it&&t.value.trim()){it.nombre=t.value.trim();it.editado=Date.now();_set_cpDirty(true);}}});
  R.addEventListener('change',e=>{
    const t=e.target;
    if(t.matches('.gs-file')){const F=[...t.files];t.value='';subeVarios(F);return;}
    if(!E)return;
    if(t.matches('.gs-nombre')){cpFlush();return;}
    if(t.name==='gs-amb')return cambio(Plano.norm({...E.p,amb:+t.value}));
    if(t.dataset.gp)return cambio(Plano.norm({...E.p,dib:t.checked}));
    if(t.dataset.go)return opcion(t);
    if(t.dataset.gv){if(t.dataset.gv==='luz')verLuz=t.checked;else verCuad=t.checked;return pinta();}
    if(t.dataset.gz){const [k,i]=t.dataset.gz.split('.');return cambio(Plano.cambiaZona(E.p,+i,{[k]:k==='luz'&&t.value!==''?+t.value:t.value}));}
    if(t.dataset.gc){const v=Number(t.value),k=t.dataset.gc;if(t.value.trim()===''||!Number.isFinite(v)||v<0)return pinta();
      cambio(E.p,k==='cols'?{...E.c,casilla:(E.w-E.c.offx)/Math.max(1,Math.min(200,Math.round(v)))}:{...E.c,[k]:v});}});
  const sirve=e=>!esJug()&&e.dataTransfer&&[...e.dataTransfer.types].some(t=>t==='Files'||t==='text/uri-list');
  R.addEventListener('dragover',e=>{if(sirve(e)){e.preventDefault();e.dataTransfer.dropEffect='copy';}});
  R.addEventListener('drop',e=>{if(!sirve(e))return;e.preventDefault();const F=[...e.dataTransfer.files].filter(f=>f.type.startsWith('image/'));
    if(F.length)subeVarios(F);else{const u=(e.dataTransfer.getData('text/uri-list')||'').split(/\r?\n/).find(x=>x&&x[0]!=='#');if(u)deInternet(u);else toast('Suelta una imagen PNG, JPG o WebP');}});
  document.addEventListener('paste',e=>{
    if(curView()!=='mapas'||esJug()||e.target.closest&&e.target.closest('input,textarea,dialog'))return;
    const F=[...(e.clipboardData&&e.clipboardData.files||[])].filter(f=>f.type.startsWith('image/')),t=e.clipboardData&&e.clipboardData.getData('text/plain').trim();
    if(F.length){e.preventDefault();subeVarios(F.map(f=>new File([f],f.name==='image.png'?'Mapa pegado.png':f.name,{type:f.type})));}else if(/^https:\/\/\S+$/i.test(t||'')){e.preventDefault();deInternet(t);}});
  document.addEventListener('keydown',e=>{   // deshacer aquí es del plano, no del combate
    if(!E||curView()!=='mapas'||!(e.ctrlKey||e.metaKey)||e.altKey||!/^[zy]$/i.test(e.key)||e.target.closest&&e.target.closest('input[type=text],input[type=search],input[type=number],textarea,dialog'))return;
    e.preventDefault();e.stopImmediatePropagation();deshace(/y/i.test(e.key)||e.shiftKey);},true);
  addEventListener('pagehide',guarda);
}
function gesRuta(id){
  if(esJug())return;engancha();
  if(E&&E.id!==id){guarda();E=null;g=null;}
  pide='';if(!E)portada();
  if(id)abre(id);
}
const gesSale=()=>{pide='';guarda();};
// para los tests de navegador
const gesEstado=()=>({id:E&&E.id,plano:E&&E.p,cuad:E&&{...E.c},herr:E&&E.herr,cam:E&&E.cam&&{...E.cam}});
export {desdeTablero as gesDesdeTablero,gesRuta,gesSale,gesEstado,paredesGeneradas as gesParedes,casillaDelNombre as gesCasilla};
