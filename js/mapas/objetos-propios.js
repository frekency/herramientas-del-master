import './generador-mapas.js';   // cadena de evaluación (js/main.js): va tras el Generador de mapas y antes de gestor-mapas
import {esc} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {PREFS} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {PREFKEY} from '../nucleo/impresion.js';
import {SB,SB_USER} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {webpAnimado} from './webp-animado.js';
import {camposHace,mandosHace} from './propiedades-objeto.js';
/* ---------- los objetos del máster: imágenes de internet (PNG, GIF, WebP) en el catálogo de objetos de los mapas ----------
   - El catálogo (nombre, clase, casillas que ocupa, ajuste del dibujo dentro de ellas, enlace y con qué nace: luz, obstáculo y sonido) va en las preferencias de la cuenta (PREFS.objetos): sale en todas las campañas y dispositivos. Solo se guarda el enlace; la imagen la carga
     quien la enseña. Cada mapa lleva además lo suyo de los que usa (`im` del plano), así que quitar uno del catálogo no lo quita de los mapas.
   - «Guardar una copia» (opcional): la imagen reducida, por si el enlace deja de ir. Van aparte, en el bloque «objetos» de la cuenta ({id: data URL}; supabase/objetos.sql). Con copia, se usa la
     copia. Un GIF se convierte en un WebP animado: menos peso y se mueve igual en la mesa y en los dispositivos. No pasa de COPIA caracteres, que es lo que un dispositivo recibe sin volver a comprimir
     (reducida, js/solo-app/mandos-datos.js).
   Quien dibuja no sabe nada de esto: pregunta a ObjetosMapa.elemento, que los conoce desde ObjetosMapa.cuenta. */
const COPIASKEY='objetos-mapa-v1',COPIA=145000,MAX=200,MAX_COPIAS=3500000;
const lista=()=>(Array.isArray(PREFS.objetos)?PREFS.objetos:[]).map(o=>ObjetosMapa.propioOk(o)).filter(Boolean).slice(0,MAX);
const copias=()=>{try{const o=JSON.parse(Store.root.get(COPIASKEY)||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:{};}catch{return {};}};
const refresca=()=>ObjetosMapa.cuenta(lista(),copias());
function guarda(L){PREFS.objetos=L;Store.set(PREFKEY,JSON.stringify(PREFS));refresca();}
refresca();
document.addEventListener('hdm-prefs',refresca);document.addEventListener('hdm-objetos',refresca);
// una imagen que no llega (sin conexión, la web la quitó o no deja enlazarla) deja su sitio marcado; al volver la conexión se intenta otra vez
document.addEventListener('error',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('pl-img')&&t.getAttribute('href')!==ObjetosMapa.REPUESTO)t.setAttribute('href',ObjetosMapa.REPUESTO);},true);
addEventListener('online',()=>{for(const t of document.querySelectorAll('image.pl-img')){const x=ObjetosMapa.elemento(t.dataset.k);if(x)t.setAttribute('href',ObjetosMapa.fuente(x));}});

