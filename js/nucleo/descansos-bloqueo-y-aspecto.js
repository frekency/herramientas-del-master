import '../campana/campana-io.js';
import {$,esc,uid} from './utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import '../compendio/compendio-dar.js';
import {lsGet,lsSet} from '../compendio/modulos.js';
import {fold} from '../compendio/conjuros-datos.js';
import {VT_TIPOS} from '../compendio/compendio-libros.js';
import {grBarra,grMovOn} from '../portada/portada-barra-y-vida.js';
import {CP,cpToday} from '../campana/campana-datos.js';
import {CLSN,PJC,pjCargado,pjDatosClase,pjLoad,pjSel} from '../personajes/personajes-motor.js';
import {pjCls,pjCtx,pjHpCls,pjSgn} from '../personajes/personajes.js';
import {pjCA,pjTab} from '../personajes/ficha-completa.js';
import {cpLoaded} from '../campana/campana.js';
import {jugSinPj} from './jugador.js';
import {PREF_DEF,PREFKEY} from './impresion.js';
import {relCalForm,relLoad,relMaster,relModalHTML,relPon,relRender,sesAbre} from '../campana/sesiones-y-reloj.js';
import {dadosBandeja,dadosBandejaOn} from '../dados/dados-bandeja.js';
import {grCu,grFocoLee,grIrPag,grPagAct,grPagPinta,grPags,grPagsIni,grPasa} from '../personajes/grimorio-ficha.js';
/* ---- descansos de la sesión: qué hace, qué recupera y qué no recupera cada personaje, y a qué dedica el tiempo ----
   Se simula el descanso en una copia de cada ficha (Ficha.descansoCorto/Largo no tocan la original): lo que cambia es lo que recupera, lo que sigue gastado es lo que no. */
