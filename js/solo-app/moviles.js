/* ===== Los móviles de los jugadores (SOLO la app de escritorio; la pide js/nucleo/arranque.js con cargaSoloApp('moviles',{css:true})) =====
   Un código QR, el mismo para toda la mesa, abre jugador.html (js/mando/jugador.js) sin cuenta ni instalación. Cada jugador elige su personaje, ve lo básico de su hoja y recibe las notas
   que el máster le manda solo a él y las tiradas que le pide (js/solo-app/pedir.js), a la vista o en secreto: las hace desde ahí.
   - Si en ese navegador hay una sesión abierta de la web, el móvil dice de qué cuenta es (su id, nunca la sesión) y entra solo con el personaje que lleva. Es comodidad, no un control de
     acceso: quien tenga el código puede elegir cualquier personaje libre.
   - Dos clases de canal cifrado (js/mando/canal.js, sin tablas ni SQL): la SALA, del QR, que solo reparte personajes, y uno PROPIO por personaje, cuyo secreto se entrega cerrado
     (js/mando/llave.js). Una nota viaja solo por el canal de quien la recibe: los demás móviles ni la reciben.
   - Un personaje, un móvil. Si otro lo pide, lo acepta el máster, y el anterior deja de valer.
   - La app manda siempre; el móvil solo dice que ha abierto una nota y, si el máster lo deja, la contesta (una vez, eligiendo una opción o escribiendo). Con la app cerrada no llega nada, y lo pendiente se entrega al volver.
   - Los enlaces y las notas se guardan en este equipo (localStorage, por campaña), como los de mandos.js: son de la mesa, no de la cuenta. */
import {$,esc,ic} from '../nucleo/utilidades-iniciales.js';
import {esJug} from '../nucleo/jugador.js';
import {toast} from '../combate/combate.js';
import {ABN,PJC,pjCampAct,pjCargado,pjDatosClase,pjEq,pjLoad} from '../personajes/personajes-motor.js';
import {pjCls,pjCol} from '../personajes/personajes.js';
import {GRP} from '../campana/grupos-campana.js';
import {cpGet,cpName} from '../campana/campana-datos.js';
import {_set_mesaIni,mesaEst,mesaPanelRender,mesaVent,mpPon,msNotaPriv,msNotaPublica} from '../mesa/mesa-estudio.js';
import {mesaEnvia} from '../mesa/mesa-envio.js';
import {nombreCampVisible,SB} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {WEB_URL} from '../cuenta/claves-cuenta.js';
import {abreCanal,claves,nuevoId,nuevoSecreto} from '../mando/canal.js';
import {cierraPara,valePub} from '../mando/llave.js';
import {fuente,halla,IMGS,reducida,ref,tipoN} from './mandos-datos.js';
import {qrSVG} from './mandos.js';
import {MAX_OP,MAX_TX,responde,porVer,vistas,envia,leida,norm,notasDe,retira,sinLeer} from './moviles-core.js';

const CADA=600,VIDA=26000,CLAVE='hdm-moviles-v1|',TIT_QR='Escanea el código con tu móvil para ver tu personaje';
const SES=nuevoId();   // esta sesión de la app
let S=norm(null),camp=null,sala=null,caja=null;
const L=new Map();   // fid → {sec, canal, cli: Map(móvil → visto), v, env, refs}
const DADAS=new Map(),PIDE=new Map();   // móvil+llave → personaje ya entregado · personaje → quién lo pide, por si el máster lo acepta
const B={para:null,nid:'',q:'',qr:null,op:[],lib:true};   // lo que se está escribiendo

/* ---------- los datos ---------- */
const clave=()=>{const c=pjCampAct();return CLAVE+(c.r||c.l);};
function guarda(n){S=n;try{localStorage.setItem(camp,JSON.stringify(S));}catch(e){console.warn('moviles',e);toast('No se ha podido guardar',5000);}pinta();}
function pjs(){try{if(!pjCargado)pjLoad();}catch{}return (PJC||[]).filter(f=>f&&f.estado!=='retirado').slice(0,20);}
const pjDe=fid=>pjs().find(f=>f.id===fid);
const nom=fid=>{const f=pjDe(fid);return f?f.nombre||'Sin nombre':'Un personaje que ya no está';};
const junta=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' y '+l.at(-1);
const conectado=fid=>{const m=L.get(fid);return !!m&&m.cli.size>0;};

