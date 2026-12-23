// El combate terminado pasa a La Crónica (solo para el máster), en el navegador.
//  - «Terminar» guarda una escena de combate en la sesión «Combates del <fecha>» (sin sesión en curso) o en la sesión en curso, con su resumen y el registro
//    comprimido; el registro original de la página «Registro» sigue intacto; el panel de fin dice «Guardado en La Crónica» con enlace y «No guardar».
//  - «No guardar» y «Deshacer» (y deshacer «Terminar») la quitan y la vuelven a poner; el mismo combate no se duplica; cada mapa táctico tiene la suya.
//  - Nunca sale para los jugadores: ni scPub, ni lo que se sube como «pub:», ni la Crónica; el editor de la sesión no ofrece mostrarla.
// Una pasada: 1440×900. Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, se saltan.
import {test} from 'node:test';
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

const mk=(id,name,fac,init,hp,max)=>({id,name,factionId:fac,init,initBonus:1,hp,maxHp:max,temp:0,ac:13,conds:[],notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0});
const FAC=[{id:'pj',name:'Jugadores',color:'#3d7bd9',pc:true},{id:'al',name:'Aliados',color:'#3fa266',pc:false},{id:'en',name:'Enemigos',color:'#d0453c',pc:false}];
const EV={lista:[],hecho:{},descartado:{},retorno:{},pend:[],reloj:{acum:0,corre:false,desde:0}};
/* el registro tal como lo guarda la app: lo más nuevo primero */
const cron=(...l)=>l.map(x=>typeof x==='string'?{r:1,msg:x,round:false}:{r:0,msg:x.round,round:true}).reverse();
const LOG1=cron('Entra Lyra (24/24 PG)','Entra Guerrero goblin (10/10 PG)',{round:'Ronda 1'},'Turno de Lyra','Turno de Guerrero goblin',
  ...Array.from({length:10},(_,i)=>`Guerrero goblin recibe 1 de daño → ${9-i}/10`),'Guerrero goblin cae','Lyra · prueba de DES: 15 (d20 3 / 13 → 13 +2)','Lyra recibe 4 de daño → 20/24');
