import '../campana/campana.js';   // cadena de evaluación (js/main.js): va tras él
import {KEY} from '../nucleo/utilidades-iniciales.js';
import {allBest} from '../compendio/bestiario-datos.js';
import {state} from './estado-combate.js';
import {todasCriaturas} from './combate.js';
import {render} from './combate-render.js';
import {CP,cpLoad,cpName} from '../campana/campana-datos.js';
import {_set_cpLoaded,cpLoaded} from '../campana/campana.js';
import {grpTransGuarda} from '../campana/grupos-campana.js';
import {PJC,pjCargado,pjLoad} from '../personajes/personajes-motor.js';
import {esJug} from '../nucleo/jugador.js';
/* ---------- Monturas y transportes: de dónde salen, su plantilla y sus PG ----------
   Lo que necesita cualquier pintado del combate. Va aparte de monturas-mapa.js (menús, subir y bajar) porque boot() pinta el combate guardado a mitad de la cadena
   (js/cuenta/campanas-cuentas-y-sincronizacion.js) y, si ya tiene una montura, esto debe estar evaluado: este archivo va antes de ese y después de la campaña y de las fichas.
   - Su ficha es la plantilla `mnt:…` de la criatura (`c.tpl`), que se saca al vuelo de la ficha o de la nota (plantilla): nombre, CA, sentidos y la IMAGEN (`tok`), que así no se copia al combate.
     Si la montura tiene en el compendio una criatura con el nombre de su tipo («Caballo de guerra»), toma de ella sus características y ataques.
   - PG: lo que pasa en el combate vuelve a la ficha o a la nota en cada guardado (guardaPG, desde save()) y lo que se cambia allí llega a la criatura (alCombate). Cada lado solo escribe si
     hay diferencia, así que no se persiguen. */
