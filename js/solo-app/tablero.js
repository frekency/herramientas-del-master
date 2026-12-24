/* ---------- El tablero del máster (SOLO la app de escritorio) ----------
   El margen derecho del libro es una pizarra donde dejar a mano lo que se va a necesitar en la sesión: fichas de criaturas, personajes, conjuros, tablas y reglas
   del compendio, listas y notas propias y el panel de la ventana de mesa. Como en Obsidian, todo es una «nota» y las notas se enlazan entre sí (en los dos sentidos).
   · Dónde: en las pantallas de sesión (Combate, Campaña y su Grupo y Encuentros, y la Ventana de mesa); en el resto (compendio, crónica, ficha) solo hay las
     ventanas de consulta de la paleta. Desde 900 px de ancho; con menos no hay tablero.
   · Cómo se reparte el sitio: con alguna nota en el tablero, el libro (o la página) va SIEMPRE pegado a la izquierda y la pizarra queda a su derecha; vacío se pliega: el libro usa todo el sitio y solo queda la bandeja (libroTableroPon, en
     portada-estanteria.js). Modo «Auto»: si a la derecha del libro sobra una columna entera (MIN_COL) la pizarra se ACOPLA ahí; si no, las notas se SUPERPONEN al libro.
     «Acoplado» obliga a hacerle sitio (el libro encoge); «Superpuesto», a flotar siempre. Con el tablero oculto (tecla T) el libro vuelve al centro.
     En la Pantalla del máster (libro al 100 %) sale oculto hasta que se pide, y esa elección es aparte (D.ocultaMesa).
   · Qué se guarda: dentro de las preferencias de la cuenta (PREFS.tablero), así que viaja con ella: las notas a la vista (con su sitio), las listas y notas propias,
     los vínculos, las disposiciones guardadas y los ajustes. Las fichas del compendio y de los personajes no se copian: se pintan al momento (siempre al día).
   · Cómo se llega: Mayús+Intro en la paleta (Ctrl+K), «Fijar» en una ventana flotante, o «＋» en la bandeja del propio tablero.
   Este módulo no se importa desde fuera: lo pide js/nucleo/arranque.js con cargaSoloApp('tablero'); la web no lo lleva (ver js/solo-app/LEEME.md). */
import {$,esc,esApp} from '../nucleo/utilidades-iniciales.js';
import {PREFS,lkActivo} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {PREFKEY} from '../nucleo/impresion.js';
import {fold} from '../compendio/conjuros-datos.js';
import {libroActual,libroMide,libroTableroPon} from '../portada/portada-estanteria.js';
import {Flota,Paleta} from '../nucleo/paleta-comandos.js';
import {hvDef,hvHide,slugOf} from '../compendio/compendio-rutas.js';
import {toast} from '../combate/combate.js';
import {CP,cpGet} from '../campana/campana-datos.js';
import {cpNew,cpSet} from '../campana/sesion-en-juego.js';
import {esJug} from '../nucleo/jugador.js';
import {relEnlaza,relGrafo} from '../notas/relaciones.js';
import {crearNotaDialogo} from '../notas/crear-nota.js';
import {_set_mesaIni,mesaEst,mesaPanelAct,mesaPanelHTML,mesaSendIni} from '../mesa/mesa-estudio.js';

const PAGS=['combate','campana','jugadores','encuentros','mesa'];   // las pantallas de sesión (data-page)
const MIN_COL=300,SE_ENCOGE=.1,GAP=16,BAR=34,MAXN=12,ANCHO_MIN=900;
const ALTO={ficha:440,lista:260,nota:210,mesa:330};
const COL={nota:'var(--accent)',criaturas:'var(--crit)',conjuros:'#8f73d6',objetos:'#c9a14a',armas:'#c9a14a',especies:'var(--ok)',trasfondos:'var(--ok)',reglas:'var(--muted)',tablas:'var(--muted)',libre:'var(--accent)',mesa:'var(--ok)'};
const KN={lista:'Lista',nota:'Nota',mesa:'Mesa'};

/* ---------- datos ---------- */
const vacio=()=>({v:1,notas:[],libres:{},enl:[],disp:{},modo:'auto',oculta:false,ocultaMesa:true,aten:false,lazos:true,z:10});
let D=vacio();
const llave=n=>n.k==='ficha'?n.tab+':'+n.slug:n.k==='libre'?'l:'+n.ref:n.k==='nota'?'nota:'+n.ref:'mesa';
const llaveDe=d=>llave({k:d.k,tab:d.tab,slug:d.slug,ref:d.ref});
const defDe=k=>k==='mesa'?{k:'mesa'}:k.startsWith('l:')?{k:'libre',ref:k.slice(2)}:k.startsWith('nota:')?{k:'nota',ref:k.slice(5)}:{k:'ficha',tab:k.slice(0,k.indexOf(':')),slug:k.slice(k.indexOf(':')+1)};
let cuenta=0;
const nid=()=>'n'+Date.now().toString(36)+(++cuenta).toString(36)+Math.random().toString(36).slice(2,6);
const barraBaja=()=>{const R=document.documentElement;return R.classList.contains('libro-placa')&&R.classList.contains('barra-baja')?(parseFloat(getComputedStyle(R).getPropertyValue('--bb-alto'))||0):0;};   // lo que ocupa la barra baja (js/solo-app/barra-baja.js)
const bajo=()=>(bandeja?bandeja.offsetHeight:0)+22+barraBaja();   // lo que ocupa abajo la bandeja (las notas no la tapan)
const num=(v,d)=>Number.isFinite(+v)?+v:d;
function valida(n){return n&&typeof n==='object'&&['ficha','libre','mesa','nota'].includes(n.k)&&(n.k!=='ficha'||(typeof n.tab==='string'&&typeof n.slug==='string'))&&(n.k!=='libre'&&n.k!=='nota'||typeof n.ref==='string');}
function carga(){
  const t=PREFS&&PREFS.tablero,b=vacio();
  if(!t||typeof t!=='object'){D=b;return;}
  D={...b,...t};
  D.notas=(Array.isArray(t.notas)?t.notas:[]).filter(valida).map(n=>({id:n.id||nid(),k:n.k,tab:n.tab,slug:n.slug,ref:n.ref,x:num(n.x,0),y:num(n.y,0),w:num(n.w,360),h:num(n.h,300),z:num(n.z,10),fold:!!n.fold,modo:n.modo==='res'?'res':'full',edit:!!n.edit}));
  D.libres=t.libres&&typeof t.libres==='object'?t.libres:{};
  D.notas=D.notas.filter(n=>n.k!=='libre'||D.libres[n.ref]);
  D.enl=(Array.isArray(t.enl)?t.enl:[]).filter(p=>Array.isArray(p)&&p.length===2&&typeof p[0]==='string'&&typeof p[1]==='string'&&p[0]!==p[1]);
  D.disp=t.disp&&typeof t.disp==='object'?t.disp:{};
  D.modo=['auto','sup','aco'].includes(t.modo)?t.modo:'auto';D.oculta=!!t.oculta;D.ocultaMesa=t.ocultaMesa!==false;D.aten=!!t.aten;D.lazos=t.lazos!==false;D.z=num(t.z,10);
}
let tg=0;
function guarda(){   // las preferencias van a la cuenta; se escribe al dejar de mover (no en cada fotograma)
  clearTimeout(tg);tg=setTimeout(()=>{try{PREFS.tablero=D;Store.set(PREFKEY,JSON.stringify(PREFS));}catch(e){console.warn('tablero: no se pudo guardar',e);}},500);
}
/* a la vista u oculto: una sola elección para todas las pantallas, menos la Pantalla del máster, que lleva la suya y nace oculta (su libro va al 100 % y ya trae la vista previa) */
const enPantalla=()=>document.documentElement.classList.contains('mm-pantalla');
const oculto=()=>enPantalla()?D.ocultaMesa:D.oculta;
const ocultoPon=v=>{if(enPantalla())D.ocultaMesa=v;else D.oculta=v;};
/* vínculos: pares de llaves, iguales en los dos sentidos */
const hayVinc=(a,b)=>D.enl.some(p=>(p[0]===a&&p[1]===b)||(p[0]===b&&p[1]===a));
const vinculos=k=>D.enl.map(p=>p[0]===k?p[1]:p[1]===k?p[0]:null).filter(Boolean);
function enlaza(a,b){if(a===b||hayVinc(a,b))return;D.enl.push([a,b]);guarda();}
function desenlaza(a,b){D.enl=D.enl.filter(p=>!((p[0]===a&&p[1]===b)||(p[0]===b&&p[1]===a)));guarda();}
function meta(k){   // título, etiqueta, color de una llave (null si ya no existe)
  if(k==='mesa')return {titulo:'Pantalla de mesa',etq:'Mesa',color:COL.mesa};
  if(k.startsWith('l:')){const L=D.libres[k.slice(2)];return L?{titulo:L.t,etq:KN[L.tipo]||'Nota',color:COL.libre}:null;}
  if(k.startsWith('nota:')){const it=cpGet(k.slice(5));return it?{titulo:it.nombre||'Sin título',etq:Notas.SING[it.tipo]||'Nota',color:COL.nota}:null;}
  const d=defDe(k),m=Flota.meta(d.tab,d.slug);return m?{titulo:m.titulo,etq:m.etq,color:m.color||COL[d.tab]||'var(--accent)',modo:m.modo}:null;
}

