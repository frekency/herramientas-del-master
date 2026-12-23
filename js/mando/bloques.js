/* Los bloques de una pantalla que no son del combate ni de la mesa (js/mando/mando.js pinta esos): notas, imágenes, dados, cuentas atrás y texto.
   Cada función recibe lo que ha mandado la app y lo que se ha elegido en este dispositivo, y devuelve HTML. No cambian nada ni hablan con la app. */
import {esc,ic,ac,ui,sig,vacio,ESPERA,foto} from './pintar.js';

/* ---------- notas ---------- */
/* n: la nota; undefined, aún no ha llegado; null, no se puede enseñar */
function nota(n,ver,pie=''){
  if(n===undefined)return ESPERA;
  if(!n)return vacio(ver?'Aún no hay nada que enseñar aquí.':'Esta nota ya no está en la campaña.');
  return `<article class="nt"><header><h2>${esc(n.n)}</h2>${n.tn?`<p>${esc(n.tn)}</p>`:''}</header>${n.img?`<button type="button" class="ntimg" data-u="ver" data-v="${esc(n.id)}" aria-label="Ver la imagen en grande">${foto(n.img)}</button>`:''}${pie}
    ${(n.sec||[]).map(s=>`<section>${s.t?`<h3>${esc(s.t)}</h3>`:''}<p>${esc(s.x)}</p></section>`).join('')||'<p class="nota">No tiene texto.</p>'}</article>`;
}
/* B: lo buscado en ese bloque {q,tipo,l,mas,tipos,carga,mal} */
function buscador(b,B,que){
  const T=(B.tipos||[]).filter(t=>t[0]);
  return `<label class="bus">${ic('search')}<input type="search" data-c="bus" data-b="${esc(b.id)}" value="${esc(B.q)}" placeholder="${que}" aria-label="${que}" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
    ${T.length?`<div class="tipos" role="group" aria-label="Tipo">${[['','Todo'],...T].map(([k,t])=>ui('tipo',k,'bt',esc(t),`data-b="${esc(b.id)}" data-key="t-${esc(k)}" aria-pressed="${B.tipo===k}"`)).join('')}</div>`:''}`;
}
function pieBusca(b,B,nada){
  const x=`data-b="${esc(b.id)}"`;
  if(B.mal)return `<div class="masres"><p>No se ha podido buscar.</p>${ui('rebusca','','bt','Reintentar',x)}</div>`;
  if(!B.l)return ESPERA;
  if(!B.l.length)return B.carga?vacio('Buscando…'):vacio(B.q||B.tipo?'Nada coincide con la búsqueda.':nada);
  return B.mas?`<div class="masres">${ui('masres','','bt',B.carga?'Buscando…':'Ver más',x+(B.carga?' disabled':''))}</div>`:'';
}
const notas=(b,B)=>buscador(b,B,'Buscar en las notas')+`<ul class="nls">${(B.l||[]).map(n=>`<li data-key="${esc(n.id)}">${ui('nota',n.id,'nl',`${n.mini?foto(n.mini):`<span class="sinfoto">${ic('book')}</span>`}<span><b>${esc(n.n)}</b><small>${esc(n.tn)}</small></span>`,`data-b="${esc(b.id)}"`)}</li>`).join('')}</ul>`+pieBusca(b,B,'La campaña aún no tiene notas.');

