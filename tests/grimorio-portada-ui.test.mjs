// La portada del estilo base (html[data-base="cuero"], sin interruptor) es «El catálogo»: el libro de registro de la biblioteca, de cuero
// marrón y dos páginas, con cuatro cintas (Campañas, Personajes, Compendio y Mesa del máster; «Mi mesa» para el jugador). La página izquierda
// es la nota «Hoy» y el índice de la cinta abierta (renglones con el título entero); la derecha, el libro elegido de frente o el objeto de la
// mesa. Solo presentación: cada renglón y cada «Abrir» es un enlace a una ruta que route() reconoce o un botón con un data-act que ya existe.
// Las tarjetas se ocultan (no se borran: renderHome escribe en sus ids). La barra lleva en todas las páginas la píldora «Inicio» y los efectos.
// El jugador no ve la pantalla del máster, la ventana de mesa, los dados, los módulos, la revisión ni los libros de Criaturas y Tablas, pero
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
    await go('#inicio');
    ok('el estilo base está puesto y no hay interruptor de la portada',H.dataset.base==='cuero'&&!document.querySelector('[data-pfestilo="grimorio-portada"]')&&!(H.dataset.estilo||'').includes('grimorio-portada'));
    // datos reales: dos campañas (la primera adopta el espacio local, que empieza sin nombre) y un personaje
    Store.campaigns.create('La primera');Store.campaigns.create('La otra campaña');
    if(!pjCargado)pjLoad();
    PJ.push(Ficha.norm({id:'p1',nombre:'Aria',niveles:[{c:'mago',hp:6},{c:'mago',hp:4}],origen:'libre'}));
    renderHome();await wait(100);
    ok('el catálogo se ve y las tarjetas no (siguen en el DOM)',vis(G())&&!vis(document.querySelector('#view-inicio .bqs4'))&&document.querySelectorAll('#view-inicio .bqs4 .bq').length===4);
    // la barra: la placa usa la barra real; se añaden «Inicio» y los efectos, que mueven el control de Preferencias. El tema es oscuro y único: sin botón de tema
    ok('la barra lleva «Inicio» (página actual) y los efectos, sin botón de tema',!!document.querySelector('.pagenav a#grbar-est[href="#inicio"][aria-current="page"]')&&document.getElementById('grbar-est').textContent==='Inicio'&&!document.querySelector('#grbar .grbar-tema')&&!!document.querySelector('.bar .nav #grbar .grbar-ef input[role="switch"]'));
    ok('sin atributo de tema ni selector en Preferencias',!('theme' in H.dataset)&&!document.getElementById('pf-theme'));
    {const e=document.querySelector('#grbar .grbar-ef input'),antes=PREFS.efectos!==false;e.checked=!antes;e.dispatchEvent(new Event('change',{bubbles:true}));const d=PREFS.efectos!==false;e.checked=antes;e.dispatchEvent(new Event('change',{bubbles:true}));
      ok('el interruptor de efectos cambia la preferencia real (y vuelve)',d!==antes&&(PREFS.efectos!==false)===antes);}
    await go('#compendio');
    ok('fuera de la portada, «Inicio» y los efectos siguen en la barra; «Inicio» ya no es la página actual',vis(document.getElementById('grbar'))&&vis(document.getElementById('grbar-est'))&&!document.getElementById('grbar-est').hasAttribute('aria-current'));
    await go('#inicio');await sec('camp');
    ok('cuatro cintas en una lista de pestañas: Campañas, Personajes, Compendio y Mesa del máster',!!q('.cat-cintas[role="tablist"]')&&qa('.cat-cinta[role="tab"]').map(c=>c.getAttribute('aria-label')).join()==='Campañas,Personajes,Compendio,Mesa del máster'&&qa('.cat-cinta[aria-selected="true"]').length===1);
    ok('una página de índice (con su título) y una del libro elegido',!!q('#cat-pag-izq[role="tabpanel"] #cat-ind-tit')&&q('#cat-ind-tit').textContent==='Campañas'&&!!q('#cat-pag-der #cat-der .cat-portada'));
    ok('un renglón por campaña: la activa abre la campaña y dice «activa»; la otra cambia a ella',rens('[data-grlomo="campana"]').filter(a=>a.matches('a[href="#campana"]')).length===1&&ren('a[href="#campana"]').querySelector('.cat-dato').textContent==='activa'&&!!ren('button[data-grlomo="campana"][data-act="campgo"][data-id]'));
    ok('renglón para cambiar de campaña',!!ren('button[data-grlomo="campana"][data-act="campopen"]'));
    await sec('pj');
    ok('un renglón por personaje y el de todos',!!ren('a[data-grlomo="pj"][href="#personajes/p1"][data-clase="mago"]')&&!!ren('a[data-grlomo="pj"][href="#personajes"]'));
    await sec('comp');
    ok('un libro por apartado del compendio, más Referencia y Homebrew',ctabs().every(([k])=>!!ren('[data-grlib="'+k+'"]'))&&!!ren('a[href="#referencia"]')&&!!ren('a[href="#homebrew"]'));
    ok('las tablas abren su libro del compendio (D8: ya no la pantalla #tablas)',!!ren('a[data-grlib="tablas"][href="#compendio/tablas"]')&&!ren('a[href="#tablas"]'));
    await sec('mesa');
    ok('la mesa del máster: combate, pantalla del máster (la ventana de mesa), dados y módulos',!!ren('a[data-grobj="pantalla"][href="#combate"]')&&!!ren('a[data-grobj="ventana"][href="#mesa"]')&&!!ren('[data-cat-id="dados"]')&&!!ren('a[data-grobj="modulos"][href="#modulos"]'));
    ok('la mesa, en orden: Combate, Pantalla del máster, Dados rápidos, Cambios de jugadores, Módulos…, Preferencias, Cuenta y copias, Novedades',
      rens('[data-cat-id]').map(r=>r.dataset.catId).filter(k=>k!=='revision').join()==='pantalla,ventana,dados,cambios,modulos,prefs,cuenta,novedades'
      &&tits().slice(0,4).join('|')==='Combate|Pantalla del máster|Dados rápidos|Cambios de jugadores');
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
    catElige('pantalla',false);
    ok('sin combate, «Combate» con su tablilla y «Abrir el combate»',ren('[data-cat-id="pantalla"]').querySelector('.cat-tit').textContent==='Combate'&&ren('[data-cat-id="pantalla"]').querySelector('.cat-dato').textContent==='iniciativa y turnos'
      &&!!q('#cat-der .cat-o-combate svg')&&!q('#cat-der .cat-o-pantalla')&&q('#cat-der a.cat-abrir.cat-pantalla[href="#combate"]').textContent==='Abrir el combate'&&!/Jugar en mesa/.test(G().textContent));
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
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');renderHome();
    ok('el jugador ve «Mi mesa»',q('#cat-cinta-mesa').getAttribute('aria-label')==='Mi mesa');
    const jugMesa=await enCadaCinta(()=>[...['pantalla','ventana','dados','cambios','modulos','revision'].filter(k=>q('[data-grobj="'+k+'"],[data-cat-id="'+k+'"]')),...(q('a[href="#combate"],a[href="#mesa"],[data-cat-tirar]')?['enlace']:[])]);
    ok('el jugador no ve la pantalla, la ventana de mesa, los dados, los módulos ni la revisión',!jugMesa.length);
    await sec('comp');
    ok('el jugador no ve los libros de Criaturas ni de Tablas',!q('[data-grlib="criaturas"]')&&!q('[data-grlib="tablas"]')&&!q('a[href="#tablas"]')&&!q('a[href="#compendio/tablas"]'));
    ok('el jugador sigue viendo el compendio',!!ren('[data-grlib="conjuros"]'));
    await sec('mesa');
    ok('el jugador conserva Preferencias y Cuenta',!!ren('[data-act="pfopen"]')&&!!ren('[data-act="acopen"]'));
    await sec('pj');
    ok('el jugador sigue viendo sus personajes',!!ren('a[href="#personajes/p1"]'));
    await sec('camp');
    ok('el jugador tiene «Ver el diario» en su campaña activa',[...q('#cat-der .cat-acc').querySelectorAll('a')].some(a=>a.getAttribute('href')==='#campana/diario'&&a.textContent==='Ver el diario'));
    Store.campaigns.setRol(Store.campaigns.active(),'master');renderHome();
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
    Store.campaigns.create('La primera');if(!pjCargado)pjLoad();
    PJ.push(Ficha.norm({id:'p1',nombre:'Aria',niveles:[{c:'mago',hp:6},{c:'mago',hp:4}],origen:'libre'}));
    const caja=s=>{const e=document.querySelector(s);if(!e||!e.getClientRects().length)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round);};
    const sinScroll=()=>document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth+1;
    const M={};
    for(const [n,h,s] of [['campaña','#campana','.vpage:not([hidden]) .gc-cuero'],['compendio','#compendio/reglas','.vpage:not([hidden]) .gk-cuero'],['hoja','#personajes/p1','#pj-body>.pjsheet'],['portada','#inicio','#gr-estanteria .cat-cuero']]){
      await go(h);
      if(n==='portada'){const b=document.getElementById('hs-nomods');if(b)b.hidden=true;libroMide();await wait(100);}
      M[n]=caja(s);ok(n+': la cubierta se ve y la página no se desplaza',!!M[n]&&sinScroll());
    }
    const ref=M['portada']||[0,0,0,0];
    for(const n of ['campaña','compendio','hoja'])ok(n+': misma cubierta que la portada ('+M[n]+' frente a '+ref+')',!!M[n]&&M[n].every((v,i)=>Math.abs(v-ref[i])<=1));
    ok('la cubierta llena la ventana bajo la barra: hasta 1500 px de ancho y al menos 440 de alto',ref[2]>0&&ref[2]<=1500&&ref[3]>=440&&ref[1]+ref[3]<=innerHeight);
    ok('las medidas, en <html> (--libro-*)',['--libro-ancho','--libro-alto','--libro-top','--libro-x'].every(k=>parseFloat(H.style.getPropertyValue(k))>0)&&Math.round(parseFloat(H.style.getPropertyValue('--libro-alto')))===ref[3]);
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  ${FIN}
})();
</script>`;

// Cerrar y abrir entre libros (tanda 7, libroCambia): portada → campaña → compendio → hoja → otro libro del compendio → Atrás → portada. Cada
// cambio de libro pasa por la View Transition libro-cambia (si el navegador la tiene), termina en la vista correcta y no deja la transición, el
// nombre «libro» ni ningún inert colgados; dentro del mismo libro no se usa. Con Efectos apagado o con «menos movimiento», el cambio es en el acto
const TAIL_TRANS=`<script>
(async()=>{${COMUN}
  try{
    await wait(1200);await esperaAcceso();
    Store.campaigns.create('La primera');if(!pjCargado)pjLoad();
    PJ.push(Ficha.norm({id:'p1',nombre:'Aria',niveles:[{c:'mago',hp:6}],origen:'libre'}));
    location.hash='#inicio';await wait(800);
    const tipos=[],sv=document.startViewTransition;if(sv)document.startViewTransition=function(o){tipos.push((o&&o.types||[]).join(' '));return sv.call(document,o);};
    const cambios=()=>tipos.filter(t=>t==='libro-cambia').length,inert0=document.querySelectorAll('[inert]').length;
    const vista=id=>{const v=document.getElementById('view-'+id);return !!v&&!v.hidden;};
    const limpio=()=>!H.matches(':active-view-transition')&&libroTr===null&&document.querySelectorAll('[inert]').length===inert0
      &&[...document.querySelectorAll('.cat-libro,.gc-libro,.gk-libro,#pj-body>.pjsheet')].every(e=>getComputedStyle(e).viewTransitionName==='none');
    const pasa=async(h,id,extra)=>{const n=cambios();location.hash=h;await wait(1800);
      ok(h+': termina en su vista, sin transición ni inert colgados',vista(id)&&location.hash.startsWith(h)&&limpio()&&(!extra||extra()));
      if(VT_TIPOS)ok(h+': cambia de libro con la transición libro-cambia',cambios()===n+1);};
    await pasa('#campana','campana');
    {const n=cambios();location.hash='#campana/jugadores';await wait(1200);
      ok('dentro del mismo libro (campaña → Grupo) no hay cambio de libro',vista('jugadores')&&cambios()===n&&limpio());}
    await pasa('#compendio/conjuros','conjuros');
    await pasa('#personajes/p1','personajes',()=>!!document.querySelector('#pj-body>.pjsheet'));
    await pasa('#compendio/reglas','compendio');
    {const n=cambios();history.back();await wait(1800);
      ok('Atrás también cierra y abre, y no se queda colgado',location.hash==='#personajes/p1'&&vista('personajes')&&limpio()&&(!VT_TIPOS||cambios()===n+1));}
    await pasa('#inicio','inicio');
    // Efectos apagado: en el acto, sin transición
    PREFS.efectos=false;
    {const n=cambios();location.hash='#campana';await wait(60);
      ok('con Efectos apagado, el cambio es en el acto y sin transición',vista('campana')&&cambios()===n&&limpio());}
    delete PREFS.efectos;
    // «menos movimiento»: grMovOn() lo mira en cada cambio
    {const mm=window.matchMedia;window.matchMedia=s=>/reduced-motion/.test(s)?{matches:true,addEventListener(){},removeEventListener(){}}:mm.call(window,s);
      const n=cambios();location.hash='#compendio/conjuros';await wait(60);window.matchMedia=mm;
      ok('con «menos movimiento», el cambio es en el acto y sin transición',vista('conjuros')&&cambios()===n&&limpio());}
    if(sv)document.startViewTransition=sv;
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
testNav('una sola cubierta: portada, campaña, compendio y hoja miden y se colocan igual (1440 px)',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},corre('__cubierta.html',TAIL_CUBIERTA,1440,9,true));
testNav('cerrar y abrir entre libros: portada, campaña, compendio y hoja; Atrás; sin efectos y con «menos movimiento» en el acto (1440 px)',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},corre('__trans.html',TAIL_TRANS,1440,9));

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
  assert.match(PAGE,/const LIBRO_MIN=440,LIBRO_MAX=1500,/,'mínimo de alto y máximo de ancho de la cubierta');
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
  assert.match(anc,/\.cat-pliego\{[^}]*grid-template-columns:minmax\(0,1fr\) 16px minmax\(0,1\.08fr\)/,'dos páginas y el lomo a escritorio');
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

// Estático (tanda 7): cerrar y abrir entre libros. Un único hashchange decide (libroDe de la dirección vieja y la nueva), una sola comprobación
// de View Transitions con tipos (VT_TIPOS), guardas (sin anidar, salvaguarda y tope) y el CSS solo durante el tipo libro-cambia
test('cerrar y abrir entre libros: hashchange único, VT_TIPOS, guardas y CSS bajo :active-view-transition-type(libro-cambia)',()=>{
  assert.ok(!PAGE.includes("addEventListener('hashchange',showView)"),'showView ya no escucha hashchange directamente');
  assert.match(PAGE,/addEventListener\('hashchange',e=>\{\n  if\(libroHecho\)\{[^\n]*\n  if\(!libroTr&&!libroVtActiva\(\)&&libroAnima\(libroDe\(e\.oldURL\),libroDe\(e\.newURL\)\)\)\{libroCambia\(\);return;\}\n  showView\(\);\n\}\);/,'el manejador: anima solo si cambia el libro y no hay otra transición; si no, showView como siempre');
  // una sola comprobación de View Transitions con tipos
  assert.equal((PAGE.match(/CSS\.supports\('selector\(:active-view-transition-type\(forward\)\)'\)/g)||[]).length,1,'la comprobación de tipos, escrita una vez');
  assert.match(PAGE,/const VT_TIPOS=!!document\.startViewTransition&&/);
  for(const k of ['GK_VT','GC_VT','GR_VT'])assert.match(PAGE,new RegExp(k+'=VT_TIPOS[;,]'),k+' usa VT_TIPOS');
  // qué es un libro: el catálogo, la campaña, cada libro del compendio, la lista de personajes (D9) y la hoja (no el combate)
  const f=PAGE.slice(PAGE.indexOf('function libroDe(url){'),PAGE.indexOf('function libroAnima('));
  assert.ok(f.length>50,'falta libroDe');
  assert.match(f,/if\(!a\|\|a==='inicio'\)return 'catalogo';/);assert.match(f,/if\(a==='campana'\|\|a==='jugadores'\)return 'campana';/);
  assert.match(f,/if\(a==='personajes'\)return b\?'hoja':'lista';/);assert.match(f,/return gkTab\(t\)\?'compendio:'\+t:null;/);
  // solo desde 900 px, con efectos, sin pantalla completa y con tipos
  assert.match(PAGE,/function libroAnima\(a,b\)\{\n  return !!a&&!!b&&a!==b&&VT_TIPOS&&grMovOn\(\)&&document\.visibilityState!=='hidden'&&matchMedia\('\(min-width:900px\)'\)\.matches&&!document\.documentElement\.classList\.contains\('ficha-max'\);/);
  // salvaguardas: la foto (LIBRO_ESPERA) y el tope (LIBRO_TOPE); el tipo libro-cambia; las redirecciones de showView se pintan dentro
  assert.match(PAGE,/const LIBRO_ESPERA=120,LIBRO_TOPE=1[0-9]00;/);
  const c=PAGE.slice(PAGE.indexOf('function libroCambia(){'),PAGE.indexOf('function libroCierra('));
  assert.match(c,/document\.startViewTransition\(\{update:f,types:\['libro-cambia'\]\}\)/);
  assert.match(c,/setTimeout\(\(\)=>\{if\(hecho\)return;f\(\);try\{vt\.skipTransition\(\);\}catch\{\}\},LIBRO_ESPERA\)/,'si la foto no llega, se pinta igual');
  assert.match(c,/setTimeout\(\(\)=>\{try\{vt\.skipTransition\(\);\}catch\{\}suelta\(\);\},LIBRO_TOPE\)/,'tope: la transición no se queda colgada');
  assert.match(c,/for\(let i=0;i<3;i\+\+\)\{const h=location\.hash;showView\(\);if\(location\.hash===h\)break;libroHecho=location\.hash;\}/,'las redirecciones no animan dos veces');
  // CSS: todo bajo :active-view-transition-type(libro-cambia), en su @media de escritorio sin «menos movimiento»; nombres libro y root
  const css=CSS(),b=bloque(css,'@media screen and (min-width:900px) and (prefers-reduced-motion:no-preference){');
  assert.ok(b.includes('libro-cambia'),'falta el bloque del cambio de libro');
  const R=[...b.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(m=>/libro-cambia/.test(m[1]));
  assert.ok(R.length>=9,'faltan reglas del cambio de libro ('+R.length+')');
  for(const [,sel,cu] of R){for(const s of partes(sel))assert.match(s,/^html\[(data-base="cuero"|data-estilo~="grimorio-(campana|compendio|diario)")\]:active-view-transition-type\(libro-cambia\)/,'fuera del tipo: '+s);
    assert.ok(!/!important/.test(cu),'sin !important: '+sel);
    for(const m of cu.matchAll(/animation-(?:duration|delay)\s*:\s*([\d.]+)s/g))assert.ok(+m[1]<=.8,'más de 800 ms: '+sel);}
  for(const [,sel,cu] of [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)])if(/view-transition-name\s*:\s*libro\b/.test(cu))
    for(const s of partes(sel))assert.match(s,/:active-view-transition-type\(libro-cambia\)/,'el nombre libro fuera de su transición: '+s);
  for(const z of ['#view-inicio:not([hidden]) #gr-estanteria .cat-libro','.gc-libro{view-transition-name:libro}','.gk-libro{view-transition-name:libro}','#view-personajes:not([hidden]) #pj-body>:is(.pjsheet,.pl-libro){view-transition-name:libro}'])
    assert.ok(b.includes(z),'el libro con nombre: '+z);
  assert.match(b,/::view-transition-old\(libro\)\{animation-name:libro-cierra;animation-duration:\.38s;/);
  assert.match(b,/::view-transition-new\(libro\)\{animation-name:libro-abre;animation-duration:\.42s;animation-delay:\.38s;/);
  assert.match(b,/::view-transition-image-pair\(libro\)\{perspective:/,'perspectiva');
  assert.match(b,/transform-origin:50% 50%/,'el eje en el lomo (el centro de la cubierta)');
  assert.match(css,/@keyframes libro-cierra\{from\{transform:rotateY\(0\);filter:brightness\(1\)\}to\{transform:rotateY\(90deg\);filter:brightness\(\.45\)\}\}/);
  assert.match(css,/@keyframes libro-abre\{from\{transform:rotateY\(-90deg\);filter:brightness\(\.45\)\}to\{transform:rotateY\(0\);filter:brightness\(1\)\}\}/);
});
