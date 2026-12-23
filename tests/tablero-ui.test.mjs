// El tablero del máster (solo la app de escritorio), en el navegador: el libro va pegado a la izquierda cuando hay notas y vuelve al centro sin ellas, las notas se
// fijan desde la paleta (Mayús+Intro), desde la ventana flotante («Fijar») y desde la bandeja, se enlazan entre sí, se guardan en las preferencias de la cuenta,
// y la web no lleva nada de esto. El módulo es js/solo-app/tablero.js (lo carga js/nucleo/arranque.js con cargaSoloApp).
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,ACCESO_JS,testNav} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const ERR=`window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));`;
const headWeb=`<script>${ERR}localStorage.clear();</script>`;
const headApp=`<script>${ERR}window.__AppShell={platform:'win32',titlebar(){},mesa:{abrir(){},cerrar(){},enviar(){},onEstado(){}}};localStorage.clear();</script>`;
const MOD={modulo:'Manual del Jugador 2024',reglas:[{n:'Agarrar',en:'Grapple',cat:'Combate',d:'<p>Ataque sin armas, con ventaja.</p>'},{n:'Ventaja',en:'Advantage',cat:'Combate',d:'<p>Tira dos d20 y usa el mayor.</p>'}]};

const COMUN=`
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const cuando=async(f,ms=6000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(f())return true;}catch{}await wait(80);}return false;};
  const css=v=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue(v))||0;
  const pal=()=>document.getElementById('palmodal'),inp=()=>document.getElementById('pal-q');
  const tecla=async(k,o)=>{o=o||{};const ev=new KeyboardEvent('keydown',{key:k,ctrlKey:!!o.ctrl,shiftKey:!!o.shift,bubbles:true,cancelable:true});(o.el||document.body).dispatchEvent(ev);await wait(150);return ev;};
  const escribe=async v=>{const i=inp();i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));await wait(350);};
  const preparar=async()=>{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);
    importModule(JSON.stringify(${JSON.stringify(MOD)}),'manual-del-jugador-2024.json','mdj');await wait(800);
    MY.push({id:'tab-trasgo',n:'Trasgo saqueador',en:'Goblin Raider',sz:'Small',ty:'Humanoid',cr:'1/4',ac:15,hp:7,ab:[8,14,10,10,8,8]});
    saveBest();await wait(200);
  };
  const fin=()=>{R.err=window.__err||[];const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);};
`;

const TAIL_WEB=`<script>
(async()=>{${COMUN}
  try{
    await preparar();
    location.hash='#combate';await cuando(()=>document.documentElement.dataset.page==='combate');await wait(300);
    ok('web: no hay tablero (ni el objeto ni su zona)',!window.__Tablero&&!document.getElementById('tablero'));
    ok('web: el libro del combate sigue donde estaba (sin reserva ni pegado a la izquierda)',!document.documentElement.classList.contains('tab-on'));
    await tecla('k',{ctrl:true});await escribe('trasgo');
    await tecla('Enter',{shift:true,el:inp()});await wait(300);
    ok('web: Mayús+Intro en la paleta abre la ventana flotante de siempre (no hay tablero)',document.querySelectorAll('.hvflot').length===1&&!document.querySelector('.hvflot [data-fl="fijar"]'));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  fin();
})();
</script>`;

