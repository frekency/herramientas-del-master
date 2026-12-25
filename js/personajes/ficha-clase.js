import {esc} from '../nucleo/utilidades-iniciales.js';
import {compList} from '../compendio/compendio.js';
import {compFind} from '../compendio/bestiario.js';
import {fold,SPELL_LIST} from '../compendio/conjuros-datos.js';
import {penAttr} from '../compendio/ficha-criatura.js';
import {pjDatosClase,pjEq} from './personajes-motor.js';
import {pjSgn} from './personajes.js';
/* ---- Lo propio de cada clase en la hoja: una caja por apartado, como la Forma salvaje del druida ----
   Artífice: infusiones y objetos imbuidos, elixires, conjuro almacenado y sus compañeros. Brujo: invocaciones y pactos. Explorador (Señor de las bestias): su bestia.
   Las reglas están en el núcleo (Ficha.imbuir, Ficha.pactoArma, Ficha.companeros…); aquí solo se pinta. suf: '' en la hoja, '-a' en el asistente de decisiones (así no se repiten los id). */
const cab=(t,n)=>'<div class="pjmaes-h"><b>'+esc(T(t))+'</b>'+(n?'<span class="pjmaes-n">'+esc(n)+'</span>':'')+'</div>',nota=t=>'<small class="pcsub">'+esc(T(t))+'</small>',
  sel=(id,l,ops)=>'<select id="'+id+'" aria-label="'+esc(T(l))+'">'+ops+'</select>',opt=(v,n,on)=>'<option value="'+esc(v)+'"'+(on?' selected':'')+'>'+esc(n)+'</option>',
  caja=h=>'<div class="pjmaes noi18n">'+h+'</div>';
const rasgosDe=(f,et)=>f.rasgos.filter(r=>fold(r.n).startsWith(fold(et)+': ')).map(r=>({n:r.n.slice(et.length+2),txt:r.txt}));
const plano=t=>String(t||'').replace(/<[^>]*>/g,' ').replace(/\*\*/g,'').replace(/\s+/g,' ').trim();
/* las opciones de clase que ya conoce (infusiones, invocaciones), cada una con su texto plegado; x(o): lo que se añade al lado del nombre */
const lista=(L,x)=>'<ul class="pjlist pjclist">'+L.map(o=>{const t=plano(o.txt);return '<li><details class="pjrastxt"><summary><b>'+esc(o.n)+'</b>'+(x?x(o):'')+'</summary><div class="pjrtx">'+esc(t||T('Sin texto en el compendio.'))+'</div></details></li>';}).join('')+'</ul>';
const huecos=f=>Ficha.espacios(f).slots.map((n,i)=>f.slotsUsados[i]<n?i+1:0).filter(Boolean);

