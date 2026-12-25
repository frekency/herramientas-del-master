/* La hoja avanzada, primera parte: la hoja principal, la de combate, los detalles, la progresión por niveles y la tabla de cada clase.
   Las cajas grandes llevan un borde irregular (contorno) dibujado a su medida; los tamaños en mm que se le pasan son orientativos: si la caja crece, el dibujo se estira sin engordar el trazo. */
import {esc} from '../../nucleo/utilidades-iniciales.js';
import {fold} from '../../compendio/conjuros-datos.js';
import {ABN,CLSN,pjDatosClase,pjEstadoLineas} from '../personajes-motor.js';
import {RECARGA} from './hoja-datos.js';
import {casilla,casillas,contorno,fluye,mide,titulo,trocea} from './hoja-paginas.js';

const sg=n=>(n>=0?'+':'–')+Math.abs(n),mil=n=>String(n).replace(/\B(?=(\d{3})+$)/g,'\u202f'),dec=n=>String(n).replace('.',',');
const lista=a=>a.map(esc).join(', '),div=(c,h)=>'<div class="'+c+'">'+h+'</div>',raya='<hr class="pe-h">';
/* Caja de borde irregular: w×h (mm) para el dibujo, rótulo (texto) y contenido (HTML) */
function caja(w,h,rot,html,cls){
  const s=Math.round(w*7+h*13)+(rot||'').length*31+html.length*17;   // la semilla sale del contenido: dos cajas iguales de tamaño no tienen las mismas mellas, y la misma hoja sale siempre igual
  return '<section class="pe-c'+(cls?' '+cls:'')+'"><svg viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" aria-hidden="true"><path d="'+contorno(.4,.4,w-.4,h-.4,s,Math.min(.32,h/90),Math.min(.8,h/30))+'"/></svg>'+(rot?'<h3 class="pe-r">'+esc(rot)+'</h3>':'')+html+'</section>';
}
const renglones=n=>div('pe-rs','<i></i>'.repeat(n||34));   // renglones para escribir: llenan el hueco que quede, y los que no caben no se ven
const dato=(l,v,c)=>'<div class="pe-d'+(c?' '+c:'')+'"><small>'+esc(l)+'</small><span>'+(v===''||v==null?'&nbsp;':esc(v))+'</span></div>';   // como campo(), pero un valor largo baja de línea en vez de cortarse
const entra=html=>mide(html,'.ha-c','pe')[0];
const datosClases=()=>{try{return pjDatosClase()||{};}catch{return {};}};
const derivados=f=>{try{return Ficha.derivados(f,datosClases());}catch{return {estados:[],resiste:[],inmune:[]};}};
/* los usos de un recurso: casillas y, si son muchos, los que quedan sobre el total (en blanco si no ha gastado ninguno) */
const usos=q=>q.max>12?'<span class="pe-un"><b>'+(q.uso?q.max-q.uso:'')+'</b>/ '+q.max+'</span>':casillas(q.max,q.uso);
/* Si a la última página le sobra sitio, una caja de notas lo ocupa */
function remata(P,rot){
  const p=P[P.length-1],html=p&&p.html.replace('class="ha-fl','class="pe-fijo ha-fl')+caja(168,90,rot,renglones(),'pe-notas');
  if(p&&entra(html))p.html=html;return P;
}

