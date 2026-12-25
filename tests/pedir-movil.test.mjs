// Tirar desde la mesa o desde el móvil cuando el máster lo pide: la app de verdad (js/solo-app/pedir.js y mandos.js) y, en dos marcos, la página de verdad del móvil de un jugador (jugador.html),
// uno con sesión en la web y otro sin ella, y la de una pantalla que mira la mesa (mando.html). Solo es de mentira la red: los mensajes cifrados pasan por la propia página. Necesita Edge o Chrome; si no hay ninguno, se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ROOT,read,mime,paginaTest,testNav} from './lib.mjs';
import {BROWSER,execEdge} from './edge-compartido.mjs';

const UID='11111111-2222-4333-8444-555555555555';
const pj=(id,nombre,c,o={})=>({v:1,id,nombre,origen:'campana',estado:'activo',especie:'Humano',niveles:[{c,pg:10}],hp:10,car:{fue:10,des:14,con:12,int:10,sab:16,car:10},...o});
const STORE={'camp-fichas-v1':[pj('f1','Lía','bardo',{dueno:UID}),pj('f2','Thor','guerrero'),pj('f3','Mia','mago')]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));window.__env=[];
window.__AppShell={platform:'win32',titlebar(){},mesa:{abrir(){},cerrar(){},enviar(p){window.__env.push(JSON.parse(JSON.stringify(p)));},onEstado(f){window.__est=f;},onAccion(f){window.__acc=f;}}};
const L=new Set();window.__RED={channel(sala){return {sala,cb:null,on(_t,_f,cb){this.cb=cb;return this;},subscribe(f){L.add(this);setTimeout(()=>f('SUBSCRIBED'));return this;},
  async send(m){for(const x of L)if(x!==this&&x.sala===sala)x.cb({payload:JSON.parse(JSON.stringify(m.payload))});return 'ok';}};},removeChannel(c){L.delete(c);},auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),getSession:async()=>({data:{session:null},error:null})}};window.supabase={createClient:()=>__RED};
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n,!!v,x===undefined?'':String(x).slice(0,300)]),q=s=>document.querySelector(s);
  const hasta=async(f,n=80)=>{for(let i=0;i<n;i++){try{if(f())return true;}catch{}await wait(100);}return false;};
  const clic=async s=>{const b=q(s);if(!b)throw Error('no hay '+s);b.click();await wait(120);},pon=async(s,v)=>{const i=q(s);if(!i)throw Error('no hay '+s);if(i.type==='checkbox')i.checked=v;else i.value=v;i.dispatchEvent(new Event('change',{bubbles:true}));await wait(120);};
  const movil=async(pag,enlace,uid)=>{const f=document.createElement('iframe');f.style='position:fixed;inset:0;width:390px;height:844px;z-index:9';f.src=pag+'?u='+uid+enlace.slice(enlace.indexOf('#'));document.body.append(f);
    await hasta(()=>f.contentDocument.querySelector('.jel, .jcab, #marco iframe'));const s=x=>f.contentDocument.querySelector(x);return {f,q:s,w:f.contentWindow,mesa:x=>s('#marco iframe').contentDocument.querySelector(x)};};
  try{
    ok('la app carga',await hasta(()=>window.__Pedir&&window.__Moviles&&window.__Mandos&&window.__est&&window.SB===__RED));PREFS.bandejaDados=false;__est([1]);
    __Moviles.abre();await wait(200);const url=__Moviles.enlace(),k=()=>JSON.parse(Store.get('mesa-pide-v1')).t.k,sale=[];
    {const s=__RED.channel;__RED.channel=function(x){const c=s.call(this,x),e=c.send;c.send=function(m){sale.push(JSON.stringify(m));return e.call(this,m);};return c;};}
    const A=await movil('/jugador.html',url,'${UID}');
    ok('con la sesión abierta entra solo con su personaje',await hasta(()=>/Lía/.test(A.q('.jcab h2').textContent)),A.q('#pag').textContent);
    ok('la app sabe que está conectado',await hasta(()=>__Moviles.conectados().has('f1'))&&__Moviles.conectados().size===1);
    const B=await movil('/jugador.html',url,'');ok('sin sesión, elige; y se le ofrece entrar',await hasta(()=>B.q('[data-u="soy"][data-v="f2"]'))&&!!B.q('.jent a')&&!B.q('.jcab'));
    B.q('[data-u="soy"][data-v="f2"]').click();ok('y entra con el que elige',await hasta(()=>/Thor/.test(B.q('.jcab h2').textContent)));
    /* en secreto */
    __Pedir.abre('tirada');await wait(150);await clic('[data-pt="rapida"][data-id="hab:percepcion"]');await pon('[data-ptc="cd"]','5');await pon('[data-ptc="sec"]','1');
    ok('el panel dice quién lo verá y a quién le falta el móvil',await hasta(()=>/Lo verán en su móvil: Lía, Thor\./.test(q('#pedirpanel .pt-pie p').textContent)&&/conectado: Mia/.test(q('#pedirpanel .pt-pie p').textContent)),q('#pedirpanel .pt-pie p').textContent);
    ok('sin pedirla, no le llega nada',A.q('#pide').hidden);await clic('[data-pt="ninguno"]');ok('sin nadie elegido no se puede pedir',q('[data-pt="secpon"]').disabled);
    await pon('[data-ptc="entra"][data-id="f1"]',true);await clic('[data-pt="secpon"]');
    ok('le llega al elegido y dice que es en secreto',await hasta(()=>!A.q('#pide').hidden&&/secreto/.test(A.q('#pide').textContent)&&A.q('#pide [data-u="tira"]')),A.q('#pide').textContent);await wait(900);
    ok('no sale en ninguna mesa ni en el otro móvil',!__env.some(p=>p.tipo==='escena'&&p.capas.some(c=>c.tipo==='pide'))&&B.q('#pide').hidden);
    ok('desde una ventana de mesa no se puede tirar una secreta, ni se dice que exista',/ya no se está pidiendo/.test((await __Pedir.desde('f1',k(),{v:1})).txt));
    ok('ni tirar por quien no se ha elegido',/no le toca/.test((await __Pedir.desde('f2',k(),{mio:true})).txt));
    A.q('#pide [data-u="tira"]').click();ok('tira desde el móvil y ve su resultado',await hasta(()=>A.q('#pide .pi-r strong')),A.q('#pide').textContent);
    ok('el máster lo tiene apuntado',String(q('[data-ptc="res"][data-id="f1"]').value)===A.q('#pide .pi-r strong').textContent);
    {const h=Tiradas.lista(JSON.parse(Store.root.get('combat-tiradas-v1')),Store.campaigns.active()).pop();ok('queda en el historial, privada',h&&h.quien==='Lía'&&!h.pub,JSON.stringify(h));}
    A.q('#pide [data-u="cierrapide"]').click();await wait(150);ok('se puede cerrar',A.q('#pide').hidden);
    /* a la vista: en la mesa, en una pantalla con el QR de una ventana y en el móvil de cada uno */
    document.dispatchEvent(new CustomEvent('hdm-mando-nuevo'));await wait(150);ok('al conectar un dispositivo se elige: una ventana de mesa o el móvil de un jugador',document.querySelectorAll('.mando-elige>.btn').length===2);
    q('.mando-elige [data-x="jugador"]').click();await wait(150);ok('el móvil de un jugador enseña el código de todos',!q('.mando-elige')&&!!q('#movilespanel .mv-qr svg')&&!__Mandos.lista().length);
    document.dispatchEvent(new CustomEvent('hdm-mando-nuevo'));await wait(150);q('.mando-elige [data-x="ventana"]').click();await hasta(()=>q('.mando-dlg')&&__Mandos.lista().length===1);q('.mando-dlg [value="ver"]').click();await wait(100);q('.mando-dlg [data-x="cierra"]').click();
    const n=__Mandos.lista()[0].vent,C=await movil('/mando.html',__Mandos.enlace(n),'');
    await pon('[data-ptc="sec"]','');await clic('[data-pt="todos"]');await pon('[data-ptc="vent"]',String(n));await clic('[data-pt="pon"]');
    ok('en la pantalla de la mesa se pueden tocar los nombres',await hasta(()=>C.mesa('[data-tirapj="f3"]')&&C.q('#escena').classList.contains('toca')));
    C.mesa('[data-tirapj="f3"]').click();ok('y tira por el que se toca',await hasta(()=>q('[data-ptc="res"][data-id="f3"]').value!==''));
    ok('en su móvil, cada uno ve solo su parte',await hasta(()=>!A.q('#pide').hidden&&!B.q('#pide').hidden)&&!/secreto/.test(A.q('#pide').textContent));
    A.q('#pide [data-u="tira"]').click();B.q('#pide [data-u="tira"]').click();ok('dos que tocan a la vez: salen las dos',await hasta(()=>A.q('#pide .pi-r')&&B.q('#pide .pi-r'))&&q('[data-ptc="res"][data-id="f1"]').value!==''&&q('[data-ptc="res"][data-id="f2"]').value!=='');
    ok('no se tira dos veces',/ya está hecha/.test((await __Pedir.desde('f1',k(),{mio:true})).txt));
    await clic('[data-pt="otra"]');await pon('[data-ptc="vent"]','1');await clic('[data-pt="pon"]');
    __acc({ventana:1,accion:{k:'pidetira',id:'f2',p:k()}});ok('tocar en la ventana del monitor',await hasta(()=>q('[data-ptc="res"][data-id="f2"]').value!==''));
    await clic('[data-pt="otra"]');await pon('[data-ptc="tj"]',false);ok('con dados de verdad no hay botones',await hasta(()=>/dile el total/.test(A.q('#pide').textContent)&&!A.q('#pide button')&&!C.mesa('[data-tirapj]')));
    /* desvincular */
    __Moviles.abre();await wait(150);await clic('#movilespanel [data-mv="desvincula"][data-id="f1"]');await hasta(()=>[...document.querySelectorAll('dialog[open] button')].some(b=>b.textContent==='Desvincular'));[...document.querySelectorAll('dialog[open] button')].find(b=>b.textContent==='Desvincular').click();
    ok('desvinculado, vuelve a elegir y no entra solo otra vez',await hasta(()=>A.q('.jel'))&&(await wait(3500),!A.q('.jcab')));
    ok('la sesión no sale del móvil',sale.length>5&&!sale.some(x=>x.includes('NO-DEBE-SALIR')));
    /*FIN*/
  }catch(e){__err.push('flujo tras «'+(R.c.length?R.c[R.c.length-1][0]:'-')+'»: '+e+' '+String(e.stack).slice(0,300));}
  R.err=__err;const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;
