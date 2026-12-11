// La Crónica, tanda 4 (libro del jugador, #cronica): el máster la abre como vista previa (scPub) y el jugador desde sus copias «pub_<id>».
// Capítulos y cintas, álbum de PNJ de 4 en 4, eventos (con pasaje salta a él; sin pasaje, su ficha), lo futuro no se ve, ninguna nota del
// máster llega al DOM, marcapáginas en la cuenta (PREFS.cronica, que viaja con «preferencias») y en la caché local, y estados vacíos.
// Portada cerrada: por #cronica se ve el libro cerrado (sin contenido, con «N nuevos») y se abre con su botón girando la tapa (en el acto con
// «menos movimiento»); las rutas profundas la saltan, se recuerda abierta en la sesión (cintas, diario) y Esc o Cerrar la olvidan.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,testNav,ACCESO_JS} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const go=async h=>{location.hash=h;await wait(700);};
  const V=()=>document.getElementById('view-cronica'),q=s=>V().querySelector(s),qa=s=>[...V().querySelectorAll(s)];
  const sinDM=()=>!/SECRETO|Plan secreto|EVENTO-FUTURO/.test(V().innerHTML);
  const ve=s=>qa('#cr-cIzq '+s+', #cr-cDer '+s).length>0;
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);}
    PREFS.efectos=false;   // desde 900 px el cambio de libro lleva su efecto (cierre y apertura, o el tope de 3,5 s con el tiempo virtual): el flujo va sin Efectos, con el cambio en el acto
    Store.campaigns.create('La Corona de Ceniza');
    if(!pjCargado)pjLoad();if(!cpLoaded){cpLoad();cpLoaded=true;}
    const N=o=>{const n=Notas.norm(o),i=CP.findIndex(x=>x.id===n.id);if(i>=0)CP[i]=n;else CP.push(n);};
    // dos sesiones jugadas y publicadas (1-3 y 8-9 de Mirtul de 1492), una planeada en el futuro; notas privadas por todas partes
    N({id:'s1',tipo:'sesion',nombre:'La fragua',campos:{fecha:'2026-01-10',estado:'jugada',publico:'Llegasteis a la **fragua** de Orlan.',notas:'SECRETO-1',plan:'SECRETO-PLAN',fm:{a:1492,m:5,d:1},fmFin:{a:1492,m:5,d:3},
      escenas:[{t:'La fragua de Orlan',tipo:'social',lugar:'Forjaluz',pub:true,ok:true,r:'Orlan os recibió.'},{t:'Plan secreto',pub:false,r:'SECRETO-2'}]}});
    N({id:'s2',tipo:'sesion',nombre:'El juicio',campos:{fecha:'2026-01-20',estado:'jugada',publico:'El juicio terminó mal.',notas:'SECRETO-3',fm:{a:1492,m:5,d:8},fmFin:{a:1492,m:5,d:9},escenas:[]}});
    N({id:'s3',tipo:'sesion',nombre:'La huida',campos:{fecha:'2099-03-01',estado:'planeada',notas:'SECRETO-4',escenas:[{t:'Plan secreto',d:'SECRETO-5'}]}});
    for(let i=1;i<=6;i++)N({id:'n'+i,tipo:'npc',nombre:'Testigo '+i,campos:{publico:'Vio algo raro. Nada más.',notas:'SECRETO-PNJ'}});
    // n2: «Lo que ven los jugadores» en Markdown (con un <script> que tiene que quedar escapado), estado y acompaña; la ficha privada, llena
    N({id:'n2',tipo:'npc',nombre:'Testigo 2',texto:'SECRETO-TEXTO-PNJ',campos:{publico:'**Mediano** que toca el laúd.\\n- Silba\\n- Ríe\\n<'+'script>window.__xss=1<'+'/script>',estado:'herido',acompana:true,
      rol:'SECRETO-ROL',lugar:'SECRETO-LUGAR',actitud:'Hostil',aspecto:'SECRETO-ASPECTO',quiere:'SECRETO-QUIERE',secreto:'SECRETO-PNJ',equipo:'SECRETO-EQUIPO',stats:{ataques:'SECRETO-STATS'},eventos:[{t:'SECRETO-EVPNJ',ok:true}]}});
    // n6: sin texto, solo «Mostrar en La Crónica», muerto
    N({id:'n6',tipo:'npc',nombre:'Testigo 6',texto:'SECRETO-TEXTO-N6',campos:{publico:'',vercron:true,estado:'muerto',rol:'SECRETO-ROL6'}});
    N({id:'n7',tipo:'npc',nombre:'Oculto',campos:{publico:'',notas:'SECRETO-PNJ-OCULTO'}});
    N({id:'m1',tipo:'mision',nombre:'Encontrar a Orlan',campos:{publico:'Hay que **encontrarlo**.',verobj:true,estado:'activa',objetivos:[{t:'Ir a la fragua',ok:true},{t:'Hablar con él',ok:false}],notas:'SECRETO-MIS'}});
    N({id:'e1',tipo:'evento',nombre:'Orlan os vende',campos:{tipo:'traicion',fecha:{a:1492,m:5,d:2},publico:'Orlan os vendió.',notas:'SECRETO-EV',sesion:'s1',escena:'La fragua de Orlan',pub:true}});
    N({id:'e2',tipo:'evento',nombre:'Cae la torre',campos:{tipo:'giro',fecha:{a:1492,m:5,d:5},publico:'La torre cayó.',pub:true}});
    N({id:'e3',tipo:'evento',nombre:'EVENTO-FUTURO',campos:{tipo:'muerte',fecha:{a:1492,m:6,d:1},publico:'EVENTO-FUTURO',pub:true}});
    N({id:'e4',tipo:'evento',nombre:'La coronación',campos:{tipo:'victoria',fecha:{a:1492,m:6,d:5},publico:'SECRETO-ANUNCIO',pub:true,anuncia:true}});
    cpDirty=true;cpFlush();

    // 1) el máster: vista previa. Por #cronica se ve primero la portada (el libro cerrado) y se abre con su botón, girando la tapa
    await go('#cronica');
    ok('portada: al entrar por #cronica, el libro cerrado (sin barra ni páginas)',crEstado().V.tapa===true&&!q('#cr-portada').hidden&&q('#cr-barra').hidden&&q('#cr-libro').hidden);
    ok('portada: título, campaña y vista previa, sin nada de los capítulos',/La Crónica/.test(q('#cr-ptTit').textContent)&&q('#cr-ptCamp').textContent==='La Corona de Ceniza'&&/Vista previa del máster/.test(q('#cr-ptCartela').textContent)&&!/fragua|juicio|huida|Orlan/i.test(q('#cr-portada').textContent)&&sinDM());
    ok('portada: se abre con un botón nativo y enfocado (Intro y Espacio lo pulsan)',document.activeElement===q('#cr-ptAbrir')&&q('#cr-ptAbrir').tagName==='BUTTON'&&q('#cr-ptAbrir').type==='button'&&/Empezar a leer/.test(q('#cr-ptAbrir').textContent));
    delete PREFS.efectos;   // la tapa solo gira con Efectos: aquí se prueba con ellos y el resto del flujo vuelve a ir sin ellos
    {const giros=[],an=Element.prototype.animate;Element.prototype.animate=function(k,o){if(this.id==='cr-tapa')giros.push(o&&o.duration);return an.call(this,k,o);};
     document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));await wait(100);
     ok('portada: las flechas no pasan páginas con el libro cerrado',crEstado().V.tapa===true&&q('#cr-libro').hidden);
     document.body.dispatchEvent(new KeyboardEvent('keydown',{key:' ',bubbles:true}));await wait(100);
     ok('portada: con un PNJ que acompaña al grupo, → y Espacio no arrancan el combate ni abren su aviso; el foco sigue en «Empezar a leer»',CP.find(i=>i.id==='n2').campos.acompana===true&&!document.querySelector('dialog[open]')&&!document.body.classList.contains('modal-open')&&document.activeElement===q('#cr-ptAbrir'));
     q('#cr-ptAbrir').click();await wait(60);
     ok('portada: mientras gira la tapa, sigue a la vista',crEstado().V.tapa===true&&!q('#cr-portada').hidden);
     await wait(1000);Element.prototype.animate=an;
     ok('portada: el clic la abre con el giro de la tapa (650 ms), y el foco pasa al libro',giros.length===1&&giros[0]===650&&q('#cr-portada').hidden&&!q('#cr-libro').hidden&&!q('#cr-barra').hidden&&crEstado().V.tapa===false&&document.activeElement===q('#cr-btnSig'));}
    PREFS.efectos=false;
    ok('máster: #cronica abre la vista, con la zona de estilo propia',!V().hidden&&!!q('.cr-vista')&&document.documentElement.dataset.estilo.split(' ').includes('grimorio-cronica'));
    ok('máster: insignia de vista previa',!!q('#cr-bDm')&&!q('#cr-bDm').hidden&&/Vista previa/.test(q('#cr-bDm').textContent));
    ok('máster: dos capítulos publicados (la planeada no cuenta)',crEstado().M.caps.length===2&&crEstado().M.futura&&crEstado().M.futura.nombre==='La huida');
    ok('máster: nada privado en el DOM',sinDM());
    crCinta('eventos');await wait(400);
    ok('máster: «Editar en Preparar» en la ficha de un evento sin pasaje',(q('#cr-ev-e4').click(),await wait(400),!!q('#cr-evEditEv')&&q('#cr-evEditEv').getAttribute('href')==='#campana/evento/e4'));
    await go('#inicio');
    ok('máster: la estantería tiene el lomo de La Crónica (vista previa)',!!document.querySelector('[data-grlomo="cronica"]')&&document.querySelector('[data-grlomo="cronica"]').getAttribute('href')==='#cronica');

    // 2) el jugador: copias «pub_<id>» (lo que le llega de la sincronización) y nada más
    const copias=CP.filter(i=>!i.id.startsWith('pub_')).map(i=>{const p=scPub(i);return p?scPubNota(i.id,p):null;}).filter(Boolean);
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');
    // B6: el jugador solo ve La Crónica con un personaje suyo unido a la campaña (dueno: su cuenta; sin sesión, vale su diario recibido)
    PJC.push(Ficha.norm({id:'cj1',nombre:'Lyra',origen:'campana',dueno:'uid-jug',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}],hp:6}));diaPon('cj1',{cap:[],sem:1});
    CP.length=0;CP.push(...copias);
    Store.set('cronica-lector-v1','{}');{const p=lsGet(PREFKEY)||{};delete p.cronica;lsSet(PREFKEY,p);}PREFS.cronica={};
    await go('#cronica');
    ok('portada (jugador): salir a la estantería la olvida; vuelve cerrada, con la insignia «2 nuevos» y sin contenido',crEstado().V.tapa===true&&!q('#cr-portada').hidden&&!!q('#cr-ptNuevos')&&q('#cr-ptNuevos').textContent==='2 nuevos'&&!/fragua|juicio|huida|Orlan/i.test(q('#cr-portada').textContent)&&sinDM());
    ok('portada (jugador): con un PNJ que acompaña al grupo, el foco en su botón principal y ningún diálogo encima',CP.some(i=>i.id==='pub_n2'&&i.campos.acompana)&&document.activeElement===q('#cr-ptAbrir')&&!document.querySelector('dialog[open]'));
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await wait(700);
    ok('portada: Esc cierra el libro entero (vuelve a donde se estaba)',location.hash==='#inicio'&&V().hidden);
    await go('#cronica');
    q('#cr-ptAbrir').click();await wait(1000);
    const E=crEstado();
    ok('jugador: se abre en la portadilla y sin insignia de vista previa',E.V.cinta==='leer'&&E.V.pag===0&&!!q('.cr-portadilla')&&q('#cr-bDm').hidden);
    ok('jugador: dos capítulos y el progreso de lectura',E.M.caps.length===2&&/sesión|capítulos/.test(q('#cr-bProg').textContent));
    {const t=qa('#cr-cintas [role="tab"]');
     ok('jugador: cintas como pestañas (Leer elegida, con su panel)',t.length>=4&&q('#cr-tc-leer').getAttribute('aria-selected')==='true'&&q('#cr-pliego').getAttribute('role')==='tabpanel'&&q('#cr-pliego').getAttribute('aria-labelledby')==='cr-tc-leer');
     ok('jugador: las siete cintas (a la vista o en «Más»)',['leer','proximas','misiones','pnj','indice','tiempo','eventos'].every(k=>q('#cr-tc-'+k)||q('#cr-menuMas [data-k="'+k+'"]')||q('#cr-tc-mas')));}
    ok('jugador: nada privado ni futuro en el DOM',sinDM());
    ok('jugador: el capítulo 1 en la página derecha, con su texto público y su formato',!!q('#cr-cDer #cr-cap-s1')&&ve('.cr-p b')&&/fragua/.test(q('#cr-pliego').textContent));
    // pasar página con el teclado
    document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'PageDown',bubbles:true}));await wait(600);
    ok('jugador: PageDown pasa página (de dos en dos a 1440)',crEstado().V.pag===2&&q('#cr-pagIzq').getAttribute('aria-label').startsWith('Página 3 de '));
    // PNJ: álbum de 4 por página
    crCinta('pnj');await wait(500);
    ok('jugador: PNJ en un álbum de 4 por página (y 2 en la siguiente)',qa('#cr-cIzq .cr-foto').length===4&&qa('#cr-cDer .cr-foto').length===2&&crEstado().M.pnj.length===6);
    ok('jugador: sin retrato, el marco con iniciales',qa('#cr-cIzq .cr-sinrevelar').length===4);
    ok('jugador: en el álbum, estado y «Con el grupo» del PNJ',!!q('#cr-np-n2 .cr-pnj-est.herido')&&!!q('#cr-np-n2 .cr-pnj-est.acomp')&&/Herido, con el grupo/.test(q('#cr-np-n2').getAttribute('aria-label')));
    ok('jugador: un PNJ solo con «Mostrar en La Crónica»: retrato, nombre y estado, sin texto',!!q('#cr-cDer #cr-np-n6 .cr-pnj-est.muerto')&&!q('#cr-np-n6 .cr-foto-txt')&&/Testigo 6/.test(q('#cr-np-n6').textContent));
    q('#cr-np-n2').click();await wait(400);
    ok('jugador: la ficha de un PNJ',!!q('#cr-tNpc')&&q('#cr-tNpc').textContent==='Testigo 2'&&sinDM());
    ok('jugador: la ficha lleva el estado y si acompaña',!!q('.cr-pnj-marcas .cr-pnj-est.herido')&&!!q('.cr-pnj-marcas .cr-pnj-est.acomp'));
    ok('jugador: «Lo que ven los jugadores» en Markdown (negrita y lista)',q('.cr-ficha-txt b')&&q('.cr-ficha-txt b').textContent==='Mediano'&&qa('.cr-ficha-txt li').length===2);
    ok('jugador: un <script> en el texto público queda escapado',!q('#cr-pliego script')&&window.__xss===undefined&&q('.cr-ficha-txt').textContent.includes('<'+'script>window.__xss=1<'+'/script>'));
    ok('jugador: nada de la ficha privada del PNJ (texto, rol, actitud…)',!/SECRETO|Hostil/.test(V().innerHTML));
    q('#cr-npcVolver').click();await wait(400);
    // eventos: lo futuro no se ve; con pasaje salta a la lectura; sin pasaje (anunciado), su ficha
    crCinta('eventos');await wait(500);
    ok('jugador: el evento futuro no está; el anunciado sí, como «Aún por llegar»',!q('#cr-ev-e3')&&!crEstado().M.ejeEv.some(e=>e.id==='e3')&&!!q('#cr-ev-e4')&&/Aún por llegar/.test(q('#cr-ev-e4').textContent)&&sinDM());
    q('#cr-ev-e1').click();await wait(600);
    ok('jugador: clic en un evento con pasaje: salta a él en la lectura',crEstado().V.cinta==='leer'&&qa('#cr-cIzq .cr-esc-ev, #cr-cDer .cr-esc-ev').some(n=>/Orlan os vende/.test(n.textContent)));
    crCinta('eventos');await wait(500);
    q('#cr-ev-e4').click();await wait(500);
    ok('jugador: clic en un evento sin pasaje: su ficha, sin el texto privado ni editar',crEstado().V.cinta==='eventos'&&crEstado().V.evSel==='e4'&&!!q('.cr-ev-det')&&!q('#cr-evEditEv')&&sinDM());
    // misiones, índice y línea del tiempo
    crCinta('misiones');await wait(400);
    ok('jugador: la misión pendiente con sus objetivos',!!q('#cr-mt-m1')&&qa('.cr-obj li').length===2&&qa('.cr-obj li.hecho').length===1);
    ok('jugador: la descripción de la misión en Markdown',!!q('.cr-mis .cr-md b')&&q('.cr-mis .cr-md b').textContent==='encontrarlo');
    crCinta('tiempo');await wait(400);
    ok('jugador: línea del tiempo con las dos sesiones y el mes de Mirtul',!!q('#cr-tl-s1')&&!!q('#cr-tl-s2')&&/Mirtul de 1492/.test(q('#cr-cIzq').textContent));
    crCinta('indice');await wait(400);
    ok('jugador: el índice lista los capítulos y la próxima',!!q('#cr-fi-s1')&&!!q('#cr-fi-s2')&&!!q('#cr-fi-futura'));

    // 3) marcapáginas: se guarda en la cuenta (preferencias) y en la caché, y se restaura al volver
    q('#cr-fi-s2').click();await wait(600);
    const camp=Store.campaigns.active(),pos=JSON.stringify(crEstado().L.pos),pag=crEstado().V.pag;
    ok('marcapáginas: en el capítulo 2',/^\\{"bid":"s2:/.test(pos)&&!!q('#cr-cap-s2'));
    ok('marcapáginas: en la cuenta (PREFS.cronica, que viaja con «preferencias») y en la caché',JSON.stringify((lsGet(PREFKEY).cronica||{})[camp].pos)===pos&&JSON.stringify(JSON.parse(Store.get('cronica-lector-v1'))[camp].pos)===pos);
    await go('#inicio');
    ok('jugador: el lomo de la estantería dice «Leer»',!!document.querySelector('[data-grlomo="cronica"]'));
    await go('#cronica');
    ok('portada: con marcapáginas ofrece «Continuar donde lo dejé» y «Desde el principio»',crEstado().V.tapa===true&&/Continuar donde lo dejé/.test(q('#cr-ptAbrir').textContent)&&!!q('#cr-ptInicio'));
    q('#cr-ptAbrir').click();await wait(1000);
    ok('marcapáginas: al volver se abre en la misma página',crEstado().V.cinta==='leer'&&crEstado().V.pag===pag&&!!q('#cr-cap-s2'));
    // lo de la cuenta manda si es más reciente (otro dispositivo)
    await go('#inicio');
    {const p=lsGet(PREFKEY);p.cronica[camp]={pos:{bid:'portadilla',w:0},leidos:[],nuevaPag:false,t:Date.now()+60000};lsSet(PREFKEY,p);}
    await go('#cronica');
    q('#cr-ptAbrir').click();await wait(1000);
    ok('marcapáginas: el de la cuenta, si es más reciente, manda',crEstado().V.pag===0&&!!q('.cr-portadilla'));

    // rutas profundas: abren el libro sin portada; abierto, se recuerda en la sesión (ir al diario y volver no lo cierra)
    await go('#inicio');
    await go('#cronica/s1');
    ok('ruta profunda: #cronica/<id de sesión> abre ese capítulo sin pasar por la portada',crEstado().V.tapa===false&&q('#cr-portada').hidden&&!!q('#cr-cap-s1'));
    await go('#inicio');
    await go('#cronica/indice');
    ok('ruta profunda: #cronica/<cinta> abre esa cinta sin pasar por la portada',crEstado().V.tapa===false&&q('#cr-portada').hidden&&crEstado().V.cinta==='indice');
    crCinta('pnj');await wait(400);await go('#cronica');
    ok('dentro del libro, cambiar de cinta o ir a #cronica no lo cierra',crEstado().V.tapa===false&&q('#cr-portada').hidden);
    await go('#diario/nadie');await go('#cronica');
    ok('volver del diario: el libro sigue abierto (recordado en la sesión)',crEstado().V.tapa===false&&q('#cr-portada').hidden&&!q('#cr-libro').hidden);
    q('#cr-btnCerrar').click();await wait(700);await go('#cronica');
    ok('tras Cerrar, #cronica vuelve a la portada',crEstado().V.tapa===true&&!q('#cr-portada').hidden);
    q('#cr-ptIndice').click();await wait(1000);
    ok('portada: «Índice» abre el libro en el índice',crEstado().V.tapa===false&&crEstado().V.cinta==='indice'&&!!q('#cr-fi-s1'));

    // 4) estados vacíos
    CP.length=0;crAlLlegar();await wait(400);
    ok('vacío: la portadilla lo explica',/Aún no hay capítulos/.test(q('#cr-cIzq').textContent));
    crCinta('pnj');await wait(300);ok('vacío: álbum de PNJ',!!q('.cr-vacio-album'));
    crCinta('misiones');await wait(300);ok('vacío: misiones',/aún no ha hecho pública ninguna misión/.test(q('#cr-pliego').textContent));
    crCinta('proximas');await wait(300);ok('vacío: próximas',!!q('.cr-vacio-prox'));
    crCinta('tiempo');await wait(300);ok('vacío: línea del tiempo',!!q('#cr-cIzq .cr-vacio'));
    crCinta('eventos');await wait(300);ok('vacío: eventos',!!q('#cr-cIzq .cr-vacio'));
    crCinta('indice');await wait(300);ok('vacío: índice',/Aún no hay capítulos publicados/.test(q('#cr-pliego').textContent));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

// con «menos movimiento» (el navegador lo fuerza): la portada se abre en el acto, sin girar la tapa
const TAIL_RM=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const go=async h=>{location.hash=h;await wait(700);};
  const V=()=>document.getElementById('view-cronica'),q=s=>V().querySelector(s);
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);}
    Store.campaigns.create('La Corona de Ceniza');
    if(!cpLoaded){cpLoad();cpLoaded=true;}
    CP.push(Notas.norm({id:'s1',tipo:'sesion',nombre:'La fragua',campos:{fecha:'2026-01-10',estado:'jugada',publico:'Llegasteis a la fragua.',escenas:[]}}));
    cpDirty=true;cpFlush();
    ok('menos movimiento: el navegador lo pide',matchMedia('(prefers-reduced-motion: reduce)').matches);
    await go('#cronica');
    ok('menos movimiento: también se ve la portada',crEstado().V.tapa===true&&!q('#cr-portada').hidden);
    const giros=[],an=Element.prototype.animate;Element.prototype.animate=function(k,o){if(this.id==='cr-tapa')giros.push(o);return an.call(this,k,o);};
    q('#cr-ptAbrir').click();
    ok('menos movimiento: se abre en el acto y sin animar la tapa',crEstado().V.tapa===false&&q('#cr-portada').hidden&&!q('#cr-libro').hidden&&giros.length===0);
    Element.prototype.animate=an;
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

async function recorre(tail,args,n){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__cronica-jugador.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,tail));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-cronica-jug-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',...args,
      `--user-data-dir=${prof}`,'--window-size=1440,900','--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__cronica-jugador.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript (comprobaciones hasta ahí: '+JSON.stringify(R.c)+')');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.equal(R.c.length,n,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
}

testNav('La Crónica (jugador): portada cerrada, libro con capítulos, cintas, PNJ de 4 en 4, eventos, sin nada del máster, marcapáginas en la cuenta y vista previa del máster',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},
  ()=>recorre(TAIL,[],58));

testNav('La Crónica: con «menos movimiento», la portada se abre sin animación',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},
  ()=>recorre(TAIL_RM,['--force-prefers-reduced-motion'],3));
