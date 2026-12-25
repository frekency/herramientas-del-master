import '../combate/combate-render.js';
import {$,esc,ic} from '../nucleo/utilidades-iniciales.js';
import {pzDe,pzLista,pzNombre} from '../puzles/puzles-datos.js';
import {cTpl} from '../compendio/bestiario-datos.js';
import {state} from '../combate/estado-combate.js';
import {esAliada,esPNJ,fac,getAny,isPC,muerta,sinTurno,toast} from '../combate/combate.js';
import {msBarra,msBiblio,msInsp,msMarco,msOv} from './mesa-estudio-inspector.js';
import {_set_mesaEscIni,mesaEscIni} from './mesa-estudio-acciones.js';
import {mesaFijaEnvia,mtD,mtExiste,mtFijaDe,mtFijaId,mtFocoFijo,mtNombre,mtTam,mtVeNombre,mtVentanasFijas} from '../combate/mapas-tacticos.js';
import {_set_cpDirty,cpCartaImg,cpFlush,cpGet,cpName} from '../campana/campana-datos.js';
import {PJC,pjCargado,pjLoad} from '../personajes/personajes-motor.js';
import {pjCls,pjCol} from '../personajes/personajes.js';
import {pjCA} from '../personajes/ficha-completa.js';
import {evFmt} from '../campana/eventos.js';
import {mesaAbre,mesaCierra,mesaEnvia,mesaEsDisp,mesaMedida,mesaUltimo} from './mesa-envio.js';
import {scPub} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {tiradaLee} from '../dados/historial-tiradas.js';
import {PREFS} from '../nucleo/descansos-bloqueo-y-aspecto.js';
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
const cuVis=()=>CUL.filter(c=>c.mesa||[...MS.capas,...msVivas()].some(l=>l.visible&&l.tipo==='cuentas'&&l.cid===c.id));
const cuParaMesa=()=>Cuentas.paraMesa(cuVis().map(c=>({...c,mesa:true})),Date.now()).map((x,i)=>({...x,id:cuVis()[i].id}));
function cuentasMesa(){const S=window.__AppShell;mesaPanelRender();if(S&&S.mesa)mesaEnvia({tipo:'cuentas',lista:cuParaMesa()});msVivasPrev();}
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
  p.addEventListener('input',e=>{if(e.target.id==='mp-tt')try{Store.set('mesa-telon-t',e.target.value);}catch{}});   // el panel se repinta: el texto no se pierde
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!p.hidden){p.hidden=true;}});
  document.addEventListener('mousedown',e=>{if(!p.hidden&&!e.target.closest('#mesapanel,[data-bb="mesas"],[data-vt="panel"]'))p.hidden=true;});}
  return p;}
function mesaPanelToggle(){const p=mesaPanelEl();p.hidden=!p.hidden;if(!p.hidden){if(window.__Mandos)window.__Mandos.carga();mesaPanelRender();}return !p.hidden;}   // lo abre «Ventanas» en la barra baja (js/solo-app/barra-baja.js)
/* el contenido del panel de la mesa: lo pinta el panel flotante (#mesapanel) y la nota «Pantalla de mesa» del tablero (js/solo-app/tablero.js) */
function mesaPanelRender(){
  msEstado();
  const p=$('#mesapanel'),a=document.activeElement;if(p&&!p.hidden&&!(p.contains(a)&&a.matches('input,select')))p.innerHTML=mesaPanelHTML();   // sin borrar lo que se está escribiendo o eligiendo
  document.dispatchEvent(new CustomEvent('hdm-mesa'));   // el tablero repinta su nota, si la tiene a la vista
}
function mesaPanelHTML(){
  const E=mesaEst,ab=E.abiertas||[];
  return '<h3>'+esc(T('Ventanas de mesa'))+'</h3>'+(ab.length?mesaVentanasHTML():'<p class="mpcon">'+esc(T('No hay ninguna abierta'))+'</p>')
   +'<div class="mpbtns">'
   +'<button type="button" class="btn sm" data-mp="vabrir" data-id="'+(()=>{let n=1;while(ab.includes(n)&&n<8)n++;return n;})()+'">'+esc(ab.length?T('Abrir otra ventana'):T('Abrir una ventana'))+'</button>'
   +'<button type="button" class="btn sm" data-mp="disp">'+esc(T('Conectar un dispositivo (QR)…'))+'</button>'
   +(window.__Botin?'<button type="button" class="btn sm" data-bt="abrir" title="'+esc(T('Un cofre o una bolsa que se abre en la mesa y se reparte entre los personajes'))+'">'+ic('box')+' '+esc(T('Botín…'))+'</button>':'')
   +(window.__Pedir?'<button type="button" class="btn sm" data-pt="abrir" title="'+esc(T('Una tirada, una decisión del grupo o un reloj de progreso, en la ventana de los jugadores'))+'">'+ic('d20')+' '+esc(T('Pedir a los jugadores…'))+'</button>':'')
   +(window.__Moviles?'<button type="button" class="btn sm" data-mv="abrir" title="'+esc(T('Cada jugador ve su personaje en su móvil y recibe notas solo para él'))+'">'+ic('movil')+' '+esc(T('Móviles de los jugadores…'))+(n=>n?' <b>'+n+' '+esc(T(n===1?'respuesta nueva':'respuestas nuevas'))+'</b>':'')(window.__Moviles.porVer())+'</button>':'')
   +(E.abierta&&E.que==='iniciativa'?'<button type="button" class="btn sm" data-mp="congelar">'+esc(E.congelado?T('Reanudar'):T('Dejar de actualizar'))+'</button>':'')
   +(ab.length>1?'<button type="button" class="btn sm" data-mp="limpiar">'+esc(T('Limpiar todas'))+'</button><button type="button" class="btn sm'+(ab.every(k=>mesaVent(k).telon)?' primary':'')+'" data-mp="telon" data-id="todas">'+esc(ab.every(k=>mesaVent(k).telon)?T('Subir el telón en todas'):T('Bajar el telón en todas'))+'</button>':'')
   +'</div><label class="f">'+esc(T('Texto del telón'))+'<input id="mp-tt" maxlength="80" value="'+esc((()=>{try{return Store.get('mesa-telon-t')||'';}catch{return '';}})())+'" placeholder="'+esc(T('Empezamos enseguida'))+'"></label>'
   +(ab.length?'<h3>'+esc(T('Sonido de la mesa'))+'</h3>'+msSonidoHTML():'')+mesaCuentasHTML()+(window.__Momentos?window.__Momentos.panel():'')+(window.__Anteriormente?window.__Anteriormente.panel():'');   // los momentos del combate: js/solo-app/momentos.js
}
/* lo que se puede poner en una ventana desde cualquier pantalla de la app, sin ir a «Pantalla del máster»: el orden, el grupo y las escenas guardadas */
const MP_PON={orden:['Orden de iniciativa',()=>[{tipo:'iniciativa',x:15,y:4,w:70,h:92}]],grupo:['Vida y recursos del grupo',()=>[{tipo:'grupo',x:2,y:4,w:96,h:92}]],
  tactico:['Mapa táctico del combate',()=>[{tipo:'mapa',mt:'foco',x:0,y:0,w:100,h:100}]],tacorden:['Mapa táctico y orden',()=>[{tipo:'mapa',mt:'foco',x:0,y:0,w:80,h:100},{tipo:'iniciativa',x:81,y:3,w:18,h:94}]],
  ambos:['Orden y grupo',()=>[{tipo:'iniciativa',x:2,y:4,w:30,h:92},{tipo:'grupo',x:34,y:4,w:64,h:92}]]};
const mpPonHTML=n=>'<select data-mp-pon="'+n+'" aria-label="'+esc(T('Cambiar lo que enseña la ventana')+' '+n)+'"><option value="">'+esc(T('Cambiar lo que enseña…'))+'</option>'
  +Object.entries(MP_PON).map(([k,x])=>'<option value="'+k+'">'+esc(T(x[0]))+'</option>').join('')
  +(MS.pl.length?'<optgroup label="'+esc(T('Tus escenas'))+'">'+MS.pl.map(p=>'<option value="u:'+esc(p.id)+'">'+esc(p.nombre)+'</option>').join('')+'</optgroup>':'')
  +(L=>L.length?'<optgroup label="'+esc(T('Pantalla de carga, encima de lo que hay'))+'">'+L.map(p=>'<option value="c:'+esc(p.id)+'">'+esc(p.nombre)+'</option>').join('')+'</optgroup>':'')(MS.pl.filter(p=>p.esc.capas.some(esCarga)))+(L=>L.length?'<optgroup label="'+esc(T('Puzles'))+'">'+L.map(p=>'<option value="p:'+esc(p.id)+'">'+esc(pzNombre(p))+'</option>').join('')+'</optgroup>':'')(pzLista())+'<option value="nada">'+esc(T('Nada (vacía)'))+'</option></select>';
/* ---- pantalla de carga: tapa la escena mientras el máster narra una transición y, al quitarla, vuelve lo que había ---- */
const esCarga=c=>c.tipo==='carga',esAmb=c=>c.tipo==='ambiente'||esCarga(c);   // esAmb: las que llevan vídeo y sonido
/* pone sobre lo que enseña la ventana n la pantalla de carga de una escena guardada; sin escena puesta, la escena guardada entera */
function msCargaPon(n,id){
  const p=MS.pl.find(x=>x.id===id),c=p&&p.esc.capas.findLast(esCarga);if(!c)return;
  if(!mesaViva1(n)){mesaVivaEdita(n,null,{...JSON.parse(JSON.stringify(p.esc)),nombre:p.esc.nombre||p.nombre});return;}
  const misma=msMisma(n),V=MESA_VIVA[n].capas;
  mesaVivaEdita(n,L=>{const viva=L===V;if(!viva&&!misma)return;if(!L.some(x=>x.id===c.id)&&L.length>=40)return viva?false:undefined;
    for(const x of L)if(esCarga(x))x.visible=false;
    const i=L.findIndex(x=>x.id===c.id);if(i>=0)L.splice(i,1);L.push({...JSON.parse(JSON.stringify(c)),visible:true});});
}
/* las de la escena que enseña la ventana n: ponerlas y quitarlas sin tocar nada más. at(id): los atributos del botón */
const msCargasHTML=(n,at)=>((mesaViva1(n)||{capas:[]}).capas).filter(esCarga).map(c=>'<button type="button" class="btn sm'+(c.visible?' primary':'')+'" '+at(c.id)+' aria-pressed="'+c.visible+'">'+ic('compass')+' '+esc((c.visible?T('Quitar'):T('Poner'))+' «'+msNom(c)+'»')+'</button>').join('');
function msCargaVer(n,id){mesaVivaEdita(n,L=>{const c=L.find(x=>x.id===id);if(!c)return;const on=!c.visible;for(const x of L)if(esCarga(x))x.visible=false;c.visible=on;});mesaPanelRender();}
function mpPon(n,v){
  if(v.startsWith('c:'))msCargaPon(n,v.slice(2));
  else if(v.startsWith('p:'))msPuzlePon(n,v.slice(2));
  else if(v==='nada'){const e=mesaVent(n);if(n===1){mesaIni=false;mesaEst.congelado=false;}e.que='nada';e.titulo='';mesaEnvia({tipo:'limpiar',ventana:n});_set_mesaEscIni(msIniOn());}
  else{const p=v.startsWith('u:')?MS.pl.find(x=>x.id===v.slice(2)):null,x=MP_PON[v];
    if(p)mesaVivaEdita(n,null,{...JSON.parse(JSON.stringify(p.esc)),nombre:p.esc.nombre||p.nombre});else if(x)mesaVivaEdita(n,null,{nombre:T(x[0]),capas:x[1]()});}
  mesaPanelRender();
}
/* lo que mide el monitor de la ventana: de ahí sale que una casilla mida 2,5 cm de verdad. Lo dice el propio monitor; si no lo dice o se equivoca, se escribe aquí y se comprueba con la regla */
const mpMedHTML=n=>{const m=mesaMedida(n);return !m?'':'<p class="mpcon">'+esc((m.nombre||T('Monitor'))+' · '+m.w+' × '+m.h+(m.cm?'':' · '+T('no dice lo que mide: escríbelo para ver los mapas a tamaño real')))+'</p>'
  +'<div class="mpmed"><label>'+esc(T('Ancho de la imagen (cm)'))+' <input type="number" data-mp-ancho="'+n+'" min="10" max="600" step="0.1" value="'+(m.cm||'')+'"></label><button type="button" class="btn sm" data-mp="regla" data-id="'+n+'" title="'+esc(T('Enseña en esa ventana una barra que debe medir 10 cm; otra vez, la quita'))+'"'+(m.cm?'':' disabled')+'>'+esc(T('Ver una regla'))+'</button></div>';};