const LOG2=cron('Entra Lyra (24/24 PG)','Entra Lobo (11/11 PG)',{round:'Ronda 1'},'Turno de Lobo','Lobo recibe 11 de daño (2d8+2 = 11) → 0/11','Lobo cae');
const ESTADO={example:false,factions:FAC,creatures:[mk('a1','Lyra','pj',19,20,24),mk('a2','Guerrero goblin','en',12,0,10)],order:['a1','a2'],active:true,turnIdx:0,round:2,total:5,
  skipDead:true,tickDur:true,hpRoll:false,hpMode:'media',iniMode:'tirada',autoRecharge:true,adv:0,lastRoll:null,log:LOG1,expanded:null,ev:EV,
  mapasTacticos:[{id:'m1',nombre:'Emboscada en el camino'},{id:'m2',nombre:'Combate 2'}],mapaFoco:'m1',
  mapasDormidos:{m2:{creatures:[mk('b1','Lyra','pj',19,24,24),mk('b2','Lobo','en',12,0,11)],order:['b1','b2'],active:true,turnIdx:0,round:1,total:2,log:LOG2,summary:null,ev:EV,expanded:null}}};

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();localStorage.setItem('combat-tracker-v1',${JSON.stringify(JSON.stringify(ESTADO))});location.hash='#combate';</script>`;

const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n,!!v,x]),Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)];
  const hasta=async fn=>{for(let i=0;i<400;i++){try{if(fn())return true;}catch(e){}await wait(15);}return false;};
  const cuando=async(n,fn,dx)=>{const v=await hasta(fn);ok(n,v,v?'':(()=>{try{return dx?dx():'';}catch(e){return 'dx: '+e;}})());return v;};
  const armado=sel=>{const b=Q(sel);b.dataset.armed='1';b.click();};
  const cbs=()=>CP.filter(i=>i.tipo==='sesion').flatMap(s=>(s.campos.escenas||[]).filter(e=>e.cb).map(e=>({s,e})));
  const sesiones=()=>CP.filter(i=>i.tipo==='sesion');
  try{
    ${ACCESO_JS}await window.__acEsperar();
    await cuando('el combate se pinta',()=>document.documentElement.dataset.page==='combate'&&!!Q('#list')&&state.active===true&&state.creatures.length===2,()=>document.documentElement.dataset.page);
    if(innerWidth>=900)PREFS.efectos=false;
    PREFS.bandejaDados=false;
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=document.getElementById('intro');if(it)it.hidden=true;await wait(100);}
    const crudo=JSON.stringify(state.log);
    ok('antes de terminar, la Crónica no tiene ningún combate',cbs().length===0&&sesiones().length===0);
    /* ---- terminar el combate del primer mapa táctico, sin sesión en curso */
    armado('#endbtn');
    await cuando('«Terminar» guarda una escena de combate',()=>cbs().length===1,()=>JSON.stringify(CP.map(i=>i.nombre)));
    const A=cbs()[0],hoy=cpToday();
    ok('va a una sesión «Combates del …», ya jugada, creada sola y de hoy',A.s.nombre.startsWith('Combates del ')&&A.s.campos.estado==='jugada'&&A.s.campos.auto==='combates'&&A.s.campos.fecha===hoy,JSON.stringify(A.s.campos));
    ok('título con el nombre del mapa táctico y tipo combate, hecha y sin publicar',A.e.t==='Combate: Emboscada en el camino'&&A.e.tipo==='combate'&&A.e.ok===true&&A.e.pub===false,JSON.stringify(A.e).slice(0,200));
    ok('el resumen trae rondas, turnos, bandos, caídos y los que siguen en pie con sus PG',/Combate en «Emboscada en el camino»/.test(A.e.cbr)&&/2 rondas y 5 turnos/.test(A.e.cbr)&&/- Jugadores: Lyra/.test(A.e.cbr)&&/- Enemigos: Guerrero goblin/.test(A.e.cbr)&&/Caídos: Guerrero goblin \\(caído\\)/.test(A.e.cbr)&&/En pie: Lyra \\(20\\/24 PG\\)/.test(A.e.cbr),A.e.cbr);
    ok('el registro comprimido junta los 10 golpes y conserva la caída, la tirada y el final',/Guerrero goblin recibe 10 de daño en total \\(10\\/10 → 0\\/10\\)/.test(A.e.reg)&&!/recibe 1 de daño/.test(A.e.reg)&&/Guerrero goblin cae/.test(A.e.reg)&&/Lyra · prueba de DES: 15 \\(d20 3 \\/ 13 → 13 \\+2\\)/.test(A.e.reg)&&/Lyra recibe 4 de daño → 20\\/24/.test(A.e.reg)&&/— Ronda 1 —/.test(A.e.reg)&&/Fin del combate tras 2 rondas/.test(A.e.reg),A.e.reg);
    ok('el registro original queda intacto en el combate (las 10 líneas de daño y las demás)',state.log.length===JSON.parse(crudo).length+1&&JSON.stringify(state.log.slice(1))===crudo&&state.log.filter(l=>/recibe 1 de daño/.test(l.msg)).length===10);
    ok('el panel de fin dice «Guardado en La Crónica» con un enlace a la entrada y «No guardar»',!Q('#endsum').hidden&&/Guardado en La Crónica/.test(Q('#endsum').textContent)&&Q('#endsum a[data-act=cbcronver]').getAttribute('href')==='#campana/sesion/'+A.s.id&&!!Q('#endsum [data-act=cbcronquita]'),Q('#endsum').innerHTML);
    ok('el panel de fin sigue ofreciendo «Descanso largo» (hay personajes; ya no está en la barra de la lista)',!!Q('#endsum [data-act=longrest]')&&/Descanso largo/.test(Q('#endsum [data-act=longrest]').textContent));
    ok('el panel no ofrece mostrar la entrada a los jugadores',!/jugadores/i.test(Q('#endsum .cbcron').textContent.replace('Jugadores','')),Q('#endsum .cbcron').textContent);
    /* ---- la página «Registro» sigue con todas las líneas */
    {const n=QA('#log li').filter(li=>/recibe 1 de daño/.test(li.textContent)).length;ok('la página «Registro» enseña las 10 líneas de daño de una en una',n===10,String(n));}
    /* ---- el editor de la sesión: bloque de combate propio, sin «mostrar a los jugadores» */
    Q('#endsum a[data-act=cbcronver]').click();
    await cuando('«Ver la entrada» abre la sesión con la escena desplegada',()=>!!Q('#cp-det .esc-cb[open]'),()=>location.hash+' '+(Q('#cp-det')||{innerHTML:''}).innerHTML.slice(0,200));
    {const d=Q('#cp-det .esc-cb');
      ok('el editor trae el resumen y el registro editables y la etiqueta «Solo máster»',!!d&&d.querySelector('[data-cpesc$=":cbr"]').value===A.e.cbr&&d.querySelector('[data-cpesc$=":reg"]').value===A.e.reg&&/Solo máster/.test(d.querySelector('summary').textContent));
      ok('y no ofrece mostrarla a los jugadores ni marcarla como evento',!d.querySelector('[data-cpesc$=":pub"]')&&!d.querySelector('[data-act=cpescev]')&&!/Mostrar el resumen/.test(d.textContent));
      const ta=d.querySelector('[data-cpesc$=":reg"]');ta.value=ta.value+'\\nNota del máster: el goblin pedía clemencia.';ta.dispatchEvent(new Event('input',{bubbles:true}));cpFlush();
      ok('editar el registro se guarda en la escena',/pedía clemencia/.test(cbs()[0].e.reg));}
    location.hash='#combate';
    await cuando('(vuelve al combate)',()=>document.documentElement.dataset.page==='combate'&&!!Q('#endsum')&&!Q('#endsum').hidden);
    /* ---- «No guardar» quita la entrada (y la sesión que se creó sola) y Deshacer la devuelve */
    Q('#endsum [data-act=cbcronquita]').click();
    await cuando('«No guardar» quita la escena y la sesión creada sola',()=>cbs().length===0&&sesiones().length===0,()=>JSON.stringify(CP.map(i=>i.nombre)));
    await cuando('el panel avisa de que no se guardó y ofrece «Guardar»',()=>/No se ha guardado en La Crónica/.test(Q('#endsum').textContent)&&!!Q('#endsum [data-act=cbcronguarda]'));
    undo();
    await cuando('un solo Deshacer vuelve a guardarla',()=>cbs().length===1&&/Guardado en La Crónica/.test(Q('#endsum').textContent)&&sesiones().length===1,()=>JSON.stringify(CP.map(i=>i.nombre))+Q('#endsum').textContent);
    Q('#endsum [data-act=cbcronquita]').click();await cuando('(quitada otra vez)',()=>cbs().length===0);
    Q('#endsum [data-act=cbcronguarda]').click();
    await cuando('«Guardar» la vuelve a poner, una sola vez',()=>cbs().length===1&&/Guardado en La Crónica/.test(Q('#endsum').textContent)&&sesiones().length===1);
    /* ---- sin duplicados: el mismo combate se actualiza */
    {const antes=cbs()[0].e.cb;cbCronicaGuarda();cbCronicaGuarda();ok('guardar el mismo combate dos veces no lo duplica',cbs().length===1&&cbs()[0].e.cb===antes);
      state.log.unshift({r:2,msg:'Lyra gana 2 PG temporales',round:false});cbCronicaGuarda();
      ok('y lo actualiza con lo nuevo (mismo id, mismo sitio)',cbs().length===1&&cbs()[0].e.cb===antes&&/Lyra gana 2 PG temporales/.test(cbs()[0].e.reg)&&!/pedía clemencia/.test(cbs()[0].e.reg));
      state.log.shift();}
    /* ---- otro mapa táctico: su propia entrada con su nombre, en la misma sesión de hoy */
    mtEnfocar('m2');
    await cuando('(el segundo mapa táctico en foco, con su combate en curso)',()=>state.mapaFoco==='m2'&&state.active===true&&state.creatures.length===2);
    armado('#endbtn');
    await cuando('terminar el segundo guarda otra escena, no pisa la primera',()=>cbs().length===2,()=>JSON.stringify(cbs().map(x=>x.e.t)));
    {const B=cbs().find(x=>x.e.cb.startsWith('m2|'));
      ok('el nombre genérico «Combate 2» no sale como «Combate: Combate 2»: «Combate N de «sesión»»',!!B&&B.e.t==='Combate 2 de «'+B.s.nombre+'»'&&B.s.id===cbs()[0].s.id,B&&B.e.t);
      ok('su registro es el de su mapa táctico',!!B&&/Lobo recibe 11 de daño \\(2d8\\+2 = 11\\) → 0\\/11/.test(B.e.reg)&&!/Guerrero goblin/.test(B.e.reg));}
    undo();
    await cuando('deshacer «Terminar» quita la entrada de ese combate y deja la otra',()=>cbs().length===1&&cbs()[0].e.cb.startsWith('m1|')&&state.mapaFoco==='m2'&&state.active===true,()=>JSON.stringify(cbs().map(x=>x.e.cb)));
    /* ---- con una sesión en curso, la entrada va a esa sesión */
    {const r=Notas.nuevaSesion(CP,'Sesión de prueba',Date.now(),null);sesGuarda(r.items);}
    const act=Notas.activa(CP);
    armado('#endbtn');
    await cuando('con una sesión en curso, el combate se guarda en ella y no se crea otra sesión',()=>cbs().length===2&&cbs().find(x=>x.e.cb.startsWith('m2|')).s.id===act.id&&sesiones().length===2,()=>JSON.stringify(cbs().map(x=>x.s.nombre)));
    /* ---- los jugadores no lo ven nunca */
    {for(const {e} of cbs())e.pub=true;
      const ses=sesiones(),txt=x=>JSON.stringify(x);
      ok('scPub de la sesión en curso no enseña escenas; ni siquiera con «pub» a la fuerza',txt(scPub(act)).indexOf('Combate')<0&&scPub(act).escenas.length===0);
      for(const s of ses){const j={...s,campos:{...s.campos,estado:'jugada'}};ok('una sesión jugada con solo escenas de combate no se publica ('+s.nombre+')',scPub(j)===null,txt(scPub(j)));}
      const pubs=Object.entries(scSnapshot()).filter(([k])=>k.startsWith('pub:')),subido=txt(pubs);
      ok('lo que se sube como «pub:» no lleva el registro, el resumen ni el id del combate',!/recibe|Registro|Caídos|m1\\||m2\\|/.test(subido),subido.slice(0,300));
      const cr=txt(scCronica());
      ok('La Crónica (vista previa del máster) no trae el combate',!/Combate|recibe|Caídos/.test(cr.replace(/"nombre":"Sesión de prueba"/g,'')),cr.slice(0,300));}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,400));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__cronica.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

const pasada=(nombre,w,h)=>testNav(nombre,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:150000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-cron-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,`--window-size=${w},${h}`,'--virtual-time-budget=120000','--dump-dom',`http://127.0.0.1:${port}/__cronica.html`],{maxBuffer:64<<20,timeout:140000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err.filter(e=>!/^ResizeObserver loop/.test(e)),[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]+(c[2]?' → '+c[2]:'')),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=24,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
pasada('el combate terminado pasa a La Crónica solo para el máster, a 1440×900',1440,900);
