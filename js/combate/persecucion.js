import './partida-encuentro.js';   // cadena de evaluación (js/main.js): la persecución va la última de las del combate
import {$,esc,ic} from '../nucleo/utilidades-iniciales.js';
import {cTpl} from '../compendio/bestiario-datos.js';
import {state} from './estado-combate.js';
import {commit,esPer,ganchos,tiraIniciativas,tiraLote,toast} from './combate.js';
import {cbIr,cbOn,cbPag} from './combate-render.js';
import {armed} from './combate-acciones.js';
import {mtD,mtMenuAbre,mtMover,mtMoverMenu,mtNombre} from './mapas-tacticos.js';
import {cbCronicaAlTerminar,cbCronicaHTML} from './combate-cronica.js';
import {dadosBandeja,dadosBandejaOn} from '../dados/dados-bandeja.js';
import {TABLES} from '../compendio/tablas.js';
import {MODTB} from '../compendio/modulos.js';
import {esJug} from '../nucleo/jugador.js';
/* ---------- Persecución: la pantalla de un mapa táctico de tipo 'persecucion' (reglas del DMG 2024 en js/combate/persecucion-core.js) ----------
   El estado vive en `state.persecucion` del mapa en foco (es el que guarda, sincroniza y retoma el mecanismo de los mapas tácticos: partida-encuentro.js). Esta interfaz
   solo (1) traduce lo que hace el máster a llamadas del núcleo (que nunca tira dados ni toca el DOM) y (2) pinta el estado. Toda tirada va por la bandeja de dados (con
   la bandeja apagada, tirada rápida), varias a la vez en UNA sola tirada. Cada acción se ensaya en una copia (si el núcleo la rechaza, solo sale el aviso y no hay
   paso de «Deshacer») y se aplica dentro de un commit; las líneas que el núcleo devuelve pasan también al registro del mapa (state.log), que es el que llega a La Crónica.
   Se engancha a combate.js por `ganchos` (el combate, el render y las acciones están antes en la cadena y no lo importan). La página izquierda del libro es «Persecución»
   (#perpag: pista, turno, tiradas pendientes), la derecha son los participantes (#perlado) y «Opciones» enseña las de la persecución (#peropc). */
const MARCHA=['turnos','cuenta0','alcanzada'];
const ABS=['FUE','DES','CON','INT','SAB','CAR'];
const DIST_ENTRADA=10;   // casillas por delante del líder a las que entra una presa que se une con la persecución en marcha (el libro no dice otra cosa; se corrige a mano)
const NOM_FUERA={capturado:'Alcanzada',escapo:'Escapó',agotado:'Agotada',abandono:'Abandonó'};
const P=()=>state.persecucion||null;
const cap=t=>t?t.charAt(0).toUpperCase()+t.slice(1):t;
const sgn=n=>(n<0?'−':'+')+Math.abs(n);
const plural=(n,a,b)=>`${n} ${n===1?a:b}`;
const cas=n=>plural(n,'casilla','casillas');
const casM=n=>`${cas(n)} (${Persecucion.aMetros(n)} m)`;
const rolTxt=r=>r==='presa'?'Presa':'Perseguidor';
const part=(s,id)=>s.participantes.find(p=>p.id===id)||null;
const ini=n=>n.split(/\s+/).filter(w=>/^[\p{Lu}\d]/u.test(w)).map(w=>w[0]).join('').slice(0,2)||n.slice(0,1).toUpperCase();
let perDist=DIST_ENTRADA,perDash=0,perAv='',perClave='',perTbSig='',perAnun='',perVista='';
const perAbre=new Set(),perElige={};   // fichas de participante desplegadas · característica elegida por tirada pendiente

