// Ventaja en la hoja del personaje: un selector propio (Desv. / Normal / Vent., data-act="pjadv") en .pjvida, a la vista en todas las pestañas, que
// guarda PJ_ADV[id] solo en memoria; la Furia da ventaja sola a las pruebas de Fuerza (también Atletismo) y a las salvaciones de Fuerza, y con
// Desv. se cancelan. El +2 de daño de la Furia va aparte, con su origen («d12: 5 + 5 + 2 (Furia)»), solo cuerpo a cuerpo con Fuerza (también
// sin armas), y no se dobla con crítico. Las tarjetas del combate (.sb) siguen con state.adv. Motor 3D falso (window.__dadosMotor), como en
// bandeja-dados-ui. Necesita el Manual del Jugador (clases y armas) y Edge o Chrome (variable BROWSER); si falta alguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,testNav,ACCESO_JS,MANUAL_JS} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

// dos bárbaros de nivel 1 con Fue 20 (+5) y Des 14 (+2), hacha a dos manos y arco corto equipados: c1 sin furia, c2 con la furia activa
const brb=(id,nombre,extra)=>({v:1,id,nombre,origen:'campana',campana:'local',car:{fue:20,des:14,con:14,int:8,sab:10,car:10},niveles:[{c:'barbaro',hp:12}],hp:12,
  inventario:[{id:'i1',n:'Hacha a dos manos',q:1,eq:true},{id:'i2',n:'Arco corto',q:1,eq:true}],...extra});