document.addEventListener('hdm-mesa-medida',()=>{mesaPanelRender();msMarco();if($('#ms-insp')&&$('#ms-insp').innerHTML&&MS.capas.some(c=>c.tipo==='mapa'))msPrev();});
document.addEventListener('change',e=>{const i=e.target.closest&&e.target.closest('input[data-mp-ancho]');if(i){const S=window.__AppShell;i.blur();if(S&&S.mesa&&S.mesa.ancho)S.mesa.ancho(+i.dataset.mpAncho,+i.value||0);return;}
  const s=e.target.closest&&e.target.closest('select[data-mp-pon]');if(!s)return;const v=s.value;s.blur();if(v)mpPon(+s.dataset.mpPon,v);});
function mesaVentanasHTML(){
  const ab=mesaEst.abiertas||[];if(!ab.length)return '';
  return '<ul class="mpcu">'+ab.map(n=>{const v=mesaVent(n),d=mesaEsDisp(n),i=d&&window.__Mandos?window.__Mandos.info(n):null;
    return '<li><div class="mpcun"><b>'+ic(d?'movil':'pantalla')+' '+esc(T('Ventana')+' '+n+(i&&i.nombre?' · '+i.nombre:''))+'</b><span>'+esc(mesaQue(n))+'</span></div>'
     +(i?'<p class="mpcon'+(i.con.length?' ok':'')+'">'+esc(i.con.length?T('Conectado')+': '+i.con.join(', '):T('Sin ningún dispositivo conectado'))+(i.modo==='ver'?'':' · '+esc(T('lo manejas tú')))+'</p>':'')
     +(d?'':mpMedHTML(n))+'<div class="mpbtns">'+mpPonHTML(n)+msCargasHTML(n,id=>'data-mp="carga" data-id="'+n+':'+esc(id)+'"')+(window.__Botin?window.__Botin.mandos(n):'')+(window.__Pedir?window.__Pedir.mandos(n):'')
     +'<button type="button" class="btn sm'+(v.telon?' primary':'')+'" data-mp="telon" data-id="'+n+'" aria-pressed="'+!!v.telon+'">'+esc(v.telon?T('Subir el telón'):T('Bajar el telón'))+'</button>'
     +(mesaEsDisp(n)?'<button type="button" class="btn sm" data-mp="vabrir" data-id="'+n+'">'+esc(T('Ver el QR'))+'</button>':'<button type="button" class="btn sm" data-mp="vabrir" data-id="'+n+'">'+esc(T('Traer al frente'))+'</button>')
     +'<button type="button" class="btn sm ghost" data-mp="vcerrar" data-id="'+n+'">'+esc(T('Cerrar'))+'</button></div></li>';}).join('')+'</ul>';
}
function mesaPanelAct(a,id){
  const S=window.__AppShell;if(!S||!S.mesa)return;const E=mesaEst;
  if(a==='limpiar'){mesaIni=false;E.que='nada';E.congelado=false;for(let n=2;n<=8;n++)mesaVent(n).que='nada';mesaEnvia({tipo:'limpiar',ventana:'todas'});}
  else if(a==='congelar'){E.congelado=!E.congelado;if(!E.congelado)mesaSendIni(false);}
  else if(a==='abrir')mesaAbre();
  else if(a==='telon'){mesaTelon(id==='todas'?'todas':(+id||1));return;}
  else if(a==='disp')document.dispatchEvent(new CustomEvent('hdm-mando-nuevo'));
  else if(a==='carga'){const i=id.indexOf(':');msCargaVer(+id.slice(0,i),id.slice(i+1));return;}
  else if(a==='regla'){if(S.mesa.regla)S.mesa.regla(+id||1);return;}
  else if(a==='vabrir'){mesaAbre(+id||1);}
  else if(a==='vcerrar'){mesaCierra(+id||1);if((+id||1)===1){mesaIni=false;E.que='nada';E.congelado=false;}else mesaVent(+id).que='nada';}
  else if(a==='cnew'){const n=($('#mp-cn')||{}).value||'',m=parseFloat((($('#mp-cm')||{}).value||'').replace(',','.'));
    if(!(m>0)){toast(T('Indica los minutos'));return;}if(CUL.length>=Cuentas.MAX){toast(T('Demasiadas cuentas atrás'));return;}
    CUL.push(Cuentas.nueva(n,Math.round(m*60)));cuSave();cuentasMesa();}
  else if(['cplay','creset','cshow','cdel'].includes(a)){cuentaAct(a,id);}
  else if(a==='anteriormente'){const p=$('#mesapanel');if(p)p.hidden=true;if(window.__Anteriormente)window.__Anteriormente.abre();return;}
  else if(a.startsWith('mom-')){if(window.__Momentos)window.__Momentos.accion(a.slice(4));return;}
  else if(a==='cerrar'){mesaCierra();mesaIni=false;E.que='nada';E.congelado=false;}
  mesaPanelRender();
}
var mesaIni=false;
/* malherida (a la mitad de su vida o menos, y en pie): lo único que la mesa sabe de la vida de una criatura, y solo como un tinte. Se apaga en «Momentos del combate» (js/solo-app/momentos.js) */
const mesaHerido=c=>!c.mnt&&c.hp>0&&c.hp<=c.maxHp/2&&!(PREFS&&PREFS.momentos&&PREFS.momentos.herido===false);
function mesaIniData(mapa){
  /* sin argumento, el mapa táctico en foco; con un id, ese mapa (el fijo de una ventana puede estar dormido) */
  const s=(mapa&&mapa!==state.mapaFoco&&mtD(mapa))||state,cur=s.active?s.order[s.turnIdx]:null;
  /* a la mesa solo va nombre, turno, caído, color de banda y token: nunca PG, CA, debilidades ni notas. Una criatura oculta va marcada y la ventana la enseña como «Enemigo oculto». Ni los transportes ni las monturas que llevan a alguien tienen línea propia: cuenta quien las monta */
  const lista=s.order.map(id=>{const c=s.creatures.find(x=>x.id===id);if(!c||s.active&&c.fuera||sinTurno(c,s))return null;const m=cTpl(c),oculto=!!c.oculto||tacTapada(s,c);return {n:c.name,actual:id===cur,caido:c.hp<=0&&(!esAliada(c)||muerta(c)),color:fac(c.factionId).color,tok:(m&&typeof m.tok==='string'&&m.tok.length<=60000)?m.tok:'',oculto,...(!oculto&&mesaHerido(c)?{herido:true}:{})};}).filter(Boolean);
  return {tipo:'iniciativa',activo:!!s.active,ronda:s.active?s.round:0,lista,cuenta:Eventos.cuentaAtras(s.ev,Date.now())};
}
/* resumen del grupo para la mesa: solo cifras y nombres de los personajes de la campaña (nada de notas, registro ni datos del máster) */
function mesaGrupoData(){
  try{if(!pjCargado)pjLoad();}catch{}
  const lista=(PJC||[]).filter(f=>f&&f.estado!=='retirado').slice(0,8).map(mesaPjData);
  return {tipo:'grupo',lista};
}
function mesaPjData(f){
    const e=Ficha.espacios(f),su=f.slotsUsados||[];
    return {id:f.id,n:f.nombre,cls:pjCls(f),col:pjCol(f),
      pg:f.hp,max:Ficha.hpMax(f),tmp:f.temp||0,ca:pjCA(f).v||0,agot:f.agot||0,
      esp:e.slots.map((m,i)=>({lv:i+1,max:m,uso:su[i]||0})).filter(x=>x.max>0),
      pacto:e.pact?{nivel:e.pact.nivel,max:e.pact.n,uso:f.pactUsados||0}:null,
      rec:(f.recursos||[]).map(r=>({id:r.id,n:r.n,max:r.max,uso:r.uso}))};
}
function msGrupoResumen(){const n=(mesaGrupoData().lista||[]).length;return n?T('Ahora mismo: ')+n+' '+T(n===1?'personaje en la campaña':'personajes en la campaña'):T('La campaña aún no tiene personajes: crea uno en la sección Personajes.');}
const msIniOn=()=>msVivas().some(c=>c.visible&&(c.tipo==='iniciativa'||c.tipo==='turno'));   // alguna ventana enseña el orden (o el cartel de turno) dentro de una escena
const msGrupoOn=()=>[...MS.capas,...msVivas()].some(c=>c.visible&&c.tipo==='grupo');
function mesaGrupoSend(){const S=window.__AppShell;if(S&&S.mesa&&(mesaEst.abierta||Object.values(mesaEst.otras||{}).some(v=>v&&v.abierta))&&msGrupoOn())mesaEnvia({...mesaGrupoData(),ventana:'todas'});}
var mesaEst={abierta:false,que:'nada',titulo:'',congelado:false,telon:false,abiertas:[],otras:{}};
/* ventana 1 = mesaEst; las demás (2 a 8) guardan su propio estado en mesaEst.otras */
const mesaVent=n=>n===1?mesaEst:(mesaEst.otras[n]??={abierta:false,que:'nada',titulo:'',telon:false});
const msEstV=()=>mesaVent(MS.vent);
/* Lo que está puesto en cada ventana: la escena tal como se envió (MS es el borrador que se prepara, que puede ir ya por otro sitio).
   msVivas: sus capas, de todas las ventanas abiertas que enseñan una escena */
const MESA_VIVA={};
const msVivas=()=>Object.keys(MESA_VIVA).flatMap(n=>{const v=mesaVent(+n);return v.abierta&&v.que==='escena'?MESA_VIVA[n].capas:[];});
const mesaViva1=n=>{const v=mesaVent(n);return v.abierta&&v.que==='escena'&&MESA_VIVA[n]||null;};
/* Cambia la escena puesta en la ventana n (desde un dispositivo o desde la propia ventana) sin enviar lo que el máster esté preparando: fn(capas) se aplica a lo
   que se ve y, si la capa sigue en el borrador, también a él (fn busca por id: si no está, no hace nada). esc: poner otra escena entera, sin tocar el borrador */
