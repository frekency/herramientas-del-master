/* ===== Lo que se puede hacer desde fuera de la app (SOLO la app de escritorio) =====
   Una acción es un objeto pequeño {k:'turno',…} que llega de un dispositivo (código QR: js/solo-app/mandos.js) o de una ventana de mesa que se está tocando
   (desktop/mesa.html → main.js → preload). Aquí se comprueba y se hace con las MISMAS funciones que usa la app (next, applyHP, pjCommit, cuentaAct…): se
   deshace igual, se apunta en el registro igual y la app se repinta sola. ejecuta(a) devuelve {ok, txt, dat}: txt es lo que se enseña en el dispositivo; dat, lo que se buscaba.
   Nada de lo que llega se da por bueno: los ids tienen que existir, los números se acotan y una acción desconocida no hace nada. */
import {CLABEL} from '../nucleo/utilidades-iniciales.js';
import {save,state} from '../combate/estado-combate.js';
import {applyHP,commit,get,log,next,prev} from '../combate/combate.js';
import {condAlterna,undo} from '../combate/combate-acciones.js';
import {render} from '../combate/combate-render.js';
import {xpPaso} from '../combate/mapa-exploracion.js';
import {esAmb,_set_mesaIni,cuentaAct,CUL,mesaEst,mesaFichaMueve,mesaPanelRender,mesaTelon,mesaVent,mesaViva1,mesaVivaEdita,mesaSonidoGen,mesaSonidoPon,MS,MS_DEF,msEstado,msId,msNorm,msPonerEnVentana} from '../mesa/mesa-estudio.js';
import {AMB_CAMPOS} from '../mesa/mesa-estudio-inspector.js';
import {mesaEnvia} from '../mesa/mesa-envio.js';
import {PJERR} from '../personajes/personajes-motor.js';
import {pjCommit,pjCtx,pjGet} from '../personajes/personajes.js';
import {DADOS_LADOS,dadosBandeja,dadosBandejaOn,dadosCierra,dadosCuenta} from '../dados/dados-bandeja.js';
import {tiradaDeDados} from '../dados/historial-tiradas.js';
import {pzToca} from '../puzles/puzles-datos.js';
import {busca,elemento,esPublica,quienes,tieneArte} from './mandos-datos.js';

