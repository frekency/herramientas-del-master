// Estilo base único «carta, cuero y papel» (capas 1, 2 y 3 de la migración): html[data-base="cuero"] se pone siempre en el arranque,
// sin interruptor. La carta de cartógrafo (#fondo, antes una mesa de madera) es el fondo de todas las páginas, el cuero enmarca (placa de
// la barra, barra fija del combate en el móvil, diálogos y bloqueo) y el contenido va sobre papel opaco. Las variables --base-* son el
// único sitio donde se cambian los colores de la carta, el cuero y el papel (el dibujo de la carta, en FondoMapa: tests/fondo-mapa.test.mjs). Tema oscuro único (papel envejecido oscuro y tinta clara); impreso, tinta oscura sobre papel claro.
// Todo lo decorativo va en @media screen: la impresión no cambia. La barra conserva todas sus funciones (mismos ids, data-act y rutas).
// Estático, más un flujo en Edge/Chrome (variable BROWSER para otro; si no hay ninguno, esa parte se salta).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,PAGE,SCRIPTS,testNav} from './lib.mjs';

const ARRANQUE=SCRIPTS.find(s=>s.includes("dataset.skin='limpio'"));
function arranca(prefs,tema){
  const m=new Map();if(prefs!==undefined)m.set('combat-prefs-v1',JSON.stringify(prefs));if(tema)m.set('combat-theme',tema);
  const html={dataset:{},lang:'',classList:{contains:()=>false}};
  new Function('Store','document',ARRANQUE)({get:k=>m.has(k)?m.get(k):null},{documentElement:html});
  return html.dataset;
}
const CSS=[...PAGE.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
const partes=sel=>{const o=[];let d=0,a='';for(const ch of sel){if(ch==='(')d++;if(ch===')')d--;if(ch===','&&!d){o.push(a);a='';}else a+=ch;}o.push(a);return o.map(x=>x.trim()).filter(Boolean);};   // las comas de :is(…) no separan selectores
const REGLAS=[...CSS.matchAll(/([^{}]*)\{([^{}]*)\}/g)];
// bloques @media (cuerpo entero, con llaves anidadas)
function bloques(re){const o=[];for(const m of CSS.matchAll(re)){let i=m.index+m[0].length,d=1;const ini=i;while(i<CSS.length&&d){if(CSS[i]==='{')d++;else if(CSS[i]==='}')d--;i++;}o.push(CSS.slice(ini,i-1));}return o;}

test('el arranque pone siempre html[data-base="cuero"], con o sin preferencias, y no lee la preferencia antigua del tema',()=>{
  assert.ok(ARRANQUE,'no se encuentra el script de arranque');
  assert.equal(arranca().base,'cuero');
  assert.equal(arranca({estilo:['mesa-arcana']}).base,'cuero');
  // el tema es oscuro y único: una clave «combat-theme» que quede en el almacenamiento no se lee ni pone atributo de tema
  for(const t of ['light','dark',''])assert.equal(arranca({},t).theme,undefined,'el arranque pone data-theme con combat-theme='+t);
  assert.equal(arranca({},'light').base,'cuero');
  assert.ok(!ARRANQUE.includes('combat-theme'),'el arranque lee combat-theme');
  assert.ok(!/data-pfestilo="(base|cuero|limpio)"/.test(PAGE),'el estilo base no tiene casilla ni interruptor');
});

test('todo el CSS del estilo base cuelga de html[data-base="cuero"], sin !important, y @media print no lo toca',()=>{
  const base=REGLAS.filter(([,s,b])=>/data-base|--base-/.test(s+b));
  assert.ok(base.length>=60,'faltan reglas del estilo base');
  for(const [,sel,b] of base){
    const soloTokens=/^\s*(--[\w-]+\s*:[^;]*;?\s*)+$/.test(b)&&!/--base-/.test(b);   // los tokens --gr-* se comparten con las zonas del Grimorio
    // los libros de campaña y del compendio (en su zona) y la ficha a pantalla completa (html.ficha-max) solo leen madera, cuero y latón de
    // --base-*: no los definen ni dependen de data-base (salvo el libro, que puede teñir el cuero de sus diálogos con su paleta: --base-x:var(--gc-…|--gk-…))
    const zona=(/^html\[data-estilo~="grimorio-(campana|compendio)"\]/.exec(sel.trim())||[])[1],pal=zona==='campana'?'gc':'gk';
    const soloLee=!/data-base/.test(sel)&&[...b.matchAll(/--base-[\w-]+\s*:([^;]*)/g)].every(m=>zona&&new RegExp('^\\s*var\\(--'+pal+'-[\\w-]+\\)\\s*$').test(m[1]));
    // también vale el ámbito con especificidad cero, «:where(html[data-base="cuero"]…)» (redes de seguridad que no deben ganar a nada)
    for(const s of partes(sel))if(!(soloTokens&&/^html\[data-estilo~="grimorio-(ficha|compendio|campana)"\]/.test(s))&&!(soloLee&&/^(html\[data-estilo~="grimorio-(compendio|campana)"\]|html\.ficha-max )/.test(s)))assert.match(s,/^(html\[data-base="cuero"\]|:where\(html\[data-base="cuero"\][ )])/,'selector fuera de ámbito: '+s);
    assert.ok(!/!important/.test(b),'sin !important: '+sel.trim().slice(0,90));
  }
  // en @media print, lo único del estilo base que se permite es ocultar sus capas de pantalla (p. ej. las de la vida de la portada)
  for(const p of bloques(/@media print\s*\{/g))for(const [r,,b] of p.matchAll(/([^{}]*)\{([^{}]*)\}/g))
    if(/data-base|--base-/.test(r))assert.ok(/^\s*display:\s*none\s*;?\s*$/.test(b),'una regla del estilo base en @media print: '+r.trim().slice(0,120));
  // lo que pinta (fondo, hojas de papel, placa, diálogos) va en @media screen; fuera solo hay variables y lo que se oculta al imprimir
  const pant=bloques(/@media screen[^{]*\{/g).join('\n');
  for(const s of ['html[data-base="cuero"]{background:','.vpage:not(#view-inicio)','.mbox::after','#lockscr .lkbox{','.bar-in::after'])assert.ok(pant.includes(s),'no está en @media screen: '+s);
});

// ---------- en el navegador ----------
const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const go=async h=>{location.hash=h;await wait(450);};
  const H=document.documentElement,vis=el=>!!el&&getComputedStyle(el).display!=='none'&&!el.closest('[hidden]');
  const rgb=s=>{const m=s.match(/rgba?\\(([\\d.]+),? ([\\d.]+),? ([\\d.]+)(?:,? \\/?\\s*([\\d.]+))?/);return m?[+m[1],+m[2],+m[3],m[4]===undefined?1:+m[4]]:null;};
  const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]);};
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  const inv=()=>[...document.querySelectorAll('.bar [data-act],.bar [id],.pagenav [data-act],.pagenav a[href],.pagenav [id]')].filter(e=>!e.closest('#grbar')&&e.id!=='grbar-est'&&e.id!=='grbar'&&!/^(prev|next|endbtn|undo|lastroll)$/.test(e.id)).map(e=>e.tagName+(e.id||'')+(e.dataset.act||'')+(e.getAttribute('href')||'')).join(' ');
  try{
    await wait(1200);
    PREFS.efectos=false;   // desde 900 px el cambio de libro lleva su efecto (cierre y apertura, o el tope de 3,5 s con el tiempo virtual): el flujo va sin Efectos, con el cambio en el acto
    ok('el estilo base está puesto',H.dataset.base==='cuero');
    await go('#cambios');   // la barra a todo el ancho se mide en una vista que no es un libro (en los libros, desde 900 px, es la placa de latón)
    const inv0=inv();
    {const bi=document.querySelector('.bar-in'),r=bi.getBoundingClientRect(),n=bi.querySelector('.nav');
     ok('desde 681 px la placa es una barra a todo el ancho: «Inicio», título, .pagenav y herramientas dentro, «Entrar» al final',innerWidth>=681&&r.width>=innerWidth-40
       &&bi.querySelector(':scope > .brand + .bar-tit + .pagenav')&&!!n&&n.lastElementChild?.id==='acct-btn'&&!document.querySelector('body > .pagenav, .bar + .pagenav'));}
    ok('sin atributo de tema',!('theme' in H.dataset));
    ok('color-scheme oscuro',getComputedStyle(H).colorScheme==='dark');
    for(const t of ['oscuro']){
      for(const h of ['#inicio','#compendio','#personajes','#campana','#utilidades','#cambios','#combate']){
        await go(h);
        {const f=document.getElementById('fondo'),cs=f&&getComputedStyle(f);
         ok(t+' '+h+': el fondo de la página es la carta (#fondo fija, bajo todo, con su dibujo)',!!cs&&cs.display==='block'&&cs.position==='fixed'&&cs.zIndex==='-1'&&cs.pointerEvents==='none'&&!!f.querySelector('svg.fm-base'));}
        // T4 (opción B): en la portada no hay cabecera (el libro es el menú); en el resto, una fila con «Inicio» y el título de la vista.
        // Los efectos (#grbar) y la píldora #grbar-est siguen en el DOM pero no se ven: los efectos están en su renglón del catálogo
        {const bar=document.querySelector('header.bar'),bi=document.querySelector('.bar-in'),fila=el=>{const a=el.getBoundingClientRect(),b=bi.getBoundingClientRect();return a.top>=b.top-1&&a.bottom<=b.bottom+1&&a.height<b.height;};
         // placa de latón (libro-placa.css): desde 900 px, en las pantallas que son un libro (catálogo, compendio, Personajes, campaña y combate),
         // la cabecera es una placa sobre el borde de la cubierta con «Inicio», el campo de búsqueda y la cuenta; sin título, secciones ni efectos, y sin ocupar sitio (--barh 0)
         const placa=H.classList.contains('libro-placa'),libro=['#inicio','#compendio','#personajes','#campana','#combate'].includes(h);
         ok(t+' '+h+': '+(libro?'es un libro y lleva la placa':'no es un libro y lleva la barra'),placa===libro);
         if(placa){const br=bar.getBoundingClientRect(),q=h==='#inicio'?document.querySelector('#gr-estanteria>.cat-buscador.cat-en-placa'):bar.querySelector('.placa-q');
           ok(t+' '+h+': la placa lleva «Inicio», el campo y la cuenta en una fila, sin título, secciones ni efectos, dentro de la ventana y sin ocupar sitio (--barh 0)',vis(bar)&&vis(document.getElementById('brand'))&&document.getElementById('brand').getAttribute('href')==='#inicio'&&document.getElementById('brand').textContent==='Inicio'
             &&!!q&&vis(q)&&vis(document.getElementById('acct-btn'))&&!vis(document.getElementById('bar-tit'))&&!document.querySelector('.pagenav').checkVisibility()&&!vis(document.getElementById('grbar'))&&!vis(document.getElementById('grbar-est'))
             &&[...bi.querySelectorAll('.brand,.placa-q,.nav .btn,.nav select')].filter(e=>e.checkVisibility()).every(fila)&&br.left>=0&&br.right<=innerWidth&&br.width<innerWidth-40
             &&parseFloat(getComputedStyle(H).getPropertyValue('--barh'))===0);}
         if(h==='#inicio')ok(t+' '+h+': la portada no lleva la barra ni secciones, solo la placa (--barh 0)',!document.querySelector('.pagenav').checkVisibility()&&document.body.classList.contains('en-portada')&&parseFloat(getComputedStyle(H).getPropertyValue('--barh'))===0&&(catCambiaSec('mesa'),!!document.querySelector('#gr-estanteria [data-act="grefectos"]')));   // el catálogo solo pinta la cinta abierta: los efectos van en la Mesa
         else if(!placa)ok(t+' '+h+': una fila con «Inicio» y el título, sin secciones, efectos ni botón de tema',vis(bar)&&!document.body.classList.contains('en-portada')&&vis(document.getElementById('brand'))&&document.getElementById('brand').getAttribute('href')==='#inicio'&&document.getElementById('brand').textContent==='Inicio'
           &&!!document.getElementById('bar-tit').textContent&&vis(document.getElementById('bar-tit'))&&!vis(document.getElementById('grbar'))&&!vis(document.getElementById('grbar-est'))&&!document.querySelector('#grbar .grbar-tema')&&!!document.querySelector('#grbar .grbar-ef input')
           &&[...document.querySelectorAll('.pagenav a.main,.pagenav a.sub')].every(a=>!vis(a))&&[...bi.querySelectorAll('.brand,.bar-tit,.nav .btn,.nav select')].filter(e=>e.checkVisibility()).every(fila)
           &&Math.abs(parseFloat(getComputedStyle(H).getPropertyValue('--barh'))-bar.offsetHeight)<=1);}
        ok(t+' '+h+': sin desplazamiento horizontal',H.scrollWidth<=innerWidth+1);
        // con el libro de campaña, la vista deja de ser hoja (el libro va sobre la carta) y el papel es la página del libro (.gc-pagina)
        // con los libros del compendio (#compendio abre el último libro: al empezar, el Bestiario, tanda C3), la página izquierda del libro (.gk-izq)
        if(h!=='#inicio'){const p=document.querySelector('.vpage:not([hidden])'),gc=h==='#campana'&&/(^| )grimorio-campana( |$)/.test(H.dataset.estilo||'')&&p.querySelector('.gc-pagina');
          const gk=h==='#compendio'&&/(^| )grimorio-compendio( |$)/.test(H.dataset.estilo||'')&&p.querySelector('.gk-libro .gk-izq');
          // el combate desde 900 px es el libro del combate (css/libro-combate.css, L1): main.wrap es la cubierta y el papel, su página izquierda (la section)
          // Personajes es un libro desde 900 px (la lista o el creador): el papel es su página izquierda
          const pj=h==='#personajes'&&innerWidth>=900&&p.querySelector('.pl-libro .pl-izq,.cl-libro .cl-izq');
          const v=h==='#combate'?document.querySelector(innerWidth>=900?'main.wrap > section':'main.wrap'):gc||gk||pj||p;const cs=getComputedStyle(v),b=rgb(cs.backgroundColor),f=rgb(cs.color);
          ok(t+' '+h+': el contenido es una hoja de papel opaca con tinta legible',b&&b[3]===1&&ratio(f,b)>=4.5);}
      }
    }
    ok('la barra conserva lo mismo tras recorrer las páginas',inv()===inv0);
    // diálogo: marco de cuero, cuerpo de papel, Escape lo cierra
    await go('#compendio');
    document.querySelector('[data-act="pfopen"]')?.click()||(document.getElementById('prefmodal').hidden=false);await wait(300);
    const d=document.getElementById('prefmodal'),box=d.querySelector('.mbox'),cuerpo=d.querySelector('.mbody');
    ok('Preferencias se abre como diálogo modal',d.open&&d.matches(':modal'));
    ok('Preferencias ya no ofrece tema',!document.getElementById('pf-theme')&&![...d.querySelectorAll('label')].some(l=>/^\s*Tema/.test(l.textContent)));
    ok('la caja es de cuero (textura) y el cuerpo de papel opaco',/url\\(/.test(getComputedStyle(box).backgroundImage)&&rgb(getComputedStyle(cuerpo).backgroundColor)[3]===1);
    ok('el título va en crema sobre el cuero',ratio(rgb(getComputedStyle(d.querySelector('.mhead h2')).color),[58,45,37])>=4.5);
    d.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));d.close();await wait(200);
    ok('se cierra',!d.open);
    // jugador: sin combate, mesa, tablas, módulos ni revisión
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');jugNav();await go('#inicio');
    ok('el jugador no ve combate, mesa, tablas ni módulos en la barra',['#combate','#mesa','#compendio/tablas','#modulos'].every(h=>document.querySelector('.pagenav a[href="'+h+'"]').hidden));
    {state.active=true;const w=document.querySelector('main.wrap');if(w)w.hidden=true;navCombat();ok('el jugador no ve la píldora del combate',document.getElementById('nav-cbpill').hidden);
     Store.campaigns.setRol(Store.campaigns.active(),'master');navCombat();ok('el máster sí la ve con un combate en curso',!document.getElementById('nav-cbpill').hidden);state.active=false;navCombat();}
    Store.campaigns.setRol(Store.campaigns.active(),'master');jugNav();
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

testNav('Estilo base: la carta de fondo, papel en el contenido, placa en todas las páginas y diálogos de cuero',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__base.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-base-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1280,900','--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__base.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=39,'el flujo se quedó a medias ('+R.c.length+')');   // 3 iniciales + 7 páginas (3, más 1 si no es #inicio) + barra + 5 del diálogo + 3 del jugador
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
