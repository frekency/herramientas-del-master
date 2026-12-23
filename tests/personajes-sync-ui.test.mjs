// Tanda B5: los personajes se sincronizan con la tabla «personajes» (supabase/personajes.sql) y no por la campaña («fch:»). Con un Supabase
// simulado que guarda las filas (versión, actualizado, dueño, campaña): sube un personaje nuevo, lo une a una campaña y lo quita (campana_id),
// baja cambios del servidor y personajes de otros (el máster ve los de su campaña) a su lista, una ficha unida a una campaña que no está en el
// dispositivo, un rechazo de permisos (42501) o un alta que choca dos veces sin entrar en bucle, un jugador en una campaña cerrada que solo baja,
// y los compañeros reducidos (personajes_companeros) en el Grupo del jugador, aparte de la biblioteca de fichas.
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

const YO='99999999-9999-4999-8999-999999999999',OTRO='22222222-2222-4222-8222-222222222222';
const RID='11111111-1111-4111-8111-111111111111',RID2='33333333-3333-4333-8333-333333333333',RID3='44444444-4444-4444-8444-444444444444',RID9='55555555-5555-4555-8555-555555555555';
const car={fue:8,des:14,con:14,int:16,sab:10,car:10};
const Z1={v:1,id:'z1',nombre:'Zed',origen:'campana',campana:'ccerr',campanaR:RID3,dueno:YO,car,niveles:[{c:'picaro',hp:8}]};
const STORE={
  // activa: una campaña en la que juego (abierta); otra en la que soy máster; un one-shot cerrado en el que jugaba
  'combat-campaigns-v1':{v:1,active:'cjug',defRev:1,list:[
    {id:'local',nombre:'',creado:1,sinNombre:true},
    {id:'cjug',nombre:'Mina perdida',creado:2,remoto:RID2,rol:'jugador',tipo:'campana',estado:'abierta'},
    {id:'cmas',nombre:'La maldición de Strahd',creado:3,remoto:RID,tipo:'campana',estado:'abierta'},
    {id:'ccerr',nombre:'Cripta olvidada',creado:4,remoto:RID3,rol:'jugador',tipo:'oneshot',estado:'cerrada'}]},
  'fichas-v1':[{v:1,id:'b1',nombre:'Thorin',origen:'libre',especie:'Enano',car,niveles:[{c:'guerrero',hp:10}]},Z1],
  'camp:cjug:camp-fichas-v1':[{v:1,id:'m1',nombre:'Mira',origen:'campana',campana:'cjug',campanaR:RID2,dueno:YO,car,niveles:[{c:'clerigo',hp:8}]}],
  'camp:cjug:combat-party-v1':[{id:'p1',n:'Otro',hp:10,cur:10},{id:'p2',n:'Yo',hp:10,cur:10}],
  'camp:cjug:camp-grupos-v1':[{id:'gj',n:'Jugadores',tipo:'jugadores',miembros:[{id:'mo',k:'jugador',ref:'p1',n:'Otro',uid:OTRO},{id:'my',k:'jugador',ref:'p2',n:'Yo',uid:YO}]}],
};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
// Dentro del guion no hay barras invertidas ni plantillas: se lanza igual desde un guion suelto.
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const q=s=>document.querySelector(s);
  const YO='${YO}',OTRO='${OTRO}',RID='${RID}',RID2='${RID2}',RID3='${RID3}',RID9='${RID9}',car=${JSON.stringify(car)},Z1=${JSON.stringify(Z1)};
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));   // el acceso obligatorio se abre al arrancar la cuenta: se espera y se cierra
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=document.getElementById('intro');if(it)it.hidden=true;await wait(100);}
    if(!pjCargado)pjLoad();
    // ---- la cuenta simulada: la tabla personajes con sus versiones, la vista de compañeros y lo demás vacío
    const S={rows:{},comp:[],log:[],rechazo:null,reloj:Date.parse('2026-12-01T10:00:00Z')};
    const ahora=()=>new Date(S.reloj+=1000).toISOString();
    const fila=(id,o)=>{S.rows[id]={id,dueno_id:YO,creado_por:YO,campana_id:null,estado:'activo',valor:null,borrado:false,version:1,actualizado:ahora(),...o};return S.rows[id];};
    const copia=v=>JSON.parse(JSON.stringify(v));
    const qb=t=>{const q={op:'select',f:{},vals:null,gtv:null,
      select(){return q;},eq(k,v){q.f[k]=v;return q;},neq(){return q;},not(){return q;},in(){return q;},gt(k,v){q.gtv=v;return q;},order(){return q;},limit(){return q;},range(){return q;},
      insert(v){q.op='insert';q.vals=v;return q;},update(v){q.op='update';q.vals=v;return q;},upsert(){q.op='upsert';return q;},delete(){q.op='delete';return q;},
      maybeSingle(){return Promise.resolve({data:null,error:null});},
      single(){return Promise.resolve(q.run());},
      then(a,b){return Promise.resolve(q.run()).then(a,b);},
      run(){
        if(t==='personajes_companeros')return {data:copia(S.comp),error:null};
        if(t!=='personajes')return q.op==='update'?{data:[{version:2}],error:null}:q.op==='insert'?{data:{version:1},error:null}:{data:[],error:null};
        if(q.op==='select'){const l=Object.values(S.rows).filter(r=>!r.oculto&&(!q.gtv||r.actualizado>q.gtv)).sort((x,y)=>x.actualizado<y.actualizado?-1:1);
          return {data:copia(l).map(r=>{delete r.oculto;return r;}),error:null};}
        S.log.push({op:q.op,id:q.op==='insert'?q.vals.id:q.f.id,v:copia(q.vals),base:q.f.version});
        if(S.rechazo==='42501')return {data:null,error:{code:'42501',message:'new row violates row-level security policy for table personajes'}};
        if(q.op==='insert'){const v=q.vals;if(S.rows[v.id])return {data:null,error:{code:'23505',message:'duplicate key value violates unique constraint'}};
          fila(v.id,{...copia(v),creado_por:YO,version:1});return {data:{version:1},error:null};}
        if(q.op==='update'){const r=S.rows[q.f.id];if(!r||r.oculto||r.version!==q.f.version)return {data:[],error:null,count:0};
          const v=q.vals;if(r.campana_id&&v.campana_id&&v.campana_id!==r.campana_id)return {data:null,error:{code:'P0001',message:'El personaje ya está en otra campaña'}};
          Object.assign(r,copia(v));r.version++;r.actualizado=ahora();return {data:[{version:r.version}],error:null,count:1};}
        return {data:[],error:null};}};return q;};
    SB={from:qb,rpc:async()=>({data:null,error:null}),functions:{invoke:async()=>({data:null,error:null})},auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange(){},signOut:async()=>({})}};
    SB_USER={id:YO};SB_DM=true;
    const libre=async()=>{for(let i=0;i<80&&(PJS.busy||SC.busy);i++)await wait(100);};
    const pasada=async()=>{await libre();return pjsRun(false);};
    const de=id=>S.log.filter(x=>x.id===id);
    const loc=id=>{const x=pjsBuscar(id);return x?x.f:null;};
    // en el servidor ya está el personaje del one-shot cerrado; los compañeros de la campaña en la que juego
    fila('z1',{campana_id:RID3,valor:copia({...Z1,campana:'',dueno:''})});
    S.comp=[{id:'k1',campana_id:RID2,dueno_id:OTRO,estado:'activo',valor:{secreto:'no debe llegar'},resumen:{nombre:'Kira',ret:{tok:'data:image/png;base64,AAAA',img:'https://x.invalid/a.png'},clases:{picaro:3,nada:2},nivel:3,pg:{cur:5,max:20,temp:0},inventario:['Gema']}},
      {id:'k2',campana_id:RID2,dueno_id:'66666666-6666-4666-8666-666666666666',estado:'retirado',resumen:{nombre:'Retirada',clases:{mago:1},nivel:1,pg:{cur:4,max:4,temp:0}}},
      {id:'k3',campana_id:RID,dueno_id:OTRO,estado:'activo',resumen:{nombre:'De otra campaña',clases:{},nivel:0,pg:{cur:0,max:0,temp:0}}}];

    // ---- 1. sube los personajes nuevos (alta)
    await pasada();
    {const b=S.rows.b1,m=S.rows.m1,it=PJS.l.items['p:b1'];
     ok('alta: el libre sube con su dueño (yo) y sin campaña',!!b&&b.dueno_id===YO&&b.campana_id===null&&b.valor.nombre==='Thorin'&&de('b1')[0].op==='insert');
     ok('alta: el de la campaña en la que juego sube unido a ella',!!m&&m.campana_id===RID2&&m.dueno_id===YO);
     ok('alta: la ficha sube sin el id local de la campaña ni el dueño de este dispositivo',m.valor.campana===''&&m.valor.dueno==='');
     ok('alta: confirmada en el estado de sincronización (versión 1, sin pendientes) y guardado en la raíz',!!it&&it.bv===1&&!it.dirty&&JSON.parse(Store.root.get('pj-sync-v1')).uid===YO);}
    ok('el de la campaña cerrada (jugador) no se sube',!de('z1').length);

    // ---- 2. unir a una campaña (la de máster, que no es la activa) y quitar
    await pasada();const v0=S.rows.b1.version;   // lo que quedara por subir (p. ej. recursos que pone la propia app), antes de unir
    ok('unir a Strahd (no activa): pasa a otra campaña y a su lista',pjUnir('b1','cmas')===true&&PJX.some(f=>f.id==='b1')&&JSON.parse(Store.campaigns.readIn('cmas','camp-fichas-v1')).some(f=>f.id==='b1'));
    await pasada();
    {const u=de('b1').at(-1);
     ok('unir: actualiza campana_id sobre su versión y, como máster, manda el estado',S.rows.b1.campana_id===RID&&S.rows.b1.version===v0+1&&u.op==='update'&&u.base===v0&&u.v.campana_id===RID&&u.v.estado==='activo');}
    const v1=S.rows.b1.version;
    ok('quitar: vuelve a «Mis personajes»',pjQuitar('b1')===true&&PJ.some(f=>f.id==='b1'));
    await pasada();
    {const u=de('b1').at(-1);
     ok('quitar: campana_id a null sobre su versión (sin estado: en una ficha libre no hay máster que lo mande)',S.rows.b1.campana_id===null&&S.rows.b1.version===v1+1&&u.base===v1&&u.v.campana_id===null&&!('estado' in u.v));}

    // ---- 3. baja lo que cambió en el servidor
    {const r=S.rows.b1;r.valor={...r.valor,nombre:'Thorin II'};r.version++;r.actualizado=ahora();}
    fila('n1',{dueno_id:OTRO,creado_por:OTRO,campana_id:RID,valor:{v:1,id:'n1',nombre:'Nissa',origen:'campana',car,niveles:[{c:'bardo',hp:8}]}});
    fila('x1',{campana_id:RID9,valor:{v:1,id:'x1',nombre:'Xan',origen:'libre',car,niveles:[{c:'monje',hp:8}]}});
    await pasada();
    ok('baja: el cambio de otro dispositivo llega a la ficha libre',!!loc('b1')&&loc('b1').nombre==='Thorin II'&&PJ.some(f=>f.id==='b1'));
    {const n=loc('n1'),lista=JSON.parse(Store.campaigns.readIn('cmas','camp-fichas-v1')||'[]');
     ok('baja: el personaje de un jugador unido a mi campaña llega completo, con su dueño y su campaña',!!n&&PJX.some(f=>f.id==='n1')&&n.dueno===OTRO&&n.campanaR===RID&&n.campana==='cmas'&&n.origen==='campana');
     ok('baja: y entra en la lista de fichas de esa campaña',lista.some(f=>f.id==='n1'));}
    {const x=loc('x1');
     ok('baja: unido a una campaña que no está aquí: queda con su uuid y sin campaña local',!!x&&PJX.some(f=>f.id==='x1')&&x.campanaR===RID9&&x.campana===''&&x.origen==='campana');}
    ok('baja: todo queda en la biblioteca del dispositivo',['b1','n1','x1','m1','z1'].every(id=>JSON.parse(Store.root.get('fichas-v1')).some(f=>f.id===id)));
    {const n0=S.log.length;await pasada();
     ok('lo bajado no cuenta como cambio propio: la pasada siguiente no escribe nada',S.log.length===n0);}

    // ---- 4. la cuenta rechaza un cambio (42501): se avisa una vez y no se insiste
    const avisado=()=>!!SC.avisoVeto&&Object.keys(SC.avisoVeto).length>0;   // el aviso de veto es por motivo (SC.avisoVeto[clase])
    SC.avisoVeto={};S.rechazo='42501';
    {const x=pjsBuscar('b1');x.arr[x.i]={...x.f,nombre:'Thorin III'};}
    const n42=de('b1').length;await pasada();
    ok('rechazo de permisos: un intento, queda vetado y se avisa',de('b1').length===n42+1&&PJS.veto.has('p:b1')&&SC.avisoVeto.ficha===true);
    await pasada();await pasada();
    ok('rechazo de permisos: sin bucle (no se vuelve a intentar en la sesión)',de('b1').length===n42+1&&S.rows.b1.valor.nombre==='Thorin II');
    S.rechazo=null;
    // un alta que choca con una fila que no puedo ver (23505 y no baja nada): es un rechazo por versión, no de permisos. Dos intentos en la pasada y se deja
    // para la siguiente (puede ser una carrera: no se veta); tras tres pasadas seguidas así solo se avisa («repetido», scRechazos) y se sigue intentando
    fila('b2',{dueno_id:OTRO,creado_por:OTRO,oculto:true,valor:{v:1,id:'b2',nombre:'Ajena',car,niveles:[]}});
    PJ.push(Ficha.norm({v:1,id:'b2',nombre:'Duplicada',origen:'libre',car,niveles:[{c:'mago',hp:6}]}));
    SC.avisoVeto={};
    await pasada();
    ok('alta que choca: dos intentos en la misma pasada, sin vetar (podría ser una carrera) y queda pendiente',de('b2').length===2&&de('b2').every(x=>x.op==='insert')&&!PJS.veto.has('p:b2')&&PJS.fallo===true&&!avisado());
    await pasada();await pasada();
    ok('alta que choca: tras tres pasadas seguidas se avisa una vez (motivo «repetido») y sigue sin vetarse (seis intentos en total)',de('b2').length===6&&!PJS.veto.has('p:b2')&&SC.avisoVeto.repetido===true&&!SC.avisoVeto.ficha);
    await pasada();
    ok('alta que choca: sigue intentando solo dos veces por pasada (sin bucle) y sin repetir el aviso',de('b2').length===8&&!PJS.veto.has('p:b2'));

    // ---- 5. jugador en una campaña cerrada: solo baja
    ok('el personaje del one-shot cerrado bajó a su sitio (otra campaña, dueño yo)',!!loc('z1')&&PJX.some(f=>f.id==='z1')&&loc('z1').campana==='ccerr'&&loc('z1').dueno===YO);
    {const x=pjsBuscar('z1');x.arr[x.i]={...x.f,nombre:'Zed tocado aquí'};}
    await pasada();
    ok('campaña cerrada: lo tocado aquí no se sube',!de('z1').length&&S.rows.z1.valor.nombre==='Zed');
    {const r=S.rows.z1;r.valor={...r.valor,nombre:'Zed del máster'};r.version++;r.actualizado=ahora();}
    await pasada();
    ok('campaña cerrada: lo que cambia en la cuenta sí baja',loc('z1').nombre==='Zed del máster'&&!de('z1').length&&JSON.parse(Store.campaigns.readIn('ccerr','camp-fichas-v1')||'[]').some(f=>f.id==='z1'&&f.nombre==='Zed del máster'));

    // ---- 6. compañeros: solo el resumen, aparte de la biblioteca
    {const l=pjsCompaneros();
     ok('compañeros de la campaña activa: solo los activos de esta campaña',l.length===1&&l[0].id==='k1'&&l[0].dueno_id===OTRO);
     const r=l[0].resumen;
     ok('compañeros: solo nombre, retrato, clases, nivel y PG (lo demás no se guarda)',r.nombre==='Kira'&&r.ret.tok==='data:image/png;base64,AAAA'&&r.ret.img===''&&JSON.stringify(r.clases)==='{"picaro":3}'&&r.nivel===3&&r.pg.cur===5&&r.pg.max===20&&!('valor' in l[0])&&!('inventario' in r));
     ok('compañeros: nunca en la biblioteca de fichas',!loc('k1')&&!Store.root.get('fichas-v1').includes('Kira')&&Store.root.get('pj-companeros-v1').includes('Kira')&&!Store.root.get('pj-companeros-v1').includes('no debe llegar'));}
    location.hash='#jugadores';await wait(400);renderParty();await wait(100);
    {const c=q('#grp-body [data-grpm="mo"]'),y=q('#grp-body [data-grpm="my"]');
     ok('Grupo del jugador: el compañero sale reducido (nombre, retrato, clase y PG)',!!c&&c.classList.contains('grpcomp')&&c.textContent.includes('Kira')&&c.textContent.includes('Pícaro 3')&&c.querySelector('.hptext').textContent.includes('5 / 20 PG')&&!!c.querySelector('.grpret img'));
     ok('Grupo del jugador: sin enlace a su ficha ni CA',!c.querySelector('a[href]')&&!c.querySelector('.shield'));
     ok('Grupo del jugador: su propia tarjeta, completa',!!y&&y.classList.contains('grpyo')&&!!y.querySelector('a[href="#personajes/m1"]'));}
    SB=null;SB_USER=null;
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__pjsync.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('personajes en la cuenta: subir, unir y quitar, bajar, rechazos sin bucle, campaña cerrada y compañeros reducidos',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:150000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-pjsync-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1440,900','--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__pjsync.html`],{maxBuffer:64<<20,timeout:140000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=27,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
