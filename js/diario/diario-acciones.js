import './diario-libro.js';
import {$,esc,uid} from '../nucleo/utilidades-iniciales.js';
import {compFind,objDatos} from '../compendio/bestiario.js';
import {fold} from '../compendio/conjuros-datos.js';
import {OBJ_KIND} from '../compendio/compendio.js';
import {VT_TIPOS} from '../compendio/compendio-libros.js';
import {grMovOn} from '../portada/portada-barra-y-vida.js';
import {libroTr,libroVtActiva} from '../libro/libro-transiciones.js';
import {libroPasa,libroPuedePasar,paginaTr} from '../libro/libro-hoja.js';
import {curView} from '../compendio/compendio-rutas.js';
import {Indice} from '../nucleo/paleta-comandos.js';
import {DIA_COLORES,DIA_GLIFOS,DIA_MAXB,DIA_MAXCAP,DIA_MAXIT,DIA_MAXMAR,DIA_MAXX,DIA_TIPOS,diaCP,diaEsDueno,diaHoy,diaIso,diaNum,diaSemilla,diaSesEntrada,diaSesNuevas,diaSesSincro} from './diario-datos.js';
import {GD,GD_CINTAS,GD_NOMBL,GD_NOTAS,gdAncho,gdAviso,gdAvisoNuevas,gdCierra,gdClavePg,gdD,gdE,gdEsSesion,gdEstanteHTML,gdFiltradas,gdFirma,gdFmHoy,gdFmTexto,gdFsum,gdGuarda,gdGuardaYa,gdM,gdOrdenadas,gdPagerHTML,gdPagina,gdPinta,gdPintaSolapas,gdPo,gdRepag,gdSello,gdSvg,gdT,gdTot,gdTrasPintar,gdUsos} from './diario-libro.js';
import {pjGet} from '../personajes/personajes.js';
import {GR_PASA_ESPERA} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {scPub} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
function gdEstanteMide(der){
  const fila=der&&der.querySelector('.gd-fila-libros'),fl=fila&&der.querySelector('.gd-flujo');if(!fila)return;
  fila.style.height='';const nat=fila.getBoundingClientRect().height;
  if(gdAncho()&&fl){fila.style.height='150px';gdPagina(der,'der');   // con el mínimo, ¿cabe en la primera página? entonces crece hasta su pie
    const colh=parseFloat(fl.style.getPropertyValue('--gd-colh'))||0,colw=parseFloat(fl.style.getPropertyValue('--gd-colw'))||0,r=fl.getBoundingClientRect(),t=fila.getBoundingClientRect();
    const quedan=Math.floor(r.top+(parseFloat(getComputedStyle(fl).paddingTop)||0)+colh-t.top-30);   // 30: la tabla del estante y su margen
    fila.style.height=colh&&t.left<r.left+colw&&quedan>=150?Math.min(nat,quedan)+'px':'';gdPagina(der,'der');}
  const lomo=fila.querySelector('.gd-t-lomo');if(!lomo)return;
  lomo.querySelectorAll('.gd-t-mas').forEach(x=>x.remove());
  const ps=[...lomo.querySelectorAll('.gd-t-peg')];ps.forEach(p=>p.style.display='');
  const tope=()=>lomo.getBoundingClientRect().bottom-(parseFloat(getComputedStyle(lomo).paddingBottom)||0)+.5,fuera=x=>x&&x.getBoundingClientRect().bottom>tope();
  let vis=ps.length,mas=null;
  while(vis>0&&(fuera(ps[vis-1])||fuera(mas))){ps[--vis].style.display='none';if(!mas){mas=document.createElement('span');mas.className='gd-t-peg gd-t-mas';lomo.append(mas);}mas.textContent='+'+(ps.length-vis);}
}
/* las marcas (cinta Marcas): lista a la izquierda, crear o editar a la derecha */
function gdEditorMarca(id,m){
  const s=esc(id);
  return '<div class="gd-editor-marca">'
    +'<div class="gd-campo"><label for="gd-mn-'+s+'">Nombre <small>(máx. 20)</small></label><input type="text" id="gd-mn-'+s+'" data-gdcampo="m-n" data-id="'+s+'" maxlength="20" value="'+esc(m.n)+'" autocomplete="off"><p class="gd-error" id="gd-merr-'+s+'" aria-live="polite">'+esc(GD.errM)+'</p></div>'
    +'<fieldset class="gd-campo"><legend>Color</legend><div class="gd-paleta">'+Object.entries(DIA_COLORES).map(([k,[n,c]])=>'<label class="gd-sw" title="'+n+'"><input type="radio" name="gd-mc-'+s+'" value="'+k+'" data-gdcampo="m-c" data-id="'+s+'" id="gd-mc-'+s+'-'+k+'"'+(m.c===k?' checked':'')+'><span style="--gd-c:'+c+'"></span><span class="sr-only">'+n+'</span></label>').join('')+'</div><p class="gd-leyenda">Color: '+esc(DIA_COLORES[m.c]?DIA_COLORES[m.c][0]:'')+'</p></fieldset>'
    +'<fieldset class="gd-campo"><legend>Glifo</legend><div class="gd-glifos">'+Object.entries(DIA_GLIFOS).map(([k,[n]])=>'<label class="gd-gl" title="'+n+'"><input type="radio" name="gd-mg-'+s+'" value="'+k+'" data-gdcampo="m-g" data-id="'+s+'" id="gd-mg-'+s+'-'+k+'"'+(m.g===k?' checked':'')+'><span>'+gdSvg('g-'+k)+'</span><span class="sr-only">'+n+'</span></label>').join('')+'</div><p class="gd-leyenda">Glifo: '+esc(DIA_GLIFOS[m.g]?DIA_GLIFOS[m.g][0]:'')+' · Así queda: <span id="gd-prev-'+s+'">'+gdSello({n:m.n||'Sin nombre',c:m.c,g:m.g})+'</span></p></fieldset>'
    +'<div class="gd-filaacc">'+(id==='nueva'?'<button type="button" class="gd-btn gd-vino" data-gd="mCrea" id="gd-mcrea">Crear marca</button><button type="button" class="gd-btn gd-fino" data-gd="mCancela" id="gd-mcancela">Cancelar</button>':'<button type="button" class="gd-btn" data-gd="mHecho" id="gd-mhecho-'+s+'">Hecho</button>')+'</div></div>';
}
function gdMarcasHTML(){
  const d=gdD(),n=d.mar.length;
  return '<div class="gd-flujo"><p class="gd-rotulo">Marcas · etiquetas propias</p><h2 class="gd-titulo" id="gd-titizq" tabindex="-1">Tus marcas</h2>'
    +'<p class="gd-sub">Salen como cintas en el borde del libro (pulsa una para filtrar el índice; se combinan) y en cada entrada. Llevas '+n+' de '+DIA_MAXMAR+'.</p>'
    +'<div class="gd-filaacc gd-mnueva-f"><button type="button" class="gd-btn gd-vino" data-gd="mNueva" id="gd-mnueva"'+(n>=DIA_MAXMAR?' aria-disabled="true"':'')+' aria-expanded="'+(GD.editM==='nueva')+'">'+gdSvg('i-mas')+'Nueva marca</button></div>'
    +(n>=DIA_MAXMAR?'<p class="gd-meta">Has llegado al máximo de '+DIA_MAXMAR+' marcas por diario: borra una para crear otra.</p>':'')
    +'<ul class="gd-lmarcas">'+(d.mar.map((m,i)=>{const u=gdUsos(m.id),id=esc(m.id);
      return '<li class="gd-fmarca"><div class="gd-fmfila">'+gdSello(m)+'<span class="gd-cnt">'+u+' '+(u===1?'entrada':'entradas')+'</span><span class="gd-acc">'
        +'<button type="button" class="gd-ibtn" data-gd="mSube" data-id="'+id+'" id="gd-ms-'+id+'" aria-label="Subir la marca '+esc(m.n)+'"'+(i===0?' aria-disabled="true"':'')+'>'+gdSvg('i-arriba')+'</button>'
        +'<button type="button" class="gd-ibtn" data-gd="mBaja" data-id="'+id+'" id="gd-mb-'+id+'" aria-label="Bajar la marca '+esc(m.n)+'"'+(i===n-1?' aria-disabled="true"':'')+'>'+gdSvg('i-abajo')+'</button>'
        +'<button type="button" class="gd-btn gd-mini gd-fino" data-gd="mEdita" data-id="'+id+'" id="gd-me-'+id+'" aria-expanded="'+(GD.editM===m.id)+'">Editar<span class="sr-only"> '+esc(m.n)+'</span></button>'
        +'<button type="button" class="gd-ibtn" data-gd="mBorra" data-id="'+id+'" id="gd-md-'+id+'" aria-label="Borrar la marca '+esc(m.n)+'">'+gdSvg('i-papelera')+'</button></span></div>'
        +(GD.confM===m.id?'<div class="gd-conf" role="group" aria-labelledby="gd-cm-'+id+'"><p id="gd-cm-'+id+'">'+(u?'La marca «'+esc(m.n)+'» está en '+u+' '+(u===1?'entrada':'entradas')+'. Si la borras, se quitará de '+(u===1?'ella':'todas')+'; las entradas no se borran.':'¿Borrar la marca «'+esc(m.n)+'»? Ninguna entrada la usa.')+'</p><div class="gd-filaacc"><button type="button" class="gd-btn gd-sello-b gd-mini" data-gd="mBorraSi" data-id="'+id+'" id="gd-mbs-'+id+'">Borrar la marca</button><button type="button" class="gd-btn gd-fino gd-mini" data-gd="mBorraNo" data-id="'+id+'" id="gd-mbn-'+id+'">Cancelar</button></div></div>':'')+'</li>';}).join('')||'<li class="gd-vacio">No tienes marcas. Crea la primera.</li>')+'</ul></div>'+gdPagerHTML('izq');
}
function gdMarcaDerHTML(){
  const m=GD.editM&&GD.editM!=='nueva'?gdM(GD.editM):null,s=pjGet(GD.id),f=s?s.f:null;
  let h;   // sin editar, la página es la estantería (el botón «Nueva marca» está en la lista); editando, el editor y debajo cómo queda
  if(GD.editM==='nueva'&&GD.borrador)h='<p class="gd-rotulo">Marcas</p><h2 class="gd-titulo">Nueva marca</h2>'+gdEditorMarca('nueva',GD.borrador)+gdEstanteHTML(f,true);
  else if(m)h='<p class="gd-rotulo">Marcas</p><h2 class="gd-titulo">Editar «'+esc(m.n)+'»</h2>'+gdEditorMarca(m.id,m)+gdEstanteHTML(f,true);
  else h='<p class="gd-rotulo">Marcas</p>'+gdEstanteHTML(f)+'<p class="gd-sub">Cada marca tiene nombre, color y glifo. Pulsa «Editar» en una de la lista para cambiarla, o «Nueva marca» para crear otra.</p>';
  {const d=gdD(),du=diaEsDueno(f),nd=d.desc.length;   // D3: ajustes del diario (como en el prototipo)
    h+='<h3 class="gd-sec" id="gd-ajustes-t">Ajustes del diario</h3><label class="gd-interruptor" for="gd-auto"><input type="checkbox" role="switch" id="gd-auto" data-gdcampo="auto" aria-describedby="gd-auto-d"'+(d.auto?' checked':'')+(du?'':' disabled')+'><span class="gd-pista" aria-hidden="true"></span><span>Crear entradas de sesión automáticamente</span></label>'
      +'<p class="gd-meta" id="gd-auto-d">'+(!f||f.origen!=='campana'?'Las entradas de sesión solo llegan a los personajes de una campaña.':!du?'Solo lo cambia quien lleva el personaje: el diario de un jugador no recibe entradas desde aquí.'
        :(d.auto?'Cuando el máster publique el resumen de una sesión, el diario creará solo una entrada de tipo Sesión con él.':'Cuando el máster publique un resumen, verás un aviso en el índice para añadirlo cuando quieras.')+' Lo que tú escribes nunca se pisa.')+'</p>'
      +(du&&nd?'<div class="gd-filaacc"><button type="button" class="gd-btn gd-fino gd-mini" data-gd="sesRestaura" id="gd-sesrest">Volver a avisar de '+nd+' '+(nd===1?'sesión descartada':'sesiones descartadas')+'</button></div>':'');}
  h+='<h3 class="gd-sec">Herramientas del libro</h3><p class="gd-sub">«Rellenar desde la hoja» copia en la entrada «Quién es…» lo que falte del trasfondo, el aspecto, la personalidad y la historia de la hoja, sin tocar lo que ya hayas escrito.</p><div class="gd-filaacc"><button type="button" class="gd-btn gd-fino" data-gd="rellenar" id="gd-rell-m">Rellenar desde la hoja</button></div>';
  return '<div class="gd-flujo">'+h+'</div>'+gdPagerHTML('der');
}
/* acciones */
function gdClaveFoco(el){
  if(!el||el===document.body)return '';
  if(el.id)return '#'+CSS.escape(el.id);
  const a=['data-gd','data-gdcampo','data-id','data-b','data-i','data-k','data-l','data-d'].filter(x=>el.hasAttribute(x)).map(x=>'['+x+'="'+CSS.escape(el.getAttribute(x))+'"]').join('');
  if(!a)return '';
  return '#view-diario '+(el.closest('[data-gdsolapas]')?'[data-gdsolapas] ':el.closest('.gd-chips')?'.gd-chips ':'')+el.tagName.toLowerCase()+a;
}
function gdEnfoca(k){
  if(!k)return;let n=null;try{n=document.querySelector(k);}catch{return;}
  if(!n||n.closest('[hidden]')||!n.getClientRects().length)return;
  try{n.focus({preventScroll:true});if((n.tagName==='TEXTAREA'||/^(text|search)$/.test(n.type))&&n.setSelectionRange&&document.activeElement===n){const l=n.value.length;n.setSelectionRange(l,l);}}catch{}
}
function gdRefresca(foco){const v=$('#view-diario'),a=document.activeElement,k=foco||(v&&v.contains(a)?gdClaveFoco(a):'');gdPinta();gdEnfoca(k);}
/* giro de página. Desde 900 px (libroPuedePasar), la hoja de dos caras de libroPasa: en el diario cambian siempre las dos páginas (izqCambia),
   gira la derecha (#gd-der) sobre el lomo y las cintas y las solapas, fuera de las páginas, no giran (se ponen al día debajo). Si no (menos de
   900 px, pantalla completa…), la View Transition de siempre (tipo «gd-pasa»), solo con efectos y sin «menos movimiento»; si no, en el acto */
