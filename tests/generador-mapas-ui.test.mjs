// Generador de mapas (#generador): el libro del máster, la vista previa, «Guardar como lugar» (con la ciudad que no cabe), lo elegido que se conserva
// (en memoria y en las preferencias de la cuenta), la entrada de la paleta de comandos y que el jugador no lo ve.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, la parte de navegador se salta.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,read,testNav} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)

const Notas=new Function('window',read('js/notas/notas-core.js')+';return window.Notas;')({});
const gen=v=>Notas.norm({id:'a',tipo:'lugar',nombre:'A',campos:{generado:v}}).campos.generado;

test('lo generado de un lugar se normaliza: tipo conocido, semilla corta, parámetros sencillos, casilla 1,5/3/6 m y estilo',()=>{
  assert.deepEqual(gen({tipo:'mazmorra',semilla:'cripta',parametros:{ancho:48,columnas:true,estilo:'cueva'},casilla_m:3,estilo:'esquematico'}),
    {tipo:'mazmorra',semilla:'cripta',parametros:{ancho:48,columnas:true,estilo:'cueva'},casilla_m:3,estilo:'esquematico'});
  const g=gen({tipo:'asentamiento',semilla:'x'.repeat(200),parametros:{ok:1,'mal clave':1,obj:{a:1},arr:[1],nan:NaN,largo:'y'.repeat(21)},casilla_m:2,estilo:'otro'});
  assert.equal(g.semilla.length,80,'la semilla se recorta');
  assert.deepEqual(g.parametros,{ok:1},'solo booleanos, números finitos y textos cortos con claves de letras');
  assert.equal(g.casilla_m,1.5,'una casilla que no existe vuelve a 1,5 m');
  assert.equal(g.estilo,'esquematico');
  assert.equal(Object.keys(gen({tipo:'campamento',parametros:Object.fromEntries(Array.from({length:50},(_,i)=>['p'+'abcdefghijklmnopqrstuvwxyz'[i%26]+'abcdefghijklmnopqrstuvwxyz'[Math.floor(i/26)],i]))}).parametros).length,30,'como mucho 30 parámetros');
  for(const v of [undefined,null,'texto',[],{},{tipo:'hexagonos'}])assert.equal(gen(v),undefined,'sin tipo válido no hay campo: '+JSON.stringify(v));
  assert.equal('generado' in Notas.norm({id:'n',tipo:'npc',nombre:'N',campos:{generado:{tipo:'mazmorra'}}}).campos,false,'solo los lugares');
});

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
    PREFS.efectos=false;PREFS.dist='all';   // con «todas las distancias», el conversor de unidades pasaría los metros a pies si el libro no se protegiera
    Store.campaigns.create('La Corona de Ceniza');if(!cpLoaded){cpLoad();cpLoaded=true;}
    const V=document.getElementById('view-generador'),$g=s=>V.querySelector(s),E=()=>genEstado();
    const cambia=async(sel,v)=>{const el=$g(sel);if(el.type==='radio'||el.type==='checkbox')el.checked=v??true;else el.value=v;el.dispatchEvent(new Event(el.type==='range'?'input':'change',{bubbles:true}));await wait(400);};
    const dlg=async()=>{for(let i=0;i<50;i++){const d=[...document.querySelectorAll('dialog.ask')].pop();if(d)return d;await wait(100);}return null;};
    const boton=(d,t)=>[...d.querySelectorAll('button')].find(b=>b.textContent===t);
    const hastaGuardado=async n=>{for(let i=0;i<100&&CP.length===n;i++)await wait(150);};
    const medida=src=>new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok([i.naturalWidth,i.naturalHeight]);i.onerror=ko;i.src=src;});

    // ---- el máster abre el libro por primera vez: lo elegido la última vez viene de las preferencias de la cuenta (aquí, puesto a mano como si llegara de ella)
    PREFS.generador={v:1,tipo:'campamento',semilla:'hoguera',casilla:3,rejilla:false,rosa:false,estilo:'esquematico',paneles:{campamento:{terreno:'llano',tiendas:5,ancho:31,alto:31},mazmorra:{ancho:'<b>',salas:{}}},cam:{cx:20,cy:20,k:30}};
    location.hash='#generador';await wait(900);
    ok('abre el libro del generador con la carcasa común y la placa (sin barra propia)',curView()==='generador'&&!V.hidden&&$g('.gk-libro[data-gklibro="generador"][data-libro-pleno]')&&document.documentElement.classList.contains('libro-placa'));
    ok('recupera de la cuenta el tipo, la semilla, los controles y el dibujo',E().tipo==='campamento'&&E().semilla==='hoguera'&&E().casilla===3&&E().P.tiendas===5&&E().P.ancho===31&&E().P.terreno==='llano'
      &&!$g('[name="gm-rejilla"]').checked&&!$g('[name="gm-rosa"]').checked&&$g('[name="gm-casilla"][value="3"]').checked&&$g('[name="gm-tipo"][value="campamento"]').checked);
    ok('y el encuadre que se miraba',E().cam&&E().cam.toc&&Math.abs(E().cam.cx-20)<1e-6&&Math.abs(E().cam.k-30)<1e-6);
    ok('lo que no es un valor válido no se pone en el libro',$g('[data-gm-panel="mazmorra"] [name="ancho"]').value==='48');
    await cambia('[name="gm-tipo"][value="mazmorra"]');await cambia('[name="gm-casilla"][value="1.5"]');await cambia('[name="gm-rejilla"]',true);await cambia('[name="gm-rosa"]',true);
    ok('sale una mazmorra con su vista previa en SVG',E().tipo==='mazmorra'&&E().modelo&&$g('[data-gm-vista] svg'));
    $g('#gm-semilla').value='cripta';$g('#gm-semilla').dispatchEvent(new Event('change',{bubbles:true}));await wait(500);
    const med=()=>$g('[data-gm-medidas]').textContent;
    ok('las medidas, en metros y casillas de 1,5 m, sin pasar a pies',med()==='72 × 54 m · 48 × 36 casillas de 1,5 m'&&!/pies/.test(V.textContent));
    ok('la cuadrícula es de casillas (sin hexágonos)',!/hex/i.test($g('[data-gm-vista]').innerHTML));
    const svg1=$g('[data-gm-vista] svg').innerHTML;
    $g('[data-gm="regenerar"]').click();await wait(500);
    ok('misma semilla, mismo mapa',$g('[data-gm-vista] svg').innerHTML===svg1&&E().semilla==='cripta');
    $g('[data-gm="azar"]').click();await wait(500);
    ok('el dado da otra semilla y otro mapa',E().semilla!=='cripta'&&$g('#gm-semilla').value===E().semilla);
    await cambia('#gm-semilla','cripta');

    // ---- dibujo: la casilla y la cuadrícula solo repintan
    const m0=E().modelo;
    await cambia('[name="gm-casilla"][value="3"]');
    ok('con casilla de 3 m cambian las casillas y no el mapa',E().casilla===3&&E().modelo===m0&&med()==='72 × 54 m · 24 × 18 casillas de 3 m');
    await cambia('[name="gm-casilla"][value="1.5"]');
    await cambia('[name="gm-rejilla"]',false);ok('sin cuadrícula, el mismo mapa',E().modelo===m0);await cambia('[name="gm-rejilla"]',true);
    ok('los cuatro temas valen para todos los mapas',[...V.querySelectorAll('[name="gm-estilo"]')].map(x=>x.value+x.disabled).join()==='tintafalse,ilustradofalse,pintadofalse,esquematicofalse');
    {const v=$g('[data-gm-vista]'),fin=async()=>{for(let i=0;i<10000&&v.hasAttribute('aria-busy');i++)await fetch('/__espera').catch(()=>{});};   // pintar cuesta un segundo de verdad: con un fetch pendiente el reloj virtual no se adelanta
      await cambia('[name="gm-estilo"][value="pintado"]');await fin();const im=v.querySelector('svg image'),u=im&&im.getAttribute('href');
      ok('el tema Pintado pone su imagen debajo, con los números de sala encima',/^blob:/.test(u||'')&&v.querySelectorAll('svg text').length>3&&E().modelo===m0);
      await cambia('[name="gm-rejilla"]',false);ok('la cuadrícula no obliga a pintarlo otra vez',!v.hasAttribute('aria-busy')&&v.querySelector('svg image').getAttribute('href')===u);
      await cambia('[name="gm-rejilla"]',true);await cambia('[name="gm-estilo"][value="esquematico"]');ok('y al dejarlo, el de siempre',!v.querySelector('svg image'));}
    await cambia('[name="estilo"][value="cueva"]');
    ok('la cueva no lleva puertas',E().P.estilo==='cueva'&&[...V.querySelectorAll('[data-gm-solo="construida"]')].every(e=>e.hidden));
    await cambia('[name="estilo"][value="construida"]');

    // ---- zoom y arrastre
    const k0=E().cam.k;$g('[data-gm="mas"]').click();await wait(150);
    ok('«+» acerca y la vista queda tocada',E().cam.k>k0&&E().cam.toc);
    {const k1=E().cam.k;location.hash='#inicio';await wait(500);location.hash='#generador';await wait(800);
      ok('al salir y volver sigue todo: tipo, semilla, casilla, controles y encuadre',curView()==='generador'&&E().tipo==='mazmorra'&&E().semilla==='cripta'&&$g('#gm-semilla').value==='cripta'&&E().casilla===1.5&&E().P.ancho===48&&Math.abs(E().cam.k-k1)<1e-6&&E().cam.toc);}
    $g('[data-gm="ajustar"]').click();await wait(150);
    ok('«Ajustar» vuelve al mapa entero',Math.abs(E().cam.k-k0)<1e-6&&!E().cam.toc);
    await wait(900);
    {const p=E().pref(),guardado=JSON.parse(Store.get(typeof PREFKEY==='string'?PREFKEY:'combat-prefs-v1')||'{}').generador;
      ok('lo elegido queda en las preferencias de la cuenta (los controles de los tres tipos; sin encuadre si se ve el mapa entero)',p&&p.tipo==='mazmorra'&&p.semilla==='cripta'&&p.casilla===1.5&&p.paneles.mazmorra.ancho===48&&p.paneles.campamento.tiendas===5&&p.cam===null
        &&guardado&&guardado.semilla==='cripta'&&!('modelo' in p));}

    // ---- guardar la mazmorra como lugar de combate
    let n=CP.length;
    $g('[data-gm="guardar"]').click();let d=await dlg();
    ok('pide el nombre con un diálogo de la app',d&&d.querySelector('.askin')&&d.querySelector('.askin').value==='Mazmorra «cripta»');
    d.querySelector('[type=submit]').click();await hastaGuardado(n);
    let it=CP[CP.length-1];d=await dlg();
    ok('después ofrece verlo en Consultar mapa o usarlo en el combate, en metros',d&&d.classList.contains('nou')&&boton(d,'Verlo en Consultar mapa')&&boton(d,'Usar en el combate')&&/casillas de 1,5 m/.test(d.textContent));
    boton(d,'Seguir aquí').click();await wait(200);
    {const [w,h]=await medida(it.mapa),c=it.campos.cuadricula;
      ok('guarda un lugar con imagen y cuadrícula coherente con ella (casilla entera)',CP.length===n+1&&it.tipo==='lugar'&&it.campos.combate===true&&it.campos.clase==='Mazmorra'&&c&&c.w===w&&c.h===h&&Number.isInteger(c.casilla)&&c.casilla>=8&&c.casilla<=400&&Math.floor(c.w/c.casilla)===48&&it.mapa.length<=880000&&Math.max(w,h)<=2048);
      ok('y lo generado (tipo, semilla, parámetros y casilla) para rehacerlo',it.campos.generado&&it.campos.generado.tipo==='mazmorra'&&it.campos.generado.semilla==='cripta'&&it.campos.generado.casilla_m===1.5&&it.campos.generado.parametros.ancho===48);}

    // ---- la ciudad a 1,5 m no cabe en un mapa de combate
    await cambia('[name="gm-tipo"][value="asentamiento"]');await cambia('[name="escala"][value="ciudad"]');await cambia('#gm-semilla','puerto');await wait(600);
    ok('la ciudad: 609 m y 406 casillas por lado',med()==='609 × 609 m · 406 × 406 casillas de 1,5 m');
    n=CP.length;$g('[data-gm="guardar"]').click();d=await dlg();
    ok('avisa de que no cabe y ofrece casillas de 6 m o guardarlo sin combate',d&&d.classList.contains('nou')&&/406 × 406 casillas/.test(d.textContent)&&/como mucho 200/.test(d.textContent)&&boton(d,'Guardarlo con casillas de 6 m')&&boton(d,'Guardarlo sin combate'));
    boton(d,'Guardarlo con casillas de 6 m').click();await wait(300);d=await dlg();d.querySelector('[type=submit]').click();await hastaGuardado(n);
    it=CP[CP.length-1];d=await dlg();if(d)boton(d,'Seguir aquí').click();await wait(200);
    {const [w,h]=await medida(it.mapa),c=it.campos.cuadricula;
      ok('con 6 m se guarda para el combate: 609 m son 101,5 casillas por lado (101 enteras)',c&&c.w===w&&c.h===h&&Number.isInteger(c.casilla)&&Math.floor(c.w/c.casilla)===101&&it.campos.generado.casilla_m===6&&it.mapa.length<=880000);
      ok('y la casilla del libro pasa a 6 m',E().casilla===6&&$g('[name="gm-casilla"][value="6"]').checked);}
    await cambia('[name="gm-casilla"][value="1.5"]');
    n=CP.length;$g('[data-gm="guardar"]').click();d=await dlg();boton(d,'Guardarlo sin combate').click();await wait(300);d=await dlg();d.querySelector('[type=submit]').click();await hastaGuardado(n);
    it=CP[CP.length-1];d=await dlg();
    ok('sin combate: solo el mapa, sin cuadrícula, y no ofrece el combate',CP.length===n+1&&it.mapa&&!it.campos.cuadricula&&!it.campos.combate&&d&&!boton(d,'Usar en el combate'));
    if(d)boton(d,'Seguir aquí').click();await wait(200);
    ok('lo guardado sobrevive a normalizarlo otra vez',Notas.norm(JSON.parse(JSON.stringify(it))).campos.generado.semilla==='puerto');

    // ---- el catálogo: en la cinta de la mesa, tras el Mapa táctico y Mapas
    location.hash='#inicio';await wait(500);document.querySelector('.cat-cinta[data-cat-sec="mesa"]')?.click();await wait(700);
    {const ids=[...document.querySelectorAll('[data-cat-id]')].map(e=>e.dataset.catId);
      ok('el catálogo lo pone después del Mapa táctico y de Mapas',ids.indexOf('pantalla')>=0&&ids[ids.indexOf('pantalla')+1]==='mapas'&&ids[ids.indexOf('pantalla')+2]==='generador');}

    // ---- la paleta de comandos (Ctrl K): «Generador de mapas» lleva al libro
    const paleta=async t=>{closeModals();await wait(150);document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'k',ctrlKey:true,bubbles:true,cancelable:true}));await wait(200);
      const i=document.getElementById('pal-q');if(!i)return [];i.value=t;i.dispatchEvent(new Event('input',{bubbles:true}));await wait(400);return [...document.querySelectorAll('#pal-list [role="option"]')];};
    {const f=(await paleta('generador')).find(li=>/Generador de mapas/.test(li.textContent));
      ok('el máster encuentra «Generador de mapas» en la paleta',f&&/#generador/.test(f.textContent));
      if(f){f.click();await wait(700);}
      ok('y le lleva al libro',curView()==='generador');closeModals();await wait(150);}

    // ---- el jugador no lo ve
    location.hash='#inicio';await wait(400);   // (la paleta dejó el libro abierto: la misma ruta no cambiaría nada)
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');await wait(200);
    location.hash='#generador';await wait(700);
    ok('el jugador no entra en el generador',curView()!=='generador');
    location.hash='#inicio';await wait(500);
    ok('ni lo ve en el catálogo',!document.querySelector('[data-cat-id="generador"]')&&!document.querySelector('[href="#generador"]'));
    ok('ni en la paleta',!(await paleta('generador')).some(li=>/Generador de mapas/.test(li.textContent)));closeModals();
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

testNav('generador de mapas: libro, vista previa, guardar como lugar y jugador',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:150000},async()=>{
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__gen.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const prof=mkdtempSync(path.join(os.tmpdir(),'hdm-gen-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1440,900','--virtual-time-budget=150000','--dump-dom',`http://127.0.0.1:${srv.address().port}/__gen.html`],{maxBuffer:64<<20,timeout:140000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=36,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
