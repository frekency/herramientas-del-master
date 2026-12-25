/* ===== «Anteriormente en…» (SOLO la app de escritorio; la pide js/nucleo/arranque.js con cargaSoloApp('anteriormente',{css:true})) =====
   La apertura de la sesión: un minuto largo en la mesa con lo que pasó, sus imágenes y el mapa con el camino recorrido. Se abre desde el panel de ventanas de mesa y la paleta de comandos.
   Sale SOLO de lo publicado: cada nota pasa por scPub (lo mismo que recibe un jugador) y los fragmentos «:::para …» se quitan, porque la mesa la ven todos. La ruta se calcula con los
   lugares, las chinchetas y las escenas que ellos conocen, nunca con las del máster. El guion lo propone el núcleo (anteriormente-core.js); aquí se repasa, se ve y se pone.
   No es una escena guardada ni la toca: mientras dura se mandan pasos sueltos a la ventana y, al acabar o al pararlo, vuelve lo que hubiera. El guion no se guarda. */
import {esc,ic} from '../nucleo/utilidades-iniciales.js';
import {esJug} from '../nucleo/jugador.js';
import {CP,cpFlush,cpGet,cpLoad,cpName} from '../campana/campana-datos.js';
import {_set_cpLoaded,cpLoaded} from '../campana/campana.js';
import {nombreCampVisible,scPub,scPubCtx} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {toast} from '../combate/combate.js';
import {mesaEst,mesaPanelRender,mesaTelon,mesaVent,msNotaPublica} from '../mesa/mesa-estudio.js';
import {mesaAbre,mesaEnvia,mesaUltimo} from '../mesa/mesa-envio.js';
import {duraPaso,encuadre,guion,total} from './anteriormente-core.js';

const IMG=/^data:image\/(png|jpeg|webp);base64,/;
const buena=s=>typeof s==='string'&&IMG.test(s)?s:'';
const plano=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const abiertas=()=>mesaEst.abiertas||[];

/* ---------- lo publicado ---------- */
const mapaPublico=i=>i&&i.tipo==='lugar'&&(i.visibilidad!=='dm'||i.campos.vermapa)?buena(i.mapa):'';
function publicado(){
  if(!cpLoaded){cpLoad();_set_cpLoaded(true);}cpFlush();
  const ctx=scPubCtx(CP),pubs=[],ses=[];
  for(const i of CP){
    if(String(i.id).startsWith('pub_'))continue;const p=scPub(i,ctx);if(!p)continue;
    const ini=i.tipo==='sesion'?+i.campos.inicio||0:0,x={...p,id:i.id,ini};if(i.tipo==='sesion')x.publico=CronicaDatos.componer(p.publico,{});
    pubs.push(x);if(i.tipo==='sesion'&&p.estado==='jugada')ses.push({...x,num:true,escenas:(p.escenas||[]).filter(e=>e.ok&&e.lugar)});
  }
  const imgs=[];   // las imágenes que ya pueden ver: de una nota publicada, la suya
  for(const i of CP){if(String(i.id).startsWith('pub_')||i.tipo==='sesion'||i.tipo==='evento')continue;if(!buena(i.img))continue;const n=msNotaPublica(i);if(n&&n.img)imgs.push({nid:i.id,n:cpName(i),tipo:i.tipo});}
  return {caps:CronicaDatos.libro(pubs,{}).caps,imgs,ses};
}
/* el camino del grupo sobre el mapa principal, con lo que conocen los jugadores: {l: el lugar del mapa, P:[{x, y (%), n}]} con dos paradas o más, o null */
function ruta(ses){
  const L=CP.filter(i=>i.tipo==='lugar'&&!String(i.id).startsWith('pub_')&&Notas.lugarConocido(i)),conMapa=L.filter(mapaPublico);if(!conMapa.length)return null;
  const pines=new Map(conMapa.map(l=>[l.id,new Map(Notas.pinesConocidos(CP,l).map(q=>[(Notas.lugarDePin(CP,q)||{}).id,q]))]));
  const pr=conMapa.find(l=>l.campos.principal)||conMapa.slice().sort((a,b)=>pines.get(b.id).size-pines.get(a.id).size)[0],Q=pines.get(pr.id);
  const nom=new Map();for(const l of L){const k=plano(cpName(l));if(k&&!nom.has(k))nom.set(k,l.id);}
  const cae=id=>{const vis=new Set();for(let l=L.find(x=>x.id===id);l&&!vis.has(l.id);l=Notas.lugarPadreConocido(CP,l)){vis.add(l.id);if(Q.has(l.id))return {...Q.get(l.id),n:cpName(l)};}return null;};
  const v=Notas.viaje(ses,{lugar:t=>{const s=String(t||'').trim();if(s===Notas.LUGAR_X)return {oculto:true};const id=nom.get(plano(s));return id?{id}:null;}}),P=[];
  for(const s of v.ses)for(const p of s.paradas){const q=p.oculto?null:cae(p.lugar);if(q&&!(P.length&&P[P.length-1].x===q.x&&P[P.length-1].y===q.y))P.push({x:+q.x,y:+q.y,n:q.n});}
  return P.length>1?{l:pr.id,P:P.slice(-14)}:null;
}
/* la imagen del trozo de mapa por el que han andado y las paradas en % de ese trozo */
async function pasoRuta(r){
  const im=new Image();im.src=mapaPublico(cpGet(r.l));try{await im.decode();}catch{return null;}
  const w=im.naturalWidth,h=im.naturalHeight,E=encuadre(r.P.map(p=>({x:p.x/100*w,y:p.y/100*h})),w,h),k=Math.min(1,1920/E.w),cv=document.createElement('canvas');
  cv.width=Math.round(E.w*k);cv.height=Math.round(E.h*k);cv.getContext('2d').drawImage(im,E.x,E.y,E.w,E.h,0,0,cv.width,cv.height);
  return {src:cv.toDataURL('image/webp',.86),pts:r.P.map(p=>[(p.x/100*w-E.x)/E.w*100,(p.y/100*h-E.y)/E.h*100,p.n])};
}