/* ---------- el DOM ---------- */
let root=null,zona=null,lazosSvg=null,capa=null,bandeja=null,pop=null,G=null;
const els=new Map();   // id de nota → su elemento
const montaRaiz=()=>{
  root=document.createElement('div');root.id='tablero';root.className='tab-root';root.hidden=true;root.setAttribute('data-solo-app','');
  root.innerHTML='<div class="tab-zona" aria-hidden="true"></div><svg class="tab-lazos" aria-hidden="true"></svg><div class="tab-notas"></div><div class="tab-bandeja" role="toolbar" aria-label="Tablero del máster"></div>';
  document.body.append(root);zona=root.querySelector('.tab-zona');lazosSvg=root.querySelector('.tab-lazos');capa=root.querySelector('.tab-notas');bandeja=root.querySelector('.tab-bandeja');
};

/* ---------- geometría ---------- */
function arriba(){   // dónde empieza la pizarra: bajo la placa (en los libros) o bajo la cabecera
  const R=document.documentElement,p=parseFloat(getComputedStyle(R).getPropertyValue('--placa-top'));
  if(R.classList.contains('libro-placa')&&Number.isFinite(p))return Math.round(R.classList.contains('barra-baja')?p:p+50+8);   // con la barra baja no hay placa arriba
  const b=document.querySelector('header.bar'),r=b&&getComputedStyle(b).display!=='none'?b.getBoundingClientRect():null;
  return Math.round((r&&r.height?r.bottom:0)+8);
}
function sitioLibre(){   // lo que queda a la derecha del libro (con su reserva de cintas)
  const cs=getComputedStyle(document.documentElement),x=parseFloat(cs.getPropertyValue('--libro-x')),w=parseFloat(cs.getPropertyValue('--libro-ancho')),rd=parseFloat(cs.getPropertyValue('--libro-reserva'))||0;
  const zx=Math.round((x||0)+(w||0)+rd);return {zx,w:w||0,libre:innerWidth-zx-GAP};
}
let ultAco=null;
function mide(){
  if(!root)return;
  const R=document.documentElement,pag=R.dataset.page;
  const vale=esApp()&&(PAGS.includes(pag)||(pag==='mesa-master'&&R.classList.contains('mm-pantalla')))&&innerWidth>=ANCHO_MIN&&!bloqueada();   // la ventana de mesa es la página «Pantalla del máster» del libro Mesa del máster (clase mm-pantalla en <html>)
  root.hidden=!vale;
  if(!vale){G=null;cierraPop();libroTableroPon({izq:false,reserva:0,pag});for(const c of ['tab-on','tab-aco'])if(R.classList.contains(c))R.classList.remove(c);   // solo si están: remove() cuenta como cambio aunque no quite nada, y el observador de abajo volvería a medir en cada fotograma
    R.style.removeProperty('--tab-ancho');return;}
  const hay=!oculto()&&D.notas.length>0,L=libroActual();   // sin notas no hay pizarra: el libro va como si estuviera oculta, y se aparta al fijar la primera
  let aco=false,zx=0,zw=0;
  if(!hay)libroTableroPon({izq:false,reserva:0,pag});
  else if(L){
    if(!libroTableroPon({izq:true,reserva:0,pag}))libroMide();
    let g=sitioLibre();
    // «Acoplado» siempre le hace sitio (el libro encoge lo que haga falta); «Auto» solo si basta con encogerlo un poco (SE_ENCOGE del ancho) o si es un libro a todo lo ancho
    if(g.libre<MIN_COL&&(D.modo==='aco'||(D.modo==='auto'&&(L.hasAttribute('data-libro-pleno')||MIN_COL-g.libre<=g.w*SE_ENCOGE)))){if(!libroTableroPon({izq:true,reserva:MIN_COL+GAP,pag}))libroMide();g=sitioLibre();}
    aco=D.modo!=='sup'&&g.libre>=MIN_COL-1;zx=g.zx;zw=g.libre;
  }else{   // una página sin libro (la ventana de mesa): la pizarra a la derecha, estrecha, y la página con su margen
    libroTableroPon({izq:false,reserva:0,pag});
    zw=Math.round(Math.min(380,Math.max(MIN_COL,innerWidth*.28)));zx=innerWidth-zw-GAP;aco=D.modo!=='sup'&&innerWidth>=1100;
  }
  aco=aco&&hay;
  R.classList.toggle('tab-on',hay);R.classList.toggle('tab-aco',aco);
  R.style.setProperty('--tab-ancho',aco&&!L?(zw+GAP*2)+'px':'0px');
  {const b=bandeja.querySelector('[data-b="ocultar"]'),t=oculto()?'Mostrar (T)':'Ocultar (T)';if(b&&b.textContent!==t){b.textContent=t;b.setAttribute('aria-pressed',String(oculto()));}}   // al cambiar de pantalla puede cambiar la elección
  root.classList.toggle('tab-off',oculto());root.classList.toggle('tab-aten',D.aten);root.classList.toggle('tab-acop',aco);
  const top=arriba();G={W:innerWidth,H:innerHeight,top,aco,zx,zw,L:!!L};
  Object.assign(bandeja.style,aco?{left:zx+'px',right:'auto',width:Math.max(180,zw-120)+'px',maxWidth:'none',justifyContent:'flex-start'}:{left:'',right:'',width:'',maxWidth:'',justifyContent:''});
  Object.assign(zona.style,{left:zx+'px',top:top+'px',width:Math.max(0,zw)+'px',height:Math.max(0,innerHeight-top-bajo()-4)+'px',display:aco?'':'none'});
  if(aco&&ultAco!==zx&&D.notas.some(n=>n.x<zx-4))ordena();   // la pizarra se acaba de acoplar: nada queda sobre el libro
  ultAco=aco?zx:null;
  D.notas.forEach(n=>els.has(n.id)&&clampea(n));
  pintaLazos();
}
let rafM=0;const luego=()=>{if(rafM)return;rafM=requestAnimationFrame(()=>{rafM=0;try{mide();}catch(err){console.warn('tablero',err);}});};   // mide en el siguiente fotograma (varias peticiones, una medida)
const bloqueada=()=>{try{return lkActivo();}catch{return false;}};

