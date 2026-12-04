// Vida de la portada-estantería (encargo B2): sacar el libro al pulsar un lomo, dados rápidos de la mesa del máster, círculo arcano al pulsar
// la pantalla y entrada directa en #campana tras cambiar de campaña desde su lomo. Todo es presentación encima de la navegación de siempre:
// con «menos movimiento» o los efectos apagados se navega al instante y sin capas; con efectos, a mitad de la animación se navega a la misma
// ruta y las capas (.tomo-vuelo, .grtr) se retiran siempre; Ctrl o el botón central no se interceptan y un doble clic navega una sola vez.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta. El tiempo es virtual (--virtual-time-budget).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,PAGE,testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
// datos comunes: dos campañas, un personaje y las tablas de ejemplo; la portada, con el compendio a la vista
const PREP=`
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n+(v||x===undefined?'':' '+JSON.stringify(x)),!!v]);
  const G=()=>document.getElementById('gr-estanteria'),q=s=>G().querySelector(s);
  const capas=()=>document.querySelectorAll('.tomo-vuelo,.grtr').length;
  const inicio=async()=>{location.hash='#inicio';await wait(400);};
  const ver=el=>{el.scrollIntoView({block:'center'});return el;};
  // el acceso obligatorio (#acctmodal, modal) se abre al terminar de arrancar, según la red: mientras está abierto, el resto de la página es
  // inerte y no puede recibir el foco. Se espera a que se abra (como en los demás tests de navegador) y se cierra
  const sinAcceso=()=>{const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}};
  const esperaAcceso=async()=>{for(let i=0;i<20&&!(document.getElementById('acctmodal')||{}).open;i++)await wait(250);sinAcceso();await wait(100);};
  const datos=()=>{Store.campaigns.create('La cripta del eco');Store.campaigns.create('Tumba de la aniquilación');if(!pjCargado)pjLoad();
    PJ.push(Ficha.norm({id:'p1',nombre:'Aria',niveles:[{c:'mago',hp:6}],origen:'libre'}));TABLES.push(...exampleTables());renderHome();};`;
const fin=`R.err=window.__err||[];const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);`;

