// Jugador y DM en el navegador: el DM ve avisos de lo que tocan los jugadores; quien es jugador no ve combate ni objetos mágicos, y las criaturas le salen censuradas.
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

const AHORA=Date.now();
const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}],
  pendientes:[{id:'p1',t:AHORA,por:'Jugador',desc:'Espada',partes:[{c:'inventario',antes:[],despues:[{n:'Espada larga',cant:1}]}]}],
  registro:[{t:AHORA,a:'dano',d:'3',por:'Jugador'},{t:AHORA-1000,a:'cura',d:'2',por:'Máster'}]}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  try{
    await wait(1200);
    // ---- DM
    location.hash='#inicio';await wait(400);renderHome();
    const c=pjCambios();
    ok('el DM cuenta 1 cambio por aprobar y 1 de un jugador',c.pend===1&&c.ev.length===1&&c.nuevos===1);
    ok('aviso en la cabecera: 1 cambio por aprobar, a la página Cambios de jugadores',!document.getElementById('nav-pjb').hidden&&document.getElementById('nav-pjb').textContent.trim()==='1'&&document.getElementById('nav-pjb').getAttribute('href')==='#mesa-master/cambios-jugadores');   // tanda 5: en la cabecera (la placa)
    ok('la franja de la portada ya no sale',!document.getElementById('hs-cambios'));   // tanda 4: ya no existe
    document.getElementById('cat-cinta-mesa')?.click();await wait(60);   // el índice solo pinta la cinta elegida
    {const r=document.querySelector('#gr-estanteria [data-cat-id="cambios"]');
     ok('aviso en la Mesa del máster: «Cambios de jugadores» con chapita y Revisar',!!r&&r.getAttribute('href')==='#mesa-master/cambios-jugadores'&&r.querySelector('.cat-dato.cat-chapita')?.textContent.trim()==='1'&&r.getAttribute('aria-label').includes('1 por aprobar · 1 nuevo'));}
    PREFS.efectos=false;location.hash='#cambios-jugadores';await wait(900);   // la ruta vieja lleva a la página del libro Mesa del máster
    {const v=document.getElementById('mm-cambios-jugadores'),t=v.textContent;
     ok('página Cambios de jugadores (libro Mesa del máster): personaje, quién, cuándo y antes → después',location.hash==='#mesa-master/cambios-jugadores'&&!v.hidden&&t.includes('Lyra')&&t.includes('Propone')&&!!v.querySelector('time[datetime]')&&t.includes('+ Espada larga')&&!!v.querySelector('.cj-campo ins'));
     ok('aceptar y rechazar por cambio, sin «Retirar»',!!v.querySelector('[data-act="cjaceptar"][data-f="c1"][data-id="p1"]')&&!!v.querySelector('[data-act="cjrechazar"][data-f="c1"]')&&!v.querySelector('[data-act="pjretirar"]'));}
    location.hash='#personajes';await wait(500);
    document.querySelector('[data-plcinta="master"]').click();await wait(200);   // D9: los cambios están en la cinta «Máster» del libro
    ok('la lista de personajes enseña los cambios de los jugadores',!!document.querySelector('.pjcambios')&&document.querySelector('.pjcambios').textContent.includes('Lyra'));
    document.querySelector('[data-act="pjvisto"]').click();await wait(200);
    ok('marcar como vistos apaga lo nuevo',pjCambios().nuevos===0);
    ok('el DM ve las criaturas',CTABS.length===ctabs().length);   // (tanda 5: sin la barra de secciones con su enlace al combate)
    // ---- jugador
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');navRev();
    location.hash='#combate';await wait(500);
    ok('el jugador no entra en el combate',location.hash==='#inicio');
    location.hash='#compendio/criaturas';await wait(500);
    ok('sí entra en las criaturas del compendio, sin VD, CA ni PG en el índice',location.hash==='#compendio/criaturas'&&!document.querySelector('#vc-list [data-csort="cr"],#vc-list [data-csort="ac"],#vc-list td[data-l="PG"]'));
    {const cr=document.getElementById('vc-cr'),so=document.getElementById('vc-sort'),dm=['cr','ac','hp'];
     so.value='cr';cr.value='0-1';renderCreatureView();   // como si los hubiera dejado puestos el DM (o los forzara a mano)
     ok('el jugador no ordena ni filtra por VD, CA o PG: el filtro de VD oculto y vacío, esas opciones del orden fuera y el orden por nombre',cr.hidden&&cr.closest('label').hidden&&cr.value===''&&so.value==='name'&&[...so.options].filter(o=>dm.includes(o.value)).every(o=>o.hidden&&o.disabled));
     ok('el filtro de VD no recorta nada con el jugador (searchBest lo ignora)',searchBest('','','0-1').length===allBest().length);
     const m=allBest().find(x=>(x.t||[]).length&&String(x.t[0][0]||'').trim().length>3),q=m?String(m.t[0][0]).trim():'';
     if(m){document.getElementById('vc-q').value=q;renderCreatureView();}
     ok('la búsqueda del jugador no encuentra criaturas por el texto de sus rasgos',!m||!VC_RES.includes(m)||searchBest(q).includes(m)||fold(tr(SIZE,m.sz||'')).includes(fold(q)));
     document.getElementById('vc-q').value='';renderCreatureView();}
    {const m=allBest()[0];
     if(m){location.hash=fichaHref('criaturas',m.n);await wait(500);}
     const v=[...document.querySelectorAll('#view-criaturas,#view-ficha')].find(x=>!x.hidden);
     ok('la criatura abierta sale censurada: nombre y tipo, sin estadísticas ni acciones',!m||(!!v&&!!v.querySelector('.sbcensura h3')&&v.querySelector('.sbcensura').textContent.includes('Solo el máster puede ver las estadísticas')&&!v.querySelector('.abil')&&!v.querySelector('.bactions')));}
    location.hash='#mesa';await wait(400);
    ok('ni en la ventana de mesa',location.hash==='#inicio');
    // (tanda 5: sin la barra de secciones; el jugador llega a Compendio y Personajes por las cintas del catálogo)
    ok('el jugador no ve la píldora del combate ni los avisos de la cabecera',document.getElementById('nav-cbpill').hidden&&document.getElementById('nav-rv').hidden&&document.getElementById('nav-pjb').hidden);
    ok('la pestaña de criaturas sigue y la de tablas desaparece',ctabs().some(x=>x[0]==='criaturas')&&!ctabs().some(x=>x[0]==='tablas'));
    ok('una criatura reducida de los módulos del máster siempre sale censurada',crCensurada({n:'X',_cen:1})&&crCensuraHTML({n:'Lobo',ty:'Beast',sz:'Medium',ac:13,hp:11}).includes('Contenido censurado')&&!/13|11/.test(crCensuraHTML({n:'Lobo',ty:'Beast',sz:'Medium',ac:13,hp:11})));
    ok('solo módulos del Manual del Jugador',modVeJug({ref:'mdj'})&&modVeJug({n:'Manual del Jugador 2024'})&&!modVeJug({ref:'gdm',n:'Guía del Máster 2024'})&&!modVeJug({n:'Mi módulo',mine:true}));
    {const M=mods(),j0=M.jug;M.jug={gdm:true,mdj:false};
     ok('el DM decide qué módulos ven sus jugadores (puede enseñar la Guía y esconder el Manual)',modVeJug({id:'gdm',ref:'gdm',n:'Guía del Máster 2024'})&&!modVeJug({id:'mdj',ref:'mdj',n:'Manual del Jugador 2024'})&&!modVeJug({id:'hb-x',n:'Mi módulo'}));
     M.jug=j0;}
    ok('sin objetos mágicos',compList('objetos').every(x=>x.k!=='magico'));
    ok('la búsqueda devuelve criaturas, sin su VD',!allBest().length||searchAll('todo','a').some(x=>x.ty==='criaturas')&&searchAll('todo','a').filter(x=>x.ty==='criaturas').every(x=>x.cr===undefined));
    // ---- ver como jugador
    Store.campaigns.setRol(Store.campaigns.active(),'master');Store.campaigns.verComo({m:'x',n:'Ana',pj:'c1'});
    ok('en «ver como jugador» el rol es de jugador y se sabe quién',Store.campaigns.rol()==='jugador'&&Store.campaigns.vista().n==='Ana');
    navRev();ok('sale el aviso de la vista de jugador',!document.getElementById('vistabar').hidden&&document.getElementById('vistabar').textContent.includes('Ana'));
    ok('la barra de la vista ofrece volver a la cuenta de DM y el botón «Ver como…» se esconde',document.querySelector('#vistabar [data-act="grpvistasalir"]').textContent.includes('DM')&&document.getElementById('nav-vc').hidden);
    ok('B6: viendo como un jugador que lleva un personaje de la campaña, entra en ella (sin el aviso de unir)',pjAqui()&&!jugSinPj());
    Store.campaigns.verComo({m:'y',n:'Bea',pj:''});
    ok('B6: viendo como un jugador sin personaje, la campaña queda tras el aviso',jugSinPj());
    Store.campaigns.verComo(null);
    ok('al salir vuelve a ser el máster',Store.campaigns.rol()==='master'&&!Store.campaigns.vista());
    renderCreatureView();
    ok('con el máster vuelven el filtro de VD y el orden por VD, CA y PG',!document.getElementById('vc-cr').hidden&&[...document.getElementById('vc-sort').options].every(o=>!o.hidden&&!o.disabled));
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');
    ok('el jugador no ve avisos de cambios',document.getElementById('nav-pjb').hidden&&!document.getElementById('hs-cambios'));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split(String.fromCharCode(10))[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__jugador.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('el DM ve los cambios de los jugadores y el jugador no ve combate ni las estadísticas de las criaturas',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-jug-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__jugador.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=18,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
