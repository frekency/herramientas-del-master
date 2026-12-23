import '../combate/combate.js';
import {AB,esc,mod,SECS,sgn,SIZE,tr,TYPE} from '../nucleo/utilidades-iniciales.js';
import {laMax,lrMax,safe,vars} from './bestiario-datos.js';
import {state} from '../combate/estado-combate.js';
import {invHTML} from './compendio-dar.js';
import {spellsHTML} from './conjuros-datos.js';
import {pendBar} from './modulos-pantalla.js';
import {crSrc,sbFuente} from './compendio-criaturas.js';
import {EF_EN,pjDatosClase} from '../personajes/personajes-motor.js';
/* ---------- fichas ---------- */
// Convierte en botones de tirada los ataques, dados y CD de un texto ya escapado
function diceify(h){
  h=h.replace(/−/g,'-');
  h=h.replace(/((?:Attack Roll|Tirada de ataque[^:.]{0,40}|[Aa]taque|Corps à corps(?: ou à distance)?|À distance|(?:Nah|Fern)kampfangriffswurf|Nah- oder Fernkampfangriffswurf|Tiro per colpire (?:in mischia(?: o a distanza)?|a distanza))\s*:\s*)([+-]\d+)/g,(_,p,n)=>`${p}<button type="button" class="rl" data-roll="hit" data-mod="${+n}" title="Tirar ataque">${n}</button>`);
  h=h.replace(/(\d+) \((\d+[dW]\d+(?:\s*[+-]\s*\d+)?)\)(\s+(?:(\w+) damage|de daño (?:de )?(\p{L}+)|dégâts (?:de |d’)?(\p{L}+)|(\p{L}+schaden|\p{L}+ Schaden)|danni (?:da |del )?(\p{L}+)))?/gu,(all,avg,ex,tail,en,es,fr,de,it)=>{
    const ty=(en||es||fr||de||it||'').toLowerCase();
    return `${avg} (<button type="button" class="rl" data-roll="dmg" data-ex="${ex.replace(/\s/g,'').replace('W','d')}" data-ty="${esc(ty)}" title="Tirar daño">${ex}</button>)${tail||''}`;});
  // dados sueltos (fichas de jugador y conjuros): «1d8 + 4 de daño cortante», «8d6 de daño de fuego»
  h=h.replace(/(?<![\w"(=>+-])(\d+[dW]\d+(?:\s?[+-]\s?\d+)?)(?![\w"<])((?:\s+de daño)?(?:\s+de)?\s+(ácido|contundente|frío|fuego|fuerza|relámpago|necrótico|perforante|veneno|psíquico|radiante|cortante|trueno)|\s+dégâts\s+(?:de |d’)?(perforants|tranchants|contondants|feu|poison|nécrotiques|force|radiants|acide|froid|psychiques|foudre|tonnerre)|\s+(\p{L}+schaden|\p{L}+ Schaden)|\s+danni\s+(?:da |del )?(perforanti|taglienti|contundenti|fuoco|veleno|necrotici|forza|radiosi|acido|freddo|psichici|fulmine|tuono))?/gu,
    (all,ex,tail,ty,tyfr,tyde,tyit)=>`<button type="button" class="rl" data-roll="dmg" data-ex="${ex.replace(/\s/g,'').replace('W','d')}" data-ty="${ty||tyfr||tyde||tyit||''}" title="Tirar">${ex}</button>${tail||''}`);
  h=h.replace(/\b(DC|CD|DD|SG)[ -](\d+)/g,(_,l,n)=>`<span class="dc">${l==='DD'||l==='SG'?l:'CD'} ${n}</span>`);
  return h;
}
// Texto con formato propio (fichas de jugador, conjuros y módulos): se escapa y admite **negrita**, *cursiva* y listas
function rich(desc){
  let h=diceify(esc(desc));
  h=h.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\*(.+?)\*/g,'<i>$1</i>');
  // tablas «| a | b |»; si la segunda línea es «| --- | --- |», la primera es la cabecera
  h=h.replace(/(^|\n)((?:[ \t]*\|.*\|[ \t]*(?:\n|$))+)/g,(m,pre,blk)=>{
    const L=blk.trim().split('\n').map(l=>l.trim().slice(1,-1).split('|').map(c=>c.trim()));let head=null;
    if(L[1]&&L[1].every(c=>/^:?-{3,}:?$/.test(c))){head=L[0];L.splice(0,2);}
    return `${pre}<table class="cmtab${head&&head.length>=4?' cmcards':''}">${head?`<thead><tr>${head.map(c=>`<th>${c}</th>`).join('')}</tr></thead>`:''}<tbody>${L.map(r=>`<tr>${r.map((c,i)=>`<td${head&&head[i]?` data-l="${String(head[i]).replace(/<[^>]*>/g,'').replace(/"/g,'&quot;')}"`:''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>\n`;});
  // listas en conjuros
  h=h.split(/\n/).map(l=>/^- /.test(l)?`<li>${l.slice(2)}</li>`:l).join('\n').replace(/(<li>.*<\/li>\n?)+/g,m=>`<ul>${m}</ul>`).replace(/\n\n/g,'<br>').replace(/\n/g,' ');
  return h;
}
function rollList(s){return esc(s).replace(/−/g,'-').replace(/([^,;]+?)\s([+-]\d+)(?=\s*[,;]|\s*$)/g,(_,n,v)=>`${n} <button type="button" class="rl" data-roll="chk" data-mod="${+v}" data-lbl="${n.trim()}" title="Tirar ${n.trim()}">${v}</button>`);}
/* Criatura censurada (crCensurada: el jugador): la cabecera de siempre (imagen, token, nombre, tipo y tamaño), un sello «Contenido censurado»
   en lugar de la ficha y la fuente. Sin CA, PG, VD, características, rasgos ni acciones, ni botones para añadirla al combate */
function crCensuraHTML(m){
  if(!m)return '';
  const sub=[tr(TYPE,m.ty||''),tr(SIZE,m.sz||'').toLowerCase()].filter(Boolean).join(' '),fu=[m.src,m.pg?'p. '+m.pg:''].filter(Boolean).join(', ');
  return `<div class="sb sbcensura" data-who="${esc(m.n)}">${m.img?`<img class="crart" src="${m.img}" alt="">`:''}<div class="sbcen-cab">${m.tok?`<img class="tokimg" src="${m.tok}" alt="">`:''}<div><h3>${esc(m.n)}</h3>${sub?`<div class="sub">${esc(sub)}</div>`:''}</div></div>`
    +`<div class="sbcen-sello" role="note"><span class="sbcen-t">Contenido censurado</span><p>Solo el máster puede ver las estadísticas de esta criatura.</p></div>${fu?`<p class="sbcen-fu">Fuente: ${esc(fu)}</p>`:''}</div>`;
}
function sbHTML(m,c,{compact=false}={}){
  if(!m)return '';
  const who=c?c.name:m.n, cid=c?c.id:'';
  if(safe())return `<div class="sb sbsafe" data-who="${esc(who)}">${m.img?`<img class="crart" src="${m.img}" alt="">`:''}<div style="display:flex;gap:10px;align-items:center">${m.tok?`<img class="tokimg" src="${m.tok}" alt="">`:''}<div><h3>${esc(m.n)}</h3><div class="sub">${esc(tr(TYPE,m.ty||''))} ${esc(tr(SIZE,m.sz||'').toLowerCase())}</div></div></div><p class="sbnote">Modo seguro: PG, CA, características y acciones ocultos.</p></div>`;
  const ab=(m.ab||[10,10,10,10,10,10]).map((s,i)=>{const mo=mod(s),sv=m.sv?m.sv[i]:mo;
    return `<div><b>${AB[i]}</b>${s}<br><button type="button" data-roll="chk" data-mod="${mo}" data-lbl="prueba de ${AB[i]}" title="Prueba">${sgn(mo)}</button> <button type="button" data-roll="chk" data-mod="${sv}" data-lbl="salvación de ${AB[i]}" title="Salvación">${sgn(sv)}</button></div>`;}).join('');
  const line=(l,v)=>v||v===0?`<div class="ln" data-l="${l}"><b>${l}</b> ${esc(v)}</div>`:'';
  const tagHTML=(a)=>{
    const tag=a[2];if(!tag)return '';
    if(!c)return `<span class="tag">${esc(tag.replace('Recharge','Recarga').replace('/Day','/día'))}</span>`;
    const pd=tag.match(/(\d+)\/(?:Day|día)/i);
    if(pd){const max=+pd[1],used=c.uses[a[0]]||0;return ` <span class="pips" title="Usos al día">${Array.from({length:max},(_,i)=>`<button type="button" class="pip u ${i<used?'on':''}" data-act="use" data-a="${esc(a[0])}" data-v="${i+1}" aria-label="Uso ${i+1}"></button>`).join('')}</span>`;}
    return `<button type="button" class="tag ${c.used[a[0]]?'used':''}" data-act="recharge" data-a="${esc(a[0])}" title="${c.used[a[0]]?'Gastada: pulsa para recargar a mano':'Pulsa al usarla'}">${esc(tag.replace('Recharge','Recarga'))}</button>`;};
  const sec=(k,l)=>{const arr=m[k];if(!arr||!arr.length)return '';
    let head=l;
    if(k==='l'&&c){const mx=laMax(m);head+=` <span class="pips" title="Acciones legendarias restantes">${Array.from({length:mx},(_,i)=>`<button type="button" class="pip u ${i<c.la?'on':''}" data-act="la" data-v="${i+1}" aria-label="Acción legendaria ${i+1}"></button>`).join('')}</span>`;}
    if(k==='t'&&c&&lrMax(m)){const mx=lrMax(m);head+=` <span style="font-family:var(--f-body);font-size:12px;color:var(--muted)">Resist. legendaria <span class="pips">${Array.from({length:mx},(_,i)=>`<button type="button" class="pip u ${i<c.lr?'on':''}" data-act="lr" data-v="${i+1}" aria-label="Resistencia legendaria ${i+1}"></button>`).join('')}</span></span>`;}
    return `<h4><span>${head}</span></h4>`+arr.map(a=>`<p class="act" data-n="${esc(a[0])}"><b>${esc(a[0])}.</b>${tagHTML(a)} ${rich(vars(a[1],m))}</p>`).join('');};
  return `<div class="sb" data-who="${esc(who)}" data-cid="${cid}">
    ${pendBar('criaturas',m)}${m.img?`<img class="crart" src="${m.img}" alt="">`:''}
    <div class="inline" style="justify-content:space-between;align-items:flex-start"><div style="min-width:0;display:flex;gap:10px;align-items:center">${m.tok?`<img class="tokimg" src="${m.tok}" alt="">`:''}<div><h3>${esc(m.n)}</h3>
    <div class="sub">${m.tyl?esc(m.tyl):`${LANG!=='es'?`${esc(tr(SIZE,m.sz||''))} ${esc(tr(TYPE,m.ty||''))}`:`${esc(tr(TYPE,m.ty||''))} ${esc(tr(SIZE,m.sz||'').toLowerCase())}`}${m.al?', '+esc(m.al):''}`}</div></div></div>
    <span class="advsel" role="group" aria-label="Ventaja">${['Desv.','Normal','Vent.'].map((l,i)=>`<button type="button" data-act="adv" data-v="${i-1}" class="${state.adv===i-1?'on':''}">${l}</button>`).join('')}</span></div>
    <hr>
    <div class="sbtira">${line('CA',m.ac)}${m.hp!=null?`<div class="ln" data-l="PG"><b>PG</b> ${m.hp}${m.hd?` (<button type="button" class="rl" data-roll="hp" data-ex="${esc(m.hd)}" title="${c?'Tirar los PG de esta criatura':'Tirar PG'}">${esc(m.hd)}</button>)`:''}${c&&c.maxHp!==m.hp?` · <span class="dc">esta criatura: ${c.maxHp}</span>`:''}</div>`:''}${line('Velocidad',m.sp)}
    <div class="ln" data-l="Iniciativa"><b>Iniciativa</b> <button type="button" class="rl" data-roll="chk" data-mod="${m.in??0}" data-lbl="iniciativa" title="${c?'Tirar y fijar la iniciativa de esta criatura':'Tirar iniciativa'}">${sgn(m.in??0)}</button>${c&&c.init!=null?` · <span class="dc">${T('actual:')} ${c.init}</span>`:''}</div>${!c&&crSrc(m)?sbFuente(m):''}</div>
    <div class="abil">${ab}</div>
    <hr>
    ${m.sk?`<div class="ln"><b>Habilidades</b> ${rollList(m.sk)}</div>`:''}${line('Vulnerabilidades',m.vu)}${line('Resistencias',m.re)}${line('Inmunidades',m.im)}
    ${line('Equipo',m.eq)}${line('Sentidos',[m.se,m.pp!=null?`${T('Percepción pasiva')} ${m.pp}`:''].filter(Boolean).join('; '))}${line('Idiomas',m.la)}
    ${line('VD',m.cr!=null?`${m.cr}${m.xp?` (${m.xp.toLocaleString('es')} PX)`:''}`:'')}
    ${SECS.map(([k,l])=>sec(k,l)).join('')}
    ${m.spc?spellsHTML(m,c):''}
    ${m.inv?.length?invHTML(m):''}
    ${compact?'':'<p class="sbnote">En cada característica: prueba y salvación. Los botones rojos tiran el ataque o el daño.</p>'}
  </div>`.replace(/data-roll="(?:chk|hit)"/g,x=>m.pen<0?x+' data-pen="'+m.pen+'"':x);   // m.pen: cansancio de un personaje (pjStatM, pjProy); se resta al tirar, no en los valores mostrados
}
/* «Visión y sentidos» para editar el campo «vis» (metros; ver visNorm en ficha-core.js): el mismo en la hoja del personaje, en sus monturas y en los editores de criaturas y de tarjetas del grupo.
   Un hueco vacío es lo automático (auto = {osc,ciega,verd,de:{campo: de dónde sale}}) y su nota dice cuánto; si se escribe algo, la nota pasa a «A mano» con el botón que lo vacía (lo decide el
   CSS con :placeholder-shown, así que siempre hay placeholder). atr(campo) → atributos del control donde cada cambio se guarda solo (la hoja); en un formulario se recoge con visLee. */
const VIS_UI=[['osc','Visión en la oscuridad'],['ciega','Visión ciega'],['verd','Visión verdadera'],['alc','Alcance máximo de su vista','Sin tope'],['ang','Ángulo de visión','El que tenga el mapa']];
const visAutoTxt=(auto,k)=>{const de=auto.de&&auto.de[k];return de?T('De')+' '+de+': '+String(auto[k]).replace('.',',')+' m':T('No tiene');};
function visCamposHTML(vis,auto,atr){
  vis=vis||{};auto=auto||{};
  return '<div class="viscs">'+VIS_UI.map(([k,n,aut])=>'<div class="visc"><label>'+esc(T(n))+'<span class="visn"><input type="number" step="any" min="'+(k==='ang'?30:0)+'" max="'+(k==='ang'?360:1500)+'" data-vis="'+k+'" '+(atr?atr(k):'')
      +' value="'+(vis[k]??'')+'" placeholder="'+(aut?'—':auto[k]||0)+'"> '+(k==='ang'?'°':'m')+'</span></label>'
      +'<small class="visaut" data-visaut="'+k+'">'+esc(aut?T(aut):visAutoTxt(auto,k))+'</small>'
      +'<small class="vismano">'+esc(T('Puesto a mano'))+' <button type="button" class="btn sm ghost" data-visauto aria-label="'+esc(T('Volver a lo automático')+': '+T(n))+'">'+esc(T('Volver a lo automático'))+'</button></small></div>').join('')
    +'<div class="visc"><label>'+esc(T('Luz que lleva al salir al mapa'))+'<select data-vis="luz" '+(atr?atr('luz'):'')+'><option value="">'+esc(T('Ninguna'))+'</option>'
      +(window.Plano?Plano.FUENTES:[]).filter(x=>x.id!=='propia'||vis.luz==='propia').map(x=>'<option value="'+esc(x.id)+'"'+(x.id===vis.luz?' selected':'')+'>'+esc(T(x.n))+'</option>').join('')+'</select></label></div></div>';
}
/* Lo automático de una criatura: lo que digan sus textos («Sentidos» y atributos). Sentidos (js/combate/sentidos-core.js) es quien sabe leerlos. */
function visAutoDe(...textos){const a=window.Sentidos?Sentidos.deTexto(textos.filter(Boolean).join(' ; ')):{},de={};for(const k of ['osc','ciega','verd'])if(a[k])de[k]=T('sus «Sentidos»');return {...a,de};}
/* Lo escrito en los campos (vis saneado, o null si todo es automático) y, en un formulario, poner al día lo automático al cambiar el texto */
const visLee=caja=>Ficha.visNorm(Object.fromEntries([...caja.querySelectorAll('[data-vis]')].map(i=>[i.dataset.vis,i.value])));
function visPinta(caja,auto){for(const k of ['osc','ciega','verd']){caja.querySelector('[data-vis="'+k+'"]').placeholder=auto[k]||0;caja.querySelector('[data-visaut="'+k+'"]').textContent=visAutoTxt(auto,k);}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-visauto]');if(!b)return;
  const i=b.closest('.visc').querySelector('input');i.value='';i.focus();i.dispatchEvent(new Event('change',{bubbles:true}));});   // en la hoja, el cambio lo guarda su manejador de siempre (data-pjf, data-pjmf); el foco, antes, para que lo conserve al repintar
