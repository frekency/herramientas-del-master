/* ===== La página de un dispositivo (mando.html) =====
   La abre un móvil o un iPad al escanear el código QR de una ventana de mesa. No tiene datos ni reglas: pinta lo que manda la app de escritorio
   (js/solo-app/mandos.js) y le pide los cambios, que la app comprueba y hace (js/solo-app/mandos-acciones.js). No importa nada de la interfaz de la app:
   solo el canal cifrado (canal.js) y las claves públicas del proyecto.
   Dos modos, que decide la app: «master» (combate, grupo, ficha, escena y sonido) y «ver» (los jugadores: solo la escena, sin tocar nada).
   Un botón que pide algo lleva la acción en data-a, en JSON: {k:'turno',d:1}. Lo que solo cambia esta pantalla lleva data-u. */
import {SB_URL,SB_KEY} from '../cuenta/claves-cuenta.js';
import {abreCanal,nuevoId,valeSecreto} from './canal.js';

const $=s=>document.querySelector(s);
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ic=n=>`<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const ac=(o,cls,txt,ex='')=>`<button type="button" class="${cls}" data-a="${esc(JSON.stringify(o))}" ${ex}>${txt}</button>`;
const ui=(k,v,cls,txt,ex='')=>`<button type="button" class="${cls}" data-u="${k}" data-v="${esc(v)}" ${ex}>${txt}</button>`;
const sig=n=>(n<0?'−':'+')+Math.abs(n);
const lee=(k,d)=>{try{return localStorage.getItem(k)??d;}catch{return d;}},guarda=(k,v)=>{try{localStorage.setItem(k,v);}catch{}};

/* ---------- estado ---------- */
const PAGS=[['combate','Combate','sword'],['grupo','Grupo','people'],['ficha','Ficha','scroll'],['escena','Escena','image'],['sonido','Sonido','son']];
const secreto=(/(?:^#|&)k=([\w-]+)/.exec(location.hash)||[])[1]||'';
const YO=nuevoId();   // esta pestaña: dos pestañas del mismo móvil son dos dispositivos
const nombre=(()=>{const u=navigator.userAgent;return /iPad/.test(u)||/Macintosh/.test(u)&&navigator.maxTouchPoints>1?'iPad':/iPhone/.test(u)?'iPhone':/Android/.test(u)?(/Mobile/.test(u)?'Móvil Android':'Tableta Android'):'Navegador';})();
let S={},SES='',N=0,modo='',tit='',ult=0,canal=null,saludo=0,todo=true,muerto='';
const U={pag:lee('hdm-mando-pag','combate'),ficha:'turno',v:0,abre:'',n:'',adv:0,dano:null};
if(!PAGS.some(p=>p[0]===U.pag))U.pag='combate';
const ANCHO=matchMedia('(min-width:900px)');

/* ---------- la app ---------- */
function saluda(){
  saludo=Date.now();if(!canal||muerto)return;
  canal.manda({t:'hola',c:YO,s:SES,nom:nombre,pag:U.pag,ficha:U.ficha,v:U.v,ancho:ANCHO.matches,todo});
}
const ORD=new Map();   // órdenes sin respuesta: se repiten con el mismo id (la app no la hace dos veces)
function pide(a,alFin){
  if(!vive()){avisa('Sin conexión con la app',true);return;}
  const id=nuevoId(6);ORD.set(id,{a,n:0,t:0,rec:false,alFin});envia(id);ocupa();
}
function envia(id){const o=ORD.get(id);o.n++;o.t=Date.now();canal.manda({t:'acc',c:YO,s:SES,id,a:o.a});}
function ocupa(){const e=$('#carga');if(!ORD.size){e.hidden=true;return;}setTimeout(()=>{e.hidden=!ORD.size;},300);}
const vive=()=>!!canal&&canal.vivo()&&Date.now()-ult<13000&&!muerto;
function llega(o){
  if(o.t==='fin'){muerto='Este enlace ya no vale';tapa();return;}
  if(o.t==='pausa'){ult=0;tapa();return;}
  if(o.para!==YO)return;
  if(o.t==='est'){
    if(o.todo){if(SES!==o.s){IMG.clear();dadoVisto=undefined;}S={};SES=o.s;N=o.n;todo=false;}
    else{
      if(o.s!==SES||o.n!==N+(Object.keys(o.p).length?1:0)){todo=true;if(Date.now()-saludo>700)saluda();return;}   // se ha perdido algo: todo otra vez
      N=o.n;}
    ult=Date.now();
    if(modo!==o.modo){modo=o.modo;MARCO=null;$('#marco').textContent='';}
    tit=o.nombre||'Ventana '+o.vent;if(!U.v)U.v=o.vent;
    Object.assign(S,o.p);
    if(Object.keys(o.p).length||o.todo)pinta();
    alMarco(o.todo?null:o.p);tapa();return;}
  if(o.s!==SES)return;
  ult=Date.now();
  if(o.t==='img'){IMGP.delete(o.id);if(typeof o.src==='string'&&/^(data:image\/|$)/.test(o.src)){IMG.set(o.id,o.src);clearTimeout(imgT);imgT=setTimeout(()=>alMarco(null),120);}return;}
  const x=ORD.get(o.id);if(!x)return;
  if(o.t==='rec'){x.rec=true;x.t=Date.now();return;}
  if(o.t==='res'){ORD.delete(o.id);ocupa();if(o.txt)avisa(o.txt,!o.ok);else if(!o.ok)avisa('No se ha podido',true);if(x.alFin)x.alFin(o.ok);}
}
function repaso(){
  const ya=Date.now();
  if(!muerto&&canal){
    if(ya-saludo>(todo||ya-ult>7000?2000:9000)){if(ya-ult>7000)todo=true;saluda();}
    for(const [id,o] of ORD){
      if(o.rec){if(ya-o.t>45000)ORD.delete(id);continue;}   // recibida: una tirada puede tardar en caer
      if(ya-o.t>1500){if(o.n>=5){ORD.delete(id);avisa('La app no responde: no se ha hecho',true);}else envia(id);}}
    ocupa();}
  tapa();
}
function tapa(){
  const v=vive()&&!todo,off=S.off;$('#est').textContent=v?'En vivo':canal&&canal.vivo()?'Esperando a la app':'Sin conexión';$('#est').classList.toggle('ok',v);
  const t=muerto?[muerto,'Pide un código nuevo en la app: Pantalla del máster › Ver el QR.']:v&&off?[off,'']:v?null:ult||SES?['Sin conexión con la app','Vuelve sola en cuanto la app esté abierta y haya internet.']:['Conectando con la app…','La app de escritorio tiene que estar abierta.'];
  $('#tapa').hidden=!t;if(t){$('#tapa-t').textContent=t[0];$('#tapa-p').textContent=t[1];}
}
let avT=0;
function avisa(t,mal){const e=$('#aviso');e.textContent=t;e.className=mal?'on mal':'on';clearTimeout(avT);avT=setTimeout(()=>{e.className='';},mal?4500:2600);}

/* ---------- páginas ---------- */
const barra=(pg,max)=>{const p=max>0?Math.max(0,Math.min(100,Math.round(100*pg/max))):0;return `<span class="pgb"><i class="${p<=25?'bajo':p<=50?'med':''}" style="width:${p}%"></i></span>`;};
const vida=c=>`<b class="pgn">${c.pg}<small>/${c.max}</small>${c.tmp?`<em>+${c.tmp}</em>`:''}</b>`;
const chips=l=>(l||[]).map(x=>`<span class="ch">${esc(x.t)}${x.r!=null?' · '+x.r:''}</span>`).join('');
/* daño, curación y puntos temporales: la cantidad se escribe o se pulsa. f(m,n) es la acción */
const CANT=()=>Math.max(0,Math.min(9999,parseInt(U.n,10)||0));
function vidaPanel(quien,k){
  return `<div class="vp"><div class="cant">${[1,5,10].map(n=>ui('mas',n,'bt','+'+n)).join('')}<input id="cant" type="number" inputmode="numeric" min="0" max="9999" placeholder="0" aria-label="Cantidad" value="${esc(U.n)}">${ui('mas',0,'bt','Borrar')}</div>
    <div class="tres"><button type="button" class="bt mal" data-pg="dmg" data-k="${k}" data-id="${esc(quien)}">Daño</button><button type="button" class="bt bien" data-pg="heal" data-k="${k}" data-id="${esc(quien)}">Curar</button><button type="button" class="bt" data-pg="temp" data-k="${k}" data-id="${esc(quien)}">Temporales</button></div></div>`;
}
const pips=(max,libres,a,d)=>max>8?`${ac(a(1),'bt mini','−',`aria-label="Gastar: ${esc(d)}"`)}<b class="num">${libres}/${max}</b>${ac(a(-1),'bt mini','+',`aria-label="Recuperar: ${esc(d)}"`)}`
  :`<span class="pips">${Array.from({length:max},(_,i)=>ac(a(i<libres?1:-1),'pip'+(i<libres?' on':''),'',`aria-label="${esc(d)}: ${i<libres?'gastar':'recuperar'} uno"`)).join('')}</span>`;
function pgCombate(){
  const c=S.combate;if(!c)return ESPERA;
  if(!c.lista.length)return '<p class="vacio">No hay nadie en el combate. Añade criaturas en la app.</p>';
  return `<div class="ronda">${c.act?`Ronda <b>${c.ronda}</b>`:'El combate no ha empezado'}</div><ol class="orden">${c.lista.map(x=>{
    const ab=U.abre===x.id;
    return `<li class="cr${x.id===c.turno?' turno':''}${x.cae?' cae':''}" style="--c:${esc(x.col||'#888')}"><button type="button" class="fila" data-u="abre" data-v="${esc(x.id)}" aria-expanded="${ab}">
      <span class="ini">${x.ini??'–'}</span><span class="qn"><b>${esc(x.n)}</b>${x.oc?'<span class="ch os">Oculto</span>':''}${x.mu?'<span class="ch mal">Muerto</span>':''}${chips(x.con)}</span><span class="qp">${vida(x)}${barra(x.pg,x.max)}</span></button>${ab?panelCr(x):''}</li>`;}).join('')}</ol>`;
}
function panelCr(x){
  const tiene=new Set((x.con||[]).map(k=>k.k)),ago=(x.con||[]).find(k=>k.k==='agotamiento');
  return `<div class="panel">${vidaPanel(x.id,'pg')}
    ${x.pj&&x.cae&&!x.mu?`<div class="lin"><span>Muerte: éxitos</span>${[1,2,3].map(n=>ac({k:'muerte',id:x.id,q:'ds',n:x.ds===n?n-1:n},'pip'+(n<=x.ds?' on':''),'',`aria-label="${n} éxitos"`)).join('')}<span>fallos</span>${[1,2,3].map(n=>ac({k:'muerte',id:x.id,q:'df',n:x.df===n?n-1:n},'pip mal'+(n<=x.df?' on':''),'',`aria-label="${n} fallos"`)).join('')}</div>`:''}
    ${x.la?`<div class="lin"><span>Acciones legendarias</span>${pipsN(x.la,n=>({k:'legend',id:x.id,q:'la',n}),'Acciones legendarias')}</div>`:''}
    <div class="dos">${ui('verficha',x.id,'bt',ic('scroll')+' Ver ficha')}${ac({k:'oculto',id:x.id},'bt',x.oc?'Mostrar a los jugadores':'Ocultar')}</div>
    <details data-det="con"${U.con?' open':''}><summary>Estados</summary><div class="conds">${(S.cat||[]).map(([k,t])=>k==='agotamiento'
      ?`<span class="ago">${ac({k:'cond',id:x.id,c:k,d:-1},'bt mini','−','aria-label="Menos agotamiento"')}<span${ago?' class="on"':''}>${esc(ago?ago.t:t)}</span>${ac({k:'cond',id:x.id,c:k,d:1},'bt mini','+','aria-label="Más agotamiento"')}</span>`
      :ac({k:tiene.has(k)?'quitacond':'cond',id:x.id,c:k},'bt cond',esc(t),`aria-pressed="${tiene.has(k)}"`)).join('')}</div></details></div>`;
}
const pipsN=([v,max],a,d)=>`<span class="pips">${Array.from({length:max},(_,i)=>ac(a(i<v?v-1:v+1),'pip'+(i<v?' on':''),'',`aria-label="${esc(d)}: ${i<v?'gastar':'recuperar'} una"`)).join('')}</span>`;
function pgGrupo(){
  const g=S.grupo;if(!g)return ESPERA;
  if(!g.lista.length)return '<p class="vacio">La campaña aún no tiene personajes.</p>';
  return `<div class="grupo">${g.lista.map(j=>{const ab=U.abre===j.id;
    return `<article class="pj${j.pg<=0?' cae':''}" style="--c:${esc(j.col||'#888')}"><button type="button" class="pjh" data-u="abre" data-v="${esc(j.id)}" aria-expanded="${ab}"><span class="qn"><b>${esc(j.n)}</b><small>${esc(j.cls||'')}${j.ca?' · CA '+j.ca:''}</small></span>${vida(j)}${barra(j.pg,j.max)}</button>
      ${(j.con||[]).length||j.agot?`<div class="chs">${chips(j.con)}${j.agot&&!(j.con||[]).some(k=>k.k==='agotamiento')?`<span class="ch">Agotamiento ${j.agot}</span>`:''}</div>`:''}
      ${ab?vidaPanel(j.id,'pj'):''}
      ${(j.esp||[]).map(e=>`<div class="lin"><span>Conjuros de nivel ${e.lv}</span>${pips(e.max,e.max-e.uso,d=>({k:'pjslot',id:j.id,lv:e.lv,d}),'Espacios de nivel '+e.lv)}</div>`).join('')}
      ${j.pacto&&j.pacto.max?`<div class="lin"><span>Pacto (nivel ${j.pacto.nivel})</span>${pips(j.pacto.max,j.pacto.max-j.pacto.uso,d=>({k:'pjpact',id:j.id,d}),'Espacios de pacto')}</div>`:''}
      ${(j.rec||[]).filter(r=>r.max>0).map(r=>`<div class="lin"><span>${esc(r.n)}</span>${pips(r.max,r.max-r.uso,d=>({k:'pjrec',id:j.id,r:r.id,d}),r.n)}</div>`).join('')}</article>`;}).join('')}</div>`;
}
/* los dados y los bonificadores de ataque de un texto se pueden pulsar */
function dados(t,quien,etq){
  const at=/ataque|impact|hit/i.test(t);
  return esc(t).replace(/(?<![\w&#])(?:(\d{0,2})d(4|6|8|10|12|20|100)(?:\s*([+\-−–])\s*(\d{1,3})(?![\dd]))?|\+(\d{1,2})(?![\d%]))/g,(m,n,d,s,b,h)=>{
    if(h!==undefined)return at?tirable('1d20+'+h,quien,etq,m):m;
    return tirable((n||1)+'d'+d+(b?(s==='+'?'+':'-')+b:''),quien,etq,m,d!=='20');});
}
const tirable=(ex,quien,etq,txt,dano)=>`<button type="button" class="dd" data-tira="${esc(ex)}" data-quien="${esc(quien)}" data-etq="${esc(etq)}"${dano?' data-dano="1"':''}>${txt}</button>`;
function pgFicha(){
  const c=S.combate,f=S.ficha;if(!f)return ESPERA;
  const quien=c&&c.lista.length?`<label class="de">Ficha de <select id="de"><option value="turno">Quien tiene el turno</option>${c.lista.map(x=>`<option value="${esc(x.id)}"${U.ficha===x.id?' selected':''}>${esc(x.n)}</option>`).join('')}</select></label>`:'';
  return quien+(f.vacia?'<p class="vacio">No hay nadie en el combate.</p>':ficha(f));
}
function ficha(f){
  let h=`<article class="sb"><header><h2>${esc(f.n)}</h2>${f.sub?`<p>${esc(f.sub)}</p>`:''}</header><div class="sbv">${vida(f)}${barra(f.pg,f.max)}</div>${(f.con||[]).length?`<div class="chs">${chips(f.con)}</div>`:''}`;
  if(f.sin)return h+`<p>CA ${f.ca??'–'}</p><p class="notas">${esc(f.notas||'')}</p></article>`;
  h+=`<div class="dat"><span>CA <b>${esc(f.ca)}</b></span>${f.vel?`<span>Vel. <b>${esc(f.vel)}</b></span>`:''}<span>Inic. ${tirable('1d20'+f.ini.replace('−','-'),f.n,'Iniciativa',esc(f.ini))}</span></div>
    <div class="adv" role="group" aria-label="Modo de las tiradas de d20">${[[-1,'Desventaja'],[0,'Normal'],[1,'Ventaja']].map(([v,t])=>ui('adv',v,'bt',t,`aria-pressed="${U.adv===v}"`)).join('')}</div>
    <table class="ab"><thead><tr><th></th>${f.ab.map(a=>`<th>${esc(a[0])}</th>`).join('')}</tr></thead><tbody><tr><th>Valor</th>${f.ab.map(a=>`<td>${a[1]}</td>`).join('')}</tr><tr><th>Prueba</th>${f.ab.map(a=>`<td>${tirable('1d20'+mas(a[2]),f.n,'Prueba de '+a[0],sig(a[2]))}</td>`).join('')}</tr><tr><th>Salv.</th>${f.ab.map(a=>`<td>${tirable('1d20'+mas(a[3]),f.n,'Salvación de '+a[0],sig(a[3]))}</td>`).join('')}</tr></tbody></table>
    <dl>${f.lin.map(([l,v])=>`<div><dt>${esc(l)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${f.lr?`<div class="lin"><span>Resistencia legendaria</span>${pipsN(f.lr,n=>({k:'legend',id:f.id,q:'lr',n}),'Resistencia legendaria')}</div>`:''}`;
  for(const [t,l] of f.sec){
    h+=`<h3>${esc(t)}</h3>`;
    if(/legendarias/i.test(t)&&f.la)h+=`<div class="lin"><span>Quedan</span>${pipsN(f.la,n=>({k:'legend',id:f.id,q:'la',n}),'Acciones legendarias')}</div>`;
    for(const a of l)h+=`<div class="rasgo${a.gas?' gas':''}"><h4>${esc(a.n)}${a.dia?` <span class="ch">${a.dia[0]}/${a.dia[1]} usados</span>`:''}</h4><p>${dados(a.t,f.n,a.n)}</p>
      ${a.dia?`<div class="usos">${ac({k:'usodia',id:f.id,a:a.n,n:Math.min(a.dia[1],a.dia[0]+1)},'bt','Usar',a.dia[0]>=a.dia[1]?'disabled':'')}${ac({k:'usodia',id:f.id,a:a.n,n:Math.max(0,a.dia[0]-1)},'bt','Devolver',a.dia[0]?'':'disabled')}</div>`:a.gas!==null?`<div class="usos">${ac({k:'recarga',id:f.id,a:a.n},'bt',a.gas?'Recargar':'Marcar usada')}<small>${esc(a.tag)}</small></div>`:''}</div>`;}
  if(f.spc)h+=`<h3>Conjuros</h3><p>${f.spc.cd!=null?'CD '+esc(f.spc.cd):''}${f.spc.atk!=null?' · Ataque '+tirable('1d20'+mas(+f.spc.atk||0),f.n,'Ataque de conjuro',sig(+f.spc.atk||0)):''}</p><p>${f.spc.l.map(x=>esc(Array.isArray(x)?x.join(' '):typeof x==='object'&&x?x.n||'':x)).filter(Boolean).join(', ')}</p>`;
  return h+'</article>';
}
const mas=n=>n?(n<0?'-':'+')+Math.abs(n):'';
const ventanas=(l,v)=>l.length>1?`<label class="de">Ventana <select id="vent">${l.map(x=>`<option value="${x.n}"${x.n===v?' selected':''}>${x.n}${x.t?' · '+esc(x.t):''}${x.disp?' (dispositivo)':''}</option>`).join('')}</select></label>`:'';
let mover=false;
function pgEscena(){
  const e=S.escena;if(!e)return ESPERA;
  const w=e.vents.find(x=>x.n===e.v),v=e.v;
  return ventanas(e.vents,v)+`<div class="dos">${ac({k:'telon',v,on:!(w&&w.telon)},'bt',w&&w.telon?'Subir el telón':'Bajar el telón')}${ac({k:'limpiar',v},'bt','Limpiar')}</div>
    ${e.capas.length?`<div class="dos">${ui('mover',1,'bt',mover?'Terminar de mover':'Mover elementos',`aria-pressed="${mover}"`)}</div><h3>Elementos</h3><ul class="els">${e.capas.map(c=>`<li><span>${esc(c.n)}</span>${ac({k:'ver',v,id:c.id,on:!c.on},'bt',c.on?'Visible':'Oculto',`aria-pressed="${c.on}" aria-label="${esc(c.n)}: visible"`)}</li>`).join('')}</ul>`:'<p class="vacio">Esta ventana no tiene ninguna escena puesta.</p>'}
    ${e.bor?`<div class="dos">${ac({k:'borrador',v},'bt','Enviar la escena preparada en la app')}</div>`:''}
    ${e.pl.length?`<h3>Escenas guardadas</h3><div class="conds">${e.pl.map(p=>ac({k:'plantilla',v,id:p.id},'bt',esc(p.n))).join('')}</div>`:''}
    ${e.cu.length?`<h3>Cuentas atrás</h3><ul class="els">${e.cu.map(c=>`<li><span>${esc(c.n)}</span>${ac({k:'cuenta',id:c.id,m:'play'},'bt',c.corre?'Pausar':'Empezar')}${ac({k:'cuenta',id:c.id,m:'reset'},'bt','Reiniciar')}</li>`).join('')}</ul>`:''}`;
}
function pgSonido(){
  const s=S.sonido;if(!s)return ESPERA;
  if(!s.vents.length)return '<p class="vacio">El sonido sale por las ventanas de mesa abiertas en un monitor, y ahora no hay ninguna.</p>';
  return s.vents.map(w=>`<section class="son"><h3>Ventana ${w.n}${w.t?' · '+esc(w.t):''}</h3>${w.telon?'<p class="nota">Con el telón bajado está en silencio.</p>':''}
    ${!w.esc?'<p class="nota">No tiene ninguna escena puesta: envíale una desde «Escena».</p>':(w.capas.length?w.capas.map(c=>`<div class="pista"><span>${esc(c.f||'Ambiente')}</span>${ac({k:'son',v:w.n,id:c.id,on:!c.on},'bt',c.on?'Parar':'Sonar',`aria-pressed="${c.on}"`)}<label>Volumen <input type="range" min="0" max="100" value="${+c.vol||0}" data-vol="${esc(c.id)}" data-ven="${w.n}"></label></div>`).join(''):'<p class="nota">Sin sonido ambiente.</p>')
      +(s.amb.length?`<div class="conds">${s.amb.map(a=>ac({k:'amb',v:w.n,id:a.id},'bt',esc(a.n))).join('')}</div>`:'')}</section>`).join('');
}
const ESPERA='<p class="vacio">Cargando…</p>';
const PINTA={combate:pgCombate,grupo:pgGrupo,ficha:pgFicha,sonido:pgSonido};
const HTML=new WeakMap();
/* solo se toca lo que cambia, y sin perder lo que se está escribiendo ni el sitio de la página */
function pon(e,h){
  if(HTML.get(e)===h)return;HTML.set(e,h);
  const f=document.activeElement,id=f&&e.contains(f)?f.id:'',a=f&&e.contains(f)?f.dataset.a||f.dataset.v:'';
  e.innerHTML=h;
  if(id){const x=document.getElementById(id);if(x)x.focus({preventScroll:true});}
  else if(a){const x=[...e.querySelectorAll('button')].find(b=>(b.dataset.a||b.dataset.v)===a);if(x)x.focus({preventScroll:true});}
}
let arrastra=false;
function pinta(){
  if(arrastra)return;   // con el dedo en el volumen no se repinta
  const ver=modo==='ver';document.body.className=(ver?'ver':'')+(ANCHO.matches?' ancho':'');
  $('#tit').textContent=tit||'Mesa del máster';document.title=tit||'Mesa del máster';
  const enEsc=ver||U.pag==='escena';
  $('#escena').hidden=!enEsc;$('#pag').hidden=enEsc;
  if(enEsc){marco();if(!ver)pon($('#esctl'),pgEscena());}
  else{
    const dos=U.pag==='combate'&&ANCHO.matches&&S.combate&&S.combate.lista.length;
    $('#pag').classList.toggle('dos-col',!!dos);
    pon($('#pag'),dos?`<div>${pgCombate()}</div><div>${pgFicha()}</div>`:PINTA[U.pag]());}
  $('#nav').hidden=ver||!modo;
  pon($('#nav'),PAGS.map(([k,t,i])=>ui('pag',k,'',ic(i)+`<span>${t}</span>`,U.pag===k?'aria-current="page"':'')).join(''));
  const c=S.combate,T=!ver&&(U.pag==='combate'||U.pag==='ficha')&&c&&c.act;
  $('#turnos').hidden=!T;
  if(T){const q=c.lista.find(x=>x.id===c.turno);pon($('#turnos'),ac({k:'turno',d:-1},'bt',ic('prev'),'aria-label="Turno anterior"')+ac({k:'deshacer'},'bt',ic('undo'),`aria-label="Deshacer el último cambio"${c.des?'':' disabled'}`)+ac({k:'turno',d:1},'bt lat',`<span><small>Turno de ${esc(q?q.n:'–')}</small>Siguiente</span>`+ic('next')));}
  pregunta(ver?null:c&&c.dlg);
}
/* la app pregunta algo: se responde desde aquí */
function pregunta(d){
  const e=$('#dlg');if(!d||!(U.pag==='combate'||U.pag==='ficha')){if(e.open)e.close();return;}
  pon(e,`<p>${esc(d.txt)}</p>${d.bot.length?`<div class="conds">${d.bot.map((b,n)=>ac({k:'dlg',n},'bt',esc(b))).join('')}</div>`:'<p class="nota">Respóndelo en el ordenador.</p>'}`);
  if(!e.open)e.showModal();
}

/* ---------- la escena: la misma página que enseña la mesa (mesa.html), en un marco ---------- */
let MARCO=null,marcoListo=false,dadoVisto;const IMG=new Map(),IMGP=new Map();let imgT=0;
function marco(){
  if(MARCO||!modo)return;marcoListo=false;mover=false;
  MARCO=document.createElement('iframe');MARCO.title='Lo que enseña la ventana';MARCO.src='mesa.html?mando='+(modo==='ver'?'ver':'1');$('#marco').append(MARCO);
}
const aMarco=p=>MARCO&&MARCO.contentWindow.postMessage(p,location.origin);
/* cambia las referencias a imágenes («i12») por la imagen; las que faltan se piden a la app y mientras tanto no se enseñan */
function conImagenes(p){
  const falta=new Set(),src=r=>{if(!r)return '';if(IMG.has(r))return IMG.get(r);falta.add(r);return '';};
  let q=p;
  if(p.tipo==='imagen'){const s=src(p.src);q=s?{...p,src:s}:{tipo:'aviso',titulo:p.titulo||'',texto:IMG.has(p.src)?'No se ha podido cargar la imagen':'Cargando la imagen…'};}
  else if(p.tipo==='iniciativa')q={...p,lista:p.lista.map(e=>({...e,tok:src(e.tok)}))};
  else if(p.tipo==='escena')q={...p,fsrc:src(p.fsrc),capas:p.capas.map(c=>c.tipo==='imagen'?{...c,src:src(c.src)}:c.tipo==='mapa'?{...c,src:/^https:/.test(c.src)?c.src:src(c.src),...(c.areas?{areas:src(c.areas)}:{}),tokens:c.tokens.map(t=>({...t,src:src(t.src)}))}:c).filter(c=>c.tipo!=='imagen'||c.src)};
  const ya=Date.now(),ids=[...falta].filter(i=>ya-(IMGP.get(i)||0)>8000);
  if(ids.length&&canal){ids.forEach(i=>IMGP.set(i,ya));for(let i=0;i<ids.length;i+=40)canal.manda({t:'img',c:YO,s:SES,ids:ids.slice(i,i+40)});}
  return q;
}
function alMarco(p){   // p: las partes que han cambiado; null, todas
  if(!MARCO||!marcoListo||S.mesa===undefined)return;
  const va=k=>S[k]!==undefined&&(!p||k in p);
  if(va('telon'))aMarco(S.telon||{tipo:'telon',activo:false});
  if(va('cu'))aMarco(S.cu||{tipo:'cuentas',lista:[]});
  if(va('grp'))aMarco(S.grp||{tipo:'grupo',lista:[]});
  if(va('mesa'))aMarco(conImagenes(S.mesa));
  if(va('ini')&&S.ini)aMarco(conImagenes(S.ini));
  if(S.dado!==undefined){const id=S.dado?S.dado.id:'';if(dadoVisto!==undefined&&id&&id!==dadoVisto)aMarco({tipo:'dados',notacion:S.dado.notacion});dadoVisto=id;}   // la que ya estaba al entrar no se repite
}
addEventListener('message',e=>{
  if(!MARCO||e.source!==MARCO.contentWindow||e.origin!==location.origin||!e.data)return;const d=e.data;
  if(d.mesaListo){marcoListo=true;alMarco(null);if(mover)aMarco({tipo:'mover',on:true});}
  else if(d.mesaAccion&&modo==='master'){pide({...d.mesaAccion,v:S.escena?S.escena.v:U.v},ok=>{if(!ok)alMarco(null);});}   // si no se ha podido, cada cosa vuelve a su sitio
  else if(d.mesaResultado&&S.dado)canal.manda({t:'dado',c:YO,s:SES,id:S.dado.id,r:d.mesaResultado});
});

/* ---------- lo que se pulsa ---------- */
const HACE={
  pag:v=>{U.pag=v;U.abre='';guarda('hdm-mando-pag',v);if(mover){mover=false;aMarco({tipo:'mover',on:false});}scrollTo(0,0);saluda();},
  abre:v=>{U.abre=U.abre===v?'':v;U.n='';},
  mas:v=>{U.n=+v?String(Math.min(9999,CANT()+ +v)):'';},
  adv:v=>{U.adv=+v;},
  verficha:v=>{U.ficha=v;if(!ANCHO.matches){U.pag='ficha';scrollTo(0,0);}delete S.ficha;saluda();},
  mover:()=>{mover=!mover;aMarco({tipo:'mover',on:mover});},
};
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b){return;}
  const d=b.dataset;
  if(d.a)pide(JSON.parse(d.a));
  else if(d.u&&HACE[d.u]){HACE[d.u](d.v);pinta();}
  else if(d.pg){const n=CANT();if(!n){avisa('Escribe antes una cantidad',true);const i=$('#cant');if(i)i.focus();return;}
    pide({k:d.k,id:d.id,m:d.pg,n});U.n='';pinta();}
  else if(d.tira){const d20=/^1d20/.test(d.tira);pide({k:'tira',ex:d.tira,quien:d.quien,etq:d.etq,dano:!!d.dano,adv:d20?U.adv:0,pen:d20&&S.ficha?S.ficha.pen:0});if(d20&&U.adv){U.adv=0;pinta();}}
});
$('#dlg').addEventListener('cancel',e=>e.preventDefault());   // la pregunta sigue abierta en la app
document.addEventListener('toggle',e=>{if(e.target.dataset&&e.target.dataset.det==='con')U.con=e.target.open;},true);
document.addEventListener('input',e=>{if(e.target.id==='cant')U.n=e.target.value;else if(e.target.dataset.vol)arrastra=true;});
document.addEventListener('change',e=>{const t=e.target;
  if(t.id==='de'){U.ficha=t.value;delete S.ficha;saluda();pinta();}
  else if(t.id==='vent'){U.v=+t.value;saluda();}
  else if(t.dataset.vol){arrastra=false;pide({k:'vol',v:+t.dataset.ven,id:t.dataset.vol,n:+t.value});}});
