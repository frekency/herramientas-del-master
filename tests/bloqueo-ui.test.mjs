// Bloqueo de pantalla con PIN en la app de escritorio (se simula el puente de Electron) y, en un marco, la misma app en el navegador.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,ACCESO_JS} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)
import {testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}]}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
window.__AppShell={platform:'win32',titlebar(){},mesa:{abrir(){},cerrar(){},enviar(){},onEstado(){}}};localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const body=()=>document.getElementById('pj-body'),F=()=>PJC.find(x=>x.id==='c1');
  const rol=async v=>{const s=document.getElementById('pj-rol');s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);};
  const click=async sel=>{const b=document.querySelector(sel);if(!b)throw new Error('no hay '+sel);b.click();await wait(150);};
  const typeIn=async(sel,v)=>{const i=document.querySelector(sel);if(!i)throw new Error('no hay '+sel);i.value=v;i.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);};
  try{
    await wait(1200);
    // el acceso obligatorio (sin cuenta en el test) es un <dialog> modal: con él abierto el foco no sale de él. Se aparta, ahora y si se abre más
    // tarde (antes las preferencias eran otro diálogo, #prefmodal, que se abría encima; desde la tanda 3b son una página del libro)
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));   // espera (en tiempo real) a que el acceso se abra al terminar de arrancar
    {const ac=document.getElementById('acctmodal'),fuera=()=>{if(ac.open||!ac.hidden){try{ac.close();}catch{}ac.hidden=true;syncModalOpen();}};fuera();
     new MutationObserver(fuera).observe(ac,{attributes:true,attributeFilter:['open','hidden']});}
    Bloqueo.aj.iteraciones=2000;
    const until=async f=>{for(let i=0;i<1000&&!f();i++){await Bloqueo.crear('0000');await wait(10);}};   // el cálculo del PIN es real y el tiempo virtual no lo espera: se gasta tiempo real calculando
    const set=(s,v)=>{const e=document.querySelector(s);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));};
    ok('el botón del candado aparece en la app de escritorio',!document.getElementById('lock-btn').hidden);
    // sin PIN no bloquea: lleva a las preferencias (tanda 3b: una sección de la página Cuenta del libro Mesa del máster), con el foco en «Nuevo PIN»
    await click('#lock-btn');for(let i=0;i<400&&document.activeElement!==document.getElementById('lk-new');i++)await wait(25);   // con efectos, abrir el libro tarda
    ok('sin PIN no se bloquea y abre las preferencias',document.getElementById('lockscr').hidden&&location.hash==='#mesa-master/cuenta'&&!document.getElementById('pf-lock').closest('[hidden]'));
    ok('el foco va a «Nuevo PIN»',document.activeElement===document.getElementById('lk-new'));
    // poner el PIN
    set('#lk-new','1234');set('#lk-new2','9999');await click('[data-act="lkset"]');
    ok('PIN distinto en la repetición: no se guarda',!JSON.parse(Store.native.get('bloqueo-v1')||'{}').pin);
    set('#lk-new2','1234');document.getElementById('lk-new').value='1234';await click('[data-act="lkset"]');await until(()=>JSON.parse(Store.native.get('bloqueo-v1')||'{}').pin);
    const cfg=JSON.parse(Store.native.get('bloqueo-v1')||'{}');
    ok('PIN guardado como huella con sal, nunca en claro',!!cfg.pin&&!!cfg.pin.hash&&!JSON.stringify(cfg).includes('1234'));
    set('#lk-mm','Vuelvo en cinco minutos');
    location.hash='#inicio';await wait(300);
    // bloquear con el atajo
    window.dispatchEvent(new KeyboardEvent('keydown',{key:'L',ctrlKey:true,shiftKey:true,bubbles:true}));await wait(150);
    const o=document.getElementById('lockscr');
    ok('el atajo bloquea y tapa la app entera',!o.hidden&&getComputedStyle(o).position==='fixed'&&document.getElementById('view-personajes').closest('[inert]')!==null);
    ok('muestra el mensaje',document.getElementById('lk-msg').textContent==='Vuelvo en cinco minutos');
    ok('queda bloqueada aunque se cierre la app',JSON.parse(Store.native.get('bloqueo-v1')).on===true);
    o.querySelector('.lkbox').getAnimations().forEach(a=>a.finish());   // la transición de 0,3 s (opacidad y visibilidad) se da por terminada: el iframe de la prueba no siempre pinta fotogramas
    ok('en reposo el formulario está escondido (solo se ve el fondo)',o.classList.contains('lk-dormido')&&getComputedStyle(o.querySelector('.lkbox')).visibility==='hidden');
    window.dispatchEvent(new KeyboardEvent('keydown',{key:'a',bubbles:true}));await wait(100);
    ok('una tecla muestra el formulario con el foco en el PIN',!o.classList.contains('lk-dormido')&&getComputedStyle(o.querySelector('.lkbox')).visibility==='visible'&&document.activeElement.id==='lk-pin');
    // PIN erróneo y correcto
    const intenta=async v=>{document.getElementById('lk-err').textContent='';document.getElementById('lk-pin').value=v;document.getElementById('lk-form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));await wait(100);await until(()=>document.getElementById('lk-err').textContent||document.getElementById('lockscr').hidden);};
    await intenta('0000');
    ok('PIN erróneo: sigue bloqueada y avisa',!o.hidden&&document.getElementById('lk-err').textContent.length>0);
    await intenta('1234');
    ok('PIN correcto: desbloquea y devuelve la app',o.hidden&&!document.querySelector('[inert]')&&JSON.parse(Store.native.get('bloqueo-v1')).on===false);
    // autobloqueo
    set('#lk-auto','1');lkUlt=Date.now()-61000;await wait(6000);
    ok('autobloqueo tras un minuto sin usarla',!o.hidden);
    await intenta('1234');
    // quitar el PIN
    location.hash='#mesa-master/cuenta';await wait(600);lkPrefs();await click('[data-act="lkclear"]');
    ok('quitar el PIN',!JSON.parse(Store.native.get('bloqueo-v1')).pin);
    // en el navegador (sin el puente de escritorio) el bloqueo funciona igual: la página web va en un marco de esta misma ventana
    // (antes era bloqueo-web-ui.test.mjs, con su propio navegador). necesita su propia página, sin el puente de escritorio.
    {const fr=document.createElement('iframe');fr.src='/__bloqueoweb.html';fr.style.cssText='width:1280px;height:900px';document.body.append(fr);
     let W=null;for(let i=0;i<1200&&!W;i++){await wait(100);const p=fr.contentDocument&&fr.contentDocument.getElementById('__res');if(p)W=JSON.parse(p.textContent);}
     ok('web: el marco terminó su flujo',!!W);
     if(W){for(const e of W.err)(window.__err=window.__err||[]).push('marco web: '+e);for(const [n,v] of W.c)ok('web: '+n,v);ok('web: hizo sus 4 comprobaciones',W.c.length===4);}}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

// la misma app en el navegador (sin window.__AppShell): se abre en un marco al final del flujo de arriba
const HEAD_WEB=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL_WEB=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  try{
    await wait(1200);
    // el acceso obligatorio (sin cuenta en el test) es un <dialog> modal: con él abierto el foco no sale de él. Se aparta, ahora y si se abre más
    // tarde (antes las preferencias eran otro diálogo, #prefmodal, que se abría encima; desde la tanda 3b son una página del libro)
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));   // espera (en tiempo real) a que el acceso se abra al terminar de arrancar
    {const ac=document.getElementById('acctmodal'),fuera=()=>{if(ac.open||!ac.hidden){try{ac.close();}catch{}ac.hidden=true;syncModalOpen();}};fuera();
     new MutationObserver(fuera).observe(ac,{attributes:true,attributeFilter:['open','hidden']});}
    const b=document.getElementById('lock-btn');
    ok('en el navegador el candado se ve y está activo',!b.hidden&&!b.disabled&&!b.title.includes('escritorio'));
    location.hash='#mesa-master/cuenta';   // tanda 5: ya no queda ningún botón data-act="pfopen" (estaba en la barra de secciones); las Preferencias son la página Cuenta
    for(let i=0;i<400&&document.getElementById('pf-lock').closest('[hidden]');i++)await wait(25);   // con efectos, abrir el libro desde el catálogo tarda
    const sec=document.getElementById('pf-lock');
    ok('las preferencias muestran el bloqueo con sus campos activos y sin aviso de escritorio',location.hash==='#mesa-master/cuenta'&&!sec.closest('[hidden]')&&!document.getElementById('lk-solo')&&[...sec.querySelectorAll('input,select')].every(e=>!e.disabled));
    window.dispatchEvent(new KeyboardEvent('keydown',{key:'L',ctrlKey:true,shiftKey:true,bubbles:true}));await wait(150);
    ok('sin PIN el atajo no bloquea',document.getElementById('lockscr').hidden);
    Bloqueo.aj.iteraciones=2000;Store.native.set('bloqueo-v1',JSON.stringify({pin:await Bloqueo.crear('1234')}));
    location.hash='#inicio';await wait(300);
    window.dispatchEvent(new KeyboardEvent('keydown',{key:'L',ctrlKey:true,shiftKey:true,bubbles:true}));await wait(150);
    ok('con PIN, el atajo bloquea en el navegador y tapa la app',!document.getElementById('lockscr').hidden&&document.getElementById('view-personajes').closest('[inert]')!==null);
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__bloqueo.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    if(u==='/__bloqueoweb.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(HEAD_WEB,TAIL_WEB));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('el bloqueo de pantalla pide PIN, recuerda el estado y se bloquea solo; y lo mismo en el navegador',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-lock-'));
  try{
    // El PIN se calcula en tiempo real y el navegador sin cabeza a veces vuelca la página antes de acabar el flujo (sobre todo con otros tests en paralelo): se reintenta
    let dom='',m=null;
    for(let intento=0;intento<3&&!m;intento++){
      dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
        `--user-data-dir=${prof}-${intento}`,'--virtual-time-budget=900000','--dump-dom',`http://127.0.0.1:${port}/__bloqueo.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
      m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    }
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=16,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
