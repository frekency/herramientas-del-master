// Vida de la portada (el catálogo): abrir un libro con la portada que crece (catAbreLibro), dados en la página derecha y el menú de los dados
// rápidos, el combate (id «pantalla» de B2: un libro más desde 900 px, con el efecto de libro), la bandeja de los dados y entrada directa en #campana tras cambiar de campaña desde su renglón. Todo es
// presentación encima de la navegación de siempre: con «menos movimiento» o los efectos apagados se navega al instante y sin capas; con
// efectos, a mitad de la animación se navega a la misma ruta y las capas (.cat-clon) se retiran siempre; Ctrl o el botón central no se
// interceptan y un doble clic navega una sola vez. A escritorio abre el renglón; en la versión reducida (390 px) el renglón lleva a la página
// del libro y abre «Abrir». Desde la tanda 7, a escritorio y hacia un libro no hay clon: el catálogo se cierra y se abre el libro (libroCambia).
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta. El tiempo es virtual (--virtual-time-budget).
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
// datos comunes: dos campañas, un personaje y tres tablas propias
const PREP=`
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n+(v||x===undefined?'':' '+JSON.stringify(x)),!!v]);
  const G=()=>document.getElementById('gr-estanteria'),q=s=>G().querySelector(s);
  const capas=()=>document.querySelectorAll('.cat-clon').length;
  const inicio=async()=>{location.hash='#inicio';await wait(400);};
  const ver=el=>{el.scrollIntoView({block:'center'});return el;};
  const ancho=()=>innerWidth>=900;
  const ren=s=>[...G().querySelectorAll('#cat-izq .cat-renglon')].find(r=>r.matches(s));
  // lo que se pulsa para abrir un libro: a escritorio, su renglón; en la versión reducida el renglón solo lleva a la página del libro y abre «Abrir»
  const blanco=(sec,s)=>{catCambiaSec(sec);const r=ren(s);if(ancho())return ver(r);r.click();return ver(q('#cat-der .cat-abrir'));};
  // elegir un objeto de la mesa y devolver su «Abrir» (en la versión reducida, tocando el renglón: pasa a la página del libro)
  const elige=id=>{catCambiaSec('mesa');if(ancho())catElige(id,false);else ren('[data-cat-id="'+id+'"]').click();return ver(q('#cat-der .cat-abrir'));};
  // el acceso obligatorio (#acctmodal, modal) se abre al terminar de arrancar, según la red: mientras está abierto, el resto de la página es
  // inerte y no puede recibir el foco. Se espera a que se abra (como en los demás tests de navegador) y se cierra
  const sinAcceso=()=>{const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}};
  const esperaAcceso=async()=>{${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));sinAcceso();await wait(100);};
  const datos=()=>{Store.campaigns.create('La cripta del eco');Store.campaigns.create('Tumba de la aniquilación');if(!pjCargado)pjLoad();
    PJ.push(Ficha.norm({id:'p1',nombre:'Aria',niveles:[{c:'mago',hp:6}],origen:'libre'}));TABLES.push(tbMake('Nombres de aventureros',10,['Nombre'],{Nombre:['Aldric','Bram','Corwin','Darian','Edric','Faelan','Garrick','Halvar','Ivo','Jareth']},'{Nombre}'),tbMake('Botín de bolsillo',6,['Objeto'],{Objeto:['Un dado','Una gema','Un mapa','Una llave','Una moneda','Un anillo']},'{Objeto}'),tbMake('Encuentro en el camino',6,['Quién'],{'Quién':['Un mercader','Lobos','Una patrulla','Un peregrino','Un goblin','Bandidos']},'{Quién}'));renderHome();};`;
const fin=`R.err=window.__err||[];const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);`;