/* lo básico de la hoja, ya calculado */
function pjMovil(fid){
  const f=pjDe(fid);if(!f)return null;
  const s=Ficha.statblock(f,pjDatosClase()||{},pjEq,()=>null),e=Ficha.espacios(f),us=f.slotsUsados||[],rt=Ficha.retratoActual(f),ag=f.agot||0;
  return {n:f.nombre||'Sin nombre',cls:pjCls(f),col:pjCol(f),img:ref(rt.tok||rt.img,320),pg:f.hp,max:Ficha.hpMax(f),tmp:f.temp||0,ca:s.ca.v,vel:s.vel,ini:s.ini.v,pb:s.pb,pp:s.pp,
    est:[...(ag?['Cansancio '+ag]:[]),...(f.defensas.estados||[]).filter(x=>!(ag&&/^cansancio$/i.test(x)))],
    car:s.car.map(c=>[ABN[c.a]||c.a,c.v,c.m,c.s,!!c.p]),hab:Ficha.HABIL.map(([h])=>[Ficha.HAB_NOM[h],Ficha.habBonus(f,h),!!f.habil[h]]).sort((a,b)=>a[0].localeCompare(b[0],'es')),
    esp:[...e.slots.map((n,i)=>({n:'Espacios de nivel '+(i+1),max:n,uso:us[i]||0})).filter(x=>x.max>0),...(e.pact?[{n:'Espacios de pacto (nivel '+e.pact.nivel+')',max:e.pact.n,uso:f.pactUsados||0}]:[])],
    rec:(f.recursos||[]).filter(r=>r.max>0).map(r=>({n:r.n,max:r.max,uso:r.uso}))};
}
const imgNota=nid=>{const it=cpGet(nid),src=it&&fuente(it);return src?ref(src,1400):'';};
const datos=fid=>({camp:nombreCampVisible()||'Tu campaña',pj:pjMovil(fid),notas:notasDe(S,fid,imgNota),pide:window.__Pedir?window.__Pedir.movil([fid]):null});
/* ¿lleva esa cuenta este personaje? Por su dueño o, si no lo tiene, por el grupo */
const lleva=(f,u)=>f.dueno?f.dueno===u:((Grupos.dueno(GRP,f)||{}).m||{}).uid===u;
const conectados=()=>new Set([...L.keys()].filter(conectado));

