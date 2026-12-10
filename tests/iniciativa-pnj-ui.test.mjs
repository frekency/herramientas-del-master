// Tabla incrustada en un objeto (campo rel): filas con rangos, tirada que elige una fila y la ficha sigue abierta.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest} from './lib.mjs';
import {testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const go=async h=>{location.hash=h;await wait(500);};
  try{
    await wait(1500);
    PREFS.bandejaDados=false;   /* este bloque prueba las reglas de la iniciativa con dados al azar y en el acto; la bandeja, más abajo */
    const q=s=>document.querySelector(s),click=async s=>{q(s).click();await wait(250);};
    const pjF=state.factions.find(f=>f.pc),enF=state.factions.find(f=>!f.pc);
    const mk=(n,f,t)=>({id:uid(),name:n,factionId:f.id,init:null,initBonus:2,hp:10,maxHp:10,temp:0,ac:12,conds:[],notes:'',ds:0,df:0,tpl:t,used:{},uses:{},la:0,lr:0,ex:false});
    state.creatures=[mk('Goblin 1',enF,'my:Goblin'),mk('Goblin 2',enF,'my:Goblin'),mk('Jefe',pjF,'my:Goblin Boss'),mk('Lyra',pjF,null)];
    const pcs=state.factions.filter(f=>!f.pc);
    sortInto(state);render();await wait(200);
    ok('hay criaturas',state.creatures.length===4);
    // una criatura puesta por error en la banda de los jugadores también cuenta como PNJ
    const gob=state.creatures[2];
    ok('la criatura en banda de jugadores es PNJ',esPNJ(gob));
    state.creatures.forEach(c=>c.init=null);
    const enem=enF;
    let orig=Math.random;
    q('[data-act="rollnpc"]').click();await wait(300);
    ok('pregunta quién lleva la sorpresa',!!q('dialog.ask [data-fid]')&&q('dialog.ask [data-nadie]').checked);
    q('dialog.ask [data-fid="'+enem.id+'"]').click();await wait(100);
    ok('marcar una banda desmarca «Nadie»',!q('dialog.ask [data-nadie]').checked);
    Math.random=()=>0.99;   // d20 = 20 para todos
    q('dialog.ask button[type=submit]').click();await wait(400);
    Math.random=orig;
    const sorp=state.creatures.filter(c=>c.factionId===enem.id&&esPNJ(c)),otros=state.creatures.filter(c=>c.factionId!==enem.id&&esPNJ(c));
    ok('todos los PNJ tienen iniciativa',state.creatures.filter(esPNJ).every(c=>c.init!=null));
    ok('la banda sorprendida tira con desventaja (20 y 20 → 20 +bono) y los demás normal',sorp.every(c=>c.init===20+(c.initBonus||0))&&otros.every(c=>c.init===20+(c.initBonus||0)));
    ok('queda ordenado automáticamente',state.order.map(id=>get(id).init??-99).every((v,i,a)=>!i||a[i-1]>=v));
    // desventaja real: forzamos 1.er dado alto y 2.º bajo → debe quedarse el bajo
    let n=0;Math.random=()=>(n++%2?0:0.99);
    state.creatures.filter(esPNJ).forEach(c=>c.init=null);
    q('[data-act="rollnpc"]').click();await wait(300);
    q('dialog.ask [data-fid="'+enem.id+'"]').click();q('dialog.ask button[type=submit]').click();await wait(400);Math.random=orig;
    ok('con desventaja se queda el dado más bajo',state.creatures.filter(c=>c.factionId===enem.id&&esPNJ(c)).every(c=>c.init===1+(c.initBonus||0)));
    q('[data-act="rollnpc"]').click();await wait(300);q('dialog.ask button.ghost').click();await wait(200);
    ok('cancelar no cambia nada',!q('dialog.ask'));
    /* ---- con la bandeja de dados: todos los d20 de los PNJ en UNA sola tirada, un único paso de deshacer; cancelar no cambia nada ---- */
    PREFS.bandejaDados=true;window.__dadosAnimMs=0;window.__dadosBandejaMs=0;window.__dadosResMs=0;
    const M={n:[],roll(notas){this.n.push(notas);return new Promise(r=>{window.__suelta=vals=>r(vals.map(v=>({rolls:v.map(x=>({value:x})),value:v.reduce((a,b)=>a+b,0)})));});}};
    window.__dadosMotor=M;
    const hasta=async(fn,n=200)=>{for(let i=0;i<n;i++){try{if(fn())return true;}catch(e){}await wait(30);}return false;};
    const pregunta=async ids=>{q('[data-act="rollnpc"]').click();await hasta(()=>!!q('dialog.ask [data-fid]'));for(const id of ids)q('dialog.ask [data-fid="'+id+'"]').click();q('dialog.ask button[type=submit]').click();await wait(50);};
    const suelta=async v=>{window.__suelta(v);await wait(80);};
    const nuevos=(noms,f)=>noms.map(n=>mk(n,f,null));
    state.iniMode='tirada';state.creatures=[...nuevos(['Orco 1','Orco 2','Orco 3','Orco 4','Orco 5'],enF),mk('Lyra',pjF,null)];sortInto(state);render();
    state.creatures.forEach(c=>c.init=null);
    let u0=undoStack.length;
    await pregunta([]);
    ok('5 PNJ → una sola tirada de la bandeja con 5d20',await hasta(()=>M.n.length===1)&&JSON.stringify(M.n[0])==='["5d20"]');
    ok('mientras ruedan los dados no cambia nada',state.creatures.filter(esPNJ).every(c=>c.init==null)&&undoStack.length===u0);
    await suelta([[3,7,11,15,19]]);
    await hasta(()=>state.creatures.filter(esPNJ).every(c=>c.init!=null));
    ok('los 5 resultados se reparten por orden (valor + bonificador)',JSON.stringify(state.creatures.filter(esPNJ).map(c=>c.init).sort((a,b)=>a-b))==='[5,9,13,17,21]'&&state.creatures.filter(esPNJ).every((c,i)=>c.init===[3,7,11,15,19][i]+2));
    ok('un único paso de deshacer',undoStack.length===u0+1&&M.n.length===1);
    ok('queda ordenado y en el historial de tiradas',state.order.map(id=>get(id).init??-99).every((v,i,a)=>!i||a[i-1]>=v)&&/Iniciativa tirada para 5 PNJ/.test(state.log[0].msg));
    undo();await wait(100);
    ok('deshacer quita las 5 iniciativas de una vez',state.creatures.filter(esPNJ).every(c=>c.init==null));
    // cancelar (Esc) con los dados rodando: no se cambia nada
    u0=undoStack.length;await pregunta([]);
    ok('segunda tirada pedida',await hasta(()=>M.n.length===2));
    document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await wait(500);
    ok('cancelar la tirada no cambia nada ni deja paso de deshacer',state.creatures.filter(esPNJ).every(c=>c.init==null)&&undoStack.length===u0);
    // por tipo con desventaja (sorpresa a los enemigos): 2 d20 por tipo → 4d20; se queda el menor de cada pareja
    state.iniMode='grupo';state.creatures=[...nuevos(['Goblin 1','Goblin 2'],enF),...nuevos(['Orco 1'],enF),mk('Lyra',pjF,null)];state.creatures.forEach((c,i)=>{if(i<2)c.tpl='my:Goblin';});sortInto(state);render();
    state.creatures.forEach(c=>c.init=null);u0=undoStack.length;
    await pregunta([enF.id]);
    ok('por tipo y con sorpresa: 2 tipos × 2 d20 = 4d20 en una tirada',await hasta(()=>M.n.length===3)&&JSON.stringify(M.n[2])==='["4d20"]');
    await suelta([[5,18,9,2]]);
    await hasta(()=>state.creatures.filter(esPNJ).every(c=>c.init!=null));
    ok('cada tipo se queda con el menor de su pareja y lo comparten sus criaturas',state.creatures.filter(c=>/^Goblin/.test(c.name)).every(c=>c.init===5+2)&&state.creatures.find(c=>c.name==='Orco 1').init===2+2&&undoStack.length===u0+1);
    // iniciativa fija: sin dados, no se abre la bandeja
    state.iniMode='fija';state.creatures.forEach(c=>c.init=null);await pregunta([]);
    await hasta(()=>state.creatures.filter(esPNJ).every(c=>c.init!=null));
    ok('iniciativa fija: sin dados (10 + bono) y sin tirada nueva en la bandeja',state.creatures.filter(esPNJ).every(c=>c.init===12)&&M.n.length===3);
    // «Repetir iniciativa» de una criatura: 1d20 por la bandeja
    state.iniMode='tirada';{const og=state.creatures.find(c=>c.name==='Orco 1'),u1=undoStack.length;state.expanded=og.id;render();
      q('.row[data-id="'+og.id+'"] [data-act="reroll"]').click();
      ok('«Repetir iniciativa»: 1d20 por la bandeja',await hasta(()=>M.n.length===4)&&JSON.stringify(M.n[3])==='["1d20"]'&&og.init===12);
      await suelta([[14]]);await hasta(()=>state.creatures.find(c=>c.name==='Orco 1').init===16);
      ok('«Repetir iniciativa» aplica el d20 + bonificador con un solo paso de deshacer',state.creatures.find(c=>c.name==='Orco 1').init===16&&undoStack.length===u1+1);}
    // «Empezar» con criaturas sin iniciativa: sus d20, todos juntos en una sola tirada; cancelar no empieza el combate
    state.active=false;state.creatures=[...nuevos(['Orco 1','Orco 2','Orco 3'],enF),mk('Lyra',pjF,null)];sortInto(state);render();state.creatures.forEach(c=>c.init=null);
    {const k=M.n.length,u3=undoStack.length;arrancar();
      ok('Empezar: 4 criaturas sin iniciativa → una sola tirada de 4d20 y el combate aún no ha empezado',await hasta(()=>M.n.length===k+1)&&JSON.stringify(M.n[k])==='["4d20"]'&&!state.active);
      arrancar();await wait(100);
      ok('otro «Empezar» mientras ruedan no abre otra tirada',M.n.length===k+1);
      await suelta([[2,4,6,8]]);await hasta(()=>state.active);
      ok('al parar, todas tienen su iniciativa, el combate empieza y queda un solo paso de deshacer',state.active&&state.creatures.every(c=>c.init!=null)&&state.creatures.map(c=>c.init-c.initBonus).sort((a,b)=>a-b).join()==='2,4,6,8'&&undoStack.length===u3+1);}
    // daño con dados escrito a mano (2d6+3): también por la bandeja, y aplicado al parar
    {const og=state.creatures.find(c=>c.name==='Orco 1');og.hp=og.maxHp=30;const u2=undoStack.length,k=M.n.length;applyHP(og,'dmg','2d6+3');
      ok('un daño con dados pide 2d6 a la bandeja y no cambia nada hasta que paran',await hasta(()=>M.n.length===k+1)&&JSON.stringify(M.n[k])==='["2d6"]'&&og.hp===30&&undoStack.length===u2);
      await suelta([[4,5]]);await hasta(()=>state.creatures.find(c=>c.name==='Orco 1').hp===18);
      ok('al parar los dados se aplica el daño (4+5+3) con un paso de deshacer',state.creatures.find(c=>c.name==='Orco 1').hp===18&&undoStack.length===u2+1&&/recibe 12 de daño \\(2d6\\+3/.test(state.log[0].msg));}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__iniciativa.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('iniciativa PNJ: sorpresa por bandas y orden automático',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-in-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__iniciativa.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=27,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