const DESKEY='camp-descansos-v1',DES_ACT=[['','Descansa sin más'],['fabricar','Fabrica o prepara algo (herramientas, útiles…)'],['otra','Otra tarea']];
let DES=null;   // el descanso que está abierto: {id,t,m,fecha,ses,act:{idPersonaje:{tipo,nota,h}}}
function desLoad(){try{const a=JSON.parse(Store.get(DESKEY)||'[]');return Array.isArray(a)?a:[];}catch{return [];}}
function desSave(a){try{Store.set(DESKEY,JSON.stringify(a.slice(-60)));}catch{}}
const desPJ=()=>(pjCargado||pjLoad(),PJC.filter(f=>f&&f.origen==='campana'&&(!f.estado||f.estado==='activo')));
function descGuia(f,tipo){
  const sim=tipo==='corto'?Ficha.descansoCorto(f,[],pjCtx()):Ficha.descansoLargo(f,pjCtx());
  if(!sim.ok)return {muerto:true};
  const g=sim.f,hace=[],rec=[],no=[],suma=a=>(a||[]).reduce((s,x)=>s+(x||0),0),con=Ficha.mod(f.car.con);
  const dgs=Object.entries(Ficha.clases(f)).map(([c,n])=>({d:Ficha.CLASES[c].d,q:n-((f.dgUsados&&f.dgUsados[c])||0)})).filter(x=>x.q>0);
  if(tipo==='corto'){
    hace.push(dgs.length?'Decidir cuántos dados de golpe gasta ('+dgs.map(x=>x.q+'d'+x.d).join(' + ')+' disponibles): tira cada uno y suma '+pjSgn(con)+' (Constitución).':'No le quedan dados de golpe: no puede curarse con este descanso.');
    no.push('PG: solo cura lo que den los dados de golpe que gaste.');
  }else{
    const pg=Ficha.hpMax(f)-f.hp;rec.push(pg>0?'PG: sube de '+f.hp+' a '+Ficha.hpMax(f):'PG: ya está al máximo');
    const dgR=suma(Object.values(f.dgUsados||{}))-suma(Object.values(g.dgUsados||{}));if(dgR>0)rec.push(dgR+(dgR===1?' dado de golpe':' dados de golpe')+' (hasta la mitad de su nivel)');
    if(f.agot>g.agot)rec.push('Agotamiento: baja un nivel');
    if(g.insp&&!f.insp)rec.push('Inspiración heroica');
  }
  const sl=suma(f.slotsUsados)-suma(g.slotsUsados),slRest=suma(g.slotsUsados);
  if(sl>0)rec.push('Espacios de conjuro: recupera '+sl);
  if((f.pactUsados||0)>(g.pactUsados||0))rec.push('Espacios de pacto: recupera '+(f.pactUsados-g.pactUsados));
  if(slRest>0)no.push('Espacios de conjuro: siguen gastados '+slRest+' (solo los devuelve un descanso largo, salvo los de pacto).');
  for(const q of f.recursos||[]){
    const h=(g.recursos||[]).find(x=>x.id===q.id)||q,r=(q.uso||0)-(h.uso||0);
    if(r>0)rec.push(q.n+': +'+r+(h.uso?' (quedan '+(h.max-h.uso)+'/'+h.max+')':' (al completo)'));
    if((h.uso||0)>0)no.push(q.n+': sigue gastado ('+(h.max-h.uso)+'/'+h.max+' usos)'+(q.rec==='largo'&&tipo==='corto'?' · vuelve con el descanso largo':!q.rec?' · no se recarga solo, el máster lo devuelve':''));
  }
  const act=Object.keys(f.activos||{}).length;if(act)rec.push('Terminan los efectos activos ('+act+')');
  for(const d of Ficha.decisiones(g,pjDatosClase()||{},tipo))hace.push(d.n+': '+d.txt);
  return {hace,rec,no};
}
function descHTML(tipo){
  const L=desPJ(),ul=a=>a.length?'<ul>'+a.map(x=>'<li class="noi18n">'+esc(x)+'</li>').join('')+'</ul>':'<p class="pcsub">—</p>';
  const r=relLoad(),cab='<p class="pcsub noi18n">'+esc(T(tipo==='corto'?'Descanso corto: 1 hora.':'Descanso largo: 8 horas.'))+' '+esc(r?T('El reloj de la campaña ya ha avanzado.'):T('El reloj de la campaña no está configurado: el tiempo no se ha movido.'))+'</p>';
  const pj=L.map(f=>{
    const g=descGuia(f,tipo),a=(DES&&DES.act[f.id])||{},her=Array.isArray(f.otras&&f.otras.herramientas)?f.otras.herramientas.map(x=>String((x&&x.n)||x)).filter(Boolean):[];
    return '<section class="descpj" data-despj="'+esc(f.id)+'"><h4><span class="noi18n">'+esc(f.nombre)+'</span> <small class="pcsub noi18n">'+esc(pjCls(f))+'</small></h4>'
     +(g.muerto?'<p class="pcsub">'+esc(T('Está muerto o agotado del todo: no descansa.'))+'</p>'
      :'<div class="desccols"><div><h5>'+esc(T('Tiene que hacer'))+'</h5>'+ul(g.hace.length?g.hace:['Nada: descansa.'])+'</div><div><h5>'+esc(T('Recupera'))+'</h5>'+ul(g.rec)+'</div><div><h5>'+esc(T('No recupera'))+'</h5>'+ul(g.no)+'</div></div>')
     +'<div class="descact"><label class="f">'+esc(T('Durante el descanso'))+'<select data-desact>'+DES_ACT.map(([k,l])=>'<option value="'+k+'"'+(a.tipo===k?' selected':'')+'>'+esc(T(l))+'</option>').join('')+'</select></label>'
     +'<span class="desextra"'+(a.tipo?'':' hidden')+'><label class="f">'+esc(T('Qué hace y con qué'))+'<input data-desnota maxlength="200" list="desdl-'+esc(f.id)+'" value="'+esc(a.nota||'')+'" class="noi18n" placeholder="'+esc(T('p. ej. pociones con útiles de herborista'))+'"></label>'
     +'<label class="f">'+esc(T('Horas'))+'<input data-deshoras type="number" min="0" max="24" step="0.5" value="'+esc(a.h||'')+'" style="width:80px"></label><datalist id="desdl-'+esc(f.id)+'">'+her.map(x=>'<option value="'+esc(x)+'">').join('')+'</datalist></span></div></section>';
  }).join('');
  const hist=desLoad().filter(x=>x.id!==(DES&&DES.id)).slice(-5).reverse().map(x=>{
    const cuando=x.m?Harptos.texto(Harptos.fecha(Math.floor(x.m/1440)))+' '+Harptos.hora(x.m):x.fecha,
      q=Object.entries(x.act||{}).map(([id,v])=>{const f=PJC.find(y=>y.id===id);return (f?f.nombre:'?')+': '+T((DES_ACT.find(z=>z[0]===v.tipo)||[0,v.tipo])[1])+(v.nota?' — '+v.nota:'')+(v.h?' ('+v.h+' h)':'');}).join(' · ');
    return '<li class="noi18n">'+esc(cuando)+' · '+esc(T(x.t==='corto'?'Descanso corto':'Descanso largo'))+': '+esc(q)+'</li>';}).join('');
  return cab+(pj||'<p class="pcsub">'+esc(T('No hay personajes activos en la campaña.'))+'</p>')
    +(hist?'<h4>'+esc(T('Descansos anteriores con actividad'))+'</h4><ul class="pjlist">'+hist+'</ul>':'')
    +'<div class="inline"><button type="button" class="btn primary" data-act="sesclose">'+esc(T('Cerrar'))+'</button></div>';
}
function descAbre(tipo){
  DES={id:uid(),t:tipo,m:(relLoad()||{}).min||0,fecha:cpToday(),ses:(Notas.activa(CP)||{}).id||'',act:{}};
  sesAbre(tipo==='corto'?'Descanso corto':'Descanso largo',descHTML(tipo));
}
function desAnota(el){
  const box=el.closest&&el.closest('[data-despj]');if(!DES||!box)return;
  const id=box.dataset.despj,tipo=box.querySelector('[data-desact]').value,nota=box.querySelector('[data-desnota]').value.slice(0,200),h=Math.max(0,Math.min(24,+box.querySelector('[data-deshoras]').value||0));
  box.querySelector('.desextra').hidden=!tipo;
  if(tipo)DES.act[id]={tipo,nota,h};else delete DES.act[id];
  const l=desLoad(),i=l.findIndex(x=>x.id===DES.id);
  if(Object.keys(DES.act).length){if(i>=0)l[i]=DES;else l.push(DES);}else if(i>=0)l.splice(i,1);
  desSave(l);
}
document.addEventListener('change',e=>{if(e.target.matches&&e.target.matches('[data-desact]'))desAnota(e.target);});
document.addEventListener('input',e=>{if(e.target.matches&&e.target.matches('[data-desnota],[data-deshoras]'))desAnota(e.target);});
async function relActuar(act){
  if(!relMaster())return;   // el reloj solo lo mueve el máster
  const r=relLoad();
  if(act==='relcorto'||act==='rellargo'){   // suma el tiempo (si hay reloj) y enseña qué hace cada personaje en ese descanso
    const largo=act==='rellargo';
    if(r){if(largo&&!Harptos.puedeLargo(r)&&!await Dlg.si(T('Aún no han pasado 24 horas desde el último descanso largo. ¿Hacerlo igualmente?'),{aceptar:T('Hacerlo igualmente')}))return;
      relPon(largo?Harptos.largo(r):Harptos.corto(r));toast(T(largo?'+8 horas (descanso largo)':'+1 hora (descanso corto)'));}
    descAbre(largo?'largo':'corto');return;
  }
  if(act==='relabrir'){sesAbre('Reloj de campaña',relModalHTML());return;}
  if(act==='relinit'){
    const cal=relCalForm();if(!cal){toast(T('El calendario propio necesita al menos un mes'));return;}
    const n=Harptos.nuevo(+$('#rel-a').value||(cal.modo==='gregoriano'?new Date().getFullYear():1492),+$('#rel-m').value||1,+$('#rel-di').value||1,Math.min(23,Math.max(0,+$('#rel-ho').value||0)),cal);   // la fecha se entiende en el calendario elegido, que se queda en el reloj
    relPon(n);sesAbre('Reloj de campaña',relModalHTML());toast(T('Reloj puesto en hora'));return;
  }
  if(!r)return;
  if(act==='relcal'){   // cambia el calendario del reloj en marcha: conserva los minutos (el tiempo transcurrido) y la fecha se calcula de nuevo
    const cal=relCalForm();if(!cal){toast(T('El calendario propio necesita al menos un mes'));return;}
    if(Harptos.calIgual(cal,r.cal)){toast(T('Ese ya es el calendario de la campaña'));return;}
    if(!await Dlg.si(T('¿Cambiar el calendario de la campaña? El reloj conserva el tiempo transcurrido, pero su fecha se calcula de nuevo con el calendario nuevo, y las fechas del mundo de las sesiones y los eventos se leen con él: las que no existan en el nuevo quedan sin fecha hasta que vuelvas al anterior.'),{aceptar:T('Cambiar de calendario')}))return;
    const r1=relLoad();if(!r1)return;relPon({...r1,cal});sesAbre('Reloj de campaña',relModalHTML());toast(T('Calendario cambiado'));return;
  }
  if(act==='relrest'){   // retroceso: pide confirmación y pasa por relPon igual que el avance; no pasa del inicio de la campaña
    const m=Math.round((+$('#rel-rd').value||0)*1440+(+$('#rel-rh').value||0)*60);if(m<=0){toast(T('Indica días u horas'));return;}
    const max=Harptos.puedeRestar(r);if(max<=0){toast(T('El reloj ya está en la fecha de inicio de la campaña'));return;}
    const q=Math.min(m,max);
    if(!await Dlg.si(T('¿Retroceder el reloj de la campaña')+' '+Harptos.desc(q)+'?'+(q<m?' '+T('Es lo máximo: no puede pasar del inicio de la campaña.'):'')+' '+T('Se apunta en los últimos movimientos.'),{aceptar:T('Retroceder')}))return;
    const r1=relLoad();if(!r1)return;relPon(Harptos.restar(r1,m,'Retroceso'));sesAbre('Reloj de campaña',relModalHTML());toast('−'+Harptos.desc(Math.min(m,Harptos.puedeRestar(r1))));return;
  }
  if(act==='relsum'){const m=Math.round((+$('#rel-d').value||0)*1440+(+$('#rel-h').value||0)*60);if(m<=0){toast(T('Indica días u horas'));return;}relPon(Harptos.sumar(r,m,$('#rel-q').value));sesAbre('Reloj de campaña',relModalHTML());toast('+'+Harptos.desc(m));}
  else if(act==='relclima'){
    const clima=(r0,n)=>Harptos.clima(Harptos.fecha(Math.floor(r0.min/1440)).estacion,n);
    const pon=n=>{const r1=relLoad();if(!r1)return;const c=clima(r1,n);relPon({...r1,clima:c});sesAbre('Reloj de campaña',relModalHTML());toast(c);};   // con la bandeja, el reloj puede haber cambiado mientras ruedan los dados: se relee
    if(!dadosBandejaOn()){pon(1+Math.floor(Math.random()*20));return;}
    dadosBandeja({grupos:[{qty:1,sides:20}],etq:T('Clima'),tipo:'otra',cuenta:R=>({notas:[...(R.notas||[]),clima(r,R.base)]})}).then(R=>{if(R)pon(R.base);});
  }
}
relRender();