/* ---- Artífice ---- */
/* dónde se puede poner la infusión: valor «id:…», «crear», «parte:botas» o «replica» */
function destinos(f,inf){
  const e=Ficha.imbuirEn(f,inf,pjEq);
  if(e.replica)return [{v:'replica',n:T('Crear')+' '+e.replica}];
  return e.partes.map(k=>({v:'parte:'+k,n:Ficha.PARTES[k]})).concat(e.l.map(i=>({v:'id:'+i.id,n:i.n+(i.eq?' ('+T('equipado')+')':'')})),e.crear?[{v:'crear',n:T('Uno nuevo')+': '+e.crear}]:[]);
}
function pjInfusHTML(f,suf){suf=suf||'';
  const cu=Ficha.imbuirCupo(f,pjDatosClase()||{});if(!cu)return '';
  const L=rasgosDe(f,'Infusión'),en=new Map(f.inventario.filter(i=>i.imb).map(i=>[fold(i.imb),i])),libres=L.filter(o=>!en.has(fold(o.n))),lleno=cu.hay>=cu.n+cu.extra;
  const filas=[...en.values()].map(i=>'<li><span><b>'+esc(i.n)+'</b> <small class="pcsub">'+esc(i.imb)+(i.imbR?' · '+esc(T('resistencia a'))+' '+esc(i.imbR):'')+(i.uso?' · '+esc(T('cargas'))+' '+(i.uso-i.ug)+'/'+i.uso:'')+(i.sint&&!i.sin?' · '+esc(T('sin sintonizar: no hace efecto')):'')+(!i.eq&&!i.sint?' · '+esc(T('en la mochila')):'')+'</small></span><button type="button" class="btn sm ghost" data-act="pjimbfin" data-id="'+esc(i.id)+'">'+esc(T('Terminar'))+'</button></li>').join('');
  const ops=libres.map(o=>{const d=destinos(f,o.n);return d.length?'<optgroup label="'+esc(o.n)+'">'+d.map(x=>opt(o.n+'|'+x.v,o.n+' → '+x.n)).join('')+'</optgroup>':'';}).join('');
  return caja(cab('Objetos imbuidos',cu.hay+'/'+(cu.n+cu.extra))
    +(filas?'<ul class="pjlist pjfilas">'+filas+'</ul>':'<span class="pcsub">'+esc(T('ninguno todavía'))+'</span>')
    +(ops&&!lleno?'<div class="pjrow">'+sel('pjimb'+suf,'Infusión y objeto',opt('',T('Imbuir un objeto…'))+ops)
      +(libres.some(o=>fold(o.n)==='armadura resistente')?sel('pjimbr'+suf,'Tipo de daño',opt('',T('Resistencia a…'))+Ficha.RESIST_INF.map(t=>opt(t,t)).join('')):'')
      +'<button type="button" class="btn sm" data-act="pjimbuir" data-i="'+suf+'">'+esc(T('Imbuir'))+'</button></div>':'')
    +nota((lleno?'Has llegado al máximo: termina una infusión para poner otra. ':'')+'Se imbuyen tras un descanso largo, un objeto por infusión. Sus bonos ya se suman en la hoja'+(cu.extra?'. Dos de ellos tienen que ser partes de tu Armadura arcana.':'.')))
    +(suf?'':caja(cab('Infusiones conocidas',String(L.length))+(L.length?lista(L,o=>en.has(fold(o.n))?' <small class="pjtag">'+esc(T('en uso'))+'</small>':''):'<span class="pcsub">'+esc(T('ninguna todavía'))+'</span>')));
}
function pjElixirHTML(f){
  const q=f.recursos.find(r=>r.a==='artifice:elixir');if(!q)return '';const hay=f.inventario.filter(i=>i.tmp&&/^Elixir experimental: /.test(i.n)),esp=huecos(f),n=q.max-q.uso;
  return caja(cab('Elixires preparados',String(hay.reduce((s,i)=>s+i.q,0)))
    +(hay.length?'<ul class="pjlist pjfilas">'+hay.map(i=>'<li><span><b>'+esc(i.n.replace(/^[^:]*: /,''))+'</b>'+(i.q>1?' ×'+i.q:'')+' <small class="pcsub">'+esc(i.nota)+'</small></span><button type="button" class="btn sm ghost" data-act="pjelixbebe" data-id="'+esc(i.id)+'">'+esc(T('Beber o dar'))+'</button></li>').join('')+'</ul>':'<span class="pcsub">'+esc(T('ninguno todavía'))+'</span>')
    +'<div class="pjrow"><button type="button" class="btn sm" data-act="pjelixir"'+(n?'':' disabled')+'>'+esc(T('Preparar uno al azar'))+' (d6) <small>('+n+')</small></button></div>'
    +(esp.length?'<div class="pjrow">'+sel('pjelix-k','Efecto del elixir',Ficha.ELIXIRES.map((e,i)=>opt(i,e[0])).join(''))+sel('pjelix-l','Espacio de conjuro',esp.map(l=>opt(l,T('Espacio de nivel')+' '+l)).join(''))+'<button type="button" class="btn sm" data-act="pjelixesp">'+esc(T('Crear con un espacio'))+'</button></div>':'')
    +nota('Los del descanso largo salen al azar; con un espacio de conjuro eliges el efecto. Duran hasta el final del siguiente descanso largo.'));
}
/* conjuros que se pueden guardar en un objeto: de artífice, de nivel 1 o 2 y de una acción */
const pjAlmacenables=()=>SPELL_LIST.filter(s=>(s.lv===1||s.lv===2)&&(s.cls||[]).some(c=>fold(c)==='artifice')&&/^(1 )?accion\b(?! adicional)/.test(fold(s.ct||'')));
function pjAlmacenHTML(f,suf){suf=suf||'';
  if(Ficha.nivelClase(f,'artifice')<11)return '';const q=f.recursos.find(r=>r.a==='artifice:almacenado'),act=f.eleg.almacenado||'';
  const obj=f.inventario.filter(i=>{const x=pjEq(i.n);return x&&x.arma||/varita|baston|cetro|orbe|cristal|canalizador|herramientas/.test(fold(i.n));});
  return caja(cab('Objeto con conjuro almacenado',q?(q.max-q.uso)+'/'+q.max:'')
    +(act?'<div class="pjmaes-l"><span class="pjtag fija"><span>'+esc(act)+'</span><em>'+esc(f.eleg.almacenado_en||T('objeto sin indicar'))+'</em></span></div>':'<span class="pcsub">'+esc(T('ninguno todavía'))+'</span>')
    +'<div class="pjrow">'+sel('pjalm-c'+suf,'Conjuro que se guarda',opt('',T('Conjuro…'))+pjAlmacenables().sort((a,b)=>a.lv-b.lv||a.n.localeCompare(b.n,'es')).map(s=>opt(s.n,s.n+' ('+s.lv+')')).join(''))
    +sel('pjalm-o'+suf,'Objeto que lo guarda',opt('',T('Objeto…'))+obj.map(i=>opt(i.n,i.n)).join(''))+'<button type="button" class="btn sm" data-act="pjalmacen" data-i="'+suf+'">'+esc(T('Guardar'))+'</button></div>'
    +nota('Se guarda tras un descanso largo. No hace falta tenerlo preparado; quien sostiene el objeto lo lanza como acción.'));
}

