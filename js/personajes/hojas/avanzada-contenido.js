/* Las hojas de texto y de equipo de la hoja avanzada: rasgos, trasfondo y dotes, historia, libro de conjuros (CONTENIDO) y, detrás de las cartas, equipo, objetos mágicos, inventario, monturas, notas y estados (EQUIPO).
   Cada una es una lista de bloques que «fluye» reparte en páginas; lo que sobra al pie de la última se deja preparado para seguir a mano. */
import {esc} from '../../nucleo/utilidades-iniciales.js';
import {compFind} from '../../compendio/bestiario.js';
import {compList} from '../../compendio/compendio.js';
import {fold,SPELLS} from '../../compendio/conjuros-datos.js';
import {pjContDe,pjPesoDe} from '../ficha-inventario.js';
import {RECARGA,limpiaHTML,textoHTML} from './hoja-datos.js';
import {campo,casilla,casillas,fluye as reparte} from './hoja-paginas.js';

const sg=n=>(n>=0?'+':'')+n,num=n=>String(Math.round(n*100)/100).replace('.',','),kg=n=>num(n)+' kg';
const ABR={fue:'Fuerza',des:'Destreza',con:'Constitución',int:'Inteligencia',sab:'Sabiduría',car:'Carisma'};
const tx=h=>h?'<div class="ha-tx">'+h.replace(/<table>[\s\S]*?<\/table>/g,t=>t.split('<tr').length<9?t.replace('<table>','<table class="ha-junto">'):t)+'</div>':'',may=s=>s?s[0].toUpperCase()+s.slice(1):'';
/* tx: un texto del compendio; las tablas cortas no se parten */
const rep=(n,h)=>h.repeat(Math.max(0,n));
/* ---- para seguir a mano: renglones con su rótulo, si queda sitio que merezca la pena ---- */
const apuntes=(t='Apuntes')=>mm=>mm<24?'':'<div class="hc-ap"><div class="ha-l">'+esc(t)+'</div><div class="hc-rg">'+rep(Math.floor((mm-11)/7),'<i></i>')+'</div></div>';
/* los usos de un recurso. Las reservas grandes (los puntos de Imponer las manos) no van en casillas, sino en un hueco donde llevar la cuenta */
function usos(q){
  const g=q.max>15,cu=[RECARGA[q.rec],q.cor?q.cor+' en descanso corto':''].filter(Boolean).join('; ');
  return '<span class="hc-us">'+(g?'<b class="hc-gas">'+(q.uso?q.uso:'&nbsp;')+'</b> gastados de '+q.max:casillas(q.max,q.uso))+(cu?'<em>'+esc(cu)+'</em>':'')+'</span>';
}
const recurso=q=>'<div class="hc-rec ha-junto"><b>'+esc(q.n)+'</b>'+usos(q)+'</div>';
/* las primeras frases de un texto, hasta «max» letras */
function breve(h,max){
  const t=new DOMParser().parseFromString(String(h||'').replace(/<\/(p|li|tr|h\d)>/gi,' '),'text/html').body.textContent.replace(/\s+/g,' ').trim();
  if(t.length<=max)return t;const c=t.slice(0,max),i=Math.max(c.lastIndexOf('. '),c.lastIndexOf('.” '));
  return i>max*.4?c.slice(0,i+1):c.replace(/\s+\S*$/,'')+'…';
}

const fluye=(B,op)=>reparte(B,{...op,cls:'hc'+(op.cls?' '+op.cls:'')});
/* Reparte y, si con la letra un punto más prieta sale alguna página menos, se queda con esa: así no acaba en una hoja casi vacía */
function ajusta(B,op){const n=fluye(B,op);if(n.length<2)return n;const p=fluye(B,{...op,cls:'hc-prieto'});return p.length<n.length?p:n;}

