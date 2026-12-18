import '../combate/combate-render.js';
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import {cTpl} from '../compendio/bestiario-datos.js';
import {state} from '../combate/estado-combate.js';
import {esAliada,fac,getAny,muerta,toast} from '../combate/combate.js';
import {msBarra,msBiblio,msInsp,msOv} from './mesa-estudio-inspector.js';
import {_set_mesaEscIni,mesaEscIni} from './mesa-estudio-acciones.js';
import {mesaFijaEnvia,mtD,mtFijaDe,mtFijaId,mtFocoFijo,mtVentanasFijas} from '../combate/mapas-tacticos.js';
import {cpCartaImg,cpGet,cpName} from '../campana/campana-datos.js';
import {PJC,pjCargado,pjLoad} from '../personajes/personajes-motor.js';
import {pjCls,pjCol} from '../personajes/personajes.js';
import {pjCA} from '../personajes/ficha-completa.js';
import {evFmt} from '../campana/eventos.js';
var mesaWasActive=false;
/* cuentas atrás sueltas: trampa, puzle, decisión con límite de tiempo. Viven aparte del combate: cambiar de combate no las borra. */
var CUL=[];try{CUL=Cuentas.normLista(JSON.parse(Store.get('mesa-cuentas-v1')||'[]'));}catch{}
function cuSave(){try{Store.set('mesa-cuentas-v1',JSON.stringify(CUL));}catch{}}
function mesaCuentasHTML(){
  const now=Date.now(),L=CUL;
  return '<h3>'+esc(T('Cuentas atrás'))+'</h3>'
   +(L.length?'<ul class="mpcu">'+L.map(c=>'<li><div class="mpcun"><b>'+esc(c.n)+'</b><span class="evclock" data-cuenta-t="'+esc(c.id)+'">'+evFmt(Cuentas.restante(c,now))+'</span></div><div class="mpbtns">'
      +'<button type="button" class="btn sm" data-mp="cplay" data-id="'+esc(c.id)+'">'+esc(c.corre?T('Pausar'):T('Iniciar'))+'</button>'
      +'<button type="button" class="btn sm ghost" data-mp="creset" data-id="'+esc(c.id)+'">'+esc(T('Reiniciar'))+'</button>'
      +'<button type="button" class="btn sm'+(c.mesa?' primary':'')+'" data-mp="cshow" data-id="'+esc(c.id)+'" aria-pressed="'+c.mesa+'">'+esc(c.mesa?T('En la mesa'):T('Mostrar en la mesa'))+'</button>'
      +'<button type="button" class="btn sm ghost" data-mp="cdel" data-id="'+esc(c.id)+'" aria-label="'+esc(T('Quitar'))+'">×</button></div></li>').join('')+'</ul>':'')
   +'<div class="mpbtns"><input id="mp-cn" placeholder="'+esc(T('Nombre (trampa, puzle…)'))+'" maxlength="60" style="flex:1 1 130px"><input id="mp-cm" type="number" min="0.5" step="0.5" placeholder="'+esc(T('Minutos'))+'" style="width:84px"><button type="button" class="btn sm" data-mp="cnew">'+esc(T('Añadir'))+'</button></div>';
}
function cuentaAct(a,id){
  const now=Date.now(),i=CUL.findIndex(c=>c.id===id);if(i<0)return;let c=CUL[i];
  if(a==='cdel')CUL.splice(i,1);
  else{if(a==='cplay')c=c.corre?Cuentas.pausar(c,now):Cuentas.iniciar(c,now);else if(a==='creset')c=Cuentas.reiniciar(c);else if(a==='cshow')c={...c,mesa:!c.mesa};CUL[i]=c;}
  cuSave();cuentasMesa();
}
/* las cuentas que se enseñan: las marcadas para la mesa y las que son la cuenta de una capa visible de la escena */
const cuVis=()=>CUL.filter(c=>c.mesa||MS.capas.some(l=>l.visible&&l.tipo==='cuentas'&&l.cid===c.id));
const cuParaMesa=()=>Cuentas.paraMesa(cuVis().map(c=>({...c,mesa:true})),Date.now()).map((x,i)=>({...x,id:cuVis()[i].id}));
function cuentasMesa(){const S=window.__AppShell;mesaPanelRender();if(S&&S.mesa)S.mesa.enviar({tipo:'cuentas',lista:cuParaMesa()});msVivasPrev();}
/* la cuenta atrás de una capa vive en la lista de cuentas; si falta (plantilla, copia), se crea */
function msCuenta(c){
  let q=CUL.find(x=>x.id===c.cid);
  if(!q){if(CUL.length>=Cuentas.MAX)return null;q=Cuentas.nueva(c.nombre||T('Cuenta atrás'),Math.round((c.min||5)*60));c.cid=q.id;CUL.push(q);cuSave();}
  return q;
}
function msCuentaSync(c,k){
  const q=msCuenta(c);if(!q)return;const i=CUL.indexOf(q);
  CUL[i]=k==='min'?{...Cuentas.reiniciar(q),seg:Math.max(1,Math.round(c.min*60))}:{...q,n:c.nombre||T('Cuenta atrás')};
  cuSave();cuentasMesa();
}
var cuUlt=0;
setInterval(()=>{
  if(!state||!CUL||!CUL.length)return;
  const now=Date.now(),r=Cuentas.actualizar(CUL,now);
  if(r.terminadas.length){CUL=r.lista;cuSave();for(const id of r.terminadas){const c=CUL.find(x=>x.id===id);if(c)toast(T('¡Tiempo!')+' '+c.n,8000);}cuentasMesa();}
  document.querySelectorAll('[data-cuenta-t]').forEach(s=>{const c=CUL.find(x=>x.id===s.dataset.cuentaT);if(c)s.textContent=evFmt(Cuentas.restante(c,now));});
  if(window.__AppShell&&cuVis().some(c=>c.corre))cuentasMesa();
  if(CUL.some(c=>c.corre)&&now-cuUlt>10000){cuUlt=now;CUL=CUL.map(c=>c.corre?Cuentas.iniciar(Cuentas.pausar(c,now),now):c);cuSave();}
},1000);
/* panel de la mesa: qué se está enviando y cómo pararlo */
function mesaPanelEl(){let p=$('#mesapanel');if(!p){p=document.createElement('div');p.id='mesapanel';p.className='mesapanel';p.setAttribute('role','dialog');p.setAttribute('aria-label',T('Ventana de mesa'));p.hidden=true;document.body.append(p);
  p.addEventListener('click',e=>{const b=e.target.closest('[data-mp]');if(b)mesaPanelAct(b.dataset.mp,b.dataset.id);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!p.hidden){p.hidden=true;}});
  document.addEventListener('mousedown',e=>{if(!p.hidden&&!e.target.closest('#mesapanel,.sbmesa,[data-ms="popover"]'))p.hidden=true;});}
  return p;}
