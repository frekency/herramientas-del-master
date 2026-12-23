// Marcapáginas del compendio (js/compendio/marcapaginas-core.js y su uso en js/compendio/compendio-libros.js):
//  - lógica pura: forma {libro: [slug…]}, limpieza de datos ajenos, alternar, tope de 200 en total y sin mutar lo que entra
//  - por texto: el botón ya no está «aún no disponible» ni desactivado en ninguna de las seis plantillas, cada libro lleva su casilla «Solo marcados»,
//    el núcleo está registrado (index.html, sw.js), se guardan en las preferencias de la cuenta (sin clave ni SQL nuevos) y no quedan restos del hueco
//  - en el navegador: marcar y desmarcar la entrada abierta (aria-pressed, ★, aviso, preferencias), ★ en la fila y cuenta del índice, «Solo marcados»
//    (con su filtro activo y «Limpiar filtros»), cambio de otro dispositivo (hdm-prefs), entradas que ya no existen, tope y reinicio de la casilla al
//    cambiar de apartado en #view-compendio.
// Escrito sin ejecutar (el Sr. Soto lanza la suite al hacer commit). El flujo de navegador necesita Edge o Chrome (variable BROWSER) y el manual del
// jugador en datos/privado; si no están, se salta.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,PAGE,INDEX_COMPLETO,read,MANUAL_JS,testNav} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)

function cargar(){
  const m=PAGE.match(/<script id="marcapaginas-core">([\s\S]*?)<\/script>/);
  assert.ok(m,'falta <script id="marcapaginas-core"> en index.html');
  const window={};new Function('window',m[1])(window);return window.Marcapaginas;
}
const M=cargar();
const lleno=(n,libro='conjuros')=>({[libro]:Array.from({length:n},(_,i)=>'s'+i)});

test('norm: solo libros y slugs válidos, sin repetidos; lo ajeno se descarta y nunca revienta',()=>{
  assert.equal(M.MAX,200);
  for(const x of [null,undefined,'x',3,[],[1]])assert.deepEqual(M.norm(x),{});
  assert.deepEqual(M.norm({conjuros:['bola-de-fuego','bola-de-fuego','luz'],criaturas:'lobo',armas:[],Mal:['a'],'1x':['a'],__proto__x:['a']}),{conjuros:['bola-de-fuego','luz']});
  assert.deepEqual(M.norm({conjuros:['ok','Con Mayúsculas','con_guion_bajo','',3,null,'x'.repeat(121),'a'.repeat(120)]}),{conjuros:['ok','a'.repeat(120)]});
  const o=JSON.parse('{"__proto__":["a"],"constructor":["a"],"conjuros":["a"]}');
  assert.deepEqual(M.norm(o),{conjuros:['a']},'ni __proto__ ni constructor valen como libro');
  assert.equal(Object.getPrototypeOf(M.norm(o)),Object.prototype);
});

test('norm: como mucho 200 en total entre todos los libros (se quedan los primeros)',()=>{
  const r=M.norm({conjuros:lleno(150).conjuros,criaturas:lleno(150,'x').x});
  assert.equal(M.total(r),200);assert.equal(r.conjuros.length,150);assert.equal(r.criaturas.length,50);
  assert.equal(M.total(M.norm(lleno(1000))),200);
});

test('tiene, lista y cuantos: lectura sin efectos y sin fallar con libros raros',()=>{
  const m={conjuros:['a','b'],armas:['c']};
  assert.equal(M.tiene(m,'conjuros','a'),true);assert.equal(M.tiene(m,'conjuros','c'),false);assert.equal(M.tiene(m,'armas','c'),true);
  assert.equal(M.tiene(m,'constructor','a'),false);assert.equal(M.tiene(m,'__proto__','a'),false);assert.equal(M.tiene(null,'conjuros','a'),false);
  assert.deepEqual(M.lista(m,'conjuros'),['a','b']);assert.notEqual(M.lista(m,'conjuros'),m.conjuros,'una copia');
  assert.deepEqual(M.lista(m,'nada'),[]);assert.equal(M.cuantos(m,'conjuros'),2);assert.equal(M.total(m),3);assert.equal(M.total(null),0);
});

