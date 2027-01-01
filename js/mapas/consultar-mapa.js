import '../combate/exploracion.js';
import {mpUsarLugar} from '../combate/mapa-tactico.js';   // cadena de evaluación (js/main.js): va tras el mapa táctico y antes de menu-escritorio
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {esJug} from '../nucleo/jugador.js';
import {curView} from '../compendio/compendio-rutas.js';
import {_set_cpDirty,anBorra,anGet,anGuarda,anPon,anQuita,CP,cpFlush,cpGet,cpMapImage,cpName,cpSoon} from '../campana/campana-datos.js';
import {cpNew} from '../campana/sesion-en-juego.js';
import {sesCarga} from '../campana/sesiones-y-reloj.js';
import {grMovOn} from '../portada/portada-barra-y-vida.js';
import {grpNotasJugadores,grpPersonas,grpPon} from '../campana/grupos-campana.js';
import {scPub} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {planCrea} from './planear-viaje.js';
/* ---------- Consultar mapa: #mapa[/<id de lugar>] ----------
   Todo es un lugar (nota «lugar»); unos llevan su propio mapa y otros son solo informativos (una taberna). Aquí se navega por ellos a pantalla completa:
   las chinchetas con anillo de latón entran en otro mapa, las rojas solo tienen ficha y las grises (solo las ve el máster) no las conocen los jugadores.
   Datos: las notas de CP y nada más. Una chincheta es {x,y,l,id,a?} en campos.pines del lugar con mapa (x,y en %; a: su aspecto, Notas.pinA); quién contiene a quién lo dice
   Notas.lugarPadre. Quién está en cada lugar (grupos, jugadores apartados y, solo para el máster, PNJ) sale de sus notas por el nombre del lugar (quien()). El jugador ve solo lo que conoce (Notas.lugarConocido) y los mapas que le enseñan (campos.vermapa), también en «Ver como jugador», donde
   CP es la del máster: por eso nada se pinta sin pasar por modelo(), que ya viene filtrado.
   El modelo se rehace en refresca() y no en cada fotograma (pinta), que solo mueve lo que hay.
   Anotaciones (solo máster): notas de papel sobre el mapa, en su propio almacén (campana-datos.js: anGet…), NUNCA dentro de la nota del lugar. Un jugador, también «Ver como jugador»,
   no las recibe (anGet no le da nada) ni las pinta: el contenedor queda vacío.
   Cuadrícula (solo máster): un lugar con mapa «Sirve como mapa de combate» guarda en campos.cuadricula {w,h,casilla,offx,offy,cuad,propia?} la de su mapa táctico (mismas unidades y reglas que MapasTacticos.normMapa; w y h:
   la imagen con la que se ajustó, y con otra imagen ya no vale). Se dibuja en un SVG bajo el recorrido, las anotaciones y las chinchetas, que solo se mueve con la cámara. «Usar en el combate» la lleva al combate
   (js/combate/mapa-tactico.js, mpUsarLugar). Nunca va al jugador: scPub no la publica y ni el apartado ni el dibujo existen si esJug().
   Planear un viaje (solo máster): js/mapas/planear-viaje.js (PL); aquí solo se le pasan las pulsaciones y se dibuja su trazo en el SVG del recorrido. */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),limpio=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const IC={mapa:'<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2ZM9 4v14M15 6v14"/>',region:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',ciudad:'<path d="M4 21V9l4-3 4 3v12M12 21V12h8v9M3 21h18M8 13v2M16 16v1"/>',taberna:'<path d="M6 8h9v12H6zM15 10h3v7h-3M6 8c0-3 3-4 4.5-3C12 3 15 5 15 8"/>',tienda:'<path d="M4 9h16l-2-5H6L4 9ZM6 9v11h12V9M10 20v-6h4v6"/>',
  templo:'<path d="M12 3v6M9.5 5.5h5M5 21V13l7-4 7 4v8H5ZM10.5 21v-4h3v4"/>',ruina:'<path d="M4 21V8h4v3h3V6h3v5h2V9h4v12H4ZM10 21v-4h4v4"/>',natural:'<path d="m3 20 6-12 4 7 2-3 6 8H3Z"/>',casa:'<path d="m3 12 9-8 9 8M6 10v10h12V10M10 20v-5h4v5"/>',sala:'<path d="M5 21V8a7 7 0 0 1 14 0v13H5ZM12 21V12"/>',
  rejilla:'<path d="M4 4h16v16H4zM4 10h16M4 16h16M10 4v16M16 4v16"/>',indice:'<path d="M4 6h16M8 12h12M8 18h12M4 12v6"/>',lapiz:'<path d="m4 20 1-5L16 4l4 4L9 19l-5 1ZM14 6l4 4"/>',mas:'<path d="M5 12h14M12 5v14"/>',menos:'<path d="M5 12h14"/>',sube:'<path d="M12 19V5M6 11l6-6 6 6"/>',cabe:'<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>',nota:'<path d="M4 4h16v11l-5 5H4V4ZM15 20v-5h5M8 9h8M8 13h4"/>',
  crono:'<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18c7 0 .5-12 7-12"/>',ant:'<path d="m15 5-7 7 7 7"/>',sig:'<path d="m9 5 7 7-7 7"/>',play:'<path d="M8 5v14l11-7L8 5Z"/>',pausa:'<path d="M8 5v14M16 5v14"/>',libro:'<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4ZM5 17a3 3 0 0 1 3-3h10"/>',
  viaje:'<path d="M12 21V3M12 5h6l2 2.5-2 2.5h-6M12 11H6l-2 2.5L6 16h6"/>',check:'<path d="m5 12.5 4.5 4.5L19 7"/>',gente:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5a3 3 0 0 1 0 6M18 14a6 6 0 0 1 3 5v1"/>',persona:'<circle cx="12" cy="8" r="4"/><path d="M5 21v-1a7 7 0 0 1 14 0v1"/>'};
const svg=k=>`<svg class="mp-i" viewBox="0 0 24 24" aria-hidden="true">${IC[k]||IC.region}</svg>`;
/* el dibujo sale de «Tipo», que es texto libre */
const CLASES=[['taberna',/tabern|posada|fonda|meson|cantina/],['tienda',/tienda|mercado|herrer|comerci|almacen|botica/],['templo',/templo|santuario|iglesia|catedral|abadia|capilla|monasterio|altar/],
  ['ruina',/ruina|mazmorra|cripta|torre|guarida|castillo|fortaleza|fuerte|catacumba|tumba/],['ciudad',/ciudad|pueblo|aldea|villa|puerto|barrio|distrito/],
  ['natural',/bosque|mont[ae]|cordillera|\bpicos?\b|\brio\b|\blago\b|pantano|valle|desierto|\bcosta\b|\bisla|cueva|camino|paraje/],['sala',/\bsala\b|habitacion|camara|pasillo|sotano|planta/],['casa',/casa|edificio|mansion|granja|concejo|palacio/]];
const SUGIERE=['Región','Ciudad','Pueblo','Taberna','Tienda','Templo','Mazmorra','Paraje natural','Edificio','Sala'];
const dibujo=c=>{const t=limpio(c);return (CLASES.find(x=>x[1].test(t))||['region'])[0];};

/* ---------- estado ---------- */
const V={en:'',sel:'',edit:false,ind:false,busca:'',pend:'',punto:null,pinab:false,cuab:false,cron:false,plan:false,cs:'',cv:false,mo:'l',anv:true,an:null};   // en: el mapa abierto; sel: el lugar de la ficha; pend: el que espera sitio; pinab: «Chincheta en este mapa» desplegado; cuab: «Cuadrícula» desplegado; cron: la cronología abierta; cs: su sesión elegida; cv: ya ha elegido algo (en el móvil, la página baja para dejar ver el mapa); mo: qué se pone en «Colocar» (l lugar, a anotación); anv: se ven las anotaciones (solo esta visita); an: la que se está escribiendo {id, lu: su mapa, ini: cómo era, o null si es nueva}
let cam={s:1,x:0,y:0},ani=0,lam=null,carga=0,MO=null,E=null;
const AM={r:1,w:0,h:0};   // lo que mide el mapa abierto, tomado al abrirlo y al cambiar de tamaño (r: escala con la que cabe entera): pinta() no mide el DOM en cada fotograma
const quieto=()=>!grMovOn(),raiz=()=>$('#view-mapa'),q=s=>raiz().querySelector(s),dm=()=>!esJug();

/* ---------- modelo: los lugares que ve quien mira ---------- */
function modelo(){
  sesCarga();
  const jug=!dm(),notas=CP.filter(i=>i.tipo==='lugar'&&(!jug||Notas.lugarConocido(i))),por=new Map();
  for(const i of notas){const mpub=!!i.mapa&&(String(i.id).startsWith('pub_')||i.visibilidad!=='dm'||!!i.campos.vermapa);
    por.set(i.id,{id:i.id,n:cpName(i),c:i.campos.clase||'',ic:dibujo(i.campos.clase),pub:Notas.lugarConocido(i),mpub,mapa:i.mapa&&(!jug||mpub)?i.mapa:'',pa:'',h:[],pines:[],sueltas:[],gente:[]});}
  for(const i of notas){const l=por.get(i.id),p=jug?Notas.lugarPadreConocido(CP,i):Notas.lugarPadre(CP,i);
    if(p&&por.has(p.id))l.pa=p.id;
    if(l.mapa)(i.campos.pines||[]).forEach((x,n)=>{const d=Notas.lugarDePin(CP,x);
      if(d&&d.id!==i.id&&por.has(d.id)&&!l.pines.some(o=>o.id===d.id))l.pines.push({n,id:d.id,x:x.x,y:x.y,a:x.a||null});else if(!d&&!jug)l.sueltas.push({n,l:x.l});});}
  const [donde,per,con,nom]=quien(por,jug);
  for(const l of por.values()){   // «A dentro de B dentro de A»: se corta, para que todo cuelgue de una raíz
    const vis=new Set([l.id]);for(let p=por.get(l.pa);p;p=por.get(p.pa)){if(vis.has(p.id)){l.pa='';break;}vis.add(p.id);}}
  for(const l of por.values())if(l.pa)por.get(l.pa).h.push(l.id);
  const orden=(a,b)=>a.n.localeCompare(b.n,undefined,{numeric:true}),peso=l=>l.h.reduce((s,h)=>s+1+peso(por.get(h)),0);
  const raices=[...por.values()].filter(l=>!l.pa).sort(orden);for(const l of por.values())l.h.sort((a,b)=>orden(por.get(a),por.get(b)));
  const mapas=[...por.values()].filter(l=>l.mapa),marcado=notas.find(i=>i.campos.principal&&por.get(i.id).mapa);
  const pr=marcado?por.get(marcado.id):raices.filter(l=>l.mapa).sort((a,b)=>peso(b)-peso(a))[0]||mapas[0]||null;
  MO={por,raices,mapas,principal:pr?pr.id:'',donde,per,con,nom};
}
/* Quién está en cada lugar: los grupos y los jugadores apartados de ellos (también para el jugador, solo lo que el máster muestra) y, solo para el máster, los PNJ.
   El lugar se halla por su nombre entre los que ve quien mira; un texto que no es ningún lugar no cuenta. Un jugador sin apartar va con su grupo y no sale aparte.
   El jugador no recibe nada del máster por aquí: lee la copia pública de cada grupo o, viendo la app como jugador, lo que scPub publicaría; los PNJ no se publican nunca.
   Devuelve dónde está cada uno (id → lugar), los jugadores de los grupos (solo máster), el lugar del grupo de jugadores ('' si no se sabe) y los nombres de lugar (texto → id) */
function quien(por,jug){
  const id=new Map(),donde=new Map();for(const l of por.values()){const k=limpio(l.n).trim();if(k&&!id.has(k))id.set(k,l.id);}
  const en=t=>id.get(limpio(t).trim())||'',pon=(t,o)=>{const l=por.get(en(t));if(l){l.gente.push({...o,l:l.id});donde.set(o.id,l.id);}return l?l.id:'';};
  const per=jug?[]:grpPersonas(),jugs=new Set(grpNotasJugadores().map(x=>x.n.id));let con='';   // con: dónde está el grupo de jugadores (para los PNJ que lo acompañan)
  for(const n of CP){
    if(n.tipo!=='grupo')continue;
    const c=!jug?n.campos:String(n.id).startsWith('pub_')?n.campos:scPub(n);if(!c)continue;
    const g=pon(c.lugar,{k:'g',id:n.id,n:cpName(n)});if(jugs.has(n.id)&&!con)con=g;
    for(const e of c.aparte||[]){const p=jug?{n:e.n}:per.find(x=>x.g===c.grupo&&x.m===e.m);if(p&&p.n)pon(e.l,{k:'p',id:n.id+':'+(e.m||e.n),n:p.n});}
  }
  if(!jug)for(const n of CP){
    if(n.tipo!=='npc')continue;const ac=!!n.campos.acompana,l=por.get(ac?con:en(n.campos.lugar));
    if(l){l.gente.push({k:'n',id:n.id,n:cpName(n),l:l.id,img:n.tok||n.img||'',ac,rol:n.campos.rol||''});donde.set(n.id,l.id);}
  }
  return [donde,per,con,id];
}
/* quién cae en cada chincheta del mapa abierto (la del lugar o la de quien lo contiene): {gr: grupos y jugadores, pn: PNJ}; se rehace solo si cambia el modelo o el mapa */
let QP=null;
function quienPin(){
  if(QP&&QP.mo===MO&&QP.en===V.en)return QP.m;
  const m=new Map();
  for(const l of MO.por.values())if(l.gente.length){const p=enMapa(l.id,V.en);if(!p)continue;if(!m.has(p.id))m.set(p.id,{gr:[],pn:[]});const r=m.get(p.id);for(const g of l.gente)r[g.k==='n'?'pn':'gr'].push(g);}
  QP={mo:MO,en:V.en,m};return m;
}
const lg=id=>MO.por.get(id)||null,vm=l=>!!l&&!!l.mapa;
const cadena=id=>{const r=[];for(let l=lg(id);l;l=lg(l.pa))r.unshift(l);return r;},dentro=(id,de)=>cadena(id).some(l=>l.id===de);
const pinEn=(id,m)=>{const M=lg(m);return M?M.pines.find(p=>p.id===id)||null:null;};
/* dónde cae un lugar en un mapa: su chincheta o la del más cercano que lo contiene */
const enMapa=(id,m)=>{for(const l of cadena(id).reverse()){if(l.id===m)return null;const p=pinEn(l.id,m);if(p)return p;}return null;};
/* el mapa que enseña un lugar: uno que tenga su chincheta (el de su contenedor antes que otros), el del más cercano que lo contiene o el principal */
function mapaDe(id){
  const c=cadena(id).reverse().slice(1).filter(vm),con=c.find(m=>pinEn(id,m.id))||MO.mapas.find(m=>pinEn(id,m.id));
  return con?con.id:c[0]?c[0].id:vm(lg(id))?id:MO.principal;
}
const guarda=(l,luego)=>{l.editado=Date.now();if(luego)return cpSoon();_set_cpDirty(true);cpFlush();};

/* ---------- cronología del viaje: de dónde salió el grupo hasta hoy (nada se guarda: sale de las sesiones jugadas) ---------- */
/* Lo que cada sesión jugada deja ver a quien mira, para Notas.viaje. El máster, sus notas (escenas hechas con lugar). El jugador, SOLO lo que publica scPub de cada sesión:
   de las copias «pub_» o, viendo la app como jugador con las notas del máster delante, pasando cada sesión por scPub. Nada llega a Notas.viaje sin ese filtro */
function sesionesViaje(jug){
  const m=new Map();
  for(const i of CP){
    if(i.tipo!=='sesion')continue;const copia=String(i.id).startsWith('pub_'),id=String(i.id).replace(/^pub_/,'');
    if(m.has(id)||(!jug&&copia))continue;
    if(!jug){
      const c=i.campos;if(c.estado!=='jugada')continue;const p=scPub(i);
      m.set(id,{id,nombre:i.nombre,fecha:c.fecha||'',fm:c.fm||null,fmFin:c.fmFin||null,ini:+c.inicio||0,num:!!p&&p.estado==='jugada'&&!!(String(p.publico).trim()||p.escenas.length),escenas:(c.escenas||[]).filter(e=>e.ok&&e.lugar)});   // «ini»: como numera La Crónica
      continue;
    }
    const k=i.campos,p=copia?{nombre:i.nombre,fecha:k.fecha,estado:k.estado,fm:k.fm,fmFin:k.fmFin,publico:i.texto,escenas:k.escenas}:scPub(i);
    if(!p||p.estado!=='jugada')continue;
    const es=Array.isArray(p.escenas)?p.escenas:[];
    m.set(id,{id,nombre:p.nombre,fecha:p.fecha||'',fm:p.fm||null,fmFin:p.fmFin||null,ini:0,num:!!(String(p.publico||'').trim()||es.length),escenas:es.filter(e=>e&&e.ok&&e.lugar)});
  }
  return [...m.values()];
}
function calculaViaje(){
  const jug=!dm(),lugar=t=>{const s=String(t||'').trim();if(jug&&s===Notas.LUGAR_X)return {oculto:true};const id=MO.nom.get(limpio(s).trim());return id?{id}:null;};   // un lugar que el jugador no conoce ya llega como «Lugar desconocido»; un texto que no es un lugar que ve, no cuenta
  return Notas.viaje(sesionesViaje(jug),{lugar,hoy:MO.con});
}
/* el viaje y su recorrido en el mapa principal; se rehace solo si cambia el modelo o quién mira.
   Recorrido: st = las paradas en orden ({s: su sesión, p, pin: la chincheta donde cae (la del lugar o la de quien lo contiene), x, y, ok}; la última, «Hoy», sin sesión),
   ed = los tramos entre paradas colocadas (las que caen en el mismo punto se juntan; una parada oculta o sin colocar corta la línea) */
let VJ=null;
function viaje(){
  if(!VJ||VJ.mo!==MO||VJ.j!==dm()){
    const v=calculaViaje(),P=MO.principal,st=[],ed=[],hit=(l,s,p)=>{const n=l&&P?enMapa(l,P):null;return {s,p,pin:n?n.id:'',x:n?n.x:0,y:n?n.y:0,ok:!!n};};
    for(const s of v.ses)for(const p of s.paradas)st.push(hit(p.lugar,s.id,p));
    let hoy=null;
    if(v.hoy){if(v.hoy.nuevo){hoy=hit(v.hoy.lugar,'',{lugar:v.hoy.lugar,oculto:false,esc:[]});st.push(hoy);}else hoy=st[st.length-1];}
    let a=null;for(const q of st){if(!q.ok){a=null;continue;}if(a&&a.pin!==q.pin)ed.push({a,b:q});a=q;}
    VJ={mo:MO,j:dm(),v,r:{st,ed,hoy,salida:st.length&&st[0].ok?st[0]:null}};
  }
  return VJ.v;
}
const recorrido=()=>{viaje();return VJ.r;};
/* las sesiones del viaje con alguna parada colocada en el mapa principal (el botón «Ver en el mapa» de La Crónica) */
function mapaViajeSesiones(){modelo();return new Set(recorrido().st.filter(q=>q.ok&&q.s).map(q=>q.s));}

/* ---------- cámara (todo en píxeles de la vista) ---------- */
const W=()=>E.clientWidth,H=()=>E.clientHeight,movil=()=>W()<=760,izq=()=>(V.ind||V.cron||V.plan)&&W()>1200?420:0,corre=()=>V.cron||V.plan?izq():0,Mw=()=>lam?lam.naturalWidth:1,Mh=()=>lam?lam.naturalHeight:1;
function hueco(){
  const f=!q('.mp-ficha').hidden,c=q('.mp-cab'),ind=izq(),y0=c.offsetTop-12;   // y0: lo que baja la placa de la web (0 en la app, con la barra abajo)
  if(movil()){const y=c.offsetTop+c.offsetHeight+8;return {x:0,y,w:W(),h:Math.max(120,H()-y-12-(f?q('.mp-ficha').offsetHeight+8:crBaja()?q('.mp-cron').offsetHeight+8:V.plan?q('.mp-plan').offsetHeight+8:0))};}
  return {x:ind,y:y0,w:Math.max(200,W()-(f?410:0)-ind),h:Math.max(120,H()-y0-12)};
}
const cubre=()=>Math.max(W()/Mw(),H()/Mh()),cabe=()=>{const h=hueco();return Math.min(h.w/Mw(),h.h/Mh())*.97;};
const centra=(px,py,s)=>{const h=hueco();return {s,x:h.x+h.w/2-px*s,y:h.y+h.h/2-py*s};};
const entero=()=>centra(Mw()/2,Mh()/2,V.en===MO.principal?cubre():cabe());
/* el mapa principal es el fondo: mientras sea mayor que la pantalla, no deja huecos en los bordes */
function pon(c){
  if(V.en===MO.principal){const w=Mw()*c.s,h=Mh()*c.s;c={s:c.s,x:w>=W()-1?clamp(c.x,Math.min(W()-w,corre()),corre()):c.x,y:h>=H()-1?clamp(c.y,H()-h,0):c.y};}   // con la cronología abierta, el mapa puede correrse hasta su borde para que lo que va en su tramo no quede bajo la página: lo que queda a la izquierda lo tapa ella
  cam=c;if(lam)lam.style.transform=`translate(${c.x}px,${c.y}px) scale(${c.s})`;pinta();
}
function vuela(c,ms,fin){
  cancelAnimationFrame(ani);if(quieto()){pon(c);if(fin)fin();return;}
  const a=cam,t0=performance.now(),h=hueco(),cx=h.x+h.w/2,cy=h.y+h.h/2,wa=[(cx-a.x)/a.s,(cy-a.y)/a.s],wb=[(cx-c.x)/c.s,(cy-c.y)/c.s];
  const f=t=>{const k=clamp((t-t0)/ms,0,1),e=1-Math.pow(1-k,3),s=a.s*Math.pow(c.s/a.s,e),x=wa[0]+(wb[0]-wa[0])*e,y=wa[1]+(wb[1]-wa[1])*e;
    pon({s,x:cx-x*s,y:cy-y*s});if(k<1)ani=requestAnimationFrame(f);else if(fin)fin();};
  ani=requestAnimationFrame(f);
}
const XY=p=>[p.x/100*Mw(),p.y/100*Mh()],pant=p=>{const [x,y]=XY(p);return [x*cam.s+cam.x,y*cam.s+cam.y];};
function acerca(k,px,py){
  if(!lam)return;const h=hueco();px??=h.x+h.w/2;py??=h.y+h.h/2;
  const s=clamp(cam.s*k,cabe()*.8,Math.max(cubre(),cabe())*8),r=s/cam.s;cancelAnimationFrame(ani);pon({s,x:px-(px-cam.x)*r,y:py-(py-cam.y)*r});
}

/* ---------- láminas ---------- */
/* la imagen de un mapa, ya descargada y medida (o null si no se puede leer) */
async function imagen(l){const n=new Image();n.className='mp-lam';n.alt='';n.draggable=false;n.src=l.mapa;try{await n.decode();}catch{return null;}return n.naturalWidth?n:null;}
/* entrar en un mapa: la cámara cae sobre su chincheta y se abre la lámina nueva; salir, al revés. o.otra: el mismo lugar con otra imagen */
async function entra(id,o={}){
  const l=lg(id);if(!vm(l))return refresca();
  if(id===V.en&&lam&&!o.otra){V.sel=o.sel||'';refresca();return;}
  const turno=++carga,im=await imagen(l);if(turno!==carga||curView()!=='mapa')return;
  if(!im){toast('No se ha podido abrir el mapa de '+l.n);return;}
  const h=lam&&V.en!==id&&enMapa(id,V.en),sube=!!lam&&V.en!==id&&dentro(V.en,id),desde=V.en;
  const cambia=()=>{
    if(turno!==carga||curView()!=='mapa')return;
    anCierra();   // la anotación que se escribía se guarda en su mapa antes de dejarlo
    const v=lam;if(V.cron&&id!==MO.principal)cierraCron();if(id!==V.en)V.plan=false;   // entrar en otro mapa cierra la cronología
    V.en=id;V.sel=o.sel||'';V.pend='';q('.mp-lams').append(im);lam=im;anMide();paneles();
    const s=V.sel&&enMapa(V.sel,id),f=V.cron&&encuadreViaje()||(s?centra(...XY(s),Math.max(cubre(),entero().s)*1.15):entero()),p=sube&&enMapa(desde,id);
    if(quieto()||!v){if(v)v.remove();pon(f);return;}
    v.style.zIndex=1;const fin=()=>v.remove();v.animate([{opacity:1},{opacity:0}],{duration:320,fill:'forwards'}).finished.then(fin,fin);
    pon(p?centra(...XY(p),f.s*3):{s:f.s*.86,x:f.x+Mw()*f.s*.07,y:f.y+Mh()*f.s*.07});vuela(f,650);
  };
  if(h&&!quieto())vuela(centra(...XY(h),cam.s*3),420,cambia);else cambia();
}
function elige(id){
  const l=lg(id);if(!l)return;const p=pinEn(id,V.en);
  if(id===V.en||p||!MO.principal){
    V.sel=id;paneles();if(!p){pinta();return;}
    const h=hueco(),[x,y]=pant(p);if(x<h.x+90||x>h.x+h.w-170||y<h.y+80||y>h.y+h.h-60)vuela(centra(...XY(p),cam.s),450);else pinta();
    return;
  }
  const m=mapaDe(id);if(m===V.en&&lam){V.sel=id;refresca();}else entra(m,{sel:id});
}

/* ---------- chinchetas ---------- */
/* el radio de una chincheta con su anillo, en píxeles, por su tamaño (el CSS lo calcula igual con --dd, --ex y --t) */
const radio=(l,a)=>(vm(l)?22:12)*(a.t||1);
/* los colores elegidos a mano (Notas.PIN_COLORES), en variables; los que no, los pone el CSS. Con un fondo elegido y sin color de icono o de letra, este sale claro u oscuro, el que se lea.
   cf2/cb2: el anillo de «tiene mapa», en un tono más oscuro; lc: el contorno de la letra sin fondo, contrario a ella */
const claro=h=>{const [r,g,b]=[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return .2126*r+.7152*g+.0722*b>.2;};
const lee=h=>claro(h)?'#2b1d10':'#ffffff';
function pinTinta(b,a){
  const osc=c=>c&&`color-mix(in srgb,${c} 55%,#000)`,v={cf:a.cf,ci:a.ci||(a.cf&&lee(a.cf)),cb:a.cb,cf2:osc(a.cf),cb2:osc(a.cb),lf:a.lf,ll:a.ll||(a.lf&&a.fo!==false&&lee(a.lf)),lb:a.lb,lc:a.ll&&(claro(a.ll)?'rgb(30 20 10/.85)':'')};
  for(const k in v)if(v[k])b.style.setProperty('--'+k,v[k]);else b.style.removeProperty('--'+k);
}
function pinta(){
  const cont=q('.mp-pins');if(!lam){cont.textContent='';anota();return;}
  rutaPos();rejPos();
  const ps=lg(V.en)?lg(V.en).pines:[],ocup=[],h=hueco(),viejas=new Map([...cont.children].map(b=>[b.dataset.p,b])),autos=[];
  for(const [k,b] of viejas)if(!ps.some(p=>p.id===k))b.remove();
  const QM=quienPin();
  for(const p of ps){const [x,y]=pant(p),g=QM.get(p.id),r=Math.max(12,radio(lg(p.id),p.a||{}))+5;ocup.push([x-r,y-(g&&g.gr.length?r+19:r),x+r,y+(g&&g.pn.length?r+19:r)]);}   // las insignias de quién está aquí van arriba (gente) y abajo (PNJ): los nombres no las pisan
  const orden=ps.map(p=>[p,lg(p.id)]).sort(([,a],[,b])=>(b.id===V.sel)-(a.id===V.sel)||vm(b)-vm(a));
  for(const [p,l] of orden){
    let b=viejas.get(l.id);if(!b){b=document.createElement('button');b.type='button';b.dataset.p=l.id;cont.append(b);}
    const a=p.a||{},g=QM.get(l.id),gn=g?g.gr.map(x=>x.n):[],k=[l.n,l.c,vm(l),l.pub,gn.join(','),g?g.pn.length:0,JSON.stringify(a)].join('|');
    b.className='mp-p'+(vm(l)?' map':'')+(l.pub?'':' ocu')+(l.id===V.sel?' on':'');
    if(b._k!==k){b._k=k;b._w=0;   // el letrero se vuelve a medir solo cuando cambia algo de él (nombre, letra, aspecto), no en cada fotograma
      b.style.setProperty('--t',a.t||1);b.style.setProperty('--f',a.f||1);pinTinta(b,a);
      const ti=gn.length?'Aquí: '+gn.join(', '):'',tp=g&&g.pn.length?g.pn.length+' PNJ':'';   // la insignia y su nombre accesible (en el botón, que ya la lee)
      b.innerHTML=`<span class="mp-d">${svg(a.i||(vm(l)?'mapa':l.ic))}</span>${gn.length?`<span class="mp-q" title="${esc(ti)}">${svg('gente')}${gn.length>1?`<b>${gn.length}</b>`:''}</span>`:''}${tp?`<span class="mp-q n" title="${esc(tp+' aquí')}">${esc(tp)}</span>`:''}<span class="mp-l noi18n${a.fo===false?' sf':''}${a.bo===false?' sb':''}${a.so===false?' ss':''}">${esc(l.n)}</span>`;
      b.setAttribute('aria-label',l.n+(l.c?', '+l.c:'')+(vm(l)?', tiene mapa propio':'')+(l.pub?'':', los jugadores no lo conocen')+(gn.length?', '+ti:'')+(tp?', '+tp+' aquí':''));}
    const [x,y]=pant(p),e=b.lastChild,pos=a.p||'';b.style.transform=`translate(${x}px,${y}px)`;
    if(pos==='o'){e.dataset.s='o';continue;}   // oculto: ni al pasar por encima (el botón conserva su nombre accesible)
    if(!b._w){e.dataset.s=pos||'d';b._w=e.offsetWidth||90;b._h=e.offsetHeight||24;}
    const w=b._w,t=b._h,d=radio(l,a)+10,c={d:[x+d,y-t/2,x+d+w,y+t/2],i:[x-d-w,y-t/2,x-d,y+t/2],b:[x-w/2,y+d,x+w/2,y+d+t],a:[x-w/2,y-d-t,x+w/2,y-d]};
    if(pos){e.dataset.s=pos;ocup.push(c[pos]);}else autos.push([e,c]);   // el sitio elegido a mano se respeta aunque choque; los automáticos lo esquivan, así que van después
  }
  for(const [e,c] of autos){   // el nombre, en el primer lado libre; sin sitio, al pasar por encima
    let s='x';for(const z of 'diba'){const r=c[z];if(r[0]>4&&r[2]<h.x+h.w-4&&!ocup.some(o=>o[0]<r[2]&&o[2]>r[0]&&o[1]<r[3]&&o[3]>r[1])){s=z;ocup.push(r);break;}}
    e.dataset.s=s;
  }
  anota();
}
/* ---------- anotaciones del máster (solo máster) ----------
   Papel adherido pequeño bajo las chinchetas y sobre el recorrido. Cada una es un <div class="mp-a"> con su botón (o, escribiéndola, su editor), que solo se rehace si cambia su texto o su estado;
   en cada fotograma solo se mueve (transform), sin medir nada. Lejos (poca escala, AM.r) se queda en un puntito para no tapar el mapa. Un jugador (o «Ver como jugador») no tiene nada que pintar */
const anMide=()=>{AM.r=Math.min(W()/Mw(),H()/Mh());AM.w=W();AM.h=H();};
const NOM_AN={amarillo:'Amarillo',verde:'Verde',azul:'Azul',rosa:'Rosa',naranja:'Naranja'};
const anIt=(id,lu=V.en)=>anGet(lu).find(a=>a.id===id)||null,anots=()=>dm()&&lam&&V.en&&V.anv?anGet(V.en):[],anSz=(a,d)=>Math.round(Math.min(2.5,Math.max(.7,a.s+.2*d))*10)/10;
const anEditor=a=>`<div class="mp-ae"><textarea class="mp-an-t noi18n" rows="3" maxlength="${Notas.ANOT_TXT}" aria-label="Texto de la anotación. Intro guarda, Mayús e Intro salta de línea y Esc cancela" placeholder="Escribe aquí…"></textarea>
  <div class="mp-ar"><div class="mp-sws" role="group" aria-label="Color">${Notas.ANOT_COLORES.map(c=>`<button type="button" class="mp-sw c-${c}" data-mp="ancol" data-v="${c}" aria-pressed="${a.c===c}" aria-label="Color ${NOM_AN[c].toLowerCase()}" title="${NOM_AN[c]}">${svg('check')}</button>`).join('')}</div>
  <div class="mp-ar2" role="group" aria-label="Tamaño de la letra"><button type="button" class="mp-bt" data-mp="ans" data-d="-1" aria-label="Letra más pequeña">A−</button><button type="button" class="mp-bt" data-mp="ans" data-d="1" aria-label="Letra más grande">A+</button></div></div>
  <div class="mp-ar"><button type="button" class="mp-bt" data-mp="anborra">Borrar</button><button type="button" class="mp-bt" data-mp="anok">Listo</button></div></div>`;
function anota(){
  const C=q('.mp-an');if(!C)return;
  const ls=anots(),ed=V.an&&V.an.lu===V.en?V.an.id:'',lejos=cam.s<AM.r*.8,viejas=new Map([...C.children].map(b=>[b.dataset.a,b]));
  for(const [k,b] of viejas)if(!ls.some(a=>a.id===k))b.remove();
  C.classList.toggle('ed',!!ed&&ls.some(a=>a.id===ed));
  for(const a of ls){
    let b=viejas.get(a.id);if(!b){b=document.createElement('div');b.dataset.a=a.id;C.append(b);}
    const e=a.id===ed,k=(e?'e|':lejos?'p|':'n|')+(e?'':a.t),sk=[e,lejos,a.c,a.s].join();
    if(b._k!==k){b._k=k;const foco=b.contains(document.activeElement);   // si se rehace con el foco dentro (llegó un cambio de otro dispositivo), el foco se queda en ella
      if(e){b.innerHTML=anEditor(a);const t=b.querySelector('textarea');t.value=a.t;}
      else b.innerHTML=`<button type="button" class="mp-ab" aria-label="${esc('Anotación: '+a.t.replace(/\s+/g,' ').slice(0,120))}"><span class="mp-at noi18n">${esc(a.t)}</span></button>`;
      if(foco){const n=b.querySelector('textarea,.mp-ab');if(n)n.focus({preventScroll:true});}}
    if(b._s!==sk){b._s=sk;b.className='mp-a c-'+a.c+(e?' ed':lejos?' pt':'');b.style.setProperty('--s',a.s);}
    const [x,y]=pant(a);b.style.transform=`translate(${x}px,${y}px)`;
    if(e){b.classList.toggle('der',x>AM.w-270);b.classList.toggle('abj',y>AM.h-250);}   // el editor se abre hacia donde hay sitio
  }
}
/* escribir una (la que había abierta se guarda antes). nueva: recién creada, sin nada que recuperar con Esc */
function abreAn(id,nueva){
  const a=dm()&&anIt(id);if(!a||(V.an&&V.an.id===id))return;
  anCierra();V.an={id,lu:V.en,ini:nueva?null:{...a}};pinta();
  const t=q('.mp-an-t');if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length);}
}
/* cierra el editor: guarda (una sin texto desaparece) o, con cancela, deja la anotación como estaba (una nueva, sin existir). foco: devolverlo a la anotación (con el teclado) */
function anCierra(cancela,foco){
  const x=V.an;if(!x)return;V.an=null;const a=anIt(x.id,x.lu);
  if(a){
    if(cancela){if(x.ini)anPon(x.lu,{...x.ini},true);else anBorra(x.lu,x.id);}
    else{a.t=a.t.trim();if(a.t)anPon(x.lu,a,true);else anBorra(x.lu,x.id);}
  }
  anGuarda();
  if(E&&lam){mandos();pinta();if(foco){const b=q(`.mp-a[data-a="${CSS.escape(x.id)}"] .mp-ab`);if(b)b.focus();}}
}
/* una nueva en este punto (en %); se escribe ahí mismo */
function anNueva(x,y){
  if(!dm()||!lam)return;
  if(anGet(V.en).length>=Notas.ANOT_MAX){toast('Este mapa ya tiene '+Notas.ANOT_MAX+' anotaciones, el máximo');return;}
  anCierra();V.anv=true;const r=n=>Math.round(clamp(n,0,100)*100)/100,a={id:Notas.uid(),x:r(x),y:r(y),t:'',c:'amarillo',s:1};
  if(!anPon(V.en,a,true))return;mandos();abreAn(a.id,true);
}
/* un cambio en la que se escribe (color o tamaño): se ve al momento y se guarda con retardo */
function anAj(c){
  const x=V.an,a=x&&anIt(x.id,x.lu);if(!a)return;Object.assign(a,c);anPon(x.lu,a,true);pinta();
  q('.mp-an').querySelectorAll('.mp-sw').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===a.c)));
}

