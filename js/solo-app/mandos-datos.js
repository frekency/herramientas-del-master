/* ===== Lo que se cuenta de la campaña a un dispositivo (SOLO la app de escritorio; lo usan mandos.js, mandos-acciones.js y mandos-pantallas.js) =====
   Las partes nuevas de las pantallas (js/solo-app/pantallas-core.js): notas, arte, orden para los jugadores, cuentas atrás y dados, y los buscadores.
   - «ver» (los jugadores) solo recibe lo publicado: el texto sale de msNotaPublica, la misma proyección con la que la app publica; lo que no está publicado es null.
   - Se pregunta varias veces por segundo: lo caro se recuerda un rato (cada) y las imágenes nunca van en el JSON, sino su nombre «iN» (ref), que el dispositivo pide aparte. */
import {state} from '../combate/estado-combate.js';
import {fold} from '../compendio/conjuros-datos.js';
import {CP,CPF,cpGet,CPLISTS,cpName,escTipoL} from '../campana/campana-datos.js';
import {DB,dadosBandejaOn} from '../dados/dados-bandeja.js';
import {HISTKEY,tiradaTodas} from '../dados/historial-tiradas.js';
import {mtFijaId} from '../combate/mapas-tacticos.js';
import {CUL,cuVis,mesaEst,mesaGrupoData,mesaIniData,msNotaPublica,msSrc} from '../mesa/mesa-estudio.js';
import {mesaUltimo} from '../mesa/mesa-envio.js';

/* ---------- imágenes aparte: en el mensaje va «iN» y el dispositivo pide, reducidas, las que no tiene ---------- */
const IMGS=new Map(),REFS=new Map(),MAX_IMGS=400;let nImg=0;   // REFS: tamaño → imagen → «iN»
function ref(src,max){
  if(typeof src!=='string'||!/^data:image\//.test(src))return '';
  let R=REFS.get(max);if(!R)REFS.set(max,R=new Map());
  let id=R.get(src);
  if(!id){id='i'+(++nImg);R.set(src,id);IMGS.set(id,{src,max});
    if(IMGS.size>MAX_IMGS){const [v,x]=IMGS.entries().next().value;IMGS.delete(v);REFS.get(x.max).delete(x.src);}}
  return id;
}
async function reducida(x){
  if(x.mini)return x.mini;
  try{const im=new Image();im.src=x.src;await im.decode();
    const f=Math.min(1,x.max/Math.max(im.naturalWidth,im.naturalHeight));
    if(f===1&&x.src.length<150000)return x.mini=x.src;
    const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*f));c.height=Math.max(1,Math.round(im.naturalHeight*f));c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    return x.mini=c.toDataURL('image/webp',.78);
  }catch{return '';}
}
const MEMO=new Map();
function cada(k,ms,f){   // lo de hace menos de ms, sin volver a calcularlo
  const ya=Date.now(),x=MEMO.get(k);if(x&&ya-x.t<ms)return x.v;
  if(MEMO.size>300)MEMO.clear();
  const v=f();MEMO.set(k,{t:ya,v});return v;
}

