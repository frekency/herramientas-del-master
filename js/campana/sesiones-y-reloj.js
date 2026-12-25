import '../cuenta/copias.js';
import {$,esc,uid} from '../nucleo/utilidades-iniciales.js';
import {allBest,tkey} from '../compendio/bestiario-datos.js';
import {toast} from '../combate/combate.js';
import {syncModalOpen} from '../compendio/compendio-dar.js';
import {PRESETS,savePresets} from '../compendio/conjuros-datos.js';
import {route} from '../compendio/compendio-rutas.js';
import {esJug,jugSinPj} from '../nucleo/jugador.js';
import {_set_CP,_set_cpDirty,_set_cpTab,CP,cpFlush,cpLoad,cpName,cpQ,cpTipo,cpToday} from './campana-datos.js';
import {_set_cpLoaded,cpLoaded,cpRenderList,cpRenderTabs,gcOpcRender,gcOpcVivo,gcResRender} from './campana.js';
import {cpRenderDet} from './sesion-en-juego.js';
import {prtVistaCierra} from '../nucleo/impresion.js';
import {fondoAviso} from '../nucleo/descansos-bloqueo-y-aspecto.js';
/* ---- sesiones de la campaña: activar la que toca, jugar y finalizar con resumen opcional para el diario ---- */
const sesAhora=()=>Date.now();
function sesCarga(){if(!cpLoaded){cpLoad();_set_cpLoaded(true);}}
function sesGuarda(items){_set_CP(items);_set_cpDirty(true);cpFlush();sesRender();if(/^#campana/.test(location.hash)){try{cpRenderTabs(route().tab||cpTipo,cpQ);cpRenderList();cpRenderDet();}catch{}}}   // con la pestaña de la ruta: sin ella se marcaba la cinta Jugar (p. ej. al finalizar desde Opciones)
const sesDur=m=>m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min';
/* La mesa suelta (la campaña por defecto sin sesiones) no usa sesiones: se juega libremente. Una campaña creada, o la de siempre en cuanto tiene sesiones, sí. */
const sesUsa=()=>{sesCarga();return Store.campaigns.active()!=='local'||CP.some(i=>i.tipo==='sesion');};
function sesHoy(){return Notas.sesionDeHoy(CP,Notas.fechaDe(Date.now()));}
/* A7: el libro ya no tiene calendario (decisión del Sr. Soto). «+ Nueva sesión» abre este diálogo, que pide el nombre (opcional) y la fecha
   real en que se jugará; «Crear sesión» (cpsesnueva) la deja planeada con esa fecha. Notas.calendario sigue en el dominio, sin uso en la vista. */
function cpSesNuevaHTML(){
  const n=CP.filter(i=>i.tipo==='sesion').length+1;
  return '<p class="pcsub">'+esc(T('La sesión queda planeada para esa fecha. Podrás cambiarla después en su entrada.'))+'</p>'
   +'<label class="f">'+esc(T('Nombre'))+' <small>'+esc(T('(opcional)'))+'</small><input id="ses-nn" maxlength="120" class="noi18n" placeholder="'+esc(T('Sesión')+' '+n)+'"></label>'
   +'<label class="f">'+esc(T('Fecha de la sesión'))+'<input type="date" id="ses-nf" required value="'+cpToday()+'" aria-describedby="ses-nf-a"></label>'
   +'<small class="pcsub" id="ses-nf-a">'+esc(T('Fecha de la próxima sesión'))+'</small>'
   +'<label class="f">'+esc(T('Hora'))+' <small>'+esc(T('(opcional)'))+'</small><input type="time" id="ses-nh"></label>'
   +'<div class="inline"><button type="button" class="btn primary" data-act="cpsesnueva">'+esc(T('Crear sesión'))+'</button><button type="button" class="btn ghost" data-act="sesclose">'+esc(T('Cancelar'))+'</button></div>'
   +'<hr><p class="pcsub">'+esc(T('¿Tienes la sesión completa en un archivo .json?'))+'</p><div class="inline"><button type="button" class="btn" data-act="sesimport">'+esc(T('Importar sesión desde un archivo'))+'</button></div>';
}
/* Importar una sesión completa desde un archivo .json (formato «hdm-sesion»; el módulo puro es SesionIO, bloque sesion-io-core). Solo añade. */
let simBorr='';   // el resumen del máster que se está escribiendo en el diálogo: sobrevive a cerrarlo y volver a abrirlo
function simHTML(){
  return '<p class="pcsub">'+esc(T('Escribe aquí el resumen de tu sesión y Claude lo organiza: copia el prompt, pégalo en Claude y trae su respuesta de vuelta. También sirve un archivo .json ya hecho.'))+'</p>'
   +'<h3>'+esc(T('1. Tu resumen'))+'</h3>'
   +'<label class="f"><textarea id="sim-resumen" rows="7" class="noi18n" placeholder="'+esc(T('Qué pasa en la sesión: escenas, PNJ, lugares, combates, secretos, qué saben los jugadores…'))+'">'+esc(simBorr)+'</textarea></label>'
   +'<div class="inline"><button type="button" class="btn primary" data-act="simcopia">'+esc(T('Copiar prompt para Claude'))+'</button></div>'
   +'<div id="sim-copia"></div>'
   +'<h3>'+esc(T('2. La sesión organizada'))+'</h3>'
   +'<label class="f">'+esc(T('Pega aquí la respuesta de Claude'))+'<textarea id="sim-txt" rows="5" class="noi18n" spellcheck="false"></textarea></label>'
   +'<label class="f">'+esc(T('o elige un archivo .json'))+'<input type="file" id="sim-file" accept=".json,application/json"></label>'
   +'<div id="sim-res" role="status"></div>'
   +'<div class="inline"><button type="button" class="btn primary" data-act="simgo">'+esc(T('Importar'))+'</button><button type="button" class="btn" data-act="simej">'+esc(T('Descargar plantilla'))+'</button><button type="button" class="btn ghost" data-act="sesclose">'+esc(T('Cancelar'))+'</button></div>';
}
document.addEventListener('input',e=>{if(e.target&&e.target.id==='sim-resumen')simBorr=e.target.value;});
/* Copia el prompt (instrucciones + formato + resumen). Sin portapapeles, lo deja en un cuadro seleccionado para copiarlo a mano. */
function simCopia(){
  const ta=$('#sim-resumen'),r=((ta&&ta.value)||'').trim();simBorr=ta?ta.value:simBorr;
  if(!r){toast(T('Escribe primero tu resumen'));try{ta.focus();}catch{}return;}
  const t=SesionIO.prompt(r),manual=()=>{const c=$('#sim-copia');c.innerHTML='<p class="pcsub">'+esc(T('Copia este texto y pégalo en Claude:'))+'</p><textarea readonly rows="6" class="noi18n" id="sim-prompt">'+esc(t)+'</textarea>';try{$('#sim-prompt').select();}catch{}};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(()=>{$('#sim-copia').innerHTML='';toast(T('Prompt copiado: pégalo en Claude'));}).catch(manual);else manual();
}
const simLista=(l,max)=>'<ul class="noi18n" style="margin:4px 0 0;padding-left:18px">'+l.slice(0,max).map(x=>'<li>'+esc(x)+'</li>').join('')+(l.length>max?'<li>… '+esc(T('y'))+' '+(l.length-max)+' '+esc(T('más'))+'</li>':'')+'</ul>';
const simErr=(errores,avisos)=>'<p class="pcsub"><b>'+esc(T('No se ha importado nada:'))+'</b></p>'+simLista(errores,12)+(avisos&&avisos.length?'<details><summary>'+esc(T('Avisos'))+' ('+avisos.length+')</summary>'+simLista(avisos,12)+'</details>':'');
function simOk(r){
  return '<p class="pcsub"><b>'+esc(T('Sesión importada'))+'</b></p>'+simLista(SesionIO.describir(r.resumen),12)
   +(r.avisos.length?'<details open><summary>'+esc(T('Avisos'))+' ('+r.avisos.length+')</summary>'+simLista(r.avisos,20)+'</details>':'')
   +'<div class="inline"><button type="button" class="btn primary" data-act="simabrir" data-id="'+esc(r.sesion.id)+'">'+esc(T('Abrir la sesión'))+'</button><button type="button" class="btn ghost" data-act="sesclose">'+esc(T('Cerrar'))+'</button></div>';
}
/* El bestiario da a las criaturas del archivo su ficha, PG, CA e iniciativa cuando el archivo no los pone (se busca por su nombre, en español o en inglés). */
function simCriatura(nombre){
  const k=String(nombre||'').trim().toLowerCase(),m=k&&allBest().find(x=>String(x.n||'').toLowerCase()===k||String(x.en||'').toLowerCase()===k);
  return m?{tpl:tkey(m),hp:Number(m.hp)||0,ac:m.ac??null,ib:m.in??0}:null;
}
async function simImporta(){
  if(esJug())return;
  const res=$('#sim-res'),fi=$('#sim-file'),f=fi&&fi.files&&fi.files[0];
  let txt=(($('#sim-txt')||{}).value||'').trim();
  if(f){
    if(f.size>8e6){res.innerHTML=simErr([T('El archivo pesa más de 8 MB')]);return;}
    try{txt=await f.text();}catch{res.innerHTML=simErr([T('No se ha podido leer el archivo')]);return;}
  }
  if(!txt){res.innerHTML=simErr([T('Elige un archivo o pega el texto')]);return;}
  sesCarga();
  const r=SesionIO.analizar(txt,{items:CP,presets:PRESETS,hoy:cpToday(),uid,criatura:simCriatura});
  if(!r.ok){res.innerHTML=simErr(r.errores,r.avisos);return;}
  if(r.presets.length){PRESETS.push(...r.presets);savePresets();}
  sesGuarda([...CP,...r.items]);
  $('#ses-body').innerHTML=simOk(r);
}
/* A7: la cabecera de la página izquierda (como la del prototipo): qué crea el botón de cada apartado y la línea de resumen. Solo cuenta lo
   que ya hay en los datos; no inventa nada */
const GC_NUEVO={sesion:'+ Nueva sesión',diario:'+ Nueva entrada',npc:'+ Nuevo PNJ',lugar:'+ Nuevo lugar',tienda:'+ Nueva tienda',mision:'+ Nueva misión',puzzle:'+ Nuevo puzzle o juego',handout:'+ Nuevo documento',nota:'+ Nueva nota',evento:'+ Nuevo evento'};
const GC_CUENTA={diario:['entrada','entradas'],npc:['PNJ','PNJ'],lugar:['lugar','lugares'],tienda:['tienda','tiendas'],mision:['misión','misiones'],puzzle:['puzzle o juego','puzzles y juegos'],handout:['documento','documentos'],nota:['nota','notas'],grupo:['grupo','grupos']};
const gcFechaCorta=f=>/^\d{4}-\d{2}-\d{2}$/.test(f||'')?new Date(f+'T12:00').toLocaleDateString(LANG,{day:'numeric',month:'short',year:'numeric'}):'';
function gcResumenTxt(k){
  const jug=esJug(),n=(x,[a,b])=>x+' '+T(x===1?a:b);
  if(k==='sesion'){
    const st=Notas.estadisticas(CP);
    if(!jug)return n(st.jugadas,['jugada','jugadas'])+' · '+n(st.planeadas,['planeada','planeadas'])+(st.conTiempo?' · '+sesDur(st.minutos)+' '+T('de juego')+' · '+T('media')+' '+sesDur(st.media):'');
    const hoy=cpToday(),p=CP.filter(i=>i.tipo==='sesion'&&i.campos.estado==='planeada'&&(i.campos.fecha||'')>=hoy).sort((a,b)=>(a.campos.fecha||'').localeCompare(b.campos.fecha||''))[0];
    return n(st.jugadas,['jugada','jugadas'])+(p?' · '+T('próxima')+': '+cpName(p)+(p.campos.fecha?', '+[gcFechaCorta(p.campos.fecha),Notas.horaTxt(p.campos)].filter(Boolean).join(' · '):''):'');
  }
  if(k==='encuentros')return n(PRESETS.length,['encuentro','encuentros']);
  if(k==='opciones'){const a=Notas.activa(CP);return a?T(Notas.enPausa(a)?'Sesión en pausa':'Sesión en curso')+': '+cpName(a):T('Sin sesión activa');}
  if(k==='resumen'){const rl=relLoad();if(!rl)return T('Reloj de campaña sin configurar');const f=Harptos.fecha(Math.floor(rl.min/1440));
    return Harptos.texto(f)+' · '+Harptos.hora(rl.min)+' · '+T(f.estacion.charAt(0).toUpperCase()+f.estacion.slice(1))+(Harptos.puedeLargo(rl)?' · '+T('Descanso largo disponible'):'');}   // A8: la fecha del mundo, como la decía la franja
  if(k==='evento'&&!jug){const L=CP.filter(i=>i.tipo==='evento');return n(L.length,['evento','eventos'])+' · '+n(L.filter(i=>i.campos.pub).length,['marcado para publicar','marcados para publicar']);}   // La Crónica: los eventos nunca son visibles enteros; cuentan los marcados
  const c=GC_CUENTA[k];if(!c||(jug&&k==='diario'))return '';   // el diario del jugador es el de su personaje: sin recuento de entradas
  const L=CP.filter(i=>i.tipo===k);if(jug)return n(L.length,c);
  const v=L.filter(i=>k==='lugar'?Notas.lugarConocido(i):i.visibilidad&&i.visibilidad!=='dm').length;
  return n(L.length,c)+(k==='nota'||k==='diario'||k==='grupo'?'':' · '+n(v,['visible','visibles'])+' '+T('para los jugadores'));
}
function gcResumen(k){
  document.querySelectorAll('[data-gcresumen]').forEach(p=>{if(p.closest('.libro-clon'))return;const t=gcResumenTxt(k);if(p.textContent!==t)p.textContent=t;p.hidden=!t;});
  const nb=document.querySelector('#view-campana [data-act="cpnew"]');if(nb&&GC_NUEVO[k]){const t=T(GC_NUEVO[k]);if(nb.textContent!==t)nb.textContent=t;}
}
function sesRender(){
  const b=$('#sesbar');if(!b)return;sesCarga();
  if(!sesUsa()||jugSinPj()){b.hidden=true;b.innerHTML='';return;}   // B6: el jugador sin personaje unido no ve nada de la campaña
  const a=Notas.activa(CP),libro=['campana','inicio'].includes(route().page),pausa=!!a&&Notas.enPausa(a),dm=Store.campaigns.rol()!=='jugador';   // en la portada tampoco: la nota «Hoy» del catálogo y la campaña activa ya la llevan
  try{gcOpcVivo(a);}catch{}   // la cinta Opciones del libro (punto «en curso» o «en pausa» y tiempo que lleva)
  b.classList.toggle('on',!!a&&!libro);b.hidden=!a||libro;
  if(!a||libro){b.innerHTML='';return;}   // sin sesión abierta no hay franja (se inicia desde el libro); dentro del libro tampoco (está en la cinta Opciones) ni en la portada (nota «Hoy» y la campaña activa)
  {
    const ini=+a.campos.inicio?new Date(+a.campos.inicio).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'';
    /* en pausa no hay descansos aquí: el tiempo de la sesión está parado (y el reloj de la campaña no avanza por ella) hasta que se reanude */
    b.innerHTML='<span class="sesdot" aria-hidden="true"></span><span class="sesinfo noi18n"><b>'+esc(T(pausa?'Sesión en pausa':'Sesión en curso'))+':</b> '+esc(cpName(a))+(ini?' · '+esc(T('desde las'))+' '+ini+' ('+sesDur(Notas.minutosDe(a,sesAhora()))+')':'')+'</span>'
      +(dm&&!pausa?'<button type="button" class="btn sm" data-act="relcorto" title="'+esc(T('Suma 1 hora y enseña qué hace y qué recupera cada personaje'))+'">'+esc(T('Descanso corto'))+'</button><button type="button" class="btn sm" data-act="rellargo" title="'+esc(T('Suma 8 horas y enseña qué hace y qué recupera cada personaje'))+'">'+esc(T('Descanso largo'))+'</button>':'')
      +(dm?'<button type="button" class="btn sm'+(pausa?' primary':'')+'" data-act="'+(pausa?'sesreanuda':'sespausa')+'">'+esc(T(pausa?'Reanudar':'Pausar'))+'</button>':'')
      +'<button type="button" class="btn sm" data-act="sesjuego" data-id="'+esc(a.id)+'">'+esc(T('Sesión en juego'))+'</button><button type="button" class="btn sm primary" data-act="sesend">'+esc(T('Finalizar sesión'))+'</button>';
  }
}
function sesAbre(titulo,html){$('#ses-h').textContent=T(titulo);$('#ses-body').innerHTML=html;$('#sesmodal').hidden=false;syncModalOpen();}
function sesCierra(){prtVistaCierra();$('#sesmodal').hidden=true;syncModalOpen();}
function sesInicioHTML(){
  const pl=CP.filter(i=>i.tipo==='sesion'&&i.campos.estado==='planeada').sort((a,b)=>(a.campos.fecha||'9').localeCompare(b.campos.fecha||'9')||a.creado-b.creado);
  const hoyId=(sesHoy()||{}).id;
  return '<p class="pcsub">'+esc(T('Elige la sesión que toca o crea una nueva. Mientras esté en curso, el plan y los encuentros se usan desde ella.'))+'</p>'
   +'<label class="f">'+esc(T('Sesión'))+'<select id="ses-sel">'+pl.map(i=>'<option value="'+esc(i.id)+'" class="noi18n"'+(hoyId===i.id?' selected':'')+'>'+esc(cpName(i)+(i.campos.fecha?' · '+i.campos.fecha:''))+'</option>').join('')+'<option value="">'+esc(T('Nueva sesión'))+'</option></select></label>'
   +'<label class="f" id="ses-nomw"'+(pl.length?' hidden':'')+'>'+esc(T('Nombre'))+'<input id="ses-nom" maxlength="120" class="noi18n" placeholder="'+esc(T('Sesión')+' '+(CP.filter(i=>i.tipo==='sesion').length+1))+'"></label>'
   +'<div class="inline"><button type="button" class="btn primary" data-act="sesgo">'+esc(T('Iniciar sesión'))+'</button><button type="button" class="btn ghost" data-act="sesclose">'+esc(T('Cancelar'))+'</button></div>';
}
function sesFinHTML(a){
  return '<p class="pcsub noi18n"><b>'+esc(cpName(a))+'</b> · '+esc(sesDur(Notas.minutosDe(a,sesAhora())))+'</p>'
   +'<label class="f">'+esc(T('Resumen de lo ocurrido (opcional)'))+'<textarea id="ses-res" rows="7" maxlength="20000" placeholder="'+esc(T('Se guarda en la sesión. Déjalo vacío si no hace falta.'))+'"></textarea></label>'
   +'<label class="f">'+esc(T('Fecha de la próxima sesión (opcional)'))+'<input type="date" id="ses-next" min="'+Notas.fechaDe(sesAhora())+'"></label>'
   +'<label class="f">'+esc(T('Hora de la próxima sesión (opcional)'))+'<input type="time" id="ses-nexth"></label>'
   +'<label class="chk"><input type="checkbox" id="ses-pub"> '+esc(T('Compartir el resumen con los jugadores'))+'</label>'
   +(relLoad()?'<label class="f">'+esc(T('Días que han pasado en el juego durante la sesión (opcional)'))+'<input type="number" id="ses-dias" min="0" max="3650" value="0" style="width:100px"></label>':'')
   +'<div class="inline"><button type="button" class="btn primary" data-act="sesfin">'+esc(T('Finalizar sesión'))+'</button><button type="button" class="btn ghost" data-act="sesclose">'+esc(T('Seguir jugando'))+'</button></div>';
}
/* La Crónica: fecha del mundo que marca ahora el reloj de la campaña (null si no está configurado). Se guarda en la sesión al empezar (fm) y al terminar (fmFin) */
const sesMundo=r=>Harptos.fmDeReloj(r===undefined?relLoad():r);
function sesActuar(act,id0){
  sesCarga();cpFlush();
  if(act==='sesstart'){if(Notas.activa(CP)){sesRender();return;}sesAbre('Iniciar sesión',sesInicioHTML());}
  else if(act==='sesini'){const r=id0&&Notas.iniciarSesion(CP,id0,sesAhora(),sesMundo());if(!r||!r.ok){toast(T('No se ha podido iniciar la sesión'));return;}sesGuarda(r.items);_set_cpTab('juego');if(/^#campana/.test(location.hash))cpRenderDet();toast(T('Sesión iniciada'));}   // «Iniciar esta sesión» de una sesión planeada, en el libro
  else if(act==='seshoy'){const h=sesHoy(),r=h&&Notas.iniciarSesion(CP,h.id,sesAhora(),sesMundo());if(!r||!r.ok){toast(T('No se ha podido iniciar la sesión'));return;}sesGuarda(r.items);_set_cpTab('juego');toast(T('Sesión iniciada'));}
  else if(act==='sesgo'){
    const id=$('#ses-sel').value,r=id?Notas.iniciarSesion(CP,id,sesAhora(),sesMundo()):Notas.nuevaSesion(CP,$('#ses-nom').value,sesAhora(),sesMundo());
    if(!r.ok){toast(T('No se ha podido iniciar la sesión'));return;}
    sesGuarda(r.items);sesCierra();_set_cpTab('juego');toast(T('Sesión iniciada'));
    {const a=Notas.activa(CP);if(a&&/^#campana/.test(location.hash)&&location.hash!==Notas.href(a))location.hash=Notas.href(a);}   // desde el libro, se abre la sesión que empieza
  }
  else if(act==='sespausa'||act==='sesreanuda'){   // pausar (solo desde «en curso») o reanudar (solo desde «en pausa»): solo el máster
    const a=Notas.activa(CP),r=a&&!esJug()&&(act==='sespausa'?Notas.pausarSesion:Notas.reanudarSesion)(CP,a.id,sesAhora());
    if(!r||!r.ok){toast(T(act==='sespausa'?'No se ha podido pausar la sesión':'No se ha podido reanudar la sesión'));return;}
    sesGuarda(r.items);toast(T(act==='sespausa'?'Sesión en pausa':'Sesión reanudada'));
  }
  else if(act==='sesend'){const a=Notas.activa(CP);if(a)sesAbre('Finalizar sesión',sesFinHTML(a));}
  else if(act==='sesfin'){
    const a=Notas.activa(CP);if(!a){sesCierra();return;}
    const dj=$('#ses-dias')?Math.max(0,Math.floor(+$('#ses-dias').value||0)):0,rl=relLoad(),rf=dj&&rl?Harptos.sumar(rl,dj*1440,'Fin de sesión'):rl;   // fmFin: el reloj con los días que han pasado
    const r=Notas.finalizarSesion(CP,a.id,{resumen:$('#ses-res').value,compartir:$('#ses-pub').checked,proxima:$('#ses-next').value,proximaHora:$('#ses-nexth').value,ahora:sesAhora(),mundo:sesMundo(rf)});
    if(!r.ok){toast(T('No se ha podido finalizar la sesión'));return;}
    if(dj&&rl)relPon(rf);
    sesGuarda(r.items);sesCierra();toast(T($('#ses-res').value.trim()?'Sesión finalizada. El resumen está en la sesión':'Sesión finalizada')+(r.proxima?' · '+T('Próxima sesión planeada'):''));
  }
}
document.addEventListener('change',e=>{if(e.target.id==='ses-sel'){const w=$('#ses-nomw');if(w)w.hidden=!!e.target.value;}});
sesRender();setInterval(()=>{if(!document.hidden)sesRender();},30000);

/* Al descansar un personaje de campaña, el máster decide si el reloj avanza (un descanso de grupo se suma una sola vez). */
async function pjRelojPregunta(f,tipo){
  if(!f||f.origen!=='campana'||!relMaster()||!relLoad())return;
  if(tipo==='largo'){if(await Dlg.si(T('¿Sumar 8 horas (descanso largo) al reloj de la campaña? Si ya lo has sumado para el grupo, cancela.'),{aceptar:T('Sumar 8 horas')}))relPon(Harptos.largo(relLoad()));}
  else if(await Dlg.si(T('¿Sumar 1 hora (descanso corto) al reloj de la campaña? Si ya lo has sumado para el grupo, cancela.'),{aceptar:T('Sumar 1 hora')}))relPon(Harptos.corto(relLoad()));
}
/* ---- reloj de campaña (calendario de Harptos): fecha y hora de la partida, descansos, viajes y clima ---- */
const RELKEY='camp-reloj-v1';
let REL=null;
/* el calendario de la campaña viaja dentro del reloj (REL.cal): al cargarlo o ponerlo, toda la app pasa a formatear y sumar fechas con él */
function relLoad(){if(REL)return REL;try{const o=JSON.parse(Store.get(RELKEY)||'null');REL=o&&typeof o==='object'?Harptos.norm(o):null;}catch{REL=null;}Harptos.usarCalendario(REL&&REL.cal);return REL;}
function relPon(r){REL=r?Harptos.norm(r):null;Harptos.usarCalendario(REL&&REL.cal);try{if(REL)Store.set(RELKEY,JSON.stringify(REL));}catch{}relRender();}
const relMaster=()=>Store.campaigns.rol()!=='jugador';
try{relLoad();}catch{}   // fija el calendario de la campaña antes de pintar ninguna fecha del mundo
function relRender(){
  fondoAviso();   // la fecha de la cartela del fondo
  try{if(cpTipo==='opciones'&&route().tab==='opciones')gcOpcRender();}catch{}   // Opciones (descansos y reloj) enseña la misma hora
  try{if(cpTipo==='resumen'&&route().tab==='resumen'){gcResRender();gcResumen('resumen');}}catch{}   // y Resumen (A8), la misma fecha
  const b=$('#relbar');if(!b)return;const r=relLoad(),dm=relMaster();
  if(!r){b.hidden=!dm;b.innerHTML=dm?'<span class="sesdot" aria-hidden="true" style="background:#8886"></span><span class="sesinfo">'+esc(T('Reloj de campaña sin configurar'))+'</span><button type="button" class="btn sm" data-act="relabrir">'+esc(T('Configurar reloj'))+'</button>':'';return;}
  const f=Harptos.fecha(Math.floor(r.min/1440)),pl=Harptos.proximoLargo(r),ok=Harptos.puedeLargo(r);
  const est=T(f.estacion.charAt(0).toUpperCase()+f.estacion.slice(1));
  b.hidden=false;
  b.innerHTML='<span class="sesdot" aria-hidden="true" style="background:var(--accent,#c9a227)"></span>'+gcAnillo(r.min)+'<span class="sesinfo noi18n"><b>'+esc(Harptos.texto(f))+'</b> · '+esc(Harptos.hora(r.min))+' · '+esc(est)+(r.clima?' · '+esc(r.clima):'')+'</span>'
    +'<span class="pcsub">'+esc(ok?T('Descanso largo disponible'):T('Próximo descanso largo en')+' '+Harptos.desc(pl-r.min))+'</span>'
    +(dm?'<button type="button" class="btn sm" data-act="relcorto" title="'+esc(T('Suma 1 hora'))+'">'+esc(T('Descanso corto'))+'</button><button type="button" class="btn sm" data-act="rellargo" title="'+esc(T('Suma 8 horas'))+'">'+esc(T('Descanso largo'))+'</button><button type="button" class="btn sm" data-act="relabrir">'+esc(T('Reloj…'))+'</button>':'');
}
/* Libro de campaña (A3): anillo de 24 h de la cartela del reloj (como el del prototipo). Solo dibuja la hora que ya lleva el reloj (r.min, en
   minutos): arriba el día, abajo la noche, y la bola en la hora. Decorativo (aria-hidden): la hora ya va escrita al lado. Desde A8 se ve en
   las cintas Resumen y Opciones del libro; en la barra del reloj (#relbar) el CSS lo oculta */
function gcAnillo(min){
  const t=(((min%1440)+1440)%1440)/1440,th=(t*360+180)*Math.PI/180,x=32+24*Math.sin(th),y=32-24*Math.cos(th),dia=t>=.25&&t<.75;
  return '<svg class="gc-anillo" viewBox="0 0 64 64" width="52" height="52" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="24" fill="none" stroke="#1d2f4a" stroke-width="9"/>'
    +'<path d="M8 32 A24 24 0 0 1 56 32" fill="none" stroke="#f1c75b" stroke-width="9"/><path d="M32 3v6M32 55v6M3 32h6M55 32h6" stroke="#2a1f14" stroke-width="1.5" stroke-linecap="round"/>'
    +'<circle cx="'+x.toFixed(2)+'" cy="'+y.toFixed(2)+'" r="6" fill="'+(dia?'#8f1d1d':'#f3e6c8')+'" stroke="#2a1f14" stroke-width="2"/><circle cx="32" cy="32" r="3" fill="#2a1f14"/></svg>';
}
/* ---- el calendario de la campaña en el formulario del reloj (Opciones › Reloj › «Reloj…»): Harptos, gregoriano o propio ---- */
const REL_CALS=[['harptos','Harptos (Reinos Olvidados)'],['gregoriano','Gregoriano (el real)'],['propio','Propio (lo defines tú)']];
const relEtqAnio=era=>T('Año')+(era?' ('+era+')':'');
const relOpcMeses=(meses,sel)=>meses.map((m,i)=>'<option value="'+(i+1)+'"'+(sel===i+1?' selected':'')+'>'+esc(m[1])+'</option>').join('');
/* el calendario que está escrito en el formulario; null si el propio no tiene ningún mes */
function relCalForm(){
  const s=$('#rel-cal');if(!s)return Harptos.calendario();
  if(s.value!=='propio')return Harptos.calNorm({modo:s.value});
  const meses=String(($('#rel-cal-m')||{}).value||'').split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>{const x=/^(.*?)[\s:=,;]*(\d{1,3})\s*$/.exec(l);return x&&x[1].trim()?{n:x[1].trim(),d:+x[2]}:{n:l,d:30};});
  const c=Harptos.calNorm({modo:'propio',meses,semana:String(($('#rel-cal-s')||{}).value||'').split(/[,\n]/),era:($('#rel-cal-e')||{}).value});
  return c.modo==='propio'?c:null;
}
/* los meses, el día más largo y la etiqueta del año del formulario siguen al calendario elegido, sin repintar lo demás */
function relCalPinta(){
  const s=$('#rel-cal');if(!s)return;
  const p=$('#rel-cal-p');if(p)p.hidden=s.value!=='propio';
  const c=relCalForm(),m=$('#rel-m');if(!c||!m)return;
  const I=Harptos.infoCalendario(c),v=+m.value||1;
  m.innerHTML=relOpcMeses(I.meses,Math.min(v,I.meses.length));
  const d=$('#rel-di');if(d)d.max=I.diasMesMax;
  const l=$('#rel-a-l');if(l)l.textContent=relEtqAnio(I.era);
}
document.addEventListener('change',e=>{const t=e.target;if(t&&(t.id==='rel-cal'||t.id==='rel-cal-m'||t.id==='rel-cal-s'||t.id==='rel-cal-e'))relCalPinta();});
function relModalHTML(){
  const r=relLoad(),f=r&&Harptos.fecha(Math.floor(r.min/1440)),cal=Harptos.calendario(),I=Harptos.infoCalendario(cal);
  const ini=r?Harptos.fecha(Math.floor(r.inicio/1440)):{anio:1492,mes:1,dia:1};
  const sub=x=>x<0?'−':'+';
  let h='';
  if(r){
    const max=Harptos.puedeRestar(r);
    h+='<p class="pcsub noi18n"><b>'+esc(Harptos.texto(f))+'</b> · '+esc(Harptos.hora(r.min))+' · '+esc(T('Llevan jugando'))+' '+esc(Harptos.desc(r.min-r.inicio))+' · '+esc(T(I.nombre))+'</p>'
     +'<h4>'+esc(T('Sumar tiempo'))+'</h4><div class="pjrow"><label class="f">'+esc(T('Días'))+'<input id="rel-d" type="number" min="0" max="3650" value="0" style="width:90px"></label><label class="f">'+esc(T('Horas'))+'<input id="rel-h" type="number" min="0" max="999" value="0" style="width:90px"></label>'
     +'<label class="f" style="flex:1 1 160px">'+esc(T('Motivo'))+'<select id="rel-q">'+['Viaje','Exploración','Descanso','Trabajo o espera','Otro'].map(x=>'<option value="'+esc(x)+'">'+esc(T(x))+'</option>').join('')+'</select></label></div>'
     +'<div class="inline"><button type="button" class="btn primary" data-act="relsum">'+esc(T('Sumar al reloj'))+'</button><button type="button" class="btn" data-act="relclima">'+esc(T('Sortear el clima de hoy'))+'</button></div>'
     +'<h4>'+esc(T('Retroceder tiempo'))+'</h4><div class="pjrow"><label class="f">'+esc(T('Días'))+'<input id="rel-rd" type="number" min="0" max="3650" value="0" style="width:90px"></label><label class="f">'+esc(T('Horas'))+'<input id="rel-rh" type="number" min="0" max="999" value="0" style="width:90px"></label></div>'
     +'<div class="inline"><button type="button" class="btn"'+(max?'':' disabled')+' data-act="relrest">'+esc(T('Retroceder el reloj'))+'</button></div>'
     +'<p class="pcsub noi18n">'+esc(max?T('Para corregir un error. Puedes retroceder hasta')+' '+Harptos.desc(max)+' '+T('(el inicio de la campaña); te pide confirmación.'):T('El reloj ya está en la fecha de inicio de la campaña: no se puede retroceder más.'))+'</p>'
     +(r.log.length?'<h4>'+esc(T('Últimos movimientos'))+'</h4><ul class="pjlist">'+r.log.slice(-8).reverse().map(x=>'<li class="noi18n"><span style="flex:1 1 200px">'+esc(Harptos.texto(Harptos.fecha(Math.floor(x.m/1440))))+' '+esc(Harptos.hora(x.m))+' · '+esc(T(x.q))+'</span><span class="pcsub">'+sub(x.d)+esc(Harptos.desc(Math.abs(x.d)))+'</span></li>').join('')+'</ul>':'');
  }else h+='<p class="pcsub">'+esc(T('Elige el calendario de la campaña e indica cuándo empieza; después sumarás horas y días con los descansos, los viajes y al acabar cada sesión.'))+'</p>';
  /* calendario: modo y, con «Propio», sus meses (uno por línea, «Nombre: días»), los días de la semana y la era */
  const sMeses=cal.modo==='propio'?cal.meses.map(m=>m.n+': '+m.d):I.meses.map(m=>m[1]+': '+m[3]);
  h+='<h4>'+esc(T('Calendario'))+'</h4><div class="pjrow"><label class="f" style="flex:1 1 220px">'+esc(T('Calendario de la campaña'))+'<select id="rel-cal">'+REL_CALS.map(([k,l])=>'<option value="'+k+'"'+(cal.modo===k?' selected':'')+'>'+esc(T(l))+'</option>').join('')+'</select></label></div>'
   +'<div id="rel-cal-p"'+(cal.modo==='propio'?'':' hidden')+'><label class="f">'+esc(T('Meses (uno por línea: nombre y días, p. ej. «Brumario: 30»)'))+'<textarea id="rel-cal-m" rows="6" class="noi18n" spellcheck="false">'+esc(sMeses.join('\n'))+'</textarea></label>'
   +'<label class="f">'+esc(T('Días de la semana, separados por comas (opcional)'))+'<input id="rel-cal-s" class="noi18n" maxlength="300" value="'+esc(I.semana.join(', '))+'"></label>'
   +'<label class="f">'+esc(T('Nombre de la era (opcional, p. ej. «DR»)'))+'<input id="rel-cal-e" class="noi18n" maxlength="12" style="width:120px" value="'+esc(cal.modo==='propio'?cal.era:'')+'"></label></div>'
   +(r?'<p class="pcsub">'+esc(T('Cambiar de calendario conserva el tiempo transcurrido, pero la fecha se calcula de nuevo con el calendario nuevo.'))+'</p><div class="inline"><button type="button" class="btn" data-act="relcal">'+esc(T('Usar este calendario'))+'</button></div>':'')
   +(r?'<h4>'+esc(T('Cambiar la fecha de inicio'))+'</h4>':'');
  h+='<div class="pjrow"><label class="f"><span id="rel-a-l">'+esc(relEtqAnio(I.era))+'</span><input id="rel-a" type="number" min="0" max="9999" value="'+ini.anio+'" style="width:100px"></label><label class="f">'+esc(T('Mes'))+'<select id="rel-m">'+relOpcMeses(I.meses,ini.mes)+'</select></label><label class="f">'+esc(T('Día'))+'<input id="rel-di" type="number" min="1" max="'+I.diasMesMax+'" value="'+(ini.dia||1)+'" style="width:80px"></label><label class="f">'+esc(T('Hora'))+'<input id="rel-ho" type="number" min="0" max="23" value="'+(r?Math.floor(r.inicio%1440/60):8)+'" style="width:80px"></label></div>'
   +'<div class="inline"><button type="button" class="btn'+(r?'':' primary')+'" data-act="relinit">'+esc(T(r?'Reiniciar el reloj con esta fecha':'Empezar el reloj'))+'</button><button type="button" class="btn ghost" data-act="sesclose">'+esc(T('Cerrar'))+'</button></div>';
  return h;
}
export {relCalForm};
export function _set_REL(v){REL=v;Harptos.usarCalendario(v&&v.cal);return REL;}
export {sesMundo,sesAhora,sesCarga,sesGuarda,sesDur,sesUsa,sesHoy,cpSesNuevaHTML,simBorr,simHTML,simCopia,simLista,simErr,simOk,simCriatura,simImporta,GC_NUEVO,GC_CUENTA,gcFechaCorta,gcResumenTxt,gcResumen,sesRender,sesAbre,sesCierra,sesInicioHTML,sesFinHTML,sesActuar,pjRelojPregunta,RELKEY,REL,relLoad,relPon,relMaster,relRender,gcAnillo,relModalHTML};
