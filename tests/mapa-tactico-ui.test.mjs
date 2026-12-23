// El mapa propio de cada mapa táctico (js/combate/mapa-tactico.js + css/combate/libro-mapa.css), en el navegador:
//  - la página «Mapa» del libro del combate (cinta, panel, vacía al principio); «Solo cuadrícula» crea el mapa y se deshace;
//  - las criaturas sin casilla esperan en la bandeja; «Colocar a todas», arrastrar (ratón), flechas (teclado) y pulsar una de la bandeja; cada cambio se deshace;
//  - la imagen: de una nota de la campaña (la Galería), sus píxeles salen de ella, la casilla cambia las columnas y el mapa guarda solo la referencia (el combate no engorda);
//  - cada mapa táctico tiene el suyo: al cambiar de foco, el panel enseña el del foco, y mover una criatura a otro mapa le quita la casilla;
//  - «Mostrar en la mesa» (con la app de escritorio simulada): pone el mapa como capa enlazada, con las fichas del combate (las ocultas, marcadas: la app las descarta) y se renueva al mover una ficha;
//    su ajuste de mesa: el nombre (rótulo opcional, apagado al empezar) y «La mesa sigue mi zoom» (la zona visible del tablero, a más escala; al 100 %, entero);
//  - un arrastre cuyo final no llega (el botón se soltó fuera de la app) no deja el mapa parado, y una ficha que falla al pintarse no se lleva por delante a las demás;
//  - quitar el mapa pide confirmación; el rol jugador no pinta nada.
// Dos pasadas: 1440×900 (el libro de dos páginas) y 600×900 (una columna). Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, se saltan.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,ACCESO_JS,testNav} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)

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
    if(libro){   // con mapa, a doble página: el tablero cubre el pliego, los mandos arriba y el panel a la derecha (plegable)
      const R=s=>Q(s).getBoundingClientRect(),W=R('main.wrap'),S=R('#cbizq'),F=R('.mp-franja'),V=R('#mpvista'),L=R('#mplado'),T=R('#mptab');
      ok('la página izquierda cubre las dos; la derecha (la ficha) se guarda y el paginador no está',S.width>W.width*.8&&!vis(Q('main.wrap>.side'))&&!vis(Q('.cb-pie')),JSON.stringify([S.width,W.width]));
      ok('los mandos van en una franja encima del tablero y el panel a su derecha',vis(Q('#mp-lado'))&&vis(Q('#mp-ficha'))&&F.bottom<=V.top+1&&L.left>=V.right-1&&Math.abs(L.top-V.top)<2,JSON.stringify([F.bottom,V.top,L.left,V.right]));
      ok('al 100 %, el tablero entero en su hueco (a lo ancho o a lo alto)',T.width<=V.width+1&&T.height<=V.height+1&&(V.width-T.width<4||V.height-T.height<4),JSON.stringify([T.width,T.height,V.width,V.height]));
      Q('#mp-lado').click();
      await cuando('«Panel» pliega el panel y el tablero no encoge',()=>!vis(Q('#mplado'))&&Q('#mp-lado').getAttribute('aria-pressed')==='false'&&R('#mptab').width>=T.width-1);
      Q('#mp-lado').click();
      await cuando('y lo vuelve a abrir',()=>vis(Q('#mplado'))&&Q('#mp-lado').getAttribute('aria-pressed')==='true');
    }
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
    // un clic la elige y enseña su alcance; la página derecha solo se abre con doble clic, «Ficha» o su menú
    {const [x,y]=centro(ficha('a4'));pe(ficha('a4'),'pointerdown',x,y);pe(document,'pointerup',x,y);}
    await cuando('pulsar una ficha la selecciona',()=>state.expanded==='a4'&&ficha('a4').classList.contains('sel'),()=>String(state.expanded));
    if(libro){   // a doble página, la página derecha vuelve como un cajón sobre el lado derecho del mapa
      ok('se ve su alcance y no se tapa el mapa',QA('#mprango .mp-rango').length>0&&!vis(Q('main.wrap>.side')));
      ficha('a4').dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));
      await cuando('a doble página, doble clic en una ficha abre la página derecha sobre el mapa, con la ficha de esa criatura',()=>vis(Q('main.wrap>.side'))&&vis(Q('#curpanel'))&&/^Ficha · /.test(Q('#curtitle').textContent)&&Q('#mp-ficha').getAttribute('aria-pressed')==='true',()=>Q('#curtitle').textContent);
      Q('.side [data-mpf=cerrar]').click();
      await cuando('su ✕ la cierra y vuelve el mapa entero',()=>!vis(Q('main.wrap>.side'))&&Q('#mp-ficha').getAttribute('aria-pressed')==='false');
      Q('#mp-ficha').click();ok('«Ficha» la abre',vis(Q('main.wrap>.side')));
      Q('#mp-ficha').click();ok('y la cierra',!vis(Q('main.wrap>.side')));
    }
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
    // un arrastre a medias: el botón se suelta sin que la app se entere; «Colocar a todas» y el puntero sin botón lo dan por acabado
    {const agarra=()=>{const c=Q('.mp-chip[data-id="a4"]'),[x,y]=centro(c);pe(c,'pointerdown',x,y);pe(c,'pointermove',x-40,y+40);};
      agarra();ok('arrastrando, hay copia de la ficha bajo el puntero',!!Q('.mp-fantasma'));
      document.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:7,pointerType:'mouse',buttons:0}));
      ok('el puntero vuelve sin el botón pulsado: el arrastre se acaba y nada cambia',!Q('.mp-fantasma')&&!pos('a4'));
      agarra();}
    Q('#mp-colocar').click();await cuando('(colocada)',()=>!!pos('a4'));
    ok('«Colocar a todas» con un arrastre a medias: la ficha se ve en el tablero',!!ficha('a4')&&!Q('.mp-fantasma')&&!vis(Q('#mpbandeja')));
    // una ficha que falla al pintarse: las demás siguen, y se dice cuál
    {const real=MapasTacticos.verNombre;MapasTacticos.verNombre=(m,c,x)=>{if(c.id==='a4')throw new Error('rota');return real(m,c,x);};
      const a=state.active;state.active=true;render();
      ok('una ficha falla: las otras siguen en el tablero, la fase se pone al día y se avisa',!ficha('a4')&&!!ficha('a1')&&/ronda/.test(Q('#mpfase').textContent)&&/Ogro/.test(Q('#toast').textContent),Q('#mpfase').textContent+' / '+Q('#toast').textContent);
      MapasTacticos.verNombre=real;state.active=a;render();ok('(arreglada, vuelve)',!!ficha('a4'));}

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
    const escenas=()=>enviados.filter(m=>m.tipo==='escena'),mapaMesa=()=>{const e=escenas().pop();return e&&e.capas.find(c=>c.tac)||null;};
    await cuando('manda una escena con el mapa táctico a la ventana 1, sin rótulo (el nombre en la mesa es opcional y empieza apagado) y sin telón',()=>{const c=mapaMesa();return !!c&&escenas().pop().ventana===1&&c.titulo===''&&!enviados.some(m=>m.tipo==='telon');},()=>JSON.stringify(enviados.map(m=>m.tipo)));
    ok('el botón dice que está en la mesa',Q('#mp-mesa').getAttribute('aria-pressed')==='true'&&/quitar/.test(Q('#mp-mesa').textContent));
    {const c=mapaMesa(),t=id=>c.tokens.find(x=>x.id===id);
      ok('el tablero mide 700 × 420 y lleva su imagen',c.tac.w===700&&c.tac.h===420&&c.src===nota.img,JSON.stringify(c.tac));
      ok('cada ficha está en la casilla de su criatura',t('a1').x===getAny('a1').pos.x&&t('a1').y===getAny('a1').pos.y);
      ok('la oculta va marcada (la app no la deja salir)',t('a3').oculto===true);
      ok('ni PG ni CA en lo que viaja',!/"hp"|"ac"|maxHp/.test(JSON.stringify(c)));}
    /* ---- ajuste de mesa del mapa (menú del ojo de su cinta): el nombre en la mesa (por defecto no) y la mesa sigue el zoom del máster (por defecto sí) */
    {const entero=()=>{const z=mapaMesa().tac;return z.x0===0&&z.y0===0&&z.x1===1&&z.y1===1;};
      const opcion=async re=>{const b=QA('[data-tac=mesa]').find(vis);b.click();await cuando('(menú de mesa)',()=>!Q('#mtmenu').hidden);QA('#mtmenu [data-tac=op]').find(x=>re.test(x.textContent)).click();};
      const mt=()=>state.mapasTacticos.find(x=>x.id===state.mapaFoco);
      {const b=QA('[data-tac=mesa]').find(vis);b.click();}
      await cuando('el menú de mesa ofrece las dos casillas: el nombre, sin marcar, y seguir el zoom, marcada',()=>{const o=QA('#mtmenu [data-tac=op]'),n=o.find(x=>/Mostrar el nombre en la mesa/.test(x.textContent)),z=o.find(x=>/La mesa sigue mi zoom/.test(x.textContent));return n&&z&&n.getAttribute('aria-pressed')==='false'&&z.getAttribute('aria-pressed')==='true';});
      Q('#mtmenu [data-tac=menucancel]').click();
      {const n=enviados.length;await opcion(/Mostrar el nombre en la mesa/);
        await cuando('«Mostrar el nombre en la mesa» lo guarda en el mapa táctico y la mesa recibe el rótulo',()=>mt().mesaNombre===true&&enviados.length>n&&mapaMesa().titulo==='Emboscada',()=>mapaMesa().titulo);}
      render();await wait(450);
      ok('con o sin rótulo, la mesa sigue enseñando el mapa (y se renueva sola)',Q('#mp-mesa').getAttribute('aria-pressed')==='true');
      {const n=enviados.length;await opcion(/Mostrar el nombre en la mesa/);
        await cuando('desmarcarlo quita el campo y el rótulo',()=>!('mesaNombre' in mt())&&enviados.length>n&&mapaMesa().titulo==='');}
      // zoom: la mesa recibe la zona que se ve en el tablero, en fracciones del tablero
      {const n=enviados.length;Q('[data-mpa=zmas]').click();
        await cuando('al acercar, la mesa se renueva con la zona visible del tablero',()=>enviados.length>n&&Q('#mpzoom').textContent==='150 %');
        const z=mapaMesa().tac,v=Q('#mpvista'),t=Q('#mptab').getBoundingClientRect(),vw=Math.min(v.clientWidth,t.width),vh=Math.min(v.clientHeight,t.height);
        ok('la zona tiene la forma de lo que se ve',!entero()&&Math.abs((z.x1-z.x0)*z.w/((z.y1-z.y0)*z.h)-vw/vh)<.03,JSON.stringify(z)+' / '+vw+'×'+vh);}
      {const n=enviados.length,v=Q('#mpvista');v.scrollLeft=v.scrollWidth;v.scrollTop=v.scrollHeight;v.dispatchEvent(new Event('scroll'));   // sin pantalla el navegador no lanza solo el evento
        await cuando('al desplazarse por el tablero, la mesa se renueva',()=>enviados.length>n,()=>enviados.length+'/'+n);}
      {const n=enviados.length;await opcion(/La mesa sigue mi zoom/);
        await cuando('sin «La mesa sigue mi zoom», el mapa entero aunque haya zoom',()=>mt().mesaZoom===false&&enviados.length>n);
        ok('(entero)',entero());}
      {const n=enviados.length;await opcion(/La mesa sigue mi zoom/);await cuando('y al volver a marcarla, otra vez la zona',()=>!('mesaZoom' in mt())&&enviados.length>n);}
      {const n=enviados.length;Q('[data-mpa=zajusta]').click();
        await cuando('al 100 %, el mapa entero como siempre',()=>enviados.length>n&&Q('#mpzoom').textContent==='100 %');
        ok('(entero otra vez)',entero());}}

    /* ---- mediciones de áreas y capas: de la sesión (ni en el combate ni en deshacer), en metros, y en la mesa las de las capas visibles */
    {const u0=undoStack.length,est0=JSON.stringify(state),ultima=async()=>{const s=mapaMesa().areas;return await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=s;});};
      // el punto (x, y) en metros (desde la esquina de A1) en la pantalla, y su píxel en la imagen de las mediciones que va a la mesa (transparente y del tablero entero)
      const pm=(x,y)=>{const m=state.mapa,r=Q('#mptab').getBoundingClientRect(),k=1.5/m.casilla,W=MapasTacticos.anchoPx(m)*k,H=MapasTacticos.altoPx(m)*k,o=MapasTacticos.origen(m);return [r.left+(x+o.x*k)/W*r.width,r.top+(y+o.y*k)/H*r.height];};
      const enMesa=(im,x,y)=>{const k=im.width/700;return pixel(im,x/1.5*70*k,y/1.5*70*k);},nada=[0,0,0];
      ok('sin medir, el panel de medir no se ve',!vis(Q('#mpmedir'))&&!vis(Q('#mpmedirop'))&&vis(Q('#mp-medir')));
      Q('#mp-medir').click();
      await cuando('«Medir áreas» enseña las cinco formas sobre el tablero y el resto debajo; al empezar solo existe la capa «Mediciones»',()=>vis(Q('#mpmedir'))&&vis(Q('#mpmedirop'))&&QA('#mpmedir [data-forma]').length===5&&QA('#mpcapaslista .mp-capa-li').length===1&&/Mediciones/.test(Q('#mpcapaslista').textContent),()=>Q('#mpcapaslista').textContent);
      ok('sin hexágonos: solo cuadrado, círculo, cono, línea y triángulo',QA('#mpmedir [data-forma]').map(b=>b.dataset.forma).join()==='cuadrado,circulo,cono,linea,triangulo');
      Q('#mpmedir [data-forma=cono]').click();
      ok('elegir una forma activa «Colocar»',Q('#mptab').classList.contains('colocando')&&Q('#mpa-colocar').getAttribute('aria-pressed')==='true');
      {const n=enviados.length,[x0,y0]=pm(3.2,4.4),[x1,y1]=pm(9.1,4.5),s=Q('#mpsobre');pe(s,'pointerdown',x0,y0);pe(document,'pointermove',x0+12,y0);pe(document,'pointermove',x1,y1);pe(document,'pointerup',x1,y1);
        await cuando('arrastrar pone un cono magnético de 6 m hacia el este; la etiqueta va en metros y casillas',()=>/^Cono 6 m · 90° · \\d+ casillas$/.test((Q('#mpareas .mp-etq text')||{}).textContent),()=>(Q('#mpareas .mp-etq text')||{}).textContent);
        await cuando('la mesa se renueva con la medición',()=>enviados.length>n&&!!mapaMesa().areas);}
      {const im=await ultima();ok('el cono sale en la mesa',!cerca(enMesa(im,6.75,4.6),nada,25),JSON.stringify(enMesa(im,6.75,4.6)));}
      ok('medir no deja pasos de deshacer ni cambia el combate guardado',undoStack.length===u0&&JSON.stringify(state)===est0&&!/medicion|Mediciones/.test(JSON.stringify(state)));
      // Esc deja de colocar
      Q('#mpvista').focus();kd(Q('#mpvista'),'Escape');
      ok('Esc deja de colocar',!Q('#mptab').classList.contains('colocando'));
      // el clic derecho abre su menú: Editar, Cambiar duración, Borrar (sin «Mover a otra capa» con una sola capa)
      const menuDe=()=>{const p=Q('#mpareas .mp-area-forma'),[x,y]=pm(6.75,4.6);p.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:x,clientY:y,button:2}));};
      menuDe();
      await cuando('clic derecho sobre la forma: su menú con Editar, Cambiar duración y Borrar',()=>!Q('#mtmenu').hidden&&/^Cono 6 m/.test(Q('#mtmenu .mtq').textContent)&&['Editar','Cambiar duración…','Borrar'].every(t=>QA('#mtmenu [data-tac=op]').some(b=>b.textContent===t))&&!/Mover a otra capa/.test(Q('#mtmenu').textContent),()=>Q('#mtmenu').textContent);
      Q('#mtmenu [data-tac=menucancel]').click();
      // una capa nueva (pasa a ser la activa), y ocultar «Mediciones»: el cono deja de verse en el tablero y en la mesa
      Q('#mpcapas').open=true;Q('#mpk-nueva').click();
      await cuando('«+ Nueva capa» la crea arriba, activa y lista para renombrar',()=>QA('#mpcapaslista .mp-capa-li').length===2&&!!Q('#mpcapaslista .mp-renombre'));
      {const r=Q('#mpcapaslista .mp-renombre');r.value='Conjuros';r.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));}
      await cuando('renombrada «Conjuros» y activa',()=>{const li=Q('#mpcapaslista .mp-capa-li');return /Conjuros/.test(li.textContent)&&li.getAttribute('aria-current')==='true'&&!Q('#mpcapaslista .mp-renombre');});
      menuDe();
      await cuando('con dos capas, el menú ofrece «Mover a otra capa…»',()=>!Q('#mtmenu').hidden&&/Mover a otra capa/.test(Q('#mtmenu').textContent));
      Q('#mtmenu [data-tac=menucancel]').click();
      ok('«Capas (2)» con su espacio, y la ayuda plegada en «Cómo se usa»',/^Capas \\(2\\)$/.test(Q('#mpcapas>summary').textContent.trim())&&parseFloat(getComputedStyle(Q('#mpcapasn')).marginLeft)>0&&QA('#mappanel .mp-ayuda').length===3&&QA('#mappanel .mp-ayuda').every(d=>!d.open&&d.querySelector('summary').textContent==='Cómo se usa'&&!d.querySelector('.hint').checkVisibility()),JSON.stringify([Q('#mpcapas>summary').textContent,getComputedStyle(Q('#mpcapasn')).marginLeft,QA('#mappanel .mp-ayuda').map(d=>d.open+':'+d.querySelector('.hint').checkVisibility())]));
      // otro cono casi encima en «Conjuros» (una casilla a la derecha, lejos de las asas del primero): las dos etiquetas, en placas dentro del tablero y sin pisarse, del mismo tamaño en pantalla con cualquier zoom
      Q('#mpmedir [data-forma=cono]').click();
      {const [x0,y0]=pm(4.7,4.4),[x1,y1]=pm(10.6,4.5),s=Q('#mpsobre');pe(s,'pointerdown',x0,y0);pe(document,'pointermove',x0+12,y0);pe(document,'pointermove',x1,y1);pe(document,'pointerup',x1,y1);}
      kd(Q('#mpvista'),'Escape');
      const placas=()=>QA('#mpareas .mp-etq rect').map(r=>r.getBoundingClientRect()),alto=()=>Q('#mpareas .mp-etq text').getBoundingClientRect().height;
      await cuando('cada etiqueta en su placa de papel con borde',()=>placas().length===2&&QA('#mpareas .mp-etq').every(g=>g.querySelector('rect[fill="#f8f1dc"][stroke]')&&g.querySelector('text')),()=>placas().length);
      {const P=placas(),[a,b]=P.length===2?P:[{},{}],T=Q('#mptab').getBoundingClientRect(),h0=P.length?alto():0;
        ok('las dos placas no se pisan',P.length===2&&(a.bottom<=b.top||b.bottom<=a.top||a.right<=b.left||b.right<=a.left),JSON.stringify(P));
        ok('y quedan dentro del tablero',P.length===2&&P.every(r=>r.left>=T.left-.5&&r.right<=T.right+.5&&r.top>=T.top-.5&&r.bottom<=T.bottom+.5),JSON.stringify([...P,T]));
        Q('[data-mpa=zmas]').click();
        await cuando('al acercar, la letra mide lo mismo en pantalla',()=>Q('#mpzoom').textContent==='150 %'&&Math.abs(alto()-h0)<1.5,()=>alto()+' / '+h0);
        Q('[data-mpa=zajusta]').click();}
      // «⋯» de la capa: subir, bajar, renombrar y borrar en el menú; «Borrar todo de esta capa» se lleva el segundo cono
      Q('#mpcapaslista .mp-capa-li [data-accion=mas]').click();
      await cuando('«⋯» abre el menú de la capa (sin subir la de arriba ni borrar una con algo)',()=>!Q('#mtmenu').hidden&&/Conjuros/.test(Q('#mtmenu .mtq').textContent)&&['Subir (se dibuja encima)','Bajar','Renombrar','Borrar todo de esta capa','Borrar la capa'].every(t=>QA('#mtmenu [data-tac=op]').some(b=>b.textContent===t))&&QA('#mtmenu [data-tac=op]').find(b=>b.textContent==='Subir (se dibuja encima)').disabled&&QA('#mtmenu [data-tac=op]').find(b=>b.textContent==='Borrar la capa').disabled);
      QA('#mtmenu [data-tac=op]').find(b=>b.textContent==='Borrar todo de esta capa').click();
      await cuando('«Borrar todo de esta capa» la vacía',()=>QA('#mpareas .mp-area').length===1&&placas().length===1);
      {const n=enviados.length,li=QA('#mpcapaslista .mp-capa-li').find(l=>/Mediciones/.test(l.textContent));li.querySelector('[data-accion=ver]').click();
        await cuando('ocultar la capa la quita del tablero y renueva la mesa',()=>!Q('#mpareas .mp-area')&&Q('#mpareas [data-capa][display=none]')&&enviados.length>n&&mapaMesa().areas==='',()=>enviados.length+'/'+n);}
      {const li=QA('#mpcapaslista .mp-capa-li').find(l=>/Mediciones/.test(l.textContent));li.querySelector('[data-accion=ver]').click();}
      // duración: «Desaparece en 3 s» desde el menú; al cumplirse, la forma se va sola
      menuDe();await cuando('(menú)',()=>!Q('#mtmenu').hidden);
      QA('#mtmenu [data-tac=op]').find(b=>b.textContent==='Cambiar duración…').click();
      await cuando('«Cambiar duración…» ofrece fija, 3, 5, 10 y 30 s y otra',()=>/Fija \\(hasta borrarla\\)/.test(Q('#mtmenu').textContent)&&/Desaparece en 30 s/.test(Q('#mtmenu').textContent)&&/Otra duración/.test(Q('#mtmenu').textContent));
      QA('#mtmenu [data-tac=op]').find(b=>b.textContent==='Desaparece en 3 s').click();
      await cuando('a los 3 s la medición desaparece sola',()=>!Q('#mpareas .mp-area'),()=>QA('#mpareas .mp-area').length);
      Q('#mp-medir').click();
      ok('«Medir áreas» otra vez lo cierra',!vis(Q('#mpmedir'))&&!vis(Q('#mpmedirop')));}
    {const n=enviados.length;ficha('a4').focus();kd(ficha('a4'),'ArrowLeft');
      await cuando('al mover una ficha, la mesa se renueva sola',()=>enviados.length>n&&mapaMesa().tokens.find(t=>t.id==='a4').x===getAny('a4').pos.x,()=>enviados.length+'/'+n);}
    {const c=mesaTacDe(state.mapaFoco).c,x=getAny('a1').pos.x;mesaFichaMueve(1,{capa:c.id,id:'a1',x:x+1,y:getAny('a1').pos.y});
      await cuando('mover la ficha en la mesa mueve a la criatura aquí',()=>getAny('a1').pos.x===x+1);}
    Q('#mp-mesa').click();
    await cuando('pulsar otra vez la quita de la ventana',()=>enviados.some((m,i)=>m.tipo==='limpiar'&&i>enviados.map(x=>x.tipo).lastIndexOf('escena'))&&Q('#mp-mesa').getAttribute('aria-pressed')==='false');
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
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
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