/* ---- 1. la hoja principal ---- */
/* Competencia: círculo relleno; pericia: relleno y rodeado por un aro, con papel entre los dos. El dibujo ocupa siempre lo mismo, con aro o sin él: las filas quedan alineadas */
const doble=n=>'<svg class="pe-dc" viewBox="0 0 44 44" aria-hidden="true">'+(n>1?'<circle cx="22" cy="22" r="20"/>':'')+'<circle cx="22" cy="22" r="12.5"'+(n?' class="on"':'')+'/></svg>';
const rombo=n=>'<div class="pe-niv"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .8 23.2 12 12 23.2.8 12Z"/><path d="M7.4 3.2h9.2l4.2 8.8-4.2 8.8H7.4L3.2 12Z"/></svg><b>'+n+'</b><small>Nivel</small></div>';
function dadosGolpe(f){   // sumados por tipo de dado: con varias clases no se repiten
  const m=new Map();for(const q of Object.values(Ficha.dg(f)))m.set(q.d,(m.get(q.d)||0)+q.total);
  return [...m].sort((a,b)=>b[0]-a[0]).map(([d,n],i)=>'<span>'+(i?'+ ':'')+n+'d'+d+'</span>').join('');
}
function principal(D){
  const f=D.f,P=Ficha,der=derivados(f),nom=D.nombre.length,arma=f.otras.armas.map(x=>fold(x).replace(/^armas? /,'')),arm=f.otras.armaduras.map(fold).join(' ');
  const cab=div('pe-cab','<div class="pe-nom"><b class="'+(nom>46?'l':nom>22?'m':'')+'">'+esc(D.nombre)+'</b><small>Nombre del personaje</small></div>'
    +div('pe-ids',dato('Especie:',D.especie)+dato('Clase:',D.clase)+dato('Subclase:',D.subclase)+dato('Trasfondo:',D.trasfondoN))+rombo(D.nivel));
  const uno=(l,v,c,pie)=>caja(23,23,l,div('pe-v',v)+(pie?'<small>'+pie+'</small>':''),'pe-s'+(c?' '+c:'')),nd=Object.values(P.dg(f)).reduce((a,q)=>a+q.total,0),dd=dadosGolpe(f);
  const fila=div('pe-fila',uno('PX',mil(f.xp),'t')+uno('Dados de golpe',dd,dd.length>21?'t2':'t','gastados: '+(D.dgUsados||'__')+' / '+nd)+uno('Inspiración','<i class="pe-ins'+(f.insp?' on':'')+'"></i>','','heroica')
    +uno('Competencia',sg(D.pb),'gr','bonificador')+uno('Iniciativa',sg(D.ini))+uno('Clase de armadura',D.ca)+uno('Velocidad',esc(D.vel),'t'));
  const habil=a=>P.HABIL.filter(([,b])=>b===a).map(([h])=>'<li>'+doble(f.habil[h]||0)+'<span>'+esc(P.HAB_NOM[h])+'</span><b>'+sg(P.habBonus(f,h))+'</b></li>').join('');
  const car=div('pe-car',P.AB.map(a=>'<div>'+caja(25.5,27,'','<b class="pe-mod">'+sg(P.mod(f.car[a]))+'</b><div class="pe-pl"><span>'+a.toUpperCase()+'</span><em>'+f.car[a]+'</em></div>','pe-ab')
    +(a==='con'?'<ul class="pe-ley"><li>'+doble(0)+'<span>sin competencia</span></li><li>'+doble(1)+'<span>competente</span></li><li>'+doble(2)+'<span>pericia</span></li></ul>':'<ul>'+habil(a)+'</ul>')+'</div>').join(''));
  const salv=P.salvas(f),izq=div('pe-izq','<h3 class="pe-r">Tiradas de salvación</h3><ul class="pe-sal">'+P.AB.map(a=>'<li>'+doble(salv.includes(a)?1:0)+'<b class="ha-bx">'+sg(P.salvBonus(f,a))+'</b><span>'+ABN[a]+'</span></li>').join('')+'</ul>'+raya
    +'<h3 class="pe-r">Puntuaciones pasivas</h3><ul class="pe-pas">'+['percepcion','investigacion','perspicacia'].map(h=>'<li><span>'+esc(P.HAB_NOM[h])+'</span>'+caja(16,14,'','<b>'+P.pasiva(f,h)+'</b>')+'</li>').join('')+'</ul>');
  const tiene=x=>arma.includes(x),otrasA=f.otras.armas.filter((x,i)=>!['sencillas','marciales'].includes(arma[i]));
  const eq=[['Armaduras ligeras',/ligera/.test(arm)],['Armaduras medias',/media/.test(arm)],['Armaduras pesadas',/pesada/.test(arm)],['Escudos',/escudo/.test(arm)],['Armas sencillas',tiene('sencillas')],['Armas marciales',tiene('marciales')]];
  const def=(k,mas)=>[...new Map([...f.defensas[k],...mas].map(x=>[fold(x),x])).values()];
  const res=def('res',der.resiste.filter(x=>!x.estado).flatMap(x=>x.tipos)),inm=def('inm',der.inmune.filter(x=>!x.estado).flatMap(x=>x.estados)),vul=f.defensas.vul,p=(l,a)=>a.length?'<p><i>'+l+':</i> '+lista(a)+'</p>':'';
  const der1=div('pe-der1',caja(56,60,'Competencias con equipo','<ul>'+eq.map(([n,on])=>'<li>'+casilla(on)+'<span>'+n+'</span></li>').join('')+'</ul>'+div('pe-tx',p('Otras armas',otrasA)+'<p><i>Herramientas:</i> '+(lista(f.otras.herramientas)||'—')+'</p>'),'pe-eq')
    +div('pe-col',caja(62,24,'Defensas',div('pe-tx',p('Resistencias',res)+p('Inmunidades',inm)+p('Vulnerabilidades',vul)))+caja(62,16,'Idiomas',div('pe-tx','<p>'+lista(f.otras.idiomas)+'</p>'))+caja(62,14,'Visión y sentidos',div('pe-tx','<p>'+(esc(D.vision.charAt(0).toUpperCase()+D.vision.slice(1))||'Visión normal')+'</p>'))));
  const tres=n=>'<span class="pe-tr">'+[1,2,3].map(i=>casilla(n>=i)).join('')+'</span>';
  const pg=div('pe-pg',div('pe-col',caja(74,32,'Puntos de golpe actuales','<b>'+f.hp+'</b>')+caja(74,24,'Puntos de golpe temporales','<b>'+(f.temp||'')+'</b>'))
    +div('pe-col',caja(42,22,'Puntos de golpe máximos','<b>'+D.pgMax+'</b>')+caja(42,34,'Salvaciones contra muerte','<small>Éxitos</small>'+tres(f.muerte.ex)+'<small>Fallos</small>'+tres(f.muerte.fa),'pe-mu')));
  const html=c=>cab+fila+raya+car+raya+div('pe-bajo'+c,izq+div('pe-dch',der1+raya+pg));
  return [{html:html(['',' m',' s'].find(c=>entra(html(c)))??' s'),cls:'pe'}];
}