const TAIL_LIBRO=`<script>
(async()=>{${PREP}
  try{
    await wait(1200);await esperaAcceso();await inicio();datos();await wait(200);
    // (a) efectos apagados: el lomo navega en el acto y no deja capas
    PREFS.efectos=false;
    ver(q('[data-grlib="conjuros"]')).click();
    ok('efectos apagados: navega en el acto, sin capas',location.hash==='#compendio/conjuros'&&!capas());
    await wait(300);await inicio();delete PREFS.efectos;
    // (b) con efectos: el clon sale del estante y, al acabar, la ruta es la del lomo y no queda ninguna capa
    {const a=ver(q('a[href="#personajes/p1"]'));let n=0;const f=()=>n++;addEventListener('hashchange',f);
      a.click();
      ok('con efectos, el lomo sale como un clon fijo (aria-hidden, sin pulsaciones)',capas()===1&&document.querySelector('.tomo-vuelo').getAttribute('aria-hidden')==='true'&&getComputedStyle(document.querySelector('.tomo-vuelo')).pointerEvents==='none'&&location.hash==='#inicio');
      // (d) doble clic y otros lomos durante la animación: no navegan otra vez
      a.click();ver(q('[data-grlib="reglas"]'));q('[data-grlib="reglas"]').click();
      await wait(2200);removeEventListener('hashchange',f);
      ok('tras la animación, la ruta es la del lomo y no queda ninguna capa',location.hash==='#personajes/p1'&&!capas()&&!grAbriendo&&!a.style.visibility,{h:location.hash,c:capas()});
      ok('doble clic y clics durante la animación: una sola navegación',n===1,n);}
    // la torre no cambia nada de esto: se prueba en el test de la torre de la portada (mismo marcado)
    // (c) Ctrl y botón central no se interceptan (el navegador abre otra pestaña)
    await inicio();
    {const a=ver(q('[data-grlib="reglas"]'));let prev=null;
      for(const o of [{ctrlKey:true},{metaKey:true},{shiftKey:true},{button:1}]){
        const e=new MouseEvent('click',{bubbles:true,cancelable:true,...o});
        document.addEventListener('click',x=>{prev=x.defaultPrevented;x.preventDefault();},{once:true});   // que la prueba no abra pestañas
        a.dispatchEvent(e);
        ok('no se intercepta el clic con '+JSON.stringify(o),prev===false&&!capas()&&!grAbriendo);}}
    // menos movimiento: grMovOn() lo mira en cada clic
    {const mm=window.matchMedia;window.matchMedia=s=>/reduced-motion/.test(s)?{matches:true,addEventListener(){},removeEventListener(){}}:mm.call(window,s);
      ver(q('[data-grlib="dotes"]')).click();window.matchMedia=mm;
      ok('con «menos movimiento», navega en el acto y sin capas',location.hash==='#compendio/dotes'&&!capas());}
    // si la animación falla, se navega igual
    await inicio();
    {const o=Element.prototype.animate,w=console.warn;console.warn=()=>{};Element.prototype.animate=function(){throw new Error('prueba');};
      try{ver(q('[data-grlib="especies"]')).click();}finally{Element.prototype.animate=o;console.warn=w;}
      await wait(100);
      ok('si la animación lanza, se navega igual y no queda capa',location.hash==='#compendio/especies'&&!capas()&&!grAbriendo);}
    // si la animación no avanza nunca, el tope navega (1,3 s) y retira la capa (2 s)
    await inicio();
    {const o=Element.prototype.animate;Element.prototype.animate=function(k,op){const x=o.call(this,k,op);x.pause();return x;};
      try{ver(q('[data-grlib="trasfondos"]')).click();}finally{Element.prototype.animate=o;}
      await wait(1000);const h1=location.hash;await wait(500);const h2=location.hash;await wait(700);
      ok('animación atascada: el tope navega y retira la capa',h1==='#inicio'&&h2==='#compendio/trasfondos'&&!capas()&&!grAbriendo,{h1,h2});}
    // 20 entradas y salidas seguidas sin capas colgadas
    {let mal=0;for(let i=0;i<20;i++){await inicio();const a=ver(q(['[data-grlib="conjuros"]','a[href="#personajes/p1"]','[data-grlib="reglas"]','[data-grlib="homebrew"]'][i%4]));
      a.click();await wait(2200);if(location.hash!==a.getAttribute('href')||capas()||grAbriendo)mal++;}   // como en (b): con el tiempo virtual las animaciones no avanzan y la capa la retira el tope de 2 s
      ok('20 entradas y salidas sin capas colgadas',!mal,mal);}
    // los lomos que abren diálogos o recargan (data-act) no llevan la animación
    await inicio();
    {const b=ver(q('button[data-grlomo="campana"][data-act="campopen"]'));b.click();
      ok('«Crear campaña» o «Cambiar de campaña» no sacan el libro',!capas()&&!grAbriendo);
      document.querySelector('#campmodal [data-act="campclose"]')?.click();}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  ${fin}
})();
</script>`;