/* ---- rasgos ---- */
function rasgos(D){
  const B=[];let g='';
  for(const r of D.rasgos){
    if(r.grupo!==g){g=r.grupo;B.push('<h2 class="hc-g">'+esc(g)+'</h2>');}
    B.push('<div class="hc-r"><h3>'+esc(r.n)+'</h3>'+(r.rec?'<div class="ha-cab">'+usos(r.rec)+'</div>':'')+tx(r.html)+'</div>');
  }
  if(D.recursos.length)B.push('<h2 class="hc-g">Otros recursos</h2>',...D.recursos.map(recurso));
  return ajusta(B,{titulo:'Características y rasgos',flujo:'dos',fin:apuntes()});
}
/* ---- trasfondo y dotes ---- */
function trasfondo(D){
  const t=D.trasfondo,B=[];
  const antes=t?'<div class="hc-tras ha-bx"><h2>'+esc(t.n)+'</h2>'+(t.datos.length?'<dl>'+t.datos.map(([l,v])=>'<div><dt>'+esc(l)+'</dt><dd>'+esc(may(v))+'</dd></div>').join('')+'</dl>':'')+(t.html&&t.html.length<=900?tx(t.html):'')+'</div>':'';
  if(t&&t.html.length>900)B.push(tx(t.html));
  if(D.dotes.length)B.push('<h2 class="hc-g">Dotes</h2>',...D.dotes.map(d=>{
    const s=[d.cat,d.req&&'Requisito: '+d.req].filter(Boolean).join(' · ');
    return '<div class="hc-r"><h3>'+esc(d.n)+'</h3>'+(s?'<div class="hc-sub ha-cab">'+esc(s)+'</div>':'')+d.recs.map(recurso).join('')+tx(d.html)+'</div>';}));
  return ajusta(B,{titulo:!t?'Dotes':D.dotes.length?'Trasfondo y dotes':'Trasfondo',antes,flujo:'dos',fin:apuntes()});
}
/* ---- lo escrito por el jugador: sobre renglones, como a mano; si no cabe en una página y a dos columnas de letra menuda ocupa menos, así ---- */
function escrito(t,txt){
  const P=fluye([textoHTML(txt)],{titulo:t,flujo:'hc-mano'}),L=P.length>1?ajusta([textoHTML(txt)],{titulo:t,flujo:'dos ha-tx',fin:apuntes()}):P;
  return L.length<P.length?L:P.map((p,i)=>({...p,html:p.html.replace('<div class="ha-fl','<div class="hc-pauta">'+rep(i?36:35,'<i></i>')+'</div>$&')}));   // los renglones son rayas de verdad: un degradado de fondo se emborrona al pasar a PDF
}

