import './creador-personaje.js';
import {$,esc,ic} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {syncModalOpen} from '../compendio/compendio-dar.js';
import {fold,SPELL_LIST} from '../compendio/conjuros-datos.js';
import {compList} from '../compendio/compendio.js';
import {ABK,CLSC,CLSN,pjClasesElegibles} from './personajes-motor.js';
import {pjRender} from './personajes.js';
import {_set_PJW,PJW,PJW_ALIN,PJW_APT,PJW_COSTE,PJW_IDI_STD,PJW_MI,PJW_PASOS,PJW_PUNTOS,PJW_STD,PJW_TABLA,pjwCjAjusta,pjwCjCupo,pjwCjPool,pjwComp,pjwCrear,pjwDefs,pjwEqClave,pjwEqOps,pjwFalta,pjwFicha,pjwGastado,pjwHabAjusta,pjwHabTf,pjwArmasSel,pjwArmasL,pjwHabClase,pjwHabKey,pjwHerr,pjwIdiomas,pjwMi,pjwMiCupo,pjwMiFuentes,pjwMiPool,pjwNuevo,pjwOpcTf,pjwPaso,pjwPk,pjwPend,pjwValido,pjwCampAct,pjDondeCampos,pjwResumen,pjwBase,pjwFinal,PJW_ABN} from './creador-personaje.js';
import {_set_pjTab,pjSheetHTML,pjTab} from './ficha-completa.js';
import {anillosOn} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {dadosBandeja,dadosBandejaOn} from '../dados/dados-bandeja.js';
import {anillo} from './grimorio-ficha.js';
/* ---------- método de creación (como en D&D Beyond): paso a paso, constructor rápido o prefabricado ---------- */
let pjMetodo='';   // '' aún sin elegir · 'std' paso a paso (desde cero) · 'rapido' · 'prefab'
const PJM={cls:'',esp:'',tf:'',donde:'',para:''};
const PJ_NOMBRES=['Aldric','Brunhilda','Caelan','Dara','Eldrin','Fenna','Garrick','Hilda','Isolde','Jorun','Kaelen','Lyra','Mirna','Nerys','Orin','Perrin','Quilla','Rhogar','Sael','Tamsin','Ulric','Vesna','Wynn','Xanthe','Yorick','Zefira'];
/* Los prefabricados son fichas ya hechas de nivel 1, una por clase; el asistente rellena lo que falta con lo recomendado y la ficha se reclama de un clic. */
const PJ_PREFAB=[
 {cls:'barbaro',nombre:'Brakka Rompehuesos',esp:'Orco',tf:'Campesino',alin:'Caótico neutral',d:'Una guerrera que arrasa en primera línea y aguanta lo que le echen.',sk:['Atletismo','Supervivencia'],personalidad:'Habla poco y se ríe fuerte; no se achica ante nada.',ideales:'La fuerza protege a quien no puede protegerse.',vinculos:'Su aldea, quemada por saqueadores, es la razón de cada golpe.',defectos:'Cuando se enfurece no distingue entre amigo y enemigo.',historia:'Creció arando campos junto a las montañas hasta el día en que la furia le salvó la vida.'},
 {cls:'bardo',nombre:'Fenwick Cuerdasueltas',esp:'Mediano',tf:'Animador',alin:'Caótico bueno',d:'Un juglar encantador que inspira a los aliados y sale de los líos hablando.',sk:['Persuasión','Engaño','Interpretación'],tr:['Burla cruel','Mano de mago'],cp:['Palabra curativa','Sueño','Hechizar persona','Detectar magia'],personalidad:'Siempre tiene una canción o una excusa a mano.',ideales:'La alegría es un acto de rebeldía.',vinculos:'Busca la balada perdida de su maestra.',defectos:'No sabe callarse un chisme.',historia:'Recorrió las ferias del reino con un laúd prestado y más deudas que monedas.'},
 {cls:'brujo',nombre:'Sible Ceniza',esp:'Tiefling',tf:'Charlatán',alin:'Neutral',d:'Pactó con un patrón misterioso a cambio de poder y ahora lo cobra a su manera.',sk:['Conocimiento arcano','Engaño'],tr:['Descarga sobrenatural','Prestidigitación'],cp:['Brujería','Armadura de Agathys'],personalidad:'Sonríe de lado y dice la verdad solo cuando le conviene.',ideales:'El poder es una deuda: mejor cobrarla que pagarla.',vinculos:'Su patrón le susurra y no siempre sabe si le puede fiar.',defectos:'Acepta cualquier trato si suena a atajo.',historia:'Timaba a viajeros hasta que un trato de verdad le abrió los ojos.'},
 {cls:'clerigo',nombre:'Hermana Marga Alba',esp:'Enano',tf:'Acólito',alin:'Legal bueno',d:'Una sanadora de armadura robusta que sostiene al grupo con su fe.',sk:['Medicina','Religión'],tr:['Llama sagrada','Orientación','Taumaturgia'],cp:['Curar heridas','Bendición','Escudo de fe','Palabra curativa'],personalidad:'Paciente y firme; reza antes de cada batalla y después de cada comida.',ideales:'Cuidar de los otros es la oración más honesta.',vinculos:'Guarda el relicario de su templo hasta devolverlo.',defectos:'Cuesta que perdone una promesa rota.',historia:'Se crió entre los muros del templo, aprendiendo a curar a peregrinos y soldados por igual.'},
 {cls:'druida',nombre:'Ysolde Raíz',esp:'Elfo',tf:'Ermitaño',alin:'Neutral bueno',d:'Guardiana del bosque que cambia de forma y domina la naturaleza.',sk:['Naturaleza','Supervivencia'],tr:['Garra de fuego','Latigazo de espinas'],cp:['Curar heridas','Enredar','Hablar con animales','Palabra curativa'],personalidad:'Observa mucho y habla lento, como el crecimiento de un árbol.',ideales:'Todo ciclo merece respeto, también el que acaba.',vinculos:'Un viejo roble sagrado al que debe proteger.',defectos:'Desconfía de las ciudades y de quien las ama.',historia:'Vivió años apartada en un claro, escuchando a los animales hasta que el bosque le pidió salir.'},
 {cls:'explorador',nombre:'Tarin Pasoleve',esp:'Elfo',tf:'Vagabundo',alin:'Neutral bueno',d:'Un rastreador de arco certero que abre camino y descubre emboscadas.',sk:['Sigilo','Supervivencia','Percepción'],cp:['Marca del cazador','Curar heridas'],personalidad:'Observador y de pocas palabras; prefiere el cielo abierto.',ideales:'Nadie debería perderse en el camino.',vinculos:'Un viejo compañero de caza al que busca desde hace años.',defectos:'Se fía más de los animales que de la gente.',historia:'Vagó por los caminos del reino guiando caravanas a cambio de comida.'},
 {cls:'guerrero',nombre:'Sir Doran Hierro',esp:'Humano',tf:'Soldado',alin:'Legal neutral',d:'Un veterano con armadura pesada, versátil y fiable en cualquier combate.',sk:['Atletismo','Intimidación'],personalidad:'Disciplinado y directo; mide a cada rival antes de golpear.',ideales:'El deber está primero, el orgullo después.',vinculos:'Su antigua compañía, de la que es el último superviviente.',defectos:'Obedece órdenes que no debería.',historia:'Sirvió en una guarnición fronteriza hasta que la compañía se disolvió y quedó sin bandera.'},
 {cls:'hechicero',nombre:'Zyra Brasalatente',esp:'Dracónido',tf:'Comerciante',alin:'Caótico neutral',d:'Su sangre dracónica alimenta una magia salvaje y carismática.',sk:['Persuasión','Conocimiento arcano'],tr:['Rayo de escarcha','Prestidigitación','Mano de mago','Luz'],cp:['Proyectil mágico','Escudo'],personalidad:'Presumida con gracia; le gusta que la miren cuando lanza un hechizo.',ideales:'La magia es un don y hay que usarlo sin pedir perdón.',vinculos:'Su clan de comerciantes, que cree que su poder trae mala suerte.',defectos:'Se arriesga más de lo que debería.',historia:'Descubrió su poder cuando una discusión en el mercado terminó en llamas.'},
 {cls:'mago',nombre:'Orville Tintaprieta',esp:'Gnomo',tf:'Erudito',alin:'Neutral bueno',d:'Un erudito con grimorio, lleno de conjuros para cada ocasión.',sk:['Conocimiento arcano','Investigación'],tr:['Rayo de fuego','Mano de mago','Prestidigitación'],cp:['Proyectil mágico','Escudo','Dormir','Detectar magia','Armadura de mago','Identificar'],pp:['Proyectil mágico','Escudo','Dormir','Detectar magia'],personalidad:'Curioso hasta la imprudencia; lo anota todo.',ideales:'El conocimiento no es peligroso, la ignorancia sí.',vinculos:'La biblioteca de su academia, a la que quiere volver con nuevos hallazgos.',defectos:'Sacrifica la prudencia por una buena pregunta.',historia:'Pasó su juventud entre estantes y pergaminos hasta que una teoría lo echó al camino.'},
 {cls:'monje',nombre:'Liang Viento Quieto',esp:'Humano',tf:'Guía',alin:'Legal neutral',d:'Un artista marcial veloz que golpea con las manos y esquiva con la calma.',sk:['Acrobacias','Sigilo'],personalidad:'Sereno por fuera, con un humor seco por dentro.',ideales:'Dominarse a uno mismo es el primer combate.',vinculos:'Su monasterio de montaña y el maestro que lo guía.',defectos:'Le cuesta aceptar ayuda.',historia:'Creció guiando viajeros por pasos de montaña mientras aprendía de los monjes.'},
 {cls:'paladin',nombre:'Sir Aurelian Dalmar',esp:'Aasimar',tf:'Noble',alin:'Legal bueno',d:'Un caballero consagrado cuyo juramento le da golpes sagrados y curación.',sk:['Atletismo','Persuasión'],cp:['Curar heridas','Bendición'],personalidad:'Cortés incluso con enemigos; nunca rompe una promesa.',ideales:'El honor no se hereda, se demuestra.',vinculos:'Su casa familiar, a la que debe una promesa.',defectos:'Su orgullo le impide pedir auxilio.',historia:'Hijo de una casa noble, fue elegido por una luz que no sabe explicar.'},
 {cls:'picaro',nombre:'Nimble Tres-Dedos',esp:'Mediano',tf:'Criminal',alin:'Caótico neutral',d:'Un ladrón sigiloso que ataca desde las sombras y abre cualquier cerradura.',sk:['Sigilo','Juego de manos','Engaño','Percepción'],personalidad:'Ágil, bromista y siempre con una salida pensada.',ideales:'Si algo está bien guardado, es porque vale la pena.',vinculos:'Una deuda con el gremio que todavía no ha saldado.',defectos:'No resiste una cerradura difícil.',historia:'Creció entre callejones robando para el gremio hasta que un golpe salió mal.'},
 {cls:'artifice',nombre:'Nissa Engranaje',esp:'Gnomo',tf:'Artesano',alin:'Neutral bueno',d:'Una inventora que mete magia en cada tornillo y arregla lo que otros dan por perdido.',sk:['Investigación','Juego de manos'],tr:['Reparar','Descarga de fuego'],cp:['Curar heridas','Detectar magia','Grasa'],personalidad:'Habla con sus herramientas y desmonta lo que no entiende.',ideales:'Todo tiene arreglo si se mira con paciencia.',vinculos:'El taller de su abuela, al que manda parte de lo que gana.',defectos:'Prueba sus inventos en el peor momento.',historia:'Aprendió el oficio entre relojes y autómatas hasta que uno de ellos echó a andar solo.'}
];
/* Rellena lo que el asistente pide con lo recomendado (p: preferencias del prefabricado) o con lo que salga al azar (rnd). */
function pjwAuto(w,p,rnd){
  p=p||{};
  const mez=L=>{L=L.slice();if(rnd)for(let i=L.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[L[i],L[j]]=[L[j],L[i]];}return L;};
  const nm=q=>typeof q==='string'?q:q.n,
    pick=(pref,pool,n)=>{const o=[],P=pool.map(nm);if(!rnd)for(const x of pref||[]){const h=P.find(q=>fold(q)===fold(x));if(h&&!o.includes(h)&&o.length<n)o.push(h);}for(const q of mez(P)){if(o.length>=n)break;if(!o.includes(q))o.push(q);}return o;};
  const tf=pjwComp('trasfondos',w.tf);if(!w.cls||!w.esp||!tf)return w;
  w.met='tabla';w.tfm='21';   // características: la distribución recomendada de la clase
  const sc=a=>(PJW_TABLA[w.cls]||[])[Ficha.AB.indexOf(a)]||0,op=pjwOpcTf(tf).sort((a,b)=>sc(b)-sc(a));w.tfa=[op[0]||'',op[1]||''];
  const h=pjwHabClase(w.cls);const yaTf=pjwHabTf(w);w.sk=pick((p.sk||[]).map(pjwHabKey).filter(Boolean),h.op.filter(k=>!yaTf.includes(k)),h.n);   // sin las que ya da el trasfondo
  for(const amb of ['c','e'])for(let i=0;i<10;i++){   // elecciones de rasgos de clase y especie (unas dependen de otras)
    const pe=pjwPend(w,amb)[0];if(!pe)break;const ops=(pe.ops||[]).filter(x=>!(x&&x.ya)).map(x=>x&&typeof x==='object'?x.v:x).filter(x=>x!==undefined&&x!=='');if(!ops.length)break;
    w.el[amb+':'+pe.id]=rnd?ops[Math.floor(Math.random()*ops.length)]:ops[0];pjwCjAjusta(w);}
  const I=pjwIdiomas(w),idi0=pick(null,I.pool.filter(i=>PJW_IDI_STD.includes(i)),I.estandar);   // primero los estándar que se exigen; el resto (el idioma extra del pícaro) sale de toda la lista
  w.idi=idi0.concat(pick(null,I.pool.filter(i=>!idi0.includes(i)),I.n-idi0.length));
  for(const k of ['hc','ht']){const e=pjwHerr(w).elec.find(x=>x.k===k);if(e)w[k]=pick(null,e.pool,e.n);}
  if(SPELL_LIST.length){
    for(const x of pjwMiFuentes(w)){const m=pjwMi(w,x.k);   // Iniciado en la magia
      const lib=Object.keys(PJW_MI).filter(y=>!pjwMiFuentes(w).some(z=>z.k!==x.k&&pjwMi(w,z.k).l===y));m.l=x.fija||mez(lib)[0]||'';
      m.a=({artifice:'int',mago:'int',clerigo:'sab',druida:'sab'})[w.cls]||(m.l==='mago'?'int':m.l?'sab':'');if(w.cls==='bardo'||w.cls==='hechicero'||w.cls==='brujo'||w.cls==='paladin')m.a='car';
      m.tr=pick(null,pjwMiPool(w,x.k,0),pjwMiCupo(w,x.k).tr);m.c=pick(null,pjwMiPool(w,x.k,1),1)[0]||'';}
    const c=pjwCjCupo(w);
    if(c){w.tr=pick(p.tr,pjwCjPool(w,0),c.tr);w.cp=pick(p.cp,pjwCjPool(w,1),c.n1);w.pp=c.libro?pick((p.pp||[]).filter(n=>w.cp.includes(n)),w.cp,c.pr):[];}
  }
  for(let i=0;i<12;i++){const x=pjwPk(w).L.find(y=>y.sel.length<y.p.n);if(!x)break;   // estilo, pericia, invocación, dote de origen…
    w.pk={...w.pk,[x.k]:{...(w.pk||{})[x.k],[x.p.id]:pick(p.pk||x.p.sug,x.cand.map(c=>c.v),x.p.n)}};}
  for(const k of ['c','t']){const o=pjwEqOps(w,k).filter(x=>x.items.length||x.po);if(o.length)w[pjwEqClave(k)]=(rnd?o[Math.floor(Math.random()*o.length)]:o[0]).k;}
  {const o=pjwEqOps(w,'c').find(x=>x.k===w.eqc);w.arm=o?pick(null,pjwArmasL(),pjwArmasSel(w,o).length):[];}   // las armas sencillas a elegir (artífice)
  return w;
}
/* Crea la ficha con lo rellenado; si algo no se pudo completar (por ejemplo, conjuros aún sin cargar), abre el asistente con lo ya elegido. */
function pjwGenera(w,metodo){
  w.metodo=metodo;w.donde=PJM.donde==='campana'&&pjwCampAct()?'campana':'libre';w.para=PJM.para||'';
  if([0,1,2].every(i=>pjwValido(w,i))){_set_PJW(w);pjwCrear(w);toast(T('Personaje creado')+': '+(w.nombre||''));return true;}
  w.paso=[0,1,2].find(i=>!pjwValido(w,i));_set_PJW(w);pjMetodo='std';pjRender();toast(T('No se pudo completar todo solo: revisa lo que falta en el asistente'));return false;
}
const pjPrefabs=()=>{const ok=pjClasesElegibles();return PJ_PREFAB.map((p,i)=>[p,i]).filter(([p])=>ok.includes(p.cls));};   // sin los de una clase cuyo módulo no está activo (el índice es el de PJ_PREFAB)
function pjwPrefabW(i){   // el estado del asistente con el prefabricado ya rellenado
  const p=PJ_PREFAB[i];if(!p)return null;const w=pjwNuevo();
  Object.assign(w,{cls:p.cls,esp:p.esp,tf:p.tf,nombre:p.nombre,alin:p.alin||'',personalidad:p.personalidad||'',ideales:p.ideales||'',vinculos:p.vinculos||'',defectos:p.defectos||'',historia:p.historia||''});
  return pjwAuto(w,p,false);
}
function pjwPrefab(i){const w=pjwPrefabW(i);if(w)pjwGenera(w,'prefab');}
/* Vista previa de un prefabricado: su hoja completa, de solo lectura, antes de reclamarlo. */
let PJV=null,pjTabAntes='';
function pjVistaPinta(){
  const b=$('#pjv-body');if(!PJV)return;
  b.innerHTML='<p class="hint" role="status">'+esc(T('Vista previa: así queda la hoja. Puedes mirar las pestañas, pero no se cambia nada hasta que reclames el personaje.'))+'</p>'+pjSheetHTML(PJV.f,'libre');
  for(const e of b.querySelectorAll('input,select,textarea,button'))if(!e.matches('[data-act="pjtab"]'))e.disabled=true;
   // los enlaces se conservan (de ellos salen las fichas emergentes al pasar el ratón); el clic se bloquea más abajo
  $('#pjv-h').textContent=T('Vista previa')+' · '+PJV.f.nombre;
}
function pjVista(i){
  const w=pjwPrefabW(i);if(!w)return;w.donde='libre';
  if(![0,1,2].every(k=>pjwValido(w,k))){toast(T('Todavía no se puede mostrar: espera a que carguen los conjuros e inténtalo de nuevo'));return;}
  let f;try{f=pjwFicha(w);}catch(e){toast(T('No se pudo preparar la vista previa'));return;}
  PJV={f,i};pjTabAntes=pjTab;pjVistaPinta();$('#pjvmodal').hidden=false;syncModalOpen();$('#pjv-body').scrollTop=0;
}
function pjVistaCierra(){PJV=null;if(pjTabAntes)_set_pjTab(pjTabAntes);$('#pjvmodal').hidden=true;syncModalOpen();}
addEventListener('hashchange',()=>{if(PJV)pjVistaCierra();});   // si se abre otra página desde una ficha emergente, la vista previa se cierra
$('#pjv-body').addEventListener('click',e=>{   // dentro de la vista previa solo se cambia de pestaña
  const t=e.target.closest('[data-act="pjtab"]');e.stopPropagation();e.preventDefault();
  if(t&&PJV){_set_pjTab(t.dataset.t);pjVistaPinta();}
},true);
function pjwRapido(){
  if(!PJM.cls||!PJM.esp||!PJM.tf)return;const w=pjwNuevo();
  Object.assign(w,{cls:PJM.cls,esp:PJM.esp,tf:PJM.tf,nombre:PJ_NOMBRES[Math.floor(Math.random()*PJ_NOMBRES.length)],alin:PJW_ALIN.filter(Boolean)[Math.floor(Math.random()*(PJW_ALIN.filter(Boolean).length))]});
  pjwAuto(w,null,true);pjwGenera(w,'rapido');
}
/* «Solo en mis personajes» o «Unir a <campaña activa>» (sin copia) y, para el máster, «Asignar a» un jugador con cuenta, esté o no en la campaña (pjDondeCampos) */
function pjDondeHTML(){
  if(!PJM.donde)PJM.donde='campana';
  return pjDondeCampos('pjm',PJM.donde,PJM.para,'pjmet-donde');
}
/* T2: el selector de método, el constructor rápido y los prefabricados son el mismo libro que el asistente (clLibroHTML, css/personajes/libro-creador.css),
   sin cintas (aún no hay pasos). Izquierda: el título (pjMetCab), la explicación y «Dónde» (pjDondeHTML, solo con campaña); derecha: las
   opciones (cl-der-in, con su scroll desde 900 px) y el pie con los botones, como en el asistente (en el móvil, fijo abajo). */
