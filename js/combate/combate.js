import './estado-combate.js';
import {$,CLABEL,esc,sgn,uid} from '../nucleo/utilidades-iniciales.js';
import {cTpl,laMax,lrMax,tpl} from '../compendio/bestiario-datos.js';
import {_set_state,save,state,undoStack} from './estado-combate.js';
import {dadosBandeja,dadosBandejaOn,dadosExpr,dadosTxt} from '../dados/dados-bandeja.js';
import {render} from './combate-render.js';
import {addCreature,nextName} from './combate-acciones.js';
import {CP,cpLoad,cpName} from '../campana/campana-datos.js';
import {_set_cpLoaded,cpLoaded,cpNpcFila} from '../campana/campana.js';
import {monUmbral} from './monturas-datos.js';
/* ---------- helpers ---------- */
// varios mapas tácticos: `state` es el que está en foco; los demás viven en state.mapasDormidos con la misma forma
const mtDatos=(s=state)=>[s,...Object.values(s.mapasDormidos&&typeof s.mapasDormidos==='object'?s.mapasDormidos:{})];   // los datos de cada mapa táctico (el que está en foco primero)
const todasCriaturas=()=>[...MapasTacticos.criaturas(state),...MapasTacticos.huidas(state)].map(x=>x.criatura);   // las de todos los mapas tácticos, también las que han huido del combate (PG con las fichas, ejemplos, bandos usados, personajes que ya están…)
const get=id=>state.creatures.find(c=>c.id===id);
/* Tipo del mapa táctico en foco ('combate' o 'persecucion') y ganchos de la persecución: js/combate/persecucion.js va al final de la cadena (js/main.js) y rellena `ganchos`
   al evaluarse; lo que está antes en la cadena (render, acciones, mapas tácticos) los llama sin importarlo. Sin persecución cargada, todos son null. */
const tipoFoco=()=>{const m=state&&Array.isArray(state.mapasTacticos)?state.mapasTacticos.find(x=>x.id===state.mapaFoco):null;return m?m.tipo:'combate';};
const esPer=()=>tipoFoco()==='persecucion';
const ganchos={pinta:null,cabecera:null,rail:null,siguiente:null,terminar:null,railgo:null,quita:null,empezar:null,entra:null,libro:null,vuelta:null,explorarNuevo:null,momentos:null,critico:null};
// la criatura en cualquier mapa táctico (primero el que está en foco): las fichas del mapa de la mesa la siguen aunque esté en otro
const getAny=id=>get(id)||mtDatos().map(d=>(d.creatures||[]).find(c=>c.id===id)).find(Boolean);
// «Hay un combate en curso» en cualquier mapa táctico: n = mapas tácticos activos; ronda = la del que está en foco si está activo, si no la del primero activo
function combateEnCurso(){const a=MapasTacticos.resumen(state).filter(m=>m.activo);if(!a.length)return {n:0,ronda:0};return {n:a.length,ronda:(a.find(m=>m.enFoco)||a[0]).ronda};}
// el texto de la portada: con uno, el de siempre («combate en curso, ronda N»; sep cambia la coma); con dos o más, «N combates en curso»
const combateEnCursoTxt=(sep=', ')=>{const e=combateEnCurso();return e.n>1?`${e.n} combates en curso`:`combate en curso${sep}ronda ${e.ronda}`;};
const fac=id=>state.factions.find(f=>f.id===id)||{name:'¿?',color:'#888',pc:false};
const isPC=c=>fac(c.factionId).pc;
/* jugadores y aliados (bando con pc, el bando «Aliados» de siempre o uno marcado como aliado): a 0 PG caen inconscientes y juegan sus salvaciones contra muerte;
   con 3 fallos (sin llegar a 3 éxitos) están muertos: no reciben turno y se marcan como muertos. Los enemigos y demás mueren a 0 PG, como siempre */
