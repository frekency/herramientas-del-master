import './personajes.js';
import {esc} from '../nucleo/utilidades-iniciales.js';
import {fold,SPELL_LIST,SPELLS} from '../compendio/conjuros-datos.js';
import {compList} from '../compendio/compendio.js';
import {_set_pjEdit,ABK,cambiosPuerta,CLSC,CLSN,PJ,PJC,pjClasesElegibles,pjDatosClase,pjEq,pjRasgosNivel} from './personajes-motor.js';
import {diaSemilla} from '../diario/diario-datos.js';
import {espChips,espOps} from './ficha-completa.js';
import {pjCtx} from './personajes.js';
import {pjLvCand,PJLV_TIT} from './ficha-ventanas.js';
import {toast} from '../combate/combate.js';
import {esJug} from '../nucleo/jugador.js';
import {GKEY,jugadoresConCuenta} from '../campana/grupos-campana.js';
import {SB_DM,SB_USER} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
/* ---- asistente de creación de personaje (pasos del Manual del Jugador 2024): clase → origen (especie, trasfondo) → características → detalles ---- */
const PJW_PASOS=['Clase','Origen','Características','Detalles','Resumen'];
const PJW_STD=[15,14,13,12,10,8],PJW_COSTE={8:0,9:1,10:2,11:3,12:4,13:5,14:7,15:9},PJW_PUNTOS=27;
const PJW_NUM={una:1,uno:1,dos:2,tres:3,cuatro:4};
/* «Conjunto estándar por clase» del Manual del Jugador 2024: los valores 15, 14, 13, 12, 10 y 8 ya repartidos según la característica principal de cada clase (Fue, Des, Con, Int, Sab, Car) */
const PJW_TABLA={artifice:[10,13,14,15,12,8],barbaro:[15,13,14,10,12,8],bardo:[8,14,12,13,10,15],brujo:[8,14,13,12,10,15],clerigo:[14,8,13,10,15,12],druida:[8,12,14,13,15,10],explorador:[12,15,13,8,14,10],
  guerrero:[15,14,13,8,10,12],hechicero:[10,13,14,8,12,15],mago:[8,12,13,15,14,10],monje:[12,15,13,10,14,8],paladin:[15,10,13,8,12,14],picaro:[12,15,13,14,10,8]};
/* Idiomas del Manual del Jugador 2024: todos saben común y dos más de la tabla «Idiomas estándar»; los inusuales llegan por rasgos (druídico del druida, jerga de ladrones del pícaro, que además elige otro) */
const PJW_IDI_STD=['Dracónico','Elfo','Enano','Gigante','Gnomo','Goblin','Lenguaje de signos común','Mediano','Orco'];
const PJW_IDI_RAROS=['Abisal','Celestial','Druídico','Habla de las profundidades','Infernal','Infracomún','Jerga de ladrones','Primordial','Silvano'];
const PJW_IDI_CLASE={druida:'Druídico',picaro:'Jerga de ladrones'};
function pjwIdiomas(w){
  const fijos=['Común'].concat(PJW_IDI_CLASE[w.cls]?[PJW_IDI_CLASE[w.cls]]:[]);
  const extra=w.cls==='picaro'?1:0;   // el pícaro elige además un idioma de cualquiera de las dos tablas
  return {fijos,n:2+extra,pool:PJW_IDI_STD.concat(extra?PJW_IDI_RAROS.filter(i=>!fijos.includes(i)):[]),estandar:2};
}
const pjwIdiOk=w=>{const I=pjwIdiomas(w);return w.idi.length===I.n&&w.idi.filter(i=>PJW_IDI_STD.includes(i)).length>=I.estandar&&w.idi.every(i=>I.pool.includes(i));};
/* Rasgos con elecciones (clase y especie): cada elección se resuelve en el propio rasgo, queda pendiente («!») hasta entonces y deja su efecto en la hoja.
   Textos del Manual del Jugador 2024. ef = efecto: hab (competencia), vel (velocidad). Se amplía clase a clase y especie a especie. */
const PJW_APT=[{v:'int',n:'Inteligencia'},{v:'sab',n:'Sabiduría'},{v:'car',n:'Carisma'}];
const PJW_RASGOS={get clase(){return Object.fromEntries(Object.entries(Ficha.ORDENES).map(([c,o])=>[c,[o]]));}};   // las órdenes del clérigo y del druida (núcleo)
/* Las elecciones de especie (linaje, tamaño, habilidad, dote…) salen de los datos de la especie en el compendio (x.el); las de clase siguen aquí. */
const espEls=(w,e)=>{const L=Object.fromEntries(Object.entries(w.el).filter(([k])=>k[0]==='e').map(([k,v])=>[k.slice(2),v]));return (e&&Array.isArray(e.el)?e.el:[]).filter(d=>Ficha.espPide(d,L));};   // las que tocan con lo ya elegido
/* la dote que se elige con la especie («Versátil» del humano, «Dote» del Linaje personalizado) → {n, de: nombre del rasgo} */
const pjwDoteEsp=w=>{const d=espEls(w,pjwComp('especies',w.esp)).find(x=>x.ef==='dote'),n=d&&w.el['e:'+d.id];return n?{n,de:d.n}:null;};
const pjwDefs=(w,amb)=>{
  if(amb==='c')return (PJW_RASGOS.clase[w.cls]||[]).filter(d=>!d.si||d.si(w));
  const e=pjwComp('especies',w.esp);
  const tomadas=pjwHabTomadas(w);   // de arriba abajo: lo ya elegido antes (clase, trasfondo u otra elección) sale marcado «elegida antes» y no se puede repetir; el resto sigue disponible
  return espEls(w,e).map(d=>({id:d.id,n:d.n,txt:d.d,ef:d.ef,ops:espOps(d,d.ops==='dotes'?Ficha.norm({especie:w.esp,niveles:w.cls?[{c:w.cls}]:[],car:pjwFinal(w)}):null).map(o=>d.ef==='hab'&&tomadas.has(o.v)&&w.el['e:'+d.id]!==o.v?{...o,ya:tomadas.get(o.v)}:o)}));
};
/* Habilidades en las que ya eres competente antes de elegir una por la especie → de dónde vienen: la clase, el trasfondo u otra elección de habilidad. */
function pjwHabTomadas(w){
  const t=new Map(),tf=pjwComp('trasfondos',w.tf),e=pjwComp('especies',w.esp);
  for(const k of w.sk)t.set(k,T('clase'));
  for(const x of String(tf&&tf.hab||'').split(/,| [ye] /)){const k=pjwHabKey(x.trim());if(k&&!t.has(k))t.set(k,T('trasfondo'));}
  for(const d of espEls(w,e))if(d.ef==='hab'&&w.el['e:'+d.id]&&!t.has(w.el['e:'+d.id]))t.set(w.el['e:'+d.id],T('especie'));
  return t;
}
/* Habilidades de clase que el trasfondo también da: la competencia no se suma, así que se cambia la de la clase por otra de su lista. */
const pjwHabTf=w=>{const tf=pjwComp('trasfondos',w.tf);return String(tf&&tf.hab||'').split(/,| [ye] /).map(x=>pjwHabKey(x.trim())).filter(Boolean);};
const pjwHabRep=w=>{const t=pjwHabTf(w);return w.sk.filter(k=>t.includes(k));};
function pjwHabRepHTML(w){
  const t=pjwHabTomadas(w),op=pjwHabClase(w.cls).op.filter(k=>!t.has(k));
  return '<p class="hint">'+esc(T('Tu trasfondo ya te da estas habilidades de clase. Elige otra de la lista de tu clase para no perder la competencia.'))+'</p><div class="pjrow">'
    +pjwHabRep(w).map(k=>'<label class="pjw-c">'+esc(T('En vez de')+' '+T(Ficha.HAB_NOM[k]))+' <select data-pjw="skr" data-k="'+k+'"><option value="">'+esc(T('Elegir…'))+'</option>'+op.map(x=>'<option value="'+x+'">'+esc(T(Ficha.HAB_NOM[x]))+'</option>').join('')+'</select></label>').join('')+'</div>';
}
function pjwHabAjusta(w){   // quita lo elegido por la especie que ahora ya se tiene por otra vía (cambio de habilidades de clase o de trasfondo)
  const e=pjwComp('especies',w.esp),t=new Set(w.sk),tf=pjwComp('trasfondos',w.tf);
  for(const x of String(tf&&tf.hab||'').split(/,| [ye] /)){const k=pjwHabKey(x.trim());if(k)t.add(k);}
  for(const d of Array.isArray(e&&e.el)?e.el:[])if(d.ef==='hab'&&t.has(w.el['e:'+d.id]))delete w.el['e:'+d.id];
}
const pjwPend=(w,amb)=>pjwDefs(w,amb).filter(d=>!w.el[amb+':'+d.id]&&d.ops.some(o=>!o.ya));   // sin opciones elegibles (todas «elegidas antes») se ignora
/* Conjuros de nivel 1 (Manual del Jugador 2024): cuántos trucos y conjuros se eligen sale de la fila de nivel 1 de la tabla de la clase (x.prog); si el compendio no la trae vale la tabla de reserva.
   Solo se ofrecen los de la lista de la clase y de los niveles que ya se pueden lanzar (trucos y nivel 1), nunca uno de nivel superior. El mago anota 6 conjuros en su libro y de ellos prepara los de la tabla. */
const PJW_CJ_BASE={artifice:[2,3],bardo:[2,4],brujo:[2,2],clerigo:[3,4],druida:[2,4],explorador:[0,2],hechicero:[4,2],mago:[3,4],paladin:[0,2]},PJW_LIBRO={mago:6};
/* Lo que ya tienes por otra vía no se vuelve a ofrecer: una elección no puede repetir un conjuro de la especie, de la clase o de una dote (sería una elección perdida). */
const PJW_MI={clerigo:'Clérigo',druida:'Druida',mago:'Mago'};
function pjwCjEsp(w){   // trucos y conjuros de nivel 1 que da la especie sin elegirlos (linaje élfico, gnomo, infernal…)
  const out=[];for(const {amb,d,op} of pjwElegidas(w)){if(amb!=='e')continue;for(const [n,nv] of op.cj||[])if((nv||1)<=1)out.push({n,de:d.n+': '+op.n});}
  return out;
}
const pjwCjClase=w=>{const c=pjwClase(w.cls);return ((c&&c.niv&&c.niv[1])||[]).flatMap(e=>e.da||[]).filter(x=>x.t==='cj').flatMap(x=>x.l.map(q=>q[0]));};   // los que la clase da siempre preparados a nivel 1 (Druídico, Enemigo predilecto)
function pjwCjTomados(w,quien){   // quien: 'c' (clase), 'tf' o 've' (dote de origen); lo que eligen los demás y lo que da la especie
  const s=new Set(),add=L=>L.forEach(n=>n&&s.add(fold(n)));
  add(pjwCjEsp(w).map(x=>x.n));add(pjwCjClase(w));
  if(quien!=='c'){add(w.tr);add(w.cp);}
  for(const k of ['tf','ve'])if(quien!==k&&w.mi&&w.mi[k]){add(w.mi[k].tr);add([w.mi[k].c]);}
  return s;
}
const pjwCjLista=(w,clase,lv,quien)=>{const t=pjwCjTomados(w,quien);return SPELL_LIST.filter(s=>(+s.lv||0)===lv&&(s.cls||[]).some(c=>fold(c)===fold(clase))&&!t.has(fold(s.n)));};
const pjwCjPool=(w,lv)=>w.cls?pjwCjLista(w,CLSN[w.cls],lv,'c'):[];
/* Iniciado en la magia (dote de origen): dos trucos y un conjuro de nivel 1 de la lista de clérigo, druida o mago, con una aptitud mágica a elegir.
   Llega del trasfondo (la lista va en el nombre de la dote) o de «Versátil» del humano (la lista se elige aquí). Se puede repetir con una lista distinta. */