const CL_CUERO='<div class="cl-cuero" aria-hidden="true"><i class="cl-cantonera cl-c1"></i><i class="cl-cantonera cl-c2"></i><i class="cl-cantonera cl-c3"></i><i class="cl-cantonera cl-c4"></i></div>';
// la carcasa común del libro del creador: o.cls (clases de más), o.attrs (atributos de más), o.cintas, o.izq y o.der (las dos páginas)
const clLibroHTML=o=>'<section class="pjbox pjw cl-libro'+(o.cls?' '+o.cls:'')+'" aria-labelledby="pjw-h"'+(o.attrs||'')+'>'+(o.cintas||'')+CL_CUERO
  +'<div class="cl-lomo" aria-hidden="true"><span>'+esc(T('Nuevo personaje'))+'</span></div><div class="cl-pliego">'+o.izq+o.der+'</div></section>';
const pjMetCab=(t,sub)=>'<header class="pjw-cab"><p class="cl-rotulo">'+esc(T('Nuevo personaje'))+'</p><h3 id="pjw-h">'+esc(T(t))+'</h3><p class="pjw-cnt cl-sub">'+esc(T(sub))+'</p></header>';
// las dos páginas de las pantallas de método: t/sub (título), txt (explicación, HTML), donde (HTML), rot (rótulo de la derecha), cuerpo y pie (HTML)
const clMetHTML=(cls,t,sub,txt,donde,rot,cuerpo,pie)=>clLibroHTML({cls:'cl-met '+cls,
  izq:'<section class="cl-pagina cl-izq" aria-label="'+esc(T(t))+'"><span class="cl-emb" aria-hidden="true">'+ic('people')+'</span>'+pjMetCab(t,sub)+(txt||'')+(donde?'<div class="cl-donde">'+donde+'</div>':'')+'</section>',
  der:'<section class="cl-pagina cl-der"><p class="cl-rotulo">'+esc(T(rot))+'</p><div class="cl-der-in">'+cuerpo+'</div><div class="pjrow pjw-pie">'+pie+'</div><span class="cl-esquina" aria-hidden="true"></span></section>'});
