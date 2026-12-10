// D8: la herramienta de Tablas aleatorias (crear, editar, tirar, duplicar, borrar, tablas de módulo) vive en su libro, #compendio/tablas, y la
// pantalla de antes, #tablas, ya no existe: todos los enlaces llevan al libro y los marcadores antiguos (#tablas, #tablas/<id>, #tablas/<ruta>)
// se redirigen a él. Solo máster: el jugador no entra. Dos pasadas: 1440×900 (dos páginas) y 390×844 (una página).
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

test('la pantalla #view-tablas ya no existe y todo lo que apuntaba a #tablas lleva al libro',()=>{
  assert.ok(!PAGE.includes('id="view-tablas"'),'queda #view-tablas');
  assert.ok(!/\$\('#tb-(list|count)'\)/.test(PAGE),'quedan referencias a #tb-list o #tb-count');
  assert.ok(!/href="#tablas"/.test(PAGE)&&!/href:\s*k==='tablas'\s*\?\s*'#tablas'/.test(PAGE),'queda un enlace a #tablas');
  assert.match(PAGE,/if\(r\.page==='tablas'\)\{[^\n]*location\.replace\('#compendio\/tablas'/,'falta el alias de la ruta antigua');
  assert.ok(!/const pages=\[[^\]]*'tablas'/.test(PAGE),'«tablas» sigue entre las pantallas');
  assert.match(PAGE,/const libs=ctabs\(\)\.map\(\(\[k,l\]\)=>\(\{k,l,href:'#compendio\/'\+k\}\)\)/,'los lomos de la portada enlazan #compendio/<apartado>');
  assert.ok(PAGE.includes('a.href=fichaHref(\'tablas\',tb.n)'),'«Ver tabla» de los dados abre la tabla en su libro');
  assert.ok(PAGE.includes('data-grdm="tablas">${tbs.length?\'Todas las tablas\':\'Ir a Tablas\'}'),'el menú de dados conserva «Todas las tablas»');
  assert.match(PAGE,/Se edita en su <a href="\$\{fichaHref\('tablas',x\.n\)\}">libro de Tablas aleatorias<\/a>/,'el texto «Se edita en…» enlaza el libro');
});

test('la herramienta pasa en el libro por tbEntrada: el aviso de «sin cuenta» también sale en el índice de la vista de una página y ya no hay tablas de ejemplo',()=>{
  assert.match(PAGE,/function tbAvisoLocal\(\)\{[\s\S]*?class="quietnote localwarn"[\s\S]*?data-act="lwhide"/);
  assert.match(PAGE,/<div class="tbind">\$\{tbAvisoLocal\(\)\}<\/div>/,'el índice vacío ofrece el aviso');
  assert.ok(!/tbexamples|exampleTables|Crear tablas de ejemplo/.test(PAGE),'quedan restos de las tablas de ejemplo');
  assert.match(PAGE,/@media \(min-width:900px\)\{[^\n]*\.gk-izq \.tbind\{display:none\}\}/,'.tbind solo se ve con una página (≤899px)');
});

const STORE={};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
// Dentro del guion no hay barras invertidas ni plantillas: se lanza igual desde un guion suelto.
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)],go=async h=>{location.hash=h;await wait(700);};
  const vis=e=>!!e&&!!(e.offsetWidth||e.offsetHeight);
  const click=async(sel,ms)=>{const b=typeof sel==='string'?(qa(sel).find(vis)||q(sel)):sel;if(!b)throw new Error('no hay '+sel);b.click();await wait(ms||500);};
  const typeIn=async(sel,v)=>{const i=typeof sel==='string'?q(sel):sel;if(!i)throw new Error('no hay '+sel);i.focus();i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));await wait(100);};
  const changeIn=async(sel,v)=>{const i=typeof sel==='string'?q(sel):sel;if(!i)throw new Error('no hay '+sel);i.focus();i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));await wait(600);};
  const guardadas=()=>JSON.parse(localStorage.getItem('combat-tables-v1')||'[]')||[];
  const filas=()=>qa('#cm-list tr.sprow').map(r=>r.textContent.replace(/\\s+/g,' ').trim());
  const confirma=async sel=>{for(let n=0;n<4;n++){await click(sel,300);if(!q('#cpop').hidden)break;}   // la confirmación se cierra sola con cualquier scroll o resize: si se cerró, se vuelve a pedir
    const y=q('#cpop [data-cp="yes"]');if(!y)throw new Error('no sale la confirmación');y.click();await wait(700);};
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=document.getElementById('intro');if(it)it.hidden=true;await wait(100);}
    PREFS.efectos=false;   // desde 900 px el cambio de libro lleva su efecto (cierre y apertura, o el tope de 3,5 s con el tiempo virtual): el flujo va sin Efectos, con el cambio en el acto
    // ---- el libro vacío: portadilla (dos páginas) o índice (una), con el aviso de «sin cuenta» y sin ejemplos
    await go('#compendio/tablas');
    ok('#compendio/tablas es el libro de Tablas, sin la pantalla de antes',!!q('#view-compendio .gk-libro[data-gklibro="tablas"]')&&!q('#view-tablas'));
    ok('sin tablas: «+ Nueva tabla» (el + del índice) a la vista y ningún botón de tablas de ejemplo',vis(q('#cm-new[data-act="tbnew"]'))&&!q('[data-act="tbexamples"]')&&!/ejemplo/i.test(q('#view-compendio').textContent));
    ok('y el aviso de «sin cuenta» con «Entrar para guardarlo» y su cierre',qa('#view-compendio .localwarn').some(vis)&&qa('#view-compendio .localwarn [data-act="acopen"]').some(vis));
    /* tres tablas propias, sembradas (antes salían de «Crear tablas de ejemplo») */
    {const ns='Nombre',ap='Apellido',ob='Objeto',qn='Quién',qh='Qué hace';
     TABLES.push(tbMake('Nombres de aventureros',10,[ns,ap],{[ns]:['Aldric','Bram','Corwin','Darian','Edric','Faelan','Garrick','Halvar','Ivo','Jareth'],[ap]:['Draven','Mornak','Velkar','Ostrel','Brannoc','Kesterly','Vael','Duskar','Harrow','Ilvane']},'{'+ns+'} {'+ap+'}'),
       tbMake('Botín de bolsillo',6,[ob],{[ob]:['{1d4} po','{2d6} pp','{3d10} pc y una llave oxidada','Un dado de hueso tallado','Una gema que vale {1d4}0 po','Un mapa a medio quemar']},'{'+ob+'}'),
       tbMake('Encuentro en el camino',6,[qn,qh],{[qn]:['{1d4} bandidos','Un mercader y su mula','{1d6} lobos','Una patrulla de la guardia','Un peregrino herido','Un goblin perdido'],[qh]:['bloquea el paso','pide ayuda','huye de algo peor','vigila desde los árboles','ofrece un trato','os sigue en silencio']},'{'+qn+'} {'+qh+'}.'));
     saveTables();}
    await go('#inicio');await go('#compendio/tablas');   /* otra ruta y vuelta: el libro se repinta con las tablas sembradas */
    ok('con tres tablas propias sembradas el índice las lista y sigue sin haber ejemplos',TABLES.length===3&&guardadas().length===3&&filas().length===3&&!q('[data-act="tbexamples"]'));
    // ---- un módulo con dos tablas (solo lectura)
    importModule(JSON.stringify({modulo:'Manual de tablas de prueba',abrev:'MTP',version:'1.0',licencia:'CC-BY-4.0',tablas:[
      {n:'Clima de montaña',formato:'',modo:'columna',columnas:{Clima:['Niebla','Viento','Nieve','Sol']}},
      {n:'Rumores del puerto',formato:'{Quién}: {Qué}',modo:'fila',columnas:{'Quién':['Un marino','Una mercader','Un niño'],'Qué':['vio un kraken','perdió su barco','busca trabajo']}}]}),'mtp.json');
    await wait(900);await go('#compendio/tablas');
    ok('el índice junta las propias y las del módulo (5), con el dado de cada una',filas().length===5&&filas().every(f=>/d[0-9]+/.test(f))&&MODTB.length===2);
    ok('el + del índice sigue siendo «+ Nueva tabla»',q('#cm-new').dataset.act==='tbnew'&&q('#cm-new').title==='+ Nueva tabla');
    // ---- editar una propia
    await go('#compendio/tablas/botin-de-bolsillo');
    ok('la entrada propia trae nombre, filas, tirada, formato, fichas para insertar y el contenido',!!q('#tb-n')&&!!q('#tb-rows')&&!!q('#tb-mode')&&!!q('#tb-fmt')&&qa('[data-act="tbchip"]').length>=3&&qa('[data-tbc]').length===6&&!!q('#tbf-text'));
    ok('con Duplicar y Borrar tabla con nombre accesible',!!q('#gk-ent [data-act="tbdup"][aria-label="Duplicar"]')&&!!q('#gk-ent [data-act="tbdel"][aria-label="Borrar tabla"]')&&q('#gk-ent [data-act="tbdel"]').hasAttribute('data-confirm'));
    await click('#tb-main [data-act="tbroll"][data-k="1"]');await click('#tb-main [data-act="tbroll"][data-k="5"]');
    ok('tirar ×1 y ×5 llena el historial (6) con la última arriba y en la cartela doble',qa('#tb-res li').length===6&&qa('#tb-res li:first-child .tbout').length===1&&getComputedStyle(q('#tb-res li:first-child')).borderTopStyle==='double'&&q('#tb-res').getAttribute('aria-live')==='polite');
    await click('#tb-main [data-act="tbroll"][data-k="10"]');
    ok('×10 suma diez y no pasa de 60',qa('#tb-res li').length===16);
    await click('#tb-main [data-act="tbclearhist"]');
    ok('Limpiar vacía el historial',qa('#tb-res li').length===0&&!q('[data-act="tbclearhist"]'));
    await changeIn('#tb-n','Botín editado');
    ok('renombrar cambia la ruta del libro (sin otra entrada en Atrás), el título y el índice',location.hash==='#compendio/tablas/botin-editado'&&q('#gk-ent .tbent>h3').textContent==='Botín editado'&&filas().some(f=>f.indexOf('Botín editado')===0)&&guardadas().some(t=>t.n==='Botín editado'));
    await changeIn('#tb-n','Clima de montaña');
    ok('un nombre ya usado (también por una de módulo) se queda con un número y lo avisa',location.hash==='#compendio/tablas/clima-de-montana-2'&&TABLES.some(t=>t.n==='Clima de montaña 2'));
    await changeIn('#tb-n','Botín editado');
    await typeIn('[data-tbc][data-r="0"]','10 po');await wait(500);
    ok('una celda se guarda sola, sin repintar el editor',guardadas().find(t=>t.n==='Botín editado').cells[TABLES.find(t=>t.n==='Botín editado').cols[0].id][0]==='10 po'&&document.activeElement===q('[data-tbc][data-r="0"]'));
    await changeIn('#tb-rows','8');
    ok('filas = dado: 8 filas y d8 en el título de la tirada',qa('[data-tbc]').length===8&&q('#tb-main [data-act="tbroll"][data-k="1"]').textContent.indexOf('d8')>=0);
    await changeIn('#tb-mode','row');await changeIn('#tb-fmt','{Objeto}!');
    ok('la tirada por fila y el formato se guardan',TABLES.find(t=>t.n==='Botín editado').mode==='row'&&guardadas().find(t=>t.n==='Botín editado').fmt==='{Objeto}!');
    await click('#tb-main [data-act="tbaddcol"]');
    ok('+ Columna añade una (la quitan las ✕ con confirmación)',qa('[data-tbcol]').length===2&&qa('[data-act="tbdelcol"]').length===2);
    await changeIn(qa('[data-tbcol]')[0],'Cosa');
    ok('renombrar una columna cambia su {nombre} en el formato',TABLES.find(t=>t.n==='Botín editado').fmt==='{Cosa}!');
    await confirma('[data-act="tbdelcol"][data-confirm]');
    ok('quitar una columna la borra y, con una sola, ya no hay ✕',qa('[data-tbcol]').length===1&&qa('[data-act="tbdelcol"]').length===0);
    q('#tb-main .tbfill').open=true;
    await typeIn('#tbf-text','a\\nb\\nc');await click('#tb-main [data-act="tbfill"]',700);
    ok('rellenar pegando una lista ajusta las filas a la lista (3)',qa('[data-tbc]').length===3&&TABLES.find(t=>t.n==='Botín editado').cells[TABLES.find(t=>t.n==='Botín editado').cols[0].id].slice(0,3).join()==='a,b,c');
    {const c=q('[data-tbc][data-r="0"]');c.focus();c.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
     ok('Intro en una celda baja a la fila siguiente (Mayús+Intro, sube)',document.activeElement===q('[data-tbc][data-r="1"]'));
     document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',shiftKey:true,bubbles:true,cancelable:true}));
     ok('y con Mayús sube',document.activeElement===q('[data-tbc][data-r="0"]'));}
    // ---- duplicar y borrar
    const n0=TABLES.length;await click('#gk-ent [data-act="tbdup"]',800);
    ok('Duplicar crea «(copia)» con nombre libre y la abre',TABLES.length===n0+1&&location.hash==='#compendio/tablas/botin-editado-copia'&&!!q('#tb-n'));
    await confirma('#gk-ent [data-act="tbdel"]');
    ok('Borrar tabla pide confirmación, la quita y el libro vuelve a su portadilla/índice',TABLES.length===n0&&location.hash==='#compendio/tablas'&&guardadas().length===n0&&!q('#tb-n'));
    // ---- tabla de módulo: solo lectura
    await go('#compendio/tablas/rumores-del-puerto');
    ok('la tabla de módulo no se edita: sin nombre, filas ni borrar; con «Duplicar para editarla» y la fuente',!q('#tb-n')&&!q('#tb-rows')&&!q('[data-act="tbdel"]')&&!q('[data-tbc]')&&!!q('.tbro')&&q('#gk-ent [data-act="tbdup"]').title==='Duplicar para editarla'&&/Fuente: Manual de tablas de prueba/.test(q('.cmsrc').textContent));
    await click('#tb-main [data-act="tbroll"][data-k="5"]');
    ok('se puede tirar en ella (×5) y copiar o limpiar la tirada',qa('#tb-res li').length===5&&qa('#tb-res [data-act="tbcopy"]').length===5&&/: /.test(q('#tb-res li').textContent));
    await click('#gk-ent [data-act="tbdup"]',900);
    ok('«Duplicar para editarla» saca una copia propia editable',location.hash==='#compendio/tablas/rumores-del-puerto-copia'&&!!q('#tb-n')&&TABLES.some(t=>t.n==='Rumores del puerto (copia)'));
    // ---- los viejos marcadores
    for(const [de,a] of [['#tablas','#compendio/tablas'],['#tablas/'+TABLES[0].id,'#compendio/tablas/'+slugOf(TABLES[0].n)],['#tablas/rumores-del-puerto','#compendio/tablas/rumores-del-puerto'],['#tablas/inexistente','#compendio/tablas/inexistente']]){
      await go(de);ok('la ruta antigua '+de.slice(0,22)+' lleva a '+a.slice(0,40),location.hash===a);}
    ok('Tablas cuenta en el bloque Compendio de la barra (la pantalla ya no es de Utilidades)',!!q('.pagenav a.main.on[href="#compendio"]'));
    // ---- los enlaces que apuntaban a #tablas
    await go('#utilidades');
    ok('Utilidades: la tarjeta y la subsección de la barra enlazan el libro',!!q('#view-utilidades a.ucard[href="#compendio/tablas"]')&&!!q('.pagenav a.sub[href="#compendio/tablas"]')&&!q('a[href="#tablas"]'));
    await go('#inicio');
    ok('portada: el chip de Tablas enlaza el libro',qa('#view-inicio a[href="#compendio/tablas"]').length>=1&&!q('#view-inicio a[href="#tablas"]'));
    // ---- sin desbordar
    await go('#compendio/tablas/botin-editado');
    ok('sin desborde horizontal con el editor abierto',document.documentElement.scrollWidth<=innerWidth+1);
    // ---- el jugador no tiene tablas
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');navRev();jugNav();
    await go('#compendio/tablas');
    ok('el jugador no entra en el libro de Tablas: la ruta le lleva a Conjuros',location.hash==='#compendio/conjuros'&&!ctabs().some(x=>x[0]==='tablas'));
    await go('#tablas');
    ok('ni por la ruta antigua #tablas: vuelve a Inicio',location.hash==='#inicio');
    await go('#tablas/rumores-del-puerto');
    ok('ni por #tablas/<ruta>',location.hash==='#inicio'||location.hash==='#compendio/conjuros');
    await go('#utilidades');
    ok('Utilidades no le enseña la tarjeta de Tablas ni la barra su enlace',qa('#view-utilidades a.ucard[href="#compendio/tablas"]').every(a=>a.hidden)&&qa('.pagenav a[href="#compendio/tablas"]').every(a=>a.hidden));
    Store.campaigns.setRol(Store.campaigns.active(),'master');navRev();jugNav();
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__tablas.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

const pasada=(nombre,w,h)=>testNav(nombre,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:150000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-tabl-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,`--window-size=${w},${h}`,'--virtual-time-budget=90000','--dump-dom',`http://127.0.0.1:${port}/__tablas.html`],{maxBuffer:64<<20,timeout:140000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=35,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
pasada('libro de Tablas a 1440×900: crear, editar, tirar, duplicar, borrar, módulo, rutas antiguas y jugador',1440,900);
pasada('libro de Tablas a 390×844 (una página)',390,844);
