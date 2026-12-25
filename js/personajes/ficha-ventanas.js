import './ficha-inventario.js';
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {compFind,objPeso} from '../compendio/bestiario.js';
import {syncModalOpen} from '../compendio/compendio-dar.js';
import {fold,SPELL_LIST,SPELLS} from '../compendio/conjuros-datos.js';
import {compList} from '../compendio/compendio.js';
import {_set_pjLvl,_set_pjModo,_set_PJROL,ABN,CLSN,pjDatosClase,PJERR,pjLvl,pjModo,pjMuerteAyuda,pjRasgosNivel,PJROL,pjSel} from './personajes-motor.js';
import {pjInvCont} from '../diario/diario-datos.js';
import {pjCfgSet,pjCommit,pjCriterio,pjCtx,pjGet,pjPoliticas,pjRender,pjSgn} from './personajes.js';
import {PJW,PJW_HERR_CAT,PJW_IDI_RAROS,PJW_IDI_STD} from './creador-personaje.js';
import {pjwCambio} from './creador-metodo.js';
import {PJ_LISTA,pjEspecieDe,pjFormasHTML,pjMaesCupo,pjMaesResumen,pjRetFile,pjTabs} from './ficha-completa.js';
import {pjContDe,pjInvOrdSet} from './ficha-inventario.js';
import {pjAlmacenHTML,pjElixirHTML,pjInfusHTML,rasgosDe} from './ficha-clase.js';
import {grVista,grVistaAbre,grVistaCierra,grVistaPuede,grvPinta} from './grimorio-ficha.js';
/* ---- ventanas: subir de nivel, exportar, importar ---- */
function pjModal(titulo,html){_set_pjModo(html?pjModo:'');$('#pjm-h').textContent=titulo;$('#pjm-body').className='mbody pjm';$('#pjm-body').innerHTML=html;$('#pjmodal').hidden=false;syncModalOpen();}
function pjCerrar(){$('#pjmodal').hidden=true;if(!(grVista&&grVista.modo==='nivel'))_set_pjLvl(null);_set_pjModo('');syncModalOpen();}   // con la subida de nivel en la página del Grimorio (encargo G), cerrar otro diálogo no la deshace
/* cierra la ventana del flujo en curso: la página del Grimorio si está abierta (encargo G) o el diálogo de siempre */
function pjFin(){if(grVista)grVistaCierra();else pjCerrar();}
/* contenido de la ventana: el mismo HTML, en la página del Grimorio si está abierta o en el cuerpo del diálogo */
function pjmPinta(h){const v=grVista&&document.getElementById('grv-body');if(v)grvPinta(v,h);else $('#pjm-body').innerHTML=h;}
/* ---- Asistente de decisiones: lo que el personaje puede decidir al descansar o subir de nivel. El registro (qué decisiones hay y cuándo tocan) está en Ficha.decisiones;
   aquí solo está la pantalla de cada una en PJ_DEC. Para una decisión nueva: entrada en DECISIONES (núcleo) + su pantalla aquí. ---- */
const PJ_DEC={maestria:f=>pjMaesResumen(f,'-a'),formas:f=>pjFormasHTML(f,'-a'),'druida-formas':f=>pjFormasHTML(f,'-a'),'cj-faltan':f=>pjDecFaltanHTML(f),
  'trasfondo-hab':()=>'<div class="pjdec-sus"><button type="button" class="btn" data-act="pjdctf">'+esc(T('Anotarlas en la hoja'))+'</button></div>','n1-faltan':f=>pjDecN1HTML(f),'bardo-pericia':f=>pjDecPericiaHTML(f),'brujo-arcanum':f=>pjDecArcanumHTML(f),'mago-memorizar':f=>pjDecMemorizarHTML(f),
  'artifice-imbuir':f=>pjInfusHTML(f,'-a'),'artifice-almacenado':f=>pjAlmacenHTML(f,'-a'),'artifice-elixir':f=>pjElixirHTML(f)};
