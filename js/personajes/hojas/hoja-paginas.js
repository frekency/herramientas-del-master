/* El motor de páginas de la hoja avanzada: el marco de papel rasgado, las piezas sueltas (casillas, rombos, renglones) y el reparto de un texto largo en tantas páginas A4 como haga falta.
   Mide en un contenedor fuera de la vista, dentro de una raíz sombra: ahí solo vale el CSS de la hoja, el mismo que luego se imprime, y los estilos de la app no la tocan. */
import {esc} from '../../nucleo/utilidades-iniciales.js';

const azar=s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
/* Contorno rasgado de un rectángulo, en mm: lados con temblor y, arriba y abajo, algún mordisco */
function contorno(x0,y0,x1,y1,semilla,amp=.45,mella=1.7){
  const r=azar(semilla),P=[],lado=(ax,ay,bx,by,nx,ny,muerde)=>{const L=Math.hypot(bx-ax,by-ay);let d=0;
    while(d<L){const k=d/L,o=(r()-.5)*2*amp;P.push([ax+(bx-ax)*k+nx*o,ay+(by-ay)*k+ny*o]);
      if(muerde&&r()<.16&&d+4<L){const h=mella*(.4+r()*.6);for(const [s,q] of [[.5,h*.7],[.9,h],[1.3,h*.35],[1.8,h*.8],[2.3,0]])P.push([ax+(bx-ax)*(d+s)/L+nx*q,ay+(by-ay)*(d+s)/L+ny*q]);d+=2.3;}
      d+=1.6+r()*3.2;}};
  lado(x0,y0,x1,y0,0,1,true);lado(x1,y0,x1,y1,-1,0,false);lado(x1,y1,x0,y1,0,-1,true);lado(x0,y1,x0,y0,1,0,false);
  return 'M'+P.map(p=>p[0].toFixed(2)+' '+p[1].toFixed(2)).join('L')+'Z';
}
const marcos=[11,29,47].map(s=>contorno(14.5,14,192.5,281.5,s));
/* el marco de la página i (0, 1, 2…): hay tres dibujos distintos y las páginas pares van en espejo, con el margen ancho para encuadernar */
const marcoHTML=i=>{const d=marcos[i%marcos.length];return '<svg class="ha-marco" viewBox="0 0 210 297" aria-hidden="true"><path class="ha-sombra" d="'+d+'" transform="translate('+(i%2?-1.3:1.3)+' 1.5)"/><path class="ha-hoja" d="'+d+'"/><path class="ha-borde" d="'+d+'"/></svg>';};
/* una página entera. p: {html, cls} */
const paginaHTML=(p,i,pie)=>'<section class="ha-p '+(i%2?'par':'impar')+(p.cls?' '+p.cls:'')+'">'+marcoHTML(i)+'<div class="ha-c">'+p.html+'</div><footer class="ha-pie">'+esc(pie)+' · '+(i+1)+'</footer></section>';

/* ---- piezas ---- */
const titulo=t=>'<h1 class="ha-t">'+esc(t)+'</h1>';
const casilla=(on,c)=>'<i class="ha-o'+(on?' on':'')+(c?' '+c:'')+'"></i>';           // círculo: vacío o relleno
const casillas=(max,usados)=>'<span class="ha-us">'+Array.from({length:Math.min(+max||0,20)},(_,i)=>casilla(i<(usados||0))).join('')+'</span>';   // los usos de un recurso, con los gastados rellenos
const campo=(l,v,c)=>'<div class="ha-f'+(c?' '+c:'')+'"><small>'+esc(l)+'</small><span>'+(v==null||v===''?'&nbsp;':esc(v))+'</span></div>';   // «Etiqueta: valor» sobre un renglón

/* ---- reparto en páginas ---- */
let raiz=null;
/* all:initial: lo que la app hereda por dentro de la sombra (espaciado, interlineado…) cambiaría la medida respecto a la del documento que se imprime.
   geometricPrecision: en pantalla las letras se ajustan a píxeles enteros y ocupan más (o menos) que en el papel; así miden lo mismo. Y con zoom, porque un
   filete de .2 mm en pantalla ocupa un píxel entero: en una página con tablas eso suma varias líneas.
   Y a dos columnas se mide 1 mm de menos: si el papel redondeara al revés, el texto se iría a una tercera columna que no se ve */
