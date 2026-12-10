// Libro del combate (fase L, tandas L1–L3: css/libro-combate.css y el bloque «libro del combate» de js/vistas/combate-render.js), en el navegador:
// desde 900 px, con el estilo de cuero, el combate es un libro de alto fijo con la banda de turnos sobre las dos páginas, la lista con su propio
// desplazamiento (el turno se busca dentro de ella), «+ Criatura», las cintas de páginas por el borde derecho (teclado en captura) con su
// paginador y las páginas finales (Registro, Opciones, Bandos, Añadir criatura, Encuentros), que son los MISMOS nodos de siempre en otro sitio.
// Bajo 900 px todo sigue como antes. Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, los tests se saltan.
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

/* ---------- estático: piezas del libro en index.html y en el CSS ---------- */
test('libro del combate: estructura de la página (cintas de páginas, paginador, banda y páginas finales)',()=>{
  const H=read('index.html'),C=read('css/libro-combate.css');
  const main=H.slice(H.indexOf('<main class="wrap">'),H.indexOf('</main>'));
  assert.ok(main.includes('<section id="cbizq"'),'la página izquierda es la section #cbizq');
  assert.ok(/<div class="cb-scroll" id="cbscroll">/.test(main),'la lista va dentro de .cb-scroll (su desplazamiento en el libro)');
  assert.ok(/<div class="cb-banda">[^]*?id="rail"[^]*?id="fsum"[^]*?<\/div><\/div>/.test(main),'la banda de turnos lleva #rail y #fsum');
  assert.ok(/data-act="addquick"/.test(main),'falta «+ Criatura» en la lista');
  const tabs=[...main.matchAll(/<button type="button" role="tab" class="cb-pag" id="cbp-(\w+)" data-act="cbpag" data-p="\1" aria-selected="(true|false)" aria-controls="cbizq" tabindex="(0|-1)">/g)].map(m=>m[1]);
  assert.deepEqual(tabs,['iniciativa','registro','opciones','bandos','anadir','encuentros'],'las seis cintas de páginas, en el orden de la maqueta');
  assert.ok(/id="cbpags" role="tablist" aria-label="Páginas del libro" aria-orientation="vertical"/.test(main),'el tablist de las páginas');
  for(const k of ['registro','opciones','bandos','anadir','encuentros'])assert.ok(main.includes(`data-cbp="${k}"`),'falta el panel de la página '+k);
  assert.ok(/data-act="cbpaso" data-d="-1"[^]*?id="cbpn"[^]*?data-act="cbpaso" data-d="1"/.test(main),'falta el paginador');
  // fuera del libro, los envoltorios no cuentan y las piezas del libro no se ven
  assert.ok(/\.cb-cuero,\.cb-cantonera,\.cb-lomo,\.cb-solo\{display:none\}/.test(C)&&/\.cb-banda,\.cb-scroll\{display:contents\}/.test(C),'fuera del libro: .cb-solo oculto y envoltorios con display:contents');
  assert.ok(/@container cbpag/.test(C)&&/container:cbpag\/inline-size/.test(C),'las filas se adaptan al ancho de la página (container queries)');
  assert.doesNotMatch(C,/max-width:980px|min-width:1181px/,'quedan las soluciones provisionales de L1');
});

const mk=(id,name,fac,init,hp,conds=[])=>({id,name,factionId:fac,init,initBonus:1,hp,maxHp:hp,temp:0,ac:13,conds,notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0});
const FAC=[{id:'pj',name:'Jugadores',color:'#3d7bd9',pc:true},{id:'al',name:'Aliados',color:'#3fa266',pc:false},{id:'en',name:'Enemigos',color:'#d0453c',pc:false}];
const EV={lista:[],hecho:{},descartado:{},retorno:{},pend:[],reloj:{acum:0,corre:false,desde:0}};
const CR=[mk('a1','Lyra','pj',19,24),mk('a2','Goblin jefe','en',17,21,[{key:'envenenado',rounds:2}]),mk('a3','Thorin Escudo de Roble','pj',15,38),mk('a4','Goblin 1','en',14,7),mk('a5','Mastín','al',13,11),
  mk('a6','Goblin 2','en',12,7),mk('a7','Sera','pj',10,18),mk('a8','Orco','en',8,15),mk('a9','Goblin 3','en',5,0)];
