// Planificador de la sesión (fase 4b): id estable de cada escena (nuevo y migración perezosa), reordenar con ↑/↓, con Alt + flechas y arrastrando
// sin perder ids, escenas abiertas ni foco; partes del plan (Guion, Escenas, Implicados, Pendientes) y que nada de lo nuevo sale por scPub.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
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

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,extra)=>R.c.push([n+(v?'':(extra?' → '+extra:'')),!!v]);
  const D=s=>document.querySelector('#cp-det '+s);
  const tit=s=>cpGet(s.id).campos.escenas.map(e=>e.t).join('|');
  const ids=s=>cpGet(s.id).campos.escenas.map(e=>e.id);
  const alt=(el,key)=>el.dispatchEvent(new KeyboardEvent('keydown',{key,altKey:true,bubbles:true,cancelable:true}));
  const vivo=()=>(document.getElementById('cp-vivo')||{textContent:''}).textContent;
  try{
    await wait(1200);
    // el acceso obligatorio (sin cuenta en el test) se abre al terminar de arrancar el SDK, en tiempo real: con la máquina cargada llegaba tarde y
    // se llevaba el foco a su correo (#ac-in-mail) en mitad del flujo. Se espera a que se abra y, si se abre después, se vuelve a apartar
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    {const ac=document.getElementById('acctmodal');if(ac)new MutationObserver(()=>{if(ac.open&&!ac.hidden){ac.hidden=true;syncModalOpen();}}).observe(ac,{attributes:true,attributeFilter:['open','hidden']});}
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=document.getElementById('intro');if(it)it.hidden=true;document.documentElement.classList.remove('cargando');await wait(100);}   // sin cuenta la app queda oculta tras el acceso (html.cargando): nada se podría enfocar
    // ---- una sesión antigua: escenas sin id (Notas.norm no los inventa)
    const pnj=Notas.norm({tipo:'npc',nombre:'Sildar Hallwinter',campos:{rol:'Caballero'}}),lug=Notas.norm({tipo:'lugar',nombre:'Phandalin',campos:{clase:'Pueblo'}});
    const s=Notas.norm({tipo:'sesion',nombre:'La cueva',campos:{fecha:'2026-01-10',estado:'planeada',escenas:[{t:'Uno',d:'plan 1'},{t:'Dos',d:'plan 2'},{t:'Tres',d:'plan 3'}]}});
    CP.push(pnj,lug,s);cpDirty=true;cpFlush();
    ok('la sesión antigua llega sin ids de escena',cpGet(s.id).campos.escenas.every(e=>!('id' in e)));
    location.hash=Notas.href(s);await wait(600);
    cpTab='plan';cpRenderDet();
    const i0=ids(s);
    ok('al pintarla en el editor cada escena recibe un id válido y distinto',i0.every(x=>/^[A-Za-z0-9_-]{1,40}$/.test(x))&&new Set(i0).size===3,i0.join());
    ok('la migración no cambia el orden',tit(s)==='Uno|Dos|Tres');
    cpRenderDet();cpRenderDet();
    ok('repintar no inventa ids nuevos',ids(s).join()===i0.join());
    await wait(700);
    {const g=JSON.parse(Store.get(CPKEY)).items.find(x=>x.id===s.id);ok('los ids migrados se guardan sin que el máster toque nada',g&&g.campos.escenas.map(e=>e.id).join()===i0.join());}
    ok('el detalle lleva un data-id por escena',[...document.querySelectorAll('#cp-det details.esc')].map(d=>d.dataset.id).join()===i0.join());
    {const ord=v=>Array.isArray(v)?v.map(ord):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,ord(v[k])])):v;   // el orden de las claves no importa
     ok('Notas.norm sigue siendo idempotente con los ids',JSON.stringify(ord(Notas.norm(JSON.parse(JSON.stringify(cpGet(s.id)))).campos.escenas))===JSON.stringify(ord(cpGet(s.id).campos.escenas)));}
    // ---- escena nueva: nace con id
    cpPlanP='escenas';cpRenderDet();
    D('[data-act="cpadd"][data-f="escenas"]').click();await wait(150);
    {const l=cpGet(s.id).campos.escenas,n=l[l.length-1];ok('la escena nueva nace con su id, distinto de los demás',n&&/^[A-Za-z0-9_-]{1,40}$/.test(n.id)&&!i0.includes(n.id));
     D('[data-cpesc="3:t"]').value='Cuatro';D('[data-cpesc="3:t"]').dispatchEvent(new Event('input',{bubbles:true}));await wait(50);}
    const [A,B,C,E4]=ids(s);
    // ---- ↑/↓: por id, conserva las escenas abiertas, el foco y lo anuncia
    cpEscAb.clear();cpEscAb.add(cpEscKey(cpGet(s.id),{id:B}));cpRenderDet();
    ok('la escena abierta se pinta abierta',D('details.esc[data-id="'+B+'"]').open&&!D('details.esc[data-id="'+A+'"]').open);
    D('[data-act="cpescmv"][data-id="'+B+'"][data-d="-1"]').click();await wait(250);
    ok('↑ sube la escena',tit(s)==='Dos|Uno|Tres|Cuatro');
    ok('reordenar conserva los ids',ids(s).join()===[B,A,C,E4].join());
    ok('la escena abierta sigue abierta y la otra cerrada',D('details.esc[data-id="'+B+'"]').open&&!D('details.esc[data-id="'+A+'"]').open);
    ok('arriba del todo, el foco pasa al ↓ de la misma escena',document.activeElement===D('[data-act="cpescmv"][data-id="'+B+'"][data-d="1"]'),document.activeElement&&document.activeElement.outerHTML.slice(0,120));
    ok('se anuncia el movimiento',/Escena «Dos» movida a la posición 1 de 4/.test(vivo()),vivo());
    D('[data-act="cpescmv"][data-id="'+B+'"][data-d="1"]').click();await wait(250);
    ok('↓ la devuelve a su sitio',tit(s)==='Uno|Dos|Tres|Cuatro'&&document.activeElement===D('[data-act="cpescmv"][data-id="'+B+'"][data-d="1"]'));
    {const g=JSON.parse(Store.get(CPKEY)).items.find(x=>x.id===s.id);ok('el orden nuevo queda guardado',g&&g.campos.escenas.map(e=>e.t).join('|')==='Uno|Dos|Tres|Cuatro');}
    // ---- teclado: Alt + flechas (e Inicio/Fin) desde el asa
    D('[data-escasa][data-id="'+C+'"]').focus();
    alt(D('[data-escasa][data-id="'+C+'"]'),'ArrowUp');await wait(250);
    ok('Alt + ↑ sube la escena',tit(s)==='Uno|Tres|Dos|Cuatro');
    ok('el foco vuelve al asa de la misma escena',document.activeElement===D('[data-escasa][data-id="'+C+'"]'));
    ok('y se anuncia',/Escena «Tres» movida a la posición 2 de 4/.test(vivo()),vivo());
    alt(document.activeElement,'End');await wait(250);
    ok('Alt + Fin la lleva al final',tit(s)==='Uno|Dos|Cuatro|Tres'&&document.activeElement===D('[data-escasa][data-id="'+C+'"]'));
    alt(document.activeElement,'Home');await wait(250);
    ok('Alt + Inicio la lleva al principio',tit(s)==='Tres|Uno|Dos|Cuatro');
    ok('la escena abierta sigue abierta tras moverlas por teclado',D('details.esc[data-id="'+B+'"]').open);
    alt(D('[data-cpesc="1:t"]'),'ArrowDown');await wait(150);
    ok('desde el título (campo de texto) Alt + flechas no mueve nada',tit(s)==='Tres|Uno|Dos|Cuatro');
    // ---- arrastre con el asa (Pointer Events); solo si la página tiene medidas
    {const asa=D('[data-escasa][data-id="'+E4+'"]'),pri=D('details.esc[data-id="'+C+'"]'),ra=asa.getBoundingClientRect(),rp=pri.getBoundingClientRect();
     if(ra.height>0&&rp.height>0){
       const pe=(t,el,y)=>el.dispatchEvent(new PointerEvent(t,{pointerId:7,isPrimary:true,button:0,clientX:ra.left+5,clientY:y,bubbles:true,cancelable:true}));
       pe('pointerdown',asa,ra.top+ra.height/2);pe('pointermove',asa,rp.top+2);await wait(60);
       ok('al arrastrar se marca dónde caerá',pri.classList.contains('escantes'));
       pe('pointerup',asa,rp.top+2);await wait(250);
       ok('soltar arriba del todo la deja la primera',tit(s)==='Cuatro|Tres|Uno|Dos',tit(s));
       ok('el arrastre conserva ids y escenas abiertas',new Set(ids(s)).size===4&&[A,B,C,E4].every(x=>ids(s).includes(x))&&D('details.esc[data-id="'+B+'"]').open);
       ok('y se anuncia',/Escena «Cuatro» movida a la posición 1 de 4/.test(vivo()),vivo());
     }else ok('arrastre: sin medidas en esta página (se comprueba a mano)',true);}
    // ---- partes del plan
    ok('la sesión sigue con sus cuatro pestañas',document.querySelectorAll('.sestabs .sestab').length===4);
    ok('el plan tiene cuatro partes',document.querySelectorAll('#cp-det .cpplantabs [role=tab]').length===4);
    D('[data-act="cpplan"][data-p="guion"]').click();await wait(50);
    ok('Guion: se ve su panel y los demás no',!D('[data-cpplanp="guion"]').hidden&&D('[data-cpplanp="escenas"]').hidden&&D('[data-act="cpplan"][data-p="guion"]').getAttribute('aria-selected')==='true');
    ok('Guion lleva arco, plan, introducción y objetivos',!!D('[data-cpplanp="guion"] [data-cpf="campos.arco"]')&&!!D('[data-cpplanp="guion"] [data-act="cpmode"]')&&!!D('[data-cpplanp="guion"] [data-cpf="campos.lectura"]')&&!!D('[data-cpplanp="guion"] [data-f="objetivos"]'));
    {const t=D('[data-cpf="campos.arco"]');t.value='ARCO-SECRETO: el barón traiciona';t.dispatchEvent(new Event('input',{bubbles:true}));}
    D('[data-act="cpadd"][data-f="objetivos"]').click();await wait(100);
    {const t=D('[data-cpck="objetivos:0:t"]');t.value='OBJ-SECRETO rescatar a Sildar';t.dispatchEvent(new Event('input',{bubbles:true}));}
    ok('el arco y los objetivos se guardan en la sesión',cpGet(s.id).campos.arco.startsWith('ARCO-SECRETO')&&cpGet(s.id).campos.objetivos[0].t.startsWith('OBJ-SECRETO'));
    // flechas entre las partes del plan
    {const t=D('[data-act="cpplan"][data-p="guion"]');t.focus();t.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));await wait(50);
     ok('→ pasa a la parte siguiente',document.activeElement===D('[data-act="cpplan"][data-p="escenas"]')&&!D('[data-cpplanp="escenas"]').hidden);}
    D('[data-act="cpplan"][data-p="implicados"]').click();await wait(50);
    ok('Implicados: PNJ, lugares y encuentros sin escena',!!D('[data-cpplanp="implicados"] [data-cpimp="pnj"]')&&!!D('[data-cpplanp="implicados"] [data-cpimp="lugares"]')&&!!D('[data-cpplanp="implicados"] [data-f="encuentros"]'));
    for(const [k,x] of [['pnj',pnj],['lugares',lug]]){const se=D('[data-cpimp="'+k+'"]');se.value=x.id;se.dispatchEvent(new Event('change',{bubbles:true}));await wait(100);}
    ok('se eligen notas existentes de PNJ y de lugar',cpGet(s.id).campos.pnj.join()===pnj.id&&cpGet(s.id).campos.lugares.join()===lug.id);
    ok('y se muestran como enlaces a su nota',!!D('[data-f="pnj"] a.wl[href="'+Notas.href(pnj)+'"]')&&!!D('[data-f="lugares"] a.wl[href="'+Notas.href(lug)+'"]'));
    ok('tras repintar sigue el panel elegido',!D('[data-cpplanp="implicados"]').hidden);
    D('[data-act="cpplan"][data-p="pendientes"]').click();await wait(50);
    D('[data-act="cpadd"][data-f="pendientes"]').click();await wait(100);
    {const t=D('[data-cpck="pendientes:0:t"]');t.value='PEND-SECRETO imprimir el mapa';t.dispatchEvent(new Event('input',{bubbles:true}));}
    ok('Pendientes cuenta lo que falta',D('[data-cpplan-n="pendientes"]').textContent==='1'&&/1 sin hacer de 1/.test(D('[data-cpcuenta="pendientes"]').textContent));
    {const c=D('[data-cpck="pendientes:0:ok"]');c.checked=true;c.dispatchEvent(new Event('input',{bubbles:true}));}
    ok('al marcarlo, el contador se pone al día',D('[data-cpplan-n="pendientes"]').hidden&&/Todo hecho/.test(D('[data-cpcuenta="pendientes"]').textContent));
    ok('no se pierde nada del detalle: fecha, estado, fecha del mundo, iniciar, imprimir y borrar',!!D('[data-cpf="campos.fecha"]')&&!!D('[data-cpf="campos.estado"]')&&!!D('[data-cpfm="fm"]')&&!!D('[data-act="sesini"]')&&!!D('[data-act="sesprint"]')&&!!D('[data-act="cpdel"]'));
    cpFlush();
    // ---- nada nuevo sale por scPub (lista blanca)
    {const it=cpGet(s.id);it.campos.estado='jugada';it.campos.publico='Llegasteis a la cueva.';it.campos.minutos=95;it.campos.escenas.forEach((e,n)=>{e.pub=true;e.r='Resumen '+n;});
     const p=scPub(it),j=JSON.stringify(p);
     ok('scPub de la sesión no cambia de forma',p&&Object.keys(p).sort().join()==='escenas,estado,fecha,fm,fmFin,nombre,publico',p&&Object.keys(p).join());
     ok('las escenas públicas no llevan su id',p.escenas.length===4&&p.escenas.every(e=>Object.keys(e).sort().join()==='lugar,ok,r,t,tipo'));
     ok('ni arco, ni objetivos, ni pendientes, ni PNJ, ni lugares, ni minutos',!/ARCO-SECRETO|OBJ-SECRETO|PEND-SECRETO|minutos|arco|pendientes|objetivos/.test(j)&&!j.includes(pnj.id)&&!j.includes(lug.id)&&![A,B,C,E4].some(x=>j.includes(x)));
     const sn=scSnapshot()['pub:'+s.id];ok('lo que sube para los jugadores es lo mismo',JSON.stringify(sn)===j);
     it.campos.estado='planeada';it.campos.escenas.forEach(e=>{e.pub=false;e.r='';});cpDirty=true;cpFlush();}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__planificador.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('planificador de la sesión: ids de escena, reordenar (botones, teclado y arrastre), partes del plan y nada nuevo para los jugadores',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-plan-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__planificador.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=40,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
