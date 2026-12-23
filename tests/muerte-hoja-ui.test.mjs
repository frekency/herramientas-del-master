// Salvaciones contra muerte como página de la hoja: el bloque de éxitos y fallos ya no está siempre en la columna izquierda; al estar a 0 PG (sin estabilizar ni morir) la hoja
// entera pasa a ser la página de «Inconsciente» (misma columna izquierda con identidad, PG y controles de vida; a la derecha el panel «A 0 PG: inconsciente, no muerto» y los
// círculos de éxitos y fallos), con las cintas inertes y sin paginador. Al recuperar PG, estabilizarse o con un 20 natural vuelve la hoja de siempre, en la misma pestaña.
// El máster tiene una salida («Ver hoja entera») y el descanso va bajo el cansancio.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,testNav,ACCESO_JS} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},
  niveles:[{c:'mago',hp:6},{c:'mago',hp:4},{c:'mago',hp:4}],hp:10,slotsUsados:[1],
  recursos:[{id:'r1',n:'Reserva de prueba',max:2,uso:1,rec:'largo'}],rasgos:[{id:'g1',n:'Don de prueba',r:'r1'}]}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const body=()=>document.getElementById('pj-body'),F=()=>PJC.find(x=>x.id==='c1'),q=s=>body().querySelector(s);
  const rol=async v=>{const s=document.getElementById('pj-rol');s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);};
  const click=async sel=>{const b=document.querySelector(sel);if(!b)throw new Error('no hay '+sel);b.click();await wait(150);};
  const inc=()=>!!q('.pjsheet[data-grinc]');
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);
    PREFS.bandejaDados=false;   // la salvación contra muerte síncrona, como antes de la bandeja de dados (la prueba bandeja-dados-ui)
    location.hash='#personajes/c1';await wait(500);
    await rol('dm');
    // ---- con PG: sin éxitos ni fallos en la columna izquierda, el cansancio sigue y el descanso va debajo de él; hoja normal
    ok('con PG no hay círculos de éxitos y fallos en la hoja',!q('.pjres .pjmrow.ex,.pjres .pjmrow.fa')&&!!q('.pjres .pjmrow.cans'));
    ok('el descanso va debajo del cansancio',!!(q('.pjres>.pjmuerte').compareDocumentPosition(q('.pjres>.pjdesc'))&Node.DOCUMENT_POSITION_FOLLOWING));
    ok('con PG la hoja es la de siempre (cintas activas, sin página de inconsciente)',!inc()&&[...body().querySelectorAll('.pjtab')].every(b=>!b.disabled));
    const tab=pjTab;
    // ---- a 0 PG la hoja entera es la página de salvaciones contra muerte
    const hp=F().hp;
    document.getElementById('pj-amt').value=String(hp);await click('[data-act="pjdano"]');
    ok('a 0 PG: los PG son 0 y el personaje no ha muerto',F().hp===0&&!Ficha.muerto(F()));
    ok('a 0 PG la hoja pasa a la página de inconsciente, sin diálogo',inc()&&document.getElementById('pjmodal').hidden&&!q('.pjmain .pjpan'));
    ok('lleva el panel con el botón de tirar y la regla, y los tres círculos de éxitos y de fallos sin marcar',!!q('.pjinc [data-act="pjsalvm"]')&&!!q('.pjinc .pjmayuda')&&/inconsciente/i.test(q('.pjinc .pjmbox h3').textContent)
      &&body().querySelectorAll('.pjinc .pjmrow.ex .pjc').length===3&&body().querySelectorAll('.pjinc .pjmrow.fa .pjc').length===3&&!q('.pjinc .pjc.on'));
    ok('la columna izquierda es la de siempre: identidad, PG y cantidad con Daño, Curar y Temporales',!!q('.pjres .pjid')&&!!q('.pjres .pjvida')&&['pjdano','pjcura','pjtemp'].every(a=>{const e=q('.pjres [data-act="'+a+'"]');return !!e&&!e.disabled;})&&!!q('#pj-amt'));
    ok('sin recursos, espacios, descansos, cansancio, paginador ni «Subir de nivel»',!q('.pjres .pjfilas,.pjres .pjdesc,.pjres .pjmuerte,.pjres .pjacc,.grpag,[data-act="pjrec"],[data-act="pjshort"],[data-act="pjlong"],[data-act="pjlevel"]'));
    ok('las cintas se ven, pero inertes',body().querySelectorAll('.pjtab').length>=7&&[...body().querySelectorAll('.pjtab')].every(b=>b.disabled));
    ok('el máster tiene salida y «← Personajes» sigue',!!q('[data-act="pjincsalta"]')&&!!q('.pjinc-pie-i a[href="#personajes"]'));
    await click('.pjinc .pjmrow.ex .pjc[data-n="2"]');
    ok('marcar un círculo guarda los éxitos (mismo dato de siempre) y la página sigue',F().muerte.ex===2&&F().muerte.fa===0&&inc()&&body().querySelectorAll('.pjinc .pjmrow.ex .pjc.on').length===2);
    // ---- salida del máster y vuelta
    await click('[data-act="pjincsalta"]');
    ok('el máster ve la hoja entera con un aviso para volver',!inc()&&!!q('.pjincsalta')&&!!q('[data-act="pjrec"]'));
    await click('[data-act="pjincvuelve"]');
    ok('y vuelve a la página de inconsciente',inc()&&!q('.pjincsalta'));
    // ---- estabilizarse (tercer éxito): vuelve la hoja, en la misma pestaña
    await click('.pjinc .pjmrow.ex .pjc[data-n="3"]');
    ok('tres éxitos: estable, la página desaparece y la hoja vuelve en la misma pestaña',F().muerte.ex===3&&!inc()&&pjTab===tab&&[...body().querySelectorAll('.pjtab')].every(b=>!b.disabled));
    // ---- curar: sin marcas
    await click('[data-act="pjcura"]');
    ok('recuperar PG: hoja normal y sin marcas',F().hp>0&&!inc()&&F().muerte.ex===0);
    // ---- volver a caer la muestra otra vez; un 20 natural la quita
    document.getElementById('pj-amt').value=String(F().hp);await click('[data-act="pjdano"]');
    ok('al volver a 0 PG aparece otra vez',inc()&&F().hp===0);
    {const azar=Math.random;Math.random=()=>0.99;await click('.pjinc [data-act="pjsalvm"]');Math.random=azar;}   // d20 = 1+floor(random*20): 0,99 da un 20
    ok('un 20 natural recupera 1 PG: la página desaparece y la hoja se desbloquea',F().hp===1&&!inc());
    // ---- al cargar una hoja que ya está a 0 PG, también
    F().hp=0;F().muerte={ex:0,fa:0};pjRender();await wait(150);
    ok('una hoja que ya está a 0 PG se abre en la página de inconsciente',inc());
    // ---- el jugador no ve la salida del máster
    await rol('jugador');
    ok('el jugador no tiene «Ver hoja entera»',inc()&&!q('[data-act="pjincsalta"]'));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__muerte.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('salvaciones contra muerte: a 0 PG la hoja pasa a la página de inconsciente (cintas inertes, solo curar y salvarse) y todo vuelve al recuperar PG',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-muerte-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__muerte.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=19,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
