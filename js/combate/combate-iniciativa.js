import '../mesa/mesa-estudio-acciones.js';
import {CLABEL,COND,esc,ic,sgn} from '../nucleo/utilidades-iniciales.js';
import {cTpl,safe,tpl} from '../compendio/bestiario-datos.js';
import {state} from './estado-combate.js';
import {esAliada,esPer,fac,ganchos,isPC,muerta,sinTurno} from './combate.js';
import {sbHTML} from '../compendio/ficha-criatura.js';
import {cbOn,render} from './combate-render.js';
import {esJug} from '../nucleo/jugador.js';
import {anillosOn,PREFS} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {anillo} from '../personajes/grimorio-ficha.js';
import {cbCronicaHTML} from './combate-cronica.js';
import {monTurnoTxt} from './monturas-datos.js';
/* En el libro del combate (cbOn) el statblock de la criatura desplegada sale en la página derecha (render() de combate-render.js), no dentro de la fila:
   aquí queda solo lo que se maneja (estados, salvaciones, campos, notas y botones). Con una columna (móvil, menos de 900 px, fuera del libro) sigue dentro de la fila. */
/* marca de «viene de otro mapa táctico» (o de una persecución): el nombre de dónde viene y el texto que la explica; null si la criatura no la lleva */
function origenInfo(s,c){
  const o=c&&c.origen;if(!o||typeof o!=='object')return null;
  const n=MapasTacticos.nombreOrigen(s,o)||(o.tipo==='persecucion'?'otra persecución':'otro combate');
  return {n,t:o.tipo==='persecucion'?`Viene de la persecución «${n}»`:`Viene de «${n}»`};
}
/* tira de turnos del libro, como una rueda: la criatura con el turno ocupa SIEMPRE la zona fija del centro (la resaltada) y las demás giran a su alrededor
   en el orden de iniciativa (a la derecha, las que van después; a la izquierda, las que fueron antes, que son las últimas de la ronda), cada vez más tenues
   cuanto más lejos del turno (--k = su distancia). Lo que no cabe en un lado se corta con un degradado y entra al girar. Sin combate en marcha no hay centro:
   todas van juntas y centradas */
function railHTML(s){
  const cur=s.active?s.order[s.turnIdx]:null;
  const ids=s.order.filter(id=>s.creatures.some(x=>x.id===id&&!(s.active&&x.fuera||sinTurno(x,s))));   // sin las que no tienen turno: las de fuera, las monturas con jinete y los transportes
  const tok=(id,k)=>{const c=s.creatures.find(x=>x.id===id);
    const f=fac(c.factionId),pc=c.maxHp?c.hp/c.maxHp:0,col=c.hp<=0||pc<=.25?'var(--crit)':pc<=.5?'var(--warn)':'var(--ok)';
    const ini=c.name.split(/\s+/).filter(w=>/^[\p{Lu}\d]/u.test(w)).map(w=>w[0]).join('').slice(0,2)||c.name.slice(0,1);
    const m=cTpl(c),tk=m&&typeof m.tok==='string'?m.tok:'',og=origenInfo(s,c);   /* el retrato del statblock (m.tok), el mismo que el token de la ventana de mesa; sin él (o si no carga), las iniciales */
    return `<button type="button" class="tok${id===cur?' cur':''}${c.hp<=0&&!esAliada(c)||muerta(c)?' down':''}${muerta(c)?' muerta':''}" style="--fc:${f.color};--k:${k}" data-act="railgo" data-id="${id}" title="${esc(c.name)}${muerta(c)?' · '+esc(T('muerta')):''}"><span class="disc${tk?' conimg':''}">${tk?`<img class="dimg" src="${esc(tk)}" alt="" draggable="false">`:''}<span class="ini">${esc(ini)}</span><em>${c.init??'–'}</em></span>${og?`<span class="orig" role="img" title="${esc(og.t)}" aria-label="${esc(og.t)}">${ic('move')}</span>`:''}<span class="hpl"><i style="width:${Math.max(0,Math.min(100,pc*100))}%;background:${col}"></i></span><span class="tn">${esc(c.name)}</span></button>`;};
  const dial=`<div class="dial"><b>${s.active?s.round:'–'}</b><small>${T('Ronda')}</small></div>`;
  if(!cur||!ids.includes(cur))return `${dial}<div class="track quieto"><div class="lado izq"></div><div class="centro">${ids.map(id=>tok(id,1)).join('')}</div><div class="lado der"></div></div>`;
  const n=ids.length,i0=ids.indexOf(cur),otros=[];for(let q=1;q<n;q++)otros.push(ids[(i0+q)%n]);
  const kd=Math.ceil(otros.length/2),der=otros.slice(0,kd),izq=otros.slice(kd);
  return `${dial}<div class="track"><div class="lado izq">${izq.map((id,q)=>tok(id,izq.length-q)).join('')}</div><div class="centro">${tok(cur,0)}</div><div class="lado der">${der.map((id,q)=>tok(id,q+1)).join('')}</div></div>`;
}
let railCur;
const railSuave=()=>!(PREFS&&PREFS.efectos===false)&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
/* al cambiar de turno, cada círculo se desliza desde donde estaba hasta su sitio nuevo (la rueda gira) y el del turno crece al entrar en el centro; los que cruzarían la rueda
   entera aparecen con un fundido. Solo con «Efectos» encendido y sin «menos movimiento»; las propiedades individuales translate/scale se suman al transform de la ficha del turno */
