import './creador-metodo.js';
import {DMG,esc,lgIco} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {claveAttr,penAttr,pjAdvHTML,rich,visCamposHTML} from '../compendio/ficha-criatura.js';
import {compFind} from '../compendio/bestiario.js';
import {SCHOOLS} from '../compendio/modulos.js';
import {fold,SPELL_LIST,SPELLS,spLanzado} from '../compendio/conjuros-datos.js';
import {compList} from '../compendio/compendio.js';
import {ABK,ABN,CLSN,pjDatosClase,pjEfectosHTML,pjEq,pjEstadosHTML,pjMuerteAyuda,pjRest,PJROL,pjSel} from './personajes-motor.js';
import {gdPuede} from '../diario/diario-libro.js';
import {pjCls,pjClsIco,pjCol,pjCriterio,pjDiaAccesoHTML,PJEST,pjEstado,pjGet,pjHpCls,pjPend,pjPendientesHTML,pjRelHTML,pjSgn,pjUnirHTML,pjEntregarHTML} from './personajes.js';
import {PJ_ARMAS,PJ_ARMR,pjwPlano} from './creador-personaje.js';
import {pjPips,pjRecBloq} from './creador-metodo.js';
import {pjClaseSecs} from './ficha-clase.js';
import {pjInventarioHTML,pjMonturasHTML,pjRestHTML} from './ficha-inventario.js';
import {pjDecPend,pjIncHTML,pjInconscPagina,pjIncRes,pjIncSaltaAviso} from './ficha-ventanas.js';
import {imgComprimir,imgReduce} from '../campana/sesion-en-juego.js';
import {relBox} from '../notas/relaciones.js';
import {anillosOn,grClase,grFichaOn,grNom,grPieHTML,grVitHTML} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {anillo,grPaneles,grVista,grVistaHTML} from './grimorio-ficha.js';
/* ---- ficha completa: apartados plegables, todo opcional ---- */
const pjTir=(mod,lbl,f,k)=>'<button type="button" class="rl pjrl" data-roll="pjchk" data-mod="'+mod+'"'+penAttr(f)+' data-lbl="'+esc(lbl)+'" title="'+esc(T('Tirar')+' d20 · '+lbl)+'"'+claveAttr(k)+'>'+pjSgn(mod)+'</button>';   // k: claves de ventaja (pjVentaja)
const PJ_ABIERTO=new Set(['hab','atq','ras','def']);
const pjDet=(id,titulo,cuerpo,tag)=>'<details class="pjbox pjdet" data-pjdet="'+id+'"'+(PJ_ABIERTO.has(id)?' open':'')+'><summary>'+esc(T(titulo))+(tag||'')+'</summary>'+cuerpo+'</details>';
const PJ_DADO=/^\d{1,3}d\d{1,3}(?:\s?[+-]\s?\d{1,3})?$/i;
function pjHabHTML(f){
  const sv=Ficha.salvas(f);
  return '<p class="pcsub">'+esc(T('Percepción pasiva'))+' <b>'+Ficha.pasiva(f,'percepcion')+'</b> · '+esc(T('◆ competente, ◆◆ pericia.'))+' '+esc(T('Cambian solo al subir de nivel.'))+'</p><div class="pjhab">'
   +Ficha.HABIL.map(([h,a])=>{const v=f.habil[h]||0,nom=T(Ficha.HAB_NOM[h]);
     return '<div class="pjhr"><span class="pjmk" aria-label="'+esc(v===2?T('pericia'):v?T('competente'):T('sin competencia'))+'">'+['◇','◆','◆◆'][v]+'</span><span>'+esc(nom)+' <small class="pcsub">'+esc(T(ABK[a]))+'</small></span>'+pjTir(Ficha.habBonus(f,h),nom,f,'prueba:'+h+' prueba:'+a)+'</div>';}).join('')+'</div>'
   +'<h3>'+esc(T('Salvaciones competentes'))+'</h3><div class="pjrow">'+Ficha.AB.map(a=>'<span class="pjsvl"><span class="pjmk" aria-hidden="true">'+(sv.includes(a)?'◆':'◇')+'</span> '+esc(T(ABK[a]))+' '+pjTir(Ficha.salvBonus(f,a),T('Salvación')+' '+T(ABN[a]),f,'salv:'+a)+'</span>').join('')+'</div>';
}
/* Conjuros de ataque: de lo que la hoja tiene (trucos y conjuros preparados) salen los que hacen daño, con su tirada. El tipo de tirada viene en «use»
   (ataque de conjuro, salvación o directo) y el daño del texto («1d8 de daño de frío»); los trucos suben de dado a nivel 5, 11 y 17 y los demás con el espacio
   que se gasta (Ficha.conjuroDados): los del último conjuro lanzado son los de su espacio (spLanzado). */
