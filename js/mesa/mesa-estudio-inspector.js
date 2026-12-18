import './mesa-estudio.js';
import {$,esc,ic} from '../nucleo/utilidades-iniciales.js';
import {getAny,toast} from '../combate/combate.js';
import {MS,MS_DEF,msApp,msCambio,msCombate,msCuenta,msEstado,msEstV,msGrupoResumen,msId,msLoad,msNom,msNorm,msNormTok,msNum,msPlSel,msPrev,msSelC,msSrc,msVentTabs} from './mesa-estudio.js';
import {MODCR} from '../compendio/modulos.js';
import {_set_cpDirty,CP,cpFlush,cpGet,cpName} from '../campana/campana-datos.js';
import {evFmt} from '../campana/eventos.js';
import {cpImage} from '../campana/sesion-en-juego.js';
import {audCarga,IMGIDX} from '../cuenta/copias.js';
function msBarra(){
  const sel=(v,l)=>'<option value="'+v+'"'+(MS.fundido===v?' selected':'')+'>'+esc(l)+'</option>';
  $('#ms-bar').innerHTML='<div class="ms-vents" id="ms-vents" role="group" aria-label="'+esc(T('Ventanas de la mesa'))+'"></div><label class="f ms-nombre">'+esc(T('Nombre de la escena'))+'<input type="text" data-msg="nombre" maxlength="80" value="'+esc(MS.nombre)+'" placeholder="'+esc(T('Ej.: La taberna del Dragón'))+'"></label>'
   +'<label class="f">'+esc(T('Fondo'))+'<select data-msg="ftipo"><option value="liso"'+(MS.fondo2?'':' selected')+'>'+esc(T('Color liso'))+'</option><option value="degradado"'+(MS.fondo2?' selected':'')+'>'+esc(T('Degradado'))+'</option></select></label>'
   +'<label class="f">'+esc(MS.fondo2?T('Color 1'):T('Color'))+'<input type="color" data-msg="fondo" value="'+esc(MS.fondo)+'"></label>'
   +(MS.fondo2?'<label class="f">'+esc(T('Color 2'))+'<input type="color" data-msg="fondo2" value="'+esc(MS.fondo2)+'"></label><label class="f">'+esc(T('Ángulo'))+'<input type="number" data-msg="ang" min="0" max="360" step="15" value="'+MS.ang+'" style="width:70px"></label>':'')
   +'<label class="f">'+esc(T('Imagen de fondo'))+'<select data-msg="fnid"><option value="">'+esc(T('Ninguna'))+'</option>'+CP.filter(i=>!i.id.startsWith('pub_')&&i.img).slice(0,150).map(i=>'<option value="'+esc(i.id)+'"'+(MS.fnid===i.id?' selected':'')+'>'+esc(cpName(i).slice(0,40))+'</option>').join('')+'</select></label>'
   +(MS.fnid?'<label class="f">'+esc(T('Ajuste del fondo'))+'<select data-msg="fajuste"><option value="cubrir"'+(MS.fajuste==='cubrir'?' selected':'')+'>'+esc(T('Rellenar'))+'</option><option value="contener"'+(MS.fajuste==='contener'?' selected':'')+'>'+esc(T('Entera'))+'</option></select></label>':'')
   +'<label class="f">'+esc(T('Transición'))+'<select data-msg="fundido">'+sel(0,T('Corte seco'))+sel(400,T('Fundido rápido'))+sel(1000,T('Fundido suave'))+sel(2000,T('Fundido lento'))+'</select></label>'
   +'<label class="f">'+esc(T('Proporción de la pantalla'))+'<select data-msg="aspecto">'+[['16:9',T('16:9 (monitor o tele)')],['auto',T('Toda la ventana (se adapta a cualquier pantalla)')],['21:9',T('21:9 (panorámica)')],['16:10','16:10'],['4:3','4:3']].map(o=>'<option value="'+o[0]+'"'+(MS.aspecto===o[0]?' selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select></label>'
   +'<span class="ms-sep"></span>'
   +'<label class="f">'+esc(T('Plantilla'))+'<select id="ms-pl"></select></label>'
   +'<button type="button" class="btn sm" data-ms="plcargar">'+esc(T('Cargar'))+'</button>'
   +'<button type="button" class="btn sm" data-ms="plguardar">'+esc(T('Guardar como plantilla'))+'</button>'
   +'<button type="button" class="btn sm ghost" data-ms="plborrar">'+esc(T('Borrar plantilla'))+'</button>'
   +'<button type="button" class="btn sm ghost" data-ms="nueva">'+esc(T('Escena nueva'))+'</button>'
   +'<label class="f ms-telont">'+esc(T('Texto del telón'))+'<input id="mp-tt" maxlength="80" value="'+esc((()=>{try{return Store.get('mesa-telon-t')||'';}catch{return '';}})())+'" placeholder="'+esc(T('Empezamos enseguida'))+'"></label>'
   +'<button type="button" class="btn sm ghost" data-ms="telontodas" title="'+esc(T('Baja o sube el telón en todas las ventanas abiertas'))+'">'+esc(T('Telón en todas'))+'</button>'
   +'<button type="button" class="btn sm" data-ms="telon" aria-pressed=""'+!!msEstV().telon+'" title="'+esc(T('Tapa la mesa con un mensaje mientras cambias cosas'))+'">'+esc(msEstV().telon?T('Subir el telón'):T('Bajar el telón'))+'</button>';
  msPlSel();msVentTabs();
  $('#ms-under').innerHTML='<button type="button" class="btn primary ms-enviar" data-ms="enviar" title="Ctrl+Intro">'+ic('eye')+' '+esc(T('Enviar a la mesa'))+'</button>'
   +'<button type="button" class="btn" id="ms-limpiar" data-ms="limpiar">'+esc(T('Limpiar la mesa'))+'</button>'
   +'<label class="chk"><input type="checkbox" data-msg="live"'+(MS.live?' checked':'')+'> '+esc(T('En vivo: los cambios llegan solos'))+'</label>'
   +'<span class="ms-st" id="ms-st" role="status"></span>'
   +'<button type="button" class="btn sm" id="ms-win" data-ms="cerrarwin" hidden>'+esc(T('Cerrar mesa'))+'</button>';
  msEstado();
}
function msBiblio(){
  const q=MS.q.trim().toLowerCase();
  const L=CP.filter(i=>!i.id.startsWith('pub_')&&(i.img||msCombate(i)||(i.tipo==='handout'&&i.texto))&&(!q||(cpName(i)+' '+(i.texto||'')).toLowerCase().includes(q))).sort((a,b)=>(b.tipo==='handout')-(a.tipo==='handout')||cpName(a).localeCompare(cpName(b),'es')).slice(0,120);
  $('#ms-docs').innerHTML=L.length?L.map(i=>'<li><button type="button" data-ms="img" data-id="'+esc(i.id)+'">'+(msCombate(i)||i.img?'<img src="'+(msCombate(i)?i.mapa:i.img)+'" alt="" loading="lazy">':'<span class="ph">'+ic('scroll')+'</span>')+'<span class="nm">'+esc(cpName(i))+'</span><small>'+esc(i.tipo==='handout'?(i.img?'':T('Documento')):(Notas.SING?T(Notas.SING[i.tipo]||''):''))+'</small></button><button type="button" class="ib ms-ren" data-ms="imgtitulo" data-id="'+esc(i.id)+'" title="'+esc(T('Poner título o texto para encontrarla'))+'" aria-label="'+esc(T('Poner título o texto para encontrarla'))+'">✎</button></li>').join('')
    :'<li class="empty">'+esc(q?T('Nada coincide'):T('Aún no hay imágenes. Añádelas en Campaña → Galería, o como imagen de un PNJ o lugar.'))+'</li>';
  /* arte de criaturas (carpeta de imágenes del bestiario): se escribe el nombre y se importa a la Galería al elegirla */
  MS.crL=[];
  if(q.length>=2&&typeof IMGIDX!=='undefined'&&IMGIDX){
    MS.crL=MODCR.filter(m=>m.img&&(m.n+' '+(m.en||'')).toLowerCase().includes(q)).slice(0,12);
    if(MS.crL.length)$('#ms-docs').insertAdjacentHTML('beforeend','<li class="sep">'+esc(T('Arte de criaturas'))+'</li>'+MS.crL.map((m,k)=>'<li><button type="button" data-ms="crimg" data-k="'+k+'"><img src="'+esc(m.img)+'" alt="" loading="lazy"><span class="nm">'+esc(m.n)+'</span><small>'+esc(T('Criatura'))+'</small></button></li>').join(''));
  }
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
function msLibHTML(){
  $('#ms-lib').innerHTML='<h3>'+esc(T('Añadir a la escena'))+'</h3><div class="ms-add">'
   +'<button type="button" class="btn sm" data-ms="add" data-t="imagen">'+ic('image')+' '+esc(T('Zona de imágenes'))+'</button>'
   +'<button type="button" class="btn sm" data-ms="add" data-t="texto">'+ic('scroll')+' '+esc(T('Texto'))+'</button>'
   +'<button type="button" class="btn sm" data-ms="add" data-t="iniciativa">'+ic('sword')+' '+esc(T('Orden de iniciativa'))+'</button>'
   +'<button type="button" class="btn sm" data-ms="add" data-t="grupo">'+ic('people')+' '+esc(T('Resumen del grupo'))+'</button>'
   +'<button type="button" class="btn sm" data-ms="add" data-t="cuentas">'+ic('hourglass')+' '+esc(T('Cuentas atrás'))+'</button>'
   +'<button type="button" class="btn sm" data-ms="add" data-t="mapa">'+ic('map')+' '+esc(T('Mapa de combate'))+'</button>'
   +'<button type="button" class="btn sm" data-ms="add" data-t="ambiente">'+ic('wind')+' '+esc(T('Ambiente (vídeo y sonido)'))+'</button>'
   +'<button type="button" class="btn sm" data-ms="add" data-t="dados">'+ic('d20')+' '+esc(T('Bandeja de dados'))+'</button></div>'
   +'<h3>'+esc(T('Tirar en la bandeja'))+'</h3><div class="ms-dados"><input type="text" id="ms-dn" maxlength="60" value="'+esc(MS.dn||'1d20')+'" aria-label="'+esc(T('Tirada, por ejemplo 2d6+3'))+'" placeholder="2d6+3" autocomplete="off" spellcheck="false">'
   +'<button type="button" class="btn sm" data-ms="probar" title="'+esc(T('Tira aquí, en la vista previa, sin enviar nada a la mesa'))+'">'+esc(T('Probar'))+'</button><button type="button" class="btn sm primary" data-ms="tirar" title="'+esc(T('Tira en la ventana de la mesa'))+'">'+ic('d20')+' '+esc(T('Tirar'))+'</button></div>'
   +'<div class="ms-add dd">'+['2','4','6','8','10','12','20','100'].map(d=>'<button type="button" class="btn sm ghost" data-ms="dadd" data-d="'+d+'" title="'+esc(T('Añadir un dado')+' d'+d)+'">d'+d+'</button>').join('')+'<button type="button" class="btn sm ghost" data-ms="dborrar" title="'+esc(T('Vaciar la tirada'))+'">✕</button></div>'
   +'<p class="hint" id="ms-dres">'+esc(T('Los dados se tiran en la bandeja de la mesa: la escena enviada debe tener una.'))+'</p>'
   +'<h3>'+esc(T('Imágenes y documentos'))+'</h3><label class="btn sm">'+ic('image')+' '+esc(T('Subir una imagen'))+'<input type="file" accept="image/*" data-msup hidden></label><p class="hint">'+esc(T('Pulsa una para ponerla en la zona elegida; si no hay zona elegida, se crea una nueva.'))+'</p>'
   +'<input type="search" data-msq placeholder="'+esc(T('Buscar…'))+'" aria-label="'+esc(T('Buscar imágenes'))+'" value="'+esc(MS.q)+'"><ul class="ms-docs" id="ms-docs"></ul>';
  msBiblio();
}
/* capa de edición sobre la vista previa: cajas que se arrastran y se redimensionan */
function msBox(c){
  const sel=c.id===MS.sel;
  return '<div class="msb t-'+c.tipo+(sel?' sel':'')+(c.tipo==='imagen'&&!msSrc(c.nid)?' vacia':'')+'" data-id="'+esc(c.id)+'" tabindex="0" role="button" aria-label="'+esc(msNom(c))+'" style="'+msPos(c)+'">'
   +'<span class="msb-tag">'+esc(msNom(c))+'</span>'+['nw','ne','sw','se'].map(h=>'<i class="msb-h '+h+'" data-h="'+h+'"></i>').join('')+'</div>';
}
const msPos=c=>'left:'+c.x+'%;top:'+c.y+'%;width:'+c.w+'%;height:'+c.h+'%';
function msOv(){$('#ms-ov').innerHTML=MS.capas.filter(c=>c.visible).map(msBox).join('');}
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
  const L=[...MS.capas].reverse().map(c=>'<li class="'+(c.id===MS.sel?'on':'')+(c.visible?'':' off')+'"><button type="button" class="nm" data-ms="sel" data-id="'+esc(c.id)+'"><span class="tt">'+esc(c.tipo==='imagen'?T('Imagen'):c.tipo==='texto'?T('Texto'):c.tipo==='iniciativa'?T('Iniciativa'):c.tipo==='dados'?T('Dados'):c.tipo==='mapa'?T('Mapa'):c.tipo==='ambiente'?T('Ambiente'):T('Cuentas'))+'</span> '+esc(msNom(c))+'</button>'
    +'<button type="button" class="ib" data-ms="vis" data-id="'+esc(c.id)+'" aria-pressed="'+c.visible+'" aria-label="'+esc(T('Mostrar u ocultar'))+'" title="'+esc(T('Mostrar u ocultar'))+'">'+ic('eye')+'</button>'
    +'<button type="button" class="ib" data-ms="subir" data-id="'+esc(c.id)+'" aria-label="'+esc(T('Subir una capa'))+'" title="'+esc(T('Subir una capa'))+'">▲</button>'
    +'<button type="button" class="ib" data-ms="bajar" data-id="'+esc(c.id)+'" aria-label="'+esc(T('Bajar una capa'))+'" title="'+esc(T('Bajar una capa'))+'">▼</button></li>').join('');
  const c=msSelC();let p='';
  if(c){
    const n=(k,l,mn,mx,st)=>'<label class="f">'+esc(l)+'<input type="number" data-msf="'+k+'" data-t="n" min="'+mn+'" max="'+mx+'" step="'+(st||1)+'" value="'+Math.round(c[k]*10)/10+'"></label>';
    const sl=(k,l,opts)=>'<label class="f">'+esc(l)+'<select data-msf="'+k+'">'+opts.map(o=>'<option value="'+o[0]+'"'+(c[k]===o[0]?' selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select></label>';
    const ck=(k,l)=>'<label class="chk"><input type="checkbox" data-msf="'+k+'" data-t="b"'+(c[k]?' checked':'')+'> '+esc(l)+'</label>';
    p='<h3>'+esc(msNom(c))+'</h3><div class="ms-geo">'+n('x','X %',-50,150)+n('y','Y %',-50,150)+n('w',T('Ancho')+' %',1,200)+n('h',T('Alto')+' %',1,200)+'</div>'
     +'<label class="chk"><input type="checkbox" data-msg="prop"'+(MS.prop?' checked':'')+'> '+esc(T('Mantener la proporción al cambiar el tamaño (Mayús: libre)'))+'</label>'
     +'<label class="f">'+esc(T('Opacidad'))+'<input type="range" data-msf="op" data-t="n" min="0" max="1" step="0.05" value="'+c.op+'"></label>';
    if(c.tipo==='imagen')p+='<p class="hint">'+esc(c.nid&&cpGet(c.nid)?T('Imagen')+': '+cpName(cpGet(c.nid)):T('Zona vacía: elige una imagen de la lista de la izquierda.'))+'</p>'
      +sl('ajuste',T('Ajuste'),[['contener',T('Entera (sin recortar)')],['cubrir',T('Rellenar (recorta)')]])+ck('marco',T('Marco de fotografía'))
      +'<label class="f">'+esc(T('Pie de imagen'))+'<input type="text" data-msf="titulo" maxlength="200" value="'+esc(c.titulo)+'"></label>'
      +(c.nid?'<button type="button" class="btn sm ghost" data-ms="quitaimg">'+esc(T('Vaciar la zona'))+'</button>':'');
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
    if(c.tipo==='mapa')p+=msMapaInsp(c,n,sl,ck);
    if(c.tipo==='ambiente')p+='<p class="hint">'+esc(T('Un vídeo o una imagen animada en bucle sobre la escena y, aparte, un sonido. Ponlo a pantalla completa o solo en una zona, y guarda cada ambiente cuando lo tengas a tu gusto.'))+'</p>'
      +msAmbLibHTML(c)
      +'<h3>'+esc(T('Imagen o vídeo'))+'</h3>'
      +sl('visual',T('Origen'),[['',T('Ninguno')],['url',T('Enlace https (mp4, webm, gif, webp…)')]].concat(window.__AppShell&&window.__AppShell.audios?[['archivo',T('Mi carpeta de ambientes')]]:[]))
      +msVisualInsp(c)
      +(c.visual?sl('mezcla',T('Mezcla con la escena'),[['normal',T('Normal (respeta la transparencia del vídeo)')],['pantalla',T('Pantalla: aclara, para luces y brillos')]]):'')
      +'<h3>'+esc(T('Sonido'))+'</h3>'
      +ck('sonido',T('Con sonido de ambiente (opcional)'))
      +(c.sonido?'<label class="f">'+esc(T('Volumen'))+'<input type="range" data-msf="volumen" data-t="n" min="0" max="100" step="5" value="'+c.volumen+'"></label>'
        +sl('fuente',T('Origen del sonido'),[['url',T('Enlace: mp3 o radio en directo')]].concat(window.__AppShell&&window.__AppShell.audios?[['archivo',T('Mi carpeta de ambientes')]]:[]))
        +msAudioInsp(c)
        +'<div class="ms-acts"><button type="button" class="btn sm" data-ms="ambprueba" aria-pressed="'+!!MS.ambOn+'">'+esc(MS.ambOn?T('Parar la prueba'):T('Probar el sonido aquí'))+'</button></div>'
        +'<p class="hint">'+esc(T('Se silencia con el telón bajado.'))+'</p>':'')
      +'<div class="ms-acts"><a class="btn sm noi18n" href="https://tabletopaudio.com/" target="_blank" rel="noopener noreferrer">♪ Tabletop Audio</a>'
        +audCarga().slice(0,12).map(a=>'<a class="btn sm noi18n" href="'+esc(a.u)+'" target="_blank" rel="noopener noreferrer">♪ '+esc(a.n)+'</a>').join('')
        +'<button type="button" class="btn sm" data-act="audopen">'+esc(T('Mis enlaces de audio'))+'</button></div>'
      +'<p class="hint">'+esc(T('¿Prefieres grabaciones reales? Abre Tabletop Audio (ambientes pensados para rol, gratis) en el navegador y déjalo sonando por los altavoces. Desactiva aquí el sonido para que no se mezclen. No se puede incrustar en la mesa ni se silencia con el telón.'))+'</p>';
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
    p+='<div class="ms-acts"><button type="button" class="btn sm" data-ms="centrar">'+esc(T('Centrar'))+'</button><button type="button" class="btn sm" data-ms="llenar">'+esc(T('Pantalla completa'))+'</button>'
      +'<button type="button" class="btn sm" data-ms="dup">'+esc(T('Duplicar'))+'</button><button type="button" class="btn sm danger" data-ms="del">'+esc(T('Quitar de la escena'))+'</button></div>';
  }else p='<p class="hint">'+esc(MS.capas.length?T('Elige una capa para editarla.'):T('La escena está vacía. Añade una zona de imágenes, un texto o el orden de iniciativa desde la izquierda.'))+'</p>';
  $('#ms-insp').innerHTML='<h3>'+esc(T('Capas'))+'</h3><ol class="ms-capas">'+(L||'')+'</ol>'+p;
  msMarco();
  if(MS.ambOn&&!(c&&c.tipo==='ambiente'&&c.sonido))ambPrueba(false);
}
/* inspector del mapa de combate: calibración de la cuadrícula en centímetros y fichas */
const MS_PANT=[[53,'Monitor 24" · 53 cm'],[60,'Monitor 27" · 60 cm'],[71,'Monitor 32" · 71 cm'],[95,'Tele 43" · 95 cm'],[111,'Tele 50" · 111 cm'],[122,'Tele 55" · 122 cm'],[144,'Tele 65" · 144 cm'],[166,'Tele 75" · 166 cm']];
function msMapaInsp(c,n,sl,ck){
  const tp=MS_PANT.some(o=>o[0]===c.pantalla);
  let p='<p class="hint">'+esc(T('Calibra la cuadrícula: indica lo que mide la pantalla de ancho y lo que quieres que mida una casilla (2,5 cm = 1 pulgada, para poner miniaturas encima).'))+'</p>'
   +'<label class="f">'+esc(T('Pantalla'))+'<select data-ms="mpant">'+MS_PANT.map(o=>'<option value="'+o[0]+'"'+(o[0]===c.pantalla?' selected':'')+'>'+esc(o[1])+'</option>').join('')+'<option value="otra"'+(tp?'':' selected')+'>'+esc(T('Otra medida…'))+'</option></select></label>'
   +'<div class="ms-geo">'+n('pantalla',T('Ancho de la pantalla (cm)'),15,600)+n('celda',T('Casilla (cm)'),0.5,20,0.5)+'</div>'
   +ck('cuad',T('Mostrar la cuadrícula'))
   +'<div class="ms-geo"><label class="f">'+esc(T('Color de fondo'))+'<input type="color" data-msf="fondo" value="'+esc(c.fondo)+'"></label><label class="f">'+esc(T('Color de la cuadrícula'))+'<input type="color" data-msf="cuadColor" value="'+esc(c.cuadColor)+'"></label></div>'
   +n('cuadOp',T('Intensidad de la cuadrícula'),0.05,1,0.05)+'<div class="ms-geo">'+n('offx',T('Mover la cuadrícula ←→ (casilla)'),0,1,0.05)+n('offy',T('Mover la cuadrícula ↑↓ (casilla)'),0,1,0.05)+'</div>'
   +'<p class="hint">'+esc(c.nid&&cpGet(c.nid)?T('Mapa de fondo')+': '+cpName(cpGet(c.nid)):T('Sin imagen de mapa: solo el color de fondo y la cuadrícula.'))+'</p>'
   +'<div class="ms-acts"><button type="button" class="btn sm" data-ms="mapick" data-modo="fondo">'+esc(T('Elegir mapa de la galería'))+'</button>'+(c.nid?'<button type="button" class="btn sm ghost" data-ms="mapquita">'+esc(T('Quitar el mapa'))+'</button>':'')+'</div>'
   +(c.nid?sl('ajuste',T('Ajuste del mapa'),[['cubrir',T('Rellenar (recorta)')],['contener',T('Entero')]]):'')
   +'<h3>'+esc(T('Fichas'))+' ('+c.tokens.length+')</h3><div class="ms-acts"><button type="button" class="btn sm" data-ms="mtokcombate" title="'+esc(T('Pone una ficha por cada criatura del combate; las ocultas no se ven en la mesa'))+'">'+esc(T('Fichas del combate'))+'</button>'
   +'<button type="button" class="btn sm" data-ms="mapick" data-modo="token">'+esc(T('Ficha desde la galería'))+'</button><button type="button" class="btn sm" data-ms="mtokvacio">'+esc(T('Ficha en blanco'))+'</button></div>'
   +'<p class="hint">'+esc(T('Arrastra las fichas en la vista previa (con Mayús, sin ajustar a la casilla). Con el mapa elegido, las demás capas se eligen desde la lista.'))+'</p>';
  p+='<ul class="ms-toks">'+c.tokens.map(t=>{const k=t.cid&&getAny(t.cid),oc=k?!!k.oculto:t.oculto;
    return '<li><input type="text" data-mt="n" data-tid="'+esc(t.id)+'" maxlength="40" value="'+esc(k?k.name:t.n)+'"'+(k?' disabled':'')+' aria-label="'+esc(T('Nombre de la ficha'))+'">'
     +'<input type="number" data-mt="x" data-tid="'+esc(t.id)+'" step="1" value="'+t.x+'" aria-label="X"><input type="number" data-mt="y" data-tid="'+esc(t.id)+'" step="1" value="'+t.y+'" aria-label="Y">'
     +'<select data-mt="tam" data-tid="'+esc(t.id)+'" aria-label="'+esc(T('Tamaño'))+'">'+[['0.5',T('Mini (½ casilla)')],['1',T('1 casilla')],['2',T('2 casillas (Grande)')],['3',T('3 casillas (Enorme)')],['4',T('4 casillas (Gargantuesca)')]].map(o=>'<option value="'+o[0]+'"'+(+o[0]===t.tam?' selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select>'
     +(k?'<span class="ib" title="'+esc(T('Sigue al combate'))+'">'+(oc?ic('eyeoff'):ic('eye'))+'</span>':'<button type="button" class="ib" data-ms="mtokvis" data-tid="'+esc(t.id)+'" aria-pressed="'+!oc+'" title="'+esc(T('Mostrar u ocultar a los jugadores'))+'">'+(oc?ic('eyeoff'):ic('eye'))+'</button>')
     +'<button type="button" class="ib" data-ms="mtokdel" data-tid="'+esc(t.id)+'" aria-label="'+esc(T('Quitar la ficha'))+'" title="'+esc(T('Quitar la ficha'))+'">✕</button></li>';}).join('')+'</ul>';
  return p;
}
/* el marco de la vista previa sigue la proporción elegida; con un mapa elegido se pueden arrastrar sus fichas en la vista previa */
function msMarco(){
  const s=document.querySelector('.ms-stage');if(!s)return;
  s.style.aspectRatio={'21:9':'21/9','16:10':'16/10','4:3':'4/3'}[MS.aspecto]||'16/9';
  const c=msSelC();s.classList.toggle('mapasel',!!(c&&c.tipo==='mapa'));
}
/* prueba del sonido en la vista previa (nunca en la ventana de los jugadores) */
function ambPrueba(on){MS.ambOn=!!on;const f=$('#ms-prev');if(f&&f.contentWindow&&MS.listo)f.contentWindow.postMessage({tipo:'ambprueba',on:MS.ambOn},location.origin);}
window.addEventListener('hashchange',()=>{const en=location.hash==='#mesa-master/pantalla'||location.hash==='#mesa';if(MS.ambOn&&!en){ambPrueba(false);}if(!en)msWebParar();});   // la Pantalla del máster es una página del libro Mesa del máster (#mesa lleva a ella)
/* buscar sonidos en Freesound y Jamendo (con la clave del propio usuario, que guarda la app y no la página) */
const MS_WEB_N={freesound:'Freesound',jamendo:'Jamendo'},MS_WEB_PEDIR={freesound:'https://freesound.org/apiv2/apply/',jamendo:'https://devportal.jamendo.com/'};
async function msWebEstado(){
  const S=window.__AppShell&&window.__AppShell.sonidosWeb;if(!S)return;
  try{MS.web.claves=await S.estado()||{};}catch{MS.web.claves={};}
  const c=msSelC();if(c&&c.tipo==='ambiente'&&c.fuente==='url')msInsp();
}
function msWebInsp(){
  const S=window.__AppShell&&window.__AppShell.sonidosWeb;if(!S)return '';
  const W=MS.web,N=MS_WEB_N[W.prov];
  let h='<h3>'+esc(T('Buscar sonidos'))+'</h3><div class="ms-acts">'+Object.keys(MS_WEB_N).map(p=>'<button type="button" class="btn sm'+(W.prov===p?' primary':' ghost')+'" data-ms="webprov" data-p="'+p+'" aria-pressed="'+(W.prov===p)+'">'+MS_WEB_N[p]+'</button>').join('')+'</div>';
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
  const c=msSelC();if(c&&c.tipo==='ambiente')msInsp();
}
/* biblioteca de ambientes: cada uno guarda su vídeo o imagen, su sonido y su volumen (solo enlaces y nombres de archivo; nada de contenido) */
const AMB_KEY='mesa-ambientes-v1',AMB_CAMPOS=['visual','vurl','varchivo','mezcla','sonido','volumen','fuente','url','archivo','credito'];
function ambLibCarga(){try{const l=JSON.parse(Store.get(AMB_KEY)||'[]');MS.amb=(Array.isArray(l)?l:[]).filter(x=>x&&typeof x.id==='string'&&typeof x.n==='string').slice(0,100).map(x=>({id:x.id.slice(0,20),n:x.n.slice(0,60),...msNorm({tipo:'ambiente',...x})}));}catch{MS.amb=[];}}
function ambLibGuarda(){try{Store.set(AMB_KEY,JSON.stringify(MS.amb.map(a=>({id:a.id,n:a.n,...Object.fromEntries(AMB_CAMPOS.map(k=>[k,a[k]]))}))));}catch{toast(T('No se pudo guardar'));}}
function msAmbLibHTML(c){
  const L=MS.amb||[];
  return '<h3>'+esc(T('Ambientes guardados'))+'</h3>'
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
  msLoad();ambLibCarga();msBarra();msLibHTML();msOv();msInsp();msMarco();msWebEstado();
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
  if(MS.pick){const m=msSelC(),modo=MS.pick;MS.pick='';
    if(m&&m.tipo==='mapa'){if(modo==='token')msTokNuevos(m,[{nid:id,n:cpName(it).slice(0,40)}]);else{m.nid=id;msInsp();msCambio();}return;}}
  let c=msSelC();
  if(!c||c.tipo!=='imagen'){c=msAnade('imagen');if(!c)return;}
  c.nid=id;if(!c.titulo)c.titulo='';
  msOv();msInsp();msCambio();
}
export {msBarra,msBiblio,msCriatura,msTituloImg,msLibHTML,msBox,msPos,msOv,msSelecciona,msGeo,msInsp,MS_PANT,msMapaInsp,msMarco,ambPrueba,MS_WEB_N,MS_WEB_PEDIR,msWebEstado,msWebInsp,msWebParar,msWebBuscar,MS_RADIOS,msAudiosCarga,AMB_KEY,AMB_CAMPOS,ambLibCarga,ambLibGuarda,msAmbLibHTML,MS_EXT_AUD,msVisualInsp,msAudioInsp,msTokCampo,msTokNuevos,msRender,msAnade,msSubir,msPonerImagen};