/* ---- Compañeros: defensor de acero, homúnculo, cañón, bestia primigenia y familiar ---- */
const FAMILIARES=['Diablillo','Duende','Esfinge de las maravillas','Esqueleto','Pseudodragón','Quasit','Renacuajo slaad','Serpiente venenosa','Araña','Búho','Cangrejo','Comadreja','Cuervo','Gato','Halcón','Lagarto','Murciélago','Pulpo','Rana','Rata'];
function pjCompasHTML(f){
  const L=Ficha.companeros(f);if(!L.length)return '';
  return L.map(c=>{
    const m=f.mnt.find(x=>x.id===c.lleva),canon=c.id==='canon'||c.id==='canon_b',nom=c.n||T('Familiar');
    const atq=(c.atq||[]).map(a=>'<li><span><b>'+esc(a.n)+'</b> <small class="pcsub">'+esc(a.x||'')+'</small></span><span class="pjrow">'
      +(a.b!=null?'<button type="button" class="rl" data-roll="hit" data-mod="'+a.b+'"'+penAttr({agot:0})+' data-lbl="'+esc(nom+': '+a.n)+'">'+pjSgn(a.b)+'</button>':a.cd?'<b>'+esc(T('CD'))+' '+a.cd+' '+esc(a.sv.toUpperCase())+'</b>':'')
      +(a.dado?'<button type="button" class="rl" data-roll="dmg" data-ex="'+esc(a.dado)+'" data-ty="'+esc(a.tipo||'')+'" data-lbl="'+esc(nom+': '+a.n)+'"'+(a.cura?' data-cura':'')+'>'+esc(a.dado)+'</button>'+(a.tipo?'<small>'+esc(a.tipo)+'</small>':''):'')+'</span></li>').join('');
    const q=canon&&f.recursos.find(r=>r.a==='artifice:canon'),esp=canon?huecos(f):[];
    if(c.id==='canon_b'&&!m)return '';
    return caja('<div class="pjmaes-h"><b>'+esc(m?m.nombre:nom)+'</b><span class="pjmaes-n">'+(m?esc(T('PG'))+' '+m.pg+'/'+m.pgMax:'')+'</span></div>'
      +(c.ca||m?'<div class="pjmaes-l"><span class="pjtag fija">CA '+(m||c).ca+'</span><span class="pjtag fija">'+esc(T('PG'))+' '+(m?m.pgMax:c.pg)+'</span><span class="pjtag fija">'+esc((m||c).vel)+'</span></div>':'')
      +(atq?'<ul class="pjlist pjfilas">'+atq+'</ul>':'')
      +'<div class="pjrow">'
      +(m?'<label class="pcsub">'+esc(T('PG'))+' <input type="number" min="0" max="'+m.pgMax+'" value="'+m.pg+'" data-pjmf="pg" data-id="'+esc(m.id)+'" style="width:70px"></label>':'')
      +(canon?'<button type="button" class="btn sm" data-act="pjcanon"'+(q&&q.uso<q.max?'':' disabled')+'>'+esc(T('Crear cañón'))+'</button>'+(esp.length?'<button type="button" class="btn sm" data-act="pjcanon" data-lv="'+esp[0]+'">'+esc(T('Crear con un espacio de nivel'))+' '+esp[0]+'</button>':'')
        :c.id==='familiar'?sel('pjfam','Forma del familiar',FAMILIARES.filter(n=>compFind('criaturas',n)).map(n=>opt(n,n,m&&m.nombre===n)).join(''))+'<button type="button" class="btn sm" data-act="pjcompa" data-id="familiar">'+esc(T(m?'Cambiar de forma':'Invocar'))+'</button>'
        :'<button type="button" class="btn sm" data-act="pjcompa" data-id="'+c.id+'">'+esc(T(m?'Crear de nuevo, con todos sus PG':'Llevarlo conmigo'))+'</button>')
      +'</div>'+nota(canon?'Dura una hora. Sus PG y su CA van también en Monturas, y así sale en el mapa.':'Su CA y sus PG suben contigo. Va también en Monturas, y así sale en el mapa.'));}).join('');
}