// los espacios gastados por nivel, con los de pacto en el suyo
const pjUsados=f=>{const u=f.slotsUsados.slice(),p=Ficha.espacios(f).pact;if(p)u[p.nivel-1]+=f.pactUsados;return u;};
function pjSpDatos(f,n,mg){
  const sp=SPELLS[String(n).toLowerCase()];if(!sp)return null;
  const lv=+sp.lv||0,L=spLanzado(f.id,sp.n,pjUsados(f));
  const u=fold(sp.use||''),txt=String(sp.d||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' '),ft=fold(txt);
  const tipo=/^d20/.test(u)?'hit':/^tds/.test(u)?'save':u==='directo'&&/aciertan? a la vez|automaticamente/.test(ft)?'auto':'';   // «Directo» a secas es casi todo lo demás: solo los dardos que aciertan solos
  const ab=tipo==='save'?(/\b(fue|des|con|int|sab|car)/.exec(u.replace(/^tds\s*/,''))||[])[1]||'':'';
  const D=Ficha.conjuroDados(sp,{L:L||lv,nv:Ficha.nivel(f),mod:mg?Ficha.mod(f.car[mg.hab]):0,trucos:Ficha.trucosMas(f)})||{dado:'',dmg:'',nota:'',cura:false,otro:null};
  return {sp,n:sp.n,lv,L,tipo,ab,dado:D.dado,dmg:D.cura?T('curación'):D.dmg,nota:D.nota,cura:D.cura,otro:D.otro,rg:sp.rg||'',cd:mg?mg.cd:0,atq:mg?mg.atq:0};
}
function pjAtqMagicos(f){
  const mg=Ficha.magia(f);if(!mg)return [];const out=[];
  for(const n of f.conjuros){const d=pjSpDatos(f,n,mg);if(!d||!d.tipo||!d.dado)continue;if(d.lv>0&&!f.magia.prep.includes(n))continue;out.push(d);}
  return out.sort((a,b)=>a.lv-b.lv||a.n.localeCompare(b.n,'es'));
}
// el segundo daño de un conjuro (Cuchillo de hielo), con su botón
const pjDanoOtro=d=>d.otro?'<button type="button" class="rl" data-roll="dmg" data-ex="'+esc(d.otro.dado)+'" data-ty="'+esc(d.otro.dmg.toLowerCase())+'" title="'+esc(T('Tirar daño'))+'">'+esc(d.otro.dado)+'</button><small>'+esc(d.otro.dmg)+'</small>':'';
function pjAtqMagicosHTML(f){
  const L=pjAtqMagicos(f);if(!L.length)return '';
  const li=a=>'<li class="act pjauto" data-n="'+esc(a.n)+'"><span class="noi18n pjatn"><b'+pjHv('conjuros',a.n)+'>'+esc(a.n)+'</b><small class="pcsub">'+esc([a.lv?T('Nivel')+' '+a.lv:T('Truco'),a.L>a.lv?T('con espacio de nivel')+' '+a.L:'',a.rg,a.nota].filter(Boolean).join(' · '))+'</small></span>'
   +'<span class="pjatt"><small>'+esc(a.tipo==='hit'?T('Para acertar'):a.tipo==='save'?T('Salvación'):T('Sin tirada'))+'</small>'
   +(a.tipo==='hit'?'<button type="button" class="rl" data-roll="hit" data-mod="'+a.atq+'"'+penAttr(f)+' data-lbl="'+esc(a.n)+'" title="'+esc(T('Tirar ataque'))+'"'+claveAttr('ataque')+'>1d20 '+pjSgn(a.atq)+'</button>'
     :a.tipo==='save'?'<b>'+esc(T('CD'))+' '+a.cd+(a.ab?' '+esc(a.ab.toUpperCase()):'')+'</b>':'<b>—</b>')+'</span>'
   +'<span class="pjatt"><small>'+esc(T('Daño'))+(a.dmg?' · '+esc(a.dmg):'')+'</small><button type="button" class="rl" data-roll="dmg" data-ex="'+esc(a.dado)+'" data-ty="'+esc(a.dmg.toLowerCase())+'" title="'+esc(T('Tirar daño'))+'">'+esc(a.dado)+'</button>'+pjDanoOtro(a)+'</span></li>';
  return '<h4 class="pjsubt">'+esc(T('Automáticos mágicos'))+' <small>'+esc(T('trucos y conjuros preparados que hacen daño'))+'</small></h4><ul class="pjlist">'+L.map(li).join('')+'</ul>';
}
function pjAtqHTML(f){
  /* Ataques por defecto: los de las armas que lleva encima (equipadas), calculados igual que en el statblock, más los que añada el máster. */
  let auto=[];try{auto=Ficha.statblock(f,pjDatosClase()||{},pjEq,()=>null).autos||[];}catch{}
  // con un bono de Furia (a.ext), el botón tira el daño sin él (a.danoB) y lo suma aparte con su origen (data-ext): «d12: 5 + 5 + 2 (Furia)»; la etiqueta enseña el total
  const lia=a=>{const ext=a.ext&&a.ext.length&&a.danoB!=null&&PJ_DADO.test(a.danoB)?a.ext:null,
    dd=PJ_DADO.test(a.dano)?'<button type="button" class="rl" data-roll="dmg" data-ex="'+esc(String(ext?a.danoB:a.dano).replace(/\s/g,''))+'" data-ty="'+esc(String(a.tipo||'').toLowerCase())+'" title="'+esc(T('Tirar daño'))+'"'+(ext?' data-ext="'+esc(JSON.stringify(ext))+'"':'')+'>'+esc(a.dano)+'</button>':'<b>'+esc(a.dano)+'</b>';
    return '<li class="act pjauto" data-n="'+esc(a.n)+'"><span class="noi18n pjatn"><b>'+esc(a.n)+'</b>'+(a.props.length||a.alc?'<small class="pcsub">'+esc([a.alc].concat(a.props).concat(a.mae?['maestría '+a.mae]:[]).filter(Boolean).join(' · '))+(a.sinComp?' · sin competencia':'')+'</small>':'')+'</span>'
     +(a.sv?'<span class="pjatt"><small>'+esc(T('Salvación del objetivo'))+'</small><b class="noi18n">'+esc(String(a.sv).toUpperCase())+' CD '+esc(String(a.cd))+'</b></span>'
      :'<span class="pjatt"><small>'+esc(T('Para acertar'))+'</small><button type="button" class="rl" data-roll="hit" data-mod="'+a.b+'"'+penAttr(f)+' data-lbl="'+esc(a.n)+'" title="'+esc(T('Tirar ataque'))+'"'+claveAttr(a.ab?'ataque:'+a.ab+' ataque':'ataque')+'>1d20 '+pjSgn(a.b)+'</button></span>')
     +'<span class="pjatt"><small>'+esc(T('Daño'))+(a.tipo?' · '+esc(a.tipo):'')+'</small>'+dd+'</span>'
     +(()=>{const it=a.inv&&f.inventario.find(y=>y.id===a.inv);if(!it)return '';   // objeto que se gasta al usarlo: por cantidad o por cargas
       const car=it.uso>0;return '<span class="pjatt"><small>'+esc(car?T('Cargas'):T('Quedan'))+'</small><button type="button" class="btn sm" data-act="pjinvuso" data-id="'+esc(it.id)+'" data-d="1" title="'+esc(T(car?'Gastar una carga':'Gastar una unidad'))+'">'+esc(T(car?'Usar':'Gastar 1'))+' · '+(car?(it.uso-it.ug)+'/'+it.uso:it.q)+'</button></span>';})()+'</li>';};
  const base=auto.length?'<ul class="pjlist">'+auto.map(lia).join('')+'</ul>':'';
  const li=a=>{
    const d=PJ_DADO.test(a.dano)?'<button type="button" class="rl" data-roll="dmg" data-ex="'+esc(a.dano.replace(/\s/g,''))+'" data-ty="'+esc(a.tipo.toLowerCase())+'" title="'+esc(T('Tirar daño'))+'">'+esc(a.dano)+'</button>':esc(a.dano);
    return '<li class="act" data-n="'+esc(a.n)+'"><span class="noi18n" style="flex:1 1 220px;min-width:0"><b>'+esc(a.n)+'</b> <button type="button" class="rl" data-roll="hit" data-mod="'+a.b+'"'+penAttr(f)+' title="'+esc(T('Tirar ataque'))+'"'+claveAttr('ataque')+'>'+pjSgn(a.b)+'</button> '+d+(a.tipo?' '+esc(a.tipo):'')+(a.nota?' <small class="pcsub">'+esc(a.nota)+'</small>':'')+'</span>'
     +'<button type="button" class="btn sm danger" data-act="pjatqdel" data-id="'+esc(a.id)+'" aria-label="'+esc(T('Quitar'))+'">×</button></li>';};
  return (base?'<h4 class="pjsubt">'+esc(T('Automáticos físicos'))+' <small>'+esc(T('según la clase y lo que lleva equipado'))+'</small></h4>'+base:'')+pjAtqMagicosHTML(f)
   +'<h4 class="pjsubt pjsubm">'+esc(T('Manuales'))+' <small>'+esc(T('los añade el jugador o el máster'))+'</small></h4>'
   +(f.ataques.length?'<ul class="pjlist">'+f.ataques.map(li).join('')+'</ul>':'<p class="pcsub">'+esc(T('Ninguno todavía'))+'</p>')
   +'<div class="pjrow pjatqform"><label style="flex:1 1 140px">'+esc(T('Nombre'))+'<input id="pja-n" data-pjenter maxlength="60"></label><label>'+esc(T('Bono de ataque'))+'<input id="pja-b" type="number" min="-20" max="40" value="0" style="width:70px"></label>'
   +'<label>'+esc(T('Daño'))+'<input id="pja-d" data-pjenter maxlength="40" placeholder="1d8+3" style="width:100px"></label><label>'+esc(T('Tipo de daño'))+'<input id="pja-t" data-pjenter maxlength="30" style="width:120px"></label><button type="button" class="btn" data-act="pjatqadd">'+esc(T('Añadir ataque'))+'</button></div>';
}
/* Dotes con su descripción, igual que los rasgos: el texto sale del compendio (dotes) y se pliega si es largo. */
function pjDotesHTML(f){
  if(!f.dotes.length)return '<p class="pcsub">'+esc(T('Ninguna todavía'))+'</p>';
  let L=[];try{L=compList('dotes',true);}catch{}
  const veces=new Map();for(const n of f.dotes){const k=fold(n),v=veces.get(k);if(v)v.c++;else veces.set(k,{n,c:1});}   // las repetidas (p. ej. Mejora de característica) salen una vez con ×N
  const li=({n,c})=>{const d=L.find(x=>x&&fold(x.n||'')===fold(n)),t=d?String(d.d||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim():'',rep=/Repetible\./.test(t)||fold(n)===fold('Mejora de característica');
    return '<li><span style="flex:1 1 240px;min-width:0"><b class="noi18n">'+esc(n)+'</b>'+(c>1?' <small class="pcsub">×'+c+'</small>':'')+(d&&d.cat?' <small class="pcsub">'+esc(d.cat)+'</small>':'')+(rep?' <small class="pcsub">· '+esc(T('Repetible'))+'</small>':'')+(d&&d.req?' <small class="pcsub">· '+esc(d.req)+'</small>':'')
     +(t?(t.length>200?'<details class="pjrastxt"><summary class="noi18n"><span class="pjrt-c">'+esc(t.slice(0,170))+'…</span><span class="pjrt-o">'+esc(T('Ocultar'))+'</span></summary><div class="noi18n pjrtx">'+(typeof rich==='function'?rich(t):esc(t))+'</div></details>':'<div class="noi18n pjrtx">'+esc(t)+'</div>'):'')+'</span></li>';};
  return '<ul class="pjlist pjfilas">'+[...veces.values()].map(li).join('')+'</ul>';
}
// Maestría con armas: cuántos tipos de arma puede dominar por clase y nivel, y cuáles ha elegido (se marcan en el inventario)
const pjMaesCupo=f=>{try{return Ficha.maestriaCupo(f,pjDatosClase()||{});}catch{return 0;}};
const pjMaesFija=f=>!!(f.maestrias||[]).length;   // una maestría elegida no se quita nunca; solo se cambia por otra tras un descanso largo
const pjSoloBarb=f=>!!f.niveles.length&&f.niveles.every(n=>fold(n.c)==='barbaro');   // el bárbaro solo domina armas cuerpo a cuerpo
/* En la hoja (suf vacío) solo se ven: no hay botones para quitar ni para elegir. Se eligen desde el arma del inventario o, con hueco libre o tras un descanso largo, en la ventana del asistente (suf '-a'), que además deja CAMBIAR una por otra. */
function pjMaesResumen(f,suf){suf=suf||'';
  const n=pjMaesCupo(f);if(!n)return '';const l=f.maestrias||[],libre=l.length<n,sb=pjSoloBarb(f),sel=new Set(l.map(fold));
  const dd=pjDatosClase()||{},op=[...new Map(compList('objetos').filter(x=>x.arma&&x.arma.mae&&Ficha.armaCompetente(f,dd,x.arma,x.n)&&!(sb&&x.arma.dist)&&!sel.has(fold(x.n))).map(x=>[fold(x.n),x.n])).values()].sort((a,b)=>a.localeCompare(b,'es'));
  const opts=op.map(o=>'<option>'+esc(o)+'</option>').join('');
  return '<div class="pjmaes noi18n"><div class="pjmaes-h"><b>'+esc(T('Maestrías elegidas'))+'</b><span class="pjmaes-n">'+Math.min(l.length,n)+'/'+n+'</span></div>'
    +'<div class="pjmaes-l">'+(l.length?l.map(m=>{const x=compFind('objetos',m);return '<span class="pjtag fija"><span>'+esc(m)+'</span>'+(x&&x.arma&&x.arma.mae?'<em>'+esc(x.arma.mae)+'</em>':'')+'</span>';}).join(''):'<span class="pcsub">'+esc(T('ninguna todavía'))+'</span>')+'</div>'
    +(suf&&libre&&op.length?'<div class="pjrow"><select id="pjmae-s'+suf+'" aria-label="'+esc(T('Tipo de arma'))+'"><option value="">'+esc(T('Elegir tipo de arma…'))+'</option>'+opts+'</select><button type="button" class="btn sm" data-act="pjmaeadd" data-i="pjmae-s'+suf+'">'+esc(T('Añadir'))+'</button></div>':'')
    +(suf&&!libre&&f.maesCambio&&op.length?'<div class="pjrow"><select id="pjmae-o'+suf+'" aria-label="'+esc(T('Maestría que sale'))+'"><option value="">'+esc(T('Cambiar…'))+'</option>'+l.map(m=>'<option>'+esc(m)+'</option>').join('')+'</select><span aria-hidden="true">→</span><select id="pjmae-n'+suf+'" aria-label="'+esc(T('Maestría que entra'))+'"><option value="">'+esc(T('por…'))+'</option>'+opts+'</select><button type="button" class="btn sm" data-act="pjmaecamb" data-i="'+suf+'">'+esc(T('Cambiar'))+'</button></div>':'')
    +(suf?'':'<small class="pcsub">'+esc(libre?T('Elígelas marcando «Maestría» en el arma del inventario. Una vez elegida no se quita; solo se cambia por otra tras un descanso largo.'):T('Fijadas: no se pueden quitar. Tras un descanso largo puedes cambiar una por otra.'))+'</small>')+'</div>';
}
/* Formas de Forma salvaje (f.formas): bestias del compendio que el druida conoce. Cuántas y de qué VD sale de los datos de la clase (Ficha.formasCupo). Se eligen al subir de nivel y se sustituyen una a una tras el descanso largo. */
const pjFormasCupo=f=>{try{const dd=pjDatosClase();return dd?Ficha.formasCupo(f,dd):{n:0,vd:0,vuelo:0};}catch{return {n:0,vd:0,vuelo:0};}};
function pjFormasHTML(f,suf){suf=suf||'';
  const cu=pjFormasCupo(f);if(!cu.n&&!f.formas.length)return '';
  const info=n=>{let c=null;try{c=compFind('criaturas',n);}catch{}return c?'VD '+c.cr+(c.sp?' · '+c.sp:''):'';};
  let cs=[];try{cs=compList('criaturas');}catch{}
  const tiene=new Set(f.formas.map(fold)),cand=cs.filter(c=>Ficha.formaValida(c,cu)&&!tiene.has(fold(c.n))).sort((a,b)=>a.n.localeCompare(b.n,'es')),opts=cand.map(c=>'<option value="'+esc(c.n)+'">'+esc(c.n+' (VD '+c.cr+')')+'</option>').join('');
  const falta=cu.n-f.formas.length,sus=suf&&f.dec&&f.dec['druida-formas'];
  const vd=cu.vd<1&&cu.vd>0?'1/'+Math.round(1/cu.vd):String(cu.vd);
  return '<div class="pjmaes noi18n"><div class="pjmaes-h"><b>'+esc(T('Formas conocidas'))+'</b><span class="pjmaes-n">'+Math.min(f.formas.length,cu.n)+'/'+cu.n+'</span></div>'
    +'<div class="pjmaes-l">'+(f.formas.length?f.formas.map(n=>'<span class="pjtag fija"><span>'+esc(n)+'</span><em>'+esc(info(n))+'</em></span>').join(''):'<span class="pcsub">'+esc(T('ninguna todavía'))+'</span>')+'</div>'
    +(suf&&falta>0&&cand.length?'<div class="pjrow"><select id="pjfor-a'+suf+'" aria-label="'+esc(T('Forma'))+'"><option value="">'+esc(T('Elegir forma…'))+'</option>'+opts+'</select><button type="button" class="btn sm" data-act="pjformaadd" data-i="'+suf+'">'+esc(T('Añadir'))+'</button></div>':'')
    +(suf&&falta<=0&&sus&&cand.length?'<div class="pjrow"><select id="pjfor-o'+suf+'" aria-label="'+esc(T('Forma que sale'))+'"><option value="">'+esc(T('Cambiar…'))+'</option>'+f.formas.map(n=>'<option>'+esc(n)+'</option>').join('')+'</select><span aria-hidden="true">→</span><select id="pjfor-n'+suf+'" aria-label="'+esc(T('Forma que entra'))+'"><option value="">'+esc(T('por…'))+'</option>'+opts+'</select><button type="button" class="btn sm" data-act="pjformasus" data-i="'+suf+'">'+esc(T('Cambiar'))+'</button></div>':'')
    +'<small class="pcsub">'+esc(T('Solo bestias de VD'))+' '+esc(vd)+' '+esc(T('o menos'))+(cu.vuelo?'':', '+esc(T('sin velocidad de vuelo')))+'. '+esc(T('Tras un descanso largo puedes sustituir una por otra.'))+'</small></div>';
}
// texto de un rasgo: una línea por párrafo, «- » = viñeta, **negrita**
function pjRasTxt(t){return String(t||'').replace(/N\.\? /g,'N.º ').split('\n').filter(l=>l.trim()).map(l=>/^- /.test(l)?rich(l):'<p class="pjrtp">'+rich(l)+'</p>').join('');}
const pjIni=s=>{s=String(s||'');return s.charAt(0).toUpperCase()+s.slice(1);};
/* En qué nivel de clase llega cada rasgo: sale de la tabla de la clase y de los rasgos de la subclase elegida. → Map(nombre sin tildes → {c, nm, nv}) */
function pjRasNivel(f){
  const m=new Map();let dd=null,tx=[];try{dd=pjDatosClase();tx=compList('rasgos',true);}catch{}
  if(!dd)return m;const sc=fold(f.subclase||'');
  for(const [c,lv] of Object.entries(Ficha.clases(f))){
    const d=dd[c];if(!d||!d.prog||!Array.isArray(d.prog.filas))continue;
    const put=(n,nv)=>{const k=fold(n);if(k&&!m.has(k))m.set(k,{c,nm:d.n||c,nv});};
    d.prog.filas.forEach((fi,i)=>{if(i<lv)for(const n of fi.rasgos||[]){put(n,i+1);put(String(n).replace(/\s*\(.*\)\s*$/,''),i+1);}});
    if(sc)for(const x of tx)if(x&&x.tipo==='Rasgo de subclase'&&fold(x.cls||'')===fold(d.n||'')&&fold(x.sub||'')===sc&&+x.nv)put(x.base||x.n,+x.nv);
  }
  return m;
}
function pjRasHTML(f){   // en pantalla un rasgo con usos solo dice su recarga: los contadores están en la columna izquierda (y en el PDF, que los dibuja prtHoja)
  const li=r=>{const q=r.r&&f.recursos.find(x=>x.id===r.r);
    return '<li><span style="flex:1 1 0;min-width:0"><b class="noi18n">'+esc(pjIni(r.n))+'</b>'+(q?' <small class="pcsub">'+esc(q.rec==='corto'?T('Descanso corto'):q.rec==='largo'?T('Descanso largo'):T('Sin recarga'))+'</small>':'')+(r.txt?(r.txt.length>200?'<details class="pjrastxt"><summary class="noi18n"><span class="pjrt-c">'+esc(r.txt.replace(/\*\*/g,'').replace(/^- /gm,'').replace(/N\.\? /g,'N.º ').replace(/\s+/g,' ').slice(0,170))+'…</span><span class="pjrt-o">'+esc(T('Ocultar'))+'</span></summary><div class="noi18n pjrtx">'+pjRasTxt(r.txt)+'</div></details>':'<div class="noi18n pjrtx">'+pjRasTxt(r.txt)+'</div>'):'')+(fold(r.n)==='maestria con armas'?pjMaesResumen(f):'')+'</span>'
     +(PJROL==='dm'?'<button type="button" class="btn sm danger" data-act="pjrasdel" data-confirm data-id="'+esc(r.id)+'" aria-label="'+esc(T('Quitar')+' «'+pjIni(r.n)+'»')+'" title="'+esc(T('Quitar este rasgo de la hoja'))+'">×</button>':'')+'</li>';};
  if(!f.rasgos.length)return '<p class="pcsub">'+esc(T('Sin rasgos.'))+'</p>';
  const niv=pjRasNivel(f),multi=Object.keys(Ficha.clases(f)).length>1,orden=Object.keys(Ficha.clases(f)),G=new Map();
  for(const r of f.rasgos){   // un bloque por nivel de clase; lo que no sale de la tabla (especie, dotes, manuales) va primero
    const k=fold(r.n),x=niv.get(k)||niv.get(fold(String(r.n).split(': ')[0]))||null,gk=x?orden.indexOf(x.c)*100+x.nv:-1;
    if(!G.has(gk))G.set(gk,{t:x?(multi?x.nm+' · ':'')+T('Nivel')+' '+x.nv:T('Especie y otros'),l:[]});
    G.get(gk).l.push(r);}
  if(G.size===1&&G.has(-1))return '<ul class="pjlist pjfilas">'+f.rasgos.map(li).join('')+'</ul>';
  return [...G.entries()].sort((a,b)=>a[0]-b[0]).map(([,g])=>'<section class="pjrgrp"><h4 class="pjsubt pjrgh"><span class="noi18n">'+esc(g.t)+'</span> <small>'+g.l.length+' '+esc(T(g.l.length===1?'rasgo':'rasgos'))+'</small></h4><ul class="pjlist pjfilas">'+g.l.map(li).join('')+'</ul></section>').join('');
}
const PJ_LISTA={estados:'Estados',res:'Resistencias',inm:'Inmunidades',vul:'Vulnerabilidades',idiomas:'Idiomas',armas:'Armas',armaduras:'Armaduras',herramientas:'Herramientas'};
/* Opciones de estados, resistencias, inmunidades y vulnerabilidades: salen de las reglas del compendio (estados) y de su tabla «Tipos de daño». */
function pjOpcionesLista(k){
  let R=[];try{R=compList('reglas',true);}catch{}
  const E24=['Agarrado','Apresado','Asustado','Aturdido','Cansancio','Cegado','Derribado','Ensordecido','Envenenado','Hechizado','Incapacitado','Inconsciente','Invisible','Paralizado','Petrificado'];   // los estados de las reglas 2024
  /* los 15 de siempre más los que traigan tus módulos: no faltan aunque la copia cargada del manual sea anterior o los traiga con otra categoría */
  const est=[...new Set(E24.concat(R.filter(x=>x&&fold(x.cat||'')==='estados').map(x=>x.n)))].sort((a,b)=>a.localeCompare(b,'es'));
  const tr=R.find(x=>x&&fold(x.n||'')==='tipos de dano'),dm=[];
  if(tr)for(const m of String(tr.d||'').matchAll(/<tr><td>([^<]+)<\/td>/g))dm.push(m[1].trim());
  const dano=dm.length?dm:Object.values(DMG).map(v=>v[0].toUpperCase()+v.slice(1));
  return k==='estados'?[['',est]]:k==='inm'?[['Estados',est],['Tipos de daño',dano]]:k==='res'||k==='vul'?[['',dano]]:null;
}
/* Las inmunidades se muestran en dos filas, cada una con su propio selector: a tipos de daño y a estados (las dos se guardan en la misma lista). */
function pjInmunidadesHTML(f){
  const [[,est],[,dano]]=pjOpcionesLista('inm'),L=f.defensas.inm,fila=(t,op,id)=>'<div class="pjrow"><b class="pjlistn">'+esc(T(t))+'</b>'
    +L.filter(v=>op.includes(v)).map(v=>'<button type="button" class="chip noi18n" data-act="pjlistdel" data-c="defensas" data-k="inm" data-v="'+esc(v)+'" title="'+esc(T('Quitar'))+'">'+esc(v)+' ×</button>').join('')
    +'<select id="'+id+'" aria-label="'+esc(T(t))+'" style="flex:1 1 160px;min-width:140px"><option value="">'+esc(T('Elige…'))+'</option>'+op.filter(v=>!L.includes(v)).map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('')+'</select>'
    +'<button type="button" class="btn sm" data-act="pjlistadd" data-c="defensas" data-k="inm" data-i="'+id+'">'+esc(T('Añadir'))+'</button></div>';
  const resto=L.filter(v=>!est.includes(v)&&!dano.includes(v));   // valores escritos antes a mano: se conservan y se pueden quitar
  return fila('Inmunidades a daño',dano,'pjl-defensas-inm')+fila('Inmunidades a estados',est,'pjl-defensas-inme')
    +(resto.length?'<div class="pjrow"><b class="pjlistn">'+esc(T('Otras'))+'</b>'+resto.map(v=>'<button type="button" class="chip noi18n" data-act="pjlistdel" data-c="defensas" data-k="inm" data-v="'+esc(v)+'" title="'+esc(T('Quitar'))+'">'+esc(v)+' ×</button>').join('')+'</div>':'');
}
function pjListaHTML(f,campo,claves){
  const fila=k=>campo==='defensas'&&k==='inm'?pjInmunidadesHTML(f):campo==='otras'&&k==='idiomas'?'<div class="pjrow"><b class="pjlistn">'+esc(T(PJ_LISTA[k]))+'</b>'+(f.otras.idiomas.length?f.otras.idiomas.map(v=>'<span class="chip noi18n">'+esc(v)+'</span>').join(''):'<span class="pcsub">'+esc(T('Ninguno todavía'))+'</span>')+'<small class="pcsub">'+esc(T('Se amplían al subir de nivel.'))+'</small></div>':campo==='otras'&&(k==='armas'||k==='armaduras')?'<div class="pjrow"><b class="pjlistn">'+esc(T(PJ_LISTA[k]))+'</b><span class="pjsvls">'+(k==='armas'?PJ_ARMAS:PJ_ARMR).map(x=>'<span class="pjsvl"><span class="pjmk" aria-hidden="true">'+(f.otras[k].includes(x)?'◆':'◇')+'</span> '+esc(T(x))+'</span>').join('')+'</span></div>':'<div class="pjrow"><b class="pjlistn">'+esc(T(PJ_LISTA[k]))+'</b>'+f[campo][k].map(v=>'<button type="button" class="chip noi18n" data-act="pjlistdel" data-c="'+campo+'" data-k="'+k+'" data-v="'+esc(v)+'" title="'+esc(T('Quitar'))+'">'+esc(v)+' ×</button>').join('')
   +(()=>{const g=campo==='defensas'?pjOpcionesLista(k):null;
     return g?'<select id="pjl-'+campo+'-'+k+'" aria-label="'+esc(T(PJ_LISTA[k]))+'" style="flex:1 1 160px;min-width:140px"><option value="">'+esc(T('Elige…'))+'</option>'
       +g.map(([t,L])=>{const o=L.filter(v=>!f[campo][k].includes(v)).map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('');return t?'<optgroup label="'+esc(T(t))+'">'+o+'</optgroup>':o;}).join('')+'</select>'
       :'<input id="pjl-'+campo+'-'+k+'" data-pjenter maxlength="60" aria-label="'+esc(T(PJ_LISTA[k]))+'" style="flex:1 1 120px;min-width:100px">';})()
   +'<button type="button" class="btn sm" data-act="pjlistadd" data-c="'+campo+'" data-k="'+k+'">'+esc(T('Añadir'))+'</button></div>';
  if(campo!=='defensas')return claves.map(fila).join('');
  /* estados, resistencias, inmunidades y vulnerabilidades: solo se ven las filas que tienen algo; el resto se despliega con un único «Añadir» */
  const lleno=k=>f.defensas[k]&&f.defensas[k].length,con=claves.filter(lleno),sin=claves.filter(k=>!lleno(k));
  return con.map(fila).join('')+(sin.length?'<details class="pjmas"><summary>+ '+esc(T('Añadir estado, resistencia, inmunidad o vulnerabilidad'))+'</summary>'+sin.map(fila).join('')+'</details>':'');
}
const PERS_CORTO_UI=['alineamiento','edad','altura','peso','ojos','piel','pelo'];
const PJ_PERS={alineamiento:'Alineamiento',lugar:'Lugar de origen',edad:'Edad',altura:'Altura',peso:'Peso',ojos:'Ojos',piel:'Piel',pelo:'Pelo',aspecto:'Aspecto',personalidad:'Personalidad',ideales:'Ideales',vinculos:'Vínculos',defectos:'Defectos',historia:'Historia'};
function pjPersHTML(f){
  return '<div class="pjrow">'+PERS_CORTO_UI.map(k=>'<label>'+esc(T(PJ_PERS[k]))+'<input data-pjf="pers.'+k+'" maxlength="60" value="'+esc(f.pers[k])+'"></label>').join('')+'</div>'
   +['lugar','aspecto','personalidad','ideales','vinculos','defectos','historia'].map(k=>'<h3>'+esc(T(PJ_PERS[k]))+'</h3><textarea data-pjf="pers.'+k+'" maxlength="3000" aria-label="'+esc(T(PJ_PERS[k]))+'">'+esc(f.pers[k])+'</textarea>').join('');
}
/* El nivel de cada conjuro sale del compendio (o de lo ya guardado en la ficha): no se elige a mano. Se agrupan en Trucos y Nivel I…IX, con los espacios de ese nivel en la cabecera. */
/* Bardo, hechicero y brujo cambian sus conjuros solo al subir de nivel (decisión «Truco/Trucos y conjuros»): en la hoja la casilla «Preparado» es de solo lectura. */
const PJ_PREP_NIVEL=['bardo','hechicero','brujo'];
const pjPrepSoloNivel=f=>{const c=f.niveles.map(n=>n.c).filter(k=>Ficha.CLASES[k]&&Ficha.CLASES[k].cast);return c.length>0&&c.every(k=>PJ_PREP_NIVEL.includes(k));};
/* De dónde viene un conjuro siempre preparado: el linaje o rasgo de la especie que lo da, o el rasgo (p. ej. Iniciado en la magia) cuyo texto lo nombra. */
function pjSpOrigen(f,n){
  const k=fold(n);
  try{const e=pjEspecieDe(f),it=e&&Ficha.espItems(f,e).find(i=>((i.ef&&i.ef.cj)||[]).some(c=>fold(c[0])===k));if(it)return it.n;}catch{}
  const r=(f.rasgos||[]).find(x=>{const t=fold(x.txt);return t.includes(k)&&t.includes('siempre preparado');});
  return r?r.n:'';
}
const pjSpLv=(f,n)=>{const sp=SPELLS[String(n).toLowerCase()];return sp&&sp.lv!=null&&sp.lv!==''?+sp.lv||0:f.magia.niv[n]||0;};
/* Columnas de la lista de conjuros (como en Roliando): nombre y escuela, alcance, ataque o CD, daño, notas (tiempo, duración, componentes, concentración, ritual). */
const pjHv=(tab,n)=>(tab==='conjuros'?SPELLS[String(n).toLowerCase()]:compFind(tab,n))?' data-hv="'+tab+':'+esc(n)+'"':'';   // ficha emergente del compendio al pasar el ratón
const pjSpAlc=rg=>{const c=/(\d+)\s*cas/.exec(rg||''),m=/(\d+(?:[.,]\d+)?)\s*m\b/.exec(rg||'');if(c)return c[1]+' '+T('casillas');if(m)return (Math.round(parseFloat(m[1].replace(',','.'))/1.5*2)/2).toString().replace('.',',')+' '+T('casillas');return String(rg||'');};   // 1 casilla = 1,5 m
function pjSpNotas(sp){
  const ct0=String(sp.ct||''),base=ct0.split(',')[0].trim(),ct=/^(acci[oó]n|reacci[oó]n|acci[oó]n adicional)$/i.test(base)?'1 '+base.toLowerCase():base,dur=/^instant/i.test(sp.dur||'')?'':String(sp.dur||'').replace(/^Hasta\s+/i,'');
  const flag=(sp.conc===true||sp.conc==='True'?'<b class="pjsp-f"'+pjHv('reglas','Concentración')+'>'+esc(T('Conc.'))+'</b>':'')+(sp.rit===true||sp.rit==='True'?'<b'+pjHv('reglas','Ritual')+'>'+esc(T('Ritual'))+'</b>':'');
  return '<span'+(ct0!==base?' title="'+esc(ct0)+'"':'')+'>'+esc([ct,dur,String(sp.comp||'').replace(/,\s*/g,' ')].filter(Boolean).join(' · '))+'</span>'+(flag?'<small>'+flag+'</small>':'');
}
function pjMagiaHTML(f,partes){
  const fijo=pjPrepSoloNivel(f),mg=Ficha.magia(f),esp=Ficha.espacios(f),RM=['I','II','III','IV','V','VI','VII','VIII','IX'];
  const grupos={};for(const n of f.conjuros.slice().sort((x,y)=>x.localeCompare(y,'es')))(grupos[pjSpLv(f,n)]=grupos[pjSpLv(f,n)]||[]).push(n);
  const cel=(l,h,c)=>'<span class="pjspc'+(c?' '+c:'')+'" data-l="'+esc(T(l))+'">'+h+'</span>';
  const fila=(n,lv)=>{const d=pjSpDatos(f,n,mg),sp=d&&d.sp;
    const imp=d&&mg&&d.tipo==='hit'?'<button type="button" class="rl" data-roll="hit" data-mod="'+mg.atq+'"'+penAttr(f)+' data-lbl="'+esc(n)+'" title="'+esc(T('Tirar ataque'))+'"'+claveAttr('ataque')+'>'+pjSgn(mg.atq)+'</button><small>'+esc(T('Ataque'))+'</small>'
      :d&&mg&&d.tipo==='save'?'<b>'+esc(T('CD'))+' '+mg.cd+'</b>'+(d.ab?'<small>'+esc(d.ab.toUpperCase())+'</small>':''):'';
    const dano=d&&d.dado?'<button type="button" class="rl" data-roll="dmg" data-ex="'+esc(d.dado)+'" data-ty="'+esc(d.dmg.toLowerCase())+'" title="'+esc(T(d.cura?'Tirar curación':'Tirar daño'))+'"'+(d.cura?' data-cura':'')+'>'+esc(d.dado)+'</button><small>'+esc([d.dmg,d.nota].filter(Boolean).join(' · '))+'</small>'+pjDanoOtro(d)+(d.L>lv?'<small class="pjsp-esp">'+esc(T('Espacio de nivel')+' '+d.L)+'</small>':''):'';
    const siempre=(f.magia.sp||[]).includes(n),por=siempre?pjSpOrigen(f,n):'';
    const arc=!siempre&&lv>5&&(f.recursos||[]).find(r=>r.a==='brujo:arcanum_'+lv),soloRit=!siempre&&!arc&&lv&&!f.magia.prep.includes(n)&&sp&&sp.rit&&Ficha.nivelClase(f,'mago')>0;   // Arcanum místico: se conoce y se lanza una vez por descanso largo; el mago lanza los rituales de su libro sin prepararlos
    const est=siempre?'':arc?'<span class="pjtag">'+esc(T('Arcanum'))+' '+(arc.max-arc.uso)+'/'+arc.max+'</span>':lv?'<label'+(fijo?' title="'+esc(T('Cambia al subir de nivel'))+'"':'')+'><input type="checkbox" data-pjspprep data-n="'+esc(n)+'"'+(f.magia.prep.includes(n)?' checked':'')+(fijo?' disabled':'')+'> '+esc(T('Preparado'))+'</label>':'';
    return '<li class="act" data-n="'+esc(n)+'">'
      +cel('Nombre','<b class="noi18n"'+pjHv('conjuros',n)+'>'+esc(n)+'</b>'+(sp&&SCHOOLS[sp.sch]?'<small>'+esc(SCHOOLS[sp.sch])+'</small>':'')+'','pjspn')
      +cel('Alcance',sp?'<span title="'+esc(sp.rg||'')+'">'+esc(pjSpAlc(sp.rg))+'</span>':'')+cel('Imp. / CD',imp)+cel(d&&d.cura?'Cura':'Daño',dano)+cel('Notas',sp?pjSpNotas(sp):'')
      +'<span class="pjspc ctl">'+est+(lv&&(siempre||f.magia.prep.includes(n))&&!Ficha.muerto(f)?'<button type="button" class="btn sm" data-act="pjsplanza" data-sp="'+esc(n)+'" data-lv="'+lv+'" aria-haspopup="dialog">'+esc(T('Lanzar'))+'</button>':arc&&!Ficha.muerto(f)?'<button type="button" class="btn sm" data-act="pjarcanum" data-sp="'+esc(n)+'" data-lv="'+lv+'"'+(arc.uso<arc.max?'':' disabled')+'>'+esc(T('Lanzar'))+'</button>':soloRit&&!Ficha.muerto(f)?'<button type="button" class="btn sm ghost" data-act="pjsplanza" data-rit="1" data-sp="'+esc(n)+'" data-lv="'+lv+'" aria-haspopup="dialog">'+esc(T('Ritual'))+'</button>':'')+'</span>'   // los conjuros no se borran desde la hoja: cambiarlos es una decisión (subida de nivel o descanso) con su propia pantalla
      +(siempre?'<span class="pjsp-sub"><span class="pjtag pjsiempre">'+esc(T('Siempre preparado'))+'</span>'+(por?'<span class="noi18n">'+esc(T('por'))+' '+esc(por)+'</span>':'')+'</span>':'')+'</li>';};
  const niveles=Object.keys(grupos).map(Number).sort((x,y)=>x-y);
  /* La aptitud mágica sale de la clase (o de la dote/especie al crear el personaje) y no se elige en la hoja: aquí solo se resume. Si aún no hay ninguna y la ficha ya tiene conjuros, se deja fijar una vez. */
  const pq=Ficha.preparadosCupo(f,pjDatosClase()||{});
  const res=mg?'<div class="pjstrip pjmgres">'+[...(pq&&pq.n?[['Preparados',pq.hay+' / '+pq.n,'']]:[]),['Aptitud mágica',T(ABN[mg.hab]),pjSgn(Ficha.mod(f.car[mg.hab]))],['CD de salvación',mg.cd,''],['Ataque',pjSgn(mg.atq),'']].map(([l,v,u])=>'<div class="pjst"><span class="pjstl">'+esc(T(l))+'</span><b class="pjstv">'+esc(v)+(u?'<small>'+esc(u)+'</small>':'')+'</b></div>').join('')+'</div>'
    :f.conjuros.length?'<div class="pjrow"><label>'+esc(T('Aptitud mágica'))+' <small class="pcsub">'+esc(T('se fija una sola vez'))+'</small><select data-pjf="magia.hab"><option value="">'+esc(T('Elegir…'))+'</option>'+Ficha.AB.map(a=>'<option value="'+a+'">'+esc(T(ABN[a]))+'</option>').join('')+'</select></label></div>':'';
  const cab='<div class="pjspcab" aria-hidden="true">'+['Nombre','Alcance','Imp. / CD','Daño','Notas',''].map(x=>'<span>'+esc(T(x))+'</span>').join('')+'</div>';
  const sec=lv=>{const L=grupos[lv],n=lv>0?esp.slots[lv-1]||0:0;
     return '<section class="pjsplv"><h4><span>'+esc(lv?T('Nivel')+' '+RM[lv-1]:T('Trucos'))+'</span> <small>'+L.length+'</small>'+(n?'<span class="pjsplv-e">'+pjPips(n,f.slotsUsados[lv-1],'pjslot',' data-lv="'+lv+'"',true)+'</span>':'')+'</h4><ul class="pjlist pjsptab">'+L.map(x=>fila(x,lv)).join('')+'</ul></section>';};
  if(partes)return {res,cab,niveles:niveles.map(lv=>[lv,sec(lv)])};   // Grimorio (encargo H): una página por nivel
  return res
   +(niveles.length?cab+niveles.map(sec).join('')
    :'<p class="pcsub">'+esc(T('Ninguno todavía'))+'</p>');
}
/* Hoja del personaje: resumen fijo a la izquierda (retrato, vida, recursos, descansos) y cinco pestañas a la derecha.
   Todos los paneles se pintan siempre y solo se ve el de la pestaña activa (data-tab del contenedor), así ningún control desaparece del DOM. */
let pjTab='combate';
const PJ_TABS=[['combate','Combate'],['rasgos','Rasgos'],['conjuros','Conjuros'],['inventario','Inventario'],['monturas','Monturas'],['notas','Notas']];
/* La última pestaña, «Configuración», solo existe para el máster: el jugador ni la ve en pantalla ni la tiene en la página. */
/* Un personaje muerto solo enseña el inventario (y, al máster, Configuración para devolverlo a la vida). */
/* Sin conjuros, sin espacios de conjuro y sin aptitud mágica (de clase, dote o especie) la pestaña Conjuros estaría vacía y no se enseña.
   El máster sigue pudiendo añadir un conjuro desde Configuración; en cuanto lo hace, la pestaña aparece. */
const pjTieneMagia=f=>{const e=Ficha.espacios(f);return f.conjuros.length>0||e.nivelCaster>0||!!e.pact||!!Ficha.magia(f);};
/* Con el Grimorio de la ficha (encargo H) las cintas son otras: Hoja (características, salvaciones, habilidades y competencias) es la nueva y la
   de entrada; Combate se queda con los ataques, los efectos de clase, los estados y las salvaciones contra muerte; Conjuros va antes que Rasgos. */
const GR_TABS=[['hoja','Hoja'],['combate','Combate'],['conjuros','Conjuros'],['rasgos','Rasgos'],['inventario','Inventario'],['monturas','Monturas'],['notas','Notas']];
let grTabElegida=false;   // la cinta la elige la persona: desde entonces la hoja ya no se abre por la Hoja
const pjTabs=f=>{const s=f?{f}:pjSel&&typeof pjGet==='function'?pjGet(pjSel):null,L=grFichaOn()?GR_TABS:PJ_TABS,
  b=s&&Ficha.muerto(s.f)?L.filter(x=>x[0]==='inventario'):s&&!pjTieneMagia(s.f)?L.filter(x=>x[0]!=='conjuros'):L;
  return PJROL==='dm'?[...b,['dm','Configuración']]:b;};
const PJ_TAB_ICO={hoja:'user',combate:'sword',conjuros:'book',rasgos:'star',inventario:'bag',monturas:'feather',notas:'scroll',dm:'gear'};   // los iconos de las lengüetas
/* Subclases que se pueden elegir: las de la clase principal (de los módulos); se eligen del nivel 3 en adelante y no se escriben a mano. */
function pjSubclases(f){
  const dd=pjDatosClase(),c=f.niveles[0]&&f.niveles[0].c,d=dd&&dd[c];if(!d)return [];
  const k=fold(d.n||''),S=new Set();
  try{for(const x of compList('rasgos',true)){if(!x||fold(x.cls||'')!==k)continue;if(x.tipo==='Subclase')S.add(x.sub||x.base||x.n);else if(x.tipo==='Rasgo de subclase'&&x.sub)S.add(x.sub);}}catch{}
  for(const x of Array.isArray(d.sub)?d.sub:[])S.add(x);
  return [...S].filter(Boolean).sort((a,b)=>a.localeCompare(b,'es'));
}
/* Elecciones de la especie en la hoja (linaje gigante, legado infernal, ancestro dracónico, tamaño…): cada opción muestra su ventaja y sus límites. */
const pjEspecieDe=f=>{try{return f&&f.especie?compFind('especies',f.especie):null;}catch{return null;}};
function espOps(e,f){   // las opciones de una elección: la lista de la especie o, en «Versátil», las dotes de origen de tus módulos; f: el personaje, para las que piden requisitos
  if(e.ops==='dotes-origen'){let L=[];try{L=compList('dotes');}catch{}
    return dotesDe(L.filter(x=>fold(x.cat||'')==='origen'));}
  if(e.ops==='dotes'){let L=[];try{L=compList('dotes');}catch{}   // Linaje personalizado: cualquier dote cuyos requisitos cumpla
    return dotesDe(f?Ficha.dotesElegibles(f,L,pjDatosClase()||{},1):[],L);}
  return Array.isArray(e.ops)?e.ops:[];
}
const dotesDe=(L,cat)=>L.map(x=>({v:x.n,n:x.n,d:pjwPlano((cat?cat.find(y=>y.n===x.n)||x:x).d).slice(0,200)})).sort((a,b)=>a.n.localeCompare(b.n,'es'));
/* los límites de una opción: cuándo se usa, cuántas veces, cada cuánto se recupera y lo que el texto restringe */
function espChips(o,pb){
  const c=[],uso=q=>(q.max==='pb'?T('usos = competencia')+(pb?' (+'+pb+')':''):q.max+' '+T(+q.max===1?'uso':'usos'))+' · '+T(q.rec==='corto'?'recarga con descanso corto o largo':'recarga con descanso largo');
  if(o.act)c.push(T(o.act));
  if(o.nv>1)c.push(T('Desde el nivel')+' '+o.nv);
  for(const q of o.rec||[])c.push((q.nv>1?T('Nivel')+' '+q.nv+': ':'')+((o.rec.length>1||(q.n&&q.n!==o.n))&&q.n?q.n+': ':'')+uso(q));
  if(o.lim)c.push(o.lim);
  return c.length?'<span class="pjlim"><b>'+esc(T('Límites'))+':</b> '+c.map(x=>'<span class="pjtag">'+esc(x)+'</span>').join(' ')+'</span>':'';
}
/* Subespecie (linaje elegido en el creador) para la cabecera de la hoja: «Gnomo de los bosques»; si el nombre no repite la especie, «Goliat (Frío de la escarcha)». */
function pjEspNombre(f){
  const e=pjEspecieDe(f);if(!f.especie)return '';
  const x=e&&Array.isArray(e.el)?e.el.find(y=>y.id==='linaje'):null,op=x&&espOps(x).find(o=>o.v===(f.lin.v||{}).linaje);
  if(!op)return f.especie;
  return fold(op.n).includes(fold(f.especie))?op.n:f.especie+' ('+op.n+')';
}
const HAB_NOM_UI=k=>Ficha.HAB_NOM[k]||k;
/* Especie y trasfondo: fijos, salen de la creación del personaje. */
function pjCompSel(campo,tab,f,etiqueta){
  const act=f[campo]||'';
  return '<span class="pjfijo noi18n" title="'+esc(T('Sale de la creación del personaje y no cambia'))+'">'+esc(act||'—')+'</span>';
}
function pjSubSel(f){
  const c=f.niveles[0]&&f.niveles[0].c,nv=c?Ficha.nivelClase(f,c):0,L=pjSubclases(f),act=f.subclase||'';
  if(act)return '<span class="pjfijo noi18n" title="'+esc(T('Se elige una vez y no cambia'))+'">'+esc(act)+'</span>';
  const bloqueada=nv<3;
  return '<select data-pjsub="1" aria-label="'+esc(T('Subclase'))+'"'+(bloqueada||!L.length?' disabled':'')+'><option value="">'+esc(bloqueada?T('Se elige en el nivel 3'):L.length?T('Elige una subclase'):T('Sin subclases disponibles'))+'</option>'
    +L.map(x=>'<option value="'+esc(x)+'"'+(x===act?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select>';
}
/* El archivo elegido como retrato: «tok» cuadrado de 160 px, «img» retrato grande (hasta 640 px). Devuelve un data URL o ''. */
/* «Visión y sentidos» (Ficha.vis…): se cambia aquí y de aquí la toma su ficha del mapa. */
const pjVisHTML=f=>'<p class="pcsub">'+esc(T('Lo que ve en el mapa. Sale solo de su especie, sus rasgos y sus dotes; escribe un número para cambiarlo (0 = no tiene).'))+'</p>'+visCamposHTML(f.vis,Ficha.visAuto(f),k=>'data-pjf="vis.'+k+'"');
/* CA del personaje: la calcula el motor desde la clase, la armadura y el escudo equipados (Bárbaro sin armadura: 10 + Des + Con…); ya no se escribe a mano. */
function pjCA(f){
  try{const s=Ficha.statblock(f,pjDatosClase()||{},pjEq,()=>null);return {v:s.ca.v,o:s.ca.o||'',vel:s.vel};}catch{return {v:f.ca,o:'',vel:f.vel};}
}
/* Pestaña «Configuración»: lo que solo toca el máster (añadir recursos y rasgos propios). */
function pjConfigDMHTML(f,recursos,registro,partes){
  if(partes){const pm=Ficha.muerto(f),P=pjConfigDMHTML(f,recursos,'',false),i=P.indexOf('<div class="pjbox"><h3>'+esc(T('Añadir un rasgo'))+'</h3>');   // Grimorio (encargo H): una página por sección
    if(pm)return [['muerte','Ha muerto',pjNotaMuerteHTML(f)],['revivir','Devolver a la vida',pjRevivirHTML(f)],['muertes','Historial de muertes',pjMuertesHTML(f)],['registro','',registro]];
    const j=P.indexOf('<div class="pjbox"><h3>'+esc(T('Añadir un conjuro'))+'</h3>'),m=pjMuertesHTML(f);
    return [['muertes','Historial de muertes',m],['recursos','Recursos',P.slice(m.length,i)],['rasgo','Añadir un rasgo',P.slice(i,j)],['conjuro','Añadir un conjuro',P.slice(j)],['registro','',registro]];}
  if(Ficha.muerto(f))return pjNotaMuerteHTML(f)+pjRevivirHTML(f)+pjMuertesHTML(f)+registro;   // muerto: solo se puede devolver a la vida
  const tope=Ficha.conjuroTope(f);   // nivel de conjuro más alto que puede lanzar; null = no lanza conjuros, sin tope
  return pjMuertesHTML(f)+'<p class="pcsub">'+esc(T('Solo la ves tú como máster. Lo que añadas aquí aparece en la hoja del jugador; los rasgos de clase ya se ponen solos por nivel.'))+'</p>'+recursos
   +'<div class="pjbox"><h3>'+esc(T('Añadir un rasgo'))+'</h3><div class="pjrow"><input id="pjg-n" data-pjenter maxlength="80" placeholder="'+esc(T('Nombre'))+'" aria-label="'+esc(T('Nombre'))+'" style="flex:1 1 160px"><input id="pjg-m" type="number" min="0" max="99" value="0" style="width:70px" aria-label="'+esc(T('Usos'))+'" title="'+esc(T('Usos (0 = sin usos)'))+'">'
   +'<select id="pjg-r" aria-label="'+esc(T('Recarga'))+'"><option value="largo">'+esc(T('Descanso largo'))+'</option><option value="corto">'+esc(T('Descanso corto'))+'</option><option value="">'+esc(T('Sin recarga'))+'</option></select></div>'
   +'<textarea id="pjg-t" maxlength="2000" placeholder="'+esc(T('Descripción'))+'" aria-label="'+esc(T('Descripción'))+'"></textarea><div class="pjrow"><button type="button" class="btn" data-act="pjrasadd">'+esc(T('Añadir'))+'</button></div></div>'
   +'<div class="pjbox"><h3>'+esc(T('Añadir un conjuro'))+'</h3><p class="pcsub">'+esc(T('Aparece en la pestaña Conjuros del jugador; allí se le fija el nivel y si está preparado.'))+'</p>'
   +'<div class="pjrow"><input id="pj-spin" list="'+(tope===null?'spells-dl':'pj-spin-dl')+'" maxlength="60" placeholder="'+esc(T('Busca un conjuro y pulsa Enter'))+'" aria-label="'+esc(T('Añadir conjuro'))+'" style="flex:1 1 220px">'
   +(tope===null?'':'<datalist id="pj-spin-dl">'+SPELL_LIST.filter(s=>!s.lv||s.lv<=tope).map(s=>'<option value="'+esc(s.n)+'">'+(s.lv?'Nivel '+s.lv:'Truco')+(s.en?' · '+esc(s.en):'')+'</option>').join('')+'</datalist>')   // solo los conjuros que puede lanzar (los trucos, siempre)
   +'<button type="button" class="btn" data-act="pjspadd">'+esc(T('Añadir conjuro'))+'</button></div></div>'+(registro||'');
}
function pjRetFile(file,t){
  if(t==='tok')return imgReduce(file,true).then(d=>d||'');
  return new Promise(res=>{
    if(!file||!/^image\/(png|jpeg|webp|gif|bmp)$/.test(file.type)){toast(T('Elige una imagen PNG, JPG o WebP'));return res('');}
    const u=URL.createObjectURL(file),im=new Image();
    im.onload=()=>{URL.revokeObjectURL(u);const d=imgComprimir(im,640,250000);if(!d)toast(T('La imagen es demasiado grande'));res(d);};
    im.onerror=()=>{URL.revokeObjectURL(u);toast(T('No se pudo leer la imagen'));res('');};im.src=u;
  });
}
/* Retratos: el normal y uno por cada estado de clase (furia, forma salvaje…) que lo sustituye mientras está activo. */
function pjRetratosHTML(f){
  const dd=pjDatosClase(),ests=[];
  if(dd){try{for(const e of Ficha.derivados(f,dd).estados)if(/^[a-z_]{1,24}$/.test(e.id)&&!ests.some(x=>x[0]===e.id))ests.push([e.id,e.n]);}catch{}}
  for(const k of Object.keys((f.ret&&f.ret.est)||{}))if(!ests.some(x=>x[0]===k))ests.push([k,k]);
  const fila=(k,n)=>{const r=k?((f.ret&&f.ret.est&&f.ret.est[k])||{}):(f.ret||{});
    const slot=(t,lab)=>'<span class="pjretslot">'+(r[t]?'<img class="pjretimg '+t+'" src="'+r[t]+'" alt="">':'<span class="pjretvac '+t+'"></span>')
      +'<label class="btn sm">'+esc(T(r[t]?'Cambiar':'Añadir')+' '+lab)+'<input type="file" accept="image/*" hidden data-pjret="'+k+'|'+t+'"></label>'
      +(r[t]?'<button type="button" class="btn sm ghost" data-act="pjretrm" data-k="'+k+'" data-t="'+t+'" aria-label="'+esc(T('Quitar')+' '+lab)+'">×</button>':'')+'</span>';
    return '<div class="pjretrow"><b>'+esc(k?n:T('Normal'))+'</b>'+slot('tok',T('token'))+slot('img',T('retrato grande'))+'</div>';};
  return '<p class="pcsub">'+esc(T('El token es el cuadrado pequeño (combate y mesa); el retrato grande sale en la hoja. Cada estado puede traer los suyos y los sustituye mientras está activo; si falta uno, se usa el normal.'))+'</p>'
    +fila('','')+ests.map(x=>fila(x[0],x[1])).join('');
}
/* Personaje muerto: aviso claro arriba, resumen reducido y, al máster, las formas de devolverlo a la vida. */
const pjFecha=t=>t?new Date(t).toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'}):'';
function pjMuertoBanner(f){
  const u=f.muertes[f.muertes.length-1],hay=u&&!u.vuelta,causa=hay?u.causa:f.agot>=6?'Cansancio de nivel 6':'Tres fallos en las salvaciones contra muerte o muerte instantánea';
  return '<div class="pjmuertobox" role="alert"><h2>'+esc(T('Personaje muerto'))+'</h2><p><b class="noi18n">'+esc(f.nombre)+'</b> · <span class="noi18n">'+esc(causa)+'</span>'+(hay&&u.t?' · '+esc(pjFecha(u.t)):'')+'.</p>'
    +(hay&&u.nota?'<p class="pjmnota noi18n">'+esc(u.nota)+'</p>':'')
    +'<p>'+esc(T('La ficha está bloqueada: solo se puede ver el inventario. No admite daño, curación, descansos, tiradas ni cambios.'))+'</p>'
    +'<p>'+esc(PJROL==='dm'?T('Para devolverlo a la vida, abre Configuración y elige un conjuro (Revivir, Alzar a los muertos, Resurrección…) o hazlo a mano.'):T('Solo el máster puede devolverlo a la vida.'))+'</p></div>';
}
/* Historial de muertes: se conserva siempre, también después de revivir. */
function pjMuertesHTML(f){
  if(!f.muertes.length)return '';
  return '<div class="pjbox pjmhist"><h3>'+esc(T('Historial de muertes'))+' <small class="pcsub">'+f.muertes.length+'</small></h3><ul class="pjlist">'
    +f.muertes.slice().reverse().map(m=>'<li><span class="noi18n"><b>'+esc(pjFecha(m.t))+'</b> · '+esc(m.causa)+(m.nota?'<br><i>'+esc(m.nota)+'</i>':'')
      +'<br><small class="pcsub">'+(m.vuelta?esc(T('Volvió a la vida'))+' · '+esc(m.via)+' · '+esc(pjFecha(m.vuelta)):esc(T('No ha vuelto')))+'</small></span></li>').join('')+'</ul></div>';
}
const PJ_REVIVIR=[['Revivir',3,'1','Muerto hace un minuto como mucho.'],['Alzar a los muertos',5,'1','Hasta 10 días muerto.'],['Resurrección',7,'max','Hasta un siglo muerto; vuelve con todos los PG.'],['Resurrección verdadera',9,'max','Hasta 200 años muerto; vuelve con todos los PG.']];
function pjNotaMuerteHTML(f){
  const u=f.muertes[f.muertes.length-1];
  return '<div class="pjbox"><h3>'+esc(T('Cómo murió'))+'</h3><p class="pcsub">'+esc(T('Quién o qué lo mató, dónde y cuándo. Queda en el historial de muertes para siempre.'))+'</p>'
    +'<textarea id="pjmuerte-nota" maxlength="300" aria-label="'+esc(T('Cómo murió'))+'" placeholder="'+esc(T('Ej.: aliento de fuego del dragón rojo en la cima del volcán'))+'">'+esc(u&&!u.vuelta?u.nota:'')+'</textarea>'
    +'<div class="pjrow"><button type="button" class="btn" data-act="pjmuertenota">'+esc(T('Guardar'))+'</button></div></div>';
}
function pjRevivirHTML(f){
  return '<div class="pjbox pjrev"><h3>'+esc(T('Devolver a la vida'))+'</h3><p class="pcsub">'+esc(T('Elige cómo vuelve. Se quitan las marcas de la muerte y la ficha se desbloquea. Si murió de cansancio, queda en el nivel 5. Revisa el conjuro: puede dejar penalizadores.'))+'</p>'
    +'<div class="pjrevl">'+PJ_REVIVIR.map(([n,lv,pg,d])=>'<button type="button" class="btn" data-act="pjrevivir" data-via="'+esc(n)+'" data-pg="'+pg+'"><b class="noi18n"'+pjHv('conjuros',n)+'>'+esc(n)+'</b><small>'+esc(T('Conjuro de nivel'))+' '+lv+' · '+(pg==='max'?esc(T('todos los PG')):'1 '+esc(T('PG')))+' · '+esc(T(d))+'</small></button>').join('')+'</div>'
    +'<div class="pjrow"><label>'+esc(T('A mano (decide el máster): PG con los que vuelve'))+'<input id="pjrev-pg" type="number" min="1" max="999" value="1"></label><button type="button" class="btn primary" data-act="pjrevivir" data-via="'+esc(T('A mano'))+'" data-pg="mano">'+esc(T('Devolver a la vida'))+'</button></div></div>';
}
function pjSheetHTML(f,lista){
  const camp=f.origen==='campana',N=Ficha.nivel(f),mx=Ficha.hpMax(f),pb=Ficha.prof(f),pct=mx?Math.round(100*f.hp/mx):0,col=pjCol(f),gr=grFichaOn();
  const inc=pjInconscPagina(f);   // a 0 PG sin estabilizar: la página de salvaciones contra muerte sustituye a la hoja (misma columna izquierda, sin cintas activas ni paginador); al salir se vuelve a la pestaña en la que estaba (pjTab no cambia)
  const gv=gr&&!inc&&grVista&&grVista.id===f.id&&!Ficha.muerto(f)?grVista:null;   // Grimorio (encargo G): descanso o subida de nivel como página propia del libro
  const dg=Ficha.dg(f),esp=Ficha.espacios(f);
  const inp=(c,v,ty,ex)=>'<input data-pjf="'+c+'" '+(ty==='number'?'type="number" ':'')+'value="'+esc(v)+'"'+(ex||'')+'>';
  const rt=Ficha.retratoActual(f),foto=rt.img||rt.tok;
  const dots=(n,u)=>'<span class="pjdots" aria-hidden="true">'+'◆'.repeat(Math.max(0,n-u))+'<i>'+'◆'.repeat(Math.min(n,u))+'</i></span>';
  const recarga=r=>r.rec==='corto'?T('Descanso corto'):r.rec==='largo'?T('Descanso largo'):T('Sin recarga');
  if(gr&&!grTabElegida&&pjTab==='combate')pjTab='hoja';   // Grimorio (encargo H): el libro se abre por la Hoja mientras no se elija otra cinta
  if(!pjTabs(f).some(x=>x[0]===pjTab))pjTab=pjTabs(f)[0][0];
  // ---- avisos (campaña, propuestas)
  const dead=Ficha.muerto(f);
  const rel=pjRelHTML(f);   // en campaña (franja del máster: estado, campaña, quién lo lleva) va dentro de Configuración; un personaje libre no tiene franja (sin copias)
  let av=(dead?'':pjIncSaltaAviso(f))+(camp?'':rel)+pjPendientesHTML(f);
  // ---- resumen (columna izquierda)
  let r='<aside class="pjres"><div class="pjid"><div class="pjrethd"><button type="button" class="pjfoto'+(rt.estado?' est':'')+'" data-act="pjtab" data-t="notas" data-open="ret" title="'+esc(T('Cambiar retrato'))+'" aria-label="'+esc(T('Cambiar retrato'))+'">'+(foto?'<img src="'+foto+'" alt="">':'<span class="pjav pjico">'+pjClsIco(f)+'</span>')+'</button>'
   +'<a class="btn sm ghost" href="#personajes">← '+esc(T('Personajes'))+'</a></div><div class="pjidtx">'
   +'<b class="pjname noi18n">'+esc(f.nombre)+'</b>'   // solo lectura: el nombre se cambia en Notas › Identidad
   +'<p class="pjcls"><b>'+esc(pjCls(f))+'</b>'+(new Set(f.niveles.map(n=>n.c)).size>1?' · '+esc(T('Nivel'))+' '+N:'')+(f.subclase?' · '+esc(f.subclase):'')+'</p>'
   +(!f.subclase&&f.niveles[0]&&Ficha.nivelClase(f,f.niveles[0].c)>=3&&pjSubclases(f).length?'<label class="pjelige">'+esc(T('Toca elegir subclase'))+pjSubSel(f)+'</label>':'')
   +'<p class="pjorg noi18n"><i>'+esc([pjEspNombre(f),f.trasfondo].filter(Boolean).join(' · '))+'</i> <span class="pjtag'+(gr?' grsello'+(camp?' grsello-camp':''):'')+'">'+esc(camp?T('De campaña'):T('Libre'))+'</span>'+(camp&&f.estado!=='activo'?' <span class="pjtag pjtag-'+f.estado+'">'+esc(T(PJEST[f.estado]))+'</span>':'')+'</p>'
   +(f.muertes.length?'<p class="pjvuelto" title="'+esc(f.muertes.map(m=>pjFecha(m.t)+': '+m.causa+(m.nota?' ('+m.nota+')':'')).join(' · '))+'">'+esc(f.muertes.length>1?T('Ha muerto')+' '+f.muertes.length+' '+T('veces'):T('Ha muerto una vez'))+' · <span class="noi18n">'+esc(f.muertes[f.muertes.length-1].causa)+'</span></p>':'')
   +(gr&&f.titulo?'<p class="grtitulo noi18n">'+esc(f.titulo)+'</p>':'')   // Grimorio: el título del personaje en lugar del lema de la clase
   +'</div></div><div class="pjvida">'+(gr?grVitHTML(f,mx,pct):'')+'<span class="pjlbl">'+esc(T('Puntos de vida'))+'</span><div class="pjrow">'+(anillosOn()?anillo(f.hp,mx,{etiqueta:T('Puntos de golpe'),cls:pjHpCls(pct),texto:Math.min(100,pct)+'%',tam:'g',valuetext:f.hp+' de '+mx+' puntos de golpe'+(f.temp?', '+f.temp+' temporales':'')}):'')+'<span class="pjhpnum">'+f.hp+' / '+mx+(f.temp?'<b class="pjtmpv" title="'+esc(T('PG temporales'))+'">+'+f.temp+'</b>':'')+'</span>'+'<span class="pjstate">'+esc(T(pjEstado(f.hp,mx,f.muerte.fa>=3)))+'</span>'
   +'<label class="pjinsp" title="'+esc(T('Inspiración'))+'"><input type="checkbox" data-pjchk="insp"'+(f.insp?' checked':'')+'><svg viewBox="0 0 24 30" width="22" height="27" aria-hidden="true"><path d="M12 2C12 2 4 12.5 4 19a8 8 0 0 0 16 0C20 12.5 12 2 12 2Z"/></svg><span>'+esc(T('Inspiración'))+'</span></label></div>'
   +'<div class="pjhp'+(anillosOn()?' con-anillo':'')+'"><i class="'+pjHpCls(pct)+'" style="width:'+pct+'%"></i></div>'   // con los anillos, el anillo de PG sustituye a la barra salvo en móviles estrechos, donde no cabe en la línea (CSS)
   +'<div class="pjvact"><input id="pj-amt" type="number" min="1" value="1" aria-label="'+esc(T('Cantidad'))+'"><div class="pjvbtn"><button type="button" class="btn sm danger" data-act="pjdano">'+esc(T('Daño'))+'</button><button type="button" class="btn sm" data-act="pjcura">'+esc(T('Curar'))+'</button><button type="button" class="btn sm" data-act="pjtemp" title="'+esc(T('Suma la cantidad como PG temporales. No se acumulan: te quedas con el mayor'))+'">'+esc(T('Temporales'))+'</button></div>'
   +(f.temp?'<div class="pjtmpl"><span>'+esc(T('PG temporales'))+' <b>'+f.temp+'</b></span><button type="button" class="btn sm ghost" data-act="pjtempquitar" aria-label="'+esc(T('Quitar los PG temporales'))+'">'+esc(T('Quitar'))+'</button></div>':'')+'</div>'+pjAdvHTML(f)+'</div>'   // pjAdvHTML: la ventaja de las tiradas de d20, en .pjvida para que se vea en todas las pestañas
   +'<ul class="pjfilas">'
   +(esp.nivelCaster||esp.pact?'<li class="pjfila-esp"><span>'+esc(T('Espacios'))+'</span><span class="pjgrupos">'+esp.slots.map((n,i)=>n?'<span class="pjgr"><small><span class="pjnv">'+esc(T('Nivel'))+' </span>'+['I','II','III','IV','V','VI','VII','VIII','IX'][i]+'</small>'+pjPips(n,f.slotsUsados[i],'pjslot',' data-lv="'+(i+1)+'"',true,T('Espacios de nivel')+' '+(i+1))+(gr?'<small class="grcuenta">'+(n-(f.slotsUsados[i]||0))+'/'+n+'</small>':'')+'</span>':'').join('')
     +(esp.pact?'<span class="pjgr"><small>'+esc(T('Pacto'))+'</small>'+pjPips(esp.pact.n,f.pactUsados,'pjpact','',true,T('Espacios de pacto'))+(gr?'<small class="grcuenta">'+(esp.pact.n-(f.pactUsados||0))+'/'+esp.pact.n+'</small>':'')+'</span>':'')+'</span></li>':'')
   +f.recursos.map(q=>'<li><span>'+esc(q.n)+'</span>'+pjPips(q.max,q.uso,'pjrec',' data-id="'+esc(q.id)+'"',pjRecBloq(q),q.n)+(gr?'<small class="grcuenta">'+(q.max-q.uso)+'/'+q.max+'</small>':'')+'</li>').join('')   // Grimorio: la cuenta «libres/total» a mano, como la de los huecos
   +Object.entries(dg).map(([c,q])=>'<li title="'+esc(T(CLSN[c]))+'"><span>'+esc(T('Dados de golpe'))+' <small class="pcsub">'+q.quedan+'d'+q.d+'</small></span>'+dots(q.total,q.usados)+'</li>').join('')
   +'</ul>'
   +'<div class="pjmuerte" role="group" aria-label="'+esc(T('Cansancio'))+'">'   // las salvaciones contra muerte ya no van aquí: a 0 PG la hoja entera pasa a ser su página (pjInconscHTML). Cansancio va ANTES del descanso
   +'<div class="pjmrow cans"><span>'+esc(T('Cansancio'))+'</span><span class="pjcirc pjcans6">'+[1,2,3,4,5,6].map(n=>'<button type="button" class="pjc'+(f.agot>=n?' on':'')+'" data-act="pjagot" data-n="'+n+'" aria-pressed="'+(f.agot>=n)+'" aria-label="'+esc(T('Cansancio'))+' '+n+'"></button>').join('')+'</span></div></div>'
   +'<div class="pjdesc"><span class="pjlbl">'+esc(T('Descanso'))+'</span><button type="button" class="btn sm" data-act="pjshort" title="'+esc(T('Descanso corto'))+'">'+esc(T('Corto'))+'</button><button type="button" class="btn sm" data-act="pjlong" data-confirm title="'+esc(T('Descanso largo'))+'">'+esc(T('Largo'))+'</button>'
   +(()=>{const n=pjDecPend(f).length;return n?'<button type="button" class="btn sm ghost" data-act="pjdecopen" title="'+esc(T('Cosas que puedes decidir ahora'))+'">'+esc(T('Decisiones'))+' ('+n+')</button>':'';})()+'</div>'
   +(pjRest&&!gv?pjRestHTML(f,dg):'')   // con la página del Grimorio (encargo G), el descanso corto va en la página derecha
   +'<div class="pjacc">'+(Ficha.puedeSubir(f,camp?{criterio:pjCriterio()}:null).ok?'<button type="button" class="btn sm primary" data-act="pjlevel">'+esc(T('Subir de nivel'))+'</button>':'')   // sin subida concedida (hito o XP) o en el nivel 20 no hay botón: así no hace falta un aviso
   +'<details class="pjmenu"><summary class="btn sm">'+esc(T(gr?'Imprimir y exportar':'Hoja'))+'</summary><div class="pjmenul"><button type="button" class="btn sm" data-act="pjstat">'+esc(T('Statblock'))+'</button><button type="button" class="btn sm" data-act="pjexport">'+esc(T('Exportar'))+'</button><button type="button" class="btn sm" data-act="pjprint">'+esc(T('Imprimir / guardar PDF'))+'</button></div></details></div></aside>';
  if(dead)r=pjIncRes(r,pjMuertoBanner(f));   // ficha bloqueada: la columna izquierda de siempre (identidad y PG, retrato en gris) sin controles ni descansos, con el aviso de muerte; el inventario se queda solo en la derecha
  // ---- franja de datos fijos
  const cc=pjCA(f),st=(l,v,u)=>'<div class="pjst"><span class="pjstl">'+esc(T(l))+'</span><b class="pjstv">'+(String(v).startsWith('<button')?v:esc(v))+(u?'<small>'+esc(u)+'</small>':'')+'</b></div>',vm=/^([\d.,]+)\s*(.*)$/.exec(String(cc.vel||f.vel).trim());
  const vs=Ficha.visDe(f),vo=Math.max(vs.osc,vs.ciega,vs.verd),mt=n=>String(n).replace('.',','),visSt=st('Ve a oscuras',vo?mt(vo):T('No'),vo?'m':'')+(vs.alc!=null?st('Alcance de su vista',mt(vs.alc),'m'):'');   // de un vistazo, el mayor de sus sentidos
  const franja='<div class="pjstrip">'+st('CA',cc.v)+st('Velocidad',vm?vm[1]:cc.vel,vm?vm[2]:'')+st('Iniciativa',pjTir(Ficha.iniciativa(f),T('Iniciativa'),f,'iniciativa'))+st('Competencia',pjSgn(pb))+st('Percepción pasiva',Ficha.pasiva(f,'percepcion'))+visSt+(f.agot>0?st('Cansancio','−'+(2*f.agot)):'')+'</div>';
  const abs='<div class="pjabs">'+Ficha.AB.map(a=>{const v=f.car[a],m=Ficha.mod(v);
    return '<div class="pjab"><span class="k">'+esc(T(ABK[a]))+'</span><span class="m">'+pjTir(m,T('Prueba de')+' '+T(ABN[a]),f,'prueba:'+a)+'</span>'+'<span class="lk" title="'+esc(T('Cambia solo al subir de nivel'))+'">'+v+'</span>'
     +'</div>';}).join('')+'</div>';
  // ---- paneles (con el Grimorio de la ficha, encargo H: los mismos bloques repartidos en páginas interiores, grPaneles)
  const pRecursosDM='<div class="pjbox"><h3>'+esc(T('Recursos'))+'</h3>'+(f.recursos.length?'<ul class="pjlist pjfilas">'+f.recursos.map(q=>'<li><span><b>'+esc(q.n)+'</b> <small class="pcsub">'+esc(recarga(q))+(q.cor?' · '+esc(T('1 en descanso corto')):'')+(q.a?' · '+esc(T('de la clase')):'')+'</small></span><span class="pjrow">'+pjPips(q.max,q.uso,'pjrec',' data-id="'+esc(q.id)+'"',pjRecBloq(q),q.n)+(q.a?'':'<button type="button" class="btn sm ghost" data-act="pjrecdel" data-id="'+esc(q.id)+'" aria-label="'+esc(T('Quitar'))+'">×</button>')+'</span></li>').join('')+'</ul>':'<p class="pcsub">'+esc(T('Sin recursos: ira, puntos de ki, inspiración…'))+'</p>')
   +'<div class="pjrow"><input id="pjr-n" placeholder="'+esc(T('Nombre'))+'" aria-label="'+esc(T('Nombre del recurso'))+'" maxlength="60"><input id="pjr-m" type="number" min="1" max="99" value="1" aria-label="'+esc(T('Usos'))+'"><select id="pjr-r" aria-label="'+esc(T('Recarga'))+'"><option value="largo">'+esc(T('Descanso largo'))+'</option><option value="corto">'+esc(T('Descanso corto'))+'</option><option value="">'+esc(T('Sin recarga'))+'</option></select><button type="button" class="btn sm" data-act="pjrecnew">'+esc(T('Añadir'))+'</button></div></div>';
  const pRecursos=f.recursos.length?'<div class="pjbox"><h3>'+esc(T('Recursos'))+'</h3><ul class="pjlist pjfilas">'+f.recursos.map(q=>'<li><span><b>'+esc(q.n)+'</b> <small class="pcsub">'+esc(recarga(q))+(q.cor?' · '+esc(T('1 en descanso corto')):'')+'</small></span>'+pjPips(q.max,q.uso,'pjrec',' data-id="'+esc(q.id)+'"',pjRecBloq(q),q.n)+'</li>').join('')+'</ul></div>':'';
  const pFormas=pjFormasHTML(f),pClase=pjClaseSecs(f),crit=pjCriterio(),sig=N<20?Ficha.XP[N]:0;
  const pDupEsp=(esp.nivelCaster||esp.pact?'<div class="pjbox pjdupesp"><h3>'+esc(T('Espacios de conjuro'))+'</h3><ul class="pjlist">'
     +esp.slots.map((n,i)=>n?'<li><span>'+esc(T('Nivel'))+' '+(i+1)+'</span>'+pjPips(n,f.slotsUsados[i],'pjslot',' data-lv="'+(i+1)+'"',true,T('Espacios de nivel')+' '+(i+1))+'</li>':'').join('')
     +(esp.pact?'<li><span>'+esc(T('Magia de pacto'))+' ('+esc(T('nivel'))+' '+esp.pact.nivel+')</span>'+pjPips(esp.pact.n,f.pactUsados,'pjpact','',true,T('Espacios de pacto'))+'</li>':'')+'</ul></div>':'');
  const pNotasCaja='<div class="pjbox"><h3>'+esc(T('Notas'))+'</h3><textarea data-pjf="notas" maxlength="5000" aria-label="'+esc(T('Notas'))+'">'+esc(f.notas)+'</textarea></div>'+(f.id!=null?relBox('pj:'+f.id):'');   // «Relacionadas»: qué notas de la campaña lo nombran (vacío y oculto si ninguna)
  const pDmSolo=camp&&PJROL==='dm'?(()=>{const tp={evento:['Evento','⚡'],nota:['Nota','✎'],secreto:['Secreto','🗝']};
    return '<div class="pjbox pjdm"><h3>🔒 '+esc(T('Solo para el máster'))+' <span class="pjtag">'+esc(T('Los jugadores no lo ven'))+'</span></h3>'
     +'<p class="pcsub">'+esc(T('Eventos, secretos y cosas que le ocurren a este personaje. No se exporta ni se comparte.'))+'</p>'
     +'<div class="pjrow" style="align-items:stretch"><select id="pjdm-t" aria-label="'+esc(T('Tipo'))+'">'+Object.entries(tp).map(([k,v])=>'<option value="'+k+'">'+v[1]+' '+esc(T(v[0]))+'</option>').join('')+'</select>'
     +'<textarea id="pjdm-x" maxlength="3000" placeholder="'+esc(T('Qué ha pasado…'))+'" aria-label="'+esc(T('Anotación del máster'))+'" style="flex:1 1 260px;min-height:56px"></textarea>'
     +'<button type="button" class="btn primary" data-act="pjdmadd">'+esc(T('Anotar'))+'</button></div>'
     +(f.dm.length?'<ul class="pjlist pjdmlist">'+f.dm.slice().reverse().map(x=>'<li class="pjdme"><span class="pjdmi">'+tp[x.tipo][1]+'</span><span style="flex:1 1 200px;min-width:0"><small class="pcsub noi18n">'+esc(new Date(x.t).toLocaleString())+' · </small><small class="pcsub">'+esc(T(tp[x.tipo][0]))+'</small><br><span class="noi18n" style="white-space:pre-wrap">'+esc(x.txt)+'</span></span><button type="button" class="btn sm ghost" data-act="pjdmdel" data-id="'+esc(x.id)+'" aria-label="'+esc(T('Quitar'))+'">×</button></li>').join('')+'</ul>':'<p class="pcsub">'+esc(T('Todavía no has anotado nada.'))+'</p>')+'</div>';})():'';
  const pIde='<div class="pjrow"><label>'+esc(T('Nombre'))+inp('nombre',f.nombre,'',' maxlength="80" class="noi18n" style="width:220px"')+'</label><label>'+esc(T('Especie'))+pjCompSel('especie','especies',f,'Especie')+'</label><label>'+esc(T('Trasfondo'))+pjCompSel('trasfondo','trasfondos',f,'Trasfondo')+'</label>'
    +'<label>'+esc(T('Subclase'))+pjSubSel(f)+'</label><label>'+esc(T('Tamaño'))+inp('tamano',f.tamano,'',' maxlength="20" style="width:110px"')+'</label></div>';
  const pExpT=camp?(crit==='xp'?'Experiencia':'Hitos'):'Experiencia',pExp='<div class="pjrow">'
    +((!camp||crit==='xp')?'<label>XP'+inp('xp',f.xp,'number',' style="width:110px"')+'</label>'+(N<20?'<span class="pcsub">'+esc(T('Siguiente nivel'))+': '+sig+' XP</span>':'<span class="pcsub">'+esc(T('Nivel máximo'))+'</span>'):'')
    +(camp&&crit==='hito'&&PJROL==='dm'?'<span>'+esc(T('Subidas concedidas'))+': <b>'+f.concedidas+'</b></span><button type="button" class="btn sm" data-act="pjconceder">'+esc(T('Conceder subida'))+'</button>':'')+'</div>';
  const pAcc='<div class="pjrow">'+pjUnirHTML(f)+pjEntregarHTML(f)+'<button type="button" class="btn" data-act="pjdup">'+esc(T('Duplicar'))+'</button><button type="button" class="btn danger" data-act="pjdel" data-confirm>'+esc(T('Borrar personaje'))+'</button></div>';
  const regL=f.registro.slice(-40).reverse().map(x=>'<li><small class="pcsub noi18n">'+esc(new Date(x.t).toLocaleString())+(x.por?' · '+esc(x.por):'')+'</small><span class="noi18n">'+esc(x.a+(x.d?': '+x.d:''))+'</span></li>').join('');
  const pRegistro='<details class="pjbox"><summary>'+esc(T('Registro de cambios'))+' ('+f.registro.length+')</summary><ul class="pjlist">'+regL+'</ul></details>';
  let pan;
  if(gr)pan=grPaneles(f,{abs,st,visSt,cc,vm,pb,esp,camp,rel,pRecursosDM,pRecursos,pFormas,pClase,pDupEsp,pNotasCaja,pDmSolo,pIde,pExpT,pExp,pAcc,regL});
  else{
  const pCombate=abs+pjMuerteAyuda(f)+pjEstadosHTML(f)+pjEfectosHTML(f)
   +pjDet('hab','Habilidades y salvaciones',pjHabHTML(f),pjPend(f,'habil','salvac'))+pjDet('atq','Ataques',pjAtqHTML(f),pjPend(f,'ataques'))
   +pjDet('def','Estados, resistencias y vulnerabilidades',pjListaHTML(f,'defensas',Ficha.DEFS),pjPend(f,'defensas'))+pjDet('vis','Visión y sentidos',pjVisHTML(f),pjPend(f,'vis'));
  const pRasgos=pjDet('ras','Rasgos y características de clase',pjRasHTML(f),pjPend(f,'rasgos'))+pRecursos+(pFormas?'<div class="pjbox"><h3>'+esc(T('Forma salvaje'))+'</h3>'+pFormas+'</div>':'')+pClase.map(c=>'<div class="pjbox"><h3>'+esc(T(c.t))+'</h3>'+c.h+'</div>').join('')
   +'<div class="pjbox"><h3>'+esc(T('Dotes'))+'</h3>'+pjDotesHTML(f)+'</div>'
   +pjDet('otr','Idiomas y competencias',pjListaHTML(f,'otras',Ficha.OTRAS),pjPend(f,'otras'));
  const pConjuros=pDupEsp
   +'<div class="pjbox"><h3>'+esc(T('Conjuros'))+pjPend(f,'conjuros','magia')+'</h3>'+pjMagiaHTML(f)
   +'<p class="pcsub">'+esc(T('Lo que lances en el combate gasta los espacios de esta ficha.'))+'</p></div>';
  /* Notas: lo que se escribe a menudo (notas, diario, anotaciones del máster) va a la vista; retrato, identidad, experiencia y personalidad quedan plegados. */
  const pNotas=pNotasCaja+(gdPuede(f)?pjDiaAccesoHTML(f):'')+pDmSolo   // el diario de otro personaje no es del jugador
   +pjDet('ret','Retrato',pjRetratosHTML(f))+pjDet('ide','Identidad',pIde)+pjDet('exp',pExpT,pExp)+pjDet('per','Personaje: personalidad e historia',pjPersHTML(f),pjPend(f,'pers'))+pAcc;
  pan={combate:pCombate,rasgos:pRasgos,conjuros:pConjuros,inventario:pjInventarioHTML(f),monturas:pjMonturasHTML(f),notas:pNotas,dm:PJROL==='dm'?(camp?rel:'')+pjConfigDMHTML(f,pRecursosDM,pRegistro):''};
  }
  return '<div class="pjsheet pjrol'+(dead?' pjmuerto':'')+'" data-tab="'+pjTab+'"'+(gv?' data-grvista="'+gv.modo+'"':'')+(inc?' data-grinc':'')+(gr&&!gv&&!inc?' data-grpags':'')+(gr&&grClase(f)?' data-clase="'+grClase(f)+'"':'')+(gr&&grNom(f)?' data-grnom="'+grNom(f)+'"':'')+' style="--pj:'+col+'">'
   +'<nav class="pjtabs lgus" role="tablist" aria-label="'+esc(T('Secciones de la hoja'))+'">'+pjTabs(f).map(([k,n])=>'<button type="button" role="tab" class="pjtab lgu" data-act="pjtab" data-t="'+k+'" aria-selected="'+(k===pjTab)+'"'+(inc?' disabled aria-disabled="true"':'')+'>'+lgIco(PJ_TAB_ICO[k])+esc(T(n))+'</button>').join('')+'</nav>'   // inconsciente: las cintas se ven, pero inertes
   +'<div class="pjhoja">'+av+'<div class="pjlay">'+(inc?pjIncRes(r):r)+'<div class="pjmain">'+(inc?pjIncHTML(f):gv?grVistaHTML(f,dg):(gr?'':franja)+pjTabs(f).map(([k])=>'<section class="pjpan" data-p="'+k+'" role="tabpanel">'+pan[k]+'</section>').join(''))+'</div></div>'+(gr&&!inc?grPieHTML():'')+'</div></div>';
}
/* Orden de las listas del inventario: solo cambia cómo se ven (no toca la ficha) y se recuerda en este equipo. Lo que no tiene peso, precio o categoría va siempre al final. */
export function _set_grTabElegida(v){return grTabElegida=v;}
export function _set_pjTab(v){return pjTab=v;}
export {pjVisHTML,pjTir,PJ_ABIERTO,pjDet,PJ_DADO,pjHabHTML,pjSpDatos,pjAtqMagicos,pjAtqMagicosHTML,pjAtqHTML,pjDotesHTML,pjMaesCupo,pjMaesFija,pjSoloBarb,pjMaesResumen,pjFormasCupo,pjFormasHTML,pjRasTxt,pjIni,pjRasNivel,pjRasHTML,PJ_LISTA,pjOpcionesLista,pjInmunidadesHTML,pjListaHTML,PERS_CORTO_UI,PJ_PERS,pjPersHTML,PJ_PREP_NIVEL,pjPrepSoloNivel,pjSpOrigen,pjSpLv,pjHv,pjSpAlc,pjSpNotas,pjMagiaHTML,pjTab,PJ_TABS,pjTieneMagia,GR_TABS,grTabElegida,pjTabs,pjSubclases,pjEspecieDe,espOps,espChips,pjEspNombre,HAB_NOM_UI,pjCompSel,pjSubSel,pjCA,pjConfigDMHTML,pjRetFile,pjRetratosHTML,pjFecha,pjMuertoBanner,pjMuertesHTML,PJ_REVIVIR,pjNotaMuerteHTML,pjRevivirHTML,pjSheetHTML};
