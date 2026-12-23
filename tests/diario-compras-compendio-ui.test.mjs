// D7: en el bloque Compras del diario, el campo «Artículo…» busca en el compendio (combobox): sugerencias de objetos con nombre, precio y
// categoría; ↑ ↓ Intro Esc; elegir rellena el nombre y el precio pasado a po y guarda un ref al objeto («Ver en el compendio»); el texto
// libre sigue valiendo; el jugador no ve los objetos mágicos. Con un módulo de prueba pequeño. Una pasada a 390×844 (la más justa para la lista de sugerencias).
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, los tests se saltan.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,PAGE,testNav,ACCESO_JS} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

test('el precio del compendio pasa a po sin ruido (pc, pp, pe, po, ppt) y lo ambiguo queda sin precio',()=>{
  const m=PAGE.match(/const gdPoDe=v=>\{[\s\S]*?\n  return Number\.isFinite\(n\)\?Math\.round\(n\*k\*100\)\/100:null;\};/);
  assert.ok(m,'falta gdPoDe');
  const gdPoDe=new Function('return '+m[0].replace(/^const gdPoDe=/,'').replace(/;$/,''))();
  assert.equal(gdPoDe('5 pc'),0.05);assert.equal(gdPoDe('1 pp'),0.1);assert.equal(gdPoDe('2 pe'),1);assert.equal(gdPoDe('25 po'),25);assert.equal(gdPoDe('1 ppt'),10);
  assert.equal(gdPoDe('40 000 po'),40000);assert.equal(gdPoDe('1.500 po'),1500);assert.equal(gdPoDe('3,5 po'),3.5);
  assert.equal(gdPoDe('truco, 30 po; nivel 1, 50 po'),null,'dos precios: no se elige uno');
  assert.equal(gdPoDe('—'),null);assert.equal(gdPoDe(''),null);
});

const MOD=JSON.stringify({modulo:'Manual del jugador de prueba',abrev:'PC',version:'1.0',licencia:'CC-BY-4.0',objetos:[
  {n:'Cuerda',k:'equipo',t:'Equipo de aventurero',precio:'1 po',d:'<p>Cuerda de cáñamo.</p>'},
  {n:'Antorcha',k:'equipo',t:'Equipo de aventurero',precio:'1 pc',d:'<p>Arde una hora.</p>'},
  {n:'Raciones',k:'equipo',t:'Equipo de aventurero',precio:'5 pp',d:'<p>Comida seca.</p>'},
  {n:'Cuerno',k:'herramienta',t:'Herramienta',precio:'3 po',d:'<p>Un cuerno.</p>'},
  {n:'Cuerda de escalada',k:'magico',t:'Objeto maravilloso',r:'Infrecuente',d:'<p>Mágica.</p>'}]});
