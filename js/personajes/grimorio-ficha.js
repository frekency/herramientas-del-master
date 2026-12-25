import '../nucleo/descansos-bloqueo-y-aspecto.js';
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import {claveAttr,penAttr} from '../compendio/ficha-criatura.js';
import {render} from '../combate/combate-render.js';
import {_set_pjLvl,_set_pjRest,ABK,ABN,pjEdit,pjEfectosHTML,pjEstadosHTML,pjMuerteAyuda,pjRest,PJROL,pjSel} from './personajes-motor.js';
import {gdPuede} from '../diario/diario-libro.js';
import {pjDiaAccesoHTML,pjGet,pjPend,pjRender,pjSgn} from './personajes.js';
import {_set_grTabElegida,_set_pjTab,grTabElegida,PJ_ABIERTO,pjAtqHTML,pjConfigDMHTML,pjDotesHTML,pjListaHTML,pjMagiaHTML,pjPersHTML,pjRasHTML,pjRetratosHTML,pjTab,pjTabs,pjTir,pjVisHTML} from './ficha-completa.js';
import {pjInventarioHTML,pjMonturasHTML,pjRestHTML} from './ficha-inventario.js';
import {pjDecHTML,pjLevelHTML} from './ficha-ventanas.js';
import {_set_aniImprime,_set_grImprime,_set_grPagRO,aniImprime,anillosOn,GR_PASA_ESPERA,GR_TINTA_MS,GR_VT,grEfectosOn,grFichaOn,grImprime,grPag,grPagRO,grScrollLee,grTituloHTML} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {libroPasa,libroPuedePasar,paginaTr} from '../libro/libro-hoja.js';
function grPliega(sh){const g=sh&&sh.querySelector('.pjhoja>.grpag');if(!g||!g.animate||!g.getClientRects().length)return;
  try{g.animate([{transform:'scale(1)'},{transform:'scale(2.4)',offset:.4},{transform:'scale(1)'}],{duration:650,easing:'ease-in-out',pseudoElement:'::after'});}catch{}}
/* las dos mitades del papel (.pjhoja, con su zoom k) a los lados del lomo, en coordenadas de la ventana: la derecha va del lomo al borde
   derecho del papel, con el pie (.grpag) y la esquina doblada; las cintas (.pjtabs) quedan fuera. El eje es el centro de la columna del lomo
   (relleno + 1.ª columna + la mitad de la 2.ª, donde .pjhoja::before pinta el cuero); cada mitad deja fuera los 8 px de cuero de su lado */
function grMitades(){
  const s=document.querySelector('#pj-body>.pjsheet'),h=s&&s.querySelector('.pjhoja');if(!h||!s.querySelector('.pjres')||!s.querySelector('.pjmain'))return null;
  const H=h.getBoundingClientRect(),c=getComputedStyle(h),col=c.gridTemplateColumns.split(' ').map(parseFloat),k=H.width/parseFloat(c.width);
  if(col.length!==3||col.some(v=>!(v>0))||!(k>0))return null;
  const x=H.left+(parseFloat(c.paddingLeft)+col[0]+col[1]/2)*k,b=8*k;
  return H.height>0&&x-b>H.left&&x+b<H.right?{izq:new DOMRect(H.left,H.top,x-b-H.left,H.height),der:new DOMRect(x+b,H.top,H.right-x-b,H.height)}:null;
}
/* pasar la página de la hoja. Desde 900 px (libroPuedePasar), la hoja de dos caras de libroPasa sobre el lomo: clones de #pj-body entero
   (pjRender rehace su contenido y el CSS cuelga de #pj-body>.pjsheet), hermanos tras él. Cintas y paginador: la izquierda no cambia, la hoja
   solo se levanta (izq false); páginas del Grimorio: 'auto'. Si no (menos de 900 px, pantalla completa…), la View Transition de siempre (gr-pasa) */
function grPasa(sh,dir,interior,aplicar,izq){
  if(!grEfectosOn()){aplicar();return;}
  let hecho=false;const foco=document.activeElement;
  const f=()=>{if(hecho)return;hecho=true;try{aplicar();}catch(e){window.reportError?reportError(e):setTimeout(()=>{throw e;});}
    grPliega(sh);const a=document.activeElement;if(foco&&foco.isConnected&&(!a||a===document.body))foco.focus({preventScroll:true});};
  if(paginaTr||(libroPuedePasar()&&grMitades())){
    libroPasa({dir,cambio:f,raiz:()=>$('#pj-body'),der:()=>(grMitades()||{}).der,izq:()=>(grMitades()||{}).izq,izqCambia:izq||false,
      izqClave:()=>{const r=document.querySelector('#pj-body>.pjsheet .pjres');return r?r.textContent:'';}});
    return;}
  if(!GR_VT||document.visibilityState==='hidden'){f();return;}
  try{const vt=document.startViewTransition({update:f,types:interior?[dir,'interior','gr-pasa']:[dir,'gr-pasa']});
    for(const p of [vt.updateCallbackDone,vt.ready,vt.finished])p.catch(()=>{});
    setTimeout(()=>{if(hecho)return;f();try{vt.skipTransition();}catch{}},GR_PASA_ESPERA);
  }catch{f();}
}
function grPasaTab(sh,b,t0,aplicar){
  const ts=pjTabs().map(x=>x[0]),i0=ts.indexOf(t0),i1=ts.indexOf(b.dataset.t);
  if(!b.classList.contains('pjtab')||i0<0||i1<0||i0===i1||sh.parentElement!==$('#pj-body')){aplicar();return;}
  grPasa(sh,i1>i0?'forward':'backward',false,aplicar);
}
/* Grimorio de la ficha (fase 2, encargo G): el descanso corto (dados de golpe), las decisiones tras un descanso o al subir de nivel y la subida de
   nivel son una página propia del libro en vez de un diálogo. Solo con «grimorio-ficha» y la hoja de un personaje a la vista (grVistaPuede); si no,
   el diálogo (#pjmodal) o el panel de siempre, con el mismo HTML. El contenido lo pinta el mismo código del diálogo (pjLevelHTML, pjDecHTML,
   pjRestHTML) dentro de #grv-body, en la página derecha (.pjmain), y los controles son los mismos (data-act, data-pjl…, ids), con los mismos
   manejadores: pjmPinta escribe donde esté abierto; el cambio de un control repinta solo el cuerpo y deja el foco en el mismo control.
   - grVista: {id, modo ('corto' | 'descanso' | 'nivel'), tit, sub, ver (título del diálogo), tab y foco a los que volver, scr (dónde estaba la página)}.
     La hoja lleva data-grvista y, en vez de la franja y las pestañas, la región #grv (role=region, aria-labelledby a su título, que recibe el foco).
   - Abrir pasa la página hacia delante y cerrar hacia atrás (grPasa: con efectos gira; sin ellos, en el acto). Cerrar vuelve a la pestaña en la que
     estaba, al mismo punto, con el foco en el control que la abrió (o en la cinta). Lo que se guarda es lo de siempre: mismas llamadas (pjCommit…).
   - Una cinta con la página abierta: en las decisiones (cada una se guarda al momento) va a esa pestaña, como «Ir a»; en la subida de nivel (el
     diálogo no dejaba salir) y en el descanso corto con dados anotados pregunta «¿Descartar los cambios?» y, si no, se queda.
   - Esc hace lo mismo que el botón de volver (= ✕ del diálogo o «Cancelar» del descanso corto). La página no es modal: la izquierda sigue viva.
   - Si se apaga el Grimorio con una página abierta, el flujo sigue en el diálogo de siempre; si se enciende con el descanso corto a medias, pasa a la página. */
