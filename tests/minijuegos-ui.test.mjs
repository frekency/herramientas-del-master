// Libro Minijuegos (#minijuegos): jugar, tirar, editar, llevar a la campaña y enseñar en la ventana de mesa.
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
    PREFS.efectos=false;PREFS.bandejaDados=false;Store.campaigns.create('La Corona de Ceniza');if(!cpLoaded){cpLoad();cpLoaded=true;}
    const V=document.getElementById('view-minijuegos'),q=s=>V.querySelector(s),G=mjEstado,b=(a,x='')=>q('[data-mj="'+a+'"]'+x),pon=(e,v,ev='change')=>{e.value=v;e.dispatchEvent(new Event(ev,{bubbles:true}));};
    const boton=t=>[...document.querySelectorAll('dialog.ask button')].find(x=>x.textContent===t),P=()=>G().partidas[G().sel];

    // ---- jugar uno de la app
    location.hash='#minijuegos';await wait(900);
    ok('abre su libro con los de la app',curView()==='minijuegos'&&V.querySelectorAll('.mj-item').length===Minijuegos.MODELOS.length&&q('.mj-nom').textContent==='La última jarra');
    for(const [n,m] of [['Ada','20'],['Bruto','-10']]){q('.mj-mas [name="n"]').value=n;q('.mj-mas [name="m"]').value=m;q('.mj-mas').requestSubmit();}
    ok('participantes con su modificador',P().gente.length===2&&P().gente[0].mod===20&&V.querySelectorAll('.mj-gente>li').length===2);
    b('sigue').click();ok('pasa de fase',P().fase===1&&b('fase','[data-i="1"]').getAttribute('aria-pressed')==='true');
    b('tira',':not([data-p])').click();await wait(100);
    ok('todos tiran contra la CD',P().gente[0].ok===1&&P().gente[1].no===1&&q('.mj-tot.si')&&q('.mj-tot.no'));
    b('ronda','[data-d="1"]').click();ok('la CD sube con la ronda',/12/.test(q('.mj-cd').textContent)&&!q('.mj-tot'));
    const pl=()=>P().gente[1].id;b('tira','[data-p="'+pl()+'"]').click();await wait(50);ok('uno solo, y queda en el historial',P().gente[1].no===2&&P().gente[0].ok===1&&/Bruto/.test(JSON.stringify(tiradaLee().slice(-1))));
    b('no','[data-p="'+pl()+'"][data-d="1"]').click();ok('con tres fallos, fuera',!!q('.mj-gente .mj-fuera')&&/Ada/.test(q('.mj-fin').textContent));

    // ---- la ventana de mesa
    ok('sin ventana abierta lo dice',!b('mesa')&&/Pantalla del máster/.test(q('.mj-hoja').textContent));
    window.__est([1]);await wait(300);ok('con una ventana, se puede enseñar',!!b('mesa','[data-que="fase"]'));
    const T=()=>MESA_VIVA[1].capas.map(c=>c.t).join('|');
    b('mesa','[data-que="fase"]').click();ok('la fase, con marcador y sin la CD',MESA_VIVA[1].capas.length===3&&/¡Arriba!/.test(T())&&/en pie Ada/.test(T())&&!/CD/.test(T()));
    q('[data-mj-m="cd"]').click();ok('la CD, si se pide',/CD 12/.test(T()));
    b('fase','[data-i="2"]').click();ok('cambia sola al pasar de fase',/Entre jarra y jarra/.test(T())&&MESA_VIVA[1].capas.length===3);
    ok('y las trampas no se enseñan',!/disimulo/.test(T()));
    b('mesaquita').click();ok('se quita',MESA_VIVA[1].capas.length===0);

    // ---- crear uno
    b('nuevo').click();ok('nuevo no crea nada todavía',G().edita&&G().lista.length===0&&b('listo'));
    b('listo').click();ok('y sin tocar se descarta',!G().edita&&G().lista.length===0);
    b('nuevo').click();pon(q('[data-mj-f="n"]'),'Torre de vasos','input');ok('al escribir, se guarda',G().lista.length===1&&G().lista[0].n==='Torre de vasos');
    pon(q('[data-mj-f="tn"]'),'Poner un vaso','input');pon(q('[data-mj-f="th"]'),'hab:juego');pon(q('[data-mj-f="tcd"]'),'14');
    pon(q('[data-mj-f="tdados"]'),'patata');ok('unos dados que no valen no entran',G().lista[0].fases[0].tiradas[0].dados==='1d20'&&q('[data-mj-f="tdados"]').value==='1d20');
    b('fmas').click();ok('otra fase, con el foco en su nombre',G().lista[0].fases.length===2&&document.activeElement.dataset.k==='fn1');
    pon(q('[data-mj-f="fn"][data-i="1"]'),'El derrumbe','input');b('fmueve','[data-i="1"][data-d="-1"]').click();ok('se reordenan',G().lista[0].fases[0].n==='El derrumbe');
    b('listo').click();const id=G().sel;ok('queda elegido y en la lista',q('.mj-nom').textContent==='Torre de vasos'&&q('.mj-item[aria-current]').dataset.id===id);
    location.hash='#inicio';await wait(400);ok('se guarda en la cuenta',PREFS.minijuegos.lista[0].id===id);
    location.hash='#minijuegos';await wait(700);const t=G().lista[0].fases[1].tiradas[0];ok('y vuelve entero',G().sel===id&&t.cd===14&&t.h==='hab:juego'&&t.n==='Poner un vaso');

    // ---- copia de uno de la app y a la campaña
    b('abre','[data-id="app:cuervo-y-corona"]').click();ok('los de la app no se editan',!b('edita')&&!!b('copia'));
    b('copia').click();ok('se copian',G().lista.length===2&&G().edita&&G().edita.n==='Cuervo y corona');b('listo').click();
    b('campana').click();await wait(200);const n=CP.find(i=>i.tipo==='puzzle');ok('a la campaña, en «Puzzles y juegos»',n&&n.nombre==='Cuervo y corona'&&/Farolear/.test(n.campos.reglas)&&n.visibilidad==='dm');boton('Seguir aquí').click();await wait(100);
    b('edita').click();b('borra').click();await wait(100);boton('Eliminar').click();await wait(100);ok('se elimina',G().lista.length===1&&!G().edita);

    // ---- el jugador no entra
    location.hash='#inicio';await wait(300);Store.campaigns.setRol(Store.campaigns.active(),'jugador');await wait(200);location.hash='#minijuegos';await wait(500);
    ok('el jugador no entra',curView()!=='minijuegos');
  }catch(e){R.c.push(['excepción: '+(e&&e.stack||e),false]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

testNav('Minijuegos: jugar, editar y enseñar en la mesa',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:90000},async()=>{
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__mj.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const prof=mkdtempSync(path.join(os.tmpdir(),'hdm-mj-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--mute-audio','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1440,900','--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${srv.address().port}/__mj.html`],{maxBuffer:64<<20,timeout:80000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=28,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
