/* ===== El botín en la mesa (SOLO la app de escritorio; la pide js/nucleo/arranque.js con cargaSoloApp('botin',{css:true})) =====
   Un cofre o una bolsa que se enseña cerrado, se abre delante de los jugadores y enseña monedas y objetos. La ventana «Botín» lo llena (a mano o con las tablas de botín), lo pone en una ventana de
   mesa encima de lo que haya, lo abre y, al final, lo entrega: las monedas y los objetos van a las fichas de los personajes (pjCommit, como cualquier otro cambio) o al inventario del grupo.
   - Los botines se guardan en la campaña (KEY). La escena solo lleva cuál es (capa «botin», bid): lo que se ve se resuelve al mandarla (msVivoRes, js/mesa/mesa-estudio.js) y se repite sola si cambia.
   - Cerrado, a la mesa no va nada de lo que hay dentro; abierto, tampoco lo que se ha ocultado con el ojo (aMesa, botin-core.js). */
import {$,esc,ic} from '../nucleo/utilidades-iniciales.js';
import {esJug} from '../nucleo/jugador.js';
import {toast} from '../combate/combate.js';
import {allBest} from '../compendio/bestiario-datos.js';
import {compFind} from '../compendio/bestiario.js';
import {addFromTpl,fillCompDL} from '../compendio/compendio-dar.js';
import {_set_cpDirty,cpFlush,cpGet,cpName} from '../campana/campana-datos.js';
import {grpNotasJugadores} from '../campana/grupos-campana.js';
import {PJC,pjCargado,pjLoad} from '../personajes/personajes-motor.js';
import {pjCol,pjCommit,pjGet} from '../personajes/personajes.js';
import {pjMeteComp} from '../personajes/ficha-inventario.js';
import {unicoAviso} from '../personajes/ejemplar-unico.js';
import {ttSaca,ttTodas} from '../generadores/tirar-tabla.js';
import {MESA_VIVA,mesaEst,mesaPanelRender,mesaTelon,mesaVent,mesaViva1,mesaVivaEdita,mpPon,MS,msMisma,msVivoRepasa} from '../mesa/mesa-estudio.js';
import {msInsp,msOv} from '../mesa/mesa-estudio-inspector.js';
import {MAX_BOTINES,MAX_OBJ,MON,NOMBRE,aMesa,deLista,deTexto,hayMon,mete,monTxt,norm,normLista,normMon,plan,sumaMon} from './botin-core.js';

const KEY='mesa-botines-v1',CAPA='botin-mesa';
let L=[],camp=null,sel='',dlg=null;
const mimico=()=>allBest().find(m=>[m.n,m.en].some(n=>/^(m[ií]mico|mimeto|mimic)$/i.test(n||'')))||null;   // la criatura, si está en el compendio
const ataca=b=>b.abierto&&b.mim==='si';
const UI={modo:'igual',fuera:new Set(),vent:0,tabla:''};   // fuera: los personajes que no entran en el reparto a partes iguales
const EL={cofre:'el cofre',bolsa:'la bolsa'},UN={cofre:'Cofre',bolsa:'Bolsa'};

/* ---------- los botines de la campaña ---------- */
function carga(){
  const c=Store.campaigns.active();if(camp===c)return;camp=c;sel='';UI.fuera.clear();UI.modo='igual';
  try{L=normLista(JSON.parse(Store.get(KEY)||'[]'));}catch{L=[];}
}
function guarda(){try{Store.set(KEY,JSON.stringify(L));}catch(e){console.warn('botín',e);toast('No se ha podido guardar el botín',5000);}}
const de=id=>{carga();return L.find(b=>b.id===id)||null;};
function act(){   // el que se está preparando; si no hay ninguno, nace uno
  carga();let b=L.find(x=>x.id===sel)||L[0];
  if(!b){b=norm({});L.push(b);guarda();}
  sel=b.id;return b;
}
const titulo=b=>b.n||UN[b.cont]+(L.length>1?' '+(L.indexOf(b)+1):'');
function cambia(b){   // sustituye el botín por su versión nueva, lo guarda y lo repite en la mesa
  const i=L.findIndex(x=>x.id===b.id);if(i<0)return;L[i]=norm(b);guarda();msVivoRepasa();if($('#ms-insp')&&$('#ms-insp').innerHTML){msOv();msInsp();}mesaPanelRender();pinta();
}

