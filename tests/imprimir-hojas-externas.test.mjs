// Vista previa de impresión con las hojas de estilo en archivos externos (css/): prtCssTxt() copia las reglas de document.styleSheets al iframe de la vista previa,
// pero una hoja de otro origen (por file:// cada archivo lo es) no deja leer sus reglas (SecurityError). Esa hoja no se salta: se enlaza en el iframe, que para
// cargarla necesita su origen (sandbox="allow-same-origin", sin scripts). Si las reglas se pueden leer (mismo origen: http o la app de escritorio) todo sigue igual.
// Aquí el «otro origen» es un segundo servidor local (otro puerto, sin cabeceras CORS) al que apunta un <base href>: los css/ y js/ relativos se piden allí, mismo efecto que file://.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,MIME,mime,PAGE_RAW,testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));
const CSS=[...PAGE_RAW.matchAll(/<link\b[^>]*>/g)].map(m=>m[0]).filter(t=>/\brel="stylesheet"/.test(t)).map(t=>/\bhref="(css\/[^"]+)"/.exec(t)).filter(Boolean).map(m=>m[1]);

// window.__HDM_EXPONER: la interfaz son módulos ES; así js/exponer-tests.js deja prtVista (y el resto) en window para el script de abajo
const head=`<script>window.__HDM_EXPONER=true;window.__err=[];addEventListener('error',e=>__err.push(String(e.message)),true);addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms)),R={};
  try{
    await wait(1500);
    // con la máquina cargada los módulos pueden tardar más en cargar y exponer prtVista: se espera a que esté (hasta ~15 s más)
    for(let i=0;i<150&&typeof window.prtVista!=='function';i++)await wait(100);
    // ¿se pueden leer las reglas de las hojas externas?
    R.ilegibles=0;R.legibles=0;
    for(const l of document.querySelectorAll('link[rel="stylesheet"][href^="css/"]')){try{l.sheet.cssRules;R.legibles++;}catch(e){if(e.name==='SecurityError')R.ilegibles++;}}
    window.__sinImprimir=true;
    prtVista('Prueba','',()=>'<section class="prts"><p>Texto de prueba</p></section>');
    await wait(500);
    const f=document.querySelector('#prtprev iframe'),d=f.srcdoc;
    R.sandbox=f.getAttribute('sandbox');R.links=[...d.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m=>m[1]);
    R.reglas=d.slice(d.indexOf('<style>'),d.indexOf('</style>')).length;   // el CSS de las hojas legibles (las de <style> en la página)
    R.html=d.includes('Texto de prueba')&&d.includes('id="printdoc"');
  }catch(e){R.fallo=String(e&&e.stack||e);}
  R.err=window.__err;
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

// otroOrigen: los css/ de la página se piden a otro puerto (sin CORS); si no, del mismo servidor
async function abre(otroOrigen){
  const sirve=(solo)=>http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(!solo&&u==='/__prev.html'){const b=srvB&&srvB.address().port;
      r.writeHead(200,{'content-type':MIME['.html']});return r.end((otroOrigen?`<base href="http://127.0.0.1:${b}/">`:'')+head+PAGE_RAW+TAIL);}   // con <base>, los css/ y js/ relativos se piden al otro puerto
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    let cuerpo;try{cuerpo=readFileSync(f);}catch{r.writeHead(404);return r.end();}
    // los módulos (js/main.js y lo que importa) se piden en modo CORS: desde el otro origen necesitan la cabecera; las hojas (no-cors) siguen ilegibles igual
    r.writeHead(200,{'content-type':mime(f),...(f.endsWith('.js')?{'access-control-allow-origin':'*'}:{})});r.end(cuerpo);
  });
  let srvB=null;
  const srvA=sirve(false);
  if(otroOrigen){srvB=sirve(true);await new Promise(ok=>srvB.listen(0,'127.0.0.1',ok));}
  await new Promise(ok=>srvA.listen(0,'127.0.0.1',ok));
  const prof=mkdtempSync(path.join(os.tmpdir(),'hdm-prtcss-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',`--user-data-dir=${prof}`,'--window-size=1280,900',
      '--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${srvA.address().port}/__prev.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó de arrancar: '+dom.slice(-300));
    return {R:JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&')),puertoB:srvB&&srvB.address().port};
  }finally{srvA.close();if(srvB)srvB.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
}

testNav('vista previa de impresión: una hoja externa cuyas reglas no se pueden leer (otro origen, como file://) se enlaza en el iframe en vez de saltarse',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:150000},async()=>{
  assert.ok(CSS.length>0,'index.html no enlaza ningún css/…');
  const {R,puertoB}=await abre(true);
  assert.equal(R.fallo,undefined,'fallo en la página: '+R.fallo);
  assert.equal(R.ilegibles,CSS.length,'las hojas de otro origen deberían ser ilegibles (SecurityError): se ha simulado mal el otro origen');
  assert.deepEqual(R.links,CSS.map(f=>`http://127.0.0.1:${puertoB}/${f}`),'cada hoja ilegible debe enlazarse en la vista previa, en su orden');
  assert.equal(R.sandbox,'allow-same-origin','con hojas enlazadas el marco necesita su origen (y sigue sin scripts)');
  assert.ok(!/allow-scripts/.test(R.sandbox));
  assert.ok(R.html,'la hoja a imprimir debe ir en el marco');
  assert.ok(!R.links.some(l=>/fonts\.googleapis/.test(l)),'las hojas de fuera (Google Fonts) se siguen saltando');
});

testNav('vista previa de impresión: con las hojas de mismo origen se copian sus reglas, sin enlaces y con el marco sin permisos',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:150000},async()=>{
  const {R}=await abre(false);
  assert.equal(R.fallo,undefined,'fallo en la página: '+R.fallo);
  assert.equal(R.ilegibles,0);assert.equal(R.legibles,CSS.length);
  assert.deepEqual(R.links,[],'si las reglas se leen no hay que enlazar nada (y las hojas de fuera, como Google Fonts, se saltan)');
  assert.equal(R.sandbox,'','el marco sigue sin permisos');
  assert.ok(R.reglas>100000,'las reglas de las hojas externas deben ir copiadas en la vista previa (ahora '+R.reglas+' caracteres)');
  assert.ok(R.html);
  assert.deepEqual(R.err,[],'errores de página');
});
