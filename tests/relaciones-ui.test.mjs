// Relaciones en la interfaz (js/notas/relaciones.js y crear-nota.js; vale en la app y en la web): el panel «Relacionadas» de una nota (menciona, mencionada en,
// [[enlaces]] por crear), «Crear nota» desde un texto seleccionado (el texto pasa a [[enlace]]) y un [[enlace]] sin destino que pregunta el tipo y crea la nota.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,ACCESO_JS,testNav} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Rhiavel',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}]}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  try{
    await wait(1500);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);}
    const e=Notas.nuevo('npc','Euterpe');CP.push(e);
    const s=Notas.nuevo('sesion','Sesión uno');s.texto='Rhiavel habló con Euterpe en el Faro Viejo. Luego [[Dama Gris]] llegó.';CP.push(s);cpDirty=true;cpFlush();
    location.hash='#campana';await wait(800);location.hash=Notas.href(s);await wait(800);
    const box=()=>document.querySelector('#cp-det .cprelbox');
    ok('el panel «Relacionadas» se ve en la nota',!!box()&&!box().hidden);
    ok('menciona a Rhiavel (personaje) y a Euterpe (nota) sin corchetes',/Rhiavel/.test(box().textContent)&&/Euterpe/.test(box().textContent));
    ok('el [[enlace]] sin destino queda por crear',!!box().querySelector('a.wl.nuevo[data-nuevo="Dama Gris"]'));
    cpSel=e.id;cpRenderDet();
    ok('el PNJ muestra en qué nota lo mencionan',/Mencionada en/.test(box().textContent)&&/Sesión uno/.test(box().textContent));
    // seleccionar un texto: aparece «Crear nota» y el texto pasa a [[enlace]]
    cpSel=s.id;cpEdit=true;cpRenderDet();await wait(300);
    const ta=document.querySelector('#cp-det textarea[data-cpf="texto"]');ta.focus();
    const i=ta.value.indexOf('Faro Viejo');ta.setSelectionRange(i,i+10);
    document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:300,clientY:300}));
    for(let k=0;k<20;k++){await wait(150);const x=document.querySelector('.crn-btn');if(x&&!x.hidden)break;ta.focus();ta.setSelectionRange(i,i+10);document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:300,clientY:300}));}   // con la máquina cargada el foco o la selección pueden tardar: se reintenta
    const bt=document.querySelector('.crn-btn');
    ok('aparece el botón «Crear nota» junto a la selección',!!bt&&!bt.hidden);
    bt.click();await wait(400);
    const d=document.querySelector('dialog.crn');
    ok('el diálogo propone el texto como nombre',!!d&&d.querySelector('.askin').value==='Faro Viejo');
    d.querySelector('input[value="lugar"]').checked=true;d.querySelector('form').requestSubmit();await wait(500);
    const lugar=CP.find(x=>x.nombre==='Faro Viejo');
    ok('la nota se crea con el tipo elegido',!!lugar&&lugar.tipo==='lugar');
    ok('el texto seleccionado pasa a [[Faro Viejo]]',/\\[\\[Faro Viejo\\]\\]/.test(cpGet(s.id).texto));
    await wait(1000);
    ok('el panel ya lista la nota nueva',/Faro Viejo/.test(box().textContent));
    // un [[enlace]] sin destino: pregunta el tipo y crea
    cpEdit=false;cpRenderDet();await wait(300);
    document.querySelector('#cp-det a.wl.nuevo').click();await wait(400);
    const d2=document.querySelector('dialog.crn');
    ok('pulsar un enlace por crear abre el diálogo con su nombre',!!d2&&d2.querySelector('.askin').value==='Dama Gris');
    d2.querySelector('input[value="npc"]').checked=true;d2.querySelector('form').requestSubmit();await wait(600);
    ok('crea el PNJ',CP.some(x=>x.nombre==='Dama Gris'&&x.tipo==='npc'));
    // propiedades de relación: «miembro de» + un nombre, se guardan en la nota y se leen al revés desde el otro lado
    const dama=CP.find(x=>x.nombre==='Dama Gris');
    cpSel=e.id;cpEdit=false;cpRenderDet();await wait(300);
    document.querySelector('#cp-det [data-relmas]').click();await wait(200);
    const rt=document.querySelector('#cp-det [data-cprel="0:t"]'),rc=document.querySelector('#cp-det [data-cprel="0:con"]');
    rt.value='miembro de';rt.dispatchEvent(new Event('input',{bubbles:true}));rc.value='Dama Gris';rc.dispatchEvent(new Event('input',{bubbles:true}));await wait(1300);
    ok('la relación se guarda en la nota',JSON.stringify(cpGet(e.id).campos.relaciones)===JSON.stringify([{t:'miembro de',con:'Dama Gris'}]));
    ok('el panel del PNJ muestra «miembro de» con Dama Gris',/Dama Gris/.test(box().textContent)&&/miembro de/.test(box().textContent));
    cpSel=dama.id;cpRenderDet();await wait(300);
    ok('desde el otro lado se lee «tiene como miembro»',/tiene como miembro/.test(box().textContent)&&/Euterpe/.test(box().textContent));
    cpGet(e.id).campos.publico='Una bailarina.';
    ok('lo que se publica no lleva las relaciones',(p=>!!p&&p.publico==='Una bailarina.'&&!JSON.stringify(p).includes('miembro de'))(scPub(cpGet(e.id))));
    // posibles notas: nombres propios del texto que aún no son nota; se crean con un clic o se descartan
    const z=Notas.nuevo('nota','Diario de campo');z.texto='Seguimos al capitán Brosk hasta Puerto de la Luna.';CP.push(z);cpSel=z.id;cpEdit=false;cpRenderDet();await wait(400);
    ok('el panel propone «Puerto de la Luna» y «Brosk» como posibles notas',/Posibles notas/.test(box().textContent)&&!!box().querySelector('[data-sugnuevo="Puerto de la Luna"]')&&!!box().querySelector('[data-sugnuevo="Brosk"]'));
    box().querySelector('[data-sugign="Brosk"]').click();await wait(200);
    ok('descartar una propuesta la quita del panel',!box().querySelector('[data-sugnuevo="Brosk"]')&&!!box().querySelector('[data-sugnuevo="Puerto de la Luna"]'));
    box().querySelector('[data-sugnuevo="Puerto de la Luna"]').click();await wait(400);
    const d3=document.querySelector('dialog.crn');d3.querySelector('input[value="lugar"]').checked=true;d3.querySelector('form').requestSubmit();await wait(600);
    ok('pulsar una propuesta crea la nota y deja de proponerse',CP.some(x=>x.nombre==='Puerto de la Luna'&&x.tipo==='lugar')&&!box().querySelector('[data-sugnuevo="Puerto de la Luna"]'));
    // visibilidad para los jugadores: solo las relaciones marcadas «Jugadores» salen en la copia pública, y al jugador no se le enseña un nombre que no ve
    cpGet(e.id).campos.relaciones[0].p=true;
    ok('una relación marcada «Jugadores» sale en lo que se publica',(p=>!!p&&p.relaciones.length===1&&p.relaciones[0].con==='Dama Gris'&&p.relaciones[0].p===true)(scPub(cpGet(e.id))));
    {const pubn=Notas.norm({id:'pub_x',tipo:'npc',nombre:'Euterpe',visibilidad:'jugadores',campos:{publico:'Una bailarina.',relaciones:[{t:'miembro de',con:'Gremio Oculto',p:true},{t:'enemigo de',con:'Otro',p:false}]}});
      const g=Relaciones.construir(Relaciones.desdeNotas([pubn],{rol:'jugador'}),{rol:'jugador'});
      ok('al jugador no le sale como «por crear» un nombre que no ve',g.pendientes().length===0&&Relaciones.desdeNotas([pubn],{rol:'jugador'})[0].rels.length===1);}
    delete cpGet(e.id).campos.relaciones[0].p;
    cpGet(e.id).campos.estado='muerto';cpGet(e.id).campos.actitud='Hostil con el grupo';cpGet(e.id).editado=Date.now();
    // el grafo de relaciones: se abre con Alt+Mayús+G, muestra los nodos relacionados, filtra por tipo y selecciona
    document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'G',code:'KeyG',altKey:true,shiftKey:true,bubbles:true}));await wait(900);
    const gd=document.querySelector('dialog.grf');
    ok('Alt+Mayús+G abre el grafo',!!gd&&gd.open);
    const nodo=n=>[...document.querySelectorAll('.grf-nodo')].find(g=>g.textContent.replace(/^✝ /,'')===n);
    ok('el grafo dibuja la sesión, el PNJ, el lugar y el personaje',['Sesión uno','Euterpe','Faro Viejo','Rhiavel'].every(n=>!!nodo(n)));
    ok('dibuja aristas entre ellos',document.querySelectorAll('.grf-ari').length>=3);
    ok('el PNJ muerto sale atenuado y con el anillo de su actitud',nodo('Euterpe').classList.contains('muerto')&&nodo('Euterpe').querySelector('circle').getAttribute('stroke')==='#c35a5a');
    ok('la relación «miembro de» se dibuja con flecha y etiqueta',!!document.querySelector('.grf-ari[marker-end]')&&[...document.querySelectorAll('.grf-lab')].some(t=>t.textContent==='miembro de'));
    nodo('Sesión uno').querySelector('circle').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1,clientX:0,clientY:0}));
    document.querySelector('.grf-svg').dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}));await wait(200);
    ok('pulsar un nodo muestra su ficha con las relaciones',/Euterpe/.test(document.querySelector('.grf-det').textContent)&&!!document.querySelector('.grf-det a[data-g=abre]'));
    const chk=document.querySelector('.grf-filtros input[data-grupo="npc"]');chk.checked=false;chk.dispatchEvent(new Event('change',{bubbles:true}));await wait(300);
    ok('quitar el filtro de PNJ oculta a Euterpe',!nodo('Euterpe')&&!!nodo('Rhiavel'));
    const q=document.querySelector('.grf-q');q.value='faro';q.dispatchEvent(new Event('input',{bubbles:true}));await wait(100);
    ok('buscar atenúa lo que no coincide',nodo('Faro Viejo').classList.contains('coincide')&&nodo('Rhiavel').classList.contains('dim'));
    gd.close();
    // renombrar una nota: lo que apuntaba a ella por su nombre la sigue (relaciones, campos y [[enlaces]])
    cpSel=dama.id;cpEdit=false;cpRenderDet();await wait(300);
    {const ni=document.querySelector('#cp-det [data-cpf="nombre"]');ni.focus();ni.value='Dama Plateada';ni.dispatchEvent(new Event('input',{bubbles:true}));ni.dispatchEvent(new Event('change',{bubbles:true}));await wait(500);}
    ok('al renombrar una nota se actualiza la relación que la nombraba',cpGet(e.id).campos.relaciones[0].con==='Dama Plateada');
    ok('y los [[enlaces]] de los textos',cpGet(s.id).texto.includes('[[Dama Plateada]]')&&!cpGet(s.id).texto.includes('[[Dama Gris]]'));
  }catch(e){window.__err.push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err;const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__relaciones.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}
async function corre(){
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-rel-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--window-size=1920,1080',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__relaciones.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=30,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
}
testNav('relaciones: panel «Relacionadas», crear nota desde una selección y enlaces por crear',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},()=>corre());
