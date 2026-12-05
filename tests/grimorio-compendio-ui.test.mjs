// Libros del compendio (fase 3, tanda C1): cada apartado servido por #view-compendio es un libro (prototipos/grimorio-biblioteca.html).
// Carcasa común .gk-* (cubierta con cantoneras, lomo grabado, cintas A–Z y pliego de dos páginas) alrededor de los nodos de siempre (#cm-q,
// los filtros, #cm-list con sus tr.sprow); motor LIBROS_CM (un objeto por apartado: título, familia, emblema, filtros, columnas breves, cintas).
// Página izquierda = índice; derecha = la entrada abierta con la ficha real (renderFicha → bOtherView, con giveBar e itBar) o la portadilla.
// La ruta #compendio/<apartado>/<slug> abre la entrada en el mismo libro; Atrás, cm-last, los alias y la redirección del jugador no cambian.
// Sin la zona grimorio-compendio, las envolturas son display:contents y la entrada vuelve a la ficha suelta (#view-ficha).
// Criaturas, conjuros y armas tienen su vista propia hasta C2, C3 y C4 (no son libro todavía).
// En el libro no se ven el título ni la barra de apartados de encima (siguen en el DOM): se cambia de libro con «Cambiar de libro», en la
// cabecera de la página izquierda (la misma lista de renderCmNav). La entrada de un objeto lleva el peso y el valor en una franja de datos.
// Escrito en la tanda C1 sin ejecutar (el Sr. Soto lanza la suite al hacer commit). Necesita Edge o Chrome (variable BROWSER para indicar
// otro); si no hay ninguno, las pasadas de navegador se saltan.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,PAGE,MANUAL_JS,testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const CSS=[...PAGE.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
const partes=sel=>{const o=[];let d=0,a='';for(const ch of sel){if(ch==='(')d++;if(ch===')')d--;if(ch===','&&!d){o.push(a);a='';}else a+=ch;}o.push(a);return o.map(x=>x.trim()).filter(Boolean);};
// LIBROS_CM tal cual está en el código (es un literal con funciones flecha: se evalúa aparte, sin el resto de la app)
const librosCM=()=>{const m=PAGE.match(/\nconst LIBROS_CM=(\{[\s\S]*?\n\});\n/);assert.ok(m,'falta LIBROS_CM');return new Function('return '+m[1])();};
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
const contraste=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};