const esAliada=c=>{const f=fac(c.factionId);return !c.mnt&&!!(f.pc||f.aliado||f.id==='al');};   // las monturas y los transportes no juegan salvaciones
const muerta=c=>esAliada(c)&&c.hp<=0&&(c.df||0)>=3&&(c.ds||0)<3;
const fueraCb=c=>!!(state.active&&c.fuera);   // está en el mapa, pero no en el combate que hay en marcha
// un transporte, y una montura con jinete, no tienen turno propio: van en el de quien los lleva (js/combate/monturas-mapa.js)
const sinTurno=(c,d=state)=>!!(c&&c.mnt)&&(c.mnt.t==='t'||MapasTacticos.jinetes(d,c.id).length>0);
const skipped=c=>fueraCb(c)||sinTurno(c)||muerta(c)||(state.skipDead&&c.hp<=0&&!esAliada(c));
function fixOrder(){
  const ids=new Set(state.creatures.map(c=>c.id));
  state.order=state.order.filter(id=>ids.has(id));
  for(const c of state.creatures) if(!state.order.includes(c.id)) state.order.push(c.id);
  if(state.turnIdx>=state.order.length) state.turnIdx=Math.max(0,state.order.length-1);
}
function cmpInit(a,b){return (a.fuera?1:0)-(b.fuera?1:0)||(b.init??-99)-(a.init??-99)||(b.initBonus||0)-(a.initBonus||0)||(fac(b.factionId).pc-fac(a.factionId).pc)}
function sortInto(s){
  const st=state; _set_state(s);
  const curId=s.active?s.order[s.turnIdx]:null;if(!s.active)for(const c of s.creatures)delete c.fuera;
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
/* Tirada de lote por la bandeja de dados: UNA sola tirada con los dados de todas las criaturas (o cosas) a la vez, un grupo por tipo de dado
   (5 enemigos con iniciativa y 5d8 de vida → 5d20 y 5d8 juntos). Cada resultado se reparte por dentro a SU pedido: el cartel enseña la suma,
   pero cada criatura recibe sus dados, no la suma. pedidos: [{n,d}] (n dados de d caras). Llama a fin(valores) con los dados de cada pedido
   ([[7],[3,5]…]) cuando paran; si se cancela no la llama (nada cambia; cancela(), si se pasa, avisa), salvo con opc.asegura (y sin botón), que
   entonces aplica valores al azar: para lo que no puede perderse (una recarga). Sin dados que tirar o con la bandeja apagada (tirada rápida),
   fin se llama en el acto (síncrono, como antes). opc.lista (opcional): reparto => [{etq,val,det}], una fila por criatura para el cartel (sin suma ni total
   gigante: la suma de dados de criaturas distintas no significa nada); reparto son los dados de cada pedido, como los de fin */
function tiraLote(pedidos,{quien='',etq='',boton=null,elige='',tipo='otra',asegura=false,lista=null}={},fin,cancela){
  const vale=p=>p.n>0&&p.d>0,lados=[],cant=new Map();
  for(const p of pedidos)if(vale(p)){if(!cant.has(p.d)){lados.push(p.d);cant.set(p.d,0);}cant.set(p.d,cant.get(p.d)+p.n);}
  const reparte=pools=>{const usados=new Map();return pedidos.map(p=>{if(!vale(p))return [];const i=lados.indexOf(p.d),s=usados.get(p.d)||0;usados.set(p.d,s+p.n);return pools[i].slice(s,s+p.n);});};
  const azar=()=>lados.map(d=>Array.from({length:cant.get(d)},()=>1+Math.floor(Math.random()*d)));
  if(!lados.length){fin(pedidos.map(()=>[]));return;}
  if(!dadosBandejaOn()){fin(reparte(azar()));return;}
  dadosBandeja({grupos:lados.map(d=>({qty:cant.get(d),sides:d})),elige,quien,etq,tipo,boton,...(lista?{porCriatura:R=>lista(reparte(R.vals))}:{})}).then(R=>{if(R)fin(reparte(R.vals));else if(asegura&&!boton)fin(reparte(azar()));else if(cancela)cancela();});
}
/* iniciativa y vida por dados de varias criaturas, en una sola tirada. items: uno por criatura, {ini, hp}: ini false = d20, true = desventaja (2 d20 y se
   queda el menor), null/undefined = no tira iniciativa; hp {n,d,k} = sus dados de vida, o null; nom y bono (opcionales) son el nombre y el bonificador de iniciativa que salen en el cartel. fin recibe [{ini, hp}] (ini: el número del d20; hp: sus dados) */
function tiraCriaturas(items,{quien='',boton=null}={},fin,cancela){
  const ped=[],ref=items.map(it=>{const r={ini:-1,hp:-1};
    if(it.ini!=null){r.ini=ped.length;ped.push({n:it.ini?2:1,d:20});}
    if(it.hp&&it.hp.n>0&&it.hp.d>0){r.hp=ped.length;ped.push({n:it.hp.n,d:it.hp.d});}
    return r;});
  const hayIni=ref.some(r=>r.ini>=0),hayHp=ref.some(r=>r.hp>=0),sola=ped.length===1&&hayIni;   /* una sola criatura con iniciativa y nada más: el d20 (o la desventaja) de siempre */
  /* con dos o más criaturas el cartel no suma (cada dado es de una criatura): una fila por criatura con su valor final (iniciativa con bonificador, o PG),
     ordenadas como quedará el orden de iniciativa (mayor valor primero, a igualdad mayor bonificador); item.nom y item.bono, para el cartel */
  const hijos=ref.filter(r=>r.ini>=0||r.hp>=0).length;
  const lista=hijos<2?null:rep=>{
    const f=items.map((it,i)=>{const r=ref[i];if(r.ini<0&&r.hp<0)return null;const nom=it.nom||T('Criatura')+' '+(i+1),bono=+it.bono||0;
      const pg=r.hp>=0?Math.max(0,rep[r.hp].reduce((a,b)=>a+b,0)+(+it.hp.k||0)):null;
      if(r.ini>=0){const ds=rep[r.ini],base=Math.min(...ds),val=base+bono;
        const det=[(ds.length>1?ds.join(' / ')+' → '+base:bono?String(base):'')+(bono?' '+(bono<0?'−':'+')+' '+Math.abs(bono):''),pg!=null?pg+' '+T('PG'):''].filter(Boolean).join(' · ');
        return {etq:nom,val,det,v:val,b:bono};}
      return {etq:nom,val:pg,det:T('PG')};}).filter(Boolean);
    if(f.every(x=>x.v!=null))f.sort((a,b)=>b.v-a.v||b.b-a.b);
    return f.map(({etq,val,det})=>({etq,val,det}));};
  tiraLote(ped,{quien,etq:hayIni&&hayHp?T('iniciativa y PG'):hayHp?T('PG'):T('iniciativa'),boton,elige:sola&&ped[0].n===2?'min':'',tipo:sola&&ped[0].n===1?'d20':'otra',lista},
    vs=>fin(ref.map(r=>({ini:r.ini>=0?Math.min(...vs[r.ini]):null,hp:r.hp>=0?vs[r.hp]:null}))),cancela);
}
/* d20 de iniciativa por la bandeja de dados: UNA sola tirada con los dados de todas las criaturas (p. ej. 5 enemigos → 5d20 juntos).
   des: un booleano por criatura (true = desventaja: 2 d20 y se queda el menor). Llama a fin(resultados, uno por criatura) cuando paran los dados;
   no la llama si se cancela (nada cambia; cancela(), si se pasa, avisa). Sin dados que tirar o con la bandeja apagada, fin se llama en el acto (síncrono, como antes).
   opc.nombres y opc.bonos (uno por criatura, opcionales): para las filas del cartel (nombre y valor final con bonificador) */
function tiraIniciativas(des,{quien='',boton=null,nombres=null,bonos=null}={},fin,cancela){
  tiraCriaturas(des.map((d,i)=>({ini:!!d,nom:nombres?nombres[i]:'',bono:bonos?bonos[i]:0})),{quien,boton},rs=>fin(rs.map(r=>r.ini)),cancela);
}
const LOG_MAX=1000;
function log(msg,round=false){state.log.unshift({r:state.active?state.round:0,msg,round});state.log=state.log.slice(0,LOG_MAX);}   /* el registro llega entero a La Crónica (js/combate/combate-cronica.js): un combate largo pasa de las 150 líneas de antes */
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
/* los dados que pide la vida de una criatura ({n,d,k}), o null si no hay que tirar (media, máxima o sin dados); se tiran en la bandeja con tiraCriaturas */
function hpDados(m){
  if(!m||!m.hd)return null;const mode=hpModo();
  return mode==='tirada'||mode==='minmedia'?dadosExpr(m.hd):null;
}
/* rs: los dados ya tirados en la bandeja (hpDados); sin ellos, hpFrom tira por su cuenta (solo si no hay bandeja que usar) */
function hpFrom(m,rs){
  const mode=hpModo();
  if(m.hd&&mode!=='media'){
    const x=dadosExpr(m.hd);
    if(mode==='maxima'&&x)return Math.max(1,x.n*x.d+x.k);
    const v=x&&rs&&rs.length===x.n?Math.max(0,rs.reduce((a,b)=>a+b,0)+x.k):(roll(m.hd)||{}).v;
    if(v!=null)return Math.max(1,mode==='minmedia'?Math.max(v,m.hp||0):v);
  }
  return m.hp||1;
}

/* ---------- turnos ---------- */
function beginTurn(c){
  if(!c) return;
  if(c.pos)c._ini={...c.pos};else delete c._ini;{const j=MapasTacticos.montura(state,c);if(j&&j.pos)j._ini={...j.pos};}   // de dónde sale en este turno: el alcance de su movimiento se mide desde ahí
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
      const pend=[];   /* recargas por d6 de este turno: si hay varias, sus dados van juntos en una sola tirada de la bandeja */
      for(const sec of 'abrl')for(const a of m[sec]||[]){
        const rg=(a[2]||'').match(/(?:Recharge|Recarga) (\d)/i);
        if(rg&&c.used[a[0]]&&!pend.some(p=>p.a===a[0]))pend.push({a:a[0],min:+rg[1]});
      }
      const aplica=(x,vs)=>pend.forEach((p,i)=>{
        if(!x.used[p.a])return;const r=vs[i][0];
        if(r>=p.min){delete x.used[p.a];log(`${x.name}: ${p.a} se recarga (d6: ${r})`);toast(`${x.name}: ${p.a} recargada (${r})`);}
        else log(`${x.name}: ${p.a} no se recarga (d6: ${r})`);});
      if(pend.length&&!dadosBandejaOn())aplica(c,pend.map(()=>[1+Math.floor(Math.random()*6)]));
      else if(pend.length){   /* con la bandeja el resultado llega al parar los dados: se aplica entonces (con su propio paso de deshacer) sobre el estado de ahora; si se cierra antes, con dados al azar */
        const id=c.id;
        const lista=pend.length<2?null:rep=>pend.map((p,i)=>({etq:p.a,val:rep[i][0],det:rep[i][0]>=p.min?T('se recarga'):T('no se recarga')+' ('+p.min+'+)'}));   /* cada recarga es de una habilidad distinta: una fila por habilidad, sin suma */
        tiraLote(pend.map(()=>({n:1,d:6})),{quien:c.name,etq:T('recarga'),asegura:true,lista},vs=>{const x=get(id);if(x)commit(()=>aplica(x,vs));});
      }
    }
  }
  if(esAliada(c)&&c.hp<=0&&c.df<3&&c.ds<3) toast(`${c.name} está a 0 PG: tirada de salvación contra muerte`);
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
/* fin (opcional) se llama al terminar de añadirlos: si hay vida por dados, los dados de todos van juntos en una sola tirada de la bandeja y se espera a que paren;
   si se cancela la tirada no se añade ninguno y se llama a cancela */
