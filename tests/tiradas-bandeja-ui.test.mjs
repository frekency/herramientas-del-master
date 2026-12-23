// Las tiradas que faltaban por la bandeja de dados: el dado de golpe al subir de nivel, el 4d6 de las características del creador (24d6 en una sola
// tirada) y el d20 del clima del reloj de campaña. Con la bandeja, el resultado se aplica al parar los dados y cancelar no cambia nada; apagada, en el acto.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)
import {testNav,MANUAL_JS} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}]}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const q=s=>document.querySelector(s),clic=s=>{const e=q(s);if(!e)throw new Error('no hay '+s);e.click();};
  const hasta=async(fn,n=200)=>{for(let i=0;i<n;i++){try{if(fn())return true;}catch(e){}await wait(30);}return false;};
  try{
    await wait(1500);
    ${MANUAL_JS}
    PREFS.bandejaDados=true;window.__dadosAnimMs=0;window.__dadosBandejaMs=0;window.__dadosResMs=0;
    const M={n:[],roll(notas){this.n.push(notas);return new Promise(r=>{window.__suelta=vals=>r(vals.map(v=>({rolls:v.map(x=>({value:x})),value:v.reduce((a,b)=>a+b,0)})));});}};
    window.__dadosMotor=M;
    const suelta=async v=>{window.__suelta(v);await wait(80);};
    const esc=async()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await wait(300);};
    const orig=Math.random;
    if(!pjCargado)pjLoad();
    for(let i=0;i<40&&!SPELL_LIST.length;i++)await wait(250);

    /* ---- 1. dado de golpe al subir de nivel ---- */
    location.hash='#personajes/c1';await wait(600);
    pjLevelAbrir();await wait(400);   // el botón de la hoja solo sale con una subida concedida (hito o XP)
    const caja=()=>q('#grv-body')||q('#pjm-body'),tir=()=>caja().querySelector('input[data-pjl="tirada"]');
    ok('la subida de nivel ofrece «Tirar por mí»',!!caja().querySelector('[data-act="pjlvroll"]')&&tir().value==='');
    caja().querySelector('[data-act="pjlvroll"]').click();
    ok('tirar el dado de golpe: 1d6 en la bandeja y nada cambia mientras ruedan',await hasta(()=>M.n.length===1)&&JSON.stringify(M.n[0])==='["1d6"]'&&tir().value==='');
    await suelta([[5]]);await hasta(()=>tir().value==='5');
    ok('al parar, el dado se escribe en la subida de nivel y queda elegida la tirada',tir().value==='5'&&caja().querySelector('input[name="pjlv-pgm"][value="dado"]').checked);
    caja().querySelector('[data-act="pjlvroll"]').click();await hasta(()=>M.n.length===2);await esc();
    ok('cancelar (Esc) con los dados rodando no cambia la tirada anterior',tir().value==='5');
    PREFS.bandejaDados=false;Math.random=()=>0.99;const k1=M.n.length;
    caja().querySelector('[data-act="pjlvroll"]').click();Math.random=orig;
    ok('sin bandeja, el dado de golpe sale en el acto y sin tirada nueva en la bandeja',tir().value==='6'&&M.n.length===k1);
    PREFS.bandejaDados=true;
    q('#pjmodal [data-act="pjclose"],#grv .grv-volver')&&clic('#pjmodal [data-act="pjclose"],#grv .grv-volver');await wait(300);

    /* ---- 2. creador: las seis características del 4d6 en una sola tirada de 24d6 ---- */
    location.hash='#personajes';await wait(400);
    clic('[data-act="pjnew"]');await wait(200);
    clic('.pjmet-op[data-v="std"]');await wait(300);
    PJW.paso=2;PJW.met='dados';PJW.pool=[15,14,13,12,10,8];pjRender();await wait(200);
    const k2=M.n.length,pool0=JSON.stringify(PJW.pool);
    clic('[data-act="pjw"][data-w="tirar"]');
    ok('«Volver a tirar»: una sola tirada de 24d6 y nada cambia mientras ruedan',await hasta(()=>M.n.length===k2+1)&&JSON.stringify(M.n[k2])==='["24d6"]'&&JSON.stringify(PJW.pool)===pool0);
    await suelta([[6,5,3,1, 4,4,4,4, 2,2,2,1, 6,6,6,6, 1,1,1,1, 3,5,1,6]]);
    await hasta(()=>JSON.stringify(PJW.pool)!==pool0);
    ok('cada característica suma sus tres dados más altos (el más bajo se descarta)',JSON.stringify(PJW.pool)==='[14,12,6,18,3,14]');
    const r=q('#dresul'),filas=[...r.querySelectorAll('.dresul-lista li')].map(li=>li.querySelector('b').textContent);
    ok('el cartel enseña una fila por característica con su suma y el dado que se descarta',r.classList.contains('lista')&&filas.join()==='14,12,6,18,3,14'&&/descarta el 1/.test(r.querySelector('.dresul-lista li small').textContent));
    await esc();
    const pool1=JSON.stringify(PJW.pool);
    clic('[data-act="pjw"][data-w="tirar"]');await hasta(()=>M.n.length===k2+2);await esc();
    ok('cancelar la tirada no cambia las características',JSON.stringify(PJW.pool)===pool1&&!PJW.asig.fue);
    PREFS.bandejaDados=false;const k3=M.n.length;
    clic('[data-act="pjw"][data-w="tirar"]');await wait(100);
    ok('sin bandeja, el 4d6 sale en el acto: seis valores entre 3 y 18 y sin tirada en la bandeja',PJW.pool.length===6&&PJW.pool.every(v=>v>=3&&v<=18)&&M.n.length===k3);
    PREFS.bandejaDados=true;

    /* ---- 3. clima del reloj de campaña ---- */
    location.hash='#combate';await wait(300);
    clic('[data-act="relabrir"]');await wait(200);
    document.getElementById('rel-a').value='1491';document.getElementById('rel-m').value='3';document.getElementById('rel-di').value='21';document.getElementById('rel-ho').value='8';
    clic('[data-act="relinit"]');await wait(200);
    const rl=()=>JSON.parse(Store.get('camp-reloj-v1')||'{}'),k4=M.n.length;
    clic('[data-act="relclima"]');
    ok('el clima tira un d20 por la bandeja y no cambia nada mientras ruedan',await hasta(()=>M.n.length===k4+1)&&JSON.stringify(M.n[k4])==='["1d20"]'&&!rl().clima);
    await suelta([[20]]);await hasta(()=>!!rl().clima);
    ok('al parar, el clima de la estación según el d20 (primavera, 20)',rl().clima===Harptos.clima('primavera',20));
    clic('[data-act="relclima"]');await hasta(()=>M.n.length===k4+2);const c1=rl().clima;await esc();
    ok('cancelar la tirada del clima no lo cambia',rl().clima===c1);
    PREFS.bandejaDados=false;const k5=M.n.length;Math.random=()=>0;
    clic('[data-act="relclima"]');Math.random=orig;
    ok('sin bandeja, el clima sale en el acto con el d20 al azar',rl().clima===Harptos.clima('primavera',1)&&M.n.length===k5);
    PREFS.bandejaDados=true;
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__tiradas.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('tiradas por la bandeja: dado de golpe, 4d6 del creador y clima del reloj',{manual:true,skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-tir-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__tiradas.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=14,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