/* ---------- los canales ---------- */
const nadie=()=>({vivo:()=>false,manda(){return Promise.resolve();},cierra(){}});
async function abre1(m,fid){
  m.canal=nadie();const s=m.sec,c=await abreCanal(SB,s,{soy:'app',alLlegar:o=>llega(m,fid,o)});
  if(L.get(fid)!==m)c.cierra();else m.canal=c;
}
function corta(m,aviso='fin'){const c=m.canal;if(c)Promise.resolve(c.manda({t:aviso})).finally(()=>setTimeout(()=>c.cierra(),400));}
async function abreSala(){
  const s=S.sala,x=sala={s,canal:nadie()},c=await abreCanal(SB,s,{soy:'app',alLlegar:o=>enSala(x,o)});
  if(sala!==x)c.cierra();else x.canal=c;
}
const txt=(v,n)=>typeof v==='string'?v.slice(0,n):'';
async function enSala(x,o){
  if(sala!==x||typeof o.c!=='string'||!/^[\w-]{6,24}$/.test(o.c)||esJug())return;
  const di=p=>x.canal.manda({...p,para:o.c});
  if(o.t==='quien'){const u=/^[0-9a-f-]{36}$/i.test(txt(o.u,40))?o.u:'';di({t:'gente',tu:u?pjs().filter(f=>lleva(f,u)).map(f=>f.id):[],camp:nombreCampVisible()||'Tu campaña',l:pjs().map(f=>({id:f.id,n:f.nombre||'Sin nombre',cls:pjCls(f),col:pjCol(f),oc:!!S.j[f.id]}))});return;}
  if(o.t==='vale'){const k=txt(o.k,60),v=await Promise.all(Object.values(S.j).map(s=>claves(s)));di({t:'vale',ok:v.some(y=>y.sala===k)});return;}
  if(o.t!=='soy'||!valePub(o.pk))return;
  const f=pjDe(txt(o.fid,80)),yo=o.c+'|'+o.pk;
  if(!f){di({t:'no',txt:'Ese personaje ya no está en la campaña'});return;}
  if(S.j[f.id]&&DADAS.get(yo)!==f.id){   // ya tiene móvil: decide el máster
    const p=PIDE.get(f.id);if(p&&p.yo!==yo){di({t:'no',txt:'Otro móvil está pidiendo ese personaje'});return;}
    if(p&&p.no){di({t:'no',txt:'El máster no lo ha aceptado'});return;}
    PIDE.set(f.id,{yo,di,pk:o.pk,visto:Date.now()});
    if(!p){toast('Otro móvil quiere ser '+nom(f.id)+': acéptalo en «Móviles de los jugadores»',8000);pinta();}
    di({t:'espera'});return;}
  if(!S.j[f.id])vincula(f.id,yo);
  di({t:'dentro',...await cierraPara(o.pk,{sec:S.j[f.id]})});
}
function vincula(fid,yo){
  const v=L.get(fid);if(v){L.delete(fid);corta(v);}
  for(const [k,x] of DADAS)if(x===fid)DADAS.delete(k);
  DADAS.set(yo,fid);guarda({...S,j:{...S.j,[fid]:nuevoSecreto()}});repasa();toast(nom(fid)+' ya tiene su móvil',4000);
}
async function acepta(fid,si){
  const p=PIDE.get(fid);if(!p)return;
  if(!si){p.no=true;p.visto=Date.now();p.di({t:'no',txt:'El máster no lo ha aceptado'});pinta();return;}
  PIDE.delete(fid);vincula(fid,p.yo);p.di({t:'dentro',...await cierraPara(p.pk,{sec:S.j[fid]})});
}
function desvincula(fid){
  const m=L.get(fid),j={...S.j};delete j[fid];L.delete(fid);if(m)corta(m);
  for(const [k,x] of DADAS)if(x===fid)DADAS.delete(k);
  guarda({...S,j});
}
function pone(m,fid,siempre){
  if(!m.canal||!m.canal.vivo())return;
  const d=datos(fid),e=JSON.stringify(d);
  if(e!==m.env){m.env=e;m.v++;}else if(!siempre)return;
  m.refs=new Set([d.pj&&d.pj.img,...d.notas.map(n=>n.img)].filter(Boolean));
  m.canal.manda({t:'est',s:SES,v:m.v,d});
}
async function llega(m,fid,o){
  if(L.get(fid)!==m||typeof o.c!=='string'||!/^[\w-]{6,24}$/.test(o.c)||esJug())return;
  if(o.t==='adios'){m.cli.delete(o.c);pinta();return;}
  if(!m.cli.has(o.c)&&m.cli.size>=4)return;
  const nue=!m.cli.size;m.cli.set(o.c,Date.now());if(nue)pinta();
  if(o.t==='hola'){if(o.s!==SES||o.v!==m.v)pone(m,fid,true);else m.canal.manda({t:'ok',s:SES});return;}
  if(o.s!==SES)return;
  if(o.t==='tira'){   // la tirada que se le pide: solo la de su personaje, la del canal
    let r={ok:false,txt:'Ahora no se puede tirar'};try{if(window.__Pedir)r=await window.__Pedir.desde(fid,txt(o.p,60),{mio:true});}catch(e){console.warn('moviles: tirada',e);}
    if(L.get(fid)!==m)return;if(!r.ok)m.canal.manda({t:'notira',s:SES,p:txt(o.p,60),txt:r.txt||''});pone(m,fid);return;}
  if(o.t==='visto'){const n=leida(S,fid,(Array.isArray(o.ids)?o.ids:[]).slice(0,40),Date.now());if(n!==S){guarda(n);}pone(m,fid);return;}
  if(o.t==='resp'){const n=responde(S,fid,txt(o.id,80),{o:o.o,x:o.x},Date.now());
    if(n!==S){guarda(caja?vistas(n):n);toast(nom(fid)+' te ha contestado'+(caja?'':': míralo en «Móviles de los jugadores»'),7000);
      if(caja){const d=caja.querySelector('.mv-env');if(d)d.open=true;}else mesaPanelRender();}   // lo que dice no sale en el aviso: la pantalla puede estar a la vista
    pone(m,fid,true);return;}
  if(o.t==='img')for(const id of (Array.isArray(o.ids)?o.ids:[]).slice(0,40)){const x=m.refs.has(id)&&IMGS.get(id);m.canal.manda({t:'img',s:SES,id,src:x?await reducida(x):''});}
}
/* cada poco: los canales que tocan, los móviles que se han ido y lo que ha cambiado en la hoja */
function repasa(){
  const k=clave();
  if(camp!==k){   // otra campaña: sus móviles y sus notas
    for(const m of L.values())corta(m,'pausa');L.clear();if(sala){sala.canal.cierra();sala=null;}DADAS.clear();PIDE.clear();
    camp=k;try{S=norm(JSON.parse(localStorage.getItem(k)||'null'));}catch{S=norm(null);}
    B.para=null;B.nid='';if(caja)cierra();}
  if(!SB||esJug())return;
  if(S.sala&&(!sala||sala.s!==S.sala)){if(sala)sala.canal.cierra();abreSala().catch(e=>{console.warn('moviles',e);sala=null;});}
  for(const [fid,sec] of Object.entries(S.j))if(!L.has(fid)){const m={sec,canal:null,cli:new Map(),v:0,env:'',refs:new Set()};L.set(fid,m);abre1(m,fid).catch(e=>{console.warn('moviles',e);if(L.get(fid)===m)L.delete(fid);});}   // si no se puede abrir, se intenta otra vez en el siguiente repaso
  const ya=Date.now();let c=false;
  for(const [fid,p] of PIDE)if(ya-p.visto>12000){PIDE.delete(fid);c=true;}
  for(const [fid,m] of L){for(const [id,t] of m.cli)if(ya-t>VIDA){m.cli.delete(id);c=true;}
    if(m.cli.size)try{pone(m,fid);}catch(e){console.warn('moviles',e);}}
  if(c)pinta();
}

