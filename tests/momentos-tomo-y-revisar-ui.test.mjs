// En el navegador, con la app de escritorio simulada: los momentos del combate en la mesa, «Anteriormente en…», los atajos, el tomo y los libros en PDF, y el botón «Revisar».
// Lo que más importa: que a la mesa y al PDF solo llegue lo publicado. Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,testNav} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const mk=(id,name,fac,extra={})=>({id,name,factionId:fac,init:10,initBonus:0,hp:10,maxHp:10,temp:0,ac:12,conds:[],notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0,...extra});
const EV={lista:[],hecho:{},descartado:{},retorno:{},pend:[],reloj:{acum:0,corre:false,desde:0}};
const ESTADO={example:false,factions:[{id:'pj',name:'Jugadores',color:'#3d7bd9',pc:true},{id:'al',name:'Aliados',color:'#3fa266',pc:false},{id:'en',name:'Enemigos',color:'#d0453c',pc:false}],
  creatures:[mk('a1','Lía','pj'),mk('a2','Strahd, señor de Barovia','en'),mk('a3','ESPIA-OCULTO','en',{oculto:true})],
  order:['a1','a2','a3'],active:true,turnIdx:0,round:3,total:3,skipDead:true,tickDur:true,hpRoll:false,hpMode:'media',iniMode:'tirada',autoRecharge:true,adv:0,lastRoll:null,log:[],expanded:null,ev:EV,
  mapasTacticos:[{id:'m1',nombre:'Cripta'}],mapaFoco:'m1',mapasDormidos:{},mapa:{cols:24,filas:13}};
const nota=o=>({visibilidad:'dm',texto:'',creado:1,...o});
const LIBROS={i1:[{id:'a',t:'La balada del molino',x:'Ardió el molino,\nardió por dentro,\ny nadie cantaba.'}]};
const STORE={'combat-tracker-v1':ESTADO,
  'camp-fichas-v1':[{v:1,id:'f1',nombre:'Lía',origen:'campana',estado:'activo',especie:'Humano',niveles:[{c:'bardo',pg:10}],hp:10,inventario:[{id:'i1',n:'Cancionero',q:1,lib:true}],libros:LIBROS}],
  'mesa-plantillas-v1':[{id:'x',nombre:'Taberna',esc:{nombre:'Taberna',capas:[]}},{id:'y',nombre:'Bosque',esc:{nombre:'Bosque',capas:[]}}],
  'camp-notes-v1':{v:3,items:[nota({id:'npc1',tipo:'npc',nombre:'Traidor oculto',texto:'SECRETO-NPC',campos:{secreto:'SECRETO-2'}}),nota({id:'npc2',tipo:'npc',nombre:'Sildar',texto:'SECRETO-3',campos:{publico:'Un caballero.'}}),
    nota({id:'s1',tipo:'sesion',nombre:'La cueva',texto:'SECRETO-PLAN',campos:{estado:'jugada',fecha:'2026-01-08',resumen:'SECRETO-DM',publico:'Encontraron a [[Sildar]] malherido.\n:::para Lía\nSECRETO-LIA\n:::\nDespués siguieron el rastro.',escenas:[]}}),
    nota({id:'s2',tipo:'sesion',nombre:'SECRETO-FUTURO',texto:'SECRETO-PLAN',campos:{estado:'planeada',publico:'SECRETO-4',escenas:[]}})]}};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));window.__env=[];window.__pdf=[];
