// Libro de campaña (fase 4a, tandas A1-A7): la vista #view-campana con la maqueta de libro del prototipo (prototipos/grimorio-campana.html).
// A2: Grupo (#view-jugadores) y Encuentros (#view-encuentros) se ven dentro del mismo libro; filas con cinta de color por tipo. A3: #relbar como
// cartela de latón con el anillo de 24 h solo en las páginas de campaña, y la vista previa «Lo que ven los jugadores» en la pestaña «Para los
// jugadores» de la sesión. A5: «Iniciar sesión» en el libro. A6: cuarta cinta «Opciones» (solo el máster) con lo que era la franja #sesbar,
// que ya no se pinta dentro del libro. A7: sin calendario (retirado a petición del Sr. Soto: #cp-cal, cpcaldia, cpcalmes y cpcalplan); cabecera
// de la página izquierda como la del prototipo (nombre de la campaña, título del apartado, apartados, resumen y «+ Nueva sesión», que abre un
// diálogo con la fecha), filas con chip de estado y la búsqueda (#cp-q) plegada tras una lupa. A8: quinta cinta «Resumen», la primera (fecha y
// hora del mundo y cifras de lo que ya hay; el jugador, solo lo publicado), y la barra del reloj (#relbar) ya no se pinta dentro del libro.
// Solo presentación: cuero verde con cantoneras y lomo, cinco cintas (Resumen · Jugar · Preparar · Grupo · Opciones; el jugador, Resumen, Jugar y Grupo), página
// izquierda con la lista (de 6 en 6) y derecha con la entrada abierta. Se conservan los ids y data-* de siempre (#cp-q, #cp-items, #cp-det,
// [data-cptabs], .cpseg/.cpsg/.cpt, .cplist, .cpdet, data-act="cpnew"). El CSS cuelga de html[data-estilo~="grimorio-campana"] #view-campana.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test de navegador se salta.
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