function mesaPanelToggle(){const p=mesaPanelEl();p.hidden=!p.hidden;if(!p.hidden)mesaPanelRender();}
/* el contenido del panel de la mesa: lo pinta el panel flotante (#mesapanel) y la nota «Pantalla de mesa» del tablero (js/solo-app/tablero.js) */
function mesaPanelRender(){
  msEstado();
  const p=$('#mesapanel');if(p&&!p.hidden)p.innerHTML=mesaPanelHTML();
  document.dispatchEvent(new CustomEvent('hdm-mesa'));   // el tablero repinta su nota, si la tiene a la vista
}
function mesaPanelHTML(){
  const E=mesaEst;
  const que=!E.abierta?T('La ventana de mesa está cerrada'):E.que==='iniciativa'?T('Orden de iniciativa')+(E.congelado?' ('+T('congelado')+')':''):E.que==='escena'?T('Escena')+(E.titulo?': '+E.titulo:''):E.que==='imagen'?T('Imagen')+(E.titulo?': '+E.titulo:''):E.que==='aviso'?T('Aviso')+(E.titulo?': '+E.titulo:''):T('Nada (pantalla en negro)');
  return '<h3>'+esc(T('Ventana de mesa'))+'</h3><p class="mpstate"><span>'+esc(T('En la mesa'))+'</span><b>'+esc(que)+'</b></p>'
   +'<div class="mpbtns">'
   +'<button type="button" class="btn sm" data-mp="limpiar"'+(E.abierta?'':' disabled')+'>'+esc(T('Limpiar la mesa'))+'</button>'
   +(E.abierta&&E.que==='iniciativa'?'<button type="button" class="btn sm" data-mp="congelar">'+esc(E.congelado?T('Reanudar'):T('Dejar de actualizar'))+'</button>':'')
   +(E.abiertas&&E.abiertas.length>1?'<button type="button" class="btn sm'+(E.abiertas.every(k=>mesaVent(k).telon)?' primary':'')+'" data-mp="telon" data-id="todas">'+esc(E.abiertas.every(k=>mesaVent(k).telon)?T('Subir el telón en todas'):T('Bajar el telón en todas'))+'</button>':'')
   +'<button type="button" class="btn sm" data-mp="vabrir" data-id="'+(()=>{let n=1;while((E.abiertas||[]).includes(n)&&n<8)n++;return n;})()+'">'+esc(T('Abrir otra ventana'))+'</button>'
   +'</div><label class="f">'+esc(T('Texto del telón'))+'<input id="mp-tt" maxlength="80" value="'+esc((()=>{try{return Store.get('mesa-telon-t')||'';}catch{return '';}})())+'" placeholder="'+esc(T('Empezamos enseguida'))+'"></label>'
   +mesaVentanasHTML()
   +mesaCuentasHTML();
}
function mesaVentanasHTML(){
  const ab=mesaEst.abiertas||[];if(!ab.length)return '';
  return '<h3>'+esc(T('Ventanas'))+'</h3><ul class="mpcu">'+ab.map(n=>{const v=mesaVent(n);
    return '<li><div class="mpcun"><b>'+esc(T('Ventana')+' '+n)+'</b><span>'+esc(v.que==='escena'?(v.titulo||T('Escena')):v.que==='nada'?T('Vacía'):v.que==='iniciativa'?T('Orden de iniciativa'):v.que==='imagen'?T('Imagen'):T('Aviso'))+'</span></div><div class="mpbtns">'
     +'<button type="button" class="btn sm'+(v.telon?' primary':'')+'" data-mp="telon" data-id="'+n+'" aria-pressed="'+!!v.telon+'">'+esc(v.telon?T('Subir el telón'):T('Bajar el telón'))+'</button>'
     +'<button type="button" class="btn sm ghost" data-mp="vcerrar" data-id="'+n+'">'+esc(T('Cerrar'))+'</button></div></li>';}).join('')+'</ul>';
}
function mesaPanelAct(a,id){
  const S=window.__AppShell;if(!S||!S.mesa)return;const E=mesaEst;
  if(a==='limpiar'){mesaIni=false;E.que='nada';E.congelado=false;for(let n=2;n<=8;n++)mesaVent(n).que='nada';S.mesa.enviar({tipo:'limpiar',ventana:'todas'});}
  else if(a==='congelar'){E.congelado=!E.congelado;if(!E.congelado)mesaSendIni(false);}
  else if(a==='abrir')S.mesa.abrir();
  else if(a==='telon'){mesaTelon(id==='todas'?'todas':(+id||1));return;}
  else if(a==='vabrir'){S.mesa.abrir(+id||1);}
  else if(a==='vcerrar'){S.mesa.cerrar(+id||1);if((+id||1)===1){mesaIni=false;E.que='nada';E.congelado=false;}else mesaVent(+id).que='nada';}
  else if(a==='cnew'){const n=($('#mp-cn')||{}).value||'',m=parseFloat((($('#mp-cm')||{}).value||'').replace(',','.'));
    if(!(m>0)){toast(T('Indica los minutos'));return;}if(CUL.length>=Cuentas.MAX){toast(T('Demasiadas cuentas atrás'));return;}
    CUL.push(Cuentas.nueva(n,Math.round(m*60)));cuSave();cuentasMesa();}
  else if(['cplay','creset','cshow','cdel'].includes(a)){cuentaAct(a,id);}
  else if(a==='cerrar'){S.mesa.cerrar();mesaIni=false;E.que='nada';E.congelado=false;}
  mesaPanelRender();
}
var mesaIni=false;
function mesaIniData(mapa){
  /* sin argumento, el mapa táctico en foco; con un id, ese mapa (el fijo de una ventana puede estar dormido) */
  const s=(mapa&&mapa!==state.mapaFoco&&mtD(mapa))||state,cur=s.active?s.order[s.turnIdx]:null;
  /* a la mesa solo va nombre, turno, caído, color de banda y token: nunca PG, CA, debilidades ni notas. Una criatura oculta va marcada y la ventana la enseña como «Enemigo oculto» */
  const lista=s.order.map(id=>{const c=s.creatures.find(x=>x.id===id);if(!c)return null;const m=cTpl(c);return {n:c.name,actual:id===cur,caido:c.hp<=0&&(!esAliada(c)||muerta(c)),color:fac(c.factionId).color,tok:(m&&typeof m.tok==='string'&&m.tok.length<=60000)?m.tok:'',oculto:!!c.oculto};}).filter(Boolean);
  return {tipo:'iniciativa',activo:!!s.active,ronda:s.active?s.round:0,lista,cuenta:Eventos.cuentaAtras(s.ev,Date.now())};
}
/* resumen del grupo para la mesa: solo cifras y nombres de los personajes de la campaña (nada de notas, registro ni datos del máster) */
function mesaGrupoData(){
  try{if(!pjCargado)pjLoad();}catch{}
  const lista=(PJC||[]).filter(f=>f&&f.estado!=='retirado').slice(0,8).map(f=>{
    const e=Ficha.espacios(f),su=f.slotsUsados||[];
    return {n:f.nombre,cls:pjCls(f),col:pjCol(f),
      pg:f.hp,max:Ficha.hpMax(f),tmp:f.temp||0,ca:pjCA(f).v||0,agot:f.agot||0,
      esp:e.slots.map((m,i)=>({lv:i+1,max:m,uso:su[i]||0})).filter(x=>x.max>0),
      pacto:e.pact?{nivel:e.pact.nivel,max:e.pact.n,uso:f.pactUsados||0}:null,
      rec:(f.recursos||[]).map(r=>({n:r.n,max:r.max,uso:r.uso}))};
  });
  return {tipo:'grupo',lista};
}
function msGrupoResumen(){const n=(mesaGrupoData().lista||[]).length;return n?T('Ahora mismo: ')+n+' '+T(n===1?'personaje en la campaña':'personajes en la campaña'):T('La campaña aún no tiene personajes: crea uno en la sección Personajes.');}
const msGrupoOn=()=>MS.capas.some(c=>c.visible&&c.tipo==='grupo');
function mesaGrupoSend(){const S=window.__AppShell;if(S&&S.mesa&&(mesaEst.abierta||Object.values(mesaEst.otras||{}).some(v=>v&&v.abierta))&&msGrupoOn())S.mesa.enviar({...mesaGrupoData(),ventana:'todas'});}
var mesaEst={abierta:false,que:'nada',titulo:'',congelado:false,telon:false,abiertas:[],otras:{}};
/* ventana 1 = mesaEst; las demás (2 a 8) guardan su propio estado en mesaEst.otras */
const mesaVent=n=>n===1?mesaEst:(mesaEst.otras[n]??={abierta:false,que:'nada',titulo:'',telon:false});
const msEstV=()=>mesaVent(MS.vent);
/* telón: tapa la mesa con la animación del d20 y un texto, para cambiar cosas sin que los jugadores lo vean */
function mesaTelon(n){
  const S=window.__AppShell;if(!S||!S.mesa)return;n=n||MS.vent;
  /* «todas»: si alguna ventana abierta no tiene el telón bajado, se bajan todas; si no, se suben todas */
  const ab=mesaEst.abiertas||[],todas=n==='todas',on=todas?ab.some(k=>!mesaVent(k).telon):!mesaVent(n).telon;
  if(todas){if(!ab.length)return;ab.forEach(k=>{mesaVent(k).telon=on;});}else mesaVent(n).telon=on;
  const i=document.querySelector('#mesapanel:not([hidden]) #mp-tt')||document.querySelector('.tn-mesa #mp-tt');let t=i?i.value:'';if(!i){try{t=Store.get('mesa-telon-t')||'';}catch{}}
  try{Store.set('mesa-telon-t',t);}catch{}
  S.mesa.enviar({tipo:'telon',activo:on,texto:t||T('Empezamos enseguida'),ventana:n});
  document.querySelectorAll('[data-ms="telon"]').forEach(b=>{const x=msEstV().telon;b.setAttribute('aria-pressed',x);b.textContent=x?T('Subir el telón'):T('Bajar el telón');});
  mesaPanelRender();
}
/* orden del mapa táctico en foco: si su mesa es «fija», va solo a su ventana; si «sigue», a las ventanas abiertas salvo las que otro mapa tiene fijadas (sin fijas, el mensaje es el de siempre) */
function mesaSendIni(abrir){const S=window.__AppShell;if(!S||!S.mesa)return;
  if(mtFocoFijo()){mesaFijaEnvia(state.mapaFoco,!!abrir);return;}
  if(mesaEst.congelado&&!abrir)return;
  const fj=mtVentanasFijas();S.mesa.enviar({...mesaIniData(),abrir:!!abrir,...(fj.length?{ventana:'todas',excepto:fj}:{})});}
