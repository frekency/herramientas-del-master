// Grimorio de la ficha (fase 2 del plan de integración, encargo A): papel antiguo, letra de libro y a mano y colores del Grimorio sobre
// la hoja del personaje, con el interruptor «grimorio-ficha» de Preferencias. Es solo presentación: apagado no cambia ni el HTML ni el CSS
// efectivo; encendido, cada pestaña tiene los mismos controles (data-act, data-pj*), el cuero, las chinchetas y las pestañas de papel
// rasgado siguen igual y el texto de la hoja pasa de 4,5:1 sobre el papel (tema oscuro único). La impresión no se toca (@media screen).
// Encargo B: botones, campos, listas, conjuros y gemas (los mismos pips de siempre, con el color de su nivel y ≥ 3:1 sobre el papel);
// gastar un hueco sigue funcionando y el gastado sigue desactivado con su aviso de descanso.
// Encargo C: lo del personaje que queda fuera de la hoja (diálogos #pjmodal y #pjvmodal, creador y lista de personajes), en su propio
// @media screen con el mismo ámbito y las mismas prohibiciones; apagado, mismo HTML y mismos estilos; encendido, mismos controles,
// contraste ≥ 4,5:1 y los diálogos abren y cierran igual.
// Encargo D: efectos opcionales (borrón de tinta en un 20 natural de la hoja y lacre al terminar un descanso largo), con su casilla en
// Preferencias (PREFS.efectos, fuera de ESTILO_ZONAS). Es el único bloque del Grimorio de la ficha con colocación y animación, solo sin
// «menos movimiento»; sin efectos (Grimorio apagado, casilla apagada o menos movimiento) el aviso queda igual que hoy, y con ellos, igual
// en cuanto el efecto se va (≤ 700 ms, sin nodos sueltos).
// Encargo E: la hoja como libro (decisión del Sr. Soto: «Libro completo»). En pantalla ancha, dos páginas con lomo dentro de la cubierta
// de cuero, cintas de colores en lugar de las pestañas de papel rasgado, anillo de PG y escudo de CA; en el móvil, una página con las
// cintas en fila. Apagado, el HTML y el CSS efectivo siguen siendo los de siempre; encendido, el libro solo añade el anillo, el escudo y la
// cuenta de huecos (sin controles): mismos data-act, data-pj*, ids y pestañas, y nada de scroll horizontal.
// Encargo F1: el libro fiel al prototipo. Alto fijo (el de la ventana) con scroll propio en cada página, paginador «página N de M» en la
// derecha y atajo al descanso largo al pie de la izquierda (el mismo data-act="pjlong" con su confirmación); identidad centrada con rótulo
// y lema; crece con la ventana desde 1200 px (zoom de 1 a 1,3); estilo propio de cada clase (data-clase: acento, filete, metal, lema,
// marca de agua y familia de filigranas). Lo que se relaja respecto de E: la página izquierda ocupa todas las filas menos la del pie
// (grid-row:1/-2) y el HTML encendido puede llevar además el pie (.grdesc, .grpag) y los atributos data-clase y data-grnom de la hoja.
// Encargo F2: efectos de página del prototipo, con la misma casilla de efectos que D (html[data-grefectos] solo con «grimorio-ficha» y la
// casilla) y nunca con «menos movimiento»: pase de página con View Transitions al cambiar de cinta o paginar (giro sobre el lomo; en el
// móvil, deslizamiento), esquina doblada (decorativa), número de PG que se escribe a tinta, anillo que va del valor de antes al nuevo,
// entrada de los diálogos del personaje y tono de las filas de habilidades. Dos bloques propios (lo quieto y el movimiento). Lo que se
// relaja respecto de D, solo en el de movimiento: hasta 800 ms (el giro del prototipo) y filter:brightness en los pasos del giro y de la
// tinta (la cara de la hoja que se oscurece; sin desenfoque). Con los efectos apagados, el HTML y el CSS efectivo son los de sin efectos.
// Encargo G: con el Grimorio, el descanso corto (dados de golpe), las decisiones tras un descanso o al subir de nivel y la subida de nivel son
// una página propia del libro (región #grv en la página derecha, con el mismo HTML del diálogo y los mismos manejadores), no un <dialog>.
// Apagado, el diálogo y el panel de siempre, idénticos. Bloque CSS propio (con colocación: la cabecera de la página y, hasta 860 px, la hoja
// entera). Lo que se relaja: el HTML encendido puede llevar la cuenta a mano también en las filas de recursos (tres «(gr?'<small
// class="grcuenta">'»), y con los anillos a la vez el libro esconde el anillo pequeño de las filas y enseña la cuenta (antes al revés), por
// los retoques de la página izquierda que pidió el Sr. Soto con este encargo (sin «← Personajes», Inspiración arriba a la derecha, estado de
// daño en un chip bajo el anillo, anillo y escudo más pequeños, sin círculo en las cuentas). Con el encargo H la cuenta ya no se ve: la lee
// el lector de pantalla y las gemas son pequeñas y van a la derecha (otro retoque del Sr. Soto). Por lo mismo, con 900 px de alto o menos el
// libro no pinta el rótulo ni el lema de la clase, y el envoltorio del anillo y el escudo (.grvit) es display:contents (se cuenta su anillo).
// Encargo H: páginas interiores en cada pestaña, como el prototipo grimorio-vivo. Con el Grimorio hay una cinta nueva, Hoja (la de entrada:
// características y combate, salvaciones y habilidades, competencias), y cada pestaña es una lista de páginas (section.grsp con su subtítulo
// h3.grst y su cuerpo div.grcu, role=region); en el libro se ve una y el paginador del pie las pasa (aria-disabled en los extremos, aviso
// aria-live, ← → Inicio Fin); pulsar una cinta lleva siempre a la página 1 y repintar conserva la página; el reparto mueve los mismos nodos (no copia controles) para que cada página quepa sin scroll. Bloque CSS propio
// (con colocación y tamaños, como el del libro). Lo que se relaja: encendido, el HTML de la hoja ya no es el de apagado más el libro (los
// bloques se reparten en páginas, los <details> plegables [data-pjdet] pasan a ser páginas con título, la franja de CA… pasa a la página 1 de
// la Hoja y aparece la cinta Hoja); los controles se comparan en toda la hoja (el mismo multiconjunto de data-act/data-pj*, salvo la cinta
// Hoja y los data-pjdet de los plegables), no pestaña por pestaña, porque cambian de pestaña (habilidades y salvaciones, de Combate a Hoja);
// el paginador del libro ya no desplaza la página (F1) sino que cambia de página, con aria-disabled en vez de disabled (los extremos siguen
// enfocables y anunciados como no disponibles); hay ocho cintas para el máster; entre los textos cuyo contraste se mide, el subtítulo de
// página (.grst) sustituye al resumen de los plegables. Apagado sigue todo igual (HTML y CSS efectivo idénticos), y la impresión directa de
// la página pinta antes la hoja de siempre (beforeprint) para que lo impreso sea lo de siempre.
// Retoques del Sr. Soto con el encargo H: sin el atajo grande del descanso largo al pie de la página izquierda (repetía el «Largo» de la
// fila Descanso; la izquierda llega hasta abajo, más sitio para los recursos), más aire dentro de las páginas (también las de G) y pulsar
// una cinta lleva siempre a la página 1 de su pestaña (repintar por otra cosa conserva la página).
// La parte de navegador necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, se salta.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,PAGE,ACCESO_JS} from './lib.mjs';
import {testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const AMBITO='html[data-estilo~="grimorio-ficha"]';
const CSS=[...PAGE.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
// texto de un bloque { … } que empieza en la primera llave a partir de i (el CSS de la página no tiene llaves dentro de cadenas)
function bloque(txt,i){const a=txt.indexOf('{',i);let n=0;for(let j=a;j<txt.length;j++){if(txt[j]==='{')n++;else if(txt[j]==='}'&&--n===0)return txt.slice(a+1,j);}return '';}
const reglas=txt=>[...txt.matchAll(/([^{}]*)\{([^{}]*)\}/g)].map(m=>({sel:m[1].trim(),cuerpo:m[2]}));
const selectores=sel=>sel.split(',').map(x=>x.trim()).filter(Boolean);
const INI=CSS.indexOf('@media screen{\n'+AMBITO+' .pjsheet .pjhoja{');
const GF=INI>=0?bloque(CSS,INI):'';
// encargo C: los diálogos del personaje, el creador y la lista van en otro bloque, con sus propias raíces (fuera de .pjsheet)
const INI_C=CSS.indexOf('@media screen{\n'+AMBITO+' #pjmodal .mbox,');
const GC=INI_C>=0?bloque(CSS,INI_C):'';
const finDe=i=>CSS.indexOf('{',i)+1+bloque(CSS,i).length+1;   // tras la llave que cierra el @media
// encargo E: la hoja como libro. Es el único bloque del Grimorio de la ficha con colocación y tamaños (rejilla de dos páginas, lomo, cintas,
// anillo y escudo) y tiene aparte su movimiento (la cinta que sobresale), solo sin «menos movimiento»
const INI_E=CSS.indexOf('@media screen{\n'+AMBITO+' #pj-body>.pjsheet{--grl-cuero:');
const GE=INI_E>=0?bloque(CSS,INI_E):'';
const INI_EM=CSS.indexOf('@media screen and (prefers-reduced-motion:no-preference){\n'+AMBITO+' #pj-body>.pjsheet .pjtab{');
const GEM=INI_EM>=0?bloque(CSS,INI_EM):'';
// encargo F2: efectos de página. Lo quieto (esquina doblada y tono de las filas) y el movimiento, cada uno en su bloque
const EFX=AMBITO+'[data-grefectos]';
const INI_F2=CSS.indexOf('@media screen{\n'+EFX+' #pj-body>.pjsheet .pjhr:hover{');
const GF2=INI_F2>=0?bloque(CSS,INI_F2):'';
const INI_F2M=CSS.indexOf('@media screen and (prefers-reduced-motion:no-preference){\n'+EFX+' #pj-body>.pjsheet .pjhr{');
const GF2M=INI_F2M>=0?bloque(CSS,INI_F2M):'';
// encargo G: descansos y subida de nivel como página del libro (y los retoques de la página izquierda). Bloque propio, con colocación y tamaños
const INI_G=CSS.indexOf('@media screen{\n'+AMBITO+' #pj-body>.pjsheet[data-grvista] .pjlay::before,');
const GG=INI_G>=0?bloque(CSS,INI_G):'';
// encargo H: páginas interiores (la cinta Hoja, las páginas .grsp y, en el libro, una a la vista). Bloque propio, con colocación y tamaños
const INI_H=CSS.indexOf('@media screen{\n'+AMBITO+' .pjrol[data-tab="hoja"] .pjpan[data-p="hoja"]{');
const GH=INI_H>=0?bloque(CSS,INI_H):'';
// el CSS sin los bloques dados (pares inicio–fin)
const sinBloques=(...ini)=>{const r=ini.filter(i=>i>=0).map(i=>[i,finDe(i)]).sort((a,b)=>a[0]-b[0]);let o='',p=0;for(const [a,b] of r){o+=CSS.slice(p,a);p=b;}return o+CSS.slice(p);};
const PROHIBIDAS=/(^|;|\s)(font-size|position|top|display|padding|margin|min-height|min-width|width|height|clip-path|transition|animation|order|grid[a-z-]*|flex[a-z-]*)\s*:/;
// raíces permitidas en el bloque C: el diálogo de la ficha entero, el marco (no la hoja) de la vista previa, el creador y la lista
const RAIZ_C=new RegExp('^'+AMBITO.replace(/[[\]~"]/g,'\\$&')+' (#pjmodal( |$)|#pjvmodal$|#pjvmodal \\.mbox$|#pjvmodal \\.(mhead|mfoot)( |$)|#pj-body>\\.(pjw|pjsec)( |>|$))');

test('el CSS del Grimorio de la ficha va en un solo @media screen, con ámbito, sin !important y sin tocar tamaños ni el cuero',()=>{
  assert.ok(INI>=0&&GF,'falta el bloque «@media screen{…}» del Grimorio de la ficha');
  const R=reglas(GF);
  assert.ok(R.length>=8,'faltan reglas en el bloque ('+R.length+')');
  for(const {sel,cuerpo} of R){
    for(const s of selectores(sel)){
      assert.ok(s.startsWith(AMBITO+' .pjsheet '),'selector fuera de ámbito: '+s);
      assert.ok(!/::?(before|after)\b/.test(s),'las chinchetas y la costura no se tocan: '+s);
      assert.ok(!/\.pjrol$|\.pjtabs$|\.pjres$/.test(s),'el cuero, las pestañas rasgadas y la columna fija no se tocan: '+s);
    }
    assert.ok(!/!important/.test(cuerpo),'sin !important: '+sel);
    assert.ok(!/:(is|where|not)\(/.test(sel),'sin :is/:where/:not (el test de ámbito no entiende las comas de dentro): '+sel);
    // solo presentación: ni tamaños ni colocación, así los @media móviles, la columna fija y los 44 px siguen mandando
    assert.ok(!PROHIBIDAS.test(cuerpo),'propiedad de tamaño, colocación o movimiento en '+sel);
  }
  assert.ok(!/--vela|\.vela\b/.test(GF),'sin efecto de vela');
  // ninguna regla del Grimorio de la ficha fuera de sus bloques (el de la hoja, A y B; el de diálogos, creador y lista, C; y los del
  // libro, E, con su movimiento; los dos de los efectos de página, F2; el de la página del libro, G; y el de las páginas interiores, H)
  const fin=finDe(INI);
  assert.equal(CSS[fin-1],'}');
  assert.ok(INI_C>fin,'el bloque del encargo C va después del de la hoja');
  const finC=finDe(INI_C);assert.equal(CSS[finC-1],'}');
  assert.ok(INI_H>=0,'falta el bloque del encargo H');
  // la ficha a pantalla completa (html.ficha-max, su propio @media screen) solo ajusta las medidas del libro (--grl-*) como variante de la ficha
  const INI_MAX=CSS.indexOf('@media screen{\nhtml.ficha-max,html.ficha-max body{');
  if(INI_MAX>=0)for(const {sel,cuerpo} of reglas(bloque(CSS,INI_MAX)))if(sel.includes('[data-estilo~="grimorio-ficha"]')){
    for(const s of selectores(sel))assert.ok(s.startsWith('html.ficha-max'+AMBITO.slice(4)+' '),'pantalla completa: regla de la ficha fuera de su variante: '+s);
    assert.ok(/^\s*(--grl-[\w-]+\s*:[^;]*;?\s*)+$/.test(cuerpo),'pantalla completa: solo medidas del libro (--grl-*): '+sel);
  }
  const resto=sinBloques(INI,INI_C,INI_E,INI_EM,INI_F2,INI_F2M,INI_G,INI_H,INI_MAX);
  // fuera de sus bloques, la zona solo puede aparecer como exclusión «:not(html[data-estilo~="grimorio-ficha"] …)» (el estilo base deja
  // fuera a la ficha con el Grimorio, que conserva lo suyo): se quita cada exclusión entera, con sus paréntesis, y lo que queda no la nombra
  assert.ok(!CSS.includes(':not(:not('),'sin dobles negaciones (convertirían la exclusión en inclusión)');
  const sinExclusion=sel=>{const P=':not('+AMBITO;let o='',i=0;for(let k;(k=sel.indexOf(P,i))>=0;){o+=sel.slice(i,k);let d=0,j=k;for(;j<sel.length;j++){if(sel[j]==='(')d++;else if(sel[j]===')'&&--d===0)break;}i=j+1;}return o+sel.slice(i);};
  for(const {sel} of reglas(resto)){const s=sinExclusion(sel);assert.ok(!(s.includes('[data-estilo~="grimorio-ficha"]')&&/\.pj|#pj/.test(s)),'regla de la ficha fuera de sus bloques: '+sel);}
  // en todo el CSS, las reglas de las zonas del Grimorio con --gr-* no usan :is/:where/:not con comas dentro (las del estilo base, que
  // también toman madera y cuero de --gr-*, y las de los libros de campaña y del compendio, que leen sus fuentes, se comprueban con
  // estilo-interruptor, que sí respeta los paréntesis)
  const libro=sel=>/^html\[data-estilo~="grimorio-(campana|compendio)"\]/.test(sel)&&!sel.includes('[data-estilo~="grimorio-ficha"]');
  for(const {sel,cuerpo} of reglas(CSS))if(/--gr-[a-z]/.test(cuerpo)&&sinExclusion(sel).includes('[data-estilo~="grimorio-')&&!libro(sel))assert.ok(!/:(is|where|not)\([^)]*,/.test(sel),'selector con comas dentro de un paréntesis: '+sel);
});

test('diálogos, creador y lista (encargo C): su propio @media screen, con ámbito y raíces fuera de la hoja, solo aspecto',()=>{
  assert.ok(INI_C>=0&&GC,'falta el bloque «@media screen{…}» del encargo C');
  const R=reglas(GC);
  assert.ok(R.length>=30,'faltan reglas en el bloque C ('+R.length+')');
  for(const {sel,cuerpo} of R){
    for(const s of selectores(sel)){
      assert.match(s,RAIZ_C,'selector fuera de las raíces del encargo C: '+s);
      // la hoja de la vista previa la pinta el bloque de la hoja; aquí nada de .pjsheet/.pjhoja ni pseudoelementos que dibujan
      assert.ok(!/\.pjsheet|\.pjhoja|\.pjrol|\.pjtabs/.test(s),'el bloque C no toca la hoja: '+s);
      assert.ok(!/::?(before|after|backdrop)\b/.test(s),'sin ::before, ::after ni ::backdrop (el fondo de detrás es el propio diálogo): '+s);
      assert.ok(!/\.anillo|\.con-anillo/.test(s),'los anillos van con su interruptor: '+s);
    }
    assert.ok(!/!important/.test(cuerpo),'sin !important: '+sel);
    assert.ok(!/:(is|where|not)\(/.test(sel),'sin :is/:where/:not: '+sel);
    assert.ok(!PROHIBIDAS.test(cuerpo),'propiedad de tamaño, colocación o movimiento en '+sel);
  }
  assert.ok(!/--vela|\.vela\b|blur\(/.test(GC),'sin vela ni desenfoque');
  // cada contenedor mapea las variables de «limpio» a las del Grimorio (viven en :root, así que basta redefinirlas en el contenedor)
  const vars=R[0];
  for(const c of ['#pjmodal .mbox','#pjvmodal .mbox','#pj-body>.pjw','#pj-body>.pjsec'])assert.ok(selectores(vars.sel).includes(AMBITO+' '+c),'no mapea las variables en '+c);
  for(const v of ['--bg:var(--gr-papel)','--surface:var(--gr-superficie)','--fg:var(--gr-tinta)','--muted:var(--gr-tinta-suave)','--line:var(--gr-linea)','--accent:var(--gr-acento)','--accent-fg:var(--gr-acento-on)','--ok:var(--gr-ok)','--warn:var(--gr-aviso)','--crit:var(--gr-peligro)'])
    assert.ok(vars.cuerpo.includes(v),'el bloque C no mapea '+v);
  const cuerpoDe=s=>R.filter(r=>selectores(r.sel).includes(AMBITO+' '+s)).map(r=>r.cuerpo).join(';');
  // papel con textura en los diálogos y el creador; botones y foco como en la hoja; en la vista previa, solo los botones de cabecera y pie
  for(const c of ['#pjmodal .mbox','#pjvmodal .mbox','#pj-body>.pjw'])assert.match(cuerpoDe(c),/background-image:[^;]*var\(--gr-grano\)/,c+' sin papel');
  for(const c of ['#pjmodal .mbox','#pjvmodal .mhead','#pjvmodal .mfoot','#pj-body>.pjw','#pj-body>.pjsec']){
    assert.match(cuerpoDe(c+' .btn'),/background-image:linear-gradient\(var\(--gr-btn-a\),var\(--gr-btn-b\)\)/,c+' .btn sin el botón del Grimorio');
    assert.match(cuerpoDe(c+' .btn:focus-visible'),/outline:2px solid var\(--gr-acento\)/,c+' .btn sin foco visible');}
  assert.ok(!R.some(r=>selectores(r.sel).some(s=>/#pjvmodal \.mbox \S/.test(s))),'dentro de la vista previa solo se toca el marco');
  // títulos en serif del libro o a mano; el paso actual del creador es una cinta (fondo de tela) sin movimiento; detrás, sombra sin desenfoque
  assert.match(cuerpoDe('#pjmodal .mhead h2'),/font-family:var\(--gr-(mano|serif)\)/);
  assert.match(cuerpoDe('#pj-body>.pjw .pjw-pasos button.on'),/background-image:repeating-linear-gradient/);
  assert.match(cuerpoDe('#pjmodal'),/background-color:rgb\(/);
  assert.match(cuerpoDe('#pj-body>.pjsec .pjcard'),/background-image:[^;]*var\(--gr-grano\)/,'las tarjetas de la lista van en papel');
});

test('la impresión no lleva nada del Grimorio',()=>{
  const prints=[];for(let i=CSS.indexOf('@media print');i>=0;i=CSS.indexOf('@media print',i+1))prints.push(bloque(CSS,i));
  assert.ok(prints.length>=1,'no se encuentra el CSS de impresión');
  for(const p of prints)assert.ok(!/data-estilo|--gr-/.test(p),'el CSS de impresión no puede depender del estilo');
});

test('los tokens nuevos de la hoja están en el bloque único (tema oscuro), sin variantes por tema',()=>{
  const NUEVOS=['--gr-acento-on','--gr-aviso','--gr-peligro','--gr-borron','--gr-btn-a','--gr-btn-b','--gr-btn-bd',
    '--gr-canto-1','--gr-canto-2','--gr-canto-3','--gr-canto-4','--gr-mancha','--gr-grano','--gr-manchas',
    ...[1,2,3,4,5,6,7,8,9].map(n=>'--gr-gema-'+n),'--gr-gema-pacto','--gr-gema-recurso','--gr-cebra','--gr-oscuro'];
  const claro=CSS.match(/html\[data-estilo~="grimorio-ficha"\],html\[data-estilo~="grimorio-compendio"\],html\[data-estilo~="grimorio-campana"\]\{([^{}]*)\}/);
  assert.ok(claro,'falta el bloque de tokens');
  assert.ok(!/data-theme|prefers-color-scheme/.test(CSS),'quedan variantes por tema');
  assert.match(claro[1],/--gr-papel:#17181c/,'el papel de los tokens no es el oscuro');
  for(const t of NUEVOS)assert.ok(new RegExp('(^|[;\\s])'+t+':').test(claro[1]),t+' falta en el bloque de tokens');
  // la textura es un SVG en línea (feTurbulence), sin imágenes externas
  for(const b of [claro[1]])assert.match(b,/--gr-grano:url\("data:image\/svg\+xml,[^"]*feTurbulence/);
  // la hoja mapea sus variables a los tokens del Grimorio
  for(const v of ['--bg:var(--gr-papel)','--fg:var(--gr-tinta)','--muted:var(--gr-tinta-suave)','--line:var(--gr-linea)','--accent:var(--gr-acento)','--ok:var(--gr-ok)','--warn:var(--gr-aviso)','--crit:var(--gr-peligro)'])
    assert.ok(GF.includes(v),'la hoja no mapea '+v);
  // las gemas (y la del pacto y la de los recursos) se ven ≥ 3:1 sobre el papel
  const hex=s=>{const m=/#([0-9a-f]{6})\b/i.exec(s);return m&&[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16));};
  const val=(b,t)=>{const m=new RegExp('(?:^|[;\\s])'+t+':([^;]*)').exec(b);return m&&hex(m[1]);};
  const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]);};
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  for(const [n,b] of [['oscuro',claro[1]]]){
    const papel=val(b,'--gr-papel'),viejo=val(b,'--gr-papel-viejo');
    for(const t of [...[1,2,3,4,5,6,7,8,9].map(x=>'--gr-gema-'+x),'--gr-gema-pacto','--gr-gema-recurso']){const g=val(b,t);
      assert.ok(g&&ratio(g,papel)>=3&&ratio(g,viejo)>=3,t+' no llega a 3:1 sobre el papel en '+n+' ('+(g&&ratio(g,papel).toFixed(2))+')');}}
});

test('controles y paneles del Grimorio (encargo B): solo aspecto, gemas por nivel con el --fg del propio pip, sin tocar los pseudoelementos',()=>{
  const R=reglas(GF),cuerpoDe=s=>R.filter(r=>selectores(r.sel).includes(AMBITO+' .pjsheet '+s)).map(r=>r.cuerpo).join(';');
  // las gemas cambian el --fg del botón (lo que pintan el rombo de escritorio y el ::after del móvil): mismo tamaño y mismo marcado
  for(let n=1;n<=9;n++)assert.match(cuerpoDe('.pip[data-lv="'+n+'"]'),new RegExp('--fg:var\\(--gr-gema-'+n+'\\)'),'falta la gema del nivel '+n);
  assert.match(cuerpoDe('.pip[data-act="pjpact"]'),/--fg:var\(--gr-gema-pacto\)/);
  assert.match(cuerpoDe('.pip[data-act="pjrec"]'),/--fg:var\(--gr-gema-recurso\)/);
  // la gema gastada que solo vuelve al descansar sigue desactivada, pero se ve (≥ 3:1): opacidad alta
  const op=/opacity:([\d.]+)/.exec(cuerpoDe('.pip:disabled'));assert.ok(op&&+op[1]>=.8,'la gema desactivada tiene que verse');
  // botones, campos, foco y rombos
  assert.match(cuerpoDe('.btn'),/background-image:linear-gradient\(var\(--gr-btn-a\),var\(--gr-btn-b\)\)/);
  assert.match(cuerpoDe('.btn:focus-visible'),/outline:2px solid var\(--gr-acento\)/);
  for(const s of ['.btn.ghost','.pjdesc .btn','.btn[data-armed]'])assert.match(cuerpoDe(s),/background-image:none/,s+' no puede llevar el degradado');
  assert.match(cuerpoDe('.pjhoja input'),/--fg:var\(--gr-escrito\)/);
  assert.match(cuerpoDe('.pjdots i'),/opacity:\.[6-9]/);
  // la faceta de luz solo en escritorio con ratón (en el móvil el rombo es un ::after y el botón mide 44 px)
  const f=GF.indexOf('.pip[data-on="1"]');assert.ok(f>0,'falta la faceta de la gema');
  assert.match(GF.slice(GF.lastIndexOf('@media',f),f),/^@media \(min-width:861px\) and \(pointer:fine\),\(min-width:861px\) and \(pointer:none\)\{/);
  // el marcado de los pips no cambia: sigue siendo el de siempre (gastar pulsando; el gastado bloqueado avisa del descanso)
  assert.match(PAGE,/const pjPips=\(max,usados,act,extra,bloq,et\)=>/);
  assert.match(PAGE,/bloq&&!libre\?' disabled title="'\+esc\(T\('Se recupera al hacer el descanso'\)\)/);
});

// encargo E6: las zonas están siempre activas; Preferencias ya no tiene el bloque «Estilos en preparación» ni su aviso
test('Preferencias ya no explica ni enciende el Grimorio de la ficha: siempre activo, sin aviso ni casilla de zona',()=>{
  const pref=PAGE.match(/<dialog class="modal" id="prefmodal"[\s\S]*?<\/dialog>/)[0];
  assert.ok(!/id="pf-estilo-nada"|id="pf-estilo"|data-pfestilo|Estilos en preparación/.test(pref),'quedan restos del aviso o de las casillas de zona');
  assert.ok(!/Grimorio en la hoja del personaje/.test(pref));
});

// encargo E: la hoja como libro. Bloque propio (el único del Grimorio de la ficha con rejilla, colocación, tamaños y pseudoelementos con
// contenido), colgado de #pj-body>.pjsheet para no tocar la vista previa de los prefabricados (la misma hoja dentro de un diálogo). Lo
// que se relaja respecto de A/B/C: aquí sí se admiten position, display, grid, tamaños, márgenes, clip-path, translate y ::before/::after
// (lomo, filetes, filigranas, escuadras, título de la página, pespunte de las cintas). Lo que se sigue exigiendo: ámbito en cada selector,
// solo en pantalla, sin !important, sin :is/:where/:not, sin vela ni animaciones; el movimiento, aparte y solo sin «menos movimiento».
test('libro (encargo E): bloque propio con ámbito, rejilla de dos páginas, cintas por pestaña y movimiento aparte',()=>{
  assert.ok(INI_E>=0&&GE,'falta el bloque «@media screen{…}» del libro');
  assert.ok(INI_E>finDe(INI_C),'el bloque del libro va después del de diálogos, creador y lista');
  const R=reglas(GE);
  assert.ok(R.length>=60,'faltan reglas en el bloque del libro ('+R.length+')');
  const LIBRO=AMBITO+' #pj-body>.pjsheet',AMBOS='html[data-estilo~="anillos"]'+AMBITO.slice(4)+' #pj-body>.pjsheet ';
  for(const {sel,cuerpo} of R){
    for(const s of selectores(sel)){
      // con los anillos encendidos a la vez, el libro esconde el anillo pequeño de PG y la cuenta de huecos: no se duplican
      // (y, desde la v1.134, el envoltorio .anillo-grupo de las gemas sigue alineado a la derecha como sin anillos)
      if(s.startsWith(AMBOS)){
        if(/\.anillo-grupo(>\.pips)?$/.test(s))assert.match(cuerpo.trim(),/^(justify-self:end;)?margin-left:auto;justify-content:flex-end$/,'con los dos interruptores el grupo de gemas solo se alinea: '+s);
        else assert.equal(cuerpo.trim(),'display:none','con los dos interruptores solo se esconde: '+s);
        continue;
      }
      assert.ok(s.startsWith(LIBRO),'selector fuera de ámbito: '+s);
    }
    assert.ok(!/!important/.test(cuerpo),'sin !important: '+sel);
    assert.ok(!/:(is|where|not)\(/.test(sel),'sin :is/:where/:not: '+sel);
    assert.ok(!/(^|;|\s)(transition|animation)[a-z-]*\s*:/.test(cuerpo),'el movimiento va en su propio bloque: '+sel);
  }
  assert.ok(!/--vela|\.vela\b|infinite|blur\(/.test(GE),'sin vela, bucles ni desenfoque');
  // anchos: libro desde 861 px (la hoja pasa a una columna en 860), cintas en vertical desde 1200 y en fila por debajo
  for(const m of ['@media (min-width:861px){','@media (min-width:1200px){','@media (min-width:861px) and (max-width:1199px){','@media (max-width:860px){'])
    assert.ok(GE.includes(m),'falta '+m);
  const cuerpoDe=s=>R.filter(r=>selectores(r.sel).includes(LIBRO+s)).map(r=>r.cuerpo).join(';');
  assert.match(cuerpoDe(' .pjhoja'),/grid-template-columns:var\(--grl-izq\) var\(--grl-lomo\) minmax\(0,1fr\)/,'dos páginas con lomo');
  assert.match(cuerpoDe(' .pjlay'),/display:contents/);
  // encargo F1: la izquierda ocupa todas las filas menos la del pie; encargo H (retoque del Sr. Soto): sin el atajo del descanso largo al
  // pie, llega hasta abajo (grid-row:1/-1) y deja más sitio a los recursos
  assert.match(cuerpoDe(' .pjres'),/grid-column:1;grid-row:1\/-1/,'la página izquierda es la columna fija de siempre');
  assert.match(cuerpoDe(' .pjhoja::before'),/var\(--grl-cuero\)/,'el lomo deja ver el cuero');
  assert.match(cuerpoDe(' .pjhoja::after'),/mask-image:[^;]*var\(--grl-orn-nw\)/,'filigranas en las esquinas');
  assert.match(cuerpoDe('::after'),/var\(--gr-metal\)/,'escuadras de metal en la cubierta');
  // una cinta por pestaña, cada una de un color del Grimorio y todas distintas; texto blanco ≥ 4,5:1 sobre cada tela
  const TABS=['combate','rasgos','conjuros','inventario','monturas','notas','dm'],colores=TABS.map(k=>(/--grl-cinta:var\((--gr-cinta-[a-z]+)\)/.exec(cuerpoDe(' .pjtab[data-t="'+k+'"]'))||[])[1]);
  assert.ok(colores.every(Boolean)&&new Set(colores).size===7,'cada pestaña con su cinta: '+colores);
  const claro=CSS.match(/html\[data-estilo~="grimorio-ficha"\],html\[data-estilo~="grimorio-compendio"\],html\[data-estilo~="grimorio-campana"\]\{([^{}]*)\}/)[1];
  const hex=t=>{const m=new RegExp('(?:^|[;\\s])'+t+':#([0-9a-f]{6})').exec(claro);return m&&[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16));};
  const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]);};
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  for(const c of colores){const t=hex(c),b=hex('--gr-cinta-on');assert.ok(t&&b&&ratio(t,b)>=4.5,c+' con texto blanco no llega a 4,5:1');}
  for(const t of ['--gr-metal','--gr-metal-os','--gr-metal-brillo','--gr-filete'])assert.ok(hex(t),'falta el token '+t);
  // cintas: ≥ 44 px de alto y texto ≥ 11 px; el título de cada página derecha es el nombre de su pestaña (decorativo, sin texto alternativo)
  for(const m of GE.matchAll(/min-height:(\d+)px/g))assert.ok(+m[1]>=44,'objetivo de menos de 44 px');
  for(const m of GE.matchAll(/font-size:(\d+)px/g))assert.ok(+m[1]>=11,'texto de menos de 11 px');
  for(const [k,n] of [['combate','Combate'],['rasgos','Rasgos'],['conjuros','Conjuros'],['inventario','Inventario'],['monturas','Monturas'],['notas','Notas'],['dm','Configuración DM']])
    assert.match(cuerpoDe('[data-tab="'+k+'"] .pjlay::before'),new RegExp('content:"'+n+'"/""'),'título de '+k);
  // fuera del libro (móvil, vista previa, impresión directa) el anillo, el escudo y la cuenta no se ven: regla global, sin ámbito
  assert.ok(sinBloques(INI,INI_C,INI_E,INI_EM).includes('.pjsheet .grvit,.pjsheet .grcuenta{display:none}'));
  // movimiento: solo sin «menos movimiento», solo la cinta, ≤ 200 ms
  assert.ok(INI_EM>INI_E&&GEM,'falta el bloque de movimiento del libro');
  const RM=reglas(GEM);assert.ok(RM.length>=1);
  for(const {sel,cuerpo} of RM){for(const s of selectores(sel))assert.ok(s.startsWith(LIBRO+' '),'selector fuera de ámbito: '+s);
    assert.ok(cuerpo.split(';').every(d=>!d.trim()||/^transition-(property|duration|timing-function):/.test(d.trim())),'solo transiciones: '+sel);
    for(const m of cuerpo.matchAll(/transition-duration:([\d.]+)(m?s)/g))assert.ok((m[2]==='ms'?+m[1]:+m[1]*1000)<=200,'transición de más de 200 ms');}
  // marcado: el anillo, el escudo y la cuenta solo con el interruptor, sin controles propios; al cambiarlo se repinta la hoja
  // (encargo H: mientras se imprime la página con el navegador, grImprime, la hoja de siempre)
  assert.match(PAGE,/function grFichaOn\(\)\{return !grImprime&&\(document\.documentElement\.dataset\.estilo\|\|''\)\.split\(' '\)\.includes\('grimorio-ficha'\);\}/);
  const gv=PAGE.match(/function grVitHTML\(f,mx,pct\)\{([\s\S]*?)\n\}\n/);assert.ok(gv,'falta grVitHTML');
  assert.doesNotMatch(gv[1],/data-act|data-pj|\bid="/,'el libro no añade controles');
  assert.match(PAGE,/<div class="pjvida">'\+\(gr\?grVitHTML\(f,mx,pct\):''\)\+'<span class="pjlbl">/);
  // encargo G (retoque): también en las filas de recursos, como texto a mano y sin anillo
  assert.equal((PAGE.match(/\(gr\?'<small class="grcuenta">'/g)||[]).length,3,'cuenta en los huecos de nivel, en los de pacto y en los recursos');
  // encargo E6: la zona está siempre activa; ya no hay casilla que repinte la hoja al cambiarla
  assert.ok(!/dataset\.pfestilo/.test(PAGE),'queda el manejador de la casilla de zona');
});

// encargo F1: el libro fiel al prototipo (alto fijo con páginas, pie con atajo y paginador, crecimiento con la ventana) y el estilo por clase.
// Va dentro del bloque del libro (mismas reglas: ámbito, sin !important ni :is/:where/:not, sin animaciones).
test('libro fiel al prototipo (encargo F1): páginas con scroll propio, pie, crecimiento con la ventana y estilo por clase',()=>{
  const R=reglas(GE),LIBRO=AMBITO+' #pj-body>.pjsheet',cuerpoDe=s=>R.filter(r=>selectores(r.sel).includes(LIBRO+s)).map(r=>r.cuerpo).join(';');
  // alto fijo: la hoja mide --grl-alto (corregido por el zoom) y recorta; cada página se desplaza por dentro con los bordes que se desvanecen
  assert.match(cuerpoDe(' .pjhoja'),/height:calc\(var\(--grl-alto\) \/ var\(--grl-k\)\);overflow:clip;zoom:var\(--grl-k\)/);
  assert.match(cuerpoDe(''),/--grl-alto:clamp\(/);
  assert.match(cuerpoDe(' .pjmain'),/grid-row:-3\/-2;[^;]*;min-height:0;overflow-x:hidden;overflow-y:auto/);
  for(const s of [' .pjmain',' .pjres'])assert.match(cuerpoDe(s),/mask-image:linear-gradient\(transparent,#000 \d+px,#000 calc\(100% - \d+px\),transparent\)/,s+' sin bordes que se desvanecen');
  // pie: el paginador a la derecha, en la última fila; fuera del libro no se ve (encargo H: el atajo del descanso largo ya no está)
  assert.match(cuerpoDe(' .pjhoja>.grpag'),/grid-column:3;grid-row:-2\/-1/);
  assert.match(cuerpoDe(' .grpag-b'),/min-height:44px/);
  assert.ok(!/\.grdesc/.test(CSS),'sin reglas del atajo del descanso largo');
  assert.ok(sinBloques(INI,INI_C,INI_E,INI_EM).includes('.pjsheet .grpag{display:none}'),'el pie no se ve fuera del libro');
  // a pantalla completa (html.ficha-max), desde 1200 px el libro crece con la ventana como antes: ancho hasta 1260 px con la reserva de las
  // cintas en una variable, centrado con ellas, y zoom de 1 a 1,15 (la pantalla completa vuelve a ponerlos: --grl-ancho, --grl-ml, --grl-k)
  const g=GE.slice(GE.indexOf('@media (min-width:1200px){'));
  assert.match(g,/--grl-cintas:\d+px;/);
  assert.match(g,/--grl-w:min\(1260px,calc\(var\(--grl-vp\) - 32px - var\(--grl-cintas\)\)\)/);
  assert.match(g,/--grl-l:max\(16px,calc\(\(var\(--grl-vp\) - var\(--grl-w\) - var\(--grl-cintas\)\) \/ 2\)\)/);
  assert.match(g,/--grl-k:clamp\(1,[^;]*,1\.15\)/);
  // desde 900 px (fuera de la pantalla completa), la cubierta común de los libros (libroMide): la hoja mide --libro-ancho × --libro-alto, se
  // coloca con --libro-ml / --libro-mt (a través de --grl-*), el papel es lo que deja el cuero y el contenido crece con --grl-k hasta 1,3
  const c=GE.slice(GE.indexOf('@media (min-width:900px){'));
  assert.match(c,/--grl-ancho:var\(--libro-ancho\);--grl-cub:var\(--libro-alto\);[^}]*--grl-alto:calc\(var\(--grl-cub\) - 48px - var\(--grl-fila\)\);--grl-k:clamp\(1,[^;]*,1\.3\);[^}]*width:var\(--grl-ancho\);max-width:none;height:var\(--grl-cub\);margin:var\(--grl-mt\) 0 var\(--grl-mb\) var\(--grl-ml\)/,'la hoja con la cubierta común');
  assert.match(CSS,/html\.ficha-max\[data-estilo~="grimorio-ficha"\] #pj-body>\.pjsheet\{--grl-alto:clamp\([^}]*--grl-cub:auto;[^}]*--grl-ancho:auto;/,'a pantalla completa no manda la cubierta común');
  // identidad: el lema (texto decorativo, sin texto alternativo); el rótulo «Hoja de personaje» ya no existe
  assert.ok(!/\.pjidtx::before/.test(CSS)&&!/content:"Hoja de personaje"/.test(CSS),'sin el rótulo «Hoja de personaje»');
  assert.match(cuerpoDe(' .pjidtx::after'),/content:var\(--grl-lema\)\/""/);
  for(const [k,n] of [['combate','Características y combate'],['conjuros','Espacios y libro de conjuros']])assert.match(cuerpoDe('[data-tab="'+k+'"] .pjlay::after'),new RegExp('content:"'+n+'"/""'));
  // estilo por clase: las 12 del manual, cada una con su acento (claro y oscuro según --gr-oscuro), filete, metal, lema y marca de agua
  const CL=['barbaro','bardo','brujo','clerigo','druida','explorador','guerrero','hechicero','mago','monje','paladin','picaro'];
  const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]);};
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  const rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)),lemas=new Set();
  for(const k of CL){const c=cuerpoDe('[data-clase="'+k+'"]');
    const m=/--gr-acento:color-mix\(in srgb,#([0-9a-f]{6}) calc\(100% - var\(--gr-oscuro\)\),#([0-9a-f]{6})\)/.exec(c);assert.ok(m,'acento de '+k);
    // el acento es texto (lema, títulos): ≥ 4,5:1 sobre el papel y la superficie en claro y en oscuro, y con su texto encima (acento-on)
    for(const p of ['fbf8ef','fffdf7','efe6cf'])assert.ok(ratio(rgb(m[1]),rgb(p))>=4.5,k+': acento claro sobre #'+p);
    for(const p of ['17181c','1e2025','34312b'])assert.ok(ratio(rgb(m[2]),rgb(p))>=4.5,k+': acento oscuro sobre #'+p);
    assert.ok(ratio(rgb(m[1]),[255,255,255])>=4.5&&ratio(rgb(m[2]),rgb('17181c'))>=4.5,k+': texto sobre el acento');
    assert.match(c,/--gr-filete:color-mix\(in srgb,#[0-9a-f]{6} calc\(100% - var\(--gr-oscuro\)\),#[0-9a-f]{6}\)/,'filete de '+k);
    assert.match(c,/--gr-metal:#[0-9a-f]{6};--gr-metal-os:#[0-9a-f]{6};--gr-metal-brillo:#[0-9a-f]{6}/,'metal de '+k);
    assert.match(c,/--grl-marca:url\("data:image\/svg\+xml,[^"]*opacity='\.1\d'/,'marca de agua tenue de '+k);
    const l=/--grl-lema:"([^"]+)"/.exec(c);assert.ok(l&&l[1].length<=32,'lema breve de '+k);lemas.add(l[1]);}
  assert.equal(lemas.size,12,'un lema distinto por clase');
  assert.match(cuerpoDe('[data-clase="mago"]'),/--grl-lema:"Tomo del arcano"/);
  // sin clase conocida (o sin estilo) no hay marca: la máscara usa una imagen vacía, nunca un var() sin valor
  assert.match(cuerpoDe(''),/--grl-marca:linear-gradient\(transparent,transparent\)/);
  // marcado: data-clase y data-grnom solo con el interruptor; el pie solo con el interruptor, con el mismo data-act del descanso largo
  // (y su confirmación) y un paginador sin controles de la ficha (ni data-act ni data-pj*), con nombres accesibles y apagado en los extremos
  assert.match(PAGE,/\+\(gr&&grClase\(f\)\?' data-clase="'\+grClase\(f\)\+'"':''\)\+\(gr&&grNom\(f\)\?' data-grnom="'\+grNom\(f\)\+'"':''\)/);
  // (encargo H: el pie ya no lleva el atajo grande del descanso largo, que repetía el «Largo» de la fila Descanso)
  assert.match(PAGE,/\+'<\/div><\/div>'\+\(gr&&!inc\?grPieHTML\(\):''\)\+'<\/div><\/div>';/);
  const pie=PAGE.match(/function grPieHTML\(\)\{([\s\S]*?)\n\}\n/);assert.ok(pie,'falta grPieHTML');
  assert.equal((pie[1].match(/data-act=/g)||[]).length,0);
  assert.doesNotMatch(pie[1],/grdesc|pjlong/);
  assert.doesNotMatch(pie[1],/data-pj|\bid="/);
  // (encargo H: aria-disabled en vez de disabled, para que el botón siga enfocable al llegar al extremo, y un aviso aria-live)
  assert.match(pie[1],/data-grpag="-1" aria-label="'\+esc\(T\('Página anterior'\)\)\+'" aria-disabled="true">/);
  assert.match(pie[1],/data-grpag="1" aria-label="'\+esc\(T\('Página siguiente'\)\)\+'" aria-disabled="true">/);
  assert.match(pie[1],/<p class="sr-only grpag-av" aria-live="polite"><\/p><\/nav>/);
  assert.match(PAGE,/function grClase\(f\)\{[^\n]*return CLSN\[c\]\?c:'';\}/);
  assert.match(PAGE,/a\.setAttribute\('aria-disabled',String\(n<=1\)\);b\.setAttribute\('aria-disabled',String\(n>=tot\)\);/);
});

// encargo D: los efectos (borrón y lacre) van en su propio @media, el único del Grimorio de la ficha con colocación y animación, y solo
// existe sin «menos movimiento». Los bloques A/B y C siguen sin admitir position, animation ni transition (test de arriba).
const INI_D=CSS.indexOf('@media screen and (prefers-reduced-motion:no-preference){\n'+AMBITO+' #toast>.gr-efecto{');
const GD=INI_D>=0?bloque(CSS,INI_D):'';
const PASO=/^(from|to|\d+(\.\d+)?%)(\s*,\s*(from|to|\d+(\.\d+)?%))*$/;   // pasos de un @keyframes

test('efectos (encargo D): bloque propio solo sin «menos movimiento», con ámbito, una pasada de ≤ 700 ms, sin bucles ni brillos',()=>{
  assert.ok(INI_D>=0&&GD,'falta el bloque «@media screen and (prefers-reduced-motion:no-preference){…}» de los efectos');
  assert.ok(INI_D>finDe(INI_C),'el bloque de efectos va después del de diálogos, creador y lista');
  const R=reglas(GD),pasos=R.filter(r=>PASO.test(r.sel)),normales=R.filter(r=>!PASO.test(r.sel));
  assert.ok(normales.length>=3&&pasos.length>=6,'faltan reglas o pasos de animación en el bloque de efectos');
  for(const {sel,cuerpo} of normales){
    // los efectos y, solo mientras hay uno, el aviso que los lleva (popover: el navegador le pone overflow:auto y recortaría la esquina)
    for(const s of selectores(sel))assert.ok(s.startsWith(AMBITO+' #toast>.gr-')||s===AMBITO+' #toast:has(>.gr-efecto)','selector fuera de ámbito en los efectos: '+s);
    if(sel===AMBITO+' #toast:has(>.gr-efecto)')assert.equal(cuerpo.trim(),'overflow:visible','al aviso solo se le deja asomar el efecto');
    assert.ok(!/!important/.test(cuerpo),'sin !important: '+sel);
    assert.ok(!/:(is|where|not)\(/.test(sel),'sin :is/:where/:not: '+sel);
    assert.ok(!/(^|;|\s)animation\s*:/.test(cuerpo),'sin el atajo «animation:» (duración y repeticiones explícitas): '+sel);
    for(const m of cuerpo.matchAll(/animation-duration\s*:\s*([\d.]+)(m?s)/g))assert.ok((m[2]==='ms'?+m[1]:+m[1]*1000)<=700,'el efecto dura más de 700 ms: '+sel);
    const it=/animation-iteration-count\s*:\s*([^;]+)/.exec(cuerpo);if(it)assert.equal(it[1].trim(),'1','el efecto se repite: '+sel);
  }
  // los pasos no usan --gr-* (el test del interruptor exige ámbito a toda regla con tokens del Grimorio)
  for(const {sel,cuerpo} of pasos)assert.ok(!/--gr-|var\(/.test(cuerpo),'los pasos de la animación no usan variables: '+sel);
  const base=normales.find(r=>selectores(r.sel).includes(AMBITO+' #toast>.gr-efecto'));
  assert.ok(base,'falta la regla común de los efectos');
  assert.match(base.cuerpo,/pointer-events:none/,'los efectos no pueden recibir clics');
  assert.match(base.cuerpo,/animation-iteration-count:1/);
  assert.match(base.cuerpo,/animation-fill-mode:both/);
  assert.ok(!/infinite|alternate/.test(GD),'sin bucles');
  assert.ok(!/blur\(|--vela|\.vela\b|filter\s*:/.test(GD),'sin desenfoque, filtros ni vela');
  for(const k of ['gr-borron','gr-lacre'])assert.ok(GD.includes('@keyframes '+k+'{'),'falta @keyframes '+k);
  // fuera de este bloque (y del de movimiento de los efectos de página, encargo F2, que tiene su propia prueba), nada del Grimorio se anima
  // ni toca los efectos, y no hay más @keyframes gr-*
  const fin=finDe(INI_D);assert.equal(CSS[fin-1],'}');
  const resto=sinBloques(INI_D,INI_F2M);
  assert.ok(!/@keyframes gr-/.test(resto),'@keyframes de los efectos fuera de su bloque');
  for(const {sel,cuerpo} of reglas(resto)){
    assert.ok(!/\.gr-(efecto|borron|lacre)\b/.test(sel),'regla de los efectos fuera de su bloque: '+sel);
    if(sel.includes('[data-estilo~="grimorio-ficha"]'))assert.ok(!/(^|;|\s)animation[a-z-]*\s*:/.test(cuerpo),'animación del Grimorio de la ficha fuera del bloque de efectos: '+sel);
  }
});

test('efectos (encargo D): interruptor propio fuera de ESTILO_ZONAS, solo con el Grimorio de la ficha y sin «menos movimiento»',()=>{
  // encargo E6: ya no hay casilla en Preferencias; el único control es el interruptor «Efectos» de la barra (grBarra), que guarda PREFS.efectos
  // con grEfectosPon y repinta la barra y la marca html[data-grefectos]; sin guardar vale «sí»
  const caja=PAGE.match(/<dialog class="modal" id="prefmodal"[\s\S]*?<\/dialog>/)[0];
  assert.ok(!/id="pf-efectos"|id="pf-estilo"|data-pfestilo/.test(caja),'Preferencias ya no tiene la casilla de efectos ni las de zonas');
  assert.match(PAGE,/b\.querySelector\('\.grbar-ef input'\)\.addEventListener\('change',ev=>grEfectosPon\(ev\.target\.checked\)\);/);
  assert.match(PAGE,/if\(b\)b\.querySelector\('\.grbar-ef input'\)\.checked=PREFS\.efectos!==false;/);
  assert.match(PAGE,/function grEfectosPon\(on\)\{setPref\('efectos',!!on\);try\{grBarra\(\);\}catch\{\}grEfectosPinta\(\);\}/);
  const on=PAGE.match(/function grEfectosOn\(\)\{([^\n]*)\}\n/);assert.ok(on,'falta grEfectosOn');
  assert.match(on[1],/split\(' '\)\.includes\('grimorio-ficha'\)/);
  assert.match(on[1],/PREFS\.efectos!==false/);
  assert.match(on[1],/!\(window\.matchMedia&&matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches\)/);
  // decoración pura: span vacío con aria-hidden dentro del aviso, que se quita solo (al acabar la animación o por tiempo)
  const fx=PAGE.match(/function grEfecto\(tipo\)\{([\s\S]*?)\nfunction grEfectosPon\(/);assert.ok(fx,'falta grEfecto');
  assert.match(fx[1],/if\(!grEfectosOn\(\)\)return;/);
  assert.match(fx[1],/setAttribute\('aria-hidden','true'\)/);
  assert.match(fx[1],/addEventListener\('animationend',fuera,\{once:true\}\)/);
  assert.match(fx[1],/setTimeout\(fuera,GR_EFECTO_MS\+100\)/);
  assert.match(PAGE,/const GR_EFECTO_MS=700;/);
  assert.doesNotMatch(fx[1],/textContent=|innerHTML|focus\(/,'el efecto no cambia el texto del aviso ni el foco');
  // enganches: 20 natural en las tiradas de la hoja y descanso largo terminado
  assert.match(PAGE,/toast\(msg,4200\);if\(nat===20\)grEfecto\('borron'\);/);   // nat: el d20 que cuenta (con ventaja o desventaja, el elegido)
  assert.match(PAGE,/if\(nat===20&&b\.closest&&b\.closest\('\.pjsheet'\)\)grEfecto\('borron'\);/);
  assert.match(PAGE,/toast\(T\('Descanso largo terminado'\)\);grEfecto\('lacre'\);/);
  assert.equal((PAGE.match(/grEfecto\('/g)||[]).length,3,'solo tres enganches');
});

// encargo F2: efectos de página. Lo quieto (esquina doblada, tono de las filas) va en su @media screen y solo con html[data-grefectos]; el
// movimiento, en su @media screen and (prefers-reduced-motion:no-preference). Mismas reglas que D salvo dos, solo en el de movimiento: hasta
// 800 ms (el giro del prototipo; D se queda en 700) y filter:brightness en los pasos (la cara de la hoja que se oscurece al girar y la tinta
// húmeda); nada de desenfoque. Los pseudoelementos ::view-transition-* y el nombre de la página solo existen durante un pase (gr-pasa).
test('efectos de página (encargo F2): dos bloques propios con ámbito, solo con la casilla y sin «menos movimiento», ≤ 800 ms, sin bucles ni desenfoque',()=>{
  assert.ok(INI_F2>=0&&GF2,'falta el bloque «@media screen{…}» de los efectos de página');
  assert.ok(INI_F2M>INI_F2&&GF2M,'falta el bloque de movimiento de los efectos de página');
  assert.ok(INI_F2>finDe(INI_EM),'los efectos de página van después del movimiento del libro');
  const ms=(v,u)=>u==='ms'?+v:+v*1000;
  // lo quieto: con la casilla, en la hoja del libro; sin animaciones ni transiciones; la esquina es decoración sin clics
  const RQ=reglas(GF2);
  for(const {sel,cuerpo} of RQ){
    for(const s of selectores(sel))assert.ok(s.startsWith(EFX+' #pj-body>.pjsheet '),'selector fuera de ámbito: '+s);
    assert.ok(!/!important/.test(cuerpo)&&!/:(is|where|not)\(/.test(sel),'sin !important ni :is/:where/:not: '+sel);
    assert.ok(!/(^|;|\s)(transition|animation)[a-z-]*\s*:/.test(cuerpo),'el movimiento va en su bloque: '+sel);
  }
  assert.ok(GF2.includes('@media (min-width:861px){'),'la esquina solo en el libro');
  const esq=RQ.find(r=>r.sel===EFX+' #pj-body>.pjsheet .pjhoja>.grpag::after');
  assert.ok(esq,'falta la esquina doblada');
  assert.match(esq.cuerpo,/content:"";/);assert.match(esq.cuerpo,/pointer-events:none/);
  assert.match(esq.cuerpo,/filter:drop-shadow\(/,'la esquina lleva la sombra del prototipo');
  // movimiento: selectores de la hoja, de los diálogos del personaje o del pase de página; una pasada de ≤ 800 ms
  const RM=reglas(GF2M),pasos=RM.filter(r=>PASO.test(r.sel)),normales=RM.filter(r=>!PASO.test(r.sel));
  assert.ok(normales.length>=15&&pasos.length>=12,'faltan reglas o pasos en el movimiento de los efectos de página');
  const PASA=AMBITO+':active-view-transition-type(';
  for(const {sel,cuerpo} of normales){
    for(const s of selectores(sel))assert.ok(s.startsWith(EFX+' #pj-body>.pjsheet ')||s.startsWith(EFX+' #pjmodal:modal')||s.startsWith(EFX+' #pjvmodal:modal')||s.startsWith(PASA),'selector fuera de ámbito: '+s);
    assert.ok(!/!important/.test(cuerpo)&&!/:(is|where|not)\(/.test(sel),'sin !important ni :is/:where/:not: '+sel);
    for(const m of cuerpo.matchAll(/(?:animation|transition)-duration\s*:\s*([^;]+)/g))for(const d of m[1].matchAll(/([\d.]+)(m?s)/g))assert.ok(ms(d[1],d[2])<=800,'más de 800 ms: '+sel);
    const it=/animation-iteration-count\s*:\s*([^;]+)/.exec(cuerpo);if(it)assert.ok(it[1].split(',').every(x=>x.trim()==='1'),'se repite: '+sel);
    assert.ok(!/(^|;|\s)filter\s*:/.test(cuerpo),'filter solo en los pasos: '+sel);
    // el nombre de la página (y de lo que queda fijo encima) solo durante un pase
    if(/view-transition-name/.test(cuerpo))assert.ok(sel.startsWith(PASA+'gr-pasa) '),'view-transition-name fuera de un pase: '+sel);
    if(/::view-transition-/.test(sel))assert.ok(sel.startsWith(PASA),'pseudoelemento del pase sin su tipo: '+sel);
  }
  for(const {sel,cuerpo} of pasos){assert.ok(!/--gr-|var\(/.test(cuerpo),'los pasos no usan variables: '+sel);
    for(const m of cuerpo.matchAll(/filter\s*:\s*([^;}]+)/g))assert.match(m[1].trim(),/^brightness\([\d.]+\)$/,'en los pasos, solo brightness: '+sel);}
  assert.ok(!/infinite|alternate|blur\(|--vela|\.vela\b/.test(GF2+GF2M),'sin bucles, desenfoque ni vela');
  for(const k of ['gr-pasa-sale','gr-pasa-entra','gr-pasa-bajo','gr-pasa-bajo-vuelta','gr-desliza-sale-izq','gr-desliza-entra-der','gr-desliza-sale-der','gr-desliza-entra-izq','gr-escribir','gr-humedo','gr-dlg-fondo','gr-dlg-entra'])
    assert.ok(GF2M.includes('@keyframes '+k+'{'),'falta @keyframes '+k);
  // giro de escritorio (perspectiva, eje en el lomo y sombra de la hoja que sale) y deslizamiento hasta 860 px, como el prototipo
  const cuerpoM=s=>normales.filter(r=>selectores(r.sel).includes(s)).map(r=>r.cuerpo).join(';');
  assert.match(cuerpoM(PASA+'gr-pasa) #pj-body>.pjsheet .pjmain'),/view-transition-name:gr-pagina/);
  assert.match(cuerpoM(PASA+'gr-pasa)::view-transition-image-pair(gr-pagina)'),/perspective:2400px/);
  assert.match(cuerpoM(PASA+'forward)::view-transition-old(gr-pagina)'),/animation-name:gr-pasa-sale;z-index:2;box-shadow:/);
  assert.match(cuerpoM(PASA+'backward)::view-transition-new(gr-pagina)'),/animation-name:gr-pasa-entra;z-index:2;box-shadow:/);
  assert.ok(GF2M.includes('@media (max-width:860px){')&&/animation-name:gr-desliza-entra-der/.test(GF2M),'deslizamiento en el móvil');
  assert.match(cuerpoM(PASA+'gr-pasa) .bar'),/view-transition-name:gr-barra/,'la barra de la app queda encima de la página que pasa');
  // fuera de los dos bloques, ninguna regla con data-grefectos ni con los pseudoelementos del pase
  // (salvo el giro propio de los libros de campaña, del compendio y del diario: su zona, su tipo de pase y sus nombres gc-/gk-, o root durante su pase)
  const giroLibro=s=>{const m=/^html\[data-estilo~="grimorio-(campana|compendio|diario|cronica)"\]:active-view-transition-type\(([\w-]+)\)/.exec(s);if(!m)return false;const p=m[1]==='campana'?'gc':m[1]==='diario'?'gd':m[1]==='cronica'?'cr':'gk',t=m[2],r=s.slice(m[0].length);
    if(!(t===p+'-pasa'||['forward','backward','interior'].includes(t)))return false;
    const vt=[...r.matchAll(/::view-transition-[a-z-]+\(([\w-]+)\)/g)].map(x=>x[1]);
    return vt.length?vt.every(n=>n.startsWith(p+'-')||(n==='root'&&t===p+'-pasa')):t===p+'-pasa'&&/^ /.test(r);};
  const partes=sel=>{const o=[];let d=0,a='';for(const ch of sel){if(ch==='(')d++;if(ch===')')d--;if(ch===','&&!d){o.push(a);a='';}else a+=ch;}o.push(a);return o.map(x=>x.trim()).filter(Boolean);};   // las comas de :is(…) no separan selectores
  // (el cambio de libro de la tanda 7 ya no es una View Transition: parte el libro con clones; no le queda ninguna regla aquí)
  for(const {sel,cuerpo} of reglas(sinBloques(INI_F2,INI_F2M))){
    if(partes(sel).every(giroLibro)){const n=cuerpo.match(/view-transition-name\s*:\s*([\w-]+)/);assert.ok(!n||/^(gc|gk|gd|cr)-/.test(n[1])||n[1]==='none','giro de libro con nombre ajeno: '+sel);continue;}
    assert.ok(!/data-grefectos|::view-transition|active-view-transition/.test(sel),'regla de los efectos de página fuera de sus bloques: '+sel);}
});

test('efectos de página (encargo F2): marca en <html>, pase de página que siempre se aplica, tinta que se quita sola',()=>{
  // la marca: solo con «grimorio-ficha» y la casilla (la de D); se repinta al cambiar cualquiera de las dos
  assert.match(PAGE,/function grEfectosPinta\(\)\{const H=document\.documentElement;if\(grFichaOn\(\)&&PREFS\.efectos!==false\)H\.dataset\.grefectos='';else delete H\.dataset\.grefectos;\}\ngrEfectosPinta\(\);/);
  assert.match(PAGE,/\ngrEfectosPinta\(\);\n/);
  assert.ok(!/\$\('#pf-efectos'\)/.test(PAGE),'ya no hay casilla de efectos: el interruptor de la barra repinta con grEfectosPon');
  assert.ok(!/\$\('#pf-estilo'\)/.test(PAGE),'sin el bloque de zonas, nadie lo busca (un $(…) nulo cortaría el script)');
  // el pase: solo con grEfectosOn(); View Transition con tipos; lo de siempre se aplica una vez y siempre (si no llega la foto, por tiempo)
  const pasa=PAGE.match(/function grPasa\(sh,dir,interior,aplicar,izq\)\{([\s\S]*?)\n\}\n/);assert.ok(pasa,'falta grPasa');
  assert.match(pasa[1],/^\n  if\(!grEfectosOn\(\)\)\{aplicar\(\);return;\}/);
  assert.match(pasa[1],/if\(hecho\)return;hecho=true;/);
  // desde 900 px, la hoja de libroPasa: clones de #pj-body entero (pjRender rehace su contenido), la mitad derecha del papel gira sobre el
  // lomo (grMitades) y la izquierda solo cambia en las páginas del Grimorio ('auto'); la View Transition queda de respaldo
  assert.match(pasa[1],/if\(paginaTr\|\|\(libroPuedePasar\(\)&&grMitades\(\)\)\)\{\n    libroPasa\(\{dir,cambio:f,raiz:\(\)=>\$\('#pj-body'\),der:\(\)=>\(grMitades\(\)\|\|\{\}\)\.der,izq:\(\)=>\(grMitades\(\)\|\|\{\}\)\.izq,izqCambia:izq\|\|false,/);
  assert.ok(pasa[1].indexOf('libroPasa(')<pasa[1].indexOf('startViewTransition'),'primero el motor; la View Transition, si no puede');
  assert.match(PAGE,/import \{libroPasa,libroPuedePasar,paginaTr\} from '\.\/libro-hoja\.js';\nfunction grPliega\(/,'grimorio-ficha.js importa el motor');
  assert.match(PAGE,/const x=H\.left\+\(parseFloat\(c\.paddingLeft\)\+col\[0\]\+col\[1\]\/2\)\*k,b=8\*k;/,'el eje, en el centro de la columna del lomo (con el zoom de la hoja)');
  assert.match(PAGE,/if\(sh\)grPasa\(sh,'forward',false,ir,'auto'\);else ir\(\);/,'abrir una página del Grimorio: la izquierda, si cambia');
  assert.match(PAGE,/if\(sh\)grPasa\(sh,'backward',false,ir,'auto'\);else ir\(\);/,'cerrarla: la izquierda, si cambia');
  assert.match(PAGE,/i\.closest\('#pj-body>\.pjsheet\[data-grpags\] \.grcu'\)&&!i\.closest\('\.libro-clon'\)\)/,'las imágenes de los clones no reparten la hoja');
  assert.match(pasa[1],/document\.startViewTransition\(\{update:f,types:interior\?\[dir,'interior','gr-pasa'\]:\[dir,'gr-pasa'\]\}\)/);
  assert.match(pasa[1],/setTimeout\(\(\)=>\{if\(hecho\)return;f\(\);try\{vt\.skipTransition\(\);\}catch\{\}\},GR_PASA_ESPERA\)/);
  assert.match(pasa[1],/\}catch\{f\(\);\}$/);
  assert.match(PAGE,/const GR_PASA_ESPERA=120,GR_TINTA_MS=700;/);
  // las cintas: el mismo código de siempre dentro de grPasaTab; el paginador, con efectos, salta dentro del pase
  assert.match(PAGE,/case 'pjtab':\{[^\n]*const t0=pjTab;_set_pjTab\(b\.dataset\.t\);if\(grFichaOn\(\)\)_set_grTabElegida\(true\);\n      grPasaTab\(sh,b,t0,\(\)=>\{sh\.dataset\.tab=pjTab;/);   // (encargo H: elegir cinta deja de abrir por la Hoja)
  assert.match(PAGE,/if\(GR_VT&&grEfectosOn\(\)\)\{grPasa\(sh,\+b\.dataset\.grpag>0\?'forward':'backward',true,\(\)=>\{m\.scrollTop=Math\.max\(0,dest\);grPag\(sh\);\}\);return;\}/);
  // tinta y anillo: al repintar, solo si cambian los PG del mismo personaje; la clase se quita sola y el style vuelve al pintado
  assert.match(PAGE,/grPagIni\(s\?grScr:null\);\n  grTinta\(s\);/);
  const tin=PAGE.match(/function grTinta\(s\)\{([\s\S]*?)\n\}\n/);assert.ok(tin,'falta grTinta');
  assert.match(tin[1],/ant\.hp===grHpVisto\.hp\|\|!grEfectosOn\(\)\)return;/);
  const esc=PAGE.match(/function grEscribe\(el\)\{([\s\S]*?)\n\}\n/);assert.ok(esc,'falta grEscribe');
  assert.match(esc[1],/el\.classList\.remove\('gr-escribe'\);if\(!tenia&&!el\.classList\.length\)el\.removeAttribute\('class'\);/);
  assert.match(esc[1],/setTimeout\(fuera,GR_TINTA_MS\+150\)/);
  const an=PAGE.match(/function grAnillo\(p,desde,hasta\)\{([\s\S]*?)\n\}\n/);assert.ok(an,'falta grAnillo');
  assert.match(an[1],/p\.setAttribute\('style',orig\)/);assert.match(an[1],/setTimeout\(acaba,GR_TINTA_MS\+150\)/);
  assert.doesNotMatch(tin[1]+esc[1]+an[1],/textContent=|innerHTML|aria-|focus\(/,'la tinta no cambia texto, nombres ni foco');
});

// encargo G: descansos con decisiones y subida de nivel como página propia del libro. Bloque CSS propio (con colocación y tamaños, como el
// del libro) y el mismo código del diálogo para el contenido: pjLevelHTML, pjDecHTML y pjRestHTML se pintan en #grv-body en vez de en
// #pjm-body (pjmPinta), con los mismos manejadores. Ningún <dialog> nuevo ni window.Capa: la página no es modal.
test('página del libro (encargo G): bloque propio con ámbito, mismo contenido y manejadores que el diálogo, sin <dialog> nuevo',()=>{
  assert.ok(INI_G>=0&&GG,'falta el bloque «@media screen{…}» del encargo G');
  assert.ok(INI_G>finDe(INI_EM)&&INI_G<INI_F2,'el bloque G va tras el movimiento del libro y antes de los efectos de página');
  const R=reglas(GG),LIBRO=AMBITO+' #pj-body>.pjsheet',AMBOS='html[data-estilo~="anillos"]'+AMBITO.slice(4)+' #pj-body>.pjsheet ';
  assert.ok(R.length>=40,'faltan reglas en el bloque G ('+R.length+')');
  for(const {sel,cuerpo} of R){
    for(const s of selectores(sel)){
      if(s.startsWith(AMBOS)){assert.equal(cuerpo.trim(),'display:none','con los dos interruptores solo se esconde: '+s);continue;}
      assert.ok(s.startsWith(LIBRO),'selector fuera de ámbito: '+s);
      assert.ok(!/\.anillo/.test(s),'las reglas con .anillo solo con html[data-estilo~="anillos"]: '+s);
    }
    assert.ok(!/!important/.test(cuerpo),'sin !important: '+sel);
    assert.ok(!/:(is|where|not)\(/.test(sel),'sin :is/:where/:not: '+sel);
    assert.ok(!/(^|;|\s)(transition|animation)[a-z-]*\s*:/.test(cuerpo),'sin movimiento en el bloque G: '+sel);
  }
  assert.ok(!/--vela|\.vela\b|infinite|blur\(/.test(GG),'sin vela, bucles ni desenfoque');
  for(const m of GG.matchAll(/min-height:(\d+)px/g))assert.ok(+m[1]>=44,'objetivo de menos de 44 px');
  for(const m of GG.matchAll(/font-size:([\d.]+)px/g))assert.ok(+m[1]>=11,'texto de menos de 11 px');
  for(const m of ['@media (max-width:860px){','@media (min-width:861px){'])assert.ok(GG.includes(m),'falta '+m);
  const cuerpoDe=s=>R.filter(r=>selectores(r.sel).includes(LIBRO+s)).map(r=>r.cuerpo).join(';');
  assert.match(cuerpoDe('[data-grvista] .pjlay::before'),/content:none/,'la página lleva su propio título');
  assert.match(cuerpoDe(' .grv-volver'),/min-height:44px/);
  assert.match(cuerpoDe(' .pjrethd>a.btn'),/display:none/,'sin «← Personajes» en la hoja del libro');
  assert.match(cuerpoDe(' .pjvida .pjstate'),/font-style:normal/,'el estado de daño, sin cursiva');
  // marcado: región con título, el cuerpo con las clases del diálogo y el mismo código de contenido
  const js=PAGE.slice(PAGE.indexOf('/* Grimorio de la ficha (fase 2, encargo G)'),PAGE.indexOf('let grHpVisto=null;'));
  assert.ok(js.length>500,'falta el código del encargo G');
  assert.match(js,/role="region" aria-labelledby="grv-t"/);
  assert.match(js,/<h2 class="titulo-pag" id="grv-t" tabindex="-1">/);
  assert.match(js,/'<div class="mbody pjm grv-c" id="grv-body">'\+h\+'<\/div><\/section>'/);
  assert.match(js,/h=v\.modo==='nivel'\?pjLevelHTML\(\):v\.modo==='corto'\?\(pjRest\?pjRestHTML\(f,dg\):''\):pjDecHTML\(\)/);
  assert.doesNotMatch(js,/createElement\('dialog'\)|showModal|Capa\./,'la página no es un diálogo');
  // los flujos: con el Grimorio, la página; si no, el diálogo de siempre
  assert.match(PAGE,/if\(grVistaPuede\(\)\)\{grVistaAbre\('nivel',[^\n]*return;\}[^\n]*\n  _set_pjModo\('nivel'\);pjModal\(T\('Subir de nivel'\),pjLevelHTML\(\)\);/);
  assert.match(PAGE,/if\(grVistaPuede\(\)\)\{grVistaAbre\('descanso',[^\n]*return;\}[^\n]*\n  _set_pjModo\('descanso'\);pjModal\(tit,pjDecHTML\(\)\);\}/);
  assert.match(PAGE,/case 'pjshort':_set_pjRest\(\{dados:\[\]\}\);if\(grVistaPuede\(\)\)grVistaAbre\('corto'/);
  assert.doesNotMatch(PAGE,/\$\('#pjm-body'\)\.innerHTML=pjLevelHTML\(\)/,'la subida de nivel se repinta con pjmPinta');
  assert.match(PAGE,/function pjmPinta\(h\)\{const v=grVista&&document\.getElementById\('grv-body'\);if\(v\)grvPinta\(v,h\);else \$\('#pjm-body'\)\.innerHTML=h;\}/);
  assert.match(PAGE,/\}else if\(el\.closest\('#pjmodal'\)\|\|el\.closest\('#grv'\)\)\{/);
  // apagado: la hoja no lleva ni la marca ni la región
  // (v1.134: a 0 PG, con el personaje inconsciente, la página del libro son sus salvaciones contra muerte, no la vista de descanso)
  assert.match(PAGE,/const gv=gr&&!inc&&grVista&&grVista\.id===f\.id&&!Ficha\.muerto\(f\)\?grVista:null;/);
  assert.match(PAGE,/'<div class="pjmain">'\+\(inc\?pjIncHTML\(f\):gv\?grVistaHTML\(f,dg\):\(gr\?'':franja\)\+/);   // encargo H: con el Grimorio la franja va en la página 1 de la Hoja
  assert.match(PAGE,/\+\(pjRest&&!gv\?pjRestHTML\(f,dg\):''\)/);
});

// encargo H: páginas interiores. Bloque CSS propio (con colocación y tamaños: la página a la vista, su cuerpo, la rejilla de salvaciones y
// habilidades), las mismas prohibiciones que el del libro; en JS, el marcado solo con el interruptor, sin controles nuevos de la ficha
test('páginas interiores (encargo H): bloque propio con ámbito, una página a la vista en el libro, cinta Hoja y paginador accesible',()=>{
  assert.ok(INI_H>=0&&GH,'falta el bloque «@media screen{…}» del encargo H');
  assert.ok(INI_H>finDe(INI_G)&&INI_H<INI_F2,'el bloque H va tras el de la página del libro (G) y antes de los efectos de página');
  const R=reglas(GH);
  assert.ok(R.length>=40,'faltan reglas en el bloque H ('+R.length+')');
  for(const {sel,cuerpo} of R){
    for(const s of selectores(sel)){
      assert.ok(s.startsWith(AMBITO+' '),'selector fuera de ámbito: '+s);
      assert.ok(!/\.anillo/.test(s),'las reglas con .anillo solo con html[data-estilo~="anillos"]: '+s);
    }
    assert.ok(!/!important/.test(cuerpo),'sin !important: '+sel);
    assert.ok(!/:(is|where|not)\(/.test(sel),'sin :is/:where/:not: '+sel);
    assert.ok(!/(^|;|\s)(transition|animation)[a-z-]*\s*:/.test(cuerpo),'sin movimiento en el bloque H: '+sel);
  }
  assert.ok(!/--vela|\.vela\b|infinite|blur\(|text-shadow|drop-shadow/.test(GH),'sin vela, bucles, desenfoque ni brillos');
  for(const m of GH.matchAll(/font-size:([\d.]+)px/g))assert.ok(+m[1]>=11,'texto de menos de 11 px');
  for(const m of ['@media (min-width:861px){','@media (max-width:860px){','@container (min-width:440px){'])assert.ok(GH.includes(m),'falta '+m);
  const cuerpoDe=s=>R.filter(r=>selectores(r.sel).includes(AMBITO+s)).map(r=>r.cuerpo).join(';');
  // la cinta y el título de la Hoja; la de Combate pasa a óxido con texto blanco ≥ 4,5:1
  assert.match(cuerpoDe(' #pj-body>.pjsheet .pjtab[data-t="hoja"]'),/--grl-cinta:var\(--gr-cinta-rojo\)/);
  assert.match(cuerpoDe(' #pj-body>.pjsheet .pjtab[data-t="combate"]'),/--grl-cinta:#8c401e/);
  assert.match(cuerpoDe(' #pj-body>.pjsheet[data-tab="hoja"] .pjlay::before'),/content:"Hoja"\/""/);
  // en el libro: una página a la vista, la derecha sin desplazarse (solo el cuerpo de la página, en la excepción)
  assert.match(cuerpoDe(' #pj-body>.pjsheet[data-grpags] .grsp'),/display:none/);
  assert.match(cuerpoDe(' #pj-body>.pjsheet[data-grpags] .grsp.on'),/display:flex/);
  assert.match(cuerpoDe(' #pj-body>.pjsheet[data-grpags] .pjmain'),/overflow:hidden/);
  assert.match(cuerpoDe(' #pj-body>.pjsheet[data-grpags] .grcu'),/overflow-y:auto/);
  // filas de habilidades: 44 px (36 px solo con ratón); el sello de competencia es una forma, también en colores forzados
  assert.match(cuerpoDe(' .pjsheet .grhabil .rl.grfh'),/min-height:44px/);
  const raton=GH.indexOf('@media (min-width:861px) and (pointer:fine),(min-width:861px) and (pointer:none){');assert.ok(raton>0,'falta el bloque «con ratón»');
  for(const m of GH.matchAll(/min-height:(\d+)px/g))assert.ok(+m[1]>=44||m.index>raton||/\.grcomp\{[^}]*$/.test(GH.slice(0,m.index)),'objetivo de menos de 44 px');
  assert.ok(GH.includes('@media (forced-colors:active){'),'el sello también con colores forzados');
  // hasta 860 px la Hoja es como Combate: la columna entera y la barra de PG fija
  assert.match(cuerpoDe(' #pj-body>.pjsheet[data-tab="hoja"] .pjres>.pjfilas'),/display:block/);
  assert.match(cuerpoDe(' #pj-body>.pjsheet[data-tab="hoja"] .pjvida'),/position:sticky/);
  // marcado: las cintas con el interruptor; las páginas y el paginador sin controles nuevos de la ficha
  assert.match(PAGE,/const GR_TABS=\[\['hoja','Hoja'\],\['combate','Combate'\],\['conjuros','Conjuros'\],\['rasgos','Rasgos'\],\['inventario','Inventario'\],\['monturas','Monturas'\],\['notas','Notas'\]\];/);
  assert.match(PAGE,/L=grFichaOn\(\)\?GR_TABS:PJ_TABS/);
  const js=PAGE.slice(PAGE.indexOf('/* Grimorio de la ficha (fase 2, encargo H)'),PAGE.indexOf('window.claude?.hot?.snapshot'));
  assert.ok(js.length>3000,'falta el código del encargo H');
  const hab=PAGE.match(/function grHabHTML\(f\)\{([\s\S]*?)\n\}\n/);assert.ok(hab,'falta grHabHTML');
  assert.doesNotMatch(hab[1],/data-act|data-pj|\bid="/,'las tiradas de la página 2 son las de siempre (data-roll), sin controles nuevos');
  assert.match(js,/'<section class="grsp" data-grpk="'/);
  assert.match(js,/<div class="grcu" role="region" aria-labelledby="'\+esc\(id\)\+'" tabindex="0">/);
  assert.match(js,/av\.textContent=txt/,'aviso «Página N de M: título»');
  assert.match(js,/grPasa\(sh,j>i\?'forward':'backward',true,/,'el paginador pasa la página con el giro interior');
  assert.match(js,/e\.preventDefault\(\);e\.stopPropagation\(\);grIrPag\(sh,j\);\n\},true\);/,'← → Inicio Fin en el paginador o el cuerpo, sin mover el turno del combate');
  assert.match(js,/addEventListener\('beforeprint',/,'la impresión directa pinta la hoja de siempre');
  assert.doesNotMatch(js,/createElement\('dialog'\)|showModal|Capa\./,'las páginas no son diálogos');
  assert.match(PAGE,/\+\(gr&&!gv&&!inc\?' data-grpags':''\)/);   // (v1.134: a 0 PG la página es la de las salvaciones, sin paginador)
  // gemas pequeñas (retoque del Sr. Soto): sin la cuenta «3/3» a la vista (solo para el lector de pantalla), gemas de 14 px con el anillo de
  // metal fino y un objetivo de 24 px con ratón (botón de 44 px de alto en pantallas táctiles), a la derecha de su rótulo
  assert.ok(CSS.includes(AMBITO+' #pj-body>.pjsheet .pjres .pip{position:relative;width:14px;height:14px;margin:0 5px;border-width:2px;border-radius:50%;transform:none;box-shadow:0 0 0 1px var(--gr-metal)}'),'gema de 14 px con ratón');
  assert.ok(CSS.includes(AMBITO+' #pj-body>.pjsheet .pjres .pip::before{content:"";position:absolute;inset:-7px}'),'objetivo de 24 px');
  assert.match(cuerpoDe(' #pj-body>.pjsheet .pjres .pip::after'),/width:14px;height:14px;[^}]*border-radius:50%;transform:none;box-shadow:0 0 0 1px var\(--gr-metal\)/);
  assert.match(cuerpoDe(' #pj-body>.pjsheet .pjres .grcuenta'),/position:absolute;width:1px;height:1px;[^}]*clip:rect\(0 0 0 0\)/,'la cuenta, solo para el lector de pantalla');
  assert.ok(!/grcuenta\{[^}]*font-family:var\(--gr-mano\)/.test(CSS),'sin la cuenta a mano a la vista');
  // sello «De campaña» / «Libre» (retoque del Sr. Soto): la misma etiqueta, con una clase más solo con el Grimorio, en la esquina de arriba a la
  // izquierda; borde doble y lacre en «De campaña», un borde fino de tinta en «Libre»; ≥ 11 px
  assert.match(PAGE,/<span class="pjtag'\+\(gr\?' grsello'\+\(camp\?' grsello-camp':''\):''\)\+'">'\+esc\(camp\?T\('De campaña'\):T\('Libre'\)\)\+'<\/span>'/);
  const sello=cuerpoDe(' #pj-body>.pjsheet .pjorg>.pjtag.grsello');
  assert.match(sello,/position:absolute;/);assert.match(sello,/font-variant:small-caps/);assert.match(sello,/transform:rotate\(-12deg\)/);
  // sello redondo y sutil, a modo de fondo (no una etiqueta con borde): círculo de lado fijo y poca opacidad
  assert.match(sello,/width:84px;height:84px;[^}]*border-radius:50%/,'redondo');assert.match(sello,/opacity:\.[2-5]\d?;/,'sutil, con poca opacidad');
  assert.match(sello,/inset:2px auto auto 12px/,'arriba a la izquierda en el libro');assert.match(sello,/inset:-20px 10px auto auto/,'arriba a la derecha en el móvil');
  // título del personaje (decisión del Sr. Soto): solo con el Grimorio, en lugar del lema; su campo, en Configuración DM (campaña) o en
  // Notas › Identidad (personaje libre); en la ficha (tabla personajes), nunca en «dmn:»
  assert.match(PAGE,/\+\(gr&&f\.titulo\?'<p class="grtitulo noi18n">'\+esc\(f\.titulo\)\+'<\/p>':''\)/);
  assert.match(PAGE,/pg\('notas','ide',T\('Identidad'\),o\.pIde\+\(o\.camp\?'':grTituloHTML\(f\)\)\)/);
  assert.match(PAGE,/pg\('dm','tit',T\('Título del personaje'\),grTituloHTML\(f\)\)/);
  assert.match(PAGE,/<input data-pjf="titulo" maxlength="40" value="'\+esc\(f\.titulo\|\|''\)\+'" placeholder="'\+esc\(GR_LEMA\[grClase\(f\)\]\|\|''\)\+'">/);
  assert.match(cuerpoDe(' #pj-body>.pjsheet .pjidtx:has(>.grtitulo)::after'),/content:none/);
  // los lemas del JS (ejemplo del campo) son los del CSS (--grl-lema)
  const lemas=PAGE.match(/const GR_LEMA=\{([\s\S]*?)\};/);assert.ok(lemas,'falta GR_LEMA');
  for(const [,k,v] of lemas[1].matchAll(/(\w+):'([^']+)'/g))assert.ok(CSS.includes('#pj-body>.pjsheet[data-clase="'+k+'"]{')&&new RegExp('\\[data-clase="'+k+'"\\]\\{[^}]*--grl-lema:"'+v+'"').test(CSS),'lema de '+k);
  assert.match(cuerpoDe(' #pj-body>.pjsheet .pjorg>.pjtag.grsello-camp'),/outline:1px solid currentColor;outline-offset:-7px;[^}]*color:var\(--gr-lacre-tx\)/,'doble aro de lacre');
});

// Mago de nivel 3 en la campaña, para tener las siete pestañas con el máster (combate, rasgos, conjuros, inventario, monturas, notas y DM)
const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra Grimorio',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},
  niveles:[{c:'mago',hp:6},{c:'mago',hp:4},{c:'mago',hp:4}],hp:10,slotsUsados:[1,0],
  recursos:[{id:'r1',n:'Reserva de prueba',max:2,uso:1,rec:'largo'}],rasgos:[{id:'g1',n:'Don de prueba',r:'r1'}]}],
  // personaje libre (sin campaña) para la lista y para subir de nivel sin hito concedido (encargo C)
  'fichas-v1':[{v:1,id:'l1',nombre:'Kael del Bosque',origen:'libre',car:{fue:10,des:14,con:14,int:16,sab:12,car:8},niveles:[{c:'mago',hp:6},{c:'mago',hp:4},{c:'mago',hp:4}],hp:14}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[],ratios:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const body=()=>document.getElementById('pj-body'),H=document.documentElement;
  const rol=async v=>{const s=document.getElementById('pj-rol');s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);};
  // sin pintar fotogramas (--dump-dom con tiempo virtual) Chromium no hace avanzar las transiciones (p. ej. «background .12s» de .btn):
  // se terminan a mano tras cada cambio de estilo o de tema para medir el valor final, que es el que ve quien usa la app. Lo mismo con la
  // entrada de los diálogos del personaje (encargo F2): aquí se enciende el Grimorio con el diálogo ya abierto y sin fotogramas se quedaría
  // en su primer paso (transparente)
  const fin=()=>document.getAnimations().forEach(a=>{if(a instanceof CSSTransition||/^gr-dlg-/.test(a.animationName||''))a.finish();});
  // encargo E6: las zonas están siempre activas y sin casilla; el test las quita o pone en html[data-estilo] y repinta como hacía la casilla
  const interruptor=async(z,on)=>{const H=document.documentElement,zs=new Set((H.dataset.estilo||'').split(' ').filter(Boolean));if(on)zs.add(z);else zs.delete(z);if(zs.size)H.dataset.estilo=[...zs].join(' ');else delete H.dataset.estilo;if(z==='anillos'){try{render();}catch{}try{if(curView()==='personajes')pjRender();}catch{}}else if(z==='grimorio-ficha'){try{if(curView()==='personajes')pjRender();}catch{}}grEfectosPinta();await wait(250);fin();};
  const tema=async()=>{await wait(120);fin();};   // el tema es oscuro y único: solo deja asentar los estilos
  const pestana=async k=>{const b=body().querySelector('.pjtab[data-t="'+k+'"]');if(!b)throw new Error('no hay pestaña '+k);b.click();await wait(150);};
  const PROPS=['color','background-color','background-image','font-family','font-weight','font-size','line-height','letter-spacing','font-variant-caps',
    'box-shadow','padding','margin','display','position','top','clip-path','border-top-color','border-bottom-color','width','min-height'];
  // CSS efectivo de toda la hoja (y de los pseudoelementos del cuero, la costura y las chinchetas). En lo que no se pinta (el menú Hoja
  // cerrado) Chromium deja las transiciones a medias en el valor de partida al cambiar el tema, así que ahí se omiten las propiedades con
  // transición: su valor depende del orden de los cambios, no del estilo
  const estilos=()=>{const o=[];const els=[body(),...body().querySelectorAll('*')];
    for(const el of els){const cs=getComputedStyle(el),oculto=el.checkVisibility&&!el.checkVisibility(),tr=cs.transitionProperty.split(',').map(x=>x.trim());
      o.push(PROPS.map(p=>oculto&&tr.some(t=>t==='all'||p.startsWith(t))?'-':cs.getPropertyValue(p)).join('|'));}
    for(const s of ['.pjrol','.pjhoja'])for(const ps of ['::before','::after']){const el=body().querySelector(s);if(el){const cs=getComputedStyle(el,ps);o.push(s+ps+PROPS.map(p=>cs.getPropertyValue(p)).join('|'));}}
    return o.join('\\n');};
  // controles de la pestaña visible: data-act y data-pj*, con si se ven o no (sin el pie del libro, encargo F1: su atajo repite el
  // data-act del descanso largo y se comprueba aparte)
  const controles=()=>[...body().querySelectorAll('*')].filter(el=>!el.closest('.grdesc')&&[...el.attributes].some(a=>a.name==='data-act'||a.name.startsWith('data-pj')))
    .map(el=>[...el.attributes].filter(a=>a.name==='data-act'||a.name.startsWith('data-pj')||a.name==='data-t'||a.name==='data-id'||a.name==='data-lv').map(a=>a.name+'='+a.value).join(' ')+(el.getClientRects().length?' v':' o')).sort().join(',');
  const porPestana=async()=>{const o={};for(const [k] of pjTabs()){await pestana(k);o[k]=controles();}await pestana('combate');return o;};
  // encargo H: con el Grimorio los controles cambian de pestaña (habilidades y salvaciones a la Hoja) y los plegables pasan a ser páginas;
  // se compara el conjunto de toda la hoja (sin si se ven), sin la cinta Hoja y sin los data-pjdet de los <details> que ya no hay
  // (y sin el título del personaje, que solo se pone con el Grimorio: su campo y su «Restablecer», decisión del Sr. Soto)
  const todos=()=>[...body().querySelectorAll('*')].filter(el=>!el.closest('.grdesc')&&!el.hasAttribute('data-pjdet')&&!(el.dataset.act==='pjtab'&&el.dataset.t==='hoja')&&el.dataset.pjf!=='titulo'&&el.dataset.act!=='pjtitrst'&&[...el.attributes].some(a=>a.name==='data-act'||a.name.startsWith('data-pj')))
    .map(el=>[...el.attributes].filter(a=>a.name==='data-act'||a.name.startsWith('data-pj')||a.name==='data-t'||a.name==='data-id'||a.name==='data-lv').map(a=>a.name+'='+a.value).join(' ')).sort().join(',');
  // contraste WCAG: color del texto sobre el fondo efectivo (se componen los fondos con transparencia hasta uno opaco)
  const rgba=s=>{let m=/^rgba?\\(([^)]*)\\)/.exec(s);if(m){const p=m[1].split(/[\\s,\\/]+/).filter(Boolean).map(Number);return [p[0],p[1],p[2],p.length>3?p[3]:1];}
    m=/^color\\(srgb ([^)]*)\\)/.exec(s);if(m){const p=m[1].split(/[\\s\\/]+/).filter(Boolean).map(Number);return [p[0]*255,p[1]*255,p[2]*255,p.length>3?p[3]:1];}return null;};
  const sobre=(a,b)=>[0,1,2].map(i=>a[i]*a[3]+b[i]*(1-a[3])).concat(1);
  const fondo=el=>{const capas=[];for(let e=el;e;e=e.parentElement){const c=rgba(getComputedStyle(e).backgroundColor);if(c&&c[3]>0){capas.push(c);if(c[3]>=1)break;}}
    let f=[255,255,255,1];for(let i=capas.length-1;i>=0;i--)f=sobre(capas[i],f);return f;};
  const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]);};
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  const TEXTOS=['.pjname','.pjcls','.pjorg','.pjvida>.pjlbl','.pjhpnum','.pjstate','.pjstl','.pjstv','.pjstv small','.pjab .k','.pjab .m','.pjbox>h3','.pjdet>summary','.pcsub','.pjfilas li>span','.pjdesc .pjlbl','.pjmuerte .pjmrow.cans>span',
    '.pjtag','.btn[data-act="pjcura"]','.btn.danger','.pjvact input'];
  // gemas: color del rombo (el propio pip en escritorio; su ::after en el móvil) sobre el papel de detrás, ≥ 3:1, también la gastada
  const gemas=nombre=>{const vistos={};for(const p of body().querySelectorAll('.pjres .pip')){const k=(p.dataset.lv||p.dataset.act)+(p.disabled?'-bloq':'');if(k in vistos)continue;
    const cs=innerWidth>860?getComputedStyle(p):getComputedStyle(p,'::after'),c=rgba(cs.borderTopColor);c[3]*=+getComputedStyle(p).opacity;const f=fondo(p.parentElement),r=ratio(sobre(c,f),f);vistos[k]=r;
    R.ratios.push([nombre,'gema '+k,+r.toFixed(2)]);ok(nombre+': gema '+k+' ≥ 3:1 ('+r.toFixed(2)+')',r>=3);}
    ok(nombre+': las gemas de nivel I y II tienen colores distintos',vistos['1']&&getComputedStyle(body().querySelector('.pjres .pip[data-lv="1"]')).getPropertyValue('--fg')!==getComputedStyle(body().querySelector('.pjres .pip[data-lv="2"]')).getPropertyValue('--fg'));};
  // (encargo H: con el Grimorio los plegables son páginas: se mide su subtítulo, .grst, en vez del resumen del plegable)
  const contraste=nombre=>{for(const s of TEXTOS.map(s=>s==='.pjdet>summary'&&grFichaOn()?'.grst':s)){const el=body().querySelector('.pjhoja '+s);if(!el){ok(nombre+': hay '+s,false);continue;}
    const c=rgba(getComputedStyle(el).color),f=fondo(el),r=c&&ratio(sobre(c,f),f);R.ratios.push([nombre,s,r&&+r.toFixed(2)]);
    ok(nombre+': '+s+' ≥ 4,5:1 ('+(r&&r.toFixed(2))+')',r>=4.5);}};
  const prop=(sel,p,ps)=>{const el=body().querySelector(sel);return el?getComputedStyle(el,ps||null).getPropertyValue(p):'(falta '+sel+')';};
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));   // el acceso puede abrirse al terminar de arrancar
    const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);
    PREFS.bandejaDados=false;   // encargo D: las tiradas de la hoja salen en el aviso, síncronas, como antes de la bandeja de dados (la prueba bandeja-dados-ui)
    // depende de la red (supabase-js del CDN) y puede abrirse más tarde, a mitad del flujo, dejando la página inerte: se vuelve a cerrar en el acto
    if(ac)new MutationObserver(()=>{if(!ac.hidden){ac.hidden=true;syncModalOpen();}}).observe(ac,{attributes:true,attributeFilter:['hidden']});
    ok('arranque: las seis zonas activas de serie y sin casillas de zona en Preferencias',document.documentElement.dataset.estilo==='grimorio-ficha grimorio-compendio grimorio-campana grimorio-diario mesa-arcana anillos grimorio-cronica'&&!document.querySelector('#prefmodal [data-pfestilo],#pf-estilo')&&!document.getElementById('pf-efectos')&&!!document.querySelector('#grbar .grbar-ef input'));
    delete document.documentElement.dataset.estilo;grEfectosPinta();   // el resto del flujo parte de «sin zonas», como antes de E6
    location.hash='#personajes/c1';await wait(500);
    await rol('dm');
    ok('hay siete pestañas para el máster',pjTabs().length===7&&body().querySelectorAll('.pjtabs .pjtab').length===7);
    // ---- sin la zona (quitada por el test al arrancar)
    ok('sin la zona: html[data-estilo] no lleva «grimorio-ficha»',!(H.dataset.estilo||'').split(' ').includes('grimorio-ficha'));
    const ctl0=await porPestana(),tot0=todos();
    const html0=body().innerHTML,css0=estilos();
    // encargo E: con el Grimorio el cuero sigue siendo la cubierta (fondo, sombra y costura) y la columna izquierda sigue igual de fija;
    // las pestañas de papel rasgado pasan a ser cintas (decisión del Sr. Soto: «Libro completo»)
    const CUERO=['.pjrol|background-image','.pjrol|background-color','.pjrol|box-shadow','.pjrol|border-top-color|::before','.pjrol|border-top-style|::before','.pjres|position','.pjres|top'];
    const cuero0=CUERO.map(k=>{const [s,p,ps]=k.split('|');return k+'='+prop(s,p,ps);});
    // el HTML sin lo que añade el libro (anillo de PG, escudo de CA y cuenta de huecos, sin controles; y, encargo F1, el pie con el atajo y
    // el paginador y los atributos data-clase y data-grnom de la hoja): tiene que ser el de siempre
    const sinLibro=()=>{const c=body().cloneNode(true);c.querySelectorAll('.grvit,.grcuenta,.grdesc,.grpag').forEach(x=>x.remove());c.querySelectorAll('[data-clase],[data-grnom]').forEach(x=>{x.removeAttribute('data-clase');x.removeAttribute('data-grnom');});return c.innerHTML;};
    // ---- otras zonas encendidas no tocan la hoja
    await interruptor('grimorio-compendio',true);
    ok('con el Grimorio del compendio la hoja no cambia',body().innerHTML===html0&&estilos()===css0);
    await interruptor('grimorio-compendio',false);
    // ---- encendido
    await interruptor('grimorio-ficha',true);
    ok('encendido: html[data-estilo] lleva «grimorio-ficha» y no se guarda nada de estilo en las preferencias',(H.dataset.estilo||'').split(' ').includes('grimorio-ficha')&&!('estilo' in JSON.parse(Store.get('combat-prefs-v1')||'{}')));
    // (encargo H: el resto del HTML ya no es el mismo, cada pestaña va en páginas; se comprueban las páginas y, abajo, los controles)
    ok('encendido: el libro añade el anillo, el escudo, la cuenta de huecos, el pie y la clase, y reparte cada pestaña en páginas',!!body().querySelector('.pjvida>.grvit')&&!!body().querySelector('.grcuenta')&&body().innerHTML!==html0&&sinLibro()!==html0
      &&body().querySelector('.pjsheet').hasAttribute('data-grpags')&&pjTabs().length===8&&pjTabs()[0][0]==='hoja'&&[...body().querySelectorAll('.pjpan')].every(p=>!p.querySelector(':scope>.grsp')||[...p.children].every(x=>x.classList.contains('grsp'))));
    ok('encendido: la hoja lleva la clase (estilo propio)',body().querySelector('.pjsheet').dataset.clase==='mago');
    {const a=body().querySelector('.pjdesc [data-act="pjlong"]');ok('encendido: sin el atajo grande del descanso largo (encargo H); queda el «Largo» de siempre',!body().querySelector('.grdesc')&&!!a&&a.dataset.act==='pjlong'&&a.hasAttribute('data-confirm')&&[...a.attributes].every(x=>!x.name.startsWith('data-pj')));
      if(innerWidth<=860)ok('encendido, ventana estrecha: sin paginador (solo en el libro)',getComputedStyle(body().querySelector('.grpag')).display==='none');}
    ok('encendido: la presentación sí cambia',estilos()!==css0);
    ok('encendido: el nombre va a mano y los títulos de caja en serif',/Segoe Script/.test(prop('.pjname','font-family'))&&/Palatino/.test(prop('.pjbox>h3','font-family')));
    ok('encendido: la hoja sigue en papel opaco con su textura',rgba(prop('.pjhoja','background-color'))[3]===1&&/svg/.test(prop('.pjhoja','background-image')));
    {const cuero1=CUERO.map(k=>{const [s,p,ps]=k.split('|');return k+'='+prop(s,p,ps);});
      const dif=cuero0.filter((x,i)=>x!==cuero1[i]);
      ok('encendido: el cuero (cubierta), su costura y la columna fija siguen igual'+(dif.length?' ('+dif.join(' ; ')+')':''),!dif.length);
      const tabs=[...body().querySelectorAll('.pjtabs .pjtab')],fondos=tabs.map(b=>getComputedStyle(b).backgroundColor);
      ok('encendido: las pestañas son cintas (sin papel rasgado), de 44 px o más, letra de 11 px o más y un color por pestaña',prop('.pjtabs','clip-path')==='none'
        &&tabs.every(b=>b.getBoundingClientRect().height>=44&&parseFloat(getComputedStyle(b).fontSize)>=11&&rgba(getComputedStyle(b).backgroundColor)[3]===1)&&new Set(fondos).size===tabs.length);
      // en esta ventana (≤ 860 px) es la hoja de una página de siempre: el anillo y el escudo no se ven, el número y la barra de PG sí
      if(innerWidth<=860)ok('encendido, ventana estrecha: una página, con el número y la barra de PG de siempre y sin anillo ni escudo',getComputedStyle(body().querySelector('.pjvida>.grvit')).display==='none'
        &&getComputedStyle(body().querySelector('.pjhpnum')).display!=='none'&&getComputedStyle(body().querySelector('.pjvida>.pjhp')).display!=='none'&&getComputedStyle(body().querySelector('.pjlay')).display!=='contents');}
    {pjRender();await wait(200);
      ok('encendido: los mismos controles en toda la hoja (encargo H: repartidos en páginas y en la cinta Hoja)',todos()===tot0);
      for(const [k] of pjTabs())if(k!=='hoja')ok('encendido: la cinta '+k+' sigue',!!body().querySelector('.pjtab[data-t="'+k+'"]')&&k in ctl0);}
    // ---- contraste en el tema oscuro (único)
    await tema();contraste('oscuro');gemas('oscuro');
    // ---- encargo B: botones con su degradado, rombos gastados visibles y gemas que se gastan como siempre
    ok('encendido: los botones de la hoja llevan el degradado del Grimorio (y los fantasma no)',/gradient/.test(prop('.btn[data-act="pjcura"]','background-image'))&&prop('.btn.ghost','background-image')==='none');
    {await pestana('inventario');const i=body().querySelector('.pjdots i');const r=i&&(()=>{const c=rgba(getComputedStyle(i).color);c[3]*=+getComputedStyle(i).opacity;const f=fondo(i);return ratio(sobre(c,f),f);})();
      ok('encendido: los rombos gastados de la sintonía ≥ 3:1 ('+(r&&r.toFixed(2))+')',r>=3);await pestana('combate');}
    // ---- apagar devuelve la hoja de siempre
    await interruptor('grimorio-ficha',false);
    ok('apagado otra vez: sin data-estilo',!H.dataset.estilo);
    ok('apagado otra vez: el HTML y el CSS efectivo de la hoja son los del principio',body().innerHTML===html0&&estilos()===css0);
    // ---- encargo B (al final, porque cambia la ficha): con el Grimorio, pulsar una gema libre gasta; la gastada sigue bloqueada
    {await interruptor('grimorio-ficha',true);const F=()=>pjGet(pjSel).f,u0=F().slotsUsados[0],libre=body().querySelector('.pjres .pip[data-act="pjslot"][data-lv="1"]:not(.off)');
      libre.click();await wait(250);
      ok('encendido: pulsar una gema libre gasta el hueco ('+u0+' → '+F().slotsUsados[0]+')',F().slotsUsados[0]===u0+1);
      const g=body().querySelector('.pjres .pip[data-act="pjslot"][data-lv="1"].off');g.click();await wait(250);
      ok('encendido: la gema gastada sigue desactivada, con el aviso del descanso, y pulsarla no la recupera',g.disabled&&g.title==='Se recupera al hacer el descanso'&&F().slotsUsados[0]===u0+1);
      await interruptor('grimorio-ficha',false);}
    // ---- encargo C: lista de personajes, creador (los tres métodos) y diálogos del personaje
    {const clic=async(s,ms)=>{const b=document.querySelector(s);if(!b)throw new Error('no hay '+s);b.click();await wait(ms||300);fin();};
      const ctlDe=R0=>[...R0.querySelectorAll('*')].filter(el=>[...el.attributes].some(a=>a.name==='data-act'||a.name.startsWith('data-pj')||a.name==='data-w'))
        .map(el=>[...el.attributes].filter(a=>/^data-(act|pj|w$|v$|i$|t$|id$)/.test(a.name)).map(a=>a.name+'='+a.value).join(' ')+(el.getClientRects().length?' v':' o')).sort().join(',');
      const cssDe=R0=>[R0,...R0.querySelectorAll('*')].map(el=>{const cs=getComputedStyle(el),oculto=el.checkVisibility&&!el.checkVisibility(),tr=cs.transitionProperty.split(',').map(x=>x.trim());
        return PROPS.map(p=>oculto&&tr.some(t=>t==='all'||p.startsWith(t))?'-':cs.getPropertyValue(p)).join('|');}).join('\\n');
      // cada texto visible con letra propia, sobre su fondo: ≥ 4,5:1 (3:1 si es grande). Fuera quedan la hoja de la vista previa (la mide
      // el flujo de arriba), las tarjetas de clase en color y sus ilustraciones (no cambian) y lo desactivado (WCAG no lo exige)
      const textos=(nombre,R0)=>{let n=0;for(const el of R0.querySelectorAll('*')){if(![...el.childNodes].some(x=>x.nodeType===3&&x.data.trim()))continue;
          if(el.closest('.pjhoja,.pjw-cls,.pjban-art,svg,option,datalist,:disabled')||!el.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;
          let op=1;for(let e=el;e;e=e.parentElement)op*=+getComputedStyle(e).opacity;if(op<1)continue;
          const cs=getComputedStyle(el),c=rgba(cs.color),f=fondo(el),r=ratio(sobre(c,f),f),fs=parseFloat(cs.fontSize),gr=fs>=24||fs>=18.66&&+cs.fontWeight>=700;n++;
          if(r<(gr?3:4.5)){R.ratios.push([nombre,el.tagName.toLowerCase()+'.'+[...el.classList].join('.'),+r.toFixed(2)]);ok(nombre+': '+el.tagName.toLowerCase()+'.'+[...el.classList].join('.')+' «'+el.textContent.trim().slice(0,20)+'» ≥ '+(gr?3:4.5)+':1 ('+r.toFixed(2)+')',false);}}
        ok(nombre+': hay textos que medir ('+n+')',n>=3);};
      const ESC=[['lista','#pj-body',async()=>{location.hash='#personajes';await wait(400);}],
        ['método de creación','#pj-body',async()=>clic('[data-act="pjnew"]')],
        ['paso a paso','#pj-body',async()=>clic('#pj-body [data-act="pjmet"][data-v="std"]')],
        ['constructor rápido','#pj-body',async()=>{await clic('#pj-body [data-act="pjcancel"]');await clic('[data-act="pjnew"]');await clic('#pj-body [data-act="pjmet"][data-v="rapido"]');}],
        ['prefabricados','#pj-body',async()=>{await clic('#pj-body [data-act="pjmet"][data-v=""]');await clic('#pj-body [data-act="pjmet"][data-v="prefab"]');}],
        ['subir de nivel','#pjmodal',async()=>{await clic('#pj-body [data-act="pjmet"][data-v=""]');await clic('#pj-body [data-act="pjcancel"]');location.hash='#personajes/l1';await wait(500);await clic('#pj-body [data-act="pjlevel"]');}],
        ['exportar','#pjmodal',async()=>{await clic('#pjmodal [data-act="pjclose"]');await clic('#pj-body [data-act="pjexport"]');}],
        ['statblock','#pjmodal',async()=>{await clic('#pjmodal [data-act="pjclose"]');await clic('#pj-body [data-act="pjstat"]');}],
        ['importar','#pjmodal',async()=>{await clic('#pjmodal [data-act="pjclose"]');await clic('[data-act="pjimport"]');}]];
      for(const [nombre,raiz,abre] of ESC){
        await abre();const R0=document.querySelector(raiz),dlg=R0.tagName==='DIALOG';
        if(dlg)ok(nombre+': el diálogo se abre como modal nativo',R0.open&&!R0.hidden&&R0.matches(':modal'));
        const h0=R0.innerHTML,c0=cssDe(R0),k0=ctlDe(R0);
        await interruptor('grimorio-ficha',true);
        ok(nombre+': encendido, el mismo HTML',R0.innerHTML===h0);
        ok(nombre+': encendido, los mismos controles (data-act, data-pj*, data-w)',ctlDe(R0)===k0);
        // D9: la lista es su propio libro (clases pl-, zona base cuero) y no depende del interruptor de la hoja; T2: el selector de método y el
        // constructor rápido tampoco (son el libro del creador, .cl-libro de libro-creador.css, que fija sus propios colores)
        if(!['lista','método de creación','constructor rápido'].includes(nombre))ok(nombre+': encendido, cambia la presentación',cssDe(R0)!==c0);
        if(dlg)ok(nombre+': encendido, el diálogo es de papel con textura',/svg/.test(getComputedStyle(R0.querySelector('.mbox')).backgroundImage));
        await tema();textos(nombre+' (oscuro)',R0);
        await interruptor('grimorio-ficha',false);
        ok(nombre+': apagado otra vez, el HTML y el CSS efectivo de antes',R0.innerHTML===h0&&cssDe(R0)===c0);
      }
      // encendido, el diálogo se cierra con su ✕ y con Esc («cancel», que la capa nativa traduce a hidden) y se vuelve a abrir igual
      {const d=document.getElementById('pjmodal');await interruptor('grimorio-ficha',true);
        await clic('#pjmodal [data-act="pjclose"]');ok('encendido: el ✕ cierra el diálogo',!d.open&&d.hidden);
        await clic('#pj-body [data-act="pjexport"]');ok('encendido: el diálogo se vuelve a abrir como modal',d.open&&!d.hidden&&d.matches(':modal'));
        d.dispatchEvent(new Event('cancel'));await wait(150);ok('encendido: Esc cierra el diálogo',d.hidden&&!d.open);
        await interruptor('grimorio-ficha',false);}
    }
    // ---- encargo D: borrón en un 20 natural y lacre en el descanso largo; solo con el Grimorio, la casilla de efectos y sin «menos
    // movimiento». Un 20 natural se fuerza con Math.random; sin efecto, el aviso queda igual que hoy, y con él, igual en cuanto se va
    {const T0=document.getElementById('toast'),rnd=Math.random,mm=window.matchMedia;
      const efectos=async on=>{const c=document.querySelector('#grbar .grbar-ef input');c.checked=on;c.dispatchEvent(new Event('change',{bubbles:true}));await wait(100);};   // encargo E6: el interruptor de la barra
      // siempre la iniciativa: con el libro la primera tirada de la hoja es la de la Fuerza (las características van antes que la franja)
      const tira=async(r)=>{Math.random=()=>r;try{body().querySelector('.pjsheet [data-roll="pjchk"][data-lbl="Iniciativa"]').click();}finally{Math.random=rnd;}await wait(30);};
      const fx=()=>document.querySelectorAll('.gr-efecto').length;
      if(document.getElementById('pjmodal').open)document.querySelector('#pjmodal [data-act="pjclose"]').click();
      location.hash='#personajes/l1';await wait(400);
      ok('efectos: el interruptor de la barra viene encendido de serie',document.querySelector('#grbar .grbar-ef input').checked&&PREFS.efectos!==false);
      await tira(.999);const txt0=T0.textContent,h0=T0.innerHTML,ov0=getComputedStyle(T0).overflow;
      ok('efectos: con el Grimorio apagado, un 20 natural no crea nada ('+txt0+')',!fx()&&/Natural 20/.test(txt0));
      await interruptor('grimorio-ficha',true);
      await tira(.999);const e=T0.querySelector('.gr-efecto.gr-borron'),cs=e&&getComputedStyle(e);
      ok('efectos: el 20 natural deja un borrón decorativo dentro del aviso (aria-hidden, vacío, sin clics)',!!e&&e.getAttribute('aria-hidden')==='true'&&e.textContent===''&&!e.children.length&&cs.pointerEvents==='none'&&cs.position==='absolute');
      ok('efectos: el texto del aviso no cambia y el aviso deja asomar el borrón',T0.textContent===txt0&&getComputedStyle(T0).overflow==='visible');
      ok('efectos: el borrón dura ≤ 700 ms y no se repite',!!cs&&cs.animationName==='gr-borron'&&parseFloat(cs.animationDuration)<=.7&&cs.animationIterationCount==='1');
      await wait(900);
      ok('efectos: el borrón se va solo y el aviso queda como sin efectos',!fx()&&T0.innerHTML===h0&&getComputedStyle(T0).overflow===ov0);
      await tira(0);ok('efectos: sin 20 natural no hay borrón',!fx()&&/\\(d20 1 /.test(T0.textContent));
      await efectos(false);ok('efectos: apagar el interruptor de la barra lo guarda en las preferencias',PREFS.efectos===false&&JSON.parse(Store.get('combat-prefs-v1')).efectos===false);
      await tira(.999);ok('efectos: con la casilla apagada no se crea nada',!fx()&&T0.innerHTML===h0);
      await efectos(true);
      window.matchMedia=q=>/reduced-motion/.test(q)?{matches:true,media:q,onchange:null,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:mm.call(window,q);
      try{await tira(.999);ok('efectos: con «menos movimiento» no se crea nada',!fx()&&T0.innerHTML===h0);}finally{window.matchMedia=mm;}
      // dos 20 seguidos: no se acumulan nodos (el aviso se reescribe y el segundo sustituye al primero)
      await tira(.999);await tira(.999);ok('efectos: dos 20 seguidos dejan un solo borrón',fx()===1);
      await wait(900);ok('efectos: y se va solo',!fx()&&T0.innerHTML===h0);
      // descanso largo (el botón pide confirmación: se da por confirmado)
      {const b=body().querySelector('[data-act="pjlong"]');b.dataset.armed='1';b.click();await wait(30);
        const l=T0.querySelector('.gr-efecto.gr-lacre'),lc=l&&getComputedStyle(l);
        ok('efectos: el descanso largo sella el aviso con lacre',!!l&&l.getAttribute('aria-hidden')==='true'&&l.textContent===''&&lc.pointerEvents==='none'&&lc.animationName==='gr-lacre'&&parseFloat(lc.animationDuration)<=.7&&T0.textContent==='Descanso largo terminado');
        await wait(900);ok('efectos: el lacre se va solo',!fx()&&T0.innerHTML==='Descanso largo terminado');
        if(document.getElementById('grv')){document.querySelector('#grv .grv-volver').click();await wait(300);}   // encargo G: con el Grimorio, las decisiones son una página del libro
        if(document.getElementById('pjmodal').open)document.querySelector('#pjmodal [data-act="pjclose"]').click();}
      await interruptor('grimorio-ficha',false);
      {const b=body().querySelector('[data-act="pjlong"]');b.dataset.armed='1';b.click();await wait(30);
        ok('efectos: con el Grimorio apagado, el descanso largo no crea nada',!fx()&&T0.innerHTML==='Descanso largo terminado');
        if(document.getElementById('pjmodal').open)document.querySelector('#pjmodal [data-act="pjclose"]').click();}
    }
    R.fin=true;
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

// encargo E: el libro en una ventana de escritorio (1280 × 800), con las siete pestañas del máster
const TAIL_LIBRO=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const body=()=>document.getElementById('pj-body'),H=document.documentElement,q=s=>body().querySelector(s),cs=(s,ps)=>getComputedStyle(q(s),ps||null);
  const fin=()=>document.getAnimations().forEach(a=>{if(a instanceof CSSTransition)a.finish();});
  // encargo E6: las zonas están siempre activas y sin casilla; el test las quita o pone en html[data-estilo] y repinta como hacía la casilla
  const interruptor=async(z,on)=>{const H=document.documentElement,zs=new Set((H.dataset.estilo||'').split(' ').filter(Boolean));if(on)zs.add(z);else zs.delete(z);if(zs.size)H.dataset.estilo=[...zs].join(' ');else delete H.dataset.estilo;if(z==='anillos'){try{render();}catch{}try{if(curView()==='personajes')pjRender();}catch{}}else if(z==='grimorio-ficha'){try{if(curView()==='personajes')pjRender();}catch{}}grEfectosPinta();await wait(250);fin();};
  const pestana=async k=>{const b=q('.pjtab[data-t="'+k+'"]');if(!b)throw new Error('no hay pestaña '+k);b.click();await wait(150);fin();};
  const controles=()=>[...body().querySelectorAll('*')].filter(el=>!el.closest('.grdesc')&&(el.id||[...el.attributes].some(a=>a.name==='data-act'||a.name.startsWith('data-pj'))))
    .map(el=>el.tagName+(el.id?'#'+el.id:'')+' '+[...el.attributes].filter(a=>a.name==='data-act'||a.name.startsWith('data-pj')||/^(data-t|data-id|data-lv|role|aria-selected|disabled)$/.test(a.name)).map(a=>a.name+'='+a.value).join(' ')+(el.getClientRects().length?' v':' o')).sort().join(',');
  const rgb=s=>{const m=/rgba?\\(([^)]*)\\)/.exec(s);return m?m[1].split(/[\\s,\\/]+/).filter(Boolean).map(Number):null;};
  const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]);};
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);
    // depende de la red (supabase-js del CDN) y puede abrirse más tarde, a mitad del flujo, dejando la página inerte: se vuelve a cerrar en el acto
    if(ac)new MutationObserver(()=>{if(!ac.hidden){ac.hidden=true;syncModalOpen();}}).observe(ac,{attributes:true,attributeFilter:['hidden']});
    ok('arranque: las seis zonas activas de serie y sin casillas de zona en Preferencias',document.documentElement.dataset.estilo==='grimorio-ficha grimorio-compendio grimorio-campana grimorio-diario mesa-arcana anillos grimorio-cronica'&&!document.querySelector('#prefmodal [data-pfestilo],#pf-estilo')&&!document.getElementById('pf-efectos')&&!!document.querySelector('#grbar .grbar-ef input'));
    delete document.documentElement.dataset.estilo;grEfectosPinta();   // el resto del flujo parte de «sin zonas», como antes de E6
    PREFS.efectos=false;   // desde 900 px el cambio de libro lleva su efecto (cierre y apertura, o el tope de 3,5 s con el tiempo virtual): el flujo va sin Efectos, con el cambio en el acto
    location.hash='#personajes/c1';await wait(500);
    {const s=document.getElementById('pj-rol');s.value='dm';s.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);}
    ok('ventana de escritorio ('+innerWidth+' px)',innerWidth>=1200);
    const T=pjTabs().map(x=>x[0]);ok('siete pestañas',T.length===7);
    const html0=body().innerHTML,ctl0={};for(const k of T){await pestana(k);ctl0[k]=controles();}await pestana('combate');
    await interruptor('grimorio-ficha',true);
    // dos páginas con lomo: la columna fija a la izquierda y la pestaña a la derecha, en la misma rejilla
    {const a=q('.pjres').getBoundingClientRect(),b=q('.pjmain').getBoundingClientRect();
      ok('libro: rejilla de dos páginas (izquierda la columna fija, derecha la pestaña)',cs('.pjhoja').display==='grid'&&cs('.pjlay').display==='contents'&&a.right<b.left&&Math.abs(a.top-b.top)<200&&cs('.pjres').position==='sticky');
      ok('libro: lomo con el cuero entre las páginas, filetes y filigranas',/gradient/.test(cs('.pjhoja','::before').backgroundImage)&&/svg/.test(cs('.pjhoja','::after').maskImage)&&cs('.pjhoja','::before').display!=='none');
      ok('libro: escuadras de metal en la cubierta y la costura de siempre',/radial-gradient/.test(cs('.pjsheet','::after').backgroundImage)&&cs('.pjrol','::before').borderTopStyle==='dashed');}
    // cintas: en vertical por el borde derecho, una por pestaña, la abierta sobresale; texto blanco ≥ 4,5:1 sobre la tela
    {const tabs=[...body().querySelectorAll('.pjtab')],nav=q('.pjtabs').getBoundingClientRect(),hoja=q('.pjhoja').getBoundingClientRect();
      ok('cintas: en columna, a la derecha de la página y fijas al bajar',cs('.pjtabs').flexDirection==='column'&&cs('.pjtabs').position==='sticky'&&nav.right>hoja.right);
      ok('cintas: ≥ 44 px de alto, letra ≥ 11 px, un color por pestaña',tabs.every(b=>b.getBoundingClientRect().height>=44&&parseFloat(getComputedStyle(b).fontSize)>=11)&&new Set(tabs.map(b=>getComputedStyle(b).backgroundColor)).size===tabs.length);
      ok('cintas: texto blanco ≥ 4,5:1 sobre cada tela',tabs.every(b=>ratio(rgb(getComputedStyle(b).color),rgb(getComputedStyle(b).backgroundColor))>=4.5));
      ok('cintas: la abierta sobresale',getComputedStyle(q('.pjtab[aria-selected="true"]')).translate!==getComputedStyle(q('.pjtab[aria-selected="false"]')).translate);
      ok('cintas: siguen siendo los mismos botones de pestaña',tabs.every(b=>b.tagName==='BUTTON'&&b.getAttribute('role')==='tab'&&b.dataset.act==='pjtab'&&b.tabIndex===0));}
    // página izquierda: anillo de PG y escudo de CA con los valores de la ficha; el número, la barra y la CA de la franja no se repiten
    {const f=pjGet(pjSel).f,p=q('.grpg-p');
      ok('anillo de PG con los valores de la ficha y su etiqueta',!!p&&p.value===f.hp&&p.max===Ficha.hpMax(f)&&p.getAttribute('aria-label')==='Puntos de vida'&&q('.grpg-c').getAttribute('aria-hidden')==='true'&&cs('.grvit').display!=='none');
      ok('escudo de CA con la CA de la ficha',q('.grca').getAttribute('aria-label')==='Clase de armadura '+pjCA(f).v&&q('.grca>b').textContent===String(pjCA(f).v));
      ok('sin duplicados: número, barra y CA de la franja escondidos',cs('.pjhpnum').display==='none'&&cs('.pjvida>.pjhp').display==='none'&&cs('.pjstrip>.pjst:first-child').display==='none');
      ok('huecos y recursos: cuenta «libres/total» en cada fila, solo para el lector de pantalla',[...body().querySelectorAll('.pjres .grcuenta')].map(e=>e.textContent).join(' ')==='3/4 2/2 1/2'
        &&[...body().querySelectorAll('.pjres .grcuenta')].every(e=>e.getBoundingClientRect().width<=1&&getComputedStyle(e).clip!=='auto'));
      // gemas pequeñas (retoque del Sr. Soto): círculo de 14 px con objetivo de 24 px, a la derecha de su rótulo y todas con el mismo borde derecho
      {const pips=[...body().querySelectorAll('.pjres .pips')],der=pips.map(p=>Math.round(p.lastElementChild.getBoundingClientRect().right)),g=body().querySelector('.pjres .pip');
        ok('gemas pequeñas, alineadas a la derecha y con objetivo de 24 px ('+der+')',pips.length>=3&&new Set(der).size===1&&g.getBoundingClientRect().width===14&&getComputedStyle(g,'::before').width==='24px'&&getComputedStyle(g,'::before').height==='24px'
          &&pips.every(p=>{const r=p.getBoundingClientRect(),l=(p.closest('.pjgr')||p.closest('li')).firstElementChild.getBoundingClientRect();return l.right<=r.left;}));}
      // sello «De campaña» arriba a la izquierda de la página, sin pisar la marca de la clase ni Inspiración (retoque del Sr. Soto)
      {const t=q('.pjorg>.pjtag'),r=t.getBoundingClientRect(),pg=q('.pjres').getBoundingClientRect(),fo=q('.pjid .pjfoto').getBoundingClientRect(),ins=q('.pjres .pjinsp').getBoundingClientRect();
        ok('sello «De campaña» arriba a la izquierda ('+[Math.round(r.left-pg.left),Math.round(r.top-pg.top),Math.round(r.right),Math.round(fo.left)]+')',t.textContent==='De campaña'&&t.classList.contains('grsello-camp')
          &&r.left-pg.left<60&&r.top-pg.top<50&&r.right+3<=fo.left&&r.right<ins.left&&parseFloat(getComputedStyle(t).fontSize)>=11);}
      // título del personaje (decisión del Sr. Soto): por defecto, el lema de la clase; el máster pone otro en Configuración DM y se ve en
      // su sitio; viaja en la ficha (tabla personajes) y no en «dmn:»; el jugador no lo cambia; «Restablecer» vuelve al lema
      {const lema=()=>getComputedStyle(q('.pjidtx'),'::after').content,s=()=>pjGet(pjSel),sh=()=>body().querySelector('.pjsheet'),deClase=()=>/Tomo del arcano/.test(getComputedStyle(sh()).getPropertyValue('--grl-lema'));   // (con 900 px de alto o menos el lema no se pinta: se mira su variable)
        ok('título: por defecto el lema de la clase ('+lema()+')',!q('.grtitulo')&&deClase()&&(innerHeight<=900||/Tomo del arcano/.test(lema())));
        await pestana('dm');const L=grPags(sh()),i=L.findIndex(x=>/Título del personaje/.test(x.querySelector('.grst').textContent));
        ok('título: página propia en Configuración DM',i>=0);grMuestra(sh(),i);await wait(100);
        const inp=q('.grsp.on input[data-pjf="titulo"]');ok('título: campo con el lema como ejemplo y «Restablecer» apagado sin título',!!inp&&inp.placeholder==='Tomo del arcano'&&+inp.maxLength===40&&q('.grsp.on [data-act="pjtitrst"]').disabled);
        inp.value='Archimaga <i>de</i> Luskan';inp.dispatchEvent(new Event('change',{bubbles:true}));await wait(300);
        ok('título: se muestra en lugar del lema, como texto',s().f.titulo==='Archimaga <i>de</i> Luskan'&&q('.grtitulo').textContent==='Archimaga <i>de</i> Luskan'&&!q('.grtitulo i')&&lema()==='none');
        const snap=scSnapshot();ok('título: viaja en la ficha (personajes) y no en las notas del máster (dmn:)',pjsPaquete(s().f).f.titulo===s().f.titulo&&!JSON.stringify(snap['dmn:'+pjSel]||{}).includes('Luskan'));
        const im=Ficha.importar(Ficha.exportar(s().f));ok('título: sobrevive a exportar e importar',im.ok&&im.f.titulo===s().f.titulo);
        const ej=Ficha.editar(s().f,'titulo','Otro',{rol:'jugador'}),cj=Ficha.cambiar(s().real,{...s().f,titulo:'Otro'},{rol:'jugador'},{});
        ok('título: el jugador no lo cambia ('+ej.error+', '+cj.error+')',!ej.ok&&ej.error==='solo_dm'&&!cj.ok&&cj.campo==='titulo');
        const j=grPags(sh()).findIndex(x=>/Título del personaje/.test(x.querySelector('.grst').textContent));grMuestra(sh(),j);await wait(100);
        q('.grsp.on [data-act="pjtitrst"]').click();await wait(300);ok('título: «Restablecer» vuelve al lema de la clase',s().f.titulo===''&&!q('.grtitulo')&&deClase()&&(innerHeight<=900||/Tomo del arcano/.test(lema())));
        await pestana('combate');}}
    // título de la página derecha: el nombre de la pestaña abierta
    for(const [k,n] of pjTabs()){await pestana(k);ok('título de la página y sin scroll horizontal: '+k,cs('.pjlay','::before').content.includes('"'+n+'"')&&document.documentElement.scrollWidth<=innerWidth);}
    // mismos controles que apagado en toda la hoja (encargo H: repartidos en páginas y pestañas; ya no se comparan pestaña por pestaña ni el
    // HTML: sin la cinta Hoja, los ids de las páginas, los data-pjdet de los plegables que pasan a ser páginas y lo que no se ve)
    // (sin repetidos: un control está dos veces, «v» y «o», si en alguna pestaña se ve y en otra no; con el libro, los de las páginas que no
    // son la primera nunca se ven al recorrer las cintas, y lo que se compara es qué controles hay, no cuántas veces se vieron)
    {const sinH=s=>[...new Set(s.split(',').filter(x=>!/data-pjdet=|data-act=pjtab data-t=hoja|^H3#grst-|data-pjf=titulo|data-act=pjtitrst/.test(x)).map(x=>x.replace(/ [vo]$/,'')))].sort().join(',');
      const ctl1=[];for(const k of pjTabs().map(x=>x[0])){await pestana(k);ctl1.push(controles());}await pestana('combate');
      const uno=L=>[...new Set(L.join(',').split(',').filter(Boolean))].sort().join(',');
      ok('mismos controles en toda la hoja',sinH(uno(ctl1))===sinH(uno(Object.values(ctl0))));}
    // encargo F1: libro de alto fijo con páginas que se desplazan por dentro, paginador, atajo del descanso largo y estilo de la clase
    // sin fotogramas (--dump-dom con tiempo virtual) el desplazamiento suave no avanza: se simula «menos movimiento», con el que el paginador
    // salta de página al instante (como lo verá quien lo tenga activado)
    {const mm=window.matchMedia;window.matchMedia=x=>/reduced-motion/.test(x)?{matches:true,media:x,onchange:null,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:mm.call(window,x);
    try{const h=q('.pjhoja').getBoundingClientRect(),r=q('.pjres'),pag=q('.grpag'),t=()=>q('.grpag-t').textContent,[ant,sig]=pag.querySelectorAll('.grpag-b');
      // encargo H: la página derecha ya no se desplaza (F1): se ve una sola página (.grsp.on) y cabe, salvo la excepción (data-grscroll)
      const sh=()=>body().querySelector('.pjsheet'),on=()=>grPags(sh()).filter(x=>x.classList.contains('on')),cu=()=>on()[0].querySelector(':scope>.grcu');
      const tecla=async k=>{cu().focus();cu().dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));await wait(200);};
      // con la cubierta común de los libros (libroMide), a 1280×800 sin interfaz el papel mide unos 414 px (antes, unos 520)
      ok('F1/H: el libro cabe en la ventana; la derecha no se desplaza, se ve una página y cabe',h.height>=400&&h.height<=innerHeight&&cs('.pjmain').overflowY==='hidden'&&cs('.pjres').overflowY==='auto'
        &&on().length===1&&(on()[0].hasAttribute('data-grscroll')||cu().scrollHeight<=cu().clientHeight+1)&&cu().getAttribute('role')==='region'&&!!document.getElementById(cu().getAttribute('aria-labelledby')));
      // encargo G: con 900 px de alto o menos, el lema se quita para que los recursos quepan sin desplazar la página (el rótulo «Hoja de personaje» ya no existe)
      {const bajo=innerHeight<=900,rot=cs('.pjidtx','::before').content,lem=cs('.pjidtx','::after').content;
      ok('F1: la hoja lleva su clase y su lema (o ninguno con poco alto), sin rótulo',body().querySelector('.pjsheet').dataset.clase==='mago'&&(rot==='none'||rot==='normal')&&(bajo?lem==='none':/Tomo del arcano/.test(lem)));}
      ok('F1/H: paginador accesible en la página 1 ('+t()+')',/^página 1 de [2-9]\d*$/.test(t())&&ant.getAttribute('aria-disabled')==='true'&&sig.getAttribute('aria-disabled')==='false'&&ant.getAttribute('aria-label')==='Página anterior'&&sig.getAttribute('aria-label')==='Página siguiente'&&cs('.grpag').display!=='none');
      ant.click();await wait(100);ok('H: «‹» en la primera página no hace nada',/^página 1 de/.test(t())&&grPagAct(sh())===0);
      sig.click();await wait(200);
      ok('H: «›» pasa a la página 2, la anuncia y la pone arriba ('+t()+' · '+q('.grpag-av').textContent+')',/^página 2 de/.test(t())&&grPagAct(sh())===1&&ant.getAttribute('aria-disabled')==='false'&&/^Página 2 de \\d+: \\S/.test(q('.grpag-av').textContent)&&cu().scrollTop===0);   // (dentro de una plantilla: \\d y \\S con la barra doble)
      // teclado, con el foco en el cuerpo de la página: ← y →, Fin e Inicio (y el foco pasa al cuerpo de la página nueva)
      await tecla('ArrowLeft');ok('H: ← vuelve a la página 1 con el foco en su cuerpo',/^página 1 de/.test(t())&&document.activeElement===cu());
      await tecla('End');ok('H: Fin va a la última («›» no disponible)',grPagAct(sh())===grPags(sh()).length-1&&sig.getAttribute('aria-disabled')==='true');
      await tecla('Home');ok('H: Inicio vuelve a la primera',grPagAct(sh())===0);
      // pulsar una cinta lleva siempre a la página 1 (decisión del Sr. Soto): otra pestaña, volver a esta y la cinta de la pestaña abierta
      sig.click();await wait(200);await pestana('rasgos');ok('H: otra cinta abre su página 1',/^página 1 de/.test(t()));
      await pestana('combate');ok('H: al volver a la cinta, la página 1 (no se recuerda la última)',/^página 1 de/.test(t()));
      sig.click();await wait(200);await pestana('combate');ok('H: la cinta de la pestaña abierta también lleva a la página 1',/^página 1 de/.test(t()));
      sig.click();await wait(200);
      // encargo H (retoque del Sr. Soto): sin el atajo grande del descanso largo; la página izquierda llega al pie y el «Largo» de siempre sigue
      {const rb=r.getBoundingClientRect(),hb=q('.pjhoja').getBoundingClientRect();
        ok('H: sin atajo al pie; la izquierda llega abajo y el «Largo» de la fila Descanso sigue',!q('.grdesc')&&rb.bottom>=hb.bottom-60&&!!q('.pjres .pjdesc [data-act="pjlong"]'));}
      // repintar la hoja (gastar un hueco, curar…) conserva la página
      pjRender();await wait(250);
      ok('F1/H: repintar la hoja conserva la página en la que estabas',/^página 2 de/.test(q('.grpag-t').textContent)&&grPagAct(sh())===1);
      grMuestra(sh(),0);await wait(100);}finally{window.matchMedia=mm;}}
    // con los anillos a la vez: un solo indicador de PG; en las filas, la cuenta del libro en vez del anillo pequeño (encargo G, retoque
    // del Sr. Soto: sin el círculo con la cuenta, como el prototipo; encargo H: la cuenta ya solo la lee el lector de pantalla, pero sigue ahí)
    {await interruptor('anillos',true);const v=s=>[...body().querySelectorAll(s)].filter(e=>e.checkVisibility()).length;
      ok('con los anillos: un solo indicador de PG y la cuenta sin anillo en las filas ('+[v('.grvit .grpg'),v('.pjvida .anillo.g'),v('.pjvida>.pjhp'),v('.pjres .anillo-grupo>.anillo'),v('.pjres .grcuenta')]+')',v('.grvit .grpg')===1&&v('.pjvida .anillo.g')===0&&v('.pjvida>.pjhp')===0&&v('.pjres .anillo-grupo>.anillo')===0&&v('.pjres .grcuenta')===3);
      await interruptor('anillos',false);}
    // la hoja PDF no cambia; gastar un hueco y hacer daño siguen funcionando y el libro los pinta
    {const f0=pjGet(pjSel).f,pdf=prtHoja(f0);await interruptor('grimorio-ficha',false);const pdf0=prtHoja(pjGet(pjSel).f);await interruptor('grimorio-ficha',true);
      ok('la hoja PDF es la misma con el libro',pdf===pdf0);
      q('.pjres .pip[data-act="pjslot"][data-lv="1"]:not(.off)').click();await wait(250);
      ok('gastar un hueco desde el libro',pjGet(pjSel).f.slotsUsados[0]===2&&q('.pjres .grcuenta').textContent==='2/4');
      document.getElementById('pj-amt').value=3;q('[data-act="pjdano"]').click();await wait(250);
      ok('el daño baja el anillo',q('.grpg-p').value===pjGet(pjSel).f.hp&&pjGet(pjSel).f.hp===7);}
    // encargo F2: efectos de página (la casilla de efectos viene marcada). A 1280 px el pase es el de libroPasa (js/vistas/libro-hoja.js): el
    // cambio se hace en el acto debajo de clones de #pj-body (hermanos tras él, inert y aria-hidden) y la mitad derecha del papel gira sobre el
    // lomo. Sin fotogramas (--dump-dom con tiempo virtual) el giro no avanza y los clones se quitan con el tope (LIBRO_TOPE, 3,5 s): se espera 4 s.
    // Por debajo de 900 px sigue la View Transition (gr-pasa), que se prueba fingiendo una ventana estrecha para el script (matchMedia)
    {const efectos=async on=>{const c=document.querySelector('#grbar .grbar-ef input');c.checked=on;c.dispatchEvent(new Event('change',{bubbles:true}));await wait(100);};   // encargo E6: el interruptor de la barra
      const vivas=()=>document.getAnimations().filter(a=>(a.effect&&a.effect.pseudoElement||'').startsWith('::view-transition')).length;
      const clones=()=>[...document.querySelectorAll('.libro-clon,.libro-sombra')];
      const pasando=()=>paginaTr!==null||clones().length>0||H.matches(':active-view-transition');
      const limpio=()=>paginaTr===null&&!clones().length&&!document.querySelector('#view-personajes [inert]')&&!body().style.clipPath&&!body().style.visibility&&!vivas();
      const corta=()=>{if(paginaTr)paginaTr.corta();};   // quita un pase en curso (el cambio ya está hecho): sin esperar 4 s al tope
      await efectos(true);   // el flujo va sin Efectos (arriba, para que el cambio de libro sea en el acto): aquí se encienden con la casilla de la barra
      corta();   // el último pase de las cintas de antes
      ok('F2: con el Grimorio y la casilla, html[data-grefectos]',H.hasAttribute('data-grefectos')&&grEfectosOn()&&libroPuedePasar()&&limpio());
      {const c=cs('.grpag','::after');ok('F2: esquina doblada decorativa en la página derecha',c.content==='""'&&c.pointerEvents==='none'&&c.position==='absolute');}
      // cinta: la hoja se levanta (la izquierda no cambia: un solo clon, la derecha vieja), el cambio ya está hecho debajo y el foco, en la cinta
      {const b=q('.pjtab[data-t="rasgos"]');b.focus();b.click();const cl=clones(),m=grMitades(),hp=q('.pjhoja').getBoundingClientRect(),r=body().getBoundingClientRect();
        ok('F2: al cambiar de cinta se pasa la página (libroPasa: clon de #pj-body tras él, inert y aria-hidden; sin View Transition)',paginaTr!==null&&!H.matches(':active-view-transition')&&cl.length===1
          &&cl[0].id==='pj-body'&&cl[0].classList.contains('libro-pag-hoja')&&cl[0].hasAttribute('inert')&&cl[0].getAttribute('aria-hidden')==='true'&&cl[0].previousElementSibling===body()&&document.getElementById('pj-body')===body()
          &&body().querySelector('.pjsheet').dataset.tab==='rasgos'&&document.activeElement===b);
        // gira la mitad derecha del papel (del lomo al borde derecho de .pjhoja, con el pie y la esquina); las cintas quedan fuera
        const cp=cl[0].style.clipPath,ins=cp.startsWith('inset(')?cp.slice(6).split(' ').slice(0,4).map(parseFloat):[];   // (sin barras invertidas: esto va dentro de una plantilla)
        ok('F2: la hoja que gira es la mitad derecha del papel, desde el lomo ('+ins+')',!!m&&ins.length===4&&Math.abs(r.left+ins[3]-m.der.left)<1&&Math.abs(r.top+ins[0]-hp.top)<1&&Math.abs(r.bottom-ins[2]-hp.bottom)<1
          &&Math.abs(m.der.right-hp.right)<1&&m.der.left>q('.pjres').getBoundingClientRect().right&&m.der.left<q('.pjmain').getBoundingClientRect().left&&q('.grpag').getBoundingClientRect().left>=m.der.left);
        await wait(400);ok('F2: el eje del giro, en el lomo',Math.abs(parseFloat(cl[0].style.transformOrigin)-(m.der.left-r.left))<1||!cl[0].isConnected);   // (el clon gira: su caja ya no es la del libro)
        await wait(4000);ok('F2: tras el pase, la pestaña nueva, el foco en su cinta y sin clones, recortes, inert ni paginaTr',limpio()&&body().querySelector('.pjsheet').dataset.tab==='rasgos'&&q('.pjtab[aria-selected="true"]').dataset.t==='rasgos'&&document.activeElement===q('.pjtab[data-t="rasgos"]')&&cs('.pjmain').viewTransitionName==='none'&&q('.pjmain').scrollTop===0);}
      // paginador (en Combate, que tiene varias páginas): también se pasa la página (la hoja se levanta) y el foco sigue en el botón
      {await pestana('combate');corta();const s=q('.grpag-b[data-grpag="1"]');s.focus();s.click();const lanzado=paginaTr!==null&&clones().length===1&&/^página 2 de/.test(q('.grpag-t').textContent);await wait(300);corta();
        ok('F2: «›» pasa la página con el giro y el foco sigue en él',lanzado&&limpio()&&/^página 2 de/.test(q('.grpag-t').textContent)&&document.activeElement===s);
        q('.pjmain').scrollTop=0;await pestana('combate');corta();}
      // una página del Grimorio (el descanso corto): abrir pasa hacia delante y «Volver a la hoja», hacia atrás; pjRender rehace #pj-body
      // debajo y los clones (fuera de él) siguen vivos hasta el tope
      {q('.pjres [data-act="pjshort"]').click();const a=paginaTr!==null&&clones().length>=1&&!!document.getElementById('grv');await wait(4000);
        ok('F2: abrir el descanso corto pasa la página y, al acabar, sin restos y el foco en su título',a&&limpio()&&document.activeElement===document.getElementById('grv-t'));
        q('.grv-volver').click();const v=paginaTr!==null&&clones().length>=1&&!q('#grv');await wait(300);corta();   // (los clones, detrás, aún llevan #grv)
        ok('F2: «Volver a la hoja» la pasa hacia atrás y no deja restos',v&&limpio()&&body().querySelector('.pjsheet').dataset.tab==='combate');}
      // respaldo: por debajo de 900 px (aquí, fingido para el script), la View Transition de siempre y ningún clon
      {const mm=window.matchMedia;window.matchMedia=x=>String(x).includes('min-width:900px')?{matches:false,media:x,onchange:null,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:mm.call(window,x);
        try{const b=q('.pjtab[data-t="rasgos"]');b.focus();b.click();const vt=H.matches(':active-view-transition')&&!clones().length&&paginaTr===null;await wait(1000);
          ok('F2: por debajo de 900 px, la View Transition gr-pasa (sin clones) y, al acabar, nada vivo',vt&&limpio()&&!H.matches(':active-view-transition')&&body().querySelector('.pjsheet').dataset.tab==='rasgos'&&document.activeElement===q('.pjtab[data-t="rasgos"]')&&cs('.pjmain').viewTransitionName==='none');}
        finally{window.matchMedia=mm;}
        await pestana('combate');corta();}
      // tinta y anillo: el número nuevo se escribe; el value es el nuevo desde el principio; al acabar, como sin efectos
      {const hp0=pjGet(pjSel).f.hp;document.getElementById('pj-amt').value=2;q('[data-act="pjdano"]').click();await wait(50);
        const e=q('.gr-escribe'),p=q('.grpg-p');
        ok('F2: el número de PG se escribe a tinta (sin cambiar el texto accesible)',!!e&&e.closest('.grpg-c')&&cs('.gr-escribe').animationName==='gr-escribir, gr-humedo'&&p.value===hp0-2&&p.getAttribute('aria-valuetext').startsWith((hp0-2)+' de'));
        await wait(1000);
        const h1=body().innerHTML;await efectos(false);pjRender();await wait(150);
        ok('F2: al acabar, la hoja es la misma que con los efectos apagados',!q('.gr-escribe')&&h1===body().innerHTML&&!H.hasAttribute('data-grefectos'));
        // sin efectos: la cinta cambia en el acto, sin pase
        q('.pjtab[data-t="rasgos"]').click();ok('F2: sin la casilla, la cinta cambia en el acto y sin pase',!pasando()&&body().querySelector('.pjsheet').dataset.tab==='rasgos');
        await pestana('combate');await efectos(true);document.getElementById('pj-amt').value=2;q('[data-act="pjcura"]').click();await wait(1000);}
      // diálogo del personaje: entra con su animación (solo al abrir) y se cierra con su ✕
      {q('[data-act="pjexport"]').click();await wait(30);const d=document.getElementById('pjmodal'),an=document.getAnimations().filter(a=>/^gr-dlg/.test(a.animationName||''));
        ok('F2: el diálogo entra con su animación (≤ 800 ms, una vez)',d.open&&an.length===2&&an.every(a=>a.effect.getTiming().duration<=800&&a.effect.getTiming().iterations===1));
        an.forEach(a=>a.finish());document.querySelector('#pjmodal [data-act="pjclose"]').click();await wait(150);ok('F2: el diálogo se cierra con su ✕',!d.open&&d.hidden);}
      // «menos movimiento»: ni pase ni tinta
      {const mm=window.matchMedia;window.matchMedia=x=>/reduced-motion/.test(x)?{matches:true,media:x,onchange:null,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:mm.call(window,x);
        try{q('.pjtab[data-t="rasgos"]').click();ok('F2: con «menos movimiento», la cinta cambia en el acto y sin pase',!pasando()&&body().querySelector('.pjsheet').dataset.tab==='rasgos');
          await pestana('combate');document.getElementById('pj-amt').value=1;q('[data-act="pjdano"]').click();await wait(50);
          ok('F2: con «menos movimiento», el número no se escribe',!q('.gr-escribe'));
          q('[data-act="pjcura"]').click();await wait(100);}finally{window.matchMedia=mm;}}}
    // apagar: la hoja de siempre (para comparar, sin el hueco gastado ni el daño, se vuelve a pintar el HTML de antes con los datos de ahora)
    {await interruptor('grimorio-ficha',false);const c=body().innerHTML;pjRender();await wait(150);
      ok('apagado otra vez: sin anillo, escudo ni cuenta, y la rejilla de siempre',!q('.grvit')&&!q('.grcuenta')&&c===body().innerHTML&&cs('.pjlay').display==='grid'&&cs('.pjtabs').clipPath!=='none');}
    R.fin=true;
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

// encargo G: el mismo recorrido (subir de nivel, descanso largo con sus decisiones y descanso corto con un dado) con el Grimorio apagado (el
// diálogo y el panel de siempre) y encendido (la página del libro), desde la misma ficha: mismo HTML en la ventana, mismos controles y la
// misma ficha al final. Encendido, además: ningún <dialog> abierto, foco en el título, cancelar y Esc no cambian nada y vuelven a la
// pestaña con el foco en el control que la abrió, la cinta pide descartar la subida a medias y la página izquierda sigue viva.
const TAIL_G=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const body=()=>document.getElementById('pj-body'),q=s=>body().querySelector(s);
  // encargo E6: las zonas están siempre activas y sin casilla; el test las quita o pone en html[data-estilo] y repinta como hacía la casilla
  const interruptor=async(z,on)=>{const H=document.documentElement,zs=new Set((H.dataset.estilo||'').split(' ').filter(Boolean));if(on)zs.add(z);else zs.delete(z);if(zs.size)H.dataset.estilo=[...zs].join(' ');else delete H.dataset.estilo;if(z==='anillos'){try{render();}catch{}try{if(curView()==='personajes')pjRender();}catch{}}else if(z==='grimorio-ficha'){try{if(curView()==='personajes')pjRender();}catch{}}grEfectosPinta();await wait(250);};
  const abiertos=()=>[...document.querySelectorAll('dialog')].filter(d=>d.open).map(d=>d.id||d.className).join();
  const norm=f=>{const x=v=>Array.isArray(v)?v.map(x):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>!['t','id','r','por'].includes(k)).map(k=>[k,x(v[k])])):v;return JSON.stringify(x(f));};
  const ficha=()=>norm(pjGet(pjSel).f);
  // (#grv se busca dentro de #pj-body: desde 900 px, el pase de página deja un rato detrás clones de #pj-body con la página que se cerró)
  const cont=()=>q('#grv-body')||document.getElementById('pjm-body');
  const cambia=(el,v)=>{if(el.type==='checkbox'||el.type==='radio')el.checked=v;else el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));};
  const ctl=r=>[...r.querySelectorAll('*')].filter(e=>e.id||[...e.attributes].some(a=>a.name==='data-act'||a.name.startsWith('data-pj'))).map(e=>e.tagName+(e.id?'#'+e.id:'')+[...e.attributes].filter(a=>a.name==='data-act'||a.name.startsWith('data-pj')).map(a=>' '+a.name+'='+a.value).join('')).join(',');
  const rellena=async()=>{for(let i=0;i<40;i++){const c=cont(),go=c.querySelector('[data-act="pjlvgo"]');if(go&&!go.disabled)return true;let h=false;
    for(const s of c.querySelectorAll('select[data-pjl="sub"],select[data-pjleleg],select[data-pjlpick],select[data-pjl="dote"]'))if(!s.value&&s.options.length>1){cambia(s,s.options[1].value);h=true;break;}
    if(!h)for(const inp of c.querySelectorAll('input[data-pjlpick]'))if(!inp.value){const dl=document.getElementById(inp.getAttribute('list')),us=[...c.querySelectorAll('input[data-pjlpick]')].map(x=>x.value),o=dl&&[...dl.options].map(o=>o.value).find(v=>!us.includes(v));if(o){cambia(inp,o);h=true;break;}}
    if(!h)for(const cb of c.querySelectorAll('input[data-pjlchk]:not(:checked):not(:disabled)')){cambia(cb,true);h=true;break;}
    if(!h)return false;await wait(30);}return false;};
  const cierra=async()=>{for(let i=0;i<3;i++){const b=q('#grv .grv-volver')||(document.getElementById('pjmodal').open&&document.querySelector('#pjmodal [data-act="pjclose"]'));if(!b)break;b.click();await wait(300);}};
  const recorrido=async()=>{const o={html:[],ctl:[]};
    q('.pjdesc~.pjacc [data-act="pjlevel"],[data-act="pjlevel"]').click();await wait(400);
    o.abre=q('#grv')?'pagina':abiertos();o.html.push(cont().innerHTML);o.ctl.push(ctl(cont()));
    o.lleno=await rellena();o.html.push(cont().innerHTML);cont().querySelector('[data-act="pjlvgo"]').click();await wait(500);await cierra();
    const L=q('.pjdesc [data-act="pjlong"]');L.dataset.armed='1';L.click();await wait(500);
    o.largo=q('#grv')?'pagina':abiertos();if(o.largo){o.html.push(cont().innerHTML);o.ctl.push(ctl(cont()));const cb=cont().querySelector('input[data-pjspprep]:not(:checked)');if(cb){cambia(cb,true);await wait(200);}o.html.push(cont().innerHTML);}
    await cierra();
    q('.pjdesc [data-act="pjshort"]').click();await wait(400);const raiz=q('#grv-body')||q('.pjres');o.corto=q('#grv')?'pagina':raiz.querySelector('[data-act="pjshortdone"]')?'panel':'';
    o.html.push(raiz.querySelector('[data-act="pjshortdone"]').closest('.pjbox').outerHTML);
    const c0=Object.keys(Ficha.dg(pjGet(pjSel).f))[0],d=document.getElementById('pjd-'+c0);if(d){d.value=3;document.querySelector('[data-act="pjdado"][data-c="'+c0+'"]').click();await wait(300);}
    document.querySelector('[data-act="pjshortdone"]').click();await wait(500);await cierra();
    o.f=ficha();return o;};
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);
    // depende de la red (supabase-js del CDN) y puede abrirse más tarde, a mitad del flujo, dejando la página inerte: se vuelve a cerrar en el acto
    if(ac)new MutationObserver(()=>{if(!ac.hidden){ac.hidden=true;syncModalOpen();}}).observe(ac,{attributes:true,attributeFilter:['hidden']});
    ok('arranque: las seis zonas activas de serie y sin casillas de zona en Preferencias',document.documentElement.dataset.estilo==='grimorio-ficha grimorio-compendio grimorio-campana grimorio-diario mesa-arcana anillos grimorio-cronica'&&!document.querySelector('#prefmodal [data-pfestilo],#pf-estilo')&&!document.getElementById('pf-efectos')&&!!document.querySelector('#grbar .grbar-ef input'));
    delete document.documentElement.dataset.estilo;grEfectosPinta();   // el resto del flujo parte de «sin zonas», como antes de E6
    PREFS.efectos=false;   // desde 900 px el cambio de libro lleva su efecto (cierre y apertura, o el tope de 3,5 s con el tiempo virtual): el flujo va sin Efectos, con el cambio en el acto
    location.hash='#personajes/l1';await wait(500);
    const sPJ=JSON.stringify(PJ);
    const A=await recorrido();
    ok('apagado: la subida es el diálogo de siempre, el descanso corto el panel de la columna',A.abre==='pjmodal'&&A.corto==='panel'&&A.lleno);
    PJ.splice(0,PJ.length,...JSON.parse(sPJ).map(Ficha.norm));pjSave();   // en su sitio: PJ es del módulo (no se reasigna desde fuera)
    pjRender();await wait(200);
    await interruptor('grimorio-ficha',true);
    const B=await recorrido();
    ok('encendido: la subida, las decisiones y el descanso corto son páginas del libro, sin <dialog>',B.abre==='pagina'&&B.corto==='pagina'&&(!A.largo||B.largo==='pagina')&&B.lleno);
    ok('encendido: el mismo HTML que en el diálogo y en el panel',B.html.length===A.html.length&&B.html.every((h,i)=>h===A.html[i]));
    ok('encendido: los mismos controles',B.ctl.join('|')===A.ctl.join('|'));
    ok('encendido: la misma ficha al final',B.f===A.f);
    // abrir desde Rasgos: foco en el título; la izquierda sigue viva; la cinta pide descartar; Esc y cancelar no cambian nada
    q('.pjtab[data-t="rasgos"]').click();await wait(300);
    const f0=ficha(),lv=q('[data-act="pjlevel"]');
    if(lv){lv.focus();lv.click();await wait(400);
      ok('nivel: región con su título y el foco en él, sin diálogos ni contenido en el diálogo ('+[!!q('#grv'),document.activeElement.id,abiertos(),document.getElementById('pjm-body').innerHTML.length,!!q('.pjmain .pjpan')]+')',!!q('#grv')&&q('#grv').getAttribute('role')==='region'&&document.activeElement.id==='grv-t'&&!abiertos()&&document.getElementById('pjm-body').innerHTML===''&&!q('.pjmain .pjpan'));
      q('.pjtab[data-t="notas"]').click();await wait(200);const pide=document.querySelector('dialog.ask[open]');
      ok('nivel: la cinta pregunta «¿Descartar los cambios?»',!!pide&&/Descartar los cambios/.test(pide.textContent));
      if(pide){pide.querySelector('.btn.ghost').click();await wait(300);}
      ok('nivel: «Seguir aquí» se queda en la página',!!q('#grv')&&pjTab==='rasgos');
      document.getElementById('grv-t').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await wait(400);
      ok('nivel: Esc vuelve a Rasgos sin cambiar nada y con el foco en «Subir de nivel»',!q('#grv')&&pjTab==='rasgos'&&ficha()===f0&&document.activeElement.dataset.act==='pjlevel');
      q('[data-act="pjlevel"]').click();await wait(400);q('#grv-body [data-act="pjclose"]').click();await wait(400);
      ok('nivel: «Cancelar» igual',!q('#grv')&&pjTab==='rasgos'&&ficha()===f0&&document.activeElement.dataset.act==='pjlevel');}
    else ok('hay «Subir de nivel» para la segunda prueba',false);
    q('.pjdesc [data-act="pjshort"]').click();await wait(400);
    const hp=pjGet(pjSel).f.hp;document.getElementById('pj-amt').value=1;q('[data-act="pjdano"]').click();await wait(300);
    ok('corto: la página izquierda sigue viva mientras la página está abierta',pjGet(pjSel).f.hp===hp-1&&!!q('#grv'));
    q('#grv [data-act="pjshortcancel"]').click();await wait(400);
    ok('corto: cancelar vuelve a la pestaña',!q('#grv')&&pjRest===null&&pjTab==='rasgos');
    ok('otros diálogos siguen siendo diálogos (exportar)',(q('[data-act="pjexport"]').click(),document.getElementById('pjmodal').open&&!q('#grv')));
    document.querySelector('#pjmodal [data-act="pjclose"]').click();
    ok('sin scroll horizontal',document.documentElement.scrollWidth<=innerWidth);
    R.fin=true;
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__grimorio-ficha.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    if(u==='/__grimorio-libro.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL_LIBRO));}
    if(u==='/__grimorio-pagina.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL_G));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('Grimorio de la ficha: apagado no cambia nada; encendido, mismos controles, cuero y pestañas, y contraste ≥ 4,5:1',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-grf-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__grimorio-ficha.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    // el flujo llegó al final (marca explícita) y no se saltó bloques: el mínimo queda muy por debajo de las ~85 que hace
    assert.ok(R.fin===true,'el flujo se quedó a medias ('+R.c.length+' comprobaciones)');
    assert.ok(R.c.length>=50,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});

testNav('Grimorio de la ficha (encargo E): en escritorio la hoja es un libro de dos páginas con cintas, anillo de PG y escudo de CA, con los mismos controles',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-grl-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--window-size=1280,800',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__grimorio-libro.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.fin===true&&R.c.length>=30,'el flujo se quedó a medias ('+R.c.length+' comprobaciones)');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});

testNav('Grimorio de la ficha (encargo G): descansos y subida de nivel como página del libro, con el mismo resultado que el diálogo',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-grg-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--window-size=1280,800',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__grimorio-pagina.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.fin===true&&R.c.length>=12,'el flujo se quedó a medias ('+R.c.length+' comprobaciones)');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
