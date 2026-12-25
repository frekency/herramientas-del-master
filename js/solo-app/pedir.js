/* ===== Pedir a los jugadores (SOLO la app de escritorio; la pide js/nucleo/arranque.js con cargaSoloApp('pedir',{css:true})) =====
   Un panel flotante, NO modal (la partida sigue debajo), con tres cosas que salen en una ventana de mesa encima de lo que haya:
   - Tirada: qué se tira, quién y contra qué CD. Cada uno tira tocando su nombre en la mesa o en su móvil (desde), con lo que dice su hoja y siempre por la bandeja de la app; con dados de verdad,
     el máster apunta el total. En secreto no sale en la mesa: solo en el móvil de los elegidos, por su canal propio (js/solo-app/moviles.js, que dice quién lo tiene conectado).
   - Decisión: una pregunta con opciones y los votos del grupo.
   - Relojes de progreso: segmentos que se llenan (la guardia llega, el ritual avanza…).
   Todo se guarda en la campaña (KEY). La escena solo lleva qué enseña (capa «pide», q): lo que se ve se resuelve al mandarla (msVivoRes, js/mesa/mesa-estudio.js) y se repite sola si cambia.
   A la mesa solo va lo que el máster deja ver (pedir-core.js): la CD, los totales o si se ha pasado, cada cosa por su lado. */
import {esc,ic} from '../nucleo/utilidades-iniciales.js';
import {esJug} from '../nucleo/jugador.js';
import {tiraLote,toast} from '../combate/combate.js';
import {DB,dadosBandeja,dadosBandejaOn,dadosCuenta} from '../dados/dados-bandeja.js';
import {tiradaDeDados} from '../dados/historial-tiradas.js';
import {ABN,PJC,pjCargado,pjLoad} from '../personajes/personajes-motor.js';
import {pjCol} from '../personajes/personajes.js';
import {MESA_VIVA,mesaEst,mesaPanelRender,mesaTelon,mesaVent,mesaViva1,mesaVivaEdita,mpPon,msMisma,msVivoRepasa} from '../mesa/mesa-estudio.js';
import {MAX_OP,MAX_REL,decisionMesa,ent,estado,norm,normDecision,normReloj,nuevoId,relojesMesa,tiradaMesa,tiradaMovil} from './pedir-core.js';

const KEY='mesa-pide-v1',CAPA='pide-';
const PEST=[['tirada','Tirada'],['decision','Decisión'],['relojes','Relojes']],NOM={tirada:'Tirada pedida',decision:'Decisión del grupo',relojes:'Relojes de progreso'};
const SITIO={tirada:{x:14,y:10,w:72,h:80},decision:{x:14,y:10,w:72,h:80},relojes:{x:73,y:3,w:25,h:40}};
const RAPIDAS=['hab:percepcion','hab:sigilo','hab:investigacion','hab:perspicacia','hab:atletismo','salv:des','salv:sab','salv:con'];
const UI={p:'tirada',vent:0};
let S=norm(null),camp=null,caja=null;

/* ---------- los datos de la campaña ---------- */
function carga(){const c=Store.campaigns.active();if(camp===c)return;camp=c;try{S=norm(JSON.parse(Store.get(KEY)||'null'));}catch{S=norm(null);}}
function cambia(p){S=norm({...S,...p});try{Store.set(KEY,JSON.stringify(S));}catch(e){console.warn('pedir',e);toast('No se ha podido guardar',5000);}msVivoRepasa();pinta();}
const conT=p=>cambia({t:{...S.t,...p}}),conD=p=>cambia({d:{...S.d,...p}});
function pjs(){try{if(!pjCargado)pjLoad();}catch{}return (PJC||[]).filter(f=>f&&!['retirado','caido'].includes(f.estado));}
const tiran=()=>pjs().filter(f=>!S.t.fuera.includes(f.id));
function nomH(h){const [a,b]=h.split(':');return a==='car'?ABN[b]||'':a==='salv'?ABN[b]?'Salvación de '+ABN[b]:'':a==='hab'?Ficha.HAB_NOM[b]||'':'';}
/* lo que suma la hoja, sin el cansancio (pen), que se resta al final */
function suma(f){
  const [a,b]=S.t.h.split(':');let mod=0;
  try{mod=a==='car'?Math.floor((f.car[b]-10)/2):a==='salv'?Ficha.salvBonus(f,b):a==='hab'?Ficha.habBonus(f,b):0;}catch{}
  return {mod:Number.isFinite(mod)?mod:0,pen:Ficha.penTir(f)||0};
}
const sgn=n=>(n<0?'−':'+')+Math.abs(n);