/* ---------- la copia ---------- */
const ERR={url:'Pega la dirección de una imagen: empieza por https://',pagina:'Esa dirección es de una página, no de la imagen: clic derecho sobre ella y «Copiar dirección de la imagen»',grande:'La imagen pesa demasiado',red:'No se ha podido descargar'};
async function bytes(u){
  const S=window.__AppShell&&window.__AppShell.mapas;
  if(S){const r=await S.bajar(u);if(!r||!r.ok)throw new Error(ERR[r&&r.error]||ERR.red);return new Blob([r.datos],{type:r.tipo});}
  let r;try{r=await fetch(u,{credentials:'omit',referrerPolicy:'no-referrer'});}catch{throw new Error('Esa web no deja copiar sus imágenes desde el navegador. Desde la app de escritorio sí se puede');}
  if(!r.ok)throw new Error(ERR.red);return r.blob();
}
const aData=b=>new Promise((ok,ko)=>{const l=new FileReader();l.onload=()=>ok(l.result);l.onerror=()=>ko(new Error(ERR.red));l.readAsDataURL(b);});
const lienzo=(w,h,lado)=>{const k=Math.min(1,lado/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));return c;};
const aWebp=(c,q)=>new Promise((ok,ko)=>c.toBlob(b=>b&&b.type==='image/webp'?ok(b):ko(new Error('Este navegador no sabe hacer la copia: usa Chrome, Edge o la app de escritorio')),'image/webp',q));
const NIVELES=[[256,72,.7],[192,72,.6],[160,60,.5],[128,48,.45],[96,36,.4]],PASO=75;   // lado, fotogramas y calidad: se baja hasta que quepa. PASO: los ms que dura un fotograma, como poco
async function copiaDe(u){
  const b=await bytes(u);let dec=null;
  if(/^image\/(gif|webp|png)$/.test(b.type)&&window.ImageDecoder)try{dec=new ImageDecoder({data:await b.arrayBuffer(),type:b.type});await dec.tracks.ready;await dec.completed;}catch{dec=null;}
  const n=dec&&dec.tracks.selectedTrack?dec.tracks.selectedTrack.frameCount:1;
  if(n<2&&b.type==='image/gif'&&!window.ImageDecoder)throw new Error('Este navegador no sabe copiar un GIF: usa Chrome, Edge o la app de escritorio');
  if(n<2){
    const im=new Image(),o=URL.createObjectURL(b);try{im.src=o;await im.decode();for(const [l,,q] of NIVELES){const c=lienzo(im.naturalWidth,im.naturalHeight,l);c.getContext('2d').drawImage(im,0,0,c.width,c.height);const d=await aData(await aWebp(c,Math.max(.6,q+.1)));if(d.length<=COPIA)return d;}}finally{URL.revokeObjectURL(o);if(dec)dec.close();}
    throw new Error(ERR.grande);}
  try{
    let dura=0;for(let i=0;i<n;i++){const {image:f}=await dec.decode({frameIndex:i});dura+=(f.duration||100000)/1000;f.close();}
    for(const [l,max,q] of NIVELES){
      const paso=Math.max(1,n/max,n*PASO/dura),F=[];let sig=0,c=null,ms=0;
      for(let i=0;i<n;i++){const {image:f}=await dec.decode({frameIndex:i}),d=(f.duration||100000)/1000;
        if(i>=Math.floor(sig)){if(F.length)F[F.length-1].ms=ms;ms=0;sig+=paso;c=c||lienzo(f.displayWidth,f.displayHeight,l);const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.drawImage(f,0,0,c.width,c.height);F.push({d:new Uint8Array(await (await aWebp(c,q)).arrayBuffer()),ms:0});}
        ms+=d;f.close();}
      F[F.length-1].ms=ms;const d=await aData(new Blob([webpAnimado(F,c.width,c.height)],{type:'image/webp'}));if(d.length<=COPIA)return d;}
  }finally{dec.close();}
  throw new Error(ERR.grande);
}
/* ¿admite la cuenta las copias? Hace falta la clave «objetos» en datos_usuario (supabase/objetos.sql): sin ella se quedarían sin subir */
async function admite(){
  if(!SB||!SB_USER)return true;
  const {error}=await SB.from('datos_usuario').insert({clave:'objetos',valor:{}});
  if(!error)await SB.from('datos_usuario').delete().eq('user_id',SB_USER.id).eq('clave','objetos');   // era solo la prueba: la fila la pone la sincronización
  if(error&&error.code==='23514')throw new Error('Para guardar copias falta ejecutar supabase/objetos.sql en Supabase. El enlace sí se guarda');
  return true;   // la admite, ya estaba o no hay conexión: la sincronización lo resuelve
}
function ponCopia(id,d){
  const C=copias();if(d)C[id]=d;else if(id in C)delete C[id];else return;
  const j=JSON.stringify(C);if(d&&j.length>MAX_COPIAS)throw new Error('No caben más copias en la cuenta: quita alguna');
  Store.root.set(COPIASKEY,j);refresca();
}

/* ---------- añadir y cambiar ---------- */
const nombreDe=u=>{try{return decodeURIComponent(new URL(u).pathname.split('/').pop()).replace(/\.\w{2,5}$/,'').replace(/[-_+]+/g,' ').replace(/\s+/g,' ').trim();}catch{return '';}};
const TAM=[[.5,'0,75 m'],[1,'1,5 m'],[2,'3 m'],[3,'4,5 m'],[4,'6 m'],[6,'9 m'],[8,'12 m']];
/* la ventana para añadir uno (o cambiar el que se diga). Primero solo el enlace; lo demás sale cuando la imagen ha cargado. En la vista previa, el recuadro es el hueco que ocupa:
   la imagen se agranda con la barra (o la rueda) y se arrastra (o con las flechas) para que lo que se ve llene ese hueco aunque traiga bordes transparentes. Uno que solo está en un mapa vuelve al catálogo. → el objeto, o null si se cancela o se quita */