/* ---- 2. combate ---- */
const cajita=(v,l)=>'<span class="pe-q"><b class="ha-bx">'+v+'</b><small>'+l+'</small></span>';
function cuenta(rot,partes,total,nota){
  return caja(82.5,25,'','<h3>'+rot+'</h3><div><p>'+partes.map(([v,l])=>l?cajita(v,l):'<b class="pe-op">'+v+'</b>').join('<b class="pe-op">+</b>')+'<b class="pe-op">=</b>'+cajita(total,'total')+'</p><small>'+nota+'</small></div>','pe-cu'+(partes.length>3?' x':''));
}
function espaciosHTML(D){
  const f=D.f,col=(t,n,g)=>'<div><b>'+t+'</b>'+(n>6?usos({max:n,uso:g}).replace('ha-us','ha-us pe-mu2'):casillas(n,g))+'</div>',c=D.esp.slots.map((n,i)=>n?col(i+1+'.º',n,f.slotsUsados[i]):'').join(''),p=D.esp.pact;
  const tr=D.conjuros.filter(x=>!x.lv).length,cj=D.conjuros.filter(x=>x.lv),pr=cj.filter(x=>x.prep).length,n=(t,v,s)=>'<div><small>'+t+'</small>'+caja(17,15,'','<b>'+v+'</b>')+'<small>'+s+'</small></div>';
  return div('pe-mag',(c?'<div class="pe-esp"><h3 class="pe-r">Espacios de conjuro</h3><div>'+c+'</div></div>':'')+(p?'<div class="pe-esp"><h3 class="pe-r">Magia de pacto</h3><div>'+col(p.nivel+'.º',p.n,f.pactUsados)+'</div></div>':'')
    +div('pe-con',n('Trucos',tr,'conocidos')+n('Conjuros',pr,'preparados')+(cj.length>pr?n('Conjuros',cj.length,'en total'):'')));
}
const ataqueHTML=a=>div('pe-at ha-junto',a?'<div><b>'+esc(a.n)+'</b>'+(a.notas?'<small>'+esc(a.notas)+'</small>':'')+'</div><div class="pe-nu">'+esc(a.b.replace(/^-/,'–'))+'</div><div class="pe-nu">'+esc(String(a.dano||'—').replace(/-/g,'–'))+'</div><div>'+esc(a.tipo)+'</div>':'<div></div>'.repeat(4));
const ATQ='<div class="pe-at pe-atc ha-cab"><span>Ataque</span><span>Bonif. o CD</span><span>Daño</span><span>Tipo</span></div>';
const recursoHTML=q=>div('pe-rec ha-junto','<span>'+esc(q.n)+(RECARGA[q.rec]?' <small>'+RECARGA[q.rec]+'</small>':'')+'</span>'+usos(q));
function combate(D){
  const f=D.f,mg=D.mg,mod=a=>Ficha.mod(f.car[a]),A=D.ataques,R=f.recursos.filter(q=>q.max),nota=t=>t[0]?'<b>'+esc(t[0])+'.</b> '+esc(t[1]):esc(t[1]);
  const cond=largo=>[...(f.agot?[['Cansancio, nivel '+f.agot,sg(Ficha.penTir(f))+' a las pruebas con d20 y '+dec(sg(Ficha.penVel(f)))+' m de velocidad.']]:[]),
    ...f.defensas.estados.filter(n=>fold(n)!=='cansancio').map(n=>[n,largo?pjEstadoLineas(n).map(l=>(l[0]?l[0]+'. ':'')+l[1]).join(' '):'']),
    ...derivados(f).estados.filter(e=>e.activo).map(e=>[e.n+' (activo)',largo?[e.txt,e.dur&&'Duración: '+e.dur].filter(Boolean).join('. '):'']),...D.avisos.map(t=>['',t+'.'])].map(t=>'<p>'+nota(t)+'</p>').join('');
  const otros=t=>t?[[sg(t),'otros']]:[],cu=(rot,a,x)=>cuenta(rot,[[sg(D.pb),'competencia'],[sg(mod(a)),ABN[a].toLowerCase()]],sg(D.pb+mod(a)),x+' Al daño, '+sg(mod(a))+'.');
  const cuentas=div('pe-cus',(mg?cuenta('Ataque de conjuro',[[sg(D.pb),'competencia'],[sg(mod(mg.hab)),ABN[mg.hab].toLowerCase()],...otros(mg.atq-D.pb-mod(mg.hab))],sg(mg.atq),'Súmalo al d20 cuando ataques con un conjuro.')
      +cuenta('CD de conjuros',[[8,''],[sg(D.pb),'competencia'],[sg(mod(mg.hab)),ABN[mg.hab].toLowerCase()],...otros(mg.cd-8-D.pb-mod(mg.hab))],mg.cd,'Lo que debe sacar quien se salve de tu conjuro.'):'')
    +cu('Cuerpo a cuerpo','fue','Súmalo al d20; con un arma sutil, vale Destreza.')+cu('A distancia','des','Súmalo al d20 cuando dispares.'));
  const magia=mg||D.conjuros.length?espaciosHTML(D)+raya:'',rec=R.length?raya+'<h3 class="pe-r">Recursos</h3>'+div('pe-recs',R.map(recursoHTML).join('')):'';
  const html=o=>caja(168,mg?55:100,'Condiciones actuales y notas de combate',div('pe-tx',cond(o.largo))+renglones(),'pe-cond'+(o.alto<40?' b':''))+raya+magia+ATQ+div('pe-ats',A.slice(0,o.n).map(ataqueHTML).join('')+ataqueHTML(null).repeat(o.vac))+raya+cuentas+(o.rec?rec:'');
  /* de más a menos holgado: primero se quitan las filas en blanco, luego sitio para notas, el texto de los estados, los recursos y, al final, ataques */
  const n=A.length,V=[];for(let v=Math.max(mg?1:2,(mg?6:8)-n);v>=0;v--)V.push({alto:44,largo:1,rec:1,n,vac:v});
  V.push({alto:26,largo:1,rec:1,n,vac:0},{alto:26,largo:0,rec:1,n,vac:0});for(let k=n;k>0;k--)V.push({alto:26,largo:0,rec:0,n:k,vac:0});
  const o=V.find(x=>entra(html(x)))||V[V.length-1],P=[{html:html(o),cls:'pe'}],mas=[];
  if(o.n<n)mas.push(ATQ,...A.slice(o.n).map(ataqueHTML));
  if(!o.rec&&R.length)mas.push('<h3 class="pe-r ha-cab">Recursos</h3>',...R.map(recursoHTML));
  return mas.length?P.concat(remata(fluye(mas,{titulo:'Combate (continuación)',cls:'pe'}),'Notas de combate')):P;
}