test('alterna: marca, desmarca, quita la clave del libro al vaciarse y no muta lo que entra',()=>{
  const m0={conjuros:['a']},c0=JSON.stringify(m0);
  let r=M.alterna(m0,'conjuros','b');
  assert.deepEqual(r,{m:{conjuros:['a','b']},on:true,lleno:false});assert.equal(JSON.stringify(m0),c0,'el objeto de entrada no cambia');
  r=M.alterna(r.m,'armas','espada');assert.deepEqual(r.m,{conjuros:['a','b'],armas:['espada']});assert.equal(r.on,true);
  r=M.alterna(r.m,'conjuros','a');assert.deepEqual(r,{m:{conjuros:['b'],armas:['espada']},on:false,lleno:false});
  r=M.alterna(r.m,'armas','espada');assert.deepEqual(r.m,{conjuros:['b']},'sin entradas, el libro desaparece');
  r=M.alterna(r.m,'conjuros','b');assert.deepEqual(r,{m:{},on:false,lleno:false});
  assert.deepEqual(M.alterna(undefined,'conjuros','a'),{m:{conjuros:['a']},on:true,lleno:false},'sin nada guardado también vale');
});

test('alterna: libro o slug que no valen no cambian nada',()=>{
  for(const [l,s] of [['','a'],['conjuros',''],['Conjuros','a'],['conjuros','A b'],['__proto__','a'],[3,'a'],['conjuros',null]]){
    const r=M.alterna({armas:['x']},l,s);assert.deepEqual(r,{m:{armas:['x']},on:false,lleno:false},JSON.stringify([l,s]));}
});

test('tope: con 200 no se puede marcar otra (aunque sea de otro libro), pero sí desmarcar',()=>{
  const m=lleno(200);
  let r=M.alterna(m,'conjuros','nueva');assert.deepEqual([r.on,r.lleno],[false,true]);assert.equal(M.total(r.m),200);assert.ok(!M.tiene(r.m,'conjuros','nueva'));
  r=M.alterna(m,'criaturas','lobo');assert.deepEqual([r.on,r.lleno],[false,true],'el tope es de todos los libros juntos');
  r=M.alterna(m,'conjuros','s7');assert.deepEqual([r.on,r.lleno],[false,false]);assert.equal(M.total(r.m),199);
  r=M.alterna(r.m,'criaturas','lobo');assert.deepEqual([r.on,r.lleno],[true,false],'al quedar sitio, vuelve a dejar');assert.equal(M.total(r.m),200);
  assert.equal(M.alterna({conjuros:Array.from({length:199},(_,i)=>'s'+i)},'conjuros','ultima').on,true,'la 200 sí cabe');
});

test('forma guardada: JSON estable e ida y vuelta sin cambios',()=>{
  const m={conjuros:['bola-de-fuego','luz'],criaturas:['lobo'],objetos:['espada-larga-1']};
  assert.deepEqual(M.norm(JSON.parse(JSON.stringify(m))),m);
});

