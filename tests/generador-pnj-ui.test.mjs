// Generador de PNJ (#generador-pnj) y «Tirar en una tabla» (Pantalla del máster, inventario de una nota y sesión en juego).
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, la parte de navegador se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,testNav} from './lib.mjs';
import {BROWSER,execEdge} from './edge-compartido.mjs';

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
window.__env=[];window.__AppShell={platform:'win32',titlebar(){},mesa:{abrir(){},cerrar(){},enviar(p){window.__env.push(p);},onEstado(f){window.__est=f;}}};localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  try{
    await new Promise(r=>document.readyState==='complete'?r():addEventListener('load',r));
    if(window.__ENTRADA)await window.__ENTRADA.lista;await wait(600);
    {const ac=document.getElementById('acctmodal'),fuera=()=>{if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}};fuera();if(ac)new MutationObserver(fuera).observe(ac,{attributes:true,attributeFilter:['hidden']});await wait(100);}
    document.documentElement.classList.remove('cargando','gate-web');
    PREFS.efectos=false;Store.campaigns.create('La Corona de Ceniza');if(!cpLoaded){cpLoad();cpLoaded=true;}
    const V=document.getElementById('view-generador-pnj'),q=s=>V.querySelector(s),G=gpnEstado,cambia=(e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));},act=(r,a)=>r.querySelector('[data-tta="'+a+'"]');

    // ---- el generador
    location.hash='#generador-pnj';await wait(900);
    ok('abre su libro con un PNJ ya hecho',curView()==='generador-pnj'&&!V.hidden&&G().p.nombre&&V.querySelectorAll('.gp-fila').length===GenPNJ.CAMPOS.length);
    let a={...G().p};cambia(q('[data-gp-op="genero"]'),'f');
    ok('cambiar el género solo toca lo suyo',G().p.genero==='f'&&G().p.especie===a.especie&&G().p.edad===a.edad&&G().p.aspecto===a.aspecto);
    cambia(q('[data-gp-op="especie"]'),'Enano');ok('la especie elegida',G().p.especie==='Enano'&&G().p.genero==='f');
    {const n=q('.gp-nombre');n.value='Ada Prueba';n.dispatchEvent(new Event('input',{bubbles:true}));}
    ok('lo escrito a mano se fija',G().fijos.has('nombre')&&q('[data-gp="fija"][data-k="nombre"]').getAttribute('aria-pressed')==='true');
    q('[data-gp="genera"]').click();ok('«Generar otro» respeta lo fijado y guarda el anterior',G().p.nombre==='Ada Prueba'&&G().antes.length===1);
    q('[data-gp-con="secreto"]').click();ok('se puede quitar un dato',!q('#gp-d-secreto')&&!G().p.secreto);
    q('[data-gp-con="secreto"]').click();ok('y volver a pedirlo',!!q('#gp-d-secreto')&&!!G().p.secreto);
    TABLES.push(tbMake('Oficios: minas',1,['Oficio'],{Oficio:['Picador{/a}']}));saveTables();location.hash='#inicio';await wait(400);location.hash='#generador-pnj';await wait(700);
    cambia(q('[data-gp-op="ambiente"]'),'minas');ok('una tabla propia es un ambiente nuevo',G().p.oficio==='Picadora');
    q('[data-gp="guarda"]').click();await wait(300);
    const npc=CP.find(i=>i.tipo==='npc');ok('se guarda como PNJ, solo para el máster',npc&&npc.nombre==='Ada Prueba'&&npc.campos.rol==='Picadora'&&npc.visibilidad==='dm');
    [...document.querySelectorAll('dialog.ask button')].find(b=>b.textContent==='Abrir su ficha').click();await wait(700);ok('y se abre su ficha',location.hash===Notas.href(npc));

    // ---- botín para el inventario
    document.querySelector('[data-tta="inv"]').click();await wait(100);
    {const D=document.querySelector('.tt-dlg');ok('la ventana se abre por «Botín»',D&&D.open&&D.querySelector('[data-tt="cat"]').value==='botin');
      D.querySelector('[data-k="3"]').click();ok('tres tiradas, tres resultados',D.querySelectorAll('.tt-res>li').length===3);
      act(D,'guarda').click();ok('al inventario',cpGet(npc.id).campos.inventario.length===1&&cpGet(npc.id).campos.inventario[0].n);
      act(D,'cierra').click();for(let i=0;i<40&&document.querySelector('.tt-dlg');i++)await wait(50);ok('se cierra',!document.querySelector('.tt-dlg'));}
    ok('el precio pasa a su casilla',ttObjeto({t:'Rubí (50 po)',n:'x'}).p==='50 po'&&ttObjeto({t:'Rubí (50 po)',n:'x'}).n==='Rubí'&&ttObjeto({t:'Cáliz',n:'Obras de arte de 25 po'}).p==='25 po');

    // ---- una fila que solo manda a otra tabla
    TABLES.push(tbMake('Prueba: joyas de 25 po',1,['Joya'],{Joya:['Anillo']}));
    {const r=ttSaca(tbMake('Prueba: tesoro',1,['Tesoro'],{Tesoro:['Tira en la tabla "Prueba: joyas de 25 po".']})),x=ttSaca(tbMake('Prueba: suelta',1,['Tesoro'],{Tesoro:['Tira en la tabla "No existe".']}));
      ok('una fila que manda a otra tabla tira en ella',r.t==='Anillo'&&ttObjeto(r).p==='25 po'&&x.t==='Tira en la tabla "No existe".');}

    // ---- la sesión en juego
    const s=Notas.norm({tipo:'sesion',nombre:'Sesión 1'});CP.push(s);
    {const h=document.createElement('div');h.innerHTML=cpJuego(s);document.body.append(h);h.querySelector('[data-tta="ses"]').click();h.remove();
      const D=document.querySelector('.tt-dlg');act(D,'nota').click();ok('como nota, enlazada a la sesión',s.campos.extras.length===1&&cpGet(s.campos.extras[0]).tipo==='nota');act(D,'cierra').click();}

    // ---- la Pantalla del máster
    location.hash='#mesa-master/pantalla';await wait(900);
    const P=document.getElementById('ms-tablasp');document.querySelector('#ms-tabs [data-tab="tablas"]').click();
    ok('la pestaña «Tablas»',document.getElementById('ms-izq').dataset.tab==='tablas'&&P.querySelector('[data-tt="cat"]')&&!act(P,'ensena'));
    window.__est([1]);await wait(200);ok('con una ventana abierta se puede enseñar',!!act(P,'ensena'));
    const antes=MS.capas.length;act(P,'ensena').click();P.querySelectorAll('[data-tta="ensena"]')[1].click();
    ok('en la ventana, un solo cartel, sin tocar lo que se prepara',MESA_VIVA[1].capas.length===1&&MESA_VIVA[1].capas[0].t===P.querySelectorAll('.tt-txt')[1].textContent&&MS.capas.length===antes);
    act(P,'escena').click();ok('o a la escena que se prepara',MS.capas.length===antes+1&&MESA_VIVA[1].capas.length===1);

    // ---- el jugador no entra
    location.hash='#inicio';await wait(300);Store.campaigns.setRol(Store.campaigns.active(),'jugador');await wait(200);location.hash='#generador-pnj';await wait(500);
    ok('el jugador no entra',curView()!=='generador-pnj');
  }catch(e){R.c.push(['excepción: '+(e&&e.stack||e),false]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

testNav('Generador de PNJ y «Tirar en una tabla»',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:90000},async()=>{
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__gpn.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const prof=mkdtempSync(path.join(os.tmpdir(),'hdm-gpn-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1440,900','--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${srv.address().port}/__gpn.html`],{maxBuffer:64<<20,timeout:80000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=22,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