/* ---------- paneles ---------- */
const bt=(a,ico,t,x='',tit='')=>`<button type="button" class="mp-bt" data-mp="${a}"${x}${tit?` title="${esc(tit)}" aria-label="${esc(tit)}"`:''}>${ico?svg(ico):''}${t?`<span class="mp-t">${esc(t)}</span>`:''}</button>`;
const fila=(l,x='')=>`<button type="button" class="mp-li" data-mp="elige" data-id="${esc(l.id)}"${l.id===V.sel?' aria-current="true"':''}><span class="mp-ti${vm(l)?' m':''}${l.pub?'':' o'}">${svg(vm(l)?'mapa':l.ic)}</span><span class="mp-g"><span class="noi18n">${esc(l.n)}</span>${x?`<small class="noi18n">${esc(x)}</small>`:''}</span></button>`;
/* lo que lee un jugador del lugar: su copia pública, la ficha si está compartida entera o, si no, «Lo que ven los jugadores» */
const textoPub=it=>String(it.id).startsWith('pub_')||it.visibilidad!=='dm'?it.texto:it.campos.publico;
const chk=(k,on,t,ay='',fijo=false,at='mpc')=>`<label class="mp-chk"><input type="checkbox" data-${at}="${k}"${on?' checked':''}${fijo?' disabled':''}><span>${t}${ay?`<small>${ay}</small>`:''}</span></label>`;
/* los datos que cambia el máster */
function fichaDatos(l,it){
  const solo=it.visibilidad==='dm',ya=!it.campos.conocido&&l.pub,otros=[...MO.por.values()].filter(x=>!dentro(x.id,l.id)).map(x=>[x,cadena(x.id).map(y=>y.n).join(' › ')]).sort((a,b)=>a[1].localeCompare(b[1]));
  return `<h3>Los jugadores</h3>${chk('conocido',l.pub,'Los jugadores conocen este lugar',ya?(solo?'Tiene descripción para ellos o su mapa está a la vista.':'Su ficha está compartida.'):'Ven su nombre, su tipo y su imagen.',ya)}
    ${it.mapa&&solo?chk('vermapa',it.campos.vermapa,'Pueden ver su mapa','Con las chinchetas de los lugares que conocen.'):''}
    ${solo?`<label class="mp-c">Descripción para los jugadores<textarea rows="3" data-mpc="publico">${esc(it.campos.publico||'')}</textarea></label>`:''}
    <h3>Datos del lugar</h3><label class="mp-c">Tipo<input data-mpc="clase" list="mp-clases" maxlength="120" value="${esc(it.campos.clase||'')}"></label>
    <label class="mp-c">Dentro de<select data-mpc="padre"><option value="">Ningún otro lugar</option>${otros.map(([x,t])=>`<option value="${esc(x.id)}"${x.id===l.pa?' selected':''}>${esc(t)}</option>`).join('')}</select></label>
    ${it.mapa?chk('combate',it.campos.combate,'Sirve como mapa de combate')+chk('principal',l.id===MO.principal,'Es el mapa principal de la campaña','El primero que se abre.',l.id===MO.principal&&!!it.campos.principal):''}
    <div class="mp-fila"><button type="button" class="mp-b" data-mp="sube" data-id="${esc(l.id)}">${svg('mapa')}${it.mapa?'Cambiar el mapa':'Añadir un mapa'}</button>${it.mapa?'<button type="button" class="mp-b" data-mp="quitamapa">Quitar el mapa</button>':''}${pinEn(l.id,V.en)?'<button type="button" class="mp-b" data-mp="quitapin">Quitar la chincheta</button>':''}<a class="mp-b" href="${esc(Notas.href(it))}">${svg('nota')}Abrir su ficha</a></div>`;
}
/* «Chincheta en este mapa» (solo máster): el aspecto de esta chincheta, no del lugar; el mismo lugar puede verse distinto en otro mapa. Se cambia en su sitio (pinCambia), sin rehacer la ficha, para no perder el foco al arrastrar un control */
const NOM_IC={mapa:'Mapa',region:'Región',ciudad:'Ciudad',taberna:'Taberna',tienda:'Tienda',templo:'Templo',ruina:'Ruina',natural:'Paraje natural',casa:'Casa',sala:'Sala'};
const num=n=>n.toLocaleString('es',{maximumFractionDigits:2});
/* el color que se ve ahora en cada parte: el elegido o, sin él, el automático (los mismos del CSS); es lo que enseña su muestra */
const pinCols=(l,a)=>{const m=vm(l);return {cf:a.cf||(!l.pub?'#55504a':m?'#2b5240':'#a8331f'),ci:a.ci||(a.cf?lee(a.cf):m?'#f1deae':'#ffffff'),cb:a.cb||(m?'#d4b06a':'#f1e3bd'),lf:a.lf||'#f1e3bd',ll:a.ll||(a.lf&&a.fo!==false?lee(a.lf):'#2b1d10'),lb:a.lb||'#8a6f3c'};};
const pinColHTML=(l,a,ks)=>{const c=pinCols(l,a);return `<div class="mp-cols">${ks.map(([k,n,de])=>`<div class="mp-col"><label>${n}<input type="color" data-mpa="${k}" value="${c[k]}" list="mp-tintas" aria-label="Color: ${de}"></label><button type="button" class="mp-ib" data-mp="pinauto" data-v="${k}" aria-pressed="${!a[k]}" aria-label="Color automático: ${de}" title="Color automático">Auto</button></div>`).join('')}</div>`;};
function pinHTML(l){
  const p=pinEn(l.id,V.en);if(!p)return '';const a=p.a||{},t=a.t||1,f=a.f||1;
  const ps=[['','Automática'],['a','Arriba'],['b','Abajo'],['d','A la derecha'],['i','A la izquierda'],['o','Oculto']];
  return `<details class="mp-det"${V.pinab?' open':''}><summary>Chincheta en este mapa</summary>
    <p class="mp-sub">Solo cambia cómo se ve en este mapa; los jugadores la ven igual.</p>
    <div role="group" aria-label="Icono"><span class="mp-rot">Icono</span><div class="mp-ics">${['',...Notas.PIN_ICONOS].map(k=>`<button type="button" class="mp-ib" data-mp="pini" data-v="${k}" aria-pressed="${(a.i||'')===k}" aria-label="${k?'Icono: '+NOM_IC[k]:'Icono automático, según el tipo'}" title="${k?NOM_IC[k]:'Automático, según el tipo'}">${k?svg(k):'Auto'}</button>`).join('')}</div></div>
    <div class="mp-c"><span id="mp-lt" class="mp-rot">Tamaño de la chincheta <b data-mpv="t">×${num(t)}</b></span><div class="mp-rg"><button type="button" class="mp-b" data-mp="pint" data-d="-1" aria-label="Más pequeña">−</button><input type="range" min="0.6" max="4" step="0.1" value="${t}" data-mpa="t" aria-labelledby="mp-lt"><button type="button" class="mp-b" data-mp="pint" data-d="1" aria-label="Más grande">+</button></div></div>
    <span class="mp-rot">Colores de la chincheta</span>${pinColHTML(l,a,[['cf','Fondo','fondo de la chincheta'],['ci','Icono','icono'],['cb','Borde','borde de la chincheta']])}
    <h3>Letrero</h3>
    <label class="mp-c">Posición<select data-mpa="p">${ps.map(([k,n])=>`<option value="${k}"${(a.p||'')===k?' selected':''}>${n}</option>`).join('')}</select></label>
    <div class="mp-c"><span id="mp-lf" class="mp-rot">Tamaño de la letra <b data-mpv="f">×${num(f)}</b></span><div class="mp-rg"><input type="range" min="0.7" max="2" step="0.1" value="${f}" data-mpa="f" aria-labelledby="mp-lf"></div></div>
    ${chk('fo',a.fo!==false,'Con fondo','','','mpa')}${chk('bo',a.bo!==false,'Con borde','','','mpa')}${chk('so',a.so!==false,'Con sombra','','','mpa')}
    <span class="mp-rot">Colores del letrero</span>${pinColHTML(l,a,[['ll','Letra','letra del letrero'],['lf','Fondo','fondo del letrero'],['lb','Borde','borde del letrero']])}
    <div class="mp-fila"><button type="button" class="mp-b" data-mp="pinreset">Volver al aspecto normal</button></div></details>`;
}
/* un cambio en el aspecto: se normaliza como al guardar, se anota en la chincheta y en el modelo y se ve al momento. luego: guardar con retardo (un control que se arrastra) */
function pinCambia(c,luego){
  const m=cpGet(V.en),p=pinEn(V.sel,V.en),r=m&&p&&m.campos.pines[p.n];if(!r||!dm())return;
  const a=Notas.pinA({...(r.a||{}),...c});
  if(a)r.a=a;else delete r.a;p.a=a;guarda(m,luego);pinta();pinPanel(a||{});
}
/* pone en los controles del desplegable lo que vale ahora (sin tocar el que se está usando) */
function pinPanel(a){
  const D=q('.mp-det');if(!D)return;const f=document.activeElement;
  D.querySelectorAll('[data-mp=pini]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===(a.i||''))));
  for(const [k,v] of [['t',a.t||1],['f',a.f||1]]){const i=D.querySelector(`[data-mpa=${k}]`);if(i!==f)i.value=v;D.querySelector(`[data-mpv=${k}]`).textContent='×'+num(v);}
  const sl=D.querySelector('[data-mpa=p]');if(sl!==f)sl.value=a.p||'';
  for(const k of ['fo','bo','so']){const i=D.querySelector(`[data-mpa=${k}]`);if(i!==f)i.checked=a[k]!==false;}
  const l=lg(V.sel);if(l){const c=pinCols(l,a);for(const k of Notas.PIN_COLORES){const i=D.querySelector(`[data-mpa=${k}]`);if(i.value!==c[k])i.value=c[k];D.querySelector(`[data-mp=pinauto][data-v=${k}]`).setAttribute('aria-pressed',String(!a[k]));}}
}
/* ---------- cuadrícula del mapa de combate (solo máster) ----------
   El lugar con mapa que «Sirve como mapa de combate» guarda su cuadrícula en campos.cuadricula {w,h,casilla,offx,offy,cuad,propia?}: píxeles de la imagen, como el mapa táctico (normMapa pone los límites y
   las reglas, y da las casillas que salen). w y h son los de la imagen con que se ajustó: con otra imagen ya no vale y se ignora (cuadV). «Usar en el combate» se la lleva al combate (mpUsarLugar). */
const usaBtn=l=>`<button type="button" class="mp-b" data-mp="usacb" data-id="${esc(l.id)}">${svg('rejilla')}Usar en el combate</button>`;
const cuadV=it=>{const g=it&&it.campos.cuadricula;return g&&lam&&g.w===Mw()&&g.h===Mh()?g:null;};
const cuadBase=()=>({casilla:MapasTacticos.MAPA.casilla.def,offx:0,offy:0,cuad:false});
function cuadHTML(l,it){
  if(!it.mapa||!it.campos.combate||l.id!==V.en||!lam)return '';
  const C=MapasTacticos.MAPA.casilla,g=cuadV(it)||cuadBase();
  const aj=(k,et,min,max)=>`<div class="mp-c"><span id="mp-g-${k}" class="mp-rot">${et}</span><div class="mp-rg"><button type="button" class="mp-b" data-mp="gaj" data-k="${k}" data-d="-1" aria-label="${et}: menos">−</button><input type="range" min="${min}" max="${max}" step="0.1" value="${g[k]}" data-mpg="${k}" aria-labelledby="mp-g-${k}"><button type="button" class="mp-b" data-mp="gaj" data-k="${k}" data-d="1" aria-label="${et}: más">+</button><input type="number" class="mp-gn" min="${min}" max="${max}" step="0.1" inputmode="decimal" value="${g[k]}" data-mpg="${k}" aria-labelledby="mp-g-${k}"></div></div>`;
  return `<details class="mp-det mp-cuadr"${V.cuab?' open':''}><summary>Cuadrícula</summary>
    <p class="mp-sub">Para usar este mapa en el combate. Solo la ves tú; los jugadores no la reciben.</p>
    ${chk('cuad',!!cuadV(it)&&g.cuad,'Ver la cuadrícula','','','mpg')}
    ${aj('casilla','Casilla (píxeles de la imagen)',C.min,C.max)}${aj('offx','Desplazar ← → (píxeles)',0,g.casilla)}${aj('offy','Desplazar ↑ ↓ (píxeles)',0,g.casilla)}
    <p class="mp-sub nou" role="status" data-gv="info"></p>
    <div class="mp-fila"><button type="button" class="mp-b pr" data-mp="usacb" data-id="${esc(l.id)}">${svg('rejilla')}Usar en el combate</button></div></details>`;
}
/* un cambio en la cuadrícula: se normaliza como el mapa táctico, se ve al momento y se guarda (con retardo si es un control que se arrastra); la ficha no se rehace, para no perder el foco */
function cuadCambia(c,luego){
  const m=cpGet(V.en);if(!m||!dm()||!lam||!m.mapa||!m.campos.combate)return;
  const r=MapasTacticos.normMapa({...(cuadV(m)||{...cuadBase(),cuad:true}),...c,w:Mw(),h:Mh()});
  if(m.campos.plano)m.campos.plano=Plano.reescala(m.campos.plano,cuadV(m)||r,r);   // las paredes (sección «Mapas») siguen sobre el dibujo
  m.campos.cuadricula={w:r.w,h:r.h,casilla:r.casilla,offx:r.offx,offy:r.offy,cuad:r.cuad,...(r.propia?{propia:true}:{})};guarda(m,luego);rejilla();cuadPanel();
}
/* pone en los controles lo que vale ahora (sin tocar el que se está usando) y cuántas casillas salen */
function cuadPanel(){
  const D=q('.mp-cuadr'),m=cpGet(V.en);if(!D||!m)return;
  const g=cuadV(m)||cuadBase(),r=MapasTacticos.normMapa({...g,w:Mw(),h:Mh()}),f=document.activeElement,M=MapasTacticos.MAPA.metros;
  D.querySelector('[data-mpg=cuad]').checked=!!cuadV(m)&&g.cuad;
  for(const k of ['casilla','offx','offy'])for(const i of D.querySelectorAll(`[data-mpg=${k}]`)){if(k!=='casilla')i.max=g.casilla;if(i!==f)i.value=g[k];}
  // (el párrafo lleva «nou»: el conversor de unidades de la app leería «20 casillas» o «30 metros» como distancias del juego y lo reescribiría)
  D.querySelector('[data-gv=info]').textContent=`Con esto salen ${r.cols} × ${r.filas} casillas: ${num(r.cols*M)} × ${num(r.filas*M)} metros (1 casilla = ${num(M)} m).`;
}
/* dibujo: un SVG en el mundo del mapa, bajo el recorrido, las anotaciones y las chinchetas. Dos trazos (oscuro y claro) para leerse en mapas claros y oscuros, sin escalar. Como el recorrido, solo se mueve con la
   cámara (transform); el trazo se rehace si cambia la cuadrícula o, al alejar, si las casillas quedan menores de 7 px: entonces se dibuja una línea de cada 2, 4, 8… casillas (siempre sobre la cuadrícula) */
let RJ=null;
const lod=cs=>[1,2,4,8,16,32].find(k=>cs*k*cam.s>=7)||32;
function rejilla(){
  const sv=q('.mp-rej');if(!sv)return;
  const m=dm()&&lam&&V.en?cpGet(V.en):null,g=m&&m.mapa&&m.campos.combate?cuadV(m):null;
  if(!g||!g.cuad){if(RJ||sv.firstChild){sv.textContent='';RJ=null;}return;}
  const f=[V.en,g.casilla,g.offx,g.offy,g.w,g.h,g.propia].join();
  if(!RJ||RJ.f!==f){sv.innerHTML=`<g${g.propia?' class="propia"':''}></g>`;RJ={f,g,r:MapasTacticos.normMapa(g),e:sv.firstChild,k:0};}
  rejPos();
}
function rejPos(){
  if(!RJ)return;
  if(!dm()){RJ=null;q('.mp-rej').textContent='';return;}   // «Ver como jugador»: nada que dibujar
  const {g,r,e}=RJ,k=lod(g.casilla);
  if(k!==RJ.k){
    RJ.k=k;const cs=g.casilla,n=v=>Math.round(v*100)/100,x1=g.offx+r.cols*cs,y1=g.offy+r.filas*cs;let d='';
    for(let i=0;i<=r.cols;i+=k)d+=`M${n(g.offx+i*cs)} ${g.offy}V${n(y1)}`;
    for(let j=0;j<=r.filas;j+=k)d+=`M${g.offx} ${n(g.offy+j*cs)}H${n(x1)}`;
    e.innerHTML=`<path class="s" d="${d}"/><path class="l" d="${d}"/>`;
  }
  e.setAttribute('transform',`translate(${cam.x} ${cam.y}) scale(${cam.s})`);
}
/* «Quién está aquí»: lo que hay en este lugar y, para el máster, el control para traer a alguien y quitarlo. De lo que hay en lugares de dentro solo se dice dónde */
function quienHTML(l){
  const m=dm(),dn=[...MO.por.values()].filter(x=>x.id!==l.id&&x.gente.length&&dentro(x.id,l.id)).sort((a,b)=>a.n.localeCompare(b.n,undefined,{numeric:true}));
  if(!m&&!l.gente.length&&!dn.length)return '';
  const fila_=g=>`<div class="mp-qf"><span class="mp-fo">${g.img?`<img src="${esc(g.img)}" alt="">`:svg(g.k==='n'?'persona':'gente')}</span><span class="mp-g"><span class="noi18n">${esc(g.n)}</span><small>${g.k==='g'?'Grupo':g.k==='p'?'Jugador, aparte de su grupo':g.ac?'PNJ, acompaña al grupo':'PNJ'+(g.rol?', '+esc(g.rol):'')}</small></span>${m&&!g.ac?`<button type="button" class="mp-b" data-mp="quita" data-k="${g.k}" data-id="${esc(g.id)}" aria-label="${esc((g.k==='p'?'Que ':'Quitar a ')+g.n+(g.k==='p'?' vuelva con su grupo':' de aquí'))}">${g.k==='p'?'Con su grupo':'Quitar'}</button>`:''}</div>`;
  return `<h3>Quién está aquí</h3>${l.gente.length?l.gente.map(fila_).join(''):'<p class="mp-sub">Nadie, de momento.</p>'}
    ${dn.length?`<p class="mp-sub">También hay gente dentro, en:</p>${dn.map(x=>fila(x)).join('')}`:''}${m?trae(l):''}`;
}
/* el control del máster: elegir a quién (grupo, jugador o PNJ; con dónde está ahora) y pulsar. Un PNJ que acompaña al grupo va donde el grupo */
function trae(l){
  const en=k=>{const d=lg(MO.donde.get(k));return d?' (ahora en '+d.n+')':'';},nota=g=>Grupos.notaDe(CP,g),o=(v,t)=>`<option value="${esc(v)}">${esc(t)}</option>`;
  const gs=CP.filter(i=>i.tipo==='grupo'&&MO.donde.get(i.id)!==l.id).map(i=>o('g:'+i.id,cpName(i)+en(i.id)));
  const ps=MO.per.map(p=>[p,nota(p.g)]).filter(([p,n])=>n&&(MO.donde.get(n.id+':'+p.m)||MO.donde.get(n.id))!==l.id).map(([p,n])=>o('p:'+n.id+':'+p.m,p.n+(MO.donde.has(n.id+':'+p.m)?en(n.id+':'+p.m):MO.donde.has(n.id)?' (con su grupo'+(MO.donde.get(n.id)?' en '+lg(MO.donde.get(n.id)).n:'')+')':'')));
  const ns=CP.filter(i=>i.tipo==='npc'&&!i.campos.acompana&&MO.donde.get(i.id)!==l.id).map(i=>o('n:'+i.id,cpName(i)+en(i.id)));
  if(!gs.length&&!ps.length&&!ns.length)return '';
  const og=(t,a)=>a.length?`<optgroup label="${t}">${a.join('')}</optgroup>`:'';
  return `<div class="mp-trae"><label class="mp-c">Traer a este lugar<select data-mpq><option value="">Elige quién…</option>${og('Grupos',gs)}${og('Jugadores',ps)}${og('PNJ',ns)}</select></label><button type="button" class="mp-b" data-mp="trae" data-id="${esc(l.id)}">Traer aquí</button></div>`;
}
function ficha(){
  const F=q('.mp-ficha'),l=lg(V.sel),it=l&&cpGet(l.id);F.hidden=!it;if(!it){F.textContent='';return;}
  const m=dm(),pa=lg(l.pa),pub=textoPub(it),priv=m&&it.visibilidad==='dm'&&it.texto;
  F.innerHTML=`<div class="mp-hoja"><button type="button" class="mp-x" data-mp="cierra" aria-label="Cerrar la ficha">✕</button><h2 class="noi18n">${esc(l.n)}</h2><p class="mp-sub noi18n">${esc([l.c,pa&&'en '+pa.n].filter(Boolean).join(' '))}</p>${m&&!l.pub?'<p class="mp-sub">Los jugadores no lo conocen.</p>':''}
    ${vm(l)&&l.id!==V.en?`<div class="mp-fila"><button type="button" class="mp-b pr" data-mp="entra" data-id="${esc(l.id)}">${svg('mapa')}Entrar en el mapa</button>${m&&it.campos.combate?usaBtn(l):''}${l.mpub?'':'<span class="mp-sub">Mapa solo para ti</span>'}</div>`:''}
    ${it.img?`<img class="mp-img" src="${it.img}" alt="">`:''}
    ${pub?`<div class="mp-txt cpmd">${Notas.md(pub,[],{})}</div>`:m?'<p class="mp-sub">Los jugadores todavía no tienen descripción de este lugar.</p>':''}
    ${priv?`<div class="mp-solo"><b>Solo máster</b><div class="mp-txt cpmd">${Notas.md(it.texto,CP,{auto:true,self:it.id})}</div></div>`:''}
    ${quienHTML(l)}
    ${m?pinHTML(l):''}${m?cuadHTML(l,it):''}
    ${l.h.length?`<h3>Lugares dentro</h3>${l.h.map(h=>fila(lg(h),[lg(h).c,m&&vm(l)&&!pinEn(h,l.id)?'sin colocar en el mapa':''].filter(Boolean).join(', '))).join('')}`:''}
    ${m?fichaDatos(l,it):''}</div>`;
}
function indice(){
  const I=q('.mp-indice');I.hidden=!V.ind;if(!V.ind){I.textContent='';return;}   // cerrado, sin contenido: al pasar a «Ver como jugador» no queda en el DOM la lista del máster
  if(!I.firstChild)I.innerHTML='<div class="mp-hoja"><button type="button" class="mp-x" data-mp="indice" aria-label="Cerrar el índice">✕</button><h2>Lugares</h2><p class="mp-sub mp-cuenta"></p><label class="mp-c">Buscar<input class="mp-busca" type="search" autocomplete="off"></label><div class="mp-arb"></div></div>';
  const m=lg(V.en),n=m?m.pines.length:0,sin=m&&dm()?m.h.filter(h=>!pinEn(h,m.id)).length:0;   // el recuento de lugares del mapa abierto
  I.querySelector('.mp-cuenta').textContent=m?(n===1?'1 lugar en este mapa':n+' lugares en este mapa')+(sin?`, ${sin} sin colocar`:''):'';
  const b=limpio(V.busca.trim()),falta=l=>{const p=lg(l.pa);return dm()&&vm(p)&&!pinEn(l.id,p.id)?'Sin colocar en el mapa':'';};
  const rama=l=>`<li>${fila(l,falta(l))}${l.h.length?`<ul>${l.h.map(h=>rama(lg(h))).join('')}</ul>`:''}</li>`;
  I.querySelector('.mp-arb').innerHTML=b?[...MO.por.values()].filter(l=>limpio(l.n+' '+l.c).includes(b)).map(l=>fila(l,cadena(l.id).slice(0,-1).map(x=>x.n).join(' › '))).join('')||'<p class="mp-sub">Ningún lugar con ese nombre.</p>'
    :MO.raices.length?`<ul>${MO.raices.map(rama).join('')}</ul>`:'<p class="mp-sub">Todavía no hay lugares.</p>';
}
/* ---------- cronología: la página de la izquierda y el recorrido sobre el mapa ---------- */
const crBaja=()=>V.cron&&V.cv&&movil()&&!V.sel;   // en el móvil, al elegir algo la página baja a media altura: se ve el mapa
const fSes=s=>{
  if(s.fm&&window.Harptos&&Harptos.fmValida(s.fm))return Harptos.fmRango(s.fm,s.fmFin);   // la fecha del mundo, como La Crónica; si no, la real
  const d=new Date(s.fecha+'T12:00:00');return s.fecha&&!isNaN(d)?d.toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'}).replace('.',''):'sin fecha';
};
function paradaHTML(q){
  const p=q.p;
  if(p.oculto)return `<li><div class="mp-li mp-par"><span class="mp-ti o">${svg('region')}</span><span class="mp-g"><span class="noi18n">${esc(Notas.LUGAR_X)}</span><small>Sin punto en el mapa</small></span></div></li>`;
  const l=lg(p.lugar);if(!l)return '';
  const x=[p.esc.join(' · '),q.ok?'':'Sin colocar en este mapa'].filter(Boolean).join('. ');
  return `<li><button type="button" class="mp-li mp-par" data-mp="cparada" data-id="${esc(l.id)}"><span class="mp-ti${vm(l)?' m':''}${l.pub?'':' o'}">${svg(vm(l)?'mapa':l.ic)}</span><span class="mp-g"><span class="noi18n">${esc(l.n)}</span>${x?`<small class="noi18n">${esc(x)}</small>`:''}</span></button></li>`;
}
function crono(){
  const C=q('.mp-cron');C.hidden=!V.cron||(movil()&&!!V.sel);C.classList.toggle('baja',crBaja());if(!V.cron){C.textContent='';return;}
  if(C.hidden)return;
  const v=viaje(),r=recorrido(),k=v.ses.findIndex(s=>s.id===V.cs),s=v.ses[k],A0=C.querySelector('.mp-crl'),y=A0?A0.scrollTop:0,nuevo=C._cs!==V.cs,f=document.activeElement,fk=C.contains(f)&&f.dataset.mp?`[data-mp="${f.dataset.mp}"]${f.dataset.id?`[data-id="${CSS.escape(f.dataset.id)}"]`:''}`:'';
  const por=new Map(r.st.map(x=>[x.p,x])),h=v.hoy&&lg(v.hoy.lugar);
  const ctl=v.ses.length?`<div class="mp-fila"><button type="button" class="mp-b" data-mp="cant" aria-label="Sesión anterior"${k>0?'':' aria-disabled="true"'}>${svg('ant')}Anterior</button><button type="button" class="mp-b" data-mp="csig" aria-label="Sesión siguiente"${k<v.ses.length-1?'':' aria-disabled="true"'}>Siguiente${svg('sig')}</button><button type="button" class="mp-b pr" data-mp="cplay" aria-pressed="${!!play}">${svg(play?'pausa':'play')}${play?'Parar':'Reproducir el viaje'}</button></div>
    <div class="mp-fila"><button type="button" class="mp-b" data-mp="ctodo" aria-pressed="${!V.cs}">${svg('cabe')}Todo el viaje</button>${s&&s.n?`<a class="mp-b" href="#cronica/${esc(s.id)}">${svg('libro')}Abrir en La Crónica</a>`:''}</div>`:'';
  const lista=v.ses.length?`<ol class="mp-cr">${v.ses.map(x=>{const on=x.id===V.cs;
    return `<li class="mp-cs${on?' on':''}"><button type="button" class="mp-li mp-ses" data-mp="cses" data-id="${esc(x.id)}"${on?' aria-current="true"':''}><span class="mp-num" aria-hidden="true">${x.n||'·'}</span><span class="mp-g"><span class="noi18n">${x.n?`<span class="sr-only">Sesión ${x.n}: </span>`:''}${esc(x.nombre||'Sesión sin nombre')}</span><small>${esc(fSes(x))}</small></span></button>${on?`<ol class="mp-cp">${x.paradas.map(p=>paradaHTML(por.get(p)||{p,ok:false})).join('')}</ol>`:''}</li>`;}).join('')}</ol>
    ${h?`<h3>Hoy</h3><button type="button" class="mp-li mp-par" data-mp="cparada" data-id="${esc(h.id)}"><span class="mp-ti${vm(h)?' m':''}${h.pub?'':' o'}">${svg(vm(h)?'mapa':h.ic)}</span><span class="mp-g"><span class="noi18n">${esc(h.n)}</span><small>El grupo está aquí${r.hoy&&!r.hoy.ok?'. Sin colocar en este mapa':''}</small></span></button>`:''}`
    :`<p>${dm()?'Aún no hay viaje que enseñar. Pon lugar a las escenas de las sesiones jugadas y márcalas como hechas: el recorrido sale solo.':'Todavía no hay viaje que ver. Cuando el máster publique las escenas de una sesión, verás por dónde ha ido el grupo.'}</p>`;
  C.innerHTML=`<div class="mp-hoja"><button type="button" class="mp-x" data-mp="cron" aria-label="Cerrar la cronología">✕</button><h2>Cronología</h2><p class="mp-sub">${v.ses.length?'Por dónde ha ido el grupo, sesión a sesión':'El viaje del grupo'}</p>${ctl}<div class="mp-crl">${lista}</div></div>`;
  C._cs=V.cs;const H=C.querySelector('.mp-crl'),on=C.querySelector('.mp-cs.on');   // arriba, el título y los mandos quietos; la lista es la que se desplaza
  if(nuevo&&on)on.scrollIntoView({block:'nearest'});else H.scrollTop=y;
  if(fk){const n=C.querySelector(fk);if(n)n.focus({preventScroll:true});}
}
/* el recorrido: un SVG en el mundo del mapa (se mueve con la cámara cambiando solo su transform, sin medir nada) bajo las chinchetas. El trazo no escala (vector-effect), así que
   su grosor es el mismo de cerca y de lejos; los dos rótulos (Salida y Hoy) se dibujan a escala inversa para no crecer */
let RT=null;
const curva=(a,b)=>`M${a[0]} ${a[1]}Q${(a[0]+b[0])/2-(b[1]-a[1])*.13} ${(a[1]+b[1])/2+(b[0]-a[0])*.13} ${b[0]} ${b[1]}`;
function ruta(){
  const sv=q('.mp-ruta');if(!sv)return;
  const pinta_=(h,ms)=>{sv.innerHTML=`<g>${h}${ms.map(([,x])=>`<g class="mp-rm">${x}</g>`).join('')}</g>`;const g=sv.firstChild;RT={g,ms:[...g.querySelectorAll('.mp-rm')].map((e,i)=>({e,x:XY(ms[i][0])[0],y:XY(ms[i][0])[1]}))};rutaPos();};
  if(V.plan&&lam&&dm()){const d=PL.dibujo();pinta_(d.html,d.ms);return;}
  if(!V.cron||!lam||V.en!==MO.principal){sv.textContent='';RT=null;return;}
  const v=viaje(),r=recorrido(),ult=v.ses.length?v.ses[v.ses.length-1].id:'',k=V.cs?v.ses.findIndex(s=>s.id===V.cs):-1,ix=new Map(v.ses.map((s,i)=>[s.id,i])),fu=[],ya=[],se=[];
  for(const e of r.ed){const g=curva(XY(e.a),XY(e.b)),di=ix.get(e.b.s||ult);if(k<0||di<=k)ya.push(g);else fu.push(g);if(di===k)se.push(g);}   // lo posterior a la sesión elegida, atenuado; el último tramo, hasta «Hoy», es de la última sesión
  const ms=[];
  const rot=(k,t,w,der)=>`<circle class="mr o" r="29"/><circle class="mr ${k}" r="29"/><rect class="mp-pl ${k}" x="${der?6:-w-6}" y="-50" width="${w}" height="21" rx="10.5"/><text class="mt2" x="${der?w/2+6:-w/2-6}" y="-35.5" text-anchor="middle">${t}</text>`;   // un aro alrededor de la chincheta y un rótulo: se ven aunque la chincheta caiga encima
  if(r.salida&&r.salida!==r.hoy)ms.push([r.salida,rot('s','Salida',58)]);
  if(r.hoy&&r.hoy.ok)ms.push([r.hoy,rot('h','Hoy',38,r.salida&&r.salida!==r.hoy&&r.salida.pin===r.hoy.pin)]);   // si salió y está de vuelta en el mismo punto, los dos rótulos no se pisan
  pinta_(`<path class="f" d="${fu.join('')}"/><path class="o" d="${ya.join('')}"/><path class="h" d="${ya.join('')}"/><path class="s" d="${se.join('')}"/><path class="t" d="${ya.join('')}"/>`,ms);
}
function rutaPos(){
  if(!RT)return;RT.g.setAttribute('transform',`translate(${cam.x} ${cam.y}) scale(${cam.s})`);const z=1/cam.s;
  for(const m of RT.ms)m.e.setAttribute('transform',`translate(${m.x} ${m.y}) scale(${z})`);
}
/* la cámara que enseña el tramo de la sesión elegida (o todo el viaje): lo colocado, con hueco() para no quedar bajo las páginas */
function encuadreViaje(){
  const r=recorrido(),ps=[];
  if(V.cs){const se=viaje().ses,ul=se[se.length-1].id;for(const e of r.ed)if((e.b.s||ul)===V.cs)ps.push(e.a,e.b);for(const x of r.st)if(x.s===V.cs&&x.ok)ps.push(x);}else for(const x of r.st)if(x.ok)ps.push(x);
  return ps.length?encuadrePts(ps):null;
}
/* la cámara que enseña estos puntos (en %) */
function encuadrePts(ps){
  const P=ps.map(XY),xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),h=hueco();
  return centra((x0+x1)/2,(y0+y1)/2,clamp(Math.min(h.w/(x1-x0+260),h.h/(y1-y0+220)),V.en===MO.principal?cubre():cabe(),cubre()*3));
}
const encuadra=()=>{const c=lam&&V.cron&&V.en===MO.principal&&encuadreViaje();if(c)vuela(c,700);};
/* reproducir: de sesión en sesión, sin animar si el movimiento está apagado (vuela ya lo hace); se detiene al tocar el mapa, al cerrar y al salir */
let play=0;
const vivo=s=>{const n=q('.mp-vivo');if(n)n.textContent=s?(s.n?`Sesión ${s.n}: `:'')+s.nombre:'Todo el viaje';};
function para(){if(!play)return;clearInterval(play);play=0;if(V.cron&&curView()==='mapa')crono();}
function elegida(id){para();V.cs=id;V.cv=true;V.sel='';refresca();encuadra();vivo(viaje().ses.find(s=>s.id===id));}
function pasa(d){const v=viaje(),k=v.ses.findIndex(s=>s.id===V.cs),n=k<0?(d>0?0:v.ses.length-1):k+d;if(n>=0&&n<v.ses.length)elegida(v.ses[n].id);}
function reproduce(){
  if(play)return para();const v=viaje();if(!v.ses.length)return;const k=v.ses.findIndex(s=>s.id===V.cs),sig=v.ses[k<0||k>=v.ses.length-1?0:k+1];
  V.cs=sig.id;V.cv=true;V.sel='';
  play=setInterval(()=>{const w=viaje(),i=w.ses.findIndex(s=>s.id===V.cs);if(curView()!=='mapa'||!V.cron||i+1>=w.ses.length)return para();V.cs=w.ses[i+1].id;refresca();encuadra();vivo(w.ses[i+1]);},quieto()?1200:2600);
  refresca();encuadra();vivo(sig);
}
function abreCron(sid=''){
  if(!MO.principal)return;
  para();Object.assign(V,{cron:true,ind:false,edit:false,plan:false,pend:'',sel:'',cs:sid,cv:!!sid});
  if(!lam||V.en!==MO.principal)entra(MO.principal);else{refresca();encuadra();}
}
/* sin refrescar: quien llama lo hace (o va a cambiar de mapa) */
const cierraCron=()=>{para();Object.assign(V,{cron:false,cs:'',cv:false});};
/* los mandos flotantes (no hay barra: la común va abajo en la app y la placa arriba en la web): «Lugares» y «Colocar» ya están junto a las migas y el zoom, abajo a la derecha; aquí solo su estado */
function mandos(){
  const l=lg(V.en),I=q('.mp-cab [data-mp=indice]'),K=q('.mp-cab [data-mp=cron]'),ce=q('.mp-ce'),e=ce.firstChild,hay=!!l&&dm();
  I.setAttribute('aria-pressed',String(V.ind));K.hidden=!MO.principal;K.setAttribute('aria-pressed',String(V.cron));q('.mp-zoom').hidden=!l;
  if(!hay)ce.textContent='';
  else{
    if(!e)ce.innerHTML=bt('edit','lapiz','Colocar',' aria-pressed="false"','Colocar lugares en el mapa')+bt('plan','viaje','Planear viaje',' aria-pressed="false"','Planear un viaje')+bt('anver','nota','Anotaciones',' aria-pressed="true" hidden','Anotaciones');   // «Anotaciones»: solo del máster y solo si este mapa tiene alguna
    ce.firstChild.setAttribute('aria-pressed',String(V.edit));ce.children[1].setAttribute('aria-pressed',String(V.plan));const B=ce.lastChild;B.hidden=!anGet(V.en).length;B.setAttribute('aria-pressed',String(V.anv));
  }
}
function migas(){
  const c=cadena(V.en),N=q('.mp-migas');N.hidden=!c.length;if(!c.length)return;const arriba=c.slice(0,-1).reverse().find(vm);
  N.innerHTML=(arriba?bt('arriba','sube','','','Subir a '+arriba.n):'')+`<ol>${c.map((l,i)=>`<li><button type="button" class="noi18n" data-mp="miga" data-id="${esc(l.id)}"${i===c.length-1?' aria-current="location"':''}>${esc(l.n)}</button></li>`).join('')}</ol>${dm()&&!lg(V.en).mpub?'<span class="mp-smap">Solo máster</span>':''}`;
  const o=N.querySelector('ol');if(o)o.scrollLeft=o.scrollWidth;   // si no caben (móvil), se ve el último, que es donde estás
}
/* modo «Colocar»: qué hacer al pulsar, los lugares que faltan por poner y las chinchetas cuyo lugar ya no existe */
function nota(){
  const N=q('.mp-nota'),l=lg(V.en);N.hidden=!V.edit||!l;if(N.hidden){N.textContent='';return;}
  const an=V.mo==='a',s=an?[]:l.h.filter(h=>!pinEn(h,l.id)).map(lg),op=(k,t)=>`<button type="button" class="mp-bt" data-mp="mo" data-v="${k}" aria-pressed="${V.mo===k}">${t}</button>`;
  N.innerHTML=`<div class="mp-fila" role="group" aria-label="Qué poner en el mapa">${op('l','Lugar')}${op('a','Anotación')}</div><p>${an?'Pulsa en el mapa para escribir una anotación: solo la ves tú. Arrastra una para moverla.':V.pend?'Pulsa en el mapa donde va <b class="noi18n">'+esc(lg(V.pend).n)+'</b>.':'Pulsa en el mapa para crear un lugar. Arrastra una chincheta para moverla.'}</p>${s.length?`<p>Sin colocar:</p><div class="mp-fila">${s.map(x=>`<button type="button" class="mp-bt noi18n" data-mp="colocar" data-id="${esc(x.id)}" aria-pressed="${V.pend===x.id}">${esc(x.n)}</button>`).join('')}</div>`:''}
    ${l.sueltas.length&&!an?`<p>Chinchetas de lugares que ya no existen:</p>${l.sueltas.map(x=>`<div class="mp-fila"><span class="noi18n">${esc(x.l)}</span><button type="button" class="mp-bt" data-mp="revive" data-n="${x.n}">Crear el lugar</button><button type="button" class="mp-bt" data-mp="suelta" data-n="${x.n}">Quitar</button></div>`).join('')}`:''}`;
}
/* sin ningún mapa que enseñar */
function vacio(){
  const N=q('.mp-vacio'),hay=!!MO.principal;N.hidden=hay;if(hay){N.textContent='';return;}
  if(N.querySelector('form')&&dm())return;   // se está escribiendo el nombre
  N.innerHTML=dm()?`<div class="mp-hoja"><h2>Aún no hay ningún mapa</h2><p>Empieza por el mapa grande de la campaña: una región, un reino o una ciudad. Después pondrás en él los lugares, y cada uno podrá llevar su propio mapa.</p><form class="mp-primero"><label class="mp-c">Nombre del lugar<input name="n" required maxlength="120" autocomplete="off" list="mp-lugares"></label><button class="mp-b pr">${svg('mapa')}Elegir la imagen</button></form><p class="mp-sub">Nace solo para ti: tú decides cuándo lo ven los jugadores.</p></div>`
    :'<div class="mp-hoja"><h2>Todavía no hay mapas</h2><p>Cuando el máster enseñe uno, lo verás aquí.</p></div>';
}
function paneles(){
  const v=raiz();v.classList.toggle('mp-edit',V.edit);v.classList.toggle('mp-conind',V.ind||V.cron||V.plan);v.classList.toggle('mp-conplan',V.plan);v.classList.toggle('mp-crbaja',crBaja());
  ficha();v.classList.toggle('mp-confic',!q('.mp-ficha').hidden);indice();crono();PL.pagina(q('.mp-plan'));ruta();rejilla();cuadPanel();mandos();migas();nota();vacio();{const N=q('.mp-nuevo');N.hidden=true;N.textContent='';}
  q('#mp-lugares').innerHTML=[...MO.por.values()].filter(l=>l.id!==V.en&&!pinEn(l.id,V.en)).map(l=>`<option value="${esc(l.n)}">`).join('');
  /* la dirección sigue a lo que se ve (al recargar o volver de una ficha se abre igual), sin llenar «Atrás» de pasos */
  const x=V.sel||V.en,h=V.cron?'#mapa/cronologia'+(V.cs?':'+encodeURIComponent(V.cs):''):'#mapa'+(x?'/'+encodeURIComponent(x):'');if(curView()==='mapa'&&location.hash!==h)try{history.replaceState(history.state,'',h);}catch{}
}
/* rehace todo con lo que hay ahora en la campaña */
function refresca(){
  modelo();if(V.sel&&!lg(V.sel))V.sel='';if(V.pend&&!lg(V.pend))V.pend='';if(!dm()){V.edit=V.plan=false;V.an=null;}
  if(V.cron&&!MO.principal)cierraCron();else if(V.cs&&!viaje().ses.some(s=>s.id===V.cs))V.cs='';
  if(V.en&&!vm(lg(V.en))){const s=V.sel;V.en='';if(lam){lam.remove();lam=null;}if(MO.principal){entra(MO.principal,{sel:s});return;}}   // el mapa abierto ya no se ve
  const F=q('.mp-ficha .mp-hoja'),y=F?F.scrollTop:0;paneles();if(lam&&V.en===MO.principal)pon(cam);else pinta();const G=q('.mp-ficha .mp-hoja');if(G)G.scrollTop=y;
}

