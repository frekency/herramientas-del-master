// Paleta de comandos (Ctrl+K) e índice común: rol, modo seguro, nombre inglés y sin tildes, comandos de daño con dados que dejan
// entrada de deshacer, y los atajos de siempre (B y, en la app de escritorio, Ctrl+F) siguen abriendo el buscador con filtros.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,ACCESO_JS} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)
import {testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const ERR=`window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));`;
const headWeb=`<script>${ERR}localStorage.clear();</script>`;
const headApp=`<script>${ERR}window.__AppShell={platform:'win32',titlebar(){},mesa:{abrir(){},cerrar(){},enviar(){},onEstado(){}}};localStorage.clear();</script>`;

// Contenido propio para no depender del manual privado: un módulo que se presenta como Manual del Jugador (lo que ve un jugador),
// dos criaturas del bestiario propio y una tabla aleatoria propia.
const MOD={modulo:'Manual del Jugador 2024',
  objetos:[{n:'Espada vorpal',en:'Vorpal Sword',k:'magico',r:'legendario',d:'<p>Corta cabezas.</p>'},{n:'Cuerda de cáñamo',en:'Hempen Rope',k:'equipo',d:'<p>Quince metros.</p>'}],
  reglas:[{n:'Ataque de oportunidad',en:'Opportunity Attack',cat:'Combate',d:'<p>Al salir del alcance.</p>'}]};

const COMUN=`
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const pal=()=>document.getElementById('palmodal'),best=()=>document.getElementById('bestmodal'),inp=()=>document.getElementById('pal-q');
  const tecla=async(k,o)=>{o=o||{};const ev=new KeyboardEvent('keydown',{key:k,ctrlKey:!!o.ctrl,bubbles:true,cancelable:true});(o.el||document.body).dispatchEvent(ev);await wait(150);return ev;};
  const escribe=async v=>{const i=inp();i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));await wait(350);};
  const filas=()=>[...document.querySelectorAll('#pal-list [role="option"]')].map(li=>li.textContent);
  const cierraTodo=async()=>{closeModals();await wait(150);};
  const preparar=async()=>{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));   // el acceso puede abrirse al terminar de arrancar
    const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);
    importModule(JSON.stringify(${JSON.stringify(MOD)}),'manual-del-jugador-2024.json','mdj');await wait(800);
    MY.push({id:'pal-trasgo',n:'Trasgo saqueador',en:'Goblin Raider',sz:'Small',ty:'Humanoid',cr:'1/4',ac:15,hp:7,ab:[8,14,10,10,8,8]});
    MY.push({id:'pal-dragon',n:'Dragón rojo joven',en:'Young Red Dragon',sz:'Large',ty:'Dragon',cr:'10',ac:18,hp:178,ab:[23,10,21,14,11,19]});
    saveBest();
    TABLES.push(tbMake('Botín del pantano',2,['Objeto'],{Objeto:['Moneda','Anillo']}));saveTables();
    await wait(200);
  };
  const fin=()=>{R.err=window.__err||[];const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);};
`;

const TAIL_WEB=`<script>
(async()=>{${COMUN}
  try{
    await preparar();
    // atajos: Ctrl+K abre la paleta; B sigue abriendo el buscador con filtros; en la web Ctrl+F no se toca (busca el navegador, como hoy)
    let ev=await tecla('k',{ctrl:true});
    ok('Ctrl+K abre la paleta como modal nativo',!pal().hidden&&pal().open&&ev.defaultPrevented);
    ok('el foco va al campo de búsqueda',document.activeElement===inp());
    ok('combobox con su listbox: aria-controls, aria-expanded y opción activa',inp().getAttribute('role')==='combobox'&&inp().getAttribute('aria-controls')==='pal-list'
      &&document.getElementById('pal-list').getAttribute('role')==='listbox'&&inp().getAttribute('aria-expanded')==='true'
      &&inp().getAttribute('aria-activedescendant')==='pal-o0'&&document.getElementById('pal-o0').getAttribute('aria-selected')==='true');
    ok('ningún role=dialog ni aria-modal a mano',!pal().querySelector('[role="dialog"],[aria-modal]'));
    await tecla('ArrowDown',{el:inp()});
    ok('↓ mueve la opción activa',inp().getAttribute('aria-activedescendant')==='pal-o1'&&document.getElementById('pal-o1').getAttribute('aria-selected')==='true'&&document.getElementById('pal-o0').getAttribute('aria-selected')==='false');
    ok('sin escribir ofrece las páginas, también Combate para el máster',filas().some(t=>t.includes('Combate')&&t.includes('Ir a')));
    ok('… y el libro Mesa del máster',filas().some(t=>t.includes('Mesa del máster')&&t.includes('Ir a')&&t.includes('#mesa-master')));
    await escribe('modulos');
    ok('buscando, las páginas del libro: «modulos» lleva a #mesa-master/modulos',filas().some(t=>t.includes('Módulos')&&t.includes('Ir a')&&t.includes('#mesa-master/modulos')));
    // búsqueda por nombre español sin tildes, en mayúsculas y por nombre inglés
    await escribe('dragon rojo');
    ok('sin tildes: «dragon rojo» encuentra «Dragón rojo joven»',(filas()[0]||'').includes('Dragón rojo joven'));
    ok('el contador accesible dice cuántos hay',/\\d+ resultados?/.test(document.getElementById('pal-n').textContent)&&document.getElementById('pal-n').getAttribute('aria-live')==='polite');
    ok('sin modo seguro el máster ve el VD, pero nunca PG ni CA en la fila',(filas()[0]||'').includes('VD 10')&&!/PG|CA /.test(filas()[0]||''));
    await escribe('YOUNG RED');
    ok('por nombre inglés y en mayúsculas',(filas()[0]||'').includes('Dragón rojo joven'));
    await escribe('vorpal');
    ok('el máster ve objetos mágicos',filas().some(t=>t.includes('Espada vorpal')));
    await escribe('botin del pantano');
    ok('el máster ve las tablas aleatorias',filas().some(t=>t.includes('Botín del pantano')));
    await escribe('hempen');
    ok('objetos por nombre inglés',filas().some(t=>t.includes('Cuerda de cáñamo')));
    await escribe('rojo dragon');
    ok('varias palabras en cualquier orden: «rojo dragon»',filas().some(t=>t.includes('Dragón rojo joven')));
    await escribe('pantano botin');
    ok('varias palabras no contiguas y sin tildes: «pantano botin»',filas().some(t=>t.includes('Botín del pantano')));
    await escribe('daño trasgo 5');
    ok('sin combate, el máster lee «No hay un combate en marcha»',document.getElementById('pal-n').textContent==='No hay un combate en marcha');
    // modo seguro: de una criatura solo el nombre
    Store.set('modo-seguro','1');
    await escribe('dragon');
    {const f=filas().find(t=>t.includes('Dragón rojo joven'))||'';ok('modo seguro: la criatura sale sin VD, PG, CA, tamaño ni tipo',!!f&&!/VD|PG|CA |Grande|Large|·/.test(f.replace('Dragón rojo joven','')));}
    Store.set('modo-seguro','');
    // Intro abre la ficha
    await escribe('dragon rojo');await tecla('Enter',{el:inp()});
    ok('Intro abre su ficha y cierra la paleta',location.hash==='#compendio/criaturas/dragon-rojo-joven'&&pal().hidden&&!document.body.classList.contains('modal-open'));
    await wait(300);
    // B y Ctrl+F
    document.activeElement&&document.activeElement.blur&&document.activeElement.blur();
    await tecla('b');
    ok('la tecla B sigue abriendo el buscador con filtros',!best().hidden&&best().open);
    ev=await tecla('k',{ctrl:true});
    ok('con otro modal abierto Ctrl+K no hace nada',pal().hidden&&!ev.defaultPrevented);
    await cierraTodo();
    ev=await tecla('f',{ctrl:true});
    ok('en la web Ctrl+F no abre nada (como hoy)',best().hidden&&pal().hidden&&!ev.defaultPrevented);
    // el botón de la barra
    // estilo base: en la placa de cuero, «Ctrl K» va pegado a «Buscar» como una sola píldora desde 681 px; en el móvil no ocupa la barra (Ctrl+K sigue)
    ok('el botón de la paleta va junto a «Buscar» desde 681 px y no ocupa la barra del móvil',(getComputedStyle(document.querySelector('.bar [data-act="openpal"]')).display==='none')===(innerWidth<681));
    document.querySelector('.bar [data-act="openpal"]').click();await wait(150);
    ok('el botón de la barra abre la paleta',!pal().hidden);
    ev=await tecla('k',{ctrl:true,el:inp()});
    ok('Ctrl+K con la paleta abierta deja el foco en el campo',!pal().hidden&&document.activeElement===inp());
    pal().dispatchEvent(new MouseEvent('click',{bubbles:true}));await wait(150);
    ok('un clic fuera de la caja cierra la paleta',pal().hidden&&!document.body.classList.contains('modal-open'));
    await cierraTodo();
    // combate: daño con dados, curación y temporales pasan por applyHP y dejan entrada de deshacer
    PREFS.bandejaDados=false;   /* el daño con dados (2d6+3) va por la bandeja de dados, asíncrona: aquí se prueba la paleta, con el aviso de siempre (la bandeja, en bandeja-dados-ui) */
    commit(()=>addCreature({id:'pal-c1',name:'Trasgo 1',factionId:state.factions.find(f=>!f.pc).id,ac:15,maxHp:20,hp:20,temp:0,conds:[],used:{},uses:{},init:12,initBonus:2,notes:'',la:0,lr:0}));
    start();await wait(400);
    const T1=()=>state.creatures.find(c=>c.id==='pal-c1');
    ok('hay combate en marcha',state.active&&!!T1());
    Paleta.abre();await wait(150);
    await escribe('daño trasgo 2d6+3');
    ok('«daño trasgo 2d6+3» ofrece el comando con la criatura que coincide',(filas()[0]||'').includes('Daño 2d6+3 a Trasgo 1'));
    const n0=undoStack.length,l0=state.log.length;
    await tecla('Enter',{el:inp()});
    const hp1=T1().hp;
    ok('el daño se tira y se aplica (entre 5 y 15)',hp1>=5&&hp1<=15&&pal().hidden);
    ok('queda entrada de deshacer y en el registro',undoStack.length===n0+1&&/Trasgo 1 recibe \\d+ de daño \\(2d6\\+3/.test(state.log[0].msg)&&state.log.length>l0);
    ok('avisa del resultado con Deshacer',/Trasgo 1 recibe/.test(document.getElementById('toast').textContent)&&!!document.querySelector('#toast [data-act="toastundo"]'));
    undo();await wait(150);
    ok('deshacer devuelve los PG',T1().hp===20);
    T1().hp=10;save();
    Paleta.abre();await wait(150);await escribe('curar trasgo 4');await tecla('Enter',{el:inp()});
    ok('curar suma PG',T1().hp===14);
    Paleta.abre();await wait(150);await escribe('temporales trasgo 5');await tecla('Enter',{el:inp()});
    ok('temporales: se quedan 5',T1().temp===5);
    Paleta.abre();await wait(150);await escribe('siguiente');
    ok('el máster tiene «Siguiente turno» con combate',filas().some(t=>t.includes('Siguiente turno')));
    Store.set('modo-seguro','1');
    await escribe('daño trasgo 3');
    ok('modo seguro: el comando no enseña PG',filas().length>0&&!filas().some(t=>/PG \\d/.test(t)));
    await tecla('Enter',{el:inp()});
    ok('modo seguro: el aviso no enseña los PG que quedan',!/\\d+\\/20/.test(document.getElementById('toast').textContent));
    Store.set('modo-seguro','');
    // ficha flotante: en la pantalla de combate, abrir algo de la paleta no navega; sale una ventana que se mueve y se cierra
    location.hash='#combate';await wait(500);
    ok('estamos en la pantalla de combate',document.documentElement.dataset.page==='combate');
    Paleta.abre();await wait(150);await escribe('dragon rojo');await tecla('Enter',{el:inp()});await wait(400);
    {const w=document.querySelector('.hvflot');
     ok('en el combate, Intro abre la ficha en una ventana flotante y no sale del combate',!!w&&location.hash==='#combate'&&pal().hidden&&document.documentElement.dataset.page==='combate');
     ok('la criatura se abre con su statblock (formato propio: etiqueta Criatura y "Añadir al combate")',!!w&&w.querySelector('.hvflot-t').textContent==='Dragón rojo joven'&&w.querySelector('.hvflot-k').textContent==='Criatura'&&w.dataset.modo==='full'&&!!w.querySelector('.hvflot-body [data-act="badd"]'));
     const bar=w.querySelector('.hvflot-bar'),r0=w.getBoundingClientRect();
     const pe=(t,x,y)=>bar.dispatchEvent(new PointerEvent(t,{clientX:x,clientY:y,pointerId:7,button:0,bubbles:true,cancelable:true}));
     pe('pointerdown',r0.left+20,r0.top+10);pe('pointermove',r0.left-100,r0.top+70);pe('pointerup',r0.left-100,r0.top+70);
     const r1=w.getBoundingClientRect();
     ok('arrastrando la barra, la ventana se mueve',Math.abs(r1.left-(r0.left-120))<2&&Math.abs(r1.top-(r0.top+60))<2);
     let fuga=false;const h=()=>{fuga=true;};document.addEventListener('keydown',h);await tecla(' ',{el:bar});document.removeEventListener('keydown',h);
     ok('las teclas de dentro de la ventana no llegan a los atajos del combate',!fuga);
     w.querySelector('[data-fl="full"]').click();await wait(200);
     ok('«Resumen» enseña solo el resumen de la ficha reducida',w.dataset.modo==='res'&&!w.querySelector('.hvflot-body [data-act="badd"]')&&w.querySelector('.hvflot-body').textContent.includes('Dragón rojo joven'));
     w.querySelector('[data-fl="full"]').click();await wait(200);
     ok('«Completa» vuelve al statblock',w.dataset.modo==='full'&&!!w.querySelector('.hvflot-body [data-act="badd"]'));
     Paleta.abre();await wait(150);await escribe('dragon rojo');await tecla('Enter',{el:inp()});await wait(300);
     ok('abrir la misma ficha otra vez no la duplica',document.querySelectorAll('.hvflot').length===1);
     Paleta.abre();await wait(150);await escribe('cuerda');await tecla('Enter',{el:inp()});await wait(300);
     ok('otra ficha abre otra ventana, y el combate sigue en pantalla',document.querySelectorAll('.hvflot').length===2&&location.hash==='#combate');
     await tecla('Escape',{el:bar});
     ok('Esc cierra la ventana en la que se está',document.querySelectorAll('.hvflot').length===1&&!document.querySelector('.hvflot[data-slug="dragon-rojo-joven"]'));
     document.querySelector('.hvflot [data-fl="x"]').click();await wait(100);
     ok('✕ la cierra',!document.querySelector('.hvflot'));}
    // personajes: se buscan en la paleta y su statblock sale en una ventana con el color de su clase
    try{pjLoad();}catch{}
    PJ.push(Ficha.norm({id:'pal-pj1',nombre:'Aria Vientoalto',niveles:[{c:'mago',hp:6},{c:'mago',hp:4}],origen:'libre'}));
    location.hash='#combate';await wait(500);
    Paleta.abre();await wait(150);await escribe('aria vientoalto');
    ok('la paleta encuentra personajes, con su etiqueta, su clase y su nivel',filas().some(t=>t.includes('Aria Vientoalto')&&t.includes('Personaje')&&t.includes('Nivel 2')));
    await tecla('Enter',{el:inp()});await wait(400);
    {const w=document.querySelector('.hvflot[data-tab="personajes"]');
     ok('Intro abre el statblock del personaje en una ventana, sin salir del combate',!!w&&location.hash==='#combate'&&w.querySelector('.hvflot-k').textContent==='Personaje'&&!!w.querySelector('.hvflot-body .sb')&&w.querySelector('.hvflot-body').textContent.includes('Aria Vientoalto'));
     ok('el personaje no tiene «Completa» y su borde lleva el color de su clase',w.querySelector('[data-fl="full"]').hidden&&!!w.style.getPropertyValue('--hvf'));
     w.querySelector('[data-fl="x"]').click();await wait(100);}
    // fuera del combate la paleta sigue navegando como siempre
    location.hash='#inicio';await wait(400);
    Paleta.abre();await wait(150);await escribe('dragon rojo');await tecla('Enter',{el:inp()});await wait(300);
    ok('fuera del combate, Intro navega a la ficha y no abre ventana',location.hash==='#compendio/criaturas/dragon-rojo-joven'&&!document.querySelector('.hvflot'));
    // jugador («Ver como jugador»): sin tablas, objetos mágicos ni nada de combate; las criaturas, solo por su nombre (la ficha, censurada)
    Store.campaigns.verComo({n:'Ana'});location.hash='#inicio';await wait(400);   // en la app, «Ver como jugador» recarga la página (grpvercomo): no queda pintada la ficha del máster
    Paleta.abre();await wait(150);
    ok('jugador: sin la página de combate ni comandos de combate o deshacer',!filas().some(t=>t.startsWith('Combate')||t.includes('Siguiente turno')||t.includes('Deshacer')));
    await escribe('dragon');
    ok('jugador: encuentra la criatura, pero sin VD, PG ni CA',filas().some(t=>t.includes('Dragón rojo joven'))&&!filas().some(t=>/VD |PG \\d|CA \\d/.test(t)));
    await escribe('vorpal');
    ok('jugador: no ve objetos mágicos',!filas().some(t=>t.includes('Espada vorpal')));
    await escribe('botin');
    ok('jugador: no ve tablas aleatorias',!filas().some(t=>t.includes('Botín del pantano')));
    await escribe('cuerda');
    ok('jugador: sí ve el equipo del Manual del Jugador',filas().some(t=>t.includes('Cuerda de cáñamo')));
    await escribe('daño trasgo 5');
    ok('jugador: ningún comando de daño',!filas().some(t=>t.includes('a Trasgo 1')));
    ok('jugador: el índice da las criaturas',Indice.busca('dragon').res.some(e=>e.ty==='criaturas'));
    await escribe('dragon rojo');await tecla('Enter',{el:inp()});await wait(500);
    {const v=[...document.querySelectorAll('#view-criaturas,#view-ficha')].find(x=>!x.hidden);
     ok('jugador: Intro abre la criatura censurada, sin estadísticas ni «Añadir al combate»',location.hash==='#compendio/criaturas/dragon-rojo-joven'&&!!v&&!!v.querySelector('.sbcensura')&&v.querySelector('.sbcensura').textContent.includes('Contenido censurado')&&!v.querySelector('.abil')&&!v.querySelector('[data-act="badd"]'));}
    Paleta.abre();await wait(150);
    Store.campaigns.verComo(null);
    await escribe('dragon');
    ok('al volver a máster se ven otra vez',filas().some(t=>t.includes('Dragón rojo joven')));
    await cierraTodo();
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  fin();
})();
</script>`;

const TAIL_APP=`<script>
(async()=>{${COMUN}
  try{
    await preparar();
    let ev=await tecla('f',{ctrl:true});
    ok('escritorio: Ctrl+F sigue abriendo el buscador con filtros',!best().hidden&&best().open&&pal().hidden&&ev.defaultPrevented);
    await cierraTodo();
    ev=await tecla('k',{ctrl:true});
    ok('escritorio: Ctrl+K abre la paleta, no el buscador',!pal().hidden&&pal().open&&best().hidden&&ev.defaultPrevented);
    ev=await tecla('f',{ctrl:true,el:inp()});
    ok('escritorio: con la paleta abierta Ctrl+F no abre el buscador encima',best().hidden&&!pal().hidden);
    await cierraTodo();
    ok('escritorio: el buscador de la cabecera anuncia Ctrl+F',/\\(Ctrl\\+F\\)$/.test((document.querySelector('.bar [data-act="openbest"]')||{}).title||''));
    // sin barra lateral: fuera del combate, la cabecera es la de la web (tanda 5: sin la barra de secciones, .pagenav)
    location.hash='#compendio';await wait(400);
    {const bar=document.querySelector('header.bar');
     ok('escritorio: sin barra lateral (ni buscador ni campaña propios, ni hueco a la izquierda)',!document.querySelector('.navsearch,.sbcamp')&&!document.documentElement.classList.contains('sb-min')&&parseFloat(getComputedStyle(document.body).paddingLeft)===0);
     // las secciones viven en las cintas del catálogo; la cabecera lleva «Inicio» (la marca)
     ok('escritorio: la cabecera se ve fuera del combate, con «Inicio» y sin barra de secciones',document.documentElement.dataset.page!=='combate'&&getComputedStyle(bar).display!=='none'&&bar.offsetHeight>0&&!document.querySelector('.pagenav')
       &&document.getElementById('brand').checkVisibility()&&!!document.getElementById('bar-tit').textContent);}
    // pantalla de bloqueo: Ctrl+K no abre nada encima del PIN, y bloquear con la paleta abierta la cierra
    lkPinta(true);await wait(100);
    await tecla('k',{ctrl:true,el:document.getElementById('lk-pin')});
    ok('escritorio: con la pantalla bloqueada Ctrl+K no abre la paleta',pal().hidden);
    lkPinta(false);await wait(100);
    Paleta.abre();await wait(150);lkPinta(true);await wait(150);
    ok('escritorio: bloquear con la paleta abierta la cierra',pal().hidden);
    lkPinta(false);await wait(100);
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  fin();
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__paleta.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(headWeb,TAIL_WEB));}
    if(u==='/__paleta-app.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(headApp,TAIL_APP));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

async function corre(pagina,min){
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-pal-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/${pagina}`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=min,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
}

testNav('paleta Ctrl+K: rol, modo seguro, nombre inglés sin tildes y daño con dados que se deshace',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},()=>corre('__paleta.html',42));
testNav('paleta en la app de escritorio: Ctrl+K abre la paleta y Ctrl+F sigue abriendo el buscador (B y Ctrl+K con otro modal, en el de la web)',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},()=>corre('__paleta-app.html',8));