var grVista=null,grvUlt=null,grvPulsado=null;
document.addEventListener('click',e=>{grvPulsado=e.target.closest?e.target.closest('[data-act]'):null;},true);   // el control que abre la página (el foco no siempre está en él)
function grVistaPuede(){const s=pjSel&&pjEdit!=='new'&&pjGet(pjSel);return grFichaOn()&&!!s&&!Ficha.muerto(s.f)&&!!document.querySelector('#pj-body>.pjsheet');}
function grVistaHTML(f,dg){
  const v=grVista,h=v.modo==='nivel'?pjLevelHTML():v.modo==='corto'?(pjRest?pjRestHTML(f,dg):''):pjDecHTML();
  return '<section class="grvista" id="grv" role="region" aria-labelledby="grv-t" data-modo="'+v.modo+'"><header class="grv-cab"><div class="grv-tt"><h2 class="titulo-pag" id="grv-t" tabindex="-1">'+esc(v.tit)+'</h2>'
   +(v.sub?'<p class="grv-sub">'+esc(v.sub)+'</p>':'')+'</div><button type="button" class="btn ghost grv-volver" data-act="'+(v.modo==='corto'?'pjshortcancel':'pjclose')+'">← '+esc(T('Volver a la hoja'))+'</button></header>'
   +'<div class="mbody pjm grv-c" id="grv-body">'+h+'</div></section>';
}
/* el control con el foco, como selector, para recuperarlo tras repintar (mismo id o mismos data-*; nombre y valor en casillas y radios) */
function grvFocoLee(){
  const a=document.activeElement,v=document.getElementById('grv');if(!v||!a||!v.contains(a)||a===v)return null;if(a.id)return '#'+CSS.escape(a.id);
  const at=[...a.attributes].filter(x=>/^data-/.test(x.name)||((a.type==='checkbox'||a.type==='radio')&&(x.name==='name'||x.name==='value'))).map(x=>'['+x.name+'="'+CSS.escape(x.value)+'"]').join('');
  return at?a.tagName.toLowerCase()+at:null;
}
function grvFocoPon(k){const v=document.getElementById('grv');if(!v||!k)return;let e=null;try{e=v.querySelector(k);}catch{}if(!e||e.disabled)e=document.getElementById('grv-t');if(e&&document.activeElement!==e)e.focus({preventScroll:true});}
function grvPinta(b,h){const k=grvFocoLee();b.innerHTML=h;grvFocoPon(k);grPag();}
const grvLibro=sh=>{const m=sh&&sh.querySelector('.pjmain');return !!m&&getComputedStyle(m).overflowY!=='visible';};   // libro (la página derecha se desplaza por dentro) o móvil
function grVistaAbre(modo,tit,sub,opSel){
  const sh=document.querySelector('#pj-body>.pjsheet'),prev=grVista||(grvUlt&&grvUlt.id===pjSel?grvUlt:null);
  if(grVista&&grVista.modo==='nivel'&&modo!=='nivel')_set_pjLvl(null);if(grVista&&grVista.modo==='corto'&&modo!=='corto')_set_pjRest(null);   // otra página sustituye a la abierta
  {const md=document.getElementById('pjmodal');if(md&&!md.open)$('#pjm-body').innerHTML='';}   // sin restos de un diálogo anterior: los controles no se duplican en el DOM
  const a=grvPulsado&&grvPulsado.isConnected?grvPulsado:document.activeElement,k=sh&&a&&sh.contains(a)&&!a.closest('#grv')?grvClave(a):null;
  grVista={id:pjSel,modo,tit,sub,ver:modo==='nivel'?T('Subir de nivel'):sub,tab:prev?prev.tab:pjTab,foco:prev?prev.foco:(k||opSel||null),scr:prev?prev.scr:grScrollLee()};grvUlt=null;
  const ir=()=>{pjRender();const s2=document.querySelector('#pj-body>.pjsheet'),lb=grvLibro(s2);if(lb){s2.querySelector('.pjmain').scrollTop=0;grPag(s2);}
    const t=document.getElementById('grv-t');if(t)t.focus({preventScroll:lb});};
  if(sh)grPasa(sh,'forward',false,ir,'auto');else ir();
}
/* selector del control que abrió la página (data-act y clase, para distinguir el «Largo» de la columna del atajo del pie) */
function grvClave(a){const b=a.closest('[data-act]');if(!b)return null;return '[data-act="'+CSS.escape(b.dataset.act)+'"]'+[...b.classList].map(c=>'.'+CSS.escape(c)).join('');}
function grVistaCierra(dest){
  const v=grVista;if(!v)return;grVista=null;if(v.modo==='nivel')_set_pjLvl(null);if(v.modo==='corto')_set_pjRest(null);
  grvUlt=v;setTimeout(()=>{if(grvUlt===v)grvUlt=null;},0);   // si en el mismo gesto se abre otra página (decisiones al subir de nivel), vuelve adonde volvía esta
  const ts=pjTabs(),t=dest&&ts.some(x=>x[0]===dest)?dest:v.tab;if(ts.some(x=>x[0]===t))_set_pjTab(t);
  const sh=document.querySelector('#pj-body>.pjsheet');
  const ir=()=>{pjRender();if(grVista)return;const s2=document.querySelector('#pj-body>.pjsheet');if(!s2)return;const lb=grvLibro(s2);
    if(lb&&t===v.tab&&v.scr){s2.querySelector('.pjmain').scrollTop=v.scr.m;const r=s2.querySelector('.pjres');if(r)r.scrollTop=v.scr.r;grPag(s2);}
    let el=null;if(dest)el=s2.querySelector('.pjtab[data-t="'+CSS.escape(dest)+'"]');else if(v.foco){try{el=[...s2.querySelectorAll(v.foco)].find(x=>x.getClientRects().length&&!x.disabled)||null;}catch{}}
    if(!el)el=s2.querySelector('.pjtab[aria-selected="true"]');if(el)el.focus({preventScroll:lb});};
  if(sh)grPasa(sh,'backward',false,ir,'auto');else ir();
}
function grVistaSale(b){
  const v=grVista,t=b.dataset.t,ir=()=>{if(grVista!==v)return;if(b.dataset.open)PJ_ABIERTO.add(b.dataset.open);grPgVa=null;grVistaCierra(t);};   // la cinta lleva a la página 1 (encargo H)
  if(!(v.modo==='nivel'||(v.modo==='corto'&&pjRest&&pjRest.dados.length))){ir();return;}
  Dlg.si(T('¿Descartar los cambios?'),{aceptar:T('Descartar'),cancelar:T('Seguir aquí'),peligro:true}).then(ok=>{if(ok)ir();});
}
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!grVista||e.defaultPrevented||document.body.classList.contains('modal-open')||document.querySelector('dialog[open]'))return;
  const v=document.getElementById('grv'),a=document.activeElement;if(!v||(a&&a!==document.body&&!a.closest('#pj-body')))return;
  const b=v.querySelector('.grv-volver');if(b){e.preventDefault();b.click();}
});
let grHpVisto=null;
function grTinta(s){
  const sh=s&&document.querySelector('#pj-body>.pjsheet'),p=sh&&sh.querySelector('.grpg-p'),ant=grHpVisto;
  grHpVisto=sh?{id:pjSel+'',hp:s.f.hp,v:p?parseFloat(p.style.getPropertyValue('--grpg-v')):NaN}:null;
  if(!sh||!ant||ant.id!==grHpVisto.id||ant.hp===grHpVisto.hp||!grEfectosOn())return;
  for(const el of sh.querySelectorAll('.grpg-c>b,.pjhpnum'))if(el.getClientRects().length)grEscribe(el);
  if(p&&p.getClientRects().length)grAnillo(p,ant.v,grHpVisto.v);
}
function grEscribe(el){
  const tenia=el.hasAttribute('class');el.classList.add('gr-escribe');
  const fuera=()=>{clearTimeout(k);el.removeEventListener('animationend',fin);el.classList.remove('gr-escribe');if(!tenia&&!el.classList.length)el.removeAttribute('class');},
    fin=e=>{if(e.target===el&&e.animationName==='gr-humedo')fuera();},k=setTimeout(fuera,GR_TINTA_MS+150);
  el.addEventListener('animationend',fin);
}
function grAnillo(p,desde,hasta){
  if(!(desde>=0)||!(hasta>=0)||Math.abs(desde-hasta)<.1)return;
  const orig=p.getAttribute('style'),t0=performance.now(),suave=x=>1-Math.pow(1-x,3);let listo=false;
  const acaba=()=>{if(listo)return;listo=true;clearTimeout(k);p.setAttribute('style',orig);},
    paso=t=>{if(listo)return;if(!p.isConnected){acaba();return;}const x=Math.min(1,(t-t0)/GR_TINTA_MS);if(x>=1){acaba();return;}
      p.setAttribute('style','--grpg-v:'+(desde+(hasta-desde)*suave(x)).toFixed(2));requestAnimationFrame(paso);},
    k=setTimeout(acaba,GR_TINTA_MS+150);
  p.setAttribute('style','--grpg-v:'+desde);requestAnimationFrame(paso);
}
function anillo(valor,max,{etiqueta='',cls='',texto,sub='',tam='',valuetext}={}){
  max=Math.max(1,+max||0);valor=Math.min(max,Math.max(0,+valor||0));
  const p=Math.round(valor/max*1000)/10,tono=cls||(p>50?'ok':p>25?'warn':'crit');
  return '<span class="anillo '+tono+(tam?' '+tam:'')+'"><progress class="anillo-p" value="'+valor+'" max="'+max+'" style="--anillo-v:'+p+'" aria-label="'+esc(etiqueta)+'" aria-valuetext="'+esc(valuetext||valor+' de '+max)+'">'+esc(valor+' / '+max)+'</progress>'
    +'<span class="anillo-c" aria-hidden="true"><b>'+esc(texto!=null?texto:valor+'/'+max)+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</span></span>';
}

