import '../servicios/estado-combate.js';
import {$,CLABEL,esc,sgn,uid} from '../servicios/utilidades-iniciales.js';
import {cTpl,laMax,lrMax,tpl} from '../servicios/bestiario-datos.js';
import {_set_state,save,state,undoStack} from '../servicios/estado-combate.js';
import {dadosBandeja,dadosBandejaOn,dadosExpr,dadosTxt} from '../servicios/dados-bandeja.js';
import {render} from './combate-render.js';
import {addCreature,nextName} from './combate-acciones.js';
import {CP,cpLoad,cpName} from './campana-datos.js';
import {_set_cpLoaded,cpLoaded,cpNpcFila} from './campana.js';
/* ---------- helpers ---------- */
// varios mapas tácticos: `state` es el que está en foco; los demás viven en state.mapasDormidos con la misma forma
const mtDatos=(s=state)=>[s,...Object.values(s.mapasDormidos&&typeof s.mapasDormidos==='object'?s.mapasDormidos:{})];   // los datos de cada mapa táctico (el que está en foco primero)
const todasCriaturas=()=>MapasTacticos.criaturas(state).map(x=>x.criatura);   // las de todos los mapas tácticos (PG con las fichas, ejemplos, bandos usados…)
const get=id=>state.creatures.find(c=>c.id===id);
// la criatura en cualquier mapa táctico (primero el que está en foco): las fichas del mapa de la mesa la siguen aunque esté en otro
const getAny=id=>get(id)||mtDatos().map(d=>(d.creatures||[]).find(c=>c.id===id)).find(Boolean);
// «Hay un combate en curso» en cualquier mapa táctico: n = mapas tácticos activos; ronda = la del que está en foco si está activo, si no la del primero activo
function combateEnCurso(){const a=MapasTacticos.resumen(state).filter(m=>m.activo);if(!a.length)return {n:0,ronda:0};return {n:a.length,ronda:(a.find(m=>m.enFoco)||a[0]).ronda};}
// el texto de la portada: con uno, el de siempre («combate en curso, ronda N»; sep cambia la coma); con dos o más, «N combates en curso»
const combateEnCursoTxt=(sep=', ')=>{const e=combateEnCurso();return e.n>1?`${e.n} combates en curso`:`combate en curso${sep}ronda ${e.ronda}`;};
const fac=id=>state.factions.find(f=>f.id===id)||{name:'¿?',color:'#888',pc:false};
const isPC=c=>fac(c.factionId).pc;
const skipped=c=>state.skipDead&&c.hp<=0&&!isPC(c);
function fixOrder(){
  const ids=new Set(state.creatures.map(c=>c.id));
  state.order=state.order.filter(id=>ids.has(id));
  for(const c of state.creatures) if(!state.order.includes(c.id)) state.order.push(c.id);
  if(state.turnIdx>=state.order.length) state.turnIdx=Math.max(0,state.order.length-1);
}
function cmpInit(a,b){return (b.init??-99)-(a.init??-99)||(b.initBonus||0)-(a.initBonus||0)||(fac(b.factionId).pc-fac(a.factionId).pc)}
function sortInto(s){
  const st=state; _set_state(s);
  const curId=s.active?s.order[s.turnIdx]:null;
  s.order=[...s.creatures].sort(cmpInit).map(c=>c.id);
  if(curId) s.turnIdx=s.order.indexOf(curId);
  _set_state(st??s);
}
function roll(expr,crit=false){
  const t=String(expr??'').replace(/\s/g,'').replace(/−/g,'-').toLowerCase();
  if(t==='') return null;
  const m=t.match(/^(\d*)[dw](\d+)([+-]\d+)?$/);
  if(m){let n=+(m[1]||1);if(crit)n*=2;const d=+m[2],k=+(m[3]||0);let s=0;const rs=[];for(let i=0;i<Math.min(n,200);i++){const r=1+Math.floor(Math.random()*d);rs.push(r);s+=r;}return {v:Math.max(0,s+k),txt:`${n}d${d}${k?sgn(k):''} → [${rs.join(', ')}]${k?sgn(k):''} = ${s+k}`};}
  const v=parseInt(t,10); return isNaN(v)?null:{v,txt:String(v)};
}
const d20=()=>1+Math.floor(Math.random()*20);
/* d20 de iniciativa por la bandeja de dados: UNA sola tirada con los dados de todas las criaturas (p. ej. 5 enemigos → 5d20 juntos).
   des: un booleano por criatura (true = desventaja: 2 d20 y se queda el menor). Llama a fin(resultados, uno por criatura) cuando paran los dados;
   no la llama si se cancela (nada cambia; cancela(), si se pasa, avisa). Sin dados que tirar o con la bandeja apagada, fin se llama en el acto (síncrono, como antes) */
