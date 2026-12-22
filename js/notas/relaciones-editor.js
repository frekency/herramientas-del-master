import {CP,cpGet,cpSel,cpSoon,cpFlush,_set_cpDirty} from '../campana/campana-datos.js';
import {toast} from '../combate/combate.js';
import {cpRenderDet} from '../campana/sesion-en-juego.js';
import {relGrafo} from './relaciones.js';
import {esJug} from '../nucleo/jugador.js';
import {esc} from '../nucleo/utilidades-iniciales.js';
/* ---------- propiedades de relación de una nota (vale en la app y en la web; solo el máster) ----------
   Bajo los campos de un PNJ, lugar, tienda, misión, puzzle, nota o grupo: «miembro de» + Gremio de Ladrones, «padre o madre de» + Aldric, «enemigo de» + Capitán Brosk…
   Se guardan en campos.relaciones ([{t, con}]) dentro de la propia nota, no se publican (scPub no las copia) y alimentan el grafo y el panel «Relacionadas»:
   desde el otro lado se leen al revés («tiene como miembro»). El tipo puede ser cualquiera; los de Relaciones.TIPOS_REL se proponen y se colorean por familia
   (facción, parentesco, actitud). El estado del PNJ (vivo, muerto…) y su actitud ya son campos de la ficha y el grafo los lee. */
const TIPOS=['npc','lugar','tienda','mision','puzzle','nota','grupo'];
const OCULTOS=['sesion','diario','handout','evento'];
function relEditor(it){
  if(esJug()||!it||!TIPOS.includes(it.tipo))return '';
  const rows=it.campos.relaciones||[];
  let nombres=[];
  try{nombres=[...new Set(relGrafo().grafo({todos:true}).nodos.filter(n=>(n.ambito==='nota'&&!OCULTOS.includes(n.tipo)||n.ambito==='pj')&&n.nombre!==it.nombre).map(n=>n.nombre))].sort((a,b)=>a.localeCompare(b,'es'));}catch{}
  const tipos=Relaciones.TIPOS_REL.flatMap(([a,b])=>b?[a,b]:[a]);
  return `<div class="cpck cprelp" data-f="relaciones"><h4>${esc(T('Relaciones'))}</h4>
    <p class="hint">${esc(T('Facción, parentesco, aliados, enemigos…: salen en el grafo y en «Relacionadas». Solo las que marques «Jugadores» las ven ellos.'))}</p>
    ${rows.map((r,n)=>`<div class="cprow cprel bfilters"><input type="text" list="cp-dl-rel-tipo" maxlength="40" data-cprel="${n}:t" value="${esc(r.t)}" placeholder="${esc(T('miembro de, enemigo de…'))}" aria-label="${esc(T('Tipo de relación'))}"><input type="text" list="cp-dl-rel-con" maxlength="120" data-cprel="${n}:con" value="${esc(r.con)}" placeholder="${esc(T('Nombre'))}" aria-label="${esc(T('Con quién'))}"><label class="cprelpub" title="${esc(T('Los jugadores ven esta relación si ven las dos notas. El nombre viaja a su dispositivo.'))}"><input type="checkbox" data-cprel="${n}:p"${r.p?' checked':''}> ${esc(T('Jugadores'))}</label><button type="button" class="btn sm ghost" data-relquita="${n}" aria-label="${esc(T('Quitar'))}">✕</button></div>`).join('')}
    <button type="button" class="btn sm" data-relmas>+ ${esc(T('Añadir relación'))}</button>
    <datalist id="cp-dl-rel-tipo">${tipos.map(t=>`<option value="${esc(t)}">`).join('')}</datalist><datalist id="cp-dl-rel-con">${nombres.map(n=>`<option value="${esc(n)}">`).join('')}</datalist></div>`;
}
document.addEventListener('input',e=>{
  const t=e.target;if(!(t instanceof Element)||!t.dataset.cprel||!t.closest('#cp-det'))return;
  const it=cpGet(cpSel);if(!it)return;
  const [n,w]=t.dataset.cprel.split(':'),r=it.campos.relaciones&&it.campos.relaciones[+n];
  if(r){if(w==='p'){if(t.checked)r.p=true;else delete r.p;}else r[w]=t.value;it.editado=Date.now();cpSoon();}
});
document.addEventListener('click',e=>{
  const b=e.target instanceof Element&&e.target.closest('#cp-det [data-relmas],#cp-det [data-relquita]');if(!b)return;
  const it=cpGet(cpSel);if(!it)return;
  if(b.hasAttribute('data-relmas')){
    (it.campos.relaciones=it.campos.relaciones||[]).push({t:'',con:''});it.editado=Date.now();cpRenderDet();
    const l=document.querySelectorAll('#cp-det .cprel');const u=l[l.length-1];if(u){const i=u.querySelector('input');if(i)i.focus();}
  }else{
    (it.campos.relaciones||[]).splice(+b.dataset.relquita,1);it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();
  }
});
/* ---------- renombrar una nota ----------
   Al terminar de editar el nombre de una nota (al salir del campo), lo que apuntaba a ella por su nombre sigue apuntándole: las propiedades de relación,
   los campos que guardan un nombre (lugar, dueño, encargo…) y los [[enlaces]] de los textos. Las menciones a secas no se tocan: son texto de quien escribe.
   Si otra nota se llama igual que la vieja no se toca nada (no se sabe a cuál apuntaban). */