/* lo que se prepara para la ventana n es la misma escena que la que enseña: lo que se añada a una va también a la otra (si no, el siguiente «Enviar» lo quitaría) */
const msMisma=n=>{const b=n===MS.vent?MS:MS.otros[n],V=mesaViva1(n);return !!b&&!!V&&(b.capas.some(x=>V.capas.some(y=>y.id===x.id))||!b.capas.length&&!V.capas.length);};
function mesaVivaEdita(n,fn,esc=null,{telon=true}={}){
  if(!esc&&!mesaViva1(n))return false;
  const viva=esc?msNormEsc(esc):MESA_VIVA[n],bor=n===MS.vent?MS:MS.otros[n];
  if(fn&&fn(viva.capas)===false)return false;
  if(fn&&!esc&&bor)fn(bor.capas);
  const antes={...msSnap(),vent:MS.vent};
  Object.assign(MS,msNormEsc(viva),{vent:n});
  try{msEnviar(!esc,telon);}finally{Object.assign(MS,antes);}
  if(n===MS.vent&&!esc){msSave();msOv();if($('#ms-insp')&&$('#ms-insp').innerHTML)msInsp();msPrev();}else if(!esc)msSave();
  msEstado();return true;
}
/* telón: tapa la mesa con la animación del d20 y un texto, para cambiar cosas sin que los jugadores lo vean */
function mesaTelon(n){
  const S=window.__AppShell;if(!S||!S.mesa)return;n=n||MS.vent;
  /* «todas»: si alguna ventana abierta no tiene el telón bajado, se bajan todas; si no, se suben todas */
  const ab=mesaEst.abiertas||[],todas=n==='todas',on=todas?ab.some(k=>!mesaVent(k).telon):!mesaVent(n).telon;
  if(todas){if(!ab.length)return;ab.forEach(k=>{mesaVent(k).telon=on;});}else mesaVent(n).telon=on;
  const i=document.querySelector('#mesapanel:not([hidden]) #mp-tt')||document.querySelector('.tn-mesa #mp-tt');let t=i?i.value:'';if(!i){try{t=Store.get('mesa-telon-t')||'';}catch{}}
  try{Store.set('mesa-telon-t',t);}catch{}
  mesaEnvia({tipo:'telon',activo:on,texto:t||T('Empezamos enseguida'),ventana:n});
  document.querySelectorAll('[data-ms="telon"]').forEach(b=>{const x=msEstV().telon;b.setAttribute('aria-pressed',x);b.textContent=x?T('Subir el telón'):T('Bajar el telón');});
  mesaPanelRender();
}
/* orden del mapa táctico en foco: si su mesa es «fija», va solo a su ventana; si «sigue», a las ventanas abiertas salvo las que otro mapa tiene fijadas (sin fijas, el mensaje es el de siempre) */
function mesaSendIni(abrir){const S=window.__AppShell;if(!S||!S.mesa)return;
  if(mtFocoFijo()){mesaFijaEnvia(state.mapaFoco,!!abrir);return;}
  if(mesaEst.congelado&&!abrir)return;
  const fj=mtVentanasFijas();mesaEnvia({...mesaIniData(),abrir:!!abrir,...(fj.length?{ventana:'todas',excepto:fj}:{})});}
/* ===== Estudio de la mesa: se prepara la escena (vista previa) y se envía a la ventana de los jugadores ===== */
const MS={ver:'borrador',tab:'escena',vuelve:false,det:{},amb:[],web:{prov:'freesound',q:'',res:null,est:'',claves:{},solo0:true,cargando:false},webSuena:-1,vent:1,otros:{},mapaEl:false,nombre:'',fondo:'#0b0a09',fondo2:'',ang:180,fnid:'',fajuste:'cubrir',aspecto:'16:9',prop:true,fundido:400,capas:[],sel:null,live:false,pl:[],q:'',listo:false};
const MS_DEF={imagen:{x:5,y:5,w:62,h:90},texto:{x:10,y:38,w:80,h:24},iniciativa:{x:70,y:5,w:27,h:90},mapa:{x:0,y:0,w:100,h:100},ambiente:{x:0,y:0,w:100,h:100},cuentas:{x:72,y:76,w:25,h:19},dados:{x:60,y:30,w:38,h:62},grupo:{x:2,y:4,w:96,h:92},
  nota:{x:28,y:5,w:44,h:90},retrato:{x:34,y:8,w:32,h:80},turno:{x:24,y:80,w:52,h:17},tiradas:{x:72,y:52,w:26,h:44},carga:{x:0,y:0,w:100,h:100},botin:{x:0,y:0,w:100,h:100},puzle:{x:0,y:0,w:100,h:100},pide:{x:14,y:10,w:72,h:80}};
const msId=()=>'c'+Math.random().toString(36).slice(2,9);
const msNum=(v,a,b,d)=>{const n=Number(v);return Number.isFinite(n)?Math.min(b,Math.max(a,n)):d;};
const msCol=(v,d)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:d;
function msNorm(c){
  if(!c||typeof c!=='object'||!MS_DEF[c.tipo])return null;
  const d=MS_DEF[c.tipo],o={tipo:c.tipo,id:/^[\w-]{1,40}$/.test(c.id||'')?c.id:msId(),x:msNum(c.x,-50,150,d.x),y:msNum(c.y,-50,150,d.y),w:msNum(c.w,1,200,d.w),h:msNum(c.h,1,200,d.h),visible:c.visible!==false,op:msNum(c.op,0,1,1)};
  if(c.tipo==='imagen'){if(c.mapa===true)o.mapa=true;o.nid=typeof c.nid==='string'?c.nid.slice(0,80):'';o.ajuste=c.ajuste==='cubrir'?'cubrir':'contener';o.titulo=String(c.titulo||'').slice(0,200);o.marco=!!c.marco;}
  if(c.tipo==='texto'){o.t=String(c.t??'').slice(0,2000);o.tam=msNum(c.tam,1,60,6);o.color=msCol(c.color,'#f1ece0');o.fondo=msCol(c.fondo,'');o.alin=['izq','centro','der'].includes(c.alin)?c.alin:'centro';o.fuente=['sans','serif','manuscrita'].includes(c.fuente)?c.fuente:'sans';o.negrita=!!c.negrita;}
  if(esCarga(c)){o.nid=typeof c.nid==='string'?c.nid.slice(0,80):'';o.t=String(c.t??'').replace(/[\u0000-\u001f]/g,' ').slice(0,200);o.mov=['','izq','der'].includes(c.mov)?c.mov:'acercar';o.dado=c.dado!==false;o.unavez=c.unavez===true;}
  if(esAmb(c)){const nm=s=>String(s||'').replace(/[\u0000-\u001f]/g,' ').slice(0,120),https=s=>/^https:\/\/[^\s"'<>\\]{4,480}$/.test(s||'')?s:'';
    o.visual=['url','archivo'].includes(c.visual)?c.visual:'';o.vurl=https(c.vurl);o.varchivo=nm(c.varchivo);o.mezcla=c.mezcla==='pantalla'?'pantalla':'normal';   // vídeo o imagen animada en bucle
    o.sonido=c.sonido===true;o.volumen=msNum(c.volumen,0,100,40);
    o.fuente=c.fuente==='archivo'?'archivo':'url';o.url=https(c.url);o.archivo=nm(c.archivo);o.credito=String(c.credito||'').replace(/[\u0000-\u001f]/g,' ').slice(0,200);}
  if(c.tipo==='iniciativa'){o.orient=c.orient==='h'?'h':'v';o.tokens=c.tokens!==false;}
  if(c.tipo==='grupo'){o.pg=c.pg!==false;o.esp=c.esp!==false;o.rec=c.rec!==false;o.ca=c.ca===true;o.cols=Math.trunc(msNum(c.cols,0,4,0));}
  if(c.tipo==='mapa'){o.fondo=msCol(c.fondo,'#2b2f26');o.nid=typeof c.nid==='string'?c.nid.slice(0,80):'';o.ajuste=c.ajuste==='contener'?'contener':'cubrir';o.cuad=c.cuad!==false;o.cuadColor=msCol(c.cuadColor,'#ffffff');o.cuadOp=msNum(c.cuadOp,0.05,1,0.3);
    o.celda=msNum(c.celda,0.5,20,2.5);o.pantalla=msNum(c.pantalla,15,600,122);o.auto=c.auto===undefined?o.pantalla===122:!!c.auto;   // auto: la medida la da el monitor de la ventana (un mapa antiguo calibrado a mano conserva la suya)
    o.offx=msNum(c.offx,0,1,0);o.offy=msNum(c.offy,0,1,0);
    o.mt=c.mt==='foco'||/^[\w-]{1,40}$/.test(c.mt||'')?c.mt:'';   // el mapa táctico de Combate que enseña ('foco': el que esté en foco); vacío, un mapa suelto con sus propias fichas
    o.tokens=(!o.mt&&Array.isArray(c.tokens)?c.tokens:[]).slice(0,60).map(msNormTok).filter(Boolean);}
  if(c.tipo==='cuentas'){o.cid=/^[a-z0-9]{1,24}$/i.test(c.cid||'')?c.cid:'';o.nombre=String(c.nombre??'').replace(/[\u0000-\u001f]/g,' ').slice(0,60);o.min=msNum(c.min,0.5,1440,5);o.fin=c.fin==='quitar'?'quitar':'mantener';}
  if(c.tipo==='puzle'){o.pid=/^[\w-]{1,40}$/.test(c.pid||'')?c.pid:'';o.titulo=c.titulo!==false;o.texto=c.texto!==false;o.fondo=c.fondo!==false;}   // qué puzle (js/puzles/puzles-datos.js) y qué se ve además del tablero
  if(c.tipo==='botin'){o.bid=/^[\w-]{1,40}$/.test(c.bid||'')?c.bid:'';o.velo=c.velo!==false;}   // qué cofre o bolsa (js/solo-app/botin.js); velo: oscurece lo que tiene debajo
  if(c.tipo==='pide')o.q=['decision','relojes'].includes(c.q)?c.q:'tirada';   // lo que se pide a los jugadores (js/solo-app/pedir.js)
  if(c.tipo==='nota'||c.tipo==='retrato'){o.nid=typeof c.nid==='string'?c.nid.slice(0,80):'';o.priv=c.priv===true;}   // priv: el máster ha decidido enseñarla aunque no esté publicada
  if(c.tipo==='nota'){o.titulo=c.titulo!==false;o.img=c.img!==false;o.tam=msNum(c.tam,2,20,5);o.color=msCol(c.color,'');o.fondo=['papel','oscuro','ninguno'].includes(c.fondo)?c.fondo:'papel';}   // color vacío: el que toca a su fondo
  if(c.tipo==='retrato'){o.nombre=c.nombre===true;o.rot=String(c.rot??'').replace(/[\u0000-\u001f]/g,' ').slice(0,80);o.forma=['marco','redondo','libre'].includes(c.forma)?c.forma:'marco';o.ajuste=c.ajuste==='contener'?'contener':'cubrir';}
  if(c.tipo==='turno'){o.sig=Math.trunc(msNum(c.sig,0,3,1));o.tokens=c.tokens!==false;o.ronda=c.ronda!==false;}
  if(c.tipo==='tiradas'){o.n=Math.trunc(msNum(c.n,1,10,5));o.det=c.det!==false;}
  if(c.tipo==='dados'){o.fondo=c.fondo===''?'':msCol(c.fondo,'#1d3a2b');o.color=msCol(c.color,'#b3262d');o.escala=msNum(c.escala,2,12,8);o.limpia=msNum(c.limpia,0,120,10);}
  return o;
}
function msNormTok(t){
  if(!t||typeof t!=='object')return null;
  return {id:/^[\w-]{1,40}$/.test(t.id||'')?t.id:msId(),x:msNum(t.x,-10,400,0),y:msNum(t.y,-10,400,0),tam:msNum(t.tam,0.5,8,1),n:String(t.n??'').replace(/[\u0000-\u001f]/g,' ').slice(0,40),color:msCol(t.color,'#888888'),
    cid:/^[\w-]{1,40}$/.test(t.cid||'')?t.cid:'',nid:typeof t.nid==='string'?t.nid.slice(0,80):'',oculto:!!t.oculto,...(t.sinNom?{sinNom:true}:{})};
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
  [T('Pantalla de carga'),{fondo:'#000000',fundido:1000,capas:[{tipo:'carga',t:T('El viaje continúa…')}]}],
];}
const msNom=c=>{
  if(c.tipo==='imagen'){const it=c.nid&&cpGet(c.nid);return c.titulo||(it?cpName(it):T('Zona de imágenes'));}
  if(c.tipo==='texto')return (c.t||'').replace(/\s+/g,' ').trim().slice(0,28)||T('Texto');
  if(c.tipo==='dados')return T('Bandeja de dados');
  if(c.tipo==='grupo')return T('Resumen del grupo');
  if(c.tipo==='nota'||c.tipo==='retrato'){const it=c.nid&&cpGet(c.nid);return c.rot||(it?cpName(it):c.tipo==='nota'?T('Nota o documento'):T('Retrato'));}
  if(c.tipo==='puzle'){const p=pzDe(c.pid);return p?pzNombre(p):T('Puzle');}
  if(c.tipo==='botin')return window.__Botin&&window.__Botin.nombre(c.bid)||T('Botín');
  if(c.tipo==='pide')return window.__Pedir?window.__Pedir.nombre(c.q):T('Pedir a los jugadores');
  if(c.tipo==='turno')return T('Cartel de turno');
  if(c.tipo==='tiradas')return T('Últimas tiradas');
  if(c.tipo==='mapa')return c.mt?T('Mapa táctico')+(mtExiste(tacId(c))?' · '+mtNombre(tacId(c)):''):T('Mapa de combate');
  if(c.tipo==='ambiente')return T('Ambiente');
  if(esCarga(c)){const it=c.nid&&cpGet(c.nid);const t=c.t.trim();return (t.length>30?t.slice(0,30).replace(/\s+\S*$/,'')+'…':t)||(it?cpName(it):T('Pantalla de carga'));}
  if(c.tipo==='cuentas')return c.nombre||T('Cuentas atrás');
  return c.tipo==='iniciativa'?T('Orden de iniciativa'):T('Cuentas atrás');
};
const msCartas=new Map();
/* un lugar con mapa marcado «apto para combate» se ofrece en la pantalla con ese mapa (no con su retrato) */
const msCombate=i=>!!(i&&i.tipo==='lugar'&&i.mapa&&i.campos&&i.campos.combate);
function msSrc(nid,mapa){   // mapa: el de un lugar se enseña aunque no sirva para el combate («Mapa normal»)
  const it=nid&&cpGet(nid);if(!it)return '';
  if(mapa&&it.tipo==='lugar'&&it.mapa)return it.mapa;
  if(msCombate(it))return it.mapa;
  if(it.img)return it.img;
  if(it.tipo==='handout'&&it.texto){const k=it.id+'|'+it.nombre+'|'+it.texto;if(!msCartas.has(k)){if(msCartas.size>8)msCartas.clear();msCartas.set(k,cpCartaImg(it));}return msCartas.get(k);}
  return '';
}
function msEscena(prev,E=MS,n=MS.vent){
  const capas=[];
  for(const c of E.capas){
    if(!c.visible)continue;
    const o={...c};
    if(c.tipo==='cuentas')msCuenta(c);
    if(c.tipo==='imagen'){delete o.nid;o.src=msSrc(c.nid,c.mapa);if(!o.src)continue;}
    if(esCarga(c)){delete o.nid;const it=c.nid&&cpGet(c.nid);o.src=it?msRetSrc(it):'';}
    if(MS_VIVO.includes(c.tipo)){const v=msVivoRes(c);if(v)capas.push(v);continue;}
    if(c.tipo==='mapa'&&c.mt){const t=tacCapa(o,n,E);if(t)capas.push(t);continue;}
    if(c.tipo==='mapa'){o.src=c.nid?msSrc(c.nid):'';delete o.nid;o.tokens=c.tokens.map(msTokRes).filter(Boolean);const md=c.auto&&mesaMedida(n);if(md&&md.cm)o.pantalla=md.cm;}
    capas.push(o);
  }
  return {tipo:'escena',nombre:E.nombre,fondo:E.fondo,fondo2:E.fondo2,ang:E.ang,fsrc:E.fnid?msSrc(E.fnid):'',fajuste:E.fajuste,aspecto:E.aspecto,fundido:prev?0:E.fundido,capas};
}
/* ---- elementos que salen de la campaña y del historial: nota, retrato y tiradas ----
   La capa solo guarda qué enseña (nid); lo que se ve se resuelve al mandarla y, si cambia en la campaña o en el historial, se vuelve a mandar sola (msVivoRepasa).
   Solo sale lo que los jugadores pueden ver: lo que publica scPub (msNotaPublica). Lo no publicado, solo si el máster lo decide en esa capa (priv), y ni así sus notas */