/* ---- bloqueo de pantalla: en la app de escritorio y en el navegador (a mano, con Ctrl+Mayús+L, o por inactividad) ----
   En la web y en el escritorio los datos van a sessionStorage (se vacían al cerrar la pestaña o la app): el PIN y el estado «bloqueada» van siempre a
   localStorage, que no se vacía, para que cerrar y reabrir no deje la mesa abierta con la sesión de la cuenta guardada. En el navegador es un candado de
   cortesía: no protege frente a quien abra las herramientas del navegador; la app de escritorio no es distinta en eso, pero allí no hay consola a mano. */
const lkAlm=()=>Store.native;
let lkUlt=Date.now(),lkFallos=0,lkHasta=0;
const lkLeer=()=>{try{const o=JSON.parse(lkAlm().get('bloqueo-v1')||'{}');return o&&typeof o==='object'?o:{};}catch{return {};}};
const lkCfg=()=>{const c=lkLeer();return {pin:c.pin&&typeof c.pin.hash==='string'?c.pin:null,auto:Bloqueo.MINUTOS.includes(c.auto)?c.auto:0,msg:typeof c.msg==='string'?c.msg.slice(0,140):'',on:!!c.on};};
const lkGuardar=p=>{try{lkAlm().set('bloqueo-v1',JSON.stringify({...lkLeer(),...p}));}catch{}};
const lkActivo=()=>!$('#lockscr').hidden;
function lkPinta(si){
  const o=$('#lockscr');o.hidden=!si;
  document.documentElement.classList.toggle('bloqueado',!!si);   // con la base de cuero, oculta la app y deja ver la carta viva del fondo (ver estilo-cuero.css)
  document.querySelectorAll('body > *:not(#lockscr)').forEach(n=>{if(si){if(!n.inert){n.inert=true;n.dataset.lkInert='1';}}else if(n.dataset.lkInert){n.inert=false;delete n.dataset.lkInert;}});
  clearTimeout(lkTDuerme);
  if(si){$('#lk-msg').textContent=lkCfg().msg||T('Partida en pausa. Vuelvo enseguida.');$('#lk-pin').value='';$('#lk-err').textContent='';o.classList.add('lk-dormido');}   // en reposo: solo el fondo; el formulario sale al pulsar una tecla (lkDespierta)
  else o.classList.remove('lk-dormido');
}
let lkTDuerme=0;
function lkDuerme(){clearTimeout(lkTDuerme);if(!lkActivo())return;$('#lk-pin').value='';$('#lk-err').textContent='';$('#lockscr').classList.add('lk-dormido');try{document.activeElement.blur();}catch{}}
function lkProgramaDuerme(){clearTimeout(lkTDuerme);lkTDuerme=setTimeout(()=>{if(!lkActivo())return;if($('#lk-pin').value||Date.now()<lkHasta)lkProgramaDuerme();else lkDuerme();},20000);}   // sin tocar nada durante 20 s, el formulario vuelve a esconderse
function lkDespierta(){const o=$('#lockscr');if(!lkActivo()||!o.classList.contains('lk-dormido'))return false;o.classList.remove('lk-dormido');try{$('#lk-pin').focus();}catch{}lkProgramaDuerme();return true;}
function lkBloquear(){
  if(lkActivo())return;
  if(!lkCfg().pin){toast(T('Pon un PIN en Preferencias para poder bloquear'));document.dispatchEvent(new CustomEvent('hdm-pfir',{detail:{foco:'pin'}}));return;}   // tanda 3b: a las Preferencias de la página Cuenta, con el foco en «Nuevo PIN» (pfIr, js/mesa/mesa-master.js)
  lkGuardar({on:true});lkPinta(true);
}
async function lkIntentar(){
  const c=lkCfg(),falta=Math.ceil((lkHasta-Date.now())/1000);
  if(falta>0){$('#lk-err').textContent=T('Espera')+' '+falta+' s';return;}
  if(await Bloqueo.verificar($('#lk-pin').value,c.pin)){lkFallos=0;lkHasta=0;lkGuardar({on:false});lkPinta(false);lkUlt=Date.now();return;}
  lkFallos++;const e=Bloqueo.espera(lkFallos);lkHasta=e?Date.now()+e*1000:0;
  $('#lk-err').textContent=T('PIN incorrecto')+(e?' · '+T('Espera')+' '+e+' s':'');$('#lk-pin').value='';$('#lk-pin').focus();
}
function lkPrefs(){
  const sec=$('#pf-lock');if(!sec)return;
  const c=lkCfg();
  $('#lk-estado').textContent=c.pin?T('El PIN está puesto.'):T('Todavía no hay PIN.');
  $('#lk-quitar').hidden=!c.pin;$('#lk-auto').value=String(c.auto);$('#lk-mm').value=c.msg;$('#lk-new').value='';$('#lk-new2').value='';
}
async function lkGuardarPin(){
  const a=$('#lk-new').value,b=$('#lk-new2').value;
  if(!Bloqueo.validar(a)){toast(T('El PIN tiene de 4 a 16 caracteres, sin espacios'));return;}
  if(a!==b){toast(T('Los dos PIN no coinciden'));return;}
  lkGuardar({pin:await Bloqueo.crear(a)});lkPrefs();toast(T('PIN guardado'));
}
$('#lock-btn').title=T('Bloquear la pantalla')+' (Ctrl+Mayús+L)';
{
  for(const ev of ['pointerdown','pointermove','keydown','wheel'])window.addEventListener(ev,()=>{if(!lkActivo())lkUlt=Date.now();},{capture:true,passive:true});
  window.addEventListener('keydown',e=>{
    if(lkActivo()){
      if(lkDespierta())return;   // la primera tecla muestra el formulario y, con el foco ya en el PIN, se escribe en él
      lkProgramaDuerme();
      if(!(e.target&&e.target.id==='lk-pin')){e.stopImmediatePropagation();e.preventDefault();}return;}
    if((e.ctrlKey||e.metaKey)&&e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='l'){e.preventDefault();e.stopImmediatePropagation();lkBloquear();}
  },true);
  document.addEventListener('pointerdown',()=>{lkDespierta();},true);   // en una pantalla táctil no hay tecla: un toque también lo muestra
  document.addEventListener('input',e=>{if(e.target.id==='lk-pin'&&lkActivo())lkProgramaDuerme();});
  document.addEventListener('submit',e=>{if(e.target.id==='lk-form'){e.preventDefault();lkIntentar();}});
  document.addEventListener('change',e=>{
    if(e.target.id==='lk-auto')lkGuardar({auto:+e.target.value});
    else if(e.target.id==='lk-mm')lkGuardar({msg:e.target.value.slice(0,140)});
  });
  window.addEventListener('storage',e=>{if(e.key!=='bloqueo-v1')return;const c=lkCfg();if(c.on&&c.pin&&!lkActivo())lkPinta(true);else if(!c.on&&lkActivo())lkPinta(false);});   // otra pestaña bloquea o desbloquea: esta la sigue
  setInterval(()=>{const c=lkCfg();if(c.pin&&!lkActivo()&&Bloqueo.tocaBloquear(Date.now(),lkUlt,c.auto))lkBloquear();},5000);
  {const c=lkCfg();if(c.on&&c.pin)lkPinta(true);else if(c.on)lkGuardar({on:false});}   // si cerraste la app bloqueada, sigue bloqueada
}
let PREFS={...PREF_DEF(LANG),...(lsGet(PREFKEY)||{}),lang:LANG};
const U_DEF={m:['d',10/3],metro:['d',10/3],metros:['d',10/3],pie:['d',1],pies:['d',1],ft:['d',1],feet:['d',1],foot:['d',1],casilla:['d',5],casillas:['d',5],
  km:['l',1/1.5],'kilómetro':['l',1/1.5],'kilómetros':['l',1/1.5],kilometro:['l',1/1.5],kilometros:['l',1/1.5],milla:['l',1],millas:['l',1],mile:['l',1],miles:['l',1],
  kg:['w',2],kilo:['w',2],kilos:['w',2],kilogramo:['w',2],kilogramos:['w',2],lb:['w',1],lbs:['w',1],libra:['w',1],libras:['w',1],pound:['w',1],pounds:['w',1]};
