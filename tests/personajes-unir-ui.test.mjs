// Tanda B3: un personaje se UNE a una campaña (o a un one-shot) SIN COPIARSE y solo puede estar en una a la vez. Una sola biblioteca de fichas
// (fichas-v1) que se reparte al cargar en libres (PJ), unidas a la campaña activa (PJC) y unidas a otras (PJX); la lista antigua de la campaña
// (camp-fichas-v1) se sigue leyendo y entra en la biblioteca sin perderse. Flujo: unir a esta campaña desde la hoja, no se puede unir a otra
// mientras tanto, quitar lo devuelve a «Mis personajes», unir a otra campaña desde el desplegable y la lista enseña el nombre de su campaña.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,testNav,ACCESO_JS} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const car={fue:8,des:14,con:14,int:16,sab:10,car:10};
const STORE={
  'combat-campaigns-v1':{v:1,active:'local',defRev:1,list:[{id:'local',nombre:'La maldición de Strahd',creado:1,sinNombre:false},{id:'cotra',nombre:'Mina perdida de Phandelver',creado:2}]},
  'fichas-v1':[
    {v:1,id:'b1',nombre:'Thorin Escudo de Roble',origen:'libre',especie:'Enano',car,niveles:[{c:'guerrero',hp:10},{c:'guerrero',hp:8}],hp:12},
    {v:1,id:'b2',nombre:'Sylvara Hojaluna',origen:'libre',especie:'Elfa',car,niveles:[{c:'druida',hp:8}]}],
  'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra Velamar',origen:'campana',campana:'local',especie:'Elfa',car,niveles:[{c:'mago',hp:6}]}],   // formato antiguo
};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
// Dentro del guion no hay barras invertidas ni plantillas: se lanza igual desde un guion suelto.
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)],go=async h=>{location.hash=h;await wait(700);};
  const lib=()=>JSON.parse(Store.root.get('fichas-v1')||'[]'),camp=()=>JSON.parse(Store.get('camp-fichas-v1')||'[]'),otra=()=>JSON.parse(Store.campaigns.readIn('cotra','camp-fichas-v1')||'[]');
  const veces=id=>[...PJ,...PJC,...PJX].filter(f=>f.id===id).length,enLib=id=>lib().filter(f=>f.id===id);
  const pulsa=async(sel,ms)=>{const b=q(sel);if(!b)throw new Error('no hay '+sel);if(b.hasAttribute('data-confirm'))b.dataset.armed='1';b.click();await wait(ms||500);};   // armado: sin la ventanita de «¿Seguro?»
  try{
    await wait(1200);${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=document.getElementById('intro');if(it)it.hidden=true;await wait(100);}
    PREFS.efectos=false;
    if(!pjCargado)pjLoad();
    // ---- formato antiguo y reparto
    ok('el formato antiguo se lee: Lyra (camp-fichas-v1) en la campaña activa; Thorin y Sylvara libres; ninguna en otras campañas',PJC.map(f=>f.id).join()==='c1'&&PJ.map(f=>f.id).join()==='b1,b2'&&PJX.length===0);
    ok('y entra en la biblioteca única como unida a la campaña, sin perderse de su lista',enLib('c1').length===1&&enLib('c1')[0].origen==='campana'&&enLib('c1')[0].campana==='local'&&camp().some(f=>f.id==='c1'));
    // ---- unir a esta campaña: mueve sin duplicar
    await go('#personajes/b1');
    ok('la hoja libre ofrece «Unir a esta campaña» y «Unir a…» con las campañas por su nombre, sin «copia»',!!q('[data-act="pjunir"]')&&!!q('#pjunir-c')&&[...q('#pjunir-c').options].some(o=>o.value==='cotra'&&o.textContent==='Mina perdida de Phandelver')&&!document.getElementById('pj-body').textContent.includes('(copia)')&&!q('[data-act="pjquitar"]'));
    const hp0=PJ.find(f=>f.id==='b1').hp;
    await pulsa('[data-act="pjunir"]');
    ok('unir mueve sin duplicar: el mismo id, una sola vez y en la campaña activa',veces('b1')===1&&PJC.some(f=>f.id==='b1')&&!PJ.some(f=>f.id==='b1')&&PJC.find(f=>f.id==='b1').hp===hp0&&PJC.find(f=>f.id==='b1').base==='');
    ok('se guarda una sola vez en la biblioteca, unida a esta campaña, y en la lista de la campaña',enLib('b1').length===1&&enLib('b1')[0].origen==='campana'&&enLib('b1')[0].campana==='local'&&camp().some(f=>f.id==='b1'));
    ok('la hoja sigue abierta y ahora ofrece «Quitar de la campaña», con confirmación',location.hash==='#personajes/b1'&&!!q('[data-act="pjquitar"][data-confirm]')&&!q('[data-act="pjunir"]')&&!q('[data-act="pjunirsel"]'));
    // ---- no se puede unir a dos campañas
    const n0=PJC.length,dos=pjUnir('b1','cotra');await wait(200);
    ok('no se puede unir a otra campaña mientras está en esta (otra_campana)',dos===false&&PJC.length===n0&&PJC.find(f=>f.id==='b1').campana==='local'&&!otra().some(f=>f.id==='b1')&&PJERR.otra_campana.includes('otra campaña'));
    // ---- quitar: vuelve a «Mis personajes»
    await pulsa('[data-act="pjquitar"]');
    ok('quitar la devuelve a «Mis personajes» como libre, con su id y su progreso',veces('b1')===1&&PJ.some(f=>f.id==='b1'&&f.origen==='libre'&&f.campana===''&&f.hp===hp0)&&!PJC.some(f=>f.id==='b1'));
    ok('y sale de la lista de la campaña; en la biblioteca sigue una sola vez, libre',!camp().some(f=>f.id==='b1')&&enLib('b1').length===1&&enLib('b1')[0].origen==='libre');
    // ---- unir a otra campaña desde el desplegable
    await go('#personajes/b2');
    q('#pjunir-c').value='cotra';await pulsa('[data-act="pjunirsel"]',700);
    ok('«Unir a…» la une a la campaña elegida: sale de los libres y queda en otra campaña (PJX)',veces('b2')===1&&PJX.some(f=>f.id==='b2'&&f.campana==='cotra')&&!PJ.some(f=>f.id==='b2')&&!PJC.some(f=>f.id==='b2'));
    ok('entra en la lista de fichas de esa campaña y en la biblioteca una sola vez',otra().some(f=>f.id==='b2')&&enLib('b2').length===1&&enLib('b2')[0].campana==='cotra');
    ok('se vuelve a la lista de Personajes',location.hash==='#personajes'&&!!q('#pj-body .pl-libro'));
    // ---- la lista enseña la campaña de cada uno
    await go('#personajes');
    {const sec=qa('.pl-sec').find(s=>s.textContent.includes('Mis personajes')),li=sec&&sec.querySelector('a.pl-fila[href="#personajes/b2"]')?.closest('li'),chip=li&&li.querySelector('.pjcopias .pjchip');
     ok('«Mis personajes»: Sylvara con el NOMBRE de su campaña, que lleva a ella',!!chip&&chip.textContent.includes('Mina perdida de Phandelver')&&chip.dataset.act==='pjircamp'&&chip.dataset.camp==='cotra');
     ok('Thorin, libre, sin etiqueta de campaña',!!sec&&!!sec.querySelector('a.pl-fila[href="#personajes/b1"]')&&!sec.querySelector('a.pl-fila[href="#personajes/b1"]').closest('li').querySelector('.pjcopias'));}
    ok('«En esta campaña» lleva a Lyra y el nombre de la campaña activa',qa('.pl-sec')[0].textContent.includes('La maldición de Strahd')&&!!qa('.pl-sec')[0].querySelector('a.pl-fila[href="#personajes/c1"]'));
    ok('sin copias ni versiones base en la lista',!document.getElementById('pj-body').textContent.includes('Versión base')&&!document.getElementById('pj-body').textContent.includes('Copias sin'));
    ok('la cuenta incluye a los de otras campañas (3)',q('#pj-count').textContent.trim()==='3');
    // ---- al volver a cargar, la biblioteca se reparte igual
    pjLoad();
    ok('al cargar de nuevo: Lyra en esta campaña, Thorin libre y Sylvara en otra',PJC.map(f=>f.id).join()==='c1'&&PJ.map(f=>f.id).join()==='b1'&&PJX.map(f=>f.id).join()==='b2');
    // ---- una campaña vaciada devuelve sus personajes a «Mis personajes»
    Store.set('camp-fichas-v1','[]');pjLoad();
    ok('si la lista de la campaña se vacía, Lyra vuelve libre con su id (no se pierde)',!PJC.length&&PJ.some(f=>f.id==='c1'&&f.origen==='libre')&&enLib('c1').length===1);
    // ---- B7: solo campañas ABIERTAS (en una cerrada, campaña o one-shot terminado, no entra nadie)
    Store.campaigns.setInfo('cotra',{tipo:'oneshot',estado:'cerrada'});
    await go('#personajes');await go('#personajes/b1');
    ok('«Unir a…» no ofrece el one-shot terminado; «Unir a esta campaña» sigue (la activa está abierta)',!!q('[data-act="pjunir"]')&&(!q('#pjunir-c')||![...q('#pjunir-c').options].some(o=>o.value==='cotra')));
    ok('y unir por código a la cerrada no se deja',pjUnir('b1','cotra')===false&&!PJX.some(f=>f.id==='b1'));
    Store.campaigns.setInfo('local',{estado:'cerrada'});
    await go('#personajes');await go('#personajes/b1');
    ok('con la activa cerrada no aparece «Unir a esta campaña» y, sin ninguna abierta, tampoco «Unir a…»',!q('[data-act="pjunir"]')&&!q('#pjunir-c')&&!q('[data-act="pjunirsel"]'));
    Store.campaigns.setInfo('cotra',{estado:'abierta'});
    await go('#personajes');await go('#personajes/b1');
    ok('al reabrir la otra, vuelve a salir en «Unir a…»',!q('[data-act="pjunir"]')&&!!q('#pjunir-c')&&[...q('#pjunir-c').options].some(o=>o.value==='cotra'));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__pjunir.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('personajes sin copia: unir, no estar en dos campañas, quitar y la campaña en la lista',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:150000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-pjunir-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1440,900','--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__pjunir.html`],{maxBuffer:64<<20,timeout:140000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=23,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
