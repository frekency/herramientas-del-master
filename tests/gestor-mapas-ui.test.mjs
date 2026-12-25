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
    const herr=async(h,o)=>{const b=$g('[data-gs="h"][data-h="'+h+'"]');if(b.getAttribute('aria-pressed')!=='true')b.click();await wait(60);for(const k in o||{}){const e=$g('[data-go="'+k+'"]');if(e.type==='checkbox')e.checked=o[k];else e.value=o[k];e.dispatchEvent(new Event('change',{bubbles:true}));await wait(40);}await quieto();};
    const cuenta=()=>{const p=G().plano,c={};for(const s of p.m)c[s[0]]=(c[s[0]]||0)+1;return c;};

    // ---- la lista y un mapa de los de la app
    location.hash='#mapas';await wait(900);
    ok('abre su propio libro, distinto del generador',curView()==='mapas'&&!V.hidden&&$g('.gk-libro[data-gklibro="mapas"]'));
    ok('se pueden traer del ordenador, de internet, de la app o generarlos',['pc','web','app','generar'].every(k=>$g('[data-gs="'+k+'"]'))&&$g('.gs-file').accept==='image/*,video/mp4,video/webm');
    $g('[data-gs="app"]').click();await wait(200);menu().find(b=>/Losas/.test(b.textContent)).click();await dlg('Crear');for(let i=0;i<50&&!G().id;i++)await wait(100);await wait(600);
    const id=G().id;ok('queda guardado como nota, abierto y en su dirección',id&&cpGet(id)&&location.hash==='#mapas/'+id);

    // ---- habitaciones, puertas, ventanas, luces y objetos
    await herr('sala',{'sala.luz':'0'});await traza([2.5,2.5],[9.5,8.5]);await traza([10.5,2.5],[17.5,8.5]);
    ok('dos habitaciones con sus paredes, a oscuras',G().plano.z.length===2&&G().plano.z.every(z=>z.luz===0)&&cuenta().m>=5);
    await herr('puerta');await traza([10,5.4]);ok('una puerta en la pared de en medio',cuenta().p===1&&G().plano.m.find(s=>s[0]==='p').join()==='p,10,5,10,6,0');
    await herr('ventana');await traza([2,5.4]);ok('una ventana',cuenta().v===1);
    await herr('luz',{'luz.k':'antorcha'});await traza([4.5,4.5]);ok('una antorcha',G().plano.l.length===1&&G().plano.l[0].k==='antorcha');
    const objeto=async k=>{await herr('cosa');$g('.gs-que').click();await wait(60);$g('.gs-ob[data-k="'+k+'"]').click();await quieto();};
    await herr('cosa');$g('.gs-que').click();await wait(60);{const b=$g('[data-gs-catb]');b.value='sarcó';b.dispatchEvent(new Event('input',{bubbles:true}));
      ok('el catálogo enseña el dibujo de cada objeto y se busca por su nombre, con o sin tildes',$$g('.gs-ob[data-gs="ponob"]').length===Plano.ELEMENTOS.length&&$$g('.gs-ob[data-gs="ponfx"]').length===Plano.EFECTOS.length&&$$g('.gs-ob').filter(x=>!x.hidden).map(x=>x.dataset.k).join()==='sarcofago'&&!!$g('.gs-ob[data-k="mesa"] svg path'));
      b.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));ok('Esc lo cierra',!$g('.gs-cat').matches(':popover-open'));}
    await objeto('cofre');await traza([16.5,3.5]);await objeto('trampa');await traza([14.5,6.5]);
    ok('objetos; la trampa nace solo para el máster',G().plano.e.map(e=>e.k).join()==='cofre,trampa'&&G().plano.e[1].oc===true);
    $g('[name="gs-est"][value="color"]').click();await wait(80);ok('los objetos se dibujan a tinta o en color, según el mapa',G().plano.est==='color'&&!!$g('.gs-plano #ob-color-cofre'));
    $g('[name="gs-est"][value="tinta"]').click();await wait(80);ok('la tinta es la de siempre: no se guarda',!('est' in G().plano)&&!!$g('.gs-plano #ob-tinta-cofre'));
    {const capa=(a,c,k)=>$$g('.gs-capas [data-gs="'+a+'"]').find(b=>b.dataset.c===c&&(k===undefined||b.dataset.k===k)),n=()=>G().plano.e.length,t=$g('.gs-tipo');
      ok('cada clase de elemento sale en su capa',['Paredes','Luces','Muebles','Trampas y armas'].every(c=>capa('capave',c)));
      capa('capabl','Muebles').click();await herr('borra');await traza([16.5,3.5]);ok('una capa bloqueada no se toca',n()===2);capa('capabl','Muebles').click();
      t.value='Luces|';t.dispatchEvent(new Event('change',{bubbles:true}));await traza([16.5,3.5]);ok('«Tocar solo» un tipo deja lo demás quieto',n()===2&&!$g('.gs-solo').hidden);$g('.gs-solo').click();
      capa('capave','Muebles').click();ok('el ojo aparta la capa de la vista del máster y no cambia el mapa',!$g('.gs-plano [data-ob="0"]')&&n()===2&&!G().plano.e[0].oc);capa('capave','Muebles').click();
      ok('las capas salen plegadas y los apartados, de uno en uno',!capa('jug','Muebles','cofre')&&$$g('.gs-se').length===6&&$$g('.gs-se[open]').map(d=>d.dataset.gse).join()==='mapa');capa('pliega','Muebles').click();
      capa('jug','Muebles','cofre').click();await wait(80);ok('ocultar a los jugadores desde la leyenda, con su marca',G().plano.e[0].oc===true&&$$g('.gs-plano .pl-ojo[data-ojo]').length===2);capa('jug','Muebles','cofre').click();await wait(80);}
    {const n=G().plano.e.length,b=k=>$$g('.gs-capas [data-gs="quitatipo"]').find(x=>x.dataset.k===k);await objeto('letra');await traza([13.5,3.5]);await traza([14.5,3.5]);$$g('.gs-capas [data-gs="pliega"]').find(x=>x.dataset.c==='Señales').click();
      ok('letra o número: al ponerlos pasa al siguiente',G().plano.e.slice(n).map(e=>e.n).join()==='1,2'&&$g('[data-go="cosa.n"]').value==='3');
      b('letra').click();await wait(80);const m=[...document.querySelectorAll('#mtmenu button')].find(x=>x.textContent.includes('Quitar los 2'));m.click();await wait(100);
      ok('se quitan desde su capa, todos los de un tipo',G().plano.e.length===n&&!b('letra'));}
    {const d=()=>document.querySelector('dialog.op-hace'),e=()=>d().querySelector('form').elements,pon=(k,v)=>{const x=e()[k];if(x.type==='checkbox')x.checked=v;else x.value=v;x.dispatchEvent(new Event('change',{bubbles:true}));},va=async()=>{d().querySelector('[type=submit]').click();await wait(120);},n=G().plano.e.length,l=G().plano.l.length;
      await objeto('barril');$g('[data-gs="nacecon"]').click();await wait(80);ok('lo que hace un objeto: el sonido, plegado hasta elegirlo',!!d()&&!e().hp.checked&&d().querySelector('[data-h="suena"]').hidden);
      pon('hl','vela');pon('hp',true);pon('hs','fuego');ok('al elegir un sonido salen su volumen y su alcance',!d().querySelector('[data-h="suena"]').hidden&&d().querySelector('[data-h="enlace"]').hidden);await va();await traza([12.5,3.5]);
      {const o=G().plano.e[n];ok('nace con su luz, cortando el paso y con su sonido',o.k==='barril'&&o.b===1&&o.lz&&o.so.s==='fuego'&&G().plano.l.length===l+1&&G().plano.l[l].k==='vela');}
      await herr('mano');await traza([12.5,3.5]);await wait(80);$g('[data-gs="suobjeto"]').click();await wait(80);menu().find(b=>/^Luz, obst/.test(b.textContent)).click();await wait(80);ok('uno ya puesto enseña lo suyo',e().hl.value==='vela'&&e().hp.checked&&!e().hv.checked);
      pon('hl','');pon('hv',true);pon('hs','enlace');d().querySelector('[type=submit]').click();await wait(60);ok('sin la dirección del sonido no se guarda',!!d()&&!!d().querySelector('[data-hace-av]').textContent);
      pon('hs','');await va();{const o=G().plano.e[n];ok('y se cambia: sin luz ni sonido y tapando también la vista',o.b===3&&!o.lz&&!o.so&&G().plano.l.length===l);}
      await herr('borra');await traza([12.5,3.5]);ok('(quitado)',G().plano.e.length===n);}
    await herr('borra');await traza([16.5,3.5]);ok('se quitan con «Borrar»',G().plano.e.length===1);
    $g('[data-gs="des"]').click();await wait(100);ok('y se deshace',G().plano.e.length===2);
    await herr('mano');await traza([10,5.4]);await wait(100);
    ok('al pulsar una puerta sale lo que se puede hacer con ella',['Abierta','Con llave','Puerta secreta'].every(t=>menu().some(b=>b.textContent===t)));
    menu().find(b=>b.textContent==='Con llave').click();await wait(700);
    ok('y se guarda solo en la nota',cpGet(id).campos.plano.m.find(s=>s[0]==='p')[5]===2&&cpGet(id).campos.plano.e.length===2);

    // ---- jugarlo: lo que se corrige aquí llega al mapa en juego
    $g('[data-gs="explora"]').click();await wait(1200);
    ok('«Explorar con este mapa» lo pone con sus paredes',location.hash==='#explorar'&&state.mapa&&state.mapa.nid===id&&state.mapa.plano.m.length===cpGet(id).campos.plano.m.length);
    {const i=state.mapa.plano.e.findIndex(e=>e.k==='trampa'),oj=()=>document.querySelector('#mpplano .pl-ojo[data-ojo="'+i+'"]'),b=[...document.querySelectorAll('#mpelelista li li')].find(l=>/^Trampa/.test(l.textContent)).querySelector('[data-ley]');
      ok('la trampa oculta lleva su marca en el tablero del máster y sale en la leyenda',!!oj()&&!!b);b.click();await wait(200);ok('el ojo de la leyenda la enseña a los jugadores',!state.mapa.plano.e[i].oc&&!oj());}
    location.hash='#mapas/'+id;await wait(800);await herr('pared');await traza([20,3],[26,3]);await wait(800);
    ok('una pared nueva aparece también en el mapa que se está jugando',state.mapa.plano.m.some(s=>s.join()==='m,20,3,26,3')&&!state.mapa.plano.e.find(e=>e.k==='trampa').oc);

    // ---- paredes de tres clases, por puntos y a mano; vértices; luces y visión
    {const P0=()=>G().plano,ult=()=>P0().m[P0().m.length-1],n0=P0().m.length,tecla=k=>$g('.gs-lienzo').dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true})),pon=(e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));};
      await herr('pared',{'pared.modo':'puntos','pared.e':'2'});for(const p of [[20.3,10.2],[22.6,9.1],[24.8,10.4],[27,14]])await traza(p);tecla('Backspace');
      ok('por puntos: Retroceso quita el último',G().puntos===3&&P0().m.length===n0);await traza([22.4,13.3]);await traza([20.3,10.2]);
      ok('pulsar el primero la cierra, con su clase',G().puntos===0&&P0().m.length===n0+4&&P0().m.slice(n0).every(s=>s[5]===2));
      $g('[data-gs="des"]').click();await wait(80);ok('todo el trazo es un paso de deshacer',P0().m.length===n0);$g('[data-gs="reh"]').click();await wait(80);
      await herr('pared',{'pared.modo':'mano','pared.e':'1'});lanza('pointermove',20,17,0);lanza('pointerdown',20,17,1);for(let i=1;i<=40;i++)lanza('pointermove',20+i*.15,17+Math.sin(i/6),1);lanza('pointerup',26,17+Math.sin(40/6),0);await wait(150);
      ok('a mano alzada, simplificada',P0().m.length>n0+6&&P0().m.length<n0+30&&ult()[5]===1);
      await herr('mano');await traza([22.6,9.1],[23.2,7.4]);ok('un vértice arrastra sus dos paredes',P0().m.filter(s=>[[s[1],s[2]],[s[3],s[4]]].some(c=>Math.hypot(c[0]-23.2,c[1]-7.4)<.1)).length===2);
      await traza([21.35,11.75]);await wait(100);menu().find(b=>/^Todo el trazo/.test(b.textContent)).click();await wait(80);menu().find(b=>b.textContent==='Traspasable').click();await wait(80);
      ok('el trazo entero cambia de clase',P0().m.slice(n0).every(s=>s[5]===1));
      await traza([4.5,4.5]);ok('una luz elegida enseña sus controles',G().sel===0&&!$g('.gs-panel').hidden);
      pon($g('[data-gx="b"]'),'3');pon($g('[data-gx="a"]'),'90');pon($g('[data-gx="g"]'),'45');await wait(60);{const l=P0().l[0];ok('radio, cono y dirección',l.b===2&&l.a===90&&l.g===45&&!!$g('.gs-asa'));}
      await traza([4.5,4.5],[6.5,6.5]);ok('y se mueve',P0().l[0].x===6.5&&P0().l[0].y===6.5);
      const antes=JSON.stringify(P0());await herr('ojo');await traza([5.5,5.5]);pon($g('[data-gx="osc"]'),'12');await wait(60);ok('probar la visión pone un ojo y no cambia el mapa',G().ojo.x===5&&G().ojo.osc===12&&JSON.stringify(P0())===antes);
      $g('[data-gs="quitaojo"]').click();ok('y se quita',!G().ojo&&$g('.gs-panel').hidden);
      pon($g('[data-gvi="cono"]'),'90');pon($g('[data-gvi="vent"]'),'0');await wait(60);ok('ángulo de visión y distancia de las ventanas',P0().cono===90&&P0().vent===0);}

    // ---- movimiento y efectos
    {const P0=()=>G().plano,sev=()=>$g('[data-gsev="mov"]').textContent,abre=async s=>{$g(s).click();for(let i=0;i<30&&!document.querySelector('dialog.op-dlg');i++)await wait(50);return document.querySelector('dialog.op-dlg');};
      const d=await abre('.gs-mov>[data-gs="enc"]'),u=d.querySelector('[name="u"]');u.value='http://x.y/a.gif';u.dispatchEvent(new Event('input',{bubbles:true}));await wait(400);
      ok('un efecto solo admite un enlace seguro',d.querySelector('[type=submit]').disabled&&/https/.test(d.querySelector('[data-av]').textContent));d.querySelector('[data-no]').click();await wait(50);
      ok('y sin nada no se añade',!document.querySelector('dialog.op-dlg')&&!P0().enc&&$g('[data-gv="med"]').closest('label').hidden);
      $g('[data-gp="anima"]').click();await wait(60);ok('el mapa se puede parar',P0().quieto===true&&sev()==='Parado');$g('[data-gp="anima"]').click();await wait(60);ok('y animar otra vez',!P0().quieto);}

    // ---- un mapa que ya trae su cuadrícula dibujada
    location.hash='#mapas';await wait(500);
    const cv=document.createElement('canvas');cv.width=900;cv.height=630;{const x=cv.getContext('2d');x.fillStyle='#9a9484';x.fillRect(0,0,900,630);x.fillStyle='#6f7f5a';x.beginPath();x.arc(300,250,140,0,7);x.arc(700,480,90,0,7);x.fill();x.fillStyle='#4a463c';for(let i=0;i<=20;i++)x.fillRect(i*45,0,2,630);for(let j=0;j<=14;j++)x.fillRect(0,j*45,900,2);}
    {const b=await new Promise(r=>cv.toBlob(r,'image/png')),d=new DataTransfer(),f=$g('.gs-file');d.items.add(new File([b],'torre.png',{type:'image/png'}));f.files=d.files;f.dispatchEvent(new Event('change',{bubbles:true}));}
    for(let i=0;i<50&&(!G().id||G().id===id);i++)await wait(100);await wait(400);
    const k=()=>cpGet(G().id).campos.cuadricula,bien=()=>Math.abs(k().casilla-45)<.1&&k().propia===true&&MapasTacticos.normMapa(k()).cols===20;
    ok('al traerlo, cada cuadro del dibujo es una casilla',bien());
    ok('la de la app se ve suave',!!$g('.gs-cuad .mp-cuad.propia'));
    const vc=$g('[data-gv="cuad"]');vc.click();await herr('cuad');ok('sin «Cuadrícula» no sale ni al marcar',!$g('.gs-cuad').innerHTML);
    await traza([5.06,4.95],[6.1,6]);await wait(700);ok('marcar un cuadro a pulso se ajusta a sus líneas, y es una casilla, no varias',bien());
    vc.click();{const c=$g('[data-gc="cols"]');c.value='10';c.dispatchEvent(new Event('change',{bubbles:true}));}await wait(600);ok('(cambiada a mano)',k().casilla===90);
    $g('[data-gs="detecta"]').click();await wait(700);ok('«Detectar la del dibujo» la encuentra otra vez',bien());
    $g('[data-gs="combate"]').click();await dlg('Cambiar el mapa actual');await wait(1200);ok('en Combate, suave y con sus casillas',state.mapa.propia===true&&state.mapa.cols===20&&!!document.querySelector('#mptab .mp-cuad.propia'));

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
    assert.ok(R.c.length>=38,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
