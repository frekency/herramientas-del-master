// Libro del combate, fase L5 (integración): el objeto «Mapa táctico» de la portada («Jugar en mesa» de antes, dentro de la cinta «Mesa del máster») abre el libro del combate con el efecto de
// libro de los demás (libroCambia desde el hashchange; libroDe('#combate') = 'combate', libroActual conoce main.wrap), con y sin combate en curso (uno o
// dos), la vuelta a la estantería («Inicio»), Atrás y Adelante, la píldora de la barra, el jugador (no lo ve) y la ventana de mesa (#mesa), que no cambia.
// Tiempo virtual (--virtual-time-budget): las animaciones no avanzan y el cambio se remata a los topes (LIBRO_TOPE), así que se espera por sondeo y se
// comprueba que, pase lo que pase, no queda ningún clon, parpadeo, libro oculto ni libroTr. A 390 px no hay efecto de libro: entra en el acto.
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

/* ---------- estático: dónde vive cada pieza de la integración ---------- */
test('libro del combate (L5): libroDe, libroTitulo y libroActual conocen el combate; la portada lo abre con el efecto de libro',()=>{
  const T=read('js/vistas/libro-transiciones.js'),E=read('js/vistas/portada-estanteria.js'),C=read('js/vistas/portada-catalogo.js');
  assert.match(T,/if\(a==='combate'\)return esJug\(\)\?null:'combate'/,'libroDe: #combate es un libro (null para el jugador, que no lo ve)');
  assert.match(T,/if\(k==='combate'\)return 'Combate'/,'libroTitulo: la tapa dice «Combate»');
  assert.match(E,/html\[data-base="cuero"\]\[data-page="combate"\] main\.wrap:not\(\[hidden\]\)/,'libroActual: main.wrap del combate, solo con el estilo de cuero');
  assert.match(C,/if\(l\.pantalla\)\{[^]*?libroAnima\(libroDe\(location\.href\),libroDe\(el\.getAttribute\('href'\)\|\|''\)\)\)catAbreLibro\(e,el\)/,'catAbre: el combate pasa por catAbreLibro cuando se anima el cambio de libro');
  assert.match(C,/<stop offset="0" stop-color="#2a4f8c"\/><stop offset="1" stop-color="#0e1f40"\/>/,'la tablilla del combate es de cuero cobalto (como la cubierta del libro)');
  assert.doesNotMatch(C+E+T,/grTransicion|grCirculoHTML|\.grtr/,'quedan restos del círculo arcano');
});

/* ---------- navegador ---------- */
const mk=(id,name,fac,init,hp)=>({id,name,factionId:fac,init,initBonus:1,hp,maxHp:hp,temp:0,ac:13,conds:[],notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0});
const FAC=[{id:'pj',name:'Jugadores',color:'#3d7bd9',pc:true},{id:'en',name:'Enemigos',color:'#d0453c',pc:false}];
const EV={lista:[],hecho:{},descartado:{},retorno:{},pend:[],reloj:{acum:0,corre:false,desde:0}};
const CR=[mk('a1','Lyra','pj',19,24),mk('a2','Goblin 1','en',17,7),mk('a3','Thorin','pj',15,38)];
const BASE={example:false,factions:FAC,creatures:CR,order:CR.map(c=>c.id),active:true,turnIdx:0,round:2,total:3,skipDead:true,tickDur:true,hpRoll:false,hpMode:'media',iniMode:'tirada',rotate:false,
  autoRecharge:true,adv:0,lastRoll:null,log:[],expanded:null,ev:EV};
const M2=mk('b1','Lobo 1','en',12,11);
const DORMIDO_ACTIVO={creatures:[M2],order:['b1'],active:true,turnIdx:0,round:4,total:1,log:[],summary:null,ev:EV,expanded:null};
const ESTADOS={
  sin:null,
  uno:BASE,
  dos:{...BASE,mapasTacticos:[{id:'m1',nombre:'Emboscada'},{id:'m2',nombre:'Los túneles'}],mapaFoco:'m1',mapasDormidos:{m2:DORMIDO_ACTIVO}}};

const head=v=>`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();${ESTADOS[v]?`localStorage.setItem('combat-tracker-v1',${JSON.stringify(JSON.stringify(ESTADOS[v]))});`:''}</script>`;

