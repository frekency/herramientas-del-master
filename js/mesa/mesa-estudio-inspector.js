import './mesa-estudio.js';
import {mesaMedida} from './mesa-envio.js';
import {pzDe,pzLista,pzNombre} from '../puzles/puzles-datos.js';
import {$,esc,ic} from '../nucleo/utilidades-iniciales.js';
import {getAny,toast} from '../combate/combate.js';
import {esAmb,esCarga,mesaSonidoGen,msNotaPublica,msSonidoHTML,TAC,tacCaja,mesaTactiza,msMapaDe,msMarcaMapa,msTactizable,tacId,MS,MS_DEF,msApp,msCambio,msCombate,msCuenta,msEj,msEstado,msEstV,msGrupoResumen,msId,msLoad,msNom,msNorm,msNormTok,msNum,msPlSel,msPrev,msSelC,msSrc,msVer} from './mesa-estudio.js';
import {state} from '../combate/estado-combate.js';
import {mtCrear,mtD,mtExiste,mtNombre} from '../combate/mapas-tacticos.js';
import {mpColocarLibres,mpPonerImagen,mpPonerPlantilla} from '../combate/mapa-tactico.js';
import {MODCR} from '../compendio/modulos.js';
import {_set_cpDirty,CP,cpFlush,cpGet,cpName} from '../campana/campana-datos.js';
import {evFmt} from '../campana/eventos.js';
import {cpImage} from '../campana/sesion-en-juego.js';
import {audCarga,IMGIDX} from '../cuenta/copias.js';
/* La página «Pantalla del máster» es un libro a dos páginas a todo lo ancho:
   - izquierda, la escena que se prepara: el nombre y dos renglones plegados (#ms-bar: «Ajustes de la escena», con su resumen, y «Plantillas») y cuatro apartados: Escena (#ms-add
     para añadir, #ms-insp con las capas y las propiedades de la elegida), Imágenes (#ms-lib), Dados (#ms-dadosp) y Tablas (#ms-tablasp). En una página ancha se ven todos a la vez; si no, por pestañas (msTab).
   - derecha, la ventana elegida: sus pestañas (#ms-vents), la vista previa con el manejo directo (.ms-stage; #ms-ver cambia entre lo que se prepara y lo que ven los jugadores, msVer), las acciones de la capa elegida (#ms-selb) y las de la ventana (#ms-under).
   MS.det recuerda qué renglones están abiertos (se repintan a menudo); de los dos de arriba, solo uno a la vez (name). */