/* ---------- el código en la ventana de mesa ---------- */
const enlace=()=>WEB_URL+'/jugador.html#k='+S.sala;
const abiertas=()=>mesaEst.abiertas||[];
const conQR=()=>abiertas().find(n=>{const v=mesaVent(n);return v.que==='imagen'&&v.titulo===TIT_QR;})||0;
async function qrMesa(){
  const im=new Image();im.src='data:image/svg+xml,'+encodeURIComponent(qrSVG(enlace()).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" '));await im.decode();
  const c=document.createElement('canvas');c.width=c.height=900;c.getContext('2d').drawImage(im,0,0,900,900);
  const n=abiertas()[0]||1,v=mesaVent(n);if(n===1){_set_mesaIni(false);mesaEst.congelado=false;}
  v.que='imagen';v.titulo=TIT_QR;mesaEnvia({tipo:'imagen',src:c.toDataURL('image/png'),titulo:TIT_QR,ventana:n});
  if(v.telon)toast('El telón está bajado: súbelo para que se vea',4000);
  mesaPanelRender();pinta();
}

/* ---------- el panel ---------- */
const bt=(a,t,o='',c='')=>'<button type="button" class="btn sm'+(c?' '+c:'')+'" data-mv="'+a+'" '+o+'>'+t+'</button>';
const did=x=>'data-id="'+esc(x)+'"';
const para=()=>{const F=pjs().map(f=>f.id);return (B.para||[]).filter(x=>F.includes(x));};
const pub=it=>msNotaPublica(it)||msNotaPriv(it);   // de una nota sin publicar sale su parte para jugadores, nunca lo del máster
function peticionesHTML(){return [...PIDE].filter(([,p])=>!p.no).map(([f])=>'<div class="mv-pide" role="status"><p><b>Otro móvil quiere ser '+esc(nom(f))+'.</b> Si lo aceptas, el que tiene ahora deja de valer.</p>'+bt('acepta','Aceptar',did(f),'primary')+bt('rechaza','No aceptar',did(f))+'</div>').join('');}
function genteHTML(){
  const F=pjs(),P=para();if(!F.length)return '<p class="hint">La campaña aún no tiene personajes: créalos en «Personajes» y aparecerán aquí.</p>';
  return '<ul class="mv-pj">'+F.map(f=>{const c=conectado(f.id),v=!!S.j[f.id],n=sinLeer(S,f.id);
    return '<li><label class="chk"><input type="checkbox" data-mvc="para" '+did(f.id)+(P.includes(f.id)?' checked':'')+'> <span>'+esc(f.nombre||'Sin nombre')+'</span></label><span class="mv-est'+(c?' on':'')+'">'+(c?'Conectado':v?'Sin conexión':'Sin móvil')+(n?' · '+n+' sin leer':'')+'</span>'
      +(v?bt('desvincula','Desvincular',did(f.id)+' aria-label="Desvincular el móvil de '+esc(f.nombre)+'"','ghost'):'<span></span>')+'</li>';}).join('')+'</ul>'
    +(F.length>1?'<div class="mv-acc">'+(P.length===F.length?bt('ninguno','Quitar a todos'):bt('todos','Marcar a todos'))+'</div>':'');
}
function adjuntoHTML(){
  const it=B.nid&&cpGet(B.nid);
  if(it){const p=pub(it),t=p.sec.map(s=>[s.t,s.x].filter(Boolean).join(': ')).join(' ').trim(),im=fuente(it);
    return '<div class="mv-adj">'+(im?'<img src="'+esc(im)+'" alt="">':'')+'<p><b>'+esc(cpName(it))+'</b> · '+esc(tipoN(it))+'</p><p class="hint">'+(im||t?'El jugador verá '+junta([...(im?['la imagen']:[]),...(t?['este texto: «'+esc(t.slice(0,220))+(t.length>220?'…':'')+'»']:[])])+'.':'No tiene nada que un jugador pueda ver: ni imagen ni texto para jugadores.')+'</p>'+bt('sinadj','Quitar')+'</div>';}
  const R=B.q.trim()?halla({que:'notas',q:B.q}).l.slice(0,6):[];
  return R.length?'<ul class="mv-res">'+R.map(i=>'<li>'+bt('adjunta',esc(cpName(i))+' <small>'+esc(tipoN(i))+'</small>',did(i.id))+'</li>').join('')+'</ul>':B.q.trim()?'<p class="hint">No hay nada con ese nombre en la campaña.</p>':'';
}
function envioHTML(){
  const P=para(),sin=P.filter(f=>!conectado(f));
  return bt('envia',ic('speech')+' '+(P.length?'Enviar solo a '+esc(junta(P.map(nom))):'Enviar'),P.length?'':'disabled','primary')
    +'<p role="status">'+(!P.length?'Marca arriba quién la recibe.':sin.length?esc(junta(sin.map(nom)))+(sin.length>1?' no están conectados: la recibirán':' no está conectado: la recibirá')+' cuando abra su página, con esta app abierta.':(P.length>1?'Les':'Le')+' aparece al momento en su pantalla.')+'</p>';
}
function opHTML(){
  return (B.op.length?'<ol class="mv-op" aria-label="Respuestas para elegir">'+B.op.map((_,i)=>'<li><input type="text" data-mvo="'+i+'" maxlength="120" placeholder="Opción '+(i+1)+'" aria-label="Opción '+(i+1)+'">'+bt('opquita',ic('trash'),did(i)+' aria-label="Quitar la opción '+(i+1)+'"','ghost')+'</li>').join('')+'</ol>':'')
    +'<div class="mv-acc">'+(B.op.length<MAX_OP?bt('opmas',ic('plusc')+(B.op.length?' Otra opción':' Dar opciones para elegir')):'')+'<label class="chk"><input type="checkbox" data-mvc="lib"'+(B.lib?' checked':'')+'> <span>Puede escribir una respuesta</span></label></div>';
}
const respTxt=(n,r)=>[r.o>=0?'elige «'+n.op[r.o]+'»':'',r.x?'escribe «'+r.x+'»':''].filter(Boolean).join(' y ');
function enviadasHTML(){
  if(!S.m.length)return '';
  return '<details class="mv-env"><summary>Notas enviadas y respuestas ('+S.m.length+')</summary><ul>'+[...S.m].reverse().map(n=>{const it=n.nid&&cpGet(n.nid),r=n.t||(n.sec.find(s=>s.x)||{}).x||it&&cpName(it)||'Nota';
    return '<li><div><b>'+esc(r.length>90?r.slice(0,90)+'…':r)+'</b><p>'+n.para.map(f=>esc(nom(f))+': '+(n.resp[f]?'<strong>'+esc(respTxt(n,n.resp[f]))+'</strong>':n.visto[f]?'leída a las '+new Date(n.visto[f]).toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'}):'sin leer')).join(' · ')+'</p></div>'+bt('retira','Retirar',did(n.id)+' title="Desaparece de los móviles que la tengan"','ghost')+'</li>';}).join('')+'</ul></details>';
}
function qrHTML(){
  const ver=B.qr===null?!Object.keys(S.j).length:B.qr,n=conQR();
  return '<div class="mv-acc">'+bt('verqr',ic('movil')+' '+(ver?'Ocultar el código':'Conectar un móvil'),'aria-expanded="'+ver+'"')+(n?bt('quitaqr','Quitar el código de la mesa'):bt('mesaqr',ic('pantalla')+' Enseñar el código en la mesa'))+'</div>'
    +(ver?'<div class="mv-qr"><div>'+qrSVG(enlace())+'</div><div><p>Es el mismo para todos. Cada jugador lo escanea con la cámara y elige su personaje; solo la primera vez. Si ya ha entrado en la web con su cuenta en ese navegador, le sale directamente el suyo. No hace falta cuenta ni instalar nada.</p><div class="mv-acc">'+bt('copia','Copiar el enlace')+bt('nuevoqr','Cambiar el código','title="El de ahora deja de servir para entrar. Los móviles ya conectados siguen."')+'</div></div></div>':'');
}
const PARTES={qr:qrHTML,pide:peticionesHTML,gente:genteHTML,op:opHTML,adj:adjuntoHTML,envio:envioHTML,enviadas:enviadasHTML};
/* cada parte por separado y solo si cambia: lo que se está escribiendo no se toca */
function pinta(){
  if(!caja)return;
  for(const k in PARTES){const e=caja.querySelector('[data-mvp="'+k+'"]'),h=PARTES[k]();if(e.__h===h)continue;
    const a=e.contains(document.activeElement)?document.activeElement:null,d=a&&a.dataset,ab=!!e.querySelector('details[open]');
    e.__h=h;e.innerHTML=h;if(k==='op')for(const i of e.querySelectorAll('[data-mvo]'))i.value=B.op[i.dataset.mvo];if(ab){const x=e.querySelector('details');if(x)x.open=true;}
    if(a){const s=d.mv?'[data-mv="'+d.mv+'"]':d.mvc?'[data-mvc="'+d.mvc+'"]':d.mvo?'[data-mvo="'+d.mvo+'"]':'summary',x=[...e.querySelectorAll(s)].find(y=>y.dataset.id===d.id&&!y.disabled);(x||caja.querySelector('#mv-x')).focus({preventScroll:true});}}
}
function abre(fid){
  if(esJug())return;repasa();if(!S.sala)guarda({...S,sala:nuevoSecreto()});
  if(!Array.isArray(B.para))B.para=[];if(typeof fid==='string'&&pjDe(fid))B.para=[fid];
  if(!caja){
    caja=document.createElement('section');caja.id='movilespanel';caja.className='pedirpanel movilespanel';caja.setAttribute('role','dialog');caja.setAttribute('aria-labelledby','mv-t');
    caja.innerHTML='<header class="pt-cab"><h3 id="mv-t">Móviles de los jugadores</h3>'+bt('cierra','✕','aria-label="Cerrar" title="Cerrar (los móviles siguen conectados)"','ghost')+'</header><div data-mvp="pide"></div><div data-mvp="qr"></div>'
      +'<h4>Mandar una nota a</h4><div data-mvp="gente"></div><label class="f">Nota<textarea id="mv-x" rows="4" maxlength="'+MAX_TX+'" placeholder="Reconoces el sello del anillo: es el de tu padre."></textarea></label><div data-mvp="op"></div>'
      +'<label class="f">Título (opcional)<input type="text" id="mv-n" maxlength="80"></label><label class="f">Añadir una imagen o un documento de la campaña (opcional)<input type="search" id="mv-q" maxlength="80" placeholder="Buscar por nombre…"></label><div data-mvp="adj"></div>'
      +'<div data-mvp="enviadas"></div><div class="pt-pie" data-mvp="envio"></div>';
    document.body.append(caja);
    let t=0;caja.addEventListener('input',e=>{if(e.target.id==='mv-q'){clearTimeout(t);t=setTimeout(()=>{B.q=e.target.value;pinta();},200);}else if(e.target.dataset.mvo)B.op[e.target.dataset.mvo]=e.target.value;});
    caja.addEventListener('change',e=>{const d=e.target.dataset;if(d.mvc==='lib')B.lib=e.target.checked;if(d.mvc!=='para')return;const P=para().filter(x=>x!==d.id);B.para=e.target.checked?[...P,d.id]:P;pinta();});
    caja.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();cierra();}});
  }
  const hay=porVer(S);if(hay)S=vistas(S);guarda(S);repasa();$('#mv-x').focus({preventScroll:true});
  if(hay){const d=caja.querySelector('.mv-env');d.open=true;d.scrollIntoView({block:'nearest'});mesaPanelRender();}   // hay respuestas sin ver: a la vista
}
function cierra(){const c=caja;caja=null;if(c)c.remove();}
function manda(){
  const x=$('#mv-x'),t=$('#mv-n'),P=para(),it=B.nid&&cpGet(B.nid),p=it?pub(it):null,im=!!it&&!!fuente(it);
  if(!P.length)return;
  if(!x.value.trim()&&!(p&&(im||p.sec.length))){toast('Escribe la nota o añade algo de la campaña',4000);x.focus();return;}
  const n=envia(S,{para:P,t:t.value.trim()||(p&&p.n)||'',x:x.value,sec:p?p.sec:[],nid:im?it.id:'',op:B.op,lib:B.lib},Date.now());if(!n)return;
  x.value=t.value='';$('#mv-q').value='';B.q='';B.nid='';B.op=[];guarda(n);repasa();toast('Nota enviada a '+junta(P.map(nom)),3000);x.focus();
}
function hace(a,id){
  if(a==='abrir')abre(id);
  else if(a==='cierra')cierra();
  else if(a==='envia')manda();
  else if(a==='todos'){B.para=pjs().map(f=>f.id);pinta();}
  else if(a==='ninguno'){B.para=[];pinta();}
  else if(a==='adjunta'){B.nid=id;pinta();}
  else if(a==='sinadj'){B.nid='';pinta();}
  else if(a==='opmas'){const n=B.op.length?1:2;for(let i=0;i<n;i++)B.op.push('');pinta();const L=caja.querySelectorAll('[data-mvo]');L[L.length-n].focus();}
  else if(a==='opquita'){B.op.splice(+id,1);pinta();}
  else if(a==='retira')guarda(retira(S,id));
  else if(a==='acepta')acepta(id,true);
  else if(a==='rechaza')acepta(id,false);
  else if(a==='desvincula')Dlg.si('¿Desvincular el móvil de '+nom(id)+'? Tendrá que volver a escanear el código.',{aceptar:'Desvincular'}).then(ok=>{if(ok)desvincula(id);});
  else if(a==='verqr'){B.qr=!(B.qr===null?!Object.keys(S.j).length:B.qr);pinta();}
  else if(a==='mesaqr')qrMesa();
  else if(a==='quitaqr'){const n=conQR();if(n)mpPon(n,'nada');pinta();}
  else if(a==='copia')navigator.clipboard.writeText(enlace()).then(()=>toast('Enlace copiado'),()=>toast('No se ha podido copiar'));
  else if(a==='nuevoqr'){const n=conQR();guarda({...S,sala:nuevoSecreto()});repasa();if(n)qrMesa();toast('Código nuevo: el anterior ya no sirve para entrar');}
}
function inicia(){
  if(!window.__AppShell||!window.__AppShell.mesa||window.__Moviles)return;
  document.addEventListener('click',e=>{const b=e.target instanceof Element&&e.target.closest('[data-mv]');if(b&&!b.disabled)hace(b.dataset.mv,b.dataset.id);});
  document.addEventListener('hdm-mesa',pinta);
  setInterval(repasa,CADA);
  addEventListener('pagehide',()=>{for(const m of L.values())if(m.canal)m.canal.manda({t:'pausa'});});
  window.__Moviles={abre,enlace,conectados,porVer:()=>porVer(S)};
  mesaPanelRender();
}
export {inicia};