/* Cansancio de la ficha en un botón de d20: ' data-pen="-4"' (o '' sin cansancio). La tirada (pjTirar, doRoll) lo resta al final y lo enseña en el desglose; nunca en el daño. */
function penAttr(f){const p=f?Ficha.penTir(f)||0:0;return p<0?' data-pen="'+p+'"':'';}
/* Ventaja de las tiradas de d20 de la hoja: un selector propio (Desv. / Normal / Vent., data-act="pjadv"), uno por hoja en .pjvida (a la vista en todas las pestañas,
   también con el Grimorio). PJ_ADV[id de ficha] = −1/0/1, solo en memoria: no se guarda ni se sincroniza, dura entre tiradas hasta que se cambia y vuelve a Normal al recargar.
   Las tiradas del combate (tarjetas .sb) siguen con state.adv. Cada botón de d20 de la hoja lleva data-clave (claveAttr) con lo que es: «prueba:fue», «prueba:atletismo prueba:fue»
   (una prueba de Atletismo es de Fuerza), «salv:fue», «iniciativa», «ataque:fue ataque», «ataque» (conjuros), «salv:muerte». Una ventaja de clase (Ficha.derivados: pasiva o de un
   estado activo como la Furia) casa si su «en» es la clave o su prefijo («ataque» casa con «ataque:fue»). La clase solo da ventaja; con ventaja y desventaja se cancelan (5e). */
