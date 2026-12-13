// Mapas tácticos (varios combates a la vez), en el navegador: la tira de pestañas, mover criaturas entre mapas, deshacer, cerrar, recargar, la píldora de la barra,
// el ajuste de mesa, el rol jugador y la pantalla de móvil. El núcleo (datos puros) se prueba en mapas-tacticos.test.mjs.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, los tests se saltan.
// Sin esperas fijas: cada paso espera a su condición con sondeo y tiempo límite (`cuando`), y los desplazamientos se esperan por fotogramas (`reposo`).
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

const mk=(id,name,fac,init,hp)=>({id,name,factionId:fac,init,initBonus:1,hp,maxHp:hp,temp:0,ac:12,conds:[],notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0});
const FAC=[{id:'pj',name:'Jugadores',color:'#3d7bd9',pc:true},{id:'al',name:'Aliados',color:'#3fa266',pc:false},{id:'en',name:'Enemigos',color:'#d0453c',pc:false}];
const EV={lista:[],hecho:{},descartado:{},retorno:{},pend:[],reloj:{acum:0,corre:false,desde:0}};
/* el estado de siempre (antes de los mapas tácticos): sin mapasTacticos, mapaFoco, mapasDormidos ni summary */
const BASE={example:false,factions:FAC,creatures:[mk('a1','Lyra','pj',15,20),mk('a2','Goblin 1','en',12,7),mk('a3','Goblin 2','en',8,7),mk('a4','Orco','en',6,15)],order:['a1','a2','a3','a4'],
  active:true,turnIdx:1,round:3,total:5,skipDead:true,tickDur:true,hpRoll:false,hpMode:'media',iniMode:'tirada',autoRecharge:true,adv:0,lastRoll:null,log:[{r:3,msg:'algo',round:false}],expanded:null,ev:EV};
const dorm=(creatures,activo,ronda)=>({creatures,order:creatures.map(c=>c.id),active:activo,turnIdx:0,round:ronda,total:2,log:[],summary:null,ev:EV,expanded:null});
const DOS={...BASE,mapasTacticos:[{id:'m1',nombre:'Emboscada'},{id:'m2',nombre:'Tras el ladrón'}],mapaFoco:'m1',
  mapasDormidos:{m2:dorm([mk('z1','Rata','en',10,3),mk('z2','Ladrón','en',7,9)],true,2)}};
const LARGO=['Emboscada en el puente viejo','Tras el ladrón por los tejados','Defensa de la torre norte','Combate en la taberna','Huida por las alcantarillas'];
const MOVIL={...BASE,mapasTacticos:LARGO.map((n,i)=>({id:'m'+(i+1),nombre:n})),mapaFoco:'m1',expanded:'a2',
  mapasDormidos:Object.fromEntries(LARGO.slice(1).map((n,i)=>['m'+(i+2),dorm([mk('z'+i,'Rata '+i,'en',10,3)],i%2===0,2+i)]))};

/* Ventana de mesa simulada (en la web no existe): guarda lo que la página le envía */
const SHELL=`window.__env=[];window.__cerr=[];window.__AppShell={platform:'win32',titlebar(){},copias:{carpeta:async()=>'',elegir:async()=>'',guardar:async()=>({ok:true})},imagenes:{carpeta:async()=>'',elegir:async()=>''},audios:{carpeta:async()=>'',elegir:async()=>'',lista:async()=>[]},sonidosWeb:{estado:async()=>({}),guardarClave:async()=>true,buscar:async()=>({ok:false})},actualizar:{estado:async()=>null,buscar(){},instalar(){},abrir(){},onEstado(){}},auth:{abrir:async()=>false,pendiente:async()=>null,onRetorno(){}},mesa:{abrir(){},cerrar(n){window.__cerr.push(n)},enviar(m){window.__env.push(JSON.parse(JSON.stringify(m)))},onEstado(cb){window.__onEstado=cb},onResultado(){}}};`;

/* Antes de la página: errores recogidos, el estado sembrado (salvo al recargar, con ?seguir) y la pantalla del combate */
const head=(st,{shell=false,hash='#combate'}={})=>`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));const __ce=console.error;console.error=(...a)=>{__err.push('console.error: '+a.join(' '));__ce(...a);};
if(!/[?&]seguir=1/.test(location.search)){localStorage.clear();localStorage.setItem('combat-tracker-v1',${JSON.stringify(JSON.stringify(st))});}
location.hash=${JSON.stringify(hash)};${shell?SHELL:''}</script>`;
const FIN='R.err=__err;const p=document.createElement("pre");p.id="__res";p.textContent=JSON.stringify(R);document.body.append(p);';

/* Ayudas dentro de la página. `cuando` espera a la condición (hasta ~6 s) y la anota; `hasta` solo espera; `reposo` espera a que cese el desplazamiento
   (el evento scroll llega con el fotograma, y un desplazamiento pendiente cierra el menú); `frame` espera dos fotogramas reales: con un fetch pendiente (un 404 rápido) el reloj virtual avanza a ritmo real, como hace `__acEsperar` en lib.mjs, y no se adelanta a los fotogramas. */
const COMUN=`const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n,!!v,x]),Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)],
 tabs=()=>QA('#mtlist [role=tab]'),tt=()=>Q('#toast').textContent,kd=(el,k)=>el.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true})),
 frame=async()=>{let f=false;requestAnimationFrame(()=>requestAnimationFrame(()=>{f=true;}));for(let i=0;i<3000&&!f;i++)await fetch('/__acwait').catch(()=>{});},
 reposo=async()=>{let y=-1;for(let i=0;i<40;i++){await frame();if(i>1&&scrollY===y)return;y=scrollY;}},
 hasta=async fn=>{for(let i=0;i<400;i++){try{if(fn())return true;}catch(e){}await wait(15);}return false;},
 cuando=async(n,fn,dx)=>{const v=await hasta(fn);ok(n,v,v?'':(()=>{try{return dx?dx():'';}catch(e){return 'dx: '+e;}})());return v;},
 clic=async sel=>{if(!await hasta(()=>{const b=Q(sel);return b&&!b.disabled;}))throw new Error('no hay (o está desactivado) '+sel);Q(sel).click();},
 deshacer=async()=>{if(!await hasta(()=>Q('#toast .tundo')))throw new Error('no hay aviso con Deshacer: '+tt());Q('#toast .tundo').click();},
 menu=()=>QA('#mtmenu [data-tac=op]');`;

function serve(paginas){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(paginas[u]){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginas[u]);}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}
/* Abre la página en un navegador sin cabeza y devuelve lo que anotó el flujo ({c:[[nombre,bien,detalle]],err:[]}) */
async function correr(paginas,ruta,{min=10}={}){
  const srv=await serve(paginas),prof=mkdtempSync(path.join(os.tmpdir(),'hdm-mt-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=240000','--dump-dom',`http://127.0.0.1:${srv.address().port}${ruta}`],{maxBuffer:64<<20,timeout:170000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]+(c[2]?' → '+c[2]:'')),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=min,'el flujo se quedó a medias ('+R.c.length+')');
    return R;
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
}
const pagina=(st,cuerpo,opts)=>paginaTest(head(st,opts),cuerpo);
const flujo=(cuerpo)=>`<script>(async()=>{${COMUN}
try{${ACCESO_JS}await window.__acEsperar();
 await cuando('el combate se pinta y la tira está a la vista',()=>tabs().length>=1&&!Q('#mtbar').hidden&&document.documentElement.dataset.page==='combate',()=>document.documentElement.dataset.page);
${cuerpo}
}catch(e){__err.push('flujo: '+e+' '+String(e.stack).slice(0,400));}
${FIN}})();</script>`;