const TAIL_LIBRO=`<script>
(async()=>{${PREP}
  try{
    await wait(1200);await esperaAcceso();await inicio();datos();await wait(200);
    // (a) efectos apagados: navega en el acto y no deja capas
    PREFS.efectos=false;
    blanco('comp','[data-grlib="conjuros"]').click();
    ok('efectos apagados: navega en el acto, sin capas',location.hash==='#compendio/conjuros'&&!capas());
    await wait(300);await inicio();delete PREFS.efectos;
    // (b) con efectos: la portada del libro elegido crece y, al acabar, la ruta es la del libro y no queda ninguna capa
    {const a=blanco('pj','a[href="#personajes/p1"]');let n=0;const f=()=>n++;addEventListener('hashchange',f);
      // en escritorio (tanda 7) no hay clon que crece: el catálogo se cierra y se abre la hoja partiendo el libro en clones (.libro-clon: se anota si aparecen)
      let partido=0;const mo=new MutationObserver(ms=>{for(const m of ms)for(const x of m.addedNodes)if(x.nodeType===1&&x.matches('.libro-clon'))partido++;});mo.observe(document.body,{childList:true,subtree:true});
      a.click();const c=document.querySelector('.cat-clon');
      if(ancho())ok('con efectos, en escritorio, sin clon: la cubierta cierra y abre (y no se navega dos veces mientras)',capas()===0&&grAbriendo&&location.hash==='#personajes/p1');
      else ok('con efectos, la portada sale como un clon fijo (aria-hidden, sin pulsaciones)',capas()===1&&!!c&&c.classList.contains('cat-portada')&&c.querySelector('.cat-ptit').textContent==='Aria'&&c.getAttribute('aria-hidden')==='true'&&getComputedStyle(c).pointerEvents==='none'&&location.hash==='#inicio');
      // (d) doble clic y otros libros durante la animación: no navegan otra vez
      a.click();ren('a[href="#personajes"]').click();
      await wait(2200);removeEventListener('hashchange',f);mo.disconnect();
      ok('tras la animación, la ruta es la del libro y no queda ninguna capa',location.hash==='#personajes/p1'&&!capas()&&!grAbriendo,{h:location.hash,c:capas()});
      ok('doble clic y clics durante la animación: una sola navegación',n===1,n);
      if(ancho()){await wait(1500);   // más que LIBRO_TOPE desde el clic: termine la animación o el tope, todo limpio
        ok('en escritorio, el cambio de libro parte el libro y no deja clones, parpadeo, libro oculto ni libroTr',partido>0&&!document.querySelector('.libro-clon,.libro-sombra,.libro-velo')&&libroTr===null&&!document.querySelector('#pj-body>.pjsheet')?.style.visibility&&!document.querySelector('#pj-body>.pjsheet')?.style.opacity,partido);}}
    // (c) Ctrl y botón central no se interceptan (el navegador abre otra pestaña)
    await inicio();
    {const a=blanco('comp','[data-grlib="reglas"]');let prev=null;
      for(const o of [{ctrlKey:true},{metaKey:true},{shiftKey:true},{button:1}]){
        const e=new MouseEvent('click',{bubbles:true,cancelable:true,...o});
        document.addEventListener('click',x=>{prev=x.defaultPrevented;x.preventDefault();},{once:true});   // que la prueba no abra pestañas
        a.dispatchEvent(e);
        ok('no se intercepta el clic con '+JSON.stringify(o),prev===false&&!capas()&&!grAbriendo);}}
    // menos movimiento: grMovOn() lo mira en cada clic
    {const b=blanco('comp','[data-grlib="dotes"]'),mm=window.matchMedia;window.matchMedia=s=>/reduced-motion/.test(s)?{matches:true,addEventListener(){},removeEventListener(){}}:mm.call(window,s);
      b.click();window.matchMedia=mm;
      ok('con «menos movimiento», navega en el acto y sin capas',location.hash==='#compendio/dotes'&&!capas());}
    // si la animación falla, se navega igual
    await inicio();
    {const b=blanco('comp','[data-grlib="especies"]'),o=Element.prototype.animate,w=console.warn;console.warn=()=>{};Element.prototype.animate=function(){throw new Error('prueba');};
      try{b.click();}finally{Element.prototype.animate=o;console.warn=w;}
      await wait(ancho()?1500:100);   // en escritorio no hay clon: la transición de cambio de libro suelta grAbriendo al acabar (o a GR_MOV_TOPE)
      ok('si la animación lanza, se navega igual y no queda capa',location.hash==='#compendio/especies'&&!capas()&&!grAbriendo);}
    // si la animación no avanza nunca, se navega igual a la mitad y el tope (GR_MOV_TOPE + 0,7 s) retira la capa
    await inicio();
    {const b=blanco('comp','[data-grlib="trasfondos"]'),o=Element.prototype.animate;Element.prototype.animate=function(k,op){const x=o.call(this,k,op);x.pause();return x;};
      try{b.click();}finally{Element.prototype.animate=o;}
      await wait(1000);const h1=location.hash,c1=capas();await wait(1200);
      ok('animación atascada: navega igual y el tope retira la capa',h1==='#compendio/trasfondos'&&c1===(ancho()?0:1)&&!capas()&&!grAbriendo,{h1,c1});}
    // 20 entradas y salidas seguidas sin capas colgadas
    {let mal=0;const L=[['comp','[data-grlib="conjuros"]'],['pj','a[href="#personajes/p1"]'],['comp','[data-grlib="reglas"]'],['comp','[data-grlib="homebrew"]']];
      for(let i=0;i<20;i++){await inicio();const a=blanco(...L[i%4]);
        a.click();await wait(2200);if(location.hash!==a.getAttribute('href')||capas()||grAbriendo)mal++;}   // con el tiempo virtual las animaciones no avanzan y la capa la retira el tope de 2 s
      ok('20 entradas y salidas sin capas colgadas',!mal,mal);}
    // los renglones que abren diálogos o recargan (data-act) no llevan la animación
    await inicio();
    {const b=blanco('camp','button[data-grlomo="campana"][data-act="campopen"]');b.click();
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
    PREFS.bandejaDados=false;   // d20 rápido en el aviso, síncrono, como antes de la bandeja de dados (la prueba bandeja-dados-ui)
    // (f) el combate (renglón «pantalla» de B2) es un libro más (fase L5): sin efectos entra en #combate en el acto y sin capas; con efectos, desde 900 px, abre con el efecto de libro (libroCambia), sin clon del catálogo (.cat-clon) ni círculo
    const quieto=async()=>{for(let i=0;i<400&&(grAbriendo||libroTr||document.documentElement.dataset.page!=='combate');i++)await wait(20);};
    PREFS.efectos=false;elige('pantalla').click();
    ok('pantalla con efectos apagados: #combate en el acto y sin capas',location.hash==='#combate'&&!capas()&&!grAbriendo);
    await inicio();delete PREFS.efectos;
    elige('pantalla').click();
    ok('pantalla con efectos: #combate sin círculo ni clon del catálogo; en escritorio, con el efecto de libro en marcha',location.hash==='#combate'&&!capas()&&!document.querySelector('.grtr')&&grAbriendo===ancho());
    await quieto();
    ok('al acabar el efecto no queda nada colgado y se ve el combate',!grAbriendo&&!libroTr&&!document.querySelector('.libro-clon,.libro-sombra,.libro-velo,.cat-clon')&&document.documentElement.dataset.page==='combate'&&!document.querySelector('main.wrap').hidden&&!document.querySelector('main.wrap').style.visibility);
    PREFS.efectos=false;
    // con un combate en curso («Seguir el combate») igual; la ventana de mesa no cambia: ni con efectos hay animación
    await inicio();state.active=true;state.round=2;renderHome();
    {const b=elige('pantalla');b.click();
      ok('con combate en curso también entra en #combate',b.textContent==='Seguir el combate'&&location.hash==='#combate'&&!capas());}
    state.active=false;delete PREFS.efectos;
    await inicio();elige('ventana').click();
    ok('«Pantalla del máster» (la ventana de mesa) sin animación, ni con efectos',location.hash==='#mesa'&&!capas()&&!grAbriendo&&!libroTr&&!document.querySelector('.libro-clon'));
    // (e) dados: el menú de siempre («Más tiradas») en la página derecha
    await inicio();sinAcceso();elige('dados');
    const b=ver(q('#cat-der button[data-grobj="dados"]'));
    ok('el menú de los dados es un botón con menú y nombre accesible',b.getAttribute('aria-haspopup')==='menu'&&b.getAttribute('aria-expanded')==='false'&&(b.getAttribute('aria-label')||'').length>5&&!b.hasAttribute('href')&&!!b.closest('.cat-dados-w'));
    b.click();
    const m=document.getElementById('cat-dados-m'),its=m?[...m.querySelectorAll('[role="menuitem"]')]:[];
    ok('se abre el menú con el foco en la primera opción',!!m&&m.getAttribute('role')==='menu'&&b.getAttribute('aria-expanded')==='true'&&b.getAttribute('aria-controls')==='cat-dados-m'&&document.activeElement===its[0]);
    ok('opciones: tabla al azar, d20, d100 y todas las tablas (sin «Repetir» todavía)',['azar','d20','d100','tablas'].every(k=>m.querySelector('[data-grdm="'+k+'"]'))&&!m.querySelector('[data-grdm="ultima"]'));
    ok('opciones de 44 px o más y dentro de la ventana',its.every(i=>i.getBoundingClientRect().height>=44)&&m.getBoundingClientRect().left>=0&&m.getBoundingClientRect().right<=innerWidth);
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));
    ok('las flechas recorren el menú',document.activeElement===its[1]);
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    ok('Escape cierra y devuelve el foco al botón',!document.getElementById('cat-dados-m')&&b.getAttribute('aria-expanded')==='false'&&document.activeElement===b);
    b.click();document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
    ok('un clic fuera lo cierra',!document.getElementById('cat-dados-m'));
    // «Tirar una tabla al azar» usa el tirador del libro de Tablas (tbRoll) y lo dice en el aviso con «Ver tabla», que abre esa tabla en su libro (D8)
    // tbRoll es del módulo y no se puede espiar: con Math.random fijo, el aviso debe decir lo mismo que da tbRoll con la tabla elegida
    {let esperado=null;const mr=Math.random;Math.random=()=>0;
      try{b.click();document.querySelector('#cat-dados-m [data-grdm="azar"]').click();
        const tb=[...TABLES,...MODTB].find(x=>x&&x.id===grDadosUlt);if(tb)esperado=tb.n+' (d'+tb.rows+'): '+(tbRoll(tb).text||'(vacío)');}finally{Math.random=mr;}
      const t=document.getElementById('toast');
      ok('«Tirar una tabla al azar» tira con tbRoll y muestra el resultado con «Ver tabla»',esperado!==null&&t.textContent.startsWith(esperado)&&t.classList.contains('show')&&/\\(d\\d+\\): /.test(t.textContent)&&!!t.querySelector('a.tundo[href^="#compendio/tablas/"]')&&!!grDadosUlt);
      b.click();ok('después aparece «Repetir la última»',!!document.querySelector('#cat-dados-m [data-grdm="ultima"]'));
      document.querySelector('#cat-dados-m [data-grdm="d20"]').click();
      ok('d20 sale en el aviso con un número de 1 a 20',/^d20: ([1-9]|1\\d|20)$/.test(t.textContent));}
    // sin tablas: el mensaje y los enlaces a Tablas y Módulos
    {const T0=TABLES.splice(0),M0=MODTB.splice(0);b.click();const mm=document.getElementById('cat-dados-m');
      ok('sin tablas: «No hay tablas: añade las tuyas o activa un módulo» con enlaces',/No hay tablas: añade las tuyas o activa un módulo/.test(mm.textContent)&&!mm.querySelector('[data-grdm="azar"]')&&!!mm.querySelector('a[href="#compendio/tablas"]')&&!!mm.querySelector('a[href="#modulos"]'));
      grDadosCierra(false);renderHome();
      ok('sin tablas, «Tabla al azar» de la página está desactivado',q('#cat-der [data-cat-tirar="tabla"]').disabled);
      TABLES.push(...T0);MODTB.push(...M0);renderHome();}
    // los dados de la página: d20, d100 y tabla al azar, con el resultado en la línea viva de la página y los dados sobre la bandeja
    {const t=()=>q('#cat-der .cat-tirada'),band=()=>q('#cat-der .cat-o-dados'),caras=()=>[...band().querySelectorAll('.cat-gana text:not(.cat-dl)')].map(x=>x.textContent.replace(/\\.$/,''));   // el número de la cara que quedó arriba (sin el punto del 6. y el 9.)
      catDado=null;renderHome();
      ok('antes de tirar, la bandeja está vacía (dados 3D en reposo, de canto, sin cara ganadora)',!!band()&&!!band().querySelector('.cat-band .cat-fieltro .cat-quieto, .cat-band .cat-fieltro.cat-quieto')&&!caras().length&&/vacía/.test(band().getAttribute('aria-label')));
      ok('los dados son 3D: caras con preserve-3d y sin mostrar su revés',getComputedStyle(band().querySelector('.cat-d3d')).transformStyle==='preserve-3d'&&getComputedStyle(band().querySelector('.cat-d3c')).backfaceVisibility==='hidden');
      q('#cat-der [data-cat-tirar="d20"]').click();
      ok('«Tirar d20» deja el resultado en la página, en una región viva',t().getAttribute('aria-live')==='polite'&&/^([1-9]|1\\d|20)d20$/.test(t().textContent));
      // la cara se mide ya caída: mientras .cat-rodando anima (rx, rz y x0 al azar, hasta 1,7 s) el icosaedro va girado y la altura del número varía con la tirada
      for(let i=0;i<30&&band().classList.contains('cat-rodando');i++)await wait(100);
      // 18 px es la cifra a 1280 de ancho útil; el navegador sin cabeza con --window-size=1280 da innerWidth 1256 (sin el marco) y los números de dos cifras (10-19) miden ~17,9 px, así que el mínimo se escala con el ancho real
      {const n=t().querySelector('span').textContent,tx=band().querySelector('.cat-dado.cat-d20 .cat-gana text'),h=tx.getBoundingClientRect().height;
        ok('el d20 (icosaedro de 20 caras) cae con la cara del resultado de frente (≥ 18 px a 1280; menos en el móvil)',band().querySelectorAll('.cat-d20 .cat-d3c').length===20&&caras().join()===n&&(innerWidth<900||h>=18*innerWidth/1280),{n,h,w:innerWidth});}
      q('#cat-der [data-cat-tirar="d100"]').click();
      ok('«d100», de 1 a 100',/^([1-9]\\d?|100)d100$/.test(t().textContent));
      {const n=+t().querySelector('span').textContent,c=caras();
        ok('el d100 son dos d10: decenas y unidades',band().querySelectorAll('.cat-dado.cat-d10').length===2&&c[0]===String(Math.floor(n%100/10)*10).padStart(2,'0')&&c[1]===String(n%10));}
      let esperado=null;{const mr=Math.random;Math.random=()=>0;   // como arriba: el resultado de la página es el de tbRoll con la tabla elegida
        try{q('#cat-der [data-cat-tirar="tabla"]').click();const tb=[...TABLES,...MODTB].find(x=>x&&x.id===grDadosUlt);if(tb)esperado={t:tbRoll(tb).text||'(vacío)',q:tb.n+' · d'+tb.rows};}finally{Math.random=mr;}}
      ok('«Tabla al azar» tira con tbRoll y dice la tabla y su dado',!!esperado&&t().querySelector('span').textContent===esperado.t&&t().querySelector('small').textContent.endsWith(esperado.q)&&/ · d\\d+$/.test(t().querySelector('small').textContent)&&!!grDadosUlt);
      ok('la tabla: su dado con la fila y el texto en una etiqueta de papel',caras().length>=1&&band().querySelector('.cat-etq')?.textContent===t().querySelector('span').textContent);
      renderHome();ok('el último resultado sigue en la bandeja tras repintar',band().querySelector('.cat-etq')?.textContent===t().querySelector('span').textContent);
      // el selector: cantidad, caras de 2 a 100 y modificador; «Tirar» con lo elegido
      const pon=(n,c,m)=>{const d=q('#cat-der');d.querySelector('#cat-dn').value=n;d.querySelector('#cat-dc').value=c;d.querySelector('#cat-dm').value=m;d.querySelector('#cat-dc').dispatchEvent(new Event('input',{bubbles:true}));};
      const num=()=>[...band().querySelectorAll('.cat-gana text:not(.cat-dl)')].map(x=>+x.textContent);
      ok('los dados de siempre: d2, d4, d6, d8, d10, d12, d20 y d100',[...q('#cat-der .cat-dcaras').querySelectorAll('[data-cat-tirar]')].map(b=>b.textContent).join()==='d2,d4,d6,d8,d10,d12,d20,d100');
      pon(3,6,2);ok('«Tirar» dice lo que va a tirar',q('#cat-der [data-cat-tirar="libre"]').textContent.trim()==='Tirar 3d6+2'&&q('#cat-der [data-cat-tirar="d6"]').getAttribute('aria-pressed')==='true');
      q('#cat-der [data-cat-tirar="libre"]').click();
      {const v=num();ok('3d6+2: tres d6 en la bandeja y el total con el modificador en la línea viva',band().querySelectorAll('.cat-dado.cat-d6').length===3&&v.every(x=>x>=1&&x<=6)&&+t().querySelector('span').textContent===v.reduce((a,b)=>a+b,0)+2&&/^3d6\\+2 · /.test(t().querySelector('small').textContent));}
      pon(1,37,0);q('#cat-der [data-cat-tirar="libre"]').click();
      ok('1d37: un dado redondeado con «d37» y su número, sin más',band().querySelectorAll('.cat-dado').length===1&&band().querySelector('.cat-dado.cat-d37 .cat-dl')?.textContent==='d37'&&num()[0]>=1&&num()[0]<=37&&t().querySelector('small').textContent==='d37');
      pon(1,2,0);q('#cat-der [data-cat-tirar="libre"]').click();ok('1d2: una moneda con 1 o 2',!!band().querySelector('.cat-dado.cat-d2')&&[1,2].includes(num()[0]));
      pon(1,100,0);q('#cat-der #cat-d100').click();q('#cat-der [data-cat-tirar="libre"]').click();
      ok('sin «dos d10», el d100 es un solo dado de 1 a 100',band().querySelectorAll('.cat-dado').length===1&&!!band().querySelector('.cat-dado.cat-d100')&&num()[0]>=1&&num()[0]<=100);
      q('#cat-der #cat-d100').click();
      pon(1,101,0);q('#cat-der [data-cat-tirar="libre"]').click();
      ok('101 caras no se tira: aviso, campo marcado y foco en él',/de 2 a 100/.test(q('#cat-der .cat-derr').textContent)&&q('#cat-der #cat-dc').getAttribute('aria-invalid')==='true'&&(document.activeElement.id==='cat-dc'||!q('#cat-der #cat-dc').offsetParent)&&!!band().querySelector('.cat-dado.cat-d100'));
      pon(4,8,-1);q('#cat-der [data-cat-tirar="libre"]').click();renderHome();
      ok('la configuración y la tirada siguen tras repintar',q('#cat-der #cat-dn').value==='4'&&q('#cat-der #cat-dc').value==='8'&&q('#cat-der #cat-dm').value==='-1'&&band().querySelectorAll('.cat-dado.cat-d8').length===4&&!q('#cat-der .cat-derr').textContent);
      pon(1,20,0);}
    ok('sin desplazamiento horizontal',document.documentElement.scrollWidth<=innerWidth+1);
    // el jugador no ve los dados ni la pantalla
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');renderHome();catCambiaSec('mesa');
    ok('el jugador no ve los dados ni la pantalla',!q('[data-grobj="dados"]')&&!q('[data-cat-tirar]')&&!q('[data-grobj="pantalla"]')&&!q('.cat-pantalla')&&!q('.cat-dados-w'));
    Store.campaigns.setRol(Store.campaigns.active(),'master');renderHome();
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  ${fin}
})();
</script>`;

