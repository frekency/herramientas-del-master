// Sesiones de campaña en el navegador: barra, iniciar, finalizar y resumen al diario.
// Desde la tanda A5 del libro de campaña: sin sesión en curso no hay franja (#sesbar oculta); se inicia desde el libro (apartado Sesiones:
// «Iniciar sesión» junto a «+ Nueva sesión», o «Iniciar esta sesión» en la entrada de una planeada). Desde A7 no hay calendario: «+ Nueva
// sesión» abre un diálogo que pide la fecha y la deja planeada. Desde A6 la franja tampoco se pinta dentro del libro con una sesión en curso: sus controles
// están en la cinta «Opciones» (#campana/opciones); fuera del libro (combate…) la franja en curso sigue igual, y en la portada la sustituye
// la nota «Hoy» del catálogo (esto último, antes en sesiones-libre-ui).
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import {test} from 'node:test';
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

/* fecha dentro del mes en curso y que no sea hoy */
const FECHA=(()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+(d.getDate()===1?'02':'01');})();
const STORE={'camp-notes-v1':{v:1,items:[{id:'s1',tipo:'sesion',nombre:'La mina',campos:{estado:'planeada',fecha:FECHA}}]},'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}]}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const body=()=>document.getElementById('pj-body'),F=()=>PJC.find(x=>x.id==='c1');
  const rol=async v=>{const s=document.getElementById('pj-rol');s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);};
  const click=async sel=>{const b=document.querySelector(sel);if(!b)throw new Error('no hay '+sel);b.click();await wait(150);};
  const typeIn=async(sel,v)=>{const i=document.querySelector(sel);if(!i)throw new Error('no hay '+sel);i.value=v;i.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);};
  try{
    await wait(1200);
    const bar=()=>document.getElementById('sesbar'),mod=()=>document.getElementById('sesmodal'),notas=()=>JSON.parse(Store.get('camp-notes-v1')||'{"items":[]}').items;
    const iniciar='#view-campana [data-act="sesstart"]',libro=()=>document.querySelector(iniciar);
    ok('sin sesión en curso no hay franja',bar().hidden&&!bar().querySelector('[data-act="sesstart"]'));
    location.hash='#combate';await wait(300);
    const main=document.querySelector('main.wrap');
    ok('el combate se puede usar sin sesión activa',!main.inert&&!document.getElementById('sesgate'));
    location.hash='#inicio';await wait(200);
    ok('lo demás sigue libre',!main.inert);
    location.hash='#campana/sesion';await wait(400);
    ok('el libro de campaña ofrece «Iniciar sesión» en Sesiones',!libro().hidden);
    await click(iniciar);
    ok('la ventana ofrece la sesión planeada',!mod().hidden&&[...document.querySelectorAll('#ses-sel option')].some(o=>o.textContent.includes('La mina')));
    await click('[data-act="sesgo"]');
    ok('se inicia y, dentro del libro, no sale ninguna franja',mod().hidden&&bar().hidden&&!bar().classList.contains('on')&&location.hash.startsWith('#campana/sesion/'));
    location.hash='#campana/opciones/sesion';await wait(400);
    {const d=document.getElementById('cp-det');ok('Opciones la enseña en curso con «Sesión en juego» y «Finalizar sesión»',d.textContent.includes('La mina')&&!!d.querySelector('[data-act="sesjuego"]')&&!!d.querySelector('[data-act="sesend"]')&&bar().hidden);}
    ok('queda guardada en curso',notas().find(n=>n.nombre==='La mina').campos.estado==='en curso');
    // (antes en sesiones-libre-ui) en la portada tampoco hay franja: la nota «Hoy» dice desde cuándo y cuánto lleva y la campaña activa trae los descansos y «Finalizar sesión»
    location.hash='#inicio';await wait(400);renderHome();await wait(100);
    {const h=document.querySelector('#gr-estanteria .cat-hoy'),ab=h&&h.querySelector('a.cat-btn'),acc=(catLibros().find(l=>l.id==='camp:'+Store.campaigns.active())||{acc:[]}).acc.map(a=>a.act).filter(Boolean);
     ok('en la portada, sin franja; la nota «Hoy» con el tiempo y «Abrir la sesión» (en juego)',bar().hidden&&/Sesión en curso: La mina · desde las \\d\\d:\\d\\d · /.test(h.textContent)&&ab.dataset.act==='sesjuego'&&/Abrir la sesión/.test(ab.textContent));
     ok('la campaña activa del catálogo trae Descanso corto, Descanso largo y Finalizar sesión',['relcorto','rellargo','sesend'].every(a=>acc.includes(a)));}
    // fuera del libro la franja en curso sigue saliendo
    location.hash='#combate';await wait(300);
    ok('con la sesión en curso el combate se abre y enseña la franja',!bar().hidden&&bar().classList.contains('on')&&bar().textContent.includes('La mina')&&!main.inert);
    // finalizar con resumen (desde la franja, fuera del libro)
    await click('#sesbar [data-act="sesend"]');
    ok('la ventana de finalizar pide un resumen opcional',!mod().hidden&&!!document.getElementById('ses-res')&&!!document.getElementById('ses-pub'));
    document.getElementById('ses-res').value='Bajaron a la mina y hallaron un cofre.';document.getElementById('ses-pub').checked=true;
    await click('[data-act="sesfin"]');
    const ns=notas(),d=ns.find(n=>n.nombre==='La mina');
    ok('la sesión queda jugada',ns.find(n=>n.nombre==='La mina').campos.estado==='jugada');
    ok('el resumen queda en la sesión, también para los jugadores, y no hay entrada de diario',d.campos.resumen.startsWith('Bajaron')&&d.campos.publico.startsWith('Bajaron')&&!ns.some(n=>n.tipo==='diario'));
    location.hash='#campana/sesion';await wait(400);
    ok('al terminar, la franja se va y el libro vuelve a ofrecer iniciar',bar().hidden&&!bar().classList.contains('on')&&!libro().hidden);
    // A7: sin calendario; «+ Nueva sesión» pide la fecha en un diálogo y la deja planeada
    ok('el libro no tiene calendario',!document.getElementById('cp-cal')&&!document.querySelector('#view-campana .cpcd'));
    const antes=notas().filter(n=>n.tipo==='sesion').length,hoyF=Notas.fechaDe(Date.now());
    await click('#view-campana [data-act="cpnew"]');await wait(150);
    ok('«+ Nueva sesión» abre el diálogo con la fecha (hoy por defecto) y no crea nada aún',!mod().hidden&&document.getElementById('ses-nf').value===hoyF&&notas().filter(n=>n.tipo==='sesion').length===antes);
    document.getElementById('ses-nf').value='2030-02-03';
    await click('#ses-body [data-act="cpsesnueva"]');await wait(300);
    ok('«Crear sesión» la planea en esa fecha',notas().filter(n=>n.tipo==='sesion').length===antes+1&&notas().some(n=>n.campos.fecha==='2030-02-03'&&n.campos.estado==='planeada')&&mod().hidden);
    // la de hoy se inicia desde su entrada del libro
    const hoy=Notas.nuevo('sesion','La de hoy');hoy.campos.fecha=hoyF;CP.push(hoy);cpDirty=true;cpFlush();await wait(200);
    location.hash=Notas.href(hoy);await wait(400);
    ok('la entrada de una sesión planeada ofrece «Iniciar esta sesión»',!!document.querySelector('#cp-det [data-act="sesini"]:not([disabled])'));
    await click('#cp-det [data-act="sesini"]');
    ok('la de hoy queda en curso',notas().find(n=>n.nombre==='La de hoy').campos.estado==='en curso');
    location.hash='#campana/opciones/sesion';await wait(400);
    await click('#cp-det [data-act="sesend"]');document.getElementById('ses-next').value='2030-01-05';await click('[data-act="sesfin"]');
    ok('al finalizar se planea la próxima en su fecha',notas().some(n=>n.campos.fecha==='2030-01-05'&&n.campos.estado==='planeada'));
    // nueva sesión sin plan y finalizar sin resumen
    location.hash='#campana/sesion';await wait(400);
    await click(iniciar);
    ok('hay planeadas: se puede elegir o crear nueva',!!document.getElementById('ses-sel'));
    {const sl=document.getElementById('ses-sel');sl.value='';sl.dispatchEvent(new Event('change',{bubbles:true}));}
    document.getElementById('ses-nom').value='Epílogo';await click('[data-act="sesgo"]');
    ok('la nueva arranca en curso',notas().some(n=>n.nombre==='Epílogo'&&n.campos.estado==='en curso'));
    location.hash='#campana/opciones/sesion';await wait(400);
    await click('#cp-det [data-act="sesend"]');await click('[data-act="sesfin"]');
    ok('finalizar sin resumen no añade al diario',notas().filter(n=>n.tipo==='diario').length===0&&notas().find(n=>n.nombre==='Epílogo').campos.estado==='jugada');
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__sesiones.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('sesiones: se activa la que toca y se finaliza con resumen para el diario',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-ses-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__sesiones.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=24,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
