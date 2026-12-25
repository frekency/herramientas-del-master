import './ficha-completa.js';
import {esc} from '../nucleo/utilidades-iniciales.js';
import {compFind,objPeso} from '../compendio/bestiario.js';
import {fold} from '../compendio/conjuros-datos.js';
import {CLSN,pjRest} from './personajes-motor.js';
import {diaGet,pjInvCont,pjInvCqAct,pjInvExtra,pjInvResumen} from '../diario/diario-datos.js';
import {gdPuede} from '../diario/diario-libro.js';
import {pjPend} from './personajes.js';
import {pjDet,pjMaesCupo,pjSoloBarb} from './ficha-completa.js';
import {visCamposHTML} from '../compendio/ficha-criatura.js';
/* Un objeto es un libro (se abre, se escribe y se consulta: ficha-libro.js) si se añadió como tal (lib) o si el compendio lo trae en la categoría «Libro»; el «Libro» del Manual del Jugador es «equipo» ahí */
const objEsLibro=x=>!!x&&(x.k==='libro'||(x.k==='equipo'&&fold(x.n)==='libro'));
const pjEsLibro=i=>!!i&&!i.dia&&(!!i.lib||objEsLibro(compFind('objetos',i.n)));
const PJ_INV_ORD=[['alta','Orden de alta'],['nombre','Nombre'],['categoria','Categoría'],['peso','Peso'],['valor','Valor']];
const PJ_MON_ORO={pc:.01,pp:.1,pe:.5,po:1,ppt:10};
let pjInvOrd=(()=>{try{const [k,d]=String(Store.root.get('pj-invord')||'').split('|');return {k:PJ_INV_ORD.some(x=>x[0]===k)?k:'alta',d:d==='-'?-1:1};}catch{return {k:'alta',d:1};}})();
function pjInvOrdSet(k,d){pjInvOrd={k:PJ_INV_ORD.some(x=>x[0]===k)?k:pjInvOrd.k,d:d==null?pjInvOrd.d:d<0?-1:1};try{Store.root.set('pj-invord',pjInvOrd.k+'|'+(pjInvOrd.d<0?'-':'+'));}catch{}}
/* precio del compendio («25 po», «5 pp», «2,5 po») en piezas de oro; null si no hay precio legible */
function pjPrecioOro(p){const m=/(\d[\d.,]*)\s*(ppt|pc|pp|pe|po)\b/i.exec(String(p||''));if(!m)return null;
  let n=m[1];n=/^\d{1,3}(\.\d{3})+$/.test(n)?n.replace(/\./g,''):n.replace(',','.');n=parseFloat(n);return Number.isFinite(n)?n*PJ_MON_ORO[m[2].toLowerCase()]:null;}
