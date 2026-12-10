// D6: «Nuevo» no crea nada hasta que se modifica algo. Una nota de campaña nueva («+ Nuevo PNJ», «+ Nuevo lugar»…), una tabla aleatoria
// nueva y una fila añadida y vacía (escena, objetivo, objeto…) se ven para escribir, pero no se guardan ni se suben mientras no tengan
// contenido; salir sin tocar nada las descarta en silencio, y escribir una letra las crea sin saltos de foco. Dos pasadas: 1440×900 y 390×844.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, los tests se saltan.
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

test('el borrador de nota y de tabla están en index.html y no tocan cpNew (la sesión y los enlaces [[…]] siguen creando al momento)',()=>{
  assert.match(PAGE,/let cpBorr=null;/);assert.match(PAGE,/let tbBorr=null[,;]/);
  assert.match(PAGE,/function cpNew\(tipo,nombre\)\{\n  const it=Notas\.nuevo\(tipo,nombre\|\|''\);[^\n]*\n  CP\.push\(it\);_set_cpDirty\(true\);cpFlush\(\);return it;/,'cpNew sigue creando y guardando');
  assert.match(PAGE,/Notas\.guardar\(CP\.map\(cpSinVacias\)\)/,'lo guardado va sin filas vacías');
  assert.match(PAGE,/const il=cpSinVacias\(i\);m\['nota:'\+i\.id\]=il;/,'lo que se sube, también');
});

const STORE={};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const q=s=>document.querySelector(s),go=async h=>{location.hash=h;await wait(700);};
  const click=async(sel,ms)=>{const b=q(sel);if(!b)throw new Error('no hay '+sel);b.click();await wait(ms||600);};
  const typeIn=async(sel,v)=>{const i=typeof sel==='string'?q(sel):sel;if(!i)throw new Error('no hay '+sel);i.focus();i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));await wait(100);};
  const guardadas=()=>(JSON.parse(Store.get(CPKEY)||'{"items":[]}').items||[]);
  const subidas=()=>Object.keys(scSnapshot()).filter(k=>k.startsWith('nota:'));
  const tablas=()=>JSON.parse(localStorage.getItem('combat-tables-v1')||'[]')||[];
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=document.getElementById('intro');if(it)it.hidden=true;await wait(100);}
    PREFS.efectos=false;   // desde 900 px el cambio de libro lleva su efecto (cierre y apertura, o el tope de 3,5 s con el tiempo virtual): el flujo va sin Efectos, con el cambio en el acto
    // ---- notas de campaña
    await go('#campana/npc');
    if(!cpLoaded){cpLoad();cpLoaded=true;}
    {const a=Notas.nuevo('npc','Sildar');a.texto='Caballero de la Alianza.';CP.push(a);cpDirty=true;cpFlush();renderCampana();await wait(200);}
    const n0=CP.length,g0=Store.get(CPKEY),s0=subidas().length,l0=document.querySelectorAll('#cp-items li a').length;
    await click('#view-campana [data-act="cpnew"]',900);
    const b1=cpSel;
    ok('«+ Nuevo PNJ» abre la ficha vacía con el foco en el nombre',!!b1&&!!cpGet(b1)&&location.hash===Notas.href(cpGet(b1))&&document.activeElement===q('#cp-det .cptitle'));
    ok('mientras es borrador no está en la lista, ni guardada, ni en lo que se sube',CP.length===n0&&!CP.some(i=>i.id===b1)&&document.querySelectorAll('#cp-items li a').length===l0&&Store.get(CPKEY)===g0&&subidas().length===s0);
    await click('#cp-det [data-act="cpadd"][data-f="eventos"]',300);
    ok('añadir una fila vacía no la convierte en nota',CP.length===n0&&!!cpBorr);
    await go('#campana/lugar');
    ok('salir a otro apartado sin tocar nada la descarta, sin aviso',!cpBorr&&!cpGet(b1)&&CP.length===n0&&Store.get(CPKEY)===g0);
    await go('#campana/npc');
    ok('y al volver no aparece',document.querySelectorAll('#cp-items li a').length===l0);
    await click('#view-campana [data-act="cpnew"]',900);await go('#inicio');await go('#campana/npc');
    ok('salir de la vista también la descarta; descartar es idempotente',!cpBorr&&CP.length===n0&&Store.get(CPKEY)===g0&&subidas().length===s0);
    await click('#view-campana [data-act="cpnew"]',900);
    const b2=cpSel,ti=q('#cp-det .cptitle');await typeIn(ti,'B');
    ok('escribir una letra la crea al momento: en la lista y en lo que se sube, sin perder el foco',CP.some(i=>i.id===b2)&&!cpBorr&&document.querySelectorAll('#cp-items li a').length===l0+1&&document.activeElement===ti&&subidas().includes('nota:'+b2));
    await wait(600);
    ok('y queda guardada con su id',guardadas().some(i=>i.id===b2&&i.nombre==='B'));
    await click('#view-campana [data-act="cpnew"]',900);
    const b3=cpSel;await typeIn('#cp-det textarea[data-cpf="texto"]','x');await wait(600);
    ok('escribir en el cuerpo también la crea',guardadas().some(i=>i.id===b3&&i.texto==='x'));
    // ---- una fila vacía (objetivo de misión) no se guarda ni se sube
    {const m=Notas.nuevo('mision','El rescate');m.texto='a';CP.push(m);cpDirty=true;cpFlush();await go(Notas.href(m));
      await click('#cp-det [data-act="cpadd"][data-f="objetivos"]',600);
      ok('la fila nueva se ve y tiene el foco',cpGet(m.id).campos.objetivos.length===1&&document.activeElement===q('#cp-det [data-cpck="objetivos:0:t"]'));
      ok('vacía, no se guarda ni se sube',guardadas().find(i=>i.id===m.id).campos.objetivos.length===0&&scSnapshot()['nota:'+m.id].campos.objetivos.length===0);
      await typeIn('[data-cpck="objetivos:0:t"]','Hablar con Sildar');await wait(600);
      ok('con texto, sí',guardadas().find(i=>i.id===m.id).campos.objetivos[0].t==='Hablar con Sildar'&&scSnapshot()['nota:'+m.id].campos.objetivos.length===1);
      await click('#cp-det [data-act="cpadd"][data-f="objetivos"]',300);await go('#campana/npc');
      ok('salir con una fila vacía no la guarda',guardadas().find(i=>i.id===m.id).campos.objetivos.length===1);}
    // ---- tablas aleatorias (D8: en su libro, #compendio/tablas; «+ Nueva tabla» es #cm-new)
    await go('#compendio/tablas');
    const t0=TABLES.length,lt0=tablas().length,filas=()=>document.querySelectorAll('#cm-list tr.sprow').length,f0=filas();
    await click('#cm-new[data-act="tbnew"]',900);
    ok('«+ Nueva tabla» abre el editor sin crear la tabla',!!q('#tb-n')&&!!tbBorr&&TABLES.length===t0&&tablas().length===lt0&&filas()===f0&&location.hash==='#compendio/tablas/nueva-tabla');
    await click('#tb-main [data-act="tbroll"][data-k="1"]',300);
    ok('tirar en ella no la crea',TABLES.length===t0&&!!tbBorr);
    await go('#inicio');await go('#compendio/tablas');
    ok('salir sin tocar nada la descarta',!tbBorr&&TABLES.length===t0&&tablas().length===lt0);
    await click('#cm-new',900);await click('#cm-new',900);
    ok('descartar es idempotente (otra nueva encima)',TABLES.length===t0&&tablas().length===lt0);
    const celda=q('[data-tbc][data-r="0"]');await typeIn(celda,'O');
    ok('escribir en una celda la crea y la pone en el índice del libro, sin perder el foco',TABLES.length===t0+1&&!tbBorr&&filas()===f0+1&&document.activeElement===celda);
    await wait(500);
    ok('y la guarda',tablas().length===lt0+1);
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__borradores.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

const pasada=(nombre,w,h)=>testNav(nombre,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-borr-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,`--window-size=${w},${h}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__borradores.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=19,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
pasada('borradores a 1440×900: nota, fila vacía y tabla no se crean hasta que se escribe algo',1440,900);
pasada('borradores a 390×844',390,844);
