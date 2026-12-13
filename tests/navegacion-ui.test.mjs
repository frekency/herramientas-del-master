// Navegación en cuatro bloques: barra, enlaces secundarios, punto/píldora del combate y vista de jugador, a 390 y 1440 px.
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
/* Navegación en cuatro bloques (antes su propio arranque, a la ventana por omisión): la barra marca el bloque de cada vista y el jugador
   no ve lo del máster. Va dentro de la pasada de cada ancho, tras lo de la barra. La portada (catálogo), las pestañas de Campaña y la
   píldora/punto del combate ya los miran grimorio-portada-ui, grimorio-campana-ui, campana-jugador-ui, mapas-tacticos-ui y libro-combate-apertura-ui. */
const BLOQUES=`{
    const nv=document.querySelector('.pagenav'),on=sel=>!!nv.querySelector(sel+'.on'),subs=()=>[...nv.querySelectorAll('a.sub.sv')].map(a=>a.getAttribute('href'));
    await go('#inicio');
    ok('la barra tiene los cuatro bloques y ninguno marcado en la portada',nv.querySelectorAll('a.main').length===4&&!nv.querySelector('a.main.on'));
    ok('en la portada no hay enlaces secundarios ni separador',subs().length===0&&nv.querySelector('.navsep').hidden);
    await go('#campana/sesion');
    ok('Campaña marcada y con Combate y Ventana de mesa',on('a.main[href="#campana"]')&&subs().join()==='#combate,#mesa');
    await go('#combate');
    ok('el combate pertenece a Campaña y su enlace queda marcado',on('a.main[href="#campana"]')&&on('a.sub[href="#combate"]'));
    ok('sin menú «Más»: el modo seguro, el bloqueo y la versión están en Preferencias',!document.getElementById('navmore')&&!document.querySelector('.pagenav details')&&['safe-btn','lock-btn'].every(id=>document.getElementById(id).closest('#prefmodal'))&&!!document.querySelector('#prefmodal a.navver[href="#cambios"]'));
    ok('la barra marca la página actual con aria-current',nv.querySelector('a.main.on').getAttribute('aria-current')==='page'&&!nv.querySelector('a.main:not(.on)[aria-current]'));
    await go('#jugadores');
    ok('los jugadores de la campaña son de Campaña',on('a.main[href="#campana"]'));
    await go('#personajes');
    ok('Personajes marcado y sin enlaces secundarios',on('a.main[href="#personajes"]')&&subs().length===0);
    await go('#compendio/conjuros');
    ok('el compendio es su bloque, con Referencia y Homebrew',on('a.main[href="#compendio"]')&&subs().join()==='#referencia,#homebrew');
    await go('#referencia');
    ok('la referencia es del Compendio y queda marcada',on('a.main[href="#compendio"]')&&on('a.sub[href="#referencia"]'));
    await go('#utilidades');
    ok('Utilidades tiene su página y su bloque marcado',!document.getElementById('view-utilidades').hidden&&on('a.main[href="#utilidades"]')&&subs().includes('#compendio/tablas')&&subs().includes('#modulos'));
    // D8: Tablas es un libro del compendio; Utilidades lo enlaza y #tablas (marcadores antiguos) lleva a él
    await go('#tablas');
    ok('#tablas lleva al libro de Tablas, que es del Compendio',location.hash==='#compendio/tablas'&&on('a.main[href="#compendio"]')&&!document.getElementById('view-compendio').hidden&&document.querySelector('#view-compendio .gk-libro').dataset.gklibro==='tablas');
    // jugador: sin combate, mesa, tablas ni módulos
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');
    await go('#utilidades');renderHome();
    ok('el jugador no ve tablas ni módulos en Utilidades',[...document.querySelectorAll('#view-utilidades a.ucard')].filter(a=>/(tablas|modulos)$/.test(a.getAttribute('href'))).length>=2&&[...document.querySelectorAll('#view-utilidades a.ucard')].filter(a=>/(tablas|modulos)$/.test(a.getAttribute('href'))).every(a=>a.hidden));
    await go('#inicio');renderHome();
    ok('al jugador la portada le oculta combate, mesa y tablas',['#combate','#mesa','#compendio/tablas','#tablas','#modulos'].every(h=>{const a=document.querySelector('#view-inicio .bql a[href="'+h+'"]');return !a||a.hidden;}));
    ok('y le deja las criaturas (su ficha sale censurada)',(a=>!a||!a.hidden)(document.querySelector('#view-inicio .bql a[href="#compendio/criaturas"]')));
    await go('#utilidades');
    ok('el jugador conserva preferencias y cuenta',!!document.querySelector('#view-utilidades [data-act="pfopen"]'));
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

// la barra en el móvil (≤ 680 px) solo con iconos y en ancho como siempre: punto rojo en Campaña o píldora del combate
const TAIL_ANCHO=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const go=async h=>{location.hash=h;await wait(500);};
  const vis=el=>!!el&&el.checkVisibility(),caja=el=>el.getBoundingClientRect(),toque=el=>{const b=caja(el);return b.width>=44&&b.height>=44;};
  try{
    await wait(1200);
    const movil=innerWidth<=680,nv=document.querySelector('.pagenav'),pill=document.getElementById('nav-cbpill'),dot=()=>nv.querySelector('a.main[href="#campana"] .navdot');
    R.ancho=innerWidth;
    PREFS.efectos=false;   // desde 900 px el cambio de libro lleva su efecto (cierre y apertura, o el tope de 3,5 s con el tiempo virtual): el flujo va sin Efectos, con el cambio en el acto
    await go('#campana/sesion');state.active=true;state.round=3;navCombat();await wait(100);
    ok('sin desplazamiento horizontal',document.documentElement.scrollWidth<=innerWidth+1);
    // desde 900 px la Campaña es un libro y la cabecera es la placa de latón (libro-placa.css): sin título, secciones ni píldora (el rumbo lo dan
    // las cintas y el catálogo); la barra con el título y la píldora del combate se mira en una vista que no es libro, Utilidades
    const placa=innerWidth>=900,sec=placa?'utilidades':'campana',tit=placa?'Utilidades':'Campaña';
    if(placa){ok('ancho: en el libro de Campaña la cabecera es la placa, sin título ni píldora',document.documentElement.classList.contains('libro-placa')&&vis(document.getElementById('brand'))&&!vis(document.getElementById('bar-tit'))&&!vis(pill));
      await go('#utilidades');navCombat();await wait(100);
      ok('ancho: fuera de los libros, la cabecera vuelve a ser la barra',!document.documentElement.classList.contains('libro-placa'));}
    const mains=[...nv.querySelectorAll('a.main')];
    // T4 (opción B): desde 681 px las secciones no van en la barra (viven en las cintas del libro); en el móvil siguen en su fila de iconos
    ok('los cuatro enlaces de sección conservan su nombre; se ven solo en el móvil',mains.length===4&&mains.every(a=>vis(a)===movil)&&mains.map(a=>a.firstElementChild.nextElementSibling.textContent).join()==='Campaña,Personajes,Compendio,Utilidades');
    ok('«Inicio» (la marca, a la portada) y el título de la vista se ven',vis(document.getElementById('brand'))&&document.getElementById('brand').getAttribute('href')==='#inicio'&&toque(document.getElementById('brand'))&&vis(document.getElementById('bar-tit'))&&document.getElementById('bar-tit').textContent===tit);
    ok('la sección actual sigue marcada con aria-current',nv.querySelector('a.main[href="#'+sec+'"]').getAttribute('aria-current')==='page');
    if(movil){
      ok('móvil: los iconos de sección miden al menos 44×44 y caben en una fila',mains.every(toque)&&new Set(mains.map(a=>Math.round(caja(a).top))).size===1);
      ok('móvil: el texto de las secciones no se ve, pero sigue en el DOM (no display:none)',mains.every(a=>{const s=a.querySelector('span:not(.navbadge):not(.navdot)');return getComputedStyle(s).display!=='none'&&caja(s).width<=1;}));
      ok('móvil: la lupa y la cuenta son botones de 44 px; los efectos ya no ocupan la barra (renglón del catálogo)',toque(document.querySelector('.bar .nav [data-act="openbest"]'))&&!vis(document.getElementById('grbar'))&&(document.getElementById('acct-btn').hidden||toque(document.getElementById('acct-btn'))));
      ok('móvil: la píldora del combate no se ve (sigue en el DOM)',!pill.hidden&&!vis(pill));
      ok('móvil: el punto rojo de Campaña se ve con el combate en curso',vis(dot())&&caja(dot()).width>=8&&/ronda 3$/.test(dot().textContent));
      ok('móvil: la lupa va en la fila de «Inicio» y el título',Math.abs(caja(document.querySelector('.bar .nav [data-act="openbest"]')).top-caja(document.getElementById('brand')).top)<4&&Math.abs(caja(document.getElementById('bar-tit')).top-caja(document.getElementById('brand')).top)<14);
    }else{
      ok('ancho: la píldora del combate se ve con la ronda',vis(pill)&&/R3/.test(pill.textContent));
      ok('ancho: sin punto rojo',!vis(dot()));
      ok('ancho: la barra es de una fila (Inicio, título, píldora y herramientas a la misma altura)',[document.getElementById('brand'),document.getElementById('bar-tit'),pill,document.querySelector('.bar .nav [data-act="openbest"]')].every(e=>Math.abs((caja(e).top+caja(e).bottom)/2-(caja(document.getElementById('brand')).top+caja(document.getElementById('brand')).bottom)/2)<6));
    }
    await go('#combate');
    ok('en el combate no hay punto ni píldora',!vis(dot())&&!vis(pill));
    await go('#campana/sesion');
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');jugNav();navCombat();
    ok('el jugador no ve el punto ni la píldora',!vis(dot())&&!vis(pill)&&dot().hidden);
    Store.campaigns.setRol(Store.campaigns.active(),'master');jugNav();state.active=false;navCombat();
    ok('sin combate, ni punto ni píldora',!vis(dot())&&!vis(pill));
    ${BLOQUES}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

for(const ancho of [390,1440])testNav('barra a '+ancho+' px: '+(ancho<=680?'solo iconos y punto rojo del combate':'píldora del combate')+'; navegación en cuatro bloques',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(TAIL_ANCHO),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-navw-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,`--window-size=${ancho},900`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__navegacion.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.equal(R.ancho<=680,ancho<=680,'el navegador no abrió en el tamaño pedido ('+R.ancho+' px)');   // sin cabeza la ventana tiene un mínimo (~500 px) y la barra de desplazamiento resta: basta con que caiga del lado pedido
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=(ancho<=680?11:8)+17,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