/* sin rotar la lista: el turno va bajando y hay que buscarlo dentro de la página */
const NUEVE={example:false,factions:FAC,creatures:CR,order:CR.map(c=>c.id),active:true,turnIdx:0,round:2,total:9,skipDead:true,tickDur:true,hpRoll:false,hpMode:'media',iniMode:'tirada',rotate:false,
  autoRecharge:true,adv:0,lastRoll:null,log:[{r:2,msg:'Goblin 1 recibe 4 de daño',round:false}],expanded:null,ev:EV,
  mapasTacticos:[{id:'m1',nombre:'Emboscada'},{id:'m2',nombre:'Los túneles'}],mapaFoco:'m1',
  mapasDormidos:{m2:{creatures:[],order:[],active:false,turnIdx:0,round:1,total:0,log:[],summary:null,ev:EV,expanded:null}}};

const head=st=>`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();localStorage.setItem('combat-tracker-v1',${JSON.stringify(JSON.stringify(st))});location.hash='#combate';</script>`;
const COMUN=`const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n,!!v,x]),Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)],
 kd=(el,k)=>el.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true})),
 hasta=async fn=>{for(let i=0;i<400;i++){try{if(fn())return true;}catch(e){}await wait(15);}return false;},
 cuando=async(n,fn,dx)=>{const v=await hasta(fn);ok(n,v,v?'':(()=>{try{return dx?dx():'';}catch(e){return 'dx: '+e;}})());return v;},
 caja=e=>e.getBoundingClientRect(),
 dentro=(e,c)=>{const a=caja(e),b=caja(c);return a.top>=b.top-1&&a.bottom<=b.bottom+1&&a.left>=b.left-1&&a.right<=b.right+1;},
 asoma=(e,c)=>{const a=caja(e),b=caja(c);return a.top>=b.top-1&&a.top<b.bottom-8&&a.left>=b.left-1&&a.right<=b.right+1;};   // empieza a la vista (un registro largo sigue con el desplazamiento)`;
const flujo=cuerpo=>`<script>(async()=>{${COMUN}
try{${ACCESO_JS}await window.__acEsperar();
 await cuando('el combate se pinta',()=>document.documentElement.dataset.page==='combate'&&QA('#list .row').length===9);
${cuerpo}
}catch(e){__err.push('flujo: '+e+' '+String(e.stack).slice(0,300));}
R.err=__err;const p=document.createElement('pre');p.id='__res';p.textContent=JSON.stringify(R);document.body.append(p);})();</script>`;

