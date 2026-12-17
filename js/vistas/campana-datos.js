import './paleta-comandos.js';
import {$,esc,uid} from '../servicios/utilidades-iniciales.js';
import {allBest} from '../servicios/bestiario-datos.js';
import {toast} from './combate.js';
import {lsSet} from '../servicios/modulos.js';
import {fold,PRESETS,savePresets} from '../servicios/conjuros-datos.js';
import {curView} from './compendio-rutas.js';
import {_set_epEvHits,_set_epHits,cpRenderList,encSum,epDraft,epEvHits,epGen,epGrupoCfg,epHits,epRenderDet,epTotals} from './campana.js';
import {cpRenderDet,imgComprimir} from './sesion-en-juego.js';
import {sesRender} from '../servicios/sesiones-y-reloj.js';
import {fondoAviso} from '../servicios/descansos-bloqueo-y-aspecto.js';
/* ---------- campaña: sesiones, diario, PNJ, lugares, tiendas, misiones y notas ---------- */
let campDelPend=null;
let cpTab='plan';
let CP=[],cpTipo='sesion',cpSel=null,cpEdit=false,cpQ='',cpLastSel=null,cpTimer=0,cpDirty=false,cpFocus=false;
const CPKEY='camp-notes-v1';
const CPF={
  sesion:[['fecha','Fecha','date'],['estado','Estado','sel']],
  diario:[['fecha','Fecha','date'],['sesion','Sesión','link:sesion']],
  npc:[['rol','Rol o papel','area'],['lugar','Lugar','link:lugar'],['actitud','Actitud hacia los jugadores','act'],['aspecto','Aspecto y voz','area'],['quiere','Qué quiere','area'],['secreto','Secreto (solo máster)','area']],
  lugar:[['clase','Tipo de lugar','text'],['padre','Dentro de','link:lugar']],
  tienda:[['dueno','Dueño','link:npc'],['lugar','Lugar','link:lugar'],['oro','Oro de la tienda para comprar objetos (p. ej. 500 po)','text'],['descuento','Descuento (vacío = sin descuento; p. ej. 10 %)','text'],['mision','Descuento solo si se completa esta misión (opcional)','link:mision']],
  mision:[['estado','Estado','sel'],['encargo','Encargada por','link:npc'],['recompensa','Recompensa','text']],
  puzzle:[['estado','Estado','sel'],['clase','Qué es (puzzle, juego de taberna, combinación, prueba…)','text'],['lugar','Lugar','link:lugar'],['reglas','Reglas o desarrollo (cómo se juega o se resuelve)','area'],['solucion','Solución (solo máster)','area'],['fallo','Si fallan o pierden','area'],['recompensa','Recompensa','text']],
  handout:[['doc','Tipo de documento (carta, cartel, pista…)','text']],
  nota:[]
};
const CPLISTS={puzzle:[['pistas','Pistas (marca las que ya has dado: los jugadores ven solo esas)','Añadir pista']],mision:[['objetivos','Objetivos','Añadir objetivo']],npc:[['eventos','Eventos con los jugadores (marca los ya resueltos)','Añadir evento']]};
const CP_ACT=['Aliado','Amistoso','Neutral','Receloso','Hostil'];
const ESC_TIPOS=[['','Sin tipo'],['exploracion','Exploración'],['social','Social'],['combate','Combate'],['misterio','Misterio'],['descanso','Descanso'],['otra','Otra']];
const cpEscAb=new Set();
const escTipoL=t=>T((ESC_TIPOS.find(x=>x[0]===t)||ESC_TIPOS[0])[1]);
/* La Crónica (tanda 3, lado del máster): tipos de evento (Notas.EV_TIPOS) con su nombre */
const EV_NOMBRES={revelacion:'Revelación',descubrimiento:'Descubrimiento',alianza:'Alianza',traicion:'Traición',muerte:'Muerte',victoria:'Victoria',perdida:'Pérdida',giro:'Giro'};
const evTipoL=t=>EV_NOMBRES[t]?T(EV_NOMBRES[t]):'';
/* Selector de fecha del mundo (calendario de Harptos): día, mes o fiesta y año. Lo usan el evento (fecha, fin) y la sesión (fm, fmFin).
   El <select> lleva los meses y las fiestas en el orden del calendario (valor «m5» o «f:midsummer»); con una fiesta, el día no cuenta.
   Lo que se escribe se valida con Harptos.fmNorm y solo se guarda una fecha válida (si no, null y el aviso debajo). */