/* Grimorio de la ficha (fase 2, encargo H): páginas interiores en cada pestaña del libro, como el prototipo grimorio-vivo.
   - Marcado (grPaneles, solo con «grimorio-ficha»; apagado, el HTML es el de siempre). Cintas (GR_TABS): Hoja (nueva y la de entrada:
     características y combate, salvaciones y habilidades, competencias, visión y sentidos), Combate (ataques, efectos de clase, estados, resistencias y
     salvaciones contra muerte), Conjuros (una página por nivel y la de aptitud y espacios), Rasgos, Inventario, Monturas, Notas y, para el
     máster, Configuración. Cada pestaña es una lista de páginas section.grsp [data-grpk: clave; data-titulo] con su subtítulo h3.grst y
     su cuerpo div.grcu (role=region, aria-labelledby al subtítulo, tabindex=0). Son los mismos bloques de siempre (mismos data-act, data-pj*,
     ids y manejadores), solo repartidos; lo plegable de las pestañas (<details> de Habilidades, Ataques, Retrato, Identidad…) pasa a ser una
     página con su título. La hoja lleva data-grpags (salvo con la página del encargo G abierta).
   - Libro (desde 861 px, grLibro): se ve una página (.on); las demás, display:none. El reparto (grReparte) mide cada página en su sitio y, si
     no cabe, la parte por elementos completos (solo se abren listas, secciones y cajas: una fila, un rasgo, un objeto o una página del diario
     nunca se parten) en páginas de continuación «Título (2 de 3)» [data-grcont]; si un solo elemento no cabe, esa página se desplaza por
     dentro (data-grscroll: la excepción). Se rehace al pintar la hoja, al cambiar de cinta, al cambiar el tamaño de la página derecha y al
     cargar letras o imágenes, deshaciendo antes lo anterior (grDeshaz: el DOM vuelve a ser el pintado). Lo que crece al usarlo (un texto que
     se despliega) no se reparte en el momento, para no mover lo que se está leyendo: esa página se desplaza hasta el próximo repintado.
     Fuera del libro (móvil, vista previa) no se reparte: se ven todas las páginas de la pestaña seguidas, cada una con su subtítulo.
   - Paginador: el del pie (grPieHTML, «‹ página N de M ›», aria-disabled en los extremos). grIrPag pasa la página con grPasa (tipos
     forward/backward + interior; en el acto sin efectos o con «menos movimiento»), pone el cuerpo arriba y avisa «Página N de M: título» en
     la región aria-live del pie. Teclado: ← y →, Inicio y Fin con el foco en el paginador o en el cuerpo de la página (no en un campo; en una
     página que se desplaza, Inicio y Fin siguen desplazándola).
   - Página al cambiar de cinta (decisión del Sr. Soto): pulsar una cinta (también la de la pestaña abierta, la foto o cualquier enlace
     data-act="pjtab") lleva siempre a la página 1 de esa pestaña (o a la página del apartado que abre, data-open); no se recuerda la última
     página de cada pestaña. Solo se guarda la página a la vista (grPgVa, del personaje y la pestaña de ahora) para que, al repintar la hoja
     por otra cosa (tirada, daño, huecos, notas), se quede en la misma, con su desplazamiento y su foco (grFocoLee). */