/* ---------- a quién se le puede dar ---------- */
function pjs(){try{if(!pjCargado)pjLoad();}catch{}return (PJC||[]).filter(f=>f&&f.estado!=='retirado');}
const vivos=()=>pjs().filter(f=>f.estado!=='caido');
const grupos=()=>{try{return grpNotasJugadores().map(x=>x.n);}catch{return [];}};
function quien(para){
  if(para.startsWith('g:')){const n=cpGet(para.slice(2));return n?{n:cpName(n),col:''}:null;}
  const f=pjs().find(x=>x.id===para);return f?{n:f.nombre,col:pjCol(f)}:null;
}
const entran=()=>vivos().map(f=>f.id).filter(id=>!UI.fuera.has(id));

/* ---------- en la mesa ---------- */
const abiertas=()=>mesaEst.abiertas||[];
const capaEn=(n,b)=>{const E=mesaViva1(n);return E&&E.capas.find(c=>c.tipo==='botin'&&c.visible&&(!b||c.bid===b.id))||null;};
function ventana(){const A=abiertas();if(!A.includes(UI.vent))UI.vent=A.find(n=>capaEn(n))||A[0]||0;return UI.vent;}
function pon(b){
  const n=ventana(),capa={tipo:'botin',id:CAPA,bid:b.id,x:0,y:0,w:100,h:100,visible:true,op:1,velo:true};
  if(!n){mesaVivaEdita(1,null,{nombre:titulo(b),fondo:'#14110d',aspecto:'auto',capas:[capa]});toast('Se abre la ventana de mesa con el telón bajado: súbelo cuando quieras',6000);return;}
  if(!mesaViva1(n))mesaVivaEdita(n,null,{nombre:titulo(b),fondo:'#14110d',aspecto:'auto',capas:[capa]});
  else{const misma=msMisma(n),V=MESA_VIVA[n].capas;
    const r=mesaVivaEdita(n,K=>{const x=K.find(c=>c.tipo==='botin');if(x){x.bid=b.id;x.visible=true;K.push(K.splice(K.indexOf(x),1)[0]);return;}
      if(K!==V&&!misma)return;if(K.length>=40)return K===V?false:undefined;K.push({...capa});});
    if(!r){toast('Esa escena ya no admite más elementos',4000);return;}}
  if(mesaVent(n).telon)toast('El telón está bajado: súbelo para que se vea',4000);
}
function quita(n){
  const E=mesaViva1(n);if(!E)return;
  if(E.capas.every(c=>c.id===CAPA)){mpPon(n,'nada');return;}
  mesaVivaEdita(n,K=>{for(let i=K.length-1;i>=0;i--)if(K[i].tipo==='botin'){if(K[i].id===CAPA)K.splice(i,1);else K[i].visible=false;}});
}