function railPinta(r,s){
  const cur=s.active?s.order[s.turnIdx]:null,cambia=cur!==railCur,ant=new Map();railCur=cur;
  if(cambia&&cur&&railSuave())r.querySelectorAll('.tok').forEach(t=>{const q=t.getBoundingClientRect();ant.set(t.dataset.id,{x:q.left+q.width/2,y:q.top+q.height/2,w:q.width||1,o:+getComputedStyle(t).opacity});});
  r.innerHTML=railHTML(s);railImgs(r);
  if(!ant.size)return;
  const W=r.clientWidth||1;
  r.querySelectorAll('.tok').forEach(t=>{const p=ant.get(t.dataset.id);if(!p||!t.animate)return;
    const q=t.getBoundingClientRect(),dx=p.x-(q.left+q.width/2),dy=p.y-(q.top+q.height/2),o=+getComputedStyle(t).opacity;
    if(!q.width)return;
    if(Math.abs(dx)>W*.55)t.animate([{opacity:0},{opacity:o}],{duration:260,easing:'ease-out'});
    else t.animate([{translate:`${dx}px ${dy}px`,scale:p.w/q.width,opacity:p.o},{translate:'0 0',scale:1,opacity:o}],{duration:340,easing:'cubic-bezier(.2,.8,.2,1)'});});
}
/* una imagen de token que no carga se quita y el disco vuelve a las iniciales (sin dejar un icono roto); se mira tras pintar el raíl */
function railImgs(r){
  const quita=i=>{const d=i.closest('.disc');i.remove();if(d)d.classList.remove('conimg');};
  r.querySelectorAll('.disc img.dimg').forEach(i=>{if(i.complete&&!i.naturalWidth)quita(i);else i.addEventListener('error',()=>quita(i),{once:true});});
}
function mkSummary(){
  const cs=state.creatures.filter(c=>!c.fuera&&!(c.mnt&&c.mnt.t==='t')),np=cs.filter(c=>!isPC(c));
  const r={r:state.round,t:state.total,fallen:np.filter(c=>c.hp<=0).map(c=>c.name),standing:np.filter(c=>c.hp>0).map(c=>({n:c.name,f:fac(c.factionId).color})),
    pcs:cs.filter(isPC).map(c=>({n:c.name,hp:c.hp,max:c.maxHp,f:fac(c.factionId).color}))};
  if(Array.isArray(state.huidas)&&state.huidas.length)r.huyeron=state.huidas.map(c=>c.name);   // quien huyó no es caído ni sigue en pie (solo si hubo alguna: el resumen de siempre no cambia)
  if(state.creatures.some(c=>c.fuera))r.fuera=state.creatures.filter(c=>c.fuera).map(c=>c.id);   // las que estaban en el mapa sin entrar en el combate: tampoco salen en La Crónica
  return r;
}
function sumHTML(x){
  const vu=ganchos.vuelta?ganchos.vuelta():'';   // «Volver a la exploración»: el botón principal, si se venía de explorar
  const pl=(n,a,b)=>`<span>${n} ${T(n===1?a:b)}</span>`,list=a=>a.length?a.map(esc).join(', '):`<i>${T('Nadie')}</i>`;
  return `<div class="sb endsum" role="status">
    <div class="eshead"><h3>${T('Fin del combate')}</h3><button type="button" class="qclose" data-act="sumclose" title="${T('Cerrar')}" aria-label="${T('Cerrar')}">✕</button></div>
    <div class="sub">${pl(x.r,'ronda','rondas')} · ${pl(x.t,'turno','turnos')}</div>
    <div class="ln"><b>${T('Caídos')}</b> ${list(x.fallen)}</div>
    ${x.standing.length?`<div class="ln"><b>${T('Siguen en pie')}</b> ${list(x.standing.map(c=>c.n))}</div>`:''}
    ${x.huyeron&&x.huyeron.length?`<div class="ln"><b>Huyeron</b> ${list(x.huyeron)}</div>`:''}
    ${x.pcs.length?`<div class="espcs">${x.pcs.map(p=>{const pc=p.max?p.hp/p.max:0,col=p.hp<=0||pc<=.25?'var(--crit)':pc<=.5?'var(--warn)':'var(--ok)';
      return `<div class="espc" style="--fc:${p.f}"><span class="dot"></span><b>${esc(p.n)}</b><span class="num">${p.hp}/${p.max} ${T('PG')}</span><span class="hpbar"><i style="width:${Math.max(0,Math.min(100,pc*100))}%;background:${col}"></i></span></div>`;}).join('')}</div>`:''}
    ${cbCronicaHTML(x.cb)}
    <div class="inline esact">${vu}
      ${x.pcs.length?`<button type="button" class="btn" data-act="longrest" data-confirm>${ic('moon')} ${T('Descanso largo')}</button>`:''}
      <button type="button" class="btn${vu?'':' primary'}" data-act="newenc" data-confirm>${T('Nuevo encuentro')}</button>
    </div>
  </div>`;
}
/* paneles de estados desplegados (solo de la pantalla, no se guardan): el de cada criatura sale plegado y se abre con el botón «Estados» */
const condAbierto=new Set();
const MOB=matchMedia('(max-width:680px)');
MOB.addEventListener('change',()=>render());
/* modo «Quitar varias criaturas» (solo de la pantalla, no se guarda): en cada fila sale una casilla y la barra #selbar enseña cuántas hay marcadas y los atajos.
   selMapa: el mapa táctico en que se entró; si cambia el foco o se vacía la lista, se sale del modo (selSync, desde render) */