function acompAdd(lista,fin,cancela){
  const filas=lista.map(it=>{const r=cpNpcFila(it)||{tpl:null,name:cpName(it),ac:null,initBonus:0,maxHp:1,notes:'',npc:it.id},t=r.tpl?tpl(r.tpl):null;return {it,r,t};});
  tiraCriaturas(filas.map(x=>({hp:!x.r.maxHp&&x.t?hpDados(x.t):null,nom:x.r.name})),{quien:T('Combate')},res=>{
  commit(()=>{
    let f=state.factions.find(x=>x.id==='al')||state.factions.find(x=>!x.pc);
    if(!f){f={id:uid(),name:T('Aliados'),color:'#3fa266',pc:false};state.factions.push(f);}
    filas.forEach(({it,r,t},i)=>{
      const hp=r.maxHp||(t?hpFrom(t,res[i].hp):1);
      addCreature({id:uid(),name:state.creatures.some(c=>c.name===r.name)?`${r.name} ${nextName(r.name)}`:r.name,factionId:f.id,init:null,initBonus:r.initBonus,hp,maxHp:hp,temp:0,ac:r.ac,conds:[],notes:r.notes||'',ds:0,df:0,tpl:t?r.tpl:null,used:{},uses:{},la:t?laMax(t):0,lr:t?lrMax(t):0,npc:r.npc});
      log(`Entra ${cpName(it)} (acompaña al grupo)`);
    });
  });
  if(fin)fin();
  },cancela);
}
let startAsk=false;
function start(){
  if(startAsk)return;
  const pend=acompPend();
  if(pend.length){
    startAsk=true;
    Dlg.si(T('Estos PNJ acompañan ahora al grupo:')+' '+pend.map(cpName).join(', ')+'.\n\n'+T('¿Entran también en el combate?'),{aceptar:T('Sí, que entren'),cancelar:T('No, solo los demás')})
      .then(ok=>{if(ok)acompAdd(pend,()=>{startAsk=false;arrancar();},()=>{startAsk=false;});else{startAsk=false;arrancar();}});
    return;
  }
  arrancar();
}
/* Quién es «no jugador»: todo lo que no sea la ficha de un personaje (también las criaturas puestas por error en la banda de los jugadores) */
const esPNJ=c=>!c.pcId&&(!isPC(c)||(!!c.tpl&&!/^pc:/.test(c.tpl))||!!c.fid);
/* ¿Quién lleva la sorpresa? Nadie, los jugadores o una o varias bandas. Resuelve con {ids (los ids de banda), repetir (casilla «Volver a tirar también a las que ya
   tienen iniciativa»)} o null si se cancela. opc.pendientes / opc.total: las criaturas sin iniciativa y las que son «no jugadores»; la casilla solo sale si alguna ya
   la tiene, desmarcada, salvo que no quede ninguna pendiente (entonces sale marcada y el diálogo lo dice) */