function tiraIniciativas(des,{quien='',boton=null}={},fin,cancela){
  const n=des.reduce((s,d)=>s+(d?2:1),0);
  const reparte=v=>{let k=0;return des.map(d=>{if(!d)return v[k++];const a=v[k++],b=v[k++];return Math.min(a,b);});};
  if(!n){fin([]);return;}
  if(!dadosBandejaOn()){fin(reparte(Array.from({length:n},d20)));return;}
  dadosBandeja({grupos:[{qty:n,sides:20}],elige:n===2&&des.length===1?'min':'',quien,etq:T('iniciativa'),tipo:n===1?'d20':'otra',boton}).then(R=>{if(R)fin(reparte(R.vals[0]));else if(cancela)cancela();});
}
function log(msg,round=false){state.log.unshift({r:state.active?state.round:0,msg,round});state.log=state.log.slice(0,150);}
const undoLbls=[];
function commit(fn,lbl=''){undoStack.push(JSON.stringify(state));undoLbls.push(lbl);if(undoStack.length>80){undoStack.shift();undoLbls.shift();}
  const top=state.log[0];fn();
  // sin etiqueta propia, «Deshecho» cuenta lo primero que la acción apuntó en el registro (p. ej. «Goblin 1 recibe 5 de daño»)
  if(!lbl){const i=state.log.indexOf(top),nw=i<0?state.log:state.log.slice(0,i);if(nw.length)undoLbls[undoLbls.length-1]=nw[nw.length-1].msg;}
  fixOrder();save();render();}
