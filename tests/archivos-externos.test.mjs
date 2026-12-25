// Archivos externos de index.html (css/ y js/): la página se separa en archivos por funcionalidad, con <link rel="stylesheet">, <script src> clásicos
// (los núcleos js/<zona>/*-core.js, idioma.js, pwa.js) y la interfaz como módulos ES desde UNA etiqueta <script type="module" src="js/main.js"> (la app solo se abre por http(s)
// o app://, no por file://). Aquí se comprueba que cada archivo enlazado o importado existe, que no hay duplicados, que el service worker los guarda
// para abrir sin conexión y que, cargando index.html TAL CUAL (sin re-incrustar), el navegador los encuentra (sin 404), las hojas de estilo se
// aplican, la app arranca y no hay errores de consola ni de página.
// Necesita Edge o Chrome para la parte de navegador (variable BROWSER para indicar otro); si no hay ninguno, esa parte se salta.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,MIME,mime,PAGE_RAW,read,testNav,grafoModulos,esModuloUI} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)
import {listaPrecarga,swAlDia} from '../tools/precarga-sw.mjs';

// Archivos que index.html enlaza, en orden: href de <link rel="stylesheet"> y src de <script>, solo los de css/ y js/
const CSS=[...PAGE_RAW.matchAll(/<link\b[^>]*>/g)].map(m=>m[0]).filter(t=>/\brel="stylesheet"/.test(t)).map(t=>/\bhref="(css\/[^"]+)"/.exec(t)).filter(Boolean).map(m=>m[1]);
const JS=[...PAGE_RAW.matchAll(/<script\b[^>]*>/g)].map(m=>/\bsrc="(js\/[^"]+)"/.exec(m[0])).filter(Boolean).map(m=>m[1]);
// módulos ES: las etiquetas type="module" (solo js/entrada.js) y todo lo que importan, recursivamente. La entrada carga después, sin etiqueta,
// idioma.js (clásico) y js/main.js (import() dinámico) con todo lo que este importa
const MODULOS=[...PAGE_RAW.matchAll(/<script\b[^>]*\btype="module"[^>]*>/g)].map(m=>/\bsrc="(js\/[^"]+)"/.exec(m[0])).filter(Boolean).map(m=>m[1]);
const GRAFO=[...MODULOS.flatMap(grafoModulos),'js/main.js',...grafoModulos('js/main.js')].filter((f,i,a)=>a.indexOf(f)===i&&!JS.includes(f));
const TODOS=[...CSS,...JS,'js/idioma.js',...GRAFO];

test('cada archivo de css/ y js/ que enlaza index.html existe y no se enlaza dos veces',()=>{
  assert.ok(CSS.length>0,'index.html no enlaza ningún css/…');
  const dup=TODOS.filter((f,i)=>TODOS.indexOf(f)!==i);
  assert.deepEqual(dup,[],'archivos enlazados más de una vez');
  const faltan=TODOS.filter(f=>!existsSync(path.join(ROOT,f)));
  assert.deepEqual(faltan,[],'index.html enlaza archivos que no existen');
  const vacios=TODOS.filter(f=>!read(f).trim());
  assert.deepEqual(vacios,[],'archivos enlazados vacíos');
  // un solo módulo de entrada (js/entrada.js) que carga idioma.js y js/main.js, que importa los 70 de la interfaz; los núcleos *-core.js, idioma.js y pwa.js siguen clásicos (los tests de los núcleos los ejecutan con new Function)
  assert.deepEqual(MODULOS,['js/entrada.js'],'la app entra por un solo <script type="module" src="js/entrada.js">');
  assert.ok(!JS.includes('js/idioma.js')&&!JS.includes('js/main.js'),'idioma.js y js/main.js los carga js/entrada.js, no index.html');
  {const e=read('js/entrada.js');assert.match(e,/new URL\('\.\/idioma\.js',import\.meta\.url\)/,'la entrada no carga idioma.js');assert.match(e,/await import\('\.\/main\.js'\)/,'la entrada no carga js/main.js');}
  assert.equal(GRAFO.filter(esModuloUI).length,110,'la entrada y main.js no llegan a los 110 módulos de la interfaz (js/<zona>/)');
  assert.deepEqual([...MODULOS.flatMap(grafoModulos),...grafoModulos('js/main.js')].filter(f=>JS.includes(f)||/^js\/(idioma|pwa)\.js$/.test(f)),[],'un script clásico se importa como módulo');
});

