// Manuales por campaña: qué manuales (módulos) se aplican a la campaña, guardado en su configuración.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)
import {testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  try{
    await wait(1200);
    mods().list.push({id:"mm",n:"Manual de Monstruos 2024",ab:"XMM",on:true,criaturas:[{n:"Gnomo de prueba",sz:"Small",ty:"Humanoid",cr:"1",ac:12,hp:10,ab:[8,12,10,10,10,10],sv:[-1,1,0,0,0,0],pend:true,dudas:["PG no cuadra"]},{n:"Orco sano",sz:"Medium",ty:"Humanoid",cr:"1",ac:13,hp:15,ab:[16,12,16,7,11,10],sv:[3,1,3,-2,0,0]}],objetos:[{n:"Cuerda mágica",k:"magico",d:"Una cuerda.",pend:true}]});
    saveMods();refreshMods();
    ok("hay 2 pendientes",pendAll().length===2);
    {const o=document.getElementById("rv-o");o.value="az";o.dispatchEvent(new Event("change",{bubbles:true}));await wait(200);
     const nombres=[...document.querySelectorAll("#rv-list .pendbar")].length;
     ok("elegir orden actualiza la lista sin pulsar nada y deja elegir la categoría",nombres>=1&&!!document.getElementById("rv-ty")&&document.getElementById("rv-mod").options.length>=1);
     o.value="azar";o.dispatchEvent(new Event("change",{bubbles:true}));await wait(100);}
    ok("la cabecera (la placa) avisa de los 2 pendientes y lleva a la página Revisión",!document.getElementById("nav-rv").hidden&&document.getElementById("nav-rv").parentElement===document.querySelector(".bar .nav")&&document.querySelector("#nav-rv [data-n]").textContent==="2"&&document.getElementById("nav-rv").getAttribute("href")==="#mesa-master/revision");   // tanda 5: el aviso de revisión pasa a la placa
    ok("sin menú «Más»: modo seguro y bloqueo van en Preferencias, desplegadas en la página de la cuenta",!document.getElementById("navmore")&&["safe-btn","lock-btn"].every(id=>document.getElementById(id).closest("#mm-cuenta #mm-prefs"))&&!document.getElementById("prefmodal")&&!document.querySelector("#mm-cuenta [data-act=pfopen]"));   // tanda 3b: la página «Cuenta y preferencias» del libro Mesa del máster lleva las Preferencias debajo (sin diálogo ni botón que las abra)
    PREFS.efectos=false;location.hash="#revision";await wait(800);   // #revision lleva a la página Revisión del libro Mesa del máster
    ok("#revision abre la página Revisión del libro Mesa del máster, que sale en su índice",location.hash==="#mesa-master/revision"&&!document.getElementById("mm-revision").hidden&&!!document.querySelector('#view-mesa-master .mm-ent[href="#mesa-master/revision"][aria-current="page"]'));
    ok("la sección Revisión muestra los pendientes",document.querySelectorAll("#rv-list .hbcard").length===2);
    {const i=document.querySelector("#rv-list [data-rvpg]");ok("cada pendiente tiene la página editable",!!i);
     if(i){const antes=i.dataset.n,ty=i.dataset.ty,mid=i.dataset.mid;i.value="123";i.dispatchEvent(new Event("change",{bubbles:true}));await wait(100);
       const md=mods().list.find(m=>m.id===mid),x=(md[ty]||[]).find(y=>fold(y.n)===fold(antes));ok("corregir la página se guarda en el módulo",x&&x.pg===123);}}
    ok("la ficha de criatura lleva su aviso y las dudas",!!document.querySelector("#rv-list .pendbar")&&document.body.textContent.includes("PG no cuadra"));
    document.querySelector("#rv-list [data-act=rvok][data-ty=objetos]").click();await wait(300);
    ok("marcar revisado lo quita de la lista",pendAll().length===1&&!mods().list[0].objetos[0].pend);
    ok("la lista se actualiza",document.querySelectorAll("#rv-list .hbcard").length===1);
    location.hash="#criaturas";await wait(500);
    ok("el bestiario muestra el badge del manual",document.body.textContent.includes("XMM")||document.body.textContent.includes("Manual de Monstruos 2024"));
    mods().list.push({id:"ot",n:"Otro manual",ab:"OT",on:true,criaturas:[{n:"Orco sano",sz:"Medium",ty:"Humanoid",cr:"1",ac:99,hp:99,ab:[10,10,10,10,10,10],pend:true}]});saveMods();refreshMods();
    const orcos=MODCR.filter(c=>c.n==="Orco sano");
    ok("una ficha ya revisada no la pisa otro manual",orcos.length===1&&orcos[0].hp===15&&(orcos[0]._also||[]).includes("OT"));
    ok("revisar desde la ficha de la criatura",revMark("criaturas","mm","Gnomo de prueba")&&pendAll().length===0);
  }catch(e){(window.__err=window.__err||[]).push("flujo: "+e+" "+String(e.stack).slice(0,200));}
  R.err=window.__err||[];
  const pre=document.createElement("pre");pre.id="__res";pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__revision.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('revisión de lo importado',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-rev-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__revision.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=13,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
