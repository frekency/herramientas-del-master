import './impresion.js';
import {$,esc} from './utilidades-iniciales.js';
import {toast} from '../vistas/combate.js';
import {render} from '../vistas/combate-render.js';
import {MODCR} from './modulos.js';
import {refreshCompView} from '../vistas/jugador.js';
import {cpFlush} from '../vistas/campana-datos.js';
/* ---- enlaces de audio: solo se guardan y se abren fuera; no se reproduce nada aquí ---- */
const AUD_K='audio-links-v1';
const audCarga=()=>{try{const a=JSON.parse(Store.get(AUD_K)||'[]');return Array.isArray(a)?a.filter(x=>x&&typeof x.u==='string'&&/^https?:\/\//i.test(x.u)).slice(0,100):[];}catch{return [];}};
const audGuarda=a=>{try{Store.set(AUD_K,JSON.stringify(a));}catch{}};
function audUrl(t){t=String(t||'').trim();if(t&&!/^[a-z][a-z0-9+.-]*:/i.test(t))t='https://'+t;try{const u=new URL(t);return /^https?:$/.test(u.protocol)&&u.hostname.includes('.')?u.href:'';}catch{return '';}}
function audRender(){
  const a=audCarga();
  $('#aud-lista').innerHTML=a.length?a.map((x,i)=>'<div class="inline" style="justify-content:space-between"><a class="btn noi18n" href="'+esc(x.u)+'" target="_blank" rel="noopener noreferrer">♪ '+esc(x.n)+'</a><button type="button" class="btn sm ghost" data-act="audquitar" data-i="'+i+'" aria-label="'+esc(T('Quitar'))+'">✕</button></div>').join(''):'<p class="pcsub">'+esc(T('Todavía no hay enlaces.'))+'</p>';
}
function audAnadir(){
  const u=audUrl($('#aud-url').value),n=$('#aud-nom').value.trim().slice(0,60);
  if(!u){toast(T('Escribe un enlace válido'));return;}
  const a=audCarga();if(a.length>=100){toast(T('Ya hay demasiados enlaces'));return;}
  let host='';try{host=new URL(u).hostname.replace(/^www\./,'');}catch{}
  a.push({n:n||host||u,u});audGuarda(a);$('#aud-nom').value='';$('#aud-url').value='';audRender();
}

/* ---- copias de seguridad completas ---- */
const BKESC=!!(window.__AppShell&&window.__AppShell.copias);
const UPD=!!(window.__AppShell&&window.__AppShell.actualizar);
const UPD_TXT={inactivo:'Aún no se ha buscado.',buscando:'Buscando actualizaciones…','al-dia':'La app está al día.',descargando:'Hay una versión nueva; se está descargando.',lista:'Versión nueva descargada: se instalará al cerrar la app.',
  aviso:'Hay una versión nueva. En este sistema se instala a mano desde la página de la versión.',error:'No se ha podido comprobar (¿sin conexión?).','sin-configurar':'Las actualizaciones automáticas aún no están configuradas.'};
function updPinta(x){
  const m=$('#upd-msg');if(!m||!x)return;
  m.textContent=T(UPD_TXT[x.estado]||UPD_TXT.inactivo)+(x.version?' ('+x.version+')':'');
  const i=$('[data-act="updinstalar"]'),a=$('[data-act="updabrir"]');if(i)i.hidden=x.estado!=='lista';if(a)a.hidden=x.estado!=='aviso';
}
function updRefresca(){const us=$('#upd-solo');if(!us)return;us.hidden=UPD;$('#upd-box').querySelectorAll('button').forEach(e=>{e.disabled=!UPD;});if(UPD)window.__AppShell.actualizar.estado().then(updPinta).catch(()=>{});else $('#upd-msg').textContent='';}
let updManual=false;
if(UPD){window.__AppShell.actualizar.onEstado(x=>{updPinta(x);if(updManual&&['al-dia','sin-configurar','error'].includes(x.estado)){updManual=false;toast(T(UPD_TXT[x.estado]),5000);}if(x.estado==='lista')toast(T('Versión nueva descargada: se instalará al cerrar la app.'),7000);else if(x.estado==='aviso')toast(T('Hay una versión nueva. En este sistema se instala a mano desde la página de la versión.'),7000);});}
/* carpeta de imágenes del escritorio: tokens (tok/) y ambientaciones (img/) a tamaño completo, por nombre en inglés */
const IMES=!!(window.__AppShell&&window.__AppShell.imagenes);
let IMGIDX=null;
const imSlug=n=>String(n||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
function imApply(){
  const clear=l=>{for(const m of l)if(m._imf){for(const f of m._imf)delete m[f];delete m._imf;}};
  clear(MODCR);
  if(!IMGIDX)return;
  for(const m of MODCR){const s=imSlug(m.en||m.n),e=IMGIDX[s];if(!e)continue;
    for(const [f,d] of [['tok','tok'],['img','img']])if(e[d]&&!m[f]){m[f]='app://local/__imagenes/'+d+'/'+s+'.webp';(m._imf=m._imf||[]).push(f);}}
}
async function imCarga(){
  if(!IMES)return;
  try{const r=await fetch('app://local/__imagenes/index.json');IMGIDX=r.ok?await r.json():null;}catch{IMGIDX=null;}
  imApply();try{render();}catch{}try{refreshCompView();}catch{}
}
async function imPrefs(){
  const solo=$('#im-solo');if(!solo)return;solo.hidden=IMES;
  $('#im-box').querySelectorAll('button').forEach(e=>{e.disabled=!IMES;});
  let c='';if(IMES){try{c=await window.__AppShell.imagenes.carpeta();}catch{}}
  $('#im-carpeta').textContent=IMES?(c?T('Carpeta')+': '+c+(IMGIDX?' · '+Object.keys(IMGIDX).length+' criaturas':''):T('Todavía no has elegido carpeta.')):'';
}
let bkPend=null;
const bkVersion=()=>((document.querySelector('.navver')||{}).textContent||'').trim();
function bkTexto(){try{cpFlush();}catch{}const d=Store.dump();return Copia.empaquetar(d.datos,d.campanas,Date.now(),bkVersion());}
function bkBajar(texto,nombre){const u=URL.createObjectURL(new Blob([texto],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=nombre;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000);}
async function bkPrefs(){
  try{imPrefs();}catch{}
  const solo=$('#bk-solo');if(!solo)return;solo.hidden=BKESC;
  $('#bk-auto').querySelectorAll('button,input').forEach(e=>{e.disabled=!BKESC;});
  $('#bk-autochk').checked=BKESC&&Store.root.get('copias-auto')==='1';
  let c='';if(BKESC){try{c=await window.__AppShell.copias.carpeta();}catch{}}
  $('#bk-carpeta').textContent=BKESC?(c?T('Carpeta')+': '+c:T('Todavía no has elegido carpeta.')):'';
}
async function bkAuto(){   // al finalizar una sesión
  if(!BKESC||Store.root.get('copias-auto')!=='1')return;
  try{const r=await window.__AppShell.copias.guardar(bkTexto());if(r&&r.ok)toast(T('Copia guardada')+': '+r.archivo,4500);else if(r&&r.error==='sin_carpeta')toast(T('Elige una carpeta para las copias automáticas'));}catch{}
}
function bkResumen(r){
  $('#bk-res').innerHTML='<div class="pjbox"><p><b>'+esc(T('Copia del'))+'</b> <span class="noi18n">'+esc(r.creada?new Date(r.creada).toLocaleString():'?')+(r.app?' · '+esc(r.app):'')+'</span></p>'
   +'<p class="pcsub">'+r.claves+' '+esc(T('datos'))+' · '+esc(T('Campañas'))+': <span class="noi18n">'+esc(r.campanas.filter(c=>!c.sinNombre).map(c=>c.nombre).join(', ')||'—')+'</span></p>'
   +'<p class="pcsub">'+esc(T('Restaurar sustituye lo que haya de esas campañas en este dispositivo. Antes se descarga una copia de lo actual, por si acaso.'))+'</p>'
   +'<div class="inline"><button type="button" class="btn primary" data-act="bkrestore">'+esc(T('Restaurar'))+'</button><button type="button" class="btn ghost" data-act="bkcancel">'+esc(T('Cancelar'))+'</button></div></div>';
}
document.addEventListener('change',e=>{
  if(e.target.id==='bk-file'&&e.target.files&&e.target.files[0]){
    const f=e.target.files[0];if(f.size>6e7){toast(T('El archivo no es una copia válida'));e.target.value='';return;}
    const rd=new FileReader();rd.onload=()=>{const r=Copia.leer(String(rd.result||''));if(!r.ok||!r.claves){bkPend=null;$('#bk-res').innerHTML='';toast(T('El archivo no es una copia válida'));return;}bkPend=r;bkResumen(r);};rd.readAsText(f);e.target.value='';
  }else if(e.target.id==='bk-autochk'&&BKESC){try{Store.root.set('copias-auto',e.target.checked?'1':'0');}catch{}}
});

export function _set_bkPend(v){return bkPend=v;}
export function _set_updManual(v){return updManual=v;}
export {AUD_K,audCarga,audGuarda,audUrl,audRender,audAnadir,BKESC,UPD,UPD_TXT,updPinta,updRefresca,updManual,IMES,IMGIDX,imSlug,imApply,imCarga,imPrefs,bkPend,bkVersion,bkTexto,bkBajar,bkPrefs,bkAuto,bkResumen};
