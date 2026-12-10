// Anillos de recurso (fase 1 del plan de integración): presentación sobre la hoja y el combate con la zona «anillos», que desde el
// encargo E6 está siempre activa (sin casilla en Preferencias). Sin la zona (el test la quita a mano de html[data-estilo]) no se genera
// ningún anillo; con ella, cada <progress> pinta exactamente los valores de Ficha y del combate,
// los botones de siempre (data-act) siguen ahí, un espacio gastado no se recupera pulsándolo, los temporales se quedan con el mayor
// y, en modo seguro, las criaturas no enseñan PG ni anillo.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,PAGE,ACCESO_JS} from './lib.mjs';
import {testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

// Maga de nivel 3 (espacios 4 de nivel 1 y 2 de nivel 2): uno de nivel 1 gastado y los dos de nivel 2 gastados; un recurso que
// se recupera en descanso largo (enlazado a un rasgo) y otro «Sin recarga», que sí se devuelve a mano.
const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},
  niveles:[{c:'mago',hp:6},{c:'mago',hp:4},{c:'mago',hp:4}],hp:10,slotsUsados:[1,2],
  recursos:[{id:'r1',n:'Reserva de prueba',max:2,uso:1,rec:'largo'},{id:'r2',n:'Flechas de plata',max:3,uso:1,rec:''}],
  rasgos:[{id:'g1',n:'Don de prueba',r:'r1'}]}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const body=()=>document.getElementById('pj-body'),F=()=>PJC.find(x=>x.id==='c1');
  const rol=async v=>{const s=document.getElementById('pj-rol');s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);};
  const click=async sel=>{const b=document.querySelector(sel);if(!b)throw new Error('no hay '+sel);b.click();await wait(150);};
  const acts=()=>[...body().querySelectorAll('[data-act]')].map(b=>[b.dataset.act,b.dataset.lv||'',b.dataset.id||'',b.dataset.on||'',b.disabled?'d':''].join('|')).sort().join(',');
  // anillo que acompaña a los pips de un control (columna fija: el primero que aparece)
  const anilloDe=sel=>{const g=[...body().querySelectorAll('.anillo-grupo')].find(x=>x.querySelector(sel));return g&&g.querySelector('progress.anillo-p');};
  const fila=id=>document.querySelector('li.row[data-id="'+id+'"]');
  // ya no hay casilla: el test quita o pone la zona en html[data-estilo] y repinta el combate y la hoja, como hacía la casilla
  const TODAS=document.documentElement.dataset.estilo;
  const interruptor=async on=>{const H=document.documentElement,z=new Set((H.dataset.estilo||'').split(' ').filter(Boolean));if(on)z.add('anillos');else z.delete('anillos');
    if(z.size)H.dataset.estilo=[...z].join(' ');else delete H.dataset.estilo;render();if(curView()==='personajes')pjRender();await wait(250);};
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));   // el acceso puede abrirse al terminar de arrancar
    const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);
    // combate: un enemigo con PG a medias
    commit(()=>addCreature({id:'an-c1',name:'Trasgo 1',factionId:state.factions.find(f=>!f.pc).id,ac:15,maxHp:20,hp:8,temp:0,conds:[],used:{},uses:{},init:12,initBonus:2,notes:'',la:0,lr:0}));
    start();await wait(300);
    location.hash='#personajes/c1';await wait(500);
    await rol('dm');
    // ---- activo por defecto y sin casilla en Preferencias
    ok('por defecto la zona está activa y no hay casilla en Preferencias',(document.documentElement.dataset.estilo||'').split(' ').includes('anillos')&&!document.querySelector('#prefmodal [data-pfestilo],#pf-estilo')&&!!body().querySelector('.pjvida progress.anillo-p'));
    // ---- sin la zona (quitada por el test): ni un anillo, y la barra de PG de siempre
    await interruptor(false);
    ok('apagado: la hoja no tiene anillos (el anillo de PG del Grimorio, progress.grpg-p, es de su zona)',!body().querySelector('.anillo,.anillo-grupo,progress:not(.grpg-p)'));
    ok('apagado: la hoja conserva la barra de PG, sin marcas de los anillos',!!body().querySelector('.pjvida .pjhp')&&!body().querySelector('.con-anillo'));
    ok('apagado: el combate no tiene anillos',!!fila('an-c1')&&!fila('an-c1').querySelector('.anillo')&&!!fila('an-c1').querySelector('.hpbar'));
    const antes=acts();
    // ---- con la zona otra vez
    await interruptor(true);
    ok('con la zona: html[data-estilo] lleva «anillos» y no se guarda nada de estilo en las preferencias',(document.documentElement.dataset.estilo||'').split(' ').includes('anillos')&&!('estilo' in JSON.parse(Store.get('combat-prefs-v1')||'{}')));
    ok('encendido: los mismos controles que apagado (data-act, nivel, recurso, estado)',acts()===antes);
    const pg=body().querySelector('.pjvida progress.anillo-p');
    ok('anillo de PG con los valores de la ficha',!!pg&&pg.value===F().hp&&pg.max===Ficha.hpMax(F()));
    ok('anillo de PG: etiqueta y texto accesibles, centro oculto al lector',!!pg&&pg.getAttribute('aria-label')==='Puntos de golpe'&&pg.getAttribute('aria-valuetext').startsWith(F().hp+' de '+Ficha.hpMax(F()))
      &&pg.parentElement.querySelector('.anillo-c').getAttribute('aria-hidden')==='true'&&!pg.parentElement.getAttribute('role'));
    // la barra queda en el marcado (marcada con con-anillo) para los móviles estrechos, donde el anillo no cabe en la línea del número
    {const bar=body().querySelector('.pjvida>.pjhp.con-anillo'),vis=el=>!!el&&getComputedStyle(el).display!=='none';
      ok('PG: se ve el anillo o la barra, nunca los dos (anillo desde 521 px)',!!bar&&(innerWidth>520?vis(pg.parentElement)&&!vis(bar):!vis(pg.parentElement)&&vis(bar)));}
    ok('junto al anillo de PG siguen el número, el estado y los botones',!!body().querySelector('.pjvida .pjhpnum')&&!!body().querySelector('.pjvida .pjstate')
      &&!!body().querySelector('[data-act="pjdano"]')&&!!body().querySelector('[data-act="pjcura"]')&&!!body().querySelector('[data-act="pjtemp"]')&&!!document.getElementById('pj-amt'));
    const s1=anilloDe('[data-act="pjslot"][data-lv="1"]'),s2=anilloDe('[data-act="pjslot"][data-lv="2"]');
    ok('espacios de nivel 1: libres sobre el total',!!s1&&s1.value===3&&s1.max===4&&s1.getAttribute('aria-label')==='Espacios de nivel 1'&&s1.getAttribute('aria-valuetext')==='3 de 4 libres');
    ok('espacios de nivel 2 agotados: anillo a cero y en rojo',!!s2&&s2.value===0&&s2.max===2&&s2.parentElement.classList.contains('crit'));
    const r1=anilloDe('[data-act="pjrec"][data-id="r1"]');
    ok('recurso: anillo con su nombre y sus usos libres',!!r1&&r1.value===1&&r1.max===2&&r1.getAttribute('aria-label')==='Reserva de prueba');
    ok('rasgo con usos: en pantalla no repite el contador (está en la columna izquierda)',!body().querySelector('[data-pjdet="ras"] [data-act="pjrec"]')&&!!body().querySelector('.pjres [data-act="pjrec"][data-id="r1"]'));
    ok('móvil (≤ 860 px): en las filas de pips el anillo no se muestra para no partir la línea',innerWidth>860||getComputedStyle(s1.parentElement).display==='none');
    // ---- gastar a mano sigue igual; recuperar, solo descansando
    await click('.pjfilas [data-act="pjslot"][data-lv="1"][data-on="1"]');
    ok('pulsar un espacio libre lo gasta y el anillo baja',F().slotsUsados[0]===2&&anilloDe('[data-act="pjslot"][data-lv="1"]').value===2);
    {const p=body().querySelector('.pjfilas [data-act="pjslot"][data-lv="1"][data-on="0"]');ok('el espacio gastado viene deshabilitado',!!p&&p.disabled);
      p.disabled=false;p.click();await wait(150);
      ok('pulsar un espacio gastado no lo recupera: avisa del descanso',F().slotsUsados[0]===2&&anilloDe('[data-act="pjslot"][data-lv="1"]').value===2&&document.getElementById('toast').textContent.includes('Se recupera al hacer el descanso'));}
    {const p=body().querySelector('.pjfilas [data-act="pjrec"][data-id="r1"][data-on="0"]');p.disabled=false;p.click();await wait(150);
      ok('un recurso de descanso largo gastado tampoco se recupera',F().recursos.find(q=>q.id==='r1').uso===1&&anilloDe('[data-act="pjrec"][data-id="r1"]').value===1);}
    await click('.pjfilas [data-act="pjrec"][data-id="r2"][data-on="0"]');
    ok('lo «Sin recarga» se devuelve a mano, como siempre, y el anillo sube',F().recursos.find(q=>q.id==='r2').uso===0&&anilloDe('[data-act="pjrec"][data-id="r2"]').value===3);
    // ---- daño y temporales: el anillo pinta lo que dice la ficha; los temporales no se suman
    document.getElementById('pj-amt').value='3';await click('[data-act="pjdano"]');
    ok('el daño baja el anillo de PG',F().hp===7&&body().querySelector('.pjvida progress.anillo-p').value===7);
    document.getElementById('pj-amt').value='5';await click('[data-act="pjtemp"]');
    document.getElementById('pj-amt').value='3';await click('[data-act="pjtemp"]');
    {const p=body().querySelector('.pjvida progress.anillo-p');
      ok('temporales: se queda el mayor y el anillo lo dice',F().temp===5&&p.getAttribute('aria-valuetext').includes('5 temporales')&&body().querySelector('.pjvida .pjhpnum').textContent.includes('+5'));}
    document.getElementById('pj-amt').value='8';await click('[data-act="pjtemp"]');
    ok('temporales: uno mayor sustituye al anterior',F().temp===8&&body().querySelector('.pjvida progress.anillo-p').getAttribute('aria-valuetext').includes('8 temporales'));
    // ---- combate
    {const p=fila('an-c1')&&fila('an-c1').querySelector('.c-hp progress.anillo-p');
      ok('combate: anillo de PG con los valores de la criatura',!!p&&p.value===8&&p.max===20&&!fila('an-c1').querySelector('.hpbar'));
      ok('combate: siguen los botones de daño, curar y temporales',!!fila('an-c1').querySelector('[data-act="dmg"]')&&!!fila('an-c1').querySelector('[data-act="heal"]')&&!!fila('an-c1').querySelector('[data-act="temp"]'));}
    Store.set('modo-seguro','1');render();await wait(150);
    {const t=fila('an-c1').querySelector('.c-hp');
      ok('modo seguro: la criatura no enseña PG ni anillo',!t.querySelector('.anillo,progress')&&!t.textContent.includes('PG')&&!!t.querySelector('.hpbar[hidden]'));}
    Store.set('modo-seguro','');render();await wait(150);
    // ---- quitar la zona devuelve el marcado de siempre
    await interruptor(false);
    ok('sin la zona otra vez: sin anillos en la hoja ni en el combate',!body().querySelector('.anillo,.anillo-grupo')&&!fila('an-c1').querySelector('.anillo')&&!!body().querySelector('.pjvida .pjhp')&&!body().querySelector('.con-anillo')&&!(document.documentElement.dataset.estilo||'').split(' ').includes('anillos'));
    await interruptor(true);ok('al volver, las mismas zonas que al arrancar (en cualquier orden)',document.documentElement.dataset.estilo.split(' ').sort().join(' ')===TODAS.split(' ').sort().join(' '));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