const NO=txt=>({ok:false,txt}),SI=(txt='')=>({ok:true,txt});
const num=(v,a,b)=>{const n=Number(v);return Number.isFinite(n)?Math.min(b,Math.max(a,n)):null;};
const ent=(v,a,b)=>{const n=num(v,a,b);return n===null?null:Math.trunc(n);};
const vent=a=>{const n=ent(a.v,1,8);return n||1;};
const crea=(a,f)=>{const c=typeof a.id==='string'&&get(a.id);return c?f(c):NO('Esa criatura ya no está en el combate');};
/* un cambio en la ficha de un personaje: hacer(f, ctx) devuelve el resultado de Ficha.* */
function pj(a,hacer){
  const s=typeof a.id==='string'?pjGet(a.id):null;if(!s)return NO('Ese personaje ya no está en la campaña');
  const r=hacer(s.f,pjCtx());if(!r.ok)return NO(PJERR[r.error]||'No se ha podido');
  return pjCommit(r,s)?SI():NO('No se ha podido guardar');
}
/* un cambio en un elemento de la escena puesta en una ventana */
function capa(a,fn){
  if(!mesaViva1(vent(a)))return NO('Esa ventana no tiene ninguna escena puesta');
  return mesaVivaEdita(vent(a),L=>{const c=L.find(x=>x.id===a.id);return c?fn(c):false;})?SI():NO('Ese elemento ya no está en la escena');
}
/* una imagen o un documento de la campaña, a pantalla completa en una ventana (capa:false) o como un elemento más de su escena */
function ensena(a,capa){
  const it=elemento(a.nid),n=vent(a);if(!it)return NO('Eso ya no está en la campaña');
  if(!tieneArte(it)&&!esPublica(it.id))return NO('No tiene imagen y no está publicada para los jugadores');
  if(!mesaVent(n).abierta)return NO('Esa ventana está cerrada');
  if(capa&&!mesaViva1(n))return NO('Esa ventana no tiene ninguna escena puesta');
  return msPonerEnVentana(n,it.id,{capa})?SI(capa?'Añadido a la escena':'En la mesa'):NO('No se ha podido');
}
/* los dados que se piden: a.g, [[n, lados],…] (la bandeja del dispositivo), o a.ex, «2d6+3» (los botones de una ficha). Devuelve {g:[{qty,sides}], mod} o null */
function dados(a){
  if(!Array.isArray(a.g)){
    const m=/^(\d{0,2})d(4|6|8|10|12|20|100)([+-]\d{1,3})?$/.exec(String(a.ex||'').replace(/\s/g,''));
    return m?{g:[{qty:Math.min(40,Math.max(1,+(m[1]||1))),sides:+m[2]}],mod:+(m[3]||0)}:null;}
  const g=[];
  for(const x of a.g.slice(0,DADOS_LADOS.length)){
    if(!Array.isArray(x)||!Number.isInteger(x[0])||x[0]<1||!DADOS_LADOS.includes(x[1]))return null;
    const y=g.find(z=>z.sides===x[1]);if(y)y.qty+=x[0];else g.push({qty:x[0],sides:x[1]});}
  return g.length&&g.reduce((s,x)=>s+x.qty,0)<=40?{g,mod:ent(a.mod,-999,999)||0}:null;
}
/* en la bandeja de la app, como cualquier otra tirada. quien: un nombre, o el id de uno de los que se ofrecen */
async function tira(a){
  const x=dados(a);if(!x)return NO('Tirada no válida');
  const {qty:n,sides:d}=x.g[0],d20=x.g.length===1&&d===20&&n===1,adv=d20?ent(a.adv,-1,1)||0:0,elige=adv>0?'max':adv<0?'min':'';
  const q=String(a.quien||'').slice(0,60),firma=q&&quienes().find(y=>y.id===q);
  const p={mod:x.mod,pen:d20?Math.min(0,ent(a.pen,-20,0)||0):0,elige,quien:firma?firma.n:q,etq:String(a.etq||'').slice(0,60),tipo:d20?'d20':a.dano?'daño':'otra'},g=elige?[{qty:2,sides:20}]:x.g;
  let R;
  if(dadosBandejaOn())R=await dadosBandeja({...p,grupos:g});
  else{R=dadosCuenta(p,g,g.map(y=>Array.from({length:y.qty},()=>1+Math.floor(Math.random()*y.sides))));tiradaDeDados(p,g,R);}
  if(!R)return NO('Tirada cancelada');
  if(!d20)commit(()=>{state.lastRoll={v:R.total,txt:(p.etq?p.etq+': ':'')+R.total};});   // como el daño tirado desde una ficha: el botón «Daño» de la app lo recoge
  return {ok:true,txt:(p.etq?p.etq+': ':'')+R.total+(R.nat20?' · ¡20 natural!':R.nat1?' · 1 natural':''),total:R.total};
}
const HAZ={
  /* ---- combate ---- */
  turno:a=>{(a.d<0?prev:next)();return SI();},
  deshacer:()=>{undo();return SI('Deshecho');},
  pg:a=>crea(a,c=>{const n=ent(a.n,1,9999);if(!n||!['dmg','heal','temp'].includes(a.m))return NO('Cantidad no válida');applyHP(c,a.m,String(n));return SI();}),
  cond:a=>crea(a,c=>{if(!Object.hasOwn(CLABEL,a.c))return NO('Estado no válido');
    const x=c.conds.find(k=>k.key===a.c);
    if(a.c==='agotamiento'&&a.d<0){if(x)commit(()=>{if((x.lvl||1)>1)x.lvl--;else c.conds=c.conds.filter(k=>k!==x);log(`${c.name}: agotamiento ${x.lvl>1?x.lvl:''}`.trim());});return SI();}
    condAlterna(c,a.c);return SI();}),
  quitacond:a=>crea(a,c=>{const x=c.conds.find(k=>k.key===a.c);if(x)commit(()=>{c.conds=c.conds.filter(k=>k!==x);log(`${c.name} deja de estar ${(CLABEL[x.key]||x.label||'').toLowerCase()}`);});return SI();}),
  oculto:a=>crea(a,c=>{commit(()=>{c.oculto=!c.oculto;log(c.oculto?`${c.name} se oculta a los jugadores`:`${c.name} se muestra a los jugadores`);});return SI();}),
  muerte:a=>crea(a,c=>{const k=a.q==='ds'?'ds':'df',n=ent(a.n,0,3);commit(()=>{c[k]=n;log(`${c.name}: ${n} ${k==='ds'?'éxitos':'fallos'} de salvación contra muerte`);});return SI();}),
  legend:a=>crea(a,c=>{const k=a.q==='lr'?'lr':'la',n=ent(a.n,0,20);commit(()=>{const antes=c[k];c[k]=n;if(n<antes)log(k==='lr'?`${c.name} usa Resistencia legendaria (${n} restantes)`:`${c.name} usa una acción legendaria (${n} restantes)`);});return SI();}),
  recarga:a=>crea(a,c=>{const n=String(a.a||'').slice(0,120);if(!n)return NO('');commit(()=>{if(c.used[n]){delete c.used[n];log(`${c.name}: ${n} recargada a mano`);}else{c.used[n]=true;log(`${c.name} usa ${n}`);}});return SI();}),
  usodia:a=>crea(a,c=>{const n=String(a.a||'').slice(0,120),v=ent(a.n,0,20);if(!n||v===null)return NO('');commit(()=>{c.uses[n]=v;});return SI();}),
  /* en el mapa táctico que está en foco: un paso de una casilla, y elegir una ficha (se ve su alcance en la app) */
  paso:a=>crea(a,c=>{const dx=ent(a.dx,-1,1),dy=ent(a.dy,-1,1);if(!dx&&!dy)return NO('');const mal=xpPaso(c.id,dx,dy);return mal?NO(mal):SI();}),
  elige:a=>crea(a,c=>{if(!c.pos)return NO('Esa ficha no está en el mapa');if(state.expanded!==c.id){state.expanded=c.id;save();render();}return SI();}),
  tira,
  /* un jugador toca su nombre en una tirada pedida. a.id, el personaje; a.p, la petición */
  pidetira:a=>window.__Pedir?window.__Pedir.desde(String(a.id||''),String(a.p||''),{v:vent(a)}):NO('Ahora no se puede'),
  /* un puzle: una zona de su tablero. a.id, la capa; quién es el puzle lo dice la escena */
  puzle:a=>{const V=mesaViva1(vent(a)),c=V&&V.capas.find(x=>x.id===a.id&&x.tipo==='puzle'&&x.visible);if(!c)return NO('Ese puzle ya no está en la mesa');pzToca(c.pid,String(a.z||'').slice(0,4));return SI();},
  dadosquita:()=>{dadosCierra();return SI();},
  /* ---- personajes ---- */
  pj:a=>pj(a,(f,x)=>{const n=ent(a.n,1,9999)||0;return a.m==='dmg'?Ficha.dano(f,n,x):a.m==='heal'?Ficha.curar(f,n,x):a.m==='temp'?Ficha.temporales(f,n,x):{ok:false,error:'invalido'};}),
  pjslot:a=>pj(a,(f,x)=>a.d>0?Ficha.usarSlot(f,ent(a.lv,1,9),x):Ficha.devolverSlot(f,ent(a.lv,1,9),x)),
  pjpact:a=>pj(a,(f,x)=>a.d>0?Ficha.usarPact(f,x):Ficha.devolverPact(f,x)),
  pjrec:a=>pj(a,(f,x)=>a.d>0?Ficha.usarRecurso(f,a.r,x):Ficha.devolverRecurso(f,a.r,x)),
  /* ---- la mesa: v es la ventana ---- */
  telon:a=>{const n=vent(a),v=mesaVent(n);if(!v.abierta)return NO('Esa ventana está cerrada');if(typeof a.on!=='boolean'||!!v.telon!==a.on)mesaTelon(n);return SI();},
  limpiar:a=>{const n=vent(a),v=mesaVent(n);if(n===1){_set_mesaIni(false);mesaEst.congelado=false;}v.que='nada';v.titulo='';mesaEnvia({tipo:'limpiar',ventana:n});msEstado();mesaPanelRender();return SI();},
  capa:a=>capa(a,c=>{for(const [k,min,max] of [['x',-50,150],['y',-50,150],['w',1,200],['h',1,200]]){const n=num(a[k],min,max);if(n!==null)c[k]=n;}}),
  ver:a=>capa(a,c=>{c.visible=a.on===true;}),
  ficha:a=>{const x=num(a.x,-10,400),y=num(a.y,-10,400);if(x===null||y===null)return NO('');
    return mesaFichaMueve(vent(a),{capa:a.capa,id:a.id,x,y})?SI():NO('Esa ficha ya no está en el mapa');},
  son:a=>capa(a,c=>{if(!esAmb(c))return false;c.sonido=a.on===true;}),
  vol:a=>{const n=num(a.n,0,100);return n===null?NO(''):capa(a,c=>{if(!esAmb(c))return false;c.volumen=n;});},
  amb:a=>{const p=(MS.amb||[]).find(x=>x.id===a.id),n=vent(a);if(!p)return NO('Ese ambiente ya no está guardado');
    if(!mesaViva1(n))return NO('Esa ventana no tiene ninguna escena puesta');
    const cam=Object.fromEntries(AMB_CAMPOS.map(k=>[k,p[k]])),id=msId();
    const nueva=!mesaViva1(n).capas.some(c=>c.tipo==='ambiente');
    return mesaVivaEdita(n,L=>{const c=L.find(x=>x.tipo==='ambiente');if(c)Object.assign(c,msNorm({...c,...cam}));else if(nueva&&L.length<40&&L===mesaViva1(n)?.capas)L.push(msNorm({tipo:'ambiente',id,...MS_DEF.ambiente,...cam}));})?SI(p.n):NO('No se ha podido');},
  volgen:a=>{const n=num(a.n,0,100);if(n===null)return NO('');mesaSonidoPon({...mesaSonidoGen(),vol:Math.round(n)});return SI();},
  mudo:a=>{mesaSonidoPon({...mesaSonidoGen(),mudo:a.on===true});return SI();},
  silencio:()=>{let k=0;   // para todos los ambientes, en todas las ventanas
    for(let n=1;n<=8;n++){const E=mesaViva1(n);if(!E||!E.capas.some(c=>esAmb(c)&&c.sonido))continue;
      k++;mesaVivaEdita(n,L=>{for(const c of L)if(esAmb(c))c.sonido=false;});}
    return SI(k?'':'No sonaba ningún ambiente');},
  /* ---- la campaña: buscar (la respuesta va en dat) y enseñar en una ventana ---- */
  busca:a=>({ok:true,dat:busca(a)}),
  enviar:a=>ensena(a,false),
  poncapa:a=>ensena(a,true),
  cuenta:a=>{if(!CUL.some(c=>c.id===a.id))return NO('Esa cuenta atrás ya no está');cuentaAct(a.m==='reset'?'creset':'cplay',a.id);return SI();},
  plantilla:a=>{const p=MS.pl.find(x=>x.id===a.id),n=vent(a);if(!p)return NO('Esa plantilla ya no está guardada');if(!mesaVent(n).abierta)return NO('Esa ventana está cerrada');
    return mesaVivaEdita(n,null,{...p.esc,nombre:p.esc.nombre||p.nombre})?SI(p.nombre):NO('No se ha podido');},
  borrador:a=>{const n=vent(a),b=n===MS.vent?MS:MS.otros[n];if(!b||!b.capas.length)return NO('No hay ninguna escena preparada para esa ventana');if(!mesaVent(n).abierta)return NO('Esa ventana está cerrada');
    return mesaVivaEdita(n,null,JSON.parse(JSON.stringify({nombre:b.nombre,fondo:b.fondo,fondo2:b.fondo2,ang:b.ang,fnid:b.fnid,fajuste:b.fajuste,aspecto:b.aspecto,fundido:b.fundido,capas:b.capas})))?SI():NO('No se ha podido');},
  /* ---- una pregunta abierta en la app («¿Entran también en el combate?»): sus botones ---- */
  dlg:a=>{const d=dialogo();if(!d||!d.bot.length)return NO('La app ya no pregunta nada');const b=d.el[ent(a.n,0,9)];if(!b)return NO('');b.click();return SI();},
};
/* la pregunta que tiene abierta la app: con botones si se puede responder desde fuera; si pide escribir o elegir algo, solo el aviso */
function dialogo(){
  const d=[...document.querySelectorAll('dialog.ask[open]')].filter(x=>!x.classList.contains('mando-dlg')).pop();if(!d)return null;
  const el=d.querySelector('input,select,textarea')?[]:[...d.querySelectorAll('button')].slice(0,4);
  return {txt:((d.querySelector('.askt,p')||d).textContent||'').trim().slice(0,300),bot:el.map(b=>b.textContent.trim().slice(0,40)),el};
}
async function ejecuta(a){
  if(!a||typeof a!=='object'||typeof a.k!=='string'||!Object.hasOwn(HAZ,a.k))return NO('Acción desconocida');
  try{return await HAZ[a.k](a)||SI();}catch(e){console.warn('mando: acción',a.k,e);return NO('No se ha podido hacer');}
}
export {ejecuta,dialogo};
