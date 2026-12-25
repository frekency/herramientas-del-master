/* El tomo de la campaña y los libros sueltos (los objetos «Libro»: un cancionero, unas memorias…): el documento que se convierte en PDF, en HTML. Módulo ES puro: sin DOM, sin almacenamiento y sin nada de la interfaz.
   Entra SOLO lo publicado (lo prepara tomo.js) y todo el texto se escapa aquí. Sale {html, secs}: secs son los apartados, cada uno en página nueva; donde el índice necesita su página hay
   una marca «{{p:id}}», que rellena desktop/tomo.js al saber cuántas páginas ocupa cada uno.
   Va sobre papel blanco y casi sin tinta de fondo: es para imprimir y encuadernar (el margen de dentro es más ancho). */
import {imagenDe} from './anteriormente-core.js';

const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const IMG=/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const src=s=>typeof s==='string'&&IMG.test(s)?s:'';
const TAM={a5:{n:'A5, como un libro',size:'148mm 210mm',alto:'17mm 13mm 18mm',dentro:'19mm',fuera:'13mm',pt:10.2,cuerpo:175},a4:{n:'A4, para imprimir en casa',size:'210mm 297mm',alto:'22mm 20mm 24mm',dentro:'27mm',fuera:'20mm',pt:11.8,cuerpo:251}};
function romano(n){let r='';for(const [v,l] of [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(n>=v){r+=l;n-=v;}return r;}

/* el Markdown ligero de los resúmenes → bloques {v:'p'|'h'|'li'|'cita', h: su HTML, t: su texto}. Los [[enlaces]] quedan en texto y las imágenes por enlace no salen */
function linea(s){
  return E(s.replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g,'$2').replace(/\[\[([^\]]*)\]\]/g,'$1').replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').trim())
    .replace(/(\*\*|__)(.+?)\1/g,'<b>$2</b>').replace(/~~(.+?)~~/g,'<s>$1</s>').replace(/`([^`]+)`/g,'$1').replace(/(^|[^\w*])\*([^*\s][^*]*)\*/g,'$1<i>$2</i>').replace(/(^|[^\w])_([^_\s][^_]*)_(?!\w)/g,'$1<i>$2</i>');
}
function bloques(md){
  const L=[];
  for(const l of String(md==null?'':md).replace(/\r/g,'').split('\n')){
    if(!l.trim()||/^\s*:::/.test(l)||/^\s*([-*_])(\s*\1){2,}\s*$/.test(l))continue;
    let m,v='p',x=l;if((m=/^\s*#{1,6}\s+(.*?)\s*#*$/.exec(l))){v='h';x=m[1];}else if((m=/^\s*>\s?(.*)$/.exec(l))){v='cita';x=m[1];}else if((m=/^\s*(?:[-*+]|\d+[.)])\s+(.*)$/.exec(l))){v='li';x=m[1];}
    const h=linea(x);if(h)L.push({v,h,t:x});
  }
  return L;
}
const junta=(L,antes=()=>'')=>{let h='',li=false;L.forEach((b,i)=>{const f=antes(b,i);if(li&&b.v!=='li'){h+='</ul>';li=false;}if(f&&!li)h+=f;if(b.v==='li'){if(!li){h+='<ul>';li=true;}h+='<li>'+b.h+'</li>';}else h+=b.v==='h'?'<h4>'+b.h+'</h4>':b.v==='cita'?'<blockquote>'+b.h+'</blockquote>':'<p>'+b.h+'</p>';});return h+(li?'</ul>':'');};
const texto=md=>junta(bloques(md));
const ORLA='<svg class="orla" viewBox="0 0 120 12" aria-hidden="true"><path d="M2 6h44M74 6h44M60 1l5 5-5 5-5-5z M50 6l3-2.4M50 6l3 2.4M70 6l-3-2.4M70 6l-3 2.4" fill="none" stroke="currentColor" stroke-width=".9"/></svg>';

/* un mapa a la mayor medida que quepa, con el camino (curvas suaves por las paradas) y los nombres. pts: [{x, y (%), n}]; el nombre repetido solo se escribe una vez */
function lamina(m,T){
  const w=100,h=100*m.h/m.w,P=m.pts.map(p=>({x:p.x/100*w,y:p.y/100*h,n:p.n}));let c='';
  if(m.camino&&P.length>1){
    c='M'+P[0].x.toFixed(2)+' '+P[0].y.toFixed(2);
    for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],d=P[i+1],e=P[Math.min(P.length-1,i+2)];c+=' C'+[b.x+(d.x-a.x)/6,b.y+(d.y-a.y)/6,d.x-(e.x-b.x)/6,d.y-(e.y-b.y)/6,d.x,d.y].map(z=>z.toFixed(2)).join(' ');}
    c='<path d="'+c+'" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.5"/><path d="'+c+'" fill="none" stroke="#7a1f16" stroke-width=".7" stroke-dasharray="1.8 1.1" stroke-linecap="round"/>';
  }
  const ya=new Set(),R=P.filter(p=>!ya.has(p.n)&&ya.add(p.n));
  const top=T.cuerpo-34;   // lo que queda de página bajo el título
  return '<figure class="lam" style="aspect-ratio:'+m.w+'/'+m.h+';width:min(100%,'+(top*m.w/m.h).toFixed(1)+'mm)"><img src="'+m.src+'" alt=""><svg viewBox="0 0 '+w+' '+h.toFixed(2)+'">'+c+R.map(p=>'<circle cx="'+p.x.toFixed(2)+'" cy="'+p.y.toFixed(2)+'" r=".95" fill="#fff" stroke="#7a1f16" stroke-width=".5"/>').join('')+'</svg>'
    +R.map(p=>'<span'+(p.x>78?' class="iz"':'')+' style="left:'+p.x.toFixed(2)+'%;top:'+(p.y/h*100).toFixed(2)+'%">'+E(p.n)+'</span>').join('')+'</figure>';
}
const retrato=(s,n)=>src(s)?'<img class="ret" src="'+s+'" alt="">':'<span class="ret sin">'+E((String(n||'?').trim()[0]||'?').toUpperCase())+'</span>';
const ficha=(x,cls='')=>'<article class="'+(cls==='lug'&&!src(x.src)?'mi':'fi'+(cls?' '+cls:''))+'">'+(cls==='lug'&&!src(x.src)?'':retrato(x.src,x.n))+'<div><h3>'+E(x.n)+'</h3>'+(x.sub?'<p class="sub">'+E(x.sub)+'</p>':'')+(x.t?texto(x.t):'')+'</div></article>';
const evento=e=>'<aside class="ev"><small>'+E(e.cuando)+'</small><b>'+E(e.n)+'</b>'+(e.t?texto(e.t):'')+'</aside>';

/* o: {tam:'a5'|'a4', campana, fechas, portada, heroes:[{n,sub,src}], ruta:{src,w,h,pts}|null, trasfondo:[ev], caps:[{n,nombre,cuando,publico,escenas:[{t,r,lugar}],antes:[ev],evs:[ev]}],
   imgs:[{nid,n,src}], pnj:[{n,sub,src,t}], lugares:[{n,sub,src,t}], misiones:[{n,sub,t,obj:[{t,ok}]}], mapas:[{n,src,w,h,pts}]}; ev = {n,cuando,t}. Lo vacío no sale. */
function tomo(o){
  const T=TAM[o.tam]||TAM.a5,S=[],mete=(id,rot,tit,h,cls='')=>S.push({id,rot,tit,h,cls}),cab=(rot,tit,cu='')=>'<header class="cab">'+(rot?'<p class="rot">'+E(rot)+'</p>':'')+'<h2>'+E(tit)+'</h2>'+(cu?'<p class="cu">'+E(cu)+'</p>':'')+ORLA+'</header>';
  if((o.heroes||[]).length)mete('grupo','','El grupo',cab('','El grupo')+'<div class="gr">'+o.heroes.map(x=>ficha(x)).join('')+'</div>');
  if((o.trasfondo||[]).length)mete('antes','','Antes de la historia',cab('','Antes de la historia')+o.trasfondo.map(evento).join(''));
  const usadas=new Set(),I=(o.imgs||[]).filter(i=>src(i.src));let lado=0;
  for(const c of o.caps||[]){
    let q=0;const B=bloques(c.publico),fig=b=>{if(q>=2||b.v==='h')return '';const id=imagenDe(b.t,I.filter(i=>!usadas.has(i.nid))),i=id&&I.find(x=>x.nid===id);if(!i)return '';usadas.add(id);q++;return '<figure class="fg '+(lado++%2?'iz':'de')+'"><img src="'+i.src+'" alt=""><figcaption>'+E(i.n)+'</figcaption></figure>';};
    const cuerpo=B.length?'<div class="tx'+(B[0].v==='p'&&/^[\p{L}]/u.test(B[0].h)?' cap':'')+'">'+junta(B,fig)+'</div>':'<ul class="es">'+(c.escenas||[]).filter(e=>e&&e.t).map(e=>'<li><b>'+E(e.t)+'</b>'+(e.lugar?' <i>'+E(e.lugar)+'</i>':'')+(e.r?texto(e.r):'')+'</li>').join('')+'</ul>';
    mete('cap'+c.n,'Capítulo '+romano(c.n),c.nombre||'Sesión '+c.n,((c.antes||[]).length?'<div class="mt"><p class="rot">Mientras tanto</p>'+c.antes.map(evento).join('')+'</div>':'')+cab('Capítulo '+romano(c.n),c.nombre||'Sesión '+c.n,c.cuando)+cuerpo+(c.evs||[]).map(evento).join(''),'capi');
  }
  if(o.ruta)mete('ruta','','El camino recorrido',cab('','El camino recorrido')+lamina({...o.ruta,camino:true},T));
  if((o.pnj||[]).length)mete('pnj','','Quién es quién',cab('','Quién es quién')+o.pnj.map(x=>ficha(x)).join(''));
  if((o.lugares||[]).length)mete('lugares','','Lugares',cab('','Lugares')+o.lugares.map(x=>ficha(x,'lug')).join(''));
  if((o.misiones||[]).length)mete('misiones','','Misiones',cab('','Misiones')+o.misiones.map(m=>'<article class="mi"><h3>'+E(m.n)+'</h3>'+(m.sub?'<p class="sub">'+E(m.sub)+'</p>':'')+(m.t?texto(m.t):'')+((m.obj||[]).length?'<ul class="ob">'+m.obj.map(x=>'<li class="'+(x.ok?'ok':'')+'">'+E(x.t)+'</li>').join('')+'</ul>':'')+'</article>').join(''));
  (o.mapas||[]).forEach((m,i)=>mete('mapa'+i,'Mapa',m.n,cab('Mapa',m.n)+lamina(m,T)));
  const port='<section class="s portada" id="portada"><div class="marco"><p class="rot">Crónica de una campaña</p><h1>'+E(o.campana)+'</h1>'+ORLA+(src(o.portada)?'<img src="'+o.portada+'" alt="">':'')
    +((o.heroes||[]).length?'<p class="he">'+E(o.heroes.map(x=>x.n).join(' · '))+'</p>':'')+(o.fechas?'<p class="cu">'+E(o.fechas)+'</p>':'')+'</div></section>';
  return documento(T,o.campana,port,S);
}
/* portada, índice (con más de un apartado) y apartados → {html, secs} */
function documento(T,titulo,port,S){
  const cab=t=>'<header class="cab"><h2>'+E(t)+'</h2>'+ORLA+'</header>',ind=S.length<2?'':'<section class="s" id="indice">'+cab('Índice')+'<ol class="ind">'+S.map(s=>'<li class="'+s.cls+'"><a href="#'+s.id+'"><span>'+(s.rot?'<small>'+E(s.rot)+'</small> ':'')+E(s.tit)+'</span><i></i><b>{{p:'+s.id+'}}</b></a></li>').join('')+'</ol></section>';
  const cssTxt=String(titulo||'').replace(/[\\"\n\r<>]/g,' ');
  const html='<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'"><title>'+E(titulo)+'</title><style>'+css(T,cssTxt)+'</style></head><body>'
    +port+ind+S.map(s=>'<section class="s '+s.cls+'" id="'+s.id+'">'+s.h+'</section>').join('')+'</body></html>';
  return {html,secs:['portada',...(ind?['indice']:[]),...S.map(s=>s.id)]};
}
/* un texto escrito a mano en un libro, tal cual (sin Markdown): en verso si va en renglones cortos (una canción, un poema) y si no, en párrafos */
function escrito(x){
  const L=String(x==null?'':x).replace(/\r/g,'').trim().split('\n'),con=L.filter(l=>l.trim());if(!con.length)return '';
  if(con.length>2&&con.filter(l=>l.trim().length<=64).length>=con.length*.8)return '<div class="ve">'+L.join('\n').split(/\n\s*\n/).map(e=>'<p>'+e.split('\n').map(l=>E(l.trim())).join('<br>')+'</p>').join('')+'</div>';
  return '<div class="tx'+(/^\p{L}/u.test(con[0].trim())?' cap':'')+'">'+con.map(l=>'<p>'+E(l.trim())+'</p>').join('')+'</div>';
}
/* un libro suelto. o: {tam, titulo, autor, ents:[{t, x}]}: cada entrada empieza página */
function libro(o){
  const T=TAM[o.tam]||TAM.a5,S=(o.ents||[]).filter(e=>e&&(e.t||e.x)).map((e,i)=>{const t=e.t||'Página '+(i+1);return {id:'e'+(i+1),rot:'',tit:t,cls:'capi',h:'<header class="cab"><h2>'+E(t)+'</h2>'+ORLA+'</header>'+escrito(e.x)};});
  return documento(T,o.titulo,'<section class="s portada" id="portada"><div class="marco"><h1>'+E(o.titulo)+'</h1>'+ORLA+(o.autor?'<p class="cu">'+E(o.autor)+'</p>':'')+'</div></section>',S);
}
function css(T,tit){
  const [ar,,ab]=T.alto.split(' '),num='font:9pt "Palatino Linotype","Book Antiqua",Palatino,Georgia,serif;color:#5b4a3a';
  return `@page{size:${T.size};margin:${ar} ${T.fuera} ${ab} ${T.dentro};@bottom-center{content:counter(page);${num}}@top-center{content:"${tit}";${num};font-size:7.5pt;letter-spacing:.12em}}
@page :left{margin-left:${T.fuera};margin-right:${T.dentro}}
@page portada{margin:9mm;@bottom-center{content:none}@top-center{content:none}}
*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font:${T.pt}pt/1.5 "Palatino Linotype","Book Antiqua",Palatino,Georgia,serif;color:#1d1713;hyphens:auto;text-align:justify;orphans:2;widows:2}
.s{break-before:page}.s:first-child{break-before:auto}
h1,h2,h3,h4{font-weight:400;text-align:center;hyphens:none;text-wrap:balance;margin:0;break-after:avoid}
p{margin:0}.rot{text-align:center;text-indent:0;font-size:.78em;letter-spacing:.2em;text-transform:uppercase;color:#7a1f16;hyphens:none}
.cu,.sub{text-align:center;font-style:italic;color:#5b4a3a;hyphens:none}.orla{display:block;width:42mm;margin:3mm auto 0;color:#7a1f16}
.cab{margin:0 0 8mm;break-after:avoid;break-inside:avoid}.capi .cab{padding-top:14mm}.cab h2{font-size:2em;line-height:1.15;margin-top:1.5mm}.cab .cu{margin-top:2mm}
.portada{page:portada;height:calc(${T.size.split(' ')[1]} - 19mm)}.marco{height:100%;border:.5mm solid #7a1f16;outline:.2mm solid #7a1f16;outline-offset:-2.2mm;padding:14mm 12mm;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:5mm}
.marco h1{font-size:3.1em;line-height:1.08}.marco .orla{width:60mm;margin:0}.marco img{max-width:100%;max-height:48%;object-fit:contain;border:.3mm solid #1d1713}.he{hyphens:none}
.ind{list-style:none;margin:0;padding:0;text-align:left;hyphens:none}.ind li{margin:0 0 2mm;break-inside:avoid}.ind a{display:flex;align-items:baseline;gap:2mm;color:inherit;text-decoration:none}.ind i{flex:1;min-width:6mm;border-bottom:.25mm dotted #5b4a3a}.ind b{font-weight:400}.ind small{color:#7a1f16;letter-spacing:.08em;margin-right:1mm}
.tx p+p,.tx figure+p{text-indent:1.3em}.tx>p:first-child{text-indent:0}.tx.cap>p:first-of-type{text-indent:0}.tx.cap>p:first-of-type::first-letter{float:left;font-size:3.35em;line-height:.82;padding:.06em .08em 0 0;color:#7a1f16}
.tx::after,.fi::after{content:"";display:block;clear:both}h4{font-size:1.12em;margin:5mm 0 2mm;text-align:left}blockquote{margin:3mm 6mm;font-style:italic}ul{margin:2mm 0;padding-left:5mm}
.fg{width:38%;margin:1mm 0 3mm;break-inside:avoid}.fg.de{float:right;margin-left:5mm}.fg.iz{float:left;margin-right:5mm}.fg img{display:block;width:100%;max-height:70mm;object-fit:cover;object-position:50% 20%;border:.25mm solid #1d1713}figcaption{font-size:.8em;font-style:italic;text-align:center;margin-top:1mm;hyphens:none}
.ve{text-align:left;hyphens:none;width:fit-content;max-width:100%;margin:0 auto}.ve p{margin:0 0 1.1em;break-inside:avoid}
.es{list-style:none;padding:0}.es li{margin-bottom:3mm}
.ev{margin:5mm 0 0;padding:0 0 0 4mm;border-left:.3mm solid #7a1f16;break-inside:avoid;text-align:left}.ev small{display:block;font-style:italic;color:#5b4a3a}.ev b{font-weight:600}.mt{margin-bottom:6mm}.mt+.cab{padding-top:4mm}
.fi{display:grid;grid-template-columns:27mm 1fr;gap:5mm;margin:0 0 6mm;break-inside:avoid}.fi h3,.fi .sub,.mi h3,.mi .sub{text-align:left}.fi h3,.mi h3{font-size:1.3em;line-height:1.2}.ret{width:27mm;height:33mm;object-fit:cover;object-position:50% 15%;border:.25mm solid #1d1713;display:block}.ret.sin{display:grid;place-items:center;font-size:2.4em;color:#7a1f16}
.gr{display:grid;gap:0}.lug{grid-template-columns:42mm 1fr}.lug .ret{width:42mm;height:30mm;object-position:50% 50%}.fi>div>p:not(.sub)+p,.mi p:not(.sub)+p{text-indent:1.3em}
.mi{margin:0 0 6mm;break-inside:avoid}.ob{list-style:none;padding:0}.ob li::before{content:"";display:inline-block;width:2.4mm;height:2.4mm;border:.25mm solid #1d1713;margin-right:2mm}.ob li.ok::before{background:#7a1f16;border-color:#7a1f16}
.lam{position:relative;margin:0 auto;break-inside:avoid;hyphens:none}.lam img{display:block;width:100%;height:100%;border:.3mm solid #1d1713}.lam svg{position:absolute;inset:0;width:100%;height:100%}
.lam span{position:absolute;transform:translate(1.8mm,-50%);background:rgba(255,255,255,.86);padding:0 1mm;font-size:7.5pt;line-height:1.35;white-space:nowrap}.lam span.iz{transform:translate(calc(-100% - 1.8mm),-50%)}`;
}
export {TAM,romano,bloques,texto,escrito,tomo,libro};
