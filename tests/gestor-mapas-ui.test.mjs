// Mapas (#mapas): traer un mapa, dibujar sus habitaciones, puertas, ventanas, luces y objetos, jugar con él y que lo corregido llegue a la partida.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, la parte de navegador se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,testNav} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)


const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));
// decode() a veces no termina con el tiempo virtual del navegador sin pantalla (la app, en tiempo real, sí): aquí basta con que la imagen esté cargada
const head=`<script>HTMLImageElement.prototype.decode=function(){return new Promise((ok,ko)=>{if(this.complete&&this.naturalWidth)return ok();this.addEventListener('load',()=>ok());this.addEventListener('error',ko);});};window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  try{
    await new Promise(r=>document.readyState==='complete'?r():addEventListener('load',r));
    if(window.__ENTRADA)await window.__ENTRADA.lista;await wait(600);
    {const ac=document.getElementById('acctmodal'),fuera=()=>{if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}};fuera();if(ac)new MutationObserver(fuera).observe(ac,{attributes:true,attributeFilter:['hidden']});await wait(100);}
    document.documentElement.classList.remove('cargando','gate-web');   // sin cuenta en la prueba
    PREFS.efectos=false;Store.campaigns.create('La Corona de Ceniza');if(!cpLoaded){cpLoad();cpLoaded=true;}
    const V=document.getElementById('view-mapas'),$g=s=>V.querySelector(s),$$g=s=>[...V.querySelectorAll(s)],G=()=>gesEstado();
    const menu=()=>[...document.querySelectorAll('#mtmenu button')],dlg=async t=>{for(let i=0;i<50;i++){const d=[...document.querySelectorAll('dialog.ask')].pop(),b=d&&[...d.querySelectorAll('button')].find(b=>b.textContent===t);if(b){b.click();return d;}await wait(100);}return null;};
    // el puntero, en casillas del mapa abierto
    const px=(x,y)=>{const r=$g('.gs-hoja').getBoundingClientRect(),k=G().cuad,c=cpGet(G().id).campos.cuadricula;return [r.left+(k.offx+x*k.casilla)/c.w*r.width,r.top+(k.offy+y*k.casilla)/c.h*r.height];};
    const lanza=(t,x,y,b)=>{const [cx,cy]=px(x,y),e=$g('.gs-lienzo');e.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,composed:true,pointerId:1,pointerType:'mouse',isPrimary:true,button:t==='pointermove'?-1:0,buttons:b,clientX:cx,clientY:cy}));};
    const traza=async(a,b)=>{lanza('pointermove',a[0],a[1],0);lanza('pointerdown',a[0],a[1],1);if(b){lanza('pointermove',(a[0]+b[0])/2,(a[1]+b[1])/2,1);lanza('pointermove',b[0],b[1],1);}const f=b||a;lanza('pointerup',f[0],f[1],0);await wait(150);};
    // al cambiar de herramienta, sus opciones ocupan más o menos y el lienzo se recoloca: se espera a que pare
    const quieto=async()=>{for(let i=0,a='',n=0;i<60&&n<3;i++){const r=$g('.gs-hoja').getBoundingClientRect(),b=[r.left,r.top,r.width].join();n=b===a?n+1:0;a=b;await wait(40);}};
    const herr=async(h,o)=>{const b=$g('.gs-h[data-h="'+h+'"]');if(b.getAttribute('aria-pressed')!=='true')b.click();await wait(60);for(const k in o||{}){const e=$g('[data-go="'+k+'"]');if(e.type==='checkbox')e.checked=o[k];else e.value=o[k];e.dispatchEvent(new Event('change',{bubbles:true}));await wait(40);}await quieto();};
    const cuenta=()=>{const p=G().plano,c={};for(const s of p.m)c[s[0]]=(c[s[0]]||0)+1;return c;};

    // ---- la lista y un mapa de los de la app
    location.hash='#mapas';await wait(900);
    ok('abre su propio libro, distinto del generador',curView()==='mapas'&&!V.hidden&&$g('.gk-libro[data-gklibro="mapas"]'));
    ok('se pueden traer del ordenador, de internet, de la app o generarlos',['pc','web','app','generar'].every(k=>$g('[data-gs="'+k+'"]'))&&$g('.gs-file').accept==='image/*');
    $g('[data-gs="app"]').click();await wait(200);menu().find(b=>/Losas/.test(b.textContent)).click();await dlg('Crear');for(let i=0;i<50&&!G().id;i++)await wait(100);await wait(600);
    const id=G().id;ok('queda guardado como nota, abierto y en su dirección',id&&cpGet(id)&&location.hash==='#mapas/'+id);

    // ---- habitaciones, puertas, ventanas, luces y objetos
    await herr('sala',{'sala.luz':'0'});await traza([2.5,2.5],[9.5,8.5]);await traza([10.5,2.5],[17.5,8.5]);
    ok('dos habitaciones con sus paredes, a oscuras',G().plano.z.length===2&&G().plano.z.every(z=>z.luz===0)&&cuenta().m>=5);
    await herr('puerta');await traza([10,5.4]);ok('una puerta en la pared de en medio',cuenta().p===1&&G().plano.m.find(s=>s[0]==='p').join()==='p,10,5,10,6,0');
    await herr('ventana');await traza([2,5.4]);ok('una ventana',cuenta().v===1);
    await herr('luz',{'luz.k':'antorcha'});await traza([4.5,4.5]);ok('una antorcha',G().plano.l.length===1&&G().plano.l[0].k==='antorcha');
    await herr('cosa',{'cosa.k':'cofre'});await traza([16.5,3.5]);await herr('cosa',{'cosa.k':'trampa'});await traza([14.5,6.5]);
    ok('objetos; la trampa nace solo para el máster',G().plano.e.map(e=>e.k).join()==='cofre,trampa'&&G().plano.e[1].oc===true);
    await herr('borra');await traza([16.5,3.5]);ok('se quitan con «Borrar»',G().plano.e.length===1);
    $g('[data-gs="des"]').click();await wait(100);ok('y se deshace',G().plano.e.length===2);
    await herr('mano');await traza([10,5.4]);await wait(100);
    ok('al pulsar una puerta sale lo que se puede hacer con ella',['Abierta','Con llave','Puerta secreta'].every(t=>menu().some(b=>b.textContent===t)));
    menu().find(b=>b.textContent==='Con llave').click();await wait(700);
    ok('y se guarda solo en la nota',cpGet(id).campos.plano.m.find(s=>s[0]==='p')[5]===2&&cpGet(id).campos.plano.e.length===2);

    // ---- jugarlo: lo que se corrige aquí llega al mapa en juego
    $g('[data-gs="explora"]').click();await wait(1200);
    ok('«Explorar con este mapa» lo pone con sus paredes',location.hash==='#explorar'&&state.mapa&&state.mapa.nid===id&&state.mapa.plano.m.length===cpGet(id).campos.plano.m.length);
    location.hash='#mapas/'+id;await wait(800);await herr('pared');await traza([20,3],[26,3]);await wait(800);
    ok('una pared nueva aparece también en el mapa que se está jugando',state.mapa.plano.m.some(s=>s.join()==='m,20,3,26,3'));

    // ---- el jugador no entra
    location.hash='#inicio';await wait(400);Store.campaigns.setRol(Store.campaigns.active(),'jugador');await wait(200);location.hash='#mapas';await wait(700);
    ok('el jugador no entra',curView()!=='mapas');
  }catch(e){R.c.push(['excepción: '+(e&&e.stack||e),false]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

testNav('Mapas: traer uno, sus paredes, puertas, luces y objetos, jugarlo y jugador',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:150000},async()=>{
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__ges.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const prof=mkdtempSync(path.join(os.tmpdir(),'hdm-ges-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1440,900','--virtual-time-budget=150000','--dump-dom',`http://127.0.0.1:${srv.address().port}/__ges.html`],{maxBuffer:64<<20,timeout:140000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=15,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
