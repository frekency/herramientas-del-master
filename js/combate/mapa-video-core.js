window.MapaVideo=(()=>{
/* Los vídeos y las imágenes animadas de un mapa: su fondo en movimiento, los efectos que lo cubren entero (lluvia, niebla) y los objetos que son un vídeo. Lo usan la sección «Mapas», el tablero y la
   página de la mesa (desktop/mesa.html), que lo carga suelto: solo necesita ObjetosMapa (js/combate/objetos-mapa-core.js). Lo que hay que poner lo prepara Plano.medios (js/combate/plano-core.js):
   {fondo: [pieza…], medio: [pieza…], sobre: [pieza…], q: 1 si va quieto}: detrás de todo, encima del mapa y encima de las fichas
     pieza: {src: su dirección (ObjetosMapa.direccion), v: 1 si es un vídeo, x, y, w, h: su sitio, en tanto por ciento del mapa, g: su giro, o: su opacidad (1), m: 'pantalla' si aclara,
       f: cómo se encaja ('fill', 'cover', 'contain'), rep: 1 si, cuando no llega, hay que dejar marcado su sitio}

   Cada vídeo se reproduce una sola vez, aparte, y se copia en un <canvas> por cada sitio donde sale: veinte antorchas iguales gastan como una, van a la vez y, al rehacer la escena de la mesa, el lienzo
   nuevo nace ya con el fotograma que toca, sin parpadeo. Un vídeo que no se ve se para; uno que ya no usa nadie se suelta a los pocos segundos. Siempre van sin sonido y en bucle.
   crea(pieza, {quieto}) → su elemento, que se cuida solo · capa(caja, {quieto}) → {pon(piezas)}, que conserva los elementos que siguen · estratos({quieto}) → {el: {fondo, medio, sobre}, pon(medios)} */
const O=window.ObjetosMapa,PASO=30,SUELTA=4000,LADO={fill:2560,cover:1920,contain:720};   // PASO: los ms entre dos copias, como poco
const VID=new Map(),menos=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion:reduce)'):{matches:false};let raf=0,ult=0;
const ahora=()=>performance.now();
function video(src){
  let f=VID.get(src);if(f)return f;const v=document.createElement('video');
  v.muted=v.defaultMuted=true;v.loop=true;v.playsInline=true;v.preload='auto';v.disableRemotePlayback=true;
  VID.set(src,f={v,usos:new Set(),mal:false,sin:0,pide:0});
  v.addEventListener('loadeddata',()=>{f.mal=false;for(const u of f.usos)copia(u,f);});
  v.addEventListener('error',()=>{f.mal=true;for(const u of f.usos)falta(u);});
  v.src=src;return f;
}
function copia(u,f){
  const {v}=f,w=v.videoWidth,h=v.videoHeight;if(v.readyState<2||!w||!h)return;
  const k=Math.min(1,u.max/Math.max(w,h)),W=Math.max(1,Math.round(w*k)),H=Math.max(1,Math.round(h*k)),c=u.cv;
  if(c.width!==W||c.height!==H){c.width=W;c.height=H;}else u.g.clearRect(0,0,W,H);
  u.g.drawImage(v,0,0,W,H);u.t=v.currentTime;
}
// el vídeo no llega: un objeto deja marcado su sitio; un fondo o un efecto, nada
function falta(u){
  u.g.clearRect(0,0,u.cv.width,u.cv.height);if(!u.rep)return;const im=new Image();
  im.onload=()=>{u.cv.width=u.cv.height=96;u.g.drawImage(im,0,0,96,96);u.t=-1;};im.src=O.REPUESTO;
}
const aLaVista=c=>{const r=c.getBoundingClientRect();return r.width>0&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight;};
function vuelta(){
  raf=0;const t=ahora();if(t-ult<PASO-4)return marcha();ult=t;
  for(const [src,f] of VID){
    for(const u of f.usos){if(u.cv.isConnected)u.puesto=true;else if(u.puesto||t-u.t0>20000)f.usos.delete(u);}
    if(!f.usos.size){if(!f.sin)f.sin=t;else if(t-f.sin>SUELTA){VID.delete(src);f.v.pause();f.v.removeAttribute('src');f.v.load();}continue;}
    f.sin=0;if(f.mal)continue;
    const V=[...f.usos].filter(u=>u.puesto&&aLaVista(u.cv)),anda=!menos.matches&&V.some(u=>!u.quieto());
    if(anda&&f.v.paused){if(t-f.pide>1000){f.pide=t;f.v.play().catch(()=>{});}}else if(!anda&&!f.v.paused)f.v.pause();
    for(const u of V)if(u.t!==f.v.currentTime)copia(u,f);}
  marcha();
}
function marcha(){if(!raf&&VID.size)raf=requestAnimationFrame(vuelta);}
// apunta un lienzo a su vídeo; se vuelve a llamar si el lienzo cambia de sitio en la página
function sigue(u){const f=video(u.src);u.puesto=false;u.t0=ahora();f.usos.add(u);if(f.mal)falta(u);else copia(u,f);marcha();}
if(typeof addEventListener==='function')addEventListener('online',()=>{for(const f of VID.values())if(f.mal){f.mal=false;f.v.load();}});
const USO=new WeakMap();
function coloca(e,i){
  const p=v=>v+'%';Object.assign(e.style,{position:'absolute',left:p(i.x),top:p(i.y),width:p(i.w),height:p(i.h),maxWidth:'none',objectFit:i.f||'contain',pointerEvents:'none',
    transform:i.g?`rotate(${i.g}deg)`:'',opacity:i.o==null?'':String(i.o),mixBlendMode:i.m==='pantalla'?'screen':''});
}
function crea(i,{quieto=()=>false}={}){
  const src=O.direccion(i.src);let e;
  if(i.v&&src){e=document.createElement('canvas');e.width=e.height=1;const u={cv:e,g:e.getContext('2d'),src,max:LADO[i.f]||LADO.contain,quieto,rep:!!i.rep,t:-1,t0:0,puesto:false};USO.set(e,u);sigue(u);}
  else{e=new Image();e.alt='';e.draggable=false;e.referrerPolicy='no-referrer';e.onerror=()=>{e.onerror=null;if(i.rep)e.src=O.REPUESTO;else e.hidden=true;};
    if(src||i.rep)e.src=src||O.REPUESTO;else e.hidden=true;}
  e.classList.add('mv-m');coloca(e,i);return e;
}
function capa(caja,o){
  let M=new Map();
  return {pon(L){
    const N=new Map(),n=new Map();let ant=null;
    for(const i of L){
      const b=[i.v?1:0,i.f||'',i.src].join('|'),c=n.get(b)||0,k=b+'|'+c;n.set(b,c+1);let e=M.get(k);
      if(e){coloca(e,i);if(!e.isConnected&&USO.has(e))sigue(USO.get(e));}else e=crea(i,o);
      const sig=ant?ant.nextSibling:caja.firstChild;if(sig!==e)caja.insertBefore(e,sig);ant=e;N.set(k,e);}
    for(const [k,e] of M)if(!N.has(k))e.remove();
    M=N;}};
}
const ESTRATOS=['fondo','medio','sobre'];
function estratos(o){
  const el={},C={};for(const n of ESTRATOS){const d=el[n]=document.createElement('div');d.className=`mv-capa mv-${n} nou`;d.setAttribute('aria-hidden','true');C[n]=capa(d,o);}
  return {el,pon(m){for(const n of ESTRATOS)C[n].pon(m&&m[n]||[]);},quita(){for(const n of ESTRATOS){C[n].pon([]);el[n].remove();}}};
}
// para los tests: cuántos vídeos hay en marcha y cuántos sitios los enseñan
const estado=()=>[...VID].map(([src,f])=>({src,usos:f.usos.size,anda:!f.v.paused,mal:f.mal}));
return {ESTRATOS,crea,capa,estratos,estado};
})();
