// Pestaña Monturas de la hoja del personaje en el navegador: añadir una del manual o propia, editarla y pasar objetos entre inventarios.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)
import {testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}],
  inventario:[{id:'i1',n:'Soga de prueba',q:3,peso:5},{id:'i2',n:'Yunque de prueba',q:1,peso:500},{id:'i3',n:'Pienso de prueba',q:10,peso:1}]}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const F=()=>PJC.find(x=>x.id==='c1'),pan=()=>document.querySelector('.pjpan[data-p="monturas"]');
  const click=async sel=>{const b=document.querySelector(sel);if(!b)throw new Error('no hay '+sel);b.click();await wait(150);};
  const setv=async(sel,v,ev)=>{const i=document.querySelector(sel);if(!i)throw new Error('no hay '+sel);i.value=v;i.dispatchEvent(new Event(ev||'change',{bubbles:true}));await wait(150);};
  try{
    await wait(1200);
    pjReint=99;   // aquí no hay datos de clase: que la hoja no se repinte sola cada segundo esperándolos (borraría lo que se escribe)
    location.hash='#personajes/c1';await wait(500);
    ok('la hoja tiene la pestaña Monturas, entre Inventario y Notas',[...document.querySelectorAll('.pjtab')].map(x=>x.dataset.t).join().includes('inventario,monturas,notas'));
    await click('.pjtab[data-t="monturas"]');
    ok('sin monturas: aviso y formulario de alta abierto con las 8 del manual',/Todavía no tienes ninguna montura/.test(pan().textContent)&&document.querySelectorAll('#pjm-t option').length===8&&document.querySelector('.pjmalta').open);
    // del manual
    await setv('#pjm-t','Mula');await setv('#pjm-n','Paco','input');await click('[data-act="pjmontadd"]');
    ok('montura del manual añadida con su capacidad (210 kg)',F().mnt.length===1&&F().mnt[0].nombre==='Paco'&&F().mnt[0].cap===210&&/210 kg/.test(pan().textContent));
    ok('se ve su ficha: nombre, descripción, imagen y los dos inventarios',!!pan().querySelector('[data-pjmf="nombre"]')&&!!pan().querySelector('[data-pjmf="desc"]')&&!!pan().querySelector('[data-pjmimg]')&&pan().querySelectorAll('.pjmcol').length===2);
    await setv('[data-pjmf="nombre"]','Trueno');await setv('[data-pjmf="desc"]','Mula gris y terca');
    ok('nombre y descripción se guardan',F().mnt[0].nombre==='Trueno'&&F().mnt[0].desc==='Mula gris y terca');
    // perfil para el mapa y sentidos
    ok('trae el perfil de su tipo',F().mnt[0].pg===F().mnt[0].pgMax&&pan().querySelector('[data-pjmf="ca"]').value===String(Ficha.MONTURAS.find(m=>m[0]==='Mula')[3].ca));
    await setv('[data-pjmf="pg"]','4');await setv('[data-pjmf="vel"]','15 m');await setv('[data-pjmf="vis.osc"]','9');
    ok('PG, velocidad y sentidos se guardan',F().mnt[0].pg===4&&F().mnt[0].vel==='15 m'&&F().mnt[0].vis.osc===9);
    pan().querySelector('[data-pjmf="vis.osc"]').closest('.visc').querySelector('[data-visauto]').click();await wait(200);
    ok('«Volver a lo automático» quita lo puesto a mano',!F().mnt[0].vis);
    // pasar objetos
    ok('el yunque no cabe: su botón está desactivado',pan().querySelector('[data-act="pjmontpasar"][data-id="i2"]').disabled);
    document.querySelector('[data-act="pjmontpasar"][data-id="i3"]').closest('li').querySelector('.pjmq').value='4';
    await click('[data-act="pjmontpasar"][data-dir="a"][data-id="i3"]');
    ok('4 raciones pasan a la montura y 6 quedan en el inventario',F().mnt[0].inv[0].q===4&&F().inventario.find(i=>i.id==='i3').q===6);
    ok('la carga de la montura sube: 4 kg de 210',/4 kg\\s*\\/\\s*210 kg/.test(pan().textContent));
    await click('[data-act="pjmontpasar"][data-dir="a"][data-id="i1"]');
    ok('sin cantidad elegida pasa todo lo que cabe (3 cuerdas)',!F().inventario.some(i=>i.id==='i1')&&F().mnt[0].inv.some(i=>i.n==='Soga de prueba'&&i.q===3));
    await click('[data-act="pjmontpasar"][data-dir="de"]');
    ok('«Recuperar» devuelve todo el pienso (4) al inventario, donde se suma a las 6 que quedaban',F().mnt[0].inv.length===1&&F().mnt[0].inv[0].n==='Soga de prueba'&&F().inventario.find(i=>i.id==='i3').q===10);
    // propia
    await setv('#pjm-pn','Carro','input');await setv('#pjm-pc','300','input');await click('[data-act="pjmontnew"]');
    ok('montura propia con la capacidad elegida y editable',F().mnt.length===2&&F().mnt[1].tipo===''&&F().mnt[1].cap===300&&!!pan().querySelector('[data-pjmf="cap"]'));
    ok('con dos monturas salen los botones para elegir',pan().querySelectorAll('[data-act="pjmontsel"]').length===2);
    await click('[data-act="pjmontsel"][data-id="'+F().mnt[0].id+'"]');
    ok('se cambia de montura',/Trueno/.test(pan().querySelector('.pjmont h3').textContent));
    // quitar
    document.querySelector('[data-act="pjmontdel"]').dataset.armed='1';await click('[data-act="pjmontdel"]');await wait(200);
    ok('quitar la montura devuelve lo que llevaba al inventario',F().mnt.length===1&&F().mnt[0].nombre==='Carro'&&F().inventario.some(i=>i.n==='Soga de prueba'&&i.q===3));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__monturas.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('la pestaña Monturas: alta, edición y paso de objetos entre inventarios',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-mo-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__monturas.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=14,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