/* ---- Brujo ---- */
function pjPactoHTML(f){
  const L=rasgosDe(f,'Invocación');if(!Ficha.nivelClase(f,'brujo')||!L.length)return '';const tiene=n=>L.some(o=>fold(o.n)===n);let h='';
  if(tiene('pacto del filo')){
    const a=f.inventario.find(i=>i.pac),mias=f.inventario.filter(i=>{const x=pjEq(i.n);return x&&x.arma&&(x.r||i.imb||i.pac&&!i.tmp);}),conj=compList('objetos').filter(x=>x.arma&&!x.arma.dist&&!x.r&&['sencilla','marcial'].includes(x.arma.cat));
    h+=caja(cab('Arma de pacto','')+(a?'<div class="pjmaes-l"><span class="pjtag fija"><span>'+esc(a.n)+'</span><em>'+esc(a.pacT?T('daño')+' '+a.pacT:T('su daño normal'))+'</em></span></div>':'<span class="pcsub">'+esc(T('Sin vínculo con ningún arma'))+'</span>')
      +'<div class="pjrow">'+sel('pjpac','Arma',(mias.length?'<optgroup label="'+esc(T('Tus armas mágicas'))+'">'+mias.map(i=>opt('id:'+i.id,i.n,i===a)).join('')+'</optgroup>':'')+'<optgroup label="'+esc(T('Conjurar'))+'">'+[...new Map(conj.map(x=>[fold(x.n),x.n])).values()].sort((x,y)=>x.localeCompare(y,'es')).map(n=>opt('n:'+n,n,a&&a.tmp&&a.n===n)).join('')+'</optgroup>')
      +sel('pjpact','Tipo de daño',opt('',T('Su daño normal'))+['necrótico','psíquico','radiante'].map(t=>opt(t,t,a&&a.pacT===t)).join(''))+'<button type="button" class="btn sm" data-act="pjpacto">'+esc(T(a?'Cambiar':'Vincular'))+'</button>'+(a?'<button type="button" class="btn sm ghost" data-act="pjpacto" data-fin="1">'+esc(T('Romper el vínculo'))+'</button>':'')+'</div>'
      +nota('Eres competente con ella y ataca y hace daño con Carisma si te conviene; ya sale así en Ataques.'));}
  if(tiene('pacto del grimorio')){const l=Ficha.DEC_GUARDA['brujo-grimorio'].map(k=>f.eleg[k]).filter(Boolean);
    h+=caja(cab('Libro de las sombras',l.length+'/5')+(l.length?'<div class="pjmaes-l">'+l.map(n=>'<span class="pjtag fija">'+esc(n)+'</span>').join('')+'</div>':'<span class="pcsub">'+esc(T('Elige sus trucos y rituales en «Decisiones», junto a Descanso.'))+'</span>')+nota('Tres trucos y dos rituales de nivel 1 de cualquier clase, siempre preparados. Tras cualquier descanso puedes conjurar otro libro con otros.'));}
  return h+caja(cab('Invocaciones conocidas',String(L.length))+lista(L));
}