/* ---------- imágenes ---------- */
const minis=(b,l)=>`<ul class="minis">${l.map(x=>`<li data-key="${esc(x.id)}">${ui('ver',x.id,'mnt',foto(x.mini)+(x.n?`<span>${esc(x.n)}</span>`:''),`data-b="${esc(b.id)}"${x.n?'':' aria-label="Ver la imagen en grande"'}`)}</li>`).join('')}</ul>`;
const galeria=(b,B)=>buscador(b,B,'Buscar imágenes')+minis(b,B.l||[])+pieBusca(b,B,'La campaña aún no tiene imágenes.');
function arte(b,A,ver){
  const l=b.nids||[];if(!l.length)return vacio('No hay imágenes elegidas.');
  if(!A||l.every(n=>A[n]===undefined))return ESPERA;
  const x=l.map(n=>A[n]).filter(Boolean);
  if(!x.length)return vacio(ver?'Aún no hay nada que enseñar aquí.':'Las imágenes elegidas ya no están en la campaña.');
  return x.length===1?ui('ver',x[0].id,'unaimg',foto(x[0].img,x[0].n)+(x[0].n?`<span>${esc(x[0].n)}</span>`:''),`data-b="${esc(b.id)}"${x[0].n?'':' aria-label="Ver la imagen en grande"'}`):minis(b,x);
}
/* enviar una nota o una imagen a una ventana. V: las ventanas abiertas; el: {nid,k} si se está eligiendo a cuál */
function enviar(nid,V,el){
  const que=[['enviar','Enviar a la ventana'],['poncapa','Añadir a la escena']],e=el&&el.nid===nid?el.k:'';
  return `<div class="env">${que.map(([k,t])=>V.length>1?ui('elige',JSON.stringify({nid,k}),'bt',t+'…',`aria-expanded="${e===k}"`):ac({k,v:V[0].n,nid},'bt',t)).join('')}
    ${e?`<div class="envv" role="group" aria-label="Elige la ventana"><p>${e==='enviar'?'¿A qué ventana?':'¿A la escena de qué ventana?'}</p>${V.map(w=>ui('envia',JSON.stringify({k:e,v:w.n,nid}),'bt',`Ventana ${w.n}${w.t?' · '+esc(w.t):''}${w.disp?' (dispositivo)':''}`)).join('')}</div>`:''}</div>`;
}
const visor=(v,img,pie)=>`<div class="visb">${ui('cierravis','','bt','Cerrar')}</div><figure>${foto(img,v.n)}${v.n||v.tn?`<figcaption><b>${esc(v.n)}</b>${v.tn?`<small>${esc(v.tn)}</small>`:''}</figcaption>`:''}</figure>${pie}`;

/* ---------- dados ---------- */
const DADOS=[4,6,8,10,12,20,100],MAX_DADOS=40;
const cuantos=g=>DADOS.reduce((s,d)=>s+(g[d]||0),0);
const unD20=g=>g[20]===1&&cuantos(g)===1;   // ventaja y desventaja: solo con un d20 suelto
const formula=(g,mod)=>DADOS.filter(d=>g[d]).map(d=>g[d]+'d'+d).join(' + ')+(mod?(mod<0?' − ':' + ')+Math.abs(mod):'');
const hora=t=>Number.isFinite(t)&&t>0?new Date(t).toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'}):'';
const firma=x=>[x.quien,x.etq].filter(Boolean).map(esc).join(' · ');
const natural=x=>x.nat20?'<span class="ch n20">20 natural</span>':x.nat1?'<span class="ch n1">1 natural</span>':'';
function ultimas(D){
  const l=D.ult||[];if(!l.length)return D.rueda?'':vacio('Aún no hay tiradas.');
  const [a,...r]=l;
  return `<div class="ultima${a.nat20?' n20':a.nat1?' n1':''}" data-key="ultima"><p>${firma(a)||'Última tirada'}</p><strong>${esc(a.total)}</strong>${natural(a)}<small>${esc(a.det||'')}</small></div>
    ${r.length?`<ol class="tiradas" data-key="tiradas">${r.map(x=>`<li data-key="${esc(x.id)}"><b>${esc(x.total)}</b><span>${firma(x)?`<span>${firma(x)}</span>`:''}<small>${esc(x.det||'')}</small></span>${natural(x)}<time>${hora(x.t)}</time></li>`).join('')}</ol>`:''}`;
}
/* E: lo elegido en este dispositivo {g:{20:1},mod,adv,quien} */
function dados(D,E,ver){
  if(!D)return ESPERA;
  const rueda=`<p class="rueda" data-key="rueda" role="status">${D.rueda?ic('d20')+' Los dados están rodando…':''}</p>`;
  if(ver)return rueda+ultimas(D);
  const n=cuantos(E.g);
  return `<div class="tirar" data-key="tirar"><div class="dds">${DADOS.map(d=>ui('dado',d,'bt',`d${d}${E.g[d]?`<b>${E.g[d]}</b>`:''}`,`aria-label="Añadir un d${d}${E.g[d]?'. Hay '+E.g[d]:''}"${n>=MAX_DADOS?' disabled':''}`)).join('')}</div>
    <div class="elegidos">${n?DADOS.filter(d=>E.g[d]).map(d=>ui('menos',d,'bt',`${E.g[d]}d${d} <i>−</i>`,`data-key="q${d}" aria-label="Quitar un d${d}"`)).join('')+ui('borradados','','bt','Borrar','data-key="borra"'):'<p class="nota">Pulsa los dados que quieras tirar.</p>'}</div>
    <div class="lin"><span>Modificador</span>${ui('mod',-1,'bt mini','−','aria-label="Restar 1"')}<b class="num modn">${sig(E.mod)}</b>${ui('mod',1,'bt mini','+','aria-label="Sumar 1"')}</div>
    ${unD20(E.g)?`<div class="adv" role="group" aria-label="Ventaja o desventaja">${[[-1,'Desventaja'],[0,'Normal'],[1,'Ventaja']].map(([v,t])=>ui('dadv',v,'bt',t,`aria-pressed="${E.adv===v}"`)).join('')}</div>`:''}
    ${(D.quien||[]).length?`<label class="de">Tira <select data-c="quien"><option value="">El máster</option>${D.quien.map(q=>`<option value="${esc(q.id)}"${E.quien===q.id?' selected':''}>${esc(q.n)}</option>`).join('')}</select></label>`:''}
    ${ui('tirar','','bt lat',n?'Tirar '+formula(E.g,E.mod):'Tirar',n&&!D.rueda?'':'disabled')}
    ${ac({k:'dadosquita'},'bt','Quitar los dados de la pantalla')}${D.on===false?'<p class="nota">La bandeja está apagada en la app: sale el resultado sin animación.</p>':''}</div>`+rueda+ultimas(D);
}