/* ---------- en la mesa ---------- */
const abiertas=()=>mesaEst.abiertas||[];
const capaEn=(n,q)=>{const E=n&&mesaViva1(n);return E&&E.capas.find(c=>c.tipo==='pide'&&c.visible&&c.q===q)||null;};
function ventana(){const A=abiertas();if(!A.includes(UI.vent))UI.vent=A.find(n=>PEST.some(([q])=>capaEn(n,q)))||A[0]||0;return UI.vent;}
const nueva=q=>({tipo:'pide',id:CAPA+q,q,...SITIO[q],visible:true,op:1});
/* la pone encima de lo que enseña la ventana; si no hay ninguna abierta, abre la 1 */
function pon(q){
  const n=ventana();
  if(!n){mesaVivaEdita(1,null,{nombre:NOM[q],fondo:'#14110d',aspecto:'auto',capas:[nueva(q)]});toast('Se abre la ventana de mesa con el telón bajado: súbelo cuando quieras',6000);return;}
  if(!mesaViva1(n))mesaVivaEdita(n,null,{nombre:NOM[q],fondo:'#14110d',aspecto:'auto',capas:[...(mesaVent(n).que==='iniciativa'?[{tipo:'iniciativa',x:15,y:4,w:70,h:92}]:[]),nueva(q)]});
  else{const misma=msMisma(n),V=MESA_VIVA[n].capas;
    const r=mesaVivaEdita(n,K=>{const viva=K===V,x=K.find(c=>c.tipo==='pide'&&c.q===q);
      if(x){x.visible=true;K.push(K.splice(K.indexOf(x),1)[0]);}
      else{if(!viva&&!misma)return;if(K.length>=40)return viva?false:undefined;K.push(nueva(q));}});
    if(!r){toast('Esa escena ya no admite más elementos',4000);return;}}
  if(mesaVent(n).telon)toast('El telón está bajado: súbelo para que se vea',4000);
}
function quita(n,q){
  const E=mesaViva1(n);if(!E)return;
  if(E.capas.every(c=>c.id===CAPA+q)){mpPon(n,'nada');return;}
  mesaVivaEdita(n,K=>{for(let i=K.length-1;i>=0;i--)if(K[i].tipo==='pide'&&K[i].q===q){if(K[i].id===CAPA+q)K.splice(i,1);else K[i].visible=false;}});
}

/* ---------- tirar aquí, por quien no tenga dados ---------- */
/* si mientras rodaban se ha pedido otra, no cuenta; suya: la ha tirado el jugador y no pisa un total que el máster haya escrito entretanto */
function apunta(k,o,suya){carga();if(S.t.k!==k)return false;conT({res:suya?{...o,...S.t.res}:{...S.t.res,...o}});return true;}
/* fin(ok): solo cuando tira un jugador */
function tira(ids,boton,fin=()=>{}){
  const t=S.t,k=t.k,suya=fin.length>0,priv=t.sec||t.ver!=='todo',L=tiran().filter(f=>ids.includes(f.id));if(!L.length){fin(false);return;}
  const dos=!!t.v,nat=ds=>dos?Math[t.v](...ds):ds[0],tot=(f,ds)=>{const s=suma(f);return nat(ds)+s.mod+s.pen;},etq=t.n||nomH(t.h)||'Tirada';
  if(L.length>1){tiraLote(L.map(()=>({n:dos?2:1,d:20})),{etq,boton,lista:r=>L.map((f,i)=>({etq:f.nombre,val:String(tot(f,r[i])),det:r[i].join(' / ')}))},r=>fin(apunta(k,Object.fromEntries(L.map((f,i)=>[f.id,tot(f,r[i])])),suya)),()=>fin(false));return;}
  const f=L[0],s=suma(f),g=[{qty:dos?2:1,sides:20}],d={grupos:g,elige:t.v,mod:s.mod,pen:s.pen,quien:f.nombre,etq,tipo:'d20',boton,priv};
  if(dadosBandejaOn()){dadosBandeja(d).then(R=>fin(!!R&&apunta(k,{[f.id]:tot(f,R.vals[0])},suya)));return;}
  const v=[g[0].qty===2?[1,2].map(()=>1+Math.floor(Math.random()*20)):[1+Math.floor(Math.random()*20)]];tiradaDeDados(d,g,dadosCuenta(d,g,v));fin(apunta(k,{[f.id]:tot(f,v[0])},suya));
}

