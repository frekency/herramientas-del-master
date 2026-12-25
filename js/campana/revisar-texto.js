import '../generadores/minijuegos.js';   // cadena de evaluación (js/main.js): va tras los Minijuegos y antes de menu-escritorio
import {esc} from '../nucleo/utilidades-iniciales.js';
import {esJug} from '../nucleo/jugador.js';
import {SB,SB_USER} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {toast} from '../combate/combate.js';
import {avisos,diferencias,junta,pide,trocea} from './revisar-partes.js';
/* ---------- «Revisar»: un repaso de Claude a lo que escribe el máster ----------
   El máster escribe en bruto y se guarda como siempre. Si quiere, al entrar en un texto largo tiene debajo el botón «Revisar»: ve la propuesta con lo que cambia y la acepta o la descarta.
   Nunca es automático y el guardado no depende de esto. La clave está en la función de Supabase «revisar-texto» (supabase/README-funciones.md); sin ella, el diálogo dice qué falta.
   Para que otro campo lo tenga, basta con añadirlo a CAMPOS. */
const CAMPOS='#cp-det textarea[data-cpf]:not([data-cpf="campos.equipo"]),#cp-det textarea[data-cpesc],#ses-res';
const MAX=20000,MODOS=[['redactar','Redactar bien'],['corregir','Solo erratas']];
const SIN='Falta conectar la revisión: hay que desplegar la función «revisar-texto» en Supabase y guardar allí la clave de Anthropic. Los pasos están en supabase/README-funciones.md.';
const puede=()=>!!SB&&!!SB_USER&&!esJug();

document.addEventListener('focusin',e=>{
  const t=e.target;if(!t.matches||!t.matches(CAMPOS)||t.readOnly||!puede()||(t.nextElementSibling&&t.nextElementSibling.classList.contains('rv-btn')))return;
  const b=document.createElement('button');b.type='button';b.className='btn sm rv-btn';b.textContent='Revisar';b.title='Pide a Claude un repaso de este texto';
  b.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation();abre(t);});t.after(b);
});

