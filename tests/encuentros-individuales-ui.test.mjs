// Encuentros «individuales» (los de la campaña «local», BASE, vistos desde otra campaña), en el navegador (tanda 3 de la partida sin terminar):
//  - activa = «local»: la lista de Encuentros es la de siempre (sin cabeceras) y partidasPendientes solo trae las de la campaña;
//  - activa = otra campaña con encuentros en «local» (como la web, que oculta «local»): dos grupos con cabecera («De la campaña» e «Individuales»);
//    el individual se abre en solo lectura, «Cargar al combate» carga sus criaturas y las filas con partida dicen «en curso · ronda N»;
//  - partidasPendientes trae origen:'individual'; retomar uno temporal lo MUEVE (mismo id, sale de «local»), uno a mano lo COPIA (id nuevo, el de
//    «local» se queda sin `partida`) y un retomar que falla no toca «local»; mtEncElegir lista los individuales tras las plantillas;
//  - el jugador no ve nada de esto.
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

/* antes de cargar la página: los encuentros de «local» (como los baja la cuenta en la clave de BASE) y, con ?otra, otra campaña activa con los suyos */
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();
(()=>{const T0=Date.now(),otra=/otra/.test(location.search);
  const cr=(id,name)=>({id,name,factionId:'en',init:10,initBonus:0,hp:10,maxHp:10,temp:0,ac:12,conds:[],notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0});
  const foto=(nombre,ronda,cs,ts)=>({v:1,ts,nombre,creatures:cs,order:cs.map(c=>c.id),active:true,turnIdx:0,round:ronda,total:4,log:[{r:ronda,msg:'Ronda '+ronda,round:true}],ev:null,factions:[{id:'en',name:'Enemigos',color:'#d0453c',pc:false}]});
  const it=(name,hp,ac)=>({tpl:null,name,fname:'Enemigos',fcolor:'#d0453c',maxHp:hp,ac,initBonus:1,notes:''});
  localStorage.setItem('combat-presets-v1',JSON.stringify([
    {id:'i1',n:'Trasgos del Mac',items:[it('Trasgo 1',7,15),it('Trasgo 2',7,15)],eventos:[]},
    {id:'i2',n:'Lobos del Mac',items:[it('Lobo 1',11,13),it('Lobo 2',11,13)],eventos:[],auto:true,partida:foto('Lobos del Mac',4,[cr('w1','Lobo 1'),cr('w2','Lobo 2')],T0-60000)},
    {id:'i3',n:'Orcos a mano del Mac',items:[it('Orco',15,13)],eventos:[],partida:foto('Orcos a mano del Mac',2,[cr('o1','Orco')],T0-30000)},
    {id:'i4',n:'Repetida',items:[],eventos:[],auto:true,partida:foto('Repetida',1,[cr('w1','Lobo 1')],T0-200000)},
    {n:'Sin id',items:[]}]));
  if(otra){
    localStorage.setItem('combat-campaigns-v1',JSON.stringify({v:1,active:'cotra',defRev:1,list:[{id:'local',nombre:'',creado:1,sinNombre:true},{id:'cotra',nombre:'La Costa',creado:2,tipo:'campana',estado:'abierta'}]}));
    localStorage.setItem('camp:cotra:combat-presets-v1',JSON.stringify([{id:'c1',n:'Bandidos de la campaña',items:[it('Bandido',11,12)],eventos:[]}]));
  }else localStorage.setItem('combat-campaigns-v1',JSON.stringify({v:1,active:'local',defRev:1,list:[{id:'local',nombre:'Mesa del Mac',creado:1,sinNombre:false}]}));
  window.__BASE0=localStorage.getItem('combat-presets-v1');
})();
location.hash='#combate';</script>`;

const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n,!!v,x]),Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)];
  const hasta=async fn=>{for(let i=0;i<400;i++){try{if(fn())return true;}catch(e){}await wait(15);}return false;};
  const cuando=async(n,fn,dx)=>{const v=await hasta(fn);ok(n,v,v?'':(()=>{try{return dx?dx():'';}catch(e){return 'dx: '+e;}})());return v;};
  const vis=e=>!!e&&e.checkVisibility();
  const menuAbierto=()=>!Q('#mtmenu').hidden,opciones=()=>QA('#mtmenu [data-tac=op]').map(o=>o.textContent);
  const foco=()=>state.mapasTacticos.find(m=>m.id===state.mapaFoco);
  const nombres=()=>state.creatures.map(c=>c.name).sort().join();
  const toastTxt=()=>Q('#toast').textContent;
  const base=()=>JSON.parse(localStorage.getItem('combat-presets-v1')||'[]'),baseIds=()=>base().filter(p=>p&&p.id).map(p=>p.id).join();
  const filas=()=>QA('#ep-list > li'),grupos=()=>QA('#ep-list .eplist-grupo').map(li=>li.textContent);
  const fila=id=>Q('#ep-list a[href="#campana/encuentros/'+id+'"]');
  const det=()=>Q('#ep-det');
  const editables='[data-epf],[data-epr],[data-epg],[data-eve],[data-evr],[data-evq],[data-epgen],#ep-q';
  const dx=()=>JSON.stringify({activa:Store.campaigns.active(),presets:PRESETS.map(p=>[p.id,p.n,!!p.auto,!!p.partida]),base:base().map(p=>[p.id,p.n,!!p.auto,!!p.partida]),mapas:state.mapasTacticos.map(m=>[m.id,m.nombre,m.encId]),foco:state.mapaFoco,cr:nombres()});
  const otra=/otra/.test(location.search);
  try{
    ${ACCESO_JS}await window.__acEsperar();
    await cuando('el combate se pinta',()=>document.documentElement.dataset.page==='combate'&&!!Q('#list')&&!!Q('#mtnew'));
    PREFS.efectos=false;PREFS.bandejaDados=false;
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=document.getElementById('intro');if(it)it.hidden=true;await wait(300);}
    ok('(máster)',!esJug());
    if(!otra){
      /* ---- activa = «local»: todo como antes */
      ok('activa = «local» y sin individuales',Store.campaigns.active()===Store.campaigns.BASE&&presetsIndividuales().length===0,dx());
      ok('partidasPendientes solo trae las de la campaña',(()=>{const l=partidasPendientes();return l.length===3&&l.every(x=>x.origen==='campana')&&l.map(x=>x.preset.id).sort().join()==='i2,i3,i4';})(),JSON.stringify(partidasPendientes().map(x=>[x.preset.id,x.origen])));
      location.hash='#campana/encuentros';
      await cuando('la lista de Encuentros sale con todos los encuentros',()=>vis(Q('#view-encuentros'))&&QA('#ep-list a[href]').length===PRESETS.length&&PRESETS.length===5,dx);
      ok('sin cabeceras de grupo: cada fila es un enlace, como siempre',grupos().length===0&&filas().every(li=>!!li.querySelector('a[href]')));
      ok('la fila con partida dice «en curso · ronda 4»',/en curso · ronda 4/.test(fila('i2').querySelector('small').textContent)&&!/en curso/.test(fila('i1').textContent),fila('i2')&&fila('i2').textContent);
      location.hash='#combate';await wait(300);
      ok('mtEncElegir abre el menú',mtEncElegir(null)===true&&menuAbierto());
      ok('ninguna opción es «individual»',opciones().length>0&&!opciones().some(t=>/individual/.test(t)),opciones().join(' | '));
      mtMenuCierra(false);
    }else{
      /* ---- activa = otra campaña, con encuentros en «local» */
      ok('activa = otra campaña',Store.campaigns.active()==='cotra'&&PRESETS.length===1&&PRESETS[0].id==='c1',dx());
      ok('presetsIndividuales: los de «local» con id e items (copia, sin el que no tiene id)',(()=>{const l=presetsIndividuales();return l.map(p=>p.id).join()==='i1,i2,i3,i4'&&l!==presetsIndividuales()&&l[0]!==presetsIndividuales()[0];})(),JSON.stringify(presetsIndividuales().map(p=>p.id)));
      ok('leerlos no cambia nada en «local»',localStorage.getItem('combat-presets-v1')===window.__BASE0);
      ok('partidasPendientes trae las individuales con origen:\\'individual\\'',(()=>{const l=partidasPendientes();return l.length===3&&l.every(x=>x.origen==='individual')&&l.map(x=>x.preset.id).sort().join()==='i2,i3,i4';})(),JSON.stringify(partidasPendientes().map(x=>[x.preset.id,x.origen])));
      /* lista con dos grupos */
      location.hash='#campana/encuentros';
      await cuando('la lista de Encuentros tiene dos grupos con cabecera: «De la campaña» e «Individuales»',()=>vis(Q('#view-encuentros'))&&grupos().join('|')==='De la campaña|Individuales',()=>Q('#ep-list').innerHTML.slice(0,400));
      ok('las cabeceras no son enlaces y van primero en su grupo',QA('#ep-list .eplist-grupo').every(li=>!li.querySelector('a'))&&filas()[0].classList.contains('eplist-grupo')&&filas()[2].classList.contains('eplist-grupo'),filas().map(li=>li.className||li.textContent.slice(0,20)).join(' | '));
      ok('la campaña tiene su fila y los individuales las suyas, en orden y con su enlace',!!fila('c1')&&filas().indexOf(fila('c1').closest('li'))===1&&['i1','i2','i3','i4'].every((id,k)=>fila(id)&&filas().indexOf(fila(id).closest('li'))===3+k));
      ok('las filas con partida dicen «en curso · ronda N»',/en curso · ronda 4/.test(fila('i2').textContent)&&/en curso · ronda 2/.test(fila('i3').textContent)&&!/en curso/.test(fila('i1').textContent)&&!/en curso/.test(fila('c1').textContent));
      /* detalle de un individual: solo lectura */
      location.hash='#campana/encuentros/i1';
      await cuando('abrir un individual enseña su detalle de solo lectura',()=>!!det().querySelector('[data-epind]')&&/Encuentro individual: es tuyo y vale en todas tus campañas/.test(det().textContent)&&/Trasgos del Mac/.test(det().textContent),()=>det().innerHTML.slice(0,300));
      ok('sin controles editables',!det().querySelector(editables)&&!det().querySelector('[data-act=epsave],[data-act=epdel],[data-act=epgen],[data-act=eprm]'),det().innerHTML.slice(0,300));
      ok('las criaturas con su bando y cantidad',(()=>{const t=det().querySelector('.eptab');return !!t&&/Trasgo/.test(t.textContent)&&/Enemigos/.test(t.textContent)&&[...t.querySelectorAll('tbody tr')].length===1&&t.querySelector('tbody tr td:nth-child(3)').textContent==='2';})());
      ok('«Cargar al combate» sí, «Retomar» no (no tiene partida)',!!det().querySelector('[data-act=cpencloadind][data-id=i1]')&&!det().querySelector('[data-act=retomarid]'));
      ok('marcado solo en su grupo',QA('#ep-list [aria-current]').length===1&&QA('#ep-list [aria-current]')[0]===fila('i1'));
      det().querySelector('[data-act=cpencloadind]').click();
      await cuando('«Cargar al combate» carga sus criaturas',()=>nombres()==='Trasgo 1,Trasgo 2',dx);
      ok('cargar no toca «local»',localStorage.getItem('combat-presets-v1')===window.__BASE0);
      location.hash='#campana/encuentros/i2';
      await cuando('un individual con partida dice «En curso · ronda 4 · 2 criaturas» y ofrece «Retomar»',()=>!!det().querySelector('[data-epind]')&&/En curso · ronda 4 · 2 criaturas/.test(det().textContent)&&!!det().querySelector('[data-act=retomarid][data-id=i2]'),()=>det().textContent.slice(0,300));
      ok('(«local» sigue intacto)',localStorage.getItem('combat-presets-v1')===window.__BASE0);
      /* retomar un temporal: se MUEVE */
      const mapas0=state.mapasTacticos.length;
      det().querySelector('[data-act=retomarid]').click();
      await cuando('retomarlo lleva al combate, en un mapa nuevo, con sus criaturas',()=>location.hash==='#combate'&&state.mapasTacticos.length===mapas0+1&&foco().encId==='i2'&&nombres()==='Lobo 1,Lobo 2'&&state.round===4,dx);
      await cuando('aviso «retomado»',()=>/«Lobos del Mac» retomado/.test(toastTxt()),toastTxt);
      ok('el temporal se mueve: entra en la campaña con el mismo id',PRESETS.some(p=>p.id==='i2'&&p.auto&&p.partida)&&JSON.parse(localStorage.getItem('camp:cotra:combat-presets-v1')).some(p=>p.id==='i2'),dx());
      ok('…y sale de «local» (lo demás sigue, también el que no tiene id)',baseIds()==='i1,i3,i4'&&base().some(p=>p&&p.n==='Sin id')&&!!base().find(p=>p.id==='i3').partida,dx());
      ok('ya no sale como individual',!presetsIndividuales().some(p=>p.id==='i2')&&partidasPendientes().filter(x=>x.preset.id==='i2').length===1&&partidasPendientes().find(x=>x.preset.id==='i2').origen==='campana');
      /* mtEncElegir: retomar primero, después las plantillas de la campaña y al final las individuales */
      ok('mtEncElegir abre el menú',mtEncElegir(null)===true&&menuAbierto());
      ok('partidas, plantillas de la campaña e individuales (sin los temporales con partida)',opciones().join(' | ')===['▶ Retomar «Orcos a mano del Mac» · ronda 2 · 1 criatura','▶ Retomar «Repetida» · ronda 1 · 1 criatura','Bandidos de la campaña · 1 criatura','«Trasgos del Mac» · 2 criaturas · individual','«Orcos a mano del Mac» · 1 criatura · individual'].join(' | '),opciones().join(' | '));
      mtMenuCierra(false);
      /* un retomar que falla no toca «local» */
      const rV=mtCrear('Vacío');mtEnfocar(rV.id);
      {const b0=localStorage.getItem('combat-presets-v1'),c0=localStorage.getItem('camp:cotra:combat-presets-v1'),n0=PRESETS.length,x=mtPartidas().find(y=>y.preset.id==='i4');
        ok('(la partida de «Repetida» es individual)',!!x&&x.origen==='individual');
        const r4=mtRetomar(x);
        ok('si todas sus criaturas ya están en otro mapa no se retoma y lo dice',r4.ok===false&&r4.motivo==='sin_criaturas'&&/Todas las criaturas de esa partida ya están en otro mapa/.test(toastTxt())&&state.creatures.length===0,JSON.stringify(r4)+' '+toastTxt());
        ok('…sin tocar «local» ni dejar restos en la campaña',localStorage.getItem('combat-presets-v1')===b0&&localStorage.getItem('camp:cotra:combat-presets-v1')===c0&&PRESETS.length===n0&&!PRESETS.some(p=>p.id==='i4'),dx());}
      /* retomar uno hecho a mano: se COPIA */
      const r3=partidaRetomar('i3');
      ok('retomar uno a mano lo adopta con un id nuevo',r3.ok&&r3.adoptado===true&&!!r3.id&&r3.id!=='i3'&&foco().encId===r3.id&&nombres()==='Orco'&&state.round===2,JSON.stringify(r3)+' '+dx());
      ok('la copia es temporal, con su partida y sus criaturas',(()=>{const p=PRESETS.find(x=>x.id===r3.id);return !!p&&p.auto===true&&!!p.partida&&p.n==='Orcos a mano del Mac'&&p.items.length===1;})(),dx());
      ok('el de «local» se queda, sin su partida y con sus criaturas',(()=>{const p=base().find(x=>x.id==='i3');return !!p&&!('partida' in p)&&p.items.length===1&&!p.auto;})()&&base().some(p=>p&&p.n==='Sin id'),dx());
      ok('y ya no es una partida individual',!partidasPendientes().some(x=>x.preset.id==='i3'));
      /* detalle normal de un encuentro de la campaña con partida (el temporal recién adoptado) */
      location.hash='#campana/encuentros/'+r3.id;
      await cuando('el detalle de la campaña avisa «En curso · ronda 2 · 1 criatura» con «Retomar»',()=>!!det().querySelector('[data-epcurso]')&&/En curso · ronda 2 · 1 criatura/.test(det().querySelector('[data-epcurso]').textContent)&&!!det().querySelector('[data-epcurso] [data-act=retomarid]'),()=>det().innerHTML.slice(0,300));
      ok('y, por ser temporal, lo dice y ofrece «Guardar como plantilla»',/Encuentro temporal creado al empezar el combate: se borra al terminarlo/.test(det().textContent)&&!!det().querySelector('[data-act=epplantilla]'));
      ok('sigue siendo editable (no es un individual)',!det().querySelector('[data-epind]')&&!!det().querySelector('[data-epf=n]')&&!!det().querySelector('[data-act=epsave]'));
      ok('su fila está en «De la campaña», marcada y «en curso · ronda 2»',!!fila(r3.id)&&fila(r3.id).getAttribute('aria-current')==='true'&&/en curso · ronda 2/.test(fila(r3.id).textContent)&&filas().indexOf(fila(r3.id).closest('li'))<filas().findIndex(li=>li.textContent==='Individuales'));
      det().querySelector('[data-act=epplantilla]').click();
      await cuando('«Guardar como plantilla» le quita auto y deja la partida',()=>{const p=PRESETS.find(x=>x.id===r3.id);return !!p&&!p.auto&&!!p.partida&&!/Encuentro temporal/.test(det().textContent);},dx);
      ok('los contadores de pestañas no cuentan los individuales',Q('#view-encuentros [data-cptabs] a[href="#campana/encuentros"] .pcsub').textContent===String(PRESETS.length)&&PRESETS.length===3,(Q('#view-encuentros [data-cptabs]')||{innerHTML:''}).innerHTML.slice(0,200));
      /* una ruta que no existe: sin selección */
      location.hash='#campana/encuentros/nada';
      await cuando('una ruta que no existe deja la lista sin marcar y el detalle en blanco',()=>!Q('#ep-list [aria-current]')&&!det().querySelector('[data-epind],[data-epcurso]')&&det().querySelector('[data-epf=n]')&&det().querySelector('[data-epf=n]').value==='',()=>det().innerHTML.slice(0,200));
      /* el jugador no ve nada de esto */
      Store.campaigns.setRol('cotra','jugador');
      {const b0=localStorage.getItem('combat-presets-v1'),m0=state.mapasTacticos.length,c0=state.creatures.length;
        ok('el jugador: mtEncElegir no hace nada y partidaRetomar se niega',esJug()&&mtEncElegir(null)===false&&!menuAbierto()&&partidaRetomar('i4').motivo==='jugador');
        for(const [a,id] of [['cpencloadind','i1'],['retomarid','i4']]){const b=document.createElement('button');b.type='button';b.dataset.act=a;b.dataset.id=id;document.body.append(b);b.click();b.remove();}
        await wait(300);
        ok('…y «Cargar al combate» y «Retomar» tampoco',state.mapasTacticos.length===m0&&state.creatures.length===c0&&localStorage.getItem('combat-presets-v1')===b0,dx());
        location.hash='#campana/encuentros';
        await cuando('…ni puede entrar en Encuentros',()=>location.hash!=='#campana/encuentros'&&!vis(Q('#view-encuentros')),()=>location.hash);
        ok('ninguna cabecera de grupo a la vista',QA('.eplist-grupo').every(e=>!vis(e)));}
      Store.campaigns.setRol('cotra','master');
    }
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,400));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__individuales.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   /* leer antes de la cabecera: una carpeta da 404 */
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

const pasada=(nombre,q,min)=>testNav(nombre,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:150000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-individuales-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1440,900','--virtual-time-budget=120000','--dump-dom',`http://127.0.0.1:${port}/__individuales.html?${q}`],{maxBuffer:64<<20,timeout:140000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err.filter(e=>!/^ResizeObserver loop/.test(e)),[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]+(c[2]?' → '+c[2]:'')),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=min,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
pasada('encuentros individuales: con «local» activa, la lista y las partidas de siempre',`base=1`,7);
pasada('encuentros individuales: desde otra campaña, grupos, solo lectura, retomar (mover o copiar) y el jugador',`otra=1`,40);
