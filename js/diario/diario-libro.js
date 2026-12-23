import './diario-datos.js';
import {$,esc,lgIco} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {fold} from '../compendio/conjuros-datos.js';
import {curView,fichaHref} from '../compendio/compendio-rutas.js';
import {esJug} from '../nucleo/jugador.js';
import {PJ,PJC,pjCargado,pjLoad} from '../personajes/personajes-motor.js';
import {DIA_COLORES,DIA_GLIFOS,DIA_MAXB,DIA_MAXCAP,DIA_MAXX,DIA_TIPOS,diaCP,diaEsDueno,diaIdOk,diaLoad,diaNorm,diaSave,diaSesFuente,diaSesNuevas,diaSesNum,diaSesSincro} from './diario-datos.js';
import {gdEstanteMide,gdMarcaDerHTML,gdMarcasHTML} from './diario-acciones.js';
import {pjGet} from '../personajes/personajes.js';
import {relLoad} from '../campana/sesiones-y-reloj.js';
import {relBox} from '../notas/relaciones.js';
import {nombreCampVisible,scPub} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
const GD={id:'',vista:'diario',modo:'indice',sel:'',q:'',filtros:[],lado:'izq',menu:'',confE:'',confB:'',confM:'',editM:'',borrador:null,errM:'',pg:{},nueva:'',vuelta:''};
const GD_GAP=40,GD_CINTAS=[['diario','Diario','book'],['pendientes','Pendientes','list'],['marcas','Marcas','star']],GD_NOTAS='Mis notas de la sesión';
const GD_ICO={'i-libro':'<path d="M6 3.5h14V20H6a3 3 0 0 1-3-3V6.5a3 3 0 0 1 3-3ZM3 16.8h17M7 3.5v13.3M12 4v7l2-1.5 2 1.5V4"/>','i-lupa':'<circle cx="10.2" cy="10.2" r="6.6"/><path d="m15 15 5.5 5.5"/>',
  'i-arriba':'<path d="M12 20V4m-6 6 6-6 6 6"/>','i-abajo':'<path d="M12 4v16m-6-6 6 6 6-6"/>','i-papelera':'<path d="M3 6h18M6 6l1 14h10l1-14M9 6V3.5h6V6M10 10v6m4-6v6"/>',
  'i-mas':'<path d="M12 4v16M4 12h16"/>','i-cerrar':'<path d="m5 5 14 14m0-14L5 19"/>','i-impreso':'<path d="M5 3h9l5 5v13H5V3Zm9 0v5h5M8 12h8m-8 4h6"/>',
  't-sesion':'<path d="M12 2.5 21 7.7v8.6L12 21.5 3 16.3V7.7L12 2.5ZM12 2.5 7 15.3h10L12 2.5ZM3 7.7l4 7.6-4 1M21 7.7l-4 7.6 4 1M7 15.3l5 6.2 5-6.2M3 7.7h7m4 0h7"/>',
  't-lista':'<path d="m3 6 1.6 1.6L8 4M11 6h10m-18 6 1.6 1.6L8 10m3 2h10m-18 6 1.6 1.6L8 16m3 2h10"/>'};
