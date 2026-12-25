import '../cuenta/catalogo-comunidad.js';   // cadena de evaluación (js/main.js): va tras catalogo-comunidad y antes de arranque
import {esc} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {VT_TIPOS} from '../compendio/compendio-libros.js';
import {libroMide} from '../portada/portada-estanteria.js';
import {grMovOn} from '../portada/portada-barra-y-vida.js';
import {libroPasa,libroPuedePasar,paginaTr} from '../libro/libro-hoja.js';
import {curView} from '../compendio/compendio-rutas.js';
import {esJug,jugSinPj,pjEsMio} from '../nucleo/jugador.js';
import {CP,cpToday} from '../campana/campana-datos.js';
import {PREFKEY} from '../nucleo/impresion.js';
import {lsGet,lsSet} from '../compendio/modulos.js';
import {PREFS} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {nombreCampVisible,SB_USER,scCronica} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {DIA_MAXCAP,diaLoad,diaNorm,diaPon,diaSesEntrada} from '../diario/diario-datos.js';
import {gdAbreEntrada,gdEsDueno} from '../diario/diario-libro.js';
import {PJC,pjCargado,pjLoad} from '../personajes/personajes-motor.js';
import {mapaViajeSesiones} from '../mapas/consultar-mapa.js';
/* ---------- La Crónica (tanda 4): el libro del jugador, #cronica ----------
   prototipos/grimorio-cronologia.html llevado a la app (paridad en prototipos/paridad/cronologia.md). Es la puerta del jugador a la campaña: un
   libro paginado con un capítulo por sesión publicada, su hilo del tiempo y los eventos, y cintas a la derecha (Leer, Próximas, Misiones, PNJ,
   Índice, Línea del tiempo y Eventos; las que no caben pasan a «Más»). El máster la abre como vista previa: lo mismo que ve un jugador.
   Datos: SOLO scCronica() (CronicaDatos.libro con lo público; el jugador desde sus copias «pub_<id>», el máster desde scPub). Nunca lee CP en
   crudo, así que nada privado del máster (resumen, plan, notas, escenas sin publicar, eventos sin publicar o posteriores a lo jugado) llega aquí.
   (La única excepción es la firma de crNovedades, que solo mira id, «editado» y tamaño de las copias «pub_» para saber si rehacer el libro.)
   Rutas: #cronica (la portada cerrada; al abrirla, el marcapáginas), #cronica/<cinta> (indice, proximas, misiones, pnj, tiempo, eventos, inicio) y #cronica/<id de
   sesión> (ese capítulo). Las cintas cambian dentro del libro sin tocar la ruta.
   Marcapáginas, capítulos leídos y «cada capítulo en página nueva»: por campaña, en la CUENTA (PREFS.cronica[<campaña>], que viaja con las
   preferencias a datos_usuario «preferencias», como PREFS.efectos) y en una caché local (cronica-lector-v1); al abrir manda el más reciente.
   Viendo la app como un jugador (Store.campaigns.vista()) solo se guarda en la caché: no se pisan las preferencias del máster.
   Pintado y paginación como el prototipo (medidor invisible, párrafos partidos por palabras); los ids llevan el prefijo «cr-» y las acciones
   van por data-cr con escuchas delegadas en #view-cronica (como data-gd en el diario).
   Enlaces (tanda 5): cada capítulo lleva «Copiar a mi diario» (crea en el diario del personaje del jugador la entrada de sesión, con
   diaSesEntrada y lo publicado del capítulo; una por sesión, por su «ses») o, si ya está, «Ver en mi diario» (abre esa entrada). En el diario,
   la hoja del máster lleva «Leer en la Crónica» (#cronica/<id de sesión>). crNovedades() da a la estantería cuántos capítulos hay sin leer
   y la próxima sesión, sin contenido. */