const REFS=['lugar','destino','dueno','padre','mision','encargo','sesion'];
const WL=/\[\[([^\[\]|\n]{1,120})(\|[^\[\]\n]{1,120})?\]\]/g;
function relRenombra(id,viejo,nuevo){
  const f=Relaciones.fold,fv=f(String(viejo||'').trim()),nn=String(nuevo||'').trim();
  if(!fv||!nn||fv===f(nn))return 0;
  if(CP.some(x=>x.id!==id&&!String(x.id).startsWith('pub_')&&f(String(x.nombre||'').trim())===fv))return 0;
  let n=0;
  const enl=t=>typeof t==='string'&&t.includes('[[')?t.replace(WL,(m,a,b)=>f(a.trim())===fv?'[['+nn+(b||'')+']]':m):t;
  const cambia=(o,k)=>{const v=o[k],w=enl(v);if(w!==v){o[k]=w;return true;}return false;};
  for(const x of CP){
    if(!x||String(x.id).startsWith('pub_'))continue;
    let tocado=cambia(x,'texto');
    const c=x.campos||{};
    for(const [k,v] of Object.entries(c)){
      if(typeof v==='string'){
        if(REFS.includes(k)&&f(v.trim())===fv){c[k]=nn;tocado=true;}
        else if(cambia(c,k))tocado=true;
      }else if(Array.isArray(v))for(const e of v){
        if(!e||typeof e!=='object')continue;
        if(k==='relaciones'&&typeof e.con==='string'&&f(e.con.trim())===fv){e.con=nn;tocado=true;}
        if((k==='pines'||k==='aparte')&&typeof e.l==='string'&&f(e.l.trim())===fv){e.l=nn;tocado=true;}   // la chincheta y el personaje apartado siguen a su lugar
        for(const q of ['t','d','r','l'])if(cambia(e,q))tocado=true;
        for(const q of ['lugar','pnj'])if(typeof e[q]==='string'&&f(e[q].trim())===fv){e[q]=nn;tocado=true;}
      }
    }
    if(tocado){x.editado=Date.now();n++;}
  }
  if(n){_set_cpDirty(true);cpFlush();}
  return n;
}
let nomAntes=null;
document.addEventListener('focusin',e=>{
  const t=e.target;if(!(t instanceof Element)||!t.matches('#cp-det [data-cpf="nombre"]'))return;
  const it=cpGet(cpSel);nomAntes=it?{id:it.id,n:it.nombre}:null;
});
document.addEventListener('change',e=>{
  const t=e.target;if(!(t instanceof Element)||!t.matches('#cp-det [data-cpf="nombre"]')||!nomAntes)return;
  const it=cpGet(cpSel),a=nomAntes;nomAntes=null;
  if(!it||it.id!==a.id)return;
  const n=relRenombra(it.id,a.n,it.nombre);
  if(n){try{window.__Relaciones&&window.__Relaciones.refresca();}catch{}toast(T('Se actualizó en {n} notas que la nombraban').replace('{n}',n));}
});
window.__RelRenombra=relRenombra;
export {relEditor,relRenombra};
