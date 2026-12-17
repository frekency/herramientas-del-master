// Relaciones en la interfaz (js/vistas/relaciones.js y crear-nota.js; vale en la app y en la web): el panel «Relacionadas» de una nota (menciona, mencionada en,
// [[enlaces]] por crear), «Crear nota» desde un texto seleccionado (el texto pasa a [[enlace]]) y un [[enlace]] sin destino que pregunta el tipo y crea la nota.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,ACCESO_JS,testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Rhiavel',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}]}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  try{
    await wait(1500);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);}
    const e=Notas.nuevo('npc','Euterpe');CP.push(e);
    const s=Notas.nuevo('sesion','Sesión uno');s.texto='Rhiavel habló con Euterpe en el Faro Viejo. Luego [[Dama Gris]] llegó.';CP.push(s);cpDirty=true;cpFlush();
    location.hash='#campana';await wait(800);location.hash=Notas.href(s);await wait(800);
    const box=()=>document.querySelector('#cp-det .cprelbox');
    ok('el panel «Relacionadas» se ve en la nota',!!box()&&!box().hidden);
    ok('menciona a Rhiavel (personaje) y a Euterpe (nota) sin corchetes',/Rhiavel/.test(box().textContent)&&/Euterpe/.test(box().textContent));
    ok('el [[enlace]] sin destino queda por crear',!!box().querySelector('a.wl.nuevo[data-nuevo="Dama Gris"]'));
    cpSel=e.id;cpRenderDet();
    ok('el PNJ muestra en qué nota lo mencionan',/Mencionada en/.test(box().textContent)&&/Sesión uno/.test(box().textContent));
    // seleccionar un texto: aparece «Crear nota» y el texto pasa a [[enlace]]
    cpSel=s.id;cpEdit=true;cpRenderDet();await wait(300);
    const ta=document.querySelector('#cp-det textarea[data-cpf="texto"]');ta.focus();
    const i=ta.value.indexOf('Faro Viejo');ta.setSelectionRange(i,i+10);
    document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:300,clientY:300}));await wait(300);
    const bt=document.querySelector('.crn-btn');
    ok('aparece el botón «Crear nota» junto a la selección',!!bt&&!bt.hidden);
    bt.click();await wait(400);
    const d=document.querySelector('dialog.crn');
    ok('el diálogo propone el texto como nombre',!!d&&d.querySelector('.askin').value==='Faro Viejo');
    d.querySelector('input[value="lugar"]').checked=true;d.querySelector('form').requestSubmit();await wait(500);
    const lugar=CP.find(x=>x.nombre==='Faro Viejo');
    ok('la nota se crea con el tipo elegido',!!lugar&&lugar.tipo==='lugar');
    ok('el texto seleccionado pasa a [[Faro Viejo]]',/\\[\\[Faro Viejo\\]\\]/.test(cpGet(s.id).texto));
    await wait(1000);
    ok('el panel ya lista la nota nueva',/Faro Viejo/.test(box().textContent));
    // un [[enlace]] sin destino: pregunta el tipo y crea
    cpEdit=false;cpRenderDet();await wait(300);
    document.querySelector('#cp-det a.wl.nuevo').click();await wait(400);
    const d2=document.querySelector('dialog.crn');
    ok('pulsar un enlace por crear abre el diálogo con su nombre',!!d2&&d2.querySelector('.askin').value==='Dama Gris');
    d2.querySelector('input[value="npc"]').checked=true;d2.querySelector('form').requestSubmit();await wait(600);
    ok('crea el PNJ',CP.some(x=>x.nombre==='Dama Gris'&&x.tipo==='npc'));
  }catch(e){window.__err.push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err;const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__relaciones.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}
async function corre(){
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-rel-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--window-size=1920,1080',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__relaciones.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=12,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
}
testNav('relaciones: panel «Relacionadas», crear nota desde una selección y enlaces por crear',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},()=>corre());