/* {partes} o {error, sin: falta configurarlo} */
async function pregunta(partes,modo){
  let r;try{r=await SB.functions.invoke('revisar-texto',{body:{partes,modo}});}catch{r={error:{}};}
  if(!r.error)return r.data&&Array.isArray(r.data.partes)?{partes:r.data.partes}:{error:'No se ha podido revisar el texto'};
  const c=r.error.context;let j=null;try{j=await c.json();}catch{}
  if((c&&c.status===404)||(j&&j.codigo==='sin-clave'))return {error:SIN,sin:true};
  return {error:(j&&j.codigo&&j.error)||(c&&c.status?'No se ha podido revisar el texto':'Sin conexión con el servicio de revisión. Tu texto sigue guardado como estaba.')};
}
/* el campo de antes, aunque la página se haya vuelto a pintar mientras tanto */
function campo(ta){
  if(ta.isConnected)return ta;
  const s=ta.id?'#'+CSS.escape(ta.id):ta.dataset.cpf?'#cp-det textarea[data-cpf="'+CSS.escape(ta.dataset.cpf)+'"]':ta.dataset.cpesc?'#cp-det textarea[data-cpesc="'+CSS.escape(ta.dataset.cpesc)+'"]':'';
  return s?document.querySelector(s):null;
}
let abierto=null;
function abre(ta){
  if(abierto)return;const antes=ta.value.replace(/\r\n?/g,'\n'),T=trocea(antes),P=pide(T);
  if(!P.length){toast('Escribe algo antes de revisarlo');return;}
  if(P.join('').length>MAX){toast('Es demasiado largo para revisarlo de una vez: como mucho, '+MAX.toLocaleString('es-ES')+' caracteres',5000);return;}
  const d=document.createElement('dialog');abierto=d;d.className='ask rv-dlg';d.setAttribute('aria-labelledby','rv-t');
  d.innerHTML='<h2 id="rv-t">Revisar el texto</h2><div class="rv-modos" role="group" aria-label="Cuánto cambiar">'+MODOS.map(([k,n])=>'<button type="button" class="btn sm" data-rv="modo" data-k="'+k+'">'+n+'</button>').join('')+'</div>'
    +'<p class="rv-est" role="status"></p><div class="rv-tx noi18n" tabindex="0" role="region" aria-label="Propuesta"></div><ul class="rv-av"></ul>'
    +'<label class="chk rv-ver" hidden><input type="checkbox" data-rv-dif checked> Marcar lo que cambia</label>'
    +'<div class="inline askrow"><button type="button" class="btn ghost" data-rv="x">Dejarlo como estaba</button><button type="button" class="btn primary" data-rv="ok" disabled>Usar la propuesta</button></div><p class="pcsub">El texto se envía a Claude, de Anthropic, solo al pulsar «Revisar».</p>';
  document.body.append(d);
  const q=s=>d.querySelector(s),hechos={};let modo='redactar',va=0,nuevo='';
  const pinta=()=>{
    const igual=nuevo===antes,marca=q('[data-rv-dif]').checked;
    q('.rv-tx').innerHTML=!nuevo?'':marca?diferencias(antes,nuevo).map(x=>x.k==='='?esc(x.t):x.k==='-'?'<del>'+esc(x.t)+'</del>':'<ins>'+esc(x.t)+'</ins>').join(''):esc(nuevo);
    const a=nuevo?avisos(antes,nuevo):null,tope=ta.maxLength>0&&nuevo.length>ta.maxLength,L=[];
    if(a){if(a.faltan.length)L.push('Se han perdido enlaces: '+a.faltan.map(x=>'[['+x+']]').join(', '));if(a.sobran.length)L.push('Hay enlaces que no estaban: '+a.sobran.map(x=>'[['+x+']]').join(', '));if(a.largo)L.push('El texto cambia mucho de tamaño: compruébalo entero.');}
    if(tope)L.push('Pasa de los '+ta.maxLength+' caracteres que admite este campo.');
    q('.rv-av').innerHTML=L.map(x=>'<li>'+esc(x)+'</li>').join('');
    q('.rv-ver').hidden=!nuevo||igual;q('[data-rv=ok]').disabled=!nuevo||igual||tope;
    if(nuevo)q('.rv-est').textContent=igual?'No hay nada que cambiar.':'Esta es la propuesta. No se guarda hasta que la aceptes.';
  };
  const pideRev=async k=>{
    modo=k;for(const b of d.querySelectorAll('[data-rv=modo]'))b.setAttribute('aria-pressed',String(b.dataset.k===k));
    const n=++va;nuevo=hechos[k]||'';pinta();if(nuevo)return;
    q('.rv-est').textContent='Claude está leyendo el texto…';d.setAttribute('aria-busy','true');
    const r=await pregunta(P,k);const t=r.partes?junta(T,r.partes):null;if(t!==null)hechos[k]=t;
    if(n!==va||abierto!==d)return;d.removeAttribute('aria-busy');
    if(t===null){q('.rv-est').textContent=r.error||'La revisión no ha salido completa. Prueba otra vez.';q('.rv-modos').hidden=!!r.sin;return;}
    nuevo=t;pinta();
  };
  d.addEventListener('click',e=>{
    const b=e.target.closest('[data-rv]');if(!b)return;
    if(b.dataset.rv==='x')d.close();else if(b.dataset.rv==='modo')pideRev(b.dataset.k);
    else{
      const t=campo(ta);if(!t||t.value.replace(/\r\n?/g,'\n')!==antes){q('.rv-est').textContent='El texto ha cambiado mientras tanto, así que no se toca. Puedes copiar la propuesta de aquí.';return;}
      const x=nuevo;d.close();t.focus();t.select();
      if(!document.execCommand('insertText',false,x)||t.value!==x){t.value=x;t.dispatchEvent(new Event('input',{bubbles:true}));}   // como si se escribiera: se guarda por el camino de siempre y Ctrl+Z lo deshace
      toast('Texto revisado. Ctrl+Z lo deshace',5000);
    }
  });
  d.addEventListener('change',e=>{if(e.target.matches('[data-rv-dif]'))pinta();});
  d.addEventListener('close',()=>{abierto=null;va++;d.remove();});
  d.showModal();pideRev(modo);
}
export {abre as rvAbre,CAMPOS as RV_CAMPOS};
