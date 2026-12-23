import './mapa-vision.js';   // cadena de evaluación (js/main.js): va tras él
import {uid} from '../nucleo/utilidades-iniciales.js';
import {state} from './estado-combate.js';
import {commit,ganchos,get,isPC,log,sinTurno,sortInto,tiraIniPNJ,toast,todasCriaturas} from './combate.js';
import {render} from './combate-render.js';
import {addCreature} from './combate-acciones.js';
import {mtCoord,mtMenuAbre,mtNombre,mtTam} from './mapas-tacticos.js';
import {mpAnclaEn,mpPinta} from './mapa-tactico.js';
import {xpElegidas,xpEnPantalla} from './mapa-exploracion.js';
import {monBase as base,monClave as clave,monDm as dm,monFicha as ficha,monFoto as foto,monNombres as nombres,monNotas as notas,monOrigen as origen,monVan as van} from './monturas-datos.js';
import {esJug} from '../nucleo/jugador.js';
/* ---------- Monturas y transportes en el mapa táctico (solo el máster) ----------
   Las monturas de los personajes (su ficha, `f.mnt`) y los transportes de los grupos (su nota, `campos.transportes`) salen al mapa como una criatura más, con `mnt` (de quién es, plazas, tamaño y
   velocidad; ver MapasTacticos). Quien va encima lleva `mont`. Las reglas (subir, bajar, moverse juntos) están en MapasTacticos; aquí, sacarlas y los menús.
   - De dónde salen, su plantilla, su imagen y sus PG de ida y vuelta: monturas-datos.js, que va antes en la cadena.
   - Turnos: un transporte, y una montura con jinete, no tienen turno propio (sinTurno en combate.js). */