/* ---------- cuentas atrás ---------- */
const reloj=ms=>{const s=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(s/3600),d=x=>String(x).padStart(2,'0');return (h?h+':'+d(Math.floor(s/60)%60):Math.floor(s/60))+':'+d(s%60);};
/* «fin» va con la hora del ordenador: DES es lo que adelanta este aparato. El viaje del mensaje solo puede agrandarlo, así que vale el menor visto */
let DES=Infinity;const desfase=d=>{if(d<DES)DES=d;},ahora=()=>Date.now()-(DES===Infinity?0:DES);
const queda=c=>c.corre&&c.fin?c.fin-ahora():+c.queda||0;
function cuentas(L,ver){
  if(!L)return ESPERA;
  if(!L.length)return vacio(ver?'No hay ninguna cuenta atrás.':'No hay ninguna cuenta atrás. Se crean en la app, en la Pantalla del máster.');
  return `<ul class="ctas">${L.map(c=>{const q=queda(c);return `<li data-key="${esc(c.id)}" class="${q<=0?'fin':''}"><h3>${esc(c.n||'Cuenta atrás')}</h3><b class="cta"${c.corre&&c.fin?` data-fin="${+c.fin}"`:''}>${q<=0?'¡Tiempo!':reloj(q)}</b>${c.corre?'':q>0?'<small>En pausa</small>':''}
    ${ver?'':`<div class="dos">${q>0?ac({k:'cuenta',id:c.id,m:'play'},'bt',c.corre?'Pausar':'Empezar'):''}${ac({k:'cuenta',id:c.id,m:'reset'},'bt','Reiniciar')}</div>`}</li>`;}).join('')}</ul>`;
}
/* el segundero: lo lleva el dispositivo */
function late(){for(const e of document.querySelectorAll('.cta[data-fin]')){const q=+e.dataset.fin-ahora(),t=q<=0?'¡Tiempo!':reloj(q);if(e.textContent!==t){e.firstChild.data=t;e.parentNode.classList.toggle('fin',q<=0);}}}

const texto=b=>b.tx?`<p class="libre">${esc(b.tx)}</p>`:vacio('Este texto está vacío.');
export {nota,notas,galeria,arte,enviar,visor,dados,DADOS,MAX_DADOS,unD20,cuantos,cuentas,late,desfase,texto};
