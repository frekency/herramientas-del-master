// Partida sin terminar guardada sola en un encuentro (js/combate/partida-encuentro.js), en el navegador.
//  - Empezar un combate crea (a los ~2 s del guardado) un encuentro auto:true con la foto en `partida`, y el mapa apunta a él (encId); terminarlo lo borra.
//  - Un encuentro hecho a mano y enlazado a un mapa guarda la partida mientras dura y, al terminar, sigue ahí pero sin `partida`.
//  - Una partida de otro dispositivo (encuentro con partida y sin mapa aquí) no se borra; retomarla la trae a un mapa nuevo en un solo deshacer,
//    con los PG de ahora de la ficha y del grupo, y sin traer criaturas que ya están en otro mapa.
// Una pasada: 1440×900. Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, se salta.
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
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n,!!v,x]);
  const hasta=async fn=>{for(let i=0;i<400;i++){try{if(fn())return true;}catch(e){}await wait(15);}return false;};
  const cuando=async(n,fn,dx)=>{const v=await hasta(fn);ok(n,v,v?'':(()=>{try{return dx?dx():'';}catch(e){return 'dx: '+e;}})());return v;};
  const cr=(id,name,extra={})=>({id,name,factionId:'en',init:10,initBonus:0,hp:10,maxHp:10,temp:0,ac:12,conds:[],notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0,...extra});
  const mapaDe=id=>state.mapasTacticos.find(m=>m.id===id),foco=()=>mapaDe(state.mapaFoco);
  const nombres=()=>state.creatures.map(c=>c.name).sort().join();
  const guardado=()=>JSON.parse(Store.get(KEY));
  const terminar=()=>commit(()=>{state.summary=mkSummary();state.active=false;state.turnIdx=0;log('Fin del combate tras '+state.round+' rondas');},'Terminar combate');
  const dx=()=>JSON.stringify({presets:PRESETS.map(p=>[p.id,p.n,!!p.auto,!!p.partida]),mapas:state.mapasTacticos.map(m=>[m.id,m.nombre,m.encId]),foco:state.mapaFoco});
  try{
    ${ACCESO_JS}await window.__acEsperar();
    await cuando('el combate se pinta',()=>document.documentElement.dataset.page==='combate'&&!!document.querySelector('#list'));
    PREFS.bandejaDados=false;
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=document.getElementById('intro');if(it)it.hidden=true;await wait(100);}
    ok('(máster y sin encuentros)',!esJug()&&PRESETS.length===0);
    /* ---- empezar un combate: encuentro auto con la partida */
    commit(()=>{state.creatures.push(cr('h1','Heroína',{factionId:'pj',init:12}),cr('g1','Goblin 1',{init:15}),cr('g2','Goblin 2',{init:8}));},'Añadir');
    ok('sin empezar no hay partida que guardar',partidaSincroniza()===false&&PRESETS.length===0&&foco().encId===null,dx());
    arrancar();
    await cuando('arrancar pone el combate en marcha',()=>state.active&&state.round===1);
    await cuando('a los ~2 s del guardado se crea solo un encuentro auto con la partida y el mapa apunta a él',()=>PRESETS.length===1&&PRESETS[0].auto===true&&!!PRESETS[0].partida&&foco().encId===PRESETS[0].id,dx);
    const e1=PRESETS[0];
    ok('el encuentro se llama como el mapa, sin eventos, con los goblins (sin la heroína) como items',e1.n==='Combate'&&Array.isArray(e1.eventos)&&e1.eventos.length===0&&e1.items.map(i=>i.name).sort().join()==='Goblin 1,Goblin 2',JSON.stringify(e1));
    ok('la foto: ronda, criaturas, orden y nombre',e1.partida.v===1&&e1.partida.round===1&&e1.partida.creatures.length===3&&e1.partida.order.length===3&&e1.partida.nombre==='Combate'&&e1.partida.factions.some(f=>f.id==='en'));
    ok('el encId del mapa queda guardado con el combate',guardado().mapasTacticos.find(m=>m.id===state.mapaFoco).encId===e1.id);
    ok('se guardó en los encuentros (lo que viaja a la nube)',JSON.parse(Store.get(EKEY)).some(p=>p.id===e1.id&&p.partida&&p.auto));
    ok('sin cambios, otra pasada no toca nada',partidaSincroniza()===false);
    const ts0=e1.partida.ts;
    next();
    ok('pasar turno cambia la foto',partidaSincroniza()===true&&PRESETS[0].partida.turnIdx===state.turnIdx);
    commit(()=>{state.creatures.push(cr('g3','Goblin 3',{init:3}));},'Añadir');
    ok('una criatura nueva entra en la foto y en los items del encuentro auto',partidaSincroniza()===true&&PRESETS[0].partida.creatures.length===4&&PRESETS[0].items.length===3);
    ok('la hora de la foto avanza al cambiar',PRESETS[0].partida.ts>=ts0);
    ok('partidasPendientes la lista con su resumen',(()=>{const l=partidasPendientes();return l.length===1&&l[0].preset===PRESETS[0]&&l[0].resumen.ronda===1&&l[0].resumen.criaturas===4&&l[0].resumen.enemigos===3;})(),JSON.stringify(partidasPendientes().map(x=>x.resumen)));
    /* ---- terminar: el encuentro auto desaparece */
    const mapaG=state.mapaFoco;
    terminar();
    ok('terminar borra el encuentro auto y suelta el mapa',partidaSincroniza()===true&&PRESETS.length===0&&foco().encId===null,dx());
    ok('cerrar el resumen no lo vuelve a crear',(()=>{state.summary=null;save();return partidaSincroniza()===false&&PRESETS.length===0;})(),dx());
    undo();
    ok('deshacer «Terminar» devuelve el combate en curso y vuelve a guardar la partida (en un encuentro nuevo)',state.active&&partidaSincroniza()===true&&PRESETS.length===1&&PRESETS[0].auto&&foco().encId===PRESETS[0].id,dx());
    terminar();partidaSincroniza();
    ok('(terminado otra vez)',PRESETS.length===0,dx());
    /* ---- un encuentro hecho a mano: conserva el encuentro y pierde solo la partida */
    PRESETS.push({id:'manual1',n:'Emboscada a mano',items:[{tpl:null,name:'Orco',fname:'Enemigos',fcolor:'#d0453c',maxHp:15,ac:13,initBonus:1,notes:''}],eventos:[]});savePresets();
    const rM=mtCrear('Orcos');mtEnfocar(rM.id);
    mapaDe(rM.id).encId='manual1';
    commit(()=>{state.creatures.push(cr('o1','Orco',{init:11,maxHp:15,hp:15}),cr('o2','Orco 2',{init:9}));},'Añadir');
    arrancar();
    ok('un encuentro a mano enlazado guarda la partida sin cambiar sus items ni hacerse auto',partidaSincroniza()===true&&!!PRESETS.find(p=>p.id==='manual1').partida&&PRESETS.find(p=>p.id==='manual1').items.length===1&&!PRESETS.find(p=>p.id==='manual1').auto&&PRESETS.length===1,dx());
    terminar();
    ok('al terminar sigue el encuentro, sin partida, y el mapa queda suelto',partidaSincroniza()===true&&PRESETS.length===1&&PRESETS[0].id==='manual1'&&!('partida' in PRESETS[0])&&foco().encId===null,dx());
    /* ---- una partida de otro dispositivo: no se borra */
    if(!pjCargado)pjLoad();
    const fi=Ficha.fijarPG(Ficha.norm({id:'cj1',nombre:'Lyra',origen:'campana',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}],hp:6}),3,0).f;
    PJC.push(fi);Store.set(PJCKEY,JSON.stringify(PJC));
    PARTY.push({id:'gp1',n:'Bram',cls:'Guerrero 3',ac:16,hp:30,cur:7,temp:0,in:1,ab:[16,12,14,10,10,8],sv:[3,1,2,0,0,-1]});saveParty();
    const fotoDe=(nombre,cs,ts)=>Partida.foto({creatures:cs,order:cs.map(c=>c.id),active:true,turnIdx:1,round:3,total:9,log:[{r:3,msg:'Ronda 3',round:true},{r:2,msg:'Ronda 2',round:true}],summary:null,ev:Eventos.crear([])},
      [{id:'pj',name:'PJ de la web',color:'#3d7bd9',pc:true},{id:'en',name:'Enemigos',color:'#d0453c',pc:false},{id:'lob',name:'Manada',color:'#777',pc:false}],{nombre,ts});
    PRESETS.push({id:'ajena1',n:'Lobos de la web',items:[],eventos:[],auto:true,partida:fotoDe('Lobos de la web',[cr('w1','Lobo 1',{factionId:'lob'}),cr('w2','Lobo 2',{factionId:'lob',hp:4}),
      cr('cpb','Bram',{factionId:'pj',pcId:'gp1',hp:30,maxHp:30,tpl:'pc:gp1'}),cr('cpl','Lyra',{factionId:'pj',pcId:'cj1',fid:'cj1',hp:8,maxHp:8,tpl:'pj:cj1'})],Date.now()-60000)});
    savePresets();
    ok('una partida ajena (sin mapa aquí) no se borra',partidaSincroniza()===false&&!!PRESETS.find(p=>p.id==='ajena1').partida,dx());
    ok('y sale en partidasPendientes',partidasPendientes().some(x=>x.preset.id==='ajena1'&&x.resumen.ronda===3&&x.resumen.enemigos===2));
    /* ---- retomarla: mapa nuevo, un solo deshacer, PG de ahora */
    const n0=state.mapasTacticos.length,foco0=state.mapaFoco,deshacer0=undoLbls.length;
    const r1=partidaRetomar('ajena1');
    ok('retomar (el mapa en foco tiene criaturas) la trae a un mapa nuevo en foco',r1.ok&&r1.descartadas===0&&state.mapasTacticos.length===n0+1&&state.mapaFoco===r1.mapa&&state.mapaFoco!==foco0&&foco().encId==='ajena1'&&foco().nombre==='Lobos de la web',JSON.stringify(r1)+' '+dx());
    ok('con sus criaturas, ronda, turno y registro',nombres()==='Bram,Lobo 1,Lobo 2,Lyra'&&state.round===3&&state.active&&state.turnIdx===1&&state.log.some(l=>l.msg==='Ronda 3')&&state.creatures.find(c=>c.id==='w2').hp===4,nombres());
    ok('añade el bando que faltaba sin tocar los que ya había',state.factions.some(f=>f.id==='lob'&&f.name==='Manada')&&state.factions.filter(f=>f.id==='pj').length===1&&state.factions.find(f=>f.id==='pj').name!=='PJ de la web',JSON.stringify(state.factions));
    ok('los PG del grupo de ahora mandan sobre la foto (Bram 7, no 30)',state.creatures.find(c=>c.id==='cpb').hp===7&&PARTY.find(p=>p.id==='gp1').cur===7);
    ok('los PG de la ficha de ahora mandan sobre la foto (Lyra 3, no 8) y la ficha no cambia',state.creatures.find(c=>c.id==='cpl').hp===3&&PJC.find(f=>f.id==='cj1').hp===3);
    ok('un solo paso de deshacer con su etiqueta',undoLbls.length===deshacer0+1&&undoLbls[undoLbls.length-1]==='Retomar «Lobos de la web»',undoLbls.slice(-3).join(' | '));
    ok('el encuentro sigue (ahora con la foto de aquí) y es el del mapa',!!PRESETS.find(p=>p.id==='ajena1').partida&&PRESETS.find(p=>p.id==='ajena1').items.map(i=>i.name).sort().join()==='Lobo 1,Lobo 2');
    ok('verificar: sin criaturas ni personajes repetidos entre mapas',MapasTacticos.verificar(state).length===0,MapasTacticos.verificar(state).join());
    /* ---- retomar lo que ya está en un mapa solo lo enfoca */
    mtEnfocar(foco0);
    const r2=partidaRetomar('ajena1');
    ok('retomar una partida que ya tiene mapa aquí solo lo enfoca',r2.ok&&state.mapaFoco===r1.mapa&&state.mapasTacticos.length===n0+1&&undoLbls.length===deshacer0+1,JSON.stringify(r2));
    /* ---- deshacer el retomar: la partida sigue para retomarla */
    undo();
    ok('deshacer quita el mapa retomado y la partida sigue en su encuentro',state.mapasTacticos.length===n0&&!state.mapasTacticos.some(m=>m.encId==='ajena1')&&partidaSincroniza()===false&&!!PRESETS.find(p=>p.id==='ajena1').partida,dx());
    /* ---- una criatura que ya está en otro mapa no se trae */
    const r3=partidaRetomar('ajena1');
    ok('(retomada otra vez)',r3.ok&&foco().encId==='ajena1');
    PRESETS.push({id:'ajena2',n:'Repetida',items:[],eventos:[],auto:true,partida:fotoDe('Repetida',[cr('w1','Lobo 1',{factionId:'lob'}),cr('w9','Lobo 9',{factionId:'lob'}),cr('cpl2','Lyra',{factionId:'pj',pcId:'cj1',fid:'cj1',hp:8,maxHp:8})],Date.now())});savePresets();
    const r4=partidaRetomar('ajena2');
    ok('retomar con una criatura (id) y un personaje (fid) que ya están en otro mapa los descarta y los cuenta',r4.ok&&r4.descartadas===2&&nombres()==='Lobo 9'&&foco().encId==='ajena2',JSON.stringify(r4)+' '+nombres());
    ok('verificar sigue limpio',MapasTacticos.verificar(state).length===0,MapasTacticos.verificar(state).join());
    ok('sin partida o sin encuentro, no hace nada',partidaRetomar('nada').ok===false&&partidaRetomar('manual1').motivo==='sin_partida');
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,400));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__partida.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   /* leer antes de la cabecera: una carpeta da 404 */
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('partida sin terminar guardada en un encuentro y retomarla, a 1440×900',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:150000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-partida-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1440,900','--virtual-time-budget=120000','--dump-dom',`http://127.0.0.1:${port}/__partida.html`],{maxBuffer:64<<20,timeout:140000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err.filter(e=>!/^ResizeObserver loop/.test(e)),[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]+(c[2]?' → '+c[2]:'')),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=30,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
