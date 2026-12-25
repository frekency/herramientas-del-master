import './menu-escritorio.js';   // cadena de evaluación (js/main.js): va tras menu-escritorio
import {lkActivo} from './descansos-bloqueo-y-aspecto.js';
import {state} from '../combate/estado-combate.js';
import {cTpl} from '../compendio/bestiario-datos.js';
import {applyHP,commit,get,isPC,toast,todasCriaturas} from '../combate/combate.js';
import {addPJ} from '../campana/grupos-campana.js';
import {esJug} from './jugador.js';
import {condAbierto} from '../combate/combate-iniciativa.js';
import {VC_RES} from '../compendio/compendio-criaturas.js';
import {VS_RES} from '../compendio/compendio-conjuros.js';
import {CM_RES,cmTab} from '../compendio/compendio.js';
import {addFromTpl,gvAct} from '../compendio/compendio-dar.js';
import {pjCambiarEstado,pjGet,pjUnirHTML,pjQuitar} from '../personajes/personajes.js';
import {PARTY} from '../compendio/conjuros-datos.js';
import {pjVistaPDF} from '../personajes/hojas/pdf-personaje.js';
/* ---------- menús de clic derecho del juego (solo app de escritorio) ----------
   En la app, el clic derecho sobre una criatura del combate o sobre una fila del Bestiario abre un menú con lo que se hace a diario, sin desplegar nada.
   Cada opción reutiliza una acción que ya existe: para las del combate se pulsa un botón «virtual» (data-act) dentro de la fila, así pasan por el mismo código
   que los botones de siempre (deshacer, registro, mesa…) y no hay una segunda lógica que mantener. Fuera de esas filas, o en campos de texto, enlaces y con
   texto seleccionado, no se toca nada: el clic derecho sigue siendo el nativo (corrector, copiar y pegar; ver desktop/menus.js).
   Para añadir un menú: un proveedor más en PROVEEDORES (selector → función que devuelve opciones {txt, run, peligro?, off?} o 'sep'). Solo el máster. */