let grPgVa=null;   // la página a la vista {k: personaje|pestaña, j, pk, f}: la conserva el repintado; la cinta la borra (página 1)
var grIrTras=null;   // adónde ir con el próximo reparto: {tab, pk (clave de la página) o sel (algo que contiene), ultima, foco, t}
let grKn=0,grPgTam='',grPgRaf=0;
const grPgK=sh=>pjSel+'|'+sh.dataset.tab;
const grCu=sp=>sp?sp.querySelector(':scope>.grcu'):null;
function grLibro(sh){const g=sh&&sh.hasAttribute('data-grpags')&&sh.querySelector('.pjhoja>.grpag');return !!g&&g.getClientRects().length>0;}
function grPags(sh){const p=sh&&sh.querySelector('.pjpan[data-p="'+CSS.escape(sh.dataset.tab||'')+'"]');return p?[...p.children].filter(x=>x.classList.contains('grsp')):[];}
function grPagAct(sh){return Math.max(0,grPags(sh).findIndex(x=>x.classList.contains('on')));}
/* ---- marcado ---- */
/* salvaciones y habilidades como la página 2 del prototipo: cada fila es la tirada de siempre (data-roll="pjchk", el mismo modificador y la misma
   etiqueta que pjTir) y la competencia se marca con un sello (forma, no solo color): anillo vacío, punto relleno o punto con estrella y doble anillo */
