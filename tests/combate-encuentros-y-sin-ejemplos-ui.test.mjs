// Sin datos de ejemplo y encuentros guardados al empezar un combate nuevo, en el navegador.
//  - Ninguna pantalla ofrece ya «Insertar datos de ejemplo», «Probar con datos de ejemplo» ni «Crear tablas de ejemplo»; el botón de borrar los restos de
//    ejemplo (cuenta → Datos de ejemplo) solo sale si quedan restos.
//  - «+ Combate» y «Nuevo encuentro» preguntan «¿Cargar un encuentro guardado?» solo si hay encuentros guardados; el combate vacío ofrece siempre «Cargar un
//    encuentro guardado…» (sin ninguno, el menú lo dice: ver combate-barra-iniciativa-ui).
// Dos pasadas: 1440×900 (libro del combate) y 390×844. Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, se saltan.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,PAGE,ACCESO_JS,testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

test('el código ya no trae los puntos de entrada de los datos de ejemplo, pero conserva la limpieza de los restos',()=>{
  assert.ok(!/acexample|tbexamples|insertExamples|exampleTables|examplePCs|examplePreset|Probar con datos de ejemplo|Insertar datos de ejemplo|Crear tablas de ejemplo/.test(PAGE.replace(/<li>[^\n]*<\/li>/g,'')),
    'quedan puntos de entrada de los datos de ejemplo');
  assert.ok(!/id="example"/.test(PAGE),'queda el aviso #example del combate');
  assert.match(PAGE,/case 'acexdel':\{if\(!hasExamples\(\)\)break;removeExamples\(\)/,'la limpieza de los restos sigue');
  assert.match(PAGE,/id="ac-ex" hidden/,'el bloque de borrar los restos nace oculto');
});

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();location.hash='#combate';</script>`;

const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n,!!v,x]),Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)];
  const hasta=async fn=>{for(let i=0;i<400;i++){try{if(fn())return true;}catch(e){}await wait(15);}return false;};
  const cuando=async(n,fn,dx)=>{const v=await hasta(fn);ok(n,v,v?'':(()=>{try{return dx?dx():'';}catch(e){return 'dx: '+e;}})());return v;};
  const clic=async sel=>{if(!await hasta(()=>{const b=Q(sel);return b&&!b.disabled;}))throw new Error('no hay '+sel);Q(sel).click();};
  const kd=(el,k)=>el.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
  const menuAbierto=()=>!Q('#mtmenu').hidden;
  const opciones=()=>QA('#mtmenu [data-tac=op]');
  const noPJ=()=>state.creatures.filter(c=>!c.pcId&&!isPC(c)).map(c=>c.name);
  const cierraAc=()=>{const ac=document.getElementById('acctmodal');if(ac){ac.hidden=true;syncModalOpen();}};   /* acClose no cierra mientras el acceso sea obligatorio */
  const armado=sel=>{const b=Q(sel);b.dataset.armed='1';b.click();};   /* los botones con data-confirm: se salta la ventanita de confirmar */
  const preset=(id,n,nombres)=>({id,n,items:nombres.map(x=>({tpl:null,name:x,fname:'Enemigos',fcolor:'#d0453c',maxHp:10,ac:15,initBonus:2,notes:''}))});
  try{
    ${ACCESO_JS}await window.__acEsperar();
    await cuando('el combate se pinta',()=>document.documentElement.dataset.page==='combate'&&!!Q('#list')&&!!Q('#mtnew'),()=>document.documentElement.dataset.page);
    if(innerWidth>=900)PREFS.efectos=false;
    PREFS.bandejaDados=false;
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=document.getElementById('intro');if(it)it.hidden=true;await wait(100);}
    /* ---- sin ningún dato de ejemplo en ninguna pantalla */
    ok('el combate vacío no ofrece datos de ejemplo ni el aviso de «combate de ejemplo»',!Q('[data-act=acexample]')&&!Q('[data-act=tbexamples]')&&!Q('#example')&&!/ejemplo/i.test(Q('#list').textContent));
    ok('el combate vacío sigue diciendo algo útil',/El campo de batalla está en calma/.test(Q('#list').textContent)&&/Añadir criatura/.test(Q('#list').textContent));
    ok('sin encuentros guardados, el combate vacío sigue ofreciendo cargar uno (el menú dice que no hay; se prueba en combate-barra-iniciativa-ui)',PRESETS.length===0&&!!Q('#list [data-act=encpick]')&&!!Q('.listhead [data-act=encpick]'));
    ok('sin restos de ejemplo no hay nada de ejemplos en la cuenta',!hasExamples()&&(()=>{acOpen('me');return Q('#ac-ex').hidden&&!Q('[data-act=acexample]');})());
    cierraAc();await wait(100);
    for(const h of ['#inicio','#compendio/tablas','#personajes','#campana']){location.hash=h;await wait(500);ok('sin botones de ejemplo en '+h,!Q('[data-act=acexample]')&&!Q('[data-act=tbexamples]'));}
    location.hash='#combate';await wait(400);
    /* ---- 0 encuentros guardados: «+ Combate» y «Nuevo encuentro» no preguntan */
    await clic('#mtnew');
    await cuando('«+ Combate» sin encuentros guardados: crea el combate y no sale ninguna pregunta',()=>state.mapasTacticos.length===2&&!menuAbierto());
    armado('[data-act=newenc]');await wait(300);
    ok('«Nuevo encuentro» sin encuentros guardados tampoco pregunta',!menuAbierto());
    /* ---- con encuentros guardados */
    PRESETS.push(preset('e1','Emboscada goblin',['Goblin 1','Goblin 2','Jefe goblin']),preset('e2','Patrulla de lobos',['Lobo 1','Lobo 2']));savePresets();render();
    await cuando('el combate vacío ofrece «Cargar un encuentro guardado…»',()=>!!Q('#list [data-act=encpick]')&&Q('#list [data-act=encpick]').textContent.trim()==='Cargar un encuentro guardado…',()=>Q('#list').innerHTML);
    ok('el botón del combate vacío mide 44 px',Q('#list [data-act=encpick]').getBoundingClientRect().height>=43.5);
    await clic('#list [data-act=encpick]');
    await cuando('la lista: título, un botón por encuentro con su nombre y nº de criaturas, y Cancelar; el foco dentro',()=>menuAbierto()&&opciones().length===2&&Q('#mtmenu .mtq').textContent==='¿Cargar un encuentro guardado?'
      &&opciones()[0].textContent==='Emboscada goblin · 3 criaturas'&&opciones()[1].textContent==='Patrulla de lobos · 2 criaturas'&&QA('#mtmenu button').length===3&&Q('#mtmenu [data-tac=menucancel]').textContent==='Cancelar'&&Q('#mtmenu').contains(document.activeElement),()=>Q('#mtmenu').textContent+' | foco: '+document.activeElement.outerHTML.slice(0,80)+' | hidden '+Q('#mtmenu').hidden+' '+JSON.stringify(Q('#mtmenu').getBoundingClientRect()));
    ok('accesible: role=dialog con nombre y botones de 44 px',Q('#mtmenu').getAttribute('role')==='dialog'&&!!Q('#mtmenu').getAttribute('aria-label')&&QA('#mtmenu button').every(b=>b.getBoundingClientRect().height>=43.5));
    kd(Q('#mtmenu'),'Escape');
    await cuando('Esc cierra la lista sin cargar nada y devuelve el foco al botón',()=>!menuAbierto()&&noPJ().length===0&&document.activeElement===Q('#list [data-act=encpick]'));
    await clic('#list [data-act=encpick]');await hasta(()=>opciones().length===2);opciones()[1].click();
    await cuando('elegir uno desde el combate vacío carga sus criaturas',()=>!menuAbierto()&&noPJ().join()==='Lobo 1,Lobo 2'&&!Q('#list [data-act=encpick]'),()=>noPJ()+'');
    /* ---- «+ Combate» con encuentros guardados */
    const mapas0=state.mapasTacticos.length;
    await clic('#mtnew');
    await cuando('«+ Combate» crea el combate vacío y pregunta si cargar un encuentro, con «Empezar vacío»',()=>state.mapasTacticos.length===mapas0+1&&state.creatures.length===0&&menuAbierto()&&opciones().length===2&&Q('#mtmenu [data-tac=menucancel]').textContent==='Empezar vacío'&&Q('#mtmenu').contains(document.activeElement),()=>Q('#mtmenu').textContent);
    {const r=Q('#mtmenu').getBoundingClientRect();ok('la pregunta queda dentro de la pantalla',r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,JSON.stringify(r));}
    Q('#mtmenu [data-tac=menucancel]').click();
    await cuando('«Empezar vacío» no carga nada y cierra la pregunta',()=>!menuAbierto()&&state.creatures.length===0);
    await clic('#mtnew');await cuando('otro «+ Combate» vuelve a preguntar',()=>state.mapasTacticos.length===mapas0+2&&menuAbierto()&&opciones().length===2);
    const antes=state.mapasTacticos.length;
    opciones()[0].click();
    await cuando('elegir un encuentro lo carga en el combate recién creado (que sigue en foco)',()=>!menuAbierto()&&noPJ().join()==='Goblin 1,Goblin 2,Jefe goblin'&&state.mapasTacticos.length===antes&&mtNombre(state.mapaFoco)==='Combate '+(mapas0+2),()=>noPJ()+' '+mtNombre(state.mapaFoco));
    ok('las criaturas del encuentro traen iniciativa, PG y CA',state.creatures.every(c=>typeof c.init==='number'&&c.hp===10&&c.ac===15));
    undo();
    await cuando('un solo deshacer quita la carga y la creación del combate (el foco vuelve al anterior)',()=>state.mapasTacticos.length===mapas0+1&&mtNombre(state.mapaFoco)==='Combate '+(mapas0+1)&&noPJ().length===0,()=>state.mapasTacticos.map(m=>m.nombre)+' '+mtNombre(state.mapaFoco)+' '+noPJ());
    /* ---- «Nuevo encuentro» con encuentros guardados (en «Combate 2», que tiene los lobos) */
    mtEnfocar(state.mapasTacticos.find(m=>m.nombre==='Combate 2').id);
    await cuando('(el combate con los lobos en foco)',()=>noPJ().join()==='Lobo 1,Lobo 2');
    armado('[data-act=newenc]');
    await cuando('«Nuevo encuentro» deja el combate sin criaturas y pregunta si cargar uno guardado',()=>menuAbierto()&&noPJ().length===0&&opciones().length===2&&Q('#mtmenu [data-tac=menucancel]').textContent==='Empezar vacío'&&Q('#mtmenu .mtq').textContent==='¿Cargar un encuentro guardado?');
    {const r=Q('#mtmenu').getBoundingClientRect();ok('también dentro de la pantalla, sin botón al que anclarse',r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,JSON.stringify(r));}
    Q('#mtmenu [data-tac=menucancel]').click();
    await cuando('«Empezar vacío»: no se carga nada',()=>!menuAbierto()&&noPJ().length===0);
    undo();
    await cuando('(se deshace el «Nuevo encuentro» vacío: vuelven los lobos)',()=>noPJ().join()==='Lobo 1,Lobo 2',()=>noPJ()+'');
    armado('[data-act=newenc]');await hasta(()=>menuAbierto()&&noPJ().length===0);
    opciones()[0].click();
    await cuando('«Nuevo encuentro» + elegir uno: carga sus criaturas',()=>!menuAbierto()&&noPJ().join()==='Goblin 1,Goblin 2,Jefe goblin',()=>noPJ()+'');
    undo();
    await cuando('un solo deshacer quita la carga y el «Nuevo encuentro»: vuelven los lobos',()=>noPJ().join()==='Lobo 1,Lobo 2',()=>noPJ()+'');
    /* ---- el jugador nunca recibe la pregunta */
    ok('el jugador no ve el botón de cargar ni la lista (esJug lo corta)',(()=>{Store.campaigns.setRol(Store.campaigns.active(),'jugador');const v=esJug();const r=mtEncElegir(null,{nuevo:true});Store.campaigns.setRol(Store.campaigns.active(),'master');return v===true&&r===false&&!menuAbierto();})());
    /* ---- restos de ejemplo guardados: el botón de borrarlos aparece y funciona */
    PARTY.push({id:'xp1',ex:true,n:'Lyra (maga)',cls:'Maga 5',ac:12,hp:26,cur:18,temp:0,in:3,sp:'9 m',pp:11,ab:[8,16,14,18,12,10],sv:[0,0,0,0,0,0],sk:'',a:[],t:[]});saveParty();
    PRESETS.push({id:'xe1',ex:true,n:'Emboscada de ejemplo',items:[]});savePresets();
    TABLES.push({...tbMake('Tabla de ejemplo',6,['Cosa'],{Cosa:['a','b','c','d','e','f']},'{Cosa}'),ex:true});saveTables();
    ok('con restos, hasExamples es verdadero',hasExamples()===true);
    acOpen('me');await wait(200);
    ok('con restos, la cuenta enseña «Datos de ejemplo» con solo el botón de eliminar (nada que insertar)',!Q('#ac-ex').hidden&&!Q('#ac-exdel').disabled&&!Q('#ac-exbtn')&&!Q('[data-act=acexample]')&&/Eliminar datos de ejemplo/.test(Q('#ac-exdel').textContent));
    armado('#ac-exdel');await wait(400);
    ok('eliminarlos quita los restos (personaje, encuentro y tabla) y deja lo demás',!PARTY.some(p=>p.ex)&&!PRESETS.some(p=>p.ex)&&!TABLES.some(t=>t.ex)&&PRESETS.length===2&&!hasExamples());
    ok('y el bloque vuelve a esconderse',Q('#ac-ex').hidden);
    cierraAc();await wait(100);acOpen('me');await wait(100);
    ok('al reabrir la cuenta, sin restos, no se ve nada de ejemplos',Q('#ac-ex').hidden&&!Q('[data-act=acexample]'));
    cierraAc();
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,400));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__encuentros.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   /* leer antes de la cabecera: una carpeta da 404 */
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

const pasada=(nombre,w,h)=>testNav(nombre,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:150000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-enc-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,`--window-size=${w},${h}`,'--virtual-time-budget=120000','--dump-dom',`http://127.0.0.1:${port}/__encuentros.html`],{maxBuffer:64<<20,timeout:140000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err.filter(e=>!/^ResizeObserver loop/.test(e)),[],'errores de JavaScript');   /* aviso inofensivo del navegador que ya sale al arrancar el libro con el combate vacío */
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]+(c[2]?' → '+c[2]:'')),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=30,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
pasada('sin ejemplos y encuentros guardados al empezar un combate, a 1440×900',1440,900);
pasada('sin ejemplos y encuentros guardados al empezar un combate, a 390×844',390,844);
