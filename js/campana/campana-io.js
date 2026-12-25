import './sesiones-y-reloj.js';
import {$,esc,uid} from '../nucleo/utilidades-iniciales.js';
import {MY,normItem} from '../compendio/bestiario-datos.js';
import {toast} from '../combate/combate.js';
import {campModId,modCounts,modTable,tableToMod} from '../compendio/modulos.js';
import {campMod,campModGuarda,campTablas} from '../compendio/modulo-campana.js';
import {saveTables,TABLES} from '../compendio/tablas.js';
import {hbOn,hbSet} from '../compendio/compendio.js';
import {mdbConImg} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {renderMods} from '../compendio/modulos-pantalla.js';
import {PARTY,PRESETS,saveParty,savePresets} from '../compendio/conjuros-datos.js';
import {myMod} from '../compendio/crear-contenido.js';
import {esJug} from '../nucleo/jugador.js';
import {PJC,pjCargado,pjLoad} from '../personajes/personajes-motor.js';
import {pjCls,pjProy} from '../personajes/personajes.js';
import {bkBajar} from '../cuenta/copias.js';
import {anLista,anPon,CP,cpFlush,cpToday} from './campana-datos.js';
import {_set_GRP,GRP,grpSave,grpSync,pjDeMiembro,renderParty} from './grupos-campana.js';
import {relLoad,relPon,sesAbre,sesCarga,sesGuarda,simCriatura,simLista} from './sesiones-y-reloj.js';
/* ---------- importar y exportar la campaña abierta (formato «hdm-campana») ----------
   La interfaz del módulo puro CampanaIO (campana-io-core.js): cinta Opciones → «Importar y exportar» y Mesa del máster → Módulos.
   La campaña es un módulo (modulo-campana.js): el archivo lleva sus notas y todo el contenido de ese módulo, y al importar entra en él. Se importa siempre sobre la campaña abierta y solo
   añade; antes de guardar nada se enseña qué entraría. Solo el máster. El formato está descrito en FORMATO-CAMPANA.md. */
