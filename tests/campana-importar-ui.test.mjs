// Importar una campaña desde un .json, en el navegador: Campaña → Opciones → Importar y exportar → pegar → Revisar → Importar.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,testNav} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const click=async sel=>{const b=document.querySelector(sel);if(!b)throw new Error('no hay '+sel);b.click();await wait(200);};
  try{
    await wait(1200);
    const F={formato:'hdm-campana',version:1,campana:{nombre:'Prueba'},jugadores:[{nombre:'Ana',clase:'Barda 3',ca:14,pg:20}],
      criaturas:[{n:'Bicho propio',hp:9,ac:12,in:1,ab:[10,10,10,10,10,10],a:[]}],objetos:[{n:'Libro escrito',k:'libro',pag:[{t:'Capítulo I',x:'Érase una vez'}]}],
      lugares:[{nombre:'Pueblo'},{nombre:'Taberna',campos:{padre:'Pueblo'}}],pnj:[{nombre:'Bruno',campos:{lugar:'Taberna',secreto:'Es espía',publico:'El tabernero',relaciones:[{t:'amigo de',con:'Ana',p:true}]}}],
      sesiones:[{nombre:'Sesión 1',estado:'jugada',pnj:['Bruno'],escenas:[{titulo:'Pelea',tipo:'combate',lugar:'Taberna',encuentros:['Emboscada']}]}],
      reglas:[{n:'Regla de casa',cat:'Combate',d:'Algo'}],tablas:[{n:'Rumores',formato:'',modo:'columna',columnas:{Rumor:['a','b']}}],
      encuentros:[{nombre:'Emboscada',criaturas:[{nombre:'Bicho propio',cantidad:2}]}],grupos:[{nombre:'Jugadores',tipo:'jugadores',miembros:[{tipo:'jugador',nombre:'Ana'}]}]};
    const importa=async t=>{await click('[data-act="cioabre"]');document.getElementById('cio-txt').value=t;await click('#sesmodal [data-act="ciorevisa"]');await wait(200);};
    Store.campaigns.create('Prueba');
    location.hash='#campana/opciones';await wait(600);
    {const b=document.querySelector('[data-act="cioabre"]');if(!b){const k=[...document.querySelectorAll('#view-campana button,#view-campana a')].find(x=>/Importar y exportar/.test(x.textContent));if(k){k.click();await wait(300);}}}
    ok('Opciones ofrece importar y exportar',!!document.querySelector('[data-act="cioabre"]')&&!!document.querySelector('[data-act="cioexporta"]'));
    await importa('{mal');
    ok('un archivo roto se explica y no deja importar',/No se puede importar/.test(document.getElementById('cio-res').textContent)&&!document.querySelector('#sesmodal [data-act="cioimporta"]'));
    await click('#sesmodal [data-act="sesclose"]');const antes=CP.length;await importa(JSON.stringify(F));
    ok('revisar enseña lo que entraría sin guardar nada',/1 PNJ/.test(document.getElementById('cio-res').textContent)&&CP.length===antes);
    await click('#sesmodal [data-act="cioimporta"]');await wait(500);
    const ses=CP.find(i=>i.nombre==='Sesión 1'),pj=PARTY.find(p=>p.n==='Ana');
    ok('entran la sesión, los lugares y el PNJ',!!ses&&CP.filter(i=>i.tipo==='lugar').length===2&&!!CP.find(i=>i.nombre==='Bruno'));
    ok('la escena enlaza su encuentro y la sesión su PNJ',PRESETS.length===1&&ses.campos.escenas[0].enc[0]===PRESETS[0].id&&ses.campos.pnj[0]===CP.find(i=>i.nombre==='Bruno').id);
    ok('el PNJ queda solo para el máster',CP.find(i=>i.nombre==='Bruno').visibilidad==='dm');
    ok('entran el jugador y su grupo',!!pj&&GRP.some(g=>g.miembros.some(m=>m.k==='jugador'&&m.ref===pj.id)));
    const md=campMod();
    ok('la criatura y el libro entran en el módulo de la campaña, no en lo mío',!!md&&md.criaturas.some(m=>m.n==='Bicho propio')&&md.objetos.some(o=>o.n==='Libro escrito'&&o.pag&&o.pag[0].x==='Érase una vez')&&!MY.length&&!myMod(false));
    ok('el encuentro usa la ficha del módulo',PRESETS[0].items[0].tpl==='mod:'+md.id+':'+md.criaturas[0].cid&&!!tpl(PRESETS[0].items[0].tpl));
    ok('las reglas y las tablas también',!!compFind('reglas','Regla de casa')&&hbOn('Regla de casa')&&campTablas().some(t=>t.n==='Rumores'));
    // crear y editar con la campaña abierta va a su módulo
    await click('#sesmodal [data-act="sesclose"]');openItem('objetos',null,'new');
    ok('«Guardar en» propone la campaña',document.getElementById('it-dest').value==='camp');
    document.getElementById('it-n').value='Moneda rara';document.getElementById('itform').requestSubmit();await wait(300);
    ok('el objeto nuevo está en el módulo',campMod().objetos.some(o=>o.n==='Moneda rara'));
    openEditor(tpl(PRESETS[0].items[0].tpl));document.getElementById('ed-n').value='Bicho rebautizado';document.getElementById('editform').requestSubmit();await wait(300);
    ok('editar una criatura del módulo no hace copia ni rompe el encuentro',campMod().criaturas.length===1&&!MY.length&&tpl(PRESETS[0].items[0].tpl).n==='Bicho rebautizado');
    openEditor(null);document.getElementById('ed-n').value='Bicho mío';document.getElementById('ed-dest').value='mio';document.getElementById('editform').requestSubmit();await wait(300);
    ok('«Mi bestiario» sigue disponible',MY.length===1&&campMod().criaturas.length===1);
    const cfg=Store.get('camp-config-v1');Store.set('camp-config-v1','{}');refreshMods();
    ok('sin su campaña, el módulo no se usa',!MODCR.some(c=>c.n==='Bicho rebautizado')&&!compFind('objetos','Moneda rara'));
    Store.set('camp-config-v1',cfg);refreshMods();
    location.hash='#mesa-master/modulos';await wait(600);
    ok('Módulos enseña el de la campaña arriba',!!document.querySelector('#md-esta [data-act="cioexporta"]')&&/2 objetos/.test(document.getElementById('md-esta').textContent));
    const n0=campMod().objetos.length;importModule(JSON.stringify(F),'campana.json');await wait(300);
    ok('cargar una campaña como módulo abre su vista previa',!!document.querySelector('#sesmodal #cio-res')&&/existían/.test(document.getElementById('cio-res').textContent)&&campMod().objetos.length===n0);
    await click('#sesmodal [data-act="sesclose"]');const n=CP.length;await importa(JSON.stringify(F));await click('#sesmodal [data-act="cioimporta"]');await wait(300);
    ok('importar dos veces no duplica nada',CP.length===n&&PRESETS.length===1&&PARTY.filter(p=>p.n==='Ana').length===1);
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__campana.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('importar una campaña desde un .json',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-cio-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__campana.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=18,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
