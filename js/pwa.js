
/* PWA: solo en la web (no en la app de escritorio) y con http(s). Si falla, la app funciona igual. */
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)&&!window.__AppShell){addEventListener('load',()=>{try{navigator.serviceWorker.register('sw.js').catch(()=>{});}catch(e){}});}

/* Pantalla completa (móvil y tablet), para verlo como una app: el botón de la barra de secciones usa la API del navegador. Se oculta en el
   ordenador (puntero fino), en la app instalada / de escritorio y si ya estás en pantalla completa por otro medio. En el iPhone, donde Safari
   no permite pantalla completa en una página, el botón explica cómo añadirla a la pantalla de inicio. */
(function(){
  const d=document,el=d.documentElement,fe=()=>d.fullscreenElement||d.webkitFullscreenElement;
  const rq=el.requestFullscreen||el.webkitRequestFullscreen,ex=d.exitFullscreen||d.webkitExitFullscreen;
  const tactil=()=>matchMedia('(pointer:coarse)').matches&&matchMedia('(hover:none)').matches;
  const instalada=()=>!!window.__AppShell||navigator.standalone===true||['standalone','fullscreen','minimal-ui'].some(m=>matchMedia('(display-mode:'+m+')').matches);
  const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const puede=!!rq&&d.fullscreenEnabled!==false&&d.webkitFullscreenEnabled!==false;
  // el renglón «Pantalla completa» del catálogo de la portada (data-act="pantcomp") pregunta aquí si se ofrece y si está puesta
  const ve=()=>tactil()&&!instalada()&&(puede||ios);
  /* Safari del iPad cierra la pantalla completa en cuanto sale el teclado (es del navegador, no se puede evitar). Si se cerró con un campo
     de texto enfocado, lo damos por «lo cerró el teclado» y volvemos a entrar en el siguiente toque fuera de un campo (hace falta un gesto). */
  const CAMPO='input,textarea,select,[contenteditable]';
  const enCampo=n=>n instanceof Element&&!!n.closest(CAMPO);
  let estaba=false,pendiente=false;
  window.pantComp={ve,on:()=>!!fe(),cancela:()=>{pendiente=false;},
    cerradaPorTeclado:()=>pendiente};
  function pinta(){
    const b=d.getElementById('pant-comp');if(!b)return;
    const on=!!fe();
    b.hidden=!ve();
    b.setAttribute('aria-pressed',String(on));
    const t=on?'Salir de pantalla completa':'Pantalla completa';b.title=t;b.setAttribute('aria-label',t);
  }
  d.addEventListener('click',e=>{
    const b=e.target.closest&&e.target.closest('#pant-comp,[data-act="pantcomp"]');if(!b)return;
    if(!puede){if(typeof toast==='function')toast('Para verlo como una app: botón Compartir de Safari → «Añadir a pantalla de inicio».',6000);return;}
    try{
      const p=fe()?(ex&&ex.call(d)):rq.call(el,{navigationUI:'hide'});
      if(p&&p.catch)p.catch(()=>{if(typeof toast==='function')toast('El navegador no permite la pantalla completa aquí.');});
    }catch{}
  });
  for(const ev of ['fullscreenchange','webkitfullscreenchange'])d.addEventListener(ev,()=>{
    const on=!!fe();
    if(on)pendiente=false;
    else if(estaba&&ios&&enCampo(d.activeElement))pendiente=true;   // salió con un campo enfocado: fue el teclado
    estaba=on;pinta();
  });
  d.addEventListener('click',e=>{   // gesto del usuario: vuelve a la pantalla completa si la cerró el teclado
    if(!pendiente||fe()||enCampo(e.target)||e.target.closest&&e.target.closest('#pant-comp,[data-act="pantcomp"]'))return;
    pendiente=false;
    try{const p=rq&&rq.call(el,{navigationUI:'hide'});if(p&&p.catch)p.catch(()=>{});}catch{}
  },true);
  for(const q of ['(pointer:coarse)','(display-mode:standalone)'])try{matchMedia(q).addEventListener('change',pinta);}catch{}
  addEventListener('DOMContentLoaded',pinta);addEventListener('load',pinta);addEventListener('orientationchange',pinta);
  pinta();
})();