/* ---------- notas ---------- */
const elemento=nid=>{const it=typeof nid==='string'&&nid&&!nid.startsWith('pub_')?cpGet(nid):null;return it&&!Notas.OCULTOS.includes(it.tipo)?it:null;};
const tipoN=it=>it.tipo==='handout'&&!it.img&&!it.campos.doc?'Documento':it.tipo==='handout'?it.campos.doc||'Imagen':Notas.SING[it.tipo]||'Nota';
const publica=nid=>cada('pub|'+nid,900,()=>{const it=elemento(nid);return it?msNotaPublica(it):null;});
const esPublica=nid=>!!publica(nid);
/* el Markdown de una nota, como texto corrido: el dispositivo lo enseña tal cual */
const plano=t=>String(t||'').replace(/\r/g,'').replace(/\[\[([^[\]|\n]{1,120})(?:\|([^[\]\n]{1,120}))?\]\]/g,(_,a,b)=>b||a).replace(/^(?:-{3,}|\*{3,})\s*$/gm,'').replace(/^#{1,6}\s+/gm,'').replace(/^>\s?/gm,'').replace(/^\s*[-*]\s+/gm,'• ')
  .replace(/\*\*([^*\n]+)\*\*/g,'$1').replace(/(^|[^*])\*([^*\n]+)\*/g,'$1$2').replace(/`([^`\n]+)`/g,'$1').trim();
const MAX_SEC=40,MAX_X=20000;
const cierraSec=l=>l.map(s=>({t:String(s.t||'').slice(0,160),x:plano(s.x).slice(0,MAX_X)})).filter(s=>s.t||s.x).slice(0,MAX_SEC);
const OTROS={arco:'Arco de la sesión',lectura:'Texto para leer',resumen:'Resumen',publico:'Lo que ven los jugadores',respuesta:'Respuesta'};   // campos con texto que no están en CPF
/* todo lo que tiene escrito una nota, para el máster */
function secciones(it){
  const c=it.campos,L=[],datos=[],marcas=v=>v.filter(e=>e.t).map(e=>(e.ok?'☑ ':'☐ ')+e.t).join('\n'),lim=t=>t.replace(/\s*\([^)]*\)/g,'');
  L.push({t:'',x:it.texto});
  for(const [k,n,q] of CPF[it.tipo]||[]){const v=c[k];if(typeof v!=='string'||!v.trim())continue;if(q==='area')L.push({t:lim(n),x:v});else datos.push(lim(n)+': '+v);}
  for(const [k,n] of CPLISTS[it.tipo]||[])if(Array.isArray(c[k]))L.push({t:lim(n),x:marcas(c[k])});
  if(it.tipo==='sesion'){
    if(Array.isArray(c.objetivos))L.push({t:'Objetivos',x:marcas(c.objetivos)});
    for(const e of c.escenas||[])if(!e.cb)L.push({t:(e.ok?'☑ ':'')+(e.t||'Escena sin título'),x:[[e.tipo&&escTipoL(e.tipo),e.lugar,e.pnj].filter(Boolean).join(' · '),e.l,e.d,e.r&&'Resumen: '+e.r].filter(Boolean).join('\n\n')||'Sin escribir'});
    if(Array.isArray(c.pendientes))L.push({t:'Pendientes',x:marcas(c.pendientes)});
  }
  if(it.tipo==='npc'&&c.stats){const s=c.stats,l=[s.ca!=null&&'CA '+s.ca,s.pg!=null&&'PG '+s.pg,s.vel&&'Velocidad '+s.vel].filter(Boolean).join(' · ');L.push({t:'Combate',x:[l,s.ataques,s.notas].filter(Boolean).join('\n')});}
  if(Array.isArray(c.inventario))L.push({t:'Inventario',x:c.inventario.map(e=>'• '+[e.n,e.c&&'×'+e.c,e.p].filter(Boolean).join(' · ')).join('\n')});
  for(const k in OTROS)if(typeof c[k]==='string'&&c[k].trim())L.push({t:OTROS[k],x:c[k]});
  if(datos.length)L.splice(1,0,{t:'',x:datos.join('\n')});
  return cierraSec(L.filter(s=>s.x&&s.x.trim()));
}
/* la imagen de un elemento. Un documento sin imagen se dibuja como carta: se guarda la hecha, porque hacerla cuesta */
const CARTAS=new Map();
function fuente(it){
  if(it.img||it.mapa)return msSrc(it.id)||msSrc(it.id,true);
  if(!tieneArte(it))return '';
  const f=it.nombre+'|'+it.texto,x=CARTAS.get(it.id);if(x&&x.f===f)return x.src;
  if(CARTAS.size>30)CARTAS.delete(CARTAS.keys().next().value);
  const src=msSrc(it.id);CARTAS.set(it.id,{f,src});return src;
}
const tieneArte=it=>!!(it.img||it.mapa||it.tipo==='handout'&&it.texto);
function nota(nid,ver){
  return cada((ver?'nv|':'nm|')+nid,900,()=>{
    const it=elemento(nid);if(!it)return null;
    if(!ver)return {id:it.id,n:cpName(it),tipo:it.tipo,tn:tipoN(it),img:ref(it.img||it.mapa,1400),sec:secciones(it)};
    const p=publica(nid);if(!p)return null;
    return {id:it.id,n:String(p.n||''),tipo:it.tipo,tn:Notas.SING[it.tipo]||'',img:ref(p.img,1400),sec:cierraSec(p.sec||[])};
  });
}
const pNotas=(nids,ver)=>Object.fromEntries([...new Set(nids)].filter(Boolean).map(id=>[id,nota(id,ver)]));
/* las imágenes que el máster ha elegido para enseñar; a los jugadores, con su nombre solo si está publicado */
const pArte=(nids,ver)=>Object.fromEntries([...new Set(nids)].map(id=>[id,cada((ver?'av|':'am|')+id,900,()=>{
  const it=elemento(id);if(!it||!tieneArte(it))return null;
  const src=fuente(it),p=ver?publica(id):null;
  return {id,n:ver?p?String(p.n||''):'':cpName(it),tn:ver?p?Notas.SING[it.tipo]||'':'':tipoN(it),img:ref(src,1400),mini:ref(src,320)};
})]));

/* ---------- buscadores (el del dispositivo y el del editor de pantallas) ---------- */
const POR_PAG=40;
function halla({que,q,tipo,de}){
  const arte=que==='arte',k=fold(String(q||'').slice(0,80)).trim(),todo=CP.filter(i=>elemento(i.id)&&(!arte||tieneArte(i)));
  const hay=new Set(todo.map(i=>i.tipo)),tipos=Notas.TIPOS.filter(t=>hay.has(t[0])).map(t=>[t[0],t[1]]);
  const enNombre=i=>fold(cpName(i)).includes(k),L=todo.filter(i=>(!hay.has(tipo)||i.tipo===tipo)&&(!k||enNombre(i)||fold(i.texto+(arte?'':' '+Object.values(i.campos).filter(v=>typeof v==='string').join(' '))).includes(k)));
  L.sort((a,b)=>k&&enNombre(b)-enNombre(a)||(!k&&!arte?b.editado-a.editado:cpName(a).localeCompare(cpName(b),'es')));   // sin buscar, las últimas notas tocadas
  const i0=Math.max(0,Math.trunc(Number(de))||0);
  return {l:L.slice(i0,i0+POR_PAG),mas:L.length>i0+POR_PAG,tipos};
}
function busca(a){
  const r=halla({...a,que:a.que==='arte'?'arte':'notas'});
  return {l:r.l.map(it=>({id:it.id,n:cpName(it),tipo:it.tipo,tn:tipoN(it),mini:ref(it.img||it.mapa,320)})),mas:r.mas,tipos:r.tipos};
}

/* ---------- mesa ---------- */
/* el orden para los jugadores: lo mismo que va a las ventanas de la mesa (ni vida ni CA, y lo oculto sin nombre). «Dejar de actualizar» también vale aquí */
function pOrdenj(v){
  return cada('oj|'+v,250,()=>{
    const f=mtFijaId(v),u=mesaEst.congelado&&!f?mesaUltimo(v).ini:mesaIniData(f);
    if(!u||!u.activo)return {act:false,ronda:0,lista:[]};   // sin empezar, lo que el máster está preparando no se enseña
    return {act:true,ronda:u.ronda||0,lista:(u.lista||[]).map(e=>e.oculto?{n:'Enemigo oculto',actual:!!e.actual,caido:false,col:'#888888',tok:''}:{n:e.n,actual:!!e.actual,caido:!!e.caido,col:e.color,tok:ref(e.tok,96)})};
  });
}
/* con la cuenta en marcha, fin es la hora a la que acaba y queda lo que faltaba al ponerla en marcha: así no hay que mandarla cada segundo. A los jugadores, solo las que están en la mesa */
const pCuentas=ver=>(ver?cuVis():CUL).map(c=>{const q=Math.max(0,Math.round((c.seg-c.acum)*10)*100);
  return {id:c.id,n:c.n,corre:!!c.corre,queda:q,fin:c.corre?Math.round((c.desde+(c.seg-c.acum)*1000)/100)*100:null,total:c.seg*1000};});
let hist={k:null,l:[]};
function tiradas(){   // leer el historial es caro: solo cuando cambia
  const k=Store.root.get(HISTKEY)||'',c=Store.campaigns.active();
  if(hist.k!==k||hist.c!==c)hist={k,c,l:tiradaTodas().reverse()};
  return hist.l;
}
const quienes=()=>[...mesaGrupoData().lista.map(j=>({id:j.id,n:j.n})),...state.order.map(id=>state.creatures.find(c=>c.id===id)).filter(c=>c&&!c.fid&&!c.fuera).map(c=>({id:c.id,n:c.name}))].slice(0,60);
function pDados(ver){
  const ult=tiradas().filter(x=>!ver||x.pub).slice(0,20).map(x=>({id:x.id,quien:x.quien,etq:x.etq,det:x.det,total:x.total,nat20:x.nat20,nat1:x.nat1,t:x.t}));
  return ver?{ult}:{on:dadosBandejaOn(),rueda:!!DB.pend,quien:cada('quien',900,quienes),ult};
}
export {IMGS,ref,reducida,cada,elemento,esPublica,tieneArte,tipoN,fuente,halla,busca,pNotas,pArte,pOrdenj,pCuentas,pDados,quienes};