// Estático: el marcado del libro envuelve los nodos de siempre y su CSS está en su ámbito, con prefijo gc- y sin !important
test('libro de campaña: estructura y CSS en su ámbito',()=>{
  const i=PAGE.indexOf('<section class="vpage" id="view-campana"'),j=PAGE.indexOf('</section>\n\n',i);
  assert.ok(i>0&&j>i,'falta la vista de campaña');
  const v=PAGE.slice(i,j).replace(/<!--[\s\S]*?-->/g,'');   // sin los comentarios del marcado (nombran [data-cptabs] antes de la página)
  for(const s of ['class="gc-libro"','class="gc-cuero"','gc-cantonera gc-c1','gc-cantonera gc-c4','class="gc-lomo"','data-gclomo','class="cpgrid gc-pliego"',
    'class="cplist gc-pagina gc-izq"','data-cptabs','id="cp-q"','data-act="cpnew"','class="gc-cuerpo"','id="cp-items"','data-gcpie','data-gcresumen','data-gcbusca',
    'class="gc-pagina gc-der"','class="cpdet gc-scroll" id="cp-det"','class="gc-esquina"','data-cpcamp'])
    assert.ok(v.includes(s),'falta en el marcado: '+s);
  assert.ok(v.indexOf('data-cptabs')<v.indexOf('id="cp-items"')&&v.indexOf('gc-izq')<v.indexOf('data-cptabs'),'las cintas y los apartados van en la página izquierda');
  // A2: Encuentros y Grupo, cada uno con su propio libro y los ids de siempre
  const vista=id=>{const a=PAGE.indexOf('<section class="vpage" id="'+id+'"'),b=PAGE.indexOf('</section>\n\n',a);assert.ok(a>0&&b>a,'falta la vista '+id);return PAGE.slice(a,b);};
  const ve=vista('view-encuentros'),vj=vista('view-jugadores');
  for(const s of ['class="gc-libro"','class="gc-cuero"','data-gclomo','class="epgrid gc-pliego"','class="epside gc-pagina gc-izq"','data-cptabs','data-act="encnew"','id="ep-list"','id="ep-det"','class="gc-esquina"'])
    assert.ok(ve.includes(s),'falta en Encuentros: '+s);
  for(const s of ['class="gc-libro"','class="gc-cuero"','data-gclomo','class="gc-pliego"','gc-izq gc-grpizq','data-cptabs','<h2>Jugadores</h2>','id="vp-count"','data-act="pcnew"','data-act="grpnew"','data-act="openio"','id="grp-new"','id="grp-body"','gc-grpder'])
    assert.ok(vj.includes(s),'falta en Grupo: '+s);
  // sin la carcasa común de los libros (css/libro-carcasa.css): junta en sus reglas los selectores de todos los libros y cuelga del estilo base (lo mira grimorio-portada-ui)
  const css0=[...PAGE.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n'),carcasa=read('css/libro-carcasa.css');
  assert.ok(css0.includes(carcasa),'la carcasa común está en la página');
  const css=css0.replace(carcasa,'').replace(/\/\*[\s\S]*?\*\//g,'');
  const partes=sel=>{const o=[];let d=0,a='';for(const ch of sel){if(ch==='(')d++;if(ch===')')d--;if(ch===','&&!d){o.push(a);a='';}else a+=ch;}o.push(a);return o.map(x=>x.trim()).filter(Boolean);};
  const reglas=[...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(m=>/\.gc-|gc-pagina|gc-barra|--gc-/.test(m[1]+m[2])&&!/^\s*(\d+%|from|to)\s*$/.test(m[1])&&!/@property|@keyframes/.test(m[1]));
  assert.ok(reglas.length>=40,'faltan las reglas del libro ('+reglas.length+')');
  for(const [,sel] of reglas)for(const s of partes(sel))
    assert.match(s,/^html\[data-estilo~="grimorio-campana"\]/,'selector fuera de ámbito: '+s);
  assert.ok(!reglas.some(([,,b])=>/!important/.test(b)),'sin !important');
  assert.match(css,/html\[data-estilo~="grimorio-campana"\] :is\(#view-campana,#view-jugadores,#view-encuentros,[^)]*\)\{--gc-papel:#15191a;[^}]*--gc-cuero-a:#2b5240;--gc-cuero-b:#172e23;/,'la paleta verde del libro, en su ámbito');
  // A7: el libro ya no tiene calendario: ni su caja, ni sus acciones, ni su CSS, ni la función que lo pintaba
  assert.ok(!/id="cp-cal"|cpcaldia|cpcalmes|cpcalplan|cpCalSel|function cpRenderCal/.test(PAGE),'quedan restos del calendario del libro');
  assert.ok(!/\.cpcal\b|\.cpcd\b|\.cpcalsel\b|#cp-cal\b/.test(css),'queda CSS del calendario');
  assert.ok(/function cpSesNuevaHTML\(\)[\s\S]*?type="date" id="ses-nf"[\s\S]*?data-act="cpsesnueva"/.test(PAGE),'el diálogo de sesión nueva pide la fecha');
  // A8: la barra del reloj no se pinta en las páginas del libro (antes, A3, era allí la cartela de latón, ya retirada)
  assert.match(css,/html\[data-estilo~="grimorio-campana"\]:is\(\[data-page="campana"\],\[data-page="jugadores"\],\[data-page="encuentros"\]\) #relbar\{display:none\}/,'la barra del reloj no se pinta dentro del libro');
  assert.ok(!/#relbar(\.on)?(::after|>\*| \.sesinfo| \.btn)/.test(css),'quedan reglas de la cartela de latón');
  // A8: la quinta cinta «Resumen» con su propio color
  assert.match(css,/--gc-cinta-resumen:#[0-9a-f]{6};/,'token de la cinta Resumen');
  assert.match(css,/\.gc-cinta\[data-gccinta="resumen"\]\{--gc-tela:var\(--gc-cinta-resumen\)\}/,'la cinta Resumen usa su token');
  assert.match(PAGE,/const CP_GRUPOS=\[\['Resumen',\['resumen'\]\],\['Jugar',/,'Resumen es la primera cinta');
  // A6: la cuarta cinta «Opciones» con su propio color y la franja de sesión fuera del libro
  assert.match(css,/--gc-cinta-opciones:#[0-9a-f]{6};/,'token de la cinta Opciones');
  assert.match(css,/\.gc-cinta\[data-gccinta="opciones"\]\{--gc-tela:var\(--gc-cinta-opciones\)\}/,'la cinta Opciones usa su token');
  assert.match(css,/html\[data-estilo~="grimorio-campana"\]:is\(\[data-page="campana"\],\[data-page="jugadores"\],\[data-page="encuentros"\]\) #sesbar\{display:none\}/,'la franja de sesión no se pinta dentro del libro');
  // A6: la cabecera de la página respira (más relleno arriba en escritorio que en reducido)
  assert.match(css,/@media \(min-width:900px\)\{[^@]*\.gc-pagina\{padding-top:52px\}/,'relleno superior de las páginas en escritorio');
  // las clases libro-clon/-hoja/-izq/-pag/-sombra/-tapa/-velo son del motor de pase de página y cambio entre libros (estilo-cuero.css), compartido por todos los libros: no son del prototipo
  assert.ok(!/(^|[\s,{])\.(?!libro-(?:clon|hoja|izq|pag|sombra|tapa|velo)\b)(libro|cuero|pagina|cinta|cintas|pliego|lomo-grab|esquina|pager)\b/m.test(css),'clases del prototipo sin prefijo gc-');
});

// Estático: el pase de página de la campaña usa libroPasa desde 900 px sobre la página derecha (.gc-der) de la vista visible. Una fila de la
// lista (o de encuentros) solo cambia la marca y la derecha: la hoja se levanta (izqCambia:false); un apartado o una cinta cambian las dos: giro
// completo. Si el destino es otra vista (Campaña, Grupo, Encuentros), la View Transition «gc-pasa» de siempre (los clones se esconderían con la
// vista vieja). El cambio conserva repon (el desplazamiento) y enfoca (el foco); los repintados globales no tocan los clones
test('el pase de página de la campaña: libroPasa desde 900 px en la misma vista y la View Transition gc-pasa de respaldo',()=>{
  const i=PAGE.indexOf('function gcIr(a){'),f=i<0?'':PAGE.slice(i,PAGE.indexOf("document.addEventListener('click'",i));
  assert.ok(f.length>500,'falta gcIr');
  assert.match(PAGE,/import \{libroPasa,libroPuedePasar,paginaTr\} from '\.\/libro-hoja\.js';\s*import \{route\}/,'campana.js importa el motor');
  assert.match(f,/const t1=h\.split\('\/'\)\[1\]\|\|'',v1='view-'\+\(t1==='jugadores'\|\|t1==='encuentros'\?t1:'campana'\),v0=a\.closest\('\.vpage'\);/,'la vista de destino, por la ruta');
  assert.match(f,/if\(paginaTr\|\|\(libroPuedePasar\(\)&&!!v0&&v0\.id===v1\)\)\{\s*const pg=c=>\(\)=>document\.querySelector\('\.vpage:not\(\[hidden\]\) \.gc-libro'\+c\);\s*libroPasa\(\{dir,cambio:\(\)=>cambia\(\)\.then\(enfoca\),raiz:pg\(''\),der:pg\(' \.gc-der'\),izq:pg\(' \.gc-izq'\),izqCambia:!lista\}\)\.then\(gcPliega\);\s*return;\}/,
    'el motor solo en la misma vista: fila, la hoja se levanta; apartado o cinta, giro completo; foco tras el cambio y esquina al acabar');
  assert.match(f,/const f=\(\)=>\{if\(fin\)return;fin=true;repon\(\);res\(\);\};addEventListener\('hashchange',f,\{once:true\}\);setTimeout\(f,400\);location\.hash=h;/,'el cambio repone el desplazamiento y se cumple con su hashchange (tope de 400 ms)');
  assert.match(f,/document\.startViewTransition\(\{update:cambia,types:lista\?\[dir,'interior','gc-pasa'\]:\[dir,'gc-pasa'\]\}\)/,'el respaldo con View Transition sigue');
  assert.match(f,/vt\.updateCallbackDone\.catch\(\(\)=>\{\}\)\.then\(\(\)=>\{enfoca\(\);gcPliega\(\);\}\);/,'con el respaldo, foco y esquina como siempre');
  assert.ok(f.indexOf('libroPasa(')<f.indexOf('if(!GC_VT')&&f.indexOf('libroPasa(')<f.indexOf('startViewTransition'),'primero el motor; la View Transition, si no puede');
  assert.match(PAGE,/document\.querySelectorAll\('\[data-cptabs\]'\)\.forEach\(n=>\{if\(n\.closest\('\.libro-clon'\)\)return;/,'las cintas y los apartados no se repintan en los clones');
  assert.match(PAGE,/document\.querySelectorAll\('\[data-gcresumen\]'\)\.forEach\(p=>\{if\(p\.closest\('\.libro-clon'\)\)return;/,'el resumen de la cabecera no se repinta en los clones');
});

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const go=async h=>{location.hash=h;await wait(600);};
  const V=()=>document.getElementById('view-campana'),q=s=>V().querySelector(s),qa=s=>[...V().querySelectorAll(s)];
  const vis=el=>!!el&&getComputedStyle(el).display!=='none'&&!el.closest('[hidden]');
  const W=id=>document.getElementById(id),nomC=x=>x.querySelector('.gc-tela>span').textContent,cintasDe=id=>[...W(id).querySelectorAll('.gc-cintas .cpsg')].map(x=>nomC(x)+(x.getAttribute('aria-selected')==='true'?'*':'')).join();
  const sinDesborde=()=>document.documentElement.scrollWidth<=innerWidth+1;
  // las cintas no se montan (rectángulos sin intersección) y el libro no salta al cambiar de cinta, apartado, fila o página de la lista
  const cintasSueltas=()=>{const r=[...document.querySelectorAll('.vpage:not([hidden]) .gc-cintas .gc-cinta')].map(e=>e.getBoundingClientRect());
    return r.length>=2&&r.every((a,i)=>r.every((b,j)=>j<=i||!(a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)));};
  const libroY=()=>document.querySelector('.vpage:not([hidden]) .gc-libro').getBoundingClientRect().top;
  // el libro mide lo mismo en todas las páginas (libroMide) y en una ventana alta cabe entero: si la página no se desplaza, basta con que no se mueva
  const quieto=async fn=>{scrollTo(0,250);await wait(150);const y=scrollY,a=libroY();fn();await wait(1200);return (y>0||document.documentElement.scrollHeight<=innerHeight+1)&&Math.abs(libroY()-a)<=1;};
  const pulsa=s=>document.querySelector('.vpage:not([hidden]) '+s).click();
  try{
    await wait(1200);
    // el acceso obligatorio (#acctmodal) puede abrirse tarde: alarga la página y la deja inerte; se espera y se cierra (como en los demás tests de navegador)
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);}
    Store.campaigns.create('La Costa de la Espada');
    if(!pjCargado)pjLoad();if(!cpLoaded){cpLoad();cpLoaded=true;}
    for(let i=0;i<8;i++)CP.push(Notas.norm({id:'s'+i,tipo:'sesion',nombre:'Sesión '+(i+1),texto:'',visibilidad:'jugadores',campos:{fecha:'2026-0'+(i+1)+'-01',estado:'jugada',
      publico:i===0?'Llegasteis a **Phandalin**.':'',escenas:i===0?[{t:'Emboscada',tipo:'combate',r:'Los goblins atacaron.',pub:true,ok:true},{t:'Plan secreto',pub:false}]:[]}}));
    PRESETS.push({id:'e1',n:'Emboscada goblin',items:[]});savePresets();
    PARTY.push({id:'p1',n:'Ana',hp:10,ac:12,in:0});Store.set(GKEY,JSON.stringify(Grupos.sincronizar([],['p1'],{p1:'Ana'})));
    relPon(Harptos.nuevo(1491,3,21,14));
    // desde 900 px el pase de página (libroPasa) cubre el libro con clones hasta que acaba (o el tope de 3,5 s si el tiempo virtual no mueve las
    // animaciones), y los clones duplicarían cintas y filas en las cuentas: los flujos van sin Efectos (cambio en el acto) y el pase se prueba
    // aparte (?pase)
    if(innerWidth>=900&&!/pase/.test(location.search))PREFS.efectos=false;
    if(/pase/.test(location.search)){
      // ---- el pase de página (libroPasa, js/vistas/libro-hoja.js): una fila solo levanta la hoja (la página derecha); un apartado o una cinta
      // giran la hoja entera (con la izquierda nueva por detrás); a otra vista (Grupo, Encuentros), la View Transition de siempre, sin clones.
      // Con --virtual-time-budget las animaciones no avanzan y manda el tope de 3,5 s: de ahí las esperas de 4 s
      PREFS.efectos=false;await go('#campana/sesion/s0');delete PREFS.efectos;   // entrar sin el cambio de libro
      const L=q('.gc-libro'),pags=()=>document.querySelectorAll('.libro-pag,.libro-sombra').length,inert0=document.querySelectorAll('[inert]').length,roles=[];
      let vistos=0;const mo=new MutationObserver(ms=>{for(const m of ms)for(const x of m.addedNodes)if(x.nodeType===1&&x.matches('.libro-pag')){vistos++;roles.push([...x.classList].find(c=>c.startsWith('libro-pag-')));}});
      for(const id of ['view-campana','view-jugadores','view-encuentros'])mo.observe(W(id),{childList:true,subtree:true});
      const limpio=()=>paginaTr===null&&!pags()&&document.querySelectorAll('[inert]').length===inert0&&[L,q('.gc-izq'),q('.gc-der')].every(e=>!e.style.clipPath&&!e.style.visibility&&getComputedStyle(e).visibility!=='hidden');
      const enFoco=()=>!!document.activeElement&&document.activeElement.getAttribute('href')===location.hash&&!document.activeElement.closest('.libro-clon');
      {const h0=location.hash;pulsa('#cp-items li:not([hidden]) .cpit:not(.on)');await wait(60);
        ok('pase: una fila cambia en el acto y la cubre con la hoja (clones detrás del libro); el foco, en la fila nueva',location.hash!==h0&&paginaTr!==null&&vistos>=1
          &&[...document.querySelectorAll('.libro-pag')].every(n=>L.compareDocumentPosition(n)&Node.DOCUMENT_POSITION_FOLLOWING)&&L.contains(W('cp-det'))&&enFoco());
        await wait(4000);
        ok('pase: con una fila la hoja solo se levanta (sin otra cara) y al acabar no queda nada',roles.every(r=>r!=='libro-pag-dorso')&&limpio());}
      await go('#campana/sesion');
      {const n=vistos;pulsa('.cpt a[href="#campana/diario"]');await wait(60);
        const viejo=document.querySelector('#view-campana .libro-pag-bajo .gc-titulo');
        ok('pase: un apartado cambia las dos páginas en el acto; la izquierda vieja (clon) no se repinta',location.hash==='#campana/diario'&&paginaTr!==null&&q('.gc-titulo').textContent==='Diario'&&!!viejo&&viejo.textContent==='Sesiones'&&enFoco());
        await wait(4000);
        ok('pase: con un apartado la hoja gira entera (con su otra cara) y al acabar no queda nada',roles.slice(n).includes('libro-pag-dorso')&&limpio());}
      {const n=vistos;pulsa('.cpsg[data-gccinta="preparar"]');await wait(4000);
        ok('pase: una cinta también gira la hoja entera y limpia',location.hash==='#campana/npc'&&roles.slice(n).includes('libro-pag-dorso')&&limpio()&&enFoco());}
      {const n=vistos;pulsa('.cpsg[data-gccinta="grupo"]');await wait(60);const sin=vistos===n&&paginaTr===null;await wait(1200);
        ok('pase: a otra vista (Grupo), sin clones (la View Transition de siempre)',sin&&location.hash==='#campana/jugadores'&&vis(W('view-jugadores'))&&W('view-campana').hidden&&vistos===n&&limpio());}
      await go('#campana/sesion');
      {pulsa('.cpt a[href="#campana/diario"]');await wait(60);const a=paginaTr;pulsa('.cpt a[href="#campana/sesion"]');
        ok('pase: otro pase encima corta el primero (sin clones) y cambia en el acto',!!a&&paginaTr===null&&!pags());await wait(800);}
      {PREFS.efectos=false;const n=vistos,h0=location.hash;pulsa('.cpt a[href="#campana/diario"]');await wait(600);
        ok('pase: sin Efectos, en el acto y sin clones',location.hash!==h0&&location.hash==='#campana/diario'&&paginaTr===null&&!pags()&&vistos===n);delete PREFS.efectos;}
      mo.disconnect();
      throw 'fin';
    }
    if(/reducido/.test(location.search)){
      // versión reducida (ventana estrecha, ≤ 680 px): sin calendario, la lista sola y nada se sale por los lados
      await go('#campana/sesion');
      ok('reducido: ventana estrecha',innerWidth<=680);
      ok('reducido: sin calendario en el libro',!W('cp-cal')&&!V().querySelector('.cpcal,.cpcd,[data-act="cpcaldia"]'));
      ok('reducido: la cabecera (campaña, título y resumen) se ve',vis(q('.gc-rotulo'))&&/La Costa de la Espada/i.test(q('.gc-rotulo').textContent)&&q('.gc-titulo').textContent==='Sesiones'&&vis(q('[data-gcresumen]'))&&/8 jugadas/.test(q('[data-gcresumen]').textContent));
      ok('reducido: la lista de sesiones sí, con fecha y estado',vis(W('cp-items'))&&qa('#cp-items>li').filter(vis).length>0&&/Jugada/.test(q('#cp-items .cpit').textContent));
      ok('reducido: «+ Nueva sesión» sigue a mano',vis(q('[data-act="cpnew"]'))&&q('[data-act="cpnew"]').textContent==='+ Nueva sesión');
      ok('reducido: la sesión sin desbordes',sinDesborde());
      await go('#campana/encuentros');
      ok('reducido: Encuentros sin desbordes',vis(W('ep-list'))&&sinDesborde());
      await go('#campana/jugadores');
      ok('reducido: Grupo sin desbordes',vis(W('grp-body'))&&sinDesborde());
      await go('#campana/resumen');
      {const cs=qa('.gc-cintas .gc-cinta');
        ok('reducido: las cinco cintas en fila, sin solaparse ni cortar el nombre',cs.length===5&&getComputedStyle(q('.gc-cintas')).flexDirection==='row'&&cintasSueltas()&&cs.every(c=>{const t=c.querySelector('.gc-tela'),s=t.querySelector('span').getBoundingClientRect(),r=t.getBoundingClientRect();return s.left>=r.left&&s.right<=r.right;}));
        ok('reducido: Resumen sin desbordes',vis(q('.cpres'))&&sinDesborde());}
      throw 'fin';
    }
    if(/ventana/.test(location.search)){
      // ventanas bajas (1024×768 y 900×700): cintas separadas (al menos 10 px) y el libro quieto
      const tam=innerWidth+'×'+innerHeight,hueco=()=>{const r=[...document.querySelectorAll('.vpage:not([hidden]) .gc-cintas .gc-cinta')].map(e=>e.getBoundingClientRect()).sort((a,b)=>a.top-b.top);return r.slice(1).every((b,i)=>b.top-r[i].bottom>=10);};
      await go('#campana/sesion');
      ok(tam+': las cinco cintas no se solapan y van separadas',cintasSueltas()&&hueco()&&document.querySelectorAll('.vpage:not([hidden]) .gc-cintas .gc-cinta').length===5&&getComputedStyle(q('.gc-cintas')).flexDirection==='column');
      ok(tam+': la última cinta cabe en el libro',q('.gc-cintas .gc-cinta:last-child').getBoundingClientRect().bottom<=q('.gc-libro').getBoundingClientRect().bottom);
      ok(tam+': el libro no salta al cambiar de cinta',await quieto(()=>pulsa('.cpsg[data-gccinta="grupo"]')));
      ok(tam+': con la cinta elegida, siguen sin solaparse',cintasSueltas());
      ok(tam+': el libro no salta al volver a Jugar',await quieto(()=>pulsa('.cpsg[data-gccinta="jugar"]')));
      await go('#campana/resumen');
      ok(tam+': con Resumen elegida (sobresale), siguen sin solaparse',cintasSueltas()&&cintasDe('view-campana').startsWith('Resumen*'));
      throw 'fin';
    }
    await go('#campana/sesion');
    ok('el estilo del libro está activo',(document.documentElement.dataset.estilo||'').split(' ').includes('grimorio-campana'));
    ok('el libro se ve, con su cuero, cuatro cantoneras y dos páginas',vis(q('.gc-libro'))&&!!q('.gc-cuero')&&qa('.gc-cantonera').length===4&&vis(q('.gc-izq'))&&vis(q('.gc-der')));
    ok('siguen los ids y data-* de siempre',['cp-q','cp-items','cp-det'].every(id=>V().contains(document.getElementById(id)))&&!!q('[data-cptabs]')&&!!q('[data-act="cpnew"]')&&!!q('.cplist')&&!!q('.cpdet'));
    const cintas=qa('.gc-cintas .cpsg');
    ok('cinco cintas con forma de cinta: Resumen, Jugar, Preparar, Grupo y Opciones',cintas.map(nomC).join()==='Resumen,Jugar,Preparar,Grupo,Opciones'&&cintas.every(c=>c.matches('a.gc-cinta[role="tab"][href^="#campana/"]')&&!!c.querySelector('.gc-tela')));
    ok('la cinta de Jugar está elegida y solo ella es tabulable',cintas.filter(c=>c.getAttribute('aria-selected')==='true').map(nomC).join()==='Jugar'&&cintas.filter(c=>c.tabIndex===0).length===1);
    ok('a escritorio, cintas en vertical por el borde derecho',getComputedStyle(q('.gc-cintas')).flexDirection==='column'&&q('.gc-cintas').getBoundingClientRect().right>q('.gc-der').getBoundingClientRect().right);
    ok('las dos páginas, una al lado de la otra',q('.gc-izq').getBoundingClientRect().right<=q('.gc-der').getBoundingClientRect().left+1);
    ok('el lomo lleva el nombre de la campaña',q('[data-gclomo]').textContent.includes('La Costa de la Espada'));
    ok('la lista va de 6 en 6 con su paginador',qa('#cp-items>li').filter(l=>!l.hidden).length===6&&/página 1 de 2/.test(q('.gc-pager-t').textContent));
    q('.gc-pag-b[data-gcpag="1"]').click();await wait(100);
    ok('la página siguiente enseña el resto',qa('#cp-items>li').filter(l=>!l.hidden).length===2&&/página 2 de 2/.test(q('.gc-pager-t').textContent));
    {const t=q('.cpt [role="tab"][aria-selected="true"]');t.focus();t.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));await wait(1200);
      ok('las flechas mueven entre apartados',location.hash==='#campana/diario');}
    ok('sin desplazamiento horizontal de la página',document.documentElement.scrollWidth<=innerWidth+1);
    // A2: filas con su cinta por tipo y estado; A7: como las del prototipo (fecha debajo y chip de estado a la derecha), sin calendario
    await go('#campana/sesion');
    ok('las filas llevan su tipo y estado para la cinta de color',!!q('#cp-items .cpit[data-gctipo="sesion"][data-gcest="jugada"]'));
    {const f=q('#cp-items li:not([hidden]) .cpit');ok('cada fila: título, fecha real debajo y chip de estado a la derecha',!!f.querySelector('.nm')&&/[0-9]{4}/.test(f.querySelector('small').textContent)&&f.querySelector('.gc-marcas .gc-est').textContent==='Jugada'&&f.querySelector('.gc-est').getBoundingClientRect().left>f.querySelector('.nm').getBoundingClientRect().left);}
    ok('a ningún ancho hay calendario en el libro',!W('cp-cal')&&!V().querySelector('.cpcal,.cpcd,[data-act^="cpcal"]'));
    ok('cabecera: nombre de la campaña, título del apartado y resumen de sesiones',/La Costa de la Espada/i.test(q('.gc-rotulo').textContent)&&q('.gc-titulo').textContent==='Sesiones'&&/^8 jugadas · 0 planeadas/.test(q('[data-gcresumen]').textContent)&&q('[data-gcresumen]').getBoundingClientRect().top>q('.gc-apartados').getBoundingClientRect().top);
    ok('la búsqueda sigue (#cp-q), plegada tras la lupa',!!W('cp-q')&&!vis(W('cp-q'))&&q('[data-gcbusca]').getAttribute('aria-expanded')==='false');
    q('[data-gcbusca]').click();await wait(100);
    {const i=W('cp-q');ok('la lupa abre el campo',vis(i)&&q('[data-gcbusca]').getAttribute('aria-expanded')==='true');
      i.value='Sesión 3';i.dispatchEvent(new Event('input',{bubbles:true}));await wait(150);
      ok('buscar filtra la lista como siempre',qa('#cp-items .cpit').length===1&&/Sesión 3/.test(q('#cp-items .cpit').textContent));
      q('[data-gcbusca]').click();await wait(150);
      ok('cerrar la lupa pliega el campo y vuelve a la lista',!vis(i)&&!i.value&&qa('#cp-items>li').length===8);}
    // A7: «+ Nueva sesión» pide la fecha en un diálogo y crea una planeada con esa fecha
    ok('«Iniciar sesión» está en el libro y la franja no sale sin sesión en curso',!q('[data-act="sesstart"]').hidden&&W('sesbar').hidden);
    {const n0=CP.filter(i=>i.tipo==='sesion').length,b=q('[data-act="cpnew"]');
      ok('el botón dice qué crea: «+ Nueva sesión»',b.textContent==='+ Nueva sesión'&&b.classList.contains('gc-nuevo'));
      b.click();await wait(300);
      ok('abre el diálogo con nombre opcional y la fecha (hoy por defecto), sin crear nada aún',!W('sesmodal').hidden&&W('ses-h').textContent==='Nueva sesión'&&!!W('ses-nn')&&W('ses-nf').type==='date'&&W('ses-nf').value===Notas.fechaDe(Date.now())&&/Fecha de la próxima sesión/.test(W('ses-body').textContent)&&CP.filter(i=>i.tipo==='sesion').length===n0);
      W('ses-nf').value='2031-02-14';W('ses-nn').value='La boda del duque';
      document.querySelector('#ses-body [data-act="cpsesnueva"]').click();await wait(700);
      const it=CP.find(i=>i.nombre==='La boda del duque');
      ok('«Crear sesión» la deja planeada en esa fecha y abre su entrada',CP.filter(i=>i.tipo==='sesion').length===n0+1&&!!it&&it.campos.fecha==='2031-02-14'&&it.campos.estado==='planeada'&&W('sesmodal').hidden&&location.hash===Notas.href(it));
      b.click();await wait(300);W('ses-nf').value='2031-03-01';document.querySelector('#ses-body [data-act="cpsesnueva"]').click();await wait(700);
      ok('sin nombre, se llama «Sesión N»',CP.some(i=>i.nombre==='Sesión '+(n0+2)&&i.campos.fecha==='2031-03-01'));
      b.click();await wait(300);document.querySelector('#ses-body [data-act="sesclose"]').click();await wait(200);
      ok('cancelar no crea nada',W('sesmodal').hidden&&CP.filter(i=>i.tipo==='sesion').length===n0+2);
      CP=CP.filter(i=>!(i.tipo==='sesion'&&/^2031-/.test(i.campos.fecha||'')));cpDirty=true;cpFlush();await go('#campana/sesion');}
    ok('las cinco cintas no se solapan',cintasSueltas());
    ok('el libro no salta al abrir una fila',await quieto(()=>pulsa('#cp-items li:not([hidden]) .cpit:not(.on)')));
    ok('el libro no salta al pasar de página la lista',await quieto(()=>pulsa('.gc-pag-b[aria-disabled="false"]')));
    ok('el libro no salta al cambiar de cinta',await quieto(()=>pulsa('.cpsg[data-gccinta="preparar"]')));
    // A2: Encuentros y Grupo dentro del mismo libro
    await go('#campana/encuentros');
    ok('Encuentros en su libro, con su lista y su página',vis(W('view-encuentros'))&&vis(W('view-encuentros').querySelector('.gc-libro'))&&W('view-encuentros').contains(W('ep-list'))&&W('view-encuentros').contains(W('ep-det')));
    ok('en Encuentros, la cinta Jugar elegida y su apartado marcado',cintasDe('view-encuentros')==='Resumen,Jugar*,Preparar,Grupo,Opciones'&&!!W('view-encuentros').querySelector('.cpt a[href="#campana/encuentros"][aria-selected="true"]'));
    await go('#campana/jugadores');
    ok('Grupo en su libro, con sus grupos y su recuento',vis(W('view-jugadores'))&&vis(W('view-jugadores').querySelector('.gc-libro'))&&W('view-jugadores').contains(W('grp-body'))&&W('view-jugadores').contains(W('vp-count'))&&W('view-campana').hidden);
    ok('en Grupo, la cinta Grupo elegida',cintasDe('view-jugadores')==='Resumen,Jugar,Preparar,Grupo*,Opciones');
    // A8: la barra del reloj (#relbar) no se pinta en ninguna página del libro; fuera, como estaba (oculta fuera de la campaña desde antes)
    {const rb=W('relbar'),pinta=()=>rb.getClientRects().length>0,dentro=[];
      for(const h of ['#campana/sesion','#campana/jugadores','#campana/encuentros','#campana/opciones','#campana/resumen']){await go(h);relRender();dentro.push(pinta());}
      ok('la barra del reloj no se pinta en Campaña, Grupo, Encuentros, Opciones ni Resumen',dentro.every(x=>!x)&&!rb.hidden&&/1491 DR/.test(rb.textContent));
      await go('#compendio');relRender();await wait(100);
      ok('fuera del libro la barra sigue como estaba (ya no se pintaba fuera de la campaña) y conserva su contenido',!pinta()&&!rb.hidden&&!!rb.querySelector('[data-act="relabrir"]'));
      await go('#campana/sesion');}
    // A8: la cinta Resumen (la primera): fecha y hora del mundo y cifras de lo que ya hay, solo lectura
    await go('#campana/resumen');
    ok('Resumen: ruta propia, su cinta elegida, sin búsqueda ni «+ Nuevo» y el índice (Fecha y hora, Sesiones, Campaña, Preparación)',location.hash==='#campana/resumen'&&cintasDe('view-campana').startsWith('Resumen*')&&q('.cpbar').hidden&&q('.gc-titulo').textContent==='Resumen'&&qa('#cp-items .cpit').map(a=>a.querySelector('.nm').textContent).join()==='Fecha y hora,Sesiones,Campaña,Preparación');
    ok('Resumen › Fecha y hora: fecha, hora, estación, descanso largo y el anillo',/21 de Ches, 1491 DR · 14:00 · Primavera/.test(W('cp-det').textContent)&&/Descanso largo/.test(W('cp-det').textContent)&&!!W('cp-det').querySelector('.gc-anillo')&&/21 de Ches, 1491 DR · 14:00 · Primavera · Descanso largo disponible/.test(q('[data-gcresumen]').textContent));
    ok('Resumen es de solo lectura (sin botones)',!W('cp-det').querySelector('button,[data-act]'));
    await go('#campana/resumen/sesiones');
    {const t=W('cp-det').textContent;ok('Resumen › Sesiones: jugadas, planeadas y próxima sesión',/Jugadas\s*8/.test(t)&&/Planeadas\s*0/.test(t)&&/Próxima sesión\s*Sin planear/.test(t)&&!!W('cp-det').querySelector('.cpres .cpresn'));}
    {const s=CP.find(i=>i.id==='s1');s.campos.inicio=String(Date.parse('2026-02-01T17:00'));s.campos.fin=String(Date.parse('2026-02-01T20:30'));cpDirty=true;cpFlush();await go('#campana/resumen/campana');await go('#campana/resumen/sesiones');
      const t=W('cp-det').textContent;ok('Resumen › Sesiones: con tiempos, total, media y la más larga',/Tiempo total\s*3 h 30 min/.test(t)&&/Media\s*3 h 30 min/.test(t)&&/La más larga\s*3 h 30 min/.test(t));}
    relPon(Harptos.sumar(relLoad(),3*1440,'Viaje'));await go('#campana/resumen/campana');
    ok('Resumen › Campaña: días desde el inicio del reloj, mes y estación (y se actualiza con el reloj)',/Días de campaña\s*3/.test(W('cp-det').textContent)&&/Mes\s*Ches/.test(W('cp-det').textContent)&&/Estación\s*Primavera/.test(W('cp-det').textContent));
    CP.push(Notas.norm({id:'mx',tipo:'mision',nombre:'Misión secreta',visibilidad:'dm',campos:{estado:'activa'}}),Notas.norm({id:'nx',tipo:'npc',nombre:'Sildar',visibilidad:'jugadores',campos:{}}));cpDirty=true;cpFlush();
    await go('#campana/resumen/preparacion');
    {const t=W('cp-det').textContent;ok('Resumen › Preparación (máster): recuentos con abiertas y visibles',/PNJ\s*1\s*1 visible para los jugadores/.test(t)&&/Misiones\s*1\s*1 abierta · 0 visibles/.test(t)&&/Encuentros\s*1/.test(t)&&/Notas\s*0/.test(t));}
    localStorage.removeItem(RELKEY);REL=null;relRender();await go('#campana/resumen/fecha');
    ok('Resumen sin reloj: «Reloj de campaña sin configurar» con enlace a Opciones › Reloj',/Reloj de campaña sin configurar/.test(W('cp-det').textContent)&&!!W('cp-det').querySelector('a[href="#campana/opciones/reloj"]'));
    relPon(Harptos.nuevo(1491,3,21,14));CP=CP.filter(i=>!['mx','nx'].includes(i.id));{const s=CP.find(i=>i.id==='s1');s.campos.inicio='';s.campos.fin='';}cpDirty=true;cpFlush();
    // A6: la cinta Opciones (solo el máster) lleva lo que antes era la franja de sesión; dentro del libro la franja no se pinta
    await go('#campana/opciones');
    ok('Opciones: ruta propia, su cinta elegida y su índice (Sesión, Descansos, Reloj, Estado y, aparte, Borrar)',location.hash==='#campana/opciones'&&cintasDe('view-campana').includes('Opciones*')&&qa('#cp-items .cpit').map(a=>a.querySelector('.nm').textContent).join()==='Sesión,Descansos,Reloj,Estado,Borrar'&&!!q('#cp-items .gc-opc-peligro')&&q('.cpbar').hidden);
    ok('Opciones › Sesión sin sesión en curso: «Sin sesión activa» e «Iniciar sesión», sin franja',/Sin sesión activa/.test(W('cp-det').textContent)&&!!W('cp-det').querySelector('[data-act="sesstart"]')&&W('sesbar').hidden);
    W('cp-det').querySelector('[data-act="sesstart"]').click();await wait(200);document.querySelector('#ses-body [data-act="sesgo"]').click();await wait(900);
    ok('iniciar desde Opciones abre la sesión, sin franja encima del libro y con el punto «en curso» en la cinta',!!Notas.activa(CP)&&location.hash===Notas.href(Notas.activa(CP))&&W('sesbar').hidden&&vis(q('[data-gcencurso]'))&&!!q('#cp-items .cpit[data-gcest="en-curso"]'));
    await go('#combate');
    ok('fuera del libro, la franja de la sesión en curso sigue',!W('sesbar').hidden&&W('sesbar').classList.contains('on'));
    await go('#campana/opciones/sesion');
    ok('Opciones › Sesión en curso: nombre, desde cuándo, «Sesión en juego» y «Finalizar sesión»',/Sesión en curso/.test(W('cp-det').textContent)&&!!W('cp-det').querySelector('[data-act="sesjuego"]')&&!!W('cp-det').querySelector('[data-act="sesend"]'));
    W('cp-det').querySelector('[data-act="sesend"]').click();await wait(200);document.querySelector('#ses-body [data-act="sesfin"]').click();await wait(600);
    ok('finalizar desde Opciones cierra la sesión y la cinta sigue elegida',!Notas.activa(CP)&&cintasDe('view-campana').includes('Opciones*')&&!vis(q('[data-gcencurso]'))&&/Sin sesión activa/.test(W('cp-det').textContent));
    // A3: vista previa de lo que ven los jugadores, como una página de jugador distinta de las cajas del máster
    await go('#campana/sesion/s0');
    q('[data-act="cptab"][data-t="jug"]').click();await wait(200);
    {const pv=q('.gc-prev');
      ok('la pestaña «Para los jugadores» trae la vista previa',vis(pv)&&pv.getAttribute('aria-label')==='Vista previa: lo que ven los jugadores'&&/Phandalin/.test(pv.textContent));
      ok('la vista previa enseña solo las escenas visibles',!!pv&&/Emboscada/.test(pv.textContent)&&!/Plan secreto/.test(pv.textContent));
      ok('la vista previa se distingue del papel del máster',!!pv&&getComputedStyle(pv).backgroundColor!==getComputedStyle(q('.gc-der')).backgroundColor);}
    // jugador: solo Resumen, Jugar y Grupo. B6: entra con un personaje suyo unido a la campaña (aquí, el de su diario); sin él solo vería el aviso
    {const f=Ficha.norm({id:'cj1',nombre:'Lyra',origen:'campana',campana:Store.campaigns.active(),car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}],hp:6});
     PJC.push(f);Store.set('camp-fichas-v1',JSON.stringify(PJC));diaPon(f.id,{cap:[{id:'d1',t:'Origen',x:'Nació en el puerto.',f:'2026-11-27',c:'Personaje'}],sem:1});}
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');
    await go('#campana/sesion');
    ok('el jugador solo ve las cintas Resumen, Jugar y Grupo',qa('.gc-cintas .cpsg').map(nomC).join()==='Resumen,Jugar,Grupo');
    // A8: el Resumen del jugador cuenta solo lo que le ha llegado publicado (las copias pub_), nunca lo que el máster guarda para sí
    {const guarda=CP;CP=[...CP.filter(i=>i.tipo!=='sesion'),Notas.norm({id:'pub_a',tipo:'sesion',nombre:'Pública',visibilidad:'jugadores',campos:{fecha:'2026-01-01',estado:'jugada'}}),
        Notas.norm({id:'pub_b',tipo:'sesion',nombre:'La próxima',visibilidad:'jugadores',campos:{fecha:'2099-01-01',estado:'planeada'}}),
        Notas.norm({id:'sy',tipo:'sesion',nombre:'Secreta',visibilidad:'dm',campos:{fecha:'2098-01-01',estado:'planeada'}}),Notas.norm({id:'my',tipo:'mision',nombre:'Oculta',visibilidad:'dm',campos:{}})];
      await go('#campana/resumen');
      ok('el jugador entra en Resumen: Fecha y hora, Sesiones y Campaña, sin Preparación',location.hash==='#campana/resumen'&&qa('#cp-items .cpit').map(a=>a.querySelector('.nm').textContent).join()==='Fecha y hora,Sesiones,Campaña'&&/1491 DR/.test(W('cp-det').textContent));
      await go('#campana/resumen/sesiones');
      const t=W('cp-det').textContent;
      ok('el jugador ve solo cifras de lo publicado',/Jugadas\s*1/.test(t)&&/Planeadas\s*1/.test(t)&&/La próxima/.test(t)&&!/Secreta/.test(t)&&!/Tiempo total/.test(t));
      await go('#campana/resumen/preparacion');
      ok('el jugador no ve los recuentos de Preparación ni por la URL',!/Misiones|PNJ|visibles para los jugadores/.test(W('cp-det').textContent)&&!/Preparación/.test(V().querySelector('#cp-items').textContent));
      CP=guarda;}
    ok('el jugador no puede crear',q('[data-act="cpnew"]').hidden);
    ok('el jugador no puede crear ni iniciar sesiones (sin «+ Nueva sesión» ni «Iniciar sesión»)',q('[data-act="cpnew"]').hidden&&q('[data-act="sesstart"]').hidden&&!q('[data-act="sesini"]'));
    await go('#campana/opciones');
    ok('el jugador no entra en Opciones ni por la URL: cae en la última pestaña suya (Resumen)',location.hash==='#campana/resumen'&&!/Sesión|Descansos|Reloj/.test(q('#cp-items').textContent)&&!W('cp-det').querySelector('[data-act]'));
    await go('#campana/diario');
    ok('en su diario la página izquierda conserva las cintas y los apartados',V().querySelector('.cpgrid').classList.contains('solodet')&&vis(q('.gc-izq'))&&vis(q('.gc-cintas'))&&!vis(q('.gc-cuerpo')));
    ok('el jugador no tiene el apartado Encuentros',!V().querySelector('.cpt a[href="#campana/encuentros"]'));
    await go('#campana/jugadores');
    ok('el jugador ve Grupo dentro del libro',vis(W('view-jugadores').querySelector('.gc-libro'))&&cintasDe('view-jugadores')==='Resumen,Jugar,Grupo*');
    Store.campaigns.setRol(Store.campaigns.active(),'master');
  }catch(e){if(e!=='fin')(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

// Pasadas: escritorio (1440×900), ventanas bajas (1024×768 y una de 924×792, que deja 900×700 de página) y reducido (500 px: el mínimo fiable de una ventana headless, ya por debajo de 680 px)
const pasada=(nombre,ancho,busca,cuantas)=>testNav(nombre,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__libro.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-libro-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,`--window-size=${ancho===900?924:ancho},${ancho===1024?768:ancho===900?792:ancho===1440?900:1000}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__libro.html${busca}`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.equal(R.c.length,cuantas,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
pasada('Libro de campaña: cintas, páginas, Grupo, Encuentros, Resumen, sin barra del reloj y vista previa',1440,'',63);
pasada('Libro de campaña: ventana baja (1024×768), cinco cintas y libro quieto',1024,'?ventana',6);
pasada('Libro de campaña: ventana baja (900×700), cinco cintas y libro quieto',900,'?ventana',6);
pasada('Libro de campaña: versión reducida sin calendario',500,'?reducido',10);
pasada('Libro de campaña: pase de página (libroPasa): fila (la hoja se levanta), apartado y cinta (giro completo), otra vista, cortes y sin Efectos',1440,'?pase',8);