/* ---------- la entrega ---------- */
const opciones=()=>({modo:UI.modo,entre:entran()});
const linea=x=>[hayMon(x.mon||{})?monTxt(x.mon):'',...x.obj.map(o=>(o.q>1?o.q+' × ':'')+o.n)].filter(Boolean).join(', ');
async function entrega(){
  const id=act().id,P=plan(act(),opciones());
  if(!P.de.size&&!P.grupos.size){toast('No hay nada que entregar: elige para quién es cada cosa',4000);return;}
  const li=[...P.de].map(([k,x])=>(quien(k)||{n:'Un personaje que ya no está'}).n+': '+linea(x)),lg=[...P.grupos].map(([k,x])=>(quien('g:'+k)||{n:'Un grupo que ya no está'}).n+': '+linea(x));
  const van=new Map();for(const x of [...P.de.values(),...P.grupos.values()])for(const o of x.obj)van.set(o.n,(van.get(o.n)||0)+o.q);
  const uni=[...van].map(([n,q])=>unicoAviso(n,q)).filter(Boolean);   // ejemplares únicos que ya tiene alguien, o repetidos en este botín
  if(!await Dlg.si('¿Entregar esto?\n'+[...li,...lg,...(uni.length?['',...uni]:[])].join('\n'),{aceptar:uni.length?'Entregar igualmente':'Entregar'}))return;
  const b=act();if(b.id!==id)return;
  let resto=P.resto;const mal=[],obj=new Map();   // obj: lo entregado de verdad → nombre de quien lo tiene
  for(const [k,x] of P.de){
    const s=pjGet(k),devuelve=t=>{if(hayMon(x.mon))resto=sumaMon(resto,x.mon);mal.push(t);};
    if(!s||s.lista!=='campana'){devuelve('un personaje que ya no está');continue;}
    let f=s.f;const van=[];
    if(hayMon(x.mon))f=Ficha.norm({...f,mon:sumaMon(f.mon,x.mon)});
    for(const o of x.obj){const r=pjMeteComp(f,compFind('objetos',o.n)||{n:o.n},o.q);if(r.ok){f=r.f;van.push(o);}else mal.push(o.n+' ('+s.f.nombre+')');}
    if(!van.length&&!hayMon(x.mon))continue;
    if(pjCommit({ok:true,f},s))for(const o of van)obj.set(o.id,s.f.nombre);else devuelve(s.f.nombre);
  }
  for(const [k,x] of P.grupos){
    const it=cpGet(k);if(!it){mal.push('el grupo');continue;}
    for(const o of x.obj){(it.campos.inventario=it.campos.inventario||[]).push({n:o.n,p:o.p,c:o.q>1?String(o.q):''});obj.set(o.id,cpName(it));}
    it.editado=Date.now();_set_cpDirty(true);cpFlush();
  }
  const dio=hayMon(b.mon)&&JSON.stringify(normMon(resto))!==JSON.stringify(b.mon);
  cambia({...b,mon:resto,rep:!dio?b.rep:P.cada?monTxt(P.cada)+' a cada uno':monTxt(b.mon)+' para '+(quien(UI.modo)||{n:'uno'}).n,obj:b.obj.map(o=>obj.has(o.id)?{...o,dado:obj.get(o.id)}:o)});
  toast(mal.length?'No se ha podido entregar: '+mal.join(', '):'Entregado: ya está en sus fichas',mal.length?8000:4000);
}