/* ---- 3. detalles ---- */
const LETRA=['','b','c','d','e'];   // cuerpos de letra de las cajas de texto, de 10,5 a 7,5 pt
const parrafos=t=>String(t||'').split(/\n+/).filter(x=>x.trim()).map(x=>'<p>'+esc(x.trim())+'</p>').join('');
function detalles(D){
  const p=D.pers,sigue=[],T={},lugar=p.lugar.length>90?p.lugar.slice(0,80).replace(/\s+\S*$/,'')+'…':p.lugar;
  if(lugar!==p.lugar)sigue.push(['Lugar',parrafos(p.lugar)]);
  const C=[['aspecto','Aspecto'],['personalidad','Personalidad'],['ideales','Ideales'],['vinculos','Vínculos'],['defectos','Defectos']];for(const [k] of C)T[k]={t:parrafos(p[k]),l:'',s:false};
  const tx=([k,n])=>caja(82,k==='aspecto'?44:52,n,'<div class="pe-tx pe-'+k+' '+T[k].l+'">'+T[k].t+'</div>'+(T[k].s?'<small class="pe-sig">sigue en la página siguiente</small>':renglones()),'pe-ct');
  const html=()=>titulo('Detalles del personaje')+dato('Nombre del personaje:',D.nombre,'pe-dn')+div('pe-arr',caja(82,122,D.retrato?'':'Retrato',D.retrato?'<img src="'+esc(D.retrato)+'" alt="">':'','pe-ret')
    +div('pe-col','<h3 class="pe-r">Rasgos del personaje</h3>'+[['Edad:',p.edad],['Altura:',p.altura],['Peso:',p.peso],['Ojos:',p.ojos],['Pelo:',p.pelo],['Piel:',p.piel],['Especie:',D.especie],['Trasfondo:',D.trasfondoN],['Alineamiento:',p.alineamiento],['Lugar:',lugar]].map(([l,v])=>dato(l,v)).join('')+tx(C[0])))
    +div('pe-cuatro',C.slice(1).map(tx).join(''));
  for(const [k,n] of C)if(T[k].t){
    const l=LETRA.find(x=>{T[k].l=x;return mide(html(),'.pe-'+k,'pe')[0];});if(l!==undefined)continue;
    const todo=T[k].t;Object.assign(T[k],{t:'',l:'c',s:true});   // no cabe ni en pequeño: en la caja, lo que entre a 9 pt; el resto, aparte (el segundo molde es una caja sin fin)
    const [a,b]=trocea(todo,i=>i?'<div class="pe-sinfin"></div>':html().replace('pe-'+k+' ','pe-'+k+' pe-sinfin1 '),'.pe-sinfin,.pe-sinfin1','pe');T[k].t=a;if(b)sigue.push([n+' (continuación)',b]);
  }
  const P=[{html:html(),cls:'pe'}];
  return sigue.length?P.concat(remata(fluye(sigue.flatMap(([n,h])=>['<h3 class="pe-r ha-cab">'+n+'</h3>',h]),{titulo:'Detalles del personaje (continuación)',flujo:'ha-tx pe-largo',cls:'pe'}),'Notas')):P;
}