const U_SRC=`(?<![\\w.,])(\\d+(?:[.,]\\d+)?)(?:\\s*\\/\\s*(\\d+(?:[.,]\\d+)?))?(\\s*|-)(${Object.keys(U_DEF).sort((a,b)=>b.length-a.length).join('|')})(?![\\wáéíóúñü])`;
const U_RE=new RegExp(U_SRC,'gi'),U_RE1=new RegExp(U_SRC,'i');
const U_SKIP='script,style,textarea,input,select,option,code,pre,.u,.nou';
const uNum=s=>parseFloat(String(s).replace(',','.'));
const uFmt=v=>(Math.round(v*100)/100).toLocaleString(LANG);
function uShow(k,a,b){
  const two=f=>b!=null?`${uFmt(f(a))}/${uFmt(f(b))}`:uFmt(f(a)),one=f=>f(b??a)===1;
  if(k==='d'){
    const dm=`${two(v=>v*.3)} m`,dft=`${two(v=>v)} ${T(one(v=>v)?'pie':'pies')}`,dsq=`${two(v=>v/5)} ${T(one(v=>v/5)?'casilla':'casillas')}`;
    if(PREFS.dist==='all')return `${dm} · ${dft} · ${dsq}`;
    if(PREFS.dist==='ft')return dft;
    if(PREFS.dist==='sq')return dsq;
    return dm;
  }
  if(k==='l'){const km=`${two(v=>v*1.5)} km`,mi=`${two(v=>v)} ${T(one(v=>v)?'milla':'millas')}`;return PREFS.dist==='all'?`${km} · ${mi}`:PREFS.dist==='m'?km:mi;}
  return PREFS.peso==='lb'?`${two(v=>v)} lb`:`${two(v=>v/2)} kg`;
}
function uPaint(s){
  const txt=uShow(s.dataset.k,+s.dataset.a,s.dataset.b!=null?+s.dataset.b:null);
  s.textContent=txt;const cv=fold(txt).replace(/\s/g,'')!==fold(s.dataset.o).replace(/\s/g,'');
  s.classList.toggle('cv',cv);if(cv)s.title=`${T('Original')}: ${s.dataset.o}`;else s.removeAttribute('title');
}
function unitsIn(root){
  const base=root.nodeType===3?root.parentElement:root;
  if(!base||base.closest?.(U_SKIP))return;
  const nodes=[];
  if(root.nodeType===3)nodes.push(root);else{const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);for(let n;(n=w.nextNode());)nodes.push(n);}
  for(const n of nodes){
    if(!/\d/.test(n.data)||!U_RE1.test(n.data)||n.parentElement?.closest(U_SKIP))continue;
    const f=document.createDocumentFragment();let last=0;
    for(const m of n.data.matchAll(U_RE)){
      const [k,fac]=U_DEF[m[4].toLowerCase()];
      f.append(n.data.slice(last,m.index));
      const s=document.createElement('span');s.className='u';s.dataset.k=k;s.dataset.a=uNum(m[1])*fac;if(m[2])s.dataset.b=uNum(m[2])*fac;s.dataset.o=m[0];
      uPaint(s);f.append(s);last=m.index+m[0].length;
    }
    f.append(n.data.slice(last));n.replaceWith(f);
  }
}
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1||n.nodeType===3)unitsIn(n);}).observe(document.body,{childList:true,subtree:true});
function setPref(k,v){PREFS[k]=v;lsSet(PREFKEY,PREFS);document.querySelectorAll('.u').forEach(uPaint);toast('Preferencias guardadas');}
$('#pf-dist').addEventListener('change',e=>setPref('dist',e.target.value));
$('#pf-peso').addEventListener('change',e=>setPref('peso',e.target.value));
$('#pf-dados').addEventListener('change',e=>setPref('bandejaDados',!!e.target.checked));   // bandeja de dados 3D (dadosBandeja); sin guardar = sí
// las mismas que en la barra: se cambian allí para no duplicar la lógica
for(const k of ['view'])$('#pf-'+k).addEventListener('change',e=>{const b=$('#'+k);b.value=e.target.value;b.dispatchEvent(new Event('change'));});
/* Zonas de estilo (Grimorio por zona y anillos): siempre activas para todos, sin opción en Preferencias. Van en html[data-estilo],
   que ya pone el script de arranque (mismas zonas, mismo orden) para que la página no parpadee; aquí se garantiza por si acaso. La preferencia
   antigua PREFS.estilo (copias y cuentas de antes) se ignora: no se lee ni se escribe. */