/* ---------- tira un jugador: toca su nombre en la mesa o en su móvil ----------
   Los que tocan casi a la vez, o mientras ruedan otros dados, van juntos en la tirada siguiente: una tirada nueva quitaría la que está en marcha */
const RUEDA=new Set(),JUNTA=250;let COLA=[],corriendo=false;
const visible=n=>!!capaEn(n,'tirada')&&!mesaVent(n).telon;
const activa=()=>S.t.sec?S.t.env:abiertas().some(visible);
/* id: el personaje; k: la petición que estaba viendo; v: su ventana de mesa; mio: viene del móvil vinculado a ese personaje (sin eso, una secreta ni se nombra) */
async function desde(id,k,{v=0,mio=false}={}){
  carga();const t=S.t,NO=txt=>({ok:false,txt});
  if(esJug()||t.k!==k||!(mio?activa():!t.sec&&visible(v)))return NO('Esa tirada ya no se está pidiendo');
  if(!t.tj)return NO('Tira tus dados y dile el total al máster');
  if(!tiran().some(f=>f.id===id))return NO('A ese personaje no le toca tirar');
  if(id in t.res)return NO('Esa tirada ya está hecha');
  if(RUEDA.has(id))return {ok:true};
  return new Promise(fin=>{RUEDA.add(id);COLA.push({id,k,fin});msVivoRepasa();pinta();setTimeout(corre,JUNTA);});
}
function corre(){
  if(corriendo||!COLA.length)return;
  if(DB.pend){setTimeout(corre,300);return;}   // el máster tiene otros dados rodando
  carga();corriendo=true;const k=COLA[0].k,L=COLA.filter(x=>x.k===k);COLA=COLA.filter(x=>x.k!==k);
  const acaba=ok=>{corriendo=false;for(const x of L)RUEDA.delete(x.id);msVivoRepasa();pinta();for(const x of L)x.fin(ok?{ok:true}:{ok:false,txt:'La tirada no ha salido: prueba otra vez'});corre();};
  if(S.t.k!==k||!activa())acaba(false);
  else try{tira(L.map(x=>x.id),null,ok=>acaba(ok));}catch(e){console.warn('pedir',e);acaba(false);}
}
const gente=()=>tiran().map(f=>({id:f.id,n:f.nombre,col:pjCol(f)}));
/* lo que ve en su móvil quien lleva esos personajes, sea cual sea la pantalla que esté mirando; null si no se le pide nada */
function movil(ids){carga();return ids.length&&!esJug()&&activa()?tiradaMovil(S.t,gente(),nomH(S.t.h),ids,RUEDA):null;}
/* los personajes con el móvil de su jugador conectado */
const conMovil=()=>window.__Moviles&&window.__Moviles.conectados?window.__Moviles.conectados():new Set();
function secreto(si){
  if(si)for(const n of abiertas())if(capaEn(n,'tirada'))quita(n,'tirada');
  conT({sec:si,env:false,res:{},k:nuevoId()});mesaPanelRender();
}
function pieSecreto(){
  const t=S.t,L=tiran(),con=conMovil(),si=L.filter(f=>con.has(f.id)),no=L.filter(f=>!con.has(f.id)),lista=l=>l.map(f=>f.nombre).join(', ');
  return '<div class="pt-pie">'+(t.env?bt('secfuera',ic('eyeoff')+' Retirar la petición'):bt('secpon',ic('movil')+' Pedir en secreto',L.length?'':'disabled','primary'))
    +'<p role="status">'+(!L.length?'Elige quién tira.':(si.length?(t.env?'Lo ven en su móvil: ':'Lo verán en su móvil: ')+esc(lista(si))+'. ':'')+(no.length?'Sin el móvil conectado: '+esc(lista(no))+'. La verán en cuanto lo conecten.':''))+'</p>'+(no.length?'<button type="button" class="btn sm" data-mv="abrir">'+ic('movil')+' Conectar móviles…</button>':'')+'</div>';
}

