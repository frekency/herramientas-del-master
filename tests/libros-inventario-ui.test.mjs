// Libros del inventario: se añaden del compendio, se consultan y solo se escriben con una pluma, en el navegador.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)
import {MANUAL_JS} from './lib.mjs';
import {testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}]}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const click=async sel=>{const b=document.querySelector(sel);if(!b)throw new Error('no hay '+sel);b.click();await wait(150);};
  const setv=(sel,v)=>{const i=document.querySelector(sel);if(!i)throw new Error('no hay '+sel);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));};
  try{
    await wait(1500);
    ${MANUAL_JS}
    const F=()=>PJC.find(x=>x.id==='c1'),lib=()=>F().inventario.find(i=>i.n==='Libro'),modal=()=>document.getElementById('pjmodal');
    location.hash='#personajes/c1';await wait(800);
    setv('#pji-c','Libro');await click('[data-act="pjinvcomp"]');
    ok('el Libro del manual entra al inventario como libro (ejemplar propio)',lib()&&lib().lib===true&&lib().q===1);
    ok('su fila tiene «Abrir libro»',!!document.querySelector('[data-act="pjlibabrir"][data-id="'+lib().id+'"]'));
    setv('#pji-c','Libro');await click('[data-act="pjinvcomp"]');
    ok('un segundo libro no se suma al primero',F().inventario.filter(i=>i.n==='Libro').length===2);
    await click('[data-act="pjlibabrir"][data-id="'+lib().id+'"]');
    ok('«Abrir libro» abre la ventana con el índice vacío',!modal().hidden&&!!modal().querySelector('.pjlib')&&/Todavía no hay nada escrito/.test(modal().textContent));
    ok('sin pluma no se puede escribir, pero se avisa',modal().querySelector('[data-act="pjlibnueva"]').disabled&&/pluma/.test(modal().querySelector('.pjlib-aviso').textContent));
    await click('#pjmodal [data-act="pjclose"]');
    setv('#pji-c','Pluma');await click('[data-act="pjinvcomp"]');
    await click('[data-act="pjlibabrir"][data-id="'+lib().id+'"]');
    ok('con pluma, «Nueva entrada» se activa y no hay aviso',!modal().querySelector('[data-act="pjlibnueva"]').disabled&&!modal().querySelector('.pjlib-aviso'));
    await click('#pjmodal [data-act="pjlibnueva"]');
    await click('#pjmodal [data-act="pjlibguardar"]');
    ok('sin título no se guarda',!(F().libros[lib().id]||[]).length);
    setv('#pjlib-t','Balada del lobo gris');setv('#pjlib-x','Corre el lobo\\npor la nieve');await click('#pjmodal [data-act="pjlibguardar"]');
    {const L=F().libros[lib().id]||[];
     ok('la entrada queda guardada en la ficha, no en el inventario',L.length===1&&L[0].t==='Balada del lobo gris'&&L[0].x==='Corre el lobo\\npor la nieve'&&!('pag' in lib()));
     ok('tras guardar se lee la entrada con sus saltos de línea',modal().querySelector('.pjlib-pag h3').textContent==='Balada del lobo gris'&&modal().querySelector('.pjlib-txt').textContent==='Corre el lobo\\npor la nieve');}
    await click('#pjmodal [data-act="pjlibnueva"]');setv('#pjlib-t','Himno del alba');await click('#pjmodal [data-act="pjlibguardar"]');
    ok('hay dos entradas en el índice',modal().querySelectorAll('.pjlib-l>li').length===2);
    setv('#pjlib-q','lobo');
    ok('el buscador filtra por título y por texto sin repintar',[...modal().querySelectorAll('.pjlib-l>li')].filter(li=>!li.hidden).length===1);
    setv('#pjlib-q','zzz');ok('sin coincidencias sale el aviso',!modal().querySelector('.pjlib-sin').hidden);
    setv('#pjlib-q','');
    await click('#pjmodal .pjlib-l>li:first-child .pjlib-e');await click('#pjmodal [data-act="pjlibeditar"]');
    setv('#pjlib-x','Corre el lobo, aúlla la luna');await click('#pjmodal [data-act="pjlibguardar"]');
    ok('corregir cambia el texto sin duplicar la entrada',F().libros[lib().id].length===2&&F().libros[lib().id][0].x==='Corre el lobo, aúlla la luna');
    await click('#pjmodal [data-act="pjlibpreborrar"]');
    ok('borrar pide confirmar',!!modal().querySelector('[data-act="pjlibborrar"]'));
    await click('#pjmodal [data-act="pjlibborrar"]');
    ok('borrada la entrada queda la otra',F().libros[lib().id].length===1&&F().libros[lib().id][0].t==='Himno del alba');
    await click('#pjmodal [data-act="pjclose"]');
    ok('quitar un libro con texto pide confirmar',document.querySelector('[data-act="pjinvdel"][data-id="'+lib().id+'"]').hasAttribute('data-confirm'));
    const id=lib().id;await click('[data-act="pjinvdel"][data-id="'+id+'"]');
    ok('antes de quitarlo sale la confirmación y el libro sigue',!document.getElementById('cpop').hidden&&F().inventario.some(i=>i.id===id));
    await click('#cpop [data-cp="yes"]');await wait(200);
    ok('al quitarlo se va también su texto',!F().inventario.some(i=>i.id===id)&&!F().libros[id]);
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;
function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__libros.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('libros del inventario: consultar y escribir con pluma',{manual:true,skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-lib-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__libros.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=18,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
