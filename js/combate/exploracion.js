import './monturas-mapa.js';   // cadena de evaluación (js/main.js): va tras él
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import {save,state} from './estado-combate.js';
import {commit,esAliada,esPer,ganchos,isPC,log,toast} from './combate.js';
import {cbIr,cbPag,render} from './combate-render.js';
import {mtD,mtEnfocar,mtLog,mtMenuAbre,mtMesaAjusta,mtMesaOk,mtNombre,mtTam} from './mapas-tacticos.js';
import {mpImagenLista,mpMesaMostrar,mpPonerPlantilla,mpPonFicha} from './mapa-tactico.js';
import {PARTY,PRESETS} from '../compendio/conjuros-datos.js';
import {addPC,loadEncounter} from '../campana/grupos-campana.js';
import {_set_cpDirty,CP,cpEscAb,cpEscKey,cpFlush,cpGet,cpName,cpSel} from '../campana/campana-datos.js';
import {cpImage,cpRenderDet} from '../campana/sesion-en-juego.js';
import {mesaEst,mesaTacDe,msCombate,msMapaDe} from '../mesa/mesa-estudio.js';
import {route} from '../compendio/compendio-rutas.js';
import {esJug} from '../nucleo/jugador.js';
/* ---------- La exploración, aparte del combate, y los mapas de las escenas (solo el máster) ----------
   #explorar y #combate son el mismo libro (main.wrap). Un mapa táctico marcado `explora` (MapasTacticos.modo) se ve en #explorar, sin turnos ni iniciativa, mientras no tenga un combate en
   marcha ni un final sin cerrar; los demás, en #combate. La ruta sigue al mapa en foco (`sincro`) y, al revés, ir a una ruta pone en foco un mapa de los suyos (`ruta`).
   ESCENAS: cada escena de una sesión lleva sus `mapas` (un lugar, una imagen de la Galería o una plantilla) y, por encuentro, dónde ocurre (`encm`; ver Notas.escs). Un mapa de escena abre
   siempre el mismo mapa táctico (`escena` en su pestaña). Al planificar se PREPARA (el grupo no se mueve); en la sesión en juego se EXPLORA (el grupo va a él).
   ENCUENTRO: en el mapa que se explora, sus enemigos entran en él; en otro, el grupo pasa allí y el mapa guarda `vuelta`. Al terminar, «Volver a la exploración» devuelve al grupo a las
   casillas que tenía (MapasTacticos.llevar). La ventana de mesa atada al mapa de exploración va y viene con el grupo. */
