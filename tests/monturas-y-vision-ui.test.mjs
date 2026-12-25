// Monturas, transportes y visión en el tablero del máster (js/combate/monturas-datos.js, monturas-mapa.js y mapa-vision.js), en el navegador:
//  - arrancar con un combate GUARDADO que ya tiene una montura con jinete y un transporte con pasajero (boot() lo pinta a mitad de la cadena de módulos) no da errores, y ninguno de los dos tiene turno;
//  - los PG van a la ficha y a la nota y vuelven, con el umbral de daño; se mueven juntos en un solo paso de deshacer; no se sacan dos veces; quitar el transporte no deja pasajeros colgando;
//  - girar con Q y E, el plano vacío que pone en marcha la luz y la visión, y los sentidos cambiados solo en ese token.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ACCESO_JS,ROOT,mime,paginaTest} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)
import {testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const mk=(id,name,fac,extra={})=>({id,name,factionId:fac,init:null,initBonus:0,hp:10,maxHp:10,temp:0,ac:12,conds:[],notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0,...extra});
const EV={lista:[],hecho:{},descartado:{},retorno:{},pend:[],reloj:{acum:0,corre:false,desde:0}};
/* Lía va en Sombra (su caballo) y Borin en el carromato del grupo, en un combate en marcha */
const ESTADO={example:false,factions:[{id:'pj',name:'Jugadores',color:'#3d7bd9',pc:true},{id:'al',name:'Aliados',color:'#3fa266',pc:false},{id:'en',name:'Enemigos',color:'#d0453c',pc:false}],
  creatures:[mk('a1','Lía','pj',{fid:'f1',tpl:'pj:f1',init:15,pos:{x:6,y:5},mont:'q1'}),mk('a2','Goblin','en',{init:12,pos:{x:20,y:3}}),mk('a3','Borin','pj',{fid:'f2',tpl:'pj:f2',init:8,pos:{x:14,y:8},mont:'q2'}),
    mk('q1','Sombra','al',{hp:19,maxHp:19,tpl:'mnt:m:f1:m1',pos:{x:6,y:5},mnt:{t:'m',fid:'f1',mid:'m1',plazas:1,tam:2,sp:'18 m'}}),
    mk('q2','El carromato','al',{hp:27,maxHp:27,tpl:'mnt:t:g1:t1',pos:{x:14,y:8},mnt:{t:'t',nid:'g1',mid:'t1',plazas:6,tam:2,sp:'9 m'}})],
  order:['a1','a2','a3','q1','q2'],active:true,turnIdx:0,round:1,total:1,skipDead:true,tickDur:true,hpRoll:false,hpMode:'media',iniMode:'tirada',autoRecharge:true,adv:0,lastRoll:null,log:[],expanded:null,ev:EV,
  mapasTacticos:[{id:'m1',nombre:'Emboscada'}],mapaFoco:'m1',mapasDormidos:{},mapa:{cols:24,filas:13}};
const ficha=(id,nombre,x={})=>({v:1,id,nombre,origen:'campana',estado:'activo',especie:'Humano',niveles:[{c:'guerrero',pg:10}],hp:10,...x});
const STORE={'combat-tracker-v1':ESTADO,'camp-fichas-v1':[ficha('f1','Lía',{mnt:[{id:'m1',tipo:'Caballo de guerra',nombre:'Sombra'},{id:'m2',tipo:'Poni',nombre:'Bolita'}]}),ficha('f2','Borin',{vis:{osc:18}})],
  'camp-notes-v1':{v:3,items:[{id:'g1',tipo:'grupo',nombre:'La Compañía',campos:{grupo:'gg',transportes:[{id:'t1',tipo:'Carro',n:'El carromato',ud:5}]}}]}};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));location.hash='#combate';</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([v?n:n+(x===undefined?'':' ('+JSON.stringify(x)+')'),!!v]),Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)];
  const pos=id=>get(id)&&get(id).pos?get(id).pos.x+','+get(id).pos.y:null,tecla=k=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
  const montura=()=>PJC.find(f=>f.id==='f1').mnt[0],carro=()=>CP.find(n=>n.id==='g1').campos.transportes[0];
  try{
    ${ACCESO_JS}await window.__acEsperar();for(let i=0;i<300&&!(document.documentElement.dataset.page==='combate'&&Q('#list .row'));i++)await wait(20);
    {const ac=Q('#acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=Q('#intro');if(it)it.hidden=true;}PREFS.bandejaDados=false;
    /* ---- el arranque con el combate guardado */
    ok('el combate guardado se pinta entero',state.creatures.length===5&&QA('#list .row').length>=5,QA('#list .row').length);
    ok('la montura y el transporte dicen a quién llevan',/Sin turno: lleva a Lía/.test(Q('#list').textContent)&&/Sin turno: lleva a Borin/.test(Q('#list').textContent));
    ok('en la tira de turnos no están',QA('#rail .tok .tn').map(e=>e.textContent).sort().join()==='Borin,Goblin,Lía',QA('#rail .tok .tn').map(e=>e.textContent));
    ok('su plantilla sale de la ficha y de la nota',cTpl(get('q1')).n==='Sombra'&&/^data:image/.test(monImagen(get('q2'))));
    {const v=[];for(let i=0;i<4;i++){next();v.push(get(state.order[state.turnIdx]).id);}ok('los turnos se las saltan',v.join()==='a2,a3,a1,a2',v);}
    /* ---- los PG */
    applyHP(get('q1'),'dmg','5');ok('el daño a la montura llega a su ficha',get('q1').hp===14&&montura().pg===14,montura().pg);
    applyHP(get('q2'),'dmg','4');ok('por debajo del umbral no cuenta y se avisa',get('q2').hp===27&&/umbral/.test(Q('#toast').textContent));
    applyHP(get('q2'),'dmg','6');ok('el daño al transporte llega a su nota',get('q2').hp===21&&carro().pg===21,carro().pg);
    undo();ok('y se deshace en los dos',get('q2').hp===27&&carro().pg===27,carro().pg);
    grpTransGuarda('g1',Grupos.transporteEditar(CP.find(n=>n.id==='g1').campos.transportes,'t1','pg','9'));ok('lo cambiado en la nota llega al combate',get('q2').hp===9);
    /* ---- en el mapa */
    Q('#cbp-mapa').click();await wait(200);const f=id=>Q('#mpfichas .mtk[data-id="'+id+'"]');
    ok('las cuatro fichas, el jinete encima',!!f('a1')&&!!f('q1')&&f('a1').classList.contains('monta')&&+getComputedStyle(f('a1')).zIndex>+(getComputedStyle(f('q1')).zIndex||0));
    {const u=undoStack.length;xpMueve('a1',10,5);ok('mover al jinete mueve la montura, en un paso',get('a1').mont==='q1'&&pos('q1')==='10,5'&&undoStack.length===u+1,[pos('a1'),pos('q1'),undoStack.length-u]);}
    /* ---- los botones de un dispositivo */
    {const [x,y]=pos('q1').split(',').map(Number),u=undoStack.length,r=xpPaso('a1',1,1);ok('un paso del jinete lo da la montura y queda elegido',r===''&&pos('q1')===(x+1)+','+(y+1)&&state.expanded==='a1'&&undoStack.length===u+1,[r,pos('q1')]);undo();}
    {const p=pos('a2');get('a2').pos={x:23,y:0};const u=undoStack.length,r=xpPaso('a2',1,0);ok('en el borde no se mueve y lo dice',/acaba el mapa/.test(r)&&pos('a2')==='23,0'&&undoStack.length===u,r);const [x,y]=p.split(',').map(Number);get('a2').pos={x,y};}
    {const a=state.mapa.plano,[x,y]=pos('a2').split(',').map(Number);state.mapa.plano=Plano.norm({m:[['m',x+1,y-1,x+1,y+2]],l:[]},24,13);const r=xpPaso('a2',1,0);ok('una pared corta el paso aunque haya rodeo',/pared/.test(r)&&pos('a2')===x+','+y,[r,pos('a2')]);if(a)state.mapa.plano=a;else delete state.mapa.plano;}
    state.expanded='a2';render();delete get('a2').dir;tecla('e');tecla('e');ok('E gira la elegida 45° cada vez',get('a2').dir===90,get('a2').dir);tecla('q');ok('Q, al otro lado',get('a2').dir===45,get('a2').dir);ok('y su muesca lo enseña',f('a2').classList.contains('mira'));
    ok('sin plano, «Visión» no se puede pulsar',Q('#mp-verb').disabled);
    Q('#mpluv button[data-luv]').click();await wait(50);ok('el botón del panel crea el plano vacío',!!state.mapa.plano&&!Q('#mp-verb').disabled);
    state.expanded='a3';render();{const s=Q('#mpluv select[data-sen="osc"]');ok('la visión en la oscuridad sale de su ficha',/18 m/.test(s.selectedOptions[0].textContent),s.selectedOptions[0].textContent);
      s.value='0';s.dispatchEvent(new Event('change',{bubbles:true}));ok('se cambia solo en este token',get('a3').vosc===0&&PJC.find(x=>x.id==='f2').vis.osc===18);
      Q('#mpluv [data-luv="ficha"]').click();ok('y vuelve a lo de su ficha',!('vosc' in get('a3')));}
    Q('#mp-verb').click();ok('«Visión» recuerda su valor',Store.get('mapa-vision')==='0'&&Q('#mp-verb').getAttribute('aria-pressed')==='false');
    /* ---- sacar otra y quitar el transporte */
    {const n=state.creatures.length,o=monDisponibles().find(x=>x.n==='Bolita');monSaca(o);ok('sacar una montura la pone en el mapa',state.creatures.length===n+1&&!!state.creatures[n].pos);monSaca(o);ok('y no se duplica',state.creatures.length===n+1);}
    {const b=document.createElement('button');b.dataset.act='del';Q('#list .row[data-id="q2"] .rmain').append(b);b.click();ok('al quitar el transporte, su pasajero se queda a pie',!get('q2')&&!!get('a3')&&!('mont' in get('a3')));undo();ok('y se deshace',!!get('q2')&&get('a3').mont==='q2');}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__monvis.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('el tablero con monturas guardadas: arranque, PG de ida y vuelta, moverse juntos, girar y sentidos',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-mv-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__monvis.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=20,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
