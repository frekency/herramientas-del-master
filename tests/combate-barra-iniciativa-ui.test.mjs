// Barra «Orden de iniciativa» del combate, en el navegador:
//  - sin «Descanso largo» en la barra (la acción y el botón del resumen de fin de combate siguen), «Ordenar» solo con su icono (title y aria-label),
//    y todos los botones en UNA sola fila a cualquier ancho (los textos pasan a abreviados y luego a solo icono antes de saltar de línea);
//  - «Cargar encuentro» en la barra y en la portada del libro cuando el mapa táctico está vacío (y en el aviso de la lista vacía); sin encuentros
//    guardados el menú lo dice claramente; con ellos, carga el encuentro en ESE mapa táctico sin reemplazar lo que ya hay;
//  - nombre repetido = número para distinguirlo, en todas las vías de alta (añadir, duplicar, encuentro guardado, addCreature);
//  - la tira de turnos enseña el retrato del personaje jugador si lo tiene, y si no, sus iniciales.
// Pasadas de solo maqueta (1920, 1024, 768, 720, 700, 600 y 500 px, y marcos de 320 y 390 px) y dos completas (1440×900 y la ventana más estrecha). Necesita Edge o Chrome (variable BROWSER
// para indicar otro; MIDE=1 imprime todas las comprobaciones); si no hay ninguno, se saltan.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,PAGE,ACCESO_JS,testNav,read} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