/* ordena una lista de objetos del inventario según pjInvOrd; pesoDe(i) da el peso por unidad */
function pjInvOrdenar(L,pesoDe){
  const {k,d}=pjInvOrd;if(k==='alta')return d<0?L.slice().reverse():L;
  const rango={arma:1,armadura:2,herramienta:3,equipo:4,libro:4,magico:5};
  const clave=i=>{const x=compFind('objetos',i.n);
    if(k==='nombre')return fold(i.n);
    if(k==='peso')return (Number(pesoDe(i))||0)*i.q;   // el que se ve en la fila: peso de la unidad × cantidad
    if(k==='valor')return x?pjPrecioOro(x.precio):null;
    const t=x?(x.t||''):(i.nota||'');return t?(x?rango[x.k]||9:9)+' '+fold(t):null;};   // categoría: armas, armaduras, herramientas, equipo, mágicos y luego lo propio
  const ks=new Map(L.map(i=>[i,clave(i)]));
  return L.slice().sort((a,b)=>{const x=ks.get(a),y=ks.get(b);
    if(x==null||y==null)return x==null&&y==null?fold(a.n).localeCompare(fold(b.n),'es'):x==null?1:-1;   // sin dato, siempre al final
    const c=typeof x==='number'?x-y:String(x).localeCompare(String(y),'es');
    return c?c*d:fold(a.n).localeCompare(fold(b.n),'es');});
}
/* Pestaña Inventario: mochila y lo que va encima por separado, bolsa con total en oro, carga contra capacidad y sintonía (máx. 3). */
/* Contenedores: un objeto con «cap» (kg que aguanta) y «red» (% que reduce el peso de lo de dentro). Los de serie (Mochila, Bolsa…) dicen «soporta hasta N kg» en su texto: aguantan ese peso y no reducen nada. */
/* Mete en el inventario lo que trae un contenedor del compendio y lo guarda dentro (si no cabe por peso, queda suelto en la mochila). */
function pjLlenaCont(f,x){
  const cid=(f.inventario.find(i=>i.n.toLowerCase()===String(x.n).toLowerCase())||{}).id,cap=Number(x.cap)>0?Number(x.cap):0;if(!cid)return f;
  for(const c of x.cont){const o=compFind('objetos',c.n),mu=!!o&&(/munici/i.test((o.t||'')+' '+o.n)||/^(flecha|virote)$/i.test(o.n)||!!o.cons);
    let r=Ficha.invAnadir(f,{n:o?o.n:c.n,q:c.q,nota:o?[o.t,o.r].filter(Boolean).join(', ').slice(0,200):'',peso:(o?objPeso(o):0)||0,sint:!!(o&&o.s),uso:o&&o.uso!=null&&+o.uso>0?Math.min(999,+o.uso):0,rec:o&&o.rec,mun:mu});
    if(!r.ok)continue;f=r.f;const id=(f.inventario.find(i=>i.n.toLowerCase()===(o?o.n:c.n).toLowerCase())||{}).id;
    if(id){r=Ficha.invGuardar(f,id,cid,{cap,peso:i=>i.peso});if(r.ok)f=r.f;}}
  return f;
}
/* Mete en la ficha q unidades de un objeto del compendio, con su peso, sus cargas y lo que lleva dentro si es un contenedor. x: el del compendio o solo {n}, un objeto propio. Devuelve lo que Ficha.invAnadir */
function pjMeteComp(f,x,q){
  const mu=/munici/i.test((x.t||'')+' '+x.n)||/^(flecha|virote)$/i.test(x.n),cg=/(\d+)\s+cargas/i.exec(String(x.d||'').replace(/<[^>]+>/g,' '));
  const ya=f.inventario.some(i=>i.n.toLowerCase()===String(x.n).toLowerCase()),r=Ficha.invAnadir(f,{n:x.n,q,nota:[x.t,x.r].filter(Boolean).join(', ').slice(0,200),peso:objPeso(x)||0,sint:!!x.s,uso:x.uso!=null&&+x.uso>0?Math.min(999,+x.uso):cg?+cg[1]:0,rec:x.rec,mun:mu||!!x.cons,lib:objEsLibro(x),pag:x.pag});   // un libro es un ejemplar propio con su texto: nunca se suma a otro igual
  if(r.ok&&!ya&&Array.isArray(x.cont)&&x.cont.length&&q===1)r.f=pjLlenaCont(r.f,x);   // un contenedor nuevo llega con lo que lleva dentro
  return r;
}
function pjContDe(i){const x=compFind('objetos',i.n);if(!x)return null;
  if(Number(x.cap)>0)return {cap:Number(x.cap),red:Math.min(100,Math.max(0,Number(x.red)||0))};
  const m=/soporta hasta ([\d.,]+)\s*kg/i.exec(String(x.d||'').replace(/<[^>]+>/g,' '));return m?{cap:parseFloat(m[1].replace(',','.')),red:0}:null;}
/* Pestaña Monturas: hasta 6 por personaje, del Manual del Jugador (cada una soporta un peso fijo) o propias. Cada una tiene nombre, descripción, imagen y un inventario propio;
   los objetos se pasan entre el inventario del personaje y el de la montura sin pasarse de su capacidad. Su perfil (PG, CA, velocidad, tamaño, plazas y sentidos) es el que lleva al salir al mapa. */