/* ---- 4. progresión ---- */
const sinPar=n=>fold(n).replace(/\s*\(.*\)\s*$/,'');
/* Los rasgos que dio cada nivel de personaje: los de la tabla de la clase que subió, con los de su subclase en el sitio de «Rasgo de subclase» → [{c (clase), nc (su nivel en ella), r:[{n,rec}]}] */
function porNivel(D){
  const f=D.f,dd=datosClases(),va={};
  return f.niveles.map(({c})=>{
    const nc=va[c]=(va[c]||0)+1,d=dd[c],nm=(d&&d.n)||CLSN[c]||c,fi=d&&d.prog&&d.prog.filas&&d.prog.filas[nc-1],suyos=D.rasgos.filter(r=>r.k==='clase'&&r.nivel===nc&&fold(r.clase)===fold(nm)),r=[];
    for(const n of (fi&&fi.rasgos)||[]){
      if(/^rasgo de subclase$/i.test(n)&&suyos.some(x=>!fi.rasgos.some(q=>sinPar(q)===sinPar(x.n.split(': ')[0]))))continue;   // lo sustituyen los rasgos de verdad
      const i=suyos.findIndex(x=>sinPar(x.n)===sinPar(n)||sinPar(x.n.split(': ')[0])===sinPar(n)),x=i>=0?suyos.splice(i,1)[0]:null;
      r.push({n:/^subclase de/i.test(n)&&D.subclase&&((d&&d.sub)||[]).some(q=>fold(q)===fold(D.subclase))?'Subclase: '+D.subclase:x?x.n:n,rec:(x&&x.rec)||f.recursos.find(q=>x&&sinPar(q.n)===sinPar(n))});}
    return {c:nm,nc,r:r.concat(suyos.map(x=>({n:x.n,rec:x.rec})))};});
}
function progresion(D){
  const N=porNivel(D),multi=Object.keys(D.clases).length>1,P=[],ras=x=>'<li><span>'+esc(x.n)+'</span>'+(x.rec&&x.rec.max?usos(x.rec):'')+'</li>';
  const esp=D.rasgos.filter(r=>r.k==='especie'),dote=D.trasfondo&&(D.trasfondo.datos.find(([l])=>/^dote/i.test(l))||[])[1],ori=(D.especie?'<p><i>Especie:</i> <b>'+esc(D.especie)+'</b></p>'+(esp.length?'<ul>'+esp.map(ras).join('')+'</ul>':''):'')+(D.trasfondoN?'<p><i>Trasfondo:</i> <b>'+esc(D.trasfondoN)+'</b>'+(dote?' · dote: '+esc(dote):'')+'</p>':'');
  const cab=div('pe-n pe-nc'+(multi?' multi':''),'<span>Nivel</span>'+(multi?'<span>Clase</span>':'')+'<span>Bonif. comp.</span><span>Rasgos</span>');
  const fila=(x,i)=>caja(168,i?21:30,'','<b class="pe-nn">'+(i+1)+'</b>'+(multi?'<span class="pe-cl">'+esc(x.c)+' '+x.nc+'</span>':'')+'<b class="pe-bc">'+sg(2+Math.floor(i/4))+'</b><div>'+(x.r.length?'<ul>'+x.r.map(ras).join('')+'</ul>':'<p class="pe-nada">Sin rasgos nuevos</p>')+(i?'':ori)+'</div>','pe-n'+(multi?' multi':''));
  const sig=D.nivel<20?Ficha.XP[D.nivel]:0,pie=sig?'<p class="pe-sigue">Nivel '+(D.nivel+1)+' a los '+mil(sig)+' PX'+(D.f.xp<sig?' · faltan '+mil(sig-D.f.xp):'')+'</p>':'';
  for(let i=0;i<N.length;i+=10){
    const ult=i+10>=N.length,html=(i?'':titulo('Progresión'))+cab+div('pe-ns',N.slice(i,i+10).map((x,k)=>fila(x,i+k)).join(''))+(ult?pie:''),con=ult?html+caja(168,Math.max(40,215-22*(N.length-i)),'Notas de progresión',renglones(),'pe-notas'):html;
    P.push({html:ult&&entra(con)?con:html,cls:'pe'});}
  return P;
}

