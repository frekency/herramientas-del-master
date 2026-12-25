
window.MapasTacticos=(()=>{
/* Varios mapas tácticos a la vez (combates y persecuciones). Puro: no toca el DOM ni el `state` global; muta el objeto que recibe.
   El estado raíz `s` es el mapa EN FOCO con su forma de siempre (creatures, order, active, turnIdx…). En la raíz se añaden:
   mapasTacticos: [{id,nombre,tipo:'combate'|'persecucion',mesa:'sigue'|'fija',ventana:1..8,capa,encId}] en orden de pestaña (incluye el que está en foco).
   Opcionales, solo si no son los de por defecto: mesaNombre:true (la mesa enseña el nombre del mapa; por defecto no) y mesaZoom:false (la mesa enseña el mapa entero
   aunque el máster haga zoom; por defecto lo sigue), mesaReal:false (sin tamaño real) y mesaPJ:true (la mesa enseña la ficha de los personajes; por defecto solo su
   hueco, porque su miniatura está encima). Los cambia ajustarMesaVista.
   encId: id del encuentro guardado (PRESETS) donde se guarda su partida sin terminar (js/combate/partida-encuentro.js), o null
   mapaFoco: id del mapa en foco · mapasDormidos: {[id]:{creatures,order,active,turnIdx,round,total,log,summary,ev,expanded}} de los demás.
   Lo compartido (factions, skipDead, hpMode…) queda en la raíz. Invariante: cada criatura (id) y cada personaje (fid) en un solo mapa.
   Campo opcional de cada criatura: origen {tipo:'mapa'|'persecucion', id, nombre, ts}, de dónde viene si la han movido (marca visible «De: …»). `mover` lo pone,
   lo quita si vuelve a ese mapa, y `quitarOrigen` lo borra a mano. Una criatura sin el campo (datos antiguos) no lleva marca. Las persecuciones usan la misma forma.
   Un mapa de tipo 'persecucion' lleva, además, el campo OPCIONAL `persecucion` (el estado de js/combate/persecucion-core.js, o null mientras no lo tenga): solo existe en ese tipo
   (un combate no lo tiene, así su forma guardada no cambia) y viaja con enfocar como los demás datos del mapa. Sus criaturas siguen en `creatures` (una sola ubicación) y la
   persecución solo las referencia por id. `active` queda en false en una persecución: «en marcha» lo dice su fase (resumen().fase).
   EXPLORACIÓN Y COMBATE son dos momentos del mismo mapa: sin `active` se explora (nadie tiene turno) y con `active` hay combate. Un combate puede empezar solo con algunas de las
   criaturas del mapa: las demás llevan `fuera:true` (están en el tablero, pero sin turno y al final del orden) y la marca se borra al terminar.
   Un mapa de EXPLORACIÓN lleva en su pestaña `explora:true` (js/combate/exploracion.js lo enseña en #explorar): `modo` dice en cuál de las dos pantallas toca verlo. Otros opcionales de la
   pestaña: `escena` {s,e,m,enc} (la sesión, la escena y el mapa o el encuentro de esa escena del que salió, para volver a él en vez de abrir otro), `vuelta` (el mapa de exploración al que se
   vuelve cuando acabe este combate) y `sitios` {[id de criatura]:{x,y}} (en uno de exploración, las casillas de quienes se fueron a un combate en otro mapa: `llevar` las repone al volver).
   Cualquier mapa (combate o persecución) puede llevar, además, el campo OPCIONAL `mapa` (tanda M): SU PROPIO mapa, con la imagen de fondo, la cuadrícula y las salidas. Solo existe
   cuando se le ha puesto uno (sin él, la forma guardada es la de siempre) y viaja con enfocar y con la partida. La imagen NO va dentro: el mapa guarda solo su referencia (`nid`, una nota
   de la campaña con imagen: galería o lugar con mapa, que ya se sincroniza por elementos y con su tope de tamaño; o `url`, un enlace https) más las dimensiones en píxeles que midió
   la interfaz. Las criaturas llevan su casilla en `pos` {x,y} (enteros, esquina superior izquierda de su huella) solo mientras su mapa tiene mapa; moverlas a otro mapa la quita.
   Tanda D (huida y transiciones): un mapa de tipo 'combate' puede llevar, además, el campo OPCIONAL `huidas` (lista de criaturas completas que han huido del combate, cada una con su marca
   `huyo` {ts, r}). Solo existe mientras haya alguna (sin ella la forma guardada es la de siempre). Una criatura que huyó SIGUE siendo de ese mapa (una sola ubicación): no está en `creatures`
   ni en `order` (no cuenta como muerta, caída ni en pie, no tiene turno ni casilla), conserva PG, estados e iniciativa y puede reaparecer (`reaparecer`: vuelve a la iniciativa, o pasa a otro mapa).
   Las `salidas` de un mapa propio ({id,x,y,w?,h?,destino,nombre}: una casilla o una zona de w×h casillas, y el mapa al que llevan) las usa `pasar`: lleva criaturas al mapa de destino (como `mover`,
   en el orden de iniciativa del origen) y las coloca en su cuadrícula, junto a la salida de vuelta si la hay.
   QUÉ VE CADA UNA (campos opcionales de la criatura): `dir`, hacia dónde mira en grados (0 arriba, 90 a la derecha); la pone cada movimiento (`colocar`) o `girar`, y sin ella (recién puesta) ve alrededor.
   `luz`, la que lleva encendida. `vosc`, `vciega`, `valc` (casillas) y `vang` (grados), lo que se cambia solo en ese token respecto a su ficha (js/combate/sentidos-core.js).
   MONTURAS Y TRANSPORTES son criaturas del mapa como las demás (CA, PG y nombre propios) con `mnt` {t:'m' montura | 't' transporte, plazas, tam (casillas), sp (velocidad, texto), fid?, mid?, nid?}; fid y mid dicen de qué
   ficha y cuál de sus monturas es, y nid y mid, de qué nota de grupo. Quien va encima lleva en `mont` el id de la suya y ocupa una casilla de su huella. Van juntos: mover la montura lleva a sus jinetes, y
   mover a un jinete fuera de la huella mueve la montura entera; de un transporte, en cambio, se baja (`destino` lo dice sin hacerlo). Lo mismo al pasar de mapa, huir o quitarla del tablero (`juntos`). */
const CAMPOS=['creatures','order','active','turnIdx','round','total','log','summary','ev','expanded'];
const OPCIONALES=['persecucion','mapa','huidas'],SOLO_PER=['persecucion'];
/* límites del mapa propio: casilla en píxeles de la imagen, lado en casillas (sin imagen se elige; con imagen sale de sus píxeles), píxeles de la imagen, salidas por mapa.
   Una casilla son 5 pies (1,5 m), la misma que usa la persecución (Persecucion.aMetros) */
const MAPA={casilla:{min:8,max:400,def:70},lado:{min:1,max:200},colsDef:30,filasDef:20,pxMax:8192,salidasMax:24,pies:5,metros:1.5};
const TIPOS=['combate','persecucion'],MESAS=['sigue','fija'],MAX_MAPAS=12,ORIGENES=['mapa','persecucion'];
const int=(v,a,b,d=0)=>{v=Math.trunc(Number(v));return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;};
const txt=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';
const idOk=x=>typeof x==='string'&&/^[a-z0-9]{1,24}$/i.test(x);
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const nombreDe=t=>t==='combate'?'Combate':t==='persecucion'?'Persecución':'Mapa';
/* origen de una criatura saneado, o null si no vale. `aqui`: el mapa donde está ahora (una marca «viene de este mismo mapa» no tiene sentido y se quita) */
function normOrigen(o,aqui){
  if(!obj(o)||!ORIGENES.includes(o.tipo))return null;
  const id=idOk(o.id)?o.id:null,nombre=txt(o.nombre,60);
  if(o.tipo==='mapa'&&(!id||id===aqui))return null;
  if(!id&&!nombre)return null;
  return {tipo:o.tipo,id,nombre,ts:int(o.ts,0,8.64e15,0)};
}
// el nombre con que se enseña un origen: el actual del mapa si todavía existe (por si lo renombraron), si no el que se guardó
function nombreOrigen(s,o){
  if(!obj(o))return '';
  if(o.tipo==='mapa'&&Array.isArray(s.mapasTacticos)){const m=s.mapasTacticos.find(x=>x&&x.id===o.id);if(m&&m.nombre)return m.nombre;}
  return txt(o.nombre,60);
}
// los datos de un mapa vacío (ev con la misma forma que Eventos.crear([])); el de una persecución lleva además `persecucion:null`
const vacio=tipo=>({creatures:[],order:[],active:false,turnIdx:0,round:1,total:0,log:[],summary:null,
  ev:{lista:[],hecho:{},descartado:{},retorno:{},pend:[],reloj:{acum:0,corre:false,desde:0}},expanded:null,...(tipo==='persecucion'?{persecucion:null}:{})});
// id nuevo que no choca con ninguno de `usados` (pestañas y datos dormidos)
function nuevoId(usados){let id;do id='m'+Math.random().toString(36).slice(2,9);while(usados.has(id));return id;}
const usadosDe=s=>new Set([...(Array.isArray(s.mapasTacticos)?s.mapasTacticos.map(m=>m&&m.id):[]),...Object.keys(obj(s.mapasDormidos)?s.mapasDormidos:{})]);
const meta=(id,m={})=>({id,nombre:txt(m.nombre,60)||nombreDe(TIPOS.includes(m.tipo)?m.tipo:'combate'),tipo:TIPOS.includes(m.tipo)?m.tipo:'combate',
  mesa:MESAS.includes(m.mesa)?m.mesa:'sigue',ventana:int(m.ventana,1,8,1),capa:txt(m.capa,60)||null,encId:idOk(m.encId)?m.encId:null,
  ...(m.mesaNombre===true?{mesaNombre:true}:{}),...(m.mesaZoom===false?{mesaZoom:false}:{}),...(m.mesaReal===false?{mesaReal:false}:{}),...(m.mesaPJ===true?{mesaPJ:true}:{}),
  ...(m.explora===true&&m.tipo!=='persecucion'?{explora:true}:{}),...escenaDe(m.escena),...(idOk(m.vuelta)&&m.vuelta!==id?{vuelta:m.vuelta}:{}),...sitiosDe(m.sitios)});
const refOk=x=>typeof x==='string'&&/^[\w-]{1,80}$/.test(x);
function escenaDe(e){return obj(e)&&refOk(e.s)&&refOk(e.e)&&(refOk(e.m)||refOk(e.enc))?{escena:{s:e.s,e:e.e,...(refOk(e.m)?{m:e.m}:{enc:e.enc})}}:{};}
function sitiosDe(o){
  const r={};if(obj(o))for(const [k,p] of Object.entries(o).slice(0,200))if(refOk(k)&&obj(p)&&Number.isFinite(p.x)&&Number.isFinite(p.y))r[k]={x:int(p.x,0,199),y:int(p.y,0,199)};
  return Object.keys(r).length?{sitios:r}:{};
}
// cada campo que falta o no encaja vuelve al valor de un mapa vacío (mismo criterio que load() de la app)
function rellenar(d){
  const e=vacio();
  for(const k of CAMPOS){if(e[k]===null){if(d[k]===undefined)d[k]=null;}
    else if(Array.isArray(e[k])!==Array.isArray(d[k])||typeof e[k]!==typeof d[k]||(typeof e[k]==='object'&&!d[k]))d[k]=e[k];}
  return d;
}
const datos=(s,id)=>id===s.mapaFoco?s:(obj(s.mapasDormidos)&&obj(s.mapasDormidos[id])?s.mapasDormidos[id]:null);
const fichaDe=(s,id)=>s.mapasTacticos.find(m=>m.id===id);
// la pantalla en que toca ver un mapa: 'explorar' (el suyo, mientras no haya combate ni un final sin cerrar) o 'combate'
function modo(s,id=s.mapaFoco){asegurar(s);const m=fichaDe(s,id),d=m&&datos(s,id);return m&&m.explora&&!d.active&&!d.summary?'explorar':'combate';}
const existe=(s,id)=>Array.isArray(s.mapasTacticos)&&s.mapasTacticos.some(m=>m.id===id);
const asegurar=s=>{if(!Array.isArray(s.mapasTacticos)||!existe(s,s.mapaFoco)||!obj(s.mapasDormidos))norm(s);};
// orden sin repetidos ni ausentes, conservando a quien tiene el turno (como fixOrder)
function arreglarOrden(d){
  const ids=new Set(d.creatures.map(c=>c.id)),curId=d.order[d.turnIdx],vistos=new Set();
  d.order=d.order.filter(id=>ids.has(id)&&!vistos.has(id)&&vistos.add(id));
  for(const c of d.creatures)if(!vistos.has(c.id)){vistos.add(c.id);d.order.push(c.id);}
  const i=d.order.indexOf(curId);
  d.turnIdx=i>=0?i:Math.max(0,Math.min(int(d.turnIdx,0,1e6,0),d.order.length-1));
}
// mismo criterio que cmpInit de la app; los bandos son los de la raíz (comunes a todos los mapas)
function comparador(s){
  const fac=id=>(Array.isArray(s.factions)?s.factions:[]).find(f=>f&&f.id===id)||{pc:false};
  return (a,b)=>(a.fuera?1:0)-(b.fuera?1:0)||(b.init??-99)-(a.init??-99)||(b.initBonus||0)-(a.initBonus||0)||(fac(b.factionId).pc-fac(a.factionId).pc);
}

/* ---------- mapa propio de un mapa táctico (tanda M) ----------
   {v:1, nid|null, url|null, w, h, casilla, offx, offy, cuad, cols, filas, salidas, niebla?, plant?}. `plant` (opcional): un mapa de la propia app (js/combate/plantillas-mapa-core.js) en lugar de una imagen; si es de tamaño fijo, manda en la cuadrícula. `niebla` (opcional): la niebla de guerra (js/combate/niebla-core.js). nid (nota de la campaña con imagen) manda sobre url (https). w y h son los píxeles de la imagen
   `plano` (opcional): sus paredes, puertas, ventanas, habitaciones y luz (js/combate/plano-core.js).
   (0 y 0 si no hay imagen o aún no se midió). La cuadrícula parte del píxel (offx, offy) de la imagen y cada casilla mide `casilla` px; con imagen, cols y filas salen de ella
   (las casillas enteras que caben); sin imagen se eligen (el tablero mide cols×casilla por filas×casilla). `cuad`: si se dibuja la cuadrícula. `propia` (opcional): el dibujo ya trae la suya y las casillas son esas; la de la app se ve muy suave para el máster y nada en la mesa.
   `salidas` (tanda D): [{id,x,y,w?,h?,destino,nombre}], solo con destino en otro mapa que exista. (x,y) es la esquina de la casilla o de la zona; w y h (casillas, 1 si faltan: no se guardan)
   son el ancho y el alto de la zona y se recortan para que quepa en el tablero. */
const nidOk=x=>typeof x==='string'&&/^[\w-]{1,80}$/.test(x);
const urlOk=x=>typeof x==='string'&&/^https:\/\/[^\s"'<>\\]{4,480}$/.test(x);
const num=(v,a,b,d)=>{v=Number(v);return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;};
const dec=v=>Math.round(v*100)/100;   // con un solo decimal, en un mapa de 60 casillas la última se va varios píxeles
const caben=v=>Math.floor(v+.03);   // 2048 px en casillas de 68,27 son 30, no 29,998
/* `op.ids`: los ids de los mapas que existen (las salidas a un mapa que no existe se quitan) y `op.aqui`: el id de este mapa (no hay salida a sí mismo). Idempotente; null si no es un mapa */
function normMapa(m,op={}){
  if(!obj(m))return null;
  const nid=nidOk(m.nid)?m.nid:null,url=!nid&&urlOk(m.url)?m.url:null;
  const plant=!nid&&!url&&window.PlantillasMapa?PlantillasMapa.de(m.plant):null;if(plant)m={...m,w:0,h:0,offx:0,offy:0,...plant.fija};
  let w=int(m.w,0,MAPA.pxMax,0),h=int(m.h,0,MAPA.pxMax,0);if(!(w&&h)){w=0;h=0;}
  const casilla=dec(num(m.casilla,MAPA.casilla.min,MAPA.casilla.max,MAPA.casilla.def));
  const off=v=>{v=Number(v);if(!Number.isFinite(v))return 0;const r=dec(((v%casilla)+casilla)%casilla);return r>=casilla?0:r;};
  const offx=off(m.offx),offy=off(m.offy),L=MAPA.lado;
  const cols=w?int(caben((w-offx)/casilla),L.min,L.max,L.min):int(m.cols,L.min,L.max,MAPA.colsDef);
  const filas=h?int(caben((h-offy)/casilla),L.min,L.max,L.min):int(m.filas,L.min,L.max,MAPA.filasDef);
  const salidas=[],vistos=new Set();
  for(const x of Array.isArray(m.salidas)?m.salidas:[]){
    if(salidas.length>=MAPA.salidasMax)break;
    if(!obj(x)||!idOk(x.destino)||x.destino===op.aqui||(op.ids&&!op.ids.has(x.destino)))continue;
    let id=idOk(x.id)&&!vistos.has(x.id)?x.id:null;for(let k=1;!id;k++)if(!vistos.has('s'+k))id='s'+k;
    vistos.add(id);
    const sw=int(x.w,1,cols,1),sh=int(x.h,1,filas,1),e={id,x:int(x.x,0,cols-sw,0),y:int(x.y,0,filas-sh,0),destino:x.destino,nombre:txt(x.nombre,40)};
    if(sw>1)e.w=sw;if(sh>1)e.h=sh;
    salidas.push(e);}
  const niebla=obj(m.niebla)&&window.Niebla?Niebla.norm(m.niebla,cols,filas):null;
  const plano=obj(m.plano)&&window.Plano?Plano.norm(m.plano):null;
  return {v:1,nid,url,w,h,casilla,offx,offy,cuad:m.cuad!==false,...(m.propia===true&&w?{propia:true}:{}),cols,filas,salidas,...(plant?{plant:plant.id}:{}),...(niebla?{niebla}:{}),...(plano?{plano}:{}),...(NOMBRES.includes(m.nombres)?{nombres:m.nombres}:{})};
}
/* ¿lleva su nombre debajo la ficha de `c`? Manda lo elegido para ella (`c.nomb`, true o false); si no, lo del mapa: todas (sin `nombres`), solo los personajes ('pj') o ninguna ('no') */
const NOMBRES=['pj','no'];
const verNombre=(m,c,pj)=>typeof c.nomb==='boolean'?c.nomb:m&&m.nombres==='no'?false:m&&m.nombres==='pj'?!!pj:true;
const anchoPx=m=>m.w||m.cols*m.casilla,altoPx=m=>m.h||m.filas*m.casilla;
// dónde empieza la cuadrícula en el tablero: el desplazamiento solo cuenta con imagen (sin ella el tablero mide justo cols×filas casillas)
const origen=m=>({x:m.w?m.offx:0,y:m.h?m.offy:0});
// la casilla que cae en el píxel (px, py) del tablero (puede salirse de él: limitar la recorta)
const celdaEn=(m,px,py)=>{const o=origen(m);return {x:Math.floor((px-o.x)/m.casilla),y:Math.floor((py-o.y)/m.casilla)};};
// la casilla (x, y) para una huella de tam×tam, dentro del tablero
const limitar=(m,x,y,tam=1)=>{tam=int(tam,1,8,1);return {x:int(x,0,Math.max(0,m.cols-tam),0),y:int(y,0,Math.max(0,m.filas-tam),0)};};
const posOk=p=>obj(p)&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const conPos=(d,c)=>obj(d.mapa)&&posOk(c.pos);
/* deja la `pos` de cada criatura de `d` válida para su mapa: recortada al tablero, o quitada si el mapa no existe o la posición no vale */
function limitarPos(d){
  for(const c of d.creatures||[]){
    if(!('pos' in c))continue;
    if(obj(d.mapa)&&posOk(c.pos))c.pos=limitar(d.mapa,Math.trunc(c.pos.x),Math.trunc(c.pos.y),c.mnt?c.mnt.tam:1);else{delete c.pos;delete c.dir;}}
  for(const c of d.creatures||[]){const j=montura(d,c);if(j&&j.pos){const p=c.pos||j.pos,k=j.mnt.tam-1;c.pos={x:int(p.x,j.pos.x,j.pos.x+k),y:int(p.y,j.pos.y,j.pos.y+k)};}}   // cada jinete, sobre su montura
}
/* ---------- monturas y transportes ---------- */
const MNT_T=['m','t'],MNT={plazas:200,tam:8};
function normMnt(o){
  if(!obj(o)||!MNT_T.includes(o.t))return null;const r={t:o.t};for(const k of ['fid','mid','nid'])if(refOk(o[k]))r[k]=o[k];
  return {...r,plazas:int(o.plazas,0,MNT.plazas,1),tam:int(o.tam,1,MNT.tam,2),sp:txt(o.sp,40)};
}
// la montura o el transporte en que va subida, o null
const montura=(d,c)=>c&&c.mont!=null&&!c.mnt?d.creatures.find(k=>k.id===c.mont&&obj(k.mnt))||null:null;
// las criaturas que van subidas en ella
const jinetes=(d,idMontura)=>d.creatures.filter(c=>{const j=montura(d,c);return !!j&&j.id===idMontura;});
// la huella de una criatura: la de una montura es suya; las demás, la que diga quien llama o sus sentidos
const huella=(c,t)=>int(obj(c.mnt)?c.mnt.tam:typeof t==='function'?t(c):t??GANCHO.sentidos(c).tam,1,8,1);
// los ids que van con esos: con una montura o un transporte, sus jinetes; con el jinete de una montura (de un transporte se baja él solo), ella y los demás
function juntos(d,ids){
  const de=id=>d.creatures.find(c=>c.id===id),r=new Set(ids);for(const id of ids){const j=montura(d,de(id));if(j&&j.mnt.t==='m')r.add(j.id);}
  for(const id of [...r]){const c=de(id);if(c&&c.mnt)for(const k of jinetes(d,id))r.add(k.id);}
  const ya=new Set(ids);return [...ids,...[...r].filter(id=>!ya.has(id))];
}
// nadie va en una montura que ya no está en su mapa
const suelta=d=>{for(const c of d.creatures)if('mont' in c&&!montura(d,c))delete c.mont;};
const pisan=(a,ta,b,tb)=>a.x<b.x+tb&&a.x+ta>b.x&&a.y<b.y+tb&&a.y+ta>b.y;
const encima=(p,t,j)=>p.x>=j.pos.x&&p.y>=j.pos.y&&p.x+t<=j.pos.x+j.mnt.tam&&p.y+t<=j.pos.y+j.mnt.tam;
// una casilla de la montura para una huella de t×t: libre de otros jinetes si queda alguna; si no, compartida
function asiento(d,j,c,t,tamDe){
  const L=jinetes(d,j.id).filter(k=>k!==c&&posOk(k.pos)),n=j.mnt.tam-t;
  for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){const p={x:j.pos.x+x,y:j.pos.y+y};if(!L.some(k=>pisan(p,t,k.pos,huella(k,tamDe))))return p;}
  return {x:j.pos.x,y:j.pos.y};
}
// pone sobre la montura a los jinetes que aún no tienen casilla en ella
function sienta(d,j,tamDe){const r=[];for(const c of jinetes(d,j.id)){const t=huella(c,tamDe);if(posOk(c.pos)&&encima(c.pos,t,j))continue;c.pos=asiento(d,j,c,t,tamDe);r.push(c);}return r;}
/* sube a `jinete` (id) en la montura o el transporte `idMontura`, si queda plaza y está al lado (o aún sin casilla). {ok, pos} */
function montar(s,id,jinete,idMontura,tamDe){
  asegurar(s);if(!existe(s,id))return {ok:false,error:'mapa inexistente'};
  const d=datos(s,id),c=d.creatures.find(k=>k.id===jinete),j=d.creatures.find(k=>k.id===idMontura);if(!c||!j)return {ok:false,error:'criatura inexistente'};
  if(!obj(j.mnt))return {ok:false,error:'no es una montura ni un transporte'};
  if(c.mnt)return {ok:false,error:'una montura no puede montarse en otra'};
  if(c.mont===j.id)return {ok:false,error:'ya va en ella'};
  if(jinetes(d,j.id).length>=j.mnt.plazas)return {ok:false,error:'no queda plaza'};
  if(!obj(d.mapa)||!posOk(j.pos))return {ok:false,error:'no está en el mapa'};
  const t=huella(c,tamDe),T=j.mnt.tam;if(t>T)return {ok:false,error:'no cabe en ella'};
  if(posOk(c.pos)&&Math.max(j.pos.x-(c.pos.x+t-1),c.pos.x-(j.pos.x+T-1),j.pos.y-(c.pos.y+t-1),c.pos.y-(j.pos.y+T-1))>1)return {ok:false,error:'está lejos'};
  c.pos=asiento(d,j,c,t,tamDe);c.mont=j.id;despeja(s,d,[c],tamDe);return {ok:true,pos:{...c.pos}};
}
/* baja a esos jinetes (id o lista) a la casilla libre más cercana a la que se llegue andando. {ok, bajados, sinSitio}: quien no tiene dónde bajar sigue montado */
function desmontar(s,id,ids,tamDe){
  asegurar(s);if(!existe(s,id))return {ok:false,error:'mapa inexistente'};
  const d=datos(s,id),m=d.mapa,bajados=[],sinSitio=[];
  for(const c of d.creatures.filter(k=>(Array.isArray(ids)?ids:[ids]).includes(k.id)&&montura(d,k))){
    if(!obj(m)||!posOk(c.pos)){delete c.mont;bajados.push(c.id);continue;}
    const t=huella(c,tamDe),D=distDe(m,c.pos,t),otras=d.creatures.filter(k=>k!==c&&posOk(k.pos)).map(k=>[k.pos,huella(k,tamDe)]);let b=null,bd=Infinity;
    for(let y=0;y+t<=m.filas;y++)for(let x=0;x+t<=m.cols;x++){const dx=Math.abs(x-c.pos.x),dy=Math.abs(y-c.pos.y),n=D?D.d[y*m.cols+x]:Math.max(dx,dy),q=n*1e6+dx*dx+dy*dy;
      if(n<0||q>=bd||otras.some(([p,k])=>pisan({x,y},t,p,k)))continue;b={x,y};bd=q;}
    if(!b){sinSitio.push(c.id);continue;}
    delete c.mont;c.pos=b;bajados.push(c.id);despeja(s,d,[c],tamDe);}
  return {ok:true,bajados,sinSitio};
}
/* lo que se movería de verdad al llevar la criatura `c` a (x, y): {q: la que se mueve, x, y, tam, modo}. modo: 'anda' ella; 'asiento', cambia de sitio en su montura; 'monta', se mueve la montura (la huella
   entera tiene que caber y, con paredes, poder llegar; si no hay forma, donde caiga); 'baja', deja el transporte */
function destinoEn(d,c,x,y,tam){
  const m=d.mapa,t=huella(c,tam),p=limitar(m,x,y,t),j=montura(d,c);if(!j)return {q:c,...p,tam:t,modo:'anda'};
  const en=posOk(c.pos),jp=posOk(j.pos);if(en&&jp&&encima(p,t,j))return {q:c,...p,tam:t,modo:'asiento'};
  if(j.mnt.t==='t'||en!==jp)return {q:c,...p,tam:t,modo:'baja'};
  const T=j.mnt.tam,ox=en?c.pos.x-j.pos.x:0,oy=en?c.pos.y-j.pos.y:0,D=en?distDe(m,j.pos,T):null,L=[];
  for(let b=0;b<T;b++)for(let a=0;a<T;a++){const X=p.x-a,Y=p.y-b;if(X>=0&&Y>=0&&X+T<=m.cols&&Y+T<=m.filas&&(!D||D.d[Y*m.cols+X]>=0))L.push({x:X,y:Y,v:Math.abs(a-ox)+Math.abs(b-oy)});}
  const k=L.sort((a,b)=>a.v-b.v)[0]||limitar(m,p.x-ox,p.y-oy,T);return {q:j,x:k.x,y:k.y,tam:T,modo:'monta'};
}
function destino(s,id,idCriatura,x,y,tam){
  asegurar(s);const d=existe(s,id)?datos(s,id):null,c=d&&obj(d.mapa)?d.creatures.find(k=>k.id===idCriatura):null;if(!c)return null;
  const {q,...r}=destinoEn(d,c,x,y,tam);return {id:q.id,...r};
}
/* Pone o cambia el mapa de un mapa táctico (`cambios` se fusiona con el que tenía). Dar `nid`, `url` o `plant` quita los otros dos; cambiar de imagen sin dar `w` y `h` los pone a 0
   (la interfaz los mide al cargarla). Recorta las posiciones al tablero nuevo. */
function ponerMapa(s,id,cambios){
  asegurar(s);
  if(!existe(s,id))return {ok:false,error:'mapa inexistente'};
  if(!obj(cambios))return {ok:false,error:'sin cambios'};
  const d=datos(s,id),prev=obj(d.mapa)?d.mapa:{};
  const q={...prev,...cambios};
  if(cambios.nid)q.url=q.plant=null;else if(cambios.url)q.nid=q.plant=null;else if(cambios.plant)q.nid=q.url=null;
  if(prev.plant&&!q.plant)Object.assign(q,{offx:0,offy:0,cuad:true},cambios);   // lo que venga después no hereda el marco de la plantilla ni su cuadrícula oculta
  if(('nid' in cambios||'url' in cambios)&&!('w' in cambios)&&(q.nid!==(prev.nid||null)||q.url!==(prev.url||null))){q.w=0;q.h=0;}
  if(!('propia' in cambios)&&['nid','url','plant'].some(k=>(q[k]||null)!==(prev[k]||null)))delete q.propia;   // era del dibujo que se va
  if(prev.plano&&!('plano' in cambios)&&(prev.nid||prev.url||prev.plant)&&['nid','url','plant'].some(k=>(q[k]||null)!==(prev[k]||null))&&!(q.w&&q.w===prev.w&&q.h===prev.h))delete q.plano;   // las paredes eran del dibujo que se va (con las mismas medidas vale: es otra versión del mismo mapa)
  if(q.plano&&q.plano.vid&&!('plano' in cambios)&&['nid','url','plant'].some(k=>(q[k]||null)!==(prev[k]||null))){q.plano={...q.plano};delete q.plano.vid;}   // pero su fondo animado taparía el dibujo nuevo
  const m=normMapa(q,{ids:new Set(s.mapasTacticos.map(x=>x.id)),aqui:id});
  if(m.plano&&prev.plano&&!('plano' in cambios)&&prev.w&&m.w===prev.w&&m.h===prev.h)m.plano=Plano.reescala(m.plano,prev,m);   // se ajusta la cuadrícula: las paredes siguen sobre el dibujo
  d.mapa=m;limitarPos(d);return {ok:true,mapa:m};
}
// quita el mapa de un mapa táctico y las casillas de sus criaturas
function quitarMapa(s,id){
  asegurar(s);
  if(!existe(s,id))return {ok:false,error:'mapa inexistente'};
  const d=datos(s,id);delete d.mapa;limitarPos(d);for(const c of d.creatures)delete c.mont;return {ok:true};
}
const esJugador=(s,c)=>(Array.isArray(s.factions)?s.factions:[]).some(f=>f&&f.id===c.factionId&&f.pc);
/* ---------- quién ve qué, con el plano del mapa ----------
   `sentidos(criatura)` → {tam, osc, ciega, alc?, ang?, dir?} en casillas y grados (js/combate/sentidos-core.js): lo pone la interfaz (js/combate/mapa-exploracion.js), que es quien conoce las fichas */
const GANCHO={sentidos:()=>({tam:1,osc:0,ciega:0})};
/* las luces que llevan las criaturas, hacia donde miran; quien aún no mira a ningún lado alumbra alrededor. Con `s`, solo las que cuentan para los jugadores: la de una criatura que el máster tiene
   oculta delataría dónde está */
const delata=(s,c)=>!!s&&!!c.oculto&&!esJugador(s,c);
const lucesDe=(d,s)=>d.creatures.filter(c=>c.luz&&!delata(s,c)&&posOk(c.pos)&&Plano.fuente(c.luz)).map(c=>{const t=huella(c);return {x:c.pos.x+t/2,y:c.pos.y+t/2,k:c.luz,...(Number.isFinite(c.dir)?{g:c.dir}:{a:360})};});
const nivelesDe=(d,s)=>Plano.niveles(d.mapa.plano,d.mapa.cols,d.mapa.filas,lucesDe(d,s));
// lo que necesita Plano.vista de una criatura: dónde está, sus sentidos y hacia dónde mira
const mirada=c=>({x:c.pos.x,y:c.pos.y,dir:c.dir,...GANCHO.sentidos(c),tam:huella(c)});
// lo que ve una criatura ahora mismo (Uint8Array, una por casilla). r: hasta dónde, si hay un tope
const veDe=(d,c,niv=nivelesDe(d),r)=>Plano.vista(d.mapa.plano,d.mapa.cols,d.mapa.filas,{...mirada(c),...(r?{r}:{})},niv);
// suma a `q` (o a uno nuevo) lo que ven esos personajes ahora
function junta(s,d,quienes,q){
  let niv=null;for(const c of quienes)if(posOk(c.pos)&&esJugador(s,c)){const v=veDe(d,c,niv??=nivelesDe(d,s),d.mapa.niebla.r);if(!q)q=v;else for(let i=0;i<v.length;i++)if(v[i])q[i]=1;}
  return q;
}
const hayNiebla=m=>!!m&&!!m.niebla&&m.niebla.on&&m.niebla.r>0;
// descubre lo que ven ahora los personajes (o solo `quienes`): al moverse, al girarse, al abrir una puerta, al encender una luz. `ya`: lo que se vio por el camino
function mira(s,d,quienes,ya=null){
  const m=d.mapa;if(!hayNiebla(m)||!m.plano)return;const q=junta(s,d,quienes||d.creatures,ya);if(q)m.niebla=Niebla.suma(m.niebla,q);
}
/* los personajes de los jugadores despejan la niebla al llegar a una casilla (cualquier camino pasa por colocar o autoColocar). Con plano, lo que ven de verdad entre todos (quien se mueve puede llevar la
   antorcha de otro); sin él, lo que tienen alrededor */
function despeja(s,d,L,tamDe,ya){
  const m=d.mapa;if(!hayNiebla(m))return;if(m.plano&&window.Plano)return mira(s,d,null,ya);
  for(const c of L)if(posOk(c.pos)&&esJugador(s,c))m.niebla=Niebla.circulo(m.niebla,c.pos.x,c.pos.y,huella(c,tamDe),Math.min(m.niebla.r,GANCHO.sentidos(c).alc??Infinity));
}
// las distancias andando desde `p` si el plano tiene algo que corte el paso; si no, null
const distDe=(m,p,t,max)=>m.plano&&window.Plano&&(m.plano.m.length||Plano.cosas(m.plano).length)?Plano.distancias(m.plano,m.cols,m.filas,{x:p.x,y:p.y,tam:t,...(max?{max}:{})}):null;
const rumbo=(a,b)=>(Math.round(Math.atan2(b.x-a.x,a.y-b.y)*180/Math.PI)+360)%360;
/* lleva a la criatura `q`, con sus jinetes, de donde está a `fin`. Todos miran hacia donde se mueven: en línea recta, hacia el destino; si hay que rodear, como en el último paso. Los personajes descubren lo
   que ven en cada paso. fijo: sin cambiar hacia dónde miran */
function anda(s,d,q,fin,t,fijo,tamDe){
  const m=d.mapa,a=posOk(q.pos)?q.pos:null;if(!a){q.pos=fin;const L=q.mnt?sienta(d,q,tamDe):[];despeja(s,d,[q,...L],tamDe);return;}
  const L=q.mnt?jinetes(d,q.id).filter(c=>posOk(c.pos)):[],van=[q,...L],dif=van.map(c=>[c.pos.x-a.x,c.pos.y-a.y]);
  const pon=(p,g)=>van.forEach((c,i)=>{c.pos={x:p.x+dif[i][0],y:p.y+dif[i][1]};if(g!==null&&!fijo)c.dir=g;});
  if(a.x===fin.x&&a.y===fin.y){despeja(s,d,van,tamDe);return;}
  const D=distDe(m,a,t,60),R=D&&Plano.camino(D,m.cols,fin.x,fin.y),pj=van.filter(c=>esJugador(s,c));let g=rumbo(a,fin),ya=null;
  if(R){
    if(pj.length&&hayNiebla(m))for(let i=0;i<R.length-1;i++){pon(R[i],rumbo(i?R[i-1]:a,R[i]));ya=junta(s,d,pj,ya);}
    if(R.length>Math.max(Math.abs(fin.x-a.x),Math.abs(fin.y-a.y)))g=rumbo(R[R.length-2],fin);}
  pon(fin,g);despeja(s,d,van,tamDe,ya);
}
/* lo que los personajes ven AHORA entre todos: {ve: Uint8Array o null (sin plano, sin niebla o sin personajes puestos: cuenta solo lo descubierto), niv: los niveles de luz para ellos, o null, todo: los de
   verdad, con la luz de las criaturas ocultas, para el tablero del máster}. Se guarda mientras nada cambie: se pregunta por cada ficha */
const VISTAS=new WeakMap();
function vista(s,d){
  const m=d&&d.mapa;if(!m||!m.plano||!window.Plano)return {ve:null,niv:null,todo:null};
  const n=m.niebla&&m.niebla.on?m.niebla:null,pj=n&&n.r&&m.plano.viva!==false?d.creatures.filter(c=>posOk(c.pos)&&esJugador(s,c)):[];
  const f=JSON.stringify([m.cols,m.filas,n?n.r:0,lucesDe(d),d.creatures.some(c=>c.luz&&delata(s,c))?lucesDe(d,s):0,pj.map(mirada)]),a=VISTAS.get(m.plano);if(a&&a.f===f)return a.v;
  const todo=nivelesDe(d),niv=d.creatures.some(c=>c.luz&&delata(s,c))?nivelesDe(d,s):todo;let ve=null;for(const c of pj){const v=veDe(d,c,niv,n.r);if(!ve)ve=v;else for(let i=0;i<v.length;i++)if(v[i])ve[i]=1;}
  const v={ve,niv,todo};VISTAS.set(m.plano,{f,v});return v;
}
/* ¿los jugadores no ven esta huella? Está entera bajo la niebla o, con plano, en un sitio que ahora no mira ninguno de sus personajes */
function tapada(s,d,c,tam=1){
  const m=d&&d.mapa;if(!m||!posOk(c.pos))return false;if(Niebla.tapada(m.niebla,c.pos.x,c.pos.y,tam))return true;
  const {ve}=vista(s,d);if(!ve)return false;
  for(let j=0;j<tam;j++)for(let i=0;i<tam;i++){const x=c.pos.x+i,y=c.pos.y+j;if(x<m.cols&&y<m.filas&&ve[y*m.cols+x]&&Niebla.visto(m.niebla,x,y))return false;}
  return true;
}
/* cambia el plano del mapa táctico `id` (`f(plano)` devuelve otro) y descubre lo que eso deja ver */
function cambiaPlano(s,id,f){
  asegurar(s);const d=existe(s,id)?datos(s,id):null;if(!d||!obj(d.mapa)||!window.Plano)return {ok:false,error:'el mapa no tiene mapa'};
  const p=Plano.norm(f(d.mapa.plano||Plano.vacio()));if(p)d.mapa.plano=p;else delete d.mapa.plano;
  mira(s,d);return {ok:true};
}
/* pone una criatura en una casilla (recortada para que quepa su huella `tam`); al ir de una a otra mira hacia donde se mueve, salvo con op.dir===false. Quien va en una montura la mueve entera (ver
   destinoEn). {ok, pos: dónde queda ella, movido: el id de la montura, si es la que se movió} */
function colocar(s,id,idCriatura,x,y,tam=1,op={}){
  asegurar(s);
  if(!existe(s,id))return {ok:false,error:'mapa inexistente'};
  const d=datos(s,id);if(!obj(d.mapa))return {ok:false,error:'el mapa no tiene mapa'};
  const c=d.creatures.find(k=>k.id===idCriatura);if(!c)return {ok:false,error:'criatura inexistente'};
  const {q,tam:t,modo,...fin}=destinoEn(d,c,x,y,tam),tamDe=k=>k===c?tam:GANCHO.sentidos(k).tam;
  if(modo==='asiento'){c.pos=fin;despeja(s,d,[c],tamDe);return {ok:true,pos:{...fin}};}
  if(modo==='baja')delete c.mont;
  anda(s,d,q,fin,t,!!op&&op.dir===false,tamDe);return {ok:true,pos:{...c.pos},...(q!==c?{movido:q.id}:{})};
}
/* gira esas criaturas (con una montura, también sus jinetes) hacia `dir` grados y descubre lo que ven ahora; con null, vuelven a mirar alrededor. {ok, giradas} */
function girar(s,id,ids,dir){
  asegurar(s);
  if(!existe(s,id))return {ok:false,error:'mapa inexistente'};
  if(dir!==null&&!Number.isFinite(dir))return {ok:false,error:'dirección no válida'};
  const d=datos(s,id),quien=new Set(Array.isArray(ids)?ids:[ids]);for(const c of d.creatures)if(c.mnt&&quien.has(c.id))for(const k of jinetes(d,c.id))quien.add(k.id);
  const L=d.creatures.filter(c=>quien.has(c.id)&&conPos(d,c));for(const c of L)if(dir===null)delete c.dir;else c.dir=grados(dir);
  if(L.length)mira(s,d);return {ok:true,giradas:L.map(c=>c.id)};
}
const grados=v=>((Math.round(v)%360)+360)%360;
// quita del tablero a esas criaturas (o a todas), con los jinetes de sus monturas, que dejan de ir en ellas
function quitarPos(s,id,ids){
  asegurar(s);
  if(!existe(s,id))return {ok:false,error:'mapa inexistente'};
  const d=datos(s,id),quitadas=[],van=Array.isArray(ids)?new Set(juntos(d,ids)):null;
  for(const c of d.creatures)if('pos' in c&&(!van||van.has(c.id))){delete c.pos;delete c.dir;delete c.mont;quitadas.push(c.id);}
  return {ok:true,quitadas};
}
// ids de las criaturas que aún no tienen casilla en el mapa, en el orden de la lista de iniciativa
function sinColocar(s,id){
  asegurar(s);
  const d=existe(s,id)?datos(s,id):null;if(!d||!obj(d.mapa))return [];
  const por=new Map(d.creatures.map(c=>[c.id,c])),orden=[...new Set([...d.order,...d.creatures.map(c=>c.id)])];
  return orden.filter(k=>por.has(k)&&!conPos(d,por.get(k)));
}
/* Pone a las que no tienen casilla en la primera libre (de izquierda a derecha y de arriba abajo) donde les quepa su huella; las que no caben se quedan sin casilla.
   `tamDe(criatura)` da la huella en casillas (1 por defecto); `solo`, una lista de ids, limita a quiénes. `cerca` {x,y} (opcional): en vez de la primera libre, la libre más cercana a esa
   casilla (la distancia es la de un rey de ajedrez; a igualdad, la más cercana en línea recta de casillas y luego la primera en el orden de lectura).
   Una montura se coloca con sus jinetes encima; un jinete cuya montura no se coloca va por su cuenta. Devuelve las colocadas y las que no tuvieron sitio. */
function autoColocar(s,id,tamDe,solo,cerca){
  asegurar(s);
  const d=existe(s,id)?datos(s,id):null;if(!d||!obj(d.mapa))return {ok:false,error:'el mapa no tiene mapa'};
  const m=d.mapa,t=c=>int(Math.min(huella(c,typeof tamDe==='function'?tamDe:1),m.cols,m.filas),1,8,1),ocu=new Set();
  const near=obj(cerca)&&Number.isFinite(cerca.x)&&Number.isFinite(cerca.y);
  for(const c of d.creatures)if(conPos(d,c)){const k=t(c);for(let i=0;i<k;i++)for(let j=0;j<k;j++)ocu.add((c.pos.x+i)+','+(c.pos.y+j));}
  const colocadas=[],sinSitio=[];
  const de=id=>d.creatures.find(k=>k.id===id),pend=sinColocar(s,id).filter(k=>!Array.isArray(solo)||solo.includes(k));
  for(const cid of [...pend.filter(k=>de(k).mnt),...pend.filter(k=>!de(k).mnt)]){
    const c=de(cid),k=t(c),j=montura(d,c);
    if(j&&posOk(j.pos)){if(!posOk(c.pos)){sienta(d,j,tamDe);despeja(s,d,[c],tamDe);}colocadas.push(cid);continue;}
    delete c.mont;let sitio=null,mejor=Infinity;
    for(let y=0;y+k<=m.filas&&(near||!sitio);y++)for(let x=0;x+k<=m.cols&&(near||!sitio);x++){
      let libre=true;for(let i=0;i<k&&libre;i++)for(let j=0;j<k;j++)if(ocu.has((x+i)+','+(y+j))){libre=false;break;}
      if(!libre)continue;
      if(!near){sitio={x,y};continue;}
      const dx=Math.abs(x-cerca.x),dy=Math.abs(y-cerca.y),p=Math.max(dx,dy)*1000+dx+dy;
      if(p<mejor){mejor=p;sitio={x,y};}}
    if(sitio){for(let i=0;i<k;i++)for(let j=0;j<k;j++)ocu.add((sitio.x+i)+','+(sitio.y+j));c.pos=sitio;despeja(s,d,[c,...(c.mnt?sienta(d,c,tamDe):[])],tamDe);}
    (sitio?colocadas:sinSitio).push(cid);}
  return {ok:true,colocadas,sinSitio};
}

/* Idempotente. Migra un estado sin mapas a uno solo ('m1'), rellena lo que falte, quita criaturas repetidas entre mapas
   (se queda la primera: primero el mapa en foco y luego los demás en orden de pestaña) y deja mapaFoco válido. */
function norm(s){
  if(!obj(s))return s;
  const dorm=obj(s.mapasDormidos)?s.mapasDormidos:{};
  let lista=[];const vistos=new Set(),usados=usadosDe(s);
  for(const m of Array.isArray(s.mapasTacticos)?s.mapasTacticos:[]){
    if(!obj(m))continue;const id=idOk(m.id)&&!vistos.has(m.id)?m.id:nuevoId(usados);
    vistos.add(id);usados.add(id);lista.push(meta(id,m));}
  if(!lista.length){lista=[meta('m1',{nombre:'Combate',tipo:'combate'})];s.mapaFoco='m1';}
  // datos dormidos sin pestaña: se adoptan (no se pierden criaturas); los del mapa en foco mandan en la raíz
  for(const k of Object.keys(dorm))if(!lista.some(m=>m.id===k)&&idOk(k)&&obj(dorm[k]))lista.push(meta(k,{}));
  if(!lista.some(m=>m.id===s.mapaFoco)){
    const libre=lista.find(m=>!obj(dorm[m.id]));
    if(libre)s.mapaFoco=libre.id;else{const id=nuevoId(usados);lista.push(meta(id,{}));s.mapaFoco=id;}}
  const nuevos={};
  for(const m of lista)if(m.id!==s.mapaFoco)nuevos[m.id]=obj(dorm[m.id])?dorm[m.id]:{};
  // una ventana de mesa solo la fija un mapa: si dos la reclaman, el primero (por pestaña) se queda y los demás vuelven a «sigue»
  const fijadas=new Set();for(const m of lista){if(m.mesa!=='fija')continue;if(fijadas.has(m.ventana))m.mesa='sigue';else fijadas.add(m.ventana);}
  s.mapasTacticos=lista;s.mapasDormidos=nuevos;
  rellenar(s);for(const k in nuevos)rellenar(nuevos[k]);
  // el campo `persecucion` solo existe en las persecuciones (null o un objeto); un combate no lo lleva
  for(const m of lista){const d=datos(s,m.id);if(m.tipo==='persecucion'){if(!obj(d.persecucion))d.persecucion=null;}else for(const k of SOLO_PER)delete d[k];}
  // el campo `mapa` (el mapa propio) existe solo si se le puso uno y es válido; las salidas a un mapa que no existe se quitan
  {const todos=new Set(lista.map(m=>m.id));for(const m of lista){if(m.vuelta&&!todos.has(m.vuelta))delete m.vuelta;const d=datos(s,m.id);if('mapa' in d){const q=normMapa(d.mapa,{ids:todos,aqui:m.id});if(q)d.mapa=q;else delete d.mapa;}}}
  // unicidad de criaturas (id) y personajes (fid) entre mapas
  const ids=new Set(),fids=new Set();
  for(const id of [s.mapaFoco,...lista.map(m=>m.id).filter(x=>x!==s.mapaFoco)]){
    const d=datos(s,id),fidsAqui=new Set();
    d.creatures=d.creatures.filter(c=>{
      if(!obj(c)||ids.has(c.id)||(c.fid!=null&&fids.has(c.fid)))return false;
      ids.add(c.id);if(c.fid!=null)fidsAqui.add(c.fid);
      if('fuera' in c&&(!d.active||c.fuera!==true))delete c.fuera;
      if('origen' in c){const o=normOrigen(c.origen,id);if(o)c.origen=o;else delete c.origen;}
      normMirada(c);return true;});
    // las que huyeron (solo un combate las tiene): también cuentan para la unicidad; sin casilla, con su marca y sin orden de iniciativa
    if('huidas' in d){
      const esPer=lista.find(m=>m.id===id).tipo==='persecucion';
      d.huidas=(Array.isArray(d.huidas)&&!esPer?d.huidas:[]).filter(c=>{
        if(!obj(c)||ids.has(c.id)||(c.fid!=null&&(fids.has(c.fid)||fidsAqui.has(c.fid))))return false;
        ids.add(c.id);if(c.fid!=null)fidsAqui.add(c.fid);
        delete c.pos;delete c.dir;delete c.mont;normMirada(c);c.huyo=normHuyo(c.huyo);
        if('origen' in c){const o=normOrigen(c.origen,id);if(o)c.origen=o;else delete c.origen;}
        return true;});
      if(!d.huidas.length)delete d.huidas;}
    for(const f of fidsAqui)fids.add(f);
    normMont(d);limitarPos(d);   // la casilla de cada criatura, dentro del tablero (y fuera si el mapa no tiene mapa)
    arreglarOrden(d);}
  return s;
}
// lo que lleva una criatura para ver y para ser montada: lo que no vale se quita
function normMirada(c){
  if('dir' in c){if(Number.isFinite(c.dir))c.dir=grados(c.dir);else delete c.dir;}
  for(const k of ['vosc','vciega','valc'])if(k in c&&!(Number.isFinite(c[k])&&c[k]>=0))delete c[k];
  if('vang' in c){if(Number.isFinite(c.vang))c.vang=int(c.vang,30,360);else delete c.vang;}
  if('mnt' in c){const o=normMnt(c.mnt);if(o)c.mnt=o;else delete c.mnt;}
}
// quién va en qué montura: tiene que estar en este mapa, con casilla y con plaza
function normMont(d){
  const n=new Map();for(const c of d.creatures)if('mont' in c){const j=montura(d,c),k=j?n.get(j.id)||0:0;if(j&&conPos(d,j)&&k<j.mnt.plazas)n.set(j.id,k+1);else delete c.mont;}
}
// la marca de una criatura que huyó: cuándo (hora) y en qué ronda del combate (0 si aún no había empezado)
const normHuyo=h=>({ts:obj(h)?int(h.ts,0,8.64e15,0):0,r:obj(h)?int(h.r,0,1e6,0):0});
function crear(s,{tipo='combate',nombre,explora,escena}={}){
  asegurar(s);
  if(!TIPOS.includes(tipo))return {ok:false,error:'tipo no válido'};
  if(s.mapasTacticos.length>=MAX_MAPAS)return {ok:false,error:'demasiados mapas'};
  const id=nuevoId(usadosDe(s)),n=s.mapasTacticos.filter(m=>m.tipo===tipo).length;
  s.mapasTacticos.push(meta(id,{tipo,explora,escena,nombre:txt(nombre,60)||(explora?nombreExp(s):nombreDe(tipo)+(n?' '+(n+1):''))}));
  s.mapasDormidos[id]=vacio(tipo);
  return {ok:true,id};
}
// «Exploración», «Exploración 2»…: el primero libre
function nombreExp(s){const u=new Set(s.mapasTacticos.map(m=>m.nombre.toLowerCase()));let n='Exploración';for(let k=2;u.has(n.toLowerCase());k++)n='Exploración '+k;return n;}
/* Marca un mapa como de exploración, o le quita la marca. Un nombre genérico cambia con él; uno puesto a mano se conserva */
function explorar(s,id,on=true){
  asegurar(s);const m=fichaDe(s,id);
  if(!m)return {ok:false,error:'mapa inexistente'};
  if(m.tipo==='persecucion')return {ok:false,error:'una persecución no se explora'};
  if(!!m.explora===!!on)return {ok:true,cambiado:false};
  if(on){m.explora=true;if(/^combate(\s+\d+)?$/i.test(m.nombre))m.nombre=nombreExp(s);}
  else{delete m.explora;if(/^exploraci[oó]n(\s+\d+)?$/i.test(m.nombre)){const u=new Set(s.mapasTacticos.map(x=>x.nombre.toLowerCase()));let n='Combate';for(let k=2;u.has(n.toLowerCase());k++)n='Combate '+k;m.nombre=n;}}
  return {ok:true,cambiado:true};
}
/* `mover` entre la exploración y un combate en otro mapa: de un mapa de exploración, apunta la casilla de cada una en sus `sitios`; al volver a él las deja donde estaban, y a las que
   llegan sin sitio las coloca junto a las demás (si el mapa tiene cuadrícula). {ok, movidos, ignorados, sinSitio} */
function llevar(s,{desde,hasta,ids,tamDe,ahora}={}){
  asegurar(s);
  if(!existe(s,desde)||!existe(s,hasta)||desde===hasta)return {ok:false,error:'mapa no válido'};
  if(!Array.isArray(ids))return {ok:false,error:'sin criaturas'};
  const mo=fichaDe(s,desde),md=fichaDe(s,hasta),o=datos(s,desde);ids=juntos(o,ids);
  if(mo.explora)for(const c of o.creatures)if(ids.includes(c.id)&&posOk(c.pos))(mo.sitios??={})[c.id]={x:c.pos.x,y:c.pos.y};
  const r=mover(s,{desde,hasta,ids,ahora});if(!r.ok)return r;
  const d=datos(s,hasta),sit=md.sitios||{};let sinSitio=[];
  if(obj(d.mapa)){
    for(const id of r.movidos){const c=d.creatures.find(c=>c.id===id);if(sit[id]&&!montura(d,c))colocar(s,hasta,id,sit[id].x,sit[id].y,typeof tamDe==='function'?tamDe(c):1);}   // los jinetes, con su montura
    const ya=d.creatures.find(c=>r.movidos.includes(c.id)&&posOk(c.pos));
    sinSitio=autoColocar(s,hasta,tamDe,r.movidos,ya&&ya.pos).sinSitio;}
  for(const id of r.movidos)delete sit[id];
  if(md.sitios&&!Object.keys(md.sitios).length)delete md.sitios;
  return {...r,sinSitio};
}
/* Cambia el tipo de un mapa VACÍO (sin criaturas): «Crear persecución» desde la entrada del mapa vacío del libro. Un nombre genérico («Combate», «Combate 2») pasa al del tipo nuevo
   («Persecución»…); uno puesto a mano se conserva. El campo `persecucion` se pone o se quita según el tipo. */
function cambiarTipo(s,id,tipo){
  asegurar(s);const m=s.mapasTacticos.find(x=>x.id===id);
  if(!m)return {ok:false,error:'mapa inexistente'};
  if(!TIPOS.includes(tipo))return {ok:false,error:'tipo no válido'};
  if(m.tipo===tipo)return {ok:true,cambiado:false};
  const d=datos(s,id);
  if(d.creatures.length||d.active||(Array.isArray(d.huidas)&&d.huidas.length))return {ok:false,error:'el mapa no está vacío'};
  const generico=/^(combate|exploraci[oó]n|persecuci[oó]n|mapa)(\s+\d+)?$/i.test(m.nombre);
  m.tipo=tipo;if(tipo==='persecucion')delete m.explora;
  if(tipo==='persecucion'){if(!obj(d.persecucion))d.persecucion=null;}else for(const k of SOLO_PER)delete d[k];
  if(generico){const n=s.mapasTacticos.filter(x=>x!==m&&x.tipo===tipo).length;m.nombre=nombreDe(tipo)+(n?' '+(n+1):'');}
  return {ok:true,cambiado:true};
}
function renombrar(s,id,nombre){
  asegurar(s);const m=s.mapasTacticos.find(x=>x.id===id);
  if(!m)return {ok:false,error:'mapa inexistente'};
  const n=txt(nombre,60);if(!n)return {ok:false,error:'nombre vacío'};
  m.nombre=n;return {ok:true};
}
/* Ajuste de mesa de un mapa: 'sigue' (las ventanas muestran el combate en foco) o 'fija' en una ventana de 1 a 8 (su orden va solo a ella).
   Una ventana solo la puede fijar un mapa a la vez: si está ocupada no se cambia nada y se devuelve quién la tiene (por). Al volver a 'sigue' se conserva la ventana elegida. */
function ajustarMesa(s,id,{mesa,ventana}={}){
  asegurar(s);const m=s.mapasTacticos.find(x=>x.id===id);
  if(!m)return {ok:false,error:'mapa inexistente'};
  if(!MESAS.includes(mesa))return {ok:false,error:'ajuste no válido'};
  if(mesa==='sigue'){m.mesa='sigue';return {ok:true};}
  const n=Number.isInteger(ventana)&&ventana>=1&&ventana<=8?ventana:null;
  if(n==null)return {ok:false,error:'ventana no válida'};
  const otro=s.mapasTacticos.find(x=>x.id!==id&&x.mesa==='fija'&&x.ventana===n);
  if(otro)return {ok:false,error:'ventana ocupada',por:otro.id};
  m.mesa='fija';m.ventana=n;return {ok:true};
}
/* Lo que enseña la mesa de un mapa: nombre (el rótulo con el nombre del mapa; por defecto, no) y zoom (la mesa enseña la zona que el máster ve en su tablero; por
   defecto, sí) y real (cada casilla mide 2,5 cm en el monitor, si se sabe lo que mide; por defecto, sí, y entonces manda sobre el zoom) y hueco (de los personajes de los jugadores, solo
   el hueco donde va su miniatura; por defecto, sí). Solo cambia lo que llega como booleano; lo que queda como por defecto no se guarda (el campo desaparece). */
function ajustarMesaVista(s,id,{nombre,zoom,real,hueco}={}){
  asegurar(s);const m=s.mapasTacticos.find(x=>x.id===id);
  if(!m)return {ok:false,error:'mapa inexistente'};
  if(typeof nombre==='boolean'){if(nombre)m.mesaNombre=true;else delete m.mesaNombre;}
  if(typeof zoom==='boolean'){if(zoom)delete m.mesaZoom;else m.mesaZoom=false;}
  if(typeof real==='boolean'){if(real)delete m.mesaReal;else m.mesaReal=false;}
  if(typeof hueco==='boolean'){if(hueco)delete m.mesaPJ;else m.mesaPJ=true;}
  return {ok:true,nombre:m.mesaNombre===true,zoom:m.mesaZoom!==false,real:m.mesaReal!==false,hueco:m.mesaPJ!==true};
}
// intercambia los campos del mapa en foco con los del elegido (se mueven referencias, no se copian listas)
function enfocar(s,id){
  asegurar(s);
  if(id===s.mapaFoco)return {ok:true,cambiado:false};
  const d=existe(s,id)?s.mapasDormidos[id]:null;if(!d)return {ok:false,error:'mapa inexistente'};
  const sale={};for(const k of CAMPOS){sale[k]=s[k]===undefined?null:s[k];s[k]=d[k];}
  for(const k of OPCIONALES){if(k in s)sale[k]=s[k];if(k in d)s[k]=d[k];else delete s[k];}   // solo viaja si el mapa lo tiene (una persecución)
  delete s.mapasDormidos[id];s.mapasDormidos[s.mapaFoco]=sale;s.mapaFoco=id;
  return {ok:true,cambiado:true};
}
/* Pasa criaturas de un mapa a otro conservando el objeto entero (iniciativa, PG, condiciones, usos, fid…).
   Origen activo: misma lógica que «sale del combate» (si se va quien tiene el turno, lo toma quien queda en su sitio, o el primero si era el último).
   Destino activo: cada una entra en su puesto según la iniciativa (como addCreature) sin quitar el turno a quien lo tiene; sin iniciativa queda
   pendiente (init null) al final. Destino inactivo: se reordena entero por iniciativa (como sortInto). Una montura y sus jinetes van juntos (`juntos`), y entran sin casilla pero montados.
   El nombre no cambia; la criatura queda marcada con su origen (el mapa del que viene, el último), salvo que vuelva al mapa del que venía: entonces se le quita. `ahora`: la hora de la marca (para pruebas). */
function mover(s,{desde,hasta,ids,ahora}={}){
  asegurar(s);
  if(!existe(s,desde)||!existe(s,hasta))return {ok:false,error:'mapa inexistente'};
  if(!Array.isArray(ids))return {ok:false,error:'sin criaturas'};
  if(desde===hasta)return {ok:true,movidos:[],ignorados:[...ids]};
  const o=datos(s,desde),d=datos(s,hasta),cmp=comparador(s),movidos=[],ignorados=[];
  const ts=int(ahora??Date.now(),0,8.64e15,0),nomDesde=s.mapasTacticos.find(m=>m.id===desde).nombre;
  for(const cid of juntos(o,ids)){
    const c=o.creatures.find(x=>x.id===cid);
    if(!c||movidos.includes(cid)){ignorados.push(cid);continue;}
    // sale del origen
    const i=o.order.indexOf(cid),curId=o.order[o.turnIdx];
    o.creatures=o.creatures.filter(x=>x!==c);if(i>=0)o.order.splice(i,1);
    if(o.active){if(curId===cid)o.turnIdx=i<0||i>=o.order.length?0:i;else o.turnIdx=Math.max(0,o.order.indexOf(curId));}
    else o.turnIdx=Math.max(0,Math.min(o.turnIdx,o.order.length-1));
    // entra en el destino, con la marca de de dónde viene (o sin ella si vuelve al mapa del que venía)
    if(c.origen&&c.origen.tipo==='mapa'&&c.origen.id===hasta)delete c.origen;
    else c.origen={tipo:'mapa',id:desde,nombre:nomDesde,ts};
    delete c.pos;delete c.dir;delete c._ini;delete c.fuera;   // la casilla era de la cuadrícula del mapa del que sale, y su combate también
    entra(d,c,cmp);
    movidos.push(cid);}
  if(movidos.length&&!d.active)d.order=[...d.creatures].sort(cmp).map(c=>c.id);
  suelta(o);suelta(d);return {ok:true,movidos,ignorados};
}
// mete la criatura `c` en el mapa `d` (ver `mover`): con el combate empezado, en su puesto según la iniciativa sin quitar el turno a nadie (sin iniciativa, al final y pendiente); si no, solo en la lista (quien llama reordena)
function entra(d,c,cmp){
  d.creatures.push(c);
  if(!d.active)return;
  const cur=d.order[d.turnIdx];
  if(c.init==null){c.init=null;d.order.push(c.id);}
  else{const get=id=>d.creatures.find(x=>x.id===id);
    let pos=d.order.findIndex(id=>cmp(c,get(id))<0);if(pos<0)pos=d.order.length;d.order.splice(pos,0,c.id);}
  d.turnIdx=cur===undefined?0:d.order.indexOf(cur);
}
/* ---------- huida (tanda D) ----------
   `huir`: las criaturas salen de la iniciativa del combate `mapa` y quedan en su lista `huidas` con la marca `huyo` {ts, r}: no están en `creatures` ni en `order` (no cuentan como muertas,
   caídas ni en pie, no tienen turno ni casilla); conservan todo lo demás. Mismo criterio de turno que «sale del combate» (quitarCriaturas). Una persecución no tiene huidas. {ok, huidos, ignorados} */
function huir(s,{mapa,ids,ahora}={}){
  asegurar(s);
  const m=s.mapasTacticos.find(x=>x.id===mapa);
  if(!m)return {ok:false,error:'mapa inexistente'};
  if(m.tipo==='persecucion')return {ok:false,error:'una persecución no tiene huidas'};
  if(!Array.isArray(ids))return {ok:false,error:'sin criaturas'};
  const d=datos(s,mapa),pedidas=juntos(d,[...new Set(ids)]),estan=pedidas.filter(id=>d.creatures.some(c=>c.id===id));
  if(!estan.length)return {ok:true,huidos:[],ignorados:pedidas};
  const r=quitarCriaturas(d,estan),ts=int(ahora??Date.now(),0,8.64e15,0),ronda=d.active?int(d.round,0,1e6,0):0;
  d.creatures=r.creatures;d.order=r.order;d.turnIdx=r.turnIdx;d.expanded=r.expanded;
  if(!Array.isArray(d.huidas))d.huidas=[];
  for(const c of r.quitadas){delete c.pos;delete c.dir;delete c.mont;delete c._ini;delete c.fuera;c.huyo={ts,r:ronda};d.huidas.push(c);}
  return {ok:true,huidos:r.quitadas.map(c=>c.id),ignorados:pedidas.filter(id=>!estan.includes(id))};
}
/* `reaparecer`: las criaturas de `desde` (o todas) que huyeron vuelven: a la iniciativa del mismo combate (`hasta` igual a `desde` o sin dar) o a otro mapa (con su marca de origen y sin casilla,
   como `mover`). Entran como en `mover` (por iniciativa si el combate está empezado, sin quitar el turno a nadie). Se pierde la marca `huyo`. {ok, reaparecidos, ignorados} */
function reaparecer(s,{desde,hasta,ids,ahora}={}){
  asegurar(s);
  if(hasta==null)hasta=desde;
  if(!existe(s,desde)||!existe(s,hasta))return {ok:false,error:'mapa inexistente'};
  if(!Array.isArray(ids))return {ok:false,error:'sin criaturas'};
  const o=datos(s,desde),d=datos(s,hasta),hu=Array.isArray(o.huidas)?o.huidas:[],pedidas=new Set(ids);
  const salen=hu.filter(c=>pedidas.has(c.id)),cmp=comparador(s),ts=int(ahora??Date.now(),0,8.64e15,0),nomDesde=s.mapasTacticos.find(m=>m.id===desde).nombre;
  o.huidas=hu.filter(c=>!pedidas.has(c.id));if(!o.huidas.length)delete o.huidas;
  for(const c of salen){
    delete c.huyo;
    if(hasta!==desde){
      if(c.origen&&c.origen.tipo==='mapa'&&c.origen.id===hasta)delete c.origen;else c.origen={tipo:'mapa',id:desde,nombre:nomDesde,ts};}
    entra(d,c,cmp);}
  if(salen.length&&!d.active)d.order=[...d.creatures].sort(cmp).map(c=>c.id);
  const ya=new Set(salen.map(c=>c.id));
  return {ok:true,reaparecidos:salen.map(c=>c.id),ignorados:ids.filter(id=>!ya.has(id))};
}
// las que huyeron del mapa se descartan del todo (ya no son de ningún mapa): {ok, descartados}
function descartarHuidas(s,{mapa,ids}={}){
  asegurar(s);
  if(!existe(s,mapa))return {ok:false,error:'mapa inexistente'};
  if(!Array.isArray(ids))return {ok:false,error:'sin criaturas'};
  const o=datos(s,mapa),hu=Array.isArray(o.huidas)?o.huidas:[],pedidas=new Set(ids),fuera=hu.filter(c=>pedidas.has(c.id));
  o.huidas=hu.filter(c=>!pedidas.has(c.id));if(!o.huidas.length)delete o.huidas;
  return {ok:true,descartados:fuera.map(c=>c.id)};
}
// todas las criaturas que han huido de algún mapa, en orden de pestaña: [{mapa,criatura}]
function huidas(s){
  asegurar(s);const r=[];
  for(const m of s.mapasTacticos){const d=datos(s,m.id);if(Array.isArray(d.huidas))for(const c of d.huidas)r.push({mapa:m.id,criatura:c});}
  return r;
}
// en qué mapa huyó esa criatura (o null)
function buscarHuida(s,idCriatura){
  asegurar(s);
  for(const m of s.mapasTacticos){const d=datos(s,m.id);if(Array.isArray(d.huidas)&&d.huidas.some(c=>c.id===idCriatura))return m.id;}
  return null;
}
/* ---------- salidas y transiciones entre mapas (tanda D) ---------- */
const nuevoIdSalida=l=>{let k=1;while(l.some(x=>x.id==='s'+k))k++;return 's'+k;};
const rectSalida=e=>({x:e.x,y:e.y,w:e.w||1,h:e.h||1});
// ¿la huella tam×tam con esquina en `pos` toca la salida?
const tocaSalida=(e,pos,tam=1)=>{const r=rectSalida(e);return pos.x<r.x+r.w&&pos.x+tam>r.x&&pos.y<r.y+r.h&&pos.y+tam>r.y;};
const centroSalida=e=>{const r=rectSalida(e);return {x:r.x+Math.floor((r.w-1)/2),y:r.y+Math.floor((r.h-1)/2)};};
/* Añade una salida al mapa propio de `id` (sin `cambios.id`) o cambia la que tenga ese id. Hace falta mapa propio y un destino que exista en otro mapa. {ok, salida} */
function salidaPoner(s,id,cambios){
  asegurar(s);
  if(!existe(s,id))return {ok:false,error:'mapa inexistente'};
  const d=datos(s,id);if(!obj(d.mapa))return {ok:false,error:'el mapa no tiene mapa'};
  if(!obj(cambios))return {ok:false,error:'sin cambios'};
  const lista=d.mapa.salidas.map(x=>({...x})),i=cambios.id!=null?lista.findIndex(x=>x.id===cambios.id):-1;
  if(cambios.id!=null&&i<0)return {ok:false,error:'salida inexistente'};
  if(i<0&&lista.length>=MAPA.salidasMax)return {ok:false,error:'demasiadas salidas'};
  const q=i<0?{...cambios}:{...lista[i],...cambios};
  if(!idOk(q.destino)||q.destino===id||!existe(s,q.destino))return {ok:false,error:'destino no válido'};
  if(i<0){q.id=nuevoIdSalida(lista);lista.push(q);}else lista[i]=q;
  const r=ponerMapa(s,id,{salidas:lista});
  return {ok:true,salida:r.mapa.salidas.find(x=>x.id===q.id)};
}
function salidaQuitar(s,id,salidaId){
  asegurar(s);
  if(!existe(s,id))return {ok:false,error:'mapa inexistente'};
  const d=datos(s,id);if(!obj(d.mapa))return {ok:false,error:'el mapa no tiene mapa'};
  if(!d.mapa.salidas.some(x=>x.id===salidaId))return {ok:false,error:'salida inexistente'};
  ponerMapa(s,id,{salidas:d.mapa.salidas.filter(x=>x.id!==salidaId)});return {ok:true};
}
// los ids de las criaturas del mapa `id` que están (aunque sea en parte) sobre esa salida; `tamDe(criatura)`: su huella en casillas
function enSalida(s,id,salidaId,tamDe){
  asegurar(s);
  const d=existe(s,id)?datos(s,id):null,e=d&&obj(d.mapa)?d.mapa.salidas.find(x=>x.id===salidaId):null;if(!e)return [];
  return d.creatures.filter(c=>posOk(c.pos)&&tocaSalida(e,c.pos,typeof tamDe==='function'?int(tamDe(c),1,8,1):1)).map(c=>c.id);
}
/* Lleva criaturas del mapa `desde` a otro: por una salida (`salida`: su id; el destino es el de la salida) o a un mapa cualquiera (`hasta`, p. ej. «seguir a» otra criatura).
   Es `mover` (conserva PG, estados e iniciativa; marca de origen; quita la casilla vieja) con el orden relativo del origen y, si el destino tiene mapa propio, las coloca con `autoColocar`:
   junto a `cerca` {x,y} si se da; si no, junto a la salida del destino que vuelve a `desde` (su centro); si no, en las primeras casillas libres. `tamDe`: huella de cada criatura.
   {ok, movidos, ignorados, salida (la usada o null), hasta, colocadas, sinSitio} */
function pasar(s,{desde,salida,hasta,ids,tamDe,cerca,ahora}={}){
  asegurar(s);
  if(!existe(s,desde))return {ok:false,error:'mapa inexistente'};
  if(!Array.isArray(ids))return {ok:false,error:'sin criaturas'};
  const o=datos(s,desde);let sal=null;
  if(salida!=null){sal=obj(o.mapa)?o.mapa.salidas.find(x=>x.id===salida):null;if(!sal)return {ok:false,error:'salida inexistente'};hasta=sal.destino;}
  if(!existe(s,hasta)||hasta===desde)return {ok:false,error:'destino no válido'};
  const rango=id=>{const i=o.order.indexOf(id);return i<0?o.order.length:i;};
  const orden=juntos(o,[...new Set(ids)]).filter(id=>o.creatures.some(c=>c.id===id)).sort((a,b)=>rango(a)-rango(b));
  const r=mover(s,{desde,hasta,ids:orden,ahora});
  if(!r.ok)return r;
  let colocadas=[],sinSitio=[];
  const d=datos(s,hasta);
  if(r.movidos.length&&obj(d.mapa)){
    const vuelta=d.mapa.salidas.find(x=>x.destino===desde),c=obj(cerca)?cerca:vuelta?centroSalida(vuelta):null;
    const a=autoColocar(s,hasta,tamDe,r.movidos,c);colocadas=a.colocadas;sinSitio=a.sinSitio;}
  return {ok:true,movidos:r.movidos,ignorados:ids.filter(id=>!r.movidos.includes(id)),salida:sal?{...sal}:null,hasta,colocadas,sinSitio};
}
/* Quita varias criaturas de un mapa (`d`: el raíz o uno dormido) de una vez, SIN tocar `d`: devuelve {creatures, order, turnIdx, expanded, quitadas} para que quien llama lo aplique
   (la app lo hace en un solo paso de deshacer). Mismo criterio que «sale del combate» de una en una: con el combate empezado, si se va quien tiene el turno lo toma la primera que
   quede detrás de él en el orden (la primera de todas si era el final de la lista); si no, sigue teniéndolo la misma criatura. Sin empezar, turnIdx solo se recorta.
   Los ids que no existen se ignoran; `quitadas` son los objetos de las criaturas quitadas, en el orden de iniciativa; `expanded` pasa a null si era una de ellas.
   Los jinetes de una montura que se quita se quedan, a pie (copias sin `mont`). */
function quitarCriaturas(d,ids){
  const cr=Array.isArray(d&&d.creatures)?d.creatures:[],ord=Array.isArray(d&&d.order)?d.order:[],pedidas=new Set(Array.isArray(ids)?ids:[]);
  const fuera=new Set(cr.filter(c=>pedidas.has(c.id)).map(c=>c.id));
  const creatures=cr.filter(c=>!fuera.has(c.id)).map(c=>{if(c.mont==null||!fuera.has(c.mont))return c;const k={...c};delete k.mont;return k;}),order=ord.filter(id=>!fuera.has(id));
  const rango=id=>{const i=ord.indexOf(id);return i<0?ord.length:i;};
  const quitadas=cr.filter(c=>fuera.has(c.id)).sort((a,b)=>rango(a.id)-rango(b.id));
  let t=int(d&&d.turnIdx,0,1e6,0);
  if(d&&d.active&&ord[t]!==undefined){
    const cur=ord[t];
    t=fuera.has(cur)?ord.slice(0,t).filter(id=>!fuera.has(id)).length:order.indexOf(cur);
    if(t>=order.length)t=0;
  }
  t=Math.max(0,Math.min(t,order.length-1));
  const expanded=d&&d.expanded!=null&&!fuera.has(d.expanded)?d.expanded:null;
  return {creatures,order,turnIdx:t,expanded,quitadas};
}
// quita la marca de origen de una criatura (en el mapa que sea): {ok,mapa} o {ok:false} si no existe o no la llevaba
function quitarOrigen(s,idCriatura){
  asegurar(s);
  const m=buscar(s,idCriatura);if(m==null)return {ok:false,error:'criatura inexistente'};
  const c=datos(s,m).creatures.find(x=>x.id===idCriatura);
  if(!c.origen)return {ok:false,error:'sin marca de origen'};
  delete c.origen;return {ok:true,mapa:m};
}
// cierra un mapa (nunca el único); sus criaturas pasan a `destino` o se descartan si no hay
function cerrar(s,id,{destino}={}){
  asegurar(s);
  if(!existe(s,id))return {ok:false,error:'mapa inexistente'};
  if(s.mapasTacticos.length<2)return {ok:false,error:'es el único mapa'};
  if(destino!=null&&(destino===id||!existe(s,destino)))return {ok:false,error:'destino no válido'};
  let movidos=[],huyeron=[];
  if(destino!=null){
    const o=datos(s,id),dd=datos(s,destino),hu=Array.isArray(o.huidas)?o.huidas:[];
    movidos=mover(s,{desde:id,hasta:destino,ids:o.creatures.map(c=>c.id)}).movidos;
    // las que habían huido de ese mapa siguen huidas en el de destino (si es un combate: una persecución no tiene huidas); si no, se van con el mapa
    if(hu.length&&s.mapasTacticos.find(m=>m.id===destino).tipo!=='persecucion'){
      const nom=s.mapasTacticos.find(m=>m.id===id).nombre,ts=Date.now();
      for(const c of hu){if(c.origen&&c.origen.tipo==='mapa'&&c.origen.id===destino)delete c.origen;else c.origen={tipo:'mapa',id,nombre:nom,ts};}
      dd.huidas=[...(Array.isArray(dd.huidas)?dd.huidas:[]),...hu];huyeron=hu.map(c=>c.id);}}
  if(id===s.mapaFoco){const l=s.mapasTacticos,i=l.findIndex(m=>m.id===id);enfocar(s,destino??(l[i+1]||l[i-1]).id);}
  delete s.mapasDormidos[id];s.mapasTacticos=s.mapasTacticos.filter(m=>m.id!==id);
  for(const m of s.mapasTacticos)if(m.vuelta===id)delete m.vuelta;
  // ninguna salida lleva ya a un mapa que no existe
  for(const m of s.mapasTacticos){const d=datos(s,m.id);if(obj(d.mapa)&&Array.isArray(d.mapa.salidas)&&d.mapa.salidas.some(x=>x.destino===id))d.mapa.salidas=d.mapa.salidas.filter(x=>x.destino!==id);}
  return {ok:true,foco:s.mapaFoco,movidos,...(huyeron.length?{huyeron}:{})};
}
// todas las criaturas de todos los mapas, en orden de pestaña: [{mapa,criatura}]
function criaturas(s){
  asegurar(s);const r=[];
  for(const m of s.mapasTacticos)for(const c of datos(s,m.id).creatures)r.push({mapa:m.id,criatura:c});
  return r;
}
function buscar(s,idCriatura){
  asegurar(s);
  for(const m of s.mapasTacticos)if(datos(s,m.id).creatures.some(c=>c.id===idCriatura))return m.id;
  return null;
}
const activos=s=>{asegurar(s);return s.mapasTacticos.filter(m=>datos(s,m.id).active).map(m=>m.id);};
const hayActivo=s=>activos(s).length>0;
/* datos de las cintas; una persecución añade su `fase` ('preparada'|'turnos'|'cuenta0'|'alcanzada'|'terminada') y su ronda (activo es siempre false: lo es solo el combate en curso) */
const resumen=s=>{asegurar(s);return s.mapasTacticos.map(m=>{const d=datos(s,m.id),r={id:m.id,nombre:m.nombre,tipo:m.tipo,activo:!!d.active,ronda:d.round,n:d.creatures.length,enFoco:m.id===s.mapaFoco};
  if(m.tipo==='persecucion'){const p=obj(d.persecucion)?d.persecucion:null;r.fase=p&&typeof p.fase==='string'?p.fase:'preparada';if(p)r.ronda=int(p.ronda,1,9999,1);}
  return r;});};
// problemas de coherencia (no corrige nada; para tests y migración)
function verificar(s){
  const p=[];
  if(!obj(s))return ['estado no válido'];
  const lista=Array.isArray(s.mapasTacticos)?s.mapasTacticos:null,dorm=obj(s.mapasDormidos)?s.mapasDormidos:null;
  if(!lista||!lista.length)p.push('no hay mapas');
  if(!dorm)p.push('faltan los mapas dormidos');
  const vistos=new Set();
  for(const m of lista||[]){
    if(!obj(m)||!idOk(m.id)){p.push('id de mapa no válido');continue;}
    if(vistos.has(m.id))p.push(`mapa repetido: ${m.id}`);vistos.add(m.id);
    if(m.id!==s.mapaFoco&&!(dorm&&obj(dorm[m.id])))p.push(`mapa sin datos: ${m.id}`);}
  for(const m of lista||[]){if(!obj(m))continue;
    if(!TIPOS.includes(m.tipo))p.push(`tipo de mapa no válido: ${m.id}`);
    const d=m.id===s.mapaFoco?s:dorm&&dorm[m.id];if(!obj(d))continue;
    if(m.tipo==='persecucion'&&!('persecucion' in d))p.push(`persecución sin su campo: ${m.id}`);
    if(m.tipo!=='persecucion'&&'persecucion' in d)p.push(`un combate lleva datos de persecución: ${m.id}`);}
  const vent=new Set();
  for(const m of lista||[]){if(!obj(m)||m.mesa!=='fija')continue;if(vent.has(m.ventana))p.push(`ventana fijada por dos mapas: ${m.ventana}`);vent.add(m.ventana);}
  if(!vistos.has(s.mapaFoco))p.push(`foco inexistente: ${s.mapaFoco}`);
  for(const k of Object.keys(dorm||{})){if(!vistos.has(k))p.push(`datos sin mapa: ${k}`);else if(k===s.mapaFoco)p.push(`el mapa en foco también está dormido: ${k}`);}
  const ids=new Map(),fids=new Map();
  for(const id of vistos){
    const d=id===s.mapaFoco?s:dorm&&dorm[id];if(!obj(d))continue;
    if(!Array.isArray(d.creatures)){p.push(`mapa sin criaturas: ${id}`);continue;}
    if('mapa' in d&&!obj(d.mapa))p.push(`mapa propio no válido: ${id}`);
    for(const c of d.creatures){if(!obj(c))continue;
      if('pos' in c){const m=obj(d.mapa)?d.mapa:null;if(!m)p.push(`criatura con casilla en un mapa sin mapa propio: ${c.id}`);else if(!posOk(c.pos)||c.pos.x<0||c.pos.y<0||c.pos.x>=m.cols||c.pos.y>=m.filas)p.push(`casilla fuera del tablero: ${c.id}`);}
      if('mont' in c&&!montura(d,c))p.push(`va en una montura que no está: ${c.id}`);
      if(ids.has(c.id))p.push(`criatura repetida: ${c.id} (${ids.get(c.id)} y ${id})`);else ids.set(c.id,id);
      if(c.fid!=null){if(fids.has(c.fid)&&fids.get(c.fid)!==id)p.push(`personaje repetido: ${c.fid} (${fids.get(c.fid)} y ${id})`);else fids.set(c.fid,id);}}
    if('huidas' in d){
      const tipo=(lista.find(m=>m&&m.id===id)||{}).tipo;
      if(!Array.isArray(d.huidas)||!d.huidas.length)p.push(`lista de huidas vacía o no válida: ${id}`);
      else if(tipo==='persecucion')p.push(`una persecución lleva huidas: ${id}`);
      else for(const c of d.huidas){if(!obj(c))continue;
        if('pos' in c)p.push(`criatura huida con casilla: ${c.id}`);
        if(!obj(c.huyo))p.push(`criatura huida sin marca: ${c.id}`);
        if(ids.has(c.id))p.push(`criatura repetida: ${c.id} (${ids.get(c.id)} y ${id})`);else ids.set(c.id,id);
        if(c.fid!=null){if(fids.has(c.fid))p.push(`personaje repetido: ${c.fid} (${fids.get(c.fid)} y ${id})`);else fids.set(c.fid,id);}}}
    if(obj(d.mapa)&&Array.isArray(d.mapa.salidas))for(const e of d.mapa.salidas)if(!obj(e)||e.destino===id||!vistos.has(e.destino))p.push(`salida a un mapa que no existe o a sí mismo: ${id}`);}
  return p;
}
return {GANCHO,veDe,nivelesDe,lucesDe,mirada,mira,vista,tapada,cambiaPlano,CAMPOS,OPCIONALES,TIPOS,MAX_MAPAS,ORIGENES,MAPA,normMapa,verNombre,anchoPx,altoPx,origen,celdaEn,limitar,ponerMapa,quitarMapa,colocar,destino,girar,montar,desmontar,jinetes,montura,normMnt,quitarPos,sinColocar,autoColocar,salidaPoner,salidaQuitar,enSalida,vacio,norm,modo,explorar,llevar,crear,cambiarTipo,renombrar,ajustarMesa,ajustarMesaVista,enfocar,cerrar,mover,pasar,huir,reaparecer,descartarHuidas,huidas,buscarHuida,quitarCriaturas,quitarOrigen,nombreOrigen,criaturas,buscar,activos,hayActivo,resumen,verificar};
})();