/* ---- libro de conjuros ---- */
const TIEMPO=t=>/^acci[oó]n adicional/i.test(t)?'Adicional':/^reacci[oó]n/i.test(t)?'Reacción':t,USO=u=>/^tds/i.test(u)?'Salv. '+u.slice(4).replace('.',''):/^d20/i.test(u)?'Ataque':'';
const signo=(on,l,t)=>on?'<abbr title="'+t+'">'+l+'</abbr>':'';
function conjuro(c){
  const m=[TIEMPO(c.ct),c.rg.split(' / ')[0],USO(c.use)].filter(Boolean).join(' · ');
  return '<div class="hc-cj ha-junto">'+casilla(c.prep,c.siempre||!c.lv?'sp':'')+'<b>'+esc(c.n)+'</b>'+signo(c.conc,'C','Concentración')+signo(c.rit,'R','Ritual')+'<span>'+esc(m)+'</span></div>';
}
const CJ_VACIO='<div class="hc-cj"><i class="ha-o"></i><b>&nbsp;</b></div>';
function conjuros(D){
  const m=D.mg,f=D.f,md=m?Ficha.mod(f.car[m.hab]):0,caja=(v,l)=>'<span class="hc-c"><b class="ha-bx">'+v+'</b><small>'+l+'</small></span>',ap=n=>n?'<i>+</i>'+caja(n,'Otros'):'';   // Otros: lo que suman la Hechicería innata o un canalizador
  const calc=(t,ini,tot,otros)=>'<div class="hc-calc ha-bx"><h4>'+t+'</h4><div>'+ini+caja(m?sg(D.pb):'','Competencia')+'<i>+</i>'+caja(m?sg(md):'','Característica')+(m?ap(otros):'')+'<i>=</i>'+caja(tot,'Total')+'</div></div>';
  const pacto=D.esp.pact,antes='<div class="hc-mag"><div class="hc-calc ha-bx"><h4>Característica mágica</h4><p>'+(m?ABR[m.hab]:'&nbsp;')+'</p></div>'
    +calc('Ataque de conjuro','',m?sg(m.atq):'',m?m.atq-D.pb-md:0)+calc('CD de salvación','<b class="hc-8">8</b><i>+</i>',m?m.cd:'',m?m.cd-8-D.pb-md:0)+'</div>'
    +(pacto?'<p class="hc-pac"><span class="ha-l">Espacios de pacto</span> '+casillas(pacto.n,f.pactUsados)+' de nivel '+pacto.nivel+'</p>':'')
    +'<p class="hc-ley">'+casilla(false)+' conocido '+casilla(true)+' preparado '+casilla(true,'sp')+' siempre disponible <abbr>C</abbr> concentración <abbr>R</abbr> ritual'+(D.esp.slots.some(Boolean)?' · Junto a cada nivel, sus espacios: rellena los gastados':'')+'</p>';
  const G=new Map(),B=[];
  for(const c of D.conjuros){const k=!c.lv&&!c.esc&&!c.html?99:c.lv;G.has(k)?G.get(k).push(c):G.set(k,[c]);}   // sin ficha en el compendio no se sabe su nivel: aparte, no entre los trucos
  for(const [k,l] of [...G].sort((a,b)=>a[0]-b[0])){
    const e=k>0&&k<10?D.esp.slots[k-1]:0;
    B.push('<h2 class="hc-g">'+(k===99?'Sin ficha en el compendio':k?'Nivel '+k:'Trucos')+(e?casillas(e,f.slotsUsados[k-1]):'')+'</h2>',...l.map(conjuro));
  }
  return ajusta(B,{titulo:'Libro de conjuros',antes,flujo:'dos hc-lib',fin:mm=>mm<26?'':'<div class="hc-mas"><h2 class="hc-g">Por aprender</h2><div class="hc-par">'+rep(Math.floor((mm-11)/6.75)*2,CJ_VACIO)+'</div></div>'});
}
const CONTENIDO=[
  {id:'rasgos',nombre:'Características y rasgos',on:true,hay:D=>D.rasgos.length+D.recursos.length>0,paginas:rasgos},
  {id:'trasfondo',nombre:'Trasfondo y dotes',on:true,hay:D=>!!D.trasfondo||D.dotes.length>0,paginas:trasfondo},
  {id:'historia',nombre:'Historia',on:true,hay:D=>!!(D.pers.historia||'').trim(),paginas:D=>escrito('Historia',D.pers.historia)},
  {id:'conjuros',nombre:'Libro de conjuros',on:true,hay:D=>D.conjuros.length>0,paginas:conjuros}
];

