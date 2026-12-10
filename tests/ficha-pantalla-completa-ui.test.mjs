// Ficha a pantalla completa (petición del Sr. Soto, pensada para el iPad): un botón «Pantalla completa» en la cabecera de la vista Personajes,
// visible con una hoja abierta en cualquier rol, que deja sola la hoja del personaje ocupando la ventana (html.ficha-max) y alterna con
// «Salir de pantalla completa» (aria-pressed). Es solo un modo de vista: la hoja (pjSheetHTML) no cambia ni de HTML ni de controles, no se
// guarda en ningún sitio y se apaga al pulsar de nuevo, al cambiar de ruta (otro personaje, la lista, el combate) o con Esc.
// La API de pantalla completa del navegador necesita un gesto real del usuario: en headless se rechaza (el clic es sintético), así que aquí se
// prueba el modo CSS, que es el que siempre se aplica (con o sin la API).
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, la parte de navegador se salta.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,PAGE,testNav,ACCESO_JS} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

// texto de una función de nivel superior (hasta la siguiente línea que empieza por «function », «let », «const » o «document.»)
const funcion=n=>{const i=PAGE.indexOf('function '+n+'(');if(i<0)return '';const r=PAGE.slice(i+1).search(/\n(?:function |let |const |document\.|addEventListener)/);return PAGE.slice(i,r<0?undefined:i+1+r);};

