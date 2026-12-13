import './mesa-estudio-acciones.js';
import {CLABEL,COND,esc,ic,sgn} from '../servicios/utilidades-iniciales.js';
import {cTpl,safe,tpl} from '../servicios/bestiario-datos.js';
import {state} from '../servicios/estado-combate.js';
import {esAliada,fac,isPC,muerta} from './combate.js';
import {sbHTML} from './ficha-criatura.js';
import {cbOn,render} from './combate-render.js';
import {esJug} from './jugador.js';
import {anillosOn,PREFS} from '../servicios/descansos-bloqueo-y-aspecto.js';
import {anillo} from './grimorio-ficha.js';
import {cbCronicaHTML} from './combate-cronica.js';
/* En el libro del combate (cbOn) el statblock de la criatura desplegada sale en la página derecha (render() de combate-render.js), no dentro de la fila:
   aquí queda solo lo que se maneja (estados, salvaciones, campos, notas y botones). Con una columna (móvil, menos de 900 px, fuera del libro) sigue dentro de la fila. */
/* marca de «viene de otro mapa táctico» (o de una persecución): el nombre de dónde viene y el texto que la explica; null si la criatura no la lleva */
function origenInfo(s,c){
  const o=c&&c.origen;if(!o||typeof o!=='object')return null;
  const n=MapasTacticos.nombreOrigen(s,o)||(o.tipo==='persecucion'?'otra persecución':'otro combate');
  return {n,t:o.tipo==='persecucion'?`Viene de la persecución «${n}»`:`Viene de «${n}»`};
}
/* raíl de fichas de la «Pantalla del máster»: una ficha por criatura, la del turno levantada */
function railHTML(s,desb=false){
  const cur=s.active?s.order[s.turnIdx]:null;
  const toks=s.order.map(id=>{const c=s.creatures.find(x=>x.id===id);if(!c)return '';
    const f=fac(c.factionId),pc=c.maxHp?c.hp/c.maxHp:0,col=c.hp<=0||pc<=.25?'var(--crit)':pc<=.5?'var(--warn)':'var(--ok)';
    const ini=c.name.split(/\s+/).filter(w=>/^[\p{Lu}\d]/u.test(w)).map(w=>w[0]).join('').slice(0,2)||c.name.slice(0,1);
    const m=cTpl(c),tk=m&&typeof m.tok==='string'?m.tok:'',og=origenInfo(s,c);   /* el retrato del statblock (m.tok), el mismo que el token de la ventana de mesa; sin él (o si no carga), las iniciales */
    return `<button type="button" class="tok${id===cur?' cur':''}${c.hp<=0&&!esAliada(c)||muerta(c)?' down':''}${muerta(c)?' muerta':''}" style="--fc:${f.color}" data-act="railgo" data-id="${id}" title="${esc(c.name)}${muerta(c)?' · '+esc(T('muerta')):''}"><span class="disc${tk?' conimg':''}">${tk?`<img class="dimg" src="${esc(tk)}" alt="" draggable="false">`:''}<span class="ini">${esc(ini)}</span><em>${c.init??'–'}</em></span>${og?`<span class="orig" role="img" title="${esc(og.t)}" aria-label="${esc(og.t)}">${ic('move')}</span>`:''}<span class="hpl"><i style="width:${Math.max(0,Math.min(100,pc*100))}%;background:${col}"></i></span><span class="tn">${esc(c.name)}</span></button>`;}).join('');
  const fl=(d,lbl,p)=>`<button type="button" class="rail-fl" data-act="railpaso" data-d="${d}" aria-label="${lbl}" aria-disabled="false"${desb?'':' hidden'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg></button>`;
  return `<div class="dial"><b>${s.active?s.round:'–'}</b><small>${T('Ronda')}</small></div>${fl(-1,'Anteriores','M15 5l-7 7 7 7')}<div class="track">${toks}</div>${fl(1,'Siguientes','M9 5l7 7-7 7')}`;
}
/* Carrusel de la tira de turnos: los círculos van centrados; si no caben, salen las flechas (Anteriores/Siguientes) y la tira se desplaza. Al cambiar de turno,
   la criatura del turno se centra con desplazamiento suave (instantáneo con «Efectos» apagado o con menos movimiento). El desborde se mide contra el ancho de #rail
   (que no depende de lo que lleva dentro), no contra el de la tira, para que las flechas no hagan parpadear el cálculo; ResizeObserver solo avisa y se reacciona en
   el siguiente fotograma, y solo si el ancho cambió (así no hay «ResizeObserver loop») */
