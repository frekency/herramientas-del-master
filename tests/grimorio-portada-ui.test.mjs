// La portada del estilo base (html[data-base="cuero"], sin interruptor) es «El catálogo»: el libro de registro de la biblioteca, de cuero
// marrón y dos páginas, con cuatro cintas (Campañas, Personajes, Compendio y Mesa del máster; «Mi mesa» para el jugador). La página izquierda
// es la nota «Hoy» y el índice de la cinta abierta (renglones con el título entero); la derecha, el libro elegido de frente o el objeto de la
// mesa. Solo presentación: cada renglón y cada «Abrir» es un enlace a una ruta que route() reconoce o un botón con un data-act que ya existe.
// Las tarjetas se ocultan (no se borran: renderHome escribe en sus ids). La barra lleva en todas las páginas la píldora «Inicio» y los efectos.
// El jugador no ve la pantalla del máster, la ventana de mesa, los dados, los módulos, la revisión ni el libro de Tablas (Criaturas sí, censuradas), pero
// sí Preferencias y Cuenta. Con un combate en curso, la nota «Hoy» y la pantalla dicen «Seguir el combate». Por debajo de 900 px, una página:
// el índice o, al tocar un renglón, la página del libro con «‹ Índice».
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,PAGE,testNav,ACCESO_JS} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
// lo común a los flujos: el catálogo, sus renglones y sus cintas
const COMUN=`
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const H=document.documentElement,G=()=>document.getElementById('gr-estanteria'),vis=el=>!!el&&getComputedStyle(el).display!=='none'&&!el.closest('[hidden]');
  const q=s=>G().querySelector(s),qa=s=>[...G().querySelectorAll(s)];
  const rens=(s='*')=>qa('#cat-izq .cat-renglon').filter(r=>r.matches(s)),ren=s=>rens(s)[0];   // los renglones del índice (con los «Al margen»)
  const tits=(s='[data-cat-id]')=>rens(s).map(r=>r.querySelector('.cat-tit').textContent);
  const sec=async s=>{catCambiaSec(s);await wait(40);};
  const tecla=(el,key,o={})=>el.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,...o}));
  // en cada cinta: lo que devuelva f (el catálogo solo pinta la cinta abierta)
  const enCadaCinta=async f=>{const o=[];for(const s of ['camp','pj','comp','mesa']){await sec(s);o.push(...f(s));}await sec('camp');return o;};
  // el acceso obligatorio (#acctmodal) puede abrirse tarde y deja la página inerte: se espera y se cierra (como en los demás tests de navegador)
  const esperaAcceso=async()=>{${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);};`;
const FIN=`R.err=window.__err||[];const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);`;