function askSorpresa({pendientes=null,total=null,texto='',bandos=null}={}){   // texto y bandos (ids): los de un combate que empieza en el mapa, solo con algunas criaturas
  return new Promise(res=>{
    const d=document.createElement('dialog');d.className='ask';d.setAttribute('aria-labelledby','sor-t');
    const f=document.createElement('form'),p=document.createElement('p');p.id='sor-t';p.className='askt';
    const ya=total!=null&&pendientes!=null&&total>pendientes,ninguna=ya&&pendientes===0;
    p.textContent=texto?texto:ninguna?T('Todas las criaturas (no jugadores) ya tienen iniciativa. Para tirarla otra vez, deja marcada la casilla de abajo. ¿Quién lleva la sorpresa? Quien la sufre tira con desventaja.')
      :ya?T('Tirar la iniciativa de las criaturas (no jugadores) que aún no la tienen')+` (${pendientes} ${T('de')} ${total}). `+T('¿Quién lleva la sorpresa? Quien la sufre tira con desventaja.')
      :T('Tirar la iniciativa de todas las criaturas (no jugadores). ¿Quién lleva la sorpresa? Quien la sufre tira con desventaja.');f.append(p);
    const lista=document.createElement('div');lista.style.cssText='display:flex;flex-direction:column;gap:6px;margin:8px 0';
    const nadie=document.createElement('label');nadie.className='chk';nadie.innerHTML='<input type="checkbox" checked data-nadie> '+esc(T('Nadie'));lista.append(nadie);
    for(const fa of state.factions){if(bandos&&!bandos.includes(fa.id))continue;const l=document.createElement('label');l.className='chk';l.innerHTML='<input type="checkbox" data-fid="'+esc(fa.id)+'"> <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:'+esc(fa.color)+'"></span> '+esc(fa.pc?T('Jugadores')+(fa.name&&fa.name!==T('Jugadores')?' ('+fa.name+')':''):fa.name);lista.append(l);}
    f.append(lista);
    if(ya){const rp=document.createElement('label');rp.className='chk';rp.innerHTML='<input type="checkbox" data-repetir'+(ninguna?' checked':'')+'> '+esc(T('Volver a tirar también a las que ya tienen iniciativa'));f.append(rp);}
    lista.addEventListener('change',e=>{const t=e.target;if(t.dataset.nadie!==undefined){if(t.checked)lista.querySelectorAll('[data-fid]').forEach(c=>c.checked=false);else t.checked=true;}
      else{const alg=[...lista.querySelectorAll('[data-fid]')].some(c=>c.checked);lista.querySelector('[data-nadie]').checked=!alg;}});
    const row=document.createElement('div');row.className='inline askrow';
    const no=document.createElement('button');no.type='button';no.className='btn ghost';no.textContent=T('Cancelar');
    const si=document.createElement('button');si.type='submit';si.className='btn primary';si.textContent=T('Tirar y ordenar');
    row.append(no,si);f.append(row);d.append(f);
    let hecho=false;const fin=v=>{if(hecho)return;hecho=true;res(v?{ids:[...lista.querySelectorAll('[data-fid]')].filter(c=>c.checked).map(c=>c.dataset.fid),repetir:!!f.querySelector('[data-repetir]:checked')}:null);try{d.close();}catch{}d.remove();};
    no.addEventListener('click',()=>fin(false));f.addEventListener('submit',e=>{e.preventDefault();fin(true);});
    d.addEventListener('cancel',()=>fin(false));d.addEventListener('close',()=>fin(false));
    document.body.append(d);try{d.showModal();}catch{fin(false);}
  });
}
/* La iniciativa de las criaturas que lleva el máster, según «Iniciativa de los PNJ» (una a una, por tipo o fija) y con desventaja para los bandos sorprendidos (`ids`).
   Los d20 van juntos en UNA tirada de la bandeja; 'fija', sin dados (5 con sorpresa, 10 si no). El cartel enseña a cada criatura (o tipo) con su resultado, sin sumar los dados.
   fin(valores, sorprendidas): valores, un Map id → iniciativa; no cambia nada por su cuenta. Si se cancela, no se llama a fin sino a cancela */
