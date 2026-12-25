/* ===== El tomo de la campaña (SOLO la app de escritorio; la pide js/nucleo/arranque.js con cargaSoloApp('tomo',{css:true})) =====
   La campaña hecha libro, en un PDF para imprimir o regalar: crónica, mapas con el camino, el grupo, los PNJ, los lugares y las misiones. Se abre desde la paleta de comandos y desde las opciones
   de la campaña. Sale SOLO de lo publicado: lo mismo que lee un jugador (scPub), sin los fragmentos «:::para …», porque el tomo es de todos. El documento lo monta el núcleo (tomo-core.js) y lo
   convierte en PDF el proceso principal (desktop/tomo.js), en una ventana oculta sin JavaScript ni red. No se guarda nada en la cuenta.
   Con el mismo motor se sacan en PDF los libros sueltos (objetos «Libro»: un cancionero, unas memorias…): desde la ventana del libro, desde su ficha en el compendio y desde este diálogo. Cada uno
   va aparte y nunca dentro del tomo: lo que lleva escrito un personaje es suyo. */
import {esc} from '../nucleo/utilidades-iniciales.js';
import {esJug} from '../nucleo/jugador.js';
import {CP,cpGet,cpName} from '../campana/campana-datos.js';
import {nombreCampVisible,scCronica} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {toast} from '../combate/combate.js';
import {PJ,pjCargado,pjLoad,PJC} from '../personajes/personajes-motor.js';
import {pjCls} from '../personajes/personajes.js';
import {publicado,ruta} from './anteriormente.js';
import {compList} from '../compendio/compendio.js';
import {libro,TAM,tomo} from './tomo-core.js';