const LIBRO=`
 const W=Q('main.wrap'),sec=Q('#cbizq'),side=Q('main.wrap>.side'),sc=Q('#cbscroll');
 ok('es el libro (cbOn)',window.cbOn===true);
 ok('sin desbordamiento horizontal',document.documentElement.scrollWidth<=innerWidth+1,document.documentElement.scrollWidth+' '+innerWidth);
 // alto fijo y desplazamiento por página
 ok('el pliego cabe bajo la cabecera (o mide el mínimo de 480 px)',Math.round(caja(W).height)===480||caja(W).bottom<=innerHeight+1,caja(W).bottom+' '+innerHeight);
 ok('la lista se desplaza dentro de la página izquierda',getComputedStyle(sc).overflowY==='auto'&&sc.scrollHeight>sc.clientHeight);
 ok('la página derecha tiene su propio desplazamiento',getComputedStyle(side).overflowY==='auto');
 // banda de turnos sobre las dos páginas
 const banda=Q('main.wrap>.cb-banda');
 ok('la banda de turnos es hija de main.wrap y cubre las dos páginas',!!banda&&caja(banda).left<=caja(sec).left+1&&caja(banda).right>=caja(side).right-1&&caja(banda).bottom<=caja(sec).top+1);
 ok('fichas de turno de 44 px',QA('#rail .tok').length===9&&QA('#rail .tok').every(t=>caja(t).width>=43.5&&caja(t).height>=43.5));
 ok('contadores por bando en la banda',banda.contains(Q('#fsum'))&&QA('#fsum .fsum').length===3);
 // filas: sin desbordar a lo ancho de la página
 ok('las filas no se salen de la página',QA('#list .rmain').every(r=>r.scrollWidth<=r.clientWidth+1&&[...r.children].every(x=>caja(x).right<=caja(r).right+1)));
 // el turno se busca dentro de la página al pasar turno (sin rotar, baja por la lista)
 const vis=()=>{const c=Q('#list .row.cur');return !!c&&dentro(c,sc);};
 for(let i=0;i<8;i++){next();await cuando('turno '+(i+2)+' a la vista dentro de la página',vis,()=>JSON.stringify([state.turnIdx,sc.scrollTop,caja(Q('#list .row.cur')).top,caja(sc).top,caja(sc).bottom]));}
 ok('pasar turno no mueve la ventana más allá del libro',caja(W).top>-1||scrollY<=innerHeight);
 // «+ Criatura»: página «Añadir criatura» con el foco en el nombre
 const mas=Q('[data-act=addquick]');
 ok('«+ Criatura» de 44 px',caja(mas).height>=43.5&&caja(mas).width>=43.5);
 mas.click();
 await cuando('«+ Criatura» abre la página «Añadir criatura» y enfoca el nombre',()=>W.dataset.cbpag==='anadir'&&document.activeElement===Q('#a-name')&&dentro(Q('#a-name'),sc));
 ok('el formulario es el de siempre (mismo nodo, en la página izquierda)',sec.contains(Q('#addform'))&&Q('#addform').dataset.cbp==='anadir');
 // cintas de páginas: teclado en captura (las flechas no pasan el turno) y tabindex en roving
 const t0=state.turnIdx,r0=state.round,tabs=QA('#cbpags [role=tab]');
 ok('cintas de páginas de 44 px y a la vista',tabs.length===6&&tabs.every(t=>caja(t).height>=43.5&&caja(t).right<=innerWidth+1));
 Q('#cbp-iniciativa').click();Q('#cbp-iniciativa').focus();kd(Q('#cbp-iniciativa'),'ArrowDown');
 ok('↓ pasa a Registro con el foco',W.dataset.cbpag==='registro'&&document.activeElement===Q('#cbp-registro')&&Q('#cbp-registro').tabIndex===0&&Q('#cbp-iniciativa').tabIndex===-1);
 kd(document.activeElement,'End');ok('Fin → Encuentros',W.dataset.cbpag==='encuentros'&&document.activeElement===Q('#cbp-encuentros'));
 kd(document.activeElement,'Home');ok('Inicio → Iniciativa',W.dataset.cbpag==='iniciativa'&&document.activeElement===Q('#cbp-iniciativa'));
 kd(document.activeElement,'ArrowUp');ok('↑ en la primera da la vuelta',W.dataset.cbpag==='encuentros');
 ok('las flechas de las cintas no pasan el turno',state.turnIdx===t0&&state.round===r0);
 ok('la página izquierda es el tabpanel de la cinta elegida',sec.getAttribute('role')==='tabpanel'&&sec.getAttribute('aria-labelledby')==='cbp-encuentros');
 // paginador y páginas finales: cada panel en su página, a la vista; la ficha de la derecha no cambia
 Q('#cbp-iniciativa').click();Q('.cb-pie [data-d="1"]').click();
 ok('paginador: «siguiente» → página 2 de 6',W.dataset.cbpag==='registro'&&Q('#cbpn').textContent==='página 2 de 6'&&Q('#cbtit').textContent==='Registro');
 for(const [k,s] of [['registro','#log'],['opciones','#o-skip'],['bandos','#flist'],['anadir','#a-name'],['encuentros','#enc-name']]){
   Q('#cbp-'+k).click();ok('página '+k+': '+s+' a la vista en la página izquierda',Q(s).checkVisibility()&&asoma(Q(s),Q('#cbscroll'))&&!Q('#list').checkVisibility(),JSON.stringify([caja(Q(s)),caja(Q('#cbscroll'))]));
   ok('página '+k+': la ficha del turno sigue en la derecha',Q('#curpanel').checkVisibility()&&side.contains(Q('#curpanel')));}
 Q('.cb-pie [data-d="1"]').click();ok('paginador: en la última no pasa de página',W.dataset.cbpag==='encuentros'&&Q('.cb-pie [data-d="1"]').getAttribute('aria-disabled')==='true');
 Q('#rail .tok').click();ok('una ficha de turno vuelve a la página de Iniciativa',W.dataset.cbpag==='iniciativa');
 // el botón «Historial» no pisa el libro
 {const f=caja(Q('#histfab')),w=caja(W);ok('«Historial» no pisa el libro',f.right<=w.left||f.left>=w.right||f.bottom<=w.top||f.top>=w.bottom,JSON.stringify([f,w]));}
 // atajos de turno y foco al repintar
 document.activeElement.blur();const t1=state.turnIdx;document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));
 await cuando('→ sigue pasando el turno',()=>state.turnIdx!==t1);
`;
const SIN_LIBRO=`
 const W=Q('main.wrap'),side=Q('main.wrap>.side');
 ok('no es el libro (cbOn falso)',window.cbOn===false);
 ok('sin cintas de páginas, paginador, cabecera de página ni «+ Criatura»',[Q('#cbpags'),Q('.cb-pie'),Q('.cb-cab'),Q('[data-act=addquick]')].every(e=>!e.checkVisibility()));
 ok('los paneles siguen en la columna de la derecha, en su orden',['#addform','#encpanel','[data-cbp=bandos]','[data-cbp=opciones]','.logpanel'].every(s=>side.contains(Q(s)))&&Q('#addform').compareDocumentPosition(Q('.logpanel'))&Node.DOCUMENT_POSITION_FOLLOWING);
 ok('la banda no cuenta (display:contents) y #fsum sigue sobre la lista',getComputedStyle(Q('.cb-banda')).display==='contents'&&Q('#fsum').compareDocumentPosition(Q('#list'))&Node.DOCUMENT_POSITION_FOLLOWING);
 ok('#endsum sigue en la lista',Q('#cbizq').contains(Q('#endsum')));
 ok('la página no tiene alto fijo',getComputedStyle(Q('#cbscroll')).display==='contents'&&W.scrollHeight<=W.clientHeight+1);
`;
const pagina=(st,cuerpo)=>paginaTest(head(st),flujo(cuerpo));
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
async function correr(html,ancho,alto,{min=10}={}){
  const srv=await serve({'/__l.html':html}),prof=mkdtempSync(path.join(os.tmpdir(),'hdm-cb-'));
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
for(const [w,h] of [[1440,900],[1024,768]])
  testNav(`libro del combate a ${w}×${h}: pliego de alto fijo, banda, turno a la vista, «+ Criatura», cintas de páginas y páginas finales`,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:300000},async()=>{
    await correr(pagina(NUEVE,LIBRO),w,h,{min:40});
  });
testNav('libro del combate: bajo 900 px el combate sigue como antes',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:300000},async()=>{
  await correr(pagina(NUEVE,SIN_LIBRO),800,900,{min:6});
});