/* ---------- el panel ---------- */
const bt=(a,t,o='',c='')=>'<button type="button" class="btn sm'+(c?' '+c:'')+'" data-pt="'+a+'" '+o+'>'+t+'</button>';
const op=(L,v)=>L.map(([k,t])=>'<option value="'+esc(k)+'"'+(k===v?' selected':'')+'>'+esc(t)+'</option>').join('');
const chk=(k,on,t,o='')=>'<label class="chk"><input type="checkbox" data-ptc="'+k+'" '+o+(on?' checked':'')+'> '+esc(t)+'</label>';
function pieHTML(q,vale,poner){
  const A=abiertas(),n=ventana(),en=capaEn(n,q),tel=en&&mesaVent(n).telon;
  return '<div class="pt-pie">'+(A.length>1?'<select data-ptc="vent" aria-label="En qué ventana de mesa">'+op(A.map(k=>[String(k),'Ventana '+k]),String(n))+'</select>':'')
    +(en?bt('quita',ic('eyeoff')+' Quitar de la mesa'):bt('pon',ic('eye')+' '+poner,vale?'':'disabled','primary'))+(tel?bt('telon','Subir el telón'):'')
    +'<p role="status">'+(tel?'Con el telón bajado, los jugadores aún no ven nada.':en?'Los jugadores lo están viendo: lo que cambies aquí cambia en la mesa.':vale?'Los jugadores no lo ven todavía.':'Escribe algo antes de enseñarlo.')+'</p></div>';
}
function tiradaHTML(){
  const t=S.t,F=pjs(),L=tiran(),con=conMovil(),E=estado(t,L.map(f=>f.id),i=>(L.find(f=>f.id===i)||{}).nombre||''),hay=Object.keys(t.res).length>0;
  const H='<option value="">Otra cosa: solo el d20</option><optgroup label="Habilidad">'+op(Ficha.HABIL.map(([h])=>['hab:'+h,Ficha.HAB_NOM[h]]).sort((a,b)=>a[1].localeCompare(b[1],'es')),t.h)+'</optgroup><optgroup label="Salvación">'+op(Ficha.AB.map(a=>['salv:'+a,'Salvación de '+ABN[a]]),t.h)+'</optgroup><optgroup label="Característica">'+op(Ficha.AB.map(a=>['car:'+a,ABN[a]]),t.h)+'</optgroup>';
  return '<div class="pt-rap" role="group" aria-label="Las más pedidas">'+RAPIDAS.map(h=>'<button type="button" class="chip" data-pt="rapida" data-id="'+h+'" aria-pressed="'+(t.h===h)+'">'+esc(nomH(h).replace('Salvación de','Salv.'))+'</button>').join('')+'</div>'
    +'<div class="pt-dos"><label class="f">Qué se tira<select data-ptc="h">'+H+'</select></label><label class="f">Título propio<input type="text" data-ptc="tn" maxlength="60" value="'+esc(t.n)+'" placeholder="'+esc(nomH(t.h)||'Tirada')+'"></label></div>'
    +'<label class="f">Por qué, para los jugadores<input type="text" data-ptc="tt" maxlength="160" value="'+esc(t.t)+'" placeholder="Algo cruje al fondo del pasillo…"></label>'
    +'<div class="pt-tres"><label class="f">Cómo<select data-ptc="v">'+op([['','Normal'],['max','Con ventaja'],['min','Con desventaja']],t.v)+'</select></label>'
      +'<label class="f">Se resuelve<select data-ptc="modo">'+op([['cada','Cada uno por su lado'],['grupo','En grupo: basta la mitad'],['alta','Gana la más alta']],t.modo)+'</select></label>'
      +(t.modo==='alta'?'':'<label class="f">CD<input type="number" data-ptc="cd" min="1" max="60" value="'+(t.cd||'')+'" placeholder="Sin CD"></label>')+'</div>'
    +'<div class="pt-dos">'+'<label class="f">De los resultados, los jugadores ven<select data-ptc="ver">'+op([['todo','El total y si lo consiguen'],['pasa','Solo si lo consiguen'],['nada','Nada: solo que han tirado']],t.ver)+'</select></label>'
      +(t.modo==='alta'||!t.cd?'':'<div class="pt-chk">'+chk('vcd',t.vcd,'Ven la CD')+'</div>')+'</div>'
    +'<div class="pt-dos"><label class="f">Dónde se pide<select data-ptc="sec">'+op([['','A la vista de todos, en la mesa'],['1','En secreto, en su móvil']],t.sec?'1':'')+'</select></label><div class="pt-chk">'+chk('tj',t.tj,t.sec?'Tiran ellos en su móvil':'Tiran ellos, en la mesa o en su móvil')+'</div></div>'
    +(F.length>2?'<div class="pt-acc">'+bt('todos','Todos',t.fuera.length?'':'disabled')+bt('ninguno','Ninguno',L.length?'':'disabled')+'</div>':'')
    +(F.length?'<ul class="pt-pj" aria-label="Quién tira">'+F.map(f=>{const si=!t.fuera.includes(f.id),s=suma(f),r=t.res[f.id],p=E.pasa.get(f.id);
        const rd=RUEDA.has(f.id);
        return '<li class="'+(si?'':'no')+'"><span class="pt-q">'+chk('entra',si,f.nombre,'data-id="'+esc(f.id)+'"')+(con.has(f.id)?'<span class="pt-con" title="Su jugador tiene el móvil conectado">'+ic('movil')+'<span class="sr-only">Móvil conectado</span></span>':'')+'</span>'+(si?'<span class="pt-mod" title="Lo que suma su hoja'+(s.pen?', con el cansancio':'')+'">'+sgn(s.mod+s.pen)+'</span>'
          +'<input type="number" data-ptc="res" data-id="'+esc(f.id)+'" min="-99" max="999" value="'+(r===undefined?'':r)+'" placeholder="Total" aria-label="Total de '+esc(f.nombre)+'">'
          +'<button type="button" class="btn sm" data-pt="tira" data-id="'+esc(f.id)+'" aria-label="Tirar por '+esc(f.nombre)+'" title="Tirar aquí con su hoja"'+(rd?' disabled':'')+'>'+ic('d20')+'</button>'
          +'<span class="pt-r'+(p===true?' si':p===false?' no':'')+'">'+(rd?'Rueda…':p==null?'':t.modo==='alta'?(p?'Gana':''):p?'Pasa':'Falla')+'</span>':'')+'</li>';}).join('')+'</ul>'
      +'<div class="pt-acc">'+(E.faltan.length?bt('faltan',ic('d20')+' '+(hay?'Tirar por los que faltan':'Tirar por todos')):'')+(hay?bt('otra','Pedir otra vez','title="Borra los resultados y vuelve a esperar las tiradas"'):'')+(E.txt?'<b role="status">'+esc(E.txt)+'</b>':'')+'</div>'
      :'<p class="hint">La campaña aún no tiene personajes. La petición sale igual en la mesa, sin nombres.</p>')
    +(t.sec?pieSecreto():pieHTML('tirada',true,'Pedir en la mesa'));
}
function decisionHTML(){
  const d=S.d,L=d.op.filter(o=>o.t),max=Math.max(0,...L.map(o=>o.v));
  return '<label class="f">La pregunta<input type="text" data-ptc="p" maxlength="160" value="'+esc(d.p)+'" placeholder="¿Qué hacéis?"></label>'
    +'<ol class="pt-op">'+d.op.map((o,i)=>{const id='data-id="'+o.id+'"',n=o.t||'opción '+(i+1);return '<li><input type="text" data-ptc="ot" '+id+' maxlength="80" value="'+esc(o.t)+'" placeholder="Opción '+(i+1)+'" aria-label="Opción '+(i+1)+'">'
      +'<span class="pt-v" role="group" aria-label="Votos de '+esc(n)+'">'+bt('menos','−',id+' aria-label="Un voto menos"'+(o.v?'':' disabled'))+'<output>'+o.v+'</output>'+bt('mas','+',id+' aria-label="Un voto más"'+(o.t?'':' disabled'))+'</span>'
      +bt('elige',d.fin===o.id?'Elegida':'Elegir',id+' aria-pressed="'+(d.fin===o.id)+'"'+(o.t?'':' disabled'),d.fin===o.id||o.t&&!d.fin&&max&&o.v===max?'primary':'')
      +bt('opquita',ic('trash'),id+' aria-label="Quitar '+esc(n)+'"'+(d.op.length>2?'':' disabled'))+'</li>';}).join('')+'</ol>'
    +'<div class="pt-acc">'+(d.op.length<MAX_OP?bt('opmas',ic('plusc')+' Otra opción'):'')+chk('votos',d.votos,'Los jugadores ven los votos')+bt('dnueva','Empezar otra')+'</div>'
    +pieHTML('decision',!!(d.p||L.length),'Enseñar en la mesa');
}
function relojesHTML(){
  return (S.r.length?'<ul class="pt-rel">'+S.r.map(r=>{const id='data-id="'+r.id+'"',n=r.n||'reloj sin nombre';return '<li><input type="text" data-ptc="rn" '+id+' maxlength="60" value="'+esc(r.n)+'" placeholder="Nombre del reloj" aria-label="Nombre del reloj">'
      +'<select data-ptc="rmal" '+id+' aria-label="Qué es '+esc(n)+'">'+op([['1','Amenaza'],['','Avance']],r.mal?'1':'')+'</select>'
      +'<label>de <input type="number" data-ptc="rtot" '+id+' min="2" max="12" value="'+r.tot+'" aria-label="Segmentos de '+esc(n)+'"></label>'
      +'<span class="pt-v" role="group" aria-label="Segmentos llenos de '+esc(n)+'">'+bt('rmenos','−',id+' aria-label="Vaciar un segmento"'+(r.va?'':' disabled'))+'<output>'+r.va+'/'+r.tot+'</output>'+bt('rmas','+',id+' aria-label="Llenar un segmento"'+(r.va<r.tot?'':' disabled'),'primary')+'</span>'
      +'<button type="button" class="btn sm" data-pt="rver" '+id+' aria-pressed="'+r.ver+'" aria-label="Los jugadores ven '+esc(n)+'" title="'+(r.ver?'Los jugadores lo ven':'Solo lo ves tú')+'">'+ic(r.ver?'eye':'eyeoff')+'</button>'
      +bt('rquita',ic('trash'),id+' aria-label="Quitar '+esc(n)+'"')+'</li>';}).join('')+'</ul>'
    :'<p class="hint">Un reloj se llena a trozos: la guardia que llega, el ritual que avanza, la confianza de un aliado. Cuando se completa, pasa lo que tenía que pasar.</p>')
    +(S.r.length<MAX_REL?'<div class="pt-acc">'+bt('rnuevo',ic('plusc')+' Nuevo reloj')+'</div>':'')
    +pieHTML('relojes',S.r.some(r=>r.ver),'Enseñar en la mesa');
}
function pinta(){
  if(!caja)return;const a=document.activeElement,k=caja.contains(a)?a:null,y=caja.scrollTop;
  const q=k&&(k.dataset.ptc?'[data-ptc="'+k.dataset.ptc:k.dataset.pt?'[data-pt="'+k.dataset.pt:'')+'"]'+(k.dataset.id?'[data-id="'+k.dataset.id+'"]':''),escrito=k&&k.matches('input:not([type=checkbox])')?k.value:null;
  caja.innerHTML='<header class="pt-cab"><h3 id="pt-t">Pedir a los jugadores</h3>'+bt('cierra','✕','aria-label="Cerrar" title="Cerrar (lo que esté en la mesa se queda)"','ghost')+'</header>'
    +'<div class="pt-tabs" role="group" aria-label="Qué se pide">'+PEST.map(([p,t])=>'<button type="button" class="btn" data-pt="pest" data-id="'+p+'" aria-pressed="'+(UI.p===p)+'">'+t+(capaEn(ventana(),p)||p==='tirada'&&S.t.env?' <span class="pt-on" title="Lo están viendo"><span class="sr-only">(lo están viendo)</span></span>':'')+'</button>').join('')+'</div>'
    +(UI.p==='tirada'?tiradaHTML():UI.p==='decision'?decisionHTML():relojesHTML());
  caja.scrollTop=y;
  if(k){const x=q.startsWith('[')&&caja.querySelector(q),z=x&&!x.disabled?x:caja.querySelector('.pt-pie .btn')||caja.querySelector('[data-pt="pest"][aria-pressed="true"]');if(z){z.focus({preventScroll:true});if(z===x&&escrito!==null&&x.value!==escrito)x.value=escrito;}}
}
function abre(p){
  if(esJug())return;carga();if(PEST.some(([k])=>k===p))UI.p=p;
  if(!caja){
    caja=document.createElement('section');caja.id='pedirpanel';caja.className='pedirpanel';caja.setAttribute('role','dialog');caja.setAttribute('aria-labelledby','pt-t');document.body.append(caja);
    /* al salir de un campo con el tabulador, el foco aún no ha llegado al siguiente: se repinta cuando ya está en él */
    caja.addEventListener('change',e=>{const c=e.target;setTimeout(()=>{if(caja)campo(c);},0);});
    caja.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.stopPropagation();cierra();return;}
      if(e.key==='Enter'&&e.target.matches('input:not([type=checkbox])')){e.preventDefault();const L=[...caja.querySelectorAll('input:not([type=checkbox])')],x=L[L.indexOf(e.target)+1];if(x&&x.dataset.ptc===e.target.dataset.ptc)x.focus();else e.target.blur();}});
  }
  pinta();const f=caja.querySelector('[data-pt="pest"][aria-pressed="true"]');if(f)f.focus({preventScroll:true});
}
function cierra(){const c=caja;caja=null;if(c)c.remove();}
function campo(c){
  const k=c.dataset.ptc,id=c.dataset.id,v=c.value;if(!k)return;
  const conO=p=>conD({op:S.d.op.map(o=>o.id===id?{...o,...p}:o)}),conR=p=>cambia({r:S.r.map(r=>r.id===id?{...r,...p}:r)});
  if(k==='h')pideH(v);
  else if(k==='tn')conT({n:v});else if(k==='tt')conT({t:v});
  else if(k==='v'||k==='modo'||k==='ver')conT({[k]:v});
  else if(k==='cd')conT({cd:ent(v,1,60,0)});else if(k==='vcd')conT({vcd:c.checked});
  else if(k==='tj')conT({tj:c.checked});else if(k==='sec')secreto(!!v);
  else if(k==='entra')conT({fuera:c.checked?S.t.fuera.filter(x=>x!==id):[...S.t.fuera,id]});
  else if(k==='res'){const res={...S.t.res};if(v.trim()===''||!Number.isFinite(+v))delete res[id];else res[id]=+v;conT({res});}
  else if(k==='vent'){UI.vent=+v;pinta();}
  else if(k==='p')conD({p:v});else if(k==='ot')conO(v.trim()?{t:v}:{t:'',v:0});else if(k==='votos')conD({votos:c.checked});
  else if(k==='rn')conR({n:v});else if(k==='rmal')conR({mal:!!v});else if(k==='rtot')conR({tot:ent(v,2,12,6)});
}
/* al cambiar lo que se tira, los resultados que hubiera eran de otra cosa */
const pideH=h=>conT(h===S.t.h?{}:{h,res:{},k:nuevoId()});
function hace(a,id,b){
  if(esJug())return;carga();
  const voto=n=>conD({op:S.d.op.map(o=>o.id===id?{...o,v:o.v+n}:o)}),pasa=n=>cambia({r:S.r.map(r=>r.id===id?{...r,va:r.va+n}:r)});
  if(a==='abrir')abre(id);
  else if(a==='cierra')cierra();
  else if(a==='pest'){UI.p=id;pinta();}
  else if(a==='rapida')pideH(id);
  else if(a==='pon'){pon(UI.p);mesaPanelRender();pinta();}
  else if(a==='quita'){quita(ventana(),UI.p);mesaPanelRender();pinta();}
  else if(a==='fuera'){const [n,q]=id.split(':');quita(+n,q);mesaPanelRender();pinta();}
  else if(a==='telon'){mesaTelon(ventana());pinta();}
  else if(a==='secpon')conT({env:true});else if(a==='secfuera')conT({env:false});
  else if(a==='todos')conT({fuera:[]});else if(a==='ninguno')conT({fuera:pjs().map(f=>f.id)});
  else if(a==='tira')tira([id],b);
  else if(a==='faltan')tira(tiran().filter(f=>!(f.id in S.t.res)&&!RUEDA.has(f.id)).map(f=>f.id),b);
  else if(a==='otra')conT({res:{},k:nuevoId()});
  else if(a==='mas')voto(1);else if(a==='menos')voto(-1);
  else if(a==='elige')conD({fin:S.d.fin===id?'':id});
  else if(a==='opmas'){conD({op:[...S.d.op,{t:''}]});const L=caja&&caja.querySelectorAll('[data-ptc="ot"]');if(L&&L.length)L[L.length-1].focus();}
  else if(a==='opquita')conD({op:S.d.op.filter(o=>o.id!==id)});
  else if(a==='dnueva'){const pone=()=>cambia({d:normDecision({votos:S.d.votos})});if(S.d.op.some(o=>o.t))Dlg.si('¿Empezar otra decisión? Se borran la pregunta, las opciones y los votos.',{aceptar:'Empezar otra'}).then(ok=>{if(ok)pone();});else pone();}
  else if(a==='rnuevo'){cambia({r:[...S.r,normReloj({})]});const L=caja&&caja.querySelectorAll('[data-ptc="rn"]');if(L&&L.length)L[L.length-1].focus();}
  else if(a==='rmas')pasa(1);else if(a==='rmenos')pasa(-1);
  else if(a==='rver')cambia({r:S.r.map(r=>r.id===id?{...r,ver:!r.ver}:r)});
  else if(a==='rquita')cambia({r:S.r.filter(r=>r.id!==id)});
}

