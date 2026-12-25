// Los móviles de los jugadores de punta a punta: el panel de la app (js/solo-app/moviles.js) y dos móviles (jugador.html) en marcos, por el canal cifrado de verdad.
// El cliente de Supabase es de mentira y vive en la página: sin red. Necesita Edge o Chrome; si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,read,testNav} from './lib.mjs';
import {BROWSER,execEdge} from './edge-compartido.mjs';

const pj=(id,nombre,c,car)=>({v:1,id,nombre,origen:'campana',estado:'activo',especie:'Humano',niveles:[{c,pg:10}],hp:7,car:{fue:10,des:14,con:12,int:10,sab:16,car:10,...car}});
const STORE={'camp-fichas-v1':[pj('f1','Lía','bardo'),pj('f2','Thor','guerrero',{sab:8})]};
const BUS=`const mio=[];window.__salas=mio;const SBF={channel(sala){return {sala,cb:null,on(_t,_f,cb){this.cb=cb;return this;},subscribe(f){top.__BUS.add(this);mio.push(sala);queueMicrotask(()=>f('SUBSCRIBED'));return this;},
  async send(m){const t=JSON.stringify(m.payload);for(const x of [...top.__BUS])if(x!==this&&x.sala===this.sala&&x.cb)x.cb({payload:JSON.parse(t)});return 'ok';}};},removeChannel(c){top.__BUS.delete(c);},auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),getSession:async()=>({data:{session:null},error:null})}};window.supabase={createClient:()=>SBF};`;
