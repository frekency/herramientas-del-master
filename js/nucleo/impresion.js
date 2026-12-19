import '../compendio/crear-contenido.js';
import {$,esc} from './utilidades-iniciales.js';
import {tpl} from '../compendio/bestiario-datos.js';
import {sbHTML} from '../compendio/ficha-criatura.js';
import {fold,PRESETS,SPELL_LIST} from '../compendio/conjuros-datos.js';
import {CP,cpCap,CPF,cpName,cpToday,escTipoL} from '../campana/campana-datos.js';
import {esJug} from './jugador.js';
import {ABN} from '../personajes/personajes-motor.js';
import {pjCls} from '../personajes/personajes.js';
import {pjCA,pjRasNivel} from '../personajes/ficha-completa.js';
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
/* Dos páginas A4 con la distribución de la hoja oficial de 2024 (cabecera con óvalo de nivel y escudo de CA, columnas de características, rasgos en una caja grande;
   página 2: magia, aspecto, historia, idiomas, equipo y monedas), dibujada con marcos propios. Los rasgos van solo por nombre; sus textos completos,
   y lo que no cabe en las cajas (conjuros, equipo, historia, notas), van en páginas finales. f = ficha (rellena) o null (en blanco). */
function prtHoja(f){
  const P=Ficha,sg=n=>(n>=0?'+':'')+n,e=s=>esc(String(s==null?'':s));
  const v=x=>f&&x!=null&&x!==''?e(x):'';
  const box=n=>'<i class="hn-b'+(n>=1?' on':'')+(n>=2?' x2':'')+'"></i>';   // círculo: competente (relleno) o con pericia (relleno y aro)
  const dia=on=>'<i class="hn-d'+(on?' on':'')+'"></i>';                    // rombo
  const fl=(l,x,c)=>'<div class="hn-f'+(c?' '+c:'')+'"><span class="noi18n">'+v(x)+'&nbsp;</span><small>'+esc(T(l))+'</small></div>';
  const cx=(t,c,b)=>'<section class="hn-bx'+(c?' '+c:'')+'"><h4>'+esc(T(t))+'</h4>'+b+'</section>';
  const sec=(t,c)=>'<h4 class="hs-t'+(c?' '+c:'')+'">'+esc(T(t))+'</h4>';
  const th=t=>'<th>'+esc(T(t))+'</th>';
  const mg=f?P.magia(f):null,esp=f?P.espacios(f):null,pb=f?P.prof(f):'';
  const dg=f?P.dg(f):{},dgTot=Object.entries(dg).map(([c,q])=>q.total+'d'+q.d).join(' + '),dgUs=Object.values(dg).reduce((a,q)=>a+(q.total-q.quedan),0);
  const otras=k=>f&&f.otras[k]?f.otras[k].join(', '):'';
  const arm=f?f.otras.armaduras.join(' ').toLowerCase():'';
  const cls=f?pjCls(f):'',pr=f?f.pers:{};
  const fila=(n,b,nom,c)=>'<div class="hn-s'+(c?' '+c:'')+'">'+box(n)+'<em class="noi18n">'+b+'</em><span>'+esc(T(nom))+'</span></div>';
  const hab=a=>{
    const sk=P.HABIL.filter(([k,ab])=>ab===a);
    return '<section class="hn-bx hn-ab"><h4>'+esc(T(ABN[a]))+'</h4><div class="hn-mp"><div><b class="hn-mod noi18n">'+(f?sg(P.mod(f.car[a])):'')+'</b><small>'+esc(T('Modificador'))+'</small></div>'
      +'<div><b class="hn-pu noi18n">'+(f?f.car[a]:'')+'</b><small>'+esc(T('Puntuación'))+'</small></div></div>'
      +fila(f&&P.salvas(f).includes(a)?1:0,f?sg(P.salvBonus(f,a)):'','Tirada de salvación','hn-sv')
      +sk.map(([k])=>fila(f?f.habil[k]||0:0,f?sg(P.habBonus(f,k)):'',P.HAB_NOM[k])).join('')+'</section>';
  };
  /* ---------- página 1 ---------- */
  let h='<div class="hoja hs"><div class="hs-pg hn">';
  h+='<div class="hn-top"><section class="hn-bx hn-id">'+fl('Nombre del personaje',f&&f.nombre,'hn-nom')+'<div class="hn-2">'+fl('Trasfondo',f&&f.trasfondo)+fl('Clase',f&&cls)+'</div><div class="hn-2">'+fl('Especie',f&&f.especie)+fl('Subclase',f&&f.subclase)+'</div></section>'
    +'<section class="hn-ov">'+fl('Nivel',f&&P.nivel(f),'hn-niv')+fl('PX',f&&f.xp)+'</section>'
    +'<section class="hn-ca"><h4>'+esc(T('Clase de armadura'))+'</h4><b class="hn-big noi18n">'+(f?pjCA(f).v:'')+'</b><div class="hn-esc"><small>'+esc(T('Escudo'))+'</small>'+dia(0)+'</div></section>'
    +'<section class="hn-bx hn-hp"><div><h4>'+esc(T('Puntos de golpe'))+'</h4><div class="hn-3">'+fl('Actuales',f&&f.hp,'hn-act')+fl('Temp.',f&&f.temp||'')+fl('Máx.',f&&P.hpMax(f))+'</div></div>'
    +'<div><h4>'+esc(T('Dados de golpe'))+'</h4>'+fl('Gastados',f&&dgUs?dgUs:'')+fl('Máx.',f&&dgTot)+'</div>'
    +'<div><h4>'+esc(T('Salv. contra muerte'))+'</h4><div class="hn-mu"><small>'+esc(T('Éxitos'))+'</small>'+[1,2,3].map(n=>dia(f&&f.muerte.ex>=n)).join('')+'</div><div class="hn-mu"><small>'+esc(T('Fallos'))+'</small>'+[1,2,3].map(n=>dia(f&&f.muerte.fa>=n)).join('')+'</div></div></section></div>';
  h+='<div class="hn-body"><div class="hn-lc"><div class="hn-a1">'
    +cx('Bonificador por competencia','hn-pb','<b class="hn-big noi18n">'+(f?sg(pb):'')+'</b><p class="hn-lg">'+box(1)+' '+esc(T('competente'))+'<br>'+box(2)+' '+esc(T('pericia'))+'</p>')
    +hab('fue')+hab('des')+hab('con')
    +cx('Inspiración heroica','hn-in','<div class="hn-insp">'+dia(f&&f.insp)+'</div>')+'</div>'
    +'<div class="hn-a2">'+hab('int')+hab('sab')+hab('car')+'</div>'
    +cx('Entrenamiento y competencias con equipo','hn-en','<div class="hn-ar2"><b>'+esc(T('Entrenamiento con armaduras'))+'</b>'+[['ligera','Ligeras'],['media','Medias'],['pesada','Pesadas'],['escudo','Escudos']].map(([k,l])=>'<label>'+dia(f&&arm.includes(k))+esc(T(l))+'</label>').join('')+'</div>'
      +'<div class="hn-tx"><b>'+esc(T('Armas'))+'</b><span class="noi18n">'+e(otras('armas'))+'</span></div><div class="hn-tx"><b>'+esc(T('Herramientas'))+'</b><span class="noi18n">'+e(otras('herramientas'))+'</span></div>')+'</div>';
  const stat=(l,x,sm)=>cx(l,'hn-st','<b class="hn-big noi18n'+(sm?' hn-sm':'')+'">'+(f?x:'')+'</b>');
  const vacias=f?Math.max(0,6-Math.min(9,f.ataques.length)):6;
  const armas=cx('Armas y trucos de daño','hn-am','<table class="hn-tab"><thead><tr>'+th('Nombre')+th('Bonif. atq./CD')+th('Daño y tipo')+th('Notas')+'</tr></thead><tbody>'
    +(f?f.ataques.slice(0,9).map(a=>'<tr><td class="noi18n">'+e(a.n)+'</td><td>'+sg(a.b)+'</td><td class="noi18n">'+e(a.dano+(a.tipo?' '+a.tipo:''))+'</td><td></td></tr>').join(''):'')
    +'<tr><td></td><td></td><td></td><td></td></tr>'.repeat(vacias)+'</tbody></table>');
  const rq=r=>f.recursos.find(x=>x.id===r.r)||f.recursos.find(x=>fold(x.n)===fold(r.n)),lig=new Set(f?f.rasgos.map(r=>(rq(r)||{}).id).filter(Boolean):[]),cas=q=>'<span class="hn-u">'+Array.from({length:Math.min(+q.max||0,12)},()=>box(0)).join('')+'</span>';
  /* rasgos por nivel de clase (como en la pestaña de la ficha): lo que no sale de la tabla de clase (especie, dotes, manuales) va primero */
  let niv=new Map();try{if(f)niv=pjRasNivel(f);}catch{}
  const orden=f?Object.keys(Ficha.clases(f)):[],multi=orden.length>1;
  const nvDe=r=>niv.get(fold(r.n))||niv.get(fold(String(r.n).split(': ')[0]))||null;
  const rO=f?f.rasgos.map((r,i)=>{const x=nvDe(r);return {r,i,x,k:x?orden.indexOf(x.c)*100+x.nv:-1};}).sort((a,b)=>a.k-b.k||a.i-b.i):[];
  const gTit=o=>o.x?(multi?o.x.nm+' · ':'')+T('Nivel')+' '+o.x.nv:T('Especie y otros');
  let gk0=null;
  const rn=f?rO.map(o=>{const q=rq(o.r),cab=o.k!==gk0?'<li class="hn-gh">'+e(gTit(o))+'</li>':'';gk0=o.k;return cab+'<li><span>'+e(o.r.n)+'</span>'+(q?cas(q):'')+'</li>';})
    .concat(f.recursos.some(q=>!lig.has(q.id))?['<li class="hn-gh">'+esc(T('Recursos'))+'</li>'].concat(f.recursos.filter(q=>!lig.has(q.id)).map(q=>'<li><span>'+e(q.n)+'</span>'+cas(q)+'</li>')):[]).join(''):'';
  const rs=rO.filter(o=>o.r.txt);
  const rasgos=cx('Rasgos de clase','hn-ra','<ul class="hn-rn noi18n">'+rn+'</ul>'+(rs.length?'<p class="hn-nota">'+esc(T('Cada rasgo, explicado, en las últimas páginas.'))+'</p>':''));
  h+='<div class="hn-rc"><div class="hn-4">'+stat('Iniciativa',f&&sg(P.iniciativa(f)))+stat('Velocidad',f&&P.velTxt(f),1)+stat('Tamaño',f&&f.tamano,1)+stat('Percepción pasiva',f&&P.pasiva(f,'percepcion'))+'</div>'+armas+rasgos
    +'<div class="hn-2b">'+cx('Atributos de especie','hn-do','<div class="hn-nt noi18n">'+(f&&f.especie?e(f.especie):'')+'</div>')+cx('Dotes','hn-do','<div class="hn-nt noi18n">'+(f?f.dotes.map(e).join('<br>'):'')+'</div>')+'</div></div></div></div></div>';
  /* ---------- página 2 ---------- */
  const lv=n=>f?(f.magia.niv[n]||0):0;
  const cj=f?f.conjuros.slice().sort((a,b)=>lv(a)-lv(b)||a.localeCompare(b,'es')):[];
  const dato=n=>(typeof SPELL_LIST!=='undefined'&&SPELL_LIST.find(s=>s.n===n))||{};
  const NS=34,NE=40;
  const spR=n=>{const d=n?dato(n):{};
    return '<tr><td class="c noi18n">'+(n?lv(n)||'T':'')+'</td><td class="noi18n">'+(n?(f.magia.prep.includes(n)?'<b>'+e(n)+'</b>':e(n)):'')+'</td><td class="noi18n">'+e(d.ct||'')+'</td><td class="noi18n">'+e(d.rg||'')+'</td><td class="c"><span class="hn-cr">'
      +dia(d.conc)+'C '+dia(d.rit)+'R '+dia(/\bM\b/.test(d.comp||''))+'M</span></td><td class="noi18n">'+e((d.dur||'').replace(/^Concentración, hasta /,''))+'</td></tr>';};
  const spT=filas=>'<table class="hn-spt"><colgroup><col style="width:8mm"><col style="width:34mm"><col style="width:16mm"><col style="width:15mm"><col style="width:20mm"><col></colgroup><thead><tr>'
    +th('Nivel')+th('Nombre')+th('Tiempo de lanzamiento')+th('Alcance')+th('Concentración, ritual y material necesario')+th('Notas')+'</tr></thead><tbody>'+filas+'</tbody></table>';
  const SL0=[4,3,3,3,3,2,2,1,1];
  const sl=n=>{const t=esp&&esp.slots[n-1]||0,c=f?Math.min(t,6):SL0[n-1];
    return '<div class="hn-sl"><span>'+esc(T('Nivel'))+' '+n+'</span><em class="noi18n">'+(t||'')+'</em><span class="hn-sd">'+Array.from({length:c},()=>dia(0)).join('')+'</span></div>';};
  const aspecto=[['Edad',pr.edad],['Altura',pr.altura],['Peso',pr.peso],['Ojos',pr.ojos],['Piel',pr.piel],['Pelo',pr.pelo]].filter(([,x])=>x).map(([l,x])=>'<b>'+esc(T(l))+':</b> '+e(x)).join(' · ');
  let largo=false;
  const corta=t=>{t=String(t||'');if(t.length<=300)return e(t);largo=true;return e(t.slice(0,300).trimEnd())+'… <i>('+esc(T('sigue en las últimas páginas'))+')</i>';};
  const HIST=[['personalidad','Rasgos de personalidad'],['ideales','Ideales'],['vinculos','Vínculos'],['defectos','Defectos'],['historia','Historia']];
  const hist=f?HIST.filter(([k])=>pr[k]).map(([k,l])=>'<p class="hn-ps"><b>'+esc(T(l))+'.</b> '+corta(pr[k])+'</p>').join(''):'';
  const eqL=f?f.inventario.map(i=>'<div>'+e((i.q>1?i.q+'× ':'')+i.n+(i.eq?' ('+T('equipado')+')':''))+'</div>'):[];
  const sint=[0,1,2].map(i=>{const o=f&&f.inventario.filter(x=>x.sin)[i];return '<div class="hn-sn">'+dia(o)+'<span class="noi18n">'+(o?e(o.n):'&nbsp;')+'</span></div>';}).join('');
  h+='<div class="hoja hs hs2"><div class="hs-pg hn hn2"><div class="hn2-l"><div class="hn2-t">'
    +'<section class="hn-bx hn-ap"><div class="hn-apn">'+fl('Aptitud mágica',mg&&T(ABN[mg.hab]))+'</div>'
    +[['Modificador por aptitud mágica',mg&&sg(P.mod(f.car[mg.hab]))],['CD de salvación de conjuros',mg&&mg.cd],['Bonificador de ataque de conjuros',mg&&sg(mg.atq)]].map(([l,x])=>'<div class="hn-ar"><b class="noi18n">'+v(x)+'</b><span>'+esc(T(l))+'</span></div>').join('')+'</section>'
    +cx('Espacios de conjuro','hn-es','<div class="hn-sg">'+[1,2,3,4,5,6,7,8,9].map(sl).join('')+'</div>'
      +(esp&&esp.pact?'<p class="hn-pc">'+esc(T('Magia de pacto'))+': '+esp.pact.n+' × '+esp.pact.nivel+'º '+Array.from({length:esp.pact.n},()=>dia(0)).join('')+'</p>':''))+'</div>'
    +cx('Trucos y conjuros preparados','hn-sp',spT(Array.from({length:NS},(_,i)=>spR(cj[i])).join('')))+'</div>'
    +'<div class="hn2-r">'+cx('Aspecto','hn-as','<div class="hn-nt noi18n">'+(aspecto?'<p class="hn-ps">'+aspecto+'</p>':'')+(f&&pr.aspecto?e(pr.aspecto):'')+'</div>')
    +cx('Historia y personalidad','hn-hi','<div class="hn-nt noi18n">'+hist+'</div><div class="hn-al">'+fl('Alineamiento',f&&pr.alineamiento)+'</div>')
    +cx('Idiomas','hn-id2','<div class="hn-nt noi18n">'+e(otras('idiomas'))+'</div>')
    +cx('Equipo','hn-eq','<div class="hn-nt hn-cols noi18n">'+eqL.slice(0,NE).join('')+'</div><div class="hn-sh"><small>'+esc(T('Sintonización con objetos mágicos'))+'</small>'+sint+'</div>')
    +cx('Monedas','hn-mo','<div class="hn-mon">'+P.MON.map(k=>fl(k.toUpperCase(),f&&f.mon[k]||'')).join('')+'</div>')+'</div></div></div>';
  /* ---------- páginas finales: lo que la hoja solo nombra o no le cabe ---------- */
  const parr=t=>{let ul=false,o='';
    for(const l of String(t).split(/\n+/).map(x=>x.trim()).filter(Boolean)){
      const li=/^[-•]\s+/.test(l),x=e(l.replace(/^[-•]\s+/,'')).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
      if(li&&!ul){o+='<ul>';ul=true;}else if(!li&&ul){o+='</ul>';ul=false;}
      o+=li?'<li>'+x+'</li>':'<p>'+x+'</p>';}
    return o+(ul?'</ul>':'');};
  const ap=[];
  if(rs.length){let gh=null;   // un bloque por nivel de clase, con su título
    ap.push(sec('Rasgos explicados')+'<div class="hs-ra noi18n">'+rs.map(o=>{
      const t=o.k!==gh?'<h3 class="hs-gn">'+e(gTit(o))+'</h3>':'';gh=o.k;
      return t+'<article><h5>'+e(o.r.n)+'</h5>'+parr(o.r.txt)+'</article>';}).join('')+'</div>');}
  if(cj.length>NS)ap.push(sec('Conjuros (continuación)')+spT(cj.slice(NS).map(spR).join('')));
  if(eqL.length>NE)ap.push(sec('Equipo (continuación)')+'<div class="hs-ra noi18n">'+eqL.slice(NE).join('')+'</div>');
  if(largo)ap.push(sec('Historia y personalidad')+'<div class="hs-ra noi18n">'+HIST.filter(([k])=>pr[k]).map(([k,l])=>'<article><h5>'+esc(T(l))+'</h5>'+parr(pr[k])+'</article>').join('')+'</div>');
  if(f&&f.notas)ap.push(sec('Notas')+'<div class="hs-ntx noi18n">'+e(f.notas)+'</div>');
  if(ap.length)h+='<div class="hoja hs hs3"><div class="hs-ap"><div class="hs-hd"><b class="noi18n">'+e(f.nombre)+'</b><span class="noi18n">'+e(cls+(f.subclase?' ('+f.subclase+')':''))+'</span></div><hr class="hs-dbl">'+ap.join('')
    +'<footer class="hs-pie2"><span>'+esc(T('Herramientas del Máster'))+' · D&amp;D 2024</span><span class="noi18n">'+e(f.nombre)+'</span></footer></div></div>';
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
function prtVistaPinta(){
  const v=$('#prtprev'),f=v&&v.querySelector('iframe');if(!f||!prtGen)return;
  const h=prtGen(),d=prtVistaDoc(h||'<section class="prts"><p>'+esc(T('No hay nada que imprimir'))+'</p></section>');
  if(prtCssL)f.setAttribute('sandbox','allow-same-origin');   // con hojas enlazadas (file://) el marco, que sigue sin scripts, necesita su origen para cargarlas
  f.srcdoc=d;
}
function prtVista(titulo,panel,gen){
  let v=$('#prtprev');
  if(!v){v=document.createElement('dialog');v.id='prtprev';v.className='prtprev';v.setAttribute('aria-label',T('Vista previa'));v.hidden=true;Capa.une(v);document.body.append(v);
    v.addEventListener('change',prtVistaPinta);
    v.addEventListener('input',e=>{if(e.target.id==='prts-n')prtVistaPinta();});
    v.addEventListener('keydown',e=>{if(e.key==='Escape')prtVistaCierra();});}
  prtGen=gen;
  v.innerHTML='<aside class="prtpanel"><h2>'+esc(T(titulo))+'</h2>'+panel+'</aside><div class="prtpage"><p class="pcsub">'+esc(T('Vista previa. Cada apartado empieza en una página nueva; el salto real de página puede variar al imprimir.'))+'</p><iframe title="'+esc(T('Vista previa'))+'" sandbox=""></iframe></div>';
  v.hidden=false;prtVistaPinta();const b=v.querySelector('button.primary');if(b)b.focus();
}
function prtVistaCierra(){const v=$('#prtprev');if(v&&!v.hidden){v.hidden=true;v.innerHTML='';prtGen=null;}}
function prtImprimir(html){
  let d=$('#printdoc');if(!d){d=document.createElement('div');d.id='printdoc';document.body.append(d);}
  d.innerHTML=html;document.documentElement.classList.add('printing');
  const fin=()=>{document.documentElement.classList.remove('printing');removeEventListener('afterprint',fin);};
  addEventListener('afterprint',fin);
  if(!window.__sinImprimir)setTimeout(()=>window.print(),60);
}
function prtOpciones(it){
  const ref=Notas.referenciados(CP,it),n={enc:Notas.encsDe(it).length,npc:0,lugar:0,tienda:0,mision:0};for(const x of ref)if(x.tipo in n)n[x.tipo]++;
  return '<p class="pcsub">'+esc(T('Elige qué entra en el cuaderno. Cada apartado empieza en una página nueva, así puedes separar lo que necesites.'))+'</p>'
   +PRT_SECC.map(([k,l,on])=>{const c=n[k];const vacio=c===0;return '<label class="chk"><input type="checkbox" data-prts="'+k+'"'+(on&&!vacio?' checked':'')+(vacio?' disabled':'')+'> '+esc(T(l))+(c!==undefined?' <span class="pcsub">('+c+')</span>':'')+'</label>';}).join('')
   +'<label class="f">'+esc(T('Copias de la hoja en blanco'))+'<input type="number" id="prts-n" min="1" max="10" value="1" style="width:80px"></label>'
   +'<div class="inline"><button type="button" class="btn primary" data-act="sesprintgo" data-id="'+esc(it.id)+'">'+esc(T('Imprimir'))+'</button><button type="button" class="btn ghost" data-act="sesclose">'+esc(T('Cancelar'))+'</button></div>';
}
export {PREFKEY,PREF_DEF,PRT_SECC,prtCaja,prtLineas,prtCab,prtMd,prtFicha,prtTabla,prtEncuentro,prtItem,prtGuion,prtSesion,prtHoja,prtGen,prtCssC,prtCssL,prtCssTxt,prtVistaDoc,prtVistaPinta,prtVista,prtVistaCierra,prtImprimir,prtOpciones};