function pjwMiFuentes(w){
  const out=[],tf=pjwComp('trasfondos',w.tf),es=n=>fold(n||'').startsWith('iniciado en la magia');
  if(tf&&es(tf.dote)){const m=/\(([^)]+)\)/.exec(tf.dote);out.push({k:'tf',de:T('trasfondo')+' '+tf.n,fija:m?Object.keys(PJW_MI).find(x=>fold(PJW_MI[x])===fold(m[1]))||'':''});}
  {const v=pjwDoteEsp(w);if(v&&es(v.n))out.push({k:'ve',de:T('especie')+' '+w.esp+' ('+T(v.de)+')',fija:''});}
  return out;
}
/* Aptitud mágica que ya elegiste antes (la de tu especie, como el linaje élfico) o la de tu clase si lanza conjuros: se propone en el Iniciado en la magia en vez de preguntarla otra vez; se puede cambiar. */
const PJW_APT_CLASE={artifice:'int',bardo:'car',brujo:'car',clerigo:'sab',druida:'sab',explorador:'sab',hechicero:'car',mago:'int',paladin:'car'};
function pjwAptPrev(w){   // {v,de}: la aptitud y de dónde viene; vacío si aún no hay ninguna elegida
  const e=pjwComp('especies',w.esp);
  for(const d of Array.isArray(e&&e.el)?e.el:[])if(d.ef==='apt'&&PJW_APT.some(a=>a.v===w.el['e:'+d.id]))return {v:w.el['e:'+d.id],de:T('especie')+' '+w.esp};
  return PJW_APT_CLASE[w.cls]?{v:PJW_APT_CLASE[w.cls],de:T('clase')+' '+(CLSN[w.cls]||'')}:{v:'',de:''};
}
const pjwMiApt=(w,k)=>pjwAptPrev(w).v||pjwMi(w,k).a;   // lo ya elegido antes manda: no se vuelve a preguntar
const pjwMi=(w,k)=>{w.mi=w.mi||{};return w.mi[k]=w.mi[k]||{l:'',a:'',tr:[],c:''};};
const pjwMiPool=(w,k,lv)=>{const m=pjwMi(w,k);return m.l?pjwCjLista(w,PJW_MI[m.l],lv,k):[];};
const pjwMiCupo=(w,k)=>({tr:Math.min(2,pjwMiPool(w,k,0).length),c:pjwMiPool(w,k,1).length?1:0});
function pjwMiOk(w){
  const fu=pjwMiFuentes(w);if(!fu.length)return true;if(!SPELL_LIST.length)return false;
  return fu.every(x=>{const m=pjwMi(w,x.k),c=pjwMiCupo(w,x.k);return !!m.l&&!!pjwMiApt(w,x.k)&&m.tr.length===c.tr&&(!c.c||!!m.c);});
}
function pjwMiLista(w){return pjwMiFuentes(w).map(x=>{const m=pjwMi(w,x.k);return {k:x.k,de:x.de,lista:PJW_MI[m.l]||'',apt:pjwMiApt(w,x.k),aptN:(PJW_APT.find(a=>a.v===pjwMiApt(w,x.k))||{}).n||'',tr:m.tr.slice(),c:m.c};}).filter(q=>q.lista);}
function pjwMiAjusta(w){   // quita lo de fuentes que ya no existen y lo que ya no cabe (cambio de trasfondo, de especie o de lista)
  const fu=pjwMiFuentes(w);w.mi=w.mi||{};
  for(const k of Object.keys(w.mi))if(!fu.some(x=>x.k===k))delete w.mi[k];
  for(const x of fu){
    const m=pjwMi(w,x.k);
    if(x.fija)m.l=x.fija;else if(!PJW_MI[m.l]||fu.some(y=>y.k!==x.k&&pjwMi(w,y.k).l===m.l)){m.l='';}
    if(!m.l){m.tr=[];m.c='';continue;}
    const p0=new Set(pjwMiPool(w,x.k,0).map(s=>s.n)),p1=new Set(pjwMiPool(w,x.k,1).map(s=>s.n));
    m.tr=m.tr.filter(n=>p0.has(n)).slice(0,pjwMiCupo(w,x.k).tr);if(!p1.has(m.c))m.c='';
  }
}
function pjwMiHTML(w){
  const fu=pjwMiFuentes(w),esp=pjwCjEsp(w);if(!fu.length&&!esp.length)return '';
  let s='<section class="pjw-cj"><h3>'+esc(T('Conjuros de tu origen'))+'</h3>';
  if(esp.length)s+='<p class="hint">'+esc(T('Tu especie te da sin elegirlos'))+': '+esp.map(x=>'<b>'+esc(x.n)+'</b> <small class="pcsub">('+esc(x.de)+')</small>').join(', ')+'. '+esc(T('No se ofrecen otra vez al elegir los de tu clase o los de una dote.'))+'</p>';
  if(fu.length&&!SPELL_LIST.length)return s+'<p class="hint" role="status">'+esc(T('Cargando los conjuros…'))+'</p></section>';
  for(const x of fu){
    const m=pjwMi(w,x.k),c=pjwMiCupo(w,x.k),otra=fu.find(y=>y.k!==x.k);
    s+='<h4>'+esc(T('Iniciado en la magia'))+' <small class="pcsub">('+esc(x.de)+')</small></h4><p class="hint">'+esc(T('Dos trucos y un conjuro de nivel 1 de la lista que elijas; el conjuro lo tienes siempre preparado y puedes lanzarlo una vez al día sin gastar espacio.'))+'</p><div class="pjw-gr">'
      +(x.fija?'<div class="pjw-c">'+esc(T('Lista de conjuros'))+'<b class="pjw-fijo">'+esc(T(PJW_MI[x.fija]))+'</b></div>'
        :'<label class="pjw-c">'+esc(T('Lista de conjuros'))+' <select data-pjw="mil" data-f="'+x.k+'"><option value="">'+esc(T('Elegir…'))+'</option>'+Object.entries(PJW_MI).map(([v,n])=>'<option value="'+v+'"'+(m.l===v?' selected':'')+(otra&&pjwMi(w,otra.k).l===v?' disabled':'')+'>'+esc(T(n))+'</option>').join('')+'</select></label>')
      +(pjwAptPrev(w).v?'<div class="pjw-c">'+esc(T('Aptitud mágica'))+'<b class="pjw-fijo">✓ '+esc(T((PJW_APT.find(a=>a.v===pjwAptPrev(w).v)||{}).n||''))+' <small class="pcsub">('+esc(T('ya elegida'))+': '+esc(pjwAptPrev(w).de)+')</small></b></div>'
        :'<label class="pjw-c">'+esc(T('Aptitud mágica'))+' <select data-pjw="mia" data-f="'+x.k+'"><option value="">'+esc(T('Elegir…'))+'</option>'+PJW_APT.map(a=>'<option value="'+a.v+'"'+(pjwMiApt(w,x.k)===a.v?' selected':'')+'>'+esc(T(a.n))+'</option>').join('')+'</select></label>')+'</div>';
    if(!m.l)continue;
    s+='<h5>'+esc(T('Trucos'))+': '+esc(T('elige'))+' '+c.tr+' ('+m.tr.length+'/'+c.tr+')</h5><div class="pjw-chips" role="group" aria-label="'+esc(T('Trucos'))+'">'
      +pjwMiPool(w,x.k,0).map(q=>'<label class="pjw-chip"><input type="checkbox" data-pjw="mitr" data-f="'+x.k+'" value="'+esc(q.n)+'"'+(m.tr.includes(q.n)?' checked':'')+(!m.tr.includes(q.n)&&m.tr.length>=c.tr?' disabled':'')+'> '+esc(q.n)+'</label>').join('')+'</div>';
    if(c.c)s+='<h5>'+esc(T('Conjuro de nivel 1'))+': '+esc(T('elige'))+' 1 ('+(m.c?1:0)+'/1)</h5><div class="pjw-chips" role="radiogroup" aria-label="'+esc(T('Conjuro de nivel 1'))+'">'
      +pjwMiPool(w,x.k,1).map(q=>'<label class="pjw-chip"><input type="radio" name="mic-'+x.k+'" data-pjw="mic" data-f="'+x.k+'" value="'+esc(q.n)+'"'+(m.c===q.n?' checked':'')+'> '+esc(q.n)+'</label>').join('')+'</div>';
  }
  return s+'</section>';
}
const pjwOrdenTruco=w=>w.cls==='druida'&&w.el['c:orden']==='naturalista'||w.cls==='clerigo'&&w.el['c:orden']==='taumaturgo';
function pjwCjCupo(w){   // null si la clase no lanza conjuros
  const C=w.cls&&Ficha.CLASES[w.cls];if(!C||!C.cast)return null;
  const c=pjwClase(w.cls),v=(c&&c.prog&&c.prog.filas&&c.prog.filas[0]&&c.prog.filas[0].v)||{},b=PJW_CJ_BASE[w.cls]||[0,0],n=(x,d)=>typeof x==='number'&&x>=0?x:d;
  const p1=pjwCjPool(w,1).length,libro=PJW_LIBRO[w.cls]?Math.min(PJW_LIBRO[w.cls],p1):0,pr=Math.min(n(v.preparados,b[1]),libro||p1);
  return {tr:Math.min(n(v.trucos,b[0])+(pjwOrdenTruco(w)?1:0),pjwCjPool(w,0).length),pr,libro,n1:libro||pr};
}
function pjwCjAjusta(w){   // recorta lo elegido a lo que ahora cabe (cambio de clase u Orden primigenia)
  const c=pjwCjCupo(w);
  if(!c){w.tr=[];w.cp=[];w.pp=[];}
  else{
    const en=(L,lv)=>{const p=new Set(pjwCjPool(w,lv).map(s=>s.n));return L.filter(n=>p.has(n));};
    w.tr=en(w.tr,0).slice(0,c.tr);w.cp=en(w.cp,1).slice(0,c.n1);w.pp=c.libro?w.pp.filter(n=>w.cp.includes(n)).slice(0,c.pr):[];
  }
  pjwMiAjusta(w);   // y lo de las dotes de origen (también depende de la especie y del trasfondo)
}
function pjwCjOk(w){const c=pjwCjCupo(w);return !c||(!!SPELL_LIST.length&&w.tr.length===c.tr&&w.cp.length===c.n1&&(!c.libro||w.pp.length===c.pr));}
/* Clases que preparan según su modificador (Artífice): la característica se decide después de los conjuros, así que se eligen los de un reparto normal y, si el modificador
   final no da para todos, los que sobran quedan en la hoja sin preparar. */
