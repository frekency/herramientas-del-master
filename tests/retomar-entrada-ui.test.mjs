// Entrada del mapa táctico vacío con tres vías (tanda 2 de la partida sin terminar), en el navegador:
//  - libro (1440×900): la portada ofrece «Crear encuentro», «Cargar encuentro» y, solo con combates sin terminar, «Retomar» (el destacado);
//    con una partida retoma directo, con varias abre un menú (la más reciente primero); el jugador no ve ninguno de los tres;
//  - mtEncElegir: las partidas van primero («▶ Retomar…»), los encuentros temporales (auto) con partida no salen como plantilla y, si solo hay
//    temporales, no dice «Todavía no hay encuentros guardados»; con «+ Combate», retomar deja un solo paso de deshacer;
//  - una columna (500 px): «Retomar…» en el aviso de la lista vacía.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,ACCESO_JS,testNav} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();location.hash='#combate';</script>`;

const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n,!!v,x]),Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)];
  const hasta=async fn=>{for(let i=0;i<400;i++){try{if(fn())return true;}catch(e){}await wait(15);}return false;};
  const cuando=async(n,fn,dx)=>{const v=await hasta(fn);ok(n,v,v?'':(()=>{try{return dx?dx():'';}catch(e){return 'dx: '+e;}})());return v;};
  const kd=(el,k)=>el.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
  const caja=e=>e.getBoundingClientRect(),vis=e=>!!e&&e.checkVisibility();
  const menuAbierto=()=>!Q('#mtmenu').hidden,opciones=()=>QA('#mtmenu [data-tac=op]');
  const cr=(id,name,extra={})=>({id,name,factionId:'en',init:10,initBonus:0,hp:10,maxHp:10,temp:0,ac:12,conds:[],notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0,...extra});
  const foco=()=>state.mapasTacticos.find(m=>m.id===state.mapaFoco);
  const nombres=()=>state.creatures.map(c=>c.name).sort().join();
  const toastTxt=()=>Q('#toast').textContent;
  const dx=()=>JSON.stringify({presets:PRESETS.map(p=>[p.id,p.n,!!p.auto,!!p.partida]),mapas:state.mapasTacticos.map(m=>[m.id,m.nombre,m.encId]),foco:state.mapaFoco,cr:nombres()});
  /* una partida de otro dispositivo: encuentro temporal (auto) con su foto y sin mapa aquí */
  const ajena=(id,nombre,ronda,cs,ts)=>({id,n:nombre,items:[],eventos:[],auto:true,partida:Partida.foto({creatures:cs,order:cs.map(c=>c.id),active:true,turnIdx:0,round:ronda,total:4,
    log:[{r:ronda,msg:'Ronda '+ronda,round:true}],summary:null,ev:Eventos.crear([])},[{id:'en',name:'Enemigos',color:'#d0453c',pc:false}],{nombre,ts})});
  const columna=/columna/.test(location.search);
  try{
    ${ACCESO_JS}await window.__acEsperar();
    await cuando('el combate se pinta',()=>document.documentElement.dataset.page==='combate'&&!!Q('#list')&&!!Q('#mtnew'));
    PREFS.efectos=false;PREFS.bandejaDados=false;
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=document.getElementById('intro');if(it)it.hidden=true;await wait(300);}
    ok('(máster, mapa vacío y sin encuentros)',!esJug()&&PRESETS.length===0&&state.creatures.length===0,dx());
    ok('sin partidas, «Retomar» avisa y no abre nada',mtRetomarElegir(null)===false&&!menuAbierto()&&/No hay combates sin terminar/.test(toastTxt()),toastTxt());
    if(!columna){
      await cuando('(el libro de dos páginas)',()=>window.cbOn===true);
      /* ---- sin partidas: Crear y Cargar, sin Retomar */
      const crear=()=>Q('#cbpenc [data-act=addquick]'),cargar=()=>Q('#cbpenc [data-act=encpick]'),ret=()=>Q('#cbpret');
      await cuando('la portada vacía ofrece «Crear encuentro» y «Cargar encuentro», de 44 px',()=>!Q('#cbpenc').hidden&&vis(crear())&&vis(cargar())&&/Crear encuentro/.test(crear().textContent)&&/Cargar encuentro/.test(cargar().textContent)&&caja(crear()).height>=43.5&&caja(cargar()).height>=43.5,()=>Q('#cbpenc').outerHTML.slice(0,400));
      ok('sin partidas no hay «Retomar» y «Cargar encuentro» es el destacado',!vis(ret())&&ret().hidden&&cargar().classList.contains('primary')&&!crear().classList.contains('primary'));
      ok('«Crear» va encima de «Cargar»',caja(crear()).top<caja(cargar()).top);
      {const per=Q('#cbpenc [data-tac=perqui]');ok('la portada vacía ofrece también «Crear persecución» (44 px), entre «Crear» y «Cargar», y el texto la menciona',vis(per)&&/Crear persecución/.test(per.textContent)&&caja(per).height>=43.5&&caja(crear()).top<caja(per).top&&caja(per).top<caja(cargar()).top&&/crear una persecución/.test(Q('#cbptxt').textContent),Q('#cbpenc').outerHTML.slice(0,300));}
      ok('el texto de la portada sigue diciendo «carga un encuentro guardado» y no menciona retomar',/carga un encuentro guardado/.test(Q('#cbptxt').textContent)&&!/retoma/.test(Q('#cbptxt').textContent),Q('#cbptxt').textContent);
      ok('ningún botón de la portada dice «Empezar»',!QA('.cb-portada button').some(b=>/Empezar/.test(b.textContent)));
      crear().click();
      await cuando('«Crear encuentro» lleva a la página «Añadir criatura» con el foco en el nombre',()=>Q('main.wrap').dataset.cbpag==='anadir'&&document.activeElement===Q('#a-name'));
      cbIr('iniciativa');
      /* ---- una partida ajena: «Retomar «Nombre» · ronda N» */
      PRESETS.push(ajena('p1','Lobos de la web',3,[cr('w1','Lobo 1'),cr('w2','Lobo 2',{hp:4})],Date.now()-60000));savePresets();render();
      await cuando('con una partida, «Retomar «Lobos de la web» · ronda 3» a la vista, de 44 px',()=>vis(ret())&&ret().textContent.trim()==='Retomar «Lobos de la web» · ronda 3'&&caja(ret()).height>=43.5,()=>ret().outerHTML);
      ok('«Retomar» pasa a ser el destacado y «Cargar» queda normal',ret().classList.contains('primary')&&!cargar().classList.contains('primary'));
      ok('orden: Crear, Cargar, Retomar',caja(crear()).top<caja(cargar()).top&&caja(cargar()).top<caja(ret()).top);
      ok('los tres caben en la página',[crear(),cargar(),ret()].every(b=>caja(b).left>=caja(Q('.side')).left-1&&caja(b).right<=caja(Q('.side')).right+1));
      ok('el texto de la portada menciona las tres vías',/carga un encuentro guardado/.test(Q('#cbptxt').textContent)&&/retoma un combate sin terminar/.test(Q('#cbptxt').textContent)&&/Añadir criatura/.test(Q('#cbptxt').textContent),Q('#cbptxt').textContent);
      const mapa0=state.mapaFoco,deshacer0=undoLbls.length;
      ret().click();
      await cuando('retomar la trae a ESTE mapa vacío: criaturas, ronda y el mapa apunta a su encuentro',()=>state.mapaFoco===mapa0&&nombres()==='Lobo 1,Lobo 2'&&state.round===3&&state.active&&foco().encId==='p1',dx);
      ok('un paso de deshacer con su etiqueta',undoLbls.length===deshacer0+1&&undoLbls[undoLbls.length-1]==='Retomar «Lobos de la web»',undoLbls.slice(-2).join(' | '));
      await cuando('aviso «retomado» con «Deshacer»',()=>/«Lobos de la web» retomado/.test(toastTxt())&&!!Q('#toast [data-act=toastundo]'),toastTxt);
      await cuando('con criaturas, la portada ya no ofrece la entrada (ni «Retomar»)',()=>Q('#cbpenc').hidden&&!vis(ret()));
      /* ---- dos partidas en un mapa vacío: menú, la más reciente primero (la retomada aquí ya no cuenta) */
      PRESETS.push(ajena('p2','Bandidos',2,[cr('b1','Bandido 1'),cr('b2','Bandido 2')],Date.now()-120000),ajena('p3','Emboscada en el puente',5,[cr('g1','Goblin 1')],Date.now()-30000));savePresets();
      const r=mtCrear('Vacío');mtEnfocar(r.id);render();
      await cuando('con dos partidas: «Retomar (2 combates sin terminar)»',()=>vis(ret())&&ret().textContent.trim()==='Retomar (2 combates sin terminar)'&&ret().getAttribute('aria-haspopup')==='dialog',()=>ret().textContent+' '+dx());
      ret().click();
      await cuando('abre un menú con las dos, la más reciente primero',()=>menuAbierto()&&Q('#mtmenu .mtq').textContent==='¿Qué combate retomas?'&&opciones().length===2
        &&opciones()[0].textContent==='«Emboscada en el puente» · ronda 5 · 1 criatura'&&opciones()[1].textContent==='«Bandidos» · ronda 2 · 2 criaturas'&&Q('#mtmenu [data-tac=menucancel]').textContent==='Cancelar',()=>Q('#mtmenu').textContent);
      kd(Q('#mtmenu'),'Escape');
      await cuando('Esc lo cierra sin retomar y devuelve el foco a «Retomar»',()=>!menuAbierto()&&state.creatures.length===0&&document.activeElement===ret(),()=>document.activeElement.outerHTML.slice(0,100));
      /* ---- mtEncElegir: partidas primero, temporales fuera de las plantillas */
      PRESETS.push({id:'m1',n:'Orcos a mano',items:[{tpl:null,name:'Orco',fname:'Enemigos',fcolor:'#d0453c',maxHp:15,ac:13,initBonus:1,notes:''}],eventos:[]});savePresets();
      ok('mtEncElegir abre el menú',mtEncElegir(null)===true&&menuAbierto());
      await cuando('el menú empieza con las partidas («▶ Retomar…») y luego el encuentro a mano; los temporales no salen como plantilla',()=>Q('#mtmenu .mtq').textContent==='¿Cargar un encuentro guardado?'&&opciones().length===3
        &&opciones()[0].textContent==='▶ Retomar «Emboscada en el puente» · ronda 5 · 1 criatura'&&opciones()[1].textContent==='▶ Retomar «Bandidos» · ronda 2 · 2 criaturas'&&opciones()[2].textContent==='Orcos a mano · 1 criatura'
        &&!opciones().some(o=>/Lobos de la web/.test(o.textContent)),()=>opciones().map(o=>o.textContent).join(' | '));
      mtMenuCierra(false);
      PRESETS.splice(PRESETS.findIndex(p=>p.id==='m1'),1);savePresets();
      ok('solo con temporales, el menú no dice «Todavía no hay encuentros guardados» y ofrece retomarlas',mtEncElegir(null)===true&&menuAbierto()&&!/Todavía no hay/.test(Q('#mtmenu').textContent)&&opciones().length===2&&opciones().every(o=>/^▶ Retomar/.test(o.textContent)),()=>Q('#mtmenu').textContent);
      mtMenuCierra(false);
      /* ---- «+ Combate» y retomar: un solo deshacer */
      const n0=state.mapasTacticos.length;
      Q('#mtnew').click();
      await cuando('«+ Combate» pregunta con las partidas y «Empezar vacío»',()=>state.mapasTacticos.length===n0+1&&menuAbierto()&&/^▶ Retomar «Emboscada/.test(opciones()[0].textContent)&&Q('#mtmenu [data-tac=menucancel]').textContent==='Empezar vacío',()=>Q('#mtmenu').textContent);
      opciones()[0].click();
      await cuando('retomar la pone en el combate recién creado',()=>!menuAbierto()&&state.mapasTacticos.length===n0+1&&foco().encId==='p3'&&nombres()==='Goblin 1',dx);
      ok('crear y retomar dejan un solo paso de deshacer',undoLbls[undoLbls.length-1]==='Retomar «Emboscada en el puente»',undoLbls.slice(-3).join(' | '));
      undo();
      await cuando('un deshacer quita el combate creado y la partida sigue para retomarla',()=>state.mapasTacticos.length===n0&&!state.mapasTacticos.some(m=>m.encId==='p3')&&mtPartidas().some(x=>x.preset.id==='p3'),dx);
      /* ---- errores */
      PRESETS.push(ajena('p4','Repetidos',1,[cr('w1','Lobo 1')],Date.now()-200000));savePresets();
      mtEnfocar(r.id);
      {const x=mtPartidas().find(y=>y.preset.id==='p4'),r4=mtRetomar(x);
        ok('si todas sus criaturas ya están en otro mapa, no se retoma y lo dice',r4.ok===false&&r4.motivo==='sin_criaturas'&&/Todas las criaturas de esa partida ya están en otro mapa/.test(toastTxt())&&state.creatures.length===0,JSON.stringify(r4)+' '+toastTxt());}
      {const x=mtPartidas().find(y=>y.preset.id==='p2');PRESETS.splice(PRESETS.findIndex(p=>p.id==='p2'),1);savePresets();
        const r2=mtRetomar(x);ok('una partida que ya no existe lo dice',r2.ok===false&&/Esa partida ya no existe/.test(toastTxt()),JSON.stringify(r2)+' '+toastTxt());}
      /* ---- el jugador no ve ninguno de los tres */
      render();
      await cuando('(el mapa vacío ofrece «Retomar»)',()=>vis(ret()));
      Store.campaigns.setRol(Store.campaigns.active(),'jugador');render();
      ok('con rol jugador no hay Crear, Cargar ni Retomar a la vista',Q('#cbpenc').hidden&&!vis(crear())&&!vis(cargar())&&!vis(ret())&&QA('[data-act=retomar]').every(b=>!vis(b)));
      ok('y «Retomar» no hace nada',mtRetomarElegir(null)===false&&!menuAbierto());
      Store.campaigns.setRol(Store.campaigns.active(),'master');render();
    }else{
      await cuando('(una columna)',()=>window.cbOn===false);
      ok('sin partidas, el aviso de la lista vacía no tiene «Retomar…»',vis(Q('#list [data-act=encpick]'))&&!Q('#list [data-act=retomar]'));
      PRESETS.push(ajena('p1','Lobos de la web',3,[cr('w1','Lobo 1'),cr('w2','Lobo 2')],Date.now()-60000));savePresets();render();
      await cuando('con una partida, «Retomar…» en el aviso de la lista vacía, de 44 px',()=>vis(Q('#list [data-act=retomar]'))&&Q('#list [data-act=retomar]').textContent.trim()==='Retomar…'&&caja(Q('#list [data-act=retomar]')).height>=43.5,()=>Q('#list').innerHTML);
      ok('«Cargar un encuentro guardado…» sigue igual',Q('#list [data-act=encpick]').textContent.trim()==='Cargar un encuentro guardado…');
      Store.campaigns.setRol(Store.campaigns.active(),'jugador');render();
      ok('el jugador no lo ve',!Q('#list [data-act=retomar]'));
      Store.campaigns.setRol(Store.campaigns.active(),'master');render();
      Q('#list [data-act=retomar]').click();
      await cuando('pulsarlo retoma el combate en este mapa',()=>nombres()==='Lobo 1,Lobo 2'&&state.round===3&&foco().encId==='p1'&&!Q('#list .empty'),dx);
    }
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,400));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__retomar.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   /* leer antes de la cabecera: una carpeta da 404 */
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

const pasada=(nombre,w,h,q,min)=>testNav(nombre,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:150000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-retomar-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,`--window-size=${w},${h}`,'--virtual-time-budget=120000','--dump-dom',`http://127.0.0.1:${port}/__retomar.html?${q}`],{maxBuffer:64<<20,timeout:140000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err.filter(e=>!/^ResizeObserver loop/.test(e)),[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]+(c[2]?' → '+c[2]:'')),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=min,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
pasada('entrada del mapa vacío: Crear, Cargar y Retomar en la portada del libro, a 1440×900',1440,900,'libro=1',30);
pasada('entrada del mapa vacío: «Retomar…» en la lista vacía, en una columna (500 px)',500,844,'columna=1',8);