const A=window.__AppShell&&window.__AppShell.pdf;
const May=s=>s?s[0].toUpperCase()+s.slice(1):'';
const PARTES=[['heroes','El grupo'],['ruta','El camino recorrido'],['pnj','Quién es quién'],['lugares','Lugares'],['misiones','Misiones'],['mapas','Mapas que ya conocen']];
const dia=f=>{const d=new Date(f+'T12:00:00');return f&&!isNaN(d)?d.toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'}):'';};
async function mide(s){const i=new Image();i.src=s;try{await i.decode();return i.naturalWidth&&i.naturalHeight?{w:i.naturalWidth,h:i.naturalHeight}:null;}catch{return null;}}
const conocidos=()=>CP.filter(i=>i.tipo==='lugar'&&!String(i.id).startsWith('pub_')&&Notas.lugarConocido(i));
const conMapa=l=>typeof l.mapa==='string'&&l.mapa.startsWith('data:image/')&&(l.visibilidad!=='dm'||l.campos.vermapa);

/* todo lo publicado, con la forma que pide el núcleo */
async function datos(){
  const {caps,imgs,ses}=publicado(),M=scCronica(),H=window.Harptos,cu=(a,b)=>a?H.fmRango(a,b):'';
  const ev=e=>({n:e.nombre,cuando:cu(e.fecha,e.fin),t:e.publico}),deM=new Map((M.caps||[]).map(c=>[c.id,c]));
  const C=caps.map(c=>{const m=deM.get(c.id)||{};return {n:c.n,nombre:c.nombre,cuando:[cu(c.fm,c.fmFin),dia(c.fecha)].filter(Boolean).join(' · '),publico:c.publico,escenas:c.escenas,antes:(m.pausaEvs||[]).map(ev),evs:[...(m.evs||[]),...(m.escenas||[]).flatMap(x=>x.evs||[])].map(ev)};});
  if(!pjCargado)pjLoad();
  const heroes=PJC.filter(Boolean).map(f=>({n:f.nombre,sub:[f.especie,pjCls(f)].filter(Boolean).join(' · '),src:Ficha.retratoActual(f).img||Ficha.retratoActual(f).tok}));
  const R=ruta(ses);let rt=null,mapas=[];
  if(R){const l=cpGet(R.l),t=await mide(l.mapa);if(t)rt={src:l.mapa,...t,pts:R.P};}
  for(const l of conocidos().filter(conMapa)){const t=await mide(l.mapa);if(t)mapas.push({id:l.id,n:cpName(l),src:l.mapa,...t,pts:Notas.pinesConocidos(CP,l).map(p=>({x:+p.x,y:+p.y,n:p.l||''})).filter(p=>p.n)});}
  const con=imgs.map(i=>({...i,src:cpGet(i.nid).img})),im=id=>(con.find(i=>i.nid===id)||{}).src||'';
  const pub=conocidos().map(l=>({l,t:String(l.visibilidad==='dm'?l.campos.publico||'':l.texto||'').trim()})).filter(x=>x.t);
  const F=caps.map(c=>c.fecha).filter(Boolean).sort(),pr=mapas.find(m=>cpGet(m.id).campos.principal)||mapas[0];
  return {campana:nombreCampVisible()||'Nuestra campaña',fechas:F.length?[...new Set([dia(F[0]),dia(F[F.length-1])])].join(' – '):'',portada:pr?pr.src:'',caps:C,imgs:con,heroes,ruta:rt,mapas,
    trasfondo:(M.trasfondo||[]).map(ev),
    pnj:(M.pnj||[]).map(p=>({n:p.nombre,sub:May(p.estado),src:p.img||im(p.id),t:p.publico})),
    lugares:pub.map(({l,t})=>({n:cpName(l),sub:l.campos.clase||'',src:im(l.id),t})),
    misiones:(M.misiones||[]).map(m=>({n:m.nombre,sub:May(m.estado),t:m.publico,obj:m.objetivos}))};
}
/* los libros que llevan algo escrito: los de los personajes y los del compendio propio */
function sueltos(){
  if(!pjCargado)pjLoad();const R=[];
  for(const f of [...PJC,...PJ].filter(Boolean))for(const i of f.inventario||[]){const e=(f.libros||{})[i.id];if(e&&e.length)R.push({titulo:i.n,autor:f.nombre||'',ents:e});}
  for(const x of compList('objetos'))if(Array.isArray(x.pag)&&x.pag.length)R.push({titulo:x.n,autor:'',ents:x.pag});
  return R;
}
const htmlTam='<fieldset><legend>Tamaño</legend>'+Object.entries(TAM).map(([k,t],i)=>'<label class="chk"><input type="radio" name="to-tam" value="'+k+'"'+(i?'':' checked')+'> '+esc(t.n)+'</label>').join('')+'</fieldset>';
const htmlPie=ok=>'<p class="to-est" role="status"></p><div class="inline askrow"><button type="button" class="btn ghost" data-to="x">'+(ok?'Cancelar':'Cerrar')+'</button>'+(ok?'<button type="button" class="btn primary" data-to="ok">Guardar el PDF…</button>':'')+'</div>';
/* pide dónde guardarlo y lo compone; cierra el diálogo D si ha salido bien */
async function guarda(D,b,doc,nombre){
  const est=D.querySelector('.to-est'),B=[...D.querySelectorAll('[data-to]:not([data-to=x])')];for(const x of B)x.disabled=true;est.textContent='Componiendo las páginas…';
  let r=null;try{r=await A.guardar({...doc,nombre});}catch(err){console.warn('tomo',err);}
  for(const x of B)x.disabled=false;
  if(r&&r.ok){if(b.dataset.to==='ok')D.close();else est.textContent='';toast('PDF guardado: '+r.paginas+(r.paginas===1?' página':' páginas'),6000);}
  else est.textContent=r&&r.cancelado?'':r&&r.error==='abierto'?'No se ha podido guardar: ese PDF está abierto en otro programa. Ciérralo o elige otro nombre.':'No se ha podido crear el PDF. Vuelve a intentarlo.';
}
const tam=D=>D.querySelector('[name=to-tam]:checked').value;
/* un libro suelto: {titulo, autor, ents:[{t, x}]} */
function abreLibro(l){
  if(!A||d||!l||!(l.ents||[]).length)return;
  d=document.createElement('dialog');const D=d;D.className='ask to-dlg';D.setAttribute('aria-labelledby','to-t');document.body.append(D);
  D.innerHTML='<h2 id="to-t" class="noi18n">'+esc(l.titulo)+'</h2><p class="pcsub">'+(l.ents.length===1?'Una entrada':l.ents.length+' entradas, cada una en su página')+'. Lo que va en renglones cortos, como una canción, sale en verso.</p>'+htmlTam+htmlPie(true);
  D.addEventListener('close',()=>{D.remove();if(d===D)d=null;});
  D.addEventListener('click',e=>{const b=e.target.closest('[data-to]');if(!b)return;if(b.dataset.to==='x')D.close();else guarda(D,b,libro({...l,tam:tam(D)}),l.titulo);});
  D.showModal();
}
let d=null;
async function abre(){
  if(!A||esJug()||d)return;
  d=document.createElement('dialog');const D=d;D.className='ask to-dlg';D.setAttribute('aria-labelledby','to-t');document.body.append(D);
  D.addEventListener('close',()=>{D.remove();if(d===D)d=null;});
  D.innerHTML='<h2 id="to-t">El tomo de la campaña</h2><p class="pcsub">Preparando lo publicado…</p>';D.showModal();
  let o;try{o=await datos();}catch(e){console.warn('tomo',e);D.close();toast('No se ha podido preparar el tomo');return;}
  if(d!==D)return;
  const LS=sueltos(),htmlLS=LS.length?'<details class="to-ls"'+(o.caps.length?'':' open')+'><summary>Libros escritos ('+LS.length+')</summary><p class="pcsub">Cada uno sale en su propio PDF, con el tamaño elegido arriba.</p><ul>'+LS.map((l,i)=>'<li><span class="noi18n">'+esc(l.titulo)+(l.autor?' <small class="pcsub">'+esc(l.autor)+'</small>':'')+'</span><button type="button" class="btn sm" data-to="libro" data-i="'+i+'" aria-label="Guardar en PDF '+esc(l.titulo)+'">PDF…</button></li>').join('')+'</ul></details>':'';
  if(!o.caps.length){D.innerHTML='<h2 id="to-t">El tomo de la campaña</h2><p>Todavía no hay ninguna sesión publicada. Cuando una sesión jugada tenga «Resumen para los jugadores», será su primer capítulo.</p>'+(LS.length?htmlTam+htmlLS:'')+htmlPie(false);}
  else D.innerHTML='<h2 id="to-t">El tomo de la campaña</h2><p class="pcsub">'+(o.caps.length===1?'Un capítulo':o.caps.length+' capítulos')+' en un PDF para imprimir. Solo lleva lo que ya has publicado: ni tus notas ni los fragmentos reservados.</p>'
    +'<fieldset><legend>Además de la crónica</legend>'+PARTES.map(([k,n])=>{const c=k==='ruta'?+!!o.ruta:o[k].length;return '<label class="chk"><input type="checkbox" data-to-p="'+k+'"'+(c?' checked':' disabled')+'> '+esc(n)+(k==='ruta'?'':' <span class="pcsub">('+c+')</span>')+'</label>';}).join('')+'</fieldset>'
    +htmlTam+htmlLS+htmlPie(true);
  D.addEventListener('click',e=>{
    const b=e.target.closest('[data-to]');if(!b)return;if(b.dataset.to==='x'){D.close();return;}
    if(b.dataset.to==='libro'){const l=LS[+b.dataset.i];guarda(D,b,libro({...l,tam:tam(D)}),l.titulo);return;}
    const x={...o,tam:tam(D)};for(const c of D.querySelectorAll('[data-to-p]'))if(!c.checked)x[c.dataset.toP]=c.dataset.toP==='ruta'?null:[];
    guarda(D,b,tomo(x),x.campana);
  });
}
function inicia(){if(A&&!window.__Tomo)window.__Tomo={abre,libro:abreLibro};}
export {inicia,abre,abreLibro,datos};