function medidor(css,fondo){
  cierraMedidor();
  const h=document.createElement('div');h.style.cssText='all:initial;position:fixed;left:-10000px;top:0;width:210mm;visibility:hidden;pointer-events:none;contain:layout';h.setAttribute('aria-hidden','true');
  document.body.append(h);const s=h.attachShadow({mode:'open'});s.innerHTML='<style>'+css+'.ha-fl.dos:not(.fin){margin-bottom:1mm}</style><div class="ha '+fondo+'" style="zoom:4;text-rendering:geometricPrecision"></div>';raiz={h,ha:s.lastChild};return raiz;
}
function cierraMedidor(){if(raiz){raiz.h.remove();raiz=null;}}
const cabe=e=>e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1;
const entero=n=>n.nodeType===1&&(n.classList.contains('ha-junto')||n.classList.contains('cj-pcar')||/^(TR|THEAD|CAPTION|H[1-6]|SVG|IMG)$/i.test(n.tagName));
const cabecera=n=>n&&n.nodeType===1&&(/^H[1-6]$/.test(n.tagName)||n.classList.contains('ha-cab'));
const vacio=n=>!n.textContent.trim()&&!(n.querySelector&&n.querySelector('svg,img,i'));
const filas=e=>Math.round([...e.getClientRects()].reduce((t,r)=>t+r.height,0)/(parseFloat(getComputedStyle(e).lineHeight)||1)/(e.closest('.ha-p').getBoundingClientRect().width/793.7));   // 793,7 px = 210 mm: deshace el zoom del medidor
/* mete «n» en «dest» hasta donde quepa «caja»; devuelve lo que sobra (un nodo de la misma forma), null si ha entrado entero o el propio «n», intacto, si no ha entrado nada.
   Lo que se parte lleva «corta» (el trozo que se queda) y «sigue» (el que pasa a la otra página) */
function mete(n,dest,caja){
  dest.append(n);if(cabe(caja))return null;n.remove();
  if(n.nodeType===3){   // texto: por palabras, buscando la última que cabe
    const w=n.nodeValue.split(/(?<=\s)/),t=document.createTextNode('');dest.append(t);let a=0,b=w.length-1;
    while(a<b){const m=Math.ceil((a+b)/2);t.nodeValue=w.slice(0,m).join('');if(cabe(caja))a=m;else b=m-1;}
    if(!w.slice(0,a).join('').trim()){t.remove();return n;}
    t.nodeValue=w.slice(0,a).join('');return document.createTextNode(w.slice(a).join(''));
  }
  if(n.nodeType!==1||entero(n))return n;
  const antes=n.cloneNode(true),L=[...n.childNodes],q=n.cloneNode(false),s=n.cloneNode(false),nada=()=>{q.remove();n.replaceChildren(...antes.childNodes);return n;};dest.append(q);
  if(!cabe(caja))return nada();
  const tabla=n.tagName==='TABLE',th=tabla&&[...n.children].find(c=>c.tagName==='THEAD');
  while(L.length){const r=mete(L[0],q,caja);if(!r){L.shift();continue;}
    if(r!==L[0]){L.shift();s.append(r);}s.append(...L);break;}
  if(!s.childNodes.length)return null;
  while(q.lastChild&&(cabecera(q.lastChild)||q.lastChild.nodeType===3&&!q.lastChild.nodeValue.trim()))s.prepend(q.lastChild);   // un título no se queda solo al final
  if(vacio(q)||tabla&&!q.querySelector('tbody tr')||/^(P|LI)$/.test(n.tagName)&&filas(q)<2)return nada();   // ni una cabecera de tabla sin filas, ni la primera línea suelta de un párrafo
  q.classList.add('corta');s.classList.add('sigue');if(th&&q.contains(th)&&!s.querySelector('thead'))s.prepend(th.cloneNode(true));
  return s;
}
/* lo mismo en una caja donde no hay nada más: aunque sea «ha-junto» o no quepa, algo entra, para no dar vueltas sin fin */
function meteYa(n,caja){
  let r=mete(n,caja,caja);if(r!==n)return r;
  if(n.nodeType===1){n.classList.remove('ha-junto');n.querySelectorAll('.ha-junto').forEach(x=>x.classList.remove('ha-junto'));r=mete(n,caja,caja);if(r!==n)return r;}
  caja.append(n);return null;
}
/* Reparte bloques (cadenas HTML, uno por bloque) en páginas. op: {titulo, cls (clase de la página), flujo (clase de la caja del texto: «dos», «renglones»…), antes (HTML fijo bajo el título de la primera), cada (HTML fijo de todas, p. ej. la cabecera de una tabla),
   fin (mm libres al pie de la última página → HTML que los llena, o ''; con él, la caja del texto de esa página encoge a su contenido y sus columnas se igualan)}
   → [{html, cls}]. Un bloque «ha-junto» no se parte (salvo que no quepa ni en una página vacía); los títulos (h2…h6 o «ha-cab») no se quedan solos al pie. */