const TAIL=`<script>
(async()=>{${COMUN}
  const go=async h=>{location.hash=h;await wait(500);};
  // ¿la ruta del enlace es una pantalla que existe? (route() devuelve la página aunque no exista: se comprueba que haya vista)
  const rutaOk=h=>{history.replaceState(null,'',h);const r=route(),v=curView();let bien=v==='combate'||!!document.getElementById('view-'+v);
    if(/^#compendio\\//.test(h))bien=bien&&r.tab===h.split('/')[1];if(/^#personajes\\//.test(h))bien=bien&&!!r.slug;history.replaceState(null,'','#inicio');return bien;};
  try{
    await wait(1200);await esperaAcceso();
    PREFS.efectos=false;   // aquí no se prueban los efectos: con ellos, el cambio de vista deja clones inertes del libro y la vista nueva oculta hasta que acaba la animación (a ritmo real, no virtual), y con la máquina cargada las comprobaciones caían en mitad
    await go('#inicio');
    ok('el estilo base está puesto y no hay interruptor de la portada',H.dataset.base==='cuero'&&!document.querySelector('[data-pfestilo="grimorio-portada"]')&&!(H.dataset.estilo||'').includes('grimorio-portada'));
    // datos reales: dos campañas (la primera adopta el espacio local, que empieza sin nombre) y un personaje
    Store.campaigns.create('La primera');Store.campaigns.create('La otra campaña');
    if(!pjCargado)pjLoad();
    PJ.push(Ficha.norm({id:'p1',nombre:'Aria',niveles:[{c:'mago',hp:6},{c:'mago',hp:4}],origen:'libre'}));
    renderHome();await wait(100);
    ok('el catálogo se ve y las tarjetas no (siguen en el DOM)',vis(G())&&!vis(document.querySelector('#view-inicio .bqs4'))&&document.querySelectorAll('#view-inicio .bqs4 .bq').length===4);
    // la barra: la placa usa la barra real; se añaden «Inicio» y los efectos, que mueven el control de Preferencias. El tema es oscuro y único: sin botón de tema
    // T4 (opción B): la portada no lleva cabecera (el libro es el menú: sus renglones llevan Buscar, Historial, Paleta, Efectos, Preferencias y Cuenta);
    // la barra sigue en el DOM con «Inicio» (#grbar-est, página actual) y el interruptor de efectos, ocultos
    // Desde 900 px la cabecera es la placa de latón (html.libro-placa) a caballo sobre el libro: solo [Inicio] (#brand), la búsqueda (en la portada,
    // la del catálogo encima) y la cuenta (#acct-btn); ni el título, ni el selector de campaña, ni la navegación
    const vb=s=>{const e=document.querySelector(s);return !!e&&e.checkVisibility({visibilityProperty:true});};
    ok('la portada lleva la placa (Inicio, búsqueda y cuenta), no la cabecera; la barra sigue en el DOM con «Inicio» (página actual) y los efectos, sin botón de tema',H.classList.contains('libro-placa')&&vis(document.querySelector('header.bar'))&&vb('#brand')&&vb('#acct-btn')&&!vb('#bar-tit')&&!vb('select#camp')
      &&!document.querySelector('.pagenav').checkVisibility()&&document.body.classList.contains('en-portada')
      &&!!document.querySelector('.pagenav a#grbar-est[href="#inicio"][aria-current="page"]')&&document.getElementById('grbar-est').textContent==='Inicio'&&!document.querySelector('#grbar .grbar-tema')&&!!document.querySelector('.bar .nav #grbar .grbar-ef input[role="switch"]'));
    ok('sin atributo de tema ni selector en Preferencias',!('theme' in H.dataset)&&!document.getElementById('pf-theme'));
    {const e=document.querySelector('#grbar .grbar-ef input'),antes=PREFS.efectos!==false;e.checked=!antes;e.dispatchEvent(new Event('change',{bubbles:true}));const d=PREFS.efectos!==false;e.checked=antes;e.dispatchEvent(new Event('change',{bubbles:true}));
      ok('el interruptor de efectos cambia la preferencia real (y vuelve)',d!==antes&&(PREFS.efectos!==false)===antes);}
    await go('#compendio');
    ok('fuera de la portada, la barra de una fila con «Inicio» (la marca) y el título; los efectos, solo en el catálogo; #grbar-est ya no es la página actual',vis(document.querySelector('header.bar'))&&vis(document.getElementById('brand'))&&document.getElementById('brand').getAttribute('href')==='#inicio'
      &&!!document.getElementById('bar-tit').textContent&&!vis(document.getElementById('grbar'))&&!vis(document.getElementById('grbar-est'))&&!document.getElementById('grbar-est').hasAttribute('aria-current'));
    await go('#inicio');await sec('camp');
    ok('cuatro cintas en una lista de pestañas: Campañas, Personajes, Compendio y Mesa del máster',!!q('.cat-cintas[role="tablist"]')&&qa('.cat-cinta[role="tab"]').map(c=>c.getAttribute('aria-label')).join()==='Campañas,Personajes,Compendio,Mesa del máster'&&qa('.cat-cinta[aria-selected="true"]').length===1);
    ok('una página de índice (con su título) y una del libro elegido',!!q('#cat-pag-izq[role="tabpanel"] #cat-ind-tit')&&q('#cat-ind-tit').textContent==='Campañas'&&!!q('#cat-pag-der #cat-der .cat-portada'));
    ok('un renglón por campaña: la activa abre la campaña y dice «activa»; la otra cambia a ella',rens('[data-grlomo="campana"]').filter(a=>a.matches('a[href="#campana"]')).length===1&&ren('a[href="#campana"]').querySelector('.cat-dato').textContent==='activa'&&!!ren('button[data-grlomo="campana"][data-act="campgo"][data-id]'));
    {const C=Store.campaigns,o=C.list().find(c=>c.nombre==='La otra campaña').id;   // B7: distintivos «One-shot» y «Terminado» en el renglón y la portada del libro
     C.setInfo(o,{tipo:'oneshot',estado:'cerrada'});grEstanteria();await wait(100);
     const r=ren('button[data-grlomo="campana"][data-act="campgo"][data-id="'+o+'"]'),l=catLibros().find(x=>x.id==='camp:'+o);
     ok('un one-shot terminado lleva sus distintivos en el renglón y en su portada',!!r&&r.querySelector('.cat-dato').textContent==='One-shot · Terminado'&&/one-shot, terminado/.test(r.getAttribute('aria-label'))&&l.sub==='One-shot · Terminado'&&/^One-shot/.test(l.rot)&&ren('a[href="#campana"]').querySelector('.cat-dato').textContent==='activa');
     C.setInfo(o,{tipo:'campana',estado:'abierta'});grEstanteria();await wait(100);}
    await sec('pj');
    ok('un renglón por personaje y el de todos',!!ren('a[data-grlomo="pj"][href="#personajes/p1"][data-clase="mago"]')&&!!ren('a[data-grlomo="pj"][href="#personajes"]'));
    await sec('comp');
    ok('un libro por apartado del compendio, más Referencia y Homebrew',ctabs().every(([k])=>!!ren('[data-grlib="'+k+'"]'))&&!!ren('a[href="#referencia"]')&&!!ren('a[href="#homebrew"]'));
    ok('las tablas abren su libro del compendio (D8: ya no la pantalla #tablas)',!!ren('a[data-grlib="tablas"][href="#compendio/tablas"]')&&!ren('a[href="#tablas"]'));
    await sec('mesa');
    ok('la mesa del máster: combate, pantalla del máster (la ventana de mesa), dados y módulos',!!ren('a[data-grobj="pantalla"][href="#combate"]')&&!!ren('a[data-grobj="ventana"][href="#mesa"]')&&!!ren('[data-cat-id="dados"]')&&!!ren('a[data-grobj="modulos"][href="#modulos"]'));
    // (la revisión, solo con pendientes; la pantalla completa, solo en móvil y tablet: ver js/pwa.js)
    ok('la mesa, en orden: Mapa táctico, Pantalla del máster, Dados rápidos, Historial de tiradas, Cambios de jugadores, Módulos…, Paleta de comandos, Preferencias, Efectos, Cuenta y copias, Novedades',
      rens('[data-cat-id]').map(r=>r.dataset.catId).filter(k=>k!=='revision'&&k!=='pantcomp').join()==='pantalla,ventana,dados,historial,cambios,modulos,paleta,prefs,efectos,cuenta,novedades'
      &&tits().slice(0,4).join('|')==='Mapa táctico|Pantalla del máster|Dados rápidos|Historial de tiradas');
    catElige('cambios',false);
    ok('«Cambios de jugadores» sin propuestas: sin chapita, las cartas con la marca y «Revisar» a su página',ren('[data-cat-id="cambios"]').getAttribute('href')==='#cambios-jugadores'
      &&!ren('[data-cat-id="cambios"] .cat-chapita')&&ren('[data-cat-id="cambios"]').querySelector('.cat-dato').textContent==='nada pendiente'
      &&!!q('#cat-der .cat-o-cartas svg')&&q('#cat-der a.cat-abrir[href="#cambios-jugadores"]')?.textContent==='Revisar'&&document.getElementById('hs-cambios').hidden);
    catElige('ventana',false);
    ok('«Pantalla del máster» dibuja la pantalla de tres paneles y abre #mesa con «Abrir la pantalla»',!!q('#cat-der .cat-o-pantalla')&&q('#cat-der a.cat-abrir[href="#mesa"][data-grobj="ventana"]')?.textContent==='Abrir la pantalla'&&ren('[data-cat-id="ventana"]').querySelector('.cat-dato').textContent==='ventana de mesa');
    catElige('dados',false);
    ok('los dados: d20, d100 y tabla al azar en la página, la bandeja y el menú de siempre',!!q('#cat-der [data-cat-tirar="d20"]')&&!!q('#cat-der [data-cat-tirar="d100"]')&&!!q('#cat-der [data-cat-tirar="tabla"]')&&!!q('#cat-der .cat-o-dados .cat-band .cat-fieltro')&&!!q('#cat-der .cat-dados-w button[data-grobj="dados"][aria-haspopup="menu"]'));
    ok('preferencias, cuenta y novedades',!!ren('button[data-grobj="preferencias"][data-act="pfopen"]')&&!!ren('button[data-grobj="cuenta"][data-act="acopen"]')&&!!ren('a[data-grobj="novedades"][href="#cambios"]'));
    ok('la revisión solo con pendientes',!!ren('[data-grobj="revision"]')===(pendAll().length>0));
    // el catálogo como menú: lo de la cabecera, con sus mismas acciones
    ok('historial de tiradas y paleta de comandos, con las acciones de la cabecera',!!ren('button[data-cat-id="historial"][data-act="histopen"]')&&!!ren('button[data-cat-id="paleta"][data-act="openpal"]'));
    ok('la pantalla completa solo donde la barra ofrece su botón',!!ren('[data-cat-id="pantcomp"][data-act="pantcomp"]')===!document.getElementById('pant-comp').hidden);
    {catElige('efectos',false);const antes=PREFS.efectos!==false,dato=()=>ren('[data-cat-id="efectos"]').querySelector('.cat-dato').textContent;
      const d0=dato();q('#cat-der button.cat-abrir[data-act="grefectos"]').click();await wait(40);
      const cambia=(PREFS.efectos!==false)!==antes&&dato()!==d0&&document.querySelector('#grbar .grbar-ef input').checked===(PREFS.efectos!==false);
      q('#cat-der button.cat-abrir[data-act="grefectos"]').click();await wait(40);
      ok('«Efectos» cambia la misma preferencia que el interruptor de la barra (y vuelve)',cambia&&(PREFS.efectos!==false)===antes&&dato()===d0);}
    await sec('camp');
    ok('el grupo de la campaña (el «Grupo» de la cabecera) en Campañas',!!ren('a[data-cat-id="grupo"][href="#jugadores"]'));
    await sec('comp');
    ok('el buscador con filtros (el «Buscar» de la cabecera) en el Compendio',!!ren('button[data-cat-id="buscar"][data-act="openbest"]'));
    await sec('mesa');
    catElige('pantalla',false);
    ok('sin combate, «Mapa táctico» con su tablilla y «Abrir el mapa táctico» (ya no «Jugar en mesa»)',ren('[data-cat-id="pantalla"]').querySelector('.cat-tit').textContent==='Mapa táctico'&&ren('[data-cat-id="pantalla"]').querySelector('.cat-dato').textContent==='iniciativa y turnos'
      &&!!q('#cat-der .cat-o-combate svg')&&!q('#cat-der .cat-o-pantalla')&&q('#cat-der a.cat-abrir.cat-pantalla[href="#combate"]').textContent==='Abrir el mapa táctico'&&/^Mapa táctico/.test(q('#cat-der .cat-o-combate').getAttribute('aria-label'))&&!/Jugar en mesa/.test(G().textContent));
    const enl=await enCadaCinta(()=>qa('a[href]').map(a=>a.getAttribute('href')));
    ok('cada enlace va a una ruta que route() reconoce',enl.length>=15&&enl.every(rutaOk));
    const sinNombre=await enCadaCinta(()=>qa('.cat-renglon,.cat-cinta,#cat-der .cat-btn').filter(a=>(a.getAttribute('aria-label')||a.textContent).trim().length<4));
    ok('cada renglón, cinta y botón tiene su nombre accesible',!sinNombre.length);
    // sin relleno: cada índice lleva solo sus renglones reales (los libros aparecen a medida que hay contenido)
    const relleno=await enCadaCinta(()=>qa('#cat-izq .cat-indice > li').filter(li=>li.children.length!==1||!li.firstElementChild.matches('a.cat-renglon[href],button.cat-renglon')));
    ok('no hay renglones de relleno decorativos',!relleno.length&&!/grest-falso|grest-relleno/.test(G().innerHTML));
    const peq=await enCadaCinta(()=>qa('.cat-renglon,.cat-cinta,.cat-btn,.cat-orden button').filter(a=>{if(!a.offsetParent)return false;const r=a.getBoundingClientRect();return r.width<44||r.height<44;}));
    ok('objetivos de 44 px o más',!peq.length);
    ok('sin desplazamiento horizontal de la página',document.documentElement.scrollWidth<=innerWidth+1);
    // combate en curso: la nota «Hoy» y la pantalla lo dicen
    state.active=true;state.round=3;renderHome();await sec('mesa');catElige('pantalla',false);
    ok('con combate, «Seguir el combate · ronda 3» en la nota «Hoy» y en la pantalla',q('.cat-hoy').textContent.includes('Seguir el combate · ronda 3')&&q('#cat-der .cat-abrir').textContent==='Seguir el combate'&&ren('[data-cat-id="pantalla"]').querySelector('.cat-dato').textContent==='ronda 3');
    // la franja «Combate en curso» de las tarjetas no sale: lo dicen la píldora de la barra y el catálogo
    ok('con combate, la franja «Hoy» de las tarjetas queda vacía y oculta',document.getElementById('hs-hoy').hidden&&!document.getElementById('hs-hoy').innerHTML);
    await sec('camp');
    ok('sin el encabezado «¿Qué hacemos hoy?» ni el chip de campaña: se cambia desde el índice',!document.querySelector('#view-inicio .campchiprow,#hs-campname')&&!/Qué hacemos hoy/.test(document.getElementById('view-inicio').textContent)&&!!ren('button[data-act="campopen"]'));
    // a escritorio, las dos páginas a la vez y las cintas por el borde, en columna (la vista índice/libro es solo de la versión reducida)
    ok('a escritorio, el índice y el libro a la vez',!matchMedia('(max-width:899px)').matches&&vis(q('.cat-izq'))&&vis(q('.cat-der'))&&getComputedStyle(q('.cat-cintas')).flexDirection==='column'&&!vis(q('.cat-volver')));
    state.active=false;renderHome();
    // jugador
    // B6: el jugador lleva un personaje suyo (dueno = su cuenta) unido a la campaña activa; sin él solo vería «Unir personaje» (jugador-sin-personaje-ui)
    SB_USER={id:'u-jug'};PJC.push(Ficha.norm({id:'cj1',nombre:'Bram',niveles:[{c:'guerrero',hp:10}],origen:'campana',campana:Store.campaigns.active(),dueno:'u-jug'}));
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');renderHome();
    ok('el jugador tiene personaje en la campaña (no es «jugador sin personaje»)',!jugSinPj());
    ok('el jugador ve «Mi mesa»',q('#cat-cinta-mesa').getAttribute('aria-label')==='Mi mesa');
    const jugMesa=await enCadaCinta(()=>[...['pantalla','ventana','dados','cambios','modulos','revision'].filter(k=>q('[data-grobj="'+k+'"],[data-cat-id="'+k+'"]')),...(q('a[href="#combate"],a[href="#mesa"],[data-cat-tirar]')?['enlace']:[])]);
    ok('el jugador no ve la pantalla, la ventana de mesa, los dados, los módulos ni la revisión',!jugMesa.length);
    await sec('comp');
    ok('el jugador ve el libro de Criaturas (fichas censuradas) pero no el de Tablas',!!ren('[data-grlib="criaturas"]')&&!q('[data-grlib="tablas"]')&&!q('a[href="#tablas"]')&&!q('a[href="#compendio/tablas"]'));
    ok('el jugador sigue viendo el compendio',!!ren('[data-grlib="conjuros"]'));
    ok('el jugador tiene el buscador',!!ren('[data-act="openbest"]'));
    await sec('mesa');
    ok('el jugador conserva Preferencias y Cuenta',!!ren('[data-act="pfopen"]')&&!!ren('[data-act="acopen"]'));
    ok('el jugador tiene el historial de tiradas, la paleta y los efectos',!!ren('[data-act="histopen"]')&&!!ren('[data-act="openpal"]')&&!!ren('[data-act="grefectos"]'));
    await sec('pj');
    ok('el jugador sigue viendo sus personajes',!!ren('a[href="#personajes/p1"]'));
    await sec('camp');
    ok('el jugador no tiene el grupo del máster',!q('[data-cat-id="grupo"]')&&!q('a[href="#jugadores"]'));
    ok('el jugador tiene «Ver el diario» en su campaña activa',[...q('#cat-der .cat-acc').querySelectorAll('a')].some(a=>a.getAttribute('href')==='#campana/diario'&&a.textContent==='Ver el diario'));
    Store.campaigns.setRol(Store.campaigns.active(),'master');SB_USER=null;{const k=PJC.findIndex(f=>f.id==='cj1');if(k>=0)PJC.splice(k,1);}renderHome();
    // sin personajes: la cinta lleva solo «Crear un personaje» y el libro conserva su alto
    {await sec('pj');const alto=()=>Math.round(G().getBoundingClientRect().height),a0=alto();
      const guard=PJ.splice(0),guardC=PJC.splice(0);renderHome();await wait(40);
      const lp=rens('[data-grlomo="pj"]');
      ok('sin personajes, la cinta solo lleva «Crear un personaje» y la nota de que aún no hay',lp.length===1&&lp[0].matches('button[data-act="pjnew"]')&&/Aún no hay personajes/.test(q('#cat-izq .cat-vacio').textContent));
      ok('sin personajes, el libro conserva su alto',alto()===a0);
      PJ.push(...guard);PJC.push(...guardC);renderHome();}
    // los títulos largos se ven enteros en el índice: sin recorte ni puntos suspensivos
    {const largo='Una campaña con un nombre muy largo que el índice no corta';/* 58: los nombres de campaña se recortan a 60 */Store.campaigns.create(largo);renderHome();await sec('camp');
      const r=rens('[data-grlomo="campana"]').find(x=>x.querySelector('.cat-tit').textContent===largo),t=r&&r.querySelector('.cat-tit'),rt=t&&t.getBoundingClientRect(),rr=r&&r.getBoundingClientRect();
      ok('un título largo se ve entero en el índice',!!t&&t.scrollWidth<=t.clientWidth+1&&t.scrollHeight<=t.clientHeight+1&&rt.top>=rr.top-1&&rt.bottom<=rr.bottom+1&&getComputedStyle(t).textOverflow!=='ellipsis'&&getComputedStyle(t).webkitLineClamp==='none');}
    // la búsqueda: filtra sin tildes ni mayúsculas, dice dónde más hay, Esc la borra; «/» la enfoca y Ctrl K sigue siendo la paleta
    {await sec('camp');const i=q('#cat-q'),n0=rens().length;i.focus();i.value='OTRA CAMPANA';i.dispatchEvent(new Event('input',{bubbles:true}));await wait(40);
      ok('la búsqueda filtra el índice sin tildes ni mayúsculas y no pierde el foco',tits().join('|')==='La otra campaña'&&/^1 de \\d+ con «OTRA CAMPANA»$/.test(q('#cat-izq .cat-indcab p').textContent)&&document.activeElement===i);
      i.value='Aria';i.dispatchEvent(new Event('input',{bubbles:true}));await wait(40);
      ok('sin resultados en la cinta, lo dice y ofrece «También en: Personajes (1)»',/Ningún libro de esta sección se llama así/.test(q('#cat-izq .cat-vacio').textContent)&&q('.cat-pie-busq [data-cat-ir-sec="pj"]').textContent==='Personajes (1)');
      q('.cat-pie-busq [data-cat-ir-sec="pj"]').click();await wait(40);
      ok('«También en» lleva a esa cinta con la búsqueda puesta',q('.cat-cinta[aria-selected="true"]').dataset.catSec==='pj'&&tits().join('|')==='Aria'&&q('#cat-pag-der').getAttribute('aria-label')==='Libro elegido: Aria');
      {const i2=q('#cat-q');i2.focus();tecla(i2,'Escape');await wait(40);   // la cinta nueva repintó la placa: el campo es otro
        ok('Esc borra la búsqueda y vuelve el índice entero',i2.value===''&&rens('[data-cat-id]').length>1&&!q('.cat-pie-busq'));}
      await sec('camp');ok('el índice de Campañas, entero de nuevo',rens().length===n0);
      document.activeElement.blur();tecla(document.body,'/');
      ok('«/» enfoca la búsqueda del catálogo',document.activeElement===q('#cat-q'));
      document.activeElement.blur();tecla(document.body,'k',{ctrlKey:true});await wait(100);
      ok('Ctrl K sigue abriendo la paleta',!document.getElementById('palmodal').hidden);
      tecla(document.body,'/');
      ok('con la paleta abierta, «/» no se lleva el foco',document.activeElement!==q('#cat-q'));
      Paleta.cierra();await wait(100);}
    // orden Uso / A–Z: los libros por título y los huecos al final; la elección sobrevive al repintado
    {await sec('camp');q('[data-cat-orden="az"]').click();await wait(40);
      const t=tits('[data-cat-id^="camp:"]');
      ok('A–Z ordena los libros por título',t.join('|')===[...t].sort((a,b)=>a.localeCompare(b,'es')).join('|')&&t[0]==='La otra campaña'&&q('[data-cat-orden="az"]').getAttribute('aria-pressed')==='true'&&document.activeElement===q('[data-cat-orden="az"]'));
      ok('con A–Z, «Crear campaña» y «Cambiar de campaña» van al final',rens('[data-cat-id]').slice(-2).every(r=>r.classList.contains('cat-accion')));
      renderHome();await wait(40);
      ok('el orden sobrevive al repintado',q('[data-cat-orden="az"]').getAttribute('aria-pressed')==='true'&&tits('[data-cat-id^="camp:"]')[0]==='La otra campaña');
      q('[data-cat-orden="uso"]').click();await wait(40);
      ok('«Uso» vuelve al orden de siempre (la activa primero)',ren('[data-cat-id^="camp:"]').matches('a[href="#campana"]'));}
    // las cintas son pestañas: flechas, Inicio y Fin
    {const c=q('#cat-cinta-camp');c.focus();tecla(c,'ArrowDown');await wait(40);
      ok('↓ pasa a la cinta siguiente, con el foco',document.activeElement.id==='cat-cinta-pj'&&q('#cat-cinta-pj').getAttribute('aria-selected')==='true'&&qa('.cat-cinta[tabindex="0"]').length===1);
      tecla(document.activeElement,'End');await wait(40);ok('Fin, a la última cinta',document.activeElement.id==='cat-cinta-mesa');
      tecla(document.activeElement,'Home');await wait(40);ok('Inicio, a la primera',document.activeElement.id==='cat-cinta-camp');
      tecla(document.activeElement,'ArrowUp');await wait(40);ok('↑ desde la primera da la vuelta a la última',document.activeElement.id==='cat-cinta-mesa');}
    // el teclado del índice: ↑/↓, Fin, → a «Abrir» y ↑ desde el primero a la búsqueda
    {await sec('camp');const R0=rens(),p=R0[0];p.focus();tecla(p,'ArrowDown');
      ok('↓ en el índice pasa al renglón siguiente',document.activeElement===rens()[1]);
      tecla(document.activeElement,'End');ok('Fin, al último renglón',document.activeElement===rens().at(-1));
      rens()[0].focus();tecla(document.activeElement,'ArrowRight');ok('→ pasa a «Abrir» del libro elegido',document.activeElement===q('#cat-der .cat-abrir'));
      rens()[0].focus();tecla(document.activeElement,'ArrowUp');ok('↑ desde el primero sube a la búsqueda',document.activeElement===q('#cat-q'));}
    // la cinta abierta y el libro elegido de cada una sobreviven a los repintados
    {await sec('pj');catElige('pj-todos',false);renderHome();await wait(40);
      ok('la elección sobrevive a renderHome',q('.cat-cinta[aria-selected="true"]').dataset.catSec==='pj'&&q('#cat-izq [aria-current="true"]').dataset.catId==='pj-todos'&&q('#cat-pag-der').getAttribute('aria-label')==='Libro elegido: Todos los personajes');
      await sec('camp');await sec('pj');
      ok('y a cambiar de cinta y volver',q('#cat-izq [aria-current="true"]').dataset.catId==='pj-todos');
      await sec('camp');}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  ${FIN}
})();
</script>`;