ANCHO.addEventListener('change',()=>{saluda();pinta();});

/* la pantalla no se apaga mientras se mira; al volver a la pestaña se rehace la conexión, que el móvil corta */
let luz=null;
async function despierta(){try{if(navigator.wakeLock&&!luz&&document.visibilityState==='visible'){luz=await navigator.wakeLock.request('screen');luz.addEventListener('release',()=>{luz=null;});}}catch{}}
document.addEventListener('pointerdown',despierta);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;despierta();if(canal&&Date.now()-ult>8000){todo=true;canal.reabre();}});
addEventListener('pagehide',()=>{if(canal)canal.manda({t:'adios',c:YO});});
addEventListener('pageshow',e=>{if(e.persisted){todo=true;saluda();}});
addEventListener('hashchange',()=>location.reload());   // otro código con la página ya abierta

async function arranca(){
  if(!valeSecreto(secreto)){muerto='Aquí falta el código';tapa();return;}
  if(!window.supabase){muerto='No se ha podido cargar la página: comprueba internet y recárgala';tapa();return;}
  const SB=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  canal=await abreCanal(SB,secreto,{soy:'movil',alLlegar:llega,alEstado:v=>{if(v)saluda();tapa();}});
  setInterval(repaso,500);despierta();
}
arranca();