const S=window.__AppShell;
let abierto=null;   // {m, cierra}
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n;};
function cierra(){const a=abierto;abierto=null;if(!a)return;try{a.m.hidePopover();}catch{}a.m.remove();a.vuelve?.();}
/* al portapapeles; si el navegador lo niega (la ventana sin foco, por ejemplo), la vía antigua con un campo de texto temporal */
function copia(t){
  const ok=()=>toast('Copiado: '+t,1800),viejo=()=>{const x=document.createElement('textarea');x.value=t;x.style.cssText='position:fixed;opacity:0';document.body.append(x);x.select();let r=false;try{r=document.execCommand('copy');}catch{}x.remove();r?ok():toast('No se ha podido copiar');};
  try{navigator.clipboard.writeText(t).then(ok,viejo);}catch{viejo();}
}
/* pulsa, dentro de la fila, un botón virtual con esa acción: el despachador de clics del combate lo atiende como si fuera el de la ficha desplegada */
function pulsa(id,act){
  const fila=document.querySelector(`#list .row[data-id="${CSS.escape(id)}"]`);if(!fila)return;
  const b=document.createElement('button');b.type='button';b.hidden=true;b.dataset.act=act;fila.append(b);b.click();b.remove();
}
/* ---------- criatura del combate ---------- */
function opcionesCriatura(fila){
  const c=get(fila.dataset.id);if(!c)return [];
  const id=c.id,abierta=state.expanded===id,m=cTpl(c),tirada=state.lastRoll&&state.lastRoll.v;
  const cant=(txt,tipo)=>async()=>{const v=await Dlg.texto(txt+' (un número, o dados: 2d6+3)');if(v&&v.trim()){const x=get(id);if(x)applyHP(x,tipo,v.trim());}};
  return [
    {txt:abierta?'Plegar la criatura':'Desplegar la criatura',run:()=>pulsa(id,'toggle')},
    'sep',
    ...(tirada?[{txt:`Aplicar el daño tirado (${tirada})`,run:()=>applyHP(get(id),'dmg','')}]:[]),
    {txt:'Daño…',run:cant(`Daño a ${c.name}`,'dmg')},
    {txt:'Curar…',run:cant(`Curación para ${c.name}`,'heal')},
    {txt:'Estados…',run:()=>{if(state.expanded!==id)pulsa(id,'toggle');if(!condAbierto.has(id))pulsa(id,'condtog');}},
    'sep',
    {txt:'Repetir iniciativa',run:()=>pulsa(id,'reroll')},
    {txt:'Subir en el orden',run:()=>pulsa(id,'up')},
    {txt:'Bajar en el orden',run:()=>pulsa(id,'down')},
    {txt:'Duplicar',run:()=>pulsa(id,'dup')},
    ...(!isPC(c)?[{txt:c.oculto?'Mostrar a los jugadores':'Ocultar a los jugadores',run:()=>pulsa(id,'oculto')}]:[]),
    ...(window.__Momentos?[{txt:c.oculto?'Mostrar y presentar en la mesa':'Presentar en la mesa',run:()=>pulsa(id,'presenta')}]:[]),
    ...(m&&!c.fid&&!c.pcId?[{txt:'Editar la ficha de esta criatura',run:()=>pulsa(id,'editinst')}]:[]),
    {txt:'Copiar el nombre',run:()=>copia(c.name)},
    'sep',
    {txt:'Quitar del combate',peligro:true,run:async()=>{if(await Dlg.si(`¿Quitar a ${c.name} del combate?`,{peligro:true,aceptar:'Quitar'}))pulsa(id,'del');}},
  ];
}
/* ---------- fila del Bestiario ---------- */
function opcionesBestiario(fila){
  const m=VC_RES[+fila.dataset.i];if(!m)return [];
  return [
    {txt:'Abrir la ficha',run:()=>fila.click()},
    'sep',
    {txt:'Añadir al combate como enemigo',run:()=>{addFromTpl(m,'en',1);toast(`${m.n} añadido a los enemigos`,1800);}},
    {txt:'Añadir al combate como aliado',run:()=>{addFromTpl(m,'al',1);toast(`${m.n} añadido a los aliados`,1800);}},
    'sep',
    {txt:'Copiar el nombre',run:()=>copia(m.n)},
  ];
}
/* ---------- personaje de la lista (Personajes) ---------- */
function opcionesPersonaje(fila,jug){
  const id=decodeURIComponent((fila.getAttribute('href')||'').split('/')[1]||''),s=id&&pjGet(id);if(!s||!s.f)return [];
  const f=s.f,camp=!jug&&s.lista==='campana',activo=camp&&f.estado==='activo';
  const estado=(e,txt,conf)=>({txt,peligro:!!conf,run:async()=>{if(conf&&!await Dlg.si(conf,{peligro:true,aceptar:'Sí'}))return;pjCambiarEstado(id,e);}});
  return [
    {txt:'Abrir la hoja',run:()=>fila.click()},
    ...(activo?[{txt:'Añadir al combate',run:()=>{
      if(todasCriaturas().some(c=>c.fid===id)){toast(f.nombre+' ya está en el combate');return;}
      commit(()=>{addPJ(id);},'Añadir '+f.nombre);toast(f.nombre+' entra en el combate',1800);}}]:[]),
    {txt:'Imprimir o guardar en PDF',run:()=>pjVistaPDF(f)},
    {txt:'Copiar el nombre',run:()=>copia(f.nombre)},
    ...(camp?['sep',...(activo?[estado('retirado','Marcar como retirado'),estado('caido','Marcar como caído',`¿Marcar a ${f.nombre} como caído?`)]:[estado('activo','Reactivar')])]:[]),
    ...(pjUnirHTML(f).includes('pjquitar')?['sep',{txt:'Quitar de la campaña',peligro:true,run:async()=>{if(await Dlg.si(`¿Quitar a ${f.nombre} de la campaña? Vuelve a «Mis personajes» con su progreso.`,{peligro:true,aceptar:'Quitar'}))pjQuitar(id);}}]:[]),
  ];
}
/* ---------- fila del Compendio: conjuros y el resto de pestañas ---------- */
const DAR={conjuros:'Añadir a los conjuros de ',objetos:'Dar a ',dotes:'Dar la dote a ',especies:'Aplicar la especie a ',trasfondos:'Aplicar el trasfondo a '};
function opcionesCompendio(fila,m,ty,jug){
  if(!m||!m.n)return [];
  const dar=!jug&&DAR[ty]?PARTY.slice(0,8).map(p=>({txt:DAR[ty]+p.n,run:()=>{   // la misma acción que el botón «Dar» de la ficha: se le pasa un grupo de botones como el suyo
    const bar=document.createElement('div');bar.className='gvbar';bar.innerHTML='<select class="gvpc"></select>';bar.firstChild.add(new Option(p.n,p.id));
    const b=document.createElement('button');b.dataset.ty=ty;b.dataset.n=m.n;bar.append(b);gvAct('gvgive',b);}})):[];
  return [
    {txt:'Abrir la ficha',run:()=>fila.click()},
    ...(dar.length?['sep',...dar]:[]),
    'sep',
    {txt:'Copiar el nombre',run:()=>copia(m.n)},
  ];
}
/* Los proveedores: [selector, función(fila, esJug) → opciones, {jug:true si también sale para el jugador}]. Otros módulos (por ejemplo el tablero) pueden sumar el suyo
   con window.__MenuContextual.registra(selector, f, {jug}) sin importar este archivo. */