/* ---------- 1. Crear, cambiar de pestaña, renombrar, mover, deshacer, cerrar y máximo ---------- */
const FLUJO=`
 ok('un solo mapa: una pestaña, sin ✕, y la lista es un tablist',tabs().length===1&&!Q('[data-tac="cerrar"]')&&Q('#mtlist').getAttribute('role')==='tablist'&&getComputedStyle(Q('#mtbar')).display==='flex');
 ok('pestaña activa con aria-selected y tabindex 0, y dice «Ronda 3»',tabs()[0].getAttribute('aria-selected')==='true'&&tabs()[0].tabIndex===0&&tabs()[0].textContent.includes('Ronda 3'),tabs()[0].textContent);
 ok('objetivos táctiles de 44 px',tabs()[0].getBoundingClientRect().height>=43.5&&Q('#mtnew').getBoundingClientRect().height>=43.5);
 ok('+ Combate activo',!Q('#mtnew').disabled&&Q('#mtnew').textContent.trim()==='+ Combate');
 const antes=JSON.parse(JSON.stringify(state));
 /* con un solo mapa, mover a un mapa nuevo (se deshace de una vez) */
 state.expanded='a2';save();render();
 await cuando('un mapa: el detalle ofrece «Mover a un mapa nuevo…» y «Mover el bando entero…»',()=>{const b=Q('.row[data-id="a2"] [data-tac="mover"]');return b&&b.textContent.includes('Mover a un mapa nuevo')&&Q('.row[data-id="a2"] [data-tac="bando"]');});
 await clic('.row[data-id="a2"] [data-tac="mover"]');
 await cuando('menú abierto con un destino nuevo y Cancelar, y el foco dentro',()=>!Q('#mtmenu').hidden&&menu().length===1&&QA('#mtmenu button').length===2&&menu()[0].textContent.includes('Combate 2')&&Q('#mtmenu').contains(document.activeElement),()=>Q('#mtmenu').textContent);
 kd(Q('#mtmenu'),'Escape');
 await cuando('Esc cierra el menú y devuelve el foco al botón',()=>Q('#mtmenu').hidden&&document.activeElement===Q('.row[data-id="a2"] [data-tac="mover"]'));
 await clic('.row[data-id="a2"] [data-tac="mover"]');await hasta(()=>menu().length===1);menu()[0].click();
 await cuando('mapa nuevo creado y criatura movida; el foco sigue en el primero',()=>state.mapasTacticos.length===2&&state.mapaFoco==='m1'&&!get('a2')&&getAny('a2'),()=>state.mapasTacticos.map(m=>m.nombre)+'');
 await cuando('aviso con Deshacer (role=status) que dice «Goblin 1 pasa a «Combate 2» (mapa nuevo)»',()=>/Goblin 1 pasa a «Combate 2» \\(mapa nuevo\\)/.test(tt())&&!!Q('#toast .tundo')&&Q('#toast').getAttribute('role')==='status',tt);
 await cuando('dos pestañas; la activa sigue siendo la primera y la nueva dice «Sin empezar»',()=>tabs().length===2&&tabs()[0].getAttribute('aria-selected')==='true'&&tabs()[1].textContent.includes('Combate 2')&&tabs()[1].textContent.includes('Sin empezar'),()=>tabs().map(t=>t.textContent)+'');
 ok('en el mapa nuevo la criatura conserva iniciativa y PG',(()=>{const c=getAny('a2');return c.init===12&&c.hp===7;})());
 await deshacer();
 await cuando('deshacer deshace crear y mover de una vez, y el estado vuelve a ser el de antes',()=>state.mapasTacticos.length===1&&state.mapaFoco==='m1'&&!!get('a2')&&MapasTacticos.verificar(state).length===0&&JSON.stringify(state.creatures)===JSON.stringify(antes.creatures)&&JSON.stringify(state.order)===JSON.stringify(antes.order));
 /* + Combate */
 await clic('#mtnew');
 await cuando('+ Combate crea «Combate 2», lo enfoca, le da el foco del teclado y lo anuncia',()=>state.mapasTacticos.length===2&&mtNombre(state.mapaFoco)==='Combate 2'&&tabs()[1].getAttribute('aria-selected')==='true'&&state.creatures.length===0&&document.activeElement===tabs()[1]&&Q('#mtlive').textContent.includes('Combate 2'),()=>document.activeElement.outerHTML.slice(0,90));
 ok('la pestaña activa tiene ✎ y ✕',!!Q('.mtt.on [data-tac=ren]')&&!!Q('.mtt.on [data-tac=cerrar]'));
 ok('aviso «Combate 2 creado» con Deshacer',/«Combate 2» creado/.test(tt())&&!!Q('#toast .tundo'),tt());
 await deshacer();
 await cuando('deshacer crear: vuelve a un mapa y al foco de antes',()=>state.mapasTacticos.length===1&&state.mapaFoco==='m1'&&tabs().length===1);
 await clic('#mtnew');await hasta(()=>state.mapasTacticos.length===2);
 await clic('#mtnew');
 await cuando('nombres sin repetir: Combate, Combate 2, Combate 3',()=>state.mapasTacticos.map(m=>m.nombre).join('|')==='Combate|Combate 2|Combate 3',()=>state.mapasTacticos.map(m=>m.nombre)+'');
 /* cambiar de pestaña con el clic */
 tabs()[0].focus();tabs()[0].click();
 await cuando('clic en una pestaña: enfoca el mapa, repinta el combate y lo dice',()=>state.mapaFoco==='m1'&&state.creatures.length===4&&Q('#round').textContent==='3'&&tabs()[0].getAttribute('aria-selected')==='true'&&document.activeElement===tabs()[0]&&Q('#mtlive').textContent.includes('en foco'),()=>Q('#mtlive').textContent);
 tabs()[1].click();
 await cuando('mapa vacío: sin ronda y sin criaturas en la lista',()=>state.mapaFoco!=='m1'&&Q('#round').textContent==='–'&&Q('#list .empty'),()=>Q('#round').textContent);
 tabs()[0].click();await hasta(()=>state.mapaFoco==='m1');
 /* mover con tres mapas */
 state.expanded='a3';save();render();
 await clic('.row[data-id="a3"] [data-tac="mover"]');
 await cuando('con 3 mapas el menú ofrece los otros dos y uno nuevo, y su título nombra a la criatura',()=>menu().length===3&&/Mover «Goblin 2» a…/.test(Q('#mtmenu .mtq').textContent),()=>menu().map(b=>b.textContent)+'');
 QA('#mtmenu button')[0].focus();kd(Q('#mtmenu'),'ArrowDown');
 ok('flecha abajo mueve el foco dentro del menú',document.activeElement===QA('#mtmenu button')[1]);
 const idDest=state.mapasTacticos[1].id;menu()[0].click();
 await cuando('mover a «Combate 2»: la criatura está en el dormido y el aviso lo dice',()=>!get('a3')&&state.mapasDormidos[idDest].creatures.some(c=>c.id==='a3')&&/Goblin 2 pasa a «Combate 2»/.test(tt()),tt);
 ok('el título de la pestaña cuenta 1 criatura',tabs()[1].title.includes('1 criatura'),tabs()[1].title);
 await deshacer();
 await cuando('deshacer mover: la criatura vuelve y el foco sigue en su mapa; el aviso lo nombra',()=>!!get('a3')&&state.mapaFoco==='m1'&&/Deshecho.* en «Combate»/.test(tt()),tt);
 /* el bando entero */
 state.expanded='a2';save();render();
 await clic('.row[data-id="a2"] [data-tac="bando"]');
 await cuando('título del bando entero (3 criaturas)',()=>/Mover el bando «Enemigos» entero \\(3 criaturas\\) a…/.test(Q('#mtmenu .mtq').textContent),()=>Q('#mtmenu .mtq').textContent);
 menu()[1].click();
 await cuando('bando entero movido a «Combate 3»; Lyra se queda y el turno del origen sigue siendo válido',()=>state.creatures.length===1&&state.creatures[0].id==='a1'&&/3 criaturas pasan a «Combate 3»/.test(tt())&&state.order.length===1&&state.turnIdx===0,()=>tt()+' '+state.creatures.length);
 await deshacer();
 await cuando('deshacer el bando entero de una vez',()=>state.creatures.length===4&&MapasTacticos.verificar(state).length===0);
 /* el teclado de la tira */
 tabs()[0].focus();kd(document.activeElement,'ArrowRight');
 ok('→ mueve el foco a la siguiente y rueda el tabindex',document.activeElement===tabs()[1]&&tabs()[1].tabIndex===0&&tabs()[0].tabIndex===-1);
 ok('→ no activa la pestaña (activación manual)',state.mapaFoco==='m1');
 kd(document.activeElement,'End');ok('Fin va a la última',document.activeElement===tabs()[2]);
 kd(document.activeElement,'ArrowRight');ok('→ da la vuelta',document.activeElement===tabs()[0]);
 kd(document.activeElement,'ArrowLeft');ok('← da la vuelta',document.activeElement===tabs()[2]);
 kd(document.activeElement,'Home');ok('Inicio va a la primera',document.activeElement===tabs()[0]);
 /* renombrar: Intro, ✎, doble clic, F2, Esc, vacío, perder el foco */
 kd(tabs()[0],'Enter');
 await cuando('Intro sobre la activa abre el renombrado en línea con su nombre y etiqueta',()=>{const i=Q('#mtlist input.mtin');return i&&i.value==='Combate'&&document.activeElement===i&&i.getAttribute('aria-label');});
 let inp=Q('#mtlist input.mtin');inp.value='Emboscada';kd(inp,'Enter');
 await cuando('Intro guarda el nombre, quita el campo y devuelve el foco a la pestaña',()=>mtNombre('m1')==='Emboscada'&&!Q('#mtlist input')&&tabs()[0].textContent.includes('Emboscada')&&document.activeElement===tabs()[0]);
 ok('aviso de renombrado con Deshacer',/«Combate» pasa a llamarse «Emboscada»/.test(tt())&&!!Q('#toast .tundo'),tt());
 await deshacer();await cuando('deshacer el renombrado',()=>mtNombre('m1')==='Combate');
 tabs()[0].dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));
 await cuando('doble clic abre el renombrado',()=>!!Q('#mtlist input.mtin'));
 inp=Q('#mtlist input.mtin');inp.value='Otro nombre';kd(inp,'Escape');
 await cuando('Esc cancela: el nombre no cambia y el foco vuelve a la pestaña',()=>mtNombre('m1')==='Combate'&&!Q('#mtlist input')&&document.activeElement===tabs()[0]);
 Q('.mtt.on [data-tac=ren]').click();
 await cuando('el botón ✎ abre el renombrado',()=>!!Q('#mtlist input.mtin'));
 inp=Q('#mtlist input.mtin');inp.value='   ';kd(inp,'Enter');
 await cuando('un nombre vacío no cambia nada',()=>mtNombre('m1')==='Combate'&&!Q('#mtlist input'));
 Q('.mtt.on [data-tac=ren]').click();await hasta(()=>Q('#mtlist input.mtin'));inp=Q('#mtlist input.mtin');inp.value='Por blur';inp.dispatchEvent(new Event('blur'));
 await cuando('perder el foco guarda el nombre',()=>mtNombre('m1')==='Por blur');
 await deshacer();await hasta(()=>mtNombre('m1')==='Combate');
 kd(tabs()[0],'F2');
 await cuando('F2 abre el renombrado',()=>!!Q('#mtlist input.mtin'));
 {const i=Q('#mtlist input.mtin');i.value='xx';render();ok('un render() mientras se edita no pierde el campo',Q('#mtlist input.mtin')===i&&i.value==='xx');}
 kd(Q('#mtlist input.mtin'),'Escape');await hasta(()=>!Q('#mtlist input'));
 /* cerrar un mapa vacío: directo */
 tabs()[2].click();await hasta(()=>state.mapaFoco===state.mapasTacticos[2].id);
 await clic('.mtt.on [data-tac=cerrar]');
 await cuando('cerrar un mapa vacío: directo, con aviso y Deshacer',()=>state.mapasTacticos.length===2&&/«Combate 3» cerrado/.test(tt())&&!!Q('#toast .tundo'),tt);
 await deshacer();
 await cuando('deshacer cerrar: vuelve el mapa y el foco',()=>state.mapasTacticos.length===3&&state.mapaFoco===state.mapasTacticos[2].id);
 /* cerrar uno con criaturas: mover a otro o descartar con confirmación */
 tabs()[0].click();await hasta(()=>state.mapaFoco==='m1');
 state.expanded='a4';save();render();await clic('.row[data-id="a4"] [data-tac="mover"]');await hasta(()=>menu().length===3);menu()[0].click();
 await hasta(()=>!get('a4'));tabs()[1].click();
 await cuando('el segundo mapa tiene 1 criatura (el Orco)',()=>state.creatures.length===1&&state.creatures[0].id==='a4');
 const idCierra=state.mapaFoco;
 await reposo();
 await clic('.mtt.on [data-tac=cerrar]');
 await cuando('cerrar con criaturas: menú con mover a los otros y descartar (con confirmación)',()=>!Q('#mtmenu').hidden&&/tiene 1 criatura/.test(Q('#mtmenu .mtq').textContent)&&menu().length===3&&menu()[2].hasAttribute('data-confirm'),()=>JSON.stringify([Q('#mtmenu').hidden,Q('#mtmenu').textContent,scrollY]));
 menu()[0].click();
 await cuando('mover y cerrar: criatura en el destino, foco en él y aviso',()=>!state.mapasTacticos.some(m=>m.id===idCierra)&&!!get('a4')&&state.mapaFoco==='m1'&&/«Combate 2» cerrado: 1 criatura pasa a «(Combate|Emboscada)»/.test(tt()),()=>tt()+' '+state.mapaFoco);
 await deshacer();
 await cuando('deshacer cerrar devuelve el foco al mapa cerrado con su criatura',()=>state.mapaFoco===idCierra&&state.creatures.length===1&&state.creatures[0].id==='a4'&&MapasTacticos.verificar(state).length===0);
 await clic('.mtt.on [data-tac=cerrar]');await hasta(()=>menu().length===3);menu()[2].click();
 await cuando('descartar pide confirmación con el mecanismo de la app y no cierra aún',()=>!Q('#cpop').hidden&&Q('#cpop').textContent.includes('Descartarlas')&&state.mapasTacticos.some(m=>m.id===idCierra),()=>Q('#cpop').textContent);
 Q('#cpop [data-cp=yes]').click();
 await cuando('confirmado: cerrado y criatura descartada',()=>!state.mapasTacticos.some(m=>m.id===idCierra)&&!getAny('a4')&&/descartada/.test(tt()),tt);
 await deshacer();await cuando('deshacer el descarte devuelve mapa y criatura',()=>!!getAny('a4')&&state.mapaFoco===idCierra);
 await clic('.mtt.on [data-tac=cerrar]');await hasta(()=>!Q('#mtmenu').hidden);kd(Q('#mtmenu'),'Escape');
 await cuando('Esc en el menú de cerrar no cierra nada y devuelve el foco a ✕',()=>Q('#mtmenu').hidden&&state.mapasTacticos.some(m=>m.id===idCierra)&&document.activeElement===Q('.mtt.on [data-tac=cerrar]'),()=>document.activeElement.outerHTML.slice(0,100));
 await clic('.mtt.on [data-tac=cerrar]');await hasta(()=>!Q('#mtmenu').hidden);document.body.click();
 await cuando('un clic fuera cierra el menú',()=>Q('#mtmenu').hidden);
 /* máximo de 12 */
 while(state.mapasTacticos.length<MapasTacticos.MAX_MAPAS)mtCrear('X'+state.mapasTacticos.length);
 render();
 await cuando('en el máximo, + Combate sale desactivado y dice por qué',()=>Q('#mtnew').disabled&&/máximo/.test(Q('#mtnew').title)&&state.mapasTacticos.length===12,()=>Q('#mtnew').title+' '+state.mapasTacticos.length);
 mtNuevoUI();ok('mtNuevoUI no crea más del máximo',state.mapasTacticos.length===MapasTacticos.MAX_MAPAS);
 ok('el máximo es 12',MapasTacticos.MAX_MAPAS===12);
 save();{const g=JSON.parse(Store.get('combat-tracker-v1'));ok('guardado con los 12 mapas y sin incoherencias',g.mapasTacticos.length===12&&MapasTacticos.verificar(g).length===0);}
`;
testNav('mapas tácticos: crear, pestañas, renombrar, mover, deshacer, cerrar y máximo',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:300000},async()=>{
  await correr({'/__p.html':pagina(BASE,flujo(FLUJO))},'/__p.html',{min:55});
});