let toastT;function toast(msg,ms=3200,canUndo=false){const t=$('#toast');t.textContent=msg;try{t.hidePopover();t.showPopover();}catch{}   // vuelve a subirlo a la capa superior: si hay un diálogo abierto, el aviso queda por encima
  t.classList.toggle('act',canUndo);
  if(canUndo){const b=document.createElement('button');b.type='button';b.className='tundo';b.dataset.act='toastundo';b.textContent=T('Deshacer');t.append(' ',b);ms=Math.max(ms,6000);}
  t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show','act'),ms);}
/* Vida de las criaturas al añadirlas (opción del combate): media del manual, tirada, tirada con la media como mínimo o máxima. */
const hpModo=()=>state.hpMode||(state.hpRoll?'tirada':'media');
function hpFrom(m){
  const mode=hpModo();
  if(m.hd&&mode!=='media'){
    const mm=String(m.hd).replace(/s/g,'').match(/^(d+)d(d+)([+-]d+)?$/i);
    if(mode==='maxima'&&mm)return Math.max(1,+mm[1]*+mm[2]+(+(mm[3]||0)));
    const r=roll(m.hd);if(r)return Math.max(1,mode==='minmedia'?Math.max(r.v,m.hp||0):r.v);
  }
  return m.hp||1;
}

/* ---------- turnos ---------- */
function beginTurn(c){
  if(!c) return;
  log(`Turno de ${c.name}`);
  if(state.tickDur){
    const expired=[];
    c.conds=c.conds.filter(x=>{if(x.rounds==null) return true; x.rounds--; if(x.rounds<=0){expired.push(CLABEL[x.key]||x.label);return false;} return true;});
    if(expired.length){log(`${c.name}: termina ${expired.join(', ')}`);toast(`${c.name} ya no está: ${expired.join(', ')}`);}
  }
  const m=cTpl(c);
  if(m){
    c.la=laMax(m);
    if(state.autoRecharge){
      for(const sec of 'abrl')for(const a of m[sec]||[]){
        const rg=(a[2]||'').match(/(?:Recharge|Recarga) (\d)/i);
        if(rg&&c.used[a[0]]){const r=1+Math.floor(Math.random()*6);
          if(r>=+rg[1]){delete c.used[a[0]];log(`${c.name}: ${a[0]} se recarga (d6: ${r})`);toast(`${c.name}: ${a[0]} recargada (${r})`);}
          else log(`${c.name}: ${a[0]} no se recarga (d6: ${r})`);}
      }
    }
  }
  if(isPC(c)&&c.hp<=0&&c.df<3&&c.ds<3) toast(`${c.name} está a 0 PG: tirada de salvación contra muerte`);
}
function firstAlive(from,dir){
  const n=state.order.length;let i=from;
  for(let k=0;k<n;k++){if(!skipped(get(state.order[i]))) return i;i=(i+dir+n)%n;}
  return from;
}
/* PNJ marcados como «acompaña al grupo» que aún no están en el combate */
function acompPend(){
  if(!cpLoaded){try{cpLoad();_set_cpLoaded(true);}catch{}}
  return CP.filter(i=>i.tipo==='npc'&&!i.id.startsWith('pub_')&&i.campos.acompana&&!todasCriaturas().some(c=>c.npc===i.id||c.name===cpName(i)||c.name.replace(/ \d+$/,'')===cpName(i)));
}
function acompAdd(lista){
  commit(()=>{
    let f=state.factions.find(x=>x.id==='al')||state.factions.find(x=>!x.pc);
    if(!f){f={id:uid(),name:T('Aliados'),color:'#3fa266',pc:false};state.factions.push(f);}
    for(const it of lista){
      const r=cpNpcFila(it)||{tpl:null,name:cpName(it),ac:null,initBonus:0,maxHp:1,notes:'',npc:it.id},t=r.tpl?tpl(r.tpl):null,hp=r.maxHp||(t?hpFrom(t):1);
      addCreature({id:uid(),name:state.creatures.some(c=>c.name===r.name)?`${r.name} ${nextName(r.name)}`:r.name,factionId:f.id,init:null,initBonus:r.initBonus,hp,maxHp:hp,temp:0,ac:r.ac,conds:[],notes:r.notes||'',ds:0,df:0,tpl:t?r.tpl:null,used:{},uses:{},la:t?laMax(t):0,lr:t?lrMax(t):0,npc:r.npc});
      log(`Entra ${cpName(it)} (acompaña al grupo)`);
    }
  });
}
let startAsk=false;
function start(){
  if(startAsk)return;
  const pend=acompPend();
  if(pend.length){
    startAsk=true;
    Dlg.si(T('Estos PNJ acompañan ahora al grupo:')+' '+pend.map(cpName).join(', ')+'.\n\n'+T('¿Entran también en el combate?'),{aceptar:T('Sí, que entren'),cancelar:T('No, solo los demás')})
      .then(ok=>{startAsk=false;if(ok)acompAdd(pend);arrancar();});
    return;
  }
  arrancar();
}
/* Quién es «no jugador»: todo lo que no sea la ficha de un personaje (también las criaturas puestas por error en la banda de los jugadores) */
const esPNJ=c=>!c.pcId&&(!isPC(c)||(!!c.tpl&&!/^pc:/.test(c.tpl))||!!c.fid);
/* ¿Quién lleva la sorpresa? Nadie, los jugadores o una o varias bandas. Resuelve con la lista de ids de banda o null si se cancela. */
function askSorpresa(){
  return new Promise(res=>{
    const d=document.createElement('dialog');d.className='ask';d.setAttribute('aria-labelledby','sor-t');
    const f=document.createElement('form'),p=document.createElement('p');p.id='sor-t';p.className='askt';
    p.textContent=T('Tirar la iniciativa de todas las criaturas (no jugadores). ¿Quién lleva la sorpresa? Quien la sufre tira con desventaja.');f.append(p);
    const lista=document.createElement('div');lista.style.cssText='display:flex;flex-direction:column;gap:6px;margin:8px 0';
    const nadie=document.createElement('label');nadie.className='chk';nadie.innerHTML='<input type="checkbox" checked data-nadie> '+esc(T('Nadie'));lista.append(nadie);
    for(const fa of state.factions){const l=document.createElement('label');l.className='chk';l.innerHTML='<input type="checkbox" data-fid="'+esc(fa.id)+'"> <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:'+esc(fa.color)+'"></span> '+esc(fa.pc?T('Jugadores')+(fa.name&&fa.name!==T('Jugadores')?' ('+fa.name+')':''):fa.name);lista.append(l);}
    f.append(lista);
    lista.addEventListener('change',e=>{const t=e.target;if(t.dataset.nadie!==undefined){if(t.checked)lista.querySelectorAll('[data-fid]').forEach(c=>c.checked=false);else t.checked=true;}
      else{const alg=[...lista.querySelectorAll('[data-fid]')].some(c=>c.checked);lista.querySelector('[data-nadie]').checked=!alg;}});
    const row=document.createElement('div');row.className='inline askrow';
    const no=document.createElement('button');no.type='button';no.className='btn ghost';no.textContent=T('Cancelar');
    const si=document.createElement('button');si.type='submit';si.className='btn primary';si.textContent=T('Tirar y ordenar');
    row.append(no,si);f.append(row);d.append(f);
    let hecho=false;const fin=v=>{if(hecho)return;hecho=true;res(v?[...lista.querySelectorAll('[data-fid]')].filter(c=>c.checked).map(c=>c.dataset.fid):null);try{d.close();}catch{}d.remove();};
    no.addEventListener('click',()=>fin(false));f.addEventListener('submit',e=>{e.preventDefault();fin(true);});
    d.addEventListener('cancel',()=>fin(false));d.addEventListener('close',()=>fin(false));
    document.body.append(d);try{d.showModal();}catch{fin(false);}
  });
}
let arrancando=false;   /* mientras ruedan los dados de las iniciativas que faltan, otro «Empezar» no hace nada */
function arrancar(){
  if(!state.order.length){toast('Añade criaturas antes de empezar');return;}
  if(arrancando)return;
  const sin=state.creatures.filter(c=>c.init==null);   /* sus d20, todos juntos en una sola tirada de la bandeja */
  arrancando=true;
  tiraIniciativas(sin.map(()=>false),{quien:T('Combate')},rs=>{
    arrancando=false;const v=new Map(sin.map((c,i)=>[c.id,rs[i]]));
    commit(()=>{state.summary=null;
      for(const c of state.creatures) if(c.init==null){const r=v.get(c.id)??d20();c.init=r+(c.initBonus||0);log(`${c.name} tira iniciativa: ${r}${c.initBonus?sgn(c.initBonus):''} = ${c.init}`);}
      sortInto(state);state.active=true;state.round=1;state.total=1;
      state.turnIdx=firstAlive(0,1);log('Ronda 1',true);beginTurn(get(state.order[state.turnIdx]));
    });
  },()=>{arrancando=false;});
}
function next(){
  if(!state.active) return start();
  const n=state.order.length;if(!n)return;
  commit(()=>{
    let i=state.turnIdx;
    for(let k=0;k<n;k++){i++;if(i>=n){i=0;state.round++;log(`Ronda ${state.round}`,true);}if(!skipped(get(state.order[i])))break;}
    state.turnIdx=i;state.total++;beginTurn(get(state.order[i]));
  });
}
function prev(){
  if(!state.active)return;const n=state.order.length;
  if(state.round===1&&state.turnIdx===firstAlive(0,1))return;
  commit(()=>{
    let i=state.turnIdx;
    for(let k=0;k<n;k++){i--;if(i<0){i=n-1;state.round=Math.max(1,state.round-1);}if(!skipped(get(state.order[i])))break;}
    state.turnIdx=i;state.total=Math.max(1,state.total-1);log(`Vuelta atrás: turno de ${get(state.order[i]).name}`);
  });
}

/* ---------- PG ---------- */
function applyHP(c,kind,raw){
  // casilla vacía: el daño usa la última tirada si la hay; si no, − y + quitan o suman 1
  if(String(raw).trim()===''&&kind!=='temp')raw=kind==='dmg'&&state.lastRoll?String(state.lastRoll.v):'1';
  const x=dadosBandejaOn()&&/[dw]/i.test(raw)?dadosExpr(raw):null;   /* una expresión de dados (2d6+3) se tira en la bandeja; un número, en el acto */
  if(x){const id=c.id;dadosBandeja({grupos:[{qty:x.n,sides:x.d}],mod:x.k,quien:c.name,etq:kind==='dmg'?'daño':kind==='heal'?'curación':'PG temporales',tipo:kind==='dmg'?'daño':'otra',cuenta:R=>({total:Math.max(0,R.total)})})
    .then(R=>{const cc=R&&get(id);if(cc)aplicaHP(cc,kind,raw,dadosTxt(x,R.vals[0]));});return;}
  const r=roll(raw);if(!r||r.v<=0){toast('Escribe una cantidad (p. ej. 8 o 2d6+3) o tira el daño desde una ficha');return;}
  aplicaHP(c,kind,raw,r);
}
function aplicaHP(c,kind,raw,r){
  if(r.v<=0){toast('Escribe una cantidad (p. ej. 8 o 2d6+3) o tira el daño desde una ficha');return;}
  const amt=r.v,dice=/d/.test(raw)?` (${r.txt})`:'';
  commit(()=>{
    if(kind==='dmg'){
      let rest=amt;const absorbed=Math.min(c.temp,rest);c.temp-=absorbed;rest-=absorbed;
      const was=c.hp;c.hp=Math.max(0,c.hp-rest);if(c.hp!==was)c.hph=[...(c.hph||[]),was].slice(-3);
      log(`${c.name} recibe ${amt} de daño${dice}${absorbed?` (${absorbed} a PG temporales)`:''} → ${c.hp}/${c.maxHp}`);
      if(isPC(c)&&was===0&&amt>0){c.df=Math.min(3,c.df+1);log(`${c.name} suma un fallo de salvación contra muerte`);}
      else if(was>0&&c.hp===0){log(isPC(c)?`${c.name} cae inconsciente`:`${c.name} cae`);if(isPC(c)&&!c.conds.some(x=>x.key==='inconsciente'))c.conds.push({key:'inconsciente',rounds:null});}
      if(c.conds.some(x=>x.key==='concentracion')&&c.hp>0){const cd=Math.min(30,Math.max(10,Math.floor(amt/2)));log(`${c.name}: salvación de Constitución CD ${cd} para mantener la concentración`);toast(`${c.name} concentrado: salvación de CON CD ${cd}`);}
    }else if(kind==='heal'){
      const was=c.hp;c.hp=Math.min(c.maxHp,c.hp+amt);if(c.hp!==was)c.hph=[...(c.hph||[]),was].slice(-3);
      if(was===0&&c.hp>0){c.ds=0;c.df=0;c.conds=c.conds.filter(x=>x.key!=='inconsciente');}
      log(`${c.name} se cura ${amt}${dice} → ${c.hp}/${c.maxHp}`);
    }else{
      c.temp=Math.max(c.temp,amt);log(`${c.name} gana ${amt} PG temporales${dice}`);
    }
  });
}

export {mtDatos,todasCriaturas,get,getAny,combateEnCurso,combateEnCursoTxt,fac,isPC,skipped,fixOrder,cmpInit,sortInto,roll,d20,tiraIniciativas,log,undoLbls,commit,toastT,toast,hpModo,hpFrom,beginTurn,firstAlive,acompPend,acompAdd,startAsk,start,esPNJ,askSorpresa,arrancar,next,prev,applyHP};