/* ---------- acciones ---------- */
/* pone (o mueve) la chincheta de un lugar en el mapa abierto; si no estaba dentro de nada, pasa a estar dentro de este */
function coloca(id,x,y,luego){
  const m=cpGet(V.en),l=cpGet(id);if(!m||!l||m===l)return false;
  const ps=m.campos.pines=m.campos.pines||[],r=n=>Math.round(clamp(n,0,100)*100)/100,p=pinEn(id,V.en);
  if(p)Object.assign(ps[p.n],{x:r(x),y:r(y),id,l:l.nombre});
  else{if(ps.length>=80){toast('Este mapa ya tiene 80 chinchetas, el máximo');return false;}ps.push({x:r(x),y:r(y),l:l.nombre,id});}
  if(!l.campos.padre&&!dentro(V.en,id)){l.campos.padre=m.nombre;l.editado=Date.now();}
  guarda(m,luego);return true;
}
const porNombre=n=>CP.find(i=>i.tipo==='lugar'&&limpio(i.nombre).trim()===limpio(n).trim());
function crea(nombre,clase){
  const [x,y]=V.punto,ya=porNombre(nombre);
  if(ya&&(ya.id===V.en||pinEn(ya.id,V.en))){toast('Ese lugar ya está en este mapa');return;}
  const l=ya||cpNew('lugar',nombre);if(!ya&&clase)l.campos.clase=clase;
  modelo();if(coloca(l.id,x,y)){V.sel=l.id;if(ya)toast('Ese lugar ya existía: se ha colocado aquí');}
  refresca();
}
const quitaPin=n=>{const m=cpGet(V.en);if(!m)return;m.campos.pines.splice(n,1);guarda(m);refresca();};
const eligeImagen=id=>{const f=q('.mp-file');f.dataset.id=id;f.value='';f.click();};
/* el máster pone a alguien en este lugar: grupo «g:<nota>», jugador apartado «p:<nota del grupo>:<miembro>» o PNJ «n:<nota>». Un jugador que llega adonde está su grupo vuelve con él */
function traeA(v,l){
  const [k,a,b]=String(v).split(':'),it=cpGet(a),lu=cpGet(l.id);if(!dm()||!it||!lu||!lu.nombre)return false;
  let quien='';
  if(k==='g'&&it.tipo==='grupo'){grpPon(it,lu.nombre);quien=cpName(it);}
  else if(k==='n'&&it.tipo==='npc'&&!it.campos.acompana){it.campos.lugar=lu.nombre;quien=cpName(it);}
  else if(k==='p'&&it.tipo==='grupo'){
    const p=MO.per.find(x=>x.m===b&&x.g===it.campos.grupo);if(!p)return false;
    const ap=(it.campos.aparte||[]).filter(e=>e.m!==b);if(MO.donde.get(it.id)!==l.id)ap.push({m:b,l:lu.nombre});
    it.campos.aparte=ap;quien=p.n;
  }else return false;
  it.editado=Date.now();guarda(it);refresca();toast(quien+' está ahora en '+lu.nombre);return true;
}
/* y lo quita de aquí: el grupo y el PNJ se quedan sin lugar; el jugador apartado vuelve con su grupo */
function quitaDe(k,id){
  const [a,b]=String(id).split(':'),it=cpGet(a);if(!dm()||!it)return;
  if(k==='p'&&it.tipo==='grupo')it.campos.aparte=(it.campos.aparte||[]).filter(e=>e.m!==b);
  else if((k==='g'&&it.tipo==='grupo')||(k==='n'&&it.tipo==='npc'&&!it.campos.acompana))it.campos.lugar='';
  else return;
  it.editado=Date.now();guarda(it);refresca();
}
/* planear un viaje: lo que necesita de aquí */
const PL=planCrea({V,guarda,XY,pant,pinEn,lam:()=>lam,refresca:()=>refresca(),ruta:()=>ruta(),pines:()=>lg(V.en)?lg(V.en).pines:[],nombre:id=>lg(id)?lg(id).n:'',encuadra:ps=>{if(lam)vuela(encuadrePts(ps),600);}});
const A={
  ...PL.A,plan:()=>{if(!dm()||!lam)return;const on=!V.plan;cierraCron();Object.assign(V,{plan:on,ind:false,edit:false,pend:'',sel:''});if(on)PL.abre();refresca();if(on)PL.A.plencu();},
  elige:b=>{V.edit=false;if(movil())V.ind=false;elige(b.dataset.id);},entra:b=>{V.edit=false;entra(b.dataset.id);},
  miga:b=>{const l=lg(b.dataset.id);if(vm(l)&&l.id!==V.en)entra(l.id);else elige(b.dataset.id);},
  arriba:()=>{const c=cadena(V.en).slice(0,-1).reverse().find(vm);if(c)entra(c.id);},
  cierra:()=>{V.sel='';refresca();},indice:()=>{if(!V.ind){cierraCron();V.plan=false;}V.ind=!V.ind;refresca();if(V.ind&&!movil())q('.mp-busca').focus();},
  cron:()=>{if(V.cron){cierraCron();refresca();}else abreCron();},cses:b=>elegida(b.dataset.id),ctodo:()=>{para();V.cs='';V.cv=true;V.sel='';refresca();encuadra();vivo(null);},
  cant:b=>{if(b.getAttribute('aria-disabled')!=='true')pasa(-1);},csig:b=>{if(b.getAttribute('aria-disabled')!=='true')pasa(1);},cplay:()=>reproduce(),
  cparada:b=>{para();const id=b.dataset.id;if(!lg(id))return;V.edit=false;V.sel=id;V.cv=true;refresca();const p=enMapa(id,V.en)||pinEn(id,V.en);if(p){const h=hueco(),[x,y]=pant(p);if(x<h.x+90||x>h.x+h.w-170||y<h.y+80||y>h.y+h.h-60)vuela(centra(...XY(p),cam.s),450);}},
  mas:()=>acerca(1.4),menos:()=>acerca(1/1.4),entero:()=>{if(lam)vuela(entero(),450);},
  edit:()=>{V.edit=!V.edit;V.plan=false;V.pend='';V.sel='';V.mo='l';refresca();},mo:b=>{V.mo=b.dataset.v==='a'?'a':'l';V.pend='';nota();},colocar:b=>{V.pend=V.pend===b.dataset.id?'':b.dataset.id;nota();},
  sube:b=>eligeImagen(b.dataset.id),cancela:()=>{q('.mp-nuevo').hidden=true;},
  trae:b=>{const s=q('[data-mpq]'),l=lg(b.dataset.id);if(!s||!l)return;if(!s.value){toast('Elige a quién traer');s.focus();return;}traeA(s.value,l);},quita:b=>quitaDe(b.dataset.k,b.dataset.id),
  usacb:async b=>{if(dm()&&cpGet(b.dataset.id))await mpUsarLugar(b.dataset.id);},
  gaj:b=>{const m=cpGet(V.en),k=b.dataset.k,g=m&&(cuadV(m)||cuadBase());if(g)cuadCambia({[k]:Math.round((g[k]+.5*b.dataset.d)*10)/10});},
  pini:b=>pinCambia({i:b.dataset.v}),pinauto:b=>pinCambia({[b.dataset.v]:''}),pint:b=>{const p=pinEn(V.sel,V.en);if(p)pinCambia({t:Math.round(((p.a&&p.a.t||1)+.2*b.dataset.d)*10)/10});},pinreset:()=>{const m=cpGet(V.en),p=pinEn(V.sel,V.en),r=m&&p&&m.campos.pines[p.n];if(!r||!dm())return;delete r.a;p.a=null;guarda(m);pinta();pinPanel({});},
  ponaqui:b=>{const id=b.dataset.id;if(!V.punto||!lg(id))return;if(coloca(id,...V.punto))V.sel=id;refresca();},
  quitapin:()=>{const p=pinEn(V.sel,V.en);if(p)quitaPin(p.n);},suelta:b=>quitaPin(+b.dataset.n),
  revive:b=>{const m=cpGet(V.en),p=m&&m.campos.pines[+b.dataset.n];if(!p)return;const l=cpNew('lugar',p.l);l.campos.padre=m.nombre;p.id=l.id;guarda(m);refresca();},
  quitamapa:async()=>{
    const id=V.sel,it=cpGet(id);if(!it||!it.mapa)return;const n=(it.campos.pines||[]).length,na=dm()?anGet(id).length:0,nr=PL.cuantas(id),qu=[n&&'sus chinchetas',nr&&(nr===1?'su ruta planeada':'sus '+nr+' rutas planeadas'),na&&(na===1?'su anotación':'sus '+na+' anotaciones')].filter(Boolean);
    if(!await Dlg.si('¿Quitar el mapa de '+cpName(it)+'?'+(qu.length?' Se quitan también '+qu.join(' y ')+(n?'; los lugares se conservan':'')+'.':''),{aceptar:'Quitar',peligro:true}))return;
    const o=cpGet(id);if(!o)return;if(V.an&&V.an.lu===id)V.an=null;delete o.mapa;delete o.campos.cuadricula;delete o.campos.plano;delete o.campos.generado;delete o.campos.escala;PL.olvida(id);V.plan=false;o.campos.pines=[];o.campos.vermapa=o.campos.principal=false;anQuita(id);guarda(o);refresca();},
  /* anotaciones (solo máster): color y tamaño de la que se escribe, borrarla, cerrar el editor, ocultarlas todas y «Anotación aquí» del cuadro del clic derecho */
  ancol:b=>anAj({c:b.dataset.v}),ans:b=>{const a=V.an&&anIt(V.an.id,V.an.lu);if(a)anAj({s:anSz(a,+b.dataset.d)});},
  anok:()=>anCierra(false,true),
  anborra:()=>{const x=V.an;if(!x)return;V.an=null;anBorra(x.lu,x.id);anGuarda();mandos();pinta();E.focus();},
  anver:()=>{V.anv=!V.anv;if(!V.anv)anCierra();mandos();pinta();},
  anaqui:()=>{const p=V.punto;q('.mp-nuevo').hidden=true;if(p)anNueva(...p);}
};
/* un campo de la ficha (solo el máster) */
function cambia(t){
  const it=cpGet(V.sel),k=t.dataset.mpc;if(!it||!dm())return;
  if(k==='principal'){for(const o of CP)if(o.tipo==='lugar'&&!!o.campos.principal!==(o===it)){o.campos.principal=o===it;o.editado=Date.now();}}   // solo uno
  else if(k==='padre'){const p=t.value&&cpGet(t.value);it.campos.padre=p?p.nombre:'';}
  else it.campos[k]=t.type==='checkbox'?t.checked:t.value.trim();
  guarda(it);refresca();
}

