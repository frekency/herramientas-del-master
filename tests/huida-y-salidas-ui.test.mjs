// Huida y transiciones entre mapas (tanda D: js/combate/mapas-tacticos.js, mapa-tactico.js, combate-iniciativa.js), en el navegador:
//  - «Huye» en la fila desplegada: un clic, la criatura sale de la lista y de la iniciativa (sin contarse como caída), aparece en «Han huido», queda anotada en el registro; se deshace;
//  - «Han huido»: «Vuelve al combate» (con su iniciativa y PG), «Llevarla a otro mapa…» (a un mapa existente, sin duplicarla) y «Descartar» (con la confirmación de la app);
//  - las salidas del mapa: «+ Salida» (nombre, mapa de destino, casilla editable, dibujada en el tablero) y «Pasar por aquí…» (conserva PG e iniciativa, se anota en el registro de los dos mapas);
//  - «Seguir a…» y «Por una salida…» (pasar o huir por ella) desde la fila; una criatura está siempre en un solo mapa (verificar) y todo se deshace;
//  - el rol jugador no ve nada de esto.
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
/* m1 «Emboscada»: cuatro criaturas con iniciativa (Goblin 1 herido); m2 «Taberna» (dormido): el tabernero. Ninguno tiene mapa propio todavía (el flujo se lo da) */
const ESTADO={example:false,factions:FAC,
  creatures:[mk('a1','Lyra','pj',{init:15}),mk('a2','Goblin 1','en',{init:12,hp:4}),mk('a3','Goblin 2','en',{init:8,oculto:true}),mk('a4','Ogro','en',{init:5})],order:['a1','a2','a3','a4'],
  active:false,turnIdx:0,round:1,total:0,skipDead:true,tickDur:true,hpRoll:false,hpMode:'media',iniMode:'tirada',autoRecharge:true,adv:0,lastRoll:null,log:[],expanded:null,ev:EV,
  mapasTacticos:[{id:'m1',nombre:'Emboscada'},{id:'m2',nombre:'Taberna'}],mapaFoco:'m1',
  mapasDormidos:{m2:{creatures:[mk('b1','Tabernero','al',{init:9})],order:['b1'],active:false,turnIdx:0,round:1,total:0,log:[],summary:null,ev:EV,expanded:null}}};

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();localStorage.setItem('combat-tracker-v1',${JSON.stringify(JSON.stringify(ESTADO))});location.hash='#combate';</script>`;

const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n,!!v,x]),Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)];
  const hasta=async fn=>{for(let i=0;i<400;i++){try{if(fn())return true;}catch(e){}await wait(15);}return false;};
  const cuando=async(n,fn,dx)=>{const v=await hasta(fn);ok(n,v,v?'':(()=>{try{return dx?dx():'';}catch(e){return 'dx: '+e;}})());return v;};
  const cambia=(sel,v)=>{const e=Q(sel);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));};
  const vis=el=>!!el&&getComputedStyle(el).display!=='none'&&!el.hidden&&el.getClientRects().length>0;
  // el menú flotante de los mapas tácticos: sus opciones y elegir una por su texto
  const ops=()=>QA('#mtmenu [data-tac=op]').filter(b=>!b.disabled);
  const elige=async re=>{const b=ops().find(x=>re.test(x.textContent));if(b)b.click();await wait(40);return !!b;};
  const menuCon=re=>!Q('#mtmenu').hidden&&ops().some(b=>re.test(b.textContent));
  const dormido=id=>state.mapasDormidos[id];
  const lg=d=>(d.log||[]).map(l=>l.msg).join(' | ');
  const donde=id=>MapasTacticos.criaturas(state).filter(x=>x.criatura.id===id).map(x=>x.mapa);
  const fila=id=>Q('#list .row[data-id="'+id+'"]');
  const abre=async id=>{state.expanded=id;render();await cuando('la fila de '+id+' está desplegada',()=>!!fila(id)&&!!fila(id).querySelector('[data-tac=huye]'),()=>String(state.expanded));};
  const inicio=async()=>{if(cbOn){Q('#cbp-iniciativa').click();await wait(50);}else delete document.documentElement.dataset.cfg;};
  try{
    ${ACCESO_JS}await window.__acEsperar();
    await cuando('el combate se pinta',()=>document.documentElement.dataset.page==='combate'&&!!Q('#list')&&QA('#mtlist [role=tab]').length===2,()=>document.documentElement.dataset.page);
    PREFS.bandejaDados=false;
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=document.getElementById('intro');if(it)it.hidden=true;await wait(100);}
    const libro=cbOn;
    ok('(máster)',!esJug());
    ok('sin huidas, el estado no lleva el campo «huidas» y «#huidas» está oculto',!('huidas' in state)&&!vis(Q('#huidas')));
    // los dos mapas, con cuadrícula (para colocar a quien llegue); a las criaturas de m1 se las deja sin casilla
    commit(()=>{MapasTacticos.ponerMapa(state,'m1',{});MapasTacticos.ponerMapa(state,'m2',{});},'Mapas de prueba');
    await cuando('los dos mapas tienen mapa propio',()=>!!state.mapa&&!!dormido('m2').mapa);
    const u0=undoStack.length;

    /* ---- «Huye»: un clic */
    await abre('a2');
    ok('la fila desplegada ofrece «Huye»; sin salidas y sin criaturas en otros mapas «Seguir a…» sale (hay al tabernero) y «Por una salida…» no',!!fila('a2').querySelector('[data-tac=huye]')&&!fila('a2').querySelector('[data-tac=salir]')&&!!fila('a2').querySelector('[data-tac=seguir]'));
    fila('a2').querySelector('[data-tac=huye]').click();
    await cuando('Goblin 1 sale de la lista y de la iniciativa y pasa a «Han huido»',()=>!state.creatures.some(c=>c.id==='a2'),()=>JSON.stringify(state.creatures.map(c=>c.id)));
    await cuando('(el panel «Han huido» se pinta)',()=>vis(Q('#huidas'))&&/Han huido \\(1\\)/.test(Q('#huidas').textContent)&&!fila('a2'),()=>Q('#huidas').outerHTML.slice(0,300));
    ok('está en state.huidas con su marca, sus PG y su iniciativa, y fuera del orden',state.huidas.length===1&&state.huidas[0].id==='a2'&&state.huidas[0].huyo&&state.huidas[0].hp===4&&state.huidas[0].init===12&&!state.order.includes('a2'));
    ok('no se cuenta como caída: el resto sigue igual y el estado es coherente',state.creatures.length===3&&state.order.join()==='a1,a3,a4'&&MapasTacticos.verificar(state).length===0,JSON.stringify(MapasTacticos.verificar(state)));
    ok('el registro lo anota («huye del combate») y el panel dice cuándo huyó y sus PG',/Goblin 1 huye del combate/.test(lg(state))&&/huyó/.test(Q('#huidas').textContent)&&/4\\/10 PG/.test(Q('#huidas').textContent));
    ok('un solo paso de deshacer',undoStack.length===u0+1);
    undo();
    await cuando('Deshacer: vuelve a la lista, a su sitio de la iniciativa, y «Han huido» desaparece',()=>state.creatures.some(c=>c.id==='a2')&&state.order.join()==='a1,a2,a3,a4'&&!vis(Q('#huidas'))&&!(state.huidas&&state.huidas.length),()=>JSON.stringify([state.order,state.huidas]));

    /* ---- volver al combate */
    await abre('a2');fila('a2').querySelector('[data-tac=huye]').click();
    await cuando('(huye otra vez)',()=>vis(Q('#huidas'))&&!!Q('#huidas [data-hid=a2]'));
    Q('#huidas [data-hid=a2] [data-tac=hreap]').click();
    await cuando('«Vuelve al combate»: de nuevo en la lista con su iniciativa y sus PG, en su sitio del orden',()=>state.creatures.some(c=>c.id==='a2')&&state.order.join()==='a1,a2,a3,a4'&&getAny('a2').hp===4&&getAny('a2').init===12&&!vis(Q('#huidas')),()=>JSON.stringify([state.order,state.huidas]));
    ok('el registro anota que vuelve',/Goblin 1 vuelve al combate/.test(lg(state)));

    /* ---- llevarla a otro mapa */
    await abre('a2');fila('a2').querySelector('[data-tac=huye]').click();
    await cuando('(huye de nuevo)',()=>!!Q('#huidas [data-hid=a2] [data-tac=hmapa]'));
    Q('#huidas [data-hid=a2] [data-tac=hmapa]').click();
    await cuando('«Llevarla a otro mapa…» ofrece «Taberna» y un mapa táctico nuevo',()=>menuCon(/Taberna/)&&menuCon(/mapa táctico nuevo/),()=>Q('#mtmenu').textContent);
    await elige(/Taberna/);
    await cuando('reaparece en «Taberna» con su iniciativa y sus PG, ya colocada en la cuadrícula',()=>!!dormido('m2').creatures.find(c=>c.id==='a2')&&dormido('m2').creatures.find(c=>c.id==='a2').hp===4&&!!dormido('m2').creatures.find(c=>c.id==='a2').pos,()=>JSON.stringify(dormido('m2').creatures));
    ok('está en un solo mapa, sin huidas, con su marca de origen, y el estado es coherente',donde('a2').join()==='m2'&&!(state.huidas&&state.huidas.length)&&!!dormido('m2').creatures.find(c=>c.id==='a2').origen&&MapasTacticos.verificar(state).length===0,JSON.stringify(donde('a2')));
    ok('se anota en el registro de los dos mapas',/Goblin 1 reaparece en «Taberna»/.test(lg(state))&&/Goblin 1 llega desde «Emboscada»/.test(lg(dormido('m2'))),lg(state)+' // '+lg(dormido('m2')));
    undo();
    await cuando('Deshacer: vuelve a «Han huido» de Emboscada',()=>MapasTacticos.buscarHuida(state,'a2')==='m1'&&donde('a2').length===0&&state.huidas&&state.huidas.length===1&&!dormido('m2').creatures.some(c=>c.id==='a2'),()=>JSON.stringify(donde('a2')));

    /* ---- descartar: pide confirmación */
    Q('#huidas [data-hid=a2] [data-tac=hdescarta]').click();
    await cuando('«Descartar» pregunta antes con la confirmación de la app y no la quita aún',()=>!Q('#cpop').hidden&&state.huidas.length===1,()=>Q('#cpop').hidden+' '+JSON.stringify(state.huidas));
    Q('#cpop [data-cp=yes]').click();
    await cuando('confirmado: ya no está en ningún mapa y queda anotado',()=>donde('a2').length===0&&!(state.huidas&&state.huidas.length)&&/Goblin 1 deja el combate para siempre/.test(lg(state)),()=>JSON.stringify(donde('a2')));
    undo();
    await cuando('Deshacer la devuelve a «Han huido»',()=>MapasTacticos.buscarHuida(state,'a2')==='m1'&&donde('a2').length===0&&state.huidas.length===1);
    Q('#huidas [data-hid=a2] [data-tac=hreap]').click();
    await cuando('(a2 vuelve al combate para seguir)',()=>state.creatures.some(c=>c.id==='a2')&&!(state.huidas&&state.huidas.length));

    /* ---- las salidas: se definen en la página «Mapa» */
    if(libro){Q('#cbp-mapa').click();await cuando('página «Mapa»',()=>vis(Q('#mappanel')));}
    else{document.documentElement.dataset.cfg='1';await wait(50);}
    Q('#mpsal').open=true;
    ok('el panel «Salidas» está, sin salidas y con la ayuda',vis(Q('#mpsal'))&&/no tiene salidas/.test(Q('#mpsalidas').textContent));
    Q('#mp-colocar').click();
    await cuando('(las criaturas colocadas en la cuadrícula)',()=>state.creatures.every(c=>!!c.pos),()=>JSON.stringify(state.creatures.map(c=>c.pos)));
    Dlg.texto=async()=>'Puerta norte';
    const u1=undoStack.length;
    Q('#mp-salida').click();
    await cuando('«+ Salida» pregunta a qué mapa lleva (el otro mapa y uno nuevo)',()=>menuCon(/Taberna/)&&menuCon(/mapa táctico nuevo/),()=>Q('#mtmenu').textContent);
    await elige(/Taberna/);
    await cuando('la salida se crea con su nombre, su destino y una casilla por defecto, y se dibuja en el tablero',()=>state.mapa.salidas.length===1&&state.mapa.salidas[0].nombre==='Puerta norte'&&state.mapa.salidas[0].destino==='m2'&&!!Q('#mptab .mp-salida')&&QA('#mpsalidas .mp-sal-f').length===1,()=>JSON.stringify(state.mapa.salidas));
    ok('la salida está en la casilla de arriba a la derecha y es un solo paso de deshacer',state.mapa.salidas[0].x===state.mapa.cols-1&&state.mapa.salidas[0].y===0&&undoStack.length===u1+1);
    ok('las criaturas no se mueven ni la salida es una ficha (no va a la mesa)',QA('#mpfichas .mtk').length===4&&!Q('#mpfichas .mp-salida'));
    cambia('[data-sal=x]','5');
    await cuando('cambiar la columna (se escribe desde 1) mueve la salida',()=>state.mapa.salidas[0].x===4,()=>JSON.stringify(state.mapa.salidas));
    cambia('[data-sal=y]','2');
    await cuando('y la fila',()=>state.mapa.salidas[0].y===1);
    cambia('[data-sal=x]','abc');
    ok('un valor que no es un número se descarta',state.mapa.salidas[0].x===4&&Q('[data-sal=x]').value==='5');
    cambia('[data-sal=w]','2');
    await cuando('una salida puede ocupar varias casillas',()=>state.mapa.salidas[0].w===2&&!!Q('#mptab .mp-salida'),()=>JSON.stringify(state.mapa.salidas));

    /* ---- pasar por la salida */
    const hp4=getAny('a4').hp,i4=getAny('a4').init;
    Q('[data-mpa=salir]').click();
    await cuando('«Pasar por aquí…» ofrece todas y cada criatura',()=>menuCon(/Todas \\(4\\)/)&&menuCon(/Ogro/),()=>Q('#mtmenu').textContent);
    await elige(/Ogro/);
    await cuando('el Ogro pasa a «Taberna» con su iniciativa y sus PG, y se coloca',()=>donde('a4').join()==='m2'&&!!dormido('m2').creatures.find(c=>c.id==='a4').pos,()=>JSON.stringify(donde('a4')));
    ok('conserva PG e iniciativa, está solo en un mapa y se ordena en la iniciativa del destino',dormido('m2').creatures.find(c=>c.id==='a4').hp===hp4&&dormido('m2').creatures.find(c=>c.id==='a4').init===i4&&dormido('m2').order.includes('a4')&&!state.order.includes('a4')&&MapasTacticos.verificar(state).length===0);
    ok('se anota en los registros de los dos mapas («Pasa a», «llega desde»)',/Ogro pasa a «Taberna» por «Puerta norte»/.test(lg(state))&&/Ogro llega desde «Emboscada» por «Puerta norte»/.test(lg(dormido('m2'))),lg(state)+' // '+lg(dormido('m2')));
    undo();
    await cuando('Deshacer: el Ogro vuelve a su mapa, a su casilla y a su sitio',()=>donde('a4').join()==='m1'&&!!getAny('a4').pos&&state.order.join()==='a1,a2,a3,a4'&&!dormido('m2').creatures.some(c=>c.id==='a4'),()=>JSON.stringify(donde('a4')));

    /* ---- desde la fila: «Por una salida…» (pasar o huir por ella) y «Seguir a…» */
    await inicio();
    await abre('a2');
    ok('con salidas, la fila ofrece «Por una salida…»',!!fila('a2').querySelector('[data-tac=salir]'));
    fila('a2').querySelector('[data-tac=salir]').click();
    await cuando('el menú ofrece pasar y huir por «Puerta norte»',()=>menuCon(/Pasa por «Puerta norte»/)&&menuCon(/Huye por «Puerta norte»/),()=>Q('#mtmenu').textContent);
    await elige(/Huye por «Puerta norte»/);
    await cuando('huir por una salida lleva a la criatura al otro mapa (no a «Han huido»)',()=>donde('a2').join()==='m2'&&!(state.huidas&&state.huidas.length)&&getAny('a2').hp===4,()=>JSON.stringify(donde('a2')));
    ok('se anota que huye por la salida y que llega huyendo',/Goblin 1 huye por «Puerta norte» hacia «Taberna»/.test(lg(state))&&/Goblin 1 llega huyendo desde «Emboscada»/.test(lg(dormido('m2'))),lg(state)+' // '+lg(dormido('m2')));
    await abre('a4');
    fila('a4').querySelector('[data-tac=seguir]').click();
    await cuando('«Seguir a…» lista a las criaturas del otro mapa',()=>menuCon(/Tabernero/)&&menuCon(/Goblin 1/),()=>Q('#mtmenu').textContent);
    await elige(/Tabernero/);
    await cuando('el Ogro sigue al tabernero: pasa a «Taberna» y se anota',()=>donde('a4').join()==='m2'&&/Ogro pasa a «Taberna» siguiendo a Tabernero/.test(lg(state)),()=>lg(state));
    ok('cada criatura está en un solo mapa y el estado es coherente',['a1','a2','a3','a4','b1'].every(id=>donde(id).length===1)&&MapasTacticos.verificar(state).length===0,JSON.stringify(MapasTacticos.verificar(state)));
    undo();undo();
    await cuando('dos Deshacer lo dejan todo como estaba',()=>donde('a2').join()==='m1'&&donde('a4').join()==='m1'&&state.order.join()==='a1,a2,a3,a4'&&MapasTacticos.verificar(state).length===0,()=>JSON.stringify([donde('a2'),donde('a4')]));

    /* ---- quitar la salida */
    if(libro){Q('#cbp-mapa').click();await cuando('(página «Mapa»)',()=>vis(Q('#mappanel')));}else{document.documentElement.dataset.cfg='1';await wait(50);}
    Q('[data-mpa=salidaquita]').click();
    await cuando('«Quitar la salida» la quita de la lista y del tablero',()=>state.mapa.salidas.length===0&&!Q('#mptab .mp-salida')&&/no tiene salidas/.test(Q('#mpsalidas').textContent),()=>JSON.stringify(state.mapa.salidas));

    /* ---- sin desbordar y rol jugador */
    if(!libro)ok('sin desbordamiento horizontal',document.documentElement.scrollWidth<=innerWidth,document.documentElement.scrollWidth+' > '+innerWidth);
    await inicio();
    await abre('a2');fila('a2').querySelector('[data-tac=huye]').click();
    await cuando('(a2 ha huido, para ver lo que ve el jugador)',()=>vis(Q('#huidas')));
    {const act=Store.campaigns.active();Store.campaigns.setRol(act,'jugador');render();await wait(150);
      ok('rol jugador: no ve «Han huido» ni los botones de huida, y no hay error',!vis(Q('#huidas'))&&!QA('[data-tac=huye],[data-tac=salir],[data-tac=hreap]').some(vis));}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,400));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__huida.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

const pasada=(nombre,w,h)=>testNav(nombre,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:200000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-huida-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,`--window-size=${w},${h}`,'--virtual-time-budget=180000','--dump-dom',`http://127.0.0.1:${port}/__huida.html`],{maxBuffer:64<<20,timeout:190000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err.filter(e=>!/^ResizeObserver loop/.test(e)),[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]+(c[2]?' → '+c[2]:'')),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=45,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
pasada('huida y salidas entre mapas tácticos, a 1440×900',1440,900);
pasada('huida y salidas entre mapas tácticos en una columna, a 600×900',600,900);
