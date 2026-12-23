// Historial de tiradas: cada tirada que el usuario hace queda apuntada (quién, qué, desglose, total, tipo, marcas y visibilidad) en su clave personal de la
// cuenta combat-tiradas-v1 ({<campaña>: [tiradas]}, bloque «tiradas» de datos_usuario), con un tope de 200 por campaña. Lo apunta la bandeja de dados solo cuando la tirada se resuelve (una cancelada no),
// el camino antiguo con la preferencia apagada (aviso síncrono) y el retorno de la ventana de mesa. El botón del dado de la barra lleva a la
// página «Historial de tiradas» del libro Mesa del máster (#mesa-master/historial, sección #mm-historial; antes el diálogo #histmodal): lista
// por días, filtros por personaje y tipo, contador, «Borrar historial» (con confirmación) y estado vacío.
// También llevan a ella el botón flotante #histfab (en todas las páginas, también en la hoja; insignia con las tiradas de la campaña, oculto en
// la propia página del historial) y «Ver historial» del cartel de la bandeja, que cierra cartel y bandeja sin esperar al cierre automático.
// Mismo arranque que bandeja-dados-ui: motor 3D falso (window.__dadosMotor) que suelta los valores cuando el test quiere.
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

const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},
  niveles:[{c:'mago',hp:6},{c:'mago',hp:4},{c:'mago',hp:4}],hp:10}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const body=()=>document.getElementById('pj-body');
  const rol=async v=>{const s=document.getElementById('pj-rol');if(!s)return;s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);};
  const ib=()=>body().querySelector('.pjsheet [data-roll="pjchk"][data-lbl="Iniciativa"]');
  const M={n:[],roll(notas){this.n.push(notas);return new Promise(r=>{window.__suelta=vals=>r(vals.map(v=>({rolls:v.map(x=>({value:x})),value:v.reduce((a,b)=>a+b,0)})));});}};
  const suelta=async v=>{window.__suelta(v);await wait(60);};
  const esc=async()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await wait(600);};
  const sb=(who,html)=>{const d=document.createElement('div');d.className='sb';d.dataset.who=who;d.innerHTML=html;document.body.append(d);return d;};
  const H=()=>tiradaLee(),ult=()=>H()[H().length-1];
  const D=()=>document.getElementById('mm-historial'),filas=()=>[...D().querySelectorAll('#hist-lista ol.hist-ol > li.hist-f')];
  // la página del historial se ve: estamos en #mesa-master/historial y ni ella ni su libro están ocultos
  const abierta=()=>location.hash==='#mesa-master/historial'&&!!D()&&!D().closest('[hidden]')&&D().getClientRects().length>0;
  const enLibro=()=>{const v=document.getElementById('view-mesa-master');return !!v&&v.contains(document.activeElement);};
  const aLaHoja=async()=>{location.hash='#personajes/c1';await wait(600);};   // «cerrar» el historial: volver a la hoja
  const elige=async(id,v)=>{const s=document.getElementById(id);s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));await wait(60);};
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);
    if(ac)new MutationObserver(()=>{if(!ac.hidden){ac.hidden=true;syncModalOpen();}}).observe(ac,{attributes:true,attributeFilter:['hidden']});
    location.hash='#personajes/c1';await wait(500);await rol('dm');
    window.__dadosMotor=M;Store.root.remove('combat-tiradas-v1');
    ok('al empezar no hay historial',H().length===0);
    const md=+ib().dataset.mod;
    // ---- con la bandeja: se apunta al parar los dados, una sola vez, con quién, qué, desglose y total
    ib().click();await wait(60);
    ok('mientras ruedan no se apunta nada',H().length===0);
    await suelta([[14]]);
    {const e=ult();
      ok('bandeja: una entrada con quién, etiqueta, desglose, total y tipo d20',H().length===1&&e.quien==='Lyra'&&e.etq==='Iniciativa'&&e.det.startsWith('d20: 14')&&e.total===14+md&&e.tipo==='d20'&&!e.nat20&&!e.nat1&&Number.isFinite(e.t));
      ok('desde la hoja, el cartel no repite el nombre («Iniciativa · d20: 14») y el historial sí lo guarda',document.querySelector('#dresul .dresul-l').textContent.startsWith('Iniciativa · d20: 14')&&!/Lyra/.test(document.querySelector('#dresul .dresul-l').textContent)&&e.quien==='Lyra');}
    await esc();
    // ---- cancelada (Esc mientras ruedan): no se apunta
    ib().click();await wait(60);await esc();
    ok('una tirada cancelada no se apunta',H().length===1);
    // ---- clic repetido en el mismo botón: se ignora y no se apunta dos veces
    ib().click();await wait(60);ib().click();await wait(60);await suelta([[20]]);
    ok('20 natural: una sola entrada más, marcada nat20',H().length===2&&ult().nat20===true&&ult().total===20+md);
    await esc();
    // ---- cansancio y ventaja: marcas
    {const x=sb('Trasgo','<button type="button" data-roll="chk" data-mod="2" data-pen="-2" data-lbl="prueba de FUE">+2</button>');state.adv=1;
      x.querySelector('button').click();await wait(60);await suelta([[14,9]]);
      const e=ult();
      ok('ventaja y cansancio: quién y etiqueta separados, desglose de los dos dados y marcas',e.quien==='Trasgo'&&e.etq==='prueba de FUE'&&e.det.startsWith('d20: 14 / 9 → 14')&&e.total===14&&e.marcas.includes('ventaja')&&e.marcas.includes('cansancio'));
      ok('en el combate el cartel sí lleva el nombre («Trasgo · prueba de FUE · …»)',document.querySelector('#dresul .dresul-l').textContent.startsWith('Trasgo · prueba de FUE · d20'));
      state.adv=0;await esc();
      // ---- daño
      x.innerHTML='<button type="button" data-roll="dmg" data-ex="2d6+3" data-ty="">2d6+3</button>';
      x.querySelector('button').click();await wait(60);await suelta([[4,5]]);
      const d=ult();
      ok('daño: tipo daño, total 12 y «2d6: 4 + 5 + 3»',H().length===4&&d.tipo==='daño'&&d.total===12&&d.det==='2d6: 4 + 5 + 3'&&d.quien==='Trasgo');
      await esc();
      // ---- preferencia apagada: el camino antiguo también apunta
      const c=document.getElementById('pf-dados');c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}));await wait(50);
      ib().click();await wait(60);
      ok('apagada: la prueba de la hoja se apunta en el acto',PREFS.bandejaDados===false&&H().length===5&&ult().quien==='Lyra'&&ult().etq==='Iniciativa'&&ult().det.startsWith('d20: ')&&ult().tipo==='d20');
      x.querySelector('button').click();await wait(60);
      const d2=ult(),dd=d2.det.match(/^2d6: (\\d) \\+ (\\d) \\+ 3$/);
      ok('apagada: el daño se apunta con el mismo desglose que la bandeja',H().length===6&&d2.tipo==='daño'&&!!dd&&d2.total===+dd[1]+ +dd[2]+3);
      grDadosDado(20);await wait(60);
      ok('apagada: el d20 rápido también',H().length===7&&ult().etq==='d20'&&ult().quien===''&&ult().tipo==='d20');
      c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));await wait(50);
      x.remove();}
    // ---- retorno de la ventana de mesa
    MS.tq={quien:'Lyra',etq:'Atletismo',tipo:'d20',marcas:[]};mesaResultado({total:17,notacion:'1d20+3',dados:[14],mod:3});
    ok('mesa: la tirada de la ficha vuelve y se apunta con quién y etiqueta',H().length===8&&ult().quien==='Lyra'&&ult().etq==='Atletismo'&&ult().total===17&&ult().tipo==='d20'&&!MS.tq);
    mesaResultado({total:9,notacion:'2d4+1',dados:[3,5],mod:1});
    ok('mesa: la escrita en el panel, con la notación como etiqueta',H().length===9&&ult().etq==='2d4+1'&&ult().total===9&&ult().tipo==='otra');
    // ---- el botón de la barra lleva a la página del historial (libro Mesa del máster)
    PREFS.efectos=false;   // el cambio de libro va sin el efecto de cierre y apertura, en el acto
    {const b=document.getElementById('histbtn');
      ok('el botón de la barra tiene nombre accesible',!!b&&b.getAttribute('aria-label')==='Historial de tiradas'&&b.closest('.bar .nav'));
      b.click();await wait(600);
      ok('lleva a la página del historial (#mesa-master/historial), sin diálogo modal',abierta()&&!document.body.classList.contains('modal-open'));
      ok('el foco entra en la página abierta del libro',enLibro());
      ok('una fila por tirada, en una lista <ol>, de la más reciente a la más antigua',filas().length===9&&/2d4\\+1/.test(filas()[0].textContent)&&/Iniciativa/.test(filas()[8].textContent));
      ok('cabecera del día: «Hoy»',D().querySelector('.hist-dia > h3').textContent==='Hoy');
      ok('contador',document.getElementById('hist-n').textContent==='9 tiradas');
      const f0=filas()[1];
      ok('fila: hora HH:MM, «quién · qué», desglose y total',/^\\d\\d:\\d\\d$/.test(f0.querySelector('time').textContent)&&f0.querySelector('.hist-q b').textContent==='Lyra · Atletismo'&&/1d20\\+3/.test(f0.querySelector('.hist-q small').textContent)&&f0.querySelector('.hist-t').textContent.startsWith('17'));
      ok('el 20 natural va destacado',filas().filter(f=>f.classList.contains('nat20')).length===H().filter(e=>e.nat20).length&&filas()[7].classList.contains('nat20'));   // las del camino antiguo son al azar: también pueden salir 20
      // ---- filtros
      const qs=[...document.querySelectorAll('#hist-quien option')].map(o=>o.value);
      ok('el filtro de personaje lista «Todos» y los que aparecen',qs.join('|')==='|Lyra|Trasgo');
      await elige('hist-quien','Trasgo');
      ok('filtro por personaje',filas().length===3&&filas().every(f=>f.querySelector('.hist-q b').textContent.startsWith('Trasgo'))&&document.getElementById('hist-n').textContent==='3 tiradas');
      await elige('hist-tipo','daño');
      ok('filtro por personaje y tipo',filas().length===2&&document.getElementById('hist-n').textContent==='2 tiradas');
      await elige('hist-quien','');
      ok('filtro solo por tipo',filas().length===2);
      await elige('hist-tipo','d20');
      ok('filtro d20',filas().length===6);
      await elige('hist-tipo','');
      // ---- con la página abierta, una tirada nueva aparece sola
      tiradaRegistra({quien:'Borin',etq:'Sigilo',det:'d20 1 + 4',total:5,nat1:true,tipo:'d20'});await wait(60);
      ok('con la página abierta la lista se actualiza sola',filas().length===10&&filas()[0].classList.contains('nat1')&&[...document.querySelectorAll('#hist-quien option')].some(o=>o.value==='Borin'));
      // ---- borrar (con confirmación)
      document.getElementById('hist-borrar').click();await wait(150);
      const ask=document.querySelector('dialog.ask');
      ok('«Borrar historial» pide confirmación',!!ask&&ask.open);
      ask.querySelector('button.btn.ghost').click();await wait(150);
      ok('cancelar la confirmación no borra nada',H().length===10&&filas().length===10);
      document.getElementById('hist-borrar').click();await wait(150);
      document.querySelector('dialog.ask button[type="submit"]').click();await wait(150);
      ok('confirmar lo vacía y enseña el estado vacío',H().length===0&&filas().length===0&&/Aún no hay tiradas/.test(document.getElementById('hist-lista').textContent)&&document.getElementById('hist-n').textContent==='0 tiradas');
      ok('sin historial, «Borrar historial» queda desactivado',document.getElementById('hist-borrar').disabled);
      await aLaHoja();
      ok('al volver a la hoja la página del historial deja de verse',!abierta()&&!D().getClientRects().length);}
    // ---- botón flotante: en la hoja del personaje (sin la barra del combate), con la insignia de las tiradas de la campaña
    {const f=document.getElementById('histfab'),n=()=>f.querySelector('.histfab-n'),r=f&&f.getBoundingClientRect();
      ok('el botón flotante se ve en la hoja, fijo abajo a la derecha (v1.147.0), con nombre accesible',!!f&&getComputedStyle(f).position==='fixed'&&getComputedStyle(f).display!=='none'
        &&innerWidth-r.right<40&&innerHeight-r.bottom<40&&r.width>=44&&r.height>=44&&/^Historial de tiradas/.test(f.getAttribute('aria-label')));
      ok('sin tiradas, sin insignia',n().hidden);
      tiradaRegistra({quien:'Lyra',etq:'a',det:'d20 3',total:3,tipo:'d20'});tiradaRegistra({quien:'Lyra',etq:'b',det:'d20 4',total:4,tipo:'d20'});
      ok('la insignia cuenta las tiradas de la campaña',!n().hidden&&n().textContent==='2'&&/\\(2 tiradas\\)/.test(f.getAttribute('aria-label')));
      for(let i=0;i<120;i++)tiradaRegistra({etq:'x'+i,det:'d6 1',total:1,tipo:'otra'});
      ok('la insignia se queda en «99+»',n().textContent==='99+');
      f.click();await wait(600);
      ok('el botón flotante lleva a la página del historial',abierta());
      ok('en la propia página del historial el botón flotante no se ve',getComputedStyle(f).display==='none');
      ok('la página dice dónde se guarda',document.getElementById('hist-h').textContent==='Historial de tiradas'&&/Se guarda en tu cuenta, por campaña \\(últimas 200\\)\\./.test(document.getElementById('hist-nota').textContent)&&!/dispositivo/.test(document.getElementById('hist-nota').textContent));
      ok('sin campaña de la cuenta no hay interruptor de visibilidad (nadie más las puede ver)',document.getElementById('hist-vis').hidden);
      await aLaHoja();
      ok('de vuelta en la hoja el botón flotante vuelve',getComputedStyle(f).display!=='none');
      // ---- «Ver historial» desde el cartel de la bandeja
      window.__dadosResMs=1200;
      ib().click();await wait(60);await suelta([[11]]);
      const hb=document.querySelector('#dresul .dresul-hist');
      ok('el cartel lleva «Ver historial» (un botón)',!!hb&&hb.tagName==='BUTTON'&&/Ver historial/.test(hb.textContent));
      hb.click();await wait(600);
      ok('«Ver historial» lleva a la página del historial y se van cartel y bandeja',abierta()&&!document.getElementById('dresul').classList.contains('ve')&&!document.getElementById('dbandeja').classList.contains('abierta'));
      ok('… con la tirada recién hecha arriba',/Lyra · Iniciativa/.test(filas()[0].textContent));
      await wait(1200);
      ok('el cierre automático del cartel queda cancelado: la página sigue abierta con el foco',abierta()&&enLibro());
      await aLaHoja();
      delete window.__dadosResMs;
      Store.root.remove('combat-tiradas-v1');histFabPinta();}
    // ---- tope de 200 por campaña: se descartan las más antiguas (y se conserva el orden aunque coincida la hora)
    for(let i=0;i<210;i++)tiradaRegistra({etq:'n'+i,det:'d6 1',total:1,tipo:'otra'});
    ok('tope de 200 entradas, se van las más antiguas',H().length===200&&H()[0].etq==='n10'&&ult().etq==='n209');
    Store.root.remove('combat-tiradas-v1');
    // ---- por campaña: cambiar de campaña no mezcla
    {tiradaRegistra({quien:'Lyra',etq:'local',det:'d20 3',total:3,tipo:'d20'});
      const id=Store.campaigns.create('Otra',{aparte:true});Store.campaigns.select(id);
      ok('otra campaña empieza sin historial',H().length===0);
      tiradaRegistra({quien:'Kael',etq:'otra',det:'d20 8',total:8,tipo:'d20'});
      ok('se guarda en el bloque personal, bajo el id de esa campaña',(()=>{const b=JSON.parse(Store.root.get('combat-tiradas-v1')||'{}');return Object.keys(b).sort().join()===['local',id].sort().join()&&b[id].length===1&&b.local.length===1;})());
      Store.campaigns.select('local');
      ok('de vuelta en la primera, solo sus tiradas',H().length===1&&H()[0].etq==='local');
      Store.campaigns.remove(id);}
    ok('el historial va en la sincronización con la cuenta (bloque tiradas) y ya no hay clave local por campaña',SYNC_KEYS.tiradas==='combat-tiradas-v1'&&!Object.values(SYNC_KEYS).includes('camp-tiradas-v1'));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__historial.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('historial de tiradas: se apunta cada tirada resuelta (con y sin bandeja, y la de la mesa), por campaña y con tope; la página del historial lista, filtra y borra',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-historial-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__historial.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=35,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