for(const k of ['druida-terreno','barbaro-aspecto','explorador-presa','explorador-tacticas','explorador-bestia','barbaro-tormenta','artifice-armadura'])PJ_DEC[k]=f=>pjDecOpcionHTML(f,k);
for(const k of Ficha.ESTILO_DEC)PJ_DEC[k]=f=>pjDecEstiloHTML(f,k);
const PJ_DEC_LISTA={'guerrero-maniobra':'Maniobra','brujo-invocaciones':'Invocación','hechicero-metamagia':'Metamagia','artifice-infusiones':'Infusión'};   // sustituir una opción de clase por otra de su lista
for(const k of Object.keys(PJ_DEC_LISTA))PJ_DEC[k]=f=>pjDecListaHTML(f,k);
for(const k of Object.keys(Ficha.DEC_GUARDA))PJ_DEC[k]=f=>pjDecGuardaHTML(f,k);
for(const k of Object.keys(Ficha.REC_ESP))PJ_DEC[k]=f=>pjRecEspHTML(f,k);
const pjOps=(L,t)=>'<option value="">'+esc(T(t))+'</option>'+L.map(c=>'<option value="'+esc(c.v)+'">'+esc(c.n)+(c.x?' · '+esc(c.x):'')+'</option>').join('');
const pjCambio=(id,sale,entra,act,tit)=>'<div class="pjdec-sus"><select id="pjds-'+id+'-o" aria-label="'+esc(T('Sale'))+'">'+pjOps(sale,'Sale…')+'</select><span aria-hidden="true">→</span><select id="pjds-'+id+'-n" aria-label="'+esc(T('Entra'))+'">'+pjOps(entra,'Entra…')+'</select><button type="button" class="btn" data-act="'+act+'" data-id="'+id+'">'+esc(T(tit||'Sustituir'))+'</button></div>';
/* Lo que la clase pide desde su primer nivel y no está en la hoja: tantos desplegables como elecciones */
const pjN1Faltan=f=>Ficha.claseFalta(f,pjDatosClase()||{});
function pjDecN1HTML(f){
  const camposDe=(p,cs)=>Array.from({length:p.n},()=>'<select data-n1v="'+esc(p.id)+'" aria-label="'+esc(T(p.tit||'Elección'))+'">'+pjOps(cs,p.tit||'Elegir…')+'</select>').join('');
  return pjN1Faltan(f).map(p=>{if(p.t==='grupo')return '<h4 class="pjsubt">'+esc(T(p.tit))+'</h4><div class="pjdec-sus" data-n1="'+esc(p.id)+'">'+p.pide.map(q=>camposDe(q,pjLvCand(f,q))).join('')+'<button type="button" class="btn" data-act="pjdcn1" data-id="'+esc(p.id)+'">'+esc(T('Elegir'))+'</button></div>';   // una dote que llegó fuera de una subida: todo lo que pide, junto
    const cs=p.t==='opcion'?p.ops.map(o=>({v:o.v,n:o.n,x:''})):pjLvCand(f,p),id=esc(p.id);
    return '<h4 class="pjsubt">'+esc(T(p.tit||'Elección'))+'</h4><div class="pjdec-sus" data-n1="'+id+'">'+Array.from({length:p.n},()=>'<select data-n1v aria-label="'+esc(T(p.tit||'Elección'))+'">'+pjOps(cs,'Elegir…')+'</select>').join('')+'<button type="button" class="btn" data-act="pjdcn1" data-id="'+id+'">'+esc(T('Añadir'))+'</button></div>';}).join('');
}
/* la petición de la clase que ofrece esa lista de opciones (con sus requisitos), para elegir una en su lugar */
function pjListaPide(f,et){
  for(const [c,lv] of Object.entries(Ficha.clases(f))){const d=(pjDatosClase()||{})[c];if(!d)continue;
    for(const p of [d.niv,...Object.values(d.subniv||{})].flatMap(n=>Object.values(n||{})).flat().flatMap(e=>e.pide||[]))if(p.t==='lista'&&p.et===et)return {...p,id:'sus',n:1,cls:p.cls||d.n,nvc:lv};}
  return null;
}
/* las que se pueden quitar: ninguna que sea requisito de otra que ya tiene */
const pjListaSale=(f,p)=>{const L=rasgosDe(f,p.et);return L.filter(o=>!L.some(q=>((p.meta||{})[q.n]||{}).req===o.n)).map(o=>({v:o.n,n:o.n,x:''}));};
function pjDecListaHTML(f,id){const p=pjListaPide(f,PJ_DEC_LISTA[id]);return p?pjCambio(id,pjListaSale(f,p),pjLvCand(f,p),'pjdclista'):'';}
const pjEstilosDe=f=>f.dotes.filter(n=>pjLvDotes().some(d=>fold(d.n)===fold(n)&&fold(d.cat||'')==='estilo de combate')).map(n=>({v:n,n,x:''}));
const pjDecEstiloHTML=(f,id)=>pjCambio(id,pjEstilosDe(f),pjLvCand(f,{id:'sus',t:'estilo',n:1}),'pjdcestilo');
const pjDecPericiaHTML=f=>{const h=v=>Ficha.HABIL.filter(([k])=>f.habil[k]===v).map(([k])=>({v:k,n:T(Ficha.HAB_NOM[k]),x:''}));return pjCambio('bardo-pericia',h(2),h(1),'pjdcpericia');};
/* Conjuros que eligió un rasgo (Descubrimientos mágicos, Maestría sobre conjuros, Libro de las sombras): se cambian uno a uno por otro que cumpla lo mismo */
function pjGuardaPool(f,id,k){
  const v=f.eleg[k]||'',lv=pjSpNv(f,v),ya=new Set(f.conjuros.map(fold));
  if(id==='mago-maestria-cj')return f.conjuros.filter(n=>pjSpNv(f,n)===lv&&!f.magia.sp.includes(n)&&pjDeAccion(n));
  const cls=id==='bardo-descubrimientos'?['clerigo','druida','mago']:null,tope=Ficha.nivelConjMax(f);
  return SPELL_LIST.filter(s=>!ya.has(fold(s.n))&&(id==='brujo-grimorio'?k.startsWith('grtr')?!s.lv:s.lv===1&&s.rit:(s.lv||0)<=tope&&(s.cls||[]).some(c=>cls.includes(fold(c))))).map(s=>s.n);
}
const pjSpNv=(f,n)=>{const s=SPELLS[String(n).toLowerCase()];return s?+s.lv||0:f.magia.niv[n]||0;},pjDeAccion=n=>{const s=SPELLS[String(n).toLowerCase()];return !!s&&/^(1 )?accion\b(?! adicional)/.test(fold(s.ct||''));};
function pjDecGuardaHTML(f,id){
  return Ficha.DEC_GUARDA[id].filter(k=>f.eleg[k]).map(k=>'<div class="pjdec-sus"><b class="noi18n">'+esc(f.eleg[k])+'</b><span aria-hidden="true">→</span><input id="pjdg-'+k+'" list="pjdg-dl-'+k+'" maxlength="60" placeholder="'+esc(T('Entra…'))+'" aria-label="'+esc(T('Conjuro que entra'))+'"><datalist id="pjdg-dl-'+k+'">'+pjGuardaPool(f,id,k).map(n=>'<option value="'+esc(n)+'">').join('')+'</datalist><button type="button" class="btn" data-act="pjdcguarda" data-id="'+id+'" data-k="'+k+'">'+esc(T('Sustituir'))+'</button></div>').join('');
}
/* Arcanum místico: cada conjuro por otro de brujo de su mismo nivel (6 a 9) */
const pjArcanos=f=>f.conjuros.filter(n=>pjSpNv(f,n)>5&&!f.magia.sp.includes(n));
function pjDecArcanumHTML(f){
  return pjArcanos(f).map((n,i)=>{const lv=pjSpNv(f,n);return '<div class="pjdec-sus"><b class="noi18n">'+esc(n)+'</b><span aria-hidden="true">→</span><select id="pjda-'+i+'" aria-label="'+esc(T('Conjuro que entra'))+'">'+pjOps(pjLvCand(f,{id:'sus',t:'arcanum',nivel:lv,n:1,cls:'Brujo'}),T('Nivel')+' '+lv)+'</select><button type="button" class="btn" data-act="pjdcarcanum" data-n="'+esc(n)+'" data-i="'+i+'">'+esc(T('Sustituir'))+'</button></div>';}).join('')||'<p class="pcsub">'+esc(T('Aún no hay ninguno en la hoja.'))+'</p>';
}
/* Memorizar conjuro (mago): uno preparado por otro de su libro */
function pjDecMemorizarHTML(f){
  const L=f.conjuros.filter(n=>pjSpNv(f,n)&&!f.magia.sp.includes(n)).map(n=>({v:n,n,x:T('Nivel')+' '+pjSpNv(f,n)})),pr=c=>f.magia.prep.includes(c.v),tope=Ficha.nivelConjMax(f);
  return pjCambio('mago-memorizar',L.filter(pr),L.filter(c=>!pr(c)&&pjSpNv(f,c.v)<=tope),'pjdcmem');
}
/* cambiar la opción elegida de un rasgo (terreno del círculo…) */
function pjDecOpcionHTML(f,id){
  const q=Ficha.decOpcion(f,id,pjDatosClase()||{});if(!q)return '';
  return '<div class="pjdec-sus"><select id="pjdo-'+id+'" aria-label="'+esc(T('Opción'))+'">'+q.ops.map(o=>'<option value="'+esc(o.v)+'"'+(o.v===q.v?' selected':'')+'>'+esc(o.n)+'</option>').join('')+'</select><button type="button" class="btn" data-act="pjdcopc" data-id="'+id+'">'+esc(T('Cambiar'))+'</button></div>';
}
/* recuperar espacios de conjuro gastados tras un descanso corto (Recuperación arcana y Recuperación natural) */
function pjRecEspHTML(f,id){
  const q=Ficha.recEspacios(f,id);if(!q)return '';
  if(!q.libre)return '<p class="pcsub">'+esc(T('Ya lo has usado: vuelve tras un descanso largo'))+'</p>';
  if(!q.gastados.some(Boolean))return '<p class="pcsub">'+esc(T('No tienes gastado ningún espacio de nivel 5 o inferior.'))+'</p>';
  return '<p class="pcsub">'+esc(T('Elige espacios gastados cuyos niveles sumen como mucho'))+' <b>'+q.tope+'</b>.</p><div class="pjdec-sus">'
    +q.gastados.map((n,i)=>{const m=Math.min(n,Math.floor(q.tope/(i+1)));return m?'<label>'+esc(T('Nivel'))+' '+(i+1)+' <select data-pjre="'+(i+1)+'">'+Array.from({length:m+1},(_,k)=>'<option>'+k+'</option>').join('')+'</select></label>':'';}).join('')
    +'<button type="button" class="btn" data-act="pjrecespok" data-id="'+id+'">'+esc(T('Recuperar'))+'</button></div>';
}
/* trucos y conjuros preparados que faltan por elegir: los que ya están en la hoja sin preparar o uno nuevo de la lista de la clase */
const pjFaltanPool=(f,q,truco)=>{
  const dd=pjDatosClase()||{},ya=new Set(f.conjuros.filter(n=>truco||f.magia.prep.includes(n)).map(fold)),suyos=new Set(f.conjuros.map(fold));
  const de=q.de.filter(o=>truco?o.tr:o.pr).map(o=>{const d=dd[o.c];return {o,cl:[...o.cls,...Ficha.listasExtra(d,f.subclase,f.eleg),...(truco?[]:Ficha.listasNivel(d,f.subclase,o.lv,f.eleg))].map(fold),ex:new Set(Ficha.conjurosExtra(d,f.subclase,f.eleg).map(fold))};});
  return SPELL_LIST.filter(s=>!ya.has(fold(s.n))&&(truco?!s.lv:s.lv>0)&&de.some(({o,cl,ex})=>(truco||s.lv<=o.max&&(!o.libro||suyos.has(fold(s.n))))&&((s.cls||[]).some(c=>cl.includes(fold(c)))||ex.has(fold(s.n)))));};   // cada clase, su lista y su nivel; el mago solo prepara de su libro
function pjDecFaltanHTML(f){
  const q=Ficha.conjurosFaltan(f,pjDatosClase()||{});if(!q)return '';
  const campo=(k,tit,truco)=>'<div class="pjdec-add"><input id="pjdf-'+k+'" list="pjdf-dl-'+k+'" maxlength="60" placeholder="'+esc(T('Busca un conjuro'))+'" aria-label="'+esc(T(tit))+'"><datalist id="pjdf-dl-'+k+'">'+pjFaltanPool(f,q,truco).map(s=>'<option value="'+esc(s.n)+'">'+(s.lv?esc(T('Nivel'))+' '+s.lv:'')+'</option>').join('')+'</datalist><button type="button" class="btn" data-act="pjdcfalta" data-k="'+k+'">'+esc(T(tit))+'</button></div>';
  return (q.tr?campo('tr','Añadir truco',true):'')+(q.pr?campo('pr','Preparar conjuro',false):'');
}
/* Pantallas de conjuros: decisión → [lista de clase de donde se eligen los nuevos ('' = cualquiera), partes].
   prep = casillas «Preparado»; truco / conj = sustituir uno por otro. */
const PJ_DEC_CJ={'cj-prep-clerigo':['Clérigo','prep','conj'],'cj-prep-druida':['Druida','prep','conj'],'cj-prep-mago':['Mago','prep'],'cj-prep-paladin':['Paladín','prep','conj'],'cj-prep-explorador':['Explorador','prep','conj'],
  'cj-prep-artifice':['Artífice','prep','conj'],'truco-artifice':['Artífice','truco'],'truco-mago':['Mago','truco'],
  'truco-bardo':['Bardo','truco','conj'],'truco-hechicero':['Hechicero','truco','conj'],'truco-brujo':['Brujo','truco','conj'],'truco-clerigo':['Clérigo','truco'],'truco-druida':['Druida','truco'],
  'arcano-guerrero':['Mago','truco'],'arcano-picaro':['Mago','truco'],'guerrero-druidico':['Druida','truco'],'guerrero-bendito':['Clérigo','truco'],'truco-alto-elfo':['Mago','trucolin']};