const dm=()=>!esJug();
const van=j=>MapasTacticos.jinetes(state,j.id),nombres=L=>L.map(c=>c.name).join(', ');
/* ---------- de dónde salen ---------- */
const ficha=id=>{if(!pjCargado)pjLoad();return PJC.find(f=>f.id===id)||null;};
const notas=()=>{if(!cpLoaded){try{cpLoad();_set_cpLoaded(true);}catch{}}return CP;};
const clave=k=>'mnt:'+[k.t,k.fid||k.nid||'',k.mid||''].map(encodeURIComponent).join(':');
// lo que dice ahora la ficha o la nota: {n, tipo, de (de quién es), ac, pg, max, ud, mnt, f, m}; null si ya no existe
function origen(k){
  if(k.fid){const f=ficha(k.fid),m=f&&f.mnt.find(x=>x.id===k.mid);return m?{n:m.nombre,tipo:m.tipo,de:f.nombre,ac:m.ca,pg:m.pg,max:m.pgMax,ud:0,mnt:{t:'m',fid:f.id,mid:m.id,plazas:m.plazas,tam:m.tam,sp:m.vel},f,m}:null;}
  const q=k.nid?Grupos.transporteDe(notas(),k.nid,k.mid):null,t=q&&q.t;
  return t?{n:t.n,tipo:t.tipo,de:cpName(q.nota),ac:t.ca,pg:t.pg,max:t.pgMax,ud:t.ud||0,mnt:{t:'t',nid:q.nota.id,mid:t.id,plazas:t.plazas,tam:Math.min(8,t.tam),sp:t.vel},t}:null;
}
const de=c=>c&&c.mnt?origen(c.mnt):null;
/* la imagen de un transporte sin foto propia: una carreta, un barco o una nave, dibujados */
const ACUA=/bote|barc|velero|drakkar|nav[ií]o|galera|bal(?:sa|andro)|barco|goleta|canoa/i,DIB={};
const BARCO='<path d="M0-.5C.24-.3.26.2.17.5H-.17C-.26.2-.24-.3 0-.5z" fill="#8a5a30" stroke="#2b1a0c" stroke-width=".03"/><path d="M0-.36C.13-.2.15.16.1.38H-.1C-.15.16-.13-.2 0-.36z" fill="#c2925a"/><path d="M-.36-.02Q0-.2.36-.02 0 .06-.36-.02z" fill="#f3ead2" stroke="#2b1a0c" stroke-width=".02"/>';
function dibujo(tipo,n){
  const k=/aeronave/i.test(tipo)||ACUA.test(tipo||n)?'barco':'carreta';if(DIB[k])return DIB[k];
  const cuerpo=k==='barco'?BARCO:`<g class="ob-color">${ObjetosMapa.dibujo('carreta','color')}</g>`;
  return DIB[k]='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-.62 -.62 1.24 1.24" width="256" height="256"><style>${ObjetosMapa.CSS}</style><rect x="-.62" y="-.62" width="1.24" height="1.24" fill="${k==='barco'?'#5f8ea3':'#a99a74'}"/>${cuerpo}</svg>`);
}
const foto=o=>o.f?(o.f.mntImg||{})[o.m.id]||'':dibujo(o.tipo,o.n);
/* la imagen de una criatura que es montura o transporte ('' si no tiene): la misma que `cTpl(c).tok` */
const imagen=c=>{const o=de(c);if(!o)return '';return foto(o)||(b=>b&&typeof b.tok==='string'?b.tok:'')(base(o));};
const base=o=>o.tipo&&o.f?allBest().find(x=>x.n===o.tipo)||null:null;
// la ficha de `mnt:…` (la pide tpl(), en js/compendio/bestiario-datos.js). `sinFicha`: no tiene características; el combate enseña solo lo esencial
function plantilla(k){
  const [t,a,m]=k.slice(4).split(':').map(decodeURIComponent),o=origen(t==='m'?{fid:a,mid:m}:{nid:a,mid:m});if(!o)return null;
  const b=base(o),img=foto(o)||b&&b.tok||'',r={...(b||{sinFicha:true}),n:o.n,ac:o.ac,hp:o.max,sp:o.mnt.sp,tyl:(o.f?o.tipo||'Montura':o.tipo||'Transporte')+' · '+o.de,...(img?{tok:img}:{})};
  for(const x of ['hd','id','_mk'])delete r[x];
  if(o.m)r.vis=Ficha.monturaVis(o.m);return r;
}
const umbral=c=>{const o=de(c);return o?o.ud:0;};
/* ---------- los PG, de ida y vuelta ---------- */
// del combate a la ficha o a la nota. Lo llama save() (estado-combate.js); devuelve si ha cambiado alguna ficha, que guarda él junto a las de los personajes
function guardaPG(cs){
  let fichas=false;if(!dm())return false;
  for(const c of cs){const o=de(c);if(!o||o.pg===Math.max(0,Math.min(c.hp,o.max)))continue;
    if(o.f){const r=Ficha.fijarPGMontura(o.f,o.m.id,c.hp);if(r.ok){PJC[PJC.indexOf(o.f)]=r.f;fichas=true;}}
    else{const q=Grupos.transporteDe(CP,o.mnt.nid,o.mnt.mid),r=Grupos.fijarPGTransporte(q.nota,o.mnt.mid,c.hp);if(r.ok)grpTransGuarda(q.nota.id,{ok:true,lista:r.campos.transportes});}}
  return fichas;
}
// de la ficha o la nota al combate: al editarlas con ella en el mapa. Sin pasar por save(), que volvería a mirarlas
function alCombate(){
  let cambio=false;
  for(const c of todasCriaturas()){const o=de(c);if(!o)continue;
    const nom=c.name===o.n||c.name.replace(/ \d+$/,'')===o.n?c.name:o.n,n={name:nom,maxHp:o.max,hp:o.pg,ac:o.ac};
    for(const k of Object.keys(n))if(c[k]!==n[k]){c[k]=n[k];cambio=true;}
    if(['plazas','tam','sp'].some(k=>c.mnt[k]!==o.mnt[k])){Object.assign(c.mnt,o.mnt);cambio=true;}}
  if(cambio){try{Store.set(KEY,JSON.stringify(state));}catch{}render();}
}
/* por qué no tiene turno, para su fila de la lista */
const turnoTxt=c=>{const V=van(c);return V.length?`Sin turno: lleva a ${nombres(V)}`:'Sin turno';};
export {dm as monDm,ficha as monFicha,notas as monNotas,clave as monClave,origen as monOrigen,foto as monFoto,base as monBase,van as monVan,nombres as monNombres,plantilla as monPlantilla,imagen as monImagen,umbral as monUmbral,guardaPG as monGuardaPG,alCombate as monAlCombate,turnoTxt as monTurnoTxt};