const STORE={'camp-fichas-v1':[brb('c1','Brakka',{}),brb('c2','Ulfgar',{activos:{furia:true}})]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const body=()=>document.getElementById('pj-body');
  const rol=async v=>{const s=document.getElementById('pj-rol');if(!s)return;s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);};
  const Rs=()=>document.getElementById('dresul'),T0=()=>document.getElementById('toast');
  const num=()=>Rs().querySelector('.dresul-n').textContent,lin=()=>Rs().querySelector('.dresul-l').textContent;
  const M={n:[],roll(notas){this.n.push(notas);return new Promise(r=>{window.__suelta=vals=>r(vals.map(v=>({rolls:v.map(x=>({value:x})),value:v.reduce((a,b)=>a+b,0)})));});}};
  const ult=()=>JSON.stringify(M.n[M.n.length-1]);
  const suelta=async v=>{window.__suelta(v);await wait(60);};
  const esc=async()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await wait(400);};
  const hist=()=>{const a=tiradaLee();return a[a.length-1]||{};};
  const q=s=>body().querySelector('.pjsheet '+s);
  const tira=async(s,v)=>{q(s).click();await wait(60);const n=ult();await suelta(v);return n;};
  const sel=v=>q('.pjadv [data-act="pjadv"][data-v="'+v+'"]').click();
  const FUE='[data-roll="pjchk"][data-clave="prueba:fue"]',ATL='[data-roll="pjchk"][data-clave="prueba:atletismo prueba:fue"]',
    SFUE='[data-roll="pjchk"][data-clave="salv:fue"]',SDES='[data-roll="pjchk"][data-clave="salv:des"]';
  const dano=n=>q('li.pjauto[data-n="'+n+'"] [data-roll="dmg"]'),golpe=n=>q('li.pjauto[data-n="'+n+'"] [data-roll="hit"]');
  const sinArmas=()=>{const L=[...q('li.pjauto[data-n="Ataque sin armas"]').querySelectorAll('.pjatt')];const c=L[L.length-1];return c&&c.querySelector('b')?c.querySelector('b').textContent:'';};   // su daño fijo (sin dados no hay botón)
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);
    if(ac)new MutationObserver(()=>{if(!ac.hidden){ac.hidden=true;syncModalOpen();}}).observe(ac,{attributes:true,attributeFilter:['hidden']});
    ${MANUAL_JS}
    location.hash='#personajes/c1';await wait(600);await rol('dm');
    window.__dadosMotor=M;
    // ---- el selector
    const g=q('.pjvida .pjadv .advsel[role="group"]');
    ok('el selector está en la cabecera de vida, con su etiqueta accesible y tres botones',!!g&&g.getAttribute('aria-label')==='Ventaja de las tiradas de d20'&&g.querySelectorAll('button[data-act="pjadv"]').length===3);
    ok('empieza en Normal',g.querySelector('[data-v="0"]').classList.contains('on')&&g.querySelector('[data-v="0"]').getAttribute('aria-pressed')==='true');
    ok('sin furia no hay chip de origen',!q('.pjadv .pjadvchip'));
    ok('los botones de d20 llevan sus claves',!!q(FUE)&&!!q(ATL)&&!!q(SFUE)&&!!q('[data-roll="pjchk"][data-clave="iniciativa"]')&&golpe('Hacha a dos manos').dataset.clave==='ataque:fue ataque'&&golpe('Arco corto').dataset.clave==='ataque:des ataque');
    sel(1);await wait(50);
    ok('Vent.: cambia PJ_ADV y se marca sin repintar',PJ_ADV.c1===1&&q('.pjadv [data-v="1"]').classList.contains('on')&&q('.pjadv [data-v="1"]').getAttribute('aria-pressed')==='true'&&!q('.pjadv [data-v="0"]').classList.contains('on'));
    {const n=await tira(FUE,[[14,9]]);
      ok('Vent.: 2d20 y se queda el mayor, con la nota «Ventaja (elegida)»',n==='["2d20"]'&&num()==='19'&&/d20: 14 \\/ 9 → 14 \\+ 5/.test(lin())&&/Ventaja \\(elegida\\)/.test(lin()));
      ok('Vent.: el historial la marca',(hist().marcas||[]).includes('ventaja'));await esc();}
    {const n=await tira(FUE,[[3,8]]);ok('el selector se mantiene entre tiradas',n==='["2d20"]'&&num()==='13');await esc();}
    sel(-1);await wait(50);
    {const n=await tira(FUE,[[14,9]]);
      ok('Desv.: 2d20 y el menor, con «Desventaja (elegida)» y la marca',n==='["2d20"]'&&num()==='14'&&/Desventaja \\(elegida\\)/.test(lin())&&(hist().marcas||[]).includes('desventaja'));await esc();}
    sel(0);await wait(50);
    {state.adv=1;const n=await tira(SDES,[[11]]);state.adv=0;
      ok('Normal: 1d20; la hoja no usa state.adv del combate',n==='["1d20"]'&&!/Ventaja|Desventaja/.test(lin()));await esc();}
    // ---- daño sin furia: sin extras
    ok('sin furia el daño no lleva data-ext',dano('Hacha a dos manos').dataset.ex==='1d12+5'&&!dano('Hacha a dos manos').dataset.ext);
    {const n=await tira('li.pjauto[data-n="Hacha a dos manos"] [data-roll="dmg"]',[[5]]);
      ok('sin furia: d12: 5 + 5 = 10, sin origen',n==='["1d12"]'&&num()==='10'&&/d12: 5 \\+ 5/.test(lin())&&!/Furia/.test(lin()));await esc();}
    ok('sin furia el golpe sin armas no suma nada (1 + 5)',sinArmas()==='6');
    // ---- con la furia activa
    location.hash='#personajes/c2';await wait(600);
    ok('otra hoja: su selector en Normal (PJ_ADV es por ficha)',q('.pjadv [data-v="0"]').classList.contains('on'));
    ok('furia: chip «Ventaja: Furia» junto al selector',!!q('.pjadv .pjadvchip')&&q('.pjadv .pjadvchip').textContent.trim()==='Ventaja: Furia');
    {const n=await tira(FUE,[[4,17]]);ok('furia: prueba de Fuerza con ventaja y «Ventaja (Furia)»',n==='["2d20"]'&&num()==='22'&&/Ventaja \\(Furia\\)/.test(lin())&&(hist().marcas||[]).includes('ventaja'));await esc();}
    {const n=await tira(ATL,[[4,17]]);ok('furia: Atletismo (prueba de Fuerza) con ventaja',n==='["2d20"]'&&/Ventaja \\(Furia\\)/.test(lin()));await esc();}
    {const n=await tira(SFUE,[[4,17]]);ok('furia: salvación de Fuerza con ventaja',n==='["2d20"]'&&/Ventaja \\(Furia\\)/.test(lin()));await esc();}
    {const n=await tira(SDES,[[4]]);ok('furia: la salvación de Destreza, sin ventaja',n==='["1d20"]'&&!/Ventaja/.test(lin()));await esc();}
    sel(-1);await wait(50);
    {const n=await tira(FUE,[[4]]);const h=hist();
      ok('furia + Desv.: se cancelan, 1d20 y la nota',n==='["1d20"]'&&/Ventaja y desventaja se cancelan \\(Furia\\)/.test(lin()));
      ok('furia + Desv.: sin marca de ventaja ni de desventaja',!(h.marcas||[]).includes('ventaja')&&!(h.marcas||[]).includes('desventaja'));await esc();}
    sel(0);await wait(50);
    // ---- daño con furia: el +2 aparte con su origen
    {const b=dano('Hacha a dos manos');
      ok('furia: el botón tira sin el +2 y lo lleva en data-ext; la etiqueta enseña el total',b.dataset.ex==='1d12+5'&&JSON.stringify(JSON.parse(b.dataset.ext))==='[{"v":2,"o":"Furia"}]'&&b.textContent==='1d12+7');}
    {const n=await tira('li.pjauto[data-n="Hacha a dos manos"] [data-roll="dmg"]',[[5]]);
      ok('furia: «d12: 5 + 5 + 2 (Furia)» y total 12',n==='["1d12"]'&&num()==='12'&&/d12: 5 \\+ 5 \\+ 2 \\(Furia\\)/.test(lin()));
      ok('furia: el historial guarda el desglose con el origen',hist().det==='d12: 5 + 5 + 2 (Furia)'&&hist().total===12);await esc();}
    ok('furia: el arco (a distancia, Destreza) no lleva el +2',dano('Arco corto').dataset.ex==='1d6+2'&&!dano('Arco corto').dataset.ext);
    ok('furia: el golpe sin armas con Fuerza sí (1 + 5 + 2)',sinArmas()==='8');
    // ---- crítico: se doblan los dados, no el +2
    {await tira('li.pjauto[data-n="Hacha a dos manos"] [data-roll="hit"]',[[20]]);await esc();
      const n=await tira('li.pjauto[data-n="Hacha a dos manos"] [data-roll="dmg"]',[[5,6]]);
      ok('crítico: 2d12 + 5 + 2 (Furia), el extra una sola vez',n==='["2d12"]'&&num()==='18'&&/2d12: 5 \\+ 6 \\+ 5 \\+ 2 \\(Furia\\)/.test(lin()));await esc();}
    // ---- el combate sigue con state.adv, aunque la hoja tenga Desv.
    {sel(-1);await wait(50);const d=document.createElement('div');d.className='sb';d.dataset.who='Trasgo';d.innerHTML='<button type="button" data-roll="chk" data-mod="2" data-lbl="prueba de FUE">+2</button>';document.body.append(d);
      state.adv=1;d.querySelector('button').click();await wait(60);const n=ult();await suelta([[14,9]]);state.adv=0;
      ok('combate: state.adv (2d20, el mayor), sin notas de la hoja',n==='["2d20"]'&&num()==='16'&&!/elegida|Furia/.test(lin()));
      await esc();d.remove();sel(0);await wait(50);}
    // ---- sin bandeja (aviso de abajo): lo mismo con dos d20() y el extra en roll()
    {PREFS.bandejaDados=false;const rnd=Math.random;
      try{sel(1);await wait(50);Math.random=()=>0.5;q(SDES).click();}finally{Math.random=rnd;}
      ok('sin bandeja: Vent. tira dos d20 y lo dice',/d20 11 \\/ 11 → 11/.test(T0().textContent)&&/Ventaja \\(elegida\\)/.test(T0().textContent)&&(hist().marcas||[]).includes('ventaja'));
      sel(0);await wait(50);
      try{Math.random=()=>0.34;dano('Hacha a dos manos').click();}finally{Math.random=rnd;}
      ok('sin bandeja: el daño suma el +2 con su origen, una vez',/: 12 /.test(T0().textContent)&&/\\+ 2 \\(Furia\\) = 12/.test(T0().textContent)&&hist().det==='d12: 5 + 5 + 2 (Furia)'&&hist().total===12);
      PREFS.bandejaDados=true;}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__ventaja.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('ventaja en la hoja: selector propio, Furia con ventaja en Fuerza y +2 de daño con su origen; el combate sigue con state.adv',{manual:true,skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-ventaja-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__ventaja.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=25,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