test('la barra de la lista: sin «Descanso largo», «Ordenar» solo icono y «Cargar encuentro» (sin tocar la acción ni el botón del resumen)',()=>{
  const H=read('index.html'),barra=H.slice(H.indexOf('<div class="listhead">'),H.indexOf('<ol class="list" id="list">'));
  assert.ok(barra.length>200,'no se encuentra la barra');
  assert.doesNotMatch(barra,/longrest|Descanso largo/,'«Descanso largo» sigue en la barra');
  const sort=barra.match(/<button[^>]*data-act="sort"[^>]*>[^]*?<\/button>/)[0];
  assert.match(sort,/aria-label="Ordenar por iniciativa"/);assert.match(sort,/title="Ordenar por iniciativa"/);
  assert.doesNotMatch(sort.replace(/<svg[^]*?<\/svg>/,''),/Ordenar<|>\s*Ordenar/,'«Ordenar» conserva texto visible');
  assert.doesNotMatch(sort,/cb-solo/,'el icono de «Ordenar» tiene que verse también fuera del libro');
  assert.match(barra,/data-act="encpick"[^>]*title="Cargar un encuentro guardado/,'falta «Cargar encuentro» en la barra');
  assert.match(H,/id="cbpenc" hidden><button[^>]*data-act="encpick"/,'falta «Cargar encuentro» en la portada del libro');
  assert.match(PAGE,/case 'longrest':commit\(/,'la acción longrest tiene que seguir');
  assert.match(PAGE,/class="btn" data-act="longrest" data-confirm>\$\{ic\('moon'\)\} \$\{T\('Descanso largo'\)\}/,'el botón del resumen de fin de combate tiene que seguir');
});

const PNG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const FICHA=(id,nombre,ret)=>({v:1,id,nombre,origen:'campana',campana:'local',especie:'Elfa',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}],hp:6,...(ret?{ret}:{})});
const STORE={'camp-fichas-v1':[FICHA('c1','Lyra Velamar',{tok:PNG}),FICHA('c2','Sera')]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));location.hash='#combate';</script>`;

const TAIL=`<script>
(async()=>{
  const R={c:[]};window.__R=R;const wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n,!!v,x]),Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)];
  const hasta=async fn=>{for(let i=0;i<400;i++){try{if(fn())return true;}catch(e){}await wait(15);}return false;};
  const cuando=async(n,fn,dx)=>{const v=await hasta(fn);ok(n,v,v?'':(()=>{try{return dx?dx():'';}catch(e){return 'dx: '+e;}})());return v;};
  const clic=async sel=>{if(!await hasta(()=>{const b=Q(sel);return b&&!b.disabled&&b.checkVisibility();}))throw new Error('no hay '+sel);Q(sel).click();};
  const kd=(el,k)=>el.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
  const caja=e=>e.getBoundingClientRect();
  const menuAbierto=()=>!Q('#mtmenu').hidden,opciones=()=>QA('#mtmenu [data-tac=op]');
  const nombres=()=>state.creatures.map(c=>c.name);
  const preset=(id,n,nombres)=>({id,n,items:nombres.map(x=>({tpl:null,name:x,fname:'Enemigos',fcolor:'#d0453c',maxHp:10,ac:15,initBonus:2,notes:''}))});
  const completo=/completo/.test(location.search);let libro=false;
  try{
    ${ACCESO_JS}await window.__acEsperar();
    await cuando('el combate se pinta',()=>document.documentElement.dataset.page==='combate'&&!!Q('#list')&&!!Q('#mtnew')&&typeof PREFS!=='undefined',()=>document.documentElement.dataset.page);
    if(innerWidth>=900)PREFS.efectos=false;
    PREFS.bandejaDados=false;
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=document.getElementById('intro');if(it)it.hidden=true;await wait(100);}
    await wait(300);
    libro=window.cbOn===true;   /* el libro de dos páginas o la columna única, según el ancho: cada uno tiene sus botones */
    /* ---- maqueta: una sola fila a este ancho */
    const barra=et=>{
      const L=Q('.listhead'),T=Q('.listhead .tools'),bs=[...T.querySelectorAll('.btn')].filter(b=>b.checkVisibility()),cont=caja(Q(libro?'#cbscroll':'#cbizq')),t=caja(T),tops=bs.map(b=>Math.round(caja(b).top));
      const det=JSON.stringify({ancho:innerWidth,cont:[Math.round(cont.left),Math.round(cont.right)],tools:[Math.round(t.left),Math.round(t.right)],tops,textos:bs.map(b=>b.textContent.trim()),h2:Q('.listhead h2').checkVisibility({visibilityProperty:true})&&caja(Q('.listhead h2')).width>2});
      ok(et+': medida',true,det);
      ok(et+': '+(libro?5:4)+' botones a la vista ('+(libro?'con «+ Criatura»':'sin «+ Criatura», que es del libro de dos páginas')+')',bs.length===(libro?5:4),det);
      ok(et+': todos en UNA sola fila',Math.max(...tops)-Math.min(...tops)<=2&&caja(L).height<=60,det+' alto '+caja(L).height);
      ok(et+': la barra cabe en la página, sin salirse',t.left>=cont.left-1&&t.right<=cont.right+1&&document.documentElement.scrollWidth<=innerWidth+1,det);
      ok(et+': botones de 44 px',bs.every(b=>caja(b).width>=43.5&&caja(b).height>=43.5),det);
      ok(et+': los textos visibles no se cortan',bs.every(b=>b.scrollWidth<=b.clientWidth+1),det);
    };
    ok('sin «Descanso largo» en la barra',!Q('.listhead [data-act=longrest]')&&!/Descanso largo/.test(Q('.listhead').textContent));
    {const s=Q('.listhead [data-act=sort]');
      ok('«Ordenar» es solo el icono: sin texto visible, con title y aria-label, y el icono se ve',s.textContent.trim()===''&&s.title==='Ordenar por iniciativa'&&s.getAttribute('aria-label')==='Ordenar por iniciativa'&&caja(s.querySelector('.ic')).width>=14);}
    ok('«Cargar encuentro» en la barra, con title y a la vista',!!Q('.listhead [data-act=encpick]')&&Q('.listhead [data-act=encpick]').checkVisibility()&&/Cargar un encuentro guardado/.test(Q('.listhead [data-act=encpick]').title));
    barra('mapa vacío');
    ok('mapa vacío: el aviso de la lista ofrece cargar un encuentro (aunque no haya ninguno guardado)',!!Q('#list [data-act=encpick]')&&Q('#list [data-act=encpick]').checkVisibility()&&/Todavía no hay encuentros guardados/.test(Q('#list [data-act=encpick]').title));
    if(libro)ok('mapa vacío: la portada del libro tiene «Cargar encuentro» visible de 44 px',!!Q('#cbpenc')&&!Q('#cbpenc').hidden&&Q('#cbpenc button').checkVisibility()&&caja(Q('#cbpenc button')).height>=43.5&&/Cargar encuentro/.test(Q('#cbpenc button').textContent)&&/carga un encuentro guardado/.test(Q('#cbptxt').textContent),Q('#cbptxt').textContent);
    if(completo){
      /* ---- sin encuentros guardados el menú lo dice */
      ok('(no hay encuentros guardados)',PRESETS.length===0);
      await clic('.listhead [data-act=encpick]');
      await cuando('sin encuentros guardados el botón de la barra abre un aviso claro, con salida a los encuentros y «Cerrar»',()=>menuAbierto()&&/Todavía no hay encuentros guardados/.test(Q('#mtmenu .mtq').textContent)&&opciones().length===1&&/Ir a los encuentros/.test(opciones()[0].textContent)&&Q('#mtmenu [data-tac=menucancel]').textContent==='Cerrar',()=>Q('#mtmenu').textContent);
      {const r=caja(Q('#mtmenu')),m=document.elementFromPoint(r.left+r.width/2,r.top+Math.min(20,r.height/2));
        ok('el aviso queda dentro de la pantalla y no lo tapa nada (ni el libro)',r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&!!m&&Q('#mtmenu').contains(m),JSON.stringify(r)+' '+(m&&m.outerHTML.slice(0,80)));}
      kd(Q('#mtmenu'),'Escape');
      await cuando('Esc lo cierra y devuelve el foco al botón de la barra',()=>!menuAbierto()&&document.activeElement===Q('.listhead [data-act=encpick]'),()=>document.activeElement.outerHTML.slice(0,100));
      if(libro){await clic('#cbpenc button');await cuando('el de la portada abre el mismo aviso',()=>menuAbierto()&&/Todavía no hay encuentros guardados/.test(Q('#mtmenu .mtq').textContent));
        kd(Q('#mtmenu'),'Escape');await cuando('y Esc devuelve el foco al de la portada',()=>!menuAbierto()&&document.activeElement===Q('#cbpenc button'),()=>document.activeElement.outerHTML.slice(0,100));}
      /* ---- con encuentros guardados: cargar en el mapa vacío (el de la portada o el de la lista) */
      PRESETS.push(preset('e1','Emboscada orca',['Orco','Orco','Jefe orco']),preset('e2','Lobos',['Lobo','Lobo']));savePresets();render();
      await cuando('el aviso de la lista dice cuántos encuentros hay',()=>/2 encuentros guardados/.test(Q('#list [data-act=encpick]').title));
      const mapa0=state.mapaFoco;
      await clic(libro?'#cbpenc button':'#list [data-act=encpick]');
      await cuando('el menú lista los dos encuentros con su nº de criaturas y «Cancelar»',()=>menuAbierto()&&opciones().length===2&&opciones()[0].textContent==='Emboscada orca · 3 criaturas'&&opciones()[1].textContent==='Lobos · 2 criaturas'&&Q('#mtmenu [data-tac=menucancel]').textContent==='Cancelar',()=>Q('#mtmenu').textContent);
      opciones()[0].click();
      await cuando('elegir uno lo carga en ESTE mapa táctico, y el repetido lleva número',()=>!menuAbierto()&&state.mapaFoco===mapa0&&nombres().join()==='Orco,Orco 2,Jefe orco',()=>nombres()+' '+state.mapaFoco);
      ok('con criaturas, la portada ya no ofrece cargar (la barra sí)',(!libro||Q('#cbpenc').hidden)&&Q('.listhead [data-act=encpick]').checkVisibility());
      barra('con criaturas');
      /* ---- cargar otro desde la barra: se suma, no reemplaza, y sigue numerando */
      await clic('.listhead [data-act=encpick]');
      await cuando('el botón de la barra abre la lista con criaturas en el mapa',()=>menuAbierto()&&opciones().length===2&&Q('#mtmenu [data-tac=menucancel]').textContent==='Cancelar');
      opciones()[0].click();
      await cuando('cargar el mismo encuentro otra vez suma criaturas y las numera sin tocar las que estaban',()=>!menuAbierto()&&nombres().join()==='Orco,Orco 2,Jefe orco,Orco 3,Orco 4,Jefe orco 2',()=>nombres()+'');
      await clic('.listhead [data-act=encpick]');await hasta(()=>opciones().length===2);opciones()[1].click();
      await cuando('un encuentro distinto se suma al final',()=>!menuAbierto()&&nombres().slice(6).join()==='Lobo,Lobo 2',()=>nombres()+'');
      /* ---- el resto de vías de alta */
      const enem=state.factions.find(f=>!f.pc).id,mk=(name,extra)=>({id:uid(),name,factionId:enem,init:10,initBonus:0,hp:5,maxHp:5,temp:0,ac:10,conds:[],notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0,...extra});
      Q('#a-name').value='Troll';Q('#a-qty').value='1';Q('#a-hp').value='5';Q('#a-init').value='10';Q('#a-fac').value=enem;
      Q('#addform').dispatchEvent(new Event('submit',{cancelable:true}));
      await cuando('«Añadir criatura» con el nombre libre lo deja tal cual',()=>nombres().includes('Troll'));
      Q('#a-name').value='Troll';Q('#a-qty').value='1';Q('#a-hp').value='5';Q('#a-init').value='10';Q('#a-fac').value=enem;
      Q('#addform').dispatchEvent(new Event('submit',{cancelable:true}));
      await cuando('«Añadir criatura» con un nombre repetido le pone número (Troll → Troll 2)',()=>nombres().includes('Troll 2')&&nombres().filter(n=>n==='Troll').length===1,()=>nombres()+'');
      Q('#a-name').value='Troll';Q('#a-qty').value='2';Q('#a-hp').value='5';Q('#a-init').value='10';Q('#a-fac').value=enem;
      Q('#addform').dispatchEvent(new Event('submit',{cancelable:true}));
      await cuando('varias a la vez siguen la cuenta (Troll 3 y Troll 4)',()=>nombres().includes('Troll 3')&&nombres().includes('Troll 4'),()=>nombres()+'');
      {const t=state.creatures.find(c=>c.name==='Troll');state.expanded=t.id;render();
        await clic('.row[data-id="'+t.id+'"] [data-act=dup]');
        await cuando('«Duplicar» sigue la cuenta (Troll 5), sin cambiar los que estaban',()=>nombres().includes('Troll 5')&&['Troll','Troll 2','Troll 3','Troll 4'].every(n=>nombres().includes(n)),()=>nombres()+'');}
      commit(()=>{addCreature(mk('Gnoll'));addCreature(mk('Gnoll'));addCreature(mk('Gnoll 2'));addCreature(mk('Lyra',{pcId:'p1'}));addCreature(mk('Lyra',{pcId:'p2'}));});
      ok('addCreature: el nombre repetido se numera, uno ya numerado no se duplica y los personajes del grupo (pcId) no se renombran',nombres().filter(n=>/^Gnoll/.test(n)).join()==='Gnoll,Gnoll 2,Gnoll 3'&&nombres().filter(n=>n==='Lyra').length===2,nombres()+'');
      /* ---- retratos de los personajes jugadores en la tira de turnos */
      const pjf=state.factions.find(f=>f.pc)?.id||(()=>{const f={id:uid(),name:'Jugadores',color:'#3d7bd9',pc:true};state.factions.unshift(f);return f.id;})();
      commit(()=>{addCreature(mk('Lyra Velamar',{factionId:pjf,tpl:'pj:c1',fid:'c1'}));addCreature(mk('Sera',{factionId:pjf,tpl:'pj:c2',fid:'c2'}));});
      const tk=n=>{const c=state.creatures.find(x=>x.name===n);return c&&Q('#rail .tok[data-id="'+c.id+'"]');};
      await cuando('el personaje con retrato lo enseña en la tira de turnos',()=>{const t=tk('Lyra Velamar'),i=t&&t.querySelector('img.dimg');return !!i&&i.src.startsWith('data:image/png')&&t.querySelector('.disc').classList.contains('conimg');},()=>tk('Lyra Velamar')&&tk('Lyra Velamar').outerHTML.slice(0,300));
      ok('y sigue con su inicial debajo (por si no carga)',tk('Lyra Velamar').querySelector('.ini').textContent==='LV');
      ok('sin retrato, el personaje conserva su inicial y no lleva imagen',!!tk('Sera')&&!tk('Sera').querySelector('img')&&tk('Sera').querySelector('.ini').textContent==='S'&&!tk('Sera').querySelector('.disc').classList.contains('conimg'),tk('Sera')&&tk('Sera').outerHTML.slice(0,300));
      ok('las criaturas sin ficha siguen con sus iniciales',tk('Gnoll')&&!tk('Gnoll').querySelector('img')&&tk('Gnoll').querySelector('.ini').textContent==='G');
      /* ---- el jugador no ve «Cargar encuentro» ni puede abrir el menú */
      Store.campaigns.setRol(Store.campaigns.active(),'jugador');render();
      ok('con rol jugador no queda ningún «Cargar encuentro» a la vista y el menú no se abre',QA('[data-act=encpick]').every(b=>!b.checkVisibility())&&mtEncElegir(null)===false&&!menuAbierto());
      state.creatures=[];state.order=[];render();
      ok('ni en el aviso de la lista vacía',!Q('#list [data-act=encpick]'));
      Store.campaigns.setRol(Store.campaigns.active(),'master');render();
    }
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,400));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

