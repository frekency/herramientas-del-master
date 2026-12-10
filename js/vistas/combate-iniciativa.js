import './mesa-estudio-acciones.js';
import {CLABEL,COND,esc,ic,sgn} from '../servicios/utilidades-iniciales.js';
import {cTpl,safe,tpl} from '../servicios/bestiario-datos.js';
import {state} from '../servicios/estado-combate.js';
import {fac,isPC} from './combate.js';
import {sbHTML} from './ficha-criatura.js';
import {cbOn,render} from './combate-render.js';
import {esJug} from './jugador.js';
import {anillosOn} from '../servicios/descansos-bloqueo-y-aspecto.js';
import {anillo} from './grimorio-ficha.js';
/* En el libro del combate (cbOn) el statblock de la criatura desplegada sale en la página derecha (render() de combate-render.js), no dentro de la fila:
   aquí queda solo lo que se maneja (estados, salvaciones, campos, notas y botones). Con una columna (móvil, menos de 900 px, fuera del libro) sigue dentro de la fila. */
/* raíl de fichas de la «Pantalla del máster»: una ficha por criatura, la del turno levantada */
function railHTML(s){
  const cur=s.active?s.order[s.turnIdx]:null;
  const toks=s.order.map(id=>{const c=s.creatures.find(x=>x.id===id);if(!c)return '';
    const f=fac(c.factionId),pc=c.maxHp?c.hp/c.maxHp:0,col=c.hp<=0||pc<=.25?'var(--crit)':pc<=.5?'var(--warn)':'var(--ok)';
    const ini=c.name.split(/\s+/).filter(w=>/^[\p{Lu}\d]/u.test(w)).map(w=>w[0]).join('').slice(0,2)||c.name.slice(0,1);
    const m=cTpl(c),tk=m&&typeof m.tok==='string'?m.tok:'';   /* el retrato del statblock (m.tok), el mismo que el token de la ventana de mesa; sin él (o si no carga), las iniciales */
    return `<button type="button" class="tok${id===cur?' cur':''}${c.hp<=0&&!isPC(c)?' down':''}" style="--fc:${f.color}" data-act="railgo" data-id="${id}" title="${esc(c.name)}"><span class="disc${tk?' conimg':''}">${tk?`<img class="dimg" src="${esc(tk)}" alt="" draggable="false">`:''}<span class="ini">${esc(ini)}</span><em>${c.init??'–'}</em></span><span class="hpl"><i style="width:${Math.max(0,Math.min(100,pc*100))}%;background:${col}"></i></span><span class="tn">${esc(c.name)}</span></button>`;}).join('');
  return `<div class="dial"><b>${s.active?s.round:'–'}</b><small>${T('Ronda')}</small></div><div class="track">${toks}</div>`;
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
    <div class="inline esact">
      ${x.pcs.length?`<button type="button" class="btn" data-act="longrest" data-confirm>${ic('moon')} ${T('Descanso largo')}</button>`:''}
      <button type="button" class="btn primary" data-act="newenc" data-confirm>${T('Nuevo encuentro')}</button>
    </div>
  </div>`;
}
const MOB=matchMedia('(max-width:680px)');
MOB.addEventListener('change',()=>render());
function rowHTML(c,idx,isCur){
  const f=fac(c.factionId),pct=c.maxHp?c.hp/c.maxHp:0;
  const col=c.hp<=0?'var(--crit)':pct<=.25?'var(--crit)':pct<=.5?'var(--warn)':'var(--ok)';
  const tot=Math.max(c.maxHp,c.hp+c.temp)||1;
  const open=state.expanded===c.id, m=cTpl(c);
  const chips=c.conds.map((x,i)=>{
    const lbl=x.key==='agotamiento'?`Agotamiento ${x.lvl||1}`:(CLABEL[x.key]||x.label)+(x.sp?`: ${x.sp}`:'');
    return `<button class="chip ${x.key==='concentracion'?'conc':''}" data-act="rmcond" data-i="${i}" title="Quitar">${esc(lbl)}${x.rounds!=null?` <span class="r">${x.rounds}r</span>`:''} ×</button>`;}).join('');
  const down=c.hp<=0,hid=safe()&&!isPC(c);
  const ph=state.lastRoll?String(state.lastRoll.v):'1';
  const ani=!hid&&anillosOn();   // anillo de PG en lugar de la barra; en modo seguro (enemigo) ni PG ni anillo
  return `<li class="row ${isCur?'cur':''} ${down&&!isPC(c)?'down':''}" style="--fc:${f.color}" data-id="${c.id}">
  <div class="rmain">
    <div class="c-init"><input id="init-${c.id}" data-field="init" value="${c.init??''}" inputmode="numeric" aria-label="Iniciativa" title="Iniciativa (bonif. ${sgn(c.initBonus||0)})"></div>
    <div class="c-name" data-act="toggle">
      <div class="name">${esc(c.name)}${m&&m.n!==c.name&&!c.name.startsWith(m.n)?`<span class="book">· ${esc(m.n)}</span>`:''}</div>
      <div class="meta">${isCur?'<span class="turnflag">En turno</span>':''}${c.oculto?`<span class="chip" title="${esc(T('Los jugadores la ven como «Enemigo oculto»'))}">${ic('eyeoff')} ${esc(T('Oculta'))}</span>`:''}<span class="chip fchip" style="border-color:color-mix(in srgb,${f.color} 50%,var(--line))"><span class="dot" style="--fc:${f.color}"></span>${esc(f.name)}</span>${m?`<span class="chip bchip" title="Tiene ficha">${ic('book')}</span>`:''}${chips}${isPC(c)&&down?`<span class="chip">Salv. ✓${c.ds} ✗${c.df}</span>`:''}</div>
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
  const has=k=>c.conds.some(x=>x.key===k);
  return `<div class="rdet">
    ${m&&!cbOn?sbHTML(m,c):''}
    <div>
      <div class="sec-label">Estados · pulsa para poner o quitar</div>
      <div class="inline" style="margin-bottom:8px"><label class="f" style="flex-direction:row;align-items:center;gap:6px">Duración<input id="dur-${c.id}" type="number" min="1" placeholder="∞" style="width:70px"> rondas</label></div>
      <div class="condgrid">${COND.map(([k,l])=>`<button class="cb ${has(k)?'on':''}" data-act="cond" data-k="${k}">${l}${k==='agotamiento'&&has(k)?' '+(c.conds.find(x=>x.key===k).lvl||1):''}</button>`).join('')}
        <span class="inline"><input id="cc-${c.id}" placeholder="Otro (Bendecido…)" style="background:var(--surface-2);border:1px solid var(--line);border-radius:6px;padding:4px 8px;width:150px"><button class="cb" data-act="ccond">Añadir</button></span>
      </div>
    </div>
    ${isPC(c)?`<div class="saves"><span class="sec-label" style="margin:0">Salvaciones contra muerte</span>
      <span>Éxitos <span class="pips">${[0,1,2].map(i=>`<button class="pip s ${c.ds>i?'on':''}" data-act="ds" data-v="${i+1}" aria-label="Éxito ${i+1}"></button>`).join('')}</span></span>
      <span>Fallos <span class="pips">${[0,1,2].map(i=>`<button class="pip x ${c.df>i?'on':''}" data-act="df" data-v="${i+1}" aria-label="Fallo ${i+1}"></button>`).join('')}</span></span></div>`:''}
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

export {railHTML,railImgs,mkSummary,sumHTML,MOB,rowHTML,detHTML};
