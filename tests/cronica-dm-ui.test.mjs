// La Crónica, tanda 3 (lado del máster): apartado «Eventos» en Preparar del libro de campaña, selector de fecha del mundo (día, mes o fiesta
// y año de Harptos), publicar y anunciar con el límite de lo jugado, borrar; fecha del mundo de la sesión con «Usar reloj» y fin automático
// al marcarla jugada a mano; y el atajo «Marcar como evento» desde una escena. Los eventos son notas «evento» de Notas (CP), así que se
// guardan y sincronizan como las demás; lo que ve el jugador lo decide scPub (CronicaDatos.pubEvento).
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

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const go=async h=>{location.hash=h;await wait(600);};
  const V=()=>document.getElementById('view-campana'),q=s=>V().querySelector(s),D=s=>document.querySelector('#cp-det '+s);
  const pon=async(s,v)=>{const n=D(s);n.value=v;n.dispatchEvent(new Event('input',{bubbles:true}));await wait(80);};
  const fecha=async(campo,d,m,a)=>{const f='[data-cpfm="'+campo+'"] ';if(a!=null)await pon(f+'[data-cpfmp="a"]',a);if(m!=null)await pon(f+'[data-cpfmp="m"]',m);if(d!=null)await pon(f+'[data-cpfmp="d"]',d);};
  const err=campo=>{const e=D('[data-cpfm="'+campo+'"] .cpfmerr');return e&&!e.hidden?e.textContent:'';};
  const EV=()=>CP.filter(i=>i.tipo==='evento'),igual=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);}
    PREFS.efectos=false;   // desde 900 px el cambio de libro lleva su efecto (cierre y apertura, o el tope de 3,5 s con el tiempo virtual): el flujo va sin Efectos, con el cambio en el acto
    Store.campaigns.create('La Corona de Ceniza');
    if(!pjCargado)pjLoad();if(!cpLoaded){cpLoad();cpLoaded=true;}
    // s1: jugada y publicada, del 1 al 3 de Mirtul de 1492 (el límite de lo jugado); s2: planeada, sin fecha del mundo
    CP.push(Notas.norm({id:'s1',tipo:'sesion',nombre:'La fragua',campos:{fecha:'2026-01-10',estado:'jugada',publico:'Llegasteis a la fragua.',fm:{a:1492,m:5,d:1},fmFin:{a:1492,m:5,d:3},
      escenas:[{t:'La fragua de Orlan',pub:true,ok:true,r:'Orlan os recibió.'},{t:'Plan secreto',pub:false}]}}));
    CP.push(Notas.norm({id:'s2',tipo:'sesion',nombre:'El juicio',campos:{fecha:'2026-01-01',estado:'planeada',escenas:[{t:'El juicio de Orlan',d:'Plan'}]}}));
    cpDirty=true;cpFlush();
    relPon(Harptos.nuevo(1492,5,10,12));   // el reloj: 10 de Mirtul de 1492

    // 1) apartado Eventos en Preparar
    await go('#campana/evento');
    ok('Preparar lleva el apartado Eventos, elegido',!!q('.cpt a[href="#campana/evento"][aria-selected="true"]')&&q('.gc-titulo').textContent==='Eventos');
    ok('sin evento abierto: cómo funcionan, con el límite de lo jugado',!!D('.cpevayuda')&&/3 de Mirtul, 1492 DR/.test(D('.cpevayuda').textContent));
    ok('el botón dice «+ Nuevo evento»',q('[data-act="cpnew"]').textContent==='+ Nuevo evento');

    // 2) crear: borrador con la fecha del reloj
    q('[data-act="cpnew"]').click();await wait(700);
    ok('nuevo: editor con la fecha del reloj (10 Mirtul 1492) y sin guardar aún',!!D('.cptitle')&&D('[data-cpfm="fecha"] [data-cpfmp="a"]').value==='1492'&&D('[data-cpfm="fecha"] [data-cpfmp="m"]').value==='m5'&&D('[data-cpfm="fecha"] [data-cpfmp="d"]').value==='10'&&EV().length===0);
    ok('nuevo: el título admite 80 caracteres y el texto público 400',D('.cptitle').maxLength===80&&D('[data-cpf="campos.publico"]').maxLength===400);
    await pon('.cptitle','La corona partida');
    await pon('[data-cpf="campos.tipo"]','traicion');
    const ev=EV()[0];
    ok('al escribir, el evento pasa a la campaña como nota «evento», privado',EV().length===1&&ev.nombre==='La corona partida'&&ev.campos.tipo==='traicion'&&ev.visibilidad==='dm'&&!ev.campos.pub);
    ok('la fila de la lista: tipo, fecha y «Privado»',/Traición · 10 de Mirtul, 1492 DR/.test(q('#cp-items .cpit.on').textContent)&&!!q('#cp-items .cpit.on .gc-est[data-gcest="ev-privado"]'));

    // 3) validar la fecha
    await fecha('fecha','31');
    ok('día 31: aviso y no se guarda fecha',/1 a 30/.test(err('fecha'))&&ev.campos.fecha===null);
    await fecha('fecha','2');
    ok('día 2: fecha válida y legible',!err('fecha')&&igual(ev.campos.fecha,{a:1492,m:5,d:2})&&D('[data-cpfm="fecha"] .cpfmtx').textContent==='2 de Mirtul, 1492 DR');
    await fecha('fecha','','','');
    ok('sin año ni mes: aviso de que sin fecha no se publica',/no se publica/.test(err('fecha'))&&ev.campos.fecha===null);

    // 4) una fiesta como fecha (y el Escudo-encuentro solo en bisiestos)
    await fecha('fecha',null,'f:midsummer','1492');
    ok('Pleno Verano como fecha: sin día',igual(ev.campos.fecha,{a:1492,f:'midsummer'})&&D('[data-cpfm="fecha"] [data-cpfmp="d"]').disabled&&D('[data-cpfm="fecha"] .cpfmtx').textContent==='Pleno Verano, 1492 DR');
    await fecha('fecha',null,'f:shieldmeet','1491');
    ok('Escudo-encuentro en 1491 (no bisiesto): aviso',/bisiestos/.test(err('fecha'))&&ev.campos.fecha===null);
    await fecha('fecha',null,null,'1492');
    ok('Escudo-encuentro en 1492: vale',igual(ev.campos.fecha,{a:1492,f:'shieldmeet'}));
    ok('el selector trae los meses y las fiestas en orden del calendario',[...D('[data-cpfm="fecha"] [data-cpfmp="m"]').options].map(o=>o.value).slice(1,5).join()==='m1,f:midwinter,m2,f:greengrass');

    // 5) rango: «Dura más de un día» y fin ≥ inicio
    await fecha('fecha','2','m5','1492');
    D('[data-cpevfin]').click();await wait(300);
    ok('dura más de un día: aparece «Hasta» con la misma fecha',!!D('[data-cpfm="fin"]')&&igual(ev.campos.fin,{a:1492,m:5,d:2}));
    await fecha('fin','1');
    ok('fin anterior al inicio: aviso y no se guarda',/anterior/.test(err('fin'))&&ev.campos.fin===null);
    await fecha('fin','3');
    ok('fin el 3: rango en la lista',igual(ev.campos.fin,{a:1492,m:5,d:3})&&/2–3 de Mirtul, 1492 DR/.test(q('#cp-items .cpit.on').textContent));

    // 6) publicar: dentro de lo jugado se ve entero; las notas del máster nunca salen
    await pon('[data-cpf="campos.publico"]','Orlan os vendió.');
    await pon('[data-cpf="campos.notas"]','SECRETO-DEL-MASTER');
    await pon('[data-cpf="campos.sesion"]','s1');
    await pon('[data-cpf="campos.escena"]','La fragua de Orlan');
    D('[data-cpf="campos.pub"]').click();await wait(150);
    {const p=scPub(ev);
     ok('publicado: el jugador lo ve entero, con su sesión y escena publicadas',!!p&&!p.anuncio&&p.publico==='Orlan os vendió.'&&p.sesion==='s1'&&p.escena==='La fragua de Orlan');
     ok('las notas del máster no viajan',!JSON.stringify(p).includes('SECRETO'));}
    ok('estado «Publicado» en el editor y en la lista',!!D('.cpevest[data-gcest="ev-publicado"]')&&!!q('#cp-items .cpit.on .gc-est[data-gcest="ev-publicado"]'));

    // 7) futuro: oculto con aviso; anunciado, solo título, fecha y tipo
    D('[data-cpevfin]').click();await wait(300);
    await fecha('fecha','20');
    ok('posterior a lo jugado: no sale y se avisa',scPub(ev)===null&&!!D('.cpevest[data-gcest="ev-oculto"]')&&!!q('#cp-items .cpit.on .gc-est[data-gcest="ev-oculto"]'));
    D('[data-cpf="campos.anuncia"]').click();await wait(150);
    {const p=scPub(ev);
     ok('anunciado: solo título, fecha y tipo',!!p&&p.anuncio&&p.nombre==='La corona partida'&&igual(p.fecha,{a:1492,m:5,d:20})&&p.ev==='traicion'&&p.publico===''&&p.sesion===''&&!JSON.stringify(p).includes('SECRETO'));
     ok('estado «Anunciado»',!!D('.cpevest[data-gcest="ev-anunciado"]'));}

    // 8) orden cronológico y borrar
    q('[data-act="cpnew"]').click();await wait(700);
    await pon('.cptitle','Antes de todo');await fecha('fecha','1','m1','1400');
    ok('la lista va por fecha del mundo',[...V().querySelectorAll('#cp-items .cpit .nm')].map(x=>x.textContent).join('|')==='Antes de todo|La corona partida');
    {const b=D('[data-act="cpdel"]');b.dataset.armed='1';b.click();await wait(700);}
    ok('borrar: fuera de la campaña',EV().length===1&&EV()[0]===ev&&location.hash==='#campana/evento');

    // 9) fecha del mundo de la sesión: «Usar reloj» y fin automático al marcarla jugada
    cpTab='plan';await go('#campana/sesion/s2');
    const s2=CP.find(i=>i.id==='s2');
    ok('la sesión tiene su fecha del mundo (al empezar y al terminar)',!!D('[data-cpfm="fm"]')&&!!D('[data-cpfm="fmFin"]')&&!s2.campos.fm);
    D('[data-act="cpfmreloj"][data-campo="fm"]').click();await wait(300);
    ok('«Usar reloj»: 10 de Mirtul de 1492',igual(s2.campos.fm,{a:1492,m:5,d:10})&&D('[data-cpfm="fm"] [data-cpfmp="d"]').value==='10');
    await fecha('fm','4');
    ok('editable a mano',igual(s2.campos.fm,{a:1492,m:5,d:4}));
    await pon('[data-cpf="campos.estado"]','jugada');
    ok('marcada jugada a mano sin fin: el fin, del reloj',s2.campos.estado==='jugada'&&igual(s2.campos.fmFin,{a:1492,m:5,d:10})&&D('[data-cpfm="fmFin"] [data-cpfmp="d"]').value==='10');
    await pon('[data-cpf="campos.estado"]','planeada');

    // 10) atajo «Marcar como evento» desde una escena
    D('[data-act="cpescev"][data-i="0"]').click();await wait(800);
    {const n=EV().find(x=>x!==ev);
     ok('crea el evento enlazado a la sesión y la escena, privado y con la fecha de la sesión',!!n&&n.nombre==='El juicio de Orlan'&&n.campos.sesion==='s2'&&n.campos.escena==='El juicio de Orlan'&&!n.campos.pub&&igual(n.campos.fecha,{a:1492,m:5,d:4}));
     ok('y abre su editor',!!n&&location.hash==='#campana/evento/'+n.id&&D('.cptitle').value==='El juicio de Orlan'&&D('[data-cpf="campos.sesion"]').value==='s2'&&D('[data-cpf="campos.escena"]').value==='El juicio de Orlan');}
    await go('#campana/sesion/s2');
    ok('la escena ya dice «Editar evento»',D('[data-act="cpescev"][data-i="0"]').textContent==='Editar evento');
    ok('se guarda en la campaña (camp-notes-v1)',(cpFlush(),EV().every(e=>(Store.get('camp-notes-v1')||'').includes(e.id))));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

testNav('La Crónica (máster): Eventos en Preparar, fecha del mundo, publicar y anunciar, fecha de la sesión y atajo desde la escena',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__cronica-dm.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-cronica-dm-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1440,900','--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__cronica-dm.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.equal(R.c.length,33,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
