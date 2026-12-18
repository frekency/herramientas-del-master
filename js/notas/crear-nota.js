import {CP} from '../campana/campana-datos.js';
import {cpNew} from '../campana/sesion-en-juego.js';
import {esJug} from '../nucleo/jugador.js';
import {toast} from '../combate/combate.js';
import {relRefresca} from './relaciones.js';
import {esc} from '../nucleo/utilidades-iniciales.js';
/* ---------- crear una nota desde un texto seleccionado (vale en la app y en la web; solo el máster) ----------
   Se selecciona un texto (un nombre: «Euterpe», «Faro Viejo») en una nota, en La Crónica o en una nota del tablero, y aparece junto a la selección el botón
   «Crear nota» (también Alt+Mayús+N y, en la app, el clic derecho). Se elige el tipo y la nota queda creada con ese nombre; si el texto estaba en un campo de
   texto, pasa a ser un [[enlace]] a la nota nueva. Si ya existe una nota con ese nombre no se duplica: solo se enlaza. Lo mismo vale para un [[enlace]]
   sin destino: pulsarlo pregunta el tipo y crea la nota (crearNotaDialogo). */
const TIPOS=['npc','lugar','tienda','mision','puzzle','nota'];
let ultimo='npc';
const ZONAS='#cp-det,#view-cronica,.tn-txt';
const valeTxt=t=>{t=String(t||'').trim();return t.length>=2&&t.length<=120&&!/\n/.test(t);};

/* la selección que se puede convertir en nota: {texto, rect, ta?, start?, end?} o null */
function seleccion(){
  if(esJug())return null;
  const a=document.activeElement;
  if(a&&a.tagName==='TEXTAREA'&&a.closest(ZONAS)&&a.selectionStart!==a.selectionEnd){
    const t=a.value.slice(a.selectionStart,a.selectionEnd);
    return valeTxt(t)?{texto:t.trim(),ta:a,start:a.selectionStart,end:a.selectionEnd,rect:a.getBoundingClientRect()}:null;
  }
  const s=window.getSelection&&window.getSelection();if(!s||s.isCollapsed||!s.rangeCount)return null;
  const r=s.getRangeAt(0),n=r.commonAncestorContainer,el=n.nodeType===1?n:n.parentElement;
  if(!el||!el.closest(ZONAS)||el.closest('input,textarea,select,button,dialog'))return null;
  const t=String(s);return valeTxt(t)?{texto:t.trim(),rect:r.getBoundingClientRect()}:null;
}

