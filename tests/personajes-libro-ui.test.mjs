// D9: la lista de Personajes (#personajes) es un libro (clases pl-, zona del estilo base: el cuero de la hoja), no la rejilla de tarjetas de antes.
// Izquierda, «El grupo»: búsqueda, «+ Nuevo personaje» y las secciones (En esta campaña, Caídos y retirados, Mis personajes con su campaña), una
// fila por personaje con la marca de color de su clase. Derecha, el panel de la cinta (Resumen y, solo máster, Máster). Una fila abre su hoja
// (#personajes/<id>), «+ Nuevo personaje» el selector de método, y sin personajes el selector se abre solo. Pasadas: 1440×900 (dos páginas),
// 390×844 (una columna) y vacío.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, los tests se saltan.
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

test('la lista de personajes es un libro: pjListHTML devuelve .pl-libro, libroDe la cuenta como libro «lista» y el CSS va en su zona pl-',()=>{
  const f=PAGE.slice(PAGE.indexOf('function pjListHTML(){'),PAGE.indexOf('function pjlFiltra(){'));
  assert.ok(f.length>500,'falta pjListHTML');
  for(const c of ['pl-libro','pl-izq','pl-der','pl-cintas','pl-cuero','pl-pliego','pl-lomo'])assert.ok(f.includes(c),'el libro no lleva '+c);
  assert.ok(!/pjgrid|pjcard|pjsec/.test(f),'la lista no puede volver a la rejilla de tarjetas');
  for(const c of ['En esta campaña','Caídos y retirados','Mis personajes','Aún no hay personajes en esta campaña.','Todavía no has creado ninguno.'])assert.ok(f.includes(c),'falta el texto «'+c+'»');
  for(const c of ['Copias sin versión base','Ficha.arbol','pjGruposCamp','se crea una copia'])assert.ok(!f.includes(c),'vuelve el modelo de copias: «'+c+'»');   // tanda B3: un personaje se une sin copiarse
  for(const a of ['data-act="pjnew"','data-act="pjimport"','data-act="pjprintblank"','data-pjcfg','data-pjrol','pjCambiosHTML()','pjPermisosHTML()'])assert.ok(f.includes(a),'se perdió '+a);
  assert.match(PAGE,/function pjFila\(f\)\{/);assert.ok(!PAGE.includes('function pjCard('),'queda pjCard');
  assert.match(PAGE,/if\(a==='personajes'\)return b\?'hoja':'lista';/,'libroDe: la lista y la hoja son libros distintos');
  assert.ok(PAGE.includes("'#view-personajes:not([hidden]) #pj-body>.pl-libro'"),'libroActual no conoce el libro de la lista');
  assert.match(PAGE,/function libroPartible\(\)\{\n  const el=libroActual\(\);/,'el cambio de libro no parte la lista (libroPartible no sale de libroActual)');
  assert.match(PAGE,/Store\.root\.set\('pj-ultimo',/,'pjRoute no recuerda el último personaje abierto');
  assert.match(PAGE,/if\(!s&&pjEdit!=='new'\)\{pjlFiltra\(\);try\{libroMide\(\);\}catch\{\}\}/,'pjRender no filtra ni mide el libro de la lista');
  // CSS: todo bajo html[data-base="cuero"] #view-personajes, con la cubierta común y una columna hasta 899 px
  const css=[...PAGE.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
  const i=css.indexOf('La lista de Personajes como libro (D9');assert.ok(i>0,'falta el CSS del libro de la lista');
  const bloque=css.slice(i,css.indexOf('Libros del compendio (C1)',i));
  assert.ok(bloque.includes('width:var(--libro-ancho);height:var(--libro-alto)'),'sin la cubierta común (libroMide)');
  assert.match(bloque,/@media \(min-width:900px\)\{/,'las dos páginas son de escritorio');
  assert.match(bloque,/@media print\{[^}]*pl-libro/,'el libro no se oculta al imprimir');
  for(const m of bloque.matchAll(/(^|\n)(html\[[^\n{]*)\{/g))assert.ok(/#view-personajes/.test(m[2]),'regla fuera de #view-personajes: '+m[2].slice(0,80));
  assert.ok(!/!important/.test(bloque),'sin !important');
  assert.ok(!/(^|[^-\w])(blur|backdrop-filter)\b/.test(bloque.replace(/drop-shadow/g,'')),'sin desenfoque');
});

const STORE=(car=>({
  'fichas-v1':[
    {v:1,id:'b1',nombre:'Thorin Escudo de Roble',origen:'libre',especie:'Enano',car,niveles:[{c:'guerrero',hp:10},{c:'guerrero',hp:8}]},
    {v:1,id:'b2',nombre:'Sylvara Hojaluna',origen:'libre',especie:'Elfa',car,niveles:[{c:'druida',hp:8}]}],
  'camp-fichas-v1':[
    {v:1,id:'c1',nombre:'Lyra Velamar',origen:'campana',campana:'local',especie:'Elfa',car,niveles:[{c:'mago',hp:6},{c:'mago',hp:4}],hp:10},
    {v:1,id:'c2',nombre:'Thorin Escudo de Roble',origen:'campana',campana:'local',base:'b1',especie:'Enano',car,niveles:[{c:'guerrero',hp:10},{c:'guerrero',hp:8},{c:'guerrero',hp:8}],hp:14},
    {v:1,id:'c3',nombre:'Brisa Pasolargo',origen:'campana',campana:'local',especie:'Mediana',car,niveles:[{c:'picaro',hp:8}],hp:3},
    {v:1,id:'c4',nombre:'Karn el Sombrio',origen:'campana',campana:'local',especie:'Humano',car,niveles:[{c:'clerigo',hp:8}],hp:0,estado:'caido'},
    {v:1,id:'c5',nombre:'Orsik Retirado',origen:'campana',campana:'local',especie:'Orco',car,niveles:[{c:'barbaro',hp:12}],hp:12,estado:'retirado'}]}))({fue:8,des:14,con:14,int:16,sab:10,car:10});
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const headVacio=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
// Dentro del guion no hay barras invertidas ni plantillas: se lanza igual desde un guion suelto.
const COMUN=`
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)],go=async h=>{location.hash=h;await wait(700);};
  const vis=e=>!!e&&!!(e.offsetWidth||e.offsetHeight);
  const click=async(sel,ms)=>{const b=typeof sel==='string'?(qa(sel).find(vis)||q(sel)):sel;if(!b)throw new Error('no hay '+sel);b.click();await wait(ms||400);};
  const typeIn=async(sel,v)=>{const i=q(sel);if(!i)throw new Error('no hay '+sel);i.focus();i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));await wait(150);};
  const rect=s=>{const e=typeof s==='string'?q(s):s;return e?e.getBoundingClientRect():null;};
  const filasVis=()=>qa('#pj-body .pl-fila').filter(f=>!f.closest('li').hidden&&vis(f));
  const cierraAcceso=async()=>{${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=document.getElementById('intro');if(it)it.hidden=true;await wait(100);}
    PREFS.efectos=false;/* desde 900 px el cambio de libro lleva su efecto (cierre y apertura, o el tope de 3,5 s con el tiempo virtual): el flujo va sin Efectos, con el cambio en el acto */};
`;
const FIN=`
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;
const TAIL=`<script>
(async()=>{${COMUN}
  try{
    await wait(1200);await cierraAcceso();
    if(!pjCargado)pjLoad();
    const ancho=innerWidth>=900;
    ok('libroDe: la lista y la hoja son libros distintos',libroDe('#personajes')==='lista'&&libroDe('#personajes/c1')==='hoja'&&libroDe('#personajes/c1')!==libroDe('#personajes'));
    await go('#personajes');
    // ---- el libro
    ok('la lista de Personajes es un libro (.pl-libro) y no la rejilla de antes',!!q('#pj-body>.pl-libro')&&!q('#pj-body .pjgrid')&&!q('#pj-body .pjcard'));
    ok('lleva dos páginas: «El grupo» a la izquierda y el panel de la cinta a la derecha',!!q('.pl-izq')&&!!q('.pl-der')&&q('.pl-izq h3').textContent.trim()==='El grupo');
    ok('una fila por personaje: 3 activos, 2 caídos o retirados y 2 en «Mis personajes»; sin sección de copias',qa('#pj-body .pl-fila').length===7&&qa('.pl-sec').length===2&&qa('.pl-baja .pl-fila').length===2&&!qa('.pl-sec h4').map(h=>h.textContent).join().includes('Copias'));
    const f1=q('#pj-body a.pl-fila[href="#personajes/c1"]');
    ok('la fila enseña nombre, clase y nivel, especie y PG, y es un enlace a su hoja',!!f1&&f1.textContent.includes('Lyra Velamar')&&f1.textContent.includes('Mago 2')&&f1.textContent.includes('Elfa')&&/10/.test(f1.querySelector('.pl-pg b').textContent)&&f1.querySelector('.pl-pg').textContent.includes('PG'));
    ok('lleva la marca de color de su clase (--pj) y un objetivo de al menos 44 px de alto',!!f1&&/^#|^rgb|^hsl|^var/.test(f1.style.getPropertyValue('--pj').trim())&&rect(f1).height>=44);
    ok('clases distintas, marcas distintas',q('a.pl-fila[href="#personajes/c1"]').style.getPropertyValue('--pj')!==q('a.pl-fila[href="#personajes/c2"]').style.getPropertyValue('--pj'));
    ok('«Caídos y retirados» es un desplegable cerrado con su cuenta y el estado de cada uno',!!q('details.pl-baja')&&!q('details.pl-baja').open&&q('details.pl-baja summary').textContent.includes('(2)')&&q('details.pl-baja').textContent.includes('Caído')&&q('details.pl-baja').textContent.includes('Retirado'));
    ok('«Mis personajes»: los libres, sin etiqueta de campaña',qa('.pl-sec').some(s=>s.textContent.includes('Mis personajes')&&!!s.querySelector('a.pl-fila[href="#personajes/b1"]')&&!s.querySelector('.pjcopias')));
    ok('la ficha de campaña ya no habla de versiones base',!q('a.pl-fila[href="#personajes/c2"]').textContent.includes('Versión base')&&!document.getElementById('pj-body').textContent.includes('Versión base'));
    ok('la lista antigua de la campaña entra en la biblioteca única sin perderse',JSON.parse(Store.root.get('fichas-v1')).filter(f=>/^c[1-5]$/.test(f.id)).length===5&&JSON.parse(Store.get('camp-fichas-v1')).length===5);
    ok('el botón «+ Nuevo personaje» está a la vista y el título de siempre sigue en el DOM',vis(q('.pl-nuevo[data-act="pjnew"]'))&&!!q('#view-personajes .vhead')&&!!q('#pj-rol')&&!!q('#pj-count'));
    ok('la cuenta de personajes de la cabecera sigue al día',q('#pj-count').textContent.trim()==='7');
    // ---- geometría: dos páginas en escritorio, una columna hasta 899 px
    {const L=rect('.pl-libro'),a=rect('.pl-izq'),b=rect('.pl-der');
     ok('el libro cabe sin desborde horizontal',document.documentElement.scrollWidth<=innerWidth+1&&L.right<=innerWidth+1);
     if(ancho){ok('escritorio: las dos páginas, lado a lado y a la misma altura',b.left>=a.right-2&&Math.abs(a.top-b.top)<3&&Math.abs(a.height-b.height)<3);
       const C=getComputedStyle(q('.pl-libro'));ok('escritorio: mide la cubierta común (libroMide)',Math.abs(L.width-parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--libro-ancho')))<2&&C.height===getComputedStyle(document.documentElement).getPropertyValue('--libro-alto').trim());
       const cs=qa('.pl-cinta').map(rect);ok('escritorio: las cintas asoman por el borde derecho del libro, sin tocarse',cs.length===2&&cs.every(c=>c.right>L.right+20)&&cs[1].top>=cs[0].bottom-2);}
     else{ok('móvil: una columna, la página derecha bajo la izquierda',b.top>=a.bottom-2&&Math.abs(a.left-b.left)<3);
       const cs=qa('.pl-cinta').map(rect);ok('móvil: las cintas en fila sobre el libro, con 44 px de alto',cs.length===2&&Math.abs(cs[0].top-cs[1].top)<3&&cs.every(c=>c.height>=44));}}
    // ---- las cintas
    ok('la cinta abierta es «Resumen»: cifras, el grupo, criterio de subida y atajos',q('.pl-cinta[aria-selected="true"]').dataset.plcinta==='resumen'&&!!q('.pl-cifras')&&!!q('.pl-grupo a[href="#personajes/c1"]')&&!!q('[data-pjcfg]')&&!!q('.pl-der [data-act="pjimport"]')&&!!q('.pl-der [data-act="pjprintblank"]'));
    ok('las cifras cuentan activos, caídos y retirados, y bases',qa('.pl-cifras dd').map(d=>d.textContent.trim()).slice(0,3).join()==='3,2,2');
    ok('sin hoja abierta todavía, el panel invita a elegir una',q('.pl-ult')&&q('.pl-ult').textContent.includes('Elige un personaje'));
    await click('.pl-cinta[data-plcinta="master"]');
    ok('la cinta «Máster» enseña la vista previa y los permisos de los jugadores',q('.pl-cinta[aria-selected="true"]').dataset.plcinta==='master'&&!!q('.pl-der [data-pjrol]')&&!!q('.pl-der .pjperm [data-pjperm="inventario"]'));
    ok('y la búsqueda y la lista siguen en su sitio al cambiar de cinta',qa('#pj-body .pl-fila').length===7&&document.activeElement===q('#pl-t-master'));
    q('.pl-cinta[data-plcinta="master"]').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true}));await wait(300);
    ok('con las flechas se pasa de cinta (patrón de pestañas)',q('.pl-cinta[aria-selected="true"]').dataset.plcinta==='resumen');
    // ---- la búsqueda filtra sin repintar y abre «Caídos y retirados» si hay coincidencias
    await typeIn('#pl-q','thorin');
    ok('buscar «thorin»: sus dos versiones, y se esconden las secciones sin coincidencias',filasVis().length===2&&q('#pl-n').textContent.includes('2 de 7'));
    await typeIn('#pl-q','KARN');
    ok('buscar sin mayúsculas ni tildes («KARN» halla «Karn el Sombrio»): solo él y se abre «Caídos y retirados»',filasVis().length===1&&filasVis()[0].textContent.includes('Karn')&&q('details.pl-baja').open);
    await typeIn('#pl-q','paladin');
    ok('sin coincidencias: aviso y cuenta a cero',!q('#pl-sinres').hidden&&filasVis().length===0&&q('#pl-n').textContent.includes('0 de 7'));
    await click('.pl-cinta[data-plcinta="master"]');
    ok('al repintar (cambio de cinta) la búsqueda sigue puesta',q('#pl-q').value==='paladin'&&filasVis().length===0);
    await click('.pl-cinta[data-plcinta="resumen"]');
    await typeIn('#pl-q','bárbaro');
    ok('también se busca por clase («bárbaro» halla a Orsik)',filasVis().length===1&&filasVis()[0].textContent.includes('Orsik'));
    await typeIn('#pl-q','');
    ok('vaciar la búsqueda lo devuelve todo',filasVis().length>=5&&q('#pl-sinres').hidden);
    // ---- abrir una hoja
    await click('#pj-body a.pl-fila[href="#personajes/c1"]',900);
    ok('una fila abre su hoja (#personajes/c1) y el libro de la lista deja paso al de la hoja',location.hash==='#personajes/c1'&&!!q('#pj-body>.pjsheet')&&!q('.pl-libro'));
    ok('con la hoja abierta, la cabecera de siempre vuelve a verse',vis(q('#view-personajes .vhead'))||innerWidth<900||!!q('#view-personajes .vhead'));
    await go('#personajes');
    ok('volver a la lista recuerda el último personaje abierto con «Abrir su hoja»',!!q('.pl-ult a.btn[href="#personajes/c1"]')&&q('.pl-ult').textContent.includes('Lyra Velamar')&&q('.pl-ult').textContent.includes('Abrir su hoja'));
    ok('la lista vuelve a medir la cubierta: sin salirse de la ventana',rect('.pl-libro').left>=0&&document.documentElement.scrollWidth<=innerWidth+1);
    // ---- nuevo personaje: el selector de método de siempre, y cancelar vuelve al libro
    await click('.pl-nuevo[data-act="pjnew"]',500);
    ok('«+ Nuevo personaje» abre el selector de los tres métodos y el libro desaparece',pjEdit==='new'&&qa('#pj-body .pjmet-op').length===3&&!q('.pl-libro'));
    await click('#pj-body [data-act="pjcancel"]',500);
    ok('cancelar devuelve el libro con su cinta y los mismos personajes',pjEdit===null&&!!q('.pl-libro')&&qa('#pj-body .pl-fila').length===7);
    if(ancho)ok('y la cubierta vuelve a su sitio (libroMide tras cancelar)',Math.abs(rect('.pl-libro').top-parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--libro-top')))<3);
    // ---- el desplegable de caídos se recuerda al repintar
    q('details.pl-baja').open=true;q('details.pl-baja').dispatchEvent(new Event('toggle'));await wait(100);
    await click('.pl-cinta[data-plcinta="master"]');await click('.pl-cinta[data-plcinta="resumen"]');
    ok('«Caídos y retirados» sigue abierto tras repintar',q('details.pl-baja').open);
    // ---- la vista previa de jugador (máster que se pone en el lugar del jugador)
    await click('.pl-cinta[data-plcinta="master"]');
    {const s=q('.pl-der [data-pjrol]');s.value='jugador';s.dispatchEvent(new Event('change',{bubbles:true}));await wait(400);}
    ok('vista previa de jugador: la cinta Máster avisa y no enseña cambios ni permisos',PJROL==='jugador'&&!q('.pl-der .pjperm')&&!q('.pl-der .pjcambios')&&q('.pl-der').textContent.includes('como la ve un jugador'));
    ok('y el desplegable de la cabecera (#pj-rol) se mantiene al día',q('#pj-rol').value==='jugador');
    {const s=q('.pl-der [data-pjrol]');s.value='dm';s.dispatchEvent(new Event('change',{bubbles:true}));await wait(400);}
    ok('volver a Máster recupera los permisos',PJROL==='dm'&&!!q('.pl-der .pjperm'));
    // ---- el jugador (rol de la campaña): sin cinta Máster, sin permisos ni cambios; la lista de personajes sigue ahí
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');navRev();
    await go('#inicio');await go('#personajes');
    ok('jugador: el libro solo lleva la cinta «Resumen» y el panel no es el del máster',qa('.pl-cinta').length===1&&q('.pl-cinta').dataset.plcinta==='resumen'&&!q('.pl-der .pjperm')&&!q('.pl-der [data-pjrol]'));
    ok('jugador: ve a los personajes de la campaña y puede abrir su hoja',qa('#pj-body .pl-fila').length>=3&&!!q('#pj-body a.pl-fila[href="#personajes/c1"]'));
    ok('jugador: sin aviso de cambios pendientes en la lista',!q('.pjcambios')&&!q('.pl-tela-c'));
    Store.campaigns.setRol(Store.campaigns.active(),'master');navRev();
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  ${FIN}`;
// Sin ningún personaje: entrar abre ya el selector de método; cancelar deja el libro vacío (sin volver a abrirlo)
const TAIL_VACIO=`<script>
(async()=>{${COMUN}
  try{
    await wait(1200);await cierraAcceso();
    if(!pjCargado)pjLoad();
    ok('se empieza sin personajes',PJ.length+PJC.length===0);
    await go('#personajes');
    ok('entrar abre el selector de los tres métodos y no hay libro',pjEdit==='new'&&qa('#pj-body .pjmet-op').length===3&&!q('.pl-libro'));
    await click('#pj-body [data-act="pjcancel"]',500);
    ok('cancelar deja el libro vacío: las dos secciones con su aviso y sin filas',!!q('.pl-libro')&&qa('.pl-fila').length===0&&q('.pl-izq').textContent.includes('Aún no hay personajes en esta campaña.')&&q('.pl-izq').textContent.includes('Todavía no has creado ninguno.'));
    ok('el panel de la derecha invita a crear el primero, con «+ Nuevo personaje», «Importar» y «Hoja en blanco»',q('.pl-ult').textContent.includes('crea tu primer personaje')&&!!q('.pl-der [data-act="pjnew"]')&&!!q('.pl-der [data-act="pjimport"]')&&!!q('.pl-der [data-act="pjprintblank"]'));
    ok('las cifras están a cero y la cuenta dice 0 personajes',qa('.pl-cifras dd').slice(0,3).every(d=>d.textContent.trim()==='0')&&q('#pl-n').textContent.includes('0 personajes'));
    await wait(600);
    ok('y no se vuelve a abrir solo',pjEdit===null&&qa('#pj-body .pjmet-op').length===0);
    await typeIn('#pl-q','lyra');
    ok('buscar en el libro vacío avisa de que nada coincide',!q('#pl-sinres').hidden);
    await click('.pl-der [data-act="pjnew"]',500);
    ok('«+ Nuevo personaje» del panel abre otra vez el selector',pjEdit==='new'&&qa('#pj-body .pjmet-op').length===3);
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  ${FIN}`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__plib.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    if(u==='/__plibv.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(headVacio,TAIL_VACIO));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

const pasada=(nombre,w,h,pagina,minimo)=>testNav(nombre,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:150000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-plib-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,`--window-size=${w},${h}`,'--virtual-time-budget=90000','--dump-dom',`http://127.0.0.1:${port}/${pagina}`],{maxBuffer:64<<20,timeout:140000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=minimo,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
pasada('lista de Personajes como libro a 1440×900: secciones, búsqueda, cintas, abrir hoja, nuevo, vista previa y jugador',1440,900,'__plib.html',38);
pasada('lista de Personajes como libro a 390×844 (una columna)',390,844,'__plib.html',38);
pasada('lista de Personajes sin personajes: el selector se abre solo y, al cancelar, el libro sale vacío',1440,900,'__plibv.html',8);
