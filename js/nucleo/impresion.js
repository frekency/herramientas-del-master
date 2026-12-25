import '../compendio/crear-contenido.js';
import {$,esc} from './utilidades-iniciales.js';
import {tpl} from '../compendio/bestiario-datos.js';
import {sbHTML} from '../compendio/ficha-criatura.js';
import {fold,PRESETS} from '../compendio/conjuros-datos.js';
import {CP,cpCap,CPF,cpName,cpToday,escTipoL} from '../campana/campana-datos.js';
import {esJug} from './jugador.js';
import {ABN} from '../personajes/personajes-motor.js';
import {hojaDatos,recTxt,textoHTML} from '../personajes/hojas/hoja-datos.js';
import {cpRefM,encSum} from '../campana/campana.js';
/* ---------- unidades ----------
   Las medidas se reconocen en cualquier texto que se pinta (módulos en pies o en metros…), se pasan
   a la unidad oficial (pies, millas y libras) y se muestran en la que elija cada cual. Equivalencias de los manuales:
   5 pies = 1,5 m = 1 casilla · 1 milla = 1,5 km · 1 lb = 0,5 kg. */
const PREFKEY='combat-prefs-v1';
const PREF_DEF=l=>l==='en'?{dist:'ft',peso:'lb'}:{dist:'all',peso:'kg'};   // por defecto, las distancias salen en metros, pies y casillas a la vez
/* ---- impresión: cuaderno del máster de una sesión y hojas de personaje (web y escritorio) ---- */
const PRT_SECC=[['plan','Plan y escenas',1],['enc','Encuentros y fichas de criatura',1],['ini','Hoja de iniciativa y PG en blanco',1],['npc','PNJ',1],['lugar','Lugares',1],['tienda','Tiendas',1],['mision','Misiones',1],['hoja','Hoja de personaje en blanco',0]];
const prtCaja=(l,x,c)=>'<div class="hj '+(c||'')+'"><b>'+esc(T(l))+'</b><span>'+(x==null?'':esc(String(x)))+'</span></div>';
const prtLineas=n=>'<div class="prtlines" style="height:'+(n*8)+'mm"></div>';
function prtCab(titulo,sub){return '<header class="prth"><h1 class="noi18n">'+esc(titulo)+'</h1>'+(sub?'<p>'+esc(sub)+'</p>':'')+'</header>';}
function prtMd(txt,it){return txt?'<div class="prtmd">'+Notas.md(txt,CP,{self:it&&it.id})+'</div>':'';}
function prtFicha(m){return m?'<div class="prtsb">'+sbHTML(m,null,{compact:true})+'</div>':'';}
/* Hoja de iniciativa: filas con nombre, CA y PG de cada criatura (rows) y filas en blanco hasta completar n. */
function prtTabla(rows,n){
  const vacias=Math.max(0,n-rows.length);
  return '<table class="prttab"><thead><tr><th>'+esc(T('Iniciativa'))+'</th><th>'+esc(T('Nombre'))+'</th><th>'+esc(T('CA'))+'</th><th>'+esc(T('PG máx.'))+'</th><th>'+esc(T('PG actuales'))+'</th><th>'+esc(T('Estados y notas'))+'</th></tr></thead><tbody>'
   +rows.map(r=>'<tr><td></td><td class="noi18n">'+esc(r.n)+'</td><td>'+esc(r.ac||'')+'</td><td>'+esc(r.hp||'')+'</td><td></td><td></td></tr>').join('')
   +'<tr class="prtvac"><td></td><td></td><td></td><td></td><td></td><td></td></tr>'.repeat(vacias)+'</tbody></table>';
}
function prtEncuentro(p){
  const its=p.items||[],vistos=new Set(),fichas=[],rows=[];
  for(const x of its){const m=tpl(x.tpl);rows.push({n:x.name||(m&&m.n)||'',ac:m&&m.ac,hp:m&&m.hp});if(m&&!vistos.has(x.tpl)){vistos.add(x.tpl);fichas.push(m);}}
  return '<article class="prti"><h2 class="noi18n">'+esc(p.n)+'</h2><p class="noi18n">'+esc(encSum(p))+'</p>'+prtTabla(rows,Math.max(8,rows.length+2))+fichas.map(prtFicha).join('')+'</article>';
}
function prtItem(it){
  const c=it.campos,campos=(CPF[it.tipo]||[]).filter(([k])=>c[k]).map(([k,l])=>'<span><b>'+esc(T(l))+':</b> <span class="noi18n">'+esc(k==='estado'?T(cpCap(c[k])):c[k])+'</span></span>').join(' · ');
  let h='<article class="prti"><h2 class="noi18n">'+esc(cpName(it))+'</h2>'+(campos?'<p class="prtmeta">'+campos+'</p>':'')+(it.img?'<img class="prtimg" src="'+it.img+'" alt="">':'')+prtMd(it.texto,it);
  if(it.tipo==='tienda'&&(c.inventario||[]).length)h+='<table class="prttab"><thead><tr><th>'+esc(T('Objeto'))+'</th><th>'+esc(T('Precio'))+'</th><th>'+esc(T('Cant.'))+'</th></tr></thead><tbody>'+c.inventario.map(i=>'<tr><td class="noi18n">'+esc(i.n)+'</td><td class="noi18n">'+esc(i.p)+'</td><td class="noi18n">'+esc(i.c)+'</td></tr>').join('')+'</tbody></table>';
  if(it.tipo==='mision'&&(c.objetivos||[]).length)h+='<ul class="prtck">'+c.objetivos.map(o=>'<li><span class="box">'+(o.ok?'☑':'☐')+'</span> <span class="noi18n">'+esc(o.t)+'</span></li>').join('')+'</ul>';
  if(it.tipo==='lugar'&&it.mapa)h+='<figure class="prtmapa"><img src="'+it.mapa+'" alt="">'+((c.pines||[]).length?'<figcaption class="noi18n">'+esc((c.pines||[]).map(q=>q.l).join(' · '))+'</figcaption>':'')+'</figure>';
  if(it.tipo==='npc'){if(c.equipo)h+='<p><b>'+esc(T('Equipo'))+':</b> <span class="noi18n">'+esc(c.equipo)+'</span></p>';h+=prtFicha(c.criatura&&tpl(c.criatura));const rm=cpRefM(it);if(rm)h+='<div class="prtsb">'+sbHTML(rm,null,{compact:true})+'</div>';}
  return h+'</article>';
}
/* El arco, los objetivos y los pendientes de la sesión (el plan del Guion y de Pendientes), con casillas como las escenas y sin secciones vacías.
   Son campos solo del máster (la lista blanca de lo que se publica no los lleva): el cuaderno es el del máster y, por si acaso, si quien lo pide es
   un jugador no sale nada de esto */