const ficha=id=>state.mapasTacticos.find(m=>m.id===id),modoDe=(id=state.mapaFoco)=>MapasTacticos.modo(state,id);
const app=()=>mtMesaOk();
let yendo=false,antes={},cajon=false;
const ultimo={};   // el último mapa visto en cada pantalla, para volver a él
/* ---------- la ruta y el mapa en foco ---------- */
const enRuta=()=>{const p=route().page;return p==='explorar'||p==='combate'?p:'';};
function sincro(){const p=enRuta();if(!yendo&&p&&!esJug()&&p!==modoDe())location.replace('#'+modoDe());}
const intacto=()=>!state.creatures.length&&!state.active&&!state.summary&&!state.mapa&&!esPer()&&!(state.huidas||[]).length;
const lleno=()=>{if(state.mapasTacticos.length<MapasTacticos.MAX_MAPAS)return false;toast(`Ya hay ${state.mapasTacticos.length} mapas tácticos, que es el máximo: cierra alguno`,6000);return true;};
/* pone en foco un mapa de esa pantalla: el de un combate en marcha, el último que se vio o el más reciente. Si no hay ninguno, el que está en foco si sigue vacío, o uno nuevo */
function cambia(p){
  const L=state.mapasTacticos.map(m=>m.id).filter(id=>modoDe(id)===p),id=(p==='combate'&&L.find(x=>mtD(x).active))||(L.includes(ultimo[p])?ultimo[p]:L[L.length-1]);
  if(id)return mtEnfocar(id);
  if(intacto()){MapasTacticos.explorar(state,state.mapaFoco,p==='explorar');save();render();return true;}
  if(lleno())return false;
  return mtEnfocar(MapasTacticos.crear(state,{explora:p==='explorar'}).id);
}
function asegura(p){if(esJug()||modoDe()===p)return true;yendo=true;try{return cambia(p);}finally{yendo=false;}}
function ruta(p){if(!asegura(p))location.replace('#'+modoDe());}   // la llama showView
const ir=()=>{cbIr(mtD(state.mapaFoco).mapa||modoDe()==='explorar'?'mapa':'iniciativa');location.hash='#'+modoDe();};
/* ---------- quién va de un mapa a otro ---------- */
const delGrupo=c=>isPC(c)||((esAliada(c)||c.mnt)&&c.hp>0);
/* mueve el grupo a `hasta` dentro de un commit: los personajes que haya en otros mapas sin combate (o solo en `desde`), sus aliados de `desde` y, si faltan, los del grupo de la campaña */
function mueveGrupo(hasta,desde){
  for(const m of state.mapasTacticos){
    if(m.id===hasta||m.tipo==='persecucion'||mtD(m.id).active||(desde&&m.id!==desde))continue;
    const cs=mtD(m.id).creatures.filter(m.id===desde?delGrupo:isPC);if(!cs.length)continue;
    if(MapasTacticos.llevar(state,{desde:m.id,hasta,ids:cs.map(c=>c.id),tamDe:mtTam}).ok)for(const c of cs){mtLog(m.id,`${c.name} pasa a «${mtNombre(hasta)}»`);mtLog(hasta,`${c.name} llega desde «${mtNombre(m.id)}»`);}
  }
}
// los del grupo que no están en ningún mapa: addPC los mete en el que está en foco
function entranNuevos(){
  const n=[];for(const p of PARTY)if(addPC(p))n.push(state.creatures[state.creatures.length-1].id);
  if(n.length&&state.mapa)MapasTacticos.autoColocar(state,state.mapaFoco,mtTam,n,(state.creatures.find(c=>isPC(c)&&c.pos)||{}).pos);
}
const faltan=()=>{const aqui=state.mapaFoco,en=new Set();let n=0;for(const {mapa,criatura:c} of MapasTacticos.criaturas(state)){if(c.pcId)en.add(c.pcId);if(mapa!==aqui&&isPC(c)&&!mtD(mapa).active)n++;}return n+PARTY.filter(p=>!en.has(p.id)).length;};
const traerGrupo=lbl=>commit(()=>{mueveGrupo(state.mapaFoco);entranNuevos();},lbl||'Traer al grupo');
/* la mesa: si el mapa del que se sale está atado a una ventana, la ventana pasa al mapa al que se va (en la 1, si sigue al foco, ya va sola) */
function pasaMesa(de,a){
  const m=ficha(de);if(!app()||!m||m.mesa!=='fija'||!mtD(a).mapa)return;
  const n=m.ventana,puesta=(mesaTacDe(de)||{}).n===n;
  mtMesaAjusta(de,'sigue');if(mtMesaAjusta(a,'fija',n).ok&&puesta)mpMesaMostrar(a);
}
/* ---------- los mapas de una escena ---------- */
const escenaDe=(s,e)=>{const it=cpGet(s),sc=it&&it.tipo==='sesion'&&(it.campos.escenas||[]).find(x=>x.id===e);return sc?{it,sc}:null;};
const mapaNom=m=>m.plant?(PlantillasMapa.de(m.plant)||{n:'Plantilla'}).n:(i=>i?cpName(i):'Mapa borrado')(cpGet(m.nid));
const mapaImg=m=>{if(m.plant)return PlantillasMapa.mini(m.plant)||'';const i=cpGet(m.nid);return i?i.mapa||i.img||'':'';};
const abierto=(s,e,ref)=>state.mapasTacticos.find(m=>m.escena&&m.escena.s===s&&m.escena.e===e&&(ref.m?m.escena.m===ref.m:m.escena.enc===ref.enc))||null;
/* el mapa táctico de ese mapa de la escena: el que ya hay o uno nuevo, con su imagen. No cambia el foco. Devuelve su id o null (con su aviso) */
async function tactico(s,e,mid,explora){
  const x=escenaDe(s,e),mp=x&&(x.sc.mapas||[]).find(m=>m.id===mid);if(!mp){toast('Ese mapa ya no está en la escena');return null;}
  const ya=abierto(s,e,{m:mid});
  if(ya){if(explora&&!ya.explora&&modoDe(ya.id)==='combate'&&!mtD(ya.id).active&&!mtD(ya.id).summary)commit(()=>{MapasTacticos.explorar(state,ya.id);},`Explorar «${ya.nombre}»`);return ya.id;}
  if(lleno())return null;
  const q=mp.plant?null:await mpImagenLista({nid:mp.nid,url:null});if(!mp.plant&&!q)return null;
  let id='';const n=mapaNom(mp);
  commit(()=>{const r=MapasTacticos.crear(state,{nombre:n,explora,escena:{s,e,m:mid}});if(!r.ok)return;id=r.id;if(q)MapasTacticos.ponerMapa(state,id,q);},`Abrir el mapa «${n}»`);
  if(id&&mp.plant)mpPonerPlantilla(mp.plant,id);
  return id||null;
}
let ocupado=false;   // un doble clic no abre dos veces lo mismo
const unaVez=f=>async(...a)=>{if(ocupado||esJug())return;ocupado=true;try{await f(...a);}finally{ocupado=false;}};
const explora=unaVez(async(s,e,mid,juega)=>{
  const id=await tactico(s,e,mid,true);if(!id)return;
  mtEnfocar(id);if(juega&&modoDe()==='explorar'&&faltan())traerGrupo('El grupo llega al mapa');
  ir();
});
const aMesa=unaVez(async(s,e,mid,n)=>{
  const id=await tactico(s,e,mid,true);if(!id)return;
  for(const m of state.mapasTacticos)if(m.id!==id&&m.mesa==='fija'&&m.ventana===n)mtMesaAjusta(m.id,'sigue');
  if(n===1){if(ficha(id).mesa==='fija')mtMesaAjusta(id,'sigue');mtEnfocar(id);}   // la 1 sigue al mapa en foco: el combate que salte después se verá en ella
  else mtMesaAjusta(id,'fija',n);
  if((mesaTacDe(id)||{}).n!==n)mpMesaMostrar(id);
});
function menuMesa(an,s,e,mid){
  const ab=mesaEst.abiertas||[],id=(abierto(s,e,{m:mid})||{}).id,en=id&&mesaTacDe(id);
  mtMenuAbre(an,'¿En qué ventana lo enseño?',[1,2,3,4,5,6,7,8].filter(n=>n===1||ab.includes(n)||n===Math.max(1,...ab)+1).map(n=>({t:`Ventana ${n}${ab.includes(n)?' (abierta)':' (se abre ahora)'}`,marcado:!!en&&en.n===n,fn:()=>aMesa(s,e,mid,n)})));
}
/* ---------- los encuentros de una escena ---------- */
const encuentro=unaVez(async(s,e,pid,juega)=>{
  const x=escenaDe(s,e),p=PRESETS.find(q=>q.id===pid);if(!x||!p){toast('Ese encuentro ya no está en la escena');return;}
  const M=x.sc.mapas||[],donde=(x.sc.encm||{})[pid]||'',conGrupo=id=>modoDe(id)==='explorar'&&mtD(id).creatures.some(isPC);
  const origen=conGrupo(state.mapaFoco)?state.mapaFoco:(state.mapasTacticos.find(m=>conGrupo(m.id))||{}).id||null;
  let id=null;
  if(donde&&donde!=='aparte')id=await tactico(s,e,donde,false);
  else if(!donde){   // «en el mapa que se esté explorando»: ese; al preparar, el de la escena
    id=juega&&origen||(state.mapasTacticos.find(m=>m.escena&&m.escena.s===s&&m.escena.e===e&&modoDe(m.id)==='explorar')||{}).id||(M.length?await tactico(s,e,M[0].id,true):'aparte');}
  if(donde==='aparte'||id==='aparte'){
    id=(abierto(s,e,{enc:pid})||{}).id;
    if(!id){if(lleno())return;commit(()=>{id=MapasTacticos.crear(state,{nombre:p.n,escena:{s,e,enc:pid}}).id;},`Combate «${p.n}»`);}
  }
  if(!id)return;
  if(juega&&!mtD(id).active){
    if(origen&&origen!==id)commit(()=>{mueveGrupo(id,origen);ficha(id).vuelta=origen;},`El grupo pasa a «${mtNombre(id)}»`);
    mtEnfocar(id);if(!state.creatures.some(isPC)&&faltan())traerGrupo('El grupo llega al mapa');
    if(origen&&origen!==id)pasaMesa(origen,id);
  }else mtEnfocar(id);
  if(state.creatures.some(c=>c.encDe===pid)){ir();toast(`Los enemigos de «${p.n}» ya están en este mapa`);return;}
  const con=!!state.mapa;
  loadEncounter(p,{replace:false,sinIni:con,marca:pid,fin:()=>{if(state.mapaFoco!==id)return;ir();toast(con?`«${p.n}»: coloca a los enemigos y pulsa «Iniciar combate». Hasta que tengan casilla, los jugadores no los ven`:`«${p.n}» cargado`,8000,true);}});
});
/* ---------- volver a la exploración ---------- */
const aDonde=()=>{const m=ficha(state.mapaFoco);if(!m||state.active||esPer())return null;if(m.vuelta&&ficha(m.vuelta))return {id:m.vuelta,otro:true};return m.explora&&state.summary?{id:m.id}:null;};
const rotulo=d=>d.otro?`Volver a explorar «${mtNombre(d.id)}»`:'Seguir explorando';
function vuelve(){
  const d=aDonde(),de=state.mapaFoco;if(!d)return;
  if(!d.otro){state.summary=null;save();render();ir();return;}
  commit(()=>{
    const hu=(state.huidas||[]).filter(isPC).map(c=>c.id);if(hu.length)MapasTacticos.reaparecer(state,{desde:de,ids:hu});
    const cs=state.creatures.filter(c=>isPC(c)||c.hp>0&&(esAliada(c)||c.mnt||(c.origen&&c.origen.id===d.id)));
    MapasTacticos.llevar(state,{desde:de,hasta:d.id,ids:cs.map(c=>c.id),tamDe:mtTam});
    log(`El grupo vuelve a «${mtNombre(d.id)}»`);delete ficha(de).vuelta;
  },`Volver a «${mtNombre(d.id)}»`);
  pasaMesa(de,d.id);mtEnfocar(d.id);ir();toast(`De vuelta en «${mtNombre(d.id)}», cada uno donde estaba`,6000);
}
ganchos.vuelta=()=>{const d=aDonde();return d?`<button type="button" class="btn primary" data-xe="vuelve">${esc(rotulo(d))}</button>`:'';};
ganchos.explorarNuevo=()=>{if(lleno())return;let id;commit(()=>{id=MapasTacticos.crear(state,{explora:true}).id;},'Otro mapa para explorar');mtEnfocar(id);};
/* ---------- pintar: la barra del mapa, la portada y el paso de una pantalla a otra ---------- */
const pon=(e,on)=>{if(e&&e.hidden===on)e.hidden=!on;};
function pinta(){
  const W=$('main.wrap'),id=state.mapaFoco,m=modoDe(),f=ficha(id);if(!W||esJug())return;
  ultimo[m]=id;W.dataset.modo=m;
  if(antes.modo&&antes.modo!==m&&(m==='explorar'||antes.id!==id))cbIr(m==='explorar'||state.mapa?'mapa':'iniciativa');   // empezar un combate en el mismo mapa no cambia de página
  if(antes.id===id&&antes.activo&&!state.active&&state.summary&&cbPag==='mapa'){cajon=true;mpPonFicha(true);}   // el final del combate, sobre el lado derecho del mapa
  else if(cajon&&!state.summary){cajon=false;mpPonFicha(false);}
  antes={id,modo:m,activo:!!state.active};
  const d=aDonde(),v=$('#xe-vuelve'),x=f&&f.escena&&escenaDe(f.escena.s,f.escena.e),exp=m==='explorar';
  pon(v,!!d);if(d&&v.textContent!==rotulo(d))v.textContent=rotulo(d);
  pon($('#xe-explora'),!exp&&!d&&!state.active&&!state.summary&&!esPer());
  pon($('#xe-grupo'),exp&&faltan()>0);
  pon($('#xe-encs'),exp&&!!x&&(x.sc.enc||[]).some(k=>PRESETS.some(p=>p.id===k)));
  {const e=$('#xe-escena');pon(e,!!x);if(x){const a=e.querySelector('a'),t=`${x.sc.t||'sin título'} · ${cpName(x.it)}`,h='#campana/sesion/'+encodeURIComponent(x.it.id);if(a.textContent!==t)a.textContent=t;if(a.getAttribute('href')!==h)a.setAttribute('href',h);}}
  sincro();
}
{const previo=ganchos.pinta;ganchos.pinta=()=>{if(previo)previo();try{pinta();}catch(e){console.warn('exploración',e);}};}
/* la portada (página derecha) de un mapa de exploración vacío: los mapas de las escenas de la sesión en curso o de la próxima */
function sesionDe(){const L=CP.filter(i=>i.tipo==='sesion'&&(i.campos.escenas||[]).some(e=>(e.mapas||[]).length));return L.find(i=>i.campos.estado==='en curso')||L.find(i=>i.campos.estado==='en pausa')||L.filter(i=>(i.campos.estado||'planeada')==='planeada').sort((a,b)=>(a.campos.fecha||'9').localeCompare(b.campos.fecha||'9'))[0]||null;}
ganchos.libro=exp=>{
  const c=$('#xe-mapas'),h2=$('main.wrap .listhead h2');if(!c)return;
  {const t=exp?'Presentes':'Orden de iniciativa';if(h2&&h2.textContent!==t)h2.textContent=t;}
  {const l=$('main.wrap .cb-lomo span'),t=exp?'Exploración':'Combate';if(l&&l.textContent!==t)l.textContent=t;}
  {const u=$('main.wrap .cb-portada use'),i=exp?'#i-map':'#i-sword';if(u&&u.getAttribute('href')!==i)u.setAttribute('href',i);}
  if(!exp){c.hidden=true;return;}
  $('#cbpenc').hidden=true;$('#cbplema').textContent='Sin turnos ni iniciativa';
  const it=state.mapa?null:sesionDe();
  $('#cbptxt').textContent=state.mapa?'Mueve al grupo, descubre la niebla y, cuando salte un combate, inícialo con quien esté.':it?'Elige el mapa a la izquierda o abre uno de los que has preparado:':'Elige el mapa a la izquierda. También puedes dejarlo enlazado al planificar la sesión, en la escena donde se usa.';
  const h=it?`<p class="cb-lema noi18n">${esc(cpName(it))}</p>`+it.campos.escenas.map(e=>e.id&&(e.mapas||[]).map(m=>botonMapa(it,e,m)).join('')||'').join(''):'';
  c.hidden=!h;if(c._h!==h){c._h=h;c.innerHTML=h;}
};
const datos=(it,e,m)=>`data-s="${esc(it.id)}" data-e="${esc(e.id||'')}" data-m="${esc(m.id)}"`;
const mini=m=>{const s=mapaImg(m);return s?`<img class="xe-mini" src="${esc(s)}" alt="" loading="lazy">`:'<span class="xe-mini" aria-hidden="true"></span>';};
const botonMapa=(it,e,m)=>`<button type="button" class="btn xe-abre" data-xe="explora-escena" data-juega="${it.campos.estado==='en curso'?1:''}" ${datos(it,e,m)}>${mini(m)}<span class="noi18n"><b>${esc(mapaNom(m))}</b><small>${esc(e.t||'')}</small></span></button>`;
/* ---------- en la planificación: los mapas de la escena y dónde ocurre cada encuentro ---------- */
const filaMapa=(it,e,m,juega)=>`<span class="cpencn xe-nom">${mini(m)}<b class="noi18n">${esc(mapaNom(m))}</b></span><button type="button" class="btn sm" data-xe="explora-escena" data-juega="${juega?1:''}" ${datos(it,e,m)} title="${juega?'Abre el mapa y lleva allí al grupo, sin turnos ni iniciativa':'Abre el mapa para prepararlo (niebla, criaturas…): el grupo no se mueve'}">${juega?'Explorar':'Preparar'}</button>${app()?`<button type="button" class="btn sm" data-xe="mesa" ${datos(it,e,m)} aria-haspopup="dialog" title="Lo enseña a los jugadores en la ventana de mesa que elijas">En la mesa…</button>`:''}`;
function escMapas(it,e,n){
  const M=e.mapas||[],usa=new Set(M.map(m=>m.nid||m.plant)),lu=e.lugar&&Notas.porNombre(CP.filter(i=>i.tipo==='lugar'),e.lugar);
  const op=i=>`<option value="${esc(i.id)}">${esc(cpName(i))}</option>`,gr=(t,h)=>h?`<optgroup label="${t}">${h}</optgroup>`:'',orden=(a,b)=>cpName(a).localeCompare(cpName(b),'es'),vale=i=>!i.id.startsWith('pub_')&&!usa.has(i.id);
  const suyo=lu&&lu.mapa&&vale(lu)?lu:null,lug=CP.filter(i=>i.tipo==='lugar'&&i.mapa&&vale(i)&&i!==suyo).sort(orden),gal=CP.filter(i=>i.tipo==='handout'&&vale(i)&&msMapaDe(i,true)).sort(orden);
  return `<div class="escenc xe-esc"><h5>Mapas</h5>${M.map((m,j)=>`<div class="cprow cpenc">${filaMapa(it,e,m,false)}<button type="button" class="btn sm ghost" data-xe="quita" data-i="${n}" data-j="${j}" aria-label="Quitar el mapa ${esc(mapaNom(m))} de la escena">✕</button></div>`).join('')}
    <select data-xemapa="${n}" aria-label="Añadir un mapa a la escena"><option value="">Añadir un mapa…</option>${gr('El lugar de la escena',suyo?op(suyo):'')}${gr('Lugares con mapa',lug.map(op).join(''))}${gr('Mapas de la Galería',gal.map(op).join(''))}${gr('Mapas de la app',PlantillasMapa.LISTA.filter(p=>!usa.has(p.id)).map(p=>`<option value="plant:${p.id}">${esc(p.n)}</option>`).join(''))}<option value="subir">Subir una imagen…</option></select></div>`;
}
const LIBRE='En el mapa que se explora';
function escDonde(e,pid,n){
  const M=e.mapas||[];if(!M.length)return '';
  const v=(e.encm||{})[pid]||'';
  return `<label class="xe-donde">Ocurre <select data-xedonde="${n}:${esc(pid)}"><option value="">${LIBRE.toLowerCase()}</option>${M.map(m=>`<option value="${esc(m.id)}"${v===m.id?' selected':''}>en «${esc(mapaNom(m))}»</option>`).join('')}<option value="aparte"${v==='aparte'?' selected':''}>aparte, sin mapa</option></select></label>`;
}
// los desplegables de arriba (los llama el `change` de la ficha de la sesión): true si han cambiado la escena
function escCambia(t,it){
  const E=it.campos.escenas||[];
  if(t.dataset.xedonde){const [n,p]=t.dataset.xedonde.split(':'),e=E[+n];if(!e)return false;const o={...e.encm};if(t.value)o[p]=t.value;else delete o[p];if(Object.keys(o).length)e.encm=o;else delete e.encm;cpEscAb.add(cpEscKey(it,e));return true;}
  if(!t.dataset.xemapa||!t.value)return false;
  const e=E[+t.dataset.xemapa],v=t.value;if(!e)return false;
  cpEscAb.add(cpEscKey(it,e));
  if(v==='subir'){t.value='';subir(it,e);return false;}
  anade(e,v.startsWith('plant:')?{plant:v.slice(6)}:{nid:v});return true;
}
function anade(e,m){
  const i=m.nid&&cpGet(m.nid);
  if(i&&i.tipo==='lugar'&&!msCombate(i)){i.campos.combate=true;i.editado=Date.now();toast(`«${cpName(i)}» queda marcado como «Sirve como mapa de combate», para poder ponerle la cuadrícula`,6000);}
  const u=new Set((e.mapas||[]).map(x=>x.id));let k=1;while(u.has('m'+k))k++;
  (e.mapas=e.mapas||[]).push({id:'m'+k,...m});
}
function subir(it,e){
  const f=document.createElement('input');f.type='file';f.accept='image/png,image/jpeg,image/webp,image/gif,image/bmp';
  f.addEventListener('change',()=>{if(!f.files[0])return;const im=Notas.nuevo('handout',`Mapa de «${e.t||'la escena'}»`.slice(0,80));im.campos.doc='Mapa';
    cpImage(f.files[0],im,()=>{CP.push(im);anade(e,{nid:im.id});it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();toast('Imagen guardada también en la Galería de la campaña',5000);});});
  f.click();
}
/* ---------- en la sesión en juego ---------- */
const juegoMapas=(it,e)=>e.id&&(e.mapas||[]).length?`<div class="escenc xe-esc"><h4>Mapas</h4>${e.mapas.map(m=>`<div class="cprow cpenc">${filaMapa(it,e,m,true)}</div>`).join('')}</div>`:'';
const juegoDonde=(e,pid)=>{const v=(e.encm||{})[pid],m=v&&(e.mapas||[]).find(x=>x.id===v);return m?`en «${mapaNom(m)}»`:v==='aparte'?'aparte, sin mapa':(e.mapas||[]).length?LIBRE.toLowerCase():'';};
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-xe]');if(!b||esJug())return;
  const D=b.dataset,juega=!!D.juega;
  switch(D.xe){
    case 'vuelve':vuelve();break;
    case 'explora':commit(()=>{MapasTacticos.explorar(state,state.mapaFoco);},`Explorar «${mtNombre(state.mapaFoco)}»`);break;
    case 'grupo':traerGrupo();break;
    case 'explora-escena':explora(D.s,D.e,D.m,juega);break;
    case 'mesa':menuMesa(b,D.s,D.e,D.m);break;
    case 'encuentro':encuentro(D.s,D.e,D.p,juega);break;
    case 'encuentros':{const r=(ficha(state.mapaFoco)||{}).escena,x=r&&escenaDe(r.s,r.e);if(!x)break;
      mtMenuAbre(b,`Encuentros de «${x.sc.t||'la escena'}»`,(x.sc.enc||[]).map(k=>PRESETS.find(p=>p.id===k)).filter(Boolean).map(p=>({t:`${p.n} · ${juegoDonde(x.sc,p.id)}`,fn:()=>encuentro(r.s,r.e,p.id,true)})));break;}
    case 'quita':{const it=cpGet(cpSel),s=it&&(it.campos.escenas||[])[+D.i];if(!s||!s.mapas)break;const [m]=s.mapas.splice(+D.j,1);if(!s.mapas.length)delete s.mapas;
      if(m&&s.encm){for(const k of Object.keys(s.encm))if(s.encm[k]===m.id)delete s.encm[k];if(!Object.keys(s.encm).length)delete s.encm;}
      cpEscAb.add(cpEscKey(it,s));it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();break;}
  }
});
export {ruta as xeRuta,asegura as xeAsegura,explora as xeExplora,encuentro as xeEncuentro,vuelve as xeVuelve,aMesa as xeAMesa,escMapas as xeEscMapas,escDonde as xeEscDonde,escCambia as xeEscCambia,juegoMapas as xeJuegoMapas,juegoDonde as xeJuegoDonde};
