// Libros del compendio (fase 3, tanda C1): cada apartado servido por #view-compendio es un libro (prototipos/grimorio-biblioteca.html).
// Carcasa común .gk-* (cubierta con cantoneras, lomo grabado, cintas A–Z y pliego de dos páginas) alrededor de los nodos de siempre (#cm-q,
// los filtros, #cm-list con sus tr.sprow); motor LIBROS_CM (un objeto por apartado: título, familia, emblema, filtros, columnas breves, cintas).
// Página izquierda = índice; derecha = la entrada abierta con la ficha real (renderFicha → bOtherView, con giveBar e itBar) o la portadilla.
// La ruta #compendio/<apartado>/<slug> abre la entrada en el mismo libro; Atrás, cm-last, los alias y la redirección del jugador no cambian.
// Tanda C6: ya no hay estilo sin libro («limpio»): la zona está siempre activa y no queda el respaldo que plegaba la carcasa (gkOn, html:not(…)).
// C6 también: búsqueda por texto completo («nombre primero, texto después», con «También en el texto»), nombre en inglés en las filas y alto
// del libro medido para que el pie quepa en la ventana (1024×768).
// Conjuros (C2) ya es libro en su vista (#view-conjuros, misma carcasa), el Bestiario (C3) en la suya (#view-criaturas, solo máster) y la
// Armería (C4) en la suya (#view-armas: las tablas de armas por categoría como índice; la entrada, la ficha del arma en Objetos).
// Tanda C5: Tablas aleatorias es un libro propio de #view-compendio (oliva y latón; solo máster: ni ruta, ni lista, ni paleta para el jugador);
// la Referencia rápida (#view-referencia) y Homebrew (#view-homebrew) son libros con su ruta (#referencia/<regla>, #homebrew/<regla>).
// Cabecera de una línea («Compendio ›» y el título del libro, el mismo de la portadilla), portadilla con «Abrir al azar», índice compacto (búsqueda, «Filtros · N», «+ Nuevo»; en estrecho «A–Z»
// con rejilla de letras en vez de la fila de cintas), barra de acciones de la entrada y tira de datos del conjuro.
// En el libro no se ven el título ni la barra de apartados de encima (siguen en el DOM): se cambia de libro con «Cambiar de libro», en la
// cabecera de la página izquierda (la misma lista de renderCmNav). La entrada de un objeto lleva el peso y el valor en una franja de datos.
// Escrito en la tanda C1 sin ejecutar (el Sr. Soto lanza la suite al hacer commit). Necesita Edge o Chrome (variable BROWSER para indicar
// otro); si no hay ninguno, las pasadas de navegador se saltan.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,PAGE,MANUAL_JS,testNav,ACCESO_JS} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

// LIBROS_CM tal cual está en el código (es un literal con funciones flecha: se evalúa aparte, sin el resto de la app)
const librosCM=()=>{const m=PAGE.match(/\nconst LIBROS_CM=(\{[\s\S]*?\n\});\n/);assert.ok(m,'falta LIBROS_CM');return new Function('return '+m[1])();};
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
const contraste=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};