const TAIL_MESA=`<script>
(async()=>{${PREP}
  try{
    await wait(1200);await esperaAcceso();await inicio();datos();await wait(200);
    // (f) la pantalla: con efectos apagados, #combate en el acto; con efectos, el círculo arcano y luego nada
    PREFS.efectos=false;ver(q('.grest-pantalla')).click();
    ok('pantalla con efectos apagados: #combate en el acto y sin capas',location.hash==='#combate'&&!capas());
    await inicio();delete PREFS.efectos;
    ver(q('.grest-pantalla')).click();
    const c=document.querySelector('.grtr');
    ok('pantalla con efectos: capa del círculo (aria-hidden, sin pulsaciones) con su SVG',!!c&&c.getAttribute('aria-hidden')==='true'&&getComputedStyle(c).pointerEvents==='none'&&!!c.querySelector('svg .grtr-d')&&location.hash==='#inicio');
    await wait(1800);
    ok('tras el círculo, #combate y sin capas',location.hash==='#combate'&&!capas()&&!grTrCurso);
    // con un combate en curso también («Seguir el combate»); la ventana de mesa no anima
    await inicio();state.active=true;state.round=2;renderHome();
    ver(q('.grest-pantalla.abierta')).click();
    ok('con combate en curso también hay círculo',document.querySelectorAll('.grtr').length===1);
    await wait(1800);state.active=false;
    await inicio();ver(q('[data-grobj="ventana"]')).click();
    ok('«Ventana de mesa» sin animación',location.hash==='#mesa'&&!capas());
    // grTransicion es reutilizable: navega, llama a alTerminar y resuelve
    await inicio();
    {let a=null;const r=await grTransicion({hacia:'#encuentros',alTerminar:x=>a=x});
      ok('grTransicion({hacia,alTerminar}) navega, avisa y limpia',location.hash==='#encuentros'&&r.animada&&a&&a.animada&&!capas());}
    // (e) dados: menú accesible
    await inicio();sinAcceso();
    const b=ver(q('button[data-grobj="dados"]'));
    ok('el objeto Dados es un botón con menú y nombre accesible',b.getAttribute('aria-haspopup')==='menu'&&b.getAttribute('aria-expanded')==='false'&&(b.getAttribute('aria-label')||'').length>5&&!b.hasAttribute('href'));
    b.click();
    const m=document.getElementById('grest-dados-m'),its=m?[...m.querySelectorAll('[role="menuitem"]')]:[];
    ok('se abre el menú con el foco en la primera opción',!!m&&m.getAttribute('role')==='menu'&&b.getAttribute('aria-expanded')==='true'&&b.getAttribute('aria-controls')==='grest-dados-m'&&document.activeElement===its[0]);
    ok('opciones: tabla al azar, d20, d100 y todas las tablas (sin «Repetir» todavía)',['azar','d20','d100','tablas'].every(k=>m.querySelector('[data-grdm="'+k+'"]'))&&!m.querySelector('[data-grdm="ultima"]'));
    ok('opciones de 44 px o más y dentro de la ventana',its.every(i=>i.getBoundingClientRect().height>=44)&&m.getBoundingClientRect().left>=0&&m.getBoundingClientRect().right<=innerWidth);
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));
    ok('las flechas recorren el menú',document.activeElement===its[1]);
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    ok('Escape cierra y devuelve el foco al objeto',!document.getElementById('grest-dados-m')&&b.getAttribute('aria-expanded')==='false'&&document.activeElement===b);
    b.click();document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
    ok('un clic fuera lo cierra',!document.getElementById('grest-dados-m'));
    // «Tirar una tabla al azar» usa el tirador de #tablas (tbRoll) y lo dice en el aviso con «Ver tabla»
    {let n=0;const o=tbRoll;tbRoll=function(...a){n++;return o.apply(this,a);};
      b.click();document.querySelector('#grest-dados-m [data-grdm="azar"]').click();tbRoll=o;
      const t=document.getElementById('toast');
      ok('«Tirar una tabla al azar» tira con tbRoll y muestra el resultado con «Ver tabla»',n===1&&t.classList.contains('show')&&/\\(d\\d+\\): /.test(t.textContent)&&!!t.querySelector('a[href="#tablas"]')&&!!grDadosUlt);
      b.click();ok('después aparece «Repetir la última»',!!document.querySelector('#grest-dados-m [data-grdm="ultima"]'));
      document.querySelector('#grest-dados-m [data-grdm="d20"]').click();
      ok('d20 sale en el aviso con un número de 1 a 20',/^d20: ([1-9]|1\\d|20)$/.test(t.textContent));}
    // sin tablas: el mensaje y los enlaces a Tablas y Módulos
    {const T0=TABLES.splice(0),M0=MODTB.splice(0);b.click();const mm=document.getElementById('grest-dados-m');
      ok('sin tablas: «No hay tablas: añade las tuyas o activa un módulo» con enlaces',/No hay tablas: añade las tuyas o activa un módulo/.test(mm.textContent)&&!mm.querySelector('[data-grdm="azar"]')&&!!mm.querySelector('a[href="#tablas"]')&&!!mm.querySelector('a[href="#modulos"]'));
      grDadosCierra(false);TABLES.push(...T0);MODTB.push(...M0);}
    ok('sin desplazamiento horizontal',document.documentElement.scrollWidth<=innerWidth+1);
    // el jugador no ve los dados ni la pantalla
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');renderHome();
    ok('el jugador no ve los dados ni la pantalla',!q('[data-grobj="dados"]')&&!q('.grest-pantalla')&&!q('.grest-dados-w'));
    Store.campaigns.setRol(Store.campaigns.active(),'master');renderHome();
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  ${fin}
})();
</script>`;

