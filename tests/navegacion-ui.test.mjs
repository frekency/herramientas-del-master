// Navegación en cuatro bloques: barra, enlaces secundarios, punto/píldora del combate y vista de jugador, a 390 y 1440 px.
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

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
/* Navegación en cuatro bloques (antes su propio arranque, a la ventana por omisión): cada vista dice su bloque en <html data-blk> (lo lee la barra
   baja de la app) y el jugador no ve lo del máster. Va dentro de la pasada de cada ancho, tras lo de la cabecera. Tanda 5: sin la barra de
   secciones (.pagenav); las secciones son las cintas del catálogo. La portada (catálogo), las pestañas de Campaña y la píldora del combate
   ya los miran grimorio-portada-ui, grimorio-campana-ui, campana-jugador-ui, mapas-tacticos-ui y libro-combate-apertura-ui. */
const BLOQUES=`{
    const blk=()=>document.documentElement.dataset.blk||'';
    await go('#inicio');
    ok('sin barra de secciones y ningún bloque en la portada',!document.querySelector('.pagenav')&&blk()==='');
    await go('#campana/sesion');
    ok('la sesión es del bloque Campaña',blk()==='campana');
    await go('#combate');
    ok('el combate pertenece a Campaña',blk()==='campana');
    ok('sin menú «Más»: el modo seguro, el bloqueo y la versión están en Preferencias',!document.getElementById('navmore')&&['safe-btn','lock-btn'].every(id=>document.getElementById(id).closest('#mm-prefs'))&&!!document.querySelector('#mm-prefs a.navver[href="#cambios"]'));   // tanda 3b: Preferencias, sección de la página Cuenta del libro Mesa del máster
    await go('#jugadores');
    ok('los jugadores de la campaña son de Campaña',blk()==='campana');
    await go('#personajes');
    ok('Personajes es su bloque',blk()==='personajes');
    await go('#compendio/conjuros');
    ok('el compendio es su bloque',blk()==='compendio');
    await go('#referencia');
    ok('la referencia es del Compendio',blk()==='compendio');
    await go('#mesa-master/cuenta');
    ok('el libro Mesa del máster es del bloque de la Mesa (la barra baja de la app lo llama «Mesa»)',blk()==='utilidades');
    // tanda 4: sin la pantalla Utilidades: #utilidades lleva al catálogo con la cinta Mesa del máster
    await go('#utilidades');
    ok('#utilidades lleva al catálogo, cinta Mesa del máster',location.hash==='#inicio'&&!document.getElementById('view-utilidades')&&document.querySelector('#gr-estanteria .cat-cinta[aria-selected="true"]')?.dataset.catSec==='mesa');
    // D8: Tablas es un libro del compendio; #tablas (marcadores antiguos) lleva a él
    await go('#tablas');
    ok('#tablas lleva al libro de Tablas, que es del Compendio',location.hash==='#compendio/tablas'&&blk()==='compendio'&&!document.getElementById('view-compendio').hidden&&document.querySelector('#view-compendio .gk-libro').dataset.gklibro==='tablas');
    // jugador: sin combate, mesa, tablas ni módulos
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');
    // (tanda 4: sin Utilidades ni los atajos de la portada de bloques, que eran lo que el jugador no veía; la cuenta y las preferencias son una página de «Mi mesa»)
    await go('#mesa-master/cuenta');
    ok('el jugador conserva preferencias y cuenta',location.hash==='#mesa-master/cuenta'&&!document.getElementById('mm-prefs').closest('[hidden]'));
    await go('#combate');
    ok('el jugador no entra en el combate',location.hash==='#inicio');
    Store.campaigns.setRol(Store.campaigns.active(),'master');
  }`;

function serve(tail){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__navegacion.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,tail));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

