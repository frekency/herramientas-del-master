import './marcas.js';   // cadena de evaluación (js/main.js): va tras marcas (y esta tras datos-personales)
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {importModule,MOD_TYPES,mods,modSlug,offFold,OFFICIAL_BYO,saveMods} from '../compendio/modulos.js';
import {fold} from '../compendio/conjuros-datos.js';
import {buildExport} from '../compendio/modulos-pantalla.js';
import {_set_CAT,acMsg,acOpen,CAT,LICS,SB,SB_NAME,SB_USER} from './campanas-cuentas-y-sincronizacion.js';
/* ---------- catálogo de la comunidad ---------- */
async function loadCatalog(){
  if(!SB)return;
  const {data,error}=await SB.from('modulos_publicos').select('id,slug,nombre,abrev,autor,autor_id,version,licencia,descripcion,resumen,descargas,actualizado').order('descargas',{ascending:false}).limit(200);
  _set_CAT(error?{error:error.message}:data);renderCatalog();
}
function renderCatalog(){
  const msg=$('#cat-msg'),grid=$('#cat-grid');if(!msg)return;
  $('#cat-tools').hidden=!SB||!Array.isArray(CAT)||!CAT.length;
  if(!SB){msg.textContent='El catálogo y las cuentas funcionan en la versión web de la herramienta.';grid.innerHTML='';return;}
  if(!CAT){msg.textContent='Cargando el catálogo…';grid.innerHTML='';return;}
  if(CAT.error){msg.textContent='No se ha podido cargar el catálogo ('+CAT.error+').';grid.innerHTML='';return;}
  const q=fold($('#cat-q').value),list=CAT.filter(c=>!q||fold(`${c.nombre} ${c.autor} ${c.descripcion}`).includes(q));
  msg.textContent=CAT.length?(list.length?'':'Nada coincide con la búsqueda.'):'Aún no hay módulos publicados. Crea uno con tu contenido y publícalo.';
  grid.innerHTML=list.map(c=>{
    const mine=SB_USER&&c.autor_id===SB_USER.id,have=mods().list.find(m=>m.pub===c.id);
    const cnt=Object.entries(c.resumen||{}).filter(([,n])=>n).map(([k,n])=>`${n} ${n===1?(MOD_TYPES.find(x=>x[0]===k)||[k,k])[1]:k}`).join(' · ');
    const add=have?(have.pubVer!==c.version?`<button type="button" class="btn sm primary" data-act="catadd" data-id="${c.id}">Actualizar a v${esc(c.version)}</button>`:'<span class="mdst">✓ En tus módulos</span>')
      :`<button type="button" class="btn sm primary" data-act="catadd" data-id="${c.id}">Añadir a mis módulos</button>`;
    return `<div class="mdcard"><div class="mdt">${esc(c.nombre)} <span class="tag">${esc(c.abrev)}</span></div>
      <p class="mdc">${esc([c.autor&&'por '+c.autor,'v'+c.version,c.licencia,`${c.descargas} descarga${c.descargas===1?'':'s'}`].filter(Boolean).join(' · '))}</p>
      ${c.descripcion?`<p>${esc(c.descripcion)}</p>`:''}${cnt?`<p class="mdc">${esc(cnt)}</p>`:''}
      <div class="inline">${add}${mine?`<button type="button" class="btn sm danger" data-act="catdel" data-id="${c.id}" data-confirm>Retirar del catálogo</button>`:SB_USER?`<button type="button" class="btn sm ghost" data-act="catreport" data-id="${c.id}">Denunciar</button>`:''}</div></div>`;
  }).join('');
}
$('#cat-q').addEventListener('input',renderCatalog);
async function publishModule(out){
  if(!SB_USER){acOpen('in');acMsg('Entra en tu cuenta para publicar en el catálogo',true);return;}
  if(OFFICIAL_BYO.some(o=>offFold(out.modulo).includes(o.k))){toast('Los manuales oficiales no se pueden publicar');return;}
  if(!LICS.includes(out.licencia)){toast('Indica una licencia para publicarlo');return;}
  const resumen=Object.fromEntries(MOD_TYPES.map(([k])=>[k,(out[k]||[]).length]).filter(([,n])=>n));
  const row={autor_id:SB_USER.id,slug:modSlug(out.modulo).slice(3),nombre:out.modulo,abrev:String(out.abrev||'').slice(0,6),autor:out.autor||SB_NAME,version:out.version||'1.0',
    licencia:out.licencia,descripcion:String(out.descripcion||'').slice(0,500),resumen,contenido:out};
  const {error}=await SB.from('modulos_publicos').upsert(row,{onConflict:'autor_id,slug'});
  if(error){toast('No se ha podido publicar: '+error.message);return;}
  toast(`«${out.modulo}» publicado en el catálogo`);loadCatalog();
}
async function catAct(act,b){
  if(!SB)return;const id=b.dataset.id;
  switch(act){
    case 'catadd':{b.disabled=true;const {data,error}=await SB.from('modulos_publicos').select('contenido,version').eq('id',id).single();
      if(error){toast('No se ha podido descargar: '+error.message);b.disabled=false;return;}
      const isNew=!mods().list.some(m=>m.pub===id),add=importModule(JSON.stringify(data.contenido),'');
      add[0].pub=id;add[0].pubVer=data.version;saveMods();if(isNew)SB.rpc('sumar_descarga',{mid:id}).then(()=>loadCatalog());else renderCatalog();break;}
    case 'catdel':{const {error}=await SB.from('modulos_publicos').delete().eq('id',id);toast(error?'No se ha podido retirar: '+error.message:'Módulo retirado del catálogo');loadCatalog();break;}
    case 'catreport':{const motivo=await Dlg.texto(T('¿Por qué lo denuncias? (por ejemplo: «copia texto del Manual del Jugador»)'),{aceptar:T('Denunciar')});if(!motivo||motivo.trim().length<3)return;
      const {error}=await SB.from('denuncias').insert({modulo_id:id,user_id:SB_USER.id,motivo:motivo.trim().slice(0,500)});
      toast(error?(/duplicate/i.test(error.message)?'Ya lo habías denunciado':'No se ha podido enviar: '+error.message):'Denuncia enviada. Gracias');break;}
    case 'catpub':{const out=buildExport();if(out)publishModule(out);break;}
    case 'catpubmd':{const md=mods().list.find(m=>m.id===id);if(!md)return;
      if(!LICS.includes(md.lic)){toast('Este módulo no indica una licencia válida. Créalo desde «Crear un módulo con tu contenido» y publícalo desde allí');return;}
      if(!(await Dlg.si(T('¿Confirmas que este módulo es contenido tuyo o con licencia abierta?')+`\n\n${md.n}`,{aceptar:T('Sí, publicar')})))return;
      const out={modulo:md.n,abrev:md.ab,autor:md.autor||SB_NAME,version:md.version||'1.0',licencia:md.lic,descripcion:md.desc||''};
      for(const[k] of MOD_TYPES)if((md[k]||[]).length)out[k]=md[k];
      publishModule(out);break;}
  }
}
export {loadCatalog,renderCatalog,publishModule,catAct};