const H=()=>window.Harptos;
const abierta=s=>!!s&&(s.estado==='en curso'||s.estado==='en pausa');   // la sesión que se está jugando (en curso o en pausa)
const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
const reducido=matchMedia('(prefers-reduced-motion: reduce)'),ancho=matchMedia('(min-width: 900px)'),estrecho=matchMedia('(max-width: 559px)');
const animar=()=>!reducido.matches&&grMovOn();
const dos=()=>ancho.matches;
const norm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const HOY=()=>{try{return cpToday();}catch{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}};
const CAMPANA=()=>{let n='';try{n=nombreCampVisible();}catch{}return n||'tu campaña';};
const esDM=()=>!esJug();
/* fechas de la mesa (ISO) */
const fecha=iso=>{const d=new Date(iso+'T12:00:00');return isNaN(d)?null:d;};
const fLarga=iso=>{const d=fecha(iso);return d?d.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):'sin fecha';};
const fMedia=iso=>{const d=fecha(iso);return d?d.toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'}):'sin fecha';};
const fCorta=iso=>{const d=fecha(iso);return d?d.toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'}).replace('.',''):'sin fecha';};
const diasEntre=(a,b)=>{const x=fecha(a),y=fecha(b);return x&&y?Math.round((y-x)/864e5):null;};
const mayus=s=>s.charAt(0).toUpperCase()+s.slice(1);
const NUM=['cero','un','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce','trece','catorce','quince','dieciséis','diecisiete','dieciocho','diecinueve','veinte','veintiún','veintidós','veintitrés','veinticuatro','veinticinco','veintiséis','veintisiete','veintiocho','veintinueve','treinta'];
const enLetra=n=>NUM[n]||String(n);
/* fechas del mundo: el calendario de la campaña (Harptos, gregoriano o propio, de reloj-core; fiestas incluidas en Harptos) */
const fmTexto=f=>H().fmTexto(f),fmRango=(a,b)=>H().fmRango(a,b),fmCmp=(a,b)=>H().fmCmp(a,b),fmEntre=(a,b)=>H().fmEntre(a,b);
const fmNombreMes=f=>{const x=H().fmNorm(f);if(!x)return '?';return x.f?(H().FIESTAS.find(y=>y.k===x.f)||{n:'?'}).n:H().MESES[x.m-1][1];};
const fmMesKey=f=>{const x=H().fmNorm(f);return x?x.a+'-'+(x.f?'f'+x.f:x.m):'x';};
const fmMesTxt=f=>{const x=H().fmNorm(f);return x?fmNombreMes(x)+' de '+x.a:'';};
function fmSalto(a,b){
  const d=fmEntre(a,b);if(d===null||d<1)return '';
  if(d<30)return d===1?'un día':enLetra(d)+' días';
  if(d<365){const m=Math.round(d/30);return m<=1?'un mes':enLetra(m)+' meses';}
  const y=Math.round(d/365);return y<=1?'un año':(y<=30?enLetra(y):y)+' años';
}
/* glifos: sprite propio (ids «cr-…», para no chocar con los del diario o la app) */
const ICONOS={
  'i-emblema':'<circle cx="12" cy="12" r="9.4" stroke-dasharray=".15 3.2" stroke-width="1.8"/><path d="M8.4 6h7.2m-7.2 12h7.2m-6.1-12v2.6L14.5 14v4m0-12v2.6L9.5 14v4" stroke-width="1.4"/>',
  'i-lupa':'<circle cx="10.2" cy="10.2" r="6.6"/><path d="m15 15 5.5 5.5"/>',
  'i-filtro':'<path d="M3 4h18l-7 8v7l-4 2v-9L3 4Z"/>',
  'i-marcador':'<path d="M6 3h12v18l-6-4-6 4V3Z"/>',
  'i-cerrar':'<path d="m5 5 14 14m0-14L5 19"/>',
  'i-cal':'<rect x="3" y="5" width="18" height="16" rx="1.5"/><path d="M7 3v4m10-4v4M3 10h18"/><circle cx="8" cy="14" r="0.85" fill="currentColor" stroke="none"/><circle cx="12" cy="14" r="0.85" fill="currentColor" stroke="none"/><circle cx="16" cy="14" r="0.85" fill="currentColor" stroke="none"/><circle cx="8" cy="17.5" r="0.85" fill="currentColor" stroke="none"/><circle cx="12" cy="17.5" r="0.85" fill="currentColor" stroke="none"/>',
  'i-mundo':'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5.3 6.9q6.7 2.8 13.4 0M5.3 17.1q6.7-2.8 13.4 0"/>',
  'i-pin':'<path d="M12 21s-7-7.5-7-12a7 7 0 0 1 14 0c0 4.5-7 12-7 12Z"/><circle cx="12" cy="9" r="2.5"/>',
  'i-ok':'<path d="m4 12 5 5L20 6"/>',
  'i-pluma':'<path d="M4 21 16 8M7 17C3.9 11 9 4 21 3c0 9-6 16-12 15M10 13.5v-4m0 4.5 5-.5M13 10.5l.5-3.5"/><path d="M3 21h5"/>',
  'i-libro':'<path d="M6 3.5h14V20H6a3 3 0 0 1-3-3V6.5a3 3 0 0 1 3-3ZM3 16.8h17M7 3.5v13.3M12 4v7l2-1.5 2 1.5V4"/>',
  'i-hilo':'<path d="M12 6v3m0 6v3"/><circle cx="12" cy="4" r="2"/><circle cx="12" cy="12" r="2.5"/><circle cx="12" cy="20" r="2"/>',
  'i-indice':'<path d="M8 5h12M8 12h12M8 19h12"/><circle cx="4" cy="5" r="0.85" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="0.85" fill="currentColor" stroke="none"/><circle cx="4" cy="19" r="0.85" fill="currentColor" stroke="none"/>',
  'i-retrato':'<rect x="3" y="3" width="18" height="18" rx="1.5"/><circle cx="12" cy="9" r="3"/><path d="M6.5 17.7v-1.1c0-2.4 2.2-4 5.5-4s5.5 1.6 5.5 4v1.1Z"/>',
  'i-bandera':'<path d="M5 21V3m0 1c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>',
  'i-silueta':'<circle cx="12" cy="7" r="4.1" fill="currentColor" stroke="none"/><path d="M3.5 21v-2.4c0-4 3.9-6.8 8.5-6.8s8.5 2.8 8.5 6.8V21Z" fill="currentColor" stroke="none"/>',
  'i-orla':'<path d="M2 6h31m24 0h31M45 2.2l4.8 3.8-4.8 3.8L40.2 6 45 2.2Z M34 6c-4.5-5-9.5-3-6 0 2.4 2 7 3 12 0M56 6c4.5-5 9.5-3 6 0-2.4 2-7 3-12 0M34 6c-4.5 5-9.5 3-6 0M56 6c4.5 5 9.5 3 6 0M6 4.5 2 6l4 1.5m78-3L88 6l-4 1.5"/><circle cx="45" cy="6" r="0.8" fill="currentColor" stroke="none"/>',
  't-exploracion':'<circle cx="12" cy="12" r="9"/><path d="m15.8 8.2-2.2 5.4-5.4 2.2 2.2-5.4 5.4-2.2ZM12 3v2m0 14v2M3 12h2m14 0h2"/>',
  't-social':'<path d="M16 5H6a3 3 0 0 0-3 3v4a3 3 0 0 0 3 3h1v3l3.5-3H16a3 3 0 0 0 3-3V8a3 3 0 0 0-3-3ZM7 9h8"/><path d="M13 19h2l4 2v-3a3 3 0 0 0 2-3v-4"/>',
  't-combate':'<g transform="rotate(-43 12 12)"><path d="M12 2.5 14.4 6v8H9.6V6Z M8.1 14h7.8M12 14v6.5"/></g><g transform="rotate(43 12 12)"><path d="M12 2.5 14.4 6v8H9.6V6Z M8.1 14h7.8M12 14v6.5"/></g>',
  't-misterio':'<path d="M2.5 12s3.5-6.1 9.5-6.1 9.5 6.1 9.5 6.1-3.5 6.1-9.5 6.1S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.6"/>',
  't-descanso':'<path d="M12 2.6c2.2 4.7-2.3 5.3-.6 8.2 2.2-.8 3.4-2.5 3.7-4.2 2.9 2.7 4.1 5 3.1 7.7-1.6 4.1-10.5 4.1-12.4 0C4.7 11 7 7.7 9 6.2c-.1 1.7.4 2.8 1.1 3.5M5 21l14-4M5 17l14 4"/>',
  't-otra':'<path d="M12 3 21 12l-9 9-9-9 9-9Z"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/>',
  'h-revelacion':'<path d="M3 12s3.7-4.6 9-4.6 9 4.6 9 4.6-3.7 4.6-9 4.6S3 12 3 12ZM12 2.5v2m-6-1 1.5 2m9 0L18 3.5M12 19.5v2m-6-1 1.5-2m9 0 1.5 2"/><circle cx="12" cy="12" r="2.4"/>',
  'h-descubrimiento':'<circle cx="9.3" cy="9.3" r="5.8"/><path d="m13.5 13.5 7 7m-3.5-3.5 2-2m-.3 3.7 2-2"/>',
  'h-alianza':'<path d="M12 7.2a5.8 5.8 0 1 0 0 9.6M18 7.2a5.8 5.8 0 1 1-7.5 7.5M12 7.2a5.8 5.8 0 0 1 1.5 7.5M12 7.2A5.8 5.8 0 0 1 18 7.2"/>',
  'h-traicion':'<path d="M12 21 9.5 17V9h5v8ZM7 9h10M12 9V3.5M10.5 3.5h3M3 21h6m6 0h6M5 17l2 2m12-2-2 2"/>',
  'h-muerte':'<path d="M5 12a7 7 0 1 1 14 0v2.5L16 17v4H8v-4l-3-2.5V12Zm6 5 1-2 1 2m-2.5 1v3m3-3v3"/><circle cx="9" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
  'h-victoria':'<path d="M7 3h10v7a5 5 0 0 1-10 0V3Zm0 2H3v3a5 5 0 0 0 4 4.9M17 5h4v3a5 5 0 0 1-4 4.9M12 15v5m-4 1h8"/>',
  'h-perdida':'<path d="M12 20.5 4.7 13C.5 8.4 5.9 3 10 6l2 2 2-2c4.1-3 9.5 2.4 5.3 7L12 20.5Zm0-12.5-2.5 4.5 4.5 1.2-2 6.8"/>',
  'h-giro':'<path d="M20.5 11.5A8.5 8.5 0 1 1 15 4l4 2.5m0-4v4h-4M12 7v5l3 2"/>'
};
const svg=(id,cls='ico')=>`<svg class="${cls}" aria-hidden="true"><use href="#cr-${id}"/></svg>`;
const TIPOS={exploracion:'Exploración',social:'Social',combate:'Combate',misterio:'Misterio',descanso:'Descanso',otra:'Otra'};
const tipoDe=t=>TIPOS[t]?t:'otra';
const colTipo=t=>`var(--cr-t-${tipoDe(t)})`;
const HITOS={revelacion:'Revelación',descubrimiento:'Descubrimiento',alianza:'Alianza',traicion:'Traición',muerte:'Muerte',victoria:'Victoria',perdida:'Pérdida',giro:'Giro'};
const colHito=h=>`var(--cr-h-${h})`;
const orla=()=>`<svg class="cr-orla" viewBox="0 0 90 12" aria-hidden="true"><use href="#cr-i-orla"/></svg>`;

/* ---------- el lector: marcapáginas, leídos y ajuste, por campaña, en la cuenta (PREFS) y en caché local ---------- */
const CR_CACHE='cronica-lector-v1';
const lectorVacio=()=>({pos:null,leidos:[],nuevaPag:false,t:0});
function lectorNorm(o){
  o=o&&typeof o==='object'?o:{};
  const p=o.pos&&typeof o.pos==='object'&&typeof o.pos.bid==='string'?{bid:o.pos.bid.slice(0,200),w:Math.max(0,Math.floor(+o.pos.w)||0)}:null;
  return {pos:p,leidos:Array.isArray(o.leidos)?[...new Set(o.leidos.filter(x=>typeof x==='string'))].slice(-500):[],nuevaPag:!!o.nuevaPag,t:+o.t||0};
}
const campId=()=>{try{return Store.campaigns.active()||'local';}catch{return 'local';}};
function cacheLee(){try{const o=JSON.parse(Store.get(CR_CACHE)||'null');return o&&typeof o==='object'&&!Array.isArray(o)?o:{};}catch{return {};}}
const firmaLector=l=>JSON.stringify({pos:l.pos,leidos:l.leidos,nuevaPag:l.nuevaPag});
let lFirma='';
/* el de la cuenta y el de la caché: manda el más reciente (t). lectorLee solo lee (la estantería lo usa sin abrir el libro) */
function lectorLee(){
  const c=campId(),b=cacheLee()[c];
  let pc=null;try{pc=(lsGet(PREFKEY)||{}).cronica;}catch{}   // lo guardado (lo que trae la sincronización de la cuenta), o lo de esta sesión
  if(!pc||typeof pc!=='object')pc=PREFS&&PREFS.cronica;
  const a=pc&&typeof pc==='object'?pc[c]:null;
  const x=a?lectorNorm(a):null,y=b?lectorNorm(b):null;
  return x&&(!y||x.t>=y.t)?x:y||lectorVacio();
}
function lectorCarga(){const l=lectorLee();lFirma=firmaLector(l);return l;}
function lectorGuarda(){
  if(!L)return;
  const f=firmaLector(L);if(f===lFirma)return;
  lFirma=f;L.t=Date.now();
  const c=campId(),o={pos:L.pos,leidos:L.leidos,nuevaPag:L.nuevaPag,t:L.t};
  try{const k=cacheLee();k[c]=o;Store.set(CR_CACHE,JSON.stringify(k));}catch{}
  let vista=false;try{vista=!!Store.campaigns.vista();}catch{}
  if(vista)return;   // viendo la app como un jugador: no se tocan las preferencias del máster
  try{let pc=(lsGet(PREFKEY)||{}).cronica;if(!pc||typeof pc!=='object')pc=PREFS.cronica;PREFS.cronica={...(pc&&typeof pc==='object'?pc:{}),[c]:o};lsSet(PREFKEY,PREFS);}catch{}
}

/* ---------- el diario del jugador (tanda 5): «Copiar a mi diario» y «Ver en mi diario» ----------
   El diario es el del personaje de campaña del jugador (el mismo criterio que Campaña › Jugar › Diario: gdEsDueno). El máster (vista previa)
   y quien ve la app como un jugador (Store.campaigns.vista()) no copian nada. Con varios personajes, el primero.
   B6: primero el que lleva el uid de la cuenta en «dueno»; si no hay, la cadena de siempre (pjEsMio: diario recibido o es_dueno_diario). */
function crPJ(){
  if(esDM())return null;
  let vista=false;try{vista=!!Store.campaigns.vista();}catch{}
  if(vista)return null;
  try{if(!pjCargado)pjLoad();}catch{}
  let yo='';try{yo=String((SB_USER&&SB_USER.id)||'');}catch{}
  try{return (yo&&PJC.find(f=>f&&f.dueno===yo))||PJC.find(f=>f&&!f.dueno&&f.origen==='campana'&&gdEsDueno(f))||PJC.find(f=>f&&pjEsMio(f))||null;}catch{return null;}
}
/* la entrada del diario que viene de esa sesión (por su «ses» o por su hoja del máster), o null */
function crEntrada(f,ses){
  const d=f&&diaLoad()[f.id];if(!d)return null;
  return d.cap.find(e=>e.ses===ses||e.b.some(b=>b.tipo==='dm'&&b.ses===ses))||null;
}
/* copia un capítulo al diario: la entrada de sesión de siempre (diaSesEntrada) con lo publicado del capítulo, y nada más. No duplica:
   si ya hay una entrada de esa sesión, la devuelve. Si el jugador la había descartado o borrado, deja de estarlo. → {e, nueva} o null */
function crCopiaDiario(id){
  const f=crPJ(),c=M&&M.caps.find(x=>x.id===id);if(!f||!c)return null;
  const ya=crEntrada(f,c.id);if(ya)return {e:ya,nueva:false};
  const d=diaLoad()[f.id]||diaNorm({});
  if(d.cap.length>=DIA_MAXCAP){aviso('Tu diario ya tiene '+DIA_MAXCAP+' entradas, el máximo. Borra alguna para copiar este capítulo.',true);return null;}
  const e=diaSesEntrada({id:c.id,n:c.n,f:{nombre:c.nombre,fecha:c.fecha,x:c.publico,esc:c.escenas.map(x=>({t:x.t,tipo:x.tipo,r:x.r}))}});
  d.cap.push(e);d.desc=d.desc.filter(x=>x!==c.id);
  diaPon(f.id,d);
  return {e:crEntrada(f,c.id)||e,nueva:true};
}
function crVerDiario(id){
  const f=crPJ(),e=f&&crEntrada(f,id);if(!e)return;
  lectorGuarda();gdAbreEntrada(f.id,e.id);
}

/* ---------- estado ---------- */
const V={abierto:false,tapa:false,cinta:'leer',pag:0,q:'',tipos:[],lugares:[],panel:false,masAb:false,tlSel:null,evSel:null,ancla:null,npcPag:0,npcSel:null,tlEsc:'dia',soloEv:false,misAb:false,vistaI:'',vistaD:'',vuelta:''};
let M=null,B=[],L=null,PG={pages:[],firma:'',capPag:{},finPag:{},H:0,W:0};

/* ---------- modelo: lo que entrega scCronica() (CronicaDatos.libro), y nada más ---------- */
function construyeModelo(){
  let D=null;try{D=scCronica();}catch(e){console.warn('scCronica',e);}
  D=D&&typeof D==='object'?D:{};
  const caps=Array.isArray(D.caps)?D.caps:[];
  const eventos=(Array.isArray(D.eventos)?D.eventos:[]).filter(e=>HITOS[e.ev]);
  let mapa=new Set();try{mapa=mapaViajeSesiones();}catch(e){console.warn('mapaViajeSesiones',e);}   // las sesiones con alguna parada en el mapa principal, para quien mira (Consultar mapa, «Cronología»)
  return {mapa,caps,linea:caps,futura:D.futura||null,proximas:Array.isArray(D.proximas)?D.proximas:[],pnj:Array.isArray(D.pnj)?D.pnj:[],
    mis:Array.isArray(D.misiones)?D.misiones:[],limite:D.limite||null,trasfondo:(Array.isArray(D.trasfondo)?D.trasfondo:[]).filter(e=>HITOS[e.ev]),
    ejeEv:eventos.map(e=>({...e,estado:e.anuncio?'anuncio':'pub'})),evBid:{}};
}

/* Markdown ligero → tokens con formato (para poder cortar un párrafo palabra a palabra sin romper el marcado) */
function tokens(linea){
  const out=[],re=/\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|\[\[([^\[\]|\n]{1,120})(?:\|([^\[\]\n]{1,120}))?\]\]/g;
  let last=0,m,pegado=false;
  const mete=(txt,f)=>{for(const p of txt.split(/(\s+)/)){if(!p)continue;if(/^\s+$/.test(p)){pegado=false;continue;}out.push({t:p,f,g:pegado&&out.length>0});pegado=true;}};
  while((m=re.exec(linea))){
    if(m.index>last)mete(linea.slice(last,m.index),'');
    if(m[1])mete(m[1],'b');else if(m[2])mete(m[2],'i');else mete(m[4]||m[3],'l');
    last=re.lastIndex;
  }
  if(last<linea.length)mete(linea.slice(last),'');
  return out;
}
function htmlTokens(tk,w0,w1){
  let h='',f='';
  const abre=x=>x==='b'?'<b>':x==='i'?'<i>':x==='l'?'<span class="cr-wl">':'',cierra=x=>x==='b'?'</b>':x==='i'?'</i>':x==='l'?'</span>':'';
  for(let i=w0;i<w1;i++){const t=tk[i];if(t.f!==f)h+=cierra(f);if(i>w0&&!t.g)h+=' ';if(t.f!==f){h+=abre(t.f);f=t.f;}h+=esc(t.t);}
  return h+cierra(f);
}
const textoTokens=(tk,w0,w1)=>tk.slice(w0,w1).map(t=>t.t).join(' ');
function parrafosMd(txt){
  const out=[];
  for(const raw of String(txt||'').replace(/\r/g,'').split('\n')){
    const l=raw.trim();if(!l)continue;let m;
    if((m=l.match(/^#{1,3}\s+(.+)$/)))out.push({v:'h',tk:tokens(m[1])});
    else if((m=l.match(/^>\s?(.*)$/)))out.push({v:'cita',tk:tokens(m[1])});
    else if((m=l.match(/^[-*]\s+(.*)$/))||(m=l.match(/^\d+[.)]\s+(.*)$/)))out.push({v:'li',tk:tokens(m[1])});
    else if(/^(-{3,}|\*{3,})$/.test(l))continue;
    else out.push({v:'p',tk:tokens(l)});
  }
  return out.filter(p=>p.tk.length);
}
/* el mismo Markdown ligero, ya en HTML (descripciones públicas de PNJ y misiones): todo pasa por esc en htmlTokens; [[enlaces]] quedan en texto */
function mdHtml(txt,cls){
  let h='',li=false;
  for(const p of parrafosMd(txt)){
    const t=htmlTokens(p.tk,0,p.tk.length);
    if(p.v==='li'){if(!li){h+='<ul>';li=true;}h+=`<li>${t}</li>`;continue;}
    if(li){h+='</ul>';li=false;}
    h+=p.v==='h'?`<p class="cr-md-h"><b>${t}</b></p>`:p.v==='cita'?`<blockquote>${t}</blockquote>`:`<p>${t}</p>`;
  }
  if(li)h+='</ul>';
  return h?`<div class="${cls||'cr-md'}">${h}</div>`:'';
}
const textoPlano=txt=>parrafosMd(txt).map(p=>textoTokens(p.tk,0,p.tk.length)).join(' ');
/* los bloques del flujo, en orden de lectura. div = se puede partir por palabras; keep = no puede quedar al pie sin lo que le sigue */
function construyeBloques(){
  const bl=[],EB=M.evBid={};
  bl.push({id:'portadilla',tipo:'portadilla',ses:null});
  if(M.trasfondo.length){
    bl.push({id:'trasf',tipo:'trasf',ses:null,keep:true,nueva:L.nuevaPag});
    for(const e of M.trasfondo){bl.push({id:'ev:'+e.id,tipo:'evs',ses:null,evs:[e]});EB[e.id]='ev:'+e.id;}
  }
  let prev=null,primero=true;
  for(const c of M.linea){
    const pausa=prev?{id:c.id+':pausa',tipo:'pausa',ses:null,de:prev,a:c,keep:true,evs:c.pausaEvs||[]}:null;
    if(pausa)for(const e of pausa.evs)EB[e.id]=pausa.id;
    const nueva=primero||L.nuevaPag;
    if(pausa){pausa.nueva=L.nuevaPag;bl.push(pausa);}
    bl.push({id:c.id+':cab',tipo:'cab',ses:c.id,c,keep:true,nueva:nueva&&!pausa});
    const ps=parrafosMd(c.publico);let letra=true;
    ps.forEach((p,i)=>{
      if(p.v==='h'){bl.push({id:c.id+':h'+i,tipo:'h',ses:c.id,tk:p.tk,keep:true});letra=false;return;}
      if(p.v==='li'){bl.push({id:c.id+':p'+i,tipo:'p',ses:c.id,div:true,v:'li',tk:p.tk});return;}
      bl.push({id:c.id+':p'+i,tipo:'p',ses:c.id,div:true,v:p.v==='cita'?'cita':'res',tk:p.tk,letrina:letra&&p.v==='p',primero:letra||i===0||(ps[i-1]&&ps[i-1].v!=='p')});
      letra=false;
    });
    for(const e of c.evs){const id=c.id+':evs:'+e.id;bl.push({id,tipo:'evs',ses:c.id,evs:[e]});EB[e.id]=id;}   // uno por bloque: así se reparten entre páginas sin dejar hueco
    if(c.escenas.length){
      bl.push({id:c.id+':escs',tipo:'escs',ses:c.id,keep:true,solo:!ps.length});
      c.escenas.forEach((e,j)=>{
        const ej={...e,evs:e.evs||[],ses:c.id,j};
        for(const x of ej.evs)EB[x.id]=c.id+':e'+j;
        const tk=e.r?tokens(e.r):[];
        bl.push({id:c.id+':e'+j,tipo:'esc',ses:c.id,e:ej,keep:!!tk.length});
        if(tk.length)bl.push({id:c.id+':e'+j+'r',tipo:'p',ses:c.id,div:true,v:'relato',e:ej,tk,letrina:!ps.length&&j===0});
      });
    }
    prev=c;primero=false;
  }
  bl.push({id:'final',tipo:'final',ses:null});
  return bl;
}

/* ---------- pintado de un fragmento ---------- */
const leido=id=>!esDM()&&L.leidos.includes(id);
const hayFiltro=()=>V.tipos.length>0||V.lugares.length>0;
const escCoincide=e=>(!V.tipos.length||V.tipos.includes(tipoDe(e.tipo)))&&(!V.lugares.length||V.lugares.includes(e.lugar));
function clsFiltro(b){
  if(!hayFiltro())return '';
  if(b.tipo==='esc'||(b.tipo==='p'&&b.e))return escCoincide(b.e)?' cr-destaca':' cr-atenua';
  if(b.tipo==='p'||b.tipo==='h'||b.tipo==='evs'||(b.tipo==='pausa'&&b.evs.length))return ' cr-atenua';
  return '';
}
function pausaTexto(de,a){
  const dm=de.fm&&a.fm?fmEntre(de.fm,a.fm):null,dr=diasEntre(de.fecha,a.fecha);
  const t=dm===null||dm<0?'Más adelante':dm===0?'Ese mismo día':mayus(enLetra(dm))+(dm===1?' día':' días')+' después';
  const sem=dr!==null?Math.round(dr/7):0,mesa=dr!==null&&dr>21?'La mesa descansó '+enLetra(sem)+' semanas':'';
  return {t,mesa};
}
const sello=h=>`<span class="cr-sello" style="--h:${colHito(h)}">${svg('h-'+h,'')}${HITOS[h]}</span>`;
const htmlEvItem=e=>`<div class="cr-ev-item" style="--h:${colHito(e.ev)}"><span class="cr-nodo cr-nodo-hito" aria-hidden="true">${svg('h-'+e.ev,'')}</span><span class="cr-hito-cinta" aria-hidden="true"></span>
  <p class="cr-ev-cab">${sello(e.ev)}<small>${esc(fmRango(e.fecha,e.fin))}</small></p><p class="cr-ev-tit">${esc(e.nombre)}</p>${e.publico?`<p class="cr-ev-txt">${esc(e.publico)}</p>`:''}</div>`;
function htmlFrag(f){
  const b=f.b,top=f.top?' cr-tope':'';
  switch(b.tipo){
    case 'portadilla':{
      const nEsc=M.caps.reduce((s,c)=>s+c.escenas.length,0),pri=M.caps[0],ult=M.caps[M.caps.length-1];
      const dat=M.caps.length?`${M.caps.length===1?'1 capítulo':M.caps.length+' capítulos'} · ${nEsc===1?'1 escena':nEsc+' escenas'}${pri&&pri.fecha?`<br>del ${esc(fMedia(pri.fecha))} al ${esc(fMedia(ult.fecha))}`:''}`
        :'Aún no hay capítulos: la Crónica empieza cuando el máster publique el resumen de la primera sesión jugada.';
      return `<div class="cr-b cr-portadilla${top}">${svg('i-emblema','cr-pt-emb')}<h2>La Crónica</h2><p>de ${esc(CAMPANA())}</p>${orla()}
        <p>Lo que el grupo ha vivido, contado por el máster sesión a sesión.</p><p class="cr-pt-dat">${dat}</p></div>`;
    }
    case 'pausa':{
      const p=pausaTexto(b.de,b.a);
      const pa=`<p class="cr-pausa-t"><span class="cr-nodo cr-nodo-pausa" aria-hidden="true"></span>${esc(p.t)}${p.mesa?`<small>${esc(p.mesa)}</small>`:''}</p>`;
      if(!b.evs.length)return `<div class="cr-b cr-pausa${top}">${pa}</div>`;
      return `<div class="cr-b cr-pausa con-ev${top}${clsFiltro(b)}">${pa}<p class="cr-mientras">Mientras tanto</p>${b.evs.map(htmlEvItem).join('')}</div>`;
    }
    case 'trasf':return `<p class="cr-b cr-sep-esc cr-trasf${top}">Antes de la Crónica</p>`;
    case 'evs':return `<div class="cr-b cr-evs${top}${clsFiltro(b)}">${b.evs.map(htmlEvItem).join('')}</div>`;
    case 'cab':{
      const c=b.c,et=esDM()?'':leido(c.id)?'<span class="cr-etq leido">Leído</span>':'<span class="cr-etq">Nuevo</span>';
      const pj=crPJ(),dia=!pj?'':crEntrada(pj,c.id)
        ?`<button type="button" class="cr-btn hecho" data-cr="verDiario" data-id="${esc(c.id)}" id="cr-dia-${esc(c.id)}">${svg('i-ok')}Ver en mi diario</button>`
        :`<button type="button" class="cr-btn" data-cr="aDiario" data-id="${esc(c.id)}" id="cr-dia-${esc(c.id)}">${svg('i-pluma')}Copiar a mi diario</button>`,
        map=M.mapa.has(c.id)?`<a class="cr-btn fino" href="#mapa/cronologia:${esc(c.id)}" id="cr-map-${esc(c.id)}">${svg('i-pin')}Ver en el mapa</a>`:'',acc=dia+map;
      return `<header class="cr-b cr-cab${top}" id="cr-cap-${esc(c.id)}" style="--pt:16px"><span class="cr-nodo cr-nodo-cap" aria-hidden="true">${c.n}</span>
        <p class="cr-cab-rot">Sesión ${c.n}${et}</p><h2 class="cr-cab-tit">${esc(c.nombre)}</h2>
        <p class="cr-cab-fechas">${c.fecha?`<span>${svg('i-cal')}<span class="sr">En la mesa: </span>${esc(fLarga(c.fecha))}</span>`:''}${c.fm?`<span>${svg('i-mundo')}<span class="sr">En el mundo: </span>${esc(fmRango(c.fm,c.fmFin))}</span>`:''}</p>${acc?`<div class="cr-cab-acc">${acc}</div>`:''}${orla()}</header>`;
    }
    case 'h':return `<p class="cr-b cr-sub-md${top}${clsFiltro(b)}">${htmlTokens(b.tk,0,b.tk.length)}</p>`;
    case 'escs':return `<p class="cr-b cr-sep-esc${top}">${b.solo?'Lo que pasó, escena a escena':'Escenas de la sesión'}</p>`;
    case 'esc':{
      const e=b.e,t=tipoDe(e.tipo),h=e.evs[0];
      const nodo=h?`<span class="cr-nodo cr-nodo-hito" aria-hidden="true">${svg('h-'+h.ev,'')}</span><span class="cr-hito-cinta" aria-hidden="true"></span>`:`<span class="cr-nodo cr-nodo-esc" aria-hidden="true">${svg('t-'+t,'')}</span>`;
      return `<div class="cr-b cr-esc${h?' cr-con-hito':''}${top}${clsFiltro(b)}" style="--c:${colTipo(t)}${h?';--h:'+colHito(h.ev):''}">${nodo}
        <h3 class="cr-esc-tit">${svg('t-'+t,'')}<span>${esc(e.t)}</span></h3>
        <p class="cr-esc-meta"><span class="cr-tipo">${TIPOS[t]}</span>${e.lugar?`<span>${svg('i-pin')}${esc(e.lugar)}</span>`:''}${e.ok?`<span class="cr-ok">${svg('i-ok')}Resuelta</span>`:''}</p>
        ${e.evs.map(x=>`<p class="cr-esc-ev" style="--h:${colHito(x.ev)}">${sello(x.ev)}<b>${esc(x.nombre)}</b><small>${esc(fmRango(x.fecha,x.fin))}</small></p>`).join('')}</div>`;
    }
    case 'p':{
      const n=b.tk.length,corta=f.w1<n,sigue=f.w0>0;
      const cls=['cr-b','cr-p','cr-'+(b.v==='res'?'res':b.v==='relato'?'relato':b.v==='li'?'li':'cita')];
      if(b.letrina&&!sigue)cls.push('cr-letrina');
      if(b.primero||b.letrina)cls.push('cr-primero');
      if(sigue)cls.push('cr-sigue');
      if(corta)cls.push('cr-corta');
      if(b.v==='li'&&!sigue)cls.push('cr-pri');
      const h=b.e&&b.e.evs[0];
      return `<p class="${cls.join(' ')}${top}${clsFiltro(b)}"${b.e?` style="--c:${colTipo(b.e.tipo)}${h?';--h:'+colHito(h.ev):''}"`:''}>${h?'<span class="cr-hito-cinta" aria-hidden="true"></span>':''}${htmlTokens(b.tk,f.w0,f.w1)}</p>`;
    }
    case 'final':return htmlFinal(top);
    default:return '';
  }
}
function htmlFinal(top){
  const f=M.futura;let tarj;
  if(f&&f.estado==='en curso')tarj=`<span class="cr-encurso">Sesión en curso</span><b>${esc(f.nombre)}</b>El grupo la está jugando ahora mismo. Su capítulo aparecerá aquí cuando el máster publique el resumen.`;
  else if(f&&f.estado==='en pausa')tarj=`<span class="cr-encurso">Sesión en pausa</span><b>${esc(f.nombre)}</b>El grupo ha parado un momento. Su capítulo aparecerá aquí cuando el máster publique el resumen.`;
  else if(f)tarj=`Próxima sesión · ${esc(cuentaAtras(f))}<b>${esc(f.nombre)}</b>${esc(conHora(mayus(fLarga(f.fecha)),f))}`;
  else tarj=`<b>Fin de lo escrito</b>El máster aún no ha fijado la próxima sesión.`;
  const ult=M.caps[M.caps.length-1];
  return `<div class="cr-b cr-final${top}"><span class="cr-nodo cr-nodo-fin" aria-hidden="true"></span>${orla()}<h2>Continuará…</h2>
    <div class="cr-fin-tarj">${tarj}</div>
    <p class="cr-fin-nota">${ult?`Has llegado al final de la sesión ${ult.n}. `:''}La Crónica crece cada vez que el máster publica un resumen.</p>
    <div class="cr-fila-acc"><button type="button" class="cr-btn" data-cr="cinta" data-k="proximas" id="cr-finProx">${svg('i-cal')}${M.proximas.length>1?'Ver las '+M.proximas.length+' próximas':'Próximas sesiones'}</button><button type="button" class="cr-btn fino" data-cr="cinta" data-k="indice">${svg('i-indice')}Índice</button></div></div>`;
}
const textoBloque=(b,f)=>{
  switch(b.tipo){
    case 'cab':return b.c.nombre;
    case 'esc':return b.e.t+' '+(b.e.lugar||'')+' '+TIPOS[tipoDe(b.e.tipo)]+' '+b.e.evs.map(x=>x.nombre+' '+HITOS[x.ev]).join(' ');
    case 'evs':case 'pausa':return (b.evs||[]).map(x=>x.nombre+' '+HITOS[x.ev]+' '+x.publico).join(' ');
    case 'p':case 'h':return textoTokens(b.tk,f?f.w0:0,f?f.w1:b.tk.length);
    default:return '';
  }
};

/* las palabras de un párrafo ya pintado (htmlTokens desde la palabra w0): los nodos de texto y en qué letra empieza y acaba cada una */
function letras(el,tk,w0){
  const nodos=[],tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let t=0;
  while(tw.nextNode()){const x=tw.currentNode;if(!x.length)continue;nodos.push({x,ini:t});t+=x.length;}
  const ini=[],fin=[];t=0;
  for(let i=w0;i<tk.length;i++){if(i>w0&&!tk[i].g)t++;ini.push(t);t+=tk[i].t.length;fin.push(t);}
  const nodo=o=>{let a=0,b=nodos.length-1;while(a<b){const m=(a+b+1)>>1;if(nodos[m].ini<=o)a=m;else b=m-1;}return nodos[a];};
  return {nodos,ini,fin,nodo};
}
/* lo que ocuparía el párrafo cortado tras la palabra w (sin volver a pintarlo): hasta la línea donde acaba esa palabra */
function altoHasta(el,tk,w0){
  const {ini,fin,nodo}=letras(el,tk,w0),cs=getComputedStyle(el),z=el.currentCSSZoom||1,arriba=el.getBoundingClientRect().top,r=document.createRange();
  const linea=(parseFloat(cs.lineHeight)||26)*z,pie=(parseFloat(cs.paddingBottom)||0)*z;let letrina=0;
  if(el.classList.contains('cr-letrina')){const l=getComputedStyle(el,'::first-letter');letrina=((parseFloat(cs.paddingTop)||0)+(parseFloat(l.lineHeight)||0)+(parseFloat(l.paddingTop)||0)+(parseFloat(l.paddingBottom)||0))*z+pie;}
  return w=>{
    const k=w-w0-1,a=nodo(ini[k]);r.setStart(a.x,ini[k]-a.ini);r.setEnd(a.x,fin[k]-a.ini);
    const cs=r.getClientRects(),c=cs[cs.length-1];
    return c?Math.max(letrina,(c.top+c.bottom)/2+linea/2-arriba+pie):Infinity;
  };
}
/* quita del principio del párrafo las palabras de la a hasta la b (sin incluirla): solo cambia el texto, los elementos se quedan */
function quitaPalabras(el,tk,a,b){
  const {nodos,ini}=letras(el,tk,a),corte=ini[b-a];
  for(const {x,ini:i} of nodos){if(i>=corte)break;x.deleteData(0,Math.min(x.length,corte-i));}
}
/* ---------- paginación real (como el prototipo): medidor invisible con el ancho y la letra de la página; un párrafo que no cabe se parte por
   palabras (búsqueda binaria sobre sus líneas) con al menos dos líneas en cada página; las cabeceras («keep») no se quedan solas al pie ---------- */
function pagina(){
  const cuerpo=q('#cr-cIzq'),med=q('#cr-medidor');if(!cuerpo||!med)return false;
  const r=cuerpo.getBoundingClientRect(),H=Math.floor(r.height)-2,W=Math.floor(r.width);   // la caja, no clientWidth: en las cintas con scroll la barra lo cambiaría
  if(H<120||W<120)return false;
  const firma=W+'x'+H+'|'+(esDM()?'dm':'j')+'|'+L.nuevaPag+'|'+B.length+'|'+(crPJ()?'d':'')+'|'+M.caps.filter(c=>M.mapa.has(c.id)).map(c=>c.n).join('.');   // d: las cabeceras llevan el botón del diario; el resto, las que llevan «Ver en el mapa»
  if(firma===PG.firma)return false;
  med.style.width=W+'px';
  for(const el of [med,cuerpo,q('#cr-cDer')])if(el)el.style.setProperty('--cr-h',H+'px');
  /* todo se mide de una vez: insertar un fragmento obliga a recalcular los estilos de la página (unos 6 ms cada uno), y con decenas de capítulos
     eran miles. Cada bloque entra en tres versiones (normal, al principio de una página y, si se parte, la continuación); después solo se lee,
     y a la continuación se le quitan las palabras ya colocadas sin tocar sus elementos */
  const piezas=['<p class="cr-b cr-p cr-res">x</p>'],mete=f=>piezas.push(htmlFrag(f))-1;
  const sitio=B.map(b=>{const n=b.tk?b.tk.length:0;return [mete({b,w0:0,w1:n,top:false}),mete({b,w0:0,w1:n,top:true}),b.div&&n>1?mete({b,w0:1,w1:n,top:true}):0];});
  med.innerHTML=piezas.map(h=>'<div>'+h+'</div>').join('');
  const els=[...med.children].map(d=>d.firstElementChild);
  const lh=parseFloat(getComputedStyle(els[0]).lineHeight)||26;
  const altoEl=el=>el?el.getBoundingClientRect().height:0;
  const alto=(i,top)=>altoEl(els[sitio[i][top?1:0]]);
  const ptDe=i=>{const el=els[sitio[i][0]];return el?parseFloat(getComputedStyle(el).paddingTop)||0:0;};
  const minimo=(i,top,prof=0)=>{const b=B[i];if(!b)return 0;if(b.div)return Math.min(alto(i,top),(top?0:ptDe(i))+2*lh+1);return alto(i,top)+(b.keep&&prof<6?minimo(i+1,false,prof+1):0);};
  const pages=[];let cur=[],used=0;
  const cierra=()=>{if(cur.length){pages.push(cur);cur=[];used=0;}};
  for(let i=0;i<B.length;i++){
    const b=B[i];
    if(b.nueva&&cur.length)cierra();
    if(cur.length&&used+minimo(i,false)>H)cierra();
    if(!b.div){const h=alto(i,!cur.length);cur.push({b,w0:0,w1:0,top:!cur.length});used+=h;if(b.tipo==='portadilla')cierra();continue;}
    const n=b.tk.length;let w0=0,quitadas=1,guarda=0;
    while(w0<n&&guarda++<400){
      const top=!cur.length,el=els[sitio[i][w0?2:top?1:0]];
      if(w0>quitadas){quitaPalabras(el,b.tk,quitadas,w0);quitadas=w0;}
      const hAll=altoEl(el);
      if(used+hAll<=H){cur.push({b,w0,w1:n,top});used+=hAll;break;}
      const rem=H-used,hasta=altoHasta(el,b.tk,w0);let lo=w0+1,hi=n-1,best=w0;
      while(lo<=hi){const mid=(lo+hi)>>1;if(hasta(mid)<=rem){best=mid;lo=mid+1;}else hi=mid-1;}
      const pt=top?0:ptDe(i),dosLineas=best>w0&&hasta(best)-pt>=2*lh-2;
      if(!dosLineas){if(cur.length){cierra();continue;}best=Math.max(best,w0+1);}   // página vacía y no cabe ni una línea: se fuerza
      cur.push({b,w0,w1:best,top});cierra();w0=best;
    }
  }
  cierra();med.innerHTML='';
  const capPag={},finPag={};
  pages.forEach((pg,p)=>pg.forEach(f=>{if(f.b.ses){if(!(f.b.ses in capPag)&&f.b.tipo==='cab')capPag[f.b.ses]=p;finPag[f.b.ses]=p;}}));
  PG={pages,firma,capPag,finPag,H,W};
  return true;
}
const anclaDe=p=>{const f=(PG.pages[p]||[])[0];return f?{bid:f.b.id,w:f.w0}:null;};
function pagDeAncla(a){
  if(!a)return 0;
  for(let p=0;p<PG.pages.length;p++)for(const f of PG.pages[p])if(f.b.id===a.bid&&(!f.b.div||(a.w>=f.w0&&a.w<Math.max(f.w1,f.w0+1))))return p;
  const ses=String(a.bid).split(':')[0];
  return ses in PG.capPag?PG.capPag[ses]:0;
}
const alinea=p=>dos()?p-(p%2):p;
const capDePag=p=>{let c=null;for(let i=0;i<=p&&i<PG.pages.length;i++)for(const f of PG.pages[i]){if(f.b.tipo==='cab')c=f.b.c;if(f.b.tipo==='final'&&f.top)c=null;}return c;};   // «Continuará…» solo manda si tiene la página para él
function repagina(ancla){
  const a=ancla||V.ancla||(PG.pages.length?anclaDe(V.pag):null);
  if(pagina())V.pag=alinea(pagDeAncla(a));
  V.pag=alinea(Math.min(V.pag,Math.max(0,PG.pages.length-1)));
}

/* ---------- coincidencias (búsqueda y filtros): resaltan y atenúan, nunca quitan texto ---------- */
const qNorm=()=>norm(V.q.trim());
function fragCoincide(f){
  const qq=qNorm(),b=f.b;
  const okQ=!qq||norm(textoBloque(b,f)).includes(qq),okF=!hayFiltro()||((b.tipo==='esc'||(b.tipo==='p'&&b.e))&&escCoincide(b.e));
  if(!qq&&!hayFiltro())return false;
  if(qq&&hayFiltro())return okQ&&okF&&!!b.e;
  return qq?okQ&&!!textoBloque(b,f):okF;
}
const paginasCoinc=()=>(qNorm()||hayFiltro())?PG.pages.map((pg,i)=>pg.some(fragCoincide)?i:-1).filter(i=>i>=0):[];
function marcaBusqueda(root){
  const qq=qNorm();if(!qq)return;
  const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest('button, .cr-nodo, svg')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
  const nodos=[];while(tw.nextNode())nodos.push(tw.currentNode);
  for(const n of nodos){
    const s=n.nodeValue;let nn='';const mapa=[];
    for(let i=0;i<s.length;i++){for(const ch of norm(s[i])){nn+=ch;mapa.push(i);}}
    let k=nn.indexOf(qq);if(k<0)continue;
    const frag=document.createDocumentFragment();let ult=0;
    while(k>=0){const ini=mapa[k],fin=mapa[k+qq.length-1]+1;frag.append(s.slice(ult,ini));const m=document.createElement('mark');m.className='cr-m';m.textContent=s.slice(ini,fin);frag.append(m);ult=fin;k=nn.indexOf(qq,k+qq.length);}
    frag.append(s.slice(ult));n.replaceWith(frag);
  }
}

/* ---------- pintado general ---------- */
function render(){
  if(!V.abierto||!M||V.tapa)return;   // con la portada cerrada no se pinta ni se pagina (el libro está oculto: mediría cero)
  q('#cr-libro').dataset.cinta=V.cinta;
  pintaBarra();pintaCintas();pintaPanel();
  const cI=q('#cr-cIzq'),cD=q('#cr-cDer');
  for(const c of [cI,cD])c.className='cr-cuerpo cr-flujo';
  if(V.cinta==='leer')pintaLectura();
  else if(V.cinta==='indice')pintaIndice();
  else if(V.cinta==='tiempo')pintaTiempo();
  else if(V.cinta==='pnj')pintaPNJ();
  else if(V.cinta==='proximas')pintaProximas();
  else if(V.cinta==='eventos')pintaEventos();
  else pintaMisiones();
  pintaCoinc();
  /* al cambiar de cinta o de vista, las páginas con scroll vuelven arriba */
  const vI=V.cinta+'|'+V.tlEsc+'|'+V.soloEv+'|'+(V.npcSel||'')+'|'+(dos()?'':V.evSel||''),vD=V.cinta+'|'+(V.npcSel||'');
  if(vI!==V.vistaI){cI.scrollTop=0;V.vistaI=vI;}
  if(vD!==V.vistaD){cD.scrollTop=0;V.vistaD=vD;}
}
function progreso(){
  const leidos=M.caps.filter(c=>leido(c.id)),hasta=leidos.reduce((m,c)=>Math.max(m,c.n),0),nuevos=esDM()?0:M.caps.length-leidos.length;
  return {hasta,total:M.caps.length,nuevos,pct:M.caps.length?Math.round(leidos.length/M.caps.length*100):0};
}
const txtProg=pr=>!pr.total?'Aún no hay capítulos publicados':pr.hasta?`Has leído hasta la sesión ${pr.hasta} de ${pr.total}`:`Aún no has empezado: ${pr.total===1?'1 capítulo':pr.total+' capítulos'}`;
function txtPos(){
  if(!L.pos)return 'desde el principio';
  const c=M.caps.find(x=>x.id===String(L.pos.bid).split(':')[0]);
  return c?`sesión ${c.n}, «${c.nombre}»`:'donde lo dejaste';
}
function pintaBarra(){
  const pr=progreso();
  q('#cr-bProg').textContent=esDM()?`Vista previa · ${M.caps.length===1?'1 capítulo publicado':M.caps.length+' capítulos publicados'}`:txtProg(pr)+(pr.nuevos?` · ${pr.nuevos} sin leer`:'');
  q('#cr-bCamp').textContent='· '+CAMPANA();
  const dm=q('#cr-bDm');dm.hidden=!esDM();dm.textContent='Vista previa: lo que ven tus jugadores';
  const nF=V.tipos.length+V.lugares.length+(V.q.trim()?1:0),nf=q('#cr-nFiltros');
  nf.hidden=!nF;nf.textContent=nF;
  q('#cr-btnFiltros').setAttribute('aria-expanded',String(V.panel));
  const qi=q('#cr-q');if(document.activeElement!==qi)qi.value=V.q;
  q('#cr-btnSeguir').hidden=!L.pos;
}
/* las cintas, por PRIORIDAD: si no caben, las últimas pasan a «Más» (menú). Añadir una cinta = una fila aquí y su función de pintado.
   Caben: desde 900 px, las que da el alto del libro (46 px + 10 de separación); de 560 a 899, seis en fila; hasta 559, cuatro y «Más» */
const CINTAS=[['leer','Leer','var(--cr-cinta-leer)','i-libro'],['proximas','Próximas','var(--cr-cinta-prox)','i-cal'],['misiones','Misiones','var(--cr-cinta-mis)','i-bandera'],['pnj','PNJ','var(--cr-cinta-pnj)','i-retrato'],
  ['indice','Índice','var(--cr-cinta-indice)','i-indice'],['tiempo','Línea del tiempo','var(--cr-cinta-tiempo)','i-hilo'],['eventos','Eventos','var(--cr-cinta-ev)','h-revelacion']];
const CINTAS_K=CINTAS.map(c=>c[0]);
const CORTA={tiempo:'Tiempo'};
const CR_HERR=270;   // la plaquita de herramientas bajo las cintas (.cr-barra desde 900 px)
function cintasCaben(){
  let max;
  if(dos()){const h=q('#cr-libro').clientHeight;max=Math.max(3,Math.floor((h-40-CR_HERR+10)/56));}
  else max=estrecho.matches?5:6;
  return CINTAS.length<=max?{vis:CINTAS,mas:[]}:{vis:CINTAS.slice(0,max-1),mas:CINTAS.slice(max-1)};
}
const misPendiente=m=>!m.cerrada&&!['completada','fallida'].includes(m.estado);   // sin verobj no hay estado: cuenta como en curso
function marcaCinta(k){
  const pr=progreso(),nMis=M.mis.filter(misPendiente).length,p0=M.proximas[0];
  if(k==='indice'&&pr.nuevos)return `<small aria-label="${pr.nuevos===1?'1 capítulo nuevo':pr.nuevos+' capítulos nuevos'}">${pr.nuevos}</small>`;
  if(k==='misiones'&&nMis)return `<small aria-label="${nMis===1?'1 misión pendiente':nMis+' misiones pendientes'}">${nMis}</small>`;
  if(k==='proximas'&&p0&&(abierta(p0)||p0.fecha===HOY()))return `<small>${p0.estado==='en curso'?'Ahora':p0.estado==='en pausa'?'En pausa':'Hoy'}</small>`;
  return '';
}
function pintaCintas(){
  const {vis,mas}=cintasCaben(),enMas=mas.some(c=>c[0]===V.cinta),selMas=enMas?mas.find(c=>c[0]===V.cinta):null;
  q('#cr-cintas').innerHTML=vis.map(([k,l,c,ic])=>`<button type="button" class="cr-cinta lgu" role="tab" id="cr-tc-${k}" aria-controls="cr-pliego" aria-selected="${k===V.cinta}" tabindex="${k===V.cinta?0:-1}" data-cr="cinta" data-k="${k}" style="--tela:${c}"><span class="cr-tela">${svg(ic,'')}<span class="cr-l-largo">${l}</span><span class="cr-l-corto" aria-hidden="true">${CORTA[k]||l}</span>${marcaCinta(k)}</span></button>`).join('')
    +(mas.length?`<button type="button" class="cr-cinta cr-mas lgu" role="tab" id="cr-tc-mas" aria-haspopup="menu" aria-expanded="${!!V.masAb}" aria-controls="cr-menuMas" aria-selected="${enMas}" tabindex="${enMas?0:-1}" data-cr="cinta" data-k="mas" style="--tela:${selMas?selMas[2]:'var(--cr-cinta-mas)'}"><span class="cr-tela"><span>${selMas?(CORTA[selMas[0]]||selMas[1]):'Más'} ▾</span>${mas.map(c=>marcaCinta(c[0])).find(Boolean)&&!enMas?'<small aria-hidden="true">•</small>':''}</span><span class="sr">: ${mas.map(c=>c[1]).join(', ')}</span></button>`:'');
  const mn=q('#cr-menuMas');
  mn.hidden=!(V.masAb&&mas.length);
  mn.innerHTML=mas.map(([k,l,c,ic])=>`<button type="button" role="menuitem" class="cr-mi" data-cr="cinta" data-k="${k}" style="--tela:${c}"${k===V.cinta?' aria-current="true"':''}>${svg(ic)}<span>${l}</span>${marcaCinta(k)}</button>`).join('');
  q('#cr-pliego').setAttribute('aria-labelledby',enMas?'cr-tc-mas':'cr-tc-'+V.cinta);
}
function pintaPanel(){
  const pn=q('#cr-panel');pn.hidden=!V.panel;if(!V.panel)return;
  const cuenta={},lug={};
  for(const c of M.caps)for(const e of c.escenas){const t=tipoDe(e.tipo);cuenta[t]=(cuenta[t]||0)+1;if(e.lugar)lug[e.lugar]=(lug[e.lugar]||0)+1;}
  const nc=paginasCoinc().length,tipos=Object.keys(TIPOS).filter(t=>cuenta[t]),lugs=Object.keys(lug).sort((a,b)=>a.localeCompare(b,'es'));
  pn.innerHTML=`<label class="cr-busca cr-solo-movil-b"><span class="sr">Buscar en la Crónica</span>${svg('i-lupa','')}<input type="search" id="cr-q2" data-crc="q" placeholder="Buscar en la Crónica" value="${esc(V.q)}" autocomplete="off" enterkeyhint="search"></label>
    <h2 id="cr-hTipos">Tipo de escena</h2>
    ${tipos.length?`<div class="cr-chips" role="group" aria-labelledby="cr-hTipos">${tipos.map(t=>`<button type="button" class="cr-chip" style="--c:${colTipo(t)}" data-cr="fTipo" data-k="${t}" id="cr-ft-${t}" aria-pressed="${V.tipos.includes(t)}">${svg('t-'+t,'')}${TIPOS[t]} <small>${cuenta[t]}</small></button>`).join('')}</div>`:'<p>Aún no hay escenas publicadas.</p>'}
    <h2 id="cr-hLug">Lugar</h2>
    ${lugs.length?`<div class="cr-chips" role="group" aria-labelledby="cr-hLug">${lugs.map((l,i)=>`<button type="button" class="cr-chip" style="--c:var(--cr-plata)" data-cr="fLugar" data-k="${esc(l)}" id="cr-fl-${i}" aria-pressed="${V.lugares.includes(l)}">${svg('i-pin','')}${esc(l)} <small>${lug[l]}</small></button>`).join('')}</div>`:'<p>Ninguna escena publicada dice dónde ocurre.</p>'}
    <p>Lo que filtras se resalta en el texto y el resto se atenúa: la Crónica se sigue leyendo entera.${(hayFiltro()||V.q.trim())?` <b>${nc?(nc===1?'Aparece en 1 página.':`Aparece en ${nc} páginas.`):'No aparece en ninguna página.'}</b>`:''}</p>
    <div class="cr-panel-pie"><button type="button" class="cr-btn fino" data-cr="quitaFiltros" id="cr-btnQuita"${hayFiltro()||V.q.trim()?'':' aria-disabled="true"'}>Quitar filtros</button><button type="button" class="cr-btn" data-cr="panel" id="cr-btnPanelOk">Listo</button></div>`;
  pn.querySelector('.cr-solo-movil-b').hidden=dos();
}
function pintaCoinc(){
  const el=q('#cr-coinc'),act=V.cinta==='leer'&&(V.q.trim()||hayFiltro());
  if(!act){el.hidden=true;el.innerHTML='';return;}
  const ps=paginasCoinc(),vis=visibles(),k=ps.findIndex(p=>vis.includes(p));
  el.hidden=false;
  el.innerHTML=ps.length
    ?`<button type="button" class="cr-btn" data-cr="coincAnt" id="cr-coAnt" aria-label="Coincidencia anterior">‹</button><span>${k>=0?`Página ${k+1} de ${ps.length} con coincidencias`:`${ps.length===1?'1 página':ps.length+' páginas'} con coincidencias`}</span><button type="button" class="cr-btn" data-cr="coincSig" id="cr-coSig" aria-label="Siguiente coincidencia">›</button><button type="button" class="cr-btn" data-cr="quitaFiltros" aria-label="Quitar filtros y búsqueda">${svg('i-cerrar')}</button>`
    :`<span>Sin coincidencias</span><button type="button" class="cr-btn" data-cr="quitaFiltros" aria-label="Quitar filtros y búsqueda">${svg('i-cerrar')}</button>`;
}
/* las dos páginas o la única (estrecho): cabecera, cuerpo y pie */
function pon(izq,der,o){
  const cI=q('#cr-cIzq'),cD=q('#cr-cDer');
  if(o.scroll){cI.classList.add('cr-scroll');cD.classList.add('cr-scroll');}
  cI.innerHTML=izq;cD.innerHTML=dos()?der:'';
  q('#cr-hIzq').innerHTML=o.hI||'';q('#cr-hDer').innerHTML=dos()?o.hD||'':'';
  q('#cr-fIzq').innerHTML=o.fI||'<span class="cr-centro"></span>';q('#cr-fDer').innerHTML=dos()?o.fD||'<span class="cr-centro"></span>':'';
  q('#cr-pagIzq').setAttribute('aria-label',o.aI||'Página izquierda');q('#cr-pagDer').setAttribute('aria-label',o.aD||'Página derecha');
}
const btnLeer=()=>`<span class="cr-centro"></span><button type="button" class="cr-btn" data-cr="cinta" data-k="leer" id="cr-fSeguirLeer">${svg('i-libro')}Leer</button>`;

/* —— Leer —— */
const visibles=()=>dos()?[V.pag,V.pag+1].filter(p=>p<PG.pages.length):[V.pag];
function pintaLectura(){
  repagina();
  const total=PG.pages.length,pI=V.pag,pD=V.pag+1;
  const cuerpoDe=(el,p)=>{
    const pg=PG.pages[p];el.classList.add('cr-lee');
    if(!pg){el.classList.add('cr-vacia');el.innerHTML=`<div class="cr-blanca">${orla()}</div>`;return;}
    if(pg.some(f=>f.b.tipo==='final'))el.classList.add('cr-fin');
    el.innerHTML=pg.map(htmlFrag).join('');
    marcaBusqueda(el);
  };
  const cab=p=>{const c=capDePag(p);return c?`<span>Sesión ${c.n} · ${esc(c.nombre)}</span>`:`<span>La Crónica · ${esc(CAMPANA())}</span>`;};
  const ant=`<button type="button" class="cr-btn cr-pasa" data-cr="ant" id="cr-btnAnt" aria-label="Página anterior" aria-keyshortcuts="ArrowLeft PageUp"${V.pag<=0?' aria-disabled="true"':''}>‹</button>`;
  const sigDis=dos()?pD>=total-1:pI>=total-1;
  const sig=`<button type="button" class="cr-btn cr-pasa" data-cr="sig" id="cr-btnSig" aria-label="Página siguiente" aria-keyshortcuts="ArrowRight PageDown"${sigDis?' aria-disabled="true"':''}>›</button>`;
  cuerpoDe(q('#cr-cIzq'),pI);
  if(dos()){
    q('#cr-hIzq').innerHTML=`<span>La Crónica · ${esc(CAMPANA())}</span>`;
    q('#cr-hDer').innerHTML=cab(pD<total?pD:pI);
    cuerpoDe(q('#cr-cDer'),pD);
    q('#cr-fIzq').innerHTML=`${ant}<span class="cr-centro"></span><span class="cr-folio">${pI+1}</span>`;
    q('#cr-fDer').innerHTML=`<span class="cr-folio">${pD<total?pD+1:''}</span><span class="cr-centro">${pD<total?`de ${total}`:''}</span>${sig}`;
    q('#cr-pagIzq').setAttribute('aria-label',`Página ${pI+1} de ${total}`);
    q('#cr-pagDer').setAttribute('aria-label',pD<total?`Página ${pD+1} de ${total}`:'Página en blanco');
  }else{
    q('#cr-cDer').innerHTML='';q('#cr-hDer').innerHTML='';q('#cr-fDer').innerHTML='';
    q('#cr-hIzq').innerHTML=cab(pI);
    q('#cr-fIzq').innerHTML=`${ant}<span class="cr-centro"><span class="cr-folio">${pI+1}</span> de ${total}</span>${sig}`;
    q('#cr-pagIzq').setAttribute('aria-label',`Página ${pI+1} de ${total}`);
  }
  marcaLeidos();
}
/* un capítulo queda leído cuando su última página ha estado a la vista; el marcapáginas guarda la primera página visible */
function marcaLeidos(){
  const vis=visibles();let cambia=false;
  if(!esDM())for(const c of M.caps)if(!L.leidos.includes(c.id)&&vis.includes(PG.finPag[c.id])){L.leidos.push(c.id);cambia=true;}
  const a=V.ancla&&vis.includes(alinea(pagDeAncla(V.ancla)))?V.ancla:anclaDe(V.pag);if(a)L.pos={bid:a.bid,w:a.w};
  lectorGuarda();
  if(cambia){pintaCintas();pintaBarra();}
}

/* —— Índice —— */
function filaCap(c){
  return `<li><button type="button" class="cr-fila" data-cr="irCap" data-id="${esc(c.id)}" id="cr-fi-${esc(c.id)}"><span class="cr-num" aria-hidden="true">${c.n}</span><span class="cr-fcu"><b><span class="sr">Sesión ${c.n}: </span>${esc(c.nombre)}</b><small>${esc(fCorta(c.fecha))}${c.fm?' · '+esc(fmTexto(c.fm)):''}</small></span>
    <span class="cr-fder">${esDM()?'':leido(c.id)?'<span class="cr-est-leido">✓ Leído</span>':'<span class="cr-est-nuevo">Nuevo</span>'}<span>pág. ${(PG.capPag[c.id]??0)+1}</span></span></button></li>`;
}
function filaFutura(){
  const f=M.futura;
  if(!f)return `<li><div class="cr-fila futura"><span class="cr-num" aria-hidden="true">…</span><span class="cr-fcu"><b>Continuará…</b><small>Sin próxima sesión programada</small></span><span class="cr-fder"></span></div></li>`;
  return `<li><button type="button" class="cr-fila futura" data-cr="irFinal" id="cr-fi-futura"><span class="cr-num" aria-hidden="true">…</span><span class="cr-fcu"><b>${esc(f.nombre)}</b><small>${f.estado==='en curso'?'En curso ahora':'Próxima: '+esc(conHora(fCorta(f.fecha),f))}</small></span><span class="cr-fder"><span>${f.estado==='en curso'?'En curso':'Próxima'}</span><span>pág. ${PG.pages.length}</span></span></button></li>`;
}
function pintaIndice(){
  repagina();
  const pr=progreso(),verViaje=M.caps.some(c=>M.mapa.has(c.id))?`<a class="cr-btn fino" href="#mapa/cronologia" id="cr-idxViaje">${svg('i-pin')}Ver el viaje en el mapa</a>`:'';
  const prog=esDM()
    ?`<div class="cr-tarj"><p class="cr-grande">Vista previa del máster</p><p>Ves exactamente lo que leen tus jugadores: solo lo publicado. Las sesiones jugadas sin resumen ni escenas publicadas no aparecen, y su número no cuenta. Los fragmentos reservados a algunos jugadores salen aquí marcados con quién los ve. Se prepara y se publica en el libro de campaña.</p>
       <div class="cr-fila-acc"><a class="cr-btn" href="#campana/sesion" id="cr-idxCamp">Ir al libro de campaña</a>${verViaje}</div></div>`
    :`<div class="cr-tarj"><p class="cr-grande">${esc(txtProg(pr))}</p><div class="cr-progreso" role="img" aria-label="${pr.pct} % de la Crónica leído"><i style="width:${pr.pct}%"></i></div>
       <p>${pr.total?pr.nuevos?`<b>${pr.nuevos===1?'1 capítulo nuevo':pr.nuevos+' capítulos nuevos'}</b> sin leer.`:'Estás al día.':'Cuando el máster publique la primera sesión, aparecerá aquí.'} Tu marcapáginas está ${L.pos?'en la '+esc(txtPos()):'al principio'}; se guarda en tu cuenta y te sigue en cualquier dispositivo.</p>
       <div class="cr-fila-acc"><button type="button" class="cr-btn plata" data-cr="seguir" id="cr-idxSeguir">${svg('i-marcador')}Continuar donde lo dejé</button>${verViaje}</div></div>
     <p class="cr-nota-p" id="cr-idxDiario">${crPJ()?'<b>Con tu diario:</b> cada capítulo se puede copiar a tu diario con «Copiar a mi diario». En el diario, la hoja del máster lleva «Leer en la Crónica», que abre este libro en ese capítulo.'
       :'<b>Tu diario:</b> para copiar capítulos a tu diario necesitas un personaje tuyo en esta campaña. Cuando lo tengas, cada capítulo llevará «Copiar a mi diario».'}</p>`;
  const ajustes=`<h3 class="cr-sec">Ajustes de lectura</h3>
    <label class="cr-interruptor"><input type="checkbox" role="switch" id="cr-ajNueva" data-crc="nuevaPag"${L.nuevaPag?' checked':''}><span class="cr-pista" aria-hidden="true"></span><span>Cada capítulo empieza en página nueva<small>Si está apagado, el texto sigue sin cortes de una sesión a la siguiente.</small></span></label>
    ${esDM()?'':`<div class="cr-fila-acc" style="margin-top:6px"><button type="button" class="cr-btn fino" data-cr="todoLeido" id="cr-ajTodo">Marcar todo como leído</button><button type="button" class="cr-btn fino" data-cr="olvidar" id="cr-ajOlvida">Empezar de cero</button></div>`}`;
  const lista=`${M.caps.length?'':'<p class="cr-vacio">Aún no hay capítulos publicados.</p>'}<ol class="cr-lista">${M.caps.map(filaCap).join('')}${filaFutura()}</ol>`;
  const cabI=`<p class="cr-rotulo">La Crónica · ${esc(CAMPANA())}</p><h2 class="cr-titulo" id="cr-tIndice" tabindex="-1">Índice</h2>`;
  if(dos())pon(cabI+prog+ajustes,`<p class="cr-rotulo">${M.caps.length===1?'1 capítulo':M.caps.length+' capítulos'}</p><h2 class="cr-titulo">Capítulos</h2>`+lista,{scroll:true,hI:'<span>Índice</span>',hD:'<span>Capítulos</span>',fD:btnLeer(),aI:'Índice',aD:'Capítulos'});
  else pon(cabI+prog+`<h3 class="cr-sec">Capítulos</h3>`+lista+ajustes,'',{scroll:true,hI:'<span>Índice</span>',fI:btnLeer(),aI:'Índice'});
}

/* —— Línea del tiempo: el eje del calendario del mundo (la lectura sigue en orden de sesiones) —— */
const ESCALAS=[['anio','Años'],['mes','Meses'],['dia','Días']];
const finDe=x=>x.k==='ses'?(x.s.fmFin||x.f):(x.e.fin||x.f);
/* sesiones y eventos colocados por su fecha del mundo; los de una sesión (vinculados o dentro de sus fechas) cuelgan de ella */
function ejeDatos(){
  const ses=M.linea.filter(s=>s.fm),cuelga=new Map(ses.map(s=>[s.id,[]])),sueltos=[];
  for(const e of M.ejeEv){
    const s=ses.find(x=>e.sesion?e.sesion===x.id:(!e.anuncio&&fmCmp(x.fm,e.fecha)<=0&&fmCmp(e.fecha,x.fmFin||x.fm)<=0));
    if(s)cuelga.get(s.id).push(e);else sueltos.push(e);
  }
  for(const l of cuelga.values())l.sort((a,b)=>fmCmp(a.fecha,b.fecha));
  const orden=(a,b)=>fmCmp(a.f,b.f)||(a.k==='ses'?-1:1)-(b.k==='ses'?-1:1);
  if(V.soloEv){
    const todos=[];
    for(const s of ses)for(const e of cuelga.get(s.id))todos.push({k:'ev',f:e.fecha,e,ses:s});
    for(const e of sueltos)todos.push({k:'ev',f:e.fecha,e});
    return todos.sort(orden);
  }
  return [...ses.map(s=>({k:'ses',f:s.fm,s,evs:cuelga.get(s.id)})),...sueltos.map(e=>({k:'ev',f:e.fecha,e}))].sort(orden);
}
function liEv(e,ses,pref='tl'){
  const salta=!!M.evBid[e.id],sel=pref==='tl'?V.tlSel:V.evSel;
  const sesL=ses?' · sesión '+ses.n:'';
  return `<li><button type="button" class="cr-tl-hito${e.anuncio?' anuncio':''}" data-cr="tlEv" data-id="${esc(e.id)}" id="cr-${pref}-${esc(e.id)}" style="--h:${colHito(e.ev)}"${salta?'':` aria-pressed="${sel===e.id}"`}>
    <span class="cr-tl-hnodo" aria-hidden="true">${svg('h-'+e.ev,'')}</span><span class="cr-tl-hcu"><b>${esc(e.nombre)}</b><small>${HITOS[e.ev]} · ${esc(fmRango(e.fecha,e.fin))}${sesL}</small>${e.anuncio?'<em class="cr-tl-hest">Aún por llegar</em>':''}</span></button></li>`;
}
function liSes(x){
  const c=x.s,mundo=c.fm?H().quitaEra(fmRango(c.fm,c.fmFin)):'sin fecha del mundo';
  const hz=x.evs&&x.evs.length?`<ul class="cr-tl-hitos">${x.evs.map(e=>liEv(e)).join('')}</ul>`:'';
  const coinc=!hayFiltro()||c.escenas.some(escCoincide);
  return `<li class="cr-tl-it${coinc?'':' atenua'}"><button type="button" class="cr-tl-btn" data-cr="tlSel" data-id="${esc(c.id)}" id="cr-tl-${esc(c.id)}" aria-pressed="${V.tlSel===c.id}"><span class="cr-tl-nodo" aria-hidden="true">${c.n}</span>
    <span class="cr-tl-cu"><b><span class="sr">Sesión ${c.n}: </span>${esc(c.nombre)}</b><small>${esc(mundo)}${c.fecha?`<span class="cr-tl-mesa"> · en la mesa: ${esc(fCorta(c.fecha))}</span>`:''}</small>
    ${c.escenas.length?`<span class="cr-tl-gl" aria-label="${c.escenas.length===1?'1 escena':c.escenas.length+' escenas'}">${c.escenas.map(e=>{const t=tipoDe(e.tipo);return `<i style="--c:${colTipo(t)}" class="${hayFiltro()&&escCoincide(e)?'on':''}" title="${esc(e.t)} (${TIPOS[t]})">${svg('t-'+t,'')}</i>`;}).join('')}</span>`:'<small>Solo resumen</small>'}</span>
    <span class="cr-tl-est">${esDM()?'':leido(c.id)?'<span class="cr-est-leido">✓</span><span class="sr">Leído</span>':'<span class="cr-est-nuevo">Nuevo</span>'}</span></button>${hz}</li>`;
}
/* escala Días: cabecera por mes, huecos de tiempo comprimidos, marca del comienzo y del límite de lo jugado */
function ejeDias(items){
  const out=[];let prevFin=null,prevMes='',ini=false,lim=false;
  const hayAntes=items.length&&items[0].k!=='ses';
  for(const x of items){
    if(M.limite&&!lim&&fmCmp(x.f,M.limite)>0){lim=true;out.push(`<li class="cr-tl-limite">Aún por llegar</li>`);}
    if(prevFin){
      const d=fmEntre(prevFin,x.f);
      if(d>60)out.push(`<li class="cr-tl-salto"><span>${esc(mayus(fmSalto(prevFin,x.f)))} después</span></li>`);
      else if(d>0&&!V.soloEv)out.push(`<li class="cr-tl-pausa" aria-hidden="true">${esc(mayus(fmSalto(prevFin,x.f)))} después</li>`);
    }
    if(!ini&&hayAntes&&(x.k==='ses'||x.ses)){ini=true;out.push(`<li class="cr-tl-ini">Empieza la Crónica</li>`);}
    else if(!ini&&!hayAntes)ini=true;
    const mk=fmMesKey(x.f);
    if(mk!==prevMes){out.push(`<li class="cr-tl-mes" id="cr-tlg-${esc(mk)}" tabindex="-1">${esc(fmMesTxt(x.f))}${!prevMes&&hayAntes?' · antes de la campaña':''}</li>`);prevMes=mk;}
    out.push(x.k==='ses'?liSes(x):`<li class="cr-tl-suelto"><ul class="cr-tl-hitos">${liEv(x.e,x.ses)}</ul></li>`);
    const fin=finDe(x);if(!prevFin||fmCmp(fin,prevFin)>0)prevFin=fin;
  }
  return out;
}
/* escalas Meses y Años: una fila por grupo, con su recuento; pulsarla acerca la escala */
function ejeGrupos(items,por){
  const g=new Map();
  for(const x of items){
    const f=H().fmNorm(x.f),k=por==='anio'?String(f.a):fmMesKey(f);
    if(!g.has(k))g.set(k,{k,f,fin:finDe(x),ses:0,evs:[]});
    const r=g.get(k);
    if(x.k==='ses'){r.ses++;r.evs.push(...x.evs);}else r.evs.push(x.e);
    if(fmCmp(finDe(x),r.fin)>0)r.fin=finDe(x);
  }
  const out=[];let prev=null;
  for(const r of g.values()){
    if(prev&&fmEntre(prev.fin,r.f)>(por==='anio'?400:60))out.push(`<li class="cr-tl-salto"><span>${esc(mayus(fmSalto(prev.fin,r.f)))} después</span></li>`);
    const fa=(H().fmNorm(r.fin)||r.f).a;
    const tit=por==='anio'?String(r.f.a)+(fa!==r.f.a?'–'+fa:''):fmMesTxt(r.f)+(fa!==r.f.a?' (hasta '+fa+')':'');
    const cuenta=[r.ses?(r.ses===1?'1 sesión':r.ses+' sesiones'):'',r.evs.length?(r.evs.length===1?'1 evento':r.evs.length+' eventos'):''].filter(Boolean).join(' · ');
    const destino=por==='anio'?'mes':'dia',nodo=por==='anio'?"'"+String(r.f.a).slice(-2):fmNombreMes(r.f).slice(0,3);
    out.push(`<li class="cr-tl-it"><button type="button" class="cr-tl-btn cr-tl-grupo" data-cr="tlZoom" data-k="${destino}" data-g="${esc(fmMesKey(r.f))}" id="${por==='anio'?'cr-tla-'+esc(r.k):'cr-tlg-'+esc(r.k)}"><span class="cr-tl-nodo cr-tl-nodo-g" aria-hidden="true">${esc(nodo)}</span>
      <span class="cr-tl-cu"><b>${esc(tit)}</b><small>${cuenta}</small>${r.evs.length?`<span class="cr-tl-gl">${r.evs.map(e=>`<i style="--c:${colHito(e.ev)}" class="ev" title="${esc(e.nombre)} (${HITOS[e.ev]})">${svg('h-'+e.ev,'')}</i>`).join('')}</span>`:''}</span><span class="cr-tl-est">${por==='anio'?'Ver meses ›':'Ver días ›'}</span></button></li>`);
    prev=r;
  }
  return out;
}
/* la ficha de un evento (Línea del tiempo y Eventos): sello, fecha, texto y su pasaje; el máster puede ir a editarlo en Preparar */
function fichaEvento(ev,pref){
  const ses=ev.sesion?M.caps.find(s=>s.id===ev.sesion):null,bid=M.evBid[ev.id];
  return `<h3 class="cr-sec">Evento</h3><div class="cr-tarj cr-ev-det" style="--h:${colHito(ev.ev)}"><p class="cr-ev-cab">${sello(ev.ev)}<small>${esc(fmRango(ev.fecha,ev.fin))}</small></p>
    <p class="cr-ev-tit">${esc(ev.nombre)}</p>${ev.publico&&!ev.anuncio?`<p class="cr-ev-txt">${esc(ev.publico)}</p>`:''}
    ${ev.anuncio?'<p class="cr-nota-p">El máster lo ha anunciado: sabréis qué pasa cuando se juegue.</p>':''}
    ${ses?`<p class="cr-nota-p">De la sesión ${ses.n}: «${esc(ses.nombre)}»${ev.escena?', escena «'+esc(ev.escena)+'»':''}</p>`:''}</div>
    <div class="cr-fila-acc">${bid?`<button type="button" class="cr-btn plata" data-cr="irEv" data-id="${esc(ev.id)}" id="cr-${pref}LeerEv">${svg('i-libro')}Leer este pasaje</button>`:''}${esDM()?`<a class="cr-btn fino" href="#campana/evento/${encodeURIComponent(ev.id)}" id="cr-${pref}EditEv">Editar en Preparar</a>`:''}</div>`;
}
function detalleTiempo(){
  const id=V.tlSel;if(!id)return '';
  const ev=M.ejeEv.find(e=>e.id===id);
  if(ev)return fichaEvento(ev,'tl');
  const sel=M.linea.find(x=>x.id===id);if(!sel)return '';
  const evs=M.ejeEv.filter(e=>e.sesion===sel.id||(!e.sesion&&!e.anuncio&&sel.fm&&fmCmp(sel.fm,e.fecha)<=0&&fmCmp(e.fecha,sel.fmFin||sel.fm)<=0));
  const lEv=evs.length?`<ul class="cr-tl-hitos">${evs.map(e=>liEv(e)).join('')}</ul>`:'';
  const lug=[...new Set(sel.escenas.map(e=>e.lugar).filter(Boolean))];
  return `<h3 class="cr-sec">Sesión ${sel.n}</h3><p class="cr-tarj" style="margin:0 0 8px"><span class="cr-grande" style="display:block">${esc(sel.nombre)}</span>${sel.fm?`${svg('i-mundo')} ${esc(fmRango(sel.fm,sel.fmFin))}<br>`:''}${svg('i-cal')} En la mesa: ${esc(fMedia(sel.fecha))}${lug.length?`<br>${svg('i-pin')} ${esc(lug.join(' · '))}`:''}</p>
    ${lEv}${sel.escenas.length?`<ul class="cr-det-esc">${sel.escenas.map(e=>{const t=tipoDe(e.tipo);return `<li style="--c:${colTipo(t)}">${svg('t-'+t,'')}<b>${esc(e.t)}</b><small>${TIPOS[t]}${e.lugar?' · '+esc(e.lugar):''}${e.ok?' · ✓ resuelta':''}</small></li>`;}).join('')}</ul>`:'<p class="cr-vacio">Esta sesión solo tiene resumen, sin escenas publicadas.</p>'}
    <div class="cr-fila-acc"><button type="button" class="cr-btn plata" data-cr="irCap" data-id="${esc(sel.id)}" id="cr-tlLeer">${svg('i-libro')}Leer este capítulo</button><span class="cr-nota-p" style="margin:0">pág. ${(PG.capPag[sel.id]??0)+1}</span></div>`;
}
function pintaTiempo(){
  repagina();
  const items=ejeDatos(),ids=[...M.linea.map(x=>x.id),...M.ejeEv.map(e=>e.id)];
  if(!V.tlSel||!ids.includes(V.tlSel)){const a=L.pos&&String(L.pos.bid).split(':')[0];V.tlSel=(M.caps.find(x=>x.id===a)||M.caps[0]||{}).id||null;}
  const escala=V.tlEsc,lista=escala==='dia'?ejeDias(items):ejeGrupos(items,escala);
  const sinFm=V.soloEv?[]:M.linea.filter(s=>!s.fm);   // sin fecha del mundo: al final, aparte
  if(sinFm.length)lista.push(`<li class="cr-tl-mes">Sin fecha del mundo</li>`,...sinFm.map(s=>liSes({k:'ses',s,evs:[]})));
  const f=M.futura;
  if(!V.soloEv)lista.push(`<li class="cr-tl-it futura"><button type="button" class="cr-tl-btn" data-cr="irFinal" id="cr-tl-futura"><span class="cr-tl-nodo" aria-hidden="true">…</span><span class="cr-tl-cu"><b>${f?esc(f.nombre):'Continuará…'}</b><small>${f?(f.estado==='en curso'?'En la mesa: en curso ahora':'En la mesa: '+esc(conHora(fCorta(f.fecha),f))):'Sin próxima sesión programada'}</small></span><span class="cr-tl-est"></span></button></li>`);
  const nEv=M.ejeEv.filter(e=>!e.anuncio).length;
  const mandos=`<div class="cr-tl-modo"><span class="cr-chips" role="group" aria-label="Escala del calendario">${ESCALAS.map(([k,l])=>`<button type="button" class="cr-chip" style="--c:var(--cr-plata)" data-cr="tlEsc" data-k="${k}" id="cr-esc-${k}" aria-pressed="${escala===k}">${l}</button>`).join('')}</span>
    <button type="button" class="cr-chip" style="--c:var(--cr-h-revelacion)" data-cr="tlSolo" id="cr-tlSolo" aria-pressed="${V.soloEv}">${svg('h-revelacion','')}Solo eventos <small>${nEv}</small></button></div>`;
  const vacio=!items.length&&!sinFm.length?`<p class="cr-vacio">${V.soloEv?'Aún no hay eventos que puedas ver.':'Aún no hay nada en la línea del tiempo: aparecerá cuando el máster publique sesiones con su fecha del mundo.'}</p>`:'';
  const linea=`<p class="cr-rotulo">La Crónica · ${esc(H().nombreCalendario().replace(/^Calendario/,'calendario'))}</p><h2 class="cr-titulo" id="cr-tTiempo" tabindex="-1">Línea del tiempo</h2>${mandos}${vacio}<ol class="cr-tl esc-${escala}">${lista.join('')}</ol>`;
  /* panorama */
  const cuenta={};let nEsc=0;
  for(const c of M.caps)for(const e of c.escenas){const t=tipoDe(e.tipo);cuenta[t]=(cuenta[t]||0)+1;nEsc++;}
  const cEv={};for(const e of M.ejeEv)if(!e.anuncio)cEv[e.ev]=(cEv[e.ev]||0)+1;
  const pri=M.caps.find(c=>c.fm),dMundo=pri&&M.limite?fmEntre(pri.fm,M.limite)+1:null;
  const pano=`<h3 class="cr-sec">Panorama</h3><div class="cr-cifras">
      <p class="cr-cifra"><b>${M.caps.length}</b>capítulos</p><p class="cr-cifra"><b>${nEv}</b>eventos</p>
      ${dMundo!==null&&dMundo>0?`<p class="cr-cifra"><b>${dMundo} ${dMundo===1?'día':'días'}</b>en el mundo</p>`:''}<p class="cr-cifra"><b>${nEsc}</b>escenas</p></div>
    ${Object.keys(cEv).length?`<ul class="cr-hleyenda" aria-label="Eventos por tipo">${Object.keys(HITOS).filter(h=>cEv[h]).map(h=>`<li style="--h:${colHito(h)}">${svg('h-'+h,'')}${HITOS[h]} ${cEv[h]}</li>`).join('')}</ul>`:''}
    ${nEsc?`<div class="cr-reparto" role="img" aria-label="Reparto de escenas por tipo: ${Object.keys(TIPOS).filter(t=>cuenta[t]).map(t=>TIPOS[t]+' '+cuenta[t]).join(', ')}">${Object.keys(TIPOS).filter(t=>cuenta[t]).map(t=>`<i style="--c:${colTipo(t)};flex:${cuenta[t]}"></i>`).join('')}</div>`:''}`;
  const det=detalleTiempo(),rango=pri&&M.limite?`Del ${H().quitaEra(fmTexto(pri.fm))} al ${fmTexto(M.limite)}`:'En el mundo';
  if(dos())pon(linea,`<p class="cr-rotulo">${esc(rango)}</p><h2 class="cr-titulo">De un vistazo</h2><div id="cr-tlDet">${det}</div>`+pano,{scroll:true,hI:'<span>Línea del tiempo</span>',hD:'<span>De un vistazo</span>',fD:btnLeer(),aI:'Línea del tiempo',aD:'De un vistazo'});
  else pon(linea+`<div id="cr-tlDet">${det}</div>`+pano,'',{scroll:true,hI:'<span>Línea del tiempo</span>',fI:btnLeer(),aI:'Línea del tiempo'});
}

/* —— Eventos: los hitos que el jugador puede ver, por fecha del mundo (se crean y publican en Campaña › Preparar › Eventos) —— */
function pintaEventos(){
  repagina();
  const evs=M.ejeEv,sel=V.evSel&&evs.find(e=>e.id===V.evSel);
  if(V.evSel&&!sel)V.evSel=null;
  const lista=`<p class="cr-rotulo">La Crónica · ${esc(CAMPANA())}</p><h2 class="cr-titulo" id="cr-tEv" tabindex="-1">Eventos</h2>
    <p class="cr-nota-p" style="margin:0 0 8px">Los hitos de la campaña por su fecha en el mundo. Pulsa uno para leer su pasaje; si no lo tiene, se abre su ficha.</p>
    ${evs.length?`<ul class="cr-evlista">${evs.map(e=>{const s=e.sesion?M.caps.find(x=>x.id===e.sesion):null,salta=!!M.evBid[e.id];return `<li><button type="button" class="cr-evfila${sel&&sel.id===e.id?' sel':''}" data-cr="tlEv" data-id="${esc(e.id)}" id="cr-ev-${esc(e.id)}" style="--h:${colHito(e.ev)}"${salta?'':` aria-pressed="${!!sel&&sel.id===e.id}"`}><span class="cr-tl-hnodo" aria-hidden="true">${svg('h-'+e.ev,'')}</span>
      <span class="cr-tl-hcu"><b>${esc(e.nombre)}</b><small>${HITOS[e.ev]} · ${esc(fmRango(e.fecha,e.fin))}${s?' · sesión '+s.n+(e.escena?' › '+esc(e.escena):''):''}</small></span>
      <span class="cr-evest ${e.anuncio?'futuro':'pub'}">${e.anuncio?'Aún por llegar':salta?'Leer':'Ficha'}</span></button></li>`;}).join('')}</ul>`
      :'<p class="cr-vacio">Aún no hay eventos que puedas ver. Aparecerán cuando el máster los publique y el grupo llegue a su fecha jugando.</p>'}`;
  const ayuda=`<h3 class="cr-sec">Cómo se leen</h3><p class="cr-nota-p">Cada evento lleva su glifo y su nombre de tipo; el color solo acompaña. Los que tienen pasaje te llevan a él en la lectura; los anunciados solo dicen su título y su fecha hasta que se juegan.</p>
    <ul class="cr-hleyenda">${Object.keys(HITOS).map(h=>`<li style="--h:${colHito(h)}">${svg('h-'+h,'')}${HITOS[h]}</li>`).join('')}</ul>
    ${esDM()?'<p class="cr-nota-p">Los eventos se crean, se publican y se anuncian en Campaña › Preparar › Eventos.</p><div class="cr-fila-acc"><a class="cr-btn fino" href="#campana/evento" id="cr-evPreparar">Ir a Eventos en Preparar</a></div>':''}`;
  const der=sel?fichaEvento(sel,'ev'):ayuda,n=evs.length===1?'1 evento':evs.length+' eventos';
  if(dos())pon(lista,der,{scroll:true,hI:'<span>Eventos</span>',hD:`<span>${sel?esc(sel.nombre):'Cómo se leen'}</span>`,fI:`<span class="cr-centro">${n}</span>`,fD:btnLeer(),aI:'Eventos',aD:sel?'Ficha del evento':'Cómo se leen los eventos'});
  else pon(sel?der+`<div class="cr-fila-acc" style="margin-top:12px"><button type="button" class="cr-btn" data-cr="evVolver" id="cr-evVolver">‹ Volver a la lista</button></div>`:lista+ayuda,'',{scroll:true,hI:'<span>Eventos</span>',fI:btnLeer(),aI:'Eventos'});
}

/* —— PNJ: álbum de fotos, 4 por página —— */
/* capítulos donde se menciona: por su nombre (o su enlace [[Nombre]]) en lo publicado, nunca en lo privado */
function menciones(nombre){
  const n=norm(nombre).trim();if(n.length<3)return [];
  return M.caps.filter(c=>norm(c.nombre+' '+c.publico+' '+c.escenas.map(e=>e.t+' '+e.r+' '+e.lugar).join(' ')).includes(n));
}
const POR_PAG=4;
const npcPaginas=()=>Math.max(1,Math.ceil(M.pnj.length/POR_PAG));
const iniciales=n=>String(n||'?').replace(/^(Maese|Capitán|Capitana|Hermana|Hermano|Regente|Mamá|Papá|Don|Doña|El|La|Los|Las)\s+/i,'').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'?';
const ladoMarco=()=>'<i class="cr-esq e1"></i><i class="cr-esq e2"></i><i class="cr-esq e3"></i><i class="cr-esq e4"></i>';
const imgDe=n=>typeof n.img==='string'&&n.img?n.img:typeof n.tok==='string'&&n.tok?n.tok:'';
const fotoDe=(n,r)=>{const src=imgDe(n);return src
  ?`<span class="cr-foto-marco" style="--r:${r||0}deg">${ladoMarco()}<img src="${esc(src)}" alt="" decoding="async"></span>`
  :`<span class="cr-foto-marco" style="--r:${r||0}deg">${ladoMarco()}<span class="cr-sinrevelar">${svg('i-silueta','')}<b>${esc(iniciales(n.nombre))}</b><small>Sin retrato</small></span></span>`;};
const primeraFrase=t=>{const m=String(t).match(/^.*?[.!?](\s|$)/);return (m?m[0]:String(t)).trim();};
const EST_PNJ={vivo:'Vivo',herido:'Herido',cautivo:'Cautivo',desaparecido:'Desaparecido',muerto:'Muerto'};
/* estado actual y si acompaña al grupo: chapitas con texto (el color solo acompaña) */
const marcasPNJ=n=>{const e=EST_PNJ[n.estado]?n.estado:'';const h=(e?`<span class="cr-pnj-est ${e}">${EST_PNJ[e]}</span>`:'')+(n.acompana?'<span class="cr-pnj-est acomp">Con el grupo</span>':'');return h?`<span class="cr-pnj-marcas">${h}</span>`:'';};
const marcasTxt=n=>[EST_PNJ[n.estado]||'',n.acompana?'con el grupo':''].filter(Boolean).join(', ');
function tarjetaPNJ(n,i){
  const r=[-1.6,1.2,.8,-1][i%4],fr=primeraFrase(textoPlano(n.publico)),mt=marcasTxt(n);
  return `<button type="button" class="cr-foto" data-cr="npc" data-id="${esc(n.id)}" id="cr-np-${esc(n.id)}" aria-label="${esc(n.nombre)}${mt?' ('+esc(mt)+')':''}${fr?': '+esc(fr):''}">${fotoDe(n,r)}<span class="cr-foto-pie">${esc(n.nombre)}</span>${marcasPNJ(n)}${fr?`<span class="cr-foto-txt">${esc(fr)}</span>`:''}</button>`;
}
function pintaPNJ(){
  repagina();
  const P_=M.pnj,tot=npcPaginas();
  V.npcPag=alinea(Math.min(V.npcPag,tot-1));
  const sel=V.npcSel&&P_.find(n=>n.id===V.npcSel);
  if(V.npcSel&&!sel)V.npcSel=null;
  const volver=id=>`<button type="button" class="cr-btn" data-cr="npcVolver" id="${id}">‹ Volver al álbum</button>`;
  if(sel){
    const caps=menciones(sel.nombre);
    const foto=st=>`<div class="cr-ficha-foto"${st?' style="height:auto"':''}>${fotoDe(sel,-1)}<span class="cr-foto-pie">${esc(sel.nombre)}</span><span class="cr-foto-txt">${imgDe(sel)?'Retrato del máster':'Sin retrato'}</span></div>`;
    const txt=`<p class="cr-rotulo">PNJ · lo que sabéis</p><h2 class="cr-titulo" id="cr-tNpc" tabindex="-1">${esc(sel.nombre)}</h2>${marcasPNJ(sel)}
      ${mdHtml(sel.publico,'cr-ficha-txt cr-md')||'<p class="cr-vacio">El máster aún no ha contado nada más de este PNJ.</p>'}
      <h3 class="cr-sec">Aparece en la Crónica</h3>
      ${caps.length?`<ol class="cr-lista">${caps.map(c=>`<li><button type="button" class="cr-fila" data-cr="irCap" data-id="${esc(c.id)}" id="cr-nc-${esc(c.id)}"><span class="cr-num" aria-hidden="true">${c.n}</span><span class="cr-fcu"><b><span class="sr">Sesión ${c.n}: </span>${esc(c.nombre)}</b><small>${esc(fCorta(c.fecha))}</small></span><span class="cr-fder">pág. ${(PG.capPag[c.id]??0)+1}</span></button></li>`).join('')}</ol>`:'<p class="cr-vacio">Aún no aparece por su nombre en ningún capítulo publicado.</p>'}
      <div class="cr-fila-acc" style="margin-top:12px">${volver('cr-npcVolver')}</div>`;
    if(dos())pon(foto(false),txt,{scroll:true,hI:'<span>Álbum de PNJ</span>',hD:`<span>${esc(sel.nombre)}</span>`,fI:`${volver('cr-npcVolver2')}<span class="cr-centro"></span>`,aI:'Retrato de '+sel.nombre,aD:'Ficha de '+sel.nombre});
    else pon(foto(true)+txt,'',{scroll:true,hI:`<span>${esc(sel.nombre)}</span>`,aI:'Ficha de '+sel.nombre});
    return;
  }
  const paginaAlbum=p=>{
    if(!P_.length)return p?`<div class="cr-blanca">${orla()}</div>`:`<div class="cr-vacio-album">${svg('i-retrato','cr-pt-emb')}<p class="cr-vacio">El máster aún no os ha presentado a nadie. Cuando escriba qué sabéis de un PNJ, su retrato aparecerá en este álbum.</p></div>`;
    const it=P_.slice(p*POR_PAG,p*POR_PAG+POR_PAG);
    if(!it.length)return `<div class="cr-blanca">${orla()}</div>`;
    return `<div class="cr-album" role="list">${it.map((n,i)=>`<div role="listitem" style="display:contents">${tarjetaPNJ(n,p*POR_PAG+i)}</div>`).join('')}</div>`;
  };
  const ant=`<button type="button" class="cr-btn cr-pasa" data-cr="ant" id="cr-btnAnt" aria-label="Página anterior del álbum"${V.npcPag<=0?' aria-disabled="true"':''}>‹</button>`;
  const sig=`<button type="button" class="cr-btn cr-pasa" data-cr="sig" id="cr-btnSig" aria-label="Página siguiente del álbum"${V.npcPag+paso()>=tot?' aria-disabled="true"':''}>›</button>`;
  const cab=`<span>Álbum de PNJ · ${P_.length===1?'1 retrato':P_.length+' retratos'}</span>`;
  if(dos())pon(paginaAlbum(V.npcPag),paginaAlbum(V.npcPag+1),{hI:cab,hD:'<span>Pulsa un retrato para ver su ficha</span>',fI:`${ant}<span class="cr-centro"></span><span class="cr-folio">${V.npcPag+1}</span>`,
    fD:`<span class="cr-folio">${V.npcPag+2<=tot?V.npcPag+2:''}</span><span class="cr-centro">de ${tot}</span>${sig}`,aI:`Álbum de PNJ, página ${V.npcPag+1} de ${tot}`,aD:`Álbum de PNJ, página ${V.npcPag+2} de ${tot}`});
  else pon(paginaAlbum(V.npcPag),'',{hI:cab,fI:`${ant}<span class="cr-centro"><span class="cr-folio">${V.npcPag+1}</span> de ${tot}</span>${sig}`,aI:`Álbum de PNJ, página ${V.npcPag+1} de ${tot}`});
}

/* —— Próximas sesiones: solo nombre, fecha y hora (en curso, o planeadas con fecha de hoy o futura) —— */
const conHora=(t,s)=>[t,Notas.horaTxt(s)].filter(Boolean).join(' · ');
function cuentaAtras(s){
  if(s.estado==='en curso')return 'en curso ahora';
  if(s.estado==='en pausa')return 'en pausa';
  const d=diasEntre(HOY(),s.fecha);
  if(d===null)return '';
  if(d<=0)return 'hoy';
  if(d===1)return 'mañana';
  if(d<14)return 'en '+enLetra(d)+' días';
  return 'en '+enLetra(Math.round(d/7))+' semanas';
}
function tarjetaProx(s,i){
  const d=fecha(s.fecha),curso=abierta(s),hoy=!curso&&s.fecha===HOY();
  const dia=d?d.getDate():'?',mes=d?d.toLocaleDateString('es-ES',{month:'short'}).replace('.',''):'';
  return `<li class="cr-prox${curso?' curso':hoy?' hoy':''}${i===0?' primera':''}">
    <span class="cr-prox-dia" aria-hidden="true"><b>${dia}</b><small>${esc(mes)}</small></span>
    <span class="cr-prox-cu"><b>${esc(s.nombre)}</b><small>${esc(conHora(s.fecha?mayus(fLarga(s.fecha)):'Sin fecha',s))}</small></span>
    <span class="cr-prox-cuenta">${curso?'<span class="cr-encurso">'+(s.estado==='en pausa'?'En pausa':'En curso ahora')+'</span>':esc(mayus(cuentaAtras(s)))}</span></li>`;
}
function pintaProximas(){
  repagina();
  const ps=M.proximas,ult=M.caps[M.caps.length-1],nMis=M.mis.filter(misPendiente).length;
  const izq=`<p class="cr-rotulo">La Crónica · ${esc(CAMPANA())}</p><h2 class="cr-titulo" id="cr-tProx" tabindex="-1">Próximas sesiones</h2>
    ${ps.length?`<p class="cr-nota-p" style="margin:0 0 12px">${ps.length===1?'Hay 1 sesión':'Hay '+ps.length+' sesiones'} en el calendario del máster.</p><ol class="cr-proxs">${ps.map(tarjetaProx).join('')}</ol>`
      :`<div class="cr-vacio-prox">${svg('i-cal')}<p><b>El máster aún no ha fijado la próxima sesión.</b></p><p>Cuando le ponga fecha, aparecerá aquí y en la última página de la Crónica.</p></div>`}`;
  const der=`<h3 class="cr-sec">Para llegar a punto</h3>
    ${ult?`<div class="cr-tarj" style="margin:0 0 10px"><p class="cr-rotulo" style="margin:0">Lo último que pasó · Sesión ${ult.n}</p><p class="cr-grande">${esc(ult.nombre)}</p><p>${esc(ult.fecha?mayus(fLarga(ult.fecha)):'')}</p><div class="cr-fila-acc"><button type="button" class="cr-btn" data-cr="irCap" data-id="${esc(ult.id)}" id="cr-proxUlt">${svg('i-libro')}Releer el capítulo</button></div></div>`:''}
    <div class="cr-tarj" style="margin:0 0 10px"><p class="cr-grande">${nMis?(nMis===1?'1 misión pendiente':nMis+' misiones pendientes'):'Sin misiones pendientes'}</p><div class="cr-fila-acc"><button type="button" class="cr-btn" data-cr="cinta" data-k="misiones" id="cr-proxMis">${svg('i-bandera')}Ver misiones</button></div></div>
    ${esDM()?'<p class="cr-nota-p">Tus jugadores solo ven una sesión planeada cuando tiene fecha de hoy o futura, y de ella solo el nombre, la fecha y la hora.</p>':''}`;
  if(dos())pon(izq,`<p class="cr-rotulo">Mientras tanto</p><h2 class="cr-titulo">Antes de la sesión</h2>`+der,{scroll:true,hI:'<span>Próximas sesiones</span>',hD:'<span>Antes de la sesión</span>',fD:btnLeer(),aI:'Próximas sesiones',aD:'Antes de la sesión'});
  else pon(izq+der,'',{scroll:true,hI:'<span>Próximas sesiones</span>',fI:btnLeer(),aI:'Próximas sesiones'});
}

/* —— Misiones: pendientes arriba; cumplidas y fracasadas, plegadas —— */
const EST_MIS={pendiente:'Pendiente',activa:'Activa',completada:'Cumplida',fallida:'Fracasada'};
function tarjetaMis(m){
  const caps=menciones(m.nombre),ob=Array.isArray(m.objetivos)?m.objetivos:[],hechos=ob.filter(o=>o.ok).length,est=EST_MIS[m.estado]?m.estado:'';
  return `<article class="cr-mis ${est}" aria-labelledby="cr-mt-${esc(m.id)}">
    <header><h3 id="cr-mt-${esc(m.id)}">${esc(m.nombre)}</h3>${m.verobj&&est?`<span class="cr-est ${est}">${EST_MIS[est]}</span>`:''}</header>
    ${mdHtml(m.publico,'cr-md')}
    ${m.verobj&&ob.length?`<ul class="cr-obj" aria-label="Objetivos: ${hechos} de ${ob.length} hechos">${ob.map(o=>`<li class="${o.ok?'hecho':''}"><span class="cr-casilla" aria-hidden="true">${o.ok?'✓':''}</span><span>${esc(o.t)}<span class="sr">${o.ok?' (hecho)':' (por hacer)'}</span></span></li>`).join('')}</ul>`:''}
    ${!m.verobj?'<p class="cr-mis-nota">El máster no comparte el estado ni los objetivos de esta misión.</p>':''}
    ${caps.length?`<p class="cr-mis-men">Se menciona en ${caps.map(c=>`<button type="button" class="cr-wlb" data-cr="irCap" data-id="${esc(c.id)}">Sesión ${c.n}</button>`).join('')}</p>`:''}
  </article>`;
}
function pintaMisiones(){
  repagina();
  const pend=M.mis.filter(misPendiente),cerr=M.mis.filter(m=>!misPendiente(m));
  const izq=`<p class="cr-rotulo">La Crónica · ${esc(CAMPANA())}</p><h2 class="cr-titulo" id="cr-tMis" tabindex="-1">Misiones pendientes</h2>
    <p class="cr-nota-p" style="margin:0 0 12px">${pend.length} en curso · ${cerr.length} ${cerr.length===1?'cerrada':'cerradas'}. Solo ves lo que el máster ha hecho público.</p>
    ${pend.length?pend.map(tarjetaMis).join(''):`<p class="cr-vacio">${M.mis.length?'No hay misiones pendientes.':'El máster aún no ha hecho pública ninguna misión.'}</p>`}`;
  const der=`<details class="cr-plegable" id="cr-misCerradas"${V.misAb?' open':''}><summary>Cumplidas y fracasadas (${cerr.length})</summary><div>${cerr.length?cerr.map(tarjetaMis).join(''):'<p class="cr-vacio">Ninguna todavía.</p>'}</div></details>
    <p class="cr-nota-p">Las casillas son solo de lectura: las marca el máster.</p>`;
  if(dos())pon(izq,`<p class="cr-rotulo">Archivo</p><h2 class="cr-titulo">Misiones cerradas</h2>`+der,{scroll:true,hI:'<span>Misiones</span>',hD:'<span>Archivo</span>',fD:btnLeer(),aI:'Misiones pendientes',aD:'Misiones cerradas'});
  else pon(izq+der,'',{scroll:true,hI:'<span>Misiones</span>',fI:btnLeer(),aI:'Misiones pendientes'});
  const d=q('#cr-misCerradas');if(d)d.addEventListener('toggle',()=>{V.misAb=d.open;});
}

/* ---------- pase de página: desde 900 px, libroPasa (libro-hoja.js, común a todos los libros); por debajo, View Transitions con tipos
   (cr-pasa); sin ellas, sin efectos o con «menos movimiento», en el acto ---------- */
const CR_ESPERA=200;   // ms que se espera la foto del pase de página antes de cambiar sin animación
const vtActiva=()=>{try{return document.documentElement.matches(':active-view-transition');}catch{return false;}};
function transicion(aplicar,dir,sel){
  /* desde 900 px (libroPuedePasar): la hoja de dos caras de libroPasa, como en el diario, el Compendio, la Campaña y la hoja del personaje.
     Gira la página derecha sobre el lomo; si la izquierda no cambia ('auto'), solo se levanta. Las cintas y el cuero no giran. El cambio y el
     foco se hacen en el acto (dentro de libroPasa), no al acabar el giro */
  if(V.abierto&&dos()&&(paginaTr||libroPuedePasar())){
    libroPasa({dir:dir||'forward',cambio:()=>{aplicar();enfoca(sel);},raiz:()=>q('#cr-libro'),der:()=>q('#cr-pagDer'),izq:()=>q('#cr-pagIzq'),izqCambia:'auto'});
    return Promise.resolve();
  }
  if(animar()&&VT_TIPOS&&V.abierto&&!vtActiva()&&document.visibilityState!=='hidden'){
    const pl=q('#cr-pliego');
    if(dir==='backward'&&dos())pl.classList.add('cr-gira-izq');
    let hecho=false;const una=()=>{if(hecho)return;hecho=true;aplicar();};
    let vt;try{vt=document.startViewTransition({update:una,types:['cr-pasa',dir]});}catch{pl.classList.remove('cr-gira-izq');una();return Promise.resolve();}
    vt.ready.catch(()=>{});
    vt.finished.catch(()=>{}).then(()=>pl.classList.remove('cr-gira-izq'));
    /* nunca bloquea: si la foto no llega (pestaña sin pintar, otra transición), se cambia igual y se salta la animación */
    const tope=new Promise(r=>setTimeout(()=>{if(!hecho){una();try{vt.skipTransition();}catch{}}r();},CR_ESPERA));
    return Promise.race([vt.updateCallbackDone.catch(()=>{}),tope]);
  }
  aplicar();return Promise.resolve();
}
function enfoca(sel){if(!sel)return;let n=null;try{n=q(sel);}catch{return;}if(n)try{n.focus({preventScroll:true});}catch{}}
function nav(cambio,dir='forward',foco=null){
  const act=document.activeElement,sel=foco||(act&&act.id&&act.closest&&act.closest('#view-cronica')?'#'+CSS.escape(act.id):'');
  return transicion(()=>{if(cambio)cambio();render();},dir,sel).then(()=>enfoca(sel));
}
function irPag(p,foco,ancla=null){
  p=alinea(Math.max(0,Math.min(p,PG.pages.length-1)));
  if(p===V.pag&&V.cinta==='leer'){V.ancla=ancla;render();enfoca(foco);return;}
  const dir=p>=V.pag||V.cinta!=='leer'?'forward':'backward';
  nav(()=>{V.cinta='leer';V.npcSel=null;V.pag=p;V.ancla=ancla;},dir,foco);
}
const irA=(ancla,foco)=>{repagina();irPag(pagDeAncla(ancla),foco,ancla);};
const paso=()=>dos()?2:1;
function sig(){
  if(V.cinta==='pnj'&&!V.npcSel){const p=V.npcPag+paso();if(p<npcPaginas())nav(()=>{V.npcPag=p;},'forward');return;}
  if(V.cinta!=='leer')return;const p=V.pag+paso();if(p<PG.pages.length)nav(()=>{V.pag=p;V.ancla=null;},'forward');
}
function ant(){
  if(V.cinta==='pnj'&&!V.npcSel){if(V.npcPag>0)nav(()=>{V.npcPag=Math.max(0,V.npcPag-paso());},'backward');return;}
  if(V.cinta!=='leer'||V.pag<=0)return;nav(()=>{V.pag=Math.max(0,V.pag-paso());V.ancla=null;},'backward');
}
/* avisos: siempre a la región viva del libro; los importantes, además, en el aviso de la app */
function aviso(txt,visible){
  const a=q('#cr-avisos');if(a){a.textContent='';setTimeout(()=>{a.textContent=txt;},30);}
  if(visible)try{toast(txt);}catch{}
}

/* ---------- acciones (data-cr) ---------- */
const FOCO_CINTA={indice:'#cr-tIndice',tiempo:'#cr-tTiempo',proximas:'#cr-tProx',misiones:'#cr-tMis',eventos:'#cr-tEv'};
const ACC={
  abrir:el=>crAbre(el.dataset.modo),
  cerrar:()=>crCierra(),
  sig:()=>sig(),
  ant:()=>ant(),
  cinta:el=>{
    const k=el.dataset.k;
    if(k==='mas'){V.masAb=!V.masAb;render();enfoca(V.masAb?'#cr-menuMas [role="menuitem"]':'#cr-tc-mas');return;}
    const desdeMenu=!!el.closest('#cr-menuMas');V.masAb=false;
    if(!CINTAS_K.includes(k))return;
    if(k===V.cinta){render();enfoca(el.classList.contains('cr-cinta')?'#cr-tc-'+k:FOCO_CINTA[k]||'#cr-btnSig');return;}
    const foco=desdeMenu?'#cr-tc-mas':el.classList.contains('cr-cinta')?'#cr-tc-'+k:FOCO_CINTA[k]||'#cr-btnSig';
    nav(()=>{V.cinta=k;V.panel=false;V.npcSel=null;},CINTAS_K.indexOf(k)>CINTAS_K.indexOf(V.cinta)?'forward':'backward',foco);
  },
  npc:el=>{V.npcSel=el.dataset.id;nav(null,'forward','#cr-tNpc');},
  npcVolver:()=>{const id=V.npcSel;V.npcSel=null;const i=M.pnj.findIndex(n=>n.id===id);if(i>=0)V.npcPag=alinea(Math.floor(i/POR_PAG));nav(null,'backward',id?'#cr-np-'+CSS.escape(id):'#cr-btnSig');},
  seguir:()=>{if(!L.pos){irPag(0,'#cr-btnSig');return;}irA(L.pos,'#cr-btnSig');aviso('Vuelves a tu marcapáginas: '+txtPos()+'.');},
  irCap:el=>irA({bid:el.dataset.id+':cab',w:0},'#cr-btnSig'),
  aDiario:el=>{
    const id=el.dataset.id,r=crCopiaDiario(id);if(!r)return;
    const c=M.caps.find(x=>x.id===id);render();enfoca('#cr-dia-'+CSS.escape(id));
    aviso(r.nueva?`Copiada a tu diario: «Sesión ${c.n}: ${c.nombre}». En el diario, su hoja del máster lleva «Leer en la Crónica».`:'Este capítulo ya está en tu diario.',true);
  },
  verDiario:el=>crVerDiario(el.dataset.id),
  irFinal:()=>irA({bid:'final',w:0},'#cr-btnAnt'),
  tlSel:el=>{V.tlSel=el.dataset.id;render();enfoca('#cr-tl-'+CSS.escape(el.dataset.id));if(!dos())alVista(q('#cr-tlDet'));},
  tlEv:el=>{
    const id=el.dataset.id;
    if(M.evBid[id]){ACC.irEv(el);return;}   // con pasaje en la lectura: se salta a él
    const ev=V.cinta==='eventos';                    // sin pasaje (anunciado, o sin sesión ni fecha que lo coloque): su ficha
    if(ev)V.evSel=id;else V.tlSel=id;
    render();
    if(ev&&!dos())enfoca('#cr-evVolver');else enfoca('#cr-'+(ev?'ev':'tl')+'-'+CSS.escape(id));
    if(!ev&&!dos())alVista(q('#cr-tlDet'));
  },
  irEv:el=>{const b=M.evBid[el.dataset.id];if(b)irA({bid:b,w:0},'#cr-btnSig');},
  evVolver:()=>{const id=V.evSel;V.evSel=null;render();enfoca(id?'#cr-ev-'+CSS.escape(id):'#cr-tEv');},
  panel:()=>{V.panel=!V.panel;render();enfoca(V.panel?(dos()?'#cr-panel .cr-chip':'#cr-q2'):'#cr-btnFiltros');},
  fTipo:el=>{const k=el.dataset.k;V.tipos=V.tipos.includes(k)?V.tipos.filter(x=>x!==k):[...V.tipos,k];render();enfoca('#'+el.id);},
  fLugar:el=>{const k=el.dataset.k;V.lugares=V.lugares.includes(k)?V.lugares.filter(x=>x!==k):[...V.lugares,k];render();enfoca('#'+el.id);},
  quitaFiltros:el=>{if(el.getAttribute('aria-disabled')==='true')return;V.tipos=[];V.lugares=[];V.q='';q('#cr-q').value='';render();aviso('Filtros y búsqueda quitados.');enfoca(V.panel?'#cr-btnPanelOk':'#cr-btnFiltros');},
  coincSig:()=>{const ps=paginasCoinc(),u=Math.max(...visibles());const p=ps.find(x=>x>u);if(p!==undefined)irPag(p,'#cr-coSig');else if(ps.length)irPag(ps[0],'#cr-coSig');},
  coincAnt:()=>{const ps=paginasCoinc();const p=[...ps].reverse().find(x=>x<V.pag);if(p!==undefined)irPag(p,'#cr-coAnt');else if(ps.length)irPag(ps[ps.length-1],'#cr-coAnt');},
  todoLeido:()=>{L.leidos=M.caps.map(c=>c.id);lectorGuarda();render();aviso('Todos los capítulos marcados como leídos.',true);enfoca('#cr-ajTodo');},
  olvidar:()=>{L.leidos=[];L.pos=null;lectorGuarda();PG.firma='';V.ancla={bid:'portadilla',w:0};render();aviso('Progreso borrado: la Crónica vuelve a empezar.',true);enfoca('#cr-ajOlvida');},
  tlEsc:el=>{V.tlEsc=el.dataset.k;render();enfoca('#cr-esc-'+el.dataset.k);aviso('Escala: '+el.textContent.trim()+'.');},
  tlSolo:()=>{V.soloEv=!V.soloEv;render();enfoca('#cr-tlSolo');aviso(V.soloEv?'Solo eventos.':'Sesiones y eventos.');},
  tlZoom:el=>{V.tlEsc=el.dataset.k;render();const sel='#cr-tlg-'+CSS.escape(el.dataset.g),n=q(sel);if(n){alVista(n,true);enfoca(sel);}}
};
/* desplaza SOLO la página con scroll (nunca el documento) */
function alVista(n,arriba){const c=n&&n.closest('.cr-scroll');if(!c)return;const d=n.getBoundingClientRect().top-c.getBoundingClientRect().top;if(arriba||d<0||d>c.clientHeight-40)c.scrollTop+=d-8;}

/* ---------- montaje, medidas, entrada y salida ---------- */
let montado=false,tRs=0;
function crMonta(){
  const v=document.getElementById('view-cronica');if(!v||montado)return;montado=true;
  const g=c=>`<g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${c}</g>`;
  const cant='<i class="cr-cantonera c1"></i><i class="cr-cantonera c2"></i><i class="cr-cantonera c3"></i><i class="cr-cantonera c4"></i>';
  v.innerHTML=`<svg class="cr-sprite" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false"><defs>${Object.entries(ICONOS).map(([k,p])=>`<symbol id="cr-${k}" viewBox="${k==='i-orla'?'0 0 90 12':'0 0 24 24'}">${g(p)}</symbol>`).join('')}</defs></svg>
<div class="cr-vista">
  <section class="cr-portada" id="cr-portada" aria-labelledby="cr-ptTit" hidden>
    <div class="cr-tapa" id="cr-tapa">${cant}
      <div class="cr-tapa-in">
        ${svg('i-emblema','cr-tapa-emb')}
        <h2 class="cr-tapa-tit" id="cr-ptTit">La Crónica</h2>
        <p class="cr-tapa-sup">de <b class="noi18n" id="cr-ptCamp"></b></p>
        <p class="cr-tapa-sub">La campaña tal como la vive el grupo: lo que ha pasado, quién es quién, qué queda por hacer y cuándo se juega</p>
        <p class="cr-tapa-hoy" id="cr-ptHoy" hidden></p>
        <span class="cr-filete-plata" aria-hidden="true"></span>
        <div class="cr-cartela" id="cr-ptCartela"></div>
        <div class="cr-tapa-acc" id="cr-ptAcc"></div>
      </div>
    </div>
  </section>
  <header class="cr-barra" id="cr-barra">
    <h2 class="cr-marca">${svg('i-emblema','')}<span>La Crónica <span class="cr-marca-camp noi18n" id="cr-bCamp"></span><small id="cr-bProg"></small></span></h2>
    <div class="cr-barra-herr">
      <span class="cr-dm" id="cr-bDm" hidden></span>
      <label class="cr-busca cr-solo-ancho"><span class="sr">Buscar en la Crónica</span>${svg('i-lupa','')}<input type="search" id="cr-q" data-crc="q" placeholder="Buscar…" autocomplete="off" enterkeyhint="search"></label>
      <button type="button" class="cr-btn cuero" id="cr-btnFiltros" data-cr="panel" aria-expanded="false" aria-controls="cr-panel">${svg('i-filtro')}<span class="cr-solo-ancho">Filtrar escenas</span><span class="sr cr-solo-movil">Buscar y filtrar</span><span class="cr-cnt" id="cr-nFiltros" hidden></span></button>
      <button type="button" class="cr-btn cuero" id="cr-btnSeguir" data-cr="seguir">${svg('i-marcador')}<span class="cr-solo-ancho">Continuar donde lo dejé</span><span class="sr cr-solo-movil">Continuar donde lo dejé</span></button>
      <button type="button" class="cr-btn cuero" id="cr-btnCerrar" data-cr="cerrar" aria-keyshortcuts="Escape">${svg('i-cerrar')}<span class="cr-solo-ancho">Cerrar</span><span class="sr cr-solo-movil">Cerrar el libro</span></button>
    </div>
    <div class="cr-panel" id="cr-panel" role="dialog" aria-label="Buscar y filtrar escenas" hidden></div>
  </header>
  <div class="cr-libro" id="cr-libro" data-cinta="leer">
    <div class="cr-cintas lgus" role="tablist" aria-label="Secciones de la Crónica" id="cr-cintas"></div>
    <div class="cr-menu-mas" id="cr-menuMas" role="menu" aria-label="Más secciones" hidden></div>
    <div class="cr-cuero" aria-hidden="true">${cant}</div>
    <div class="cr-pliego" id="cr-pliego" role="tabpanel">
      <section class="cr-pag izq" id="cr-pagIzq" aria-label="Página izquierda">
        <div class="cr-int"><p class="cr-cab-pag" id="cr-hIzq"></p><div class="cr-cuerpo cr-flujo" id="cr-cIzq"></div><div class="cr-pie" id="cr-fIzq"></div>
          <div class="cr-medidor cr-flujo" id="cr-medidor" aria-hidden="true"></div></div>
      </section>
      <section class="cr-pag der" id="cr-pagDer" aria-label="Página derecha">
        <div class="cr-int"><p class="cr-cab-pag" id="cr-hDer"></p><div class="cr-cuerpo cr-flujo" id="cr-cDer"></div><div class="cr-pie" id="cr-fDer"></div></div>
        <span class="cr-esquina" aria-hidden="true"></span>
      </section>
    </div>
    <div class="cr-coinc" id="cr-coinc" hidden></div>
  </div>
  <p class="sr" id="cr-avisos" role="status" aria-live="polite"></p>
</div>`;
  /* deslizar para pasar página (táctil) */
  let tx=null;const pl=q('#cr-pliego');
  pl.addEventListener('pointerdown',ev=>{if(ev.pointerType!=='mouse'&&(V.cinta==='leer'||(V.cinta==='pnj'&&!V.npcSel)))tx={x:ev.clientX,y:ev.clientY};});
  pl.addEventListener('pointerup',ev=>{if(!tx)return;const dx=ev.clientX-tx.x,dy=ev.clientY-tx.y;tx=null;if(Math.abs(dx)>50&&Math.abs(dy)<60){if(dx<0)sig();else ant();}});
  pl.addEventListener('pointercancel',()=>{tx=null;});
  /* cambios de tamaño: se vuelve a paginar conservando la página que se lee */
  if(window.ResizeObserver)new ResizeObserver(()=>{clearTimeout(tRs);tRs=setTimeout(()=>{
    if(!V.abierto||V.tapa||curView()!=='cronica')return;
    const r=q('#cr-cIzq').getBoundingClientRect();
    if(Math.floor(r.height)-2===PG.H&&Math.floor(r.width)===PG.W)return;
    const act=document.activeElement,foco=act&&act.id&&act.closest('#view-cronica')?'#'+CSS.escape(act.id):'';
    repagina();render();enfoca(foco);
  },120);}).observe(q('#cr-cIzq'));
}
/* por debajo de 900 px el libro ocupa el alto que queda en la ventana (sin desplazar la página); desde 900 manda la cubierta común */
function crMide(){
  const v=document.getElementById('view-cronica'),vi=v&&v.querySelector('.cr-vista');if(!vi||v.hidden)return;
  if(innerWidth>=900){if(vi.style.getPropertyValue('--cr-alto'))vi.style.removeProperty('--cr-alto');return;}
  const top=vi.getBoundingClientRect().top+scrollY,bs=getComputedStyle(document.body);
  let abajo=(parseFloat(bs.paddingBottom)||0)+8;
  const lg=document.getElementById('legal');if(lg){const cs=getComputedStyle(lg);if(cs.display!=='none'&&cs.position!=='fixed')abajo+=lg.offsetHeight+(parseFloat(cs.marginTop)||0)+(parseFloat(cs.marginBottom)||0);}
  const h=Math.max(460,Math.round(innerHeight-top-abajo))+'px';
  if(vi.style.getPropertyValue('--cr-alto')!==h)vi.style.setProperty('--cr-alto',h);
}
/* entrar en #cronica[/<cinta o id de sesión>] (desde showView) */
function crRuta(slug){
  if(jugSinPj())return;   // B6: sin un personaje suyo unido a la campaña, el jugador no ve La Crónica (showView ya pinta el aviso)
  crMonta();if(!montado)return;
  const nuevo=!V.abierto;
  M=construyeModelo();
  if(nuevo){L=lectorCarga();Object.assign(V,{panel:false,masAb:false,npcSel:null,evSel:null,tlSel:null,q:'',tipos:[],lugares:[],npcPag:0,vistaI:'',vistaD:''});}
  B=construyeBloques();PG.firma='';V.abierto=true;
  const s=String(slug||''),eraTapa=!nuevo&&V.tapa;
  /* la portada cerrada: solo al entrar por #cronica (la estantería, Campaña › Jugar); las rutas profundas (cinta o capítulo) abren el libro
     directamente, y si en esta sesión ya estaba abierto (volver del diario, recargar) también */
  if(nuevo)V.tapa=!s&&!crRecordada();else if(s)V.tapa=false;
  if(!V.tapa)crRecuerda(true);
  if(CINTAS_K.includes(s)&&s!=='leer'){V.cinta=s;if(nuevo||!V.ancla)V.ancla=L.pos||{bid:'portadilla',w:0};}
  else if(s&&M.caps.some(c=>c.id===s)){V.cinta='leer';V.ancla={bid:s+':cab',w:0};}
  else if(s==='inicio'){V.cinta='leer';V.ancla={bid:'portadilla',w:0};}
  else if(nuevo||s==='leer'||!s){V.cinta='leer';V.ancla=nuevo||s?(L.pos||{bid:'portadilla',w:0}):V.ancla;}
  V.pag=0;
  pintaTapa();
  crMide();try{libroMide();}catch{}
  render();
  if(nuevo&&V.tapa){
    enfoca('#cr-ptAbrir');
    requestAnimationFrame(()=>{if(curView()!=='cronica'||!V.tapa)return;crMide();enfoca('#cr-ptAbrir');
      aviso('La Crónica, cerrada. '+(L.pos?'«Continuar donde lo dejé» la abre en tu marcapáginas.':'«Empezar a leer» la abre por el principio.'));});
  }
  else if(nuevo||eraTapa){
    const foco=V.cinta==='leer'?'#cr-btnSig':FOCO_CINTA[V.cinta]||'#cr-tc-'+V.cinta;
    requestAnimationFrame(()=>{if(curView()!=='cronica')return;crMide();render();enfoca(foco);
      aviso(V.cinta==='leer'?`Crónica abierta en la página ${V.pag+1} de ${PG.pages.length}.`:'Crónica abierta.');});
  }
}
/* la portada cerrada (el libro antes de abrirlo, como en el prototipo): cubierta de cuero negro con plata, el título, la campaña, el progreso
   y, al jugador, la insignia «N nuevos» (cuántos capítulos sin leer, nunca cuáles). Se abre con sus botones (clic, Intro o Espacio) */
function pintaTapa(){
  const pt=q('#cr-portada');if(!pt)return;
  pt.hidden=!V.tapa;q('#cr-barra').hidden=V.tapa;q('#cr-libro').hidden=V.tapa;
  if(!V.tapa||!M||!L)return;
  const pr=progreso(),p0=M.proximas[0],hoy=!!p0&&(abierta(p0)||p0.fecha===HOY());
  q('#cr-ptCamp').textContent=CAMPANA();
  const av=q('#cr-ptHoy');av.hidden=!hoy;   // aviso discreto, sin el nombre de la sesión
  av.innerHTML=hoy?`<span class="cr-punto" aria-hidden="true"></span>${p0.estado==='en curso'?'Sesión en curso ahora':p0.estado==='en pausa'?'Sesión en pausa':'Hoy hay sesión'}`:'';
  const nCap=M.caps.length===1?'1 capítulo publicado':M.caps.length+' capítulos publicados';
  q('#cr-ptCartela').innerHTML=esDM()
    ?`<p><b>Vista previa del máster</b> · ${nCap}</p><p>Lo mismo que leen tus jugadores: solo lo publicado</p>`
    :`<p><b>${esc(txtProg(pr))}</b></p><p>${!pr.total?'Cuando el máster publique la primera sesión, aparecerá aquí':pr.nuevos?`<span class="cr-insignia" id="cr-ptNuevos">${pr.nuevos===1?'1 nuevo':pr.nuevos+' nuevos'}</span> ${pr.nuevos===1?'capítulo sin leer':'capítulos sin leer'}`:'Estás al día'}</p>`;
  q('#cr-ptAcc').innerHTML=`<button type="button" class="cr-btn plata" id="cr-ptAbrir" data-cr="abrir" data-modo="seguir">${svg('i-marcador')}${L.pos?'Continuar donde lo dejé':'Empezar a leer'}</button>
    ${L.pos?'<button type="button" class="cr-btn cuero" id="cr-ptInicio" data-cr="abrir" data-modo="inicio">Desde el principio</button>':''}
    <button type="button" class="cr-btn cuero" id="cr-ptIndice" data-cr="abrir" data-modo="indice">${svg('i-indice')}Índice</button>
    <button type="button" class="cr-btn cuero" id="cr-ptProx" data-cr="abrir" data-modo="proximas">${svg('i-cal')}Próximas sesiones</button>`;
}
/* abrir la tapa: gira por el lomo como en el prototipo (650 ms); sin efectos o con «menos movimiento», en el acto. modo: seguir (el
   marcapáginas), inicio, indice o proximas */
let crAnim=false;
async function crAbre(modo){
  if(!V.abierto||!V.tapa||crAnim)return;
  const tapa=q('#cr-tapa');
  if(animar()&&tapa&&typeof tapa.animate==='function'&&document.visibilityState!=='hidden'){
    crAnim=true;let a=null;
    try{a=tapa.animate([{transform:'rotateY(0)',opacity:1},{transform:'rotateY(-96deg)',opacity:1,offset:.85},{transform:'rotateY(-104deg)',opacity:0}],{duration:650,easing:'cubic-bezier(.45, .05, .3, 1)',fill:'forwards'});
      await Promise.race([a.finished,new Promise(r=>setTimeout(r,900))]);}catch{/* cancelada */}
    crAnim=false;
    crAbreYa(modo);try{if(a)a.cancel();}catch{}
    return;
  }
  crAbreYa(modo);
}
function crAbreYa(modo){
  if(!V.abierto||!V.tapa||curView()!=='cronica')return;
  V.tapa=false;crRecuerda(true);
  if(modo==='indice'||modo==='proximas')V.cinta=modo;
  else{V.cinta='leer';V.ancla=modo==='inicio'||!L.pos?{bid:'portadilla',w:0}:L.pos;}
  if(!V.ancla)V.ancla=L.pos||{bid:'portadilla',w:0};
  V.pag=0;PG.firma='';
  pintaTapa();crMide();render();
  const foco=V.cinta==='leer'?'#cr-btnSig':FOCO_CINTA[V.cinta]||'#cr-tc-'+V.cinta;
  enfoca(foco);
  requestAnimationFrame(()=>{if(curView()!=='cronica'||V.tapa)return;crMide();render();enfoca(foco);
    aviso(V.cinta==='leer'?`Crónica abierta en la página ${V.pag+1} de ${PG.pages.length}.`:'Crónica abierta.');});
}
/* abierto durante la sesión (por campaña): cambiar de cinta o ir y volver del diario no la cierra. Cerrar (Esc o el botón) y salir a otra
   vista que no sea el diario lo olvidan: la próxima entrada por #cronica vuelve a la portada */
const CR_ABIERTA='cr-abierta';
function crRecordada(){try{return sessionStorage.getItem(CR_ABIERTA)===campId();}catch{return false;}}
function crRecuerda(si){try{if(si)sessionStorage.setItem(CR_ABIERTA,campId());else sessionStorage.removeItem(CR_ABIERTA);}catch{}}
/* al salir de la vista: se guarda el lector */
function crSale(){if(!V.abierto)return;lectorGuarda();V.abierto=false;V.panel=false;V.masAb=false;
  if(!/^#diario\//.test(location.hash))crRecuerda(false);}
function crCierra(){crRecuerda(false);lectorGuarda();location.hash=V.vuelta||'#inicio';}
/* llega algo de la campaña (scApply): con el libro abierto y sin escribir en él, se rehace con lo nuevo conservando la página (con la
   portada cerrada, se repinta la portada) */
function crAlLlegar(){
  if(!V.abierto||curView()!=='cronica'||jugSinPj())return;
  const a=document.activeElement;if(a&&a.closest&&a.closest('#view-cronica')&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return;
  const an=V.cinta==='leer'?(V.ancla||anclaDe(V.pag)):V.ancla;
  M=construyeModelo();B=construyeBloques();PG.firma='';V.ancla=an;
  if(V.tapa){const f=document.activeElement&&document.activeElement.id;pintaTapa();if(f&&f.startsWith('cr-pt'))enfoca('#'+CSS.escape(f));return;}
  render();
}
/* para los tests y la consola: cambia de cinta aunque esté en «Más»; y el estado */
const crCinta=k=>ACC.cinta({dataset:{k},classList:{contains:()=>false},closest:()=>null});
const crEstado=()=>({V,L,M,PG});
/* para la estantería (tanda 5), sin abrir el libro: cuántos capítulos publicados no ha leído el jugador (según su lector guardado) y la
   próxima sesión ('en curso', 'hoy' o su fecha corta). Solo el hecho: ni nombres ni texto. El máster no tiene novedades (vista previa).
   Barato: el libro (scCronica) solo se rehace cuando cambia la firma de sus datos de origen (campaña, rol, día y las copias «pub_<id>»: cada
   copia que llega de la sincronización es un objeto nuevo con su «editado»); se guardan solo los ids de los capítulos y la próxima sesión.
   Los leídos NO van en la memoria: se leen cada vez del lector, así el aviso desaparece en cuanto se lee. */
let NOV={firma:null,caps:[],prox:null};
function novFirma(){
  let r='';try{r=Store.campaigns.rol();}catch{}
  let f=campId()+'|'+r+'|'+HOY()+'|'+CP.length;
  for(const x of CP){const id=x&&String(x.id||'');if(!id.startsWith('pub_'))continue;const c=x.campos||{};
    f+='|'+id+':'+x.editado+':'+String(x.texto||'').length+':'+(c.estado||'')+':'+(c.fecha||'');}
  return f;
}
function crNovedades(){
  const nada={nuevos:0,prox:''};
  if(esDM()||jugSinPj())return nada;
  if(NOV.firma===null||NOV.firma!==novFirma()){
    let D=null;try{D=scCronica();}catch{return nada;}   // scCronica carga CP si aún no estaba: la firma se toma después
    const p=D&&Array.isArray(D.proximas)?D.proximas[0]:null;
    NOV={firma:novFirma(),caps:(D&&Array.isArray(D.caps)?D.caps:[]).map(c=>c.id),prox:p?{estado:p.estado,fecha:p.fecha}:null};
  }
  const l=V.abierto&&L?L:lectorLee(),leidos=new Set(l.leidos),p=NOV.prox;
  const prox=!p?'':p.estado==='en curso'?'en curso':p.estado==='en pausa'?'en pausa':p.fecha===HOY()?'hoy':p.fecha?fCorta(p.fecha):'';
  return {nuevos:NOV.caps.filter(id=>!leidos.has(id)).length,prox};
}

/* ---------- escuchas delegadas (solo dentro de #view-cronica) ---------- */
document.addEventListener('click',ev=>{
  if(!(ev.target instanceof Element)||!ev.target.closest('#view-cronica'))return;
  const el=ev.target.closest('[data-cr]');if(!el)return;
  if(el.getAttribute('aria-disabled')==='true'&&el.dataset.cr!=='quitaFiltros')return;
  const f=ACC[el.dataset.cr];if(f){ev.preventDefault();f(el);}
});
document.addEventListener('pointerdown',ev=>{   // fuera del panel o del menú «Más», se cierran
  if(!V.abierto||!(ev.target instanceof Element))return;
  if(V.panel&&!ev.target.closest('#cr-panel, #cr-btnFiltros')){V.panel=false;render();}
  if(V.masAb&&!ev.target.closest('#cr-menuMas, #cr-tc-mas')){V.masAb=false;render();}
});
let tQ=0;
document.addEventListener('input',ev=>{
  const el=ev.target;if(!el.dataset||el.dataset.crc!=='q'||!el.closest('#view-cronica'))return;
  V.q=el.value.slice(0,80);
  for(const x of [q('#cr-q'),q('#cr-q2')])if(x&&x!==el)x.value=V.q;
  clearTimeout(tQ);tQ=setTimeout(()=>{const id=el.id;render();const n=document.getElementById(id);if(n&&document.activeElement!==n){n.focus();n.setSelectionRange(n.value.length,n.value.length);}
    const ps=paginasCoinc();if(V.q.trim())aviso(ps.length?`«${V.q.trim()}» aparece en ${ps.length===1?'1 página':ps.length+' páginas'}. Pulsa Intro para ir a la siguiente.`:`«${V.q.trim()}» no aparece en la Crónica.`);},220);
});
document.addEventListener('change',ev=>{
  const el=ev.target;if(!el.dataset||el.dataset.crc!=='nuevaPag'||!el.closest('#view-cronica'))return;
  L.nuevaPag=el.checked;lectorGuarda();B=construyeBloques();PG.firma='';render();enfoca('#cr-ajNueva');
  aviso(L.nuevaPag?'Cada capítulo empieza ahora en una página nueva.':'La Crónica vuelve a leerse sin cortes entre capítulos.');
});
document.addEventListener('keydown',ev=>{
  if(!V.abierto||curView()!=='cronica'||ev.defaultPrevented)return;
  if(document.querySelector('dialog[open]'))return;   // un diálogo de la app por encima: es suyo
  const el=ev.target,tag=el&&el.tagName||'',enCampo=tag==='INPUT'||tag==='SELECT'||tag==='TEXTAREA';
  const dentro=el instanceof Element&&!!el.closest('#view-cronica'),libre=el===document.body||el===document.documentElement||dentro;
  if(!libre)return;
  if(V.tapa){if(ev.key==='Escape'&&!crAnim){ev.preventDefault();crCierra();}return;}   // la portada: Esc cierra el libro entero; sus botones abren
  if(ev.key==='Enter'&&el.dataset&&el.dataset.crc==='q'){ev.preventDefault();clearTimeout(tQ);render();ACC.coincSig();return;}
  if(el.getAttribute&&el.getAttribute('role')==='tab'&&el.closest('#cr-cintas')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(ev.key)){
    ev.preventDefault();
    const bs=qa('#cr-cintas .cr-cinta'),i=bs.indexOf(el);   // solo las cintas a la vista; llegar a «Más» la enfoca sin abrirla
    const j=ev.key==='Home'?0:ev.key==='End'?bs.length-1:(i+(ev.key==='ArrowRight'||ev.key==='ArrowDown'?1:-1)+bs.length)%bs.length;
    if(bs[j].dataset.k==='mas'){bs.forEach(b=>b.tabIndex=-1);bs[j].tabIndex=0;bs[j].focus();return;}
    ACC.cinta(bs[j]);return;
  }
  if(ev.key==='Escape'){
    if(V.panel){ev.preventDefault();V.panel=false;render();enfoca('#cr-btnFiltros');return;}
    if(V.masAb){ev.preventDefault();V.masAb=false;render();enfoca('#cr-tc-mas');return;}
    if(V.cinta==='pnj'&&V.npcSel){ev.preventDefault();ACC.npcVolver();return;}
    if(V.cinta==='eventos'&&V.evSel){ev.preventDefault();ACC.evVolver();return;}
    if(tag==='INPUT'&&el.dataset.crc==='q'&&el.value){ev.preventDefault();el.value='';V.q='';render();enfoca('#'+el.id);return;}
    ev.preventDefault();crCierra();return;
  }
  const album=V.cinta==='pnj'&&!V.npcSel;
  if((V.cinta!=='leer'&&!album)||enCampo||ev.altKey||ev.ctrlKey||ev.metaKey)return;
  if(album&&(ev.key==='Home'||ev.key==='End')){ev.preventDefault();const p=ev.key==='Home'?0:alinea(npcPaginas()-1);if(p!==V.npcPag)nav(()=>{V.npcPag=p;},p>V.npcPag?'forward':'backward');return;}
  if(ev.key==='ArrowRight'||ev.key==='PageDown'){ev.preventDefault();sig();}
  else if(ev.key==='ArrowLeft'||ev.key==='PageUp'){ev.preventDefault();ant();}
  else if(ev.key==='Home'){ev.preventDefault();irPag(0);}
  else if(ev.key==='End'){ev.preventDefault();irPag(PG.pages.length-1);}
});
addEventListener('resize',()=>{if(V.abierto&&curView()==='cronica')crMide();});
ancho.addEventListener('change',()=>{if(V.abierto&&!V.tapa&&curView()==='cronica'){const a=V.ancla||anclaDe(V.pag);PG.firma='';crMide();repagina(a);render();}});
addEventListener('pagehide',()=>{if(L)lectorGuarda();});
/* Cerrar vuelve a donde se estaba (la portada, el libro de campaña…); si se entró directo, a la portada */
addEventListener('hashchange',e=>{const n=String(e.newURL||''),o=String(e.oldURL||''),h=o.indexOf('#')<0?'':o.slice(o.indexOf('#'));
  if(/#cronica(\/|$)/.test(n)&&!/#cronica(\/|$)/.test(o))V.vuelta=h&&h!=='#'?h:'#inicio';});
export {crRuta,crSale,crCierra,crAlLlegar,crCinta,crEstado,crMide,crNovedades,crCopiaDiario};