function pjMetodoHTML(){
  const ic=c=>'<i style="--pj:'+CLSC[c]+'"><svg class="ic" aria-hidden="true"><use href="#i-cls-'+c+'"/></svg></i>';
  const tj=(v,art,t,d,b)=>'<button type="button" class="pjmet-op pjban" data-act="pjmet" data-v="'+v+'"><span class="pjban-art '+v+'" aria-hidden="true">'+art+'</span><span class="pjban-body"><b>'+esc(T(t))+'</b><small>'+esc(T(d))+'</small></span><span class="pjban-go">'+esc(T(b))+' ›</span></button>';
  return clMetHTML('cl-metodo','Método de creación','Elige cómo quieres crear tu personaje',
    '<p class="hint">'+esc(T('Puedes crearlo paso a paso, generarlo con tres preguntas o reclamar uno ya hecho. Después podrás editarlo en su hoja.'))+'</p>',
    '','Tres maneras de empezar',
    '<div class="pjban-grid">'
     +tj('std',ic('guerrero')+ic('mago')+ic('picaro'),'Paso a paso','Crea tu personaje desde cero siguiendo el Manual del Jugador: clase, origen, características y detalles.','Empezar')
     +tj('rapido','<b>⚡</b>','Constructor rápido','Responde tres preguntas (clase, especie y trasfondo) y se genera al azar un personaje de nivel 1 completo.','Empezar')
     +tj('prefab',pjClasesElegibles().map(ic).join(''),'Prefabricado','Explora una selección de personajes ya hechos y listos para jugar y reclama uno.','Ver personajes')
     +'</div>',
    '<button type="button" class="btn ghost" data-act="pjcancel">'+esc(T('Cancelar'))+'</button>');
}
function pjRapidoHTML(){
  const sel=(k,t,L)=>'<label class="pjmet-f">'+esc(T(t))+' <select data-pjm="'+k+'"><option value="">'+esc(T('Elegir…'))+'</option>'+L.map(([v,n])=>'<option value="'+esc(v)+'"'+(PJM[k]===v?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>';
  return clMetHTML('cl-rapido','Constructor rápido','Tres preguntas',
    '<p class="hint">'+esc(T('Elige clase, especie y trasfondo: el resto del personaje de nivel 1 (habilidades, equipo, conjuros, idiomas…) se genera al azar y luego puedes editarlo.'))+'</p>',
    pjDondeHTML(),'Tres preguntas',
    '<div class="pjmet-qs">'+sel('cls','1. Clase',pjClasesElegibles().map(k=>[k,T(CLSN[k])]))+sel('esp','2. Especie',compList('especies').map(x=>[x.n,x.n]))+sel('tf','3. Trasfondo',compList('trasfondos').map(x=>[x.n,x.n]))+'</div>',
    '<button type="button" class="btn ghost" data-act="pjmet" data-v="">← '+esc(T('Volver'))+'</button><button type="button" class="btn primary" id="pjm-go" data-act="pjmetgo"'+(PJM.cls&&PJM.esp&&PJM.tf?'':' disabled')+'>'+esc(T('Generar personaje'))+'</button>');
}
function pjPrefabHTML(){
  return clMetHTML('cl-prefab','Personajes prefabricados','Fichas de nivel 1 listas para jugar',
    '<p class="hint">'+esc(T('Reclama uno y se añade a tus personajes con su hoja completa; después puedes cambiarle el nombre y editarlo.'))+'</p>',
    pjDondeHTML(),pjPrefabs().length+' '+T('personajes listos para jugar'),
    '<div class="pjmet-grid pjmet-pre">'+pjPrefabs().map(([p,i])=>'<article class="pjmet-card" style="--pj:'+(CLSC[p.cls]||'var(--accent)')+'"><svg class="ic" aria-hidden="true"><use href="#i-cls-'+p.cls+'"/></svg><b class="noi18n">'+esc(p.nombre)+'</b><small class="noi18n">'+esc(p.esp)+' · '+esc(T(CLSN[p.cls]))+' 1 · '+esc(p.tf)+'</small><span>'+esc(p.d)+'</span><span class="pjmet-bt"><button type="button" class="btn" data-act="pjvista" data-i="'+i+'">'+esc(T('Ver ficha'))+'</button><button type="button" class="btn primary" data-act="pjprefab" data-i="'+i+'">'+esc(T('Reclamar'))+'</button></span></article>').join('')+'</div>',
    '<button type="button" class="btn ghost" data-act="pjmet" data-v="">← '+esc(T('Volver'))+'</button>');
}
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.pjm;if(!k)return;PJM[k]=e.target.value;
  const g=document.getElementById('pjm-go');if(g)g.disabled=!(PJM.cls&&PJM.esp&&PJM.tf);});