const MS_FUND=[[0,'Corte seco'],[400,'Fundido rápido'],[1000,'Fundido suave'],[2000,'Fundido lento']];
const MS_IC={imagen:'image',texto:'scroll',iniciativa:'sword',grupo:'people',cuentas:'hourglass',mapa:'map',ambiente:'wind',dados:'d20',nota:'book',retrato:'user',turno:'next',tiradas:'list',carga:'compass',botin:'box',puzle:'puzle',pide:'d20'};
const msDet=(k,tit,cuerpo,res='')=>'<details class="ms-det" data-msdet="'+k+'"'+(res?' name="ms-bar"':'')+(MS.det[k]?' open':'')+'><summary><span class="ms-det-t">'+esc(T(tit))+'</span>'+res+'</summary><div class="ms-det-c">'+cuerpo+'</div></details>';
/* lo que se lee con los ajustes plegados: el fondo (con su muestra), la proporción y la transición */
function msResumen(){
  const it=MS.fnid&&cpGet(MS.fnid),f=MS_FUND.find(o=>o[0]===MS.fundido);
  return '<i class="ms-muestra" style="background:'+esc(MS.fondo2?'linear-gradient('+MS.ang+'deg,'+MS.fondo+','+MS.fondo2+')':MS.fondo)+'"></i>'
    +esc([it?cpName(it):MS.fondo2?T('Degradado'):T('Color liso'),MS.aspecto==='auto'?T('Toda la ventana'):MS.aspecto,f?T(f[1]):MS.fundido+' ms'].join(' · '));
}
function msResPon(){const e=$('#ms-res');if(e)e.innerHTML=msResumen();}
function msTab(t){
  MS.tab=['escena','imagenes','dados','tablas'].includes(t)?t:'escena';const p=$('#ms-izq');if(!p)return;
  p.dataset.tab=MS.tab;p.querySelectorAll('#ms-tabs [data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===MS.tab)));
}
/* ir a elegir una imagen para lo que está elegido; al pulsarla se vuelve a la escena (msPonerImagen) */
function msElegirImg(){MS.vuelve=true;msTab('imagenes');const q=document.querySelector('#ms-lib [data-msq]');if(q)q.focus();}
/* elegir un mapa (modo: 'normal', 'tac' o 'fondo', el del mapa suelto) deja en la lista solo los mapas (msMapaDe); MS.pickTodo, «Ver toda la Galería», enseña también las demás imágenes.
   Se acaba al elegirlo, al cancelar o al cambiar de capa (msInsp), y la Galería vuelve entera */
const msPickMapa=()=>['normal','tac','fondo'].includes(MS.pick);
function msPick(modo){MS.pick=modo;MS.pickC=MS.sel;MS.pickTodo=false;MS.q='';MS.libT='todo';msBiblio();msElegirImg();}
function msPickFin(){if(!MS.pick)return;const m=msPickMapa()||MS.pick==='nota';MS.pick='';MS.vuelve=false;if(m){MS.q='';MS.libT='todo';msBiblio();}}
/* el filtro de la lista: qué arte de la campaña se enseña. Al elegir una nota, por tipo de nota */
const MS_LIBT=[['todo','Todo'],['npc','PNJ'],['lugar','Lugares'],['tienda','Objetos y tiendas'],['mapas','Mapas'],['handout','Documentos'],['criaturas','Criaturas']];
const msEsObjeto=i=>i.tipo==='handout'&&/objeto|arma|tesoro|reliquia/i.test(i.campos.doc||'');
const msLibCabe=(i,t)=>t==='todo'||(t==='mapas'?!!msMapaDe(i):t==='tienda'?i.tipo==='tienda'||msEsObjeto(i):t==='handout'?i.tipo==='handout'&&!msMapaDe(i)&&!msEsObjeto(i):i.tipo===t);
function msBarra(){
  const op=(L,v)=>L.map(o=>'<option value="'+o[0]+'"'+(v===o[0]?' selected':'')+'>'+esc(T(o[1]))+'</option>').join('');
  $('#ms-bar').innerHTML='<label class="f ms-nombre">'+esc(T('Nombre de la escena'))+'<input type="text" data-msg="nombre" maxlength="80" value="'+esc(MS.nombre)+'" placeholder="'+esc(T('Ej.: La taberna del Dragón'))+'"></label>'
   +'<button type="button" class="btn sm" data-ms="nueva">'+esc(T('Escena nueva'))+'</button>'
   +msDet('ajustes','Ajustes de la escena',
     '<label class="f">'+esc(T('Fondo'))+'<select data-msg="ftipo">'+op([['liso','Color liso'],['degradado','Degradado']],MS.fondo2?'degradado':'liso')+'</select></label>'
     +'<label class="f">'+esc(MS.fondo2?T('Color 1'):T('Color'))+'<input type="color" data-msg="fondo" value="'+esc(MS.fondo)+'"></label>'
     +(MS.fondo2?'<label class="f">'+esc(T('Color 2'))+'<input type="color" data-msg="fondo2" value="'+esc(MS.fondo2)+'"></label><label class="f">'+esc(T('Ángulo'))+'<input type="number" data-msg="ang" min="0" max="360" step="15" value="'+MS.ang+'"></label>':'')
     +'<label class="f">'+esc(T('Imagen de fondo'))+'<select data-msg="fnid"><option value="">'+esc(T('Ninguna'))+'</option>'+CP.filter(i=>!i.id.startsWith('pub_')&&i.img).slice(0,150).map(i=>'<option value="'+esc(i.id)+'"'+(MS.fnid===i.id?' selected':'')+'>'+esc(cpName(i).slice(0,40))+'</option>').join('')+'</select></label>'
     +(MS.fnid?'<label class="f">'+esc(T('Ajuste del fondo'))+'<select data-msg="fajuste">'+op([['cubrir','Rellenar'],['contener','Entera']],MS.fajuste)+'</select></label>':'')
     +'<label class="f">'+esc(T('Transición'))+'<select data-msg="fundido">'+op(MS_FUND,MS.fundido)+'</select></label>'
     +'<label class="f">'+esc(T('Proporción de la pantalla'))+'<select data-msg="aspecto">'+op([['16:9','16:9 (monitor o tele)'],['auto','Toda la ventana (se adapta)'],['21:9','21:9 (panorámica)'],['16:10','16:10'],['4:3','4:3']],MS.aspecto)+'</select></label>',
     '<span class="ms-res" id="ms-res">'+msResumen()+'</span>')
   +msDet('plantillas','Plantillas',
     '<label class="f ms-ancho">'+esc(T('Plantilla'))+'<select id="ms-pl"></select></label><div class="ms-acts ms-ancho"><button type="button" class="btn sm primary" data-ms="plcargar">'+esc(T('Cargar'))+'</button>'
     +'<button type="button" class="btn sm" data-ms="plguardar">'+esc(T('Guardar esta escena como plantilla'))+'</button><button type="button" class="btn sm ghost" data-ms="plborrar">'+esc(T('Borrar plantilla'))+'</button></div>',
     '<span class="ms-res">'+esc(MS.pl.length?MS.pl.length+' '+T(MS.pl.length===1?'guardada':'guardadas'):T('Guarda y reutiliza escenas'))+'</span>');
  msPlSel();
  const tl=!!msEstV().telon;
  $('#ms-under').innerHTML='<div class="ms-fila"><button type="button" class="btn primary ms-enviar" data-ms="enviar" title="Ctrl+Intro">'+ic('eye')+' '+esc(T('Enviar a la mesa'))+'</button>'
   +'<label class="chk" title="'+esc(T('Cada cambio de la escena llega a la ventana sin pulsar «Enviar»'))+'"><input type="checkbox" data-msg="live"'+(MS.live?' checked':'')+'> '+esc(T('En vivo'))+'</label></div>'
   +'<div class="ms-fila"><button type="button" class="btn sm" data-ms="telon" aria-pressed="'+tl+'" title="'+esc(T('Tapa la mesa con un mensaje mientras cambias cosas'))+'">'+esc(tl?T('Subir el telón'):T('Bajar el telón'))+'</button>'
   +'<input class="ms-telont" id="mp-tt" maxlength="80" aria-label="'+esc(T('Texto del telón'))+'" value="'+esc((()=>{try{return Store.get('mesa-telon-t')||'';}catch{return '';}})())+'" placeholder="'+esc(T('Texto del telón: Empezamos enseguida'))+'">'
   +'<button type="button" class="btn sm ghost" id="ms-teltodas" data-ms="telontodas" title="'+esc(T('Baja o sube el telón en todas las ventanas abiertas'))+'" hidden>'+esc(T('Telón en todas'))+'</button>'
   +'<span class="ms-hue"></span><button type="button" class="btn sm" id="ms-limpiar" data-ms="limpiar">'+esc(T('Limpiar la mesa'))+'</button>'
   +'<button type="button" class="btn sm" id="ms-qr" data-ms="qr" hidden>'+esc(T('Ver el QR'))+'</button>'
   +'<button type="button" class="btn sm" id="ms-win" data-ms="abrirwin"></button></div>';
  msEstado();
}
function msBiblio(){
  if(MS.pick==='nota'){msBiblioNotas();return;}
  const q=MS.q.trim().toLowerCase(),pm=msPickMapa(),lt=pm?'todo':MS.libT||'todo',tac=pm&&MS.pick!=='normal',todo=!pm||MS.pickTodo,lm=i=>pm?!!msMapaDe(i,tac):msCombate(i),im=i=>lt==='mapas'||lm(i)?i.tipo==='lugar'?i.mapa:i.img:i.img;
  msLibCab(pm);
  const L=CP.filter(i=>!i.id.startsWith('pub_')&&msLibCabe(i,lt)&&(lt==='mapas'||lm(i)||todo&&(pm?(tac?msTactizable({nid:i.id}):i.img):i.img||i.tipo==='handout'&&i.texto))&&(!q||(cpName(i)+' '+(i.texto||'')).toLowerCase().includes(q))).sort((a,b)=>(pm?lm(b)-lm(a)||(b.tipo==='lugar')-(a.tipo==='lugar'):(b.tipo==='handout')-(a.tipo==='handout'))||cpName(a).localeCompare(cpName(b),'es')).slice(0,120);
  $('#ms-docs').innerHTML=lt==='criaturas'?'':L.length?L.map(i=>'<li><button type="button" data-ms="img" data-id="'+esc(i.id)+'">'+(im(i)?'<img src="'+im(i)+'" alt="" loading="lazy">':'<span class="ph">'+ic('scroll')+'</span>')+'<span class="nm">'+esc(cpName(i))+'</span><small>'+esc(i.tipo==='handout'?(i.img?'':T('Documento')):(Notas.SING?T(Notas.SING[i.tipo]||''):''))+'</small></button><button type="button" class="ib ms-ren" data-ms="imgtitulo" data-id="'+esc(i.id)+'" title="'+esc(T('Poner título o texto para encontrarla'))+'" aria-label="'+esc(T('Poner título o texto para encontrarla'))+'">'+ic('pencil')+'</button></li>').join('')
    :'<li class="empty">'+esc(q?T(todo?'Nada coincide':'Ningún mapa coincide'):lt!=='todo'?T('Aún no hay nada de este tipo con imagen en la campaña.'):!todo?T('Aún no hay mapas. Sube uno, o pulsa «Ver toda la Galería» si ya lo tienes entre las imágenes.'):T('Aún no hay imágenes. Añádelas en Campaña → Galería, o como imagen de un PNJ o lugar.'))+'</li>';
  /* los mapas de la propia app, al elegir el del mapa táctico: van los primeros */
  if(MS.pick==='tac'){
    const P=PlantillasMapa.LISTA.filter(p=>!q||('plantilla '+p.n+' '+p.d).toLowerCase().includes(q));
    if(P.length){if(!L.length)$('#ms-docs').innerHTML='';$('#ms-docs').insertAdjacentHTML('afterbegin','<li class="sep">'+esc(T('Mapas de la app'))+'</li>'+P.map(p=>'<li><button type="button" data-ms="plantmapa" data-k="'+p.id+'" title="'+esc(T(p.d))+'"><img src="'+PlantillasMapa.mini(p.id)+'" alt=""><span class="nm">'+esc(T(p.n))+'</span></button></li>').join('')+(L.length?'<li class="sep">'+esc(T('De la campaña'))+'</li>':''));}
  }
  /* arte de criaturas (carpeta de imágenes del bestiario): se escribe el nombre y se importa a la Galería al elegirla */
  MS.crL=[];
  const crT=lt==='criaturas',hayCr=typeof IMGIDX!=='undefined'&&!!IMGIDX;
  if(crT&&!hayCr)$('#ms-docs').innerHTML='<li class="empty">'+esc(T('El arte de las criaturas sale de la carpeta de imágenes del bestiario: elígela en Módulos.'))+'</li>';
  if(!pm&&hayCr&&(crT||lt==='todo'&&q.length>=2)){   // con su filtro se hojean sin escribir, de 60 en 60 («Ver más»)
    const C=MODCR.filter(m=>m.img&&(m.n+' '+(m.en||'')).toLowerCase().includes(q));if(crT)C.sort((a,b)=>a.n.localeCompare(b.n,'es'));if(MS.crQ!==q){MS.crQ=q;MS.crN=60;}
    MS.crL=C.slice(0,crT?MS.crN:12);
    if(crT&&!C.length)$('#ms-docs').innerHTML='<li class="empty">'+esc(T(q?'Nada coincide':'No hay criaturas con imagen'))+'</li>';
    if(MS.crL.length)$('#ms-docs').insertAdjacentHTML('beforeend','<li class="sep">'+esc(T('Arte de criaturas'))+'</li>'+MS.crL.map((m,k)=>'<li><button type="button" data-ms="crimg" data-k="'+k+'"><img src="'+esc(m.img)+'" alt="" loading="lazy"><span class="nm">'+esc(m.n)+'</span><small>'+esc(T('Criatura'))+'</small></button></li>').join('')+(crT&&C.length>MS.crL.length?'<li class="sep"><button type="button" class="btn sm" data-ms="crmas">'+esc(T('Ver más')+' ('+(C.length-MS.crL.length)+')')+'</button></li>':''));
  }
}
/* elegir la nota de una capa «nota»: todas las de la campaña, tengan imagen o no, y cuáles no han visto aún los jugadores */
function msBiblioNotas(){
  const q=MS.q.trim().toLowerCase(),t=MS.libT||'todo',A=CP.filter(i=>!i.id.startsWith('pub_')),ti=Object.fromEntries(Notas.TIPOS.map(x=>[x[0],x]));
  msLibCab(false,[['todo','Todo'],...Notas.TIPOS.filter(x=>A.some(i=>i.tipo===x[0]))]);
  const L=A.filter(i=>(t==='todo'||i.tipo===t)&&(!q||(cpName(i)+' '+(i.texto||'')).toLowerCase().includes(q))).sort((a,b)=>cpName(a).localeCompare(cpName(b),'es')).slice(0,120);
  $('#ms-docs').innerHTML=L.length?L.map(i=>'<li><button type="button" data-ms="img" data-id="'+esc(i.id)+'">'+(i.img?'<img src="'+i.img+'" alt="" loading="lazy">':'<span class="ph">'+ic((ti[i.tipo]||[])[2]||'scroll')+'</span>')+'<span class="nm">'+esc(cpName(i))+'</span><small>'+esc(T(Notas.SING[i.tipo]||'')+(msNotaPublica(i)?'':' · '+T('sin publicar')))+'</small></button></li>').join('')
    :'<li class="empty">'+esc(T(q||t!=='todo'?'Nada coincide':'Aún no hay notas en la campaña'))+'</li>';
}
/* la cabecera de la lista: imágenes y documentos, o mapas o notas cuando se está eligiendo uno; tipos: los del filtro */
function msLibCab(pm,tipos=MS_LIBT){
  const nota=MS.pick==='nota',F=$('#ms-libf'),h=pm?'':tipos.map(x=>'<button type="button" class="btn sm" data-ms="libt" data-t="'+x[0]+'" aria-pressed="'+(x[0]===(MS.libT||'todo'))+'">'+esc(T(x[1]))+'</button>').join('');
  F.hidden=pm;if(F.dataset.h!==h){const f=F.contains(document.activeElement)&&document.activeElement.dataset.t;F.innerHTML=h;F.dataset.h=h;if(f){const b=F.querySelector('[data-t="'+f+'"]');if(b)b.focus();}}
  $('#ms-libt').textContent=T(pm?'Elige un mapa':nota?'Elige una nota o un documento':'Imágenes y documentos');
  const i=document.querySelector('#ms-lib [data-msq]');i.placeholder=T(pm?'Buscar un mapa…':'Buscar…');i.setAttribute('aria-label',T(pm?'Buscar mapas':nota?'Buscar notas':'Buscar imágenes'));if(i.value!==MS.q)i.value=MS.q;
  $('#ms-lib [data-msupt]').textContent=T(pm?'Subir un mapa':'Subir una imagen');
  $('#ms-libh').hidden=pm||nota;$('#ms-libm').hidden=!pm&&!nota;$('#ms-libm [data-ms=picktodo]').hidden=nota;$('#ms-libm [data-ms=picktodo]').setAttribute('aria-pressed',String(!!MS.pickTodo));
}
async function msCriatura(k){
  const m=(MS.crL||[])[k];if(!m)return;
  let it=CP.find(x=>x.tipo==='handout'&&x.nombre===m.n&&x.img);
  if(!it){
    try{const r=await fetch(m.img);if(!r.ok)throw 0;const b=await r.blob();
      it=Notas.nuevo('handout',String(m.n).slice(0,80));
      await Promise.race([new Promise(ok=>cpImage(new File([b],m.n+'.webp',{type:b.type||'image/webp'}),it,ok)),new Promise((_,ko)=>setTimeout(ko,15000))]);
      CP.push(it);_set_cpDirty(true);cpFlush();msBiblio();toast(T('Imagen guardada también en la Galería'));
    }catch{toast(T('No se pudo cargar la imagen de la criatura'),5000);return;}
  }
  msPonerImagen(it.id);
}
async function msTituloImg(id){
  const it=cpGet(id);if(!it)return;
  const t=await Dlg.texto(T('Título o texto para encontrar esta imagen'),{valor:it.nombre||'',aceptar:T('Guardar')});
  if(t===null)return;
  it.nombre=t.trim().slice(0,80);_set_cpDirty(true);cpFlush();msBiblio();msOv();msInsp();msCambio();
}
/* «Mapa» pregunta cuál: una imagen sin más, o el mapa táctico de Combate (cuadrícula, fichas y turnos). Se abre bajo los botones */
function msMapaEl(on){
  MS.mapaEl=on;const e=$('#ms-mapael'),b=$('#ms-mapab');if(!e)return;e.hidden=!on;b.setAttribute('aria-expanded',String(on));if(!on){e.innerHTML='';return;}
  const op=(v,n,d)=>'<button type="button" class="ms-mop" data-ms="mapapon" data-v="'+esc(v)+'"><b>'+esc(n)+'</b><small>'+esc(d)+'</small></button>',T2=state.mapasTacticos,f=state.mapaFoco,
    que=id=>{const d=mtD(id),m=d&&d.mapa;return (m?(m.nid||m.url?T('con imagen'):m.plant?PlantillasMapa.de(m.plant).n:T('solo cuadrícula')):T('sin mapa todavía'))+' · '+d.creatures.length+' '+T(d.creatures.length===1?'criatura':'criaturas')+(d.active?' · '+T('Ronda')+' '+d.round:'');};
  e.innerHTML='<div><h5>'+esc(T('Mapa normal'))+'</h5><p class="hint">'+esc(T('Una imagen: región, ciudad o mazmorra. Sin cuadrícula ni fichas.'))+'</p>'+op('normal',T('Elegir la imagen…'),T('De tus lugares o de la Galería'))+'</div>'
    +'<div><h5>'+esc(T('Mapa táctico'))+'</h5><p class="hint">'+esc(T('El de Combate, con su cuadrícula y sus fichas. Es el mismo mapa: lo que muevas aquí se mueve allí, y al revés.'))+'</p>'
    +op('foco',T('El combate activo')+': '+mtNombre(f),que(f))+T2.filter(m=>m.id!==f).map(m=>op(m.id,m.nombre,que(m.id))).join('')
    +(T2.length<MapasTacticos.MAX_MAPAS?op('nuevo',T('Uno nuevo…'),T('Prepáralo aquí con una imagen y úsalo luego en Combate')):'')+'</div>';
}
function msLibHTML(){
  const an=(t,n,tit)=>'<button type="button" class="btn sm" data-ms="add" data-t="'+t+'" title="'+esc(T(tit))+'">'+ic(MS_IC[t])+'<span>'+esc(T(n))+'</span></button>';
  $('#ms-add').innerHTML='<h4>'+esc(T('Añadir a la escena'))+'</h4><div class="ms-add">'
   +an('imagen','Imagen','Zona de imágenes')+an('texto','Texto','Un texto o un título')+an('iniciativa','Iniciativa','Orden de iniciativa del combate')+an('grupo','Grupo','Resumen del grupo: vida, espacios y recursos')
   +'<button type="button" class="btn sm" data-ms="mapael" id="ms-mapab" aria-expanded="'+MS.mapaEl+'" aria-controls="ms-mapael" title="'+esc(T('Un mapa normal o el mapa táctico del combate'))+'">'+ic(MS_IC.mapa)+'<span>'+esc(T('Mapa'))+'</span></button>'+an('cuentas','Cuenta atrás','Una cuenta atrás: trampa, puzle…')+an('ambiente','Ambiente','Vídeo y sonido de ambiente')+an('dados','Dados','Bandeja de dados')
   +an('nota','Nota','El texto de una nota o un documento de la campaña')+an('retrato','Retrato','Un PNJ, un lugar o cualquier imagen, con su nombre si quieres')+an('turno','Turno','De quién es el turno y quién va después')+an('tiradas','Tiradas','Las últimas tiradas públicas')+an('carga','Pantalla de carga','Una imagen con texto, animación y sonido para narrar un viaje u otra transición')+an('puzle','Puzle','Un puzle de los tuyos: se ve y se resuelve en la mesa')+(window.__Botin?an('botin','Botín','Un cofre o una bolsa que se abre y se reparte'):'')+(window.__Pedir?an('pide','Pedir a los jugadores','Una tirada, una decisión del grupo o los relojes de progreso'):'')+'</div><div id="ms-mapael" class="ms-mapael"'+(MS.mapaEl?'':' hidden')+'></div>';
  msMapaEl(MS.mapaEl);
  $('#ms-lib').innerHTML='<h4 id="ms-libt"></h4><div class="ms-busca"><input type="search" data-msq value="'+esc(MS.q)+'"><label class="btn sm">'+ic('image')+' <span data-msupt></span><input type="file" accept="image/*" data-msup hidden></label></div>'
   +'<div class="ms-acts ms-libf" id="ms-libf" role="group" aria-label="'+esc(T('Qué se enseña'))+'"></div><div class="ms-acts" id="ms-libm" hidden><button type="button" class="btn sm" data-ms="picktodo">'+esc(T('Ver toda la Galería'))+'</button><button type="button" class="btn sm ghost" data-ms="pickno">'+esc(T('Cancelar'))+'</button></div>'
   +'<p class="hint" id="ms-libh">'+esc(T('Pulsa una para ponerla en la zona elegida; si no hay zona elegida, se crea una nueva.'))+'</p><ul class="ms-docs" id="ms-docs"></ul>';
  $('#ms-dadosp').innerHTML='<h4>'+esc(T('Tirar en la bandeja'))+'</h4><div class="ms-dados"><input type="text" id="ms-dn" maxlength="60" value="'+esc(MS.dn||'1d20')+'" aria-label="'+esc(T('Tirada, por ejemplo 2d6+3'))+'" placeholder="2d6+3" autocomplete="off" spellcheck="false">'
   +'<button type="button" class="btn sm ghost" data-ms="dborrar" title="'+esc(T('Vaciar la tirada'))+'">'+esc(T('Vaciar'))+'</button><button type="button" class="btn sm" data-ms="probar" title="'+esc(T('Tira aquí, en la vista previa, sin enviar nada a la mesa'))+'">'+esc(T('Probar'))+'</button><button type="button" class="btn sm primary" data-ms="tirar" title="'+esc(T('Tira en la ventana de la mesa'))+'">'+ic('d20')+' '+esc(T('Tirar'))+'</button></div>'
   +'<div class="ms-dd">'+['2','4','6','8','10','12','20','100'].map(d=>'<button type="button" class="btn sm ghost" data-ms="dadd" data-d="'+d+'" title="'+esc(T('Añadir un dado')+' d'+d)+'">d'+d+'</button>').join('')+'</div>'
   +'<p class="hint" id="ms-dres">'+esc(T('Los dados se tiran en la bandeja de la mesa: la escena enviada debe tener una.'))+'</p>';
  msBiblio();document.dispatchEvent(new CustomEvent('ms-pinta'));   // la pestaña «Tablas» la pinta js/generadores/tirar-tabla.js, que se carga después
  msTab(MS.tab);
}
/* capa de edición sobre la vista previa: cajas que se arrastran y se redimensionan */
function msBox(c){
  const sel=c.id===MS.sel;
  return '<div class="msb t-'+c.tipo+(sel?' sel':'')+(c.tipo==='imagen'&&!msSrc(c.nid)||(c.tipo==='nota'||c.tipo==='retrato'||esCarga(c))&&!cpGet(c.nid)||c.tipo==='puzle'&&!pzDe(c.pid)?' vacia':'')+'" data-id="'+esc(c.id)+'" tabindex="0" role="button" aria-label="'+esc(msNom(c))+'" style="'+msPos(c)+'">'
   +'<span class="msb-tag">'+esc(msNom(c))+'</span>'+['nw','ne','sw','se'].map(h=>'<i class="msb-h '+h+'" data-h="'+h+'"></i>').join('')+'</div>';
}
const msPos=c=>'left:'+c.x+'%;top:'+c.y+'%;width:'+c.w+'%;height:'+c.h+'%';
/* sin capas, la vista previa ofrece por dónde empezar: los ejemplos y las últimas plantillas guardadas (data-ms="plrapida") */
function msOv(){
  const O=$('#ms-ov');
  if(MS.ver==='viva'){   // lo que ven los jugadores: solo se mira; con la ventana cerrada se dice
    const h=msEstV().abierta?'':'<div class="ms-vacia ms-cerrada"><p>'+esc(T('La ventana está cerrada'))+'</p><p class="ms-vacia-s">'+esc(T('Ahora mismo los jugadores no ven nada en ella.'))+'</p><div><button type="button" class="btn sm" data-ms="abrirwin">'+esc(T('Abrir la ventana'))+'</button></div></div>';
    if(O.dataset.h!==h){O.innerHTML=h;O.dataset.h=h;}return;}
  delete O.dataset.h;
  const b=(v,n)=>'<button type="button" class="btn sm" data-ms="plrapida" data-v="'+esc(v)+'">'+esc(n)+'</button>';
  O.innerHTML=MS.capas.length?MS.capas.filter(c=>c.visible).map(msBox).join('')
    :'<div class="ms-vacia"><p>'+esc(T('La escena está vacía'))+'</p><p class="ms-vacia-s">'+esc(T('Empieza con una de estas o añade elementos desde la página izquierda.'))+'</p><div>'+MS.pl.slice(0,4).map(p=>b('u:'+p.id,p.nombre)).join('')+msEj().map((x,i)=>b('e:'+i,x[0])).join('')+'</div></div>';
}
function msSelecciona(id,enfoca){
  MS.sel=id;
  document.querySelectorAll('#ms-ov .msb').forEach(b=>b.classList.toggle('sel',b.dataset.id===id));
  msInsp();msMarco();
  if(enfoca){const b=document.querySelector('#ms-ov .msb[data-id="'+id+'"]');if(b)b.focus();}
}
function msGeo(c){
  const b=document.querySelector('#ms-ov .msb[data-id="'+c.id+'"]');if(b)b.style.cssText=msPos(c);
  if(c.id===MS.sel)for(const k of ['x','y','w','h']){const i=document.querySelector('#ms-insp [data-msf="'+k+'"]');if(i&&document.activeElement!==i)i.value=Math.round(c[k]*10)/10;}
}
function msInsp(){
  if(MS.pick&&MS.pickC!==MS.sel)msPickFin();
  const L=[...MS.capas].reverse().map(c=>'<li class="'+(c.id===MS.sel?'on':'')+(c.visible?'':' off')+'"><button type="button" class="nm" data-ms="sel" data-id="'+esc(c.id)+'" aria-pressed="'+(c.id===MS.sel)+'">'+ic(MS_IC[c.tipo])+'<span>'+esc(msNom(c))+'</span></button>'
    +'<button type="button" class="ib" data-ms="vis" data-id="'+esc(c.id)+'" aria-pressed="'+c.visible+'" aria-label="'+esc(T('Mostrar u ocultar'))+'" title="'+esc(T('Mostrar u ocultar'))+'">'+ic(c.visible?'eye':'eyeoff')+'</button>'
    +'<button type="button" class="ib" data-ms="subir" data-id="'+esc(c.id)+'" aria-label="'+esc(T('Subir una capa'))+'" title="'+esc(T('Subir una capa'))+'">'+ic('up')+'</button>'
    +'<button type="button" class="ib" data-ms="bajar" data-id="'+esc(c.id)+'" aria-label="'+esc(T('Bajar una capa'))+'" title="'+esc(T('Bajar una capa'))+'">'+ic('down')+'</button></li>').join('');
  const c=msSelC();let p='';
  if(c){
    const n=(k,l,mn,mx,st)=>'<label class="f">'+esc(l)+'<input type="number" data-msf="'+k+'" data-t="n" min="'+mn+'" max="'+mx+'" step="'+(st||1)+'" value="'+Math.round(c[k]*10)/10+'"></label>';
    const sl=(k,l,opts)=>'<label class="f">'+esc(l)+'<select data-msf="'+k+'">'+opts.map(o=>'<option value="'+o[0]+'"'+(c[k]===o[0]?' selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select></label>';
    const ck=(k,l)=>'<label class="chk"><input type="checkbox" data-msf="'+k+'" data-t="b"'+(c[k]?' checked':'')+'> '+esc(l)+'</label>';
    p='<h4>'+esc(msNom(c))+'</h4>';
    if(c.tipo==='imagen')p+='<div class="ms-acts"><button type="button" class="btn sm'+(c.nid?'':' primary')+'" data-ms="irimg">'+ic('image')+' '+esc(c.nid?T('Cambiar la imagen'):T('Elegir una imagen'))+'</button>'+(c.nid?'<button type="button" class="btn sm ghost" data-ms="quitaimg">'+esc(T('Vaciar la zona'))+'</button>':'')
        +(msTactizable(c)?'<button type="button" class="btn sm ghost" data-ms="atactico" title="'+esc(T('Pasa a ser un mapa táctico de Combate: con cuadrícula, fichas y turnos'))+'">'+esc(T('Usar como mapa táctico'))+'</button>':'')+'</div>'
      +sl('ajuste',T('Ajuste'),[['contener',T('Entera (sin recortar)')],['cubrir',T('Rellenar (recorta)')]])+ck('marco',T('Marco de fotografía'))
      +'<label class="f">'+esc(T('Pie de imagen'))+'<input type="text" data-msf="titulo" maxlength="200" value="'+esc(c.titulo)+'"></label>';
    if(c.tipo==='texto')p+='<label class="f">'+esc(T('Texto'))+'<textarea data-msf="t" maxlength="2000" rows="4">'+esc(c.t)+'</textarea></label>'
      +'<div class="ms-geo">'+n('tam',T('Tamaño'),1,60)+'<label class="f">'+esc(T('Color'))+'<input type="color" data-msf="color" value="'+esc(c.color)+'"></label></div>'
      +sl('fuente',T('Letra'),[['sans',T('Sin serifa')],['serif',T('Con serifa')],['manuscrita',T('Manuscrita')]])+sl('alin',T('Alineación'),[['izq',T('Izquierda')],['centro',T('Centro')],['der',T('Derecha')]])
      +ck('negrita',T('Negrita'))
      +'<label class="chk"><input type="checkbox" data-ms="confondo"'+(c.fondo?' checked':'')+'> '+esc(T('Con fondo de color'))+'</label>'+(c.fondo?'<label class="f">'+esc(T('Color del fondo'))+'<input type="color" data-msf="fondo" value="'+esc(c.fondo)+'"></label>':'');
    if(c.tipo==='iniciativa')p+='<p class="hint">'+esc(T('Muestra el orden del combate en curso. Nunca enseña PG, CA ni debilidades, y una criatura oculta sale como «Enemigo oculto».'))+'</p>'
      +sl('orient',T('Disposición'),[['v',T('Vertical (lista)')],['h',T('Horizontal (raíl de fichas)')]])+ck('tokens',T('Mostrar los tokens'))
      +(c.orient==='h'?'<div class="ms-acts"><button type="button" class="btn sm" data-ms="inipos" data-v="arriba">'+esc(T('Franja arriba'))+'</button><button type="button" class="btn sm" data-ms="inipos" data-v="abajo">'+esc(T('Franja abajo'))+'</button></div>':'');
    if(c.tipo==='grupo')p+='<p class="hint">'+esc(T('Una tarjeta por jugador de la campaña, con su vida, sus espacios de conjuro y sus recursos (furia, inspiración…). Se actualiza sola cuando cambias la ficha. Los jugadores solo ven cifras, nunca tus notas.'))+'</p>'
      +ck('pg',T('Vida'))+ck('esp',T('Espacios de conjuro'))+ck('rec',T('Recursos (furia, puntos de ki…)'))+ck('ca',T('Clase de armadura'))
      +sl('cols',T('Columnas'),[[0,T('Automático')],[1,'1'],[2,'2'],[3,'3'],[4,'4']])
      +'<p class="hint">'+esc(msGrupoResumen())+'</p>';
    if(c.tipo==='nota')p+=msNotaInsp(c,n,sl,ck);
    if(c.tipo==='retrato')p+=msRetInsp(c,sl,ck);
    if(c.tipo==='turno')p+='<p class="hint">'+esc(T('Quién juega ahora y quién va después, según el combate en curso. Nunca enseña PG ni CA, y una criatura oculta sale como «Enemigo oculto». Sin combate, los jugadores no ven nada.'))+'</p>'
      +sl('sig',T('Quién va después'),[[0,T('No enseñarlo')],[1,T('El siguiente')],[2,T('Los 2 siguientes')],[3,T('Los 3 siguientes')]])+ck('tokens',T('Mostrar los tokens'))+ck('ronda',T('Mostrar la ronda'));
    if(c.tipo==='puzle'){const L=pzLista(),x=pzDe(c.pid);p+=(L.length?sl('pid',T('Qué puzle'),[...(x?[]:[['',T('— elige uno —')]]),...L.map(q=>[q.id,pzNombre(q)])]):'<p class="hint">'+esc(T('Aún no has creado ninguno.'))+'</p>')
      +ck('titulo',T('Con su nombre'))+ck('texto',T('Con el enunciado'))+ck('fondo',T('Con su fondo'))+'<div class="ms-acts"><a class="btn sm'+(L.length?'':' primary')+'" href="#puzles'+(x?'/'+x.id:'')+'">'+esc(T(x?'Abrir el puzle':'Crear un puzle'))+'</a></div>';}
    if(c.tipo==='tiradas')p+='<p class="hint">'+esc(T('Solo salen tus tiradas públicas, la más nueva arriba. Se hacen públicas en el Historial de tiradas, una a una o todas las nuevas.'))+'</p>'
      +n('n',T('Cuántas'),1,10)+ck('det',T('Con el desglose de los dados'))+'<div class="ms-acts"><a class="btn sm" href="#mesa-master/historial">'+esc(T('Abrir el historial'))+'</a></div>';
    if(c.tipo==='mapa')p+=c.mt?msTacInsp(c):msMapaInsp(c,n,sl,ck);
    if(c.tipo==='ambiente')p+='<p class="hint">'+esc(T('Un vídeo o una imagen animada en bucle sobre la escena y, aparte, un sonido. Ponlo a pantalla completa o solo en una zona, y guarda cada ambiente cuando lo tengas a tu gusto.'))+'</p>'
      +msAmbInsp(c,sl,ck)
      +'<div class="ms-acts"><a class="btn sm noi18n" href="https://tabletopaudio.com/" target="_blank" rel="noopener noreferrer">♪ Tabletop Audio</a>'
        +audCarga().slice(0,12).map(a=>'<a class="btn sm noi18n" href="'+esc(a.u)+'" target="_blank" rel="noopener noreferrer">♪ '+esc(a.n)+'</a>').join('')
        +'<button type="button" class="btn sm" data-act="audopen">'+esc(T('Mis enlaces de audio'))+'</button></div>'
      +'<p class="hint">'+esc(T('¿Prefieres grabaciones reales? Abre Tabletop Audio (ambientes pensados para rol, gratis) en el navegador y déjalo sonando por los altavoces. Desactiva aquí el sonido para que no se mezclen. No se puede incrustar en la mesa ni se silencia con el telón.'))+'</p>';
    if(esCarga(c))p+=msCargaInsp(c,sl,ck);
    if(c.tipo==='botin'&&window.__Botin)p+=window.__Botin.inspector(c)+ck('velo',T('Oscurecer lo que tiene debajo'));
    if(c.tipo==='pide'&&window.__Pedir)p+=window.__Pedir.inspector(c);
    if(c.tipo==='dados')p+='<p class="hint">'+esc(T('Aquí caen los dados, con física real: no pueden salirse del recuadro. Tira desde «Tirar en la bandeja».'))+'</p>'
      +'<label class="chk"><input type="checkbox" data-ms="confondo"'+(c.fondo?' checked':'')+'> '+esc(T('Con tablero (si no, los dados caen sobre la escena)'))+'</label>'
      +'<div class="ms-geo">'+(c.fondo?'<label class="f">'+esc(T('Tablero'))+'<input type="color" data-msf="fondo" value="'+esc(c.fondo)+'"></label>':'')+'<label class="f">'+esc(T('Dados'))+'<input type="color" data-msf="color" value="'+esc(c.color)+'"></label></div>'
      +n('escala',T('Tamaño de los dados'),2,12)+n('limpia',T('Retirar los dados a los (s, 0 = nunca)'),0,120)
      +'<button type="button" class="btn sm" data-ms="llena">'+esc(T('Ocupar toda la ventana'))+'</button>';
    if(c.tipo==='cuentas'){const q=msCuenta(c);
      p+='<label class="f">'+esc(T('Nombre'))+'<input type="text" data-msf="nombre" maxlength="60" value="'+esc(c.nombre)+'" placeholder="'+esc(T('Trampa, puzle…'))+'"></label>'
        +'<div class="ms-geo"><label class="f">'+esc(T('Minutos'))+'<input type="number" data-msf="min" data-t="n" min="0.5" max="1440" step="0.5" value="'+c.min+'"></label>'
        +sl('fin',T('Al llegar a 0'),[['mantener',T('Dejarla en 00:00')],['quitar',T('Quitarla de la mesa')]])+'</div>'
        +'<div class="mpbtns"><b class="evclock" data-cuenta-t="'+esc(c.cid)+'">'+(q?evFmt(Cuentas.restante(q,Date.now())):'')+'</b>'
        +'<button type="button" class="btn sm primary" data-ms="cuplay">'+esc(q&&q.corre?T('Pausar'):T('Iniciar'))+'</button>'
        +'<button type="button" class="btn sm ghost" data-ms="cureset">'+esc(T('Reiniciar'))+'</button></div>'
        +'<p class="hint">'+esc(T('Pruébala aquí: la vista previa cuenta igual que la mesa.'))+'</p>';}
    p+=msDet('geo','Posición, tamaño y opacidad','<div class="ms-geo cuatro ms-ancho">'+n('x','X %',-50,150)+n('y','Y %',-50,150)+n('w',T('Ancho')+' %',1,200)+n('h',T('Alto')+' %',1,200)+'</div>'
     +'<label class="chk ms-ancho"><input type="checkbox" data-msg="prop"'+(MS.prop?' checked':'')+'> '+esc(T('Mantener la proporción al cambiar el tamaño (Mayús: libre)'))+'</label>'
     +'<label class="f ms-ancho">'+esc(T('Opacidad'))+'<input type="range" data-msf="op" data-t="n" min="0" max="1" step="0.05" value="'+c.op+'"></label>');
  }
  $('#ms-insp').innerHTML='<h4>'+esc(T('Capas'))+'</h4>'+(L?'<ol class="ms-capas">'+L+'</ol>':'<p class="hint">'+esc(T('Lo que añadas a la escena sale aquí, de delante atrás.'))+'</p>')+p;
  const sa=(a,t,i)=>'<button type="button" class="btn sm'+(a==='del'?' danger':'')+'" data-ms="'+a+'">'+ic(i)+' '+esc(T(t))+'</button>';
  $('#ms-selb').innerHTML=MS.ver==='viva'?'<p class="hint">'+esc(T('Solo se mira. Al cambiar algo de la escena se vuelve a «Lo que preparo».'))+'</p>':c?'<b>'+ic(MS_IC[c.tipo])+'<span>'+esc(msNom(c))+'</span></b>'+sa('centrar','Centrar','target')+sa('llenar','Pantalla completa','focus')+sa('dup','Duplicar','copy')+sa('del','Quitar','trash')
    :'<p class="hint">'+esc(MS.capas.length?T('Pulsa un elemento para moverlo, cambiar su tamaño o editarlo.'):T('Aquí ves la ventana tal como la verán los jugadores.'))+'</p>';
  msMarco();
  if(MS.ambOn&&!(c&&esAmb(c)&&c.sonido))ambPrueba(false);
}
/* el vídeo o la imagen animada y el sonido de una capa de ambiente o de una pantalla de carga */
function msAmbInsp(c,sl,ck){
  return msAmbLibHTML(c)
  +'<h4>'+esc(T(esCarga(c)?'Animación encima':'Imagen o vídeo'))+'</h4>'
  +sl('visual',T('Origen'),[['',T('Ninguno')],['url',T('Enlace https (mp4, webm, gif, webp…)')]].concat(window.__AppShell&&window.__AppShell.audios?[['archivo',T('Mi carpeta de ambientes')]]:[]))
  +msVisualInsp(c)
  +(c.visual?sl('mezcla',T('Mezcla con la escena'),[['normal',T('Normal (respeta la transparencia del vídeo)')],['pantalla',T('Pantalla: aclara, para luces y brillos')]]):'')
  +'<h4>'+esc(T('Sonido'))+'</h4>'
  +ck('sonido',T(esCarga(c)?'Con sonido':'Con sonido de ambiente (opcional)'))
  +(c.sonido?'<label class="f">'+esc(T('Volumen'))+'<input type="range" data-msf="volumen" data-t="n" min="0" max="100" step="5" value="'+c.volumen+'"></label>'
      +(esCarga(c)?ck('unavez',T('Suena una sola vez, sin repetirse')):'')
    +sl('fuente',T('Origen del sonido'),[['url',T('Enlace: mp3 o radio en directo')]].concat(window.__AppShell&&window.__AppShell.audios?[['archivo',T('Mi carpeta de ambientes')]]:[]))
    +msAudioInsp(c)
    +'<div class="ms-acts"><button type="button" class="btn sm" data-ms="ambprueba" aria-pressed="'+!!MS.ambOn+'">'+esc(MS.ambOn?T('Parar la prueba'):T('Probar el sonido aquí'))+'</button></div>'
    +'<p class="hint">'+esc(T('Se silencia con el telón bajado.'))+'</p>':'')
  +msSonidoHTML();
}
function msCargaInsp(c,sl,ck){
  const it=c.nid&&cpGet(c.nid);
  return '<p class="hint">'+esc(T('Para narrar un viaje u otra transición: tapa la escena y, al quitarla, vuelve lo que había. Se pone y se quita con el ojo de su capa o en «Ventanas», en la barra de abajo. Guarda la escena como plantilla y podrás ponerla sobre cualquier otra.'))+'</p>'
    +'<div class="ms-acts"><button type="button" class="btn sm'+(it?'':' primary')+'" data-ms="irimg">'+ic('image')+' '+esc(it?T('Cambiar la imagen'):T('Elegir una imagen'))+'</button>'+(it?'<button type="button" class="btn sm ghost" data-ms="quitaimg">'+esc(T('Quitar la imagen'))+'</button>':'')+'</div>'
    +'<label class="f">'+esc(T('Texto'))+'<input type="text" data-msf="t" maxlength="200" value="'+esc(c.t)+'" placeholder="'+esc(T('Os adentráis en el bosque…'))+'"></label>'
    +sl('mov',T('Movimiento de la imagen'),[['acercar',T('Acercarse despacio')],['izq',T('Hacia la izquierda')],['der',T('Hacia la derecha')],['',T('Quieta')]])+ck('dado',T('Con el d20 girando en la esquina'))
    +msAmbInsp(c,sl,ck);
}
/* aviso de que los jugadores no ven aún esa nota, y la decisión de enseñarla de todos modos (priv) */
const msPrivHTML=(c,it,q,ck)=>msNotaPublica(it)?'':'<div class="ms-aviso" role="note"><p>'+esc(q)+'</p>'+ck('priv',T(c.tipo==='nota'?'Enseñarla de todos modos':'Enseñar su nombre de todos modos'))+'</div>';
const msAbreNota=it=>'<a class="btn sm ghost" href="'+esc(Notas.href(it))+'">'+esc(T('Abrir la nota'))+'</a>';
function msNotaInsp(c,n,sl,ck){
  const it=c.nid&&cpGet(c.nid);
  return '<p class="hint">'+esc(T('El texto de una nota tal como lo ven los jugadores: si la cambias en la campaña, cambia aquí. Tus notas de máster no salen nunca.'))+'</p>'
    +'<div class="ms-acts"><button type="button" class="btn sm'+(it?'':' primary')+'" data-ms="elnota">'+ic('book')+' '+esc(it?T('Cambiar la nota'):T('Elegir la nota'))+'</button>'+(it?msAbreNota(it):'')+'</div>'
    +(it?msPrivHTML(c,it,['handout','nota','diario'].includes(it.tipo)?T('Los jugadores todavía no ven esta nota: no sale en la mesa. Compártela en su ficha o enséñala solo aquí.'):T('Aún no hay nada publicado de esta ficha: no sale en la mesa. Rellena «Lo que ven los jugadores» o enseña solo su nombre y su imagen.'),ck):'')
    +ck('titulo',T('Con su título'))+ck('img',T('Con su imagen'))
    +sl('fondo',T('Fondo'),[['papel',T('Papel')],['oscuro',T('Oscuro')],['ninguno',T('Ninguno')]])
    +'<div class="ms-geo">'+n('tam',T('Tamaño de letra'),2,20,0.5)+'<label class="f">'+esc(T('Color'))+'<input type="color" data-msf="color" value="'+esc(c.color||(c.fondo==='papel'?'#3b2a14':'#f3e6c8'))+'"></label></div>'
    +'<p class="hint">'+esc(T('Si el texto no cabe, la letra se encoge hasta la mitad; si aun así sobra, se corta al final.'))+'</p>';
}
function msRetInsp(c,sl,ck){
  const it=c.nid&&cpGet(c.nid);
  return '<div class="ms-acts"><button type="button" class="btn sm'+(it?'':' primary')+'" data-ms="irimg">'+ic('image')+' '+esc(it?T('Cambiar la imagen'):T('Elegir una imagen'))+'</button>'+(it?msAbreNota(it):'')+'</div>'
    +sl('forma',T('Forma'),[['marco',T('Con marco')],['redondo',T('Redondo')],['libre',T('Sin marco')]])+sl('ajuste',T('Ajuste'),[['cubrir',T('Rellenar (recorta)')],['contener',T('Entera (sin recortar)')]])
    +ck('nombre',T('Placa con el nombre'))
    +(c.nombre?'<label class="f">'+esc(T('Texto de la placa'))+'<input type="text" data-msf="rot" maxlength="80" value="'+esc(c.rot)+'" placeholder="'+esc(it&&(c.priv||msNotaPublica(it))?cpName(it):T('Un desconocido…'))+'"></label>'
      +(it&&!c.rot?msPrivHTML(c,it,T('Los jugadores todavía no conocen este nombre: la placa no sale. Escribe otro texto o enséñalo de todos modos.'),ck):''):'');
}
/* inspector del mapa táctico enlazado: qué mapa es, ir a gestionarlo y lo que cambia cómo se ve en la mesa (se guarda en el mapa: vale igual desde Combate) */
function msTacInsp(c){
  const id=tacId(c),ok=mtExiste(id),d=ok&&mtD(id),m=d&&d.mapa,t=state.mapasTacticos.find(x=>x.id===id)||{},med=mesaMedida(MS.vent),f=state.mapaFoco;
  const ck=(k,l,on,off)=>'<label class="chk"><input type="checkbox" data-ms="tacver" data-k="'+k+'"'+(on?' checked':'')+(off?' disabled':'')+'> '+esc(l)+'</label>',bt=(a,l,p)=>'<button type="button" class="btn sm'+(p?' primary':'')+'" data-ms="'+a+'">'+esc(l)+'</button>';
  const sin=m?MapasTacticos.sinColocar(state,id).length:0,real=t.mesaReal!==false;
  return '<label class="f">'+esc(T('Qué mapa'))+'<select data-ms="tacmt"><option value="foco"'+(c.mt==='foco'?' selected':'')+'>'+esc(T('El combate activo')+' (ahora, '+mtNombre(f)+')')+'</option>'
    +state.mapasTacticos.map(x=>'<option value="'+esc(x.id)+'"'+(c.mt===x.id?' selected':'')+'>'+esc(T('Siempre')+' '+x.nombre)+'</option>').join('')+(c.mt!=='foco'&&!ok?'<option selected disabled>'+esc(T('Un mapa que ya no está'))+'</option>':'')+'</select></label>'
   +(!ok?'<p class="hint">'+esc(T('Ese mapa táctico se cerró en Combate: elige otro.'))+'</p>'
    :!m?'<p class="hint">'+esc(T('Este mapa táctico aún no tiene mapa: ponle una imagen, una plantilla de la app o solo la cuadrícula.'))+'</p><div class="ms-acts">'+bt('tacimg',T('Elegir el mapa'),1)+bt('taccuad',T('Solo cuadrícula'))+'</div>'
    :'<div class="ms-acts">'+bt('tacir',T('Gestionar en Combate'),1)+bt('tacimg',T(m.nid||m.url||m.plant?'Cambiar el mapa':'Elegir el mapa'))+(sin?bt('taccoloca',T('Colocar las que faltan')+' ('+sin+')'):'')+'</div>'
     +'<p class="hint">'+esc(d.creatures.length?T('Arrastra las fichas en la vista previa, en la propia ventana o en Combate: es lo mismo. Las ocultas no las ven los jugadores.'):T('En cuanto añadas criaturas en Combate, sus fichas salen aquí.'))+'</p>'
     +ck('real',T('Tamaño real: cada casilla, 2,5 cm'),real,!(med&&med.cm))+(med&&med.cm?'':'<p class="hint">'+esc(T('Se sabrá al abrir la ventana en un monitor; mientras tanto el mapa se ajusta a su sitio.'))+'</p>')
     +(real&&TAC.zona&&(TAC.zona(id,m,tacCaja(c,MS.vent,MS)).enc)?'<div class="ms-acts ms-zona" role="group" aria-label="'+esc(T('Mover la zona que se ve'))+'"><span>'+esc(T('El mapa no cabe entero: mover la zona'))+'</span>'+[['←',-3,0,'Izquierda'],['↑',0,-3,'Arriba'],['↓',0,3,'Abajo'],['→',3,0,'Derecha']].map(z=>'<button type="button" class="btn sm" data-ms="taczona" data-x="'+z[1]+'" data-y="'+z[2]+'" aria-label="'+esc(T(z[3]))+'">'+z[0]+'</button>').join('')+'</div>':'')
     +ck('zoom',T('La mesa sigue mi zoom en Combate'),t.mesaZoom!==false,real&&!!(med&&med.cm))+ck('cuad',T(m.propia?'Mostrar también la cuadrícula de la app':'Mostrar la cuadrícula'),m.cuad&&!m.propia)+ck('hueco',T('Personajes: solo el hueco, para su miniatura'),t.mesaPJ!==true)+ck('nombre',T('Mostrar el nombre del mapa'),t.mesaNombre===true)
     +'<p class="hint">'+esc(T('El tamaño de la casilla sobre la imagen se ajusta en Combate, en la página Mapa, «Cuadrícula».'))+'</p>');
}
/* inspector del mapa suelto (escenas de antes): calibración de la cuadrícula en centímetros y fichas */
const MS_PANT=[[53,'Monitor 24" · 53 cm'],[60,'Monitor 27" · 60 cm'],[71,'Monitor 32" · 71 cm'],[95,'Tele 43" · 95 cm'],[111,'Tele 50" · 111 cm'],[122,'Tele 55" · 122 cm'],[144,'Tele 65" · 144 cm'],[166,'Tele 75" · 166 cm']];
function msMapaInsp(c,n,sl,ck){
  const tp=MS_PANT.some(o=>o[0]===c.pantalla),med=mesaMedida(MS.vent),auto=c.auto&&!!(med&&med.cm);
  let p='<p class="hint">'+esc(T('Lo que mide una casilla en la pantalla: 2,5 cm = 1 pulgada, para poner miniaturas encima.'))+'</p>'
   +ck('auto',T('Usar la medida del monitor'))+(c.auto?'<p class="hint">'+esc(auto?(med.nombre||T('Monitor'))+': '+String(med.cm).replace('.',',')+' cm '+T('de ancho. Se corrige en «Ventanas», en la barra de abajo.'):T('Se sabrá al abrir la ventana en un monitor; mientras tanto vale la medida de aquí.'))+'</p>':'')
   +(auto?'':'<label class="f">'+esc(T('Pantalla'))+'<select data-ms="mpant">'+MS_PANT.map(o=>'<option value="'+o[0]+'"'+(o[0]===c.pantalla?' selected':'')+'>'+esc(o[1])+'</option>').join('')+'<option value="otra"'+(tp?'':' selected')+'>'+esc(T('Otra medida…'))+'</option></select></label>')
   +'<div class="ms-geo">'+(auto?'':n('pantalla',T('Ancho de la pantalla (cm)'),15,600))+n('celda',T('Casilla (cm)'),0.5,20,0.5)+'</div>'
   +ck('cuad',T('Mostrar la cuadrícula'))
   +'<div class="ms-geo"><label class="f">'+esc(T('Color de fondo'))+'<input type="color" data-msf="fondo" value="'+esc(c.fondo)+'"></label><label class="f">'+esc(T('Color de la cuadrícula'))+'<input type="color" data-msf="cuadColor" value="'+esc(c.cuadColor)+'"></label></div>'
   +n('cuadOp',T('Intensidad de la cuadrícula'),0.05,1,0.05)+'<div class="ms-geo">'+n('offx',T('Mover la cuadrícula ←→ (casilla)'),0,1,0.05)+n('offy',T('Mover la cuadrícula ↑↓ (casilla)'),0,1,0.05)+'</div>'
   +'<p class="hint">'+esc(c.nid&&cpGet(c.nid)?T('Mapa de fondo')+': '+cpName(cpGet(c.nid)):T('Sin imagen de mapa: solo el color de fondo y la cuadrícula.'))+'</p>'
   +'<div class="ms-acts"><button type="button" class="btn sm" data-ms="mapick" data-modo="fondo">'+esc(T('Elegir mapa de la galería'))+'</button>'+(c.nid?'<button type="button" class="btn sm ghost" data-ms="mapquita">'+esc(T('Quitar el mapa'))+'</button>':'')+(msTactizable(c)?'<button type="button" class="btn sm primary" data-ms="atactico" title="'+esc(T('Este mapa es suelto: no sigue al combate. Al pasarlo a Combate, las fichas y los turnos son los de allí'))+'">'+esc(T('Pasarlo a Combate'))+'</button>':'')+'</div>'
   +(c.nid?sl('ajuste',T('Ajuste del mapa'),[['cubrir',T('Rellenar (recorta)')],['contener',T('Entero')]]):'')
   +'<h4>'+esc(T('Fichas'))+' ('+c.tokens.length+')</h4><div class="ms-acts"><button type="button" class="btn sm" data-ms="mtokcombate" title="'+esc(T('Pone una ficha por cada criatura del combate; las ocultas no se ven en la mesa'))+'">'+esc(T('Fichas del combate'))+'</button>'
   +'<button type="button" class="btn sm" data-ms="mapick" data-modo="token">'+esc(T('Ficha desde la galería'))+'</button><button type="button" class="btn sm" data-ms="mtokvacio">'+esc(T('Ficha en blanco'))+'</button></div>'
   +'<p class="hint">'+esc(T('Arrastra las fichas en la vista previa (con Mayús, sin ajustar a la casilla). Con el mapa elegido, las demás capas se eligen desde la lista.'))+'</p>';
  p+='<ul class="ms-toks">'+c.tokens.map(t=>{const k=t.cid&&getAny(t.cid),oc=k?!!k.oculto:t.oculto;
    return '<li><input type="text" data-mt="n" data-tid="'+esc(t.id)+'" maxlength="40" value="'+esc(k?k.name:t.n)+'"'+(k?' disabled':'')+' aria-label="'+esc(T('Nombre de la ficha'))+'">'
     +'<input type="number" data-mt="x" data-tid="'+esc(t.id)+'" step="1" value="'+t.x+'" aria-label="X"><input type="number" data-mt="y" data-tid="'+esc(t.id)+'" step="1" value="'+t.y+'" aria-label="Y">'
     +'<select data-mt="tam" data-tid="'+esc(t.id)+'" aria-label="'+esc(T('Tamaño'))+'">'+[['0.5',T('Mini (½ casilla)')],['1',T('1 casilla')],['2',T('2 casillas (Grande)')],['3',T('3 casillas (Enorme)')],['4',T('4 casillas (Gargantuesca)')]].map(o=>'<option value="'+o[0]+'"'+(+o[0]===t.tam?' selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select>'
     +'<button type="button" class="ib" data-ms="mtoknom" data-tid="'+esc(t.id)+'" aria-pressed="'+!t.sinNom+'" aria-label="'+esc(T('Nombre debajo de la ficha'))+'" title="'+esc(t.sinNom?T('Sin nombre: pulsa para enseñarlo'):T('Con su nombre debajo: pulsa para quitarlo'))+'"><span aria-hidden="true"'+(t.sinNom?' style="opacity:.45;text-decoration:line-through"':'')+'>Aa</span></button>'
     +(k?'<span class="ib" title="'+esc(T('Sigue al combate'))+'">'+(oc?ic('eyeoff'):ic('eye'))+'</span>':'<button type="button" class="ib" data-ms="mtokvis" data-tid="'+esc(t.id)+'" aria-pressed="'+!oc+'" title="'+esc(T('Mostrar u ocultar a los jugadores'))+'">'+(oc?ic('eyeoff'):ic('eye'))+'</button>')
     +'<button type="button" class="ib" data-ms="mtokdel" data-tid="'+esc(t.id)+'" aria-label="'+esc(T('Quitar la ficha'))+'" title="'+esc(T('Quitar la ficha'))+'">✕</button></li>';}).join('')+'</ul>';
  return p;
}
/* el marco de la vista previa sigue la proporción elegida; con un mapa elegido se pueden arrastrar sus fichas en la vista previa */
function msMarco(){
  const s=document.querySelector('.ms-stage');if(!s)return;
  const viva=MS.ver==='viva',md=viva||MS.aspecto==='auto'?mesaMedida(MS.vent):null,a=!viva&&{'21:9':[21,9],'16:10':[16,10],'4:3':[4,3]}[MS.aspecto]||(md&&md.w&&md.h?[md.w,md.h]:[16,9]);   // «toda la ventana» y lo que ven los jugadores: la proporción del monitor donde está
  s.style.aspectRatio=a.join('/');s.style.setProperty('--ms-asp',String(a[0]/a[1]));
  const c=msSelC();s.classList.toggle('viva',viva);s.classList.toggle('mapasel',!viva&&!!(c&&c.tipo==='mapa'));
}
/* una imagen de la escena (o un mapa suelto) pasa a ser un mapa táctico: el del combate activo si aún no tiene, o uno nuevo */
async function msATactico(c){
  const nid=c.nid;let id=state.mapaFoco;
  if(state.mapa){const r=mtCrear(cpName(cpGet(nid)).slice(0,60));if(!r||!r.ok){toast(T('No caben más mapas tácticos: cierra alguno en Combate'),5000);return;}id=r.id;}
  if(!await mpPonerImagen({nid,url:null},id))return;
  mesaTactiza(nid,id);mpColocarLibres(null,id);toast(T('Ahora es el mapa táctico')+' «'+mtNombre(id)+'»: '+T('se gestiona aquí y en Combate'),6000);
}
/* prueba del sonido en la vista previa (nunca en la ventana de los jugadores) */
function ambPrueba(on){MS.ambOn=!!on;const f=$('#ms-prev');if(f&&f.contentWindow&&MS.listo)f.contentWindow.postMessage({tipo:'sonidogen',...mesaSonidoGen()},location.origin);if(f&&f.contentWindow&&MS.listo)f.contentWindow.postMessage({tipo:'ambprueba',on:MS.ambOn},location.origin);}
window.addEventListener('hashchange',()=>{const en=location.hash==='#mesa-master/pantalla'||location.hash==='#mesa';if(MS.ambOn&&!en){ambPrueba(false);}if(!en)msWebParar();});   // la Pantalla del máster es una página del libro Mesa del máster (#mesa lleva a ella)
/* buscar sonidos en Freesound y Jamendo (con la clave del propio usuario, que guarda la app y no la página) */
const MS_WEB_N={freesound:'Freesound',jamendo:'Jamendo'},MS_WEB_PEDIR={freesound:'https://freesound.org/apiv2/apply/',jamendo:'https://devportal.jamendo.com/'};
async function msWebEstado(){
  const S=window.__AppShell&&window.__AppShell.sonidosWeb;if(!S)return;
  try{MS.web.claves=await S.estado()||{};}catch{MS.web.claves={};}
  const c=msSelC();if(c&&esAmb(c)&&c.fuente==='url')msInsp();
}
function msWebInsp(){
  const S=window.__AppShell&&window.__AppShell.sonidosWeb;if(!S)return '';
  const W=MS.web,N=MS_WEB_N[W.prov];
  let h='<h4>'+esc(T('Buscar sonidos'))+'</h4><div class="ms-acts">'+Object.keys(MS_WEB_N).map(p=>'<button type="button" class="btn sm'+(W.prov===p?' primary':' ghost')+'" data-ms="webprov" data-p="'+p+'" aria-pressed="'+(W.prov===p)+'">'+MS_WEB_N[p]+'</button>').join('')+'</div>';
  if(!W.claves[W.prov])return h+'<p class="hint">'+esc(T('Hace falta tu propia clave de'))+' '+N+' '+esc(T('(gratis). Pídela en su web y pégala en Cuenta → APIs; se guarda solo en este equipo.'))+' <a class="noi18n" href="'+MS_WEB_PEDIR[W.prov]+'" target="_blank" rel="noopener noreferrer">'+esc(MS_WEB_PEDIR[W.prov].replace('https://',''))+'</a></p>'
    +'<div class="ms-acts"><button type="button" class="btn sm primary" data-act="msapis">'+esc(T('Poner la clave en Cuenta → APIs'))+'</button></div>';
  h+='<div class="ms-acts"><input type="search" data-web="q" maxlength="60" value="'+esc(W.q)+'" placeholder="'+esc(T('lluvia, bosque, taberna…'))+'" aria-label="'+esc(T('Buscar sonidos'))+'"><button type="button" class="btn sm primary" data-ms="websearch"'+(W.cargando?' disabled':'')+'>'+esc(W.cargando?T('Buscando…'):T('Buscar'))+'</button></div>';
  if(W.prov==='freesound')h+='<label class="chk"><input type="checkbox" data-web="solo0"'+(W.solo0?' checked':'')+'> '+esc(T('Solo CC0 (no exige citar al autor)'))+'</label>';
  if(W.est)h+='<p class="hint" role="status">'+esc(W.est)+'</p>';
  if(W.res&&W.res.length)h+='<ul class="ms-web">'+W.res.map((r,i)=>'<li><span class="nm">'+esc(r.n)+'</span><button type="button" class="btn sm ghost" data-ms="webpre" data-i="'+i+'" aria-pressed="'+(MS.webSuena===i)+'" aria-label="'+esc(T('Escuchar'))+'">'+(MS.webSuena===i?'■':'▶')+'</button><button type="button" class="btn sm" data-ms="webusar" data-i="'+i+'">'+esc(T('Usar'))+'</button><small>'+esc([r.autor,r.licencia,r.dur?Math.floor(r.dur/60)+':'+String(r.dur%60).padStart(2,'0'):''].filter(Boolean).join(' · '))+'</small></li>').join('')+'</ul>';
  return h+'<div class="ms-acts"><button type="button" class="btn sm ghost" data-act="msapis">'+esc(T('Cambiar o borrar la clave'))+'</button></div>';
}
function msWebParar(){if(MS.webAud){try{MS.webAud.pause();}catch{}MS.webAud=null;}MS.webSuena=-1;}
async function msWebBuscar(){
  const S=window.__AppShell&&window.__AppShell.sonidosWeb,W=MS.web;if(!S||W.cargando)return;
  if((W.q||'').trim().length<2){W.est=T('Escribe al menos dos letras');msInsp();return;}
  msWebParar();W.cargando=true;W.est='';msInsp();
  let r;try{r=await S.buscar(W.prov,W.q.trim(),{soloCC0:W.solo0});}catch{r={ok:false,error:'red'};}
  W.cargando=false;
  if(r&&r.ok){W.res=r.res;W.est=r.res.length?'':T('Sin resultados')+(W.prov==='freesound'&&W.solo0?'. '+T('Prueba sin «Solo CC0» (hay que citar al autor)'):'');}
  else{W.res=null;W.est={clave:T('La clave no vale: cámbiala'),limite:T('Has llegado al límite de peticiones; espera un poco'),red:T('No hay conexión con el servicio'),consulta:T('Escribe al menos dos letras')}[r&&r.error]||T('El servicio no responde');}
  msInsp();
}
/* origen del sonido de ambiente: enlace (radio en directo, mp3) o archivo de la carpeta de sonidos del usuario */
const MS_RADIOS=[['Drone Zone',"https://ice1.somafm.com/dronezone-128-mp3"],['Dark Zone',"https://ice1.somafm.com/darkzone-128-mp3"],['Deep Space One',"https://ice1.somafm.com/deepspaceone-128-mp3"]];
async function msAudiosCarga(){
  const A=window.__AppShell&&window.__AppShell.audios;if(!A)return;
  try{MS.audCarpeta=await A.carpeta();MS.audList=MS.audCarpeta?await A.lista():[];}catch{MS.audList=[];}
  const c=msSelC();if(c&&esAmb(c))msInsp();
}
/* biblioteca de ambientes: cada uno guarda su vídeo o imagen, su sonido y su volumen (solo enlaces y nombres de archivo; nada de contenido) */
const AMB_KEY='mesa-ambientes-v1',AMB_CAMPOS=['visual','vurl','varchivo','mezcla','sonido','volumen','fuente','url','archivo','credito'];
function ambLibCarga(){try{const l=JSON.parse(Store.get(AMB_KEY)||'[]');MS.amb=(Array.isArray(l)?l:[]).filter(x=>x&&typeof x.id==='string'&&typeof x.n==='string').slice(0,100).map(x=>({id:x.id.slice(0,20),n:x.n.slice(0,60),...msNorm({tipo:'ambiente',...x})}));}catch{MS.amb=[];}}
function ambLibGuarda(){try{Store.set(AMB_KEY,JSON.stringify(MS.amb.map(a=>({id:a.id,n:a.n,...Object.fromEntries(AMB_CAMPOS.map(k=>[k,a[k]]))}))));}catch{toast(T('No se pudo guardar'));}}
function msAmbLibHTML(c){
  const L=MS.amb||[];
  return '<h4>'+esc(T('Ambientes guardados'))+'</h4>'
    +(L.length?'<ul class="ms-amb">'+L.map(a=>'<li><span class="nm">'+esc(a.n)+'</span><button type="button" class="btn sm" data-ms="ambusa" data-id="'+esc(a.id)+'">'+esc(T('Usar'))+'</button><button type="button" class="btn sm ghost danger" data-ms="ambborra" data-id="'+esc(a.id)+'" aria-label="'+esc(T('Borrar')+' '+a.n)+'">✕</button></li>').join('')+'</ul>'
      :'<p class="hint">'+esc(T('Aún no hay ninguno. Prepara uno abajo y guárdalo con un nombre.'))+'</p>')
    +'<div class="ms-acts"><input type="text" id="ms-amb-n" maxlength="60" placeholder="'+esc(T('Nombre (Lluvia, Taberna…)'))+'" aria-label="'+esc(T('Nombre del ambiente'))+'"><button type="button" class="btn sm primary" data-ms="ambguarda">'+esc(T('Guardar este ambiente'))+'</button></div>';
}
const MS_EXT_AUD=/\.(?:mp3|ogg|oga|opus|wav|m4a|aac|flac)$/i;
function msVisualInsp(c){
  if(c.visual==='url')return '<label class="f">'+esc(T('Enlace https del vídeo o la imagen'))+'<input type="url" data-msf="vurl" maxlength="480" value="'+esc(c.vurl)+'" placeholder="https://…" spellcheck="false"></label>'
    +'<p class="hint">'+esc(T('Un archivo directo (mp4, webm, gif, webp…) que tengas derecho a usar. Se repite en bucle y sin sonido; la opacidad de la capa lo deja más o menos transparente.'))+'</p>';
  if(c.visual==='archivo'){
    const L=(MS.audList||[]).filter(n=>!MS_EXT_AUD.test(n));
    return '<p class="hint">'+esc(MS.audCarpeta?T('Carpeta')+': '+MS.audCarpeta:T('Elige una carpeta con tus ambientes (mp4, webm, gif, webp, mp3…). Se queda en tu equipo: no se sube a ningún sitio.'))+'</p>'
      +'<div class="ms-acts"><button type="button" class="btn sm" data-ms="audcarpeta">'+esc(MS.audCarpeta?T('Cambiar la carpeta'):T('Elegir la carpeta de ambientes'))+'</button>'+(MS.audCarpeta?'<button type="button" class="btn sm ghost" data-ms="audrecarga">'+esc(T('Releer'))+'</button>':'')+'</div>'
      +(MS.audCarpeta?'<label class="f">'+esc(T('Vídeo o imagen'))+'<select data-msf="varchivo"><option value="">'+esc(L.length?T('— elige uno —'):T('La carpeta no tiene vídeos ni imágenes'))+'</option>'+L.map(n=>'<option value="'+esc(n)+'"'+(n===c.varchivo?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>':'');
  }
  return '';
}
function msAudioInsp(c){
  if(c.fuente==='url')return '<label class="f">'+esc(T('Enlace https del audio'))+'<input type="url" data-msf="url" maxlength="480" value="'+esc(c.url)+'" placeholder="https://…" spellcheck="false"></label>'
    +'<div class="ms-acts">'+MS_RADIOS.map(r=>'<button type="button" class="btn sm ghost noi18n" data-ms="audradio" data-u="'+esc(r[1])+'">♪ SomaFM '+esc(r[0])+'</button>').join('')+'</div>'
    +'<p class="hint">'+esc(T('SomaFM es una radio ambiental sin publicidad que vive de donaciones de sus oyentes (somafm.com). Vale cualquier enlace https directo a un mp3, ogg o radio en directo que tengas derecho a usar. No sirven las páginas de YouTube, Spotify o similares: no son archivos de audio.'))+'</p>'
    +(c.credito?'<p class="hint">'+esc(T('Crédito')+': '+c.credito)+'</p>':'')+msWebInsp();
  if(c.fuente==='archivo'){
    const L=(MS.audList||[]).filter(n=>MS_EXT_AUD.test(n));
    return '<p class="hint">'+esc(MS.audCarpeta?T('Carpeta')+': '+MS.audCarpeta:T('Elige una carpeta con tus ambientes (mp3, ogg, wav, m4a, flac…). Se queda en tu equipo: no se sube a ningún sitio.'))+'</p>'
      +'<div class="ms-acts"><button type="button" class="btn sm" data-ms="audcarpeta">'+esc(MS.audCarpeta?T('Cambiar la carpeta'):T('Elegir la carpeta de ambientes'))+'</button>'+(MS.audCarpeta?'<button type="button" class="btn sm ghost" data-ms="audrecarga">'+esc(T('Releer'))+'</button>':'')+'</div>'
      +(MS.audCarpeta?'<label class="f">'+esc(T('Sonido'))+'<select data-msf="archivo"><option value="">'+esc(L.length?T('— elige uno —'):T('La carpeta no tiene audios'))+'</option>'+L.map(n=>'<option value="'+esc(n)+'"'+(n===c.archivo?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>':'');
  }
  return '';
}
function msTokCampo(t){
  const c=msSelC();if(!c||c.tipo!=='mapa')return;const k=c.tokens.find(x=>x.id===t.dataset.tid);if(!k)return;const f=t.dataset.mt;
  if(f==='n')k.n=t.value.slice(0,40);else if(f==='tam')k.tam=msNum(t.value,0.5,8,1);else if(f==='x'||f==='y')k[f]=msNum(t.value,-10,400,k[f]);
  msCambio();
}
function msTokNuevos(c,L){
  let i=c.tokens.length;
  for(const t of L){if(c.tokens.length>=60)break;c.tokens.push(msNormTok({id:msId(),x:(i%10)*1,y:Math.floor(i/10)*1,...t}));i++;}
  msInsp();msCambio();
}
function msRender(){
  const app=msApp();
  $('#ms-web').hidden=app;$('#ms-app').hidden=!app;
  if(!app)return;
  msLoad();ambLibCarga();msVer('borrador');msBarra();msLibHTML();msOv();msInsp();msMarco();msWebEstado();
  const f=$('#ms-prev');if(f&&!f.getAttribute('src')){MS.listo=false;f.setAttribute('src','mesa.html');}else msPrev();
}
function msAnade(tipo,extra){
  if(MS.capas.length>=40){toast(T('Demasiadas capas'));return null;}
  const c=msNorm({tipo,id:msId(),...MS_DEF[tipo],...extra});
  MS.capas.push(c);MS.sel=c.id;msOv();msInsp();msCambio();return c;
}
async function msSubir(file){
  if(!file)return;
  const base=(file.name||T('Imagen')).replace(/\.[a-z0-9]+$/i,'').slice(0,80);
  const tit=await Dlg.texto(T('Título de la imagen (para encontrarla después)'),{valor:base,aceptar:T('Subir')});
  if(tit===null)return;
  const it=Notas.nuevo('handout',(tit.trim()||base).slice(0,80));
  cpImage(file,it,()=>{CP.push(it);_set_cpDirty(true);cpFlush();msBiblio();msPonerImagen(it.id);toast(T('Imagen guardada también en la Galería'));});
}
function msPonerImagen(id){
  const it=cpGet(id);if(!it)return;
  const deMapas=MS.libT==='mapas';if(MS.vuelve){MS.vuelve=false;msTab('escena');}
  if(MS.pick){const m=msSelC(),modo=MS.pick;if(modo==='normal'||modo==='fondo')msMarcaMapa(id);msPickFin();
    if(modo==='nota'){if(m&&m.tipo==='nota'){m.nid=id;m.priv=false;msOv();msInsp();msCambio();}return;}
    if(modo==='tac'){if(m&&m.mt){const k=tacId(m);mpPonerImagen({nid:id,url:null},k).then(ok=>{if(ok)mpColocarLibres(null,k);});}return;}
    if(modo==='normal'&&m&&m.tipo==='imagen'){m.nid=id;m.mapa=true;msOv();msInsp();msCambio();return;}
    if(m&&m.tipo==='mapa'){if(modo==='token')msTokNuevos(m,[{nid:id,n:cpName(it).slice(0,40)}]);else{m.nid=id;msInsp();msCambio();}return;}}
  let c=msSelC();
  if(c&&c.tipo==='retrato'){c.nid=id;c.nombre=!!msNotaPublica(it);c.rot='';c.priv=false;msOv();msInsp();msCambio();return;}   // sin publicar, nace sin nombre
  if(c&&esCarga(c)){c.nid=id;msOv();msInsp();msCambio();return;}
  if(!c||c.tipo!=='imagen'){c=msAnade('imagen');if(!c)return;}
  c.nid=id;delete c.mapa;if(deMapas&&it.tipo==='lugar')c.mapa=true;if(!c.titulo)c.titulo='';
  msOv();msInsp();msCambio();
}
/* una plantilla elegida para el mapa táctico de la capa */
function msPonerPlantilla(k){
  const m=msSelC();msTab('escena');msPickFin();
  if(m&&m.mt){const id=tacId(m);if(mpPonerPlantilla(k,id))mpColocarLibres(null,id);}
}
export {msPonerPlantilla,msMapaEl,msATactico,msResPon,msTab,msElegirImg,msPick,msPickFin,msBarra,msBiblio,msCriatura,msTituloImg,msLibHTML,msBox,msPos,msOv,msSelecciona,msGeo,msInsp,MS_PANT,msMapaInsp,msMarco,ambPrueba,MS_WEB_N,MS_WEB_PEDIR,msWebEstado,msWebInsp,msWebParar,msWebBuscar,MS_RADIOS,msAudiosCarga,AMB_KEY,AMB_CAMPOS,ambLibCarga,ambLibGuarda,msAmbLibHTML,MS_EXT_AUD,msVisualInsp,msAudioInsp,msTokCampo,msTokNuevos,msRender,msAnade,msSubir,msPonerImagen};
