import '../puzles/puzles.js';   // cadena de evaluación (js/main.js): va tras los Puzles
import {lkActivo,lkBloquear} from './descansos-bloqueo-y-aspecto.js';
import {acBloqueado} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {toast} from '../combate/combate.js';
import {esJug} from './jugador.js';
import {sesAbre,simHTML,simImporta} from '../campana/sesiones-y-reloj.js';
import {cioAbre,cioRevisa} from '../campana/campana-io.js';
/* ---------- menú de la app de escritorio (Esc) ----------
   La app va a pantalla completa y sin barra de título, así que no hay una «X» que pulsar: Esc abre este menú con lo básico (volver, bloquear, pantalla
   completa o ventana, tamaño de la interfaz, pantalla encendida, ventana de mesa al iniciar y cerrar la app). Solo existe en la app de escritorio (window.__AppShell); en la web, Esc se queda como estaba.
   Esc ya lo usan casi todas las capas de la interfaz (cerrar un modal, la búsqueda, un libro, la bandeja de dados…) y cada una lo resuelve por su cuenta, sin
   avisar. Por eso el menú sale solo cuando NINGUNA reaccionó: ni había un diálogo o una confirmación abierta, ni nadie llamó a preventDefault, ni cambió nada de
   la página en ese mismo pulso (MutationObserver; el fondo animado no cuenta). Así, Esc sigue cerrando lo que había y, con la pantalla «limpia», abre el menú.
   Para añadir una opción: una entrada más en opciones() (botón: txt, tecla opcional, peligro, run; o tipo:'interruptor' con alterna(); o tipo:'zoom'; los dos últimos no cierran el menú). */
