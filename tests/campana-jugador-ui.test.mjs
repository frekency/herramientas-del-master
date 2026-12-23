// Campaña vista por el jugador (Jugar y Grupo, su diario, los PNJ que se le enseñan, sesiones programadas) y panel de descanso del máster
// (qué hace, qué recupera y qué no cada personaje; anotar si dedica el descanso a fabricar).
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)
import {testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6},{c:'mago',hp:4}],hp:3,slotsUsados:[2]}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const go=async h=>{location.hash=h;await wait(500);};
  const tabs=()=>document.querySelector('#view-campana .cptabs');
  try{
    await wait(1200);
    // ---- el jugador
    if(!pjCargado)pjLoad();cpLoad();cpLoaded=true;
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');
    CP.push(Notas.norm({id:'pub_n1',tipo:'npc',nombre:'Mirna la tabernera',texto:'Sirve vino.',visibilidad:'jugadores',campos:{}}),
      Notas.norm({id:'pub_s1',tipo:'sesion',nombre:'La torre',texto:'',visibilidad:'jugadores',campos:{fecha:'2099-01-01',estado:'planeada'}}),
      Notas.norm({id:'pub_s2',tipo:'sesion',nombre:'La posada',texto:'Llegasteis de noche.',visibilidad:'jugadores',campos:{fecha:'2026-01-01',estado:'jugada'}}));
    diaPon('c1',{cap:[{id:'d1',t:'Origen',x:'Nació en el puerto.',f:'2026-11-27',c:'Personaje'}],sem:1});
    PARTY.push({id:'p1',n:'Ana',hp:10,ac:12,in:0});
    const g=Grupos.sincronizar([],['p1'],{p1:'Ana'});g[0].miembros[0].pj='c1';Store.set(GKEY,JSON.stringify(g));
    await go('#campana/sesion');
    ok('el jugador ve Resumen, Jugar y Grupo (sin Preparar)',[...tabs().querySelectorAll('.cpsg')].map(x=>x.textContent).join()==='Resumen,Jugar,Grupo');
    ok('en Jugar: sesiones, diario y los PNJ que se le enseñan, sin encuentros',[...tabs().querySelectorAll('.cpt a')].map(a=>a.getAttribute('href')).join()==='#campana/sesion,#campana/diario,#campana/npc');
    ok('no puede crear sesiones ni notas',document.querySelector('#view-campana [data-act="cpnew"]').hidden);
    const lista=document.getElementById('cp-items').textContent;
    ok('ve la sesión pasada con su resumen y la programada',lista.includes('La posada')&&lista.includes('La torre'));
    document.querySelector('#cp-items a[href*="pub_s1"]').click();await wait(300);
    ok('la sesión programada dice que aún no hay resumen',document.getElementById('cp-det').textContent.includes('Todavía no hay resumen'));
    document.querySelector('#cp-items a[href*="pub_s2"]').click();await wait(300);
    ok('la sesión jugada enseña su resumen',document.getElementById('cp-det').textContent.includes('Llegasteis de noche'));
    await go('#campana/npc');
    ok('el PNJ visible sale en su pestaña',document.getElementById('cp-items').textContent.includes('Mirna'));
    await go('#campana/diario');
    ok('el diario es el de su personaje, sin lista: una fila con «Abrir diario» y sus entradas',document.querySelector('#view-campana .cpgrid').classList.contains('solodet')&&!!document.querySelector('#cp-det a[href="#diario/c1"]')&&document.getElementById('cp-det').textContent.includes('1 entrada'));
    document.querySelector('#cp-det a[href="#diario/c1"]').click();await wait(600);   // D1: el libro del diario, #diario/<id>
    ok('el jugador abre el libro de su diario, con la entrada migrada',location.hash==='#diario/c1'&&!document.querySelector('#view-diario .gd-libro').hidden&&!!document.querySelector('#view-diario .gd-fila')&&document.querySelector('#view-diario .gd-fila').textContent.includes('Origen'));
    document.getElementById('gd-nueva').click();await wait(150);document.getElementById('gd-nv-nota').click();await wait(500);
    {const t=document.querySelector('#view-diario textarea[data-gdcampo="b-x"]');t.value='Llegamos a Phandalin.';t.dispatchEvent(new Event('input',{bubbles:true}));await wait(500);}   // D5: la plantilla es un borrador hasta que se escribe algo
    ok('puede añadir una entrada a su diario',diaGet('c1').cap.length===2);
    document.getElementById('gd-cerrar').click();await wait(500);
    ok('«Cerrar el libro» le devuelve a Campaña › Jugar › Diario',location.hash==='#campana/diario');
    await go('#campana/jugadores');
    ok('ve el grupo en solo lectura',!document.getElementById('view-jugadores').hidden&&document.querySelector('#grp-body .grpjug .pcard').textContent.includes('Lyra')&&document.querySelector('#view-jugadores [data-act="pcnew"]').offsetParent===null);
    // B5: de un compañero (aquí Lyra: sin cuenta, no es «mío») se ven nombre, retrato, clase y PG; ni CA ni enlace a su ficha
    ok('el grupo enseña al compañero reducido: PG sí, ni CA ni su ficha',!!document.querySelector('#grp-body .grpcomp')&&document.querySelector('#grp-body .grpcomp').textContent.includes('3 / ')&&document.querySelector('#grp-body').textContent.includes('PG')&&!document.querySelector('#grp-body .shield')&&!document.querySelector('#grp-body a[href^="#personajes/"]'));
    await go('#campana/encuentros');
    ok('los encuentros no son del jugador',location.hash==='#inicio');
    // ---- lo que se publica de una sesión
    Store.campaigns.setRol(Store.campaigns.active(),'master');
    const plan=Notas.norm({id:'s9',tipo:'sesion',nombre:'Mañana',texto:'',campos:{fecha:'2099-02-02',estado:'planeada',escenas:[{t:'Secreto',pub:false}]}}),pasada=Notas.norm({id:'s8',tipo:'sesion',nombre:'Vieja',texto:'',campos:{fecha:'2000-01-01',estado:'planeada'}});
    const pb=scPub(plan);
    ok('una sesión programada se publica solo con nombre y fecha',pb&&pb.nombre==='Mañana'&&pb.fecha==='2099-02-02'&&pb.publico===''&&pb.escenas.length===0);
    ok('una programada con la fecha ya pasada no se publica',scPub(pasada)===null);
    ok('sin fecha no se publica',scPub(Notas.norm({id:'s7',tipo:'sesion',nombre:'Sin fecha',texto:'',campos:{estado:'planeada'}}))===null);
    // ---- descansos del máster
    await go('#campana/sesion');
    relActuar('relcorto');await wait(200);
    const mod=document.getElementById('sesmodal'),tx=()=>document.getElementById('ses-body').textContent;
    ok('el descanso corto abre el panel aunque no haya reloj',!mod.hidden&&tx().includes('Lyra')&&tx().includes('Tiene que hacer')&&tx().includes('dados de golpe'));
    ok('el descanso corto dice que los espacios de conjuro no vuelven',tx().includes('No recupera')&&tx().includes('siguen gastados'));
    relActuar('rellargo');await wait(200);
    ok('el descanso largo enseña lo que recupera',tx().includes('PG: sube de 3')&&tx().includes('Espacios de conjuro: recupera 2'));
    const sel=document.querySelector('#ses-body [data-desact]');sel.value='fabricar';sel.dispatchEvent(new Event('change',{bubbles:true}));
    const nota=document.querySelector('#ses-body [data-desnota]');nota.value='poción con útiles de herborista';nota.dispatchEvent(new Event('input',{bubbles:true}));
    const h=document.querySelector('#ses-body [data-deshoras]');h.value='4';h.dispatchEvent(new Event('input',{bubbles:true}));
    const a=desLoad().slice(-1)[0];
    ok('se anota que dedica el descanso a fabricar',a&&a.t==='largo'&&a.act.c1.tipo==='fabricar'&&a.act.c1.nota.includes('herborista')&&a.act.c1.h===4);
    sel.value='';sel.dispatchEvent(new Event('change',{bubbles:true}));
    ok('si lo quita, no queda anotado',!desLoad().some(x=>x.act&&x.act.c1));
    sesCierra();
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__campjug.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('el jugador ve Jugar y Grupo, su diario y los PNJ; el máster ve qué recupera cada personaje al descansar',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-campjug-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__campjug.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=18,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
