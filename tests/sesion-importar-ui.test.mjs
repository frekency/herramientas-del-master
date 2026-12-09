// Importar una sesión completa desde un .json, en el navegador: «+ Nueva sesión» → Importar sesión desde un archivo → pegar → Importar.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const click=async sel=>{const b=document.querySelector(sel);if(!b)throw new Error('no hay '+sel);b.click();await wait(200);};
  try{
    await wait(1200);
    location.hash='#campana/sesion';await wait(500);
    await click('#view-campana [data-act="cpnew"]');
    ok('«+ Nueva sesión» ofrece importar desde un archivo',!!document.querySelector('#sesmodal [data-act="sesimport"]'));
    await click('#sesmodal [data-act="sesimport"]');
    ok('se abre el diálogo de importar con su plantilla',!!document.getElementById('sim-txt')&&!!document.querySelector('#sesmodal [data-act="simej"]'));
    // el resumen se escribe en el diálogo y el prompt sale montado con él (sin portapapeles en el navegador sin cabeza: queda en un cuadro)
    ok('el diálogo trae el cuadro del resumen y «Copiar prompt para Claude»',!!document.getElementById('sim-resumen')&&!!document.querySelector('#sesmodal [data-act="simcopia"]'));
    await click('#sesmodal [data-act="simcopia"]');
    ok('sin resumen no copia nada y avisa',!document.getElementById('sim-prompt')&&/Escribe primero tu resumen/.test(document.getElementById('toast').textContent));
    {const ta=document.getElementById('sim-resumen');ta.value='Los héroes llegan a Puerto Gris.';ta.dispatchEvent(new Event('input',{bubbles:true}));}
    let copiado=null;try{Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{copiado=t;return Promise.resolve();}},configurable:true});}catch{}
    await click('#sesmodal [data-act="simcopia"]');await wait(200);
    ok('el prompt copiado lleva el formato y el resumen',typeof copiado==='string'&&/hdm-sesion/.test(copiado)&&/Los héroes llegan a Puerto Gris.$/.test(copiado));
    // lo escrito se conserva si se cierra y se vuelve a abrir
    await click('#sesmodal [data-act="sesclose"]');await click('#view-campana [data-act="cpnew"]');await click('#sesmodal [data-act="sesimport"]');
    ok('el resumen escrito se conserva al reabrir el diálogo',document.getElementById('sim-resumen').value==='Los héroes llegan a Puerto Gris.');
    // la respuesta de un chat (con vallas y frases) se importa tal cual
    {const V=String.fromCharCode(96).repeat(3),NL=String.fromCharCode(10);document.getElementById('sim-txt').value='Aquí la tienes:'+NL+V+'json'+NL+JSON.stringify({formato:'hdm-sesion',version:1,sesion:{nombre:'Respuesta de chat'}})+NL+V;}
    await click('#sesmodal [data-act="simgo"]');await wait(400);
    ok('importa la respuesta de un chat con vallas de código',CP.some(i=>i.tipo==='sesion'&&i.nombre==='Respuesta de chat'));
    await click('#sesmodal [data-act="sesclose"]');CP=CP.filter(i=>i.nombre!=='Respuesta de chat');cpDirty=true;cpFlush();
    await click('#view-campana [data-act="cpnew"]');await click('#sesmodal [data-act="sesimport"]');
    // JSON roto: no entra nada
    document.getElementById('sim-txt').value='{roto';await click('#sesmodal [data-act="simgo"]');await wait(200);
    ok('un JSON roto se explica y no importa nada',/JSON válido/.test(document.getElementById('sim-res').textContent)&&CP.length===0);
    // la plantilla de ejemplo se importa
    document.getElementById('sim-txt').value=JSON.stringify(SesionIO.ejemplo());await click('#sesmodal [data-act="simgo"]');await wait(400);
    const ses=CP.find(i=>i.tipo==='sesion');
    ok('crea la sesión, sus PNJ, lugares y misión',!!ses&&ses.nombre==='La emboscada del Camino Real'&&CP.filter(i=>i.tipo==='npc').length===1&&CP.filter(i=>i.tipo==='lugar').length===2&&CP.filter(i=>i.tipo==='mision').length===1);
    ok('crea el encuentro y la escena de combate lo enlaza',PRESETS.length===1&&ses.campos.escenas[1].enc[0]===PRESETS[0].id&&PRESETS[0].items.length===5);
    ok('queda guardado en la campaña y en los encuentros',JSON.parse(Store.get(CPKEY)).items.length===CP.length&&JSON.parse(localStorage.getItem(EKEY)||Store.get(EKEY)||'[]').length===1);
    ok('el diálogo enseña el resumen y «Abrir la sesión»',/Sesión importada/.test(document.getElementById('ses-body').textContent)&&!!document.querySelector('#sesmodal [data-act="simabrir"]'));
    await click('#sesmodal [data-act="simabrir"]');await wait(500);
    ok('abre la sesión importada',location.hash==='#campana/sesion/'+ses.id&&document.getElementById('sesmodal').hidden);
    // importarla otra vez no duplica lo de apoyo ni los encuentros, y avisa de la sesión repetida
    await click('#view-campana [data-act="cpnew"]');await click('#sesmodal [data-act="sesimport"]');
    document.getElementById('sim-txt').value=JSON.stringify(SesionIO.ejemplo());await click('#sesmodal [data-act="simgo"]');await wait(400);
    ok('reimportar no duplica PNJ, lugares ni encuentros',CP.filter(i=>i.tipo==='npc').length===1&&CP.filter(i=>i.tipo==='lugar').length===2&&PRESETS.length===1&&CP.filter(i=>i.tipo==='sesion').length===2);
    ok('avisa de que ya había una sesión con ese nombre',/ya tenías una sesión/.test(document.getElementById('ses-body').textContent));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__importar.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('importar una sesión completa desde un .json',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-imp-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__importar.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=14,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