function prtGuion(it,jug){
  if(jug)return '';
  const c=it.campos||{},hay=x=>x&&String(x.t||'').trim(),arco=String(c.arco||'').trim(),obj=(c.objetivos||[]).filter(hay),pen=(c.pendientes||[]).filter(hay);
  const ck=l=>'<ul class="prtck">'+l.map(o=>'<li><span class="box">'+(o.ok?'☑':'☐')+'</span> <span class="noi18n">'+esc(o.t)+'</span></li>').join('')+'</ul>';
  return (arco?'<h2>'+esc(T('Arco de la sesión'))+'</h2>'+prtMd(arco,it):'')
    +(obj.length?'<h2>'+esc(T('Objetivos de la sesión'))+'</h2>'+ck(obj):'')
    +(pen.length?'<h2>'+esc(T('Para preparar antes de jugar'))+'</h2>'+ck(pen):'');
}
/* sel: secciones marcadas. Devuelve el HTML del cuaderno; cada sección empieza en página nueva para poder separarlas. */
function prtSesion(it,sel,copias){
  const ref=Notas.referenciados(CP,it),de=t=>ref.filter(x=>x.tipo===t),hoy=cpToday();
  const sec=(titulo,cuerpo)=>'<section class="prts">'+prtCab(cpName(it),T(titulo))+cuerpo+'</section>';
  let h='';
  if(sel.plan)h+=sec('Plan y escenas','<p class="prtmeta noi18n">'+esc([it.campos.fecha||hoy].filter(Boolean).join(' · '))+'</p>'+prtGuion(it,esJug())+'<h2>'+esc(T('Escenas y puntos a tocar'))+'</h2><ul class="prtck">'
    +(it.campos.escenas||[]).map(e=>'<li><span class="box">'+(e.ok?'☑':'☐')+'</span> <span class="noi18n"><b>'+esc(e.t)+'</b>'+esc([e.tipo&&escTipoL(e.tipo),e.lugar,e.pnj].filter(Boolean).map((x,i)=>(i?' · ':' — ')+x).join(''))+(e.d?'<br>'+esc(e.d):'')+(e.r?'<br><i>'+esc(e.r)+'</i>':'')+'</span></li>').join('')+'<li><span class="box">☐</span></li><li><span class="box">☐</span></li></ul>'
    +prtMd(it.texto,it)+'<h2>'+esc(T('Notas durante la sesión'))+'</h2>'+prtLineas(10));
  if(sel.enc){const ps=Notas.encsDe(it).map(id=>PRESETS.find(p=>p.id===id)).filter(Boolean);if(ps.length)h+=sec('Encuentros y fichas de criatura',ps.map(prtEncuentro).join(''));}
  if(sel.ini)h+=sec('Hoja de iniciativa y PG','<p>'+esc(T('Ronda'))+': ______</p>'+prtTabla([],18));
  for(const [t,l] of [['npc','PNJ'],['lugar','Lugares'],['tienda','Tiendas'],['mision','Misiones']])if(sel[t]&&de(t).length)h+=sec(l,de(t).map(prtItem).join(''));
  if(sel.hoja)for(let i=0;i<Math.max(1,Math.min(10,copias||1));i++)h+='<section class="prts">'+prtHoja(null)+'</section>';
  return h;
}
/* Hoja de personaje para imprimir: en blanco (f = null) o rellenada con la ficha. */
/* Dos páginas A4 con la distribución de la hoja oficial de 2024 (cabecera con óvalo de nivel y escudo de CA, columnas de características, rasgos en una caja grande a dos columnas;
   página 2: magia, aspecto, historia, idiomas, equipo y monedas), dibujada con marcos propios. Los rasgos, el trasfondo y las dotes van solo por nombre; explicados,
   y lo que no cabe en las cajas (ataques, conjuros, equipo, historia, notas), van en páginas finales. Lo que cabe en cada caja se decide midiendo el texto (en mm), no contando letras.
   f = ficha (rellena) o null (en blanco). */