function gdNav(cambio,dir,foco){
  let hecho=false;
  const hacer=()=>{if(hecho)return;hecho=true;if(cambio)cambio();gdPinta();};
  if(paginaTr||libroPuedePasar()){
    libroPasa({dir:dir||'forward',cambio:()=>{hacer();gdEnfoca(foco);},raiz:()=>$('#view-diario .gd-libro'),der:()=>$('#gd-der'),izq:()=>$('#gd-izq'),izqCambia:true});
    return;}
  if(VT_TIPOS&&grMovOn()&&document.visibilityState!=='hidden'&&!libroTr&&!libroVtActiva()){
    try{const vt=document.startViewTransition({update:hacer,types:[dir||'forward','gd-pasa']});for(const p of [vt.ready,vt.finished])p.catch(()=>{});vt.updateCallbackDone.catch(()=>{}).then(()=>gdEnfoca(foco));
      setTimeout(()=>{if(hecho)return;hacer();gdEnfoca(foco);try{vt.skipTransition();}catch{}},GR_PASA_ESPERA);   // si la transición no llega a empezar, el cambio se hace igual
      return;}catch{}}
  hacer();gdEnfoca(foco);
}
const gdMueve=(arr,i,d)=>{const j=i+d;if(i<0||j<0||j>=arr.length)return false;[arr[i],arr[j]]=[arr[j],arr[i]];return true;};
function gdBlMueve(el,dd){
  if(el.getAttribute('aria-disabled')==='true')return;const e=gdE(GD.sel);if(!e)return;const id=el.dataset.b,i=e.b.findIndex(b=>b.id===id);
  if(gdMueve(e.b,i,dd)){gdGuarda();const j=i+dd;gdRefresca(dd<0?(j===0?'#gd-bb-'+CSS.escape(id):'#gd-bs-'+CSS.escape(id)):(j===e.b.length-1?'#gd-bs-'+CSS.escape(id):'#gd-bb-'+CSS.escape(id)));}
}
function gdMMueve(el,dd){
  if(el.getAttribute('aria-disabled')==='true')return;const d=gdD(),id=el.dataset.id,i=d.mar.findIndex(m=>m.id===id);
  if(gdMueve(d.mar,i,dd)){gdGuarda();const j=i+dd;gdRefresca(dd<0?(j===0?'#gd-mb-'+CSS.escape(id):'#gd-ms-'+CSS.escape(id)):(j===d.mar.length-1?'#gd-ms-'+CSS.escape(id):'#gd-mb-'+CSS.escape(id)));}
}
function gdNueva(tp){
  const d=gdD(),s=pjGet(GD.id);if(!DIA_TIPOS[tp])return;
  if(d.cap.length>=DIA_MAXCAP){GD.menu='';gdRefresca('#gd-nueva');gdAviso('El diario ya tiene '+DIA_MAXCAP+' entradas, el máximo. Borra alguna para escribir otra.');return;}
  const ult=gdOrdenadas().find(e=>e.fm),nb=()=>'b'+uid(),nSes=d.cap.filter(e=>e.tp==='sesion').length+1,nom=((s&&s.f.nombre)||'').trim().split(/\s+/)[0]||'tu personaje';
  const b={sesion:[{id:nb(),tipo:'texto',et:GD_NOTAS,x:''}],nota:[{id:nb(),tipo:'texto',x:''}],lista:[{id:nb(),tipo:'lista',t:'',it:[]}],compras:[{id:nb(),tipo:'compras',t:'',it:[]}],personaje:[{id:nb(),tipo:'texto',x:''}]}[tp];
  const t={sesion:'Sesión '+nSes,nota:'Nota sin título',lista:'Lista de tareas',compras:'Compras',personaje:'Sobre '+nom}[tp];
  const tg=tp==='compras'&&gdM('m-com')?['m-com']:tp==='lista'&&gdM('m-pen')?['m-pen']:[];
  const e={id:uid(),t,f:diaHoy(),fm:ult?{...ult.fm}:gdFmHoy(),tp,tg,b,ses:null,k:''};
  GD.q='';GD.filtros=[];GD.menu='';GD.pg['i:izq']=0;   // D5: borrador; entra en el diario al cambiar algo (gdBorrPersiste)
  gdNav(()=>{GD.vista='diario';GD.modo='entrada';GD.sel=e.id;GD.lado='izq';GD.borr={fid:GD.id,e,ini:gdFirma(e)};},'forward','#gd-et');
  gdAviso('Nueva entrada: '+DIA_TIPOS[tp].n+'. Se guardará en cuanto escribas algo.');
}
function gdRellenar(){
  const s=pjGet(GD.id);if(!s)return;
  const n=diaSemilla(s.real||s.f),e=gdD().cap.find(x=>x.k==='hoja');
  if(n&&e)gdNav(()=>{GD.vista='diario';GD.modo='entrada';GD.sel=e.id;GD.lado='izq';GD.menu='';},'forward','#gd-et');else gdRefresca();
  gdAviso(n?'Añadidas '+n+' '+(n===1?'sección':'secciones')+' de la hoja en «'+e.t+'». Lo que ya habías escrito no se ha tocado.':'Ya estaba todo lo de la hoja: no se ha tocado nada.');
}
function gdMarcaNombre(el){
  const id=el.dataset.id,er=document.getElementById('gd-merr-'+id),pv=document.getElementById('gd-prev-'+id);
  if(id==='nueva'){if(!GD.borrador)return;GD.borrador.n=el.value;GD.errM='';if(er)er.textContent='';if(pv)pv.innerHTML=gdSello({n:el.value.trim()||'Sin nombre',c:GD.borrador.c,g:GD.borrador.g});return;}
  const d=gdD(),m=gdM(id),n=el.value.trim();if(!m)return;
  if(!n){if(er)er.textContent='El nombre no puede quedar vacío: se mantiene «'+m.n+'».';return;}
  if(d.mar.some(x=>x!==m&&fold(x.n)===fold(n))){if(er)er.textContent='Ya tienes otra marca con ese nombre.';return;}
  if(er)er.textContent='';m.n=n.slice(0,20);gdGuarda();gdPintaSolapas();if(pv)pv.innerHTML=gdSello(m);
  const izq=$('#gd-izq .gd-int');if(izq){izq.innerHTML=gdMarcasHTML();gdPagina($('#gd-izq'),'izq');}
  const es=$('#gd-der .gd-estante');if(es){const s=pjGet(GD.id),t=document.createElement('div');t.innerHTML=gdEstanteHTML(s?s.f:null);const nu=t.querySelector('.gd-estante');if(nu){es.replaceWith(nu);gdEstanteMide($('#gd-der'));}}   // el lomo de la estantería, al día
}
/* D7: el «Artículo…» de Compras busca en el compendio (combobox con listbox en popover, para que la paginación en columnas no lo recorte).
   Usa el índice de la paleta Ctrl+K (Indice.busca: nombre primero, mismas fuentes activas y lo que el jugador no ve fuera: los objetos
   mágicos), solo objetos, 8 como mucho. Elegir rellena el nombre y el precio pasado a po (editable) y deja preparado el ref; el texto libre
   sigue valiendo y nada se aplica solo */
