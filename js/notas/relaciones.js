import {esc} from '../nucleo/utilidades-iniciales.js';
import {CP} from '../campana/campana-datos.js';
import {PARTY} from '../compendio/conjuros-datos.js';
import {Indice} from '../nucleo/paleta-comandos.js';
import {PJ,PJC,pjCargado,pjLoad} from '../personajes/personajes-motor.js';
import {esJug,pjEsMio} from '../nucleo/jugador.js';
import {TY_ONE} from '../compendio/bestiario.js';
import {crearNotaDialogo} from './crear-nota.js';
/* ---------- relaciones entre notas, personajes y compendio (vale en la app y en la web) ----------
   Une las fuentes de datos con el núcleo puro (js/notas/relaciones-core.js): las notas de la campaña (CP), los personajes y el índice del compendio.
   El grafo se rehace solo cuando cambia algo (firma barata) y respeta el rol: el jugador solo ve lo público (las copias «pub_») y sus personajes.
   relBox(llave) pinta el panel «Relacionadas» de un elemento (lo que menciona, quién lo menciona y los [[enlaces]] por crear); relRefresca() lo
   actualiza donde esté pintado. Llaves: «nota:<id>», «pj:<id>» y «<apartado>:<slug>» del compendio. */
let G=null,firma='';const HREF=new Map();
function datos(){
  const jug=esJug();let pjs=[];
  try{if(!pjCargado)pjLoad();pjs=(jug?PJC.filter(pjEsMio):[...PJC,...PJ]).filter(f=>f&&f.id!=null&&f.nombre);}catch{}
  /* un jugador que aún solo tiene su tarjeta del grupo (sin ficha con ese nombre) también es un personaje con el que se relacionan las notas */
  if(!jug){const con=new Set(pjs.map(f=>Relaciones.fold(f.nombre)));for(const p of PARTY)if(p&&p.id&&p.n&&!p.ex&&!con.has(Relaciones.fold(p.n)))pjs.push({id:'tarjeta:'+p.id,nombre:p.n,tarjeta:true});}
  let comp=[];try{comp=Indice.lista().filter(e=>!jug||Indice.veJug(e));}catch{}
  const notas=jug?CP.filter(i=>String(i.id).startsWith('pub_')):CP;
  return {jug,pjs,comp,notas};
}
function relGrafo(){
  const d=datos(),f=[d.jug,d.notas.length,d.notas.reduce((a,i)=>a+(+i.editado||0)+String(i.nombre||'').length+String(i.texto||'').length,0),d.pjs.map(p=>p.id+':'+p.nombre).join('|'),d.comp.length].join('~');
  if(G&&f===firma)return G;
  const nodos=[...Relaciones.desdeNotas(d.notas),...Relaciones.desdePersonajes(d.pjs),...Relaciones.desdeCompendio(d.comp)];
  if(d.jug)for(const n of nodos)if(n.ambito==='nota')n.vis='jugadores';   // las copias «pub_» son públicas por definición
  HREF.clear();
  for(const i of d.notas)HREF.set('nota:'+i.id,Notas.href(i));
  for(const p of d.pjs)HREF.set('pj:'+p.id,p.tarjeta?'#jugadores':'#personajes/'+encodeURIComponent(p.id));
  for(const e of d.comp)HREF.set(e.ruta,e.href);
  G=Relaciones.construir(nodos,{rol:d.jug?'jugador':'dm'});firma=f;return G;
}
const etq=n=>n.ambito==='nota'?T(Notas.SING[n.tipo]||'Nota'):n.ambito==='pj'?T('Personaje'):T(TY_ONE[n.tipo]||n.tipo);
const relHref=key=>(relGrafo(),HREF.get(key)||'');
const relEtq=etq;
const VIA={corchete:'con [[ ]]',nombre:'por su nombre',campo:'en un campo',manual:'a mano',relacion:'en sus relaciones'};
const chip=x=>`<span class="relchip"><a class="wl rel rel-${esc(x.nodo.ambito)}" href="${esc(HREF.get(x.key)||'#')}" title="${esc(x.vias.map(v=>VIA[v]||v).join(', '))}">${esc(x.nodo.nombre)}</a> <small>${esc(etq(x.nodo))}${x.tipos&&x.tipos.length?' · '+esc(x.tipos.join(', ')):''}</small></span>`;
/* nombres propios del texto que aún no son nota (solo el máster; los que se descartan se olvidan al recargar) */
const IGN=new Set();
function candidatos(g,key){
  if(esJug()||!key.startsWith('nota:'))return [];
  const n=g.nodo(key);if(!n)return [];
  try{return Relaciones.candidatos(n.textos,nom=>!!g.resuelve(nom),{ignorar:[...IGN]});}catch{return [];}
}
function relInner(key){
  const g=relGrafo(),sal=g.salientes(key),ent=g.entrantes(key),pend=g.pendientes(key),sug=candidatos(g,key);
  if(!sal.length&&!ent.length&&!pend.length&&!sug.length)return '';
  const grupo=(t,l)=>l.length?`<div class="relgrp"><span class="relt">${esc(T(t))}</span>${l.join(' ')}</div>`:'';
  return `<h4>${esc(T('Relacionadas'))} <button type="button" class="btn sm ghost relgrafo" data-grafo="${esc(key)}" title="${esc(T('Ver en el grafo de relaciones'))}">${esc(T('Ver en el grafo'))}</button></h4>`
    +grupo('Menciona',sal.map(chip))+grupo('Mencionada en',ent.map(chip))
    +grupo('Posibles notas',sug.map(c=>`<span class="relchip relsug"><button type="button" class="wl nuevo" data-sugnuevo="${esc(c.nombre)}" title="${esc(T('Aparece en el texto y no es ninguna nota: pulsa para crearla'))}">+ ${esc(c.nombre)}</button><button type="button" class="relsug-x" data-sugign="${esc(c.nombre)}" title="${esc(T('No es una nota'))}" aria-label="${esc(T('Ignorar'))} ${esc(c.nombre)}">✕</button></span>`))
    +grupo('Por crear',pend.map(p=>`<span class="relchip"><a class="wl nuevo" href="#campana" data-nuevo="${esc(p.nombre)}" title="${esc(T('No existe todavía: pulsa para crearla'))}">${esc(p.nombre)}</a></span>`));
}
/* el contenedor del panel; vacío (y oculto) si nada se relaciona todavía */
function relBox(key){const h=relInner(key);return `<div class="cpback cprelbox" data-relkey="${esc(key)}"${h?'':' hidden'}>${h}</div>`;}
function relRefresca(){
  document.querySelectorAll('.cprelbox[data-relkey]').forEach(b=>{const h=relInner(b.dataset.relkey);b.innerHTML=h;b.hidden=!h;});
}
/* un [[enlace]] que el texto pinta «por crear» (porque no es una nota de la campaña) pero que sí es un personaje o una entrada del compendio, pasa a enlazar con ella */
function relEnlaza(raiz){
  if(!raiz)return;
  const as=raiz.querySelectorAll('a.wl.nuevo[data-nuevo]');if(!as.length)return;
  const g=relGrafo();
  as.forEach(a=>{const n=g.resuelve(a.dataset.nuevo),h=n&&HREF.get(n.key);if(!h)return;a.setAttribute('href',h);a.classList.remove('nuevo');a.classList.add('rel','rel-'+n.ambito);a.removeAttribute('data-nuevo');a.title=etq(n);});
}
/* mientras se escribe, el panel se pone al día con un respiro */
let tr=0;
document.addEventListener('input',e=>{
  if(!(e.target instanceof Element)||!e.target.closest('#cp-det,.tn-txt'))return;
  clearTimeout(tr);tr=setTimeout(()=>{try{relRefresca();}catch(err){console.warn('relaciones',err);}},700);
});
document.addEventListener('click',e=>{
  const b=e.target instanceof Element&&e.target.closest('.cprelbox [data-sugnuevo],.cprelbox [data-sugign]');if(!b)return;
  e.preventDefault();
  if(b.dataset.sugign){IGN.add(b.dataset.sugign);relRefresca();return;}
  crearNotaDialogo(b.dataset.sugnuevo).then(it=>{if(it){firma='';relRefresca();}});
});
window.__Relaciones={grafo:relGrafo,refresca:relRefresca};
export {relGrafo,relBox,relInner,relRefresca,relEnlaza,relHref,relEtq};
