// La barra baja de la app (solo escritorio): los dados. Solo el d20 y una flecha a la vista; el resto (d4 a d100 y el − / + del número de dados) se despliega
// hacia arriba; el indicador del número de dados (rueda y teclas); el selector Desv. · Normal · Vent.; y la visibilidad de las tiradas, que solo ve el máster
// de una campaña de la cuenta. El módulo es js/solo-app/barra-baja.js. Necesita Edge o Chrome (variable BROWSER); si no hay ninguno, el test se salta.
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
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));window.__AppShell={platform:'win32',titlebar(){},mesa:{abrir(){},cerrar(){},enviar(){},onEstado(){}}};localStorage.clear();</script>`;
const tail=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]),q=s=>document.querySelector(s);
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);
    location.hash='#combate';await wait(1500);
    const ver=e=>!!e&&e.getBoundingClientRect().width>0;
    ok('la barra baja está puesta',document.documentElement.classList.contains('barra-baja'));
    ok('a la vista: el d20 y la flecha; los demás dados no',ver(q('.bb-d20'))&&ver(q('.bb-mas'))&&![...document.querySelectorAll('.bb-fila [data-bb-dado]')].some(ver));
    ok('el d20 no está dentro del desplegable',!q('#bb-otros').contains(q('.bb-d20')));
    ok('el desplegable lleva d4, d6, d8, d10, d12 y d100',[...document.querySelectorAll('.bb-fila [data-bb-dado]')].map(b=>b.dataset.bbDado).join()==='4,6,8,10,12,100');
    ok('sin campaña de la cuenta no hay botón de visibilidad',q('#bb-vis').hidden);
    // el indicador del número de dados: rueda y teclas, y lo que dicen los botones
    const ind=q('#bb-cant');
    ok('el indicador empieza en ×1',q('#bb-cant-n').textContent==='×1'&&q('.bb-d20').textContent.trim()==='d20');
    ind.dispatchEvent(new WheelEvent('wheel',{deltaY:-100,bubbles:true,cancelable:true}));ind.dispatchEvent(new WheelEvent('wheel',{deltaY:-100,bubbles:true,cancelable:true}));
    ok('la rueda hacia arriba suma dados y los botones lo dicen (3d20)',q('#bb-cant-n').textContent==='×3'&&q('.bb-d20').textContent.trim()==='3d20'&&ind.getAttribute('aria-valuenow')==='3');
    ok('con varios dados el selector de ventaja queda atenuado',q('#bb-adv').classList.contains('inerte'));
    ind.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,cancelable:true}));
    ind.dispatchEvent(new KeyboardEvent('keydown',{key:'1',bubbles:true,cancelable:true}));
    ok('↓ y la tecla 1 vuelven a un dado',q('#bb-cant-n').textContent==='×1'&&!q('#bb-adv').classList.contains('inerte'));
    ind.dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true,cancelable:true}));
    ok('Fin pone el máximo (20) y no pasa de ahí',q('#bb-cant-n').textContent==='×20');
    ind.dispatchEvent(new WheelEvent('wheel',{deltaY:-100,bubbles:true,cancelable:true}));
    ok('el máximo son 20 dados',q('#bb-cant-n').textContent==='×20');
    ind.dispatchEvent(new KeyboardEvent('keydown',{key:'Home',bubbles:true,cancelable:true}));
    // el desplegable: sale hacia arriba, con − y +
    q('.bb-mas').click();await wait(200);
    const o=q('#bb-otros').getBoundingClientRect(),m=q('.bb-mas').getBoundingClientRect();
    ok('la flecha abre el desplegable por encima de la barra',q('#bb-dados').classList.contains('abierto')&&o.width>0&&o.bottom<=m.top&&q('.bb-mas').getAttribute('aria-expanded')==='true');
    q('[data-bb="masuno"]').click();q('[data-bb="masuno"]').click();
    ok('el + del desplegable suma dados y cambia todos los botones',q('#bb-cant-n').textContent==='×3'&&q('.bb-fila [data-bb-dado]').textContent.trim()==='3d4');
    q('[data-bb="menos"]').click();
    ok('el − resta',q('#bb-cant-n').textContent==='×2');
    q('[data-bb="menos"]').click();q('[data-bb="menos"]').click();
    ok('nunca baja de un dado',q('#bb-cant-n').textContent==='×1');
    document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await wait(100);
    ok('Esc cierra el desplegable',!q('#bb-dados').classList.contains('abierto'));
    // el selector de ventaja
    q('[data-bb-adv="1"]').click();
    ok('Vent. queda marcado',q('[data-bb-adv="1"]').classList.contains('on')&&q('[data-bb-adv="1"]').getAttribute('aria-pressed')==='true'&&!q('[data-bb-adv="0"]').classList.contains('on'));
    ok('el d20 lo dice en su ayuda',/ventaja/.test(q('.bb-d20').title));
    q('[data-bb-adv="-1"]').click();ok('Desv. sustituye a Vent.',q('[data-bb-adv="-1"]').classList.contains('on')&&!q('[data-bb-adv="1"]').classList.contains('on')&&/desventaja/.test(q('.bb-d20').title));
    q('[data-bb-adv="0"]').click();ok('Normal lo quita',q('[data-bb-adv="0"]').classList.contains('on')&&!/ventaja/.test(q('.bb-d20').title));
    // la visibilidad: la ve el máster de una campaña de la cuenta, con el mismo modo que el historial
    Store.campaigns.setRemote(Store.campaigns.active(),'00000000-0000-4000-8000-000000000001');
    q('header.bar .bar-in').dispatchEvent(new Event('pointerenter'));await wait(100);
    const v=q('#bb-vis');
    ok('con una campaña de la cuenta sale el botón, en «Privadas» (por defecto)',!v.hidden&&/privadas/.test(v.textContent)&&v.getAttribute('aria-pressed')==='false'&&!v.classList.contains('pub'));
    v.click();await wait(200);
    ok('al pulsar pasa a «Públicas» y lo recuerda el historial',/públicas/.test(v.textContent)&&v.getAttribute('aria-pressed')==='true'&&v.classList.contains('pub')&&histPublicasOn());
    v.click();await wait(200);
    ok('y vuelve a «Privadas»',/privadas/.test(v.textContent)&&!histPublicasOn());
    // «Más»: lo que no se usa a cada momento
    q('[data-bb="menu"]').click();await wait(150);
    ok('«Más» abre su lista por encima de la barra, con «Ocultar la barra»',q('#bb-menu').classList.contains('abierto')&&ver(q('#bb-ocultar'))&&q('#bb-lista').getBoundingClientRect().bottom<=q('header.bar').getBoundingClientRect().top);
    q('.bb-mas').click();ok('abrir los dados cierra «Más»',!q('#bb-menu').classList.contains('abierto')&&q('#bb-dados').classList.contains('abierto'));
    ok('el historial está en el desplegable de los dados',q('#bb-otros').contains(q('.bb-rap [data-act="histopen"]')));
    // sin desbordes
    const bi=q('header.bar .bar-in');ok('la barra no se desborda',bi.scrollWidth<=bi.clientWidth+1);
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  R.err=window.__err||[];const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__barra-baja-dados.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,tail));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

async function corre(){
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-bbd-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--window-size=1400,800',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__barra-baja-dados.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=24,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
}

testNav('barra baja, dados: solo d20 y flecha, desplegable hacia arriba, número de dados, ventaja y visibilidad de las tiradas',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},()=>corre());