const flujo=(v,ancho)=>`<script>(async()=>{
const V=${JSON.stringify(v)},R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,x,d)=>R.c.push([n,!!x,d]);
const hasta=async(fn,n=400)=>{for(let i=0;i<n;i++){try{if(fn())return true;}catch(e){}await wait(15);}return false;};
const G=()=>document.getElementById('gr-estanteria'),q=s=>G().querySelector(s),ancho=()=>innerWidth>=900,H=document.documentElement;
const wrap=()=>document.querySelector('main.wrap'),restos=()=>document.querySelectorAll('.libro-clon,.libro-sombra,.libro-velo,.cat-clon').length;
const inicio=async()=>{location.hash='#inicio';await hasta(()=>H.dataset.page==='inicio'&&!document.getElementById('view-inicio').hidden);await wait(150);};
const abrir=()=>{catCambiaSec('mesa');catElige('pantalla',false);if(!ancho())catVer('libro');return q('#cat-der a.cat-abrir.cat-pantalla');};
const limpio=()=>!restos()&&!libroTr&&!grAbriendo&&!wrap().style.visibility&&!wrap().style.opacity;
const sinAcceso=()=>{const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}};
// lo que aparece en el documento mientras dura un efecto: clones del libro y los títulos de sus tapas
let vistos=0,tapas=[],partidos=[];
new MutationObserver(ms=>{for(const m of ms)for(const x of m.addedNodes){if(x.nodeType!==1)continue;
  if(x.matches('.libro-clon')){vistos++;partidos.push(x.classList.contains('wrap')?'wrap':x.id||x.className.split(' ')[0]);}
  const t=x.matches('.libro-tapa-tit')?x:x.querySelector&&x.querySelector('.libro-tapa-tit');if(t)tapas.push(t.textContent);}}).observe(document.body,{childList:true,subtree:true});
const nuevo=()=>{vistos=0;tapas=[];partidos=[];};
try{
  ${ACCESO_JS}await window.__acEsperar();sinAcceso();await wait(1200);sinAcceso();
  PREFS.bandejaDados=false;PREFS.efectos=false;await inicio();
  const cb=combateEnCurso();
  // (1) la entrada en la estantería: el objeto «Combate» con su dato, su botón, la tablilla cobalto y latón, la nota «Hoy» y la píldora
  const ab=abrir(),r=G().querySelector('#cat-izq .cat-renglon[data-cat-id="pantalla"]');
  ok('«Mapa táctico» es un enlace a #combate en la cinta de la Mesa del máster (antes «Jugar en mesa»)',!!r&&r.matches('a[href="#combate"]')&&r.querySelector('.cat-tit').textContent==='Mapa táctico'&&!/Jugar en mesa/.test(G().textContent)&&!!r.closest('#cat-izq'));
  const dato={sin:'iniciativa y turnos',uno:'ronda 2',dos:'2 combates'}[V],txt={sin:'Abrir el mapa táctico',uno:'Seguir el combate',dos:'Seguir el combate'}[V];
  ok('el dato del renglón y el botón dicen el estado ('+V+')',r.querySelector('.cat-dato').textContent===dato&&ab&&ab.textContent===txt&&cb.n===({sin:0,uno:1,dos:2}[V]),[r.querySelector('.cat-dato').textContent,ab&&ab.textContent,cb.n]);
  ok('la tablilla del combate es de cuero cobalto y latón, como la cubierta del libro',/#2a4f8c/.test(q('#cat-der .cat-o-combate svg #catMadera').innerHTML)&&/#c9a54e/.test(q('#cat-der .cat-o-combate svg').innerHTML));
  {const hoy=G().querySelector('.cat-hoy'),sello=hoy&&hoy.querySelector('a.cat-sello[href="#combate"]'),pil=document.getElementById('nav-cbpill');
   if(V==='sin')ok('sin combate: ni nota «Hoy» de combate ni píldora',!sello&&pil.hidden);
   else ok('con combate en curso: la nota «Hoy» lleva a #combate y la píldora de la barra se ve',!!sello&&/Seguir el combate/.test(sello.textContent)&&(V==='uno'?/ronda 2/:/2 combates en curso/).test(sello.textContent)&&!pil.hidden&&pil.dataset.act==='gocombate',sello&&sello.textContent);}
  // (2) sin efectos: entra en el acto, sin capas; «Inicio» vuelve a la estantería; Atrás y Adelante
  ab.click();
  ok('sin efectos: #combate en el acto y sin capas',location.hash==='#combate'&&!restos()&&!grAbriendo&&!libroTr);
  await hasta(()=>H.dataset.page==='combate'&&!wrap().hidden&&window.cbOn===ancho());
  ok('se ve el libro del combate (cbOn desde 900 px) y la estantería queda oculta',H.dataset.page==='combate'&&!wrap().hidden&&window.cbOn===ancho()&&document.getElementById('view-inicio').hidden,[window.cbOn,H.dataset.page]);
  ok('en el combate la píldora de la barra se oculta (ya se está en él)',document.getElementById('nav-cbpill').hidden);
  (document.getElementById('grbar-est')||document.querySelector('a[href="#inicio"]')).click();
  await hasta(()=>H.dataset.page==='inicio'&&!document.getElementById('view-inicio').hidden);
  ok('«Inicio» cierra el libro y vuelve a la estantería, con la Mesa y el combate donde estaban',location.hash==='#inicio'&&wrap().hidden&&!G().hidden&&!!q('#cat-izq .cat-renglon[data-cat-id="pantalla"][aria-current]'),[location.hash]);
  ok('con la estantería a la vista, la píldora refleja el combate en curso',document.getElementById('nav-cbpill').hidden===(V==='sin'));
  history.back();await hasta(()=>location.hash==='#combate'&&H.dataset.page==='combate'&&!wrap().hidden);
  ok('Atrás vuelve al combate',location.hash==='#combate'&&!wrap().hidden&&!restos(),location.hash);
  history.forward();await hasta(()=>location.hash==='#inicio'&&H.dataset.page==='inicio');
  ok('Adelante vuelve a la estantería',location.hash==='#inicio'&&wrap().hidden&&!restos(),location.hash);
  // (3) con efectos: desde 900 px, el libro de la portada se cierra (tapa «Catálogo») y se abre el del combate; a menos, en el acto. Se espera por sondeo
  delete PREFS.efectos;nuevo();
  {const b=abrir();b.click();
   ok('con efectos: #combate y, desde 900 px, un solo cambio de libro en marcha (grAbriendo)',location.hash==='#combate'&&grAbriendo===ancho()&&!document.querySelector('.cat-clon')&&!document.querySelector('.grtr'));
   b.click();   // un segundo clic mientras dura no navega otra vez (mismo enlace) ni parte el libro dos veces
   const t=await hasta(()=>limpio()&&H.dataset.page==='combate'&&!wrap().hidden,600);
   ok('al acabar el efecto (o su tope) se ve el combate y no queda ningún clon, parpadeo, libro oculto ni libroTr',t&&limpio(),[restos(),!!libroTr,grAbriendo,wrap().style.visibility]);
   if(ancho())ok('el libro de la portada se partió y se cerró con su tapa «Catálogo»; no se partió dos veces (izquierda, hoja y tapa)',vistos===3&&tapas.includes('Catálogo'),[vistos,tapas,partidos]);
   else ok('a 390 px no hay efecto de libro: ningún clon',vistos===0);}
  // (4) abrir el libro del combate (libroAbre: la mitad de apertura del efecto): clones de main.wrap con su cubierta y la tapa «Combate»
  if(ancho()){
   nuevo();libroAbre();
   ok('libroAbre parte main.wrap en clones (con su cubierta de cuero) y la tapa dice «Combate»',await hasta(()=>tapas.includes('Combate')&&partidos.includes('wrap')),[tapas,partidos]);
   ok('mientras se abre, el libro de verdad está oculto sin moverse',wrap().style.visibility==='hidden'&&wrap().getBoundingClientRect().width>600);
   ok('los clones del combate llevan su cubierta cobalto (.cb-cuero) y las cintas de mapas',!!document.querySelector('.libro-izq.wrap .cb-cuero')&&!!document.querySelector('.libro-hoja.wrap .mtbar'));
   ok('al acabar (o a su tope) queda el libro a la vista y limpio',await hasta(limpio,600)&&!wrap().hidden);
   // (5) cerrar el libro del combate con efecto: «Inicio» lo cierra con la tapa «Combate» y deja la estantería
   nuevo();(document.getElementById('grbar-est')||document.querySelector('a[href="#inicio"]')).click();
   ok('«Inicio» cierra el libro del combate: sus clones y la tapa «Combate»',await hasta(()=>tapas.includes('Combate')&&partidos.includes('wrap')),[tapas,partidos]);
   ok('tras el cierre (o su tope) se ve la estantería y no queda nada',await hasta(()=>limpio()&&H.dataset.page==='inicio'&&wrap().hidden,600)&&location.hash==='#inicio'&&!G().hidden);
   // Atrás durante el efecto lo corta y pinta el destino
   {const b=abrir();b.click();await hasta(()=>!!libroTr&&restos()>0);history.back();
    ok('Atrás en pleno efecto lo corta: sin clones y en la estantería',await hasta(()=>location.hash==='#inicio'&&limpio()&&H.dataset.page==='inicio',300),[location.hash,restos(),!!libroTr]);}
   await hasta(()=>!grAbriendo,300);
  }
  // (6) el camino corto: la nota «Hoy» y la píldora (si hay combate) abren el mismo libro; la ventana de mesa no cambia
  await inicio();
  if(V!=='sin'){
   nuevo();document.getElementById('nav-cbpill').click();
   ok('la píldora de la barra lleva a #combate',await hasta(()=>location.hash==='#combate'),location.hash);
   await hasta(()=>limpio()&&H.dataset.page==='combate'&&!wrap().hidden,600);
   ok('tras la píldora: el combate a la vista y limpio',limpio()&&H.dataset.page==='combate'&&!wrap().hidden);
   await inicio();nuevo();G().querySelector('.cat-hoy a.cat-sello').click();
   await hasta(()=>limpio()&&H.dataset.page==='combate'&&!wrap().hidden,600);
   ok('«Seguir el combate» de la nota «Hoy» abre el combate y no deja nada',location.hash==='#combate'&&limpio()&&H.dataset.page==='combate');
   await inicio();
  }
  // la paleta Ctrl+K («Ir a Combate») navega a #combate y entra por el mismo camino
  nuevo();document.querySelector('.bar [data-act="openpal"]').click();
  {const pq=document.getElementById('pal-q');pq.value='combate';pq.dispatchEvent(new Event('input',{bubbles:true}));
   const fila=()=>[...document.querySelectorAll('#pal-list li')].find(li=>li.querySelector('.pal-nm').textContent==='Combate'&&/Ir a/.test(li.querySelector('.pal-tag').textContent));
   ok('la paleta ofrece «Ir a Combate»',await hasta(fila));
   fila().click();
   ok('«Ir a Combate» de la paleta abre el libro del combate y no deja nada',await hasta(()=>location.hash==='#combate'&&limpio()&&H.dataset.page==='combate'&&!wrap().hidden,600)&&document.getElementById('palmodal').hidden);
   await inicio();}
  nuevo();catCambiaSec('mesa');catElige('ventana',false);q('#cat-der a.cat-abrir[href="#mesa"]').click();
  await wait(300);
  ok('«Pantalla del máster» (la ventana de mesa) no cambia: #mesa en el acto, sin efecto de libro',location.hash==='#mesa'&&vistos===0&&!grAbriendo&&!libroTr&&!restos());
  await inicio();
  // (7) el jugador no ve el combate: ni entrada, ni nota, ni píldora, ni efecto si escribe #combate
  if(V==='uno'){
   Store.campaigns.setRol(Store.campaigns.active(),'jugador');renderHome();await inicio();nuevo();
   catCambiaSec('mesa');
   ok('el jugador no tiene el renglón «Combate» ni «Seguir el combate» en la estantería',!G().querySelector('[data-cat-id="pantalla"]')&&!G().querySelector('a[href="#combate"]')&&!/Seguir el combate/.test(G().textContent));
   ok('el jugador no ve la píldora del combate',document.getElementById('nav-cbpill').hidden);
   ok('libroDe(#combate) es null para el jugador (no es un libro que anime)',libroDe('#combate')===null&&libroDe('#inicio')==='catalogo');
   location.hash='#combate';
   ok('si escribe #combate, vuelve a la estantería sin efecto de libro',await hasta(()=>location.hash==='#inicio'&&H.dataset.page==='inicio')&&vistos===0&&!restos()&&!libroTr);
   Store.campaigns.setRol(Store.campaigns.active(),'master');renderHome();
  }
}catch(e){__err.push('flujo: '+e+' '+String(e.stack).slice(0,300));}
R.err=window.__err;const p=document.createElement('pre');p.id='__res';p.textContent=JSON.stringify(R);document.body.append(p);})();</script>`;