test('el service worker guarda para abrir sin conexión todos los archivos de css/ y js/',()=>{
  const sw=read('sw.js');
  assert.ok(/c\.addAll\(\[[^\]]*\.\.\.CSS_PRECARGA[^\]]*\.\.\.JS_PRECARGA/.test(sw),'la precarga de sw.js no incluye CSS_PRECARGA y JS_PRECARGA');
  const lista=n=>{const m=new RegExp('const '+n+'=\\[([^\\]]*)\\]').exec(sw);assert.ok(m,'falta '+n+' en sw.js');return [...m[1].matchAll(/'([^']+)'/g)].map(x=>x[1]);};
  const pre=[...lista('CSS_PRECARGA'),...lista('JS_PRECARGA')];
  assert.deepEqual(TODOS.filter(f=>!pre.includes(f)),[],'faltan en la precarga de sw.js');
  assert.deepEqual(pre.filter(f=>!TODOS.includes(f)),[],'sw.js precarga archivos que index.html ya no enlaza');
  // las listas las genera tools/precarga-sw.mjs: sw.js debe ser exactamente su salida (si falla: npm run precarga)
  assert.equal(swAlDia(sw,listaPrecarga(ROOT)),sw,'la precarga de sw.js no es la que genera tools/precarga-sw.mjs: ejecuta «npm run precarga»');
});

// ---------- en el navegador ----------
const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

// Se ejecuta antes que la página: apunta los errores de JavaScript, de consola y de carga de recursos (fase de captura: los de <link>/<script> no burbujean)
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.target&&e.target!==window?'recurso '+(e.target.href||e.target.src):String(e.message)),true);addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
{const ce=console.error.bind(console);console.error=(...a)=>{__err.push('console.error: '+a.map(String).join(' '));ce(...a);};}localStorage.clear();</script>`;
// Se ejecuta al final: espera a que la página termine de arrancar y recoge el estado de las hojas de estilo y de los scripts
const TAIL=`<script>
(async()=>{
  const R={hojas:[],scripts:[]};
  await new Promise(r=>document.readyState==='complete'?r():addEventListener('load',r));
  if(window.__ENTRADA)await window.__ENTRADA.lista;   // js/entrada.js carga la interfaz con import() dinámico: puede acabar después de «load»
  await new Promise(r=>setTimeout(r,2000));
  for(const l of document.querySelectorAll('link[rel="stylesheet"][href^="css/"]')){
    let reglas=-1;try{reglas=l.sheet?l.sheet.cssRules.length:-1;}catch(e){reglas=-2;}
    R.hojas.push([l.getAttribute('href'),reglas]);
  }
  for(const s of document.querySelectorAll('script[src^="js/"]'))R.scripts.push(s.getAttribute('src'));
  R.accent=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
  R.page=document.documentElement.dataset.page||'';   // lo pone showView(): la interfaz (módulos) ha arrancado
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

testNav('index.html con sus css/ y js/ externos (sin incrustar): se sirven todos, las hojas se aplican y no hay errores',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const peticiones=new Map();   // ruta → código de respuesta
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    const fin=(codigo,cab,cuerpo)=>{peticiones.set(u,codigo);r.writeHead(codigo,cab);r.end(cuerpo);};
    if(u==='/__externos.html')return fin(200,{'content-type':MIME['.html']},head+PAGE_RAW+TAIL);
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f))return fin(404,{},'');
    try{fin(200,{'content-type':mime(f)},readFileSync(f));}catch{fin(404,{},'');}
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-externos-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1280,900','--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__externos.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó de arrancar: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    // ni un 404 (ni otro código) en lo que se pidió de css/ y js/, y se pidieron todos los enlazados
    const malos=[...peticiones].filter(([u,c])=>/^\/(css|js)\//.test(u)&&c!==200).map(([u,c])=>c+' '+u);
    assert.deepEqual(malos,[],'respuestas que no son 200 en css/ y js/');
    const noPedidos=TODOS.filter(f=>peticiones.get('/'+f)!==200);
    assert.deepEqual(noPedidos,[],'archivos enlazados que el navegador no llegó a pedir');
    // las hojas de estilo, en el mismo orden que en index.html, cargadas y con reglas (cssRules legible: mismo origen)
    assert.deepEqual(R.hojas.map(h=>h[0]),CSS,'las hojas de estilo del navegador no coinciden con las de index.html');
    assert.deepEqual(R.hojas.filter(h=>!(h[1]>0)).map(h=>h[0]),[],'hojas sin cargar o sin reglas');
    assert.deepEqual(R.scripts,JS,'los scripts externos del navegador no coinciden con los de index.html');
    assert.ok(R.accent,'--accent no se resuelve: el CSS externo no se aplica');
    assert.ok(R.page,'la interfaz no arrancó: showView() no puso html[data-page]');
    assert.deepEqual(R.err,[],'errores de consola o de página');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
