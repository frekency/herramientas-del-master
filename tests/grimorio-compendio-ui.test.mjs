// Libros del compendio (fase 3, tanda C1): cada apartado servido por #view-compendio es un libro (prototipos/grimorio-biblioteca.html).
// Carcasa común .gk-* (cubierta con cantoneras, lomo grabado, cintas A–Z y pliego de dos páginas) alrededor de los nodos de siempre (#cm-q,
// los filtros, #cm-list con sus tr.sprow); motor LIBROS_CM (un objeto por apartado: título, familia, emblema, filtros, columnas breves, cintas).
// Página izquierda = índice; derecha = la entrada abierta con la ficha real (renderFicha → bOtherView, con giveBar e itBar) o la portadilla.
// La ruta #compendio/<apartado>/<slug> abre la entrada en el mismo libro; Atrás, cm-last, los alias y la redirección del jugador no cambian.
// Sin la zona grimorio-compendio, las envolturas son display:contents y la entrada vuelve a la ficha suelta (#view-ficha).
// Conjuros (C2) ya es libro en su vista (#view-conjuros, misma carcasa) y el Bestiario (C3) en la suya (#view-criaturas, solo máster);
// armas sigue en la suya hasta C4.
// Cabecera de una línea («Compendio ›» y el nombre del apartado), índice compacto (búsqueda, «Filtros · N», «+ Nuevo»; en estrecho «A–Z»
// con rejilla de letras en vez de la fila de cintas), barra de acciones de la entrada y tira de datos del conjuro.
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
  assert.match(CSS,/html\[data-estilo~="grimorio-compendio"\] :is\(#view-compendio,#view-conjuros,#view-criaturas\)>\.cmtabs\{display:none\}/,'la barra de apartados no se ve en el libro');
  assert.match(CSS,/html\[data-estilo~="grimorio-compendio"\] :is\(#view-compendio,#view-conjuros,#view-criaturas\)>\.vhead\{position:absolute;width:1px;height:1px;[^}]*clip:rect\(0 0 0 0\)/,'el título solo queda para el lector de pantalla');
  // la lista del desplegable sale de renderCmNav (mismos apartados de ctabs(), recuentos y enlaces): no se duplica la lógica
  assert.match(PAGE,/function renderCmNav\(tab\)\{[\s\S]*?const ls=ctabs\(\)\.map[\s\S]*?\[data-cmnav\][\s\S]*?\[data-gklibros-lista\][\s\S]*?href="#compendio\/\$\{o\.k\}"/,'renderCmNav pinta la barra y el desplegable');
  assert.ok(v.indexOf('gk-izq')<v.indexOf('id="cm-q"')&&v.indexOf('id="cm-q"')<v.indexOf('id="cm-list"')&&v.indexOf('id="cm-list"')<v.indexOf('gk-der'),'índice a la izquierda, entrada a la derecha');
  assert.match(v,/<button type="button" class="gk-marca" data-gkmarca hidden disabled/,'el marcapáginas (tanda aparte) existe oculto y desactivado');
  assert.match(PAGE,/function gkMarcapaginas\(\)\{return false;\}/,'los marcapáginas todavía no hacen nada');
  // cabecera en una línea: «Compendio ›» y el nombre del apartado de CTABS (sin el título de fantasía, que sigue en el lomo)
  assert.match(PAGE,/\nconst gkAp=tab=>\{const t=CTABS\.find\(x=>x\[0\]===tab\);return t\?t\[1\]:tab;\};/,'el nombre del apartado sale de CTABS');
  assert.match(PAGE,/<div class="gk-cabt"><p class="gk-rotulo">Compendio<span aria-hidden="true"> ›<\/span><\/p><h2 class="gk-titulo" title="\$\{esc\(ap\)\}">\$\{esc\(ap\)\}<\/h2><\/div>/,'cabecera: Compendio › apartado');
  assert.match(PAGE,/L\.querySelector\('\[data-gklomo\]'\)\.textContent=g\.titulo;/,'el título de fantasía queda en el lomo');
  assert.match(CSS,/\.gk-cab \.gk-titulo\{[^}]*overflow:hidden;text-overflow:ellipsis;white-space:nowrap/,'el título nunca en dos líneas');
  // la línea de módulos va dentro del panel de filtros; «A–Z» con su rejilla en la fila de búsqueda
  const pf=v.slice(v.indexOf('id="gk-filtros"'),v.indexOf('data-gkchips'));
  assert.ok(pf.includes('class="modline"')&&pf.includes('href="#modulos"'),'«Gestionar módulos» en el panel de filtros');
  assert.match(v,/<button type="button" class="btn gk-az-b" data-gkaz aria-haspopup="true" aria-expanded="false" aria-controls="gk-az" title="Ir a la letra" aria-label="Ir a la letra">/,'botón A–Z');
  assert.match(v,/<div class="gk-az" id="gk-az" role="group" aria-label="Ir a la letra" hidden><\/div>/,'rejilla de letras');
  assert.match(PAGE,/function gkLetra\(l\)\{[\s\S]*?GK\.letra=l;gkX\(\)\.pinta\(\);/,'cintas y rejilla eligen letra con el mismo código');
  assert.match(PAGE,/if\(c\)\{gkLetra\(c\.dataset\.gkletra\|\|''\);return;\}/,'la cinta usa gkLetra');
  assert.match(CSS,/@media \(max-width:899px\)\{[\s\S]*?\.gk-libro \.gk-cintas\{display:none\}[\s\S]*?\.gk-az-b\{display:inline-flex\}/,'en estrecho, el botón en vez de la fila de cintas');
});

test('libro del compendio: CSS en su ámbito, sin !important, tokens por familia y solo fuentes admitidas',()=>{
  const reglas=[...CSS.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(m=>/\.gk-|gk-pagina|gk-barra|gk-pasa|--gk-|#gk-/.test(m[1]+m[2])&&!/^\s*(\d+%|from|to)\s*$/.test(m[1])&&!/@property|@keyframes/.test(m[1]));
  assert.ok(reglas.length>=80,'faltan las reglas del libro ('+reglas.length+')');
  for(const [,sel] of reglas)for(const s of partes(sel))
    assert.match(s,/^(html\[data-estilo~="grimorio-compendio"\]|html:not\(\[data-estilo~="grimorio-compendio"\]\) :is\(#view-compendio,#view-conjuros,#view-criaturas\) |:is\(#view-compendio,#view-conjuros,#view-criaturas\) )/,'selector fuera de ámbito: '+s);
  assert.ok(!reglas.some(([,,b])=>/!important/.test(b)),'sin !important');
  // lo que no cuelga de la zona solo pliega o esconde la carcasa (sin estilo, o al imprimir)
  for(const [,sel,b] of reglas)if(!/^\s*html\[data-estilo~="grimorio-compendio"\]/.test(sel))assert.match(b.trim(),/^display:(contents|none)$/,'regla fuera de la zona que pinta: '+sel.trim().slice(0,90));
  // tokens del libro: Arsenal por defecto (cuero rojo y latón), Reglas y Tablas en tela pizarra sin cantoneras, Héroes en ciruela y oro
  assert.match(CSS,/html\[data-estilo~="grimorio-compendio"\] :is\(#view-compendio,#view-conjuros,#view-criaturas\) \.gk-libro\{--gk-papel:#231e16;[^}]*--gk-cuero-a:#5c1d22;--gk-cuero-b:#3a0f13;/,'tokens del Arsenal');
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
  assert.match(CSS,/@media screen and \(prefers-reduced-motion:no-preference\)\{\s*html\[data-estilo~="grimorio-compendio"\]:active-view-transition-type\(gk-pasa\) :is\(#view-compendio,#view-conjuros,#view-criaturas\):not\(\[hidden\]\) \.gk-der\{view-transition-name:gk-pagina\}/,'giro de la página derecha');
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
  assert.deepEqual(['criaturas','conjuros','armas'].map(k=>L[k].vista),['criaturas','conjuros','armas'],'criaturas, conjuros y armas siguen en su vista; conjuros (C2) y criaturas (C3) ya son libro en la suya');
  assert.match(PAGE,/\nconst GK_VISTAS=\['compendio','conjuros','criaturas'\];/,'vistas con la carcasa del libro: el compendio, conjuros y el Bestiario (C4 añadirá armas)');
  assert.match(PAGE,/\nconst gkTab=tab=>gkOn\(\)&&!!LIBROS_CM\[tab\]&&GK_VISTAS\.includes\(LIBROS_CM\[tab\]\.vista\);/);
  const cols=PAGE.match(/\nconst CM_COLS=\{([\s\S]*?)\n\};/)[1];
  for(const [k,g] of Object.entries(L))for(const c of g.ver||[])assert.ok(new RegExp('\\n  '+k+':\\[[^\\n]*\\[\''+c+'\'').test('\n'+cols),k+': la columna breve «'+c+'» no está en CM_COLS');
  assert.equal(L.subclases.nom({sub:'Campeón',n:'Campeón (Guerrero)'}),'Campeón','las subclases se indexan por su nombre de subclase');
  assert.equal(L.rasgos.nom({base:'Furia',n:'Furia (Bárbaro)'}),'Furia','los rasgos, por su nombre sin la clase');
});

test('libro de conjuros (C2): la carcasa envuelve los nodos de #view-conjuros sin moverlos; estilo azul noche medido',()=>{
  const i=PAGE.indexOf('<section class="vpage" id="view-conjuros"'),j=PAGE.indexOf('</section>',i);
  assert.ok(i>0&&j>i,'falta la vista de conjuros');
  const v=PAGE.slice(i,j).replace(/<!--[\s\S]*?-->/g,'');
  for(const s of ['id="vs-count"','data-cmnav','class="gk-libro" data-gklibro="conjuros"','data-gkcintas','class="gk-cuero"','data-gklomo','class="gk-pliego"','class="gk-pagina gk-izq"','data-gkcab',
    'aria-controls="gk-libros-conjuros"','id="gk-libros-conjuros"','data-gklibros-lista','id="bk-count"','id="vs-q"','id="vs-lv"','id="vs-cls"','id="vs-sch"','id="vs-fu"','data-act="itnew" data-ty="conjuros"',
    'id="vs-sort"','id="vs-conc"','id="vs-rit"','data-gkcuenta','id="gk-indice-conjuros" role="tabpanel"','id="vs-list"','data-gkvolver href="#compendio/conjuros"','class="gk-pagina gk-der"',
    'id="gk-ent-conjuros"','aria-controls="gk-az-conjuros"','id="gk-az-conjuros"','data-gkpie','data-gkmv="-1"','data-gkmv="1"','data-gkaviso','data-gkmarca hidden disabled','class="gk-esquina"'])
    assert.ok(v.includes(s),'falta en #view-conjuros: '+s);
  assert.ok(v.indexOf('data-cmnav')<v.indexOf('class="gk-libro"')&&v.indexOf('gk-izq')<v.indexOf('id="vs-q"')&&v.indexOf('id="vs-q"')<v.indexOf('id="vs-list"')&&v.indexOf('id="vs-list"')<v.indexOf('gk-der'),'índice a la izquierda (buscador, filtros, lista) y entrada a la derecha');
  // un solo id de cada en la página: la carcasa de conjuros lleva los suyos
  for(const id of ['gk-ent','gk-indice','gk-libros','gk-az','gk-ent-conjuros','gk-indice-conjuros','gk-libros-conjuros','gk-az-conjuros'])assert.equal(PAGE.split('id="'+id+'"').length-1,1,'id repetido o ausente: '+id);
  // estilo: tokens propios, puntos plateados, costura punteada, versalitas y cursiva, capitular; contraste medido
  assert.match(CSS,/\.gk-libro\[data-gklibro="conjuros"\]\{--gk-papel:#1a1b2a;[^}]*--gk-tinta:#ecebf5;--gk-tinta-suave:#c3c5de;[^}]*--gk-acento:#c4c1ff;[^}]*--gk-control:#8489b8;--gk-cuero-a:#272a5c;--gk-cuero-b:#141638;/,'tokens de Conjuros');
  assert.match(CSS,/\[data-gklibro="conjuros"\] \.gk-cuero::before\{[^}]*radial-gradient\(circle,rgb\(238 240 251/,'puntos plateados en el cuero');
  assert.match(CSS,/\[data-gklibro="conjuros"\] \.gk-cuero::after\{border-style:dotted/,'costura punteada');
  assert.match(CSS,/\[data-gklibro="conjuros"\] :is\(\.gk-titulo,\.gk-portit,\.gk-lomo span\)\{font-style:italic;font-variant:small-caps/,'título en versalitas y cursiva');
  assert.match(CSS,/\[data-gklibro="conjuros"\] :is\(#gk-ent,#gk-ent-conjuros,#gk-ent-criaturas\) \.spdesc::first-letter\{float:left;[^}]*font-family:var\(--gr-serif/,'capitular en la descripción');
  for(const t of ['#ecebf5','#c3c5de','#c4c1ff'])for(const p of ['#1a1b2a','#1d1e2d','#25263a'])assert.ok(contraste(p,t)>=4.5,'contraste '+t+' sobre '+p);
  for(const p of ['#1a1b2a','#1d1e2d'])assert.ok(contraste(p,'#8489b8')>=3,'borde de control sobre '+p);
  assert.ok(contraste('#272a5c','#ffe3a8')>=4.5&&contraste('#141638','#ffe3a8')>=4.5,'foco sobre el cuero azul');
  // índice: mismos filtros y criterios de siempre, más la cinta; marcas C y R con su nombre (no solo color); chips de nivel y escuela
  const f=PAGE.match(/\nfunction renderSpellView\(\)\{[\s\S]*?\n\}\n/);assert.ok(f,'falta renderSpellView');
  assert.match(f[0],/\(!q\|\|s\.n\.toLowerCase\(\)\.includes\(q\)\|\|s\.en\.toLowerCase\(\)\.includes\(q\)\)&&\(lv===''\|\|s\.lv===\+lv\)&&\(!cl\|\|s\.cls\.includes\(cl\)\)&&\(!sc\|\|s\.sch===sc\)&&\(!co\|\|s\.conc\)&&\(!ri\|\|s\.rit\)&&\(!fu\|\|'b:'\+\(s\.book\|\|'Libro'\)===fu\)&&\(!le\|\|gkIni\(gk,s\)===le\)/,'mismos filtros, y la letra');
  assert.match(f[0],/res\.slice\(0,400\)/,'tope de 400 filas');
  assert.match(f[0],/Mostrando 400 de \$\{res\.length\}\. Afina los filtros\./,'y su aviso');
  assert.match(f[0],/marca\('C','Concentración'\)/);assert.match(f[0],/marca\('R','Ritual'\)/);
  assert.match(f[0],/<span class="sr-only">\$\{n\}<\/span>/,'la marca lleva su nombre para el lector');
  assert.match(f[0],/if\(gk\)gkTrasLista\(gk,SPELL_LIST,res\);\n\}\n$/,'el libro se completa tras pintar la lista');
  assert.match(PAGE,/const vsFiltra=\(\)=>\{renderSpellView\(\);/);
  assert.match(PAGE,/\{let t=0;\$\('#vs-q'\)\.addEventListener\('input',\(\)=>\{clearTimeout\(t\);t=setTimeout\(vsFiltra,150\);\}\);\}/,'al teclear, 150 ms de respiro');
  assert.match(PAGE,/for\(const id of \['#vs-lv','#vs-cls','#vs-sch','#vs-fu','#vs-conc','#vs-rit','#vs-sort'\]\)\$\(id\)\.addEventListener\('input',vsFiltra\);/,'los demás filtros, en el acto');
  assert.match(PAGE,/if\(v==='conjuros'\)\{if\(libro\)gkRender\(r,nav===true\);else renderSpellView\(\);\}/,'refreshCompView sirve el libro de conjuros');
});

test('Bestiario (C3): la carcasa envuelve los nodos de #view-criaturas sin moverlos; cuero marrón con zarpazos medido; ficha compacta',()=>{
  const i=PAGE.indexOf('<section class="vpage" id="view-criaturas"'),j=PAGE.indexOf('</section>',i);
  assert.ok(i>0&&j>i,'falta la vista de criaturas');
  const v=PAGE.slice(i,j).replace(/<!--[\s\S]*?-->/g,'');
  for(const s of ['id="vc-count"','data-cmnav','class="gk-libro" data-gklibro="criaturas"','data-gkcintas','class="gk-cuero"','gk-cantonera gk-c1','gk-cantonera gk-c4','<span data-gklomo>Bestiario</span>','class="gk-pliego"',
    'class="gk-pagina gk-izq"','data-gkcab','aria-controls="gk-libros-criaturas"','id="gk-libros-criaturas"','data-gklibros-lista','id="vc-q"','aria-controls="gk-az-criaturas"','id="gk-az-criaturas"',
    'aria-controls="gk-filtros-criaturas"','id="gk-filtros-criaturas"','id="vc-src"','id="vc-cr"','id="vc-ty"','id="vc-sort" aria-label="Orden" data-gknocuenta','data-act="newtpl"','data-gklimpia','data-gkchips',
    'data-gkcuenta','id="gk-indice-criaturas" role="tabpanel"','id="vc-list"','data-gkvolver href="#compendio/criaturas"','class="gk-pagina gk-der"','id="gk-ent-criaturas"','data-gkpie','data-gkmv="-1"','data-gkmv="1"',
    'data-gkaviso','data-gkmarca hidden disabled','class="gk-esquina"'])
    assert.ok(v.includes(s),'falta en #view-criaturas: '+s);
  assert.ok(v.indexOf('data-cmnav')<v.indexOf('class="gk-libro"')&&v.indexOf('gk-izq')<v.indexOf('id="vc-q"')&&v.indexOf('id="vc-q"')<v.indexOf('id="vc-list"')&&v.indexOf('id="vc-list"')<v.indexOf('gk-der'),'índice a la izquierda (buscador, filtros, lista) y entrada a la derecha');
  // los filtros de siempre, dentro del panel (con su etiqueta visible); el orden no cuenta como filtro
  const pf=v.slice(v.indexOf('id="gk-filtros-criaturas"'),v.indexOf('data-gkchips'));
  for(const id of ['vc-src','vc-cr','vc-ty','vc-sort'])assert.match(pf,new RegExp('<label class="gk-fl"><span>[^<]+</span><select id="'+id+'"'),id+' va en el panel con su etiqueta');
  for(const id of ['gk-ent-criaturas','gk-indice-criaturas','gk-libros-criaturas','gk-az-criaturas','gk-filtros-criaturas'])assert.equal(PAGE.split('id="'+id+'"').length-1,1,'id repetido o ausente: '+id);
  // motor: tercera vista con la carcasa; gkX sabe su lista, su buscador y cómo repintarla; refreshCompView la sirve
  assert.match(PAGE,/:GK\.tab==='criaturas'\?\{tab:'criaturas',v:\$\('#view-criaturas'\),all:VC_ALL,res:VC_RES,lista:\$\('#vc-list'\),q:'#vc-q',pinta:\(\)=>renderCreatureView\(\)\}/,'gkX del Bestiario');
  assert.match(PAGE,/else if\(v==='criaturas'\)\{if\(libro\)gkRender\(r,nav===true\);else renderCreatureView\(\);\}/,'refreshCompView sirve el Bestiario');
  assert.match(PAGE,/if\(esJug\(\)&&\(JUG_NO\.includes\(viewOf\(r\)\)\|\|\(r\.page==='compendio'&&r\.tab==='criaturas'\)\)\)\{location\.replace/,'el jugador sigue sin criaturas (no cambian los permisos)');
  // estilo: tokens propios, zarpazos solo con gradientes, versalitas sin cursiva; contrastes medidos
  assert.match(CSS,/\.gk-libro\[data-gklibro="criaturas"\]\{--gk-papel:#1f1a14;--gk-superficie:#221c15;--gk-superficie-2:#2b241b;--gk-tinta:#efe5d3;--gk-tinta-suave:#cdbfa6;[^}]*--gk-acento:#f0a868;[^}]*--gk-control:#9a7e5c;--gk-cuero-a:#5a3a1e;--gk-cuero-b:#2d1a0b;/,'tokens del Bestiario');
  assert.match(CSS,/\[data-gklibro="criaturas"\]\{[^}]*--gk-zarpa:linear-gradient\(/,'el surco del zarpazo es un gradiente');
  assert.match(CSS,/\[data-gklibro="criaturas"\] \.gk-cuero::before\{[^}]*background:var\(--gk-zarpa\)[^}]*var\(--gk-zarpa\)[^}]*var\(--gk-zarpa\)[^}]*var\(--gk-zarpa\)[^}]*var\(--gk-zarpa\)[^}]*var\(--gk-zarpa\)/,'seis surcos (tres arriba, tres abajo) en el cuero');
  assert.ok(!/\[data-gklibro="criaturas"\][^{]*\{[^}]*url\(/.test(CSS),'sin imágenes');
  assert.match(CSS,/\[data-gklibro="criaturas"\] :is\(\.gk-titulo,\.gk-portit,\.gk-lomo span\)\{font-variant:small-caps/,'título en versalitas');
  for(const t of ['#efe5d3','#cdbfa6','#f0a868'])for(const p of ['#1f1a14','#221c15','#2b241b'])assert.ok(contraste(p,t)>=4.5,'contraste '+t+' sobre '+p+': '+contraste(p,t).toFixed(2));
  assert.ok(contraste('#1f1a14','#9a7e5c')>=3&&contraste('#2b241b','#9a7e5c')>=3,'borde de control ≥ 3:1');
  assert.ok(contraste('#5a3a1e','#ffe3a8')>=4.5&&contraste('#2d1a0b','#ffe3a8')>=4.5,'foco sobre el cuero marrón');
  assert.ok(contraste('#f0a868','#1e1006')>=4.5,'texto sobre el acento');
  // índice: mismos filtros, búsqueda y orden; la letra; sin tope de filas (como siempre); cabeceras y chips solo con el libro
  const f=PAGE.match(/\nfunction renderCreatureView\(\)\{[\s\S]*?\n\}\n/);assert.ok(f,'falta renderCreatureView');
  assert.match(f[0],/const res=searchBest\(\$\('#vc-q'\)\.value,\$\('#vc-src'\)\.value,\$\('#vc-cr'\)\.value\)\.filter\(m=>\(!ty\|\|m\.ty===ty\)&&\(!le\|\|gkIni\(gk,m\)===le\)\);/,'mismos filtros, y la letra');
  assert.match(f[0],/res\.sort\(sort==='cr'\?\(a,b\)=>crNum\(a\.cr\)-crNum\(b\.cr\)\|\|byN\(a,b\):sort==='ac'\?/,'mismo orden');
  assert.ok(!/res\.slice\(/.test(f[0]),'sin tope de filas, como antes del libro');
  assert.match(f[0],/\$\{sf\?'':th\('ac','CA','num'\)\+th\('hp','PG','num'\)\}/,'el modo seguro sigue ocultando CA y PG');
  assert.match(f[0],/if\(gk\)gkTrasLista\(gk,VC_ALL,res\);\n\}\n$/,'el libro se completa tras pintar la lista');
  assert.match(PAGE,/\{let t=0;\$\('#vc-q'\)\.addEventListener\('input',\(\)=>\{clearTimeout\(t\);t=setTimeout\(vcFiltra,150\);\}\);\}/,'al teclear, 150 ms de respiro');
  // barra de acciones: iconos y el nombre de siempre en title y aria-label; bando y cantidad con title; sin estilo en línea
  const a=PAGE.match(/\nfunction crActions\(m\)\{[\s\S]*?\n\}\n/)[0];
  for(const [act,icn,t] of [['badd','sword','Añadir al combate'],['bclone','copy','Clonar y editar'],['bedit','pencil','Editar'],['bdel','trash','Borrar']])
    assert.ok(a.includes(`data-act="${act}"`)&&a.includes(`title="${t}" aria-label="${t}">\${btAcc('${icn}','${t}')}`),'botón '+act+' con icono y nombre');
  assert.ok(a.includes('<select class="bv-fac" title="Bando">')&&a.includes('<input class="bv-qty" title="Cantidad" type="number" min="1" max="20" value="1">'),'bando y cantidad con title');
  assert.match(CSS,/\.bactions \.bv-qty\{width:70px\}/,'la cantidad conserva su ancho fuera del libro');
  // ficha: CA, PG, velocidad, iniciativa y fuente en una tira; la fuente solo en el Bestiario
  assert.match(PAGE,/<div class="sbtira">\$\{line\('CA',m\.ac\)\}/,'la tira empieza por la CA');
  assert.match(PAGE,/\$\{!c&&crSrc\(m\)\?sbFuente\(m\):''\}<\/div>/,'la fuente cierra la tira (sin encuentro)');
  assert.match(PAGE,/\nfunction sbFuente\(m\)\{[^\n]*title="\$\{esc\(crSrc\(m\)\+p\)\}"[^\n]*p\.&nbsp;/,'sigla y página sin partir, nombre completo en title');
  assert.match(CSS,/(^|\n)\.sb \.sb-fu\{display:none\}/,'fuera del Bestiario la fuente no se ve');
  assert.match(CSS,/#gk-ent-criaturas \.sbtira\{display:flex;flex-wrap:wrap;/,'la tira en línea');
  assert.match(CSS,/#gk-ent-criaturas \.sbtira>\.ln\[data-l="Velocidad"\]\{order:1/,'la velocidad al final');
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
  assert.match(PAGE,/r\.slug\?\(gkTab\(r\.tab\)\?LIBROS_CM\[r\.tab\]\.vista:'ficha'\)/,'con el libro, la entrada se abre en la vista del libro (#view-compendio, #view-conjuros o #view-criaturas); sin él, en la ficha suelta');
  assert.match(PAGE,/function hvGo\(e,tab,res\)\{[\s\S]*?if\(x\)cmIr\(fichaHref\(tab\(\),x\.n\)\);/,'abrir una fila cambia el hash (Atrás funciona)');
  assert.match(PAGE,/function cmIr\(h\)\{const t=GK\.tab;if\(gkTab\(t\)&&curView\(\)===LIBROS_CM\[t\]\.vista&&h\.startsWith\('#compendio\/'\+t\+'\/'\)\)gkIr\(h\);else location\.hash=h;\}/);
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
  // libro de conjuros (C2): la misma carcasa en #view-conjuros
  const C=()=>document.getElementById('view-conjuros'),cq=s=>C().querySelector(s),cqa=s=>[...C().querySelectorAll(s)];
  const LC=()=>cq('.gk-libro'),cc=()=>cqa('.gk-cinta'),csel=()=>cc().find(c=>c.getAttribute('aria-selected')==='true'),cf=()=>cqa('#vs-list tr.sprow');
  // barra de acciones de la entrada (gkAcciones): una fila, 44 px, icono + texto o solo icono (con aria-label y title)
  const barra=()=>{const b=[...document.querySelectorAll('.vpage:not([hidden]) .gk-acciones :is(.btn,select)')],t=b.map(x=>x.getBoundingClientRect().top),bs=b.filter(x=>x.matches('.btn'));
    const oculto=x=>{const s=x.querySelector('.gk-bt');return !!s&&getComputedStyle(s).position==='absolute';};
    return {n:b.length,fila:b.length>=2&&t.every(v=>Math.abs(v-t[0])<=2),alto:b.every(x=>x.getBoundingClientRect().height>=44),
      solo:bs.length>0&&bs.every(x=>oculto(x)&&!!x.getAttribute('aria-label')&&!!x.title&&x.getBoundingClientRect().width>=44),texto:bs.length>0&&bs.every(x=>!oculto(x)&&!!x.querySelector('svg.ic'))};};
  const barraFija=async()=>{const e=document.querySelector('.vpage:not([hidden]) .gk-der>.gk-scroll'),d=document.querySelector('.vpage:not([hidden]) .gk-der');
    if(innerWidth>=900)e.scrollTop=400;else scrollBy(0,700);await wait(200);
    const a=document.querySelector('.vpage:not([hidden]) .gk-acciones').getBoundingClientRect(),dt=Math.max(0,d.getBoundingClientRect().top),r=(innerWidth>=900?e.scrollTop>0:scrollY>0)&&a.top>=dt-1&&a.top<=dt+200&&a.height>30;
    e.scrollTop=0;scrollTo(0,0);await wait(100);return r;};
  const sinMontar=(cs=cintas)=>{const r=cs().map(e=>e.getBoundingClientRect());return r.length>=2&&r.every((a,i)=>r.every((b,j)=>j<=i||!(a.left<b.right-.5&&b.left<a.right-.5&&a.top<b.bottom-.5&&b.top<a.bottom-.5)));};
  const tecla=(el,k)=>el.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
  // al pasar de vertical a fila (o al revés) la cinta elegida se desliza (translate, .2s) y, a mitad, pisa a la vecina. Se mide la posición de
  // reposo: la transición se lleva a su final (con carga, el navegador sin ventana puede dejarla parada en el instante 0 más de un segundo)
  const quietas=()=>{for(const a of document.getAnimations()){const t=a.effect&&a.effect.target;if(t instanceof Element&&t.closest('.gk-libro .gk-cintas'))a.finish();}};
  // cabecera de una línea, parte de la página izquierda que ocupa la lista y filas de la lista enteras a la vista
  const L0=()=>document.querySelector('.vpage:not([hidden]) .gk-libro');
  const cab1=()=>{const c=L0().querySelector('.gk-cab'),t=c.querySelector('.gk-titulo');return c.getBoundingClientRect().height<=48&&t.tagName==='H2'&&t.getBoundingClientRect().height<=parseFloat(getComputedStyle(t).lineHeight)*1.3&&t.scrollWidth<=t.clientWidth+1;};
  const ratio=()=>{const iz=L0().querySelector('.gk-izq').getBoundingClientRect(),cu=L0().querySelector('.gk-cuerpo').getBoundingClientRect();return cu.height/iz.height;};
  const enVista=()=>{const cu=L0().querySelector('.gk-cuerpo').getBoundingClientRect(),b=Math.min(cu.bottom,innerHeight);return [...L0().querySelectorAll('.gk-cuerpo tr.sprow')].filter(r=>{const x=r.getBoundingClientRect();return x.top>=cu.top-1&&x.bottom<=b+1;}).length;};
  // tira de datos del conjuro: filas, fuente en una línea (sin partir) y en la fila de COMPONENTES/ESCUELA/CLASES
  const datos=()=>{const m=L0().querySelector('.gk-der .spmeta');if(!m)return {};const tops=new Set([...m.children].map(s=>Math.round(s.getBoundingClientRect().top))),fu=m.querySelector('[data-sp="fu"]'),co=m.querySelector('[data-sp="comp"]');
    const v=[...fu.querySelectorAll(':scope>span')].find(x=>getComputedStyle(x).display!=='none');
    return {filas:tops.size,una:!!v&&v.getBoundingClientRect().height<=parseFloat(getComputedStyle(v).lineHeight)*1.3&&v.scrollWidth<=v.clientWidth+1&&(!/p\\./.test(v.textContent)||/p\\.\\u00a0\\d/.test(v.textContent)),misma:!!co&&Math.abs(fu.getBoundingClientRect().top-co.getBoundingClientRect().top)<=2,title:!!fu.title};};
  // Bestiario (C3): espera por sondeo (no con retardos fijos) a que se cumpla una condición; la ruta y lo que pinta
  const hasta=async(f,ms=4000)=>{const t0=Date.now();for(;;){let v=false;try{v=f();}catch{}if(v)return true;if(Date.now()-t0>ms)return false;await wait(40);}};
  // ir: cambia la ruta y espera a que la app atienda el hashchange (su oyente va antes que este) y, si se da, a que se cumpla f
  const ir=async(h,f)=>{const p=location.hash===h?null:new Promise(r=>addEventListener('hashchange',r,{once:true}));location.hash=h;if(p)await Promise.race([p,wait(2000)]);await wait(0);return hasta(()=>location.hash===h&&(!f||f()));};
  const B=()=>document.getElementById('view-criaturas'),bq=s=>B().querySelector(s),bqa=s=>[...B().querySelectorAll(s)];
  const LB=()=>bq('.gk-libro'),bc=()=>bqa('.gk-cinta'),bsel=()=>bc().find(c=>c.getAttribute('aria-selected')==='true'),bf=()=>bqa('#vc-list tr.sprow');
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
      ok('reducido: sin fila de cintas (siguen en el DOM, horizontales); en su lugar «A–Z» en la fila de búsqueda',!vis(q('[data-gkcintas]'))&&cintas().length>2&&q('[data-gkcintas]').getAttribute('aria-orientation')==='horizontal'
        &&vis(q('[data-gkaz]'))&&Math.abs(q('[data-gkaz]').getBoundingClientRect().top-q('#cm-q').getBoundingClientRect().top)<=2);
      ok('reducido: cabecera en una línea con «Reglas» (el nombre del apartado)',cab1()&&q('.gk-titulo').textContent==='Reglas');
      ok('reducido: la lista ocupa al menos el 60 % de la página izquierda',ratio()>=.6);
      // «A–Z»: rejilla con «Todo», A–Z y «#»; activas solo las letras con entradas; teclado; elegir filtra como la cinta
      {const b=q('[data-gkaz]'),p=q('#gk-az');b.click();await wait(150);
       const cs=[...p.children],hay=new Set(cintas().map(c=>c.dataset.gkletra)),nc=getComputedStyle(p).gridTemplateColumns.split(' ').length;
       ok('reducido A–Z: abre la rejilla con el foco en la letra elegida, solo letras con entradas activas y celdas de 44 px',!p.hidden&&b.getAttribute('aria-expanded')==='true'&&b.getAttribute('aria-haspopup')==='true'&&cs.length===28&&document.activeElement===cs[0]
         &&cs[0].getAttribute('aria-pressed')==='true'&&cs.every(c=>c.disabled===!hay.has(c.dataset.gkazc))&&cs.every(c=>{const r=c.getBoundingClientRect();return r.width>=44&&r.height>=44;})&&p.getBoundingClientRect().right<=innerWidth&&nc>=5);
       tecla(cs[0],'ArrowRight');const a1=document.activeElement;tecla(a1,'ArrowDown');const a2=document.activeElement;
       ok('reducido A–Z: las flechas recorren la rejilla y saltan las letras vacías',a1===cs.find((c,i)=>i>0&&!c.disabled)&&!a2.disabled&&cs.indexOf(a2)>=cs.indexOf(a1)+nc);
       tecla(a2,'Escape');await wait(100);
       ok('reducido A–Z: Escape cierra y el foco vuelve al botón',p.hidden&&b.getAttribute('aria-expanded')==='false'&&document.activeElement===b);
       const l=hay.has('M')?'M':[...hay].find(x=>x&&x!=='#');b.click();await wait(150);p.querySelector('[data-gkazc="'+l+'"]').click();await wait(250);
       ok('reducido A–Z: elegir «'+l+'» filtra igual que la cinta, cierra y lo dice el botón',GK.letra===l&&CM_RES.length>0&&CM_RES.every(x=>gkIni(LIBROS_CM.reglas,x)===l)&&cuenta().endsWith('letra '+l)
         &&p.hidden&&document.activeElement===b&&q('[data-gkazl]').textContent===l&&sel()&&sel().dataset.gkletra===l);
       b.click();await wait(150);
       ok('reducido A–Z: al reabrir, el foco en la letra elegida y marcada',document.activeElement===p.querySelector('[data-gkazc="'+l+'"]')&&document.activeElement.getAttribute('aria-pressed')==='true');
       document.body.click();await wait(100);
       ok('reducido A–Z: un clic fuera lo cierra',p.hidden&&b.getAttribute('aria-expanded')==='false');
       p.querySelector('[data-gkazc=""]').click();await wait(200);}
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
      // libro de conjuros (C2) en reducido: lo mismo, con sus nodos
      await go('#compendio/conjuros');
      ok('reducido C2: conjuros con cintas en fila, sin página derecha y sin desborde',LC().hasAttribute('data-gkfila')&&!vis(cq('.gk-der'))&&vis(cq('#gk-indice-conjuros'))&&document.documentElement.scrollWidth<=innerWidth+1);
      cf()[0].click();await wait(900);
      ok('reducido C2: al abrir un conjuro el índice se pliega y queda «Volver al índice»',!vis(cq('#gk-indice-conjuros'))&&vis(cq('[data-gkvolver]'))&&vis(cq('#gk-ent-conjuros'))&&!!cq('#gk-ent-conjuros .sb h3')&&!vis(cq('[data-gkcintas]')));
      ok('reducido C2: sin desborde con la entrada abierta',document.documentElement.scrollWidth<=innerWidth+1);
      {const r=barra();ok('reducido C2: acciones en una fila, solo el icono y 44 px',r.fila&&r.alto&&r.solo);}
      {const d=datos();ok('reducido C2: la fuente del conjuro en una sola línea',d.una&&d.title);}
      ok('reducido C2: al bajar, la barra de acciones queda arriba (bajo la barra de la app)',await barraFija());
      cq('[data-gkvolver]').click();await wait(700);
      ok('reducido C2: «Volver al índice» vuelve al libro de conjuros',location.hash==='#compendio/conjuros'&&vis(cq('#gk-indice-conjuros')));
      // Bestiario (C3) en reducido: «A–Z» con rejilla de 44 px en lugar de cintas; índice plegado al abrir; acciones solo icono
      await ir('#compendio/criaturas',()=>curView()==='criaturas'&&bf().length>0);
      {const b=bq('[data-gkaz]'),p=bq('#gk-az-criaturas');
       ok('reducido C3: sin fila de cintas; «A–Z» en la fila de búsqueda; sin página derecha ni desborde',!vis(bq('[data-gkcintas]'))&&vis(b)&&Math.abs(b.getBoundingClientRect().top-bq('#vc-q').getBoundingClientRect().top)<=2&&!vis(bq('.gk-der'))&&document.documentElement.scrollWidth<=innerWidth+1);
       b.click();await hasta(()=>!p.hidden);
       const cs=[...p.children],hay=new Set(bc().map(c=>c.dataset.gkletra));
       ok('reducido C3: «A–Z» abre la rejilla: 44 px, solo letras con criaturas, dentro de la ventana',cs.length===28&&cs.every(c=>c.disabled===!hay.has(c.dataset.gkazc))&&cs.every(c=>{const r=c.getBoundingClientRect();return r.width>=44&&r.height>=44;})&&p.getBoundingClientRect().right<=innerWidth);
       const l=[...hay].find(x=>x&&x!=='#');p.querySelector('[data-gkazc="'+l+'"]').click();await hasta(()=>p.hidden&&GK.letra===l);
       ok('reducido C3: elegir una letra filtra el Bestiario',VC_RES.length>0&&VC_RES.every(m=>gkIni(LIBROS_CM.criaturas,m)===l)&&bq('[data-gkazl]').textContent===l);
       b.click();await hasta(()=>!p.hidden);p.querySelector('[data-gkazc=""]').click();await hasta(()=>p.hidden&&VC_RES.length===allBest().length);}
      bf()[0].click();await hasta(()=>!!bq('#gk-ent-criaturas .sb h3')&&!vis(bq('#gk-indice-criaturas')));
      ok('reducido C3: al abrir una criatura el índice se pliega y queda «Volver al índice», sin desborde',!vis(bq('#gk-indice-criaturas'))&&vis(bq('[data-gkvolver]'))&&vis(bq('#gk-ent-criaturas'))&&document.documentElement.scrollWidth<=innerWidth+1);
      {const r=barra(),a=bq('.gk-acciones');ok('reducido C3: acciones en una fila, solo el icono, 44 px y sin desborde',r.fila&&r.alto&&r.solo&&a.scrollWidth<=a.clientWidth+1);}
      bq('[data-gkvolver]').click();
      ok('reducido C3: «Volver al índice» vuelve al Bestiario',await hasta(()=>location.hash==='#compendio/criaturas'&&vis(bq('#gk-indice-criaturas'))));
      throw 'fin';
    }
    if(/bestiario/.test(location.search)){
      // ---- Bestiario (C3, máster, 1440×900): la carcasa alrededor de #view-criaturas
      await ir('#criaturas',()=>vis(LB())&&bf().length>0);
      ok('C3: el alias #criaturas abre el Bestiario en su vista',curView()==='criaturas'&&LB().dataset.gklibro==='criaturas'&&bq('.gk-titulo').textContent==='Criaturas'&&bq('[data-gklomo]').textContent==='Bestiario'&&!!bq('.gk-emblema svg'));
      ok('C3: cabecera en una línea: «Compendio ›» y «Criaturas»; «Cambiar de libro» con su nombre; sin «A–Z» en escritorio',cab1()&&bq('.gk-cab .gk-rotulo').textContent==='Compendio ›'&&bq('.gk-titulo').title==='Criaturas'&&bq('[data-gklibros]').title==='Cambiar de libro'&&!vis(bq('[data-gkaz]')));
      ok('C3: sin título ni barra de apartados encima (siguen en el DOM)',!vis(bq('.cmtabs'))&&bq('[data-cmnav]').querySelectorAll('a[href^="#compendio/"]').length===CTABS.length&&bq('.vhead').getBoundingClientRect().height<=1);
      const bfi=bq('[data-gkfiltros]'),pfi=bq('#gk-filtros-criaturas'),fila1=s=>bq(s).getBoundingClientRect().top;
      ok('C3: una fila con la búsqueda, «Filtros» y «+ Nueva criatura» (solo «+», con su nombre); el panel plegado',pfi.hidden&&bfi.getAttribute('aria-expanded')==='false'&&!vis(document.getElementById('vc-cr'))
        &&Math.abs(fila1('#vc-q')-fila1('[data-gkfiltros]'))<=2&&Math.abs(fila1('#vc-q')-fila1('[data-act="newtpl"]'))<=2&&bq('[data-act="newtpl"]').title==='+ Nueva criatura'&&document.getElementById('vc-q').placeholder===LIBROS_CM.criaturas.busca);
      ok('C3: cuenta «N de M criaturas» y todas las filas (sin tope, como antes), con cabeceras de letra',bq('[data-gkcuenta]').textContent===VC_RES.length+' de '+allBest().length+' criaturas'&&VC_RES.length===allBest().length&&bf().length===VC_RES.length&&bqa('#vc-list tr.gk-grupo').length>=2);
      ok('C3: la lista ocupa al menos el 60 % de la página izquierda',ratio()>=.6);
      ok('C3: sin entrada, la portadilla del Bestiario y sin paginador',!!bq('#gk-ent-criaturas .gk-portadilla')&&bq('.gk-portit').textContent==='Bestiario'&&bq('[data-gkpie]').hidden);
      const ini=[...new Set(allBest().map(m=>gkIni(LIBROS_CM.criaturas,m)))];
      ok('C3: una cinta «Todo» más una por inicial real, pestañas del índice',bc().length===ini.length+1&&bsel()===bc()[0]&&bc().every(c=>c.getAttribute('role')==='tab'&&c.getAttribute('aria-controls')==='gk-indice-criaturas')&&bc().filter(c=>c.tabIndex===0).length===1);
      {const r=bf()[0],ch=[...r.querySelectorAll('td[data-gkver]')];
       ok('C3: cada fila con sus chips de tipo y VD (con la sigla delante)',ch.length===2&&ch.every(vis)&&ch[1].dataset.l==='VD'&&/VD/.test(getComputedStyle(ch[1],'::before').content));}
      // filtros de siempre, en el panel
      bfi.click();await hasta(()=>!pfi.hidden);
      ok('C3: los filtros de siempre, en el panel abierto, con nombre y de 44 px',bfi.getAttribute('aria-expanded')==='true'&&['vc-src','vc-cr','vc-ty','vc-sort'].every(id=>{const e=document.getElementById(id);return vis(e)&&!!e.getAttribute('aria-label')&&e.getBoundingClientRect().height>=44;}));
      tecla(document.activeElement,'Escape');await hasta(()=>pfi.hidden);
      ok('C3: Escape cierra el panel y el foco vuelve a «Filtros»',pfi.hidden&&document.activeElement===bfi);
      const cr=document.getElementById('vc-cr'),ty=document.getElementById('vc-ty'),src=document.getElementById('vc-src'),so=document.getElementById('vc-sort'),dis=e=>e.dispatchEvent(new Event('input',{bubbles:true}));
      cr.value='2-4';dis(cr);await hasta(()=>VC_RES.length<allBest().length);
      ok('C3: filtro de VD',VC_RES.length>0&&VC_RES.every(m=>crNum(m.cr)>=2&&crNum(m.cr)<5)&&bq('[data-gkcuenta]').textContent.startsWith(VC_RES.length+' de '));
      const kt=VC_RES[0].ty;ty.value=kt;dis(ty);await hasta(()=>VC_RES.every(m=>m.ty===kt));
      ok('C3: y de tipo; «Filtros · 2» y un chip por filtro',VC_RES.length>0&&VC_RES.every(m=>m.ty===kt&&crNum(m.cr)>=2)&&bq('[data-gkfn]').textContent===' · 2'&&bqa('[data-gkchips] .gk-chip').length===2);
      bq('[data-gkquita="vc-cr"]').click();await hasta(()=>cr.value==='');
      ok('C3: la × del chip quita solo ese filtro',cr.value===''&&ty.value===kt&&VC_RES.every(m=>m.ty===kt)&&bq('[data-gkfn]').textContent===' · 1');
      src.value='mod';dis(src);await hasta(()=>bq('[data-gkfn]').textContent===' · 2');
      ok('C3: origen «Módulos»',VC_RES.length>0&&VC_RES.every(m=>!!m._mk&&m.ty===kt));
      bq('[data-gklimpia]').click();await hasta(()=>VC_RES.length===allBest().length);
      ok('C3: «Limpiar filtros» lo deja como al principio',ty.value===''&&src.value===''&&cr.value===''&&bq('[data-gkfn]').textContent===''&&bq('[data-gkchips]').hidden);
      so.value='cr';dis(so);await hasta(()=>VC_RES.every((m,i)=>!i||crNum(VC_RES[i-1].cr)<=crNum(m.cr)));
      ok('C3: ordenar por VD reordena, agrupa por VD y no cuenta como filtro',bqa('#vc-list tr.gk-grupo').every(t=>/^VD /.test(t.textContent))&&bq('[data-gkfn]').textContent==='');
      so.value='ac';dis(so);await hasta(()=>VC_RES.every((m,i)=>!i||(VC_RES[i-1].ac??-1)>=(m.ac??-1)));
      ok('C3: ordenar por CA: sin cabeceras y con el chip de CA',!bqa('#vc-list tr.gk-grupo').length&&vis(bf()[0].querySelector('td[data-l="CA"][data-gkver]')));
      document.querySelector('#vc-list [data-csort="hp"]').click();await hasta(()=>so.value==='hp');
      ok('C3: las cabeceras de columna (data-csort) siguen ordenando',so.value==='hp'&&VC_RES.every((m,i)=>!i||(VC_RES[i-1].hp??-1)>=(m.hp??-1)));
      so.value='name';dis(so);await hasta(()=>bqa('#vc-list tr.gk-grupo').length>=2);
      const c=bc()[2],l=c.dataset.gkletra;c.click();await hasta(()=>bsel()===c);
      ok('C3: una cinta filtra por su letra',VC_RES.length>0&&VC_RES.every(m=>gkIni(LIBROS_CM.criaturas,m)===l)&&bq('#gk-indice-criaturas').getAttribute('aria-labelledby')===c.id&&bq('[data-gkcuenta]').textContent.endsWith('letra '+l));
      c.focus();tecla(c,'Home');await hasta(()=>bsel()===bc()[0]);
      ok('C3: Inicio vuelve a «Todo»',VC_RES.length===allBest().length);
      // búsqueda con respiro (nombre, inglés o tipo)
      const qi=document.getElementById('vc-q'),antes=bf().length;qi.value='goblin';dis(qi);
      ok('C3: al teclear no se filtra en el acto',bf().length===antes);
      ok('C3: a los 150 ms sí, también en inglés',await hasta(()=>bf().length>=1&&bf().length<antes)&&VC_RES.every(m=>/goblin/i.test([m.n,m.en,m.ty,tr(TYPE,m.ty)].join(' '))));
      // abrir una entrada: la ficha real, con sus tiradas y «Añadir al combate»
      const f=bf()[0],nom=VC_RES[0].n;f.click();await hasta(()=>location.hash===fichaHref('criaturas',nom)&&!!bq('#gk-ent-criaturas .sb h3'));
      ok('C3: la fila abre la entrada en el libro y con su ruta',curView()==='criaturas'&&bq('#gk-ent-criaturas .sb h3').textContent===nom&&f.getAttribute('aria-current')==='true'&&/^entrada \\d+ de \\d+$/.test(bq('[data-gkpager]').textContent));
      ok('C3: la entrada es la ficha real (crActions + sbHTML)',!!bq('#gk-ent-criaturas .gk-acciones .bactions[data-k]')&&!!bq('#gk-ent-criaturas .sb[data-who] .abil')&&!!bq('#gk-ent-criaturas [data-roll="chk"]')&&!!bq('#gk-ent-criaturas .advsel'));
      {const r=barra(),ad=bq('.gk-acciones [data-act="badd"]');
       ok('C3: acciones en una fila con icono y texto, 44 px y el nombre de siempre; bando y cantidad con title',r.fila&&r.alto&&r.texto&&ad.textContent==='Añadir al combate'&&ad.getAttribute('aria-label')==='Añadir al combate'
         &&bq('.gk-acciones .bv-fac').title==='Bando'&&bq('.gk-acciones .bv-qty').title==='Cantidad'&&bq('.gk-acciones').scrollWidth<=bq('.gk-acciones').clientWidth+1);}
      {const t=bq('#gk-ent-criaturas .sbtira'),ln=k=>t.querySelector('.ln[data-l="'+k+'"]'),top=e=>Math.round(e.getBoundingClientRect().top),fu=ln('Fuente'),sp=fu&&fu.querySelector('span');
       ok('C3: tira de datos: CA, PG, iniciativa y fuente en la misma fila; la fuente en una línea con el nombre completo en title; como mucho 2 filas',!!fu&&vis(fu)&&['CA','PG','Iniciativa'].every(k=>Math.abs(top(ln(k))-top(fu))<=2)
         &&sp.getBoundingClientRect().height<=parseFloat(getComputedStyle(sp).lineHeight)*1.3&&!!fu.title&&new Set([...t.children].map(top)).size<=2);}
      ok('C3: la barra de acciones sigue a la vista al desplazar la entrada',await barraFija());
      {const n0=state.log.length;bq('#gk-ent-criaturas .abil [data-roll="chk"]').click();
       ok('C3: las tiradas de la ficha funcionan',await hasta(()=>state.log.length>n0));}
      {const bar=bq('.gk-acciones .bactions'),n0=state.creatures.length;bar.querySelector('.bv-qty').value='2';bar.querySelector('[data-act="badd"]').click();
       ok('C3: «Añadir al combate» añade las criaturas con su plantilla',await hasta(()=>state.creatures.length===n0+2)&&state.creatures.slice(-2).every(x=>x.tpl===bar.dataset.k));}
      // clonar y editar: se guarda como propia y se abre en el libro, con «Editar» y «Borrar»; borrar la quita y vuelve al índice
      bq('.gk-acciones [data-act="bclone"]').click();await hasta(()=>!document.getElementById('editmodal').hidden);
      ok('C3: «Clonar y editar» abre el editor',!document.getElementById('editmodal').hidden);
      document.getElementById('ed-n').value='Zzprueba bestiario';document.getElementById('editform').requestSubmit();
      // (la búsqueda «goblin» sigue puesta: la copia está en el bestiario aunque no salga en esa lista)
      ok('C3: la copia guardada se abre en el libro y queda en el bestiario como propia',await hasta(()=>location.hash===fichaHref('criaturas','Zzprueba bestiario')&&(bq('#gk-ent-criaturas .sb h3')||{}).textContent==='Zzprueba bestiario')&&allBest().some(m=>m.n==='Zzprueba bestiario'&&m.id)&&document.getElementById('editmodal').hidden);
      {const r=barra();ok('C3: la propia lleva «Editar» y «Borrar» con icono en la barra',r.fila&&!!bq('.gk-acciones [data-act="bedit"] svg.ic')&&!!bq('.gk-acciones [data-act="bdel"][data-confirm] svg.ic'));}
      bq('.gk-acciones [data-act="bdel"]').click();await hasta(()=>!document.getElementById('cpop').hidden);
      document.querySelector('#cpop [data-cp="yes"]').click();
      ok('C3: «Borrar» (con confirmación) la quita y vuelve al índice',await hasta(()=>location.hash==='#compendio/criaturas')&&!allBest().some(m=>m.n==='Zzprueba bestiario')&&!MY.some(m=>m.n==='Zzprueba bestiario'));
      qi.value='';dis(qi);await hasta(()=>VC_RES.length===allBest().length);
      // ‹ ›, Atrás y cm-last
      await ir(fichaHref('criaturas',VC_RES[3].n),()=>!!bq('#gk-ent-criaturas .sb h3'));
      const h1=location.hash;bq('[data-gkmv="1"]').click();await hasta(()=>location.hash!==h1);
      ok('C3: › pasa a la siguiente criatura',location.hash===fichaHref('criaturas',VC_RES[4].n));
      history.back();
      ok('C3: Atrás vuelve a la anterior',await hasta(()=>location.hash===h1&&(bq('#gk-ent-criaturas .sb h3')||{}).textContent===VC_RES[3].n)&&Store.get('cm-last')==='criaturas');
      // modo seguro: sin CA, PG ni estadísticas en el índice y en la entrada
      Store.set('modo-seguro','1');safeApply();await ir('#inicio');await ir(h1,()=>!!bq('#gk-ent-criaturas .sb'));
      ok('C3: modo seguro: la ficha sin estadísticas y el índice sin CA ni PG',await hasta(()=>!!bq('#gk-ent-criaturas .sbsafe'))&&!bq('#gk-ent-criaturas .abil')&&!bq('#vc-list [data-csort="ac"]')&&!bq('#vc-list td[data-l="PG"]'));
      Store.set('modo-seguro','0');safeApply();
      // «Cambiar de libro»: el Bestiario marcado; a Conjuros y de vuelta
      await ir('#compendio/criaturas',()=>!!bq('#gk-ent-criaturas .gk-portadilla'));
      const bl=bq('[data-gklibros]'),ml=bq('#gk-libros-criaturas');bl.click();await hasta(()=>!ml.hidden);
      ok('C3: «Cambiar de libro» abre su lista con Criaturas marcado',document.activeElement===ml.querySelector('a[aria-current="page"][href="#compendio/criaturas"]'));
      ml.querySelector('a[href="#compendio/conjuros"]').click();await hasta(()=>curView()==='conjuros'&&vis(LC()));
      await ir('#compendio/criaturas',()=>vis(LB()));
      ok('C3: de vuelta al Bestiario, con la cinta en «Todo» y la lista entera',curView()==='criaturas'&&bsel()===bc()[0]&&VC_RES.length===allBest().length&&ml.hidden);
      // jugador: no entra (como siempre)
      Store.campaigns.setRol(Store.campaigns.active(),'jugador');navRev();
      await ir('#inicio');location.hash='#compendio/criaturas';await hasta(()=>location.hash==='#compendio/conjuros');
      ok('C3: el jugador no entra en el Bestiario',location.hash==='#compendio/conjuros');
      Store.campaigns.setRol(Store.campaigns.active(),'master');navRev();
      // sin la zona: la lista y los filtros de siempre y la ficha suelta
      const est=document.documentElement.dataset.estilo;document.documentElement.dataset.estilo=est.split(' ').filter(z=>z!=='grimorio-compendio').join(' ');
      await ir('#inicio');await ir('#compendio/criaturas',()=>curView()==='criaturas'&&bf().length>0);
      ok('C3: sin el estilo, la carcasa se pliega y vuelven el título, la barra y la lista de siempre',getComputedStyle(LB()).display==='contents'&&!vis(bq('.gk-der'))&&!vis(bq('[data-gkcintas]'))&&vis(bq('.cmtabs'))&&vis(document.getElementById('vc-q'))&&!bqa('#vc-list tr.gk-grupo').length&&!vis(bq('[data-gkfiltros]')));
      bf()[0].click();
      ok('C3: sin el estilo, la entrada va a la ficha suelta con sus acciones',await hasta(()=>curView()==='ficha'&&!!document.querySelector('#fc-body .sb h3'))&&!!document.querySelector('#fc-body .bactions [data-act="badd"]'));
      document.documentElement.dataset.estilo=est;
      throw 'fin';
    }
    if(/conjuros/.test(location.search)){
      // ---- Libro de conjuros (C2, máster, 1440×900): la carcasa alrededor de #view-conjuros
      await go('#conjuros');
      ok('C2: el alias #conjuros abre el libro de conjuros en su vista',location.hash==='#conjuros'&&curView()==='conjuros'&&vis(LC())&&LC().dataset.gklibro==='conjuros'&&cq('.gk-titulo').textContent==='Conjuros'&&cq('[data-gklomo]').textContent==='Libro de conjuros'&&!!cq('.gk-emblema svg'));
      ok('C2: cabecera en una sola línea: «Compendio ›» y el apartado; «Cambiar de libro» con icono y su nombre',cab1()&&vis(cq('.gk-cab .gk-rotulo'))&&cq('.gk-cab .gk-rotulo').textContent==='Compendio ›'&&cq('.gk-titulo').title==='Conjuros'
        &&cq('[data-gklibros]').title==='Cambiar de libro'&&Math.abs(cq('.gk-titulo').getBoundingClientRect().top-cq('[data-gklibros]').getBoundingClientRect().top)<=30&&!vis(cq('[data-gkaz]')));
      ok('C2: sin título ni barra de apartados encima (siguen en el DOM)',!vis(cq('.cmtabs'))&&cq('[data-cmnav]').querySelectorAll('a[href^="#compendio/"]').length===CTABS.length&&cq('.vhead').getBoundingClientRect().height<=1);
      // índice compacto: una fila (búsqueda, «Filtros», «+ Nuevo»), filtros plegados, cuenta en una línea pequeña y la lista con sitio
      const bfi=cq('[data-gkfiltros]'),pfi=cq('#gk-filtros-conjuros');
      ok('C2: una fila con la búsqueda, «Filtros» y «+ Nuevo»; el panel plegado por defecto',pfi.hidden&&bfi.getAttribute('aria-expanded')==='false'&&!vis(document.getElementById('vs-lv'))
        &&(t=>t.every(v=>Math.abs(v-t[0])<=2))(['#vs-q','[data-gkfiltros]','[data-act="itnew"][data-ty="conjuros"]'].map(s=>cq(s).getBoundingClientRect().top)));
      ok('C2: la cuenta en una línea pequeña y «Gestionar módulos» dentro del panel',cq('.gk-estado').getBoundingClientRect().height<=24&&!!pfi.querySelector('.modline a[href="#modulos"]')&&!!pfi.querySelector('#bk-count')&&!vis(cq('.modline')));
      // 8 filas enteras con 900 px de alto útil (CDP); la ventana sin interfaz de las pruebas deja unos 810, y con eso caben 7
      ok('C2: la lista ocupa al menos el 60 % de la página izquierda y se ven 8 filas (7 si la ventana es más baja)',ratio()>=.6&&enVista()>=(innerHeight>=880?8:7));
      bfi.click();await wait(150);
      ok('C2: los filtros de siempre, en el panel abierto, con nombre y de 44 px',!pfi.hidden&&bfi.getAttribute('aria-expanded')==='true'&&['vs-q','vs-lv','vs-cls','vs-sch','vs-fu','vs-sort'].every(id=>{const e=document.getElementById(id);return vis(e)&&!!e.getAttribute('aria-label')&&e.getBoundingClientRect().height>=44;})
        &&['vs-conc','vs-rit'].every(id=>{const l=document.getElementById(id).closest('label');return vis(l)&&l.getBoundingClientRect().height>=44;})&&vis(cq('[data-act="itnew"][data-ty="conjuros"]'))&&document.getElementById('vs-q').placeholder===LIBROS_CM.conjuros.busca);
      tecla(document.activeElement,'Escape');await wait(100);
      ok('C2: Escape cierra el panel y el foco vuelve a «Filtros»',pfi.hidden&&bfi.getAttribute('aria-expanded')==='false'&&document.activeElement===bfi);
      const ini=[...new Set(SPELL_LIST.map(s=>gkIni(LIBROS_CM.conjuros,s)))];
      ok('C2: una cinta «Todo» más una por inicial real, pestañas del índice',cc().length===ini.length+1&&csel()===cc()[0]&&cc().every(c=>c.getAttribute('role')==='tab'&&c.getAttribute('aria-controls')==='gk-indice-conjuros')&&cc().filter(c=>c.tabIndex===0).length===1);
      ok('C2: cuenta «N de M conjuros»',cq('[data-gkcuenta]').textContent===VS_RES.length+' de '+SPELL_LIST.length+' conjuros');
      ok('C2: índice con el tope de 400 filas y cabeceras de letra',cf().length===Math.min(400,VS_RES.length)&&cqa('#vs-list tr.gk-grupo').length>=2&&(VS_RES.length<=400||/Mostrando 400 de/.test(cq('#vs-list').textContent)));
      ok('C2: sin entrada, la portadilla y sin paginador',!!cq('#gk-ent-conjuros .gk-portadilla')&&cq('[data-gkpie]').hidden);
      quietas();
      ok('C2: cintas en vertical si caben, sin montarse',LC().hasAttribute('data-gkfila')===(cc().length*26>cq('.gk-pliego').getBoundingClientRect().height-24)&&sinMontar(cc));
      {const i=VS_RES.findIndex(s=>s.conc),r=cf()[i];
       ok('C2: cada fila con chips de nivel y escuela y la marca C con su nombre',!!r&&r.querySelectorAll('td[data-gkver]').length===2&&vis(r.querySelector('td[data-gkver]'))&&r.querySelector('.gk-crm .sr-only').textContent==='Concentración');}
      // filtros: los mismos controles y criterios de siempre
      const lv=document.getElementById('vs-lv'),co=document.getElementById('vs-conc'),dis=e=>e.dispatchEvent(new Event('input',{bubbles:true}));
      lv.value='3';dis(lv);await wait(200);
      ok('C2: filtro de nivel',VS_RES.length>0&&VS_RES.every(s=>s.lv===3)&&cq('[data-gkcuenta]').textContent.startsWith(VS_RES.length+' de '));
      co.checked=true;dis(co);await wait(200);
      ok('C2: y de concentración',VS_RES.length>0&&VS_RES.every(s=>s.lv===3&&s.conc));
      ok('C2: «Filtros · 2» y un chip por filtro activo',cq('[data-gkfn]').textContent===' · 2'&&bfi.getAttribute('aria-label')==='Filtros: 2 activos'&&!cq('[data-gkchips]').hidden&&cqa('[data-gkchips] .gk-chip').length===2);
      cq('[data-gkquita="vs-conc"]').click();await wait(200);
      ok('C2: la × del chip quita solo ese filtro',!co.checked&&lv.value==='3'&&VS_RES.every(s=>s.lv===3)&&VS_RES.some(s=>!s.conc)&&cq('[data-gkfn]').textContent===' · 1');
      cq('[data-gklimpia]').click();await wait(200);
      ok('C2: «Limpiar filtros» lo deja como al principio',lv.value===''&&!co.checked&&VS_RES.length===SPELL_LIST.length&&cq('[data-gkfn]').textContent===''&&cq('[data-gkchips]').hidden);
      {const sc=document.getElementById('vs-sch'),ks=[...sc.options].find(o=>o.value)?.value,ri=document.getElementById('vs-rit'),fu=document.getElementById('vs-fu'),kf=[...fu.options].find(o=>o.value)?.value;
       sc.value=ks;dis(sc);await wait(150);const a=!!ks&&VS_RES.length>0&&VS_RES.every(s=>s.sch===ks);
       ri.checked=true;dis(ri);await wait(150);const b=VS_RES.every(s=>s.rit&&s.sch===ks);
       sc.value='';dis(sc);fu.value=kf;dis(fu);await wait(150);const c=!!kf&&VS_RES.length>0&&VS_RES.every(s=>s.rit&&'b:'+(s.book||'Libro')===kf)&&cq('[data-gkfn]').textContent===' · 2';
       cq('[data-gklimpia]').click();await wait(150);
       ok('C2: escuela, ritual y fuente filtran como siempre; «Limpiar» lo quita todo',a&&b&&c&&sc.value===''&&!ri.checked&&fu.value===''&&VS_RES.length===SPELL_LIST.length);}
      {const so=document.getElementById('vs-sort');so.value='lv';dis(so);await wait(150);
       const o=VS_RES.every((s,i)=>!i||VS_RES[i-1].lv<=s.lv)&&cq('[data-gkfn]').textContent==='';so.value='name';dis(so);await wait(150);
       ok('C2: el orden reordena la lista y no cuenta como filtro',o);}
      const c=cc()[2],l=c.dataset.gkletra;c.click();await wait(200);
      ok('C2: una cinta filtra por su letra',csel()===c&&VS_RES.length>0&&VS_RES.every(s=>gkIni(LIBROS_CM.conjuros,s)===l)&&cq('#gk-indice-conjuros').getAttribute('aria-labelledby')===c.id&&cq('[data-gkcuenta]').textContent.endsWith('letra '+l));
      c.focus();tecla(c,'Home');await wait(200);
      ok('C2: Inicio vuelve a «Todo»',csel()===cc()[0]&&VS_RES.length===SPELL_LIST.length);
      // búsqueda con respiro, también por el nombre en inglés
      const qi=document.getElementById('vs-q'),antes=cf().length;qi.value='fireball';dis(qi);
      ok('C2: al teclear no se filtra en el acto',cf().length===antes);
      await wait(400);
      ok('C2: a los 150 ms sí, también en inglés',cf().length>=1&&cf().length<antes&&VS_RES.every(s=>/fireball/i.test(s.n+' '+s.en)));
      // abrir una entrada: la ficha real en la página derecha
      const f=cf()[0],nom=VS_RES[0].n;f.click();await wait(1000);
      ok('C2: la fila abre la entrada en el libro y con su ruta',location.hash===fichaHref('conjuros',nom)&&curView()==='conjuros'&&cq('#gk-ent-conjuros .sb h3').textContent===nom&&f.getAttribute('aria-current')==='true');
      ok('C2: la entrada es la ficha real (barras, tira de datos y descripción)',!!cq('#gk-ent-conjuros .sb[data-who]')&&!!cq('#gk-ent-conjuros [data-act="itclone"][data-ty="conjuros"]')&&!!cq('#gk-ent-conjuros .spmeta')&&!!cq('#gk-ent-conjuros .spdesc')&&!vis(cq('.cmtabs')));
      {const r=barra(),cl=cq('.gk-acciones [data-act="itclone"][data-ty="conjuros"]');
       ok('C2: acciones en una sola fila arriba de la página, con icono y texto, 44 px y el nombre de siempre',r.fila&&r.alto&&r.texto&&!!cl&&cl.textContent==='Clonar y editar'&&cl.getAttribute('aria-label')==='Clonar y editar');}
      {const d=datos();ok('C2: tira de datos en 2 filas como mucho; la fuente en una línea, en la fila de los componentes y con el nombre completo en title',d.filas<=2&&d.una&&d.misma&&d.title);}
      ok('C2: la barra de acciones sigue a la vista al desplazar la entrada',await barraFija());
      qi.value='';dis(qi);await wait(400);
      const h1=location.hash;scrollTo(0,200);await wait(100);const y=scrollY;
      cq('[data-gkmv="1"]').click();await wait(1000);
      ok('C2: › pasa a la siguiente entrada sin mover la página',location.hash!==h1&&location.hash.startsWith('#compendio/conjuros/')&&/^entrada \\d+ de \\d+$/.test(cq('[data-gkpager]').textContent)&&Math.abs(scrollY-y)<=1);
      history.back();await wait(1000);
      ok('C2: Atrás vuelve a la entrada anterior',location.hash===h1&&cq('#gk-ent-conjuros .sb h3').textContent===nom);
      ok('C2: cm-last recuerda el libro',Store.get('cm-last')==='conjuros');
      // «Cambiar de libro»: su desplegable, ida y vuelta a otro libro
      const bl=cq('[data-gklibros]'),ml=cq('#gk-libros-conjuros');bl.click();await wait(200);
      ok('C2: «Cambiar de libro» abre su lista con Conjuros marcado',!ml.hidden&&bl.getAttribute('aria-expanded')==='true'&&document.activeElement===ml.querySelector('a[aria-current="page"][href="#compendio/conjuros"]'));
      tecla(document.activeElement,'Escape');await wait(100);
      ok('C2: Escape lo cierra y el foco vuelve al botón',ml.hidden&&document.activeElement===bl);
      cc()[3].click();await wait(200);bl.click();await wait(100);ml.querySelector('a[href="#compendio/reglas"]').click();await wait(900);
      ok('C2: a Reglas: su libro, con la cinta en «Todo»',curView()==='compendio'&&L().dataset.gklibro==='reglas'&&ml.hidden&&sel()===cintas()[0]&&CM_RES.length===CM_ALL.length);
      await go('#compendio/conjuros');
      ok('C2: y de vuelta a Conjuros, también en «Todo» y con la lista entera',curView()==='conjuros'&&csel()===cc()[0]&&VS_RES.length===SPELL_LIST.length);
      // jugador: entra en Conjuros (también si intenta Criaturas) y filtra por clase como siempre
      Store.campaigns.setRol(Store.campaigns.active(),'jugador');navRev();
      await go('#compendio/criaturas');
      ok('C2: el jugador va al libro de conjuros',location.hash==='#compendio/conjuros'&&vis(LC()));
      {const cl=document.getElementById('vs-cls'),k=[...cl.options].find(o=>o.value)?.value;cl.value=k;dis(cl);await wait(200);
       ok('C2: el jugador filtra por clase',!!k&&VS_RES.length>0&&VS_RES.every(s=>s.cls.includes(k)));cl.value='';dis(cl);}
      Store.campaigns.setRol(Store.campaigns.active(),'master');navRev();
      // sin la zona: la lista de siempre y la ficha suelta
      const est=document.documentElement.dataset.estilo;document.documentElement.dataset.estilo=est.split(' ').filter(z=>z!=='grimorio-compendio').join(' ');
      await go('#inicio');await go('#compendio/conjuros');   // (ya estaba en #compendio/conjuros: sin pasar por otra ruta no se repinta)
      ok('C2: sin el estilo, la carcasa se pliega y vuelven el título y la barra',getComputedStyle(LC()).display==='contents'&&!vis(cq('.gk-der'))&&!vis(cq('[data-gkcintas]'))&&cf().length>0&&vis(cq('.cmtabs'))&&!cqa('#vs-list tr.gk-grupo').length);
      cf()[0].click();await wait(900);
      ok('C2: sin el estilo, la entrada va a la ficha suelta',curView()==='ficha'&&!!document.querySelector('#fc-body .sb h3'));
      document.documentElement.dataset.estilo=est;
      throw 'fin';
    }
    if(/ventana/.test(location.search)){
      await go('#compendio/reglas');gkCintasEncaja();quietas();
      const n=cintas().length,h=q('.gk-pliego').getBoundingClientRect().height;
      ok('ventana baja: cintas en vertical solo si caben',L().hasAttribute('data-gkfila')===(n*26>h-24));
      ok('ventana baja: las cintas no se montan',sinMontar());
      ok('ventana baja: orientación accesible acorde',q('[data-gkcintas]').getAttribute('aria-orientation')===(L().hasAttribute('data-gkfila')?'horizontal':'vertical'));
      ok('ventana baja: sin desborde lateral',document.documentElement.scrollWidth<=innerWidth+1);
      ok('ventana baja: cabecera en una línea y la lista ocupa al menos el 60 % de la página izquierda',cab1()&&ratio()>=.6);
      await go(fichaHref('conjuros',SPELL_LIST[0].n));
      {const d=datos();ok('ventana baja: tira de datos del conjuro en 2 filas como mucho, con la fuente en una línea en la fila de los componentes',d.filas<=2&&d.una&&d.misma);}
      {const r=barra();ok('ventana baja: acciones en una fila y, con la página derecha estrecha, solo el icono (con aria-label y title)',r.fila&&r.alto&&r.solo);}
      ok('ventana baja: la barra de acciones sigue a la vista al desplazar',await barraFija());
      // Bestiario (C3) en ventana baja: tira de la criatura y barra de acciones (con bando y cantidad) en una fila, solo icono
      await ir(fichaHref('criaturas',allBest()[0].n),()=>curView()==='criaturas'&&!!B().querySelector('#gk-ent-criaturas .sbtira'));
      {const t=bq('#gk-ent-criaturas .sbtira'),ln=k=>t.querySelector('.ln[data-l="'+k+'"]'),top=e=>Math.round(e.getBoundingClientRect().top),fu=ln('Fuente');
       ok('ventana baja C3: CA, PG, iniciativa y fuente de la criatura en la misma fila',!!fu&&vis(fu)&&['CA','PG','Iniciativa'].every(k=>Math.abs(top(ln(k))-top(fu))<=2));}
      {const r=barra(),a=bq('.gk-acciones');ok('ventana baja C3: acciones en una fila, solo el icono, 44 px y sin desborde',r.fila&&r.alto&&r.solo&&a.scrollWidth<=a.clientWidth+1);}
      ok('ventana baja C3: la barra de acciones sigue a la vista al desplazar',await barraFija());
      throw 'fin';
    }
    // ---- Reglas (máster, 1440×900)
    await go('#compendio/reglas');
    ok('Reglas es un libro visible con su nombre, su lomo y su emblema',vis(L())&&L().dataset.gklibro==='reglas'&&q('.gk-titulo').textContent==='Reglas'&&q('[data-gklomo]').textContent==='Libro de reglas'&&!!q('.gk-emblema svg'));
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
    ok('Objetos es el libro del Arsenal (en el lomo); la cabecera dice «Objetos» en una línea',L().dataset.gklibro==='objetos'&&q('.gk-titulo').textContent==='Objetos'&&q('[data-gklomo]').textContent===LIBROS_CM.objetos.titulo&&cab1()&&sel()===cintas()[0]);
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
    {const r=barra(),g=q('#gk-ent .gk-acciones [data-act="itclone"]');ok('objeto: «Dar a…» y «Clonar y editar» en una fila, con icono y texto y 44 px',r.fila&&r.alto&&r.texto&&!!g&&!!q('#gk-ent .gk-acciones a[href="#jugadores"]'));}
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
pasada('Libro del compendio: Reglas, cintas, búsqueda, entrada, Atrás, otros libros, «Cambiar de libro», peso y valor, jugador y sin estilo',1440,'',42);
pasada('Libro del compendio: ventana baja (1024×768), cintas que no se montan, barra de acciones solo icono (también en el Bestiario)',1024,'?ventana',11);
pasada('Libro del compendio: versión reducida (sin fila de cintas: «A–Z» con rejilla; índice plegado al abrir una entrada, «Cambiar de libro», también en Conjuros y en el Bestiario)',500,'?reducido',29);
pasada('Libro de conjuros (C2): carcasa, cabecera de una línea, índice compacto, cintas, filtros, búsqueda, entrada, tira de datos, barra de acciones, Atrás, «Cambiar de libro», jugador y sin estilo',1440,'?conjuros',41);
pasada('Bestiario (C3): carcasa, cabecera de una línea, índice compacto, filtros y orden, búsqueda, entrada, tira de datos, tiradas, «Añadir al combate», clonar y borrar, Atrás, modo seguro, jugador y sin estilo',1440,'?bestiario',42);
