import '../cronica/cronica.js';   // cadena de evaluación (js/main.js): va tras cronica y antes de arranque
import {esc} from '../nucleo/utilidades-iniciales.js';
import {save,state} from './estado-combate.js';
import {commit,esAliada,muerta,toast} from './combate.js';
import {render} from './combate-render.js';
import {mtNombre} from './mapas-tacticos.js';
import {_set_cpDirty,_set_cpPlanP,_set_cpTab,CP,cpEscAb,cpEscIdNuevo,cpEscIds,cpEscKey,cpFlush,cpToday} from '../campana/campana-datos.js';
import {sesCarga,sesGuarda} from '../campana/sesiones-y-reloj.js';
import {esJug} from '../nucleo/jugador.js';
/* ---------- El combate terminado pasa a La Crónica (solo para el máster) ----------
   Al terminar un combate se guarda una ESCENA de tipo combate en la sesión en curso (si no la hay, en una sesión «Combates del <fecha>» que se crea sola,
   ya jugada y sin publicar). La escena lleva su resumen (cbr) y el registro comprimido del combate (reg, de js/combate/registro-combate-core.js); el registro
   original sigue en la página «Registro» del libro. Es solo del máster: la marca cb la deja fuera de lo que se publica (scPub) y no tiene casilla de «mostrar».
   El mismo combate (mapa táctico + fecha + huella de su principio) no se duplica: se actualiza. Su id (state.summary.cb.id) viaja en el resumen del combate.
   Una PERSECUCIÓN terminada (mapa de tipo 'persecucion') se guarda igual, con el mismo criterio de «Combates del <fecha>»: su resumen sale de RegistroCombate.resumenPersecucion
   y su registro es el del mapa (la interfaz de la persecución lo copia línea a línea al registro del mapa). */
