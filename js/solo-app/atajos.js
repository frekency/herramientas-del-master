/* ===== Atajos globales (SOLO la app de escritorio; la pide js/nucleo/arranque.js con cargaSoloApp('atajos',{css:true})) =====
   Turno, escena, telón, silencio y crítico sin tener la app delante. Los registra el proceso principal (desktop/atajos.js: combinaciones de fábrica y cuáles se admiten) y avisa aquí de cuál se
   ha pulsado; aquí se hace con las funciones de siempre. Se eligen en el menú de Esc, «Atajos globales», y se guardan con los ajustes de este equipo, no en la cuenta. */
import {esc} from '../nucleo/utilidades-iniciales.js';
import {esJug} from '../nucleo/jugador.js';
import {lkActivo} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {acBloqueado} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {state} from '../combate/estado-combate.js';
import {esPer,next,prev,toast} from '../combate/combate.js';
import {mesaEst,mesaSonidoGen,mesaSonidoPon,mesaTelon,mesaViva1,mesaVivaEdita,MS} from '../mesa/mesa-estudio.js';

const A=window.__AppShell&&window.__AppShell.atajos;
const abiertas=()=>mesaEst.abiertas||[];
const pausado=()=>lkActivo()||acBloqueado()||esJug();
const enMarcha=()=>state.active||esPer();
/* la escena guardada siguiente (o anterior) a la que enseña la ventana que se prepara o, si está cerrada, la primera abierta. Da la vuelta al llegar al final */
const PUESTA=new Map();   // ventana → la última que se puso con el atajo (dos escenas pueden llamarse igual)
function escena(d){
  const L=abiertas(),n=L.includes(MS.vent)?MS.vent:L[0];if(!n){toast('No hay ninguna ventana de mesa abierta');return;}
  if(window.__Mandos)window.__Mandos.carga();   // las escenas guardadas, si aún no se han leído
  if(!MS.pl.length){toast('No tienes ninguna escena guardada');return;}
  const v=mesaViva1(n),nom=p=>p.esc.nombre||p.nombre;let i=v?MS.pl.findIndex(p=>p.id===PUESTA.get(n)&&nom(p)===v.nombre):-1;if(i<0&&v)i=MS.pl.findIndex(p=>nom(p)===v.nombre);
  const p=MS.pl[i<0?(d>0?0:MS.pl.length-1):(i+d+MS.pl.length)%MS.pl.length];
  if(mesaVivaEdita(n,null,{...JSON.parse(JSON.stringify(p.esc)),nombre:nom(p)})){PUESTA.set(n,p.id);toast('En la mesa: '+p.nombre,2500);}
}
const HACE={
  turno:['Turno siguiente',()=>enMarcha()?next():toast('No hay ningún combate en marcha')],
  turnoatras:['Turno anterior',()=>enMarcha()?prev():toast('No hay ningún combate en marcha')],
  escena:['Escena guardada siguiente',()=>escena(1)],
  escenaatras:['Escena guardada anterior',()=>escena(-1)],
  telon:['Telón, en todas las ventanas',()=>abiertas().length?mesaTelon('todas'):toast('No hay ninguna ventana de mesa abierta')],
  mudo:['Silencio de la mesa',()=>{const m=!mesaSonidoGen().mudo;mesaSonidoPon({mudo:m});toast(m?'Mesa en silencio':'La mesa vuelve a sonar',2500);}],
  critico:['¡Crítico! en la mesa',()=>{if(window.__Momentos)window.__Momentos.accion('critico');}],
};
function hace(k){if(pausado()||!Object.hasOwn(HACE,k))return;HACE[k][1]();}