/* ---------- 1b. Marca de origen: la criatura movida conserva el nombre y lleva «De: <mapa>» en su fila y en la tira de turnos ---------- */
const ORIGEN_ESTADO={...DOS,mapasDormidos:{m2:dorm([mk('z1','Rata','en',10,3),mk('z3','Goblin 1','en',9,7)],true,2)}};   /* en el destino ya hay otro «Goblin 1» */
const ORIGEN=`
 PREFS.efectos=false;
 const fila=id=>Q('.row[data-id="'+id+'"]'),chip=id=>Q('.row[data-id="'+id+'"] .ochip'),ins=id=>Q('#rail .tok[data-id="'+id+'"] .orig'),nom=id=>{const f=fila(id);return f?f.querySelector('.name').firstChild.textContent:null;};
 ok('sin mover nada no hay marcas ni en las filas ni en la tira',QA('.ochip').length===0&&QA('#rail .orig').length===0&&QA('#rail .tok').length===4);
 /* mover «Goblin 1» de «Emboscada» a «Tras el ladrón», donde ya hay otro «Goblin 1» */
 state.expanded='a2';save();render();
 await clic('.row[data-id="a2"] [data-tac="mover"]');await hasta(()=>menu().length===2);
 menu()[0].click();
 await cuando('movida: sigue llamándose «Goblin 1» (sin número), con su marca guardada y el otro «Goblin 1» sin marca',()=>{const c=getAny('a2'),z=getAny('z3');return !get('a2')&&c&&c.name==='Goblin 1'&&z&&z.name==='Goblin 1'&&c.origen&&c.origen.tipo==='mapa'&&c.origen.id==='m1'&&c.origen.nombre==='Emboscada'&&c.origen.ts>0&&!z.origen;},()=>JSON.stringify(getAny('a2')&&getAny('a2').origen));
 tabs()[1].click();await cuando('en foco «Tras el ladrón», con las dos criaturas llamadas igual',()=>state.mapaFoco==='m2'&&nom('a2')==='Goblin 1'&&nom('z3')==='Goblin 1',()=>state.mapaFoco+' '+nom('a2')+' '+nom('z3'));
 await cuando('la fila de la movida lleva el chip «De: Emboscada» con su aviso y la otra no lleva nada',()=>chip('a2')&&/^De: Emboscada/.test(chip('a2').textContent.trim())&&chip('a2').title==='Viene de «Emboscada»'&&!chip('z3'),()=>fila('a2').innerHTML.slice(0,400));
 ok('el chip se ve (no está recortado ni oculto) y cabe en su fila',(()=>{const r=chip('a2').getBoundingClientRect(),f=fila('a2').getBoundingClientRect();return r.width>20&&r.height>=16&&r.right<=f.right+1;})());
 ok('el chip lleva el icono de flecha y un × que se puede leer: «Quitar la marca de origen»',!!chip('a2').querySelector('svg use[href="#i-move"]')&&chip('a2').querySelector('.ox').getAttribute('aria-label')==='Quitar la marca de origen'&&chip('a2').querySelector('.ox').title==='Quitar la marca de origen');
 ok('la tira de turnos lleva una insignia de esquina en la movida, con title y aria-label iguales, y no en la otra',!!ins('a2')&&ins('a2').title==='Viene de «Emboscada»'&&ins('a2').getAttribute('aria-label')==='Viene de «Emboscada»'&&ins('a2').getAttribute('role')==='img'&&!ins('z3')&&QA('#rail .orig').length===1,()=>QA('#rail .tok').map(t=>t.innerHTML.slice(0,60)).join('|'));
 ok('la insignia se ve con tamaño y es de cobalto con latón',(()=>{const r=ins('a2').getBoundingClientRect(),cs=getComputedStyle(ins('a2'));return r.width>=14&&r.height>=14&&cs.backgroundColor==='rgb(42, 79, 140)';})(),()=>getComputedStyle(ins('a2')).backgroundColor);
 ok('el guardado lleva el origen en la criatura y sigue coherente; cargarlo lo devuelve igual',(()=>{save();const g=JSON.parse(Store.get('combat-tracker-v1'));const c=g.mapaFoco==='m2'?g.creatures.find(x=>x.id==='a2'):null;const n=load(),d=n.mapaFoco==='m2'?n.creatures.find(x=>x.id==='a2'):null;return !!c&&c.origen.id==='m1'&&MapasTacticos.verificar(g).length===0&&!!d&&JSON.stringify(d.origen)===JSON.stringify(c.origen);})());
 /* quitar la marca desde la fila: un paso de Deshacer */
 const n0=undoStack.length;
 chip('a2').querySelector('.ox').click();
 await cuando('el × quita la marca de la fila y de la tira, sin tocar el nombre',()=>!chip('a2')&&!ins('a2')&&!getAny('a2').origen&&nom('a2')==='Goblin 1'&&undoStack.length===n0+1,()=>JSON.stringify(getAny('a2').origen)+' '+undoStack.length);
 undo();
 await cuando('Deshacer devuelve la marca en la fila y en la tira',()=>!!chip('a2')&&!!ins('a2')&&getAny('a2').origen.id==='m1'&&undoStack.length===n0,()=>JSON.stringify(getAny('a2').origen));
 /* volver al mapa del que viene: la marca se quita sola; Deshacer lo devuelve a «Tras el ladrón» con la marca */
 mtMover('m2','m1',['a2']);
 await cuando('de vuelta en «Emboscada» no lleva marca (y sigue llamándose igual)',()=>{const c=state.mapasDormidos.m1&&state.mapasDormidos.m1.creatures.find(x=>x.id==='a2');return !!c&&!c.origen&&c.name==='Goblin 1'&&!get('a2');});
 undo();
 await cuando('deshacer el regreso: otra vez en «Tras el ladrón» con la marca',()=>!!get('a2')&&!!get('a2').origen&&get('a2').origen.id==='m1'&&!!chip('a2'),()=>JSON.stringify(getAny('a2')&&getAny('a2').origen));
 /* moverla otra vez a un tercer mapa: el origen es el último mapa del que viene */
 const m3=mtCrear('Tejados');mtMover('m2',m3.id,['a2']);
 await cuando('en el tercer mapa lleva «Tras el ladrón» como origen (no «Emboscada») y el mismo nombre',()=>{const c=getAny('a2');return !!c&&!get('a2')&&c.name==='Goblin 1'&&c.origen&&c.origen.id==='m2'&&c.origen.nombre==='Tras el ladrón';},()=>JSON.stringify(getAny('a2')&&getAny('a2').origen));
 ok('el estado queda coherente al final',MapasTacticos.verificar(state).length===0);
`;
testNav('mapas tácticos: la criatura movida conserva el nombre y lleva la marca «De: …» en la fila y en la tira; se quita y se deshace',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:300000},async()=>{
  await correr({'/__p.html':pagina(ORIGEN_ESTADO,flujo(ORIGEN))},'/__p.html',{min:14});
});