const S=window.__AppShell;
let menu=null;   // el diálogo abierto, o null
/* ¿hay menú abierto? No se fía solo del evento «close» (si no llega, el menú quedaría «abierto» para siempre y Esc dejaría de funcionar): mira el propio diálogo */
const vivo=()=>{if(menu&&!(menu.d.isConnected&&menu.d.open)){try{menu.d.remove();}catch{}menu=null;}return !!menu;};
const pct=z=>Math.round((Number(z)||1)*100)+' %';
const opciones=(full,aj)=>[
  {txt:'Volver a la app',tecla:'Esc',run:()=>{}},
  {txt:'Bloquear la pantalla',tecla:'Ctrl+Mayús+L',run:()=>lkBloquear()},
  {txt:full?'Salir de pantalla completa':'Pantalla completa',tecla:'F11',run:()=>{try{S.pantalla.alternar();}catch{}}},
  ...(S.ajustes?[
    {tipo:'zoom',txt:'Tamaño de la interfaz',tecla:'Ctrl + / −',valor:aj.zoom},
    {tipo:'interruptor',txt:'Mantener la pantalla encendida',valor:aj.despierto,alterna:v=>S.ajustes.despierto(v)},
    {tipo:'interruptor',txt:'Abrir la ventana de mesa al iniciar',valor:aj.mesa,alterna:v=>S.ajustes.mesa(v)},
  ]:[]),
  ...(window.__Atajos&&!esJug()?[{txt:'Atajos globales…',run:()=>window.__Atajos.abre()}]:[]),
  {txt:'Cerrar la aplicación',tecla:'Ctrl+Q',peligro:true,run:()=>{try{S.salir();}catch{}}},
];
const accion=o=>{menu&&menu.cierra();o.run();};
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n;};
const boton=(txt,cls)=>{const b=el('button','btn'+(cls?' '+cls:''));b.type='button';b.append(el('span',null,txt));return b;};
const tecla=t=>{const k=el('span','me-tecla noi18n',t);k.setAttribute('aria-hidden','true');return k;};
async function abre(){
  if(vivo())return;
  let full=true,aj={zoom:1,despierto:false,mesa:true};
  try{full=!!(await S.pantalla.estado());}catch{}
  try{if(S.ajustes)aj=(await S.ajustes.leer())||aj;}catch{}
  if(vivo())return;
  const d=el('dialog','ask menu-esc');d.setAttribute('aria-labelledby','me-t');
  const h=el('h2','me-t','Herramientas del Máster');h.id='me-t';
  const lista=el('div','me-lista');lista.setAttribute('role','group');lista.setAttribute('aria-labelledby','me-t');
  let ponZoom=()=>{};
  for(const o of opciones(full,aj)){
    if(o.tipo==='zoom'){   // fila con tres botones: alejar, tamaño actual (vuelve al 100 %) y acercar; no cierra el menú
      const fila=el('div','me-fila');fila.setAttribute('role','group');fila.setAttribute('aria-label',o.txt);
      const mas=boton('+'),menos=boton('−'),mid=boton(pct(o.valor));
      menos.setAttribute('aria-label','Alejar');mas.setAttribute('aria-label','Acercar');mid.setAttribute('aria-label','Volver al tamaño real');
      mid.classList.add('me-zoom');
      const cambia=async dir=>{try{ponZoom(await S.ajustes.zoom(dir));}catch{}};
      ponZoom=z=>{mid.firstChild.textContent=pct(z);};
      menos.addEventListener('click',()=>cambia(-1));mid.addEventListener('click',()=>cambia(0));mas.addEventListener('click',()=>cambia(1));
      fila.append(el('span','me-etq',o.txt),menos,mid,mas);lista.append(fila);continue;
    }
    if(o.tipo==='interruptor'){   // alterna y se queda abierto, con el estado a la vista
      const b=boton(o.txt),est=el('span','me-tecla noi18n');
      const pinta=v=>{est.textContent=v?'Sí':'No';b.setAttribute('aria-pressed',String(!!v));};
      pinta(o.valor);b.append(est);
      b.addEventListener('click',async()=>{try{pinta(await o.alterna(b.getAttribute('aria-pressed')!=='true'));}catch{}});
      lista.append(b);continue;
    }
    const b=boton(o.txt,o.peligro?'danger':'');
    if(o.tecla)b.append(tecla(o.tecla));
    b.addEventListener('click',()=>accion(o));
    lista.append(b);
  }
  const uso=el('p','me-uso');uso.setAttribute('aria-live','off');   // «Uso»: memoria y CPU de la app, para vigilar cómo va en un equipo justo; se refresca mientras el menú está abierto
  const midePon=async()=>{try{const r=S.ajustes&&S.ajustes.rendimiento?await S.ajustes.rendimiento():null;if(r)uso.textContent='Uso: '+r.memMB+' MB · CPU '+r.cpu+' % · '+r.procesos+' procesos';}catch{}};
  midePon();const medidor=setInterval(()=>{if(d.isConnected)midePon();else clearInterval(medidor);},2000);
  d.append(h,uso,lista);
  const botones=[...lista.querySelectorAll('button')];
  botones[0].autofocus=true;   // el foco empieza en la opción segura, como en las confirmaciones
  d.addEventListener('keydown',e=>{   // flechas y Inicio/Fin entre las opciones
    const i=botones.indexOf(document.activeElement);
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();botones[(i+(e.key==='ArrowDown'?1:-1)+botones.length)%botones.length].focus();}
    else if(e.key==='Home'){e.preventDefault();botones[0].focus();}
    else if(e.key==='End'){e.preventDefault();botones[botones.length-1].focus();}
  });
  d.addEventListener('click',e=>{if(e.target===d)cierra();});   // clic fuera de la caja
  d.addEventListener('close',()=>{d.remove();if(menu&&menu.d===d)menu=null;});
  const cierra=()=>{try{d.close();}catch{}d.remove();if(menu&&menu.d===d)menu=null;};
  menu={d,cierra,ponZoom:z=>ponZoom(z)};
  document.body.append(d);
  try{d.showModal();}catch{cierra();}
}
// Ctrl/Cmd + «+», «-», «0» los atiende el proceso principal; aquí solo se avisa del tamaño resultante (y se actualiza el menú si está abierto)
if(S&&S.ajustes&&S.ajustes.onZoom)S.ajustes.onZoom(z=>{if(vivo())menu.ponZoom(z);else toast('Tamaño de la interfaz: '+pct(z),1800);});
/* ¿hay algo que ya use Esc? Un diálogo abierto (salvo el del acceso obligatorio, que sin sesión es la única pantalla), la confirmación flotante (#cpop; los avisos «toast» también son popovers y no cuentan), o escribiendo en un campo con texto */
function ocupado(e){
  const abiertos=[...document.querySelectorAll('dialog[open]')].filter(x=>!(x.id==='acctmodal'&&typeof acBloqueado==='function'&&acBloqueado()));
  if(abiertos.length||lkActivo())return true;
  try{if(document.querySelector('#cpop:popover-open'))return true;}catch{}
  const t=e.target;
  return !!(t instanceof Element&&t.matches('input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=range]):not([type=color]),textarea,[contenteditable=""],[contenteditable="true"]')&&(t.value||t.textContent||'').length);
}
if(S&&S.pantalla&&S.salir){
  window.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||e.repeat||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented||vivo()||ocupado(e))return;
    const fondo=document.getElementById('fondo');
    const vistos=[];
    const obs=new MutationObserver(rs=>vistos.push(...rs));   // los registros se entregan al acabar cada oyente (microtarea): se acumulan aquí
    obs.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeOldValue:true,characterData:true});
    setTimeout(()=>{   // al terminar de repartirse el evento: si nadie lo atendió, es para el menú
      // un atributo que se reescribe con el mismo valor (o que se quita y se pone) no es un cambio: varios cierres de modales lo hacen aunque no haya nada abierto
      const cambios=[...vistos,...obs.takeRecords()].filter(r=>!(fondo&&fondo.contains(r.target))&&!(r.type==='attributes'&&r.oldValue===r.target.getAttribute(r.attributeName)));
      obs.disconnect();
      if(!e.defaultPrevented&&!cambios.length&&!vivo()&&!ocupado(e))abre();
    },0);
  },true);
}
/* ---------- soltar archivos sobre la app (solo escritorio) ----------
   Un .json de sesión (formato hdm-sesion) soltado en cualquier parte abre el diálogo de importar con el archivo ya puesto y lo importa, igual que «Importar sesión
   desde un archivo»; uno de campaña (hdm-campana) abre el suyo y enseña qué entraría. Sin esto, Electron intentaría navegar al archivo. Lo que ya gestione su propio soltar (por ejemplo, las imágenes de la mesa) no se toca.
   Solo el máster y con la pantalla desbloqueada; cualquier otro archivo se ignora con un aviso. */
