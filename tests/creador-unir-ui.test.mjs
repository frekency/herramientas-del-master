// B4: crear un personaje y unirlo a la campaña activa sin copia; el máster lo asigna a un jugador con cuenta (dueño = su uid);
// el jugador crea los suyos con su propio dueño y en el Grupo solo ve de sus compañeros nombre, retrato, clase y PG.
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

const car={fue:8,des:14,con:14,int:16,sab:10,car:10};
const STORE={
  'combat-party-v1':[{id:'p1',n:'Ana',hp:10,cur:10},{id:'p2',n:'Bea',hp:10,cur:10},{id:'p3',n:'Cai',hp:10,cur:10},{id:'p4',n:'Dan',hp:10,cur:10}],
  'camp-fichas-v1':[{v:1,id:'c9',nombre:'Vieja de Dan',origen:'campana',campana:'local',car,niveles:[{c:'mago',hp:6}]}],
};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const q=s=>document.querySelector(s);
  try{
    await wait(1500);
    ${MANUAL_JS}
    if(!pjCargado)pjLoad();
    for(let i=0;i<40&&!SPELL_LIST.length;i++)await wait(250);
    Store.campaigns.rename(Store.campaigns.BASE,'Strahd');
    // el grupo: Ana y Bea con cuenta (uid), Cai sin cuenta y Dan con cuenta y un personaje asignado a la antigua (pj)
    GRP=Grupos.normLista([{id:'g-jugadores',n:'Jugadores',tipo:'jugadores',miembros:[{id:'ma',k:'jugador',ref:'p1',n:'Ana',usuario:'ana',uid:'u-ana'},
      {id:'mb',k:'jugador',ref:'p2',n:'Bea',usuario:'bea',uid:'u-bea'},{id:'mc',k:'jugador',ref:'p3',n:'Cai'},{id:'md',k:'jugador',ref:'p4',n:'Dan',usuario:'dan',uid:'u-dan',pj:'c9'}]}]);grpSave();
    grpSync();
    ok('migración: el pj antiguo de un miembro con cuenta pasa a dueño de la ficha',PJC.find(x=>x.id==='c9').dueno==='u-dan'&&GRP[0].miembros.find(m=>m.id==='md').pj===''&&pjDeMiembro(GRP[0].miembros.find(m=>m.id==='md')).id==='c9');
    const nueva=async(donde,para)=>{const ids0=new Set(pjBiblioteca().map(x=>x.id));PJW=null;pjMetodo='rapido';pjEdit='new';
      PJM.cls='guerrero';PJM.esp=compList('especies')[0].n;PJM.tf=compList('trasfondos')[0].n;PJM.donde=donde;PJM.para=para||'';pjwRapido();await wait(150);
      return pjBiblioteca().find(x=>!ids0.has(x.id));};
    // ---- el máster
    location.hash='#personajes';await wait(400);
    q('[data-act="pjnew"]').click();await wait(200);
    q('.pjmet-op[data-v="rapido"]').click();await wait(200);
    {const d=q('[data-pjm="donde"]'),p=q('[data-pjm="para"]'),ov=s=>s?[...s.options].map(o=>o.value):[];
     ok('«Dónde»: «Sin unir a la campaña» (hay jugadores a quienes asignar) o «Unir a Strahd»',!!d&&d.options.length===2&&d.options[0].textContent==='Sin unir a la campaña'&&d.options[1].value==='campana'&&d.options[1].textContent==='Unir a Strahd');
     ok('«Asignar a» (máster): los jugadores del grupo con cuenta, no los que no la tienen',!!p&&ov(p).includes('u-ana')&&ov(p).includes('u-bea')&&ov(p).includes('u-dan')&&ov(p).includes('')&&ov(p).length===4);
     d.value='libre';d.dispatchEvent(new Event('change',{bubbles:true}));await wait(60);
     ok('«Asignar a» sirve también sin unir a la campaña (la cuenta nueva de un jugador no está en ninguna)',!p.disabled);
     d.value='campana';d.dispatchEvent(new Event('change',{bubbles:true}));await wait(60);
     ok('y al elegir unir sigue disponible',!p.disabled);}
    const f1=await nueva('campana','');
    ok('crear + unir: la ficha queda unida a la campaña activa, con su id y sin copia',!!f1&&f1.origen==='campana'&&f1.campana===Store.campaigns.active()&&PJC.some(x=>x.id===f1.id)&&!PJ.some(x=>x.id===f1.id)&&pjBiblioteca().filter(x=>x.id===f1.id).length===1);
    ok('sin asignar no tiene dueño',f1.dueno==='');
    const f2=await nueva('campana','u-bea');
    ok('el máster la asigna a Bea: dueño = su uid y se une',!!f2&&f2.dueno==='u-bea'&&PJC.some(x=>x.id===f2.id));
    ok('el grupo lo deduce del dueño: Bea lleva el nuevo personaje',pjDeMiembro(GRP.flatMap(g=>g.miembros).find(m=>m.id==='mb')).id===f2.id&&Grupos.dueno(GRP,f2).m.id==='mb');
    const f3=await nueva('libre','u-bea');
    ok('sin unir a la campaña y asignado a Bea: libre, en la biblioteca del máster y con Bea de dueña (no está en la campaña ni hace falta)',!!f3&&f3.origen==='libre'&&PJ.some(x=>x.id===f3.id)&&f3.dueno==='u-bea');
    {const f=()=>PJ.find(x=>x.id===f3.id);
     ok('«Entregar a…» en la hoja de un personaje libre del máster, con Bea marcada',pjEntregarHTML(f()).includes('data-act="pjentregar"')&&/<option value="u-bea" selected/.test(pjEntregarHTML(f())));
     ok('entregar a otra jugadora cambia el dueño sin unirlo a la campaña',pjEntregar(f3.id,'u-ana')===true&&f().dueno==='u-ana'&&f().origen==='libre');
     ok('«Nadie (para mí)» se lo devuelve al máster',pjEntregar(f3.id,'')===true&&f().dueno==='');
     ok('no se entrega a una cuenta que no es suya, ni se ofrece en un personaje unido',pjEntregar(f3.id,'u-desconocido')===false&&f().dueno===''&&!pjEntregarHTML(PJC.find(x=>x.id===f1.id)).includes('pjentregar'));}
    // ---- el jugador (Ana, viendo la app como ella)
    Store.campaigns.verComo({m:'ma',n:'Ana',pj:''});
    ok('el jugador no ve «Asignar a»',!pjDondeCampos('pjm','campana','','x').includes('data-pjm="para"')&&pjDondeCampos('pjm','campana','','x').includes('Unir a Strahd'));
    const f4=await nueva('campana','u-bea');
    ok('el jugador crea el suyo: dueño = su propia cuenta (no el elegido) y unido a la campaña',!!f4&&f4.dueno==='u-ana'&&f4.origen==='campana'&&PJC.some(x=>x.id===f4.id));
    {const i=PJC.findIndex(x=>x.id===f2.id);PJC[i]={...PJC[i],hp:3,inventario:[...PJC[i].inventario,{id:'iz',n:'Gema secreta de Bea',q:1}]};}
    location.hash='#jugadores';await wait(400);renderParty();await wait(100);
    {const b=q('#grp-body [data-grpm="mb"]'),a=q('#grp-body [data-grpm="ma"]'),c=q('#grp-body [data-grpm="mc"]'),fb=PJC.find(x=>x.id===f2.id);
     ok('compañero: nombre, retrato, clase y PG actuales / máximos',!!b&&b.classList.contains('grpcomp')&&b.textContent.includes(fb.nombre)&&!!b.querySelector('.grpret')&&b.textContent.includes(pjCls(fb))&&b.querySelector('.hptext').textContent.replace(/\\s+/g,' ').includes('3 / '+Ficha.hpMax(fb)+' PG'));
     ok('compañero: sin enlace a su ficha, sin CA, sin inventario ni jugador',!b.querySelector('a[href]')&&!b.querySelector('.shield')&&!b.textContent.includes('Gema secreta')&&!b.textContent.includes('Jugador'));
     ok('su propia tarjeta va completa: CA y enlace a su ficha',!!a&&a.classList.contains('grpyo')&&!!a.querySelector('a[href="#personajes/'+f4.id+'"]')&&!!a.querySelector('.shield'));
     ok('un compañero sin personaje sale como tal',!!c&&c.textContent.includes('Aún sin personaje'));
     ok('ni selector de personaje ni herramientas del máster',!q('#grp-body [data-grppj]')&&!q('#grp-body [data-act="grpmuere"]')&&!q('#grp-body [data-act="pcdel"]'));}
    Store.campaigns.verComo(null);
    // ---- con sesión: la tarjeta propia se reconoce por el uid de la cuenta
    {const mm=id=>GRP.flatMap(g=>g.miembros).find(m=>m.id===id);SB_USER={id:'u-bea'};
     ok('con cuenta, «mía» es la del uid de la sesión',grpEsMio(mm('mb'))&&!grpEsMio(mm('ma'))&&!grpEsMio(mm('mc')));SB_USER=null;}
    // ---- el máster lo ve todo
    renderParty();await wait(100);
    ok('el máster ve los selectores y la ficha que lleva cada uno',!!q('#grp-body [data-grppj="mb"]')&&q('#grp-body [data-grppj="mb"]').value===f2.id&&!!q('#grp-body a[href="#personajes/'+f2.id+'"]'));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__creador-unir.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('crear y unir a la campaña sin copia, el máster asigna dueño y el jugador ve a sus compañeros reducidos',{manual:true,skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-unir-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__creador-unir.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=19,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
