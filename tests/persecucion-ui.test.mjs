// La persecución como mapa táctico del libro del combate (js/combate/persecucion.js + css/combate/libro-persecucion.css), en el navegador:
//  - se crea desde la portada del mapa vacío («Crear persecución») o con «+ Persecución»; es un mapa táctico más (cinta con su estado) y se deshace de un paso;
//  - la página «Persecución» (pista, turno, tiradas pendientes), los participantes a la derecha, «Opciones» propias; Bandos y Encuentros no salen;
//  - añadir presas y perseguidores, iniciativa y empezar (la bandeja se apaga: tirada rápida, y Math.random fijo), Dash, turno, atajos de teclado, tiradas pendientes en una sola tirada;
//  - presa alcanzada (seguir sin captura, terminar), final con su escena en La Crónica («Persecución: …», solo para el máster) y «Nueva persecución»;
//  - la partida en marcha se guarda en un encuentro automático con su tipo y se retoma en un mapa nuevo; el rol jugador no ve nada de esto.
// Dos pasadas: 1440×900 (el libro de dos páginas) y 600×900 (una columna). Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, se saltan.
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

const mk=(id,name,fac)=>({id,name,factionId:fac,init:null,initBonus:1,hp:10,maxHp:10,temp:0,ac:12,conds:[],notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0});
const FAC=[{id:'pj',name:'Jugadores',color:'#3d7bd9',pc:true},{id:'al',name:'Aliados',color:'#3fa266',pc:false},{id:'en',name:'Enemigos',color:'#d0453c',pc:false}];
const EV={lista:[],hecho:{},descartado:{},retorno:{},pend:[],reloj:{acum:0,corre:false,desde:0}};
/* m1: un mapa de combate vacío (la entrada «Crear persecución»); m2: una persecución sin empezar con tres criaturas por asignar */
const ESTADO={example:false,factions:FAC,creatures:[],order:[],active:false,turnIdx:0,round:1,total:0,skipDead:true,tickDur:true,hpRoll:false,hpMode:'media',iniMode:'tirada',
  autoRecharge:true,adv:0,lastRoll:null,log:[],expanded:null,ev:EV,
  mapasTacticos:[{id:'m1',nombre:'Combate'},{id:'m2',nombre:'El mercado',tipo:'persecucion'}],mapaFoco:'m1',
  mapasDormidos:{m2:{creatures:[mk('a1','Lyra','pj'),mk('a2','Goblin 1','en'),mk('a3','Goblin 2','en')],order:['a1','a2','a3'],active:false,turnIdx:0,round:1,total:0,log:[],summary:null,ev:EV,expanded:null,persecucion:{}}}};

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();localStorage.setItem('combat-tracker-v1',${JSON.stringify(JSON.stringify(ESTADO))});location.hash='#combate';</script>`;

const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n,!!v,x]),Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)];
  const hasta=async fn=>{for(let i=0;i<400;i++){try{if(fn())return true;}catch(e){}await wait(15);}return false;};
  const cuando=async(n,fn,dx)=>{const v=await hasta(fn);ok(n,v,v?'':(()=>{try{return dx?dx():'';}catch(e){return 'dx: '+e;}})());return v;};
  const kd=(el,k)=>el.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
  const armado=sel=>{const b=Q(sel);b.dataset.armed='1';b.click();};
  const fijo=f=>{const o=Math.random;Math.random=()=>0.5;try{f();}finally{Math.random=o;}};
  const cambia=(sel,v)=>{const e=Q(sel);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));};
  const tabs=()=>QA('#mtlist [role=tab]'),vis=el=>!!el&&getComputedStyle(el).display!=='none'&&!el.hidden;
  const P1=()=>state.persecucion,part=id=>P1().participantes.find(p=>p.id===id);
  const foco=()=>state.mapasTacticos.find(m=>m.id===state.mapaFoco);
  const cbs=()=>CP.filter(i=>i.tipo==='sesion').flatMap(s=>(s.campos.escenas||[]).filter(e=>e.cb).map(e=>({s,e})));
  const cr=(id,name,fac)=>({id,name,factionId:fac,init:null,initBonus:1,hp:10,maxHp:10,temp:0,ac:12,conds:[],notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0});
  try{
    ${ACCESO_JS}await window.__acEsperar();
    await cuando('el combate se pinta',()=>document.documentElement.dataset.page==='combate'&&!!Q('#list')&&tabs().length===2,()=>document.documentElement.dataset.page);
    PREFS.bandejaDados=false;   // tirada rápida; «fijo» la deja determinista (un d20 da 11) solo mientras se hace el clic que tira
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}const it=document.getElementById('intro');if(it)it.hidden=true;await wait(100);}
    const libro=cbOn;
    ok('(máster)',!esJug());
    ok('la tira lleva «+ Combate» y «+ Persecución», y la cinta del mapa de persecución dice «Sin empezar»',!!Q('#mtnew')&&!!Q('#mtnewp')&&/Sin empezar/.test(tabs()[1].textContent)&&tabs()[1].closest('.mtt').dataset.tipo==='persecucion',tabs()[1].textContent);
    ok('fuera de una persecución no se ve nada de ella',Q('main.wrap').dataset.cbtipo===undefined&&!vis(Q('#perpag'))&&!vis(Q('#perlado'))&&!vis(Q('#peropc')));

    /* ---- crear: desde la portada del mapa vacío (libro) y deshacer */
    if(libro){
      await cuando('la portada del mapa vacío ofrece «Crear persecución»',()=>!!Q('#cbpenc [data-tac=perqui]')&&!Q('#cbpenc').hidden);
      Q('#cbpenc [data-tac=perqui]').click();
      await cuando('el mapa vacío pasa a ser una persecución',()=>foco().tipo==='persecucion'&&!!P1()&&P1().fase==='preparada'&&Q('main.wrap').dataset.cbtipo==='persecucion',()=>JSON.stringify(foco()));
      ok('la página Persecución se ve y la lista de iniciativa, no',vis(Q('#perpag'))&&vis(Q('#perlado'))&&!vis(Q('#list'))&&!vis(Q('.listhead')));
      ok('la cinta de la primera página dice «Persecución» con el icono del viento; Bandos y «Añadir criatura» no salen',Q('#cbp-iniciativa .cb-tx').textContent==='Persecución'&&Q('#cbp-iniciativa use').getAttribute('href')==='#i-wind'&&Q('#cbp-bandos').hidden&&Q('#cbp-anadir').hidden&&QA('#cbpags [role=tab]:not([hidden])').length===4);
      ok('la cinta del mapa lo anuncia como persecución sin empezar',tabs()[0].closest('.mtt').dataset.tipo==='persecucion'&&/Sin empezar/.test(tabs()[0].textContent),tabs()[0].textContent);
      undo();
      await cuando('un solo Deshacer devuelve el mapa a combate, sin rastro de persecución',()=>foco().tipo==='combate'&&!('persecucion' in state)&&Q('main.wrap').dataset.cbtipo===undefined&&!vis(Q('#perpag')),()=>JSON.stringify(foco()));
    }
    /* ---- crear con «+ Persecución» */
    Q('#mtnewp').click();
    await cuando('«+ Persecución» crea un mapa de persecución, lo enfoca y se deshace de un paso',()=>state.mapasTacticos.length===3&&foco().tipo==='persecucion'&&/Persecución/.test(foco().nombre)&&P1().fase==='preparada',()=>JSON.stringify(state.mapasTacticos));
    undo();
    await cuando('(deshecho)',()=>state.mapasTacticos.length===2&&state.mapaFoco==='m1');

    /* ---- la persecución sembrada: añadir presas y perseguidores */
    mtEnfocar('m2');
    await cuando('el mapa «El mercado» en foco, con tres criaturas sin asignar',()=>state.mapaFoco==='m2'&&Q('main.wrap').dataset.cbtipo==='persecucion'&&QA('.per-libres li').length===3,()=>Q('#perlado').textContent);
    ok('sin empezar: «Empezar» no está activo (falta una presa y un perseguidor) y la distancia vale 10',Q('[data-per=empezar]').disabled&&Q('#per-dist').value==='10');
    Q('[data-per=asigna][data-id=a1][data-rol=presa]').click();
    await cuando('Lyra entra como presa',()=>P1().participantes.length===1&&part('a1').rol==='presa'&&QA('.per-libres li').length===2,()=>JSON.stringify(P1().participantes));
    Q('[data-per=asigna][data-id=a2][data-rol=perseguidor]').click();
    await cuando('Goblin 1 entra como perseguidor',()=>P1().participantes.length===2&&part('a2').rol==='perseguidor');
    Q('[data-per=asigna][data-id=a3][data-rol=perseguidor]').click();
    await cuando('Goblin 2 entra y ya no queda nadie sin asignar',()=>P1().participantes.length===3&&!Q('.per-libres'),()=>Q('#perlado').textContent);
    ok('la lista de participantes agrupa presas y perseguidores',/Presas \\(1\\)/.test(Q('#perlado').textContent)&&/Perseguidores \\(2\\)/.test(Q('#perlado').textContent)&&QA('#perlado .per-p').length===3);
    ok('cada participante tiene sus datos (casilla y velocidad) y un botón de ajustes de 44 px',/casilla 0/.test(Q('#per-p-a1').textContent)&&/velocidad .*6 casillas/.test(Q('#per-p-a1').textContent)&&Q('#per-p-a1 summary').getBoundingClientRect().height>=43.5);
    ok('«Empezar» ya está activo; «Tirar iniciativa» dice cuántos faltan',!Q('[data-per=empezar]').disabled&&/Tirar iniciativa \\(3\\)/.test(Q('[data-per=tirarini]').textContent),Q('[data-per=tirarini]').textContent);
    ok('«Opciones» enseña las de la persecución (no las del combate)',(()=>{if(libro)cbIr('opciones');return vis(Q('#peropc'))&&!vis(Q('[data-cbp=opciones]'))&&!!Q('#peropc [data-pc=distCaptura]');})());
    if(libro)cbIr('iniciativa');

    /* ---- empezar: una sola tirada de iniciativa (bandeja apagada) y empieza la persecución */
    fijo(()=>Q('[data-per=empezar]').click());
    await cuando('empieza: fase de turnos, iniciativa de todos (d20 11 + 1) y las presas a la distancia fijada',()=>P1().fase==='turnos'&&P1().participantes.every(p=>p.init===12)&&part('a1').pos===10&&part('a2').pos===0,()=>JSON.stringify(P1()));
    ok('el registro del mapa lleva la cabecera «Ronda 1» y «Empieza la persecución»',state.log.some(l=>l.round&&l.msg==='Ronda 1')&&state.log.some(l=>/Empieza la persecución/.test(l.msg)));
    ok('turno de Lyra: la cabecera de turnos, la tira y el botón de siguiente lo dicen',Q('#cbquien').textContent==='Lyra'&&QA('#rail .tok').length===3&&/Terminar turno/.test(Q('#next').textContent)&&!Q('#next').disabled&&document.documentElement.hasAttribute('data-mesa'),Q('#cbquien').textContent);
    ok('la pista es una imagen descrita (role=img con aria-label) y marca el turno',Q('.per-pista').getAttribute('role')==='img'&&/Lyra \\(presa\\) en la casilla 10/.test(Q('.per-pista').getAttribute('aria-label'))&&Q('.per-carril[data-turno] .per-nom').textContent==='Lyra');
    ok('el estado va en un aviso para lectores de pantalla (aria-live)',Q('#perlive').getAttribute('aria-live')==='polite'&&Q('.per-estado')&&/Ronda 1 · turno de Lyra/.test(Q('.per-estado').textContent),Q('.per-estado')&&Q('.per-estado').textContent);
    ok('la cinta del mapa dice «Ronda 1»',/Ronda 1/.test(tabs()[1].textContent),tabs()[1].textContent);
    ok('el botón «Terminar» de la barra es el de la persecución',/persecución/.test(Q('#endbtn').title)&&Q('#prev').disabled);

    /* ---- el turno: Dash, moverse y terminar turno */
    cambia('#per-dash','1');
    await cuando('el Dash elegido se queda en el selector',()=>Q('#per-dash').value==='1');
    Q('[data-per=mover]').click();
    await cuando('Lyra se mueve 12 casillas con 1 Dash (6 de velocidad ×2)',()=>part('a1').pos===22&&part('a1').dashes===1&&part('a1').movido,()=>JSON.stringify(part('a1')));
    ok('ya se ha movido: el botón lo dice y no se puede repetir',Q('[data-per=mover]').disabled&&/Ya se ha movido/.test(Q('[data-per=mover]').textContent));
    Q('[data-per=turno]').click();
    await cuando('«Terminar turno» pasa al siguiente (Goblin 1) y lo anuncia',()=>P1().turno===1&&Q('#cbquien').textContent==='Goblin 1'&&/Goblin 1/.test(Q('#perlive').textContent),()=>Q('#cbquien').textContent+' '+Q('#perlive').textContent);
    /* teclado: → termina el turno (el combate de siempre usa los mismos atajos) */
    kd(document.body,'ArrowRight');
    await cuando('→ termina el turno de Goblin 1 (avanza 6 casillas) y pasa a Goblin 2',()=>P1().turno===2&&part('a2').pos===6,()=>JSON.stringify(P1().participantes.map(p=>p.pos))+P1().turno);
    kd(document.body,'n');
    await cuando('n lo hace con el último: cuenta 0 sin tirada (Lyra sigue a la vista) y empieza la ronda 2',()=>P1().ronda===2&&P1().fase==='turnos'&&P1().turno===0&&state.log.some(l=>l.round&&l.msg==='Ronda 2'),()=>JSON.stringify([P1().ronda,P1().fase,P1().turno]));

    /* ---- la partida en marcha se guarda en un encuentro automático, con su tipo */
    partidaSincroniza();
    await cuando('el guardado automático crea un encuentro con la partida de la persecución (tipo y estado)',()=>PRESETS.length===1&&PRESETS[0].partida.tipo==='persecucion'&&PRESETS[0].partida.persecucion.ronda===2&&foco().encId===PRESETS[0].id,()=>JSON.stringify(PRESETS.map(p=>[p.id,p.n,p.partida&&p.partida.tipo])));
    ok('«Retomar» la lista como persecución con su ronda y sus participantes',(()=>{const l=partidasPendientes();return l.length===1&&l[0].resumen.tipo==='persecucion'&&l[0].resumen.ronda===2&&l[0].resumen.criaturas===3;})(),JSON.stringify(partidasPendientes().map(x=>x.resumen)));
    ok('lo que ya está abierto en un mapa no se ofrece para retomar',mtPartidas().length===0);
    {const lobo=Persecucion.vacia({participantes:[{id:'w1',nombre:'Lobo',rol:'perseguidor',init:15},{id:'w2',nombre:'Ciervo',rol:'presa',init:10,pos:8}]});
      ok('(una persecución de otro dispositivo)',Persecucion.iniciar(lobo,{}).ok);
      const fo=Partida.foto({creatures:[cr('w1','Lobo','en'),cr('w2','Ciervo','al')],order:['w1','w2'],active:false,turnIdx:0,round:1,total:0,log:[{r:1,msg:'Ronda 1',round:true}],summary:null,ev:Eventos.crear([]),persecucion:lobo},state.factions,{nombre:'Caza en el bosque',ts:Date.now()});
      PRESETS.push({id:'perajena',n:'Caza en el bosque',items:[],eventos:[],auto:true,partida:fo});savePresets();}
    const n0=state.mapasTacticos.length,u0=undoLbls.length;
    const rr=partidaRetomar('perajena');
    ok('retomarla crea un mapa de persecución nuevo en foco, con su estado, en un solo paso de deshacer',rr.ok&&state.mapasTacticos.length===n0+1&&state.mapaFoco===rr.mapa&&foco().tipo==='persecucion'&&foco().nombre==='Caza en el bosque'&&foco().encId==='perajena'&&P1().fase==='turnos'&&P1().participantes.length===2&&state.creatures.length===2&&undoLbls.length===u0+1&&Q('main.wrap').dataset.cbtipo==='persecucion',JSON.stringify(rr)+JSON.stringify(foco()));
    ok('y pinta su pista con los dos participantes',await hasta(()=>QA('.per-carril').length===2));
    ok('verificar: sin repetidos entre mapas',MapasTacticos.verificar(state).length===0,MapasTacticos.verificar(state).join());
    undo();
    await cuando('deshacer quita el mapa retomado (la partida sigue en su encuentro) y vuelve a «El mercado»',()=>state.mapasTacticos.length===n0&&state.mapaFoco==='m2'&&!!PRESETS.find(p=>p.id==='perajena').partida,()=>JSON.stringify(state.mapasTacticos));
    PRESETS.splice(PRESETS.findIndex(p=>p.id==='perajena'),1);savePresets();

    /* ---- tiradas pendientes: dos salvaciones de CON por esprintar de más, en una sola tirada */
    perAccion('prueba',t=>Persecucion.corregir(t,'a1',{dashes:3}));
    await cuando('(Lyra ha gastado ya sus 3 Dash)',()=>part('a1').dashes===3&&Q('#cbquien').textContent==='Lyra');
    cambia('#per-dash','2');await cuando('(2 Dash elegidos)',()=>Q('#per-dash').value==='2');
    ok('el aviso dice que habrá 2 salvaciones de Constitución CD 10',/2 salvaciones de Constitución CD 10/.test((Q('.per-aviso')||{textContent:''}).textContent),(Q('.per-aviso')||{textContent:''}).textContent);
    Q('[data-per=mover]').click();
    await cuando('Lyra avanza 18 casillas con 2 Dash y debe 2 salvaciones',()=>part('a1').pos===40&&part('a1').saveCon===2,()=>JSON.stringify(part('a1')));
    Q('[data-per=turno]').click();
    await cuando('al cerrar el turno salen 2 tiradas pendientes de Lyra, con su tirada en la bandeja y a mano',()=>P1().pendientes.length===2&&QA('#percuerpo .per-carta').length===2&&!!Q('[data-per=todas]')&&!!Q('[data-per=tira]')&&!!Q('[data-per=exito]'),()=>JSON.stringify(P1().pendientes));
    ok('mientras hay tiradas pendientes no se puede pasar de turno',Q('#next').disabled&&!Q('[data-per=turno]'));
    fijo(()=>Q('[data-per=todas]').click());
    await cuando('«Tirar todas a la vez» resuelve las dos (d20 11 contra CD 10: aguanta) y pasa el turno',()=>P1().pendientes.length===0&&P1().turno===1&&P1().registro.filter(r=>/aguanta el esprint/.test(r.t)).length===2&&part('a1').agot===0,()=>JSON.stringify([P1().pendientes,P1().turno,P1().registro.slice(-3)]));

    /* ---- presa alcanzada: seguir sin captura, deshacer y terminar */
    perAccion('prueba',t=>Persecucion.corregir(t,'a2',{pos:part('a1').pos-1}));
    await cuando('el líder queda a una casilla: la presa está alcanzada y la persecución espera al máster',()=>P1().fase==='alcanzada'&&Persecucion.alcanzadas(P1())[0]==='a1'&&!!Q('.per-alcanzada'),()=>JSON.stringify([P1().fase,part('a1').alcanzada]));
    ok('el botón de turno se desactiva, la cinta dice «Alcanzada» y se ofrecen las tres salidas',Q('#next').disabled&&/Alcanzada/.test(tabs()[1].textContent)&&!!Q('[data-per=fincombate]')&&!!Q('[data-per=finnada]')&&!!Q('[data-per=seguir]'),tabs()[1].textContent);
    Q('[data-per=seguir]').click();
    await cuando('«Seguir (no cuenta)» quita la captura y no vuelve a marcarse sola',()=>P1().fase==='turnos'&&!part('a1').alcanzada&&P1().config.capturaAuto===false,()=>JSON.stringify([P1().fase,P1().config]));
    undo();
    await cuando('un solo Deshacer devuelve la espera por la presa alcanzada',()=>P1().fase==='alcanzada'&&P1().config.capturaAuto===true);
    Q('[data-per=fincombate]').click();
    await cuando('«Terminar y pasar a combate» cierra la persecución por captura y deja el resumen del mapa',()=>P1().fase==='terminada'&&P1().resultado.motivo==='captura'&&P1().resultado.destino==='combate'&&!!state.summary&&state.summary.tipo==='persecucion'&&state.summary.presas.join()==='Lyra',()=>JSON.stringify([P1().fase,state.summary]));
    ok('el resumen no sale como el de un combate: la página derecha enseña el final de la persecución',Q('#endsum').hidden&&!!Q('.per-fin')&&/Persecución terminada/.test(Q('.per-fin').textContent));
    ok('al terminar se apaga el modo de juego de la barra y la cinta dice «Terminada»',!document.documentElement.hasAttribute('data-mesa')&&/Terminada/.test(tabs()[1].textContent),tabs()[1].textContent);

    /* ---- La Crónica: una escena «Persecución: …» solo para el máster */
    await cuando('La Crónica guarda una escena de la persecución en «Combates del …»',()=>cbs().length===1,()=>JSON.stringify(CP.map(i=>i.nombre)));
    {const A=cbs()[0];
      ok('en una sesión «Combates del …», con el título de persecución y tipo combate (solo máster, sin publicar)',A.s.nombre.startsWith('Combates del ')&&A.s.campos.auto==='combates'&&A.e.t==='Persecución: El mercado'&&A.e.tipo==='combate'&&A.e.pub===false,JSON.stringify([A.s.nombre,A.e.t,A.e.tipo]));
      ok('su resumen es el de la persecución y su registro el del mapa',/^Persecución en «El mercado»/.test(A.e.cbr)&&/Presas: /.test(A.e.cbr)&&/Resultado: /.test(A.e.cbr)&&/Empieza la persecución/.test(A.e.reg)&&/aguanta el esprint/.test(A.e.reg),A.e.cbr+'\\n'+A.e.reg.slice(0,200));
      ok('el panel de fin dice «Guardado en La Crónica» con enlace y «No guardar»',/Guardado en La Crónica/.test(Q('.per-fin').textContent)&&Q('.per-fin a[data-act=cbcronver]').getAttribute('href')==='#campana/sesion/'+A.s.id&&!!Q('.per-fin [data-act=cbcronquita]'));
      for(const x of cbs())x.e.pub=true;
      ok('nunca se publica a los jugadores (ni a la fuerza)',JSON.stringify(scPub(A.s)).indexOf('Persecución')<0);}
    Q('.per-fin [data-act=cbcronquita]').click();
    await cuando('«No guardar» la quita',()=>cbs().length===0&&/No se ha guardado en La Crónica/.test(Q('.per-fin').textContent),()=>JSON.stringify(CP.map(i=>i.nombre)));
    undo();
    await cuando('Deshacer la devuelve',()=>cbs().length===1&&/Guardado en La Crónica/.test(Q('.per-fin').textContent));

    /* ---- «Nueva persecución con los mismos participantes» */
    armado('[data-per=nueva]');
    await cuando('vuelve a prepararse con los tres, sin iniciativa, sin resumen y con el registro limpio',()=>P1().fase==='preparada'&&P1().participantes.length===3&&P1().participantes.every(p=>p.init==null)&&state.summary===null&&state.log.length===1&&!!Q('[data-per=tirarini]'),()=>JSON.stringify([P1().fase,state.summary,state.log.length]));
    undo();
    await cuando('(deshacer vuelve al final)',()=>P1().fase==='terminada'&&!!state.summary);

    /* ---- una columna (≤ 680 px): las mismas piezas, sin desbordar, con objetivos de 44 px */
    if(!libro){
      armado('[data-per=nueva]');await cuando('(preparada otra vez)',()=>P1().fase==='preparada');
      ok('sin desbordamiento horizontal',document.documentElement.scrollWidth<=innerWidth,document.documentElement.scrollWidth+' > '+innerWidth);
      ok('los botones de la persecución miden 44 px o más',QA('#perpag .btn,#perlado .btn').filter(b=>b.getClientRects().length).every(b=>b.getBoundingClientRect().height>=43.5),QA('#perpag .btn,#perlado .btn').filter(b=>b.getBoundingClientRect().height<43.5).map(b=>b.textContent).join('|'));
      ok('la pista cabe en la ventana',Q('.per-pista').getBoundingClientRect().right<=innerWidth+0.5);
    }else{
      ok('en el libro, los botones de la persecución miden 44 px o más',QA('#perpag .btn,#perlado .btn').filter(b=>b.getClientRects().length).every(b=>b.getBoundingClientRect().height>=43.5),QA('#perpag .btn,#perlado .btn').filter(b=>b.getBoundingClientRect().height<43.5).map(b=>b.textContent).join('|'));
    }

    /* ---- rol jugador: nada de esto ---- */
    {const act=Store.campaigns.active();Store.campaigns.setRol(act,'jugador');render();
      await cuando('rol jugador: ni páginas ni botones de la persecución',()=>!vis(Q('#perpag'))&&!vis(Q('#perlado'))&&!vis(Q('#peropc'))&&QA('[data-per]').every(b=>b.getClientRects().length===0),()=>QA('[data-per]').length+'');}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,400));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__persecucion.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

const pasada=(nombre,w,h)=>testNav(nombre,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:200000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-per-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,`--window-size=${w},${h}`,'--virtual-time-budget=180000','--dump-dom',`http://127.0.0.1:${port}/__persecucion.html`],{maxBuffer:64<<20,timeout:190000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err.filter(e=>!/^ResizeObserver loop/.test(e)),[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]+(c[2]?' → '+c[2]:'')),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=60,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
pasada('la persecución en el libro del combate: crear, jugar, terminar y retomar, a 1440×900',1440,900);
pasada('la persecución en una columna, a 600×900',600,900);