function tiraIniPNJ(destino,ids,{boton=null}={},fin,cancela){
  const mode=state.iniMode||'tirada',porTipo=new Map(),sor=new Set(ids),slots=[];   // slots: lo que tira un d20 (o 2 con desventaja) y las criaturas que lo comparten
  for(const x of destino){
    const des=sor.has(x.factionId);
    if(mode==='grupo'){const key=(x.tpl||x.name.replace(/ \d+$/,''))+'|'+(des?'d':'n');let sl=porTipo.get(key);if(!sl){sl={des,ids:[]};porTipo.set(key,sl);slots.push(sl);}sl.ids.push(x.id);}
    else slots.push({des,ids:[x.id]});}
  const da=rs=>{const v=new Map();let s=0;slots.forEach((sl,i)=>{for(const id of sl.ids){const x=get(id);if(!x)continue;v.set(id,rs[i]+(x.initBonus||0));if(sl.des)s++;}});fin(v,s);};
  if(!slots.length||mode==='fija'){da(slots.map(sl=>sl.des?5:10));return;}
  const prim=sl=>get(sl.ids[0]),nom=sl=>{const x=prim(sl);return sl.ids.length>1?x.name.replace(/ \d+$/,'')+' ×'+sl.ids.length:x.name;};
  tiraIniciativas(slots.map(sl=>sl.des),{quien:T('PNJ'),boton,nombres:slots.map(nom),bonos:slots.map(sl=>prim(sl).initBonus||0)},da,cancela);
}
let arrancando=false;   /* mientras ruedan los dados de las iniciativas que faltan, otro «Empezar» no hace nada */
function arrancar(){
  if(!state.order.length){toast('Añade criaturas antes de empezar');return;}
  if(arrancando)return;
  const sin=state.creatures.filter(c=>c.init==null&&!sinTurno(c));   /* sus d20, todos juntos en una sola tirada de la bandeja */
  arrancando=true;
  tiraIniciativas(sin.map(()=>false),{quien:T('Combate'),nombres:sin.map(c=>c.name),bonos:sin.map(c=>c.initBonus||0)},rs=>{
    arrancando=false;const v=new Map(sin.map((c,i)=>[c.id,rs[i]]));
    commit(()=>{state.summary=null;for(const c of state.creatures)delete c.fuera;   // «Empezar» mete a todas las del mapa
      for(const c of state.creatures) if(c.init==null&&!sinTurno(c)){const r=v.get(c.id)??d20();c.init=r+(c.initBonus||0);log(`${c.name} tira iniciativa: ${r}${c.initBonus?sgn(c.initBonus):''} = ${c.init}`);}
      sortInto(state);state.active=true;state.round=1;state.total=1;
      state.turnIdx=firstAlive(0,1);log('Ronda 1',true);beginTurn(get(state.order[state.turnIdx]));
    });
  },()=>{arrancando=false;});
}
function next(){
  if(esPer()&&ganchos.siguiente)return ganchos.siguiente();   // una persecución en foco: «Empezar» y «Siguiente» son los suyos
  if(!state.active) return ganchos.empezar&&ganchos.empezar()?undefined:start();   // en la página «Mapa», un combate puede empezar solo con las que se ven o se eligen (mapa-exploracion.js)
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

/* ---------- salvaciones contra muerte ---------- */
const muereAviso=c=>{log(`${c.name} muere`);toast(`${c.name} ha muerto`);};
/* lo que da un d20 (reglas 2024): 20 natural = recupera 1 PG; 1 natural = dos fallos; 10 o más = éxito; 9 o menos = fallo */
function salvMuerteRes(d){
  return d>=20?{k:'pg',txt:T('recupera 1 PG')}:d<=1?{k:'fa2',txt:T('2 fallos')}:d>=10?{k:'ex',txt:T('éxito')}:{k:'fa',txt:T('fallo')};
}
/* aplica el d20 ya tirado: éxito o fallos (3 éxitos = estable, 3 fallos = muerta) o recupera 1 PG y se reinician las marcas; un solo paso de deshacer */
function salvMuerteAplica(c,d){
  const id=c.id;
  commit(()=>{const x=get(id);if(!x)return;const r=salvMuerteRes(d);
    if(r.k==='pg'){x.hp=1;x.ds=0;x.df=0;x.conds=x.conds.filter(k=>k.key!=='inconsciente');log(`${x.name} tira salvación contra muerte: ${d} → ${r.txt}`);return;}
    const ds0=x.ds,df0=x.df;
    if(r.k==='ex')x.ds=Math.min(3,x.ds+1);else x.df=Math.min(3,x.df+(r.k==='fa2'?2:1));
    log(`${x.name} tira salvación contra muerte: ${d} → ${r.txt}`);
    if(x.ds>=3&&ds0<3){log(`${x.name} se estabiliza`);toast(`${x.name} está estable`);}
    if(x.df>=3&&df0<3&&x.ds<3)muereAviso(x);});
}
/* la salvación contra muerte de una criatura, con un d20 NEGRO en la bandeja (opcional: normalmente el dado se tira en la mesa y se marcan las casillas a mano).
   Sin bandeja, tirada rápida con aviso del resultado. Con la bandeja, no cambia nada hasta que paran los dados */
function salvMuerte(c,boton=null){
  if(c.hp>0&&!c.ds&&!c.df){toast(`${c.name} no está a 0 PG`);return;}
  if(muerta(c)){toast(`${c.name} ya ha muerto`);return;}
  const id=c.id;
  if(!dadosBandejaOn()){const d=d20(),r=salvMuerteRes(d);toast(`${c.name}: ${T('salvación contra muerte')} ${d} → ${r.txt}`,5000);salvMuerteAplica(c,d);return;}
  dadosBandeja({grupos:[{qty:1,sides:20}],quien:c.name,etq:T('salvación contra muerte'),tipo:'d20',boton,color:'negro',cuenta:R=>({notas:[...(R.notas||[]),salvMuerteRes(R.base).txt]})})
    .then(R=>{const x=R&&get(id);if(x)salvMuerteAplica(x,R.base);});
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
  const ud=kind==='dmg'&&c.mnt?monUmbral(c):0;if(amt<ud){const t=`${c.name}: ${amt} de daño${dice} no llega a su umbral (${ud}) y no cuenta`;commit(()=>log(t));toast(t,5000);return;}
  commit(()=>{
    if(kind==='dmg'){
      let rest=amt;const absorbed=Math.min(c.temp,rest);c.temp-=absorbed;rest-=absorbed;
      const was=c.hp;c.hp=Math.max(0,c.hp-rest);if(c.hp!==was)c.hph=[...(c.hph||[]),was].slice(-3);
      log(`${c.name} recibe ${amt} de daño${dice}${absorbed?` (${absorbed} a PG temporales)`:''} → ${c.hp}/${c.maxHp}`);
      if(esAliada(c)&&was===0&&amt>0){const antes=c.df;c.df=Math.min(3,c.df+1);log(`${c.name} suma un fallo de salvación contra muerte`);if(antes<3&&c.df>=3&&c.ds<3)muereAviso(c);}
      else if(was>0&&c.hp===0){log(esAliada(c)?`${c.name} cae inconsciente`:`${c.name} cae`);if(esAliada(c)&&!c.conds.some(x=>x.key==='inconsciente'))c.conds.push({key:'inconsciente',rounds:null});}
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

export {tipoFoco,esPer,ganchos,mtDatos,todasCriaturas,get,getAny,combateEnCurso,combateEnCursoTxt,fac,isPC,esAliada,muerta,fueraCb,sinTurno,muereAviso,salvMuerteRes,salvMuerte,skipped,fixOrder,cmpInit,sortInto,roll,d20,tiraLote,tiraCriaturas,tiraIniciativas,log,undoLbls,commit,toastT,toast,hpModo,hpDados,hpFrom,beginTurn,firstAlive,acompPend,acompAdd,startAsk,start,esPNJ,askSorpresa,tiraIniPNJ,arrancar,next,prev,applyHP};