const CPFM={fecha:['Fecha del mundo',false],fin:['Hasta',true],fm:['Al empezar la sesión',true],fmFin:['Al terminar la sesión',true]};
function cpFmCampo(campo,v){
  const [etq,quita]=CPFM[campo]||[campo,true],f=Harptos.fmNorm(v),sel=f?(f.f?'f:'+f.f:'m'+f.m):'';
  const opts=[];Harptos.MESES.forEach((m,i)=>{opts.push(['m'+(i+1),m[1]]);for(const x of Harptos.FIESTAS)if(x.tras===i+1)opts.push(['f:'+x.k,x.n+' ('+T(x.bisiesto?'fiesta, solo en años bisiestos':'fiesta')+')']);});
  return `<fieldset class="cpfm" data-cpfm="${campo}"><legend>${esc(T(etq))}</legend><div class="cpfmrow">
    <label class="f cpfmd">${T('Día')}<input type="number" inputmode="numeric" min="1" max="30" data-cpfmp="d" value="${f&&!f.f?f.d:''}"${f&&f.f?' disabled':''}></label>
    <label class="f cpfmm">${T('Mes o fiesta')}<select data-cpfmp="m"><option value="">—</option>${opts.map(([k,l])=>`<option value="${k}"${k===sel?' selected':''}>${esc(l)}</option>`).join('')}</select></label>
    <label class="f cpfma">${T('Año (DR)')}<input type="number" inputmode="numeric" min="-9999" max="9999" data-cpfmp="a" value="${f?f.a:''}"></label>
    <span class="cpfmbot"><button type="button" class="btn sm" data-act="cpfmreloj" data-campo="${campo}" title="${esc(T('Toma la fecha que marca ahora el reloj de la campaña'))}">${T('Usar reloj')}</button>${quita?`<button type="button" class="btn sm ghost" data-act="cpfmquita" data-campo="${campo}">${T('Quitar')}</button>`:''}</span></div>
    <p class="cpfmtx noi18n">${esc(f?Harptos.fmTexto(f):T('Sin fecha'))}</p><p class="cpfmerr" role="alert"${f||!v?' hidden':''}>${f||!v?'':esc(T('Fecha no válida'))}</p></fieldset>`;
}
/* lee un selector: {vacio} si no hay nada escrito; si no, la fecha tal cual ({a,m,d} o {a,f}) y el motivo si no vale */
function cpFmLee(fs){
  const g=k=>{const n=fs.querySelector('[data-cpfmp="'+k+'"]');return n?String(n.value).trim():'';},a=g('a'),m=g('m'),d=g('d');
  if(!a&&!m&&!d)return {vacio:true,v:null,error:''};
  const fi=m.startsWith('f:')?m.slice(2):'',raw=fi?{a,f:fi}:{a,m:m.slice(1),d},v=Harptos.fmNorm(raw);
  if(v)return {vacio:false,v,error:''};
  const an=/^-?\d+$/.test(a)?+a:NaN;
  const error=!Number.isInteger(an)||an<-9999||an>9999?'Falta el año (de -9999 a 9999).':!m?'Elige el mes o la fiesta.'
    :fi?(Harptos.FIESTAS.some(x=>x.k===fi&&x.bisiesto)?'El Escudo-encuentro solo cae en años bisiestos (divisibles entre 4).':'Esa fiesta no existe.'):'El día va de 1 a 30.';
  return {vacio:false,v:null,error:T(error)};
}
function cpEscEncs(it,e,n){
  const ids=e.enc||[],libres=PRESETS.filter(p=>!ids.includes(p.id));
  return `<div class="escenc"><h5>${T('Encuentros')}</h5>${ids.map((id,j)=>{const p=PRESETS.find(x=>x.id===id);
    return `<div class="cprow cpenc"><span class="cpencn">${p?`<b>${esc(p.n)}</b><small>${esc(encSum(p))}</small>`:`<i>${T('Encuentro borrado')}</i>`}</span>${p?`<button type="button" class="btn sm primary" data-act="cpencload" data-id="${esc(id)}">${T('Cargar en el combate')}</button>`:''}<button type="button" class="btn sm ghost" data-act="cpescencrm" data-i="${n}" data-j="${j}" aria-label="${esc(T('Quitar'))}">✕</button></div>`;}).join('')}
    ${libres.length?`<select data-cpescenc="${n}" aria-label="${esc(T('Añadir encuentro…'))}"><option value="">${T('Añadir encuentro…')}</option>${libres.map(p=>`<option value="${esc(p.id)}">${esc(p.n)}</option>`).join('')}</select>`:(ids.length?'':`<p class="hint">${T('Aún no hay encuentros guardados. Guárdalos desde Combate.')}</p>`)}</div>`;
}
/* Escena de un combate terminado (js/vistas/combate-cronica.js): solo para el máster. Lleva su resumen y el registro del combate para editarlos; no tiene nada para los jugadores */
function cpEscCombate(e,n,it,total){
  const k=f=>`data-cpesc="${n}:${f}"`,ab=cpEscAb.has(it.id+':'+n);
  return `<details class="esc esc-cb${e.ok?' hecha':''}" data-n="${n}" data-t="combate"${ab?' open':''}><summary><span class="escn" aria-hidden="true">${n+1}</span><input type="checkbox" ${k('ok')}${e.ok?' checked':''} aria-label="${esc(T('Hecho'))}"><input type="text" class="esct" ${k('t')} value="${esc(e.t)}" placeholder="${esc(T('Título de la escena'))}" aria-label="${esc(T('Título de la escena'))}"><span class="esctipo">${esc(T('Combate'))}</span><span class="esctipo escpriv">${esc(T('Solo máster'))}</span><span class="escpub" hidden></span></summary>
    <div class="escbody"><p class="hint">${T('Guardado al terminar el combate. Solo lo ves tú: los jugadores no lo ven ni se publica.')}</p>
      <label class="f">${T('Resumen del combate')}<textarea rows="7" ${k('cbr')}>${esc(e.cbr||'')}</textarea></label>
      <label class="f">${T('Registro del combate')} <small>${T('(comprimido: puedes editarlo y usarlo para escribir la crónica; el registro original sigue en la página «Registro» del combate)')}</small><textarea class="escreg" rows="14" ${k('reg')} spellcheck="false">${esc(e.reg||'')}</textarea></label>
      <div class="escact"><button type="button" class="btn sm ghost" data-act="cpescmv" data-i="${n}" data-d="-1" aria-label="${esc(T('Subir'))}"${n?'':' disabled'}>↑</button><button type="button" class="btn sm ghost" data-act="cpescmv" data-i="${n}" data-d="1" aria-label="${esc(T('Bajar'))}"${n<total-1?'':' disabled'}>↓</button>
        <button type="button" class="btn sm ghost" data-act="cprm" data-f="escenas" data-i="${n}" aria-label="${esc(T('Quitar'))}">✕</button></div></div></details>`;
}
function cpEscenas(it){
  if(PRESETS.some(p=>!p.id)){PRESETS.forEach(p=>{p.id=p.id||uid();});savePresets();}
  const rows=it.campos.escenas||[];
  return `<div class="cpck cpesc" data-f="escenas"><h4>${T('Escenas')}</h4><p class="hint">${T('Cada escena es un capítulo de la sesión: su plan es solo tuyo y su resumen puede verlo el jugador.')}</p>${rows.map((e,n)=>{
    if(e.cb)return cpEscCombate(e,n,it,rows.length);
    const k=f=>`data-cpesc="${n}:${f}"`,ab=cpEscAb.has(it.id+':'+n)||(!e.t&&!e.d&&!e.r);
    return `<details class="esc${e.ok?' hecha':''}" data-n="${n}" data-t="${esc(e.tipo||'')}"${ab?' open':''}><summary><span class="escn" aria-hidden="true">${n+1}</span><input type="checkbox" ${k('ok')}${e.ok?' checked':''} aria-label="${esc(T('Hecho'))}"><input type="text" class="esct" ${k('t')} value="${esc(e.t)}" placeholder="${esc(T('Título de la escena'))}" aria-label="${esc(T('Título de la escena'))}"><span class="esctipo"${e.tipo?'':' hidden'}>${esc(escTipoL(e.tipo))}</span><span class="escpub"${e.pub?'':' hidden'}>${T('Visible')}</span></summary>
      <div class="escbody"><div class="escgrid">
        <label class="f">${T('Tipo')}<select ${k('tipo')}>${ESC_TIPOS.map(([v,l])=>`<option value="${v}"${v===(e.tipo||'')?' selected':''}>${esc(T(l))}</option>`).join('')}</select></label>
        <label class="f">${T('Lugar')}<input type="text" list="cp-dl-lugar" ${k('lugar')} value="${esc(e.lugar||'')}"></label>
        <label class="f">${T('PNJ')}<input type="text" list="cp-dl-npc" ${k('pnj')} value="${esc(e.pnj||'')}"></label></div>
        <label class="f">${T('Texto para los jugadores')} <small>${T('(lo cuentas tú; no se publica)')}</small><textarea rows="3" ${k('l')} placeholder="${esc(T('Lo que les lees o les cuentas al empezar la escena…'))}">${esc(e.l||'')}</textarea></label>
        <label class="f">${T('Plan de la escena')} <small>${T('(solo máster)')}</small><textarea rows="4" ${k('d')} placeholder="${esc(T('Qué ocurre, qué se descubre, cómo se resuelve…'))}">${esc(e.d||'')}</textarea></label>
        <label class="f">${T('Resumen para los jugadores')}<textarea rows="2" ${k('r')} placeholder="${esc(T('Lo que saben o han vivido los jugadores en esta escena'))}">${esc(e.r||'')}</textarea></label>
        ${cpEscEncs(it,e,n)}
        <div class="escact"><label class="chk"><input type="checkbox" ${k('pub')}${e.pub?' checked':''}> ${T('Mostrar el resumen a los jugadores')}</label>
          <button type="button" class="btn sm" data-act="cpescev" data-i="${n}" title="${esc(T('Un hito de la Crónica con la fecha del mundo de la sesión, enlazado a esta escena. Nace privado.'))}">${e.t&&CP.some(x=>x.tipo==='evento'&&x.campos.sesion===it.id&&x.campos.escena===e.t)?T('Editar evento'):T('Marcar como evento')}</button>
          <button type="button" class="btn sm ghost" data-act="cpescmv" data-i="${n}" data-d="-1" aria-label="${esc(T('Subir'))}"${n?'':' disabled'}>↑</button><button type="button" class="btn sm ghost" data-act="cpescmv" data-i="${n}" data-d="1" aria-label="${esc(T('Bajar'))}"${n<rows.length-1?'':' disabled'}>↓</button>
          <button type="button" class="btn sm ghost" data-act="cprm" data-f="escenas" data-i="${n}" aria-label="${esc(T('Quitar'))}">✕</button></div></div></details>`;}).join('')}<button type="button" class="btn sm" data-act="cpadd" data-f="escenas">+ ${T('Añadir escena')}</button></div>`;
}
function cpHandout(it){
  const S=!!window.__AppShell,hay=it.img||it.texto;
  return `<div class="cpck cpho" data-f="handout"><h4>${T('Documento')}</h4>${it.img?`<button type="button" class="hoimg" data-act="cpzoom" aria-label="${esc(T('Ver a pantalla completa'))}"><img src="${it.img}" alt="${esc(cpName(it))}"></button>`
    :`<p class="hint">${T('Sube una imagen del documento (una carta, un mapa del tesoro, un cartel de «se busca», una ilustración) o escribe su texto abajo y muéstralo como carta.')}</p>`}
    <div class="cpimgbox"><label class="btn sm">${it.img?T('Cambiar imagen'):T('Añadir imagen')}<input type="file" accept="image/*" id="cp-img" hidden></label>${it.img?`<button type="button" class="btn sm ghost" data-act="cpimgrm">${T('Quitar imagen')}</button><button type="button" class="btn sm" data-act="cpzoom">${T('Ver a pantalla completa')}</button>`:''}
    ${S&&hay?`<button type="button" class="btn sm primary" data-act="cpmesa">${T('Mostrar en la mesa')}</button><button type="button" class="btn sm ghost" data-act="cpmesaclear">${T('Limpiar la mesa')}</button>`:''}</div>
  </div>`;
}
/* Un documento sin imagen se puede enseñar como carta: el texto sobre pergamino. */
function cpCartaImg(it){
  const W=1100,H=1500,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  const gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,'#f1e4c3');gr.addColorStop(1,'#e2cfa0');g.fillStyle=gr;g.fillRect(0,0,W,H);
  g.strokeStyle='#8a6d3b';g.lineWidth=6;g.strokeRect(36,36,W-72,H-72);g.fillStyle='#3b2a14';g.textBaseline='top';
  const wrap=(t,font,mw)=>{g.font=font;const out=[];for(const par of String(t).split('\n')){let l='';for(const w of par.split(/\s+/)){const q=l?l+' '+w:w;if(g.measureText(q).width>mw&&l){out.push(l);l=w;}else l=q;}out.push(l);}return out;};
  let y=100;g.font='700 64px Georgia,serif';
  for(const l of wrap(it.nombre||'','700 64px Georgia,serif',W-200)){g.font='700 64px Georgia,serif';g.fillText(l,100,y);y+=78;}
  y+=24;g.fillRect(100,y,W-200,3);y+=40;
  for(const l of wrap(it.texto.replace(/[#*_>`]/g,''),'44px Georgia,serif',W-200)){if(y>H-120)break;g.font='44px Georgia,serif';g.fillText(l,100,y);y+=62;}
  return cv.toDataURL('image/jpeg',.9);
}
function cpZoomCierra(){const z=$('#cpzoom');if(z){z.hidden=true;z.textContent='';}if(cpZ){try{cpZ.focus();}catch{}cpZ=null;}}
function cpZoom(it){
  let z=$('#cpzoom');
  if(!z){z=document.createElement('dialog');z.id='cpzoom';z.className='cpzoom';z.setAttribute('aria-label',T('Documento a pantalla completa'));z.hidden=true;z.tabIndex=-1;Capa.une(z);
    z.addEventListener('click',cpZoomCierra);z.addEventListener('keydown',e=>{if(e.key==='Escape')cpZoomCierra();});document.body.append(z);}
  z.textContent='';const im=new Image();im.src=it.img;im.alt=cpName(it);z.append(im);
  const p=document.createElement('p');p.textContent=cpName(it);z.append(p);
  const b=document.createElement('button');b.type='button';b.className='btn';b.textContent='✕';b.setAttribute('aria-label',T('Cerrar'));z.append(b);
  cpZ=document.activeElement;z.hidden=false;z.focus();
}
function cpMapa(it){
  const dentro=Notas.lugaresDentro(CP,it),pins=it.campos.pines||[];
  const mapa=it.mapa?`<div class="cpmap${cpPinArm?' arm':''}" id="cp-map"><img src="${it.mapa}" alt="${esc(T('Mapa'))}: ${esc(cpName(it))}">${pins.map((q,n)=>`<button type="button" class="pin" data-pin="${n}" style="left:${q.x}%;top:${q.y}%"><span>${esc(q.l)}</span></button>`).join('')}</div>`:'';
  return `<div class="cpck cpmapbox" data-f="mapa"><h4>${T('Mapa y lugares')}</h4>
    ${it.mapa?`<label class="cpacomp"><input type="checkbox" data-cpf="campos.combate"${it.campos.combate?' checked':''}> ${T('Apto como mapa de combate (se ofrece en la pantalla de la mesa)')}</label>`:''}
    ${it.mapa?`<div class="cplink bfilters"><input type="text" id="cp-pinl" list="cp-dl-lugar" placeholder="${esc(T('Lugar de este mapa (existente o nuevo)'))}" aria-label="${esc(T('Lugar de este mapa (existente o nuevo)'))}"><button type="button" class="btn" data-act="cppinarm">${cpPinArm?T('Pulsa en el mapa…'):T('Colocar en el mapa')}</button></div>`:`<p class="hint">${T('Añade el mapa de este lugar (una región, una ciudad, una mazmorra) y marca en él los lugares que contiene.')}</p>`}
    ${mapa}
    <div class="cpimgbox"><label class="btn sm">${it.mapa?T('Cambiar mapa'):T('Añadir mapa')}<input type="file" accept="image/*" id="cp-mapimg" hidden></label>${it.mapa?`<button type="button" class="btn sm ghost" data-act="cpmaprm">${T('Quitar mapa')}</button>`:''}</div>
    ${pins.length?`<div class="cppins">${pins.map((q,n)=>`<span class="chip">${esc(q.l)} <button type="button" class="btn sm ghost" data-act="cppinrm" data-i="${n}" aria-label="${esc(T('Quitar'))}">✕</button></span>`).join('')}</div>`:''}
    ${dentro.length?`<div class="cpdentro"><h5>${T('Lugares dentro')}</h5><ul>${dentro.map(d=>`<li><a class="wl" href="${esc(Notas.href(d))}">${esc(cpName(d))}</a>${d.campos.clase?` <small>${esc(d.campos.clase)}</small>`:''}</li>`).join('')}</ul></div>`:''}</div>`;
}
let cpPinArm='';
function cpMapImage(file,it){
  if(!file||!/^image\/(png|jpeg|webp|gif|bmp)$/.test(file.type))return toast('Elige una imagen PNG, JPG o WebP');
  const u=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{
    URL.revokeObjectURL(u);
    const d=imgComprimir(im,2048,880000);
    if(!d)return toast('La imagen es demasiado grande');
    it.mapa=d;it.editado=Date.now();cpDirty=true;cpFlush();cpRenderDet();
  };
  im.onerror=()=>{URL.revokeObjectURL(u);toast('No se pudo leer la imagen');};
  im.src=u;
}
function cpMigas(it){
  const r=Notas.ruta(CP,it);
  return r.length?`<nav class="cpmigas" aria-label="${esc(T('Dentro de'))}">${r.map(x=>`<a class="wl" href="${esc(Notas.href(x))}">${esc(cpName(x))}</a>`).join(' <span aria-hidden="true">›</span> ')} <span aria-hidden="true">›</span></nav>`:'';
}
const PUBF={npc:['vercron','Mostrar en La Crónica (foto, nombre, estado y si acompaña)'],lugar:['vermapa','Mostrar el mapa y sus chinchetas'],tienda:['verinv','Mostrar el inventario y los precios'],mision:['verobj','Mostrar el estado y los objetivos'],puzzle:['jugable','Dejar que prueben una respuesta desde su dispositivo']};
function cpPubBloque(it){
  if(!(it.tipo in PUBF))return '';
  /* Con la ficha compartida («Jugadores» o «Enlace») el bloque se ve igual, para que el máster lo prepare, pero avisa de que ahora la ficha
     viaja entera y no se publica nada de aquí (scPub solo publica las de «Solo yo»); «Pasar a «Solo yo»» (cpsoloyo, en acciones.js) lo arregla */
  const f=PUBF[it.tipo],todo=it.visibilidad!=='dm',cron=it.tipo==='npc'||it.tipo==='mision';
  return `<div class="cppubbox"><h4>${T('Lo que ven los jugadores')}</h4>${todo?`<div class="cppubaviso" role="note"><p class="hint">Ahora los jugadores ven esta ficha entera. Para que solo vean lo de aquí${cron?' (y La Crónica)':''}, pásala a «Solo yo».</p><button type="button" class="btn sm primary" data-act="cpsoloyo">Pasar a «Solo yo»</button></div>`:''}
    <label class="f">${T('Descripción para los jugadores')}<textarea rows="3" data-cpf="campos.publico" placeholder="Admite Markdown: **negrita**, *cursiva*, listas con -" aria-describedby="cppub-md">${esc(it.campos.publico||'')}</textarea></label><small class="hint" id="cppub-md">Admite Markdown (**negrita**, *cursiva*, listas con «-», títulos con «#»).${cron?' Así se lee también en La Crónica.':''}</small>${f?`<label class="chk"><input type="checkbox" data-cpf="campos.${f[0]}"${it.campos[f[0]]?' checked':''}> ${T(f[1])}</label>`:''}<small>${todo?'Esto solo se publica cuando la ficha está en «Solo yo».':T('Con «Solo yo», los jugadores ven únicamente esto; el resto de la ficha es solo tuyo.')}</small></div>`;
}
function cpPubVista(it){
  const e=it.campos.escenas||[],c=it.campos;
  const mapa=it.mapa?`<div class="cpmap" id="cp-map"><img src="${it.mapa}" alt="${esc(T('Mapa'))}: ${esc(cpName(it))}">${(c.pines||[]).map(q=>`<span class="pin"><span>${esc(q.l)}</span></span>`).join('')}</div>`:'';
  const inv=(c.inventario||[]).length?`${c.oro?`<p class="pcsub">💰 ${esc(T('Oro de la tienda'))}: <span class="noi18n">${esc(c.oro)}</span></p>`:''}${c.descuento?`<p class="pcsub">🏷 ${esc(T('Descuento'))}: <span class="noi18n">${esc(c.descuento)}</span></p>`:''}<table class="cptab"><thead><tr><th>${T('Objeto')}</th><th>${T('Precio')}</th><th>${T('Cant.')}</th></tr></thead><tbody>${c.inventario.map(r=>`<tr><td>${esc(r.n)}</td><td>${esc(r.p)}</td><td>${esc(r.c)}</td></tr>`).join('')}</tbody></table>`:'';
  const pz=it.tipo==='puzzle'?`<p class="pcsub">${esc(T(cpCap(c.estado)))}</p>${(c.pistas||[]).length?`<h4>${T('Pistas')}</h4><ul class="prtck pubobj">${c.pistas.map(p=>`<li>💡 ${esc(p.t)}</li>`).join('')}</ul>`:''}${c.jugable&&c.hash?`<div class="pzbox" data-hash="${esc(c.hash)}" data-sal="${esc(it.id.replace(/^pub_/,''))}"><label>${esc(T('Tu respuesta o combinación'))}<input type="text" id="pz-in" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="text"></label><button type="button" class="btn primary" data-act="pzprobar">${esc(T('Probar'))}</button><p class="pzres" id="pz-res" role="status"></p></div>`:''}`:'';
  const obj=it.tipo==='mision'&&c.verobj?`<p class="pcsub">${esc(T(cpCap(c.estado)))}</p>${(c.objetivos||[]).length?`<ul class="prtck pubobj">${c.objetivos.map(o=>`<li>${o.ok?'☑':'☐'} ${esc(o.t)}</li>`).join('')}</ul>`:''}`:'';
  return `<div class="cphead"><h3 class="cptitle ro">${esc(cpName(it))}</h3></div><p class="pcsub noi18n">${esc(it.tipo==='sesion'?cpMeta(it):T(Notas.SING[it.tipo]))}</p>
    ${it.img?(it.tipo==='handout'?`<button type="button" class="hoimg" data-act="cpzoom" aria-label="${esc(T('Ver a pantalla completa'))}"><img src="${it.img}" alt="${esc(cpName(it))}"></button>`:`<img class="cpimg" src="${it.img}" alt="">`):''}
    ${it.tipo==='sesion'&&c.estado!=='jugada'?`<p class="pcsub">${esc(T(c.estado==='en curso'?'Sesión en curso. El resumen llegará cuando termine.':'Sesión programada. Todavía no hay resumen.'))}</p>`:''}
    ${it.texto?`<div class="cpmd">${Notas.md(it.texto,[],{})}</div>`:''}${mapa}${inv}${obj}${pz}
    ${e.length?`<ol class="pubesc">${e.map(x=>`<li data-t="${esc(x.tipo||'')}"><b>${esc(x.t)}</b>${x.tipo?` <span class="esctipo">${esc(escTipoL(x.tipo))}</span>`:''}${x.lugar?` <span class="pcsub">${esc(x.lugar)}</span>`:''}${x.r?`<p>${esc(x.r)}</p>`:''}</li>`).join('')}</ol>`:''}`;
}
const CPIMG=['npc','lugar','tienda','mision','puzzle'];
let cpZ=null;
function cpLoad(){try{CP=Notas.cargar(Store.get(CPKEY));}catch{CP=[];}cpDirty=false;try{document.dispatchEvent(new CustomEvent('hdm-campana'));}catch{}}   // la campaña (sus notas) se acaba de cargar o cambiar: el tablero repinta sus notas de campaña
/* D6: «+ Nuevo» abre un borrador (cpBorr): la nota no está en CP (ni en la lista, los contadores, lo guardado ni lo que se sube) hasta que
   cambia algo con contenido respecto a como nació (cpFirma: la nota normalizada, sin fechas de edición; las filas vacías no cuentan). Al
   pasar a CP se guarda con su id, sin repintar el detalle. Salir de ella sin cambios (otra nota, otro apartado, otra vista) la descarta. */
let cpBorr=null;
const cpFirma=i=>JSON.stringify(Notas.norm({...i,creado:0,editado:0}));
function cpBorrPersiste(){const b=cpBorr;if(!b||cpFirma(b.it)===b.ini)return false;cpBorr=null;if(!CP.includes(b.it))CP.push(b.it);try{if(curView()==='campana')cpRenderList();}catch{}return true;}
/* D6: una fila añadida y aún vacía (escena, objetivo, pista, evento, objeto) se ve para escribir en ella, pero no se guarda ni se sube */
const cpSinVacias=i=>{const c=i&&i.campos;if(!c)return i;let o=null;const s=v=>String(v==null?'':v).trim();
  for(const k of ['escenas','objetivos','pistas','eventos','inventario','relaciones']){const a=c[k];if(!Array.isArray(a))continue;
    const f=a.filter(k==='inventario'?e=>e&&s(e.n):k==='relaciones'?e=>e&&s(e.con):k==='escenas'?e=>e&&(s(e.t)||e.ok||s(e.d)||s(e.r)||s(e.l)):e=>e&&(s(e.t)||e.ok));
    if(f.length!==a.length){o=o||{...c};o[k]=f;}}
  return o?{...i,campos:o}:i;};
function cpFlush(){clearTimeout(cpTimer);cpBorrPersiste();if(!cpDirty)return;cpDirty=false;try{Store.set(CPKEY,Notas.guardar(CP.map(cpSinVacias)));}catch(e){toast('No se pudo guardar la campaña');}try{sesRender();}catch{}fondoAviso();}   // las sesiones pueden aparecer o desaparecer al editar; la carta del fondo enseña lugares, ruta y misiones
function cpSoon(){cpBorrPersiste();cpDirty=true;clearTimeout(cpTimer);cpTimer=setTimeout(cpFlush,400);}
addEventListener('pagehide',cpFlush);
const cpGet=id=>CP.find(i=>i.id===id)||(cpBorr&&cpBorr.it.id===id?cpBorr.it:null);
const cpName=i=>i.nombre||T('Sin título');
const cpToday=()=>Notas.fechaDe(Date.now());   // la fecha de aquí, no la UTC
const cpCap=s=>s?s[0].toUpperCase()+s.slice(1):'';
function cpMeta(i){
  const c=i.campos;
  if(i.tipo==='sesion')return [c.estado&&T(cpCap(c.estado)),c.fecha].filter(Boolean).join(' · ');
  if(i.tipo==='diario')return c.fecha||'';
  if(i.tipo==='npc')return c.rol||'';
  if(i.tipo==='handout')return c.doc||'';
  if(i.tipo==='lugar')return c.clase||'';
  if(i.tipo==='tienda')return c.dueno||c.lugar||'';
  if(i.tipo==='puzzle')return [c.clase,T(cpCap(c.estado))].filter(Boolean).join(' · ');
  if(i.tipo==='mision'){const o=c.objetivos||[];return [T(cpCap(c.estado)),o.length&&o.filter(x=>x.ok).length+'/'+o.length].filter(Boolean).join(' · ');}
  if(i.tipo==='evento')return [evTipoL(c.tipo)||T('Sin tipo'),Harptos.fmRango(c.fecha,c.fin)||T('Sin fecha')].join(' · ');
  return '';
}
function cpSorted(list){
  if(list.length&&list.every(i=>i.tipo==='evento'))return Harptos.fmOrdenar([...list].sort((a,b)=>cpName(a).localeCompare(cpName(b),LANG)),i=>i.campos.fecha);   // los eventos, por fecha del mundo (sin fecha, al final)
  const fecha=i=>i.campos.fecha||'';
  return [...list].sort((a,b)=>(a.tipo==='sesion'||a.tipo==='diario')&&a.tipo===b.tipo?(fecha(b).localeCompare(fecha(a))||b.editado-a.editado):cpName(a).localeCompare(cpName(b),LANG));
}
/* pestañas de la campaña: las notas y, en medio, el grupo de jugadores (que tiene su propia vista) */
document.addEventListener('input',e=>{
  const el=e.target;if(!epDraft||!el.closest||!el.closest('#view-encuentros'))return;
  if(el.dataset.epf==='n')epDraft.n=el.value;
  else if(el.dataset.epr){const r=epDraft.rows[+el.dataset.i];if(!r)return;const k=el.dataset.epr;
    if(k==='name')r.name=el.value;else if(k==='lock')r.lock=el.checked;else if(k==='ac')r.ac=el.value===''?null:Math.max(0,+el.value||0);
    else r[k]=Math.max(k==='cant'||k==='hp'?1:0,Math.min(k==='cant'?40:99999,Math.trunc(+el.value)||0))||(k==='cant'||k==='hp'?1:0);epTotals();}
  else if(el.dataset.epg){const g=epGrupoCfg();g[el.dataset.epg]=el.type==='checkbox'?el.checked:Math.trunc(+el.value)||1;lsSet('enc-grupo-v1',g);if(el.type==='checkbox')epRenderDet();else epTotals();}
  else if(el.dataset.epgen){epGen[el.dataset.epgen]=el.tagName==='SELECT'?el.value:Math.max(1,Math.trunc(+el.value)||1);}
  else if(el.dataset.eve!==undefined){const x=epDraft.eventos[+el.dataset.i];if(!x)return;const k=el.dataset.eve;
    if(k==='tipo'){x.cuando.tipo=el.value;if(el.value!=='tiempo')x.cuentaMesa=false;epRenderDet();return;}
    if(k==='ronda'||k==='cada')x.cuando[k]=Math.trunc(+el.value)||0;else if(k==='min')x.cuando.seg=Math.max(1,Math.round((+el.value||1)*60));
    else if(k==='texto')x.aviso.texto=el.value;else if(k==='mesa')x.aviso.mesa=el.checked;else if(k==='cuentaMesa')x.cuentaMesa=el.checked;
    else if(k==='imagen')x.imagen=el.value;else if(k==='n'||k==='nota')x[k]=el.value;}
  else if(el.dataset.evr!==undefined){const x=epDraft.eventos[+el.dataset.i],r=x&&x.refuerzos[+el.dataset.j];if(r)r.cant=Math.min(40,Math.max(1,Math.trunc(+el.value)||1));}
  else if(el.dataset.evq!==undefined){const q=fold(el.value);_set_epEvHits({i:+el.dataset.evq,hits:q.length<2?[]:allBest().filter(m=>fold(m.n).includes(q)).slice(0,8)});
    const h=$('#ep-evhits-'+el.dataset.evq);if(h)h.innerHTML=epEvHits.hits.map((m,j)=>'<button type="button" class="btn sm" data-act="epevadd" data-i="'+el.dataset.evq+'" data-j="'+j+'">'+esc(m.n)+'</button>').join('');}
  else if(el.id==='ep-q'){const q=fold(el.value);_set_epHits(q.length<2?[]:allBest().filter(m=>fold(m.n).includes(q)).slice(0,8));
    $('#ep-hits').innerHTML=epHits.map((m,i)=>'<button type="button" class="btn sm" data-act="epadd" data-i="'+i+'">'+esc(m.n)+(m.cr!=null?' · VD '+esc(m.cr):'')+'</button>').join('');}
});
export function _set_campDelPend(v){return campDelPend=v;}
export function _set_CP(v){return CP=v;}
export function _set_cpBorr(v){return cpBorr=v;}
export function _set_cpDirty(v){return cpDirty=v;}
export function _set_cpEdit(v){return cpEdit=v;}
export function _set_cpFocus(v){return cpFocus=v;}
export function _set_cpLastSel(v){return cpLastSel=v;}
export function _set_cpPinArm(v){return cpPinArm=v;}
export function _set_cpQ(v){return cpQ=v;}
export function _set_cpSel(v){return cpSel=v;}
export function _set_cpTab(v){return cpTab=v;}
export function _set_cpTipo(v){return cpTipo=v;}
export {campDelPend,cpTab,CP,cpTipo,cpSel,cpEdit,cpQ,cpLastSel,cpTimer,cpDirty,cpFocus,CPKEY,CPF,CPLISTS,CP_ACT,ESC_TIPOS,cpEscAb,escTipoL,EV_NOMBRES,evTipoL,CPFM,cpFmCampo,cpFmLee,cpEscEncs,cpEscenas,cpHandout,cpCartaImg,cpZoomCierra,cpZoom,cpMapa,cpPinArm,cpMapImage,cpMigas,PUBF,cpPubBloque,cpPubVista,CPIMG,cpZ,cpLoad,cpBorr,cpFirma,cpBorrPersiste,cpSinVacias,cpFlush,cpSoon,cpGet,cpName,cpToday,cpCap,cpMeta,cpSorted};