/* ---------- notas ---------- */
function etiqueta(n){
  if(n.k==='nota'){const it=cpGet(n.ref);return {k:it?(Notas.SING[it.tipo]||'Nota'):'Nota',t:it?(it.nombre||'Sin título'):'Nota',c:COL.nota};}
  if(n.k==='libre'){const L=D.libres[n.ref];return {k:KN[L&&L.tipo]||'Nota',t:L?L.t:'Nota',c:COL.libre};}
  const m=meta(llave(n));return m?{k:m.etq,t:m.titulo,c:m.color}:{k:'Ficha',t:n.slug,c:'var(--muted)'};
}
function cuerpoLibre(n,c){
  const L=D.libres[n.ref];if(!L){c.innerHTML='<div class="empty">Esta nota ya no existe.</div>';return;}
  if(L.tipo==='lista'){
    c.innerHTML='<div class="tn-lis">'+(L.items||[]).map((x,i)=>`<label class="${x.ok?'ok':''}"><input type="checkbox" data-i="${i}" ${x.ok?'checked':''}><span>${esc(x.t)}</span><button type="button" class="tn-del" data-quita="${i}" title="Quitar" aria-label="Quitar «${esc(x.t)}»">✕</button></label>`).join('')
      +'<input type="text" data-nuevo placeholder="Añadir… (Intro)" aria-label="Añadir un elemento a la lista" autocomplete="off"></div>';
  }else c.innerHTML=`<div class="tn-txt"><textarea aria-label="${esc(L.t)}" placeholder="Escribe aquí…">${esc(L.tx||'')}</textarea></div>`;
}
function cuerpoNota(n,c){   // una nota de la campaña: se lee con sus [[enlaces]] vivos; «Editar» la abre para escribir (se guarda en la campaña, no en el tablero)
  const it=cpGet(n.ref);if(!it){c.innerHTML='<div class="empty">Esta nota ya no existe (¿es de otra campaña?).</div>';return;}
  if(n.edit)c.innerHTML=`<div class="tn-txt"><textarea aria-label="${esc(it.nombre||'Nota')}" placeholder="Escribe aquí… Enlaza con [[Nombre]]">${esc(it.texto||'')}</textarea></div>`;
  else c.innerHTML=`<div class="tn-txt tn-md cpmd">${it.texto?Notas.md(it.texto,CP,{auto:true,self:it.id}):'<p class="tn-nada">Sin texto todavía: pulsa «Editar».</p>'}</div>`;
  if(!n.edit)relEnlaza(c);
}
function cuerpoMesa(n,c){
  c.innerHTML='<div class="tn-mesa">'+mesaPanelHTML()+'<div class="mpbtns"><button type="button" class="btn sm" data-mp="__ini">Mostrar la iniciativa</button></div></div>';
}
function cuerpo(n,el){
  const c=el.querySelector('.tn-cuerpo');
  if(n.k==='ficha'){if(!Flota.rellena(c,n.tab,n.slug,n.modo||'full',true))c.innerHTML='<div class="empty">Esta ficha ya no está (¿se quitó el módulo o el personaje?).</div>';}
  else if(n.k==='libre')cuerpoLibre(n,c);
  else if(n.k==='nota')cuerpoNota(n,c);
  else cuerpoMesa(n,c);
  const ed=el.querySelector('[data-a="edit"]');if(ed){ed.hidden=n.k!=='nota';ed.textContent=n.edit?'Leer':'Editar';ed.setAttribute('aria-pressed',String(!!n.edit));}
  const b=el.querySelector('[data-a="modo"]');
  if(b){b.hidden=n.k!=='ficha'||n.tab==='personajes';const full=n.modo!=='res';b.textContent=full?'Resumen':'Completa';b.setAttribute('aria-pressed',String(full));}
}
/* llave del tablero ↔ llave del grafo de relaciones (js/notas/relaciones.js): los personajes son «personajes:<id>» aquí y «pj:<id>» allí; las listas y la mesa no están en el grafo */
const gkDe=k=>k.startsWith('personajes:')?'pj:'+k.slice(11):(k.startsWith('l:')||k==='mesa')?null:k;
const tkDe=gk=>gk.startsWith('pj:')?'personajes:'+gk.slice(3):gk;
const VIA={corchete:'con [[ ]]',nombre:'por su nombre',campo:'en un campo',manual:'a mano',relacion:'en sus relaciones'};
function pintaRel(n,el){
  const k=llave(n),v=vinculos(k).filter(x=>meta(x)),abiertas=new Set(D.notas.map(llave)),r=el.querySelector('.tn-rel');
  let der=[];   // las que salen solas de los textos (lo que esta nota menciona y quien la menciona), sin repetir las enlazadas a mano
  try{const gk=gkDe(k);if(gk)der=relGrafo().relacionadas(gk).map(x=>({k:tkDe(x.key),vias:x.vias,sentido:x.sentido,tipos:x.tipos||[]})).filter(x=>!v.includes(x.k)&&meta(x.k));}catch(e){console.warn('tablero: relaciones',e);}
  const pill=(x,m,tit,borra,et)=>`<span class="tn-pill${abiertas.has(x)?' on':''}${borra?'':' der'}" style="--rc:${m.color}"><button type="button" data-rel="${esc(x)}" title="${esc(abiertas.has(x)?'Ya está en el tablero: traerla':tit)}">${esc(m.titulo)}${et?` <small>${esc(et)}</small>`:''}</button>${borra?`<button type="button" class="tn-pill-x" data-desenlaza="${esc(x)}" title="Quitar el vínculo" aria-label="Quitar el vínculo con «${esc(m.titulo)}»">✕</button>`:''}</span>`;
  r.innerHTML=(v.length||der.length?'<span>Relacionadas</span>'+v.map(x=>pill(x,meta(x),'Abrir junto a esta nota',true)).join('')
      +der.slice(0,24).map(x=>pill(x.k,meta(x.k),(x.tipos.length?x.tipos.join(', ')+' · ':'')+(x.sentido==='entra'?'La menciona':x.sentido==='ambos'?'Se mencionan':'Mencionada')+' · '+x.vias.map(q=>VIA[q]||q).join(', ')+' — abrir junto a esta nota',false,x.tipos.join(', '))).join('')+(der.length>24?`<span>+${der.length-24}</span>`:''):'<span>Sin notas relacionadas</span>')
    +'<button type="button" class="tn-enl" data-enlazar title="Enlazar esta nota con otra">＋ Enlazar</button>';
}
function mk(n){
  const e=etiqueta(n),el=document.createElement('div');
  el.className='tn';el.dataset.id=n.id;el.dataset.k=n.k;el.setAttribute('role','group');el.setAttribute('aria-label',`${e.k}: ${e.t}`);el.style.setProperty('--kc',e.c);
  el.innerHTML=`<div class="tn-bar" tabindex="0" title="Arrastra para mover"><span class="tn-k">${esc(e.k)}</span><span class="tn-t">${esc(e.t)}</span>`
    +`<button type="button" class="btn ghost" data-a="edit" aria-pressed="false" hidden></button><button type="button" class="btn ghost" data-a="modo" aria-pressed="false"></button>`
    +`<button type="button" class="btn ghost" data-a="fold" title="Plegar a su barra" aria-label="Plegar">⌄</button>`
    +`<button type="button" class="btn ghost" data-a="x" title="Quitar del tablero (Esc)" aria-label="Quitar del tablero">✕</button></div><div class="tn-cuerpo hvflot-body"></div><div class="tn-rel"></div>`;
  capa.append(el);els.set(n.id,el);cuerpo(n,el);pintaRel(n,el);enlazaEl(n,el);
  new ResizeObserver(()=>{if(!n.fold&&el.offsetHeight>0&&!el.classList.contains('mueve')&&(Math.abs(n.w-el.offsetWidth)>1||Math.abs(n.h-el.offsetHeight)>1)){n.w=el.offsetWidth;n.h=el.offsetHeight;pintaLazos();guarda();}}).observe(el);
  aplica(n);
}
function aplica(n){
  const el=els.get(n.id);if(!el)return;
  Object.assign(el.style,{left:n.x+'px',top:n.y+'px',width:n.w+'px',height:n.fold?'auto':n.h+'px',zIndex:n.z});el.classList.toggle('fold',!!n.fold);
}
function clampea(n){   // la barra siempre queda a la vista
  const W=innerWidth,H=innerHeight;n.w=Math.min(n.w,W-16);
  n.x=Math.round(Math.min(Math.max(n.x,56-n.w),W-60));n.y=Math.round(Math.min(Math.max(n.y,0),H-BAR-6));aplica(n);
}
function sube(n){n.z=++D.z;aplica(n);els.forEach((el,id)=>el.classList.toggle('top',id===n.id));}
function repinta(n){const el=els.get(n.id);if(!el)return;const e=etiqueta(n);el.style.setProperty('--kc',e.c);el.querySelector('.tn-k').textContent=e.k;el.querySelector('.tn-t').textContent=e.t;el.setAttribute('aria-label',`${e.k}: ${e.t}`);cuerpo(n,el);pintaRel(n,el);}
function repintaTodo(){els.forEach(el=>el.remove());els.clear();D.notas.forEach(mk);D.notas.forEach(n=>pintaRel(n,els.get(n.id)));pintaBandeja();}
const refrescaRel=()=>{D.notas.forEach(n=>{const el=els.get(n.id);if(el)pintaRel(n,el);});pintaLazos();};