/* ===== Estudio de la mesa: se prepara la escena (vista previa) y se envía a la ventana de los jugadores ===== */
const MS={amb:[],web:{prov:'freesound',q:'',res:null,est:'',claves:{},solo0:true,cargando:false},webSuena:-1,vent:1,otros:{},nombre:'',fondo:'#0b0a09',fondo2:'',ang:180,fnid:'',fajuste:'cubrir',aspecto:'16:9',prop:true,fundido:400,capas:[],sel:null,live:false,pl:[],q:'',listo:false};
const MS_DEF={imagen:{x:5,y:5,w:62,h:90},texto:{x:10,y:38,w:80,h:24},iniciativa:{x:70,y:5,w:27,h:90},mapa:{x:0,y:0,w:100,h:100},ambiente:{x:0,y:0,w:100,h:100},cuentas:{x:72,y:76,w:25,h:19},dados:{x:60,y:30,w:38,h:62},grupo:{x:2,y:4,w:96,h:92}};
const msId=()=>'c'+Math.random().toString(36).slice(2,9);
const msNum=(v,a,b,d)=>{const n=Number(v);return Number.isFinite(n)?Math.min(b,Math.max(a,n)):d;};
const msCol=(v,d)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:d;
function msNorm(c){
  if(!c||typeof c!=='object'||!MS_DEF[c.tipo])return null;
  const d=MS_DEF[c.tipo],o={tipo:c.tipo,id:/^[\w-]{1,40}$/.test(c.id||'')?c.id:msId(),x:msNum(c.x,-50,150,d.x),y:msNum(c.y,-50,150,d.y),w:msNum(c.w,1,200,d.w),h:msNum(c.h,1,200,d.h),visible:c.visible!==false,op:msNum(c.op,0,1,1)};
  if(c.tipo==='imagen'){o.nid=typeof c.nid==='string'?c.nid.slice(0,80):'';o.ajuste=c.ajuste==='cubrir'?'cubrir':'contener';o.titulo=String(c.titulo||'').slice(0,200);o.marco=!!c.marco;}
  if(c.tipo==='texto'){o.t=String(c.t??'').slice(0,2000);o.tam=msNum(c.tam,1,60,6);o.color=msCol(c.color,'#f1ece0');o.fondo=msCol(c.fondo,'');o.alin=['izq','centro','der'].includes(c.alin)?c.alin:'centro';o.fuente=['sans','serif','manuscrita'].includes(c.fuente)?c.fuente:'sans';o.negrita=!!c.negrita;}
  if(c.tipo==='ambiente'){const nm=s=>String(s||'').replace(/[\u0000-\u001f]/g,' ').slice(0,120),https=s=>/^https:\/\/[^\s"'<>\\]{4,480}$/.test(s||'')?s:'';
    o.visual=['url','archivo'].includes(c.visual)?c.visual:'';o.vurl=https(c.vurl);o.varchivo=nm(c.varchivo);o.mezcla=c.mezcla==='pantalla'?'pantalla':'normal';   // vídeo o imagen animada en bucle
    o.sonido=c.sonido===true;o.volumen=msNum(c.volumen,0,100,40);
    o.fuente=c.fuente==='archivo'?'archivo':'url';o.url=https(c.url);o.archivo=nm(c.archivo);o.credito=String(c.credito||'').replace(/[\u0000-\u001f]/g,' ').slice(0,200);}
  if(c.tipo==='iniciativa'){o.orient=c.orient==='h'?'h':'v';o.tokens=c.tokens!==false;}
  if(c.tipo==='grupo'){o.pg=c.pg!==false;o.esp=c.esp!==false;o.rec=c.rec!==false;o.ca=c.ca===true;o.cols=Math.trunc(msNum(c.cols,0,4,0));}
  if(c.tipo==='mapa'){o.fondo=msCol(c.fondo,'#2b2f26');o.nid=typeof c.nid==='string'?c.nid.slice(0,80):'';o.ajuste=c.ajuste==='contener'?'contener':'cubrir';o.cuad=c.cuad!==false;o.cuadColor=msCol(c.cuadColor,'#ffffff');o.cuadOp=msNum(c.cuadOp,0.05,1,0.3);
    o.celda=msNum(c.celda,0.5,20,2.5);o.pantalla=msNum(c.pantalla,15,600,122);o.offx=msNum(c.offx,0,1,0);o.offy=msNum(c.offy,0,1,0);
    o.tokens=(Array.isArray(c.tokens)?c.tokens:[]).slice(0,60).map(msNormTok).filter(Boolean);}
  if(c.tipo==='cuentas'){o.cid=/^[a-z0-9]{1,24}$/i.test(c.cid||'')?c.cid:'';o.nombre=String(c.nombre??'').replace(/[\u0000-\u001f]/g,' ').slice(0,60);o.min=msNum(c.min,0.5,1440,5);o.fin=c.fin==='quitar'?'quitar':'mantener';}
  if(c.tipo==='dados'){o.fondo=c.fondo===''?'':msCol(c.fondo,'#1d3a2b');o.color=msCol(c.color,'#b3262d');o.escala=msNum(c.escala,2,12,8);o.limpia=msNum(c.limpia,0,120,10);}
  return o;
}
function msNormTok(t){
  if(!t||typeof t!=='object')return null;
  return {id:/^[\w-]{1,40}$/.test(t.id||'')?t.id:msId(),x:msNum(t.x,-10,400,0),y:msNum(t.y,-10,400,0),tam:msNum(t.tam,0.5,8,1),n:String(t.n??'').replace(/[\u0000-\u001f]/g,' ').slice(0,40),color:msCol(t.color,'#888888'),
    cid:/^[\w-]{1,40}$/.test(t.cid||'')?t.cid:'',nid:typeof t.nid==='string'?t.nid.slice(0,80):'',oculto:!!t.oculto};
}
function msNormEsc(e){
  e=e&&typeof e==='object'?e:{};const ids=new Set(),capas=[];
  for(const c of (Array.isArray(e.capas)?e.capas:[]).slice(0,40)){const o=msNorm(c);if(!o)continue;if(ids.has(o.id))o.id=msId();ids.add(o.id);capas.push(o);}
  return {nombre:String(e.nombre||'').slice(0,80),fondo:msCol(e.fondo,'#0b0a09'),fondo2:msCol(e.fondo2,''),ang:msNum(e.ang,0,360,180),fnid:typeof e.fnid==='string'?e.fnid.slice(0,80):'',fajuste:e.fajuste==='contener'?'contener':'cubrir',aspecto:['16:9','auto','21:9','16:10','4:3'].includes(e.aspecto)?e.aspecto:'16:9',fundido:msNum(e.fundido,0,3000,400),capas};
}
function msLoad(){
  try{Object.assign(MS,msNormEsc(JSON.parse(Store.get('mesa-estudio-v1')||'null')));}catch{}
  try{const v=JSON.parse(Store.get('mesa-estudio-ventanas')||'null')||{};MS.vent=Number.isInteger(v.vent)&&v.vent>=1&&v.vent<=8?v.vent:1;MS.otros={};
    for(const [k,e] of Object.entries(v.otros&&typeof v.otros==='object'?v.otros:{})){const n=+k;if(Number.isInteger(n)&&n>=1&&n<=8&&n!==MS.vent)MS.otros[n]=msNormEsc(e);}}catch{MS.vent=1;MS.otros={};}
  try{const p=JSON.parse(Store.get('mesa-plantillas-v1')||'[]');MS.pl=(Array.isArray(p)?p:[]).filter(x=>x&&typeof x.id==='string'&&x.esc).slice(0,50).map(x=>({id:x.id.slice(0,40),nombre:String(x.nombre||'').slice(0,80),esc:msNormEsc(x.esc)}));}catch{MS.pl=[];}
  if(!MS.capas.some(c=>c.id===MS.sel))MS.sel=null;
}
const msSnap=()=>({nombre:MS.nombre,fondo:MS.fondo,fondo2:MS.fondo2,ang:MS.ang,fnid:MS.fnid,fajuste:MS.fajuste,aspecto:MS.aspecto,fundido:MS.fundido,capas:MS.capas});
const msSave=()=>{try{Store.set('mesa-estudio-v1',JSON.stringify(msSnap()));Store.set('mesa-estudio-ventanas',JSON.stringify({vent:MS.vent,otros:MS.otros}));}catch{}};
const msPlSave=()=>{try{Store.set('mesa-plantillas-v1',JSON.stringify(MS.pl));}catch{}};
const msApp=()=>!!(window.__AppShell&&window.__AppShell.mesa);
const msVivo=()=>msApp()&&msEstV().abierta&&msEstV().que==='escena';
const msCapa=id=>MS.capas.find(c=>c.id===id)||null;
const msSelC=()=>msCapa(MS.sel);
function msEj(){return [
  [T('Imagen a pantalla completa'),{fondo:'#000000',capas:[{tipo:'imagen',x:0,y:0,w:100,h:100}]}],
  [T('Imagen con el orden de iniciativa'),{capas:[{tipo:'imagen',x:2,y:4,w:66,h:92},{tipo:'iniciativa',x:71,y:4,w:27,h:92}]}],
  [T('Cartel: título e imagen'),{capas:[{tipo:'texto',x:5,y:3,w:90,h:14,t:T('Título'),tam:9,fuente:'serif',negrita:true},{tipo:'imagen',x:15,y:20,w:70,h:76,marco:true}]}],
  [T('Texto sobre fondo liso'),{fondo:'#14110d',capas:[{tipo:'texto',x:10,y:20,w:80,h:60,t:T('Escribe aquí el texto'),tam:7,fuente:'serif'}]}],
];}
const msNom=c=>{
  if(c.tipo==='imagen'){const it=c.nid&&cpGet(c.nid);return c.titulo||(it?cpName(it):T('Zona de imágenes'));}
  if(c.tipo==='texto')return (c.t||'').replace(/\s+/g,' ').trim().slice(0,28)||T('Texto');
  if(c.tipo==='dados')return T('Bandeja de dados');
  if(c.tipo==='grupo')return T('Resumen del grupo');
  if(c.tipo==='mapa')return T('Mapa de combate');
  if(c.tipo==='ambiente')return T('Ambiente');
  if(c.tipo==='cuentas')return c.nombre||T('Cuentas atrás');
  return c.tipo==='iniciativa'?T('Orden de iniciativa'):T('Cuentas atrás');
};
const msCartas=new Map();
/* un lugar con mapa marcado «apto para combate» se ofrece en la pantalla con ese mapa (no con su retrato) */
const msCombate=i=>!!(i&&i.tipo==='lugar'&&i.mapa&&i.campos&&i.campos.combate);
function msSrc(nid){
  const it=nid&&cpGet(nid);if(!it)return '';
  if(msCombate(it))return it.mapa;
  if(it.img)return it.img;
  if(it.tipo==='handout'&&it.texto){const k=it.id+'|'+it.nombre+'|'+it.texto;if(!msCartas.has(k)){if(msCartas.size>8)msCartas.clear();msCartas.set(k,cpCartaImg(it));}return msCartas.get(k);}
  return '';
}
function msEscena(prev){
  const capas=[];
  for(const c of MS.capas){
    if(!c.visible)continue;
    const o={...c};
    if(c.tipo==='cuentas')msCuenta(c);
    if(c.tipo==='imagen'){delete o.nid;o.src=msSrc(c.nid);if(!o.src)continue;}
    if(c.tipo==='mapa'){o.src=c.nid?msSrc(c.nid):'';delete o.nid;o.tokens=c.tokens.map(msTokRes).filter(Boolean);}
    capas.push(o);
  }
  return {tipo:'escena',nombre:MS.nombre,fondo:MS.fondo,fondo2:MS.fondo2,ang:MS.ang,fsrc:MS.fnid?msSrc(MS.fnid):'',fajuste:MS.fajuste,aspecto:MS.aspecto,fundido:prev?0:MS.fundido,capas};
}
/* ficha del mapa lista para enviar: si sigue al combate toma de ahí nombre, banda, token y si está oculta (la ventana descarta las ocultas).
   La criatura se busca en todos los mapas tácticos (getAny), no solo en el que está en foco. */
function msTokRes(t){
  let n=t.n,color=t.color,src='',oculto=!!t.oculto;
  if(t.cid){const k=getAny(t.cid);if(!k)return null;const m=cTpl(k);n=k.name;color=fac(k.factionId).color;src=(m&&typeof m.tok==='string'?m.tok:'');oculto=!!k.oculto;}
  else if(t.nid)src=msMini(msSrc(t.nid));
  return {id:t.id,x:t.x,y:t.y,tam:t.tam,n,color,src,oculto};
}
const msMiniC=new Map();
/* las imágenes grandes de la galería se reducen a 256 px para que viajen como ficha */
function msMini(src){
  if(!src)return '';if(src.length<=60000)return src;if(msMiniC.has(src))return msMiniC.get(src);msMiniC.set(src,'');
  const im=new Image();im.onload=()=>{const s=256,cv=document.createElement('canvas');cv.width=cv.height=s;const r=Math.min(im.width,im.height);cv.getContext('2d').drawImage(im,(im.width-r)/2,(im.height-r)/2,r,r,0,0,s,s);msMiniC.set(src,cv.toDataURL('image/webp',.82));msPrev();};
  im.src=src;return '';
}
const msMapaCombate=()=>!!(MS.capas&&MS.capas.some(c=>c.visible&&c.tipo==='mapa'&&c.tokens.some(t=>t.cid)));
/* vista previa: la propia página de la mesa dentro de un marco, que recibe lo mismo que la ventana real */
let msPT=0;
function msPrev(){
  clearTimeout(msPT);
  msPT=setTimeout(()=>{const f=$('#ms-prev');if(!f||!f.contentWindow||!MS.listo)return;const w=f.contentWindow,o=location.origin;
    w.postMessage(msEscena(true),o);msVivasPrev();},60);
}
function msVivasPrev(){
  const f=$('#ms-prev');if(!f||!f.contentWindow||!MS.listo)return;const w=f.contentWindow,o=location.origin;
  try{w.postMessage(mesaIniData(mtFijaId(MS.vent)),o);w.postMessage({tipo:'cuentas',lista:cuParaMesa()},o);if(msGrupoOn())w.postMessage(mesaGrupoData(),o);}catch{}
}
window.addEventListener('message',e=>{const f=$('#ms-prev');if(f&&e.source===f.contentWindow&&e.origin===location.origin&&e.data&&e.data.mesaListo){MS.listo=true;msPrev();}});
setInterval(()=>{const v=$('#mm-pantalla');if(v&&!v.closest('[hidden]')&&MS.capas.some(c=>c.visible&&(c.tipo==='iniciativa'||c.tipo==='cuentas'||c.tipo==='grupo')))msVivasPrev();},1000);
/* una ficha arrastrada en la vista previa vuelve aquí con su nueva casilla */
window.addEventListener('message',e=>{const f=$('#ms-prev'),d=e.data&&e.data.mesaToken;if(!f||e.source!==f.contentWindow||e.origin!==location.origin||!d)return;
  const c=msCapa(d.capa),t=c&&c.tipo==='mapa'&&c.tokens.find(x=>x.id===d.id);if(!t||!Number.isFinite(d.x)||!Number.isFinite(d.y))return;
  t.x=msNum(d.x,-10,400,t.x);t.y=msNum(d.y,-10,400,t.y);msSave();msPrev();msLive();if(MS.sel===c.id)msInsp();});
/* envío a la mesa */
function msEnviar(rapido){
  const S=window.__AppShell;if(!S||!S.mesa)return;
  const e=msEscena(false);if(rapido)e.fundido=0;
  const estabaAbierta=!!msEstV().abierta;
  e.ventana=MS.vent;S.mesa.enviar(e);
  if(!estabaAbierta){/* la ventana se abre con el telón bajado: los jugadores ven el mensaje hasta que lo subas */
    const ti=$('#mp-tt');let tx=ti?ti.value:'';if(!ti){try{tx=Store.get('mesa-telon-t')||'';}catch{}}
    msEstV().telon=true;S.mesa.enviar({tipo:'telon',activo:true,texto:tx||T('Empezamos enseguida'),ventana:MS.vent});
    document.querySelectorAll('[data-ms="telon"]').forEach(b=>{b.setAttribute('aria-pressed','true');b.textContent=T('Subir el telón');});}
  const EV=msEstV();EV.que='escena';EV.titulo=MS.nombre;EV.abierta=true;
  if(MS.vent===1){mesaIni=false;mesaEst.congelado=false;}
  _set_mesaEscIni(MS.capas.some(c=>c.visible&&c.tipo==='iniciativa'));
  if(mesaEscIni){mesaSendIni(false);const g=mtFijaDe(MS.vent);if(g)mesaFijaEnvia(g.id,false,true);}   /* la ventana con un mapa fijo recibe el orden de ese mapa */
  mesaGrupoSend();
  cuentasMesa();msEstado();
}
function msLimpiar(){const S=window.__AppShell;if(!S||!S.mesa)return;if(MS.vent===1){mesaIni=false;_set_mesaEscIni(false);mesaEst.congelado=false;}msEstV().que='nada';S.mesa.enviar({tipo:'limpiar',ventana:MS.vent});msEstado();mesaPanelRender();}
let msLT=0;
function msLive(){if(!MS.live||!msVivo())return;clearTimeout(msLT);msLT=setTimeout(()=>msEnviar(true),250);}
function msCambio(){msSave();msPrev();msLive();}
/* cada ventana tiene su propia escena: al cambiar de pestaña se guarda la actual y se carga la de la otra */
function msVentana(n){
  n=Math.trunc(n);if(!(n>=1&&n<=8)||n===MS.vent)return;
  MS.otros[MS.vent]=msNormEsc(msSnap());
  Object.assign(MS,MS.otros[n]||msNormEsc({}));delete MS.otros[n];
  MS.vent=n;MS.sel=null;
  msBarra();msOv();msInsp();msBiblio();msEstado();msCambio();
}
const msVentLista=()=>[...new Set([1,MS.vent,...Object.keys(MS.otros).map(Number),...(mesaEst.abiertas||[])])].sort((a,b)=>a-b);
function msVentTabs(){
  const e=$('#ms-vents');if(!e)return;const L=msVentLista(),ab=mesaEst.abiertas||[];
  e.innerHTML=L.map(n=>'<button type="button" class="btn sm'+(n===MS.vent?' primary':' ghost')+'" data-ms="vent" data-n="'+n+'" aria-pressed="'+(n===MS.vent)+'" title="'+esc(ab.includes(n)?T('Ventana abierta'):T('Ventana cerrada'))+'">'+(ab.includes(n)?'● ':'')+esc(T('Ventana')+' '+n)+'</button>').join('')
    +(L.length<8?'<button type="button" class="btn sm ghost" data-ms="ventmas" title="'+esc(T('Añadir otra ventana'))+'" aria-label="'+esc(T('Añadir otra ventana'))+'">+</button>':'')
    +(MS.vent!==1?'<button type="button" class="btn sm ghost danger" data-ms="quitarwin" title="'+esc(T('Quitar esta ventana y su escena'))+'">✕ '+esc(T('Quitar ventana'))+' '+MS.vent+'</button>':'');
}
/* quita la ventana en uso (nunca la 1): cierra la real, olvida su escena y vuelve a la 1 */
async function msQuitarVent(){
  const n=MS.vent;if(n===1)return;
  if(!await Dlg.si(T('¿Quitar la ventana')+' '+n+'? '+T('Se cierra y se pierde su escena.'),{aceptar:T('Quitar'),peligro:true}))return;
  const S=window.__AppShell;if(S&&S.mesa&&S.mesa.cerrar)S.mesa.cerrar(n);
  msVentana(1);delete MS.otros[n];msSave();msVentTabs();
}
/* estado y barras */
function msEstado(){
  const st=$('#ms-st');if(!st)return;
  const E=msEstV();
  st.textContent=!E.abierta?T('La ventana de mesa está cerrada'):E.que==='escena'?T('En la mesa')+': '+(E.titulo||T('Escena')):E.que==='nada'?T('La mesa está vacía'):T('En la mesa')+': '+(E.que==='iniciativa'?T('Orden de iniciativa'):E.que==='imagen'?T('Imagen'):T('Aviso'));
  st.classList.toggle('vivo',!!E.abierta&&E.que!=='nada');
  const ab=$('#ms-win');if(ab)ab.hidden=!E.abierta;
  const lm=$('#ms-limpiar');if(lm)lm.disabled=!E.abierta||E.que==='nada';
}
function msPlSel(){
  const s=$('#ms-pl');if(!s)return;
  s.innerHTML='<optgroup label="'+esc(T('Mis plantillas'))+'">'+(MS.pl.length?MS.pl.map(p=>'<option value="u:'+esc(p.id)+'">'+esc(p.nombre)+'</option>').join(''):'<option value="" disabled>'+esc(T('Ninguna todavía'))+'</option>')+'</optgroup>'
   +'<optgroup label="'+esc(T('Ejemplos'))+'">'+msEj().map((x,i)=>'<option value="e:'+i+'">'+esc(x[0])+'</option>').join('')+'</optgroup>';
  if(MS.pl.length)s.value='u:'+MS.pl[0].id;else s.value='e:0';
}
export function _set_CUL(v){return CUL=v;}
export function _set_mesaIni(v){return mesaIni=v;}
export function _set_mesaWasActive(v){return mesaWasActive=v;}
export {mesaWasActive,CUL,cuSave,mesaCuentasHTML,cuentaAct,cuVis,cuParaMesa,cuentasMesa,msCuenta,msCuentaSync,cuUlt,mesaPanelEl,mesaPanelToggle,mesaPanelRender,mesaPanelHTML,mesaVentanasHTML,mesaPanelAct,mesaIni,mesaIniData,mesaGrupoData,msGrupoResumen,msGrupoOn,mesaGrupoSend,mesaEst,mesaVent,msEstV,mesaTelon,mesaSendIni,MS,MS_DEF,msId,msNum,msCol,msNorm,msNormTok,msNormEsc,msLoad,msSnap,msSave,msPlSave,msApp,msVivo,msCapa,msSelC,msEj,msNom,msCartas,msCombate,msSrc,msEscena,msTokRes,msMiniC,msMini,msMapaCombate,msPT,msPrev,msVivasPrev,msEnviar,msLimpiar,msLT,msLive,msCambio,msVentana,msVentLista,msVentTabs,msQuitarVent,msEstado,msPlSel};
