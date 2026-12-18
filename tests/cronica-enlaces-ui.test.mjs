// La Crónica, tanda 5 (enlaces): «Copiar a mi diario» crea en el diario del personaje del jugador la entrada de sesión con su origen y sin
// duplicarse; «Ver en mi diario» abre esa entrada y su hoja del máster lleva «Leer en la Crónica» (#cronica/<sesión>); sin personaje, el
// botón no sale y el índice explica por qué; Campaña › Jugar tiene «Abrir la Crónica» (solo el jugador); la estantería avisa de los capítulos
// sin leer (y deja de hacerlo al leerlos) sin revelar contenido; ninguna nota del máster llega al DOM ni al diario.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,testNav,ACCESO_JS} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

// un personaje de campaña (Lyra); su diario se crea o se quita en el flujo
const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}],hp:6}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const go=async h=>{location.hash=h;await wait(700);};
  const V=()=>document.getElementById('view-cronica'),q=s=>V().querySelector(s),qa=s=>[...V().querySelectorAll(s)];
  const secreto=el=>!!el&&/SECRETO/.test(el.innerHTML);
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);}
    PREFS.efectos=false;   // desde 900 px el cambio de libro lleva su efecto (cierre y apertura, o el tope de 3,5 s con el tiempo virtual): el flujo va sin Efectos, con el cambio en el acto
    if(!pjCargado)pjLoad();if(!cpLoaded){cpLoad();cpLoaded=true;}
    // el máster: dos sesiones jugadas y publicadas, una planeada en el futuro; notas privadas por todas partes
    const N=o=>CP.push(Notas.norm(o));
    N({id:'s1',tipo:'sesion',nombre:'La fragua',campos:{fecha:'2026-01-10',estado:'jugada',publico:'Llegasteis a la fragua de Orlan.',notas:'SECRETO-1',plan:'SECRETO-PLAN',
      escenas:[{t:'La fragua de Orlan',tipo:'social',pub:true,r:'Orlan os recibió.'},{t:'Plan secreto',pub:false,r:'SECRETO-2'}]}});
    N({id:'s2',tipo:'sesion',nombre:'El juicio',campos:{fecha:'2026-01-20',estado:'jugada',publico:'El juicio terminó mal.',notas:'SECRETO-3',escenas:[]}});
    N({id:'s3',tipo:'sesion',nombre:'La huida',campos:{fecha:'2099-03-01',estado:'planeada',notas:'SECRETO-4',escenas:[{t:'Plan secreto',d:'SECRETO-5'}]}});
    // el jugador: solo sus copias «pub_<id>» (lo que le llega de la sincronización)
    const copias=CP.filter(i=>!i.id.startsWith('pub_')).map(i=>{const p=scPub(i);return p?scPubNota(i.id,p):null;}).filter(Boolean);
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');
    CP.length=0;CP.push(...copias);
    Store.set('cronica-lector-v1','{}');{const p=lsGet(PREFKEY)||{};delete p.cronica;lsSet(PREFKEY,p);}PREFS.cronica={};
    {const D=diaLoad();delete D.c1;diaSave();}   // aún sin diario: el personaje no es suyo

    // 1) sin personaje suyo unido (B6): La Crónica no se abre; en su lugar, el aviso para unir uno
    await go('#cronica/s1');
    ok('sin personaje: no ve La Crónica sino el aviso para unir uno',V().hidden&&!q('#cr-cap-s1')&&!!document.querySelector('#view-unir:not([hidden]) .ju-aviso')&&/une uno de tus personajes/.test(document.getElementById('view-unir').textContent));
    await go('#inicio');

    // 2) con su diario: copiar, sin duplicar, y ver en el diario
    diaPon('c1',{cap:[],sem:1,auto:false});
    await go('#cronica/s1');
    ok('con personaje: el capítulo ofrece «Copiar a mi diario»',!!q('#cr-dia-s1')&&q('#cr-dia-s1').dataset.cr==='aDiario'&&/Copiar a mi diario/.test(q('#cr-dia-s1').textContent));
    q('#cr-dia-s1').click();await wait(400);
    const ents=()=>diaGet('c1').cap.filter(e=>e.ses==='s1'),e=ents()[0];
    ok('copiar crea una entrada de sesión con su origen (la sesión) y el resumen público',ents().length===1&&e.tp==='sesion'&&e.t==='La fragua'&&e.b[0].tipo==='dm'&&e.b[0].ses==='s1'&&/fragua de Orlan/.test(e.b[0].x)&&e.b[0].esc.length===1);
    ok('la entrada copiada no lleva nada del máster',!/SECRETO/.test(JSON.stringify(diaGet('c1'))));
    ok('el botón pasa a «Ver en mi diario»',q('#cr-dia-s1').dataset.cr==='verDiario'&&/Ver en mi diario/.test(q('#cr-dia-s1').textContent));
    crCopiaDiario('s1');crCopiaDiario('s1');
    ok('copiar otra vez no duplica',ents().length===1&&diaGet('c1').cap.length===1);
    ok('nada del máster en la Crónica',!secreto(V()));
    q('#cr-dia-s1').click();await wait(900);
    ok('«Ver en mi diario» abre esa entrada',location.hash==='#diario/c1'&&GD.modo==='entrada'&&GD.sel===e.id&&!document.querySelector('#view-diario .gd-libro').hidden);
    const lk=document.querySelector('#view-diario a[data-gdcronica="s1"]');
    ok('en el diario, la hoja del máster lleva «Leer en la Crónica» hacia ese capítulo',!!lk&&lk.getAttribute('href')==='#cronica/s1'&&/Leer en la Crónica/.test(lk.textContent));
    ok('nada del máster en el diario',!secreto(document.getElementById('view-diario')));
    lk.click();await wait(900);
    ok('«Leer en la Crónica» abre el capítulo',location.hash==='#cronica/s1'&&crEstado().V.cinta==='leer'&&qa('#cr-cIzq #cr-cap-s1, #cr-cDer #cr-cap-s1').length===1);

    // 3) Campaña › Jugar: el acceso a la Crónica, solo del jugador; las pestañas de siempre
    const acc=()=>document.querySelector('#view-campana [data-cpcronica]');
    await go('#campana/sesion');
    ok('Campaña › Jugar: «Abrir la Crónica» para el jugador',!!acc()&&acc().getAttribute('href')==='#cronica'&&acc().offsetParent!==null);
    ok('Campaña › Jugar: las pestañas siguen siendo las de siempre',[...document.querySelectorAll('#view-campana .cptabs .cpt a')].map(a=>a.getAttribute('href')).join()==='#campana/sesion,#campana/diario');
    await go('#campana/diario');
    ok('Campaña › Jugar › Diario: también a mano',!!acc()&&acc().offsetParent!==null);
    await go('#campana/jugadores');
    ok('Campaña › Grupo: no sale',!document.querySelector('[data-cpcronica]'));
    Store.campaigns.setRol(Store.campaigns.active(),'master');
    await go('#campana/sesion');
    ok('el máster no lo tiene en Jugar (usa la estantería)',!document.querySelector('[data-cpcronica]'));
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');

    // 4) la estantería: «N nuevos» con capítulos sin leer; al leerlos, nada (queda la próxima sesión, sin su nombre)
    Store.set('cronica-lector-v1','{}');{const p=lsGet(PREFKEY)||{};delete p.cronica;lsSet(PREFKEY,p);}PREFS.cronica={};
    await go('#inicio');
    // La Crónica ya no es un renglón aparte: el aviso va en el renglón de la campaña activa y en su acceso «Leer la Crónica» (página de la derecha)
    const ren=()=>document.querySelector('#gr-estanteria [data-cat-id="camp:'+Store.campaigns.active()+'"]'),dato=()=>(ren().querySelector('.cat-dato')||{}).textContent||'',enl=()=>(document.querySelector('#gr-estanteria .cat-acc a[href="#cronica"]')||{}).textContent||'';
    ok('portada: la campaña avisa de 2 capítulos nuevos en su Crónica',!!ren()&&/Crónica: 2 nuevos/.test(dato())&&/Leer la Crónica · 2 nuevos/.test(enl())&&!document.querySelector('#gr-estanteria [data-cat-id="cronica"]'));
    ok('portada: el aviso no revela contenido',!/fragua|juicio|huida|SECRETO/i.test(ren().outerHTML+enl())&&!secreto(document.getElementById('gr-estanteria')));
    await go('#cronica/indice');
    q('#cr-ajTodo').click();await wait(400);
    await go('#inicio');
    ok('portada: leídos, desaparece el aviso',!!ren()&&!/nuevo/.test(dato())&&!/nuevo/.test(enl()));
    ok('portada: queda la próxima sesión, solo con su fecha',/Leer la Crónica · próxima: /.test(enl())&&!/huida/i.test(ren().outerHTML+enl()));
    // 5) la memoria de crNovedades no deja datos viejos: llega por sincronización una copia nueva (sesión jugada) y vuelve el aviso
    CP.push(scPubNota('s4',{nombre:'El regreso',fecha:'2026-02-01',estado:'jugada',publico:'Volvisteis.',escenas:[]}));
    await go('#campana/sesion');await go('#inicio');
    ok('portada: tras sincronizar un capítulo nuevo, «1 nuevo»',!!ren()&&/Crónica: 1 nuevo(?!s)/.test(dato()));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

testNav('La Crónica (enlaces): copiar a mi diario sin duplicar, leer en la Crónica desde el diario, acceso desde Campaña › Jugar y aviso de la estantería',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__cronica-enlaces.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-cronica-enl-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1440,900','--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__cronica-enlaces.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript (comprobaciones hasta ahí: '+JSON.stringify(R.c)+')');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.equal(R.c.length,21,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