test('por texto: botón activo y con su etiqueta, casilla «Solo marcados» y nada de «aún no disponible» en las seis plantillas',()=>{
  const libros={compendio:'gk-marcados',conjuros:'gk-marcados-conjuros',criaturas:'gk-marcados-criaturas',armas:'gk-marcados-armas',referencia:'gk-marcados-referencia',homebrew:'gk-marcados-homebrew'};
  for(const [k,id] of Object.entries(libros)){
    const t=read('js/compendio/plantilla-vista-'+k+'.js');
    const b=/<button[^>]*data-gkmarca[^>]*>/.exec(t);assert.ok(b,k+': falta el botón del marcapáginas');
    assert.ok(/\bhidden\b/.test(b[0])&&!/\bdisabled\b/.test(b[0]),k+': oculto hasta que haya entrada, y nunca desactivado');
    assert.ok(/aria-pressed="false"/.test(b[0])&&/aria-label="Marcapáginas"/.test(b[0])&&/title="Marcar con marcapáginas"/.test(b[0]),k+': aria-pressed real, nombre fijo y título');
    assert.ok(!/no disponible/i.test(t),k+': queda «no disponible»');
    assert.ok(t.includes('<label class="chk"><input type="checkbox" id="'+id+'" data-gkmarcados> Solo marcados</label>'),k+': falta la casilla «Solo marcados»');
    assert.ok(t.indexOf('data-gkmarcados')<t.indexOf('data-gklimpia'),k+': la casilla va dentro del panel de filtros, antes de «Limpiar filtros»');
  }
  assert.equal((INDEX_COMPLETO.match(/<input type="checkbox" id="gk-marcados[^"]*" data-gkmarcados>/g)||[]).length,6,'una casilla por libro con su vista');
});

test('por texto: sin restos del hueco (gkMarcapaginas, glifo) y los marcapáginas viven en las preferencias de la cuenta, sin clave ni SQL nuevos',()=>{
  const lib=read('js/compendio/compendio-libros.js'),cm=read('js/compendio/compendio.js');
  assert.ok(!/gkMarcapaginas|Hueco para los marcapáginas|aún sin usar/.test(lib+cm),'queda algo del hueco');
  assert.ok(!/glifo/.test(cm),'el glifo de LIBROS_CM era solo del hueco (el botón es ☆/★)');
  assert.match(lib,/PREFS\.marcasCompendio/);assert.match(lib,/Store\.set\(PREFKEY,JSON\.stringify\(PREFS\)\)/,'se guarda donde las preferencias (viajan con la cuenta)');
  assert.match(lib,/toast\('No se pudo guardar'\)/,'si no se puede guardar, avisa como los demás guardados');
  assert.match(lib,/Store\.campaigns\.vista\(\)/,'viendo como un jugador no se tocan los del máster');
  assert.match(lib,/document\.addEventListener\('hdm-prefs'/,'lo que llega de otro dispositivo se repinta');
  const claves=read('js/cuenta/claves-cuenta.js');
  assert.ok(!/marca/i.test(claves),'no es una clave de datos_usuario nueva: no hace falta SQL');
  assert.ok(!existsSync(path.join(ROOT,'supabase','marcapaginas-compendio.sql')),'sin SQL: viaja en «preferencias», ya admitida por datos_usuario');
});

test('por texto: el núcleo es un script clásico registrado en index.html y precargado en sw.js, y cada libro filtra con «Solo marcados»',()=>{
  assert.match(read('index.html'),/<script id="marcapaginas-core" src="js\/compendio\/marcapaginas-core\.js"><\/script>/);
  assert.ok(read('sw.js').includes("'js/compendio/marcapaginas-core.js'"));
  assert.ok(!/\b(import|export)\b/.test(read('js/compendio/marcapaginas-core.js').replace(/\/\*[\s\S]*?\*\//,'')),'sin import ni export: es un núcleo clásico');
  for(const [f,tab] of [['js/compendio/compendio-conjuros.js','conjuros'],['js/compendio/compendio-criaturas.js','criaturas'],['js/compendio/compendio.js','cmTab'],['js/personajes/inventario.js','armas']])
    assert.match(read(f),new RegExp('gkMarcadas\\(\'?'+tab+'\'?\\)'),f+' filtra con «Solo marcados»');
  const rg=read('js/compendio/reglas.js');assert.match(rg,/gkMarcadas\('referencia'\)/);assert.match(rg,/gkMarcadas\('homebrew'\)/);
});

// ---------------- navegador ----------------
const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const hasta=async(f,ms=4000)=>{const t0=Date.now();for(;;){let v=false;try{v=f();}catch{}if(v)return true;if(Date.now()-t0>ms)return false;await wait(40);}};
  const ir=async(h,f)=>{const p=location.hash===h?null:new Promise(r=>addEventListener('hashchange',r,{once:true}));location.hash=h;if(p)await Promise.race([p,wait(2000)]);await wait(0);return hasta(()=>location.hash===h&&(!f||f()));};
  const marca=v=>document.querySelector('#view-'+v+' [data-gkmarca]');
  const guardado=()=>{try{return JSON.parse(Store.get(PREFKEY)||'{}').marcasCompendio;}catch{return 'error';}};
  const estrellas=s=>document.querySelectorAll(s+' td.gk-est').length;
  const cuenta=v=>document.querySelector('#view-'+v+' [data-gkcuenta]').textContent;
  try{
    await wait(1200);
    PREFS.bandejaDados=false;PREFS.efectos=false;
    ${MANUAL_JS}
    await ir('#compendio/conjuros',()=>VS_RES.length>50);
    const n0=VS_RES[2].n,s0=slugOf(n0),n1=VS_RES[5].n,s1=slugOf(n1);
    const fila=n=>document.querySelector('#vs-list tr.sprow[data-i="'+VS_RES.findIndex(x=>x.n===n)+'"]');
    ok('sin entrada abierta, el botón del marcapáginas no se ve',!!marca('conjuros')&&marca('conjuros').hidden);
    await ir(fichaHref('conjuros',n0),()=>!!document.querySelector('#gk-ent-conjuros .sb'));
    const b=marca('conjuros');
    ok('con una entrada abierta el botón sale: activo, sin marcar, ☆ y con su título',!!b&&!b.hidden&&!b.disabled&&b.getAttribute('aria-pressed')==='false'&&b.textContent.trim()==='☆'&&b.title==='Marcar con marcapáginas'&&b.getAttribute('aria-label')==='Marcapáginas');
    b.click();await wait(150);
    ok('marcar: aria-pressed, ★, título nuevo y aviso para el lector',b.getAttribute('aria-pressed')==='true'&&b.textContent.trim()==='★'&&b.title==='Quitar el marcapáginas'&&/con marcapáginas/.test(document.querySelector('#view-conjuros [data-gkaviso]').textContent));
    ok('queda en las preferencias (memoria y almacén), solo con la clave de la entrada',JSON.stringify(PREFS.marcasCompendio)===JSON.stringify({conjuros:[s0]})&&JSON.stringify(guardado())===JSON.stringify({conjuros:[s0]}));
    await ir('#compendio/conjuros',()=>!!document.querySelector('#vs-list tr.sprow'));
    ok('en el índice, su fila lleva la ★ con texto para el lector, y solo ella',!!fila(n0)&&!!fila(n0).querySelector('td.gk-est')&&/Con marcapáginas/.test(fila(n0).querySelector('td.gk-est').textContent)&&estrellas('#vs-list')===1);
    ok('la cuenta del libro dice cuántas hay',/ · 1 con marcapáginas/.test(cuenta('conjuros')));
    const ch=document.getElementById('gk-marcados-conjuros'),todos=VS_RES.length;
    ch.checked=true;ch.dispatchEvent(new Event('change',{bubbles:true}));await wait(200);
    ok('«Solo marcados»: el índice deja solo la marcada, con su filtro activo en los chips y en el botón de filtros',VS_RES.length===1&&VS_RES[0].n===n0&&/Solo marcados/.test(document.querySelector('#view-conjuros [data-gkchips]').textContent)&&/1 activo/.test(document.querySelector('#view-conjuros [data-gkfiltros]').getAttribute('aria-label')));
    document.querySelector('#view-conjuros [data-gklimpia]').click();await wait(200);
    ok('«Limpiar filtros» quita «Solo marcados» y vuelve toda la lista',!ch.checked&&VS_RES.length===todos);
    // otro marcapáginas, y desmarcar el primero con «Solo marcados» puesto: el índice se rehace sin él
    await ir(fichaHref('conjuros',n1),()=>!!document.querySelector('#gk-ent-conjuros .sb'));
    marca('conjuros').click();await wait(150);
    ok('dos marcapáginas en el mismo libro, en el orden en que se pusieron',JSON.stringify(PREFS.marcasCompendio)===JSON.stringify({conjuros:[s0,s1]}));
    ch.checked=true;ch.dispatchEvent(new Event('change',{bubbles:true}));await wait(200);
    ok('«Solo marcados» con la entrada abierta: salen las dos',VS_RES.length===2);
    marca('conjuros').click();await wait(200);
    ok('desmarcar la abierta con el filtro puesto la saca del índice y el botón vuelve a ☆',VS_RES.length===1&&VS_RES[0].n===n0&&marca('conjuros').getAttribute('aria-pressed')==='false'&&marca('conjuros').textContent.trim()==='☆');
    ch.checked=false;ch.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);
    await ir(fichaHref('conjuros',n0),()=>!!document.querySelector('#gk-ent-conjuros .sb'));
    marca('conjuros').click();await wait(150);
    ok('desmarcar la última quita la clave de las preferencias y del almacén',PREFS.marcasCompendio===undefined&&guardado()===undefined&&marca('conjuros').getAttribute('aria-pressed')==='false');
    // lo que llega de otro dispositivo (spRehidratar pone PREFS y avisa con hdm-prefs) y entradas que ya no existen
    PREFS.marcasCompendio={conjuros:[s0,'no-existe-en-ningun-modulo'],criaturas:['tampoco-existe']};document.dispatchEvent(new CustomEvent('hdm-prefs'));await wait(200);
    ok('llega un marcapáginas de otro dispositivo: el botón de la entrada abierta se pone solo',marca('conjuros').getAttribute('aria-pressed')==='true');
    await ir('#compendio/conjuros',()=>!!document.querySelector('#vs-list tr.sprow'));
    ok('las entradas que ya no existen no salen en el índice ni en la cuenta, y no rompen nada',estrellas('#vs-list')===1&&/ · 1 con marcapáginas/.test(cuenta('conjuros'))&&window.__err.length===0);
    // tope: con 200 no deja marcar otra y avisa
    {const l=[];for(let i=0;i<200;i++)l.push('relleno-'+i);PREFS.marcasCompendio={homebrew:l};}
    await ir(fichaHref('conjuros',n1),()=>!!document.querySelector('#gk-ent-conjuros .sb'));
    marca('conjuros').click();await wait(150);
    ok('con 200 no se marca otra: sigue sin marcar y avisa del máximo',marca('conjuros').getAttribute('aria-pressed')==='false'&&PREFS.marcasCompendio.homebrew.length===200&&!PREFS.marcasCompendio.conjuros&&/Ya tienes 200 marcapáginas/.test(document.getElementById('toast').textContent));
    delete PREFS.marcasCompendio;
    // Referencia y el resto de libros usan lo mismo
    await ir('#referencia',()=>QR_RES.length>50);
    const nr=QR_RES[3].n,sr=slugOf(nr);
    await ir(fichaHref('referencia',nr),()=>!!document.querySelector('#gk-ent-referencia .sb'));
    marca('referencia').click();await wait(150);
    ok('Referencia rápida: se marca y queda con la clave de su libro',marca('referencia').getAttribute('aria-pressed')==='true'&&JSON.stringify(PREFS.marcasCompendio)===JSON.stringify({referencia:[sr]}));
    await ir('#referencia',()=>QR_RES.length>50);
    ok('Referencia rápida: su fila lleva la ★, y solo una',estrellas('#qr-body')===1);
    // #view-compendio: un mismo panel para varios libros; la casilla vuelve a empezar al cambiar de apartado
    await ir('#compendio/dotes',()=>CM_RES.length>3);
    const nd=CM_RES[1].n,sd=slugOf(nd);
    await ir(fichaHref('dotes',nd),()=>!!document.querySelector('#gk-ent .sb'));
    marca('compendio').click();await wait(150);
    ok('un apartado de #view-compendio (Dotes): se marca y se guarda bajo su apartado',JSON.stringify(PREFS.marcasCompendio.dotes)===JSON.stringify([sd])&&marca('compendio').getAttribute('aria-pressed')==='true');
    await ir('#compendio/dotes',()=>CM_RES.length>3);
    const cd=document.getElementById('gk-marcados'),tdotes=CM_RES.length;
    cd.checked=true;cd.dispatchEvent(new Event('change',{bubbles:true}));await wait(200);
    ok('Dotes con «Solo marcados»: una sola',CM_RES.length===1&&CM_RES[0].n===nd);
    await ir('#compendio/reglas',()=>CM_RES.length>3);
    ok('al cambiar de apartado la casilla vuelve apagada y el índice sale entero',!cd.checked&&CM_RES.length>3&&CM_RES.length!==1);
    await ir('#compendio/dotes',()=>CM_RES.length>3);
    ok('y al volver a Dotes sigue sin filtro, con su ★',!cd.checked&&CM_RES.length===tdotes&&estrellas('#cm-list')===1);
    ok('ningún error de JavaScript en todo el flujo',window.__err.length===0);
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__marcapaginas.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('marcapáginas del compendio: marcar, ★ en el índice, «Solo marcados», cambios de otro dispositivo, tope',{manual:true,skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-marcap-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__marcapaginas.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=22,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
