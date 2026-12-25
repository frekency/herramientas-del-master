// La cuenta en el navegador: entrar con el correo y el código que llega a él, dar de alta a un jugador con el suyo y las campañas de la cuenta.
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

const STORE={'camp-notes-v1':{v:1,items:[{id:'s1',tipo:'sesion',nombre:'La cripta',campos:{estado:'planeada'}}]},'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}]}]};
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
    if(window.__acObs)window.__acObs.disconnect();   // el observador del acceso cerraría también el diálogo que abre este test más abajo
    const calls=[],respuesta={};
    const DE={select:()=>({eq:()=>({maybeSingle:async()=>({data:null}),then:f=>f({data:[],error:null})})})};
    SB={auth:{
      signInWithOtp:async a=>{calls.push(['otp',a.email,a.options&&a.options.shouldCreateUser]);return respuesta.otp||{data:{},error:null};},
      verifyOtp:async a=>{calls.push(['ver',a.email,a.token,a.type]);if(!respuesta.ver)SB_USER={id:'u0',email:a.email};return respuesta.ver||{data:{},error:null};}},
      functions:{invoke:async(n,o)=>{calls.push([n,o.body.usuario,o.body.email]);return respuesta.fn||{data:{ok:true,usuario:o.body.usuario,user_id:'u9'},error:null};}},
      rpc:async()=>({data:true}),from:()=>DE};
    const el=id=>document.getElementById(id),rellena=(id,v)=>{el(id).value=v;};
    const envia=async pane=>{document.querySelector('#acctmodal form[data-pane="'+pane+'"]').requestSubmit();await wait(250);};
    const visible=()=>[...document.querySelectorAll('#acctmodal [data-pane]')].filter(e=>!e.hidden).map(e=>e.dataset.pane).join();
    const msg=()=>el('ac-msg').textContent,n=t=>calls.filter(c=>c[0]===t).length;
    el('acct-btn').hidden=false;
    await click('[data-act="acopen"]');
    ok('al abrir la cuenta solo se pide el correo',visible()==='in'&&!document.querySelector('#acctmodal [data-pane="in"] input:not(#ac-in-mail)'));
    // primer paso: el correo
    rellena('ac-in-mail','ana');await envia('in');
    ok('un correo mal escrito se avisa sin pedir nada',msg()==='Escribe un correo válido'&&!calls.length&&visible()==='in');
    respuesta.otp={data:{},error:{message:'Signups not allowed for otp'}};rellena('ac-in-mail','nadie@ejemplo.com');await envia('in');
    ok('un correo sin cuenta se avisa y no pasa al código',msg()==='Ese correo no tiene cuenta. Pide que te den de alta.'&&visible()==='in');
    respuesta.otp=null;rellena('ac-in-mail','Ana@Ejemplo.com');await envia('in');
    ok('el código se pide a ese correo, sin crear cuentas',calls.some(c=>c[0]==='otp'&&c[1]==='ana@ejemplo.com'&&c[2]===false));
    ok('pasa al código, dice a qué correo ha ido y deja el foco puesto',visible()==='codigo'&&el('ac-cod-correo').textContent==='ana@ejemplo.com'&&document.activeElement===el('ac-cod'));
    // segundo paso: el código. Al volver a abrir (el móvil puede recargar la app al ir a mirar el correo) no se empieza de nuevo
    rellena('ac-in-mail','');await click('[data-act="acopen"]');
    ok('al volver a abrir sigue pidiendo el código de ese correo',visible()==='codigo'&&el('ac-in-mail').value==='ana@ejemplo.com'&&n('otp')===2);
    respuesta.otp={data:{},error:{message:'For security purposes, you can only request this after 37 seconds.'}};rellena('ac-cod','12');await click('[data-act="acreenviar"]');
    ok('pedir otro demasiado pronto dice cuánto falta y no borra lo escrito',msg().includes('espera 37 segundos')&&el('ac-cod').value==='12'&&visible()==='codigo');
    respuesta.otp=null;await click('[data-act="acreenviar"]');
    ok('se puede pedir otro código',msg()==='Te hemos mandado otro código'&&el('ac-cod').value==='');
    await envia('codigo');
    ok('sin código no se gira la llave',msg()==='Escribe el código que te ha llegado'&&!n('ver'));
    respuesta.ver={data:{},error:{message:'Token has expired or is invalid'}};rellena('ac-cod','00000000');await envia('codigo');await wait(3500);
    ok('un código malo se avisa y se puede corregir',msg()==='El código no es correcto o ha caducado'&&visible()==='codigo'&&el('ac-cod').value==='00000000'&&!el('la-llave').disabled);
    await click('[data-act="acotro"]');
    ok('«Cambiar correo» vuelve al primer paso con el correo puesto',visible()==='in'&&el('ac-in-mail').value==='ana@ejemplo.com');
    // el bueno: el libro se abre y se cierra el acceso (el simulador deja la sesión puesta, como hace la cuenta)
    await envia('in');respuesta.ver=null;rellena('ac-cod','Tu código: 1234 5678');await envia('codigo');await wait(9000);
    ok('entra con el código, aunque se pegue con espacios o texto',calls.some(c=>c[0]==='ver'&&c[1]==='ana@ejemplo.com'&&c[2]==='12345678'&&c[3]==='email')&&el('acctmodal').hidden);
    SB_USER=null;await click('[data-act="acopen"]');
    ok('ya dentro se olvida el código pedido: la próxima vez empieza por el correo',visible()==='in');
    el('acctmodal').hidden=true;syncModalOpen();
    // el máster da de alta a un jugador con su correo
    SB_USER={id:'u0',email:'ana@ejemplo.com'};SB_DM=true;location.hash='#jugadores';await wait(600);
    const jugador=async(n,u,e)=>{rellena('jg-n',n);rellena('jg-u',u);rellena('jg-e',e);el('jugform').requestSubmit();await wait(300);},cuentas=()=>[...document.querySelectorAll('#grp-body .pccuenta')].map(e=>e.textContent.trim());
    await click('[data-act="pcnew"]');await jugador('Bruno','','');
    ok('sin correo se guarda el jugador, sin cuenta',!n('crear-jugador')&&cuentas().some(t=>t.startsWith('Sin cuenta')));
    await click('[data-act="grpcuenta"]');
    ok('«Crear cuenta» abre su ficha en el correo',!el('jugmodal').hidden&&el('jg-n').value==='Bruno'&&document.activeElement===el('jg-e'));
    respuesta.fn={data:null,error:{message:'x',context:{json:async()=>({error:'ese correo ya tiene cuenta'})}}};await jugador('Bruno','','bruno@ejemplo.com');
    ok('si la cuenta no se puede crear, el jugador sigue sin ella',n('crear-jugador')===1&&cuentas().some(t=>t.startsWith('Sin cuenta')));
    respuesta.fn=null;await click('[data-act="grpcuenta"]');await jugador('Bruno Ñu','','bruno@ejemplo.com');
    ok('con su correo se crea, con el nombre sin acentos ni espacios como usuario',calls.some(c=>c[0]==='crear-jugador'&&c[1]==='BrunoNu'&&c[2]==='bruno@ejemplo.com')&&cuentas().includes('Cuenta: BrunoNu'));
    SB_DM=null;
    // campañas de la cuenta: al iniciar sesión se añaden solas, salvo las que se quitaron a propósito
    SB_USER={id:'u1'};
    SB.from=()=>({select:()=>({eq:async()=>({data:[{campana_id:'11111111-1111-1111-1111-111111111111',rol:'jugador',campanas:{nombre:'Faro'}},{campana_id:'22222222-2222-2222-2222-222222222222',rol:'jugador',campanas:{nombre:'Cripta'}}],error:null})})});
    scSoltar('22222222-2222-2222-2222-222222222222');
    await scRemotas(true);await wait(200);
    const nombres=Store.campaigns.list().map(c=>c.nombre);
    ok('las campañas de la cuenta se añaden solas al iniciar sesión',nombres.includes('Faro')&&Store.campaigns.remote(Store.campaigns.list().find(c=>c.nombre==='Faro').id)==='11111111-1111-1111-1111-111111111111');
    ok('una campaña quitada a propósito no vuelve sola',!nombres.includes('Cripta'));
    await scRemotas(true);await wait(100);
    ok('la campaña de la que se es jugador se trae con ese rol',Store.campaigns.list().find(c=>c.nombre==='Faro').rol==='jugador');
    ok('no se duplican al repetirse',Store.campaigns.list().filter(c=>c.nombre==='Faro').length===1);
    SB.rpc=async()=>({data:'33333333-3333-3333-3333-333333333333',error:null});SB.from=()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:{nombre:'Torre'}})})})});
    await scUnirse(' abc ');const torre=Store.campaigns.list().find(c=>c.nombre==='Torre');
    ok('canjear un código crea la campaña de la cuenta con rol jugador',!!torre&&torre.rol==='jugador'&&Store.campaigns.remote(torre.id)==='33333333-3333-3333-3333-333333333333');
    await scUnirse('abc');ok('canjear dos veces no la duplica',Store.campaigns.list().filter(c=>c.nombre==='Torre').length===1);
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__correo.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('la cuenta: entrar con el correo y un código, alta de un jugador con el suyo y campañas',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-mail-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__correo.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=23,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