/* ---------- el diálogo ---------- */
const NOM={Control:'Ctrl',Alt:'Alt',Shift:'Mayús',Super:'Windows',Right:'→',Left:'←',Up:'↑',Down:'↓',PageDown:'AvPág',PageUp:'RePág',Home:'Inicio',End:'Fin',Insert:'Insertar',Space:'Espacio'};
const bonito=t=>t?t.split('+').map(x=>NOM[x]||x.replace(/^num/,'Num ')).join(' + '):'Sin atajo';
/* la tecla de un evento, con el nombre que usa Electron; '' si es solo un modificador o no vale. Por su posición (code): con Mayús o AltGr, «key» cambia */
function deEvento(e){
  const c=e.code||'',k=/^Key[A-Z]$/.test(c)?c.slice(3):/^Digit\d$/.test(c)?c.slice(5):/^F\d+$/.test(c)?c:/^Numpad\d$/.test(c)?'num'+c.slice(6):/^Arrow/.test(c)?c.slice(5):['PageDown','PageUp','Home','End','Insert','Space'].includes(c)?c:'';
  return k?[e.ctrlKey&&'Control',e.altKey&&'Alt',e.shiftKey&&'Shift',e.metaKey&&'Super',k].filter(Boolean).join('+'):'';
}
const MAL={modificadores:'Esa combinación la usan otros programas. Prueba con dos de Ctrl, Alt y Mayús, o con F13 a F24.',altgr:'Ctrl + Alt con una letra o un número es AltGr, y escribe símbolos. Añade Mayús o usa otra tecla.',tecla:'Esa tecla no se puede usar.',repetida:'Esa combinación ya la tiene otra acción.'};
let abierto=false;
async function abre(){
  if(abierto||!A)return;abierto=true;let C=await A.leer(),capta='',mal='';
  if(!C){abierto=false;return;}
  const d=document.createElement('dialog');d.className='ask at-dlg';d.setAttribute('aria-labelledby','at-t');document.body.append(d);
  const pinta=foco=>{
    d.innerHTML='<h2 id="at-t">Atajos globales</h2><p class="pcsub">Funcionan aunque estés en otro programa, mientras la app esté abierta. En un Stream Deck, usa su acción de tecla rápida con la misma combinación.</p>'
      +'<label class="chk"><input type="checkbox" data-at="on"'+(C.on?' checked':'')+'> Activar los atajos en este equipo</label>'
      +'<ul class="at-l">'+Object.entries(HACE).map(([k,[n]])=>'<li><span>'+esc(n)+(C.on&&C.ocupadas.includes(k)?'<small class="at-mal">Ya la usa otro programa: elige otra</small>':'')+'</span><button type="button" class="btn at-k'+(capta===k?' primary':'')+'" data-at="capta" data-k="'+k+'" aria-label="'+esc(n+': '+bonito(C.teclas[k])+'. Cambiar')+'">'+esc(capta===k?'Pulsa las teclas…':bonito(C.teclas[k]))+'</button>'
        +'<button type="button" class="btn ghost sm" data-at="quita" data-k="'+k+'" aria-label="Quitar el atajo de '+esc(n)+'"'+(C.teclas[k]?'':' disabled')+'>✕</button></li>').join('')+'</ul>'
      +'<p class="at-mal" role="status">'+esc(mal)+'</p><div class="inline askrow"><button type="button" class="btn ghost" data-at="fabrica">Volver a los de fábrica</button><button type="button" class="btn primary" data-at="x">Listo</button></div>';
    const f=foco&&d.querySelector(foco);if(f)f.focus();
  };
  const guarda=async(x,foco)=>{const r=await A.guardar({on:C.on,teclas:C.teclas,...x});if(r)C=r;pinta(foco);};
  const suelta=()=>{if(capta){capta='';A.pausa(false);}};
  d.addEventListener('click',e=>{const b=e.target.closest('button[data-at]');if(!b)return;const a=b.dataset.at,k=b.dataset.k,sel='[data-at="capta"][data-k="'+k+'"]';mal='';
    if(a==='x'){d.close();return;}
    if(a==='capta'){const era=capta;suelta();if(era!==k){capta=k;A.pausa(true);}pinta(sel);}   // en pausa: si no, la combinación que ya está puesta no llegaría aquí
    else{suelta();if(a==='quita')guarda({teclas:{...C.teclas,[k]:''}},sel);else if(a==='fabrica')guarda({teclas:{}},'[data-at="fabrica"]');}});
  d.addEventListener('change',e=>{if(e.target.dataset.at==='on'){suelta();mal='';guarda({on:e.target.checked},'[data-at="on"]');}});
  d.addEventListener('keydown',async e=>{
    if(!capta)return;const k=capta,sel='[data-at="capta"][data-k="'+k+'"]';
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();suelta();pinta(sel);return;}
    if(e.key==='Tab'&&!e.ctrlKey&&!e.altKey)return;
    e.preventDefault();e.stopPropagation();if(e.repeat||['Control','Alt','Shift','Meta','AltGraph'].includes(e.key))return;
    const r=await A.revisa(deEvento(e)||'?'),err=!r.ok?r.error:Object.entries(C.teclas).some(([o,t])=>o!==k&&t===r.tecla)?'repetida':'';
    if(capta!==k)return;
    if(err){mal=MAL[err]||MAL.tecla;pinta(sel);return;}
    mal='';suelta();guarda({teclas:{...C.teclas,[k]:r.tecla}},sel);
  });
  d.addEventListener('close',()=>{suelta();d.remove();abierto=false;});
  pinta();d.showModal();
}
function inicia(){
  if(!A||window.__Atajos)return;
  A.alPulsar(hace);window.__Atajos={abre,hace};
}
export {inicia,abre,hace,bonito,deEvento};