/* ---------- 2. Recargar: todo sigue (dos cargas seguidas de la misma página, la segunda sin sembrar nada) ---------- */
const R1=`
 await clic('#mtnew');
 await cuando('segundo combate creado y en foco',()=>state.mapasTacticos.length===2&&state.mapaFoco!==state.mapasTacticos[0].id);
 kd(tabs()[1],'F2');await hasta(()=>Q('#mtlist input.mtin'));{const i=Q('#mtlist input.mtin');i.value='Persecución';kd(i,'Enter');}
 await cuando('renombrado «Persecución»',()=>mtNombre(state.mapaFoco)==='Persecución');
 tabs()[0].click();await hasta(()=>state.mapaFoco==='m1'||mtNombre(state.mapaFoco)==='Combate');
 const id1=state.mapaFoco;state.expanded='a3';save();render();
 await clic('.row[data-id="a3"] [data-tac="mover"]');await hasta(()=>menu().length===2);menu()[0].click();
 await cuando('Goblin 2 está en «Persecución»',()=>!get('a3')&&getAny('a3')&&mtNombre(state.mapasTacticos[1].id)==='Persecución');
 tabs()[1].click();await cuando('foco en «Persecución»',()=>mtNombre(state.mapaFoco)==='Persecución'&&state.creatures.length===1);
 ok('antes de recargar: el guardado ya tiene los dos mapas y el foco',(()=>{const g=JSON.parse(Store.get('combat-tracker-v1'));return g.mapasTacticos.length===2&&g.mapaFoco===state.mapaFoco&&MapasTacticos.verificar(g).length===0;})());
 R.id1=id1;R.foco=state.mapaFoco;
`;
const R2=`
 await cuando('tras recargar siguen las dos pestañas, con sus nombres y la de «Persecución» en foco',()=>tabs().length===2&&tabs()[1].textContent.includes('Persecución')&&tabs()[1].getAttribute('aria-selected')==='true',()=>tabs().map(t=>t.textContent)+'');
 ok('el foco y el contenido de cada mapa sobreviven',state.creatures.length===1&&state.creatures[0].id==='a3'&&state.mapasDormidos[state.mapasTacticos[0].id].creatures.length===3&&getAny('a2')&&getAny('a4'));
 ok('el mapa dormido conserva su combate (ronda, activo, turno)',(()=>{const d=state.mapasDormidos[state.mapasTacticos[0].id];return d.active===true&&d.round===3&&d.turnIdx===1;})());
 ok('Goblin 2 conserva iniciativa y PG',(()=>{const c=get('a3');return c.init===8&&c.hp===7&&c.maxHp===7;})());
 ok('sin incoherencias tras cargar',MapasTacticos.verificar(state).length===0);
 tabs()[0].click();await cuando('cambiar de pestaña tras recargar funciona',()=>state.creatures.length===3&&Q('#round').textContent==='3');
 /* sincronización de cuenta, copia y restauración: el combate viaja como texto completo, así que bajarlo a otro dispositivo da lo mismo */
 {const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(y=>[y,x[y]])):x);
  save();const sn=spSnapshot().tracker,idD=state.mapasTacticos.find(m=>m.id!==state.mapaFoco).id;
  ok('la sincronización de cuenta lleva los dos mapas completos',!!sn&&sn.mapasTacticos.length===2&&sn.mapaFoco===state.mapaFoco&&sn.mapasDormidos[idD].creatures.length===1,JSON.stringify(sn&&sn.mapasTacticos));
  const texto=JSON.stringify(sn);Store.set(KEY,texto);const n=load();
  ok('guardarlo tal cual y cargarlo (copia y restauración, o bajarlo de la cuenta) da el mismo combate, sin incoherencias',canon(n)===canon(JSON.parse(texto))&&n.mapasTacticos.length===2&&n.mapasDormidos[idD].creatures.length===1&&MapasTacticos.verificar(n).length===0);}
`;
const TOPE=`<script>(async()=>{const esperar=async id=>{for(let i=0;i<4000;i++){const f=document.getElementById(id),d=f&&f.contentDocument,x=d&&d.getElementById('__res');if(x)return JSON.parse(x.textContent);await new Promise(r=>setTimeout(r,25));}return null;};
 const R={c:[],err:[]};
 const f1=document.createElement('iframe');f1.id='f1';f1.src='/__r1.html';f1.style.cssText='width:1000px;height:700px;border:0';document.body.append(f1);
 const a=await esperar('f1');if(a){R.c.push(...a.c);R.err.push(...a.err);}else R.c.push(['la primera carga no terminó',false]);
 f1.remove();
 const f2=document.createElement('iframe');f2.id='f2';f2.src='/__r2.html?seguir=1';f2.style.cssText='width:1000px;height:700px;border:0';document.body.append(f2);
 const b=await esperar('f2');if(b){R.c.push(...b.c);R.err.push(...b.err);}else R.c.push(['la segunda carga no terminó',false]);
 const p=document.createElement('pre');p.id='__res';p.textContent=JSON.stringify(R);document.body.append(p);})();</script>`;
