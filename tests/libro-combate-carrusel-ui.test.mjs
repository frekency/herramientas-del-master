// Libro del combate, tira de turnos (#rail) como carrusel (encargo del Sr. Soto, 2026-12-11): los círculos de iniciativa van centrados; si no caben salen dos
// flechas (botones reales «Anteriores» y «Siguientes») que desplazan la tira y se deshabilitan en los extremos; la criatura con el turno queda siempre a la vista
// al pasar turno; con pocas criaturas no hay flechas. Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, los tests de navegador se saltan.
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
test('tira de turnos: el carrusel (flechas, centrado y desplazamiento al turno) está en el HTML, el JS y el CSS',()=>{
  const H=read('index.html'),I=read('js/vistas/combate-iniciativa.js'),A=read('js/vistas/combate-acciones.js'),R=read('js/vistas/combate-render.js'),C=read('css/libro-combate.css');
  assert.match(H,/<div class="rail" id="rail" role="group" aria-label="Orden de iniciativa" hidden><\/div>/,'la tira conserva su rol accesible (grupo con nombre)');
  assert.match(I,/aria-label="\$\{lbl\}"/,'las flechas llevan aria-label');
  assert.ok(I.includes("fl(-1,'Anteriores'")&&I.includes("fl(1,'Siguientes'"),'flechas «Anteriores» y «Siguientes»');
  assert.match(I,/new ResizeObserver\(\(\)=>\{if\(railRaf\)return;railRaf=requestAnimationFrame/,'el ResizeObserver solo avisa: se reacciona en el siguiente fotograma');
  assert.match(I,/const w=r\.clientWidth\+'x'\+r\.clientHeight;if\(w===railAncho\)return;/,'y solo si el tamaño de la tira cambió (el ancho o el alto, que cambia con el tamaño escalonado)');
  assert.match(I,/r\.classList\.toggle\('crece',!!cur&&cambia&&railSuave\(\)\)/,'la animación de crecer solo se pide al cambiar de turno, con «Efectos» y sin «menos movimiento»');
  assert.match(C,/\{--rail-d:44px;--rail-k:1\.25;/,'tamaño base de 44 px y la criatura del turno a 1,25×');
  assert.match(C,/@media \(min-width:1280px\) and \(min-height:760px\)\{[^}]*#rail:not\(\[hidden\]\)\{--rail-d:56px/,'con ≥1280×760, círculos de 56 px');
  assert.match(C,/@media \(min-width:1600px\) and \(min-height:900px\)\{[^}]*#rail:not\(\[hidden\]\)\{--rail-d:68px/,'con ≥1600×900, círculos de 68 px');
  assert.match(C,/#rail \.tok\.cur\{z-index:1;transform:scale\(var\(--rail-k\)\)/,'el círculo del turno se agranda con transform (no mueve a los demás)');
  assert.match(C,/@media \(prefers-reduced-motion:no-preference\)\{[^}]*#rail\.crece \.tok\.cur\{animation:railCrece/,'la animación respeta «menos movimiento»');
  assert.match(A,/case 'railpaso':railPaso\(b\);break;/,'la acción de las flechas');
  assert.match(R,/railPinta\(r,s\)/,'render() pinta la tira con railPinta');
  assert.match(C,/#rail:not\(\[hidden\]\)\{--rail-d:44px;--rail-k:1\.25;--rail-ov:4px;flex:1 1 auto;display:flex;align-items:center;justify-content:center/,'la tira va centrada');
  assert.match(C,/#rail \.rail-fl\[aria-disabled="true"\]\{opacity:\.4/,'una flecha en el extremo se ve deshabilitada');
});

/* ---------- navegador ---------- */
const mk=(id,name,fac,init,hp)=>({id,name,factionId:fac,init,initBonus:1,hp,maxHp:hp,temp:0,ac:13,conds:[],notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0});
const FAC=[{id:'pj',name:'Jugadores',color:'#3d7bd9',pc:true},{id:'al',name:'Aliados',color:'#3fa266',pc:false},{id:'en',name:'Enemigos',color:'#d0453c',pc:false}];
const EV={lista:[],hecho:{},descartado:{},retorno:{},pend:[],reloj:{acum:0,corre:false,desde:0}};
const N=14,CR=Array.from({length:N},(_,i)=>mk('c'+i,(i%3===0?'Héroe ':i%3===1?'Goblin ':'Mastín ')+(i+1),['pj','en','al'][i%3],30-i,10+i));
const ESTADO=()=>({example:false,factions:FAC,creatures:CR,order:CR.map(c=>c.id),active:true,turnIdx:0,round:1,total:N,skipDead:true,tickDur:true,hpRoll:false,hpMode:'media',iniMode:'tirada',rotate:false,
  autoRecharge:true,adv:0,lastRoll:null,log:[],expanded:null,ev:EV,mapasTacticos:[{id:'m1',nombre:'Emboscada'}],mapaFoco:'m1',mapasDormidos:{}});

const head=st=>`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();localStorage.setItem('combat-tracker-v1',${JSON.stringify(JSON.stringify(st))});location.hash='#combate';</script>`;
const COMUN=`const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n,!!v,x]),Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)],
 hasta=async fn=>{for(let i=0;i<400;i++){try{if(fn())return true;}catch(e){}await wait(15);}return false;},
 cuando=async(n,fn,dx)=>{const v=await hasta(fn);ok(n,v,v?'':(()=>{try{return dx?dx():'';}catch(e){return 'dx: '+e;}})());return v;},
 frame=async()=>{let f=false;requestAnimationFrame(()=>requestAnimationFrame(()=>{f=true;}));for(let i=0;i<3000&&!f;i++)await fetch('/__acwait').catch(()=>{});},
 caja=e=>e.getBoundingClientRect(),vis=e=>!!e&&e.checkVisibility(),de=document.documentElement;`;
const flujo=(cuerpo,n)=>`<script>(async()=>{${COMUN}
try{${ACCESO_JS}await window.__acEsperar();
 await cuando('el combate se pinta',()=>document.documentElement.dataset.page==='combate'&&QA('#list .row').length===${n});
 await frame();await frame();
${cuerpo}
}catch(e){__err.push('flujo: '+e+' '+String(e.stack).slice(0,300));}
R.err=__err;const p=document.createElement('pre');p.id='__res';p.textContent=JSON.stringify(R);document.body.append(p);})();</script>`;
const pagina=cuerpo=>paginaTest(head(ESTADO()),flujo(cuerpo,N));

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
/* la ventana del navegador sin cabeza mide 24 px más de ancho y 92 de alto que la zona útil; bajo ~500 px no baja: iframe */
const ANFITRION=(w,h)=>`<body style="margin:0"><iframe id="f" src="/__m.html" style="width:${w}px;height:${h}px;border:0"></iframe><script>(async()=>{for(let i=0;i<4000;i++){await new Promise(r=>setTimeout(r,25));const d=document.getElementById('f').contentDocument,x=d&&d.getElementById('__res');if(x){const p=document.createElement('pre');p.id='__res';p.textContent=x.textContent;document.body.append(p);return;}}})();</script>`;
async function correr(html,ancho,alto,{min=3,iframe=null}={}){
  const srv=await serve(iframe?{'/__l.html':ANFITRION(iframe[0],iframe[1]),'/__m.html':html}:{'/__l.html':html}),prof=mkdtempSync(path.join(os.tmpdir(),'hdm-cbc-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--hide-scrollbars',
      `--user-data-dir=${prof}`,`--window-size=${ancho},${alto}`,'--virtual-time-budget=120000','--dump-dom',`http://127.0.0.1:${srv.address().port}/__l.html`],{maxBuffer:64<<20,timeout:170000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]+(c[2]?' → '+c[2]:'')),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=min,'el flujo se quedó a medias ('+R.c.length+')');
    return R;
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
}

const CARRUSEL=`
 PREFS.efectos=false;PREFS.bandejaDados=false;
 const rail=Q('#rail'),tr=()=>Q('#rail .track'),ant=()=>Q('#rail .rail-fl[data-d="-1"]'),sig=()=>Q('#rail .rail-fl[data-d="1"]'),cur=()=>Q('#rail .tok.cur'),sc=()=>Math.round(tr().scrollLeft),
   max=()=>tr().scrollWidth-tr().clientWidth,deshab=b=>b.getAttribute('aria-disabled')==='true',
   horiz=(e,c)=>{const a=caja(e),b=caja(c);return a.left>=b.left-1&&a.right<=b.right+1;};
 ok('la tira se ve y tiene '+${N}+' círculos de 44 px',vis(rail)&&QA('#rail .tok').length===${N}&&QA('#rail .tok').every(t=>caja(t).width>=43.5&&caja(t).height>=43.5),String(QA('#rail .tok').length));
 ok('la tira conserva su rol accesible (grupo «Orden de iniciativa»)',rail.getAttribute('role')==='group'&&rail.getAttribute('aria-label')==='Orden de iniciativa');
 // con tantas criaturas no caben: salen las flechas, que son botones reales con nombre
 await cuando('hay desbordamiento: salen las dos flechas',()=>vis(ant())&&vis(sig()),()=>JSON.stringify([ant()&&ant().hidden,sig()&&sig().hidden,tr().scrollWidth,tr().clientWidth,rail.clientWidth]));
 ok('las flechas son botones con aria-label «Anteriores» y «Siguientes»',ant().tagName==='BUTTON'&&sig().tagName==='BUTTON'&&ant().getAttribute('aria-label')==='Anteriores'&&sig().getAttribute('aria-label')==='Siguientes');
 ok('la tira desborda (hay a dónde desplazarse) y los círculos siguen mostrándose enteros dentro de ella',max()>20&&horiz(cur(),tr()),JSON.stringify([max(),caja(cur()),caja(tr())]));
 ok('las flechas caben dentro de la banda y miden 44 px de alto',horiz(ant(),Q('.cb-banda'))&&horiz(sig(),Q('.cb-banda'))&&caja(ant()).height>=43.5&&caja(sig()).height>=43.5);
 ok('sin overflow horizontal de la página',de.scrollWidth<=innerWidth+1,de.scrollWidth+' '+innerWidth);
 // turno 1 (el primero): estamos al principio, «Anteriores» deshabilitada y «Siguientes» no
 ok('al principio, «Anteriores» está deshabilitada y «Siguientes» no',sc()===0&&deshab(ant())&&!deshab(sig()),sc()+' '+ant().getAttribute('aria-disabled')+' '+sig().getAttribute('aria-disabled'));
 // flechas con el teclado (botones reales): foco y Enter/clic
 sig().focus();ok('«Siguientes» recibe el foco del teclado',document.activeElement===sig());
 const s0=sc();sig().click();await frame();await frame();
 await cuando('«Siguientes» desplaza la tira hacia la derecha',()=>sc()>s0+20,()=>String(sc()));
 await cuando('y habilita «Anteriores»',()=>!deshab(ant()),()=>String(ant().getAttribute('aria-disabled')));
 // hasta el final
 for(let i=0;i<40&&!deshab(sig());i++){sig().click();await frame();await frame();}
 await cuando('al llegar al final, «Siguientes» se deshabilita (scrollLeft '+'al máximo)',()=>deshab(sig())&&Math.abs(sc()-max())<=2,()=>JSON.stringify([sc(),max(),sig().getAttribute('aria-disabled')]));
 ok('en el extremo derecho, «Anteriores» sigue habilitada',!deshab(ant()));
 sig().click();await frame();await frame();
 ok('pulsar una flecha deshabilitada no hace nada',Math.abs(sc()-max())<=2);
 // de vuelta al principio
 for(let i=0;i<40&&!deshab(ant());i++){ant().click();await frame();await frame();}
 await cuando('de vuelta al principio, «Anteriores» se deshabilita',()=>deshab(ant())&&sc()===0&&!deshab(sig()),()=>JSON.stringify([sc(),ant().getAttribute('aria-disabled')]));
 // pasar turno: el círculo del turno actual queda siempre a la vista
 let mal=[];
 for(let i=1;i<${N};i++){
   next();await frame();await frame();
   const v=await hasta(()=>{const c=cur();return !!c&&c.dataset.id==='c'+i&&horiz(c,tr());});
   if(!v)mal.push(i+':'+JSON.stringify([cur()&&cur().dataset.id,cur()&&caja(cur()),caja(tr()),sc()]));
 }
 ok('tras cada «Siguiente turno» (13 veces), el círculo del turno queda dentro de la tira',mal.length===0,mal.join(' | '));
 ok('al final de la ronda, la tira está al final y «Siguientes» deshabilitada',deshab(sig())&&!deshab(ant()),sc()+' '+max());
 next();await frame();await frame();
 await cuando('al volver al primero (otra ronda), la tira vuelve a mostrar su círculo',()=>{const c=cur();return !!c&&c.dataset.id==='c0'&&horiz(c,tr());},()=>JSON.stringify([cur()&&cur().dataset.id,sc()]));
 // un render que no cambia de turno (PG) no mueve la tira que el usuario desplazó
 sig().click();await frame();await frame();
 const antes=sc();state.creatures[3].hp-=2;render();await frame();await frame();
 ok('un cambio de PG (mismo turno) no recoloca la tira',Math.abs(sc()-antes)<=1,antes+' '+sc());
 ok('las flechas siguen tras repintar',vis(ant())&&vis(sig()));
 // el clic en un círculo sigue llevando a su fila
 const k=QA('#rail .tok').find(t=>t.dataset.id==='c5');k.click();
 await cuando('clic en un círculo: su fila de la lista queda marcada',()=>Q('#list .row[data-id="c5"]')&&Q('#list .row[data-id="c5"]').classList.contains('flash'));
 // pocas criaturas: sin flechas y círculos centrados
 state.creatures=state.creatures.slice(0,3);state.order=state.order.slice(0,3);state.turnIdx=0;state.total=3;render();
 await cuando('con 3 criaturas no hay flechas',()=>QA('#rail .tok').length===3&&!vis(ant())&&!vis(sig()),()=>JSON.stringify([QA('#rail .tok').length,ant()&&ant().hidden,sig()&&sig().hidden]));
 ok('con 3 criaturas los tres círculos se ven enteros',QA('#rail .tok').every(t=>horiz(t,rail)));
 {const a=caja(QA('#rail .tok')[0]),b=caja(QA('#rail .tok')[2]),r=caja(rail),c1=(a.left+b.right)/2,c2=(r.left+r.right)/2;
  ok('y van centrados en la tira (a ±3 px)',Math.abs(c1-c2)<=3,c1+' '+c2);}
 ok('la tira no desborda con 3 criaturas',max()<=1,String(max()));
`;
for(const [w,h] of [[1024,768],[800,1000],[705,900]])
  testNav(`tira de turnos como carrusel a ${w-24} px: flechas, desplazamiento, extremos, turno a la vista y sin flechas con 3`,{skip,timeout:300000},async()=>{
    await correr(pagina(CARRUSEL),w,h,{min:14});
  });

/* tamaño escalonado de la tira: el círculo base crece con el espacio (ancho y alto de la ventana) y el del turno se ve 1,25× mayor; la página no gana scroll */
const TAMANO=`
 PREFS.efectos=false;PREFS.bandejaDados=false;
 const tr=()=>Q('#rail .track'),toks=()=>QA('#rail .tok'),cur=()=>Q('#rail .tok.cur'),otros=()=>toks().filter(t=>!t.classList.contains('cur')),
   sinScroll=()=>de.scrollHeight<=innerHeight+1&&de.scrollWidth<=innerWidth+1,izq=()=>toks().map(t=>t.offsetLeft).join(',');
 await frame();await frame();
 const base=caja(otros()[0]).width;R.d=Math.round(base);R.alto=innerHeight;
 ok('los círculos que no tienen el turno miden todos lo mismo ('+Math.round(base)+' px)',otros().length===${N}-1&&otros().every(t=>Math.abs(caja(t).width-base)<.6&&Math.abs(caja(t).height-base)<.6),JSON.stringify(otros().map(t=>caja(t).width)));
 ok('el círculo del turno es mayor que los demás (≈1,25×)',caja(cur()).width>base*1.2&&caja(cur()).width<base*1.3&&caja(cur()).height>base*1.2,JSON.stringify([caja(cur()).width,base]));
 ok('el círculo del turno cabe entero dentro de la tira, sin scroll vertical de la tira',caja(cur()).top>=caja(tr()).top-.5&&caja(cur()).bottom<=caja(tr()).bottom+.5&&tr().scrollHeight<=tr().clientHeight+1,JSON.stringify([caja(cur()),caja(tr()),tr().scrollHeight,tr().clientHeight]));
 ok('la insignia de iniciativa y el anillo siguen la proporción: insignia ≥ 18 px y sin salirse de la tira',toks().every(t=>{const e=t.querySelector('em');return caja(e).height>=17.5&&caja(e).bottom<=caja(tr()).bottom+.5;}));
 ok('la página no gana scroll',sinScroll(),de.scrollHeight+'/'+innerHeight+' '+de.scrollWidth+'/'+innerWidth);
 const l0=izq(),idx0=toks().indexOf(cur());
 next();await frame();await frame();
 ok('al pasar turno, los demás círculos no se mueven de su sitio (el hueco está reservado)',izq()===l0,l0+' → '+izq());
 ok('y el círculo del turno pasa al siguiente, el anterior vuelve a su tamaño',toks().indexOf(cur())===idx0+1&&Math.abs(caja(toks()[idx0]).width-base)<.6);
 ok('la página sigue sin scroll tras pasar turno',sinScroll());
 // sin empezar: sin turno aún, todos iguales
 state.active=false;render();await frame();await frame();
 ok('sin empezar: ningún círculo tiene el turno y todos miden lo mismo',!cur()&&toks().length===${N}&&toks().every(t=>Math.abs(caja(t).width-base)<.6),JSON.stringify(toks().map(t=>caja(t).width)));
 await hasta(sinScroll);
 /* sin empezar la cabecera es más alta (unos 136 px frente a 115) y con ventanas de menos de ~700 px de alto el libro ya está en su mínimo de 480 px: ahí el scroll es del libro, no de la tira */
 ok('sin empezar: la página no gana scroll (salvo que el libro esté ya en su alto mínimo)',sinScroll()||getComputedStyle(Q('main.wrap')).height==='480px',de.scrollHeight+'/'+innerHeight+' '+de.scrollWidth+'/'+innerWidth+' libro '+Math.round(caja(Q('main.wrap')).bottom));
`;
testNav('tira de turnos: tamaño escalonado (44, 56 y 68 px) según el espacio y el círculo del turno 1,25× mayor, sin scroll de página',{skip,timeout:600000},async()=>{
  const tam={};
  for(const [w,h,d] of [[1024,768,44],[1366,768,44],[1440,900,56],[1920,1080,68]]){
    const R=await correr(pagina(TAMANO),w,h,{min:9});
    tam[w+'x'+h]=R.d;
    assert.equal(R.d,d,`a ${w}×${h} (zona útil de alto ${R.alto}) el círculo base mide ${d} px`);
  }
  assert.ok(tam['1920x1080']>tam['1024x768'],'el tamaño base a 1920×1080 es mayor que a 1024×768');
  assert.ok(tam['1440x900']>tam['1366x768']&&tam['1920x1080']>tam['1440x900'],'y crece por escalones');
});

/* hasta 680 px (una columna) la tira de turnos no se muestra (la banda no existe fuera del libro): sigue así, sin errores y sin flechas visibles */
const UNA_COLUMNA=`
 PREFS.efectos=false;PREFS.bandejaDados=false;
 ok('una columna: no es el libro',window.cbOn===false);
 ok('la tira de turnos no se ve, como siempre, y tampoco sus flechas',!vis(Q('#rail'))&&QA('#rail .rail-fl').every(b=>!vis(b)));
 next();await frame();await frame();
 ok('pasar turno no da error ni deja flechas a la vista',!vis(Q('#rail'))&&QA('#rail .tok').length===${N}&&de.scrollWidth<=innerWidth+1);
`;
for(const w of [390,360])
  testNav(`tira de turnos a ${w} px (una columna): no se muestra y no estorba`,{skip,timeout:300000},async()=>{
    await correr(pagina(UNA_COLUMNA),1000,1000,{min:3,iframe:[w,800]});
  });