const pjwPrepTope=w=>{const v=Ficha.prepFormula({car:pjwFinal(w)},pjwClase(w.cls),1);return v===null?99:v;};
function pjwCjElegidos(w){const c=pjwCjCupo(w);return c?{tr:w.tr.slice(),cp:w.cp.slice(),prep:c.libro?w.pp.slice():w.cp.slice(0,pjwPrepTope(w)),libro:!!c.libro}:{tr:[],cp:[],prep:[],libro:false};}
function pjwCjHTML(w){
  const c=pjwCjCupo(w);if(!c)return '';
  const cab='<section class="pjw-cj"><h4>'+esc(T('Conjuros de nivel 1'))+'</h4>';
  if(!SPELL_LIST.length)return cab+'<p class="hint" role="status">'+esc(T('Cargando los conjuros…'))+'</p></section>';
  const grupo=(k,tit,pool,sel,n)=>n?'<h5>'+esc(T(tit))+': '+esc(T('elige'))+' '+n+' ('+sel.length+'/'+n+')</h5><div class="pjw-chips" role="group" aria-label="'+esc(T(tit))+'">'
    +pool.map(s=>'<label class="pjw-chip"'+(s.en?' title="'+esc(s.en)+'"':'')+'><input type="checkbox" data-pjw="'+k+'" value="'+esc(s.n)+'"'+(sel.includes(s.n)?' checked':'')+(!sel.includes(s.n)&&sel.length>=n?' disabled':'')+'> '+esc(s.n)+'</label>').join('')+'</div>':'';
  const p1=pjwCjPool(w,1);
  const fijos=pjwCjClase(w);
  return cab+(fijos.length?'<p class="hint">'+esc(T('Tu clase te da siempre preparado'))+': <b>'+esc(fijos.join(', '))+'</b>. '+esc(T('No cuenta entre los que eliges.'))+'</p>':'')+'<p class="hint">'+esc(T('Solo se ofrecen trucos y conjuros de nivel 1 de la lista de')+' '+T(CLSN[w.cls])+': '+T('es lo que puedes lanzar ahora. Los de nivel superior llegan al subir de nivel.')+(pjwOrdenTruco(w)?' '+T('Incluye el truco adicional de tu orden.'):'')+(Ficha.prepFormula({car:{int:10,sab:10,car:10}},pjwClase(w.cls),1)!==null?' '+T('A nivel 1 preparas tantos como tu modificador de lanzamiento: si al repartir las características no llega para todos, el resto queda en la hoja sin preparar.'):''))+'</p>'
    +grupo('tr','Trucos',pjwCjPool(w,0),w.tr,c.tr)
    +(c.libro?grupo('cp','Libro de conjuros (nivel 1)',p1,w.cp,c.libro)+grupo('pp','Conjuros preparados de tu libro',p1.filter(s=>w.cp.includes(s.n)),w.pp,c.pr):grupo('cp','Conjuros preparados de nivel 1',p1,w.cp,c.pr))+'</section>';
}
const pjwElegidas=w=>['c','e'].flatMap(amb=>pjwDefs(w,amb).map(d=>({amb,d,op:d.ops.find(o=>o.v===w.el[amb+':'+d.id])})).filter(x=>x.op));
function pjwRasgosHTML(w,amb){
  const L=pjwDefs(w,amb);if(!L.length)return '';
  return '<section class="pjw-ras"><h4>'+esc(T('Rasgos con elecciones'))+'</h4>'+L.map(d=>{
    const k=amb+':'+d.id,sel=w.el[k],libres=d.ops.some(o=>!o.ya);
    return '<details class="pjw-rg'+(sel||!libres?'':' pend')+'" open><summary><b>'+esc(T(d.n))+'</b> <span class="pjw-est" role="status">'+(sel?'✓ '+esc(d.ops.find(o=>o.v===sel).n):libres?'! '+esc(T('1 elección pendiente')):esc(T('Nada que elegir: ya lo tienes todo')))+'</span></summary>'
      +'<p class="hint">'+esc(T(d.txt))+'</p><div class="pjw-ops" role="radiogroup" aria-label="'+esc(T(d.n))+'">'
      +d.ops.map(o=>'<label class="pjw-opc'+(sel===o.v?' on':'')+(o.ya?' ya':'')+'"><input type="radio" name="el-'+k+'" data-pjw="el" data-k="'+k+'" value="'+o.v+'"'+(sel===o.v?' checked':'')+(o.ya?' disabled':'')+'> <b>'+esc(T(o.n))+(o.s?' <span class="pcsub">('+esc(o.s)+')</span>':'')+'</b>'+(o.ya?'<small class="pcsub">'+esc(T('Elegida antes'))+': '+esc(o.ya)+'</small>':'')+(o.d?'<small>'+esc(T(o.d))+'</small>':'')+espChips(o,0)+'</label>').join('')+'</div></details>';}).join('')+'</section>';
}
const PJW_ABN={fue:'Fuerza',des:'Destreza',con:'Constitución',int:'Inteligencia',sab:'Sabiduría',car:'Carisma'};
const PJW_ALIN=['','Legal bueno','Neutral bueno','Caótico bueno','Legal neutral','Neutral','Caótico neutral','Legal malvado','Neutral malvado','Caótico malvado','Sin alineamiento'];
let PJW=null;
function pjwNuevo(){return {paso:0,act:'',ab:'',scr:false,eqc:'',eqt:'',arm:[],cls:'',cm:null,hc:[],ht:[],sk:[],tr:[],cp:[],pp:[],mi:{},pk:{},esp:'',tf:'',tfm:'21',tfa:['',''],met:'std',pool:PJW_STD.slice(),idi:[],el:{},asig:{},compra:{fue:8,des:8,con:8,int:8,sab:8,car:8},nombre:'',alin:'',lugar:'',personalidad:'',ideales:'',vinculos:'',defectos:'',historia:'',donde:'libre',para:''};}
const pjwComp=(lista,n)=>compList(lista).find(x=>fold(x.n)===fold(n))||null;   // lo de tus módulos activos
const pjwClase=k=>pjwComp('clases',CLSN[k]);
const pjwAbKey=s=>{const f=fold(s);return Ficha.AB.find(a=>fold(({fue:'Fuerza',des:'Destreza',con:'Constitución',int:'Inteligencia',sab:'Sabiduría',car:'Carisma'})[a])===f)||'';};
const pjwHabKey=s=>{const f=fold(s).replace(/^(conocimiento )?arcanos?$/,'conocimiento arcano');return Object.keys(Ficha.HAB_NOM).find(k=>fold(Ficha.HAB_NOM[k])===f)||'';};
/* competencias en habilidades que da la clase: cuántas y entre cuáles (el compendio parte el texto de Bardo y Druida en dos filas) */
/* Reserva con lo que dice el Manual del Jugador 2024 por clase: si el compendio cargado trae esa fila partida, en cifras o con otro formato y no se entiende, la clase no se queda sin elegir sus habilidades. */
const PJW_HAB_PHB={artifice:[2,'arcanos historia investigacion juego medicina naturaleza percepcion'],barbaro:[2,'atletismo intimidacion naturaleza percepcion supervivencia animales'],bardo:[3,''],brujo:[2,'arcanos engano historia intimidacion investigacion naturaleza religion'],clerigo:[2,'historia medicina perspicacia persuasion religion'],
  druida:[2,'arcanos medicina naturaleza percepcion perspicacia religion supervivencia animales'],explorador:[3,'atletismo investigacion naturaleza percepcion perspicacia sigilo supervivencia animales'],
  guerrero:[2,'acrobacias atletismo historia intimidacion percepcion perspicacia persuasion supervivencia animales'],hechicero:[2,'arcanos engano intimidacion perspicacia persuasion religion'],mago:[2,'arcanos historia investigacion medicina naturaleza perspicacia religion'],
  monje:[2,'acrobacias atletismo historia perspicacia religion sigilo'],paladin:[2,'atletismo intimidacion medicina perspicacia persuasion religion'],picaro:[4,'acrobacias atletismo engano intimidacion investigacion juego percepcion perspicacia persuasion sigilo']};