/* tope de nivel de los conjuros que entran con una decisión: el nivel más alto que el personaje puede lanzar. Los que ya están en la hoja y lo superan no se tocan y pueden salir */
const pjDecTope=f=>Ficha.nivelConjMax(f);
function pjDecConjHTML(f,id){
  const c=PJ_DEC_CJ[id];if(!c)return '';const [cls,...partes]=c,lv=n=>f.magia.niv[n]||0,ord=(a,b)=>lv(a)-lv(b)||a.localeCompare(b,'es'),varias=partes.length>1;
  let extra=new Set(),clsx=[cls];try{const d=Object.values(pjDatosClase()||{}).find(x=>fold(x.n||'')===fold(cls||'-'));extra=new Set(Ficha.conjurosExtra(d,f.subclase,f.eleg).map(fold));clsx=[cls,...Ficha.listasExtra(d,f.subclase,f.eleg),...(partes.includes('conj')?Ficha.listasNivel(d,f.subclase,Ficha.nivel(f),f.eleg):[])];}catch{}   // lista ampliada de la subclase
  const tope=pjDecTope(f),op=truco=>SPELL_LIST.filter(s=>(truco?!s.lv:s.lv>0&&s.lv<=tope)&&(!cls||!s.cls||!s.cls.length||s.cls.some(x=>(truco?[cls]:clsx).some(c=>fold(x)===fold(c)))||extra.has(fold(s.n))));   // solo conjuros que puede lanzar (los trucos, sin tope)
  const sub=t=>varias?'<h4 class="pjsubt">'+esc(T(t))+'</h4>':'';
  return partes.map(p=>{
    const k=id+'-'+p,vacio='<p class="pcsub">'+esc(T('Aún no hay ninguno en la hoja; añádelos en la pestaña Conjuros.'))+'</p>';
    if(p==='prep'){const L=f.conjuros.filter(n=>lv(n)>0&&!(f.magia.sp||[]).includes(n)).sort(ord);
      const q=Ficha.preparadosCupo(f,pjDatosClase()||{});
      return sub('Preparados')+(q?'<p class="pcsub">'+esc(T('Preparados'))+' <b>'+q.hay+' / '+q.n+'</b></p>':'')+(L.length?'<ul class="pjlist">'+L.map(n=>'<li><label class="pjdec-pr"><input type="checkbox" data-pjspprep data-n="'+esc(n)+'"'+(f.magia.prep.includes(n)?' checked':'')+'><span class="nm noi18n">'+esc(n)+'</span><small>'+esc(T('Nivel'))+' '+lv(n)+'</small></label></li>').join('')+'</ul>':vacio);}
    const dl='<datalist id="pjdc-dl-'+k+'">'+op(p==='truco'||p==='trucolin').filter(x=>p!=='trucolin'||!f.conjuros.some(n=>fold(n)===fold(x.n))).map(s=>'<option value="'+esc(s.n)+'">').join('')+'</datalist>';
    if(p==='trucolin'){const act=f.lin.v.truco||'Prestidigitación';   // el truco de linaje del Alto elfo (va siempre preparado, por eso no sale en la lista normal)
      return f.conjuros.some(n=>fold(n)===fold(act))?sub('Sustituir el truco del linaje')+'<div class="pjdec-sus"><b class="noi18n">'+esc(act)+'</b><span aria-hidden="true">→</span><input id="pjdc-'+k+'-n" list="pjdc-dl-'+k+'" maxlength="60" placeholder="'+esc(T('Truco de mago'))+'" aria-label="'+esc(T('Truco que entra'))+'">'+dl
        +'<button type="button" class="btn" data-act="pjdctl" data-k="'+esc(k)+'">'+esc(T('Sustituir'))+'</button></div>':vacio;}
    const L=f.conjuros.filter(n=>!(f.magia.sp||[]).includes(n)&&(p==='truco'?!lv(n):lv(n)>0&&!(cls==='Brujo'&&lv(n)>5))).sort(ord);   // el arcanum tiene su propia decisión
    return sub(p==='truco'?'Sustituir un truco':'Sustituir un conjuro')+(L.length?'<div class="pjdec-sus"><select id="pjdc-'+k+'-o" aria-label="'+esc(T('Conjuro que sale'))+'"><option value="">'+esc(T('Sale…'))+'</option>'+L.map(n=>'<option value="'+esc(n)+'">'+esc(n)+'</option>').join('')+'</select><span aria-hidden="true">→</span>'
      +'<input id="pjdc-'+k+'-n" list="pjdc-dl-'+k+'" maxlength="60" placeholder="'+esc(T('Entra…'))+'" aria-label="'+esc(T('Conjuro que entra'))+'">'+dl
      +'<button type="button" class="btn" data-act="pjdcsus" data-k="'+esc(k)+'" data-p="'+p+'">'+esc(T('Sustituir'))+'</button></div>':vacio);
  }).join('');
}
const pjDecPantalla=(id,f)=>PJ_DEC[id]?PJ_DEC[id](f):PJ_DEC_CJ[id]?pjDecConjHTML(f,id):'';
const pjDecPend=(f,mom)=>{try{return Ficha.decisiones(f,pjDatosClase()||{},mom);}catch{return [];}};
function pjDecHTML(){
  const s=pjGet(pjSel);if(!s)return '';const L=pjDecPend(s.f);if(!L.length)return '';
  return '<div class="pjdec-lista">'+L.map(d=>{const tab=pjTabs().find(x=>x[0]===d.tab),pant=pjDecPantalla(d.id,s.f),propia=!!(PJ_DEC[d.id]||PJ_DEC_CJ[d.id]);
     return '<section class="pjdec"><div class="pjdec-c"><h3>'+esc(T(d.n))+'</h3><p>'+esc(T(d.txt))+'</p></div>'+pant
     +'<div class="pjdec-pie">'+(!propia&&tab?'<button type="button" class="btn" data-act="pjdecir" data-t="'+esc(tab[0])+'">'+esc(T('Ir a'))+' '+esc(T(tab[1]))+'</button>':'')
     +'<button type="button" class="btn" data-act="pjdecmant" data-id="'+esc(d.id)+'" title="'+esc(T(PJ_DEC[d.id]?'No cambias nada: se queda como está y se quita este aviso':'Quita este aviso hasta la próxima vez'))+'">'+esc(PJ_DEC[d.id]?T('No cambiar nada y cerrar el aviso'):T('Hecho'))+'</button></div></section>';}).join('')+'</div>'
   +'<div class="pjdec-fin"><p>'+esc(T('Si cierras la ventana, lo pendiente queda en «Decisiones», junto a Descanso.'))+'</p><button type="button" class="btn primary" data-act="pjclose">'+esc(T('Cerrar'))+'</button></div>';
}
/* mom: 'largo' | 'corto' | 'nivel' abre solo si hay decisiones de ese momento; sin mom abre todas las pendientes */
function pjDecAbrir(mom){const s=pjGet(pjSel);if(!s||!pjDecPend(s.f,mom).length)return;
  const tit=mom==='largo'?T('Tras el descanso largo'):mom==='corto'?T('Tras el descanso corto'):mom==='nivel'?T('Al subir de nivel'):T('Decisiones pendientes');
  if(grVistaPuede()){grVistaAbre('descanso',mom==='largo'?T('Descanso largo'):mom==='corto'?T('Descanso corto'):mom==='nivel'?T('Subida de nivel'):T('Decisiones'),tit,mom==='largo'?'[data-act="pjlong"]':mom==='corto'?'[data-act="pjshort"]':'[data-act="pjdecopen"]');return;}   // Grimorio (encargo G): página del libro
  _set_pjModo('descanso');pjModal(tit,pjDecHTML());}
function pjDecRefrescar(){
  if(grVista&&grVista.modo==='descanso'){if(!pjDecHTML())grVistaCierra();return;}   // la página ya se repintó con la hoja (pjRender); sin nada pendiente se cierra, como el diálogo
  if(pjModo!=='descanso')return;const h=pjDecHTML();if(h)$('#pjm-body').innerHTML=h;else pjCerrar();}
/* ---- Inconsciente: salvaciones contra muerte como la HOJA ENTERA. A 0 PG (sin estabilizar ni morir) el libro entero (las dos páginas, con su cuero y sus esquinas) pasa a ser
   una sola página (pjInconscHTML) en lugar de la hoja: sin cintas ni paginador, sin ninguna otra pestaña. Solo deja tirar y marcar las salvaciones contra muerte (el panel de
   siempre, pjMuerteAyuda, y los círculos de éxitos y fallos: mismos datos f.muerte.ex/fa y mismas acciones pjsalvm y pjmuerte) y recuperar PG (cantidad + Curar / Temporales /
   Daño: mismas acciones de siempre). Es un estado de la hoja, no un aviso: depende solo de los PG, así que también está al cargar una hoja que ya está a 0. Desaparece al
   recuperar PG, estabilizarse (3 éxitos) o morir (entonces manda el estado de muerto) y la hoja vuelve en la pestaña en la que estaba (pjTab no se toca).
   Salida del máster: «Ver la hoja entera» (pjincsalta) deja ver y editar la hoja normal de ese personaje hasta que deje de estar a 0 PG; un aviso la devuelve a esta página. ---- */
var pjIncSalta=null;   // id del personaje cuya hoja normal ve el máster estando a 0 PG
function pjInconsc(f){return !!f&&!Ficha.muerto(f)&&f.hp<=0&&f.muerte.ex<3;}
function pjInconscPagina(f){return pjInconsc(f)&&!(PJROL==='dm'&&pjIncSalta===f.id);}
/* página izquierda: la MISMA columna de la hoja (identidad, anillo de PG, estado y controles de cantidad + Daño / Curar / Temporales, pjSheetHTML) sin lo demás (huecos, recursos,
   descansos, cansancio, subir de nivel) y sin los controles que no hacen falta (foto, nombre, inspiración, subclase); al pie, «← Personajes» */
