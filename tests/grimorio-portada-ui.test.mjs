// La portada-estantería del estilo base (madera, cuero y papel; html[data-base="cuero"], sin interruptor): solo presentación.
// Una estantería con tres baldas de lomos (Campañas, Personajes y Compendio) y la mesa con sus objetos; las tarjetas se ocultan
// (no se borran: renderHome escribe en sus ids). La barra lleva en todas las páginas la píldora «Inicio», el tema y los efectos. Cada lomo u objeto es un enlace a una ruta que route() reconoce o un botón con un data-act
// que ya existe. El jugador no ve la pantalla del máster, los dados, los módulos, la revisión ni los lomos de Criaturas y Tablas, pero sí
// Preferencias y Cuenta. Con un combate en curso, la pantalla aparece abierta con «Seguir el combate · ronda N».
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,PAGE,testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const go=async h=>{location.hash=h;await wait(500);};
  const H=document.documentElement,G=()=>document.getElementById('gr-estanteria'),vis=el=>!!el&&getComputedStyle(el).display!=='none'&&!el.closest('[hidden]');
  const q=s=>G().querySelector(s),qa=s=>[...G().querySelectorAll(s)];
  // ¿la ruta del enlace es una pantalla que existe? (route() devuelve la página aunque no exista: se comprueba que haya vista)
  const rutaOk=h=>{history.replaceState(null,'',h);const r=route(),v=curView();let bien=v==='combate'||!!document.getElementById('view-'+v);
    if(/^#compendio\\//.test(h))bien=bien&&r.tab===h.split('/')[1];if(/^#personajes\\//.test(h))bien=bien&&!!r.slug;history.replaceState(null,'','#inicio');return bien;};
  try{
    await wait(1200);
    await go('#inicio');
    ok('el estilo base está puesto y no hay interruptor de la portada',H.dataset.base==='cuero'&&!document.querySelector('[data-pfestilo="grimorio-portada"]')&&!(H.dataset.estilo||'').includes('grimorio-portada'));
    // datos reales: dos campañas (la primera adopta el espacio local, que empieza sin nombre) y un personaje
    Store.campaigns.create('La primera');Store.campaigns.create('La otra campaña');
    if(!pjCargado)pjLoad();
    PJ.push(Ficha.norm({id:'p1',nombre:'Aria',niveles:[{c:'mago',hp:6},{c:'mago',hp:4}],origen:'libre'}));
    renderHome();await wait(100);
    ok('la estantería se ve y las tarjetas no (siguen en el DOM)',vis(G())&&!vis(document.querySelector('#view-inicio .bqs4'))&&document.querySelectorAll('#view-inicio .bqs4 .bq').length===4);
    // la barra: la placa usa la barra real; se añaden «Inicio» y los efectos, que mueven el control de Preferencias. El tema es oscuro y único: sin botón de tema
    ok('la barra lleva «Inicio» (página actual) y los efectos, sin botón de tema',!!document.querySelector('.pagenav a#grbar-est[href="#inicio"][aria-current="page"]')&&document.getElementById('grbar-est').textContent==='Inicio'&&!document.querySelector('#grbar .grbar-tema')&&!!document.querySelector('.bar .nav #grbar .grbar-ef input[role="switch"]'));
    ok('sin atributo de tema ni selector en Preferencias',!('theme' in H.dataset)&&!document.getElementById('pf-theme'));
    {const e=document.querySelector('#grbar .grbar-ef input'),antes=PREFS.efectos!==false;e.checked=!antes;e.dispatchEvent(new Event('change',{bubbles:true}));const d=PREFS.efectos!==false;e.checked=antes;e.dispatchEvent(new Event('change',{bubbles:true}));
      ok('el interruptor de efectos cambia la preferencia real (y vuelve)',d!==antes&&(PREFS.efectos!==false)===antes);}
    await go('#compendio');
    ok('fuera de la portada, «Inicio», el tema y los efectos siguen en la barra; «Inicio» ya no es la página actual',vis(document.getElementById('grbar'))&&vis(document.getElementById('grbar-est'))&&!document.getElementById('grbar-est').hasAttribute('aria-current'));
    await go('#inicio');
    ok('tres baldas de libros y la mesa',qa('.grest-balda').length===3&&qa('.grest-mesa').length===1&&qa('.grest-balda h3').map(h=>h.textContent).join()==='Campañas,Personajes,Compendio');
    ok('el máster ve la «Mesa del máster»',q('.grest-mesa h3').textContent==='Mesa del máster');
    const camp=qa('[data-grlomo="campana"]');
    ok('un lomo por campaña, la activa abre la campaña y está marcada',camp.filter(a=>a.matches('a[href="#campana"][aria-current="true"].on')).length===1&&!!q('button[data-grlomo="campana"][data-act="campgo"][data-id]'));
    ok('lomo para cambiar de campaña',!!q('button[data-grlomo="campana"][data-act="campopen"]'));
    ok('un lomo por personaje y el de todos',!!q('a[data-grlomo="pj"][href="#personajes/p1"][data-clase="mago"]')&&!!q('a[data-grlomo="pj"][href="#personajes"]'));
    ok('un lomo por apartado del compendio, más Referencia y Homebrew',ctabs().every(([k])=>!!q('[data-grlib="'+k+'"]'))&&!!q('a[href="#referencia"]')&&!!q('a[href="#homebrew"]'));
    ok('las tablas abren la pantalla de Tablas',!!q('a[data-grlib="tablas"][href="#tablas"]'));
    ok('la mesa del máster: pantalla, ventana de mesa, dados y módulos',!!q('a[data-grobj="pantalla"][href="#combate"]')&&!!q('a[href="#mesa"]')&&!!q('button[data-grobj="dados"][aria-haspopup="menu"]')&&!!q('a[data-grobj="modulos"][href="#modulos"]'));
    ok('preferencias, cuenta y novedades',!!q('button[data-grobj="preferencias"][data-act="pfopen"]')&&!!q('button[data-grobj="cuenta"][data-act="acopen"]')&&!!q('a[data-grobj="novedades"][href="#cambios"]'));
    ok('la lupa de revisión solo con pendientes',!!q('[data-grobj="revision"]')===(pendAll().length>0));
    ok('sin combate, la pantalla está plegada',!q('.grest-pantalla.abierta')&&/Jugar en mesa/.test(q('.grest-pantalla').textContent));
    const enl=qa('a[href]');
    ok('cada enlace va a una ruta que route() reconoce',enl.length>=15&&enl.every(a=>rutaOk(a.getAttribute('href'))));
    ok('cada lomo y objeto tiene su nombre accesible',qa('.grest-lomo,.grest-obj,.grest-pantalla').every(a=>(a.getAttribute('aria-label')||'').length>3));
    // sin relleno: cada balda lleva solo sus lomos reales (los libros aparecen a medida que hay contenido)
    ok('no hay lomos de relleno decorativos',!qa('.grest-libros > [aria-hidden="true"],.grest-falso,.grest-relleno').length&&qa('.grest-libros > *').every(e=>e.matches('a.grest-lomo,button.grest-lomo')));
    ok('objetivos de 44 px o más',qa('.grest-lomo,.grest-obj,.grest-pantalla,.grest-sec').every(a=>{const r=a.getBoundingClientRect();return r.width>=44&&r.height>=44;}));
    ok('sin desplazamiento horizontal de la página',document.documentElement.scrollWidth<=innerWidth+1);
    // combate en curso: la pantalla aparece abierta
    state.active=true;state.round=3;renderHome();
    ok('con combate, «Seguir el combate · ronda 3» y la pantalla abierta',!!q('.grest-pantalla.abierta')&&q('.grest-pantalla').textContent.includes('Seguir el combate · ronda 3'));
    // la franja «Combate en curso» ya no sale: lo dicen la píldora de la barra y la pantalla de la mesa (ni pasa a enseñar la de sesión)
    ok('con combate, la franja «Hoy» queda vacía y oculta',document.getElementById('hs-hoy').hidden&&!document.getElementById('hs-hoy').innerHTML);
    ok('sin el encabezado «¿Qué hacemos hoy?» ni el chip de campaña: se cambia desde el lomo',!document.querySelector('#view-inicio .campchiprow,#hs-campname')&&!/Qué hacemos hoy/.test(document.getElementById('view-inicio').textContent)&&!!q('button[data-act="campopen"]'));
    // a escritorio, los lomos siguen de pie en su balda (la torre es solo de la versión reducida)
    ok('a escritorio, lomos verticales en fila',!matchMedia('(max-width:680px)').matches&&qa('.grest-libros').every(b=>getComputedStyle(b).flexDirection==='row')&&qa('.grest-lomo .grest-t').every(t=>getComputedStyle(t).writingMode!=='horizontal-tb'));
    state.active=false;renderHome();
    // jugador
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');renderHome();
    ok('el jugador ve «Mi mesa»',q('.grest-mesa h3').textContent==='Mi mesa');
    ok('el jugador no ve la pantalla, la ventana de mesa, los dados, los módulos ni la revisión',['pantalla','ventana','dados','modulos','revision'].every(k=>!q('[data-grobj="'+k+'"]'))&&!q('a[href="#combate"]')&&!q('a[href="#mesa"]'));
    ok('el jugador no ve los lomos de Criaturas ni de Tablas',!q('[data-grlib="criaturas"]')&&!q('[data-grlib="tablas"]')&&!q('a[href="#tablas"]'));
    ok('el jugador conserva Preferencias y Cuenta',!!q('[data-act="pfopen"]')&&!!q('[data-act="acopen"]'));
    ok('el jugador sigue viendo sus personajes y el compendio',!!q('a[href="#personajes/p1"]')&&!!q('[data-grlib="conjuros"]'));
    Store.campaigns.setRol(Store.campaigns.active(),'master');renderHome();
    // sin personajes: la balda sigue entera (mismo alto, tablón completo) con solo el lomo «Crear un personaje»
    {const alto=()=>qa('.grest-libros').map(e=>Math.round(e.getBoundingClientRect().height));const a0=alto();
      const guard=PJ.splice(0),guardC=PJC.splice(0);renderHome();
      const lp=qa('[data-grlomo="pj"]');
      ok('sin personajes, la balda solo lleva «Crear un personaje»',lp.length===1&&lp[0].matches('a[href="#personajes"].grest-otro'));
      ok('sin personajes, las baldas conservan su alto y su tablón',JSON.stringify(alto())===JSON.stringify(a0)&&qa('.grest-balda .grest-tabla').every(t=>t.getBoundingClientRect().width>=t.closest('.grest-balda').getBoundingClientRect().width-1));
      PJ.push(...guard);PJC.push(...guardC);renderHome();}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__portada.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(head+PAGE+TAIL);}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{r.writeHead(200,{'content-type':f.endsWith('.json')?'application/json':'application/octet-stream'});r.end(readFileSync(f));}catch{r.writeHead(404);r.end();}
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('Grimorio en la portada: estantería de lomos y mesa',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-portada-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1280,900','--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__portada.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=24,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});

// Estático: la portada ya no es una zona (ni en el arranque, ni en ESTILO_ZONAS, ni en Preferencias) y su CSS cuelga del estilo base
test('la portada-estantería es la del estilo base: sin zona ni casilla, y su CSS cuelga de html[data-base="cuero"]',()=>{
  assert.ok(!PAGE.includes('grimorio-portada'),'no queda ninguna referencia a la zona «grimorio-portada»');
  assert.ok(PAGE.includes("dataset.estilo='grimorio-ficha grimorio-compendio grimorio-campana mesa-arcana anillos'"),'el arranque sigue con las demás zonas (siempre activas desde E6)');
  assert.ok(PAGE.includes('<div id="gr-estanteria" hidden></div>'),'el contenedor, oculto hasta que renderHome lo pinta');
  assert.ok(!/grest-falso|grest-relleno/.test(PAGE),'quedan restos de los lomos de relleno (clases o CSS)');
  const css=[...PAGE.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
  const partes=sel=>{const o=[];let d=0,a='';for(const ch of sel){if(ch==='(')d++;if(ch===')')d--;if(ch===','&&!d){o.push(a);a='';}else a+=ch;}o.push(a);return o.map(x=>x.trim()).filter(Boolean);};   // las comas de :is(…) no separan selectores
  const reglas=[...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(m=>/\.grest|#gr-estanteria|#grbar|\.grbar|--gr-madera|--gr-mesa/.test(m[1]+m[2]));
  assert.ok(reglas.length>=20,'faltan las reglas de la estantería');
  for(const [,sel] of reglas)for(const s of partes(sel))
    assert.match(s,/^html\[data-base="cuero"\]/,'selector fuera de ámbito: '+s);
  assert.ok(!reglas.some(([,,b])=>/!important/.test(b)),'sin !important');
  // la placa de la barra no toca la app de escritorio, que tiene su barra lateral
  const zona=[...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(m=>/data-base="cuero"/.test(m[1]));
  for(const [,sel,b] of zona)for(const s of partes(sel)){
    if(/\.bar-in|\.pagenav|\.brand|#grbar|\.grbar/.test(s)&&!/^\s*display:none\s*$/.test(b))assert.match(s,/:not\(\.app-escritorio\)/,'la placa cambia la app de escritorio: '+s);
    assert.ok(!/!important/.test(b),'sin !important: '+s);}
});

// Estático: la torre de libros vive solo bajo el corte móvil (680px); fuera de él, la balda sigue con sus lomos de pie
test('versión reducida de la portada: torre de libros tumbados solo bajo 680px',()=>{
  const css=[...PAGE.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
  const i=css.indexOf('@media (max-width:680px){\n  html[data-base="cuero"] .grest-libros{');
  assert.ok(i>0,'falta el bloque de la torre bajo @media (max-width:680px)');
  let d=0,j=css.indexOf('{',i);const a=j;for(;j<css.length;j++){if(css[j]==='{')d++;if(css[j]==='}'&&!--d)break;}
  const torre=css.slice(a,j);
  assert.match(torre,/\.grest-libros\{[^}]*height:auto;[^}]*flex-direction:column/,'la balda apila los libros en columna');
  assert.match(torre,/\.grest-libros \.grest-lomo\{[^}]*min-height:var\(--grueso,(4[4-9]|[5-9]\d)px\)/,'cada libro tumbado tiene 44 px o más de alto');
  assert.ok(/--grueso:(4[4-9]|[5-9]\d)px/.test(torre)&&!/--grueso:([0-3]?\d|4[0-3])px/.test(torre),'los gruesos de cada libro, 44 px o más');
  // G1: título legible como en el prototipo, 15 px o más también en la torre (y a 380 px o menos)
  const tamTorre=[...torre.matchAll(/\.grest-t\{[^}]*?font-size:(\d+)px/g)].map(m=>+m[1]);
  assert.ok(tamTorre.length>=2&&tamTorre.every(n=>n>=15),'el título de la torre, 15 px o más: '+tamTorre);
  assert.match(torre,/\.grest-libros \.grest-t\{[^}]*writing-mode:horizontal-tb;[^}]*-webkit-line-clamp:none/,'el título va en horizontal y sin recortar');
  assert.ok(!/grest-objs|grest-obj\b|grest-pantalla/.test(torre),'la mesa no se apila: sigue siendo su fila de objetos');
  // a escritorio: filas de 236px con lomos de pie, que se doblan en otra fila (con su tablón) si no caben, fuera de cualquier corte
  assert.match(css,/\nhtml\[data-base="cuero"\] \.grest-libros\{--alto:236px;[^}]*display:flex;flex-wrap:wrap;align-items:flex-end;/,'la balda de escritorio cambió');
  // G1: lomos anchos y título grande como en el prototipo (65-90 px de ancho, título a 17 px; arsenal y reglas, 15-16 px)
  assert.match(css,/\nhtml\[data-base="cuero"\] \.grest-lomo\{[^}]*min-width:(6\d|[7-9]\d)px/,'el lomo de escritorio, 60 px de ancho o más');
  assert.match(css,/\nhtml\[data-base="cuero"\] \.grest-t\{[^}]*font-size:1[7-9]px/,'el título de escritorio, 17 px o más');
  const tamEsc=[...css.matchAll(/\nhtml\[data-base="cuero"\] \.grest-lomo[^{]*\.grest-t\{[^}]*?font-size:(\d+)px/g)].map(m=>+m[1]);
  assert.ok(tamEsc.every(n=>n>=15),'los títulos de cada familia, 15 px o más: '+tamEsc);   // ya no hay tamaños por familia: todos los lomos comparten el del .grest-t
  assert.match(css,/\nhtml\[data-base="cuero"\] \.grest-n\{[^}]*font-size:1[2-9]px/,'el recuento, 12 px o más');
  assert.match(css,/\nhtml\[data-base="cuero"\] \.grest-t\{[^}]*writing-mode:vertical-rl/,'el título de escritorio dejó de ir en vertical');
});

// En la versión reducida (ventana de 600px), cada balda es una torre: libros tumbados de arriba abajo en el orden del DOM, con su enlace,
// su nombre accesible, 44 px de alto o más, el título entero y sin desplazamiento horizontal de la página
const TAIL_TORRE=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const G=()=>document.getElementById('gr-estanteria'),q=s=>G().querySelector(s),qa=s=>[...G().querySelectorAll(s)];
  try{
    await wait(1200);
    location.hash='#inicio';await wait(500);
    Store.campaigns.create('Una campaña con un nombre bastante largo para la torre');
    if(!pjCargado)pjLoad();
    PJ.push(Ficha.norm({id:'p1',nombre:'Aria Vientoalto de las Colinas Lejanas',niveles:[{c:'mago',hp:6},{c:'mago',hp:4}],origen:'libre'}));
    renderHome();await wait(200);
    ok('la ventana está bajo el corte móvil',matchMedia('(max-width:680px)').matches);
    ok('cada balda apila sus libros en columna',qa('.grest-libros').length===3&&qa('.grest-libros').every(b=>getComputedStyle(b).flexDirection==='column'));
    ok('los títulos van en horizontal',qa('.grest-lomo .grest-t').every(t=>getComputedStyle(t).writingMode==='horizontal-tb'));
    ok('ningún título se recorta',qa('.grest-lomo .grest-t').every(t=>t.scrollWidth<=t.clientWidth+1&&t.scrollHeight<=t.clientHeight+1));
    ok('cada libro, 44 px de alto o más y dentro de su balda',qa('.grest-libros').every(b=>{const rb=b.getBoundingClientRect();return [...b.children].every(l=>{const r=l.getBoundingClientRect();return r.height>=44&&r.left>=rb.left-1&&r.right<=rb.right+1;});}));
    ok('de arriba abajo en el orden del DOM (el de lectura y de foco)',qa('.grest-libros').every(b=>[...b.children].every((l,i,a)=>!i||l.getBoundingClientRect().top>=a[i-1].getBoundingClientRect().bottom-1)));
    ok('los libros conservan su enlace o su acción y su nombre accesible',qa('.grest-lomo').every(l=>(l.matches('a[href]')||l.matches('button[data-act]'))&&(l.getAttribute('aria-label')||'').length>3)&&!!q('a[data-grlomo="pj"][href="#personajes/p1"]')&&!!q('button[data-grlomo="campana"][data-act="campopen"]')&&!!q('a[data-grlib="conjuros"][href="#compendio/conjuros"]'));
    ok('la mesa sigue siendo una fila de objetos',getComputedStyle(q('.grest-objs')).flexDirection==='row');
    ok('sin desplazamiento horizontal de la página',document.documentElement.scrollWidth<=innerWidth+1);
    state.active=true;state.round=2;renderHome();
    ok('con combate, sin franja «Combate en curso»',document.getElementById('hs-hoy').hidden&&!document.getElementById('hs-hoy').innerHTML);
    state.active=false;renderHome();
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

testNav('Grimorio en la portada: torre de libros en la versión reducida',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__torre.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(head+PAGE+TAIL_TORRE);}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{r.writeHead(200,{'content-type':f.endsWith('.json')?'application/json':'application/octet-stream'});r.end(readFileSync(f));}catch{r.writeHead(404);r.end();}
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-torre-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=600,900','--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__torre.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.equal(R.c.length,10,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});

// Renombrar una campaña desde el gestor (sin recargar) pone al día su lomo en la estantería de la portada
const TAIL_RENOMBRA=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const lomos=()=>[...document.querySelectorAll('#gr-estanteria [data-grlomo="campana"] .grest-t')].map(s=>s.textContent);
  try{
    await wait(1200);
    location.hash='#inicio';await wait(500);
    const id=Store.campaigns.create('La otra campaña');
    renderHome();await wait(250);
    ok('antes de renombrar, el lomo lleva el nombre viejo',lomos().includes('La otra campaña'));
    campOpen();await wait(100);
    const inp=document.querySelector('#camp-list [data-camp="'+id+'"]');
    inp.value='Las minas de Phandelver';inp.dispatchEvent(new Event('change',{bubbles:true}));await wait(100);
    ok('tras renombrar desde el gestor, el lomo muestra el nombre nuevo',lomos().includes('Las minas de Phandelver')&&!lomos().includes('La otra campaña'));
    document.querySelector('#campmodal [data-act="campclose"]').click();await wait(100);
    ok('al cerrar el gestor, el lomo sigue con el nombre nuevo',lomos().includes('Las minas de Phandelver'));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

testNav('Grimorio en la portada: renombrar una campaña en el gestor cambia su lomo',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__renombra.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(head+PAGE+TAIL_RENOMBRA);}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{r.writeHead(200,{'content-type':f.endsWith('.json')?'application/json':'application/octet-stream'});r.end(readFileSync(f));}catch{r.writeHead(404);r.end();}
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-renombra-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1280,900','--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__renombra.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.equal(R.c.length,3,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