if(S){
  const conArchivos=e=>!!(e.dataTransfer&&[...(e.dataTransfer.types||[])].includes('Files'));
  window.addEventListener('dragover',e=>{if(conArchivos(e)&&!e.defaultPrevented)e.preventDefault();});
  window.addEventListener('drop',async e=>{
    if(!conArchivos(e)||e.defaultPrevented)return;
    e.preventDefault();
    if(lkActivo()||document.querySelector('dialog[open]:not(#sesmodal)'))return;
    const f=[...e.dataTransfer.files].find(x=>/\.json$/i.test(x.name)||x.type==='application/json');
    if(!f){toast('Solo se pueden soltar sesiones o campañas en formato .json');return;}
    if(esJug()){toast('Importar es cosa del máster');return;}
    let camp=false;try{camp=/"formato"\s*:\s*"hdm-campana"/.test(await f.slice(0,4000).text());}catch{}   // el formato va al principio del archivo
    if(camp)cioAbre();else sesAbre('Importar sesión',simHTML());
    const fi=document.getElementById(camp?'cio-file':'sim-file');
    try{const dt=new DataTransfer();dt.items.add(f);fi.files=dt.files;}catch{toast('No se ha podido leer el archivo');return;}
    if(camp)cioRevisa();else simImporta();
  });
}
export {abre as menuEscritorioAbre};