const TAIL_APP=`<script>
(async()=>{${COMUN}
  try{
    await preparar();
    location.hash='#combate';await cuando(()=>document.documentElement.dataset.page==='combate');await wait(400);
    const T=window.__Tablero,Xs=()=>css('--libro-x');
    ok('app: el tablero se carga',!!T&&!!document.getElementById('tablero'));
    // sin notas el tablero ya está a la vista: el libro pegado a la izquierda y la pizarra vacía, con su letrero, reservada a la derecha
    T.mide();
    ok('app: sin notas el libro se aparta igual y la pizarra queda reservada, vacía (sin notas)',document.documentElement.classList.contains('tab-on')&&Xs()<=60&&T.estado().notas===0&&document.getElementById('tablero').classList.contains('tab-vacia'));
    await tecla('t');await wait(300);T.mide();
    const x0=Xs();
    ok('app: la tecla T oculta el tablero aunque esté vacío y el libro va centrado',!document.documentElement.classList.contains('tab-on')&&x0>60);
    await tecla('t');await wait(300);T.mide();
    ok('app: la tecla T lo vuelve a mostrar vacío y el libro se aparta',document.documentElement.classList.contains('tab-on')&&Xs()<x0);
    // fijar desde la bandeja de la propia API
    ok('app: fijar una criatura del compendio crea la nota',T.fija('criaturas','Trasgo saqueador')===true&&document.querySelectorAll('.tn').length===1);
    await wait(300);
    ok('app: con una nota el libro se pega a la izquierda',document.documentElement.classList.contains('tab-on')&&Xs()<x0&&Xs()<=60);
    const n=document.querySelector('.tn');
    ok('app: la nota lleva su etiqueta, su título y su cuerpo (la ficha con «Añadir al combate»)',/Criatura/i.test(n.querySelector('.tn-k').textContent)&&/Trasgo/.test(n.querySelector('.tn-t').textContent)&&!!n.querySelector('[data-act="badd"]'));
    ok('app: la bandeja tiene su pastilla',!!document.querySelector('.tab-bandeja .tn-ch'));
    // Esc cierra la nota y el libro vuelve al centro
    await tecla('Escape',{el:n.querySelector('.tn-bar')});await wait(300);
    ok('app: Esc quita la nota y la pizarra queda vacía, con su sitio reservado',document.querySelectorAll('.tn').length===0&&Xs()<x0&&document.documentElement.classList.contains('tab-on')&&document.getElementById('tablero').classList.contains('tab-vacia'));
    // paleta: Mayús+Intro fija; Intro a secas abre la ventana flotante y «Fijar» la pasa al tablero
    await tecla('k',{ctrl:true});await escribe('agarrar');
    await tecla('Enter',{shift:true,el:inp()});await wait(400);
    ok('app: Mayús+Intro en la paleta fija la regla en el tablero y no abre ventana flotante',document.querySelectorAll('.tn').length===1&&document.querySelectorAll('.hvflot').length===0&&pal().hidden);
    await tecla('k',{ctrl:true});await escribe('trasgo');
    await tecla('Enter',{el:inp()});await wait(400);
    const fl=document.querySelector('.hvflot');
    ok('app: Intro abre la ventana flotante y trae el botón «Fijar»',!!fl&&!!fl.querySelector('[data-fl="fijar"]'));
    fl.querySelector('[data-fl="fijar"]').click();await wait(400);
    ok('app: «Fijar» pasa la ficha al tablero y cierra la ventana',document.querySelectorAll('.hvflot').length===0&&document.querySelectorAll('.tn').length===2);
    // lista propia: añadir, marcar y que se guarde en las preferencias de la cuenta
    const l=T.nueva('lista','Lista de la sesión');await wait(300);
    const ln=[...document.querySelectorAll('.tn')].find(e=>e.dataset.k==='libre');
    const ni=ln.querySelector('[data-nuevo]');ni.value='Recordar la deuda';ni.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await wait(200);
    const cb=ln.querySelector('input[type=checkbox]');cb.checked=true;cb.dispatchEvent(new Event('click',{bubbles:true}));await wait(900);
    const pr=JSON.parse(Store.get('combat-prefs-v1')||'{}');
    ok('app: las notas propias y su estado se guardan en las preferencias de la cuenta',!!pr.tablero&&Object.values(pr.tablero.libres||{}).some(x=>x.t==='Lista de la sesión'&&(x.items||[]).some(i=>i.t==='Recordar la deuda'))&&(pr.tablero.notas||[]).length===3);
    // vínculos entre notas, en los dos sentidos
    T.enlaza('reglas:agarrar',l);await wait(200);
    const rg=[...document.querySelectorAll('.tn')].find(e=>/Agarrar/.test(e.querySelector('.tn-t').textContent));
    ok('app: enlazar dos notas pinta su vínculo en las dos',!!rg.querySelector('[data-rel]')&&!!ln.querySelector('[data-rel]')&&document.querySelectorAll('.tab-lazos path').length===1);
    rg.querySelector('[data-desenlaza]').click();await wait(200);
    ok('app: quitar el vínculo lo quita en las dos',!rg.querySelector('[data-rel]')&&!ln.querySelector('[data-rel]'));
    // tecla T: oculta y muestra
    await tecla('t');await wait(300);
    ok('app: la tecla T oculta el tablero y el libro vuelve al centro',document.getElementById('tablero').classList.contains('tab-off')&&Math.abs(Xs()-x0)<2);
    await tecla('t');await wait(300);
    ok('app: la tecla T lo vuelve a mostrar',!document.getElementById('tablero').classList.contains('tab-off')&&Xs()<x0);
    // fuera de las pantallas de sesión no hay tablero
    location.hash='#compendio/criaturas';await cuando(()=>{T.mide();return document.documentElement.dataset.page!=='combate'&&document.getElementById('tablero').hidden&&Math.abs(Xs()-x0)<2;});await wait(200);
    ok('app: en el compendio el tablero no se ve y el libro va centrado',document.getElementById('tablero').hidden&&!document.documentElement.classList.contains('tab-on'));
    location.hash='#combate';await cuando(()=>{T.mide();return document.documentElement.dataset.page==='combate'&&!document.getElementById('tablero').hidden&&Xs()<x0;});await wait(200);
    ok('app: al volver al combate las notas siguen en su sitio',!document.getElementById('tablero').hidden&&document.querySelectorAll('.tn').length===3&&Xs()<x0);
    // la nota de la pantalla de mesa
    const mk=T.mesa();await wait(300);
    ok('app: la nota «Pantalla de mesa» trae el panel de la ventana de mesa',!!mk&&!!document.querySelector('.tn-mesa [data-mp="vabrir"]'));
    // términos subrayados de una ficha del tablero: al pasar el ratón sale su nota (como en el compendio) y un clic saca la nota relacionada, enlazada con la de origen
    const ag=[...document.querySelectorAll('.tn')].find(e=>/Agarrar/.test(e.querySelector('.tn-t').textContent)),tv=ag&&ag.querySelector('.hvt[data-hvt="regla:Ventaja"]');
    ok('app: la ficha de una regla en el tablero subraya sus términos (Ventaja)',!!tv);
    if(tv){
      tv.dispatchEvent(new MouseEvent('mouseover',{bubbles:true}));await wait(400);
      ok('app: pasar el ratón por el término enseña su nota',!!document.querySelector('.hvnota:not([hidden])'));
      tv.click();await wait(500);
      const vn=[...document.querySelectorAll('.tn')].find(e=>/Ventaja/.test(e.querySelector('.tn-t').textContent));
      ok('app: un clic en el término saca su nota relacionada, enlazada con la de origen',!!vn&&!!vn.querySelector('[data-rel]')&&!!ag.querySelector('[data-rel]'));
    }
    // notas de la campaña en el tablero: «Nota» crea una nota de la campaña, sus [[enlaces]] y menciones salen como relacionadas y se puede pasar una nota propia a la campaña
    const nk=window.__Tablero.nota?window.__Tablero.nota('Euterpe'):null;await wait(400);
    const cn=CP.find(x=>x.nombre==='Euterpe');
    ok('app: una nota nueva del tablero es una nota de la campaña',!!nk&&!!cn&&cn.tipo==='nota'&&!!document.querySelector('.tn[data-k="nota"]'));
    const nt=document.querySelector('.tn[data-k="nota"] textarea');
    if(nt){nt.value='Habla con [[Trasgo saqueador]] a menudo';nt.dispatchEvent(new Event('input',{bubbles:true}));await wait(1300);}
    ok('app: lo escrito se guarda en la campaña',!!cn&&/Trasgo/.test(cn.texto));
    const ne=document.querySelector('.tn[data-k="nota"]');
    ok('app: las menciones del texto salen como relacionadas (con borde discontinuo)',!!ne&&!!ne.querySelector('.tn-pill.der'));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  fin();
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__tablero-web.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(headWeb,TAIL_WEB));}
    if(u==='/__tablero-app.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(headApp,TAIL_APP));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

async function corre(pagina,min){
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-tab-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--window-size=1920,1080',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/${pagina}`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=min,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
}

testNav('tablero del máster, app: libro a la izquierda con notas, fijar desde la paleta y la ventana, listas, vínculos, tecla T y solo en las pantallas de sesión',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},()=>corre("__tablero-app.html",18));
testNav('tablero del máster, web: no hay tablero y la paleta abre la ventana flotante de siempre',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},()=>corre('__tablero-web.html',3));