/* dónde cae una nota nueva: bajo la última de la pizarra (acoplada), o en cascada desde la esquina (superpuesta) */
function sitio(){
  const g=G,l=D.notas.filter(n=>els.has(n.id)),aw=g.aco?Math.min(g.zw-16,400):Math.min(360,g.W-32);
  if(g.aco){let y=g.top+8;for(const n of l)if(n.x>=g.zx-4)y=Math.max(y,n.y+(n.fold?BAR:n.h)+8);return {x:Math.round(g.zx+(g.zw-aw)/2),y:Math.min(y,g.H-bajo()-60),w:aw,llena:y+150>g.H-bajo()};}
  return {x:Math.round(g.W-aw-24-(l.length%5)*26),y:g.top+10+(l.length%5)*26,w:aw};
}
function abre(def,desde){
  if(!G)mide();   // por si la página acaba de cambiar y la medida aún no se hizo
  if(!G)return null;
  const k=llaveDe(def),ya=D.notas.find(n=>llave(n)===k);
  if(oculto()){ocultoPon(false);mide();}
  if(ya){ya.fold=false;aplica(ya);sube(ya);const el=els.get(ya.id);if(el)el.querySelector('.tn-bar').focus();guarda();pintaBandeja();return ya;}
  if(def.k==='ficha'&&!Flota.meta(def.tab,def.slug))return null;
  if(def.k==='libre'&&!D.libres[def.ref])return null;
  if(def.k==='nota'&&!cpGet(def.ref))return null;
  while(D.notas.length>=MAXN)quita(D.notas[0],true);
  const m=def.k==='ficha'?Flota.meta(def.tab,def.slug):null;
  const n={id:nid(),k:def.k,tab:def.tab,slug:def.slug,ref:def.ref,x:0,y:0,w:360,h:ALTO[def.k==='libre'?D.libres[def.ref].tipo:def.k]||300,z:++D.z,fold:false,modo:m&&m.modo==='res'?'res':'full',edit:!!def.edit};
  if(def.k==='ficha'&&def.modo)n.modo=def.modo==='res'?'res':'full';
  D.notas.push(n);mide();   // la primera nota cambia el reparto del libro: el sitio se calcula ya con él
  const s=sitio();n.x=s.x;n.y=s.y;n.w=s.w;const llena=!!s.llena;n.h=Math.min(n.h,G.H-G.top-bajo()-16);
  if(desde&&els.has(desde.id)){const dx=desde.x+desde.w+14;n.x=Math.round(dx+n.w>G.W-10?desde.x-n.w-14:dx);n.y=Math.round(desde.y+26);}   // junto a la nota de la que viene el enlace
  mk(n);clampea(n);sube(n);
  if(G.aco&&llena&&!desde)ordena();   // acoplada y sin sitio debajo de las demás: se reparten solas (en columnas, encogiendo o plegando)
  refrescaRel();pintaBandeja();guarda();
  return n;
}
function quita(n,sinMas){
  const el=els.get(n.id);if(el){el.remove();els.delete(n.id);}
  D.notas.splice(D.notas.indexOf(n),1);if(!D.notas.length)ocultoPon(false);
  if(!sinMas){refrescaRel();pintaBandeja();mide();guarda();}
}
/* fijar una ficha del compendio o un personaje (lo que llama la paleta y las ventanas flotantes) */
function fija(tab,slug,op={}){
  if(!G)mide();
  if(!G)return false;
  const n=abre({k:'ficha',tab,slug:tab==='personajes'?String(slug):slugOf(slug),modo:op.modo},null);
  if(!n)return false;toast('Fijado en el tablero');return true;
}
const disponible=()=>{if(!G)try{mide();}catch{}return esApp()&&!!G&&!bloqueada();};