function pjwHabClase(k){
  const r=pjwHabClaseTxt(k);if(r.n&&r.op.length)return r;
  const b=PJW_HAB_PHB[k];if(!b)return r;
  return {n:b[0],op:b[1]?b[1].split(' '):Object.keys(Ficha.HAB_NOM)};
}
function pjwHabClaseTxt(k){
  const c=pjwClase(k);if(!c||!c.info)return {n:0,op:[]};
  const e=Object.entries(c.info),i=e.findIndex(([a])=>/habilidades|^Competencias( en)?$/.test(a));if(i<0)return {n:0,op:[]};
  let s='';for(let j=i;j<e.length&&!/^Competencias con/.test(e[j][0]);j++)s+=' '+e[j][1];
  const m=/(?:elige|escoge)\s+(\w+)/i.exec(s),n=PJW_NUM[fold(m?m[1]:'')]||(m&&+m[1])||0;
  if(/cualesquiera/i.test(s))return {n,op:Object.keys(Ficha.HAB_NOM)};
  const op=s.replace(/^[^:]*:/,'').split(/,| o /).map(x=>pjwHabKey(x.trim().replace(/\.$/,''))).filter(Boolean);
  return {n,op:[...new Set(op)]};
}
const pjwOpcTf=tf=>String(tf&&tf.car||'').split(/,| o | [ye] /).map(pjwAbKey).filter(Boolean);
function pjwBono(w){
  const o={},tf=pjwComp('trasfondos',w.tf);if(!tf)return o;
  if(w.tfm==='111'){for(const a of pjwOpcTf(tf))o[a]=1;}else{if(w.tfa[0])o[w.tfa[0]]=2;if(w.tfa[1])o[w.tfa[1]]=(o[w.tfa[1]]||0)+1;}
  return o;
}
function pjwBase(w){
  if(w.met==='compra')return {...w.compra};
  if(w.met==='tabla'){const v=PJW_TABLA[w.cls]||PJW_STD;const b={};Ficha.AB.forEach((a,i)=>{b[a]=v[i];});return b;}
  const b={};for(const a of Ficha.AB){const i=w.asig[a];b[a]=i!==undefined&&i>=0?w.pool[i]:0;}return b;
}
const pjwGastado=w=>Ficha.AB.reduce((s,a)=>s+PJW_COSTE[w.compra[a]],0);
/* +2 de la especie (Linaje personalizado): la ficha lo suma con lo demás de la especie (Ficha.sincEspecie) */
const pjwBonoEsp=w=>{const d=espEls(w,pjwComp('especies',w.esp)).find(x=>x.ef==='car'),a=d&&w.el['e:'+d.id];return Ficha.AB.includes(a)?{[a]:2}:{};};
function pjwFinal(w,sinEsp){const b=pjwBase(w),n=pjwBono(w),e=sinEsp?{}:pjwBonoEsp(w),o={};for(const a of Ficha.AB)o[a]=Math.min(20,Math.min(20,(b[a]||0)+(n[a]||0))+(e[a]||0));return o;}
function pjwValido(w,p){
  if(p===0){const h=pjwHabClase(w.cls);return !!w.cls&&(!h.n||w.sk.length===h.n)&&!pjwPend(w,'c').length&&pjwCjOk(w)&&pjwHerrOk(w,'hc')&&pjwEqOk(w,'c');}
  if(p===1){const tf=pjwComp('trasfondos',w.tf);if(!w.esp||!tf||pjwHabRep(w).length||!pjwIdiOk(w)||pjwPend(w,'e').length||!pjwMiOk(w)||!pjwHerrOk(w,'ht')||!pjwEqOk(w,'t')||!pjwPkOk(w))return false;return w.tfm==='111'||!!(w.tfa[0]&&w.tfa[1]&&w.tfa[0]!==w.tfa[1]);}
  if(p===2){if(w.met==='tabla')return !!PJW_TABLA[w.cls];if(w.met==='compra')return pjwGastado(w)<=PJW_PUNTOS;const u=Ficha.AB.map(a=>w.asig[a]);return u.every(i=>i!==undefined&&i>=0)&&new Set(u).size===6;}
  return true;
}
const pjwTarj=(act,val,sel,tit,sub)=>'<button type="button" class="pjw-op'+(sel?' on':'')+'" data-act="pjw" data-w="'+act+'" data-v="'+esc(val)+'" aria-pressed="'+!!sel+'"><b>'+esc(tit)+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</button>';
const pjwPlano=h=>String(h||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
/* Competencias con armas y armaduras: salen de la clase al elegirla y son fijas (casillas deshabilitadas); solo un rasgo o una dote las ampliaría. */
const PJ_ARMAS=['Sencillas','Marciales'],PJ_ARMR=['Ligeras','Medias','Pesadas','Escudos'];
function pjCompDeClase(cls){
  const d=pjDatosClase(),i=(d&&d[cls]&&d[cls].info)||{},a=fold(i['Competencias con armas']||''),r=fold(i['Entrenamiento con armaduras']||'');
  const solo=[['ligera','ligeras'],['sutil','sutiles']].filter(([x])=>/marciales que/.test(a)&&a.includes(x)).map(x=>x[1]).join(' o ');   // monje y pícaro: solo algunas marciales
  return {armas:PJ_ARMAS.filter(x=>a.includes(fold(x))||x==='Sencillas'&&/amas sencillas/.test(a)).map(x=>x==='Marciales'&&solo?x+' ('+solo+')':x),armaduras:PJ_ARMR.filter(x=>r.includes(fold(x)))};
}
function pjwCm(w){
  if(!Array.isArray(w.cm)){const c=pjCompDeClase(w.cls);w.cm=c.armas.map(x=>'a:'+x).concat(c.armaduras.map(x=>'r:'+x));}
  const o=w.el['c:orden'],ex=w.cls==='druida'&&o==='guardian'?['a:Marciales','r:Medias']:w.cls==='clerigo'&&o==='protector'?['a:Marciales','r:Pesadas']:[];   // lo que da la orden: Guardián o Protector
  return [...new Set(w.cm.concat(ex))];
}
function pjwCmHTML(w){
  const l=pjwCm(w),g=(t,pre,L0)=>{const L=L0.concat(l.filter(x=>x.startsWith(pre+':')&&!L0.includes(x.slice(2))).map(x=>x.slice(2)));return '<div class="pjw-chips"><b style="min-width:90px">'+esc(T(t))+'</b>'+L.map(x=>'<label class="pjw-chip"><input type="checkbox" data-pjw="cm" value="'+pre+':'+x+'"'+(l.includes(pre+':'+x)?' checked':'')+' disabled> '+esc(T(x))+'</label>').join('')+'</div>';};
  return '<h4>'+esc(T('Competencias con armas y armaduras'))+'</h4><p class="hint">'+esc(T('Vienen de la clase y de tus rasgos (como la orden del clérigo o del druida) y no se pueden cambiar.'))+'</p>'+g('Armas','a',PJ_ARMAS)+g('Armaduras','r',PJ_ARMR);
}
/* Herramientas e instrumentos: la clase y el trasfondo dan competencias fijas («útiles de herborista») o piden elegir de una lista («elige tres instrumentos musicales»,
   «elige un tipo de juego»). Las fijas se muestran como las de armas y armaduras; las elecciones enseñan la lista y el cupo, y bloquean «Siguiente» hasta completarlas.
   hc = lo elegido por la clase, ht = lo elegido por el trasfondo (no se repite una misma entre las dos). */
const PJW_HERR_CAT={
  instrumento:{n:'instrumento musical',pl:'instrumentos musicales',pool:['Chirimía','Cuerno','Dulcémele','Flauta','Flauta de pan','Gaita','Laúd','Lira','Tambor','Viola']},
  juego:{n:'juego',pl:'juegos',pool:['Ajedrez dragón','Apuesta de los tres dragones','Dados','Naipes']},
  artesano:{n:'herramientas de artesano',pl:'herramientas de artesano',pool:['Herramientas de albañil','Herramientas de alfarero','Herramientas de carpintero','Herramientas de cartógrafo','Herramientas de curtidor','Herramientas de ebanista','Herramientas de herrero','Herramientas de joyero','Herramientas de manitas','Herramientas de soplador de vidrio','Herramientas de tejedor','Herramientas de zapatero','Suministros de alquimista','Suministros de calígrafo','Suministros de cervecero','Suministros de pintor','Útiles de cocinero']}};
PJW_HERR_CAT.fabricante={n:'herramientas de artesano',pl:'herramientas de artesano',pool:['albañil','alfarero','carpintero','curtidor','ebanista','herrero','manitas','tejedor'].map(x=>'Herramientas de '+x)};   // la dote Fabricante: solo las de la tabla «Fabricación rápida»
PJW_HERR_CAT.artins={n:'herramientas de artesano o instrumento musical',pl:'herramientas de artesano o instrumento musical',pool:PJW_HERR_CAT.artesano.pool.concat(PJW_HERR_CAT.instrumento.pool)};   // el monje
function pjwHerrDe(txt,de,k){
  const t=String(txt||'').trim();if(!t)return {fijas:[],elec:null};
  const m=/elige\s+(una?|dos|tres|cuatro)\s+(?:tipos?\s+de\s+)?(instrumentos?\s+musical(?:es)?|juegos?|herramientas\s+de\s+artesano(?:\s+o\s+instrumento\s+musical)?)/.exec(fold(t));
  if(m)return {fijas:m.index?pjwHerrDe(t.slice(0,m.index).replace(/[\s,;]+(?:y\s*)?$/,''),de,k).fijas:[],elec:{k,n:PJW_NUM[m[1]]||1,cat:/artesano o/.test(m[2].replace(/\s+/g,' '))?'artins':/instrumento/.test(m[2])?'instrumento':/juego/.test(m[2])?'juego':'artesano',de}};
  return {fijas:t.replace(/\s*\((?:consulta|ver)[^)]*\)/i,'').split(/,| [ye] /).map(x=>x.trim()).filter(Boolean).map(x=>({n:x.charAt(0).toUpperCase()+x.slice(1),de,k})),elec:null};
}
function pjwHerr(w){
  const d=pjDatosClase(),i=(w.cls&&d&&d[w.cls]&&d[w.cls].info)||{},tf=pjwComp('trasfondos',w.tf);
  const c=pjwHerrDe(i['Competencias con herramientas'],T('clase')+' '+(CLSN[w.cls]||''),'hc'),t=pjwHerrDe(tf&&tf.herr,T('trasfondo')+' '+w.tf,'ht');
  const elec=[c.elec,t.elec].filter(Boolean).map(e=>{const otra=w[e.k==='hc'?'ht':'hc']||[];return {...e,sel:w[e.k]||[],pool:PJW_HERR_CAT[e.cat].pool.filter(x=>(!otra.includes(x)||(w[e.k]||[]).includes(x))&&!(e.k==='hc'?c:t).fijas.some(q=>fold(q.n)===fold(x)))};});
  return {fijas:c.fijas.map(x=>({...x,k:'hc'})).concat(t.fijas.map(x=>({...x,k:'ht'}))),elec};
}
const pjwHerrOk=(w,k)=>{const e=pjwHerr(w).elec.find(x=>x.k===k);return !e||(e.sel.length===e.n&&e.sel.every(x=>e.pool.includes(x)));};
function pjwHerrFinal(w){const H=pjwHerr(w),v=new Set(),o=[];for(const x of H.fijas.map(f=>f.n).concat(...H.elec.map(e=>e.sel)))if(!v.has(fold(x))){v.add(fold(x));o.push(x);}return o;}
function pjwHerrHTML(w,k){
  const H=pjwHerr(w),f=H.fijas.filter(x=>x.k===k),e=H.elec.find(x=>x.k===k);if(!f.length&&!e)return '';
  let s='<h4>'+esc(T(k==='hc'?'Competencias con herramientas':'Herramienta del trasfondo'))+'</h4>';
  if(f.length)s+='<div class="pjw-chips">'+f.map(x=>'<label class="pjw-chip fijo"><input type="checkbox" checked disabled> '+esc(x.n)+'</label>').join('')+'</div>';
  if(e){const C=PJW_HERR_CAT[e.cat],lleno=e.sel.length>=e.n;
    s+='<p class="hint" role="status">'+esc(T('Elige')+' '+e.n+' '+T(e.n===1?'tipo de '+C.n:C.pl)+' · '+e.sel.length+' / '+e.n)+'</p>'
      +'<div class="pjw-chips" role="group" aria-label="'+esc(T(C.pl))+'">'+e.pool.map(x=>{const on=e.sel.includes(x);return '<label class="pjw-chip"><input type="checkbox" data-pjw="'+k+'" value="'+esc(x)+'"'+(on?' checked':'')+(!on&&lleno?' disabled':'')+'> '+esc(x)+'</label>';}).join('')+'</div>';}
  return s;
}
/* Elecciones de nivel 1 que no tienen bloque propio: lo que piden las dotes de origen (Habilidoso, Fabricante, Músico…) y la clase (estilo de combate, pericia, invocación…).
   Son las mismas peticiones que las de subir de nivel, sobre la ficha tal como va quedando: w.pk = {fuente:{idDeLaPetición:[elegidos]}}; fuente: 'tf' (dote del trasfondo), 've' (dote de Versátil) o 'c' (clase).
   → {L:[{k,de,p,cand,sel}], ok, f: la ficha con todo lo ya completo} */
let pjwPkMemo={k:'',r:null};
function pjwPk(w){
  if(!w.cls||!w.esp||!pjwComp('trasfondos',w.tf))return {L:[],ok:false,f:null};
  const clave=JSON.stringify([{...w,paso:0,act:'',ab:'',scr:false,historia:''},SPELL_LIST.length,!!pjDatosClase(),compList('dotes').length]);
  if(pjwPkMemo.k===clave)return pjwPkMemo.r;
  const L=[],dd=pjDatosClase()||{},cat=compList('dotes');let f=pjwFichaBase(w),ok=true;
  const paso=(k,de,mk)=>{
    const g=(w.pk||{})[k]||{},pick={},ctx={c:w.cls,pick},hechas=new Set();let nd=mk(pick);
    for(let v=0;v<3;v++){   // lo marcado puede pedir más (los trucos de un estilo, el libro de las sombras)
      for(const p of nd.pide)if(!hechas.has(p.id)){hechas.add(p.id);const cand=pjLvCand(f,p,ctx),en=new Set(cand.map(c=>c.v));p.n=Math.min(p.n,cand.length);pick[p.id]=(g[p.id]||[]).filter(x=>en.has(x)).slice(0,p.n);if(p.n)L.push({k,de,p,cand,sel:pick[p.id]});}
      nd=mk(pick);Ficha.pideOpciones(nd,pick);
    }
    for(const p of nd.pide)p.n=Math.min(p.n,(L.find(x=>x.k===k&&x.p.id===p.id)||{p:{n:0}}).p.n);
    nd.pide=nd.pide.filter(p=>p.n);if(!nd.pide.length&&!nd.da.length)return;
    const sel={pick,lv:{},txt:{}};for(const n of Object.values(pick).flat()){const q=SPELLS[String(n).toLowerCase()];if(q)sel.lv[n]=q.lv;}
    if(k==='c')for(const r of compList('rasgos',true))if(r&&r.tipo==='Opción de clase')sel.txt[r.base||r.n]=r.d||'';
    const r=Ficha.elegir(f,nd,sel,dd);if(r.ok)f=r.f;else ok=false;
  };
  const tf=pjwComp('trasfondos',w.tf);
  for(const [k,n,de] of [['tf',tf.dote,T('trasfondo')+' '+tf.n],['ve',(pjwDoteEsp(w)||{}).n,T('especie')+' '+w.esp]]){
    const x=n&&!fold(n).startsWith('iniciado en la magia')&&cat.find(d=>fold(d.n)===fold(n));   // Iniciado en la magia tiene su propio apartado
    if(x)paso(k,x.n+' · '+de,p=>Ficha.doteDa(f,x,1,p));}
  paso('c',T('clase')+' '+T(CLSN[w.cls]),()=>({pide:Ficha.claseFalta(f,dd).filter(p=>p.t!=='opcion'&&p.t!=='grupo').map(p=>({...p})),da:[]}));   // la orden del clérigo y del druida ya está en los rasgos con elección
  const r={L,ok,f};pjwPkMemo={k:clave,r};return r;
}
const pjwPkOk=w=>pjwPk(w).ok,pjwPkNom=(x,v)=>(x.cand.find(c=>c.v===v)||{n:v}).n;
function pjwPkHTML(P){
  return P.L.map(({k,de,p,cand,sel})=>'<h4>'+esc(T(p.tit||PJLV_TIT[p.t]||'Elección'))+' <small class="pcsub">('+esc(de)+')</small></h4><p class="hint" role="status">'+esc(T('Elige')+' '+p.n+' · '+sel.length+' / '+p.n)+'</p><div class="pjw-chips" role="group" aria-label="'+esc(T(p.tit||PJLV_TIT[p.t]||'Elección'))+'">'
    +cand.map(c=>'<label class="pjw-chip"><input type="checkbox" data-pjw="pk" data-f="'+k+'" data-k="'+esc(p.id)+'" value="'+esc(c.v)+'"'+(sel.includes(c.v)?' checked':'')+(!sel.includes(c.v)&&sel.length>=p.n?' disabled':'')+'> '+esc(c.n)+(c.x?' <small class="pcsub">'+esc(c.x)+'</small>':'')+'</label>').join('')+'</div>').join('');
}
/* Flujo guiado: cada bloque se pliega al completarse y se abre el siguiente; solo se ven los bloques hasta el primero pendiente (que va siempre abierto).
   Los hechos se reabren pulsando su cabecera (w.ab). Al cambiar el bloque activo se marca w.scr para llevar la vista hasta él tras pintar. */
