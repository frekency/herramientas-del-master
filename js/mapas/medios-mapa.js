import {esc} from '../nucleo/utilidades-iniciales.js';
/* ---------- los archivos animados de un mapa: de dónde salen ----------
   Un vídeo (WebM, MP4) o una imagen (GIF, WebP, PNG) para tres cosas: el fondo de un mapa, un efecto que lo cubre entero y un objeto. Se guarda solo su dirección: un enlace https o, en la app, 'a:' y el
   nombre de un archivo de la carpeta de ambientes (ObjetosMapa.medioOk). El archivo no se sube a la cuenta. */
const carpeta=()=>window.__AppShell&&window.__AppShell.audios;
const VISUAL=/\.(?:mp4|webm|ogv|m4v|gif|webp|png|jpe?g|apng|avif)$/i,IMAGEN=/\.(?:gif|webp|png|jpe?g|apng|avif)(?:[?#].*)?$/i;
const NO_VA='No se puede cargar: o es la dirección de una página y no del archivo, o esa web no deja enlazarlo';
/* abre lo que haya en esa dirección → {el: <img> o <video>, v: si es un vídeo, w, h}, o null. Por la terminación o, si no la dice, probando */
function abreMedio(u){
  const src=ObjetosMapa.direccion(u),es=ObjetosMapa.esVideo({u});if(!src)return Promise.resolve(null);
  const img=()=>new Promise(ok=>{const e=new Image();e.alt='';e.draggable=false;e.referrerPolicy='no-referrer';e.onload=()=>ok({el:e,v:false,w:e.naturalWidth,h:e.naturalHeight});e.onerror=()=>ok(null);e.src=src;});
  const vid=()=>new Promise(ok=>{const e=document.createElement('video');e.muted=e.defaultMuted=true;e.loop=e.autoplay=e.playsInline=true;e.onloadeddata=()=>ok(e.videoWidth?{el:e,v:true,w:e.videoWidth,h:e.videoHeight}:null);e.onerror=()=>ok(null);e.src=src;});
  return es?vid():IMAGEN.test(u)?img():img().then(r=>r||vid());
}
/* un fotograma de un vídeo → {w, h, b: la imagen, o null si su web no deja leerla}, o null si no se puede abrir. cors: pide permiso para leerlo (sin él, solo se sabe lo que mide) */
function fotograma(src,cors){
  return new Promise(ok=>{
    const v=document.createElement('video');let ya=false;
    const fin=r=>{if(ya)return;ya=true;clearTimeout(t);v.onerror=v.onloadeddata=v.onseeked=null;v.removeAttribute('src');v.load();ok(r);};
    const saca=()=>{if(ya)return;const w=v.videoWidth,h=v.videoHeight;if(!w||!h)return fin(null);
      try{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(v,0,0);c.toBlob(b=>fin({w,h,b}),'image/png');}catch{fin({w,h,b:null});}};
    const t=setTimeout(saca,20000);
    v.muted=true;v.playsInline=true;v.preload='auto';if(cors)v.crossOrigin='anonymous';
    // un poco después del principio: muchos empiezan en negro
    v.onloadeddata=()=>{const s=Number.isFinite(v.duration)?Math.min(.5,v.duration/10):0;if(!s)return saca();v.onseeked=saca;setTimeout(saca,3000);v.currentTime=s;};
    v.onerror=()=>fin(null);v.src=src;});
}
// ¿se mueve esa imagen? Por las marcas de su archivo
async function seMueve(b){
  if(!/^image\/(gif|webp|png)$/.test(b.type))return false;const D=new Uint8Array(await b.slice(0,b.type==='image/gif'?4<<20:4096).arrayBuffer());
  const busca=(...m)=>{let n=0;for(let i=0;i+m.length<=D.length;i++)if(m.every((x,k)=>D[i+k]===x))n++;return n;};
  return b.type==='image/gif'?busca(0x21,0xf9,4)>1:b.type==='image/webp'?busca(0x41,0x4e,0x49,0x4d)>0:busca(0x61,0x63,0x54,0x4c)>0;
}
// un archivo del ordenador, si también está en la carpeta de ambientes: su dirección, o ''
async function enCarpeta(n){
  const A=carpeta(),u='a:'+n;if(!A||!ObjetosMapa.medioOk(u))return '';
  try{return (await A.lista()).includes(n)?u:'';}catch{return '';}
}
/* ---------- los campos para elegir uno ---------- */
const campoMedio=(u='')=>{const A=!!carpeta(),loc=u.startsWith('a:');
  return `<label class="op-c">Dirección del archivo (GIF, WebP, PNG, WebM o MP4)<input type="text" inputmode="url" name="u" class="askin noi18n" maxlength="480" autocomplete="off" spellcheck="false" placeholder="https://…" value="${A&&loc?'':esc(u)}"></label>`
    +(A?`<div class="op-carp"><label class="op-c">O de tu carpeta de ambientes<select name="ar" class="noi18n"><option value="">Elige un archivo…</option>${loc?`<option selected value="${esc(u.slice(2))}">${esc(u.slice(2))}</option>`:''}</select></label><button type="button" class="btn sm ghost" data-carpeta>Cambiar la carpeta…</button></div>`:'')
    +`<p class="hint" data-av role="status">${A?'Clic derecho sobre la imagen o el vídeo, copia su dirección y pégala aquí, o elige un archivo de tu carpeta.':'Clic derecho sobre la imagen o el vídeo, copia su dirección y pégala aquí.'}</p>`;};
/* los pone en marcha en ese formulario. alCambiar(r, u): r, lo de abreMedio; null, mientras carga o si no vale. → {mira(): vuelve a cargar lo que haya} */
function mandosMedio(f,alCambiar){
  const e=f.elements,av=f.querySelector('[data-av]'),A=carpeta();let turno=0,espera=0;
  async function mira(){
    clearTimeout(espera);const u=e.ar&&e.ar.value?'a:'+e.ar.value:e.u.value.trim(),t=++turno;alCambiar(null,'');if(!u){av.textContent='';return;}
    if(!ObjetosMapa.medioOk(u)){av.textContent='Pega la dirección de una imagen o de un vídeo: empieza por https://';return;}
    if(!ObjetosMapa.direccion(u)){av.textContent='Ese archivo está en la carpeta de ambientes de la app de escritorio: aquí no se puede ver';return;}
    av.textContent='Cargando…';const r=await abreMedio(u);if(t!==turno)return;
    av.textContent=r?'':navigator.onLine===false&&!u.startsWith('a:')?'No hay conexión':NO_VA;if(r)alCambiar(r,u);
  }
  async function archivos(elige){
    try{if(elige)await A.elegir();const v=e.ar.value,L=(await A.lista()).filter(n=>VISUAL.test(n)&&ObjetosMapa.medioOk('a:'+n));
      e.ar.innerHTML=`<option value="">${L.length?'Elige un archivo…':'No hay vídeos ni imágenes'}</option>`+[...(v&&!L.includes(v)?[v]:[]),...L].map(n=>`<option${n===v?' selected':''}>${esc(n)}</option>`).join('');}catch{}
  }
  e.u.addEventListener('input',()=>{if(e.ar)e.ar.value='';turno++;alCambiar(null,'');clearTimeout(espera);espera=setTimeout(mira,250);});
  if(e.ar){e.ar.addEventListener('change',()=>{if(e.ar.value)e.u.value='';mira();});f.querySelector('[data-carpeta]').addEventListener('click',()=>archivos(true));archivos();}
  return {mira};
}
/* la ventana para elegir el fondo animado de un mapa o, con ef:true, un efecto que lo cubre. x: lo que ya hubiera. → {u, v?, w, h} y, en un efecto, {n, o, m, b} (Plano), o null si se cancela */
const nombreDe=u=>{let s=u.startsWith('a:')?u.slice(2):'';if(!s)try{s=decodeURIComponent(new URL(u).pathname.split('/').pop());}catch{}return s.replace(/\.\w{2,5}$/,'').replace(/[-_+]+/g,' ').replace(/\s+/g,' ').trim().slice(0,40);};
function pideMedio(titulo,x,{ef}={}){
  return new Promise(res=>{
    const d=document.createElement('dialog');d.className='ask op-dlg';d.setAttribute('aria-labelledby','opm-t');
    d.innerHTML=`<form><p class="askt" id="opm-t">${esc(titulo)}</p>${campoMedio(x?x.u:'')}
      <div class="op-mas" hidden><div class="op-pre"><div class="op-ve op-entero"></div></div>
        <div class="op-ds">${ef?`<label class="op-c">Nombre<input type="text" name="n" class="askin noi18n" maxlength="40" autocomplete="off" value="${x?esc(x.n):''}"></label>
          <label class="op-c"><span>Opacidad <output data-o></output></span><input type="range" name="o" aria-label="Opacidad, en tanto por ciento" min="5" max="100" step="5" value="${x&&x.o||100}"></label>
          <label class="op-c">Dónde se ve<select name="b"><option value="">Encima de las fichas</option><option value="1"${x&&x.b?' selected':''}>Debajo de las fichas</option></select></label>
          <label class="op-c">Cómo se mezcla<select name="m"><option value="">Normal, respeta su transparencia</option><option value="pantalla"${x&&x.m?' selected':''}>Aclara: quita el fondo negro</option></select></label>`
        :'<p class="hint">Se repite sin parar y sin sonido, justo encima de la imagen del mapa. La imagen se queda para cuando el vídeo no esté disponible.</p>'}</div></div>
      <div class="inline askrow"><button type="button" class="btn ghost" data-no>Cancelar</button><button type="submit" class="btn primary" disabled>${x?'Guardar':'Añadir'}</button></div></form>`;
    const f=d.firstElementChild,e=f.elements,ve=d.querySelector('.op-ve'),si=d.querySelector('[type=submit]');let r=null,url='',hecho=false,tocado=!!x;
    const mezcla=()=>{if(!ef)return;d.querySelector('[data-o]').textContent=e.o.value+' %';if(r)Object.assign(r.el.style,{opacity:e.o.value/100,mixBlendMode:e.m.value?'screen':''});};
    const M=mandosMedio(f,(q,u)=>{r=q;url=u;si.disabled=!q;d.querySelector('.op-mas').hidden=!q;ve.replaceChildren(...(q?[q.el]:[]));if(q){if(ef&&!tocado)e.n.value=nombreDe(u);mezcla();if(q.v)q.el.play().catch(()=>{});}});
    const fin=v=>{if(hecho)return;hecho=true;ve.replaceChildren();res(v);d.close();d.remove();};
    if(ef){e.n.addEventListener('input',()=>{tocado=true;});e.o.addEventListener('input',mezcla);e.m.addEventListener('change',mezcla);}
    d.querySelector('[data-no]').addEventListener('click',()=>fin(null));d.addEventListener('close',()=>fin(null));
    f.addEventListener('submit',ev=>{ev.preventDefault();if(r)fin({u:url,...(r.v?{v:1}:{}),w:r.w,h:r.h,...(ef?{n:e.n.value.trim()||'Efecto',o:+e.o.value,m:e.m.value,b:!!e.b.value}:{})});});
    document.body.append(d);d.showModal();mezcla();e.u.focus();if(x)M.mira();
  });
}
export {campoMedio,mandosMedio,pideMedio,fotograma,seMueve,enCarpeta,nombreDe as medioNombre};