/* anchos que la ventana del navegador no deja (el mínimo de Edge sin cabeza ronda los 500 px): la misma página en un marco del ancho pedido (?w=360) */
const MARCO=`<!doctype html><meta charset="utf-8"><body><script>
(async()=>{
  const R={c:[],err:[]},w=+new URLSearchParams(location.search).get('w'),f=document.createElement('iframe');
  f.width=w;f.height=900;f.style.cssText='border:0;display:block';f.src='/__barra.html';document.body.append(f);
  let res=null,i=0;
  for(;i<30000&&!res;i++){await fetch('/__acwait').catch(()=>{});try{const p=f.contentDocument.getElementById('__res');if(p)res=JSON.parse(p.textContent);}catch(e){}}
  if(!res){let d='';try{const W=f.contentWindow,D=f.contentDocument,a=D.getElementById('acctmodal');d=JSON.stringify({it:i,rs:D.readyState,pag:D.documentElement.dataset.page,ac:a&&[a.open,a.hidden],acVisto:W.__acVisto,exp:typeof W.PREFS,comp:W.__R&&W.__R.c.length,ult:W.__R&&W.__R.c.slice(-1)[0],err:(W.__err||[]).slice(0,3),w:W.innerWidth,cls:D.documentElement.className,sb:typeof W.supabase});}catch(e){d='dx '+e;}R.err.push('el marco de '+w+' px no terminó '+d);}else{for(const c of res.c)R.c.push([c[0],c[1],c[2]]);R.err.push(...res.err);}
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__barra.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    if(u==='/__marco.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(MARCO);}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   /* leer antes de la cabecera: una carpeta da 404 */
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

const pasada=(nombre,w,h,completo,pagina='__barra',q='')=>testNav(nombre,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:completo?170000:pagina==='__marco'?700000:150000,intentos:pagina==='__marco'?8:3},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-barra-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,`--window-size=${w},${h}`,'--virtual-time-budget=120000','--dump-dom',`http://127.0.0.1:${port}/${pagina}.html?${completo?'completo=1&':''}${q}`],{maxBuffer:64<<20,timeout:160000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    if(process.env.MIDE)for(const c of R.c)console.log(w+' '+(c[1]?'ok ':'MAL')+' '+c[0]+(c[2]&&(!c[1]||/medida/.test(c[0]))?' → '+c[2]:''));
    if(process.env.MIDE)console.log('ERR',JSON.stringify(R.err));
    for(const e of R.err)if(/no terminó/.test(e))console.warn('DIAG '+e);
    assert.deepEqual(R.err.filter(e=>!/^ResizeObserver loop/.test(e)),[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]+(c[2]?' → '+c[2]:'')),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=(completo?30:11),'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
for(const [w,h] of [[1920,1080],[1024,768],[768,1024],[720,900],[700,900],[600,900],[500,800]])pasada('la barra de iniciativa va en una sola fila a '+w+'×'+h,w,h,false);
for(const w of [320,390])pasada('la barra de iniciativa va en una sola fila a '+w+' px (en un marco)',700,900,false,'__marco','w='+w);
pasada('barra de iniciativa y encuentros guardados, nombres repetidos y retratos, a 1440×900 (libro)',1440,900,true);
pasada('barra de iniciativa y encuentros guardados, nombres repetidos y retratos, en la ventana más estrecha (una columna)',500,844,true);