function pjwBloques(w,L){
  const i0=L.findIndex(b=>!b.hecho),act=i0<0?'':L[i0].id,vis=i0<0?L:L.slice(0,i0+1);
  if(act!==w.act){if(w.act)w.scr=true;w.ab='';w.act=act;}
  return '<div class="pjw-fl">'+vis.map((b,i)=>{
    const ab=b.id===act||b.id===w.ab;
    return '<section class="pjw-bl'+(b.hecho?' hecho':'')+(b.id===act?' act':'')+(ab?' abierto':'')+'" data-bl="'+b.id+'"><button type="button" class="pjw-bl-cab" data-act="pjw" data-w="bl" data-v="'+b.id+'" aria-expanded="'+ab+'"><span class="pjw-bl-n" aria-hidden="true">'+(b.hecho?'✓':i+1)+'</span><b>'+esc(T(b.t))+'</b>'+(b.res?'<span class="pjw-bl-res">'+esc(b.res)+'</span>':'')+'</button>'+(ab?'<div class="pjw-bl-cu">'+b.html+'</div>':'')+'</section>';}).join('')+'</div>';
}
const pjwHerrRes=(w,k)=>{const H=pjwHerr(w);return H.fijas.filter(x=>x.k===k).map(x=>x.n).concat(...H.elec.filter(e=>e.k===k).map(e=>e.sel)).join(', ');};
/* Equipo inicial: la clase y el trasfondo dan a elegir entre opciones «(A) objetos y N po, o (B) N po» (el guerrero tiene tres). La elegida pasa al inventario y el oro a la bolsa.
   Los objetos «el mismo que arriba» o «de tu elección» se resuelven con la herramienta que se haya elegido en su apartado. k: 'c' clase, 't' trasfondo. */
