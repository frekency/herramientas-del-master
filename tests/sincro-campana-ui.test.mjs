// Permisos y cambios propuestos en la hoja de personaje, en el navegador: el jugador propone, el máster acepta y los bloqueos se respetan.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,ACCESO_JS} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)
import {testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const STORE={'camp-config-v1':{permisos:{pg:'libre'}},'camp-grupos-v1':[{id:'ga1',n:'Jugadores',tipo:'jugadores',miembros:[]}],'camp-notes-v1':{v:1,items:[{id:'s1',tipo:'sesion',nombre:'La cripta',campos:{estado:'planeada'}}]},'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}]}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const body=()=>document.getElementById('pj-body'),F=()=>PJC.find(x=>x.id==='c1');
  const rol=async v=>{const s=document.getElementById('pj-rol');s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);};
  const click=async sel=>{const b=document.querySelector(sel);if(!b)throw new Error('no hay '+sel);b.click();await wait(150);};
  const typeIn=async(sel,v)=>{const i=document.querySelector(sel);if(!i)throw new Error('no hay '+sel);i.value=v;i.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);};
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));   // el acceso obligatorio se abre al arrancar la cuenta: se espera y se cierra
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=document.getElementById('intro');if(it)it.hidden=true;await wait(100);}
    scLoad();
    const snap=scSnapshot();
    ok('la campaña sube sus notas, el grupo y los permisos; las fichas ya no (van en la tabla personajes)',!!snap['nota:s1']&&!Object.keys(snap).some(k=>k.startsWith('fch:'))&&Object.keys(snap).some(k=>k.startsWith('grp:'))&&!!snap['cfg:permisos']);
    // las notas del máster de una ficha siguen viajando por la campaña, aparte («dmn:», solo máster)
    PJC[0].dm=[{id:'d1',t:1,tipo:'nota',txt:'Lleva el anillo'}];
    ok('las notas del máster de la ficha van en «dmn:» y la ficha no va',!!scSnapshot()['dmn:c1']&&scSnapshot()['dmn:c1'].dm.length===1&&!scSnapshot()['fch:c1']);
    PJC[0].dm=[];
    // llegan de otro dispositivo: un grupo y los permisos
    let l=Sincro.editar(SC.l,'grp:gx1',{id:'gx1',n:'Rivales',tipo:'rivales',miembros:[]},1).l;
    l=Sincro.editar(l,'cfg:permisos',{permisos:{inventario:'libre'}},1).l;
    SC.l=l;scApply({bajados:['grp:gx1','cfg:permisos'],borrados:[]});
    ok('el grupo que llega se guarda',GRP.some(g=>g.id==='gx1')&&JSON.parse(Store.get(GKEY)).some(g=>g.id==='gx1'));
    ok('los permisos que llegan se guardan',JSON.parse(Store.get(PJCFG)).permisos.inventario==='libre');
    // borrados en el otro dispositivo
    scApply({bajados:[],borrados:['grp:gx1']});
    ok('lo borrado en otro dispositivo desaparece aquí',!GRP.some(g=>g.id==='gx1'));
    // la biblioteca de fichas ya no va en datos_usuario: tabla personajes (js/personajes/personajes-sync.js)
    ok('los personajes ya no viajan con los datos de la cuenta (datos_usuario)',!('fichas' in SYNC_KEYS));
    ok('el estado de sincronización no viaja en la copia de seguridad',!Copia.claveOk('combat-sync-v2')&&!Copia.claveOk('combat-sync-v1')&&!Copia.claveOk('pj-sync-v1'));
    // B7: un jugador en una campaña cerrada (one-shot terminado) solo baja: no intenta escribir (ni 42501 ni «Hay un cambio que la cuenta no te deja guardar»)
    {const RID='11111111-1111-4111-8111-111111111111',esc=[],est={tipo:'oneshot',estado:'cerrada'};
     const qb=t=>{const q={op:'select',select(){return q;},eq(){return q;},not(){return q;},gt(){return q;},order(){return q;},limit(){return q;},
       insert(v){esc.push(t+':insert:'+v.clave);q.op='insert';return q;},update(){esc.push(t+':update');q.op='update';return q;},
       single(){return Promise.resolve({data:{version:1},error:null});},maybeSingle(){return Promise.resolve({data:t==='campanas'?{...est}:null,error:null});},
       then(a,b){return Promise.resolve(q.op==='update'?{data:[{version:2}],error:null}:{data:[],error:null}).then(a,b);}};return q;};
     SB={from:qb,rpc:async()=>({error:null})};SB_USER={id:'u1'};
     const C=Store.campaigns;C.setRemote('local',RID);C.setRol('local','jugador');C.setInfo('local',{tipo:'oneshot',estado:'cerrada'});
     SC.veto.clear();SC.avisoVeto=false;SC.busy=false;
     /* un jugador solo sube su diario (dia:): lo demás ya no se intenta (noEscribe). Para que haya algo que subir al reabrirse, su ficha tiene una entrada */
     PJC[0].dueno='u1';diaPon('c1',{cap:[{id:'e1',t:'Entrada',f:'2026-11-01',tp:'nota',b:[{id:'be1',tipo:'texto',x:'Hoy hemos bajado a la cripta'}]}]});
     await scRun(false);
     ok('jugador en un one-shot terminado: no se escribe nada en la cuenta',campSoloLectura()&&!esc.length&&!SC.veto.size&&!SC.avisoVeto&&/Solo lectura/.test(SC.msg));
     est.estado='abierta';await scRun(false);
     ok('si el máster lo reabre, se entera en la siguiente pasada y vuelve a subir',!C.cerrada()&&!campSoloLectura()&&esc.includes('datos_campana:insert:dia:c1')&&!esc.some(x=>/^datos_campana:insert:(nota|grp|cfg|pub|enc|pj):/.test(x)));
     C.setRol('local','master');SB=null;SB_USER=null;}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__sincro.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('sincronización: grupos, permisos y notas del máster de la campaña (las fichas van aparte)',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-sc-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__sincro.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=9,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