function pjIncRes(r,muerto){   // muerto (HTML del aviso «Personaje muerto»): lo mismo para el personaje muerto, sin controles de vida y con el aviso en esta página en lugar de encima del inventario
  const t=document.createElement('template');t.innerHTML=r;
  for(const e of t.content.querySelectorAll('.pjres>.pjfilas,.pjres>.pjdesc,.pjres>.pjbox,.pjres>.pjmuerte,.pjres>.pjacc,.pjrethd>a,.pjelige,.pjadv'+(muerto?',.pjvact,.pjtmpl,.pjinsp':'')))e.remove();   // .pjadv: la salvación contra muerte no usa el selector
  for(const e of t.content.querySelectorAll('.pjfoto,.pjname,.pjinsp input'))e.disabled=true;
  const a=t.content.querySelector('.pjres');if(a)a.insertAdjacentHTML('beforeend',(muerto||'')+'<div class="pjinc-pie pjinc-pie-i"><a class="btn sm ghost" href="#personajes">← '+esc(T('Personajes'))+'</a></div>');
  return t.innerHTML;
}
/* página derecha: el título (en el libro lo pone el rótulo de la página, como «Inventario»), el panel de siempre y los círculos de éxitos y fallos; al pie, la salida del máster */
function pjIncHTML(f){
  return '<section class="pjinc" role="alert" aria-labelledby="pjinc-t"><h2 class="pjinc-t" id="pjinc-t">'+esc(T('Inconsciente'))+'</h2><p class="pjinc-sub">'+esc(T('Salvaciones contra muerte'))+'</p>'
   +pjMuerteAyuda(f)+pjMuerteCircHTML(f)
   +(PJROL==='dm'?'<div class="pjinc-pie"><button type="button" class="btn sm ghost" data-act="pjincsalta" title="'+esc(T('Para corregir algo: el máster ve y edita la hoja de siempre hasta que deje de estar a 0 PG'))+'">'+esc(T('Ver hoja entera (máster)'))+'</button></div>':'')+'</section>';
}
/* con el máster fuera de la página: aviso fijo para volver a ella */
function pjIncSaltaAviso(f){
  return PJROL==='dm'&&pjIncSalta===f.id&&pjInconsc(f)?'<div class="pjlock pjincsalta" role="status"><span>'+esc(T('Inconsciente (0 PG): estás viendo la hoja entera como máster.'))+'</span> <button type="button" class="btn sm" data-act="pjincvuelve">'+esc(T('Volver a las salvaciones contra muerte'))+'</button></div>':'';
}
function pjMuerteCircHTML(f){
  return '<div class="pjmh-c" role="group" aria-label="'+esc(T('Salvaciones contra muerte'))+'">'+['ex','fa'].map(k=>'<div class="pjmrow '+k+'"><span>'+esc(T(k==='ex'?'Éxitos':'Fallos'))+'</span><span class="pjcirc">'+[1,2,3].map(n=>'<button type="button" class="pjc'+(f.muerte[k]>=n?' on':'')+'" data-act="pjmuerte" data-k="'+k+'" data-n="'+n+'" aria-pressed="'+(f.muerte[k]>=n)+'" aria-label="'+esc(T(k==='ex'?'Éxito':'Fallo'))+' '+n+'"></button>').join('')+'</span></div>').join('')+'</div>';
}
/* ---- Subir de nivel: es como crear un personaje. El diálogo pregunta por los PG (valor fijo o tirada, más Constitución), enseña lo que da el nivel (sale de los datos de la clase, Ficha.nivelDa)
   y pide lo que hay que decidir antes de confirmar: subclase, mejora o dote, trucos y conjuros, formas de Forma salvaje, opciones de rasgo… Hasta que no está todo elegido, «Subir» no se activa. ---- */
