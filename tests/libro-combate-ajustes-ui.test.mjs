// Libro del combate, ajustes del 2026-12-11 (decisiones del Sr. Soto): (1) dos columnas desde 681 px (el libro compacto; las hojas apiladas solo hasta 680),
// (2) vista Minimalista a 380 px o menos: sin lupa en la barra fija DEL COMBATE y con ella fuera, (3) «Registro» no sale (cinta, página ni panel) mientras no
// tenga entradas en la vista Minimalista, (4) «Después» y la ficha incrustada solo existen en una columna; desde 681 px la ficha está a la vista junto a la lista,
// (5) «Historial» como botón de la barra fija del móvil (lo cubre libro-combate-ui «por tamaño»), (6) cabecera de unos 115 px (antes ~205) sin scroll de página a
// 1024×768, (7) «Jugar en mesa» pasa a llamarse «Mapa táctico» y (8) todo cambio entre libros lleva el efecto de libro (desde 900 px, con efectos y sin «menos movimiento»).
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, los tests de navegador se saltan.
import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,ACCESO_JS,testNav,read} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));
const skip=!BROWSER&&'no hay Edge ni Chrome';

/* ---------- estático ---------- */
test('ajustes del libro del combate: el umbral de dos columnas es 681 px y coincide en el CSS y en el JS',()=>{
  const C=read('css/libro-combate.css'),R=read('js/vistas/combate-render.js'),I=read('js/vistas/combate-iniciativa.js');
  assert.ok(C.includes('@media screen and (min-width:681px){\n/* —— tokens y la raíz'),'el libro de dos páginas empieza en 681 px');
  assert.ok(C.includes('@media screen and (max-width:680px){\nhtml[data-base="cuero"][data-page="combate"]:not(.ficha-max) main.wrap{position:relative'),'las hojas apiladas, solo hasta 680 px');
  assert.ok(/@media screen and \(min-width:681px\) and \(max-width:899px\)\{\nhtml\[data-base="cuero"\]\[data-page="combate"\]:not\(\.ficha-max\) main\.wrap\{--cb-arriba:50px/.test(C),'el libro compacto de 681 a 899 px');
  assert.match(R,/const cbMQ=matchMedia\('screen and \(min-width:681px\)'\)/,'JS: el libro empieza en 681 px');
  assert.match(I,/const MOB=matchMedia\('\(max-width:680px\)'\)/,'JS: «Después» y la ficha incrustada, mientras haya una columna (hasta 680 px)');
  assert.doesNotMatch(C,/min-width:900px\)\{\n\/\* —— tokens y la raíz/,'ya no queda el umbral antiguo de 900 px para el libro');
});
test('ajustes del libro del combate: «Jugar en mesa» ya no sale en ningún texto visible; el objeto se llama «Mapa táctico»',()=>{
  const E=read('js/vistas/portada-estanteria.js'),K=read('js/vistas/portada-catalogo.js');
  assert.match(E,/obj:'combate',em:'espadas',t:'Mapa táctico'/,'el renglón y el título del objeto');
  assert.match(E,/abrir:cb\.n\?'Seguir el combate':'Abrir el mapa táctico'/,'el botón «Abrir el mapa táctico» (con un combate en curso, «Seguir el combate»)');
  assert.match(K,/aria-label="Mapa táctico: tablilla de iniciativa/,'el aria-label del objeto');
  assert.match(E,/id:'mesa',nombre:'Mesa del máster'/,'la cinta sigue siendo «Mesa del máster»');
  assert.match(E,/id:'pantalla',s:'mesa'/,'las claves internas no cambian (id «pantalla», cinta «mesa»)');
  const dentro=[];
  for(const f of ['js/vistas/portada-estanteria.js','js/vistas/portada-catalogo.js','js/vistas/combate-render.js','js/vistas/combate-acciones.js','css/libro-combate.css','index.html']){
    for(const l of read(f).split('\n'))if(/Jugar en mesa/.test(l))dentro.push(f+': '+l.slice(0,70));}
  assert.ok(dentro.every(x=>x.startsWith('index.html')&&/<li><b>Nueva portada\.<\/b>/.test(x)),'«Jugar en mesa» solo queda en las notas de una versión antigua (historia), no en la interfaz: '+dentro.join(' | '));
});
test('ajustes del libro del combate: «Registro» de la vista Minimalista y «Historial» de la barra fija, en el CSS y el JS',()=>{
  const C=read('css/libro-combate.css'),R=read('js/vistas/combate-render.js');
  assert.match(R,/const cbPagsVis=\(\)=>CB_PAGS\.filter\(p=>p\[0\]!=='registro'\|\|document\.documentElement\.dataset\.view!=='mini'\|\|state\.log\.length>0\);/,'cbPagsVis: Registro solo con entradas en Minimalista');
  assert.match(C,/main\.wrap \.cb-pag\[hidden\]\{display:none\}/,'una cinta oculta no se ve');
  assert.match(C,/\[data-view="mini"\]\[data-page="combate"\]:not\(\.ficha-max\) main\.wrap \.logpanel\[data-sinlog\]\{display:none\}/,'el panel del registro vacío tampoco sale en una columna');
  assert.match(C,/:root \.bar \.nav #histbtn\{display:inline-flex\}\nhtml\[data-base="cuero"\]\[data-page="combate"\]:not\(\.ficha-max\) \.histfab\{display:none\}/,'«Historial» en la barra y sin botón flotante, en el móvil y solo en el combate');
  assert.match(C,/\[data-view="mini"\]\[data-page="combate"\]:not\(\.ficha-max\):root \.bar \.nav \[data-act="openbest"\]\{display:none\}/,'la lupa se quita solo en el combate (y en Minimalista, a 380 px o menos)');
});

/* ---------- navegador ---------- */
const mk=(id,name,fac,init,hp,conds=[])=>({id,name,factionId:fac,init,initBonus:1,hp,maxHp:hp,temp:0,ac:13,conds,notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0});
const FAC=[{id:'pj',name:'Jugadores',color:'#3d7bd9',pc:true},{id:'al',name:'Aliados',color:'#3fa266',pc:false},{id:'en',name:'Enemigos',color:'#d0453c',pc:false}];
const EV={lista:[],hecho:{},descartado:{},retorno:{},pend:[],reloj:{acum:0,corre:false,desde:0}};
const CR=[mk('a1','Lyra','pj',19,24),mk('a2','Goblin jefe','en',17,21,[{key:'envenenado',rounds:2}]),mk('a3','Thorin Escudo de Roble','pj',15,38),mk('a4','Goblin 1','en',14,7),mk('a5','Mastín','al',13,11)];
CR[1].tpl='my:g1';
const bicho=(id,n)=>({id,n,sz:'Small',ty:'Humanoid',al:'Neutral Evil',ac:15,hp:7,hd:'2d6',sp:'30 ft.',in:2,ab:[8,14,10,10,8,8],sv:[-1,2,0,0,-1,-1],cr:'1/4',t:[['Escape ágil','Puede Destrabarse o Esconderse como acción adicional.']],a:[['Cimitarra','Ataque cuerpo a cuerpo: +4. Impacto: 5 (1d6 + 2) cortante.']]});
const ESTADO=(log=[{r:2,msg:'Goblin 1 recibe 4 de daño',round:false}])=>({example:false,factions:FAC,creatures:CR,order:CR.map(c=>c.id),active:true,turnIdx:1,round:2,total:5,skipDead:true,tickDur:true,hpRoll:false,hpMode:'media',iniMode:'tirada',rotate:false,
  autoRecharge:true,adv:0,lastRoll:null,log,expanded:null,ev:EV,mapasTacticos:[{id:'m1',nombre:'Emboscada'},{id:'m2',nombre:'Los túneles'}],mapaFoco:'m1',
  mapasDormidos:{m2:{creatures:[],order:[],active:false,turnIdx:0,round:1,total:0,log:[],summary:null,ev:EV,expanded:null}}});

const head=(st,{mini=false}={})=>`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();localStorage.setItem('combat-tracker-v1',${JSON.stringify(JSON.stringify(st))});localStorage.setItem('combat-bestiary-v1',${JSON.stringify(JSON.stringify([bicho('g1','Trasgo')]))});${mini?"localStorage.setItem('combat-view','mini');":''}location.hash='#combate';</script>`;
const COMUN=`const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n,!!v,x]),Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)],
 kd=(el,k)=>el.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true})),
 hasta=async fn=>{for(let i=0;i<400;i++){try{if(fn())return true;}catch(e){}await wait(15);}return false;},
 cuando=async(n,fn,dx)=>{const v=await hasta(fn);ok(n,v,v?'':(()=>{try{return dx?dx():'';}catch(e){return 'dx: '+e;}})());return v;},
 frame=async()=>{let f=false;requestAnimationFrame(()=>requestAnimationFrame(()=>{f=true;}));for(let i=0;i<3000&&!f;i++)await fetch('/__acwait').catch(()=>{});},
 caja=e=>e.getBoundingClientRect(),vis=e=>!!e&&e.checkVisibility(),de=document.documentElement;`;
const flujo=cuerpo=>`<script>(async()=>{${COMUN}
try{${ACCESO_JS}await window.__acEsperar();
 await cuando('el combate se pinta',()=>document.documentElement.dataset.page==='combate'&&QA('#list .row').length===5);
 await frame();await frame();
${cuerpo}
}catch(e){__err.push('flujo: '+e+' '+String(e.stack).slice(0,300));}
R.err=__err;const p=document.createElement('pre');p.id='__res';p.textContent=JSON.stringify(R);document.body.append(p);})();</script>`;
const pagina=(cuerpo,{st=ESTADO(),mini=false}={})=>paginaTest(head(st,{mini}),flujo(cuerpo));

function serve(paginas){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(paginas[u]){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginas[u]);}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}
/* la ventana del navegador sin cabeza mide 24 px más de ancho y 92 de alto que la zona útil (1024 → 1000 px, 705 → 681); bajo ~500 px no baja: iframe */
const ANFITRION=(w,h)=>`<body style="margin:0"><iframe id="f" src="/__m.html" style="width:${w}px;height:${h}px;border:0"></iframe><script>(async()=>{for(let i=0;i<4000;i++){await new Promise(r=>setTimeout(r,25));const d=document.getElementById('f').contentDocument,x=d&&d.getElementById('__res');if(x){const p=document.createElement('pre');p.id='__res';p.textContent=x.textContent;document.body.append(p);return;}}})();</script>`;
async function correr(html,ancho,alto,{min=3,iframe=null}={}){
  const srv=await serve(iframe?{'/__l.html':ANFITRION(iframe[0],iframe[1]),'/__m.html':html}:{'/__l.html':html}),prof=mkdtempSync(path.join(os.tmpdir(),'hdm-cba-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--hide-scrollbars',
      `--user-data-dir=${prof}`,`--window-size=${ancho},${alto}`,'--virtual-time-budget=120000','--dump-dom',`http://127.0.0.1:${srv.address().port}/__l.html`],{maxBuffer:64<<20,timeout:170000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]+(c[2]?' → '+c[2]:'')),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=min,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
}

/* (6) cabecera: unos 115 px a 1024×768 (antes ~205), la página sin scroll, y a otros tamaños una escala razonable (más filas cuando hay menos ancho) */
const CABECERA=`
 PREFS.efectos=false;PREFS.bandejaDados=false;
 const h=caja(Q('header.bar')),W=Q('main.wrap'),w=caja(W),ancho=innerWidth,alto=innerHeight,tope=ancho>=1000?135:ancho>=900?170:215;
 ok('la cabecera ('+ancho+' px) mide '+Math.round(h.height)+' px (tope '+tope+')',h.height<=tope,JSON.stringify(h));
 ok('el cuero cobalto y latón del libro sigue (cubierta y lomo o cintas de páginas)',vis(Q('main.wrap>.cb-cuero'))&&(ancho<900?vis(Q('#cbpags')):vis(Q('.cb-lomo'))));
 /* 2026-12-11: ronda, turno, quién tiene el turno y los botones del turno ya no van en la cabecera de arriba sino en el libro (ver libro-combate-barra-ui) */
 ok('el turno se lee en la cabecera de «Turnos» del libro: nombre de quien tiene el turno a la vista',vis(Q('#cbquien'))&&Q('#cbquien').textContent==='Goblin jefe'&&caja(Q('#cbquien')).width>=60&&Q('.cb-banda').contains(Q('#cbquien')),JSON.stringify(caja(Q('#cbquien'))));
 ok('ronda y turno en esa cabecera; los botones del turno, dentro del libro y a la vista',Q('#cbronda').textContent==='Ronda 2 · Turno 2/5'&&['#prev','#next','#endbtn','#undo'].every(s=>vis(Q(s))&&Q('main.wrap').contains(Q(s))&&caja(Q(s)).right<=ancho+1),['#prev','#next','#endbtn','#undo'].map(s=>s+':'+JSON.stringify(caja(Q(s)))).join(' '));
 ok('la cabecera de arriba ya no lleva ronda, turno ni los botones del turno',!vis(Q('#round'))&&!vis(Q('#who'))&&['#prev','#next','#endbtn','#undo'].every(s=>!Q('header.bar').contains(Q(s))));
 ok('«Siguiente» y los botones miden 44 px',[...QA('.bar .nav .btn'),...QA('#cbacc .btn')].filter(vis).every(b=>caja(b).height>=43.5),'');
 ok('el libro empieza justo bajo la cabecera con sus cintas de mapas (≤ 60 px de aire)',w.top-h.bottom<=60,String(w.top-h.bottom));
 if(alto>=676&&ancho>=900)ok('la página no hace scroll (el libro cabe bajo la cabecera)',de.scrollHeight<=alto+1&&w.bottom<=alto+1,JSON.stringify([de.scrollHeight,alto,w.bottom]));
 ok('sin desbordamiento horizontal',de.scrollWidth<=ancho+1);
`;
for(const [w,h] of [[1024,768],[1440,900],[1920,1080],[1280,720],[923,900],[800,1000]])
  testNav(`libro del combate (cabecera) a ${w}×${h}: cabecera reducida, turno legible y página sin scroll`,{skip,timeout:300000},async()=>{
    await correr(pagina(CABECERA),w,h,{min:7});
  });

/* (2) Minimalista a 380 px o menos: la lupa de la barra fija se quita solo dentro del combate, no fuera de él */
const LUPA=`
 PREFS.efectos=false;PREFS.bandejaDados=false;
 const mini=de.dataset.view==='mini',lupa=()=>Q('.bar .nav [data-act="openbest"]'),ancho=innerWidth;
 ok('estamos a '+ancho+' px, '+(mini?'en la vista Minimalista':'en la vista completa'),ancho<=380&&(mini===(de.dataset.view==='mini')),String(ancho));
 ok(mini?'combate, Minimalista, ≤ 380 px: la lupa no está en la barra fija':'combate, vista completa, ≤ 380 px: la lupa sigue en la barra fija',mini?!vis(lupa()):vis(lupa())&&caja(lupa()).width>=43.5);
 ok(mini?'combate, Minimalista: «Siguiente» no queda apretado (≥ 80 px) al quitar la lupa':'combate, completa: «Siguiente» no queda apretado (≥ 80 px)',caja(Q('#next')).width>=80&&Q('#next').scrollWidth<=Q('#next').clientWidth+1,String(caja(Q('#next')).width));
 for(const h of ['#campana','#personajes','#compendio/clases']){
   location.hash=h;await cuando('en '+h+' ('+(mini?'Minimalista':'completa')+')',()=>de.dataset.page!=='combate'&&location.hash.startsWith(h.slice(0,6)));await frame();await frame();
   ok('fuera del combate ('+h+'), la lupa se mantiene a '+ancho+' px'+(mini?' también en Minimalista':''),!!lupa()&&vis(lupa())&&caja(lupa()).width>=40,lupa()?JSON.stringify(caja(lupa())):'sin lupa');}
 /* T4 (opción B): la portada no lleva cabecera (ni lupa): «Buscar en el compendio» es un renglón del catálogo, con la misma acción */
 location.hash='#inicio';await cuando('en #inicio ('+(mini?'Minimalista':'completa')+')',()=>de.dataset.page==='inicio');await frame();await frame();
 ok('en la portada ('+ancho+' px'+(mini?', Minimalista':'')+') no hay cabecera y el catálogo ofrece «Buscar» (openbest)',!vis(Q('header.bar'))&&catLibros().some(l=>l.id==='buscar'&&l.el&&l.el.act==='openbest'),lupa()?JSON.stringify(caja(lupa())):'sin lupa');
 location.hash='#combate';await cuando('vuelta al combate',()=>de.dataset.page==='combate');await frame();await frame();
 ok('al volver al combate, vuelve a quitarse solo en Minimalista',mini?!vis(lupa()):vis(lupa()));
`;
for(const [mini,w,h] of [[true,360,740],[false,360,740],[true,380,800]])
  testNav(`libro del combate: ${mini?'Minimalista':'vista completa'} a ${w} px: la lupa de la barra fija ${mini?'solo se quita dentro del combate':'se mantiene'}`,{skip,timeout:300000},async()=>{
    await correr(pagina(LUPA,{mini}),1000,1000,{min:8,iframe:[w,h]});
  });

/* (3) «Registro» no se ve en Minimalista hasta que tenga entradas: libro (cinta, paginador, teclado) y una columna (panel) */
const REGISTRO_LIBRO=`
 PREFS.efectos=false;PREFS.bandejaDados=false;
 const W=Q('main.wrap'),tabs=()=>QA('#cbpags [role=tab]').filter(vis).map(t=>t.dataset.p),pn=()=>Q('#cbpn').textContent;
 ok('Minimalista y el registro vacío: el libro es de dos páginas y no hay entradas',window.cbOn===true&&de.dataset.view==='mini'&&state.log.length===0);
 ok('la cinta «Registro» no se ve ni existe como cinta a la vista; quedan cinco',tabs().join()==='iniciativa,opciones,bandos,anadir,encuentros'&&Q('#cbp-registro').hidden&&!vis(Q('#cbp-registro')),tabs().join());
 ok('el paginador dice «página 1 de 5»',pn()==='página 1 de 5',pn());
 const vistos=[];for(let i=0;i<5;i++){Q('.cb-pie [data-d="1"]').click();vistos.push(W.dataset.cbpag);}
 ok('al pasar página con › no se cae en Registro (opciones, bandos, anadir, encuentros y se queda)',vistos.join()==='opciones,bandos,anadir,encuentros,encuentros'&&pn()==='página 5 de 5',vistos.join()+' '+pn());
 Q('#cbp-iniciativa').click();Q('#cbp-iniciativa').focus();kd(Q('#cbp-iniciativa'),'ArrowDown');
 ok('con el teclado, ↓ salta Registro y va a Opciones; ↑ desde Iniciativa da la vuelta a Encuentros',W.dataset.cbpag==='opciones'&&(kd(Q('#cbp-opciones'),'Home'),kd(document.activeElement,'ArrowUp'),W.dataset.cbpag==='encuentros'),W.dataset.cbpag);
 Q('#cbp-iniciativa').click();
 ok('cbIr(«registro») no hace nada mientras esté vacío',(cbIr('registro'),W.dataset.cbpag==='iniciativa'),W.dataset.cbpag);
 // primera entrada del registro: aparece la cinta y la página
 state.log.push({r:2,msg:'Goblin 1 recibe 4 de daño',round:false});render();
 await cuando('con una entrada, «Registro» aparece (seis cintas y «página 1 de 6»)',()=>tabs().join()==='iniciativa,registro,opciones,bandos,anadir,encuentros'&&pn()==='página 1 de 6',()=>tabs().join()+' '+pn());
 Q('#cbp-registro').click();
 ok('y se puede abrir: se ve su página con la entrada',W.dataset.cbpag==='registro'&&vis(Q('#log'))&&/Goblin 1 recibe 4/.test(Q('#log').textContent));
 // estando en Registro, vaciarlo (o cambiar a la vista completa y volver) no deja la página en blanco
 state.log.length=0;render();
 await cuando('si el registro se vacía estando en esa página, el libro pasa a Iniciativa (no se queda en blanco)',()=>W.dataset.cbpag==='iniciativa'&&tabs().length===5);
 // vista completa: Registro siempre
 Q('#view').value='';Q('#view').dispatchEvent(new Event('change',{bubbles:true}));
 await cuando('en la vista completa, «Registro» está siempre (seis cintas) aunque no tenga entradas',()=>de.dataset.view!=='mini'&&tabs().length===6&&pn()==='página 1 de 6',()=>tabs().join()+' '+pn());
 Q('#cbp-registro').click();
 ok('y su página no sale en blanco: dice que aquí aparecerá lo que pase',vis(Q('#log'))&&/Aquí aparecerá/.test(Q('#log').textContent));
 // de vuelta a Minimalista estando en Registro vacío: se pasa a Iniciativa
 Q('#view').value='mini';Q('#view').dispatchEvent(new Event('change',{bubbles:true}));
 await cuando('volver a Minimalista con Registro vacío abierto lleva a Iniciativa y quita la cinta',()=>de.dataset.view==='mini'&&W.dataset.cbpag==='iniciativa'&&tabs().length===5,()=>de.dataset.view+' '+W.dataset.cbpag+' '+tabs().length);
`;
const REGISTRO_COLUMNA=`
 PREFS.efectos=false;PREFS.bandejaDados=false;
 const lp=Q('.logpanel');
 ok('una columna, Minimalista, registro vacío: el panel «Registro» no se ve (ni en blanco)',window.cbOn===false&&de.dataset.view==='mini'&&!vis(lp)&&lp.hasAttribute('data-sinlog'),String(vis(lp)));
 state.log.push({r:2,msg:'Goblin 1 recibe 4 de daño',round:false});render();
 await cuando('con una entrada, el panel aparece y la lista dice lo que pasó',()=>vis(lp)&&!lp.hasAttribute('data-sinlog')&&/Goblin 1 recibe 4/.test(Q('#log').textContent));
 Q('#view').value='';Q('#view').dispatchEvent(new Event('change',{bubbles:true}));
 state.log.length=0;render();
 await frame();
 ok('en la vista completa el panel «Registro» se ve aunque esté vacío (solo Minimalista lo oculta)',de.dataset.view!=='mini'&&vis(lp));
`;
testNav('libro del combate: en Minimalista, «Registro» (cinta, página y paginador) no sale hasta que tenga entradas (1440 px)',{skip,timeout:300000},async()=>{
  await correr(pagina(REGISTRO_LIBRO,{st:ESTADO([]),mini:true}),1440,900,{min:9});
});
testNav('libro del combate: en Minimalista y a 800 px (libro compacto), «Registro» tampoco sale hasta que tenga entradas',{skip,timeout:300000},async()=>{
  await correr(pagina(REGISTRO_LIBRO,{st:ESTADO([]),mini:true}),800,1000,{min:9});
});
testNav('libro del combate: en Minimalista y en una columna (650 px), el panel «Registro» vacío no se ve',{skip,timeout:300000},async()=>{
  await correr(pagina(REGISTRO_COLUMNA,{st:ESTADO([]),mini:true}),650,1000,{min:4});
});

/* (4) «Después» y la ficha incrustada: solo en una columna (hasta 680 px); desde 681 px, dos columnas con la ficha a la vista junto a la lista */
const COLUMNA=`
 PREFS.efectos=false;PREFS.bandejaDados=false;
 const nx=Q('#list li.nextup'),sl=Q('#list li.sheetslot');
 ok('una columna (626 px): «Después» va tras la fila del turno y la ficha va incrustada justo detrás',window.cbOn===false&&!!nx&&Q('#list .row.cur').nextElementSibling===nx&&!!sl&&nx.nextElementSibling===sl&&sl.contains(Q('#curpanel'))&&vis(Q('#curpanel')));
 ok('«Después» lista a quien sigue',/Después/.test(nx.textContent)&&nx.querySelectorAll('.nn').length>=1,nx.textContent);
 ok('sin ids repetidos y sin desbordamiento',QA('#list [id],#curpanel [id]').length===new Set(QA('#list [id],#curpanel [id]').map(e=>e.id)).size&&de.scrollWidth<=innerWidth+1);
`;
const DOS_COLUMNAS=`
 PREFS.efectos=false;PREFS.bandejaDados=false;
 const sec=Q('#cbizq'),side=Q('main.wrap>.side'),cp=Q('#curpanel');
 ok('dos columnas a '+innerWidth+' px: es el libro',window.cbOn===true);
 ok('no hay «Después» ni hueco de ficha incrustada: la ficha del turno está en la página de la derecha, a la vista junto a la lista',!Q('#list li.nextup')&&!Q('#list li.sheetslot')&&side.contains(cp)&&vis(cp)&&caja(cp).top<innerHeight&&caja(cp).left>=caja(sec).right-1&&caja(cp).width>=230,JSON.stringify([caja(cp),caja(sec)]));
 ok('la lista y la ficha se ven a la vez (la fila del turno y el statblock, dentro de la ventana)',(()=>{const f=caja(Q('#list .row.cur')),s=caja(Q('#cursb .sb'));return f.top<innerHeight&&s.top<innerHeight&&s.left>=f.right-1;})());
`;
testNav('libro del combate: en una columna (626 px) «Después» y la ficha incrustada siguen donde estaban',{skip,timeout:300000},async()=>{
  await correr(pagina(COLUMNA),650,1000,{min:3});
});
for(const [w,h] of [[705,900],[800,1000]])
  testNav(`libro del combate: a ${w-24} px hay dos columnas y la ficha está a la vista junto a la lista (sin «Después» ni ficha incrustada)`,{skip,timeout:300000},async()=>{
    await correr(pagina(DOS_COLUMNAS),w,h,{min:3});
  });

/* la ficha del turno en el libro no va dentro de una caja: ni el panel ni el statblock llevan fondo, borde, sombra, relleno propio ni giro (tampoco en Limpio) */
const SIN_CAJA=`
 PREFS.efectos=false;PREFS.bandejaDados=false;
 const caja0=(t)=>{const p=Q('#curpanel'),s=Q('#cursb .sb');if(!p||!s){ok(t+': hay panel y statblock',false);return;}
  const f=e=>{const c=getComputedStyle(e);return {pad:[c.paddingTop,c.paddingRight,c.paddingBottom,c.paddingLeft].join(),bor:[c.borderTopWidth,c.borderRightWidth,c.borderBottomWidth,c.borderLeftWidth].join(),fondo:c.backgroundColor+'|'+c.backgroundImage,sombra:c.boxShadow,giro:c.transform,radio:c.borderRadius};};
  const a=f(p),b=f(s),sin=x=>x.pad==='0px,0px,0px,0px'&&x.bor==='0px,0px,0px,0px'&&x.fondo==='rgba(0, 0, 0, 0)|none'&&x.sombra==='none'&&x.giro==='none'&&x.radio==='0px';
  ok(t+': el panel de la ficha y el statblock van sin caja (sin fondo, borde, sombra, relleno ni giro)',vis(s)&&sin(a)&&sin(b),JSON.stringify([a,b]));};
 caja0('vista completa');
 de.dataset.skin='limpio';await wait(150);caja0('estilo Limpio');
 de.removeAttribute('data-skin');
`;
for(const [w,h,n] of [[650,1000,'una columna (626 px, ficha incrustada)'],[705,900,'libro compacto (681 px)'],[1464,900,'libro (1440 px)']])
  testNav(`libro del combate: la ficha del turno sin caja, ${n}`,{skip,timeout:300000},async()=>{
    await correr(pagina(SIN_CAJA),w,h,{min:3});
  });

/* (8) todo cambio entre libros lleva el efecto de libro (desde 900 px, con efectos y sin «menos movimiento»): la matriz de libros y los saltos con el combate de por medio */
const LIBROS=[['catalogo','#inicio'],['campana','#campana'],['lista','#personajes'],['compendio:criaturas','#criaturas'],['compendio:conjuros','#conjuros'],['compendio:referencia','#referencia'],['compendio:homebrew','#homebrew'],['cronica','#cronica'],['combate','#combate']];
const MATRIZ=`
 const LIBROS=${JSON.stringify(LIBROS)};
 for(const [k,h] of LIBROS)ok('libroDe(«'+h+'») es «'+k+'»',libroDe('http://x/'+h)===k,String(libroDe('http://x/'+h)));
 ok('los libros que no son libros no animan (la mesa, módulos, utilidades, la revisión)',['#mesa','#modulos','#utilidades','#revision','#cambios-jugadores'].every(h=>libroDe('http://x/'+h)===null));
 let n=0,mal=[];
 for(const [a] of LIBROS)for(const [b] of LIBROS){n++;const v=libroAnima(a,b);if(v!==(a!==b))mal.push(a+'→'+b+':'+v);}
 ok('con efectos y a 1440 px, TODA pareja de libros distintos se anima ('+n+' parejas; ninguna de ida y vuelta al mismo libro)',mal.length===0,mal.join(' '));
 PREFS.efectos=false;
 ok('con «Efectos» apagado, ninguna se anima (cambio en el acto)',LIBROS.every(([a])=>LIBROS.every(([b])=>!libroAnima(a,b))));
 PREFS.efectos=true;
 ok('con «Efectos» encendido vuelven a animarse',libroAnima('combate','campana')&&libroAnima('campana','combate')&&libroAnima('lista','cronica'));
 // saltos reales: se ven clones del efecto (.libro-clon, tapa, hoja, sombras y parpadeo) y no queda ninguno al acabar
 const capas=()=>document.querySelectorAll('.libro-clon,.libro-tapa,.libro-hoja,.libro-sombra,.libro-velo').length;
 const salto=async(h,quiere)=>{let vio=false;const o=setInterval(()=>{if(capas())vio=true;},10);const de0=location.hash;location.hash=h;
   for(let i=0;i<260;i++){await wait(10);if(capas())vio=true;}
   for(let i=0;i<400&&capas();i++)await wait(10);clearInterval(o);
   ok((quiere?'se anima: ':'en el acto: ')+de0+' → '+h+' (llegó a '+location.hash+')',vio===quiere&&capas()===0&&!libroTr,'vio='+vio+' capas='+capas());};
 for(const h of ['#campana','#cronica','#combate','#personajes','#criaturas','#combate','#inicio','#combate','#campana','#combate'])await salto(h,true);
 PREFS.efectos=false;
 for(const h of ['#campana','#combate'])await salto(h,false);
 PREFS.efectos=true;
`;
testNav('libros: todo cambio entre libros se anima (matriz de parejas y saltos con el combate), y no con «Efectos» apagado',{skip,timeout:300000},async()=>{
  await correr(pagina(MATRIZ),1464,900,{min:26});
});
const MATRIZ_CHICO=`
 PREFS.efectos=true;
 ok('por debajo de 900 px no hay cubierta común y el cambio entre libros es en el acto, también con el combate (881 px)',innerWidth<900&&!libroAnima('combate','campana')&&!libroAnima('campana','lista')&&!libroAnima('catalogo','combate'));
 const capas=()=>document.querySelectorAll('.libro-clon,.libro-tapa,.libro-hoja,.libro-sombra,.libro-velo').length;
 for(const h of ['#campana','#combate','#inicio']){let vio=false;const o=setInterval(()=>{if(capas())vio=true;},10);location.hash=h;for(let i=0;i<120;i++){await wait(10);if(capas())vio=true;}clearInterval(o);ok('en el acto: → '+h,!vio&&capas()===0&&!libroTr);}
`;
testNav('libros: por debajo de 900 px (sin cubierta común) el cambio entre libros es en el acto',{skip,timeout:300000},async()=>{
  await correr(pagina(MATRIZ_CHICO),905,900,{min:4});
});