const PJM_TAM=[[1,'Mediana (1 casilla)'],[2,'Grande (2×2)'],[3,'Enorme (3×3)'],[4,'Gargantuesca (4×4)'],[5,'5×5 casillas'],[6,'6×6 casillas']];
let pjMontSel='';
function pjPesoDe(i){const p=objPeso(compFind('objetos',i.n));return p!=null?p:i.peso;}   // el peso se lee del compendio; lo copiado al inventario es solo respaldo
function pjMonturasHTML(f,partes){
  const kg=n=>String(Math.round(n*100)/100).replace('.',',')+' kg',ms=f.mnt||[],m=ms.find(x=>x.id===pjMontSel)||ms[0],lleno=ms.length>=Ficha.MAX_MONTURAS;
  const optsPhb=(sel)=>Ficha.MONTURAS.map(([n,c,p])=>'<option value="'+esc(n)+'"'+(n===sel?' selected':'')+'>'+esc(n)+' · '+esc(kg(c))+' · '+esc(p)+'</option>').join('');
  const alta='<details class="pjbox pjmalta"'+(ms.length&&!partes?'':' open')+'><summary>'+esc(T('Añadir una montura'))+' <span class="pjtag">'+ms.length+'/'+Ficha.MAX_MONTURAS+'</span>'+pjPend(f,'mnt')+'</summary>'
    +(lleno?'<p class="pcsub">'+esc(T('Ya tienes el máximo de monturas.'))+'</p>'
     :'<h4>'+esc(T('Del Manual del Jugador'))+'</h4><p class="pcsub">'+esc(T('Cada una soporta el peso que indica el manual (capacidad de carga).'))+'</p>'
      +'<div class="pjrow"><select id="pjm-t" aria-label="'+esc(T('Montura del manual'))+'" style="flex:1 1 220px">'+optsPhb('')+'</select><input id="pjm-n" maxlength="60" placeholder="'+esc(T('Su nombre (opcional)'))+'" aria-label="'+esc(T('Nombre de la montura'))+'" style="flex:1 1 160px"><button type="button" class="btn" data-act="pjmontadd">'+esc(T('Añadir'))+'</button></div>'
      +'<h4>'+esc(T('Personalizada'))+'</h4><p class="pcsub">'+esc(T('Para un animal, criatura o vehículo que no sale en el manual: tú eliges cuánto aguanta.'))+'</p>'
      +'<div class="pjrow"><input id="pjm-pn" maxlength="60" placeholder="'+esc(T('Nombre'))+'" aria-label="'+esc(T('Nombre de la montura propia'))+'" style="flex:1 1 200px"><label class="pcsub">'+esc(T('Capacidad'))+' <input id="pjm-pc" type="number" min="0" max="9999" step="0.5" value="100" style="width:90px"> kg</label><button type="button" class="btn" data-act="pjmontnew">'+esc(T('Crear'))+'</button></div>')
    +'</details>';
  const intro='<p class="pcsub">'+esc(T('Las monturas de tu personaje: su nombre, su descripción, su imagen y lo que lleva, con el peso que aguantan.'))+'</p>';
  if(!m)return partes?{intro,chips:'',alta,ms:[],vacio:'<p class="pcsub">'+esc(T('Todavía no tienes ninguna montura.'))+'</p>'}:'<div class="pjmonts">'+intro+'<p class="pcsub">'+esc(T('Todavía no tienes ninguna montura.'))+'</p>'+alta+'</div>';
  const chips=ms.length>1?'<div class="pjrow pjmchips" role="group" aria-label="'+esc(T('Tus monturas'))+'">'+ms.map(x=>'<button type="button" class="btn sm'+(x===m?' primary':'')+'" data-act="pjmontsel" data-id="'+esc(x.id)+'" aria-pressed="'+(x===m)+'"><span class="noi18n">'+esc(x.nombre)+'</span></button>').join('')+'</div>':'';
  const hv=i=>compFind('objetos',i.n)?' data-hv="objetos:'+esc(i.n)+'"':'';
  const una=m=>{   // la ficha y las alforjas de una montura (Grimorio, encargo H: una página para cada una)
    const c=Ficha.monturaCarga(m),img=f.mntImg&&f.mntImg[m.id],cls=c.lleno?'crit':c.pct>75?'warn':'ok',id=esc(m.id);
    const cab='<div class="pjmcab"><span class="pjmfoto">'+(img?'<img src="'+img+'" alt="'+esc(m.nombre)+'">':'<span aria-hidden="true">🐴</span>')+'</span>'
      +'<div class="pjmdat"><label>'+esc(T('Nombre'))+'<input data-pjmf="nombre" data-id="'+id+'" maxlength="60" value="'+esc(m.nombre)+'"></label>'
      +'<label>'+esc(T('Tipo'))+'<select data-pjmf="tipo" data-id="'+id+'"><option value=""'+(m.tipo?'':' selected')+'>'+esc(T('Personalizada'))+'</option>'+optsPhb(m.tipo)+'</select></label>'
      +'<label>'+esc(T('Capacidad de carga'))+(m.tipo?'<b class="pjmcap">'+esc(kg(m.cap))+'</b>':'<span><input type="number" min="0" max="9999" step="0.5" data-pjmf="cap" data-id="'+id+'" value="'+m.cap+'" style="width:100px"> kg</span>')+'</label></div></div>'
      +'<label class="pjmdesc">'+esc(T('Descripción'))+'<textarea data-pjmf="desc" data-id="'+id+'" maxlength="1000" placeholder="'+esc(T('Aspecto, carácter, arreos, cómo la conseguiste…'))+'">'+esc(m.desc)+'</textarea></label>'
      +'<div class="pjrow"><label class="btn sm">'+esc(T(img?'Cambiar imagen':'Añadir imagen'))+'<input type="file" accept="image/*" hidden data-pjmimg="'+id+'"></label>'
      +(img?'<button type="button" class="btn sm ghost" data-act="pjmontimgrm" data-id="'+id+'">'+esc(T('Quitar imagen'))+'</button>':'')
      +'<button type="button" class="btn sm danger" data-act="pjmontdel" data-id="'+id+'" data-confirm title="'+esc(T('Lo que lleva vuelve a tu inventario'))+'">'+esc(T('Quitar montura'))+'</button></div>';
    const num=(k,min,max,l)=>'<input type="number" min="'+min+'" max="'+max+'" data-pjmf="'+k+'" data-id="'+id+'" value="'+m[k]+'" aria-label="'+esc(T(l))+'">',pm=100*m.pg/m.pgMax;
    const perfil='<div class="pjmperf"><div class="pjmpg"><span>'+esc(T('Puntos de golpe'))+'</span><span class="pjrow">'+num('pg',0,m.pgMax,'PG actuales')+' / '+num('pgMax',1,9999,'PG máximos')+'</span><span class="pjhp"><i class="'+(pm>50?'ok':pm>25?'warn':'crit')+'" style="width:'+pm+'%"></i></span></div>'
      +'<label>'+esc(T('CA'))+num('ca',0,40,'CA')+'</label><label>'+esc(T('Velocidad'))+'<input data-pjmf="vel" data-id="'+id+'" maxlength="30" value="'+esc(m.vel)+'"></label>'
      +'<label class="pjmtam">'+esc(T('Tamaño'))+'<select data-pjmf="tam" data-id="'+id+'">'+PJM_TAM.map(([v,n])=>'<option value="'+v+'"'+(v===m.tam?' selected':'')+'>'+esc(T(n))+'</option>').join('')+'</select></label>'
      +'<label>'+esc(T('Plazas'))+num('plazas',1,20,'Plazas')+'</label></div>'
      +pjDet('mvis','Visión y sentidos',visCamposHTML(m.vis,Ficha.monturaVisAuto(m),k=>'data-pjmf="vis.'+k+'" data-id="'+id+'"'));
    const carga='<div class="pjhp pjcarga"><i class="'+cls+'" style="width:'+Math.min(100,c.pct)+'%"></i></div><p class="pjcargat"><b>'+esc(kg(c.total))+'</b> / '+esc(kg(c.capacidad))+' · '+esc(T('Libre'))+' '+esc(kg(Math.max(0,c.capacidad-c.total)))+'</p>'
      +(c.lleno?'<p class="pjwarn">'+esc(T('Lleva más de lo que aguanta: no puedes pasarle más peso.'))+'</p>':'');
    const por=f.inventario.filter(i=>!i.dia);
    const filaJ=i=>{const peso=pjPesoDe(i),cab=peso>0?Math.floor((c.libre+1e-9)/peso):i.q,max=Math.min(i.q,cab),cont=f.inventario.some(y=>y.en===i.id),texto=!!(i.lib||f.libros[i.id]),dis=max<1||cont||texto;
      return '<li class="pjit pjmrow"><span class="pjitn noi18n"'+hv(i)+'>'+esc(i.n)+(i.eq?' <span class="pjtag">'+esc(T('Equipado'))+'</span>':'')+(i.nota?'<small class="pcsub"> · '+esc(i.nota)+'</small>':'')+'</span>'
       +'<span class="pcsub pjitw">×'+i.q+' · '+esc(kg(peso*i.q))+'</span>'
       +'<span class="pjitq2">'+(max>1?'<input class="pjitq pjmq" type="number" min="1" max="'+max+'" value="'+max+'" aria-label="'+esc(T('Cantidad')+': '+i.n)+'">':'')
       +'<button type="button" class="btn sm" data-act="pjmontpasar" data-dir="a" data-mid="'+id+'" data-id="'+esc(i.id)+'" data-q="'+Math.max(1,max)+'"'+(dis?' disabled title="'+esc(texto?T('Un libro no se guarda en una montura'):cont?T('Saca antes lo que lleva dentro'):T('No cabe: la montura no aguanta más peso'))+'"':'')+'>'+esc(T('Pasar'))+' →</button></span></li>';};
    const filaM=i=>'<li class="pjit pjmrow"><span class="pjitn noi18n"'+hv(i)+'>'+esc(i.n)+(i.uso?' <span class="pjtag">'+esc(T('Usos'))+' '+(i.uso-i.ug)+'/'+i.uso+'</span>':'')+(i.nota?'<small class="pcsub"> · '+esc(i.nota)+'</small>':'')+'</span>'
       +'<span class="pcsub pjitw">×'+i.q+' · '+esc(kg(i.peso*i.q))+'</span>'
       +'<span class="pjitq2">'+(i.q>1?'<input class="pjitq pjmq" type="number" min="1" max="'+i.q+'" value="'+i.q+'" aria-label="'+esc(T('Cantidad')+': '+i.n)+'">':'')
       +'<button type="button" class="btn sm" data-act="pjmontpasar" data-dir="de" data-mid="'+id+'" data-id="'+esc(i.id)+'" data-q="'+i.q+'">← '+esc(T('Recuperar'))+'</button></span></li>';
    const grid='<div class="pjmgrid"><div class="pjmcol"><h3>'+esc(T('Tu inventario'))+' <span class="pjtag">'+por.length+'</span>'+pjPend(f,'inventario')+'</h3>'
      +(por.length?'<ul class="pjlist">'+pjInvOrdenar(por,pjPesoDe).map(filaJ).join('')+'</ul>':'<p class="pcsub">'+esc(T('No llevas nada que pasar.'))+'</p>')+'</div>'
      +'<div class="pjmcol"><h3><span class="noi18n">'+esc(m.nombre)+'</span> <span class="pjtag">'+m.inv.length+'</span></h3>'
      +(m.inv.length?'<ul class="pjlist">'+pjInvOrdenar(m.inv,pjPesoDe).map(filaM).join('')+'</ul>':'<p class="pcsub">'+esc(T('No lleva nada. Pasa objetos desde tu inventario.'))+'</p>')+'</div></div>';
    return {box:'<div class="pjbox pjmont"><h3><span class="noi18n">'+esc(m.nombre)+'</span> <small class="pcsub">'+esc(m.tipo||T('Personalizada'))+'</small>'+pjPend(f,'mnt')+'</h3>'+cab+perfil+carga+'</div>',grid};};
  if(partes)return {intro,chips,alta,ms:ms.map(x=>({m:x,...una(x)}))};
  const u=una(m);
  return '<div class="pjmonts">'+intro+chips+u.box+u.grid+alta+'</div>';
}
/* El diario es un objeto simbólico: sin peso, precio, cantidad ni botón de quitar; solo enseña cuántas páginas tiene y lleva a él. */
function pjInvDiaFila(i,f){
  const n=diaGet(f.id).cap.length,propio=gdPuede(f);
  return '<li class="pjit pjdiaobj"><span class="pjitn noi18n">📖 '+esc(i.n)+' <small class="pcsub">· '+esc(T('objeto simbólico: sin peso ni precio, ni se compra ni se vende'))+'</small></span>'
   +'<span class="pjitc">'+(propio?'<span class="pcsub">'+n+' '+(n===1?'entrada':'entradas')+'</span><a class="btn sm" data-act="diaabrir" data-id="'+esc(f.id)+'" href="#diario/'+encodeURIComponent(f.id)+'">'+esc(T('Abrir diario'))+'</a>':'<span class="pcsub">'+esc(T('Privado'))+'</span>')+'</span></li>';
}
function pjInventarioHTML(f,partes){
  const pesoDe=i=>{const p=objPeso(compFind('objetos',i.n));return p!=null?p:i.peso;};   // el peso se lee del compendio; lo copiado al inventario es solo respaldo
  const c=Ficha.carga(f,{peso:pesoDe,cont:pjContDe}),si=Ficha.sintonia(f),oro=Ficha.oroTotal(f);
  const kg=n=>String(Math.round(n*100)/100).replace('.',',')+' kg';
  const por=new Map(f.inventario.map(i=>[i.id,i])),ubDe=i=>{const k=i.en&&por.get(i.en);return k?k.ub:i.ub;},   // lo guardado en un contenedor va donde va el contenedor y pesa lo que él deje
    pesoEf=i=>{let w=pesoDe(i)*i.q;const k=i.en&&por.get(i.en),d=k&&pjContDe(k);if(d)w*=1-d.red/100;return w;};
  const maesCupo=pjMaesCupo(f),maesSel=new Set((f.maestrias||[]).map(fold)),soloBarb=pjSoloBarb(f);
  const hv=i=>compFind('objetos',i.n)?' data-hv="objetos:'+esc(i.n)+'"':'';   // ficha emergente del compendio al pasar el ratón
  // dónde se guarda un objeto: icono arriba a la derecha de la fila; el selector nativo va encima, transparente, y se abre al pulsarlo
  const guardar=i=>{const cs=f.inventario.filter(y=>y.id!==i.id&&!y.en&&pjContDe(y));
    if(!cs.length||f.inventario.some(y=>y.en===i.id))return '';
    const k=i.en&&por.get(i.en),tit=T('Guardado en')+': '+(k?k.n:T('Encima o en la mochila'));
    return '<label class="pjgd'+(k?' on':'')+'" title="'+esc(tit)+'"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M8 7V5a4 4 0 0 1 8 0v2M6 7h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM9 13h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      +'<select data-pjinven="'+esc(i.id)+'" aria-label="'+esc(T('Guardar en un contenedor')+': '+i.n+' ('+tit+')')+'"><option value="">'+esc(T('Encima o en la mochila'))+'</option>'+cs.map(y=>'<option value="'+esc(y.id)+'"'+(y.id===i.en?' selected':'')+'>'+esc(y.n)+'</option>').join('')+'</select></label>';};
  const pjLibroBtn=i=>{if(!pjEsLibro(i))return '';const n=(f.libros[i.id]||[]).length;return '<button type="button" class="btn sm" data-act="pjlibabrir" data-id="'+esc(i.id)+'">📖 '+esc(T('Abrir libro'))+(n?' <span class="pjtag">'+n+'</span>':'')+'</button>';};   // consultar y escribir: ficha-libro.js
  const fila=i=>i.dia?pjInvDiaFila(i,f):'<li class="pjit"><span class="pjitn noi18n"'+hv(i)+'>'+esc(i.n)+(i.nota?'<small class="pcsub"> · '+esc(i.nota)+'</small>':'')+'</span>'
    +(()=>{const x=compFind('objetos',i.n);return x&&x.precio?'<span class="pjitp noi18n"'+hv(i)+'>'+esc(x.precio)+'</span>':'';})()
    +guardar(i)
    +'<span class="pjitc"><label class="pjtg pjeq" title="'+esc(T('Equipado'))+'"><input type="checkbox" data-pjinvm="eq" data-id="'+esc(i.id)+'"'+(i.eq?' checked':'')+'><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 2 4 5v6c0 5 3.4 9.3 8 11 4.6-1.7 8-6 8-11V5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg><span>'+esc(T('Equipado'))+'</span></label>'
    +(()=>{const x=compFind('objetos',i.n);if(!x||!x.arma||!x.arma.mae)return '';
      if(!maesCupo||(soloBarb&&x.arma.dist))return '<span class="pjtg pjma pjdis" title="'+esc(maesCupo?T('Tu clase solo domina armas cuerpo a cuerpo'):T('Tu clase no tiene maestría con armas'))+'"><span aria-hidden="true">⚔</span><span>'+esc(T('Maestría'))+': '+esc(x.arma.mae)+'</span></span>';
      const on=maesSel.has(fold(i.n)),lleno=!on&&maesSel.size>=maesCupo,fija=on,dis=lleno||fija;
      return '<label class="pjtg pjma'+(dis?' pjdis':'')+'" title="'+esc(fija?T('Elegida: no se quita, solo se cambia por otra tras un descanso largo'):T('Maestría con armas')+' ('+maesSel.size+'/'+maesCupo+')')+'"><input type="checkbox" data-pjinvm="mae" data-id="'+esc(i.id)+'"'+(on?' checked':'')+(dis?' disabled':'')+'><span aria-hidden="true">⚔</span><span>'+esc(T('Maestría'))+': '+esc(x.arma.mae)+'</span></label>';})()
    +(i.sint||i.sin?'<label class="pjtg pjsn" title="'+esc(T('Requiere sintonización'))+'"><input type="checkbox" data-pjinvm="sin" data-id="'+esc(i.id)+'"'+(i.sin?' checked':'')+'><span aria-hidden="true">◆</span><span>'+esc(T('Sintonizado'))+'</span></label>':'')
    +'<span class="pcsub pjitw" title="'+esc(T('El peso se corrige en el compendio'))+'">'+esc(T('Peso'))+' <b>'+esc(kg(pesoEf(i)))+'</b></span>'
    +'<span class="pjitd"><span class="pjite">'+(()=>{const r=pjInvResumen(i);return r?'<span class="pcsub pjitr noi18n"'+hv(i)+'>'+esc(r)+'</span>':'';})()+pjLibroBtn(i)+pjInvExtra(i)+'</span><span class="pjitq2"><span class="pjstep"><button type="button" class="btn sm" data-act="pjinvstep" data-d="-1" data-id="'+esc(i.id)+'" aria-label="'+esc(T('Menos')+': '+i.n)+'">−</button><input class="pjitq" type="number" min="0" max="99999" data-pjinvq="'+esc(i.id)+'" value="'+i.q+'" aria-label="'+esc(T('Cantidad')+': '+i.n)+'"><button type="button" class="btn sm" data-act="pjinvstep" data-d="1" data-id="'+esc(i.id)+'" aria-label="'+esc(T('Más')+': '+i.n)+'">+</button></span><button type="button" class="btn sm danger" data-act="pjinvdel" data-id="'+esc(i.id)+'" aria-label="'+esc(T('Quitar')+': '+i.n)+'"'+(f.libros[i.id]?' data-confirm title="'+esc(T('También se borra lo escrito en él'))+'"':'')+'>×</button></span></span></span>'
    +(()=>{const c=pjInvCont(i);if(!c)return '';const a=pjInvCqAct(i,c),nm=c.n.charAt(0).toUpperCase()+c.n.slice(1);return '<span class="pjitk"><span class="pjitkh">'+esc(T('Contiene'))+':</span><span class="pjitkr"><span class="pjitkn">'+esc(nm)+' <small class="pcsub">'+esc(T('máx.'))+' '+c.cap+'</small></span><span class="pjstep"><button type="button" class="btn sm" data-act="pjinvcst" data-d="-1" data-id="'+esc(i.id)+'" aria-label="'+esc(T('Menos')+': '+nm)+'"'+(a<=0?' disabled':'')+'>−</button><input class="pjitq" type="number" min="0" max="'+c.cap+'" data-pjinvc="'+esc(i.id)+'" value="'+a+'" aria-label="'+esc(nm+': '+i.n)+'"><button type="button" class="btn sm" data-act="pjinvcst" data-d="1" data-id="'+esc(i.id)+'" aria-label="'+esc(T('Más')+': '+nm)+'"'+(a>=c.cap?' disabled':'')+'>+</button></span></span></span>';})()
    +(()=>{const k=pjContDe(i);let h='';   // contenedor: qué lleva y cuánto aguanta; objeto normal: en qué contenedor se guarda
      if(k){const dentro=f.inventario.filter(y=>y.en===i.id);h+='<span class="pjitk"><span class="pjitkh">'+esc(T('Contenedor'))+':</span><span class="pjitkr"><span class="pjitkn">'+dentro.length+' '+esc(T(dentro.length===1?'objeto':'objetos'))+' · '+esc(kg(dentro.reduce((s,y)=>s+pesoDe(y)*y.q,0)))+' / '+esc(kg(k.cap))+(k.red?' · '+esc(T('lo de dentro pesa un'))+' '+(100-k.red)+'%':'')+'</span></span></span>';}
      return h;})()
    +'</li>';
  const lista=(t,ub,vacio)=>{const L=f.inventario.filter(i=>(ubDe(i)==='equipado')===(ub==='equipado'));
    return '<div class="pjbox"><h3>'+esc(T(t))+' <span class="pjtag">'+L.length+'</span> <small class="pcsub">'+esc(kg(L.reduce((a,i)=>a+pesoEf(i),0)))+'</small></h3>'+(L.length?'<ul class="pjlist">'+pjInvOrdenar(L,pesoDe).map(fila).join('')+'</ul>':'<p class="pcsub">'+esc(T(vacio))+'</p>')+'</div>';};
  const cls=c.nivel==='normal'?(c.pct>75?'warn':'ok'):'crit';
  const bolsa='<div class="pjbox"><h3>'+esc(T('Bolsa'))+pjPend(f,'mon')+'</h3><div class="pjrow pjmon">'+Ficha.MON.slice().reverse().map(k=>{const nm={ppt:'platino',po:'oro',pe:'electro',pp:'plata',pc:'cobre'}[k]||k;return '<label title="'+esc(T('Piezas de '+nm))+'"><abbr title="'+esc(T('Piezas de '+nm))+'">'+k.toUpperCase()+'</abbr><small class="pjmonn">'+esc(T(nm))+'</small><input type="number" min="0" max="9999999" data-pjf="mon.'+k+'" value="'+f.mon[k]+'" aria-label="'+esc(T('Piezas de '+nm))+'" style="width:84px"></label>';}).join('')+'</div>'
   +'<p class="pjtotal">'+esc(T('En total'))+': <b>'+String(oro).replace('.',',')+' po</b></p>'
   +'<h3>'+esc(T('Carga'))+'</h3><div class="pjhp pjcarga"><i class="'+cls+'" style="width:'+Math.min(100,c.pct)+'%"></i></div>'
   +'<p class="pjcargat"><b>'+esc(kg(c.total))+'</b> / '+esc(kg(c.capacidad))+'</p>'
   +'<p class="pcsub">'+esc(T('Encima'))+' '+esc(kg(c.equipado))+' · '+esc(T('Mochila'))+' '+esc(kg(c.mochila))+(c.monedas?' · '+esc(T('Monedas'))+' '+esc(kg(c.monedas)):'')+'</p>'
   +(c.nivel==='normal'?'':'<p class="pjwarn">'+esc(c.nivel==='cargado'?T('Llevas más de tu capacidad de carga (Fuerza × 7,5 kg).'):T('Más del doble de tu capacidad: no podrías levantarlo ni empujarlo.'))+'</p>')
   +'<p class="pjsint"><span>'+esc(T('Sintonía'))+'</span> <b class="'+(si.usadas>=si.max?'tope':'')+'">'+si.usadas+' / '+si.max+'</b> <span class="pjdots" aria-hidden="true">'+'◆'.repeat(si.usadas)+'<i>'+'◆'.repeat(Math.max(0,si.max-si.usadas))+'</i></span></p>'
   +(si.objetos.length?'<ul class="pjsinl">'+si.objetos.map(i=>'<li><span aria-hidden="true">◆</span> <span class="noi18n">'+esc(i.n)+'</span></li>').join('')+'</ul>':'')
   +(si.pendientes.length?'<p class="pcsub">'+esc(T('Sin sintonizar'))+': <span class="noi18n">'+si.pendientes.map(i=>esc(i.n)).join(', ')+'</span></p>':'')+'</div>';
  const alta='<div class="pjbox"><h3>'+esc(T('Añadir'))+pjPend(f,'inventario')+'</h3>'
   +'<div class="pjrow"><input id="pji-c" list="cm-obj-dl" maxlength="80" placeholder="'+esc(T('Busca un objeto del compendio'))+'" aria-label="'+esc(T('Objeto del compendio'))+'" style="flex:1 1 200px"><button type="button" class="btn" data-act="pjinvcomp">'+esc(T('Añadir del compendio'))+'</button></div>'
   +'<div class="pjrow"><input id="pji-n" maxlength="80" placeholder="'+esc(T('Objeto'))+'" aria-label="'+esc(T('Objeto'))+'" style="flex:1 1 200px"><input id="pji-q" type="number" min="1" max="99999" value="1" style="width:78px" aria-label="'+esc(T('Cantidad'))+'"><button type="button" class="btn" data-act="pjinvadd">'+esc(T('Añadir'))+'</button></div></div>';
  const orden='<div class="pjinvo" role="group" aria-label="'+esc(T('Ordenar el equipo'))+'"><label>'+esc(T('Ordenar por'))+'<select data-pjinvord="k">'+PJ_INV_ORD.map(([k,n])=>'<option value="'+k+'"'+(k===pjInvOrd.k?' selected':'')+'>'+esc(T(n))+'</option>').join('')+'</select></label>'
   +'<button type="button" class="btn sm" data-act="pjinvdir" aria-label="'+esc(T(pjInvOrd.d<0?'Orden descendente':'Orden ascendente'))+'" title="'+esc(T(pjInvOrd.d<0?'Orden descendente':'Orden ascendente'))+'">'+(pjInvOrd.d<0?'↓':'↑')+'</button></div>';
  if(partes)return {orden,encima:lista('Encima','equipado','Nada equipado.'),mochila:lista('Mochila','mochila','Nada en la mochila.'),alta,bolsa};   // Grimorio (encargo H): cada parte en su página
  return '<div class="pjinvg">'+orden+'<div class="pjinve">'+lista('Encima','equipado','Nada equipado.')+'</div><div class="pjinvl">'+lista('Mochila','mochila','Nada en la mochila.')+'</div><div class="pjinva">'+alta+'</div><div class="pjinvb">'+bolsa+'</div></div>';
}
function pjRestHTML(f,dg){
  const q=pjRest.dados,usados={};for(const x of q)usados[x.c]=(usados[x.c]||0)+1;
  return '<div class="pjbox" style="background:var(--surface-2)"><h3>'+esc(T('Descanso corto'))+'</h3><p class="pcsub">'+esc(T('Tira cada dado de golpe que quieras gastar y anota el resultado.'))+'</p>'
   +Object.entries(dg).filter(([c,x])=>x.quedan-(usados[c]||0)>0).map(([c,x])=>'<div class="pjrow"><span>d'+x.d+' ('+esc(T(CLSN[c]))+')</span><input type="number" min="1" max="'+x.d+'" value="'+(Math.floor(x.d/2)+1)+'" id="pjd-'+c+'"><button type="button" class="btn sm" data-act="pjdado" data-c="'+c+'">'+esc(T('Gastar dado'))+'</button></div>').join('')
   +(q.length?'<div class="pjrow">'+q.map(x=>'<span class="pjtag">d'+Ficha.CLASES[x.c].d+': '+x.v+'</span>').join('')+'</div>':'')
   +'<div class="pjrow"><button type="button" class="btn sm primary" data-act="pjshortdone">'+esc(T('Terminar descanso'))+'</button><button type="button" class="btn sm ghost" data-act="pjshortcancel">'+esc(T('Cancelar'))+'</button></div></div>';
}
export function _set_pjMontSel(v){return pjMontSel=v;}
export {objEsLibro,pjEsLibro,PJ_INV_ORD,PJ_MON_ORO,pjInvOrd,pjInvOrdSet,pjPrecioOro,pjInvOrdenar,pjLlenaCont,pjMeteComp,pjContDe,pjMontSel,pjPesoDe,pjMonturasHTML,pjInvDiaFila,pjInventarioHTML,pjRestHTML};