/* ---------- la ventana «Botín» ---------- */
const bt=(a,t,o='')=>'<button type="button" class="btn sm" data-bt="'+a+'" '+o+'>'+t+'</button>';
const venceHTML=b=>bt('vence','Mímico vencido: enseñar el botín','data-id="'+b.id+'"');
function mesaHTML(b){
  const A=abiertas(),n=ventana(),en=n&&capaEn(n,b);
  return '<section class="bt-mesa" aria-label="En la mesa">'
    +(A.length>1?'<label>En la <select data-btc="vent">'+A.map(k=>'<option value="'+k+'"'+(k===n?' selected':'')+'>ventana '+k+'</option>').join('')+'</select></label>':'')
    +'<button type="button" class="btn'+(en?'':' primary')+'" data-bt="'+(en?'quita':'pon')+'">'+ic(en?'eyeoff':'eye')+' '+(en?'Quitar de la mesa':'Poner en la mesa')+'</button>'
    +'<button type="button" class="btn'+(en&&!b.abierto?' primary':'')+'" data-bt="abre" aria-pressed="'+b.abierto+'">'+ic('lock')+' '+(b.abierto?'Cerrar ':'Abrir ')+EL[b.cont]+'</button>'
    +(ataca(b)?venceHTML(b)+(mimico()?bt('lucha',ic('sword')+' Meterlo en el combate'):''):'')
    +(en&&mesaVent(n).telon?bt('telon','Subir el telón'):'')
    +'<p>'+(en&&mesaVent(n).telon?'Con el telón bajado, los jugadores aún no ven nada.':en?ataca(b)?'Los jugadores ven al mímico, no el botín.':b.abierto?'Los jugadores ven lo que hay dentro.':'Los jugadores ven '+EL[b.cont]+', sin saber '+(b.mim==='si'?'que es un mímico.':'qué hay dentro.'):'Los jugadores no lo ven todavía.')+'</p></section>';
}
function objHTML(o){
  const q=o.para&&!quien(o.para),op=(v,t)=>'<option value="'+esc(v)+'"'+(o.para===v?' selected':'')+'>'+esc(t)+'</option>',G=grupos();
  return '<li class="'+(o.dado?'dado':'')+(o.ver?'':' oculto')+'"><button type="button" class="ib" data-bt="ver" data-id="'+o.id+'" aria-pressed="'+o.ver+'" aria-label="Los jugadores ven '+esc(o.n)+'" title="'+(o.ver?'Los jugadores lo ven al abrir':'Oculto para los jugadores')+'">'+ic(o.ver?'eye':'eyeoff')+'</button>'
    +'<input type="text" data-btc="on" data-id="'+o.id+'" value="'+esc(o.n)+'" maxlength="80" aria-label="Objeto"'+(o.dado?' disabled':'')+'>'
    +'<input type="number" data-btc="oq" data-id="'+o.id+'" value="'+o.q+'" min="1" max="99999" aria-label="Cantidad de '+esc(o.n)+'"'+(o.dado?' disabled':'')+'>'
    +'<input type="text" data-btc="op" data-id="'+o.id+'" value="'+esc(o.p)+'" maxlength="30" placeholder="Precio" aria-label="Precio de '+esc(o.n)+'"'+(o.dado?' disabled':'')+'>'
    +(o.dado?'<span class="bt-ok">Lo tiene '+esc(o.dado)+'</span>':'<select data-btc="para" data-id="'+o.id+'" aria-label="Para quién es '+esc(o.n)+'">'+op('','Sin repartir')+(q?op(o.para,'Alguien que ya no está'):'')+pjs().map(f=>op(f.id,f.nombre)).join('')+(G.length?'<optgroup label="Inventario común">'+G.map(g=>op('g:'+g.id,cpName(g))).join('')+'</optgroup>':'')+'</select>')
    +'<button type="button" class="ib" data-bt="quitaobj" data-id="'+o.id+'" aria-label="Quitar '+esc(o.n)+'" title="Quitar del botín">'+ic('trash')+'</button></li>';
}
function repartoHTML(b){
  const F=pjs(),hay=hayMon(b.mon),P=plan(b,opciones()),nObj=[...P.de.values(),...P.grupos.values()].reduce((t,x)=>t+x.obj.length,0),dan=hay&&JSON.stringify(P.resto)!==JSON.stringify(b.mon);
  if(!F.length)return '<p class="hint">La campaña aún no tiene personajes: en cuanto los haya, aquí se reparte entre ellos.</p>';
  if(UI.modo!=='igual'&&UI.modo&&!F.some(f=>f.id===UI.modo))UI.modo='igual';
  const que=[dan?'monedas':'',nObj?nObj+(nObj===1?' objeto':' objetos'):''].filter(Boolean).join(' y ');
  return (hay?'<label class="f">Las monedas<select data-btc="modo"><option value="igual"'+(UI.modo==='igual'?' selected':'')+'>A partes iguales</option>'+F.map(f=>'<option value="'+esc(f.id)+'"'+(UI.modo===f.id?' selected':'')+'>Todas para '+esc(f.nombre)+'</option>').join('')+'<option value=""'+(UI.modo?'':' selected')+'>Dejarlas de momento</option></select></label>'
      +(UI.modo==='igual'?'<fieldset class="bt-entre"><legend>Entre</legend>'+vivos().map(f=>'<label class="chk"><input type="checkbox" data-btc="entra" data-id="'+esc(f.id)+'"'+(UI.fuera.has(f.id)?'':' checked')+'> '+esc(f.nombre)+'</label>').join('')+'</fieldset>'
        +'<p class="bt-cada">'+(P.cada?'<b>'+monTxt(P.cada)+'</b> a cada uno'+(hayMon(P.resto)?'. Sobran '+monTxt(P.resto)+'.':'.'):'No llega para repartir a partes iguales.')+'</p>':''):'')
    +'<div class="mpbtns"><button type="button" class="btn primary" data-bt="entrega"'+(que?'':' disabled')+'>'+ic('give')+' '+(que?'Entregar '+que:'Entregar')+'</button></div>'
    +'<p class="hint">'+(que?'Pasa a las fichas de los personajes. Antes te enseña el resumen.':b.obj.some(o=>!o.dado)?'Elige para quién es cada objeto.':'Cuando haya algo que repartir, se entrega desde aquí.')+'</p>';
}
function cuerpo(b){
  const T=TablasCat.enCat(ttTodas(),'botin');
  return '<div class="bt-cab"><h3 id="bt-t">Botín</h3>'+(L.length>1?'<select data-btc="cual" aria-label="Qué botín">'+L.map(x=>'<option value="'+x.id+'"'+(x===b?' selected':'')+'>'+esc(titulo(x))+'</option>').join('')+'</select>':'')
      +'<span></span>'+(L.length<MAX_BOTINES?bt('nuevo',ic('plusc')+' Otro botín'):'')+bt('borra','Borrar')+bt('cierra','Cerrar')+'</div>'
    +mesaHTML(b)
    +'<div class="bt-cols"><section class="bt-den"><div class="bt-ops"><label class="f">Recipiente<select data-btc="cont"><option value="cofre"'+(b.cont==='cofre'?' selected':'')+'>Cofre</option><option value="bolsa"'+(b.cont==='bolsa'?' selected':'')+'>Bolsa</option></select></label>'
      +'<label class="f">Título para los jugadores<input type="text" data-btc="n" value="'+esc(b.n)+'" maxlength="60" placeholder="Opcional"></label></div>'
      +(b.cont==='cofre'?'<label class="chk"><input type="checkbox" data-btc="mim"'+(b.mim==='si'?' checked':'')+'> Es un mímico: al abrirlo, ataca</label>':'')
      +'<div class="bt-mon" role="group" aria-label="Monedas">'+MON.map(k=>'<label>'+NOMBRE[k]+'<input type="number" min="0" max="9999999" data-btc="mon" data-id="'+k+'" value="'+b.mon[k]+'"></label>').join('')+'</div>'
      +(b.rep?'<p class="bt-ok">Repartido: '+esc(b.rep)+'.</p>':'')
      +'<form class="bt-mas"><input type="text" id="bt-nuevo" list="cm-obj-dl" maxlength="200" autocomplete="off" placeholder="Rubí (50 po), 3 antorchas, 120 pp…" aria-label="Añadir un objeto o unas monedas"><button type="submit" class="btn">Añadir</button></form>'
      +(T.length?'<div class="bt-mas"><select data-btc="tabla" aria-label="Tabla de botín"><option value="">Cualquier tabla de botín</option>'+T.map(t=>'<option value="'+esc(t.id)+'"'+(t.id===UI.tabla?' selected':'')+'>'+esc(t.n)+'</option>').join('')+'</select><button type="button" class="btn" data-bt="tira">'+ic('d20')+' Tirar</button></div>':'')
      +(b.obj.length?'<ul class="bt-obj">'+b.obj.map(objHTML).join('')+'</ul><label class="chk"><input type="checkbox" data-btc="precios"'+(b.precios?' checked':'')+'> Los jugadores ven los precios</label>':'<p class="hint">Aún no hay objetos.</p>')
      +'</section><section class="bt-rep"><h4>Reparto</h4>'+repartoHTML(b)+'</section></div>';
}
function pinta(){
  if(!dlg)return;const b=act(),a=document.activeElement,k=dlg.contains(a)&&(a.dataset.btc||a.dataset.bt||a.id==='bt-nuevo')?a:null,sc=dlg.scrollTop;
  const q=k&&(k.id?'#'+k.id:'['+(k.dataset.btc?'data-btc="'+k.dataset.btc:'data-bt="'+k.dataset.bt)+'"]'+(k.dataset.id?'[data-id="'+k.dataset.id+'"]':'')),t=($('#bt-nuevo')||{}).value||'';
  dlg.innerHTML=cuerpo(b);$('#bt-nuevo').value=t;dlg.scrollTop=sc;
  if(q){const x=dlg.querySelector(q)||(k.dataset.bt==='pon'?dlg.querySelector('[data-bt="quita"]'):k.dataset.bt==='quita'?dlg.querySelector('[data-bt="pon"]'):null);if(x)x.focus({preventScroll:true});}
}
function abre(id){
  if(esJug())return;carga();if(id&&de(id))sel=id;
  if(dlg){pinta();return;}
  fillCompDL();   // los objetos del compendio, para el campo de añadir
  dlg=document.createElement('dialog');dlg.className='ask bt-dlg';dlg.setAttribute('aria-labelledby','bt-t');
  dlg.addEventListener('close',cierra);
  dlg.addEventListener('submit',e=>{e.preventDefault();anade();});
  dlg.addEventListener('change',campo);
  document.body.append(dlg);pinta();try{dlg.showModal();}catch{cierra();return;}
  const p=dlg.querySelector('.bt-mesa .btn');if(p)p.focus();
}
function cierra(){const d=dlg;if(!d)return;dlg=null;try{d.close();}catch{}d.remove();}
function anade(){
  const i=$('#bt-nuevo'),t=i.value.trim();if(!t)return;
  const x=compFind('objetos',t)?{mon:{},obj:[{n:t,q:1,p:String(compFind('objetos',t).precio||'')}]}:deLista(t);   // un objeto del compendio, con su nombre exacto
  if(!x.obj.length&&!hayMon(x.mon)){toast('Ahí no hay ni monedas ni objetos',4000);return;}
  const b=mete(act(),x);if(!b){toast('Un botín tiene como mucho '+MAX_OBJ+' objetos',4000);return;}
  i.value='';cambia(b);$('#bt-nuevo').focus();
}
function campo(e){
  const c=e.target,k=c.dataset.btc;if(!k)return;const b=act(),o=b.obj.find(x=>x.id===c.dataset.id),con=p=>cambia({...b,obj:b.obj.map(x=>x===o?{...x,...p}:x)});
  if(k==='cual'){sel=c.value;pinta();}
  else if(k==='vent'){UI.vent=+c.value;pinta();}
  else if(k==='tabla')UI.tabla=c.value;
  else if(k==='modo'){UI.modo=c.value;pinta();}
  else if(k==='entra'){if(c.checked)UI.fuera.delete(c.dataset.id);else UI.fuera.add(c.dataset.id);pinta();}
  else if(k==='cont'||k==='n')cambia({...b,[k]:c.value});
  else if(k==='mim')cambia({...b,mim:c.checked?'si':''});
  else if(k==='precios')cambia({...b,precios:c.checked});
  else if(k==='mon')cambia({...b,mon:{...b.mon,[c.dataset.id]:c.value},rep:''});
  else if(o&&k==='on'){if(c.value.trim())con({n:c.value});else pinta();}
  else if(o&&k==='oq')con({q:c.value});
  else if(o&&k==='op')con({p:c.value});
  else if(o&&k==='para')con({para:c.value});
}
function hace(a,id){
  if(esJug())return;const b=act(),o=b.obj.find(x=>x.id===id);
  if(a==='abrir'){abre(id);return;}
  if(a==='pon'){pon(b);mesaPanelRender();}
  else if(a==='quita'){quita(ventana());mesaPanelRender();}
  else if(a==='abre'){const x=id&&de(id)||b;cambia({...x,abierto:!x.abierto});return;}
  else if(a==='vence'){cambia({...(id&&de(id)||b),mim:'fuera'});return;}
  else if(a==='lucha'){const m=mimico();if(!m)return;cierra();addFromTpl(m,'en',1);toast(m.n+' entra en el combate como enemigo');return;}   // se cierra para que se vean los dados de la bandeja
  else if(a==='telon'){mesaTelon(ventana());}
  else if(a==='entrega'){entrega();return;}
  else if(a==='cierra'){cierra();return;}
  else if(a==='nuevo'){const x=norm({cont:b.cont});L.push(x);sel=x.id;guarda();}
  else if(a==='borra'){Dlg.si('¿Borrar «'+titulo(b)+'»? Lo ya entregado sigue en las fichas.',{peligro:true,aceptar:'Borrar'}).then(ok=>{if(!ok)return;for(const n of abiertas())if(capaEn(n,b))quita(n);L=L.filter(x=>x.id!==b.id);sel='';guarda();msVivoRepasa();mesaPanelRender();pinta();});return;}
  else if(a==='tira'){const T=TablasCat.enCat(ttTodas(),'botin'),t=T.find(x=>x.id===UI.tabla)||TablasCat.alguna(T);if(!t)return;
    const r=ttSaca(t),x=deTexto(r.t),p=/ de (\d[\d .]*\s*p[cpeot]t?)$/.exec(r.n);if(p)for(const y of x.obj)if(!y.p)y.p=p[1];   // «Obras de arte de 25 po»
    if(!x.obj.length&&!hayMon(x.mon)){toast('Ha salido: '+r.t,5000);return;}
    const n=mete(b,x);if(!n){toast('Un botín tiene como mucho '+MAX_OBJ+' objetos',4000);return;}toast('Ha salido: '+r.t,4000);cambia(n);return;}
  else if(o&&a==='ver'){cambia({...b,obj:b.obj.map(x=>x===o?{...x,ver:!x.ver}:x)});return;}
  else if(o&&a==='quitaobj'){cambia({...b,obj:b.obj.filter(x=>x!==o)});return;}
  pinta();
}