/* pregunta nombre y tipo y crea la nota. o: {ta,start,end,texto} para enlazar el texto seleccionado. Devuelve la nota (nueva o la que ya había) o null */
function crearNotaDialogo(nombre,o={}){
  return new Promise(res=>{
    if(esJug()){res(null);return;}
    const d=document.createElement('dialog');d.className='ask crn';d.setAttribute('aria-labelledby','crn-t');
    d.innerHTML=`<form><p class="askt" id="crn-t">${esc(T('Crear una nota'))}</p>
      <input type="text" class="askin" maxlength="120" autocomplete="off" aria-label="${esc(T('Nombre de la nota'))}" value="${esc(String(nombre||'').trim())}">
      <div class="crn-tipos" role="radiogroup" aria-label="${esc(T('Tipo'))}">${TIPOS.map(t=>`<label class="crn-tipo"><input type="radio" name="crn-tipo" value="${t}"${t===ultimo?' checked':''}><span>${esc(T(Notas.SING[t]))}</span></label>`).join('')}</div>
      ${o.ta?`<label class="crn-chk"><input type="checkbox" checked> <span>${esc(T('Enlazar el texto seleccionado con [[ ]]'))}</span></label>`:''}
      <p class="pcsub crn-ya" hidden></p>
      <div class="inline askrow"><button type="button" class="btn ghost" data-no>${esc(T('Cancelar'))}</button><button type="submit" class="btn primary">${esc(T('Crear'))}</button></div></form>`;
    const f=d.querySelector('form'),inp=d.querySelector('.askin'),ya=d.querySelector('.crn-ya'),chk=d.querySelector('.crn-chk input');
    let hecho=false;const fin=v=>{if(hecho)return;hecho=true;res(v);try{d.close();}catch{}d.remove();};
    const existe=()=>Notas.porNombre(CP,inp.value);
    inp.addEventListener('input',()=>{const x=existe();ya.hidden=!x;if(x)ya.textContent=`Ya existe «${x.nombre}» (${Notas.SING[x.tipo]||'nota'}): no se duplica, solo se enlaza.`;});
    d.querySelector('[data-no]').addEventListener('click',()=>fin(null));
    d.addEventListener('cancel',()=>fin(null));
    f.addEventListener('submit',e=>{
      e.preventDefault();
      const nom=inp.value.trim().slice(0,120);if(!nom){inp.focus();return;}
      const tipo=(d.querySelector('input[name=crn-tipo]:checked')||{}).value||'nota';ultimo=tipo;
      let it=existe(),nueva=false;
      if(!it){it=cpNew(tipo,nom);nueva=true;}
      if(o.ta&&chk&&chk.checked&&o.ta.isConnected&&o.ta.value.slice(o.start,o.end).trim()===String(o.texto).trim()){   // el texto sigue donde estaba
        const sel=o.ta.value.slice(o.start,o.end),lim=sel.length-sel.trimStart().length,fin2=sel.trimEnd().length,visible=sel.slice(lim,fin2);
        const nuevo=visible.toLowerCase()===it.nombre.toLowerCase()?`[[${it.nombre}]]`:`[[${it.nombre}|${visible}]]`;
        o.ta.setRangeText(nuevo,o.start+lim,o.start+fin2,'end');
        o.ta.dispatchEvent(new Event('input',{bubbles:true}));
      }
      try{relRefresca();}catch{}
      toast(nueva?`${T('Nota creada')}: «${it.nombre}» (${T(Notas.SING[it.tipo])})`:`${T('Ya existía')}: «${it.nombre}»`);
      fin(it);
    });
    document.body.append(d);try{d.showModal();}catch{fin(null);return;}
    inp.dispatchEvent(new Event('input'));inp.focus();inp.select();
  });
}
function abreDesdeSeleccion(){const s=seleccion();if(!s)return Promise.resolve(null);ocultaBtn();return crearNotaDialogo(s.texto,s.ta?{ta:s.ta,start:s.start,end:s.end,texto:s.texto}:{});}

/* el botón junto a la selección */
let btn=null,px=0,py=0;
const ocultaBtn=()=>{if(btn)btn.hidden=true;};
function pinta(){
  const s=seleccion();
  if(!s){ocultaBtn();return;}
  if(!btn){
    btn=document.createElement('button');btn.type='button';btn.className='crn-btn btn sm';btn.textContent=T('Crear nota');btn.title=T('Crear una nota con este texto (Alt+Mayús+N)');
    btn.addEventListener('mousedown',e=>e.preventDefault());   // que no se pierda la selección al pulsar
    btn.addEventListener('click',()=>{abreDesdeSeleccion();});
    document.body.append(btn);
  }
  btn.hidden=false;
  const w=btn.offsetWidth,h=btn.offsetHeight;
  let x=s.ta?px||s.rect.left+20:s.rect.right,y=s.ta?py||s.rect.top:s.rect.bottom;   // en un campo, donde se soltó el ratón; en texto pintado, bajo la selección
  x=Math.max(8,Math.min(x,innerWidth-w-8));y=Math.max(8,Math.min(y+10,innerHeight-h-8));
  btn.style.left=Math.round(x)+'px';btn.style.top=Math.round(y)+'px';
}
document.addEventListener('pointerup',e=>{px=e.clientX;py=e.clientY;setTimeout(pinta,0);},true);
document.addEventListener('keyup',e=>{if(e.shiftKey||e.key==='Shift'||e.key.startsWith('Arrow')||(e.ctrlKey&&e.key.toLowerCase()==='a'))setTimeout(()=>{px=py=0;pinta();},0);},true);
document.addEventListener('selectionchange',()=>{if(btn&&!btn.hidden&&!seleccion())ocultaBtn();});
addEventListener('scroll',ocultaBtn,true);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){ocultaBtn();return;}
  if(e.altKey&&e.shiftKey&&!e.ctrlKey&&!e.metaKey&&e.code==='KeyN'&&seleccion()){e.preventDefault();abreDesdeSeleccion();}
},true);
window.__CrearNota={vale:()=>!!seleccion(),abre:abreDesdeSeleccion,texto:()=>{const s=seleccion();return s?s.texto:'';},pregunta:crearNotaDialogo};
export {crearNotaDialogo,abreDesdeSeleccion};