function grHabHTML(f){
  const sv=Ficha.salvas(f),pb=Ficha.prof(f),comp=['sin competencia','competente','pericia'];
  const tir=(m,lbl,cls,h,k)=>'<button type="button" class="rl pjrl '+cls+'" data-roll="pjchk" data-mod="'+m+'"'+penAttr(f)+' data-lbl="'+esc(lbl)+'" title="'+esc(T('Tirar')+' d20 · '+lbl)+'"'+claveAttr(k)+'>'+h+'</button>';   // k: claves de ventaja, como pjTir
  const sello=v=>'<i class="grsello" data-comp="'+v+'" aria-hidden="true"></i>';
  const habs=Ficha.HABIL.map(([h,a])=>({h,a,v:f.habil[h]||0,nom:T(Ficha.HAB_NOM[h])})).sort((x,y)=>x.nom.localeCompare(y.nom,'es'));
  return '<section class="grhab-cont"><h4 class="grrot">'+esc(T('Salvaciones'))+'</h4><ul class="grsalvs">'+Ficha.AB.map(a=>{const v=sv.includes(a)?1:0,m=Ficha.salvBonus(f,a);
      return '<li>'+tir(m,T('Salvación')+' '+T(ABN[a]),'grsalv','<span class="grsv-n">'+sello(v)+esc(T(ABK[a]))+'</span><span class="grsv-m">'+pjSgn(m)+'</span><span class="sr-only">, '+esc(T(comp[v]))+'</span>','salv:'+a)+'</li>';}).join('')+'</ul>'
    +'<div class="grcabhab"><h4 class="grrot">'+esc(T('Habilidades'))+'</h4><p class="grpasiva">'+esc(T('Percepción pasiva'))+' <b>'+Ficha.pasiva(f,'percepcion')+'</b></p></div>'
    +'<ul class="grhabil">'+habs.map(x=>{const m=Ficha.habBonus(f,x.h);
      return '<li>'+tir(m,x.nom,'grfh'+(x.v?' grcomp':''),sello(x.v)+'<span class="grfh-n">'+esc(x.nom)+'</span><span class="grfh-a">'+esc(T(ABK[x.a]))+'</span><span class="grfh-m">'+pjSgn(m)+'</span><span class="sr-only">, '+esc(T(comp[x.v]))+'</span>','prueba:'+x.h+' prueba:'+x.a)+'</li>';}).join('')+'</ul>'
    +'<div class="grhabpie"><ul class="grleyenda" aria-label="'+esc(T('Leyenda de las marcas'))+'"><li>'+sello(1)+esc(T('competente'))+' (+'+pb+')</li><li>'+sello(2)+esc(T('pericia'))+' (+'+2*pb+')</li><li>'+sello(0)+esc(T('sin competencia'))+'</li></ul>'
    +'<p class="grnota">'+esc(T('Cambian solo al subir de nivel.'))+'</p></div></section>';   // leyenda y nota en una línea: no se separan en otra página
}
/* las salvaciones y habilidades en las que es competente, como las etiquetas de la página 3 del prototipo (solo se leen: se tiran en la página 2) */
function grCompHTML(f){
  const sv=Ficha.salvas(f),L=[];
  for(const a of Ficha.AB)if(sv.includes(a))L.push([T('Salvación de')+' '+T(ABN[a]),Ficha.salvBonus(f,a)]);
  for(const x of Ficha.HABIL.map(([h])=>({h,v:f.habil[h]||0,nom:T(Ficha.HAB_NOM[h])})).filter(x=>x.v).sort((x,y)=>x.nom.localeCompare(y.nom,'es')))L.push([x.nom+(x.v===2?' ('+T('pericia')+')':''),Ficha.habBonus(f,x.h)]);
  return '<h4 class="grrot">'+esc(T('Salvaciones y habilidades'))+'</h4>'+(L.length?'<ul class="grcomps">'+L.map(([n,m])=>'<li class="grcomp"><span>'+esc(n)+'</span> <b>'+pjSgn(m)+'</b></li>').join('')+'</ul>':'<p class="pcsub">'+esc(T('Ninguna todavía'))+'</p>');
}
/* los paneles de la hoja con el Grimorio: o lleva las piezas que pjSheetHTML ya tiene (las mismas que la hoja de siempre) */
function grPaneles(f,o){
  const pend=(...c)=>{const t=pjPend(f,...c);return t?'<p class="grpend">'+t.trim()+'</p>':'';};
  const pg=(t,k,tit,h,x)=>{if(!h)return '';const id='grst-'+t+'-'+k;
    return '<section class="grsp" data-grpk="'+esc(k)+'" data-titulo="'+esc(tit)+'"'+(x&&x.sinh3?' data-grsinh3':'')+(x&&x.dyn?' data-grdyn="'+x.dyn+'"':'')+'><h3 class="grst" id="'+esc(id)+'">'+esc(tit)+'</h3><div class="grcu" role="region" aria-labelledby="'+esc(id)+'" tabindex="0">'+h+'</div></section>';};
  const on=h=>h.replace('<section class="grsp"','<section class="grsp on"');   // sin el reparto (que la elige), la primera
  const mg=Ficha.magia(f),st=o.st;
  // Hoja
  const dat=(f.agot>0?'<span class="pjtag pjpen">'+esc(T('Cansancio'))+' '+f.agot+': −'+(2*f.agot)+' '+esc(T('a cada tirada de d20, al tirar'))+' · '+esc(T('velocidad ya reducida'))+' −'+String(1.5*f.agot).replace('.',',')+' m</span>':'')   // aviso del cansancio encima de la franja (grdatos tiene 3 columnas): los modificadores se ven normales
    +'<div class="pjstrip grdatos">'+st('CA',o.cc.v)+st('Competencia',pjSgn(o.pb))+st('Iniciativa',pjTir(Ficha.iniciativa(f),T('Iniciativa'),f,'iniciativa'))+st('Velocidad',o.vm?o.vm[1]:o.cc.vel,o.vm?o.vm[2]:'')
    +(mg?st('CD de conjuros',mg.cd)+st('Ataque mágico',pjSgn(mg.atq)):'')+st('Percepción pasiva',Ficha.pasiva(f,'percepcion'))+o.visSt+'</div>';
  const hoja=pg('hoja','car',T('Características y combate'),'<p class="grsub">'+esc(T('Toca una característica o una competencia para tirar un d20 con su modificador.'))+'</p>'+o.abs+'<h4 class="grrot">'+esc(T(mg?'Combate y conjuros':'Combate'))+'</h4>'+dat)
    +pg('hoja','hab',T('Salvaciones y habilidades'),pend('habil','salvac')+grHabHTML(f))
    +pg('hoja','comp',T('Competencias'),pend('otras')+grCompHTML(f)+'<h4 class="grrot">'+esc(T('Idiomas, armas, armaduras y herramientas'))+'</h4>'+pjListaHTML(f,'otras',Ficha.OTRAS))
    +pg('hoja','vis',T('Visión y sentidos'),pend('vis')+pjVisHTML(f));
  // Combate: a 0 PG, las salvaciones contra muerte van primero
  const mu=pjMuerteAyuda(f),caido=f.hp<=0,pMu=pg('combate','muerte',T('Salvaciones contra la muerte'),mu);
  const comb=(caido?pMu:'')+pg('combate','atq',T('Ataques'),pend('ataques')+pjAtqHTML(f))+pg('combate','efx',T('Efectos de clase'),pjEfectosHTML(f),{sinh3:1})
    +pg('combate','est',T('Estados que te afectan'),pjEstadosHTML(f),{sinh3:1})+pg('combate','def',T('Estados, resistencias y vulnerabilidades'),pend('defensas')+pjListaHTML(f,'defensas',Ficha.DEFS))+(caido?'':pMu);
  // Conjuros: una página por nivel (los trucos primero) y la de aptitud y espacios
  const P=pjMagiaHTML(f,true),pc=pend('conjuros','magia');
  const conj=(P.niveles.length?P.niveles.map(([lv,h],k)=>pg('conjuros','n'+lv,lv?T('Nivel')+' '+lv:T('Trucos'),(k?'':pc)+P.cab+h)).join(''):pg('conjuros','nada',T('Conjuros'),pc+'<p class="pcsub">'+esc(T('Ninguno todavía'))+'</p>'))
    +pg('conjuros','apt',T(mg?'Aptitud mágica y espacios':'Espacios de conjuro'),o.pDupEsp+P.res+'<p class="pcsub">'+esc(T('Lo que lances en el combate gasta los espacios de esta ficha.'))+'</p>');
  // Rasgos: los bloques por nivel de siempre, repartidos (el título de cada página dice qué niveles lleva)
  const ras=pg('rasgos','ras',T('Rasgos'),pend('rasgos')+pjRasHTML(f),{dyn:'ras'})+pg('rasgos','rec',T('Recursos'),o.pRecursos,{sinh3:1})
    +(o.pFormas?pg('rasgos','for',T('Forma salvaje'),'<div class="pjbox"><h3>'+esc(T('Forma salvaje'))+'</h3>'+o.pFormas+'</div>',{sinh3:1}):'')+o.pClase.map(c=>pg('rasgos',c.id,T(c.t),'<div class="pjbox"><h3>'+esc(T(c.t))+'</h3>'+c.h+'</div>',{sinh3:1})).join('')+pg('rasgos','dot',T('Dotes'),pjDotesHTML(f));
  // Inventario
  const I=pjInventarioHTML(f,true);
  const inv=pg('inventario','eq',T('Equipo'),I.orden+I.encima+I.mochila)+pg('inventario','bol',T('Carga y monedas'),I.bolsa)+pg('inventario','alta',T('Añadir objetos'),I.alta);
  // Monturas: una página por montura y otra con sus alforjas
  const M=pjMonturasHTML(f,true);
  const mon=M.ms.length?M.ms.map((x,k)=>pg('monturas','f-'+x.m.id,x.m.nombre,(k?'':M.intro+M.chips)+x.box)+pg('monturas','a-'+x.m.id,T('Alforjas de')+' '+x.m.nombre,x.grid)).join('')+pg('monturas','alta',T('Añadir una montura'),M.alta)
    :pg('monturas','mnt',T('Monturas'),M.intro+M.vacio+M.alta);
  // Notas: notas, diario (escribir y sus páginas), lo del máster y lo que antes iba plegado
  const D=gdPuede(f)?pjDiaAccesoHTML(f):null;   // el diario de otro personaje no es del jugador; se escribe en su libro (#diario/<id>)
  const notas=pg('notas','notas',T('Notas'),o.pNotasCaja,{sinh3:1})
    +(D?pg('notas','dia',T('Diario'),D,{sinh3:1}):'')
    +pg('notas','dm',T('Solo para el máster'),o.pDmSolo)+pg('notas','ret',T('Retrato'),pjRetratosHTML(f))+pg('notas','ide',T('Identidad'),o.pIde+(o.camp?'':grTituloHTML(f)))
    +pg('notas','exp',T(o.pExpT),o.pExp)+pg('notas','per',T('Personalidad e historia'),pend('pers')+pjPersHTML(f))+pg('notas','acc',T('Campaña y borrado'),o.pAcc);
  // Configuración: una página por sección
  let dm='';
  if(PJROL==='dm'){const reg=o.regL?'<div class="pjbox"><ul class="pjlist">'+o.regL+'</ul></div>':'<p class="pcsub">'+esc(T('Sin cambios anotados.'))+'</p>';
    dm=(o.camp?pg('dm','rel',T('Estado en la campaña'),o.rel)+pg('dm','tit',T('Título del personaje'),grTituloHTML(f)):'')+pjConfigDMHTML(f,o.pRecursosDM,reg,true).map(([k,t,h])=>pg('dm',k,k==='registro'?T('Registro de cambios')+' ('+f.registro.length+')':T(t),h)).join('');}
  return {hoja:on(hoja),combate:on(comb),conjuros:on(conj),rasgos:on(ras),inventario:on(inv),monturas:on(mon),notas:on(notas),dm:on(dm)};
}
/* ---- reparto ---- */
const grEsTit=x=>/^H[1-6]$/.test(x.tagName)||x.classList.contains('grcabhab');   // un rótulo (o la cabecera de las habilidades) no se queda solo al pie
const grPartible=x=>/^(UL|OL|SECTION)$/.test(x.tagName)||(x.tagName==='DIV'&&(x.classList.contains('pjbox')||x.classList.contains('pjmgrid')||x.classList.contains('pjmcol')));
function grClon(x){if(!x.dataset.grk)x.dataset.grk=String(++grKn);const c=x.cloneNode(false);c.dataset.grclon='';c.removeAttribute('id');return c;}
/* parte el: devuelve una copia vacía de el con los hijos que no caben por debajo de lim (bajando a las listas y cajas), null si cabe todo o
   'todo' si no cabe ni el primero; un título no se queda solo al final */