const GENERICO=/^(combate|persecuci[oó]n)(\s+\d+)?$/i;
const MAX_REG=40000;
const fechaLarga=f=>/^\d{4}-\d{2}-\d{2}$/.test(f)?f.slice(8)+'/'+f.slice(5,7)+'/'+f.slice(0,4):f;
const estadoDe=c=>c.hp>0?'en pie':muerta(c)?'muerto':esAliada(c)?((c.ds||0)>=3?'estable':'inconsciente'):'caído';
/* ¿el combate en foco ha llegado a empezar? (Ronda 1 está en su registro) */
const empezado=()=>state.log.some(l=>l.round);
const NOM_FUERA={capturado:'alcanzada',escapo:'escapó',agotado:'agotada',abandono:'abandonó'};
/* el resumen de la persecución en foco: sus presas y perseguidores con en qué quedaron */
function datosPer(fecha,mapa){
  const s=state.persecucion||{participantes:[],ronda:1,resultado:null};
  const de=rol=>s.participantes.filter(p=>p.rol===rol).map(p=>({n:p.nombre,estado:p.fuera?NOM_FUERA[p.fuera]||p.fuera:'sigue'}));
  let reg=RegistroCombate.texto(RegistroCombate.comprimir(state.log));
  if(reg.length>MAX_REG)reg='… (se omiten las primeras líneas)\n'+reg.slice(reg.length-MAX_REG+40);
  return {id:state.mapaFoco+'|'+fecha+'|'+RegistroCombate.huella(state.log),fecha,mapa,reg,
    cbr:RegistroCombate.resumenPersecucion({nombre:mapa,fecha:fechaLarga(fecha),rondas:s.resultado?s.resultado.ronda:s.ronda,resultado:s.resultado?s.resultado.texto:'',presas:de('presa'),perseguidores:de('perseguidor')})};
}
function datos(){
  const fecha=cpToday(),mapa=mtNombre(state.mapaFoco)||'';
  {const mt=state.mapasTacticos.find(x=>x.id===state.mapaFoco);if(mt&&mt.tipo==='persecucion')return datosPer(fecha,mapa);}
  // las que huyeron del combate (state.huidas) salen en su bando como «huyó»: ni caídas ni en pie
  const huidas=Array.isArray(state.huidas)?state.huidas:[];
  const noFue=new Set(state.summary&&state.summary.fuera||[]);   // estaban en el mapa, pero no en este combate
  const bandos=state.factions.map(f=>({nombre:f.name,criaturas:[...state.creatures.filter(c=>c.factionId===f.id&&!c.fuera&&!noFue.has(c.id)).map(c=>({n:c.name,hp:c.hp,max:c.maxHp,estado:estadoDe(c)})),
    ...huidas.filter(c=>c.factionId===f.id).map(c=>({n:c.name,hp:c.hp,max:c.maxHp,estado:'huyó'}))]})).filter(b=>b.criaturas.length);
  let reg=RegistroCombate.texto(RegistroCombate.comprimir(state.log));
  if(reg.length>MAX_REG)reg='… (se omiten las primeras líneas)\n'+reg.slice(reg.length-MAX_REG+40);
  return {id:state.mapaFoco+'|'+fecha+'|'+RegistroCombate.huella(state.log),fecha,mapa,reg,
    cbr:RegistroCombate.resumen({nombre:mapa,fecha:fechaLarga(fecha),rondas:state.round,turnos:state.total,bandos})};
}
const buscaEscena=(items,id)=>{for(let i=0;i<items.length;i++){const s=items[i];if(s.tipo!=='sesion')continue;const j=(s.campos.escenas||[]).findIndex(e=>e.cb===id);if(j>=0)return {s,i,j};}return null;};
const conEscenas=(s,escenas)=>Notas.norm({...s,campos:{...s.campos,escenas},editado:Date.now()});
/* guarda (o actualiza) el combate en foco en La Crónica. Devuelve {id, ses, i} (la sesión y el número de su escena) o null si no hay nada que guardar */
function cbCronicaGuarda(){
  if(esJug()||!empezado())return null;
  sesCarga();
  const d=datos();let items=[...CP];
  const ya=buscaEscena(items,d.id);
  if(ya){
    const es=ya.s.campos.escenas.map((e,k)=>k===ya.j?{...e,cbr:d.cbr,reg:d.reg,ok:true}:e);
    items[ya.i]=conEscenas(ya.s,es);sesGuarda(items);return {id:d.id,ses:ya.s.id,i:ya.j};
  }
  let dest=Notas.activa(items),k=items.findIndex(x=>dest&&x.id===dest.id);
  if(!dest){
    k=items.findIndex(x=>x.tipo==='sesion'&&x.campos.auto==='combates'&&x.campos.fecha===d.fecha);
    if(k<0){items.push(Notas.norm({tipo:'sesion',nombre:'Combates del '+fechaLarga(d.fecha),campos:{fecha:d.fecha,estado:'jugada',auto:'combates'}}));k=items.length-1;}
    dest=items[k];
  }
  const previas=(dest.campos.escenas||[]).filter(e=>e.cb).length;
  const per=state.mapasTacticos.some(x=>x.id===state.mapaFoco&&x.tipo==='persecucion'),que=per?'Persecución':'Combate';
  const titulo=GENERICO.test(d.mapa.trim())||!d.mapa.trim()?que+' '+(previas+1)+' de «'+(dest.nombre||'la sesión')+'»':que+': '+d.mapa.trim();
  const es=[...(dest.campos.escenas||[]),{id:cpEscIdNuevo(dest.campos.escenas),t:titulo,ok:true,tipo:'combate',d:'',r:'',l:'',enc:[],lugar:'',pnj:'',pub:false,cb:d.id,cbr:d.cbr,reg:d.reg}];
  items[k]=conEscenas(dest,es);sesGuarda(items);
  return {id:d.id,ses:dest.id,i:items[k].campos.escenas.findIndex(e=>e.cb===d.id)};
}
/* quita la escena de ese combate; si la sesión la creó la app solo para guardar combates y se queda vacía, también se va */
function cbCronicaQuitaEscena(id){
  sesCarga();const items=[...CP],ya=buscaEscena(items,id);if(!ya)return false;
  const es=ya.s.campos.escenas.filter((e,k)=>k!==ya.j);
  if(!es.length&&ya.s.campos.auto==='combates'&&!String(ya.s.campos.publico||'').trim()&&!String(ya.s.campos.resumen||'').trim())items.splice(ya.i,1);
  else items[ya.i]=conEscenas(ya.s,es);
  sesGuarda(items);return true;
}
const cbMarca=r=>{if(state.summary&&r)state.summary.cb={id:r.id,ses:r.ses,quitada:false};save();render();};
/* al terminar el combate (tras el commit de «Terminar»): lo guarda y lo apunta en el resumen para el panel de fin */
function cbCronicaAlTerminar(){
  let r=null;try{r=cbCronicaGuarda();}catch(e){console.warn('combate → Crónica',e);}
  cbMarca(r);
}
/* antes de «Nuevo encuentro» o «Vaciar»: si el combate llegó a empezar y no se guardó al terminar (no pulsaron «Terminar»), se guarda ahora */
function cbCronicaAntesDeLimpiar(){
  const cb=state.summary&&state.summary.cb;if(cb||!empezado())return;
  try{cbCronicaGuarda();}catch(e){console.warn('combate → Crónica',e);}
}
/* «No guardar»: quita la entrada (un paso de Deshacer: al deshacerlo vuelve a guardarse) */
function cbCronicaQuitar(){
  const cb=state.summary&&state.summary.cb;if(!cb||cb.quitada)return;
  commit(()=>{state.summary.cb={...cb,quitada:true};},'Quitar el combate de La Crónica');
  cbCronicaQuitaEscena(cb.id);
  toast('Combate quitado de La Crónica',6000,true);
}
function cbCronicaGuardar(){
  const cb=state.summary&&state.summary.cb;if(!cb||!cb.quitada)return;
  commit(()=>{state.summary.cb={...cb,quitada:false};},'Guardar el combate en La Crónica');
  let r=null;try{r=cbCronicaGuarda();}catch(e){console.warn('combate → Crónica',e);}
  if(r){state.summary.cb={id:r.id,ses:r.ses,quitada:false};save();render();toast('Combate guardado en La Crónica',4000,true);}
}
/* abre la sesión con la escena del combate desplegada */
function cbCronicaVer(){
  const cb=state.summary&&state.summary.cb;if(!cb||cb.quitada)return;
  sesCarga();const ya=buscaEscena(CP,cb.id);if(!ya)return;
  if(cpEscIds(ya.s)){_set_cpDirty(true);cpFlush();}cpEscAb.add(cpEscKey(ya.s,ya.s.campos.escenas[ya.j]));_set_cpTab('plan');_set_cpPlanP('escenas');location.hash='#campana/sesion/'+ya.s.id;   // la escena abierta va por su id (una escena antigua sin id lo recibe aquí y se guarda); se abre en el panel Escenas
}
/* tras «Deshacer»: lo que hizo el paso deshecho con la entrada. antes = state.summary.cb de antes de deshacer. Si el combate ya no está terminado, se quita su
   entrada (deshacer «Terminar»); si vuelve un resumen guardado y su entrada no existe (deshacer «No guardar»), se vuelve a crear */
