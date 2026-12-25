/* Los datos de un personaje, ya ordenados para imprimirlos: los usan la hoja oficial (prtHoja, js/nucleo/impresion.js) y la avanzada (hoja-avanzada.js). Aquí no se dibuja nada:
   solo se junta lo que dice la ficha con lo que explica el compendio. Los campos «html» ya van escapados y saneados; todo lo demás es texto y hay que escaparlo al pintarlo. */
import {esc} from '../../nucleo/utilidades-iniciales.js';
import {compFind,objDatos} from '../../compendio/bestiario.js';
import {compList} from '../../compendio/compendio.js';
import {fold,SPELLS} from '../../compendio/conjuros-datos.js';
import {separaPerfil} from '../../compendio/perfil-conjuro.js';
import {pjDatosClase,pjEq} from '../personajes-motor.js';
import {pjAtqMagicos,pjEspecieDe,pjRasNivel} from '../ficha-completa.js';
import {pjCls} from '../personajes.js';
import {pjPesoDe} from '../ficha-inventario.js';

const sg=n=>(n>=0?'+':'')+n;
const RECARGA={corto:'descanso corto',largo:'descanso largo',alba:'al alba'};
/* texto llano (una línea por párrafo, «- » = viñeta, **negrita**, «| a | b |» = fila de tabla, con cabecera si le sigue «| --- | --- |») → HTML */
function textoHTML(t){
  const L=String(t||'').split(/\n+/).map(x=>x.trim()).filter(Boolean),pinta=x=>esc(x).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
  const celdas=l=>/^\|.*\|$/.test(l||'')?l.slice(1,-1).split('|').map(c=>c.trim().replace(/^(\d+)–(\d+)$/,'$1\u2060–\u2060$2')):null,raya=l=>{const c=celdas(l);return !!c&&c.every(x=>/^:?-{3,}:?$/.test(x));};
  const fila=(c,k)=>'<tr>'+c.map(x=>'<'+k+'>'+pinta(x)+'</'+k+'>').join('')+'</tr>';
  let o='';
  for(let i=0;i<L.length;){
    if(/^[-•]\s+/.test(L[i])){o+='<ul>';for(;i<L.length&&/^[-•]\s+/.test(L[i]);i++)o+='<li>'+pinta(L[i].replace(/^[-•]\s+/,''))+'</li>';o+='</ul>';continue;}
    if(celdas(L[i])){const cab=raya(L[i+1])?celdas(L[i]):null;if(cab)i+=2;o+='<table>'+(cab?'<thead>'+fila(cab,'th')+'</thead>':'')+'<tbody>';for(;celdas(L[i])&&!raya(L[i+1]);i++)o+=fila(celdas(L[i]),'td');o+='</tbody></table>';continue;}   // otra cabecera = otra tabla
    o+='<p>'+pinta(L[i++])+'</p>';}
  return o;
}
/* HTML del compendio → solo párrafos, listas, tablas, negritas y cursivas, sin atributos (salvo colspan y rowspan). Los textos sin etiquetas pasan por textoHTML */
const DEJA=new Set(['P','B','I','EM','STRONG','UL','OL','LI','TABLE','CAPTION','THEAD','TBODY','TR','TH','TD','BR','H4','H5']),FUERA=new Set(['SCRIPT','STYLE','IMG','SVG','IFRAME','OBJECT','TEMPLATE']);
function limpiaHTML(h){
  h=String(h||'');if(!/<\w/.test(h))return textoHTML(h);
  const pinta=n=>[...n.childNodes].map(c=>{
    if(c.nodeType===3)return esc(c.nodeValue);
    if(c.nodeType!==1||FUERA.has(c.tagName.toUpperCase()))return '';
    const t=c.tagName.toUpperCase();if(!DEJA.has(t))return pinta(c);if(t==='BR')return '<br>';
    const at=['colspan','rowspan'].map(a=>/^\d{1,2}$/.test(c.getAttribute(a)||'')?' '+a+'="'+c.getAttribute(a)+'"':'').join(''),k=t.toLowerCase();
    return '<'+k+at+'>'+pinta(c)+'</'+k+'>';}).join('');
  return pinta(new DOMParser().parseFromString(h,'text/html').body);
}
/* las líneas «<p><b>Etiqueta:</b> valor</p>» de una ficha del compendio, aparte del resto del texto → {datos:[[etiqueta,valor]], html} */
function fichaHTML(h){
  const datos=[],html=limpiaHTML(h).replace(/<p><b>([^<:]{2,60}):<\/b>\s*([\s\S]*?)<\/p>/g,(m,l,v)=>{const d=new DOMParser().parseFromString(v,'text/html').body.textContent.replace(/\s+/g,' ').trim();if(d)datos.push([l,d]);return '';});
  return {datos,html};
}
const recTxt=q=>q.max+(q.max===1?' uso':' usos')+(RECARGA[q.rec]?' · '+RECARGA[q.rec]:'');

