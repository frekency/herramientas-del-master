import './ficha-ventanas.js';
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import {fold} from '../compendio/conjuros-datos.js';
import {_set_pjModo,pjSel} from './personajes-motor.js';
import {pjCommit,pjGet} from './personajes.js';
import {pjModal} from './ficha-ventanas.js';
import {compFind} from '../compendio/bestiario.js';
/* ---------- libros del inventario: se consultan y se escriben ----------
   Un libro es un objeto del inventario de la categoría «Libro» (compendio o «+ Nuevo objeto»; también el «Libro» del Manual del Jugador: pjEsLibro, en ficha-inventario.js). Lo escrito vive en
   f.libros[id del objeto] = [{id,t,x}] (ficha-core), no dentro del inventario: así escribir no es una propuesta al máster por cada línea (grupo «texto»).
   Lo lee y escribe quien lo lleva en el inventario; escribir pide una pluma (Ficha.tienePluma), consultar y borrar una entrada no.
   La ventana (#pjmodal) tiene dos páginas: el índice con buscador y la entrada abierta, que se lee, se corrige o se borra. */
var PJLIB={id:'',ent:'',ed:false,borrar:false};   // libro abierto, entrada abierta, si se está escribiendo/corrigiendo y si se pide confirmar el borrado
const SIN_PLUMA='Para escribir necesitas una pluma en tu inventario. Leer no la necesita.';
function pjLibroHTML(){
  const s=pjGet(pjSel),it=s&&s.f.inventario.find(i=>i.id===PJLIB.id);
  if(!it)return '<p class="pcsub">'+esc(T('Este libro ya no está en tu inventario.'))+'</p><div class="pjrow"><button type="button" class="btn" data-act="pjclose">'+esc(T('Cerrar'))+'</button></div>';
  const f=s.f,L=f.libros[it.id]||[],pluma=Ficha.tienePluma(f),sel=L.find(e=>e.id===PJLIB.ent),dis=pluma?'':' disabled title="'+esc(T(SIN_PLUMA))+'"';
  const fila=e=>'<li data-pjlibtx="'+esc(fold(e.t+' '+e.x))+'"><button type="button" class="pjlib-e'+(sel===e&&!PJLIB.ed?' on':'')+'" data-act="pjlibsel" data-id="'+esc(e.id)+'" aria-pressed="'+(sel===e&&!PJLIB.ed)+'"><b class="noi18n">'+esc(e.t)+'</b>'
    +(e.x?'<small class="pcsub noi18n">'+esc(e.x.replace(/\s+/g,' ').slice(0,70))+'</small>':'')+'</button></li>';
  const indice='<div class="pjlib-ind"><div class="pjrow"><input type="search" id="pjlib-q" data-pjlibq maxlength="80" placeholder="'+esc(T('Buscar en el libro'))+'" aria-label="'+esc(T('Buscar en el libro'))+'"'+(L.length?'':' disabled')+'>'
    +'<button type="button" class="btn primary" data-act="pjlibnueva"'+dis+'>+ '+esc(T('Nueva entrada'))+'</button></div>'
    +(L.length?'<ul class="pjlib-l">'+L.map(fila).join('')+'</ul><p class="pcsub pjlib-sin" hidden>'+esc(T('Nada coincide con la búsqueda.'))+'</p>'+(window.__Tomo?'<div class="pjrow"><button type="button" class="btn sm" data-act="pjlibpdf">Guardar en PDF…</button></div>':''):'<p class="pcsub">'+esc(T('Todavía no hay nada escrito.'))+'</p>')+'</div>';
  let pag;
  if(PJLIB.ed){const e=PJLIB.ent&&sel;
    pag='<div class="pjlib-pag"><label>'+esc(T('Título'))+'<input id="pjlib-t" maxlength="80" value="'+esc(e?e.t:'')+'" placeholder="'+esc(T('Una canción, un recuerdo, un hechizo…'))+'"></label>'
      +'<label>'+esc(T('Texto'))+'<textarea id="pjlib-x" class="pjlib-x" maxlength="'+Ficha.MAX_X_LIBRO+'">'+esc(e?e.x:'')+'</textarea></label>'
      +'<div class="pjrow"><button type="button" class="btn primary" data-act="pjlibguardar">'+esc(T('Guardar'))+'</button><button type="button" class="btn ghost" data-act="pjlibcancelar">'+esc(T('Cancelar'))+'</button></div></div>';}
  else if(sel)
    pag='<div class="pjlib-pag"><h3 class="noi18n">'+esc(sel.t)+'</h3><div class="pjlib-txt noi18n">'+(sel.x?esc(sel.x):'<span class="pcsub">'+esc(T('Sin texto todavía.'))+'</span>')+'</div>'
      +(PJLIB.borrar?'<div class="pjrow"><span>'+esc(T('¿Borrar esta entrada?'))+'</span><button type="button" class="btn danger" data-act="pjlibborrar">'+esc(T('Sí, borrar'))+'</button><button type="button" class="btn ghost" data-act="pjlibcancelar">'+esc(T('No'))+'</button></div>'
        :'<div class="pjrow"><button type="button" class="btn"'+dis+' data-act="pjlibeditar">'+esc(T('Corregir'))+'</button><button type="button" class="btn danger" data-act="pjlibpreborrar">'+esc(T('Borrar'))+'</button></div>')+'</div>';
  else pag='<div class="pjlib-pag"><p class="pcsub">'+esc(T(L.length?'Elige una entrada del índice.':'Escribe la primera entrada con «Nueva entrada».'))+'</p></div>';
  return '<div class="pjlib">'+indice+pag+'</div>'+(pluma?'':'<p class="pcsub pjlib-aviso">'+esc(T(SIN_PLUMA))+'</p>');
}
function pjLibroAbrir(id){
  const s=pjGet(pjSel),it=s&&s.f.inventario.find(i=>i.id===id);if(!it)return;
  PJLIB={id,ent:'',ed:false,borrar:false};_set_pjModo('libro');pjModal(it.n,pjLibroHTML());
}
const pjLibroPinta=()=>{const m=$('#pjmodal'),b=$('#pjm-body');if(m&&b&&!m.hidden)b.innerHTML=pjLibroHTML();};
/* Acciones data-act de la ventana (las despacha js/nucleo/acciones.js); b = el botón pulsado */
function pjLibroAcc(act,b){
  if(act==='pjlibpdf'&&b.dataset.n){const x=compFind('objetos',b.dataset.n);if(x&&window.__Tomo)window.__Tomo.libro({titulo:x.n,autor:'',ents:x.pag});return;}   // un libro ya escrito del compendio
  const s=pjGet(pjSel);if(!s)return;
  if(act==='pjlibpdf'){const it=s.f.inventario.find(i=>i.id===PJLIB.id);if(it&&window.__Tomo)window.__Tomo.libro({titulo:it.n,autor:s.f.nombre||'',ents:s.f.libros[it.id]||[]});return;}   // solo la app (js/solo-app/tomo.js)
  if(act==='pjlibabrir')return pjLibroAbrir(b.dataset.id);
  if(act==='pjlibsel'){PJLIB={...PJLIB,ent:b.dataset.id,ed:false,borrar:false};}
  else if(act==='pjlibnueva'){PJLIB={...PJLIB,ent:'',ed:true,borrar:false};}
  else if(act==='pjlibeditar'){PJLIB={...PJLIB,ed:true,borrar:false};}
  else if(act==='pjlibcancelar'){PJLIB={...PJLIB,ed:false,borrar:false};}
  else if(act==='pjlibpreborrar'){PJLIB={...PJLIB,borrar:true};}
  else if(act==='pjlibborrar'){const r=Ficha.libroBorrar(s.f,PJLIB.id,PJLIB.ent);if(!pjCommit(r,s))return;PJLIB={...PJLIB,ent:'',borrar:false};}
  else if(act==='pjlibguardar'){
    const r=Ficha.libroEscribir(s.f,PJLIB.id,{id:PJLIB.ent||undefined,t:($('#pjlib-t')||{}).value,x:($('#pjlib-x')||{}).value});
    if(!pjCommit(r,s))return;   // sin pluma, sin título o libro lleno: la puerta avisa y lo escrito se queda en pantalla
    PJLIB={...PJLIB,ent:r.id,ed:false,borrar:false};}
  else return;
  pjLibroPinta();
}
/* el buscador filtra el índice sin repintar (no pierde el foco) */
document.addEventListener('input',e=>{
  const el=e.target;if(!el.dataset||el.dataset.pjlibq===undefined)return;
  const q=fold(el.value),ul=el.closest('.pjlib-ind');if(!ul)return;let hay=0;
  for(const li of ul.querySelectorAll('.pjlib-l>li')){const v=!q||li.dataset.pjlibtx.includes(q);li.hidden=!v;if(v)hay++;}
  const sin=ul.querySelector('.pjlib-sin');if(sin)sin.hidden=!!hay;
});
export {pjLibroHTML,pjLibroAbrir,pjLibroAcc};