testNav('mapas tácticos: recargar la página conserva mapas, foco, criaturas y combates',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:300000},async()=>{
  await correr({'/__t.html':'<body>'+TOPE,'/__r1.html':pagina(BASE,flujo(R1)),'/__r2.html':pagina(BASE,flujo(R2),{})},'/__t.html',{min:10});
});

/* ---------- 3. Con un solo mapa, lo guardado es lo de siempre más las tres claves y summary:null ---------- */
const EQUIV=`
 const SEED=${JSON.stringify(BASE)},NUEVAS=['mapasTacticos','mapaFoco','mapasDormidos','summary'];
 const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(y=>[y,x[y]])):x);
 const g=()=>JSON.parse(localStorage.getItem('combat-tracker-v1')),sin=o=>{const r={...o};for(const k of NUEVAS)delete r[k];return r;};
 save();let a=g();
 ok('claves guardadas = las de hoy + mapasTacticos, mapaFoco, mapasDormidos y summary (y nada más)',canon(Object.keys(a).sort())===canon([...Object.keys(SEED),...NUEVAS].sort()),Object.keys(a).sort().join());
 ok('todo lo de hoy queda tal cual (criaturas, orden, turno, ronda, registro, eventos…)',canon(sin(a))===canon(SEED),canon(sin(a)).slice(0,200));
 ok('un solo mapa, en foco, sin dormidos y summary:null',a.mapasTacticos.length===1&&a.mapaFoco===a.mapasTacticos[0].id&&canon(a.mapasDormidos)==='{}'&&a.summary===null);
 ok('los metadatos del mapa son solo id, nombre, tipo, mesa, ventana, capa y encId (el encuentro donde se guarda su partida; null si no la tiene)',Object.keys(a.mapasTacticos[0]).sort().join()==='capa,encId,id,mesa,nombre,tipo,ventana'&&a.mapasTacticos[0].encId===null);
 commit(()=>{get('a2').hp-=3;state.log.unshift({r:state.round,msg:'Goblin 1 recibe 3',round:false});},'daño');next();
 const b=g();ok('tras daño y pasar turno sigue siendo la misma forma',canon(Object.keys(b).sort())===canon(Object.keys(a).sort())&&b.turnIdx===2&&get('a2').hp===4);
 undo();undo();
 ok('deshacer dos pasos devuelve exactamente lo guardado al principio',canon(g())===canon(a));
 location.hash='#campana';
 await cuando('ir a otra pantalla no cambia lo guardado',()=>document.documentElement.dataset.page!=='combate'&&canon(g())===canon(a));
`;
testNav('mapas tácticos: con un solo mapa se guarda el estado de siempre más las tres claves y summary:null',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:300000},async()=>{
  await correr({'/__p.html':pagina(BASE,flujo(EQUIV))},'/__p.html',{min:7});
});