function grParte(el,lim){
  const hs=[...el.children];let i=hs.findIndex(h=>h.getClientRects().length&&h.getBoundingClientRect().bottom>lim+.5);
  if(i<0)return null;
  let resto=null;const h=hs[i];
  if(grPartible(h)&&h.getBoundingClientRect().top<lim){const r=grParte(h,lim);if(r&&r!=='todo'){resto=r;i++;}}
  if(!resto)while(i>0&&grEsTit(hs[i-1]))i--;
  if(!i&&!resto)return 'todo';
  const c=grClon(el);if(resto)c.append(resto);for(const x of hs.slice(i))c.append(x);
  return c;
}
function grHoja(el){for(const x of el.children){if(!x.getClientRects().length||grEsTit(x))continue;if(grPartible(x)&&x.children.length){const h=grHoja(x);if(h)return h;continue;}return x;}return null;}
function grPartePag(pan,sp){
  let cur=sp,n=1;
  for(let g=0;g<150;g++){
    for(const x of pan.children)if(x.classList.contains('grsp'))x.classList.toggle('on',x===cur);
    const cu=grCu(cur);if(!cu)break;cu.scrollTop=0;
    let r=grParte(cu,cu.getBoundingClientRect().bottom-1);
    if(r==='todo'){const h=grHoja(cu);r=h?grParte(cu,h.getBoundingClientRect().bottom+.5):null;if(r==='todo')r=null;cur.dataset.grscroll='';}   // un elemento que no cabe solo: su página se desplaza
    if(!r||!r.childNodes.length)break;
    const np=cur.cloneNode(false),id=grCu(sp).getAttribute('aria-labelledby')+'-'+(++n);
    np.classList.remove('on');np.removeAttribute('data-grscroll');np.dataset.grcont='';
    np.innerHTML='<h3 class="grst" id="'+id+'"></h3><div class="grcu" role="region" aria-labelledby="'+id+'" tabindex="0"></div>';
    grCu(np).append(...r.childNodes);cur.after(np);cur=np;
  }
  const fr=[...pan.children].filter(x=>x.classList.contains('grsp')&&x.dataset.grpk===sp.dataset.grpk);
  fr.forEach((x,k)=>{x.querySelector(':scope>.grst').textContent=sp.dataset.titulo+(fr.length>1?' ('+(k+1)+' '+T('de')+' '+fr.length+')':'');});
  if(sp.dataset.grdyn&&fr.length>1){let ant='';   // rasgos: el título dice qué bloques lleva la página («Mago · niveles 4 y 5»)
    for(const x of fr){const ts=[...new Set([...x.querySelectorAll('.pjrgrp[data-grt]')].map(g=>g.dataset.grt))];if(!ts.length)continue;
      let t=grTitRas(ts);if(t===ant)t+=' ('+T('sigue')+')';else ant=t;x.querySelector(':scope>.grst').textContent=t;}}
}
function grTitRas(ts){
  const out=[];let cur=null;
  for(const t of ts){const m=/^(?:(.+) · )?Nivel (\d+)$/.exec(t);if(!m){cur=null;out.push(t);continue;}
    const c=m[1]||'';if(cur&&cur.c===c)cur.n.push(+m[2]);else{cur={c,n:[+m[2]]};out.push(cur);}}
  return out.map(x=>{if(typeof x==='string')return x;const n=x.n,t=n.length===1?T('Nivel')+' '+n[0]:T('Niveles')+' '+n[0]+' '+T(n.length===2?'y':'a')+' '+n[n.length-1];
    return x.c?x.c+' · '+t.toLowerCase():t;}).join(' · ');
}
function grUne(de,a){for(const ch of [...de.childNodes]){if(ch.nodeType===1&&ch.hasAttribute('data-grclon')){const o=[...a.querySelectorAll('[data-grk="'+ch.dataset.grk+'"]')].find(x=>!x.hasAttribute('data-grclon'));if(o){grUne(ch,o);continue;}}a.append(ch);}}
function grDeshaz(sh){
  for(const cp of [...sh.querySelectorAll('.grsp[data-grcont]')]){const o=[...cp.parentElement.children].find(x=>x.classList.contains('grsp')&&!x.hasAttribute('data-grcont')&&x.dataset.grpk===cp.dataset.grpk);
    if(o)grUne(grCu(cp),grCu(o));cp.remove();}
  for(const x of sh.querySelectorAll('[data-grk],[data-grt]')){x.removeAttribute('data-grk');x.removeAttribute('data-grt');}grKn=0;   // las marcas del reparto se van con él
  for(const sp of sh.querySelectorAll('.grsp')){const h=sp.querySelector(':scope>.grst');if(h&&h.textContent!==sp.dataset.titulo)h.textContent=sp.dataset.titulo;sp.removeAttribute('data-grscroll');}
}
function grReparte(sh){
  sh=sh||document.querySelector('#pj-body>.pjsheet');if(!sh||!sh.hasAttribute('data-grpags'))return;
  const a=document.activeElement,foco=a&&a!==document.body&&sh.contains(a)?a:null,t=grIrTras&&Date.now()-grIrTras.t<3000?grIrTras:null;grIrTras=null;
  grDeshaz(sh);{const av=sh.querySelector('.grpag-av');if(av)av.textContent='';}   // el aviso de la página anterior no se repite en otra pestaña
  const L0=grPags(sh);if(!L0.length){grPagPinta(sh);return;}
  const libro=grLibro(sh);
  if(libro)for(const sp of L0){if(sp.dataset.grdyn)for(const g of sp.querySelectorAll('.pjrgrp'))g.dataset.grt=((g.querySelector('.pjrgh>span')||{}).textContent||'').trim();grPartePag(sp.parentElement,sp);}
  const L=grPags(sh);let j=-1;
  if(t&&t.tab===sh.dataset.tab){const fr=L.filter(x=>t.pk?x.dataset.grpk===t.pk:t.pkp?x.dataset.grpk.startsWith(t.pkp)&&!x.hasAttribute('data-grcont'):x.querySelector(t.sel));if(fr.length)j=L.indexOf(t.ultima?fr[fr.length-1]:fr[0]);}
  if(j<0){const m=grPgVa&&grPgVa.k===grPgK(sh)?grPgVa:null;if(m){const fr=L.filter(x=>x.dataset.grpk===m.pk);j=fr.length?L.indexOf(fr[Math.min(m.f,fr.length-1)]):Math.min(m.j,L.length-1);}}
  grMuestra(sh,Math.max(0,j));
  if(foco&&foco.isConnected&&document.activeElement!==foco&&foco.getClientRects().length)foco.focus({preventScroll:true});   // lo que se movió de sitio no pierde el foco
  if(t&&t.tab===sh.dataset.tab&&j>=0){const p=L[j];if(t.foco){const e=[...p.querySelectorAll(t.foco)].pop();if(e)e.focus({preventScroll:libro});}if(!libro)setTimeout(()=>p.scrollIntoView({block:'start'}),0);}
}
function grMuestra(sh,j){
  const L=grPags(sh);if(!L.length){grPagPinta(sh);return;}j=Math.max(0,Math.min(L.length-1,j));
  L.forEach((x,k)=>x.classList.toggle('on',k===j));
  const cu=grCu(L[j]);if(cu)cu.scrollTop=0;
  const pk=L[j].dataset.grpk;grPgVa={k:grPgK(sh),j,pk,f:L.filter(x=>x.dataset.grpk===pk).indexOf(L[j])};
  grPagPinta(sh);
}
function grPagPinta(sh){
  const nav=sh&&sh.querySelector('.pjhoja>.grpag');if(!nav)return;
  const L=grPags(sh),n=Math.max(1,L.length),i=Math.min(n-1,grPagAct(sh));nav.dataset.n=i+1;
  const t=nav.querySelector('.grpag-t'),txt=T('página')+' '+(i+1)+' '+T('de')+' '+n;if(t.textContent!==txt)t.textContent=txt;
  const [a,b]=nav.querySelectorAll('.grpag-b');a.setAttribute('aria-disabled',String(i<=0));b.setAttribute('aria-disabled',String(i>=n-1));
}
function grIrPag(sh,j){
  const L=grPags(sh);if(!L.length)return;j=Math.max(0,Math.min(L.length-1,j));const i=grPagAct(sh);if(j===i)return;
  const a=document.activeElement,enCu=!!a&&a.classList.contains('grcu')&&sh.contains(a),av=sh.querySelector('.grpag-av');
  if(av){av.textContent='';const txt=T('Página')+' '+(j+1)+' '+T('de')+' '+L.length+': '+L[j].querySelector(':scope>.grst').textContent;setTimeout(()=>{av.textContent=txt;},40);}
  grPasa(sh,j>i?'forward':'backward',true,()=>{grMuestra(sh,j);if(enCu){const c=grCu(grPags(sh)[j]);if(c)c.focus({preventScroll:true});}});
}
function grIrClave(sh,pk){const L=grPags(sh),j=L.findIndex(x=>x.dataset.grpk===pk);if(j<0)return;grMuestra(sh,j);if(!grLibro(sh))setTimeout(()=>L[j].scrollIntoView({block:'start'}),0);}
/* el control con el foco, para recuperarlo tras repintar: mismo id o mismos data-* (y su posición entre los iguales) */
function grFocoLee(sh){
  const a=document.activeElement;if(!a||a===document.body||!sh.contains(a))return null;if(a.classList.contains('grcu'))return {cu:1};if(a.id)return {s:'#'+CSS.escape(a.id),i:0};
  const at=[...a.attributes].filter(x=>/^data-/.test(x.name)&&!/^data-(on|grk|grclon)$/.test(x.name)).map(x=>'['+x.name+'="'+CSS.escape(x.value)+'"]').join('');
  if(!at)return null;const s=a.tagName.toLowerCase()+at;return {s,i:Math.max(0,[...sh.querySelectorAll(s)].indexOf(a))};
}
function grFocoPon(sh,k){
  if(!k)return;let e=null;if(k.cu)e=grCu(grPags(sh)[grPagAct(sh)]);else{try{e=sh.querySelectorAll(k.s)[k.i]||sh.querySelector(k.s);}catch{}}
  if(e&&e.getClientRects().length&&!e.disabled&&document.activeElement!==e)e.focus({preventScroll:true});
}
function grPagsIni(sh,scr){
  grReparte(sh);
  if(scr){const cu=grCu(grPags(sh)[grPagAct(sh)]),r=sh.querySelector('.pjres');if(cu&&scr.c)cu.scrollTop=scr.c;if(r)r.scrollTop=scr.r;grFocoPon(sh,scr.foco);}
  const m=sh.querySelector('.pjmain'),rc=m.getBoundingClientRect();grPgTam=Math.round(rc.width)+'x'+Math.round(rc.height)+(grLibro(sh)?'L':'');
  if(window.ResizeObserver){_set_grPagRO(new ResizeObserver(grPgOtraVez));grPagRO.observe(m);}
}
/* la página derecha cambió de tamaño (ventana, avisos, letra o imagen cargadas): se vuelve a repartir y se queda en la misma página */
function grPgOtraVez(forzar){
  if(grPgRaf)return;grPgRaf=requestAnimationFrame(()=>{grPgRaf=0;const sh=document.querySelector('#pj-body>.pjsheet[data-grpags]'),m=sh&&sh.querySelector('.pjmain');if(!m)return;
    const rc=m.getBoundingClientRect(),k=Math.round(rc.width)+'x'+Math.round(rc.height)+(grLibro(sh)?'L':'');if(k===grPgTam&&forzar!==true)return;grPgTam=k;grReparte(sh);});
}
if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',()=>grPgOtraVez(true));
document.addEventListener('load',e=>{const i=e.target;if(i&&i.tagName==='IMG'&&i.closest&&i.closest('#pj-body>.pjsheet[data-grpags] .grcu')&&!i.closest('.libro-clon'))grPgOtraVez(true);},true);
/* teclado: ← y → (e Inicio y Fin) con el foco en el paginador o en el cuerpo de la página. En captura y sin seguir: las flechas sueltas
   (fuera de un control) son del atajo del combate (turno siguiente o anterior), que no debe moverse al pasar páginas */
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented)return;
  const t=e.target;if(!(t instanceof Element))return;const sh=t.closest('#pj-body>.pjsheet[data-grpags]');if(!sh||!grLibro(sh))return;
  const enPager=!!t.closest('.pjhoja>.grpag'),enCu=t.classList.contains('grcu');if(!enPager&&!enCu)return;
  const i=grPagAct(sh),n=grPags(sh).length,mueve=enCu&&t.scrollHeight>t.clientHeight+1;let j=null;
  if(e.key==='ArrowLeft')j=i-1;else if(e.key==='ArrowRight')j=i+1;else if(e.key==='Home'&&!mueve)j=0;else if(e.key==='End'&&!mueve)j=n-1;
  if(j===null)return;e.preventDefault();e.stopPropagation();grIrPag(sh,j);
},true);
/* imprimir la página con el navegador (Ctrl+P, no el cuaderno de #printdoc): todo el Grimorio es de pantalla, pero sus páginas cambian el
   marcado (la cinta Hoja, las páginas). Para que lo impreso sea lo de siempre, antes de imprimir se pinta la hoja de siempre y después se
   vuelve a la del libro, en la misma pestaña y página */