// (g) entrada directa: el lomo de otra campaña recarga la página de verdad. La cabecera de esta página no borra los datos al recargar y lee
// la marca antes de que arranque la app; la segunda pasada comprueba que se entró en #campana y que la marca se consumió
const headCamp=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
  window.__fase=sessionStorage.getItem('__fase')||'';if(!window.__fase)localStorage.clear();window.__marca=sessionStorage.getItem('gr-ir-campana');</script>`;
const TAIL_CAMP=`<script>
(async()=>{${PREP}
  try{
    await wait(1200);
    if(window.__fase!=='1'){
      await inicio();datos();await wait(200);
      const b=q('button[data-grlomo="campana"][data-act="campgo"]');
      sessionStorage.setItem('__fase','1');sessionStorage.setItem('__id',b.dataset.id);
      b.click();   // select + marca + recarga
      return;
    }
    const id=sessionStorage.getItem('__id');sessionStorage.removeItem('__fase');
    ok('tras el lomo, la marca estaba puesta al recargar con el id de la campaña',window.__marca===id,window.__marca);
    ok('al arrancar se entra en #campana de esa campaña',/^#campana(\\/|$)/.test(location.hash)&&Store.campaigns.active()===id&&!document.getElementById('view-campana').hidden,location.hash);
    ok('la marca se consume en el arranque',sessionStorage.getItem('gr-ir-campana')===null);
    // una marca de una campaña que ya no existe, o con otra ruta, no navega (y también se consume)
    sessionStorage.setItem('gr-ir-campana','no-existe');history.replaceState(null,'','#inicio');
    ok('marca de una campaña que no existe: no navega',grIrCampana()===false&&location.hash==='#inicio'&&sessionStorage.getItem('gr-ir-campana')===null);
    sessionStorage.setItem('gr-ir-campana',id);history.replaceState(null,'','#compendio/reglas');
    ok('con otra ruta en la dirección, no navega',grIrCampana()===false&&location.hash==='#compendio/reglas'&&sessionStorage.getItem('gr-ir-campana')===null);
    sessionStorage.setItem('gr-ir-campana',id);history.replaceState(null,'','#inicio');Store.campaigns.setRol(id,'jugador');
    const jug=grIrCampana();Store.campaigns.setRol(id,'master');
    ok('el jugador también entra en su campaña (la ve)',jug===!JUG_NO.includes('campana'));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  ${fin}
})();
</script>`;

function corre(nombre,cab,cola,ancho,minimo){
  return async()=>{
    const srv=http.createServer((q,r)=>{
      const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
      if(u==='/'+nombre){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(cab+PAGE+cola);}
      const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
      if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
      try{r.writeHead(200,{'content-type':f.endsWith('.json')?'application/json':'application/octet-stream'});r.end(readFileSync(f));}catch{r.writeHead(404);r.end();}
    });
    await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
    const port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-vida-'));
    try{
      const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
        `--user-data-dir=${prof}`,`--window-size=${ancho},900`,'--virtual-time-budget=90000','--dump-dom',`http://127.0.0.1:${port}/${nombre}#inicio`],{maxBuffer:64<<20,timeout:150000},(e,out)=>e&&!out?ko(e):ok(out)));
      const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
      assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
      const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
      assert.deepEqual(R.err,[],'errores de JavaScript');
      assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
      assert.ok(R.c.length>=minimo,'el flujo se quedó a medias ('+R.c.length+')');
    }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
  };
}