const ESTILO_ZONAS=['grimorio-ficha','grimorio-compendio','grimorio-campana','grimorio-diario','anillos','grimorio-cronica'];
document.documentElement.dataset.estilo=ESTILO_ZONAS.join(' ');
/* Efectos del Grimorio de la ficha (fase 2, encargo D): borrón de tinta en un 20 natural tirado desde la hoja y lacre al terminar un
   descanso largo. Interruptor propio en PREFS.efectos (sin guardar = sí; viaja con las preferencias a la cuenta y a la copia completa),
   aparte de ESTILO_ZONAS porque no es una zona (se cambia solo con el interruptor «Efectos» de la barra, grBarra; no está en Preferencias): no hace falta atributo en <html> ni leerlo al arrancar, porque el CSS solo pinta los
   nodos que crea grEfecto(). Solo con «grimorio-ficha» encendido y nunca si el sistema pide menos movimiento. Cada efecto es un <span>
   vacío con aria-hidden dentro de #toast (su texto no cambia) y se quita solo al acabar la animación (≤ 700 ms) o, si no llega a
   correr, por tiempo; si el aviso se reescribe antes, su textContent ya lo borra. Sin efectos no se crea nada: el DOM es el de siempre. */
const GR_EFECTO_MS=700;
function grEfectosOn(){return (document.documentElement.dataset.estilo||'').split(' ').includes('grimorio-ficha')&&PREFS.efectos!==false&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);}
function grEfecto(tipo){
  if(!grEfectosOn())return;const t=$('#toast');if(!t)return;
  t.querySelectorAll('.gr-efecto').forEach(x=>x.remove());
  const e=document.createElement('span');e.className='gr-efecto gr-'+tipo;e.setAttribute('aria-hidden','true');t.append(e);
  const fuera=()=>{clearTimeout(k);e.remove();},k=setTimeout(fuera,GR_EFECTO_MS+100);e.addEventListener('animationend',fuera,{once:true});}
// el interruptor «Efectos» de la barra guarda la preferencia y repinta su estado y la marca html[data-grefectos]
function grEfectosPon(on){setPref('efectos',!!on);try{grBarra();}catch{}grEfectosPinta();}
/* Anillos de recurso (interruptor «anillos»): presentación pura sobre PG, espacios de conjuro y usos. Apagado no se genera nada.
   <progress> nativo da la semántica (aria-label + aria-valuetext); el relleno sale de --anillo-v (porcentaje calculado aquí) y el
   centro, siempre visible, va con aria-hidden para no anunciarse dos veces. Colores: ok / warn / crit, como la barra de PG. */
function anillosOn(){return !aniImprime&&(document.documentElement.dataset.estilo||'').split(' ').includes('anillos');}
var aniImprime=false;   // mientras se imprime la página con el navegador (Ctrl+P), las barras y los puntos de siempre (ver el beforeprint del Grimorio)
/* Grimorio de la ficha (fase 2, encargo E): la hoja como libro. Con «grimorio-ficha» la página izquierda lleva además el anillo de PG y el
   escudo de CA (grVitHTML) y cada fila de huecos su cuenta «libres/total». Es marcado extra sin controles (ni data-act ni data-pj* ni ids):
   los mismos botones de siempre siguen ahí. El CSS solo lo enseña en el libro (pantalla ancha); en el móvil se ven el número, la barra de
   PG y la CA de la franja, como siempre. Apagado no se genera nada: el HTML es el de siempre. Al cambiar el interruptor se repinta la hoja. */
function grFichaOn(){return !grImprime&&(document.documentElement.dataset.estilo||'').split(' ').includes('grimorio-ficha');}
var grImprime=null;   // mientras se imprime la página con el navegador, la hoja de siempre (encargo H: ver grImprimeAntes)
function grVitHTML(f,mx,pct){
  const hp=Math.min(mx,Math.max(0,f.hp)),v=mx?Math.round(hp/mx*1000)/10:0,cc=pjCA(f);
  return '<div class="grvit"><div class="grvit-pg"><span class="pjlbl">'+esc(T('Puntos de vida'))+'</span><span class="grpg '+pjHpCls(pct)+'">'
   +'<progress class="grpg-p" value="'+hp+'" max="'+Math.max(1,mx)+'" style="--grpg-v:'+v+'" aria-label="'+esc(T('Puntos de vida'))+'" aria-valuetext="'+esc(f.hp+' de '+mx+(f.temp?', '+f.temp+' temporales':''))+'">'+esc(f.hp+' / '+mx)+'</progress>'
   +'<span class="grpg-c" aria-hidden="true"><b>'+f.hp+'</b><small>'+esc(T('de'))+' <b>'+mx+'</b></small>'+(f.temp?'<small class="grpg-t">+'+f.temp+' '+esc(T('temp.'))+'</small>':'')+'</span></span></div>'
   +'<div class="grvit-ca"><span class="pjlbl">'+esc(T('Clase de armadura'))+'</span><span class="grca" role="img" aria-label="'+esc(T('Clase de armadura')+' '+cc.v)+'">'
   +'<svg viewBox="0 0 100 104" aria-hidden="true" focusable="false"><path class="grca-forma" d="M50 4 L92 16 V52 C92 78 70 92 50 100 C30 92 8 78 8 52 V16 Z"/><path class="grca-int" d="M50 11 L85 21 V52 C85 73 67 85 50 92 C33 85 15 73 15 52 V21 Z"/></svg>'
   +'<b aria-hidden="true">'+esc(cc.v)+'</b></span>'+(cc.o?'<small class="grca-o">'+esc(cc.o)+'</small>':'')+'</div></div>';
}
/* Grimorio de la ficha (fase 2, encargo F1): estilo propio por clase y libro de alto fijo con páginas. Con «grimorio-ficha» la hoja lleva
   data-clase (la clase de más nivel si es una de las 12 del manual; en un empate, la primera que se tomó), data-grnom si el nombre es largo
   (para encoger la letra a mano y que quepa en la página) y, tras las dos páginas, su pie
   (grPieHTML): el paginador «página N de M» de la página derecha (el atajo grande del descanso largo que iba al pie de la izquierda se quitó
   en el encargo H, a petición del Sr. Soto: ya está el «Largo» de la fila Descanso, y su sitio es para los recursos). El CSS solo lo enseña en el libro (desde 861 px); en el móvil, la vista
   previa y la impresión no se ven. El paginador no es un control de la ficha. Desde el encargo H pasa las páginas interiores de la pestaña
   (grIrPag, más abajo); solo con la página del encargo G abierta (descanso, decisiones, subida de nivel) sigue desplazando la página derecha
   (.pjmain, con su propio scroll) de pantalla en pantalla: N y M salen de scrollTop, clientHeight y scrollHeight y se recalculan al
   desplazar y al cambiar el tamaño de la ventana. Los extremos llevan aria-disabled (el botón conserva el foco). */
