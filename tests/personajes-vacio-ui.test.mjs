// Personajes sin ningún personaje: entrar en la vista abre ya «Nuevo personaje» (el selector de los tres métodos), cancelar deja la lista vacía
// sin volver a abrirlo y, con algún personaje, se ve la lista de siempre.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest} from './lib.mjs';
import {testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const q=s=>document.querySelector(s),body=()=>document.getElementById('pj-body');
  const metodos=()=>document.querySelectorAll('#pj-body .pjmet-op').length;
  try{
    await wait(1500);
    if(!pjCargado)pjLoad();
    ok('se empieza sin personajes',PJ.length+PJC.length===0);
    location.hash='#personajes';await wait(400);
    ok('sin personajes, entrar en Personajes abre el selector de los tres métodos',metodos()===3&&pjEdit==='new');
    q('#pj-body [data-act="pjcancel"]').click();await wait(300);
    ok('cancelar deja la lista vacía con su botón «+ Nuevo personaje»',metodos()===0&&pjEdit===null&&body().textContent.includes('Todavía no has creado ninguno.')&&!!q('[data-act="pjnew"]')&&!q('#view-personajes .vhead .inline').hidden);
    await wait(600);
    ok('y no se vuelve a abrir solo',metodos()===0&&pjEdit===null);
    location.hash='#inicio';await wait(300);location.hash='#personajes';await wait(400);
    ok('al volver desde otra vista, sin personajes, se abre otra vez',metodos()===3);
    q('#pj-body [data-act="pjcancel"]').click();await wait(300);
    PJC.push(Ficha.norm({v:1,id:'c1',nombre:'Lyra',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}]}));
    location.hash='#inicio';await wait(300);location.hash='#personajes';await wait(400);
    ok('con un personaje, entrar en Personajes enseña la lista y no el selector',metodos()===0&&pjEdit===null&&!!q('#pj-body .pl-libro .pl-fila')&&body().textContent.includes('Lyra'));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__pjvacio.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('sin personajes, Personajes abre ya «Nuevo personaje»; cancelar no lo reabre',{manual:true,skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-pjvacio-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=30000','--dump-dom',`http://127.0.0.1:${port}/__pjvacio.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=6,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