/* ---------- arrastrar, teclado y acciones de una nota ---------- */
function enlazaEl(n,el){
  const bar=el.querySelector('.tn-bar'),cu=el.querySelector('.tn-cuerpo');
  el.addEventListener('pointerdown',()=>sube(n),true);
  bar.addEventListener('pointerdown',e=>{if(e.button||e.target.closest('button'))return;e.preventDefault();arrastra(n,el,bar,e);});
  bar.addEventListener('dblclick',e=>{if(!e.target.closest('.tn-t')||(n.k!=='libre'&&n.k!=='nota'))return;renombra(n,el);});
  el.addEventListener('click',e=>{
    const b=e.target.closest('[data-a]');
    if(b){if(b.dataset.a==='x')quita(n);else if(b.dataset.a==='fold'){n.fold=!n.fold;aplica(n);pintaLazos();guarda();}
      else if(b.dataset.a==='edit'){n.edit=!n.edit;cuerpo(n,el);const ta=el.querySelector('.tn-cuerpo textarea');if(ta)ta.focus();guarda();}
      else if(b.dataset.a==='modo'){n.modo=n.modo==='res'?'full':'res';if(n.modo==='full'&&el.offsetWidth<440)n.w=Math.min(480,innerWidth-16);cuerpo(n,el);aplica(n);guarda();}return;}
    const r=e.target.closest('[data-rel]');if(r){abre(defDe(r.dataset.rel),n);return;}
    const q=e.target.closest('[data-desenlaza]');if(q){desenlaza(llave(n),q.dataset.desenlaza);refrescaRel();return;}
    if(e.target.closest('[data-enlazar]')){buscador(e.target.closest('[data-enlazar]'),d=>{const m=abre(d,n);if(m){enlaza(llave(n),llave(m));refrescaRel();}});return;}
    const tv=e.target.closest('.hvt');   // término subrayado (Ventaja, Derribado, CA…): un clic saca su nota relacionada, enlazada con esta
    if(tv&&n.k==='ficha'){const d=hvDef(tv.dataset.hvt);if(d&&d.tab&&d.ref){e.preventDefault();e.stopPropagation();hvHide();const m=abre({k:'ficha',tab:d.tab,slug:slugOf(d.ref)},n);if(m){enlaza(llave(n),llave(m));refrescaRel();}return;}}
    const a=e.target.closest('a[href]');   // enlace a otra ficha desde dentro: otra nota, sin salir de la pantalla
    if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&n.k==='nota'){   // en una nota de la campaña: sus [[enlaces]] abren la nota enlazada aquí, y uno sin destino pregunta el tipo y la crea
      if(a.classList.contains('nuevo')){e.preventDefault();e.stopPropagation();crearNotaDialogo(a.dataset.nuevo).then(it=>{if(it){const m=abre({k:'nota',ref:it.id},n);if(m){enlaza(llave(n),llave(m));refrescaRel();}repinta(n);}});return;}
      const mm=/^#campana\/[a-z]+\/([^/?#]+)$/.exec(a.getAttribute('href')||'');
      if(mm){e.preventDefault();e.stopPropagation();const m=abre({k:'nota',ref:decodeURIComponent(mm[1])},n);if(m){enlaza(llave(n),llave(m));refrescaRel();}return;}
      const o=aEnlace(a);if(o){e.preventDefault();e.stopPropagation();abre(o,n);return;}
    }
    if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&n.k==='ficha'){const o=aEnlace(a);if(o){e.preventDefault();e.stopPropagation();abre(o,n);}}
  });
  cu.addEventListener('click',e=>{
    if(n.k==='libre'){
      const L=D.libres[n.ref],cb=e.target.closest('input[type=checkbox][data-i]');
      if(L&&cb){L.items[+cb.dataset.i].ok=cb.checked;cb.closest('label').classList.toggle('ok',cb.checked);guarda();}
      const q=e.target.closest('[data-quita]');if(L&&q){e.preventDefault();L.items.splice(+q.dataset.quita,1);cuerpoLibre(n,cu);guarda();}
    }else if(n.k==='mesa'){
      const b=e.target.closest('[data-mp]');if(!b)return;
      if(b.dataset.mp==='__ini'){const S=window.__AppShell;if(!S||!S.mesa)return;_set_mesaIni(true);mesaEst.que='iniciativa';mesaEst.congelado=false;mesaSendIni(true);toast('Orden de iniciativa en la mesa');repinta(n);}
      else mesaPanelAct(b.dataset.mp,b.dataset.id);
    }
  });
  cu.addEventListener('keydown',e=>{
    const i=e.target.closest('[data-nuevo]');if(i&&e.key==='Enter'&&i.value.trim()&&n.k==='libre'){const L=D.libres[n.ref];(L.items=L.items||[]).push({t:i.value.trim(),ok:false});cuerpoLibre(n,cu);cu.querySelector('[data-nuevo]').focus();guarda();}
  });
  cu.addEventListener('input',e=>{
    if(n.k==='libre'&&e.target.matches('textarea')){D.libres[n.ref].tx=e.target.value;guarda();}
    else if(n.k==='nota'&&e.target.matches('textarea')){const it=cpGet(n.ref);if(it)cpSet(it,'texto',e.target.value);}   // se guarda en la campaña
  });
  el.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();quita(n);return;}
    if(e.target.classList.contains('tn-bar')&&e.key.startsWith('Arrow')){e.preventDefault();const p=e.shiftKey?64:16;n.x+=e.key==='ArrowLeft'?-p:e.key==='ArrowRight'?p:0;n.y+=e.key==='ArrowUp'?-p:e.key==='ArrowDown'?p:0;clampea(n);pintaLazos();guarda();}
    if(!e.ctrlKey&&!e.metaKey&&!e.altKey)e.stopPropagation();   // los atajos del combate (espacio, flechas, c, b, 1-4…) no actúan desde dentro de la nota
  });
}
function aEnlace(a){   // un enlace del cuerpo de una ficha que lleva a otra ficha del compendio
  const m=/^#(criaturas|conjuros|compendio|personajes)\/(?:(\w+)\/)?([^/?#]+)/.exec(a.getAttribute('href')||'');if(!m)return null;
  const tab=m[1]==='compendio'?m[2]:m[1];if(!tab)return null;return meta(tab+':'+m[3])?{k:'ficha',tab,slug:m[3]}:null;
}
function renombra(n,el){
  const L=n.k==='libre'?D.libres[n.ref]:null,it=n.k==='nota'?cpGet(n.ref):null;if(!L&&!it)return;
  const actual=()=>L?L.t:it.nombre||'Sin título',t=el.querySelector('.tn-t'),i=document.createElement('input');i.type='text';i.className='tn-ren';i.value=actual();i.maxLength=it?120:60;i.setAttribute('aria-label','Nombre de la nota');
  t.replaceWith(i);i.focus();i.select();
  let hecho=false;
  const fin=ok=>{if(hecho||!i.isConnected)return;hecho=true;if(ok&&i.value.trim()){if(L)L.t=i.value.trim();else cpSet(it,'nombre',i.value.trim());}const s=document.createElement('span');s.className='tn-t';s.textContent=actual();i.replaceWith(s);repinta(n);refrescaRel();pintaBandeja();guarda();};
  i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();fin(true);}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();fin(false);}});
  i.addEventListener('blur',()=>fin(true));
}
function arrastra(n,el,bar,e){
  const x0=n.x,y0=n.y,px=e.clientX,py=e.clientY;el.classList.add('mueve');
  try{bar.setPointerCapture(e.pointerId);}catch{}
  const mv=ev=>{n.x=x0+ev.clientX-px;n.y=y0+ev.clientY-py;clampea(n);pintaLazos();};
  const fin=()=>{el.classList.remove('mueve');bar.removeEventListener('pointermove',mv);bar.removeEventListener('pointerup',fin);bar.removeEventListener('pointercancel',fin);guarda();};
  bar.addEventListener('pointermove',mv);bar.addEventListener('pointerup',fin);bar.addEventListener('pointercancel',fin);
}