function corre(v,ancho,minimo){
  return async()=>{
    const nombre='__apertura-'+v+'-'+ancho+'.html';
    const srv=http.createServer((q,r)=>{
      const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
      if(u==='/'+nombre){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head(v),flujo(v,ancho)));}
      const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
      if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
      try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
    });
    await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
    const port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-apertura-'));
    try{
      const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--hide-scrollbars',
        `--user-data-dir=${prof}`,`--window-size=${ancho},900`,'--virtual-time-budget=120000','--dump-dom',`http://127.0.0.1:${port}/${nombre}#inicio`],{maxBuffer:64<<20,timeout:170000},(e,out)=>e&&!out?ko(e):ok(out)));
      const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
      assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
      const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
      assert.deepEqual(R.err,[],'errores de JavaScript');
      assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]+(c[2]!==undefined?' → '+JSON.stringify(c[2]):'')),[],'comprobaciones que fallan');
      assert.ok(R.c.length>=minimo,'el flujo se quedó a medias ('+R.c.length+')');
    }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
  };
}
const skip=!BROWSER&&'no hay Edge ni Chrome';
testNav('«Jugar en mesa» abre el libro del combate (sin combate en curso, 1280 px)',{skip,timeout:200000},corre('sin',1280,24));
testNav('«Jugar en mesa» abre el libro del combate (un combate en curso, 1280 px; y el jugador no lo ve)',{skip,timeout:200000},corre('uno',1280,31));
testNav('«Jugar en mesa» abre el libro del combate (dos combates en curso, 1280 px)',{skip,timeout:200000},corre('dos',1280,27));
testNav('«Jugar en mesa» abre el combate en el acto a 390 px (sin efecto de libro)',{skip,timeout:200000},corre('uno',390,24));