/* ---------- lo que piden el estudio de la mesa y los paneles de ventanas ---------- */
function capa(c){
  carga();
  return c.q==='decision'?decisionMesa(S.d):c.q==='relojes'?relojesMesa(S.r):S.t.sec?null:tiradaMesa(S.t,gente(),nomH(S.t.h),RUEDA);
}
const nombre=q=>NOM[q]||NOM.tirada;
const inspector=c=>'<p class="hint">Una tirada, una decisión del grupo o los relojes de progreso. Lo que dice se prepara en su panel, y sin nada que enseñar no sale.</p>'
  +'<label class="f">Qué enseña<select data-msf="q">'+op(Object.entries(NOM),c.q)+'</select></label><div class="ms-acts">'+bt('abrir',ic('d20')+' Abrir su panel','data-id="'+c.q+'"')+'</div>';
/* los botones de una ventana de mesa que enseña algo de esto: su panel y quitarlo */
const mandos=n=>PEST.filter(([q])=>capaEn(n,q)).map(([q,t])=>bt('abrir',ic('d20')+' '+t+'…','data-id="'+q+'"')+bt('fuera','Quitar '+t.toLowerCase(),'data-id="'+n+':'+q+'"')).join('');
function inicia(){
  if(!window.__AppShell||!window.__AppShell.mesa||window.__Pedir)return;
  document.addEventListener('click',e=>{const b=e.target instanceof Element&&e.target.closest('[data-pt]');if(b&&!b.disabled)hace(b.dataset.pt,b.dataset.id,b);});
  document.addEventListener('hdm-mesa',()=>{if(caja&&!(caja.contains(document.activeElement)&&document.activeElement.matches('input,select')))pinta();});
  let antes='';setInterval(()=>{if(!caja||UI.p!=='tirada')return;const c=[...conMovil()].join();if(c!==antes){antes=c;pinta();}},1000);   // se conecta o se va el móvil de un jugador
  window.__Pedir={abre,capa,desde,movil,nombre,inspector,mandos,sitio:SITIO};
  msVivoRepasa();mesaPanelRender();
}
export {inicia};