/* ---------- vínculos a la vista: líneas punteadas entre las notas enlazadas que están sobre la pizarra ---------- */
function pintaLazos(){
  if(!lazosSvg)return;
  if(!D.lazos||oculto()||!G){lazosSvg.innerHTML='';return;}
  const P=[],ya=new Set(),l=D.notas.filter(n=>els.has(n.id));
  for(const a of l)for(const b of l){
    if(a===b)continue;const ka=llave(a),kb=llave(b),k=[ka,kb].sort().join('|');if(ya.has(k)||!hayVinc(ka,kb))continue;ya.add(k);
    const ax=a.x+a.w/2,ay=a.y+(a.fold?BAR/2:a.h/2),bx=b.x+b.w/2,by=b.y+(b.fold?BAR/2:b.h/2),mx=(ax+bx)/2,my=(ay+by)/2-Math.min(60,Math.hypot(bx-ax,by-ay)/6);
    P.push(`<path d="M${ax} ${ay} Q${mx} ${my} ${bx} ${by}"/>`);
  }
  lazosSvg.innerHTML=P.join('');
}

/* ---------- ordenar ---------- */
function ordena(){   // acoplada: en columnas dentro de la pizarra, encogiendo o plegando lo que no cabe; superpuesta: persianas (barras apiladas) con solo la última desplegada
  const g=G,l=D.notas.filter(n=>els.has(n.id));if(!g||!l.length)return;
  const maxY=g.H-bajo()-6;
  if(g.aco){
    // columnas de la pizarra: se reparten en orden; si una columna no cabe se pliegan primero las que hace más que no se tocan (z menor) y, si aun así no, se encogen
    const cw=Math.round(Math.min(g.zw-16,400)),cols=Math.max(1,Math.floor((g.zw-16+8)/(cw+8))),x0=g.zx+8,alto=maxY-(g.top+8),col=Array.from({length:cols},()=>[]);
    const hDe=n=>n.fold?BAR:Math.min(n.h,alto),suma=c=>c.reduce((t,n)=>t+hDe(n)+8,0);
    let c=0;
    for(const n of l){if(col[c].length&&suma(col[c])+hDe(n)>alto&&c<cols-1)c++;col[c].push(n);}
    for(const k of col){
      while(suma(k)>alto+8){const v=k.filter(n=>!n.fold).sort((a,b)=>a.z-b.z);if(v.length>1)v[0].fold=true;else break;}   // la más reciente se queda desplegada
      const libre=alto-k.reduce((t,n)=>t+(n.fold?BAR:0)+8,0)-8,vivas=k.filter(n=>!n.fold);
      if(vivas.length&&suma(k)>alto+8){const h=Math.max(150,Math.floor(libre/vivas.length));vivas.forEach(n=>{n.h=Math.min(n.h,h);});}
    }
    col.forEach((k,ci)=>{let y=g.top+8;for(const n of k){n.w=cw;n.x=Math.round(x0+ci*(cw+8));n.y=Math.round(y);if(!n.fold)n.h=hDe(n);y+=(n.fold?BAR:n.h)+8;aplica(n);}});
  }else{
    const ord=[...l].sort((a,b)=>a.z-b.z),w=Math.min(360,g.W-32);let y=g.top+4;
    ord.forEach((n,i)=>{const ultima=i===ord.length-1;n.w=w;n.x=g.W-w-16;n.fold=!ultima;if(ultima)n.h=Math.max(150,Math.min(n.h,maxY-y));n.y=y;y+=(n.fold?BAR:n.h)+6;aplica(n);});
  }
  l.forEach(clampea);pintaLazos();guarda();
}