// la versión reducida (390 px): una página; el índice o, al tocar un renglón, la página del libro con «‹ Índice»; las cintas arriba, en fila
const TAIL_390=`<script>
(async()=>{${COMUN}
  try{
    await wait(1200);await esperaAcceso();
    location.hash='#inicio';await wait(500);
    Store.campaigns.create('Una campaña con un nombre bastante largo para la versión reducida');
    if(!pjCargado)pjLoad();
    PJ.push(Ficha.norm({id:'p1',nombre:'Aria Vientoalto de las Colinas Lejanas',niveles:[{c:'mago',hp:6},{c:'mago',hp:4}],origen:'libre'}));
    renderHome();await wait(200);await sec('camp');
    const pl=()=>q('.cat-pliego');
    ok('la ventana está bajo el corte de 900 px',matchMedia('(max-width:899px)').matches);
    ok('empieza en la vista índice: se ve el índice y no la página del libro',pl().dataset.catVista==='indice'&&vis(q('.cat-izq'))&&!vis(q('.cat-der')));
    {const c=qa('.cat-cinta').map(x=>x.getBoundingClientRect()),p=pl().getBoundingClientRect();
      ok('las cintas van arriba, en fila',c.every(r=>Math.abs(r.top-c[0].top)<12&&r.top<p.top)&&c.every((r,i)=>!i||r.left>=c[i-1].right-1));}
    ok('ningún título del índice se recorta',rens().every(r=>{const t=r.querySelector('.cat-tit');return t.scrollWidth<=t.clientWidth+1&&t.scrollHeight<=t.clientHeight+1;}));
    ok('cada renglón, 44 px de alto o más y dentro de la página',rens().every(r=>{const a=r.getBoundingClientRect(),b=q('#cat-izq').getBoundingClientRect();return a.height>=44&&a.left>=b.left-1&&a.right<=b.right+1;}));
    ok('los renglones conservan su enlace o su acción y su nombre accesible',rens().every(l=>(l.matches('a[href]')||l.matches('button[data-act]')||l.matches('button[data-cat-ir]'))&&(l.getAttribute('aria-label')||'').length>3)&&!!ren('button[data-grlomo="campana"][data-act="campopen"]'));
    // tocar un renglón: la página del libro, sin navegar
    await sec('pj');const r=ren('a[href="#personajes/p1"]');r.click();await wait(40);
    ok('tocar un renglón lleva a la página del libro, sin navegar',location.hash==='#inicio'&&pl().dataset.catVista==='libro'&&!vis(q('.cat-izq'))&&vis(q('.cat-der'))&&q('#cat-pag-der').getAttribute('aria-label')==='Libro elegido: Aria Vientoalto de las Colinas Lejanas');
    ok('en la página del libro, «‹ Índice» y sin la búsqueda',vis(q('.cat-volver button'))&&!vis(q('.cat-buscador'))&&q('#cat-der .cat-abrir').getAttribute('href')==='#personajes/p1');
    q('.cat-volver button').click();await wait(40);
    ok('«‹ Índice» vuelve al índice con el foco en el renglón elegido',pl().dataset.catVista==='indice'&&vis(q('.cat-izq'))&&document.activeElement===ren('a[href="#personajes/p1"]'));
    ren('a[href="#personajes/p1"]').click();await wait(40);document.activeElement.blur();tecla(document.body,'/');
    ok('«/» vuelve al índice y enfoca la búsqueda',pl().dataset.catVista==='indice'&&document.activeElement===q('#cat-q'));
    ren('a[href="#personajes/p1"]').click();await wait(40);q('#cat-cinta-comp').click();await wait(40);
    ok('cambiar de cinta vuelve a la vista índice',pl().dataset.catVista==='indice'&&q('#cat-ind-tit').textContent==='Compendio');
    ok('sin desplazamiento horizontal de la página',document.documentElement.scrollWidth<=innerWidth+1);
    state.active=true;state.round=2;renderHome();
    ok('con combate, sin franja «Combate en curso» de las tarjetas',document.getElementById('hs-hoy').hidden&&!document.getElementById('hs-hoy').innerHTML);
    state.active=false;renderHome();
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  ${FIN}
})();
</script>`;