test('motor LIBROS_CM: un libro por apartado, con lo que pinta la carcasa',()=>{
  const L=librosCM(),CT=[...PAGE.match(/\nconst CTABS=(\[[^\n]*\]);/)[1].matchAll(/\['([a-z]+)'/g)].map(m=>m[1]);
  const CM=[...PAGE.match(/\nconst CM_TABS=(\[[^\n]*\]);/)[1].matchAll(/\['([a-z]+)'/g)].map(m=>m[1]);
  assert.deepEqual(Object.keys(L).sort(),[...CT,'referencia','homebrew'].sort(),'un libro por apartado de CTABS, más Referencia rápida y Homebrew (C5)');
  for(const [k,g] of Object.entries(L)){
    for(const c of ['vista','titulo','rotulo','fam','ic','busca','orden'])assert.ok(typeof g[c]==='string'&&g[c],k+' sin '+c);
    assert.ok(['bestiario','conjuros','arsenal','heroes','reglas','tablas','referencia','homebrew'].includes(g.fam),k+': familia desconocida '+g.fam);
    assert.ok(['nombre','clase','categoria'].includes(g.orden),k+': orden desconocido');
    assert.ok(PAGE.includes('<symbol id="i-'+g.ic+'"')||PAGE.includes('id="i-'+g.ic+'"'),k+': el emblema '+g.ic+' no es un icono de la app');
    assert.ok(Array.isArray(g.cintas)&&g.cintas.length>=2,k+' sin colores de cinta');
    for(const c of g.cintas)assert.ok(contraste(c,'#ffffff')>=4.5,k+': texto blanco sobre la cinta '+c+' ('+contraste(c,'#ffffff').toFixed(2)+')');
    assert.equal(g.vista==='compendio',CM.includes(k),k+': lo sirve #view-compendio si y solo si está en CM_TABS');
  }
  assert.deepEqual(['criaturas','conjuros','armas'].map(k=>L[k].vista),['criaturas','conjuros','armas'],'criaturas, conjuros y armas siguen en su vista, cada una ya libro (C2, C3 y C4)');
  const cols=PAGE.match(/\nconst CM_COLS=\{([\s\S]*?)\n\};/)[1];
  for(const [k,g] of Object.entries(L))for(const c of g.ver||[])assert.ok(new RegExp('\\n  '+k+':\\[[^\\n]*\\[\''+c+'\'').test('\n'+cols),k+': la columna breve «'+c+'» no está en CM_COLS');
  assert.equal(L.subclases.nom({sub:'Campeón',n:'Campeón (Guerrero)'}),'Campeón','las subclases se indexan por su nombre de subclase');
  assert.equal(L.rasgos.nom({base:'Furia',n:'Furia (Bárbaro)'}),'Furia','los rasgos, por su nombre sin la clase');
});

test('ficha de un objeto: peso y valor en su franja, sin repetirlos en el subtítulo ni en la tabla de datos (y la de un arma, con daño, propiedades y maestría)',()=>{
  const m=PAGE.match(/\nfunction objDatos\(x\)\{[\s\S]*?\n\}\n/),f=PAGE.match(/\nconst objFranja=([^\n]*);\n/);
  assert.ok(m&&f,'faltan objDatos y objFranja');
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const objDatos=new Function(m[0]+';return objDatos;')(),objFranja=new Function('esc','return '+f[1])(esc);
  // herramienta: la celda «Peso: …» sale de la tabla (que queda con su única celda, a todo el ancho) y el valor viene de «precio»
  const h=objDatos({d:'<table class="cmtab"><tbody><tr><td>Característica: Fuerza Utilizar: x Fabricar: y</td><td>Peso: 3 kg</td></tr></tbody></table>',precio:'8 po',peso:3});
  assert.deepEqual([h.peso,h.valor],['3 kg','8 po']);
  assert.equal(h.d,'<table class="cmtab"><tbody><tr><td>Característica: Fuerza Utilizar: x Fabricar: y</td></tr></tbody></table>','sin la columna Peso');
  assert.equal(objFranja(h),'<dl class="objdatos"><div class="objdato"><dt>Peso</dt><dd>3 kg</dd></div><div class="objdato"><dt>Valor</dt><dd>8 po</dd></div></dl>');
  // arma: los párrafos «Peso» y «Precio» pasan a la franja; el texto conserva el formato de origen («125 g», «0,5 kg»)
  const a=objDatos({d:'<p><b>Daño:</b> 1d4</p><p><b>Peso:</b> 125 g</p><p><b>Precio:</b> 5 pc</p>'});
  assert.deepEqual([a.peso,a.valor,a.d],['125 g','5 pc','<p><b>Daño:</b> 1d4</p>']);
  // instrumento: el «Peso: … .» suelto del texto
  assert.deepEqual(objDatos({d:'<p>Canción (CD 15). <b>Peso:</b> 0,5 kg. Variante de «X».</p>',precio:'2 po'}),{peso:'0,5 kg',valor:'2 po',d:'<p>Canción (CD 15). Variante de «X».</p>'});
  // solo peso (del campo, en kg con coma), sin valor: la franja solo lleva el peso; sin ninguno, no hay franja
  const s=objDatos({d:'<p>Texto.</p>',peso:0.5});
  assert.deepEqual([s.peso,s.valor],['0,5 kg','']);
  assert.equal(objFranja(s),'<dl class="objdatos"><div class="objdato"><dt>Peso</dt><dd>0,5 kg</dd></div></dl>');
  assert.equal(objFranja(objDatos({d:'<p>Un anillo.</p>'})),'');
  // las tablas de referencia con columna «Peso» no se tocan; un módulo con otra cosa en d tampoco rompe
  const ref='<table class="cmtab"><thead><tr><th>Objeto</th><th>Peso</th><th>Precio</th></tr></thead><tbody><tr><td>Abrojos</td><td>1 kg</td><td>1 po</td></tr></tbody></table>';
  assert.equal(objDatos({d:ref}).d,ref);
  assert.equal(objDatos({d:{}}).d,null);
  assert.equal(objFranja(objDatos({d:'',precio:'<img src=x>'})),'<dl class="objdatos"><div class="objdato"><dt>Valor</dt><dd>&lt;img src=x&gt;</dd></div></dl>','el valor se escapa');
  // arma (Armería, C4): daño, propiedades y maestría pasan a la franja, delante del peso y el valor
  const ma=PAGE.match(/\nfunction armaDatos\(o\)\{[\s\S]*?\n\}\n/);assert.ok(ma,'falta armaDatos');
  const armaDatos=new Function(ma[0]+';return armaDatos;')();
  const o=armaDatos({peso:'1,5 kg',valor:'15 po',d:'<p><b>Daño:</b> 1d8 cortante</p><p><b>Propiedades:</b> Versátil (1d10)</p><p><b>Maestría:</b> Debilitar</p><p>Nota.</p>'});
  assert.deepEqual(o.arma,[['Daño','1d8 cortante'],['Propiedades','Versátil (1d10)'],['Maestría','Debilitar']]);
  assert.equal(o.d,'<p>Nota.</p>','el texto ya no repite los datos');
  assert.equal(objFranja(o).match(/<dt>[^<]+<\/dt>/g).join(''),'<dt>Daño</dt><dt>Propiedades</dt><dt>Maestría</dt><dt>Peso</dt><dt>Valor</dt>','misma franja: daño, propiedades, maestría, peso y valor');
  assert.equal(armaDatos({d:null}).d,null,'un módulo sin texto no rompe');
});

test('C6: búsqueda por texto completo (gkBusca: nombre primero, texto después)',()=>{
  // gkBusca: un solo recorrido; primero lo que coincide por el nombre, detrás lo que solo coincide en el texto (en su orden)
  const f=PAGE.match(/\nfunction gkBusca\(l,q,nom,txt\)\{[\s\S]*?\n\}\n/);assert.ok(f,'falta gkBusca');
  const fold=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const gkBusca=new Function('return '+f[0].trim())();
  const l=[{n:'Bola de fuego',d:'arde'},{n:'Escudo',d:'contra la bola de fuego'},{n:'Fuego feérico',d:'luz'},{n:'Luz',d:'nada'}];
  const r=gkBusca(l,'fuego',x=>fold(x.n).includes('fuego'),x=>fold(x.d));
  assert.deepEqual(r.res.map(x=>x.n),['Bola de fuego','Fuego feérico','Escudo'],'nombre primero, texto después');
  assert.equal(r.n,1,'cuántas solo en el texto');
  assert.equal(gkBusca(l,'',()=>false,()=>'').res,l,'sin búsqueda, la lista tal cual');
  assert.deepEqual([r.nom.length,r.txt.length],[2,1],'y las dos partes, para ordenarlas aparte');
});

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const go=async h=>{location.hash=h;await wait(700);};
  const V=()=>document.getElementById('view-compendio'),q=s=>V().querySelector(s),qa=s=>[...V().querySelectorAll(s)];
  const vis=el=>!!el&&getComputedStyle(el).display!=='none'&&!el.closest('[hidden]')&&el.getClientRects().length>0;
  const L=()=>q('.gk-libro'),cintas=()=>qa('.gk-cinta'),sel=()=>cintas().find(c=>c.getAttribute('aria-selected')==='true');
  const cuenta=()=>q('[data-gkcuenta]').textContent,filas=()=>qa('#cm-list tr.sprow');
  // libro de conjuros (C2): la misma carcasa en #view-conjuros
  const C=()=>document.getElementById('view-conjuros'),cq=s=>C().querySelector(s),cqa=s=>[...C().querySelectorAll(s)];
  const LC=()=>cq('.gk-libro'),cc=()=>cqa('.gk-cinta'),csel=()=>cc().find(c=>c.getAttribute('aria-selected')==='true'),cf=()=>cqa('#vs-list tr.sprow');
  // barra de acciones de la entrada (gkAcciones): una fila, 44 px, icono + texto o solo icono (con aria-label y title)
  const barra=()=>{const b=[...document.querySelectorAll('.vpage:not([hidden]) .gk-acciones :is(.btn,select)')],t=b.map(x=>x.getBoundingClientRect().top),bs=b.filter(x=>x.matches('.btn'));
    const oculto=x=>{const s=x.querySelector('.gk-bt');return !!s&&getComputedStyle(s).position==='absolute';};
    return {n:b.length,fila:b.length>=2&&t.every(v=>Math.abs(v-t[0])<=2),alto:b.every(x=>x.getBoundingClientRect().height>=44),
      solo:bs.length>0&&bs.every(x=>oculto(x)&&!!x.getAttribute('aria-label')&&!!x.title&&x.getBoundingClientRect().width>=44),texto:bs.length>0&&bs.every(x=>!oculto(x)&&!!x.querySelector('svg.ic'))};};
  const barraFija=async()=>{const e=document.querySelector('.vpage:not([hidden]) .gk-der>.gk-scroll'),d=document.querySelector('.vpage:not([hidden]) .gk-der');
    if(innerWidth>=900)e.scrollTop=400;else scrollBy(0,700);await wait(200);
    const a=document.querySelector('.vpage:not([hidden]) .gk-acciones').getBoundingClientRect(),dt=Math.max(0,d.getBoundingClientRect().top),r=(innerWidth>=900?e.scrollTop>0:scrollY>0)&&a.top>=dt-1&&a.top<=dt+200&&a.height>30;
    e.scrollTop=0;scrollTo(0,0);await wait(100);return r;};
  const sinMontar=(cs=cintas)=>{const r=cs().map(e=>e.getBoundingClientRect());return r.length>=2&&r.every((a,i)=>r.every((b,j)=>j<=i||!(a.left<b.right-.5&&b.left<a.right-.5&&a.top<b.bottom-.5&&b.top<a.bottom-.5)));};
  const tecla=(el,k)=>el.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
  // al pasar de vertical a fila (o al revés) la cinta elegida se desliza (translate, .2s) y, a mitad, pisa a la vecina. Se mide la posición de
  // reposo: la transición se lleva a su final (con carga, el navegador sin ventana puede dejarla parada en el instante 0 más de un segundo)
  const quietas=()=>{for(const a of document.getAnimations()){const t=a.effect&&a.effect.target;if(t instanceof Element&&t.closest('.gk-libro .gk-cintas'))a.finish();}};
  // cabecera de una línea, parte de la página izquierda que ocupa la lista y filas de la lista enteras a la vista
  const L0=()=>document.querySelector('.vpage:not([hidden]) .gk-libro');
  // el título del libro va entero o, si no cabe (página izquierda estrecha), cortado con puntos suspensivos y entero en title; nunca se sale de la cabecera
  const cab1=()=>{const c=L0().querySelector('.gk-cab'),t=c.querySelector('.gk-titulo'),cs=getComputedStyle(t),rc=c.getBoundingClientRect(),rt=t.getBoundingClientRect();
    return rc.height<=48&&t.tagName==='H2'&&rt.height<=parseFloat(cs.lineHeight)*1.3&&rt.right<=rc.right+1&&(t.scrollWidth<=t.clientWidth+1||(cs.textOverflow==='ellipsis'&&cs.overflowX==='hidden'&&t.title===t.textContent));};
  const ratio=()=>{const iz=L0().querySelector('.gk-izq').getBoundingClientRect(),cu=L0().querySelector('.gk-cuerpo').getBoundingClientRect();return cu.height/iz.height;};
  const enVista=()=>{const cu=L0().querySelector('.gk-cuerpo').getBoundingClientRect(),b=Math.min(cu.bottom,innerHeight);return [...L0().querySelectorAll('.gk-cuerpo tr.sprow')].filter(r=>{const x=r.getBoundingClientRect();return x.top>=cu.top-1&&x.bottom<=b+1;}).length;};
  // tira de datos del conjuro: filas, fuente en una línea (sin partir) y en la fila de COMPONENTES/ESCUELA/CLASES
  const datos=()=>{const m=L0().querySelector('.gk-der .spmeta');if(!m)return {};const tops=new Set([...m.children].map(s=>Math.round(s.getBoundingClientRect().top))),fu=m.querySelector('[data-sp="fu"]'),co=m.querySelector('[data-sp="comp"]');
    const v=[...fu.querySelectorAll(':scope>span')].find(x=>getComputedStyle(x).display!=='none');
    return {filas:tops.size,una:!!v&&v.getBoundingClientRect().height<=parseFloat(getComputedStyle(v).lineHeight)*1.3&&v.scrollWidth<=v.clientWidth+1&&(!/p\\./.test(v.textContent)||/p\\.\\u00a0\\d/.test(v.textContent)),misma:!!co&&Math.abs(fu.getBoundingClientRect().top-co.getBoundingClientRect().top)<=2,title:!!fu.title};};
  // Bestiario (C3): espera por sondeo (no con retardos fijos) a que se cumpla una condición; la ruta y lo que pinta
  const hasta=async(f,ms=4000)=>{const t0=Date.now();for(;;){let v=false;try{v=f();}catch{}if(v)return true;if(Date.now()-t0>ms)return false;await wait(40);}};
  // ir: cambia la ruta y espera a que la app atienda el hashchange (su oyente va antes que este) y, si se da, a que se cumpla f
  const ir=async(h,f)=>{const p=location.hash===h?null:new Promise(r=>addEventListener('hashchange',r,{once:true}));location.hash=h;if(p)await Promise.race([p,wait(2000)]);await wait(0);return hasta(()=>location.hash===h&&(!f||f()));};
  const B=()=>document.getElementById('view-criaturas'),bq=s=>B().querySelector(s),bqa=s=>[...B().querySelectorAll(s)];
  const LB=()=>bq('.gk-libro'),bc=()=>bqa('.gk-cinta'),bsel=()=>bc().find(c=>c.getAttribute('aria-selected')==='true'),bf=()=>bqa('#vc-list tr.sprow');
  try{
    await wait(1200);
    // el acceso obligatorio (#acctmodal, modal) se abre al terminar de arrancar: mientras está abierto, el resto de la página no recibe teclas
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    PREFS.bandejaDados=false;   // tiradas síncronas, como antes de la bandeja de dados (la prueba la bandeja-dados-ui)
    // desde 900 px el pase de página (libroPasa) cubre la entrada con clones del libro hasta que acaba (o el tope de 3,5 s si el tiempo virtual no
    // mueve las animaciones), y los clones duplicarían filas y cintas en las cuentas: los flujos van sin Efectos (cambio en el acto) y el pase se
    // prueba al final de la pasada de escritorio, en la misma página (pase())
    if(innerWidth>=900)PREFS.efectos=false;
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}
     // depende de la red (supabase-js del CDN) y puede abrirse más tarde, a mitad del flujo, dejando la página inerte: se vuelve a cerrar en el acto
     if(ac)new MutationObserver(()=>{if(!ac.hidden){ac.hidden=true;syncModalOpen();}}).observe(ac,{attributes:true,attributeFilter:['hidden']});}await wait(100);
    ${MANUAL_JS}
    const pase=async()=>{
      // ---- el pase de página (libroPasa, js/libro/libro-hoja.js) en el Libro de conjuros (391 entradas): entre entradas solo gira la página
      // derecha y el índice no cambia, así que la hoja solo se levanta (sin otra cara). Clones detrás del libro (los ids dan el original); con
      // --virtual-time-budget las animaciones no avanzan y manda el tope de 3,5 s: de ahí las esperas de 4 s
      PREFS.efectos=false;await go('#compendio/conjuros');await go(fichaHref('conjuros',VS_RES[6].n));delete PREFS.efectos;   // entrar sin el cambio de libro
      const Lc=LC(),pags=()=>document.querySelectorAll('.libro-pag,.libro-sombra').length,inert0=document.querySelectorAll('[inert]').length,roles=[];
      let vistos=0;const mo=new MutationObserver(ms=>{for(const m of ms)for(const x of m.addedNodes)if(x.nodeType===1&&x.matches('.libro-pag')){vistos++;roles.push([...x.classList].find(c=>c.startsWith('libro-pag-')));}});mo.observe(C(),{childList:true});
      const limpio=()=>paginaTr===null&&!pags()&&document.querySelectorAll('[inert]').length===inert0&&[Lc,cq('.gk-izq'),cq('.gk-der')].every(e=>!e.style.clipPath&&!e.style.visibility&&getComputedStyle(e).visibility!=='hidden');
      ok('pase: el libro y su entrada a la vista, con Efectos',vis(Lc)&&vis(cq('.gk-der'))&&grMovOn()&&libroPuedePasar());
      {const h0=location.hash;cq('[data-gkmv="1"]').click();await wait(60);
        ok('pase: avanzar cambia la entrada en el acto y la cubre con la hoja (clones detrás del libro: los ids dan el original)',location.hash!==h0&&paginaTr!==null&&vistos>=1
          &&[...document.querySelectorAll('.libro-pag')].every(n=>Lc.compareDocumentPosition(n)&Node.DOCUMENT_POSITION_FOLLOWING)&&Lc.contains(document.getElementById('gk-ent-conjuros')));
        await wait(4000);
        ok('pase: al acabar no quedan clones, recortes, libro oculto, inert ni paginaTr; la hoja solo se levanta (sin otra cara)',limpio()&&roles.every(r=>r==='libro-pag-hoja'));}
      {const h0=location.hash,n=vistos;cq('[data-gkmv="-1"]').click();await wait(60);const medio=paginaTr!==null&&location.hash!==h0;await wait(4000);
        ok('pase: retroceder también gira (la vieja quieta debajo y la nueva baja), sin otra cara, y limpia',medio&&vistos-n>=2&&roles.slice(n).every(r=>r==='libro-pag-hoja'||r==='libro-pag-bajo')&&limpio());}
      {cq('[data-gkmv="1"]').click();await wait(60);const a=paginaTr;cq('[data-gkmv="1"]').click();
        ok('pase: otro pase encima corta el primero (sin clones) y cambia en el acto',!!a&&paginaTr===null&&!pags());await wait(600);}
      {cq('[data-gkmv="-1"]').click();await wait(60);const a=paginaTr!==null;PREFS.efectos=false;location.hash='#compendio/reglas';await wait(60);   // sin Efectos: sin el cambio de libro encima
        ok('pase: otro enlace lo corta antes de pintar el destino',a&&paginaTr===null&&!pags()&&location.hash==='#compendio/reglas'&&C().hidden);delete PREFS.efectos;await wait(900);}
      {PREFS.efectos=false;await go(fichaHref('conjuros',VS_RES[6].n));const n=vistos,h0=location.hash;cq('[data-gkmv="1"]').click();await wait(60);
        ok('pase: sin Efectos, en el acto y sin clones',location.hash!==h0&&paginaTr===null&&!pags()&&vistos===n);delete PREFS.efectos;}
      mo.disconnect();
    };
    if(/reducido/.test(location.search)){
      await go('#compendio/reglas');
      ok('reducido: sin fila de cintas (siguen en el DOM, horizontales); en su lugar «A–Z» en la fila de búsqueda',!vis(q('[data-gkcintas]'))&&cintas().length>2&&q('[data-gkcintas]').getAttribute('aria-orientation')==='horizontal'
        &&vis(q('[data-gkaz]'))&&Math.abs(q('[data-gkaz]').getBoundingClientRect().top-q('#cm-q').getBoundingClientRect().top)<=2);
      ok('reducido: cabecera en una línea con «Libro de reglas» (el título del libro)',cab1()&&q('.gk-titulo').textContent==='Libro de reglas');
      ok('reducido: la lista ocupa al menos el 60 % de la página izquierda',ratio()>=.6);
      // «A–Z»: rejilla con «Todo», A–Z y «#»; activas solo las letras con entradas; teclado; elegir filtra como la cinta
      {const b=q('[data-gkaz]'),p=q('#gk-az');b.click();await wait(150);
       const cs=[...p.children],hay=new Set(cintas().map(c=>c.dataset.gkletra)),nc=getComputedStyle(p).gridTemplateColumns.split(' ').length;
       ok('reducido A–Z: abre la rejilla con el foco en la letra elegida, solo letras con entradas activas y celdas de 44 px',!p.hidden&&b.getAttribute('aria-expanded')==='true'&&b.getAttribute('aria-haspopup')==='true'&&cs.length===28&&document.activeElement===cs[0]
         &&cs[0].getAttribute('aria-pressed')==='true'&&cs.every(c=>c.disabled===!hay.has(c.dataset.gkazc))&&cs.every(c=>{const r=c.getBoundingClientRect();return r.width>=44&&r.height>=44;})&&p.getBoundingClientRect().right<=innerWidth&&nc>=5);
       tecla(cs[0],'ArrowRight');const a1=document.activeElement;tecla(a1,'ArrowDown');const a2=document.activeElement;
       ok('reducido A–Z: las flechas recorren la rejilla y saltan las letras vacías',a1===cs.find((c,i)=>i>0&&!c.disabled)&&!a2.disabled&&cs.indexOf(a2)>=cs.indexOf(a1)+nc);
       tecla(a2,'Escape');await wait(100);
       ok('reducido A–Z: Escape cierra y el foco vuelve al botón',p.hidden&&b.getAttribute('aria-expanded')==='false'&&document.activeElement===b);
       const l=hay.has('M')?'M':[...hay].find(x=>x&&x!=='#');b.click();await wait(150);p.querySelector('[data-gkazc="'+l+'"]').click();await wait(250);
       ok('reducido A–Z: elegir «'+l+'» filtra igual que la cinta, cierra y lo dice el botón',GK.letra===l&&CM_RES.length>0&&CM_RES.every(x=>gkIni(LIBROS_CM.reglas,x)===l)&&cuenta().endsWith('letra '+l)
         &&p.hidden&&document.activeElement===b&&q('[data-gkazl]').textContent===l&&sel()&&sel().dataset.gkletra===l);
       b.click();await wait(150);
       ok('reducido A–Z: al reabrir, el foco en la letra elegida y marcada',document.activeElement===p.querySelector('[data-gkazc="'+l+'"]')&&document.activeElement.getAttribute('aria-pressed')==='true');
       document.body.click();await wait(100);
       ok('reducido A–Z: un clic fuera lo cierra',p.hidden&&b.getAttribute('aria-expanded')==='false');
       p.querySelector('[data-gkazc=""]').click();await wait(200);}
      ok('reducido: sin entrada no hay página derecha',!vis(q('.gk-der'))&&vis(q('#gk-indice')));
      ok('reducido: sin desborde lateral',document.documentElement.scrollWidth<=innerWidth+1);
      {const b=q('[data-gklibros]'),m=q('#gk-libros');b.click();await wait(200);const r=m.getBoundingClientRect();
       ok('reducido: sin título ni barra de apartados; «Cambiar de libro» abre la lista sin salirse de la ventana',!vis(V().querySelector('.cmtabs'))&&vis(b)&&!m.hidden&&r.left>=0&&r.right<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1);
       tecla(document.activeElement,'Escape');await wait(100);}
      filas()[0].click();await wait(900);
      ok('reducido: al abrir una entrada el índice se pliega y queda «Volver al índice»',!vis(q('#gk-indice'))&&vis(q('[data-gkvolver]'))&&!vis(q('[data-gkcintas]')));
      ok('reducido: por debajo de 900 px no hay pase de página con clones (libroPasa): ni clones ni paginaTr',!libroPuedePasar()&&paginaTr===null&&!document.querySelector('.libro-pag,.libro-pag-sombra'));
      ok('reducido: la entrada se ve con la ficha real y sin los apartados encima',vis(q('#gk-ent'))&&!!q('#gk-ent .sb h3')&&!vis(V().querySelector('.cmtabs')));
      ok('reducido: el foco no se queda en una fila escondida',!document.activeElement||!V().contains(document.activeElement)||document.activeElement.getClientRects().length>0);
      q('[data-gkvolver]').click();await wait(700);
      ok('reducido: «Volver al índice» vuelve al libro',location.hash==='#compendio/reglas'&&vis(q('#gk-indice')));
      // libro de conjuros (C2) en reducido: lo mismo, con sus nodos
      await go('#compendio/conjuros');
      ok('reducido C2: conjuros con cintas en fila, sin página derecha y sin desborde',LC().hasAttribute('data-gkfila')&&!vis(cq('.gk-der'))&&vis(cq('#gk-indice-conjuros'))&&document.documentElement.scrollWidth<=innerWidth+1);
      cf()[0].click();await wait(900);
      ok('reducido C2: al abrir un conjuro el índice se pliega y queda «Volver al índice»',!vis(cq('#gk-indice-conjuros'))&&vis(cq('[data-gkvolver]'))&&vis(cq('#gk-ent-conjuros'))&&!!cq('#gk-ent-conjuros .sb h3')&&!vis(cq('[data-gkcintas]')));
      ok('reducido C2: sin desborde con la entrada abierta',document.documentElement.scrollWidth<=innerWidth+1);
      {const r=barra();ok('reducido C2: acciones en una fila, solo el icono y 44 px',r.fila&&r.alto&&r.solo);}
      {const d=datos();ok('reducido C2: la fuente del conjuro en una sola línea',d.una&&d.title);}
      ok('reducido C2: al bajar, la barra de acciones queda arriba (bajo la barra de la app)',await barraFija());
      cq('[data-gkvolver]').click();await wait(700);
      ok('reducido C2: «Volver al índice» vuelve al libro de conjuros',location.hash==='#compendio/conjuros'&&vis(cq('#gk-indice-conjuros')));
      // Bestiario (C3) en reducido: «A–Z» con rejilla de 44 px en lugar de cintas; índice plegado al abrir; acciones solo icono
      await ir('#compendio/criaturas',()=>curView()==='criaturas'&&bf().length>0);
      {const b=bq('[data-gkaz]'),p=bq('#gk-az-criaturas');
       ok('reducido C3: sin fila de cintas; «A–Z» en la fila de búsqueda; sin página derecha ni desborde',!vis(bq('[data-gkcintas]'))&&vis(b)&&Math.abs(b.getBoundingClientRect().top-bq('#vc-q').getBoundingClientRect().top)<=2&&!vis(bq('.gk-der'))&&document.documentElement.scrollWidth<=innerWidth+1);
       b.click();await hasta(()=>!p.hidden);
       const cs=[...p.children],hay=new Set(bc().map(c=>c.dataset.gkletra));
       ok('reducido C3: «A–Z» abre la rejilla: 44 px, solo letras con criaturas, dentro de la ventana',cs.length===28&&cs.every(c=>c.disabled===!hay.has(c.dataset.gkazc))&&cs.every(c=>{const r=c.getBoundingClientRect();return r.width>=44&&r.height>=44;})&&p.getBoundingClientRect().right<=innerWidth);
       const l=[...hay].find(x=>x&&x!=='#');p.querySelector('[data-gkazc="'+l+'"]').click();await hasta(()=>p.hidden&&GK.letra===l);
       ok('reducido C3: elegir una letra filtra el Bestiario',VC_RES.length>0&&VC_RES.every(m=>gkIni(LIBROS_CM.criaturas,m)===l)&&bq('[data-gkazl]').textContent===l);
       b.click();await hasta(()=>!p.hidden);p.querySelector('[data-gkazc=""]').click();await hasta(()=>p.hidden&&VC_RES.length===allBest().length);}
      bf()[0].click();await hasta(()=>!!bq('#gk-ent-criaturas .sb h3')&&!vis(bq('#gk-indice-criaturas')));
      ok('reducido C3: al abrir una criatura el índice se pliega y queda «Volver al índice», sin desborde',!vis(bq('#gk-indice-criaturas'))&&vis(bq('[data-gkvolver]'))&&vis(bq('#gk-ent-criaturas'))&&document.documentElement.scrollWidth<=innerWidth+1);
      {const r=barra(),a=bq('.gk-acciones');ok('reducido C3: acciones en una fila, solo el icono, 44 px y sin desborde',r.fila&&r.alto&&r.solo&&a.scrollWidth<=a.clientWidth+1);}
      bq('[data-gkvolver]').click();
      ok('reducido C3: «Volver al índice» vuelve al Bestiario',await hasta(()=>location.hash==='#compendio/criaturas'&&vis(bq('#gk-indice-criaturas'))));
      // Armería (C4) en reducido: «A–Z» con rejilla de 44 px; la entrada pliega el índice; acciones solo icono; tira de datos sin desborde
      {const A=()=>document.getElementById('view-armas'),aq=s=>A().querySelector(s),af=()=>[...A().querySelectorAll('#inv-body tr.sprow')];
       await ir('#compendio/armas',()=>curView()==='armas'&&af().length>0);
       const b=aq('[data-gkaz]'),p=aq('#gk-az-armas');
       ok('reducido C4: sin fila de cintas; «A–Z» y «Copiar tabla» en la fila de búsqueda; sin desborde',!vis(aq('[data-gkcintas]'))&&vis(b)&&Math.abs(b.getBoundingClientRect().top-aq('#inv-q').getBoundingClientRect().top)<=2&&Math.abs(aq('[data-act="invcopy"]').getBoundingClientRect().top-aq('#inv-q').getBoundingClientRect().top)<=2&&!vis(aq('.gk-der'))&&document.documentElement.scrollWidth<=innerWidth+1);
       b.click();await hasta(()=>!p.hidden);
       const cs=[...p.children],hay=new Set([...A().querySelectorAll('.gk-cinta')].map(c=>c.dataset.gkletra)),l=[...hay].find(x=>x&&x!=='#');
       const okz=cs.length===28&&cs.every(c=>c.disabled===!hay.has(c.dataset.gkazc))&&cs.every(c=>{const r=c.getBoundingClientRect();return r.width>=44&&r.height>=44;})&&p.getBoundingClientRect().right<=innerWidth;
       p.querySelector('[data-gkazc="'+l+'"]').click();await hasta(()=>p.hidden&&GK.letra===l);
       ok('reducido C4: «A–Z» abre la rejilla (44 px, solo letras con armas) y elegir una filtra la Armería',okz&&INV_RES.length>0&&INV_RES.every(f=>gkIni(LIBROS_CM.armas,f)===l)&&aq('[data-gkazl]').textContent===l);
       b.click();await hasta(()=>!p.hidden);p.querySelector('[data-gkazc=""]').click();await hasta(()=>p.hidden&&INV_RES.length===INV_ALL.length);
       af()[0].querySelector('th').click();await hasta(()=>!!aq('#gk-ent-armas .sb h3')&&!vis(aq('#gk-indice-armas')));
       {const r=barra(),a=aq('.gk-acciones'),t=aq('#gk-ent-armas .objdatos');
        ok('reducido C4: al abrir un arma el índice se pliega; acciones solo icono en una fila; la tira sin desborde',vis(aq('[data-gkvolver]'))&&r.fila&&r.alto&&r.solo&&a.scrollWidth<=a.clientWidth+1&&!!t&&t.scrollWidth<=t.clientWidth+1&&[...t.querySelectorAll('dt')].every(d=>d.getBoundingClientRect().height<=parseFloat(getComputedStyle(d).lineHeight)*1.3)&&document.documentElement.scrollWidth<=innerWidth+1);}
       aq('[data-gkvolver]').click();await hasta(()=>location.hash==='#compendio/armas');}
      // y sigue, en la misma página, con Tablas, Referencia rápida y Homebrew en estrecho (abajo)
    }
    if(/c5|reducido/.test(location.search)){
      // ---- Tablas, Referencia rápida y Homebrew (C5, máster): escritorio (1440×900, ?c5) o, en estrecho (?reducido), «A–Z» e índice plegado
      const Lv=v=>document.querySelector('#view-'+v+' .gk-libro'),vq=(v,s)=>document.getElementById('view-'+v).querySelector(s),vqa=(v,s)=>[...document.getElementById('view-'+v).querySelectorAll(s)];
      const tokens=v=>getComputedStyle(Lv(v)).getPropertyValue('--gk-papel').trim();
      const cabOk=(v,t)=>cab1()&&vq(v,'.gk-cab .gk-rotulo').textContent==='Compendio ›'&&vq(v,'.gk-titulo').textContent===t&&vq(v,'[data-gklomo]').textContent===t;
      const nuevaRegla=async(n,c,d)=>{vq('homebrew','[data-act="itnew"]').click();await hasta(()=>!document.getElementById('itmodal').hidden);
        document.getElementById('it-n').value=n;document.getElementById('it-f-cat').value=c;document.getElementById('it-d').value=d;document.getElementById('itform').requestSubmit();
        return hasta(()=>location.hash==='#homebrew/'+slugOf(n)&&((vq('homebrew','#gk-ent-homebrew .sb h3')||{}).textContent||'').startsWith(n));};
      if(innerWidth<900){
        // estrecho: sin fila de cintas; «A–Z» en la fila de búsqueda con su rejilla; al abrir una entrada el índice se pliega
        const azFila=(v,q)=>!vis(vq(v,'[data-gkcintas]'))&&vis(vq(v,'[data-gkaz]'))&&Math.abs(vq(v,'[data-gkaz]').getBoundingClientRect().top-document.getElementById(q).getBoundingClientRect().top)<=2;
        await ir('#compendio/tablas',()=>vis(Lv('compendio'))&&Lv('compendio').dataset.gklibro==='tablas'&&filas().length>0);
        ok('estrecho C5 Tablas: «A–Z» en la fila de búsqueda y sin fila de cintas; cabecera en una línea',azFila('compendio','cm-q')&&cab1());
        filas()[0].click();await hasta(()=>!!q('#gk-ent .sb h3')&&!vis(q('#gk-indice')));
        {const r=barra();ok('estrecho C5 Tablas: al abrir una tabla el índice se pliega; «Tirar» y la tabla sin desborde',vis(q('[data-gkvolver]'))&&r.alto&&!!q('#gk-ent .tbroll .btn.primary')&&document.documentElement.scrollWidth<=innerWidth+1);}   // D8: «Tirar» de la herramienta (tbEntrada)
        await ir('#referencia',()=>vis(Lv('referencia'))&&QR_RES.length>0);
        ok('estrecho C5 Referencia: «A–Z» en la fila de búsqueda; cabecera en una línea',azFila('referencia','qr-q')&&cabOk('referencia','Referencia rápida'));
        {const b=vq('referencia','[data-gkaz]'),p=vq('referencia','#gk-az-referencia');b.click();await hasta(()=>!p.hidden);
         const hay=new Set(vqa('referencia','.gk-cinta').map(c=>c.dataset.gkletra)),l=[...hay].find(x=>x&&x!=='#');
         const okz=[...p.children].every(c=>c.disabled===!hay.has(c.dataset.gkazc))&&[...p.children].every(c=>c.getBoundingClientRect().width>=44&&c.getBoundingClientRect().height>=44);
         p.querySelector('[data-gkazc="'+l+'"]').click();await hasta(()=>p.hidden&&GK.letra===l);
         ok('estrecho C5 Referencia: la rejilla (44 px, solo letras con reglas) filtra el índice',okz&&QR_RES.length>0&&QR_RES.every(x=>gkIni(LIBROS_CM.referencia,x)===l));
         b.click();await hasta(()=>!p.hidden);p.querySelector('[data-gkazc=""]').click();await hasta(()=>p.hidden&&QR_RES.length===QR_ALL.length);}
        vqa('referencia','#qr-body tr.sprow')[0].click();await hasta(()=>location.hash.startsWith('#referencia/')&&!!vq('referencia','#gk-ent-referencia .sb h3')&&!vis(vq('referencia','#gk-indice-referencia')));
        ok('estrecho C5 Referencia: al abrir una regla el índice se pliega y sale «Volver al índice»',vis(vq('referencia','[data-gkvolver]'))&&document.documentElement.scrollWidth<=innerWidth+1);
        vq('referencia','[data-gkvolver]').click();await hasta(()=>location.hash==='#referencia'&&vis(vq('referencia','#gk-indice-referencia')));
        ok('estrecho C5 Referencia: «Volver al índice» vuelve a la lista',location.hash==='#referencia');
        await ir('#homebrew',()=>vis(Lv('homebrew')));
        await nuevaRegla('Crítico con mala pata','Combate','Con un 1 natural, tira en la tabla de pifias.');
        {const r=barra(),a=vq('homebrew','.gk-acciones');ok('estrecho C5 Homebrew: la regla nueva se abre plegando el índice; acciones solo icono en una fila, 44 px y sin desborde',!vis(vq('homebrew','#gk-indice-homebrew'))&&r.n===4&&r.fila&&r.alto&&r.solo&&a.scrollWidth<=a.clientWidth+1);}
        vq('homebrew','[data-gkvolver]').click();await hasta(()=>location.hash==='#homebrew'&&vis(vq('homebrew','#gk-indice-homebrew')));
        ok('estrecho C5 Homebrew: «A–Z» y «+» en la fila de búsqueda; cabecera en una línea',azFila('homebrew','hb-q')&&cabOk('homebrew','Reglas de la casa')&&Math.abs(vq('homebrew','[data-act="itnew"]').getBoundingClientRect().top-document.getElementById('hb-q').getBoundingClientRect().top)<=2&&vq('homebrew','[data-act="itnew"]').getBoundingClientRect().width>=44);
        throw 'fin';
      }
      // Tablas aleatorias: un libro más de #view-compendio, con su estilo
      await ir('#compendio/tablas',()=>vis(L())&&L().dataset.gklibro==='tablas'&&filas().length>0);
      ok('C5 Tablas: #compendio/tablas es su libro, con su título en la cabecera (una línea), el lomo y la portadilla',cabOk('compendio','Tablas aleatorias')&&q('.gk-portit').textContent==='Tablas aleatorias'&&!vis(q('[data-gkaz]')));
      ok('C5 Tablas: tokens propios (papel oliva), no los de Reglas',tokens('compendio')==='#1c1b12');
      ok('C5 Tablas: búsqueda, «Filtros» y cuenta; cada fila con su dado en una pastilla',Math.abs(q('#cm-q').getBoundingClientRect().top-q('[data-gkfiltros]').getBoundingClientRect().top)<=2&&document.getElementById('cm-q').placeholder===LIBROS_CM.tablas.busca
        &&new RegExp('^'+CM_RES.length+' de '+CM_ALL.length+' tablas? aleatorias?$').test(cuenta())&&filas().every(r=>{const d=r.querySelector('td[data-gkver][data-l="Dado"]');return !!d&&vis(d)&&/^d[0-9]+$/.test(d.textContent);}));
      {const R0=CM_RES.slice(),rnd=Math.random;Math.random=()=>0;try{q('.gk-portadilla [data-gkazar]').click();}finally{Math.random=rnd;}
       ok('C5 Tablas: «Abrir al azar» abre una tabla del índice',await hasta(()=>location.hash===fichaHref('tablas',R0[0].n)&&!!q('#gk-ent .sb h3')));}
      // D8: la entrada es la herramienta de Tablas (tbEntrada): «Tirar» en .tbroll y la tirada en su historial (#tb-res), la última en la cartela
      {const r=barra(),t=q('#gk-ent .tbroll .btn.primary');ok('C5 Tablas: acciones de la entrada con icono y texto, 44 px; «Tirar» destacado',r.n>=1&&r.alto&&r.texto&&!!t&&getComputedStyle(t).backgroundColor===getComputedStyle(Lv('compendio')).getPropertyValue('--gk-acento').trim().replace(/^#(..)(..)(..)$/,(m,a,b,c)=>'rgb('+parseInt(a,16)+', '+parseInt(b,16)+', '+parseInt(c,16)+')'));
       t.click();ok('C5 Tablas: «Tirar» saca un resultado en su cartela',await hasta(()=>!!q('#gk-ent #tb-res li:first-child .tbout')&&q('#gk-ent #tb-res li:first-child .tbout').textContent.trim().length>0&&getComputedStyle(q('#gk-ent #tb-res li:first-child')).borderTopStyle==='double'));}
      // el jugador no tiene tablas: ni ruta (vuelve a Conjuros), ni lista de apartados, ni paleta
      const tn=compList('tablas')[0].n;
      Store.campaigns.setRol(Store.campaigns.active(),'jugador');navRev();
      await ir('#compendio/tablas');await hasta(()=>location.hash==='#compendio/conjuros');
      ok('C5 jugador: #compendio/tablas le lleva a Conjuros',location.hash==='#compendio/conjuros');
      ok('C5 jugador: la paleta no le ofrece tablas',!Indice.busca(tn).res.some(e=>e.ty==='tablas'));
      Store.campaigns.setRol(Store.campaigns.active(),'master');navRev();
      ok('C5 máster: la paleta sí ofrece las tablas',Indice.busca(tn).res.some(e=>e.ty==='tablas'));
      // Referencia rápida
      await ir('#referencia',()=>vis(Lv('referencia'))&&QR_RES.length>0);
      ok('C5 Referencia: #referencia es su libro, cabecera de una línea con el título de la portadilla; sin «A–Z» en escritorio',curView()==='referencia'&&cabOk('referencia','Referencia rápida')&&vq('referencia','.gk-portit').textContent==='Referencia rápida'&&!vis(vq('referencia','[data-gkaz]')));
      ok('C5 Referencia: tokens propios; sin título ni barra encima (siguen en el DOM)',tokens('referencia')==='#171f22'&&vq('referencia','.vhead').getBoundingClientRect().height<=1&&document.getElementById('qr-count').textContent===QR_RES.length+' reglas');
      {const fs=vqa('referencia','#qr-body tr.sprow'),gs=vqa('referencia','#qr-body tr.gk-grupo').map(t=>t.textContent);
       ok('C5 Referencia: cuenta, una fila por regla (icono, nombre y resumen) y cabeceras por categoría en el orden de siempre',vq('referencia','[data-gkcuenta]').textContent===QR_RES.length+' de '+QR_ALL.length+' reglas'&&fs.length===QR_RES.length
         &&fs.every((r,i)=>+r.dataset.i===i&&!!r.querySelector('.qi svg')&&!!r.querySelector('.qs'))&&gs.join()===QR_SECS.map(s=>s[0]).filter(c=>QR_ALL.some(x=>x.cat===c)).join());}
      // filtros: la categoría en el panel; chips; «Limpiar filtros»
      {const bf=vq('referencia','[data-gkfiltros]'),pf=document.getElementById('gk-filtros-referencia'),c=document.getElementById('qr-cat');bf.click();await hasta(()=>!pf.hidden);
       ok('C5 Referencia: «Filtros» abre el panel con la categoría (con nombre, 44 px)',vis(c)&&!!c.getAttribute('aria-label')&&c.getBoundingClientRect().height>=44);
       tecla(document.activeElement,'Escape');await hasta(()=>pf.hidden);
       c.value='Estados';c.dispatchEvent(new Event('input',{bubbles:true}));await hasta(()=>QR_RES.length&&QR_RES.length<QR_ALL.length);
       ok('C5 Referencia: filtrar por categoría; «Filtros · 1» y su chip',QR_RES.every(x=>x.cat==='Estados')&&vq('referencia','[data-gkfn]').textContent===' · 1'&&vqa('referencia','[data-gkchips] .gk-chip').length===1);
       vq('referencia','[data-gklimpia]').click();await hasta(()=>QR_RES.length===QR_ALL.length);
       ok('C5 Referencia: «Limpiar filtros» lo deja como al principio',c.value===''&&vq('referencia','[data-gkfn]').textContent==='');}
      // búsqueda (por nombre, resumen y texto) y cintas
      {const qi=document.getElementById('qr-q');qi.value='agarr';qi.dispatchEvent(new Event('input',{bubbles:true}));
       ok('C5 Referencia: buscar',await hasta(()=>QR_RES.some(x=>x.n==='Agarrado')&&QR_RES.length<QR_ALL.length));
       qi.value='';qi.dispatchEvent(new Event('input',{bubbles:true}));await hasta(()=>QR_RES.length===QR_ALL.length);
       const cs=vqa('referencia','.gk-cinta'),c=cs[2],l=c.dataset.gkletra;c.click();await hasta(()=>c.getAttribute('aria-selected')==='true');
       ok('C5 Referencia: una cinta filtra por su letra',QR_RES.length>0&&QR_RES.every(x=>gkIni(LIBROS_CM.referencia,x)===l)&&vq('referencia','[data-gkcuenta]').textContent.endsWith('letra '+l));
       c.focus();tecla(c,'Home');await hasta(()=>QR_RES.length===QR_ALL.length);}
      // abrir una regla (clic y teclado): página derecha con su ruta; acciones; paginador; Atrás
      {const i0=QR_RES.findIndex(x=>x.n==='Agarrado'),f0=vqa('referencia','#qr-body tr.sprow')[i0];f0.click();
       ok('C5 Referencia: la fila abre la regla en la página derecha con su ruta (sin el diálogo)',await hasta(()=>location.hash==='#referencia/agarrado'&&((vq('referencia','#gk-ent-referencia .sb h3')||{}).textContent||'').startsWith('Agarrado'))&&document.getElementById('qrmodal').hidden&&f0.getAttribute('aria-current')==='true'&&vq('referencia','[data-gkpager]').textContent==='entrada '+(i0+1)+' de '+QR_RES.length);
       const r=barra(),a=vq('referencia','#gk-ent-referencia .gk-acciones a');
       ok('C5 Referencia: «Libro de reglas» con icono y texto, 44 px, a su página del compendio',r.alto&&r.texto&&!!a&&a.getAttribute('href')===fichaHref('reglas','Agarrado'));
       const h1=location.hash;vq('referencia','[data-gkmv="1"]').click();await hasta(()=>location.hash!==h1);
       ok('C5 Referencia: › pasa a la regla siguiente',location.hash===fichaHref('referencia',QR_RES[i0+1].n));
       history.back();ok('C5 Referencia: Atrás vuelve a la anterior',await hasta(()=>location.hash===h1&&((vq('referencia','#gk-ent-referencia .sb h3')||{}).textContent||'').startsWith('Agarrado')));
       const f1=vqa('referencia','#qr-body tr.sprow')[i0+2];f1.focus();tecla(f1,'Enter');
       ok('C5 Referencia: Enter en una fila la abre',await hasta(()=>location.hash===fichaHref('referencia',QR_RES[i0+2].n)));}
      // un enlace a otra regla dentro de la regla, si está en la referencia, se queda en el libro
      {await ir('#referencia/cobertura',()=>!!vq('referencia','#gk-ent-referencia .sb h3'));
       const a=[...vqa('referencia','#gk-ent-referencia .cmbody a[href^="#compendio/reglas/"]')].find(e=>QR_ALL.some(x=>'#compendio/reglas/'+slugOf(x.n)===e.getAttribute('href')));
       if(a){const s=a.getAttribute('href').split('/').pop();a.click();ok('C5 Referencia: un enlace a otra regla de la referencia la abre en el libro',await hasta(()=>location.hash==='#referencia/'+s));}
       else ok('C5 Referencia: (sin enlaces a otras reglas en «Cobertura»)',true);}
      // «Abrir al azar» y «Cambiar de libro» (los apartados, Referencia y Homebrew, sin repetir)
      await ir('#referencia',()=>!!vq('referencia','.gk-portadilla [data-gkazar]'));
      {const R0=QR_RES.slice(),rnd=Math.random;Math.random=()=>.6;try{vq('referencia','.gk-portadilla [data-gkazar]').click();}finally{Math.random=rnd;}
       ok('C5 Referencia: «Abrir al azar» abre la regla que toca',await hasta(()=>location.hash===fichaHref('referencia',R0[Math.floor(.6*R0.length)].n)));}
      {const bl=vq('referencia','[data-gklibros]'),ml=document.getElementById('gk-libros-referencia');bl.click();await hasta(()=>!ml.hidden);
       const hs=[...ml.querySelectorAll('[data-gklibros-lista] a')].map(a=>a.getAttribute('href'));
       ok('C5 «Cambiar de libro»: los apartados y, tras ellos, Referencia (marcada) y Homebrew, sin repetir',hs.join()===ctabs().map(t=>'#compendio/'+t[0]).concat(['#referencia','#homebrew']).join()&&new Set(hs).size===hs.length&&document.activeElement===ml.querySelector('a[aria-current="page"][href="#referencia"]'));
       ml.querySelector('a[href="#homebrew"]').click();await hasta(()=>curView()==='homebrew'&&ml.hidden&&!!vq('homebrew','.gk-cab .gk-titulo'));}
      // Homebrew: vacío, crear, acciones, estado, borrar
      ok('C5 Homebrew: #homebrew es su libro (título a mano), con la portadilla y sin «Abrir al azar» si no hay reglas',cabOk('homebrew','Reglas de la casa')&&tokens('homebrew')==='#211619'&&/Segoe Script|gr-mano/i.test(getComputedStyle(vq('homebrew','.gk-titulo')).fontFamily+getComputedStyle(document.documentElement).getPropertyValue('--gr-mano'))
        &&!!vq('homebrew','.gk-portadilla')&&!vq('homebrew','[data-gkazar]')&&/Aún no hay reglas homebrew/.test(document.getElementById('hb-body').textContent));
      ok('C5 Homebrew: «+ Nueva regla» en la fila de búsqueda (44 px, con su nombre)',Math.abs(vq('homebrew','[data-act="itnew"]').getBoundingClientRect().top-document.getElementById('hb-q').getBoundingClientRect().top)<=2&&vq('homebrew','[data-act="itnew"]').getBoundingClientRect().height>=44&&vq('homebrew','[data-act="itnew"]').textContent.trim()==='+ Nueva regla');
      ok('C5 Homebrew: al guardar una regla nueva se abre en su página',await nuevaRegla('Crítico con mala pata','Combate','Con un 1 natural, tira en la tabla de pifias.')&&await nuevaRegla('Pociones rápidas','Combate','Beber una poción es una acción adicional.'));
      {const r=barra();ok('C5 Homebrew: cuatro acciones en una fila, con icono y texto y 44 px; el nombre completo en title y aria-label',r.n===4&&r.fila&&r.alto&&r.texto&&vq('homebrew','#gk-ent-homebrew [data-act="hbcamp"]').getAttribute('aria-label')==='Desactivar en esta campaña');}
      ok('C5 Homebrew: cuenta con las activas; filas con categoría y estado',vq('homebrew','[data-gkcuenta]').textContent==='2 de 2 reglas homebrew · 2 activas en esta campaña'&&vqa('homebrew','#hb-body tr.sprow').length===2);
      vq('homebrew','#gk-ent-homebrew [data-act="hbcamp"]').click();
      ok('C5 Homebrew: «Desactivar» la desactiva, la fila y la página lo dicen y el foco sigue en el botón',await hasta(()=>!hbOn('Pociones rápidas')&&!!vq('homebrew','#hb-body tr.sprow.hboff .hbnoc'))&&!!vq('homebrew','#gk-ent-homebrew .gk-hbest .hbnoc')&&document.activeElement===vq('homebrew','#gk-ent-homebrew [data-act="hbcamp"]')&&location.hash==='#homebrew/pociones-rapidas');
      vq('homebrew','#gk-ent-homebrew [data-act="hbcamp"]').click();await hasta(()=>hbOn('Pociones rápidas'));
      {const en=()=>hbTodas().find(r=>r.n==='Pociones rápidas').ref!==false,e0=en();
       vq('homebrew','#gk-ent-homebrew [data-act="hbref"]').click();await hasta(()=>en()!==e0);
       ok('C5 Homebrew: «A la referencia» / «Quitar de la referencia» la pone o la quita (y lo dice el botón)',en()!==e0&&qrTodas().some(x=>x.n==='Pociones rápidas')===!e0
         &&vq('homebrew','#gk-ent-homebrew [data-act="hbref"]').getAttribute('aria-label')===(e0?'Añadir a la referencia rápida':'Quitar de la referencia rápida'));}
      vq('homebrew','#gk-ent-homebrew [data-act="itdel"]').click();await hasta(()=>!document.getElementById('cpop').hidden);
      document.querySelector('#cpop [data-cp="yes"]').click();
      ok('C5 Homebrew: «Borrar» (con confirmación) la borra y vuelve al índice',await hasta(()=>location.hash==='#homebrew'&&!hbTodas().some(x=>x.n==='Pociones rápidas')&&vqa('homebrew','#hb-body tr.sprow').length===1));
      // C6: búsqueda por texto completo en la Referencia: primero por el nombre, detrás (tras «También en el texto») las que solo lo dicen en el texto
      await ir('#referencia',()=>vqa('referencia','#qr-body tr.sprow').length>0);
      if(GK.letra)gkLetra('');document.getElementById('qr-cat').value='';   // sin letra ni categoría de antes
      {const qi=document.getElementById('qr-q');qi.value='ventaja';qi.dispatchEvent(new Event('input',{bubbles:true}));await hasta(()=>GK.ntxt>0);
       const R=QR_RES,n=GK.ntxt,k=R.length-n,filas=vqa('referencia','#qr-body tr.sprow,#qr-body tr.gk-sep'),js=filas.findIndex(t=>t.matches('.gk-sep'));
       ok('C6 Referencia: nombre primero, «También en el texto» y luego el texto; la cuenta lo dice',k>0&&n>0&&R.slice(0,k).every(x=>fold(x.n).includes('ventaja'))&&R.slice(k).every(x=>!fold(x.n).includes('ventaja'))
         &&js===k&&filas[js].textContent==='También en el texto ('+n+')'&&+filas[js+1].dataset.i===k&&/solo en el texto/.test(vq('referencia','[data-gkcuenta]').textContent));
       qi.value='';qi.dispatchEvent(new Event('input',{bubbles:true}));}
      throw 'fin';
    }
    if(/armeria/.test(location.search)){
      // ---- Armería (C4, máster, 1440×900): la carcasa alrededor de #view-armas
      const A=()=>document.getElementById('view-armas'),aq=s=>A().querySelector(s),aqa=s=>[...A().querySelectorAll(s)];
      const LA=()=>aq('.gk-libro'),ac=()=>aqa('.gk-cinta'),asel=()=>ac().find(c=>c.getAttribute('aria-selected')==='true'),af=()=>aqa('#inv-body tr.sprow'),dis=e=>e.dispatchEvent(new Event('change',{bubbles:true}));
      await ir('#compendio/armas',()=>vis(LA())&&af().length>0);
      ok('C4: #compendio/armas abre la Armería en su vista',curView()==='armas'&&LA().dataset.gklibro==='armas'&&aq('.gk-titulo').textContent==='Armería'&&aq('[data-gklomo]').textContent==='Armería'&&!!aq('.gk-emblema svg'));
      ok('C4: cabecera en una línea: «Compendio ›» y «Armería» (el título de la portadilla); sin «A–Z» en escritorio',cab1()&&aq('.gk-cab .gk-rotulo').textContent==='Compendio ›'&&aq('.gk-portit').textContent===aq('.gk-titulo').textContent&&!vis(aq('[data-gkaz]')));
      ok('C4: sin título ni barra de apartados encima (siguen en el DOM, con la pestaña marcada)',!vis(aq('.cmtabs'))&&!!aq('[data-cmnav] a[href="#compendio/armas"][aria-selected=true]')&&aq('.vhead').getBoundingClientRect().height<=1);
      const bfi=aq('[data-gkfiltros]'),pfi=aq('#gk-filtros-armas'),cp=aq('[data-act="invcopy"]'),top=s=>aq(s).getBoundingClientRect().top;
      ok('C4: una fila con la búsqueda, «Filtros» y «Copiar tabla» (solo el icono, 44 px, con su nombre); el panel plegado',pfi.hidden&&!vis(document.getElementById('inv-g'))&&Math.abs(top('#inv-q')-top('[data-gkfiltros]'))<=2&&Math.abs(top('#inv-q')-top('[data-act="invcopy"]'))<=2
        &&cp.getBoundingClientRect().width>=44&&cp.getBoundingClientRect().height>=44&&cp.textContent.trim()==='Copiar tabla'&&!!cp.title&&document.getElementById('inv-q').placeholder===LIBROS_CM.armas.busca);
      ok('C4: cuenta «N de M armas · K revisadas»; todas las filas, en sus cuatro categorías, con data-i en el orden visible',aq('[data-gkcuenta]').textContent===INV_RES.length+' de '+INV_ALL.length+' armas · '+invHechas()+' revisadas'&&af().length===INV_RES.length&&INV_RES.length===invArmas().length
        &&aqa('#inv-body .invh').length===4&&af().every((r,i)=>+r.dataset.i===i&&r.querySelector('th').textContent.startsWith(INV_RES[i].n)));
      ok('C4: sin entrada, la portadilla con «Abrir al azar» y sin paginador',!!aq('#gk-ent-armas .gk-portadilla [data-gkazar]')&&aq('[data-gkpie]').hidden);
      {const r=af()[0],ch=[...r.querySelectorAll('td[data-gkver]')],cb=r.querySelector('td.invc');
       ok('C4: cada fila: casilla (celda de 44 px), nombre y las píldoras de daño y maestría; el resto de celdas, ocultas',ch.length===2&&ch.every(vis)&&ch[0].dataset.l==='Daño'&&ch[1].dataset.l==='Maestría'&&cb.getBoundingClientRect().width>=44&&cb.getBoundingClientRect().height>=44&&!vis(r.querySelector('td.invsrc'))&&r.getBoundingClientRect().height>=44);}
      quietas();
      ok('C4: cintas «Todo» más una por inicial, pestañas del índice, en vertical si caben y sin montarse',ac().length===new Set(INV_ALL.map(f=>gkIni(LIBROS_CM.armas,f))).size+1&&ac().every(c=>c.getAttribute('aria-controls')==='gk-indice-armas')&&LA().hasAttribute('data-gkfila')===(ac().length*26>aq('.gk-pliego').getBoundingClientRect().height-24)&&sinMontar(ac));
      // la casilla «revisada»: la celda entera la marca, no abre la entrada; se guarda y se cuenta
      {const r=af()[0],k=r.dataset.k,h=location.hash;r.querySelector('td.invc').click();
       ok('C4: la celda de la casilla marca el arma como revisada (sin abrirla) y la cuenta lo dice',await hasta(()=>r.classList.contains('invhecha'))&&location.hash===h&&JSON.parse(Store.get('inv-armas-ok')).includes(k)&&aq('[data-gkcuenta]').textContent.includes('· 1 revisadas'));
       r.querySelector('.invok').click();await hasta(()=>!r.classList.contains('invhecha'));}
      // filtros en el panel: categoría y «solo con datos que faltan»; chips; «Limpiar filtros»
      bfi.click();await hasta(()=>!pfi.hidden);
      ok('C4: los filtros de siempre, en el panel, con nombre y de 44 px',['inv-g','inv-u'].every(id=>{const e=document.getElementById(id);return vis(e)&&!!e.getAttribute('aria-label')&&e.getBoundingClientRect().height>=44;})&&['inv-p','inv-f'].every(id=>document.getElementById(id).closest('label').getBoundingClientRect().height>=44));
      tecla(document.activeElement,'Escape');await hasta(()=>pfi.hidden);
      const g=document.getElementById('inv-g');g.value='ad-mar';dis(g);await hasta(()=>INV_RES.length<INV_ALL.length);
      ok('C4: el filtro de categoría deja una sola tabla; «Filtros · 1» y su chip',INV_RES.length===6&&INV_RES.every(f=>f.g==='ad-mar')&&aqa('#inv-body .invh').length===1&&aq('[data-gkfn]').textContent===' · 1'&&aqa('[data-gkchips] .gk-chip').length===1);
      aq('[data-gklimpia]').click();await hasta(()=>INV_RES.length===INV_ALL.length);
      ok('C4: «Limpiar filtros» lo deja como al principio',g.value===''&&aq('[data-gkfn]').textContent===''&&aq('[data-gkchips]').hidden);
      // la cinta filtra (también lo que copia «Copiar tabla»)
      const c=ac()[2],l=c.dataset.gkletra;c.click();await hasta(()=>asel()===c);
      ok('C4: una cinta filtra por su letra (y lo que se copia)',INV_RES.length>0&&INV_RES.every(f=>gkIni(LIBROS_CM.armas,f)===l)&&invFiltradas().length===INV_RES.length&&aq('[data-gkcuenta]').textContent.endsWith('letra '+l));
      c.focus();tecla(c,'Home');await hasta(()=>asel()===ac()[0]);
      // búsqueda por propiedad o maestría, al teclear
      const qi=document.getElementById('inv-q');qi.value='derribar';qi.dispatchEvent(new Event('input',{bubbles:true}));
      ok('C4: buscar por maestría',await hasta(()=>INV_RES.length>0&&INV_RES.length<INV_ALL.length)&&INV_RES.every(f=>f.mae==='Derribar'));
      qi.value='';qi.dispatchEvent(new Event('input',{bubbles:true}));await hasta(()=>INV_RES.length===INV_ALL.length);
      // abrir una entrada: la ficha del arma en Objetos, con su franja y sus acciones
      const i0=INV_RES.findIndex(f=>f.n==='Espada larga'),f0=af()[i0];f0.click();
      ok('C4: la fila abre el arma en el libro y con su ruta',await hasta(()=>location.hash===fichaHref('armas','Espada larga')&&(aq('#gk-ent-armas .sb h3')||{}).textContent==='Espada larga')&&curView()==='armas'&&f0.getAttribute('aria-current')==='true'&&aq('[data-gkpager]').textContent==='entrada '+(i0+1)+' de '+INV_RES.length);
      {const dd=[...aqa('#gk-ent-armas .objdatos .objdato')].map(d=>d.querySelector('dt').textContent+'|'+d.querySelector('dd').textContent),t=aq('#gk-ent-armas .objdatos'),tops=new Set([...t.children].map(e=>Math.round(e.getBoundingClientRect().top)));
       ok('C4: tira de datos: daño, propiedades, maestría, peso y valor en una franja de 2 filas como mucho, sin repetirlos en el texto',dd.join()==='Daño|1d8 cortante,Propiedades|Versátil (1d10),Maestría|Debilitar,Peso|1,5 kg,Valor|15 po'&&tops.size<=2&&!/Daño:|Maestría:/.test(aq('#gk-ent-armas .cmbody').textContent));}
      {const r=barra();ok('C4: acciones en una fila con icono y texto, 44 px: «Dar a…» y «Clonar y editar»',r.fila&&r.alto&&r.texto&&!!aq('.gk-acciones [data-act="itclone"][data-ty="objetos"]')&&!!aq('.gk-acciones a[href="#jugadores"]'));}
      const h1=location.hash;aq('[data-gkmv="1"]').click();await hasta(()=>location.hash!==h1);
      ok('C4: › pasa a la siguiente arma del índice',location.hash===fichaHref('armas',INV_RES[i0+1].n));
      history.back();
      ok('C4: Atrás vuelve a la anterior y cm-last recuerda la Armería',await hasta(()=>location.hash===h1&&(aq('#gk-ent-armas .sb h3')||{}).textContent==='Espada larga')&&Store.get('cm-last')==='armas');
      // «Cambiar de libro»: la Armería marcada; a Objetos y de vuelta
      await ir('#compendio/armas',()=>!!aq('#gk-ent-armas .gk-portadilla'));
      const bl=aq('[data-gklibros]'),ml=aq('#gk-libros-armas');bl.click();await hasta(()=>!ml.hidden);
      ok('C4: «Cambiar de libro» abre su lista con Armas marcado',document.activeElement===ml.querySelector('a[aria-current="page"][href="#compendio/armas"]'));
      ml.querySelector('a[href="#compendio/objetos"]').click();await hasta(()=>curView()==='compendio'&&L().dataset.gklibro==='objetos');
      await ir('#compendio/armas',()=>vis(LA())&&af().length>0);
      ok('C4: de vuelta a la Armería, con la cinta en «Todo» y la lista entera',curView()==='armas'&&asel()===ac()[0]&&INV_RES.length===INV_ALL.length&&ml.hidden);
      throw 'fin';
    }
    if(/bestiario/.test(location.search)){
      // ---- Bestiario (C3, máster, 1440×900): la carcasa alrededor de #view-criaturas
      await ir('#criaturas',()=>vis(LB())&&bf().length>0);
      ok('C3: el alias #criaturas abre el Bestiario en su vista',curView()==='criaturas'&&LB().dataset.gklibro==='criaturas'&&bq('.gk-titulo').textContent==='Bestiario'&&bq('[data-gklomo]').textContent==='Bestiario'&&!!bq('.gk-emblema svg'));
      ok('C3: cabecera en una línea: «Compendio ›» y «Bestiario»; «Cambiar de libro» con su nombre; sin «A–Z» en escritorio',cab1()&&bq('.gk-cab .gk-rotulo').textContent==='Compendio ›'&&bq('.gk-titulo').title==='Bestiario'&&bq('[data-gklibros]').title==='Cambiar de libro'&&!vis(bq('[data-gkaz]')));
      ok('C3: sin título ni barra de apartados encima (siguen en el DOM)',!vis(bq('.cmtabs'))&&bq('[data-cmnav]').querySelectorAll('a[href^="#compendio/"]').length===CTABS.length&&bq('.vhead').getBoundingClientRect().height<=1);
      const bfi=bq('[data-gkfiltros]'),pfi=bq('#gk-filtros-criaturas'),fila1=s=>bq(s).getBoundingClientRect().top;
      ok('C3: una fila con la búsqueda, «Filtros» y «+ Nueva criatura» (solo «+», con su nombre); el panel plegado',pfi.hidden&&bfi.getAttribute('aria-expanded')==='false'&&!vis(document.getElementById('vc-cr'))
        &&Math.abs(fila1('#vc-q')-fila1('[data-gkfiltros]'))<=2&&Math.abs(fila1('#vc-q')-fila1('[data-act="newtpl"]'))<=2&&bq('[data-act="newtpl"]').title==='+ Nueva criatura'&&document.getElementById('vc-q').placeholder===LIBROS_CM.criaturas.busca);
      ok('C3: cuenta «N de M criaturas» y todas las filas (sin tope, como antes), con cabeceras de letra',bq('[data-gkcuenta]').textContent===VC_RES.length+' de '+allBest().length+' criaturas'&&VC_RES.length===allBest().length&&bf().length===VC_RES.length&&bqa('#vc-list tr.gk-grupo').length>=2);
      ok('C3: la lista ocupa al menos el 60 % de la página izquierda',ratio()>=.6);
      ok('C3: sin entrada, la portadilla del Bestiario y sin paginador',!!bq('#gk-ent-criaturas .gk-portadilla')&&bq('.gk-portit').textContent==='Bestiario'&&bq('[data-gkpie]').hidden);
      const ini=[...new Set(allBest().map(m=>gkIni(LIBROS_CM.criaturas,m)))];
      ok('C3: una cinta «Todo» más una por inicial real, pestañas del índice',bc().length===ini.length+1&&bsel()===bc()[0]&&bc().every(c=>c.getAttribute('role')==='tab'&&c.getAttribute('aria-controls')==='gk-indice-criaturas')&&bc().filter(c=>c.tabIndex===0).length===1);
      {const r=bf()[0],ch=[...r.querySelectorAll('td[data-gkver]')];
       ok('C3: cada fila con sus chips de tipo y VD (con la sigla delante)',ch.length===2&&ch.every(vis)&&ch[1].dataset.l==='VD'&&/VD/.test(getComputedStyle(ch[1],'::before').content));}
      // filtros de siempre, en el panel
      bfi.click();await hasta(()=>!pfi.hidden);
      ok('C3: los filtros de siempre, en el panel abierto, con nombre y de 44 px',bfi.getAttribute('aria-expanded')==='true'&&['vc-src','vc-cr','vc-ty','vc-sort'].every(id=>{const e=document.getElementById(id);return vis(e)&&!!e.getAttribute('aria-label')&&e.getBoundingClientRect().height>=44;}));
      tecla(document.activeElement,'Escape');await hasta(()=>pfi.hidden);
      ok('C3: Escape cierra el panel y el foco vuelve a «Filtros»',pfi.hidden&&document.activeElement===bfi);
      const cr=document.getElementById('vc-cr'),ty=document.getElementById('vc-ty'),src=document.getElementById('vc-src'),so=document.getElementById('vc-sort'),dis=e=>e.dispatchEvent(new Event('input',{bubbles:true}));
      cr.value='2-4';dis(cr);await hasta(()=>VC_RES.length<allBest().length);
      ok('C3: filtro de VD',VC_RES.length>0&&VC_RES.every(m=>crNum(m.cr)>=2&&crNum(m.cr)<5)&&bq('[data-gkcuenta]').textContent.startsWith(VC_RES.length+' de '));
      const kt=VC_RES[0].ty;ty.value=kt;dis(ty);await hasta(()=>VC_RES.every(m=>m.ty===kt));
      ok('C3: y de tipo; «Filtros · 2» y un chip por filtro',VC_RES.length>0&&VC_RES.every(m=>m.ty===kt&&crNum(m.cr)>=2)&&bq('[data-gkfn]').textContent===' · 2'&&bqa('[data-gkchips] .gk-chip').length===2);
      bq('[data-gkquita="vc-cr"]').click();await hasta(()=>cr.value==='');
      ok('C3: la × del chip quita solo ese filtro',cr.value===''&&ty.value===kt&&VC_RES.every(m=>m.ty===kt)&&bq('[data-gkfn]').textContent===' · 1');
      src.value='mod';dis(src);await hasta(()=>bq('[data-gkfn]').textContent===' · 2');
      ok('C3: origen «Módulos»',VC_RES.length>0&&VC_RES.every(m=>!!m._mk&&m.ty===kt));
      bq('[data-gklimpia]').click();await hasta(()=>VC_RES.length===allBest().length);
      ok('C3: «Limpiar filtros» lo deja como al principio',ty.value===''&&src.value===''&&cr.value===''&&bq('[data-gkfn]').textContent===''&&bq('[data-gkchips]').hidden);
      so.value='cr';dis(so);await hasta(()=>VC_RES.every((m,i)=>!i||crNum(VC_RES[i-1].cr)<=crNum(m.cr)));
      ok('C3: ordenar por VD reordena, agrupa por VD y no cuenta como filtro',bqa('#vc-list tr.gk-grupo').every(t=>/^VD /.test(t.textContent))&&bq('[data-gkfn]').textContent==='');
      so.value='ac';dis(so);await hasta(()=>VC_RES.every((m,i)=>!i||(VC_RES[i-1].ac??-1)>=(m.ac??-1)));
      ok('C3: ordenar por CA: sin cabeceras y con el chip de CA',!bqa('#vc-list tr.gk-grupo').length&&vis(bf()[0].querySelector('td[data-l="CA"][data-gkver]')));
      document.querySelector('#vc-list [data-csort="hp"]').click();await hasta(()=>so.value==='hp');
      ok('C3: las cabeceras de columna (data-csort) siguen ordenando',so.value==='hp'&&VC_RES.every((m,i)=>!i||(VC_RES[i-1].hp??-1)>=(m.hp??-1)));
      so.value='name';dis(so);await hasta(()=>bqa('#vc-list tr.gk-grupo').length>=2);
      const c=bc()[2],l=c.dataset.gkletra;c.click();await hasta(()=>bsel()===c);
      ok('C3: una cinta filtra por su letra',VC_RES.length>0&&VC_RES.every(m=>gkIni(LIBROS_CM.criaturas,m)===l)&&bq('#gk-indice-criaturas').getAttribute('aria-labelledby')===c.id&&bq('[data-gkcuenta]').textContent.endsWith('letra '+l));
      c.focus();tecla(c,'Home');await hasta(()=>bsel()===bc()[0]);
      ok('C3: Inicio vuelve a «Todo»',VC_RES.length===allBest().length);
      // búsqueda con respiro (nombre, inglés o tipo)
      const qi=document.getElementById('vc-q'),antes=bf().length;qi.value='goblin';dis(qi);
      ok('C3: al teclear no se filtra en el acto',bf().length===antes);
      ok('C3: a los 150 ms sí, también en inglés',await hasta(()=>bf().length>=1&&bf().length<antes)&&VC_RES.slice(0,VC_RES.length-GK.ntxt).every(m=>/goblin/i.test([m.n,m.en,m.ty,tr(TYPE,m.ty)].join(' '))));
      // abrir una entrada: la ficha real, con sus tiradas y «Añadir al combate»
      const f=bf()[0],nom=VC_RES[0].n;f.click();await hasta(()=>location.hash===fichaHref('criaturas',nom)&&!!bq('#gk-ent-criaturas .sb h3'));
      ok('C3: la fila abre la entrada en el libro y con su ruta',curView()==='criaturas'&&bq('#gk-ent-criaturas .sb h3').textContent===nom&&f.getAttribute('aria-current')==='true'&&/^entrada \\d+ de \\d+$/.test(bq('[data-gkpager]').textContent));
      ok('C3: la entrada es la ficha real (crActions + sbHTML)',!!bq('#gk-ent-criaturas .gk-acciones .bactions[data-k]')&&!!bq('#gk-ent-criaturas .sb[data-who] .abil')&&!!bq('#gk-ent-criaturas [data-roll="chk"]')&&!!bq('#gk-ent-criaturas .advsel'));
      // con la página de un solo tamaño (≈478 px a 1440×900) bando, cantidad y los dos botones con texto no caben en una fila: los botones
      // conservan el texto y la barra pasa a dos filas como mucho, sin desborde
      const dosFilas=()=>new Set([...document.querySelectorAll('.vpage:not([hidden]) .gk-acciones :is(.btn,select)')].map(x=>Math.round(x.getBoundingClientRect().top))).size<=2;
      {const r=barra(),ad=bq('.gk-acciones [data-act="badd"]');
       ok('C3: acciones en dos filas como mucho, con icono y texto, 44 px y el nombre de siempre; bando y cantidad con title',dosFilas()&&r.alto&&r.texto&&ad.textContent==='Añadir al combate'&&ad.getAttribute('aria-label')==='Añadir al combate'
         &&bq('.gk-acciones .bv-fac').title==='Bando'&&bq('.gk-acciones .bv-qty').title==='Cantidad'&&bq('.gk-acciones').scrollWidth<=bq('.gk-acciones').clientWidth+1);}
      {const t=bq('#gk-ent-criaturas .sbtira'),ln=k=>t.querySelector('.ln[data-l="'+k+'"]'),top=e=>Math.round(e.getBoundingClientRect().top),fu=ln('Fuente'),sp=fu&&fu.querySelector('span');
       ok('C3: tira de datos: CA, PG, iniciativa y fuente en la misma fila; la fuente en una línea con el nombre completo en title; como mucho 2 filas',!!fu&&vis(fu)&&['CA','PG','Iniciativa'].every(k=>Math.abs(top(ln(k))-top(fu))<=2)
         &&sp.getBoundingClientRect().height<=parseFloat(getComputedStyle(sp).lineHeight)*1.3&&!!fu.title&&new Set([...t.children].map(top)).size<=2);}
      ok('C3: la barra de acciones sigue a la vista al desplazar la entrada',await barraFija());
      {const n0=state.log.length;bq('#gk-ent-criaturas .abil [data-roll="chk"]').click();
       ok('C3: las tiradas de la ficha funcionan',await hasta(()=>state.log.length>n0));}
      {const bar=bq('.gk-acciones .bactions'),n0=state.creatures.length;bar.querySelector('.bv-qty').value='2';bar.querySelector('[data-act="badd"]').click();
       ok('C3: «Añadir al combate» añade las criaturas con su plantilla',await hasta(()=>state.creatures.length===n0+2)&&state.creatures.slice(-2).every(x=>x.tpl===bar.dataset.k));}
      // clonar y editar: se guarda como propia y se abre en el libro, con «Editar» y «Borrar»; borrar la quita y vuelve al índice
      bq('.gk-acciones [data-act="bclone"]').click();await hasta(()=>!document.getElementById('editmodal').hidden);
      ok('C3: «Clonar y editar» abre el editor',!document.getElementById('editmodal').hidden);
      document.getElementById('ed-n').value='Zzprueba bestiario';document.getElementById('editform').requestSubmit();
      // (la búsqueda «goblin» sigue puesta: la copia está en el bestiario aunque no salga en esa lista)
      ok('C3: la copia guardada se abre en el libro y queda en el bestiario como propia',await hasta(()=>location.hash===fichaHref('criaturas','Zzprueba bestiario')&&(bq('#gk-ent-criaturas .sb h3')||{}).textContent==='Zzprueba bestiario')&&allBest().some(m=>m.n==='Zzprueba bestiario'&&m.id)&&document.getElementById('editmodal').hidden);
      {const r=barra();ok('C3: la propia lleva «Editar» y «Borrar» con icono en la barra (dos filas como mucho, sin desborde)',dosFilas()&&r.texto&&bq('.gk-acciones').scrollWidth<=bq('.gk-acciones').clientWidth+1&&!!bq('.gk-acciones [data-act="bedit"] svg.ic')&&!!bq('.gk-acciones [data-act="bdel"][data-confirm] svg.ic'));}
      bq('.gk-acciones [data-act="bdel"]').click();await hasta(()=>!document.getElementById('cpop').hidden);
      document.querySelector('#cpop [data-cp="yes"]').click();
      ok('C3: «Borrar» (con confirmación) la quita y vuelve al índice',await hasta(()=>location.hash==='#compendio/criaturas')&&!allBest().some(m=>m.n==='Zzprueba bestiario')&&!MY.some(m=>m.n==='Zzprueba bestiario'));
      qi.value='';dis(qi);await hasta(()=>VC_RES.length===allBest().length);
      // ‹ ›, Atrás y cm-last
      await ir(fichaHref('criaturas',VC_RES[3].n),()=>!!bq('#gk-ent-criaturas .sb h3'));
      const h1=location.hash;bq('[data-gkmv="1"]').click();await hasta(()=>location.hash!==h1);
      ok('C3: › pasa a la siguiente criatura',location.hash===fichaHref('criaturas',VC_RES[4].n));
      history.back();
      ok('C3: Atrás vuelve a la anterior',await hasta(()=>location.hash===h1&&(bq('#gk-ent-criaturas .sb h3')||{}).textContent===VC_RES[3].n)&&Store.get('cm-last')==='criaturas');
      // modo seguro: sin CA, PG ni estadísticas en el índice y en la entrada
      Store.set('modo-seguro','1');safeApply();await ir('#inicio');await ir(h1,()=>!!bq('#gk-ent-criaturas .sb'));
      ok('C3: modo seguro: la ficha sin estadísticas y el índice sin CA ni PG',await hasta(()=>!!bq('#gk-ent-criaturas .sbsafe'))&&!bq('#gk-ent-criaturas .abil')&&!bq('#vc-list [data-csort="ac"]')&&!bq('#vc-list td[data-l="PG"]'));
      Store.set('modo-seguro','0');safeApply();
      // «Cambiar de libro»: el Bestiario marcado; a Conjuros y de vuelta
      await ir('#compendio/criaturas',()=>!!bq('#gk-ent-criaturas .gk-portadilla'));
      const bl=bq('[data-gklibros]'),ml=bq('#gk-libros-criaturas');bl.click();await hasta(()=>!ml.hidden);
      ok('C3: «Cambiar de libro» abre su lista con Criaturas marcado',document.activeElement===ml.querySelector('a[aria-current="page"][href="#compendio/criaturas"]'));
      ml.querySelector('a[href="#compendio/conjuros"]').click();await hasta(()=>curView()==='conjuros'&&vis(LC()));
      await ir('#compendio/criaturas',()=>vis(LB()));
      ok('C3: de vuelta al Bestiario, con la cinta en «Todo» y la lista entera',curView()==='criaturas'&&bsel()===bc()[0]&&VC_RES.length===allBest().length&&ml.hidden);
      // jugador: entra en el Bestiario, sin VD, CA ni PG en el índice, y la entrada sale censurada (sin estadísticas ni acciones)
      Store.campaigns.setRol(Store.campaigns.active(),'jugador');navRev();
      await ir('#inicio');await ir('#compendio/criaturas',()=>curView()==='criaturas'&&bf().length>0);
      ok('C3: el jugador entra en el Bestiario, sin VD, CA ni PG en el índice',location.hash==='#compendio/criaturas'&&!bq('#vc-list [data-csort="cr"]')&&!bq('#vc-list td[data-l="VD"]')&&!bq('#vc-list td[data-l="PG"]'));
      await ir(h1,()=>!!bq('#gk-ent-criaturas .sb'));
      ok('C3: el jugador ve la criatura censurada',await hasta(()=>!!bq('#gk-ent-criaturas .sbcensura'))&&!!bq('#gk-ent-criaturas .sbcensura h3').textContent&&/Contenido censurado/.test(bq('#gk-ent-criaturas .sbcensura').textContent)&&!bq('#gk-ent-criaturas .abil')&&!bq('#gk-ent-criaturas .bactions'));
      Store.campaigns.setRol(Store.campaigns.active(),'master');navRev();
      // C6: búsqueda por texto completo: las que coinciden por el nombre (o el inglés, o el tipo) primero; las del texto, detrás y separadas
      await ir('#compendio/criaturas',()=>curView()==='criaturas'&&bf().length>0);
      {const qi=document.getElementById('vc-q');qi.value='veneno';dis(qi);await hasta(()=>GK.ntxt>0);
       const R=VC_RES,n=GK.ntxt,k=R.length-n,nom=m=>/veneno/i.test([m.n,m.en,m.ty,tr(TYPE,m.ty)].join(' ')),sp=bq('#vc-list tr.gk-sep');
       ok('C6 Bestiario: nombre primero, «También en el texto» y luego el texto',k>0&&n>0&&R.slice(0,k).every(nom)&&R.slice(k).every(m=>!nom(m))&&!!sp&&sp.nextElementSibling&&(sp.nextElementSibling.matches('tr.gk-grupo')?+sp.nextElementSibling.nextElementSibling.dataset.i:+sp.nextElementSibling.dataset.i)===k);
       qi.value='';dis(qi);await hasta(()=>!GK.ntxt);}
      throw 'fin';
    }
    if(/conjuros/.test(location.search)){
      // ---- Libro de conjuros (C2, máster, 1440×900): la carcasa alrededor de #view-conjuros
      await go('#conjuros');
      ok('C2: el alias #conjuros abre el libro de conjuros en su vista',location.hash==='#conjuros'&&curView()==='conjuros'&&vis(LC())&&LC().dataset.gklibro==='conjuros'&&cq('.gk-titulo').textContent==='Libro de conjuros'&&cq('[data-gklomo]').textContent==='Libro de conjuros'&&!!cq('.gk-emblema svg'));
      ok('C2: cabecera en una sola línea: «Compendio ›» y el título del libro; «Cambiar de libro» con icono y su nombre',cab1()&&vis(cq('.gk-cab .gk-rotulo'))&&cq('.gk-cab .gk-rotulo').textContent==='Compendio ›'&&cq('.gk-titulo').title==='Libro de conjuros'
        &&cq('[data-gklibros]').title==='Cambiar de libro'&&Math.abs(cq('.gk-titulo').getBoundingClientRect().top-cq('[data-gklibros]').getBoundingClientRect().top)<=30&&!vis(cq('[data-gkaz]')));
      ok('C2: sin título ni barra de apartados encima (siguen en el DOM)',!vis(cq('.cmtabs'))&&cq('[data-cmnav]').querySelectorAll('a[href^="#compendio/"]').length===CTABS.length&&cq('.vhead').getBoundingClientRect().height<=1);
      // índice compacto: una fila (búsqueda, «Filtros», «+ Nuevo»), filtros plegados, cuenta en una línea pequeña y la lista con sitio
      const bfi=cq('[data-gkfiltros]'),pfi=cq('#gk-filtros-conjuros');
      ok('C2: una fila con la búsqueda, «Filtros» y «+ Nuevo»; el panel plegado por defecto',pfi.hidden&&bfi.getAttribute('aria-expanded')==='false'&&!vis(document.getElementById('vs-lv'))
        &&(t=>t.every(v=>Math.abs(v-t[0])<=2))(['#vs-q','[data-gkfiltros]','[data-act="itnew"][data-ty="conjuros"]'].map(s=>cq(s).getBoundingClientRect().top)));
      ok('C2: la cuenta en una línea pequeña y «Gestionar módulos» dentro del panel',cq('.gk-estado').getBoundingClientRect().height<=24&&!!pfi.querySelector('.modline a[href="#modulos"]')&&!!pfi.querySelector('#bk-count')&&!vis(cq('.modline')));
      // con la cubierta común (la del catálogo: libroMide) y las cintas en fila, 7 filas enteras con 900 px de alto útil (CDP); la ventana sin
      // interfaz de las pruebas deja unos 810, y con eso caben 5
      ok('C2: la lista ocupa al menos el 60 % de la página izquierda y se ven 7 filas (5 si la ventana es más baja)',ratio()>=.6&&enVista()>=(innerHeight>=880?7:5));
      bfi.click();await wait(150);
      ok('C2: los filtros de siempre, en el panel abierto, con nombre y de 44 px',!pfi.hidden&&bfi.getAttribute('aria-expanded')==='true'&&['vs-q','vs-lv','vs-cls','vs-sch','vs-fu','vs-sort'].every(id=>{const e=document.getElementById(id);return vis(e)&&!!e.getAttribute('aria-label')&&e.getBoundingClientRect().height>=44;})
        &&['vs-conc','vs-rit'].every(id=>{const l=document.getElementById(id).closest('label');return vis(l)&&l.getBoundingClientRect().height>=44;})&&vis(cq('[data-act="itnew"][data-ty="conjuros"]'))&&document.getElementById('vs-q').placeholder===LIBROS_CM.conjuros.busca);
      tecla(document.activeElement,'Escape');await wait(100);
      ok('C2: Escape cierra el panel y el foco vuelve a «Filtros»',pfi.hidden&&bfi.getAttribute('aria-expanded')==='false'&&document.activeElement===bfi);
      const ini=[...new Set(SPELL_LIST.map(s=>gkIni(LIBROS_CM.conjuros,s)))];
      ok('C2: una cinta «Todo» más una por inicial real, pestañas del índice',cc().length===ini.length+1&&csel()===cc()[0]&&cc().every(c=>c.getAttribute('role')==='tab'&&c.getAttribute('aria-controls')==='gk-indice-conjuros')&&cc().filter(c=>c.tabIndex===0).length===1);
      ok('C2: cuenta «N de M conjuros»',cq('[data-gkcuenta]').textContent===VS_RES.length+' de '+SPELL_LIST.length+' conjuros');
      ok('C2: índice con el tope de 400 filas y cabeceras de letra',cf().length===Math.min(400,VS_RES.length)&&cqa('#vs-list tr.gk-grupo').length>=2&&(VS_RES.length<=400||/Mostrando 400 de/.test(cq('#vs-list').textContent)));
      ok('C2: sin entrada, la portadilla y sin paginador',!!cq('#gk-ent-conjuros .gk-portadilla')&&cq('[data-gkpie]').hidden);
      quietas();
      ok('C2: cintas en vertical si caben, sin montarse',LC().hasAttribute('data-gkfila')===(cc().length*26>cq('.gk-pliego').getBoundingClientRect().height-24)&&sinMontar(cc));
      {const i=VS_RES.findIndex(s=>s.conc),r=cf()[i];
       ok('C2: cada fila con chips de nivel y escuela y la marca C con su nombre',!!r&&r.querySelectorAll('td[data-gkver]').length===2&&vis(r.querySelector('td[data-gkver]'))&&r.querySelector('.gk-crm .sr-only').textContent==='Concentración');}
      // filtros: los mismos controles y criterios de siempre
      const lv=document.getElementById('vs-lv'),co=document.getElementById('vs-conc'),dis=e=>e.dispatchEvent(new Event('input',{bubbles:true}));
      lv.value='3';dis(lv);await wait(200);
      ok('C2: filtro de nivel',VS_RES.length>0&&VS_RES.every(s=>s.lv===3)&&cq('[data-gkcuenta]').textContent.startsWith(VS_RES.length+' de '));
      co.checked=true;dis(co);await wait(200);
      ok('C2: y de concentración',VS_RES.length>0&&VS_RES.every(s=>s.lv===3&&s.conc));
      ok('C2: «Filtros · 2» y un chip por filtro activo',cq('[data-gkfn]').textContent===' · 2'&&bfi.getAttribute('aria-label')==='Filtros: 2 activos'&&!cq('[data-gkchips]').hidden&&cqa('[data-gkchips] .gk-chip').length===2);
      cq('[data-gkquita="vs-conc"]').click();await wait(200);
      ok('C2: la × del chip quita solo ese filtro',!co.checked&&lv.value==='3'&&VS_RES.every(s=>s.lv===3)&&VS_RES.some(s=>!s.conc)&&cq('[data-gkfn]').textContent===' · 1');
      cq('[data-gklimpia]').click();await wait(200);
      ok('C2: «Limpiar filtros» lo deja como al principio',lv.value===''&&!co.checked&&VS_RES.length===SPELL_LIST.length&&cq('[data-gkfn]').textContent===''&&cq('[data-gkchips]').hidden);
      {const sc=document.getElementById('vs-sch'),ks=[...sc.options].find(o=>o.value)?.value,ri=document.getElementById('vs-rit'),fu=document.getElementById('vs-fu'),kf=[...fu.options].find(o=>o.value)?.value;
       sc.value=ks;dis(sc);await wait(150);const a=!!ks&&VS_RES.length>0&&VS_RES.every(s=>s.sch===ks);
       ri.checked=true;dis(ri);await wait(150);const b=VS_RES.every(s=>s.rit&&s.sch===ks);
       sc.value='';dis(sc);fu.value=kf;dis(fu);await wait(150);const c=!!kf&&VS_RES.length>0&&VS_RES.every(s=>s.rit&&'b:'+(s.book||'Libro')===kf)&&cq('[data-gkfn]').textContent===' · 2';
       cq('[data-gklimpia]').click();await wait(150);
       ok('C2: escuela, ritual y fuente filtran como siempre; «Limpiar» lo quita todo',a&&b&&c&&sc.value===''&&!ri.checked&&fu.value===''&&VS_RES.length===SPELL_LIST.length);}
      {const so=document.getElementById('vs-sort');so.value='lv';dis(so);await wait(150);
       const o=VS_RES.every((s,i)=>!i||VS_RES[i-1].lv<=s.lv)&&cq('[data-gkfn]').textContent==='';so.value='name';dis(so);await wait(150);
       ok('C2: el orden reordena la lista y no cuenta como filtro',o);}
      const c=cc()[2],l=c.dataset.gkletra;c.click();await wait(200);
      ok('C2: una cinta filtra por su letra',csel()===c&&VS_RES.length>0&&VS_RES.every(s=>gkIni(LIBROS_CM.conjuros,s)===l)&&cq('#gk-indice-conjuros').getAttribute('aria-labelledby')===c.id&&cq('[data-gkcuenta]').textContent.endsWith('letra '+l));
      c.focus();tecla(c,'Home');await wait(200);
      ok('C2: Inicio vuelve a «Todo»',csel()===cc()[0]&&VS_RES.length===SPELL_LIST.length);
      // búsqueda con respiro, también por el nombre en inglés
      const qi=document.getElementById('vs-q'),antes=cf().length;qi.value='fireball';dis(qi);
      ok('C2: al teclear no se filtra en el acto',cf().length===antes);
      await wait(400);
      ok('C2: a los 150 ms sí, también en inglés',cf().length>=1&&cf().length<antes&&VS_RES.slice(0,VS_RES.length-GK.ntxt).every(s=>/fireball/i.test(s.n+' '+s.en)));
      // abrir una entrada: la ficha real en la página derecha
      const f=cf()[0],nom=VS_RES[0].n;f.click();await wait(1000);
      ok('C2: la fila abre la entrada en el libro y con su ruta',location.hash===fichaHref('conjuros',nom)&&curView()==='conjuros'&&cq('#gk-ent-conjuros .sb h3').textContent===nom&&f.getAttribute('aria-current')==='true');
      ok('C2: la entrada es la ficha real (barras, tira de datos y descripción)',!!cq('#gk-ent-conjuros .sb[data-who]')&&!!cq('#gk-ent-conjuros [data-act="itclone"][data-ty="conjuros"]')&&!!cq('#gk-ent-conjuros .spmeta')&&!!cq('#gk-ent-conjuros .spdesc')&&!vis(cq('.cmtabs')));
      {const r=barra(),cl=cq('.gk-acciones [data-act="itclone"][data-ty="conjuros"]');
       ok('C2: acciones en una sola fila arriba de la página, con icono y texto, 44 px y el nombre de siempre',r.fila&&r.alto&&r.texto&&!!cl&&cl.textContent==='Clonar y editar'&&cl.getAttribute('aria-label')==='Clonar y editar');}
      {const d=datos();ok('C2: tira de datos en 2 filas como mucho; la fuente en una línea, en la fila de los componentes y con el nombre completo en title',d.filas<=2&&d.una&&d.misma&&d.title);}
      ok('C2: la barra de acciones sigue a la vista al desplazar la entrada',await barraFija());
      qi.value='';dis(qi);await wait(400);
      const h1=location.hash;scrollTo(0,200);await wait(100);const y=scrollY;
      cq('[data-gkmv="1"]').click();await wait(1000);
      ok('C2: › pasa a la siguiente entrada sin mover la página',location.hash!==h1&&location.hash.startsWith('#compendio/conjuros/')&&/^entrada \\d+ de \\d+$/.test(cq('[data-gkpager]').textContent)&&Math.abs(scrollY-y)<=1);
      history.back();await wait(1000);
      ok('C2: Atrás vuelve a la entrada anterior',location.hash===h1&&cq('#gk-ent-conjuros .sb h3').textContent===nom);
      ok('C2: cm-last recuerda el libro',Store.get('cm-last')==='conjuros');
      // «Cambiar de libro»: su desplegable, ida y vuelta a otro libro
      const bl=cq('[data-gklibros]'),ml=cq('#gk-libros-conjuros');bl.click();await wait(200);
      ok('C2: «Cambiar de libro» abre su lista con Conjuros marcado',!ml.hidden&&bl.getAttribute('aria-expanded')==='true'&&document.activeElement===ml.querySelector('a[aria-current="page"][href="#compendio/conjuros"]'));
      tecla(document.activeElement,'Escape');await wait(100);
      ok('C2: Escape lo cierra y el foco vuelve al botón',ml.hidden&&document.activeElement===bl);
      cc()[3].click();await wait(200);bl.click();await wait(100);ml.querySelector('a[href="#compendio/reglas"]').click();await wait(900);
      ok('C2: a Reglas: su libro, con la cinta en «Todo»',curView()==='compendio'&&L().dataset.gklibro==='reglas'&&ml.hidden&&sel()===cintas()[0]&&CM_RES.length===CM_ALL.length);
      await go('#compendio/conjuros');
      ok('C2: y de vuelta a Conjuros, también en «Todo» y con la lista entera',curView()==='conjuros'&&csel()===cc()[0]&&VS_RES.length===SPELL_LIST.length);
      // jugador: entra en Conjuros (en Tablas no: va a Conjuros) y filtra por clase como siempre
      Store.campaigns.setRol(Store.campaigns.active(),'jugador');navRev();
      await go('#compendio/tablas');
      ok('C2: el jugador va al libro de conjuros',location.hash==='#compendio/conjuros'&&vis(LC()));
      {const cl=document.getElementById('vs-cls'),k=[...cl.options].find(o=>o.value)?.value;cl.value=k;dis(cl);await wait(200);
       ok('C2: el jugador filtra por clase',!!k&&VS_RES.length>0&&VS_RES.every(s=>s.cls.includes(k)));cl.value='';dis(cl);}
      Store.campaigns.setRol(Store.campaigns.active(),'master');navRev();
      // C6: búsqueda por texto completo: «Bola de fuego» y los demás con «fuego» en el nombre primero; detrás, separados, los que lo dicen en su texto
      await go('#compendio/conjuros');
      {const qi=document.getElementById('vs-q');qi.value='fuego';dis(qi);await hasta(()=>GK.ntxt>0);
       const R=VS_RES,n=GK.ntxt,k=R.length-n,sp=cq('#vs-list tr.gk-sep');
       ok('C6 conjuros: nombre primero, «También en el texto» y luego el texto; la cuenta lo dice',k>0&&n>0&&R.slice(0,k).every(s=>/fuego/i.test(s.n+' '+s.en))&&R.slice(k).every(s=>!/fuego/i.test(s.n+' '+s.en))
         &&!!sp&&/^También en el texto/.test(sp.textContent)&&/solo en el texto/.test(cq('[data-gkcuenta]').textContent));
       qi.value='fireball';dis(qi);await hasta(()=>VS_RES.length>0&&/fireball/i.test(VS_RES[0].en||''));
       ok('C6 conjuros: por el nombre en inglés, el conjuro primero (no en la parte del texto)',VS_RES.length>0&&/fireball/i.test(VS_RES[0].en)&&VS_RES.indexOf(VS_RES[0])<VS_RES.length-GK.ntxt&&!!cq('#vs-list tr.sprow .ven'));
       qi.value='';dis(qi);await hasta(()=>VS_RES.length===SPELL_LIST.length);}
      throw 'fin';
    }
    if(/ventana/.test(location.search)){
      await go('#compendio/reglas');gkCintasEncaja();quietas();
      // en fila el pliego baja GK_FILA px: para decidir se cuenta el alto que tendría en vertical
      const n=cintas().length,h=q('.gk-pliego').getBoundingClientRect().height+(L().hasAttribute('data-gkfila')?GK_FILA:0);
      ok('ventana baja: cintas en vertical solo si caben',L().hasAttribute('data-gkfila')===(n*26>h-24));
      ok('ventana baja: las cintas no se montan',sinMontar());
      ok('ventana baja: orientación accesible acorde',q('[data-gkcintas]').getAttribute('aria-orientation')===(L().hasAttribute('data-gkfila')?'horizontal':'vertical'));
      ok('ventana baja: sin desborde lateral',document.documentElement.scrollWidth<=innerWidth+1);
      ok('ventana baja: cabecera en una línea y la lista ocupa al menos el 60 % de la página izquierda',cab1()&&ratio()>=.6);
      // C6: el libro cabe en 1024×768 (con el libro arriba del todo, el pie de la cubierta queda dentro de la ventana) en varios libros
      {const mal=[];for(const h of ['#compendio/reglas','#compendio/objetos','#compendio/conjuros','#compendio/criaturas','#referencia']){await go(h);scrollTo(0,0);await wait(100);
         const Lb=document.querySelector('.vpage:not([hidden]) .gk-libro'),b=Lb.querySelector('.gk-cuero').getBoundingClientRect().bottom,p=Lb.querySelector('.gk-pliego').getBoundingClientRect().height;
         if(b>innerHeight+.5||p<400)mal.push(h+': pie '+Math.round(b)+' de '+innerHeight+', pliego '+Math.round(p));}
       ok('C6 ventana baja: el libro cabe en la ventana de '+innerHeight+' px (pie dentro, pliego ≥ 400 px)'+(mal.length?' ('+mal.join('; ')+')':''),!mal.length);}
      await go('#compendio/reglas');
      await go(fichaHref('conjuros',SPELL_LIST[0].n));
      // la cubierta común (libroMide) deja la página derecha más estrecha a 1024 px: con 4 columnas (página de 400 px o más), 2 filas y la
      // fuente en la fila de los componentes; con 3, como dice el CSS, la fuente ocupa sola la última fila, en una línea
      {const d=datos(),m=L0().querySelector('.gk-der .spmeta'),cols=m?getComputedStyle(m).gridTemplateColumns.split(' ').length:0,
         fu=m&&m.querySelector('[data-sp="fu"]'),solaAlFinal=!!fu&&[...m.children].every(s=>s===fu||s.getBoundingClientRect().top<fu.getBoundingClientRect().top-2);
       ok('ventana baja: tira de datos del conjuro en 2 filas (3 si la página es estrecha, con la fuente sola al final), con la fuente en una línea',
         cols>=4?d.filas<=2&&d.una&&d.misma:cols===3&&d.filas<=3&&d.una&&solaAlFinal);}
      {const r=barra();ok('ventana baja: acciones en una fila y, con la página derecha estrecha, solo el icono (con aria-label y title)',r.fila&&r.alto&&r.solo);}
      ok('ventana baja: la barra de acciones sigue a la vista al desplazar',await barraFija());
      // Bestiario (C3) en ventana baja: tira de la criatura y barra de acciones (con bando y cantidad) en una fila, solo icono
      await ir(fichaHref('criaturas',allBest()[0].n),()=>curView()==='criaturas'&&!!B().querySelector('#gk-ent-criaturas .sbtira'));
      {const t=bq('#gk-ent-criaturas .sbtira'),ln=k=>t.querySelector('.ln[data-l="'+k+'"]'),top=e=>Math.round(e.getBoundingClientRect().top),fu=ln('Fuente');
       // la fuente va en la fila de CA, PG e iniciativa si cabe; si la página es estrecha (cubierta común a 1024 px), baja entera a la siguiente
       const cs=getComputedStyle(t),hueco=t.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),
         pide=['CA','PG','Iniciativa','Fuente'].reduce((s,k)=>s+ln(k).getBoundingClientRect().width,0)+3*parseFloat(cs.columnGap),
         una=!!fu&&fu.getBoundingClientRect().height<=parseFloat(cs.lineHeight)*1.3;
       ok('ventana baja C3: CA, PG e iniciativa en la misma fila y la fuente con ellas si cabe (si no, entera en la siguiente)',!!fu&&vis(fu)&&una&&['PG','Iniciativa'].every(k=>Math.abs(top(ln(k))-top(ln('CA')))<=2)
         &&(pide>hueco+1||Math.abs(top(ln('CA'))-top(fu))<=2));}
      {const r=barra(),a=bq('.gk-acciones');ok('ventana baja C3: acciones en una fila, solo el icono, 44 px y sin desborde',r.fila&&r.alto&&r.solo&&a.scrollWidth<=a.clientWidth+1);}
      ok('ventana baja C3: la barra de acciones sigue a la vista al desplazar',await barraFija());
      // Armería (C4) en ventana baja: índice entero en su página, sin desborde; la entrada con su tira y sus acciones en una fila
      await ir('#compendio/armas',()=>curView()==='armas'&&document.querySelectorAll('#inv-body tr.sprow').length>0);
      {const A=document.getElementById('view-armas');gkCintasEncaja();quietas();
       ok('ventana baja C4: cabecera en una línea, cintas sin montarse y sin desborde lateral',cab1()&&sinMontar(()=>[...A.querySelectorAll('.gk-cinta')])&&document.documentElement.scrollWidth<=innerWidth+1);}
      await ir(fichaHref('armas','Ballesta pesada'),()=>!!document.querySelector('#gk-ent-armas .objdatos'));
      {const r=barra(),a=document.querySelector('#view-armas .gk-acciones');ok('ventana baja C4: acciones en una fila, 44 px y sin desborde',r.fila&&r.alto&&a.scrollWidth<=a.clientWidth+1);}
      throw 'fin';
    }
    // ---- Reglas (máster, 1440×900)
    await go('#compendio/reglas');
    ok('Reglas es un libro visible con su nombre, su lomo y su emblema',vis(L())&&L().dataset.gklibro==='reglas'&&q('.gk-titulo').textContent==='Libro de reglas'&&q('[data-gklomo]').textContent==='Libro de reglas'&&!!q('.gk-emblema svg'));
    ok('el buscador lleva el ejemplo del libro',document.getElementById('cm-q').placeholder===LIBROS_CM.reglas.busca);
    const ini=[...new Set(CM_ALL.map(x=>gkIni(LIBROS_CM.reglas,x)))];
    ok('una cinta «Todo» más una por inicial real',cintas().length===ini.length+1&&cintas()[0].textContent==='Todo'&&sel()===cintas()[0]);
    ok('las cintas son pestañas con una sola tabulable',cintas().every(c=>c.getAttribute('role')==='tab'&&c.getAttribute('aria-controls')==='gk-indice')&&cintas().filter(c=>c.tabIndex===0).length===1);
    ok('cuenta «N de M reglas»',new RegExp('^'+CM_RES.length+' de '+CM_ALL.length+' reglas$').test(cuenta()));
    ok('el índice son las filas de siempre, con cabeceras de letra',filas().length===Math.min(500,CM_RES.length)&&qa('#cm-list tr.gk-grupo').length>=2);
    ok('sin entrada, la página derecha es la portadilla y no hay paginador',!!q('#gk-ent .gk-portadilla')&&q('[data-gkpie]').hidden);
    quietas();
    ok('en escritorio las cintas van en vertical si caben y no se montan',L().hasAttribute('data-gkfila')===(cintas().length*26>q('.gk-pliego').getBoundingClientRect().height-24)&&sinMontar());
    // cintas: filtrar por letra, teclado (flechas, Inicio y Fin)
    const c=cintas()[2],l=c.dataset.gkletra;c.click();await wait(200);
    ok('una cinta filtra el índice por su letra',sel()===c&&filas().length>0&&CM_RES.every(x=>gkIni(LIBROS_CM.reglas,x)===l)&&cuenta().endsWith('letra '+l)&&q('#gk-indice').getAttribute('aria-labelledby')===c.id);
    c.focus();tecla(c,'ArrowRight');await wait(200);
    ok('flecha: pasa a la cinta siguiente y la elige',document.activeElement===cintas()[3]&&sel()===cintas()[3]);
    tecla(sel(),'End');await wait(200);
    ok('Fin: la última cinta',sel()===cintas()[cintas().length-1]);
    tecla(sel(),'Home');await wait(200);
    ok('Inicio: «Todo» y vuelve la lista entera',sel()===cintas()[0]&&CM_RES.length===CM_ALL.length);
    // búsqueda con respiro
    const qi=document.getElementById('cm-q'),antes=filas().length;qi.value='ventaja';qi.dispatchEvent(new Event('input',{bubbles:true}));
    ok('al teclear no se filtra en el acto',filas().length===antes);
    await wait(400);
    ok('a los 150 ms sí, por el nombre',filas().length>=1&&filas().length<antes&&filas().some(r=>/Ventaja/.test(r.textContent)));
    // abrir una entrada: la ficha real en la página derecha, la fila marcada, el paginador
    const f=filas().find(r=>/^Ventaja/.test(r.textContent.trim()))||filas()[0],nom=CM_RES[+f.dataset.i].n;f.click();await wait(1000);
    ok('la fila abre la entrada en el mismo libro y con su ruta',location.hash===fichaHref('reglas',nom)&&curView()==='compendio'&&q('#gk-ent .sb h3').textContent===nom);
    ok('la entrada es la ficha de siempre (bOtherView, con su barra)',!!q('#gk-ent .sb[data-who]')&&!!q('#gk-ent [data-act="itclone"]'));
    ok('la fila abierta queda marcada',f.getAttribute('aria-current')==='true');
    ok('el paginador dice qué entrada es',!q('[data-gkpie]').hidden&&/^entrada \\d+ de \\d+$/.test(q('[data-gkpager]').textContent));
    qi.value='';qi.dispatchEvent(new Event('input',{bubbles:true}));await wait(400);
    const h1=location.hash;scrollTo(0,200);await wait(100);const y=scrollY;
    q('[data-gkmv="1"]').click();await wait(1000);
    ok('‹ › cambia de entrada y de hash',location.hash!==h1&&location.hash.startsWith('#compendio/reglas/'));
    ok('dentro del libro la página no salta',Math.abs(scrollY-y)<=1);
    history.back();await wait(1000);
    ok('Atrás vuelve a la entrada anterior',location.hash===h1&&q('#gk-ent .sb h3').textContent===nom);
    ok('cm-last recuerda el libro',Store.get('cm-last')==='reglas');
    // otro libro: su aspecto, la cinta vuelve a «Todo», filtros con nombre
    await go('#compendio/objetos');
    ok('Objetos es el libro del Arsenal (en el lomo y en la cabecera, en una línea)',L().dataset.gklibro==='objetos'&&q('.gk-titulo').textContent===LIBROS_CM.objetos.titulo&&q('[data-gklomo]').textContent===LIBROS_CM.objetos.titulo&&cab1()&&sel()===cintas()[0]);
    ok('los filtros llevan nombre accesible',document.getElementById('cm-f1').getAttribute('aria-label')==='Categoría de objeto'&&document.getElementById('cm-f2').getAttribute('aria-label')==='Rareza');
    ok('el dato breve de la fila es la columna del libro',filas().length>0&&filas()[0].querySelectorAll('td[data-gkver]').length===2);
    // sin título ni barra de apartados encima del libro (siguen en el DOM, ocultos): se cambia de libro desde su cabecera
    {const nav=V().querySelector('[data-cmnav]');ok('en el libro la barra de apartados existe pero no se ve, ni el título',!!nav&&nav.querySelectorAll('a[href^="#compendio/"]').length===CTABS.length&&!vis(nav)&&V().querySelector('.vhead').getBoundingClientRect().height<=1);}
    const bl=q('[data-gklibros]'),ml=q('#gk-libros'),enl=()=>[...ml.querySelectorAll('a')];
    ok('«Cambiar de libro» se ve en la cabecera, cerrado y con 44 px',vis(bl)&&!!bl.closest('.gk-cab')&&bl.getAttribute('aria-expanded')==='false'&&ml.hidden&&bl.getBoundingClientRect().height>=44);
    bl.click();await wait(200);
    ok('abre la lista de apartados (los de ctabs, con recuento; tras ellos Referencia rápida y Homebrew, C5) y la Estantería; el foco va al libro actual',!ml.hidden&&bl.getAttribute('aria-expanded')==='true'
      &&[...ml.querySelectorAll('[data-gklibros-lista] a')].map(a=>a.getAttribute('href')).join()===ctabs().map(t=>'#compendio/'+t[0]).concat(['#referencia','#homebrew']).join()
      &&/^\\d+$/.test(ml.querySelector('a[href="#compendio/objetos"] .gk-menu-n').textContent)&&!!ml.querySelector('a[href="#inicio"]')
      &&document.activeElement===ml.querySelector('a[aria-current="page"][href="#compendio/objetos"]')&&enl().every(a=>a.getBoundingClientRect().height>=44));
    {const i=enl().indexOf(document.activeElement);tecla(document.activeElement,'ArrowDown');ok('flecha abajo pasa al siguiente enlace',document.activeElement===enl()[i+1]);}
    tecla(document.activeElement,'Escape');await wait(100);
    ok('Escape lo cierra y el foco vuelve al botón',ml.hidden&&bl.getAttribute('aria-expanded')==='false'&&document.activeElement===bl);
    bl.click();await wait(100);document.body.click();await wait(100);
    ok('un clic fuera lo cierra',ml.hidden&&bl.getAttribute('aria-expanded')==='false');
    bl.click();await wait(100);ml.querySelector('a[href="#compendio/dotes"]').click();await wait(900);
    ok('elegir un apartado navega a su libro y cierra la lista',location.hash==='#compendio/dotes'&&L().dataset.gklibro==='dotes'&&ml.hidden&&document.activeElement===bl);
    // en cada libro, la cabecera (sin «Compendio ›») dice lo mismo que el título de la portadilla; y «Abrir al azar» abre una de sus entradas
    {const mal=[],azar=[],rnd=Math.random;for(const t of Object.keys(LIBROS_CM).filter(k=>GK_VISTAS.includes(LIBROS_CM[k].vista)&&ctabs().some(x=>x[0]===k))){
       const v=LIBROS_CM[t].vista,Lb=()=>document.querySelector('#view-'+v+' .gk-libro');
       await ir('#compendio/'+t,()=>curView()===v&&!!Lb()&&Lb().dataset.gklibro===t&&!!Lb().querySelector('.gk-portadilla .gk-portit'));
       const cab=(Lb().querySelector('.gk-cab .gk-titulo')||{}).textContent,por=(Lb().querySelector('.gk-portit')||{}).textContent;
       if(!cab||cab!==por||cab!==LIBROS_CM[t].titulo)mal.push(t+': «'+cab+'» / «'+por+'»');
       const az=Lb().querySelector('.gk-portadilla [data-gkazar]'),R0=gkX().res,esp=R0.length?R0[Math.floor(.6*R0.length)]:null;
       if(!az||!esp||az.textContent!=='Abrir al azar'){azar.push(t+': sin botón');continue;}
       Math.random=()=>.6;try{az.click();}finally{Math.random=rnd;}
       if(!await hasta(()=>location.hash===fichaHref(t,esp.n)&&!Lb().querySelector('.gk-portadilla')&&!!Lb().querySelector('.gk-der .sb')))azar.push(t+': no abrió «'+esp.n+'» ('+location.hash+')');}
     ok('cada libro: la cabecera dice el mismo título que la portadilla'+(mal.length?' ('+mal.join('; ')+')':''),!mal.length);
     ok('cada libro: «Abrir al azar» abre la entrada que toca (Math.random fijado)'+(azar.length?' ('+azar.join('; ')+')':''),!azar.length);}
    // «Abrir al azar» elige entre lo que deja el índice filtrado; sin entradas, no sale
    await go('#compendio/reglas');
    {const qi=document.getElementById('cm-q'),dis=()=>qi.dispatchEvent(new Event('input',{bubbles:true}));qi.value='ventaja';dis();await wait(400);
     const R1=CM_RES.slice(),b=q('.gk-portadilla [data-gkazar]'),rnd=Math.random;Math.random=()=>.99;try{b.click();}finally{Math.random=rnd;}
     const a=R1.length>0&&R1.length<CM_ALL.length&&await hasta(()=>location.hash===fichaHref('reglas',R1[R1.length-1].n));
     await go('#compendio/reglas');qi.value='zzzz sin nada';dis();await wait(400);
     ok('«Abrir al azar» respeta la búsqueda y, sin entradas, no sale',a&&!CM_RES.length&&!!q('.gk-portadilla')&&!q('[data-gkazar]'));
     qi.value='';dis();await wait(400);}
    // la entrada de un objeto: peso y valor en la franja, no en el subtítulo ni en la tabla de datos
    await go(fichaHref('objetos','Herramientas de carpintero'));
    {const r=barra(),g=q('#gk-ent .gk-acciones [data-act="itclone"]');ok('objeto: «Dar a…» y «Clonar y editar» en una fila, con icono y texto y 44 px',r.fila&&r.alto&&r.texto&&!!g&&!!q('#gk-ent .gk-acciones a[href="#jugadores"]'));}
    {const e=q('#gk-ent'),dd=[...e.querySelectorAll('.objdatos .objdato')].map(d=>d.querySelector('dt').textContent+'|'+d.querySelector('dd').textContent);
     ok('objeto con peso y valor: franja bajo el subtítulo; ni el valor en el subtítulo ni el peso en la tabla',dd.join()==='Peso|3 kg,Valor|8 po'&&e.querySelector('.sb .sub').nextElementSibling===e.querySelector('.objdatos')
       &&e.querySelector('.sb .sub').textContent==='Objeto · Herramienta · XPHB'&&!/Peso/.test(e.querySelector('.cmbody').textContent)&&e.querySelectorAll('.cmbody .cmtab td').length===1);}
    {const x=CM_ALL.find(x=>{const o=objDatos(x);return o.peso&&!o.valor;});if(x)await go(fichaHref('objetos',x.n));
     ok('objeto con peso y sin valor: la franja solo lleva el peso',!!x&&[...q('#gk-ent').querySelectorAll('.objdatos dt')].map(d=>d.textContent).join()==='Peso');}
    await go('#compendio/clases');
    ok('Clases: tarjetas y la portadilla con «Abrir al azar» (sin nombre de entrada)',qa('#cm-list .clcard').length>0&&q('.gk-primera').textContent==='Abrir al azar'&&!!q('.gk-primera svg.ic'));
    await go('#compendio/rasgos');
    ok('Rasgos: cabeceras por clase',qa('#cm-list tr.gk-grupo').some(t=>t.textContent===CM_RES[0].cls));
    // jugador: lo mismo que hoy
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');navRev();
    await go('#compendio/objetos');
    ok('el jugador ve el libro sin objetos mágicos',vis(L())&&!CM_ALL.some(x=>x.k==='magico'));
    q('[data-gklibros]').click();await wait(200);
    {const hs=[...q('#gk-libros').querySelectorAll('[data-gklibros-lista] a')].map(a=>a.getAttribute('href'));
     ok('el jugador ve Criaturas pero no Tablas en «Cambiar de libro»',hs.length>0&&hs.includes('#compendio/criaturas')&&!hs.includes('#compendio/tablas')&&hs.includes('#compendio/conjuros'));}
    tecla(document.activeElement,'Escape');await wait(100);
    await go('#compendio/tablas');
    ok('el jugador no entra en las tablas',location.hash==='#compendio/conjuros');
    Store.campaigns.setRol(Store.campaigns.active(),'master');navRev();
    // C6: Subclases sin fusionar los módulos por fila (antes, subRasgos por cada fila: ~310 ms con los cinco manuales)
    // compList es del módulo y no se puede espiar: cada fusión (compList) lee md.rasgos una vez por módulo activo, así que se cuentan esas lecturas
    {const ms=activeMods(),hay=ms.map(md=>Object.prototype.hasOwnProperty.call(md,'rasgos'));let n=0,veces=0;
     ms.forEach(md=>{let v=md.rasgos;Object.defineProperty(md,'rasgos',{get(){n++;return v;},set(x){v=x;},configurable:true,enumerable:true});});
     try{await go('#compendio/subclases');n=0;renderCompendio();veces=n/Math.max(1,ms.length);}
     finally{ms.forEach((md,i)=>{const v=md.rasgos;delete md.rasgos;if(hay[i])md.rasgos=v;});}   // vuelve a ser una propiedad normal
     ok('C6 Subclases: el índice fusiona los módulos unas pocas veces (la lista y los recuentos), no una por fila ('+veces+')',ms.length>0&&CM_RES.length>3&&veces<=4&&filas().length>0);}
    // C6: búsqueda por texto completo en un libro del compendio
    await go('#compendio/reglas');
    {const qi=document.getElementById('cm-q');qi.value='ventaja';qi.dispatchEvent(new Event('input',{bubbles:true}));await hasta(()=>GK.ntxt>0);
     const R=CM_RES,n=GK.ntxt,k=R.length-n,sp=q('#cm-list tr.gk-sep');
     ok('C6 Reglas: nombre primero, «También en el texto» y luego el texto, con la cuenta',k>0&&n>0&&R.slice(0,k).every(x=>fold(x.n).includes('ventaja'))&&R.slice(k).every(x=>!fold(x.n).includes('ventaja'))
       &&!!sp&&sp.previousElementSibling&&+sp.previousElementSibling.dataset.i===k-1&&/solo en el texto/.test(cuenta()));
     qi.value='';qi.dispatchEvent(new Event('input',{bubbles:true}));await hasta(()=>!GK.ntxt&&CM_RES.length===CM_ALL.length);}
    await pase();
  }catch(e){if(e!=='fin')(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

// Pasadas: escritorio (1440×900), ventana baja (1024×768; C6: la ventana sin cabeza resta 92 px de alto a --window-size, así que se pide
// 1024×860 para que el área visible mida 768 px de alto, la que tiene que caber el libro) y reducido (500 px: el mínimo fiable de una ventana headless, ya por debajo de 680 px)
const pasada=(nombre,ancho,busca,cuantas)=>testNav(nombre,{skip:!BROWSER&&'no hay Edge ni Chrome',manual:true,timeout:120000},async()=>{
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__libro.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-gk-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,`--window-size=${ancho},${ancho===1024?860:ancho===1440?900:1000}`,'--virtual-time-budget=90000','--dump-dom',`http://127.0.0.1:${port}/__libro.html${busca}`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.equal(R.c.length,cuantas,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
pasada('Libro del compendio: Reglas, cintas, búsqueda (C6: también en el texto), entrada, Atrás, otros libros, «Cambiar de libro», «Abrir al azar», peso y valor, jugador, Subclases y pase de página (libroPasa) en el Libro de conjuros',1440,'',52);
pasada('Libro del compendio: ventana baja (1024×768), el libro cabe (C6), cintas que no se montan, barra de acciones solo icono (también en el Bestiario y la Armería)',1024,'?ventana',14);
pasada('Libro del compendio: versión reducida (sin fila de cintas: «A–Z» con rejilla; índice plegado al abrir una entrada, «Cambiar de libro», también en Conjuros, el Bestiario, la Armería, Tablas, Referencia rápida y Homebrew)',500,'?reducido',41);
pasada('Armería (C4): carcasa, cabecera de una línea, índice compacto con «Copiar tabla», casilla «revisada», filtros, cintas, búsqueda, entrada con su tira de datos, barra de acciones, Atrás y «Cambiar de libro»',1440,'?armeria',21);
pasada('Libro de conjuros (C2): carcasa, cabecera de una línea, índice compacto, cintas, filtros, búsqueda (C6: también en el texto y en inglés), entrada, tira de datos, barra de acciones, Atrás, «Cambiar de libro» y jugador',1440,'?conjuros',41);
pasada('Tablas, Referencia rápida y Homebrew (C5): libros, cabecera de una línea, tokens propios, filtros, cintas, búsqueda (C6: también en el texto), entrada, acciones, «Abrir al azar», «Cambiar de libro» y jugador sin tablas',1440,'?c5',34);
pasada('Bestiario (C3): carcasa, cabecera de una línea, índice compacto, filtros y orden, búsqueda (C6: también en el texto), entrada, tira de datos, tiradas, «Añadir al combate», clonar y borrar, Atrás, modo seguro y jugador',1440,'?bestiario',42);   // el jugador: entra en el Bestiario y ve la criatura censurada (dos comprobaciones)