function prtHoja(f){
  const P=Ficha,D=f?hojaDatos(f):null,sg=n=>(n>=0?'+':'')+n,e=s=>esc(String(s==null?'':s)),t=s=>esc(T(s));
  /* ---------- medidas ---------- */
  const cv=document.createElement('canvas').getContext('2d'),una=s=>String(s==null?'':s).replace(/\s+/g,' ').trim();
  const ancho=(s,pt,neg)=>{cv.font=(neg?'700 ':'')+pt*10+'px Georgia,"Times New Roman",serif';return cv.measureText(s).width*.03528;};
  const lineas=(s,mm,pt,neg)=>{let n=1,x=0;const es=ancho(' ',pt,neg);
    for(const p of una(s).split(' ')){const w=ancho(p,pt,neg);if(x&&x+es+w>mm){n++;x=0;}if(w>mm){n+=Math.ceil(w/mm)-1;x=w%mm;}else x+=(x?es:0)+w;}return n;};
  const cuerpo=(s,mm,pt,n,min,neg)=>{while(pt>min&&lineas(s,mm,pt,neg)>n)pt-=.2;return +pt.toFixed(1);};   // el mayor cuerpo de letra con el que cabe en n líneas
  const recorta=(s,mm,pt,n)=>{s=una(s);if(n<1)return s?'…':'';if(lineas(s,mm,pt)<=n)return s;const p=s.split(' ');let a=0,b=p.length;while(b-a>1){const m=a+b>>1;if(lineas(p.slice(0,m).join(' ')+'…',mm,pt)<=n)a=m;else b=m;}return p.slice(0,a).join(' ')+'…';};
  const letra=(pt,max)=>pt<max?' style="font-size:'+pt+'pt"':'';
  /* ---------- piezas ---------- */
  /* círculo: vacío, competente (relleno) o con pericia (relleno y, separado por un hueco, un aro) */
  const box=n=>'<svg class="hn-b" viewBox="0 0 3.6 3.6" aria-hidden="true">'+(n>=2?'<circle cx="1.8" cy="1.8" r="1.55"/><circle class="on" cx="1.8" cy="1.8" r=".8"/>':'<circle'+(n?' class="on"':'')+' cx="1.8" cy="1.8" r="1.1"/>')+'</svg>';
  const dia=on=>'<i class="hn-d'+(on?' on':'')+'"></i>';                    // rombo
  const rombos=(n,us)=>Array.from({length:n},(_,i)=>dia(i<us)).join('');
  const fl=(l,x,c,mm,pt)=>{const neg=pt>10,s=f&&x!=null?una(x):'',q=cuerpo(s,mm,pt,1,6,neg),dos=lineas(s,mm,q,neg)>1;   // un dato sobre su renglón: si no cabe encoge y, en último caso, va en dos líneas
    return '<div class="hn-f'+(c?' '+c:'')+'"><span class="noi18n'+(dos?' dos':'')+'"'+letra(dos?cuerpo(s,mm,6,2,4,neg):q,pt)+'>'+e(s)+(s?'':'&nbsp;')+'</span><small>'+t(l)+'</small></div>';};
  const cx=(ti,c,b,st)=>'<section class="hn-bx'+(c?' '+c:'')+'"'+(st?' style="'+st+'"':'')+'><h4>'+t(ti)+'</h4>'+b+'</section>';
  const th=s=>'<th>'+t(s)+'</th>';
  const cel=(s,mm,pt,neg,c)=>'<td class="noi18n'+(c?' '+c:'')+'"'+letra(cuerpo(s,mm-1.5,pt,2,4.2,neg),pt)+'>'+(neg?'<b>'+e(s)+'</b>':e(s))+'</td>';   // celda de dos líneas como mucho
  const dist=s=>String(s||'').replace(/([\d.,]+ k?m) \/ [\d.,]+ \w+(?: \/ [\d.,]+ cas)?/g,'$1');   // «36 m / 120 f / 24 cas» → «36 m»
  /* los usos de un recurso: círculos (gastados, rellenos) o, si son muchos, un hueco para apuntar los que quedan */
  const usos=q=>{const n=+q.max||0,u=+q.uso||0;return '<span class="hn-u">'+(n>6?'<em>'+(u?n-u:'')+'</em>/'+n:Array.from({length:n},(_,i)=>box(i<u?1:0)).join(''))+'</span>';};
  const usosMM=q=>+q.max>6?14:(+q.max||0)*2.7+2;
  /* listas de nombres: filas {n, et (rótulo del margen), qs:[recursos], cab, mm} repartidas en columnas de «alto» mm */
  const PT=7.4,LIN=3.15,mismo=(a,b)=>fold(a)===fold(String(b).replace(/ \(.*\)$/,''))||fold(a)===fold(b);   // «Acción súbita (un uso)» y su recurso «Acción súbita»
  const fila=(n,qs,W,et)=>{const pr=qs.length===1&&mismo(qs[0].n,n)?qs[0]:null,ot=pr?[]:qs;   // el recurso que se llama como el rasgo va en su misma línea; los demás, debajo con su nombre
    return {n,et,pr,ot,mm:1.35+LIN*lineas(n,W-(pr?usosMM(pr):0),PT)+ot.reduce((a,q)=>a+LIN*lineas(q.n,W-3-usosMM(q),6.6)+.3,0)};};
  const reparte=(L,alto,n)=>{const c=[[]];let y=0,i=0;
    for(;i<L.length;i++){if(y+L[i].mm+(L[i].cab&&L[i+1]?L[i+1].mm:0)>alto){if(c.length===n)break;c.push([]);y=0;}c[c.length-1].push(L[i]);y+=L[i].mm;}
    return {c,sobran:L.slice(i)};};
  const lista=c=>{let g=null;return '<ul class="hn-rn noi18n">'+c.map((x,i)=>{if(x.cab){g=null;return '<li class="hn-gh">'+e(x.cab)+'</li>';}
    const nu=x.et!==g;g=x.et;
    return '<li class="'+(nu||x.et==null?'g':'')+(i?'':' p')+'">'+(x.et!=null?'<em>'+(nu?e(x.et):'')+'</em>':'')+'<div><p><span>'+e(x.n)+'</span>'+(x.pr?usos(x.pr):'')+'</p>'+x.ot.map(q=>'<p class="ot"><span>'+e(q.n)+'</span>'+usos(q)+'</p>').join('')+'</div></li>';}).join('')+'</ul>';};
  const nota=(L,r)=>L.length?'<p class="hn-nota">'+(r.sobran.length?'… '+t('y')+' '+r.sobran.filter(x=>!x.cab).length+' '+t('más.')+' ':'')+t('Explicados en las últimas páginas.')+'</p>':'';
  /* ---------- página 1 ---------- */
  const otras=k=>f&&f.otras[k]?f.otras[k].join(', '):'',arm=f?f.otras.armaduras.join(' ').toLowerCase():'',pr=f?f.pers:{},cont=[];   // cont: [título, texto] de lo que no ha cabido en su caja
  const texto=(ti,s,mm,pt,n)=>{const r=recorta(s,mm,pt,n);if(r!==una(s))cont.push([ti,s]);return e(r);};
  const hab=a=>'<section class="hn-bx hn-ab"><h4>'+t(ABN[a])+'</h4><div class="hn-mp"><div><b class="hn-mod noi18n">'+(f?sg(P.mod(f.car[a])):'')+'</b><small>'+t('Modificador')+'</small></div>'
    +'<div><b class="hn-pu noi18n">'+(f?f.car[a]:'')+'</b><small>'+t('Puntuación')+'</small></div></div>'
    +[[f&&P.salvas(f).includes(a)?1:0,f&&P.salvBonus(f,a),'Tirada de salvación','hn-sv']].concat(P.HABIL.filter(([,ab])=>ab===a).map(([k])=>[f?f.habil[k]||0:0,f&&P.habBonus(f,k),P.HAB_NOM[k],'']).sort((x,y)=>x[2].localeCompare(y[2],'es')))
      .map(([n,b,nom,c])=>'<div class="hn-s'+(c?' '+c:'')+'">'+box(n)+'<em class="noi18n">'+(f?sg(b):'')+'</em><span>'+t(nom)+'</span></div>').join('')+'</section>';
  let h='<div class="hoja hs"><div class="hs-pg hn">';
  h+='<div class="hn-top"><section class="hn-bx hn-id">'+fl('Nombre del personaje',f&&f.nombre,'hn-nom',67,13)+'<div class="hn-2">'+fl('Trasfondo',f&&f.trasfondo,'',32,8.6)+fl('Clase',f&&D.clase,'',32,8.6)+'</div><div class="hn-2">'+fl('Especie',f&&f.especie,'',32,8.6)+fl('Subclase',f&&f.subclase,'',32,8.6)+'</div></section>'
    +'<section class="hn-ov">'+fl('Nivel',f&&D.nivel,'hn-niv',12,15)+fl('PX',f&&(f.xp||0).toLocaleString('es',{useGrouping:'always'}),'',12,8.6)+'</section>'
    +'<section class="hn-ca"><svg viewBox="0 0 100 130" preserveAspectRatio="none" aria-hidden="true"><path d="M2 2H98V72Q98 104 50 128Q2 104 2 72Z"/></svg><h4>'+t('Clase de armadura')+'</h4><b class="hn-big noi18n">'+(f?D.ca:'')+'</b><div class="hn-esc"><small>'+t('Escudo')+'</small>'+dia(f&&D.inv.some(i=>i.eq&&i.k==='escudo'))+'</div></section>'
    +'<section class="hn-bx hn-hp"><div><h4>'+t('Puntos de golpe')+'</h4><div class="hn-3">'+fl('Actuales',f&&f.hp,'hn-act',14,15)+fl('Temp.',f&&f.temp||'','',11,8.6)+fl('Máx.',f&&D.pgMax,'',11,8.6)+'</div></div>'
    +'<div><h4>'+t('Dados de golpe')+'</h4>'+fl('Gastados',f&&D.dgUsados||'','',11,8.6)+fl('Máx.',f&&D.dg,'',11,8.6)+'</div>'
    +'<div><h4>'+t('Salv. contra muerte')+'</h4><div class="hn-mu">'+rombos(3,f?f.muerte.ex:0)+'<small>'+t('Éxitos')+'</small></div><div class="hn-mu">'+rombos(3,f?f.muerte.fa:0)+'<small>'+t('Fallos')+'</small></div></div></section></div><div class="hn-fil">'+dia(1)+dia(0)+dia(1)+'</div>';
  h+='<div class="hn-body"><div class="hn-lc"><div class="hn-a1">'
    +cx('Bonificador por competencia','hn-pb','<b class="hn-big noi18n">'+(f?sg(D.pb):'')+'</b><p class="hn-lg"><span>'+box(1)+t('competente')+'</span><span>'+box(2)+t('pericia')+'</span></p>')
    +hab('fue')+hab('des')+hab('con')
    +cx('Inspiración heroica','hn-in','<div class="hn-insp">'+dia(f&&f.insp)+'</div>')+'</div>'
    +'<div class="hn-a2">'+hab('int')+hab('sab')+hab('car')+'</div>'
    +cx('Entrenamiento y competencias con equipo','hn-en','<div class="hn-ar2"><b>'+t('Entrenamiento con armaduras')+'</b>'+[['ligera','Ligeras'],['media','Medias'],['pesada','Pesadas'],['escudo','Escudos']].map(([k,l])=>'<label>'+dia(f&&arm.includes(k))+t(l)+'</label>').join('')+'</div>'
      +[['Armas','armas'],['Herramientas','herramientas']].map(([l,k])=>'<div class="hn-tx"><b>'+t(l)+'</b><span class="noi18n">'+texto(l,otras(k),59,6.8,4)+'</span></div>').join(''))+'</div>';
  const stat=(l,x,pt)=>cx(l,'hn-st','<b class="hn-big noi18n"'+(f?letra(cuerpo(x,23,pt,1,6,1),15):'')+'>'+(f?e(x):'')+'</b>');
  /* ataques: los calculados y, por si el arma no trae datos (mágica sin base), las demás armas equipadas, para rellenar a mano */
  const atq=f?D.ataques.concat(D.inv.filter(i=>i.eq&&i.k==='arma'&&!D.ataques.some(a=>fold(a.n.split(' · ')[0])===fold(i.n))).map(i=>({n:i.n,b:'',dano:'',tipo:'',notas:''}))):[],NA=9;
  const atR=a=>'<tr>'+cel(a.n,34,7.2)+cel(a.b,17,7.2)+cel(a.dano+(a.tipo?' '+a.tipo:''),26,7)+cel(dist(a.notas).replace(/^alcance /,''),38,6.4)+'</tr>';
  const atT=filas=>'<table class="hn-tab"><colgroup><col style="width:34mm"><col style="width:17mm"><col style="width:26mm"><col></colgroup><thead><tr>'+th('Nombre')+th('Bonif. atq./CD')+th('Daño y tipo')+th('Notas')+'</tr></thead><tbody>'+filas+'</tbody></table>';
  const nAt=Math.max(6,Math.min(NA,atq.length)),hAt=11.6+6.2*nAt;
  /* rasgos: de clase, por niveles (el nivel, en el margen); detrás, los que no son de clase ni de especie y los recursos sueltos */
  const W=42,W2=53,filas=[],esp=f?D.rasgos.filter(r=>r.k==='especie').map(r=>fila(r.n,r.rec?[r.rec]:[],W2)):[],multi=f&&Object.keys(D.clases).length>1;
  if(f){let c=null;
    for(const r of D.rasgos.filter(r=>r.k!=='especie')){
      if(multi&&r.clase!==c){c=r.clase;filas.push({cab:c||T('Otros'),mm:5.2});}
      filas.push(fila(r.n,r.rec?[r.rec]:[],W,r.k==='otros'?T('Otros'):r.nivel?T('Nivel')+' '+r.nivel:T('Elegidos')));}
    for(const q of D.recursos)filas.push(fila(q.n,[q],W,T('Recursos')));}
  const veces=new Map();for(const d of f?D.dotes:[])veces.set(d.n,(veces.get(d.n)||0)+1);
  const dot=f?[...veces].map(([n,v])=>fila(n+(v>1?' ×'+v:''),D.dotes.find(d=>d.n===n).recs,W2)):[];
  /* alto de las cajas: el reparto de la oficial y, si los rasgos necesitan más, a costa de las dos de abajo hasta donde lo permita su lista */
  const MARCO=12.5,suma=L=>L.reduce((a,x)=>a+x.mm,0),libre=211.5-hAt,hDo=Math.min(libre*.455,Math.max(38,Math.max(suma(esp),suma(dot))+MARCO,libre-suma(filas)/2-MARCO-6)),hRa=libre-hDo;
  const rR=reparte(filas,hRa-MARCO,2),rE=reparte(esp,hDo-MARCO,1),rD=reparte(dot,hDo-MARCO,1);
  h+='<div class="hn-rc"><div class="hn-4">'+stat('Iniciativa',f&&sg(D.ini),15)+stat('Velocidad',f&&D.vel,11)+stat('Tamaño',f&&f.tamano,11)+stat('Percepción pasiva',f&&P.pasiva(f,'percepcion'),15)+'</div>'
    +cx('Armas y trucos de daño','hn-am',atT(atq.slice(0,NA).map(atR).join('')+'<tr><td></td><td></td><td></td><td></td></tr>'.repeat(Math.max(0,nAt-atq.length))),'height:'+hAt.toFixed(1)+'mm')
    +cx('Rasgos de clase','hn-ra','<div class="hn-r2"><div>'+lista(rR.c[0])+'</div><div>'+lista(rR.c[1]||[])+'</div></div>'+nota(filas,rR),'height:'+hRa.toFixed(1)+'mm')
    +'<div class="hn-2b">'+cx('Atributos de especie','hn-do',lista(rE.c[0])+nota(esp,rE))+cx('Dotes','hn-do',lista(rD.c[0])+nota(dot,rD))+'</div></div></div></div></div>';
  /* ---------- página 2 ---------- */
  const mg=f?D.mg:null,es=f?D.esp:null,NS=30;
  const spR=c=>c?'<tr><td class="c noi18n">'+(c.sinDatos?'':c.lv||'T')+'</td>'+cel(c.n,35,7.2,c.lv&&c.prep)+cel(c.ct.replace(/ o (?:un )?ritual/,'').replace(/,.*$/,''),17,6.4)+cel(dist(c.rg),15,6.4)
      +'<td class="c"><span class="hn-cr">'+dia(c.conc)+'C '+dia(c.rit)+'R '+dia(/\bM\b/.test(c.comp))+'M</span></td>'
      +cel([c.dur.replace(/^Concentración, hasta /,''),(/^TdS (\w+)/.exec(c.use)||[]).slice(1).map(a=>'salv. '+a)[0],(/\(([^)]*\bpo\b[^)]*)\)/.exec(c.comp)||[]).slice(1).map(p=>p.replace(/\s*\*$/,' (se gasta)'))[0]].filter(Boolean).join(' · '),23,6.4)+'</tr>'
    :'<tr><td></td><td></td><td></td><td></td><td class="c"><span class="hn-cr">'+dia(0)+'C '+dia(0)+'R '+dia(0)+'M</span></td><td></td></tr>';
  const spT=L=>'<table class="hn-spt"><colgroup><col style="width:8mm"><col style="width:35mm"><col style="width:17mm"><col style="width:15mm"><col style="width:21mm"><col></colgroup><thead><tr>'
    +th('Nivel')+th('Nombre')+th('Tiempo de lanzamiento')+th('Alcance')+th('Concentración, ritual y material')+th('Notas')+'</tr></thead><tbody>'+L.map(spR).join('')+'</tbody></table>';
  const cj=f?D.conjuros:[],SL0=[4,3,3,3,3,2,2,1,1];
  const sl=n=>{const c=es&&es.slots[n-1]||0;
    return '<div class="hn-sl"><span>'+t('Nivel')+' '+n+'</span><em class="noi18n">'+(c||'')+'</em><span class="hn-sd">'+rombos(f?Math.min(c,6):SL0[n-1],f?f.slotsUsados[n-1]:0)+'</span></div>';};
  const PH=6.6,LH=2.95,MH=54.5;   // cuerpo, alto de línea y ancho del texto de la columna derecha
  const datos=[['Edad',pr.edad],['Altura',pr.altura],['Peso',pr.peso],['Ojos',pr.ojos],['Piel',pr.piel],['Pelo',pr.pelo]].filter(([,x])=>x).map(([l,x])=>T(l)+': '+x).join(' · ');
  const nDat=datos?lineas(datos,MH,PH):0;
  const HIST=[['personalidad','Rasgos de personalidad'],['ideales','Ideales'],['vinculos','Vínculos'],['defectos','Defectos'],['historia','Historia']].filter(([k])=>pr[k]);
  let quedan=Math.floor((51-HIST.length)/LH),largo=false;   // los cuatro primeros, cinco líneas cada uno como mucho; la historia, el resto
  const hist=HIST.map(([k,l],i)=>{const cab=T(l)+'. ',s=una(cab+pr[k]),n=k==='historia'?quedan:Math.min(5,quedan-(HIST.length-1-i)),r=recorta(s,MH-1,PH,n);quedan-=lineas(r,MH-1,PH);if(r!==s)largo=true;
    return '<p class="hn-ps"><b>'+t(l)+'.</b> '+e(r.slice(cab.length))+'</p>';}).join('');
  /* equipo: lo que lleva puesto y lo demás; en una columna si cabe y, si no, en dos. Lo que tampoco quepa, detrás */
  const nSin=f?Math.max(3,P.sintonia(f).max):3,sint=f?D.inv.filter(i=>i.sin):[],altoEq=100-nSin*6;
  const eqTx=i=>(i.q>1?i.q+'× ':'')+i.n+(i.nota?' ('+una(i.nota)+')':'')+(i.uso>0?' · '+(i.uso-i.ug)+'/'+i.uso+' '+T('cargas'):'');
  const eqF=(mm,pt,lh)=>{const L=[],p=(ti,l)=>{if(l.length){L.push({cab:ti,mm:lh+1.6});for(const i of l)L.push({n:eqTx(i),mm:lh*lineas(eqTx(i),mm,pt)+.5});}};if(f){p(T('Equipado'),D.inv.filter(i=>i.eq));p(T('En la mochila'),D.inv.filter(i=>!i.eq));}return L;};
  let eqL=eqF(54,7,3),rQ=reparte(eqL,altoEq,1),dos=false;if(rQ.sobran.length){dos=true;eqL=eqF(25,6.2,2.7);rQ=reparte(eqL,altoEq-3.5,2);}
  const eqH=L=>L.map(x=>x.cab?'<h5>'+e(x.cab)+'</h5>':'<div>'+e(x.n)+'</div>').join(''),eqR=rQ.sobran.filter(x=>!x.cab);
  h+='<div class="hoja hs hs2"><div class="hs-pg hn hn2"><div class="hn2-l"><div class="hn2-t">'
    +'<section class="hn-bx hn-ap"><div class="hn-apn">'+fl('Aptitud mágica',mg&&T(ABN[mg.hab]),'',34,10)+'</div>'
    +[['Modificador por aptitud mágica',mg&&sg(P.mod(f.car[mg.hab]))],['CD de salvación de conjuros',mg&&mg.cd],['Bonificador de ataque de conjuros',mg&&sg(mg.atq)]].map(([l,x])=>'<div class="hn-ar"><b class="noi18n">'+e(x||x===0?x:'')+'</b><span>'+t(l)+'</span></div>').join('')+'</section>'
    +'<div class="hn-tr">'+fl('Nombre del personaje',f&&f.nombre,'hn-nom',76,12)
    +cx('Espacios de conjuro','hn-es','<div class="hn-sg">'+[0,3,6].map(k=>'<div><p><span>'+t('Total')+'</span><span>'+t('Gastados')+'</span></p>'+[1,2,3].map(n=>sl(k+n)).join('')+'</div>').join('')+'</div>'
      +(es&&es.pact?'<p class="hn-pc">'+t('Magia de pacto')+': '+es.pact.n+' '+t('de nivel')+' '+es.pact.nivel+' '+rombos(es.pact.n,f.pactUsados)+' ('+t('descanso corto')+')</p>':''))+'</div></div>'
    +cx('Trucos y conjuros preparados','hn-sp',(cj.some(c=>c.lv)?'<p class="hn-ley">'+t('En negrita, los preparados')+'</p>':'')+spT(Array.from({length:NS},(_,i)=>cj[i])))+'</div>'
    +'<div class="hn2-r">'+cx('Aspecto','hn-as','<div class="hn-nt noi18n">'+(datos?'<p class="hn-ps">'+e(datos)+'</p>':'')+(f?texto('Aspecto',pr.aspecto,MH-1,PH,8-nDat):'')+'</div>')
    +cx('Historia y personalidad','hn-hi','<div class="hn-nt noi18n">'+hist+(largo?'<p class="hn-nota">'+t('Entera, en las últimas páginas.')+'</p>':'')+'</div><div class="hn-al">'+fl('Alineamiento',f&&pr.alineamiento,'',54,8.6)+'</div>')
    +cx('Idiomas','hn-id2','<div class="hn-nt noi18n">'+texto('Idiomas',otras('idiomas'),MH,PH,4)+'</div>')
    +cx('Equipo','hn-eq','<div class="hn-nt hn-eqc noi18n'+(dos?' dos':'')+'">'+rQ.c.map(c=>'<div>'+eqH(c)+'</div>').join('')+'</div>'+(eqR.length?'<p class="hn-nota">… '+t('y')+' '+eqR.length+' '+t('más, en las últimas páginas.')+'</p>':'')
      +'<div class="hn-sh"><small>'+t('Sintonización con objetos mágicos')+'</small>'+Array.from({length:nSin},(_,i)=>{const o=sint[i];return '<div class="hn-sn">'+dia(o)+'<span class="noi18n"'+(o?letra(cuerpo(o.n,47,7,1,4.4),7):'')+'>'+(o?e(o.n):'&nbsp;')+'</span></div>';}).join('')+'</div>')
    +cx('Monedas','hn-mo','<div class="hn-mon">'+P.MON.map(k=>fl(k.toUpperCase(),f&&f.mon[k]||'','',8.5,8)).join('')+'</div>')+'</div></div></div>';
  if(!f)return h;
  /* ---------- páginas finales: lo que la hoja solo nombra o no le cabe ---------- */
  const ap=[],sec=(ti,c)=>{if(c)ap.push('<h4 class="hs-t">'+t(ti)+'</h4>'+c);},cols=c=>c&&'<div class="hs-ra noi18n">'+c+'</div>';
  const recs=l=>l.map(q=>'<p class="hs-rc">'+usos(q)+' '+(mismo(q.n,l.de)?'':'<b>'+e(q.n)+'</b>: ')+e(+q.max>6?recTxt(q).replace(/^\d+ usos?/,'').trim():recTxt(q))+(q.cor&&q.rec==='largo'?' ('+q.cor+' '+t('en uno corto')+')':'')+'</p>').join('');
  const art=(n,meta,l,html)=>'<article><h5>'+e(n)+'</h5>'+(meta?'<p class="hs-me">'+e(meta)+'</p>':'')+recs(Object.assign(l,{de:n}))+html+'</article>';
  const grupos=L=>{let g=null;return L.map(r=>{const ti=r.grupo!==g?'<h3 class="hs-gn">'+e(r.k==='especie'?T('Especie')+' · '+f.especie:r.grupo)+'</h3>':'';g=r.grupo;return ti+art(r.n,'',r.rec?[r.rec]:[],r.html);}).join('');};
  sec('Rasgos de clase',cols(grupos(D.rasgos.filter(r=>r.k==='clase'))));
  sec('Atributos de especie y otros rasgos',cols(grupos(D.rasgos.filter(r=>r.k!=='clase'))+(D.recursos.length?'<h3 class="hs-gn">'+t('Recursos')+'</h3>'+recs(D.recursos):'')));
  const tr=D.trasfondo;
  sec('Trasfondo y dotes',cols((tr?'<h3 class="hs-gn">'+t('Trasfondo')+'</h3>'+art(tr.n,'',[],tr.datos.map(([l,x])=>'<p><b>'+e(l)+':</b> '+e(x)+'</p>').join('')+tr.html):'')
    +(D.dotes.length?'<h3 class="hs-gn">'+t('Dotes')+'</h3>'+[...veces].map(([n,v])=>{const d=D.dotes.find(x=>x.n===n);return art(n+(v>1?' ×'+v:''),[d.cat,d.req&&T('Requisito')+': '+d.req].filter(Boolean).join(' · '),d.recs,d.html);}).join(''):'')));
  if(atq.length>NA)sec('Armas y trucos de daño (continuación)',atT(atq.slice(NA).map(atR).join('')));
  if(cj.length>NS)sec('Conjuros (continuación)',spT(cj.slice(NS)));
  sec('Equipo (continuación)',cols(eqH(eqR)));
  sec('Competencias, idiomas y aspecto',cols(cont.map(([ti,s])=>art(T(ti),'',[],textoHTML(s))).join('')));
  if(largo)sec('Historia y personalidad',cols(HIST.map(([k,l])=>art(T(l),'',[],textoHTML(pr[k]))).join('')));
  sec('Notas',f.notas&&'<div class="hs-ntx noi18n">'+e(f.notas)+'</div>');
  /* cuántas páginas ocupará, a ojo (texto a dos columnas de 88 mm): si apretando la letra se ahorra la última, se aprieta */
  const caja=document.createElement('template');caja.innerHTML=ap.join('');let mm=16;
  for(const b of caja.content.querySelectorAll('p,li,h3,h4,h5,caption,tr,footer,.hs-ntx,.hs-ra>div>div')){const en=b.closest('.hs-ra'),n=b.matches('tr')?1:lineas(b.textContent,en?88:180,8);mm+=(n*3.67+(b.matches('h3,h4,h5')?3.4:b.matches('tr')&&!en?3.3:1))*(en?1:2);}
  const pags=mm/540,justa=Math.ceil(pags*.89)<Math.ceil(pags);
  if(ap.length)h+='<div class="hoja hs hs3"><div class="hs-ap'+(justa?' justa':'')+'"><div class="hs-hd"><b class="noi18n">'+e(f.nombre)+'</b><span class="noi18n">'+e(D.clase+(f.subclase?' ('+f.subclase+')':''))+'</span></div><hr class="hs-dbl">'+ap.join('')
    +'<footer class="hs-pie2"><span>'+t('Herramientas del Máster')+' · D&amp;D 2024</span><span class="noi18n">'+e(f.nombre)+'</span></footer></div></div>';
  /* ---------- monturas y transportes, en su propia hoja: sus datos y lo que carga cada una ---------- */
  if(f.mnt.length)h+='<div class="hoja hs hs4"><div class="hs-ap"><div class="hs-hd"><b class="noi18n">'+e(f.nombre)+'</b><span>'+t(f.mnt.length===1?'Montura':'Monturas')+'</span></div><hr class="hs-dbl">'
    +f.mnt.map(m=>{const c=P.monturaCarga(m),kg=n=>(+n||0).toLocaleString('es',{maximumFractionDigits:2})+' kg',img=(f.mntImg||{})[m.id]||'',tam=['','Mediana','Grande','Enorme','Gargantuesca'][m.tam]||m.tam+'×'+m.tam+' casillas';
      const dato=(l,x)=>'<div><small>'+t(l)+'</small><b class="noi18n">'+e(x)+'</b></div>';
      return '<section class="hs-mt"><div class="hs-mc">'+(/^data:image\//.test(img)?'<img src="'+e(img)+'" alt="">':'')+'<div><h4 class="noi18n">'+e(m.nombre)+'</h4><p class="hs-me">'+e([m.tipo||T('Personalizada'),T(tam),m.plazas?m.plazas+' '+T(m.plazas===1?'plaza':'plazas'):''].filter(Boolean).join(' · '))+'</p>'
        +'<div class="hs-md">'+dato('CA',m.ca)+dato('Puntos de golpe',m.pg+' / '+m.pgMax)+dato('Velocidad',m.vel)+dato('Carga',kg(c.total)+' '+T('de')+' '+kg(m.cap))+'</div>'+(m.desc?'<div class="noi18n">'+textoHTML(m.desc)+'</div>':'')+'</div></div>'
        +'<table><colgroup><col><col style="width:18mm"><col style="width:22mm"><col style="width:70mm"></colgroup><thead><tr>'+th('Objeto')+th('Cantidad')+th('Peso')+th('Notas')+'</tr></thead><tbody class="noi18n">'
        +m.inv.map(i=>'<tr><td>'+e(i.n)+'</td><td>'+i.q+'</td><td>'+(i.peso?e(kg(i.peso*i.q)):'—')+'</td><td>'+e([i.nota,i.uso>0&&(i.uso-i.ug)+'/'+i.uso+' '+T('cargas')].filter(Boolean).join(' · '))+'</td></tr>').join('')
        +'<tr><td>&nbsp;</td><td></td><td></td><td></td></tr>'.repeat(Math.max(2,6-m.inv.length))+'</tbody></table></section>';}).join('')+'</div></div>';
  return h;
}
/* Vista previa: la misma hoja que saldrá por la impresora, en un iframe con las reglas de impresión aplicadas en pantalla. */
let prtGen=null,prtCssC='',prtCssL='';
/* El CSS de la página para la vista previa: sus reglas, con las de impresión como normales. Una hoja propia (href relativo, css/…) cuyas reglas no se pueden leer
   (por file:// cada archivo es un origen distinto) no se salta: se enlaza en la vista previa (prtCssL), aunque sus reglas @media print no se aplican.
   Las de fuera (Google Fonts…) se siguen saltando */