/* 4d6 por característica quitando el dado más bajo: las seis, de golpe, en una sola tirada de 24d6 por la bandeja (el cartel enseña una fila por
   característica con su suma y el dado que se descarta); si se cancela o el asistente ya no es el mismo, no cambia nada. Sin bandeja, en el acto */
function pjwTira(w,b){
  const pon=gr=>{if(PJW!==w)return;w.pool=gr.map(d=>{const o=d.slice().sort((x,y)=>y-x);return o[0]+o[1]+o[2];});w.asig={};pjRender();};
  if(!dadosBandejaOn()){pon(Array.from({length:6},()=>Array.from({length:4},()=>1+Math.floor(Math.random()*6))));return;}
  const reparte=R=>Array.from({length:6},(_,i)=>R.vals[0].slice(i*4,i*4+4));
  const fila=(d,i)=>{const o=d.slice().sort((x,y)=>y-x);return {etq:T('Característica')+' '+(i+1),val:String(o[0]+o[1]+o[2]),det:o.slice(0,3).join(' + ')+' · '+T('descarta el')+' '+o[3]};};
  dadosBandeja({grupos:[{qty:24,sides:6}],etq:T('Tirar 4d6'),tipo:'otra',boton:b,porCriatura:R=>reparte(R).map(fila)}).then(R=>{if(R)pon(reparte(R));});
}
function pjwAct(b){
  const w=PJW,a=b.dataset.w,v=b.dataset.v;if(!w)return;const p0=w.paso;
  if(a==='bl'){w.ab=w.ab===v?'':v;}
  else if(a==='eqc'||a==='eqt'){w[a]=v;}
  else if(a==='cls'){if(w.cls!==v){w.cls=v;w.eqc='';w.arm=[];w.cm=null;w.hc=[];w.sk=[];w.tr=[];w.cp=[];w.pp=[];w.idi=[];w.pk={};for(const k of Object.keys(w.el))if(k[0]==='c')delete w.el[k];}}
  else if(a==='esp'){if(w.esp!==v){w.esp=v;for(const k of Object.keys(w.el))if(k[0]==='e')delete w.el[k];pjwCjAjusta(w);}}
  else if(a==='tf'){if(w.tf!==v){w.tf=v;w.eqt='';w.ht=[];w.tfa=['',''];pjwHabAjusta(w);pjwCjAjusta(w);}}
  else if(a==='tfm'){w.tfm=v==='111'?'111':'21';}
  else if(a==='b2'||a==='b1'){const i=a==='b2'?0:1;w.tfa[i]=w.tfa[i]===v?'':v;if(w.tfa[1-i]===v)w.tfa[1-i]='';}
  else if(a==='tirar'){pjwTira(w,b);return;}
  else if(a==='ajustar'){const v=PJW_TABLA[w.cls]||PJW_STD;w.met='std';w.pool=PJW_STD.slice();w.asig={};Ficha.AB.forEach((x,i)=>{w.asig[x]=w.pool.indexOf(v[i]);});}
  else if(a==='mas'){const n=w.compra[v];if(n<15&&pjwGastado(w)-PJW_COSTE[n]+PJW_COSTE[n+1]<=PJW_PUNTOS)w.compra[v]=n+1;}
  else if(a==='menos'){if(w.compra[v]>8)w.compra[v]--;}
  else if(a==='sig'){if(pjwValido(w,w.paso)&&w.paso<PJW_PASOS.length-1)w.paso++;else if(w.paso===PJW_PASOS.length-1)return pjwCrear(w);}
  else if(a==='atras'){if(w.paso>0)w.paso--;}
  else if(a==='ir'){const p=+v;if(p<=w.paso||PJW_PASOS.slice(0,p).every((_,i)=>pjwValido(w,i)))w.paso=p;}
  if(w.paso!==p0){w.act='';w.ab='';w.scr=false;window.scrollTo({top:0});}   // paso nuevo: los bloques empiezan de cero y se sube al principio
  pjRender();
}
function pjwCambio(el){
  const w=PJW,k=el.dataset.pjw;if(!w)return false;
  if(k==='el'){const d=el.dataset.k;w.el[d]=el.value;if(d==='e:linaje'&&!pjwDefs(w,'e').some(x=>x.id==='apt'))delete w.el['e:apt'];
    for(let i=0;i<2;i++)for(const amb of ['c','e']){const D=pjwDefs(w,amb);for(const y of Object.keys(w.el))if(y.startsWith(amb+':')){const x=D.find(z=>amb+':'+z.id===y);if(!x||x.ops.length&&!x.ops.some(o=>o.v===w.el[y]))delete w.el[y];}}   // fuera lo que ya no toca (la habilidad del linaje al elegir visión en la oscuridad)
    pjwCjAjusta(w);}   // la especie y la clase pueden dar trucos o dotes que cambian lo que cabe y lo que se ofrece
  else if(k==='mil'||k==='mia'||k==='mitr'||k==='mic'){
    const fu=pjwMiFuentes(w),x=fu.find(y=>y.k===el.dataset.f);if(!x)return false;
    const m=pjwMi(w,x.k);
    if(k==='mil'){if(!x.fija&&PJW_MI[el.value]&&!fu.some(y=>y.k!==x.k&&pjwMi(w,y.k).l===el.value)){m.l=el.value;m.tr=[];m.c='';}}
    else if(k==='mia')m.a=PJW_APT.some(a=>a.v===el.value)?el.value:'';
    else if(k==='mitr'){const i=m.tr.indexOf(el.value);
      if(el.checked&&i<0&&m.tr.length<pjwMiCupo(w,x.k).tr&&pjwMiPool(w,x.k,0).some(s=>s.n===el.value))m.tr.push(el.value);
      else if(!el.checked&&i>=0)m.tr.splice(i,1);}
    else if(el.checked&&pjwMiPool(w,x.k,1).some(s=>s.n===el.value))m.c=el.value;
  }
  else if(k==='tr'||k==='cp'||k==='pp'){
    const c=pjwCjCupo(w);if(!c)return false;
    const L=w[k],i=L.indexOf(el.value),max=k==='tr'?c.tr:k==='pp'?c.pr:c.n1;   // solo entra lo de la lista de la clase y del nivel que toca
    if(el.checked&&i<0&&L.length<max&&pjwCjPool(w,k==='tr'?0:1).some(s=>s.n===el.value)&&(k!=='pp'||w.cp.includes(el.value)))L.push(el.value);
    else if(!el.checked&&i>=0){L.splice(i,1);if(k==='cp'){const j=w.pp.indexOf(el.value);if(j>=0)w.pp.splice(j,1);}}
  }
  else if(k==='arm'){w.arm=w.arm||[];w.arm[+el.dataset.i]=el.value;}   // las armas sencillas del equipo inicial
  else if(k==='hc'||k==='ht'){const e=pjwHerr(w).elec.find(x=>x.k===k);if(!e)return false;const L=w[k]=w[k]||[],i=L.indexOf(el.value);if(el.checked&&i<0&&L.length<e.n&&e.pool.includes(el.value))L.push(el.value);else if(!el.checked&&i>=0)L.splice(i,1);}
  else if(k==='pk'){const x=pjwPk(w).L.find(y=>y.k===el.dataset.f&&y.p.id===el.dataset.k);if(!x)return false;const L=x.sel.slice(),i=L.indexOf(el.value);
    if(el.checked&&i<0&&L.length<x.p.n&&x.cand.some(c=>c.v===el.value))L.push(el.value);else if(!el.checked&&i>=0)L.splice(i,1);w.pk={...w.pk,[x.k]:{...(w.pk||{})[x.k],[x.p.id]:L}};}
  else if(k==='idi'){const I=pjwIdiomas(w),i=w.idi.indexOf(el.value);if(el.checked&&i<0&&w.idi.length<I.n)w.idi.push(el.value);else if(!el.checked&&i>=0)w.idi.splice(i,1);}
  else if(k==='sk'){const i=w.sk.indexOf(el.value);if(el.checked&&i<0)w.sk.push(el.value);else if(!el.checked&&i>=0)w.sk.splice(i,1);pjwHabAjusta(w);}
  else if(k==='skr'){const i=w.sk.indexOf(el.dataset.k);if(i<0||w.sk.includes(el.value)||!pjwHabClase(w.cls).op.includes(el.value))return false;w.sk[i]=el.value;pjwHabAjusta(w);}   // otra en vez de la que repite el trasfondo
  else if(k==='met'){w.met=el.value;w.asig={};w.pool=el.value==='std'?PJW_STD.slice():w.pool;if(el.value==='dados'&&w.pool===PJW_STD)w.pool=PJW_STD.slice();}
  else if(k==='asig')w.asig[el.dataset.a]=+el.value;
  else if(k==='alin'){w.alin=el.value;return true;}
  else if(k==='donde'){w.donde=el.value==='campana'?'campana':'libre';return true;}
  else if(k==='para'){w.para=el.value;return true;}
  else return false;
  pjRender();return true;
}
/* T1: el asistente «paso a paso» es un libro de dos páginas (clases cl-, css/personajes/libro-creador.css) con la carcasa del de la lista (.pl-libro). Los cinco
   pasos son cintas de tela: los mismos botones data-act="pjw" data-w="ir" de siempre (pjwAct decide si se puede ir; la cinta de un paso al que
   aún no se llega solo lleva aria-disabled). Izquierda, «El personaje» que se va construyendo (pjwVivoHTML, se repinta con pjRender como todo el
   asistente); derecha, el paso (pjwPaso) con su pie. La ficha en vivo va en un <details>: sin tocarlo, abierta desde 900 px y cerrada por debajo;
   pjwVivo recuerda, por separado en escritorio y en móvil, lo que hizo el usuario (solo su clic en el resumen: el «toggle» también salta al
   pintar un <details open> y lo dejaría abierto para siempre), para que no se cierre ni se abra solo con cada repintado. */
