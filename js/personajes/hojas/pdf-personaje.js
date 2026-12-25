/* La ventana «PDF del personaje»: elegir la versión (oficial, avanzada o las cartas de conjuro), el fondo y las hojas, verla antes e imprimirla. En la app de escritorio, además, se guarda directamente en un PDF. */
import {$,esc} from '../../nucleo/utilidades-iniciales.js';
import {prtHoja,prtImprimir,prtImprimirSombra,prtDocPDF,prtVista,prtVistaCierra} from '../../nucleo/impresion.js';
import {toast} from '../../combate/combate.js';

const A=()=>window.__AppShell&&window.__AppShell.pdf;
const OP={version:'oficial',fondo:'pergamino',tam:'naipe',quitadas:new Set(),puestas:new Set(),soloPreparados:false};   // lo elegido, mientras la app siga abierta
const RADIOS={'pdf-v':'version','pdf-f':'fondo','pdf-t':'tam'},TITULO={oficial:'Hoja de personaje',avanzada:'Hoja avanzada',cartas:'Cartas de conjuro'};
let ficha=null,hecho=null;   // hecho: la última hoja compuesta (avanzada o cartas), la que se está viendo
const lanzador=f=>{const e=Ficha.espacios(f);return f.conjuros.length>0&&!!(Ficha.magia(f)||e.nivelCaster>0||e.pact);};
const version=()=>OP.version==='cartas'&&!lanzador(ficha)?'oficial':OP.version;   // si lo último fueron las cartas y este personaje no tiene, la de siempre
const nombre=()=>(ficha.nombre||'Personaje')+' - '+TITULO[version()];
const oficial=()=>'<section class="prts">'+prtHoja(ficha)+'</section>';
const docAvanzada=(r,vista)=>'<!doctype html><html lang="es"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\';style-src \'unsafe-inline\';img-src data:;font-src data:"><title>'+esc(nombre())+'</title><style>'
  +(r.fuentes+r.css).replace(/<\/style/gi,'<\\/style')+'\n@page{size:A4 portrait;margin:0}html,body{margin:0;padding:0}'+(vista?'body{background:#6b6b6b;padding:14px 0}.ha-p{margin:0 auto 14px;box-shadow:0 2px 14px #0006}':'')+'</style></head><body>'+r.cuerpo+'</body></html>';
