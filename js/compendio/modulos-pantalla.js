import './tablas.js';
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import {MY} from './bestiario-datos.js';
import {toast} from '../combate/combate.js';
import {sbHTML} from './ficha-criatura.js';
import {render} from '../combate/combate-render.js';
import {renderBest} from './bestiario.js';
import {openEditor} from './editor-criatura.js';
import {activeModsG,campMan,manDisponibles,manSet,MOD_TYPES,modAbbr,modCounts,MODCR,modJugG,modOnG,mods,modSlug,OFFICIAL_BYO,refreshMods,saveMods,tableToMod} from './modulos.js';
import {fold,pgNum,spellBody} from './conjuros-datos.js';
import {_set_mdRef,TABLES} from './tablas.js';
import {cmBody} from './compendio.js';
import {renderHome} from '../nucleo/paginas.js';
import './compendio-rutas.js';
import {esJug,refreshCompView} from '../nucleo/jugador.js';
import {campModSuelta,esCampMod,modsMios} from './modulo-campana.js';
import {cioModuloHTML} from '../campana/campana-io.js';
import {bkBajar} from '../cuenta/copias.js';
import {nombreCampVisible,SB,SB_NAME,SB_USER} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {renderCatalog} from '../cuenta/catalogo-comunidad.js';
// Datos del formulario «Crear un módulo con tu contenido»; null (y un aviso) si falta algo
function buildExport(){
  const n=$('#mx-n').value.trim();if(!n){toast('Ponle un nombre al módulo');$('#mx-n').focus();return null;}
  if(!$('#mx-own').checked){toast('Marca la casilla: solo se pueden compartir contenidos propios o con licencia abierta');return null;}
  const sel=k=>[...document.querySelectorAll(`[data-mx="${k}"]:checked`)].map(x=>+x.value);
  const criaturas=sel('cr').map(i=>{const{id:_,src:__,...m}=MY[i];return m;}),tablas=sel('tb').map(i=>tableToMod(TABLES[i]));
  if(!criaturas.length&&!tablas.length){toast('Elige al menos una criatura o una tabla');return null;}
  return {modulo:n,abrev:$('#mx-ab').value.trim()||modAbbr(n),autor:$('#mx-autor').value.trim()||SB_NAME,version:$('#mx-ver').value.trim()||'1.0',licencia:$('#mx-lic').value,descripcion:$('#mx-desc').value.trim(),criaturas,tablas};
}
// La descarga, con un enlace normal.
async function saveFile(name,text){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);return true;
}
function mdCard(o,md,kind){
  const on=!!md?.on,cnt=md?modCounts(md):'';
  const meta=[o.year,o.lic||md?.lic,md?.autor&&`por ${md.autor}`,md?.version&&`v${md.version}`,md?.pub&&'del catálogo'].filter(Boolean).join(' · ');
  let btns='';
  if(o.soon)btns='<span class="mdst">Próximamente</span>';
  else if(kind==='byo'&&!md)btns=`<span class="mdst">No disponible</span><button type="button" class="btn sm primary" data-act="mdbyo" data-ref="${o.id}">Añadir mi copia</button>`;
  else btns=`<button type="button" class="btn sm${on?'':' primary'}" data-act="mdtoggle" data-id="${esc(o.id)}">${on?'✓ Activado · Desactivar':'Activar'}</button>`
    +(on&&!esJug()?(vis=>`<button type="button" class="btn sm" data-act="mdjug" data-id="${esc(o.id)}" aria-pressed="${vis}" title="${vis?'Tus jugadores ven este módulo en su compendio (sin criaturas completas, objetos mágicos ni tablas). Pulsa para que sea solo para ti':'Solo lo ves tú. Pulsa para que tus jugadores lo vean en su compendio'}">${vis?'👁 Lo ven los jugadores':'🔒 Solo para ti'}</button>`)(modJugG(md)):'')
    +(kind==='byo'?`<button type="button" class="btn sm" data-act="mdbyo" data-ref="${o.id}">Actualizar copia</button>`:'')
    +(kind==='hb'&&SB_USER&&!md.pub?`<button type="button" class="btn sm" data-act="catpubmd" data-id="${esc(o.id)}">Publicar</button>`:'')
    +`<button type="button" class="btn sm danger" data-act="mddel" data-id="${esc(o.id)}" data-confirm>Quitar</button>`;
  return `<div class="mdcard${on?' on':''}${o.soon?' soon':''}"><div class="mdt">${esc(o.n)} <span class="tag">${esc(o.ab||md?.ab||'')}</span></div>
    ${meta?`<p class="mdc">${esc(meta)}</p>`:''}${(o.desc||md?.desc)?`<p>${esc(o.desc||md.desc)}</p>`:''}
    ${cnt?`<p class="mdc">${esc(cnt)}</p>`:''}<div class="inline">${btns}</div></div>`;
}
function renderMdCamp(){
  const el=$('#md-camp');if(!el)return;
  const L=manDisponibles(),jug=Store.campaigns.rol()==='jugador';
  el.innerHTML=(jug?'':cioModuloHTML())+'<h3 class="mdh">Manuales de esta campaña <span class="pcsub noi18n">'+esc(nombreCampVisible()||T('Sin campaña'))+'</span></h3>'
    +'<p class="hint" style="display:block">'+esc(T(jug?'Estos son los manuales que el DM aplica a la campaña. Solo el DM puede cambiarlos.':'Elige qué manuales se aplican a esta campaña: lo que no marques no saldrá en sus criaturas, conjuros, compendio, referencia ni buscador. Los jugadores usan la misma selección. Solo salen los activados en tu cuenta (más abajo).'))+'</p>'
    +'<div class="mdcamplist">'+L.map(x=>'<label class="mdcampit"><input type="checkbox" data-man="'+esc(x.id)+'"'+(campMan(x.id)?' checked':'')+(jug?' disabled':'')+'> <span class="noi18n">'+esc(x.n)+'</span></label>').join('')+'</div>';
}
function renderMods(){
  if(!$('#md-byo'))return;const M=mods();renderMdCamp();
  $('#md-byo').innerHTML=OFFICIAL_BYO.map(o=>mdCard(o,M.list.find(m=>m.ref===o.id),'byo')).join('');
  const hb=M.list.filter(m=>!m.ref&&!m.camp),otras=M.list.filter(m=>m.camp&&!esCampMod(m));
  $('#md-hb').innerHTML=(hb.map(m=>mdCard({id:m.id,n:m.n,ab:m.ab},m,'hb')).join('')||'<p class="hint" style="display:block">Aún no has añadido ningún módulo homebrew.</p>')
    +otras.map(m=>`<div class="mdcard"><div class="mdt noi18n">${esc(m.n)} <span class="tag">${esc(m.ab||'')}</span></div><p class="mdc">${esc(T('Módulo de otra campaña: solo se usa con ella abierta.'))}</p><p class="mdc">${esc(modCounts(m)||T('Vacío'))}</p><div class="inline"><button type="button" class="btn sm" data-act="mdsuelta" data-id="${esc(m.id)}" data-confirm>${esc(T('Usar en todas mis campañas'))}</button></div></div>`).join('');
  const n=activeModsG().filter(m=>!m.camp||esCampMod(m)).length;
  $('#md-count').textContent=n?`${n} activado${n>1?'s':''}`:'Ninguno activado';
  const pick=(title,k,list,lab)=>`<fieldset><legend>${title} (${list.length})</legend>${list.length?list.map((x,i)=>`<label><input type="checkbox" data-mx="${k}" value="${i}" checked> ${esc(lab(x))}</label>`).join(''):'<span class="pcsub">No tienes</span>'}</fieldset>`;
  if($('#mx-pub'))$('#mx-pub').hidden=!SB;renderCatalog();
  $('#mx-pick').innerHTML=pick('Mis criaturas','cr',MY,m=>`${m.n} (VD ${m.cr??'–'})`)+pick('Mis tablas','tb',TABLES,tb=>`${tb.n} (d${tb.rows})`);
}
document.addEventListener('change',e=>{
  const el=e.target;if(!el.dataset||el.dataset.man===undefined)return;
  if(Store.campaigns.rol()==='jugador'){renderMdCamp();return;}
  manSet(el.dataset.man,el.checked);refreshMods();render();renderMods();renderHome();
  toast(T(el.checked?'Manual aplicado a esta campaña':'Manual quitado de esta campaña'));
});
/* ---------- revisión de lo importado ---------- */
const PEND_TYPES=MOD_TYPES.map(t=>t[0]);
const PEND_TIT={criaturas:'Criaturas',conjuros:'Conjuros',objetos:'Objetos',clases:'Clases',rasgos:'Rasgos de clase',especies:'Especies',dotes:'Dotes',trasfondos:'Trasfondos',reglas:'Reglas',tablas:'Tablas aleatorias'};
/* una criatura de un manual que otro manual ya trae revisada se da por revisada */
const enOtroManual=x=>mods().list.some(md=>(md.criaturas||[]).some(y=>y!==x&&!y.pend&&(fold(y.n)===fold(x.n)||(y.en&&x.en&&fold(y.en)===fold(x.en)))));
function pendAll(){
  const own=new Set();
  for(const mine of modsMios())for(const k of PEND_TYPES)for(const x of mine[k]||[])own.add(k+':'+fold(x.n));
  for(const x of MY)own.add('criaturas:'+fold(x.n));
  for(const t of TABLES)own.add('tablas:'+fold(t.n));   // una tabla corregida (copia propia) ya no está pendiente
  const out=[];
  for(const md of mods().list){if(md.mine||md.camp)continue;for(const k of PEND_TYPES)for(const x of md[k]||[])if(x&&x.pend&&x.n&&!own.has(k+':'+fold(x.n))&&!(k==='criaturas'&&enOtroManual(x)))out.push({ty:k,md,x});}
  return out;
}
const pendKey=p=>p.ty+'|'+p.md.id+'|'+fold(p.x.n);
function revMark(ty,mid,n){
  const md=mods().list.find(m=>m.id===mid),x=md&&(md[ty]||[]).find(y=>fold(y.n)===fold(n));
  if(!x)return false;delete x.pend;delete x.dudas;saveMods();refreshMods();return true;
}
/* Barra «pendiente de revisar» con su botón, solo para el DM. */
/* aviso de revisión: datos del compendio reconstruidos a partir del PDF que conviene comparar con el manual (solo lo ve el máster) */
function revBar(x){
  if(!x||!x.rev||Store.campaigns.rol()==='jugador')return '';
  return '<div class="pendbar"><span class="badge pend">Revisar</span><span class="pcsub">'+esc(x.rev)+'</span></div>';
}
function pendBar(ty,x){
  if(!x||!x.pend||Store.campaigns.rol()==='jugador')return '';
  const mid=x._mid||(x._mk?String(x._mk).split(':')[1]:'');if(!mid)return '';
  const du=Array.isArray(x.dudas)&&x.dudas.length?'<ul class="pendduda">'+x.dudas.map(d=>'<li>'+esc(d)+'</li>').join('')+'</ul>':'';
  return '<div class="pendbar"><span class="badge pend">Pendiente de revisar</span><span class="pcsub">Compáralo con tu manual</span><label class="rvpg">Página <input type="number" min="1" max="999" inputmode="numeric" value="'+esc(pgNum(x.pg))+'" placeholder="–" data-rvpg data-ty="'+ty+'" data-mid="'+esc(mid)+'" data-n="'+esc(x.n)+'" aria-label="Página del manual (se puede corregir)"></label><button type="button" class="btn sm primary" data-act="rvok" data-ty="'+ty+'" data-mid="'+esc(mid)+'" data-n="'+esc(x.n)+'">✓ Marcar como revisado</button></div>'+du;
}
let RVSEL=[];
/* La página del manual se puede corregir en cualquier elemento pendiente (venga verificada o no). */
document.addEventListener('change',e=>{
  const i=e.target.closest&&e.target.closest('[data-rvpg]');if(!i)return;
  const md=mods().list.find(m=>m.id===i.dataset.mid),x=md&&(md[i.dataset.ty]||[]).find(y=>fold(y.n)===fold(i.dataset.n));if(!x)return;
  const v=parseInt(i.value,10);if(Number.isFinite(v)&&v>0&&v<1000)x.pg=v;else delete x.pg;
  saveMods();refreshMods();toast('Página guardada');
});
document.addEventListener('change',e=>{if(e.target.closest&&e.target.closest('#rv-n,#rv-ty,#rv-o')){RVSEL=[];renderRev();}});   // elegir categoría, cantidad u orden actualiza la lista al momento
function revRefresh(){
  const todo=pendAll(),ty=$('#rv-ty')?$('#rv-ty').value:'',n=+($('#rv-n')?$('#rv-n').value:5)||5;
  const pool=todo.filter(p=>!ty||p.ty===ty),byK=new Map(pool.map(p=>[pendKey(p),p]));
  RVSEL=RVSEL.filter(k=>byK.has(k));
  const libre=pool.filter(p=>!RVSEL.includes(pendKey(p)));
  const ord=$('#rv-o')?$('#rv-o').value:'azar';
  if(ord!=='azar'){   // para priorizar: de la categoría elegida, en orden y sin sorteo
    const pg=p=>{const m=String(p.x.pg??'').match(/\d+/);return m?+m[0]:1e9;};
    const l=[...pool].sort(ord==='pg'?(a,b)=>pg(a)-pg(b)||a.x.n.localeCompare(b.x.n,'es'):(a,b)=>a.x.n.localeCompare(b.x.n,'es'));
    RVSEL=l.slice(0,n).map(pendKey);return {todo,pool,byK};
  }
  while(RVSEL.length<n&&libre.length){const i=Math.floor(Math.random()*libre.length);RVSEL.push(pendKey(libre.splice(i,1)[0]));}
  RVSEL=RVSEL.slice(0,n);
  return {todo,pool,byK};
}
function revCard(p){
  const {ty,md,x}=p;let body;
  if(ty==='criaturas'){const m=MODCR.find(c=>c._mk==='mod:'+md.id+':'+(x.en||x.n))||{...x,src:md.n,_mk:'mod:'+md.id+':'+(x.en||x.n)};body=sbHTML(m,null);}
  else if(ty==='conjuros')body='<div class="sb">'+spellBody({...x,book:md.n,ab:md.ab,_mid:md.id})+'</div>';
  else body='<div class="sb">'+cmBody({...x,n:String(x.n),_mid:md.id,_full:md.n+(pgNum(x.pg)?', p. '+pgNum(x.pg):'')},ty)+'</div>';
  const fix=ty==='criaturas'?'<button type="button" class="btn" data-act="rvfix" data-mid="'+esc(md.id)+'" data-n="'+esc(x.n)+'">Corregir</button>':ty==='tablas'?'<button type="button" class="btn" data-act="cmtbclone" data-mid="'+esc(md.id)+'" data-n="'+esc(x.n)+'">Corregir (copia propia)</button>':'<button type="button" class="btn" data-act="itclone" data-ty="'+ty+'" data-n="'+esc(x.n)+'">Corregir</button>';
  return '<details class="hbcard" open><summary><b>'+esc(x.n)+'</b> <span class="badge">'+esc(PEND_TIT[ty]||ty)+'</span> <span class="badge fte">'+esc(md.ab||md.n)+'</span>'+(x.pg?'<span class="pcsub">p. '+esc(String(x.pg))+'</span>':'')+'</summary><div class="hbbody">'+body+'<div class="gvbar">'+fix+'</div></div></details>';
}
function renderRev(){
  if(!$('#rv-list'))return;
  const sel=$('#rv-ty');
  const {todo,byK}=revRefresh();
  const cnt={};for(const p of todo)cnt[p.ty]=(cnt[p.ty]||0)+1;
  if(sel){const cur=sel.value;sel.innerHTML='<option value="">Todos ('+todo.length+')</option>'+Object.keys(cnt).map(k=>'<option value="'+k+'"'+(k===cur?' selected':'')+'>'+esc(PEND_TIT[k]||k)+' ('+cnt[k]+')</option>').join('');}
  {const ms=$('#rv-mod');if(ms){const cur=ms.value,l=mods().list.filter(m=>!m.mine&&!m.camp&&PEND_TYPES.some(k=>(m[k]||[]).length));ms.innerHTML=l.map(m=>'<option value="'+esc(m.id)+'"'+(m.id===cur?' selected':'')+'>'+esc(m.n)+'</option>').join('');ms.closest('.rvexp').hidden=!l.length;}}
  $('#rv-count').textContent=todo.length?todo.length+' pendientes':'';
  $('#rv-list').innerHTML=RVSEL.length?RVSEL.map(k=>revCard(byK.get(k))).join(''):'<div class="empty">'+(todo.length?'Nada con ese filtro.':'No hay nada pendiente de revisar. Lo que importes de un manual y venga marcado aparecerá aquí.')+'</div>';
}
function rvAct(act,b){
  if(act==='rvbajar'){
    const md=mods().list.find(m=>m.id===($('#rv-mod')||{}).value);if(!md){toast('Elige un manual');return;}
    const out={modulo:md.n,abrev:md.ab,version:md.version||'1.0',licencia:md.lic||''};
    for(const [k] of MOD_TYPES)if((md[k]||[]).length)out[k]=md[k];
    bkBajar(JSON.stringify(out,null,1),(String(md.n).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9]+/g,'-').toLowerCase()||'manual')+'-corregido.json');
    toast('Manual descargado: sustituye el archivo original por este para dejarlo corregido');return;}
  if(act==='rvmore'){RVSEL=[];renderRev();return;}
  if(act==='rvok'){
    if(revMark(b.dataset.ty,b.dataset.mid,b.dataset.n)){toast('«'+b.dataset.n+'» marcado como revisado');
      if(location.hash==='#mesa-master/revision')renderRev();else{render();try{refreshCompView();}catch{}try{renderBest();}catch{}}
      const bar=b.closest('.pendbar');if(bar)bar.remove();}
    return;}
  if(act==='rvfix'){
    const m=MODCR.find(c=>c._mk.startsWith('mod:'+b.dataset.mid+':')&&(c.n===b.dataset.n));
    if(m){openEditor({...m,id:undefined,pend:undefined,dudas:undefined,_mk:undefined,src:undefined},{asNew:true});$('#ed-n').value=m.n;}
  }
}
function mdAct(act,b){
  const M=mods(),id=b.dataset.id;
  switch(act){
    case 'mdtoggle':{if(id in M.on)M.on[id]=!M.on[id];else{const m=M.list.find(x=>x.id===id);if(m)m.on=!m.on;}
      saveMods();refreshMods();render();renderMods();if(location.hash==='#inicio'||!location.hash)renderHome();
      const nm=M.list.find(x=>x.id===id)?.n;toast(`«${nm}» ${modOnG(id)?'activado':'desactivado'}`);break;}
    case 'mdjug':{const md=M.list.find(x=>x.id===id);if(!md||esJug())break;   // qué módulos ven sus jugadores: viaja con la cuenta y saveMods lo sube a modulos_dm
      const vis=!modJugG(md);M.jug={...(M.jug||{}),[id]:vis};
      saveMods();refreshMods();renderMods();refreshCompView();
      toast(vis?`Tus jugadores ya ven «${md.n}»`:`«${md.n}» ya solo lo ves tú`);break;}
    case 'mdsuelta':if(campModSuelta(id)){render();renderMods();toast(T('Ya es un módulo normal: actívalo o desactívalo como los demás'));}break;
    case 'mdbyo':_set_mdRef(b.dataset.ref);$('#md-byofile').click();break;
    case 'mddel':{const m=M.list.find(x=>x.id===id);M.list=M.list.filter(x=>x.id!==id);saveMods();refreshMods();render();renderMods();if(m)toast(`«${m.n}» quitado`);break;}
    case 'mdexport':{const out=buildExport();if(!out)return;const n=out.modulo,{criaturas,tablas}=out;
      saveFile(modSlug(n).slice(3)+'.json',JSON.stringify(out,null,2)).then(ok=>{if(ok)toast(`Módulo «${n}» descargado: ${criaturas.length} criaturas y ${tablas.length} tablas`);});break;}
  }
}
export {buildExport,saveFile,mdCard,renderMdCamp,renderMods,PEND_TYPES,PEND_TIT,enOtroManual,pendAll,pendKey,revMark,revBar,pendBar,RVSEL,revRefresh,revCard,renderRev,rvAct,mdAct};
