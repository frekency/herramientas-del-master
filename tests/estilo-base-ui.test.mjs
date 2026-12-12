// Estilo base único «carta, cuero y papel» (capas 1, 2 y 3 de la migración): html[data-base="cuero"] se pone siempre en el arranque,
// sin interruptor. La carta de cartógrafo (#fondo, antes una mesa de madera) es el fondo de todas las páginas, el cuero enmarca (placa de
// la barra, barra fija del combate en el móvil, diálogos y bloqueo) y el contenido va sobre papel opaco. Las variables --base-* son el
// único sitio donde se cambian los colores de la carta, el cuero y el papel (el dibujo de la carta, en FondoMapa: tests/fondo-mapa.test.mjs). Tema oscuro único (papel envejecido oscuro y tinta clara); impreso, tinta oscura sobre papel claro.
// Todo lo decorativo va en @media screen: la impresión no cambia. La barra conserva todas sus funciones (mismos ids, data-act y rutas).
// Estático, más un flujo en Edge/Chrome (variable BROWSER para otro; si no hay ninguno, esa parte se salta).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,PAGE,SCRIPTS,testNav} from './lib.mjs';

const ARRANQUE=SCRIPTS.find(s=>s.includes("dataset.skin='limpio'"));
function arranca(prefs,tema){
  const m=new Map();if(prefs!==undefined)m.set('combat-prefs-v1',JSON.stringify(prefs));if(tema)m.set('combat-theme',tema);
  const html={dataset:{},lang:'',classList:{contains:()=>false}};
  new Function('Store','document',ARRANQUE)({get:k=>m.has(k)?m.get(k):null},{documentElement:html});
  return html.dataset;
}
const CSS=[...PAGE.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
const partes=sel=>{const o=[];let d=0,a='';for(const ch of sel){if(ch==='(')d++;if(ch===')')d--;if(ch===','&&!d){o.push(a);a='';}else a+=ch;}o.push(a);return o.map(x=>x.trim()).filter(Boolean);};   // las comas de :is(…) no separan selectores
const REGLAS=[...CSS.matchAll(/([^{}]*)\{([^{}]*)\}/g)];
// bloques @media (cuerpo entero, con llaves anidadas)
function bloques(re){const o=[];for(const m of CSS.matchAll(re)){let i=m.index+m[0].length,d=1;const ini=i;while(i<CSS.length&&d){if(CSS[i]==='{')d++;else if(CSS[i]==='}')d--;i++;}o.push(CSS.slice(ini,i-1));}return o;}

test('el arranque pone siempre html[data-base="cuero"], con o sin preferencias, y no lee la preferencia antigua del tema',()=>{
  assert.ok(ARRANQUE,'no se encuentra el script de arranque');
  assert.equal(arranca().base,'cuero');
  assert.equal(arranca({estilo:['mesa-arcana']}).base,'cuero');
  // el tema es oscuro y único: una clave «combat-theme» que quede en el almacenamiento no se lee ni pone atributo de tema
  for(const t of ['light','dark',''])assert.equal(arranca({},t).theme,undefined,'el arranque pone data-theme con combat-theme='+t);
  assert.equal(arranca({},'light').base,'cuero');
  assert.ok(!ARRANQUE.includes('combat-theme'),'el arranque lee combat-theme');
  assert.ok(!/data-pfestilo="(base|cuero|limpio)"/.test(PAGE),'el estilo base no tiene casilla ni interruptor');
});

test('las variables aisladas de carta, cuero y papel existen, con los valores oscuros como únicos (sin variantes por tema)',()=>{
  const claro=REGLAS.find(([,s,b])=>s.trim()==='html[data-base="cuero"]'&&/--base-mesa:/.test(b));
  assert.ok(claro,'falta el bloque de variables --base-*');
  for(const v of ['mesa','carta','cuero','cuero-2','costura','piel','crema','crema-suave','foco-cuero','velo','papel','papel-claro','papel-2','linea','tinta','tinta-suave'])
    assert.ok(new RegExp('--base-'+v+':').test(claro[2]),'falta --base-'+v);
  // papel envejecido oscuro con tinta clara, el mar oscuro de la carta y el color medio de la mesa antigua (respaldo y theme-color), sin condiciones
  for(const [v,c] of [['mesa','#251c19'],['carta','#1b2628'],['papel','#211c16'],['papel-claro','#29231c'],['papel-2','#352d24'],['linea','#4a3f32'],['tinta','#efe6d3'],['tinta-suave','#bfb39d']])
    assert.ok(new RegExp('--base-'+v+':\\s*'+c+'\\s*;').test(claro[2]),'--base-'+v+' no es el oscuro '+c);
  assert.ok(!REGLAS.some(([s,,b])=>/data-theme/.test(s)),'quedan reglas que dependen de data-theme');
  // el Grimorio toma el fondo y el cuero de las variables base (un solo sitio para cambiarlos)
  for(const t of ['gr-mesa','gr-piel','gr-cuero','gr-cuero-2','gr-costura','gr-crema'])assert.ok(new RegExp('--'+t+':var\\(--base-').test(claro[2]),'--'+t+' no sale de --base-*');
});

// La mesa de madera se sustituyó por la carta de cartógrafo (#fondo): nada pinta ya la madera (la foto --base-madera-img, si sigue
// definida, no la lee nadie) y lo que la usaba toma el mar de la carta o deja ver la carta
test('la carta es el fondo de todas las páginas: nada pinta la madera y lo que la usaba toma el mar de la carta',()=>{
  for(const v of ['--base-madera','--base-madera-img','--base-madera-veta','--gr-madera'])
    assert.ok(!new RegExp('var\\('+v+'[,)]').test(PAGE),'alguien lee '+v);
  assert.ok(!/--gr-madera:/.test(CSS),'queda el alias --gr-madera');
  assert.ok(!/feTurbulence[^"]*baseFrequency='\.004 \.16'/.test(PAGE),'queda la veta de madera generada por SVG');
  const pant=bloques(/@media screen[^{]*\{/g).join('\n');
  for(const s of ['html[data-base="cuero"]{background:var(--base-carta)}','html[data-base="cuero"] body::before{background:var(--base-carta)}'])assert.ok(pant.includes(s),'falta en @media screen: '+s);
  // la barra fija y el bloqueo: opacos, con el mar de la carta (sin la madera fija a la ventana)
  const bar=REGLAS.find(([,s])=>s.trim()==='html[data-base="cuero"]:root .bar');
  assert.ok(bar&&/var\(--base-carta\)/.test(bar[2])&&!/attachment/.test(bar[2]),'la barra fija no lleva el mar de la carta');
  const lk=REGLAS.find(([,s])=>s.trim()==='html[data-base="cuero"] #lockscr');
  assert.ok(lk&&/var\(--base-carta\)/.test(lk[2]),'el bloqueo no tapa con el mar de la carta');
  // la ficha a pantalla completa deja ver la carta (el resto de la página está oculto)
  assert.match(CSS,/html\.ficha-max #view-personajes\.vpage\{[^}]*background:none;/,'la ficha a pantalla completa no deja ver la carta');
});

test('los tokens de la app pasan a papel y tinta solo en pantalla, por encima de los de «limpio» (también en oscuro)',()=>{
  const pant=bloques(/@media screen\s*\{/g).join('\n');
  const r=[...pant.matchAll(/([^{}]*)\{([^{}]*)\}/g)].find(([,s])=>s.trim()==='html[data-base="cuero"][data-skin]:root');
  assert.ok(r,'falta la regla que remapea los tokens de la app');
  for(const [t,v] of [['bg','papel'],['surface','papel-claro'],['surface-2','papel-2'],['line','linea'],['fg','tinta'],['muted','tinta-suave']])
    assert.ok(new RegExp('--'+t+':var\\(--base-'+v+'\\)').test(r[2]),'--'+t+' no sale de --base-'+v);
});

test('todo el CSS del estilo base cuelga de html[data-base="cuero"], sin !important, y @media print no lo toca',()=>{
  const base=REGLAS.filter(([,s,b])=>/data-base|--base-/.test(s+b));
  assert.ok(base.length>=60,'faltan reglas del estilo base');
  for(const [,sel,b] of base){
    const soloTokens=/^\s*(--[\w-]+\s*:[^;]*;?\s*)+$/.test(b)&&!/--base-/.test(b);   // los tokens --gr-* se comparten con las zonas del Grimorio
    // los libros de campaña y del compendio (en su zona) y la ficha a pantalla completa (html.ficha-max) solo leen madera, cuero y latón de
    // --base-*: no los definen ni dependen de data-base (salvo el libro, que puede teñir el cuero de sus diálogos con su paleta: --base-x:var(--gc-…|--gk-…))
    const zona=(/^html\[data-estilo~="grimorio-(campana|compendio)"\]/.exec(sel.trim())||[])[1],pal=zona==='campana'?'gc':'gk';
    const soloLee=!/data-base/.test(sel)&&[...b.matchAll(/--base-[\w-]+\s*:([^;]*)/g)].every(m=>zona&&new RegExp('^\\s*var\\(--'+pal+'-[\\w-]+\\)\\s*$').test(m[1]));
    // también vale el ámbito con especificidad cero, «:where(html[data-base="cuero"]…)» (redes de seguridad que no deben ganar a nada)
    for(const s of partes(sel))if(!(soloTokens&&/^html\[data-estilo~="grimorio-(ficha|compendio|campana)"\]/.test(s))&&!(soloLee&&/^(html\[data-estilo~="grimorio-(compendio|campana)"\]|html\.ficha-max )/.test(s)))assert.match(s,/^(html\[data-base="cuero"\]|:where\(html\[data-base="cuero"\][ )])/,'selector fuera de ámbito: '+s);
    assert.ok(!/!important/.test(b),'sin !important: '+sel.trim().slice(0,90));
  }
  // en @media print, lo único del estilo base que se permite es ocultar sus capas de pantalla (p. ej. las de la vida de la portada)
  for(const p of bloques(/@media print\s*\{/g))for(const [r,,b] of p.matchAll(/([^{}]*)\{([^{}]*)\}/g))
    if(/data-base|--base-/.test(r))assert.ok(/^\s*display:\s*none\s*;?\s*$/.test(b),'una regla del estilo base en @media print: '+r.trim().slice(0,120));
  // lo que pinta (fondo, hojas de papel, placa, diálogos) va en @media screen; fuera solo hay variables y lo que se oculta al imprimir
  const pant=bloques(/@media screen[^{]*\{/g).join('\n');
  for(const s of ['html[data-base="cuero"]{background:','.vpage:not(#view-inicio)','.mbox::after','#lockscr .lkbox{','.bar-in::after'])assert.ok(pant.includes(s),'no está en @media screen: '+s);
});

test('la barra conserva sus ids, data-act y rutas (máster y jugador), con «Inicio» (la marca) y el título de la vista, sin botón de tema',()=>{
  const bar=PAGE.match(/<header class="bar">[\s\S]*?<\/header>/)[0],nav=PAGE.match(/<nav class="pagenav"[\s\S]*?<\/nav>/)[0];
  const ids=h=>[...h.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]),acts=h=>[...h.matchAll(/data-act="([^"]+)"/g)].map(m=>m[1]),hrefs=h=>[...h.matchAll(/<a [^>]*href="(#[^"]*)"/g)].map(m=>m[1]);
  // histbtn / histopen: el historial de tiradas (#histmodal), añadido con la bandeja de dados
  assert.deepEqual(ids(bar),['brand','bar-tit','round','turn','total','nowlbl','who','nx','lastroll','camp','view','cfgbtn','histbtn','prev','next','endbtn','undo','gosheet']);
  assert.deepEqual(acts(bar),['openparty','openbest','openpal','histopen','end','gosheet']);
  // la pantalla completa (#pant-comp) ya no va en la barra: es un botón flotante, encima del historial (#histfab), fuera de la cabecera
  assert.deepEqual(ids(nav),['nav-pjb','nav-cbpill','nav-rv','acct-btn']);
  assert.ok(!/id="pant-comp"/.test(bar)&&/<button type="button" class="histfab pantcomp" id="pant-comp"/.test(PAGE),'#pant-comp es el botón flotante, fuera de la barra');
  assert.deepEqual(acts(nav),['gocombate','acopen','navtoggle']);
  assert.deepEqual(hrefs(nav),['#campana','#personajes','#compendio','#utilidades','#combate','#mesa','#referencia','#homebrew','#compendio/tablas','#modulos','#revision']);   // D8: Tablas enlaza su libro del compendio
  // sin menú «Más» (en ningún tamaño): el modo seguro, el bloqueo y la versión (Novedades) pasan a Preferencias; las copias, a la cuenta
  assert.ok(!/navmore/.test(PAGE),'quedan restos del menú «Más» (navmore)');
  const pref=PAGE.match(/<dialog class="modal" id="prefmodal"[\s\S]*?<\/dialog>/)[0];
  assert.deepEqual(acts(pref).filter(a=>a==='safetoggle'||a==='lock'),['safetoggle','lock'],'modo seguro y bloquear, en Preferencias');
  assert.ok(/id="safe-btn"/.test(pref)&&/id="lock-btn"/.test(pref)&&/class="navver"/.test(pref),'#safe-btn, #lock-btn y la versión, dentro de #prefmodal');
  assert.ok(!/id="lk-ya"/.test(PAGE),'«Bloquear ahora» es el mismo #lock-btn (sin botón repetido)');
  assert.ok(/data-pane="me"[\s\S]*?data-act="openio"[\s\S]*?<\/div>/.test(PAGE.match(/<dialog class="modal" id="acctmodal"[\s\S]*?<\/dialog>/)[0]),'Copias de seguridad en Mi cuenta');
  // en el móvil la píldora del combate se cambia por un punto en el icono de Campaña
  assert.ok(/<a href="#campana" class="main"[^>]*>[^]*?<span class="navdot noi18n" hidden><\/span><\/a>/.test(nav),'falta el punto del combate en Campaña');
  assert.ok(/e\.textContent='Inicio'/.test(PAGE)&&!/'Estantería'/.test(PAGE),'la píldora se llama «Inicio»');
  // T4 (opción B): la marca es «Inicio» (enlace a la portada) y le sigue el título de la vista, que pinta showView
  assert.ok(/<h1 class="brand"><a href="#inicio" id="brand"[^>]*>Inicio<\/a><\/h1>\s*<span class="bar-tit" id="bar-tit"><\/span>/.test(bar),'la marca es «Inicio» y le sigue #bar-tit');
  assert.ok(/document\.body\.classList\.toggle\('en-portada',v2==='inicio'&&!sinPj\)/.test(PAGE),'showView pone body.en-portada en la portada');
  // T4: el aviso «sin módulos» ya no flota bajo la cabecera: va en el libro, tras la nota «Hoy», y la franja #hs-nomods no se ve en la portada
  assert.ok(/catHoyHTML\(jug\)\+catNoModsHTML\(jug\)/.test(PAGE)&&/#view-inicio > #hs-nomods\{display:none\}/.test(PAGE),'el aviso sin módulos va en el libro de la portada');
  assert.ok(/const JUG_NO=\['combate','encuentros','mesa','tablas','modulos','revision','cambios-jugadores'\]/.test(PAGE),'el jugador sigue sin combate, mesa, tablas, módulos, revisión ni cambios de jugadores');
  assert.ok(!/grbar-tema|grOscuro|Tema oscuro/.test(PAGE),'queda el botón «Tema oscuro» de la placa');
  assert.ok(/class="grbar-ef"/.test(PAGE),'falta el interruptor «Efectos» de la placa');
  // la píldora del combate no es para el jugador
  assert.ok(/function navCombat\(\)\{[^\n]*&&!esJug\(\)/.test(PAGE),'navCombat no comprueba esJug()');
});

test('la app de escritorio no tiene barra lateral: la cabecera y las secciones son las de la web, bajo su barra de título',()=>{
  for(const r of [/--sbw/,/sb-min/,/sbcamp/,/app-sidebar/,/navsearch/,/__campLabel/,/:not\(\.app-escritorio\)\s*\.pagenav/])assert.doesNotMatch(PAGE,r,'quedan restos de la barra lateral: '+r);
  assert.match(PAGE,/html\.app-escritorio\{--tb:36px\}\nhtml\.app-escritorio body\{padding-top:var\(--tb\)\}/,'el cuerpo deja sitio solo a la barra de título');
  assert.match(PAGE,/html\.app-escritorio \.bar\{top:var\(--tb\)\}/,'la cabecera fija se pega bajo la barra de título');
  assert.doesNotMatch(PAGE,/html\.app-escritorio[^{]*\.bar\{display:none\}/,'la cabecera se oculta en la app fuera del combate');
  assert.match(PAGE,/function grBarraFila\(\)\{\n  const nav=[^\n]*\n  if\(!nav\|\|!br\|\|!window\.matchMedia\)return;/,'grBarraFila no debe saltarse la app de escritorio');
});

test('tema oscuro único: color-scheme dark, sin selector de tema, sin prefers-color-scheme ni data-theme',()=>{
  assert.ok(/<meta name="color-scheme" content="dark">/.test(PAGE),'el meta color-scheme no es «dark»');
  const raiz=REGLAS.find(([,s,b])=>s.trim()===':root'&&/--bg:/.test(b));
  assert.ok(raiz&&/color-scheme:\s*dark/.test(raiz[2]),':root no declara color-scheme: dark');
  assert.ok(/--bg:\s*#17181c/.test(raiz[2])&&/--fg:\s*#ebe7dc/.test(raiz[2]),'los tokens base de :root no son los oscuros');
  assert.ok(!/prefers-color-scheme/.test(PAGE),'queda algún prefers-color-scheme');
  assert.ok(!/data-theme|dataset\.theme/.test(PAGE),'queda data-theme');
  assert.ok(!/id="pf-theme"|#pf-theme/.test(PAGE),'queda el selector de tema de Preferencias');
  assert.ok(!/Store\.set\('combat-theme'/.test(PAGE),'se sigue guardando el tema');
  assert.equal([...PAGE.matchAll(/<meta name="theme-color"[^>]*>/g)].length,1,'un solo theme-color, sin media');
  const man=JSON.parse(readFileSync(path.join(ROOT,'manifest.webmanifest'),'utf8'));
  assert.equal(man.theme_color,'#251c19');assert.equal(man.background_color,'#251c19');
});

test('impreso, tinta oscura sobre papel claro: los valores claros viven solo en @media print',()=>{
  const imp=bloques(/@media print\s*\{/g).join('\n');
  const raiz=[...imp.matchAll(/([^{}]*)\{([^{}]*)\}/g)].find(([,s,b])=>s.trim()===':root'&&/--bg:/.test(b));
  assert.ok(raiz,'falta :root claro en @media print');
  for(const [t,c] of [['bg','#fbf8ef'],['surface','#fffdf7'],['fg','#1c2740'],['muted','#566079']])assert.ok(new RegExp('--'+t+':\\s*'+c).test(raiz[2]),'impreso, --'+t+' no es '+c);
  assert.ok(/color-scheme:\s*light/.test(raiz[2]),'impreso, color-scheme no es light');
  const limpio=[...imp.matchAll(/([^{}]*)\{([^{}]*)\}/g)].find(([,s,b])=>s.trim()===':root[data-skin="limpio"]'&&/--bg:/.test(b));
  assert.ok(limpio&&/--bg:\s*#fbf8ef/.test(limpio[2])&&/--fg:\s*#1c2740/.test(limpio[2]),'impreso, «limpio» no vuelve al papel claro');
  assert.ok([...imp.matchAll(/([^{}]*)\{([^{}]*)\}/g)].some(([,s,b])=>s.trim()==='.pjhoja'&&/--bg:#fbf8ef/.test(b)),'impresa, la hoja no vuelve al papel crema');
  // el documento de impresión propio (#printdoc) fuerza tinta negra sobre blanco
  assert.ok(/html\.printing,html\.printing body\{background:#fff!important;color:#000!important\}/.test(CSS),'el documento de impresión no es blanco y negro');
  assert.ok(/#printdoc \*\{color:#000!important;background:transparent!important/.test(CSS),'#printdoc no fuerza tinta negra');
});

test('los 18 diálogos y el bloqueo: marco de cuero con el contenido en papel, sin tocar el Grimorio de la ficha ni la puerta de la web',()=>{
  assert.equal([...PAGE.matchAll(/<dialog class="modal[^"]*" id="/g)].length,18);   // el 18.º, el historial de tiradas (#histmodal)
  assert.ok(PAGE.includes('<dialog id="lockscr" hidden'));
  const W='html[data-base="cuero"] .modal:where(:not(html[data-estilo~="grimorio-ficha"] :is(#pjmodal,#pjvmodal),html.gate-web:not(.con-sesion) #acctmodal))';
  for(const s of [' .mbox{',' .mbox::after{',' .mhead{',' :is(.mbody,.mfoot){'])assert.ok(CSS.includes(W+s),'falta '+s);
  assert.ok(/html\[data-base="cuero"\] \.modal\{background:var\(--base-velo\)\}/.test(CSS),'el velo cálido detrás de los diálogos');
});

// ---------- en el navegador ----------
const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const go=async h=>{location.hash=h;await wait(450);};
  const H=document.documentElement,vis=el=>!!el&&getComputedStyle(el).display!=='none'&&!el.closest('[hidden]');
  const rgb=s=>{const m=s.match(/rgba?\\(([\\d.]+),? ([\\d.]+),? ([\\d.]+)(?:,? \\/?\\s*([\\d.]+))?/);return m?[+m[1],+m[2],+m[3],m[4]===undefined?1:+m[4]]:null;};
  const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]);};
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  const inv=()=>[...document.querySelectorAll('.bar [data-act],.bar [id],.pagenav [data-act],.pagenav a[href],.pagenav [id]')].filter(e=>!e.closest('#grbar')&&e.id!=='grbar-est'&&e.id!=='grbar'&&!/^(prev|next|endbtn|undo|lastroll)$/.test(e.id)).map(e=>e.tagName+(e.id||'')+(e.dataset.act||'')+(e.getAttribute('href')||'')).join(' ');
  try{
    await wait(1200);
    PREFS.efectos=false;   // desde 900 px el cambio de libro lleva su efecto (cierre y apertura, o el tope de 3,5 s con el tiempo virtual): el flujo va sin Efectos, con el cambio en el acto
    ok('el estilo base está puesto',H.dataset.base==='cuero');
    await go('#cambios');   // la barra a todo el ancho se mide en una vista que no es un libro (en los libros, desde 900 px, es la placa de latón)
    const inv0=inv();
    {const bi=document.querySelector('.bar-in'),r=bi.getBoundingClientRect(),n=bi.querySelector('.nav');
     ok('desde 681 px la placa es una barra a todo el ancho: «Inicio», título, .pagenav y herramientas dentro, «Entrar» al final',innerWidth>=681&&r.width>=innerWidth-40
       &&bi.querySelector(':scope > .brand + .bar-tit + .pagenav')&&!!n&&n.lastElementChild?.id==='acct-btn'&&!document.querySelector('body > .pagenav, .bar + .pagenav'));}
    ok('sin atributo de tema',!('theme' in H.dataset));
    ok('color-scheme oscuro',getComputedStyle(H).colorScheme==='dark');
    for(const t of ['oscuro']){
      for(const h of ['#inicio','#compendio','#personajes','#campana','#utilidades','#cambios','#combate']){
        await go(h);
        {const f=document.getElementById('fondo'),cs=f&&getComputedStyle(f);
         ok(t+' '+h+': el fondo de la página es la carta (#fondo fija, bajo todo, con su dibujo)',!!cs&&cs.display==='block'&&cs.position==='fixed'&&cs.zIndex==='-1'&&cs.pointerEvents==='none'&&!!f.querySelector('svg.fm-base'));}
        // T4 (opción B): en la portada no hay cabecera (el libro es el menú); en el resto, una fila con «Inicio» y el título de la vista.
        // Los efectos (#grbar) y la píldora #grbar-est siguen en el DOM pero no se ven: los efectos están en su renglón del catálogo
        {const bar=document.querySelector('header.bar'),bi=document.querySelector('.bar-in'),fila=el=>{const a=el.getBoundingClientRect(),b=bi.getBoundingClientRect();return a.top>=b.top-1&&a.bottom<=b.bottom+1&&a.height<b.height;};
         // placa de latón (libro-placa.css): desde 900 px, en las pantallas que son un libro (catálogo, compendio, Personajes, campaña y combate),
         // la cabecera es una placa sobre el borde de la cubierta con «Inicio», el campo de búsqueda y la cuenta; sin título, secciones ni efectos, y sin ocupar sitio (--barh 0)
         const placa=H.classList.contains('libro-placa'),libro=['#inicio','#compendio','#personajes','#campana','#combate'].includes(h);
         ok(t+' '+h+': '+(libro?'es un libro y lleva la placa':'no es un libro y lleva la barra'),placa===libro);
         if(placa){const br=bar.getBoundingClientRect(),q=h==='#inicio'?document.querySelector('#gr-estanteria>.cat-buscador.cat-en-placa'):bar.querySelector('.placa-q');
           ok(t+' '+h+': la placa lleva «Inicio», el campo y la cuenta en una fila, sin título, secciones ni efectos, dentro de la ventana y sin ocupar sitio (--barh 0)',vis(bar)&&vis(document.getElementById('brand'))&&document.getElementById('brand').getAttribute('href')==='#inicio'&&document.getElementById('brand').textContent==='Inicio'
             &&!!q&&vis(q)&&vis(document.getElementById('acct-btn'))&&!vis(document.getElementById('bar-tit'))&&!document.querySelector('.pagenav').checkVisibility()&&!vis(document.getElementById('grbar'))&&!vis(document.getElementById('grbar-est'))
             &&[...bi.querySelectorAll('.brand,.placa-q,.nav .btn,.nav select')].filter(e=>e.checkVisibility()).every(fila)&&br.left>=0&&br.right<=innerWidth&&br.width<innerWidth-40
             &&parseFloat(getComputedStyle(H).getPropertyValue('--barh'))===0);}
         if(h==='#inicio')ok(t+' '+h+': la portada no lleva la barra ni secciones, solo la placa (--barh 0)',!document.querySelector('.pagenav').checkVisibility()&&document.body.classList.contains('en-portada')&&parseFloat(getComputedStyle(H).getPropertyValue('--barh'))===0&&(catCambiaSec('mesa'),!!document.querySelector('#gr-estanteria [data-act="grefectos"]')));   // el catálogo solo pinta la cinta abierta: los efectos van en la Mesa
         else if(!placa)ok(t+' '+h+': una fila con «Inicio» y el título, sin secciones, efectos ni botón de tema',vis(bar)&&!document.body.classList.contains('en-portada')&&vis(document.getElementById('brand'))&&document.getElementById('brand').getAttribute('href')==='#inicio'&&document.getElementById('brand').textContent==='Inicio'
           &&!!document.getElementById('bar-tit').textContent&&vis(document.getElementById('bar-tit'))&&!vis(document.getElementById('grbar'))&&!vis(document.getElementById('grbar-est'))&&!document.querySelector('#grbar .grbar-tema')&&!!document.querySelector('#grbar .grbar-ef input')
           &&[...document.querySelectorAll('.pagenav a.main,.pagenav a.sub')].every(a=>!vis(a))&&[...bi.querySelectorAll('.brand,.bar-tit,.nav .btn,.nav select')].filter(e=>e.checkVisibility()).every(fila)
           &&Math.abs(parseFloat(getComputedStyle(H).getPropertyValue('--barh'))-bar.offsetHeight)<=1);}
        ok(t+' '+h+': sin desplazamiento horizontal',H.scrollWidth<=innerWidth+1);
        // con el libro de campaña, la vista deja de ser hoja (el libro va sobre la carta) y el papel es la página del libro (.gc-pagina)
        // con los libros del compendio (#compendio abre el último libro: al empezar, el Bestiario, tanda C3), la página izquierda del libro (.gk-izq)
        if(h!=='#inicio'){const p=document.querySelector('.vpage:not([hidden])'),gc=h==='#campana'&&/(^| )grimorio-campana( |$)/.test(H.dataset.estilo||'')&&p.querySelector('.gc-pagina');
          const gk=h==='#compendio'&&/(^| )grimorio-compendio( |$)/.test(H.dataset.estilo||'')&&p.querySelector('.gk-libro .gk-izq');
          // el combate desde 900 px es el libro del combate (css/libro-combate.css, L1): main.wrap es la cubierta y el papel, su página izquierda (la section)
          // Personajes es un libro desde 900 px (la lista o el creador): el papel es su página izquierda
          const pj=h==='#personajes'&&innerWidth>=900&&p.querySelector('.pl-libro .pl-izq,.cl-libro .cl-izq');
          const v=h==='#combate'?document.querySelector(innerWidth>=900?'main.wrap > section':'main.wrap'):gc||gk||pj||p;const cs=getComputedStyle(v),b=rgb(cs.backgroundColor),f=rgb(cs.color);
          ok(t+' '+h+': el contenido es una hoja de papel opaca con tinta legible',b&&b[3]===1&&ratio(f,b)>=4.5);}
      }
    }
    ok('la barra conserva lo mismo tras recorrer las páginas',inv()===inv0);
    // diálogo: marco de cuero, cuerpo de papel, Escape lo cierra
    await go('#compendio');
    document.querySelector('[data-act="pfopen"]')?.click()||(document.getElementById('prefmodal').hidden=false);await wait(300);
    const d=document.getElementById('prefmodal'),box=d.querySelector('.mbox'),cuerpo=d.querySelector('.mbody');
    ok('Preferencias se abre como diálogo modal',d.open&&d.matches(':modal'));
    ok('Preferencias ya no ofrece tema',!document.getElementById('pf-theme')&&![...d.querySelectorAll('label')].some(l=>/^\s*Tema/.test(l.textContent)));
    ok('la caja es de cuero (textura) y el cuerpo de papel opaco',/url\\(/.test(getComputedStyle(box).backgroundImage)&&rgb(getComputedStyle(cuerpo).backgroundColor)[3]===1);
    ok('el título va en crema sobre el cuero',ratio(rgb(getComputedStyle(d.querySelector('.mhead h2')).color),[58,45,37])>=4.5);
    d.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));d.close();await wait(200);
    ok('se cierra',!d.open);
    // jugador: sin combate, mesa, tablas, módulos ni revisión
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');jugNav();await go('#inicio');
    ok('el jugador no ve combate, mesa, tablas ni módulos en la barra',['#combate','#mesa','#compendio/tablas','#modulos'].every(h=>document.querySelector('.pagenav a[href="'+h+'"]').hidden));
    {state.active=true;const w=document.querySelector('main.wrap');if(w)w.hidden=true;navCombat();ok('el jugador no ve la píldora del combate',document.getElementById('nav-cbpill').hidden);
     Store.campaigns.setRol(Store.campaigns.active(),'master');navCombat();ok('el máster sí la ve con un combate en curso',!document.getElementById('nav-cbpill').hidden);state.active=false;navCombat();}
    Store.campaigns.setRol(Store.campaigns.active(),'master');jugNav();
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

testNav('Estilo base: la carta de fondo, papel en el contenido, placa en todas las páginas y diálogos de cuero',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__base.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-base-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1280,900','--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__base.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=39,'el flujo se quedó a medias ('+R.c.length+')');   // 3 iniciales + 7 páginas (3, más 1 si no es #inicio) + barra + 5 del diálogo + 3 del jugador
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