const pjwVivo={esc:null,mov:null},pjwVivoK=()=>innerWidth>=900?'esc':'mov';
document.addEventListener('click',e=>{const s=e.target.closest&&e.target.closest('#pj-body details.cl-vivo>summary');if(s)pjwVivo[pjwVivoK()]=!s.parentElement.open;});
function pjwVivoHTML(w){
  let R=null;if(w.cls)try{R=pjwResumen(w);}catch{R=null;}   // sin clase no hay resumen (salvaciones, dado de golpe…)
  const C=w.cls&&Ficha.CLASES[w.cls],esp=w.esp?pjwComp('especies',w.esp):null,tf=w.tf?pjwComp('trasfondos',w.tf):null,b=pjwBase(w),fin=pjwFinal(w);
  const hueco='<span class="cl-hueco">'+esc(T('Sin elegir'))+'</span>',nom=(w.nombre||'').trim();
  const linea=[w.cls?T(CLSN[w.cls])+' 1':'',w.esp,w.tf].filter(Boolean).join(' · ');
  const dato=(k,v)=>'<div><dt>'+esc(T(k))+'</dt><dd>'+(v?esc(v):hueco)+'</dd></div>';
  const cifras=[];
  if(C&&b.con){const duro=tf&&fold(tf.dote||'')==='duro'?2:0;cifras.push(['PG',String(Math.max(1,C.d+Math.floor((fin.con-10)/2))+duro)]);}   // los PG de nivel 1, como pjwResumen
  if(C)cifras.push(['Dado de golpe','d'+C.d]);
  {const v=(R&&R.vel)||(esp&&esp.vel)||'';if(v)cifras.push(['Velocidad',String(v)]);}
  const LIS=['Habilidades','Salvaciones','Rasgos elegidos','Trucos','Conjuros de especie','Iniciado en la magia','Libro de conjuros','Conjuros de nivel 1','Conjuros preparados','Idiomas','Dotes y mejoras','Herramientas','Equipo'];
  const datos=R?R.bloques.filter(([k,v])=>LIS.includes(k)&&v&&v!=='—'):[];
  const k=pjwVivoK(),abierto=pjwVivo[k]===null?k==='esc':pjwVivo[k];
  return '<section class="cl-pagina cl-izq" aria-label="'+esc(T('El personaje'))+'">'
    +'<div class="cl-cab"><span class="cl-emb" aria-hidden="true"'+(w.cls?' style="--pj:'+CLSC[w.cls]+'"><svg class="ic"><use href="#i-cls-'+w.cls+'"/></svg>':'>'+ic('people'))+'</span>'
    +'<div class="cl-cab-tx"><p class="cl-miga">'+esc(T('Nuevo personaje')+' · '+T('Paso')+' '+(w.paso+1)+' '+T('de')+' '+PJW_PASOS.length)+'</p>'
    +'<h3 class="cl-titulo'+(nom?' noi18n':' cl-sin')+'">'+esc(nom||T('Sin nombre'))+'</h3></div></div>'
    +'<details class="cl-vivo"'+(abierto?' open':'')+'><summary><span class="cl-linea">'+(linea?esc(linea):esc(T('Aún sin clase ni origen')))+'</span></summary><div class="cl-vivo-in">'
    +'<dl class="cl-origen">'+dato('Clase',w.cls?T(CLSN[w.cls])+' 1':'')+dato('Especie',w.esp)+dato('Trasfondo',w.tf)+(w.alin?dato('Alineamiento',T(w.alin)):'')+'</dl>'
    +'<section class="cl-sec"><h4>'+esc(T('Características'))+'</h4><ul class="cl-car">'+Ficha.AB.map(a=>{const m=Math.floor((fin[a]-10)/2);
      return '<li><abbr title="'+esc(T(PJW_ABN[a]))+'">'+esc(ABK[a])+'</abbr><b>'+(b[a]?fin[a]:'—')+'</b><span>'+(b[a]?(m>=0?'+':'')+m:'&nbsp;')+'</span></li>';}).join('')+'</ul></section>'
    +(cifras.length?'<dl class="cl-cifras">'+cifras.map(c=>'<div><dt>'+esc(T(c[0]))+'</dt><dd>'+esc(c[1])+'</dd></div>').join('')+'</dl>':'')
    +(datos.length?'<dl class="cl-datos">'+datos.map(([k,v])=>'<div><dt>'+esc(T(k))+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>'
      :'<p class="cl-hueco">'+esc(T(w.cls?'Lo que elijas en cada paso aparecerá aquí.':'Elige una clase para empezar a ver su hoja.'))+'</p>')
    +'</div></details></section>';
}
function pjFormHTML(){
  if(!PJW){if(pjMetodo==='rapido')return pjRapidoHTML();if(pjMetodo==='prefab')return pjPrefabHTML();if(pjMetodo!=='std')return pjMetodoHTML();_set_PJW(pjwNuevo());}
  const w=PJW,ult=w.paso===PJW_PASOS.length-1,cuerpo=pjwPaso(w),ok=pjwValido(w,w.paso),fa=ok?[]:pjwFalta(w,w.paso);
  const va=PJW_PASOS.map((_,i)=>pjwValido(w,i)),llega=i=>i<=w.paso||va.slice(0,i).every(Boolean);   // la misma regla que pjwAct (data-w="ir")
  const der='<section class="cl-pagina cl-der"><header class="pjw-cab"><p class="pjw-cnt cl-rotulo">'+esc(T('Paso')+' '+(w.paso+1)+' '+T('de')+' '+PJW_PASOS.length)+'</p>'
    +'<h3 id="pjw-h" class="cl-nombre"><span class="sr-only">'+esc(T('Nuevo personaje'))+' · </span>'+esc(T(PJW_PASOS[w.paso]))+'</h3></header>'
    +'<div class="pjw-cuerpo">'+cuerpo+'</div>'
    +'<div class="pjrow pjw-pie"><button type="button" class="btn ghost" data-act="pjcancel">'+esc(T('Cancelar'))+'</button>'
    +'<span class="pjw-falta'+(ok?' ok':'')+'" role="status">'+esc(ok?'✓ '+T(ult?'Todo listo para crear el personaje':'Paso completo'):fa.length?T('Falta')+': '+fa.join(' · '):'')+'</span>'
    +(w.paso>0?'<button type="button" class="btn" data-act="pjw" data-w="atras">← '+esc(T('Atrás'))+'</button>':'')
    +'<button type="button" class="btn primary" data-act="pjw" data-w="sig"'+(ok?'':' disabled')+'>'+esc(ult?T('Crear personaje'):T('Siguiente')+' →')+'</button></div>'
    +'<span class="cl-esquina" aria-hidden="true"></span></section>';
  return clLibroHTML({attrs:' data-paso="'+w.paso+'"',izq:pjwVivoHTML(w),der,
    cintas:'<ol class="pjw-pasos cl-cintas lgus" aria-label="'+esc(T('Pasos de la creación'))+'">'+PJW_PASOS.map((p,i)=>{const on=i===w.paso,he=i<w.paso,va2=llega(i);
      return '<li><button type="button" data-act="pjw" data-w="ir" data-v="'+i+'" class="cl-cinta lgu'+(on?' on':he?' hecho':'')+(va2?'':' cerrada')+'"'+(on?' aria-current="step"':'')+(va2?'':' aria-disabled="true"')+'><span class="cl-tela"><b class="cl-tela-n">'+(he?'✓':i+1)+'</b><i>'+esc(T(p))+'</i></span></button></li>';}).join('')+'</ol>'});
}
/* Las cintas del asistente con ←/→/↑/↓, Inicio y Fin (como las de la lista): pulsan la cinta de al lado (pjwAct decide si se puede ir) y el foco
   vuelve a la cinta del paso en que se queda */
document.addEventListener('keydown',e=>{
  const b=e.target.closest&&e.target.closest('#pj-body .cl-cinta[data-act="pjw"]');if(!b||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return;
  const l=[...b.closest('.cl-cintas').querySelectorAll('.cl-cinta')],i=l.indexOf(b),n=e.key==='Home'?0:e.key==='End'?l.length-1:(i+(/Right|Down/.test(e.key)?1:-1)+l.length)%l.length;
  e.preventDefault();l[n].click();const a=document.querySelector('#pj-body .cl-cinta[aria-current="step"]');if(a)a.focus();
});

const pjRecBloq=q=>!!q&&(q.rec==='corto'||q.rec==='largo');   // solo se recupera en un descanso, también para el máster; lo «Sin recarga» sí se devuelve a mano
// et (opcional): nombre del recurso; con los anillos encendidos se pinta además un anillo «libres/total» junto a los mismos botones
const pjPips=(max,usados,act,extra,bloq,et)=>{if(et&&anillosOn())return '<span class="anillo-grupo">'+anillo(max-usados,max,{etiqueta:et,texto:max<10?(max-usados)+'/'+max:String(max-usados),valuetext:(max-usados)+' de '+max+' libres'})+pjPips(max,usados,act,extra,bloq)+'</span>';let s='<span class="pips">';for(let i=0;i<max;i++){const libre=i<max-usados;s+='<button type="button" class="pip'+(libre?'':' off')+'" data-act="'+act+'" data-on="'+(libre?1:0)+'"'+extra+(bloq&&!libre?' disabled title="'+esc(T('Se recupera al hacer el descanso'))+'"':'')+' aria-label="'+esc(libre?T('Gastar'):T('Recuperar'))+'"></button>';}return s+'</span>';};
export function _set_pjMetodo(v){return pjMetodo=v;}
export {pjMetodo,PJM,PJ_NOMBRES,PJ_PREFAB,pjwAuto,pjwGenera,pjwPrefabW,pjwPrefab,PJV,pjTabAntes,pjVistaPinta,pjVista,pjVistaCierra,pjwRapido,pjDondeHTML,pjMetCab,pjMetodoHTML,pjRapidoHTML,pjPrefabHTML,pjwAct,pjwCambio,pjFormHTML,pjRecBloq,pjPips};