/* ---------- 4. Píldora y portada con dos combates en curso ---------- */
const DOSACT={...DOS,mapasDormidos:{m2:dorm([mk('z1','Rata','en',10,3),mk('z2','Ladrón','en',7,9)],true,2)}};
const UNACT={...DOS,mapasDormidos:{m2:dorm([mk('z1','Rata','en',10,3)],false,0)}};
const PILDORA=`
 location.hash='#campana';
 await cuando('fuera del combate, la píldora dice «2 combates en curso»',()=>{const d=Q('#nav-cbpill');return d&&!d.hidden&&d.textContent==='2 combates en curso';},()=>Q('#nav-cbpill')&&Q('#nav-cbpill').textContent);
 ok('el texto de la portada también',combateEnCursoTxt()==='2 combates en curso'&&combateEnCurso().n===2);
 ok('el punto del móvil lo dice para lectores de pantalla',(()=>{const p=Q('.pagenav a.main[href="#campana"] .navdot');return p&&!p.hidden&&/2 combates en curso/.test(p.textContent);})());
 const b=Q('#nav-cbpill');b.click();
 await cuando('la píldora lleva al combate',()=>document.documentElement.dataset.page==='combate');
 state.mapasDormidos.m2.active=false;save();render();location.hash='#campana';
 await cuando('con un solo combate activo, el texto de siempre («Combate · R3 · …»)',()=>{const d=Q('#nav-cbpill');return d&&!d.hidden&&/^Combate · R3/.test(d.textContent)&&combateEnCursoTxt()==='combate en curso, ronda 3';},()=>Q('#nav-cbpill').textContent);
`;
testNav('mapas tácticos: la píldora y la portada dicen «2 combates en curso» con dos combates activos',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:300000},async()=>{
  await correr({'/__p.html':pagina(DOSACT,flujo(PILDORA),{hash:'#combate'})},'/__p.html',{min:4});
});

/* ---------- 5. Ajuste de mesa: sigue o fija (solo escritorio) ---------- */
const nom='m=>(m.lista||[]).map(x=>x.n).join(",")';
const MESA_COMUN=`const env=()=>window.__env,ini=()=>env().filter(m=>m.tipo==='iniciativa'),lim=()=>env().filter(m=>m.tipo==='limpiar'),ult=()=>ini()[ini().length-1],nada=()=>ini().length===0&&lim().length===0,clr=()=>{env().length=0;},nombres=${nom};`;
const MESA=`${MESA_COMUN}
 __onEstado([1,2,3]);
 await cuando('hay dos pestañas y el botón de mesa en la activa, de 44 px y con nombre accesible',()=>tabs().length===2&&!!Q('.mtt.on [data-tac=mesa]')&&Q('.mtt.on [data-tac=mesa]').getBoundingClientRect().height>=43.5&&/Ajuste de mesa de «Emboscada»: sigue al foco/.test(Q('.mtt.on [data-tac=mesa]').getAttribute('aria-label')));
 ok('sin ventanas fijas, las pestañas no dicen «Ventana»',!tabs().some(t=>/Ventana/.test(t.textContent)));
 clr();Q('[data-act=mesaini]').click();
 await cuando('«Mesa» sin fijas manda lo de siempre (abrir, sin ventana ni excepto)',()=>{const m=ult();return m&&m.tipo==='iniciativa'&&m.abrir===true&&!('ventana' in m)&&!('excepto' in m)&&Object.keys(m).sort().join()==='abrir,activo,cuenta,lista,ronda,tipo'&&nombres(m)==='Lyra,Goblin 1,Goblin 2,Orco';},()=>JSON.stringify(ult()).slice(0,200));
 ok('lo que va a la mesa no lleva PG, CA ni notas',ini().every(m=>m.lista.every(x=>Object.keys(x).sort().join()==='actual,caido,color,n,oculto,tok')));
 clr();tabs()[1].click();
 await cuando('cambiar a otro mapa «sigue»: su orden va a las ventanas, sin ventana ni excepto',()=>ini().length>=1&&ini().every(m=>nombres(m)==='Rata,Ladrón'&&!('ventana' in m)&&!('excepto' in m)),()=>JSON.stringify(env()).slice(0,300));
 clr();await clic('.mtt.on [data-tac=mesa]');
 await cuando('menú de mesa: «sigue» y las 8 ventanas, de 44 px, con las abiertas marcadas',()=>{const its=menu();return !Q('#mtmenu').hidden&&its.length===9&&/Sigue al foco/.test(its[0].textContent)&&its[0].textContent.startsWith('● ')&&/ventana 8/.test(its[8].textContent)&&/ventana 2 \\(abierta\\)/.test(its[2].textContent)&&!/ventana 4 \\(abierta\\)/.test(its[4].textContent)&&QA('#mtmenu button').every(b=>b.getBoundingClientRect().height>=43.5);},()=>QA('#mtmenu button').map(b=>b.textContent)+'');
 menu()[2].click();
 await cuando('queda fija en la ventana 2, con aviso y Deshacer, y la pestaña lo dice',()=>state.mapasTacticos[1].mesa==='fija'&&state.mapasTacticos[1].ventana===2&&/queda fija en la ventana 2/.test(tt())&&!!Q('#toast .tundo')&&/Ventana 2/.test(tabs()[1].textContent)&&!/Ventana/.test(tabs()[0].textContent),tt);
 await cuando('al fijar, su orden va a la ventana 2 y solo a ella',()=>{const f=ini().filter(m=>m.ventana===2);return f.length>=1&&nombres(f[f.length-1])==='Rata,Ladrón'&&f[f.length-1].abrir===false&&ini().every(m=>m.ventana===2||(m.excepto&&m.excepto.includes(2)));},()=>JSON.stringify(env()).slice(0,400));
 clr();commit(()=>{state.order=[...state.order].reverse();},'orden');
 await cuando('con el foco en el mapa fijo, sus cambios van solo a la ventana 2',()=>ini().length>=1&&ini().every(m=>m.ventana===2&&nombres(m)==='Ladrón,Rata'&&!m.abrir),()=>JSON.stringify(env()).slice(0,300));
 clr();render();await frame();ok('un render sin cambios no repite el envío',ini().length===0);
 clr();tabs()[0].click();
 await cuando('foco en un mapa «sigue» con la ventana 2 fijada: su orden va a las demás ventanas (excepto la 2)',()=>ini().length>=1&&ini().every(m=>m.ventana==='todas'&&JSON.stringify(m.excepto)==='[2]'&&nombres(m)==='Lyra,Goblin 1,Goblin 2,Orco'),()=>JSON.stringify(env()).slice(0,300));
 ok('y nunca llega a la ventana 2 el orden de este mapa',!ini().some(m=>m.ventana===2));
 clr();mtMover('m1','m2',['a4']);
 await cuando('el mapa fijo dormido que cambia manda a su ventana el orden nuevo (con el Orco), y el mapa «sigue» el suyo sin él',()=>{const dz=ini().filter(m=>m.ventana===2);return dz.length>=1&&/Orco/.test(nombres(dz[dz.length-1]))&&ini().filter(m=>m.ventana==='todas').every(m=>!/Orco/.test(nombres(m)));},()=>JSON.stringify(env()).slice(0,400));
 undo();
 await cuando('deshacer el movimiento restaura el orden de la ventana 2',()=>{const dz=ini().filter(m=>m.ventana===2);return dz.length>=2&&!/Orco/.test(nombres(dz[dz.length-1]));});
 clr();const antesU=undoStack.length,jsonAntes=JSON.stringify(state.mapasTacticos),rc=mtMesaAjusta('m1','fija',2);
 ok('fijar una ventana ocupada se rechaza sin tocar nada',!rc.ok&&rc.error==='ventana ocupada'&&rc.por==='m2'&&undoStack.length===antesU&&JSON.stringify(state.mapasTacticos)===jsonAntes&&nada(),JSON.stringify(rc));
 await clic('.mtt.on [data-tac=mesa]');
 await cuando('en el menú, la ventana ocupada sale desactivada y dice quién la tiene',()=>{const its=menu();return its.length===9&&its[2].disabled&&/fijada por «Tras el ladrón»/.test(its[2].textContent)&&!its[1].disabled&&!its[3].disabled;},()=>menu().map(b=>b.textContent)+'');
 await clic('#mtmenu [data-tac=menucancel]');
 ok('ventana no válida, ajuste desconocido o mapa inexistente se rechazan sin tocar nada',!mtMesaAjusta('m1','fija',9).ok&&!mtMesaAjusta('m1','fija',0).ok&&!mtMesaAjusta('m1','xx',1).ok&&!mtMesaAjusta('nada','sigue').ok&&undoStack.length===antesU);
 tabs()[1].click();await hasta(()=>state.mapaFoco==='m2');clr();
 Q('[data-act=mesaini]').click();
 await cuando('«Mesa» con el foco en un mapa fijo abre solo en su ventana',()=>{const m=ult();return m&&m.tipo==='iniciativa'&&m.abrir===true&&m.ventana===2&&/Rata/.test(nombres(m))&&/en la ventana 2/.test(tt());},()=>JSON.stringify(ult()).slice(0,200));
 clr();commit(()=>{state.active=false;},'fin');
 await cuando('terminar el combate del mapa fijo limpia solo su ventana',()=>lim().length===1&&lim()[0].ventana===2&&ini().length===0,()=>JSON.stringify(env()).slice(0,300));
 clr();render();await frame();ok('y no sigue enviando nada',nada(),JSON.stringify(env()).slice(0,200));
 undo();await hasta(()=>state.mapasDormidos.m1||state.active);
 clr();Q('[data-act=mesaini]').click();await hasta(()=>ini().length);clr();
 mtCerrar('m2','m1');
 await cuando('cerrar el mapa fijo limpia solo su ventana y deja un solo mapa sin botón de mesa',()=>state.mapasTacticos.length===1&&lim().length===1&&lim()[0].ventana===2&&!Q('[data-tac=mesa]'),()=>JSON.stringify(env()).slice(0,300));
 undo();
 await cuando('deshacer el cierre devuelve el mapa fijo',()=>state.mapasTacticos.length===2&&state.mapasTacticos[1].mesa==='fija'&&MapasTacticos.verificar(state).length===0);
 clr();Q('[data-act=mesaini]').click();await hasta(()=>ini().length);clr();
 mtMesaHaz('m2','sigue');
 await cuando('volver a «sigue» limpia su ventana, la libera y lo dice',()=>state.mapasTacticos[1].mesa==='sigue'&&lim().some(m=>m.ventana===2)&&/vuelve a seguir al foco/.test(tt()),()=>JSON.stringify(env()).slice(0,300));
 clr();render();await frame();ok('sin fijas, otra vez sin ventana ni excepto',ini().every(m=>!('ventana' in m)&&!('excepto' in m)));
 mtMesaAjusta('m2','fija',3);clr();__onEstado([1,2]);__onEstado([1,2,3]);
 await cuando('una ventana fija que se cierra y se reabre recibe su orden',()=>ini().some(m=>m.ventana===3&&/Rata/.test(nombres(m))),()=>JSON.stringify(env()).slice(0,300));
 Q('.mtt.on [data-tac=mesa]').focus();Q('.mtt.on [data-tac=mesa]').click();await hasta(()=>!Q('#mtmenu').hidden);kd(Q('#mtmenu'),'Escape');
 ok('el menú de mesa devuelve el foco al botón con Esc',Q('#mtmenu').hidden&&document.activeElement===Q('.mtt.on [data-tac=mesa]'));
`;
const MESA1=`${MESA_COMUN}
 __onEstado([1]);
 ok('un solo mapa: sin botón de mesa',tabs().length===1&&!Q('[data-tac=mesa]'));
 clr();Q('[data-act=mesaini]').click();
 await cuando('un solo mapa: «Mesa» manda exactamente lo de siempre',()=>{const a=ult();return a&&a.abrir===true&&Object.keys(a).sort().join()==='abrir,activo,cuenta,lista,ronda,tipo';});
 clr();render();await frame();
 ok('un solo mapa: cada render manda lo de siempre (sin abrir, sin ventana ni excepto)',ini().length>=1&&ini().every(m=>m.abrir===false&&Object.keys(m).sort().join()==='abrir,activo,cuenta,lista,ronda,tipo'),JSON.stringify(env().map(m=>({...m,lista:m.lista&&m.lista.length}))));
 clr();commit(()=>{state.active=false;},'fin');
 await cuando('un solo mapa: terminar el combate limpia sin ventana, como antes',()=>lim().length===1&&!('ventana' in lim()[0])&&Object.keys(lim()[0]).join()==='tipo',()=>JSON.stringify(env()).slice(0,200));
`;
const WEB=`
 await cuando('web: el botón de mesa está desactivado y explica por qué',()=>{const b=Q('.mtt.on [data-tac=mesa]');return b&&b.getAttribute('aria-disabled')==='true'&&b.title==='La ventana de mesa solo existe en la app de escritorio'&&/solo existe en la app de escritorio/.test(b.getAttribute('aria-label'));},()=>Q('.mtt.on [data-tac=mesa]')&&Q('.mtt.on [data-tac=mesa]').outerHTML.slice(0,200));
 const j=JSON.stringify(state.mapasTacticos);Q('.mtt.on [data-tac=mesa]').click();
 await cuando('web: pulsarlo explica y no abre menú ni cambia nada',()=>/solo existe en la app de escritorio/.test(tt())&&Q('#mtmenu').hidden&&JSON.stringify(state.mapasTacticos)===j,tt);
 ok('web: el ajuste se rechaza',!mtMesaAjusta('m1','fija',1).ok);
 render();ok('web: pintar sin AppShell no falla',true);
`;
/* las tres páginas (dos mapas con la ventana de mesa, un solo mapa con ella y la web sin ella) van una tras otra en marcos dentro del MISMO navegador:
   un solo arranque en vez de tres. Cada comprobación lleva delante el nombre de su página. Los marcos miden 800×600, la ventana por defecto del navegador
   sin cabeza en que corrían por separado: por debajo de 900 px no hay efecto de libro al arrancar (a 1000 px, sus clones repetían las pestañas de #mtlist) */