/* ---------- ventanitas sueltas: buscador de lo que se puede fijar y menú del tablero ---------- */
function cierraPop(){if(pop){pop.remove();pop=null;}}
function colocaPop(p,ancla){
  const r=ancla.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight;
  p.style.left=Math.round(Math.min(Math.max(8,r.left),innerWidth-w-8))+'px';
  p.style.top=Math.round(r.top-h-8>=8?r.top-h-8:Math.min(r.bottom+8,innerHeight-h-8))+'px';
}
function abrePop(p,ancla){cierraPop();p.classList.add('tn-pop');root.append(p);colocaPop(p,ancla);pop=p;}
function buscador(ancla,alElegir){
  const p=document.createElement('div');p.className='tn-buscar';p.setAttribute('role','dialog');p.setAttribute('aria-label','Fijar una nota');
  p.innerHTML='<input type="text" placeholder="Buscar criatura, conjuro, personaje, nota…" aria-label="Buscar qué fijar" autocomplete="off" role="combobox" aria-expanded="false"><ul role="listbox" aria-label="Resultados"></ul>';
  abrePop(p,ancla);
  const inp=p.querySelector('input'),ul=p.querySelector('ul');let rs=[],ix=0;
  const lista=()=>{
    const q=inp.value.trim(),fq=fold(q);rs=[];
    for(const L of Object.values(D.libres))if(!fq||fold(L.t).includes(fq))rs.push({def:{k:'libre',ref:L.id},n:L.t,tag:KN[L.tipo]||'Nota'});
    if(q){let nn=0;for(const i of CP){if(nn>=6)break;if(i.nombre&&fold(i.nombre).includes(fq)){nn++;rs.push({def:{k:'nota',ref:i.id},n:i.nombre,tag:Notas.SING[i.tipo]||'Nota'});}}   // las notas de la campaña
      for(const r of Paleta.fijables(q,12))rs.push({def:{k:'ficha',tab:r.ty,slug:r.ty==='personajes'?String(r.ref):slugOf(r.ref)},n:r.n,tag:r.tag,sub:r.sub});
      rs.push({def:{k:'nueva',tipo:'nota',t:q},n:`Nota nueva «${q}»`,tag:'Crear'},{def:{k:'nueva',tipo:'lista',t:q},n:`Lista nueva «${q}»`,tag:'Crear'});}
    rs=rs.slice(0,16);ix=0;
    ul.innerHTML=rs.length?rs.map((r,i)=>`<li role="option" data-i="${i}" aria-selected="${i===ix}"><span class="tn-rn">${esc(r.n)}</span><span class="tn-rt">${esc(r.tag)}</span>${r.sub?`<span class="tn-rs">${esc(r.sub)}</span>`:''}</li>`).join(''):'<li class="tn-vacio">Escribe para buscar en el compendio, entre tus personajes o tus notas</li>';
    inp.setAttribute('aria-expanded',String(rs.length>0));colocaPop(p,ancla);
  };
  const elige=i=>{
    const r=rs[i];if(!r)return;let d=r.def;cierraPop();
    if(d.k==='nueva')d=d.tipo==='nota'&&!esJug()?{k:'nota',ref:cpNew('nota',d.t).id,edit:true}:{k:'libre',ref:nuevaLibre(d.tipo,d.t)};   // una nota nueva es una nota de la campaña (con [[enlaces]] y relaciones); la lista sigue siendo del tablero
    alElegir(d);
  };
  inp.addEventListener('input',lista);
  inp.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!rs.length)return;ix=(ix+(e.key==='ArrowDown'?1:-1)+rs.length)%rs.length;ul.querySelectorAll('li[role=option]').forEach((li,i)=>li.setAttribute('aria-selected',String(i===ix)));}
    else if(e.key==='Enter'){e.preventDefault();elige(ix);}
    else if(e.key==='Escape'){e.preventDefault();cierraPop();}
  });
  ul.addEventListener('click',e=>{const li=e.target.closest('li[data-i]');if(li)elige(+li.dataset.i);});
  lista();inp.focus();
}
async function notaNueva(){
  const v=await Dlg.texto('Nombre de la nota');if(!v||!v.trim())return;
  const it=cpNew('nota',v.trim().slice(0,120));abre({k:'nota',ref:it.id,edit:true});
}
function nuevaLibre(tipo,t){
  const id=nid();D.libres[id]={id,tipo,t:(t||'').trim()||(tipo==='lista'?'Lista nueva':'Nota nueva'),tx:'',items:[]};guarda();return id;
}
function menu(ancla){
  const p=document.createElement('div');p.className='tn-menu';p.setAttribute('role','dialog');p.setAttribute('aria-label','Opciones del tablero');
  const pintaMenu=()=>{
    const abiertas=new Set(D.notas.map(llave)),libres=Object.values(D.libres),nom=Object.keys(D.disp);
    p.innerHTML=`<h3>Tablero</h3>
<div class="tn-fila"><span>Reparto</span><div class="tn-grp">${[['auto','Auto','Acopla la pizarra si a la derecha del libro cabe una columna; si no, las notas se superponen'],['sup','Superpuesto','Las notas flotan siempre sobre el libro'],['aco','Acoplado','La pizarra tiene siempre su sitio: si no cabe, el libro encoge']].map(([k,t,a])=>`<button type="button" class="btn sm" data-m="${k}" aria-pressed="${D.modo===k}" title="${a}">${t}</button>`).join('')}</div></div>
<label class="tn-chk"><input type="checkbox" data-o="aten" ${D.aten?'checked':''}> Atenuar las notas que no uso</label>
<label class="tn-chk"><input type="checkbox" data-o="lazos" ${D.lazos?'checked':''}> Líneas entre notas enlazadas</label>
<div class="tn-fila"><button type="button" class="btn sm" data-o="ordenar">Ordenar</button>${window.__AppShell&&window.__AppShell.mesa&&!abiertas.has('mesa')?'<button type="button" class="btn sm" data-o="mesa">Pantalla de mesa</button>':''}<button type="button" class="btn sm" data-o="vaciar"${D.notas.length?'':' disabled'}>Quitar todas</button></div>
<h4>Disposiciones</h4><div class="tn-fila"><select aria-label="Disposiciones guardadas"${nom.length?'':' disabled'}>${nom.length?nom.map(k=>`<option>${esc(k)}</option>`).join(''):'<option>Ninguna guardada</option>'}</select><button type="button" class="btn sm" data-o="carga"${nom.length?'':' disabled'}>Cargar</button><button type="button" class="btn sm" data-o="borra"${nom.length?'':' disabled'}>Borrar</button></div>
<div class="tn-fila"><input type="text" maxlength="40" placeholder="Nombre de la disposición…" aria-label="Nombre de la disposición" data-i="disp"><button type="button" class="btn sm" data-o="guarda"${D.notas.length?'':' disabled'}>Guardar la actual</button></div>
<h4>Mis notas</h4>${libres.length?'<ul class="tn-mis">'+libres.map(L=>`<li><span class="tn-rn">${esc(L.t)}</span><span class="tn-rt">${KN[L.tipo]||'Nota'}</span><button type="button" class="btn sm" data-abre="${esc(L.id)}"${abiertas.has('l:'+L.id)?' disabled':''}>Abrir</button><button type="button" class="btn sm" data-borra="${esc(L.id)}" title="Borrar la nota para siempre" aria-label="Borrar «${esc(L.t)}»">Borrar</button></li>`).join('')+'</ul>':'<p class="tn-nada">Aún no tienes notas propias. Crea una con «Nota» o «Lista» en la bandeja.</p>'}
<p class="tn-nada">Mayús+Intro en la paleta (Ctrl+K) fija una ficha aquí. Tecla T: oculta o muestra el tablero.</p>`;
  };
  pintaMenu();abrePop(p,ancla);
  p.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();cierraPop();ancla.focus();}});
  p.addEventListener('change',e=>{const o=e.target.dataset.o;if(o==='aten'){D.aten=e.target.checked;root.classList.toggle('tab-aten',D.aten);guarda();}else if(o==='lazos'){D.lazos=e.target.checked;pintaLazos();guarda();}});
  p.addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.m){D.modo=b.dataset.m;guarda();mide();pintaMenu();colocaPop(p,ancla);return;}
    if(b.dataset.abre){abre({k:'libre',ref:b.dataset.abre});pintaMenu();return;}
    if(b.dataset.borra){const L=D.libres[b.dataset.borra];if(!L||!await Dlg.si(`¿Borrar «${L.t}» para siempre?`,{peligro:true,aceptar:'Borrar'}))return;
      const k='l:'+L.id,n=D.notas.find(x=>llave(x)===k);if(n)quita(n,true);delete D.libres[L.id];D.enl=D.enl.filter(q=>q[0]!==k&&q[1]!==k);refrescaRel();pintaBandeja();mide();guarda();pintaMenu();return;}
    const o=b.dataset.o;
    if(o==='ordenar'){ordena();cierraPop();}
    else if(o==='mesa'){abre({k:'mesa'});cierraPop();}
    else if(o==='vaciar'){if(!await Dlg.si('¿Quitar todas las notas del tablero? Las notas propias se conservan en «Mis notas».',{peligro:true,aceptar:'Quitar todas'}))return;[...D.notas].forEach(n=>quita(n,true));refrescaRel();pintaBandeja();mide();guarda();cierraPop();}
    else if(o==='guarda'){const nom=p.querySelector('[data-i=disp]').value.trim();if(!nom)return;D.disp[nom]=D.notas.map(llave);guarda();toast(`Disposición «${nom}» guardada`);pintaMenu();}
    else if(o==='borra'){const s=p.querySelector('select');if(s&&D.disp[s.value]){delete D.disp[s.value];guarda();pintaMenu();}}
    else if(o==='carga'){const s=p.querySelector('select'),ks=D.disp[s&&s.value];if(!ks)return;
      [...D.notas].forEach(n=>quita(n,true));ks.forEach(k=>{if(meta(k))abre(defDe(k));});cierraPop();mide();ordena();}
  });
  setTimeout(()=>{const f=p.querySelector('button');f&&f.focus();},0);
}