function objetoPropio(id){
  const suyo=id&&lista().find(o=>o.id===id),x=suyo||(id?ObjetosMapa.elemento(id):null),C=copias(),A={z:x&&x.z||1,dx:x&&x.dx||0,dy:x&&x.dy||0};
  return new Promise(res=>{
    const d=document.createElement('dialog');d.className='ask op-dlg';d.setAttribute('aria-labelledby','op-t');
    d.innerHTML=`<form><p class="askt" id="op-t">${x?'Cambiar el objeto':'Añadir un objeto de internet'}</p>
      <label class="op-c">Dirección de la imagen (PNG, GIF o WebP)<input type="url" name="u" class="askin noi18n" maxlength="480" autocomplete="off" placeholder="https://…" value="${x?esc(x.u):''}"></label>
      <p class="hint" data-av role="status">Clic derecho sobre la imagen, «Copiar dirección de la imagen», y pégala aquí.</p>
      <div class="op-mas" hidden><div class="op-pre"><div class="op-ve" tabindex="0" role="group" aria-label="Vista previa: arrastra o usa las flechas para mover el dibujo dentro del hueco"><img alt="" draggable="false" referrerpolicy="no-referrer"><i class="op-hueco"></i></div>
        <label class="op-c"><span>Tamaño del dibujo <output data-z></output></span><input type="range" name="z" aria-label="Tamaño del dibujo, en tanto por ciento" min="25" max="${ObjetosMapa.ZOOM*100}" step="5"></label>
        <p class="hint">El recuadro es lo que ocupa. Arrastra el dibujo para centrarlo.</p><button type="button" class="btn ghost" data-op="reaj">Volver al 100 %</button></div><div class="op-ds">
        <label class="op-c">Nombre<input type="text" name="n" class="askin noi18n" maxlength="40" autocomplete="off" value="${x?esc(x.n):''}"></label>
        <label class="op-c">Categoría<select name="g">${ObjetosMapa.GRUPOS.map(g=>`<option${x&&x.g===g?' selected':''}>${g}</option>`).join('')}</select></label>
        <label class="op-c">Espacio que ocupa<select name="t">${TAM.map(([v,n])=>`<option value="${v}"${v===(x?x.t:1)?' selected':''}>${n}</option>`).join('')}</select></label>
        <label class="chk" title="Una versión reducida en tu cuenta, por si el enlace deja de funcionar"><input type="checkbox" name="c"${x&&C[x.id]?' checked':''}> Guardar una copia</label></div>
        <details class="op-det"${x&&(x.b||x.lz||x.so)?' open':''}><summary>Luz, obstáculo y sonido</summary><div class="op-ds">${camposHace(x?{luz:x.lz,b:x.b,so:x.so}:{})}<p class="hint">Así nacen los que pongas desde ahora. Los que ya están en un mapa se cambian pulsándolos.</p></div></details></div>
      <div class="inline askrow">${suyo?'<button type="button" class="btn ghost" data-op="quita">Quitar del catálogo</button>':''}<button type="button" class="btn ghost" data-op="no">Cancelar</button><button type="submit" class="btn primary" disabled>${x?'Guardar':'Añadir'}</button></div></form>`;
    const f=d.firstElementChild,e=f.elements,im=d.querySelector('img'),av=d.querySelector('[data-av]'),mas=d.querySelector('.op-mas'),si=d.querySelector('[type=submit]');
    let hecho=false,turno=0,url='',tocado=!!x,ocupado=false;
    // el ajuste del dibujo, sobre un hueco de la mitad de la vista
    const ve=d.querySelector('.op-ve'),hu=d.querySelector('.op-hueco'),tope=(v,a,b)=>Math.round(Math.min(b,Math.max(a,v))*100)/100;
    const ajusta=o=>{Object.assign(A,o);A.z=tope(A.z,.25,ObjetosMapa.ZOOM);A.dx=tope(A.dx,-2,2);A.dy=tope(A.dy,-2,2);const p=A.z*50;
      im.style.cssText=`width:${p}%;height:${p}%;left:${50+A.dx*50-p/2}%;top:${50+A.dy*50-p/2}%`;e.z.value=A.z*100;d.querySelector('[data-z]').textContent=Math.round(A.z*100)+' %';
      hu.style.setProperty('--n',Math.max(1,+e.t.value));d.querySelector('[data-op=reaj]').disabled=A.z===1&&!A.dx&&!A.dy;};
    e.z.addEventListener('input',()=>ajusta({z:e.z.value/100}));e.t.addEventListener('change',()=>ajusta());
    ve.addEventListener('wheel',ev=>{ev.preventDefault();ajusta({z:A.z+(ev.deltaY<0?.1:-.1)});},{passive:false});
    ve.addEventListener('keydown',ev=>{const m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[ev.key];if(m){ev.preventDefault();ajusta({dx:A.dx+m[0]*.05,dy:A.dy+m[1]*.05});}});
    ve.addEventListener('pointerdown',ev=>{if(ev.button)return;ev.preventDefault();ve.focus();ve.setPointerCapture(ev.pointerId);const l=hu.offsetWidth,o={x:ev.clientX,y:ev.clientY,...A},mv=q=>ajusta({dx:o.dx+(q.clientX-o.x)/l,dy:o.dy+(q.clientY-o.y)/l}),ya=()=>{ve.removeEventListener('pointermove',mv);ve.removeEventListener('pointerup',ya);ve.removeEventListener('pointercancel',ya);};
      ve.addEventListener('pointermove',mv);ve.addEventListener('pointerup',ya);ve.addEventListener('pointercancel',ya);});
    ajusta();const H=mandosHace(f);
    const fin=v=>{if(hecho)return;hecho=true;H.fin();res(v);d.close();d.remove();};
    const prueba=()=>{
      const u=e.u.value.trim(),t=++turno;url='';si.disabled=true;mas.hidden=true;if(!u){av.textContent='';return;}
      if(!ObjetosMapa.ENLACE.test(u)){av.textContent=ERR.url;return;}
      av.textContent='Cargando…';im.onload=()=>{if(t!==turno)return;url=u;av.textContent='';mas.hidden=false;si.disabled=false;if(!tocado)e.n.value=nombreDe(u).slice(0,40);};
      im.onerror=()=>{if(t===turno)av.textContent=navigator.onLine===false?'No hay conexión':'No se puede cargar: o es la dirección de una página y no de la imagen, o esa web no deja enlazarla';};im.src=u;};
    e.u.addEventListener('input',prueba);e.n.addEventListener('input',()=>{tocado=true;});
    d.addEventListener('click',ev=>{const b=ev.target.closest('[data-op]');if(!b)return;if(b.dataset.op==='reaj'){ajusta({z:1,dx:0,dy:0});return;}if(b.dataset.op==='quita'){guarda(lista().filter(o=>o.id!==x.id));try{ponCopia(x.id,null);}catch{}toast(`«${x.n}» ya no está en el catálogo. Los mapas que lo usan lo conservan`);}fin(null);});
    d.addEventListener('cancel',()=>fin(null));d.addEventListener('close',()=>fin(null));
    f.addEventListener('submit',async ev=>{
      ev.preventDefault();if(!url||ocupado)return;const h=H.lee();if(!h){d.querySelector('.op-det').open=true;return;}
      const o=ObjetosMapa.propioOk({id:x?x.id:ObjetosMapa.idDe(url),n:e.n.value.trim()||'Objeto',g:e.g.value,t:+e.t.value,u:url,...A,b:h.b,lz:h.luz,so:h.so}),L=lista(),i=L.findIndex(q=>q.id===o.id);
      if(i<0&&L.length>=MAX){av.textContent=`Como mucho, ${MAX} objetos`;return;}
      const quiere=e.c.checked,hay=!!C[o.id]&&!!x&&x.u===url;let copia=null,mal='';
      if(quiere&&!hay){ocupado=true;si.disabled=true;av.textContent='Haciendo la copia…';try{await admite();copia=await copiaDe(url);}catch(q){mal=q.message||ERR.red;}ocupado=false;if(hecho)return;}
      try{if(copia)ponCopia(o.id,copia);else if(!hay||!quiere)ponCopia(o.id,null);}catch(q){mal=q.message;}
      if(i<0)L.push(o);else L[i]=o;guarda(L);fin(o);
      if(mal)toast(`«${o.n}» se ha guardado con su enlace, sin copia. ${mal}`,9000);});
    document.body.append(d);d.showModal();e.u.focus();if(x)prueba();
  });
}
export {COPIASKEY,objetoPropio,lista as objetosPropios,copiaDe as opCopiaDe};