function fluye(bloques,op={}){
  const out=[],cola=[];
  for(const b of bloques){const t=document.createElement('template');t.innerHTML=b;cola.push(...t.content.childNodes);}
  while((cola.length||!out.length&&op.antes)&&out.length<200){
    const pri=!out.length,cab=(pri&&op.titulo?titulo(op.titulo):'')+(pri&&op.antes||'')+(op.cada||'');
    raiz.ha.innerHTML='<section class="ha-p'+(op.cls?' '+op.cls:'')+'"><div class="ha-c">'+cab+'<div class="ha-fl'+(op.flujo?' '+op.flujo:'')+'"></div></div></section>';
    const caja=raiz.ha.querySelector('.ha-fl'),hoja=raiz.ha.querySelector('.ha-c');
    while(cola.length){
      const n=cola[0],solo=[...caja.childNodes].every(cabecera),r=solo&&!(pri&&op.antes)?meteYa(n,caja):mete(n,caja,caja);if(!r){cola.shift();continue;}
      cola[0]=r;while(caja.lastChild&&cabecera(caja.lastChild))cola.unshift(caja.lastChild),caja.lastChild.remove();
      break;
    }
    if(!cola.length&&op.fin){
      caja.classList.add('fin');if(!cabe(caja)||hoja.scrollHeight>hoja.clientHeight+1)caja.classList.remove('fin');
      else{const r=hoja.getBoundingClientRect(),libre=(r.bottom-caja.getBoundingClientRect().bottom)/r.height*256;hoja.insertAdjacentHTML('beforeend',op.fin(libre)||'');}
    }
    out.push({html:hoja.innerHTML,cls:op.cls||''});
  }
  return out;
}
/* ¿cabe este HTML en la caja «sel» de una página suelta? Para elegir tamaños de letra o decidir si algo sigue aparte */
function mide(html,sel,cls){raiz.ha.innerHTML='<section class="ha-p'+(cls?' '+cls:'')+'"><div class="ha-c">'+html+'</div></section>';return [...raiz.ha.querySelectorAll(sel)].map(cabe);}
/* Parte un HTML en trozos que caben en la caja «sel» del molde: molde(i) → HTML de la pieza número i, con «sel» vacía dentro. → [HTML de cada trozo] (sin el molde) */
function trocea(html,molde,sel,cls){
  const t=document.createElement('template');t.innerHTML=html;let cola=[...t.content.childNodes];const out=[];
  while(cola.length&&out.length<40){
    raiz.ha.innerHTML='<section class="ha-p'+(cls?' '+cls:'')+'"><div class="ha-c">'+molde(out.length)+'</div></section>';const caja=raiz.ha.querySelector(sel);
    while(cola.length){const n=cola[0],r=mete(n,caja,caja);if(!r){cola.shift();continue;}if(r===n&&vacio(caja)){const s=meteYa(n,caja);if(s)cola[0]=s;else cola.shift();}else cola[0]=r;break;}
    out.push(caja.innerHTML);
  }
  return out;
}
export {azar,contorno,paginaHTML,titulo,casilla,casillas,campo,medidor,cierraMedidor,fluye,mide,trocea};
