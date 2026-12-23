// Libro del combate, tira de turnos (#rail) como rueda (encargo del Sr. Soto, 2026-12-13, que sustituye al carrusel con flechas del 2026-12-11): la criatura con el turno ocupa
// siempre la zona fija del centro (resaltada) y las demás giran a su alrededor en el orden de iniciativa, cada vez más tenues con la distancia; al pasar turno, la rueda gira
// (con «Efectos» se anima el deslizamiento). Sin flechas. Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, los tests de navegador se saltan.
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
const skip=!BROWSER&&'no hay Edge ni Chrome';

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
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--hide-scrollbars',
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
 const rail=Q('#rail'),tr=()=>Q('#rail .track'),cur=()=>Q('#rail .tok.cur'),cx=e=>{const b=caja(e);return (b.left+b.right)/2;},
   ids=sel=>QA(sel).map(t=>t.dataset.id).join(','),horiz=(e,c)=>{const a=caja(e),b=caja(c);return a.left>=b.left-1&&a.right<=b.right+1;};
 ok('la tira se ve y tiene '+${N}+' círculos de 44 px',vis(rail)&&QA('#rail .tok').length===${N}&&QA('#rail .tok').every(t=>caja(t).width>=43.5&&caja(t).height>=43.5),String(QA('#rail .tok').length));
 ok('la tira conserva su rol accesible (grupo «Orden de iniciativa»)',rail.getAttribute('role')==='group'&&rail.getAttribute('aria-label')==='Orden de iniciativa');
 ok('ya no hay flechas: la tira es una rueda',QA('#rail .rail-fl').length===0);
 ok('sin overflow horizontal de la página',de.scrollWidth<=innerWidth+1,de.scrollWidth+' '+innerWidth);
 // la zona fija del centro: solo la criatura del turno, centrada en la tira
 ok('la criatura del turno está sola en la zona central',QA('#rail .centro .tok').length===1&&cur()&&cur().closest('.centro')&&QA('#rail .lado .tok.cur').length===0);
 ok('y centrada en la tira (a ±2 px)',Math.abs(cx(cur())-cx(tr()))<=2,cx(cur())+' '+cx(tr()));
 // las demás giran a su alrededor en el orden de iniciativa: a la derecha las que siguen, a la izquierda las que fueron antes (las últimas de la ronda)
 ok('a la derecha, las siguientes en orden (c1…c7); a la izquierda, las últimas de la ronda (c8…c13)',ids('#rail .lado.der .tok')==='c1,c2,c3,c4,c5,c6,c7'&&ids('#rail .lado.izq .tok')==='c8,c9,c10,c11,c12,c13',ids('#rail .lado.der .tok')+' | '+ids('#rail .lado.izq .tok'));
 {const op=sel=>+getComputedStyle(Q(sel)).opacity;
  ok('cuanto más lejos del turno, más tenue (el siguiente y el anterior casi del todo; el más lejano, menos)',op('#rail .lado.der .tok[data-id="c1"]')>op('#rail .lado.der .tok[data-id="c7"]')&&op('#rail .lado.izq .tok[data-id="c13"]')>op('#rail .lado.izq .tok[data-id="c8"]')&&op('#rail .tok.cur')===1,[op('#rail .lado.der .tok[data-id="c1"]'),op('#rail .lado.der .tok[data-id="c7"]'),op('#rail .tok.cur')].join(' '));}
 ok('los círculos más próximos caben enteros dentro de la tira',horiz(cur(),tr())&&horiz(Q('#rail .lado.der .tok[data-id="c1"]'),tr())&&horiz(Q('#rail .lado.izq .tok[data-id="c13"]'),tr()));
 // pasar turno: la criatura del turno sigue en el mismo sitio y la rueda gira
 const x0=cx(cur());let mal=[];
 for(let i=1;i<${N};i++){
   next();await frame();await frame();
   const v=await hasta(()=>{const c=cur();return !!c&&c.dataset.id==='c'+i&&c.closest('.centro')&&Math.abs(cx(c)-x0)<=1;});
   const ant=QA('#rail .lado.izq .tok').pop();
   if(!v||!ant||ant.dataset.id!=='c'+(i-1))mal.push(i+':'+JSON.stringify([cur()&&cur().dataset.id,cur()&&cx(cur()),x0,ant&&ant.dataset.id]));
 }
 ok('tras cada «Siguiente turno» (13 veces), la criatura del turno ocupa la zona central, en el mismo sitio, y la anterior queda justo a su izquierda',mal.length===0,mal.join(' | '));
 next();await frame();await frame();
 await cuando('al volver al primero (otra ronda), c0 vuelve al centro',()=>{const c=cur();return !!c&&c.dataset.id==='c0'&&Math.abs(cx(c)-x0)<=1;},()=>String(cur()&&cur().dataset.id));
 // un render que no cambia de turno (PG) no mueve nada
 const ordenAntes=ids('#rail .tok');state.creatures[3].hp-=2;render();await frame();await frame();
 ok('un cambio de PG (mismo turno) no recoloca la rueda',ids('#rail .tok')===ordenAntes&&Math.abs(cx(cur())-x0)<=1);
 // con «Efectos», el giro se anima: los círculos se deslizan y al terminar todo queda en su sitio
 PREFS.efectos=true;next();await frame();
 ok('con «Efectos» el giro anima los círculos (o no hay animaciones si se pide menos movimiento)',matchMedia('(prefers-reduced-motion: reduce)').matches||QA('#rail .tok').some(t=>t.getAnimations().length>0),String(QA('#rail .tok').map(t=>t.getAnimations().length)));
 QA('#rail .tok').forEach(t=>t.getAnimations().forEach(a=>a.finish()));   // se da por terminada (el tiempo del navegador sin cabeza va a saltos bajo carga): lo que se comprueba es el sitio final
 await cuando('al acabar la animación, la criatura del turno queda en el centro',()=>QA('#rail .tok').every(t=>t.getAnimations().length===0)&&!!cur()&&cur().dataset.id==='c1'&&Math.abs(cx(cur())-x0)<=1,()=>JSON.stringify([cur()&&cur().dataset.id,cur()&&cx(cur()),x0]));
 PREFS.efectos=false;
 // el clic en un círculo sigue llevando a su fila
 const k=QA('#rail .tok').find(t=>t.dataset.id==='c5');k.click();
 await cuando('clic en un círculo: su fila de la lista queda marcada',()=>Q('#list .row[data-id="c5"]')&&Q('#list .row[data-id="c5"]').classList.contains('flash'));
 // pocas criaturas: una a cada lado, todas enteras
 state.creatures=state.creatures.slice(0,3);state.order=state.order.slice(0,3);state.turnIdx=0;state.total=3;render();
 await cuando('con 3 criaturas, una a cada lado de la que tiene el turno',()=>QA('#rail .tok').length===3&&ids('#rail .lado.der .tok')==='c1'&&ids('#rail .lado.izq .tok')==='c2',()=>ids('#rail .lado.der .tok')+' | '+ids('#rail .lado.izq .tok'));
 ok('con 3 criaturas los tres círculos se ven enteros y la del turno sigue centrada',QA('#rail .tok').every(t=>horiz(t,rail))&&Math.abs(cx(cur())-cx(tr()))<=2);
 ok('la tira no desborda con 3 criaturas',tr().scrollWidth<=tr().clientWidth+1,tr().scrollWidth+' '+tr().clientWidth);