addEventListener('beforeprint',()=>{
  if(document.documentElement.classList.contains('printing'))return;
  const hoja=!!document.querySelector('#pj-body>.pjsheet'),gr=!grImprime&&grFichaOn()&&hoja,ani=anillosOn();   // los anillos (zona «anillos», siempre activa) tampoco se imprimen: lo impreso es lo de antes de que existieran
  if(gr)_set_grImprime({tab:pjTab,el:grTabElegida});
  if(ani){_set_aniImprime(true);try{render();}catch(e){}}
  if((gr||ani)&&hoja)pjRender();
});
addEventListener('afterprint',()=>{
  const g=grImprime,ani=aniImprime;if(!g&&!ani)return;_set_grImprime(null);_set_aniImprime(false);if(g){_set_pjTab(g.tab);_set_grTabElegida(g.el);}
  if(ani){try{render();}catch(e){}}
  if(document.querySelector('#pj-body>.pjsheet'))pjRender();
});
/* acciones que llevan a otra página tras repintar: elegir o añadir montura (su página), añadir una página al diario (la última, con el foco en su título) */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#pj-body>.pjsheet[data-grpags] [data-act]');if(!b)return;
  if(b.dataset.act==='pjmontsel')grIrTras={tab:'monturas',pk:'f-'+b.dataset.id,t:Date.now()};
  else if(b.dataset.act==='pjmontadd'||b.dataset.act==='pjmontnew')grIrTras={tab:'monturas',pkp:'f-',ultima:true,t:Date.now()};},true);   // la nueva es la última (el diario se escribe en su libro, #diario/<id>)

export function _set_grPgVa(v){return grPgVa=v;}
export function _set_grVista(v){return grVista=v;}
export {grPliega,grMitades,grPasa,grPasaTab,grVista,grvUlt,grvPulsado,grVistaPuede,grVistaHTML,grvFocoLee,grvFocoPon,grvPinta,grvLibro,grVistaAbre,grvClave,grVistaCierra,grVistaSale,grHpVisto,grTinta,grEscribe,grAnillo,anillo,grPgVa,grIrTras,grKn,grPgTam,grPgRaf,grPgK,grCu,grLibro,grPags,grPagAct,grHabHTML,grCompHTML,grPaneles,grEsTit,grPartible,grClon,grParte,grHoja,grPartePag,grTitRas,grUne,grDeshaz,grReparte,grMuestra,grPagPinta,grIrPag,grIrClave,grFocoLee,grFocoPon,grPagsIni,grPgOtraVez};