/* ---- 5. la tabla de cada clase ---- */
/* las etiquetas que el libro parte en dos («Competencias» + «en habilidades») se vuelven a unir */
function infoDe(d){
  const o=[];for(const [k,v] of Object.entries(d.info||{})){const u=o[o.length-1];if(u&&/^(en )?habilidades$/.test(k)){u[0]='Competencias en habilidades';u[1]+=' '+v;}else o.push([k,String(v)]);}
  return o;
}
const conTabla=D=>{const dd=datosClases();return Object.entries(D.clases).filter(([c])=>dd[c]&&dd[c].prog&&Array.isArray(dd[c].prog.filas)&&dd[c].prog.filas.length).map(([c,n])=>[dd[c],n]);};
function tablaClase(d,nv){
  const g=d.prog,F=g.filas,cols=(g.cols||[]).filter(c=>F.some(x=>x.v&&x.v[c.id]!=null)),ne=Math.max(0,...F.map(x=>(x.esp||[]).length)),pa=F.some(x=>x.pacto),v=x=>x==null||x===''||x===0?'–':esc(String(x));
  const cab=(ne?'<tr><th colspan="'+(3+cols.length)+'"></th><th colspan="'+ne+'" class="pe-te">Espacios por nivel de conjuro</th></tr>':'')+'<tr><th>Nivel</th><th>B. C.</th><th class="i">Rasgos de clase</th>'+cols.map(c=>'<th>'+esc(c.n)+'</th>').join('')+Array.from({length:ne},(_,i)=>'<th>'+(i+1)+'</th>').join('')+(pa?'<th>Espacios de pacto</th><th>Nivel de espacio</th>':'')+'</tr>';
  const fila=x=>'<tr'+(x.nv===nv?' class="ya"':'')+'><td>'+x.nv+'</td><td>'+sg(x.pb)+'</td><td class="i">'+(lista(x.rasgos||[])||'–')+'</td>'+cols.map(c=>'<td>'+v(x.v&&x.v[c.id])+'</td>').join('')+Array.from({length:ne},(_,i)=>'<td>'+v((x.esp||[])[i])+'</td>').join('')+(pa?'<td>'+v(x.pacto&&x.pacto.n)+'</td><td>'+v(x.pacto&&x.pacto.nv)+'</td>':'')+'</tr>';
  const info=infoDe(d).filter(([,t])=>t&&!/^ningun[oa]\.?$/i.test(t)),nom=d.n.toLowerCase();
  const dat='<h2 class="pe-tc">Características de clase</h2>'+div('pe-inf',info.map(([l,t])=>'<p><b>'+esc(l)+':</b> '+esc(t)+'</p>').join(''));
  const tab='<h2 class="pe-tc">Tabla del '+esc(nom)+'</h2><table class="pe-tab"><thead>'+cab+'</thead><tbody>'+F.map(fila).join('')+'</tbody></table><p class="pe-pt">B. C.: bonificador por competencia. La fila marcada es tu nivel de '+esc(nom)+': '+nv+'.</p>';
  for(const c of ['g','','p']){   // la letra más grande con la que cabe entera
    const html=titulo(d.n)+div('pe-tcl '+c,dat+tab);if(entra(html))return [{html,cls:'pe'}];}
  return [{html:titulo(d.n)+div('pe-tcl',dat)+caja(168,120,'Notas',renglones(),'pe-notas'),cls:'pe'},{html:div('pe-tcl',tab),cls:'pe'}];
}

const siempre=()=>true;
const PERSONAJE=[
  {id:'principal',nombre:'Hoja principal',on:true,hay:siempre,paginas:principal},
  {id:'combate',nombre:'Combate',on:true,hay:siempre,paginas:combate},
  {id:'detalles',nombre:'Detalles del personaje',on:true,hay:siempre,paginas:detalles},
  {id:'progresion',nombre:'Progresión por niveles',on:true,hay:D=>D.f.niveles.length>0,paginas:progresion},
  {id:'tabla-clase',nombre:'Tabla de la clase',on:true,hay:D=>conTabla(D).length>0,paginas:D=>conTabla(D).flatMap(([d,n])=>tablaClase(d,n))},
];
export {PERSONAJE};
