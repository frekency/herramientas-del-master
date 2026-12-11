// Tanda B7: one-shots y campañas cerradas en la interfaz (supabase/oneshot.sql). Con un cliente de Supabase simulado: crear un one-shot lo manda
// a la cuenta con tipo 'oneshot'; el máster lo cierra y lo reabre desde Campaña › Opciones › Estado (RPC cerrar_campana); el selector, el gestor y
// la portada enseñan «One-shot» y «Terminado»; un jugador en una campaña cerrada solo lee (aviso y nada se sube a la cuenta) y «Unir a…» solo
// ofrece campañas abiertas.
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

const RID='11111111-1111-4111-8111-111111111111',RID2='22222222-2222-4222-8222-222222222222';
const car={fue:8,des:14,con:14,int:16,sab:10,car:10};
const STORE={
  'combat-campaigns-v1':{v:1,active:'local',defRev:1,list:[
    {id:'local',nombre:'Noche en la posada',creado:1,sinNombre:false,remoto:RID,tipo:'oneshot',estado:'abierta'},
    {id:'cotra',nombre:'La maldición de Strahd',creado:2,remoto:RID2},   // guardada antes del tipo y el estado: campaña abierta
    {id:'ccerr',nombre:'Cripta olvidada',creado:3,tipo:'oneshot',estado:'cerrada'}]},
  'fichas-v1':[{v:1,id:'b1',nombre:'Thorin Escudo de Roble',origen:'libre',especie:'Enano',car,niveles:[{c:'guerrero',hp:10}]}],
  'camp-notes-v1':{v:1,items:[{id:'s1',tipo:'sesion',nombre:'La posada',campos:{estado:'planeada'}}]},
};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
// Dentro del guion no hay barras invertidas ni plantillas: se lanza igual desde un guion suelto.
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)],go=async h=>{location.hash=h;await wait(700);};
  const RID='${RID}',RID2='${RID2}',NUEVA='33333333-3333-4333-8333-333333333333';
  try{
    await wait(1200);${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=document.getElementById('intro');if(it)it.hidden=true;await wait(100);}
    PREFS.efectos=false;
    // ---- la cuenta simulada: campañas (tipo y estado), miembros, datos de la campaña y la RPC cerrar_campana
    const llam=[],est={[RID]:{tipo:'oneshot',estado:'abierta'},[RID2]:{tipo:'campana',estado:'abierta'}},rolDe={[RID]:'master',[RID2]:'master'};
    const nombres={[RID]:'Noche en la posada',[RID2]:'La maldición de Strahd'};
    const qb=t=>{const q={op:'select',id:null,
      select(){return q;},eq(k,v){if(k==='id')q.id=v;return q;},neq(){return q;},not(){return q;},gt(){return q;},in(){return q;},order(){return q;},limit(){return q;},range(){return q;},
      insert(v){llam.push({op:'insert',t,v});q.op='insert';return q;},update(v){llam.push({op:'update',t,v});q.op='update';return q;},
      upsert(){q.op='upsert';return q;},delete(){q.op='delete';return q;},
      single(){return Promise.resolve(t==='campanas'&&q.op==='insert'?{data:{id:NUEVA},error:null}:q.op==='insert'?{data:{version:1},error:null}:{data:null,error:null});},
      maybeSingle(){return Promise.resolve({data:t==='campanas'&&est[q.id]?{...est[q.id]}:null,error:null});},
      then(a,b){const r=t==='miembros_campana'?{data:Object.keys(est).map(id=>({campana_id:id,rol:rolDe[id],campanas:{nombre:nombres[id],...est[id]}})),error:null}
        :q.op==='update'?{data:[{version:2}],error:null}:{data:[],error:null,count:0};return Promise.resolve(r).then(a,b);}};return q;};
    const cuenta=()=>{SB={from:qb,rpc:async(n,a)=>{llam.push({op:'rpc',n,a});if(n==='cerrar_campana'&&est[a.cid])est[a.cid].estado=a.cerrar?'cerrada':'abierta';return {data:null,error:null};},
      functions:{invoke:async()=>({data:null,error:null})},auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange(){},signOut:async()=>({})}};SB_USER={id:'u1'};};
    cuenta();Dlg.si=async()=>true;   // la confirmación de cerrar: aceptada
    const C=Store.campaigns,escrituras=()=>llam.filter(x=>x.t==='datos_campana').length;
    // ---- tipo y estado guardados antes: las campañas sin ellos valen campaña abierta
    ok('el índice guarda tipo y estado; sin ellos, campaña abierta',C.tipo('local')==='oneshot'&&!C.cerrada('local')&&C.tipo('cotra')==='campana'&&C.estado('cotra')==='abierta'&&C.cerrada('ccerr'));
    // ---- crear un one-shot: nace abierto y va a la cuenta con su tipo
    const nid=C.create('Una noche en Phandalin',{tipo:'oneshot'});
    ok('crear un one-shot: tipo one-shot, abierto',C.tipo(nid)==='oneshot'&&C.estado(nid)==='abierta');
    cuenta();await scVincular(nid);await wait(300);
    {const ins=llam.find(x=>x.op==='insert'&&x.t==='campanas');
     ok('al subirlo a la cuenta se manda tipo «oneshot» y queda vinculado',!!ins&&ins.v.tipo==='oneshot'&&C.remote(nid)===NUEVA);}
    cuenta();const ant=C.create('Otra campaña');await scVincular(ant);await wait(300);
    ok('una campaña normal no manda tipo (sigue valiendo sin oneshot.sql)',!('tipo' in llam.filter(x=>x.op==='insert'&&x.t==='campanas')[1].v));
    C.remove(ant);
    // ---- distintivos en el selector, el gestor y la portada
    cuenta();renderCamps();await wait(400);
    {const op=v=>{const o=[...q('#camp').options].find(o=>o.value===v);return o?o.textContent:'';};
     ok('selector: «One-shot» y «Terminado» junto al nombre; una campaña abierta, solo su nombre',op('local')==='Noche en la posada · One-shot'&&op('ccerr')==='Cripta olvidada · One-shot · Terminado'&&op('cotra')==='La maldición de Strahd');
     const fila=id=>q('#camp-list [data-camp="'+id+'"]').closest('li').textContent;
     ok('gestor de campañas: los mismos distintivos como chips',/One-shot/.test(fila('ccerr'))&&/Terminado/.test(fila('ccerr'))&&!/One-shot|Terminad/.test(fila('cotra')));
     const L=catLibros(),l=id=>L.find(x=>x.id==='camp:'+id)||{};
     ok('portada: el renglón y la portada del libro lo dicen',l('local').d==='activa · One-shot'&&l('ccerr').d==='One-shot · Terminado'&&l('ccerr').sub==='One-shot · Terminado'&&l('cotra').d==='cambiar'&&l('cotra').sub==='Libro de campaña');}
    // ---- el máster lo cierra y lo reabre desde Opciones › Estado
    await go('#campana/opciones/estado');
    ok('Opciones tiene el apartado Estado con «Cerrar one-shot»',qa('#cp-items .cpit .nm').some(n=>n.textContent==='Estado')&&q('#cp-det [data-act="campcerrar"]')?.textContent==='Cerrar one-shot'&&!q('#cp-det [data-act="campreabrir"]'));
    cuenta();q('#cp-det [data-act="campcerrar"]').click();await wait(600);
    {const r=llam.filter(x=>x.op==='rpc').at(-1);
     ok('cerrar llama a cerrar_campana con la campaña de la cuenta y la deja cerrada aquí',!!r&&r.n==='cerrar_campana'&&r.a.cid===RID&&r.a.cerrar===true&&C.cerrada('local'));}
    ok('la página pasa a «Terminado» con «Reabrir»; el selector lo dice',!!q('#cp-det [data-act="campreabrir"]')&&/Terminado/.test(q('#cp-det').textContent)&&/Terminado/.test([...q('#camp').options].find(o=>o.value==='local').textContent));
    cuenta();q('#cp-det [data-act="campreabrir"]').click();await wait(600);
    {const r=llam.filter(x=>x.op==='rpc').at(-1);
     ok('reabrir: cerrar_campana con cerrar=false y vuelve a estar abierto',r.a.cerrar===false&&!C.cerrada('local')&&!!q('#cp-det [data-act="campcerrar"]'));}
    cuenta();q('#cp-det [data-act="campcerrar"]').click();await wait(600);
    ok('y se cierra otra vez para la parte del jugador',C.cerrada('local')&&est[RID].estado==='cerrada');
    // ---- el jugador: solo lectura
    rolDe[RID]='jugador';C.setRol('local','jugador');cuenta();
    // B6: el jugador (u1) entra en el one-shot con un personaje suyo unido (dueño = su cuenta); sin él solo vería el aviso para unir uno
    {if(!pjCargado)pjLoad();PJC.push(Ficha.norm({id:'cj1',nombre:'Tor',origen:'campana',campana:'local',dueno:'u1',car:{fue:14,des:12,con:14,int:8,sab:10,car:10},niveles:[{c:'guerrero',hp:10}],hp:12}));Store.set('camp-fichas-v1',JSON.stringify(PJC));}
    await go('#campana/sesion');
    ok('el jugador ve el aviso de solo lectura en la campaña',!!q('#view-campana [data-cpsolo]')&&/terminado/.test(q('#view-campana [data-cpsolo]').textContent));
    await go('#campana/opciones/estado');
    ok('y no puede cerrar ni reabrir (sin Opciones)',!q('[data-act="campreabrir"]')&&!q('[data-act="campcerrar"]'));
    {const n=llam.filter(x=>x.op==='rpc').length;cuenta();const r=await campCerrar(false);
     ok('reabrir como jugador no llama a la cuenta',r===false&&llam.filter(x=>x.op==='rpc').length===n&&C.cerrada('local'));}
    {SC.veto.clear();SC.avisoVeto=false;const n=escrituras();cuenta();
     if(!pjCargado)pjLoad();
     for(let i=0;i<30&&SC.busy;i++)await wait(100);   // la pasada automática de cada 10 s, si estaba en marcha
     await scRun(false);
     ok('la sincronización del jugador no escribe nada ni marca vetos (sin 42501 ni «Hay un cambio que la cuenta no te deja guardar»)',escrituras()===n&&!SC.veto.size&&!SC.avisoVeto&&campSoloLectura());}
    // ---- «Unir a…» solo campañas abiertas; con la activa cerrada no hay «Unir a esta campaña»
    await go('#personajes');await go('#personajes/b1');
    ok('con la activa cerrada no aparece «Unir a esta campaña»',!q('[data-act="pjunir"]'));
    ok('«Unir a…» ofrece la campaña abierta y no los one-shots cerrados',!!q('#pjunir-c')&&[...q('#pjunir-c').options].some(o=>o.value==='cotra')&&![...q('#pjunir-c').options].some(o=>o.value==='ccerr'||o.value==='local'));
    ok('unir a uno cerrado no se deja',pjUnir('b1','ccerr')===false&&PJ.some(f=>f.id==='b1'));
    // ---- reabierto en la cuenta: el jugador se entera en la siguiente sincronización y vuelve a subir
    est[RID].estado='abierta';cuenta();for(let i=0;i<30&&SC.busy;i++)await wait(100);await scRun(false);
    ok('reabierto por el máster: el jugador deja de estar en solo lectura',!C.cerrada('local')&&!campSoloLectura());
    rolDe[RID]='master';C.setRol('local','master');
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__oneshot.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('one-shots: crear, cerrar y reabrir, distintivos, jugador de solo lectura y «Unir a…» solo abiertas',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:150000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-oneshot-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1440,900','--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__oneshot.html`],{maxBuffer:64<<20,timeout:140000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=18,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
