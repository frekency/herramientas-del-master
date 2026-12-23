// Sin campaña por defecto: en una instalación nueva el espacio «local» no tiene nombre y no se presenta como campaña. La cinta Campañas
// del catálogo de la portada lleva solo «Crear campaña», la barra dice «Sin campaña» y «Primeros pasos» propone crearla. La primera campaña creada adopta
// el espacio local con lo que hubiera; con dos campañas salen «Crear campaña» y «Cambiar de campaña». El jugador no ve «Crear campaña».
// Un índice antiguo con «Mi campaña» con datos se sigue viendo como campaña; vacío y con el nombre por defecto, no (eso lo prueba campanas-store).
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,testNav,ACCESO_JS} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const head=ini=>`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(ini)}))localStorage.setItem(k,v);</script>`;
const COMUN=`const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const G=()=>document.getElementById('gr-estanteria'),q=s=>G().querySelector(s),qa=s=>[...G().querySelectorAll(s)];
  // los renglones de la cinta Campañas del catálogo (el catálogo solo pinta la cinta abierta) y si alguno es el de la campaña activa
  const camp=()=>{catCambiaSec('camp');return qa('#cat-izq .cat-renglon[data-grlomo="campana"]');},tits=()=>camp().map(l=>l.querySelector('.cat-tit').textContent);
  const activa=()=>camp().find(r=>r.matches('a[href="#campana"]')&&r.querySelector('.cat-dato')?.textContent==='activa');
  const barra=()=>Store.campaigns.activeName()||'Sin campaña';   // la campaña activa (el selector de la cabecera ya no existe)
  const pinta=()=>{renderCamps();renderHome();return wait(150);};`;
const FIN=`R.err=window.__err||[];const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);`;

const TAIL_NUEVA=`<script>
(async()=>{
  ${COMUN}
  try{
    await wait(1200);document.documentElement.classList.remove('cargando');   // sin cuenta, la app queda oculta tras el acceso (html.cargando): aquí no se entra
    location.hash='#inicio';await wait(500);await pinta();
    ok('instalación nueva: «local» sin nombre',Store.campaigns.sinNombre()&&Store.campaigns.activeName()===''&&!Store.campaigns.visibles().length);
    ok('la cinta Campañas solo lleva «Crear campaña»',camp().length===1&&tits()[0]==='Crear campaña'&&camp()[0].matches('button[data-act="campopen"][data-grcamp="crear"].cat-accion'));
    ok('sin «Mi campaña» ni renglón activo',!/Mi campaña/.test(G().textContent)&&!activa()&&!camp().some(r=>/activa/.test(r.querySelector('.cat-dato')?.textContent||'')));
    ok('sin campaña activa y sin el selector antiguo en la cabecera',barra()==='Sin campaña'&&!document.getElementById('camp')&&!document.querySelector('.campsel'));
    // tanda 4: sin la portada de bloques (#hs-hoy): «Primeros pasos» es la nota «Hoy» del catálogo
    ok('«Primeros pasos» propone crear la campaña, sin datos de ejemplo',/Crear campaña/.test(q('.cat-hoy [data-act="campopen"]')?.textContent||'')&&!q('[data-act="acexample"]')&&!/Ponerle nombre|está vacía/.test(q('.cat-hoy')?.textContent||''));
    // tanda 4: el gestor es la página «Campañas» del libro Mesa del máster (antes el diálogo #campmodal)
    // el acceso obligatorio (sin cuenta en el test) es un <dialog> modal: con él abierto el foco no sale de él, así que aquí se aparta, ahora y si
    // se abre más tarde (antes el gestor era otro diálogo, #campmodal, que se abría encima). Con efectos, abrir el libro desde el catálogo tarda
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));   // espera (en tiempo real) a que el acceso se abra al terminar de arrancar
    {const ac=document.getElementById('acctmodal'),fuera=()=>{if(ac.open||!ac.hidden){try{ac.close();}catch{}ac.hidden=true;syncModalOpen();}};fuera();
     new MutationObserver(fuera).observe(ac,{attributes:true,attributeFilter:['open','hidden']});}
    camp()[0].click();for(let i=0;i<400&&!(location.hash==='#mesa-master/campanas'&&!document.getElementById('mm-campanas').hidden&&document.activeElement===document.getElementById('camp-new'));i++)await wait(25);
    ok('el renglón «Crear campaña» abre la página Campañas con el nombre enfocado',location.hash==='#mesa-master/campanas'&&!document.getElementById('mm-campanas').hidden&&document.activeElement===document.getElementById('camp-new')&&!document.getElementById('camp-first').hidden&&!document.querySelector('#camp-list [data-camp]'));
    {const t=document.getElementById('camp-tipo'),b=document.getElementById('camp-crear');   // B7: el gestor deja elegir «Campaña» (por defecto) o «One-shot»
     const ini=!!t&&t.value==='campana'&&[...t.options].map(o=>o.value).join()==='campana,oneshot'&&b.textContent==='Crear campaña';
     t.value='oneshot';t.dispatchEvent(new Event('change',{bubbles:true}));const one=b.textContent==='Crear one-shot';
     t.value='campana';t.dispatchEvent(new Event('change',{bubbles:true}));
     ok('el gestor elige entre campaña (por defecto) y one-shot, y el botón dice qué crea',ini&&one&&b.textContent==='Crear campaña');}
    location.hash='#inicio';await wait(500);
    // algo preparado sin campaña: la primera campaña lo adopta (no se crea otra)
    Store.set('combat-presets-v1',JSON.stringify([{id:'e1',n:'Emboscada',items:[]}]));
    const id=Store.campaigns.create('La cripta');await pinta();
    ok('la primera campaña adopta el espacio local con sus datos',id==='local'&&Store.campaigns.list().length===1&&Store.campaigns.activeName()==='La cripta'&&/Emboscada/.test(Store.get('combat-presets-v1')||''));
    ok('su renglón es el de la campaña, activa, y queda «Crear campaña» (sin «Cambiar»: no hay otra)',tits().join('|')==='La cripta|Crear campaña'&&!!activa()&&!q('[data-grcamp="cambiar"]'));
    ok('la campaña activa es la nueva',barra()==='La cripta'&&!document.getElementById('camp'));
    Store.campaigns.create('Otra');await pinta();
    ok('con dos campañas: sus renglones, «Crear campaña» y «Cambiar de campaña»',tits().join('|')==='La cripta|Otra|Crear campaña|Cambiar de campaña'&&!!q('button[data-act="campgo"]'));
    // jugador: no crea campañas
    Store.campaigns.setRol('local','jugador');await pinta();
    ok('el jugador no ve «Crear campaña»',!q('[data-grcamp="crear"]')&&!!q('[data-grcamp="cambiar"]'));
    Store.campaigns.setRol('local','master');SB_DM=false;await pinta();
    ok('una cuenta que no es de DM tampoco',!q('[data-grcamp="crear"]')&&!!q('[data-grcamp="cambiar"]'));
    SB_DM=null;
    ok('sin desplazamiento horizontal',document.documentElement.scrollWidth<=innerWidth+1);
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  ${FIN}
})();
</script>`;

async function abre(html,ancho){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__vacia.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(html);}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-vacia-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,`--window-size=${ancho||1280},900`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__vacia.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    return R;
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
}

testNav('sin campaña por defecto: «Crear campaña» en la portada, adopción del espacio local y jugador',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const R=await abre(paginaTest(head({}),TAIL_NUEVA));
  assert.equal(R.c.length,14,'el flujo se quedó a medias ('+R.c.length+')');
});