/* ---------- lo que piden el estudio de la mesa y los paneles de ventanas ---------- */
const capa=c=>{const b=de(c.bid);return b?aMesa(b,quien):null;};
const nombre=id=>{const b=de(id);return b?titulo(b):'';};
const inspector=c=>{carga();const b=de(c.bid);
  return '<p class="hint">Un cofre o una bolsa que se abre delante de los jugadores. Lo que hay dentro se prepara y se reparte en su ventana.</p>'
    +'<label class="f">Qué botín<select data-msf="bid">'+(b?'':'<option value="" selected>Ninguno</option>')+L.map(x=>'<option value="'+x.id+'"'+(x===b?' selected':'')+'>'+esc(titulo(x))+'</option>').join('')+'</select></label>'
    +'<div class="ms-acts">'+(b?bt('abrir',ic('box')+' Preparar y repartir','data-id="'+b.id+'"')+bt('abre',(b.abierto?'Cerrar ':'Abrir ')+EL[b.cont],'data-id="'+b.id+'" aria-pressed="'+b.abierto+'"'):bt('abrir',ic('box')+' Preparar uno'))+'</div>';};
/* los botones de una ventana de mesa que enseña un botín: abrirlo sin entrar en ningún sitio, y su ventana */
function mandos(n){const c=capaEn(n),b=c&&de(c.bid);return b?bt('abre',(b.abierto?'Cerrar ':'Abrir ')+EL[b.cont],'data-id="'+b.id+'"')+(ataca(b)?venceHTML(b):'')+bt('abrir','Repartir el botín','data-id="'+b.id+'"'):'';}
function inicia(){
  if(!window.__AppShell||!window.__AppShell.mesa||window.__Botin)return;
  document.addEventListener('click',e=>{const b=e.target instanceof Element&&e.target.closest('[data-bt]');if(b&&!b.disabled)hace(b.dataset.bt,b.dataset.id);});
  document.addEventListener('hdm-mesa',()=>{if(dlg&&!dlg.contains(document.activeElement))pinta();});
  window.__Botin={abre,capa,nombre,inspector,mandos,actual:()=>act().id};
  msVivoRepasa();mesaPanelRender();if(MS.capas.some(c=>c.tipo==='botin')&&$('#ms-insp')&&$('#ms-insp').innerHTML){msOv();msInsp();}
}
export {inicia};