function grNom(f){const l=[...String(f.nombre||'')].length;return l>22?'xl':l>16?'l':l>12?'m':'';}   // nombres largos: letra a mano más pequeña para que quepan en la página
/* lema de cada clase bajo el nombre (los mismos textos que --grl-lema en el CSS del libro): es lo que se ve mientras no haya título propio */
const GR_LEMA={artifice:'Planos de lo imposible',barbaro:'Crónica de la furia',bardo:'Cancionero de caminos',brujo:'Libro del pacto',clerigo:'Salterio de la fe',druida:'Herbario de lo salvaje',explorador:'Cuaderno de rastros',
  guerrero:'Armería y crónicas de guerra',hechicero:'Linaje de la chispa',mago:'Tomo del arcano',monje:'Sutras del camino',paladin:'Códice del juramento',picaro:'Diario de sombras'};
/* título del personaje (decisión del Sr. Soto): sustituye al lema de la clase bajo el nombre. En campaña lo pone el máster (Configuración);
   en un personaje libre, su dueño (Notas › Identidad). Viaja en la ficha (tabla personajes), no en las notas del máster */
function grTituloHTML(f){
  return '<p class="pcsub">'+esc(T('Se muestra bajo el nombre. Déjalo vacío para usar el lema de la clase.'))+'</p><div class="pjrow"><label>'+esc(T('Título del personaje'))
    +'<input data-pjf="titulo" maxlength="40" value="'+esc(f.titulo||'')+'" placeholder="'+esc(GR_LEMA[grClase(f)]||'')+'"></label>'
    +'<button type="button" class="btn" data-act="pjtitrst"'+(f.titulo?'':' disabled')+'>'+esc(T('Restablecer'))+'</button></div>';
}
function grClase(f){const n={};let c='',x=0;for(const l of f.niveles||[])n[l.c]=(n[l.c]||0)+1;for(const l of f.niveles||[])if(n[l.c]>x){x=n[l.c];c=l.c;}return CLSN[c]?c:'';}
function grPieHTML(){
  return '<nav class="grpag" aria-label="'+esc(T('Páginas de la hoja'))+'"><button type="button" class="btn grpag-b" data-grpag="-1" aria-label="'+esc(T('Página anterior'))+'" aria-disabled="true">‹</button>'
   +'<p class="grpag-t">'+esc(T('página'))+' 1 '+esc(T('de'))+' 1</p><button type="button" class="btn grpag-b" data-grpag="1" aria-label="'+esc(T('Página siguiente'))+'" aria-disabled="true">›</button><p class="sr-only grpag-av" aria-live="polite"></p></nav>';
}
const grPagPaso=m=>Math.max(40,m.clientHeight-48);   // cada página deja a la vista el final de la anterior (lo que tapan los bordes que se desvanecen)
function grPag(sh){
  sh=sh||document.querySelector('#pj-body>.pjsheet');if(sh&&sh.hasAttribute('data-grpags')){grPagPinta(sh);return;}   // páginas interiores (encargo H)
  const nav=sh&&sh.querySelector('.grpag'),m=sh&&sh.querySelector('.pjmain');if(!nav||!m)return;
  const max=m.scrollHeight-m.clientHeight,libro=nav.getClientRects().length&&getComputedStyle(m).overflowY!=='visible'&&max>2,paso=grPagPaso(m);
  const tot=libro?Math.ceil(max/paso)+1:1,n=!libro?1:m.scrollTop>=max-2?tot:Math.min(tot,Math.floor((m.scrollTop+2)/paso)+1);
  nav.dataset.n=n;const t=nav.querySelector('.grpag-t'),txt=T('página')+' '+n+' '+T('de')+' '+tot;if(t.textContent!==txt)t.textContent=txt;
  const [a,b]=nav.querySelectorAll('.grpag-b');a.setAttribute('aria-disabled',String(n<=1));b.setAttribute('aria-disabled',String(n>=tot));
}
let grPagRO=null,grPagRaf=0,grPjVisto='';
function grPagIni(scr){
  if(grPagRO){grPagRO.disconnect();grPagRO=null;}
  const sh=document.querySelector('#pj-body>.pjsheet');grPjVisto=sh?pjSel+'':'';if(!sh||!sh.querySelector('.grpag'))return;
  if(sh.hasAttribute('data-grpags')){grPagsIni(sh,scr);return;}   // páginas interiores (encargo H)
  if(scr){const m=sh.querySelector('.pjmain'),r=sh.querySelector('.pjres');if(m)m.scrollTop=scr.m;if(r)r.scrollTop=scr.r;}
  if(window.ResizeObserver){grPagRO=new ResizeObserver(()=>grPag(sh));sh.querySelectorAll('.pjmain,.pjpan').forEach(x=>grPagRO.observe(x));}
  grPag(sh);
}
/* antes de repintar la misma hoja (gastar un hueco, curar, tirar…), dónde estaba cada página del libro, para dejarla igual */
function grScrollLee(){
  const sh=document.querySelector('#pj-body>.pjsheet');if(!sh||!sh.querySelector('.grpag')||grPjVisto!==pjSel+''||sh.dataset.tab!==pjTab)return null;
  if(sh.hasAttribute('data-grpags')){const cu=grCu(grPags(sh)[grPagAct(sh)]);return {m:0,r:(sh.querySelector('.pjres')||{}).scrollTop||0,c:cu?cu.scrollTop:0,foco:grFocoLee(sh)};}   // encargo H: la página la guarda grPgVa
  return {m:(sh.querySelector('.pjmain')||{}).scrollTop||0,r:(sh.querySelector('.pjres')||{}).scrollTop||0};
}
document.addEventListener('scroll',e=>{const m=e.target;if(!(m instanceof Element)||!m.classList.contains('pjmain'))return;
  if(!grPagRaf)grPagRaf=requestAnimationFrame(()=>{grPagRaf=0;grPag(m.closest('.pjsheet'));});},{capture:true,passive:true});
