import {esc} from '../nucleo/utilidades-iniciales.js';
import {paraPrueba,probando,pruebaSonido,volPrueba} from '../combate/sonidos-mapa.js';
/* ---------- lo que hace un objeto de los mapas: su luz, si corta el paso o la vista, y su sonido ----------
   Los mismos campos en tres sitios: al ponerlo o cambiarlo en «Mapas», en el tablero durante la partida (sin la luz, que allí tiene su propio menú) y en el catálogo de los objetos de internet, donde dicen con
   qué nace. Valores: {luz: una de Plano.FUENTES o '', b: 0 nada, 1 el paso, 2 la vista, 3 las dos cosas, so: su sonido (ObjetosMapa.sonidoOk) o null} */
const m=v=>String(v*1.5).replace('.',','),ALCANCE=[2,4,6,8,12,20,40];
const opciones=(L,v)=>L.map(([x,n])=>`<option value="${esc(String(x))}"${String(x)===String(v)?' selected':''}>${esc(n)}</option>`).join('');
const carpeta=()=>window.__AppShell&&window.__AppShell.audios;
function camposHace({luz='',b=0,so=null}={},{conLuz=true}={}){
  const de=!so?'':so.s.startsWith('a:')?'archivo':/^https:/.test(so.s)?'enlace':so.s,ar=de==='archivo'?so.s.slice(2):'',r=so?so.r:6;
  return (conLuz?`<label class="op-c">Emite luz<select name="hl">${opciones([['','No'],...Plano.FUENTES.map(f=>[f.id,`${f.n} (${m(f.b)}${f.p?` + ${m(f.p)}`:''} m)`])],luz)}</select></label>`:'')
    +`<div class="op-corta" role="group" aria-label="Obstáculo"><label class="chk"><input type="checkbox" name="hp"${b&1?' checked':''}> Corta el paso</label><label class="chk"><input type="checkbox" name="hv"${b&2?' checked':''}> Tapa la vista y la luz</label></div>
    <label class="op-c">Sonido<select name="hs">${opciones([['','Ninguno'],...ObjetosMapa.SONIDOS.map(s=>[s.id,s.n]),['enlace','De un enlace…'],...(carpeta()||ar?[['archivo','De mi carpeta de sonidos…']]:[])],de)}</select></label>
    <label class="op-c" data-h="enlace">Dirección del audio (mp3, ogg…)<input type="text" inputmode="url" name="hu" class="askin noi18n" maxlength="480" autocomplete="off" placeholder="https://…" value="${de==='enlace'?esc(so.s):''}"></label>
    <label class="op-c" data-h="archivo">Archivo<select name="ha" class="noi18n">${ar?opciones([[ar,ar]],ar):''}</select></label>
    <div class="op-suena" data-h="suena"><label class="op-c">Volumen<input type="range" name="hvol" min="5" max="100" step="5" value="${so?so.v:60}"></label>
      <label class="op-c">Se oye hasta<select name="hr">${opciones([...ALCANCE,...(ALCANCE.includes(r)?[]:[r])].sort((a,b)=>a-b).map(v=>[v,m(v)+' m']),r)}</select></label><button type="button" class="btn sm ghost" data-hace="oye">Escuchar</button></div>
    <p class="hint" data-hace-av role="status"></p>`;
}
/* pone en marcha los campos que hay en ese formulario. → {lee(): los valores, o null si falta algo (y lo dice), fin(): calla la prueba} */
function mandosHace(f){
  const e=f.elements,av=f.querySelector('[data-hace-av]'),oye=f.querySelector('[data-hace="oye"]');
  const suSonido=()=>{const k=e.hs.value;return k?ObjetosMapa.sonidoOk({s:k==='enlace'?e.hu.value.trim():k==='archivo'?'a:'+e.ha.value:k,v:+e.hvol.value,r:+e.hr.value}):null;};
  const boton=()=>{oye.textContent=probando()?'Parar':'Escuchar';},calla=()=>{paraPrueba();boton();};
  const pega=()=>e.hs.value==='enlace'?'Pega la dirección de un audio: empieza por https://':'Elige un archivo de tu carpeta de sonidos';
  const mira=()=>{const k=e.hs.value;for(const x of f.querySelectorAll('[data-h]'))x.hidden=x.dataset.h==='suena'?!k:x.dataset.h!==k;};
  async function archivos(){
    const A=carpeta();if(e.hs.value!=='archivo'||!A)return;let L=[];try{if(!await A.carpeta())await A.elegir();L=(await A.lista()).filter(n=>/\.(mp3|ogg|oga|opus|wav|m4a|aac|flac)$/i.test(n));}catch{}
    const v=e.ha.value;e.ha.innerHTML=opciones([...(v&&!L.includes(v)?[v]:[]),...L].map(n=>[n,n]),v);if(!e.ha.value)av.textContent='No hay ningún audio en tu carpeta de sonidos. Se elige en la Pantalla del máster, en un ambiente';
  }
  f.addEventListener('change',ev=>{const n=ev.target.name;if(n==='hs'){av.textContent='';mira();archivos();}if(['hs','hu','ha'].includes(n))calla();});
  e.hvol.addEventListener('input',()=>volPrueba(+e.hvol.value));
  function falla(){av.textContent='No se puede oír: comprueba la dirección o el archivo';calla();}
  oye.addEventListener('click',()=>{if(probando())return calla();const s=suSonido();av.textContent=s?'':pega();if(s){pruebaSonido(s,falla);boton();}});
  mira();archivos();
  return {fin:paraPrueba,lee(){const so=suSonido();if(e.hs.value&&!so){av.textContent=pega();(e.hs.value==='enlace'?e.hu:e.ha).focus();return null;}
    return {...(e.hl?{luz:e.hl.value}:{}),b:(e.hp.checked?1:0)|(e.hv.checked?2:0),so};}};
}
/* la ventana con esos campos. iguales: cuántos objetos como él hay en el mapa (con más de uno, deja aplicarlo a todos). → los valores, con todos:true si es para todos, o null si se cancela */
function pideHace(titulo,v,{conLuz=true,iguales=1}={}){
  return new Promise(res=>{
    const d=document.createElement('dialog');d.className='ask op-dlg op-hace';d.setAttribute('aria-labelledby','oph-t');
    d.innerHTML=`<form><p class="askt" id="oph-t">${esc(titulo)}</p><div class="op-ds">${camposHace(v,{conLuz})}${iguales>1?`<label class="chk"><input type="checkbox" name="todos"> Aplicarlo a los ${iguales} iguales de este mapa</label>`:''}</div>
      <div class="inline askrow"><button type="button" class="btn ghost" data-no>Cancelar</button><button type="submit" class="btn primary">Guardar</button></div></form>`;
    const f=d.firstElementChild;document.body.append(d);const M=mandosHace(f);let hecho=false;
    const fin=x=>{if(hecho)return;hecho=true;M.fin();res(x);d.close();d.remove();};
    d.querySelector('[data-no]').addEventListener('click',()=>fin(null));d.addEventListener('close',()=>fin(null));
    f.addEventListener('submit',ev=>{ev.preventDefault();const x=M.lee();if(x)fin({...x,...(f.elements.todos&&f.elements.todos.checked?{todos:true}:{})});});
    d.showModal();
  });
}
/* pregunta qué hace el objeto i del plano p. → f(plano), que lo cambia (a él o a todos los iguales), o null */
async function pideHaceDe(p,i,o={}){
  const e=Plano.cosas(p)[i],k=e.k,v=await pideHace(Plano.elemento(k).n+(o.conLuz===false?': obstáculo y sonido':': luz, obstáculo y sonido'),{luz:(p.l[Plano.luzDe(p,e)]||{}).k||'',b:Plano.bloqueo(e),so:e.so||null},{...o,iguales:Plano.cosas(p).filter(x=>x.k===k).length});
  return v&&(q=>{const L=Plano.cosas(q);return L.reduce((r,x,j)=>(v.todos?x.k===k:j===i)&&x.k===k?Plano.configura(r,j,v):r,q);});
}
export {camposHace,mandosHace,pideHace,pideHaceDe};
