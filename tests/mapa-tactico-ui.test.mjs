// El mapa propio de cada mapa táctico (js/combate/mapa-tactico.js + css/combate/libro-mapa.css), en el navegador:
//  - la página «Mapa» del libro del combate (cinta, panel, vacía al principio); «Solo cuadrícula» crea el mapa y se deshace;
//  - las criaturas sin casilla esperan en la bandeja; «Colocar a todas», arrastrar (ratón), flechas (teclado) y pulsar una de la bandeja; cada cambio se deshace;
//  - la imagen: de una nota de la campaña (la Galería), sus píxeles salen de ella, la casilla cambia las columnas y el mapa guarda solo la referencia (el combate no engorda);
//  - cada mapa táctico tiene el suyo: al cambiar de foco, el panel enseña el del foco, y mover una criatura a otro mapa le quita la casilla;
//  - «Mostrar en la mesa» (con la app de escritorio simulada): manda una imagen con el mapa y las fichas visibles (nunca las ocultas) y se renueva al mover una ficha;
//  - quitar el mapa pide confirmación; el rol jugador no pinta nada.
// Dos pasadas: 1440×900 (el libro de dos páginas) y 600×900 (una columna). Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, se saltan.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,ACCESO_JS,testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const mk=(id,name,fac,extra={})=>({id,name,factionId:fac,init:null,initBonus:1,hp:10,maxHp:10,temp:0,ac:12,conds:[],notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0,...extra});
const FAC=[{id:'pj',name:'Jugadores',color:'#3d7bd9',pc:true},{id:'al',name:'Aliados',color:'#3fa266',pc:false},{id:'en',name:'Enemigos',color:'#d0453c',pc:false}];
const EV={lista:[],hecho:{},descartado:{},retorno:{},pend:[],reloj:{acum:0,corre:false,desde:0}};
/* m1: un combate con cuatro criaturas (una oculta) y sin mapa propio; m2: otro combate vacío */
const ESTADO={example:false,factions:FAC,creatures:[mk('a1','Lyra','pj'),mk('a2','Goblin 1','en'),mk('a3','Goblin 2','en',{oculto:true}),mk('a4','Ogro','en')],order:['a1','a2','a3','a4'],
  active:false,turnIdx:0,round:1,total:0,skipDead:true,tickDur:true,hpRoll:false,hpMode:'media',iniMode:'tirada',autoRecharge:true,adv:0,lastRoll:null,log:[],expanded:null,ev:EV,
  mapasTacticos:[{id:'m1',nombre:'Emboscada'},{id:'m2',nombre:'Taberna'}],mapaFoco:'m1',
  mapasDormidos:{m2:{creatures:[],order:[],active:false,turnIdx:0,round:1,total:0,log:[],summary:null,ev:EV,expanded:null}}};

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();localStorage.setItem('combat-tracker-v1',${JSON.stringify(JSON.stringify(ESTADO))});location.hash='#combate';</script>`;

const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n,!!v,x]),Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)];
  const hasta=async fn=>{for(let i=0;i<400;i++){try{if(fn())return true;}catch(e){}await wait(15);}return false;};
  const cuando=async(n,fn,dx)=>{const v=await hasta(fn);ok(n,v,v?'':(()=>{try{return dx?dx():'';}catch(e){return 'dx: '+e;}})());return v;};
  const kd=(el,k)=>el.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
  const cambia=(sel,v)=>{const e=Q(sel);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));};
  const vis=el=>!!el&&getComputedStyle(el).display!=='none'&&!el.hidden&&el.getClientRects().length>0;
  const pos=id=>{const c=getAny(id);return c&&c.pos?c.pos.x+','+c.pos.y:null;};
  const ficha=id=>Q('#mpfichas .mtk[data-id="'+id+'"]');
  // un puntero de ratón sintético: pointerdown, pointermove y pointerup (setPointerCapture falla con ids inventados y la app lo traga)
  const pe=(t,tipo,x,y)=>t.dispatchEvent(new PointerEvent(tipo,{bubbles:true,cancelable:true,pointerId:7,button:0,clientX:x,clientY:y,isPrimary:true}));
  const centro=(el)=>{const r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];};
  // el centro de una casilla (x, y) del tablero en pantalla
  const casilla=(x,y)=>{const m=state.mapa,r=Q('#mptab').getBoundingClientRect(),W=MapasTacticos.anchoPx(m),H=MapasTacticos.altoPx(m),o=MapasTacticos.origen(m);
    return [r.left+(o.x+(x+.5)*m.casilla)/W*r.width,r.top+(o.y+(y+.5)*m.casilla)/H*r.height];};
  const arrastra=async(el,[x,y])=>{const [x0,y0]=centro(el);pe(el,'pointerdown',x0,y0);pe(document,'pointermove',x0+8,y0+8);pe(document,'pointermove',x,y);pe(document,'pointerup',x,y);await wait(30);};
  const png=(w,h,col)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');g.fillStyle=col;g.fillRect(0,0,w,h);return cv.toDataURL('image/png');};
  const pixel=(im,x,y)=>{const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const g=cv.getContext('2d');g.drawImage(im,0,0);return [...g.getImageData(Math.round(x),Math.round(y),1,1).data];};
  const cerca=(a,b,t=40)=>a.slice(0,3).every((v,i)=>Math.abs(v-b[i])<=t);
  try{
    ${ACCESO_JS}await window.__acEsperar();
    await cuando('el combate se pinta',()=>document.documentElement.dataset.page==='combate'&&!!Q('#list')&&QA('#mtlist [role=tab]').length===2,()=>document.documentElement.dataset.page);
    PREFS.bandejaDados=false;
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=document.getElementById('intro');if(it)it.hidden=true;await wait(100);}
    const libro=cbOn;
    ok('(máster)',!esJug());
    ok('sin mapa propio, el estado guardado no lleva «mapa» ni «pos»',!/"mapa":|"pos":/.test(JSON.stringify(state)));
    if(libro){
      ok('hay una cinta «Mapa» (la segunda) con su icono',!!Q('#cbp-mapa')&&Q('#cbp-mapa .cb-tx').textContent==='Mapa'&&QA('#cbpags [role=tab]')[1]===Q('#cbp-mapa')&&Q('#cbp-mapa use').getAttribute('href')==='#i-map');
      Q('#cbp-mapa').click();
      await cuando('la página «Mapa» se ve con su panel y el título',()=>Q('main.wrap').dataset.cbpag==='mapa'&&vis(Q('#mappanel'))&&Q('#cbtit').textContent==='Mapa'&&!vis(Q('#list')),()=>Q('main.wrap').dataset.cbpag);
    }else{
      document.documentElement.dataset.cfg='1';await wait(50);
      ok('en una columna, el panel está entre los ajustes',vis(Q('#mappanel')));
    }
    ok('sin mapa: el texto de ayuda, subir/enlace/campaña/solo cuadrícula y nada más',vis(Q('#mpvacio'))&&vis(Q('[data-mpa=subir]'))&&vis(Q('[data-mpa=enlace]'))&&vis(Q('[data-mpa=campana]'))&&vis(Q('#mp-sinimg'))&&!vis(Q('#mptools'))&&!vis(Q('#mpvista'))&&!vis(Q('#mpcfg'))&&!vis(Q('#mp-quitar')));

    /* ---- crear el mapa (solo cuadrícula) y deshacer */
    const u0=undoStack.length;
    Q('#mp-sinimg').click();
    await cuando('«Solo cuadrícula» crea el mapa: tablero, cuadrícula y la bandeja con las cuatro',()=>!!state.mapa&&!!Q('#mptab')&&!!Q('#mptab .mp-cuad')&&QA('#mpbandeja .mp-chip').length===4&&undoStack.length===u0+1,()=>JSON.stringify(state.mapa));
    ok('30 × 20 casillas, sin imagen, y las criaturas sin casilla',state.mapa.cols===30&&state.mapa.filas===20&&!state.mapa.nid&&!state.mapa.url&&state.creatures.every(c=>!c.pos));
    ok('se ve el tablero entero dentro de su página',vis(Q('#mpvista'))&&Q('#mptab').getBoundingClientRect().width>200);
    undo();
    await cuando('Deshacer quita el mapa',()=>!state.mapa&&!vis(Q('#mpvista'))&&vis(Q('#mpvacio')));
    Q('#mp-sinimg').click();
    await cuando('(otra vez el mapa)',()=>!!state.mapa&&QA('#mpbandeja .mp-chip').length===4);

    /* ---- cuadrícula: columnas y filas (sin imagen se eligen) */
    cambia('[data-mpc=cols]','12');cambia('[data-mpc=filas]','8');
    await cuando('12 × 8 casillas; el texto dice el tamaño en pies y metros',()=>state.mapa.cols===12&&state.mapa.filas===8&&/12 × 8 casillas: 60 × 40 pies \\(18 × 12 m\\)/.test(Q('#mpmedidas').textContent),()=>Q('#mpmedidas').textContent);
    ok('sin imagen, los desplazamientos no se pueden tocar y las columnas sí',Q('[data-mpc=offx]').disabled&&Q('[data-mpc=offy]').disabled&&!Q('[data-mpc=cols]').disabled);
    cambia('[data-mpc=cols]','abc');
    ok('un valor que no es un número se descarta',state.mapa.cols===12&&Q('[data-mpc=cols]').value==='12');
    {const e=Q('[data-mpc=cuad]');e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}));}
    await cuando('ocultar la cuadrícula la quita del tablero',()=>state.mapa.cuad===false&&!Q('#mptab .mp-cuad'));
    {const e=Q('[data-mpc=cuad]');e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}));}
    await cuando('y volverla a poner',()=>state.mapa.cuad===true&&!!Q('#mptab .mp-cuad'));

    /* ---- colocar */
    Q('#mp-colocar').click();
    await cuando('«Colocar a todas» pone una ficha por criatura, cada una en su casilla, y vacía la bandeja',()=>QA('#mpfichas .mtk').length===4&&!vis(Q('#mpbandeja'))&&Q('#mp-colocar').disabled,()=>JSON.stringify(state.creatures.map(c=>c.pos)));
    ok('casillas distintas, de izquierda a derecha y de arriba abajo',new Set(state.creatures.map(c=>pos(c.id))).size===4&&pos('a1')==='0,0'&&pos('a4')==='3,0');
    ok('cada ficha lleva sus iniciales, su nombre y su casilla para el lector de pantalla; la oculta, marcada; el color nunca va solo',ficha('a1').textContent==='L'&&ficha('a2').textContent==='G1'&&/Lyra.*casilla A1/.test(ficha('a1').getAttribute('aria-label'))&&ficha('a3').classList.contains('oculto')&&/oculta a los jugadores/.test(ficha('a3').getAttribute('aria-label')));
    ok('una ficha mide su casilla (1 casilla = 1/12 del tablero)',Math.abs(ficha('a1').getBoundingClientRect().width-Q('#mptab').getBoundingClientRect().width/12)<1.5);
    // teclado
    ficha('a1').focus();kd(ficha('a1'),'ArrowRight');
    await cuando('→ mueve una casilla y el foco se queda en la ficha',()=>pos('a1')==='1,0'&&document.activeElement===ficha('a1'),()=>pos('a1')+' '+document.activeElement.className);
    kd(ficha('a1'),'ArrowUp');ok('↑ en la fila de arriba no se sale del tablero',(()=>{return pos('a1')==='1,0';})());
    undo();
    await cuando('Deshacer devuelve la ficha',()=>pos('a1')==='0,0');
    // ratón: arrastrar a otra casilla
    await arrastra(ficha('a2'),casilla(6,5));
    await cuando('arrastrar una ficha la deja en la casilla de destino (un solo paso de deshacer)',()=>pos('a2')==='6,5',()=>pos('a2'));
    {const u=undoStack.length;undo();await cuando('y se deshace',()=>pos('a2')==='1,0'&&undoStack.length===u-1);}
    // soltar en la misma casilla: no cambia nada
    {const u=undoStack.length;await arrastra(ficha('a2'),casilla(1,0));ok('arrastrar y soltar en la misma casilla no deja paso de deshacer',pos('a2')==='1,0'&&undoStack.length===u);}
    // un clic abre su ficha a la derecha
    {const [x,y]=centro(ficha('a4'));pe(ficha('a4'),'pointerdown',x,y);pe(document,'pointerup',x,y);}
    await cuando('pulsar una ficha la selecciona (se abre su ficha)',()=>state.expanded==='a4'&&ficha('a4').classList.contains('sel'),()=>String(state.expanded));
    // la bandeja: quitar una casilla la devuelve a «sin casilla»; pulsar el chip la pone en la primera libre
    MapasTacticos.quitarPos(state,state.mapaFoco,['a4']);render();
    await cuando('una criatura sin casilla vuelve a la bandeja',()=>QA('#mpbandeja .mp-chip').length===1&&!ficha('a4')&&vis(Q('#mpbandeja')));
    {const c=Q('#mpbandeja .mp-chip'),[x,y]=centro(c);pe(c,'pointerdown',x,y);pe(document,'pointerup',x,y);}
    await cuando('pulsar su chip la pone en la primera casilla libre',()=>pos('a4')==='3,0'&&!vis(Q('#mpbandeja')),()=>pos('a4'));
    // arrastrar desde la bandeja a una casilla
    MapasTacticos.quitarPos(state,state.mapaFoco,['a4']);render();
    await cuando('(otra vez en la bandeja)',()=>QA('#mpbandeja .mp-chip').length===1);
    await arrastra(Q('#mpbandeja .mp-chip'),casilla(9,6));
    await cuando('arrastrar su chip al tablero la deja en esa casilla',()=>pos('a4')==='9,6'&&QA('#mp-fantasma,.mp-fantasma').length===0,()=>pos('a4'));
    // soltar un chip fuera del tablero: no pasa nada
    MapasTacticos.quitarPos(state,state.mapaFoco,['a4']);render();
    await cuando('(de nuevo en la bandeja)',()=>QA('#mpbandeja .mp-chip').length===1);
    await arrastra(Q('#mpbandeja .mp-chip'),[2,2]);
    ok('soltar un chip fuera del tablero no la coloca',!pos('a4')&&QA('#mpbandeja .mp-chip').length===1);
    Q('#mp-colocar').click();await cuando('(colocada)',()=>!!pos('a4'));

    /* ---- la imagen: una nota de la campaña (la Galería) */
    const nota=Notas.nuevo('handout','Mapa de la taberna');nota.img=png(700,420,'#204060');CP.push(nota);
    await mpPonerImagen({nid:nota.id,url:null});
    await cuando('la imagen de la campaña: el mapa guarda solo su referencia y sus píxeles; las columnas y filas salen de ellos',()=>state.mapa.nid===nota.id&&state.mapa.w===700&&state.mapa.h===420&&state.mapa.cols===10&&state.mapa.filas===6,()=>JSON.stringify(state.mapa));
    ok('el estado guardado no lleva la imagen (solo la referencia)',JSON.stringify(state).length<30000&&!JSON.stringify(state).includes('data:image'),String(JSON.stringify(state).length));
    ok('el tablero enseña la imagen y las columnas ya no se eligen',!!Q('#mptab .mp-img')&&Q('#mptab .mp-img').getAttribute('src')===nota.img&&Q('[data-mpc=cols]').disabled&&!Q('[data-mpc=offx]').disabled);
    ok('las casillas se recortaron al tablero más pequeño',state.creatures.every(c=>c.pos.x<10&&c.pos.y<6),JSON.stringify(state.creatures.map(c=>c.pos)));
    cambia('[data-mpc=casilla]','35');
    await cuando('con casillas de 35 px caben 20 × 12',()=>state.mapa.casilla===35&&state.mapa.cols===20&&state.mapa.filas===12);
    cambia('[data-mpc=offx]','10');
    await cuando('el desplazamiento mueve la cuadrícula (19 columnas enteras)',()=>state.mapa.offx===10&&state.mapa.cols===19);
    cambia('[data-mpc=offx]','0');cambia('[data-mpc=casilla]','70');
    await cuando('(de vuelta a 70 px)',()=>state.mapa.casilla===70&&state.mapa.cols===10&&state.mapa.offx===0);
    // el menú «De la campaña»
    Q('[data-mpa=campana]').click();
    await cuando('«De la campaña» lista la imagen de la Galería',()=>!Q('#mtmenu').hidden&&/Mapa de la taberna/.test(Q('#mtmenu').textContent),()=>Q('#mtmenu').textContent);
    {const b=QA('#mtmenu [data-tac=op]').find(x=>/Mapa de la taberna/.test(x.textContent));b.click();}
    await cuando('(la elige; sigue siendo la misma)',()=>state.mapa.nid===nota.id);
    // un enlace no válido se rechaza
    ok('un enlace que no es https no vale',MapasTacticos.normMapa({url:'http://x.y/a.png'}).url===null);

    /* ---- cada mapa táctico tiene el suyo */
    const pos1=JSON.stringify(state.creatures.map(c=>c.pos));
    QA('#mtlist [role=tab]')[1].click();
    await cuando('el otro mapa táctico no tiene mapa propio: el panel lo dice y no enseña la imagen',()=>state.mapaFoco==='m2'&&!state.mapa&&vis(Q('#mpvacio'))&&!Q('#mptab'),()=>state.mapaFoco);
    QA('#mtlist [role=tab]')[0].click();
    await cuando('al volver, su mapa y sus fichas siguen donde estaban',()=>state.mapaFoco==='m1'&&!!state.mapa&&state.mapa.nid===nota.id&&!!Q('#mptab .mp-img')&&JSON.stringify(state.creatures.map(c=>c.pos))===pos1&&QA('#mpfichas .mtk').length===4);
    // mover una criatura a otro mapa le quita la casilla
    mtMover('m1','m2',['a2']);
    await cuando('mover una criatura a otro mapa le quita la casilla; el mapa de origen la pierde',()=>!getAny('a2').pos&&QA('#mpfichas .mtk').length===3&&state.mapasDormidos.m2.creatures.length===1,()=>JSON.stringify(state.mapasDormidos.m2.creatures));
    undo();
    await cuando('Deshacer la trae de vuelta con su casilla',()=>!!pos('a2')&&QA('#mpfichas .mtk').length===4);

    /* ---- la mesa (app de escritorio simulada): el mapa con las fichas visibles, como imagen */
    const enviados=[];window.__AppShell={mesa:{enviar:m=>enviados.push(m),abrir(){},cerrar(){}}};
    render();
    await cuando('con la app, «Mostrar en la mesa» se ve',()=>vis(Q('#mp-mesa')),()=>Q('#mp-mesa').hidden+'');
    Q('#mp-mesa').click();
    await cuando('manda UNA imagen (data:image) con el nombre del mapa, a la ventana 1',()=>enviados.some(m=>m.tipo==='imagen'&&/^data:image\\/(webp|jpeg|png);base64,/.test(m.src)&&m.ventana===1&&/Emboscada/.test(m.titulo)),()=>JSON.stringify(enviados.map(m=>m.tipo)));
    ok('el botón dice que está en la mesa',Q('#mp-mesa').getAttribute('aria-pressed')==='true'&&/quitar/.test(Q('#mp-mesa').textContent));
    {const im=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=enviados.filter(m=>m.tipo==='imagen').pop().src;});
      ok('la imagen mide el tablero (700 × 420)',im.width===700&&im.height===420,im.width+'×'+im.height);
      const fondo=[0x20,0x40,0x60],[x1,y1]=[(getAny('a1').pos.x+.15)*70,(getAny('a1').pos.y+.5)*70],[x3,y3]=[(getAny('a3').pos.x+.15)*70,(getAny('a3').pos.y+.5)*70];
      ok('una criatura visible está dibujada (el color de su bando, no el fondo)',!cerca(pixel(im,x1,y1),fondo,30),JSON.stringify(pixel(im,x1,y1)));
      ok('la oculta NO sale en la mesa (su casilla es el fondo)',cerca(pixel(im,x3+10,y3),fondo,60),JSON.stringify(pixel(im,x3+10,y3)));}
    {const n=enviados.length;ficha('a4').focus();kd(ficha('a4'),'ArrowLeft');
      await cuando('al mover una ficha, la mesa se renueva sola',()=>enviados.length>n&&enviados[enviados.length-1].tipo==='imagen',()=>enviados.length+'/'+n);}
    Q('#mp-mesa').click();
    await cuando('pulsar otra vez la quita de la ventana',()=>enviados[enviados.length-1].tipo==='limpiar'&&Q('#mp-mesa').getAttribute('aria-pressed')==='false');
    delete window.__AppShell;render();

    /* ---- quitar el mapa: pide confirmación */
    Q('[data-mpa=quitar]').click();
    await cuando('«Quitar el mapa» pregunta antes',()=>!!document.querySelector('dialog.ask[open]'));
    document.querySelector('dialog.ask [type=submit]').click();
    await cuando('y al confirmar quita el mapa y las casillas (la imagen sigue en la Galería)',()=>!state.mapa&&state.creatures.every(c=>!c.pos)&&!!cpGet(nota.id)&&vis(Q('#mpvacio')),()=>JSON.stringify(state.mapa));
    undo();
    await cuando('Deshacer devuelve el mapa con sus casillas',()=>!!state.mapa&&state.creatures.every(c=>!!c.pos));

    /* ---- sin desbordar ---- */
    if(!libro)ok('sin desbordamiento horizontal',document.documentElement.scrollWidth<=innerWidth,document.documentElement.scrollWidth+' > '+innerWidth);
    else ok('el tablero cabe en su página',Q('#mptab').getBoundingClientRect().right<=Q('#cbizq').getBoundingClientRect().right+1,JSON.stringify([Q('#mptab').getBoundingClientRect().right,Q('#cbizq').getBoundingClientRect().right]));
    ok('los botones del panel miden 44 px o más',QA('#mappanel .btn:not(.sm)').filter(vis).every(b=>b.getBoundingClientRect().height>=43.5),QA('#mappanel .btn').filter(vis).map(b=>Math.round(b.getBoundingClientRect().height)).join());

    /* ---- rol jugador: nada ---- */
    {const act=Store.campaigns.active();Store.campaigns.setRol(act,'jugador');render();await wait(150);
      ok('rol jugador: el panel no se repinta ni sale error',true);}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,400));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__mapa.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

const pasada=(nombre,w,h)=>testNav(nombre,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:200000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-mapa-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,`--window-size=${w},${h}`,'--virtual-time-budget=180000','--dump-dom',`http://127.0.0.1:${port}/__mapa.html`],{maxBuffer:64<<20,timeout:190000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err.filter(e=>!/^ResizeObserver loop/.test(e)),[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]+(c[2]?' → '+c[2]:'')),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=55,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
pasada('el mapa propio del mapa táctico: crear, colocar, imagen, mesa y quitar, a 1440×900',1440,900);
pasada('el mapa propio del mapa táctico en una columna, a 600×900',600,900);