test('el CSS de los anillos solo cuelga de html[data-estilo~="anillos"], es estático y respeta los colores forzados',()=>{
  const css=[...PAGE.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
  const reglas=[...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(m=>/\.anillo|\.con-anillo/.test(m[1]));
  assert.ok(reglas.length>=10,'faltan las reglas de los anillos');
  for(const [,sel] of reglas)for(const s of sel.split(',').map(x=>x.trim()).filter(Boolean))
    assert.match(s,/^html\[data-estilo~="anillos"\]/,'selector fuera de ámbito: '+s);
  // relleno estático: el <progress> se crea de nuevo en cada repintado, así que ni @property global ni transición (apagado no cambia nada)
  assert.ok(!/@property --anillo/.test(css),'sin @property global');
  assert.ok(!reglas.some(([,,b])=>/transition|animation/.test(b)),'sin transiciones ni animaciones muertas');
  assert.match(css,/--anillo-pista:color-mix\(in srgb,var\(--muted\) 72%,var\(--bg\)\)/,'pista con contraste ≥ 3:1 (no --line)');
  assert.match(css,/@media \(forced-colors:active\)\{html\[data-estilo~="anillos"\] \.anillo-p\{forced-color-adjust:none/);
  assert.match(css,/@supports not \(background-clip:border-area\)\{html\[data-estilo~="anillos"\] \.anillo-p\{[^}]*mask-image/);
});

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__anillos.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('anillos de recurso: activos de serie; sin la zona no existen; con ella pintan Ficha y combate sin cambiar controles ni reglas',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-anil-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__anillos.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=25,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