const gdPoDe=v=>{const ms=[...String(v||'').matchAll(/(\d{1,3}(?:[ .  ]\d{3})+|\d+(?:[.,]\d+)?)\s*(ppt|pc|pp|pe|po)\b/gi)];if(ms.length!==1)return null;   // «truco, 30 po; nivel 1, 50 po»: sin precio
  const n=parseFloat(ms[0][1].replace(/[ .  ](?=\d{3}(?!\d))/g,'').replace(',','.')),k={pc:.01,pp:.1,pe:.5,po:1,ppt:10}[ms[0][2].toLowerCase()];
  return Number.isFinite(n)?Math.round(n*k*100)/100:null;};
function gdSugBusca(q){
  if(fold(q).replace(/\s+/g,'').length<2)return [];
  let r=[];try{r=Indice.busca(q,400).res.filter(e=>e.ty==='objetos');}catch{}
  return r.slice(0,8).map(e=>{const x=compFind('objetos',e.n)||{},v=x.d!=null||x.precio!=null?objDatos(x).valor:'';return {k:'objetos:'+e.n,n:e.n,cat:x.t||OBJ_KIND[x.k]||'',valor:v||'',po:gdPoDe(v)};});
}
let gdSugT=0;
function gdSugPinta(inp){
  const id=inp.dataset.b,ul=document.getElementById('gd-sug-'+id);if(!ul)return;
  const s=GD.sug&&GD.sug.b===id?GD.sug:null,l=s?s.l:[];
  ul.innerHTML=l.map((o,i)=>'<li role="option" class="gd-sugo" id="gd-sug-'+id+'-'+i+'" aria-selected="'+(s.act===i)+'" data-gd="sugElige" data-b="'+id+'" data-i="'+i+'"><span class="gd-sugv">'+esc(o.valor||'sin precio')+'</span><span class="gd-sugn">'+esc(o.n)+'</span>'+(o.cat?'<small class="gd-sugc">'+esc(o.cat)+'</small>':'')+'</li>').join('');
  inp.setAttribute('aria-expanded',String(!!l.length));
  if(s&&s.act>=0)inp.setAttribute('aria-activedescendant','gd-sug-'+id+'-'+s.act);else inp.removeAttribute('aria-activedescendant');
  if(!l.length){try{ul.hidePopover();}catch{}return;}
  try{if(!ul.matches(':popover-open'))ul.showPopover();}catch{}
  // bajo la fila de añadir (no la tapa); si abajo no cabe y arriba hay más sitio, encima. Nunca fuera de la ventana
  const fila=inp.closest('.gd-addcompra')||inp,rf=fila.getBoundingClientRect(),ri=inp.getBoundingClientRect(),w=Math.min(Math.max(ri.width,300),innerWidth-16);
  ul.style.width=w+'px';ul.style.left=Math.max(8,Math.min(ri.left,innerWidth-w-8))+'px';ul.style.maxHeight='';
  const h=ul.offsetHeight,abajo=innerHeight-rf.bottom-12,arriba=ri.top-12,sube=h>abajo&&arriba>abajo;
  ul.style.maxHeight=Math.max(96,sube?arriba:abajo)+'px';
  ul.style.top=(sube?Math.max(8,ri.top-4-Math.min(h,arriba)):rf.bottom+4)+'px';
  const a=s.act>=0&&document.getElementById('gd-sug-'+id+'-'+s.act);if(a)a.scrollIntoView({block:'nearest'});
}
function gdSugCierra(inp){if(GD.sug&&GD.sug.b===inp.dataset.b)GD.sug=null;gdSugPinta(inp);}
function gdSugPide(inp){
  {const id=inp.dataset.b,sr=GD.sugRef&&GD.sugRef[id],pp=document.getElementById('gd-addp-'+id);   // se cambió el nombre elegido: fuera el precio que se puso solo (si nadie lo tocó)
    if(sr&&inp.value!==sr.n){if(pp&&pp.value===(sr.po==null?'':String(sr.po)))pp.value='';delete GD.sugRef[id];}}
  clearTimeout(gdSugT);gdSugT=setTimeout(()=>{if(!inp.isConnected)return;GD.sug={b:inp.dataset.b,l:gdSugBusca(inp.value),act:-1};gdSugPinta(inp);},120);}