const MS_VIVO=['nota','retrato','tiradas','botin','puzle','pide'];
const mdLlano=t=>t.replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g,'$2').replace(/\[\[([^\]]*)\]\]/g,'$1').replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/(\*\*|__|~~|`)(.+?)\1/g,'$2').replace(/(^|[^\w*])\*([^*\s][^*]*)\*/g,'$1$2').replace(/^\s*>\s?/,'').replace(/^(\s*)[-*+]\s+/,'$1• ').replace(/^\s*([-*_])(\s*\1){2,}\s*$/,'');
/* un texto en Markdown, por apartados (sus títulos) y sin marcas: [{t, x}] */
function msSecs(md){
  const r=[];let s={t:'',x:[]};
  for(const l of String(md||'').replace(/\r/g,'').split('\n')){const h=/^\s*#{1,6}\s+(.*?)\s*#*$/.exec(l);if(h){r.push(s);s={t:mdLlano(h[1]),x:[]};}else s.x.push(mdLlano(l));}
  return [...r,s].map(q=>({t:q.t,x:q.x.join('\n').replace(/\n{3,}/g,'\n\n').trim()})).filter(q=>q.t||q.x);
}
/* lo que un jugador puede ver de una nota: {n, sec:[{t, x}], img}, o null si no está publicada. Una compartida entera pasa por el mismo filtro (scPub), con su texto: el secreto y los demás
   campos del máster no salen tampoco */
function msNotaPublica(it){
  if(!it||!it.campos)return null;
  const c=it.campos,todo=it.visibilidad!=='dm';
  if(['handout','nota','diario'].includes(it.tipo))return todo?{n:it.nombre||'',sec:msSecs(it.texto),img:it.img||''}:null;
  const p=scPub(todo?{...it,visibilidad:'dm',campos:{...c,publico:it.texto||c.publico,conocido:true,vercron:true,verinv:true,verobj:true,ver:true}}:it);if(!p)return null;
  const sec=msSecs(CronicaDatos.componer(p.publico||'',{})),mas=(t,l)=>{l=l.filter(Boolean);if(l.length)sec.push({t:T(t),x:l.map(mdLlano).join('\n')});},May=s=>s?s[0].toUpperCase()+s.slice(1):'',
    inv=(p.inventario||[]).filter(r=>r&&r.n).map(r=>'• '+[r.n,r.p,r.c&&String(r.c)!=='1'?'× '+r.c:''].filter(Boolean).join(' · '));
  if(it.tipo==='sesion')mas('Escenas',(p.escenas||[]).map(e=>'• '+e.t+(e.lugar?' ('+e.lugar+')':'')+(e.r?': '+e.r:'')));
  else if(it.tipo==='npc')mas('',[May(p.estado)]);
  else if(it.tipo==='lugar'&&p.clase)sec.unshift({t:'',x:p.clase});
  else if(it.tipo==='tienda')mas('Inventario',[...inv,p.descuento&&T('Descuento')+': '+p.descuento]);
  else if(it.tipo==='puzzle')mas('Pistas',(p.pistas||[]).map(x=>'• '+x));
  else if(it.tipo==='mision'){mas('',[May(p.estado)]);mas('Objetivos',(p.objetivos||[]).filter(o=>o&&o.t).map(o=>(o.ok?'☑ ':'☐ ')+o.t));}
  else if(it.tipo==='grupo'){mas('',[p.lugar&&T('Ubicación')+': '+p.lugar,p.estado&&May(p.estado)+(p.destino?' → '+p.destino:''),p.transporte&&T('Transporte')+': '+p.transporte]);mas('Inventario',inv);}
  return {n:p.nombre||'',sec,img:p.img||''};
}
/* lo que sale de una sin publicar cuando el máster lo decide (priv): el texto de un documento, una nota o un diario; de lo demás, su nombre, su imagen y la descripción para los jugadores */
const msNotaPriv=it=>({n:it.nombre||'',img:it.img||'',sec:msSecs(['handout','nota','diario'].includes(it.tipo)?it.texto:CronicaDatos.componer(CronicaDatos.analizar(String(it.campos.publico||'')).publico,{}))});
const msRetSrc=it=>it.img||msSrc(it.id,true);
/* la capa lista para mandar, solo con lo que se ve; null si no hay nada que enseñar */
function msVivoRes(c){
  const o={tipo:c.tipo,id:c.id,x:c.x,y:c.y,w:c.w,h:c.h,op:c.op,visible:true};
  if(c.tipo==='tiradas')return {...o,n:c.n,lista:tiradaLee().filter(x=>x.pub).slice(-c.n).reverse().map(x=>({quien:x.quien||'',etq:x.etq||'',det:c.det?x.det||'':'',total:x.total,nat20:!!x.nat20,nat1:!!x.nat1}))};
  if(c.tipo==='puzle'){const p=pzDe(c.pid);if(!p)return null;const v=Puzles.vista(p);return {...o,...v,n:c.titulo?v.n:'',t:c.texto?v.t:'',fondo:c.fondo,src:p.d.nid?msSrc(p.d.nid,true):''};}
  if(c.tipo==='botin'){const b=window.__Botin&&window.__Botin.capa(c);return b?{...o,velo:c.velo,...b}:null;}
  if(c.tipo==='pide'){const p=window.__Pedir&&window.__Pedir.capa(c);return p?{...o,...p}:null;}
  const it=c.nid&&cpGet(c.nid);if(!it)return null;const pub=msNotaPublica(it);
  if(c.tipo==='retrato'){const src=msRetSrc(it);return src?{...o,src,n:c.nombre?c.rot||(pub||c.priv?it.nombre||'':''):'',forma:c.forma,ajuste:c.ajuste}:null;}
  const p=pub||(c.priv?msNotaPriv(it):null);if(!p)return null;
  let q=12000;const sec=p.sec.slice(0,40).map(s=>{const x=s.x.slice(0,q);q-=x.length;return {t:s.t.slice(0,120),x};}).filter(s=>s.t||s.x),n=c.titulo?p.n:'',src=c.img?p.img:'';
  return n||src||sec.length?{...o,n,sec,src,tam:c.tam,color:c.color,fondo:c.fondo}:null;
}
const vivoEn=E=>E.capas.some(c=>c.visible&&MS_VIVO.includes(c.tipo)),VIVO_F={};let vivoPrev='';
const vivoFirma=E=>JSON.stringify(E.capas.filter(c=>c.visible&&MS_VIVO.includes(c.tipo)).map(msVivoRes),(k,v)=>k==='src'?v.length+v.slice(-24):v);
/* repasa ya las ventanas que enseñan algo de esto; además, sola cada segundo */
function msVivoRepasa(){
  if(!msApp())return;
  for(let n=1;n<=8;n++){const E=mesaViva1(n);if(!E||!vivoEn(E))continue;const f=vivoFirma(E);if(f!==VIVO_F[n]){VIVO_F[n]=f;mesaEnvia({...msEscena(false,E,n),fundido:0,ventana:n});}}
  const v=$('#mm-pantalla');if(v&&!v.closest('[hidden]')&&vivoEn(MS)){const f=vivoFirma(MS);if(f!==vivoPrev){vivoPrev=f;if(MS.ver!=='viva')msPrev();}}
}
setInterval(msVivoRepasa,1000);
document.addEventListener('hdm-puzle',msVivoRepasa);   // un toque en un puzle se ve al momento
/* los puzles: en qué ventanas abiertas está uno, ponerlo (a toda la ventana o, con capa, encima de su escena; si está cerrada, la abre) y quitarlo de todas */
const msPuzleEn=pid=>(mesaEst.abiertas||[]).filter(n=>{const V=mesaViva1(n);return !!V&&V.capas.some(c=>c.visible&&c.tipo==='puzle'&&c.pid===pid);});
function msPuzlePon(n,pid,{capa=false}={}){
  const p=pzDe(pid);if(!p||!msApp()||!(Number.isInteger(n)&&n>=1&&n<=8))return false;
  const V=capa&&mesaVent(n).abierta&&mesaViva1(n),nueva={tipo:'puzle',pid};let r;
  if(!V)r=mesaVivaEdita(n,null,{nombre:pzNombre(p),fondo:'#0b0a09',aspecto:'auto',capas:[nueva]},{telon:false});
  else r=mesaVivaEdita(n,L=>{if(L!==V.capas)return;const i=L.findIndex(c=>c.tipo==='puzle');if(i>=0)L.splice(i,1);if(L.length>=40)return false;L.push(msNorm({...nueva,...(L.length?{x:12,y:8,w:76,h:84}:{})}));});   // solo en lo que se ve: lo que se prepara no cambia
  if(r)mesaPanelRender();return !!r;
}
function msPuzleQuita(pid){
  for(const n of msPuzleEn(pid)){const V=mesaViva1(n);if(V.capas.length===1)mpPon(n,'nada');else mesaVivaEdita(n,L=>{for(let i=L.length;i--;)if(L[i].tipo==='puzle'&&L[i].pid===pid&&L===V.capas)L.splice(i,1);});}
  mesaPanelRender();
}
/* una escena guardada, resuelta igual que la que se manda a la ventana n, sin tocar ni el estudio ni las ventanas. Una cuenta atrás que ya no existe no se crea: no sale */
function msEscenaDe(esc,n=1){
  const E=msNormEsc(esc);E.capas=E.capas.filter(c=>c.tipo!=='cuentas'||CUL.some(q=>q.id===c.cid));
  return msEscena(false,E,n);
}
/* pone una imagen o un documento de la campaña en la ventana n, que tiene que estar abierta: a pantalla completa o, con capa, como un elemento más de la escena que enseña. false si no se
   puede: ventana cerrada, sin sitio, o una nota sin imagen y sin publicar (un documento sí: mandarlo ya es la decisión de enseñarlo). El nombre no sale nunca solo */
function msPonerEnVentana(n,nid,{capa=false}={}){
  const it=cpGet(nid);if(!it||!msApp()||!(Number.isInteger(n)&&n>=1&&n<=8)||!mesaVent(n).abierta)return false;
  const img=it.img||it.tipo==='lugar'&&it.mapa,doc=it.tipo==='handout'&&!!it.texto;if(!img&&!doc&&!msNotaPublica(it))return false;
  const V=mesaViva1(n),c=msNorm({tipo:img?'retrato':'nota',nid,priv:!img&&doc,forma:capa?'marco':'libre',ajuste:capa?'cubrir':'contener',...(capa?{}:img?{x:0,y:0,w:100,h:100}:{x:14,y:3,w:72,h:94})});
  if(!img&&!msVivoRes(c))return false;
  let r;
  if(!capa||!V)r=mesaVivaEdita(n,null,{fondo:'#000000',aspecto:'auto',capas:[c]});
  else{
    const misma=msMisma(n),k=V.capas.filter(x=>x.tipo===c.tipo).length%5*4;
    c.x=Math.min(98-c.w,c.x+k);c.y=Math.min(98-c.h,c.y+k);
    r=mesaVivaEdita(n,L=>{const viva=L===V.capas;if(L.length>=40)return !viva&&undefined;if(viva||misma)L.push({...c});});}
  if(r)mesaPanelRender();return !!r;
}
/* ---- el sonido general de la mesa: multiplica el volumen de los ambientes de todas las ventanas de monitor (en un dispositivo no suena nada) ---- */
const SON_KEY='mesa-sonido-v1',SON={vol:100,mudo:false};
try{const s=JSON.parse(Store.get(SON_KEY)||'null');if(s)Object.assign(SON,{vol:msNum(s.vol,0,100,100),mudo:s.mudo===true});}catch{}
const mesaSonidoGen=()=>({...SON});
const sonidoMsg=()=>({tipo:'sonidogen',vol:SON.vol,mudo:SON.mudo});
function mesaSonidoPon({vol,mudo}={}){
  if(vol!==undefined)SON.vol=msNum(vol,0,100,SON.vol);if(typeof mudo==='boolean')SON.mudo=mudo;
  try{Store.set(SON_KEY,JSON.stringify(SON));}catch{}
  if(msApp())mesaEnvia({...sonidoMsg(),ventana:'todas'});
  {const w=msMarcoW();if(w)w.postMessage(sonidoMsg(),location.origin);}   // la prueba del sonido de la vista previa
  document.querySelectorAll('[data-msvol]').forEach(i=>{if(+i.value!==SON.vol)i.value=SON.vol;});
  document.querySelectorAll('[data-msmudo]').forEach(b=>{b.setAttribute('aria-pressed',SON.mudo);b.textContent=msMudoT();});
}
const msMudoT=()=>SON.mudo?T('Quitar el silencio'):T('Silenciar');
const msSonidoHTML=()=>'<div class="mpson"><label>'+esc(T('Volumen general'))+' <input type="range" data-msvol min="0" max="100" step="5" value="'+SON.vol+'"></label><button type="button" class="btn sm" data-msmudo aria-pressed="'+SON.mudo+'" title="'+esc(T('Calla o devuelve el sonido de todas las ventanas de la mesa'))+'">'+esc(msMudoT())+'</button></div>';
document.addEventListener('input',e=>{if(e.target.matches&&e.target.matches('[data-msvol]'))mesaSonidoPon({vol:+e.target.value});});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-msmudo]'))mesaSonidoPon({mudo:!SON.mudo});});
if(msApp()&&(SON.mudo||SON.vol!==100))mesaEnvia({...sonidoMsg(),ventana:'todas'});   // al recargar la página, la app no lo ha olvidado; al abrirla, hay que decírselo
/* ---- el mapa táctico de Combate en la mesa: UN solo mapa ----
   Una capa «mapa» con `mt` no guarda ni imagen ni fichas: enseña el mapa táctico de Combate con ese id, o el que esté en foco ('foco'). Mover una ficha en Combate, en la vista previa, en la
   ventana o en un dispositivo es lo mismo (mesaFichaMueve → colocar): cambia la casilla de la criatura, y mesaTacRefresca vuelve a mandar el mapa a las ventanas que lo enseñan.
   La zona que se ve, las mediciones y el colocar los pone js/combate/mapa-tactico.js (TAC): va después en la cadena de evaluación. */
const TAC={zona:null,mueve:null,areas:null,vivo:null,imgs:null,medios:null,coloca:null},TAC_FOCO={},TAC_F={};
/* el mapa táctico que enseña la capa c en la ventana n. «El que esté en foco» no salta a uno sin mapa ni a uno fijado en otra ventana: se queda con el último */
function tacId(c,n=MS.vent){
  if(c.mt!=='foco')return c.mt;
  const f=state.mapasTacticos.find(x=>x.id===state.mapaFoco);
  if(f&&state.mapa&&!(f.mesa==='fija'&&f.ventana!==n))TAC_FOCO[n]=f.id;
  const u=TAC_FOCO[n],d=u&&mtD(u);return d&&d.mapa?u:state.mapaFoco;
}
/* lo que mide de verdad la capa en el monitor de la ventana n, en centímetros {cm, alto, lienzo}; null si no se sabe */
function tacCaja(c,n,E){
  const m=mesaMedida(n);if(!m||!m.cm||!m.alto)return null;
  const ar={'16:9':16/9,'21:9':21/9,'16:10':1.6,'4:3':4/3}[E.aspecto]||m.cm/m.alto,w=Math.min(m.cm,m.alto*ar);
  return {cm:w*c.w/100,alto:w/ar*c.h/100,lienzo:w};
}
/* la del mapa id: donde está puesto o, si no, donde se está preparando */
function tacCajaDe(id){
  const en=mesaTacDe(id);if(en)return tacCaja(en.c,en.n,en.E);
  const c=msApp()&&MS.capas.find(x=>x.tipo==='mapa'&&x.mt&&tacId(x)===id);return c?tacCaja(c,MS.vent,MS):null;
}
/* una criatura que no es de un jugador y está entera bajo la niebla, o detrás de una pared o a oscuras para todos los personajes: los jugadores no la ven, ni en el mapa ni por su nombre en el orden de iniciativa */
const tacTapada=(d,k)=>!!(d.mapa&&k.pos&&esPNJ(k)&&!isPC(k)&&MapasTacticos.tapada(state,d,k,mtTam(k)));
/* la sombra de la mesa: lo ya explorado que ahora no mira nadie, la penumbra, lo oscuro y el tinte de las luces de color, en una imagen pequeña y casi transparente (SOM_PX píxeles por casilla: unos pocos KB).
   Se compone aquí, con los polígonos del plano, para que los bordes sigan los muros y a la ventana solo lleguen píxeles: ni dónde hay luces, ni hacia dónde mira nadie, ni paredes que no se han visto. Lo que
   está sin explorar lo tapa aparte la niebla, por casillas y opaca. Quién se ve lo decide la regla por casillas (tacTapada); esto solo es el dibujo, recortado a las casillas que se ven */
const SOM_PX=10,SOM_MAX=720,SOM={fuera:.6,oscuro:.8,penumbra:.34},SOMBRAS=new WeakMap(),SOM_LUZ=new WeakMap();   // SOM_LUZ: lo que alumbra cada luz fija de un plano, que no cambia al mover las fichas
const lienzoDe=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.pon=(op,f)=>{g.save();g.globalCompositeOperation=op;f(g);g.restore();return g;};return g;};
function tacSombra(d){
  const NADA={sombra:'',lumbre:[]},m=d.mapa,V=MapasTacticos.vista(state,d);if(!V.niv)return NADA;
  const clara=!V.ve&&V.niv.every(n=>n===2),arde=!m.plano.quieto&&(Plano.luces(m.plano).some(l=>!l.off&&Plano.flamea(l))||d.creatures.some(c=>c.luz&&Plano.flamea({k:c.luz})));if(clara&&!arde&&!m.plano.l.some(l=>l.c&&!l.off))return NADA;
  const k=d.creatures.filter(c=>c.oculto&&c.luz).map(c=>c.id).join();let a=SOMBRAS.get(V);if(!a||a.k!==k)SOMBRAS.set(V,a={k,v:somPinta(d,V,clara&&!m.plano.l.some(l=>l.c&&!l.off))});return a.v;   // la vista es la misma mientras no cambie nada de lo que cuenta
}
/* {sombra, lumbre}. lumbre: el resplandor de los fuegos (antorchas, braseros, casillas que arden), que la mesa hace parpadear. Va en tres imágenes, y cada luz en una, para que no latan todas a la vez;
   recortado como la sombra: a la ventana no le llega ninguna luz que los jugadores no vean. clara: no hay nada que ensombrecer */
const LUMBRES=3;
function somPinta(d,{ve,niv},clara){
  const m=d.mapa,p=m.plano,C=m.cols,F=m.filas,k=Math.min(SOM_PX,SOM_MAX/Math.max(C,F)),W=Math.max(1,Math.round(C*k)),H=Math.max(1,Math.round(F*k)),nuevo=()=>{const g=lienzoDe(W,H);g.setTransform(W/C,0,0,H/F,0,0);return g;};
  const camino=(g,L)=>{g.beginPath();L.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();},todo=g=>g.fillRect(0,0,C,F),copia=g=>q=>q.drawImage(g.canvas,0,0,C,F);
  // un disco que se desvanece en el último tramo (`fin` casillas), recortado por lo que tapan los muros. col: 'r g b'
  const foco=(g,L,x,y,r,col='0 0 0',a=1,fin=1)=>{if(!(r>0)||L.length<3)return;const q=g.createRadialGradient(x,y,Math.max(0,r-fin),x,y,r+.3);q.addColorStop(0,`rgb(${col}/${a})`);q.addColorStop(1,`rgb(${col}/0)`);g.fillStyle=q;camino(g,L);g.fill();};
  // las luces: las del plano y las que llevan las criaturas; la de una que el máster tiene oculta delataría dónde está
  let fijas=SOM_LUZ.get(p);if(!fijas||fijas.t!==C+'x'+F)SOM_LUZ.set(p,fijas={t:C+'x'+F,m:new Map()});
  const luces=[...Plano.luces(p).filter(l=>!l.off),...MapasTacticos.lucesDe({creatures:d.creatures.filter(c=>!c.oculto||isPC(c))})].map(l=>{const ya=fijas.m.get(l);if(ya)return ya;const R=Plano.radios(l),osc=!!Plano.fuente(l.k).osc,r=osc?R.b:R.b+R.p;
    const o={...l,osc,r,br:R.b,P:Plano.poligono(p,C,F,{x:l.x,y:l.y,r:r+.3,luz:true,...(R.a<360?{dir:l.g||0,ang:R.a}:{})})};if(Plano.luces(p).includes(l))fijas.m.set(l,o);return o;});
  const claro=nuevo(),lit=nuevo();   // con luz; con luz o penumbra
  for(const [g,n] of [[claro,2],[lit,1]]){if(p.amb>=n)todo(g);for(const z of p.z)if(z.luz!=='')g.pon(z.luz>=n?'source-over':'destination-out',q=>q.fillRect(z.x,z.y,z.w,z.h));}
  for(const l of luces)if(!l.osc){foco(claro,l.P,l.x,l.y,l.br);foco(lit,l.P,l.x,l.y,l.r);}
  const magia=luces.filter(l=>l.osc),apaga=g=>g.pon('destination-out',q=>{for(const l of magia)foco(q,l.P,l.x,l.y,l.r,'0 0 0',1,.3);});
  apaga(claro);apaga(lit);
  let ven=lit;   // lo que se ve: sin nadie mirando (sin niebla o sin personajes puestos), lo que tiene luz
  if(ve){
    ven=nuevo();const osc=nuevo(),ciega=nuevo(),tope=m.niebla.r;
    for(const c of d.creatures){if(!c.pos||!isPC(c))continue;
      const o=MapasTacticos.mirada(c),t=o.tam,cx=o.x+t/2,cy=o.y+t/2,ang=o.ang??p.cono??Plano.CONO,r=Math.min(tope,o.alc??Infinity),ojos=t<=1?[[cx,cy]]:[[o.x+.5,o.y+.5],[o.x+t-.5,o.y+.5],[o.x+.5,o.y+t-.5],[o.x+t-.5,o.y+t-.5]];
      const cono=g=>{if(o.dir==null||ang>=360)return;const a=(o.dir-90)*Math.PI/180,b=ang*Math.PI/360,R=C+F;g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,R,a-b,a+b);g.closePath();g.clip();};
      for(const [x,y] of ojos){const P=q=>Plano.poligono(p,C,F,{x,y,r:q+.3});
        if(r>0){const L=P(r);ven.pon('source-over',g=>{cono(g);camino(g,L);g.fill();});}
        if(r>0&&o.osc)foco2(osc,cono,P(Math.min(r,o.osc)),x,y,Math.min(r,o.osc));
        if(o.ciega)foco2(ciega,null,P(Math.min(tope,o.ciega)),x,y,Math.min(tope,o.ciega));}
      ciega.beginPath();ciega.arc(cx,cy,t*.62,0,7);ciega.fill();}   // donde está, siempre
    ven.pon('destination-in',copia(lit));apaga(osc);ven.pon('source-over',copia(osc));ven.pon('source-over',copia(ciega));
    // recortado a las casillas que se ven, con el borde suavizado
    const b=lienzoDe(C,F),im=b.createImageData(C,F);for(let i=0;i<ve.length;i++)im.data[i*4+3]=ve[i]?255:0;b.putImageData(im,0,0);
    const M=nuevo();for(let i=0;i<3;i++)M.drawImage(b.canvas,0,0,C,F);ven.pon('destination-in',copia(M));}
  function foco2(g,cono,L,x,y,r){g.pon('source-over',q=>{if(cono)cono(q);foco(q,L,x,y,r);});}
  const s=nuevo(),pen=nuevo(),tono=a=>`rgb(6 8 20/${a})`;s.fillStyle=tono(ve?SOM.fuera:SOM.oscuro);todo(s);s.pon('destination-out',copia(ven));
  copia(ven)(pen);pen.pon('destination-out',copia(claro));pen.pon('source-in',g=>{g.fillStyle=tono(SOM.penumbra);todo(g);});s.pon('lighter',copia(pen));
  const col=luces.filter(l=>l.c&&!l.osc);
  if(col.length){const t=nuevo();for(const l of col)foco(t,l.P,l.x,l.y,l.r,[1,3,5].map(i=>parseInt(l.c.slice(i,i+2),16)).join(' '),.26,l.r);apaga(t);t.pon('destination-in',copia(ven));copia(t)(s);}
  const url=g=>{const u=g.canvas.toDataURL('image/webp',.85);return u.startsWith('data:image/webp')?u:g.canvas.toDataURL('image/png');},G=Array.from({length:LUMBRES},()=>[]);
  if(!p.quieto)for(const l of luces)if(Plano.flamea(l)&&l.r>0)G[Math.floor(MapaVivo.az(l.x,l.y)*LUMBRES)].push(l);
  const lumbre=G.some(L=>L.length)?G.map(L=>{if(!L.length)return '';const t=nuevo();for(const l of L)foco(t,l.P,l.x,l.y,l.r,l.c?[1,3,5].map(i=>parseInt(l.c.slice(i,i+2),16)).join(' '):'255 158 66',p.amb===2?.26:.46,l.r);apaga(t);t.pon('destination-in',copia(ven));return url(t);}):[];
  return {sombra:clara?'':url(s),lumbre};
}
const tacIni=n=>String(n).split(/\s+/).filter(Boolean).map(w=>/^\d/.test(w)?w:w[0].toUpperCase()).join('').slice(0,3);
/* las fichas de la mesa: solo nombre, banda, token, turno, caído y hacia dónde miran (nunca PG, CA ni notas). Las ocultas no salen de la app (desktop/mesa.js y mandos.js), ni las que tapa la niebla, y de ellas no
   se dice ni hacia dónde miran. `hueco`: el personaje de un jugador, solo el sitio de su miniatura. El nombre, si toca (mtVeNombre). Las monturas y los transportes van antes, debajo de quien los monta */
function tacFichas(d,m,huecos,cur){
  const una=k=>{const p=cTpl(k),oculto=!!k.oculto||tacTapada(d,k);return {id:k.id,x:k.pos.x,y:k.pos.y,tam:mtTam(k),n:mtVeNombre(m,k)?k.name:'',ini:tacIni(k.name),color:fac(k.factionId).color,src:p&&typeof p.tok==='string'?k.mnt?msMini(p.tok):p.tok:'',oculto,hueco:huecos&&!k.mnt&&!esPNJ(k),caido:k.hp<=0,turno:k.id===cur,
    ...(k.mnt?{mnt:k.mnt.t}:{}),...(!oculto&&mesaHerido(k)?{herido:true}:{}),...(!oculto&&Number.isFinite(k.dir)?{dir:k.dir}:{})};};
  const L=d.creatures.filter(k=>k.pos),abajo=[],arriba=[],ya=new Set();
  for(const k of L){if(!k.mnt)continue;
    const o=una(k),J=k.mnt.t==='m'?MapasTacticos.jinetes(d,k.id).filter(j=>j.pos):[],R=J.map(una);
    // la montan personajes con miniatura: un solo hueco de su tamaño, para la miniatura montada
    if(R.length&&R.every(r=>r.hueco)){J.forEach(j=>ya.add(j.id));arriba.push({...o,mnt:'',n:R.map(r=>r.n).filter(Boolean).join(' y '),color:R[0].color,src:'',oculto:o.oculto||R.some(r=>r.oculto),hueco:true,caido:R.every(r=>r.caido),herido:R.some(r=>r.herido),turno:o.turno||R.some(r=>r.turno),...(R[0].dir!=null?{dir:R[0].dir}:{})});continue;}
    abajo.push(o);
    if(R.length===1){ya.add(J[0].id);const r=R[0],c=(o.tam-r.tam)/2;arriba.push({...r,x:o.x+c,y:o.y+c});}}
  for(const k of L)if(!k.mnt&&!ya.has(k.id))arriba.push(una(k));
  return [...abajo,...arriba];
}
function tacCapa(c,n,E){
  const id=tacId(c,n),t=state.mapasTacticos.find(x=>x.id===id),d=t&&mtD(id),m=d&&d.mapa;if(!m)return null;
  const g=MapasTacticos.origen(m),cj=tacCaja(c,n,E),z=TAC.zona?TAC.zona(id,m,cj):null,e=z&&z.enc||{x0:0,y0:0,x1:1,y1:1},cur=d.active?d.order[d.turnIdx]:null;
  return {tipo:'mapa',id:c.id,x:c.x,y:c.y,w:c.w,h:c.h,op:c.op,visible:true,fondo:c.fondo,cuad:m.cuad&&!m.propia,src:m.nid?msSrc(m.nid):m.url||PlantillasMapa.src(m),pantalla:cj?cj.lienzo:c.pantalla,titulo:t.mesaNombre===true?t.nombre:'',
    tac:{w:MapasTacticos.anchoPx(m),h:MapasTacticos.altoPx(m),casilla:m.casilla,ox:g.x,oy:g.y,cols:m.cols,filas:m.filas,...e,real:!!(z&&z.real),...(m.niebla&&m.niebla.on?{niebla:m.niebla.v}:{}),...(m.plano?tacSombra(d):{sombra:''})},vivo:TAC.vivo?TAC.vivo(id,m):null,imgs:TAC.imgs?TAC.imgs(id,m):[],med:TAC.medios?TAC.medios(id,m):null,areas:TAC.areas?TAC.areas(id,m):'',leyenda:TAC.leyenda?TAC.leyenda(id,m):'',leyEn:m.plano?Plano.esquina(m.plano):'se',
    tokens:tacFichas(d,m,t.mesaPJ!==true,cur)};
}
const tacFirma=e=>JSON.stringify(e.capas.filter(c=>c.tac),(k,v)=>k==='src'||k==='areas'||k==='leyenda'?v.length+v.slice(-24):v);
const tacEn=E=>E.capas.some(c=>c.visible&&c.tipo==='mapa'&&c.mt);
/* la ventana que enseña ahora mismo el mapa táctico id: {n, c (su capa), E (su escena)}, o null */
function mesaTacDe(id){
  for(let n=1;n<=8;n++){const E=mesaViva1(n),c=E&&E.capas.find(x=>x.visible&&x.tipo==='mapa'&&x.mt&&tacId(x,n)===id);if(c)return {n,c,E};}
  return null;
}
/* el combate cambió (ficha, turno, zoom, medición…): se manda otra vez a cada ventana que enseña un mapa táctico, solo si lo suyo ha cambiado */
let tacPrev='',tacT=0;
function mesaTacRefresca(){
  clearTimeout(tacT);tacT=setTimeout(()=>{
    let hay=false;if(msApp())for(let n=1;n<=8;n++){const E=mesaViva1(n);if(!E||!tacEn(E))continue;
      const e=msEscena(false,E,n),f=tacFirma(e);if(f!==TAC_F[n]){TAC_F[n]=f;mesaEnvia({...e,fundido:0,ventana:n});hay=true;}}
    if(hay)mesaPanelRender();
    const v=$('#mm-pantalla');
    if(v&&!v.closest('[hidden]')&&tacEn(MS)){const f=tacFirma(msEscena(true));if(f!==tacPrev){tacPrev=f;if(MS.ver!=='viva')msPrev();const c=msSelC();if(c&&c.mt&&!(document.activeElement&&document.activeElement.matches('#ms-insp :is(input:not([type=checkbox]),select,textarea)')))msInsp();}}
  },120);
}
// vuelve a mandar los mapas tácticos aunque no hayan cambiado: la ventana movió una ficha que aquí no se ha movido
function mesaTacRepite(){for(const n in TAC_F)TAC_F[n]='';mesaTacRefresca();}
/* una ficha soltada en otra casilla: en el mapa táctico se mueve la criatura del combate; en un mapa suelto, su ficha */
function mesaFichaMueve(n,d,E=mesaViva1(n)){
  const c=E&&E.capas.find(x=>x.id===d.capa&&x.tipo==='mapa');if(!c||!Number.isFinite(d.x)||!Number.isFinite(d.y))return false;
  if(c.mt)return !!(TAC.coloca&&TAC.coloca(tacId(c,n),d.id,d.x,d.y));
  if(!c.tokens.some(t=>t.id===d.id))return false;
  const pon=L=>{const t=(L.find(x=>x.id===c.id)||{tokens:[]}).tokens.find(x=>x.id===d.id);if(!t)return false;t.x=msNum(d.x,-10,400,t.x);t.y=msNum(d.y,-10,400,t.y);};
  if(E===MS){pon(MS.capas);msSave();msPrev();msLive();if(MS.sel===c.id)msInsp();return true;}
  return mesaVivaEdita(n,pon);
}
/* las imágenes que hay puestas o preparadas en las ventanas y sirven de mapa táctico: [{nid, n}] */
function mesaImagenes(){
  const v=new Map();
  for(let n=1;n<=8;n++)for(const E of [mesaViva1(n),n===MS.vent?MS:MS.otros[n]])if(E)for(const c of E.capas)
    if(c.visible&&c.nid&&!v.has(c.nid)&&(c.tipo==='imagen'||c.tipo==='mapa'&&!c.mt)&&msTactizable(c))v.set(c.nid,{nid:c.nid,n});
  return [...v.values()];
}
/* qué cuenta como mapa al elegir uno (Pantalla del máster y Combate): el de un lugar, o una imagen de la Galería con el tipo de documento «Mapa», que ya usa algún mapa táctico o
   con «mapa» en el nombre. tac: para el combate, solo los lugares que sirven para él. Devuelve su imagen, o '' si no es un mapa */
function msMapaDe(i,tac){
  if(!i||i.id.startsWith('pub_'))return '';
  if(i.tipo==='lugar')return i.mapa&&(!tac||msCombate(i))?i.mapa:'';
  if(i.tipo!=='handout'||!i.img)return '';
  return /(^|[^a-z])(mapas?|map|battlemap)([^a-z]|$)/i.test((i.campos.doc||'')+' · '+cpName(i))||state.mapasTacticos.some(m=>{const d=mtD(m.id);return d&&d.mapa&&d.mapa.nid===i.id;})?i.img:'';
}
/* una imagen que se usa como mapa queda apuntada como tal (su tipo de documento, si no tenía otro) */
function msMarcaMapa(nid){const i=nid&&cpGet(nid);if(!i||i.tipo!=='handout'||!i.img||i.campos.doc)return;i.campos.doc='Mapa';_set_cpDirty(true);cpFlush();}
const msTactizable=c=>{const i=c.nid&&cpGet(c.nid);return !!(i&&(i.tipo==='lugar'?msCombate(i):i.img));};
/* cambia esas imágenes, en todas las ventanas, por el mapa táctico id (ya con esa imagen): desde aquí es el mismo mapa en la mesa y en Combate */
function mesaTactiza(nid,id){
  const pon=L=>{let k=0;L.forEach((c,i)=>{if(c.nid===nid&&(c.tipo==='imagen'||c.tipo==='mapa'&&!c.mt)){L[i]=msNorm({tipo:'mapa',mt:id,id:c.id,x:c.x,y:c.y,w:c.w,h:c.h,op:c.op,visible:c.visible});k++;}});return k>0;};
  for(let n=1;n<=8;n++){
    const E=mesaViva1(n),b=n===MS.vent?MS:MS.otros[n];
    if(b)pon(b.capas);
    if(E&&E.capas.some(c=>c.nid===nid))mesaVivaEdita(n,pon);}
  msSave();if($('#ms-insp')&&$('#ms-insp').innerHTML){msOv();msInsp();msPrev();}msEstado();
}
/* lo que enseña ahora la ventana n, en pocas palabras */
function mesaQue(n){
  const v=mesaVent(n);if(v.que==='nada')return T('Vacía');
  if(v.que!=='escena')return v.que==='iniciativa'?T('Orden de iniciativa'):v.que==='imagen'?T('Imagen'):T('Aviso');
  const E=mesaViva1(n),L=E?E.capas.filter(c=>c.visible):[],cg=L.findLast(esCarga);if(cg)return T('Pantalla de carga')+(msNom(cg)===T('Pantalla de carga')?'':' · '+msNom(cg));
  if(v.titulo)return v.titulo;
  const c=L.find(x=>x.tipo==='mapa'&&x.mt)||L[L.length-1];
  if(c&&c.mt)return T('Mapa')+' · '+mtNombre(tacId(c,n));
  return c?msNom(c):T('Escena sin nombre');
}
/* ficha del mapa lista para enviar: si sigue al combate toma de ahí nombre, banda, token y si está oculta (la ventana descarta las ocultas).
   La criatura se busca en todos los mapas tácticos (getAny), no solo en el que está en foco. */
function msTokRes(t){
  let n=t.n,color=t.color,src='',oculto=!!t.oculto;
  if(t.cid){const k=getAny(t.cid);if(!k)return null;const m=cTpl(k);n=k.name;color=fac(k.factionId).color;src=(m&&typeof m.tok==='string'?m.tok:'');oculto=!!k.oculto;}
  else if(t.nid)src=msMini(msSrc(t.nid));
  return {id:t.id,x:t.x,y:t.y,tam:t.tam,n:t.sinNom?'':n,color,src,oculto};
}
const msMiniC=new Map();
/* las imágenes grandes de la galería (y los dibujos en SVG de los transportes, que la ventana no admite) se reducen a 256 px para que viajen como ficha */
function msMini(src){
  if(!src)return '';if(src.length<=60000&&!src.startsWith('data:image/svg'))return src;if(msMiniC.has(src))return msMiniC.get(src);msMiniC.set(src,'');
  const im=new Image();im.onload=()=>{const s=256,cv=document.createElement('canvas');cv.width=cv.height=s;const r=Math.min(im.width,im.height);cv.getContext('2d').drawImage(im,(im.width-r)/2,(im.height-r)/2,r,r,0,0,s,s);msMiniC.set(src,cv.toDataURL('image/webp',.82));msPrev();mesaTacRefresca();};
  im.src=src;return '';
}
const msMapaCombate=()=>!!(MS.capas&&MS.capas.some(c=>c.visible&&c.tipo==='mapa'&&c.tokens.some(t=>t.cid)));
/* vista previa: la propia página de la mesa dentro de un marco, que recibe lo mismo que la ventana real */
let msPT=0,msPN=0;
const msMarcoW=()=>{const f=$('#ms-prev');return f&&f.contentWindow&&MS.listo?f.contentWindow:null;};
const msValida=p=>{const S=window.__AppShell;return S&&S.mesa&&S.mesa.valida?S.mesa.valida(p):p;};
function msPrev(){
  clearTimeout(msPT);const k=++msPN;
  if(MS.ver==='viva'){msPrevViva();return;}
  msPT=setTimeout(async()=>{
    const e=msEscena(true),A=e.capas.filter(esAmb);
    if(A.length){   // el vídeo y el sonido salen de la app (enlace o carpeta): ella dice su dirección
      try{const v=await msValida({tipo:'escena',capas:A});if(v)e.capas=e.capas.map(c=>esAmb(c)&&v.capas.find(x=>x.id===c.id)||c);}catch(x){console.warn('vista previa',x);}
      if(k!==msPN||MS.ver==='viva')return;}
    const w=msMarcoW();if(!w)return;const o=location.origin;
    w.postMessage({tipo:'telon',activo:false},o);w.postMessage(e,o);msVivasPrev();},60);
}
/* «Lo que ven los jugadores»: lo último que se mandó a la ventana elegida (mesaUltimo), pasado por el mismo filtro que la ventana (msValida): escena, imagen, aviso u
   orden de iniciativa, telón, cuentas y grupo. Se repasa sola varias veces por segundo y solo manda al marco lo que ha cambiado */
/* msEspejo: el estado de un marco que enseña lo que ve la ventana n; lo usan esta vista y el panel flotante (js/solo-app/ventanas-mesa.js) */
const msVacio={mesa:{tipo:'limpiar'},telon:{tipo:'telon',activo:false},ini:{tipo:'iniciativa',activo:false,lista:[]},cuentas:{tipo:'cuentas',lista:[]},grupo:{tipo:'grupo',lista:[]}};
function msEspejo(){
  let vp=null,ocup=false;
  return {reinicia(){vp=null;},async pasa(w,n,sigue){
  if(!w||ocup)return;
  const u=mesaUltimo(n),V=vp&&vp.n===n?vp:{n},ks=Object.keys(msVacio).filter(k=>!(k in V)||V[k]!==u[k]);
  if(!ks.length)return;
  ocup=true;
  try{
    const L=await Promise.all(ks.map(k=>msValida(k==='ini'&&u.ini?{...u.ini,abrir:false}:u[k]||msVacio[k])));
    if(!sigue())return;
    const o=location.origin,md=mesaMedida(n);w.postMessage({tipo:'medida',cm:md&&md.cm||0},o);
    ks.forEach((k,i)=>{const p=L[i];if(p)w.postMessage(p.tipo==='escena'&&!V.visto?{...p,fundido:0}:p,o);V[k]=u[k];});
    V.visto=true;vp=V;
  }catch(e){console.warn('vista previa',e);}finally{ocup=false;}
  }};
}
const msVP=msEspejo();
const msPrevViva=()=>{const n=MS.vent;return msVP.pasa(msMarcoW(),n,()=>MS.ver==='viva'&&MS.vent===n);};
setInterval(()=>{if(MS.ver!=='viva')return;const v=$('#mm-pantalla');if(v&&!v.closest('[hidden]'))msPrevViva();},300);
/* cambia lo que enseña la vista previa: 'borrador' (lo que se prepara, se puede tocar) o 'viva' (lo que está puesto, solo mirar) */
function msVer(v){
  v=v==='viva'?'viva':'borrador';const cambia=MS.ver!==v;MS.ver=v;msVP.reinicia();
  document.querySelectorAll('#ms-ver [data-v]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===v)));
  if(cambia){msOv();msInsp();msPrev();}
}
function msVivasPrev(){
  if(MS.ver==='viva')return;
  const w=msMarcoW();if(!w)return;const o=location.origin,md=mesaMedida(MS.vent);w.postMessage({tipo:'medida',cm:md&&md.cm||0},o);
  try{w.postMessage(mesaIniData(mtFijaId(MS.vent)),o);w.postMessage({tipo:'cuentas',lista:cuParaMesa()},o);if(msGrupoOn())w.postMessage(mesaGrupoData(),o);}catch{}
}
window.addEventListener('message',e=>{const f=$('#ms-prev');if(f&&e.source===f.contentWindow&&e.origin===location.origin&&e.data&&e.data.mesaListo){MS.listo=true;msVP.reinicia();msPrev();}});
setInterval(()=>{const v=$('#mm-pantalla');if(v&&!v.closest('[hidden]')&&MS.capas.some(c=>c.visible&&(c.tipo==='iniciativa'||c.tipo==='turno'||c.tipo==='cuentas'||c.tipo==='grupo')))msVivasPrev();},1000);
/* una ficha arrastrada en la vista previa vuelve aquí con su nueva casilla */
window.addEventListener('message',e=>{const f=$('#ms-prev'),d=e.data&&e.data.mesaToken;if(!f||e.source!==f.contentWindow||e.origin!==location.origin||!d)return;
  mesaFichaMueve(MS.vent,d,MS);});
/* envío a la mesa */
function msEnviar(rapido,telon=true){   // telon:false, la ventana que se abre con este envío lo enseña sin más
  const S=window.__AppShell;if(!S||!S.mesa)return;
  const e=msEscena(false),cg=p=>(p&&p.capas||[]).filter(esCarga).map(c=>c.id).join();
  if(rapido)e.fundido=cg(e)===cg(mesaUltimo(MS.vent).mesa)?0:Math.max(800,e.fundido);   // poner o quitar una pantalla de carga se funde siempre
  const estabaAbierta=!!msEstV().abierta;
  e.ventana=MS.vent;mesaEnvia(e);TAC_F[MS.vent]=tacFirma(e);VIVO_F[MS.vent]=vivoFirma(MS);
  if(!estabaAbierta&&telon){/* la ventana se abre con el telón bajado: los jugadores ven el mensaje hasta que lo subas */
    const ti=$('#mp-tt');let tx=ti?ti.value:'';if(!ti){try{tx=Store.get('mesa-telon-t')||'';}catch{}}
    msEstV().telon=true;mesaEnvia({tipo:'telon',activo:true,texto:tx||T('Empezamos enseguida'),ventana:MS.vent});
    document.querySelectorAll('[data-ms="telon"]').forEach(b=>{b.setAttribute('aria-pressed','true');b.textContent=T('Subir el telón');});}
  MESA_VIVA[MS.vent]=msNormEsc(msSnap());
  const EV=msEstV();EV.que='escena';EV.titulo=MS.nombre;EV.abierta=true;
  if(MS.vent===1){mesaIni=false;mesaEst.congelado=false;}
  _set_mesaEscIni(msIniOn());
  if(mesaEscIni){mesaSendIni(false);const g=mtFijaDe(MS.vent);if(g)mesaFijaEnvia(g.id,false,true);}   /* la ventana con un mapa fijo recibe el orden de ese mapa */
  mesaGrupoSend();
  cuentasMesa();msEstado();
}
function msLimpiar(){const S=window.__AppShell;if(!S||!S.mesa)return;if(MS.vent===1){mesaIni=false;mesaEst.congelado=false;}msEstV().que='nada';_set_mesaEscIni(msIniOn());mesaEnvia({tipo:'limpiar',ventana:MS.vent});msEstado();mesaPanelRender();}
let msLT=0;
function msLive(){if(!MS.live||!msVivo())return;clearTimeout(msLT);msLT=setTimeout(()=>msEnviar(true),250);}
function msCambio(){msSave();msPrev();msLive();msEstado();}
/* cada ventana tiene su propia escena: al cambiar de pestaña se guarda la actual y se carga la de la otra */
function msVentana(n){
  n=Math.trunc(n);if(!(n>=1&&n<=8)||n===MS.vent)return;
  MS.otros[MS.vent]=msNormEsc(msSnap());
  Object.assign(MS,MS.otros[n]||msNormEsc({}));delete MS.otros[n];
  MS.vent=n;MS.sel=null;
  msVP.reinicia();msBarra();msOv();msInsp();msBiblio();msCambio();
}
const msVentLista=()=>[...new Set([1,MS.vent,...Object.keys(MS.otros).map(Number),...(mesaEst.abiertas||[])])].sort((a,b)=>a-b);
/* las pestañas de las ventanas, sobre la vista previa: dónde está cada una (monitor o dispositivo) y qué enseña ahora mismo. Se repasan con cada cambio de estado (msEstado); solo se rehacen si algo cambia */
function msVentTabs(){
  const e=$('#ms-vents');if(!e)return;const L=msVentLista(),ab=mesaEst.abiertas||[];
  const h=L.map(n=>{const d=mesaEsDisp(n),v=mesaVent(n),i=d&&window.__Mandos?window.__Mandos.info(n):null,on=ab.includes(n);
      const q=!on?T('Cerrada'):(v.telon?T('Telón')+' · ':'')+mesaQue(n);
      return '<button type="button" class="ms-vt'+(on?' abierta':'')+'" data-ms="vent" data-n="'+n+'" aria-pressed="'+(n===MS.vent)+'">'+ic(d?'movil':'pantalla')+'<span class="ms-vt-t">'+esc(i&&i.nombre?i.nombre:T('Ventana')+' '+n)+'</span><small>'+esc(q)+'</small></button>';}).join('')
    +(L.length<8?'<button type="button" class="btn sm ghost" data-ms="ventmas" title="'+esc(T('Añadir otra ventana'))+'">'+ic('plusc')+' '+esc(T('Ventana'))+'</button>'
      +'<button type="button" class="btn sm ghost" data-ms="disp" title="'+esc(T('Una ventana que se abre en un móvil o un iPad con un código QR'))+'">'+ic('movil')+' '+esc(T('En un dispositivo'))+'</button>':'')
    +(MS.vent!==1?'<button type="button" class="btn sm ghost danger ms-quita" data-ms="quitarwin" title="'+esc(T('Quitar esta ventana y su escena'))+'">'+ic('trash')+' '+esc(T('Quitar ventana'))+'</button>':'');
  if(e.dataset.h===h)return;
  const f=e.contains(document.activeElement)?document.activeElement.dataset:null;
  e.innerHTML=h;e.dataset.h=h;
  if(f){const b=e.querySelector('[data-ms="'+f.ms+'"]'+(f.n?'[data-n="'+f.n+'"]':''));if(b)b.focus({preventScroll:true});}
}
/* quita la ventana en uso (nunca la 1): cierra la real, olvida su escena y vuelve a la 1 */
async function msQuitarVent(){
  const n=MS.vent;if(n===1)return;
  if(!await Dlg.si(T('¿Quitar la ventana')+' '+n+'? '+T('Se cierra y se pierde su escena.'),{aceptar:T('Quitar'),peligro:true}))return;
  const S=window.__AppShell;if(S&&S.mesa)mesaCierra(n);
  msVentana(1);delete MS.otros[n];msSave();msEstado();
}
/* lo que se prepara ya no es lo que está puesto en la ventana */
const msPend=()=>{const v=mesaViva1(MS.vent);return !!v&&JSON.stringify(v)!==JSON.stringify(msNormEsc(msSnap()));};
/* estado y barras */
function msEstado(){
  const st=$('#ms-st');if(!st)return;
  const E=msEstV(),pend=msPend(),ds=mesaEsDisp(MS.vent);
  const tx=!E.abierta?T('Cerrada: al enviar se abre con el telón bajado')
    :E.que==='nada'?T('La mesa está vacía')
    :T('En la mesa')+': '+mesaQue(MS.vent)+(E.que!=='escena'?'':pend?' · '+T('hay cambios sin enviar'):' · '+T('al día'));
  if(st.textContent!==tx)st.textContent=tx;
  st.classList.toggle('vivo',!!E.abierta&&E.que!=='nada'&&!pend);st.classList.toggle('pend',pend);
  const ab=$('#ms-win');if(ab){ab.dataset.ms=E.abierta?'cerrarwin':'abrirwin';ab.textContent=ds?T('Quitar el dispositivo'):E.abierta?T('Cerrar la ventana'):T('Abrir la ventana');}
  const qr=$('#ms-qr');if(qr)qr.hidden=!ds;
  const lm=$('#ms-limpiar');if(lm)lm.disabled=!E.abierta||E.que==='nada';
  if(MS.ver==='viva')msOv();
  const tt=$('#ms-teltodas');if(tt)tt.hidden=(mesaEst.abiertas||[]).length<2;
  msVentTabs();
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
export {msPuzleEn,msPuzlePon,msPuzleQuita,msVivoRepasa,msMisma,mpPon,tacTapada,mesaHerido,esCarga,esAmb,msCargasHTML,msCargaVer,MS_VIVO,msNotaPublica,msNotaPriv,msEscenaDe,msPonerEnVentana,msSonidoHTML,mesaSonidoGen,mesaSonidoPon,TAC,tacCaja,tacCajaDe,tacId,mesaTacDe,mesaTacRefresca,mesaTacRepite,mesaFichaMueve,mesaImagenes,mesaTactiza,msTactizable,msMapaDe,msMarcaMapa,mesaQue,msEspejo,mpPonHTML,mesaWasActive,CUL,cuSave,mesaCuentasHTML,cuentaAct,cuVis,cuParaMesa,cuentasMesa,msCuenta,msCuentaSync,cuUlt,mesaPanelEl,mesaPanelToggle,mesaPanelRender,mesaPanelHTML,mesaVentanasHTML,mesaPanelAct,mesaIni,mesaIniData,mesaGrupoData,msGrupoResumen,msGrupoOn,mesaGrupoSend,mesaEst,mesaVent,msEstV,MESA_VIVA,msVivas,mesaViva1,mesaVivaEdita,mesaTelon,mesaSendIni,MS,MS_DEF,msId,msNum,msCol,msNorm,msNormTok,msNormEsc,msLoad,msSnap,msSave,msPlSave,msApp,msVivo,msCapa,msSelC,msEj,msNom,msCartas,msCombate,msSrc,msEscena,msTokRes,msMiniC,msMini,msMapaCombate,msPT,msPrev,msPrevViva,msVer,msVivasPrev,msEnviar,msLimpiar,msLT,msLive,msCambio,msVentana,msVentLista,msVentTabs,msQuitarVent,msEstado,msPlSel};