function prtCssTxt(){
  if(prtCssC)return prtCssC;
  const pr=m=>/\bprint\b/.test(m);let out='';prtCssL='';
  for(const sh of document.styleSheets){let rs;try{rs=sh.cssRules;}catch{const h=sh.ownerNode&&sh.ownerNode.getAttribute&&sh.ownerNode.getAttribute('href');if(h&&!/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(h))prtCssL+='<link rel="stylesheet" href="'+esc(sh.href)+'">';continue;}
    for(const r of rs){
      if(r.type===CSSRule.MEDIA_RULE){
        if(pr(r.media.mediaText)){for(const q of r.cssRules){if(q.type===CSSRule.PAGE_RULE||/^html\.printing/.test(q.selectorText||''))continue;out+=q.cssText+'\n';}}
        else out+=r.cssText+'\n';
      }else if(r.type!==CSSRule.PAGE_RULE)out+=r.cssText+'\n';}}
  return prtCssC=out;
}
function prtVistaDoc(html){
  const css=prtCssTxt();
  return '<!doctype html><html lang="'+esc(LANG)+'" class="printing"><head><meta charset="utf-8">'+prtCssL+'<style>'+css.replace(/<\/style/gi,'<\\/style')+'</style><style>'
   +'html,body{background:#6b6b6b!important;margin:0!important;padding:14px!important;display:block!important;width:auto!important;min-width:0!important;max-width:none!important}'
   +'body>*:not(#printdoc){display:none!important}'
   +'#printdoc{display:block!important;font:10.5pt/1.35 Georgia,"Times New Roman",serif;color:#000;width:auto!important;max-width:none!important}'
   +'#printdoc .prts{background:#fff!important;width:186mm;min-height:273mm;margin:0 auto 14px!important;padding:12mm;box-sizing:content-box;box-shadow:0 2px 14px #0006!important;overflow:hidden}'
   +'#printdoc .hs+.hs{margin-top:12mm;padding-top:12mm;border-top:1px dashed #999}'
   +'</style></head><body><div id="printdoc">'+html+'</div></body></html>';
}
/* prtGen da el HTML de la vista o una promesa de él; con {doc}, un documento entero que se pinta tal cual (la hoja avanzada, con su propio CSS) */
let prtTurno=0;
async function prtVistaPinta(){
  const v=$('#prtprev'),f=v&&v.querySelector('iframe');if(!f||!prtGen)return;
  let h=prtGen();if(h&&h.then){const t=++prtTurno;h=await h;if(t!==prtTurno||!f.isConnected)return;}else prtTurno++;   // solo se pinta lo último que se ha pedido
  if(h&&h.doc){f.srcdoc=h.doc;return;}
  const d=prtVistaDoc(h||'<section class="prts"><p>'+esc(T('No hay nada que imprimir'))+'</p></section>');
  if(prtCssL)f.setAttribute('sandbox','allow-same-origin');   // con hojas enlazadas (file://) el marco, que sigue sin scripts, necesita su origen para cargarlas
  f.srcdoc=d;
}
/* La página de la vista previa mide lo que en papel (210 mm y sus márgenes): si el hueco es más estrecho, el marco se encoge entero */
const prtEscala=new ResizeObserver(([e])=>{const f=e.target.firstChild,{width:w,height:h}=e.contentRect,k=Math.min(1,w/850);if(f&&w)f.style.cssText='width:'+w/k+'px;height:'+h/k+'px;transform:scale('+k+')';});
function prtVista(titulo,panel,gen,nota){
  let v=$('#prtprev');
  if(!v){v=document.createElement('dialog');v.id='prtprev';v.className='prtprev';v.setAttribute('aria-label',T('Vista previa'));v.hidden=true;Capa.une(v);document.body.append(v);
    v.addEventListener('change',prtVistaPinta);
    v.addEventListener('input',e=>{if(e.target.id==='prts-n')prtVistaPinta();});
    v.addEventListener('keydown',e=>{if(e.key==='Escape')prtVistaCierra();});}
  prtGen=gen;
  v.innerHTML='<aside class="prtpanel"><h2>'+esc(T(titulo))+'</h2>'+panel+'</aside><div class="prtpage"><p class="pcsub">'+esc(T(nota||'Vista previa. Cada apartado empieza en una página nueva; el salto real de página puede variar al imprimir.'))+'</p><div class="prtmarco"><iframe title="'+esc(T('Vista previa'))+'" sandbox=""></iframe></div></div>';
  prtEscala.disconnect();prtEscala.observe(v.querySelector('.prtmarco'));
  v.hidden=false;prtVistaPinta();const b=v.querySelector('button.primary');if(b)b.focus();
}
/* Documento suelto para que la app de escritorio lo convierta en PDF: el mismo CSS de la vista previa, sin su fondo gris, y los márgenes de la impresión */
function prtDocPDF(html,titulo){
  const css=prtCssTxt();
  return '<!doctype html><html lang="es" class="printing"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\';style-src \'unsafe-inline\';img-src data:"><title>'+esc(titulo)+'</title><style>'+css.replace(/<\/style/gi,'<\\/style')+'\n@page{size:A4;margin:12mm}'
   +'html,body{background:#fff!important;margin:0!important;padding:0!important;display:block!important;width:auto!important;min-width:0!important;max-width:none!important;height:auto!important;overflow:visible!important}'
   +'#printdoc{display:block!important;font:10.5pt/1.35 Georgia,"Times New Roman",serif;color:#000;width:auto!important;max-width:none!important}</style></head><body><div id="printdoc">'+html+'</div></body></html>';
}
function prtVistaCierra(){const v=$('#prtprev');if(v&&!v.hidden){v.hidden=true;v.innerHTML='';prtGen=null;}}
/* nombre (opcional): el título de la página mientras se imprime, que es el nombre que el navegador propone para el PDF */
function prtImprimir(html,nombre,alAcabar){
  let d=$('#printdoc');if(!d){d=document.createElement('div');d.id='printdoc';document.body.append(d);}
  d.innerHTML=html;document.documentElement.classList.add('printing');
  const tit=document.title;if(nombre)document.title=nombre;
  const fin=()=>{document.documentElement.classList.remove('printing');if(nombre)document.title=tit;if(alAcabar)alAcabar();removeEventListener('afterprint',fin);};
  addEventListener('afterprint',fin);
  if(!window.__sinImprimir)setTimeout(()=>window.print(),60);
}
/* Imprime algo con su propio CSS y a página completa (la hoja avanzada): va en una raíz sombra, donde los estilos de la app no entran, y sin márgenes de página */
function prtImprimirSombra(html,css,nombre){
  const pag=document.createElement('style');pag.textContent='@media print{@page{size:A4 portrait;margin:0}}';document.head.append(pag);
  prtImprimir('<div></div>',nombre,()=>{pag.remove();const d=$('#printdoc');if(d)d.innerHTML='';});
  $('#printdoc').firstChild.attachShadow({mode:'open'}).innerHTML='<style>'+css+'</style>'+html;
}
function prtOpciones(it){
  const ref=Notas.referenciados(CP,it),n={enc:Notas.encsDe(it).length,npc:0,lugar:0,tienda:0,mision:0};for(const x of ref)if(x.tipo in n)n[x.tipo]++;
  return '<p class="pcsub">'+esc(T('Elige qué entra en el cuaderno. Cada apartado empieza en una página nueva, así puedes separar lo que necesites.'))+'</p>'
   +PRT_SECC.map(([k,l,on])=>{const c=n[k];const vacio=c===0;return '<label class="chk"><input type="checkbox" data-prts="'+k+'"'+(on&&!vacio?' checked':'')+(vacio?' disabled':'')+'> '+esc(T(l))+(c!==undefined?' <span class="pcsub">('+c+')</span>':'')+'</label>';}).join('')
   +'<label class="f">'+esc(T('Copias de la hoja en blanco'))+'<input type="number" id="prts-n" min="1" max="10" value="1" style="width:80px"></label>'
   +'<div class="inline"><button type="button" class="btn primary" data-act="sesprintgo" data-id="'+esc(it.id)+'">'+esc(T('Imprimir'))+'</button><button type="button" class="btn ghost" data-act="sesclose">'+esc(T('Cancelar'))+'</button></div>';
}
export {PREFKEY,PREF_DEF,PRT_SECC,prtCaja,prtLineas,prtCab,prtMd,prtFicha,prtTabla,prtEncuentro,prtItem,prtGuion,prtSesion,prtHoja,prtGen,prtCssC,prtCssL,prtCssTxt,prtVistaDoc,prtVistaPinta,prtVista,prtVistaCierra,prtImprimir,prtImprimirSombra,prtDocPDF,prtOpciones};
