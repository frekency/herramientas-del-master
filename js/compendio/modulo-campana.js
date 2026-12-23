import './crear-contenido.js';
import {esc,uid} from '../nucleo/utilidades-iniciales.js';
import {campModId,mods,refreshMods,saveMods,tokExtraer,tokGuardar} from './modulos.js';
import {fold} from './conjuros-datos.js';
import {TABLES} from './tablas.js';
import {myMod} from './crear-contenido.js';
import {esJug} from '../nucleo/jugador.js';
import {pjCfgSet} from '../personajes/personajes.js';
/* ---------- el módulo de cada campaña ----------
   Una campaña es también un módulo: lo que el máster crea con ella abierta (criaturas, objetos, conjuros, reglas, tablas…) vive en un módulo propio {id, camp:true, n…}
   de mods().list, y la configuración de la campaña lo señala (camp-config-v1 → modulo). Así el enlace viaja con la campaña y vale en todos los dispositivos (los ids
   locales de campaña no). Solo se usa con su campaña abierta (campMan) y se exporta junto a sus notas en un solo archivo (campana-io.js, formato hdm-campana).
   Sus criaturas llevan «cid», fijo aunque cambie el nombre: su clave es 'mod:<id del módulo>:<cid>'. Las tablas propias siguen en Tablas, marcadas con camp:<id del módulo>.
   Son declaraciones de función a propósito: la cadena de importaciones es circular y se llaman ya durante la carga. */
function camp(){return Store.campaigns;}
/* ¿Se puede crear en el módulo de la campaña abierta? Solo el máster, con una campaña con nombre y sin cerrar */
function campPuede(){try{return !esJug()&&!!camp().activeName()&&!camp().cerrada();}catch{return false;}}
/* El módulo de la campaña abierta. Con crear, lo hace si falta (con el id ya enlazado, si lo hay: en este dispositivo aún puede no haber bajado) */
function campMod(crear=false,id=''){
  const k=campModId();let m=k?mods().list.find(x=>x.id===k):null;
  if(m||!crear)return m||undefined;
  const n=camp().activeName()||T('Mi campaña');
  m={id:k||id||'camp-'+uid(),camp:true,n,ab:campAb(n),autor:'',version:'1.0',lic:'',desc:'',on:true};mods().list.push(m);
  if(!k)pjCfgSet({modulo:m.id});
  return m;
}
function campAb(n){const p=String(n).split(/\s+/).filter(w=>w.length>3);return (p.length>1?p.map(w=>w[0]).join(''):String(n).slice(0,4)).toUpperCase().slice(0,5);}
function esCampMod(md){return !!md&&!!campModId()&&md.id===campModId();}
/* cuánto manda un módulo cuando dos traen el mismo nombre: la campaña abierta, lo mío, lo demás */
function modPesoMio(md){return esCampMod(md)?2:md.mine?1:0;}
function modsMios(){return [campMod(),myMod(false)].filter(Boolean);}
/* el módulo propio donde está de verdad ese elemento (el que se ve: primero el de la campaña) */
function modDe(ty,n){return modsMios().find(m=>(m[ty]||[]).some(y=>fold(y.n)===fold(n)));}
/* tras renombrar la campaña, su módulo se llama igual */
function campModNombre(){const m=campMod(),n=camp().activeName();if(m&&n&&m.n!==n){m.n=n;m.ab=campAb(n);saveMods();refreshMods();}}
/* al borrar una campaña su módulo no se pierde: pasa a ser uno normal */
function campModSuelta(id){const m=mods().list.find(x=>x.id===id&&x.camp);if(!m)return false;delete m.camp;saveMods();refreshMods();return true;}
function campModDe(cid){try{return JSON.parse(camp().readIn(cid,'camp-config-v1')||'{}').modulo||'';}catch{return '';}}
/* «Guardar en»: la campaña abierta (por defecto) o lo mío. Sin campaña no se pregunta */
function campDestHTML(id,mio){
  if(!campPuede())return '';
  return '<label class="f" style="margin-top:10px">'+esc(T('Guardar en'))+'<select id="'+id+'"><option value="camp">'+esc(T('Módulo de la campaña'))+' «'+esc(camp().activeName())+'»</option><option value="mio">'+esc(T(mio))+'</option></select></label>';
}
function campDest(id){const s=document.getElementById(id);return s?s.value==='camp':campPuede();}
/* ---- criaturas del módulo de la campaña ---- */
function crDeCamp(m){const md=m&&m.cid&&campMod();return !!md&&(md.criaturas||[]).some(x=>x.cid===m.cid);}
function crPropia(m){return !!m&&(!!m.id||(!esJug()&&crDeCamp(m)));}
function crCampClave(cid){return 'mod:'+campModId()+':'+cid;}
/* guarda la ficha (nueva o cambiada) y devuelve su clave */
function crCampGuarda(m){
  const md=campMod(true),l=md.criaturas=md.criaturas||[],x={...m,cid:m.cid||uid()};delete x.id;
  const i=l.findIndex(y=>y.cid===x.cid);if(i>=0)l[i]=x;else l.push(x);
  campModGuarda();return crCampClave(x.cid);
}
function crCampBorra(m){const md=campMod();if(!md)return;md.criaturas=(md.criaturas||[]).filter(x=>x.cid!==m.cid);campModGuarda();}
/* guarda los módulos con las imágenes aparte, como al importar uno */
function campModGuarda(){const md=campMod(),pend=md?tokExtraer([md]):[];mods();saveMods();refreshMods();if(pend.length)tokGuardar(pend);}
/* ---- tablas ---- */
function campMarca(tb){if(campPuede())tb.camp=campMod(true).id;else delete tb.camp;return tb;}
function campTablas(){const k=campModId();return k?TABLES.filter(t=>t.camp===k):[];}
export {campPuede,campMod,esCampMod,modPesoMio,modsMios,modDe,campModNombre,campModSuelta,campModDe,campDestHTML,campDest,crDeCamp,crPropia,crCampClave,crCampGuarda,crCampBorra,campModGuarda,campMarca,campTablas};
