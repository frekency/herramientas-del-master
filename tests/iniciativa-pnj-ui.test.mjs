// Tabla incrustada en un objeto (campo rel): filas con rangos, tirada que elige una fila y la ficha sigue abierta.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest} from './lib.mjs';
import {testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const go=async h=>{location.hash=h;await wait(500);};
  try{
    await wait(1500);
    PREFS.bandejaDados=false;   /* este bloque prueba las reglas de la iniciativa con dados al azar y en el acto; la bandeja, más abajo */
    const q=s=>document.querySelector(s),click=async s=>{q(s).click();await wait(250);};
    const pjF=state.factions.find(f=>f.pc),enF=state.factions.find(f=>!f.pc);
    const mk=(n,f,t)=>({id:uid(),name:n,factionId:f.id,init:null,initBonus:2,hp:10,maxHp:10,temp:0,ac:12,conds:[],notes:'',ds:0,df:0,tpl:t,used:{},uses:{},la:0,lr:0,ex:false});
    state.creatures=[mk('Goblin 1',enF,'my:Goblin'),mk('Goblin 2',enF,'my:Goblin'),mk('Jefe',pjF,'my:Goblin Boss'),mk('Lyra',pjF,null)];
    const pcs=state.factions.filter(f=>!f.pc);
    sortInto(state);render();await wait(200);
    ok('hay criaturas',state.creatures.length===4);
    // una criatura puesta por error en la banda de los jugadores también cuenta como PNJ
    const gob=state.creatures[2];
    ok('la criatura en banda de jugadores es PNJ',esPNJ(gob));
    state.creatures.forEach(c=>c.init=null);
    const enem=enF;
    let orig=Math.random;
    q('[data-act="rollnpc"]').click();await wait(300);
    ok('pregunta quién lleva la sorpresa',!!q('dialog.ask [data-fid]')&&q('dialog.ask [data-nadie]').checked);
    q('dialog.ask [data-fid="'+enem.id+'"]').click();await wait(100);
    ok('marcar una banda desmarca «Nadie»',!q('dialog.ask [data-nadie]').checked);
    Math.random=()=>0.99;   // d20 = 20 para todos
    q('dialog.ask button[type=submit]').click();await wait(400);
    Math.random=orig;
    const sorp=state.creatures.filter(c=>c.factionId===enem.id&&esPNJ(c)),otros=state.creatures.filter(c=>c.factionId!==enem.id&&esPNJ(c));
    ok('todos los PNJ tienen iniciativa',state.creatures.filter(esPNJ).every(c=>c.init!=null));
    ok('la banda sorprendida tira con desventaja (20 y 20 → 20 +bono) y los demás normal',sorp.every(c=>c.init===20+(c.initBonus||0))&&otros.every(c=>c.init===20+(c.initBonus||0)));
    ok('queda ordenado automáticamente',state.order.map(id=>get(id).init??-99).every((v,i,a)=>!i||a[i-1]>=v));
    // desventaja real: forzamos 1.er dado alto y 2.º bajo → debe quedarse el bajo
    let n=0;Math.random=()=>(n++%2?0:0.99);
    state.creatures.filter(esPNJ).forEach(c=>c.init=null);
    q('[data-act="rollnpc"]').click();await wait(300);
    q('dialog.ask [data-fid="'+enem.id+'"]').click();q('dialog.ask button[type=submit]').click();await wait(400);Math.random=orig;
    ok('con desventaja se queda el dado más bajo',state.creatures.filter(c=>c.factionId===enem.id&&esPNJ(c)).every(c=>c.init===1+(c.initBonus||0)));
    q('[data-act="rollnpc"]').click();await wait(300);q('dialog.ask button.ghost').click();await wait(200);
    ok('cancelar no cambia nada',!q('dialog.ask'));
    /* ---- con la bandeja de dados: todos los d20 de los PNJ en UNA sola tirada, un único paso de deshacer; cancelar no cambia nada ---- */
    PREFS.bandejaDados=true;window.__dadosAnimMs=0;window.__dadosBandejaMs=0;window.__dadosResMs=0;
    const M={n:[],roll(notas){this.n.push(notas);return new Promise(r=>{window.__suelta=vals=>r(vals.map(v=>({rolls:v.map(x=>({value:x})),value:v.reduce((a,b)=>a+b,0)})));});}};
    window.__dadosMotor=M;
    const hasta=async(fn,n=200)=>{for(let i=0;i<n;i++){try{if(fn())return true;}catch(e){}await wait(30);}return false;};
    const pregunta=async ids=>{q('[data-act="rollnpc"]').click();await hasta(()=>!!q('dialog.ask [data-fid]'));for(const id of ids)q('dialog.ask [data-fid="'+id+'"]').click();q('dialog.ask button[type=submit]').click();await wait(50);};
    const suelta=async v=>{window.__suelta(v);await wait(80);};
    const nuevos=(noms,f)=>noms.map(n=>mk(n,f,null));
    state.iniMode='tirada';state.creatures=[...nuevos(['Orco 1','Orco 2','Orco 3','Orco 4','Orco 5'],enF),mk('Lyra',pjF,null)];sortInto(state);render();
    state.creatures.forEach(c=>c.init=null);
    let u0=undoStack.length;
    await pregunta([]);
    ok('5 PNJ → una sola tirada de la bandeja con 5d20',await hasta(()=>M.n.length===1)&&JSON.stringify(M.n[0])==='["5d20"]');
    ok('mientras ruedan los dados no cambia nada',state.creatures.filter(esPNJ).every(c=>c.init==null)&&undoStack.length===u0);
    await suelta([[3,7,11,15,19]]);
    await hasta(()=>state.creatures.filter(esPNJ).every(c=>c.init!=null));
    ok('los 5 resultados se reparten por orden (valor + bonificador)',JSON.stringify(state.creatures.filter(esPNJ).map(c=>c.init).sort((a,b)=>a-b))==='[5,9,13,17,21]'&&state.creatures.filter(esPNJ).every((c,i)=>c.init===[3,7,11,15,19][i]+2));
    ok('un único paso de deshacer',undoStack.length===u0+1&&M.n.length===1);
    ok('queda ordenado y en el historial de tiradas',state.order.map(id=>get(id).init??-99).every((v,i,a)=>!i||a[i-1]>=v)&&/Iniciativa tirada para 5 PNJ/.test(state.log[0].msg));
    undo();await wait(100);
    ok('deshacer quita las 5 iniciativas de una vez',state.creatures.filter(esPNJ).every(c=>c.init==null));
    // cancelar (Esc) con los dados rodando: no se cambia nada
    u0=undoStack.length;await pregunta([]);
    ok('segunda tirada pedida',await hasta(()=>M.n.length===2));
    document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await wait(500);
    ok('cancelar la tirada no cambia nada ni deja paso de deshacer',state.creatures.filter(esPNJ).every(c=>c.init==null)&&undoStack.length===u0);
    // por tipo con desventaja (sorpresa a los enemigos): 2 d20 por tipo → 4d20; se queda el menor de cada pareja
    state.iniMode='grupo';state.creatures=[...nuevos(['Goblin 1','Goblin 2'],enF),...nuevos(['Orco 1'],enF),mk('Lyra',pjF,null)];state.creatures.forEach((c,i)=>{if(i<2)c.tpl='my:Goblin';});sortInto(state);render();
    state.creatures.forEach(c=>c.init=null);u0=undoStack.length;
    await pregunta([enF.id]);
    ok('por tipo y con sorpresa: 2 tipos × 2 d20 = 4d20 en una tirada',await hasta(()=>M.n.length===3)&&JSON.stringify(M.n[2])==='["4d20"]');
    await suelta([[5,18,9,2]]);
    await hasta(()=>state.creatures.filter(esPNJ).every(c=>c.init!=null));
    ok('cada tipo se queda con el menor de su pareja y lo comparten sus criaturas',state.creatures.filter(c=>/^Goblin/.test(c.name)).every(c=>c.init===5+2)&&state.creatures.find(c=>c.name==='Orco 1').init===2+2&&undoStack.length===u0+1);
    // iniciativa fija: sin dados, no se abre la bandeja
    state.iniMode='fija';state.creatures.forEach(c=>c.init=null);await pregunta([]);
    await hasta(()=>state.creatures.filter(esPNJ).every(c=>c.init!=null));
    ok('iniciativa fija: sin dados (10 + bono) y sin tirada nueva en la bandeja',state.creatures.filter(esPNJ).every(c=>c.init===12)&&M.n.length===3);
    // «Repetir iniciativa» de una criatura: 1d20 por la bandeja
    state.iniMode='tirada';{const og=state.creatures.find(c=>c.name==='Orco 1'),u1=undoStack.length;state.expanded=og.id;render();
      q('.row[data-id="'+og.id+'"] [data-act="reroll"]').click();
      ok('«Repetir iniciativa»: 1d20 por la bandeja',await hasta(()=>M.n.length===4)&&JSON.stringify(M.n[3])==='["1d20"]'&&og.init===12);
      await suelta([[14]]);await hasta(()=>state.creatures.find(c=>c.name==='Orco 1').init===16);
      ok('«Repetir iniciativa» aplica el d20 + bonificador con un solo paso de deshacer',state.creatures.find(c=>c.name==='Orco 1').init===16&&undoStack.length===u1+1);}
    // «Empezar» con criaturas sin iniciativa: sus d20, todos juntos en una sola tirada; cancelar no empieza el combate
    state.active=false;state.creatures=[...nuevos(['Orco 1','Orco 2','Orco 3'],enF),mk('Lyra',pjF,null)];sortInto(state);render();state.creatures.forEach(c=>c.init=null);
    {const k=M.n.length,u3=undoStack.length;arrancar();
      ok('Empezar: 4 criaturas sin iniciativa → una sola tirada de 4d20 y el combate aún no ha empezado',await hasta(()=>M.n.length===k+1)&&JSON.stringify(M.n[k])==='["4d20"]'&&!state.active);
      arrancar();await wait(100);
      ok('otro «Empezar» mientras ruedan no abre otra tirada',M.n.length===k+1);
      await suelta([[2,4,6,8]]);await hasta(()=>state.active);
      ok('al parar, todas tienen su iniciativa, el combate empieza y queda un solo paso de deshacer',state.active&&state.creatures.every(c=>c.init!=null)&&state.creatures.map(c=>c.init-c.initBonus).sort((a,b)=>a-b).join()==='2,4,6,8'&&undoStack.length===u3+1);}
    // daño con dados escrito a mano (2d6+3): también por la bandeja, y aplicado al parar
    {const og=state.creatures.find(c=>c.name==='Orco 1');og.hp=og.maxHp=30;const u2=undoStack.length,k=M.n.length;applyHP(og,'dmg','2d6+3');
      ok('un daño con dados pide 2d6 a la bandeja y no cambia nada hasta que paran',await hasta(()=>M.n.length===k+1)&&JSON.stringify(M.n[k])==='["2d6"]'&&og.hp===30&&undoStack.length===u2);
      await suelta([[4,5]]);await hasta(()=>state.creatures.find(c=>c.name==='Orco 1').hp===18);
      ok('al parar los dados se aplica el daño (4+5+3) con un paso de deshacer',state.creatures.find(c=>c.name==='Orco 1').hp===18&&undoStack.length===u2+1&&/recibe 12 de daño \\(2d6\\+3/.test(state.log[0].msg));}
    /* ---- cada criatura recibe SU dado (o su pareja con sorpresa), no la suma: 3 sorprendidas + 1 sin sorpresa, modo «tirada» ---- */
    state.active=false;state.iniMode='tirada';state.creatures=[...nuevos(['Orco 1','Orco 2','Orco 3'],enF),mk('Jefe',pjF,'my:Goblin Boss'),mk('Lyra',pjF,null)];sortInto(state);render();state.creatures.forEach(c=>c.init=null);
    {const k=M.n.length,u=undoStack.length;await pregunta([enF.id]);
      ok('3 con desventaja + 1 normal = 7 d20 en una sola tirada',await hasta(()=>M.n.length===k+1)&&JSON.stringify(M.n[k])==='["7d20"]');
      await suelta([[5,18,9,2,14,16,11]]);await hasta(()=>state.creatures.filter(esPNJ).every(c=>c.init!=null));
      const ini=n=>state.creatures.find(c=>c.name===n).init;
      ok('cada una se queda con el menor de SU pareja (no la suma) y la del bando sin sorpresa con su dado',ini('Orco 1')===5+2&&ini('Orco 2')===2+2&&ini('Orco 3')===14+2&&ini('Jefe')===11+2&&undoStack.length===u+1);}
    /* ---- PG por dados al añadir: los d20 de iniciativa y los d8 de vida de las 3 criaturas, de golpe en una sola tirada ---- */
    state.active=true;state.hpMode='tirada';
    {const k=M.n.length,u=undoStack.length;
      q('#a-name').value='Trasgo';q('#a-qty').value='3';q('#a-hp').value='2d8+1';q('#a-bonus').value='1';q('#a-init').value='';q('#a-fac').value=enF.id;q('#addform').requestSubmit();
      ok('3 criaturas con 2d8+1: una sola tirada de 3d20 y 6d8, y nada cambia mientras ruedan',await hasta(()=>M.n.length===k+1)&&JSON.stringify(M.n[k])==='["3d20","6d8"]'&&!state.creatures.some(c=>/^Trasgo/.test(c.name))&&undoStack.length===u);
      await suelta([[5,10,15],[1,2,3,4,5,6]]);await hasta(()=>state.creatures.filter(c=>/^Trasgo/.test(c.name)).length===3);
      const tr=state.creatures.filter(c=>/^Trasgo/.test(c.name)).map(c=>[c.maxHp,c.init]).sort((a,b)=>a[0]-b[0]);
      ok('cada una con SUS dados: vida 4/8/12 e iniciativa 6/11/16, y un solo paso de deshacer',JSON.stringify(tr)==='[[4,6],[8,11],[12,16]]'&&undoStack.length===u+1);}
    /* ---- duplicar y añadir un grupo con vida por dados; recargas al empezar el turno ---- */
    MY.push({id:'rc1',n:'Dragoncillo',sz:'Small',ty:'Dragon',cr:'1',hp:30,hd:'3d8+3',ac:12,in:0,ab:[10,10,10,10,10,10],a:[['Aliento A','x','Recarga 5–6'],['Aliento B','x','Recarga 6']]});
    const dr=mk('Dragoncillo 1',enF,'my:rc1');state.creatures.push(dr);sortInto(state);state.expanded=dr.id;render();
    {const k=M.n.length,u=undoStack.length;q('.row[data-id="'+dr.id+'"] [data-act="dup"]').click();
      ok('«Duplicar» tira la vida (3d8) por la bandeja y no cambia nada hasta que paran',await hasta(()=>M.n.length===k+1)&&JSON.stringify(M.n[k])==='["3d8"]'&&state.creatures.filter(c=>c.tpl==='my:rc1').length===1&&undoStack.length===u);
      await suelta([[2,3,4]]);await hasta(()=>state.creatures.filter(c=>c.tpl==='my:rc1').length===2);
      ok('la copia recibe 2+3+4+3 PG con un paso de deshacer',state.creatures.filter(c=>c.tpl==='my:rc1'&&c.id!==dr.id).every(c=>c.maxHp===12&&c.hp===12)&&undoStack.length===u+1);}
    {const k=M.n.length,u=undoStack.length,g={id:'gx',n:'Bandidos',color:'#a33',tipo:'rivales',miembros:[{id:'mm1',k:'criatura',ref:'my:rc1',n:'Bicho',cant:2}]};
      grpAlCombate(g);
      ok('«Añadir el grupo»: iniciativa y vida de los 2 miembros en una sola tirada (2d20 y 6d8)',await hasta(()=>M.n.length===k+1)&&JSON.stringify(M.n[k])==='["2d20","6d8"]'&&!state.factions.some(f=>f.name==='Bandidos')&&undoStack.length===u);
      await suelta([[7,12],[1,1,1,2,2,2]]);await hasta(()=>state.factions.some(f=>f.name==='Bandidos')&&state.creatures.filter(c=>c.name.startsWith('Bicho')).length===2);
      const bf=state.factions.find(f=>f.name==='Bandidos'),tr=state.creatures.filter(c=>c.factionId===bf.id).map(c=>[c.maxHp,c.init]).sort((a,b)=>a[0]-b[0]);
      ok('cada miembro con SUS dados: vida 6 y 9, iniciativa 7 y 12, en un solo paso de deshacer',JSON.stringify(tr)==='[[6,7],[9,12]]'&&undoStack.length===u+1);}
    {const dd=get(dr.id);dd.used={'Aliento A':true,'Aliento B':true};const k=M.n.length,u=undoStack.length;beginTurn(dd);
      ok('dos recargas en el mismo turno: una sola tirada de 2d6 y no cambia nada hasta que paran',await hasta(()=>M.n.length===k+1)&&JSON.stringify(M.n[k])==='["2d6"]'&&get(dr.id).used['Aliento A']&&undoStack.length===u);
      await suelta([[5,4]]);await hasta(()=>!get(dr.id).used['Aliento A']);
      ok('cada recarga con su dado: la de 5-6 con un 5 se recarga y la de 6 con un 4 no',!get(dr.id).used['Aliento A']&&get(dr.id).used['Aliento B']===true&&undoStack.length===u+1);
      // si se cierra la bandeja antes de que paren, la recarga no se pierde: se aplica con dados al azar
      get(dr.id).used={'Aliento A':true};const k2=M.n.length,orig2=Math.random;Math.random=()=>0.99;beginTurn(get(dr.id));
      await hasta(()=>M.n.length===k2+1);document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
      ok('cerrar la bandeja a medias no pierde la recarga (dado al azar)',await hasta(()=>!get(dr.id).used['Aliento A']));Math.random=orig2;
      // con la bandeja apagada, tirada rápida en el acto
      PREFS.bandejaDados=false;get(dr.id).used={'Aliento B':true};Math.random=()=>0.99;const k3=M.n.length;beginTurn(get(dr.id));Math.random=orig2;
      ok('sin bandeja la recarga se resuelve en el acto y sin tirada nueva',!get(dr.id).used['Aliento B']&&M.n.length===k3);PREFS.bandejaDados=true;}
    /* la vida máxima no tira dados: 3d8+3 → 27 */
    state.hpMode='maxima';ok('vida máxima: 27 y sin dados que tirar',hpFrom(tpl('my:rc1'))===27&&hpDados(tpl('my:rc1'))===null);state.hpMode='media';
    /* ---- «Tirar iniciativa PNJ» solo a las que no tienen iniciativa; el cartel enseña una fila por criatura (sin sumar los d20) ---- */
    window.__dadosResMs=8000;PREFS.bandejaDados=true;state.active=false;state.iniMode='tirada';
    state.creatures=[...nuevos(['Orco 1','Orco 2','Orco 3'],enF),mk('Lyra',pjF,null)];sortInto(state);render();state.creatures.forEach(c=>c.init=null);
    state.creatures.find(c=>c.name==='Orco 2').init=15;
    {const k=M.n.length,u=undoStack.length;await pregunta([]);
      ok('«Tirar iniciativa PNJ» con una que ya la tiene: solo 2d20 (las pendientes)',await hasta(()=>M.n.length===k+1)&&JSON.stringify(M.n[k])==='["2d20"]');
      await suelta([[4,16]]);await hasta(()=>state.creatures.find(c=>c.name==='Orco 1').init!=null);
      const ini=n=>state.creatures.find(c=>c.name===n).init;
      ok('la que ya tenía iniciativa la conserva y las otras reciben su dado + bonificador, en un solo paso de deshacer',ini('Orco 2')===15&&ini('Orco 1')===6&&ini('Orco 3')===18&&undoStack.length===u+1);
      const r=document.querySelector('#dresul'),filas=[...r.querySelectorAll('.dresul-lista li')].map(li=>li.querySelector('.dresul-q').textContent+'='+li.querySelector('b').textContent);
      ok('el cartel no suma (ni 20 ni número gigante): una fila por criatura con su valor final, en el orden de iniciativa',r.classList.contains('lista')&&r.querySelector('.dresul-n').textContent===''&&filas.join()==='Orco 3=18,Orco 1=6');
      document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await wait(400);}
    // todas con iniciativa: aviso, la casilla sale marcada; sin marcarla no se tira nada y marcada se tira a todas
    state.creatures.filter(esPNJ).forEach(c=>c.init=10);
    {const k=M.n.length,u=undoStack.length;q('[data-act="rollnpc"]').click();await hasta(()=>!!q('dialog.ask [data-fid]'));
      ok('todas con iniciativa: aviso claro y la casilla «Volver a tirar…» sale marcada',/ya tienen iniciativa/.test(document.querySelector('#toast').textContent)&&!!q('dialog.ask [data-repetir]')&&q('dialog.ask [data-repetir]').checked);
      q('dialog.ask [data-repetir]').checked=false;q('dialog.ask button[type=submit]').click();await wait(300);
      ok('sin marcar la casilla no se tira nada',M.n.length===k&&undoStack.length===u&&state.creatures.filter(esPNJ).every(c=>c.init===10));
      q('[data-act="rollnpc"]').click();await hasta(()=>!!q('dialog.ask [data-fid]'));q('dialog.ask button[type=submit]').click();await wait(50);
      ok('marcada, vuelve a tirar a las 3 (3d20)',await hasta(()=>M.n.length===k+1)&&JSON.stringify(M.n[k])==='["3d20"]');
      await suelta([[1,2,3]]);await hasta(()=>state.creatures.filter(esPNJ).every(c=>c.init<10));
      ok('todas con su dado nuevo + 2 y un paso de deshacer',state.creatures.filter(esPNJ).map(c=>c.init).sort().join()==='3,4,5'&&undoStack.length===u+1);}
    // con una ya con iniciativa y sin ninguna casilla marcada se ve la casilla desmarcada; marcada, repite a todas
    state.creatures.find(c=>c.name==='Orco 3').init=null;
    {const k=M.n.length;q('[data-act="rollnpc"]').click();await hasta(()=>!!q('dialog.ask [data-fid]'));
      ok('la casilla sale desmarcada por defecto cuando faltan algunas',!!q('dialog.ask [data-repetir]')&&!q('dialog.ask [data-repetir]').checked);
      q('dialog.ask [data-repetir]').click();q('dialog.ask button[type=submit]').click();await wait(50);
      ok('con la casilla marcada tira a todas (3d20) aunque ya tengan',await hasta(()=>M.n.length===k+1)&&JSON.stringify(M.n[k])==='["3d20"]');
      await suelta([[7,8,9]]);await hasta(()=>state.creatures.filter(esPNJ).every(c=>c.init>=9));}
    /* ---- estados plegados por defecto; salvaciones contra muerte; muerta ---- */
    PREFS.bandejaDados=true;window.__dadosResMs=0;
    {const mkc=(n,f,hp)=>({...mk(n,f,null),hp,maxHp:10}),ly=mkc('Lyra',pjF,0),or=mkc('Orco',state.factions.find(f=>f.id==='en'),0),ali=mkc('Perro',state.factions.find(f=>f.id==='al'),0);
      state.creatures=[ly,or,ali];state.active=true;state.round=1;state.expanded=ly.id;state.order=[ly.id,or.id,ali.id];state.turnIdx=0;sortInto(state);state.turnIdx=state.order.indexOf(ly.id);render();await wait(100);
      const fila=id=>q('.row[data-id="'+id+'"]');
      ok('el panel de estados sale plegado y «Estados» lo abre y lo pliega',!!fila(ly.id).querySelector('.condbody[hidden]')&&fila(ly.id).querySelector('[data-act="condtog"]').getAttribute('aria-expanded')==='false');
      fila(ly.id).querySelector('[data-act="condtog"]').click();await wait(60);
      ok('al pulsar «Estados» se despliega',!fila(ly.id).querySelector('.condbody').hidden&&fila(ly.id).querySelector('[data-act="condtog"]').getAttribute('aria-expanded')==='true');
      fila(ly.id).querySelector('[data-act="cond"][data-k="asustado"]').click();await wait(100);
      ok('al aplicar un estado se vuelve a plegar, el contador cuenta 1 y el chip del estado queda a la vista',get(ly.id).conds.some(c=>c.key==='asustado')&&fila(ly.id).querySelector('.condbody').hidden&&fila(ly.id).querySelector('.condn').textContent==='1'&&!!fila(ly.id).querySelector('.meta [data-act="rmcond"]'));
      fila(ly.id).querySelector('[data-act="condtog"]').click();await wait(60);
      fila(ly.id).querySelector('[data-act="cond"][data-k="cegado"]').dispatchEvent(new MouseEvent('click',{bubbles:true,shiftKey:true}));await wait(100);
      ok('con Mayús el panel se queda abierto',get(ly.id).conds.some(c=>c.key==='cegado')&&!fila(ly.id).querySelector('.condbody').hidden);
      // casillas: salvaciones contra muerte a 0 PG, visibles y con borde (no invisibles)
      const pip=fila(ly.id).querySelector('.saves .pip.s'),cs=getComputedStyle(pip);
      ok('las casillas de salvación contra muerte (3 y 3) se ven: borde sólido y 3 de cada',fila(ly.id).querySelectorAll('.saves .pip.s').length===3&&fila(ly.id).querySelectorAll('.saves .pip.x').length===3&&cs.borderTopStyle==='solid'&&parseFloat(cs.borderTopWidth)>=2&&parseFloat(cs.width)>=20);
      ok('el rótulo es un botón accesible «Tirar la salvación contra muerte»',(()=>{const b=fila(ly.id).querySelector('.saves [data-act="dsave"]');return !!b&&b.tagName==='BUTTON'&&b.title==='Tirar la salvación contra muerte'&&b.getAttribute('aria-label')===b.title;})());
      state.expanded=or.id;render();await wait(60);
      ok('también el enemigo a 0 PG tiene su salvación contra muerte opcional',!!fila(or.id).querySelector('.saves [data-act="dsave"]'));
      or.hp=5;render();await wait(60);
      ok('con PG por encima de 0 y sin marcas no sale el bloque',!fila(or.id).querySelector('.saves'));
      or.hp=0;or.df=1;or.hp=4;render();await wait(60);
      ok('con marcas sí sale aunque tenga PG',!!fila(or.id).querySelector('.saves'));or.df=0;or.hp=0;
      // tirar el rótulo: un d20 negro en la bandeja, un paso de deshacer por tirada
      state.expanded=ly.id;render();await wait(60);
      let k=M.n.length,u=undoStack.length;fila(ly.id).querySelector('[data-act="dsave"]').click();
      ok('el d20 va a la bandeja en negro y no cambia nada hasta que paran',await hasta(()=>M.n.length===k+1)&&M.n[k][0].sides===20&&M.n[k][0].themeColor!=='#8c1c1c'&&!!M.n[k][0].themeColor&&get(ly.id).ds===0&&undoStack.length===u);
      await suelta([[14]]);await hasta(()=>get(ly.id).ds===1);
      ok('14 = un éxito, con un solo paso de deshacer',get(ly.id).ds===1&&get(ly.id).df===0&&undoStack.length===u+1);
      k=M.n.length;fila(ly.id).querySelector('[data-act="dsave"]').click();await hasta(()=>M.n.length===k+1);await suelta([[6]]);await hasta(()=>get(ly.id).df===1);
      ok('6 = un fallo',get(ly.id).df===1&&get(ly.id).ds===1);
      k=M.n.length;fila(ly.id).querySelector('[data-act="dsave"]').click();await hasta(()=>M.n.length===k+1);await suelta([[1]]);await hasta(()=>get(ly.id).df===3);
      const muertaOk=()=>get(ly.id).df===3&&muerta(get(ly.id));
      ok('1 natural = dos fallos: con 3 fallos y menos de 3 éxitos está muerta',muertaOk()&&skipped(get(ly.id)));
      state.turnIdx=state.order.indexOf(or.id);next();await wait(100);
      ok('muerta: no recibe turno (el siguiente salta a quien toque) y se marca en su fila y en la tira de turnos',state.order[state.turnIdx]!==ly.id&&!!fila(ly.id).classList.contains('muerta')&&!!fila(ly.id).querySelector('.chip-muerta')&&!!document.querySelector('#rail .tok.muerta'));
      ok('muerta: sin anillo de PG vivo ni turno; el contador del bando la da por caída',!fila(ly.id).querySelector('.anillo')&&/0\\/1/.test(document.querySelector('#fsum').textContent));
      state.expanded=ly.id;render();await wait(60);
      const u2=undoStack.length;fila(ly.id).querySelector('[data-act="nomuerte"]').click();await wait(80);
      ok('«Cancelar la muerte» deja 2 fallos, sigue a 0 PG y es un paso de deshacer',get(ly.id).df===2&&get(ly.id).hp===0&&!muerta(get(ly.id))&&undoStack.length===u2+1);
      k=M.n.length;fila(ly.id).querySelector('[data-act="dsave"]').click();await hasta(()=>M.n.length===k+1);await suelta([[3]]);await hasta(()=>muerta(get(ly.id)));
      const u3=undoStack.length;fila(ly.id).querySelector('[data-act="revivir"]').click();await wait(80);
      ok('«Revivir»: 1 PG, marcas a cero, sin «inconsciente» y un paso de deshacer',get(ly.id).hp===1&&get(ly.id).ds===0&&get(ly.id).df===0&&!get(ly.id).conds.some(c=>c.key==='inconsciente')&&undoStack.length===u3+1&&!skipped(get(ly.id)));
      get(ly.id).hp=0;get(ly.id).ds=1;get(ly.id).df=1;render();await wait(60);
      k=M.n.length;fila(ly.id).querySelector('[data-act="dsave"]').click();await hasta(()=>M.n.length===k+1);await suelta([[20]]);await hasta(()=>get(ly.id).hp===1);
      ok('20 natural: recupera 1 PG y se reinician las marcas',get(ly.id).hp===1&&get(ly.id).ds===0&&get(ly.id).df===0);
      get(ly.id).hp=0;get(ly.id).ds=2;get(ly.id).df=0;render();await wait(60);
      k=M.n.length;fila(ly.id).querySelector('[data-act="dsave"]').click();await hasta(()=>M.n.length===k+1);await suelta([[10]]);await hasta(()=>get(ly.id).ds===3);
      ok('10 = éxito; con 3 éxitos queda estable (no muerta) y se sigue sin saltar',get(ly.id).ds===3&&!muerta(get(ly.id))&&!skipped(get(ly.id)));
      // aliado: con 3 fallos también muere; el enemigo a 0 PG, como siempre (se salta, pero no «muere»)
      ali.df=3;ali.ds=0;ok('un aliado a 0 PG con 3 fallos está muerto y se salta',muerta(ali)&&skipped(ali));ok('un enemigo a 0 PG se salta como siempre pero no «muere»',!muerta(or)&&skipped(or));
      ali.hp=0;ali.df=0;ok('un aliado a 0 PG con menos de 3 fallos no se salta (tiene sus salvaciones)',!skipped(ali));
      // con 1 PG o más se reinician las marcas (daño y curación)
      ali.df=2;ali.ds=1;applyHP(ali,'heal','3');await wait(100);
      ok('curar desde 0 PG reinicia las marcas',get(ali.id).hp===3&&get(ali.id).ds===0&&get(ali.id).df===0);
      // un daño a 0 PG suma un fallo y el tercero mata
      ali.hp=0;ali.df=2;applyHP(ali,'dmg','2');await wait(100);
      ok('a 0 PG, un daño suma un fallo y el tercero deja muerto al aliado',get(ali.id).df===3&&muerta(get(ali.id))&&/muere/.test(state.log[0].msg));
      // bandeja apagada: tirada rápida con aviso
      PREFS.bandejaDados=false;ly.hp=0;ly.ds=0;ly.df=0;state.expanded=ly.id;render();await wait(60);const k4=M.n.length;
      fila(ly.id).querySelector('[data-act="dsave"]').click();await wait(100);
      ok('sin bandeja: tirada rápida con un aviso con el resultado y sin tirada nueva en la bandeja',M.n.length===k4&&/salvación contra muerte \\d+ → /.test(document.querySelector('#toast').textContent)&&(get(ly.id).ds+get(ly.id).df>0||get(ly.id).hp===1));
      PREFS.bandejaDados=true;}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__iniciativa.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('iniciativa PNJ: sorpresa por bandas y orden automático',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-in-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__iniciativa.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=40,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
