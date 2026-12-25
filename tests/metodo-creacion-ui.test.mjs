// Método de creación: paso a paso, constructor rápido y prefabricados (fichas de nivel 1 que se reclaman de un clic).
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)
import {testNav,MANUAL_JS} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const STORE={};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  try{
    await wait(1500);
    ${MANUAL_JS}
    if(!pjCargado)pjLoad();
    for(let i=0;i<40&&!SPELL_LIST.length;i++)await wait(250);
    location.hash='#personajes';await wait(400);
    document.querySelector('[data-act="pjnew"]').click();await wait(200);
    ok('Nuevo personaje ofrece tres métodos',document.querySelectorAll('.pjmet-op').length===3);
    document.querySelector('.pjmet-op[data-v="prefab"]').click();await wait(200);
    const elegibles=pjClasesElegibles(),prefabs=PJ_PREFAB.map((p,i)=>i).filter(i=>elegibles.includes(PJ_PREFAB[i].cls));
    ok('hay un prefabricado por clase disponible (sin el Artífice, que necesita su módulo)',document.querySelectorAll('.pjmet-card').length===12&&prefabs.length===12&&PJ_PREFAB.length===Object.keys(CLSN).length&&!elegibles.includes('artifice'));
    const antes0=PJ.length+PJC.length;pjVista(7);await wait(200);
    ok('la vista previa enseña la hoja sin crear nada',!document.getElementById('pjvmodal').hidden&&document.getElementById('pjv-body').textContent.includes(PJ_PREFAB[7].nombre)&&PJ.length+PJC.length===antes0);
    ok('en la vista previa todo está desactivado salvo las pestañas',[...document.querySelectorAll('#pjv-body input,#pjv-body button')].every(e=>e.disabled||e.matches('[data-act="pjtab"]')));
    pjVistaCierra();ok('se cierra sin tocar la pestaña de la hoja',document.getElementById('pjvmodal').hidden);
    for(const i of prefabs){
      const antes=PJ.length+PJC.length;PJW=null;pjMetodo='prefab';pjEdit='new';pjwPrefab(i);await wait(100);
      const f=[...PJ,...PJC].slice(-1)[0],p=PJ_PREFAB[i];
      ok('el prefabricado '+p.nombre+' se crea completo',PJ.length+PJC.length===antes+1&&f.nombre===p.nombre&&f.metodo==='prefab'&&f.niveles.length===1&&f.inventario.some(x=>!x.dia));
      pjEdit='new';
    }
    {const rep=prefabs.filter(i=>pjwHabRep(pjwPrefabW(i)).length);ok('ningún prefabricado gasta una habilidad de clase en una que ya da su trasfondo',!rep.length);}
    ok('un objeto en plural se reconoce por su singular',['Dagas','Hachas de mano','Jabalinas','Flechas','Disfraces'].map(n=>(pjEq(n)||{}).n).join()==='Daga,Hacha de mano,Jabalina,Flecha,Disfraz');
    {const w=pjwPrefabW(PJ_PREFAB.findIndex(p=>p.cls==='picaro'));w.eqc=w.eqt='A';ok('las dagas del equipo entran con su nombre del compendio y suman las del trasfondo',pjwFicha(w).inventario.some(i=>i.n==='Daga'&&i.q===4)&&!pjwFicha(w).inventario.some(i=>i.n==='Dagas'));}
    {const w=pjwPrefabW(PJ_PREFAB.findIndex(p=>p.cls==='guerrero'));w.sk=['atletismo','historia'];
      ok('si el trasfondo repite una habilidad de clase no se puede seguir hasta cambiarla',!pjwValido(w,1)&&pjwFalta(w,1).includes('Habilidades repetidas'));
      PJW=w;w.paso=1;pjMetodo='std';pjEdit='new';pjRender();const s=document.querySelector('[data-pjw="skr"][data-k="atletismo"]'),op=s?[...s.options].map(o=>o.value):[];
      ok('se ofrece otra de la lista de la clase, sin las que ya tiene',op.length>3&&!op.includes('atletismo')&&!op.includes('intimidacion')&&!op.includes('historia'));
      if(s){s.value='percepcion';s.dispatchEvent(new Event('change',{bubbles:true}));await wait(100);}
      ok('al elegirla queda resuelto y el soldado tiene cuatro habilidades',PJW.sk.join()==='percepcion,historia'&&pjwValido(PJW,1)&&!document.querySelector('[data-bl="skr"]')&&Object.keys(pjwFicha(PJW).habil).filter(k=>['atletismo','intimidacion','percepcion','historia'].includes(k)).length===4);
      w.cls='mago';w.tf='Artesano';w.pk={};w.sk=['arcanos','historia'];w.ht=['Herramientas de joyero'];const x=pjwPk(w).L.find(y=>y.p.id==='dote.herr');
      ok('Fabricante solo ofrece las ocho herramientas de su tabla',!!x&&x.cand.length===8&&!x.cand.some(c=>/cartógrafo|joyero|Suministros/.test(c.n)));PJW=null;}
    for(const k of elegibles){
      const antes=PJ.length+PJC.length,ids0=new Set([...PJ,...PJC].map(x=>x.id));PJW=null;pjMetodo='rapido';pjEdit='new';PJM.cls=k;PJM.esp=compList('especies')[0].n;PJM.tf=compList('trasfondos')[0].n;PJM.donde='libre';pjwRapido();await wait(100);
      const f=[...PJ,...PJC].find(x=>!ids0.has(x.id));   // la nueva (en libres o en campaña, no siempre la última)
      ok('el constructor rápido crea un '+k,PJ.length+PJC.length===antes+1&&f.metodo==='rapido'&&f.niveles[0].c===k);
      pjEdit='new';
    }
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__metodo.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('los tres métodos de creación: paso a paso, constructor rápido y prefabricados',{manual:true,skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-metodo-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__metodo.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=25,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
