// Notas del máster sobre cada personaje, a mano desde la sesión en juego, y que NUNCA lleguen a los jugadores:
// la ficha que se sincroniza (tabla personajes, que leen su dueño y quien la creó) va sin notas y estas viajan en «dmn:» de la campaña (solo máster).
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

const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}],hp:6,
  dm:[{id:'d0',t:1,tipo:'secreto',txt:'Es la hija del rey'}]},
  {v:1,id:'c2',nombre:'Borin',origen:'campana',campana:'local',car:{fue:16,des:10,con:14,int:8,sab:10,car:10},niveles:[{c:'guerrero',hp:10}],hp:10}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  try{
    await wait(1200);
    if(!pjCargado)pjLoad();cpLoad();cpLoaded=true;
    const it=cpNew('sesion','Sesión de prueba');it.campos.escenas=[];cpDirty=true;cpFlush();
    cpTipo='sesion';cpSel=it.id;cpTab='juego';cpRenderDet();
    const det=()=>document.querySelector('#cp-det');
    // ---- el máster
    ok('el máster ve el bloque de notas con un botón por personaje',!!det().querySelector('.juegonpj')&&det().querySelectorAll('.juegonpj [data-act=jnpj]').length===2);
    ok('el bloque avisa de que los jugadores no lo ven',det().querySelector('.juegonpj').textContent.includes('Los jugadores no lo ven'));
    det().querySelector('.juegonpj [data-act=jnpj][data-id=c1]').click();await wait(200);
    ok('al elegir a Lyra salen sus notas',det().querySelector('.juegonpj').textContent.includes('Es la hija del rey'));
    det().querySelector('#jn-x').value='Ha robado el anillo';det().querySelector('#jn-t').value='evento';
    det().querySelector('.juegonpj [data-act=jnadd]').click();await wait(200);
    const lyra=()=>PJC.find(x=>x.id==='c1');
    ok('anotar la guarda en la ficha',lyra().dm.length===2&&lyra().dm[1].txt==='Ha robado el anillo'&&lyra().dm[1].tipo==='evento');
    ok('y sale en la lista de la sesión',det().querySelector('.juegonpj').textContent.includes('Ha robado el anillo'));
    ok('es la misma nota de la pestaña Notas de la hoja',pjGet('c1').f.dm.length===2);
    det().querySelector('.juegonpj [data-act=jndel][data-n=d0]').click();await wait(200);
    ok('se puede quitar una nota',lyra().dm.length===1&&!det().querySelector('.juegonpj').textContent.includes('hija del rey'));
    // ---- lo que viaja a los jugadores
    const snap=scSnapshot();
    {const pv=pjsPaquete(lyra()).f;ok('la ficha que sube a la cuenta (personajes) no lleva las notas',!!pv&&pv.dm.length===0&&!JSON.stringify(pv).includes('anillo')&&!JSON.stringify(pv).includes('hija del rey'));}
    ok('y la campaña ya no lleva la ficha («fch:»)',!Object.keys(snap).some(k=>k.startsWith('fch:')));
    ok('las notas van en su propia clave de máster',snap['dmn:c1']&&snap['dmn:c1'].dm.length===1&&snap['dmn:c1'].dm[0].txt==='Ha robado el anillo');
    ok('un personaje sin notas no genera clave',!('dmn:c2' in snap));
    ok('la ficha local conserva sus notas (solo se quitan al subir)',lyra().dm.length===1);
    // ---- bajar la ficha de la nube sin notas no borra las del máster
    {const RID='11111111-1111-4111-8111-111111111111',otro='22222222-2222-4222-8222-222222222222';Store.campaigns.setRemote('local',RID);
     const fila={id:'c1',dueno_id:otro,creado_por:otro,campana_id:RID,estado:'activo',valor:{...pjsPaquete(lyra()).f,nombre:'Lyra Velamar'},borrado:false,version:2,actualizado:new Date().toISOString()};
     pjsAplicar({bajados:['p:c1'],borrados:[],subir:[]},{c1:fila},[],'u1');
     ok('bajar la ficha de la cuenta (sin notas) la pone al día y no pierde las notas del máster',lyra().nombre==='Lyra Velamar'&&lyra().dm.length===1);
     Store.campaigns.setRemote('local','');}
    // ---- el jugador
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');
    ok('el jugador no ve el bloque',juegoNotasPJ()==='');
    ok('el jugador no sube la clave de notas',!('dmn:c1' in scSnapshot()));
    ok('el jugador tampoco sube las notas dentro de la ficha',pjsPaquete(lyra()).f.dm.length===0);
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__notasdm.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('notas del máster desde la sesión en juego: se anotan allí y no viajan a los jugadores',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-notasdm-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__notasdm.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=13,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