/* ---------- bandeja: una pastilla por nota, para traerla a primer plano ---------- */
function pintaBandeja(){
  if(!bandeja)return;
  const l=D.notas;
  bandeja.innerHTML=(l.length?l.map(n=>{const e=etiqueta(n);return `<button type="button" class="tn-ch" style="--kc:${e.c}" data-id="${n.id}" title="${esc(e.t)}">${esc(e.t)}</button>`;}).join('')+'<span class="tn-sep"></span>':'')
    +'<button type="button" data-b="fijar" title="Fijar una ficha o una nota (Mayús+Intro en la paleta)">＋ Fijar</button><button type="button" data-b="lista">Lista</button><button type="button" data-b="nota">Nota</button>'
    +`<button type="button" data-b="menu" title="Opciones, disposiciones y mis notas" aria-haspopup="dialog">⋯</button><button type="button" data-b="ocultar" aria-pressed="${oculto()}" title="Ocultar o mostrar el tablero (T)">${oculto()?'Mostrar (T)':'Ocultar (T)'}</button>`;
  if(root&&!root.hidden)luego();
}
function alternaOculta(){if(!G)return;ocultoPon(!oculto());if(oculto())cierraPop();mide();pintaBandeja();guarda();}

/* ---------- arranque ---------- */
function monta(){
  carga();montaRaiz();pintaBandeja();
  repintaTodo();
  bandeja.addEventListener('click',e=>{
    const ch=e.target.closest('.tn-ch');
    if(ch){const n=D.notas.find(x=>x.id===ch.dataset.id);if(!n)return;if(oculto()){ocultoPon(false);mide();pintaBandeja();}n.fold=false;aplica(n);sube(n);pintaLazos();const el=els.get(n.id);if(el)el.querySelector('.tn-bar').focus();guarda();return;}
    const b=e.target.closest('[data-b]');if(!b)return;
    if(b.dataset.b==='fijar')buscador(b,d=>{abre(d);});
    else if(b.dataset.b==='nota'&&!esJug())notaNueva();
    else if(b.dataset.b==='lista'||b.dataset.b==='nota')abre({k:'libre',ref:nuevaLibre(b.dataset.b)});
    else if(b.dataset.b==='menu')menu(b);
    else if(b.dataset.b==='ocultar')alternaOculta();
  });
  document.addEventListener('pointerdown',e=>{if(pop&&!e.target.closest('.tn-pop,.tab-bandeja,[data-enlazar]'))cierraPop();},true);
  document.addEventListener('keydown',e=>{
    if(e.key!=='t'&&e.key!=='T')return;if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.isComposing)return;
    if(!G||document.body.classList.contains('modal-open')||e.target.closest('input,textarea,select,[contenteditable]'))return;
    e.preventDefault();alternaOculta();
  },true);   // en captura: también con el foco dentro de una nota (que no deja pasar las teclas a los atajos del combate)
  let tr=0;document.addEventListener('input',e=>{if(!(e.target instanceof Element)||!e.target.closest('.tn'))return;clearTimeout(tr);tr=setTimeout(refrescaRel,900);});   // las relaciones salen del texto: se ponen al día al escribir
  addEventListener('resize',luego);
  new MutationObserver(luego).observe(document.documentElement,{attributes:true,attributeFilter:['data-page','class','data-base']});
  try{new MutationObserver(luego).observe($('#lockscr'),{attributes:true,attributeFilter:['hidden']});}catch{}
  document.addEventListener('hdm-mesa',()=>{D.notas.filter(n=>n.k==='mesa').forEach(n=>{const el=els.get(n.id);if(el&&!(el.contains(document.activeElement)&&document.activeElement.matches('input,textarea,select')))cuerpo(n,el);});});
  // las preferencias que llegan de la cuenta (otro equipo) sin recargar: el tablero se rehace con lo nuevo
  document.addEventListener('hdm-campana',()=>{if(D.notas.some(n=>n.k==='nota')){repintaTodo();mide();}});
  document.addEventListener('hdm-prefs',()=>{if(PREFS.tablero&&PREFS.tablero!==D){carga();repintaTodo();mide();}});
  mide();
}
let iniciado=false;
function inicia(){
  if(iniciado||!esApp())return;iniciado=true;
  window.__Tablero={fija,disponible,mide,   // mide: para que las pruebas no dependan del fotograma (requestAnimationFrame) bajo carga
    
    nueva:(tipo,t)=>{const n=abre({k:'libre',ref:nuevaLibre(tipo,t)});return n?llave(n):null;},nota:t=>{if(esJug())return null;const n=abre({k:'nota',ref:cpNew('nota',t).id,edit:true});return n?llave(n):null;},mesa:()=>{const n=abre({k:'mesa'});return n?llave(n):null;},
    enlaza:(a,b)=>{enlaza(a,b);refrescaRel();},abre:(tab,slug)=>fija(tab,slug),oculta:alternaOculta,estado:()=>({notas:D.notas.length,oculta:oculto(),modo:D.modo,aco:!!(G&&G.aco),visible:!!G,zona:G?{x:G.zx,w:G.zw,top:G.top}:null,notasEn:D.notas.map(n=>({k:llave(n),x:n.x,y:n.y,w:n.w,h:n.h,fold:n.fold}))})};
  monta();
  menuNota();
}
/* una nota propia del tablero pasa a ser una nota de la campaña (con [[enlaces]] y relaciones); conserva su sitio y sus vínculos */
function convierte(n){
  const L=D.libres[n.ref];if(!L||L.tipo!=='nota'||esJug())return;
  const it=cpNew('nota',(L.t||'Nota').slice(0,120));if(L.tx)cpSet(it,'texto',L.tx);
  const viejo=llave(n);n.k='nota';n.ref=it.id;delete n.tab;delete n.slug;n.modo='full';n.edit=false;
  D.enl=D.enl.map(p=>p.map(x=>x===viejo?'nota:'+it.id:x));delete D.libres[L.id];
  repinta(n);refrescaRel();pintaBandeja();guarda();toast('Ahora es una nota de la campaña');
}
/* clic derecho sobre una nota (solo app; el menú lo pone js/nucleo/menu-contextual.js, que expone window.__MenuContextual): las mismas acciones que los botones de su barra, sin repetir su lógica */
function menuNota(){
  const reg=window.__MenuContextual&&window.__MenuContextual.registra;if(!reg)return;
  reg('.tn[data-id]',el=>{
    const n=D.notas.find(x=>x.id===el.dataset.id);if(!n)return [];
    const pulsa=sel=>()=>{const b=el.querySelector(sel);if(b&&!b.disabled)b.click();};
    const modo=el.querySelector('[data-a="modo"]'),e=etiqueta(n);
    return [
      {txt:n.fold?'Desplegar la nota':'Plegar la nota',run:pulsa('[data-a="fold"]')},
      ...(modo&&!modo.hidden?[{txt:modo.textContent==='Resumen'?'Ver el resumen':'Ver la ficha completa',run:pulsa('[data-a="modo"]')}]:[]),
      ...(n.k==='libre'&&D.libres[n.ref]&&D.libres[n.ref].tipo==='nota'&&!esJug()?[{txt:'Pasar a nota de la campaña',run:()=>convierte(n)}]:[]),
      ...(n.k==='libre'||n.k==='nota'?[{txt:'Cambiar el nombre',run:()=>{const t=el.querySelector('.tn-t');if(t)t.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));}}]:[]),
      {txt:'Enlazar con otra nota…',run:pulsa('[data-enlazar]')},
      {txt:'Copiar el título',run:()=>{try{navigator.clipboard.writeText(e.t);}catch{}}},
      'sep',
      {txt:'Quitar del tablero',peligro:true,run:pulsa('[data-a="x"]')},   // cerrar una nota no la borra: las propias se recuperan en «Mis notas»
    ];
  });
}
export {inicia};