const radio=(n,v,l,sub)=>'<label class="chk"><input type="radio" name="'+n+'" value="'+v+'"'+((n==='pdf-v'?version():OP[RADIOS[n]])===v?' checked':'')+'><span>'+esc(l)+(sub?' <span class="pcsub">'+esc(sub)+'</span>':'')+'</span></label>';
const grupo=(l,h)=>'<fieldset><legend>'+l+'</legend>'+h+'</fieldset>';
const casPrep=l=>'<label class="chk"><input type="checkbox" id="pdf-prep"'+(OP.soloPreparados?' checked':'')+'><span>'+l+'</span></label>';
const marcada=s=>s.on?!OP.quitadas.has(s.id):OP.puestas.has(s.id);
function opcionesHTML(){
  const v=version();
  if(v==='oficial')return '<p class="pcsub">La hoja de siempre, en dos páginas A4. Los rasgos van solo por su nombre y por niveles; detrás, unas páginas con los rasgos, el trasfondo y las dotes desarrollados.</p>';
  if(v==='cartas')return '<p class="pcsub">Una carta por conjuro, de los trucos a los de nivel más alto, con marcas para cortar la hoja con regla. Si un texto no cabe, sigue en la carta siguiente.</p>'
    +grupo('Tamaño',radio('pdf-t','naipe','Naipe, 63 × 88 mm','(9 por página, para fundas)')+radio('pdf-t','grande','Grande, 82 × 114,5 mm','(4 por página)'))
    +grupo('Fondo de las cartas',radio('pdf-f','pergamino','Cuero y pergamino, a color')+radio('pdf-f','blanco','Blanco','(gasta menos tinta)'))+grupo('Conjuros',casPrep('Solo trucos y conjuros preparados'));
  return grupo('Fondo',radio('pdf-f','pergamino','Pergamino, a color')+radio('pdf-f','blanco','Blanco','(gasta menos tinta)'))+'<div id="pdf-secs"></div>';
}
/* las hojas que tiene este personaje: se saben al cargar el módulo de la avanzada */
const seccionesHTML=S=>grupo('Hojas',S.map(s=>'<label class="chk"><input type="checkbox" data-pdfsec="'+esc(s.id)+'"'+(marcada(s)?' checked':'')+'><span>'+esc(s.nombre)+'</span></label>').join('')+(S.some(s=>s.id==='cartas')?casPrep('En las cartas, solo los conjuros preparados'):''));
function panel(){
  return grupo('Versión',radio('pdf-v','oficial','Oficial','(dos páginas y sus textos)')+radio('pdf-v','avanzada','Avanzada','(cuaderno completo)')+(lanzador(ficha)?radio('pdf-v','cartas','Cartas de conjuro','(para recortar)'):''))+'<div id="pdf-op">'+opcionesHTML()+'</div>'
    +'<div class="prtpie"><p class="pcsub" id="pdf-est" role="status"></p><div class="inline">'+(A()?'<button type="button" class="btn primary" data-act="pdfguarda">Guardar PDF…</button><button type="button" class="btn" data-act="pdfimprime">Imprimir</button>':'<button type="button" class="btn primary" data-act="pdfimprime">Imprimir o guardar PDF</button>')
    +'<button type="button" class="btn ghost" data-act="prtvclose">Cancelar</button></div></div>'+(A()?'':'<p class="pcsub">Para guardarla, elige «Guardar como PDF» como impresora, en tamaño A4 y sin ajustar a la página.</p>');
}
/* el estado bajo las opciones y si ya se puede imprimir. Los botones no se desactivan del todo para no perder el foco del teclado */
function est(t,lista=true){const e=$('#pdf-est');if(e)e.textContent=t;for(const b of document.querySelectorAll('#prtprev :is([data-act="pdfimprime"],[data-act="pdfguarda"])'))b.setAttribute('aria-disabled',String(!lista));}
async function compone(v,f,vale){
  const m=await import('./hoja-avanzada.js'),op={fondo:OP.fondo,soloPreparados:OP.soloPreparados};
  if(v==='cartas')return m.hojaCartas(f,{...op,tam:OP.tam});
  const S=m.seccionesDe((await import('./hoja-datos.js')).hojaDatos(f)),c=$('#pdf-secs');
  if(vale()&&c&&!c.firstChild)c.innerHTML=seccionesHTML(S);
  return m.hojaAvanzada(f,{...op,elegidas:new Set(S.filter(marcada).map(s=>s.id))});
}
/* Lo que pide la vista previa: el HTML de siempre en la oficial o el documento suelto en las otras. Se compone de una en una (el medidor de páginas es único) y, si mientras tanto se cambia algo, solo la última */
let turno=0,cola=Promise.resolve();
function genera(){
  const t=++turno,f=ficha,v=version(),vale=()=>t===turno;hecho=null;
  if(v==='oficial'){est('');return oficial();}
  est('Componiendo las páginas…',false);
  return cola=cola.then(async()=>{
    if(!vale())return '';
    try{
      const r=await compone(v,f,vale);if(!vale())return '';
      if(!r.n){est(v==='cartas'?'No hay ningún conjuro preparado.':'Marca al menos una hoja.',false);return '';}
      hecho=r;est(r.n+(r.n===1?' página A4':' páginas A4'));return {doc:docAvanzada(r,true)};
    }catch(e){console.warn('hoja avanzada',e);if(vale())est('No se han podido componer las páginas. Vuelve a intentarlo.',false);return '';}
  });
}
function cambia(e){
  const t=e.target;if(!ficha||!t.closest('#prtprev'))return;
  if(RADIOS[t.name]){OP[RADIOS[t.name]]=t.value;if(t.name==='pdf-v')$('#pdf-op').innerHTML=opcionesHTML();}
  else if(t.id==='pdf-prep')OP.soloPreparados=t.checked;
  else if(t.dataset.pdfsec){const id=t.dataset.pdfsec;(t.checked?OP.quitadas:OP.puestas).delete(id);(t.checked?OP.puestas:OP.quitadas).add(id);}
}
document.addEventListener('change',cambia,true);   // antes que el repintado de la vista previa
/* f: la ficha */
function pjVistaPDF(f){ficha=f;prtVista('PDF del personaje',panel(),genera,'Vista previa. Así saldrá en papel, en hojas A4.');}
async function pdfAccion(act,b){
  if(!ficha)return;
  const suelta=version()!=='oficial',r=hecho,n=nombre();
  if(suelta&&!r){toast(b.getAttribute('aria-disabled')==='true'&&$('#pdf-est').textContent||'Espera a que termine la vista previa');return;}
  if(act==='pdfimprime'){
    prtVistaCierra();
    if(suelta)prtImprimirSombra(r.cuerpo,r.css,n);else prtImprimir(oficial(),n,()=>{$('#printdoc').innerHTML='';});
    return;
  }
  b.disabled=true;est('Guardando el PDF…');let g=null;
  try{g=await A().guardar({html:suelta?docAvanzada(r,false):prtDocPDF(oficial(),n),secs:[],nombre:n});}catch(e){console.warn('pdf',e);}
  b.disabled=false;est('');
  if(g&&g.ok){prtVistaCierra();toast('PDF guardado: '+g.paginas+(g.paginas===1?' página':' páginas'),6000);}
  else if(!(g&&g.cancelado))est(g&&g.error==='abierto'?'No se ha podido guardar: ese PDF está abierto en otro programa. Ciérralo o elige otro nombre.':'No se ha podido crear el PDF. Vuelve a intentarlo.');
}
export {pjVistaPDF,pdfAccion};