/* ---------- datos de un participante a partir de su criatura (o de la ficha de su personaje) ---------- */
function perDatos(c,rol,pos=0){
  const m=cTpl(c),ab=m&&Array.isArray(m.ab)&&m.ab.length===6?m.ab:null,mod=i=>ab?Persecucion.modDe(ab[i]):0;
  const vel=m&&m.sp!=null&&String(m.sp).trim()!==''?Persecucion.velocidadDe(m.sp):null;
  const pp=m&&m.pp!=null&&m.pp!==''&&Number.isFinite(+m.pp)?+m.pp:10+mod(4);
  const sk=m&&typeof m.sk==='string'?/(?:sigilo|stealth)\s*([+\-−–])\s*(\d+)/i.exec(m.sk):null;
  const d=Persecucion.desdeCriatura(c,{rol,vel:vel==null?undefined:vel,con:mod(2),pasiva:pp,sigilo:sk?(sk[1]==='+'?1:-1)*+sk[2]:mod(1),pos});
  d.init=null;   // la iniciativa de una persecución se tira aparte (la del combate no cuenta)
  return d;
}
/* ---------- tablas de complicaciones: las del usuario (Compendio → Tablas) o de sus módulos cuyo nombre habla de persecuciones ---------- */
function perCargaTablas(){
  const cand=[...TABLES,...MODTB].filter(t=>t&&/persecuci|chase/i.test(String(t.n||'')));
  const sig=cand.map(t=>`${t.id}|${t.n}|${t.rows}`).join(';');
  if(sig===perTbSig)return;
  perTbSig=sig;
  const lista=[];
  for(const tb of cand){
    const cols=Array.isArray(tb.cols)?tb.cols:[],col=cols.find(c=>/complicaci|complication/i.test(c.n))||cols[cols.length-1];
    if(!col||!tb.cells)continue;
    const t=Persecucion.tablaDeFilas((tb.cells[col.id]||[]).slice(0,tb.rows||undefined).map(x=>String(x==null?'':x)),{nombre:tb._mod?`${tb.n} (${tb._mod})`:String(tb.n)});
    if(t)lista.push(t);}
  Persecucion.setTablas(lista);
}
/* ---------- acciones: ensayo en copia, commit, registro del mapa, fin ---------- */
const junta=rs=>{const e=rs.find(r=>!r.ok);if(e)return e;return {ok:true,registro:rs.flatMap(r=>r.registro||[]),aviso:rs.map(r=>r.aviso).filter(a=>a&&a!=='sin cambios').join(' · ')||undefined};};
const RX_RONDA=/^Empieza la (?:ronda (\d+)|persecución)/;
// las líneas del núcleo pasan al registro del mapa (más nuevo arriba, como el del combate), con su cabecera «Ronda N» al empezar cada ronda
function perVuelca(d,lineas,ronda0){
  let r=ronda0;
  for(const t of lineas){
    const m=RX_RONDA.exec(t);
    if(m){r=m[1]?+m[1]:1;d.log.unshift({r:0,msg:'Ronda '+r,round:true});}
    d.log.unshift({r,msg:t,round:false});}
  d.log=d.log.slice(0,1000);
}
// al terminar: el resumen del mapa (el panel de fin y La Crónica lo leen)
function perFinal(d){
  const p=d.persecucion;
  if(!p||p.fase!=='terminada'||!p.resultado||d.summary)return;
  const nom=rol=>p.participantes.filter(x=>x.rol===rol).map(x=>x.nombre);
  d.summary={tipo:'persecucion',r:p.resultado.ronda,texto:p.resultado.texto,motivo:p.resultado.motivo,destino:p.resultado.destino,presas:nom('presa'),perseguidores:nom('perseguidor')};
}
function perAccion(etq,fn){
  const s=P();if(!s||esJug())return {ok:false};
  const copia=JSON.parse(JSON.stringify(s)),r0=fn(copia);
  if(!r0||!r0.ok){toast(cap((r0&&r0.error)||'No se ha podido hacer'));return r0||{ok:false};}
  const av0=r0.aviso&&r0.aviso!=='sin cambios'?r0.aviso:'';
  if(!(r0.registro||[]).length&&!av0&&JSON.stringify(copia)===JSON.stringify(s))return r0;   // sin cambios (ni líneas de registro ni estado distinto: pasar el turno de quien ya se movió no escribe nada, pero sí cambia el turno)
  const ronda0=s.ronda;let r=null;
  commit(()=>{r=fn(state.persecucion);perVuelca(state,r.registro||[],ronda0);perFinal(state);},etq);
  if(state.persecucion.fase==='terminada'&&state.summary&&!state.summary.cb)cbCronicaAlTerminar();
  const l=[...(r.registro||[]).slice(-2),r.aviso&&r.aviso!=='sin cambios'?r.aviso:''].filter(Boolean);
  if(l.length)toast(l.join(' · '),5500,true);
  return r;
}
/* tirada por la bandeja (con la bandeja apagada, al azar): promesa con {vals,base} o null si se cancela */
function tiraD(grupos,opc){
  if(dadosBandejaOn())return dadosBandeja({grupos,...opc});
  const vals=grupos.map(g=>Array.from({length:g.qty},()=>1+Math.floor(Math.random()*g.sides)));
  const v=vals[0],base=grupos.length===1&&grupos[0].sides===20&&v.length===2?(opc.elige==='min'?Math.min(...v):Math.max(...v)):vals.flat().reduce((a,b)=>a+b,0);
  return Promise.resolve({vals,base});
}
/* ---------- participantes ---------- */
function perAnade(ids,rol){
  const s=P();if(!s)return;
  const cs=ids.map(id=>state.creatures.find(c=>c.id===id)).filter(c=>c&&!part(s,c.id));
  if(!cs.length)return;
  const marcha=MARCHA.includes(s.fase);
  const r=perAccion(cs.length===1?`${cs[0].name} entra como ${rol}`:`${cs.length} criaturas entran como ${rol}`,t=>{
    const rs=[];
    for(const c of cs){
      const d=perDatos(c,rol);
      if(marcha&&rol==='presa'){const l=Persecucion.lider(t);d.pos=(l?l.pos:0)+DIST_ENTRADA;}
      rs.push(marcha&&rol==='perseguidor'?Persecucion.anadirPerseguidor(t,d):Persecucion.anadir(t,d));}
    return junta(rs);});
  if(r&&r.ok&&marcha)perTiraIni(cs.map(c=>c.id));
}
// los que salen de este mapa táctico (mtMover) dejan de ser participantes; d es el mapa de origen (en foco o dormido)
function perQuita(id,ids){
  const d=mtD(id);if(!d||!d.persecucion)return;
  for(const x of ids){const r0=d.persecucion.ronda,r=Persecucion.quitar(d.persecucion,x);if(r.ok){perVuelca(d,r.registro,r0);perFinal(d);}}
  if(d===state)queueMicrotask(()=>{if(state.persecucion&&state.persecucion.fase==='terminada'&&state.summary&&!state.summary.cb)cbCronicaAlTerminar();});
}
/* ---------- iniciativa y comienzo ---------- */
function perTiraIni(ids,{empezar=false}={}){
  const s=P();if(!s)return;
  const ps=ids.map(id=>part(s,id)).filter(Boolean);
  if(!ps.length){if(empezar)perIniciar();return;}
  const bonos=ps.map(p=>p.ib-2*p.agot);
  tiraIniciativas(ps.map(()=>false),{quien:'Persecución',nombres:ps.map(p=>p.nombre),bonos},vals=>{
    perAccion(empezar?'Empezar la persecución':'Iniciativa de la persecución',t=>{
      const rs=ps.map((p,i)=>Persecucion.ponerIniciativa(t,{id:p.id,total:vals[i]+bonos[i]}));
      if(empezar)rs.push(iniciarCon(t));
      return junta(rs);});});
}
// con tablas cargadas y ninguna elegida, empieza con la primera
function iniciarCon(t){
  const rs=[],l=Persecucion.tablas();
  if(!t.config.tabla&&l.length)rs.push(Persecucion.ajustar(t,{tabla:l[0].id}));
  rs.push(Persecucion.iniciar(t,{distancia:perDist}));
  return junta(rs);
}
const perIniciar=()=>perAccion('Empezar la persecución',iniciarCon);
function perEmpezar(){
  const s=P();if(!s)return;
  if(!s.participantes.some(p=>p.rol==='presa')||!s.participantes.some(p=>p.rol==='perseguidor')){toast('Hace falta al menos una presa y un perseguidor');return;}
  const falta=Persecucion.necesitaIniciativa(s).map(x=>x.para);
  if(falta.length)perTiraIni(falta,{empezar:true});else perIniciar();
}
/* ---------- turno ---------- */
function perMueve(t,p){
  const av=perAv===''?undefined:int(perAv,0,9999);
  return Persecucion.mover(t,{id:p.id,dashes:perDash,avance:av});
}
const int=(v,a,b)=>{v=Math.trunc(Number(v));return Number.isFinite(v)?Math.min(b,Math.max(a,v)):a;};
function perMover(){
  const s=P(),p=s&&s.fase==='turnos'?part(s,s.orden[s.turno]):null;if(!p)return;
  perAccion(`${p.nombre} se mueve`,t=>perMueve(t,part(t,p.id)));
}
function perTerminarTurno(){
  const s=P(),p=s&&s.fase==='turnos'?part(s,s.orden[s.turno]):null;if(!p)return;
  perAccion(`Termina el turno de ${p.nombre}`,t=>{
    const q=part(t,p.id),rs=[];
    if(!q.movido&&!q.fuera&&(perDash||perAv!=='')){const m=perMueve(t,q);if(!m.ok)return m;rs.push(m);if(t.fase!=='turnos')return junta(rs);}   // lo que dejó elegido (Dash, avance) se aplica antes de cerrar
    rs.push(Persecucion.terminarTurno(t));
    return junta(rs);});
}
function perSiguiente(){
  const s=P();if(!s||esJug())return;
  if(s.fase==='preparada')perEmpezar();
  else if(s.fase==='turnos'){if(s.pendientes.length)toast('Resuelve primero las tiradas pendientes');else perTerminarTurno();}
  else if(s.fase==='cuenta0')toast('Resuelve las tiradas pendientes de la cuenta 0');
  else if(s.fase==='alcanzada')toast('Una presa ha sido alcanzada: termina la persecución o sigue sin captura');
  else toast('La persecución ha terminado');
}
// «Terminar» de la barra: con una presa alcanzada, la captura (las criaturas vuelven al combate); si no, el máster da por terminada la persecución
function perTerminar(){
  const s=P();if(!s||esJug())return true;
  if(s.fase==='terminada'){toast('La persecución ya ha terminado');return true;}
  perAccion('Terminar la persecución',t=>Persecucion.terminar(t,t.fase==='alcanzada'?{motivo:'captura',destino:'combate'}:{motivo:'manual'}));
  return true;
}
/* ---------- tiradas pendientes ---------- */
const TIT={dash:'Salvación de Constitución',sigilo:'Sigilo (Destreza)',complicacion:'Complicación',efecto:'Tirada de la complicación'};
function bonoPend(pd,p,car){
  if(pd.motivo!=='efecto')return pd.bono;
  const c=state.creatures.find(x=>x.id===p.id),m=c&&cTpl(c),i=ABS.indexOf(car||pd.caracteristicas[0]);
  return (m&&Array.isArray(m.ab)&&i>=0?Persecucion.modDe(m.ab[i]):0)-2*p.agot;
}
function carPend(pd,p){   // la característica elegida (por defecto, la de mejor bono)
  const l=pd.caracteristicas;if(!l.length)return null;
  if(perElige[pd.id]&&l.includes(perElige[pd.id]))return perElige[pd.id];
  return l.map(c=>[c,bonoPend(pd,p,c)]).sort((a,b)=>b[1]-a[1])[0][0];
}
const etqPend=(pd,p)=>`${TIT[pd.motivo]||'Tirada'} de ${p.nombre}`;
function perResuelve(id,datos){return perAccion('Tirada de la persecución',t=>Persecucion.resolver(t,{id,...datos}));}
function perTiraUna(id,btn){
  const s=P(),pd=s&&s.pendientes.find(x=>x.id===id),p=pd&&part(s,pd.para);if(!pd||!p)return;
  if(pd.motivo==='complicacion'){tiraD([{qty:1,sides:pd.dado}],{quien:p.nombre,etq:`complicación (d${pd.dado})`,tipo:'otra',boton:btn}).then(R=>{if(R)perResuelve(id,{dado:R.base});});return;}
  const car=carPend(pd,p),bono=bonoPend(pd,p,car),v=pd.ventaja;
  tiraD([{qty:v?2:1,sides:20}],{elige:v==='ventaja'?'max':v==='desventaja'?'min':'',mod:bono,quien:p.nombre,etq:(TIT[pd.motivo]||'tirada').toLowerCase(),tipo:'d20',boton:btn}).then(R=>{if(R)perResuelve(id,{d20:R.base,mod:bono,eleccion:car});});
}
function perTodas(btn){
  const s=P(),L=s?s.pendientes.filter(pd=>part(s,pd.para)):[];if(!L.length)return;
  const bono=pd=>bonoPend(pd,part(s,pd.para),carPend(pd,part(s,pd.para)));
  const base=(pd,v)=>pd.ventaja==='desventaja'?Math.min(...v):Math.max(...v);
  tiraLote(L.map(pd=>({n:pd.motivo==='complicacion'?1:pd.ventaja?2:1,d:pd.motivo==='complicacion'?pd.dado:20})),
    {quien:'Persecución',etq:'tiradas de la persecución',boton:btn,
      lista:rep=>L.map((pd,i)=>{const n=part(s,pd.para).nombre;return pd.motivo==='complicacion'?{etq:`${n} · complicación`,val:rep[i][0],det:`d${pd.dado}`}:{etq:`${n} · ${(TIT[pd.motivo]||'tirada').toLowerCase()}`,val:base(pd,rep[i])+bono(pd),det:`d20 ${base(pd,rep[i])} ${sgn(bono(pd))}`};})},
    vals=>perAccion('Tiradas de la persecución',t=>{
      const rs=[];
      L.forEach((pd,i)=>{if(!t.pendientes.some(x=>x.id===pd.id))return;
        rs.push(pd.motivo==='complicacion'?Persecucion.resolver(t,{id:pd.id,dado:vals[i][0]}):Persecucion.resolver(t,{id:pd.id,d20:base(pd,vals[i]),mod:bono(pd),eleccion:carPend(pd,part(s,pd.para))}));});
      return junta(rs);}));
}
function perMano(id,modo){
  const s=P(),pd=s&&s.pendientes.find(x=>x.id===id);if(!pd)return;
  if(modo==='exito'||modo==='fracaso'){perResuelve(id,{exito:modo==='exito'});return;}
  const inp=document.querySelector(`[data-pm="${id}"]`),v=inp?inp.value.trim():'';
  if(v===''||!Number.isFinite(+v)){toast('Escribe el resultado de la tirada');return;}
  perResuelve(id,pd.motivo==='complicacion'?{dado:+v}:{total:+v});
}
/* ---------- fin, captura y nueva persecución ---------- */
function perSeguir(){   // la presa alcanzada no cuenta: se quita la captura (y la automática, para que no vuelva sola)
  perAccion('Seguir sin captura',t=>junta([Persecucion.ajustar(t,{capturaAuto:false}),...Persecucion.alcanzadas(t).map(id=>Persecucion.corregir(t,id,{alcanzada:false}))]));
}
function perNueva(){
  commit(()=>{
    const s=state.persecucion,ps=s.participantes.map(p=>({c:state.creatures.find(c=>c.id===p.id),rol:p.rol})).filter(x=>x.c);
    state.persecucion=Persecucion.vacia({modo:s.modo,config:s.config,entorno:s.entorno,participantes:ps.map(x=>perDatos(x.c,x.rol))});
    state.summary=null;state.log=[{r:0,msg:'Nueva persecución con los mismos participantes',round:false}];
  },'Nueva persecución con los mismos participantes');
  toast('Persecución nueva: tira la iniciativa y empieza',5000,true);
}
function perTraer(btn){
  const otros=state.mapasTacticos.filter(m=>m.id!==state.mapaFoco).map(m=>({m,cs:mtD(m.id).creatures||[]})).filter(x=>x.cs.length);
  if(!otros.length){toast('No hay criaturas en otros mapas tácticos');return;}
  const trae=(id,ids)=>{const r=mtMover(id,state.mapaFoco,ids);if(r.ok&&r.movidos.length)toast(`${plural(r.movidos.length,'criatura llega','criaturas llegan')} desde «${mtNombre(id)}»`,5000,true);};
  mtMenuAbre(btn,'Traer criaturas de…',otros.map(({m,cs})=>({t:`«${m.nombre}» · ${plural(cs.length,'criatura','criaturas')}`,
    fn:()=>mtMenuAbre(null,`Traer de «${m.nombre}»`,[{t:`Todas (${cs.length})`,fn:()=>trae(m.id,cs.map(c=>c.id))},...cs.slice(0,14).map(c=>({t:c.name,fn:()=>trae(m.id,[c.id])}))])})));
}
/* ---------- pintado ---------- */
function cuerpoPista(s){
  const ps=[...s.participantes].sort((a,b)=>(a.rol===b.rol?0:a.rol==='presa'?-1:1)||b.pos-a.pos);
  if(!ps.length)return '<p class="per-vacio">Todavía no hay participantes: añade presas y perseguidores en la página de la derecha.</p>';
  const lo=Math.min(...ps.map(p=>p.pos)),hi=Math.max(...ps.map(p=>p.pos)),span=Math.max(hi-lo,4),pad=Math.max(1,Math.ceil(span*.06)),tot=span+2*pad;
  const x=v=>Math.round((v-lo+pad)/tot*1000)/10;
  const paso=[1,2,5,10,20,50,100,200,500,1000].find(k=>span/k<=10)||1000,marcas=[];
  for(let v=Math.ceil(lo/paso)*paso;v<=hi;v+=paso)marcas.push(v);
  const turno=s.fase==='turnos'?s.orden[s.turno]:null,l=Persecucion.lider(s);
  const cerca=Persecucion.distancias(s).filter(d=>d.gap!=null).sort((a,b)=>a.gap-b.gap)[0],presa=cerca&&part(s,cerca.id);
  const brecha=l&&presa&&presa.pos>l.pos?`<div class="per-brecha" aria-hidden="true" style="left:${x(l.pos)}%;width:${x(presa.pos)-x(l.pos)}%"><span>${casM(cerca.gap)}</span></div>`:'';
  const desc=ps.map(p=>`${p.nombre} (${rolTxt(p.rol).toLowerCase()}) en la casilla ${p.pos}${p.fuera?', '+NOM_FUERA[p.fuera].toLowerCase():''}`).join('; ');
  return `<div class="per-pista" role="img" aria-label="${esc('Pista de la persecución, de menos a más adelantado: '+desc)}">
    <div class="per-eje per-eje-a" aria-hidden="true">${brecha}</div><ul class="per-carriles" aria-hidden="true">${ps.map(p=>`<li class="per-carril" data-rol="${p.rol}"${p.id===turno?' data-turno="1"':''}${p.fuera?' data-fuera="1"':''} style="--x:${x(p.pos)}%"><span class="per-nom">${esc(p.nombre)}</span><span class="per-via"><span class="per-ficha">${esc(ini(p.nombre))}</span><span class="per-cas">${p.pos}</span></span></li>`).join('')}</ul>
    <div class="per-eje per-eje-b" aria-hidden="true">${marcas.map(v=>`<span style="left:${x(v)}%">${v}</span>`).join('')}<em>casillas · 1 = 1,5 m</em></div></div>`;
}
function perEstado(s){
  const R=Persecucion.resumen(s),np=s.participantes.filter(p=>p.rol==='presa').length,ns=s.participantes.length-np;
  const dist=R.distancia!=null?` · la presa más cercana va a ${casM(R.distancia)} del líder`:'';
  if(s.fase==='preparada')return `Sin empezar · ${plural(np,'presa','presas')} y ${plural(ns,'perseguidor','perseguidores')}`;
  if(s.fase==='turnos')return `Ronda ${s.ronda} · turno de ${R.turno?R.turno.nombre:'nadie'}${dist}`;
  if(s.fase==='cuenta0')return `Ronda ${s.ronda} · cuenta 0: las presas intentan perderse de vista`;
  if(s.fase==='alcanzada')return `Ronda ${s.ronda} · alcanzada: ${R.alcanzadas.map(id=>part(s,id).nombre).join(', ')}`;
  return s.resultado?s.resultado.texto:'Terminada';
}
function turnoHTML(s){
  const p=part(s,s.orden[s.turno]);if(!p)return '<p class="per-vacio">Nadie tiene el turno.</p>';
  const gr=Persecucion.dashesGratis(p),rest=Persecucion.dashesRestantes(p),k=Math.min(perDash,4),extra=Math.max(0,p.dashes+k-gr)-Math.max(0,p.dashes-gr);
  const manual=s.modo==='manual',calc=Persecucion.avanceDe(p,k);
  return `<section class="per-turno" aria-label="Turno de ${esc(p.nombre)}">
    <h3><span class="per-rolmarca" data-rol="${p.rol}" aria-hidden="true"></span>Turno de ${esc(p.nombre)} <small>${rolTxt(p.rol)}</small></h3>
    <p class="per-datos">Velocidad ${casM(Persecucion.velCas(p))}${p.velFactor<1?` (×${p.velFactor})`:''} · Dash sin cansarse: ${rest} de ${gr}${p.agot?` · cansancio ${p.agot}`:''}${p.penMov?` · pierde ${cas(p.penMov)} por complicaciones`:''}</p>
    <div class="per-mov">
      <label class="f per-campo">Dash<select id="per-dash" data-fk="dash" data-pu="dash"${p.movido?' disabled':''}>${[0,1,2,3,4].map(i=>`<option value="${i}"${i===k?' selected':''}>${i?plural(i,'Dash','Dash'):'Sin Dash'} · ${cas(Persecucion.avanceDe(p,i))}</option>`).join('')}</select></label>
      <label class="f per-campo">Avance (casillas)<input id="per-av" data-fk="av" data-pu="av" type="number" min="0" max="9999" inputmode="numeric" value="${esc(perAv)}" placeholder="${manual?'obligatorio':calc}"${p.movido?' disabled':''}></label>
      <button type="button" class="btn" data-per="mover" data-fk="mover"${p.movido?' disabled':''}>${p.movido?'Ya se ha movido':'Moverse'}</button>
      <button type="button" class="btn primary" data-per="turno" data-fk="turno">Terminar turno ${ic('next')}</button>
    </div>
    ${extra>0&&!p.movido?`<p class="per-aviso" role="note">Con ${plural(k,'Dash','Dash')} pasa de los ${gr} sin cansarse: al terminar el turno hará ${plural(extra,'salvación','salvaciones')} de Constitución CD 10 (si falla, 1 nivel de cansancio).</p>`:''}
    ${manual?'<p class="per-nota">Modo a mano: indica cuántas casillas avanza con sus dados.</p>':''}</section>`;
}
function pendHTML(s){
  const L=s.pendientes.filter(pd=>part(s,pd.para));if(!L.length)return '';
  const cards=L.map(pd=>{
    const p=part(s,pd.para),car=carPend(pd,p),bono=bonoPend(pd,p,car),comp=pd.motivo==='complicacion';
    const dato=comp?`d${pd.dado}${pd.de&&part(s,pd.de)?` de ${esc(part(s,pd.de).nombre)}`:''}`:pd.motivo==='sigilo'?`debe superar ${pd.superar} · ${sgn(bono)}${pd.ventaja?` · con ${pd.ventaja}`:''}`:`CD ${pd.cd} · ${sgn(bono)}`;
    const elige=!comp&&pd.caracteristicas.length>1?`<label class="f per-campo">Elige<select data-pe="${pd.id}" data-fk="e-${pd.id}">${pd.caracteristicas.map(c=>`<option${c===car?' selected':''}>${c}</option>`).join('')}</select></label>`:'';
    const mano=comp||pd.tipo==='dado'
      ?`<label class="f per-campo">A mano (dado)<input type="number" min="1" max="${pd.dado||100}" data-pm="${pd.id}" data-fk="m-${pd.id}" inputmode="numeric"></label><button type="button" class="btn sm" data-per="mano" data-id="${pd.id}" data-fk="mm-${pd.id}">Aplicar</button>`
      :`<label class="f per-campo">A mano (total)<input type="number" data-pm="${pd.id}" data-fk="m-${pd.id}" inputmode="numeric"></label><button type="button" class="btn sm" data-per="mano" data-id="${pd.id}" data-fk="mm-${pd.id}">Aplicar</button><button type="button" class="btn sm" data-per="exito" data-id="${pd.id}" data-fk="ex-${pd.id}">Éxito</button><button type="button" class="btn sm" data-per="fracaso" data-id="${pd.id}" data-fk="fr-${pd.id}">Fracaso</button>`;
    return `<li class="per-carta"><p class="per-carta-t"><b>${esc(TIT[pd.motivo]||'Tirada')}</b> · ${esc(p.nombre)} <span class="per-dato">${dato}</span></p><p class="per-carta-x">${esc(pd.texto)}</p>
      <div class="per-acc">${elige}<button type="button" class="btn primary sm" data-per="tira" data-id="${pd.id}" data-fk="t-${pd.id}">${ic('d20')} Tirar en la bandeja</button>${mano}<button type="button" class="btn sm ghost" data-per="descarta" data-id="${pd.id}" data-fk="d-${pd.id}" data-confirm aria-label="Descartar la tirada de ${esc(p.nombre)}">Descartar</button></div></li>`;}).join('');
  return `<section class="per-pend" aria-label="Tiradas pendientes"><h3>Tiradas pendientes (${L.length})</h3>${L.length>1?`<button type="button" class="btn sm" data-per="todas" data-fk="todas">${ic('d20')} Tirar todas a la vez</button>`:''}<ul>${cards}</ul></section>`;
}
function preparadaHTML(s){
  const np=s.participantes.filter(p=>p.rol==='presa').length,ns=s.participantes.length-np,falta=Persecucion.necesitaIniciativa(s).length,ok=np&&ns;
  return `<section class="per-turno" aria-label="Preparar la persecución"><h3>Preparar la persecución</h3>
    <p class="hint">Añade presas y perseguidores desde la página de la derecha, fija la distancia, tira la iniciativa y empieza. ${ok?'':`Falta ${!np?'al menos una presa':'al menos un perseguidor'}.`}</p>
    <div class="per-mov"><label class="f per-campo">Distancia inicial (casillas)<input id="per-dist" data-fk="dist" data-pu="dist" type="number" min="1" max="200" inputmode="numeric" value="${perDist}"></label><span class="per-dato">= ${Persecucion.aMetros(perDist)} m</span>
      <button type="button" class="btn" data-per="tirarini" data-fk="tirarini"${falta?'':' disabled'}>${ic('d20')} Tirar iniciativa${falta?` (${falta})`:''}</button>
      <button type="button" class="btn primary" data-per="empezar" data-fk="empezar"${ok?'':' disabled'}>Empezar ${ic('next')}</button></div></section>`;
}
function alcanzadaHTML(s){
  const n=Persecucion.alcanzadas(s).map(id=>part(s,id).nombre).join(', '),l=Persecucion.lider(s);
  return `<section class="per-alcanzada" aria-label="Presa alcanzada"><h3>${esc(n)} ${Persecucion.alcanzadas(s).length>1?'han sido alcanzadas':'ha sido alcanzada'}</h3>
    <p>${l?`${esc(l.nombre)} la alcanza. `:''}La persecución espera al máster: ¿qué pasa ahora?</p>
    <div class="per-acc"><button type="button" class="btn primary" data-per="fincombate" data-fk="fincombate" title="Cierra la persecución: las criaturas siguen en este mapa y las pasas a un combate con «Mover a otro mapa…»">Terminar y pasar a combate</button><button type="button" class="btn" data-per="finnada" data-fk="finnada">Terminar sin combate</button><button type="button" class="btn ghost" data-per="seguir" data-fk="seguir" title="Quita la captura y sigue la persecución; no volverá a marcarla sola">Seguir (no cuenta)</button></div></section>`;
}
function terminadaHTML(s){
  const r=s.resultado,alc=r?r.alcanzadas.map(id=>part(s,id)).filter(Boolean).map(p=>p.nombre):[];
  return `<section class="per-fin" aria-label="Persecución terminada"><h3>Persecución terminada</h3><p>${esc(r?r.texto:'')}</p>
    ${alc.length?`<p class="per-dato">Alcanzadas: ${esc(alc.join(', '))}</p>`:''}${r&&r.destino==='combate'?'<p class="hint">Las criaturas siguen en este mapa: pásalas a un combate con «Mover a otro mapa…» en cada una.</p>':''}
    ${cbCronicaHTML(state.summary&&state.summary.cb)}
    <div class="per-acc"><button type="button" class="btn primary" data-per="nueva" data-fk="nueva" data-confirm>Nueva persecución con los mismos participantes</button></div></section>`;
}
function perCuerpo(s){
  const mando=s.fase==='terminada'?terminadaHTML(s):s.fase==='preparada'?preparadaHTML(s):
    (s.fase==='alcanzada'?alcanzadaHTML(s):'')+(s.fase==='turnos'&&!s.pendientes.length?turnoHTML(s):'')+pendHTML(s);
  return `<p class="per-estado">${esc(perEstado(s))}</p>${cuerpoPista(s)}${mando}`;
}
/* participantes y complicaciones (página derecha) */
const camp=(id,k,et,v,extra='')=>`<label class="f per-campo" for="per-f-${id}-${k}">${et}<input id="per-f-${id}-${k}" data-pf="${k}" data-id="${id}" data-fk="f-${id}-${k}" type="number" value="${v}" ${extra}></label>`;
function partHTML(s,p){
  const turno=s.fase==='turnos'&&s.orden[s.turno]===p.id,gr=Persecucion.dashesGratis(p),c=state.creatures.find(x=>x.id===p.id),sel=(k,o,v)=>o.map(([a,b])=>`<option value="${a}"${a===(v||'')?' selected':''}>${b}</option>`).join('');
  const datos=[`casilla ${p.pos}`,`velocidad ${cas(Persecucion.velCas(p))}`,`Dash ${p.dashes}/${gr}`,p.agot?`cansancio ${p.agot}`:'',p.init==null?'sin iniciativa':`iniciativa ${p.init}`].filter(Boolean).join(' · ');
  return `<article class="per-p" id="per-p-${p.id}" data-rol="${p.rol}"${turno?' aria-current="true" data-turno="1"':''}${p.fuera?' data-fuera="1"':''}>
    <header><span class="per-ficha" data-rol="${p.rol}" aria-hidden="true">${esc(ini(p.nombre))}</span><b>${esc(p.nombre)}</b><span class="per-etq">${rolTxt(p.rol)}</span>${turno?'<span class="per-etq per-etq-t">Su turno</span>':''}${p.alcanzada?'<span class="per-etq per-etq-a">Alcanzada</span>':''}${p.fuera?`<span class="per-etq per-etq-f">${NOM_FUERA[p.fuera]}</span>`:''}${c?'':'<span class="per-etq per-etq-f">Sin criatura</span>'}</header>
    <p class="per-datos">${datos}</p>
    <details data-pid="${p.id}"${perAbre.has(p.id)?' open':''}><summary data-fk="s-${p.id}">Ajustar</summary>
      <div class="per-ajustes">${camp(p.id,'init','Iniciativa',p.init==null?'':p.init)}${camp(p.id,'pos','Casilla',p.pos)}${camp(p.id,'dashes','Dash usados',p.dashes,'min="0"')}${camp(p.id,'agot','Cansancio',p.agot,'min="0" max="5"')}
        <label class="f per-campo" for="per-f-${p.id}-vel">Velocidad (m)<input id="per-f-${p.id}-vel" data-pf="vel" data-id="${p.id}" data-fk="f-${p.id}-vel" type="text" value="${p.vel}" title="Metros, o con unidad: 30 ft, 9 m"></label>
        ${camp(p.id,'con','Mod. CON',p.con)}${camp(p.id,'pasiva','Percepción pasiva',p.pasiva)}${camp(p.id,'sigilo','Sigilo',p.sigilo)}
        <label class="f per-campo" for="per-f-${p.id}-ext">Sigilo (máster)<select id="per-f-${p.id}-ext" data-pf="ext" data-id="${p.id}" data-fk="f-${p.id}-ext">${sel('ext',[['','Sin ventaja'],['ventaja','Ventaja'],['desventaja','Desventaja']],p.ext)}</select></label>
        <label class="f per-campo" for="per-f-${p.id}-fuera">Estado<select id="per-f-${p.id}-fuera" data-pf="fuera" data-id="${p.id}" data-fk="f-${p.id}-fuera">${sel('fuera',[['','En la persecución'],['capturado','Alcanzada'],['escapo','Escapó'],['abandono','Abandonó'],['agotado','Agotada']],p.fuera)}</select></label>
        <label class="per-chk"><input type="checkbox" data-pf="enVista" data-id="${p.id}" data-fk="f-${p.id}-vista"${p.enVista?' checked':''}> A la vista del líder</label></div>
      <div class="per-acc"><button type="button" class="btn sm" data-per="rol" data-id="${p.id}" data-fk="r-${p.id}">Pasa a ${p.rol==='presa'?'perseguidor':'presa'}</button>${p.init==null?`<button type="button" class="btn sm" data-per="tira1" data-id="${p.id}" data-fk="i-${p.id}">${ic('d20')} Iniciativa</button>`:''}${c?`<button type="button" class="btn sm" data-per="mapa" data-id="${p.id}" data-fk="mp-${p.id}">Mover a otro mapa…</button>`:''}<button type="button" class="btn sm danger" data-per="quita" data-id="${p.id}" data-fk="q-${p.id}" data-confirm aria-label="Quitar a ${esc(p.nombre)} de la persecución">Quitar</button></div>
    </details></article>`;
}
function ladoHTML(s){
  const lista=rol=>s.participantes.filter(p=>p.rol===rol).sort((a,b)=>(s.orden.indexOf(a.id)<0?99:s.orden.indexOf(a.id))-(s.orden.indexOf(b.id)<0?99:s.orden.indexOf(b.id)));
  const grupo=(rol,tit)=>{const l=lista(rol);return `<section class="per-grupo" aria-label="${tit}"><h3>${tit} (${l.length})</h3>${l.length?l.map(p=>partHTML(s,p)).join(''):`<p class="hint">Ninguna todavía.</p>`}</section>`;};
  const libres=state.creatures.filter(c=>!part(s,c.id));
  const asignar=libres.length&&s.fase!=='terminada'?`<section class="per-grupo" aria-label="Sin asignar"><h3>Sin asignar (${libres.length})</h3><ul class="per-libres">${libres.map(c=>`<li><span class="per-nom">${esc(c.name)}</span><button type="button" class="btn sm" data-per="asigna" data-rol="presa" data-id="${c.id}" data-fk="ap-${c.id}" aria-label="${esc(c.name)} como presa">Presa</button><button type="button" class="btn sm" data-per="asigna" data-rol="perseguidor" data-id="${c.id}" data-fk="as-${c.id}" aria-label="${esc(c.name)} como perseguidor">Perseguidor</button></li>`).join('')}</ul></section>`:'';
  const tb=Persecucion.tablas();
  const comp=`<section class="per-grupo" aria-label="Complicaciones"><h3>Complicaciones</h3>
    <label class="per-chk"><input type="checkbox" data-pc="complicaciones" data-fk="c-comp"${s.config.complicaciones?' checked':''}> Tirar una complicación al terminar cada turno</label>
    ${tb.length?`<label class="f per-campo">Tabla<select data-pc="tabla" data-fk="c-tabla"><option value="">${s.config.tabla?'Ninguna':'Ninguna (empieza con la primera)'}</option>${tb.map(t=>`<option value="${esc(t.id)}"${t.id===s.config.tabla?' selected':''}>${esc(t.nombre)} · d${t.dado}</option>`).join('')}</select></label>`
      :'<p class="hint">No hay ninguna tabla de complicaciones cargada: las de persecuciones no vienen con la app. Si tienes el manual, importa su tabla en Compendio → Tablas (o desde tu módulo) con «persecución» en el nombre y aparecerá aquí.</p>'}
    ${s.config.complicaciones&&!s.config.tabla&&!tb.length?'<p class="per-aviso" role="note">Sin tabla, la persecución sigue sin complicaciones.</p>':''}</section>`;
  const add=s.fase==='terminada'?'':`<div class="per-acc per-add"><button type="button" class="btn sm" data-act="partyadd" data-fk="a-grupo">${ic('shield')} Añadir el grupo</button><button type="button" class="btn sm" data-act="addquick" data-fk="a-cr">+ Criatura</button><button type="button" class="btn sm" data-per="traer" data-fk="a-traer" aria-haspopup="menu">Traer de otros mapas…</button></div>`;
  return `<h2>Participantes</h2>${add}${grupo('presa','Presas')}${grupo('perseguidor','Perseguidores')}${asignar}${comp}`;
}
function opcHTML(s){
  const c=s.config,e=s.entorno,so=(a,v)=>a.map(([k,t])=>`<option value="${k}"${k===v?' selected':''}>${t}</option>`).join('');
  return `<h2>Opciones de la persecución</h2><div class="opts">
    <label class="optsel">Avance de cada turno<select data-pc="modo" data-fk="o-modo">${so([['auto','La app lo calcula con la velocidad'],['manual','A mano: tú indicas el avance']],s.modo)}</select></label>
    <label class="optsel">Alcanzada a (casillas)<input type="number" min="0" max="99" data-pc="distCaptura" data-fk="o-cap" value="${c.distCaptura}" inputmode="numeric"></label>
    <label><input type="checkbox" data-pc="capturaAuto" data-fk="o-auto"${c.capturaAuto?' checked':''}> Marcar sola a la presa alcanzada</label>
    <label class="optsel">Escapa por distancia (casillas)<input type="number" min="1" max="9999" data-pc="distEscape" data-fk="o-esc" value="${c.distEscape==null?'':c.distEscape}" placeholder="sin límite" inputmode="numeric"></label>
    <label class="optsel">Escondites<select data-pc="escondites" data-fk="o-esco">${so([['muchos','Muchos'],['normal','Normales'],['pocos','Pocos']],e.escondites)}</select></label>
    <label class="optsel">Gente<select data-pc="gente" data-fk="o-gente">${so([['multitud','Multitud'],['normal','Normal'],['vacia','Vacío']],e.gente)}</select></label></div>
  <p class="hint">Al final de cada ronda (cuenta 0), cada presa que ha salido de la vista del líder tira Sigilo contra la Percepción pasiva más alta de los perseguidores; los escondites y la gente dan ventaja o desventaja. Alcanzar a una presa no termina la persecución: espera tu decisión.</p>`;
}
// escribe solo si cambió, y devuelve el foco al mismo mando si estaba dentro
function perPon(el,html){
  if(!el||el._h===html)return;
  const a=document.activeElement,fk=a&&el.contains(a)?a.dataset.fk:null;
  el.innerHTML=html;el._h=html;
  if(fk){const n=el.querySelector(`[data-fk="${CSS.escape(fk)}"]`);if(n)n.focus({preventScroll:true});}
}
function perPinta(){
  const W=$('main.wrap');if(!W)return;
  if(esPer())W.dataset.cbtipo='persecucion';else delete W.dataset.cbtipo;
  const A=$('#perpag'),B=$('#perlado'),C=$('#peropc'),s=esPer()&&!esJug()?P():null;
  for(const el of [A,B,C])if(el)el.hidden=!s;
  if(!s)return;
  perCargaTablas();
  const k=`${state.mapaFoco}|${s.fase}|${s.ronda}|${s.orden[s.turno]}`;
  if(k!==perClave){perClave=k;perDash=0;perAv='';}
  if(!A.querySelector('#percuerpo'))A.innerHTML='<p class="sr-only" id="perlive" role="status" aria-live="polite"></p><div id="percuerpo"></div>';
  perPon($('#percuerpo'),perCuerpo(s));
  perPon(B,ladoHTML(s));perPon(C,opcHTML(s));
  const an=`${s.fase}|${s.ronda}|${s.orden[s.turno]}|${s.pendientes.length}`;
  if(an!==perAnun){const prim=perAnun==='';perAnun=an;if(!prim)$('#perlive').textContent=perEstado(s)+(s.pendientes.length?`. ${plural(s.pendientes.length,'tirada pendiente','tiradas pendientes')}`:'');}
}
/* ---------- ganchos con el combate: cabecera de turnos, botones, tira de iniciativa ---------- */
let perFinTxt=null;
function perCabecera(){
  const e=$('#endbtn');if(!e)return;
  if(!perFinTxt)perFinTxt={t:e.title,a:e.getAttribute('aria-label')};
  const s=esPer()&&!esJug()?P():null;
  if(!s){if(e.title!==perFinTxt.t){e.title=perFinTxt.t;e.setAttribute('aria-label',perFinTxt.a);}$('#next').disabled=false;return;}
  const R=Persecucion.resumen(s),marcha=MARCHA.includes(s.fase),t=R.turno?part(s,R.turno.id):null;
  document.documentElement.toggleAttribute('data-mesa',marcha);
  const n=s.orden.filter(id=>{const p=part(s,id);return p&&!p.fuera;}),i=t?n.indexOf(t.id)+1:0;
  $('#nowlbl').textContent=t?`En turno · ${rolTxt(t.rol)}`:s.fase==='terminada'?'Persecución terminada':s.fase==='preparada'?'Persecución sin empezar':'Persecución en pausa';
  $('#who').textContent=t?t.nombre:s.fase==='preparada'?'Pulsa «Empezar»':'';
  let sig=null;if(t&&n.length>1)sig=part(s,n[i%n.length]);
  $('#nx').textContent=sig?`Siguiente: ${sig.nombre}`:'';
  $('#round').textContent=marcha||s.fase==='terminada'?s.ronda:'–';$('#turn').textContent=t?`${i}/${n.length}`:'–';$('#total').textContent='–';
  $('#cbronda').textContent=marcha?`Ronda ${s.ronda}${t?` · Turno ${i}/${n.length}`:''}`:'';
  $('#cbquien').textContent=t?t.nombre:s.fase==='terminada'?'Persecución terminada':s.fase==='alcanzada'?'Presa alcanzada':s.fase==='cuenta0'?'Cuenta 0':s.participantes.length?'Sin empezar':'Sin participantes';
  $('#cbquien').title=$('#cbquien').textContent;
  $('#cbsig').textContent=t?`${rolTxt(t.rol)}${sig?' · '+$('#nx').textContent:''}`:s.fase==='preparada'?'Pulsa «Empezar»':s.fase==='terminada'&&s.resultado?s.resultado.texto:'';
  $('#cbtot').textContent=R.distancia!=null&&marcha?`A ${cas(R.distancia)}`:'';
  const pend=s.pendientes.length,bloq=s.fase==='terminada'||s.fase==='alcanzada'||s.fase==='cuenta0'||(s.fase==='turnos'&&pend>0)||(s.fase==='preparada'&&(!s.participantes.length));
  $('#next').innerHTML=(s.fase==='preparada'?'Empezar ':'Terminar turno ')+ic('next');
  $('#next').disabled=bloq;$('#prev').disabled=true;
  const tt=s.fase==='alcanzada'?'Terminar la persecución (la presa es alcanzada)':'Terminar la persecución';
  e.title=tt;e.setAttribute('aria-label',tt);
}
// la tira de iniciativa de la persecución: sus participantes con criatura y sin salir, en orden de iniciativa
function perRail(){
  const s=P(),ids=new Set(state.creatures.map(c=>c.id));
  const order=s.orden.filter(id=>{const p=part(s,id);return p&&!p.fuera&&ids.has(id);});
  const turno=s.fase==='turnos'?s.orden[s.turno]:null,i=turno?order.indexOf(turno):-1;
  return {active:i>=0,order,turnIdx:Math.max(0,i),round:s.ronda,mapasTacticos:state.mapasTacticos,
    creatures:state.creatures.map(c=>{const p=part(s,c.id);return p?{...c,init:p.init}:c;})};
}
function perRailGo(id){
  const s=P();if(!s||!part(s,id))return false;
  if(cbOn&&cbPag!=='iniciativa')cbIr('iniciativa');
  const el=document.getElementById('per-p-'+id);
  if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash');}
  return true;
}
ganchos.pinta=perPinta;ganchos.cabecera=perCabecera;ganchos.rail=perRail;ganchos.siguiente=perSiguiente;ganchos.terminar=perTerminar;ganchos.railgo=perRailGo;ganchos.quita=perQuita;
/* ---------- eventos ---------- */
function perClic(b){
  const id=b.dataset.id;
  switch(b.dataset.per){
    case 'empezar':perEmpezar();break;
    case 'tirarini':{const s=P();perTiraIni(Persecucion.necesitaIniciativa(s).map(x=>x.para));break;}
    case 'tira1':perTiraIni([id]);break;
    case 'mover':perMover();break;
    case 'turno':perTerminarTurno();break;
    case 'tira':perTiraUna(id,b);break;
    case 'todas':perTodas(b);break;
    case 'mano':case 'exito':case 'fracaso':perMano(id,b.dataset.per);break;
    case 'descarta':perAccion('Descartar una tirada',t=>Persecucion.descartar(t,id));break;
    case 'fincombate':perAccion('Terminar la persecución',t=>Persecucion.terminar(t,{motivo:'captura',destino:'combate'}));break;
    case 'finnada':perAccion('Terminar la persecución',t=>Persecucion.terminar(t,{motivo:'captura',destino:'ninguno'}));break;
    case 'seguir':perSeguir();break;
    case 'nueva':perNueva();break;
    case 'asigna':perAnade([id],b.dataset.rol);break;
    case 'rol':{const s=P(),p=s&&part(s,id);if(p)perAccion(`${p.nombre} cambia de rol`,t=>Persecucion.cambiarRol(t,id,p.rol==='presa'?'perseguidor':'presa'));break;}
    case 'quita':perAccion('Quitar de la persecución',t=>Persecucion.quitar(t,id));break;
    case 'mapa':{const s=P(),p=s&&part(s,id),c=state.creatures.find(x=>x.id===id);if(c)mtMoverMenu(b,[id],`Mover «${p?p.nombre:c.name}» a…`);break;}
    case 'traer':perTraer(b);break;
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-per]');if(!b||esJug()||!esPer()||!P())return;
  if(!armed(b))return;
  perClic(b);
});
const valorCampo=el=>{
  if(el.type==='checkbox')return el.checked;
  const k=el.dataset.pf,v=el.value.trim();
  if(k==='vel'||k==='fuera'||k==='ext')return k==='vel'?v:v===''?null:v;
  return v===''?null:Number(v);
};
document.addEventListener('change',e=>{
  const t=e.target;if(!t.closest||esJug()||!esPer()||!P())return;
  const f=t.closest('[data-pf]');
  if(f){const id=f.dataset.id,k=f.dataset.pf,s=P(),p=part(s,id);if(p)perAccion('Corregir a mano',x=>Persecucion.corregir(x,id,{[k]:valorCampo(f)}));return;}
  const c=t.closest('[data-pc]');
  if(c){const k=c.dataset.pc;let v=c.type==='checkbox'?c.checked:c.value;
    if(k==='distCaptura')v=v===''?null:Number(v);
    else if(k==='distEscape')v=v===''?null:Number(v);
    else if(k==='tabla')v=v||null;
    perAccion('Ajustes de la persecución',x=>Persecucion.ajustar(x,{[k]:v}));return;}
  const pe=t.closest('[data-pe]');
  if(pe){perElige[pe.dataset.pe]=pe.value;perPinta();return;}
  const pu=t.closest('[data-pu]');
  if(pu){const k=pu.dataset.pu;if(k==='dash')perDash=int(pu.value,0,4);else if(k==='av')perAv=pu.value.trim();else if(k==='dist')perDist=int(pu.value,1,200);perPinta();}
});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.pu==='av')perAv=t.value.trim();else if(t.dataset&&t.dataset.pu==='dist'&&t.value!=='')perDist=int(t.value,1,200);});
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.matches&&d.matches('details[data-pid]')){if(d.open)perAbre.add(d.dataset.pid);else perAbre.delete(d.dataset.pid);}},true);
export {perDatos,perAccion,perAnade,perQuita,perSiguiente,perTerminar,perPinta,perCabecera,perRail,perCargaTablas};
