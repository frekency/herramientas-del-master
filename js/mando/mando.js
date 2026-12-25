/* ===== La página de un dispositivo (mando.html) =====
   La abre un móvil o un iPad al escanear el código QR de una ventana de mesa. No tiene datos ni reglas: pinta lo que manda la app de escritorio
   (js/solo-app/mandos.js) y le pide los cambios, que la app comprueba y hace (js/solo-app/mandos-acciones.js). No importa nada de la interfaz de la app:
   solo el canal cifrado (canal.js), las claves públicas del proyecto, el repintado (pintar.js) y los bloques sin acciones propias (bloques.js).
   Dos modos, que decide la app: «master» (lo maneja) y «ver» (los jugadores: miran, y tiran cuando el máster se lo pide).
   La app manda en «pant» las pantallas del dispositivo; cada una es la ventana de mesa, una escena guardada o una lista de bloques. Solo llegan los datos de la que se está viendo. */
import {SB_URL,SB_KEY} from '../cuenta/claves-cuenta.js';
import {abreCanal,nuevoId,valeSecreto} from './canal.js';
import {esc,ic,ac,ui,sig,vacio,ESPERA,foto,pon,olvida} from './pintar.js';
import {nota,notas,galeria,arte,enviar,visor,dados,DADOS,MAX_DADOS,unD20,cuantos,cuentas,late,desfase,texto} from './bloques.js';
import '../libro/tiras.js';   // la flecha de las filas que se deslizan

const $=s=>document.querySelector(s);
const lee=(k,d)=>{try{return localStorage.getItem(k)??d;}catch{return d;}},guarda=(k,v)=>{try{localStorage.setItem(k,v);}catch{}};