const PJ_ADV={};
const claveAttr=k=>k?' data-clave="'+esc(k)+'"':'';
/* {elige:'max'|'min'|'', notas:[origen para el desglose]}; soloClase: sin el selector (salvación contra muerte, que se hace en su página) */
function pjVentaja(f,claves,soloClase){
  const ks=String(claves||'').split(/\s+/).filter(Boolean),src=[];
  if(f&&ks.length){let d=null;try{d=Ficha.derivados(f,pjDatosClase());}catch{}
    for(const x of d?d.ventaja:[])if(ks.some(k=>k===x.en||k.startsWith(x.en+':'))){const o=x.o.split(' · ')[1]||x.o;if(!src.includes(o))src.push(o);}}
  const sel=soloClase||!f?0:(PJ_ADV[f.id]|0),ve=sel===1||src.length>0,de=sel===-1;
  if(ve&&de)return {elige:'',notas:[T('Ventaja y desventaja se cancelan')+' ('+src.join(', ')+')']};
  if(ve)return {elige:'max',notas:[T('Ventaja')+' ('+(sel===1?[T('elegida')]:[]).concat(src).join(', ')+')']};
  if(de)return {elige:'min',notas:[T('Desventaja')+' ('+T('elegida')+')']};
  return {elige:'',notas:[]};
}
/* el selector y, si un estado activo (Furia) da ventaja, un chip con su origen («Ventaja: Furia», con lo que cubre en el title) */
function pjAdvHTML(f){
  const v=PJ_ADV[f.id]|0,por=new Map();
  try{for(const x of Ficha.derivados(f,pjDatosClase()).ventaja){if(!x.estado)continue;const o=x.o.split(' · ')[1]||x.o;if(!por.has(o))por.set(o,[]);por.get(o).push(EF_EN[x.en]||x.en);}}catch{}
  return '<div class="pjadv"><span class="advsel" role="group" aria-label="'+esc(T('Ventaja de las tiradas de d20'))+'">'
    +['Desv.','Normal','Vent.'].map((l,i)=>'<button type="button" data-act="pjadv" data-v="'+(i-1)+'" class="'+(v===i-1?'on':'')+'" aria-pressed="'+(v===i-1)+'">'+esc(T(l))+'</button>').join('')+'</span>'
    +[...por].map(([o,L])=>'<span class="pjtag pjadvchip" title="'+esc(T('Ventaja en')+' '+L.join(', '))+'">'+esc(T('Ventaja')+': '+o)+'</span>').join('')+'</div>';
}

export {visCamposHTML,visAutoDe,visLee,visPinta,diceify,rich,rollList,crCensuraHTML,sbHTML,penAttr,PJ_ADV,claveAttr,pjVentaja,pjAdvHTML};