const pjwCap=s=>s.charAt(0).toUpperCase()+s.slice(1);
function pjwEqOpc(txt){
  const t=String(txt||'');if(!/\([A-Ca-c]\)/.test(t))return [];
  const p=t.split(/\(([A-Ca-c])\)/),o=[];
  for(let i=1;i+1<p.length;i+=2){
    const cuerpo=p[i+1].replace(/(?:[\s,;]+o)?[\s,;.]*$/,'').trim(),items=[];let po=0;
    for(const x of cuerpo.split(/,\s*|\s+y\s+(?=\d+\s*po\b)/).map(x=>x.trim()).filter(Boolean)){const m=/^(\d+)\s*po$/i.exec(x);if(m)po+=+m[1];else items.push(x);}
    o.push({k:p[i].toUpperCase(),items,po});
  }
  return o;
}
const pjwEqClave=k=>k==='c'?'eqc':'eqt';
function pjwEqOps(w,k){
  if(k==='c'){const c=w.cls&&pjwClase(w.cls);return pjwEqOpc(c&&c.info&&c.info['Equipo inicial']);}
  const tf=pjwComp('trasfondos',w.tf);return pjwEqOpc(tf&&tf.equipo);
}
const pjwEqOk=(w,k)=>{const o=pjwEqOps(w,k),s=o.find(x=>x.k===w[pjwEqClave(k)]);return !o.length||!!s&&pjwArmasSel(w,s).every(Boolean);};
const RE_ARMAS=/^(\d+) armas sencillas a elegir$/i,pjwArmasN=o=>o?o.items.reduce((s,x)=>s+(+(RE_ARMAS.exec(x)||[])[1]||0),0):0,pjwArmasSel=(w,o)=>Array.from({length:pjwArmasN(o)},(_,i)=>(w.arm||[])[i]||'');
function pjwEqLista(w,o,k){
  const sel=((k==='c'?w.hc:w.ht)||[]).slice(0,1),out=[];
  for(const x of o.items){
    if(RE_ARMAS.test(x)){for(const n of pjwArmasSel(w,o))if(n)out.push({n,q:1});continue;}   // «2 armas sencillas a elegir»
    if(/mism[oa]s? que arriba|de tu elecci[oó]n|que has elegido/i.test(x)){
      if(sel.length)out.push({n:sel[0],q:1});else out.push({n:pjwCap(x.replace(/\s*\([^)]*\)/,'')),q:1});continue;}
    const m=/^(\d+)\s+(.+)$/.exec(x);
    const n=pjwCap(m?m[2]:x),o1=pjEq(n);out.push({n:o1?o1.n:n,q:m?+m[1]:1});   // con el nombre del compendio: «2 dagas» son 2 × Daga
  }
  return out;
}
function pjwEqSel(w,k){const o=pjwEqOps(w,k).find(x=>x.k===w[pjwEqClave(k)]);return o?{k:o.k,items:pjwEqLista(w,o,k),po:o.po}:null;}
const pjwEqTxt=(s)=>{const t=s.items.map(i=>(i.q>1?i.q+'× ':'')+i.n).join(', ');return t+(s.po?(t?' + ':'')+s.po+' po':'');};
const pjwEqRes=(w,k)=>{const s=pjwEqSel(w,k);return s?T('Opción')+' '+s.k+(s.items.length?'':' · '+s.po+' po'):'';};
/* las armas sencillas que se pueden elegir en el equipo inicial */
const pjwArmasL=()=>[...new Set(compList('objetos').filter(x=>x.arma&&x.arma.cat==='sencilla'&&!x.r&&!x.arma.nat).map(x=>x.n))].sort((a,b)=>a.localeCompare(b,'es'));
function pjwEqHTML(w,k){
  const O=pjwEqOps(w,k),sel=w[pjwEqClave(k)];
  return '<p class="hint">'+esc(T('Elige una de las opciones. Lo elegido se añade al inventario, y el oro a la bolsa, al crear el personaje.'))+'</p><div class="pjw-grid pjw-eqg" role="group" aria-label="'+esc(T('Equipo inicial'))+'">'
    +O.map(o=>pjwTarj(pjwEqClave(k),o.k,sel===o.k,T('Opción')+' '+o.k+(o.items.length?'':' · '+T('solo oro')),o.items.length?pjwEqTxt({items:pjwEqLista(w,o,k),po:o.po}):o.po+' po '+T('para comprar tu equipo'))).join('')+'</div>'
    +(()=>{const s=O.find(o=>o.k===sel),A=s?pjwArmasSel(w,s):[];if(!A.length)return '';   // las armas que se eligen
      const L=pjwArmasL();
      return '<div class="pjrow">'+A.map((v,i)=>'<label class="pjw-c">'+esc(T('Arma sencilla'))+' '+(i+1)+' <select data-pjw="arm" data-i="'+i+'"><option value="">'+esc(T('Elegir…'))+'</option>'+L.map(n=>'<option'+(n===v?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>').join('')+'</div>';})();
}
/* todo lo elegido (clase y trasfondo): objetos con su origen y el oro total */
function pjwEqFinal(w){
  const items=[],de={c:T('clase')+' '+(CLSN[w.cls]||''),t:T('trasfondo')+' '+w.tf};let po=0;
  for(const k of ['c','t']){const s=pjwEqSel(w,k);if(!s)continue;po+=s.po;for(const i of s.items)items.push({n:i.n,q:i.q,de:T('Equipo inicial')+' ('+de[k]+')'});}
  return {items,po};
}
/* De qué manual sale lo que se ofrece: la creación sigue el Manual del Jugador 2024; lo que venga de otro manual o compendio se indica con su origen (x._book, x._src y x._also vienen de compList). */
const PJW_BASE='Manual del Jugador 2024';
const pjwEsBase=x=>!x||!x._book||/manual del jugador/i.test(x._book);
const pjwFte=x=>pjwEsBase(x)?'':String(x._src||x._book||'');
function pjwFuenteNota(k){
  const c=pjwClase(k);if(!c)return '';const otras=(c._also||[]).filter(Boolean);
  return '<p class="pjw-fuente">'+(pjwEsBase(c)?esc(T('Versión del'))+' <b>'+esc(PJW_BASE)+'</b>':esc(T('Versión de otro manual'))+': <b>'+esc(c._book||c._src)+'</b>')+(otras.length?'. '+esc(T('También la incluyen'))+': '+esc(otras.join(', '))+'.':'.')+'</p>';
}
/* Texto corto de cada clase en su tarjeta: dado de golpe y característica principal, para decidir sin salir del paso. */
function pjwClsSub(k){
  const c=pjwClase(k),i=(c&&c.info)||{},dg=String(i['Dado de puntos de golpe']||'').replace(/ (por nivel|per ).*/i,'').trim(),pr=String(i['Característica principal']||'').trim();
  return [dg&&(T('Dado de golpe')+' '+dg),pr].filter(Boolean).join(' · ');
}
/* Lo que falta para poder pasar al siguiente paso, dicho en claro (el botón «Siguiente» sigue mandando en pjwValido). */
function pjwFalta(w,p){
  const f=[];
  if(p===0){
    if(!w.cls)return [T('Elige una clase')];
    const h=pjwHabClase(w.cls);
    if(h.n&&w.sk.length!==h.n)f.push(T('Habilidades de clase')+' ('+w.sk.length+'/'+h.n+')');
    if(pjwPend(w,'c').length)f.push(T('Rasgos con elecciones'));
    if(!pjwCjOk(w))f.push(T('Conjuros de nivel 1'));
    if(!pjwHerrOk(w,'hc'))f.push(T('Competencias con herramientas'));
    if(!pjwEqOk(w,'c'))f.push(T('Equipo inicial'));
  }else if(p===1){
    if(!w.esp)f.push(T('Especie'));
    if(!w.tf)f.push(T('Trasfondo'));
    if(pjwPend(w,'e').length)f.push(T('Rasgos con elecciones'));
    if(pjwHabRep(w).length)f.push(T('Habilidades repetidas'));
    if(w.tf&&w.tfm!=='111'&&!(w.tfa[0]&&w.tfa[1]&&w.tfa[0]!==w.tfa[1]))f.push(T('Puntos de característica del trasfondo'));
    if(w.tf&&!pjwHerrOk(w,'ht'))f.push(T('Herramienta del trasfondo'));
    if(!pjwIdiOk(w))f.push(T('Idiomas')+' ('+w.idi.length+'/'+pjwIdiomas(w).n+')');
    if(!pjwMiOk(w))f.push(T('Conjuros de tu origen'));
    if(w.tf&&!pjwEqOk(w,'t'))f.push(T('Equipo del trasfondo'));
    if(!pjwPkOk(w))f.push(T('Elecciones de nivel 1'));
  }else if(p===2){
    if(w.met==='compra'){if(pjwGastado(w)>PJW_PUNTOS)f.push(T('Te pasas de puntos'));}
    else if(w.met!=='tabla'&&!(Ficha.AB.every(a=>w.asig[a]>=0)&&new Set(Ficha.AB.map(a=>w.asig[a])).size===6))f.push(T('Asigna un valor a cada característica'));
  }
  return f;
}
function pjwPaso(w){
  if(w.paso===0){
    const h=pjwHabClase(w.cls),L=[];
    L.push({id:'cls',t:'Clase',hecho:!!w.cls,res:w.cls?T(CLSN[w.cls])+(pjwFte(pjwClase(w.cls))?' · '+pjwFte(pjwClase(w.cls)):''):'',html:'<div class="pjw-grid">'
      +pjClasesElegibles().map(k=>'<button type="button" class="pjw-op pjw-cls'+(w.cls===k?' on':'')+'" style="--pj:'+CLSC[k]+'" data-act="pjw" data-w="cls" data-v="'+esc(k)+'" aria-pressed="'+(w.cls===k)+'"><svg class="ic" aria-hidden="true"><use href="#i-cls-'+k+'"/></svg><b>'+esc(T(CLSN[k]))+'</b>'+(pjwClsSub(k)?'<small>'+esc(pjwClsSub(k))+'</small>':'')+'<em class="pjw-fte'+(pjwEsBase(pjwClase(k))?'':' otro')+'">'+esc((pjwClase(k)&&pjwClase(k)._book)||PJW_BASE)+'</em>'+'</button>').join('')+'</div>'+(w.cls?pjwFuenteNota(w.cls):'')});
    if(w.cls){
      L.push({id:'cm',t:'Competencias con armas y armaduras',hecho:true,res:pjwCm(w).map(x=>T(x.slice(2))).join(', '),html:pjwCmHTML(w)});
      if(h.n)L.push({id:'sk',t:'Habilidades de clase',hecho:w.sk.length===h.n,res:w.sk.map(k=>T(Ficha.HAB_NOM[k])).join(', '),html:'<p class="hint" role="status">'+esc(T('Elige')+' '+h.n+' · '+w.sk.length+' / '+h.n)+'</p><div class="pjw-chips">'
        +h.op.map(k=>'<label class="pjw-chip"><input type="checkbox" data-pjw="sk" value="'+k+'"'+(w.sk.includes(k)?' checked':'')+(!w.sk.includes(k)&&w.sk.length>=h.n?' disabled':'')+'> '+esc(T(Ficha.HAB_NOM[k]))+'</label>').join('')+'</div>'});
      if(pjwDefs(w,'c').length)L.push({id:'ras',t:'Rasgos de clase con elección',hecho:!pjwPend(w,'c').length,res:pjwElegidas(w).filter(x=>x.amb==='c').map(x=>x.op.n).join(' · '),html:pjwRasgosHTML(w,'c')});
      {const hh=pjwHerrHTML(w,'hc');if(hh)L.push({id:'hc',t:'Competencias con herramientas',hecho:pjwHerrOk(w,'hc'),res:pjwHerrRes(w,'hc'),html:hh});}
      if(pjwCjCupo(w))L.push({id:'cj',t:'Conjuros',hecho:pjwCjOk(w),res:w.tr.length||w.cp.length?w.tr.length+' '+T('trucos')+' · '+w.cp.length+' '+T('conjuros'):'',html:pjwCjHTML(w)});
      if(pjwEqOps(w,'c').length)L.push({id:'eqc',t:'Equipo inicial',hecho:pjwEqOk(w,'c'),res:pjwEqRes(w,'c'),html:pjwEqHTML(w,'c')});
    }
    return '<p class="hint">'+esc(T('Paso 1 del Manual del Jugador: elige tu clase. Vas de arriba abajo: cada bloque se pliega al completarlo y se abre el siguiente; pulsa uno hecho para cambiarlo.'))+'</p>'+pjwBloques(w,L);
  }
  if(w.paso===1){
    const L=[],e=pjwComp('especies',w.esp),tf=pjwComp('trasfondos',w.tf),I=pjwIdiomas(w);
    L.push({id:'esp',t:'Especie',hecho:!!w.esp,res:e?e.n+' · '+String(e.vel||''):'',html:'<p class="hint">'+esc(T('Sus rasgos (visión, resistencias, conjuros…) se anotan en la hoja al terminar.'))+'</p><div class="pjw-grid">'
      +compList('especies').map(x=>pjwTarj('esp',x.n,w.esp===x.n,x.n,String(x.vel||'')+' · '+String(x.tam||'').split(' (')[0]+(pjwFte(x)?' · '+pjwFte(x):''))).join('')+'</div>'+(e?'<div class="pjw-det"><h4>'+esc(e.n)+'</h4>'+e.d+'</div>':'')});
    if(w.esp&&pjwDefs(w,'e').length)L.push({id:'erg',t:'Linaje y rasgos de la especie',hecho:!pjwPend(w,'e').length,res:pjwElegidas(w).filter(x=>x.amb==='e').map(x=>x.op.n).join(' · '),html:pjwRasgosHTML(w,'e')});
    if(w.esp||w.tf)L.push({id:'tf',t:'Trasfondo',hecho:!!w.tf,res:w.tf,html:'<p class="hint">'+esc(T('El trasfondo da una dote de origen, dos competencias en habilidades, una herramienta y 3 puntos de característica que repartes tú.'))+'</p><div class="pjw-grid">'
      +compList('trasfondos').map(x=>pjwTarj('tf',x.n,w.tf===x.n,x.n,x.dote+(pjwFte(x)?' · '+pjwFte(x):''))).join('')+'</div>'
      +(tf?'<div class="pjw-det"><h4>'+esc(tf.n)+'</h4><p><b>'+esc(T('Dote'))+':</b> '+esc(tf.dote)+' · <b>'+esc(T('Habilidades'))+':</b> '+esc(tf.hab)+' · <b>'+esc(T('Herramienta'))+':</b> '+esc(tf.herr)+'</p></div>':'')});
    if(tf){
      const op=pjwOpcTf(tf);
      if(pjwHabRep(w).length)L.push({id:'skr',t:'Habilidades repetidas',hecho:false,res:'',html:pjwHabRepHTML(w)});
      L.push({id:'tfp',t:'Puntos de característica del trasfondo',hecho:w.tfm==='111'||!!(w.tfa[0]&&w.tfa[1]&&w.tfa[0]!==w.tfa[1]),res:w.tfm==='111'?'+1 '+T('a las tres'):w.tfa[0]&&w.tfa[1]?'+2 '+ABK[w.tfa[0]]+' · +1 '+ABK[w.tfa[1]]:'',html:'<p class="hint">'+esc(T('El trasfondo ofrece estas características. Reparte +2 y +1 entre ellas, o +1 a las tres.'))+'</p>'
        +'<div class="pjw-seg" role="group" aria-label="'+esc(T('Cómo repartir'))+'">'+[['21','+2 y +1'],['111','+1 a las tres']].map(([k,l])=>'<button type="button" class="btn sm'+(w.tfm===k?' primary':' ghost')+'" data-act="pjw" data-w="tfm" data-v="'+k+'" aria-pressed="'+(w.tfm===k)+'">'+esc(T(l))+'</button>').join('')+'</div>'
        +'<ul class="pjw-bono">'+op.map(a=>{
          const n=w.tfm==='111'?1:w.tfa[0]===a?2:w.tfa[1]===a?1:0;
          const bt=(g,l)=>{const i=g==='b2'?0:1,sel=w.tfa[i]===a,otra=w.tfa[1-i]===a,lleno=!!w.tfa[i]&&!sel;
            return '<button type="button" class="btn sm'+(sel?' primary':' ghost')+'" data-act="pjw" data-w="'+g+'" data-v="'+a+'" aria-pressed="'+sel+'"'+(lleno||otra?' disabled':'')+'>'+l+'</button>';};
          return '<li class="'+(n?'on':'')+'"><span class="nm">'+esc(T(PJW_ABN[a]))+'</span>'+(w.tfm==='111'?'<span class="pjw-n">+1</span>':bt('b2','+2')+bt('b1','+1'))+'</li>';}).join('')+'</ul>'
        +(w.tfm==='21'?'<p class="hint" role="status">'+(w.tfa[0]&&w.tfa[1]?'✓ '+esc(T('Reparto completo')):esc(T('Falta por repartir'))+': '+[w.tfa[0]?'':'+2',w.tfa[1]?'':'+1'].filter(Boolean).join(' y '))+'</p>':'')});
      {const hh=pjwHerrHTML(w,'ht');if(hh)L.push({id:'tfh',t:'Herramienta del trasfondo',hecho:pjwHerrOk(w,'ht'),res:pjwHerrRes(w,'ht'),html:hh});}
      L.push({id:'idi',t:'Idiomas',hecho:pjwIdiOk(w),res:I.fijos.concat(w.idi).map(T).join(', '),html:'<p class="hint">'+esc(T('Todos los personajes saben común; elige dos idiomas más de la tabla «Idiomas estándar»')+(w.cls==='picaro'?' '+T('y otro más, estándar o inusual (el pícaro).'):'.'))+'</p>'
        +'<p class="pjw-fijos">'+I.fijos.map(i=>'<span class="pjw-chip fijo">'+esc(T(i))+'</span>').join('')+(PJW_IDI_CLASE[w.cls]?' <small class="pcsub">'+esc(T('Fijos'))+': '+esc(T('común y el idioma de tu clase'))+'</small>':'')+'</p>'
        +'<div class="pjw-chips" role="group" aria-label="'+esc(T('Idiomas'))+'">'+I.pool.map(i=>{const on=w.idi.includes(i);return '<label class="pjw-chip"><input type="checkbox" data-pjw="idi" value="'+esc(i)+'"'+(on?' checked':'')+(!on&&w.idi.length>=I.n?' disabled':'')+'> '+esc(T(i))+'</label>';}).join('')+'</div>'
        +'<p class="hint" role="status">'+w.idi.length+' / '+I.n+'</p>'});
      {const mh=pjwMiHTML(w);if(mh)L.push({id:'mi',t:'Conjuros de tu origen',hecho:pjwMiOk(w),res:pjwMiLista(w).map(q=>q.lista+': '+q.tr.concat(q.c?[q.c]:[]).join(', ')).join(' · ')||pjwCjEsp(w).map(x=>x.n).join(', '),html:mh});}
      if(pjwEqOps(w,'t').length)L.push({id:'eqt',t:'Equipo del trasfondo',hecho:pjwEqOk(w,'t'),res:pjwEqRes(w,'t'),html:pjwEqHTML(w,'t')});
      {const P=pjwPk(w);if(P.L.length)L.push({id:'pk',t:'Elecciones de nivel 1',hecho:P.ok,res:P.L.flatMap(x=>x.sel.map(v=>pjwPkNom(x,v))).join(', '),html:pjwPkHTML(P)});}
    }
    return '<p class="hint">'+esc(T('Paso 2 del Manual del Jugador: determina tu origen. Elige la especie y el trasfondo; el resto se va abriendo según lo que elijas.'))+'</p>'+pjwBloques(w,L);
  }
  if(w.paso===2){
    const fin=pjwFinal(w),b=pjwBase(w),n=pjwBono(w);
    let s='<p class="hint">'+esc(T('Paso 3: puntuaciones de característica. Asigna los valores y se suman los puntos del trasfondo (máximo 20).'))+'</p><div class="pjw-met" role="radiogroup" aria-label="'+esc(T('Cómo obtener las características'))+'">'
      +[['std','Conjunto estándar','15, 14, 13, 12, 10 y 8: tú los repartes'],['dados','Tirar 4d6','Seis tiradas, se descarta el dado más bajo'],['compra','Compra de puntos','27 puntos para subir cada característica'],['tabla','Tabla predefinida de la clase','Ya repartido para tu clase']].map(([k,l,d])=>'<label class="pjw-mo'+(w.met===k?' on':'')+'"><input type="radio" name="pjw-met" data-pjw="met" value="'+k+'"'+(w.met===k?' checked':'')+'><b>'+esc(T(l))+'</b><small>'+esc(T(d))+'</small></label>').join('')
      +'</div>'+(w.met==='dados'?'<div class="pjw-acc"><button type="button" class="btn" data-act="pjw" data-w="tirar">'+esc(T('Volver a tirar'))+'</button></div>':'');
    if(w.met==='compra')s+='<p role="status"><b>'+esc(T('Puntos gastados'))+': '+pjwGastado(w)+' / '+PJW_PUNTOS+'</b></p>';
    else if(w.met==='tabla')s+='<p class="hint">'+esc(T(pjwEsBase(pjwClase(w.cls))?'Reparto recomendado por el Manual del Jugador para':'Reparto recomendado para')+' '+T(CLSN[w.cls])+' ('+T('conjunto estándar por clase')+'): '+T('los valores más altos van a las características principales.'))+'</p><div class="pjw-acc"><button type="button" class="btn" data-act="pjw" data-w="ajustar">'+esc(T('Ajustarlo a mano'))+'</button></div>';
    else s+='<p class="hint">'+esc(T('Valores'))+': '+w.pool.slice().sort((x,y)=>y-x).join(', ')+'</p>';
    s+='<table class="pjw-car"><thead><tr><th>'+esc(T('Característica'))+'</th><th>'+esc(T('Base'))+'</th><th>'+esc(T('Trasfondo'))+'</th><th>'+esc(T('Total'))+'</th><th>'+esc(T('Mod.'))+'</th></tr></thead><tbody>'
      +Ficha.AB.map(a=>{
        const usados=new Set(Object.values(w.asig).filter(i=>i>=0));
        const celda=w.met==='tabla'?'<b>'+b[a]+'</b>':w.met==='compra'
          ?'<button type="button" class="btn sm" data-act="pjw" data-w="menos" data-v="'+a+'" aria-label="'+esc(T('Bajar')+' '+ABK[a])+'">−</button> <b>'+w.compra[a]+'</b> <button type="button" class="btn sm" data-act="pjw" data-w="mas" data-v="'+a+'" aria-label="'+esc(T('Subir')+' '+ABK[a])+'">+</button>'
          :'<select data-pjw="asig" data-a="'+a+'" aria-label="'+esc(ABK[a])+'"><option value="-1">—</option>'+w.pool.map((v,i)=>'<option value="'+i+'"'+(w.asig[a]===i?' selected':'')+(usados.has(i)&&w.asig[a]!==i?' disabled':'')+'>'+v+'</option>').join('')+'</select>';
        return '<tr><th scope="row">'+esc(ABK[a])+'</th><td>'+celda+'</td><td>'+(n[a]?'+'+n[a]:'')+'</td><td><b>'+(b[a]?fin[a]:'—')+'</b></td><td>'+(b[a]?(Math.floor((fin[a]-10)/2)>=0?'+':'')+Math.floor((fin[a]-10)/2):'')+'</td></tr>';}).join('')+'</tbody></table>';
    return s;
  }
  if(w.paso===3){
    const ta=(k,l,max,filas,ph)=>'<label class="pjw-c">'+esc(T(l))+'<textarea data-pjw="'+k+'" maxlength="'+max+'" rows="'+filas+'"'+(ph?' placeholder="'+esc(T(ph))+'"':'')+'>'+esc(w[k])+'</textarea></label>';
    const sec=(t,sub,cuerpo)=>'<section class="pjw-sec"><h4>'+esc(T(t))+'</h4>'+(sub?'<p class="hint">'+esc(T(sub))+'</p>':'')+cuerpo+'</section>';
    return '<p class="hint">'+esc(T('Pasos 4 y 5 del Manual del Jugador: alineamiento y detalles. Todo es opcional y se puede cambiar luego en la hoja.'))+'</p>'
      +sec('Quién es','Cómo se llama y de dónde viene.',
        '<div class="pjw-gr"><label class="pjw-c">'+esc(T('Nombre'))+'<input id="pjw-n" data-pjw="nombre" maxlength="80" value="'+esc(w.nombre)+'" autocomplete="off" placeholder="'+esc(T('El nombre de tu personaje'))+'"></label>'
        +'<label class="pjw-c">'+esc(T('Alineamiento'))+'<select data-pjw="alin">'+PJW_ALIN.map(x=>'<option value="'+esc(x)+'"'+(w.alin===x?' selected':'')+'>'+esc(x?T(x):T('Elegir…'))+'</option>').join('')+'</select></label>'
        +'<label class="pjw-c pjw-ancho">'+esc(T('Lugar de origen'))+'<input data-pjw="lugar" maxlength="200" value="'+esc(w.lugar)+'" autocomplete="off" placeholder="'+esc(T('Una ciudad, región o lugar donde creció'))+'"></label></div>')
      +sec('Personalidad','Unas frases cortas bastan: sirven de guía al interpretarlo.',
        '<div class="pjw-det2">'+ta('personalidad','Rasgos de personalidad',3000,3,'Cómo habla, cómo actúa')+ta('ideales','Ideales',3000,3,'Lo que cree y defiende')+ta('vinculos','Vínculos',3000,3,'Personas, lugares o promesas que le importan')+ta('defectos','Defectos',3000,3,'Lo que le mete en problemas')+'</div>')
      +sec('Historia',null,ta('historia','Su pasado',3000,6,'De dónde viene y qué le ha traído hasta aquí'))
      +sec('Dónde se guarda',(pjwCampAct()?'Queda en tus personajes; si lo unes a la campaña abierta, entra en ella sin copiarse.':'Queda en tus personajes; luego puedes unirlo a una campaña desde su hoja.')+(pjwParaOps().length?' Si se lo asignas a un jugador con cuenta, pasa a ser suyo aunque no esté en la campaña.':''),
        '<div class="pjw-gr">'+pjDondeCampos('pjw',w.donde,w.para,'pjw-c')+'</div>');
  }
  const R=pjwResumen(w);
  return '<p class="hint">'+esc(T('Así queda la hoja. Pulsa «Crear personaje» o vuelve atrás para cambiar algo.'))+'</p><h4>'+esc(w.nombre||T('Sin nombre'))+' · '+esc(T(CLSN[w.cls]))+' 1 · '+esc(w.esp)+' · '+esc(w.tf)+(w.alin?' · '+esc(T(w.alin)):'')+'</h4>'
    +'<div class="pjw-res">'+R.bloques.map(([k,v])=>'<section><h5>'+esc(T(k))+'</h5><p>'+esc(v)+'</p></section>').join('')+'</div>'
    +'<details class="pjw-orig"><summary>'+esc(T('De dónde sale cada cosa'))+'</summary><ul>'+R.origen.map(l=>'<li>'+esc(l)+'</li>').join('')+'</ul></details>';
}
/* la ficha que sale del asistente, con el desglose de dónde viene cada cosa (se guarda en el registro de la ficha) */
function pjwResumen(w,base){   // base: sin las elecciones de pjwPk, que se calculan sobre ella
  const C=Ficha.CLASES[w.cls],tf=pjwComp('trasfondos',w.tf),esp=pjwComp('especies',w.esp),b=pjwBase(w),n=pjwBono(w),ne=pjwBonoEsp(w),fin=pjwFinal(w);
  const hab={};const o=[];
  for(const k of w.sk){hab[k]=1;o.push(T('Competencia en')+' '+Ficha.HAB_NOM[k]+' ('+T('clase')+' '+CLSN[w.cls]+')');}
  for(const x of String(tf&&tf.hab||'').split(/,| [ye] /)){const k=pjwHabKey(x.trim());if(k&&!hab[k]){hab[k]=1;o.push(T('Competencia en')+' '+Ficha.HAB_NOM[k]+' ('+T('trasfondo')+' '+w.tf+')');}}
  const el=pjwElegidas(w),rasgos=[],horig={};
  for(const {amb,d,op} of el){
    const de=amb==='c'?T('clase')+' '+CLSN[w.cls]:T('especie')+' '+w.esp;
    o.push(d.n+': '+op.n+' ('+de+')');
    if(amb==='c')rasgos.push({n:d.n+': '+op.n,txt:op.d||''});   // los rasgos de especie los pone la ficha al crearse (Ficha.sincEspecie)
    const hk=amb==='c'?op.ef&&op.ef.hab:d.ef==='hab'?op.v:op.hab;
    if(hk&&!hab[hk]){hab[hk]=1;horig[hk]=T('especie');}
  }
  for(const a of Ficha.AB)o.push(ABK[a]+' '+fin[a]+' = '+b[a]+(n[a]?' + '+n[a]+' ('+T('trasfondo')+' '+w.tf+')':'')+(ne[a]?' + '+ne[a]+' ('+T('especie')+' '+w.esp+')':''));
  o.push(T('Idiomas')+': '+pjwIdiomas(w).fijos.concat(w.idi).join(', ')+' ('+T('común, clase y tu elección')+')');
  const cj=pjwCjElegidos(w),deCl=' ('+T('clase')+' '+CLSN[w.cls]+')',cesp=pjwCjEsp(w),cmi=pjwMiLista(w);
  for(const n of pjwCjClase(w))o.push(T('Conjuro')+': '+n+' ('+T('clase')+' '+CLSN[w.cls]+', '+T('siempre preparado')+')');
  for(const x of cesp)o.push(T('Conjuro')+': '+x.n+' ('+x.de+')');
  for(const q of cmi)o.push('Iniciado en la magia ('+q.lista+'): '+q.tr.concat(q.c?[q.c]:[]).join(', ')+' ('+q.de+')');
  if(cj.tr.length)o.push(T('Trucos')+': '+cj.tr.join(', ')+deCl);
  if(cj.libro&&cj.cp.length)o.push(T('Libro de conjuros')+': '+cj.cp.join(', ')+deCl);
  if(cj.prep.length)o.push(T('Conjuros preparados')+': '+cj.prep.join(', ')+deCl);
  o.push(T('Salvaciones')+': '+C.sv.map(a=>ABK[a]).join(', ')+' ('+T('clase')+' '+CLSN[w.cls]+')');
  const duro=tf&&fold(tf.dote||'')==='duro'?2:0;   // la dote Duro suma 2 PG por nivel
  o.push(T('Dado de golpe')+' d'+C.d+' · '+T('PG de nivel 1')+' '+(Math.max(1,C.d+Math.floor((fin.con-10)/2))+duro));
  if(tf&&tf.dote)o.push(T('Dote de origen')+': '+tf.dote+' ('+T('trasfondo')+' '+w.tf+')');
  {const c=pjwClase(w.cls);o.push(T('Clase')+' '+CLSN[w.cls]+': '+T('versión')+' '+(pjwEsBase(c)?PJW_BASE:String(c._book||c._src)));}
  const EQ=pjwEqFinal(w);
  for(const k of ['c','t']){const s=pjwEqSel(w,k);if(s)o.push(T('Equipo inicial')+' ('+T(k==='c'?'clase':'trasfondo')+' '+(k==='c'?CLSN[w.cls]:w.tf)+'): '+T('opción')+' '+s.k+' — '+pjwEqTxt(s));}
  {const H=pjwHerr(w);for(const x of H.fijas)o.push(T('Herramienta')+': '+x.n+' ('+x.de+')');for(const e of H.elec)if(e.sel.length)o.push(T('Herramienta')+': '+e.sel.join(', ')+' ('+e.de+')');}
  if(esp)o.push(T('Especie')+' '+esp.n+': '+T('velocidad')+' '+esp.vel+' · '+String(esp.tam||'').split(' (')[0]);
  const nom=k=>T(Ficha.HAB_NOM[k]),delT=Object.keys(hab).filter(k=>!w.sk.includes(k)&&!horig[k]),delE=Object.keys(horig);
  const bloques=[
    ['Características',Ficha.AB.map(a=>ABK[a]+' '+fin[a]+(n[a]||ne[a]?' (+'+((n[a]||0)+(ne[a]||0))+')':'')).join(' · ')],
    ['Habilidades',w.sk.map(nom).join(', ')+(delT.length?' + '+delT.map(nom).join(', ')+' ('+T('trasfondo')+')':'')+(delE.length?' + '+delE.map(nom).join(', ')+' ('+T('especie')+')':'')],
    ['Rasgos elegidos',el.map(x=>x.d.n+': '+x.op.n).join(' · ')],
    ['Trucos',cj.tr.join(', ')],
    ['Conjuros de especie',cesp.map(x=>x.n).join(', ')],
    ['Iniciado en la magia',cmi.map(q=>q.lista+' ('+q.aptN+'): '+q.tr.concat(q.c?[q.c]:[]).join(', ')).join(' · ')],
    [cj.libro?'Libro de conjuros':'Conjuros de nivel 1',cj.cp.join(', ')],
    ['Conjuros preparados',cj.libro||cj.prep.length<cj.cp.length?cj.prep.join(', '):''],
    ['Salvaciones',C.sv.map(a=>T(PJW_ABN[a])).join(', ')],
    ['Idiomas',pjwIdiomas(w).fijos.concat(w.idi).map(T).join(', ')],
    ['Dotes y mejoras',tf&&tf.dote?T('Dote de origen')+' ('+T('trasfondo')+'): '+tf.dote:'—'],
    ['Herramientas',pjwHerrFinal(w).join(', ')||'—'],
    ['Equipo',EQ.items.length||EQ.po?pjwEqTxt(EQ):'—'],
    ['Especie',esp?esp.n+' · '+T('velocidad')+' '+((el.find(x=>x.amb==='e'&&x.op.vel)||{op:{}}).op.vel||esp.vel)+' · '+String(esp.tam||'').split(' (')[0]:'—'],
    ['Puntos de golpe',T('Nivel 1')+': '+(Math.max(1,C.d+Math.floor((fin.con-10)/2))+duro)+' ('+T('dado de golpe')+' d'+C.d+(duro?' + 2 '+T('de Duro'):'')+')']
  ].filter(b=>b[1]);
  if(!base){const P=pjwPk(w),g=P.L.filter(x=>x.sel.length);for(const x of g)o.push(T(x.p.tit||PJLV_TIT[x.p.t]||'Elección')+': '+x.sel.map(v=>pjwPkNom(x,v)).join(', ')+' ('+x.de+')');
    if(g.length)bloques.push(['Elecciones de nivel 1',g.map(x=>T(x.p.tit||PJLV_TIT[x.p.t]||'Elección')+': '+x.sel.map(v=>pjwPkNom(x,v)).join(', ')).join(' · ')]);}
  const vel=(el.find(x=>x.amb==='e'&&x.op.vel)||{op:{}}).op.vel||'';
  return {origen:o,hab,horig,fin,bloques,rasgos,vel,cmi};
}
function pjwFicha(w){   // la ficha que saldría del asistente, sin guardarla
  const P=pjwPk(w),t=Date.now(),registro=pjwResumen(w).origen.map(d=>({t,a:'creacion',d:d.slice(0,200),por:''}));
  return Ficha.sincDiario(pjRasgosNivel(Ficha.norm({...(P.f||pjwFichaBase(w)),id:'',registro})));   // id nuevo cada vez
}
function pjwFichaBase(w){   // sin lo que se elige en «Elecciones de nivel 1»
  const R=pjwResumen(w,true),tf=pjwComp('trasfondos',w.tf),esp=pjwComp('especies',w.esp),C=Ficha.CLASES[w.cls];   // siempre libre: unirla a la campaña es cosa de pjwCrear (Ficha.unir, sin copia)
  const tam=String(esp&&esp.tam||'').split(' (')[0].split(' ')[0];
  const ahora=Date.now();
  const lin=Object.fromEntries(Object.entries(w.el).filter(([k])=>k[0]==='e').map(([k,v])=>[k.slice(2),v]));
  const cj=pjwCjElegidos(w),cmi=R.cmi,miC=cmi.map(q=>q.c).filter(Boolean);   // trucos (sin nivel) y conjuros de nivel 1; prep = los preparados, que en el mago salen de su libro
  const hab=C.hab?'':(cmi[0]&&cmi[0].apt)||'';   // la clase que lanza conjuros ya trae su característica; sin ella, la aptitud del Iniciado en la magia
  let f=pjRasgosNivel(Ficha.norm({nombre:w.nombre.trim()||T('Sin nombre'),especie:w.esp,trasfondo:w.tf,car:pjwFinal(w,true),niveles:[{c:w.cls,hp:C.d}],habil:Object.fromEntries(Object.entries(R.hab).filter(([k])=>!R.horig[k])),salvac:C.sv,lin:{v:lin},
    dotes:tf&&tf.dote?[tf.dote]:[],conjuros:cj.tr.concat(cj.cp,cmi.flatMap(q=>q.tr),miC),magia:{hab,niv:Object.fromEntries(cj.cp.concat(miC).map(n=>[n,1])),prep:cj.prep.concat(miC),sp:miC},vel:esp&&esp.vel||'9 m',rasgos:R.rasgos,tamano:/^(Mediano|Pequeño)$/.test(tam)?tam:'',pers:{alineamiento:w.alin,lugar:w.lugar,personalidad:w.personalidad,ideales:w.ideales,vinculos:w.vinculos,defectos:w.defectos,historia:w.historia},
    otras:{armas:pjwCm(w).filter(x=>x[0]==='a').map(x=>x.slice(2)),armaduras:pjwCm(w).filter(x=>x[0]==='r').map(x=>x.slice(2)),herramientas:pjwHerrFinal(w),idiomas:pjwIdiomas(w).fijos.concat(w.idi)},origen:'libre',metodo:w.metodo||'',
    registro:R.origen.map(d=>({t:ahora,a:'creacion',d:d.slice(0,200),por:''}))}));
  f=Ficha.sincEspecie(f,esp,n=>(SPELLS[String(n).toLowerCase()]||{}).lv);   // rasgos fijos y elegidos de la especie, con sus recursos y efectos
  {const E=pjwEqFinal(w);   // equipo inicial elegido (clase y trasfondo): los objetos al inventario y el oro a la bolsa
    const O=compList('objetos'),esArmadura=n=>{const x=O.find(o=>fold(o.n)===fold(n));return !!(x&&x.arm&&x.arm.tipo!=='escudo');},puesta=E.items.find(i=>esArmadura(i.n));   // la armadura sale puesta; el escudo y las armas van a la mochila: los equipa el jugador
    for(const i of E.items){const r=Ficha.invAnadir(f,{n:i.n,q:i.q,nota:i.de,ub:i===puesta?'equipado':'mochila'});if(r.ok)f=r.f;}
    if(E.po)f.mon=Object.assign({},f.mon,{po:((f.mon&&f.mon.po)||0)+E.po});}
  for(const q of cmi){   // Iniciado en la magia: un rasgo con su texto y el uso diario del conjuro de nivel 1 como recurso
    const r=Ficha.rasgoAnadir(f,{n:'Iniciado en la magia ('+q.lista+')',txt:'Lista de conjuros: '+q.lista+'. Aptitud mágica: '+q.aptN+'. Trucos: '+q.tr.join(', ')+'.'+(q.c?' Conjuro de nivel 1: '+q.c+', siempre preparado; puedes lanzarlo una vez sin gastar espacio de conjuro y recuperas ese uso tras un descanso largo.':'')+' Al subir de nivel puedes cambiar uno de estos conjuros por otro del mismo nivel de la lista.',max:q.c?1:0,rec:'largo'});
    if(r.ok)f=r.f;}
  return f;
}
/* Dónde se guarda un personaje nuevo: siempre en la biblioteca («Solo en mis personajes») y, si se elige, unido a la campaña activa con Ficha.unir
   (mismo id, sin copia). Solo se ofrece si hay campaña activa con nombre (y, cuando las campañas tengan estado, si está abierta). */
function pjwCampAct(){
  const id=Store.campaigns.active(),n=Store.campaigns.activeName();if(!n)return null;
  const c=Store.campaigns.list().find(x=>x.id===id);if(c&&(c.cerrada||c.estado==='cerrada'||c.estado==='cerrado'))return null;
  return {id,n,r:Store.campaigns.remote(id)};
}
const pjwEsDM=()=>SB_DM!==false&&!esJug();
/* «Asignar a» (solo el máster): los jugadores con cuenta (uid), del grupo de la campaña activa o dados de alta por él, estén o no en una campaña;
   el personaje recibe dueno = ese uid. */
const pjwParaOps=()=>pjwEsDM()?jugadoresConCuenta():[];
/* El id de cuenta de quien juega: el de la sesión o, viendo la app como un jugador, el de ese miembro del grupo. */
function pjwMiUid(){
  const v=Store.campaigns.vista();
  if(v){let l=[];try{l=Grupos.normLista(JSON.parse(Store.get(GKEY)||'[]'));}catch{}const m=l.flatMap(g=>g.miembros).find(x=>x.id===v.m);return (m&&m.uid)||'';}
  return (SB_USER&&SB_USER.id)||'';
}
/* El dueño de la ficha nueva: el jugador, siempre él mismo; el máster, el jugador al que se la entrega (lo una o no a la campaña) o nadie. */
function pjwDueno(w){
  if(!pjwEsDM())return pjwMiUid();
  return w.para&&pjwParaOps().some(o=>o.uid===w.para)?w.para:'';
}
/* Los campos «Dónde» y «Asignar a». at: 'pjw' (asistente) o 'pjm' (constructor rápido y prefabricados); cls: clase de cada etiqueta.
   «Dónde» solo existe con campaña activa; «Asignar a» no depende de ella (la cuenta nueva de un jugador aún no está en ninguna). */
function pjDondeCampos(at,donde,para,cls){
  const c=pjwCampAct(),ops=pjwParaOps(),d=c&&donde==='campana'?'campana':'libre';
  let s='';
  if(c)s+='<label class="'+cls+'">'+esc(T('Dónde'))+' <select data-'+at+'="donde"><option value="libre"'+(d==='libre'?' selected':'')+'>'+esc(T(ops.length?'Sin unir a la campaña':'Solo en mis personajes'))+'</option>'
    +'<option value="campana"'+(d==='campana'?' selected':'')+'>'+esc(T('Unir a'))+' '+esc(c.n)+'</option></select></label>';
  if(ops.length)s+='<label class="'+cls+'">'+esc(T('Asignar a'))+' <select data-'+at+'="para" title="'+esc(T('Pasa a ser del jugador y le aparece en su cuenta'))+'"><option value="">'+esc(T('Nadie (sin jugador)'))+'</option>'
    +ops.map(o=>'<option value="'+esc(o.uid)+'"'+(para===o.uid?' selected':'')+'>'+esc(o.n+(o.usuario&&o.usuario!==o.n?' ('+o.usuario+')':''))+'</option>').join('')+'</select></label>';
  return s;
}
function pjwCrear(w){
  const c=w.donde==='campana'?pjwCampAct():null,dueno=pjwDueno(w);
  let f=pjwFicha(w);if(dueno)f={...f,dueno};
  let u=null;
  if(c){const r=Ficha.unir(f,{l:c.id,r:c.r},{...pjCtx(),nombreCampana:c.n});if(r.ok)u=r.f;else toast(T('Se ha guardado en tus personajes, pero no se ha podido unir a la campaña'));}
  if(u)PJC.push(u);else PJ.push(f);
  f=u||f;cambiosPuerta().aplicar({yaPuesto:true,origen:'creacion',efectos:['arreglo','persistir','combate','mesa']});diaSemilla(f);_set_pjEdit(null);PJW=null;location.hash='personajes/'+f.id;
}
export function _set_PJW(v){return PJW=v;}
export {PJW_PASOS,PJW_STD,PJW_COSTE,PJW_PUNTOS,PJW_NUM,PJW_TABLA,PJW_IDI_STD,PJW_IDI_RAROS,PJW_IDI_CLASE,pjwIdiomas,pjwIdiOk,PJW_APT,PJW_RASGOS,pjwDefs,pjwHabTomadas,pjwHabAjusta,pjwHabTf,pjwHabRep,pjwPend,PJW_CJ_BASE,PJW_LIBRO,PJW_MI,pjwCjEsp,pjwCjTomados,pjwCjLista,pjwCjPool,pjwMiFuentes,PJW_APT_CLASE,pjwAptPrev,pjwMiApt,pjwMi,pjwMiPool,pjwMiCupo,pjwMiOk,pjwMiLista,pjwMiAjusta,pjwMiHTML,pjwCjCupo,pjwCjAjusta,pjwCjOk,pjwCjElegidos,pjwCjHTML,pjwElegidas,pjwRasgosHTML,PJW_ABN,PJW_ALIN,PJW,pjwNuevo,pjwComp,pjwClase,pjwAbKey,pjwHabKey,PJW_HAB_PHB,pjwHabClase,pjwHabClaseTxt,pjwOpcTf,pjwBono,pjwBase,pjwGastado,pjwFinal,pjwValido,pjwTarj,pjwPlano,PJ_ARMAS,PJ_ARMR,pjCompDeClase,pjwCm,pjwCmHTML,PJW_HERR_CAT,pjwHerrDe,pjwHerr,pjwHerrOk,pjwHerrFinal,pjwHerrHTML,pjwPk,pjwPkOk,pjwPkHTML,pjwOrdenTruco,pjwBloques,pjwHerrRes,pjwCap,pjwEqOpc,pjwEqClave,pjwEqOps,pjwEqOk,pjwArmasSel,pjwArmasL,pjwEqLista,pjwEqSel,pjwEqTxt,pjwEqRes,pjwEqHTML,pjwEqFinal,PJW_BASE,pjwEsBase,pjwFte,pjwFuenteNota,pjwClsSub,pjwFalta,pjwPaso,pjwResumen,pjwFicha,pjwCampAct,pjwEsDM,pjwParaOps,pjwMiUid,pjwDueno,pjDondeCampos,pjwCrear};