/* ---------- la vista ---------- */
const TINTAS=['#a8331f','#c8641e','#d4a017','#2b5240','#4f7f3a','#2e7d8c','#27477a','#5b3a7d','#a8436b','#6b4a2b','#f1e3bd','#ffffff','#8a8a86','#55504a','#1c1712'];   // muestras que ofrece el selector de color
function monta(){
  if(E)return;const R=raiz();
  R.innerHTML=`<h1 class="sr-only">Consultar mapa</h1><div class="mp-esc" role="group" aria-label="Mapa: arrastra para moverte; rueda, pinza o las teclas + y − para acercar" tabindex="0"><div class="mp-lams"></div><svg class="mp-ruta" aria-hidden="true" focusable="false"></svg><div class="mp-pins"></div><div class="mp-an"></div><svg class="mp-rej" aria-hidden="true" focusable="false"></svg></div>
    <div class="mp-cab">${bt('indice','indice','Lugares',' aria-pressed="false"','Lugares')}${bt('cron','crono','Cronología',' aria-pressed="false" hidden','Cronología')}<nav class="mp-migas" aria-label="Dónde estás en el mapa"></nav><span class="mp-ce"></span></div>
    <div class="mp-zoom" role="group" aria-label="Zoom del mapa" hidden>${bt('mas','mas','','','Acercar')}${bt('menos','menos','','','Alejar')}${bt('entero','cabe','','','Ver el mapa entero')}</div><div class="mp-nota" role="status" hidden></div><aside class="mp-pag mp-indice" aria-label="Índice de lugares" hidden></aside><aside class="mp-pag mp-indice mp-cron" aria-label="Cronología del viaje" hidden></aside><aside class="mp-pag mp-indice mp-plan" aria-label="Planear un viaje" hidden></aside><p class="sr-only mp-vivo" role="status"></p><aside class="mp-pag mp-ficha" aria-label="Ficha del lugar" hidden></aside>
    <div class="mp-pag mp-vacio" hidden></div><form class="mp-pag mp-nuevo" hidden></form>
    <input type="file" class="mp-file" accept="image/*" hidden><datalist id="mp-clases">${SUGIERE.map(c=>`<option value="${c}">`).join('')}</datalist><datalist id="mp-lugares"></datalist><datalist id="mp-tintas">${TINTAS.map(c=>`<option value="${c}">`).join('')}</datalist>`;
  E=R.querySelector('.mp-esc');
  R.addEventListener('click',e=>{
    const b=e.target.closest('[data-mp]');if(b){if(A[b.dataset.mp])A[b.dataset.mp](b);return;}
    if(e.target.closest('a.wl.nuevo')){e.preventDefault();return;}   // un [[enlace]] sin nota: aquí no se crea
    const p=e.target.closest('.mp-p');if(p&&e.detail===0)toca(p.dataset.p);   // con el teclado (con el puntero lo hace «suelta»)
    const n=e.target.closest('.mp-ab');if(n&&e.detail===0&&dm())abreAn(n.closest('.mp-a').dataset.a);});
  R.addEventListener('input',e=>{
    const t=e.target;if(t.matches('.mp-busca')){V.busca=t.value;indice();return;}
    if(t.matches('.mp-an-t')){const a=V.an&&anIt(V.an.id,V.an.lu);if(a){a.t=t.value;anPon(V.an.lu,a,true);}return;}   // escribiendo: se guarda con retardo
    if(t.dataset.mpg){if(t.type!=='number')cuadCambia({[t.dataset.mpg]:t.type==='range'?+t.value:t.checked},t.type==='range');return;}   // la cuadrícula: las barras guardan con retardo; el número escrito, al terminar (change)
    const k=t.dataset.mpa;if(!k)return;   // el aspecto de la chincheta: las barras guardan con retardo (se arrastran), lo demás al momento
    pinCambia({[k]:t.type==='range'?+t.value:t.type==='checkbox'?t.checked:t.value,...(k==='lf'?{fo:true}:k==='lb'?{bo:true}:{})},t.type==='range'||t.type==='color');});   // dar color al fondo o al borde del letrero lo enciende
  /* el editor de una anotación: Intro guarda (con pantalla táctil no hay Mayús+Intro: ahí salta de línea y se guarda con «Listo» o tocando fuera), Mayús+Intro salta de línea, Esc cancela el cambio (y nada más: el resto de Esc no se entera) */
  R.addEventListener('keydown',e=>{
    const t=e.target;if(!V.an||!(t instanceof Element)||!t.closest('.mp-a.ed')||e.isComposing)return;
    if(e.key==='Escape'){e.preventDefault();anCierra(true,true);}
    else if(e.key==='Enter'&&!e.shiftKey&&t.matches('.mp-an-t')&&!matchMedia('(pointer:coarse)').matches){e.preventDefault();anCierra(false,true);}});
  R.addEventListener('toggle',e=>{const d=e.target;if(d.matches&&d.matches('.mp-pldet'))PL.despliega(d);else if(d.matches&&d.matches('.mp-det')){if(d.classList.contains('mp-cuadr'))V.cuab=d.open;else V.pinab=d.open;}},true);   // los desplegables recuerdan si estaba abierto aunque se rehaga la ficha
  R.addEventListener('change',e=>{
    const t=e.target;if(t.dataset.mpc)return cambia(t);if(t.dataset.plk)return PL.cambia(t);
    if(t.dataset.mpg&&t.type==='number'){if(t.value.trim()===''||!Number.isFinite(+t.value))cuadPanel();else cuadCambia({[t.dataset.mpg]:+t.value});return;}
    if(!t.matches('.mp-file')||!t.files[0])return;
    const id=t.dataset.id,it=cpGet(id),nuevo=it&&!it.mapa;if(!it)return;
    cpMapImage(t.files[0],it,()=>{if(it.campos.cuadricula||it.campos.escala){if(it.campos.cuadricula){delete it.campos.cuadricula;delete it.campos.plano;}delete it.campos.escala;guarda(it);}modelo();V.edit=false;entra(id,{otra:true});if(nuevo)toast(Notas.lugarConocido(it)&&it.visibilidad!=='dm'?'Mapa añadido':'Mapa añadido, de momento solo para ti. Pulsa «Colocar» para poner sus lugares');});});
  R.addEventListener('submit',e=>{
    e.preventDefault();const f=e.target,n=String(f.elements.n.value||'').trim();if(!n)return;
    if(f.matches('.mp-primero')){const l=porNombre(n)||cpNew('lugar',n);eligeImagen(l.id);return;}
    crea(n,String(f.elements.c.value||'').trim());});
  /* arrastrar el mapa o, en «Colocar», una chincheta; pinza; y pulsar */
  const D=new Map();let ar=null,pz=0,lp=0,tMenu=0;const loc=e=>{const r=E.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
  const enPct=([x,y])=>[(x-cam.x)/cam.s/Mw()*100,(y-cam.y)/cam.s/Mh()*100];
  E.addEventListener('pointerdown',e=>{
    if(e.button||!lam)return;
    if(e.target.closest('.mp-a.ed'))return;   // el editor de una anotación: escribir y elegir color, no arrastra el mapa
    para();const [x,y]=loc(e),p=e.target.closest('.mp-p'),n=!p&&dm()?e.target.closest('.mp-a'):null,sin=!!V.an&&!p&&!n;D.set(e.pointerId,[x,y]);
    if(V.an)anCierra();   // pulsar fuera del editor lo guarda y lo cierra; si ha sido sobre el mapa vacío, solo eso (no crea otra)
    const pl=V.plan?PL.punto(x,y,e.pointerType==='mouse'?16:24):-1;
    ar={pl,p:p?p.dataset.p:'',a:n?n.dataset.a:'',sin,x,y,x0:x,y0:y,m:false};pz=0;cancelAnimationFrame(ani);try{E.setPointerCapture(e.pointerId);}catch{}
    clearTimeout(lp);if(dm()&&!V.plan&&e.pointerType!=='mouse')lp=setTimeout(()=>{if(ar&&!ar.m&&D.size===1&&menuEn([ar.x,ar.y],ar.p,ar.a)){ar.largo=true;tMenu=Date.now();}},500);});   // pulsación larga (táctil): lo mismo que el clic derecho; moverse o poner otro dedo la anula
  E.addEventListener('pointermove',e=>{
    if(!D.has(e.pointerId)||!ar)return;const [x,y]=loc(e);D.set(e.pointerId,[x,y]);
    if(D.size===2){const [a,b]=[...D.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pz)acerca(d/pz,(a[0]+b[0])/2,(a[1]+b[1])/2);pz=d;ar.m=true;return;}
    if(!ar.m&&Math.hypot(x-ar.x0,y-ar.y0)<5)return;ar.m=true;
    if(V.plan&&ar.pl>=0){E.classList.add('mueve');PL.arrastra(ar.pl,enPct([x,y]).map(n=>clamp(n,0,100)));}
    else if(V.edit&&ar.p){const p=pinEn(ar.p,V.en);if(p){[p.x,p.y]=enPct([x,y]).map(n=>clamp(n,0,100));ar.puesto=[p.x,p.y];pinta();}}   // solo el modelo: se guarda al soltar
    else if(V.edit&&ar.a){const a=anIt(ar.a);if(a){[a.x,a.y]=enPct([x,y]).map(n=>clamp(n,0,100));ar.mov=true;pinta();}}   // una anotación: se mueve en vivo y se guarda al soltar
    else{E.classList.add('mueve');pon({s:cam.s,x:cam.x+x-ar.x,y:cam.y+y-ar.y});}
    ar.x=x;ar.y=y;});
  const suelta=e=>{
    if(!D.delete(e.pointerId))return;clearTimeout(lp);E.classList.remove('mueve');
    if(V.plan&&ar&&ar.pl>=0&&ar.m)PL.suelta(ar.pl);
    if(D.size){const [z]=D.values();ar={p:'',x:z[0],y:z[1],x0:z[0],y0:z[1],m:true};pz=0;return;}
    const a=ar;ar=null;if(!a||a.largo)return;if(a.puesto){coloca(a.p,...a.puesto);refresca();return;}if(a.mov){anGuarda();return;}if(a.m||e.type==='pointercancel')return;
    if(V.plan){const p=enPct(loc(e));if(a.p||(a.pl<0&&p.every(n=>n>=0&&n<=100)))PL.toca(a.p,p);return;}   // planeando: cada pulsación es un punto de la ruta
    if(a.p){if(V.edit)V.pinab=true;return toca(a.p);}   // en «Colocar», pulsar una chincheta abre su ficha con el aspecto a mano
    if(a.a)return abreAn(a.a);   // pulsar una anotación (también fuera de «Colocar») la abre para escribir
    if(!V.edit){if(V.sel){V.sel='';refresca();}return;}
    const pt=loc(e),[x,y]=enPct(pt);if(x<0||y<0||x>100||y>100)return;
    if(V.mo==='a'){if(!a.sin)anNueva(x,y);return;}   // «Anotación»: una nota en ese punto, que se escribe ahí mismo
    if(V.pend){const id=V.pend;V.pend='';coloca(id,x,y);refresca();return;}
    V.punto=[x,y];nuevo(...pt);};
  /* menú del mapa (solo máster, sin entrar en «Colocar»): clic derecho o pulsación larga. En un punto vacío de la imagen, el cuadro de lugar nuevo ahí mismo; en una chincheta, su ficha con «Chincheta en este mapa» abierto.
     Fuera de la imagen no hace nada (sigue el menú normal del navegador o de la app); el jugador no tiene nada especial */
  const menuEn=(pt,pin,an)=>{
    if(!lam||!dm()||V.plan)return false;
    if(an&&!pin){abreAn(an);return true;}   // sobre una anotación, la abre
    if(pin){V.pinab=true;V.pend='';elige(pin);const d=q('.mp-det');if(d)d.scrollIntoView({block:'nearest'});return true;}
    const [x,y]=enPct(pt);if(x<0||y<0||x>100||y>100)return false;
    V.punto=[x,y];nuevo(...pt);return true;};
  E.addEventListener('contextmenu',e=>{
    if(!lam||!dm()||e.target.closest('.mp-ae'))return;const p=e.target.closest('.mp-p'),n=e.target.closest('.mp-a');   // dentro del editor, el menú normal (pegar…)
    if(Date.now()-tMenu<1000||menuEn(loc(e),p&&p.dataset.p,n&&n.dataset.a))e.preventDefault();});   // si la pulsación larga acaba de atenderlo, el navegador no abre además el suyo
  E.addEventListener('pointerup',suelta);E.addEventListener('pointercancel',suelta);
  E.addEventListener('wheel',e=>{if(e.target.closest('.mp-ae'))return;e.preventDefault();acerca(Math.exp(-e.deltaY*(e.deltaMode?.03:.0015)),...loc(e));},{passive:false});
  let w0=0,h0=0;new ResizeObserver(()=>{const w=W(),h=H();if(!w||!h||(w===w0&&h===h0))return;const a=[w0,h0];w0=w;h0=h;anMide();if(a[0]&&a[1])recentra(...a);else if(lam&&MO){cancelAnimationFrame(ani);pon(entero());}}).observe(E);
}
/* el mapa cambia de tamaño (la ventana o la barra común, que al ocultarse o mostrarse le quita o le da sitio abajo): el punto que se miraba, desde su tamaño de antes (aw, ah), sigue en el centro */
function recentra(aw,ah){
  if(!lam||!MO)return;cancelAnimationFrame(ani);
  const px=(aw/2-cam.x)/cam.s,py=(ah/2-cam.y)/cam.s,s=Math.max(cam.s,V.en===MO.principal?cubre():cabe()*.8);pon({s,x:W()/2-px*s,y:H()/2-py*s});
}
/* una chincheta: la primera pulsación abre su ficha; la segunda entra en su mapa */
function toca(id){if(V.plan)PL.toca(id,[0,0]);else if(V.sel===id&&vm(lg(id))&&!V.edit)entra(id);else elige(id);}
function nuevo(x,y){
  const N=q('.mp-nuevo'),sin=lg(V.en).h.filter(h=>!pinEn(h,V.en)).map(lg);   // sin: los lugares de este mapa que aún no tienen chincheta, para ponerlos aquí con una pulsación
  N.innerHTML=`<div class="mp-hoja"><h3>Lugar en <span class="noi18n">${esc(lg(V.en).n)}</span></h3><label class="mp-c">Nombre<input name="n" required maxlength="120" autocomplete="off" list="mp-lugares"></label><label class="mp-c">Tipo<input name="c" maxlength="120" list="mp-clases"></label><p class="mp-sub">Los jugadores no lo verán hasta que lo marques como conocido.</p><div class="mp-fila"><button class="mp-b pr">Crear</button><button type="button" class="mp-b" data-mp="cancela">Cancelar</button><button type="button" class="mp-b" data-mp="anaqui">${svg('nota')}Anotación aquí</button></div>${sin.length?`<p class="mp-sub">O pon aquí uno que ya existe:</p><div class="mp-fila mp-sin">${sin.map(l=>`<button type="button" class="mp-b noi18n" data-mp="ponaqui" data-id="${esc(l.id)}">${esc(l.n)}</button>`).join('')}</div>`:''}</div>`;
  N.hidden=false;N.style.left=clamp(x+14,8,Math.max(8,W()-312))+'px';N.style.top=clamp(y-60,8,Math.max(8,H()-N.offsetHeight-24))+'px';N.elements.n.focus();
}
document.addEventListener('keydown',e=>{
  if(!E||!MO||curView()!=='mapa'||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return;
  const t=e.target instanceof Element?e.target:document.body;
  if(e.key==='Escape'){
    if(V.an)anCierra(true);else if(!q('.mp-nuevo').hidden)A.cancela();else if(V.pend){V.pend='';nota();}else if(V.edit)A.edit();else if(V.ind)A.indice();else if(V.cron)A.cron();else if(V.sel)A.cierra();else if(V.plan){if(!PL.escapa())A.plan();}
    else if(cadena(V.en).slice(0,-1).some(vm))A.arriba();else return;   // sin nada que cerrar, Esc queda para el menú de la app de escritorio
    e.preventDefault();return;
  }
  if(!lam||t.matches('input,select,textarea,[contenteditable="true"]')||t.closest('.mp-hoja,.mp-ae'))return;
  const f={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key],p=t.closest('.mp-p'),an=dm()?t.closest('.mp-a'):null;
  if(f&&V.edit&&an){const a=anIt(an.dataset.a);if(a){a.x=clamp(a.x+f[0]*.4,0,100);a.y=clamp(a.y+f[1]*.4,0,100);anGuarda(true);pinta();}}   // con el teclado, una anotación enfocada se mueve como una chincheta
  else if(f&&V.edit&&p){const x=pinEn(p.dataset.p,V.en);if(x&&coloca(x.id,x.x+f[0]*.4,x.y+f[1]*.4,true)){modelo();pinta();}}
  else if(f)pon({s:cam.s,x:cam.x-f[0]*70,y:cam.y-f[1]*70});else if(e.key==='+')A.mas();else if(e.key==='-')A.menos();else return;
  e.preventDefault();
});
/* la ruta (showView): #mapa abre el principal (o sigue donde está); #mapa/<id>, ese lugar */
function mapaRuta(slug){
  monta();modelo();const cr=/^cronologia(?::(.*))?$/.exec(slug||'');
  if(cr&&MO.principal){const s=String(cr[1]||'').replace(/^pub_/,'');abreCron(viaje().ses.some(x=>x.id===s)?s:'');return;}   // #mapa/cronologia[:<sesión, con o sin «pub_»>]
  if(V.cron)cierraCron();
  const l=slug?lg(slug)||(!dm()&&lg('pub_'+slug))||null:null;
  if(!l){if(lam&&vm(lg(V.en)))refresca();else if(MO.principal)entra(MO.principal);else refresca();return;}
  const m=vm(l)?l.id:mapaDe(l.id),sel=l.id===m?'':l.id;
  if(!m){V.sel=l.id;refresca();}else if(m===V.en&&lam){V.sel=sel;refresca();}else entra(m,{sel});
}
function mapaSale(){
  if(!E)return;cierraCron();anCierra();if(!V.en&&!V.sel)return;carga++;cancelAnimationFrame(ani);Object.assign(V,{en:'',sel:'',pend:'',edit:false,plan:false,mo:'l'});lam=null;RT=null;q('.mp-lams').textContent='';q('.mp-pins').textContent='';q('.mp-ruta').textContent='';q('.mp-an').textContent='';q('.mp-rej').textContent='';RJ=null;
}
/* han llegado datos de la cuenta: se rehace, salvo que se esté escribiendo o arrastrando */
function mapaAlLlegar(){
  if(!E||curView()!=='mapa')return;const a=document.activeElement;if(a&&raiz().contains(a)&&a.matches('input:not([type=checkbox]),textarea,select'))return;
  if(E.classList.contains('mueve'))return;const l=lg(V.en),antes=l&&l.mapa;modelo();
  if(!lam){if(MO.principal)entra(MO.principal);else refresca();}
  else if(vm(lg(V.en))&&lg(V.en).mapa!==antes)entra(V.en,{sel:V.sel,otra:true});else refresca();
}
const mapaEstado=()=>({V,MO,cam,PL,recentra,viaje,recorrido});   // para los tests y la consola
export {mapaRuta,mapaSale,mapaAlLlegar,mapaEstado,mapaViajeSesiones};
