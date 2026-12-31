import './objetos-propios.js';   // cadena de evaluación (js/main.js): va tras los objetos propios y antes de menu-escritorio
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import {save,state} from '../combate/estado-combate.js';
import {toast} from '../combate/combate.js';
import {render} from '../combate/combate-render.js';
import {objetoPropio,objetosPropios} from './objetos-propios.js';
import {enCarpeta,fotograma,medioNombre,pideMedio,seMueve} from './medios-mapa.js';
import {pideHace,pideHaceDe} from './propiedades-objeto.js';
import {mtD,mtMenuAbre} from '../combate/mapas-tacticos.js';
import {mpIcono,mpSvgCuad,mpUsarLugar} from '../combate/mapa-tactico.js';
import {msMapaDe} from '../mesa/mesa-estudio.js';
import {esJug} from '../nucleo/jugador.js';
import {PREFS} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {curView} from '../compendio/compendio-rutas.js';
import {anQuita,_set_CP,_set_cpDirty,CP,cpFlush,cpGet,cpName} from '../campana/campana-datos.js';
import {imgComprimir} from '../campana/sesion-en-juego.js';
import {sesCarga} from '../campana/sesiones-y-reloj.js';
/* ---------- La sección «Mapas»: #mapas (solo máster) ----------
   Todos los mapas de la campaña en un sitio, para explorar y para el combate, y su editor. #mapas/<id> abre ese mapa. El Generador de mapas (#generador) los crea y el mapa táctico
   (#explorar y #combate) los juega; aquí se guardan, se preparan y se cambian.
   - La lista: los mapas de los lugares y las imágenes de la Galería que son mapas (msMapaDe). Se añaden del ordenador (elegir, arrastrar o pegar), de internet (la dirección de una imagen o de un vídeo),
     de la propia app (suelos con cuadrícula) o con el Generador. Los añadidos son un «handout» de la Galería con el tipo «Mapa». Se pueden duplicar y borrar.
   - El editor: habitaciones, paredes, puertas, ventanas, luces y objetos (js/combate/plano-core.js) y la cuadrícula. Se guarda solo en la nota (campos.plano y campos.cuadricula) y los mapas
     tácticos que ya usan esa imagen reciben el cambio sin perder lo que pasó en la partida (Plano.fusiona).
   - Las paredes son de tres clases (Plano.PAREDES) y se ponen rectas, por puntos o a mano alzada; al elegir una se ven los vértices de su trazo, que se arrastran. Al elegir una luz salen sus
     controles sobre el mapa. La luz se dibuja suave (Plano.poligono), pero lo que manda es la de cada casilla (Plano.niveles), que es lo que enseña «Probar la visión»: un ojo de quita y pon,
     que no se guarda.
   - Sus capas: cada clase de elemento es una (Plano.capas), y sale sola al poner lo primero. Ocultar o bloquear una y tocar solo un tipo son ayudas para trabajar (VISTA): no se guardan ni
     cambian lo que ven los jugadores. Eso lo decide cada objeto (`oc`), de uno en uno o por tipos y capas enteras. La papelera de cada tipo sí quita del mapa (quitaDe), y se deshace.
   - Lo que se mueve (fuego, árboles, agua, efectos en casillas) lo dibuja un lienzo debajo del plano (MapaVivo). Un objeto con fuego y la luz de su sitio van juntos: al ponerlo se pone su luz
     («Con su luz»), se mueven y se quitan a la vez, y si la luz se apaga, el fuego también.
   - Un mapa puede ser un vídeo (MP4, WebM) o una imagen animada: de él se guarda un fotograma como imagen y su dirección como fondo animado (`vid` del plano). «Movimiento y efectos» lo cambia o lo
     quita y pone los efectos que cubren el mapa entero (`enc`): lluvia, niebla, ceniza… Los dibuja MapaVideo, igual que en el tablero y en la mesa. El vídeo no se sube a la cuenta: js/mapas/medios-mapa.js.
   En Explorar y en Combate esto se usa (abrir puertas, encender luces, enseñar una trampa); se define aquí. */
const LADO=2048,LIM=880000,HIST=60;   // el tope de las imágenes de la Galería (cpImage)
const V=()=>$('#view-mapas'),q=s=>V()&&V().querySelector(s),qa=s=>V()?[...V().querySelectorAll(s)]:[];
const ic=i=>`<svg class="ic" aria-hidden="true"><use href="#i-${i}"/></svg>`;
const coma=n=>String(Math.round(n*100)/100).replace('.',','),met=n=>coma(n*1.5)+' m';
const O={sala:{luz:'',paredes:true},pared:{e:0,modo:'recta'},puerta:{t:'p',e:0,n:1},ventana:{e:0,n:1},luz:{k:'antorcha',b:4,p:4},cosa:{k:'mesa',t:1,oc:false,g:0,luz:true,lz:'',b:0,so:null},efecto:{k:'fuego',modo:'pon'}};   // las opciones de cada herramienta
let listo=false,pide='',busca='',E=null,g=null,tg=0,verLuz=true,verCuad=true,verMed=true;
const VISTA=new Map();   // por mapa, mientras dura la sesión: {no: capas que no se ven, bl: bloqueadas, pl: las desplegadas (salen todas plegadas), f: lo único que se toca, [capa, tipo] ('' toda la capa) o null}
const vis=()=>{let v=VISTA.get(E.id);if(!v)VISTA.set(E.id,v={no:new Set(),bl:new Set(),pl:new Set(),f:null});return v;};
const fuera=(c,k)=>{const f=vis().f;return !!f&&(f[0]!==c||!!f[1]&&f[1]!==k);},puede=(c,k)=>!vis().no.has(c)&&!vis().bl.has(c)&&!fuera(c,k);
// lo que se acaba de poner se tiene que ver: su capa vuelve a la vista y deja de mandar el selector si es de otro tipo
const asoma=(c,k)=>{const v=vis();v.no.delete(c);if(fuera(c,k))v.f=null;};
const imagenDe=it=>it?it.mapa||it.img||'':'';
const mapas=()=>CP.filter(i=>msMapaDe(i)).sort((a,b)=>(b.editado||0)-(a.editado||0));