function gdSugElige(inp,i){
  const id=inp.dataset.b,o=GD.sug&&GD.sug.b===id&&GD.sug.l[i];if(!o)return;
  inp.value=o.n;const pp=document.getElementById('gd-addp-'+id);if(pp)pp.value=o.po==null?'':String(o.po);
  (GD.sugRef=GD.sugRef||{})[id]={n:o.n,k:o.k,po:o.po};gdSugCierra(inp);inp.focus();
  gdAviso('Elegido del compendio: '+o.n+(o.po==null?', sin precio.':', '+gdPo(o.po)+' cada uno.')+' Puedes cambiar la cantidad y el precio antes de añadirlo.');
}
function gdSugTecla(ev){
  const inp=ev.target;if(!inp.dataset||inp.dataset.gdsug==null||!inp.closest('#view-diario'))return false;
  const s=GD.sug&&GD.sug.b===inp.dataset.b?GD.sug:null,abierta=!!(s&&s.l.length);
  if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){ev.preventDefault();
    if(!abierta){clearTimeout(gdSugT);GD.sug={b:inp.dataset.b,l:gdSugBusca(inp.value),act:0};gdSugPinta(inp);return true;}
    const n=s.l.length;s.act=ev.key==='ArrowDown'?(s.act+1)%n:(s.act<=0?n-1:s.act-1);gdSugPinta(inp);return true;}
  if(ev.key==='Enter'&&abierta&&s.act>=0){ev.preventDefault();gdSugElige(inp,s.act);return true;}
  if(ev.key==='Escape'&&abierta){ev.preventDefault();gdSugCierra(inp);return true;}   // cierra la lista, no el libro
  return false;
}
document.addEventListener('focusout',ev=>{const inp=ev.target;if(inp.dataset&&inp.dataset.gdsug!=null&&inp.closest('#view-diario'))setTimeout(()=>{if(document.activeElement!==inp&&inp.isConnected)gdSugCierra(inp);},0);});
document.addEventListener('mousedown',ev=>{if(ev.target.closest&&ev.target.closest('#view-diario .gd-sug'))ev.preventDefault();});   // elegir con el ratón no quita el foco del campo
const gdLimite=n=>'Ya tienes '+n+' marcas, el máximo por diario. Borra una para crear otra.';
const GD_ACC={
  cerrar:()=>gdCierra(),
  cinta(el){const k=el.dataset.k;if(k===GD.vista){if(k==='diario'&&GD.modo==='entrada')GD_ACC.indice();return;}const o=GD_CINTAS.map(c=>c[0]);gdNav(()=>{GD.vista=k;GD.menu='';GD.confM='';if(k==='diario'){GD.modo='indice';GD.lado='izq';}},o.indexOf(k)>o.indexOf(GD.vista)?'forward':'backward','#gd-tc-'+k);},
  abre(el){const id=el.dataset.id;if(!gdE(id))return;if(GD.nueva===id)GD.nueva='';gdNav(()=>{GD.vista='diario';GD.modo='entrada';GD.sel=id;GD.lado='izq';GD.menu='';GD.confE=GD.confB='';},'forward',gdAncho()?'#gd-et':gdEsSesion(gdE(id))?'#gd-volver3':'#gd-volver');},
  indice(){const id=GD.sel;gdNav(()=>{GD.modo='indice';GD.lado='izq';GD.menu='';GD.confE=GD.confB='';},'backward',id?(gdD().cap.some(e=>e.id===id)?'#gd-fe-'+CSS.escape(id):'#gd-nueva'):'#gd-titizq');},   // D5: un borrador descartado no está en el índice
  lado(el){const l=el.dataset.l;if(l===GD.lado)return;gdNav(()=>{GD.lado=l;GD.menu='';},l==='der'?'forward':'backward',l==='der'?'#gd-ant':'#gd-sig');},
  pag(el){if(el.getAttribute('aria-disabled')==='true')return;const l=el.dataset.l,k=gdClavePg(l);GD.pg[k]=(GD.pg[k]||0)+(+el.dataset.d||0);gdPagina($(l==='der'?'#gd-der':'#gd-izq'),l);},
  filtra(el){
    const id=el.dataset.id,m=gdM(id);if(!m)return;const on=GD.filtros.includes(id),k=gdClaveFoco(el);
    const cambio=()=>{GD.filtros=on?GD.filtros.filter(x=>x!==id):[...GD.filtros,id];GD.pg['i:izq']=0;GD.vista='diario';GD.modo='indice';GD.lado='izq';GD.menu='';};
    if(GD.vista!=='diario'||GD.modo!=='indice')gdNav(cambio,'backward',k);else{cambio();gdRefresca(k);}
    const n=gdFiltradas().length;gdAviso((on?'Quitado el filtro':'Filtrando por')+' «'+m.n+'»: '+n+' '+(n===1?'entrada':'entradas')+'.');
  },
  quitaFiltros(){GD.filtros=[];GD.q='';GD.pg['i:izq']=0;gdRefresca('#gd-q');gdAviso('Filtros quitados: se ven todas las entradas.');},
  menu(el){
    if(el.getAttribute('aria-disabled')==='true'){if(el.dataset.k==='bloque')gdAviso('Esta entrada ya tiene '+DIA_MAXB+' bloques, el máximo.');return;}
    const k=el.dataset.k;GD.menu=GD.menu===k?'':k;gdRefresca('#'+el.id);if(GD.menu){const p=$('#view-diario .gd-menu .gd-mi');if(p)p.focus({preventScroll:true});}
  },
  nueva:el=>gdNueva(el.dataset.k),
  tg(el){const e=gdE(GD.sel),id=el.dataset.id;if(!e)return;e.tg=e.tg.includes(id)?e.tg.filter(x=>x!==id):[...e.tg,id];gdGuarda();gdRefresca('#'+el.id);},
  tgQuita(el){const e=gdE(GD.sel),m=gdM(el.dataset.id);if(!e)return;e.tg=e.tg.filter(x=>x!==el.dataset.id);gdGuarda();gdRefresca('#gd-marca-e');gdAviso('Marca «'+(m?m.n:'')+'» quitada de la entrada.');},
  irMarcas(){
    if(gdD().mar.length>=DIA_MAXMAR){gdNav(()=>{GD.vista='marcas';GD.menu='';GD.editM='';},'forward','#gd-tc-marcas');gdAviso(gdLimite(DIA_MAXMAR));return;}
    gdNav(()=>{GD.vista='marcas';GD.menu='';GD.editM='nueva';GD.borrador={n:'',c:'vino',g:'estrella'};GD.errM='';},'forward','#gd-mn-nueva');
  },
  fmPon(){const e=gdE(GD.sel);if(!e)return;const u=gdOrdenadas().find(x=>x.fm&&x.id!==e.id);e.fm=u?{...u.fm}:(gdFmHoy()||{d:1,m:1,a:1492});gdGuarda();gdRefresca(typeof e.fm.m==='string'?'#gd-fmm':'#gd-fmd');},
  fmQuita(){const e=gdE(GD.sel);if(!e)return;e.fm=null;gdGuarda();gdRefresca('#gd-fmpon');},
  blSube:el=>gdBlMueve(el,-1),blBaja:el=>gdBlMueve(el,1),
  blBorra(el){
    const e=gdE(GD.sel),b=e&&e.b.find(x=>x.id===el.dataset.b);if(!b)return;
    const vacio=(b.tipo==='texto'&&!b.x.trim())||((b.tipo==='lista'||b.tipo==='compras')&&!b.it.length&&!(b.t||'').trim());
    if(vacio){e.b=e.b.filter(x=>x!==b);gdGuarda();gdRefresca('#gd-addb');gdAviso('Bloque quitado.');return;}
    GD.confB=b.id;gdRefresca('#gd-bno-'+CSS.escape(b.id));
  },
  blBorraSi(el){const e=gdE(GD.sel);if(!e)return;e.b=e.b.filter(x=>x.id!==el.dataset.b);GD.confB='';gdGuarda();gdRefresca('#gd-addb');gdAviso('Bloque quitado.');},
  blBorraNo(el){GD.confB='';gdRefresca('#gd-bd-'+CSS.escape(el.dataset.b));},
  addBloque(el){
    const e=gdE(GD.sel),k=el.dataset.k;if(!e||!GD_NOMBL[k]||k==='dm')return;
    if(e.b.length>=DIA_MAXB){GD.menu='';gdRefresca('#gd-addb');gdAviso('Esta entrada ya tiene '+DIA_MAXB+' bloques, el máximo.');return;}
    const b=k==='texto'?{id:'b'+uid(),tipo:'texto',x:''}:{id:'b'+uid(),tipo:k,t:'',it:[]};e.b.push(b);GD.menu='';gdGuarda();
    gdRefresca(k==='texto'?'#gd-bx-'+b.id:'#gd-add-'+b.id);gdAviso('Bloque añadido: '+GD_NOMBL[k]+'.');
  },
  itAdd(el){
    const id=el.dataset.b,e=gdE(GD.sel),b=e&&e.b.find(x=>x.id===id),inp=document.getElementById('gd-add-'+id);if(!b||!inp)return;
    const x=inp.value.trim().slice(0,200);if(!x){inp.focus();return;}
    if(b.it.length>=DIA_MAXIT){gdAviso('Esta lista ya tiene '+DIA_MAXIT+' elementos, el máximo.');return;}
    b.it.push({id:'i'+uid(),x,ok:false});gdGuarda();gdRefresca('#gd-add-'+CSS.escape(id));gdAviso('Añadido: '+x+'.');
  },
  itBorra(el){
    const e=gdE(GD.sel),b=e&&e.b.find(x=>x.id===el.dataset.b);if(!b)return;const i=b.it.findIndex(x=>x.id===el.dataset.i);if(i<0)return;
    const sig=b.it[i+1]||b.it[i-1];b.it.splice(i,1);gdGuarda();gdRefresca(sig?'#gd-id-'+CSS.escape(b.id)+'-'+CSS.escape(sig.id):'#gd-add-'+CSS.escape(b.id));gdAviso('Elemento borrado.');
  },
  cpAdd(el){
    const id=el.dataset.b,e=gdE(GD.sel),b=e&&e.b.find(x=>x.id===id),inp=document.getElementById('gd-add-'+id);if(!b||!inp)return;
    const x=inp.value.trim().slice(0,120);if(!x){inp.focus();return;}
    if(b.it.length>=DIA_MAXIT){gdAviso('Esta lista ya tiene '+DIA_MAXIT+' artículos, el máximo.');return;}
    const q=diaNum((document.getElementById('gd-addq-'+id)||{}).value,99999)||1,p=diaNum((document.getElementById('gd-addp-'+id)||{}).value,10000000);
    const sr=GD.sugRef&&GD.sugRef[id],ref=sr&&sr.n===x?sr.k:'';if(GD.sugRef)delete GD.sugRef[id];GD.sug=null;   // D7: elegido del compendio (y no cambiado después)
    b.it.push({id:'i'+uid(),x,q,p,ok:false,...(ref?{ref}:{})});gdGuarda();gdRefresca('#gd-add-'+CSS.escape(id));gdAviso('Añadido a la compra: '+x+', '+q+' × '+gdPo(p)+'.');
  },
  cpBorra:el=>GD_ACC.itBorra(el),
  sugElige(el){const inp=document.getElementById('gd-add-'+el.dataset.b);if(inp)gdSugElige(inp,+el.dataset.i);},
  eBorra(){GD.confE=GD.sel;gdRefresca('#gd-eborra-no');},
  eBorraNo(){GD.confE='';gdRefresca('#gd-eborra');},
  eBorraSi(){
    const d=gdD(),e=gdE(GD.sel);if(!e)return;const l=gdOrdenadas(),i=l.findIndex(x=>x.id===e.id),sig=l[i+1]||l[i-1];
    d.cap=d.cap.filter(x=>x!==e);if(e.ses&&!d.desc.includes(e.ses))d.desc.push(e.ses);GD.confE='';gdGuarda();   // una sesión borrada a mano no se vuelve a crear
    gdNav(()=>{GD.modo='indice';GD.sel=sig?sig.id:'';GD.lado='izq';},'backward',sig?'#gd-fe-'+CSS.escape(sig.id):'#gd-nueva');
    gdAviso('Entrada «'+(e.t||'Sin título')+'» borrada.');
  },
  mSube:el=>gdMMueve(el,-1),mBaja:el=>gdMMueve(el,1),
  mEdita(el){const id=el.dataset.id;GD.editM=GD.editM===id?'':id;GD.confM='';GD.errM='';gdRefresca(GD.editM?'#gd-mn-'+CSS.escape(id):'#gd-me-'+CSS.escape(id));},
  mHecho(){const id=GD.editM;GD.editM='';GD.errM='';gdRefresca('#gd-me-'+CSS.escape(id));},
  mBorra(el){GD.confM=el.dataset.id;GD.editM='';gdRefresca('#gd-mbn-'+CSS.escape(el.dataset.id));},
  mBorraNo(el){GD.confM='';gdRefresca('#gd-md-'+CSS.escape(el.dataset.id));},
  mBorraSi(el){
    const d=gdD(),id=el.dataset.id,m=gdM(id);if(!m)return;const i=d.mar.findIndex(x=>x.id===id),u=gdUsos(id);
    d.mar=d.mar.filter(x=>x.id!==id);for(const e of d.cap)e.tg=e.tg.filter(x=>x!==id);GD.filtros=GD.filtros.filter(x=>x!==id);GD.confM='';gdGuarda();
    const sig=d.mar[i]||d.mar[i-1];gdRefresca(sig?'#gd-me-'+CSS.escape(sig.id):'#gd-mnueva');
    gdAviso('Marca «'+m.n+'» borrada'+(u?' y quitada de '+u+' '+(u===1?'entrada':'entradas'):'')+'.');
  },
  mNueva(){if(gdD().mar.length>=DIA_MAXMAR){gdAviso(gdLimite(DIA_MAXMAR));return;}GD.editM='nueva';GD.confM='';GD.borrador={n:'',c:'vino',g:'estrella'};GD.errM='';gdRefresca('#gd-mn-nueva');},
  mCancela(){GD.editM='';GD.borrador=null;GD.errM='';gdRefresca('#gd-mnueva');},
  mCrea(){
    const d=gdD(),b=GD.borrador||{},n=String(b.n||'').trim().slice(0,20);
    if(d.mar.length>=DIA_MAXMAR){GD.errM=gdLimite(DIA_MAXMAR);gdRefresca('#gd-mn-nueva');return;}
    if(!n){GD.errM='Ponle un nombre a la marca.';gdRefresca('#gd-mn-nueva');return;}
    if(d.mar.some(m=>fold(m.n)===fold(n))){GD.errM='Ya tienes una marca con ese nombre.';gdRefresca('#gd-mn-nueva');return;}
    d.mar.push({id:'m'+uid(),n,c:DIA_COLORES[b.c]?b.c:'vino',g:DIA_GLIFOS[b.g]?b.g:'estrella'});GD.editM='';GD.borrador=null;GD.errM='';gdGuarda();gdRefresca('#gd-mnueva');
    gdAviso('Marca «'+n+'» creada. Ya está en las cintas del diario.'+(d.mar.length>=DIA_MAXMAR?' Has llegado al máximo de '+DIA_MAXMAR+' marcas.':''));
  },
  rellenar:()=>gdRellenar(),
  sesAdd(el){
    const d=gdD(),s=diaSesNuevas(d,diaCP(),scPub).find(x=>x.id===el.dataset.id);if(!s)return;
    if(d.cap.length>=DIA_MAXCAP){gdAviso('El diario ya tiene '+DIA_MAXCAP+' entradas, el máximo. Borra alguna para añadir esta.');return;}
    const e=diaSesEntrada(s);d.cap.push(e);GD.nueva=e.id;gdGuarda();gdRefresca(GD.modo==='indice'&&GD.vista==='diario'?'#gd-fe-'+CSS.escape(e.id):'');gdAviso('Añadida al diario: Sesión '+s.n+'.');
  },
  sesDesc(el){
    const d=gdD(),s=diaSesNuevas(d,diaCP(),scPub).find(x=>x.id===el.dataset.id);if(!s)return;
    d.desc.push(s.id);gdGuarda();gdRefresca('#gd-nueva');gdAviso('Descartada la sesión '+s.n+': no se volverá a avisar (en Marcas › Ajustes del diario puedes deshacerlo).');
  },
  sesRestaura(){const d=gdD(),n=d.desc.length;if(!n)return;d.desc=[];gdGuarda();const nu=diaSesSincroYa();gdRefresca('#gd-auto');if(!nu.length)gdAviso('Se volverá a avisar de '+n+' '+(n===1?'sesión descartada':'sesiones descartadas')+'.');}
};
// guarda ya lo que haya en el libro y pasa diaSesSincro (crea, con auto, lo que falte); avisa de lo creado
function diaSesSincroYa(){if(gdT)gdGuardaYa();const nu=diaSesSincro(GD.id);if(nu.length){GD.nueva=nu[0].e.id;gdAvisoNuevas(nu);}return nu;}
document.addEventListener('click',ev=>{
  if(!(ev.target instanceof Element)||!ev.target.closest('#view-diario'))return;
  const el=ev.target.closest('[data-gd]');
  if(GD.menu&&!ev.target.closest('.gd-conmenu,.gd-menu')){GD.menu='';if(!el){gdRefresca();return;}}
  if(!el)return;const f=GD_ACC[el.dataset.gd];if(f){ev.preventDefault();f(el,ev);}
});
document.addEventListener('input',ev=>{
  if(ev.target.dataset&&ev.target.dataset.gdsug!=null&&ev.target.closest('#view-diario')){gdSugPide(ev.target);return;}   // D7
  const el=ev.target,c=el.dataset&&el.dataset.gdcampo;if(!c||!el.closest('#view-diario'))return;
  const e=gdE(GD.sel),b=e&&el.dataset.b?e.b.find(x=>x.id===el.dataset.b):null,it=b&&el.dataset.i&&b.it?b.it.find(x=>x.id===el.dataset.i):null;
  switch(c){
    case 'q':GD.q=el.value;GD.pg['i:izq']=0;gdRefresca('#gd-q');return;
    case 'e-t':if(!e)return;e.t=el.value.slice(0,120);break;
    case 'e-f':{if(!e||!diaIso(el.value))return;e.f=el.value;const s=$('#gd-fsum');if(s)s.textContent=gdFsum(e);break;}
    case 'fm-d':{const d=Math.round(+el.value);if(!e||!e.fm||typeof e.fm.m==='string'||!(d>=1&&d<=(Harptos.diasMes(e.fm.m,e.fm.a)||Harptos.diasMesMax())))return;e.fm.d=d;const t=$('#gd-fmtxt'),s=$('#gd-fsum');if(t)t.textContent=gdFmTexto(e.fm);if(s)s.textContent=gdFsum(e);break;}
    case 'fm-a':{const a=Math.round(+el.value);if(!e||!e.fm||el.value===''||!(a>=0&&a<=9999))return;e.fm.a=a;const t=$('#gd-fmtxt'),s=$('#gd-fsum');if(t)t.textContent=gdFmTexto(e.fm);if(s)s.textContent=gdFsum(e);break;}
    case 'b-x':if(!b)return;b.x=el.value.slice(0,DIA_MAXX);gdRepag(el);break;
    case 'b-t':if(!b)return;b.t=el.value.slice(0,80);break;
    case 'it-x':case 'cp-x':if(!it)return;it.x=el.value.slice(0,c==='cp-x'?120:200);break;
    case 'cp-q':case 'cp-p':{if(!it)return;const v=diaNum(el.value,c==='cp-q'?99999:10000000);if(c==='cp-q')it.q=v;else it.p=v;
      const st=document.getElementById('gd-st-'+b.id+'-'+it.id),tt=gdTot(b),tp=document.getElementById('gd-tp-'+b.id),tg=document.getElementById('gd-tg-'+b.id);
      if(st)st.textContent=gdPo(it.q*it.p);if(tp)tp.textContent=gdPo(tt.p);if(tg)tg.textContent=gdPo(tt.g);break;}
    case 'm-n':gdMarcaNombre(el);return;
    default:return;
  }
  gdGuarda();
});
document.addEventListener('change',ev=>{
  const el=ev.target,c=el.dataset&&el.dataset.gdcampo;if(!c||!el.closest('#view-diario'))return;
  if(c==='pk-ok'){   // marcar desde Pendientes: cambia la entrada de origen; el foco pasa al siguiente pendiente
    const pe=gdE(el.dataset.e),pb=pe&&pe.b.find(x=>x.id===el.dataset.b),pi=pb&&pb.it&&pb.it.find(x=>x.id===el.dataset.i);if(!pi)return;
    const ids=[...document.querySelectorAll('#view-diario input[data-gdcampo="pk-ok"]')].map(x=>x.id),k=ids.indexOf(el.id),izq=!!el.closest('#gd-izq');
    pi.ok=true;gdGuarda();gdPinta();
    const sig=[ids[k+1],ids[k-1]].find(x=>x&&document.getElementById(x));
    gdEnfoca(sig?'#'+CSS.escape(sig):izq?'#gd-titizq':'#gd-tc-pendientes');
    gdAviso((pi.x||'Elemento')+': '+(pb.tipo==='compras'?'comprado':'hecho')+'. También se ha marcado en «'+(pe.t||'Sin título')+'».');return;}
  const e=gdE(GD.sel),b=e&&el.dataset.b?e.b.find(x=>x.id===el.dataset.b):null,it=b&&el.dataset.i&&b.it?b.it.find(x=>x.id===el.dataset.i):null;
  switch(c){
    case 'it-ok':case 'cp-ok':if(!it)return;it.ok=el.checked;gdGuarda();gdRefresca('#'+el.id);gdAviso((it.x||'Elemento')+': '+(el.checked?(c==='cp-ok'?'comprado':'hecho'):'sin marcar')+'.');return;
    case 'fm-m':{if(!e||!e.fm)return;const v=el.value;e.fm=v.startsWith('f:')?{d:1,m:v.slice(2),a:e.fm.a}:{d:Math.min(typeof e.fm.m==='string'?1:e.fm.d,Harptos.diasMes(+v.slice(1),e.fm.a)||30),m:+v.slice(1),a:e.fm.a};gdGuarda();gdRefresca('#gd-fmm');return;}
    case 'fm-a':if(e&&e.fm&&typeof e.fm.m==='number'){const mx=Harptos.diasMes(e.fm.m,e.fm.a);if(mx&&e.fm.d>mx){e.fm.d=mx;gdAviso('Ese mes tiene '+mx+' días ese año: se cambia el día.');}}   // p. ej. el 29 de febrero de un año no bisiesto
      if(e&&e.fm&&e.fm.m==='shieldmeet'&&!Harptos.bis(e.fm.a)){e.fm={d:1,m:'midsummer',a:e.fm.a};gdAviso('Ese año no hay Escudo-encuentro: se cambia a Pleno Verano.');}gdGuarda();gdRefresca('#gd-fma');return;
    case 'm-c':case 'm-g':{const k=c==='m-c'?'c':'g';if(el.dataset.id==='nueva'){if(GD.borrador)GD.borrador[k]=el.value;}else{const m=gdM(el.dataset.id);if(m){m[k]=el.value;gdGuarda();}}gdRefresca('#'+el.id);return;}
    case 'auto':{const s=pjGet(GD.id);if(!diaEsDueno(s&&s.f)){el.checked=gdD().auto;return;}gdD().auto=el.checked;gdGuarda();const nu=el.checked?diaSesSincroYa():[];gdRefresca('#gd-auto');
      if(!nu.length)gdAviso(el.checked?'Entradas de sesión automáticas: activadas.':'Entradas de sesión automáticas: desactivadas. Verás un aviso en el índice.');return;}
    default:return;
  }
});
document.addEventListener('keydown',ev=>{
  if(curView()!=='diario')return;const el=ev.target;
  if(gdSugTecla(ev))return;   // D7: ↑ ↓ Intro Esc en la lista del compendio
  if(ev.key==='Enter'&&el.dataset&&el.dataset.gdenter&&el.closest('#view-diario')){ev.preventDefault();const f=GD_ACC[el.dataset.gdenter];if(f)f(el);return;}
  if(el.classList&&el.classList.contains('gd-cinta')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(ev.key)){
    ev.preventDefault();const ks=GD_CINTAS.map(c=>c[0]),i=ks.indexOf(el.dataset.k),j=ev.key==='Home'?0:ev.key==='End'?ks.length-1:(i+(ev.key==='ArrowRight'||ev.key==='ArrowDown'?1:-1)+ks.length)%ks.length;
    GD_ACC.cinta($('#gd-tc-'+ks[j]));return;}
  if(ev.key!=='Escape'||ev.defaultPrevented||document.querySelector('dialog[open]:not([hidden])')||$('#view-diario .gd-libro').hidden)return;
  ev.preventDefault();
  if(GD.menu){const k=GD.menu;GD.menu='';gdRefresca({nueva:'#gd-nueva','marcas-e':'#gd-marca-e',bloque:'#gd-addb'}[k]);return;}
  if(GD.confE){GD_ACC.eBorraNo();return;}
  if(GD.confB){const id=GD.confB;GD.confB='';gdRefresca('#gd-bd-'+CSS.escape(id));return;}
  if(GD.confM){const id=GD.confM;GD.confM='';gdRefresca('#gd-md-'+CSS.escape(id));return;}
  if(GD.editM){const id=GD.editM;GD.editM='';GD.borrador=null;GD.errM='';gdRefresca(id==='nueva'?'#gd-mnueva':'#gd-me-'+CSS.escape(id));return;}
  gdCierra();
});
// las fechas de la cabecera compacta (sesión): recordar si están desplegadas y volver a medir la página
document.addEventListener('toggle',ev=>{const d=ev.target;if(!(d instanceof Element)||!d.matches('#view-diario .gd-fechas-d'))return;GD.fechasAb=d.open;requestAnimationFrame(()=>{if(curView()==='diario')gdTrasPintar();});},true);
{let t=0;addEventListener('resize',()=>{if(curView()!=='diario')return;clearTimeout(t);t=setTimeout(()=>{if(curView()==='diario'&&!$('#view-diario .gd-libro').hidden)gdRefresca();},150);});}
/* el diario visto desde la hoja: la fila del objeto con «Abrir diario» (en la pestaña Notas ya no se escribe) */
export {gdEstanteMide,gdEditorMarca,gdMarcasHTML,gdMarcaDerHTML,gdClaveFoco,gdEnfoca,gdRefresca,gdNav,gdMueve,gdBlMueve,gdMMueve,gdNueva,gdRellenar,gdMarcaNombre,gdPoDe,gdSugBusca,gdSugT,gdSugPinta,gdSugCierra,gdSugPide,gdSugElige,gdSugTecla,gdLimite,GD_ACC,diaSesSincroYa};