function cbCronicaTrasDeshacer(antes){
  try{
    const ahora=state.summary&&state.summary.cb;
    if(antes&&!antes.quitada&&(!ahora||ahora.id!==antes.id||ahora.quitada))cbCronicaQuitaEscena(antes.id);
    if(ahora&&!ahora.quitada){sesCarga();if(!buscaEscena(CP,ahora.id)){const r=cbCronicaGuarda();if(r&&state.summary&&state.summary.cb){state.summary.cb={id:r.id,ses:r.ses,quitada:false};save();render();}}}
  }catch(e){console.warn('combate → Crónica',e);}
}
/* el bloque del panel de fin de combate (#endsum) */
function cbCronicaHTML(cb){
  if(!cb)return '';
  return cb.quitada
    ?`<div class="ln cbcron"><span>${esc(T('No se ha guardado en La Crónica.'))}</span> <button type="button" class="btn sm" data-act="cbcronguarda">${esc(T('Guardar'))}</button></div>`
    :`<div class="ln cbcron"><span>${esc(T('Guardado en La Crónica'))} <small>(${esc(T('solo para ti'))})</small></span> <a class="btn sm" href="#campana/sesion/${esc(cb.ses||'')}" data-act="cbcronver">${esc(T('Ver la entrada'))}</a> <button type="button" class="btn sm ghost" data-act="cbcronquita">${esc(T('No guardar'))}</button></div>`;
}
export {cbCronicaGuarda,cbCronicaQuitaEscena,cbCronicaAlTerminar,cbCronicaAntesDeLimpiar,cbCronicaQuitar,cbCronicaGuardar,cbCronicaVer,cbCronicaTrasDeshacer,cbCronicaHTML};