const GD_NOMBL={texto:'Texto',dm:'Resumen del máster',lista:'Lista de tareas',compras:'Compras'},GD_ICOBL={texto:'g-pluma',dm:'i-impreso',lista:'t-lista',compras:'g-bolsa'};
function gdSprite(){
  const v=$('#view-diario');if(!v||v.querySelector('.gd-sprite'))return;
  const g=c=>'<g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+c+'</g>';
  v.insertAdjacentHTML('afterbegin','<svg class="gd-sprite" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden"><defs>'
    +Object.entries(DIA_GLIFOS).map(([k,[,p]])=>'<symbol id="gd-g-'+k+'" viewBox="0 0 24 24">'+g(p)+'</symbol>').join('')
    +Object.entries(GD_ICO).map(([k,p])=>'<symbol id="gd-'+k+'" viewBox="0 0 24 24">'+g(p)+'</symbol>').join('')+'</defs></svg>');
}
const gdSvg=(id,cls)=>'<svg class="'+(cls||'gd-ico')+'" aria-hidden="true" focusable="false"><use href="#gd-'+id+'"/></svg>';
const gdAncho=()=>matchMedia('(min-width:900px)').matches;
const gdAviso=t=>toast(t);
const gdFecha=iso=>{const d=new Date(iso+'T12:00:00');return isNaN(d)?null:d;};
const gdFechaLarga=iso=>{const d=gdFecha(iso);return d?d.toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'}):'sin fecha';};
const gdMes=iso=>{const d=gdFecha(iso);if(!d)return 'Sin fecha';const t=d.toLocaleDateString('es-ES',{month:'long',year:'numeric'});return t.charAt(0).toUpperCase()+t.slice(1);};
const gdPo=n=>(Math.round((+n||0)*100)/100).toLocaleString('es-ES',{maximumFractionDigits:2})+' po';
const gdParrafos=t=>String(t||'').split(/\n+/).filter(x=>x.trim()).map(x=>'<p>'+esc(x)+'</p>').join('');
function gdFmTexto(fm){
  if(!fm)return '';
  const era=Harptos.era()?' '+Harptos.era():'';   // la del calendario de la campaña (DR en Harptos; el gregoriano no lleva)
  if(typeof fm.m==='string'){const f=Harptos.FIESTAS.find(x=>x.k===fm.m);return (f?f.n:'Fiesta')+', '+fm.a+era;}
  return fm.d+' de '+((Harptos.MESES[fm.m-1]||[])[1]||'?')+', '+fm.a+era;
}
function gdTramos(a){const t=[];Harptos.MESES.forEach((m,i)=>{t.push({v:'m'+(i+1),n:m[1]});for(const f of Harptos.FIESTAS)if(f.tras===i+1&&(!f.bisiesto||Harptos.bis(a)))t.push({v:'f:'+f.k,n:f.n+' (fiesta)'});});return t;}
function gdFmHoy(){try{const r=relLoad();if(r){const f=Harptos.fecha(Math.floor(r.min/1440));if(f)return f.fiesta?{d:1,m:f.fiesta,a:f.anio}:{d:f.dia,m:f.mes,a:f.anio};}}catch{}return null;}   // la fecha del reloj de la campaña
/* consultas */
function gdD(){const L=diaLoad();return L[GD.id]||(L[GD.id]=diaNorm({}));}
const gdE=id=>gdD().cap.find(e=>e.id===id)||(GD.borr&&GD.borr.fid===GD.id&&GD.borr.e.id===id?GD.borr.e:undefined);
/* D5: «+ Nueva entrada» abre un borrador en memoria (GD.borr): no está en el diario (ni en el índice, los contadores, Pendientes, la estantería
   ni la sincronización) hasta que se cambia algo con contenido: el título, una fecha, una marca, texto o un elemento de lista o compra. La
   estructura de la plantilla (bloques vacíos) no cuenta. Entonces entra con su id, sin repintar. Si se sale sin tocar nada, se descarta. */
const gdBlConAlgo=b=>b.tipo==='texto'?!!String(b.x||'').trim():(b.tipo==='lista'||b.tipo==='compras')?!!((b.it||[]).length||String(b.t||'').trim()):false;
const gdFirma=e=>JSON.stringify([e.t,e.f,e.fm,e.tg,e.b.filter(gdBlConAlgo).map(b=>[b.id,b.tipo,b.t||'',b.x||'',(b.it||[]).map(i=>[i.id,i.x,i.ok,i.q,i.p])])]);
function gdBorrPersiste(){
  const b=GD.borr;if(!b||b.fid!==GD.id||gdFirma(b.e)===b.ini)return false;
  const d=gdD();if(!d.cap.some(x=>x.id===b.e.id)){if(d.cap.length>=DIA_MAXCAP)return false;d.cap.push(b.e);}
  GD.borr=null;return true;
}
const gdM=id=>gdD().mar.find(m=>m.id===id);
const gdUsos=id=>gdD().cap.filter(e=>e.tg.includes(id)).length;
const gdCol=k=>(DIA_COLORES[k]||DIA_COLORES.vino)[1];
const gdEsSesion=e=>e.tp==='sesion'||e.b.some(b=>b.tipo==='dm');
function gdTexto(e){
  const p=[e.t,gdFmTexto(e.fm),(DIA_TIPOS[e.tp]||{}).n||'',...e.tg.map(id=>(gdM(id)||{}).n||'')];
  for(const b of e.b){if(b.tipo==='texto')p.push(b.et||'',b.x);else if(b.tipo==='dm')p.push(b.nombre,b.x,...b.esc.map(s=>s.t+' '+s.r));else p.push(b.t||'',...b.it.map(i=>i.x));}
  return p.join(' \n ');
}
function gdOrdenadas(){return gdD().cap.map((e,i)=>({e,i})).sort((a,b)=>(b.e.f||'').localeCompare(a.e.f||'')||b.i-a.i).map(x=>x.e);}   // la más reciente arriba
function gdFiltradas(){const q=fold(GD.q);return gdOrdenadas().filter(e=>GD.filtros.every(id=>e.tg.includes(id))&&(!q||fold(gdTexto(e)).includes(q)));}
function gdTareas(e){let h=0,t=0;for(const b of e.b)if(b.tipo==='lista')for(const i of b.it){t++;if(i.ok)h++;}return {h,t};}
const gdTot=b=>b.it.reduce((r,i)=>{const v=(+i.q||0)*(+i.p||0);if(i.ok)r.g+=v;else r.p+=v;return r;},{p:0,g:0});
/* lo pendiente de TODAS las entradas (cinta Pendientes, D2): tareas sin marcar y compras sin comprar, agrupadas por entrada (la más reciente
   arriba); total pendiente y gastado en po (de todas las compras) */
function gdPend(){
  const tareas=[],compras=[];let total=0,gastado=0;
  for(const e of gdOrdenadas()){const ts=[],cs=[];
    for(const b of e.b){
      if(b.tipo==='lista')for(const i of b.it)if(!i.ok&&i.x.trim())ts.push({b,i});
      if(b.tipo==='compras')for(const i of b.it){const v=(+i.q||0)*(+i.p||0);if(i.ok)gastado+=v;else if(i.x.trim()){cs.push({b,i});total+=v;}}}
    if(ts.length)tareas.push({e,l:ts});if(cs.length)compras.push({e,l:cs});}
  const nT=tareas.reduce((s,g)=>s+g.l.length,0),nC=compras.reduce((s,g)=>s+g.l.length,0);
  return {tareas,compras,nT,nC,n:nT+nC,total,gastado};
}
const gdSello=m=>'<span class="gd-sello" style="--gd-c:'+gdCol(m.c)+'">'+gdSvg('g-'+m.g)+esc(m.n)+'</span>';
const gdSellos=e=>{const l=e.tg.map(gdM).filter(Boolean);return l.length?'<span class="gd-sellos">'+l.map(gdSello).join('')+'</span>':'';};
const gdNombreLibro=f=>'Diario de '+((f&&f.nombre)||'sin nombre');
/* quién lo abre: el máster, cualquiera; el jugador, solo el de su personaje de campaña (el mismo criterio que es_dueno_diario de
   supabase/diario-personaje.sql: el diario solo le llega a su dueño; o el grupo dice que el personaje es de su cuenta) */
function gdEsDueno(f){
  const d=diaLoad()[f.id];if(d&&(d.cap.length||d.sem))return true;
  try{return diaEsDueno(f);}catch{return false;}   // D4: la misma cadena que el SQL
}
function gdPuede(f){return !!f&&(!esJug()||(f.origen==='campana'&&gdEsDueno(f)));}
/* guardado: 300 ms tras cada cambio, al salir de la vista y al cerrar la página */
let gdT=0;
function gdGuardaYa(){clearTimeout(gdT);gdT=0;const L=diaLoad(),d=L[GD.id];if(!d)return;d.ed=Date.now();L[GD.id]=diaNorm(d);diaSave();}
const gdGuarda=()=>{if(GD.borr&&!gdBorrPersiste())return;clearTimeout(gdT);gdT=setTimeout(gdGuardaYa,300);};   // un borrador sin nada no se guarda
addEventListener('pagehide',()=>{if(gdT)gdGuardaYa();});
function gdSale(){if(gdT)gdGuardaYa();GD.menu='';GD.borr=null;}
/* entrar en #diario/<id> (desde showView) */
function gdRuta(id){
  gdSprite();
  if(!pjCargado)try{pjLoad();}catch{}
  const v=$('#view-diario');if(!v)return;
  const s=id?pjGet(id):null,f=s&&s.f;
  if(GD.id!==id){Object.assign(GD,{id,vista:'diario',modo:'indice',sel:'',q:'',filtros:[],lado:'izq',menu:'',confE:'',confB:'',confM:'',editM:'',borrador:null,errM:'',pg:{},nueva:''});
    try{const o=JSON.parse(sessionStorage.getItem('gd-vista')||'null');if(o&&o.id===id){GD.vista=GD_CINTAS.some(c=>c[0]===o.vista)?o.vista:'diario';GD.sel=diaIdOk(o.sel);GD.modo=o.modo==='entrada'&&GD.sel?'entrada':'indice';}}catch{}}
  const ok=gdPuede(f),bq=v.querySelector('[data-gdbloqueo]');
  v.querySelector('.gd-libro').hidden=!ok;bq.hidden=ok;
  v.querySelector('[data-gdtit]').textContent=f?gdNombreLibro(f):'Diario';
  if(!ok){bq.innerHTML='<h2 class="gd-titulo">'+(f?'Este diario no es tuyo':'No se encuentra el personaje')+'</h2><p>'+(f?'Un diario solo lo ven su jugador y el máster. El de tu personaje se abre desde su inventario o desde Campaña › Jugar › Diario.':'Puede que se haya borrado o que aún no haya llegado de la campaña.')+'</p><p><a class="btn" href="#personajes">Ir a Personajes</a></p>';return;}
  const nu=diaSesSincro(id);if(nu.length)GD.nueva=nu[0].e.id;   // D3: al abrir, las entradas de sesión que falten (solo el dueño, con auto)
  gdPinta();requestAnimationFrame(()=>{if(curView()==='diario'&&GD.id===id)gdTrasPintar();});   // tras libroMide: ya con la medida de la cubierta
  if(nu.length)gdAvisoNuevas(nu);
}
const gdAvisoNuevas=nu=>gdAviso((nu.length===1?'Nueva entrada: ':'Nuevas entradas: ')+nu.map(x=>x.n?'Sesión '+x.n:(x.e.t||'Sesión')).join(', ')+'.');
/* D3: llega algo de la campaña (scApply). El jugador pone al día sus diarios (crea lo que falte con auto); con el libro abierto y sin escribir
   en él, se repinta: la hoja del máster pinta lo publicado ahora, o el aviso de «retirado», o la banda de «ha publicado» */
function diaSesAlLlegar(){
  const r=[];if(esJug()){if(!pjCargado)try{pjLoad();}catch{}for(const f of [...PJ,...PJC])if(f&&f.id&&diaEsDueno(f)){const h=diaSesSincro(f.id);if(h.length)r.push([f.id,h]);}}
  if(curView()!=='diario'||!GD.id||$('#view-diario .gd-libro').hidden)return;
  const mio=r.find(x=>x[0]===GD.id);if(mio&&GD.modo==='indice')GD.nueva=mio[1][0].e.id;
  if(!gdT&&!$('#view-diario').contains(document.activeElement))gdPinta();
  if(mio)gdAvisoNuevas(mio[1]);
}
function gdCierra(){if(gdT)gdGuardaYa();location.hash=GD.vuelta&&GD.vuelta!==location.hash?GD.vuelta:'#personajes/'+encodeURIComponent(GD.id);}
addEventListener('hashchange',e=>{const n=String(e.newURL||''),o=String(e.oldURL||''),h=o.indexOf('#')<0?'':o.slice(o.indexOf('#'));
  if(/#diario\//.test(n)&&!/#diario\//.test(o))GD.vuelta=/^#(personajes\/[^/]+|campana\/diario|cronica(\/[^/]+)?)$/.test(h)?h:'';});   // Cerrar vuelve a la hoja, a Campaña › Jugar › Diario o a la Crónica
/* La Crónica (tanda 5), «Ver en mi diario»: abre el diario de la ficha fid en la entrada eid (el estado de la vista se toma de sessionStorage al
   entrar, como al recargar; GD.id vacío obliga a leerlo aunque el diario ya se hubiera abierto antes) */
function gdAbreEntrada(fid,eid){
  if(gdT)gdGuardaYa();
  try{sessionStorage.setItem('gd-vista',JSON.stringify({id:fid,vista:'diario',modo:'entrada',sel:eid}));}catch{}
  GD.id='';location.hash='#diario/'+encodeURIComponent(fid);
}
/* pintar */
const gdClavePg=l=>(GD.vista==='marcas'?'m':GD.vista==='pendientes'?'p':GD.modo==='entrada'?'e:'+GD.sel:'i')+':'+l;
function gdPinta(){
  const v=$('#view-diario'),s=pjGet(GD.id);if(!v||!s)return;
  const f=s.f,d=gdD();
  if(GD.borr&&(GD.borr.fid!==GD.id||GD.vista!=='diario'||GD.modo!=='entrada'||GD.sel!==GD.borr.e.id))GD.borr=null;   // D5: salir del borrador lo descarta
  if(GD.sel&&!d.cap.some(e=>e.id===GD.sel)&&!(GD.borr&&GD.borr.e.id===GD.sel)){GD.sel='';GD.modo='indice';}
  if(GD.modo==='entrada'&&!GD.sel)GD.modo='indice';
  GD.filtros=GD.filtros.filter(id=>d.mar.some(m=>m.id===id));
  const L=v.querySelector('.gd-libro');L.dataset.gdvista=GD.vista;L.dataset.gdmodo=GD.vista==='diario'?GD.modo:GD.vista;L.dataset.gdlado=GD.lado;
  const np=gdPend().n;   // el número de pendientes va en la cinta (y en la portadilla)
  v.querySelector('[data-gdcintas]').innerHTML=GD_CINTAS.map(([k,l,ic])=>'<button type="button" class="gd-cinta lgu" role="tab" id="gd-tc-'+k+'" data-gdcinta="'+k+'" aria-controls="gd-pliego" aria-selected="'+(k===GD.vista)+'" tabindex="'+(k===GD.vista?0:-1)+'" data-gd="cinta" data-k="'+k+'"><span class="gd-tela">'+lgIco(ic)+'<span class="gd-tela-n">'+l+'</span>'+(k==='pendientes'&&np?'<small class="gd-tela-c" data-gdnpend>'+np+'<span class="sr-only"> '+(np===1?'pendiente':'pendientes')+'</span></small>':'')+'</span></button>').join('');
  $('#gd-pliego').setAttribute('aria-labelledby','gd-tc-'+GD.vista);
  v.querySelector('[data-gdsolapas]').innerHTML=gdSolapasHTML('gd-solapa');
  let izq,der,li,ld;
  if(GD.vista==='marcas'){izq=gdMarcasHTML();der=gdMarcaDerHTML();li='Tus marcas';ld='Crear o editar una marca y así se ve en la estantería';}
  else if(GD.vista==='pendientes'){const pe=gdPend();izq=gdPendTareasHTML(pe);der=gdPendComprasHTML(pe);li='Tareas pendientes';ld='Compras pendientes';}
  else if(GD.modo==='entrada'){const e=gdE(GD.sel),p=gdEntradaHTML(e),s=gdEsSesion(e);izq=p.izq;der=p.der;li=s?'Entrada: hoja del máster':'Entrada: cabecera';ld=s?'Entrada: tus notas':'Entrada: continuación';}
  else{izq=gdIndiceHTML(f);der=gdPortadillaHTML(f);li='Índice del diario';ld='Portadilla del diario';}
  $('#gd-izq').setAttribute('aria-label',li);$('#gd-der').setAttribute('aria-label',ld);
  $('#gd-izq .gd-int').innerHTML=izq;$('#gd-der .gd-int').innerHTML=der;
  gdTrasPintar();
  try{sessionStorage.setItem('gd-vista',JSON.stringify({id:GD.id,vista:GD.vista,modo:GD.modo,sel:GD.sel}));}catch{}
}
/* tras pintar: en las entradas que no son de sesión, lo que no cabe en la página izquierda pasa a la derecha (en estrecho, todo menos el
   primer bloque); luego cada página se pagina y se miden las solapas */
function gdTrasPintar(){
  const izq=$('#gd-izq'),der=$('#gd-der');if(!izq||!der)return;
  const caja=izq.querySelector('[data-gdizqb]'),resto=der.querySelector('[data-gdresto]');
  if(caja&&resto){const bs=[...caja.children];
    if(!gdAncho())bs.slice(1).forEach(b=>resto.append(b));
    else{const fl=izq.querySelector('.gd-flujo');gdPagina(izq,'izq');for(let i=bs.length-1;i>=0&&fl.scrollWidth>fl.clientWidth+2;i--)resto.prepend(bs[i]);}}   // si ni el primero cabe, la izquierda queda con la cabecera
  gdPagina(izq,'izq');gdPagina(der,'der');
  // sesión (D1b), en ancho: «Mis notas de la sesión» llega hasta el pie de la primera página, bajo la cabecera compacta
  const ta=gdAncho()&&der.querySelector('.gd-cabc')&&der.querySelector('textarea.gd-escrito-plena'),fl=ta&&der.querySelector('.gd-flujo');
  if(ta&&fl){ta.style.height='40px';gdPagina(der,'der');   // primero bajito, para que no salte a la página siguiente; luego, lo que quede
    const cs=getComputedStyle(fl),colh=parseFloat(fl.style.getPropertyValue('--gd-colh'))||0,r=fl.getBoundingClientRect(),t=ta.getBoundingClientRect();
    if(colh&&t.left<r.left+parseFloat(fl.style.getPropertyValue('--gd-colw'))){const h=Math.max(96,Math.floor(r.top+(parseFloat(cs.paddingTop)||0)+colh-t.top-4));ta.style.height=h+'px';gdPagina(der,'der');
      // al crecer, lo que la sigue puede pasar a la página siguiente: aparece el paginador y la página queda más baja; sin quitarle esa
      // diferencia, las notas ya no caben y saltan enteras a la segunda página
      const c2=parseFloat(fl.style.getPropertyValue('--gd-colh'))||0;if(c2&&c2<colh){ta.style.height=Math.max(96,h-Math.ceil(colh-c2))+'px';gdPagina(der,'der');}}}
  if(GD.vista==='marcas')gdEstanteMide(der);
  gdSolapasMide();
}
function gdPagina(pag,l,otra){
  const fl=pag&&pag.querySelector('.gd-flujo'),pn=pag&&pag.querySelector('.gd-pager');if(!fl)return;
  if(!gdAncho()){if(pn)pn.hidden=true;fl.scrollLeft=0;return;}
  const antes=pn?pn.hidden:true,cs=getComputedStyle(fl),pl=parseFloat(cs.paddingLeft)||0,pr=parseFloat(cs.paddingRight)||0,w=Math.max(40,fl.clientWidth-pl-pr);
  fl.style.setProperty('--gd-colw',w+'px');fl.style.setProperty('--gd-colh',Math.max(80,fl.clientHeight-(parseFloat(cs.paddingTop)||0)-(parseFloat(cs.paddingBottom)||0))+'px');
  const paso=w+GD_GAP,n=Math.max(1,Math.round((fl.scrollWidth-pl-pr+GD_GAP)/paso)),key=gdClavePg(l),k=Math.max(0,Math.min(GD.pg[key]||0,n-1));
  GD.pg[key]=k;fl.dataset.gdn=n;fl.scrollLeft=k*paso;
  if(pn){pn.hidden=n<2;const t=pn.querySelector('.gd-pager-t');if(t)t.textContent='página '+(k+1)+' de '+n;pn.querySelectorAll('[data-d]').forEach(b=>b.setAttribute('aria-disabled',String(+b.dataset.d<0?k===0:k===n-1)));}
  if(pn&&pn.hidden!==antes&&!otra)gdPagina(pag,l,true);   // el paginador aparece o se va: cambia el alto de la página, se vuelve a medir
}
// el foco puede llevar a otra «página» de una página (el navegador desplaza la columna): se ajusta a la página entera y al paginador
document.addEventListener('scroll',ev=>{
  const fl=ev.target;if(!(fl instanceof Element)||!fl.matches('#view-diario .gd-flujo')||fl.closest('.libro-clon')||!gdAncho())return;   // los clones de un efecto de libro (libroPasa, libroCambia) copian el desplazamiento: no cuentan
  const w=parseFloat(fl.style.getPropertyValue('--gd-colw'))||0;if(!w)return;
  const paso=w+GD_GAP,k=Math.round(fl.scrollLeft/paso),pag=fl.closest('.gd-pagina'),l=pag&&pag.id==='gd-der'?'der':'izq';
  if(Math.abs(fl.scrollLeft-k*paso)>1)fl.scrollLeft=k*paso;
  if(GD.pg[gdClavePg(l)]!==k){GD.pg[gdClavePg(l)]=k;gdPagina(pag,l);}
},true);
function gdRepag(el){const pag=el.closest('.gd-pagina');if(pag)requestAnimationFrame(()=>gdPagina(pag,pag.id==='gd-der'?'der':'izq'));}
const gdPagerHTML=l=>'<nav class="gd-pager" aria-label="Páginas de la página '+(l==='izq'?'izquierda':'derecha')+'" hidden><button type="button" class="gd-btn gd-pag-b" data-gd="pag" data-l="'+l+'" data-d="-1" id="gd-pg-'+l+'-a" aria-label="Página anterior">‹</button><p class="gd-pager-t" aria-live="polite"></p><button type="button" class="gd-btn gd-pag-b" data-gd="pag" data-l="'+l+'" data-d="1" id="gd-pg-'+l+'-s" aria-label="Página siguiente">›</button></nav>';
/* las marcas: solapas del borde del libro (y chips en estrecho) */
function gdSolapasHTML(clase){
  const d=gdD();if(!d.mar.length)return '<p class="gd-sinmarcas">Sin marcas</p>';
  return d.mar.map(m=>{const n=gdUsos(m.id),on=GD.filtros.includes(m.id),txt=m.n+', '+n+' '+(n===1?'entrada':'entradas');
    return '<button type="button" class="'+clase+'" data-gd="filtra" data-id="'+esc(m.id)+'" aria-pressed="'+on+'" aria-label="'+esc(txt)+'" title="'+esc(txt)+'" style="--gd-c:'+gdCol(m.c)+'">'+gdSvg('g-'+m.g,'gd-sol-g')+'<span class="gd-sol-n" aria-hidden="true">'+esc(m.n)+'</span><span class="gd-sol-c" aria-hidden="true">'+n+'</span><span class="gd-sol-tip" aria-hidden="true">'+esc(m.n)+' · '+n+'</span></button>';}).join('');
}
function gdPintaSolapas(){const nav=$('#view-diario [data-gdsolapas]');if(nav){nav.innerHTML=gdSolapasHTML('gd-solapa');gdSolapasMide();}}
function gdSolapasMide(){
  const nav=$('#view-diario [data-gdsolapas]');if(!nav)return;
  nav.removeAttribute('data-gdcompacta');
  if(!gdAncho()){   // D5: en estrecho, la fila deslizable enseña la primera marca puesta (al repintar vuelve al principio)
    const fi=$('#view-diario .gd-chips'),a=fi&&fi.querySelector('[aria-pressed="true"]');
    if(a){const r=a.getBoundingClientRect(),rf=fi.getBoundingClientRect();if(r.right>rf.right||r.left<rf.left)fi.scrollLeft+=r.left-rf.left-8;}
    return;}
  // D5: cintas de 40 px; si el alto no da y encogen (menos de 34 px), letra y glifo algo menores. El nombre cortado sale entero al pasar o
  // enfocar (900-1279 px) y siempre en el nombre accesible y el title
  const bs=[...nav.querySelectorAll('.gd-solapa')];
  if(bs.some(b=>b.getBoundingClientRect().height<34))nav.setAttribute('data-gdcompacta','');
}
/* el índice (página izquierda) y la portadilla (derecha) */
function gdIndiceHTML(f){
  const d=gdD(),l=gdFiltradas(),tot=d.cap.length,q=GD.q.trim(),camp=f.origen==='campana'?(()=>{try{return nombreCampVisible()||'';}catch{return '';}})():'';
  const grupos=[];for(const e of l){const m=gdMes(e.f);let g=grupos.find(x=>x.m===m);if(!g)grupos.push(g={m,l:[]});g.l.push(e);}
  const fil=GD.filtros.map(gdM).filter(Boolean);
  const filtros=(fil.length||q)?'<div class="gd-filtros" role="group" aria-label="Filtros activos">Mostrando '+l.length+' de '+tot+(fil.length?' · con '+fil.map(gdSello).join(' '):'')+(q?' · texto «'+esc(q)+'»':'')+' <button type="button" class="gd-wl" data-gd="quitaFiltros" id="gd-quita">Quitar filtros</button></div>':'';
  const menu=GD.menu==='nueva'?'<div class="gd-menu gd-menu-der" id="gd-menu-nueva" role="group" aria-label="Plantillas de entrada">'+Object.entries(DIA_TIPOS).map(([k,t])=>'<button type="button" class="gd-mi" data-gd="nueva" data-k="'+k+'" id="gd-nv-'+k+'">'+gdSvg(t.ico)+'<span>'+t.n+'</span><small>'+t.desc+'</small></button>').join('')+'</div>':'';
  const lista=!tot?'<p class="gd-vacio">Tu diario está en blanco. Pulsa «+ Nueva entrada» o rellénalo con lo que dice la hoja del personaje.</p><div class="gd-filaacc"><button type="button" class="gd-btn gd-fino" data-gd="rellenar" id="gd-rell-i">Rellenar desde la hoja</button></div>'
    :!l.length?'<p class="gd-vacio">Ninguna entrada coincide con la búsqueda o las marcas elegidas.</p>'
    :grupos.map(g=>'<section class="gd-grupomes" aria-label="'+esc(g.m)+'"><h3 class="gd-mes">'+esc(g.m)+'</h3><ul class="gd-lista">'+g.l.map(gdFilaHTML).join('')+'</ul></section>').join('');
  return '<div class="gd-fijo"><p class="gd-rotulo">'+esc(gdNombreLibro(f))+(camp?' · '+esc(camp):'')+'</p><h2 class="gd-titulo" id="gd-titizq" tabindex="-1">Índice del diario</h2>'
    +'<div class="gd-herr"><div class="gd-buscador" role="search">'+gdSvg('i-lupa')+'<label class="sr-only" for="gd-q">Buscar en el diario</label><input type="search" id="gd-q" data-gdcampo="q" value="'+esc(GD.q)+'" placeholder="Buscar en el diario…" autocomplete="off"></div>'
    +'<div class="gd-conmenu"><button type="button" class="gd-btn gd-vino" data-gd="menu" data-k="nueva" id="gd-nueva" aria-expanded="'+(GD.menu==='nueva')+'" aria-controls="gd-menu-nueva">'+gdSvg('i-mas')+'Nueva entrada</button>'+menu+'</div></div>'
    +'<nav class="gd-chips" aria-label="Marcas: filtrar el índice">'+gdSolapasHTML('gd-chip')+'</nav>'+filtros+'</div>'
    +'<div class="gd-flujo">'+gdSesAvisoHTML(f,'i')+lista+'</div>'+gdPagerHTML('izq');
}
/* D3, con auto apagado: el aviso de lo publicado que aún no está en el diario, con «Añadir al diario» y «Descartar» (solo a su dueño) */
function gdSesAvisoHTML(f,sfx){
  const d=gdD();if(d.auto||!diaEsDueno(f))return '';
  const nu=diaSesNuevas(d,diaCP(),scPub);if(!nu.length)return '';
  const max=sfx==='p'?1:3;   // la portadilla, con una basta (y sin región viva: ya la anuncia la banda del índice, que está a su lado)
  return '<div class="gd-avisoses"'+(sfx==='p'?'':' role="status" aria-live="polite"')+'><ul class="gd-avl">'+nu.slice(0,max).map(s=>{const id=esc(s.id);
    return '<li class="gd-av">'+gdSvg('i-impreso')+'<p>El máster ha publicado el resumen de la sesión '+s.n+(s.f.nombre?': <b>'+esc(s.f.nombre)+'</b>':'')+'.</p>'
      +'<div class="gd-filaacc"><button type="button" class="gd-btn gd-vino gd-mini" data-gd="sesAdd" data-id="'+id+'" id="gd-sa'+sfx+'-'+id+'">Añadir al diario</button><button type="button" class="gd-btn gd-fino gd-mini" data-gd="sesDesc" data-id="'+id+'" id="gd-sd'+sfx+'-'+id+'">Descartar</button></div></li>';}).join('')+'</ul>'
    +(nu.length>max?'<p class="gd-meta">'+(sfx==='p'?'Y '+(nu.length-max)+' más en el índice.':'Y '+(nu.length-max)+' más, que saldrán aquí cuando atiendas estas.')+'</p>':'')+'</div>';
}
function gdFilaHTML(e){
  const d=gdFecha(e.f),t=DIA_TIPOS[e.tp]||DIA_TIPOS.nota,dm=e.b.some(b=>b.tipo==='dm'),ta=gdTareas(e);
  return '<li><button type="button" class="gd-fila" data-gd="abre" data-id="'+esc(e.id)+'" id="gd-fe-'+esc(e.id)+'" aria-current="'+(GD.sel===e.id)+'" style="--gd-rib:'+t.rib+'">'
    +'<span class="gd-fe-dia" aria-hidden="true"><b>'+(d?d.getDate():'—')+'</b><small>'+(d?d.toLocaleDateString('es-ES',{weekday:'short'}).replace('.',''):'')+'</small></span>'
    +'<span class="gd-fe-cu"><span class="gd-fe-t">'+gdSvg(t.ico)+'<span><span class="sr-only">'+t.n+': </span>'+esc(e.t||'Sin título')+(GD.nueva===e.id?'<span class="gd-etq-nueva">Nueva</span>':'')+'</span></span>'
    +'<span class="sr-only">'+esc(gdFechaLarga(e.f))+'</span>'+(e.fm?'<span class="gd-fe-fm">'+esc(gdFmTexto(e.fm))+'</span>':'')+gdSellos(e)+'</span>'
    +'<span class="gd-fe-ind">'+(dm?'<span class="gd-ind gd-ind-dm" title="Con resumen del máster">'+gdSvg('i-impreso')+'<span class="sr-only">Con resumen del máster</span></span>':'')+(ta.t?'<span class="gd-ind" title="Lista: '+ta.h+' de '+ta.t+' hechas">'+gdSvg('t-lista')+ta.h+'/'+ta.t+'<span class="sr-only"> tareas hechas</span></span>':'')+'</span></button></li>';
}
function gdPortadillaHTML(f){
  const d=gdD(),n=d.cap.length,ses=d.cap.filter(gdEsSesion).length,ult=gdOrdenadas()[0];
  let sub='';try{sub=[f.especie,Ficha.nivel(f)?'nivel '+Ficha.nivel(f):''].filter(Boolean).join(' · ');}catch{}
  const camp=f.origen==='campana'?(()=>{try{return nombreCampVisible()||'';}catch{return '';}})():'';
  return '<div class="gd-flujo"><div class="gd-portadilla">'+gdSvg('i-libro','gd-por-ico')+'<p class="gd-rotulo">'+gdSvg('g-llave')+'Solo lo veis tú y el máster</p>'
    +'<h2 class="gd-portit">'+esc(gdNombreLibro(f))+'</h2><p class="gd-porsub">'+esc([sub,camp?'Campaña: '+camp:'Personaje libre'].filter(Boolean).join(' · '))+'</p>'+gdSesAvisoHTML(f,'p')
    +'<dl class="gd-cifras"><div><dt>Entradas</dt><dd>'+n+'</dd></div><div><dt>Sesiones</dt><dd>'+ses+'</dd></div><div data-gdpend><dt>Pendientes</dt><dd>'+gdPend().n+'</dd></div></dl>'   // tareas sin marcar y compras sin hacer de todas las entradas
    +(ult?'<p class="gd-porult">Última entrada: <b>'+esc(ult.t||'Sin título')+'</b><br><span>'+esc(gdFechaLarga(ult.f))+'</span></p><button type="button" class="gd-btn gd-vino" data-gd="abre" data-id="'+esc(ult.id)+'" id="gd-ultima">Abrir la última entrada</button>':'<p class="gd-porult">Aún no hay entradas.</p>')
    +(f.id!=null?relBox('pj:'+f.id):'')+'<p class="gd-meta">'+n+' de '+DIA_MAXCAP+' entradas posibles.</p></div></div>'+gdPagerHTML('der');   // «Relacionadas»: las notas de la campaña que lo nombran
}
/* una entrada: su pliego */
function gdMovNav(l,ses){return '<nav class="gd-movnav" aria-label="Páginas de la entrada">'+(l==='izq'?(ses?'<button type="button" class="gd-btn gd-fino gd-mini" data-gd="indice" id="gd-volver3">‹ Índice</button>':'<span></span>')+'<button type="button" class="gd-btn gd-fino gd-mini" data-gd="lado" data-l="der" id="gd-sig">Siguiente ›</button>'
  :'<button type="button" class="gd-btn gd-fino gd-mini" data-gd="lado" data-l="izq" id="gd-ant">‹ Anterior</button><button type="button" class="gd-btn gd-fino gd-mini" data-gd="indice" id="gd-volver2">‹ Índice</button>')+'</nav>';}
function gdEntradaHTML(e){
  const t=DIA_TIPOS[e.tp]||DIA_TIPOS.nota,d=gdD(),fies=e.fm&&typeof e.fm.m==='string';
  const fm=e.fm?'<div class="gd-fmfilas"><span><label class="sr-only" for="gd-fmd">Día</label><input type="number" id="gd-fmd" data-gdcampo="fm-d" min="1" max="'+Harptos.diasMesMax()+'" value="'+(fies?1:e.fm.d)+'"'+(fies?' disabled':'')+' aria-label="Día del mes"></span>'
      +'<span><label class="sr-only" for="gd-fmm">Mes o fiesta</label><select id="gd-fmm" data-gdcampo="fm-m">'+gdTramos(e.fm.a).map(o=>'<option value="'+o.v+'"'+((fies?'f:'+e.fm.m:'m'+e.fm.m)===o.v?' selected':'')+'>'+esc(o.n)+'</option>').join('')+'</select></span>'
      +'<span><label class="sr-only" for="gd-fma">Año'+(Harptos.era()?' ('+esc(Harptos.era())+')':'')+'</label><input type="number" id="gd-fma" data-gdcampo="fm-a" min="0" max="9999" value="'+e.fm.a+'" aria-label="Año'+(Harptos.era()?', en '+esc(Harptos.era()):'')+'"></span></div>'
      +'<p class="gd-fmtxt" id="gd-fmtxt">'+esc(gdFmTexto(e.fm))+'</p><button type="button" class="gd-wl" data-gd="fmQuita" id="gd-fmquita">Quitar la fecha del mundo</button>'
    :'<div class="gd-fmvacia"><span class="gd-meta">Sin fecha del mundo</span><button type="button" class="gd-btn gd-mini gd-fino" data-gd="fmPon" id="gd-fmpon">'+gdSvg('i-mas')+'Añadir<span class="gd-fmpon-l"> fecha del mundo</span></button></div>';
  const menuM=GD.menu==='marcas-e'?'<div class="gd-menu gd-enlinea" id="gd-menu-marcas" role="group" aria-label="Marcas de esta entrada">'+d.mar.map(m=>'<button type="button" class="gd-mi gd-mi-marca" data-gd="tg" data-id="'+esc(m.id)+'" id="gd-mm-'+esc(m.id)+'" aria-pressed="'+e.tg.includes(m.id)+'"><span class="gd-tick" aria-hidden="true">✓</span>'+gdSello(m)+'</button>').join('')
    +(d.mar.length?'':'<p class="gd-meta">Aún no tienes marcas.</p>')+'<span class="gd-sep"></span><button type="button" class="gd-mi" data-gd="irMarcas" id="gd-mm-gest">'+gdSvg('i-mas')+'<span>Crear o gestionar marcas…</span></button></div>':'';
  const marcas='<div class="gd-marcas-e"><span class="gd-etq">Marcas:</span>'+e.tg.map(gdM).filter(Boolean).map(m=>'<span class="gd-sello-x" style="--gd-c:'+gdCol(m.c)+'">'+gdSello(m)+'<button type="button" data-gd="tgQuita" data-id="'+esc(m.id)+'" id="gd-tq-'+esc(m.id)+'" aria-label="Quitar la marca '+esc(m.n)+'">'+gdSvg('i-cerrar')+'</button></span>').join('')
    +'<span class="gd-conmenu"><button type="button" class="gd-btn gd-mini gd-fino" data-gd="menu" data-k="marcas-e" id="gd-marca-e" aria-expanded="'+(GD.menu==='marcas-e')+'" aria-controls="gd-menu-marcas">'+gdSvg('i-mas')+'marca</button></span>'+menuM+'</div>';
  const cVol='<button type="button" class="gd-btn gd-fino gd-mini gd-volver" data-gd="indice" id="gd-volver">‹ Índice</button>',cRot='<p class="gd-rotulo">'+gdSvg(t.ico)+t.n+(e.ses?' · desde la sesión publicada':'')+'</p>';
  const cTit='<label class="sr-only" for="gd-et">Título de la entrada</label><input type="text" class="gd-titulo-e" id="gd-et" data-gdcampo="e-t" maxlength="120" value="'+esc(e.t)+'" placeholder="Título de la entrada">';
  const cab=cVol+cRot+cTit,cFe='<div class="gd-fechas"><div class="gd-campo"><label for="gd-ef">Fecha real</label><input type="date" id="gd-ef" data-gdcampo="e-f" value="'+esc(e.f)+'"></div><fieldset class="gd-campo"><legend>Fecha en el mundo <small>('+esc(Harptos.nombreCalendario().replace(/^Calendario/,'calendario'))+')</small></legend>'+fm+'</fieldset></div>',cFm=cFe+marcas;
  const lleno=e.b.length>=DIA_MAXB;
  const menuB=GD.menu==='bloque'?'<div class="gd-menu gd-enlinea" id="gd-menu-bloque" role="group" aria-label="Tipo de bloque"><button type="button" class="gd-mi" data-gd="addBloque" data-k="texto" id="gd-ab-texto">'+gdSvg('g-pluma')+'<span>Texto</span><small>Lo que quieras escribir</small></button><button type="button" class="gd-mi" data-gd="addBloque" data-k="lista" id="gd-ab-lista">'+gdSvg('t-lista')+'<span>Lista de tareas</span><small>Casillas para marcar</small></button><button type="button" class="gd-mi" data-gd="addBloque" data-k="compras" id="gd-ab-compras">'+gdSvg('g-bolsa')+'<span>Compras</span><small>Artículos con cantidad y precio</small></button></div>':'';
  const addB='<div class="gd-conmenu gd-addb"><button type="button" class="gd-btn" data-gd="menu" data-k="bloque" id="gd-addb" aria-expanded="'+(GD.menu==='bloque')+'" aria-controls="gd-menu-bloque"'+(lleno?' aria-disabled="true"':'')+'>'+gdSvg('i-mas')+'Añadir bloque</button></div>'+menuB+(lleno?'<p class="gd-meta">Esta entrada ya tiene '+DIA_MAXB+' bloques, el máximo.</p>':'');
  const rell=e.tp==='personaje'||e.k==='hoja'?'<p class="gd-meta">Las secciones con nombre de la hoja (trasfondo, ideales…) son una copia: puedes cambiarlas sin tocar la ficha.</p><div class="gd-filaacc"><button type="button" class="gd-btn gd-fino" data-gd="rellenar" id="gd-rell-e" title="Añade las secciones de la hoja que falten, sin tocar las que ya hay">Rellenar desde la hoja</button></div>':'';
  const pie='<div class="gd-pie-e">'+(GD.confE===e.id?'<div class="gd-conf" role="group" aria-labelledby="gd-confe-t"><p id="gd-confe-t">¿Borrar la entrada «'+esc(e.t||'Sin título')+'»? Se perderá lo que hayas escrito en ella.'+(e.ses?' El resumen del máster sigue en la campaña y esta sesión no se volverá a añadir sola.':'')+'</p><div class="gd-filaacc"><button type="button" class="gd-btn gd-sello-b" data-gd="eBorraSi" id="gd-eborra-si">Sí, borrar la entrada</button><button type="button" class="gd-btn gd-fino" data-gd="eBorraNo" id="gd-eborra-no">Cancelar</button></div></div>'
    :'<button type="button" class="gd-btn gd-fino" data-gd="eBorra" id="gd-eborra">'+gdSvg('i-papelera')+'Borrar entrada</button>')+'</div>';
  const B=(b,i,plena)=>gdBloqueHTML(e,b,i,plena);
  let izq,der;
  let pre='';const ses=gdEsSesion(e);
  if(ses){   // sesión (D1b): solo la hoja del máster, a página completa (sus controles, en la esquina) | cabecera compacta, mis notas hasta abajo y el resto
    const dms=e.b.map((b,i)=>[b,i]).filter(([b])=>b.tipo==='dm');
    let ni=e.b.findIndex(b=>b.tipo==='texto'&&b.et===GD_NOTAS);if(ni<0)ni=e.b.findIndex(b=>b.tipo==='texto');
    if(dms.length)pre='<div class="gd-esqacc" role="group" aria-label="Hoja del máster">'+gdBlAcc(e,dms[0][0],dms[0][1])+'</div>';
    izq=dms.length?dms.map(([b,i],k)=>B(b,i,k===0)).join(''):'<p class="gd-vacio" data-gdhueco="dm">Aún no hay resumen del máster para esta sesión. Cuando lo publique, su hoja impresa irá en esta página.</p>';
    // las dos fechas en una fila que se despliega para cambiarlas (GD.fechasAb recuerda si está abierta)
    const fsum='<details class="gd-fechas-d"'+(GD.fechasAb?' open':'')+'><summary class="gd-fsum"><span class="sr-only">Fechas: </span><span class="gd-fsum-t" id="gd-fsum">'+esc(gdFsum(e))+'</span><span class="gd-fsum-a" aria-hidden="true">Cambiar</span></summary>'+cFe+'</details>';
    der='<div class="gd-cabc"><div class="gd-cabc-1">'+cVol+cTit+'</div>'+cRot+fsum+marcas+'</div>'+(ni>=0?B(e.b[ni],ni,true):'')+e.b.map((b,i)=>[b,i]).filter(([b,i])=>b.tipo!=='dm'&&i!==ni).map(([b,i])=>B(b,i)).join('')+addB+rell+pie;
  }else{
    izq=cab+cFm+'<div data-gdizqb>'+e.b.map((b,i)=>B(b,i)).join('')+'</div>'+(e.b.length?'':'<p class="gd-vacio">Esta entrada no tiene bloques. Añade uno.</p>');
    der='<div data-gdresto></div>'+addB+rell+'<div class="gd-pormini" aria-hidden="true">'+gdSvg('i-libro','gd-por-ico')+'<span>'+esc(e.t||'Sin título')+'</span></div>'+pie;
  }
  return {izq:pre+'<div class="gd-flujo">'+izq+'</div>'+gdMovNav('izq',ses)+gdPagerHTML('izq'),der:'<div class="gd-flujo">'+der+'</div>'+gdMovNav('der')+gdPagerHTML('der')};
}
const gdFsum=e=>gdFechaLarga(e.f)+' · '+(e.fm?gdFmTexto(e.fm):'sin fecha del mundo');
function gdBlAcc(e,b,i){
  const n=e.b.length,id=esc(b.id),tit=b.tipo==='texto'&&b.et?b.et:GD_NOMBL[b.tipo];
  return '<span class="gd-bl-acc"><button type="button" class="gd-ibtn" data-gd="blSube" data-b="'+id+'" id="gd-bs-'+id+'" aria-label="Subir el bloque «'+esc(tit)+'»"'+(i===0?' aria-disabled="true"':'')+'>'+gdSvg('i-arriba')+'</button>'
    +'<button type="button" class="gd-ibtn" data-gd="blBaja" data-b="'+id+'" id="gd-bb-'+id+'" aria-label="Bajar el bloque «'+esc(tit)+'»"'+(i===n-1?' aria-disabled="true"':'')+'>'+gdSvg('i-abajo')+'</button>'
    +'<button type="button" class="gd-ibtn" data-gd="blBorra" data-b="'+id+'" id="gd-bd-'+id+'" aria-label="Quitar el bloque «'+esc(tit)+'»">'+gdSvg('i-papelera')+'</button></span>';
}
function gdBloqueHTML(e,b,i,plena){
  const id=esc(b.id),tit=b.tipo==='texto'&&b.et?b.et:GD_NOMBL[b.tipo],hoja=plena&&b.tipo==='dm';   // la hoja a página completa: sus controles van en la esquina (gdEntradaHTML)
  const conf=GD.confB===b.id?'<div class="gd-conf" role="group" aria-labelledby="gd-cb-'+id+'"><p id="gd-cb-'+id+'">'+(b.tipo==='dm'?'¿Quitar el resumen del máster de tu diario? Sigue en la campaña.':'¿Quitar este bloque y lo que tiene escrito?')+'</p><div class="gd-filaacc"><button type="button" class="gd-btn gd-sello-b gd-mini" data-gd="blBorraSi" data-b="'+id+'" id="gd-bsi-'+id+'">Quitar bloque</button><button type="button" class="gd-btn gd-fino gd-mini" data-gd="blBorraNo" data-b="'+id+'" id="gd-bno-'+id+'">Cancelar</button></div></div>':'';
  const cab=(hoja?'<h3 class="sr-only" id="gd-bt-'+id+'">'+esc(tit)+'</h3>':'<header class="gd-bl-cab"><h3 class="gd-bl-t" id="gd-bt-'+id+'">'+gdSvg(GD_ICOBL[b.tipo])+esc(tit)+'</h3>'+gdBlAcc(e,b,i)+'</header>')+conf;
  let cu='';
  if(b.tipo==='texto')cu='<textarea class="gd-escrito'+(plena?' gd-escrito-plena':'')+'" id="gd-bx-'+id+'" data-gdcampo="b-x" data-b="'+id+'" aria-labelledby="gd-bt-'+id+'" maxlength="'+DIA_MAXX+'" placeholder="'+(b.et===GD_NOTAS?'Lo que recuerdas tú: sospechas, frases, lo que el máster no ha contado…':'Escribe aquí…')+'">'+esc(b.x)+'</textarea>';
  else if(b.tipo==='dm')cu=gdImpresoHTML(e,b);
  else if(b.tipo==='lista'){const h=b.it.filter(x=>x.ok).length;
    cu='<label class="sr-only" for="gd-btt-'+id+'">Título de la lista</label><input type="text" class="gd-itx gd-bl-tit" id="gd-btt-'+id+'" data-gdcampo="b-t" data-b="'+id+'" value="'+esc(b.t||'')+'" placeholder="Título de la lista (opcional)" maxlength="80">'
      +'<ul class="gd-checks">'+b.it.map(x=>{const xi=esc(x.id);return '<li class="'+(x.ok?'gd-hecho':'')+'"><label class="gd-casilla"><input type="checkbox" id="gd-ok-'+id+'-'+xi+'" data-gdcampo="it-ok" data-b="'+id+'" data-i="'+xi+'"'+(x.ok?' checked':'')+'><span class="sr-only">Hecho: '+esc(x.x||'elemento sin texto')+'</span></label><input type="text" class="gd-itx" id="gd-tx-'+id+'-'+xi+'" data-gdcampo="it-x" data-b="'+id+'" data-i="'+xi+'" value="'+esc(x.x)+'" maxlength="200" aria-label="Texto del elemento"><button type="button" class="gd-ibtn" data-gd="itBorra" data-b="'+id+'" data-i="'+xi+'" id="gd-id-'+id+'-'+xi+'" aria-label="Borrar «'+esc(x.x||'elemento')+'»">'+gdSvg('i-cerrar')+'</button></li>';}).join('')+'</ul>'
      +'<div class="gd-addlinea"><label class="sr-only" for="gd-add-'+id+'">Nuevo elemento de la lista</label><input type="text" id="gd-add-'+id+'" data-gdenter="itAdd" data-b="'+id+'" placeholder="Añadir elemento…" maxlength="200"><button type="button" class="gd-btn gd-mini" data-gd="itAdd" data-b="'+id+'" id="gd-ia-'+id+'">Añadir</button></div>'
      +'<p class="gd-meta" id="gd-cnt-'+id+'">'+h+' de '+b.it.length+' hechos</p>';}
  else if(b.tipo==='compras'){const tt=gdTot(b);
    cu='<label class="sr-only" for="gd-btt-'+id+'">Título de la lista de compras</label><input type="text" class="gd-itx gd-bl-tit" id="gd-btt-'+id+'" data-gdcampo="b-t" data-b="'+id+'" value="'+esc(b.t||'')+'" placeholder="Título (opcional)" maxlength="80">'
      +'<ul class="gd-compras">'+b.it.map(x=>{const xi=esc(x.id);return '<li class="gd-compra'+(x.ok?' gd-hecho':'')+'"><label class="gd-casilla"><input type="checkbox" id="gd-ok-'+id+'-'+xi+'" data-gdcampo="cp-ok" data-b="'+id+'" data-i="'+xi+'"'+(x.ok?' checked':'')+'><span class="sr-only">Comprado: '+esc(x.x||'artículo')+'</span></label>'
        +'<input type="text" class="gd-itx gd-art" id="gd-tx-'+id+'-'+xi+'" data-gdcampo="cp-x" data-b="'+id+'" data-i="'+xi+'" value="'+esc(x.x)+'" maxlength="120" aria-label="Artículo">'
        +'<button type="button" class="gd-ibtn" data-gd="cpBorra" data-b="'+id+'" data-i="'+xi+'" id="gd-id-'+id+'-'+xi+'" aria-label="Borrar «'+esc(x.x||'artículo')+'»">'+gdSvg('i-cerrar')+'</button>'
        +'<span class="gd-nums"><label>Cant. <input type="number" min="0" step="1" id="gd-q-'+id+'-'+xi+'" data-gdcampo="cp-q" data-b="'+id+'" data-i="'+xi+'" value="'+(+x.q||0)+'" aria-label="Cantidad de '+esc(x.x)+'"></label><label>Precio <input type="number" class="gd-precio" min="0" step="0.01" id="gd-p-'+id+'-'+xi+'" data-gdcampo="cp-p" data-b="'+id+'" data-i="'+xi+'" value="'+(+x.p||0)+'" aria-label="Precio por unidad de '+esc(x.x)+', en po"> po</label><span class="gd-subc" id="gd-st-'+id+'-'+xi+'">'+gdPo((+x.q||0)*(+x.p||0))+'</span>'
        +(x.ref?'<a class="gd-vercomp" href="'+esc(fichaHref('objetos',x.ref.replace(/^objetos:/,'')))+'">Ver en el compendio<span class="sr-only">: '+esc(x.ref.replace(/^objetos:/,''))+'</span></a>':'')+'</span></li>';}).join('')+'</ul>'
      +'<div class="gd-addcompra"><label class="sr-only" for="gd-add-'+id+'">Nuevo artículo (busca en el compendio)</label><input type="text" id="gd-add-'+id+'" data-gdenter="cpAdd" data-gdsug="" data-b="'+id+'" placeholder="Artículo…" maxlength="120" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="gd-sug-'+id+'" autocomplete="off"><ul class="gd-sug" id="gd-sug-'+id+'" role="listbox" aria-label="Objetos del compendio" popover="manual"></ul><label class="sr-only" for="gd-addq-'+id+'">Cantidad</label><input type="number" id="gd-addq-'+id+'" data-gdenter="cpAdd" data-b="'+id+'" min="0" value="1"><label class="sr-only" for="gd-addp-'+id+'">Precio en po</label><input type="number" id="gd-addp-'+id+'" data-gdenter="cpAdd" data-b="'+id+'" min="0" step="0.01" placeholder="po"><button type="button" class="gd-btn gd-mini" data-gd="cpAdd" data-b="'+id+'" id="gd-ca-'+id+'">Añadir</button></div>'
      +'<p class="gd-totales"><span>Pendiente: <b id="gd-tp-'+id+'">'+gdPo(tt.p)+'</b></span><span>Gastado: <b id="gd-tg-'+id+'">'+gdPo(tt.g)+'</b></span></p>';}
  return '<section class="gd-bloque gd-b-'+b.tipo+(plena?' gd-plena':'')+'" aria-labelledby="gd-bt-'+id+'">'+cab+cu+'</section>';
}
/* la hoja impresa del máster (solo lectura), pegada al papel con cinta: se pinta igual venga de donde venga (diaBloqueDm) */
/* D3: en vivo. Pinta lo publicado ahora (scPub en el máster, pub_<id> en el jugador); si el máster lo retiró o la sesión ya no está, la
   última versión guardada en el bloque, marcada como tal. El número de sesión se calcula al pintar */
function gdImpresoHTML(e,b){
  const L=diaCP(),viva=b.ses?diaSesFuente(L,b.ses,scPub):null,ret=!!b.ses&&!viva,s=viva||b,n=b.ses?diaSesNum(L,b.ses,scPub):0,ses='Sesión'+(n?' '+n:'');
  const corr=b.ed?'Corregido el '+gdFechaLarga(b.ed):viva&&(b.x||b.esc.length)&&(viva.x!==b.x||JSON.stringify(viva.esc)!==JSON.stringify(b.esc))?'Corregido':'';
  const nada=!s.x&&!s.esc.length;
  return '<article class="gd-impreso'+(ret?' gd-impreso-ret':'')+'" aria-label="Resumen del máster, '+ses.toLowerCase()+(ret?', retirado; versión guardada':'')+' (solo lectura)">'
    +(ret?'<p class="gd-imp-ret" role="note"><b>El máster ha retirado este resumen.</b> '+(nada?'No queda ninguna versión guardada.':'Esta es la última versión que viste, guardada en tu diario.')+'</p>':'')
    +'<p class="gd-imp-etq">Resumen del máster · '+ses+(ret?' · versión guardada':'')+'</p><h4 class="gd-imp-tit">'+esc(s.nombre||e.t||'Sesión')+'</h4>'
    +'<p class="gd-imp-meta">Jugada el '+esc(gdFechaLarga(s.fecha))+(e.fm?' · '+esc(gdFmTexto(e.fm)):'')+(corr&&!ret?'<span class="gd-imp-corr">'+esc(corr)+'</span>':'')+'</p>'
    +(nada&&ret?'':'<div class="gd-imp-txt">'+(gdParrafos(s.x)||'<p>El máster no ha escrito resumen; solo ha publicado escenas.</p>')+'</div>')
    +(s.esc.length?'<p class="gd-imp-sub">Escenas</p><ol class="gd-imp-esc">'+s.esc.map(x=>'<li><b>'+esc(x.t)+'</b>'+(x.r?' — '+esc(x.r):'')+'</li>').join('')+'</ol>':'')
    +'<p class="gd-imp-pie">Solo lectura: lo escribe el máster. Tus notas van aparte.</p>'
    +(viva?'<p class="gd-imp-cr"><a class="gd-wl" href="#cronica/'+encodeURIComponent(String(b.ses).replace(/^pub_/,''))+'" data-gdcronica="'+esc(String(b.ses).replace(/^pub_/,''))+'">Leer en la Crónica'+(n?'<span class="sr-only">: capítulo de la sesión '+n+'</span>':'')+'</a></p>':'')   // La Crónica (tanda 5): ese capítulo
    +'</article>';
}
/* lo pendiente (cinta Pendientes, D2): tareas sin marcar a la izquierda, compras sin hacer y totales a la derecha; se marcan aquí y cambia
   la entrada de origen (change, «pk-ok») */
const gdFechaCorta=iso=>{const d=gdFecha(iso);return d?d.toLocaleDateString('es-ES',{day:'numeric',month:'short'}):'sin fecha';};
function gdPendGrupo(g,k,txt){
  const eid=esc(g.e.id);
  return '<section class="gd-pgrupo" aria-labelledby="gd-p'+k+'-'+eid+'"><h3 class="gd-sec gd-pg-t"><button type="button" class="gd-wl" data-gd="abre" data-id="'+eid+'" id="gd-p'+k+'-'+eid+'">'+esc(g.e.t||'Sin título')+'</button><small>'+esc(gdFechaCorta(g.e.f))+'</small></h3>'
    +'<ul class="gd-pchecks">'+g.l.map(({b,i})=>'<li><label class="gd-casilla"><input type="checkbox" id="gd-pk-'+esc(b.id)+'-'+esc(i.id)+'" data-gdcampo="pk-ok" data-e="'+eid+'" data-b="'+esc(b.id)+'" data-i="'+esc(i.id)+'"><span class="sr-only">'+(k==='c'?'Marcar como comprado: ':'Marcar como hecho: ')+esc(i.x)+'</span></label><span class="gd-ptxt">'+txt(b,i)+'</span></li>').join('')+'</ul></section>';
}
function gdPendTareasHTML(pe){
  const ne=pe.tareas.length;
  return '<div class="gd-flujo"><p class="gd-rotulo">Pendientes · de todas las entradas</p><h2 class="gd-titulo" id="gd-titizq" tabindex="-1">Tareas por hacer</h2>'
    +'<p class="gd-sub" id="gd-pend-sub">'+(pe.nT?pe.nT+' '+(pe.nT===1?'tarea sin marcar':'tareas sin marcar')+' en '+ne+' '+(ne===1?'entrada':'entradas')+'. Al marcarlas aquí se marcan también en su entrada.':'No queda nada por hacer. Bien hecho.')+'</p>'
    +(pe.tareas.map(g=>gdPendGrupo(g,'t',(b,i)=>esc(i.x)+(b.t?' <small>· '+esc(b.t)+'</small>':''))).join('')
      ||'<p class="gd-vacio gd-pvacio">'+gdSvg('t-lista')+'Las listas de tareas de tus entradas aparecerán aquí mientras tengan casillas sin marcar.</p>')
    +'</div>'+gdPagerHTML('izq');
}
function gdPendComprasHTML(pe){
  return '<div class="gd-flujo"><p class="gd-rotulo">Pendientes</p><h2 class="gd-titulo">Compras sin hacer</h2>'
    +'<div class="gd-gran-total"><p id="gd-pend-total">Te falta por comprar<b>'+gdPo(pe.total)+'</b>'+pe.nC+' '+(pe.nC===1?'artículo':'artículos')+'</p><p class="gd-gastado" id="gd-pend-gastado">Gastado hasta ahora: <b>'+gdPo(pe.gastado)+'</b></p></div>'
    +(pe.compras.map(g=>gdPendGrupo(g,'c',(b,i)=>esc(i.x)+' <small>· '+(+i.q||0)+' × '+gdPo(i.p)+' = '+gdPo((+i.q||0)*(+i.p||0))+'</small>')).join('')
      ||'<p class="gd-vacio gd-pvacio">'+gdSvg('g-bolsa')+'No hay compras pendientes. Las listas de compras de tus entradas aparecerán aquí mientras quede algo por comprar.</p>')
    +'</div>'+gdPagerHTML('der');
}
/* el diario cerrado y de lado en un estante, con las marcas reales pegadas en el lomo (vista Marcas, D2) */
function gdEstanteHTML(f,sec){
  const ms=gdD().mar,n=ms.length,FA=[['#3b4f6b',28,78],['#5a3a2a',36,88],['#2f4a3a',24,70]],FB=[['#4a2f4f',32,84],['#6b5a2a',22,66]];
  const falso=([c,w,h])=>'<i class="gd-falso" style="--gd-lomo:'+c+';--gd-w:'+w+'px;--gd-h:'+h+'%"></i>';
  const desc='Vista previa: el diario en la estantería, cerrado con su correa, con '+n+' '+(n===1?'marca pegada':'marcas pegadas')+' en el lomo'+(n?': '+ms.map(m=>m.n).join(', '):'')+'.';
  return '<section class="gd-estante-sec" aria-labelledby="gd-estante-t">'+(sec?'<h3 class="gd-sec" id="gd-estante-t">Así se ve en la estantería</h3>':'<h2 class="gd-titulo" id="gd-estante-t">Así se ve en la estantería</h2>')+'<p class="gd-sub">El mismo libro, cerrado y de lado, con tus marcas pegadas en el lomo.</p>'
    +'<div class="gd-estante" role="img" aria-label="'+esc(desc)+'"'+(n>6?' data-gdmuchas':'')+' style="--gd-fh:'+Math.max(220,96+n*(n>6?21:28))+'px"><div class="gd-fila-libros" aria-hidden="true">'+FA.map(falso).join('')
    +'<div class="gd-tomo"><div class="gd-t-lomo"><p class="gd-t-tit">'+esc(gdNombreLibro(f))+'</p>'+(ms.map((m,i)=>'<span class="gd-t-peg" style="--gd-c:'+gdCol(m.c)+';--gd-r:'+[-1.5,1,-.5,1.5,0,-1,.8][i%7]+'deg">'+gdSvg('g-'+m.g)+'<span>'+esc(m.n)+'</span></span>').join('')||'<span class="gd-t-nada">Sin marcas</span>')+'</div>'
    +'<div class="gd-t-tapa"><span class="gd-correa"><span class="gd-hebilla"></span></span></div></div>'+FB.map(falso).join('')+'</div><div class="gd-tabla-estante"></div></div></section>';
}
/* tras paginar la vista Marcas: el estante usa el alto que quede en su página (si no llega a 150 px, pasa entero a la siguiente) y las
   marcas que no caben en el lomo se resumen en una pegatina «+N» (la descripción accesible las nombra todas) */
export {GD,GD_GAP,GD_CINTAS,GD_NOTAS,GD_ICO,GD_NOMBL,GD_ICOBL,gdSprite,gdSvg,gdAncho,gdAviso,gdFecha,gdFechaLarga,gdMes,gdPo,gdParrafos,gdFmTexto,gdTramos,gdFmHoy,gdD,gdE,gdBlConAlgo,gdFirma,gdBorrPersiste,gdM,gdUsos,gdCol,gdEsSesion,gdTexto,gdOrdenadas,gdFiltradas,gdTareas,gdTot,gdPend,gdSello,gdSellos,gdNombreLibro,gdEsDueno,gdPuede,gdT,gdGuardaYa,gdGuarda,gdSale,gdRuta,gdAvisoNuevas,diaSesAlLlegar,gdCierra,gdAbreEntrada,gdClavePg,gdPinta,gdTrasPintar,gdPagina,gdRepag,gdPagerHTML,gdSolapasHTML,gdPintaSolapas,gdSolapasMide,gdIndiceHTML,gdSesAvisoHTML,gdFilaHTML,gdPortadillaHTML,gdMovNav,gdEntradaHTML,gdFsum,gdBlAcc,gdBloqueHTML,gdImpresoHTML,gdFechaCorta,gdPendGrupo,gdPendTareasHTML,gdPendComprasHTML,gdEstanteHTML};