test('pantalla completa: el botón, su CSS y que no se guarda',()=>{
  const i=PAGE.indexOf('<section class="vpage" id="view-personajes"'),j=PAGE.indexOf('</section>',i);
  assert.ok(i>0&&j>i,'falta la vista Personajes');
  const v=PAGE.slice(i,j),cab=v.slice(v.indexOf('<div class="vhead">'),v.indexOf('<div id="pj-body">'));
  assert.match(cab,/<button type="button" class="btn ghost pjmaxb" id="pj-max" aria-pressed="false" title="Pantalla completa" hidden>/,'el botón va en la cabecera, apagado y oculto hasta que hay hoja');
  assert.match(cab,/id="pj-max"[\s\S]*<span class="pjmaxt">Pantalla completa<\/span><\/button>/,'con su texto');
  assert.ok(!funcion('pjSheetHTML').includes('pj-max'),'la hoja no cambia: el botón no está dentro de pjSheetHTML');
  // CSS: todo lo de html.ficha-max, solo en pantalla (la impresión y la hoja PDF no cambian)
  const css=[...PAGE.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
  const k=css.indexOf('@media screen{\nhtml.ficha-max,html.ficha-max body{overflow:hidden');
  assert.ok(k>=0,'el modo va en su @media screen');
  let n=0,fin=-1;for(let x=css.indexOf('{',k);x<css.length;x++){if(css[x]==='{')n++;else if(css[x]==='}'&&--n===0){fin=x;break;}}
  const fuera=(css.slice(0,k)+css.slice(fin+1)).match(/html\.ficha-max[^{]*\{/g)||[];
  assert.deepEqual(fuera,[],'reglas de html.ficha-max fuera de su @media screen');
  assert.match(css.slice(k,fin),/html\.ficha-max #view-personajes\.vpage\{position:fixed;inset:0;/,'la ficha ocupa la ventana');
  assert.match(css.slice(k,fin),/env\(safe-area-inset-top/,'respeta las zonas seguras del iPad');
  assert.match(css.slice(k,fin),/html\.ficha-max :is\(\.apptitle,header\.bar,\.pagenav,#sesbar,#relbar,#vistabar,#legal,main\.wrap\)\{display:none\}/,'esconde lo que no es la ficha');
  assert.match(css,/\.vhead #pj-max\{[^}]*min-width:44px;min-height:44px/,'objetivo táctil de 44 px');
  // estado de vista: ni localStorage, ni sessionStorage, ni la ficha, ni la campaña
  for(const f of ['pjMax','pjMaxBoton']){const t=funcion(f);assert.ok(t,'falta '+f);
    assert.ok(!/localStorage|sessionStorage|Store\.|pjGuardar|pjSave|cpFlush/.test(t),f+' no guarda nada');}
  assert.match(funcion('pjMax'),/requestFullscreen\|\|el\.webkitRequestFullscreen/,'intenta la API de pantalla completa (también la de WebKit)');
  assert.match(funcion('pjMax'),/grMovOn\(\)/,'la entrada solo se anima con grMovOn()');
});

const STORE={'fichas-v1':[
  {v:1,id:'l1',nombre:'Kael del Bosque',origen:'libre',car:{fue:10,des:14,con:14,int:16,sab:12,car:8},niveles:[{c:'mago',hp:6},{c:'mago',hp:4},{c:'mago',hp:4}],hp:14},
  {v:1,id:'l2',nombre:'Brena Hierro',origen:'libre',car:{fue:16,des:12,con:14,int:8,sab:10,car:12},niveles:[{c:'guerrero',hp:10}],hp:12}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const H=document.documentElement,B=()=>document.getElementById('pj-max'),V=()=>document.getElementById('view-personajes');
  const vis=el=>!!el&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';
  const controles=()=>[...document.querySelectorAll('#pj-body [data-act],#pj-body [data-pjf],#pj-body [data-pjchk]')].map(e=>(e.dataset.act||'')+'|'+(e.dataset.pjf||'')+'|'+(e.dataset.pjchk||'')+'|'+(e.dataset.t||'')).sort().join();
  const llena=()=>{const r=V().getBoundingClientRect();return Math.abs(r.left)<=1&&Math.abs(r.top)<=1&&Math.abs(r.width-innerWidth)<=1&&Math.abs(r.height-innerHeight)<=1;};
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);
    PREFS.efectos=false;   // desde 900 px el cambio de libro lleva su efecto (cierre y apertura, o el tope de 3,5 s con el tiempo virtual): el flujo va sin Efectos, con el cambio en el acto
    // el acceso obligatorio depende de la red (supabase-js del CDN) y puede abrirse más tarde, a mitad del flujo: abierto es un <dialog> modal
    // y la pantalla completa, con razón, no atiende Esc. Si se abre, se vuelve a cerrar en el acto (el observador corre antes del siguiente paso)
    if(ac)new MutationObserver(()=>{if(!ac.hidden){ac.hidden=true;syncModalOpen();}}).observe(ac,{attributes:true,attributeFilter:['hidden']});
    location.hash='#personajes';await wait(500);
    ok('en la lista de personajes no hay botón',B().hidden);
    location.hash='#personajes/l1';await wait(600);
    ok('con la hoja abierta, el botón se ve',vis(B())&&B().getAttribute('aria-pressed')==='false'&&B().textContent.trim()==='Pantalla completa');
    {const r=B().getBoundingClientRect();ok('el botón mide al menos 44 px',r.width>=44&&r.height>=44);}
    const antes=controles(),foto=()=>JSON.stringify([Object.entries(localStorage).sort(),Object.entries(sessionStorage).sort()]),guardado=foto();
    B().click();await wait(400);
    ok('al pulsarlo, html.ficha-max',H.classList.contains('ficha-max'));
    ok('el botón dice «Salir de pantalla completa» y está pulsado',B().getAttribute('aria-pressed')==='true'&&B().textContent.trim()==='Salir de pantalla completa'&&vis(B()));
    ok('la cabecera de la app y su barra de secciones no se ven',!vis(document.querySelector('header.bar'))&&!vis(document.querySelector('.pagenav')));
    ok('tampoco las barras de sesión, reloj y vista ni el pie',['sesbar','relbar','vistabar','legal'].every(id=>!vis(document.getElementById(id))));
    ok('la ficha ocupa toda la ventana',llena());
    ok('sin scroll en la página de fondo',getComputedStyle(document.body).overflow==='hidden'&&getComputedStyle(H).overflow==='hidden');
    ok('sin desplazamiento horizontal',V().scrollWidth<=V().clientWidth+1);
    ok('los controles de la ficha siguen todos',controles()===antes&&antes.length>0);
    ok('no se guarda nada del modo (localStorage y sessionStorage igual que antes)',foto()===guardado);
    B().click();await wait(400);
    ok('al pulsar de nuevo se restaura',!H.classList.contains('ficha-max')&&B().getAttribute('aria-pressed')==='false'&&vis(document.querySelector('header.bar')));
    // salir por cambio de ruta: otro personaje y la lista
    B().click();await wait(300);location.hash='#personajes/l2';await wait(600);
    ok('al cambiar de personaje se sale',!H.classList.contains('ficha-max')&&vis(B())&&B().getAttribute('aria-pressed')==='false');
    B().click();await wait(300);location.hash='#personajes';await wait(600);
    ok('al cerrar la ficha se sale y el botón se esconde',!H.classList.contains('ficha-max')&&B().hidden&&vis(document.querySelector('header.bar')));
    // Esc
    location.hash='#personajes/l1';await wait(600);B().click();await wait(300);
    document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await wait(200);
    ok('con Esc se sale',!H.classList.contains('ficha-max'));
    // también como jugador (vista previa del rol)
    {const s=document.getElementById('pj-rol');s.value='jugador';s.dispatchEvent(new Event('change',{bubbles:true}));await wait(300);}
    ok('viendo como jugador, el botón sigue',vis(B()));
    B().click();await wait(300);
    ok('y la ficha del jugador también se maximiza',H.classList.contains('ficha-max')&&llena());
    location.hash='#inicio';await wait(500);
    ok('al ir a otra página se sale',!H.classList.contains('ficha-max'));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

const pasada=(nombre,w,h)=>testNav(nombre,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__max.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-max-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,`--window-size=${w},${h}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__max.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.equal(R.c.length,19,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
pasada('Ficha a pantalla completa: escritorio (libro de dos páginas)',1440,900);
pasada('Ficha a pantalla completa: iPad en horizontal',1024,768);