addEventListener('resize',()=>grPag());
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-grpag]');if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')return;
  const sh=b.closest('.pjsheet'),m=sh&&sh.querySelector('.pjmain'),nav=b.closest('.grpag');if(!m)return;
  if(sh.hasAttribute('data-grpags')){grIrPag(sh,grPagAct(sh)+(+b.dataset.grpag));return;}   // páginas interiores (encargo H)
  const n=+(nav.dataset.n||1),paso=grPagPaso(m),dest=+b.dataset.grpag>0?n*paso:(n-2)*paso;
  if(GR_VT&&grEfectosOn()){grPasa(sh,+b.dataset.grpag>0?'forward':'backward',true,()=>{m.scrollTop=Math.max(0,dest);grPag(sh);});return;}   // con efectos, la página se pasa (encargo F2)
  const ya=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;m.scrollTo({top:Math.max(0,dest),behavior:ya?'auto':'smooth'});if(ya)grPag(sh);});   // sin animación, la cuenta se pone al día en el acto
/* Grimorio de la ficha (fase 2, encargo F2): efectos de página, como el prototipo. Todos cuelgan de la preferencia de efectos (PREFS.efectos,
   la del encargo D) y solo actúan con grEfectosOn(): «grimorio-ficha» encendido, la casilla marcada y sin «menos movimiento». Sin efectos, cada
   cambio se hace en el acto, como siempre, y el DOM es el de siempre.
   - html[data-grefectos] (grEfectosPinta): solo con «grimorio-ficha» y la casilla; lo lee el CSS de la esquina doblada, la tinta, los diálogos
     y las filas de habilidades (el movimiento, además, solo sin «menos movimiento»). No es una zona de ESTILO_ZONAS ni se lee al arrancar: la
     hoja se pinta después de este script.
   - Pasar página (grPasa): al cambiar de cinta y con ‹ ›, la página derecha gira con una View Transition (tipos forward/backward según el
     orden de las pestañas o el sentido del paginador, más «interior» en el paginador y «gr-pasa» para el CSS). Lo que cambia la hoja es el
     mismo código de siempre, en el mismo orden, dentro de la transición; se aplica una sola vez y siempre: si el navegador no la tiene, la
     salta o no llega a hacer la foto en GR_PASA_ESPERA ms, se aplica en el acto. El foco se queda donde estaba (la cinta o el botón pulsados).
     Al pasar, la esquina doblada se levanta (grPliega: animación de su ::after, sin nodos).
   - Tinta (grTinta): si los PG del mismo personaje cambian al repintar la hoja, el número nuevo se escribe (clase gr-escribe, que se quita
     sola al acabar) y el anillo de PG va del valor anterior al nuevo (grAnillo: el --grpg-v del style, que al final vuelve a ser el pintado).
     El texto accesible (value, aria-valuetext) es el nuevo desde el principio. */
const GR_VT=VT_TIPOS;
const GR_PASA_ESPERA=120,GR_TINTA_MS=700;
function grEfectosPinta(){const H=document.documentElement;if(grFichaOn()&&PREFS.efectos!==false)H.dataset.grefectos='';else delete H.dataset.grefectos;}
grEfectosPinta();
/* La carta del fondo (#fondo, dibujada por FondoMapa.construir; contrato de datos en el script fondo-mapa-core). fondoPinta() es el ÚNICO
   punto de enganche: pide los datos a fondoDatos() y repinta solo si han cambiado (compara la firma JSON: sin cambios, no hace nada).
   fondoDatos() es la ÚNICA puerta de los datos de la campaña a la carta y pasa siempre por FondoMapa.datosPublicos: lo que vería un jugador,
   también siendo máster (pantallas compartidas, «Ver como jugador»). Semilla = id de la campaña activa (cada campaña, su continente, estable
   entre cargas), nombre = el de la campaña (vacío en la mesa suelta: «Tierras por descubrir»), fecha = la del reloj de Harptos si lo hay, y
   lo público de CP y PJC solo si ya están cargados (no fuerza su carga: CP lo carga sesRender al arrancar y PJC la portada o quien lo
   necesite; pjLoad avisa al cargar). B6: al jugador sin personaje unido a la campaña activa (jugSinPj) no le llega nada de ella salvo el nombre:
   ni fecha, ni notas, ni fichas. Cambiar de campaña recarga la página: basta con pintar al arrancar. Dentro de la misma campaña, quien
   cambie datos que la carta enseña llama a fondoAviso(), que lanza el evento «hdm:datos»; su oyente repinta 300 ms después del último aviso
   (cpFlush, scApply, relRender, pjLoad, la puerta de cambios de las fichas y renderHome; cambiar de vista no cambia los datos).
   fondoEfectos() pone #fondo.fm-anima (la ruta avanza, la rosa oscila y las marcas laten, solo con keyframes de CSS) con los efectos
   encendidos y sin «menos movimiento» (grMovOn); lo llama grBarra, que corre al tocar el interruptor «Efectos» */