`;
for(const [w,h] of [[1024,768],[705,900]])
  testNav(`tira de turnos como rueda a ${w-24} px: turno fijo en el centro, las demás giran, tenues con la distancia y sin flechas`,{skip,timeout:300000},async()=>{
    await correr(pagina(CARRUSEL),w,h,{min:16});
  });

/* tamaño escalonado de la tira: el círculo base crece con el espacio (ancho y alto de la ventana) y el del turno se ve 1,4× mayor; la página no gana scroll */
const TAMANO=`
 PREFS.efectos=false;PREFS.bandejaDados=false;
 const tr=()=>Q('#rail .track'),toks=()=>QA('#rail .tok'),cur=()=>Q('#rail .tok.cur'),otros=()=>toks().filter(t=>!t.classList.contains('cur')),
   sinScroll=()=>de.scrollHeight<=innerHeight+1&&de.scrollWidth<=innerWidth+1;
 await frame();await frame();
 const base=caja(otros()[0]).width;R.d=Math.round(base);R.alto=innerHeight;
 ok('los círculos que no tienen el turno miden todos lo mismo ('+Math.round(base)+' px)',otros().length===${N}-1&&otros().every(t=>Math.abs(caja(t).width-base)<.6&&Math.abs(caja(t).height-base)<.6),JSON.stringify(otros().map(t=>caja(t).width)));
 ok('el círculo del turno es mayor que los demás (≈1,4×)',caja(cur()).width>base*1.33&&caja(cur()).width<base*1.47&&caja(cur()).height>base*1.33,JSON.stringify([caja(cur()).width,base]));
 ok('el círculo del turno cabe entero dentro de la tira, sin scroll vertical de la tira',caja(cur()).top>=caja(tr()).top-.5&&caja(cur()).bottom<=caja(tr()).bottom+.5&&tr().scrollHeight<=tr().clientHeight+1,JSON.stringify([caja(cur()),caja(tr()),tr().scrollHeight,tr().clientHeight]));
 ok('la insignia de iniciativa y el anillo siguen la proporción: insignia ≥ 18 px y sin salirse de la tira',toks().every(t=>{const e=t.querySelector('em');return caja(e).height>=17.5&&caja(e).bottom<=caja(tr()).bottom+.5;}));
 ok('la página no gana scroll',sinScroll(),de.scrollHeight+'/'+innerHeight+' '+de.scrollWidth+'/'+innerWidth);
 const cx=e=>{const q=caja(e);return (q.left+q.right)/2;},x0=cx(cur()),id0=cur().dataset.id;
 next();await frame();await frame();
 ok('al pasar turno, el círculo del turno sigue en el mismo sitio (la zona central es fija)',Math.abs(cx(cur())-x0)<=1,x0+' → '+cx(cur()));
 ok('y el anterior vuelve a su tamaño y queda a su izquierda',(()=>{const t=toks().find(t=>t.dataset.id===id0);return !!t&&Math.abs(caja(t).width-base)<.6&&cx(t)<cx(cur());})());
 ok('la página sigue sin scroll tras pasar turno',sinScroll());
 // sin empezar: sin turno aún, todos iguales
 state.active=false;render();await frame();await frame();
 ok('sin empezar: ningún círculo tiene el turno y todos miden lo mismo',!cur()&&toks().length===${N}&&toks().every(t=>Math.abs(caja(t).width-base)<.6),JSON.stringify(toks().map(t=>caja(t).width)));
 await hasta(sinScroll);
 /* sin empezar la cabecera es más alta (unos 136 px frente a 115) y con ventanas de menos de ~700 px de alto el libro ya está en su mínimo de 480 px: ahí el scroll es del libro, no de la tira */
 ok('sin empezar: la página no gana scroll (salvo que el libro esté ya en su alto mínimo)',sinScroll()||getComputedStyle(Q('main.wrap')).height==='480px',de.scrollHeight+'/'+innerHeight+' '+de.scrollWidth+'/'+innerWidth+' libro '+Math.round(caja(Q('main.wrap')).bottom));
`;
testNav('tira de turnos: tamaño escalonado (44, 56 y 68 px) según el espacio y el círculo del turno 1,4× mayor, sin scroll de página',{skip,timeout:600000},async()=>{
  const tam={};
  /* 1366×768 hace de 44 px: tiene el ancho del escalón de 56 (≥1280) pero no el alto (≥760), así que también prueba la condición de alto (1024×768 sobraba) */
  for(const [w,h,d] of [[1366,768,44],[1440,900,56],[1920,1080,68]]){
    const R=await correr(pagina(TAMANO),w,h,{min:9});
    tam[w+'x'+h]=R.d;
    assert.equal(R.d,d,`a ${w}×${h} (zona útil de alto ${R.alto}) el círculo base mide ${d} px`);
  }
  assert.ok(tam['1920x1080']>tam['1366x768'],'el tamaño base a 1920×1080 es mayor que a 1366×768');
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
for(const w of [390])
  testNav(`tira de turnos a ${w} px (una columna): no se muestra y no estorba`,{skip,timeout:300000},async()=>{
    await correr(pagina(UNA_COLUMNA),1000,1000,{min:3,iframe:[w,800]});
  });
