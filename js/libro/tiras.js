/* ================= Tiras que se deslizan de lado =================
   Una fila de pestañas o de marcas, o una tabla, que no cabe a lo ancho se desliza con el dedo; sin barra a la vista no se sabía que había más.
   - TIRAS (filas flex): se marcan con data-tira="izq", "der" o "izq der" según dónde quede algo; la flecha y el velo los pinta tiras.css con
     ::before y ::after pegados a los bordes, así que no hay nodos nuevos dentro de una tira con role="tablist".
   - ANCHAS (tablas y cajas): la flecha es un elemento aparte (.tira-f), centrado en la parte visible de la tabla; al pulsarla avanza un trozo.
   - La pestaña elegida se trae a la vista cuando cambia (o cuando se repinta la tira), sin mover la página.
   Se mide a la vez todo y después se escribe, en un solo fotograma. */
const TIRAS='.pjtabs,.gd-chips,.mtlist,.gc-apartados,.cpt,.gk-chips,.gk-acciones,.selatajos,.sestabs,#nav[aria-label="Pantallas"],.tipos';
const ANCHAS='.cmtab,.cmwrap,.sptwrap,.invsc';
const ELEGIDA='[aria-selected="true"],[aria-current="true"],[aria-pressed="true"],.on';
const elegidas=new WeakMap(),flechas=new Map();
let pend=0;

const seDesliza=z=>z.scrollWidth-z.clientWidth>4&&/^(auto|scroll)$/.test(getComputedStyle(z).overflowX);
const menosMov=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function lados(z){const x=z.scrollLeft,m=z.scrollWidth-z.clientWidth;return [x>12?'izq':'',x<m-6?'der':''].filter(Boolean).join(' ');}
/* deja la elegida centrada en la tira (solo si no se ve entera) */
function aLaVista(z){
  const e=z.querySelector(ELEGIDA);if(!e||elegidas.get(z)===e)return;
  elegidas.set(z,e);
  const a=z.getBoundingClientRect(),b=e.getBoundingClientRect();
  if(b.left<a.left+34||b.right>a.right-34)z.scrollLeft+=b.left+b.width/2-a.left-a.width/2;
}
function flecha(z,lado){
  const k=flechas.get(z)||{};let f=k[lado];
  if(!f||f.parentElement!==z.parentElement){
    if(f)f.remove();
    f=document.createElement('button');f.type='button';f.tabIndex=-1;f.className='tira-f '+lado;f.setAttribute('aria-hidden','true');   // con teclado, la tabla ya se desplaza sola
    f.addEventListener('click',ev=>{ev.stopPropagation();z.scrollBy({left:(lado==='der'?1:-1)*z.clientWidth*.7,behavior:menosMov()?'auto':'smooth'});});
    z.after(f);k[lado]=f;flechas.set(z,k);
  }
  return f;
}
function mide(){
  pend=0;
  for(const [z,k] of flechas)if(!z.isConnected){Object.values(k).forEach(f=>f.remove());flechas.delete(z);}
  const filas=[...document.querySelectorAll(TIRAS)].filter(z=>z.clientWidth).map(z=>[z,seDesliza(z)]);
  for(const [z,si] of filas)if(si)aLaVista(z);
  const datos=filas.map(([z,si])=>[z,si?lados(z):null]);
  const anchas=[...document.querySelectorAll(ANCHAS)].filter(z=>z.clientWidth&&(flechas.has(z)||seDesliza(z))).map(z=>{
    const r=z.getBoundingClientRect(),l=seDesliza(z)?lados(z):'',arriba=Math.max(r.top,0),abajo=Math.min(r.bottom,innerHeight);
    return [z,l,abajo-arriba>30?z.offsetTop+(arriba+abajo)/2-r.top-22:null,z.offsetLeft,z.offsetWidth];});
  for(const [z,l] of datos){if(l===null)z.removeAttribute('data-tira');else if(z.dataset.tira!==l)z.dataset.tira=l;}
  for(const [z,l,y,x,w] of anchas)for(const lado of ['izq','der']){
    const ver=y!==null&&l.split(' ').includes(lado);if(!ver&&!flechas.get(z)?.[lado])continue;
    const f=flecha(z,lado);f.hidden=!ver;if(ver){f.style.top=Math.round(y)+'px';f.style.left=Math.round(lado==='der'?x+w-32:x+2)+'px';}
  }
}
const pide=()=>{if(!pend)pend=requestAnimationFrame(mide);};
const mia=n=>n.classList&&n.classList.contains('tira-f');
new MutationObserver(ms=>{if(ms.some(m=>m.type==='attributes'?!mia(m.target):![...m.addedNodes,...m.removedNodes].every(mia)))pide();})
  .observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open','aria-selected','aria-current','aria-pressed']});
addEventListener('scroll',pide,{capture:true,passive:true});
addEventListener('resize',pide);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(pide);
pide();

export {mide as tirasMide};