/* ---------- las herramientas del editor ---------- */
const HERR=[
  ['mano','Elegir','Arrastra el fondo para mover el mapa, y una luz, un objeto o el extremo de una pared para cambiarlo de sitio; pulsa cualquier cosa para ver qué se puede hacer con ella','M5 3l6 15 2.2-6L19 10z'],
  ['sala','Habitación','Arrastra un rectángulo de casillas: le pone sus cuatro paredes','M4 5h16v14H4zM8 19v-5h4v5'],
  ['pared','Pared','Recta, por puntos o a mano alzada','M3 7h18v10H3zM3 12h18M9 7v5M15 12v5'],
  ['puerta','Puerta','Pulsa sobre una pared para abrir una puerta en ella','M6 21V3h12v18M3 21h18M14.5 12v1'],
  ['ventana','Ventana','Pulsa sobre una pared: deja ver y no deja pasar','M4 4h16v16H4zM12 4v16M4 12h16'],
  ['luz','Luz','Pulsa donde haya una antorcha, una hoguera u otra luz. Con «Elegir», púlsala para ajustarla','M12 3c3 4 5 6 5 9.5a5 5 0 0 1-10 0C7 10 9.5 9 12 3zM12 17v4'],
  ['cosa','Objeto','Pulsa donde vaya. R lo gira antes de ponerlo','M4 9l8-4 8 4v8l-8 4-8-4zM4 9l8 4 8-4M12 13v8'],
  ['borra','Borrar','Pulsa o arrastra por encima de lo que quieras quitar. Al quitar una puerta o una ventana queda la pared','M4 16l9-10 7 6-7 8H8zM9 11l7 6'],
  ['ojo','Visión','Prueba lo que se vería: pulsa donde estaría alguien y arrastra su flecha para girarlo; lo que no vería queda tapado. No se guarda','M2 12q10-13 20 0q-10 13-20 0zM12 9.2a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 1 0 0-5.6z'],
  ['efecto','Efecto','Pulsa casillas o arrastra un rectángulo: quedan ardiendo, heladas, con humo…','M12 3c4 5 6 7 6 11a6 6 0 0 1-12 0c0-2 1-3 2-4 1 1 2 1 2 2 1-3 0-6 2-9z'],
];
// las maneras de poner una pared: [id, nombre, cómo se hace]
const MODOS=[['recta','Recta','Arrastra de una esquina de casilla a otra; con Mayús, por donde quieras'],
  ['puntos','Por puntos','Pulsa punto a punto; doble clic o Intro termina, Retroceso quita el último y pulsar el primero la cierra. Con Mayús, en las esquinas de las casillas'],
  ['mano','A mano alzada','Arrastra siguiendo el dibujo; si acabas donde empezaste, se cierra']];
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
  if(p){const pu=n(s=>Plano.PUERTAS.includes(s[0]));t.push(n(s=>s[0]==='m')?'con paredes':'',pu?`${pu} ${pu===1?'puerta':'puertas'}`:'',p.l.length?`${p.l.length} ${p.l.length===1?'luz':'luces'}`:'',Plano.cosas(p).length?`${Plano.cosas(p).length} ${Plano.cosas(p).length===1?'objeto':'objetos'}`:'',p.amb===0?'a oscuras':'',p.vid?'animado':'');}else t.push('sin paredes');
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
/* la cuadrícula que ya trae el dibujo (cuadricula-core.js) */
const grises=im=>{const w=im.naturalWidth,h=im.naturalHeight,cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);return CuadDibujo.gris(x.getImageData(0,0,w,h).data,w,h);};
const SIN_CUAD=/grid\s*less|no[\s_-]*grid|without[\s_-]*grid|sin[\s_-]*(?:cuadr|rejilla)/i;   // el nombre del archivo dice que no la trae
// la del nombre del archivo manda en el tamaño; la del dibujo, en si ya se ve. null si no se sabe nada
function cuadDeImagen(im,nombre){
  const w=im.naturalWidth,h=im.naturalHeight,c=casillaDelNombre(nombre,w,h),r=SIN_CUAD.test(nombre)?null:CuadDibujo.detecta(grises(im),w,h);
  return c||r?{w,h,...(c?{casilla:c,offx:0,offy:0}:r),cuad:true,...(r?{propia:true}:{})}:null;
}
const casillas=k=>{const m=MapasTacticos.normMapa(k);return `${m.cols} columnas y ${m.filas} filas`;};   // «25 casillas» lo reescribiría el conversor de unidades
// lo que se dice al añadirlo
const traida=it=>{const k=it.campos.cuadricula;return k&&k.propia?`. Ya trae cuadrícula: ${casillas(k)}, una por cuadro`:'';};
// guarda la imagen como mapa de la Galería. Devuelve la nota, o null con su aviso. `cuadro`: si se busca su cuadrícula
async function sube(blob,nombre,cuadro){
  if(!blob||!/^image\/(png|jpeg|webp|gif|bmp|avif)$/.test(blob.type)){toast('Elige una imagen PNG, JPG o WebP');return null;}
  const u=URL.createObjectURL(blob);
  try{
    const im=await abreImg(u);if(!im||!im.naturalWidth){toast('No se pudo leer la imagen');return null;}
    const d=imgComprimir(im,LADO,LIM);if(!d){toast('La imagen es demasiado grande');return null;}
    const k=cuadro?cuadDeImagen(await abreImg(d),nombre):null;
    sesCarga();
    const it=Notas.norm({tipo:'handout',nombre:limpio(nombre)||'Mapa',img:d,campos:{doc:'Mapa',...(k?{cuadricula:k}:{})}});
    if(!it||!it.img){toast('No se ha podido guardar el mapa');return null;}
    CP.push(it);_set_cpDirty(true);cpFlush();return it;
  }finally{URL.revokeObjectURL(u);}
}
// su fondo animado
const ponVid=(it,vid)=>{it.campos.plano={...Plano.vacio(),...it.campos.plano,vid};_set_cpDirty(true);cpFlush();};
const FIJO='Se ha guardado un fotograma, sin movimiento: el archivo no cabe en la cuenta. Para que se mueva, ponlo en tu carpeta de ambientes (en la app) o en internet y elígelo en «Movimiento y efectos» › «Poner un fondo animado…»';
async function subeVarios(F){
  let ult=null,n=0,fijo=false;
  for(const f of F){
    const video=f.type.startsWith('video/');let b=f;
    if(video){const o=URL.createObjectURL(f),r=await fotograma(o);URL.revokeObjectURL(o);b=r&&r.b;if(!b){toast(`No se ha podido leer el vídeo «${f.name}»`);continue;}}
    const it=await sube(b,f.name,true);if(!it)continue;ult=it;n++;
    if(video||await seMueve(f)){const u=await enCarpeta(f.name);if(u)ponVid(it,{u});else fijo=true;}}
  if(ult){ve(ult.id);toast((n>1?`${n} mapas añadidos a la campaña`:`«${cpName(ult)}» ya está en la campaña${traida(ult)}`)+(fijo?'. '+FIJO:''),fijo?14000:undefined);}
}
/* el mapa que es un vídeo de internet: {b: su imagen, vid, fijo: true si su web no deja sacarla}, o null si no se puede abrir */
async function traeVideo(url){
  const S=window.__AppShell&&window.__AppShell.mapas;let r=await fotograma(url,true);
  if((!r||!r.b)&&S){const d=await S.bajar(url,true);if(d&&d.ok&&/^video\//.test(d.tipo)){const o=URL.createObjectURL(new Blob([d.datos],{type:d.tipo}));r=await fotograma(o)||r;URL.revokeObjectURL(o);}}
  r=r||await fotograma(url);if(!r)return null;
  const vid={u:url,v:1};if(r.b)return {b:r.b,vid};
  const cv=document.createElement('canvas');cv.width=r.w;cv.height=r.h;const x=cv.getContext('2d');x.fillStyle='#4a463d';x.fillRect(0,0,r.w,r.h);   // al menos, su forma
  return {b:await new Promise(ok=>cv.toBlob(ok,'image/png')),vid,fijo:true};
}
const NO_WEB='Ese sitio no deja que otra página lea sus imágenes. Copia la imagen (clic derecho, «Copiar imagen») y pégala aquí con Ctrl+V, o descárgala y usa «Del ordenador»';
const ERR={url:'Pega la dirección de una imagen o de un vídeo: empieza por https://',red:'No se ha podido descargar: revisa la dirección y la conexión',servicio:'Ese sitio no ha dado la imagen',pagina:'Esa dirección es de una página, no de la imagen: clic derecho sobre el mapa y «Copiar dirección de la imagen»',tipo:'En esa dirección no hay una imagen PNG, JPG o WebP ni un vídeo MP4 o WebM',grande:'La imagen pasa de 40 MB'};
let bajando=false;
async function deInternet(url){
  url=String(url||'').trim();if(!/^https:\/\/\S+$/i.test(url)){toast(ERR.url);return;}
  if(bajando)return;bajando=true;toast('Descargando el mapa…');
  try{
    let b=null,e='',vid=null,fijo=false,esV=ObjetosMapa.esVideo({u:url});const S=window.__AppShell&&window.__AppShell.mapas;
    if(esV);else if(S){const r=await S.bajar(url);if(r&&r.ok)b=new Blob([r.datos],{type:r.tipo});else{e=ERR[r&&r.error]||ERR.red;esV=!!r&&r.error==='tipo';}}
    else try{const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'});b=await r.blob();if(!r.ok){b=null;e=ERR.servicio;}else if(/^text\/html/.test(b.type)){b=null;e=ERR.pagina;}else if(b.type.startsWith('video/')){b=null;esV=true;}}catch{e=NO_WEB;}
    if(!b&&esV){const r=await traeVideo(url);if(r)({b,vid,fijo}=r);else e=e||'No se ha podido abrir el vídeo: tiene que ser MP4 o WebM, y esa web tiene que dejar enlazarlo';}
    else if(b&&await seMueve(b))vid={u:url};
    if(!b){toast(e,9000);return;}
    let n='';try{n=new URL(url).pathname.split('/').pop();}catch{}
    const it=await sube(b,n,true),ok=!!vid&&ObjetosMapa.medioOk(vid.u);if(it){if(ok)ponVid(it,vid);ve(it.id);toast(`«${cpName(it)}» ya está en la campaña${ok?', con su movimiento':''}${traida(it)}`+(fijo?'. Esa web no deja sacar una imagen del vídeo: donde no llegue, se verá un fondo liso':''),fijo?9000:undefined);}
  }finally{bajando=false;}
}
async function pideUrl(){const v=await Dlg.texto('Dirección de la imagen o del vídeo del mapa. En el navegador: clic derecho sobre el mapa y «Copiar dirección de la imagen» (o del vídeo)',{valor:'https://',aceptar:'Descargar'});if(v!==null)deInternet(v);}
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
/* E.sel, E.ob y E.t: la luz, el objeto y la pared elegidos (-1, ninguno); v, el vértice {x, y} que mueven las flechas; pts, los puntos de la pared que se está poniendo; ojo, el de «Probar la visión»: {x, y: su casilla, dir, osc: casillas, luz: la que lleva}
   E: {id, src, im: la imagen, w, h, c: su cuadrícula {casilla, offx, offy, propia: el dibujo ya la trae}, p: su plano, herr: la herramienta, cam: {x, y, k} (el píxel del centro y los píxeles de pantalla por píxel), atras, adelante} */
const ve=id=>{const h='#mapas/'+encodeURIComponent(id);if(location.hash===h)abre(id);else location.hash=h;};
const g0=()=>({casilla:E.c.casilla,offx:E.c.offx,offy:E.c.offy,...(E.c.propia?{propia:true}:{})});
const tab=()=>MapasTacticos.normMapa({w:E.w,h:E.h,...g0(),cuad:true});
async function abre(id){
  acabaTrazo();guarda();
  const it=cpGet(id),src=imagenDe(it);if(!it||!src||!msMapaDe(it)&&it.tipo!=='handout'){toast('Ese mapa ya no está en la campaña');cierra();return;}
  if(E&&E.id===id&&E.src===src){pinta();return;}
  pide=id;const im=await abreImg(src);if(pide!==id)return;   // entretanto se ha abierto otro, o se ha salido
  if(!im){toast('No se ha podido leer la imagen del mapa');return;}
  const w=im.naturalWidth,h=im.naturalHeight,k=it.campos.cuadricula,ok=k&&k.w===w&&k.h===h,n=MapasTacticos.normMapa({w,h,...(ok?k:{})});
  E={id,src,im,w,h,c:{casilla:n.casilla,offx:n.offx,offy:n.offy,propia:!!n.propia},p:(ok||!k)&&it.campos.plano||null,herr:'mano',cam:null,atras:[],adelante:[],sel:-1,ob:-1,t:-1,v:null,pts:[],ojo:null,sucio:false};
  let auto=false;if(!k&&E.p){E.sucio=true;guarda();}   // recién traído con su fondo animado: con la cuadrícula de siempre, ya se puede jugar
  if(!E.p&&ok&&it.campos.generado){E.p=paredesGeneradas(it);auto=!!E.p;}   // los guardados antes de que hubiera paredes
  if(!E.p)E.p=Plano.vacio();
  editor();if(auto){E.sucio=true;guarda();toast('Paredes, puertas y salas sacadas del generador');}
}
function paredesGeneradas(it){
  const o=it.campos.generado;if(!o||!window.GenMapas)return null;
  try{return Plano.deGenerador(GenMapas.generar(o.tipo,GenMapas.parametros(o.tipo,o.parametros),o.semilla),o.casilla_m);}catch(e){console.warn('paredes del generador',e);return null;}
}
const cierra=()=>{acabaTrazo();if(location.hash==='#mapas'){guarda();E=null;g=null;portada();}else location.hash='#mapas';};
/* ---- cambios: cada uno es un paso de deshacer y se guarda al dejar de tocar */
const foto=()=>({p:E.p,c:E.c});
function cambio(p,c){
  if(!E||(p===E.p&&!c))return;
  E.atras.push(foto());if(E.atras.length>HIST)E.atras.shift();E.adelante=[];
  if(c){const m=MapasTacticos.normMapa({w:E.w,h:E.h,...c}),n={casilla:m.casilla,offx:m.offx,offy:m.offy,propia:!!m.propia};p=Plano.reescala(p,E.c,n);E.c=n;}   // otra cuadrícula: las paredes siguen sobre el dibujo
  E.p=p;E.t=-1;E.v=null;tocado();
}
function tocado(){E.sucio=true;clearTimeout(tg);tg=setTimeout(guarda,500);pinta();}
function deshace(rehace){if(!rehace&&E.pts.length){E.pts.pop();return encima();}const a=rehace?E.adelante:E.atras,b=rehace?E.atras:E.adelante;if(!a.length)return;b.push(foto());Object.assign(E,a.pop());E.sel=E.ob=E.t=-1;E.v=null;tocado();}
function guarda(){
  clearTimeout(tg);if(!E||!E.sucio)return;E.sucio=false;
  const it=cpGet(E.id);if(!it||imagenDe(it)!==E.src)return;
  const c=it.campos,antes={p:c.plano||null,c:c.cuadricula||null};
  c.cuadricula={w:E.w,h:E.h,...g0(),cuad:!antes.c||antes.c.cuad!==false};
  if(Plano.hay(E.p)||E.p.z.length||E.p.dib||E.p.est)c.plano=E.p;else delete c.plano;
  it.editado=Date.now();_set_cpDirty(true);cpFlush();alTablero(it,antes);
}
/* los mapas tácticos que ya usan esta imagen: la cuadrícula, si seguían la de la nota, y las paredes nuevas con las puertas y las luces como estén en la partida */
function alTablero(it,antes){
  const ig=(a,b)=>['casilla','offx','offy'].every(k=>Math.abs(a[k]-b[k])<.05);let hay=false;
  for(const t of state.mapasTacticos){
    let m=(mtD(t.id)||{}).mapa;if(!m||m.nid!==it.id||m.w!==E.w||m.h!==E.h)continue;
    const a0=antes.c||{casilla:MapasTacticos.MAPA.casilla.def,offx:0,offy:0};   // sin ajustar todavía: la de siempre
    if(ig(m,a0)&&(!ig(m,E.c)||!!a0.propia!==E.c.propia)){MapasTacticos.ponerMapa(state,t.id,{...g0(),propia:E.c.propia});m=mtD(t.id).mapa;}
    const p=it.campos.plano?Plano.reescala(it.campos.plano,E.c,m):null,a=antes.p&&antes.c?Plano.reescala(antes.p,antes.c,m):null;
    MapasTacticos.cambiaPlano(state,t.id,()=>p&&Plano.fusiona(p,m.plano||null,a));hay=true;}
  if(hay){save();render();}
}
/* ---------- pintar ---------- */
/* los apartados de la página izquierda: uno abierto a la vez (name) y, a la derecha de su título, cómo está lo suyo (pinta). `abierta` se recuerda al cambiar de mapa */
let abierta='mapa';
const sec=(k,n,h)=>`<details class="gs-se" name="gs-se" data-gse="${k}"${abierta===k?' open':''}><summary>${ic('next')}<h3 class="gm-h">${n}</h3><span class="gs-sev" data-gsev="${k}"></span></summary><div class="gs-sec">${h}</div></details>`;
function editor(){
  const it=cpGet(E.id);
  q('[data-gs-izq]').innerHTML=`<button type="button" class="gm-b gs-vuelve" data-gs="cierra">${ic('prev')}Todos los mapas</button>
    <label class="gm-campo">Nombre<input type="text" class="gs-nombre noi18n" maxlength="80" value="${esc(cpName(it))}"></label>
    <div class="gs-ses">${sec('mapa','En el mapa',`<label class="gm-campo">Tocar solo<select class="gs-tipo" data-gf></select></label><ul class="gs-capas"></ul><p class="gm-nota">«Lo ven» son los jugadores. El ojo y el candado son solo para ti: apartan una capa de tu vista o impiden tocarla.</p>`)
    +sec('salas','Habitaciones',`<ul class="gs-salas"></ul>`)
    +sec('luz','Luz y visión',`<fieldset class="gm-seg"><legend class="gm-sr">Luz del mapa</legend>${Plano.LUCES.map((n,i)=>`<label><input type="radio" name="gs-amb" value="${i}"><span>${n}</span></label>`).join('')}</fieldset><p class="gm-nota gs-ambn"></p>
      <label class="gm-campo">Cuánto abarca la vista<select class="gs-tipo" data-gvi="cono"></select></label><p class="gm-nota">Cada uno ve hacia donde mira; a su espalda queda la niebla. Una ficha puede tener su propio ángulo.</p>
      <label class="gm-campo">Se ve por una ventana<select class="gs-tipo" data-gvi="vent"></select></label><p class="gm-nota">Hay que acercarse para mirar por ella. La luz la cruza siempre.</p>`)
    +sec('dib','Dibujo y leyenda',`<fieldset class="gm-seg"><legend class="gm-sr">Tema del mapa</legend>${Plano.ESTILOS.map(s=>`<label><input type="radio" name="gs-est" value="${s.id}"><span>${s.n}</span></label>`).join('')}</fieldset><p class="gm-nota">Cómo se dibuja lo que pones encima: a pluma, como en los manuales antiguos, a color o pintado, con sombras y volumen.</p>
      <label class="gm-chk" title="Quítalo si la imagen ya las trae: a los jugadores les sobran"><input type="checkbox" data-gp="dib">Dibujar las paredes en la mesa</label><label class="gm-chk"><input type="checkbox" data-gley="mesa">Los jugadores ven la leyenda</label>
      <label class="gm-campo">Dónde va la leyenda<select class="gs-tipo" data-gl>${Plano.ESQUINAS.map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select></label>`)
    +sec('mov','Movimiento y efectos',`<label class="gm-chk" title="El fondo, los efectos, el fuego, los árboles y el agua se mueven, y la luz del fuego parpadea"><input type="checkbox" data-gp="anima">Animar el mapa</label><div class="gs-mov"></div>`)
    +sec('cuad','Cuadrícula',`<p class="gm-nota">Si el dibujo ya trae cuadrícula, cada cuadro suyo será una casilla.</p>
      <div class="gs-alta"><button type="button" class="gm-b" data-gs="detecta">${ic('search')}Detectar la del dibujo</button><button type="button" class="gm-b" data-gs="h" data-h="cuad" aria-pressed="false">${ic('area')}Marcar un cuadro a mano</button></div>
      <label class="gm-chk"><input type="checkbox" data-gc="propia">El dibujo ya trae su cuadrícula</label><p class="gm-nota">La de la app se ve muy suave aquí y en Combate, y nada en la mesa.</p>
      <div class="gs-tres"><label class="gm-campo">Casillas a lo ancho<input type="number" class="gs-num" data-gc="cols" min="1" max="200" step="1"></label><label class="gm-campo">Desplazar →<input type="number" class="gs-num" data-gc="offx" step="1" min="0"></label><label class="gm-campo">Desplazar ↓<input type="number" class="gs-num" data-gc="offy" step="1" min="0"></label></div>`)}</div>`;
  for(const d of qa('.gs-se'))d.addEventListener('toggle',()=>{if(d.open)abierta=d.dataset.gse;else if(abierta===d.dataset.gse)abierta='';});
  q('[data-gs-pie]').innerHTML=`<button type="button" class="gm-b gm-prim" data-gs="explora">Explorar con este mapa</button><button type="button" class="gm-b" data-gs="combate">${ic('sword')}Usarlo en el combate</button>`;
  q('[data-gs-der]').innerHTML=`<div class="gs-barra" role="toolbar" aria-label="Herramientas del plano">${HERR.filter(x=>x[0]!=='efecto').map(([k,n,d,s],i)=>`<button type="button" class="gm-b gs-h" data-gs="h" data-h="${k}" aria-pressed="false" title="${esc(n+(i<9?' ('+(i+1)+')':'')+'. '+d)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${s}"/></svg><span>${n}</span></button>`).join('')}</div>
    <div class="gs-op"></div><div class="gs-cat" popover role="dialog" aria-label="Objetos y efectos"></div>
    <div class="gm-vista gs-lienzo" tabindex="0" role="application" aria-label="El mapa: rueda para acercar, botón central o Espacio para moverlo, 1 a 9 para las herramientas, flechas para mover lo elegido o el punto donde se dibuja, Espacio para ponerlo, R para girar, Ctrl+Z para deshacer"><div class="gs-hoja nou" style="width:${E.w}px;height:${E.h}px"><img alt="" draggable="false" src="${esc(E.src)}"><canvas class="gs-luz"></canvas><canvas class="gs-vivo"></canvas><div class="gs-cuad"></div><svg class="gs-plano" aria-hidden="true"></svg></div><div class="gs-panel" role="group" hidden></div></div>
    <div class="gm-bajo"><p class="gm-medidas gs-med" aria-live="polite"></p><button type="button" class="gm-b gs-solo" data-gs="todo" title="Volver a tocarlo todo" hidden></button><label class="gm-chk"><input type="checkbox" data-gv="cuad"${verCuad?' checked':''}>Cuadrícula</label><label class="gm-chk"><input type="checkbox" data-gv="luz"${verLuz?' checked':''}>Ver la luz</label><label class="gm-chk"><input type="checkbox" data-gley="yo">Leyenda</label><label class="gm-chk" title="El fondo animado y los efectos de todo el mapa. Solo cambia lo que ves tú"><input type="checkbox" data-gv="med"${verMed?' checked':''}>Efectos</label>
      <div class="gm-zoom" role="group" aria-label="Deshacer y zoom"><button type="button" class="gm-b" data-gs="des" aria-label="Deshacer" title="Deshacer (Ctrl+Z)">${ic('undo')}</button><button type="button" class="gm-b gs-re" data-gs="reh" aria-label="Rehacer" title="Rehacer (Ctrl+Y)">${ic('undo')}</button>
      <button type="button" class="gm-b" data-gs="menos" aria-label="Alejar" title="Alejar (−)">−</button><button type="button" class="gm-b" data-gs="mas" aria-label="Acercar" title="Acercar (+)">+</button><button type="button" class="gm-b" data-gs="ajusta" title="Ver el mapa entero (0)">Ajustar</button></div></div>`;
  lienzo(q('.gs-lienzo'));herr('mano');pinta();requestAnimationFrame(ajusta);
}
const F3=n=>Math.round(n*1000)/1000,porPx=()=>E.cam?1/(E.cam.k*E.c.casilla):.02;   // casillas por píxel de pantalla
const enCono=l=>Plano.radios(l).a<360;
/* ---- la luz: cada haz es un polígono (Plano.poligono) que se guarda con su luz. Al mover una, las demás siguen siendo las mismas y solo se calcula la suya; al tocar una pared o un objeto, todas */
let LZ=null;
function haz(l){
  const m=tab();if(!LZ||LZ.m!==E.p.m||LZ.e!==E.p.e||LZ.c!==m.cols||LZ.f!==m.filas)LZ={m:E.p.m,e:E.p.e,c:m.cols,f:m.filas,p:E.p,H:new WeakMap()};
  let h=LZ.H.get(l);if(!h){const r=Plano.radios(l);h=Plano.poligono(LZ.p,m.cols,m.filas,{x:l.x,y:l.y,r:r.b+r.p,luz:true,...(r.a<360?{dir:l.g||0,ang:r.a}:{})});LZ.H.set(l,h);}
  return h;
}
const trazoDe=P=>P.length?'M'+P.map(q=>q.join(' ')).join('L')+'Z':'';
const icoLuz=(l,i,u)=>{const r=Plano.radios(l),osc=Plano.fuente(l.k).osc;
  return (i===E.sel?`<path class="gs-haz" d="${trazoDe(haz(l))}"/><circle class="gs-r1" cx="${l.x}" cy="${l.y}" r="${F3(r.b)}"/>${r.p?`<circle class="gs-r2" cx="${l.x}" cy="${l.y}" r="${F3(r.b+r.p)}"/>`:''}${enCono(l)?asa(l.x,l.y,l.g||0,u):''}`:'')+`<circle class="gs-l${Plano.fuegoDe(E.p,l)>=0?' ll':''}${l.off?' off':''}${osc?' osc':''}" cx="${l.x}" cy="${l.y}" r="${F3(Math.max(.2,7*u))}"${l.c&&!l.off&&!osc?` style="fill:${l.c}"`:''}/>`;};
// la flecha que se arrastra para girar una luz en cono o el ojo
const ASA=46,puntaAsa=(x,y,g,u)=>[x+Math.sin(g*Math.PI/180)*ASA*u,y-Math.cos(g*Math.PI/180)*ASA*u];
const asa=(x,y,g,u)=>{const [a,b]=puntaAsa(x,y,g,u).map(F3);return `<path class="gs-asal" d="M${x} ${y}L${a} ${b}"/><circle class="gs-asa" cx="${a}" cy="${b}" r="${F3(8*u)}"/>`;};
/* lo oscuro son dos velos, el de lo que no llega ni a penumbra y el de lo que no llega a luz, y cada luz abre un agujero en los dos */
const VELOS=[[1,.53],[2,.4]].map(([n,a])=>({n,a,cv:document.createElement('canvas')}));
function luz(){
  const cv=q('.gs-luz'),m=tab(),c=E.c.casilla,L=Plano.luces(E.p),o=E.ojo;cv.hidden=!o&&!(verLuz&&(E.p.amb!==2||L.length>0||E.p.z.some(z=>z.luz!=='')));if(cv.hidden||o)for(const b of qa('.gs-brillo'))b.remove();if(cv.hidden)return;
  const S=Math.max(4,Math.min(24,Math.floor(1600/Math.max(m.cols,m.filas)))),W=m.cols*S,H=m.filas*S,x=cv.getContext('2d');
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}else x.clearRect(0,0,W,H);
  cv.style.cssText=`left:${E.c.offx}px;top:${E.c.offy}px;width:${m.cols*c}px;height:${m.filas*c}px`;
  if(o){const n=Plano.niveles(E.p,m.cols,m.filas,o.luz?[{x:o.x+.5,y:o.y+.5,k:o.luz,g:o.dir}]:[]),v=Plano.vista(E.p,m.cols,m.filas,{x:o.x,y:o.y,osc:o.osc,dir:o.dir},n);   // aquí, por casillas: es lo que se verá en la partida
    for(let i=0;i<n.length;i++){if(v[i]&&n[i]===2)continue;x.fillStyle=!v[i]?'rgb(5 7 14/.86)':n[i]===1?'rgb(6 8 20/.25)':'rgb(40 52 88/.5)';x.fillRect(i%m.cols*S,Math.floor(i/m.cols)*S,S,S);}
    return;}
  const viva=L.filter(l=>!l.off),osc=l=>Plano.fuente(l.k).osc,D=new Map(viva.map(l=>[l,new Path2D(trazoDe(haz(l).map(([a,b])=>[F3(a*S),F3(b*S)])))]));
  const grad=(x,l,r,P)=>{const d=x.createRadialGradient(l.x*S,l.y*S,0,l.x*S,l.y*S,r*S);for(const [t,k] of P)d.addColorStop(Math.max(0,Math.min(1,t)),k);return d;};
  for(const {n,a,cv:k} of VELOS){k.width=W;k.height=H;const y=k.getContext('2d');y.fillStyle=`rgb(6 8 20/${a})`;if(E.p.amb<n)y.fillRect(0,0,W,H);
    for(const z of E.p.z)if(z.luz!==''){y.clearRect(z.x*S,z.y*S,z.w*S,z.h*S);if(z.luz<n)y.fillRect(z.x*S,z.y*S,z.w*S,z.h*S);}
    y.globalCompositeOperation='destination-out';
    for(const l of viva){if(osc(l))continue;const {b,p}=Plano.radios(l),r=n===1?b+p:b&&b+Math.min(p*.35,2);if(!r)continue;y.fillStyle=grad(y,l,r,n===1?[[0,'#000'],[(b+p*.5)/r,'#000'],[1,'rgb(0 0 0/.3)']]:[[0,'#000'],[b*.7/r,'#000'],[1,'rgb(0 0 0/0)']]);y.fill(D.get(l));}
    x.drawImage(k,0,0);}
  for(const l of viva){const r=Plano.radios(l),t=l.c||'#ffbe5c';if(osc(l)){x.fillStyle='rgb(30 0 50/.85)';x.fill(D.get(l));}else if(r.b+r.p){x.fillStyle=grad(x,l,r.b+r.p,[[0,t+(l.c?'70':'38')],[r.b/(r.b+r.p),t+(l.c?'48':'1c')],[1,t+'00']]);x.fill(D.get(l));}}
  parpadea(cv,E.p.quieto?[]:viva.filter(Plano.flamea));
}
/* el parpadeo de los fuegos: un resplandor más, encima de su luz, que sube y baja. Tres lienzos, y cada luz en uno, para que no latan todas a la vez */
function parpadea(cv,L){
  const h=q('.gs-hoja'),W=Math.ceil(cv.width/2),H=Math.ceil(cv.height/2),m=tab(),k=W/m.cols;
  for(let i=0;i<3;i++){let b=h.querySelector(`.gs-brillo[data-i="${i}"]`);const M=L.filter(l=>Math.floor(MapaVivo.az(l.x,l.y)*3)===i);
    if(!M.length){if(b)b.remove();continue;}
    if(!b){b=document.createElement('canvas');b.className='gs-brillo';b.dataset.i=i;cv.after(b);MapaVivo.late(b,t=>{b.style.opacity=PREFS.efectos===false?.5:Math.max(0,(MapaVivo.brillo(i*.31+.1,t)-.72)/.28).toFixed(2);});}
    b.width=W;b.height=H;b.hidden=cv.hidden;b.style.cssText=cv.style.cssText+`;opacity:${b.style.opacity||.5}`;const x=b.getContext('2d');x.setTransform(k,0,0,H/m.filas,0,0);
    for(const l of M){const r=Plano.radios(l),R=r.b+r.p;if(!R)continue;const g=x.createRadialGradient(l.x,l.y,0,l.x,l.y,R),c=l.c||'#ff9e42';g.addColorStop(0,c+'66');g.addColorStop(1,c+'00');x.fillStyle=g;x.fill(new Path2D(trazoDe(haz(l))));}}
}
// el recuadro del objeto elegido
// y hasta dónde se oye, si suena
const marco=()=>{const o=E.ob>=0&&Plano.cosas(E.p)[E.ob];if(!o)return '';const [w,h]=Plano.mide(o);return `<rect class="gs-sel" x="${o.x-w/2}" y="${o.y-h/2}" width="${w}" height="${h}"/>${o.so?`<circle class="gs-oye" cx="${o.x}" cy="${o.y}" r="${o.so.r+1}"/>`:''}`;};
// cómo sale cada objeto: 'no', si su capa está apartada; atenuado, si ahora solo se toca otra cosa
const como=e=>{const c=Plano.capaO(e);return vis().no.has(c)?'no':fuera(c,e.k)?'gs-flojo':'';};
/* el lienzo de lo que se mueve: los objetos y los efectos de las capas a la vista. Devuelve si hace falta */
let lienzoV=null;
function anima(){
  const cv=q('.gs-vivo'),p=vis().no.has('Efectos')?{...E.p,fx:null}:E.p,v=Plano.vivo(p,{todos:true,como}),c=E.c.casilla;
  if(!lienzoV||lienzoV.cv!==cv){if(lienzoV)lienzoV.l.fin();lienzoV={cv,l:MapaVivo.crea(cv,{quieto:()=>PREFS.efectos===false})};}
  cv.hidden=!v;if(v)lienzoV.l.pon(v,{w:E.w/c,h:E.h/c,x:E.c.offx/c,y:E.c.offy/c});else{lienzoV.l.fin();lienzoV=null;}
  return !!v;
}
/* los vídeos: el fondo, sobre la imagen del mapa; los objetos y los efectos, sobre el lienzo de lo que se mueve */
let medV=null;
function videos(){
  const h=q('.gs-hoja'),c=E.c.casilla,m=Plano.medios(verMed?E.p:{...E.p,vid:null,enc:null},{W:E.w/c,H:E.h/c,X:E.c.offx/c,Y:E.c.offy/c,todos:true,como});
  q('[data-gv="med"]').closest('label').hidden=!E.p.vid&&!Plano.encima(E.p).length;
  if(medV&&(medV.h!==h||!m)){medV.e.quita();medV=null;}if(!m)return;
  if(!medV){medV={h,e:MapaVideo.estratos({quieto:()=>PREFS.efectos===false||!E||!!E.p.quieto})};const {fondo,medio,sobre}=medV.e.el;h.querySelector('img').after(fondo);h.querySelector('.gs-vivo').after(medio,sobre);}
  medV.e.pon(m);
}
/* su apartado: el fondo animado y los efectos de todo el mapa, de abajo arriba */
function movs(){
  const u=q('.gs-mov'),{vid}=E.p,L=Plano.encima(E.p),nom=x=>esc(medioNombre(x.u)||'Vídeo');
  const fila=(a,n,d,i)=>`<li><button type="button" class="gs-nom" data-gs="${a}" data-i="${i}" title="Cambiar"><span class="noi18n">${n}</span>${d?` <small>${d}</small>`:''}</button><button type="button" class="gm-b" data-gs="quita${a}" data-i="${i}" aria-label="Quitar: ${n}" title="Quitar">${ic('trash')}</button></li>`;
  const h=`<h4>Fondo animado</h4>${vid?`<ul class="gs-enc">${fila('fondo',nom(vid),'',0)}</ul>`:`<p class="gm-nota">Un vídeo o un GIF del mismo mapa, encima de su imagen.</p><button type="button" class="gm-b" data-gs="fondo">Poner un fondo animado…</button>`}
    <h4>Efectos sobre todo el mapa</h4>${L.length?`<ul class="gs-enc">${L.map((x,i)=>fila('enc',esc(x.n),[x.b?'bajo las fichas':'',x.o?x.o+' %':''].filter(Boolean).join(' · '),i)).join('')}</ul>`:'<p class="gm-nota">Lluvia, niebla, ceniza… con un GIF o un vídeo con transparencia.</p>'}
    <button type="button" class="gm-b" data-gs="enc"${L.length>=Plano.MAX.enc?` disabled title="Como mucho, ${Plano.MAX.enc}"`:''}>Añadir un efecto…</button>`;
  if(u._h!==h){const f=u.contains(document.activeElement);u._h=h;u.innerHTML=h;if(f)u.querySelector('button').focus({preventScroll:true});}
}
// los dos abren la ventana de medios-mapa.js; mientras tanto el mapa puede haber cambiado
async function pideFondo(){
  const id=E.id,x=E.p.vid,r=await pideMedio(x?'Cambiar el fondo animado':'Poner un fondo animado',x);if(!r||!E||E.id!==id)return;
  verMed=true;q('[data-gv="med"]').checked=true;cambio(Plano.norm({...E.p,vid:{u:r.u,v:r.v}}));
  if(Math.abs(r.w/r.h/(E.w/E.h)-1)>.03)toast('Ese vídeo no tiene la misma forma que el mapa: se estira para taparlo entero, y las paredes y la cuadrícula pueden no cuadrar',9000);
}
async function pideEfecto(b){
  const id=E.id,i=b.dataset.i===undefined?-1:+b.dataset.i,x=Plano.encima(E.p)[i],r=await pideMedio(x?'Cambiar el efecto':'Añadir un efecto a todo el mapa',x,{ef:true});if(!r||!E||E.id!==id)return;
  const L=[...Plano.encima(E.p)],n={u:r.u,v:r.v,n:r.n,o:r.o,m:r.m,b:r.b};if(x)L[i]=n;else L.push(n);
  verMed=true;q('[data-gv="med"]').checked=true;cambio(Plano.norm({...E.p,enc:L}));
}
function pinta(){
  if(!E||!q('.gs-hoja'))return;
  const m=tab(),c=E.c.casilla,s=q('.gs-plano'),mov=g&&g.mvt;
  q('.gs-cuad').innerHTML=verCuad?mpSvgCuad(m,E.w,E.h):'';
  s.setAttribute('viewBox',`${-E.c.offx/c} ${-E.c.offy/c} ${E.w/c} ${E.h/c}`);
  const no=vis().no,fl=(c,k)=>fuera(c,k)?' gs-flojo':'',T=(mov?mov.quietas:E.p.m).filter(t=>!no.has(Plano.capaT(t))),lejos=t=>fuera(Plano.capaT(t),Plano.tipoT(t));   // las paredes de un vértice que se arrastra van aparte (encima)
  s.innerHTML=(no.has('Habitaciones')?[]:E.p.z).map((z,i)=>`<g class="gs-z${z.luz===''?'':' l'+z.luz}${fl('Habitaciones','z')}"><rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}"/><text x="${z.x+z.w/2}" y="${z.y+z.h/2}" font-size="${Math.min(.8,z.w/Math.max(4,z.n.length)*1.5)}">${esc(z.n||String(i+1))}</text></g>`).join('')
    +Plano.svgCosas(E.p,{todos:true,vivo:anima(),medios:true,como})+`<g class="gs-flojo">${Plano.svg(T.filter(lejos))}</g>`+Plano.svg(T.filter(t=>!lejos(t)))
    +'<g class="gs-g-luz"></g>'+(g&&g.foto?'':Plano.leyendaEn(E.p,-E.c.offx/c,-E.c.offy/c,E.w/c,E.h/c))+'<g class="gs-g-sel"></g><g class="gs-g-pre"></g>';
  vivo();
  const pu=E.p.m.filter(t=>Plano.PUERTAS.includes(t[0])).length,ve=E.p.m.filter(t=>t[0]==='v').length,L=E.p.l.length;
  const t=`${m.cols} × ${m.filas} casillas · ${met(m.cols)} × ${met(m.filas)} · ${pu} ${pu===1?'puerta':'puertas'}, ${ve} ${ve===1?'ventana':'ventanas'}, ${L} ${L===1?'luz':'luces'}`,M=q('.gs-med');if(M.textContent!==t)M.textContent=t;
  q('[data-gs="des"]').disabled=!E.atras.length;q('[data-gs="reh"]').disabled=!E.adelante.length;
  q('[data-gl]').value=Plano.esquina(E.p);for(const c of qa('[data-gley]'))c.checked=Plano.veLeyenda(E.p,c.dataset.gley);
  for(const r of qa('[name="gs-amb"]'))r.checked=+r.value===E.p.amb;q('[data-gp="dib"]').checked=!!E.p.dib;q('[data-gp="anima"]').checked=!E.p.quieto;for(const r of qa('[name="gs-est"]'))r.checked=r.value===Plano.estilo(E.p);
  for(const [k,def,L] of [['cono',Plano.CONO,[[90,'90°, solo al frente'],[120,'120°'],[180,'180°, medio círculo'],[270,'270°, todo menos la espalda'],[360,'Alrededor']]],['vent',Plano.VENT,[1,2,3,4,6,8,12].map(n=>[n,`A ${met(n)} o menos`]).concat([[0,'Desde cualquier sitio']])]]){
    const i=q(`[data-gvi="${k}"]`),v=E.p[k]??def;i.innerHTML=(L.some(x=>x[0]===v)?L:[...L,[v,k==='cono'?v+'°':`A ${met(v)} o menos`]]).map(([x,n])=>`<option value="${x}">${n}</option>`).join('');i.value=v;}
  q('.gs-ambn').textContent=E.p.amb===2?'Se ve todo lo que no tapen las paredes. Cada habitación puede tener la suya.':E.p.amb===1?'Penumbra en todo el mapa, salvo donde haya luz.':'Quien no tenga visión en la oscuridad solo ve donde llegue una luz: la suya, la de otro o la del sitio.';
  for(const [k,v] of [['cols',m.cols],['offx',E.c.offx],['offy',E.c.offy]]){const i=q(`[data-gc="${k}"]`);if(document.activeElement!==i)i.value=v;}
  q('[data-gc="propia"]').checked=E.c.propia;
  const nc=m.cols+' × '+m.filas,cono=E.p.cono??Plano.CONO,nl=E.p.l.length+E.p.z.length+E.p.m.length+Plano.cosas(E.p).length+Plano.efectos(E.p).length;
  for(const [k,v] of [['mapa',nl||'Vacío'],['salas',E.p.z.length||'Ninguna'],['luz',Plano.LUCES[E.p.amb]+' · '+(cono===360?'Alrededor':cono+'°')],['dib',Plano.ESTILOS.find(x=>x.id===Plano.estilo(E.p)).n],['cuad',nc]])q(`[data-gsev="${k}"]`).textContent=v;
  const en=Plano.encima(E.p).length;q('[data-gsev="mov"]').textContent=E.p.quieto?'Parado':[E.p.vid?'Fondo':'',en?`${en} ${en===1?'efecto':'efectos'}`:''].filter(Boolean).join(' · ');
  videos();movs();salas();capas();
}
// lo que va encima del plano (las luces, lo elegido y lo que se va a poner), sin volver a dibujar el resto
function encima(){
  const s=q('.gs-plano');if(!E||!s||!s.querySelector('.gs-g-pre'))return;const u=porPx(),v=vis();
  s.querySelector('.gs-g-luz').innerHTML=v.no.has('Luces')?'':E.p.l.map((l,i)=>`<g class="${fuera('Luces',l.k)?'gs-flojo':''}">${icoLuz(l,i,u)}</g>`).join('');
  s.querySelector('.gs-g-sel').innerHTML=marco()+marcaPared(u)+marcaOjo(u);s.querySelector('.gs-g-pre').innerHTML=previa();panel();
}
const vivo=()=>{luz();encima();};
/* ---- los vértices y los trazos de las paredes */
const VT=new WeakMap(),verts=(p=E.p)=>{let L=VT.get(p.m);if(!L)VT.set(p.m,L=Plano.vertices(p));return L;};
const junto=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.016,cabos=s=>[[s[1],s[2]],[s[3],s[4]]];
// el vértice que hay en ese punto, o null
function verticeEn(p,r=p.d*.75){if(!puede('Paredes','m')&&!puede('Paredes','m1')&&!puede('Paredes','m2'))return null;let b=null;for(const v of verts()){const d=Math.hypot(v.x-p.x,v.y-p.y);if(d<=r){r=d;b=v;}}return b;}
/* el trazo de una pared: las que se encadenan con ella por sus extremos mientras no haya bifurcación. Sus índices */
function cadena(i){
  const K=(x,y)=>Math.round(x*50)+','+Math.round(y*50),M=new Map();E.p.m.forEach((s,k)=>{if(s[0]==='m')for(const [x,y] of cabos(s)){const c=K(x,y);if(M.has(c))M.get(c).push(k);else M.set(c,[k]);}});
  const S=new Set([i]),C=[i];while(C.length)for(const [x,y] of cabos(E.p.m[C.pop()])){const L=M.get(K(x,y));if(L.length===2)for(const k of L)if(!S.has(k)){S.add(k);C.push(k);}}
  return S;
}
// la pared elegida, con los vértices de su trazo, y el que está bajo el puntero o se está moviendo
function marcaPared(u){
  let h='';const pt=(x,y,c='')=>`<circle class="gs-vt${c}" cx="${x}" cy="${y}" r="${F3((c?7:5)*u)}"/>`;
  if(g&&g.mvt){const n=Plano.mueveVertice({m:g.mvt.suyas},...g.mvt.de,...g.mvt.a);h+=Plano.svg(n.m)+pt(...g.mvt.a.map(F3),' on');return h;}
  const s=E.p.m[E.t];
  if(s){const S=[...cadena(E.t)].slice(0,400).map(i=>E.p.m[i]),V=[];for(const q of S)for(const c of cabos(q))if(!V.some(v=>junto(v,c)))V.push(c);
    h+=`<path class="gs-elt" d="M${s[1]} ${s[2]}L${s[3]} ${s[4]}"/>`+V.map(v=>pt(...v)).join('');}
  const v=E.v||E.hv;return h+(v&&E.herr==='mano'?pt(v.x,v.y,' on'):'');
}
/* ---- el ojo de «Probar la visión» */
function marcaOjo(u){
  const o=E.ojo;if(!o)return '';const m=tab(),x=o.x+.5,y=o.y+.5,r=F3(Math.max(.3,11*u));
  return `<path class="gs-cono" d="${trazoDe(Plano.poligono(E.p,m.cols,m.filas,{x,y,dir:o.dir}))}"/>${asa(x,y,o.dir,u)}<g class="gs-ojo" transform="translate(${x} ${y}) scale(${r})"><circle r="1"/><path d="M-.7 0Q0-.8.7 0Q0 .8-.7 0Z"/><circle class="p" r=".22"/></g>`;
}
function ponOjo(x,y){const m=tab();E.ojo={dir:90,osc:0,luz:'',...E.ojo,x:Math.max(0,Math.min(m.cols-1,Math.floor(x))),y:Math.max(0,Math.min(m.filas-1,Math.floor(y)))};}
/* ---- los controles de la luz elegida o del ojo, sobre una esquina del mapa. Mientras son los mismos solo cambian sus valores: el foco no se pierde */
function panel(){
  const n=q('.gs-panel'),l=E.p.l[E.sel],o=l?null:E.ojo;n.hidden=!l&&!o;if(n.hidden){n._k='';return;}
  const co=l&&enCono(l),ob=l?Plano.cosas(E.p)[Plano.fuegoDe(E.p,l)]:null,k=l?'l'+E.sel+(co?'c':'')+(ob?ob.k:''):'ojo',op=(L,v)=>L.map(([x,t])=>`<option value="${x}">${t}</option>`).join('')+(L.some(x=>String(x[0])===String(v))?'':`<option value="${v}">${v}°</option>`),R=l&&Plano.radios(l),F=Plano.FUENTES,ab=[[360,'Alrededor'],...[30,45,60,90,120,180].map(a=>[a,`Cono de ${a}°`])];
  const num=(c,t,un,mx,st)=>`<label>${t}<span><input type="number" data-gx="${c}" min="0" max="${mx}" step="${st}">${un}</span></label>`;
  if(n._k!==k||n._a!==(l&&R.a)){const f=n.contains(document.activeElement)&&document.activeElement.dataset.gx;n._k=k;n._a=l&&R.a;
    n.setAttribute('aria-label',l?'La luz elegida':'Probar la visión');
    n.innerHTML=l?`<h4>La luz elegida</h4><label class="gm-chk"><input type="checkbox" data-gx="on">Encendida</label><label>Qué es<select data-gx="k">${op(F.map(f=>[f.id,f.n]),l.k)}</select></label>${num('b','Luz','m',60,1.5)}${num('p','Penumbra','m más',60,1.5)}<label>Alumbra<select data-gx="a">${op(ab,R.a)}</select></label>${co?num('g','Hacia','°',359,5):''}
        <label>Color<span><input type="color" data-gx="c"><button type="button" class="gm-b" data-gs="sincolor">El suyo</button></span></label>${ob?`<button type="button" class="gm-b" data-gs="suobjeto" title="Lo que se puede hacer con el objeto que da esta luz">Su objeto: <span class="noi18n">${esc(Plano.elemento(ob.k).n)}</span></button>`:''}<button type="button" class="gm-b" data-gs="quitaluz">${ic('trash')}Quitar</button>`
      :`<h4>Probar la visión</h4><label>Visión en la oscuridad<select data-gx="osc">${op([[0,'No tiene'],...[6,12,18,24].map(c=>[c,met(c)])],o.osc)}</select></label><label>Lleva<select data-gx="luz">${op([['','Ninguna luz'],...F.filter(f=>!f.osc&&f.id!=='propia').map(f=>[f.id,f.n])],o.luz)}</select></label>${num('g','Mira hacia','°',359,5)}<p class="gm-nota">0° es arriba y 90°, a la derecha.</p><button type="button" class="gm-b" data-gs="quitaojo">Terminar la prueba</button>`;
    if(f){const x=n.querySelector(`[data-gx="${f}"]`);if(x)x.focus({preventScroll:true});}}
  const V=l?{on:!l.off,k:l.k,b:F3(R.b*1.5),p:F3(R.p*1.5),a:R.a,g:l.g||0,c:l.c||'#ffbe5c'}:{osc:o.osc,luz:o.luz,g:o.dir};
  for(const i of n.querySelectorAll('[data-gx]')){const v=V[i.dataset.gx];if(i.type==='checkbox')i.checked=v;else if(i.value!==String(v))i.value=v;}
  if(!g&&E.cam){const b=q('.gs-lienzo').getBoundingClientRect();n.classList.toggle('izq',enPantalla(l?l.x:o.x+.5,0).clientX>b.left+b.width/2);}   // en la mitad del mapa donde no está lo elegido
  const sc=n.querySelector('[data-gs="sincolor"]');if(sc)sc.disabled=!l.c;
}
function delPanel(t){
  const k=t.dataset.gx,n=t.type==='number'?Number(t.value):0;if(t.type==='number'&&(t.value.trim()===''||!Number.isFinite(n)))return encima();
  if(E.p.l[E.sel])return cambio(Plano.cambiaLuz(E.p,E.sel,k==='on'?{off:!t.checked}:k==='b'||k==='p'?{[k]:n/1.5}:k==='g'?{g:n}:k==='a'?{a:+t.value}:{[k]:t.value}));
  if(E.ojo){Object.assign(E.ojo,k==='g'?{dir:((Math.round(n)%360)+360)%360}:k==='osc'?{osc:+t.value}:{luz:t.value});vivo();}
}
/* las capas del mapa, que son también su leyenda: qué hay, cuánto y si los jugadores lo ven */
function capas(){
  const u=q('.gs-capas'),v=vis(),L=Plano.capas(E.p),f=v.f;
  const quitar=(c,t)=>{const no=v.no.has(c)||v.bl.has(c),tx=no?'Para quitar, la capa tiene que estar a la vista y sin bloquear':t.L.length>1?`Quitar: ${t.n} (${t.L.length})…`:`Quitar: ${t.n}`;return `<button type="button" class="gm-b" data-gs="quitatipo" data-c="${esc(c)}" data-k="${t.k}"${t.L.length>1?' aria-haspopup="dialog"':''}${no?' disabled':''} aria-label="${esc(tx)}" title="${esc(tx)}">${ic('trash')}</button>`;};
  if(f&&!L.some(c=>c.id===f[0]&&(!f[1]||c.tipos.some(t=>t.k===f[1])))){v.f=null;return pinta();}   // ya no queda ninguno: se vuelve a tocar todo
  const b=(a,c,x,on,tx,d)=>`<button type="button" class="gm-b" data-gs="${a}" data-c="${esc(c)}" aria-pressed="${on}" aria-label="${tx}" title="${tx}">${d}</button>`;
  const jug=(c,x,n,k,nom)=>{const e=!x.oc?'Lo ven':x.oc===n?'No lo ven':'En parte',tx=x.oc===n?'Mostrar a los jugadores':'Ocultar a los jugadores';return `<button type="button" class="gm-b gs-jug${x.oc?x.oc===n?' no':' parte':''}" data-gs="jug" data-c="${esc(c)}" data-k="${k}" aria-label="${esc(nom)}: los jugadores ${e.toLowerCase()}. ${tx}" title="${tx}">${e}</button>`;};
  const h=L.map(c=>{const ab=v.pl.has(c.id),no=v.no.has(c.id),bl=v.bl.has(c.id);
    return `<li${no?' class="no"':''}><div class="gs-capa"><button type="button" class="gs-nom" data-gs="pliega" data-c="${esc(c.id)}" aria-expanded="${ab}">${ic('next')}<b>${c.id}</b> <small>${c.n}</small></button>${c.ob?jug(c.id,c,c.n,'',c.id):''}${b('capave',c.id,0,no,`${no?'Volver a ver':'Dejar de ver'} aquí la capa ${c.id}. No cambia lo que ven los jugadores`,no?mpIcono.oculto:mpIcono.ojo)}${c.id==='Habitaciones'?'':b('capabl',c.id,0,bl,`${bl?'Desbloquear':'Bloquear, para no tocarla sin querer,'} la capa ${c.id}`,bl?mpIcono.cerrado:mpIcono.abierto)}</div>`
      +(ab?`<ul>${c.tipos.map(t=>`<li><button type="button" class="gs-nom" data-gs="halla" data-c="${esc(c.id)}" data-k="${t.k}" title="Ir a él en el mapa${t.L.length>1?'; otra vez, al siguiente':''}">${muestra(t.k)}<span>${t.n}</span> <small>${t.L.length}</small></button>${c.ob?jug(c.id,t,t.L.length,t.k,t.n):''}${quitar(c.id,t)}</li>`).join('')}</ul>`:'')+'</li>';}).join('')
    ||'<li class="gm-nota">Aún no hay nada. Cada clase de elemento que pongas saldrá aquí, en su capa.</li>';
  if(u._h!==h){const a=document.activeElement,k=u.contains(a)&&[a.dataset.gs,a.dataset.c,a.dataset.k];u._h=h;u.innerHTML=h;if(k){const x=[...u.querySelectorAll('button')].find(z=>z.dataset.gs===k[0]&&z.dataset.c===k[1]&&z.dataset.k===k[2]);if(x)x.focus({preventScroll:true});}}
  const op=(c,k,n)=>`<option value="${esc(c+'|'+k)}">${n}</option>`,s=q('[data-gf]'),o='<option value="">Todo</option>'+L.map(c=>c.tipos.length>1?`<optgroup label="${esc(c.id)}">${op(c.id,'',`${c.id}: todo (${c.n})`)}${c.tipos.map(t=>op(c.id,t.k,`${t.n} (${t.L.length})`)).join('')}</optgroup>`:op(c.id,'',`${c.ob?c.tipos[0].n:c.id} (${c.n})`)).join('');
  if(s._h!==o){s._h=o;s.innerHTML=o;}s.value=f?f.join('|'):'';if(s.selectedIndex<0)s.value=f[0]+'|';
  const w=q('.gs-solo'),t=f&&L.find(c=>c.id===f[0]);w.hidden=!f;if(f)w.textContent=`Solo: ${f[1]?t.tipos.find(x=>x.k===f[1]).n:f[0]} ✕`;
}
// va a uno de ese tipo; pulsando otra vez, al siguiente
let hallado={};
function halla(c,k){
  const x=Plano.capas(E.p).find(a=>a.id===c),t=x&&x.tipos.find(a=>a.k===k);if(!t||!E.cam)return;
  const n=hallado.c===c&&hallado.k===k?(hallado.n+1)%t.L.length:0,i=t.L[n];hallado={c,k,n,p:E.p};
  const p=x.ob?Plano.cosas(E.p)[i]:c==='Luces'?E.p.l[i]:c==='Efectos'?{x:Plano.celdas(Plano.efectos(E.p)[i])[0][0]+.5,y:Plano.celdas(Plano.efectos(E.p)[i])[0][1]+.5}:c==='Habitaciones'?{x:E.p.z[i].x+E.p.z[i].w/2,y:E.p.z[i].y+E.p.z[i].h/2}:{x:(E.p.m[i][1]+E.p.m[i][3])/2,y:(E.p.m[i][2]+E.p.m[i][4])/2};
  vis().no.delete(c);if(E.herr!=='mano')herr('mano');
  E.cam.x=p.x*E.c.casilla+E.c.offx;E.cam.y=p.y*E.c.casilla+E.c.offy;E.cam.k=Math.max(E.cam.k,40/E.c.casilla);camara();elige(x.ob?{ob:i}:c==='Luces'?{luz:i}:c==='Habitaciones'||c==='Efectos'?null:{t:i});
}
/* quita desde la lista: si hay uno, ese; si hay varios, pregunta si solo el elegido (el que se pulsó en el mapa o al que se fue desde aquí; si no hay, el último que se puso) o todos */
function quitaDe(b){
  const {c,k}=b.dataset,x=Plano.capas(E.p).find(a=>a.id===c),t=x&&x.tipos.find(a=>a.k===k);if(!t)return;
  const va=i=>{const n=i<0?t.L.length:1;E.sel=E.ob=-1;cambio(Plano.quitaTipo(E.p,c,k,i,(ca)=>!vis().no.has(ca)&&!vis().bl.has(ca)));toast(`Quitado: ${t.n}${n>1?` (${n})`:''}. Se puede deshacer`);q('.gs-lienzo').focus({preventScroll:true});};
  if(t.L.length===1)return va(t.L[0]);
  const el=x.ob?E.ob:c==='Luces'?E.sel:c==='Paredes'?E.t:hallado.c===c&&hallado.k===k&&hallado.p===E.p?t.L[hallado.n]:-1,suyo=t.L.includes(el),i=suyo?el:t.L[t.L.length-1],o=x.ob&&Plano.cosas(E.p)[i],nom=o&&o.n?` («${o.n}»)`:'';
  mtMenuAbre(b,`${t.n} (${t.L.length})`,[{t:(suyo?'Quitar solo el elegido':'Quitar el último que se puso')+nom,fn:()=>va(i)},{t:`Quitar los ${t.L.length}`,peligro:true,fn:()=>va(-1)}]);
}
const pasa=(S,c)=>{if(!S.delete(c))S.add(c);E.sel=E.ob=E.t=-1;E.v=null;pinta();};
function jugadores(c,k){const x=Plano.capas(E.p).find(a=>a.id===c),t=k?x.tipos.find(a=>a.k===k):x;cambio(Plano.ocultaCosas(E.p,e=>k?e.k===k:Plano.capaO(e)===c,t.oc!==(k?t.L.length:x.n)));}
function salas(){
  const u=q('.gs-salas'),a=document.activeElement,k=u.contains(a)&&a.dataset.gz;
  const h=E.p.z.map((z,i)=>`<li><input type="text" class="noi18n" data-gz="n.${i}" maxlength="40" value="${esc(z.n)}" placeholder="Habitación ${i+1}" aria-label="Nombre de la habitación ${i+1}"><select data-gz="luz.${i}" aria-label="Luz de la habitación ${i+1}"><option value="">Como el mapa</option>${Plano.LUCES.map((n,v)=>`<option value="${v}"${z.luz===v?' selected':''}>${n}</option>`).join('')}</select><button type="button" class="gm-b" data-gs="quitasala" data-i="${i}" aria-label="Quitar la habitación ${i+1}" title="La quita de la lista; sus paredes se quedan">${ic('trash')}</button></li>`).join('')
    ||'<li class="gm-nota">Ninguna: dibújalas con «Habitación».</li>';
  if(u._h===h)return;u._h=h;u.innerHTML=h;if(k){const x=u.querySelector(`[data-gz="${k}"]`);if(x)x.focus({preventScroll:true});}
}
const sel=(k,v,L,et)=>`<label>${et}<select data-go="${k}">${L.map(([x,n])=>`<option value="${x}"${String(x)===String(v)?' selected':''}>${n}</option>`).join('')}</select></label>`;
/* el catálogo de objetos: los dibujos por grupos, con el estilo del mapa, y un buscador. Un popover: Esc o pulsar fuera lo cierran */
const muestra=k=>k==='texto'?'<span class="gs-aa" aria-hidden="true">Aa</span>':ObjetosMapa.esVideo(Plano.elemento(k))&&ObjetosMapa.direccion(Plano.elemento(k).u)?`<video class="gs-mini" muted playsinline preload="metadata" aria-hidden="true" src="${esc(ObjetosMapa.direccion(Plano.elemento(k).u))}#t=0.1"></video>`:`<svg class="gs-mini" viewBox="-.56 -.56 1.12 1.12" aria-hidden="true">${Plano.icono(k,Plano.estilo(E.p),true)}</svg>`;
function catalogo(b){
  const c=q('.gs-cat'),r=b.getBoundingClientRect(),MIOS=objetosPropios();
  c.innerHTML=`<label class="gm-campo">Buscar un objeto<input type="search" class="gs-busca" data-gs-catb autocomplete="off"></label><button type="button" class="gm-b gs-prop" data-gs="ponprop">Añadir imagen o vídeo…</button>`+ObjetosMapa.GRUPOS.map(g=>`<section><h4>${g}</h4><div>${MIOS.filter(x=>x.g===g).map(x=>`<div class="gs-mio"><button type="button" class="gs-ob" data-gs="ponob" data-k="${x.id}" data-t="${esc(sinAcentos(x.n))}" aria-pressed="${E.herr!=='efecto'&&x.id===O.cosa.k}">${muestra(x.id)}<span class="noi18n">${esc(x.n)}</span></button><button type="button" class="gs-mio-c" data-gs="ponprop" data-k="${x.id}" aria-label="Cambiar o quitar: ${esc(x.n)}" title="Cambiar o quitar">⋯</button></div>`).join('')+Plano.ELEMENTOS.filter(x=>x.g===g).map(x=>`<button type="button" class="gs-ob" data-gs="ponob" data-k="${x.id}" data-t="${esc(sinAcentos(x.n))}" aria-pressed="${E.herr!=='efecto'&&x.id===O.cosa.k}"${x.s?' title="Macizo: tapa la vista y el paso"':x.oc?' title="Nace oculto a los jugadores: solo lo ves tú"':''}>${muestra(x.id)}${x.oc?`<i class="gs-oc">${mpIcono.oculto}</i>`:''}<span>${x.n}</span></button>`).join('')}</div></section>`).join('')+`<section><h4>Efectos en casillas</h4><div>${Plano.EFECTOS.map(x=>`<button type="button" class="gs-ob" data-gs="ponfx" data-k="${x.id}" data-t="efecto ${esc(sinAcentos(x.n))}" aria-pressed="${E.herr==='efecto'&&x.id===O.efecto.k}">${muestra(x.id)}<span>${x.n}</span></button>`).join('')}</div></section>`+'<p class="gm-nota" data-gs-catn hidden>Ningún objeto se llama así.</p>';
  c.showPopover();const w=c.offsetWidth;c.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left))+'px';c.style.top=r.bottom+6+'px';c.style.maxHeight=Math.max(240,innerHeight-r.bottom-90)+'px';
  c.querySelector('input').focus();
}
const sinAcentos=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function filtraCat(v){
  const c=q('.gs-cat'),t=sinAcentos(v.trim());let n=0;
  for(const s of c.querySelectorAll('section')){let k=0;for(const b of s.querySelectorAll('.gs-ob')){b.hidden=!b.dataset.t.includes(t);const m=b.closest('.gs-mio');if(m)m.hidden=b.hidden;if(!b.hidden)k++;}s.hidden=!k;n+=k;}
  c.querySelector('[data-gs-catn]').hidden=!!n;
}
// tras cambiar uno del catálogo: si el mapa lo usa, que guarde lo suyo al día (`im`). No es un paso que deshacer: el catálogo no se deshace
function alDia(k){if(Plano.cosas(E.p).some(e=>e.k===k)){E.p=Plano.norm(E.p);tocado();}}
async function ajustaDibujo(k){const o=await objetoPropio(k);if(o&&E)alDia(k);}
// el objeto elegido nace con su tamaño, derecho y, si es una trampa, solo para el máster
// añade una imagen de internet al catálogo, o cambia una; la añadida queda elegida
async function propio(b){const k=b.dataset.k;q('.gs-cat').hidePopover();const o=await objetoPropio(k);if(!E)return;if(o){alDia(o.id);eligeObjeto(o.id);pinta();}else if(k&&q('.gs-que'))catalogo(q('.gs-que'));}
function eligeEfecto(k){O.efecto={k,modo:'pon'};q('.gs-cat').hidePopover();herr('efecto');q('.gs-lienzo').focus({preventScroll:true});}
function eligeObjeto(k){const x=Plano.elemento(k);if(k==='letra'&&(O.cosa.k!=='letra'||!O.cosa.n))O.cosa.n='1';else if(k==='texto'&&O.cosa.k==='letra')O.cosa.n='';
  Object.assign(O.cosa,{k,t:x.t||1,g:0,oc:!!x.oc,lz:x.luz||x.lz||'',b:x.b??Plano.bloqueo({k}),so:x.so||null});q('.gs-cat').hidePopover();herr('cosa');q('.gs-lienzo').focus({preventScroll:true});}
// con qué nacen los que se pongan ahora: su luz (la de un fuego se quita también con «Con su luz»), si cortan el paso o la vista y su sonido
const suLuz=()=>Plano.elemento(O.cosa.k).luz&&!O.cosa.luz?'':O.cosa.lz;
async function naceCon(){
  const o=O.cosa,k=o.k,v=await pideHace(Plano.elemento(k).n+': luz, obstáculo y sonido',{luz:suLuz(),b:o.b,so:o.so});if(!v||!E||o.k!==k)return;
  Object.assign(o,{b:v.b,so:v.so});if(!Plano.elemento(k).luz)o.lz=v.luz;else{o.luz=!!v.luz;if(v.luz)o.lz=v.luz;}herr('cosa');q('.gs-lienzo').focus({preventScroll:true});
}
// lo mismo, en uno que ya está
async function haceDe(i){const f=await pideHaceDe(E.p,i);if(!f||!E)return;const n=f(E.p);cambio(n);elige({ob:i});if(n.l.length>=Plano.MAX.l)toast(`Como mucho ${Plano.MAX.l} luces por mapa: puede que alguno se haya quedado sin la suya`);}
// la letra o el número que toca después: al ir poniéndolos, 1, 2, 3… o A, B, C…
const siguiente=n=>/^\d+$/.test(n)&&+n<999?String(+n+1):/^[a-y]$/i.test(n)?String.fromCharCode(n.charCodeAt(0)+1):n;
const ANCHO=[[1,met(1)],[2,met(2)],[3,met(3)]];
function herr(h){
  if(!E)return;if(h!=='pared')acabaTrazo();E.herr=h;if(h!=='mano'){E.sel=E.ob=E.t=-1;E.v=null;}E.hv=null;
  if(h==='ojo'&&!E.ojo&&E.cam)ponOjo((E.cam.x-E.c.offx)/E.c.casilla,(E.cam.y-E.c.offy)/E.c.casilla);
  for(const b of qa('[data-gs="h"]'))b.setAttribute('aria-pressed',String(b.dataset.h===(h==='efecto'?'cosa':h)));   // los efectos van dentro de «Objeto»
  q('.gs-lienzo').dataset.h=h;const F=Plano.FUENTES,l=O.luz,d=HERR.find(x=>x[0]===h);
  const m=v=>coma(v*1.5);
  q('.gs-op').innerHTML=`<p>${h==='cuad'?'Arrastra de esquina a esquina de un solo cuadro del dibujo: será una casilla. No hace falta afinar, se ajusta a las líneas que haya cerca.':h==='pared'?MODOS.find(x=>x[0]===O.pared.modo)[2]+'.':d[2]+'.'}</p>`
    +(h==='sala'?sel('sala.luz',O.sala.luz,[['','La del mapa'],...Plano.LUCES.map((n,i)=>[i,n])],'Luz')+`<label><input type="checkbox" data-go="sala.paredes"${O.sala.paredes?' checked':''}>Con paredes</label>`
    :h==='pared'?sel('pared.modo',O.pared.modo,MODOS,'Cómo')+sel('pared.e',O.pared.e,Plano.PAREDES.map(x=>[x.e,x.n]),'Clase')+`<p class="gs-frase">${Plano.PAREDES[O.pared.e].d}.</p>`
    :h==='puerta'?sel('puerta.t',O.puerta.t,[['p','Normal'],['s','Secreta']],'Tipo')+sel('puerta.e',O.puerta.e,[[0,'Cerrada'],[1,'Abierta'],[2,'Con llave']],'Está')+sel('puerta.n',O.puerta.n,ANCHO,'Ancho')
    :h==='ventana'?sel('ventana.e',O.ventana.e,[[0,'Cerrada'],[1,'Abierta'],[2,'Con los postigos']],'Está')+sel('ventana.n',O.ventana.n,ANCHO,'Ancho')
    :h==='luz'?sel('luz.k',l.k,F.map(f=>[f.id,f.n+(f.id==='propia'?'…':f.p?` (${m(f.b)} + ${m(f.p)} m)`:` (${m(f.b)} m)`)]),'Qué es')+(l.k==='propia'?`<label>Luz<input type="number" data-go="luz.b" min="0" max="60" step="1.5" value="${l.b*1.5}">m</label><label>Penumbra<input type="number" data-go="luz.p" min="0" max="60" step="1.5" value="${l.p*1.5}">m más</label>`:'')
    :h==='cosa'?`<button type="button" class="gm-b gs-que" data-gs="catalogo" aria-haspopup="dialog" title="Elegir otro objeto">${muestra(O.cosa.k)}<span>${Plano.elemento(O.cosa.k).n}</span></button>`+(O.cosa.k==='texto'?`<label>Texto<input type="text" class="noi18n" data-go="cosa.n" maxlength="40" value="${esc(O.cosa.n||'')}"></label>`:O.cosa.k==='letra'?`<label title="Al ponerlo, pasa solo al siguiente">Letra o número<input type="text" class="noi18n gs-letra" data-go="cosa.n" maxlength="${Plano.LETRAS}" autocomplete="off" value="${esc(O.cosa.n||'')}"></label>`:'')+sel('cosa.t',O.cosa.t,[.5,1,2,3,4].map(n=>[n,met(n)]),'Tamaño')+(Plano.conTexto(O.cosa.k)?'':`<button type="button" class="gm-b" data-gs="gira">Girar</button>`)+(Plano.elemento(O.cosa.k).luz?`<label title="Pone también la luz de su fuego. Van juntas: se mueven, se quitan y se apagan a la vez"><input type="checkbox" data-go="cosa.luz"${O.cosa.luz?' checked':''}>Con su luz</label>`:'')+`<label><input type="checkbox" data-go="cosa.oc"${O.cosa.oc?' checked':''}>Oculto a los jugadores</label>`+(Plano.conTexto(O.cosa.k)?'':`<button type="button" class="gm-b" data-gs="nacecon" aria-haspopup="dialog" title="Si da luz, si corta el paso o la vista y si hace algún sonido">Luz, obstáculo y sonido…</button>`):h==='efecto'?`<button type="button" class="gm-b gs-que" data-gs="catalogo" aria-haspopup="dialog" title="Elegir otro objeto o efecto">${muestra(O.efecto.k)}<span>${Plano.efecto(O.efecto.k).n}</span></button>`+sel('efecto.modo',O.efecto.modo,[['pon','Poner'],['quita','Quitar']],'Qué hago'):'');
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
  if(!g||g.kb)encima();   // las luces y los tiradores se dibujan siempre del mismo tamaño en pantalla
}
const mueve=(dx,dy)=>{const c=E&&E.cam;if(!c)return;c.x-=dx/c.k;c.y-=dy/c.k;camara();};
/* ---------- los gestos ---------- */
const rel=e=>{const v=q('.gs-lienzo'),r=v.getBoundingClientRect();return {x:e.clientX-r.left-v.clientLeft,y:e.clientY-r.top-v.clientTop};};   // desde dentro del marco, como el dibujo
// el punto del mapa bajo el puntero, en casillas (con decimales); d: a cuántas casillas equivalen 12 píxeles de pantalla
function punto(e){const v=q('.gs-lienzo'),p=rel(e),c=E.cam,k=E.c.casilla;return {x:(c.x+(p.x-v.clientWidth/2)/c.k-E.c.offx)/k,y:(c.y+(p.y-v.clientHeight/2)/c.k-E.c.offy)/k,d:Math.min(.6,12/(c.k*k))};}
const vert=(p,libre)=>libre?{x:p.x,y:p.y}:{x:Math.round(p.x),y:Math.round(p.y)};
/* a dónde va un punto de pared puesto a pulso: a un vértice o a una pared que quede cerca, para no dejar rendijas; si no, donde está. `salvo`: el vértice que se está arrastrando, que no cuenta; las paredes, como estaban al empezar el gesto */
function iman(p,salvo){
  const r=p.d*.75,pl=g&&g.foto?g.foto.p:E.p;let b=null,d=r;for(const v of verts(pl)){const q=Math.hypot(v.x-p.x,v.y-p.y);if(q<=d&&!(salvo&&junto([v.x,v.y],salvo))){d=q;b=v;}}if(b)return [b.x,b.y];
  const c=Plano.cerca(pl,p.x,p.y,r*.7,s=>!salvo||!cabos(s).some(q=>junto(q,salvo)));if(c){const s=pl.m[c.i];return [F3(s[1]+(s[3]-s[1])*c.t),F3(s[2]+(s[4]-s[2])*c.t)];}
  return [F3(p.x),F3(p.y)];
}
const esquina=(p,libre)=>{const v=vert(p,libre);if(!libre)return v;const [x,y]=iman(p);return {x,y};};
// un punto más en la pared por puntos; si es el primero otra vez, se cierra
const cierraEn=p=>E.pts.length>2&&Math.hypot(E.pts[0][0]-p.x,E.pts[0][1]-p.y)<=p.d;
const alPunto=(p,caj)=>caj?[Math.round(p.x),Math.round(p.y)]:iman(p);
function otroPunto(p,caj){if(cierraEn(p))return acabaTrazo(true);const n=alPunto(p,caj),u=E.pts[E.pts.length-1];if(!u||Math.hypot(u[0]-n[0],u[1]-n[1])>=.06)E.pts.push(n);encima();}
// pone la pared de esos puntos
function ponTrazo(P,o={}){
  const e=+O.pared.e,n=Plano.trazo(E.p,P,{e,...o});if(n===E.p){toast(E.p.m.length+P.length>Plano.MAX.m?'En este mapa no caben más paredes':'Ese trazo es demasiado corto');return pinta();}
  asoma('Paredes',e?'m'+e:'m');cambio(n);
}
function acabaTrazo(cierra){if(!E||!E.pts.length)return;const P=E.pts;E.pts=[];if(P.length>1)ponTrazo(P,{cierra});else encima();}
const caja=(a,b)=>{const m=tab(),X=v=>Math.max(0,Math.min(m.cols-1,Math.floor(v))),Y=v=>Math.max(0,Math.min(m.filas-1,Math.floor(v))),x=Math.min(X(a.x),X(b.x)),y=Math.min(Y(a.y),Y(b.y));return {x,y,w:Math.abs(X(a.x)-X(b.x))+1,h:Math.abs(Y(a.y)-Y(b.y))+1};};
const hueco=(p,h)=>{const o=O[h],s=Plano.hueco(E.p,p.x,p.y,+o.n);return [h==='ventana'?'v':o.t,...s,+o.e];};
const luzNueva=(p,libre)=>({x:libre?p.x:Math.floor(p.x)+.5,y:libre?p.y:Math.floor(p.y)+.5,k:O.luz.k,...(O.luz.k==='propia'?{b:O.luz.b,p:O.luz.p}:{})});
// un objeto se encaja en la cuadrícula según lo que mide: el de 2 casillas, con el centro en una esquina
const cosaNueva=(p,libre)=>{const o=O.cosa,n=Math.round(o.t),en=v=>libre?v:n%2||o.t<1?Math.floor(v)+.5:Math.round(v);return {k:o.k,x:en(p.x),y:en(p.y),t:o.t,g:o.g,oc:o.oc,n:o.n,b:o.b,so:o.so};};
// lo que se va a poner, dibujado antes de soltar
function previa(){
  const R=(x,y,w,h)=>`<rect class="gs-pre" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  if(g&&g.a&&g.b){
    if(g.h==='efecto'){const c=caja(g.a,g.b);return R(c.x,c.y,c.w,c.h);}
    if(g.h==='sala'){const c=caja(g.a,g.b);return R(c.x,c.y,c.w,c.h)+`<text class="gs-cota" x="${c.x+c.w/2}" y="${c.y+c.h/2}" font-size=".6">${met(c.w)} × ${met(c.h)}</text>`;}
    if(g.h==='pared'&&g.tz)return `<path class="gs-pre" d="${'M'+g.tz.map(q=>q.join(' ')).join('L')}"/>`;
    if(g.h==='pared'){const a=esquina(g.a,g.libre),b=esquina(g.b,g.libre);return Plano.svg(Plano.pon(Plano.vacio(),['m',a.x,a.y,b.x,b.y,+O.pared.e]).m)+`<path class="gs-pre" d="M${a.x} ${a.y}L${b.x} ${b.y}"/>`;}
    if(g.h==='cuad'){const l=Math.max(Math.abs(g.a.x-g.b.x),Math.abs(g.a.y-g.b.y)),x=g.b.x<g.a.x?g.a.x-l:g.a.x,y=g.b.y<g.a.y?g.a.y-l:g.a.y;return R(x,y,l,l);}
    return '';}
  const u=porPx(),P=E.pts,cur=E.cur;
  if(P.length){const c=cur&&cierraEn(cur),f=!cur?null:c?P[0]:alPunto(cur,E.caj),L=f?[...P,f]:P;
    return (L.length>1?Plano.svg(Plano.trazo(Plano.vacio(),L,{e:+O.pared.e}).m):'')+P.map((q,i)=>`<circle class="gs-vt${!i&&c?' on':''}" cx="${q[0]}" cy="${q[1]}" r="${F3((!i&&c?9:4.5)*u)}"/>`).join('')+(f&&!c?`<circle class="gs-vt on" cx="${f[0]}" cy="${f[1]}" r="${F3(5*u)}"/>`:'');}
  if(g||!cur)return '';
  if(E.herr==='puerta'||E.herr==='ventana')return `<g class="gs-fant">${Plano.svg([hueco(E.cur,E.herr)])}</g>`;
  if(E.herr==='pared'){const [x,y]=O.pared.modo==='recta'?[Math.round(cur.x),Math.round(cur.y)]:alPunto(cur,O.pared.modo==='puntos'&&E.caj),v={x,y};return `<circle class="gs-pre" cx="${v.x}" cy="${v.y}" r=".12"/>`;}
  if(E.herr==='efecto')return R(Math.floor(cur.x),Math.floor(cur.y),1,1);
  if(E.herr==='cosa'){const c=Plano.ponCosa(Plano.vacio(),cosaNueva(E.cur));return `<g class="gs-fant">${Plano.svgCosas(c,{todos:true})}</g>`;}
  if(E.herr==='luz'){const l=luzNueva(E.cur),r=Plano.radios(l);return `<path class="gs-haz" d="${trazoDe(haz(l))}"/><circle class="gs-r1" cx="${l.x}" cy="${l.y}" r="${r.b}"/>${r.p?`<circle class="gs-r2" cx="${l.x}" cy="${l.y}" r="${r.b+r.p}"/>`:''}`;}
  return E.tec?`<path class="gs-pre" d="M${cur.x-9*u} ${cur.y}h${18*u}M${cur.x} ${cur.y-9*u}v${18*u}"/>`:'';   // con el teclado, una cruz donde se va a pulsar
}
// como mucho, un repintado por fotograma: fn, lo que haya que rehacer
let raf=0,rafF=null;const luego=(fn=encima)=>{if(!rafF||fn!==encima)rafF=fn;if(!raf)raf=requestAnimationFrame(()=>{const f=rafF;raf=0;rafF=null;if(E&&q('.gs-plano'))f();});};
function borra(p){const n=Plano.borraEn(E.p,p.x,p.y,p.d,puede);if(n===E.p)return;if(!g.foto){g.foto=foto();}E.p=n;pinta();}
function suelta(e){
  const G=g;g=null;if(!G||!E)return;
  if(G.h==='borra'){if(G.foto){const n=E.p;E.p=G.foto.p;cambio(n);}return;}
  if(G.h==='mano'){
    if(G.que&&(G.que.ojo||G.que.asaO))return encima();   // el ojo no es del mapa: no hay nada que guardar
    if(G.foto){const n=E.p;E.p=G.foto.p;cambio(n);return;}   // se ha movido o girado algo
    if(!G.mov&&!G.pan&&!(G.que&&G.que.asaL!=null)){const p=punto(e),que=enPunto(p);elige(que);if(que&&que.luz==null)setTimeout(()=>{if(E)menu(que,e);});}   // después del «click» de esta pulsación, que cierra los menús abiertos
    return;}
  if(G.h==='ojo')return encima();
  if(!G.b)return;
  if(G.h==='efecto'){const c=caja(G.a,G.b),C=[];for(let y=c.y;y<c.y+c.h;y++)for(let x=c.x;x<c.x+c.w;x++)C.push([x,y]);
    if(O.efecto.modo==='quita')cambio(Plano.borraEfecto(E.p,C));else{const n=Plano.ponEfecto(E.p,O.efecto.k,C);if(n===E.p)toast('En este mapa ya no caben más efectos: quita alguno');else{asoma('Efectos',O.efecto.k);cambio(n);}}}
  else if(G.h==='sala'){const c=caja(G.a,G.b),o=O.sala,d={n:'',luz:o.luz};asoma('Habitaciones','z');if(o.paredes)asoma('Paredes','m');cambio(o.paredes?Plano.habitacion(E.p,c.x,c.y,c.w,c.h,d):Plano.norm({...E.p,z:[...E.p.z,{...d,...c}]}));}
  else if(G.tz){const p=G.b,P=G.tz,d=p.d*1.2,cierra=P.length>4&&Math.hypot(P[0][0]-p.x,P[0][1]-p.y)<=d;if(!cierra)P.push(iman(p));return ponTrazo(P,{cierra,tol:Math.max(.03,Math.min(.25,p.d/4))});}
  else if(G.h==='pared'){const a=esquina(G.a,G.libre),b=esquina(G.b,G.libre),e=+O.pared.e;asoma('Paredes',e?'m'+e:'m');cambio(Plano.pon(E.p,['m',a.x,a.y,b.x,b.y,e]));}   // sin arrastrar no hay pared
  else if(G.h==='cuad'){const l=Math.max(Math.abs(G.a.x-G.b.x),Math.abs(G.a.y-G.b.y)),k=E.c.casilla;
    if(l*k<8){pinta();return;}const x=(G.b.x<G.a.x?G.a.x-l:G.a.x)*k+E.c.offx,y=(G.b.y<G.a.y?G.a.y-l:G.a.y)*k+E.c.offy;
    if(l*k<MapasTacticos.MAPA.casilla.min||Math.max(E.w,E.h)/(l*k)>200){toast('Esa casilla saldría demasiado pequeña: acerca el mapa y marca un cuadro entero');pinta();return;}
    const {segura,...c}=CuadDibujo.encaja(grises(E.im),E.w,E.h,{casilla:l*k,x,y});cambio(E.p,{...c,propia:true});
    toast(segura?`Ajustada a las líneas del dibujo: ${casillas(tab())}`:`Puesta como la has marcado: ${casillas(tab())}. Si se va descuadrando, acerca el mapa y márcala otra vez`);}
  pinta();
}
function detecta(){
  const r=CuadDibujo.detecta(grises(E.im),E.w,E.h);if(!r){toast('No se distingue una cuadrícula clara en el dibujo. Márcale un cuadro a mano',7000);return;}
  cambio(E.p,{...r,propia:true});toast(`Cuadrícula encontrada: ${casillas(tab())}, una por cuadro del dibujo`);
}
const elige=que=>{const n=k=>que&&que[k]!=null?que[k]:-1;E.sel=n('luz');E.ob=n('ob');E.t=n('t');if(E.p.m[E.t]&&E.p.m[E.t][0]!=='m')E.t=-1;E.v=null;pinta();};
const enPunto=p=>{const l=Plano.luzEn(E.p,p.x,p.y,Math.max(.3,p.d),a=>puede('Luces',a.k));if(l>=0)return {luz:l};const t=Plano.cerca(E.p,p.x,p.y,p.d,s=>puede(Plano.capaT(s),Plano.tipoT(s)));if(t)return {t:t.i};const o=Plano.cosaEn(E.p,p.x,p.y,e=>puede(Plano.capaO(e),e.k));if(o>=0)return {ob:o};const f=Plano.efectoEn(E.p,p.x,p.y,x=>puede('Efectos',x.k));return f>=0?{fx:f}:null;};
/* el menú de lo que hay en ese punto */
function ancla(e){const v=q('.gs-lienzo'),p=rel(e);let a=v.querySelector('.gs-ancla');if(!a){a=document.createElement('span');a.className='gs-ancla';v.append(a);}a.style.left=p.x+'px';a.style.top=p.y+'px';return a;}
function menu(que,e){
  const an=ancla(e);
  if(que.ob!=null){const i=que.ob,c=Plano.cosas(E.p)[i],f=Plano.elemento(c.k),T=[.5,1,2,3,4,6,8],k=T.findIndex(t=>t>=c.t-.01),pon=o=>()=>{cambio(Plano.cambiaCosa(E.p,i,o));elige({ob:i});};
    mtMenuAbre(an,c.n||f.n,[...(Plano.conTexto(c.k)?[{t:c.k==='letra'?'Cambiar la letra o el número…':'Cambiar el texto…',fn:async()=>{const v=await Dlg.texto(c.k==='letra'?`Letra o número (hasta ${Plano.LETRAS})`:'Texto del rótulo',{valor:c.n,aceptar:'Cambiar'});if(v&&v.trim())pon({n:v})();}}]:[{t:'Girar (R)',fn:pon({g:(c.g||0)+45})},...(f.propio?[{t:'Ajustar el dibujo…',titulo:'Más grande, más pequeño o más centrado, sin cambiar las casillas que ocupa',fn:()=>ajustaDibujo(c.k)}]:[]),{t:'Luz, obstáculo y sonido…',titulo:'Si da luz, si corta el paso o la vista y si hace algún sonido',fn:()=>haceDe(i)}]),
      {t:f.propio?'Que ocupe más':'Más grande',off:k<0||k>=T.length-1,fn:pon({t:T[k+1]})},{t:f.propio?'Que ocupe menos':'Más pequeño',off:k===0,fn:pon({t:T[k<0?T.length-1:k-1]})},{t:c.oc?'Mostrar a los jugadores':'Ocultar a los jugadores',fn:pon({oc:!c.oc})},{t:'Quitar',fn:()=>{E.ob=-1;cambio(sinCosa(i));}}]);return;}
  if(que.fx!=null){const i=que.fx,f=Plano.efectos(E.p)[i],n=Plano.efecto(f.k).n;
    mtMenuAbre(an,f.n||n,[{t:'Ponerle nombre…',fn:async()=>{const v=await Dlg.texto('De qué es: el conjuro, la habilidad…',{valor:f.n||'',aceptar:'Poner'});if(v!==null)cambio(Plano.cambiaEfecto(E.p,i,{n:v}));}},...Plano.EFECTOS.filter(x=>x.id!==f.k).map(x=>({t:`Cambiar a ${x.n.toLowerCase()}`,fn:()=>cambio(Plano.cambiaEfecto(E.p,i,{k:x.id}))})),{t:'Quitar',peligro:true,fn:()=>cambio(Plano.quitaEfecto(E.p,i))}]);return;}
  const i=que.t,s=E.p.m[i],pon=o=>()=>cambio(Plano.cambia(E.p,i,o));
  if(s[0]==='m'){const p=punto(e),S=cadena(i),clases=(L,cual)=>Plano.PAREDES.map(x=>({t:x.n,titulo:x.d,marcado:L.every(k=>(E.p.m[k][5]||0)===x.e),fn:()=>cual(x.e)}));
    const todo=()=>mtMenuAbre(an,`Todo el trazo (${S.size} tramos)`,[...clases([...S],v=>cambio(Plano.norm({...E.p,m:E.p.m.map((t,k)=>S.has(k)?[...t.slice(0,5),v]:t)}))),{t:'Quitar todo el trazo',peligro:true,fn:()=>cambio({...E.p,m:E.p.m.filter((_,k)=>!S.has(k))})}]);
    mtMenuAbre(an,'Pared',[...clases([i],v=>{cambio(Plano.cambia(E.p,i,{e:v}));elige({t:i});}),...(S.size>1?[{t:'Todo el trazo…',fn:todo}]:[]),
      {t:'Partirla aquí',titulo:'Pone un vértice que se puede arrastrar',fn:()=>{const n=Plano.parteEn(E.p,i,p.x,p.y);if(n===E.p){toast('Ahí ya acaba la pared: pulsa más hacia el centro');return;}cambio(n);elige({t:i});const a=cabos(n.m[i]),v=cabos(n.m[i+1]).find(c=>a.some(q=>junto(q,c)));E.v={x:v[0],y:v[1]};encima();q('.gs-lienzo').focus({preventScroll:true});}},
      {t:'Abrir una puerta aquí',fn:()=>cambio(Plano.pon(E.p,hueco(p,'puerta')))},{t:'Abrir una ventana aquí',fn:()=>cambio(Plano.pon(E.p,hueco(p,'ventana')))},{t:'Quitar esta pared',fn:()=>cambio(Plano.quita(E.p,i))}]);return;}
  const v=s[0]==='v',est=v?['Cerrada','Abierta','Con los postigos']:['Cerrada','Abierta','Con llave'];
  mtMenuAbre(an,v?'Ventana':s[0]==='s'?'Puerta secreta':'Puerta',[...est.map((t,k)=>({t,marcado:s[5]===k,fn:pon({e:k})})),...(v?[]:[{t:s[0]==='s'?'Puerta normal':'Puerta secreta',fn:pon({t:s[0]==='s'?'p':'s'})}]),{t:'Quitar y dejar la pared',fn:()=>cambio(Plano.tapia(E.p,i))},{t:'Quitar y dejar el hueco',fn:()=>cambio(Plano.quita(E.p,i))}]);
}
const rumbo=(x,y,p,libre)=>{const a=(Math.atan2(p.x-x,y-p.y)*180/Math.PI+360)%360;return Math.round(libre?a:Math.round(a/5)*5)%360;};
/* lo que se puede coger en ese punto: la flecha de girar, el ojo, una luz, el vértice de una pared (con el dedo, solo los de la pared elegida: si no, se movería al querer mover el mapa) o un objeto */
function cogible(p,dedo){
  const u=porPx(),l=E.p.l[E.sel],en=(x,y,g)=>{const [a,b]=puntaAsa(x,y,g,u);return Math.hypot(a-p.x,b-p.y)<=13*u;},o=E.ojo;
  if(l&&enCono(l)&&en(l.x,l.y,l.g||0))return {asaL:E.sel};if(o&&en(o.x+.5,o.y+.5,o.dir))return {asaO:true};
  if(o&&Math.hypot(o.x+.5-p.x,o.y+.5-p.y)<=Math.max(.45,12*u))return {ojo:true};
  const x=enPunto(p);if(x&&x.luz!=null)return x;const v=!dedo||E.t>=0?verticeEn(p):null;if(v&&(!dedo||[...cadena(E.t)].some(i=>cabos(E.p.m[i]).some(c=>junto(c,[v.x,v.y])))))return {v};
  return x&&x.ob!=null?x:null;
}
// quita un objeto y, si es un fuego, su luz
function sinCosa(i){const l=Plano.luzDe(E.p,Plano.cosas(E.p)[i]),p=Plano.quitaCosa(E.p,i);return l>=0?Plano.quitaLuz(p,l):p;}
/* mueve o gira lo cogido. Una luz va por donde se quiera y se queda en el centro de la casilla si pasa cerca; un objeto y un vértice que estaba en la cuadrícula se encajan en ella. Con Mayús, libre */
function arrastra(p,libre){
  const x=g.que;
  if(x.ojo){const a=E.ojo;ponOjo(p.x,p.y);if(E.ojo.x!==a.x||E.ojo.y!==a.y)luego(vivo);return;}
  if(x.asaO){E.ojo={...E.ojo,dir:rumbo(E.ojo.x+.5,E.ojo.y+.5,p,libre)};return luego(vivo);}
  const prim=!g.foto;if(prim){g.foto=foto();E.sel=x.luz??x.asaL??-1;E.ob=x.ob??-1;if(!x.v)E.t=-1;E.v=null;}
  if(x.asaL!=null){const l=E.p.l[x.asaL];E.p=Plano.cambiaLuz(E.p,x.asaL,{g:rumbo(l.x,l.y,p,libre)});return luego(prim?pinta:vivo);}
  if(prim&&x.luz!=null)x.con=Plano.fuegoDe(E.p,E.p.l[x.luz]);if(prim&&x.ob!=null)x.con=Plano.luzDe(E.p,Plano.cosas(E.p)[x.ob]);   // el fuego y su luz se mueven juntos
  if(x.luz!=null){const en=v=>Math.floor(v)+.5,cen=!libre&&Math.hypot(en(p.x)-p.x,en(p.y)-p.y)<.2;E.p=Plano.cambiaLuz(E.p,x.luz,cen?{x:en(p.x),y:en(p.y)}:{x:p.x,y:p.y});if(x.con>=0){const l=E.p.l[x.luz];E.p=Plano.cambiaCosa(E.p,x.con,{x:l.x,y:l.y});return luego(pinta);}return luego(prim?pinta:vivo);}
  if(x.v){const de=[x.v.x,x.v.y],a=libre||de.some(v=>!Number.isInteger(v))?iman(p,de):[Math.round(p.x),Math.round(p.y)],suya=s=>cabos(s).some(c=>junto(c,de)),M=g.foto.p.m;
    if(prim)g.mvt={de,suyas:M.filter(suya),quietas:M.filter(s=>!suya(s))};g.mvt.a=a;E.p=Plano.mueveVertice(g.foto.p,...de,...a);return luego(prim?pinta:vivo);}
  const c=Plano.cosas(E.p)[x.ob],n=Math.round(c.t),en=v=>libre?v:n%2||c.t<1?Math.floor(v)+.5:Math.round(v);E.p=Plano.cambiaCosa(E.p,x.ob,{x:en(p.x),y:en(p.y)});if(x.con>=0){const o=Plano.cosas(E.p)[x.ob];E.p=Plano.cambiaLuz(E.p,x.con,{x:o.x,y:o.y});}luego(pinta);
}
function gira(al){
  const l=E.p.l[E.sel];if(E.ob>=0){const c=Plano.cosas(E.p)[E.ob];cambio(Plano.cambiaCosa(E.p,E.ob,{g:(c.g||0)+45*al}));}
  else if(l){if(enCono(l))cambio(Plano.cambiaLuz(E.p,E.sel,{g:(l.g||0)+15*al}));}
  else if(E.herr==='cosa'){O.cosa.g=(O.cosa.g+45*al+360)%360;luego();}
  else if(E.ojo){E.ojo.dir=(E.ojo.dir+15*al+360)%360;vivo();}
}
function quitaElegido(){
  if(E.ob>=0){const i=E.ob;E.ob=-1;cambio(sinCosa(i));}else if(E.sel>=0){const i=E.sel;E.sel=-1;cambio(Plano.quitaLuz(E.p,i));}else if(E.t>=0)cambio(Plano.quita(E.p,E.t));
}
/* ---- con el teclado: las flechas mueven lo elegido o, con una herramienta de dibujar, el punto donde se va a pulsar */
function empuja(dx,dy,fino){
  const k=fino?.1:1,l=E.p.l[E.sel],o=Plano.cosas(E.p)[E.ob],v=E.v,t=E.t;
  if(E.herr!=='mano'&&E.herr!=='ojo'){
    const c=E.cur&&E.tec?E.cur:(()=>{const x=(E.cam.x-E.c.offx)/E.c.casilla,y=(E.cam.y-E.c.offy)/E.c.casilla,m=E.herr==='pared'?0:.5;return {x:Math.floor(x)+m-dx*k,y:Math.floor(y)+m-dy*k};})();
    E.tec=true;E.caj=false;E.cur={x:F3(c.x+dx*k),y:F3(c.y+dy*k),d:.2};if(g&&g.kb)g.b=E.cur;aLaVista(E.cur);encima();return true;}
  if(l||o){const a=l||o,n={x:a.x+dx*k,y:a.y+dy*k},il=l?E.sel:Plano.luzDe(E.p,o),io=l?Plano.fuegoDe(E.p,l):E.ob;let p=il>=0?Plano.cambiaLuz(E.p,il,n):E.p;if(io>=0)p=Plano.cambiaCosa(p,io,n);cambio(p);}
  else if(v){const k2=fino?.05:.25,a={x:F3(v.x+dx*k2),y:F3(v.y+dy*k2)};cambio(Plano.mueveVertice(E.p,v.x,v.y,a.x,a.y));E.t=t<E.p.m.length?t:-1;E.v=a;encima();}
  else if(E.ojo){ponOjo(E.ojo.x+dx,E.ojo.y+dy);vivo();}
  else return false;
  return true;
}
const enPantalla=(x,y)=>{const r=q('.gs-lienzo').getBoundingClientRect(),c=E.cam,k=E.c.casilla;return {clientX:r.left+r.width/2+(x*k+E.c.offx-c.x)*c.k,clientY:r.top+r.height/2+(y*k+E.c.offy-c.y)*c.k};};
function aLaVista(p){const r=q('.gs-lienzo').getBoundingClientRect(),e=enPantalla(p.x,p.y);if(e.clientX<r.left+20||e.clientX>r.right-20||e.clientY<r.top+20||e.clientY>r.bottom-20){E.cam.x=p.x*E.c.casilla+E.c.offx;E.cam.y=p.y*E.c.casilla+E.c.offy;camara();}}
// pulsar con Espacio o Intro. Lo que va de un punto a otro (una pared recta, una habitación) se pulsa dos veces
function pulsaTecla(libre){
  if(g&&g.kb){g.b=E.cur;g.libre=true;return suelta();}
  if(E.herr==='pared'&&O.pared.modo==='mano')return toast('A mano alzada hace falta el ratón: con el teclado, «Por puntos» o «Recta»');
  empieza(E.cur,{libre});if(g){if(g.h==='borra')return suelta();g.kb=true;g.b=g.b||g.a;encima();}
}
// ir de uno a otro por los vértices del trazo elegido
function otroVertice(){
  if(!E.p.m[E.t])return;const V=[];for(const i of cadena(E.t))for(const c of cabos(E.p.m[i]))if(!V.some(v=>junto(v,c)))V.push(c);
  const n=E.v?V.findIndex(c=>junto(c,[E.v.x,E.v.y])):-1,[x,y]=V[(n+1)%V.length];E.v={x,y};aLaVista(E.v);encima();
}
// lo de lo elegido: sus controles o su menú
function abreElegido(){
  const c=q('.gs-panel :is(select,input)');if(!q('.gs-panel').hidden&&c&&E.t<0&&E.ob<0)return c.focus();
  const o=Plano.cosas(E.p)[E.ob],s=E.p.m[E.t];if(o)menu({ob:E.ob},enPantalla(o.x,o.y));else if(s)menu({t:E.t},enPantalla((s[1]+s[3])/2,(s[2]+s[4])/2));
}
// empieza en p lo que toque con la herramienta; lo que se pone de una vez, ya queda puesto (g, a null)
function empieza(p,{libre,...o}){
  g={h:E.herr,a:p,libre,...o};
  if(g.h==='borra')borra(p);
  else if(g.h==='cosa'){g=null;const c=cosaNueva(p,libre),n=Plano.ponCosa(E.p,c),luz=suLuz();if(n!==E.p){asoma(Plano.capaO(c),c.k);cambio(luz&&!(Plano.elemento(c.k).luz&&c.oc)&&Plano.luzDe(n,c)<0?Plano.configura(n,Plano.cosas(n).length-1,{luz}):n);if(c.k==='letra'){O.cosa.n=siguiente(O.cosa.n.trim());herr('cosa');}}else if(Plano.conTexto(c.k)&&!String(c.n||'').trim()){toast(c.k==='letra'?'Escribe primero la letra o el número':'Escribe primero el texto del rótulo');const t=q('[data-go="cosa.n"]');if(t)t.focus();}else toast(`Como mucho ${Plano.MAX.e} objetos por mapa`);}
  else if(g.h==='puerta'||g.h==='ventana'){const s=hueco(p,g.h);g=null;asoma(Plano.capaT(s),s[0]);cambio(Plano.pon(E.p,s));}
  else if(g.h==='luz'){const l=luzNueva(p,libre);g=null;asoma('Luces',l.k);if(E.p.l.length>=Plano.MAX.l)toast(`Como mucho ${Plano.MAX.l} luces por mapa`);else cambio(Plano.ponLuz(E.p,l));}
  else if(g.h==='pared'&&O.pared.modo==='puntos'){g=null;otroPunto(p,libre);}
  else if(g.h==='pared'&&O.pared.modo==='mano'){g.tz=[iman(p)];}
  else if(g.h==='sala'||g.h==='efecto'){g.b=p;luego();}
}
function lienzo(v){
  const P=new Map();let pinza=null,espacio=false;
  const enPanel=e=>e.target.closest&&e.target.closest('.gs-panel');
  v.addEventListener('wheel',e=>{if(enPanel(e))return;e.preventDefault();const p=rel(e),d=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?400:1);zoom(Math.exp(-d*.0015),p.x,p.y);},{passive:false});
  v.addEventListener('pointerdown',e=>{
    if(!E||!E.cam||e.button===2||enPanel(e))return;E.tec=false;if(e.button===1)e.preventDefault();
    try{v.setPointerCapture(e.pointerId);}catch{}
    P.set(e.pointerId,rel(e));
    if(P.size===2){if(g&&g.foto)E.p=g.foto.p;g=null;const [a,b]=[...P.values()];pinza={d:Math.hypot(a.x-b.x,a.y-b.y)||1,x:(a.x+b.x)/2,y:(a.y+b.y)/2};pinta();return;}   // dos dedos: mover y acercar, sin dibujar
    const p=punto(e),pan=e.button===1||espacio,o={pan,pid:e.pointerId,x0:e.clientX,y0:e.clientY,libre:e.shiftKey};
    if(pan||E.herr==='mano'){g={h:'mano',a:p,...o};if(!pan)g.que=cogible(p,e.pointerType==='touch');}
    else if(E.herr==='ojo'){const c=cogible(p);g={h:'ojo',a:p,...o,que:c&&c.asaO?c:{ojo:true}};if(!c||!c.asaO){ponOjo(p.x,p.y);vivo();}}
    else empieza(p,o);
    v.classList.toggle('arr',!!g&&g.h==='mano');
  });
  v.addEventListener('pointermove',e=>{
    if(!E||!E.cam)return;const ant=P.get(e.pointerId);
    if(ant){const p=rel(e);P.set(e.pointerId,p);
      if(pinza&&P.size>=2){const [a,b]=[...P.values()],d=Math.hypot(a.x-b.x,a.y-b.y)||1,x=(a.x+b.x)/2,y=(a.y+b.y)/2;mueve(x-pinza.x,y-pinza.y);zoom(d/pinza.d,x,y);pinza={d,x,y};return;}
      if(!g)return;
      if(!g.mov&&Math.hypot(e.clientX-g.x0,e.clientY-g.y0)<4)return;
      g.mov=true;g.libre=e.shiftKey;
      if(g.que)arrastra(punto(e),e.shiftKey);else if(g.h==='mano')mueve(p.x-ant.x,p.y-ant.y);else if(g.h==='borra')borra(punto(e));else{g.b=punto(e);
        if(g.tz)for(const c of e.getCoalescedEvents&&e.getCoalescedEvents().length?e.getCoalescedEvents():[e]){const q=punto(c),u=g.tz[g.tz.length-1];if(Math.hypot(u[0]-q.x,u[1]-q.y)>=q.d/6)g.tz.push([F3(q.x),F3(q.y)]);}
        luego();}
      return;}
    if(enPanel(e)){if(E.cur||E.hv){E.cur=E.hv=null;luego();}return;}
    E.cur=punto(e);E.tec=false;E.caj=e.shiftKey;if(['puerta','ventana','luz','pared','cosa','efecto'].includes(E.herr))luego();
    else if(E.herr==='mano'){const h=e.pointerType!=='touch'&&!(E.p.l.length&&Plano.luzEn(E.p,E.cur.x,E.cur.y,Math.max(.3,E.cur.d))>=0)?verticeEn(E.cur):null;if(h!==(E.hv||null)){E.hv=h;luego();}}
  });
  const fin=(e,no)=>{if(!P.delete(e.pointerId))return;v.classList.remove('arr');if(P.size<2)pinza=null;if(g&&g.pid===e.pointerId){if(no){if(g.foto)E.p=g.foto.p;g=null;pinta();}else suelta(e);}};
  v.addEventListener('pointerup',e=>fin(e));v.addEventListener('pointercancel',e=>fin(e,true));
  v.addEventListener('pointerleave',()=>{if(E&&!g&&!E.tec){E.cur=E.hv=null;luego();}});
  v.addEventListener('dblclick',e=>{if(E&&!enPanel(e))acabaTrazo();});
  v.addEventListener('contextmenu',e=>{if(enPanel(e))return;e.preventDefault();e.stopPropagation();if(!E||!E.cam)return;if(E.pts.length)return acabaTrazo();const x=enPunto(punto(e));if(!x)return herr('mano');if(x.luz!=null&&E.herr!=='mano')herr('mano');if(x.luz!=null)elige(x);else menu(x,e);});
  v.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||!E||!E.cam)return;
    if(enPanel(e)){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();v.focus({preventScroll:true});if(E.sel>=0)elige(null);}return;}
    if(E.pts.length&&(e.key==='Escape'||e.key==='Backspace')){e.preventDefault();e.stopPropagation();E.pts.pop();encima();return;}
    if(e.key==='Enter'){e.preventDefault();if(E.pts.length)acabaTrazo();else if(E.tec&&E.herr!=='mano'&&E.herr!=='ojo')pulsaTecla(e.shiftKey);else abreElegido();return;}
    if(e.key===' '&&E.tec&&E.herr!=='mano'&&E.herr!=='ojo'){e.preventDefault();if(!e.repeat)pulsaTecla(e.shiftKey);return;}
    if(e.key==='v'||e.key==='V'){e.preventDefault();otroVertice();return;}
    const fl={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(fl&&empuja(...fl,e.shiftKey)){e.preventDefault();return;}
    const n=Math.round(Math.min(v.clientWidth,v.clientHeight)*.15);
    if(e.key==='r'||e.key==='R'){e.preventDefault();gira(e.shiftKey?-1:1);return;}
    if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();quitaElegido();return;}
    if(e.key===' '){espacio=true;e.preventDefault();return;}
    if(e.key==='Escape'){if(g){if(g.foto)E.p=g.foto.p;g=null;pinta();}else if(E.herr!=='mano')herr('mano');else if(E.sel>=0||E.ob>=0||E.t>=0)elige(null);else return;e.preventDefault();e.stopPropagation();return;}
    const a=HERR[+e.key-1]?()=>herr(HERR[+e.key-1][0]):{'+':()=>zoom(1.4),'=':()=>zoom(1.4),'-':()=>zoom(1/1.4),'0':ajusta,ArrowLeft:()=>mueve(n,0),ArrowRight:()=>mueve(-n,0),ArrowUp:()=>mueve(0,n),ArrowDown:()=>mueve(0,-n)}[e.key];
    if(a){e.preventDefault();e.stopPropagation();a();}   // los números también son atajos de la app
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
  const f=await abreImg(it.img),k=f.naturalWidth/w,q={w:f.naturalWidth,h:f.naturalHeight,casilla:c*k,offx:offx*k,offy:offy*k,cuad:m.cuad,...(m.propia?{propia:true}:{})};   // la imagen puede haberse guardado con menos píxeles
  it.campos.cuadricula=q;it.campos.plano=Plano.norm({...(m.plano||Plano.vacio()),dib:!m.url});_set_cpDirty(true);cpFlush();
  MapasTacticos.ponerMapa(state,id,{nid:it.id,...q,plano:it.campos.plano});save();render();ve(it.id);
}
/* ---------- el libro ---------- */
function portada(){   // sin mapa abierto: la lista
  if(!V())return;
  q('[data-gs-pie]').innerHTML='';q('[data-gs-izq]').innerHTML=plantIzq();lista();
  q('[data-gs-der]').innerHTML=`<div class="gs-vacio"><p><b>Elige un mapa</b> para definir sus paredes, puertas, ventanas, luces y objetos, o añade uno.</p><p>También puedes soltar aquí una imagen o un vídeo, o pegarlos con Ctrl+V.</p></div>`;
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
  pc:()=>q('.gs-file').click(),web:pideUrl,app:b=>mtMenuAbre(b,'¿Qué suelo quieres?',PlantillasMapa.LISTA.map(p=>({t:p.n,img:PlantillasMapa.mini(p.id),fn:()=>deLaApp(p)}))),generar:()=>{location.hash='#generador';},menu:menuMapa,quitaluz:()=>{quitaElegido();q('.gs-lienzo').focus({preventScroll:true});},sincolor:()=>cambio(Plano.cambiaLuz(E.p,E.sel,{c:null})),quitaojo:()=>{E.ojo=null;if(E.herr==='ojo')herr('mano');else vivo();q('.gs-lienzo').focus({preventScroll:true});},gira:()=>{O.cosa.g=(O.cosa.g+45)%360;toast(`Girado ${O.cosa.g}°`);},
  pliega:b=>pasa(vis().pl,b.dataset.c),capave:b=>pasa(vis().no,b.dataset.c),capabl:b=>pasa(vis().bl,b.dataset.c),halla:b=>halla(b.dataset.c,b.dataset.k),jug:b=>jugadores(b.dataset.c,b.dataset.k),quitatipo:quitaDe,todo:()=>{vis().f=null;pinta();},
  catalogo,nacecon:naceCon,suobjeto:()=>{const i=Plano.fuegoDe(E.p,E.p.l[E.sel]),o=Plano.cosas(E.p)[i];if(o){elige({ob:i});setTimeout(()=>{if(E)menu({ob:i},enPantalla(o.x,o.y));});}},ponob:b=>eligeObjeto(b.dataset.k),ponprop:propio,ponfx:b=>eligeEfecto(b.dataset.k),abre:b=>ve(b.dataset.id),cierra,h:b=>herr(E.herr===b.dataset.h?'mano':b.dataset.h),des:()=>deshace(),reh:()=>deshace(true),mas:()=>zoom(1.4),menos:()=>zoom(1/1.4),ajusta,detecta,
  fondo:pideFondo,quitafondo:()=>cambio(Plano.norm({...E.p,vid:null})),enc:pideEfecto,quitaenc:b=>cambio(Plano.norm({...E.p,enc:Plano.encima(E.p).filter((_,i)=>i!==+b.dataset.i)})),
  quitasala:b=>cambio(Plano.quitaZona(E.p,+b.dataset.i)),explora:()=>usa(true),combate:()=>usa(false),
};
function opcion(t){
  const [h,k]=t.dataset.go.split('.');let v=t.type==='checkbox'?t.checked:t.value;
  if(t.type==='number'){v=Number(v);if(!Number.isFinite(v)||String(t.value).trim()==='')return;v=Math.max(0,Math.min(40,v/1.5));}
  else if(k==='t'&&h==='cosa'||k==='luz'&&v!=='')v=+v;
  if(k==='modo')acabaTrazo();
  O[h][k]=v;herr(E.herr);
}
function engancha(){
  if(!$('#pl-css')){const s=document.createElement('style');s.id='pl-css';s.textContent=Plano.CSS;document.head.append(s);}   // el estilo del plano: también lo usa el tablero
  if(listo||!V())return;listo=true;const R=V();
  R.addEventListener('click',e=>{const b=e.target.closest('[data-gs]');if(b&&!b.disabled&&ACC[b.dataset.gs])ACC[b.dataset.gs](b);});
  R.addEventListener('keydown',e=>{const c=e.key==='Escape'&&e.target.closest('.gs-cat');if(c){e.preventDefault();e.stopPropagation();c.hidePopover();q('.gs-que')?.focus();}});   // Esc cierra el catálogo, no abre el menú de la app
  R.addEventListener('input',e=>{
    const t=e.target;if(t.matches('[data-gs-catb]'))filtraCat(t.value);
    else if(t.matches('.gs-busca')){busca=t.value;lista();}
    else if(t.matches('.gs-nombre')&&E){const it=cpGet(E.id);if(it&&t.value.trim()){it.nombre=t.value.trim();it.editado=Date.now();_set_cpDirty(true);}}});
  R.addEventListener('change',e=>{
    const t=e.target;
    if(t.matches('.gs-file')){const F=[...t.files];t.value='';subeVarios(F);return;}
    if(!E)return;
    if(t.matches('.gs-nombre')){cpFlush();return;}
    if(t.name==='gs-amb')return cambio(Plano.norm({...E.p,amb:+t.value}));
    if(t.name==='gs-est')return cambio(Plano.norm({...E.p,est:t.value}));
    if(t.dataset.gp)return cambio(Plano.norm({...E.p,...(t.dataset.gp==='anima'?{quieto:!t.checked}:{dib:t.checked})}));
    if(t.matches('[data-gl]'))return cambio(Plano.norm({...E.p,ley:t.value}));
    if(t.dataset.gley)return cambio(Plano.ponLeyenda(E.p,t.dataset.gley,t.checked));
    if(t.matches('[data-gf]')){vis().f=t.value?t.value.split('|'):null;E.sel=E.ob=E.t=-1;E.v=null;return pinta();}
    if(t.dataset.go)return opcion(t);
    if(t.dataset.gx)return delPanel(t);
    if(t.dataset.gvi)return cambio(Plano.norm({...E.p,[t.dataset.gvi]:+t.value}));
    if(t.dataset.gv){if(t.dataset.gv==='luz')verLuz=t.checked;else if(t.dataset.gv==='med')verMed=t.checked;else verCuad=t.checked;return pinta();}
    if(t.dataset.gz){const [k,i]=t.dataset.gz.split('.');return cambio(Plano.cambiaZona(E.p,+i,{[k]:k==='luz'&&t.value!==''?+t.value:t.value}));}
    if(t.dataset.gc==='propia')return cambio(E.p,{...E.c,propia:t.checked});
    if(t.dataset.gc){const v=Number(t.value),k=t.dataset.gc;if(t.value.trim()===''||!Number.isFinite(v)||v<0)return pinta();
      cambio(E.p,k==='cols'?{...E.c,casilla:(E.w-E.c.offx)/Math.max(1,Math.min(200,Math.round(v)))}:{...E.c,[k]:v});}});
  const sirve=e=>!esJug()&&e.dataTransfer&&[...e.dataTransfer.types].some(t=>t==='Files'||t==='text/uri-list');
  R.addEventListener('dragover',e=>{if(sirve(e)){e.preventDefault();e.dataTransfer.dropEffect='copy';}});
  R.addEventListener('drop',e=>{if(!sirve(e))return;e.preventDefault();const F=[...e.dataTransfer.files].filter(f=>/^(?:image|video)\//.test(f.type));
    if(F.length)subeVarios(F);else{const u=(e.dataTransfer.getData('text/uri-list')||'').split(/\r?\n/).find(x=>x&&x[0]!=='#');if(u)deInternet(u);else toast('Suelta una imagen PNG, JPG o WebP, o un vídeo MP4 o WebM');}});
  document.addEventListener('paste',e=>{
    if(curView()!=='mapas'||esJug()||e.target.closest&&e.target.closest('input,textarea,dialog'))return;
    const F=[...(e.clipboardData&&e.clipboardData.files||[])].filter(f=>/^(?:image|video)\//.test(f.type)),t=e.clipboardData&&e.clipboardData.getData('text/plain').trim();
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
const gesSale=()=>{pide='';acabaTrazo();guarda();};
// para los tests de navegador
const gesEstado=()=>({id:E&&E.id,plano:E&&E.p,cuad:E&&{...E.c},herr:E&&E.herr,sel:E&&E.sel,ojo:E&&E.ojo&&{...E.ojo},puntos:E&&E.pts.length,cam:E&&E.cam&&{...E.cam}});
export {desdeTablero as gesDesdeTablero,gesRuta,gesSale,gesEstado,paredesGeneradas as gesParedes,casillaDelNombre as gesCasilla};