// (g) entrada directa: el renglón de otra campaña recarga la página de verdad. La cabecera de esta página no borra los datos al recargar y lee
// la marca antes de que arranque la app; la segunda pasada comprueba que se entró en #campana y que la marca se consumió
const headCamp=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
  window.__fase=sessionStorage.getItem('__fase')||'';if(!window.__fase)localStorage.clear();window.__marca=sessionStorage.getItem('gr-ir-campana');</script>`;
const TAIL_CAMP=`<script>
(async()=>{${PREP}
  try{
    await wait(1200);
    if(window.__fase!=='1'){
      await inicio();datos();await wait(200);catCambiaSec('camp');
      const b=ren('button[data-grlomo="campana"][data-act="campgo"]');
      sessionStorage.setItem('__fase','1');sessionStorage.setItem('__id',b.dataset.id);
      b.click();   // select + marca + recarga
      return;
    }
    const id=sessionStorage.getItem('__id');sessionStorage.removeItem('__fase');
    ok('tras el renglón, la marca estaba puesta al recargar con el id de la campaña',window.__marca===id,window.__marca);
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
      if(u==='/'+nombre){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(cab,cola));}
      const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
      if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
      try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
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

// el mínimo es el número de comprobaciones del flujo completo: 13 en el del libro, 36 en el de la mesa y 6 en el de la campaña
testNav('Vida de la portada: abrir un libro (efectos, sin efectos, Ctrl, doble clic, topes)',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:180000},corre('__libro.html',head,TAIL_LIBRO,1280,13));
testNav('Vida de la portada: abrir un libro desde la página del libro (390 px)',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:180000},corre('__libro390.html',head,TAIL_LIBRO,390,13));
testNav('Vida de la portada: el combate como libro, la ventana de mesa y dados en la bandeja',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:180000},corre('__mesa.html',head,TAIL_MESA,1280,36));
testNav('Vida de la portada: dados a 390 px',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:180000},corre('__mesa390.html',head,TAIL_MESA,390,36));
testNav('Vida de la portada: el renglón de otra campaña entra directo en #campana tras recargar',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:180000},corre('__camp.html',headCamp,TAIL_CAMP,1280,6));