// Renombrar una campaña desde el gestor (sin recargar) pone al día su renglón en el índice de la portada
const TAIL_RENOMBRA=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const tits=()=>[...document.querySelectorAll('#gr-estanteria #cat-izq .cat-renglon[data-grlomo="campana"] .cat-tit')].map(s=>s.textContent);
  try{
    await wait(1200);
    location.hash='#inicio';await wait(500);
    const id=Store.campaigns.create('La otra campaña');
    renderHome();await wait(250);catCambiaSec('camp');
    ok('antes de renombrar, el renglón lleva el nombre viejo',tits().includes('La otra campaña'));
    campOpen();await wait(100);
    const inp=document.querySelector('#camp-list [data-camp="'+id+'"]');
    inp.value='Las minas de Phandelver';inp.dispatchEvent(new Event('change',{bubbles:true}));await wait(100);
    ok('tras renombrar desde el gestor, el renglón muestra el nombre nuevo',tits().includes('Las minas de Phandelver')&&!tits().includes('La otra campaña'));
    document.querySelector('#campmodal [data-act="campclose"]').click();await wait(100);
    ok('al cerrar el gestor, el renglón sigue con el nombre nuevo',tits().includes('Las minas de Phandelver'));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

// Una sola cubierta (libroMide): desde 900 px, la cubierta de cuero de la portada, del libro de campaña, del compendio y de la hoja del
// personaje mide y se coloca igual (mismo getBoundingClientRect), sin desplazar la página. El aviso de «sin módulos» de la portada empuja
// el libro hacia abajo a propósito (no se monta): se esconde para medir
const TAIL_CUBIERTA=`<script>
(async()=>{${COMUN}
  const go=async h=>{location.hash=h;await wait(700);scrollTo(0,0);await wait(100);};
  try{
    await wait(1200);await esperaAcceso();
    PREFS.efectos=false;   // desde 900 px el cambio de libro lleva su efecto (cierre y apertura, o el tope de 3,5 s con el tiempo virtual): aquí se miden las cubiertas, con el cambio en el acto
    Store.campaigns.create('La primera');if(!pjCargado)pjLoad();
    PJ.push(Ficha.norm({id:'p1',nombre:'Aria',niveles:[{c:'mago',hp:6},{c:'mago',hp:4}],origen:'libre'}));
    const caja=s=>{const e=document.querySelector(s);if(!e||!e.getClientRects().length)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round);};
    const sinScroll=()=>document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth+1;
    const M={};let A=0,B=-1;   // A: lo que mide la barra en las otras vistas; B: --barh en la portada
    for(const [n,h,s] of [['campaña','#campana','.vpage:not([hidden]) .gc-cuero'],['compendio','#compendio/reglas','.vpage:not([hidden]) .gk-cuero'],['hoja','#personajes/p1','#pj-body>.pjsheet'],['portada','#inicio','#gr-estanteria .cat-cuero']]){
      await go(h);
      if(n==='portada'){const b=document.getElementById('hs-nomods');if(b)b.hidden=true;libroMide();await wait(100);B=parseFloat(getComputedStyle(H).getPropertyValue('--barh'));}
      else A=Math.max(A,document.querySelector('header.bar').offsetHeight);
      M[n]=caja(s);ok(n+': la cubierta se ve y la página no se desplaza',!!M[n]&&sinScroll());
    }
    const ref=M['portada']||[0,0,0,0];
    // un solo tamaño de libro: desde 900 px la cabecera es una placa a caballo sobre el borde de arriba del libro (--barh 0), así que la
    // cubierta de campaña, compendio y hoja es la MISMA que la de la portada (mismo sitio, ancho y alto), no más abajo
    const c0=M['campaña']||[0,0,0,0];
    for(const n of ['compendio','hoja'])ok(n+': misma cubierta que la de campaña ('+M[n]+' frente a '+c0+')',!!M[n]&&M[n].every((v,i)=>Math.abs(v-c0[i])<=1));
    for(const n of ['campaña','compendio','hoja'])ok(n+': misma cubierta que la portada ('+M[n]+' frente a '+ref+')',!!M[n]&&M[n].every((v,i)=>Math.abs(v-ref[i])<=1));
    ok('en la portada la barra no se ve (--barh 0) y en las demás mide una fila ('+A+' px)',B===0&&A>40&&A<=110);
    ok('la cubierta llena la ventana bajo la placa: hasta 2000 px de ancho y al menos 440 de alto',ref[2]>0&&ref[2]<=2000&&ref[3]>=440&&ref[1]+ref[3]<=innerHeight);
    ok('las medidas, en <html> (--libro-*)',['--libro-ancho','--libro-alto','--libro-top','--libro-x'].every(k=>parseFloat(H.style.getPropertyValue(k))>0)&&Math.round(parseFloat(H.style.getPropertyValue('--libro-alto')))===ref[3]);
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  ${FIN}
})();
</script>`;

// Cerrar y abrir entre libros (tanda 7, libroCambia): portada → campaña → compendio → hoja → otro libro del compendio → Atrás → portada. Cada
// cambio de libro parte el libro con clones (.libro-clon: hoja y tapa; .libro-sombra) y un parpadeo (.libro-velo) mientras dura, termina en la
// vista correcta y no deja clones, libro oculto o recortado, libroTr ni ningún inert colgados; dentro del mismo libro no se usa. Otro enlace a
// media animación la corta y pinta el destino. Con Efectos apagado o con «menos movimiento», el cambio es en el acto y sin clones
const TAIL_TRANS=`<script>
(async()=>{${COMUN}
  try{
    await wait(1200);await esperaAcceso();
    Store.campaigns.create('La primera');if(!pjCargado)pjLoad();
    PJ.push(Ficha.norm({id:'p1',nombre:'Aria',niveles:[{c:'mago',hp:6}],origen:'libre'}));
    location.hash='#inicio';await wait(800);
    const inert0=document.querySelectorAll('[inert]').length;
    const vista=id=>{const v=document.getElementById('view-'+id);return !!v&&!v.hidden;};
    const capas=()=>document.querySelectorAll('.libro-clon,.libro-tapa,.libro-hoja,.libro-sombra,.libro-velo').length;
    // si llegó a partirse el libro: los clones nacen en el acto (con el tiempo virtual las animaciones pueden no avanzar y limpia el tope)
    let vistos=0;new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1&&n.matches('.libro-clon,.libro-velo'))vistos++;}).observe(document.body,{childList:true,subtree:true});
    const libros=()=>[...document.querySelectorAll('.cat-libro,.gc-libro,.gk-libro,.gd-libro,.cr-vista,#pj-body>.pjsheet,#pj-body>.pl-libro')];
    const limpio=()=>libroTr===null&&!capas()&&document.querySelectorAll('[inert]').length===inert0
      &&libros().every(e=>!e.style.visibility&&!e.style.opacity&&!e.style.clipPath&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).translate==='none')
      &&document.documentElement.scrollWidth<=innerWidth+1;   // y nada desborda la ventana
    // más que LIBRO_TOPE: termine la animación o el tope, todo debe quedar limpio
    const pasa=async(h,id,extra)=>{const n=vistos;location.hash=h;await wait(4000);
      ok(h+': termina en su vista, sin clones, libro oculto ni inert colgados',vista(id)&&location.hash.startsWith(h)&&limpio()&&(!extra||extra()));
      ok(h+': cambia de libro partiéndolo (hoja, tapa y parpadeo)',vistos>n);};
    await pasa('#campana','campana');
    {const n=vistos;location.hash='#campana/jugadores';await wait(1200);
      ok('dentro del mismo libro (campaña → Grupo) no hay cambio de libro',vista('jugadores')&&vistos===n&&limpio());}
    await pasa('#compendio/conjuros','conjuros');
    await pasa('#personajes/p1','personajes',()=>!!document.querySelector('#pj-body>.pjsheet'));
    await pasa('#compendio/reglas','compendio');
    {const n=vistos;history.back();await wait(4000);
      ok('Atrás también cierra y abre, y no se queda colgado',location.hash==='#personajes/p1'&&vista('personajes')&&limpio()&&vistos>n);}
    await pasa('#inicio','inicio');
    // otro enlace a media animación: se corta, sin clones, y se pinta el destino
    {location.hash='#campana';await wait(120);const medio=libroTr!==null&&capas()>0;location.hash='#compendio/conjuros';await wait(80);
      ok('otro enlace durante el efecto lo corta y pinta el destino',medio&&vista('conjuros')&&!vista('campana')&&libroTr===null&&!capas()&&limpio());}
    await wait(4000);
    // Efectos apagado: en el acto, sin clones
    PREFS.efectos=false;
    {const n=vistos;location.hash='#campana';await wait(60);
      ok('con Efectos apagado, el cambio es en el acto y sin clones',vista('campana')&&vistos===n&&limpio());}
    delete PREFS.efectos;
    // «menos movimiento»: grMovOn() lo mira en cada cambio
    {const mm=window.matchMedia;window.matchMedia=s=>/reduced-motion/.test(s)?{matches:true,addEventListener(){},removeEventListener(){}}:mm.call(window,s);
      const n=vistos;location.hash='#compendio/conjuros';await wait(60);window.matchMedia=mm;
      ok('con «menos movimiento», el cambio es en el acto y sin clones',vista('conjuros')&&vistos===n&&limpio());}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  ${FIN}
})();
</script>`;

function corre(nombre,cola,ancho,minimo,exacto){
  return async()=>{
    const srv=http.createServer((q,r)=>{
      const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
      if(u==='/'+nombre){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,cola));}
      const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
      if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
      try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
    });
    await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
    const port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-portada-'));
    try{
      const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
        `--user-data-dir=${prof}`,`--window-size=${ancho},900`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/${nombre}`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
      const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
      assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
      const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
      assert.deepEqual(R.err,[],'errores de JavaScript');
      assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
      if(exacto)assert.equal(R.c.length,minimo,'el flujo se quedó a medias ('+R.c.length+')');
      else assert.ok(R.c.length>=minimo,'el flujo se quedó a medias ('+R.c.length+')');
    }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
  };
}

testNav('Grimorio en la portada: el catálogo (cintas, índice, libro, búsqueda, orden y teclado)',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},corre('__portada.html',TAIL,1280,59));
testNav('Grimorio en la portada: vista índice / libro a 390 px',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},corre('__portada390.html',TAIL_390,390,13,true));
testNav('Grimorio en la portada: renombrar una campaña en el gestor cambia su renglón',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},corre('__renombra.html',TAIL_RENOMBRA,1280,3,true));
testNav('una sola cubierta: portada, campaña, compendio y hoja miden y se colocan igual (1440 px)',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},corre('__cubierta.html',TAIL_CUBIERTA,1440,12,true));
testNav('cerrar y abrir entre libros: portada, campaña, compendio y hoja; Atrás; corte; sin efectos y con «menos movimiento» en el acto (1440 px)',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},corre('__trans.html',TAIL_TRANS,1440,15));

const CSS=()=>[...PAGE.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
const partes=sel=>{const o=[];let d=0,a='';for(const ch of sel){if(ch==='(')d++;if(ch===')')d--;if(ch===','&&!d){o.push(a);a='';}else a+=ch;}o.push(a);return o.map(x=>x.trim()).filter(Boolean);};   // las comas de :is(…) no separan selectores
// el bloque de una regla @ (p. ej. «@media (max-width:899px){»): su contenido, con las llaves equilibradas
const bloque=(css,ini)=>{const i=css.indexOf(ini);if(i<0)return '';let d=0,j=css.indexOf('{',i);const a=j;for(;j<css.length;j++){if(css[j]==='{')d++;if(css[j]==='}'&&!--d)break;}return css.slice(a,j);};

// Estático: la portada ya no es una zona (ni en el arranque, ni en ESTILO_ZONAS, ni en Preferencias) y su CSS cuelga del estilo base
test('el catálogo es la portada del estilo base: sin zona ni casilla, y su CSS cuelga de html[data-base="cuero"]',()=>{
  assert.ok(!PAGE.includes('grimorio-portada'),'no queda ninguna referencia a la zona «grimorio-portada»');
  assert.ok(PAGE.includes("dataset.estilo='grimorio-ficha grimorio-compendio grimorio-campana grimorio-diario mesa-arcana anillos grimorio-cronica'"),'el arranque sigue con las demás zonas (siempre activas desde E6)');
  assert.ok(PAGE.includes('<div id="gr-estanteria" hidden></div>'),'el contenedor, oculto hasta que renderHome lo pinta');
  assert.ok(!/grest-falso|grest-relleno/.test(PAGE),'quedan restos de los lomos de relleno');
  const css=CSS();
  assert.ok(!/\.grest-(balda|libros|lomo|tabla|mesa|objs|t\b|n\b)/.test(css),'queda CSS de la estantería antigua');
  const reglas=[...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(m=>/\.cat-|\.grest|#gr-estanteria|#grbar|\.grbar|--gr-madera|--gr-mesa/.test(m[1]+m[2]));
  assert.ok(reglas.length>=120,'faltan las reglas del catálogo');
  for(const [,sel] of reglas)for(const s of partes(sel))
    assert.match(s,/^html\[data-base="cuero"\]/,'selector fuera de ámbito: '+s);
  assert.ok(!reglas.some(([,,b])=>/!important/.test(b)),'sin !important');
  // la placa de la barra vale igual en la app de escritorio (ya sin barra lateral): ningún selector la excluye
  const zona=[...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(m=>/data-base="cuero"/.test(m[1]));
  for(const [,sel,b] of zona)for(const s of partes(sel)){
    assert.doesNotMatch(s,/:not\(\.app-escritorio\)/,'la placa excluye la app de escritorio: '+s);
    assert.ok(!/!important/.test(b),'sin !important: '+s);}
  // bajo 900 px el libro ocupa el alto que queda entre la barra y el pie (--cat-arriba / --cat-abajo, medidos por catMide), sin desplazar la página
  assert.match(css,/#gr-estanteria\{[^}]*height:max\(\d+px,calc\(100dvh - var\(--cat-arriba,\d+px\) - var\(--cat-abajo,0px\)\)\)/,'el alto del libro cambió');
  assert.match(PAGE,/function catMide\(\)\{\n  if\(innerWidth>=900\)\{libroMide\(\);return;\}/,'falta catMide (y que desde 900 px mande libroMide)');
  // desde 900 px, la cubierta común de los cuatro libros (libroMide escribe --libro-* en <html>): el catálogo la toma tal cual
  assert.match(PAGE,/function libroMide\(\)\{[\s\S]*?'--libro-ancho':[\s\S]*?'--libro-alto':[\s\S]*?'--libro-top':/,'falta libroMide');
  assert.match(PAGE,/const LIBRO_MIN=440,LIBRO_MAX=2000,/,'mínimo de alto y máximo de ancho de la cubierta');
  assert.match(css,/@media \(min-width:900px\)\{\n  html\[data-base="cuero"\] #gr-estanteria\{height:auto;padding:0 0 18px\}\n  html\[data-base="cuero"\] \.cat-libro\{width:var\(--libro-ancho\);max-width:none;height:var\(--libro-alto\);margin:var\(--libro-mt\) 0 0 var\(--libro-ml\)\}/,'el catálogo, con la cubierta común');
});

// Estático: < 900 px, una página (data-cat-vista) y las cintas arriba; ≥ 900 px, dos páginas y las cintas por el borde
test('versión reducida del catálogo: vista índice / libro bajo 900 px',()=>{
  const css=CSS(),red=bloque(css,'@media (max-width:899px){\n  html[data-base="cuero"] #gr-estanteria{'),anc=bloque(css,'@media (min-width:900px){\n  html[data-base="cuero"] #gr-estanteria{');
  assert.ok(red&&anc,'faltan los bloques de 900 px');
  assert.match(red,/\.cat-pliego\[data-cat-vista="indice"\] \.cat-der,html\[data-base="cuero"\] \.cat-pliego\[data-cat-vista="libro"\] \.cat-izq\{display:none\}/,'una sola página: el índice o el libro');
  assert.match(red,/\.cat-volver\{display:flex/,'«‹ Índice» solo en la versión reducida');
  assert.match(red,/\.cat-pliego\[data-cat-vista="libro"\] \.cat-buscador\{display:none\}/,'sin búsqueda en la página del libro');
  assert.match(red,/\.cat-cintas\{[^}]*top:-40px/,'las cintas, arriba');
  assert.match(anc,/\.cat-pliego\{[^}]*grid-template-columns:minmax\(0,1fr\) 16px minmax\(0,1fr\)/,'dos páginas del mismo ancho (carcasa común) y el lomo a escritorio');
  assert.match(anc,/\.cat-cintas\{[^}]*flex-direction:column/,'las cintas por el borde, en columna');
  assert.match(css,/\nhtml\[data-base="cuero"\] \.cat-volver\{display:none\}/,'fuera de la versión reducida, sin «‹ Índice»');
  // objetivos de 44 px y títulos enteros (sin recorte ni puntos suspensivos)
  assert.match(css,/\nhtml\[data-base="cuero"\] \.cat-btn\{[^}]*min-width:44px;min-height:44px/,'los botones, 44 px o más');
  assert.match(css,/\nhtml\[data-base="cuero"\] \.cat-orden button\{[^}]*min-height:44px/,'Uso / A–Z, 44 px o más');
  const tit=[...css.matchAll(/html\[data-base="cuero"\] \.cat-tit(?: span)?\{([^}]*)\}/g)].map(m=>m[1]).join(';');
  assert.ok(tit&&!/line-clamp|text-overflow:ellipsis|white-space:nowrap/.test(tit),'el título del renglón no se recorta');
  // la búsqueda: «/» la enfoca (Ctrl K sigue siendo la paleta) y el filtro no distingue tildes
  assert.match(PAGE,/if\(e\.key!=='\/'\|\|e\.ctrlKey\|\|e\.metaKey\|\|e\.altKey/,'«/» sin modificadores');
  assert.match(PAGE,/const catNorm=s=>String\(s\?\?''\)\.normalize\('NFD'\)/,'la búsqueda sin tildes');
});

// Estático (tanda 7): cerrar y abrir entre libros. Un único hashchange decide (libroDe de la dirección vieja y la nueva); el efecto parte el
// libro con clones hermanos y element.animate (sin View Transitions), con guardas (sin anidar, corte, fotogramas y tope), perspectiva
// proporcional a la hoja y su CSS fijo; no quedan restos del efecto viejo (libro-cambia, el nombre «libro», libro-cierra/abre, 2600 px)
test('cerrar y abrir entre libros: hashchange único, clones con element.animate, guardas y CSS sin View Transitions',()=>{
  assert.ok(!PAGE.includes("addEventListener('hashchange',showView)"),'showView ya no escucha hashchange directamente');
  assert.match(PAGE,/addEventListener\('hashchange',e=>\{\n  if\(libroHecho\)\{[^\n]*\n  if\(paginaTr&&!\(paginaTr\.enCambio&&libroDe\(e\.oldURL\)===libroDe\(e\.newURL\)\)\)\{try\{paginaTr\.corta\(\);\}catch\{\}\}[^\n]*\n  if\(libroTr\)\{try\{libroTr\.corta\(\);\}catch\{\}\}[^\n]*\n  else if\(!libroVtActiva\(\)&&libroAnima\(libroDe\(e\.oldURL\),libroDe\(e\.newURL\)\)\)\{libroCambia\(libroDe\(e\.oldURL\),libroDe\(e\.newURL\)\);return;\}\n  showView\(\);\n\}\);/,'el manejador: un pase de página en curso (libroPasa) se corta antes de pintar, salvo el hashchange de su propio cambio; con un efecto en curso lo corta y pinta; anima solo si cambia el libro y no hay otra transición; si no, showView como siempre');
  // una sola comprobación de View Transitions con tipos (la usan los pases de página, ya no el cambio de libro)
  assert.equal((PAGE.match(/CSS\.supports\('selector\(:active-view-transition-type\(forward\)\)'\)/g)||[]).length,1,'la comprobación de tipos, escrita una vez');
  assert.match(PAGE,/const VT_TIPOS=!!document\.startViewTransition&&/);
  for(const k of ['GK_VT','GC_VT','GR_VT'])assert.match(PAGE,new RegExp(k+'=VT_TIPOS[;,]'),k+' usa VT_TIPOS');
  // qué es un libro: el catálogo, la campaña, cada libro del compendio, la lista de personajes (D9), la hoja, el diario y La Crónica (no el combate)
  const f=PAGE.slice(PAGE.indexOf('function libroDe(url){'),PAGE.indexOf('function libroTitulo('));
  assert.ok(f.length>50,'falta libroDe');
  assert.match(f,/if\(!a\|\|a==='inicio'\)return 'catalogo';/);assert.match(f,/if\(a==='campana'\|\|a==='jugadores'\)return 'campana';/);
  assert.match(f,/if\(a==='personajes'\)return b\?'hoja':'lista';/);assert.match(f,/return gkTab\(t\)\?'compendio:'\+t:null;/);
  assert.match(f,/if\(a==='diario'\)return b\?'diario:'\+b:null;/);assert.match(f,/if\(a==='cronica'\)return 'cronica';/);
  // el título de la tapa: el del libro (los del compendio, de LIBROS_CM)
  assert.match(PAGE,/if\(k==='catalogo'\)return 'Catálogo';if\(k==='campana'\)return 'Campaña';/);
  assert.match(PAGE,/if\(k\.startsWith\('compendio:'\)\)\{const t=k\.slice\(10\),L=LIBROS_CM\[t\];return \(L&&L\.titulo\)\|\|/);
  // solo desde 900 px, con efectos, con la pestaña a la vista y sin pantalla completa (sin View Transitions: no depende de VT_TIPOS)
  assert.match(PAGE,/function libroMueve\(\)\{\n  return grMovOn\(\)&&document\.visibilityState!=='hidden'&&matchMedia\('\(min-width:900px\)'\)\.matches&&!document\.documentElement\.classList\.contains\('ficha-max'\);/);
  assert.match(PAGE,/function libroAnima\(a,b\)\{\n  return !!a&&!!b&&a!==b&&!paginaTr&&libroMueve\(\);/,'sin cambio de libro con un pase de página en curso');
  // La Crónica con la portada cerrada no se parte
  assert.match(PAGE,/if\(el\.classList\.contains\('cr-vista'\)\)\{const p=el\.querySelector\('\.cr-portada'\);if\(p&&!p\.hidden&&p\.getClientRects\(\)\.length\)return null;\}/);
  // guardas: los fotogramas (LIBRO_ESPERA) y el tope (LIBRO_TOPE); pase lo que pase, se limpia y se hace el cambio
  assert.match(PAGE,/const LIBRO_ESPERA=120,LIBRO_TOPE=3500;/);
  assert.match(PAGE,/const libroFotograma=\(\)=>new Promise\(r=>\{const t=setTimeout\(r,LIBRO_ESPERA\);requestAnimationFrame/,'si el fotograma no llega, se sigue igual');
  const c=PAGE.slice(PAGE.indexOf('function libroEfecto(op){'),PAGE.indexOf('function libroCierra('));
  assert.ok(c.length>500,'falta el motor del efecto');
  assert.ok(!/startViewTransition|libro-cambia/.test(c),'el cambio de libro ya no es una View Transition');
  assert.match(c,/const tTope=setTimeout\(\(\)=>acaba\(true\),LIBRO_TOPE\);/,'tope: el efecto no se queda colgado');
  assert.match(c,/\}catch\(e\)\{if\(vivo\)console\.warn\('libroCambia',e\);\}\n    finally\{acaba\(true\);\}/,'ante un error, limpieza completa y el cambio hecho');
  assert.match(c,/corta:\(\)=>acaba\(false\)/,'Atrás u otro enlace cortan sin hacer el cambio viejo');
  assert.match(c,/libroQuita\(c\);c=null;\n    if\(velo\)\{try\{velo\.remove\(\);\}catch\{\}velo=null;\}\n    if\(conCambio\)try\{cambia\(\);\}catch\(e\)\{console\.warn\('libroCambia',e\);\}\n    muestra\(\);\n    if\(libroTr===tr\)libroTr=null;/,'al acabar: sin clones, sin parpadeo, el libro a la vista y libroTr suelto');
  assert.match(c,/libroQuita\(c\);c=null;   \/\/ con el parpadeo al máximo[^\n]*\n      \}\n      cambia\(\);/,'los clones del libro viejo se quitan antes de showView');
  assert.match(c,/oculto=libroOculta\(el1\);\n        await libroFotograma\(\);await libroFotograma\(\);/,'el libro nuevo, oculto hasta que libroMide lo coloca');
  assert.match(c,/for\(let i=0;i<3;i\+\+\)\{const h=location\.hash;showView\(\);if\(location\.hash===h\)break;libroHecho=location\.hash;\}/,'las redirecciones no animan dos veces');
  // la composición: clones fijos hermanos, sin foco ni lector; el original, oculto debajo sin moverse (libroMide lo mide bien y nada desborda)
  assert.match(PAGE,/n\.classList\.add\('libro-clon',clase\);n\.setAttribute\('inert',''\);n\.setAttribute\('aria-hidden','true'\);/);
  assert.match(PAGE,/el\.after\(izq,sL,sR,tapa,hoja\);/,'los clones, hermanos del libro (le siguen valiendo los selectores de su vista)');
  assert.match(PAGE,/for\(const \[k,v\] of \[\['position','fixed'\],/,'clones fijos: lo que sale de la ventana no crea barra de desplazamiento');
  assert.match(PAGE,/el\.style\.setProperty\('visibility','hidden','important'\);el\.style\.setProperty\('opacity','0','important'\);/,'el original, oculto debajo');
  assert.match(PAGE,/c\.anims=\[c\.izq\.animate\(/,'lo que se corre es el clon de la mitad izquierda, no el original');
  assert.match(PAGE,/const LIBRO_CIERRA=480,LIBRO_VELO=90,LIBRO_ABRE=520,/);
  assert.match(PAGE,/const LIBRO_K=5\.5;/,'la constante de la perspectiva, una sola (libro-hoja.js), para el cambio de libro y el pase de página');
  assert.match(PAGE,/const P=Math\.round\(LIBRO_K\*c\.W\/2\)/,'perspectiva proporcional a la hoja (5,5 × W/2)');
  assert.match(PAGE,/rot=a=>`perspective\(\$\{P\}px\) rotateY\(\$\{a\}deg\)`/);
  assert.match(PAGE,/transform:rot\(a\+180\)/,'la tapa, la otra cara de la hoja');
  const m=PAGE.slice(PAGE.indexOf('/* ---------- Cerrar y abrir entre libros'),PAGE.indexOf('export {LIBRO_ESPERA,LIBRO_TOPE,libroTr,'));
  assert.ok(m.length>2000&&!/2600px/.test(m),'sin la perspectiva fija de 2600 px');
  // CSS: lo fijo de los clones; nada del efecto viejo
  const css=CSS();
  assert.ok(!/libro-cambia/.test(css),'queda CSS de la View Transition libro-cambia');
  assert.ok(!/view-transition-name\s*:\s*libro\b/.test(css),'queda el nombre «libro»');
  assert.ok(!/@keyframes libro-(cierra|abre)\b/.test(css),'quedan los @keyframes libro-cierra / libro-abre');
  assert.match(css,/\.libro-hoja,\.libro-tapa\{transform-origin:50% 50%!important;transform-style:flat!important;backface-visibility:hidden!important\}/,'el eje en el lomo (el centro de la caja) y sin revés');
  assert.match(css,/\.libro-izq\{clip-path:inset\(-80px 50% -80px -170px\)!important\}/,'la mitad izquierda (con margen para las solapas del diario)');
  assert.match(css,/\.libro-hoja\{clip-path:inset\(-80px -240px -80px 50%\)!important\}/,'la hoja, la mitad derecha (con margen para las cintas)');
  assert.match(css,/\.libro-tapa\{clip-path:inset\(-80px 50% -80px 0\)!important\}/,'la tapa, la mitad izquierda');
  assert.match(css,/\.libro-tapa \*\{visibility:hidden!important\}/,'de la tapa solo se ve el cuero');
  assert.match(css,/\.libro-velo\{position:fixed;[^}]*pointer-events:none/,'el parpadeo no recibe pulsaciones');
  assert.match(css,/@media print\{\.libro-clon,\.libro-sombra,\.libro-velo\{display:none\}\}/,'los clones no se imprimen');
});

// Estático: el pase de página dentro de un libro (libroPasa, js/vistas/libro-hoja.js). Un módulo sin compendio-libros ni libro-transiciones
// (los libros lo pueden importar sin ciclos), con las piezas comunes del cambio de libro; la hoja de dos caras gira sobre el lomo de la página
// con perspectiva proporcional (LIBRO_K × su ancho, nada fijo), los clones van detrás del libro y recortados en línea, y siempre se limpia
test('pasar página dentro de un libro (libroPasa): módulo propio, hoja de dos caras, perspectiva proporcional, guardas y limpieza',()=>{
  const src=readFileSync(path.join(ROOT,'js/vistas/libro-hoja.js'),'utf8');
  assert.ok(!/from '\.\/(compendio-libros|libro-transiciones)\.js'/.test(src),'libro-hoja.js no importa compendio-libros ni libro-transiciones');
  assert.match(readFileSync(path.join(ROOT,'js/vistas/libro-transiciones.js'),'utf8'),/^import '\.\/libro-hoja\.js';\n/,'libro-transiciones sigue la cadena de main.js tras libro-hoja');
  assert.ok(PAGE.includes('libroOcupadoPon(()=>!!libroTr);'),'el cambio de libro le dice al pase si está en curso');
  // las piezas comunes, una sola vez (en libro-hoja.js)
  for(const f of ['function libroMueve()','function libroCopia(','function libroSitua(','function libroCopiaEstado(','function libroOculta(','function libroQuita(','function libroGira(','const libroFotograma='])
    assert.equal(PAGE.split(f).length-1,1,f+' escrita una vez');
  // el API: libroPasa({dir,cambio,raiz,der,izq,izqCambia,izqClave,raizNueva}) → Promise<boolean>, y paginaTr exportado
  assert.match(src,/export \{[^}]*\bpaginaTr\b[^}]*\blibroPuedePasar\b[^}]*\blibroPasa\b[^}]*\};/);
  const f=src.slice(src.indexOf('function libroPasa(op){'),src.indexOf("addEventListener('resize'"));
  assert.ok(f.length>1500,'falta libroPasa');
  assert.match(f,/const cambia=\(\)=>\{if\(hecho\)return;hecho=true;return op\.cambio\?op\.cambio\(\):undefined;\};/,'el cambio, una sola vez');
  assert.match(f,/if\(paginaTr\)\{try\{paginaTr\.corta\(\);\}catch\{\}return paginaEnActo\(cambia\);\}/,'un pase encima de otro corta el primero y va en el acto');
  assert.match(f,/el=libroPuedePasar\(\)\?paginaEl\(raiz\):null/,'sin poder animar, el cambio en el acto y sin clones');
  assert.match(src,/const libroPuedePasar=\(\)=>libroMueve\(\)&&!libroOcupado\(\)&&!libroVtActiva\(\);/,'solo desde 900 px con efectos, sin cambio de libro ni View Transition en curso');
  assert.match(f,/const tTope=setTimeout\(acaba,LIBRO_TOPE\);/,'tope: nunca se queda colgado');
  assert.match(f,/libroQuita\(c\);c\.anims=\[\];c\.nodos=\[\];\n    if\(paginaTr===tr\)paginaTr=null;/,'al acabar: sin clones y paginaTr suelto');
  assert.match(f,/\}catch\(e\)\{if\(vivo\)console\.warn\('libroPasa',e\);\}\n    finally\{if\(!hecho\)try\{await cambia\(\);\}catch\(e\)\{console\.warn\('libroPasa',e\);\}acaba\(\);\}/,'ante un error, el cambio hecho y limpieza completa');
  // la hoja: los clones de antes del cambio (derecha vieja e izquierda vieja) y los de después; giro completo o solo levantar (-92°)
  assert.match(f,/const derV=paginaClon\(el,r,W,H,rD,radD,ade\?'libro-pag-hoja':'libro-pag-bajo',ade\?61:59\);[^\n]*\n\s*const izqV=modo\?paginaClon\(/,'antes del cambio, la derecha y la izquierda viejas tapan el repintado');
  assert.match(f,/const a0=ade\?0:lleno\?-180:PAGINA_ALZA,a1=ade\?\(lleno\?-180:PAGINA_ALZA\):0;/,'avanzar de 0 a -180, retroceder de -180 a 0; sin cambio a la izquierda, solo hasta -92');
  assert.match(src,/const PAGINA_GIRO=640,PAGINA_LEVANTA=510,PAGINA_ALZA=-92,PAGINA_EC='cubic-bezier\(\.45,\.05,\.3,1\)';/);
  assert.match(f,/P:Math\.round\(LIBRO_K\*rD\.width\)/,'perspectiva proporcional a la página que gira');
  assert.match(src,/rot=a=>`perspective\(\$\{h\.P\}px\) rotateY\(\$\{a\}deg\)`/);
  assert.match(src,/h\.dorso\.animate\(k\(a=>\(\{transform:rot\(a\+180\)/,'el revés de la hoja, 180° por delante');
  assert.ok(!/\d{4}px/.test(src.slice(src.indexOf('/* ---------- Pasar página'))),'sin perspectivas fijas (ni 2400 px) en el pase nuevo');
  // los clones: detrás del libro, recortados a su página en línea con !important, sin foco ni lector
  assert.match(src,/el\.after\(n\);libroSitua\(n,r,0,W,H,z\);\n  n\.style\.setProperty\('clip-path',`inset\([^`]* round \$\{rad\}\)`,'important'\);/);
  assert.match(f,/n\.style\.setProperty\('transform-origin',\+\(rD\.left-b\.left\)/,'el eje, en el lomo de la página');
  // CSS fijo de los clones de página; se quedan las View Transitions de los pases como respaldo (< 900 px)
  const css=CSS();
  assert.match(css,/\.libro-pag\{transform-style:flat!important;backface-visibility:hidden!important\}/);
  assert.ok(!/\.libro-pag[^{]*\{[^}]*perspective/.test(css),'la perspectiva no va fija en el CSS de los clones');
  for(const t of ['gk-pasa','gc-pasa','gr-pasa','gd-pasa'])assert.ok(css.includes(':active-view-transition-type('+t+')'),'el respaldo '+t+' sigue');
});