/* ---------- estado ---------- */
const secreto=(/(?:^#|&)k=([\w-]+)/.exec(location.hash)||[])[1]||'';
const YO=nuevoId();   // esta pestaña: dos pestañas del mismo móvil son dos dispositivos
const nombre=(()=>{const u=navigator.userAgent;return /iPad/.test(u)||/Macintosh/.test(u)&&navigator.maxTouchPoints>1?'iPad':/iPhone/.test(u)?'iPhone':/Android/.test(u)?(/Mobile/.test(u)?'Móvil Android':'Tableta Android'):'Navegador';})();
let S={},SES='',N=0,modo='',tit='',mia=1,ult=0,canal=null,saludo=0,todo=true,muerto='';
const PAG='hdm-mando-pag-'+[...secreto].reduce((h,c)=>Math.imul(h,31)+c.charCodeAt(0)|0,7).toString(36);   // la última pantalla vista con este enlace (sin guardar el enlace)
/* lo elegido en este dispositivo. nota: la abierta en un buscador {b (bloque), id, y (por dónde iba la lista)}; vis: la imagen en grande; elige: qué se va a enviar a una ventana */
const U={pag:lee(PAG,''),ficha:'turno',v:0,abre:'',n:'',adv:0,nota:null,vis:null,elige:null,tira:{g:{},mod:0,adv:0,quien:''}};
const ANCHO=matchMedia('(min-width:900px)');

/* ---------- la app ---------- */
function saluda(){
  saludo=Date.now();if(!canal||muerto)return;
  canal.manda({t:'hola',c:YO,s:SES,nom:nombre,pag:U.pag,ficha:U.ficha,v:U.v,ancho:ANCHO.matches,todo,nv:U.vis&&U.vis.nv||U.nota&&U.nota.id||''});
}
const ORD=new Map();   // órdenes sin respuesta: se repiten con el mismo id (la app no la hace dos veces)
/* alFin(ok,dat) se llama siempre, también si la app no contesta */
function pide(a,alFin,callado){
  if(!vive()){if(!callado)avisa('Sin conexión con la app',true);if(alFin)alFin(false);return;}
  const id=nuevoId(6);ORD.set(id,{a,n:0,t:0,rec:false,alFin});envia(id);ocupa();
}
function deja(id){const x=ORD.get(id);ORD.delete(id);ocupa();if(x&&x.alFin)x.alFin(false);}
function envia(id){const o=ORD.get(id);o.n++;o.t=Date.now();canal.manda({t:'acc',c:YO,s:SES,id,a:o.a});}
function ocupa(){const e=$('#carga');if(!ORD.size){e.hidden=true;return;}setTimeout(()=>{e.hidden=!ORD.size;},300);}
const vive=()=>!!canal&&canal.vivo()&&Date.now()-ult<13000&&!muerto;
function llega(o){
  if(o.t==='fin'){muerto='Este enlace ya no vale';tapa();return;}
  if(o.t==='pausa'){ult=0;tapa();return;}
  if(o.para!==YO)return;
  if(o.t==='est'){
    if(o.todo){if(SES!==o.s){IMG.clear();IMGP.clear();dadoVisto=momVisto=undefined;for(const B of BUS.values())B.l=null;}for(const B of BUS.values())B.mal=false;S={};SES=o.s;N=o.n;todo=false;}
    else{
      if(o.s!==SES||o.n!==N+(Object.keys(o.p).length?1:0)){todo=true;if(Date.now()-saludo>700)saluda();return;}   // se ha perdido algo: todo otra vez
      N=o.n;}
    ult=Date.now();if(Number.isFinite(o.ya))desfase(ult-o.ya);
    if(modo!==o.modo){modo=o.modo;U.vis=U.nota=U.elige=null;MARCO=null;$('#marco').textContent='';}
    tit=o.nombre||'Ventana '+o.vent;mia=o.vent;if(!U.v)U.v=o.vent;
    Object.assign(S,o.p);
    if(Object.keys(o.p).length||o.todo)pinta();
    alMarco(o.todo||'pag' in o.p?null:o.p);tapa();
    if(S.pag&&S.pag!==U.pag&&Date.now()-saludo>2000)saluda();   // la app sirve otra pantalla: se perdió el aviso
    return;}
  if(o.s!==SES)return;
  ult=Date.now();
  if(o.t==='img'){IMGP.delete(o.id);if(typeof o.src==='string'&&/^(data:image\/|$)/.test(o.src)){IMG.set(o.id,o.src);if(EN_MARCO.delete(o.id)){clearTimeout(imgT);imgT=setTimeout(()=>alMarco(null),120);}fotos();}return;}
  const x=ORD.get(o.id);if(!x)return;
  if(o.t==='rec'){x.rec=true;x.t=Date.now();return;}
  if(o.t==='res'){ORD.delete(o.id);ocupa();if(o.txt)avisa(o.txt,!o.ok);else if(!o.ok)avisa('No se ha podido',true);if(x.alFin)x.alFin(o.ok,o.dat);}
}
function repaso(){
  const ya=Date.now();
  if(!muerto&&canal){
    if(ya-saludo>(todo||ya-ult>7000?2000:9000)){if(ya-ult>7000)todo=true;saluda();}
    for(const [id,o] of ORD){
      if(o.rec){if(ya-o.t>45000)deja(id);continue;}   // recibida: una tirada puede tardar en caer
      if(ya-o.t>1500){if(o.n>=5){avisa('La app no responde: no se ha hecho',true);deja(id);}else envia(id);}}
    ocupa();fotos();}
  tapa();
}
function tapa(){
  const v=vive()&&!todo,off=S.off;$('#est').textContent=v?'En vivo':canal&&canal.vivo()?'Esperando a la app':'Sin conexión';$('#est').classList.toggle('ok',v);
  const t=muerto?[muerto,'Pide un código nuevo en la app: Pantalla del máster › Ver el QR.']:v&&off?[off,'']:v?null:ult||SES?['Sin conexión con la app','Vuelve sola en cuanto la app esté abierta y haya internet.']:['Conectando con la app…','La app de escritorio tiene que estar abierta.'];
  $('#tapa').hidden=!t;if(t){$('#tapa-t').textContent=t[0];$('#tapa-p').textContent=t[1];}
}
let avT=0;
function avisa(t,mal){const e=$('#aviso');e.textContent=t;e.className=mal?'on mal':'on';clearTimeout(avT);avT=setTimeout(()=>{e.className='';},mal?4500:2600);}

/* ---------- combate, grupo y fichas ---------- */
const barra=(pg,max)=>{const p=max>0?Math.max(0,Math.min(100,Math.round(100*pg/max))):0;return `<span class="pgb"><i class="${p<=25?'bajo':p<=50?'med':''}" style="width:${p}%"></i></span>`;};
const vida=c=>`<b class="pgn">${c.pg}<small>/${c.max}</small>${c.tmp?`<em>+${c.tmp}</em>`:''}</b>`;
const chips=l=>(l||[]).map(x=>`<span class="ch">${esc(x.t)}${x.r!=null?' · '+x.r:''}</span>`).join('');
/* daño, curación y puntos temporales: la cantidad se escribe o se pulsa. f(m,n) es la acción */
const CANT=()=>Math.max(0,Math.min(9999,parseInt(U.n,10)||0));
function vidaPanel(quien,k){
  return `<div class="vp"><div class="cant">${[1,5,10].map(n=>ui('mas',n,'bt','+'+n)).join('')}<input data-c="cant" type="number" inputmode="numeric" min="0" max="9999" placeholder="0" aria-label="Cantidad" value="${esc(U.n)}">${ui('mas',0,'bt','Borrar')}</div>
    <div class="tres"><button type="button" class="bt mal" data-pg="dmg" data-k="${k}" data-id="${esc(quien)}">Daño</button><button type="button" class="bt bien" data-pg="heal" data-k="${k}" data-id="${esc(quien)}">Curar</button><button type="button" class="bt" data-pg="temp" data-k="${k}" data-id="${esc(quien)}">Temporales</button></div></div>`;
}
const pips=(max,libres,a,d)=>max>8?`${ac(a(1),'bt mini','−',`aria-label="Gastar: ${esc(d)}"`)}<b class="num">${libres}/${max}</b>${ac(a(-1),'bt mini','+',`aria-label="Recuperar: ${esc(d)}"`)}`
  :`<span class="pips">${Array.from({length:max},(_,i)=>ac(a(i<libres?1:-1),'pip'+(i<libres?' on':''),'',`aria-label="${esc(d)}: ${i<libres?'gastar':'recuperar'} uno"`)).join('')}</span>`;
/* mover una ficha por el mapa, casilla a casilla. x: {id, cas (su casilla), and (lo andado en su turno)} */
const RUMBOS=[[-1,-1,'arriba a la izquierda',315],[0,-1,'arriba',0],[1,-1,'arriba a la derecha',45],[-1,0,'a la izquierda',270],null,[1,0,'a la derecha',90],[-1,1,'abajo a la izquierda',225],[0,1,'abajo',180],[1,1,'abajo a la derecha',135]];
const cruz=x=>`<div class="cruz" role="group" aria-label="Mover en el mapa">${RUMBOS.map(r=>r?ac({k:'paso',id:x.id,dx:r[0],dy:r[1]},'bt',ic('flecha'),`aria-label="Mover ${r[2]}" style="--g:${r[3]}deg"`):`<p role="status"><b>${esc(x.cas)}</b>${x.and?`<small${x.and.pasa?' class="pasa"':''}>${esc(x.and.t)}</small>`:''}</p>`).join('')}</div>`;
const NADIE=vacio('No hay nadie en el combate. Añade criaturas en la app.');
const toca=c=>c.lista.find(x=>x.id===c.turno);
const sigue=c=>{const i=c.lista.findIndex(x=>x.id===c.turno),r=[...c.lista.slice(i+1),...c.lista.slice(0,i)];return i<0?null:r.find(x=>!x.mu&&(x.pj||!x.cae))||null;};
/* los botones de pasar turno van siempre abajo (#turnos) */
function pgTurno(){
  const c=S.combate;if(!c)return ESPERA;if(!c.lista.length)return NADIE;
  const x=toca(c),s=sigue(c);
  if(!c.act||!x)return `<div class="trn"><p>El combate no ha empezado.</p>${ac({k:'turno',d:1},'bt lat','Empezar')}</div>`;
  return `<div class="trn" style="--c:${esc(x.col||'#888')}"><p>Ronda ${c.ronda} · Turno de</p><h2>${esc(x.n)}</h2>${vida(x)}${barra(x.pg,x.max)}${(x.con||[]).length?`<div class="chs">${chips(x.con)}</div>`:''}${s?`<p>Después, <b>${esc(s.n)}</b></p>`:''}</div>`;
}
/* el orden para los jugadores: sin vida ni nada que no deban saber */
function pgOrdenJ(){
  const c=S.ordenj;if(!c)return ESPERA;
  if(!c.act||!c.lista.length)return vacio('Ahora no hay ningún combate en marcha.');
  return `<div class="ronda">Ronda <b>${c.ronda}</b></div><ol class="orden">${c.lista.map(x=>`<li class="cr oj${x.actual?' turno':''}${x.caido?' cae':''}" style="--c:${esc(x.col||'#888')}"${x.actual?' aria-current="true"':''}><span class="tk">${x.tok?foto(x.tok):''}</span><span class="qn"><b>${esc(x.n)}</b>${x.caido?'<span class="ch mal">Caído</span>':''}</span>${x.actual?'<span class="ch ya">Su turno</span>':''}</li>`).join('')}</ol>`;
}
function pgCombate(b){
  if(modo==='ver')return pgOrdenJ();
  const c=S.combate;if(!c)return ESPERA;
  if(!c.lista.length)return NADIE;
  return `${hay('turno')?'':`<div class="ronda">${c.act?`Ronda <b>${c.ronda}</b>`:'El combate no ha empezado'}</div>`}<ol class="orden">${c.lista.map(x=>{
    const ab=U.abre===x.id;
    return `<li data-key="${esc(x.id)}" class="cr${x.id===c.turno?' turno':''}${x.cae?' cae':''}" style="--c:${esc(x.col||'#888')}"><button type="button" class="fila" data-u="abre" data-v="${esc(x.id)}" aria-expanded="${ab}">
      <span class="ini">${x.ini??'–'}</span><span class="qn"><b>${esc(x.n)}</b>${x.oc?'<span class="ch os">Oculto</span>':''}${x.mu?'<span class="ch mal">Muerto</span>':''}${chips(x.con)}</span><span class="qp">${vida(x)}${barra(x.pg,x.max)}</span></button>${ab?panelCr(x):''}</li>`;}).join('')}</ol>`;
}
function panelCr(x){
  const tiene=new Set((x.con||[]).map(k=>k.k)),ago=(x.con||[]).find(k=>k.k==='agotamiento');
  return `<div class="panel">${vidaPanel(x.id,'pg')}${x.cas?cruz(x):''}
    ${x.pj&&x.cae&&!x.mu?`<div class="lin"><span>Muerte: éxitos</span>${[1,2,3].map(n=>ac({k:'muerte',id:x.id,q:'ds',n:x.ds===n?n-1:n},'pip'+(n<=x.ds?' on':''),'',`aria-label="${n} éxitos"`)).join('')}<span>fallos</span>${[1,2,3].map(n=>ac({k:'muerte',id:x.id,q:'df',n:x.df===n?n-1:n},'pip mal'+(n<=x.df?' on':''),'',`aria-label="${n} fallos"`)).join('')}</div>`:''}
    ${x.la?`<div class="lin"><span>Acciones legendarias</span>${pipsN(x.la,n=>({k:'legend',id:x.id,q:'la',n}),'Acciones legendarias')}</div>`:''}
    <div class="dos">${conFicha()?ui('verficha',x.id,'bt',ic('scroll')+' Ver ficha'):''}${ac({k:'oculto',id:x.id},'bt',x.oc?'Mostrar a los jugadores':'Ocultar')}</div>
    <details data-det="con"${U.con?' open':''}><summary>Estados</summary><div class="conds">${(S.cat||[]).map(([k,t])=>k==='agotamiento'
      ?`<span class="ago">${ac({k:'cond',id:x.id,c:k,d:-1},'bt mini','−','aria-label="Menos agotamiento"')}<span${ago?' class="on"':''}>${esc(ago?ago.t:t)}</span>${ac({k:'cond',id:x.id,c:k,d:1},'bt mini','+','aria-label="Más agotamiento"')}</span>`
      :ac({k:tiene.has(k)?'quitacond':'cond',id:x.id,c:k},'bt cond',esc(t),`aria-pressed="${tiene.has(k)}"`)).join('')}</div></details></div>`;
}
const pipsN=([v,max],a,d)=>`<span class="pips">${Array.from({length:max},(_,i)=>ac(a(i<v?v-1:v+1),'pip'+(i<v?' on':''),'',`aria-label="${esc(d)}: ${i<v?'gastar':'recuperar'} una"`)).join('')}</span>`;
/* b: qué se enseña de cada personaje (pg, esp, rec, ca). Los jugadores solo miran */
function pgGrupo(b){
  const g=S.grupo,ver=modo==='ver',P=ver?(max,libres)=>max>8?`<b class="num">${libres}/${max}</b>`:`<span class="pips">${Array.from({length:max},(_,i)=>`<i class="pip${i<libres?' on':''}"></i>`).join('')}</span><span class="solo-lector">${libres} de ${max}</span>`:pips;
  if(!g)return ESPERA;
  if(!g.lista.length)return vacio('La campaña aún no tiene personajes.');
  return `<div class="grupo">${g.lista.map(j=>{const pg=b.pg!==false&&j.pg!=null,abre=!ver&&pg,ab=abre&&U.abre===j.id,cab=`<span class="qn"><b>${esc(j.n)}</b><small>${esc([j.cls,b.ca!==false&&j.ca?'CA '+j.ca:''].filter(Boolean).join(' · '))}</small></span>${pg?vida(j)+barra(j.pg,j.max):''}`;
    return `<article data-key="${esc(j.id)}" class="pj${pg&&j.pg<=0?' cae':''}" style="--c:${esc(j.col||'#888')}">${abre?`<button type="button" class="pjh" data-u="abre" data-v="${esc(j.id)}" aria-expanded="${ab}">${cab}</button>`:`<div class="pjh">${cab}</div>`}
      ${(j.con||[]).length||j.agot?`<div class="chs">${chips(j.con)}${j.agot&&!(j.con||[]).some(k=>k.k==='agotamiento')?`<span class="ch">Agotamiento ${j.agot}</span>`:''}</div>`:''}
      ${ab?vidaPanel(j.id,'pj'):''}
      ${b.esp===false?'':(j.esp||[]).map(e=>`<div class="lin"><span>Conjuros de nivel ${e.lv}</span>${P(e.max,e.max-e.uso,d=>({k:'pjslot',id:j.id,lv:e.lv,d}),'Espacios de nivel '+e.lv)}</div>`).join('')+(j.pacto&&j.pacto.max?`<div class="lin"><span>Pacto (nivel ${j.pacto.nivel})</span>${P(j.pacto.max,j.pacto.max-j.pacto.uso,d=>({k:'pjpact',id:j.id,d}),'Espacios de pacto')}</div>`:'')}
      ${b.rec===false?'':(j.rec||[]).filter(r=>r.max>0).map(r=>`<div class="lin"><span>${esc(r.n)}</span>${P(r.max,r.max-r.uso,d=>({k:'pjrec',id:j.id,r:r.id,d}),r.n)}</div>`).join('')}</article>`;}).join('')}</div>`;
}
/* los dados y los bonificadores de ataque de un texto se pueden pulsar */
function conDados(t,quien,etq){
  const at=/ataque|impact|hit/i.test(t);
  return esc(t).replace(/(?<![\w&#])(?:(\d{0,2})d(4|6|8|10|12|20|100)(?:\s*([+\-−–])\s*(\d{1,3})(?![\dd]))?|\+(\d{1,2})(?![\d%]))/g,(m,n,d,s,b,h)=>{
    if(h!==undefined)return at?tirable('1d20+'+h,quien,etq,m):m;
    return tirable((n||1)+'d'+d+(b?(s==='+'?'+':'-')+b:''),quien,etq,m,d!=='20');});
}
const tirable=(ex,quien,etq,txt,dano)=>`<button type="button" class="dd" data-tira="${esc(ex)}" data-quien="${esc(quien)}" data-etq="${esc(etq)}"${dano?' data-dano="1"':''}>${txt}</button>`;
function pgFicha(){
  const c=S.combate,f=S.ficha;if(!f)return ESPERA;
  const quien=c&&c.lista.length?`<label class="de">Ficha de <select data-c="de"><option value="turno">Quien tiene el turno</option>${c.lista.map(x=>`<option value="${esc(x.id)}"${U.ficha===x.id?' selected':''}>${esc(x.n)}</option>`).join('')}</select></label>`:'';
  const otra=U.ficha!=='turno'&&!f.vacia&&f.id!==U.ficha&&c&&c.lista.some(x=>x.id===U.ficha);   // la que se ha pedido aún no ha llegado
  return quien+(f.vacia?vacio('No hay nadie en el combate.'):otra?ESPERA:ficha(f));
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
    for(const a of l)h+=`<div class="rasgo${a.gas?' gas':''}"><h4>${esc(a.n)}${a.dia?` <span class="ch">${a.dia[0]}/${a.dia[1]} usados</span>`:''}</h4><p>${conDados(a.t,f.n,a.n)}</p>
      ${a.dia?`<div class="usos">${ac({k:'usodia',id:f.id,a:a.n,n:Math.min(a.dia[1],a.dia[0]+1)},'bt','Usar',a.dia[0]>=a.dia[1]?'disabled':'')}${ac({k:'usodia',id:f.id,a:a.n,n:Math.max(0,a.dia[0]-1)},'bt','Devolver',a.dia[0]?'':'disabled')}</div>`:a.gas!==null?`<div class="usos">${ac({k:'recarga',id:f.id,a:a.n},'bt',a.gas?'Recargar':'Marcar usada')}<small>${esc(a.tag)}</small></div>`:''}</div>`;}
  if(f.spc)h+=`<h3>Conjuros</h3><p>${f.spc.cd!=null?'CD '+esc(f.spc.cd):''}${f.spc.atk!=null?' · Ataque '+tirable('1d20'+mas(+f.spc.atk||0),f.n,'Ataque de conjuro',sig(+f.spc.atk||0)):''}</p><p>${f.spc.l.map(x=>esc(Array.isArray(x)?x.join(' '):typeof x==='object'&&x?x.n||'':x)).filter(Boolean).join(', ')}</p>`;
  return h+'</article>';
}
const mas=n=>n?(n<0?'-':'+')+Math.abs(n):'';
const ventanas=(l,v)=>l.length>1?`<label class="de">Ventana <select data-c="vent">${l.map(x=>`<option value="${x.n}"${x.n===v?' selected':''}>${x.n}${x.t?' · '+esc(x.t):''}${x.disp?' (dispositivo)':''}</option>`).join('')}</select></label>`:'';
let mover=false;
/* los mandos de una ventana de mesa. marco: se está viendo encima, así que se pueden mover sus elementos con el dedo */
function pgEscena(marco){
  const e=S.escena;if(!e)return ESPERA;
  const w=e.vents.find(x=>x.n===e.v),v=e.v,M=marco&&e.mv&&e.mv.l.length?e.mv:null,s=M&&M.sel;
  return ventanas(e.vents,v)+(M?`<div class="mueve"><label class="de">Mover a <select data-c="elige">${s?'':'<option value="">Elige una ficha</option>'}${M.l.map(([id,n])=>`<option value="${esc(id)}"${s&&s.id===id?' selected':''}>${esc(n)}</option>`).join('')}</select></label>${s?cruz(s):''}</div>`:'')+`<div class="dos">${ac({k:'telon',v,on:!(w&&w.telon)},'bt',w&&w.telon?'Subir el telón':'Bajar el telón')}${ac({k:'limpiar',v},'bt','Limpiar')}</div>
    ${e.capas.length?`${marco?`<div class="dos">${ui('mover',1,'bt',mover?'Terminar de mover':'Mover elementos',`aria-pressed="${mover}"`)}</div>`:''}<h3>Elementos</h3><ul class="els">${e.capas.map(c=>`<li data-key="${esc(c.id)}"><span>${esc(c.n)}</span>${ac({k:'ver',v,id:c.id,on:!c.on},'bt',c.on?'Visible':'Oculto',`aria-pressed="${c.on}" aria-label="${esc(c.n)}: visible"`)}</li>`).join('')}</ul>`:vacio('Esta ventana no tiene ninguna escena puesta.')}
    ${e.bor?`<div class="dos">${ac({k:'borrador',v},'bt','Enviar la escena preparada en la app')}</div>`:''}
    ${e.pl.length?`<h3>Escenas guardadas</h3><div class="conds">${e.pl.map(p=>ac({k:'plantilla',v,id:p.id},'bt',esc(p.n))).join('')}</div>`:''}
    ${e.cu.length?`<h3>Cuentas atrás</h3><ul class="els">${e.cu.map(c=>`<li><span>${esc(c.n)}</span>${ac({k:'cuenta',id:c.id,m:'play'},'bt',c.corre?'Pausar':'Empezar')}${ac({k:'cuenta',id:c.id,m:'reset'},'bt','Reiniciar')}</li>`).join('')}</ul>`:''}`;
}
function pgSonido(){
  const s=S.sonido;if(!s)return ESPERA;const g=s.gen||{vol:100,mudo:false};
  const gen=`<div class="son gen"><label>Volumen general <input type="range" min="0" max="100" value="${+g.vol||0}" data-volgen></label><div class="dos">${ac({k:'mudo',on:!g.mudo},'bt',ic(g.mudo?'mute':'son')+(g.mudo?' En silencio':' Silenciar'),`aria-pressed="${!!g.mudo}"`)}${ac({k:'silencio'},'bt','Parar todo')}</div></div>`;
  if(!s.vents.length)return gen+vacio('El sonido sale por las ventanas de mesa abiertas en un monitor, y ahora no hay ninguna.');
  return gen+s.vents.map(w=>`<section class="son" data-key="w${w.n}"><h3>Ventana ${w.n}${w.t?' · '+esc(w.t):''}</h3>${w.telon?'<p class="nota">Con el telón bajado está en silencio.</p>':''}
    ${!w.esc?'<p class="nota">No tiene ninguna escena puesta: envíale una desde la app o desde los mandos de la mesa.</p>':(w.capas.length?w.capas.map(c=>`<div class="pista" data-key="${esc(c.id)}"><span>${esc(c.f||'Ambiente')}</span>${ac({k:'son',v:w.n,id:c.id,on:!c.on},'bt',c.on?'Parar':'Sonar',`aria-pressed="${c.on}"`)}<label>Volumen <input type="range" min="0" max="100" value="${+c.vol||0}" data-vol="${esc(c.id)}" data-ven="${w.n}"></label></div>`).join(''):'<p class="nota">Sin sonido ambiente.</p>')
      +(s.amb.length?`<div class="conds">${s.amb.map(a=>ac({k:'amb',v:w.n,id:a.id},'bt',esc(a.n))).join('')}</div>`:'')}</section>`).join('');
}

/* ---------- buscadores de notas y de imágenes ---------- */
const BUS=new Map(),enPag=b=>U.pag+'/'+b;   // por pantalla y bloque (el id de un bloque solo es único en su pantalla): {q, tipo, l (resultados), mas, tipos, carga, mal, t, ped}
const bus=b=>{let B=BUS.get(enPag(b));if(!B)BUS.set(enPag(b),B={q:'',tipo:'',l:null,mas:false,tipos:[],carga:false,mal:false,t:0,ped:0});return B;};
function busca(id,mas){
  const b=bloques().find(x=>x.id===id),B=bus(id);if(!b||mas&&(B.carga||!B.l))return;
  const n=++B.ped;B.carga=true;B.mal=false;
  pide({k:'busca',que:b.t==='notas'?'notas':'arte',q:B.q,tipo:B.tipo,de:mas?B.l.length:0},(ok,d)=>{
    if(n!==B.ped)return;B.carga=false;   // solo cuenta la última búsqueda
    if(ok&&d&&Array.isArray(d.l)){const ya=new Set(mas?B.l.map(x=>x.id):[]);B.l=[...(mas?B.l:[]),...d.l.filter(x=>!ya.has(x.id))];B.mas=!!d.mas;if(Array.isArray(d.tipos))B.tipos=d.tipos;B.t=Date.now();}
    else B.mal=true;
    pinta();},true);
}
function pgBusca(b){
  const B=bus(b.id);if(!B.l&&!B.carga&&!B.mal&&vive())busca(b.id);
  const N=U.nota&&U.nota.b===enPag(b.id)?U.nota.id:'',n=N&&S.notas?S.notas[N]:undefined;   // solo se puede enviar lo que tiene imagen; un documento sin ella se dibuja como carta
  return b.t==='galeria'?galeria(b,B):N?`<div data-key="lector">${ui('cierranota','','bt volver',ic('prev')+' Volver a la lista')}${nota(n,false,n&&(n.img||n.tipo==='handout')?enviar(N,ventEnvio(),U.elige):'')}</div>`:`<div data-key="lista">${notas(b,B)}</div>`;
}
const ventEnvio=()=>{const l=S.escena&&S.escena.vents||[];return l.length?l:[{n:mia,t:''}];};   // sin la lista, la suya

/* ---------- pantallas ---------- */
const PINTA={turno:pgTurno,orden:pgCombate,ficha:pgFicha,grupo:pgGrupo,sonido:pgSonido,mesa:()=>pgEscena(false),notas:pgBusca,galeria:pgBusca,texto,
  nota:b=>nota(S.notas?S.notas[b.nid]:undefined,modo==='ver'),arte:b=>arte(b,S.arte,modo==='ver'),dados:()=>dados(S.dados,U.tira,modo==='ver'),cuentas:()=>cuentas(S.cuentas,modo==='ver')};
const DE_MASTER=['turno','ficha','notas','galeria','sonido','mesa'];   // no se pintan en el dispositivo de los jugadores aunque llegaran
const TIT={grupo:'Grupo',notas:'Notas',arte:'Imágenes',galeria:'Imágenes',dados:'Dados',sonido:'Sonido',mesa:'Mesa',cuentas:'Cuentas atrás'};
const ICO={turno:'sword',orden:'sword',ficha:'scroll',grupo:'people',nota:'book',notas:'book',arte:'image',galeria:'image',dados:'d20',sonido:'son',mesa:'pantalla',cuentas:'hourglass',texto:'speech',ventana:'pantalla',escena:'pantalla'};
const vale=b=>!!PINTA[b.t]&&(modo!=='ver'||!DE_MASTER.includes(b.t));
function pantalla(){
  const l=S.pant||[];let p=l.find(x=>x.id===U.pag);
  if(!p&&(p=l.find(x=>x.id===S.pag)||l[0])){U.pag=p.id;if(S.pag!==p.id)saluda();}
  return p||null;
}
const bloques=()=>{const p=pantalla();return p&&p.t==='bloques'?(p.bl||[]).filter(vale):[];};
const hay=(...t)=>bloques().some(b=>t.includes(b.t));
const conFicha=()=>hay('ficha')?U.pag:((S.pant||[]).find(p=>(p.bl||[]).some(b=>b.t==='ficha'))||{}).id||'';
/* Los bloques, uno debajo de otro; en una pantalla ancha, repartidos en dos columnas entre los que ocupan todo el ancho. Cada bloque conserva su elemento mientras siga en la pantalla */
let ESTR='',CAJAS=new Map();
function monta(p,bl){
  const e=$('#pag'),k=JSON.stringify([p.id,modo,ANCHO.matches,bl.map(b=>[b.id,b.t,b.w])]);if(k===ESTR)return;
  if(JSON.parse(ESTR||'[]')[0]!==p.id)CAJAS=new Map();
  ESTR=k;const antes=CAJAS;CAJAS=new Map();e.textContent='';let tramo=[];
  const pone=(padre,b)=>{let c=antes.get(b.id);if(!c||c.dataset.t!==b.t){c=document.createElement('section');c.className='blq';c.dataset.t=b.t;c.append(document.createElement('div'));
      if(bl.length>1&&TIT[b.t]){const h=document.createElement('h2');h.className='blqt';h.textContent=TIT[b.t];c.prepend(h);}}
    CAJAS.set(b.id,c);padre.append(c);};
  const cierra=()=>{if(!tramo.length)return;
    if(!ANCHO.matches||tramo.length===1)tramo.forEach(b=>pone(e,b));
    else{const f=document.createElement('div');f.className='rej';const cs=[0,1].map(()=>{const c=document.createElement('div');f.append(c);return c;});tramo.forEach((b,i)=>pone(cs[i%2],b));e.append(f);}
    tramo=[];};
  for(const b of bl)if(b.w===2){cierra();pone(e,b);}else tramo.push(b);
  cierra();
}
let arrastra=null;   // el volumen que se está moviendo: no se le lleva la contraria hasta que la app conteste
function pinta(){
  if(!modo)return;
  const ver=modo==='ver',P=pantalla(),bl=bloques(),enc=!!P&&P.t!=='bloques',solo=enc&&(ver||P.t==='escena'),nav=(S.pant||[]).length>1;
  document.body.className=[ver?'ver':'',ANCHO.matches?'ancho':'',ver&&enc?'lleno':'',nav?'con-nav':''].join(' ').trim();
  $('#tit').textContent=tit||'Mesa del máster';document.title=tit||'Mesa del máster';
  $('#escena').hidden=!enc;$('#escena').className=(solo?'solo':'')+(S.pag&&S.pag!==U.pag?' espera':'');$('#pag').hidden=enc;$('#esctl').hidden=solo;
  if(enc){marco();if(!solo)pon($('#esctl'),pgEscena(true));}
  else if(P&&bl.length){monta(P,bl);for(const b of bl)pon(CAJAS.get(b.id).lastChild,PINTA[b.t](b),x=>x===arrastra);}
  else{if(ESTR){ESTR='';olvida();}pon($('#pag'),S.pant?vacio('Esta pantalla está vacía. Añádele bloques en la app.'):todo?ESPERA:vacio('La app del ordenador es de una versión anterior a esta página. Actualízala para verla.'));}
  $('#nav').hidden=!nav;
  $('#escena').classList.toggle('toca',ver&&tocaMesa());
  if(nav)pon($('#nav'),S.pant.map(p=>ui('pag',p.id,'',ic(ICO[p.t==='bloques'?((p.bl||[]).find(vale)||{}).t:p.t]||'pantalla')+`<span>${esc(p.n||TIT[((p.bl||[])[0]||{}).t]||'Pantalla')}</span>`,`data-key="${esc(p.id)}"${U.pag===p.id?' aria-current="page"':''}`)).join(''));
  const c=S.combate,T=!ver&&hay('turno','orden','ficha')&&c&&c.act;
  $('#turnos').hidden=!T;
  if(T){const q=!hay('turno')&&toca(c);pon($('#turnos'),ac({k:'turno',d:-1},'bt',ic('prev'),'aria-label="Turno anterior"')+ac({k:'deshacer'},'bt',ic('undo'),`aria-label="Deshacer el último cambio"${c.des?'':' disabled'}`)+ac({k:'turno',d:1},'bt lat',`<span>${q?`<small>Turno de ${esc(q.n)}</small>`:''}Siguiente</span>`+ic('next')));}
  pregunta(ver?null:c&&c.dlg);pintaVis();fotos();
}
/* en la mesa hay nombres que se pueden tocar para tirar (sin eso, en el móvil de los jugadores la mesa no recibe toques) */
const tocaMesa=()=>{const P=pantalla();return !!P&&P.t==='ventana'&&!!S.mesa&&(S.mesa.capas||[]).some(c=>c.tipo==='pide'&&c.tj&&(c.gente||[]).some(g=>!g.s));};
/* la pantalla actual, a la vista en la barra de abajo */
function navAlaVista(){const n=$('#nav'),b=n.querySelector('[aria-current]');if(b)n.scrollLeft=b.offsetLeft-(n.clientWidth-b.offsetWidth)/2;}
/* una imagen en grande */
function pintaVis(){
  const e=$('#vis'),v=U.vis;if(!v){if(e.open)e.close();return;}
  const n=v.nv&&S.notas&&S.notas[v.nv],a=S.arte&&S.arte[v.nid];
  pon(e,visor(v,n&&n.img||a&&a.img||v.img||v.mini,modo==='ver'?'':enviar(v.nid,ventEnvio(),U.elige)));
  if(!e.open)e.showModal();
}
/* la app pregunta algo: se responde desde aquí */
function pregunta(d){
  const e=$('#dlg');if(!d||!hay('turno','orden','ficha')){if(e.open)e.close();return;}
  pon(e,`<p>${esc(d.txt)}</p>${d.bot.length?`<div class="conds">${d.bot.map((b,n)=>ac({k:'dlg',n},'bt',esc(b))).join('')}</div>`:'<p class="nota">Respóndelo en el ordenador.</p>'}`);
  if(!e.open)e.showModal();
}

/* ---------- la escena: la misma página que enseña la mesa (mesa.html), en un marco ---------- */
let MARCO=null,marcoListo=false,dadoVisto,momVisto;const IMG=new Map(),IMGP=new Map(),EN_MARCO=new Set();let imgT=0;   // imágenes: las que han llegado, las pedidas {t,n} y las que espera el marco
function marco(){
  if(MARCO||!modo)return;marcoListo=false;mover=false;
  MARCO=document.createElement('iframe');MARCO.title='Lo que enseña la ventana';MARCO.src='mesa.html?mando='+(modo==='ver'?'ver':'1');$('#marco').append(MARCO);
}
const aMarco=p=>MARCO&&MARCO.contentWindow.postMessage(p,location.origin);
/* pide a la app las imágenes que faltan; insiste cada 8 s, hasta cuatro veces */
function pideImgs(falta){
  const ya=Date.now(),ids=[...falta].filter(i=>{const p=IMGP.get(i);return !p||p.n<4&&ya-p.t>8000;});if(!ids.length||!vive())return;
  ids.forEach(i=>IMGP.set(i,{t:ya,n:((IMGP.get(i)||{}).n||0)+1}));for(let i=0;i<ids.length;i+=40)canal.manda({t:'img',c:YO,s:SES,ids:ids.slice(i,i+40)});
}
/* pone las imágenes de los bloques: las que ya han llegado, en su sitio; las demás se piden */
function fotos(){
  const falta=new Set();
  for(const e of document.querySelectorAll('img[data-i]')){const r=e.dataset.i,s=IMG.get(r);
    if(s===undefined){falta.add(r);if(e.src)e.removeAttribute('src');e.className='carga';}
    else if(s?e.getAttribute('src')!==s:e.className!=='nada'){if(s)e.src=s;e.className=s?'':'nada';}}
  pideImgs(falta);
}
/* cambia las referencias a imágenes («i12») por la imagen; las que faltan se piden a la app y mientras tanto no se enseñan */
function conImagenes(p){
  const falta=new Set(),src=r=>{if(!r)return '';if(IMG.has(r))return IMG.get(r);falta.add(r);EN_MARCO.add(r);return '';};
  let q=p;
  if(p.tipo==='imagen'){const s=src(p.src);q=s?{...p,src:s}:{tipo:'aviso',titulo:p.titulo||'',texto:IMG.has(p.src)?'No se ha podido cargar la imagen':'Cargando la imagen…'};}
  else if(p.tipo==='iniciativa')q={...p,lista:p.lista.map(e=>({...e,tok:src(e.tok)}))};
  else if(p.tipo==='escena')q={...p,fsrc:src(p.fsrc),capas:p.capas.map(c=>c.tipo==='imagen'?{...c,src:src(c.src)}:c.tipo==='mapa'?{...c,src:/^https:/.test(c.src)?c.src:src(c.src),...(c.areas?{areas:src(c.areas)}:{}),...(c.imgs?{imgs:c.imgs.map(i=>({...i,src:/^https:/.test(i.src)?i.src:src(i.src)})).filter(i=>i.src)}:{}),tokens:c.tokens.map(t=>({...t,src:src(t.src)}))}:c.src?{...c,src:src(c.src)}:c).filter(c=>c.tipo!=='imagen'&&c.tipo!=='retrato'||c.src)};
  pideImgs(falta);return q;
}
function alMarco(p){   // p: las partes que han cambiado; null, todas
  const P=pantalla();
  if(!MARCO||!marcoListo||S.mesa===undefined||!P||P.t==='bloques'||S.pag!==P.id)return;   // solo lo de la pantalla que se está viendo
  const va=k=>S[k]!==undefined&&(!p||k in p);
  if(va('telon'))aMarco(S.telon||{tipo:'telon',activo:false});
  if(va('cu'))aMarco(S.cu||{tipo:'cuentas',lista:[]});
  if(va('grp'))aMarco(S.grp||{tipo:'grupo',lista:[]});
  if(va('mesa'))aMarco(conImagenes(S.mesa));
  if(va('ini')&&S.ini)aMarco(conImagenes(S.ini));
  if(S.dado!==undefined){const id=S.dado?S.dado.id:'';if(dadoVisto!==undefined&&id&&id!==dadoVisto)aMarco({tipo:'dados',notacion:S.dado.notacion});dadoVisto=id;}   // la que ya estaba al entrar no se repite
  if(S.mom!==undefined){const m=S.mom,id=m?m.id:'';   // un momento del combate: igual, y espera a su retrato
    if(momVisto!==undefined&&id&&id!==momVisto){if(m.src&&!IMG.has(m.src)){EN_MARCO.add(m.src);pideImgs(new Set([m.src]));return;}aMarco({tipo:'momento',q:m.q,n:m.n,sub:m.sub,src:m.src?IMG.get(m.src):''});}momVisto=id;}
}
addEventListener('message',e=>{
  if(!MARCO||e.source!==MARCO.contentWindow||e.origin!==location.origin||!e.data)return;const d=e.data;
  if(d.mesaListo){marcoListo=true;alMarco(null);if(mover)aMarco({tipo:'mover',on:true});}
  else if(d.mesaAccion&&modo==='master'){if((pantalla()||{}).t!=='ventana'){alMarco(null);return;}   // una escena guardada se mira, no se toca
    pide({...d.mesaAccion,v:S.escena?S.escena.v:U.v},ok=>{if(!ok)alMarco(null);});}   // si no se ha podido, cada cosa vuelve a su sitio
  else if(d.mesaAccion&&modo==='ver'&&d.mesaAccion.k==='pidetira'){if((pantalla()||{}).t==='ventana')pide({k:'pidetira',id:String(d.mesaAccion.id||''),p:String(d.mesaAccion.p||'')},ok=>{if(!ok)alMarco(null);});}   // un jugador toca su nombre
  else if(d.mesaResultado&&S.dado)canal.manda({t:'dado',c:YO,s:SES,id:S.dado.id,r:d.mesaResultado});
});

/* ---------- lo que se pulsa ---------- */
const HACE={
  pag:v=>{if(v===U.pag){scrollTo(0,0);return;}U.pag=v;U.abre='';U.elige=null;guarda(PAG,v);dadoVisto=momVisto=undefined;if(mover){mover=false;aMarco({tipo:'mover',on:false});}
    for(const B of BUS.values())if(Date.now()-B.t>30000)B.l=null;   // al volver a un buscador, la lista al día
    scrollTo(0,0);saluda();setTimeout(navAlaVista);},
  abre:v=>{U.abre=U.abre===v?'':v;U.n='';},
  mas:v=>{U.n=+v?String(Math.min(9999,CANT()+ +v)):'';},
  adv:v=>{U.adv=+v;},
  verficha:v=>{U.ficha=v;const p=conFicha();if(p!==U.pag)HACE.pag(p);else saluda();pinta();
    const f=bloques().find(b=>b.t==='ficha'),e=f&&CAJAS.get(f.id);if(e)e.scrollIntoView({block:'start'});},
  mover:()=>{mover=!mover;aMarco({tipo:'mover',on:mover});},
  /* notas e imágenes */
  tipo:(v,b)=>{bus(b).tipo=v;busca(b);},
  rebusca:(v,b)=>busca(b),
  masres:(v,b)=>busca(b,true),
  nota:(v,b)=>{U.nota={b:enPag(b),id:v,y:scrollY};U.elige=null;saluda();pinta();const e=CAJAS.get(b);if(e&&e.getBoundingClientRect().top<0)scrollTo(0,Math.max(0,e.offsetTop-60));},
  cierranota:()=>{const y=U.nota?U.nota.y:0;U.nota=null;U.elige=null;saluda();pinta();scrollTo(0,y);},
  ver:(v,b)=>{const B=BUS.get(enPag(b)),x=B&&(B.l||[]).find(i=>i.id===v),y=!x&&S.arte&&S.arte[v],z=!x&&!y&&S.notas&&S.notas[v];
    if(x||y||z)U.vis={nid:v,nv:x?v:'',n:(x||y||z).n||'',tn:(x||y||z).tn||'',mini:(x||y||z).mini||'',img:x?'':(y||z).img};U.elige=null;if(x)saluda();},
  cierravis:()=>{const nv=U.vis&&U.vis.nv;U.vis=null;U.elige=null;if(nv)saluda();},
  elige:v=>{const o=JSON.parse(v);U.elige=U.elige&&U.elige.nid===o.nid&&U.elige.k===o.k?null:o;},
  envia:v=>{U.elige=null;pide(JSON.parse(v));},
  /* dados */
  dado:v=>{const T=U.tira;if(DADOS.includes(+v)&&cuantos(T.g)<MAX_DADOS)T.g[v]=(T.g[v]||0)+1;if(!unD20(T.g))T.adv=0;},
  menos:v=>{const T=U.tira;if(T.g[v]>1)T.g[v]--;else delete T.g[v];if(!unD20(T.g))T.adv=0;},
  borradados:()=>{Object.assign(U.tira,{g:{},mod:0,adv:0});},
  mod:v=>{U.tira.mod=Math.max(-99,Math.min(99,U.tira.mod+ +v));},
  dadv:v=>{U.tira.adv=+v;},
  tirar:()=>{const T=U.tira,q=(S.dados&&S.dados.quien||[]).some(x=>x.id===T.quien);if(!cuantos(T.g))return;
    pide({k:'tira',g:DADOS.filter(d=>T.g[d]).map(d=>[T.g[d],d]),mod:T.mod,adv:unD20(T.g)?T.adv:0,quien:q?T.quien:'',etq:''});T.adv=0;},
};
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b){return;}
  const d=b.dataset;
  if(d.a)pide(JSON.parse(d.a));
  else if(d.u&&HACE[d.u]){HACE[d.u](d.v,d.b);pinta();}
  else if(d.pg){const n=CANT();if(!n){avisa('Escribe antes una cantidad',true);const i=b.closest('.vp').querySelector('input');if(i)i.focus();return;}
    pide({k:d.k,id:d.id,m:d.pg,n});U.n='';pinta();}
  else if(d.tira){const d20=/^1d20/.test(d.tira);pide({k:'tira',ex:d.tira,quien:d.quien,etq:d.etq,dano:!!d.dano,adv:d20?U.adv:0,pen:d20&&S.ficha?S.ficha.pen:0});if(d20&&U.adv){U.adv=0;pinta();}}
});
$('#vis').addEventListener('close',()=>{if(U.vis)HACE.cierravis();});   // con la tecla Esc
$('#dlg').addEventListener('cancel',e=>e.preventDefault());   // la pregunta sigue abierta en la app
document.addEventListener('toggle',e=>{if(e.target.dataset&&e.target.dataset.det==='con')U.con=e.target.open;},true);
let busT=0;
document.addEventListener('input',e=>{const t=e.target,d=t.dataset;olvida();
  if(d.c==='cant')U.n=t.value;
  else if(d.vol||d.volgen!==undefined)arrastra=t;
  else if(d.c==='bus'){const b=d.b;bus(b).q=t.value.slice(0,80);clearTimeout(busT);busT=setTimeout(()=>{busca(b);pinta();},300);}});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset,ya=()=>{if(arrastra===t)arrastra=null;olvida();pinta();};
  if(d.c==='de'){U.ficha=t.value;saluda();pinta();}
  else if(d.c==='elige'){if(t.value)pide({k:'elige',id:t.value},ya);}
  else if(d.c==='vent'){U.v=+t.value;saluda();}
  else if(d.c==='quien')U.tira.quien=t.value;
  else if(d.volgen!==undefined)pide({k:'volgen',n:+t.value},ya);
  else if(d.vol)pide({k:'vol',v:+d.ven,id:d.vol,n:+t.value},ya);});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.c==='bus')e.target.blur();});   // cierra el teclado del móvil
ANCHO.addEventListener('change',()=>{saluda();pinta();});
addEventListener('resize',navAlaVista);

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
  setInterval(repaso,500);setInterval(late,250);despierta();
}
arranca();