/* ---- equipo ---- */
const dato=(i,re)=>(i.datos.find(([l])=>re.test(l))||[])[1]||'',franja=t=>'<h2 class="hc-fr ha-bx">'+esc(t)+'</h2>';
const celda=(l,v,c)=>'<div class="hc-ce'+(c?' '+c:'')+'"><small>'+l+'</small><span class="ha-bx">'+v+'</span></div>',val=v=>v===''||v==null?'&nbsp;':esc(v);
/* «Espada larga +1» no está en el compendio, pero la espada larga sí: es un arma, y mágica */
const base=i=>/\s\+[123]\b/.test(i.n)&&compFind('objetos',i.n.replace(/\s\+[123]\b.*$/,'')),esArma=i=>i.k==='arma'||i.k==='otro'&&!!(base(i)||{}).arma;
const esMagico=i=>(i.magico||i.sint||i.sin||!!base(i))&&!['pocion','pergamino'].includes(i.k);
const ataquesDe=(D,i)=>D.ataques.filter(a=>fold(a.n.split(' · ')[0])===fold(i.n));
const cuantos=i=>esc(i.n)+(i.q>1?' ×'+i.q:'');
function arnes(l,i){
  const a=(i&&i.x&&i.x.arm)||{},ca=a.tipo==='escudo'?sg(a.bono):a.ca?a.ca+(a.des?' + Des'+(a.desMax!=null?' (máx. '+a.desMax+')':''):''):i?dato(i,/^clase de armadura/i):'',si=i?!!a.sig||/desventaja/i.test(dato(i,/^sigilo/i)):null;
  return '<div class="hc-fila ha-junto">'+celda(l,i?cuantos(i):'&nbsp;','nom')+celda('CA',val(ca))+celda('Fuerza mínima',i?a.fue?a.fue:'—':'&nbsp;')+celda('Desventaja en Sigilo','Sí '+casilla(si===true)+' No '+casilla(si===false),'sig')+'</div>';
}
/* notas de un ataque: con las propiedades del compendio si el arma está en el inventario (dicen el alcance al lanzarla) y la maestría solo si el personaje la domina */
const detalle=(a,i)=>{const p=i&&dato(i,/^propiedades/i),m=(a.notas.match(/Maestría: [^,]+/)||[])[0];return p&&p!=='—'?[p,m].filter(Boolean).join(' · '):may(a.notas);};
const filaArma=(n,b,d,t,det)=>'<div class="hc-arma ha-junto"><div class="hc-fila">'+celda('Arma',n,'nom')+celda('Ataque',val(b))+celda('Daño',val(d))+celda('Tipo de daño',val(may(t)))+'</div>'+(det?'<p>'+esc(det)+'</p>':'')+'</div>';
const ARMA_VACIA=filaArma('&nbsp;','','','','');
function equipo(D){
  const eq=D.inv.filter(i=>i.eq),arm=eq.filter(i=>i.k==='armadura'),esc2=eq.filter(i=>i.k==='escudo'),armas=D.inv.filter(esArma),A=D.ataques.filter(a=>!/^Truco\b/.test(a.notas));
  const con=new Set(A.map(a=>fold(a.n.split(' · ')[0]))),B=[franja('Armadura y escudo'),...(arm.length?arm:[null]).map(i=>arnes('Armadura',i)),...(esc2.length?esc2:[null]).map(i=>arnes('Escudo',i)),
    '<p class="hc-nota">'+campo('Clase de armadura',D.ca+(D.caDe?' · '+D.caDe:''))+'</p>',franja('Armas')];
  const puno=a=>a.n==='Ataque sin armas',pon=a=>{const i=armas.find(x=>fold(x.n)===fold(a.n.split(' · ')[0]));B.push(filaArma(esc(a.n)+(i&&i.q>1?' ×'+i.q:''),a.b,a.dano,a.tipo,detalle(a,i)));};
  A.filter(a=>!puno(a)).forEach(pon);
  for(const i of armas.filter(x=>x.eq&&!con.has(fold(x.n))))B.push(filaArma(cuantos(i),'',dato(i,/^daño/i),'',[dato(i,/^propiedades/i),i.magico&&'Arma mágica: apunta el ataque y el daño del arma que sea'].filter(Boolean).join(' · ')));   // las mágicas genéricas no dicen qué arma son
  A.filter(puno).forEach(pon);
  const lista=(t,L,det)=>{if(L.length)B.push(franja(t),...L.map(i=>{const d=det(i);return '<div class="hc-it ha-junto"><b>'+cuantos(i)+'</b>'+(d?' '+esc(d):'')+'</div>';}));};
  lista('Armas guardadas',armas.filter(x=>!x.eq&&!con.has(fold(x.n))),i=>[dato(i,/^daño/i),dato(i,/^propiedades/i),i.magico&&i.cat,i.nota].filter(Boolean).join(' · '));
  lista('Otro equipamiento',eq.filter(i=>!esArma(i)&&!['armadura','escudo'].includes(i.k)),i=>[i.nota,breve(i.html,260)].filter(Boolean).join(' · '));
  return fluye(B,{titulo:'Equipo del personaje',flujo:'hc-eq',fin:mm=>{const n=mm<40?0:mm<80?1:3;return n?'<div class="hc-mas">'+franja('Más armas y equipo')+rep(n,ARMA_VACIA)+'<div class="hc-rg">'+rep(Math.floor((mm-19-n*9)/7),'<i></i>')+'</div></div>':'';}});
}
/* ---- armas y objetos mágicos: una caja por objeto ---- */
const sinto=(pide,ya)=>'<span class="hc-sin">Sintonización: sí '+casilla(pide===true)+' no '+casilla(pide===false)+' · Sintonizado '+casilla(ya)+'</span>';
function caja(D,i,arma){
  const A=arma?ataquesDe(D,i):[],pide=i.sint||i.sin,req=pide&&i.x&&/\bpor\b/.test(i.x.s||'')?may(i.x.s):'',corta=i.html.length<1600;
  return '<div class="hc-obj ha-bx'+(corta?' ha-junto':'')+'"><div class="ha-cab"><h3>'+cuantos(i)+'</h3><div class="hc-sub">'+esc([i.cat,i.rar,i.eq&&'equipado',i.imb&&'infusión: '+i.imb].filter(Boolean).join(' · '))+'</div>'
    +(arma?(A.length?A:[{n:'',b:'',dano:dato(i,/^daño/i),tipo:''}]).map(a=>'<div class="hc-dos">'+campo('Ataque'+(a.n.includes(' · ')?' ('+a.n.split(' · ')[1]+')':''),a.b)+campo('Daño',[a.dano,a.tipo].filter(Boolean).join(' '))+'</div>').join(''):'')
    +sinto(!!pide,i.sin)+(i.uso?'<div class="hc-car"><span class="ha-l">Cargas</span>'+usos({max:i.uso,uso:i.ug,rec:''})+(i.rec?'<em>'+esc(i.rec)+'</em>':'')+'</div>':'')+'</div>'
    +(req?'<p class="hc-nota">'+esc(req)+'.</p>':'')+(i.nota?'<p class="hc-nota">'+esc(i.nota)+'</p>':'')+(i.datos.length?'<p class="hc-nota">'+i.datos.map(([l,v])=>'<b>'+esc(l)+':</b> '+esc(v)).join(' · ')+'</p>':'')+(tx(i.html)||'<div class="hc-rg">'+rep(3,'<i></i>')+'</div>')+'</div>';
}
const cajaVacia=(arma,n)=>'<div class="hc-obj ha-bx"><div class="ha-cab">'+campo('Nombre','')+(arma?'<div class="hc-dos">'+campo('Ataque','')+campo('Daño','')+'</div>':'')+sinto(null,false)+'</div><div class="hc-rg">'+rep(n,'<i></i>')+'</div></div>';
function magicos(D,arma){
  const L=D.inv.filter(i=>esMagico(i)&&esArma(i)===arma);
  return ajusta(L.map(i=>caja(D,i,arma)),{titulo:arma?'Armas mágicas':'Objetos mágicos',flujo:L.length>1?'dos hc-mg':'hc-mg uno',
    fin:mm=>{const f=mm<45?0:Math.max(1,Math.floor(mm/62));return f?'<div class="hc-par hc-mg" style="grid-auto-rows:'+(mm/f-3.6).toFixed(2)+'mm">'+rep(f*2,cajaVacia(arma,Math.ceil(mm/f/7)))+'</div>':'';}});
}
/* ---- pociones y pergaminos ---- */
function consumibles(D){
  const B=[],una=i=>{
    const sp=i.k==='pergamino'&&[i.nota,i.n.replace(/^pergamino (de )?/i,'')].map(n=>[n,SPELLS[String(n).toLowerCase()]]).find(x=>x[1]),s=sp&&sp[1];
    return '<div class="hc-r ha-junto"><h3>'+cuantos(i)+'</h3><div class="hc-us">'+casillas(i.q,0)+(i.rar?'<em>'+esc(i.rar)+'</em>':'')+'</div>'+(i.nota?'<p class="hc-nota">'+esc(i.nota)+'</p>':'')
      +(s?'<p class="hc-nota">'+esc([s.lv?'Conjuro de nivel '+s.lv:'Truco',s.ct,String(s.rg||'').split(' / ')[0],s.dur,s.conc&&'concentración'].filter(Boolean).join(' · '))+'</p>':'')+'<div class="ha-tx"><p>'+(s||i.html?esc(breve(s?String(s.d).replace(/\n(?:Con un espacio de conjuro de nivel superior|Mejora de truco)[\s\S]*$/,''):i.html,520)):'Sin ficha en el compendio.')+'</p></div></div>';};
  for(const [k,t] of [['pocion','Pociones'],['pergamino','Pergaminos']]){const L=D.inv.filter(i=>i.k===k);if(L.length)B.push('<h2 class="hc-g">'+t+'</h2>',...L.map(una));}
  return ajusta(B,{titulo:'Pociones y pergaminos',flujo:'dos',fin:apuntes('Más pociones y pergaminos')});
}
/* ---- inventario ---- */
const MONEDAS=[['pc','Cobre'],['pp','Plata'],['pe','Electro'],['po','Oro'],['ppt','Platino']],CAB='<thead><tr><th>Objeto</th><th>Cantidad</th><th>Peso</th><th>Notas</th></tr></thead>';
const filaInv=(n,q,p,nota,c)=>'<tr'+(c?' class="'+c+'"':'')+'><td>'+esc(n)+'</td><td>'+q+'</td><td>'+(p?esc(kg(p)):'—')+'</td><td>'+esc(nota)+'</td></tr>';
const filasVacias=mm=>mm<8?'':'<table class="hc-inv"><tbody>'+rep(Math.floor(mm/6.4),'<tr><td>&nbsp;</td><td></td><td></td><td></td></tr>')+'</tbody></table>';
function inventario(D){
  const f=D.f,c=Ficha.carga(f,{peso:pjPesoDe,cont:pjContDe}),ids=new Set(D.inv.map(i=>i.id)),F=[];
  const nota=i=>[i.nota,i.eq&&'Equipado',i.sin&&'Sintonizado',i.uso&&(i.uso-i.ug)+'/'+i.uso+' cargas'].filter(Boolean).join(' · ');
  for(const i of D.inv)if(!i.en||!ids.has(i.en)){F.push(filaInv(i.n,i.q,i.peso,nota(i)));for(const h of D.inv)if(h.en===i.id)F.push(filaInv(h.n,h.q,h.peso,nota(h),'den'));}
  const antes='<div class="hc-mon">'+MONEDAS.map(([k,n])=>'<div class="ha-bx"><b>'+(+f.mon[k]||'&nbsp;')+'</b><small>'+n+' ('+k.toUpperCase()+')</small></div>').join('')+'</div>'
    +'<div class="hc-peso">'+campo('Peso total',kg(c.total))+campo('Capacidad',kg(c.capacidad))+campo('Empujar o arrastrar',kg(c.capacidad*2))+campo('Valor en monedas',num(Ficha.oroTotal(f))+' po')+'</div>';
  return fluye(['<table class="hc-inv">'+CAB+'<tbody>'+(F.join('')||'<tr><td>&nbsp;</td><td></td><td></td><td></td></tr>')+'</tbody></table>'],{titulo:'Inventario',antes,fin:filasVacias});
}
/* ---- monturas ---- */
const TAM=['','Mediana','Grande','Enorme','Gargantuesca'];
function monturas(D){
  const B=[];
  for(const m of D.f.mnt){
    const c=Ficha.monturaCarga(m),img=(D.f.mntImg||{})[m.id]||'';
    B.push('<div class="hc-mnt ha-bx ha-junto ha-cab">'+(/^data:image\//.test(img)?'<img src="'+esc(img)+'" alt="">':'')+'<div><h2>'+esc(m.nombre)+'</h2><div class="hc-sub">'+esc([m.tipo||'Personalizada',TAM[m.tam]||m.tam+'×'+m.tam+' casillas',m.plazas?m.plazas+(m.plazas===1?' plaza':' plazas'):''].filter(Boolean).join(' · '))+'</div>'
      +'<div class="hc-mdat">'+campo('CA',m.ca)+campo('Puntos de golpe',m.pg+' / '+m.pgMax)+campo('Velocidad',m.vel)+campo('Carga',kg(c.total)+' de '+kg(m.cap))+'</div>'+(m.desc?tx(textoHTML(m.desc)):'')+'</div></div>',
      '<table class="hc-inv">'+CAB+'<tbody>'+(m.inv.map(i=>filaInv(i.n,i.q,i.peso*i.q,[i.nota,i.uso&&(i.uso-i.ug)+'/'+i.uso+' cargas'].filter(Boolean).join(' · '))).join('')||filaInv('No lleva nada','','',''))+'</tbody></table>');
  }
  return fluye(B,{titulo:D.f.mnt.length===1?'Montura':'Monturas',flujo:'hc-mts',fin:filasVacias});
}
/* ---- estados: la frase de entrada, igual en todos, sobra en una hoja de consulta ---- */
const estados=()=>compList('reglas').filter(x=>x.tag==='estado');
const condiciones=()=>ajusta(estados().map(x=>'<div class="hc-r"><h3>'+esc(x.n)+'</h3>'+tx(limpiaHTML(x.d).replace(/^<p>Mientras tengas el estado de [^<]*?:<\/p>/,''))+'</div>'),{titulo:'Referencia de estados',flujo:'dos hc-est',fin:apuntes()});
const EQUIPO=[
  {id:'equipo',nombre:'Equipo',on:true,hay:D=>D.inv.some(i=>i.eq||esArma(i)),paginas:equipo},
  {id:'armas-magicas',nombre:'Armas mágicas',on:true,hay:D=>D.inv.some(i=>esMagico(i)&&esArma(i)),paginas:D=>magicos(D,true)},
  {id:'objetos-magicos',nombre:'Objetos mágicos',on:true,hay:D=>D.inv.some(i=>esMagico(i)&&!esArma(i)),paginas:D=>magicos(D,false)},
  {id:'consumibles',nombre:'Pociones y pergaminos',on:true,hay:D=>D.inv.some(i=>i.k==='pocion'||i.k==='pergamino'),paginas:consumibles},
  {id:'inventario',nombre:'Inventario',on:true,hay:()=>true,paginas:inventario},
  {id:'monturas',nombre:'Monturas',on:true,hay:D=>D.f.mnt.length>0,paginas:monturas},
  {id:'notas',nombre:'Notas',on:true,hay:D=>!!(D.f.notas||'').trim(),paginas:D=>escrito('Notas de aventuras',D.f.notas)},
  {id:'condiciones',nombre:'Referencia de estados',on:false,hay:()=>estados().length>0,paginas:condiciones}
];
export {CONTENIDO,EQUIPO};
