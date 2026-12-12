// Libro del combate, mandos del turno dentro del libro (encargo del Sr. Soto, 2026-12-11): la barra de arriba es siempre la misma fila (antes y durante el combate) y todo lo propio del
// combate vive en el libro: «Anterior», «Siguiente»/«Empezar», «Terminar» y «Deshacer» en una barra de acciones abajo (#cbacc), ronda, turno y quién tiene el turno en la cabecera de «Turnos»
// (#cbturnos), el último daño tirado bajo la cabecera de la página izquierda (#lastroll) y sin el selector de campaña. Hasta 680 px (una columna) no cambia nada: la barra fija de abajo sigue con
// sus botones y la ronda y el turno. Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, los tests de navegador se saltan.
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
test('mandos del turno en el libro: la barra de acciones, la cabecera de «Turnos» y el cableado están en el HTML, el JS y el CSS',()=>{
  const H=read('index.html'),R=read('js/vistas/combate-render.js'),A=read('js/vistas/combate-acciones.js'),C=read('css/libro-combate.css');
  assert.match(H,/<div class="cb-acciones cb-solo" id="cbacc" role="group" aria-label="Turno del combate"><div class="cb-acc-izq" id="cbacc-izq"><\/div><div class="cb-acc-cen" id="cbacc-cen"><\/div><div class="cb-acc-der" id="cbacc-der"><\/div><\/div>/,'la barra de acciones del libro, con tres huecos');
  assert.match(H,/<div class="cb-turnos cb-solo" id="cbturnos">[^]*?id="cbronda"[^]*?id="cbtot"[^]*?id="cbquien"[^]*?id="cbsig"[^]*?<\/div><div class="rail"/,'la cabecera de «Turnos»: ronda y turno, total, quién tiene el turno y quién sigue, antes de la tira');
  const main=H.slice(H.indexOf('<main class="wrap">'),H.indexOf('</main>'));
  assert.ok(!main.includes('data-act="cbempezar"'),'la portadilla ya no tiene su propio «Empezar» (es #next, en la barra de acciones)');
  assert.ok(!A.includes("case 'cbempezar'"),'y la acción sobrante se quitó');
  for(const id of ['#undo','#prev','#next','#endbtn','#lastroll'])assert.ok(R.includes(`cbMueve($('${id}')`),'cbSync mueve '+id+' al libro (mismo nodo)');
  assert.match(C,/grid-template-rows:auto minmax\(0,1fr\) auto;/,'el pliego tiene una tercera fila para la barra de acciones');
  assert.match(C,/main\.wrap>\.cb-acciones\{grid-row:3;grid-column:1\/-1;/,'la barra de acciones ocupa las dos páginas por abajo');
  assert.match(C,/:root :is\(\.counters,\.now\)\{display:none\}/,'ronda, turno y «En turno» salen de la barra de arriba en el libro');
  assert.match(C,/:root \.bar \.nav \.campsel\{display:none\}/,'el selector de campaña no se ve en el libro del combate');
  assert.match(C,/\.cb-acciones #next\{min-width:176px;min-height:52px;[^}]*linear-gradient\(var\(--cb-metal-brillo\),var\(--cb-metal\)\)/,'«Siguiente» es la acción primaria, en latón');
  const sueltas=C.split('\n').filter(l=>/:root \.(counters|now)\b/.test(l)&&!/min-width:681px/.test(l)&&!/\{display:none\}/.test(l));
  assert.deepEqual(sueltas,[],'ya no queda el reparto de ronda y turno en la barra');
});

/* ---------- navegador ---------- */
const mk=(id,name,fac,init,hp)=>({id,name,factionId:fac,init,initBonus:1,hp,maxHp:hp,temp:0,ac:13,conds:[],notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0});
const FAC=[{id:'pj',name:'Jugadores',color:'#3d7bd9',pc:true},{id:'al',name:'Aliados',color:'#3fa266',pc:false},{id:'en',name:'Enemigos',color:'#d0453c',pc:false}];
const EV={lista:[],hecho:{},descartado:{},retorno:{},pend:[],reloj:{acum:0,corre:false,desde:0}};
const CR=[mk('a1','Lyra','pj',19,24),mk('a2','Goblin jefe','en',17,21),mk('a3','Thorin Escudo de Roble','pj',15,38),mk('a4','Goblin 1','en',14,7),mk('a5','Mastín','al',13,11)];
const CR14=Array.from({length:14},(_,i)=>mk('c'+i,(i%3===0?'Héroe ':i%3===1?'Guerrero goblin ':'Mastín ')+(i+1),['pj','en','al'][i%3],30-i,10+i));
const ESTADO=(creat,{activo=true}={})=>({example:false,factions:FAC,creatures:creat,order:creat.map(c=>c.id),active:activo,turnIdx:activo?1:0,round:activo?2:1,total:activo?creat.length:0,skipDead:true,tickDur:true,hpRoll:false,hpMode:'media',iniMode:'tirada',rotate:false,
  autoRecharge:true,adv:0,lastRoll:null,log:[],expanded:null,ev:EV,mapasTacticos:[{id:'m1',nombre:'Emboscada'}],mapaFoco:'m1',mapasDormidos:{}});
const CAMPANA=JSON.stringify({v:1,active:'local',list:[{id:'local',nombre:'La Mina perdida de Phandelver',sinNombre:false,creado:1}],defRev:1});

const head=st=>`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();localStorage.setItem('combat-campaigns-v1',${JSON.stringify(CAMPANA)});localStorage.setItem('combat-tracker-v1',${JSON.stringify(JSON.stringify(st))});location.hash='#combate';</script>`;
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
const pagina=(cuerpo,creat=CR,op)=>paginaTest(head(ESTADO(creat,op)),flujo(cuerpo,creat.length));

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
  const srv=await serve(iframe?{'/__l.html':ANFITRION(iframe[0],iframe[1]),'/__m.html':html}:{'/__l.html':html}),prof=mkdtempSync(path.join(os.tmpdir(),'hdm-cbm-'));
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

/* (1) Anterior, Siguiente, Terminar y Deshacer dentro del libro, abajo, a la vista y con jerarquía; funcionan (y los atajos de teclado, también) */
const MANDOS=`
 PREFS.efectos=false;PREFS.bandejaDados=false;
 const W=Q('main.wrap'),barra=Q('header.bar'),side=Q('main.wrap>.side'),ids=['#prev','#next','#endbtn','#undo'],
   enVentana=e=>{const b=caja(e);return b.left>=-1&&b.right<=innerWidth+1&&b.top>=-1&&b.bottom<=innerHeight+1;},
   enLibro=e=>{const a=caja(e),b=caja(W);return a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;};
 ok('es el libro (dos páginas)',window.cbOn===true);
 for(const [id,nom] of [['#prev','Anterior'],['#next','Siguiente'],['#endbtn','Terminar'],['#undo','Deshacer']])
   ok(nom+': dentro del libro (no en la barra de arriba), visible, a la vista y de 44 px o más',W.contains(Q(id))&&!barra.contains(Q(id))&&vis(Q(id))&&enVentana(Q(id))&&enLibro(Q(id))&&caja(Q(id)).height>=43.5&&caja(Q(id)).width>=43.5,id+' '+JSON.stringify(caja(Q(id))));
 ok('los textos: «Anterior», «Siguiente» y «Terminar»',/Anterior/.test(Q('#prev').textContent)&&/^\\s*Siguiente/.test(Q('#next').textContent)&&/Terminar/.test(Q('#endbtn').textContent),[...ids].map(i=>Q(i).textContent.trim()).join('|'));
 ok('están abajo, bajo las dos páginas (en el pie del libro)',ids.every(i=>caja(Q(i)).top>=caja(side).bottom-1&&Q('#cbacc').contains(Q(i))),JSON.stringify([caja(Q('#next')),caja(side)]));
 ok('jerarquía: «Siguiente» es la acción primaria (latón, el más grande) y «Anterior» y «Terminar» van con contorno',Q('#next').className.includes('primary')&&getComputedStyle(Q('#next')).backgroundImage.includes('gradient')&&caja(Q('#next')).width>caja(Q('#prev')).width&&caja(Q('#next')).height>=caja(Q('#prev')).height+3&&getComputedStyle(Q('#prev')).backgroundImage==='none'&&getComputedStyle(Q('#endbtn')).backgroundImage==='none',JSON.stringify([caja(Q('#next')),caja(Q('#prev'))]));
 ok('la barra de arriba ya no lleva los mandos del turno, ni ronda, turno, «En turno», último daño ni selector de campaña',barra.querySelectorAll('#prev,#next,#endbtn,#undo,#lastroll').length===0&&!vis(Q('#round'))&&!vis(Q('#turn'))&&!vis(Q('#who'))&&!vis(Q('#nx'))&&!vis(Q('#camp'))&&!vis(Q('.campsel')));
 ok('en la placa de arriba siguen el campo de búsqueda y la cuenta',vis(Q('header.bar .placa-q input[type=search]'))&&vis(Q('#acct-btn')),'');
 ok('sin desbordamiento horizontal y sin scroll de página',de.scrollWidth<=innerWidth+1&&(innerHeight<676||de.scrollHeight<=innerHeight+1),de.scrollWidth+'/'+innerWidth+' '+de.scrollHeight+'/'+innerHeight);
 // funcionan: siguiente, deshacer, anterior, atajos de teclado
 ok('al empezar: turnIdx 1, ronda 2 y «Anterior» habilitado',state.turnIdx===1&&state.round===2&&!Q('#prev').disabled);
 Q('#next').click();await cuando('«Siguiente» pasa el turno',()=>state.turnIdx===2);
 ok('«Deshacer» se habilita',!Q('#undo').disabled);
 Q('#undo').click();await cuando('«Deshacer» devuelve el turno',()=>state.turnIdx===1);
 Q('#prev').click();await cuando('«Anterior» vuelve al turno previo',()=>state.turnIdx===0);
 document.activeElement.blur();document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));
 await cuando('el atajo → sigue pasando el turno (sin foco en un botón)',()=>state.turnIdx===1);
 document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true,cancelable:true}));
 await cuando('el atajo ← lo devuelve',()=>state.turnIdx===0);
 Q('#next').click();await cuando('vuelta al turno 1',()=>state.turnIdx===1);
 // terminar pide confirmación junto al botón, dentro de la ventana
 Q('#endbtn').click();
 await cuando('«Terminar» abre su confirmación a la vista, sin terminar aún',()=>vis(Q('#cpop'))&&state.active===true,()=>JSON.stringify([Q('#cpop').hidden,state.active]));
 ok('la confirmación cabe en la ventana',enVentana(Q('#cpop')),JSON.stringify(caja(Q('#cpop'))));
 Q('#cpop [data-cp="yes"]').click();
 await cuando('confirmar termina el combate y el botón pasa a «Empezar»',()=>state.active===false&&/^\\s*Empezar/.test(Q('#next').textContent),()=>String(state.active)+' '+Q('#next').textContent);
 ok('antes de empezar, «Empezar» ocupa el sitio de «Siguiente» (misma posición y énfasis) y no hay «Terminar» a la vista',vis(Q('#next'))&&Q('#cbacc-cen').contains(Q('#next'))&&getComputedStyle(Q('#next')).backgroundImage.includes('gradient')&&!vis(Q('#endbtn'))&&Q('#prev').disabled);
 ok('la portadilla no duplica «Empezar»: solo «Tirar iniciativa PNJ»',!QA('.cb-portada button').some(b=>/Empezar/.test(b.textContent)));
`;
for(const [w,h] of [[1440,900],[1920,1080],[1024,768]])
  testNav(`mandos del turno dentro del libro a ${w}×${h}: Anterior, Siguiente, Terminar y Deshacer abajo, visibles y con jerarquía`,{skip,timeout:300000},async()=>{
    await correr(pagina(MANDOS),w,h,{min:24});
  });

/* (2) la cabecera de «Turnos»: ronda, turno, quién tiene el turno (grande) y quién sigue (discreto), con pocas y con muchas criaturas, y también en el libro compacto */
const TURNOS=`
 PREFS.efectos=false;PREFS.bandejaDados=false;
 const T=Q('#cbturnos'),banda=Q('.cb-banda'),rot=Q('.cb-turnos .cb-rotulo'),N=state.order.length,quien=()=>Q('#cbquien').textContent,fs=e=>parseFloat(getComputedStyle(e).fontSize);
 ok('la cabecera de «Turnos» está en la banda del libro, a la izquierda de la tira, y se ve',banda.contains(T)&&vis(T)&&(caja(T).right<=caja(Q('#rail')).left+1||caja(T).bottom<=caja(Q('#rail')).top+1)&&caja(T).left>=caja(banda).left-1,JSON.stringify([caja(T),caja(Q('#rail'))]));
 ok('ronda y turno: «Ronda 2 · Turno 2/'+N+'», visibles y sin recortar',Q('#cbronda').textContent==='Ronda 2 · Turno 2/'+N&&vis(Q('#cbronda'))&&caja(Q('#cbronda')).width>40&&rot.scrollWidth<=rot.clientWidth+1,Q('#cbronda').textContent+' '+rot.scrollWidth+'/'+rot.clientWidth);
 ok('quién tiene el turno: su nombre, grande y a la vista (más que el rótulo y que «Siguiente»)',quien()===state.creatures.find(c=>c.id===state.order[1]).name&&vis(Q('#cbquien'))&&fs(Q('#cbquien'))>=18&&fs(Q('#cbquien'))>fs(rot)+5&&fs(Q('#cbquien'))>fs(Q('#cbsig'))+4,quien()+' '+fs(Q('#cbquien'))+' '+fs(rot)+' '+fs(Q('#cbsig')));
 ok('lo que sigue, discreto: su bando y «Siguiente: …»',/^Enemigos · Siguiente: \\S/.test(Q('#cbsig').textContent)&&vis(Q('#cbsig'))&&Q('#cbsig').textContent.includes(state.creatures.find(c=>c.id===state.order[2]).name.slice(0,5)),Q('#cbsig').textContent);
 ok('la cabecera entera cabe dentro de la banda',caja(T).top>=caja(banda).top-1&&caja(T).bottom<=caja(banda).bottom+1,JSON.stringify([caja(T),caja(banda)]));
 ok('la tira de turnos sigue a su lado, centrada, con sitio para al menos tres fichas',vis(Q('#rail'))&&caja(Q('#rail')).width>=150&&QA('#rail .tok').length===N,String(caja(Q('#rail')).width));
 ok('«Total» solo con mucho sitio (≥1600 px de ventana)',innerWidth>=1600?vis(Q('#cbtot'))&&/^Total \\d+$/.test(Q('#cbtot').textContent):!vis(Q('#cbtot')));
 ok('en la página izquierda ya no se repite la ronda (queda «Mapa táctico»)',Q('#cbrot').textContent==='Mapa táctico',Q('#cbrot').textContent);
 // al pasar turno, la cabecera se actualiza
 Q('#next').click();await cuando('al pasar turno cambia el nombre grande y la ronda/turno',()=>quien()===state.creatures.find(c=>c.id===state.order[2]).name&&Q('#cbronda').textContent==='Ronda 2 · Turno 3/'+N,()=>quien()+' '+Q('#cbronda').textContent);
 // de ronda
 for(let i=0;i<N;i++){Q('#next').click();await frame();}
 await cuando('al dar la vuelta, la ronda sube a 3',()=>/^Ronda 3 · /.test(Q('#cbronda').textContent),()=>Q('#cbronda').textContent);
 // sin empezar y terminado
 state.active=false;render();await frame();
 ok('sin empezar: «Sin empezar» y «Pulsa «Empezar»», sin ronda',quien()==='Sin empezar'&&/Empezar/.test(Q('#cbsig').textContent)&&Q('#cbronda').textContent===''&&vis(Q('#cbquien')),quien()+' | '+Q('#cbsig').textContent);
 ok('sin overflow horizontal',de.scrollWidth<=innerWidth+1,de.scrollWidth+'/'+innerWidth);
`;
for(const [w,h,cr,etq] of [[1440,900,CR,'5 criaturas'],[1440,900,CR14,'14 criaturas'],[1024,768,CR14,'14 criaturas'],[1920,1080,CR14,'14 criaturas'],[1304,800,CR14,'14 criaturas'],[705,900,CR14,'14 criaturas (libro compacto, 681–899)']])
  testNav(`cabecera de «Turnos» del libro a ${w}×${h} con ${etq}: ronda, turno y quién tiene el turno a la vista`,{skip,timeout:300000},async()=>{
    await correr(pagina(TURNOS,cr),w,h,{min:11});
  });

/* (3) el último daño tirado (el chip «8 perforante · Guerrero goblin ×» de la barra): ahora una cinta con etiqueta clara bajo la cabecera de la página de Iniciativa; sigue aplicándose con «−» */
const ULTIMO_DANO=`
 PREFS.efectos=false;PREFS.bandejaDados=false;
 const W=Q('main.wrap'),barra=Q('header.bar');
 ok('sin tirada de daño pendiente, no se ve',!vis(Q('#lastroll')));
 state.lastRoll={v:8,lbl:'perforante · Guerrero goblin'};render();await frame();
 const c=Q('#lastroll');
 ok('con un daño tirado, aparece dentro del libro (bajo la cabecera de la página izquierda), no en la barra de arriba',vis(c)&&W.contains(c)&&!barra.contains(c)&&Q('#cbizq').contains(c)&&caja(c).top>=caja(Q('.cb-cab')).bottom-1);
 ok('con etiqueta clara: «Último daño tirado», la cifra, el tipo y quién lo tiró, y qué hacer con él',/Último daño tirado/.test(c.textContent)&&/\\b8\\b/.test(c.textContent)&&/perforante · Guerrero goblin/.test(c.textContent)&&/Pulsa − en una criatura/.test(c.textContent)&&!!c.title,c.textContent);
 ok('el botón de descartar mide 44 px y tiene nombre',vis(c.querySelector('[data-act="clearroll"]'))&&caja(c.querySelector('[data-act="clearroll"]')).height>=43.5&&caja(c.querySelector('[data-act="clearroll"]')).width>=43.5&&/Descartar/.test(c.querySelector('[data-act="clearroll"]').getAttribute('aria-label')));
 ok('cabe en la página izquierda',caja(c).left>=caja(Q('#cbizq')).left-1&&caja(c).right<=caja(Q('#cbizq')).right+1);
 // aplicarlo: «−» con la casilla vacía en una criatura quita esos 8 PG
 const gid=state.creatures.find(x=>x.name==='Thorin Escudo de Roble').id,hp=()=>state.creatures.find(x=>x.id===gid).hp,pg0=hp();
 Q('.row[data-id="'+gid+'"] [data-act="dmg"]').click();
 await cuando('«−» con la casilla vacía aplica el daño tirado (8 PG)',()=>hp()===pg0-8,()=>pg0+' → '+hp());
 // en otra página del libro no estorba
 Q('#cbp-opciones').click();await frame();
 ok('en las otras páginas del libro no se ve',!vis(Q('#lastroll')));
 Q('#cbp-iniciativa').click();await frame();
 Q('#lastroll [data-act="clearroll"]').click();
 await cuando('descartar lo quita',()=>state.lastRoll===null&&!vis(Q('#lastroll')));
`;
for(const [w,h] of [[1440,900],[705,900]])
  testNav(`último daño tirado dentro del libro a ${w}×${h}: etiqueta clara, se aplica con «−» y se descarta`,{skip,timeout:300000},async()=>{
    await correr(pagina(ULTIMO_DANO),w,h,{min:9});
  });

/* (4) la barra de arriba mide lo mismo antes de empezar que durante el combate (una sola fila, sin crecer), y empezar no cambia la campaña activa */
const ALTURA=`
 PREFS.efectos=false;PREFS.bandejaDados=false;
 const barra=Q('header.bar'),alto=()=>Math.round(caja(barra).height*10)/10,camp=()=>Store.campaigns.active()+'|'+Store.campaigns.activeName();
 const h0=alto(),c0=camp();R.h0=h0;
 ok('antes de empezar: no hay combate en curso y la barra mide '+h0+' px',state.active===false&&h0>40,String(h0));
 ok('la campaña activa tiene nombre (como «La Mina perdida de Phandelver»)',/La Mina perdida/.test(Store.campaigns.activeName()),c0);
 Q('#next').click();
 await cuando('«Empezar» arranca el combate',()=>state.active===true&&/Siguiente/.test(Q('#next').textContent));
 await frame();await frame();
 const h1=alto();R.h1=h1;
 ok('con el combate en marcha la barra mide lo mismo ('+h1+' px frente a '+h0+')',Math.abs(h1-h0)<=0.5,h0+' → '+h1);
 state.lastRoll={v:8,lbl:'perforante · Guerrero goblin'};render();await frame();await frame();
 ok('con un último daño tirado, igual ('+alto()+' px)',Math.abs(alto()-h0)<=0.5,h0+' → '+alto());
 Q('#next').click();await cuando('pasar turno',()=>state.turnIdx===1);await frame();await frame();
 ok('tras pasar turno, igual ('+alto()+' px)',Math.abs(alto()-h0)<=0.5,h0+' → '+alto());
 ok('la barra es de una sola fila: ningún botón ni sección empieza por debajo de la primera fila',[...barra.querySelectorAll('.pagenav a,.pagenav button,.nav .btn')].filter(vis).every(b=>caja(b).top<caja(barra).top+caja(barra).height*0.7),JSON.stringify(caja(barra)));
 ok('empezar el combate no cambia la campaña activa',camp()===c0,c0+' → '+camp());
 ok('el selector de campaña (oculto aquí) sigue marcando la campaña activa y no «Sin campaña»',Q('#camp').options[Q('#camp').selectedIndex].textContent==='La Mina perdida de Phandelver'&&!vis(Q('#camp')),Q('#camp').options[Q('#camp').selectedIndex].textContent);
 // fuera de los libros, la barra es la de siempre: el selector de campaña se ve y no están los mandos del combate (en los libros, como Campaña, va la placa sin selector)
 location.hash='#modulos';
 await cuando('en Módulos (no es un libro), el selector de campaña se ve y nombra la campaña activa',()=>de.dataset.page!=='combate'&&vis(Q('#camp'))&&Q('#camp').options[Q('#camp').selectedIndex].textContent==='La Mina perdida de Phandelver',()=>de.dataset.page+' '+vis(Q('#camp')));
 ok('y fuera del combate los mandos del turno vuelven a la barra (ocultos, como siempre) y no quedan en el libro',barra.contains(Q('#next'))&&barra.contains(Q('#undo'))&&barra.contains(Q('#prev'))&&barra.contains(Q('#endbtn'))&&barra.contains(Q('#lastroll'))&&Q('#cbacc-cen').children.length===0);
 location.hash='#combate';
 await cuando('al volver al combate el selector se esconde y los mandos vuelven al libro',()=>de.dataset.page==='combate'&&!vis(Q('#camp'))&&Q('#cbacc-cen').contains(Q('#next'))&&vis(Q('#next')),()=>de.dataset.page);
 await frame();await frame();
 ok('y la barra sigue midiendo lo mismo ('+alto()+' px)',Math.abs(alto()-h0)<=0.5,h0+' → '+alto());
`;
for(const [w,h] of [[1440,900],[2000,1100]])
  testNav(`barra superior a ${w}×${h}: misma altura antes y durante el combate; el selector de campaña solo fuera del combate`,{skip,timeout:300000},async()=>{
    await correr(pagina(ALTURA,CR,{activo:false}),w,h,{min:12});
  });

/* (5) hasta 680 px (una columna) no cambia nada: la barra fija sigue con sus botones, la ronda y el turno; el libro no tiene la barra de acciones ni la cabecera de «Turnos» */
const UNA_COLUMNA=`
 PREFS.efectos=false;PREFS.bandejaDados=false;
 const nav=Q('.bar .nav'),barra=Q('header.bar');
 ok('una columna: no es el libro',window.cbOn===false);
 ok('los mandos del turno siguen en la barra fija de abajo (y se ven)',['#prev','#next','#endbtn','#undo'].every(i=>nav.contains(Q(i)))&&['#prev','#next','#undo'].every(i=>vis(Q(i))),'');
 ok('«Anterior», «Siguiente» y «Terminar» no se duplican en el libro: la barra de acciones y la cabecera de «Turnos» no se ven',!vis(Q('#cbacc'))&&!vis(Q('#cbturnos'))&&Q('#cbacc').querySelectorAll('button').length===0);
 ok('la ronda y el turno siguen a la vista en la cabecera',vis(Q('#round'))&&vis(Q('#turn'))&&Q('#round').textContent==='2'&&Q('#turn').textContent==='2/5',Q('#round').textContent+' '+Q('#turn').textContent);
 ok('«En turno» y quién tiene el turno siguen en la cabecera',vis(Q('#who'))&&Q('#who').textContent==='Goblin jefe'&&vis(Q('#nowlbl')));
 ok('el selector de campaña no se toca en el móvil (sigue en la barra fija de abajo, oculto por su CSS de siempre)',nav.contains(Q('#camp')));
 state.lastRoll={v:8,lbl:'perforante · Guerrero goblin'};render();await frame();
 ok('el último daño tirado sigue en la barra fija (como siempre, flotando sobre ella)',nav.contains(Q('#lastroll'))&&vis(Q('#lastroll')));
 Q('#next').click();await cuando('«Siguiente» de la barra fija pasa el turno',()=>state.turnIdx===2);
 ok('y la cabecera sigue la ronda y el turno',Q('#turn').textContent==='3/5'&&Q('#who').textContent==='Thorin Escudo de Roble');
`;
for(const w of [390,360])
  testNav(`mandos del turno a ${w} px (una columna): la barra fija de abajo no cambia y no se duplican en el libro`,{skip,timeout:300000},async()=>{
    await correr(pagina(UNA_COLUMNA),1000,1000,{min:9,iframe:[w,800]});
  });