const LEJOS='está lejos',ERR={[LEJOS]:'está lejos: hay que ponerse a su lado','no queda plaza':'no queda sitio en ella','no cabe en ella':'no cabe en ella','ya va en ella':'ya va en ella','no está en el mapa':'no está en el mapa'};
/* ---------- sacarlas al mapa ---------- */
const misma=(c,k)=>!!c.mnt&&c.mnt.mid===k.mid&&(k.fid?c.mnt.fid===k.fid:c.mnt.nid===k.nid);
const puesta=k=>MapasTacticos.criaturas(state).find(x=>misma(x.criatura,k))||null;
const monturasDe=fid=>{const f=ficha(fid);return f?f.mnt.map(m=>origen({fid,mid:m.id})):[];};
// las de los personajes en juego y las de los grupos
function disponibles(){
  const f=[...new Set(todasCriaturas().map(c=>c.fid).filter(Boolean))].flatMap(monturasDe);
  return [...f,...notas().filter(n=>n.tipo==='grupo'&&!String(n.id).startsWith('pub_')).flatMap(n=>(n.campos.transportes||[]).map(t=>origen({nid:n.id,mid:t.id})))].filter(Boolean);
}
// la casilla libre más cercana a la criatura `p` a la que se llegue andando desde ella, para una huella de T × T; null si no hay
function alLado(p,T){
  const m=state.mapa,t=mtTam(p),q=m.plano,D=q&&(q.m.length||Plano.cosas(q).length)?Plano.distancias(q,m.cols,m.filas,{x:p.pos.x,y:p.pos.y,tam:1}).d:null;
  const otras=state.creatures.filter(k=>k.pos).map(k=>[k.pos,mtTam(k)]);let b=null,bd=Infinity;
  for(let y=0;y+T<=m.filas;y++)for(let x=0;x+T<=m.cols;x++){
    if(otras.some(([o,n])=>x<o.x+n&&x+T>o.x&&y<o.y+n&&y+T>o.y))continue;
    let d=Math.max(p.pos.x-(x+T-1),x-(p.pos.x+t-1),p.pos.y-(y+T-1),y-(p.pos.y+t-1))*1e3+Math.hypot(x+T/2-p.pos.x-t/2,y+T/2-p.pos.y-t/2);if(d>=bd)continue;
    if(D){let mx=0;for(let j=0;j<T&&mx>=0;j++)for(let i=0;i<T;i++){const n=D[(y+j)*m.cols+x+i];if(n<0){mx=-1;break;}mx=Math.max(mx,n);}if(mx<0)continue;d+=mx;if(d>=bd)continue;}
    b={x,y};bd=d;}
  return b;
}
// crea su criatura (dentro de un commit), al lado de `junto` si la hay. Devuelve la criatura
function crea(o,junto){
  let f=state.factions.find(x=>x.id==='al')||state.factions.find(x=>!x.pc);if(!f){f={id:uid(),name:'Aliados',color:'#3fa266',pc:false};state.factions.push(f);}
  const p=base(o),c={id:uid(),name:o.n,factionId:f.id,init:null,initBonus:p&&+p.in||0,hp:o.pg,maxHp:o.max,temp:0,ac:o.ac,conds:[],notes:'',ds:0,df:0,tpl:clave(o.mnt),used:{},uses:{},la:0,lr:0,mnt:o.mnt};
  addCreature(c);log(`${o.n} (${o.de}) sale al mapa`);
  if(state.mapa){const s=junto&&junto.pos?alLado(junto,o.mnt.tam):null;if(s)MapasTacticos.colocar(state,state.mapaFoco,c.id,s.x,s.y,o.mnt.tam);else MapasTacticos.autoColocar(state,state.mapaFoco,mtTam,[c.id],junto&&junto.pos||undefined);}
  return c;
}
const duenoDe=o=>(o.f&&state.creatures.find(c=>c.fid===o.f.id&&c.pos))||xpElegidas().find(c=>!c.mnt)||state.creatures.find(c=>isPC(c)&&c.pos);
function saca(o){
  if(!dm())return null;if(puesta(o.mnt)){toast(`${o.n} ya está en un mapa`);return null;}
  let c=null;commit(()=>{c=crea(o,duenoDe(o));state.expanded=c.id;},`Sacar a ${o.n} al mapa`);
  toast(c.pos?`${c.name} está en ${mtCoord(c.pos.x,c.pos.y)}`:`${c.name} ha salido, pero no queda sitio libre en el mapa`,6000,true);iniSuelta(c.id);return c;
}
// en un combate en marcha, la montura que se queda sin jinete actúa por su cuenta: tira su iniciativa, si no la tenía
function iniSuelta(id){
  const c=get(id);if(!state.active||!c||!c.mnt||sinTurno(c)||c.fuera||c.hp<=0||c.init!=null)return;
  tiraIniPNJ([c],[],{},v=>{const x=get(id);if(x&&x.init==null&&v.has(id))commit(()=>{x.init=v.get(id);log(`${x.name} actúa por su cuenta: iniciativa ${x.init}`);sortInto(state);},`Iniciativa de ${x.name}`);});
}
/* ---------- subir y bajar ---------- */
const libres=j=>Math.max(0,j.mnt.plazas-van(j).length),sube=(c,j)=>MapasTacticos.montar(state,state.mapaFoco,c.id,j.id,mtTam);
// a cuántas casillas está de ella (0 o menos, encima)
const hueco=(c,j,p=c.pos)=>{const t=mtTam(c),T=j.mnt.tam;return Math.max(p.x-(j.pos.x+T-1),j.pos.x-(p.x+t-1),p.y-(j.pos.y+T-1),j.pos.y-(p.y+t-1));};
// `L` suben a `j`, y quien no pueda se dice. antes(): lo que haya que hacer en el mismo paso (sacarla, acercarse)
function subir(L,j,antes){
  if(!dm())return;const no=[],si=[];
  commit(()=>{if(antes){const r=antes();if(r)j=r;}for(const c of L){const r=sube(c,j);if(r.ok){si.push(c);log(`${c.name} sube a ${j.name}`);}else no.push(`${c.name}: ${ERR[r.error]||r.error}`);}if(state.active&&si.length)siguen();},L.length===1?`${L[0].name} sube`:'Subir a los elegidos');
  if(no.length)toast(no.join(' · '),6000,si.length>0);else if(si.length)toast(`${nombres(si)} ${si.length===1?'va':'van'} en ${j.name}`,4000,true);
}
function bajar(L){
  if(!dm()||!L.length)return;const de=[...new Set(L.map(c=>c.mont))];let r=null;
  commit(()=>{r=MapasTacticos.desmontar(state,state.mapaFoco,L.map(c=>c.id),mtTam);for(const id of r.bajados)log(`${get(id).name} se baja`);if(state.active)siguen();},L.length===1?`${L[0].name} se baja`:'Bajar a todos');
  if(r.sinSitio.length)toast(`No hay sitio donde bajar a ${nombres(r.sinSitio.map(get))}`,6000);
  de.forEach(iniSuelta);
}
/* una montura o un transporte está en el combate si lo está alguno de los que lleva (dentro de un commit) */
function siguen(){for(const j of state.creatures){if(!j.mnt)continue;const L=van(j);if(L.length){if(L.every(c=>c.fuera))j.fuera=true;else delete j.fuera;}}}
/* la montura en que podría subirse `c` si se suelta en la casilla (x, y): la que pisa y tiene plaza, que no sea ya la suya */
function bajo(c,x,y){
  if(!c||c.mnt||!c.pos||esJug())return null;const t=mtTam(c),p=MapasTacticos.limitar(state.mapa,x,y,t);
  return state.creatures.find(j=>j.mnt&&j.pos&&j.id!==c.mont&&t<=j.mnt.tam&&libres(j)>0&&hueco(c,j,p)<=0)||null;
}
// al soltar una ficha encima de una montura: ¿sube, o solo se pone ahí? `pon()`: moverla sin más. Devuelve si pregunta
function ofrece(c,x,y,pon){
  const j=bajo(c,x,y);if(!j)return false;mpPinta(true);const s=xpEnPantalla(x+mtTam(c)/2,y+mtTam(c)/2);
  setTimeout(()=>mtMenuAbre(mpAnclaEn(s.x,s.y),`${c.name} y ${j.name}`,[{t:`Subir a ${j.name}`,fn:()=>subir([get(c.id)],get(j.id),()=>{if(hueco(c,j)>1||c.mont!=null)MapasTacticos.colocar(state,state.mapaFoco,c.id,x,y,mtTam(c));})},{t:'Ponerse ahí, sin subir',fn:pon}]));   // tras el clic que viene detrás de soltarla, que cerraría el menú
  return true;
}
/* ---------- los menús ---------- */
const pgTxt=o=>`${o.pg}/${o.max} PG`;
function menuSacar(an){
  const L=disponibles();if(!dm())return;
  if(!L.length){toast('Nadie en juego tiene monturas ni transportes. Las monturas se añaden en la ficha del personaje; los transportes, en la nota del grupo o en «Grupo»',8000);return;}
  mtMenuAbre(an,'Monturas y transportes',L.slice(0,40).map(o=>{const q=puesta(o.mnt),aqui=q&&q.mapa===state.mapaFoco,img=foto(o);
    return {t:`${o.n} · ${o.de} · ${pgTxt(o)}${q?aqui?' · ya está aquí':` · en «${mtNombre(q.mapa)}»`:''}`,...(img?{img}:{}),off:!!q&&!aqui,titulo:q?aqui?'Elegirla en el mapa':'Ya está en otro mapa':'Sacarla al mapa, junto a su dueño',fn:()=>{if(!aqui){saca(o);return;}state.expanded=q.criatura.id;render();}};}));
}
// «Montar en…»: las que hay al lado y las suyas que aún no han salido
function menuMontar(c,an){
  const J=state.creatures.filter(j=>j.mnt&&j.pos&&j.id!==c.mont),mias=c.fid?monturasDe(c.fid).filter(o=>o&&!puesta(o.mnt)):[];
  const items=[...J.map(j=>{const no=!libres(j)?'No queda sitio en ella':mtTam(c)>j.mnt.tam?'No cabe en ella':hueco(c,j)>1?'Está lejos: hay que ponerse a su lado':'';return {t:j.name+(no?` · ${no.split(':')[0].toLowerCase()}`:''),off:!!no,titulo:no,lejos:no?1:0,fn:()=>subir([get(c.id)],get(j.id))};}),
    ...mias.map(o=>({t:`${o.n} · sale al mapa y la monta`,lejos:0,fn:()=>subir([get(c.id)],null,()=>crea(o,get(c.id)))}))].sort((a,b)=>a.lejos-b.lejos).slice(0,20);
  mtMenuAbre(an,`${c.name} monta en…`,items);
}
const puedeMontar=c=>!c.mnt&&!!c.pos&&(state.creatures.some(j=>j.mnt&&j.pos&&j.id!==c.mont)||!!c.fid&&monturasDe(c.fid).some(o=>o&&!puesta(o.mnt)));
/* lo que se suma al menú de una ficha. L: las fichas del menú · antes: las que estaban elegidas al abrirlo sobre otra (para subirlas a ella) */
function items(L,antes,x,y){
  const r=[],an=()=>mpAnclaEn(x,y),una=L.length===1?L[0]:null,J=L.filter(c=>c.mnt),j=J.length===1?J[0]:null;
  if(j){
    const V=van(j),suben=(una?antes:L).filter(c=>!c.mnt&&c.pos&&c.mont!==j.id);
    if(suben.length&&libres(j))r.push({t:suben.length===1?`Subir a ${suben[0].name} aquí`:`Subir aquí a los elegidos (${suben.length})`,fn:()=>subir(suben,j)});
    if(una){
      const cerca=state.creatures.filter(c=>!c.mnt&&c.pos&&c.mont!==j.id&&!suben.includes(c)&&mtTam(c)<=j.mnt.tam&&hueco(c,j)<=1);
      r.push({t:`Quién va encima: ${V.length?nombres(V):'nadie'} (${V.length} de ${j.mnt.plazas})…`,off:!V.length&&!(cerca.length&&libres(j)),fn:()=>mtMenuAbre(an(),`${j.name}: ${V.length} de ${j.mnt.plazas}`,[...V.map(c=>({t:`Bajar a ${c.name}`,fn:()=>bajar([c])})),...(libres(j)?cerca.slice(0,20).map(c=>({t:`Subir a ${c.name}`,fn:()=>subir([c],j)})):[])])});
      if(V.length)r.push({t:V.length===1?`Bajar a ${V[0].name}`:`Bajar a todos (${V.length})`,fn:()=>bajar(V)});}
  }else if(una&&puedeMontar(una))r.push({t:'Montar en…',fn:()=>menuMontar(una,an())});
  const M=L.filter(c=>MapasTacticos.montura(state,c));if(M.length)r.push({t:M.length===1?`Desmontar${una?` de ${MapasTacticos.montura(state,una).name}`:` a ${M[0].name}`}`:`Desmontar (${M.length})`,fn:()=>bajar(M)});
  return r;
}
/* a 0 PG con gente encima: se avisa y se ofrece bajarla. Se mira en cada pintado, venga de donde venga el daño */
const antesPG=new Map();
function vigila(){
  const ya=new Set();
  for(const c of state.creatures){if(!c.mnt)continue;ya.add(c.id);const a=antesPG.get(c.id);antesPG.set(c.id,c.hp);if(!(a>0&&c.hp<=0)||esJug())continue;
    const V=van(c);if(!V.length){toast(`${c.name} se queda a 0 PG`,5000);continue;}
    const id=c.id;Dlg.si(`${c.name} se queda a 0 PG con ${nombres(V)} encima. ¿${V.length===1?'Se baja':'Se bajan'} al suelo, a su lado?`,{aceptar:'Bajar',cancelar:'Dejar encima'}).then(ok=>{const j=ok&&get(id);if(j)bajar(van(j));});}
  for(const id of antesPG.keys())if(!ya.has(id))antesPG.delete(id);
}
{const previo=ganchos.pinta;ganchos.pinta=()=>{if(previo)previo();try{vigila();}catch(e){console.warn('monturas',e);}};}
export {disponibles as monDisponibles,saca as monSaca,subir as monSubir,bajar as monBajar,bajo as monBajo,ofrece as monOfrece,siguen as monSiguen,items as monItems,menuSacar as monMenu};