/* ---- Rasgos opcionales de El caldero de Tasha: se añaden y se quitan aquí (Ficha.OPCIONALES tiene su mecánica) ---- */
function pjOpcionalesHTML(f){
  let L=[];try{L=Ficha.opcionalesLibres(f,pjDatosClase()||{},compList('rasgos',true));}catch{}
  const mios=f.rasgos.filter(r=>r.n.startsWith(Ficha.OPCIONAL)).map(r=>({n:r.n.slice(Ficha.OPCIONAL.length),txt:r.txt}));if(!L.length&&!mios.length)return '';
  const arma=mios.some(o=>fold(o.n)==='arma propia'),act=arma&&(f.rasgos.find(r=>fold(r.n).startsWith('arma propia: '))||{n:''}).n.slice(13),
    armas=arma?[...new Set(f.inventario.map(i=>i.n).filter(n=>{const x=pjEq(n);return x&&x.arma&&!(x.arma.props||[]).some(p=>/pesada|especial/i.test(p))&&Ficha.armaCompetente(f,pjDatosClase()||{},x.arma,x.n);}))]:[];
  return caja(cab('Elegidos',String(mios.length))
    +(mios.length?lista(mios,o=>' <button type="button" class="btn sm ghost" data-act="pjopcquita" data-n="'+esc(o.n)+'">'+esc(T('Quitar'))+'</button>'):'<span class="pcsub">'+esc(T('ninguno todavía'))+'</span>')
    +(arma?'<div class="pjrow">'+sel('pjopc-arma','Arma propia',opt('',T('Sin arma propia'))+armas.map(n=>opt(n,n,n===act)).join(''))+'<button type="button" class="btn sm" data-act="pjarmapropia">'+esc(T('Elegir arma'))+'</button></div>':'')
    +(L.length?'<div class="pjrow">'+sel('pjopc-n','Rasgo opcional',opt('',T('Añadir un rasgo opcional…'))+L.map(o=>opt(o.n,o.n)).join(''))+'<button type="button" class="btn sm" data-act="pjopcpon">'+esc(T('Añadir'))+'</button></div>':'')
    +nota('Son de El caldero de Tasha y hace falta el permiso del máster. Sus usos y efectos salen con los demás de la hoja.'));
}

/* → [{id, t: título, h}] de lo propio de la clase; vacío si no tiene nada */
function pjClaseSecs(f){
  const o=[],p=(id,t,h)=>{if(h)o.push({id,t,h});};
  p('inf','Infusiones',pjInfusHTML(f));p('elx','Elixires experimentales',pjElixirHTML(f));p('alm','Conjuro almacenado',pjAlmacenHTML(f));
  p('pac',f.rasgos.some(r=>/^invocacion: pacto /.test(fold(r.n)))?'Pactos e invocaciones':'Invocaciones',pjPactoHTML(f));p('cmp','Compañeros',pjCompasHTML(f));p('opc','Rasgos opcionales',pjOpcionalesHTML(f));
  return o;
}
export {pjInfusHTML,pjElixirHTML,pjAlmacenables,pjAlmacenHTML,pjCompasHTML,pjPactoHTML,pjClaseSecs,rasgosDe};