/* cada móvil guarda lo suyo aparte (los marcos comparten localStorage con la app); ?u= es la cuenta con la que ha entrado en la web */
const MOVIL=`<script>{const M=new Map(),u=new URLSearchParams(location.search).get('u');if(u)M.set('sb-mjzolxysvxoauvaxuqcq-auth-token',JSON.stringify({access_token:'NO-DEBE-SALIR',user:{id:u}}));
Object.defineProperty(window,'localStorage',{value:{getItem:k=>M.has(k)?M.get(k):null,setItem:(k,v)=>{M.set(k,String(v));},removeItem:k=>{M.delete(k);}}});
window.supabase={createClient:()=>parent.__RED};for(const e of ['error','unhandledrejection'])addEventListener(e,x=>parent.__err.push('móvil: '+(x.message||x.reason)));}</script>`;
/* lo que sirve cada dirección: la app con el flujo, la página del móvil con la red de mentira y, si no, el archivo */
export function sirve(u){
  if(u==='/__movil.html')return ['text/html; charset=utf-8',paginaTest(head,TAIL)];
  if(u==='/mando.html'||u==='/jugador.html')return ['text/html; charset=utf-8',read(u.slice(1)).replace(/<script defer src="https:[^>]*><\/script>/,MOVIL)];
  const f=path.join(ROOT,path.normalize(u==='/mesa.html'?'/desktop/mesa.html':u).replace(/^([/\\])+/,''));
  if(!f.startsWith(ROOT)||!existsSync(f))return null;
  try{return [mime(f),readFileSync(f)];}catch{return null;}
}
testNav('tirar desde la mesa o el móvil: entra con su personaje, en secreto y a la vista',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=http.createServer((q,r)=>{const x=sirve(decodeURIComponent(new URL(q.url,'http://x').pathname));if(!x){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':x[0]});r.end(x[1]);});
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const prof=mkdtempSync(path.join(os.tmpdir(),'hdm-movil-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--mute-audio','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=90000','--dump-dom',`http://127.0.0.1:${srv.address().port}/__movil.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=27,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.closeAllConnections();srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