/* ---------- el diálogo ---------- */
let D=null;   // {d, P: los pasos, R: la ruta, imgs, i: el que se ve (-1: parado), n: la ventana (0: solo aquí), antes, t, pausa, marco}
const imagen=nid=>{const i=nid&&cpGet(nid);return i?buena(i.img)||mapaPublico(i):'';};
const seg=ms=>{const s=Math.round(ms/1000);return s<60?s+' s':Math.floor(s/60)+' min '+(s%60?s%60+' s':'');};
const MOV=['acercar','izq','der'];
async function escena(p,i){
  const c={tipo:'relato',id:'relato',x:0,y:0,w:100,h:100,visible:true,op:1,cab:p.cab,t:p.t,gr:p.k==='titulo'||p.k==='cierre',mov:MOV[i%3],src:imagen(p.nid),ms:duraPaso(p)};
  if(p.k==='ruta'){const r=await pasoRuta(D.R);if(r)Object.assign(c,r,{mov:''});}
  return {tipo:'escena',nombre:'anteriormente-'+i,fondo:'#0b0807',fondo2:'',ang:180,fsrc:'',fajuste:'cubrir',aspecto:'auto',fundido:1100,capas:[c]};   // cada paso, otro nombre: así funde con el anterior
}
async function ensena(i){
  if(!D)return;const X=D,p=X.P[i];clearTimeout(X.t);
  if(!p){para();return;}
  X.i=i;const k=X.k=(X.k||0)+1,e=await escena(p,i);if(D!==X||X.k!==k)return;   // cerrado o cambiado mientras se preparaba el mapa
  if(X.marco&&X.listo)X.marco.contentWindow.postMessage(e,location.origin);
  if(X.n)mesaEnvia({...e,ventana:X.n});
  X.fin=Date.now()+duraPaso(p);X.queda=0;if(X.pausa)X.queda=duraPaso(p);else X.t=setTimeout(()=>ensena(i+1),duraPaso(p));
  pintaMandos();
}
function para(){
  if(!D||D.i<0)return;clearTimeout(D.t);D.k=(D.k||0)+1;D.i=-1;D.pausa=false;
  if(D.n&&abiertas().includes(D.n))mesaEnvia({...(D.antes||{tipo:'limpiar'}),...(D.antes&&D.antes.tipo==='escena'?{fundido:1100}:{}),ventana:D.n});   // vuelve lo que había
  D.n=0;D.antes=null;if(D.marco&&D.listo)D.marco.contentWindow.postMessage({tipo:'limpiar'},location.origin);
  pintaMandos();
}
function pausa(){
  if(!D||D.i<0)return;D.pausa=!D.pausa;
  if(D.pausa){clearTimeout(D.t);D.queda=Math.max(800,D.fin-Date.now());}else{const i=D.i;D.fin=Date.now()+D.queda;D.t=setTimeout(()=>ensena(i+1),D.queda);}
  pintaMandos();
}
function pon(n){
  if(!D.P.length)return;
  if(n){if(!abiertas().includes(n)){toast('Abre antes una ventana de mesa',4000);return;}const u=mesaUltimo(n).mesa;D.antes=u?{...u}:null;if(mesaVent(n).telon)mesaTelon(n);}
  D.n=n;D.pausa=false;ensena(0);
}
function pintaMandos(){
  if(!D)return;const A=abiertas(),va=D.i>=0,b=(a,t,x='',cls='')=>'<button type="button" class="btn '+cls+'" data-an="'+a+'"'+x+'>'+t+'</button>';
  D.d.querySelector('.an-tot').textContent=va?(D.i+1)+' de '+D.P.length+(D.n?' · en la ventana '+D.n:' · solo aquí'):D.P.length?'Dura '+seg(total(D.P)):'';
  D.d.querySelector('.an-man').innerHTML=va?b('ant','← Anterior',D.i?'':' disabled')+b('pausa',D.pausa?'Seguir':'Pausa',' aria-pressed="'+D.pausa+'"')+b('sig',D.i===D.P.length-1?'Terminar':'Siguiente →','','primary')+(D.i<D.P.length-1?b('para','Parar'):'')
    :(D.P.length?b('ver','Verlo aquí'):'')+(A.length?A.map(k=>b('mesa',A.length>1?'Poner en la ventana '+k:'Poner en la mesa',' data-n="'+k+'"','primary')).join(''):D.P.length?b('abre','Abrir una ventana de mesa'):'');
  D.d.querySelector('.an-ver').hidden=!va;
  D.d.querySelectorAll('.an-li').forEach((l,i)=>l.classList.toggle('on',i===D.i));
  D.d.querySelector('.an-lista').inert=va;
  if(va){const l=D.d.querySelectorAll('.an-li')[D.i];if(l)l.scrollIntoView({block:'nearest'});}
}
const NOM={titulo:'Título',ruta:'Mapa con el camino',cierre:'Cierre'};
function pintaLista(){
  const op=nid=>'<option value="">Sin imagen</option>'+D.fondos.map(i=>'<option value="'+esc(i.nid)+'"'+(i.nid===nid?' selected':'')+'>'+esc(i.n)+'</option>').join('');
  D.d.querySelector('.an-lista').innerHTML=D.P.length?D.P.map((p,i)=>'<li class="an-li" data-i="'+i+'"><div class="an-mini">'+(p.k==='ruta'?ic('compass'):imagen(p.nid)?'<img alt="" src="'+esc(imagen(p.nid))+'">':'')+'</div><div class="an-c"><small class="noi18n">'+esc(NOM[p.k]||p.cab)+'</small>'
    +(p.k==='ruta'?'<p class="noi18n">'+esc(D.R.P.map(x=>x.n).join(' → '))+'</p>':'<textarea class="noi18n" data-an-t rows="'+(p.k==='texto'?3:1)+'" maxlength="'+(p.k==='texto'?400:80)+'" aria-label="Texto del paso '+(i+1)+'">'+esc(p.t)+'</textarea><select data-an-i aria-label="Imagen del paso '+(i+1)+'">'+op(p.nid)+'</select>')
    +'</div><button type="button" class="btn ghost sm" data-an="quita" aria-label="Quitar el paso '+(i+1)+'">✕</button></li>').join('')
    :'<li class="an-nada">Todavía no hay ninguna sesión publicada. Cuando una sesión jugada tenga «Resumen para los jugadores», aquí saldrá su resumen.</li>';
  pintaMandos();
}
function cierra(){if(!D)return;const X=D;para();clearTimeout(X.t);D=null;try{X.d.close();}catch{}X.d.remove();}
function abre(){
  if(esJug()||D)return;
  const {caps,imgs,ses}=publicado(),R=ruta(ses),mapas=CP.filter(i=>!String(i.id).startsWith('pub_')&&mapaPublico(i)&&!imgs.some(x=>x.nid===i.id)).map(i=>({nid:i.id,n:cpName(i)+' (mapa)'}));
  const P=guion({campana:nombreCampVisible(),caps,imgs,fondo:R?R.l:mapas[0]?mapas[0].nid:'',ruta:!!R});
  const d=document.createElement('dialog');d.className='ask an-dlg';d.setAttribute('aria-labelledby','an-t');
  d.innerHTML='<header><h2 id="an-t">Anteriormente en…</h2><span class="an-tot" role="status"></span><button type="button" class="btn ghost" data-an="x" aria-label="Cerrar">✕</button></header>'
    +'<p class="pcsub">Solo con lo que ya has publicado. Retoca o quita lo que quieras antes de ponerlo: no cambia nada de la campaña.</p>'
    +'<div class="an-ver" hidden><iframe title="Lo que ven los jugadores" tabindex="-1"></iframe></div><ol class="an-lista"></ol><div class="inline an-man"></div>';
  document.body.append(d);D={d,P,R,fondos:[...imgs,...mapas].sort((a,b)=>a.n.localeCompare(b.n,'es')),i:-1,n:0,pausa:false,marco:d.querySelector('iframe'),listo:false};
  const X=D;
  const msg=e=>{if(X.marco&&e.source===X.marco.contentWindow&&e.data&&e.data.mesaListo){X.listo=true;}};addEventListener('message',msg);
  d.addEventListener('click',e=>{const b=e.target.closest('[data-an]');if(!b)return;const a=b.dataset.an;
    if(a==='x')cierra();else if(a==='ver')pon(0);else if(a==='mesa')pon(+b.dataset.n);else if(a==='para')para();else if(a==='pausa')pausa();
    else if(a==='ant')ensena(Math.max(0,D.i-1));else if(a==='sig')ensena(D.i+1);
    else if(a==='abre'){mesaAbre(1);const t0=Date.now(),t=setInterval(()=>{if(D!==X||Date.now()-t0>8000||abiertas().length){clearInterval(t);if(D===X&&X.i<0)pintaMandos();}},250);}
    else if(a==='quita'){D.P.splice(+b.closest('.an-li').dataset.i,1);if(!D.P.some(p=>p.k==='texto'||p.k==='ruta'))D.P=[];pintaLista();}});
  d.addEventListener('input',e=>{const li=e.target.closest('.an-li');if(!li||!e.target.matches('[data-an-t]'))return;D.P[+li.dataset.i].t=e.target.value;pintaMandos();});
  d.addEventListener('change',e=>{const li=e.target.closest('.an-li');if(!li||!e.target.matches('[data-an-i]'))return;D.P[+li.dataset.i].nid=e.target.value;const s=imagen(e.target.value);li.querySelector('.an-mini').innerHTML=s?'<img alt="" src="'+esc(s)+'">':'';});
  d.addEventListener('cancel',e=>{e.preventDefault();if(D&&D.i>=0)para();else cierra();});   // Esc: primero lo para; otra vez, cierra
  d.addEventListener('close',()=>{removeEventListener('message',msg);cierra();});
  X.marco.src='mesa.html';d.showModal();pintaLista();
}
function inicia(){
  if(!window.__AppShell||!window.__AppShell.mesa||window.__Anteriormente)return;
  window.__Anteriormente={abre,panel:()=>esJug()?'':'<div class="mpbtns"><button type="button" class="btn sm" data-mp="anteriormente">Anteriormente en…</button></div>'};mesaPanelRender();
}
export {inicia,abre,publicado,ruta};