/* El texto entero de un rasgo. La ficha lo guarda cortado a 2000 caracteres y sin tablas: si es el del compendio, se toma de allí; si alguien lo ha escrito o cambiado a mano, vale el suyo */
const llano=t=>fold(String(t||'').replace(/<table[\s\S]*?<\/table>/gi,'').replace(/<[^>]+>|&\w+;/g,' ')).replace(/[^a-z0-9]+/g,'');   // solo letras y cifras: da igual con qué marcas esté escrito
function rasgoHTML(r,ops){
  const t=llano(r.txt),x=ops.find(o=>{const u=llano(o);return u&&(!t||u===t||r.txt.length>1900&&u.startsWith(t));});
  return x?limpiaHTML(x):textoHTML(r.txt);
}
/* Rasgos en orden: los de clase por nivel (y por clase, si hay varias), con las opciones elegidas (invocaciones, metamagia, maniobras…) detrás; los de especie y los demás.
   Cada uno: {n, html, k:'clase'|'especie'|'otros', nivel (0 = opción de clase o no es de clase), clase, grupo (título de su apartado), rec:recurso|null} */
const sinPar=n=>fold(String(n).replace(/\s*\(.*\)\s*$/,''));   // «Acción súbita (un uso)» → «accion subita»
function rasgosDe(f){
  let niv=new Map(),L=[];try{niv=pjRasNivel(f);}catch{}try{L=compList('rasgos',true).filter(Boolean);}catch{}
  const cl=Ficha.clases(f),orden=Object.keys(cl),multi=orden.length>1,dd=pjDatosClase()||{},nomC=c=>dd[c]&&dd[c].n||c,ep=pjEspecieDe(f),it=ep?Ficha.espItems(f,ep):[],textoEsp=new Map(it.map(i=>[fold(i.n),i.txt]));
  const nv=n=>niv.get(fold(n))||niv.get(fold(String(n).split(': ')[0]))||niv.get(sinPar(n))||null;
  const deClase=x=>orden.some(c=>fold(nomC(c))===fold(x.cls||''))&&(!x.sub||fold(x.sub)===fold(f.subclase||''));
  const out=f.rasgos.map((r,i)=>{
    const x=nv(r.n),k=fold(r.n),esp=!x&&(textoEsp.has(k)||textoEsp.has(fold(String(r.n).split(': ')[0]))),op=!x&&!esp&&/: /.test(r.n)?sinPar(r.n.slice(r.n.indexOf(': ')+2)):'';
    const suyos=L.filter(y=>deClase(y)&&[k,sinPar(r.n),op].includes(fold(y.base||y.n||''))),o=op&&suyos[0],c=x?x.c:o?orden.find(q=>fold(nomC(q))===fold(o.cls)):'',nm=c?nomC(c):'';
    return {i,n:r.n,html:rasgoHTML(r,esp?[textoEsp.get(k)]:suyos.map(y=>y.d)),k:c?'clase':esp?'especie':'otros',nivel:x?x.nv:0,clase:nm,grupo:c?(multi?nm+' · ':'')+(x?'Nivel '+x.nv:'Opciones elegidas'):esp?'Especie':'Otros rasgos',
      rec:f.recursos.find(q=>q.id===r.r)||f.recursos.find(q=>[k,sinPar(r.n)].includes(fold(q.n)))||null,o:c?orden.indexOf(c)*100+(x?x.nv:50):esp?1e4:2e4,txt:fold(r.txt)};
  });
  /* un recurso con nombre propio es del rasgo que lo explica («Mago de la naturaleza», en Archidruida) */
  const ya=new Set(out.map(r=>r.rec&&r.rec.id));
  for(const q of f.recursos)if(!ya.has(q.id)){const r=out.find(y=>!y.rec&&y.txt.includes('**'+fold(q.n)));if(r)r.rec=q;}
  return out.sort((a,b)=>a.o-b.o||a.i-b.i).map(({i,o,txt,...r})=>r);
}
/* El trasfondo: {n, datos:[[etiqueta,valor]] (características, dote, habilidades, herramientas, equipo), html (su texto)} o null */
function trasfondoDe(f){
  if(!f.trasfondo)return null;
  const x=compFind('trasfondos',f.trasfondo)||compFind('trasfondos',f.trasfondo.replace(/\s*\(.*\)$/,'')),t=fichaHTML(x&&x.d);
  return {n:f.trasfondo,datos:t.datos,html:t.html};
}
/* Las dotes: {n, cat, req, html, recs:[recursos suyos]} */
const DOTE_2020={'toque feerico (2020)':'influencia feerica','toque sombrio (2020)':'influencia sombria'};   // reimpresas cuyo recurso lleva el nombre del Manual (doteClave, en ficha-core.js)
function dotesDe(f){
  return f.dotes.map(n=>{
    const x=compFind('dotes',n)||compFind('dotes',n.replace(/\s*\(.*\)$/,'')),h=limpiaHTML(x&&x.d),k=DOTE_2020[fold(n)]||fold(n.replace(/\s*\(.*\)$/,''));
    const clave='dote:'+k.replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,20)+'_',recs=f.recursos.filter(q=>String(q.a||'').startsWith(clave)||fold(q.n)===k||fold(q.n).startsWith(k+' ('));   // los que pone la dote (Ficha.sincRecursos) o los que llevan su nombre
    return {n,cat:(x&&x.cat)||'',req:(x&&x.req)||'',html:h,recs};
  });
}
/* Ataques listos para la tabla de armas: los del equipo (y los que dan los rasgos), los puestos a mano y los trucos de daño. {n, b (texto: «+5» o «CD 14 Des»), dano, tipo, notas} */
function ataquesDe(f){
  let a=[];try{a=Ficha.statblock(f,pjDatosClase()||{},pjEq,()=>null).autos;}catch{}
  const out=a.map(x=>({n:x.n,b:x.sv?'CD '+x.cd+' '+x.sv.toUpperCase():sg(x.b),dano:x.dano,tipo:x.tipo||'',notas:[x.alc,...(x.props||[]),x.mae&&'Maestría: '+x.mae].filter(Boolean).join(', ')})),ya=new Set(out.map(x=>fold(x.n.split(' · ')[0])));
  for(const x of f.ataques)if(!ya.has(fold(x.n)))out.push({n:x.n,b:sg(x.b),dano:x.dano,tipo:x.tipo,notas:x.nota});
  let m=[];try{m=pjAtqMagicos(f).filter(d=>!d.lv&&!d.cura);}catch{}
  for(const d of m)out.push({n:d.n,b:d.tipo==='save'?'CD '+d.cd+' '+d.ab.toUpperCase():d.tipo==='hit'?sg(d.atq):'—',dano:d.dado,tipo:String(d.dmg||'').toLowerCase(),notas:['Truco',String(d.rg||'').split(' / ')[0],d.nota].filter(Boolean).join(', ')});
  const sin=out.findIndex(x=>x.n==='Ataque sin armas');if(sin>=0&&out.length>1)out.push(...out.splice(sin,1));   // el puñetazo, al final
  return out;
}
/* Los conjuros elegidos, por nivel y nombre: {n, lv, sinDatos (no está en el compendio y nadie ha puesto su nivel: lv 0 no significa truco; van al final), esc (escuela), ct, rg, dur, comp, conc, rit, prep, siempre, use, html, sube (HTML de «con espacios de nivel superior», '' si no hay)} */
const SUBE=/(?:usar un espacio de conjuro de nivel superior|con un espacio de (?:conjuro de )?nivel superior|a niveles superiores|espacios? de conjuro de nivel superior|mejora de truco)/i;
function conjurosDe(f){
  return f.conjuros.map(n=>{
    const s=SPELLS[String(n).toLowerCase()]||{},sinDatos=!s.n&&!f.magia.niv[n],lv=f.magia.niv[n]!=null?f.magia.niv[n]:+s.lv||0,pf=separaPerfil(s.d),html=limpiaHTML(pf.texto),i=html.search(new RegExp('<p>(?:(?!</p>)[\\s\\S]){0,60}?'+SUBE.source,'i'));
    return {n,lv,sinDatos,esc:s.sch||'',ct:s.ct||'',rg:s.rg||'',dur:s.dur||'',comp:s.comp||'',conc:!!s.conc,rit:!!s.rit,prep:!lv&&!sinDatos||f.magia.prep.includes(n),siempre:f.magia.sp.includes(n),use:s.use||'',html:(i>=0?html.slice(0,i):html)+pf.perfil,sube:i>=0?html.slice(i):''};
  }).sort((a,b)=>a.sinDatos-b.sinDatos||a.lv-b.lv||a.n.localeCompare(b.n,'es'));
}
/* El inventario: {n, q, peso (kg de todos), nota, eq, sin (sintonizado), sint (la pide), uso, ug, rec, k, cat, rar, datos, html, x (entrada del compendio)}; k: 'arma'|'armadura'|'escudo'|'pocion'|'pergamino'|'otro'; magico */
function inventarioDe(f){
  return f.inventario.filter(i=>!i.dia&&i.q>0).map(i=>{
    const x=compFind('objetos',i.n)||pjEq(i.n),t=fold((x&&x.t)||''),nn=fold(i.n),magico=!!(x&&x.k==='magico'||x&&x.r||i.imb);
    const k=/^pocion|^elixir|^aceite de/.test(nn)||/^pocion/.test(t)?'pocion':/pergamino de conjuro|^pergamino de/.test(nn)||/^pergamino/.test(t)&&magico?'pergamino':/escudo/.test(t+' '+(x&&x.arm&&x.arm.tipo||''))?'escudo':x&&x.arm||/^armadura/.test(t)?'armadura':x&&x.arma||/^armas? /.test(t)?'arma':'otro';
    let p=0;try{p=+pjPesoDe(i)||0;}catch{}
    const d=x?objDatos(x):{d:''},fh=fichaHTML(d.d);
    return {n:i.n,q:i.q,peso:Math.round(p*i.q*1000)/1000,nota:i.nota||'',eq:!!i.eq,sin:!!i.sin,sint:!!(i.sint||x&&x.s),uso:i.uso,ug:i.ug,rec:RECARGA[i.rec]||'',en:i.en||'',id:i.id,lib:!!i.lib,k,magico,imb:i.imb||'',cat:(x&&x.t)||'',rar:(x&&x.r)||'',precio:d.valor||'',datos:fh.datos,html:fh.html,x:x||null};
  });
}
/* Todo junto. f: la ficha (Ficha.norm). Las listas salen siempre, aunque vacías */
function hojaDatos(f){
  const P=Ficha,mg=P.magia(f),esp=P.espacios(f),dg=P.dg(f);let st=null;try{st=P.statblock(f,pjDatosClase()||{},pjEq,()=>null);}catch{}
  const ret=P.retratoActual(f)||{},rasgos=rasgosDe(f),dotes=dotesDe(f),suyos=new Set([...rasgos.map(r=>r.rec&&r.rec.id),...dotes.flatMap(d=>d.recs.map(q=>q.id))].filter(Boolean));
  return {f,nombre:f.nombre,especie:f.especie,trasfondoN:f.trasfondo,clase:pjCls(f),subclase:f.subclase,nivel:P.nivel(f),clases:P.clases(f),pb:P.prof(f),ca:st?st.ca.v:f.ca,caDe:st?st.ca.o||'':'',vel:st?st.vel:f.vel,ini:P.iniciativa(f),pgMax:P.hpMax(f),
    dg:Object.values(dg).map(q=>q.total+'d'+q.d).join(' + '),dgUsados:Object.values(dg).reduce((a,q)=>a+q.total-q.quedan,0),mg,esp,vision:P.visTxt(P.visDe(f)),avisos:st?st.avisos:[],
    retrato:/^data:image\//.test(ret.img||ret.tok||'')?ret.img||ret.tok:'',pers:f.pers,rasgos,recursos:f.recursos.filter(q=>!suyos.has(q.id)),trasfondo:trasfondoDe(f),dotes,ataques:ataquesDe(f),conjuros:conjurosDe(f),inv:inventarioDe(f)};
}
export {hojaDatos,textoHTML,limpiaHTML,fichaHTML,recTxt,RECARGA};
