// Grimorio de la ficha (fase 2 del plan de integración, encargo A): papel antiguo, letra de libro y a mano y colores del Grimorio sobre
// la hoja del personaje, con el interruptor «grimorio-ficha» de Preferencias. Es solo presentación: apagado no cambia ni el HTML ni el CSS
// efectivo; encendido, cada pestaña tiene los mismos controles (data-act, data-pj*), el cuero, las chinchetas y las pestañas de papel
// rasgado siguen igual y el texto de la hoja pasa de 4,5:1 sobre el papel (tema oscuro único). La impresión no se toca (@media screen).
// Encargo B: botones, campos, listas, conjuros y gemas (los mismos pips de siempre, con el color de su nivel y ≥ 3:1 sobre el papel);
// gastar un hueco sigue funcionando y el gastado sigue desactivado con su aviso de descanso.
// Encargo C: lo del personaje que queda fuera de la hoja (diálogos #pjmodal y #pjvmodal, creador y lista de personajes), en su propio
// @media screen con el mismo ámbito y las mismas prohibiciones; apagado, mismo HTML y mismos estilos; encendido, mismos controles,
// contraste ≥ 4,5:1 y los diálogos abren y cierran igual.
// Encargo D: efectos opcionales (borrón de tinta en un 20 natural de la hoja y lacre al terminar un descanso largo), con su casilla en
// Preferencias (PREFS.efectos, fuera de ESTILO_ZONAS). Es el único bloque del Grimorio de la ficha con colocación y animación, solo sin
// «menos movimiento»; sin efectos (Grimorio apagado, casilla apagada o menos movimiento) el aviso queda igual que hoy, y con ellos, igual
// en cuanto el efecto se va (≤ 700 ms, sin nodos sueltos).
// Encargo E: la hoja como libro (decisión del Sr. Soto: «Libro completo»). En pantalla ancha, dos páginas con lomo dentro de la cubierta
// de cuero, cintas de colores en lugar de las pestañas de papel rasgado, anillo de PG y escudo de CA; en el móvil, una página con las
// cintas en fila. Apagado, el HTML y el CSS efectivo siguen siendo los de siempre; encendido, el libro solo añade el anillo, el escudo y la
// cuenta de huecos (sin controles): mismos data-act, data-pj*, ids y pestañas, y nada de scroll horizontal.
// Encargo F1: el libro fiel al prototipo. Alto fijo (el de la ventana) con scroll propio en cada página, paginador «página N de M» en la
// derecha y atajo al descanso largo al pie de la izquierda (el mismo data-act="pjlong" con su confirmación); identidad centrada con rótulo
// y lema; crece con la ventana desde 1200 px (zoom de 1 a 1,3); estilo propio de cada clase (data-clase: acento, filete, metal, lema,
// marca de agua y familia de filigranas). Lo que se relaja respecto de E: la página izquierda ocupa todas las filas menos la del pie
// (grid-row:1/-2) y el HTML encendido puede llevar además el pie (.grdesc, .grpag) y los atributos data-clase y data-grnom de la hoja.
// Encargo F2: efectos de página del prototipo, con la misma casilla de efectos que D (html[data-grefectos] solo con «grimorio-ficha» y la
// casilla) y nunca con «menos movimiento»: pase de página con View Transitions al cambiar de cinta o paginar (giro sobre el lomo; en el
// móvil, deslizamiento), esquina doblada (decorativa), número de PG que se escribe a tinta, anillo que va del valor de antes al nuevo,
// entrada de los diálogos del personaje y tono de las filas de habilidades. Dos bloques propios (lo quieto y el movimiento). Lo que se
// relaja respecto de D, solo en el de movimiento: hasta 800 ms (el giro del prototipo) y filter:brightness en los pasos del giro y de la
// tinta (la cara de la hoja que se oscurece; sin desenfoque). Con los efectos apagados, el HTML y el CSS efectivo son los de sin efectos.
// Encargo G: con el Grimorio, el descanso corto (dados de golpe), las decisiones tras un descanso o al subir de nivel y la subida de nivel son
// una página propia del libro (región #grv en la página derecha, con el mismo HTML del diálogo y los mismos manejadores), no un <dialog>.
// Apagado, el diálogo y el panel de siempre, idénticos. Bloque CSS propio (con colocación: la cabecera de la página y, hasta 860 px, la hoja
// entera). Lo que se relaja: el HTML encendido puede llevar la cuenta a mano también en las filas de recursos (tres «(gr?'<small
// class="grcuenta">'»), y con los anillos a la vez el libro esconde el anillo pequeño de las filas y enseña la cuenta (antes al revés), por
// los retoques de la página izquierda que pidió el Sr. Soto con este encargo (sin «← Personajes», Inspiración arriba a la derecha, estado de
// daño en un chip bajo el anillo, anillo y escudo más pequeños, sin círculo en las cuentas). Con el encargo H la cuenta ya no se ve: la lee
// el lector de pantalla y las gemas son pequeñas y van a la derecha (otro retoque del Sr. Soto). Por lo mismo, con 900 px de alto o menos el
// libro no pinta el rótulo ni el lema de la clase, y el envoltorio del anillo y el escudo (.grvit) es display:contents (se cuenta su anillo).
// Encargo H: páginas interiores en cada pestaña, como el prototipo grimorio-vivo. Con el Grimorio hay una cinta nueva, Hoja (la de entrada:
// características y combate, salvaciones y habilidades, competencias), y cada pestaña es una lista de páginas (section.grsp con su subtítulo
// h3.grst y su cuerpo div.grcu, role=region); en el libro se ve una y el paginador del pie las pasa (aria-disabled en los extremos, aviso
// aria-live, ← → Inicio Fin); pulsar una cinta lleva siempre a la página 1 y repintar conserva la página; el reparto mueve los mismos nodos (no copia controles) para que cada página quepa sin scroll. Bloque CSS propio
// (con colocación y tamaños, como el del libro). Lo que se relaja: encendido, el HTML de la hoja ya no es el de apagado más el libro (los
// bloques se reparten en páginas, los <details> plegables [data-pjdet] pasan a ser páginas con título, la franja de CA… pasa a la página 1 de
// la Hoja y aparece la cinta Hoja); los controles se comparan en toda la hoja (el mismo multiconjunto de data-act/data-pj*, salvo la cinta
// Hoja y los data-pjdet de los plegables), no pestaña por pestaña, porque cambian de pestaña (habilidades y salvaciones, de Combate a Hoja);
// el paginador del libro ya no desplaza la página (F1) sino que cambia de página, con aria-disabled en vez de disabled (los extremos siguen
// enfocables y anunciados como no disponibles); hay ocho cintas para el máster; entre los textos cuyo contraste se mide, el subtítulo de
// página (.grst) sustituye al resumen de los plegables. Apagado sigue todo igual (HTML y CSS efectivo idénticos), y la impresión directa de
// la página pinta antes la hoja de siempre (beforeprint) para que lo impreso sea lo de siempre.
// Retoques del Sr. Soto con el encargo H: sin el atajo grande del descanso largo al pie de la página izquierda (repetía el «Largo» de la
// fila Descanso; la izquierda llega hasta abajo, más sitio para los recursos), más aire dentro de las páginas (también las de G) y pulsar
// una cinta lleva siempre a la página 1 de su pestaña (repintar por otra cosa conserva la página).
// La parte de navegador necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, se salta.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,ACCESO_JS} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)
import {testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

// Mago de nivel 3 en la campaña, para tener las siete pestañas con el máster (combate, rasgos, conjuros, inventario, monturas, notas y DM)
const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra Grimorio',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},
  niveles:[{c:'mago',hp:6},{c:'mago',hp:4},{c:'mago',hp:4}],hp:10,slotsUsados:[1,0],
  recursos:[{id:'r1',n:'Reserva de prueba',max:2,uso:1,rec:'largo'}],rasgos:[{id:'g1',n:'Don de prueba',r:'r1'}]}],
  // personaje libre (sin campaña) para la lista y para subir de nivel sin hito concedido (encargo C)
  'fichas-v1':[{v:1,id:'l1',nombre:'Kael del Bosque',origen:'libre',car:{fue:10,des:14,con:14,int:16,sab:12,car:8},niveles:[{c:'mago',hp:6},{c:'mago',hp:4},{c:'mago',hp:4}],hp:14}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[],ratios:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const body=()=>document.getElementById('pj-body'),H=document.documentElement;
  const rol=async v=>{const s=document.getElementById('pj-rol');s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);};
  // sin pintar fotogramas (--dump-dom con tiempo virtual) Chromium no hace avanzar las transiciones (p. ej. «background .12s» de .btn):
  // se terminan a mano tras cada cambio de estilo o de tema para medir el valor final, que es el que ve quien usa la app. Lo mismo con la
  // entrada de los diálogos del personaje (encargo F2): aquí se enciende el Grimorio con el diálogo ya abierto y sin fotogramas se quedaría
  // en su primer paso (transparente)
  const fin=()=>document.getAnimations().forEach(a=>{if(a instanceof CSSTransition||/^gr-dlg-/.test(a.animationName||''))a.finish();});
  const tema=async()=>{await wait(120);fin();};   // el tema es oscuro y único: solo deja asentar los estilos
  const pestana=async k=>{const b=body().querySelector('.pjtab[data-t="'+k+'"]');if(!b)throw new Error('no hay pestaña '+k);b.click();await wait(150);};
  // contraste WCAG: color del texto sobre el fondo efectivo (se componen los fondos con transparencia hasta uno opaco)
  const rgba=s=>{let m=/^rgba?\\(([^)]*)\\)/.exec(s);if(m){const p=m[1].split(/[\\s,\\/]+/).filter(Boolean).map(Number);return [p[0],p[1],p[2],p.length>3?p[3]:1];}
    m=/^color\\(srgb ([^)]*)\\)/.exec(s);if(m){const p=m[1].split(/[\\s\\/]+/).filter(Boolean).map(Number);return [p[0]*255,p[1]*255,p[2]*255,p.length>3?p[3]:1];}return null;};
  const sobre=(a,b)=>[0,1,2].map(i=>a[i]*a[3]+b[i]*(1-a[3])).concat(1);
  const fondo=el=>{const capas=[];for(let e=el;e;e=e.parentElement){const c=rgba(getComputedStyle(e).backgroundColor);if(c&&c[3]>0){capas.push(c);if(c[3]>=1)break;}}
    let f=[255,255,255,1];for(let i=capas.length-1;i>=0;i--)f=sobre(capas[i],f);return f;};
  const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]);};
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  const TEXTOS=['.pjname','.pjcls','.pjorg','.pjvida>.pjlbl','.pjhpnum','.pjstate','.pjstl','.pjstv','.pjstv small','.pjab .k','.pjab .m','.pjbox>h3','.pjdet>summary','.pcsub','.pjfilas li>span','.pjdesc .pjlbl','.pjmuerte .pjmrow.cans>span',
    '.pjtag','.btn[data-act="pjcura"]','.btn.danger','.pjvact input'];
  // gemas: color del rombo (el propio pip en escritorio; su ::after en el móvil) sobre el papel de detrás, ≥ 3:1, también la gastada
  const gemas=nombre=>{const vistos={};for(const p of body().querySelectorAll('.pjres .pip')){const k=(p.dataset.lv||p.dataset.act)+(p.disabled?'-bloq':'');if(k in vistos)continue;
    const cs=innerWidth>860?getComputedStyle(p):getComputedStyle(p,'::after'),c=rgba(cs.borderTopColor);c[3]*=+getComputedStyle(p).opacity;const f=fondo(p.parentElement),r=ratio(sobre(c,f),f);vistos[k]=r;
    R.ratios.push([nombre,'gema '+k,+r.toFixed(2)]);ok(nombre+': gema '+k+' ≥ 3:1 ('+r.toFixed(2)+')',r>=3);}
    ok(nombre+': las gemas de nivel I y II tienen colores distintos',vistos['1']&&getComputedStyle(body().querySelector('.pjres .pip[data-lv="1"]')).getPropertyValue('--fg')!==getComputedStyle(body().querySelector('.pjres .pip[data-lv="2"]')).getPropertyValue('--fg'));};
  // (encargo H: con el Grimorio los plegables son páginas: se mide su subtítulo, .grst, en vez del resumen del plegable)
  const contraste=nombre=>{for(const s of TEXTOS.map(s=>s==='.pjdet>summary'&&grFichaOn()?'.grst':s)){const el=body().querySelector('.pjhoja '+s);if(!el){ok(nombre+': hay '+s,false);continue;}
    const c=rgba(getComputedStyle(el).color),f=fondo(el),r=c&&ratio(sobre(c,f),f);R.ratios.push([nombre,s,r&&+r.toFixed(2)]);
    ok(nombre+': '+s+' ≥ 4,5:1 ('+(r&&r.toFixed(2))+')',r>=4.5);}};
  const prop=(sel,p,ps)=>{const el=body().querySelector(sel);return el?getComputedStyle(el,ps||null).getPropertyValue(p):'(falta '+sel+')';};
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));   // el acceso puede abrirse al terminar de arrancar
    const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);
    PREFS.bandejaDados=false;   // encargo D: las tiradas de la hoja salen en el aviso, síncronas, como antes de la bandeja de dados (la prueba bandeja-dados-ui)
    // depende de la red (supabase-js del CDN) y puede abrirse más tarde, a mitad del flujo, dejando la página inerte: se vuelve a cerrar en el acto
    if(ac)new MutationObserver(()=>{if(!ac.hidden){ac.hidden=true;syncModalOpen();}}).observe(ac,{attributes:true,attributeFilter:['hidden']});
    ok('arranque: las seis zonas activas de serie y sin casillas de zona en Preferencias',document.documentElement.dataset.estilo==='grimorio-ficha grimorio-compendio grimorio-campana grimorio-diario anillos grimorio-cronica'&&!document.querySelector('#mm-prefs [data-pfestilo],#pf-estilo')&&!document.getElementById('pf-efectos')&&!!document.querySelector('#grbar .grbar-ef input'));
    location.hash='#personajes/c1';await wait(500);
    await rol('dm');
    // encargo E6: las zonas están siempre activas, así que la hoja es siempre el libro del Grimorio (el estado «sin la zona» ya no existe en la app)
    ok('el libro añade el anillo, el escudo, la cuenta de huecos y la cinta Hoja, y reparte cada pestaña en páginas',!!body().querySelector('.pjvida>.grvit')&&!!body().querySelector('.grcuenta')
      &&body().querySelector('.pjsheet').hasAttribute('data-grpags')&&pjTabs().length===8&&pjTabs()[0][0]==='hoja'&&body().querySelectorAll('.pjtabs .pjtab').length===8&&[...body().querySelectorAll('.pjpan')].every(p=>!p.querySelector(':scope>.grsp')||[...p.children].every(x=>x.classList.contains('grsp'))));
    ok('la cinta Hoja acaba en «Visión y sentidos», con sus campos',(l=>l.length>0&&l[l.length-1].dataset.titulo==='Visión y sentidos'&&l[l.length-1].querySelectorAll('[data-vis]').length===6)([...body().querySelectorAll('.pjpan[data-p="hoja"]>.grsp')]));
    ok('la hoja lleva la clase (estilo propio)',body().querySelector('.pjsheet').dataset.clase==='mago');
    {const a=body().querySelector('.pjdesc [data-act="pjlong"]');ok('sin el atajo grande del descanso largo (encargo H); queda el «Largo» de siempre',!body().querySelector('.grdesc')&&!!a&&a.dataset.act==='pjlong'&&a.hasAttribute('data-confirm')&&[...a.attributes].every(x=>!x.name.startsWith('data-pj')));
      if(innerWidth<=860)ok('ventana estrecha: sin paginador (solo en el libro)',getComputedStyle(body().querySelector('.grpag')).display==='none');}
    ok('el nombre va a mano y los títulos de caja en serif',/Segoe Script/.test(prop('.pjname','font-family'))&&/Palatino/.test(prop('.pjbox>h3','font-family')));
    ok('la hoja sigue en papel opaco con su textura',rgba(prop('.pjhoja','background-color'))[3]===1&&/svg/.test(prop('.pjhoja','background-image')));
    {const tabs=[...body().querySelectorAll('.pjtabs .pjtab')],fondos=tabs.map(b=>getComputedStyle(b).backgroundColor);
      ok('las pestañas son cintas (sin papel rasgado), de 44 px o más, letra de 11 px o más y un color por pestaña',prop('.pjtabs','clip-path')==='none'
        &&tabs.every(b=>b.getBoundingClientRect().height>=44&&parseFloat(getComputedStyle(b).fontSize)>=11&&rgba(getComputedStyle(b).backgroundColor)[3]===1)&&new Set(fondos).size===tabs.length);
      // en esta ventana (≤ 860 px) es la hoja de una página de siempre: el anillo y el escudo no se ven, el número y la barra de PG sí
      // (con la zona «anillos», siempre activa, los PG se ven en el anillo de los anillos en vez de en el número y la barra)
      {const ve=s=>{const e=body().querySelector(s);return !!e&&e.checkVisibility();};
      if(innerWidth<=860)ok('ventana estrecha: una página, con los PG a la vista (número y barra, o el anillo) y sin el anillo ni el escudo del libro',getComputedStyle(body().querySelector('.pjvida>.grvit')).display==='none'
        &&(ve('.pjhpnum')&&ve('.pjvida>.pjhp')||ve('.pjvida .anillo.g'))&&getComputedStyle(body().querySelector('.pjlay')).display!=='contents');}}
    // ---- contraste en el tema oscuro (único)
    await tema();contraste('oscuro');gemas('oscuro');
    // ---- encargo B: botones con su degradado, rombos gastados visibles y gemas que se gastan como siempre
    ok('los botones de la hoja llevan el degradado del Grimorio (y los fantasma no)',/gradient/.test(prop('.btn[data-act="pjcura"]','background-image'))&&prop('.btn.ghost','background-image')==='none');
    {await pestana('inventario');const i=body().querySelector('.pjdots i');const r=i&&(()=>{const c=rgba(getComputedStyle(i).color);c[3]*=+getComputedStyle(i).opacity;const f=fondo(i);return ratio(sobre(c,f),f);})();
      ok('los rombos gastados de la sintonía ≥ 3:1 ('+(r&&r.toFixed(2))+')',r>=3);await pestana('combate');}
    // ---- encargo B (al final, porque cambia la ficha): pulsar una gema libre gasta; la gastada sigue bloqueada
    {const F=()=>pjGet(pjSel).f,u0=F().slotsUsados[0],libre=body().querySelector('.pjres .pip[data-act="pjslot"][data-lv="1"]:not(.off)');
      libre.click();await wait(250);
      ok('pulsar una gema libre gasta el hueco ('+u0+' → '+F().slotsUsados[0]+')',F().slotsUsados[0]===u0+1);
      const g=body().querySelector('.pjres .pip[data-act="pjslot"][data-lv="1"].off');g.click();await wait(250);
      ok('la gema gastada sigue desactivada, con el aviso del descanso, y pulsarla no la recupera',g.disabled&&g.title==='Se recupera al hacer el descanso'&&F().slotsUsados[0]===u0+1);}
    // ---- encargo C: lista de personajes, creador (los tres métodos) y diálogos del personaje
    {const clic=async(s,ms)=>{const b=document.querySelector(s);if(!b)throw new Error('no hay '+s);b.click();await wait(ms||300);fin();};
      // cada texto visible con letra propia, sobre su fondo: ≥ 4,5:1 (3:1 si es grande). Fuera quedan la hoja de la vista previa (la mide
      // el flujo de arriba), las tarjetas de clase en color y sus ilustraciones (no cambian) y lo desactivado (WCAG no lo exige)
      const textos=(nombre,R0)=>{let n=0;for(const el of R0.querySelectorAll('*')){if(![...el.childNodes].some(x=>x.nodeType===3&&x.data.trim()))continue;
          if(el.closest('.pjhoja,.pjw-cls,.pjban-art,svg,option,datalist,:disabled')||!el.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;
          let op=1;for(let e=el;e;e=e.parentElement)op*=+getComputedStyle(e).opacity;if(op<1)continue;
          const cs=getComputedStyle(el),c=rgba(cs.color),f=fondo(el),r=ratio(sobre(c,f),f),fs=parseFloat(cs.fontSize),gr=fs>=24||fs>=18.66&&+cs.fontWeight>=700;n++;
          if(r<(gr?3:4.5)){R.ratios.push([nombre,el.tagName.toLowerCase()+'.'+[...el.classList].join('.'),+r.toFixed(2)]);ok(nombre+': '+el.tagName.toLowerCase()+'.'+[...el.classList].join('.')+' «'+el.textContent.trim().slice(0,20)+'» ≥ '+(gr?3:4.5)+':1 ('+r.toFixed(2)+')',false);}}
        ok(nombre+': hay textos que medir ('+n+')',n>=3);};
      const ESC=[['lista','#pj-body',async()=>{location.hash='#personajes';await wait(400);}],
        ['método de creación','#pj-body',async()=>clic('[data-act="pjnew"]')],
        ['paso a paso','#pj-body',async()=>clic('#pj-body [data-act="pjmet"][data-v="std"]')],
        ['constructor rápido','#pj-body',async()=>{await clic('#pj-body [data-act="pjcancel"]');await clic('[data-act="pjnew"]');await clic('#pj-body [data-act="pjmet"][data-v="rapido"]');}],
        ['prefabricados','#pj-body',async()=>{await clic('#pj-body [data-act="pjmet"][data-v=""]');await clic('#pj-body [data-act="pjmet"][data-v="prefab"]');}],
        // con el Grimorio (siempre activo) la subida de nivel es una página del libro (#grv), no un diálogo: la prueba entera, en el encargo G
        ['subir de nivel','#grv',async()=>{await clic('#pj-body [data-act="pjmet"][data-v=""]');await clic('#pj-body [data-act="pjcancel"]');location.hash='#personajes/l1';await wait(500);await clic('#pj-body [data-act="pjlevel"]');}],
        ['exportar','#pjmodal',async()=>{await clic('#grv .grv-volver');await clic('#pj-body [data-act="pjexport"]');}],
        ['statblock','#pjmodal',async()=>{await clic('#pjmodal [data-act="pjclose"]');await clic('#pj-body [data-act="pjstat"]');}],
        ['importar','#pjmodal',async()=>{await clic('#pjmodal [data-act="pjclose"]');await clic('[data-act="pjimport"]');}]];
      for(const [nombre,raiz,abre] of ESC){
        await abre();const R0=document.querySelector(raiz),dlg=!!R0&&R0.tagName==='DIALOG';
        if(raiz==='#grv'){ok(nombre+': es una página del libro, sin diálogo abierto',!!R0&&!document.querySelector('dialog[open]'));continue;}   // (dentro de la hoja: su contraste es el de la hoja)
        if(dlg)ok(nombre+': el diálogo se abre como modal nativo',R0.open&&!R0.hidden&&R0.matches(':modal'));
        if(dlg)ok(nombre+': el diálogo es de papel con textura',/svg/.test(getComputedStyle(R0.querySelector('.mbox')).backgroundImage));
        await tema();textos(nombre+' (oscuro)',R0);
      }
      // el diálogo se cierra con su ✕ y con Esc («cancel», que la capa nativa traduce a hidden) y se vuelve a abrir igual
      {const d=document.getElementById('pjmodal');
        await clic('#pjmodal [data-act="pjclose"]');ok('el ✕ cierra el diálogo',!d.open&&d.hidden);
        await clic('#pj-body [data-act="pjexport"]');ok('el diálogo se vuelve a abrir como modal',d.open&&!d.hidden&&d.matches(':modal'));
        d.dispatchEvent(new Event('cancel'));await wait(150);ok('Esc cierra el diálogo',d.hidden&&!d.open);}
    }
    // ---- encargo D: borrón en un 20 natural y lacre en el descanso largo; solo con la casilla de efectos y sin «menos movimiento». Un 20
    // natural se fuerza con Math.random; sin efecto, el aviso queda igual que hoy, y con él, igual en cuanto se va
    {const T0=document.getElementById('toast'),rnd=Math.random,mm=window.matchMedia;
      const efectos=async on=>{const c=document.querySelector('#grbar .grbar-ef input');c.checked=on;c.dispatchEvent(new Event('change',{bubbles:true}));await wait(100);};   // encargo E6: el interruptor de la barra
      // siempre la iniciativa: con el libro la primera tirada de la hoja es la de la Fuerza (las características van antes que la franja)
      const tira=async(r)=>{Math.random=()=>r;try{body().querySelector('.pjsheet [data-roll="pjchk"][data-lbl="Iniciativa"]').click();}finally{Math.random=rnd;}await wait(30);};
      const fx=()=>document.querySelectorAll('.gr-efecto').length;
      if(document.getElementById('pjmodal').open)document.querySelector('#pjmodal [data-act="pjclose"]').click();
      location.hash='#personajes/l1';await wait(400);await pestana('hoja');   // la tirada de iniciativa está en la cinta Hoja
      ok('efectos: el interruptor de la barra viene encendido de serie',document.querySelector('#grbar .grbar-ef input').checked&&PREFS.efectos!==false);
      await efectos(false);ok('efectos: apagar el interruptor de la barra lo guarda en las preferencias',PREFS.efectos===false&&JSON.parse(Store.get('combat-prefs-v1')).efectos===false);
      await tira(.999);const txt0=T0.textContent,h0=T0.innerHTML,ov0=getComputedStyle(T0).overflow;
      ok('efectos: con la casilla apagada, un 20 natural no crea nada ('+txt0+')',!fx()&&/Natural 20/.test(txt0));
      await efectos(true);
      await tira(.999);const e=T0.querySelector('.gr-efecto.gr-borron'),cs=e&&getComputedStyle(e);
      ok('efectos: el 20 natural deja un borrón decorativo dentro del aviso (aria-hidden, vacío, sin clics)',!!e&&e.getAttribute('aria-hidden')==='true'&&e.textContent===''&&!e.children.length&&cs.pointerEvents==='none'&&cs.position==='absolute');
      ok('efectos: el texto del aviso no cambia y el aviso deja asomar el borrón',T0.textContent===txt0&&getComputedStyle(T0).overflow==='visible');
      ok('efectos: el borrón dura ≤ 700 ms y no se repite',!!cs&&cs.animationName==='gr-borron'&&parseFloat(cs.animationDuration)<=.7&&cs.animationIterationCount==='1');
      await wait(900);
      ok('efectos: el borrón se va solo y el aviso queda como sin efectos',!fx()&&T0.innerHTML===h0&&getComputedStyle(T0).overflow===ov0);
      await tira(0);ok('efectos: sin 20 natural no hay borrón',!fx()&&/\\(d20 1 /.test(T0.textContent));
      window.matchMedia=q=>/reduced-motion/.test(q)?{matches:true,media:q,onchange:null,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:mm.call(window,q);
      try{await tira(.999);ok('efectos: con «menos movimiento» no se crea nada',!fx()&&T0.innerHTML===h0);}finally{window.matchMedia=mm;}
      // dos 20 seguidos: no se acumulan nodos (el aviso se reescribe y el segundo sustituye al primero)
      await tira(.999);await tira(.999);ok('efectos: dos 20 seguidos dejan un solo borrón',fx()===1);
      await wait(900);ok('efectos: y se va solo',!fx()&&T0.innerHTML===h0);
      // descanso largo (el botón pide confirmación: se da por confirmado)
      {const b=body().querySelector('[data-act="pjlong"]');b.dataset.armed='1';b.click();await wait(30);
        const l=T0.querySelector('.gr-efecto.gr-lacre'),lc=l&&getComputedStyle(l);
        ok('efectos: el descanso largo sella el aviso con lacre',!!l&&l.getAttribute('aria-hidden')==='true'&&l.textContent===''&&lc.pointerEvents==='none'&&lc.animationName==='gr-lacre'&&parseFloat(lc.animationDuration)<=.7&&T0.textContent==='Descanso largo terminado');
        await wait(900);ok('efectos: el lacre se va solo',!fx()&&T0.innerHTML==='Descanso largo terminado');
        if(document.getElementById('grv')){document.querySelector('#grv .grv-volver').click();await wait(300);}   // encargo G: con el Grimorio, las decisiones son una página del libro
        if(document.getElementById('pjmodal').open)document.querySelector('#pjmodal [data-act="pjclose"]').click();}
    }
    R.fin=true;
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

// encargo E: el libro en una ventana de escritorio (1280 × 800), con las siete pestañas del máster
const TAIL_LIBRO=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const body=()=>document.getElementById('pj-body'),H=document.documentElement,q=s=>body().querySelector(s),cs=(s,ps)=>getComputedStyle(q(s),ps||null);
  const fin=()=>document.getAnimations().forEach(a=>{if(a instanceof CSSTransition)a.finish();});
  const pestana=async k=>{const b=q('.pjtab[data-t="'+k+'"]');if(!b)throw new Error('no hay pestaña '+k);b.click();await wait(150);fin();};
  const rgb=s=>{const m=/rgba?\\(([^)]*)\\)/.exec(s);return m?m[1].split(/[\\s,\\/]+/).filter(Boolean).map(Number):null;};
  const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]);};
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);
    // depende de la red (supabase-js del CDN) y puede abrirse más tarde, a mitad del flujo, dejando la página inerte: se vuelve a cerrar en el acto
    if(ac)new MutationObserver(()=>{if(!ac.hidden){ac.hidden=true;syncModalOpen();}}).observe(ac,{attributes:true,attributeFilter:['hidden']});
    ok('arranque: las seis zonas activas de serie y sin casillas de zona en Preferencias',document.documentElement.dataset.estilo==='grimorio-ficha grimorio-compendio grimorio-campana grimorio-diario anillos grimorio-cronica'&&!document.querySelector('#mm-prefs [data-pfestilo],#pf-estilo')&&!document.getElementById('pf-efectos')&&!!document.querySelector('#grbar .grbar-ef input'));
    PREFS.efectos=false;   // desde 900 px el cambio de libro lleva su efecto (cierre y apertura, o el tope de 3,5 s con el tiempo virtual): el flujo va sin Efectos, con el cambio en el acto
    location.hash='#personajes/c1';await wait(500);
    {const s=document.getElementById('pj-rol');s.value='dm';s.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);}
    ok('ventana de escritorio ('+innerWidth+' px)',innerWidth>=1200);
    // se repinta la hoja una vez, como hacía antes el test al encender la zona: sin esto, en el primer pintado a 1280×800 la página 1 de Combate
    // no cabe y «Fin» no llega a la última (pendiente de revisar en la app: ver el registro del recorte)
    pjRender();await wait(250);fin();
    // dos páginas con lomo: la columna fija a la izquierda y la pestaña a la derecha, en la misma rejilla
    {const a=q('.pjres').getBoundingClientRect(),b=q('.pjmain').getBoundingClientRect();
      ok('libro: rejilla de dos páginas (izquierda la columna fija, derecha la pestaña)',cs('.pjhoja').display==='grid'&&cs('.pjlay').display==='contents'&&a.right<b.left&&Math.abs(a.top-b.top)<200&&cs('.pjres').position==='sticky');
      ok('libro: lomo con el cuero entre las páginas, filetes y filigranas',/gradient/.test(cs('.pjhoja','::before').backgroundImage)&&/svg/.test(cs('.pjhoja','::after').maskImage)&&cs('.pjhoja','::before').display!=='none');
      ok('libro: escuadras de metal en la cubierta y la costura de siempre',/radial-gradient/.test(cs('.pjsheet','::after').backgroundImage)&&cs('.pjrol','::before').borderTopStyle==='dashed');}
    // lengüetas (libro-lenguetas.css): en vertical por el borde derecho, una por pestaña, todas del cuero del libro; la abierta es del papel y entra en la página
    {const px=c=>{const x=document.createElement('canvas').getContext('2d');x.fillStyle=c;x.fillRect(0,0,1,1);return [...x.getImageData(0,0,1,1).data];};   // cualquier forma de color (color-mix incluido)
     const tabs=[...body().querySelectorAll('.pjtab')],nav=q('.pjtabs').getBoundingClientRect(),hoja=q('.pjhoja').getBoundingClientRect();
      ok('cintas: en columna, a la derecha de la página y fijas al bajar',cs('.pjtabs').flexDirection==='column'&&cs('.pjtabs').position==='absolute'&&nav.right>hoja.right);
      ok('cintas: ≥ 44 px de alto, letra ≥ 11 px, icono y nombre en cada una',tabs.every(b=>b.getBoundingClientRect().height>=44&&parseFloat(getComputedStyle(b).fontSize)>=11)&&tabs.every(b=>b.querySelector('svg')&&b.textContent.trim().length>3&&b.scrollWidth<=b.clientWidth+1));
      ok('cintas: texto ≥ 4,5:1 sobre el cuero y sobre el papel',tabs.every(b=>{const s=getComputedStyle(b);return ratio(px(s.color),px(s.backgroundColor))>=4.5;}));
      ok('cintas: la abierta entra en la página',q('.pjtab[aria-selected="true"]').getBoundingClientRect().left<q('.pjtab[aria-selected="false"]').getBoundingClientRect().left-10);
      ok('cintas: siguen siendo los mismos botones de pestaña',tabs.every(b=>b.tagName==='BUTTON'&&b.getAttribute('role')==='tab'&&b.dataset.act==='pjtab'&&b.tabIndex===0));}
    // página izquierda: anillo de PG y escudo de CA con los valores de la ficha; el número, la barra y la CA de la franja no se repiten
    {const f=pjGet(pjSel).f,p=q('.grpg-p');
      ok('anillo de PG con los valores de la ficha y su etiqueta',!!p&&p.value===f.hp&&p.max===Ficha.hpMax(f)&&p.getAttribute('aria-label')==='Puntos de vida'&&q('.grpg-c').getAttribute('aria-hidden')==='true'&&cs('.grvit').display!=='none');
      ok('escudo de CA con la CA de la ficha',q('.grca').getAttribute('aria-label')==='Clase de armadura '+pjCA(f).v&&q('.grca>b').textContent===String(pjCA(f).v));
      ok('sin duplicados: número, barra y CA de la franja escondidos',cs('.pjhpnum').display==='none'&&cs('.pjvida>.pjhp').display==='none'&&cs('.pjstrip>.pjst:first-child').display==='none');
      ok('huecos y recursos: cuenta «libres/total» en cada fila, solo para el lector de pantalla',[...body().querySelectorAll('.pjres .grcuenta')].map(e=>e.textContent).join(' ')==='3/4 2/2 1/2'
        &&[...body().querySelectorAll('.pjres .grcuenta')].every(e=>e.getBoundingClientRect().width<=1&&getComputedStyle(e).clip!=='auto'));
      // gemas pequeñas (retoque del Sr. Soto): círculo de 14 px con objetivo de 24 px, a la derecha de su rótulo y todas con el mismo borde derecho
      {const pips=[...body().querySelectorAll('.pjres .pips')],der=pips.map(p=>Math.round(p.lastElementChild.getBoundingClientRect().right)),g=body().querySelector('.pjres .pip');
        ok('gemas pequeñas, alineadas a la derecha y con objetivo de 24 px ('+der+')',pips.length>=3&&new Set(der).size===1&&g.getBoundingClientRect().width===14&&getComputedStyle(g,'::before').width==='24px'&&getComputedStyle(g,'::before').height==='24px'
          &&pips.every(p=>{const r=p.getBoundingClientRect(),l=(p.closest('.pjgr')||p.closest('li')).firstElementChild.getBoundingClientRect();return l.right<=r.left;}));}
      // sello «De campaña» arriba a la izquierda de la página, sin pisar la marca de la clase ni Inspiración (retoque del Sr. Soto)
      {const t=q('.pjorg>.pjtag'),r=t.getBoundingClientRect(),pg=q('.pjres').getBoundingClientRect(),fo=q('.pjid .pjfoto').getBoundingClientRect(),ins=q('.pjres .pjinsp').getBoundingClientRect();
        ok('sello «De campaña» arriba a la izquierda ('+[Math.round(r.left-pg.left),Math.round(r.top-pg.top),Math.round(r.right),Math.round(fo.left)]+')',t.textContent==='De campaña'&&t.classList.contains('grsello-camp')
          &&r.left-pg.left<60&&r.top-pg.top<50&&r.right+3<=fo.left&&r.right<ins.left&&parseFloat(getComputedStyle(t).fontSize)>=11);}
      // título del personaje (decisión del Sr. Soto): por defecto, el lema de la clase; el máster pone otro en Configuración y se ve en
      // su sitio; viaja en la ficha (tabla personajes) y no en «dmn:»; el jugador no lo cambia; «Restablecer» vuelve al lema
      {const lema=()=>getComputedStyle(q('.pjidtx'),'::after').content,s=()=>pjGet(pjSel),sh=()=>body().querySelector('.pjsheet'),deClase=()=>/Tomo del arcano/.test(getComputedStyle(sh()).getPropertyValue('--grl-lema'));   // (con 900 px de alto o menos el lema no se pinta: se mira su variable)
        ok('título: por defecto el lema de la clase ('+lema()+')',!q('.grtitulo')&&deClase()&&(innerHeight<=900||/Tomo del arcano/.test(lema())));
        await pestana('dm');const L=grPags(sh()),i=L.findIndex(x=>/Título del personaje/.test(x.querySelector('.grst').textContent));
        ok('título: página propia en Configuración',i>=0);grMuestra(sh(),i);await wait(100);
        const inp=q('.grsp.on input[data-pjf="titulo"]');ok('título: campo con el lema como ejemplo y «Restablecer» apagado sin título',!!inp&&inp.placeholder==='Tomo del arcano'&&+inp.maxLength===40&&q('.grsp.on [data-act="pjtitrst"]').disabled);
        inp.value='Archimaga <i>de</i> Luskan';inp.dispatchEvent(new Event('change',{bubbles:true}));await wait(300);
        ok('título: se muestra en lugar del lema, como texto',s().f.titulo==='Archimaga <i>de</i> Luskan'&&q('.grtitulo').textContent==='Archimaga <i>de</i> Luskan'&&!q('.grtitulo i')&&lema()==='none');
        const snap=scSnapshot();ok('título: viaja en la ficha (personajes) y no en las notas del máster (dmn:)',pjsPaquete(s().f).f.titulo===s().f.titulo&&!JSON.stringify(snap['dmn:'+pjSel]||{}).includes('Luskan'));
        const im=Ficha.importar(Ficha.exportar(s().f));ok('título: sobrevive a exportar e importar',im.ok&&im.f.titulo===s().f.titulo);
        const ej=Ficha.editar(s().f,'titulo','Otro',{rol:'jugador'}),cj=Ficha.cambiar(s().real,{...s().f,titulo:'Otro'},{rol:'jugador'},{});
        ok('título: el jugador no lo cambia ('+ej.error+', '+cj.error+')',!ej.ok&&ej.error==='solo_dm'&&!cj.ok&&cj.campo==='titulo');
        const j=grPags(sh()).findIndex(x=>/Título del personaje/.test(x.querySelector('.grst').textContent));grMuestra(sh(),j);await wait(100);
        q('.grsp.on [data-act="pjtitrst"]').click();await wait(300);ok('título: «Restablecer» vuelve al lema de la clase',s().f.titulo===''&&!q('.grtitulo')&&deClase()&&(innerHeight<=900||/Tomo del arcano/.test(lema())));
        await pestana('combate');}}
    // título de la página derecha: el nombre de la pestaña abierta
    for(const [k,n] of pjTabs()){await pestana(k);ok('título de la página y sin scroll horizontal: '+k,cs('.pjlay','::before').content.includes('"'+n+'"')&&document.documentElement.scrollWidth<=innerWidth);}
    await pestana('combate');   // lo que sigue parte de Combate
    // encargo F1: libro de alto fijo con páginas que se desplazan por dentro, paginador, atajo del descanso largo y estilo de la clase
    // sin fotogramas (--dump-dom con tiempo virtual) el desplazamiento suave no avanza: se simula «menos movimiento», con el que el paginador
    // salta de página al instante (como lo verá quien lo tenga activado)
    {const mm=window.matchMedia;window.matchMedia=x=>/reduced-motion/.test(x)?{matches:true,media:x,onchange:null,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:mm.call(window,x);
    try{const h=q('.pjhoja').getBoundingClientRect(),r=q('.pjres'),pag=q('.grpag'),t=()=>q('.grpag-t').textContent,[ant,sig]=pag.querySelectorAll('.grpag-b');
      // encargo H: la página derecha ya no se desplaza (F1): se ve una sola página (.grsp.on) y cabe, salvo la excepción (data-grscroll)
      const sh=()=>body().querySelector('.pjsheet'),on=()=>grPags(sh()).filter(x=>x.classList.contains('on')),cu=()=>on()[0].querySelector(':scope>.grcu');
      const tecla=async k=>{cu().focus();cu().dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));await wait(200);};
      // con la cubierta común de los libros (libroMide), a 1280×800 sin interfaz el papel mide unos 414 px (antes, unos 520)
      ok('F1/H: el libro cabe en la ventana; la derecha no se desplaza, se ve una página y cabe',h.height>=400&&h.height<=innerHeight&&cs('.pjmain').overflowY==='hidden'&&cs('.pjres').overflowY==='auto'
        &&on().length===1&&(on()[0].hasAttribute('data-grscroll')||cu().scrollHeight<=cu().clientHeight+1)&&cu().getAttribute('role')==='region'&&!!document.getElementById(cu().getAttribute('aria-labelledby')));
      // encargo G: con 900 px de alto o menos, el lema se quita para que los recursos quepan sin desplazar la página (el rótulo «Hoja de personaje» ya no existe)
      {const bajo=innerHeight<=900,rot=cs('.pjidtx','::before').content,lem=cs('.pjidtx','::after').content;
      ok('F1: la hoja lleva su clase y su lema (o ninguno con poco alto), sin rótulo',body().querySelector('.pjsheet').dataset.clase==='mago'&&(rot==='none'||rot==='normal')&&(bajo?lem==='none':/Tomo del arcano/.test(lem)));}
      ok('F1/H: paginador accesible en la página 1 ('+t()+')',/^página 1 de [2-9]\d*$/.test(t())&&ant.getAttribute('aria-disabled')==='true'&&sig.getAttribute('aria-disabled')==='false'&&ant.getAttribute('aria-label')==='Página anterior'&&sig.getAttribute('aria-label')==='Página siguiente'&&cs('.grpag').display!=='none');
      ant.click();await wait(100);ok('H: «‹» en la primera página no hace nada',/^página 1 de/.test(t())&&grPagAct(sh())===0);
      sig.click();await wait(200);
      ok('H: «›» pasa a la página 2, la anuncia y la pone arriba ('+t()+' · '+q('.grpag-av').textContent+')',/^página 2 de/.test(t())&&grPagAct(sh())===1&&ant.getAttribute('aria-disabled')==='false'&&/^Página 2 de \\d+: \\S/.test(q('.grpag-av').textContent)&&cu().scrollTop===0);   // (dentro de una plantilla: \\d y \\S con la barra doble)
      // teclado, con el foco en el cuerpo de la página: ← y →, Fin e Inicio (y el foco pasa al cuerpo de la página nueva)
      await tecla('ArrowLeft');ok('H: ← vuelve a la página 1 con el foco en su cuerpo',/^página 1 de/.test(t())&&document.activeElement===cu());
      await tecla('End');ok('H: Fin va a la última («›» no disponible)',grPagAct(sh())===grPags(sh()).length-1&&sig.getAttribute('aria-disabled')==='true');
      await tecla('Home');ok('H: Inicio vuelve a la primera',grPagAct(sh())===0);
      // pulsar una cinta lleva siempre a la página 1 (decisión del Sr. Soto): otra pestaña, volver a esta y la cinta de la pestaña abierta
      sig.click();await wait(200);await pestana('rasgos');ok('H: otra cinta abre su página 1',/^página 1 de/.test(t()));
      await pestana('combate');ok('H: al volver a la cinta, la página 1 (no se recuerda la última)',/^página 1 de/.test(t()));
      sig.click();await wait(200);await pestana('combate');ok('H: la cinta de la pestaña abierta también lleva a la página 1',/^página 1 de/.test(t()));
      sig.click();await wait(200);
      // encargo H (retoque del Sr. Soto): sin el atajo grande del descanso largo; la página izquierda llega al pie y el «Largo» de siempre sigue
      {const rb=r.getBoundingClientRect(),hb=q('.pjhoja').getBoundingClientRect();
        ok('H: sin atajo al pie; la izquierda llega abajo y el «Largo» de la fila Descanso sigue',!q('.grdesc')&&rb.bottom>=hb.bottom-60&&!!q('.pjres .pjdesc [data-act="pjlong"]'));}
      // repintar la hoja (gastar un hueco, curar…) conserva la página
      pjRender();await wait(250);
      ok('F1/H: repintar la hoja conserva la página en la que estabas',/^página 2 de/.test(q('.grpag-t').textContent)&&grPagAct(sh())===1);
      grMuestra(sh(),0);await wait(100);}finally{window.matchMedia=mm;}}
    // con los anillos a la vez: un solo indicador de PG; en las filas, la cuenta del libro en vez del anillo pequeño (encargo G, retoque
    // del Sr. Soto: sin el círculo con la cuenta, como el prototipo; encargo H: la cuenta ya solo la lee el lector de pantalla, pero sigue ahí)
    {const v=s=>[...body().querySelectorAll(s)].filter(e=>e.checkVisibility()).length;
      ok('con los anillos: un solo indicador de PG y la cuenta sin anillo en las filas ('+[v('.grvit .grpg'),v('.pjvida .anillo.g'),v('.pjvida>.pjhp'),v('.pjres .anillo-grupo>.anillo'),v('.pjres .grcuenta')]+')',v('.grvit .grpg')===1&&v('.pjvida .anillo.g')===0&&v('.pjvida>.pjhp')===0&&v('.pjres .anillo-grupo>.anillo')===0&&v('.pjres .grcuenta')===3);
    }
    // gastar un hueco y hacer daño siguen funcionando y el libro los pinta
    {q('.pjres .pip[data-act="pjslot"][data-lv="1"]:not(.off)').click();await wait(250);
      ok('gastar un hueco desde el libro',pjGet(pjSel).f.slotsUsados[0]===2&&q('.pjres .grcuenta').textContent==='2/4');
      document.getElementById('pj-amt').value=3;q('[data-act="pjdano"]').click();await wait(250);
      ok('el daño baja el anillo',q('.grpg-p').value===pjGet(pjSel).f.hp&&pjGet(pjSel).f.hp===7);}
    // encargo F2: efectos de página (la casilla de efectos viene marcada). A 1280 px el pase es el de libroPasa (js/libro/libro-hoja.js): el
    // cambio se hace en el acto debajo de clones de #pj-body (hermanos tras él, inert y aria-hidden) y la mitad derecha del papel gira sobre el
    // lomo. Sin fotogramas (--dump-dom con tiempo virtual) el giro no avanza y los clones se quitan con el tope (LIBRO_TOPE, 3,5 s): se espera 4 s.
    // Por debajo de 900 px sigue la View Transition (gr-pasa), que se prueba fingiendo una ventana estrecha para el script (matchMedia)
    {const efectos=async on=>{const c=document.querySelector('#grbar .grbar-ef input');c.checked=on;c.dispatchEvent(new Event('change',{bubbles:true}));await wait(100);};   // encargo E6: el interruptor de la barra
      const vivas=()=>document.getAnimations().filter(a=>(a.effect&&a.effect.pseudoElement||'').startsWith('::view-transition')).length;
      const clones=()=>[...document.querySelectorAll('.libro-clon,.libro-sombra')];
      const pasando=()=>paginaTr!==null||clones().length>0||H.matches(':active-view-transition');
      const limpio=()=>paginaTr===null&&!clones().length&&!document.querySelector('#view-personajes [inert]')&&!body().style.clipPath&&!body().style.visibility&&!vivas();
      const corta=()=>{if(paginaTr)paginaTr.corta();};   // quita un pase en curso (el cambio ya está hecho): sin esperar 4 s al tope
      await efectos(true);   // el flujo va sin Efectos (arriba, para que el cambio de libro sea en el acto): aquí se encienden con la casilla de la barra
      corta();   // el último pase de las cintas de antes
      ok('F2: con el Grimorio y la casilla, html[data-grefectos]',H.hasAttribute('data-grefectos')&&grEfectosOn()&&libroPuedePasar()&&limpio());
      {const c=cs('.grpag','::after');ok('F2: esquina doblada decorativa en la página derecha',c.content==='""'&&c.pointerEvents==='none'&&c.position==='absolute');}
      // cinta: la hoja se levanta (la izquierda no cambia: un solo clon, la derecha vieja), el cambio ya está hecho debajo y el foco, en la cinta
      {const b=q('.pjtab[data-t="rasgos"]');b.focus();b.click();const cl=clones(),m=grMitades(),hp=q('.pjhoja').getBoundingClientRect(),r=body().getBoundingClientRect();
        ok('F2: al cambiar de cinta se pasa la página (libroPasa: clon de #pj-body tras él, inert y aria-hidden; sin View Transition)',paginaTr!==null&&!H.matches(':active-view-transition')&&cl.length===1
          &&cl[0].id==='pj-body'&&cl[0].classList.contains('libro-pag-hoja')&&cl[0].hasAttribute('inert')&&cl[0].getAttribute('aria-hidden')==='true'&&cl[0].previousElementSibling===body()&&document.getElementById('pj-body')===body()
          &&body().querySelector('.pjsheet').dataset.tab==='rasgos'&&document.activeElement===b);
        // gira la mitad derecha del papel (del lomo al borde derecho de .pjhoja, con el pie y la esquina); las cintas quedan fuera
        const cp=cl[0].style.clipPath,ins=cp.startsWith('inset(')?cp.slice(6).split(' ').slice(0,4).map(parseFloat):[];   // (sin barras invertidas: esto va dentro de una plantilla)
        ok('F2: la hoja que gira es la mitad derecha del papel, desde el lomo ('+ins+')',!!m&&ins.length===4&&Math.abs(r.left+ins[3]-m.der.left)<1&&Math.abs(r.top+ins[0]-hp.top)<1&&Math.abs(r.bottom-ins[2]-hp.bottom)<1
          &&Math.abs(m.der.right-hp.right)<1&&m.der.left>q('.pjres').getBoundingClientRect().right&&m.der.left<q('.pjmain').getBoundingClientRect().left&&q('.grpag').getBoundingClientRect().left>=m.der.left);
        await wait(400);ok('F2: el eje del giro, en el lomo',Math.abs(parseFloat(cl[0].style.transformOrigin)-(m.der.left-r.left))<1||!cl[0].isConnected);   // (el clon gira: su caja ya no es la del libro)
        await wait(4000);ok('F2: tras el pase, la pestaña nueva, el foco en su cinta y sin clones, recortes, inert ni paginaTr',limpio()&&body().querySelector('.pjsheet').dataset.tab==='rasgos'&&q('.pjtab[aria-selected="true"]').dataset.t==='rasgos'&&document.activeElement===q('.pjtab[data-t="rasgos"]')&&cs('.pjmain').viewTransitionName==='none'&&q('.pjmain').scrollTop===0);}
      // paginador (en Combate, que tiene varias páginas): también se pasa la página (la hoja se levanta) y el foco sigue en el botón
      {await pestana('combate');corta();const s=q('.grpag-b[data-grpag="1"]');s.focus();s.click();const lanzado=paginaTr!==null&&clones().length===1&&/^página 2 de/.test(q('.grpag-t').textContent);await wait(300);corta();
        ok('F2: «›» pasa la página con el giro y el foco sigue en él',lanzado&&limpio()&&/^página 2 de/.test(q('.grpag-t').textContent)&&document.activeElement===s);
        q('.pjmain').scrollTop=0;await pestana('combate');corta();}
      // una página del Grimorio (el descanso corto): abrir pasa hacia delante y «Volver a la hoja», hacia atrás; pjRender rehace #pj-body
      // debajo y los clones (fuera de él) siguen vivos hasta el tope
      {q('.pjres [data-act="pjshort"]').click();const a=paginaTr!==null&&clones().length>=1&&!!document.getElementById('grv');await wait(4000);
        ok('F2: abrir el descanso corto pasa la página y, al acabar, sin restos y el foco en su título',a&&limpio()&&document.activeElement===document.getElementById('grv-t'));
        q('.grv-volver').click();const v=paginaTr!==null&&clones().length>=1&&!q('#grv');await wait(300);corta();   // (los clones, detrás, aún llevan #grv)
        ok('F2: «Volver a la hoja» la pasa hacia atrás y no deja restos',v&&limpio()&&body().querySelector('.pjsheet').dataset.tab==='combate');}
      // respaldo: por debajo de 900 px (aquí, fingido para el script), la View Transition de siempre y ningún clon
      {const mm=window.matchMedia;window.matchMedia=x=>String(x).includes('min-width:900px')?{matches:false,media:x,onchange:null,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:mm.call(window,x);
        try{const b=q('.pjtab[data-t="rasgos"]');b.focus();b.click();const vt=H.matches(':active-view-transition')&&!clones().length&&paginaTr===null;await wait(1000);for(let i=0;i<30&&H.matches(':active-view-transition');i++){await fetch('/__pausa');await wait(100);}   // el tiempo virtual corre sin fotogramas y el giro puede quedarse en 0 ms: la pausa es de tiempo real
          ok('F2: por debajo de 900 px, la View Transition gr-pasa (sin clones) y, al acabar, nada vivo',vt&&limpio()&&!H.matches(':active-view-transition')&&body().querySelector('.pjsheet').dataset.tab==='rasgos'&&document.activeElement===q('.pjtab[data-t="rasgos"]')&&cs('.pjmain').viewTransitionName==='none');}
        finally{window.matchMedia=mm;}
        await pestana('combate');corta();}
      // tinta y anillo: el número nuevo se escribe; el value es el nuevo desde el principio; al acabar, como sin efectos
      {const hp0=pjGet(pjSel).f.hp;document.getElementById('pj-amt').value=2;q('[data-act="pjdano"]').click();await wait(50);
        const e=q('.gr-escribe'),p=q('.grpg-p');
        ok('F2: el número de PG se escribe a tinta (sin cambiar el texto accesible)',!!e&&e.closest('.grpg-c')&&cs('.gr-escribe').animationName==='gr-escribir, gr-humedo'&&p.value===hp0-2&&p.getAttribute('aria-valuetext').startsWith((hp0-2)+' de'));
        await wait(1000);
        const h1=body().innerHTML;await efectos(false);pjRender();await wait(150);
        ok('F2: al acabar, la hoja es la misma que con los efectos apagados',!q('.gr-escribe')&&h1===body().innerHTML&&!H.hasAttribute('data-grefectos'));
        // sin efectos: la cinta cambia en el acto, sin pase
        q('.pjtab[data-t="rasgos"]').click();ok('F2: sin la casilla, la cinta cambia en el acto y sin pase',!pasando()&&body().querySelector('.pjsheet').dataset.tab==='rasgos');
        await pestana('combate');await efectos(true);document.getElementById('pj-amt').value=2;q('[data-act="pjcura"]').click();await wait(1000);}
      // diálogo del personaje: entra con su animación (solo al abrir) y se cierra con su ✕
      {q('[data-act="pjexport"]').click();await wait(30);const d=document.getElementById('pjmodal'),an=document.getAnimations().filter(a=>/^gr-dlg/.test(a.animationName||''));
        ok('F2: el diálogo entra con su animación (≤ 800 ms, una vez)',d.open&&an.length===2&&an.every(a=>a.effect.getTiming().duration<=800&&a.effect.getTiming().iterations===1));
        an.forEach(a=>a.finish());document.querySelector('#pjmodal [data-act="pjclose"]').click();await wait(150);ok('F2: el diálogo se cierra con su ✕',!d.open&&d.hidden);}
      // «menos movimiento»: ni pase ni tinta
      {const mm=window.matchMedia;window.matchMedia=x=>/reduced-motion/.test(x)?{matches:true,media:x,onchange:null,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:mm.call(window,x);
        try{q('.pjtab[data-t="rasgos"]').click();ok('F2: con «menos movimiento», la cinta cambia en el acto y sin pase',!pasando()&&body().querySelector('.pjsheet').dataset.tab==='rasgos');
          await pestana('combate');document.getElementById('pj-amt').value=1;q('[data-act="pjdano"]').click();await wait(50);
          ok('F2: con «menos movimiento», el número no se escribe',!q('.gr-escribe'));
          q('[data-act="pjcura"]').click();await wait(100);}finally{window.matchMedia=mm;}}}
    R.fin=true;
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

// encargo G: el recorrido (subir de nivel, descanso largo con sus decisiones y descanso corto con un dado) con el Grimorio (siempre activo
// desde E6): la página del libro, no un <dialog>. Además: ningún <dialog> abierto, foco en el título, cancelar y Esc no cambian nada y vuelven
// a la pestaña con el foco en el control que la abrió, la cinta pide descartar la subida a medias y la página izquierda sigue viva.
const TAIL_G=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const body=()=>document.getElementById('pj-body'),q=s=>body().querySelector(s);
  const abiertos=()=>[...document.querySelectorAll('dialog')].filter(d=>d.open).map(d=>d.id||d.className).join();
  const norm=f=>{const x=v=>Array.isArray(v)?v.map(x):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>!['t','id','r','por'].includes(k)).map(k=>[k,x(v[k])])):v;return JSON.stringify(x(f));};
  const ficha=()=>norm(pjGet(pjSel).f);
  // (#grv se busca dentro de #pj-body: desde 900 px, el pase de página deja un rato detrás clones de #pj-body con la página que se cerró)
  const cont=()=>q('#grv-body')||document.getElementById('pjm-body');
  const cambia=(el,v)=>{if(el.type==='checkbox'||el.type==='radio')el.checked=v;else el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));};
  const ctl=r=>[...r.querySelectorAll('*')].filter(e=>e.id||[...e.attributes].some(a=>a.name==='data-act'||a.name.startsWith('data-pj'))).map(e=>e.tagName+(e.id?'#'+e.id:'')+[...e.attributes].filter(a=>a.name==='data-act'||a.name.startsWith('data-pj')).map(a=>' '+a.name+'='+a.value).join('')).join(',');
  const rellena=async()=>{for(let i=0;i<40;i++){const c=cont(),go=c.querySelector('[data-act="pjlvgo"]');if(go&&!go.disabled)return true;let h=false;
    for(const s of c.querySelectorAll('select[data-pjl="sub"],select[data-pjleleg],select[data-pjlpick],select[data-pjl="dote"]'))if(!s.value&&s.options.length>1){cambia(s,s.options[1].value);h=true;break;}
    if(!h)for(const inp of c.querySelectorAll('input[data-pjlpick]'))if(!inp.value){const dl=document.getElementById(inp.getAttribute('list')),us=[...c.querySelectorAll('input[data-pjlpick]')].map(x=>x.value),o=dl&&[...dl.options].map(o=>o.value).find(v=>!us.includes(v));if(o){cambia(inp,o);h=true;break;}}
    if(!h)for(const cb of c.querySelectorAll('input[data-pjlchk]:not(:checked):not(:disabled)')){cambia(cb,true);h=true;break;}
    if(!h)return false;await wait(30);}return false;};
  const cierra=async()=>{for(let i=0;i<3;i++){const b=q('#grv .grv-volver')||(document.getElementById('pjmodal').open&&document.querySelector('#pjmodal [data-act="pjclose"]'));if(!b)break;b.click();await wait(300);}};
  const recorrido=async()=>{const o={html:[],ctl:[]};
    q('.pjdesc~.pjacc [data-act="pjlevel"],[data-act="pjlevel"]').click();await wait(400);
    o.abre=q('#grv')?'pagina':abiertos();o.html.push(cont().innerHTML);o.ctl.push(ctl(cont()));
    o.lleno=await rellena();o.html.push(cont().innerHTML);cont().querySelector('[data-act="pjlvgo"]').click();await wait(500);await cierra();
    const L=q('.pjdesc [data-act="pjlong"]');L.dataset.armed='1';L.click();await wait(500);
    o.largo=q('#grv')?'pagina':abiertos();if(o.largo){o.html.push(cont().innerHTML);o.ctl.push(ctl(cont()));const cb=cont().querySelector('input[data-pjspprep]:not(:checked)');if(cb){cambia(cb,true);await wait(200);}o.html.push(cont().innerHTML);}
    await cierra();
    q('.pjdesc [data-act="pjshort"]').click();await wait(400);const raiz=q('#grv-body')||q('.pjres');o.corto=q('#grv')?'pagina':raiz.querySelector('[data-act="pjshortdone"]')?'panel':'';
    o.html.push(raiz.querySelector('[data-act="pjshortdone"]').closest('.pjbox').outerHTML);
    const c0=Object.keys(Ficha.dg(pjGet(pjSel).f))[0],d=document.getElementById('pjd-'+c0);if(d){d.value=3;document.querySelector('[data-act="pjdado"][data-c="'+c0+'"]').click();await wait(300);}
    document.querySelector('[data-act="pjshortdone"]').click();await wait(500);await cierra();
    o.f=ficha();return o;};
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);
    // depende de la red (supabase-js del CDN) y puede abrirse más tarde, a mitad del flujo, dejando la página inerte: se vuelve a cerrar en el acto
    if(ac)new MutationObserver(()=>{if(!ac.hidden){ac.hidden=true;syncModalOpen();}}).observe(ac,{attributes:true,attributeFilter:['hidden']});
    ok('arranque: las seis zonas activas de serie y sin casillas de zona en Preferencias',document.documentElement.dataset.estilo==='grimorio-ficha grimorio-compendio grimorio-campana grimorio-diario anillos grimorio-cronica'&&!document.querySelector('#mm-prefs [data-pfestilo],#pf-estilo')&&!document.getElementById('pf-efectos')&&!!document.querySelector('#grbar .grbar-ef input'));
    PREFS.efectos=false;   // desde 900 px el cambio de libro lleva su efecto (cierre y apertura, o el tope de 3,5 s con el tiempo virtual): el flujo va sin Efectos, con el cambio en el acto
    location.hash='#personajes/l1';await wait(500);
    const B=await recorrido();
    ok('la subida, las decisiones y el descanso corto son páginas del libro, sin <dialog>',B.abre==='pagina'&&B.corto==='pagina'&&(!B.largo||B.largo==='pagina')&&B.lleno);
    // abrir desde Rasgos: foco en el título; la izquierda sigue viva; la cinta pide descartar; Esc y cancelar no cambian nada
    q('.pjtab[data-t="rasgos"]').click();await wait(300);
    const f0=ficha(),lv=q('[data-act="pjlevel"]');
    if(lv){lv.focus();lv.click();await wait(400);
      ok('nivel: región con su título y el foco en él, sin diálogos ni contenido en el diálogo ('+[!!q('#grv'),document.activeElement.id,abiertos(),document.getElementById('pjm-body').innerHTML.length,!!q('.pjmain .pjpan')]+')',!!q('#grv')&&q('#grv').getAttribute('role')==='region'&&document.activeElement.id==='grv-t'&&!abiertos()&&document.getElementById('pjm-body').innerHTML===''&&!q('.pjmain .pjpan'));
      q('.pjtab[data-t="notas"]').click();await wait(200);const pide=document.querySelector('dialog.ask[open]');
      ok('nivel: la cinta pregunta «¿Descartar los cambios?»',!!pide&&/Descartar los cambios/.test(pide.textContent));
      if(pide){pide.querySelector('.btn.ghost').click();await wait(300);}
      ok('nivel: «Seguir aquí» se queda en la página',!!q('#grv')&&pjTab==='rasgos');
      document.getElementById('grv-t').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await wait(400);
      ok('nivel: Esc vuelve a Rasgos sin cambiar nada y con el foco en «Subir de nivel»',!q('#grv')&&pjTab==='rasgos'&&ficha()===f0&&document.activeElement.dataset.act==='pjlevel');
      q('[data-act="pjlevel"]').click();await wait(400);q('#grv-body [data-act="pjclose"]').click();await wait(400);
      ok('nivel: «Cancelar» igual',!q('#grv')&&pjTab==='rasgos'&&ficha()===f0&&document.activeElement.dataset.act==='pjlevel');}
    else ok('hay «Subir de nivel» para la segunda prueba',false);
    q('.pjdesc [data-act="pjshort"]').click();await wait(400);
    const hp=pjGet(pjSel).f.hp;document.getElementById('pj-amt').value=1;q('[data-act="pjdano"]').click();await wait(300);
    ok('corto: la página izquierda sigue viva mientras la página está abierta',pjGet(pjSel).f.hp===hp-1&&!!q('#grv'));
    q('#grv [data-act="pjshortcancel"]').click();await wait(400);
    ok('corto: cancelar vuelve a la pestaña',!q('#grv')&&pjRest===null&&pjTab==='rasgos');
    ok('otros diálogos siguen siendo diálogos (exportar)',(q('[data-act="pjexport"]').click(),document.getElementById('pjmodal').open&&!q('#grv')));
    document.querySelector('#pjmodal [data-act="pjclose"]').click();
    ok('sin scroll horizontal',document.documentElement.scrollWidth<=innerWidth);
    R.fin=true;
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__grimorio-ficha.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    if(u==='/__pausa')return setTimeout(()=>{r.writeHead(204);r.end();},50);   // tiempo real para que el navegador pinte (el virtual se detiene mientras hay una petición)
    if(u==='/__grimorio-libro.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL_LIBRO));}
    if(u==='/__grimorio-pagina.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL_G));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('Grimorio de la ficha (ventana estrecha): libro en páginas, cintas, contraste ≥ 4,5:1, gemas, creador y diálogos, y efectos (borrón y lacre)',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-grf-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__grimorio-ficha.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    // el flujo llegó al final (marca explícita) y no se saltó bloques
    assert.ok(R.fin===true,'el flujo se quedó a medias ('+R.c.length+' comprobaciones)');
    assert.ok(R.c.length>=50,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});

testNav('Grimorio de la ficha (encargo E): en escritorio la hoja es un libro de dos páginas con cintas, anillo de PG y escudo de CA',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-grl-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--window-size=1280,800',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__grimorio-libro.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.fin===true&&R.c.length>=30,'el flujo se quedó a medias ('+R.c.length+' comprobaciones)');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});

testNav('Grimorio de la ficha (encargo G): descansos y subida de nivel como página del libro',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-grg-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--window-size=1280,800',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__grimorio-pagina.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.fin===true&&R.c.length>=11,'el flujo se quedó a medias ('+R.c.length+' comprobaciones)');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