const head=`<script>window.__BUS=new Set();${BUS}window.__SBF=SBF;window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));window.__env=[];
window.__AppShell={platform:'win32',titlebar(){},mesa:{abrir(){},cerrar(){},enviar(p){window.__env.push(JSON.parse(JSON.stringify(p)));},onEstado(f){window.__est=f;}}};
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
/* cada móvil guarda lo suyo aparte: los marcos comparten localStorage */
const MOVIL=`<script>{${BUS}const n='movil'+new URLSearchParams(location.search).get('n')+'|',R=window.localStorage;
Object.defineProperty(window,'localStorage',{value:{getItem:k=>R.getItem(n+k),setItem:(k,v)=>R.setItem(n+k,v),removeItem:k=>R.removeItem(n+k)}});addEventListener('error',e=>top.__err.push('móvil: '+e.message));addEventListener('unhandledrejection',e=>top.__err.push('móvil: '+e.reason));}</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n,!!v,x===undefined?'':String(x).slice(0,300)]),q=s=>document.querySelector(s);
  const hasta=async(f,n=150)=>{for(let i=0;i<n;i++){try{if(f())return true;}catch{}await wait(100);}return false;};
  const clic=async s=>{const b=q(s);if(!b)throw Error('no hay '+s);b.click();await wait(80);},P='#movilespanel ';
  const movil=n=>{const f=document.createElement('iframe');f.style.cssText='width:390px;height:844px';f.src='/jugador.html?n='+n+'#k='+__Moviles.enlace().split('#k=')[1];document.body.append(f);
    const d=()=>f.contentDocument;return {f,q:s=>d().querySelector(s),t:()=>d().querySelector('#pag').textContent,nota:()=>d().querySelector('#nota'),salas:()=>f.contentWindow.__salas,ancho:()=>d().documentElement.scrollWidth<=390,
      elige:async x=>{await hasta(()=>d().querySelector('[data-u="soy"][data-v="'+x+'"]'));d().querySelector('[data-u="soy"][data-v="'+x+'"]').click();}};};
  try{
    ok('la app arranca con el cliente de mentira, sin red',await hasta(()=>window.__Moviles&&window.__est&&window.SB===__SBF));__est([1]);
    __Moviles.abre();await wait(200);
    ok('el primer día enseña el código y a los dos sin móvil',q(P+'.mv-qr svg')&&(q(P+'.mv-pj').textContent.match(/Sin móvil/g)||[]).length===2);
    ok('sin marcar a nadie no se envía',q(P+'[data-mv="envia"]').disabled);
    const A=movil(1),B=movil(2);
    await A.elige('f1');ok('Lía entra y ve su hoja',await hasta(()=>/Lía/.test(A.q('.jcab h2').textContent)&&/7 \\/ /.test(A.q('.jvida').textContent)),A.t());
    ok('con habilidades, características y sin salirse de ancho',A.q('.jcar tbody').children.length===6&&A.q('.jhab').children.length===18&&A.ancho());
    await hasta(()=>/otro móvil/.test(B.t()));ok('al otro le sale que Lía ya está cogida',/otro móvil/.test(B.q('[data-v="f1"]').textContent));
    await B.elige('f2');ok('Thor entra en el suyo',await hasta(()=>/Thor/.test(B.q('.jcab h2').textContent)),B.t());
    await hasta(()=>(q(P+'.mv-pj').textContent.match(/Conectado/g)||[]).length===2);ok('la app los ve conectados',(q(P+'.mv-pj').textContent.match(/Conectado/g)||[]).length===2,q(P+'.mv-pj').textContent);
    /* una nota solo para Lía */
    q(P+'#mv-x').value='El sello es el de tu padre <b>x</b>';await clic(P+'[data-mvc="para"][data-id="f1"]');
    ok('marcar no borra lo escrito y el botón dice a quién',/tu padre/.test(q(P+'#mv-x').value)&&/Enviar solo a Lía/.test(q(P+'[data-mv="envia"]').textContent));
    await clic(P+'[data-mv="envia"]');
    ok('le aparece, tapada',await hasta(()=>A.nota().open)&&/solo para ti/.test(A.nota().textContent)&&!/padre/.test(A.nota().textContent),A.nota().textContent);
    ok('sin abrir, la app dice que está sin leer',/Lía: sin leer/.test(q(P+'.mv-env').textContent));
    A.q('[data-u="lee"]').click();await wait(100);ok('al pulsar se lee, tal cual',/tu padre <b>x<\\/b>/.test(A.nota().textContent)&&!A.q('#nota b'));
    ok('y la app sabe que la ha leído',await hasta(()=>/Lía: leída/.test(q(P+'.mv-env').textContent)));
    ok('a Thor no le llega nada, ni está en ese canal',!B.nota().open&&!/Notas del máster/.test(B.t())&&!B.salas().some(s=>s===A.salas().at(-1)),B.t());
    A.q('[data-u="cierra"]').click();await wait(100);ok('cerrada, queda en la lista sin enseñar el texto',!A.nota().open&&A.q('.jnotas')&&!/padre/.test(A.t()));
    /* la hoja, en vivo */
    PJC.find(f=>f.id==='f1').hp=3;ok('la vida cambia sola',await hasta(()=>/^3 \\//.test(A.q('.jvida').textContent.trim())),A.q('.jvida').textContent);
    /* recargar no obliga a elegir otra vez */
    A.f.contentWindow.location.reload();await wait(500);ok('al recargar sigue siendo Lía y no repite lo leído',await hasta(()=>/Lía/.test(A.q('.jcab h2').textContent))&&!A.nota().open);
    /* contestar: opciones y texto */
    q(P+'#mv-x').value='¿Le quitas el anillo?';await clic(P+'[data-mv="opmas"]');
    {const o=[...document.querySelectorAll(P+'[data-mvo]')];['Sí, ahora','Lo dejo estar'].forEach((v,i)=>{o[i].value=v;o[i].dispatchEvent(new Event('input',{bubbles:true}));});}
    await clic(P+'[data-mv="opmas"]');ok('otra opción no borra las escritas',[...document.querySelectorAll(P+'[data-mvo]')].map(i=>i.value).join('|')==='Sí, ahora|Lo dejo estar|');
    await clic(P+'[data-mv="envia"]');await hasta(()=>A.nota().open);A.q('[data-u="lee"]').click();await wait(100);
    ok('el jugador ve las dos opciones, y sin elegir no se envía',A.nota().querySelectorAll('[data-u="op"]').length===2&&A.q('[data-u="envia"]').disabled);
    A.q('[data-u="op"][data-v="1"]').click();{const x=A.q('[data-resp]');x.value='Volveré de noche';x.dispatchEvent(new A.f.contentWindow.Event('input',{bubbles:true}));}
    PJC.find(f=>f.id==='f1').hp=4;await hasta(()=>/^4 \\//.test(A.q('.jvida').textContent.trim()));
    ok('si cambia la hoja no pierde lo que escribe',A.q('[data-resp]').value==='Volveré de noche'&&A.q('[data-u="op"][data-v="1"]').getAttribute('aria-pressed')==='true'&&A.ancho());
    A.q('[data-u="envia"]').click();ok('la respuesta llega al máster',await hasta(()=>/Lía: elige «Lo dejo estar» y escribe «Volveré de noche»/.test(q(P+'.mv-env').textContent)),q(P+'.mv-env').textContent);
    ok('y el móvil lo confirma, sin poder repetir',await hasta(()=>/Has contestado/.test(A.nota().textContent))&&!A.q('[data-u="envia"]'));
    A.q('[data-u="cierra"]').click();await wait(100);ok('Thor sigue sin saber nada',!B.nota().open&&!/anillo/.test(B.t()));await clic(P+'[data-mv="retira"]');
    /* retirar */
    await clic(P+'[data-mv="retira"]');ok('retirada, desaparece del móvil',await hasta(()=>!A.q('.jnotas')));
    /* otro móvil pide a Lía */
    const C=movil(3);await C.elige('f1');ok('si otro la pide, decide el máster',await hasta(()=>q(P+'.mv-pide'))&&!C.q('.jcab')&&await hasta(()=>/tiene que aceptarlo/.test(C.t())),C.t());
    await clic(P+'[data-mv="acepta"]');ok('aceptado, entra él y el anterior vuelve a elegir',await hasta(()=>/Lía/.test(C.q('.jcab h2').textContent))&&await hasta(()=>A.q('.jel')),C.t()+' / '+A.t());
    /* el código en la mesa */
    await clic(P+'[data-mv="mesaqr"]');await hasta(()=>__env.some(p=>p.tipo==='imagen'));ok('el código sale en la ventana de mesa',/^data:image\\/png/.test((__env.find(p=>p.tipo==='imagen')||{}).src));
    await clic(P+'[data-mv="quitaqr"]');ok('y se quita',__env.at(-1).tipo==='limpiar'&&!!q(P+'[data-mv="mesaqr"]'));
    /*FIN*/
  }catch(e){__err.push('flujo tras «'+(R.c.length?R.c[R.c.length-1][0]:'-')+'»: '+e+' '+String(e.stack).slice(0,300));}
  R.err=__err;const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;
export const pagina=()=>paginaTest(head,TAIL);
export function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__moviles.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(pagina());}
    if(u==='/jugador.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(read('jugador.html').replace(/<script defer src="https:[^>]*><\/script>/,()=>MOVIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}
testNav('móviles de los jugadores: elegir personaje, notas solo para uno y cambio de móvil',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:150000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-moviles-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--mute-audio','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=120000','--dump-dom',`http://127.0.0.1:${port}/__moviles.html`],{maxBuffer:64<<20,timeout:140000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]),[],'comprobaciones que fallan');
    assert.ok(R.c.length===28,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