// la cabecera en el móvil y en ancho (tanda 5: sin la barra de secciones): «Inicio» (la marca), la píldora del combate, el aviso de revisión y la cuenta
const TAIL_ANCHO=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const go=async h=>{location.hash=h;await wait(500);};
  const vis=el=>!!el&&el.checkVisibility(),caja=el=>el.getBoundingClientRect(),toque=el=>{const b=caja(el);return b.width>=44&&b.height>=44;};
  try{
    await wait(1200);
    const movil=innerWidth<=680,pill=document.getElementById('nav-cbpill'),rv=document.getElementById('nav-rv'),acct=document.getElementById('acct-btn'),nav=document.querySelector('.bar .nav');
    R.ancho=innerWidth;
    PREFS.efectos=false;   // desde 900 px el cambio de libro lleva su efecto (cierre y apertura, o el tope de 3,5 s con el tiempo virtual): el flujo va sin Efectos, con el cambio en el acto
    await go('#campana/sesion');
    ok('sin barra de secciones ni botón «Menú»',!document.querySelector('.pagenav')&&!document.querySelector('[data-act="navtoggle"]'));
    ok('sin combate ni pendientes: ni píldora ni aviso de revisión',pill.hidden&&rv.hidden);
    ok('«Inicio» (la marca) lleva al catálogo y se ve, también en el móvil',vis(document.getElementById('brand'))&&document.getElementById('brand').getAttribute('href')==='#inicio'&&toque(document.getElementById('brand')));
    ok('la cuenta va en la cabecera (la placa desde 900 px): «Entrar» sin sesión, con su tamaño de toque',acct.parentElement===nav&&(acct.hidden||vis(acct)&&toque(acct)&&!!acct.textContent.trim()));
    state.active=true;state.round=3;navCombat();
    mods().list.push({id:'mm',n:'MM',ab:'XMM',on:true,criaturas:[{n:'Gnomo',sz:'Small',ty:'Humanoid',cr:'1',ac:12,hp:10,ab:[8,12,10,10,10,10],sv:[-1,1,0,0,0,0],pend:true,dudas:['x']}]});saveMods();refreshMods();navRev();
    await go('#compendio/conjuros');
    ok('sin desplazamiento horizontal',document.documentElement.scrollWidth<=innerWidth+1);
    ok('con combate en curso, la píldora se ve en la cabecera desde cualquier libro (también en el móvil)',pill.parentElement===nav&&vis(pill)&&/^Combate · R3/.test(pill.textContent)&&pill.dataset.act==='gocombate'&&caja(pill).right<=innerWidth+1);
    ok('con pendientes, el aviso de revisión se ve con su número y lleva a la página Revisión',rv.parentElement===nav&&vis(rv)&&rv.querySelector('[data-n]').textContent==='1'&&rv.getAttribute('href')==='#mesa-master/revision'&&toque(rv));
    if(innerWidth>=900)ok('desde 900 px es la placa: píldora, aviso y cuenta en una sola fila dentro de ella',document.documentElement.classList.contains('libro-placa')&&[pill,rv].concat(acct.hidden?[]:[acct]).every(e=>Math.abs(caja(e).top-caja(pill).top)<2&&caja(e).right<=caja(document.querySelector('header.bar')).right+1));
    pill.click();await wait(500);
    ok('la píldora lleva al combate y allí se oculta (ya se está en él)',location.hash==='#combate'&&pill.hidden);
    await go('#campana/sesion');
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');jugNav();navRev();
    ok('el jugador no ve la píldora ni el aviso de revisión',pill.hidden&&rv.hidden);
    Store.campaigns.setRol(Store.campaigns.active(),'master');jugNav();state.active=false;navCombat();
    mods().list=mods().list.filter(m=>m.id!=='mm');saveMods();refreshMods();navRev();
    ok('sin combate ni pendientes, ni píldora ni aviso',pill.hidden&&rv.hidden);
    ${BLOQUES}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

for(const ancho of [390,1440])testNav('barra a '+ancho+' px: '+(ancho<=680?'móvil':'placa')+': cabecera con píldora, aviso y cuenta; navegación en cuatro bloques',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(TAIL_ANCHO),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-navw-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,`--window-size=${ancho},900`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__navegacion.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.equal(R.ancho<=680,ancho<=680,'el navegador no abrió en el tamaño pedido ('+R.ancho+' px)');   // sin cabeza la ventana tiene un mínimo (~500 px) y la barra de desplazamiento resta: basta con que caiga del lado pedido
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=(ancho<=680?11:12)+11,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