test('libro del compendio: el marcado envuelve los nodos de siempre sin moverlos de #view-compendio',()=>{
  const i=PAGE.indexOf('<section class="vpage" id="view-compendio"'),j=PAGE.indexOf('</section>',i);
  assert.ok(i>0&&j>i,'falta la vista del compendio');
  const v=PAGE.slice(i,j).replace(/<!--[\s\S]*?-->/g,'');
  for(const s of ['class="gk-libro" data-gklibro=""','class="gk-cintas" role="tablist"','data-gkcintas','class="gk-cuero"','gk-cantonera gk-c1','gk-cantonera gk-c4',
    'class="gk-lomo"','data-gklomo','class="gk-pliego"','class="gk-pagina gk-izq"','data-gkcab','class="modline"','id="cm-q"','id="cm-f1"','id="cm-f2"','id="cm-fu"',
    'data-act="itnew"','data-gkcuenta','id="gk-indice" role="tabpanel"','id="cm-list"','data-gkvolver','class="gk-pagina gk-der"','id="gk-ent"','data-gkpie','data-gkmv="-1"',
    'data-gkmv="1"','data-gkaviso','class="gk-esquina"'])
    assert.ok(v.includes(s),'falta en el marcado: '+s);
  assert.ok(v.indexOf('data-cmnav')<v.indexOf('class="gk-libro"'),'los apartados (.cmtabs) siguen en el DOM encima del libro, fuera de él (ocultos en el libro)');
  // tanda C2: sin título ni barra de apartados encima del libro; se cambia de libro desde la cabecera de la página izquierda
  assert.match(v,/<div class="gk-cab"><div class="gk-cabin" data-gkcab><\/div><div class="gk-cambia">/,'la cabecera lleva el título (data-gkcab) y «Cambiar de libro»');
  assert.match(v,/<button type="button" class="btn gk-cambia-b" data-gklibros aria-expanded="false" aria-controls="gk-libros"[^>]*><svg class="ic" aria-hidden="true"><use href="#i-books"\/><\/svg><span class="gk-cambia-t">Cambiar de libro<\/span><\/button>/,'botón con icono de libros, aria-expanded y nombre');
  assert.match(v,/<div class="gk-menu" id="gk-libros" tabindex="-1" hidden><nav aria-label="Libros del compendio"><ul class="gk-menu-l" data-gklibros-lista><\/ul><\/nav><a class="gk-menu-e" href="#inicio">/,'desplegable con la lista y la Estantería');
  assert.match(CSS,/html\[data-estilo~="grimorio-compendio"\] #view-compendio>\.cmtabs\{display:none\}/,'la barra de apartados no se ve en el libro');
  assert.match(CSS,/html\[data-estilo~="grimorio-compendio"\] #view-compendio>\.vhead\{position:absolute;width:1px;height:1px;[^}]*clip:rect\(0 0 0 0\)/,'el título solo queda para el lector de pantalla');
  // la lista del desplegable sale de renderCmNav (mismos apartados de ctabs(), recuentos y enlaces): no se duplica la lógica
  assert.match(PAGE,/function renderCmNav\(tab\)\{[\s\S]*?const ls=ctabs\(\)\.map[\s\S]*?\[data-cmnav\][\s\S]*?\[data-gklibros-lista\][\s\S]*?href="#compendio\/\$\{o\.k\}"/,'renderCmNav pinta la barra y el desplegable');
  assert.ok(v.indexOf('gk-izq')<v.indexOf('id="cm-q"')&&v.indexOf('id="cm-q"')<v.indexOf('id="cm-list"')&&v.indexOf('id="cm-list"')<v.indexOf('gk-der'),'índice a la izquierda, entrada a la derecha');
  assert.match(v,/<button type="button" class="gk-marca" data-gkmarca hidden disabled/,'el marcapáginas (tanda aparte) existe oculto y desactivado');
  assert.match(PAGE,/function gkMarcapaginas\(\)\{return false;\}/,'los marcapáginas todavía no hacen nada');
});

test('libro del compendio: CSS en su ámbito, sin !important, tokens por familia y solo fuentes admitidas',()=>{
  const reglas=[...CSS.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(m=>/\.gk-|gk-pagina|gk-barra|gk-pasa|--gk-|#gk-/.test(m[1]+m[2])&&!/^\s*(\d+%|from|to)\s*$/.test(m[1])&&!/@property|@keyframes/.test(m[1]));
  assert.ok(reglas.length>=80,'faltan las reglas del libro ('+reglas.length+')');
  for(const [,sel] of reglas)for(const s of partes(sel))
    assert.match(s,/^(html\[data-estilo~="grimorio-compendio"\]|html:not\(\[data-estilo~="grimorio-compendio"\]\) #view-compendio |#view-compendio )/,'selector fuera de ámbito: '+s);
  assert.ok(!reglas.some(([,,b])=>/!important/.test(b)),'sin !important');
  // lo que no cuelga de la zona solo pliega o esconde la carcasa (sin estilo, o al imprimir)
  for(const [,sel,b] of reglas)if(!/^\s*html\[data-estilo~="grimorio-compendio"\]/.test(sel))assert.match(b.trim(),/^display:(contents|none)$/,'regla fuera de la zona que pinta: '+sel.trim().slice(0,90));
  // tokens del libro: Arsenal por defecto (cuero rojo y latón), Reglas y Tablas en tela pizarra sin cantoneras, Héroes en ciruela y oro
  assert.match(CSS,/html\[data-estilo~="grimorio-compendio"\] #view-compendio \.gk-libro\{--gk-papel:#231e16;[^}]*--gk-cuero-a:#5c1d22;--gk-cuero-b:#3a0f13;/,'tokens del Arsenal');
  assert.match(CSS,/\.gk-libro:is\(\[data-gklibro="reglas"\],\[data-gklibro="tablas"\]\)\{--gk-papel:#1c2025;[^}]*--gk-cuero-a:#35465a;--gk-cuero-b:#222e3c;/,'tokens de Reglas y Tablas');
  assert.match(CSS,/\.gk-libro:is\(\[data-gklibro="reglas"\],\[data-gklibro="tablas"\]\) \.gk-cantonera\{display:none\}/,'Reglas sin cantoneras');
  assert.match(CSS,/\[data-gklibro="dotes"\]\)\{\s*--gk-papel:#201c24;[^}]*--gk-cuero-a:#46304f;--gk-cuero-b:#281a2e;/,'tokens de Héroes');
  for(const b of ['clases','subclases','rasgos','especies','trasfondos','dotes','tablas'])assert.match(CSS,new RegExp('\\.gk-libro\\[data-gklibro="'+b+'"\\]\\{--gk-acento:#[0-9a-f]{6}'),'el libro '+b+' tiene su acento');
  // contraste sobre su papel: texto ≥ 4,5:1 (se mide el acento, el texto suave y el borde de control ≥ 3:1)
  const pares=[['#1c2025','#e8eaed'],['#1c2025','#b8c0cc'],['#1c2025','#8ec6ff'],['#1c2025','#9fd8c4'],['#231e16','#efe6d2'],['#231e16','#d0c3a4'],['#231e16','#f0c27a'],
    ['#201c24','#ece6ef'],['#201c24','#c4b9ca'],...['#f0cf7a','#cfe08a','#f6b48a','#9fd0f0','#e8cf86','#e2b8f5'].map(a=>['#201c24',a])];
  for(const [p,t] of pares)assert.ok(contraste(p,t)>=4.5,'contraste '+t+' sobre '+p+': '+contraste(p,t).toFixed(2));
  for(const [p,c] of [['#1c2025','#7d8a9c'],['#231e16','#9a8458'],['#201c24','#8d7f96']])assert.ok(contraste(p,c)>=3,'borde de control '+c+' sobre '+p+': '+contraste(p,c).toFixed(2));
  assert.ok(!/Rockwell|Copperplate|Trajan|Roboto Slab|Cambria|Book Antiqua/i.test(CSS),'fuentes sin aprobar en el CSS');
  // giro de página propio (tipo gk-pasa) y con «menos movimiento» nada
  assert.match(CSS,/@media screen and \(prefers-reduced-motion:no-preference\)\{\s*html\[data-estilo~="grimorio-compendio"\]:active-view-transition-type\(gk-pasa\) #view-compendio:not\(\[hidden\]\) \.gk-der\{view-transition-name:gk-pagina\}/,'giro de la página derecha');
  assert.ok(!/(^|[\s,{])\.(libro|cuero|pagina|cinta|cintas|pliego|lomo-grab|esquina|pager)\b/m.test(CSS),'clases del prototipo sin prefijo');
});

test('motor LIBROS_CM: un libro por apartado, con lo que pinta la carcasa',()=>{
  const L=librosCM(),CT=[...PAGE.match(/\nconst CTABS=(\[[^\n]*\]);/)[1].matchAll(/\['([a-z]+)'/g)].map(m=>m[1]);
  const CM=[...PAGE.match(/\nconst CM_TABS=(\[[^\n]*\]);/)[1].matchAll(/\['([a-z]+)'/g)].map(m=>m[1]);
  assert.deepEqual(Object.keys(L).sort(),[...CT].sort(),'un libro por apartado de CTABS');
  for(const [k,g] of Object.entries(L)){
    for(const c of ['vista','titulo','rotulo','fam','ic','busca','orden'])assert.ok(typeof g[c]==='string'&&g[c],k+' sin '+c);
    assert.ok(['bestiario','conjuros','arsenal','heroes','reglas'].includes(g.fam),k+': familia desconocida '+g.fam);
    assert.ok(['nombre','clase'].includes(g.orden),k+': orden desconocido');
    assert.ok(PAGE.includes('<symbol id="i-'+g.ic+'"')||PAGE.includes('id="i-'+g.ic+'"'),k+': el emblema '+g.ic+' no es un icono de la app');
    assert.ok(Array.isArray(g.cintas)&&g.cintas.length>=2,k+' sin colores de cinta');
    for(const c of g.cintas)assert.ok(contraste(c,'#ffffff')>=4.5,k+': texto blanco sobre la cinta '+c+' ('+contraste(c,'#ffffff').toFixed(2)+')');
    assert.equal(g.vista==='compendio',CM.includes(k),k+': lo sirve #view-compendio si y solo si está en CM_TABS');
  }
  assert.deepEqual(['criaturas','conjuros','armas'].map(k=>L[k].vista),['criaturas','conjuros','armas'],'criaturas, conjuros y armas siguen en su vista (C2-C4)');
  const cols=PAGE.match(/\nconst CM_COLS=\{([\s\S]*?)\n\};/)[1];
  for(const [k,g] of Object.entries(L))for(const c of g.ver||[])assert.ok(new RegExp('\\n  '+k+':\\[[^\\n]*\\[\''+c+'\'').test('\n'+cols),k+': la columna breve «'+c+'» no está en CM_COLS');
  assert.equal(L.subclases.nom({sub:'Campeón',n:'Campeón (Guerrero)'}),'Campeón','las subclases se indexan por su nombre de subclase');
  assert.equal(L.rasgos.nom({base:'Furia',n:'Furia (Bárbaro)'}),'Furia','los rasgos, por su nombre sin la clase');
});

test('ficha de un objeto: peso y valor en su franja, sin repetirlos en el subtítulo ni en la tabla de datos',()=>{
  const m=PAGE.match(/\nfunction objDatos\(x\)\{[\s\S]*?\n\}\n/),f=PAGE.match(/\nconst objFranja=([^\n]*);\n/);
  assert.ok(m&&f,'faltan objDatos y objFranja');
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const objDatos=new Function(m[0]+';return objDatos;')(),objFranja=new Function('esc','return '+f[1])(esc);
  // herramienta: la celda «Peso: …» sale de la tabla (que queda con su única celda, a todo el ancho) y el valor viene de «precio»
  const h=objDatos({d:'<table class="cmtab"><tbody><tr><td>Característica: Fuerza Utilizar: x Fabricar: y</td><td>Peso: 3 kg</td></tr></tbody></table>',precio:'8 po',peso:3});
  assert.deepEqual([h.peso,h.valor],['3 kg','8 po']);
  assert.equal(h.d,'<table class="cmtab"><tbody><tr><td>Característica: Fuerza Utilizar: x Fabricar: y</td></tr></tbody></table>','sin la columna Peso');
  assert.equal(objFranja(h),'<dl class="objdatos"><div class="objdato"><dt>Peso</dt><dd>3 kg</dd></div><div class="objdato"><dt>Valor</dt><dd>8 po</dd></div></dl>');
  // arma: los párrafos «Peso» y «Precio» pasan a la franja; el texto conserva el formato de origen («125 g», «0,5 kg»)
  const a=objDatos({d:'<p><b>Daño:</b> 1d4</p><p><b>Peso:</b> 125 g</p><p><b>Precio:</b> 5 pc</p>'});
  assert.deepEqual([a.peso,a.valor,a.d],['125 g','5 pc','<p><b>Daño:</b> 1d4</p>']);
  // instrumento: el «Peso: … .» suelto del texto
  assert.deepEqual(objDatos({d:'<p>Canción (CD 15). <b>Peso:</b> 0,5 kg. Variante de «X».</p>',precio:'2 po'}),{peso:'0,5 kg',valor:'2 po',d:'<p>Canción (CD 15). Variante de «X».</p>'});
  // solo peso (del campo, en kg con coma), sin valor: la franja solo lleva el peso; sin ninguno, no hay franja
  const s=objDatos({d:'<p>Texto.</p>',peso:0.5});
  assert.deepEqual([s.peso,s.valor],['0,5 kg','']);
  assert.equal(objFranja(s),'<dl class="objdatos"><div class="objdato"><dt>Peso</dt><dd>0,5 kg</dd></div></dl>');
  assert.equal(objFranja(objDatos({d:'<p>Un anillo.</p>'})),'');
  // las tablas de referencia con columna «Peso» no se tocan; un módulo con otra cosa en d tampoco rompe
  const ref='<table class="cmtab"><thead><tr><th>Objeto</th><th>Peso</th><th>Precio</th></tr></thead><tbody><tr><td>Abrojos</td><td>1 kg</td><td>1 po</td></tr></tbody></table>';
  assert.equal(objDatos({d:ref}).d,ref);
  assert.equal(objDatos({d:{}}).d,null);
  assert.equal(objFranja(objDatos({d:'',precio:'<img src=x>'})),'<dl class="objdatos"><div class="objdato"><dt>Valor</dt><dd>&lt;img src=x&gt;</dd></div></dl>','el valor se escapa');
  // en la ficha (bOtherView) el subtítulo del objeto va sin el precio y la franja justo debajo; cmBody (inventario, revisión) no cambia
  assert.match(PAGE,/const ob=ty==='objetos'\?objDatos\(x\):null;[\s\S]*?cmSub\(ty,x,!!ob\)[\s\S]*?<div class="sub">\$\{esc\(sub\)\}<\/div>\$\{ob\?objFranja\(ob\):''\}<hr>/,'franja bajo el subtítulo');
  assert.match(PAGE,/function cmSub\(tab,x,sinPrecio\)\{[\s\S]*?tab==='objetos'\?\[x\.t\|\|OBJ_KIND\[x\.k\],x\.r,!sinPrecio&&x\.precio\]/,'el subtítulo deja el precio solo fuera de la ficha (búsqueda, ventana flotante)');
});

test('libro del compendio: rutas, búsqueda y rendimiento por construcción',()=>{
  assert.match(PAGE,/r\.slug\?\(gkTab\(r\.tab\)\?'compendio':'ficha'\)/,'con el libro, la entrada se abre en #view-compendio; sin él, en la ficha suelta');
  assert.match(PAGE,/function hvGo\(e,tab,res\)\{[\s\S]*?if\(x\)cmIr\(fichaHref\(tab\(\),x\.n\)\);/,'abrir una fila cambia el hash (Atrás funciona)');
  assert.match(PAGE,/function cmIr\(h\)\{if\(gkTab\(cmTab\)&&curView\(\)==='compendio'&&h\.startsWith\('#compendio\/'\+cmTab\+'\/'\)\)gkIr\(h\);else location\.hash=h;\}/);
  assert.match(PAGE,/addEventListener\('hashchange',f,\{once:true\}\);setTimeout\(f,400\);location\.hash=h;/,'el giro de página cambia location.hash');
  assert.match(PAGE,/try\{Store\.set\('cm-last',r\.tab\);\}catch\{\}/,'cm-last se sigue guardando');
  assert.match(PAGE,/if\(esJug\(\)&&\(JUG_NO\.includes\(viewOf\(r\)\)\|\|\(r\.page==='compendio'&&r\.tab==='criaturas'\)\)\)\{location\.replace/,'el jugador sigue sin criaturas');
  assert.match(PAGE,/\$\('#cm-q'\)\.addEventListener\('input',\(\)=>\{clearTimeout\(t\);t=setTimeout\(\(\)=>renderCompendio\(true\),150\);\}\);/,'al teclear, 150 ms de respiro');
  assert.match(PAGE,/\(!q\|\|cmNomF\(x\.n\)\.includes\(q\)\|\|\(!!x\.en&&cmNomF\(String\(x\.en\)\)\.includes\(q\)\)\)/,'busca por el nombre y por el nombre en inglés');
  assert.match(PAGE,/res\.slice\(0,500\)/,'el tope de 500 filas sigue');
  assert.match(PAGE,/Mostrando 500 de \$\{res\.length\}\. Afina la búsqueda\./,'y su aviso');
  assert.match(PAGE,/const GK_INI=new Map\(\),GK_PASO=26/,'las iniciales se calculan una vez por nombre');
  assert.match(PAGE,/const Indice=\(\(\)=>\{[\s\S]*?invalida\(\)\{L=null;CM_ALL=null;\}/,'al cambiar los módulos se rehace la lista guardada');
});

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const go=async h=>{location.hash=h;await wait(700);};
  const V=()=>document.getElementById('view-compendio'),q=s=>V().querySelector(s),qa=s=>[...V().querySelectorAll(s)];
  const vis=el=>!!el&&getComputedStyle(el).display!=='none'&&!el.closest('[hidden]')&&el.getClientRects().length>0;
  const L=()=>q('.gk-libro'),cintas=()=>qa('.gk-cinta'),sel=()=>cintas().find(c=>c.getAttribute('aria-selected')==='true');
  const cuenta=()=>q('[data-gkcuenta]').textContent,filas=()=>qa('#cm-list tr.sprow');
  const sinMontar=()=>{const r=cintas().map(e=>e.getBoundingClientRect());return r.length>=2&&r.every((a,i)=>r.every((b,j)=>j<=i||!(a.left<b.right-.5&&b.left<a.right-.5&&a.top<b.bottom-.5&&b.top<a.bottom-.5)));};
  const tecla=(el,k)=>el.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
  // al pasar de vertical a fila (o al revés) la cinta elegida se desliza (translate, .2s) y, a mitad, pisa a la vecina. Se mide la posición de
  // reposo: la transición se lleva a su final (con carga, el navegador sin ventana puede dejarla parada en el instante 0 más de un segundo)
  const quietas=()=>{for(const a of document.getAnimations()){const t=a.effect&&a.effect.target;if(t instanceof Element&&t.closest('#view-compendio .gk-cintas'))a.finish();}};
  try{
    await wait(1200);
    // el acceso obligatorio (#acctmodal, modal) se abre al terminar de arrancar: mientras está abierto, el resto de la página no recibe teclas
    for(let i=0;i<20&&!(document.getElementById('acctmodal')||{}).open;i++)await wait(250);
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}
     // depende de la red (supabase-js del CDN) y puede abrirse más tarde, a mitad del flujo, dejando la página inerte: se vuelve a cerrar en el acto
     if(ac)new MutationObserver(()=>{if(!ac.hidden){ac.hidden=true;syncModalOpen();}}).observe(ac,{attributes:true,attributeFilter:['hidden']});}await wait(100);
    ${MANUAL_JS}
    if(/reducido/.test(location.search)){
      await go('#compendio/reglas');
      ok('reducido: cintas en fila y horizontales',L().hasAttribute('data-gkfila')&&q('[data-gkcintas]').getAttribute('aria-orientation')==='horizontal');
      ok('reducido: sin entrada no hay página derecha',!vis(q('.gk-der'))&&vis(q('#gk-indice')));
      ok('reducido: sin desborde lateral',document.documentElement.scrollWidth<=innerWidth+1);
      {const b=q('[data-gklibros]'),m=q('#gk-libros');b.click();await wait(200);const r=m.getBoundingClientRect();
       ok('reducido: sin título ni barra de apartados; «Cambiar de libro» abre la lista sin salirse de la ventana',!vis(V().querySelector('.cmtabs'))&&vis(b)&&!m.hidden&&r.left>=0&&r.right<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1);
       tecla(document.activeElement,'Escape');await wait(100);}
      filas()[0].click();await wait(900);
      ok('reducido: al abrir una entrada el índice se pliega y queda «Volver al índice»',!vis(q('#gk-indice'))&&vis(q('[data-gkvolver]'))&&!vis(q('[data-gkcintas]')));
      ok('reducido: la entrada se ve con la ficha real y sin los apartados encima',vis(q('#gk-ent'))&&!!q('#gk-ent .sb h3')&&!vis(V().querySelector('.cmtabs')));
      ok('reducido: el foco no se queda en una fila escondida',!document.activeElement||!V().contains(document.activeElement)||document.activeElement.getClientRects().length>0);
      q('[data-gkvolver]').click();await wait(700);
      ok('reducido: «Volver al índice» vuelve al libro',location.hash==='#compendio/reglas'&&vis(q('#gk-indice')));
      throw 'fin';
    }
    if(/ventana/.test(location.search)){
      await go('#compendio/reglas');gkCintasEncaja();quietas();
      const n=cintas().length,h=q('.gk-pliego').getBoundingClientRect().height;
      ok('ventana baja: cintas en vertical solo si caben',L().hasAttribute('data-gkfila')===(n*26>h-24));
      ok('ventana baja: las cintas no se montan',sinMontar());
      ok('ventana baja: orientación accesible acorde',q('[data-gkcintas]').getAttribute('aria-orientation')===(L().hasAttribute('data-gkfila')?'horizontal':'vertical'));
      ok('ventana baja: sin desborde lateral',document.documentElement.scrollWidth<=innerWidth+1);
      throw 'fin';
    }
    // ---- Reglas (máster, 1440×900)
    await go('#compendio/reglas');
    ok('Reglas es un libro visible con su nombre, su lomo y su emblema',vis(L())&&L().dataset.gklibro==='reglas'&&q('.gk-titulo').textContent==='Libro de reglas'&&q('[data-gklomo]').textContent==='Libro de reglas'&&!!q('.gk-emblema svg'));
    ok('el buscador lleva el ejemplo del libro',document.getElementById('cm-q').placeholder===LIBROS_CM.reglas.busca);
    const ini=[...new Set(CM_ALL.map(x=>gkIni(LIBROS_CM.reglas,x)))];
    ok('una cinta «Todo» más una por inicial real',cintas().length===ini.length+1&&cintas()[0].textContent==='Todo'&&sel()===cintas()[0]);
    ok('las cintas son pestañas con una sola tabulable',cintas().every(c=>c.getAttribute('role')==='tab'&&c.getAttribute('aria-controls')==='gk-indice')&&cintas().filter(c=>c.tabIndex===0).length===1);
    ok('cuenta «N de M reglas»',new RegExp('^'+CM_RES.length+' de '+CM_ALL.length+' reglas$').test(cuenta()));
    ok('el índice son las filas de siempre, con cabeceras de letra',filas().length===Math.min(500,CM_RES.length)&&qa('#cm-list tr.gk-grupo').length>=2);
    ok('sin entrada, la página derecha es la portadilla y no hay paginador',!!q('#gk-ent .gk-portadilla')&&q('[data-gkpie]').hidden);
    quietas();
    ok('en escritorio las cintas van en vertical si caben y no se montan',L().hasAttribute('data-gkfila')===(cintas().length*26>q('.gk-pliego').getBoundingClientRect().height-24)&&sinMontar());
    // cintas: filtrar por letra, teclado (flechas, Inicio y Fin)
    const c=cintas()[2],l=c.dataset.gkletra;c.click();await wait(200);
    ok('una cinta filtra el índice por su letra',sel()===c&&filas().length>0&&CM_RES.every(x=>gkIni(LIBROS_CM.reglas,x)===l)&&cuenta().endsWith('letra '+l)&&q('#gk-indice').getAttribute('aria-labelledby')===c.id);
    c.focus();tecla(c,'ArrowRight');await wait(200);
    ok('flecha: pasa a la cinta siguiente y la elige',document.activeElement===cintas()[3]&&sel()===cintas()[3]);
    tecla(sel(),'End');await wait(200);
    ok('Fin: la última cinta',sel()===cintas()[cintas().length-1]);
    tecla(sel(),'Home');await wait(200);
    ok('Inicio: «Todo» y vuelve la lista entera',sel()===cintas()[0]&&CM_RES.length===CM_ALL.length);
    // búsqueda con respiro
    const qi=document.getElementById('cm-q'),antes=filas().length;qi.value='ventaja';qi.dispatchEvent(new Event('input',{bubbles:true}));
    ok('al teclear no se filtra en el acto',filas().length===antes);
    await wait(400);
    ok('a los 150 ms sí, por el nombre',filas().length>=1&&filas().length<antes&&filas().some(r=>/Ventaja/.test(r.textContent)));
    // abrir una entrada: la ficha real en la página derecha, la fila marcada, el paginador
    const f=filas().find(r=>/^Ventaja/.test(r.textContent.trim()))||filas()[0],nom=CM_RES[+f.dataset.i].n;f.click();await wait(1000);
    ok('la fila abre la entrada en el mismo libro y con su ruta',location.hash===fichaHref('reglas',nom)&&curView()==='compendio'&&q('#gk-ent .sb h3').textContent===nom);
    ok('la entrada es la ficha de siempre (bOtherView, con su barra)',!!q('#gk-ent .sb[data-who]')&&!!q('#gk-ent [data-act="itclone"]'));
    ok('la fila abierta queda marcada',f.getAttribute('aria-current')==='true');
    ok('el paginador dice qué entrada es',!q('[data-gkpie]').hidden&&/^entrada \\d+ de \\d+$/.test(q('[data-gkpager]').textContent));
    qi.value='';qi.dispatchEvent(new Event('input',{bubbles:true}));await wait(400);
    const h1=location.hash;scrollTo(0,200);await wait(100);const y=scrollY;
    q('[data-gkmv="1"]').click();await wait(1000);
    ok('‹ › cambia de entrada y de hash',location.hash!==h1&&location.hash.startsWith('#compendio/reglas/'));
    ok('dentro del libro la página no salta',Math.abs(scrollY-y)<=1);
    history.back();await wait(1000);
    ok('Atrás vuelve a la entrada anterior',location.hash===h1&&q('#gk-ent .sb h3').textContent===nom);
    ok('cm-last recuerda el libro',Store.get('cm-last')==='reglas');
    // otro libro: su aspecto, la cinta vuelve a «Todo», filtros con nombre
    await go('#compendio/objetos');
    ok('Objetos es el libro del Arsenal',L().dataset.gklibro==='objetos'&&q('.gk-titulo').textContent===LIBROS_CM.objetos.titulo&&sel()===cintas()[0]);
    ok('los filtros llevan nombre accesible',document.getElementById('cm-f1').getAttribute('aria-label')==='Categoría de objeto'&&document.getElementById('cm-f2').getAttribute('aria-label')==='Rareza');
    ok('el dato breve de la fila es la columna del libro',filas().length>0&&filas()[0].querySelectorAll('td[data-gkver]').length===2);
    // sin título ni barra de apartados encima del libro (siguen en el DOM, ocultos): se cambia de libro desde su cabecera
    {const nav=V().querySelector('[data-cmnav]');ok('en el libro la barra de apartados existe pero no se ve, ni el título',!!nav&&nav.querySelectorAll('a[href^="#compendio/"]').length===CTABS.length&&!vis(nav)&&V().querySelector('.vhead').getBoundingClientRect().height<=1);}
    const bl=q('[data-gklibros]'),ml=q('#gk-libros'),enl=()=>[...ml.querySelectorAll('a')];
    ok('«Cambiar de libro» se ve en la cabecera, cerrado y con 44 px',vis(bl)&&!!bl.closest('.gk-cab')&&bl.getAttribute('aria-expanded')==='false'&&ml.hidden&&bl.getBoundingClientRect().height>=44);
    bl.click();await wait(200);
    ok('abre la lista de apartados (los de ctabs, con recuento) y la Estantería; el foco va al libro actual',!ml.hidden&&bl.getAttribute('aria-expanded')==='true'
      &&[...ml.querySelectorAll('[data-gklibros-lista] a')].map(a=>a.getAttribute('href')).join()===ctabs().map(t=>'#compendio/'+t[0]).join()
      &&/^\\d+$/.test(ml.querySelector('a[href="#compendio/objetos"] .gk-menu-n').textContent)&&!!ml.querySelector('a[href="#inicio"]')
      &&document.activeElement===ml.querySelector('a[aria-current="page"][href="#compendio/objetos"]')&&enl().every(a=>a.getBoundingClientRect().height>=44));
    {const i=enl().indexOf(document.activeElement);tecla(document.activeElement,'ArrowDown');ok('flecha abajo pasa al siguiente enlace',document.activeElement===enl()[i+1]);}
    tecla(document.activeElement,'Escape');await wait(100);
    ok('Escape lo cierra y el foco vuelve al botón',ml.hidden&&bl.getAttribute('aria-expanded')==='false'&&document.activeElement===bl);
    bl.click();await wait(100);document.body.click();await wait(100);
    ok('un clic fuera lo cierra',ml.hidden&&bl.getAttribute('aria-expanded')==='false');
    bl.click();await wait(100);ml.querySelector('a[href="#compendio/dotes"]').click();await wait(900);
    ok('elegir un apartado navega a su libro y cierra la lista',location.hash==='#compendio/dotes'&&L().dataset.gklibro==='dotes'&&ml.hidden&&document.activeElement===bl);
    // la entrada de un objeto: peso y valor en la franja, no en el subtítulo ni en la tabla de datos
    await go(fichaHref('objetos','Herramientas de carpintero'));
    {const e=q('#gk-ent'),dd=[...e.querySelectorAll('.objdatos .objdato')].map(d=>d.querySelector('dt').textContent+'|'+d.querySelector('dd').textContent);
     ok('objeto con peso y valor: franja bajo el subtítulo; ni el valor en el subtítulo ni el peso en la tabla',dd.join()==='Peso|3 kg,Valor|8 po'&&e.querySelector('.sb .sub').nextElementSibling===e.querySelector('.objdatos')
       &&e.querySelector('.sb .sub').textContent==='Objeto · Herramienta · XPHB'&&!/Peso/.test(e.querySelector('.cmbody').textContent)&&e.querySelectorAll('.cmbody .cmtab td').length===1);}
    {const x=CM_ALL.find(x=>{const o=objDatos(x);return o.peso&&!o.valor;});if(x)await go(fichaHref('objetos',x.n));
     ok('objeto con peso y sin valor: la franja solo lleva el peso',!!x&&[...q('#gk-ent').querySelectorAll('.objdatos dt')].map(d=>d.textContent).join()==='Peso');}
    await go('#compendio/clases');
    ok('Clases: tarjetas y la portadilla abre la primera por su nombre',qa('#cm-list .clcard').length>0&&q('.gk-primera').textContent==='Abrir «'+CM_RES[0].n+'»');
    await go('#compendio/rasgos');
    ok('Rasgos: cabeceras por clase',qa('#cm-list tr.gk-grupo').some(t=>t.textContent===CM_RES[0].cls));
    // jugador: lo mismo que hoy
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');navRev();
    await go('#compendio/objetos');
    ok('el jugador ve el libro sin objetos mágicos',vis(L())&&!CM_ALL.some(x=>x.k==='magico'));
    q('[data-gklibros]').click();await wait(200);
    {const hs=[...q('#gk-libros').querySelectorAll('[data-gklibros-lista] a')].map(a=>a.getAttribute('href'));
     ok('el jugador no ve Criaturas ni Tablas en «Cambiar de libro»',hs.length>0&&!hs.includes('#compendio/criaturas')&&!hs.includes('#compendio/tablas')&&hs.includes('#compendio/conjuros'));}
    tecla(document.activeElement,'Escape');await wait(100);
    await go('#compendio/criaturas');
    ok('el jugador no entra en las criaturas',location.hash==='#compendio/conjuros');
    Store.campaigns.setRol(Store.campaigns.active(),'master');navRev();
    // sin la zona: la lista de siempre y la ficha suelta
    const est=document.documentElement.dataset.estilo;document.documentElement.dataset.estilo=est.split(' ').filter(z=>z!=='grimorio-compendio').join(' ');
    await go('#compendio/reglas');
    ok('sin el estilo, la carcasa se pliega y vuelven el título y la barra de apartados',getComputedStyle(L()).display==='contents'&&!vis(q('.gk-der'))&&!vis(q('[data-gkcintas]'))&&filas().length>0&&vis(V().querySelector('.cmtabs'))&&!vis(q('[data-gklibros]')));
    filas()[0].click();await wait(900);
    ok('sin el estilo, la entrada va a la ficha suelta',curView()==='ficha'&&!!document.querySelector('#fc-body .sb h3'));
    document.documentElement.dataset.estilo=est;
  }catch(e){if(e!=='fin')(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

// Pasadas: escritorio (1440×900), ventana baja (1024×768) y reducido (500 px: el mínimo fiable de una ventana headless, ya por debajo de 680 px)
const pasada=(nombre,ancho,busca,cuantas)=>testNav(nombre,{skip:!BROWSER&&'no hay Edge ni Chrome',manual:true,timeout:120000},async()=>{
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__libro.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(head+PAGE+TAIL);}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{r.writeHead(200,{'content-type':f.endsWith('.json')?'application/json':'application/octet-stream'});r.end(readFileSync(f));}catch{r.writeHead(404);r.end();}
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-gk-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,`--window-size=${ancho},${ancho===1024?768:ancho===1440?900:1000}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__libro.html${busca}`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.equal(R.c.length,cuantas,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
pasada('Libro del compendio: Reglas, cintas, búsqueda, entrada, Atrás, otros libros, «Cambiar de libro», peso y valor, jugador y sin estilo',1440,'',41);
pasada('Libro del compendio: ventana baja (1024×768), cintas que no se montan',1024,'?ventana',4);
pasada('Libro del compendio: versión reducida (índice plegado al abrir una entrada, «Cambiar de libro»)',500,'?reducido',8);