const SERIE=rutas=>`<script>(async()=>{const esperar=async id=>{for(let i=0;i<4000;i++){const f=document.getElementById(id),d=f&&f.contentDocument,x=d&&d.getElementById('__res');if(x)return JSON.parse(x.textContent);await new Promise(r=>setTimeout(r,25));}return null;};
 const R={c:[],err:[]},rutas=${JSON.stringify(rutas)};
 for(let i=0;i<rutas.length;i++){const [ruta,pre]=rutas[i],f=document.createElement('iframe');f.id='f'+i;f.src=ruta;f.style.cssText='width:800px;height:600px;border:0';document.body.append(f);
  const a=await esperar(f.id);if(a){R.c.push(...a.c.map(c=>[pre+': '+c[0],c[1],c[2]]));R.err.push(...a.err.map(e=>pre+': '+e));}else R.c.push([pre+': la página no terminó',false]);
  f.remove();}
 const p=document.createElement('pre');p.id='__res';p.textContent=JSON.stringify(R);document.body.append(p);})();</script>`;
testNav('mapas tácticos: ajuste de mesa «sigue» o «fija» con la ventana de mesa del escritorio, con un solo mapa la mesa recibe lo de siempre, y en la web aparece desactivado con su aviso',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:300000},async()=>{
  const R=await correr({'/__s.html':'<body>'+SERIE([['/__mesa.html','dos mapas, escritorio'],['/__mesa1.html','un solo mapa, escritorio'],['/__web.html','web']]),
    '/__mesa.html':pagina(DOS,flujo(MESA),{shell:true}),'/__mesa1.html':pagina(BASE,flujo(MESA1),{shell:true}),'/__web.html':pagina(DOS,flujo(WEB))},'/__s.html',{min:32});
  for(const [pre,min] of [['dos mapas, escritorio',25],['un solo mapa, escritorio',4],['web',3]])
    assert.ok(R.c.filter(c=>c[0].startsWith(pre+': ')).length>=min,'el flujo «'+pre+'» se quedó a medias');
});

