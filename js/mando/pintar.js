/* Lo básico para pintar la página de un dispositivo (js/mando/mando.js y js/mando/bloques.js): texto seguro, iconos, botones y el repintado que respeta lo que hay.
   Un botón que pide algo a la app lleva la acción en data-a, en JSON: {k:'turno',d:1}. Lo que solo cambia esta pantalla lleva data-u (qué) y data-v (con qué).
   Hoja sin dependencias. */
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ic=n=>`<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const ac=(o,cls,txt,ex='')=>`<button type="button" class="${cls}" data-a="${esc(JSON.stringify(o))}" ${ex}>${txt}</button>`;
const ui=(k,v,cls,txt,ex='')=>`<button type="button" class="${cls}" data-u="${k}" data-v="${esc(v)}" ${ex}>${txt}</button>`;
const sig=n=>(n<0?'−':'+')+Math.abs(n);
const vacio=t=>`<p class="vacio">${t}</p>`,ESPERA=vacio('Cargando…');
/* una imagen de la app: llega su nombre («i12») y el archivo se pide aparte (fotos, en mando.js) */
const foto=(r,alt='')=>r?`<img data-i="${esc(r)}" alt="${esc(alt)}">`:`<span class="sinfoto">${ic('image')}</span>`;

/* ---------- repintado ----------
   El HTML nuevo se compara con lo que hay y solo se toca lo que cambia: el foco, lo que se está escribiendo, un desplegable abierto y el desplazamiento siguen como estaban.
   En una lista cuyos elementos van y vienen, cada uno lleva data-key. fijo(e): un control que se está usando y no se debe mover. */
let HTML=new WeakMap();
const clave=n=>n&&n.nodeType===1?n.dataset.key||'':'';
function pon(e,h,fijo){
  if(HTML.get(e)===h)return;HTML.set(e,h);
  const t=document.createElement('template');t.innerHTML=h;casa(e,t.content,fijo||(()=>false));
}
const olvida=()=>{HTML=new WeakMap();};   // alguien ha escrito o movido algo: lo pintado ya no es lo último que se puso
function casa(e,n,fijo){
  let v=e.firstChild;
  for(const x of [...n.childNodes]){
    const k=clave(x);let y=v;
    if(clave(v)!==k)y=k?[...e.children].find(c=>clave(c)===k)||null:null;
    if(!y||y.nodeName!==x.nodeName){e.insertBefore(x,v);continue;}
    if(y===v)v=v.nextSibling;else e.insertBefore(y,v);
    if(y.nodeType!==1){if(y.data!==x.data)y.data=x.data;continue;}
    atributos(y,x);casa(y,x,fijo);
    if((y.nodeName==='INPUT'||y.nodeName==='SELECT')&&y.value!==x.value&&!fijo(y))y.value=x.value;
  }
  while(v){const s=v.nextSibling;v.remove();v=s;}
}
function atributos(y,x){
  const im=y.nodeName==='IMG'&&y.dataset.i&&y.dataset.i===x.dataset.i;   // la misma imagen: no se vuelve a cargar
  for(const a of [...y.attributes])if(!x.hasAttribute(a.name)&&a.name!=='data-tira'&&!(im&&(a.name==='src'||a.name==='class')))y.removeAttribute(a.name);
  for(const a of x.attributes)if(y.getAttribute(a.name)!==a.value)y.setAttribute(a.name,a.value);
}
export {esc,ic,ac,ui,sig,vacio,ESPERA,foto,pon,olvida};