// Estático: CSS con ámbito del estilo base, sin !important, red de seguridad de «menos movimiento» y fuera de la impresión
test('vida de la portada: CSS con ámbito, sin !important, con «menos movimiento» y fuera de la impresión',()=>{
  const css=[...PAGE.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
  const partes=sel=>{const o=[];let d=0,a='';for(const ch of sel){if(ch==='(')d++;if(ch===')')d--;if(ch===','&&!d){o.push(a);a='';}else a+=ch;}o.push(a);return o.map(x=>x.trim()).filter(Boolean);};
  const reglas=[...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(m=>/\.grdm|\.cat-dados-w|\.cat-o-dados|\.cat-clon|\.cat-tirada|\.cat-rodando/.test(m[1]));
  assert.ok(reglas.length>=15,'faltan las reglas de la vida de la portada');
  for(const [,sel,b] of reglas){for(const s of partes(sel))assert.match(s,/^html\[data-base="cuero"\]/,'selector fuera de ámbito: '+s);assert.ok(!/!important/.test(b),'sin !important: '+sel);}
  assert.match(css,/@media print\{html\[data-base="cuero"\] \.grdm\{display:none\}\}/,'el menú de los dados no debe imprimirse');
  assert.ok(!/\.tomo-|\.grest-|grAbreLibro|grAreaPagina|grAbrePantalla/.test(PAGE.replace(/longrest/g,'')),'quedan restos de la estantería (tomo-, grest-, grAbreLibro, grAreaPagina, grAbrePantalla)');
  assert.match(css,/@media \(prefers-reduced-motion:reduce\)\{html\[data-base="cuero"\] \.cat-clon\{display:none\}\}/,'el clon de abrir, fuera con «menos movimiento»');
  assert.match(css,/@media print\{html\[data-base="cuero"\] \.cat-clon\{display:none\}\}/,'el clon de abrir no se imprime');
  // hay varios bloques «sin menos movimiento» (ficha, campaña, compendio…): el de los dados es el que anima .cat-d3p
  {const m=[...css.matchAll(/@media screen and \(prefers-reduced-motion:no-preference\)\{([\s\S]*?)\n\}/g)].find(b=>/\.cat-d3p\{/.test(b[1]));
   assert.ok(m&&/\.cat-rodando \.cat-d3p\{animation:cat-rueda[^}]*cat-bota/.test(m[1])&&/\.cat-rodando:not\(\.cat-ligero\) \.cat-d3d\{animation:cat-gira/.test(m[1]),'los dados 3D ruedan, botan y giran solo sin «menos movimiento» (y los ligeros no giran)');
   // la bandeja de dados (dadosBandeja) reutiliza el giro cat-gira en su propio bloque sin «menos movimiento»: fuera de esos bloques, ninguna
   const sinMov=/@media (?:screen and )?\(prefers-reduced-motion:no-preference\)\{/g;let resto='',i=0;
   for(const b of css.matchAll(sinMov)){let j=b.index+b[0].length,d=1;for(;j<css.length&&d;j++){if(css[j]==='{')d++;else if(css[j]==='}')d--;}resto+=css.slice(i,b.index);i=j;}
   resto+=css.slice(i);
   assert.ok(!/animation:cat-(rueda|gira|bota)/.test(resto),'la animación de los dados solo vive en bloques sin «menos movimiento»');}
  assert.match(css,/html\[data-base="cuero"\] \.cat-d3c\{[^}]*backface-visibility:hidden/,'las caras de los dados 3D no enseñan su revés');
  assert.ok(!/tc-c-vela|vela/.test(reglas.map(r=>r[0]).join('')),'sin restos de la vela del prototipo');
});

// Estático: el script respeta los topes, los saltos y el ámbito de la marca de la entrada directa
test('vida de la portada: topes, saltos y marca de un solo uso',()=>{
  assert.match(PAGE,/const GR_MOV_TOPE=1[0-4]\d\d;/,'tope de unos 1,3 s');
  assert.match(PAGE,/function grMovOn\(\)\{return PREFS\.efectos!==false&&!\(window\.matchMedia&&matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches\)/,'salta con efectos apagados y con «menos movimiento»');
  assert.match(PAGE,/e\.defaultPrevented\|\|\(e\.button\|\|0\)!==0\|\|e\.ctrlKey\|\|e\.metaKey\|\|e\.shiftKey\|\|e\.altKey/,'no intercepta modificadores ni otros botones');
  // abrir un libro del catálogo: mismas guardas y topes que la vida de la portada (navega a la mitad; la capa, como mucho GR_MOV_TOPE + 0,7 s)
  assert.match(PAGE,/function catAbreLibro\(e,a\)\{\n  if\(grAbriendo\)\{e\.preventDefault\(\);return;\}/,'catAbreLibro no navega dos veces');
  assert.match(PAGE,/grMovSalta\(e,f\)\)return;/,'catAbreLibro salta sin movimiento o con modificadores');
  assert.match(PAGE,/D=600,tMitad=setTimeout\(ir,D\*\.5\),tIr=setTimeout\(ir,GR_MOV_TOPE\),tFin=setTimeout\(acaba,GR_MOV_TOPE\+700\)/,'los topes de catAbreLibro');
  assert.match(PAGE,/case 'campgo':if\(Store\.campaigns\.select\(b\.dataset\.id\)\)\{if\(b\.closest\('#gr-estanteria'\)&&!b\.hasAttribute\('data-cat-solo'\)\)grIrCampanaMarca\(b\.dataset\.id\);libroCierra\(recarga\);\}break;/,'la marca solo desde el renglón del catálogo (no desde «Cambiar a esta campaña»); antes de recargar, la tapa se cierra');
  assert.match(PAGE,/let grEntra=false;try\{grEntra=grIrCampana\(\);\}catch\(e\)\{console\.warn\('grIrCampana',e\);\}[^\n]*\nshowView\(\);\nif\(grEntra\)requestAnimationFrame\(\(\)=>\{try\{libroAbre\(\);\}/,'la marca se consume al arrancar, antes del primer showView; si se entra en la campaña, su tapa se abre');
  // cerrar antes de recargar: con tope (se recarga aunque la animación no acabe) y en el acto sin movimiento, en el móvil o sin libro
  assert.match(PAGE,/const LIBRO_CIERRA_TOPE=[3-9]\d\d;/,'tope del cierre antes de recargar');
  {const tope=+PAGE.match(/const LIBRO_CIERRA_TOPE=(\d+);/)[1],cierre=+PAGE.match(/const LIBRO_CIERRA=(\d+),/)[1];
   assert.ok(tope>cierre,'el tope deja acabar el cierre ('+cierre+' ms) antes de recargar ('+tope+' ms)');}
  // el cierre es el del cambio de libro (libroParte + libroGira hasta -180°), sin View Transitions; el libro se queda cerrado hasta que la página se va
  assert.match(PAGE,/function libroCierra\(luego\)\{\n  let ya=false,c=null;const el=libroPartible\(\),sigue=\(\)=>\{if\(ya\)return;ya=true;clearTimeout\(t\);try\{luego\(\);\}finally\{setTimeout\(\(\)=>libroQuita\(c\),LIBRO_TOPE\);\}\},t=setTimeout\(sigue,LIBRO_CIERRA_TOPE\);\n  if\(!el\|\|!libroMueve\(\)\)\{sigue\(\);return;\}\n  try\{c=libroParte\(el,libroTitulo\(libroDe\(location\.href\)\)\);libroGira\(c,0,-180,LIBRO_CIERRA,LIBRO_EC\)\.then\(sigue,sigue\);\}catch\{libroQuita\(c\);c=null;sigue\(\);\}/,'libroCierra recarga siempre');
  // y tras recargar, solo la apertura (el motor sin cierre ni cambio)
  assert.match(PAGE,/function libroAbre\(\)\{\n  if\(libroTr\|\|!libroMueve\(\)\|\|!libroPartible\(\)\)return;\n  try\{libroEfecto\(\{sale:false,cambio:null,entra:true\}\);\}/,'libroAbre: solo la apertura, con las mismas guardas');
  // abrir un libro desde el catálogo en escritorio: la transición de cerrar y abrir, sin clon y con las mismas guardas
  assert.match(PAGE,/if\(libroAnima\(libroDe\(location\.href\),libroDe\(href\)\)\)\{\n    const suelta=\(\)=>\{clearTimeout\(tS\);_set_grAbriendo\(false\);\},tS=setTimeout\(suelta,GR_MOV_TOPE\);/,'catAbreLibro, en escritorio, deja el efecto a libroCambia y suelta grAbriendo como mucho a GR_MOV_TOPE');
  assert.ok(!/grTransicion|grCirculoHTML|\.grtr/.test(PAGE),'quedan restos del círculo arcano (grTransicion, grCirculoHTML, .grtr)');
});