let cioModId='';   // el id que tendrá el módulo de la campaña si nace con esta importación
let cioTxt='';   // el archivo ya leído y revisado, a la espera de «Importar»
const cioNombre=()=>Store.campaigns.activeName()||T('Sin campaña');
const cioTipos=()=>CampanaIO.CONTENIDO.map(c=>c[0]);
/* un módulo como {tipo:[…]}, con las imágenes (viven aparte) puestas en su sitio */
const cioDe=md=>md?Object.fromEntries(cioTipos().filter(k=>Array.isArray(md[k])).map(k=>[k,md[k].map(x=>mdbConImg(md,k,x))])):{};
/* lo del módulo de la campaña; sus tablas son las de Tablas marcadas con él */
const cioContenido=()=>{const c=cioDe(campMod());return {...c,tablas:[...(c.tablas||[]),...campTablas().map(tableToMod)]};};
const cioPropios=()=>({...cioDe(myMod(false)),criaturas:MY,tablas:TABLES.filter(t=>t.camp!==campModId()||!t.camp).map(tableToMod)});
/* Quien juega con una ficha completa tiene los datos en ella, no en su tarjeta: se exporta la tarjeta con lo que dice la ficha */
function cioTarjetas(){
  const conFicha=new Set(),m=GRP.flatMap(g=>g.miembros),l=PARTY.map(p=>{
    const x=m.find(y=>y.k==='jugador'&&y.ref===p.id),f=x&&pjDeMiembro(x,true);if(!f)return p;
    conFicha.add(f.id);return {...p,...cioDeFicha(f)};});
  return [...l,...PJC.filter(f=>f&&f.nombre&&!conFicha.has(f.id)&&!l.some(p=>p.n===f.nombre)).map(cioDeFicha)];
}
function cioDeFicha(f){const {id:_i,fid:_f,...p}=pjProy(f.id)||{};return {...p,n:f.nombre,cls:pjCls(f),esp:f.especie||'',tf:f.trasfondo||''};}
function cioExporta(){
  if(esJug())return;
  sesCarga();cpFlush();if(!pjCargado)pjLoad();grpSync();
  const im=$('#cio-img'),n=cioNombre();
  const d=CampanaIO.exportar({nombre:n,tipo:Store.campaigns.tipo(),items:CP,presets:PRESETS,party:cioTarjetas(),grupos:GRP,contenido:cioContenido(),propios:cioPropios(),reloj:relLoad(),anotaciones:anLista(),imagenes:!im||im.checked,creada:new Date().toISOString()});
  const slug=n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'campana';
  bkBajar(JSON.stringify(d,null,2),'campana-'+slug+'-'+cpToday()+'.json');toast(T('Campaña exportada'));
}
function cioHTML(){
  return '<p class="pcsub">'+esc(T('Elige un archivo .json de campaña o pega su texto. Primero verás qué entraría; no se guarda nada hasta que lo confirmes.'))+'</p>'
   +'<label class="f">'+esc(T('Archivo .json'))+'<input type="file" id="cio-file" accept=".json,application/json"></label>'
   +'<label class="f">'+esc(T('o pega aquí el texto'))+'<textarea id="cio-txt" rows="4" class="noi18n" spellcheck="false"></textarea></label>'
   +'<div class="inline"><button type="button" class="btn primary" data-act="ciorevisa">'+esc(T('Revisar'))+'</button><button type="button" class="btn ghost" data-act="sesclose">'+esc(T('Cancelar'))+'</button></div>'
   +'<div id="cio-res" role="status"></div>';
}
/* con texto (un archivo cargado desde Módulos) pasa directamente a la vista previa */
function cioAbre(txt){if(esJug())return;cioTxt='';sesAbre('Importar campaña',cioHTML());if(typeof txt==='string'){$('#cio-txt').value=txt;cioRevisa();}}
/* ¿es un archivo de campaña? El formato va al principio */
function cioEs(t){return /"formato"\s*:\s*"hdm-campana"/.test(String(t).slice(0,4000));}
const cioAvisos=l=>l.length?'<details><summary>'+esc(T('Avisos'))+' ('+l.length+')</summary>'+simLista(l,40)+'</details>':'';
const cioError=(l,av)=>'<p class="pcsub"><b>'+esc(T('No se puede importar:'))+'</b></p>'+simLista(l,12)+cioAvisos(av||[]);
function cioAnaliza(t){
  sesCarga();if(!pjCargado)pjLoad();grpSync();
  return CampanaIO.analizar(t,{items:CP,presets:PRESETS,party:PARTY,grupos:GRP,contenido:cioContenido(),modulo:campModId()||cioModId||(cioModId='camp-'+uid()),reloj:relLoad(),personajes:PJC.map(f=>f.nombre),uid,criatura:simCriatura,norm:normItem});
}
async function cioRevisa(){
  if(esJug())return;
  const res=$('#cio-res'),f=($('#cio-file')||{files:[]}).files[0];let t=(($('#cio-txt')||{}).value||'').trim();cioTxt='';
  if(f){
    if(f.size>60e6){res.innerHTML=cioError([T('El archivo pesa más de 60 MB')]);return;}
    try{t=await f.text();}catch{res.innerHTML=cioError([T('No se ha podido leer el archivo')]);return;}
  }
  if(!t){res.innerHTML=cioError([T('Elige un archivo o pega el texto')]);return;}
  const r=cioAnaliza(t);if(!r.ok){res.innerHTML=cioError(r.errores,r.avisos);return;}
  cioTxt=t;
  res.innerHTML='<p class="pcsub"><b>'+esc(T('Entraría en'))+' <span class="noi18n">«'+esc(cioNombre())+'»</span>'+(r.resumen.campana?' '+esc(T('desde'))+' <span class="noi18n">«'+esc(r.resumen.campana)+'»</span>':'')+':</b></p>'+simLista(CampanaIO.describir(r.resumen),20)+cioAvisos(r.avisos)
   +'<div class="inline"><button type="button" class="btn primary" data-act="cioimporta">'+esc(T('Importar'))+'</button></div>';
}
/* Se analiza otra vez al confirmar: entre la revisión y el botón la campaña ha podido cambiar (la cuenta sincroniza sola) */
function cioImporta(){
  if(esJug()||!cioTxt)return;
  const r=cioAnaliza(cioTxt),res=$('#cio-res');if(!r.ok){res.innerHTML=cioError(r.errores,r.avisos);return;}
  cioTxt='';
  const md=campMod(true,cioModId),{tablas,...resto}=r.contenido;
  for(const [k,l] of Object.entries(resto))if(l.length)md[k]=[...(md[k]||[]),...l];
  for(const x of resto.reglas||[])if(!hbOn(x.n))hbSet(x.n,true);
  if(tablas.length){for(const x of tablas){const tb=modTable(x,0,null);if(tb){tb.id=uid();tb.camp=md.id;TABLES.push(tb);}}saveTables();}
  campModGuarda();
  if(r.presets.length){PRESETS.push(...r.presets);savePresets();}
  if(r.party.length){PARTY.push(...r.party);saveParty();}
  _set_GRP(r.grupos);grpSave();
  if(r.reloj)relPon(r.reloj);   // antes que las notas: fija el calendario con que se leen sus fechas
  const cambian=new Map(r.notas.map(n=>[n.id,n]));
  sesGuarda([...CP.map(i=>cambian.get(i.id)||i),...r.items]);
  for(const [id,l] of Object.entries(r.anotaciones))for(const a of l)anPon(id,a);
  grpSync();try{renderParty();}catch{}try{renderMods();}catch{}
  $('#ses-body').innerHTML='<p class="pcsub"><b>'+esc(T('Campaña importada'))+'</b></p>'+simLista(CampanaIO.describir(r.resumen),20)+cioAvisos(r.avisos)
   +'<div class="inline"><a class="btn primary" href="#campana/sesion" data-act="sesclose">'+esc(T('Ver la campaña'))+'</a></div>';
}
/* El apartado «Importar y exportar» de la cinta Opciones (gcOpcRender) */
const cioOpcHTML=()=>'<p class="pcsub">'+esc(T('Un archivo .json con toda la campaña: sesiones, PNJ, lugares, misiones, tiendas, documentos, eventos, relaciones, encuentros, jugadores, grupos, reloj y todo lo que hayas creado para ella (criaturas, objetos, conjuros, reglas, tablas…).'))+'</p>'
  +'<h3>'+esc(T('Exportar'))+'</h3>'
  +'<label class="chk"><input type="checkbox" id="cio-img" checked> '+esc(T('Incluir imágenes y mapas (el archivo pesa bastante más)'))+'</label>'
  +'<p class="pcsub">'+esc(T('Lleva también lo que solo ve el máster: no se lo pases a los jugadores. Las fichas completas de los personajes no van dentro; se exportan desde cada hoja.'))+'</p>'
  +'<div class="cpopcbot"><button type="button" class="btn primary" data-act="cioexporta">'+esc(T('Exportar campaña'))+'</button></div>'
  +(window.__Tomo?'<h3>El tomo de la campaña</h3><p class="pcsub">La crónica, los mapas y los personajes en un PDF maquetado como libro. Solo lleva lo publicado.</p><div class="cpopcbot"><button type="button" class="btn" data-act="ciotomo">Crear el PDF…</button></div>':'')
  +'<h3>'+esc(T('Importar'))+'</h3>'
  +'<p class="pcsub">'+esc(T('Añade lo del archivo a la campaña abierta. Lo que ya existe con el mismo nombre se conserva. Si lo quieres aparte, crea antes una campaña nueva y ábrela.'))+'</p>'
  +'<div class="cpopcbot"><button type="button" class="btn" data-act="cioabre">'+esc(T('Importar campaña…'))+'</button></div>';
