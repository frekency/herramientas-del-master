// Los Puzles (#puzles): crearlos, cambiarlos, jugarlos, los intentos y llevarlos a la ventana de mesa; y la página de la ventana (desktop/mesa.html), que los pinta y manda los toques.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, la parte de navegador se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,read,testNav} from './lib.mjs';
import {BROWSER,execEdge} from './edge-compartido.mjs';

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
window.__env=[];window.__AppShell={platform:'win32',titlebar(){},mesa:{abrir(){},cerrar(){},enviar(p){window.__env.push(p);},onEstado(f){window.__est=f;}}};localStorage.clear();</script>`;
const FIN=`R.err=window.__err||[];const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  try{
    await new Promise(r=>document.readyState==='complete'?r():addEventListener('load',r));
    if(window.__ENTRADA)await window.__ENTRADA.lista;await wait(600);
    {const ac=document.getElementById('acctmodal'),fuera=()=>{if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}};fuera();if(ac)new MutationObserver(fuera).observe(ac,{attributes:true,attributeFilter:['hidden']});await wait(100);}
    document.documentElement.classList.remove('cargando','gate-web');
    PREFS.efectos=false;Store.campaigns.create('La Corona de Ceniza');if(!cpLoaded){cpLoad();cpLoaded=true;}
    const V=document.getElementById('view-puzles'),q=s=>V.querySelector(s),qq=s=>[...V.querySelectorAll(s)],P=()=>pzDe(location.hash.split('/')[1]),pulsa=e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true}));
    const op=(k,v)=>{const e=q('[data-pzl-op="'+k+'"]'+(k==='dif'?'[value="'+v+'"]':''));if(e.type==='checkbox'||e.type==='radio')e.checked=k==='dif'||v;else e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));},hoja=a=>pulsa(q('[data-pzl="'+a+'"]'));

    // ---- el libro
    location.hash='#puzles';await wait(900);
    ok('abre su libro con todos los tipos',curView()==='puzles'&&!V.hidden&&qq('.pzl-tipo').length===Puzles.TIPOS.length&&q('[data-pzl-pie]').hidden);
    for(const [t] of Puzles.TIPOS){pulsa(q('.pzl-tipo[data-t="'+t+'"]'));await wait(120);ok('crea y pinta: '+t,P()&&P().t===t&&q('.pz .pz-d')&&q('.pz [data-z]')&&!/NaN|undefined/.test(q('.pz').innerHTML)&&!!q('[data-pzl-op="max"]'));location.hash='#puzles';await wait(120);}
    ok('salen en la lista',qq('.pzl-lista li').length===Puzles.TIPOS.length);

    // ---- cambiarlo y jugarlo
    location.hash='#puzles/'+pzLista().find(p=>p.t==='orden').id;await wait(150);
    op('conj','letras');ok('cambiar los símbolos hace otro',P().conj==='letras'&&/^[A-Z]$/.test(P().d.sol[0]));
    {const i=q('[data-pzl-sol]');i.value='luz';i.dispatchEvent(new Event('change',{bubbles:true}));}ok('la solución a mano',P().d.sol.join('')==='LUZ'&&P().txt==='');
    {const i=q('[data-pzl-txt="txt"]');i.value='Disipa la oscuridad';i.dispatchEvent(new Event('input',{bubbles:true}));}ok('el enunciado se ve en el tablero',q('.pz-cab p').textContent==='Disipa la oscuridad');
    op('max','2');ok('los intentos salen en el tablero',P().max===2&&q('.pz-in').textContent==='Quedan 2 intentos');
    const mal=()=>pulsa(q('.pz [data-z="s'+P().d.los.findIndex(s=>s!==P().d.sol[0])+'"]'));
    mal();ok('un fallo gasta uno',P().fal===1&&/Queda 1 intento$/.test(q('.pz-in').textContent));mal();ok('sin intentos, se acaba',P().ko&&q('.pz.ko')&&!q('.pz [data-z]'));
    hoja('reinicia');ok('reiniciar los devuelve',!P().ko&&P().fal===0&&!!q('.pz [data-z]'));op('abre','reja');
    for(const s of 'LUZ')pulsa(q('.pz [data-z="s'+P().d.los.indexOf(s)+'"]'));ok('se resuelve tocando y se abre la reja',P().ok&&q('.pz.ok.abre .pz-ho.re'));
    const antes=P().d.sol.join();hoja('otro');ok('otro igual, con sus ajustes',P().d.sol.join()!==antes&&P().max===2&&P().abre==='reja'&&P().txt==='Disipa la oscuridad');hoja('deshace');ok('se puede deshacer',P().d.sol.join()===antes);

    // ---- la mesa
    const id=P().id,ult=()=>window.__env.filter(p=>p.tipo==='escena').at(-1);hoja('reinicia');
    window.__est([1]);await wait(200);hoja('ensena');await wait(50);
    {const c=ult().capas[0];R.capa=c;ok('se enseña en la ventana, sin la solución',c.tipo==='puzle'&&c.k==='orden'&&!('sol' in c.d)&&!JSON.stringify(c).includes('clave')&&msPuzleEn(id).join()==='1');}
    const n0=window.__env.length;await ejecutaMando({k:'puzle',id:ult().capas[0].id,z:'s'+P().d.los.indexOf('L'),v:1});
    ok('un toque en la ventana juega, y se manda al momento',P().e.on.length===1&&window.__env.length>n0&&ult().capas[0].d.on.length===1&&q('.pz-c'));
    hoja('quita');ok('se quita',msPuzleEn(id).length===0);
    await wait(1700);ok('se guarda en la cuenta',JSON.parse(Store.get(PREFKEY)).puzles.l.some(p=>p.id===id));

    // ---- la Pantalla del máster
    location.hash='#mesa-master/pantalla';await wait(900);pulsa(document.querySelector('[data-ms="add"][data-t="puzle"]'));await wait(100);
    ok('se añade a la escena',MS.capas.at(-1).tipo==='puzle'&&MS.capas.at(-1).pid&&document.querySelector('[data-msf="pid"]'));

    // ---- el jugador no entra
    location.hash='#inicio';await wait(300);Store.campaigns.setRol(Store.campaigns.active(),'jugador');await wait(200);location.hash='#puzles';await wait(500);
    ok('el jugador no entra',curView()!=='puzles');
  }catch(e){R.c.push(['excepción: '+(e&&e.stack||e),false]);}
  ${FIN}
})();
</script><script type="module">import {ejecuta} from './js/solo-app/mandos-acciones.js';window.ejecutaMando=ejecuta;</script>`;
/* la página de la ventana: recibe la escena, la pinta y dice qué se toca */
const MESA=read('desktop/mesa.html').replace('<script>',`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));window.__acc=[];window.__Mesa={onMostrar:f=>{window.__pon=f;},listo(){},pantallaCompleta(){window.__pc=1;},accion:a=>window.__acc.push(a)};</script><script>`)
  .replace('</body>',()=>`<script>(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]),az=s=>()=>{s=(s*1664525+1013904223)>>>0;return s/2**32;};
  try{
    const pon=p=>window.__pon({tipo:'escena',nombre:'P',fondo:'#000000',fundido:0,aspecto:'auto',capas:[{tipo:'puzle',id:'c1',x:0,y:0,w:100,h:100,op:1,visible:true,fondo:true,src:'',...Puzles.vista(p)}]});
    for(const [t] of Puzles.TIPOS){pon(Puzles.nuevo(t,{dif:2},az(5)));await wait(120);const s=document.querySelector('#lienzo .pz-d'),b=s&&s.getBoundingClientRect(),z=[...document.querySelectorAll('#lienzo [data-z]')].map(e=>e.querySelector('.mc')||e);
      ok('se pinta y cabe: '+t,b&&b.height>200&&z.length&&z.every(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;}));}
    let p=Puzles.nuevo('piezas',{dif:1},az(3));pon(p);await wait(120);document.querySelector('#lienzo [data-z="c1"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));
    ok('un toque sale como acción',JSON.stringify(window.__acc)==='[{"k":"puzle","id":"c1","z":"c1"}]');
    document.querySelector('#lienzo [data-z="c1"]').focus();p=Puzles.toca(Puzles.toca(p,'c1'),'c2');pon(p);await wait(150);ok('el foco sigue en su sitio',document.activeElement.dataset.z==='c1');
    document.querySelector('#lienzo [data-z="c1"]').dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));ok('dos toques seguidos no cambian la pantalla completa',!window.__pc);
    pon(Puzles.resuelve({...p,abre:'puerta'}));await wait(150);ok('resuelto: se abre la puerta y no se toca',document.querySelector('#lienzo .pz.gana .pz-ho.iz')&&!document.querySelector('#lienzo [data-z]'));
  }catch(e){R.c.push(['excepción: '+(e&&e.stack||e),false]);}
  ${FIN}})();</script></body>`);

async function corre(url,pagina,min){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u===url){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(pagina());}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const prof=mkdtempSync(path.join(os.tmpdir(),'hdm-pzl-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--mute-audio','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1440,900','--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${srv.address().port}${url}`],{maxBuffer:64<<20,timeout:80000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.ok(R.c.length>=min,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
}
testNav('Puzles: el libro del máster y la mesa',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:90000},()=>corre('/__pzl.html',()=>paginaTest(head,TAIL),30));
testNav('Puzles: la página de la ventana de mesa',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:90000},()=>corre('/__mesa.html',()=>MESA,16));
