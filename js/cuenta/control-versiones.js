import '../personajes/personajes-sync.js';
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {_set_PARTY,_set_PRESETS,PARTY,PRESETS,saveParty,savePresets} from '../compendio/conjuros-datos.js';
import {_set_GRP,grpSave} from '../campana/grupos-campana.js';
import {HBKEY} from '../compendio/compendio.js';
import {_set_cpDirty,anVacia,CP,CPKEY} from '../campana/campana-datos.js';
import {PJCFG} from '../personajes/personajes-motor.js';
import {campSoloLectura,canon,SB,SB_USER,SC,scEscribir,scLoad,scRun,scSave,scSnapshot} from './campanas-cuentas-y-sincronizacion.js';
/* ---------- control de versiones (escritorio): qué difiere de la cuenta y subir/descargar a la fuerza ---------- */
const scVcOn=()=>!!(SB&&SB_USER&&Store.campaigns.remote(Store.campaigns.active()));
function scVcHTML(){
  if(!scVcOn()||WEB_NUBE)return '';   // en la web manda la cuenta: no se enseña nada de sincronizar
  const pen=Sincro.pendientes(SC.l||Sincro.vacio());
  return '<div class="scrow"><b>'+esc(T('Control de cambios'))+'</b><span class="pcsub">'+esc(pen?pen+' '+T(pen===1?'cambio sin subir':'cambios sin subir'):T('Todo subido'))+'</span></div>'
   +'<div class="scrow"><button type="button" class="btn sm" data-act="scforzar" data-d="subir">'+esc(T('Subir todo lo de este dispositivo'))+'</button><button type="button" class="btn sm" data-act="scforzar" data-d="bajar">'+esc(T('Descargar todo lo de la cuenta'))+'</button></div>';
}
function scVcPinta(){const b=$('#camp-vc');if(b)b.innerHTML=scVcHTML();}
/* Compara este dispositivo con la cuenta (lectura completa) y, tras confirmar con las cifras delante, deja uno igual al otro. */
async function scForzar(dir){
  if(SC.busy||!SB||!SB_USER)return;const cid=Store.campaigns.remote(Store.campaigns.active());if(!cid)return;
  if(dir==='subir'&&campSoloLectura()){toast(T('La campaña está cerrada: solo puedes leerla'));return;}   // jugador en una campaña cerrada: la cuenta no le deja escribir
  if(typeof navigator!=='undefined'&&navigator.onLine===false){toast(T('Sin conexión'));return;}
  SC.busy=true;let ok=false;
  try{
    if(!SC.cargada)scLoad();
    const {data,error}=await SB.from('datos_campana').select('clave,valor,version,borrado').eq('campana_id',cid).not('clave','like','modc.%').limit(3000);if(error)throw error;
    const filas={},R={};for(const r of data){filas[r.clave]=r.version;if(!r.borrado)R[r.clave]=r.valor;}
    const snap=scSnapshot(),dist=[],soloL=[],soloN=[];
    for(const k of Object.keys(snap)){if(!(k in R))soloL.push(k);else if(canon(R[k])!==canon(snap[k]))dist.push(k);}
    for(const k of Object.keys(R))if(!(k in snap))soloN.push(k);
    if(!dist.length&&!soloL.length&&!soloN.length){toast(T('Este dispositivo y la cuenta ya coinciden'));SC.busy=false;return;}
    const pen=Sincro.pendientes(SC.l),sub=dir==='subir';
    const txt=(sub?T('SUBIR: la cuenta quedará igual que este dispositivo.'):T('DESCARGAR: este dispositivo quedará igual que la cuenta.'))+'\n\n'
      +'· '+(sub?soloL.length+' '+T('elementos nuevos se subirán'):soloN.length+' '+T('elementos nuevos se descargarán'))+'\n'
      +'· '+dist.length+' '+T('elementos distintos se sustituirán')+'\n'
      +'· '+(sub?soloN.length+' '+T('de la cuenta se borrarán'):soloL.length+' '+T('de este dispositivo desaparecerán'))+'\n\n'
      +(sub?T('Lo que haya ahora en la cuenta se sustituye.'):T('Lo de este dispositivo que no esté en la cuenta se perderá.')+(pen?'\n'+T('Atención: hay cambios sin subir que se perderían de aquí.'):''))+'\n\n'+T('¿Continuar?');
    if(!(await Dlg.si(txt,{peligro:true,aceptar:T(dir==='subir'?'Subir todo':'Descargar todo')}))){SC.busy=false;return;}
    if(sub){
      for(const k of [...soloL,...dist]){const w=await scEscribir(cid,{clave:k,valor:snap[k],borrado:false,base:filas[k]||0});if(!w.ok)throw new Error(T('Otro dispositivo cambió «')+k+T('»: vuelve a intentarlo'));}
      for(const k of soloN){const w=await scEscribir(cid,{clave:k,valor:null,borrado:true,base:filas[k]});if(!w.ok)throw new Error(T('Otro dispositivo cambió «')+k+T('»: vuelve a intentarlo'));}
    }else{
      SC.l=Sincro.vacio();
      CP.length=0;_set_cpDirty(false);try{Store.set(CPKEY,Notas.guardar(CP));}catch{}anVacia();
      _set_PRESETS(PRESETS.filter(p=>p&&p.ex));savePresets();_set_PARTY(PARTY.filter(p=>p&&p.ex));saveParty();
      _set_GRP([]);grpSave();try{Store.remove(PJCFG);Store.remove(HBKEY);}catch{}   // las fichas no: viven en la tabla personajes (vaciarlas aquí las borraría de la cuenta)
    }
    if(sub)SC.l=Sincro.vacio();
    SC.since=null;scSave();ok=true;
  }catch(err){toast(T('No se ha podido completar')+': '+(err&&err.message||err),7000);}
  finally{SC.busy=false;}
  if(ok){await scRun(true);recarga();}
}
export {scVcOn,scVcHTML,scVcPinta,scForzar};
