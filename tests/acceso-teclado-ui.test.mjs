// El acceso (el libro cerrado con llave) con el teclado en pantalla del móvil: el teclado se pone encima de la página y se come media pantalla, así que el libro mide
// lo que queda a la vista (visualViewport) y se desplaza hasta el campo con foco y su botón: «Enviar código» en el primer paso y la llave en el segundo
// (laTecladoMide en js/cuenta/campanas-cuentas-y-sincronizacion.js).
// El navegador sin cabeza no tiene teclado: se simula un visualViewport que se encoge por abajo, como en Chrome y Safari de móvil. La ventana no baja de ~492 px de
// ancho, pero el alto es el que cuenta. Necesita Edge o Chrome (variable BROWSER); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,testNav} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
(()=>{const v=Object.assign(new EventTarget(),{height:innerHeight,width:innerWidth,offsetTop:0,offsetLeft:0,scale:1});Object.defineProperty(window,'visualViewport',{value:v,configurable:true});window.__vv=v;})();localStorage.clear();</script>`;
const tail=KB=>`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]),q=s=>document.querySelector(s);
  try{
    await wait(2500);
    acOpen('in');await wait(600);const sr=document.getElementById('ac-sinred');if(sr)sr.hidden=true;   // sin conexión a internet en las pruebas: el aviso taparía los campos
    const raiz=q('#libro-acceso'),v=window.__vv;
    ok('el libro de acceso está montado',document.getElementById('acctmodal').classList.contains('la-on'));
    ok('sin teclado el libro no se ajusta',!raiz.hasAttribute('data-teclado'));
    v.height=innerHeight-${KB};v.dispatchEvent(new Event('resize'));   // sale el teclado
    q('#ac-in-mail').focus();await wait(900);
    ok('con el teclado el libro ocupa solo la ventana visual',raiz.hasAttribute('data-teclado')&&Math.abs(raiz.getBoundingClientRect().height-v.height)<=1);
    const dentro=s=>{const b=q(s).getBoundingClientRect();return b.height>0&&b.top>=-1&&b.bottom<=v.height+1;};
    ok('el correo queda a la vista sobre el teclado',dentro('#ac-in-mail'));
    ok('«Enviar código» queda a la vista sobre el teclado',dentro('#acctmodal [data-pane="in"] .btn.primary'));
    q('#ac-in-mail').value='ana@ejemplo.com';acPane('codigo');q('#ac-cod').focus({preventScroll:true});await wait(900);   // como acPideCodigo al mandarlo: el teclado sigue abierto
    ok('el código queda a la vista sobre el teclado',dentro('#ac-cod'));
    ok('la llave queda a la vista sobre el teclado',dentro('#la-llave'));
    v.height=innerHeight;v.dispatchEvent(new Event('resize'));await wait(400);   // se cierra
    ok('al cerrarse el teclado el libro vuelve a su medida',!raiz.hasAttribute('data-teclado')&&!raiz.style.getPropertyValue('--la-vv-h')&&!raiz.style.getPropertyValue('--la-alto'));
    v.scale=2;v.height=innerHeight/2;v.dispatchEvent(new Event('resize'));await wait(300);   // un pellizco de zoom no es un teclado
    ok('un zoom con los dedos no se toma por un teclado',!raiz.hasAttribute('data-teclado'));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  R.err=window.__err||[];const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(KB){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__acceso-teclado.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,tail(KB)));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

async function corre(W,H,KB){
  const srv=await serve(KB),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-kb-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',`--window-size=${W},${H}`,
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__acceso-teclado.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=9,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
}

for(const [W,H,KB] of [[390,844,300],[375,667,260],[360,640,280]])
  testNav(`acceso con teclado en pantalla de ${KB} px en un móvil de ${W}×${H}: correo, código y llave a la vista`,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},()=>corre(W,H,KB));