let railCur,railAncho=-1,railPend='',railRO=null,railRaf=0;
const railSuave=()=>!(PREFS&&PREFS.efectos===false)&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
function railFl(r){
  const tr=r.querySelector('.track');if(!tr)return;
  const max=tr.scrollWidth-tr.clientWidth,a=r.querySelector('.rail-fl[data-d="-1"]'),b=r.querySelector('.rail-fl[data-d="1"]');
  if(a)a.setAttribute('aria-disabled',tr.scrollLeft<=1);
  if(b)b.setAttribute('aria-disabled',tr.scrollLeft>=max-1);
}
/* modo: 'turno' centra la criatura del turno con desplazamiento suave; 'centra' lo hace en el acto; 'ver' solo la trae a la vista si no se ve entera; '' no la mueve. Devuelve false si #rail no se ve aún (sin ancho) */
function railAjusta(r,modo){
  const tr=r.querySelector('.track'),ult=tr&&tr.lastElementChild;if(!ult||!r.clientWidth||!tr.clientWidth)return false;
  const des=ult.offsetLeft+ult.offsetWidth+(parseFloat(getComputedStyle(ult).marginRight)||0)+(parseFloat(getComputedStyle(tr).paddingRight)||0)>r.clientWidth+1;
  r.classList.toggle('desb',des);r.querySelectorAll('.rail-fl').forEach(b=>{b.hidden=!des;});
  const t=tr.querySelector('.tok.cur');
  if(t&&modo){
    const vis=t.offsetLeft>=tr.scrollLeft&&t.offsetLeft+t.offsetWidth<=tr.scrollLeft+tr.clientWidth;
    if(modo!=='ver'||!vis){
      const x=Math.min(Math.max(0,tr.scrollWidth-tr.clientWidth),Math.max(0,t.offsetLeft+t.offsetWidth/2-tr.clientWidth/2));
      if(modo==='turno'&&railSuave())tr.scrollTo({left:x,behavior:'smooth'});else tr.scrollLeft=x;
    }
  }
  railFl(r);return true;
}
function railPinta(r,s){
  const ant=r.querySelector('.track'),x=ant?ant.scrollLeft:0,cur=s.active?s.order[s.turnIdx]:null,cambia=cur!==railCur;railCur=cur;
  r.classList.toggle('crece',!!cur&&cambia&&railSuave());
  r.innerHTML=railHTML(s,r.classList.contains('desb'));railImgs(r);
  const tr=r.querySelector('.track');if(!tr)return;
  tr.scrollLeft=x;
  let af=0;tr.addEventListener('scroll',()=>{if(af)return;af=requestAnimationFrame(()=>{af=0;railFl(r);});},{passive:true});
  const modo=cambia&&cur?(ant?'turno':'centra'):'';
  if(!railAjusta(r,modo)&&modo)railPend='centra';
  if(!railRO&&typeof ResizeObserver==='function'){
    railRO=new ResizeObserver(()=>{if(railRaf)return;railRaf=requestAnimationFrame(()=>{railRaf=0;
      const w=r.clientWidth+'x'+r.clientHeight;if(w===railAncho)return;railAncho=w;
      if(railAjusta(r,railPend||'ver'))railPend='';});});
    railRO.observe(r);
  }
}
/* las flechas: avanzan casi una pantalla de círculos (el paso es lo que mide un círculo con su hueco, que depende del tamaño escalonado de la tira), sin pasarse de los extremos */
function railPaso(b){
  if(b.getAttribute('aria-disabled')==='true')return;
  const tr=b.closest('#rail')?.querySelector('.track');if(!tr)return;
  const k=tr.children,paso=k.length>1?Math.max(1,k[1].offsetLeft-k[0].offsetLeft):47;
  tr.scrollBy({left:(+b.dataset.d)*Math.max(1,Math.floor(tr.clientWidth/paso)-1)*paso,behavior:railSuave()?'smooth':'auto'});
}
/* una imagen de token que no carga se quita y el disco vuelve a las iniciales (sin dejar un icono roto); se mira tras pintar el raíl */
function railImgs(r){
  const quita=i=>{const d=i.closest('.disc');i.remove();if(d)d.classList.remove('conimg');};
  r.querySelectorAll('.disc img.dimg').forEach(i=>{if(i.complete&&!i.naturalWidth)quita(i);else i.addEventListener('error',()=>quita(i),{once:true});});
}
function mkSummary(){
  const cs=state.creatures,np=cs.filter(c=>!isPC(c));
  return {r:state.round,t:state.total,fallen:np.filter(c=>c.hp<=0).map(c=>c.name),standing:np.filter(c=>c.hp>0).map(c=>({n:c.name,f:fac(c.factionId).color})),
    pcs:cs.filter(isPC).map(c=>({n:c.name,hp:c.hp,max:c.maxHp,f:fac(c.factionId).color}))};
}
function sumHTML(x){
  const pl=(n,a,b)=>`<span>${n} ${T(n===1?a:b)}</span>`,list=a=>a.length?a.map(esc).join(', '):`<i>${T('Nadie')}</i>`;
  return `<div class="sb endsum" role="status">
    <div class="eshead"><h3>${T('Fin del combate')}</h3><button type="button" class="qclose" data-act="sumclose" title="${T('Cerrar')}" aria-label="${T('Cerrar')}">✕</button></div>
    <div class="sub">${pl(x.r,'ronda','rondas')} · ${pl(x.t,'turno','turnos')}</div>
    <div class="ln"><b>${T('Caídos')}</b> ${list(x.fallen)}</div>
    ${x.standing.length?`<div class="ln"><b>${T('Siguen en pie')}</b> ${list(x.standing.map(c=>c.n))}</div>`:''}
    ${x.pcs.length?`<div class="espcs">${x.pcs.map(p=>{const pc=p.max?p.hp/p.max:0,col=p.hp<=0||pc<=.25?'var(--crit)':pc<=.5?'var(--warn)':'var(--ok)';
      return `<div class="espc" style="--fc:${p.f}"><span class="dot"></span><b>${esc(p.n)}</b><span class="num">${p.hp}/${p.max} ${T('PG')}</span><span class="hpbar"><i style="width:${Math.max(0,Math.min(100,pc*100))}%;background:${col}"></i></span></div>`;}).join('')}</div>`:''}
    ${cbCronicaHTML(x.cb)}
    <div class="inline esact">
      ${x.pcs.length?`<button type="button" class="btn" data-act="longrest" data-confirm>${ic('moon')} ${T('Descanso largo')}</button>`:''}
      <button type="button" class="btn primary" data-act="newenc" data-confirm>${T('Nuevo encuentro')}</button>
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
  return `<li class="row ${isCur?'cur':''} ${down&&!esAliada(c)||dead?'down':''}${dead?' muerta':''}${msel?' selrow':''}${sel?' sel':''}" style="--fc:${f.color}" data-id="${c.id}">
  <div class="rmain">
    ${msel?`<label class="c-sel" title="Seleccionar ${esc(c.name)}"><input type="checkbox" data-selq aria-label="Seleccionar ${esc(c.name)}"${sel?' checked':''}></label>`:''}
    <div class="c-init"><input id="init-${c.id}" data-field="init" value="${c.init??''}" inputmode="numeric" aria-label="Iniciativa" title="Iniciativa (bonif. ${sgn(c.initBonus||0)})"></div>
    <div class="c-name" data-act="toggle">
      <div class="name">${esc(c.name)}${m&&m.n!==c.name&&!c.name.startsWith(m.n)?`<span class="book">· ${esc(m.n)}</span>`:''}</div>
      <div class="meta">${isCur?'<span class="turnflag">En turno</span>':''}${c.oculto?`<span class="chip" title="${esc(T('Los jugadores la ven como «Enemigo oculto»'))}">${ic('eyeoff')} ${esc(T('Oculta'))}</span>`:''}<span class="chip fchip" style="border-color:color-mix(in srgb,${f.color} 50%,var(--line))"><span class="dot" style="--fc:${f.color}"></span>${esc(f.name)}</span>${ochip}${m?`<span class="chip bchip" title="Tiene ficha">${ic('book')}</span>`:''}${chips}${dead?`<span class="chip chip-muerta" title="${esc(T('Tres fallos de salvación contra muerte: no recibe turno'))}">† ${esc(T('Muerta'))}</span>`:esAliada(c)&&down||c.ds||c.df?`<span class="chip">Salv. ✓${c.ds} ✗${c.df}</span>`:''}</div>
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
    ${m&&!cbOn?sbHTML(m,c):''}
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
    ${c.hp<=0||c.ds>0||c.df>0?`<div class="saves${dead?' muerta':''}"><button type="button" class="saves-tirar" data-act="dsave" title="${esc(T('Tirar la salvación contra muerte'))}" aria-label="${esc(T('Tirar la salvación contra muerte'))}">${ic('d20')} Salvaciones contra muerte</button>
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
      ${!isPC(c)?`<button class="btn" data-act="oculto" aria-pressed="${!!c.oculto}" title="${esc(T('En la ventana de mesa sale como «Enemigo oculto», sin nombre ni token, hasta que la muestres'))}">${ic('eyeoff')} ${esc(c.oculto?T('Mostrar a los jugadores'):T('Ocultar a los jugadores'))}</button>`:''}
      ${m&&!c.fid&&!c.pcId?`<button class="btn" data-act="editinst" title="Cambia PG, CA, características, acciones… solo de esta criatura en el encuentro">Editar ficha</button>${c.sb?`<button class="btn" data-act="resetinst" data-confirm>Volver al original</button>`:''}`:''}
      ${m?`<button class="btn" data-act="editfromrow">${tpl(c.tpl)&&tpl(c.tpl).id?'Editar en mi bestiario':'Clonar al bestiario'}</button>`:`<button class="btn" data-act="mkfromrow">Crear ficha</button>`}
      ${esJug()?'':`<button class="btn" data-tac="mover" title="Pasa esta criatura a otro mapa táctico conservando iniciativa, PG y estados">${ic('move')} ${state.mapasTacticos.length>1?'Mover a otro mapa táctico…':'Mover a un mapa nuevo…'}</button><button class="btn" data-tac="bando" title="Pasa a todas las criaturas de este bando que hay en este mapa táctico">${ic('move')} Mover el bando entero…</button>`}
      <button class="btn danger" data-act="del" data-confirm>Quitar del combate</button>
    </div>
  </div>`;
}

export {selActivo,selIds,selModoSet,selSync,selMarca,selAtajo,selPinta,condAbierto,railHTML,railImgs,railPinta,railPaso,mkSummary,sumHTML,MOB,rowHTML,detHTML};