function cioAct(act){if(act==='ciotomo')window.__Tomo.abre();else if(act==='cioexporta')cioExporta();else if(act==='cioabre')cioAbre();else if(act==='ciorevisa')cioRevisa();else if(act==='cioimporta')cioImporta();}
/* La campaña abierta, como un módulo más, arriba del todo en Módulos */
function cioModuloHTML(){
  if(esJug()||!Store.campaigns.activeName())return '';
  sesCarga();const md=campMod(),nt=campTablas().length,c=[md&&modCounts(md),nt?nt+' '+T(nt===1?'tabla':'tablas'):''].filter(Boolean).join(' · '),n=CP.filter(i=>!String(i.id).startsWith('pub_')).length;
  return '<h3 class="mdh">'+esc(T('Módulo de esta campaña'))+'</h3><div class="mdcard on" id="md-esta"><div class="mdt noi18n">'+esc(cioNombre())+'</div>'
   +'<p>'+esc(T('La campaña es un módulo: aquí va lo que creas con ella abierta. Solo se usa en esta campaña y se exporta entero, con sus notas.'))+'</p>'
   +'<p class="mdc">'+esc((c||T('Sin contenido propio todavía'))+' · '+n+' '+T(n===1?'nota de campaña':'notas de campaña'))+'</p>'
   +'<div class="inline"><button type="button" class="btn sm primary" data-act="cioexporta">'+esc(T('Exportar'))+'</button><button type="button" class="btn sm" data-act="cioabre">'+esc(T('Importar…'))+'</button></div></div>';
}
export {cioEs,cioModuloHTML,cioTarjetas,cioExporta,cioHTML,cioAbre,cioAnaliza,cioRevisa,cioImporta,cioOpcHTML,cioAct};
