// El libro del diario del personaje (D1, prototipos/grimorio-diario.html): vista #view-diario en la ruta #diario/<id>. Índice con plantillas,
// bloques (subir, bajar, quitar con confirmación dentro del libro), marcas (crear, renombrar, recolorear, cambiar glifo, borrar, tope de 12)
// como cintas de marcador del borde izquierdo que filtran el índice (se combinan), la entrada de sesión en dos páginas (hoja del máster | mis
// notas a página completa), acceso del jugador (solo su personaje de campaña) y volver con Esc o «Cerrar el libro». D5: «+ Nueva entrada» es
// un borrador hasta que se cambia algo. Tres pasadas: 1440×900 (7 marcas y luego 12), 1024×768 con 12 marcas (las cintas no se montan ni hacen
// scroll) y 390×844 (fila deslizable de cintas sobre el índice, una página cada vez).
// Además, estático: el CSS del libro cuelga de html[data-estilo~="grimorio-diario"] #view-diario, sin !important, y no se imprime.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, los tests de navegador se saltan.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,PAGE,testNav,ACCESO_JS,read} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

test('el CSS del libro del diario cuelga de su zona, sin !important, en @media screen y no se imprime',()=>{
  // sin la carcasa común de los libros (css/libro-carcasa.css): junta en sus reglas los selectores de todos los libros y cuelga del estilo base (lo mira grimorio-portada-ui)
  const css0=[...PAGE.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n'),carcasa=read('css/libro-carcasa.css');
  assert.ok(css0.includes(carcasa),'la carcasa común está en la página');
  const css=css0.replace(carcasa,'').replace(/\/\*[\s\S]*?\*\//g,'');
  const partes=sel=>{const o=[];let d=0,a='';for(const ch of sel){if(ch==='(')d++;if(ch===')')d--;if(ch===','&&!d){o.push(a);a='';}else a+=ch;}o.push(a);return o.map(x=>x.trim()).filter(Boolean);};
  const reglas=[...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(m=>/\.gd-|#gd-|--gd-|gd-pagina|#view-diario/.test(m[1]+m[2])&&!/^\s*(\d+%|from|to)\s*$/.test(m[1])&&!/@property|@keyframes/.test(m[1])&&!(m[1].trim()==='#view-diario'&&m[2]==='display:none'));   // (la regla de impresión va sin el estilo: lo exige el test de impresión del Grimorio)
  assert.ok(reglas.length>=120,'faltan las reglas del libro ('+reglas.length+')');
  for(const [,sel] of reglas)for(const s of partes(sel))
    assert.match(s,/^html\[data-estilo~="grimorio-diario"\]/,'selector fuera de ámbito: '+s);
  assert.ok(!reglas.some(([,,b])=>/!important/.test(b)),'sin !important');
  assert.ok(reglas.filter(([,s,b])=>/--gd-[a-z]/.test(b)&&/--gd-[\w-]+\s*:/.test(b)).every(([,s])=>partes(s).every(x=>/#view-diario/.test(x))),'los tokens --gd-* solo se definen bajo #view-diario');
  assert.match(css,/@media print\{#view-diario\{display:none\}\}/,'el libro no se imprime');
  // ninguna clase genérica sin prefijo (el libro de campaña y el compendio usan .gc-/.gk-; el diario, .gd-)
  const vista=PAGE.slice(PAGE.indexOf('<section class="vpage" id="view-diario"'),PAGE.indexOf('\n</section>',PAGE.indexOf('<section class="vpage" id="view-diario"')));
  assert.ok(vista.includes('data-gdsolapas')&&vista.includes('data-gdcintas')&&vista.includes('id="gd-izq"')&&vista.includes('id="gd-der"')&&vista.includes('data-gdbloqueo'),'falta el marcado del libro');
  for(const c of ['libro','cuero','pagina','cinta','cintas','pliego','esquina','pager'])assert.ok(!new RegExp('class="(?:[^"]* )?'+c+'(?: [^"]*)?"').test(vista),'clase sin prefijo: .'+c);
  // la zona está en el arranque y en ESTILO_ZONAS
  assert.ok(PAGE.includes("'grimorio-campana','grimorio-diario','mesa-arcana'"),'grimorio-diario en ESTILO_ZONAS');
  assert.ok(PAGE.includes("dataset.estilo='grimorio-ficha grimorio-compendio grimorio-campana grimorio-diario mesa-arcana anillos grimorio-cronica'"),'grimorio-diario en el arranque');
});

// Estático: el pase de página del diario usa libroPasa desde 900 px (cambian las dos páginas; gira #gd-der) y deja la View Transition
// «gd-pasa» de respaldo para lo demás (menos de 900 px); los clones del efecto no cuentan para la paginación del diario
test('el pase de página del diario: libroPasa desde 900 px y la View Transition gd-pasa de respaldo',()=>{
  const f=PAGE.slice(PAGE.indexOf('function gdNav(cambio,dir,foco){'),PAGE.indexOf('const gdMueve='));
  assert.ok(f.length>200,'falta gdNav');
  assert.match(f,/if\(paginaTr\|\|libroPuedePasar\(\)\)\{\n    libroPasa\(\{dir:dir\|\|'forward',cambio:\(\)=>\{hacer\(\);gdEnfoca\(foco\);\},raiz:\(\)=>\$\('#view-diario \.gd-libro'\),der:\(\)=>\$\('#gd-der'\),izq:\(\)=>\$\('#gd-izq'\),izqCambia:true\}\);\n    return;\}/,'el motor, con las dos páginas del diario y el foco tras el cambio');
  assert.match(f,/document\.startViewTransition\(\{update:hacer,types:\[dir\|\|'forward','gd-pasa'\]\}\)/,'el respaldo con View Transition sigue');
  assert.ok(f.indexOf('libroPasa(')<f.indexOf('startViewTransition'),'primero el motor; la View Transition, si no puede');
  assert.match(PAGE,/fl\.matches\('#view-diario \.gd-flujo'\)\|\|fl\.closest\('\.libro-clon'\)/,'el desplazamiento de los clones no cambia la página del diario');
});

test('el diario viejo de la hoja desaparece: ni pestañas de escribir ni acciones de páginas; «Abrir diario» lleva al libro',()=>{
  assert.ok(!/data-act="diaadd"|data-act="diacat"|data-act="diasem"|data-act="diadel"|data-act="diacatnew"/.test(PAGE),'quedan acciones del diario de páginas');
  assert.ok(!/case 'diaadd'/.test(PAGE),'queda el manejador de las páginas');
  assert.ok(!/pk:'diac'/.test(PAGE),'queda el salto a «Páginas del diario» del Grimorio');
  assert.match(PAGE,/case 'diaabrir':\{const id=b\.dataset\.id\|\|pjSel;if\(id\)location\.hash='#diario\/'\+encodeURIComponent\(id\);break;\}/);
  assert.match(PAGE,/if\(a==='diario'\)return \{page:'diario',slug:b\|\|''\};/,'la ruta #diario/<id>');
  // B6: el jugador sin personaje unido (sinPj) no entra en su diario: ve el aviso para unir uno
  assert.match(PAGE,/if\(v2==='diario'&&!sinPj\)gdRuta\(r\.slug\);else gdSale\(\);/,'showView entra y sale del libro');
});

const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra Velamar',origen:'campana',campana:'local',especie:'Elfa',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6},{c:'mago',hp:4}],hp:10,
    inventario:[{id:'i1',n:'Diario de Lyra Velamar',q:1,dia:1}]}],
  'camp-diarios-v1':{c1:{cap:[{id:'d1',t:'Origen',x:'Nació en el puerto.',f:'2026-11-27',c:'Personaje'},{id:'d2',t:'Llegada a Phandalin',x:'Llegamos al caer la tarde.',f:'2026-10-01',c:'Aventura'},
    {id:'d3',t:'Rumor del molino',x:'Dicen que hay luces de noche.',f:'2026-10-05',c:'Rumores'}],sem:1}}};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const go=async h=>{location.hash=h;await wait(900);};
  const V=()=>document.getElementById('view-diario'),q=s=>V().querySelector(s),qa=s=>[...V().querySelectorAll(s)];
  const pulsa=async(s,ms)=>{const b=typeof s==='string'?q(s):s;if(!b)throw new Error('no hay '+s);b.click();await wait(ms||900);};
  const setv=(s,v,ev)=>{const i=typeof s==='string'?q(s):s;if(!i)throw new Error('no hay '+s);if(i.type==='radio'||i.type==='checkbox')i.checked=true;else i.value=v;i.dispatchEvent(new Event(ev||'input',{bubbles:true}));};
  const vis=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
  const rect=e=>e.getBoundingClientRect(),cruza=(a,b)=>a.left<b.right-.5&&b.left<a.right-.5&&a.top<b.bottom-.5&&b.top<a.bottom-.5;
  const ancho=innerWidth>=900,doce=/doce/.test(location.search);
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=document.getElementById('intro');if(it)it.hidden=true;await wait(100);}
    if(!pjCargado)pjLoad();
    // desde 900 px el pase de página (libroPasa) cubre el libro con clones hasta 640 ms (o el tope de 3,5 s si el tiempo virtual no mueve las
    // animaciones): el flujo va sin Efectos (cambio en el acto) y el pase se prueba aparte, al final
    if(ancho)PREFS.efectos=false;
    if(doce){const d=diaGet('c1');for(const [n,c,g] of [['Amigos','pino','corazon'],['Enemigos','lacre','calavera'],['Lugares','oliva','bandera']])d.mar.push({id:'mx'+d.mar.length,n,c,g});diaPon('c1',d);}
    else{const d=diaGet('c1');for(const [n,c,g] of [['Conspiración del Culto','tinta','ojo'],['Sildar','pino','corazon'],['Phandalin','oliva','bandera'],['Magia','ciruela','estrella']])if(d.mar.length<7)d.mar.push({id:'mx'+d.mar.length,n,c,g});diaPon('c1',d);}   // D5: siete marcas en el borde
    // ---- desde la hoja: la fila del objeto con «Abrir diario»
    await go('#personajes/c1');
    const fila=document.querySelector('#pj-body .pjdiaobj [data-act="diaabrir"]');
    ok('la hoja enseña la fila del diario con «Abrir diario» y sus entradas',!!fila&&fila.closest('.pjdiaobj').textContent.includes('3 entradas'));
    ok('en la hoja ya no se escribe el diario',!document.querySelector('#pj-body .pjdia,#pj-body .diacap,#pj-body [data-dia]'));
    fila.click();await wait(1200);
    ok('«Abrir diario» lleva a #diario/c1 y enseña el libro',location.hash==='#diario/c1'&&vis(V())&&vis(q('.gd-libro'))&&q('[data-gdbloqueo]').hidden);
    ok('el título de la vista es el nombre del libro',q('[data-gdtit]').textContent==='Diario de Lyra Velamar');
    // ---- el índice y la portadilla (el diario antiguo, migrado)
    ok('el índice lista las tres entradas migradas, la más reciente arriba',qa('#gd-izq .gd-fila').length===3&&qa('#gd-izq .gd-fila')[0].textContent.includes('Origen'));
    ok('agrupadas por mes',qa('#gd-izq .gd-mes').map(x=>x.textContent).join('|')==='Noviembre de 2026|Octubre de 2026');
    ok('las categorías propias son marcas en las filas',q('#gd-fe-d3').textContent.includes('Rumores')&&q('#gd-fe-d2').textContent.includes('Aventura'));
    ok('el texto antiguo llega entero',diaGet('c1').cap.find(e=>e.id==='d2').b[0].x==='Llegamos al caer la tarde.');
    const por=q('#gd-der');
    ok('la portadilla: nombre, entradas, sesiones, pendientes a 0 y «Abrir la última entrada»',por.textContent.includes('Diario de Lyra Velamar')&&por.querySelector('.gd-cifras').textContent.includes('Entradas3')&&por.querySelector('[data-gdpend] dd').textContent==='0'&&!!por.querySelector('#gd-ultima'));
    // ---- las cintas y las solapas (o los chips en estrecho)
    ok('tres cintas: Diario, Pendientes y Marcas; sin pendientes, Pendientes no lleva número',qa('.gd-cinta .gd-tela-n').map(c=>c.textContent).join()==='Diario,Pendientes,Marcas'&&q('#gd-tc-diario').getAttribute('aria-selected')==='true'&&!q('#gd-tc-pendientes [data-gdnpend]'));
    const nm=diaGet('c1').mar.length;
    if(ancho){
      const sol=qa('.gd-solapas .gd-solapa'),nav=q('.gd-solapas'),lib=rect(q('.gd-libro')),cin=qa('.gd-cinta').map(rect);
      ok('una cinta por marca, con glifo, nombre y aria-label (nunca solo color)',sol.length===nm&&sol.every(b=>b.querySelector('svg')&&b.querySelector('.gd-sol-n').textContent&&/entradas?$/.test(b.getAttribute('aria-label'))));
      ok('las cintas de marcas no se montan',sol.every((a,i)=>sol.every((b,j)=>j<=i||!cruza(rect(a),rect(b)))));
      ok('ni hacen scroll ni se salen de su borde',nav.scrollHeight<=nav.clientHeight+1&&sol.every(b=>rect(b).top>=rect(nav).top-1&&rect(b).bottom<=rect(nav).bottom+1));
      // D5: cintas de marcador horizontales (nombre sin girar), de 26 a 42 px de alto, con muesca en V; asoman por el borde izquierdo (≥ 120 px
      // desde 1280; ≥ 80 en 900-1279) y el otro extremo entra poco en la tapa
      ok('cintas horizontales de marcador, con muesca, de 26 a 42 px',sol.every(b=>getComputedStyle(b.querySelector('.gd-sol-n')).writingMode==='horizontal-tb'&&/polygon/.test(getComputedStyle(b).clipPath)&&rect(b).height>=25.5&&rect(b).height<=42.5));
      ok('asoman por el borde izquierdo de la tapa',sol.every(b=>rect(b).left>=0&&rect(b).right<=lib.left+24&&lib.left-rect(b).left>=(innerWidth>=1280?120:80)));
      ok('las cintas no se montan entre sí ni con las de las marcas ni con «Cerrar el libro»',cin.every((a,i)=>cin.every((b,j)=>j<=i||!cruza(a,b)))&&sol.every(b=>cin.every(c=>!cruza(rect(b),c))&&!cruza(rect(b),rect(V().querySelector('.vhead'))))&&cin.every(c=>!cruza(c,rect(V().querySelector('.vhead')))&&c.right<=innerWidth));
      ok('la página no se desplaza',document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth+1);
      ok('ninguna página del libro hace scroll: se pagina dentro',qa('.gd-int').every(n=>n.scrollHeight<=n.clientHeight+1)&&qa('.gd-flujo').every(f=>getComputedStyle(f).overflowY==='hidden'||getComputedStyle(f).overflow==='hidden'));
    }else{
      {const ch=qa('.gd-chips .gd-chip'),fi=q('.gd-chips');
        ok('en estrecho, una fila deslizable de cintas sobre el índice (sin las del borde), de 44 px o más',!vis(q('.gd-solapas'))&&ch.length===nm&&ch.every(b=>rect(b).height>=44&&Math.abs(rect(b).top-rect(ch[0]).top)<1)&&getComputedStyle(fi).overflowX==='auto'&&getComputedStyle(fi).flexWrap==='nowrap');}
    }
    // ---- filtros: se combinan y «Quitar filtros»
    const marca=n=>diaGet('c1').mar.find(m=>m.n===n),boton=id=>q((ancho?'.gd-solapas':'.gd-chips')+' [data-id="'+id+'"]');
    await pulsa(boton(marca('Aventura').id),400);
    ok('una marca filtra el índice y queda hundida',GD.filtros.length===1&&qa('#gd-izq .gd-fila').length===1&&boton(marca('Aventura').id).getAttribute('aria-pressed')==='true');
    await pulsa(boton(marca('Rumores').id),400);
    ok('dos marcas a la vez: solo lo que tiene las dos',GD.filtros.length===2&&qa('#gd-izq .gd-fila').length===0&&q('.gd-filtros').textContent.includes('Mostrando 0 de 3'));
    await pulsa('#gd-quita',400);
    ok('«Quitar filtros» las suelta todas',GD.filtros.length===0&&qa('#gd-izq .gd-fila').length===3);
    setv('#gd-q','molino');await wait(300);
    ok('el buscador filtra por el texto',qa('#gd-izq .gd-fila').length===1);
    setv('#gd-q','');await wait(300);
    // ---- plantillas y bloques
    await pulsa('#gd-nueva',300);
    ok('«+ Nueva entrada» abre las cinco plantillas dentro del libro',qa('#gd-menu-nueva .gd-mi').length===5);
    await pulsa('#gd-nv-lista',1200);
    const E=()=>gdE(GD.sel);
    ok('la plantilla de lista abre la entrada nueva con su bloque y la marca Pendiente',GD.modo==='entrada'&&E().tp==='lista'&&E().b[0].tipo==='lista'&&E().tg.includes('m-pen'));
    await pulsa('#gd-addb',200);await pulsa('#gd-ab-texto',400);
    ok('«Añadir bloque» de texto',E().b.map(b=>b.tipo).join()==='lista,texto');
    const tx=E().b[1].id;
    await pulsa('#gd-bs-'+CSS.escape(tx),400);
    ok('↑ sube el bloque',E().b.map(b=>b.tipo).join()==='texto,lista');
    await pulsa('#gd-bb-'+CSS.escape(tx),400);
    ok('↓ lo baja',E().b.map(b=>b.tipo).join()==='lista,texto');
    await pulsa('#gd-bd-'+CSS.escape(tx),400);
    ok('un bloque vacío se quita sin preguntar',E().b.length===1);
    const li=E().b[0].id;setv('#gd-add-'+CSS.escape(li),'Comprar cuerda');await pulsa('#gd-ia-'+CSS.escape(li),400);
    ok('la lista añade elementos',E().b[0].it.length===1&&E().b[0].it[0].x==='Comprar cuerda');
    await pulsa('#gd-bd-'+CSS.escape(li),400);
    ok('un bloque con algo escrito pide confirmación dentro del libro',!!q('.gd-conf')&&E().b.length===1&&document.activeElement===q('#gd-bno-'+CSS.escape(li)));
    await pulsa('#gd-bsi-'+CSS.escape(li),400);
    ok('y al confirmar se quita',E().b.length===0);
    setv('#gd-et','Para el viaje');await wait(500);
    ok('el título se guarda (a los 300 ms)',JSON.parse(Store.get('camp-diarios-v1')).c1.cap.some(e=>e.t==='Para el viaje'));
    if(!ancho){await pulsa('#gd-sig',900);ok('en estrecho, una página cada vez: «Siguiente ›» enseña la otra',!vis(q('#gd-izq'))&&vis(q('#gd-der'))&&!!q('#gd-ant'));}
    await pulsa('#gd-volver',1200);
    ok('«‹ Índice» vuelve al índice',GD.modo==='indice'&&qa('#gd-izq .gd-fila').length===4);
    // ---- D5: «+ Nueva entrada» es un borrador en memoria hasta que se cambia algo
    {const n0=diaGet('c1').cap.length,s0=Store.get('camp-diarios-v1'),plantilla=async k=>{await pulsa('#gd-nueva',300);await pulsa('#gd-nv-'+k,1200);};
      await plantilla('nota');const bid=GD.sel;
      ok('D5: la plantilla abre la entrada, pero no está en el diario ni en lo guardado',GD.modo==='entrada'&&!!gdE(bid)&&gdD().cap.length===n0&&!gdD().cap.some(e=>e.id===bid)&&Store.get('camp-diarios-v1')===s0);
      await pulsa('#gd-volver',1200);
      ok('D5: salir sin tocar nada la descarta en silencio (ni índice ni contadores) y el foco va a «+ Nueva entrada»',GD.modo==='indice'&&!gdE(bid)&&gdD().cap.length===n0&&qa('#gd-izq .gd-fila').length===4&&q('#gd-der .gd-cifras').textContent.includes('Entradas4')&&document.activeElement===q('#gd-nueva'));
      await plantilla('lista');await pulsa('#gd-tc-pendientes',1200);await pulsa('#gd-tc-diario',1200);
      ok('D5: cambiar de cinta también la descarta; descartar es idempotente (nada guardado)',gdD().cap.length===n0&&!GD.borr&&Store.get('camp-diarios-v1')===s0);
      await plantilla('nota');const e1=GD.sel;setv(q('#view-diario textarea.gd-escrito'),'H');
      ok('D5: escribir una letra la crea al momento, sin saltar de página ni de entrada',gdD().cap.some(e=>e.id===e1)&&GD.modo==='entrada'&&GD.sel===e1&&!GD.borr);
      await wait(500);
      ok('D5: y se guarda',JSON.parse(Store.get('camp-diarios-v1')).c1.cap.some(e=>e.id===e1&&e.b[0].x==='H'));
      await pulsa('#gd-volver',1200);await plantilla('nota');const e2=GD.sel;await pulsa('#gd-marca-e',400);const tg=q('#view-diario [data-gd="tg"]');if(tg){tg.click();await wait(500);}
      ok('D5: ponerle una marca también la crea',!!tg&&gdD().cap.some(e=>e.id===e2&&e.tg.length===1)&&JSON.parse(Store.get('camp-diarios-v1')).c1.cap.some(e=>e.id===e2));
      {const d=diaGet('c1');d.cap=d.cap.filter(e=>e.id!==e1&&e.id!==e2);diaPon('c1',d);}   // lo que sigue cuenta con las 4 entradas
      await pulsa('#gd-volver',1200);}
    // ---- marcas: crear, renombrar, recolorear, glifo, borrar y tope
    await pulsa('#gd-tc-marcas',1200);
    ok('la cinta Marcas abre su pliego',GD.vista==='marcas'&&q('#gd-tc-marcas').getAttribute('aria-selected')==='true'&&qa('#gd-izq .gd-fmarca').length===diaGet('c1').mar.length);
    if(!doce){
      await pulsa('#gd-mnueva',400);setv('#gd-mn-nueva','Viaje');setv('#gd-mc-nueva-pino','', 'change');await wait(300);setv('#gd-mg-nueva-luna','','change');await wait(300);
      await pulsa('#gd-mcrea',500);
      const m=marca('Viaje');
      ok('crear una marca con nombre, color y glifo',m&&m.c==='pino'&&m.g==='luna'&&qa('.gd-solapas .gd-solapa,.gd-chips .gd-chip').length>=diaGet('c1').mar.length);
      await pulsa('#gd-me-'+CSS.escape(m.id),400);setv('#gd-mn-'+CSS.escape(m.id),'Viajes');await wait(400);
      ok('renombrar',marca('Viajes')&&marca('Viajes').id===m.id);
      setv('#gd-mc-'+CSS.escape(m.id)+'-lacre','','change');await wait(400);
      ok('recolorear',marca('Viajes').c==='lacre');
      setv('#gd-mg-'+CSS.escape(m.id)+'-calavera','','change');await wait(400);
      ok('cambiar el glifo',marca('Viajes').g==='calavera');
      setv('#gd-mn-'+CSS.escape(m.id),'Pista');await wait(300);
      ok('no deja dos marcas con el mismo nombre',marca('Viajes')&&q('#gd-merr-'+CSS.escape(m.id)).textContent.includes('Ya tienes'));
      await pulsa('#gd-mhecho-'+CSS.escape(m.id),400);
    }
    const ru=marca('Rumores');
    await pulsa('#gd-md-'+CSS.escape(ru.id),400);
    ok('borrar una marca usada avisa de en cuántas entradas está',q('.gd-conf').textContent.includes('1 entrada'));
    await pulsa('#gd-mbs-'+CSS.escape(ru.id),500);
    ok('al borrarla se quita de las entradas, que no se borran',!marca('Rumores')&&diaGet('c1').cap.length===4&&!diaGet('c1').cap.some(e=>e.tg.includes(ru.id)));
    {const d=diaGet('c1');let i=0;while(d.mar.length<12)d.mar.push({id:'mt'+(i++),n:'Extra '+i,c:'vino',g:'luna'});diaPon('c1',d);gdRefresca();await wait(300);}
    await pulsa('#gd-mnueva',300);
    ok('con 12 marcas no deja crear la 13.ª y lo dice',diaGet('c1').mar.length===12&&q('#gd-mnueva').getAttribute('aria-disabled')==='true'&&/máximo/.test(document.getElementById('toast').textContent));
    if(ancho){const sol=qa('.gd-solapas .gd-solapa'),nav=q('.gd-solapas');
      ok('con 12 marcas, las cintas caben enteras, sin «+N», sin montarse ni hacer scroll',sol.length===12&&sol.every(b=>vis(b)&&rect(b).height>=25.5)&&nav.scrollHeight<=nav.clientHeight+1&&sol.every((a,i)=>sol.every((b,j)=>j<=i||!cruza(rect(a),rect(b))))&&sol.every(b=>rect(b).bottom<=rect(nav).bottom+1&&rect(b).left>=0));
      ok('ni tocan las cintas de la derecha ni «Cerrar el libro»',sol.every(b=>qa('.gd-cinta').every(c=>!cruza(rect(b),rect(c)))&&!cruza(rect(b),rect(V().querySelector('.vhead')))));}    // ---- así se ve en la estantería (D2): el libro cerrado con las marcas reales en el lomo; las que no caben, en «+N»
    {const es=q('#gd-der .gd-estante'),mar=diaGet('c1').mar,pegs=qa('#gd-der .gd-t-peg:not(.gd-t-mas)'),vistas=pegs.filter(p=>p.style.display!=='none'),mas=q('#gd-der .gd-t-mas');
      ok('la vista Marcas enseña el diario en la estantería, con su descripción accesible',!!es&&es.getAttribute('role')==='img'&&mar.every(m=>es.getAttribute('aria-label').includes(m.n))&&q('#gd-der .gd-t-tit').textContent==='Diario de Lyra Velamar');
      ok('la mini estantería refleja las marcas: una pegatina por marca, en su orden y color',pegs.length===mar.length&&pegs.every((p,i)=>p.textContent===mar[i].n&&p.style.getPropertyValue('--gd-c')===gdCol(mar[i].c)));
      ok('con muchas, las que no caben en el lomo se resumen en «+N» y ninguna se sale',vistas.length+(mas?+mas.textContent.slice(1):0)===mar.length&&vistas.every(p=>rect(p).bottom<=rect(q('#gd-der .gd-t-lomo')).bottom+1));}
    // ---- Pendientes (D2): tareas sin marcar y compras sin hacer de todas las entradas
    {const d=diaGet('c1');
      d.cap.push({id:'p1',t:'Encargos en Phandalin',f:'2026-11-02',fm:null,tp:'lista',tg:[],ses:null,k:'',b:[{id:'bl1',tipo:'lista',t:'Recados',it:[{id:'i1',x:'Hablar con Sildar',ok:false},{id:'i2',x:'Visitar a Garaele',ok:true},{id:'i3',x:'Buscar el molino',ok:false}]}]});
      d.cap.push({id:'p2',t:'Compras para el viaje',f:'2026-11-03',fm:null,tp:'compras',tg:[],ses:null,k:'',b:[{id:'bc1',tipo:'compras',t:'',it:[{id:'c1',x:'Cuerda',q:2,p:1,ok:false},{id:'c2',x:'Raciones',q:5,p:0.5,ok:false},{id:'c3',x:'Antorchas',q:10,p:0.01,ok:true}]},{id:'bl2',tipo:'lista',t:'',it:[{id:'i4',x:'Afilar la espada',ok:false},{id:'i5',x:'   ',ok:false}]}]});
      diaPon('c1',d);gdRefresca();await wait(300);}
    ok('la cinta Pendientes lleva el número de pendientes (3 tareas y 2 compras; las vacías no cuentan)',q('#gd-tc-pendientes [data-gdnpend]')&&parseInt(q('#gd-tc-pendientes [data-gdnpend]').textContent)===5&&gdPend().nT===3&&gdPend().nC===2);
    await pulsa('#gd-tc-diario',1200);
    ok('la portadilla cuenta los pendientes',q('#gd-der [data-gdpend] dd').textContent==='5');
    if(!ancho){const ch=qa('.gd-chips .gd-chip');ok('con 12 marcas, la fila de cintas del móvil sigue en una sola línea y se desliza',ch.length===12&&ch.every(b=>Math.abs(rect(b).top-rect(ch[0]).top)<1&&rect(b).height>=44)&&q('.gd-chips').scrollWidth>q('.gd-chips').clientWidth);}
    await pulsa('#gd-tc-pendientes',1200);
    ok('la cinta Pendientes abre su pliego: tareas a la izquierda, compras a la derecha',GD.vista==='pendientes'&&q('#gd-tc-pendientes').getAttribute('aria-selected')==='true'&&q('#gd-izq .gd-titulo').textContent==='Tareas por hacer'&&q('#gd-der .gd-titulo').textContent==='Compras sin hacer');
    ok('los pendientes se agregan por entrada, con enlace a ella',qa('#gd-izq .gd-pgrupo').length===2&&qa('#gd-der .gd-pgrupo').length===1&&!!q('#gd-pt-p1[data-gd="abre"]')&&!!q('#gd-pc-p2[data-gd="abre"]')
      &&qa('#gd-izq input[data-gdcampo="pk-ok"]').length===3&&qa('#gd-der input[data-gdcampo="pk-ok"]').length===2&&!q('#gd-pk-bl1-i2')&&!q('#gd-pk-bc1-c3'));
    ok('totales en po: lo que falta por comprar y lo gastado',q('#gd-pend-total').textContent.includes('4,5 po')&&q('#gd-pend-total').textContent.includes('2 artículos')&&q('#gd-pend-gastado').textContent.includes('0,1 po'));
    setv('#gd-pk-bl1-i1','','change');await wait(500);
    ok('marcar desde Pendientes cambia la entrada de origen y lo guarda',gdE('p1').b[0].it[0].ok===true&&JSON.parse(Store.get('camp-diarios-v1')).c1.cap.find(e=>e.id==='p1').b[0].it[0].ok===true);
    ok('y el elemento sale de Pendientes; el foco pasa al siguiente y el número baja',!q('#gd-pk-bl1-i1')&&document.activeElement===q('#gd-pk-bl1-i3')&&parseInt(q('#gd-tc-pendientes [data-gdnpend]').textContent)===4);
    setv('#gd-pk-bc1-c1','','change');await wait(500);
    ok('comprar desde Pendientes mueve el dinero de pendiente a gastado',gdE('p2').b[0].it[0].ok===true&&q('#gd-pend-total').textContent.includes('2,5 po')&&q('#gd-pend-total').textContent.includes('1 artículo')&&q('#gd-pend-gastado').textContent.includes('2,1 po'));
    await pulsa('#gd-pc-p2',1200);
    ok('el enlace del grupo abre la entrada',GD.vista==='diario'&&GD.modo==='entrada'&&GD.sel==='p2');
    {const d=diaGet('c1');d.cap=d.cap.filter(e=>e.id!=='p1'&&e.id!=='p2');diaPon('c1',d);}
    await pulsa('#gd-tc-pendientes',1200);
    ok('sin pendientes, un estado vacío en cada página y sin número en la cinta',qa('.gd-pvacio').length===2&&!q('#gd-tc-pendientes [data-gdnpend]')&&q('#gd-pend-sub').textContent.includes('No queda nada'));
    // ---- la entrada de sesión (D1b): solo la hoja del máster a la izquierda; cabecera compacta y mis notas hasta abajo a la derecha
    if(!cpLoaded){cpLoad();cpLoaded=true;}
    CP.push(Notas.norm({id:'s1',tipo:'sesion',nombre:'La emboscada goblin',texto:'',visibilidad:'jugadores',campos:{fecha:'2026-11-20',estado:'jugada',publico:'Salisteis de Neverwinter. '.repeat(30),escenas:[{t:'Emboscada',r:'Cuatro goblins.',pub:true,ok:true},{t:'Secreto',pub:false}]}}));
    {const e=diaEntradaSesion('s1'),d=diaGet('c1');d.cap.push(e);diaPon('c1',d);window.__s=e.id;}
    await pulsa('#gd-tc-diario',1200);await pulsa('#gd-fe-'+CSS.escape(window.__s),1200);
    ok('la sesión: la hoja impresa del máster en la página izquierda, sin las escenas secretas',!!q('#gd-izq .gd-impreso')&&q('#gd-izq .gd-impreso').textContent.includes('Emboscada')&&!q('#gd-izq .gd-impreso').textContent.includes('Secreto'));
    ok('la página izquierda es solo la hoja: ni título ni fechas ni otros bloques',qa('#gd-izq .gd-flujo>*').every(x=>x.matches('.gd-b-dm.gd-plena'))&&!q('#gd-izq #gd-et')&&!q('#gd-izq .gd-bl-cab'));
    {const dm=gdE(window.__s).b.find(b=>b.tipo==='dm');
      ok('sus controles (↑ ↓ papelera) van en la esquina de la página',qa('#gd-izq .gd-esqacc button').map(b=>b.id).join()===['gd-bs-','gd-bb-','gd-bd-'].map(p=>p+dm.id).join()&&!q('#gd-izq .gd-flujo .gd-bl-acc'));}
    const cabc=q('#gd-der .gd-cabc');
    ok('a la derecha, la cabecera compacta: «‹ Índice», título, las dos fechas en una fila y las marcas',!!cabc&&cabc===q('#gd-der .gd-flujo').firstElementChild&&!!cabc.querySelector('#gd-volver')&&!!cabc.querySelector('#gd-et')
      &&cabc.querySelector('.gd-fsum').textContent.includes('20 de noviembre de 2026')&&!!cabc.querySelector('#gd-ef')&&!!cabc.querySelector('#gd-marca-e'));
    const notas=q('#gd-der .gd-bloque');
    ok('«Mis notas de la sesión» sigue a la cabecera',!!notas&&notas.textContent.includes('Mis notas de la sesión')&&!!notas.querySelector('textarea.gd-escrito-plena'));
    if(ancho){const ta=notas.querySelector('textarea'),fl=q('#gd-der .gd-flujo'),fi=q('#gd-izq .gd-flujo'),imp=q('#gd-izq .gd-impreso');
      ok('la hoja ocupa el alto útil de su página',imp.getClientRects()[0].height>=fi.clientHeight*.8);
      ok('las notas llegan hasta el pie de la primera página, sin saltar a la siguiente',rect(ta).height>=96&&rect(ta).bottom>=rect(fl).bottom-40&&rect(ta).bottom<=rect(fl).bottom+1&&rect(ta).left<rect(fl).right);
      const pg=q('#gd-izq .gd-pager');ok('si la hoja es larga se pagina dentro («página X de N»), sin scroll',pg.hidden||/^página 1 de \\d+$/.test(pg.querySelector('.gd-pager-t').textContent));
      if(!pg.hidden){await pulsa('#gd-pg-izq-s',300);ok('el paginador pasa de página y la hoja sigue en papel',/^página 2 de/.test(pg.querySelector('.gd-pager-t').textContent)&&imp.getClientRects().length>=2);}
      const h0=rect(ta).height,T=()=>rect(q('#gd-der textarea.gd-escrito-plena'));cabc.querySelector('.gd-fechas-d').open=true;for(let i=0;i<30&&!(GD.fechasAb===true&&(T().height<h0||T().left>=rect(fl).right));i++)await wait(100);
      ok('al desplegar las fechas, las notas se encogen (o, si no queda sitio, pasan a la página siguiente)',GD.fechasAb===true&&(T().height<h0||T().left>=rect(fl).right));
      cabc.querySelector('.gd-fechas-d').open=false;for(let i=0;i<30&&!(GD.fechasAb===false&&T().left<rect(fl).right&&Math.abs(T().height-h0)<=2);i++)await wait(100);
      ok('y al plegarlas vuelven a llegar al pie de la primera página',GD.fechasAb===false&&T().left<rect(fl).right&&Math.abs(T().height-h0)<=2);}
    else{
      ok('en estrecho, la hoja del máster va sola, con «‹ Índice» y «Siguiente ›» al pie',vis(q('#gd-izq .gd-impreso'))&&!vis(q('#gd-der'))&&!!q('#gd-volver3')&&!!q('#gd-sig'));
      await pulsa('#gd-sig',900);
      ok('y «Siguiente ›» enseña la página del jugador, con «‹ Anterior»',vis(q('#gd-der .gd-cabc'))&&!vis(q('#gd-izq'))&&!!q('#gd-ant'));
      await pulsa('#gd-ant',900);}
    // ---- D3: entradas de sesión automáticas desde lo publicado (el máster, en su personaje sin jugador vinculado)
    {const S=(id,nombre,fecha,estado,publico,escenas,extra)=>Notas.norm({id,tipo:'sesion',nombre,texto:'',visibilidad:'dm',campos:{fecha,estado,publico,escenas:escenas||[],...(extra||{})}});
      CP.push(S('s2','La cueva Colmillo','2026-11-27','jugada','Rescatasteis a Sildar.',[{t:'La cueva',r:'Rescate.',pub:true,ok:true},{t:'ESCENA-SECRETA',r:'El Araña Negra.',pub:false,ok:true}],{resumen:'RESUMEN-PRIVADO'}));
      CP.push(S('s3','Phandalin','2026-12-02','jugada','',[{t:'Oculta',r:'x',pub:false}],{resumen:'RESUMEN-PRIVADO 3'}));
      CP.push(S('s4','La mansión','2099-12-30','planeada','',[]));}
    const deSes=id=>diaGet('c1').cap.filter(e=>e.ses===id),abreLibro=async()=>{await go('#personajes/c1');await go('#diario/c1');await wait(400);if(GD.vista!=='diario')await pulsa('#gd-tc-diario',1200);if(GD.modo!=='indice')await pulsa('#gd-volver',1000);};
    await abreLibro();
    ok('D3: al abrir, el diario crea la entrada de la sesión publicada y avisa',deSes('s2').length===1&&deSes('s1').length===1&&/Nueva entrada: Sesión 2/.test(document.getElementById('toast').textContent));
    ok('D3: ni la jugada sin nada publicado ni la planeada',!deSes('s3').length&&!deSes('s4').length);
    {const e=deSes('s2')[0];ok('D3: la entrada nueva: título y fecha de la sesión, hoja del máster y «Mis notas de la sesión» vacío, sin fecha del mundo',e.t==='La cueva Colmillo'&&e.f==='2026-11-27'&&e.fm===null&&e.b.map(b=>b.tipo).join()==='dm,texto'&&e.b[1].et==='Mis notas de la sesión'&&e.b[1].x==='');}
    await abreLibro();await abreLibro();
    ok('D3: abrir otra vez no duplica nada (idempotente)',deSes('s2').length===1&&deSes('s1').length===1&&diaGet('c1').cap.filter(e=>e.ses).length===2);
    await pulsa('#gd-fe-'+CSS.escape(deSes('s2')[0].id),1200);
    {const t=q('#gd-izq .gd-impreso').textContent;
      ok('D3: la hoja del máster pinta lo publicado con su número de sesión',q('#gd-izq .gd-imp-etq').textContent.includes('Sesión 2')&&t.includes('Rescatasteis a Sildar')&&t.includes('La cueva'));
      ok('D3: nunca el resumen privado ni las escenas sin publicar (ni en la hoja ni en lo guardado)',!/PRIVADO|SECRETA|Araña/.test(t)&&!/PRIVADO|SECRETA|Araña/.test(Store.get('camp-diarios-v1')));}
    // el máster corrige lo publicado: la hoja cambia y lo del jugador no se toca
    {const e=deSes('s2')[0];e.b[1].x='Mis sospechas';const d=diaGet('c1');d.cap=d.cap.map(x=>x.id===e.id?e:x);diaPon('c1',d);
      CP.find(x=>x.id==='s2').campos.publico+=' Os pide escolta.';await abreLibro();
      ok('D3: una corrección del máster llega a la hoja guardada sin pisar mis notas',/escolta/.test(deSes('s2')[0].b[0].x)&&!!deSes('s2')[0].b[0].ed&&deSes('s2')[0].b[1].x==='Mis sospechas');}
    // el máster retira lo publicado de la sesión 1: queda la versión guardada, marcada
    {const s=CP.find(x=>x.id==='s1');s.campos.publico='';s.campos.escenas=s.campos.escenas.map(x=>({...x,pub:false}));}
    await pulsa('#gd-fe-'+CSS.escape(deSes('s1')[0].id),1200);
    ok('D3: retirado: «El máster ha retirado este resumen» y la versión guardada, sin perder la entrada',!!q('#gd-izq .gd-imp-ret')&&q('#gd-izq .gd-imp-ret').textContent.includes('El máster ha retirado este resumen')
      &&q('#gd-izq .gd-imp-etq').textContent.includes('versión guardada')&&q('#gd-izq .gd-imp-txt').textContent.includes('Salisteis de Neverwinter')&&deSes('s1').length===1);
    // auto apagado desde Marcas › Ajustes del diario
    await pulsa('#gd-tc-marcas',1200);
    {const a=q('#gd-auto');ok('D3: «Crear entradas de sesión automáticamente» es un interruptor accesible, encendido de serie',!!a&&a.getAttribute('role')==='switch'&&a.checked&&!!q('label[for="gd-auto"]'));
      a.checked=false;a.dispatchEvent(new Event('change',{bubbles:true}));await wait(500);}
    ok('D3: el interruptor apaga auto y se guarda',JSON.parse(Store.get('camp-diarios-v1')).c1.auto===false);
    CP.find(x=>x.id==='s3').campos.publico='Llegasteis a Phandalin.';
    await abreLibro();
    {const av=q('#gd-izq .gd-avisoses');
      ok('D3: con auto apagado no crea la entrada y avisa en el índice (aria-live) y en la portadilla',!deSes('s3').length&&!!av&&av.getAttribute('aria-live')==='polite'&&av.textContent.includes('El máster ha publicado el resumen de la sesión')&&av.textContent.includes('Phandalin')
        &&!!q('#gd-sai-s3')&&q('#gd-sai-s3').textContent==='Añadir al diario'&&!!q('#gd-sdi-s3')&&q('#gd-sdi-s3').textContent==='Descartar'&&!!q('#gd-der .gd-portadilla .gd-avisoses'));}
    await pulsa('#gd-sdi-s3',600);
    ok('D3: «Descartar» guarda la sesión en desc y quita el aviso',diaGet('c1').desc.includes('s3')&&!q('.gd-avisoses'));
    await abreLibro();
    ok('D3: el descarte persiste: al volver a abrir, ni aviso ni entrada',!q('.gd-avisoses')&&!deSes('s3').length&&JSON.parse(Store.get('camp-diarios-v1')).c1.desc.includes('s3'));
    await pulsa('#gd-tc-marcas',1200);await pulsa('#gd-sesrest',600);await pulsa('#gd-tc-diario',1200);
    ok('D3: «Volver a avisar» devuelve el aviso',!diaGet('c1').desc.length&&!!q('#gd-sai-s3'));
    await pulsa('#gd-sai-s3',800);
    ok('D3: «Añadir al diario» crea la entrada y el foco va a su fila',deSes('s3').length===1&&document.activeElement===q('#gd-fe-'+CSS.escape(deSes('s3')[0].id))&&!q('.gd-avisoses'));
    // borrar a mano una entrada de sesión la descarta: no vuelve ni con auto encendido
    {const d=diaGet('c1');d.auto=true;diaPon('c1',d);}
    await abreLibro();await pulsa('#gd-fe-'+CSS.escape(deSes('s3')[0].id),1200);for(let i=0;i<30&&!q('#gd-eborra');i++)await wait(100);await pulsa('#gd-eborra',400);await pulsa('#gd-eborra-si',1200);
    await abreLibro();
    ok('D3: borrada a mano, la sesión pasa a desc y no se vuelve a crear',!deSes('s3').length&&diaGet('c1').desc.includes('s3'));
    // el diario de un jugador: el máster no crea nada en él
    if(!PARTY.some(p=>p.id==='p1')){PARTY.push({id:'p1',n:'Ana',nick:'ana'});saveParty();}   // D4: vinculado = lo lleva un jugador con cuenta (nick)
    GRP=Grupos.normLista([{n:'Jugadores',tipo:'jugadores',miembros:[{k:'jugador',ref:'p1',n:'Ana',pj:'c1',usuario:'ana'}]}]);grpSave();
    CP.push(Notas.norm({id:'s5',tipo:'sesion',nombre:'Los bandidos',texto:'',visibilidad:'dm',campos:{fecha:'2026-12-04',estado:'jugada',publico:'Capas Rojas.',escenas:[]}}));
    await abreLibro();
    ok('D3: el máster no crea entradas en el diario de un personaje con jugador vinculado',!deSes('s5').length&&!q('.gd-avisoses')&&!diaEsDueno(pjGet('c1').f));
    GRP=[];grpSave();
    // ---- el pase de página (libroPasa, js/vistas/libro-hoja.js). Desde 900 px: la hoja de dos caras con clones detrás del libro, que se
    // quitan solos (o con el tope de 3,5 s: con el tiempo virtual las animaciones pueden no avanzar). En estrecho, la View Transition de siempre
    {const pags=()=>document.querySelectorAll('.libro-pag,.libro-sombra').length,inert0=document.querySelectorAll('[inert]').length,L=q('.gd-libro');
      let vistos=0;const mo=new MutationObserver(ms=>{for(const m of ms)for(const x of m.addedNodes)if(x.nodeType===1&&x.matches('.libro-pag'))vistos++;});mo.observe(V(),{childList:true});
      const limpio=()=>paginaTr===null&&!pags()&&document.querySelectorAll('[inert]').length===inert0&&[L,q('#gd-izq'),q('#gd-der')].every(e=>!e.style.clipPath&&!e.style.visibility&&getComputedStyle(e).visibility!=='hidden');
      delete PREFS.efectos;
      if(ancho){
        await pulsa('#gd-tc-marcas',60);
        ok('pase: avanzar cambia el pliego en el acto y lo cubre con la hoja (clones detrás del libro: los ids dan el original; el foco, en la cinta)',GD.vista==='marcas'&&paginaTr!==null&&vistos>=2
          &&qa('.libro-pag').every(n=>L.compareDocumentPosition(n)&Node.DOCUMENT_POSITION_FOLLOWING)&&L.contains(document.getElementById('gd-izq'))&&document.activeElement===document.getElementById('gd-tc-marcas'));
        await wait(4000);
        ok('pase: al acabar no quedan clones, recortes, libro oculto, inert ni paginaTr',limpio()&&vis(q('#gd-izq'))&&vis(q('#gd-der')));
        {const n=vistos;await pulsa('#gd-tc-diario',60);const medio=paginaTr!==null&&vistos>n;await wait(4000);
          ok('pase: retroceder también gira la hoja, y limpia',medio&&GD.vista==='diario'&&limpio());}
        {await pulsa('#gd-tc-pendientes',60);const a=paginaTr;await pulsa('#gd-tc-marcas',60);
          ok('pase: otro pase encima corta el primero (sin clones) y cambia en el acto',!!a&&GD.vista==='marcas'&&paginaTr===null&&!pags());}
        {await pulsa('#gd-tc-diario',60);const a=paginaTr!==null;PREFS.efectos=false;location.hash='#personajes/c1';await wait(60);
          ok('pase: otro enlace lo corta antes de pintar el destino',a&&paginaTr===null&&!pags()&&location.hash==='#personajes/c1'&&V().hidden);
          await go('#diario/c1');}
        {const n=vistos;await pulsa('#gd-tc-marcas',60);
          ok('pase: con Efectos apagado, en el acto y sin clones',GD.vista==='marcas'&&vistos===n&&limpio());
          await pulsa('#gd-tc-diario',60);}
      }else{const n=vistos;await pulsa('#gd-tc-marcas',900);
        ok('en estrecho no hay hoja de clones (la View Transition de siempre)',GD.vista==='marcas'&&vistos===n&&limpio());
        await pulsa('#gd-tc-diario',900);}
      mo.disconnect();}
    // ---- volver: Esc y «Cerrar el libro»
    document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await wait(900);
    ok('Esc cierra el libro y vuelve a la hoja',location.hash==='#personajes/c1');
    await go('#diario/c1');await pulsa('#gd-cerrar',900);
    ok('«Cerrar el libro» también',location.hash==='#personajes/c1');
    // ---- el jugador: solo el diario de su personaje de campaña
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');
    PJC.push({v:1,id:'x2',nombre:'Ajeno',origen:'campana',car:{fue:10,des:10,con:10,int:10,sab:10,car:10},niveles:[]});
    await go('#diario/c1');
    ok('el jugador abre el de su personaje',!q('.gd-libro').hidden&&q('[data-gdbloqueo]').hidden);
    await go('#diario/x2');
    ok('el de otro personaje queda bloqueado, con un mensaje',q('.gd-libro').hidden&&!q('[data-gdbloqueo]').hidden&&q('[data-gdbloqueo]').textContent.includes('no es tuyo'));
    await go('#campana/diario');
    ok('Campaña › Jugar › Diario: sus personajes con «Abrir diario»',!!document.querySelector('#cp-det a[href="#diario/c1"]')&&!document.querySelector('#cp-det a[href="#diario/x2"]'));
    Store.campaigns.setRol(Store.campaigns.active(),'master');
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__diario.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

const pasada=(nombre,w,h,busca,cuantas)=>testNav(nombre,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-diario-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,`--window-size=${w},${h}`,'--virtual-time-budget=150000','--dump-dom',`http://127.0.0.1:${port}/__diario.html${busca}`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=cuantas,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
pasada('el libro del diario a 1440×900: índice, plantillas y borrador, bloques, marcas (7 y 12), estantería, pendientes, sesión en dos páginas, entradas de sesión automáticas, acceso y volver',1440,900,'',94);
pasada('el libro del diario a 1024×768 con 12 marcas: cintas de marcas cortas y tres cintas sin montarse ni hacer scroll',1024,860,'?doce',89);   // la ventana sin cabeza resta 92 px de alto a --window-size: 860 deja un alto útil de 768 (como en el compendio)
pasada('el libro del diario a 390×844: fila deslizable de cintas sobre el índice y una página cada vez',390,844,'',83);