var fondoClave=null,fondoT=0;
function fondoDatos(){
  let id='',nombre='',fecha='';
  try{id=Store.campaigns.active()||'';nombre=Store.campaigns.activeName()||'';}catch{}
  let sinPj=false;try{sinPj=jugSinPj();}catch{}   // B6: el jugador sin personaje unido no ve nada de la campaña: ni fecha, ni notas, ni fichas (solo su nombre)
  if(!sinPj)try{const r=relLoad();if(r)fecha=Harptos.texto(Harptos.fecha(Math.floor(r.min/1440)));}catch{}
  const notas=!sinPj&&cpLoaded&&Array.isArray(CP)?CP:[],fichas=!sinPj&&pjCargado&&Array.isArray(PJC)?PJC:[];
  return FondoMapa.datosPublicos(notas,fichas,{semilla:id,nombre,fecha,clases:CLSN});
}
function fondoAviso(){try{document.dispatchEvent(new CustomEvent('hdm:datos'));}catch{}}
document.addEventListener('hdm:datos',()=>{clearTimeout(fondoT);fondoT=setTimeout(()=>{if(window.requestAnimationFrame)requestAnimationFrame(fondoPinta);else fondoPinta();},300);});
/* Web con sesión guardada: mientras dura la pantalla de carga (html.cargando), la carta es la de arranque, la de una pestaña sin datos (la que
   pinta ya el script tras #fondo en index.html); la de la campaña llega al quitarse la carga. Así, si el arranque recarga la página tras bajar
   la cuenta, la carta no salta de una carga a otra. La sesión guardada la dice SB_STORED (puente); al evaluarse este módulo el de la cuenta aún no
   existe: entonces se da por guardada (sin sesión, la carta de arranque es la misma que la de la pestaña vacía) */
const fondoEnCarga=()=>{if(!WEB_NUBE||!document.documentElement.classList.contains('cargando'))return false;let ses=true;try{ses=!!window.SB_STORED();}catch{}return ses;};
function fondoPinta(){
  const f=$('#fondo');if(!f||!window.FondoMapa)return;
  if(fondoClave===null&&f.dataset.clave)fondoClave=f.dataset.clave;   // la carta que ya pintó index.html: si es la misma, no se rehace
  let d={};try{d=fondoEnCarga()?FondoMapa.datosPublicos([],[],{semilla:Store.campaigns.BASE}):fondoDatos()||{};}catch(err){console.warn('fondoDatos',err);}
  const k=JSON.stringify(d);
  if(k!==fondoClave){try{f.innerHTML=FondoMapa.construir(d);fondoClave=k;}catch(err){console.warn('FondoMapa',err);}}
  fondoEfectos();
}
function fondoEfectos(){const f=$('#fondo');if(f)f.classList.toggle('fm-anima',grMovOn());fmMarcha();}
/* El fondo animado, a unos 4 fotogramas por segundo con un reloj propio (el motivo, en css/nucleo/estilo-cuero.css). Solo se mueve cuando no se está trabajando:
   con la pantalla bloqueada, durante la carga o en reposo (30 s sin tocar nada), y además con la ventana a la vista y con foco,
   los efectos encendidos y sin «menos movimiento»; en el uso normal la carta se queda quieta, sin gastar nada; al pararse deja la carta quieta. Mismos tiempos que tenía en CSS: ruta 48 s, rosa 16 s de ida y 16 de vuelta, marcas 3,6 s.
   En iPhone, iPad, Safari y pantallas táctiles no se mueve nunca (FM_QUIETA): WebKit vuelve a pintar la carta entera, con sus filtros, en cada paso
   (0,3-0,7 s medidos) y se veía parpadear; separar las capas con will-change no lo evita */
const FM_QUIETA='GestureEvent' in window||matchMedia('(pointer:coarse)').matches;
let fmReloj=0,fmUlt=performance.now();const FM_REPOSO=30000;
function fmPinta(){
  const t=performance.now()/1000,f=document.getElementById('fondo');if(!f)return;
  const ruta=-Math.round((t/48%1)*240),rosa=(Math.sin(t/16*Math.PI)*5).toFixed(2),late=(0.75-0.25*Math.cos(t/3.6*2*Math.PI)).toFixed(2);
  for(const e of f.querySelectorAll('.fm-ruta'))e.style.strokeDashoffset=ruta+'px';
  for(const e of f.querySelectorAll('.fm-rosa'))e.style.transform='rotate('+rosa+'deg)';
  for(const e of f.querySelectorAll('.fm-marca'))e.style.opacity=late;
}
function fmMarcha(){
  const f=document.getElementById('fondo');
  const quieto=lkActivo()||document.documentElement.classList.contains('cargando')||performance.now()-fmUlt>FM_REPOSO;   // bloqueada, cargando o en reposo
  const on=!FM_QUIETA&&!!f&&f.classList.contains('fm-anima')&&quieto&&!document.hidden&&document.hasFocus()&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(on&&!fmReloj){fmReloj=setInterval(fmPinta,250);fmPinta();}
  else if(!on&&fmReloj){clearInterval(fmReloj);fmReloj=0;if(f)for(const e of f.querySelectorAll('.fm-ruta,.fm-rosa,.fm-marca'))e.removeAttribute('style');}
}
for(const ev of ['focus','blur'])addEventListener(ev,fmMarcha);
document.addEventListener('visibilitychange',fmMarcha);
for(const ev of ['pointermove','pointerdown','keydown','wheel','touchstart'])addEventListener(ev,()=>{fmUlt=performance.now();if(fmReloj)fmMarcha();},{passive:true,capture:true});   // tocar algo: el fondo se para
setInterval(fmMarcha,3000);   // y pasados 30 s sin tocar nada, se pone en marcha
fondoPinta();
if(WEB_NUBE){let enCarga=document.documentElement.classList.contains('cargando');   // al quitarse la carga, la carta pasa a la de la campaña (ver fondoEnCarga)
  new MutationObserver(()=>{const c=document.documentElement.classList.contains('cargando');if(enCarga&&!c)fondoPinta();enCarga=c;}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});}
export function _set_aniImprime(v){return aniImprime=v;}
export function _set_grImprime(v){return grImprime=v;}
export function _set_grPagRO(v){return grPagRO=v;}
export function _set_lkUlt(v){return lkUlt=v;}   // solo los tests de navegador (adelantan la inactividad)
export function _set_PREFS(v){return PREFS=v;}   // las preferencias que llegan de la cuenta sin recargar (spRehidratar)
export {DESKEY,DES_ACT,DES,desLoad,desSave,desPJ,descGuia,descHTML,descAbre,desAnota,relActuar,lkUlt,lkFallos,lkHasta,lkLeer,lkCfg,lkGuardar,lkActivo,lkPinta,lkBloquear,lkIntentar,lkPrefs,lkGuardarPin,PREFS,U_DEF,U_SRC,U_RE,U_RE1,U_SKIP,uNum,uFmt,uShow,uPaint,unitsIn,setPref,ESTILO_ZONAS,GR_EFECTO_MS,grEfectosOn,grEfecto,grEfectosPon,anillosOn,aniImprime,grFichaOn,grImprime,grVitHTML,grNom,GR_LEMA,grTituloHTML,grClase,grPieHTML,grPagPaso,grPag,grPagRO,grPagRaf,grPjVisto,grPagIni,grScrollLee,GR_VT,GR_PASA_ESPERA,GR_TINTA_MS,grEfectosPinta,fondoClave,fondoT,fondoDatos,fondoAviso,fondoPinta,fondoEfectos};