const selQuitar=new Set();
let selModo=false,selMapa=null,selClave=null;
const selActivo=()=>selModo;
const selIds=()=>[...selQuitar];
function selModoSet(on){
  selModo=!!on;selQuitar.clear();selClave=null;selMapa=selModo?state.mapaFoco:null;
}
/* antes de pintar la lista: sale del modo si ya no tiene sentido y poda de la selección lo que ya no existe */
function selSync(){
  if(!selModo)return;
  if(selMapa!==state.mapaFoco||!state.order.length){selModoSet(false);return;}
  const ids=new Set(state.creatures.map(c=>c.id));
  for(const id of [...selQuitar])if(!ids.has(id))selQuitar.delete(id);
}
function selMarca(id,on){if(on)selQuitar.add(id);else selQuitar.delete(id);}
/* atajos: cada uno es una lista de ids; pulsarlo marca todas o, si ya lo estaban todas, las desmarca */
function selGrupo(clave){
  const cs=state.creatures;
  if(clave==='caidas')return cs.filter(c=>c.hp<=0).map(c=>c.id);
  if(clave.startsWith('f:'))return cs.filter(c=>c.factionId===clave.slice(2)).map(c=>c.id);
  return cs.map(c=>c.id);
}
function selAtajo(clave){
  if(clave==='todas'){state.creatures.forEach(c=>selQuitar.add(c.id));return;}
  if(clave==='ninguna'){selQuitar.clear();return;}
  const g=selGrupo(clave),todas=g.length&&g.every(id=>selQuitar.has(id));
  g.forEach(id=>selMarca(id,!todas));
}
/* repinta la barra y las casillas sin reconstruir las filas (así no se pierde el foco): la estructura de la barra solo se rehace si cambian los bandos presentes */
function selPinta(){
  const bar=document.getElementById('selbar'),tb=document.querySelector('.listhead [data-act="selmodo"]');
  if(tb){tb.hidden=esJug()||!state.order.length;tb.setAttribute('aria-pressed',selModo);}
  if(!bar)return;
  bar.hidden=!selModo;
  if(!selModo){bar.innerHTML='';selClave=null;return;}
  const fs=state.factions.filter(f=>state.creatures.some(c=>c.factionId===f.id)),clave=fs.map(f=>f.id+'|'+f.name+'|'+f.color).join('~');
  if(clave!==selClave){selClave=clave;
    bar.innerHTML=`<p class="selcount" role="status" aria-live="polite"></p>
      <div class="selatajos" role="group" aria-label="Marcar de una vez"><button type="button" class="btn sm" data-act="selatajo" data-k="todas">Todas</button><button type="button" class="btn sm" data-act="selatajo" data-k="ninguna">Ninguna</button><button type="button" class="btn sm" data-act="selatajo" data-k="caidas">Caídas</button>${fs.map(f=>`<button type="button" class="btn sm selfac" data-act="selatajo" data-k="f:${esc(f.id)}" style="--fc:${f.color}"><span class="dot" aria-hidden="true"></span>${esc(f.name)}</button>`).join('')}</div>
      <div class="selacts"><button type="button" class="btn danger" data-act="selquitar" data-confirm></button><button type="button" class="btn ghost" data-act="selcancel">Cancelar</button></div>`;
  }
  const n=selQuitar.size,vacio=n>0&&n===state.creatures.length;
  const cnt=bar.querySelector('.selcount'),q=bar.querySelector('[data-act="selquitar"]');
  cnt.textContent=`${n} ${n===1?'seleccionada':'seleccionadas'}`;
  q.textContent=`Quitar ${n}`;q.disabled=!n;
  q.setAttribute('aria-label',`Quitar ${n} ${n===1?'criatura':'criaturas'} del combate${vacio?'. Quedará vacío el combate':''}`);
  bar.querySelectorAll('[data-act="selatajo"]').forEach(b=>{const k=b.dataset.k;if(k==='todas'||k==='ninguna')return;
    const g=selGrupo(k);b.disabled=!g.length;b.setAttribute('aria-pressed',!!g.length&&g.every(id=>selQuitar.has(id)));});
  document.querySelectorAll('#list .row').forEach(r=>{const on=selQuitar.has(r.dataset.id);r.classList.toggle('sel',on);const i=r.querySelector('[data-selq]');if(i)i.checked=on;});
}
function rowHTML(c,idx,isCur){
  const f=fac(c.factionId),pct=c.maxHp?c.hp/c.maxHp:0;
  const col=c.hp<=0?'var(--crit)':pct<=.25?'var(--crit)':pct<=.5?'var(--warn)':'var(--ok)';
  const tot=Math.max(c.maxHp,c.hp+c.temp)||1;
  const open=state.expanded===c.id, m=cTpl(c);
  const chips=c.conds.map((x,i)=>{
    const lbl=x.key==='agotamiento'?`Agotamiento ${x.lvl||1}`:(CLABEL[x.key]||x.label)+(x.sp?`: ${x.sp}`:'');
    return `<button class="chip ${x.key==='concentracion'?'conc':''}" data-act="rmcond" data-i="${i}" title="Quitar">${esc(lbl)}${x.rounds!=null?` <span class="r">${x.rounds}r</span>`:''} ×</button>`;}).join('');
  const down=c.hp<=0,hid=safe()&&!isPC(c),dead=muerta(c);   // dead: jugador o aliado con 3 fallos de salvación contra muerte; sin turno, atenuado y sin anillo de PG
  const ph=state.lastRoll?String(state.lastRoll.v):'1';
  const ani=!hid&&!dead&&anillosOn();   // anillo de PG en lugar de la barra; en modo seguro (enemigo) ni PG ni anillo
  /* chip «De: mapa» de la criatura que viene de otro mapa táctico (con × para quitar la marca) */
  const og=origenInfo(state,c),ochip=og?`<span class="chip ochip" title="${esc(og.t)}">${ic('move')}<span class="otxt">De: <b class="noi18n">${esc(og.n)}</b></span>${esJug()?'':`<button type="button" class="ox" data-act="origenx" aria-label="Quitar la marca de origen" title="Quitar la marca de origen">×</button>`}</span>`:'';
  const msel=selModo,sel=msel&&selQuitar.has(c.id);   /* modo «Quitar varias»: casilla al principio de la fila */
  const fu=!!(state.active&&c.fuera);   // en el mapa, pero no en este combate
  return `<li class="row${fu?' fuera':''} ${isCur?'cur':''} ${down&&!esAliada(c)||dead?'down':''}${dead?' muerta':''}${msel?' selrow':''}${sel?' sel':''}" style="--fc:${f.color}" data-id="${c.id}">
  <div class="rmain">
    ${msel?`<label class="c-sel" title="Seleccionar ${esc(c.name)}"><input type="checkbox" data-selq aria-label="Seleccionar ${esc(c.name)}"${sel?' checked':''}></label>`:''}
    <div class="c-init"><input id="init-${c.id}" data-field="init" value="${c.init??''}" inputmode="numeric" aria-label="Iniciativa" title="Iniciativa (bonif. ${sgn(c.initBonus||0)})"></div>
    <div class="c-name" data-act="toggle">
      <div class="name">${esc(c.name)}${m&&m.n!==c.name&&!c.name.startsWith(m.n)?`<span class="book">· ${esc(m.n)}</span>`:''}</div>
      <div class="meta">${isCur?'<span class="turnflag">En turno</span>':''}${sinTurno(c)?`<span class="chip noi18n">${esc(monTurnoTxt(c))}</span>`:''}${fu?'<button type="button" class="chip" data-act="entracb" title="Está en el mapa, pero no en este combate. Púlsalo para que tire su iniciativa y entre">Fuera del combate: entrar</button>':''}${c.oculto?`<span class="chip" title="${esc(T('Los jugadores la ven como «Enemigo oculto»'))}">${ic('eyeoff')} ${esc(T('Oculta'))}</span>`:''}<span class="chip fchip" style="border-color:color-mix(in srgb,${f.color} 50%,var(--line))"><span class="dot" style="--fc:${f.color}"></span>${esc(f.name)}</span>${ochip}${m?`<span class="chip bchip" title="Tiene ficha">${ic('book')}</span>`:''}${chips}${dead?`<span class="chip chip-muerta" title="${esc(T('Tres fallos de salvación contra muerte: no recibe turno'))}">† ${esc(T('Muerta'))}</span>`:esAliada(c)&&down||c.ds||c.df?`<span class="chip">Salv. ✓${c.ds} ✗${c.df}</span>`:''}</div>
    </div>
    <div class="c-hp${ani?' con-anillo':''}">${ani?anillo(c.hp,c.maxHp,{etiqueta:T('Puntos de golpe')+' · '+c.name,cls:c.hp<=0||pct<=.25?'crit':pct<=.5?'warn':'ok',texto:String(Math.round(Math.min(1,Math.max(0,pct))*100)),tam:'p',valuetext:c.hp+' de '+c.maxHp+' puntos de golpe'+(c.temp?', '+c.temp+' temporales':'')}):''}
      <div class="hptext">${hid?`<span><b>${c.hp<=0?T('Caído'):pct<=.5?T('Maltrecho'):T('Ileso')}</b></span>`:`<span>${(c.hph||[]).map(v=>`<s class="hph">${v}</s>`).join('')}<b>${c.hp}</b> / ${c.maxHp} PG${c.hp>0&&pct<=.5?`<span class="hpst" style="--hc:${col}">${T('Maltrecho')}</span>`:''}</span>${c.temp?`<span class="tmp">+${c.temp} temp</span>`:''}`}</div>
      ${ani?'':`<div class="hpbar" ${hid?'hidden':''} title="${c.hp}/${c.maxHp}"><i style="width:${c.hp/tot*100}%;background:${col}"></i><i class="t" style="width:${c.temp/tot*100}%"></i></div>`}
    </div>
    <div class="c-ac"><div class="shield">${hid?'–':c.ac??'–'}</div><small>CA</small></div>
    <div class="c-quick">
      <input id="amt-${c.id}" placeholder="${ph}" aria-label="Cantidad" data-amt>
      <button class="qb d" data-act="dmg" aria-label="Daño" title="Daño (vacío = ${state.lastRoll?state.lastRoll.v:1})">−</button>
      <button class="qb h" data-act="heal" aria-label="Curar" title="Curar (vacío = 1)">+</button>
      <button class="qb t" data-act="temp" aria-label="PG temporales" title="PG temporales">T</button>
      <button class="more" data-act="toggle" aria-expanded="${open}" aria-label="Detalles" title="Detalles">${open?'▴':'▾'}</button>
    </div>
  </div>
  ${open?detHTML(c,m):''}
  </li>`;
}
function detHTML(c,m){
  const has=k=>c.conds.some(x=>x.key===k),abre=condAbierto.has(c.id),dead=muerta(c);
  return `<div class="rdet">
    ${m&&!m.sinFicha&&!cbOn?sbHTML(m,c):''}
    <div class="condpan">
      <button type="button" class="btn sm condtog" data-act="condtog" aria-expanded="${abre}" aria-controls="cp-${c.id}">Estados${c.conds.length?` <span class="condn">${c.conds.length}</span>`:''} <span class="condcar" aria-hidden="true">${abre?'▴':'▾'}</span></button>
      <div class="condbody" id="cp-${c.id}"${abre?'':' hidden'}>
        <div class="sec-label">Estados · pulsa para poner o quitar</div>
        <div class="inline" style="margin-bottom:8px"><label class="f" style="flex-direction:row;align-items:center;gap:6px">Duración<input id="dur-${c.id}" type="number" min="1" placeholder="∞" style="width:70px"> rondas</label></div>
        <div class="condgrid">${COND.map(([k,l])=>`<button class="cb ${has(k)?'on':''}" data-act="cond" data-k="${k}">${l}${k==='agotamiento'&&has(k)?' '+(c.conds.find(x=>x.key===k).lvl||1):''}</button>`).join('')}
          <span class="inline"><input id="cc-${c.id}" placeholder="Otro (Bendecido…)" style="background:var(--surface-2);border:1px solid var(--line);border-radius:6px;padding:4px 8px;width:150px"><button class="cb" data-act="ccond">Añadir</button></span>
        </div>
      </div>
    </div>
    ${!c.mnt&&(c.hp<=0||c.ds>0||c.df>0)?`<div class="saves${dead?' muerta':''}"><button type="button" class="saves-tirar" data-act="dsave" title="${esc(T('Tirar la salvación contra muerte'))}" aria-label="${esc(T('Tirar la salvación contra muerte'))}">${ic('d20')} Salvaciones contra muerte</button>
      <span class="svgrp">Éxitos <span class="pips">${[0,1,2].map(i=>`<button type="button" class="pip s ${c.ds>i?'on':''}" data-act="ds" data-v="${i+1}" aria-pressed="${c.ds>i}" aria-label="Éxito ${i+1}"></button>`).join('')}</span></span>
      <span class="svgrp">Fallos <span class="pips">${[0,1,2].map(i=>`<button type="button" class="pip x ${c.df>i?'on':''}" data-act="df" data-v="${i+1}" aria-pressed="${c.df>i}" aria-label="Fallo ${i+1}"></button>`).join('')}</span></span>
      ${dead?`<span class="svdead"><span class="svmsg">† ${esc(T('Muerta: no recibe turno'))}</span><button type="button" class="btn sm" data-act="revivir" title="${esc(T('Vuelve a la vida con 1 PG y las marcas a cero'))}">${esc(T('Revivir'))}</button><button type="button" class="btn sm" data-act="nomuerte" title="${esc(T('Deja 2 fallos: sigue a 0 PG, inconsciente'))}">${esc(T('Cancelar la muerte'))}</button></span>`:''}</div>`:''}
    <div class="fields">
      <label class="f">Nombre<input id="e-name-${c.id}" data-field="name" value="${esc(c.name)}"></label>
      <label class="f">Bando<select id="e-fac-${c.id}" data-field="factionId">${state.factions.map(f=>`<option value="${f.id}" ${f.id===c.factionId?'selected':''}>${esc(f.name)}</option>`).join('')}</select></label>
      ${safe()&&!isPC(c)?'':`<label class="f">PG actuales<input id="e-hp-${c.id}" type="number" data-field="hp" value="${c.hp}"></label>
      <label class="f">PG máx.<input id="e-max-${c.id}" type="number" data-field="maxHp" value="${c.maxHp}"></label>
      <label class="f">CA<input id="e-ac-${c.id}" type="number" data-field="ac" value="${c.ac??''}"></label>
      <label class="f">Bonif. inic.<input id="e-ib-${c.id}" type="number" data-field="initBonus" value="${c.initBonus||0}"></label>`}
    </div>
    <label class="f">Notas<input id="e-notes-${c.id}" data-field="notes" value="${esc(c.notes)}" placeholder="Objetivo marcado, botín, tácticas…"></label>
    <div class="inline">
      <button class="btn" data-act="up">↑ Subir</button><button class="btn" data-act="down">↓ Bajar</button>
      <button class="btn" data-act="reroll">${ic('d20')} Repetir iniciativa</button>
      <button class="btn" data-act="dup">Duplicar</button>
      ${!isPC(c)?`<button class="btn" data-act="oculto" aria-pressed="${!!c.oculto}" title="${esc(T('En la ventana de mesa sale como «Enemigo oculto», sin nombre ni token, hasta que la muestres'))}">${ic('eyeoff')} ${esc(c.oculto?T('Mostrar a los jugadores'):T('Ocultar a los jugadores'))}</button>`:''}${window.__Momentos?`<button class="btn" data-act="presenta" title="Su retrato y su nombre, unos segundos, en la ventana de los jugadores">Presentar en la mesa</button>`:''}
      ${m&&!c.fid&&!c.pcId?`<button class="btn" data-act="editinst" title="Cambia PG, CA, características, acciones… solo de esta criatura en el encuentro">Editar ficha</button>${c.sb?`<button class="btn" data-act="resetinst" data-confirm>Volver al original</button>`:''}`:''}
      ${m?`<button class="btn" data-act="editfromrow">${tpl(c.tpl)&&tpl(c.tpl).id?'Editar en mi bestiario':'Clonar al bestiario'}</button>`:`<button class="btn" data-act="mkfromrow">Crear ficha</button>`}
      ${esJug()?'':`<button class="btn" data-tac="mover" title="Pasa esta criatura a otro mapa táctico conservando iniciativa, PG y estados">${ic('move')} ${state.mapasTacticos.length>1?'Mover a otro mapa táctico…':'Mover a un mapa nuevo…'}</button><button class="btn" data-tac="bando" title="Pasa a todas las criaturas de este bando que hay en este mapa táctico">${ic('move')} Mover el bando entero…</button>`}
      ${esJug()||esPer()?'':huidaBotones()}
      <button class="btn danger" data-act="del" data-confirm>Quitar del combate</button>
    </div>
  </div>`;
}
/* «Huye» (un clic, con deshacer), «Por una salida…» (si el mapa tiene salidas) y «Seguir a…» (si hay criaturas en otros mapas): la criatura abandona el combate o pasa a otro mapa (tanda D) */
function huidaBotones(){
  const sal=state.mapa&&state.mapa.salidas&&state.mapa.salidas.length,otros=MapasTacticos.criaturas(state).some(x=>x.mapa!==state.mapaFoco);
  return `<button class="btn" data-tac="huye" title="Abandona el combate: sale de la iniciativa sin contarse como caída ni derrotada y queda anotada como «huyó» en el registro. Después puede volver al combate o llevarse a otro mapa">${ic('disengage')} Huye</button>`
    +(sal?`<button class="btn" data-tac="salir" aria-haspopup="menu" title="Pasa a otro mapa táctico por una salida de este mapa, o huye por ella">${ic('move')} Por una salida…</button>`:'')
    +(otros?`<button class="btn" data-tac="seguir" aria-haspopup="menu" title="Pasa al mapa donde está otra criatura, junto a ella si el mapa tiene cuadrícula">${ic('move')} Seguir a…</button>`:'');
}
/* las que han huido del combate (state.huidas), bajo la lista: volver al combate, llevarlas a otro mapa o descartarlas. Solo el máster, solo en un combate */
function huidasHTML(s){
  const hs=Array.isArray(s.huidas)?s.huidas:[];
  const fila=c=>{const f=fac(c.factionId),h=c.huyo||{},hid=safe()&&!isPC(c),cn=esc(c.name);
    return `<li class="hrow" data-hid="${esc(c.id)}" style="--fc:${f.color}"><span class="hnom"><span class="dot" aria-hidden="true"></span><b class="noi18n">${cn}</b><small>${esc(f.name)} · huyó${h.r?` en la ronda ${h.r}`:''}${hid?'':` · ${c.hp}/${c.maxHp} PG`}</small></span>
      <span class="hacts"><button type="button" class="btn sm primary" data-tac="hreap" aria-label="${cn} vuelve al combate" title="Vuelve a la iniciativa con su iniciativa, PG y estados">Vuelve al combate</button><button type="button" class="btn sm" data-tac="hmapa" aria-haspopup="menu" aria-label="Llevar a ${cn} a otro mapa" title="Reaparece en otro mapa táctico (o en uno nuevo, p. ej. una persecución)">Llevarla a otro mapa…</button><button type="button" class="btn sm danger" data-tac="hdescarta" data-confirm aria-label="¿Descartar a ${cn}? Ya no formará parte del combate" title="Ya no formará parte del combate">Descartar</button></span></li>`;};
  return `<h3>Han huido (${hs.length})</h3><ul class="hlist">${hs.map(fila).join('')}</ul>${hs.length>1?'<button type="button" class="btn sm" data-tac="hreaptodas">Que vuelvan todas al combate</button>':''}`;
}

export {huidasHTML,selActivo,selIds,selModoSet,selSync,selMarca,selAtajo,selPinta,condAbierto,railHTML,railImgs,railPinta,mkSummary,sumHTML,MOB,rowHTML,detHTML};