const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra Velamar',origen:'campana',campana:'local',especie:'Elfa',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}],hp:10,inventario:[{id:'i1',n:'Diario de Lyra Velamar',q:1,dia:1}]}],
  'camp-diarios-v1':{c1:{mar:[],cap:[{id:'ec',t:'Compras en Phandalin',f:'2026-11-03',tp:'compras',tg:[],b:[{id:'bc',tipo:'compras',t:'',it:[{id:'k1',x:'Raciones',q:5,p:0.5,ok:false}]}]}]}}};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
  const inp=()=>q('#gd-add-bc'),ul=()=>q('#gd-sug-bc'),abierta=()=>!!ul()&&ul().matches(':popover-open'),ops=()=>qa('#gd-sug-bc [role="option"]');
  const escribe=async v=>{const i=inp();i.focus();i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));await wait(400);};
  const tecla=async k=>{inp().dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));await wait(150);};
  const items=()=>gdE('ec').b[0].it;
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=document.getElementById('intro');if(it)it.hidden=true;await wait(100);}
    PREFS.efectos=false;   // desde 900 px el cambio de libro lleva su efecto (cierre y apertura, o el tope de 3,5 s con el tiempo virtual): el flujo va sin Efectos, con el cambio en el acto
    importModule(${JSON.stringify(MOD)},'prueba-compras.json','');await wait(600);   // se llama «Manual del jugador…»: el único libro que ve el jugador (modVeJug)try{Indice.invalida();}catch{}
    location.hash='#diario/c1';await wait(1400);
    GD.vista='diario';GD.sel='ec';GD.modo='entrada';GD.lado='izq';gdPinta();await wait(900);
    ok('el campo «Artículo…» es un combobox con su lista',inp().getAttribute('role')==='combobox'&&inp().getAttribute('aria-autocomplete')==='list'&&inp().getAttribute('aria-controls')==='gd-sug-bc'&&ul().getAttribute('role')==='listbox'&&inp().getAttribute('aria-expanded')==='false');
    await escribe('c');
    ok('con una letra no sugiere nada',!abierta()&&!ops().length);
    await escribe('cuer');
    {const n=ops().map(o=>o.querySelector('.gd-sugn').textContent);
      ok('con dos letras o más sugiere objetos del compendio, el nombre que empieza por lo escrito primero',abierta()&&inp().getAttribute('aria-expanded')==='true'&&n[0]==='Cuerda'&&n.includes('Cuerno')&&n.length<=8);
      ok('el máster ve también los mágicos',n.includes('Cuerda de escalada'));
      ok('cada sugerencia: nombre, precio y categoría, de 44 px o más',ops().every(o=>o.querySelector('.gd-sugv')&&o.getBoundingClientRect().height>=44)&&ops()[0].querySelector('.gd-sugv').textContent==='1 po'&&ops()[0].querySelector('.gd-sugc').textContent==='Equipo de aventurero');
      const r=ul().getBoundingClientRect(),f=inp().closest('.gd-addcompra').getBoundingClientRect();
      ok('la lista no tapa la fila de añadir ni se sale de la ventana',!(r.top<f.bottom-1&&r.bottom>f.top+1)&&r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1);}
    await tecla('ArrowDown');
    ok('↓ marca la primera (aria-activedescendant y aria-selected)',inp().getAttribute('aria-activedescendant')===ops()[0].id&&ops()[0].getAttribute('aria-selected')==='true');
    await tecla('ArrowDown');await tecla('ArrowUp');
    ok('↑ vuelve a la anterior',inp().getAttribute('aria-activedescendant')===ops()[0].id);
    await tecla('Enter');
    ok('Intro elige: nombre y precio en po, editable; la cantidad no cambia; la lista se cierra y el foco sigue en el campo',inp().value==='Cuerda'&&q('#gd-addp-bc').value==='1'&&q('#gd-addq-bc').value==='1'&&!abierta()&&document.activeElement===inp()&&items().length===1);
    q('#gd-ca-bc').click();await wait(700);
    {const it=items().find(x=>x.x==='Cuerda'),a=qa('#view-diario .gd-vercomp');
      ok('al añadir guarda el ref al objeto y enseña «Ver en el compendio»',it&&it.ref==='objetos:Cuerda'&&it.p===1&&a.length===1&&a[0].getAttribute('href')===fichaHref('objetos','Cuerda')&&/Ver en el compendio/.test(a[0].textContent));
      ok('y el ref se guarda',JSON.parse(Store.get('camp-diarios-v1')).c1.cap.find(e=>e.id==='ec').b[0].it.some(x=>x.ref==='objetos:Cuerda'));}
    await escribe('antor');
    {const o=ops().find(x=>x.querySelector('.gd-sugn').textContent==='Antorcha');o.click();await wait(200);}
    ok('con el ratón también: 1 pc son 0,01 po',inp().value==='Antorcha'&&+q('#gd-addp-bc').value===0.01);
    await escribe('Antorchas largas');await tecla('Enter');await wait(600);
    ok('si se cambia el nombre después de elegir, se añade como texto libre (sin ref ni el precio puesto solo)',items().some(x=>x.x==='Antorchas largas'&&!x.ref&&!x.p));
    await escribe('cuer');await tecla('Escape');
    ok('Esc cierra la lista y no el libro',!abierta()&&location.hash==='#diario/c1'&&!q('#view-diario .gd-libro').hidden);
    await escribe('Pan de nuez');await tecla('Enter');await wait(600);
    ok('el texto libre sigue añadiendo, sin ref',items().some(x=>x.x==='Pan de nuez'&&!x.ref));
    await escribe('cuer');q('#gd-addq-bc').focus();await wait(150);
    ok('al perder el foco la lista se cierra',!abierta()&&inp().getAttribute('aria-expanded')==='false');
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');try{Indice.invalida();}catch{}
    {const n=gdSugBusca('cuer').map(o=>o.n);ok('el jugador no ve lo que el compendio le oculta (objetos mágicos)',n.includes('Cuerda')&&!n.includes('Cuerda de escalada'));}
    Store.campaigns.setRol(Store.campaigns.active(),'master');try{Indice.invalida();}catch{}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__compras.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

const pasada=(nombre,w,h)=>testNav(nombre,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-compras-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,`--window-size=${w},${h}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__compras.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=17,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
pasada('compras del diario con el compendio a 390×844',390,844);
