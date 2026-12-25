import './marcas.js';   // cadena de evaluación (js/main.js)
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {SB,SB_USER} from './campanas-cuentas-y-sincronizacion.js';
import {SB_URL} from './claves-cuenta.js';
/* ---------- el enlace del calendario de partidas ----------
   Página «Cuenta»: un enlace secreto por cuenta (tabla enlaces_calendario, supabase/calendario.sql) con las próximas partidas de sus campañas, para
   suscribirse desde Google Calendar, iCloud, Outlook o El Templo. Lo sirve la función «calendario» (supabase/functions/calendario) leyendo la cuenta
   cada vez, así que aquí solo se crea, se copia, se cambia y se quita. mesa-master.js llama a calPinta al abrir la página. */
const calUrl=t=>SB_URL.replace(/\/+$/,'')+'/functions/v1/calendario/'+t+'.ics';
const calGoogle=u=>'https://calendar.google.com/calendar/render?cid='+encodeURIComponent(u.replace(/^https:/,'webcal:'));
/* sin aplicar el SQL, la tabla (42P01, PGRST205) o la función (PGRST202) no existen */
const calError=e=>['42P01','PGRST202','PGRST205'].includes(e&&e.code)?'El calendario aún no está activado en el servidor: falta ejecutar supabase/calendario.sql.':'No se ha podido leer el enlace. Comprueba la conexión y vuelve a abrir esta página.';
let calVez=0;   // solo pinta la última petición: puede haberse cambiado de cuenta mientras tanto
function calHTML(token){
  if(!token)return '<div class="inline"><button type="button" class="btn" data-cal="crear">Crear enlace</button></div>';
  const u=calUrl(token);
  return '<label class="f">Tu enlace<input id="cal-url" class="noi18n" readonly value="'+esc(u)+'"></label>'
    +'<div class="inline"><button type="button" class="btn primary" data-cal="copiar">Copiar enlace</button><a class="btn" href="'+esc(calGoogle(u))+'" target="_blank" rel="noopener noreferrer">Añadir a Google Calendar</a>'
    +'<button type="button" class="btn ghost" data-cal="cambiar">Cambiar enlace</button><button type="button" class="btn ghost" data-cal="quitar">Quitar enlace</button></div>'
    +'<p class="hint" style="display:block;margin:0">Quien tenga el enlace ve la campaña, el nombre, la fecha y la hora de tus próximas partidas; no lo publiques. Cada calendario se actualiza a su ritmo: Google puede tardar hasta un día en mostrar un cambio.</p>';
}
async function calPinta(){
  const c=$('#cal-cuerpo');if(!c)return;
  const vez=++calVez;c.innerHTML='';
  if(!SB||!SB_USER)return;
  let r;try{r=await SB.from('enlaces_calendario').select('token').eq('user_id',SB_USER.id).maybeSingle();}catch(error){r={error};}
  if(vez!==calVez)return;
  if(r.error)c.innerHTML='<p class="pcsub" style="margin:0">'+esc(calError(r.error))+'</p>';
  else c.innerHTML=calHTML(r.data&&r.data.token);
}
async function calRenueva(){
  const vez=++calVez;
  const {data,error}=await SB.rpc('renovar_calendario');
  if(error)throw error;
  if(vez===calVez)$('#cal-cuerpo').innerHTML=calHTML(data);
}
async function calActua(a){
  if(a==='copiar'){
    const i=$('#cal-url');
    try{await navigator.clipboard.writeText(i.value);toast('Enlace copiado');}catch{i.select();toast('Selecciona y copia con Ctrl+C');}
    return;
  }
  if(a==='cambiar'&&!await Dlg.si('El enlace de ahora dejará de funcionar. Tendrás que poner el nuevo en cada calendario donde lo uses.',{aceptar:'Cambiar enlace'}))return;
  if(a==='quitar'&&!await Dlg.si('Los calendarios que usan este enlace dejarán de recibir tus partidas.',{aceptar:'Quitar enlace'}))return;
  if(!SB_USER)return;
  if(a==='quitar'){
    const {error}=await SB.from('enlaces_calendario').delete().eq('user_id',SB_USER.id);
    if(error)throw error;
    await calPinta();toast('Enlace quitado');
  }else{await calRenueva();toast(a==='crear'?'Enlace creado':'Enlace cambiado');}
}
document.addEventListener('click',async e=>{
  const b=e.target.closest&&e.target.closest('[data-cal]');if(!b||b.disabled)return;
  b.disabled=true;
  try{await calActua(b.dataset.cal);}
  catch(err){console.warn('calendario',err);toast(['42P01','PGRST202','PGRST205'].includes(err&&err.code)?calError(err):'No se ha podido completar. Comprueba la conexión y vuelve a intentarlo.',6000);}
  finally{b.disabled=false;}
});
export {calPinta};