/* ---------- 6. Rol jugador: ni tira, ni botones, ni claves del combate ---------- */
const JUGADOR=`
 ok('de máster se ve la tira y las acciones de mover',!Q('#mtbar').hidden&&tabs().length===2&&!!Q('[data-tac=tab]'));
 const act=Store.campaigns.active();Store.campaigns.setRol(act,'jugador');state.expanded='a1';render();
 await cuando('rol jugador: la tira se oculta y queda vacía',()=>Q('#mtbar').hidden&&Q('#mtlist').innerHTML==='');
 ok('rol jugador: ningún botón ni pestaña de mapas tácticos a la vista (tira, mover, bando, cerrar, mesa)',QA('[data-tac]').every(b=>b.getClientRects().length===0)&&!QA('[data-tac]').some(b=>b.dataset.tac!=='nuevo'));
 ok('rol jugador: ni la píldora ni el punto de combate',(()=>{const d=Q('#nav-cbpill');return !d||d.hidden;})());
 const snap=scSnapshot(),txt=JSON.stringify(snap),claves=Object.keys(snap);
 ok('lo que se comparte con la campaña no lleva ninguna clave del combate',!claves.some(k=>/tracker|combat|mapas|mapa-foco|dormid/i.test(k))&&!/mapasTacticos|mapasDormidos|mapaFoco/.test(txt),claves.join());
 ok('ni los nombres de las criaturas de ningún mapa (ni el foco ni los dormidos)',!/Goblin|Orco|Rata|Ladrón|Lyra/.test(txt),txt.slice(0,200));
 ok('la clave del combate solo está en la sincronía de la cuenta propia (SYNC_KEYS), no en lo que se comparte con la campaña',SYNC_KEYS.tracker===KEY&&!claves.includes(KEY)&&!claves.some(k=>k.startsWith('combat')));
 // B6: el jugador entra en la campaña con un personaje suyo unido (aquí, el de su diario); sin él vería el aviso para unir uno (data-page «unir»)
 {if(!pjCargado)pjLoad();const f=Ficha.norm({id:'cj1',nombre:'Tor',origen:'campana',campana:act,car:{fue:14,des:12,con:14,int:8,sab:10,car:10},niveles:[{c:'guerrero',hp:10}],hp:12});
  PJC.push(f);Store.set('camp-fichas-v1',JSON.stringify(PJC));diaPon(f.id,{cap:[{id:'d1',t:'Origen',x:'.',f:'2026-11-27',c:'Personaje'}],sem:1});}
 location.hash='#campana';
 await cuando('rol jugador: la campaña sí se abre',()=>document.documentElement.dataset.page==='campana',()=>document.documentElement.dataset.page);
 location.hash='#combate';
 await cuando('rol jugador: la pantalla del combate no se abre (le devuelve al inicio)',()=>document.documentElement.dataset.page!=='combate'&&location.hash==='#inicio',()=>document.documentElement.dataset.page+' '+location.hash);
 Store.campaigns.setRol(act,'master');render();
 await cuando('al volver a máster reaparece la tira',()=>!Q('#mtbar').hidden&&tabs().length===2);
`;
testNav('mapas tácticos: con rol jugador no se ve ni se comparte nada del combate',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:300000},async()=>{
  await correr({'/__p.html':pagina(DOS,flujo(JUGADOR))},'/__p.html',{min:7});
});

/* ---------- 7. Móvil de 390 px: sin desbordamiento horizontal (la página va en un iframe de 390 px; el navegador sin cabeza no baja de ~500) ---------- */
const MOVIL_FLUJO=`
 const W=innerWidth,de=document.documentElement,evs=[];
 for(const t of ['scroll','resize','hashchange'])addEventListener(t,()=>evs.push(t+'@'+Math.round(performance.now())+':'+Math.round(scrollY)),{passive:true});
 ok('ventana móvil de 390 px',W===390,String(W));
 ok('5 mapas en la tira',tabs().length===5);
 ok('sin desbordamiento horizontal de la página',de.scrollWidth<=W,de.scrollWidth+' > '+W);
 const bar=Q('#mtbar').getBoundingClientRect(),nb=Q('#mtnew').getBoundingClientRect(),li=Q('#mtlist');
 ok('la tira y + Combate caben en la ventana',bar.right<=W+0.5&&bar.left>=-0.5&&nb.right<=W+0.5&&nb.width>0,bar.left+' '+bar.right+' '+nb.right);
 ok('la lista de pestañas hace scroll horizontal propio',li.scrollWidth>li.clientWidth&&getComputedStyle(li).overflowX==='auto',li.scrollWidth+' '+li.clientWidth);
 ok('la pestaña activa se ve tras pintar',(()=>{const r=tabs()[0].getBoundingClientRect();return r.left>=-0.5&&r.right<=W+0.5;})());
 tabs()[4].click();
 await cuando('al enfocar una pestaña lejana se desplaza hasta ella y no desborda',()=>{const r=tabs()[4].getBoundingClientRect();return state.mapaFoco==='m5'&&r.left>=-0.5&&r.right<=W+0.5&&de.scrollWidth<=W;},()=>JSON.stringify([li.scrollLeft,li.scrollWidth,li.clientWidth,tabs()[4].getBoundingClientRect().left,tabs()[4].getBoundingClientRect().right,W]));
 tabs()[0].click();await hasta(()=>state.mapaFoco==='m1');
 const bt=await hasta(()=>Q('.row[data-id="a2"] [data-tac="mover"]'))&&Q('.row[data-id="a2"] [data-tac="mover"]');
 ok('el botón de mover existe en móvil',!!bt);
 if(bt){bt.scrollIntoView({block:'center'});await reposo();
  const r=bt.getBoundingClientRect();ok('el botón de mover queda dentro de la ventana',r.left>=-0.5&&r.right<=W+0.5,r.left+' '+r.right);
  /* el botón se vuelve a buscar en cada intento: un render que llegue tarde (sondeos de la cuenta) sustituye las filas y el clic caería en un botón ya retirado */
  for(let k=0;k<6&&Q('#mtmenu').hidden;k++){const b=Q('.row[data-id="a2"] [data-tac="mover"]');if(b){b.scrollIntoView({block:'center'});await reposo();b.click();evs.push('clic@'+Math.round(performance.now()));}await hasta(()=>!Q('#mtmenu').hidden,40);}
  await cuando('el menú se abre con 4 destinos y uno nuevo, y cabe en la ventana',()=>{const m=Q('#mtmenu').getBoundingClientRect();return !Q('#mtmenu').hidden&&menu().length===5&&m.left>=-0.5&&m.right<=W+0.5&&m.top>=-0.5&&m.bottom<=innerHeight+0.5;},()=>JSON.stringify([Q('#mtmenu').hidden,menu().length,scrollY,evs]));
  ok('los botones del menú miden 44 px o más',QA('#mtmenu button').every(b=>b.getBoundingClientRect().height>=43.5));
  ok('sin desbordamiento con el menú abierto',de.scrollWidth<=W);}
 ok('los botones del detalle no se salen',QA('.rdet .inline .btn').every(b=>b.getBoundingClientRect().right<=W+0.5));
 ok('un nombre largo se recorta en la pestaña',tabs()[0].getBoundingClientRect().width<=212,String(tabs()[0].getBoundingClientRect().width));
`;
const HOSTMOVIL=`<body style="margin:0"><iframe id="f" src="/__m.html" style="width:390px;height:800px;border:0"></iframe><script>(async()=>{for(let i=0;i<4000;i++){await new Promise(r=>setTimeout(r,25));const d=document.getElementById('f').contentDocument,x=d&&d.getElementById('__res');if(x){const p=document.createElement('pre');p.id='__res';p.textContent=x.textContent;document.body.append(p);return;}}})();</script>`;
testNav('mapas tácticos: en móvil (390 px) la tira y el menú no desbordan',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:300000},async()=>{
  await correr({'/__h.html':HOSTMOVIL,'/__m.html':pagina(MOVIL,flujo(MOVIL_FLUJO))},'/__h.html',{min:14});
});
