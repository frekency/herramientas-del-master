/* ===== El móvil de un jugador (jugador.html) =====
   Se abre con el código QR de la mesa, que es el mismo para todos. Dos pasos:
   1. La sala común (el secreto del QR): la app manda los personajes, el jugador elige el suyo y recibe un secreto propio, cerrado para él (llave.js).
   2. Su canal: su personaje y las notas que le manda el máster. Por ahí no pasa nada de los demás. El secreto se recuerda en este móvil y no hay que volver a elegir.
   No tiene datos ni reglas: pinta lo que manda la app (js/solo-app/moviles.js). Lo único que dice es «esta nota ya la he abierto», su contestación (una por nota, si el máster la admite) y «tiro», cuando el máster pide una tirada.
   Con una sesión de la web abierta en este navegador, entra solo con el personaje de esa cuenta.
   Una nota nueva no enseña su texto hasta que se pulsa: el móvil suele estar encima de la mesa, a la vista de todos. */
import {SB_URL,SB_KEY} from '../cuenta/claves-cuenta.js';
import {abreCanal,claves,nuevoId,valeSecreto} from './canal.js';
import {abreCon,parLlaves} from './llave.js';
import {esc,foto,ic,pon,sig,ui,vacio} from './pintar.js';

const $=s=>document.querySelector(s);
const qr=(/(?:^#|&)k=([\w-]+)/.exec(location.hash)||[])[1]||'',YO=nuevoId();
const CAJA='hdm-jugador-'+[...qr].reduce((h,c)=>Math.imul(h,31)+c.charCodeAt(0)|0,7).toString(36);
const recuerda=v=>{try{if(v)localStorage.setItem(CAJA,v);else localStorage.removeItem(CAJA);}catch{}};
const mio=()=>{try{const v=localStorage.getItem(CAJA);return valeSecreto(v)?v:'';}catch{return '';}};

/* la cuenta con la que se ha entrado en la web desde este navegador: solo su id; la sesión ni se usa ni sale de aquí */
const quienSoy=()=>{try{const u=JSON.parse(localStorage.getItem('sb-'+new URL(SB_URL).hostname.split('.')[0]+'-auth-token')).user.id;return typeof u==='string'?u:'';}catch{return '';}};
const SUELTO='hdm-jugador-suelto';   // el máster lo ha desvinculado (o ha dado el personaje a otro móvil): que no vuelva a entrar solo
let auto=(()=>{try{return !sessionStorage.getItem(SUELTO);}catch{return true;}})();
let tirando='',falla='',cerrada='';   // peticiones de tirada: la que se ha tocado, el aviso si no ha salido y la que se ha cerrado

let SB=null,LL=null,sala=null,canal=null,sec='',muerto='';
let G=null,pido='',espera='';   // la sala: los personajes, el que se ha pedido y lo que ha contestado la app
let D=null,SES='',V=-1,ult=0,saludo=0,tSala=0;
let abierta='',destapada=false;   // la nota que se está enseñando
const IMG=new Map(),IMGP=new Map(),LEIDAS=new Set(),AVISADAS=new Set(),BORR=new Map(),RESP=new Map();   // lo que se va contestando y lo enviado que la app aún no ha confirmado

/* ---------- 1. elegir personaje ---------- */
async function abreSala(){
  if(sala)return;
  sala={vivo:()=>false,manda(){},cierra(){}};LL=LL||await parLlaves();
  sala=await abreCanal(SB,qr,{soy:'movil',alLlegar:enSala,alEstado:v=>{if(v){tSala=0;repaso();}}});
}
async function enSala(o){
  if(o.para!==YO)return;ult=Date.now();
  if(o.t==='vale'){if(sec&&!o.ok){olvidaTodo();}return;}   // el máster ha desvinculado este móvil mientras no estaba
  if(sec)return;
  if(o.t==='gente'){G=o;const m=Array.isArray(o.tu)?o.tu.filter(x=>o.l.some(p=>p.id===x&&!p.oc)):[];   // la primera vez, entra con el suyo sin preguntar
    if(auto&&!pido&&m.length===1){auto=false;pido=m[0];tSala=0;}}
  else if(o.t==='espera')espera='El máster tiene que aceptarlo: ese personaje ya está en otro móvil.';
  else if(o.t==='no'){pido='';espera=o.txt||'No se ha podido';}
  else if(o.t==='dentro'){
    let r=null;try{r=await abreCon(LL,o);}catch{return;}
    if(sec||!r||!valeSecreto(r.sec))return;
    sec=r.sec;recuerda(sec);pido=espera='';sala.cierra();sala=null;entra();}
  pinta();
}
/* ---------- 2. su personaje ---------- */
async function entra(){
  const s=sec;canal={vivo:()=>false,manda(){},reabre(){}};pinta();ult=0;saludo=0;
  canal=await abreCanal(SB,s,{soy:'movil',alLlegar:enCanal,alEstado:v=>{if(v)saluda();tapa();}});
}
const saluda=()=>{saludo=Date.now();if(canal)canal.manda({t:'hola',c:YO,s:SES,v:V});};
function olvidaTodo(){recuerda('');try{sessionStorage.setItem(SUELTO,'1');}catch{}location.reload();}
function enCanal(o){
  if(o.t==='fin'){olvidaTodo();return;}
  if(o.t==='pausa'){ult=0;tapa();return;}
  if(o.t==='est'){
    if(SES!==o.s){IMG.clear();IMGP.clear();SES=o.s;}
    const k0=D&&D.pide&&D.pide.k;V=o.v;D=o.d;ult=Date.now();
    if(D.pide&&D.pide.k!==k0){falla='';if(faltaTirar(D.pide))try{if(navigator.vibrate)navigator.vibrate(180);}catch{}}
    pinta();avisaNotas();}
  else if(o.s!==SES)return;
  else if(o.t==='ok')ult=Date.now();
  else if(o.t==='notira'){ult=Date.now();if(tirando===o.p){tirando='';falla=o.txt||'No se ha podido tirar';pinta();}}
  else if(o.t==='img'&&typeof o.src==='string'&&/^(data:image\/|$)/.test(o.src)){ult=Date.now();IMG.set(o.id,o.src);IMGP.delete(o.id);fotos();}
  tapa();
}
const vive=()=>!muerto&&!!canal&&canal.vivo()&&Date.now()-ult<14000;
function repaso(){
  const ya=Date.now();if(muerto)return;
  if(sala&&sala.vivo()&&ya-tSala>2500){tSala=ya;
    if(sec)claves(sec).then(k=>sala&&sala.manda({t:'vale',c:YO,k:k.sala}));
    else sala.manda(pido?{t:'soy',c:YO,fid:pido,pk:LL.pub}:{t:'quien',c:YO,u:quienSoy()});}
  if(sec&&canal){
    if(ya-saludo>(D&&ya-ult<9000?8000:2000))saluda();
    if(!vive()&&ya-arranque>8000)abreSala();   // no contesta: puede que la app esté cerrada o que este móvil ya no valga
    else if(vive()&&sala){sala.cierra();sala=null;}
    const ids=[...LEIDAS].filter(id=>D&&D.notas.some(n=>n.id===id&&!n.leida));if(ids.length&&vive())canal.manda({t:'visto',c:YO,s:SES,ids});
    if(vive())for(const [id,r] of RESP){const n=D&&D.notas.find(x=>x.id===id);if(!n||n.resp){RESP.delete(id);pintaNota();}else if(ya-r.t>1500){r.t=ya;canal.manda({t:'resp',c:YO,s:SES,id,o:r.o,x:r.x});}}
    fotos();}
  tapa();
}
const arranque=Date.now();
function tapa(){
  const v=sec?vive()&&!!D:!!G&&!!sala&&sala.vivo()&&Date.now()-ult<9000;
  $('#est').textContent=v?'Conectado':'Sin conexión';$('#est').classList.toggle('ok',v);
  const nunca=sec?!D:!G,t=muerto?[muerto,'Escanea el código que te enseñe el máster.']:nunca?['Conectando con la mesa…','La app del máster tiene que estar abierta.']:null;   // con algo ya recibido se deja a la vista: la cabecera dice que no hay conexión
  $('#tapa').hidden=!t;if(t){$('#tapa-t').textContent=t[0];$('#tapa-p').textContent=t[1];}
}

/* ---------- imágenes: llega el nombre y el archivo se pide aparte ---------- */
function fotos(){
  const ya=Date.now(),faltan=[];
  for(const i of document.querySelectorAll('img[data-i]')){const id=i.dataset.i,s=IMG.get(id);
    if(s){if(i.getAttribute('src')!==s)i.src=s;}else if(s===''){i.hidden=true;}
    else if(!(ya-(IMGP.get(id)||0)<4000)){IMGP.set(id,ya);faltan.push(id);}}
  if(faltan.length&&canal)canal.manda({t:'img',c:YO,s:SES,ids:faltan});
}

/* ---------- lo que se ve ---------- */
const dato=(t,v)=>`<div><dt>${t}</dt><dd>${esc(v)}</dd></div>`;
const usos=(n,max,uso)=>`<li><span>${esc(n)}</span><b>${Math.max(0,max-uso)}<small>/${max}</small></b></li>`;
const hora=t=>new Date(t).toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'});
function eligeHTML(){
  if(!G)return '';
  return `<section class="jel"><h2>¿Quién eres?</h2>${espera?`<p class="jesp" role="status">${esc(espera)}</p>`:''}`
    +(G.l.length?`<ul>${G.l.map(p=>`<li>${ui('soy',p.id,'bt jpj',`<span><b>${esc(p.n)}</b><small>${esc(p.cls)}</small></span>${pido===p.id?'<em>Entrando…</em>':p.oc?'<em>En otro móvil</em>':''}`,`style="--c:${esc(p.col)}"`)}</li>`).join('')}</ul>`:vacio('La campaña aún no tiene personajes.'))+(quienSoy()?'':'<p class="nota jent">¿Tienes cuenta en la web? <a href="./" target="_blank" rel="noopener">Entra</a> y tu personaje saldrá solo.</p>')+'</section>';
}
function fichaHTML(){
  if(!D)return '';const p=D.pj;if(!p)return vacio('Tu personaje ya no está en la campaña.');
  const q=p.max>0?Math.max(0,Math.min(100,Math.round(100*p.pg/p.max))):0,N=[...D.notas].reverse();
  return `<section class="jcab" style="--c:${esc(p.col)}">${p.img?foto(p.img):''}<div><h2>${esc(p.n)}</h2><p>${esc(p.cls)}</p></div></section>
  <section class="jvida"><p><b>${p.pg}</b> / ${p.max} puntos de golpe${p.tmp?` <em>+${p.tmp} temporales</em>`:''}</p><span class="pgb"><i class="${q<=25?'bajo':q<=50?'med':''}" style="width:${q}%"></i></span>
    ${p.est.length?`<p class="chs">${p.est.map(e=>`<span class="ch mal">${esc(e)}</span>`).join('')}</p>`:''}</section>
  ${N.length?`<section><h3>Notas del máster</h3><ul class="jnotas">${N.map(n=>`<li>${ui('abre',n.id,'bt',`<svg class="ic" aria-hidden="true"><use href="#i-scroll"/></svg><span>${esc(n.t||'Nota')}</span><small>${!(n.leida||LEIDAS.has(n.id))?'Sin leer':n.op.length&&!n.resp?'Sin contestar':hora(n.at)}</small>`)}</li>`).join('')}</ul></section>`:''}
  <dl class="jdat">${dato('Clase de armadura',p.ca)}${dato('Iniciativa',sig(p.ini))}${dato('Velocidad',p.vel)}${dato('Competencia',sig(p.pb))}${dato('Percepción pasiva',p.pp)}</dl>
  <section><h3>Características</h3><table class="jcar"><thead><tr><th></th><th scope="col">Valor</th><th scope="col">Mod.</th><th scope="col">Salvación</th></tr></thead><tbody>${p.car.map(c=>`<tr><th scope="row">${esc(c[0])}</th><td>${c[1]}</td><td>${sig(c[2])}</td><td${c[4]?' class="si"':''}>${sig(c[3])}</td></tr>`).join('')}</tbody></table></section>
  ${p.esp.length||p.rec.length?`<section><h3>Te queda</h3><ul class="jusos">${p.esp.map(e=>usos(e.n,e.max,e.uso)).join('')}${p.rec.map(e=>usos(e.n,e.max,e.uso)).join('')}</ul></section>`:''}
  <section><h3>Habilidades</h3><ul class="jhab">${p.hab.map(h=>`<li${h[2]?' class="si"':''}><span>${esc(h[0])}</span><b>${sig(h[1])}</b></li>`).join('')}</ul><p class="nota">En color, aquello en lo que eres competente.</p></section>`;
}
function pinta(){$('#tit').textContent=D&&D.camp||G&&G.camp||'Mi personaje';pon($('#pag'),sec?fichaHTML():eligeHTML());pintaPide();pintaNota();if(sec)fotos();}

/* ---------- la tirada que pide el máster: pegada abajo, encima de la hoja ---------- */
const faltaTirar=p=>p.gente.some(g=>!g.s);
function pintaPide(){
  const e=$('#pide'),p=sec&&D&&D.pide&&D.pide.k!==cerrada?D.pide:null;e.hidden=!p;if(!p)return;
  const g=p.gente[0],rueda=g.s==='rueda'||!g.s&&tirando===p.k;
  pon(e,(p.sec?'<p class="pi-s">En secreto: solo lo ves tú</p>':'')+`<h2>${esc(p.n)}</h2>`+(p.t?`<p class="pi-t">${esc(p.t)}</p>`:'')+(p.que||p.cd||p.v?`<p class="pi-d">${esc([p.que,p.cd?'CD '+p.cd:'',p.v].filter(Boolean).join(' · '))}</p>`:'')
    +(rueda?`<p class="rueda">${ic('d20')} Los dados están rodando…</p>`:g.s?`<p class="pi-r ${g.s}">${g.x?`<strong>${esc(g.x)}</strong>`:''}<span>${{si:'Lo consigues',no:'No lo consigues',ya:g.x?'Tu resultado':'Tirada hecha'}[g.s]}</span></p>`
      :p.tj?ui('tira',p.k,'bt lat',ic('d20')+' Tirar'):'<p>Tira tus dados y dile el total al máster.</p>')
    +(falla?`<p class="pi-d">${esc(falla)}</p>`:'')+(p.ft?`<p class="pi-d">${esc(p.ft)}</p>`:'')+(rueda||!g.s?'':ui('cierrapide',p.k,'bt','Cerrar')));
}
function tira(k){
  if(!vive()){falla='Sin conexión con la mesa';pinta();return;}
  tirando=k;falla='';canal.manda({t:'tira',c:YO,s:SES,p:k});pinta();
  setTimeout(()=>{if(tirando!==k)return;tirando='';if(D&&D.pide&&D.pide.k===k&&faltaTirar(D.pide)){falla='La mesa no contesta: prueba otra vez';}pinta();},6000);   // la app no tira dos veces por la misma
}

/* ---------- la nota ---------- */
function avisaNotas(){
  const nuevas=D.notas.filter(n=>!n.leida&&!LEIDAS.has(n.id));
  if(nuevas.some(n=>!AVISADAS.has(n.id))){for(const n of nuevas)AVISADAS.add(n.id);try{if(navigator.vibrate)navigator.vibrate([180,90,180]);}catch{}}
  if(!abierta&&nuevas.length){abierta=nuevas[0].id;destapada=false;pintaNota();}
}
const pideResp=n=>(n.op.length>0||n.lib)&&!n.resp&&!RESP.has(n.id);
const borr=id=>BORR.get(id)||{o:-1,x:''};
function respHTML(n){
  const r=n.resp||RESP.get(n.id);if(!r&&!pideResp(n))return '';
  if(r)return `<div class="jresp" data-key="r-${esc(n.id)}" role="status"><h3>${n.resp?'Has contestado':'Enviando tu respuesta…'}</h3>${r.o>=0?`<p>${esc(n.op[r.o])}</p>`:''}${r.x?`<p>${esc(r.x)}</p>`:''}</div>`;
  const b=borr(n.id);
  return `<div class="jresp" data-key="c-${esc(n.id)}"><h3>${n.op.length?'Elige una':'Contestar al máster'}</h3>${n.op.length?`<div class="jops">${n.op.map((t,i)=>ui('op',i,'bt jop',esc(t),`aria-pressed="${b.o===i}"`)).join('')}</div>`:''}`
    +(n.lib?`<label>${n.op.length?'Añadir algo (opcional)':'Tu respuesta'}<textarea data-resp rows="3" maxlength="600"></textarea></label>`:'')+'<p class="nota">Solo la ve el máster. Una vez enviada no se puede cambiar.</p></div>';
}
function pintaNota(){
  const d=$('#nota'),n=abierta&&D&&D.notas.find(x=>x.id===abierta);
  if(!n){abierta='';if(d.open)d.close();return;}   // o el máster la ha retirado
  pon(d,destapada?`<div class="jn"><h2 id="nota-t" tabindex="-1">${esc(n.t||'Nota del máster')}</h2>${n.img?foto(n.img):''}${n.sec.map(s=>(s.t?`<h3>${esc(s.t)}</h3>`:'')+(s.x?`<p>${esc(s.x)}</p>`:'')).join('')}${respHTML(n)}</div>${pideResp(n)?ui('envia','','bt lat','Enviar respuesta',borr(n.id).o<0&&!borr(n.id).x.trim()?'disabled':''):''}${ui('cierra','',pideResp(n)?'bt otro':'bt lat',pideResp(n)?'Cerrar sin contestar':'Cerrar')}`
    :`<div class="jn tapada"><svg class="ic" aria-hidden="true"><use href="#i-scroll"/></svg><h2 id="nota-t" tabindex="-1">El máster te ha mandado una nota</h2><p>Es solo para ti. Que no la vea nadie más.</p></div>${ui('lee','','bt lat','Leerla')}`);
  const tx=d.querySelector('[data-resp]');if(tx&&tx.value!==borr(n.id).x)tx.value=borr(n.id).x;
  if(!d.open){d.showModal();$('#nota-t').focus();}
  fotos();
}
function lee(){destapada=true;LEIDAS.add(abierta);if(canal)canal.manda({t:'visto',c:YO,s:SES,ids:[abierta]});pinta();$('#nota').scrollTop=0;}
function cierraNota(){abierta='';destapada=false;if($('#nota').open)$('#nota').close();if(D){pinta();avisaNotas();}}   // y, si hay otra, detrás
$('#nota').addEventListener('cancel',e=>{e.preventDefault();cierraNotaTeclado();});
const cierraNotaTeclado=()=>{if(destapada)cierraNota();};   // sin leer no se cierra por descuido
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-u]');if(!b)return;const u=b.dataset.u,v=b.dataset.v;
  if(u==='soy'){pido=v;espera='';tSala=0;repaso();pinta();}
  else if(u==='abre'){abierta=v;destapada=true;lee();}
  else if(u==='lee')lee();
  else if(u==='op'){const x=borr(abierta);BORR.set(abierta,{...x,o:x.o===+v?-1:+v});pintaNota();}
  else if(u==='envia'){const x=borr(abierta);RESP.set(abierta,{o:x.o,x:x.x.trim(),t:0});repaso();pinta();$('#nota-t').focus();}
  else if(u==='cierra')cierraNota();
  else if(u==='tira')tira(v);
  else if(u==='cierrapide'){cerrada=v;pinta();}
});

/* el móvil corta la conexión al apagarse la pantalla: se mantiene encendida mientras deja, y al volver se rehace */
let luz=null;
async function despierta(){try{if(navigator.wakeLock&&!luz&&document.visibilityState==='visible'){luz=await navigator.wakeLock.request('screen');luz.addEventListener('release',()=>{luz=null;});}}catch{}}
document.addEventListener('pointerdown',despierta);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;despierta();if(canal&&Date.now()-ult>8000)canal.reabre();});
addEventListener('pagehide',()=>{if(canal)canal.manda({t:'adios',c:YO});});
addEventListener('pageshow',e=>{if(e.persisted&&canal)canal.reabre();});
addEventListener('hashchange',()=>location.reload());

document.addEventListener('input',e=>{if(e.target.dataset.resp===undefined||!abierta)return;BORR.set(abierta,{...borr(abierta),x:e.target.value});pintaNota();});
async function empieza(){
  if(!valeSecreto(qr))muerto='Aquí falta el código';
  else if(!window.supabase)muerto='No se ha podido cargar la página: comprueba internet y recárgala';
  if(muerto){tapa();return;}
  SB=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  sec=mio();if(sec)await entra();else await abreSala();
  setInterval(repaso,500);despierta();
}
empieza();
