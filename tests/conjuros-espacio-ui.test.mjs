// Lanzar conjuros eligiendo el nivel del espacio: en la hoja del personaje y en el panel del combate.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, la parte de navegador se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,testNav} from './lib.mjs';
import {BROWSER,execEdge} from './edge-compartido.mjs';

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
window.__env=[];window.__AppShell={platform:'win32',titlebar(){},mesa:{abrir(){},cerrar(){},enviar(p){window.__env.push(p);},onEstado(f){window.__est=f;}}};localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  try{
    await new Promise(r=>document.readyState==='complete'?r():addEventListener('load',r));
    if(window.__ENTRADA)await window.__ENTRADA.lista;await wait(600);
    {const ac=document.getElementById('acctmodal'),fuera=()=>{if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}};fuera();if(ac)new MutationObserver(fuera).observe(ac,{attributes:true,attributeFilter:['hidden']});await wait(100);}
    document.documentElement.classList.remove('cargando','gate-web');
    PREFS.efectos=false;Store.campaigns.create('La Corona de Ceniza');if(!cpLoaded){cpLoad();cpLoaded=true;}
    const SUP='\\nCon un espacio de conjuro de nivel superior. ';
    setSpells([{n:'Bola de fuego',lv:3,d:'Sufre 8d6 de daño de fuego.'+SUP+'El daño aumenta en 1d6 por cada nivel por encima de 3 que tenga el espacio.',use:'TdS Des.',cls:['Mago'],sch:'EV',rg:'45 m',ct:'Acción',dur:'Instantáneo'},
      {n:'Curar heridas',lv:1,d:'Recupera una cantidad de puntos de golpe igual a 2d8 más tu modificador por aptitud mágica.'+SUP+'La curación aumenta en 2d8 por cada nivel por encima de 1 que tenga el espacio.',use:'Directo',cls:['Mago'],sch:'AB',rg:'Toque',ct:'Acción',dur:'Instantáneo'},
      {n:'Detectar magia',lv:1,d:'Percibes la magia.',use:'Directo',rit:true,conc:true,cls:['Mago'],sch:'AD',rg:'Personal',ct:'Acción',dur:'10 minutos'}]);
    if(!pjCargado)pjLoad();
    PJC.push(Ficha.norm({id:'m1',nombre:'Lyra',origen:'campana',campana:Store.campaigns.active(),ca:12,car:{fue:8,des:14,con:14,int:16,sab:12,car:10},niveles:Array(9).fill({c:'mago',hp:4}),conjuros:['Bola de fuego','Curar heridas','Detectar magia'],magia:{hab:'int',prep:['Bola de fuego','Detectar magia'],sp:['Curar heridas']}}));
    const F=()=>PJC.find(x=>x.id==='m1'),menu=()=>document.getElementById('mtmenu'),ops=()=>[...menu().querySelectorAll('[data-tac="op"]')];
    location.hash='#personajes/m1';await wait(1200);
    const pinta=()=>{const h=document.getElementById('t-mg')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'t-mg'}));h.innerHTML=pjMagiaHTML(F());return h;};
    const fila=n=>[...pinta().querySelectorAll('li.act')].find(l=>l.dataset.n===n);
    ok('la hoja está abierta y ofrece «Lanzar»',pjSel==='m1'&&!!document.querySelector('.pjsheet [data-act="pjsplanza"]'));
    ok('sin lanzar, los dados son los de su nivel',fila('Bola de fuego').querySelector('[data-roll="dmg"]').dataset.ex==='8d6'&&fila('Curar heridas').querySelector('[data-cura]').dataset.ex==='2d8+3');
    fila('Bola de fuego').querySelector('[data-act="pjsplanza"]').click();await wait(100);
    ok('se elige el espacio, con sus dados',!menu().hidden&&ops().map(b=>b.textContent).join('|')==='Nivel 3 · 8d6 · quedan 3|Nivel 4 · 9d6 · quedan 3|Nivel 5 · 10d6 · queda 1');
    ops()[2].click();await wait(200);
    ok('gasta ese espacio y no otro',F().slotsUsados.join()==='0,0,0,0,1,0,0,0,0'&&menu().hidden);
    ok('los dados pasan a ser los de ese nivel',fila('Bola de fuego').querySelector('[data-roll="dmg"]').dataset.ex==='10d6'&&/Espacio de nivel 5/.test(fila('Bola de fuego').textContent));
    fila('Bola de fuego').querySelector('[data-act="pjsplanza"]').click();await wait(100);ok('un nivel sin espacios ya no sale',ops().length===2);menu().querySelector('[data-tac="menucancel"]').click();await wait(50);
    ok('cancelar no gasta nada',F().slotsUsados.join()==='0,0,0,0,1,0,0,0,0');
    fila('Detectar magia').querySelector('[data-act="pjsplanza"]').click();await wait(100);{const L=ops();ok('un ritual, sin gastar espacio',/ritual/.test(L[L.length-1].textContent));L[L.length-1].click();await wait(100);}
    ok('y no lo gasta',F().slotsUsados.join()==='0,0,0,0,1,0,0,0,0');
    // ---- en el combate
    const host=document.createElement('div');document.body.append(host);const panel=()=>{host.innerHTML='<div class="sb" data-who="Lyra">'+spellsHTML(Ficha.comoCombatiente(F()),null)+'</div>';return [...host.querySelectorAll('.spell')].find(d=>/Curar heridas/.test(d.textContent));};
    panel().querySelector('[data-act="cast"]').click();await wait(100);ok('en combate también se elige',ops().length===4&&ops()[1].textContent.startsWith("Nivel 2 · 4d8+3"));ops()[1].click();await wait(200);
    ok('gasta el elegido y cambia los dados',F().slotsUsados[1]===1&&panel().querySelector('[data-cura]').dataset.ex==='4d8+3');
    const r0=state.lastRoll;PREFS.dados3d=false;doRoll(panel().querySelector('[data-cura]'));await wait(6000);ok('una curación no queda como daño por aplicar',state.lastRoll===r0);
    PJC[PJC.indexOf(F())]=Ficha.descansoLargo(F()).f;ok('tras el descanso vuelven los dados de siempre',panel().querySelector('[data-cura]').dataset.ex==='2d8+3');
  }catch(e){R.c.push(['excepción: '+(e&&e.stack||e),false]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

testNav('Lanzar conjuros eligiendo el nivel del espacio',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:90000},async()=>{
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__cjn.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const prof=mkdtempSync(path.join(os.tmpdir(),'hdm-cjn-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1440,900','--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${srv.address().port}/__cjn.html`],{maxBuffer:64<<20,timeout:80000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=13,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
