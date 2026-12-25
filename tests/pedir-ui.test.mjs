// El panel «Pedir a los jugadores» (js/solo-app/pedir.js) y lo que manda a la ventana de mesa. Necesita Edge o Chrome; si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,testNav} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';

const BROWSER=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean).find(b=>existsSync(b));
const pj=(id,nombre,c,car)=>({v:1,id,nombre,origen:'campana',estado:'activo',especie:'Humano',niveles:[{c,pg:10}],hp:10,car:{fue:10,des:14,con:12,int:10,sab:16,car:10,...car}});
const STORE={'camp-fichas-v1':[pj('f1','Lía','bardo'),pj('f2','Thor','guerrero',{sab:8})]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));window.__env=[];
window.__AppShell={platform:'win32',titlebar(){},mesa:{abrir(){},cerrar(){},enviar(p){window.__env.push(JSON.parse(JSON.stringify(p)));},onEstado(f){window.__est=f;}}};
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n,!!v,x]),q=s=>document.querySelector(s);
  const hasta=async(f,n=60)=>{for(let i=0;i<n;i++){if(f())return true;await wait(100);}return false;};
  const pide=()=>{const e=__env.filter(p=>p.tipo==='escena').pop();return e&&e.capas.find(c=>c.tipo==='pide');};
  const clic=async s=>{const b=q(s);if(!b)throw Error('no hay '+s);b.click();await wait(80);},pon=async(s,v)=>{const i=q(s);if(!i)throw Error('no hay '+s);i.focus();if(i.type==='checkbox')i.checked=v;else i.value=v;i.dispatchEvent(new Event('change',{bubbles:true}));await wait(80);};
  try{
    ok('el módulo carga',await hasta(()=>window.__Pedir&&window.__est));__est([1]);await wait(200);PREFS.bandejaDados=false;
    __Pedir.abre('tirada');await wait(100);
    ok('el panel no es modal y enseña a los personajes con lo que suma su hoja',q('#pedirpanel')&&q('#pedirpanel').tagName!=='DIALOG'&&document.querySelectorAll('.pt-pj li').length===2);
    await clic('[data-pt="rapida"][data-id="car:sab"], [data-pt="rapida"][data-id="hab:percepcion"]');
    ok('Percepción suma la Sabiduría',/^\\+3/.test(q('.pt-mod').textContent),q('.pt-mod').textContent);
    await pon('[data-ptc="cd"]','13');await pon('[data-ptc="tt"]','Algo cruje');
    ok('antes de pedirla no sale nada, y se dice',!pide()&&/no lo ven todavía/.test(q('.pt-pie p').textContent));await clic('[data-pt="pon"]');
    ok('sale en la mesa, esperando a los dos',pide()&&pide().n==='Percepción'&&pide().t==='Algo cruje'&&pide().gente.map(g=>g.n+g.s).join()==='Lía,Thor');
    ok('sin decir la CD',pide().cd===0&&!/13/.test(JSON.stringify({...pide(),k:'',id:''})));
    await pon('[data-ptc="res"][data-id="f1"]','15');ok('al apuntar un total, se ve al momento',pide().gente[0].s==='si'&&pide().gente[0].x==='15'&&!pide().ft);
    await clic('[data-pt="faltan"]');await wait(300);ok('quien falta tira aquí',pide().gente[1].s&&!!pide().ft,JSON.stringify(pide()));
    ok('y ya no falta nadie',!q('[data-pt="faltan"]'));
    await pon('[data-ptc="ver"]','nada');ok('«nada» calla los totales y el resultado',pide().gente.every(g=>g.s==='ya'&&!g.x)&&!pide().ft);await pon('[data-ptc="ver"]','todo');
    await pon('[data-ptc="entra"][data-id="f2"]',false);ok('se puede dejar a uno fuera',pide().gente.length===1);await pon('[data-ptc="entra"][data-id="f2"]',true);
    const k=pide().k;await clic('[data-pt="otra"]');ok('pedir otra vez borra los resultados',pide().k!==k&&pide().gente.every(g=>!g.s));
    await clic('[data-pt="quita"]');ok('al quitarla, la mesa queda como estaba',!mesaViva1(1));
    /* decisión, encima de una escena */
    mesaVivaEdita(1,null,{nombre:'Taberna',capas:[{tipo:'texto',t:'La taberna'}]});await clic('[data-pt="pest"][data-id="decision"]');
    ok('sin escribir nada no se puede enseñar',q('[data-pt="pon"]').disabled);
    await pon('[data-ptc="p"]','¿Puente o río?');const O=()=>[...document.querySelectorAll('[data-ptc="ot"]')].map(i=>i.dataset.id);await pon('[data-ptc="ot"][data-id="'+O()[0]+'"]','Puente');await pon('[data-ptc="ot"][data-id="'+O()[1]+'"]','Río');
    await clic('[data-pt="pon"]');await clic('[data-pt="mas"][data-id="'+O()[0]+'"]');await clic('[data-pt="mas"][data-id="'+O()[0]+'"]');
    ok('los votos salen encima de la escena',mesaViva1(1).capas.length===2&&pide().op.map(o=>o.t+o.v).join()==='Puente2,Río0');
    await clic('[data-pt="elige"][data-id="'+O()[0]+'"]');ok('y la elegida se marca',pide().fin===O()[0]);
    /* relojes */
    await clic('[data-pt="pest"][data-id="relojes"]');await clic('[data-pt="rnuevo"]');await pon('[data-ptc="rn"]','La guardia llega');await clic('[data-pt="pon"]');await clic('[data-pt="rmas"]');
    const rl=()=>__env.filter(p=>p.tipo==='escena').pop().capas.find(c=>c.q==='relojes');ok('el reloj avanza en la mesa',rl()&&rl().rel[0].va===1&&rl().rel[0].tot===6);
    await clic('[data-pt="rver"]');ok('y se puede ocultar',!rl());await clic('[data-pt="rver"]');
    ok('las ventanas de mesa ofrecen sus mandos',/data-id="1:decision"/.test(__Pedir.mandos(1))&&/data-id="1:relojes"/.test(__Pedir.mandos(1)));
    ok('se guarda en la campaña',/La guardia llega/.test(Store.get('mesa-pide-v1')));
    await clic('[data-pt="cierra"]');ok('cerrar el panel no quita nada de la mesa',!q('#pedirpanel')&&!!rl());
    /*FIN*/
  }catch(e){__err.push('flujo tras «'+(R.c.length?R.c[R.c.length-1][0]:'-')+'»: '+e+' '+String(e.stack).slice(0,300));}
  R.err=__err;const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;
export const pagina=()=>paginaTest(head,TAIL);

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__pedir.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(pagina());}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}
testNav('pedir a los jugadores: tirada, decisión y relojes en la mesa',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-pedir-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--mute-audio','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__pedir.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=21,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