const PROVEEDORES=[
  ['#list .row[data-id]',opcionesCriatura],
  ['#vc-list tr.sprow[data-i]',opcionesBestiario],
  ['#pl-cuerpo a.pl-fila[href]',opcionesPersonaje,{jug:true}],
  ['#vs-list tr.sprow[data-i]',(fila,jug)=>opcionesCompendio(fila,VS_RES[+fila.dataset.i],'conjuros',jug),{jug:true}],
  ['#cm-list tr.sprow[data-i]',(fila,jug)=>opcionesCompendio(fila,CM_RES[+fila.dataset.i],cmTab,jug),{jug:true}],
];
const registra=(css,f,o)=>{PROVEEDORES.push([css,f,o||{}]);};
/* ---------- el menú ---------- */
function abre(x,y,opts,vuelve){
  cierra();
  const m=el('div','mc-menu');m.setAttribute('role','menu');m.setAttribute('popover','manual');
  const botones=[];
  for(const o of opts){
    if(o==='sep'){if(m.lastChild&&!m.lastChild.classList.contains('mc-sep'))m.append(el('div','mc-sep'));continue;}
    const b=el('button','mc-op'+(o.peligro?' danger':''),o.txt);b.type='button';b.setAttribute('role','menuitem');b.tabIndex=-1;
    if(o.off)b.disabled=true;
    b.addEventListener('click',()=>{cierra();Promise.resolve().then(o.run).catch(err=>console.warn('menu contextual',err));});
    m.append(b);botones.push(b);
  }
  while(m.lastChild&&m.lastChild.classList.contains('mc-sep'))m.lastChild.remove();
  if(!botones.length)return;
  m.addEventListener('keydown',e=>{
    const i=botones.indexOf(document.activeElement),n=botones.length;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();botones[(i+(e.key==='ArrowDown'?1:-1)+n)%n].focus();}
    else if(e.key==='Home'){e.preventDefault();botones[0].focus();}
    else if(e.key==='End'){e.preventDefault();botones[n-1].focus();}
    else if(e.key==='Tab'){e.preventDefault();cierra();}
  });
  m.style.visibility='hidden';document.body.append(m);
  try{m.showPopover();}catch{m.remove();return;}
  const r=m.getBoundingClientRect(),W=innerWidth,H=innerHeight;   // dentro de la ventana: si no cabe a la derecha o abajo, se abre hacia el otro lado
  m.style.left=Math.max(4,Math.min(x,W-r.width-4))+'px';m.style.top=Math.max(4,y+r.height>H-4?y-r.height:y)+'px';m.style.visibility='';
  abierto={m,vuelve};botones[0].focus({preventScroll:true});
}
if(S){
  document.addEventListener('contextmenu',e=>{
    if(e.defaultPrevented||lkActivo()||document.querySelector('dialog[open]'))return;
    const t=e.target;if(!(t instanceof Element))return;
    if(t.closest('input,textarea,select,[contenteditable=""],[contenteditable="true"],.mc-menu'))return;   // campos y el propio menú: el nativo
    const sel=window.getSelection&&window.getSelection();
    if(sel&&!sel.isCollapsed&&String(sel).trim()){   // con texto seleccionado: «Copiar» nativo, salvo en una nota (máster): «Crear nota…» y «Copiar» (js/notas/crear-nota.js)
      const cn=window.__CrearNota;
      if(cn&&!esJug()&&cn.vale()){e.preventDefault();const txt=cn.texto(),previo=document.activeElement;abre(e.clientX,e.clientY,[{txt:'Crear nota con «'+(txt.length>28?txt.slice(0,27)+'…':txt)+'»…',run:()=>cn.abre()},{txt:'Copiar',run:()=>copia(String(sel).trim())}],()=>{try{if(previo&&previo.isConnected&&previo!==document.body)previo.focus({preventScroll:true});}catch{}});}
      return;
    }
    const jug=esJug();
    for(const [css,f,o] of PROVEEDORES){
      const fila=t.closest(css);if(!fila||(jug&&!(o&&o.jug)))continue;
      const enlace=t.closest('a[href]');if(enlace&&enlace!==fila&&fila.contains(enlace))return;   // un enlace dentro de la fila: el menú nativo (copiar la dirección)
      let opts;try{opts=f(fila,jug);}catch(err){console.warn('menu contextual',err);return;}
      if(!opts||!opts.length)return;
      e.preventDefault();
      const previo=document.activeElement;
      abre(e.clientX,e.clientY,opts,()=>{try{if(previo&&previo.isConnected&&previo!==document.body)previo.focus({preventScroll:true});}catch{}});
      return;
    }
  });
  // se cierra con Esc (y Esc no abre el menú de la app: ya lo ha atendido), con un clic fuera, al desplazarse, al cambiar de tamaño o al perder el foco la ventana
  window.addEventListener('keydown',e=>{if(abierto&&e.key==='Escape'){e.preventDefault();e.stopPropagation();cierra();}},true);
  window.addEventListener('pointerdown',e=>{if(abierto&&!abierto.m.contains(e.target))cierra();},true);
  window.addEventListener('wheel',()=>{if(abierto)cierra();},{passive:true,capture:true});
  window.addEventListener('resize',cierra);
  window.addEventListener('blur',cierra);
}
window.__MenuContextual={registra};
export {abre as menuContextualAbre,registra as menuContextualRegistra};