const PJLV_FS='border:1px solid var(--line);border-radius:10px;padding:10px;display:grid;gap:8px';
const pjLvDotes=()=>{try{return compList('dotes',true);}catch{return [];}};
const pjLvSel=()=>({subclase:pjLvl.sub||'',eleg:pjLvl.eleg||{},pick:pjLvl.pick||{},dote:pjLvl.modo==='dote'?(pjLvl.dote||''):'',dotes:pjLvDotes(),esp:(()=>{const s=pjGet(pjSel);return s?pjEspecieDe(s.f):null;})()});
const pjLvLimpiaDote=()=>{for(const k of Object.keys(pjLvl.pick||{}))if(k.startsWith('dote.'))delete pjLvl.pick[k];};   // otra dote pide otras cosas
function pjLvND(){const s=pjGet(pjSel);if(!s||!pjLvl)return null;try{const dd=pjDatosClase();return dd?Ficha.nivelDa(s.f,pjLvl.c,dd,pjLvSel(),compList('rasgos',true),pjEspecieDe(s.f)):null;}catch{return null;}}
/* Quita lo elegido en apartados que ya no se piden (se ha cambiado la invocación, la dote o el estilo que los abría). */
function pjLvPoda(){for(let i=0;i<2;i++){const nd=pjLvND();if(!nd)return;const ids=new Set(nd.pide.map(p=>p.id));for(const k of Object.keys(pjLvl.pick))if(!ids.has(k))delete pjLvl.pick[k];}}
/* Los trucos de brujo que conoce (o elige ahora) y causan daño (tipo 'ataque': con ataque de conjuro; 'lejos': con alcance de 3 m o más). Es el requisito de Descarga agónica, Descarga ahuyentadora y Lanza sobrenatural. */
function pjLvTruco(f,tipo,L){
  const ya=[...f.conjuros,...Object.entries((L||pjLvl||{}).pick||{}).filter(([k])=>/^trucos?(#|$)/.test(k)).flatMap(([,v])=>v)];
  return [...new Set(ya)].filter(n=>{const q=SPELLS[String(n).toLowerCase()];if(!q||q.lv||!(q.cls||[]).some(c=>fold(c)==='brujo'))return false;
    const t=fold([q.d,q.use,q.fl].join(' ')),x=Ficha.conjuroDados(q);return !!x&&!x.cura&&(tipo!=='ataque'||/ataque de conjuro/.test(t))&&(tipo!=='lejos'||(parseFloat(String(q.rg||'').replace(',','.'))||0)>=3);});
}
/* Replicar objeto mágico: además de los de sus tablas, cualquier objeto mágico común que no sea poción ni pergamino. */
function pjReplicaComunes(mas){
  const ya=new Set((mas||[]).map(o=>fold(o.n)));let L=[];try{L=compList('objetos');}catch{}
  return [...new Map(L.filter(x=>fold(x.r||'')==='comun'&&!/pocion|pergamino/.test(fold((x.t||'')+' '+x.n))).map(x=>['replicar '+fold(x.n),{n:'Replicar '+x.n,d:x.d}])).entries()].filter(([k])=>!ya.has(k)).map(([,o])=>o);
}
/* candidatos de cada petición: los que cumplen las condiciones y aún no tiene el personaje */
function pjLvCand(f,p,L){   // L: lo elegido hasta ahora ({c,pick}); por defecto, lo de la subida de nivel
  L=L||pjLvl||{};const tiene=new Set([...f.conjuros,...f.formas,...f.dotes,...(p.no||[]),...(['truco','conjuro','libro','arcanum'].includes(p.t)?Object.entries(L.pick||{}).filter(([k])=>k!==p.id).flatMap(([,v])=>v):[])].filter(Boolean).map(fold));   // p.no: los que ya da este nivel siempre preparados; y los elegidos en otro apartado de esta misma subida
  if(p.desde==='libro'){const sp=new Set(f.magia.prep.map(fold)),lv=n=>(SPELLS[String(n).toLowerCase()]||{}).lv||f.magia.niv[n]||0,pool=[...f.conjuros,...Object.entries(L.pick||{}).filter(([k])=>k.startsWith('libro')).flatMap(([,l])=>l)].filter(Boolean);
    return [...new Set(pool)].filter(n=>lv(n)>0&&lv(n)<=(p.nivelMax||9)&&!sp.has(fold(n))&&!(p.no||[]).some(x=>fold(x)===fold(n))).map(n=>({v:n,n,x:T('Nivel')+' '+lv(n)}));}
  if(p.t==='truco'||p.t==='conjuro'||p.t==='libro'||p.t==='arcanum')return SPELL_LIST.filter(x=>(p.t==='truco'?!x.lv:p.t==='arcanum'?x.lv===p.nivel:x.lv>0&&x.lv<=(p.nivelMax||9))&&(!p.esc||[].concat(p.esc).some(e=>fold(x.sch||'')===fold(e)))&&(!p.rit||x.rit)&&(p.cls==='*'||!x.cls||!x.cls.length||x.cls.some(c=>[].concat(p.cls).some(k=>fold(c)===fold(k)))||(p.extra||[]).some(n=>fold(n)===fold(x.n)))&&(p.desde==='libro'||!tiene.has(fold(x.n)))).map(x=>({v:x.n,n:x.n,x:x.lv?T('Nivel')+' '+x.lv:''}));
  if(p.t==='libroSp'){const pool=[...f.conjuros,...Object.entries(L.pick||{}).filter(([k])=>k.startsWith('libro')&&k!==p.id).flatMap(([,l])=>l)].filter(Boolean),mias=(L.pick||{})[p.id]||[],otras=new Set(Object.entries(L.pick||{}).filter(([k])=>k.startsWith('libroSp')&&k!==p.id).flatMap(([,l])=>l).map(fold));   // de su libro, de ese nivel justo
    return [...new Set(pool)].filter(n=>pjSpNv(f,n)===p.nivel&&(!f.magia.sp.includes(n)||mias.includes(n))&&!otras.has(fold(n))&&(p.ct!=='accion'||pjDeAccion(n))).map(n=>({v:n,n,x:T('Nivel')+' '+p.nivel}));}
  if(p.t==='salva')return p.ops.map(a=>({v:a,n:T(ABN[a]),x:''}));
  if(p.t==='doteorigen')return pjLvDotes().filter(d=>fold(d.cat||'').includes('origen')&&(!tiene.has(fold(d.n))||/Repetible\./.test(String(d.d||'').replace(/<[^>]*>/g,' ')))).map(d=>({v:d.n,n:d.n,x:''}));
  if(p.t==='habilidad')return Ficha.HABIL.filter(([k])=>!f.habil[k]&&(!p.de||p.de.includes(k))).map(([k])=>({v:k,n:T(Ficha.HAB_NOM[k]),x:''}));
  if(p.t==='lista'){let rs=[];try{rs=p.solo?[]:compList('rasgos',true);}catch{}   // p.solo: solo las opciones que trae la petición (las runas del Caballero rúnico)
      // opciones de clase del compendio (invocaciones, metamagia, maniobras…) que cumplen nivel y requisitos
    const brN=((pjDatosClase()||{}).brujo||{}).niv||{},meta=p.meta||(p.et==='Invocación'&&((brN['1']||[]).flatMap(e=>e.pide||[]).find(q=>q.et===p.et)||{}).meta)||{};   // Adepto sobrenatural: los mismos requisitos que para el brujo
    const mi=new Set(f.rasgos.map(r=>fold(r.n))),ya=(L.pick||{})[p.id]||[],tengo=n=>mi.has(fold(p.et+': '+n))||ya.some(y=>fold(y)===fold(n)),fuera=new Set((p.fuera||[]).map(fold));
    return rs.filter(r=>r&&r.tipo==='Opción de clase'&&fold(r.cls||'')===fold(p.cls)).map(r=>({n:r.base||r.n,d:r.d,m:meta[r.base||r.n]||{}})).concat((p.mas||[]).map(o=>({n:o.n,d:o.d,m:o})),p.et==='Infusión'?pjReplicaComunes(p.mas).map(o=>({...o,m:{}})):[])
      .filter((o,_,T0)=>!fuera.has(fold(o.n))&&!(/ \(20\d\d\)/.test(o.n)&&T0.some(q=>fold(q.n)===fold(o.n.replace(/ \(20\d\d\)/,'')))))   // sin lo que no es de la lista ni la versión de 2020 de algo que ya está
      .flatMap(o=>fold(o.n)==='lecciones de los primeros'?pjLvCand(f,{id:'',t:'doteorigen'},{pick:{}}).map(d=>({...o,n:o.n+' ('+d.v+')'})):[o])   // una por cada dote de origen que no tiene
      .flatMap(o=>o.m.rep&&o.m.truco?pjLvTruco(f,o.m.truco,L).map(t=>({...o,n:o.n+' ('+t+')',m:{...o.m,truco:''}})):[o])   // repetible: una por cada truco que cumple
      .filter(o=>!mi.has(fold(p.et+': '+o.n))&&(!o.m.min||o.m.min<=p.nvc)&&(!o.m.req||tengo(o.m.req))&&(!o.m.truco||pjLvTruco(f,o.m.truco,L).length)).map(o=>({v:o.n,n:o.n,x:(o.m.min?T('Nivel')+' '+o.m.min+'+ ':'')+(o.m.req?T('requiere')+' '+o.m.req:'')+(o.m.truco?T(o.m.truco==='ataque'?'requiere un truco de brujo con ataque de conjuro':'requiere un truco de brujo que cause daño'):'')}));}
  if(p.t==='formas'){let cs=[];try{cs=compList('criaturas');}catch{}
    return cs.filter(c=>Ficha.formaValida(c,p)&&!tiene.has(fold(c.n))).map(c=>({v:c.n,n:c.n,x:'VD '+c.cr+(c.sp?' · '+c.sp:'')}));}
  if(p.t==='habherr')return Ficha.HABIL.filter(([k])=>!f.habil[k]).map(([k])=>({v:k,n:T(Ficha.HAB_NOM[k]),x:T('habilidad')}))
    .concat(['artesano','instrumento','juego'].flatMap(c=>PJW_HERR_CAT[c].pool).filter(i=>!f.otras.herramientas.some(h=>fold(h)===fold(i))).map(i=>({v:i,n:i,x:T('herramienta')})));
  if(p.t==='dotelista')return (p.ops||[]).map(o=>({v:o,n:ABN[o]?T(ABN[o]):o,x:''}));
  if(p.t==='pericia'){const nuevas=new Set(p.id==='dote.per'?(L.pick||{})['dote.hab']||[]:[]);   // la pericia de una dote puede ser la habilidad que esa misma dote acaba de dar
    return Ficha.HABIL.filter(([k])=>(p.todas?f.habil[k]!==2:(f.habil[k]===1||nuevas.has(k))&&f.habil[k]!==2)&&(!p.de||p.de.includes(k))).map(([k])=>({v:k,n:T(Ficha.HAB_NOM[k]),x:''}));}
  if(p.t==='habdote')return Ficha.HABIL.filter(([k])=>(p.de||[]).includes(k)&&f.habil[k]!==2).map(([k])=>({v:k,n:T(Ficha.HAB_NOM[k]),x:f.habil[k]?T('ya eres competente: ganas pericia'):T('ganas competencia')}));
  if(p.t==='idioma'){const ya=new Set(f.otras.idiomas.map(fold));return PJW_IDI_STD.concat(p.de==='estandar'?[]:PJW_IDI_RAROS).filter(i=>!ya.has(fold(i))).map(i=>({v:i,n:i,x:PJW_IDI_STD.includes(i)?'':T('inusual')}));}
  if(p.t==='herramienta'){const ya=new Set(f.otras.herramientas.map(fold)),C=PJW_HERR_CAT[p.cat]||PJW_HERR_CAT.artesano;return C.pool.filter(i=>!ya.has(fold(i))).map(i=>({v:i,n:i,x:''}));}
  if(p.t==='maestria'){const ya=new Set([...(f.maestrias||[]),...Object.entries(L.pick||{}).filter(([k])=>k!==p.id&&/^(maestria|dote\.mae)/.test(k)).flatMap(([,v])=>v)].map(fold));   // tipos de arma con maestría que aún no domina
    const dd=pjDatosClase()||{};
    return [...new Map(compList('objetos').filter(x=>x.arma&&x.arma.mae&&Ficha.armaCompetente(f,dd,x.arma,x.n)&&!(p.melee&&x.arma.dist)&&!ya.has(fold(x.n))).map(x=>[fold(x.n),x])).values()].sort((a,b)=>a.n.localeCompare(b.n,'es')).map(x=>({v:x.n,n:x.n,x:x.arma.mae}));}
  if(p.t==='dotecar')return (p.ops||[]).map(a=>({v:a,n:T(ABN[a]),x:f.car[a]+' → '+Math.min(p.tope||20,f.car[a]+1)}));
  if(p.t==='dotelem')return (p.ops||[]).map(o=>({v:o,n:o,x:''}));
  if(p.t==='estilo'){let ds=[];try{ds=compList('dotes');}catch{}const cl=Object.keys(Ficha.clases(f)).concat(L.c||[]);
    return ds.filter(d=>fold(d.cat||'')==='estilo de combate').map(d=>d.n).concat(p.dote||String(p.id).startsWith('dote.')?[]:Object.values(Ficha.ESTILO_TRUCOS).filter(x=>cl.includes(x.c)).map(x=>x.n)).filter((n,i,A)=>A.indexOf(n)===i&&!tiene.has(fold(n))).map(n=>({v:n,n,x:''}));}   // el explorador y el paladín tienen además el suyo, con dos trucos
  return [];
}
/* La dote que se elige en vez de subir características: solo salen las que cumple (nivel, características, rasgos), con lo que cada una sube; lo que pide además (habilidad, conjuros…) sale debajo, en «Elige ahora». */
function pjLvDoteHTML(f){
  const L=pjLvl,cat=pjLvDotes();
  if(!cat.length)return '<label>'+esc(T('Dote'))+'<input data-pjl="dote" value="'+esc(L.dote)+'" maxlength="60"></label><p class="pcsub">'+esc(T('Sin las dotes del Manual del Jugador no puedo comprobar requisitos ni efectos: se anota la dote tal cual.'))+'</p>';
  let dd=null;try{dd=pjDatosClase();}catch{}
  const el=Ficha.dotesElegibles(f,cat,dd,Ficha.nivel(f)+1),sel=el.find(d=>fold(d.n)===fold(L.dote)),x=sel&&cat.find(y=>fold(y.n||'')===fold(sel.n)),
    res=x?String(x.d||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim():'';
  return '<label>'+esc(T('Dote'))+'<select data-pjl="dote"><option value="">—</option>'+el.map(d=>'<option value="'+esc(d.n)+'"'+(fold(d.n)===fold(L.dote)?' selected':'')+'>'+esc(d.n)+(fold(d.cat||'')==='don epico'?' · '+esc(T('Don épico')):'')+(d.ab.length&&d.ab.length<6?' (+1 '+esc(d.ab.map(a=>T(ABN[a])).join(' / '))+')':d.ab.length?' (+1 '+esc(T('a tu elección'))+')':'')+'</option>').join('')+'</select></label>'
    +(sel?'<small class="pcsub noi18n">'+(sel.req?esc(sel.req)+'. ':'')+esc(res.length>420?res.slice(0,400)+'…':res)+'</small>':'<small class="pcsub">'+esc(T('Solo salen las dotes que cumples. Cada una sube una característica en 1 y puede pedirte más elecciones.'))+'</small>');
}
const PJLV_TIT={habilidad:'Habilidad',idioma:'Idiomas',herramienta:'Herramientas',maestria:'Maestría con armas',habdote:'Habilidad',dotecar:'Característica',dotelem:'Tipo de daño',dotelista:'Elección',habherr:'Habilidades o herramientas',lista:'Opciones',arcanum:'Arcanum místico',truco:'Truco nuevo',conjuro:'Conjuro nuevo',libro:'Conjuros para tu libro',formas:'Formas de Forma salvaje',pericia:'Pericia',estilo:'Estilo de combate',libroSp:'Conjuros de tu libro',doteorigen:'Dote de origen',salva:'Salvación',trucos:'Truco nuevo',preparados:'Conjuro nuevo'};
function pjLvPideHTML(f,p){
  const L=pjLvl,ab=(id,sel)=>'<select data-pjl="'+id+'" aria-label="'+esc(T('Característica'))+'">'+Ficha.AB.map(a=>'<option value="'+a+'"'+(a===sel?' selected':'')+'>'+esc(T(ABN[a]))+'</option>').join('')+'</select>';
  const fs=(t,h)=>'<fieldset style="'+PJLV_FS+'"><legend>'+esc(t)+'</legend>'+h+'</fieldset>';
  if(p.t==='subclase')return fs(T('Subclase'),'<label>'+esc(T('Elige tu subclase'))+'<select data-pjl="sub"><option value="">—</option>'+(p.ops||[]).map(x=>'<option value="'+esc(x)+'"'+(L.sub===x?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>');
  if(p.t==='opcion')return fs(T(p.tit||p.et||'Opción del rasgo'),'<label><select data-pjleleg="'+esc(p.oid)+'"><option value="">—</option>'+(p.ops||[]).map(o=>'<option value="'+esc(o.v)+'"'+((L.eleg||{})[p.oid]===o.v?' selected':'')+'>'+esc(o.n)+'</option>').join('')+'</select></label>');
  if(p.t==='mejora')return fs(T('Mejora de característica o dote'),'<label>'+esc(T('Elige'))+'<select data-pjl="modo"><option value="2"'+(L.modo==='2'?' selected':'')+'>+2 '+esc(T('a una característica'))+'</option><option value="11"'+(L.modo==='11'?' selected':'')+'>+1 '+esc(T('a dos características'))+'</option><option value="dote"'+(L.modo==='dote'?' selected':'')+'>'+esc(T('Una dote'))+'</option></select></label>'
     +(L.modo==='2'?'<div class="row">'+ab('a1',L.a1)+'</div>':L.modo==='11'?'<div class="row">'+ab('a1',L.a1)+ab('a2',L.a2)+'</div>':pjLvDoteHTML(f)));
  const cand=pjLvCand(f,p),got=(L.pick||{})[p.id]||[],hecho=got.filter(Boolean).length,tit=T(p.tit||PJLV_TIT[p.t]||'Elección')+' ('+hecho+'/'+p.n+')'+(p.opc?' · '+T('opcional'):'');
  if(['formas','pericia','habilidad','habherr','lista','idioma','herramienta','maestria','habdote'].includes(p.t)||(p.t==='estilo'&&p.n>1))
    return fs(tit,(p.t==='formas'?'<p class="pcsub">'+esc(T('Bestias de VD'))+' '+esc(p.vd<1&&p.vd>0?'1/'+Math.round(1/p.vd):String(p.vd))+' '+esc(T('o menos'))+(p.vuelo?'':', '+esc(T('sin velocidad de vuelo')))+'. '+esc(T('Podrás sustituir una tras cada descanso largo.'))+'</p>'+(p.sug?'<div class="pjrow" style="gap:6px;align-items:center"><span class="pcsub">'+esc(T('Sugeridas'))+':</span>'+p.sug.map(n=>'<span class="pjtag noi18n">'+esc(n)+'</span>').join(' ')+'<button type="button" class="btn sm" data-act="pjlvsug" data-id="'+esc(p.id)+'">'+esc(T('Marcar sugeridas'))+'</button></div>':'')+(p.opc?'<p class="pcsub">'+esc(T('No es obligatorio: lo que dejes sin elegir queda pendiente en «Decisiones».'))+'</p>':''):'')
      +(cand.length?'<div class="pjlv-g">'+cand.map(c=>'<label><input type="checkbox" data-pjlchk="'+esc(p.id)+'" value="'+esc(c.v)+'"'+(got.includes(c.v)?' checked':'')+(!got.includes(c.v)&&hecho>=p.n?' disabled':'')+'><span class="noi18n">'+esc(c.n)+'</span>'+(c.x?'<small>'+esc(c.x)+'</small>':'')+'</label>').join('')+'</div>':'<p class="pcsub">'+esc(T('No hay candidatos en tus módulos: importa el libro que los trae.'))+'</p>'));
  if(['estilo','dotecar','dotelem','dotelista','libroSp','doteorigen','salva'].includes(p.t))return fs(tit,cand.length?Array.from({length:p.n},(_,i)=>'<label><select data-pjlpick="'+esc(p.id)+'" data-i="'+i+'" aria-label="'+esc(tit)+'"><option value="">—</option>'+cand.map(c=>'<option value="'+esc(c.v)+'"'+(got[i]===c.v?' selected':'')+(got.includes(c.v)&&got[i]!==c.v?' disabled':'')+'>'+esc(c.n)+'</option>').join('')+'</select></label>').join(''):'<p class="pcsub">'+esc(T(p.t==='libroSp'?'En tu libro no hay ninguno de ese nivel que cumpla los requisitos: añádelo antes entre los conjuros del nivel.':'No hay candidatos en tus módulos: importa el libro que los trae.'))+'</p>');
  // conjuros y trucos: tantos campos como pida el nivel, con la lista de la clase
  const dl='<datalist id="pjlv-dl-'+esc(p.id)+'">'+cand.map(c=>'<option value="'+esc(c.v)+'">'+esc(c.x)+'</option>').join('')+'</datalist>';
  return fs(tit,(p.libre?'<p class="pcsub">'+esc(T(p.libre===1?'Uno de los que ya habías elegido pasa a estar siempre preparado y no cuenta: elige otro.':'Algunos de los que ya habías elegido pasan a estar siempre preparados y no cuentan: elige otros.'))+'</p>':'')+Array.from({length:p.n},(_,i)=>'<input data-pjlpick="'+esc(p.id)+'" data-i="'+i+'" list="pjlv-dl-'+esc(p.id)+'" maxlength="60" value="'+esc(got[i]||'')+'" placeholder="'+esc(T('Busca un conjuro'))+(p.cls==='*'?'':' '+esc(T('de'))+' '+esc([].concat(p.cls).join(' / ')))+'" aria-label="'+esc(T(PJLV_TIT[p.t]))+'">').join('')+dl);
}
/* lo que da el nivel, en lenguaje llano */
function pjLvDaHTML(nd){
  const fila=(t,h)=>'<div class="pjrow" style="gap:6px;align-items:baseline"><b>'+esc(T(t))+':</b> '+h+'</div>',tag=x=>'<span class="pjtag noi18n">'+esc(x)+'</span>',v=x=>x==null?'—':String(x);
  const recN=new Set(nd.recursos.map(r=>fold(r.n)));let h='';
  if(nd.rasgos.length)h+=fila('Rasgos nuevos',nd.rasgos.map(tag).join(' '));
  const tabla=nd.cambia.filter(c=>!recN.has(fold(c.n)));if(tabla.length)h+=fila('Tabla de la clase',tabla.map(c=>tag(c.n+': '+v(c.de)+' → '+v(c.a))).join(' '));
  if(nd.recursos.length)h+=fila('Recursos',nd.recursos.map(r=>tag(r.n+': '+r.de+' → '+r.a+' '+T(r.a===1?'uso':'usos')+' · '+T(r.rec==='corto'?'descanso corto':'descanso largo'))).join(' '));
  if(nd.espacios){const a=nd.espacios.antes,d=nd.espacios.despues,L=[];for(let i=0;i<Math.max(a.length,d.length);i++)if((a[i]||0)!==(d[i]||0))L.push(T('Nivel')+' '+(i+1)+': '+(a[i]||0)+' → '+(d[i]||0));
    if(nd.espacios.pacto)L.push(T('Pacto')+': '+nd.espacios.pacto.n+' × '+T('nivel')+' '+nd.espacios.pacto.nv);if(L.length)h+=fila('Espacios de conjuro',L.map(tag).join(' '));}
  if(nd.especie&&nd.especie.length)h+=fila('De tu especie',nd.especie.map(x=>tag(x.n+(x.cj.length?' ('+x.cj.join(', ')+')':''))).join(' '));
  for(const g of nd.da)if(g.t==='comp'){const Ls=[];if(g.salvac&&g.salvac.length)Ls.push(T('Salvaciones')+': '+g.salvac.map(a=>T(ABN[a])).join(', '));
    if(g.habil==='todas')Ls.push(T('todas las habilidades'));else if(g.habil&&g.habil.length)Ls.push(g.habil.map(k=>T(Ficha.HAB_NOM[k])).join(', '));
    if(g.peri&&g.peri.length)Ls.push(T('Pericia')+': '+g.peri.map(k=>T(Ficha.HAB_NOM[k])).join(', '));
    for(const [k,l] of Object.entries(g.otras||{}))Ls.push(T(PJ_LISTA[k])+': '+l.join(', '));
    h+=fila('Competencias nuevas',Ls.map(tag).join(' '));}
  for(const g of nd.da){if(g.t==='car')h+=fila('Características',g.car.map(a=>tag(T(ABN[a])+' +'+g.n+' ('+T('hasta')+' '+(g.tope||20)+')')).join(' '));if(g.t==='listas')h+=fila('Puedes elegir también conjuros de',g.cls.map(tag).join(' '));}
  for(const g of nd.da)if(g.t==='cj')h+=fila('Siempre preparados',g.l.map(([n])=>tag(n)).join(' ')+(g.via?' <small class="pcsub">'+esc(T('vía'))+' '+esc(g.via)+'</small>':''));
  return h?'<div style="display:grid;gap:6px">'+h+'</div>':'<p class="pcsub">'+esc(T('Este nivel no cambia nada en la tabla de la clase.'))+'</p>';
}
function pjLevelHTML(){
  const s=pjGet(pjSel);if(!s)return '';const f=s.f,L=pjLvl;L.eleg=L.eleg||{};L.pick=L.pick||{};
  const nc=Ficha.nivelClase(f,L.c)+1,C=Ficha.CLASES[L.c],media=Math.floor(C.d/2)+1,con=Ficha.mod(f.car.con),nd=pjLvND();
  const camp=s.lista==='campana'?{criterio:pjCriterio()}:null,puede=Ficha.puedeSubir(f,camp);
  L.hp=L.pgm==='dado'?(+L.tirada||0):media;
  const falta=(nd?Ficha.nivelFalta(nd,pjLvSel()):[]).filter(id=>id!=='mejora'),mej=nd?nd.pide.some(p=>p.t==='mejora'):([4,8,12,16,19].includes(nc)||(C.mej||[]).includes(nc));
  const dado=L.pgm==='dado',hpOk=L.hp>=1&&L.hp<=C.d,mejOk=!mej||L.modo!=='dote'||!!(L.dote||'').trim();
  let h='<p class="pcsub">'+esc(T('Nivel'))+' '+(Ficha.nivel(f)+1)+' · '+esc(T(CLSN[L.c]))+' '+nc+'</p>'
   +(puede.ok?'':'<p class="pjlock">'+esc(T(PJERR[puede.error]||'No se puede subir'))+'</p>')
   +'<fieldset style="'+PJLV_FS+'"><legend>'+esc(T('Puntos de golpe'))+' (d'+C.d+')</legend><div class="pjlv-pg">'
   +'<label class="pjlv-op"><input type="radio" name="pjlv-pgm" data-pjl="pgm" value="fijo"'+(dado?'':' checked')+'><span class="pjlv-c"><b>'+esc(T('Valor fijo'))+'</b><span class="pjlv-n">'+Math.max(1,media+con)+' <small>PG</small></span><small>'+media+' '+pjSgn(con)+' '+esc(T('Con'))+'</small></span></label>'
   +'<label class="pjlv-op"><input type="radio" name="pjlv-pgm" data-pjl="pgm" value="dado"'+(dado?' checked':'')+'><span class="pjlv-c"><b>'+esc(T('Tirar d'))+C.d+'</b><span class="pjlv-tir"><input type="number" data-pjl="tirada" min="1" max="'+C.d+'" value="'+esc(L.tirada||'')+'" aria-label="'+esc(T('Resultado del dado'))+'"><button type="button" class="btn sm" data-act="pjlvroll">'+esc(T('Tirar por mí'))+'</button></span>'
   +'<span class="pjlv-n">'+(hpOk?Math.max(1,L.hp+con):'—')+' <small>PG</small></span><small>'+(hpOk?L.hp:'?')+' '+pjSgn(con)+' '+esc(T('Con'))+'</small></span></label>'
   +'</div></fieldset>';
  if(nd)h+='<fieldset style="'+PJLV_FS+'"><legend>'+esc(T('Este nivel te da'))+'</legend>'+pjLvDaHTML(nd)+'</fieldset>';
  const ps=nd?nd.pide:(mej?[{id:'mejora',t:'mejora',n:1}]:[]);
  if(ps.length)h+='<h4 class="pjsubt">'+esc(T('Elige ahora'))+'</h4>'+ps.map(p=>pjLvPideHTML(f,p)).join('');
  if(!nd)h+='<p class="pcsub">'+esc(T('Sin los datos de la clase (importa el Manual del Jugador) no puedo detectar lo que da este nivel: solo se sube el nivel y se aplican los PG.'))+'</p>';
  const listo=puede.ok&&hpOk&&mejOk&&!falta.length;
  return h+(!listo&&puede.ok?'<p class="pcsub pjlv-falta">'+esc(!hpOk?T('Falta el resultado de los PG.'):falta.length?T('Faltan decisiones por completar: ')+falta.map(id=>{const q=nd&&nd.pide.find(x=>x.id===id);return T((q&&q.tit)||PJLV_TIT[id.replace(/[#:].*$/,'')]||(id==='subclase'?'Subclase':'Opción del rasgo'));}).join(', ')+'.':T('Falta elegir la dote.')):'')
   +'<div class="pjrow"><button type="button" class="btn primary" data-act="pjlvgo"'+(listo?'':' disabled')+'>'+esc(T('Subir'))+'</button><button type="button" class="btn ghost" data-act="pjclose">'+esc(T('Cancelar'))+'</button></div>';
}
function pjLevelAbrir(){
  const s=pjGet(pjSel);if(!s)return;const f=s.f,c=f.niveles.length?f.niveles[0].c:'guerrero';   // de momento no se multiclasea: siempre sube la clase del personaje
  _set_pjLvl({c,pgm:'fijo',tirada:'',hp:Math.floor(Ficha.CLASES[c].d/2)+1,modo:'2',a1:'fue',a2:'des',dote:'',sub:'',eleg:{},pick:{}});
  if(grVistaPuede()){grVistaAbre('nivel',T('Subida de nivel'),T('Puntos de golpe, lo que da el nivel y lo que eliges'),'[data-act="pjlevel"]');return;}   // Grimorio (encargo G): página del libro
  _set_pjModo('nivel');pjModal(T('Subir de nivel'),pjLevelHTML());
}
function pjExportHTML(){
  const s=pjGet(pjSel);if(!s)return '';const o=pjExp;
  return '<div class="row"><label>'+esc(T('Idioma'))+'<select data-pjx="idioma">'+[['es','Español'],['en','English'],['fr','Français'],['pt','Português'],['it','Italiano'],['de','Deutsch']].map(([k,l])=>'<option value="'+k+'"'+(o.idioma===k?' selected':'')+'>'+l+'</option>').join('')+'</select></label>'
   +'<label>'+esc(T('Formato'))+'<select data-pjx="formato"><option value="md"'+(o.formato==='md'?' selected':'')+'>Markdown</option><option value="json"'+(o.formato==='json'?' selected':'')+'>JSON ('+esc(T('para importar'))+')</option></select></label>'
   +(o.formato==='json'?'<label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" data-pjx="registro"'+(o.registro?' checked':'')+'> '+esc(T('Incluir el registro de cambios'))+'</label>':'')+'</div>'
   +'<textarea readonly id="pjx-txt" aria-label="'+esc(T('Exportar'))+'">'+esc(Ficha.exportar(s.f,o))+'</textarea>'
   +'<div class="pjrow"><button type="button" class="btn primary" data-act="pjcopy">'+esc(T('Copiar'))+'</button><button type="button" class="btn" data-act="pjdl">'+esc(T('Descargar'))+'</button><button type="button" class="btn" data-act="pjprint">'+esc(T('Hoja en PDF'))+'…</button></div>';
}
var pjExp={idioma:'es',formato:'md',registro:false};
function pjImportHTML(){
  return '<p class="pcsub">'+esc(T('Pega el JSON de un personaje exportado (de aquí o de Roliando) o elige el archivo. Siempre entra como personaje libre.'))+'</p><input type="file" id="pji-file" accept=".json,application/json"><textarea id="pji-txt" aria-label="JSON"></textarea><div class="pjrow"><button type="button" class="btn primary" data-act="pjimpgo">'+esc(T('Importar'))+'</button><button type="button" class="btn ghost" data-act="pjclose">'+esc(T('Cancelar'))+'</button></div>';
}
function pjNuevaCopia(f,extra){return Ficha.norm({...JSON.parse(JSON.stringify(f)),id:'',registro:[],dm:[],...extra});}
// ---- eventos
document.addEventListener('change',e=>{
  const el=e.target;if(!el.closest)return;
  if(el.closest('#view-personajes')&&!el.closest('#grv')){   // la página del Grimorio (encargo G) lleva los controles del diálogo: van con los suyos
    if(el.closest('.pjsheet')&&!el.closest('.pjpan[data-p="dm"]')&&pjSel){const s=pjGet(pjSel);if(s&&Ficha.muerto(s.f)){pjRender();return;}}   // muerto: la ficha no admite cambios
    if(el.dataset.pjf!==undefined){const s=pjGet(pjSel);if(s)pjCommit(Ficha.editar(s.f,el.dataset.pjf,el.value,pjCtx()),s);}
    else if(el.dataset.pjcfg!==undefined){pjCfgSet({criterio:el.value==='xp'?'xp':'hito'});pjRender();}
    else if(el.dataset.pjperm!==undefined){if(Object.hasOwn(Ficha.POLITICAS_DEFECTO,el.dataset.pjperm)&&Ficha.POLITICAS.includes(el.value))pjCfgSet({permisos:{...pjPoliticas(),[el.dataset.pjperm]:el.value}});pjRender();}
    else if(el.id==='pj-rol'||el.dataset.pjrol!==undefined){_set_PJROL(Store.campaigns.rol()==='jugador'||el.value==='jugador'?'jugador':'dm');try{Store.root.set('pj-rol:'+Store.campaigns.active(),PJROL);}catch{}pjRender();}
    else if(el.dataset.pjspprep!==undefined){const s=pjGet(pjSel);if(s&&!pjCommit(Ficha.conjuroPreparar(s.f,el.dataset.n,el.checked,pjDatosClase()||{}),s))el.checked=!el.checked;}
    else if(el.dataset.pjmf!==undefined){const s=pjGet(pjSel);if(s&&!pjCommit(Ficha.monturaEditar(s.f,el.dataset.id,el.dataset.pjmf,el.value),s))pjRender();}
    else if(el.dataset.pjmimg){const fl=el.files&&el.files[0],id=el.dataset.pjmimg;el.value='';if(fl)pjRetFile(fl,'img').then(u=>{if(!u)return;const s=pjGet(pjSel);if(s)pjCommit(Ficha.monturaImg(s.f,id,u),s);});}
    else if(el.dataset.pjret){const [k,t]=el.dataset.pjret.split('|'),fl=el.files&&el.files[0];el.value='';if(fl)pjRetFile(fl,t).then(u=>{if(!u)return;const s=pjGet(pjSel);if(!s)return;const r=Ficha.retratoSet(s.f,k,t,u);if(r.ok)pjCommit(r,s);else toast(T('La imagen es demasiado grande'));});}
    else if(el.dataset.pjsub){const s=pjGet(pjSel);if(!s)return;const r=Ficha.editar(s.f,'subclase',el.value,pjCtx());if(r.ok)r.f=pjRasgosNivel(r.f);pjCommit(r,s);}
    else if(el.dataset.pjchk==='insp'){const s=pjGet(pjSel);if(s)pjCommit(Ficha.editar(s.f,'insp',el.checked,pjCtx()),s);}
    else if(el.dataset.pjinven!==undefined){const s=pjGet(pjSel),cn=s&&s.f.inventario.find(x=>x.id===el.value),d=cn&&pjContDe(cn);   // guardar un objeto en un contenedor (o sacarlo)
      if(s&&!pjCommit(Ficha.invGuardar(s.f,el.dataset.pjinven,el.value,{peso:i=>{const p=objPeso(compFind('objetos',i.n));return p!=null?p:i.peso;},cap:d?d.cap:0}),s))pjRender();}
    else if(el.dataset.pjinvm==='mae'){const s=pjGet(pjSel),it=s&&s.f.inventario.find(x=>x.id===el.dataset.id);if(it&&!pjCommit(Ficha.maestriaSet(s.f,it.n,el.checked,pjMaesCupo(s.f)),s)){el.checked=!el.checked;}}
    else if(el.dataset.pjinvm){const s=pjGet(pjSel);if(s&&!pjCommit(Ficha.invMarcar(s.f,el.dataset.id,el.dataset.pjinvm,el.checked),s)){el.checked=!el.checked;toast(T('No puedes sintonizar más objetos')+' ('+T('máximo')+' '+Ficha.sintonia(s.f).max+')');}}
    else if(el.dataset.pjinvc!==undefined){const s=pjGet(pjSel),it=s&&s.f.inventario.find(x=>x.id===el.dataset.pjinvc),c=it&&pjInvCont(it);if(c)pjCommit(Ficha.invContenido(s.f,it.id,el.value,c.cap),s);}
    else if(el.dataset.pjinvord!==undefined){pjInvOrdSet(el.value);pjRender();}
    else if(el.dataset.pjinvq!==undefined){const s=pjGet(pjSel);if(s)pjCommit(Ficha.invCantidad(s.f,el.dataset.pjinvq,el.value),s);}
  }else if(el.closest('#pjmodal')||el.closest('#grv')){
    if(el.dataset.pjl!==undefined&&pjLvl){const k=el.dataset.pjl;
      if(k==='c'){pjLvl.c=el.value;pjLvl.sub='';pjLvl.eleg={};pjLvl.pick={};pjmPinta(pjLevelHTML());}
      else if(['modo','pgm','tirada','sub','dote'].includes(k)){pjLvl[k]=el.value;if(k==='tirada')pjLvl.pgm='dado';if(k==='sub'){pjLvl.eleg={};pjLvl.pick={};}if(k==='modo'||k==='dote')pjLvLimpiaDote();pjmPinta(pjLevelHTML());}else pjLvl[k]=el.value;}
    else if(el.dataset.pjleleg!==undefined&&pjLvl){pjLvl.eleg=pjLvl.eleg||{};if(el.value)pjLvl.eleg[el.dataset.pjleleg]=el.value;else delete pjLvl.eleg[el.dataset.pjleleg];pjLvl.pick={};pjmPinta(pjLevelHTML());}   // otra opción cambia lo que da el nivel
    else if(el.dataset.pjlpick!==undefined&&pjLvl){const a=(pjLvl.pick[el.dataset.pjlpick]=pjLvl.pick[el.dataset.pjlpick]||[]);a[+el.dataset.i||0]=el.value.trim();if(el.dataset.pjlpick==='estilo')delete pjLvl.pick['estilo.tr'];if(el.dataset.pjlpick==='dote.lista'){delete pjLvl.pick['dote.tr'];delete pjLvl.pick['dote.cj'];}   // otra lista: se eligen otra vez sus conjuros
      pjLvl.pick[el.dataset.pjlpick]=a.map(x=>x||'');pjLvPoda();pjmPinta(pjLevelHTML());}
    else if(el.dataset.pjlchk!==undefined&&pjLvl){const k=el.dataset.pjlchk,a=(pjLvl.pick[k]||[]).filter(x=>x!==el.value);if(el.checked)a.push(el.value);pjLvl.pick[k]=a;pjLvPoda();pjmPinta(pjLevelHTML());}
    else if(el.dataset.pjspprep!==undefined){const s=pjGet(pjSel);if(s&&!pjCommit(Ficha.conjuroPreparar(s.f,el.dataset.n,el.checked,pjDatosClase()||{}),s))el.checked=!el.checked;}   // casillas «Preparado» del asistente de decisiones
    else if(el.dataset.pjx!==undefined){const k=el.dataset.pjx;pjExp[k]=el.type==='checkbox'?el.checked:el.value;$('#pjm-body').innerHTML=pjExportHTML();}
    else if(el.id==='pji-file'&&el.files&&el.files[0]){const r=new FileReader();r.onload=()=>{$('#pji-txt').value=String(r.result||'').slice(0,2e6);};r.readAsText(el.files[0]);}
  }
});
document.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.pjw)pjwCambio(e.target);});
document.addEventListener('input',e=>{const el=e.target,k=el.dataset&&el.dataset.pjw;if(PJW&&k&&['nombre','lugar','personalidad','ideales','vinculos','defectos','historia'].includes(k))PJW[k]=el.value.slice(0,k==='nombre'?80:k==='lugar'?200:3000);});
export function _set_pjIncSalta(v){return pjIncSalta=v;}
export {pjModal,pjCerrar,pjFin,pjmPinta,PJ_DEC,PJ_DEC_CJ,pjDecTope,pjN1Faltan,PJ_DEC_LISTA,pjListaPide,pjListaSale,pjGuardaPool,pjEstilosDe,pjDecConjHTML,pjRecEspHTML,pjFaltanPool,pjDecPantalla,pjDecPend,pjDecHTML,pjDecAbrir,pjDecRefrescar,pjIncSalta,pjInconsc,pjInconscPagina,pjIncRes,pjIncHTML,pjIncSaltaAviso,pjMuerteCircHTML,PJLV_FS,pjLvDotes,pjLvSel,pjLvLimpiaDote,pjLvND,pjLvTruco,pjReplicaComunes,pjLvCand,pjLvDoteHTML,PJLV_TIT,pjLvPideHTML,pjLvDaHTML,pjLevelHTML,pjLevelAbrir,pjExportHTML,pjExp,pjImportHTML,pjNuevaCopia};