window.__AppShell={platform:'win32',titlebar(){},mesa:{abrir(){},cerrar(){},enviar(p){window.__env.push(JSON.parse(JSON.stringify(p)));},onEstado(f){window.__est=f;}},
  pdf:{guardar:async d=>{window.__pdf.push(d);return {ok:true,paginas:3};}},atajos:{leer:async()=>({on:true,teclas:{telon:'F13'},ocupadas:['telon']}),guardar:async c=>({...c,ocupadas:[]}),revisa:async t=>({ok:t!=='Control+KeyC',tecla:t}),pausa(v){window.__pausa=v;},alPulsar(f){window.__pulsa=f;}}};
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]),$1=s=>document.querySelector(s);
  // con tiempo virtual los temporizadores corren más que el navegador (el «close» de un diálogo llega en tiempo real): el fetch de cada vuelta (un 404) frena el reloj
  const hasta=async(f,n=60)=>{for(let i=0;i<n*10;i++){if(f())return true;await fetch('/__espera').catch(()=>{});await wait(10);}return false;};
  const manda=q=>__env.filter(p=>p.tipo==='momento'&&(!q||p.q===q)),limpio=x=>!/SECRETO|Traidor|ESPIA/.test(JSON.stringify(x));
  try{
    ok('los módulos de la app cargan',await hasta(()=>window.__Momentos&&window.__Anteriormente&&window.__Tomo&&window.__Atajos&&window.__est));
    __est([1]);await wait(200);
    /* momentos */
    __Momentos.presenta('a2');await wait(100);
    ok('presentar manda el nombre y el título',manda('jefe').length===1&&manda('jefe')[0].n==='Strahd'&&manda('jefe')[0].sub==='Señor de Barovia');
    __Momentos.accion('critico');ok('¡Crítico! a mano',manda('critico').length===1);
    __env.length=0;commit(()=>{get('a2').hp=0;});await wait(100);ok('caer el enemigo no es la victoria',!manda().length);
    /* atajos */
    await hasta(()=>acBloqueado(),20);__env.length=0;__pulsa('telon');await wait(150);ok('con el acceso cerrado los atajos no hacen nada',!__env.some(p=>p.tipo==='telon'));
    {const ac=document.getElementById('acctmodal');if(ac.open||!ac.hidden){try{ac.close();}catch{}ac.hidden=true;syncModalOpen();}document.documentElement.classList.remove('gate-web','cargando');await wait(100);}   // sin sesión real, el acceso tapa la app y no deja enfocar nada
    __env.length=0;__pulsa('telon');await wait(150);ok('el atajo del telón lo baja',__env.some(p=>p.tipo==='telon'&&p.activo));__pulsa('telon');await wait(150);
    const t0=state.turnIdx;__pulsa('turno');await wait(200);ok('el atajo del turno lo pasa',state.turnIdx!==t0||state.round!==3);
    __env.length=0;__pulsa('escena');await wait(300);__pulsa('escena');await wait(300);
    ok('el atajo de escena recorre las guardadas',JSON.stringify(__env.filter(p=>p.tipo==='escena').map(p=>p.nombre))==='["Taberna","Bosque"]');
    __pulsa('constructor');
    __Atajos.abre();await wait(200);ok('una combinación ocupada se avisa',/otro programa/.test($1('.at-dlg').textContent));
    $1('[data-at=capta][data-k=mudo]').click();ok('al elegir otra, los atajos se sueltan',window.__pausa===true);
    $1('.at-dlg').dispatchEvent(new KeyboardEvent('keydown',{code:'F14',key:'F14',bubbles:true}));await wait(200);ok('y se guarda la nueva',$1('[data-at=capta][data-k=mudo]').textContent==='F14'&&window.__pausa===false);
    $1('[data-at=x]').click();await wait(100);
    /* Anteriormente en… */
    __env.length=0;__Anteriormente.abre();await wait(300);ok('el guion sale de lo publicado',/rastro/.test($1('.an-lista').innerHTML));$1('[data-an=mesa]').click();await wait(300);
    for(let i=0;i<12&&$1('[data-an=sig]');i++){$1('[data-an=sig]').click();await wait(150);}
    ok('se manda la capa «relato»',__env.some(p=>p.tipo==='escena'&&p.capas.some(c=>c.tipo==='relato'&&/Sildar/.test(c.t))));ok('sin nada del máster ni lo reservado',limpio(__env));$1('[data-an=x]').click();await wait(100);
    /* el tomo y los libros */
    __Tomo.abre();ok('el tomo se prepara',await hasta(()=>$1('.to-dlg [data-to=ok]')));$1('[data-to=ok]').click();await wait(300);
    ok('el tomo lleva el capítulo, el grupo y el PNJ',__pdf.length===1&&__pdf[0].secs.includes('cap1')&&__pdf[0].secs.includes('grupo')&&__pdf[0].secs.includes('pnj')&&/Un caballero/.test(__pdf[0].html));
    ok('y nada que no esté publicado',limpio(__pdf));ok('ni lo que un personaje escribe en sus libros',!/balada/i.test(__pdf[0].html));ok('al guardarlo se cierra',await hasta(()=>!$1('.to-dlg')));
    location.hash='#personajes/f1';ok('la hoja abre con su libro',await hasta(()=>$1('[data-act=pjlibabrir]')));$1('[data-act=pjlibabrir]').click();await wait(200);$1('[data-act=pjlibpdf]').click();await wait(200);$1('[data-to=ok]').click();await wait(300);
    ok('un libro del inventario sale en su PDF',__pdf.length===2&&/class="ve"/.test(__pdf[1].html)&&__pdf[1].nombre==='Cancionero');$1('#pjmodal [data-act=pjclose]').click();
    /* Revisar */
    window.__pide=[];window.SB={functions:{invoke:async(f,o)=>{__pide.push([f,o.body]);return __resp(o.body);}}};window.SB_USER={id:'u'};
    location.hash='#campana/sesion/s1';const pes=()=>[...document.querySelectorAll('#cp-det button')].find(b=>/^Para los jugadores/.test(b.textContent.trim()));ok('la sesión abre',await hasta(pes),location.hash+' '+[...document.querySelectorAll('#cp-det button')].map(b=>b.textContent.trim()).join('|').slice(0,300));pes().click();await wait(300);
    const ta=()=>$1('#cp-det textarea[data-cpf="campos.publico"]'),abre=async r=>{await hasta(()=>!$1('.rv-dlg'));window.__resp=r;await hasta(()=>{const t=ta();if(!t)return false;t.blur();t.focus();return $1('.rv-btn');});$1('.rv-btn').click();await hasta(()=>$1('.rv-dlg')&&!$1('.rv-dlg').hasAttribute('aria-busy'));},est=()=>$1('.rv-est').textContent,antes=ta().value;
    await abre(()=>({error:{context:new Response('',{status:404})}}));ok('sin desplegar, dice qué falta y no deja aceptar',/Falta conectar/.test(est())&&$1('[data-rv=ok]').disabled);$1('[data-rv=x]').click();await wait(50);
    await abre(b=>({data:{partes:b.partes.map(p=>p.toUpperCase())}}));ok('avisa de un enlace cambiado',/Se han perdido enlaces: \\[\\[Sildar\\]\\]/.test($1('.rv-av').textContent));$1('[data-rv=x]').click();await wait(50);
    ok('descartar no cambia nada',ta().value===antes&&cpGet('s1').campos.publico===antes);
    await abre(b=>({data:{partes:b.partes.map(p=>p.replace('Después','Luego'))}}));
    ok('las marcas de fragmento no viajan',__pide.every(p=>p[0]==='revisar-texto'&&!JSON.stringify(p[1]).includes(':::')));
    $1('[data-rv=ok]').click();await hasta(()=>cpGet('s1').campos.publico!==antes);ok('aceptar lo guarda, con lo reservado en su sitio',cpGet('s1').campos.publico===antes.replace('Después','Luego')&&/:::para Lía\\nSECRETO-LIA\\n:::/.test(antes));
    /* victoria: al terminar el combate sin enemigos en pie */
    location.hash='#combate';await wait(500);commit(()=>{get('a3').hp=0;});MS_PON();await wait(300);__env.length=0;
    commit(()=>{state.summary=mkSummary();state.active=false;});await wait(300);ok('la victoria sale sola donde se veía el combate',manda('victoria').length===1);
    ok('de la criatura oculta no sale nada',!/ESPIA/.test(JSON.stringify(manda())));
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
function MS_PON(){mesaVivaEdita(1,null,{nombre:'Combate',capas:[{tipo:'iniciativa',id:'ini',x:0,y:0,w:100,h:100,visible:true}]});render();}
</script>`;
function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__momentos.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=u==='/mesa.html'?path.join(ROOT,'desktop/mesa.html'):path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}
testNav('momentos, «Anteriormente en…», atajos, tomo, libros en PDF y «Revisar»',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-mom-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--mute-audio','--disable-gpu','--no-first-run','--no-default-browser-check','--window-size=1440,900',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__momentos.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=25,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