// el mínimo es el número de comprobaciones del flujo completo: 13 en el del libro, 19 en el de la mesa y 6 en el de la campaña
testNav('Vida de la portada: sacar el libro (efectos, sin efectos, Ctrl, doble clic, topes)',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:180000},corre('__libro.html',head,TAIL_LIBRO,1280,13));
testNav('Vida de la portada: sacar el libro en la torre (390 px)',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:180000},corre('__libro390.html',head,TAIL_LIBRO,390,13));
testNav('Vida de la portada: círculo arcano de la pantalla y dados rápidos',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:180000},corre('__mesa.html',head,TAIL_MESA,1280,19));
testNav('Vida de la portada: dados rápidos a 390 px',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:180000},corre('__mesa390.html',head,TAIL_MESA,390,19));
testNav('Vida de la portada: el lomo de otra campaña entra directo en #campana tras recargar',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:180000},corre('__camp.html',headCamp,TAIL_CAMP,1280,6));

// Estático: CSS con ámbito del estilo base, sin !important, red de seguridad de «menos movimiento» y fuera de la impresión
test('vida de la portada: CSS con ámbito, sin !important, con «menos movimiento» y fuera de la impresión',()=>{
  const css=[...PAGE.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
  const partes=sel=>{const o=[];let d=0,a='';for(const ch of sel){if(ch==='(')d++;if(ch===')')d--;if(ch===','&&!d){o.push(a);a='';}else a+=ch;}o.push(a);return o.map(x=>x.trim()).filter(Boolean);};
  const reglas=[...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(m=>/\.tomo-|\.grtr|\.grdm|\.grest-dados/.test(m[1]));
  assert.ok(reglas.length>=15,'faltan las reglas de la vida de la portada');
  for(const [,sel,b] of reglas){for(const s of partes(sel))assert.match(s,/^html\[data-base="cuero"\]/,'selector fuera de ámbito: '+s);assert.ok(!/!important/.test(b),'sin !important: '+sel);}
  assert.match(css,/@media \(prefers-reduced-motion:reduce\)\{html\[data-base="cuero"\] :is\(\.tomo-vuelo,\.grtr\)\{display:none\}\}/,'falta la red de seguridad de «menos movimiento»');
  assert.match(css,/@media print\{html\[data-base="cuero"\] :is\(\.tomo-vuelo,\.grtr,\.grdm\)\{display:none\}\}/,'las capas no deben imprimirse');
  assert.ok(!/tc-c-vela|vela/.test(reglas.map(r=>r[0]).join('')),'sin restos de la vela del prototipo');
});

// Estático: el script respeta los topes, los saltos y el ámbito de la marca de la entrada directa
test('vida de la portada: topes, saltos y marca de un solo uso',()=>{
  assert.match(PAGE,/const GR_MOV_TOPE=1[0-4]\d\d;/,'tope de unos 1,3 s');
  assert.match(PAGE,/function grMovOn\(\)\{return PREFS\.efectos!==false&&!\(window\.matchMedia&&matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches\)/,'salta con efectos apagados y con «menos movimiento»');
  assert.match(PAGE,/e\.defaultPrevented\|\|\(e\.button\|\|0\)!==0\|\|e\.ctrlKey\|\|e\.metaKey\|\|e\.shiftKey\|\|e\.altKey/,'no intercepta modificadores ni otros botones');
  assert.match(PAGE,/case 'campgo':if\(Store\.campaigns\.select\(b\.dataset\.id\)\)\{if\(b\.closest\('#gr-estanteria'\)\)grIrCampanaMarca\(b\.dataset\.id\);recarga\(\);\}break;/,'la marca solo desde el lomo de la estantería');
  assert.match(PAGE,/try\{grIrCampana\(\);\}catch\(e\)\{console\.warn\('grIrCampana',e\);\}[^\n]*\nshowView\(\);/,'la marca se consume al arrancar, antes del primer showView');
  assert.match(PAGE,/function grTransicion\(\{desde=null,hacia,alTerminar\}=\{\}\)/,'grTransicion reutilizable con {desde,hacia,alTerminar}');
});
