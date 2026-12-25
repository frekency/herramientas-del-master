import '../campana/campana-datos.js';
import {esc} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {mesaGrupoSend} from '../mesa/mesa-estudio.js';
import {compFind} from '../compendio/bestiario.js';
import {fold,SPELLS} from '../compendio/conjuros-datos.js';
import {compList,compMods} from '../compendio/compendio.js';
import {pjSyncDiario} from '../diario/diario-datos.js';
import {pjAlCombate,pjCtx,pjPoliticas,pjRender} from './personajes.js';
import {pjCompDeClase} from './creador-personaje.js';
import {pjEspecieDe,pjHv} from './ficha-completa.js';
import {pjDecRefrescar} from './ficha-ventanas.js';
import {fondoAviso} from '../nucleo/descansos-bloqueo-y-aspecto.js';
/* ---------- personajes (motor de ficha: una sola lógica para fichas libres y de campaña) ---------- */
const PJKEY='fichas-v1',PJCKEY='camp-fichas-v1',PJCFG='camp-config-v1';
const CLSN={artifice:'Artífice',barbaro:'Bárbaro',bardo:'Bardo',brujo:'Brujo',clerigo:'Clérigo',druida:'Druida',explorador:'Explorador',guerrero:'Guerrero',hechicero:'Hechicero',mago:'Mago',monje:'Monje',paladin:'Paladín',picaro:'Pícaro'};
const CLSC={artifice:'#4f93a6',barbaro:'#d0453c',bardo:'#c15fa8',brujo:'#7a4bd0',clerigo:'#d9b24a',druida:'#4f9a5a',explorador:'#6f9a3a',guerrero:'#b07a45',hechicero:'#e0663f',mago:'#3d7bd9',monje:'#3aa3a3',paladin:'#e0c060',picaro:'#7c8798'};
const ABN={fue:'Fuerza',des:'Destreza',con:'Constitución',int:'Inteligencia',sab:'Sabiduría',car:'Carisma'};
const ABK={fue:'FUE',des:'DES',con:'CON',int:'INT',sab:'SAB',car:'CAR'};
const PJERR={sin_cupo_prep:'Ya tienes preparados todos los conjuros que puedes: quita uno antes',armadura_pesada:'No puedes hacerlo con armadura pesada',siempre_preparado:'Ese conjuro va siempre preparado: no se cambia',sin_cupo_imb:'Ya mantienes todos los objetos imbuidos que puedes: termina una infusión antes',ya_imbuida:'Esa infusión ya está en otro objeto',falta_tipo:'Elige el tipo de daño',obra:'Un objeto imbuido, de pacto o creado por un rasgo no se guarda en una montura',demasiados_espacios:'Pasas del total de niveles que puedes recuperar',dote_requisitos:'No cumples los requisitos de esa dote',montura_llena:'La montura no puede cargar tanto peso',contiene:'Saca antes lo que lleva dentro ese contenedor',invalido:'Dato no válido',demasiado_grande:'La imagen es demasiado grande',simbolico:'Es el diario del personaje: no se quita ni se cambia',sin_pluma:'Necesitas una pluma en tu inventario para escribir',sin_titulo:'Ponle un título a la entrada',libro:'Un libro con texto no se guarda en una montura',libros_llenos:'Los libros de este personaje no admiten más texto',sin_capacidad:'No cabe: el contenedor no aguanta tanto peso',ya_esta:'Ya tienes ese conjuro',nivel_superior:'Aún no puede lanzar conjuros de ese nivel',mae_bloqueada:'La maestría elegida solo se cambia tras un descanso largo',ya_activo:'Ya está activo',sin_espacio:'No quedan espacios de ese nivel',agotado:'Recurso agotado',sin_dados:'No quedan dados de golpe',dado_invalido:'Resultado de dado no válido',faltan_xp:'Aún no tiene la experiencia necesaria',sin_hito:'El máster aún no ha concedido la subida',nivel_maximo:'Ya es de nivel 20',falta_mejora:'Este nivel exige una mejora de característica o una dote',mejora_invalida:'La mejora no es válida',mejora_no_toca:'Este nivel no da mejora',tope_20:'Una característica no puede pasar de 20',bloqueado:'En un personaje de campaña eso solo cambia al subir de nivel',solo_dm:'Solo el máster puede hacerlo',hp_invalido:'El resultado de PG no es válido',clase_invalida:'Clase no válida',nada_que_devolver:'No hay nada que devolver',vacio:'Escribe algo primero',solo_campana:'Solo en personajes de campaña',sin_nombre:'Ponle un nombre',demasiados:'Hay demasiados',no_existe:'No existe',muerto:'El personaje está muerto: la ficha está bloqueada hasta que el máster lo devuelva a la vida',no_a_cero:'Solo se tira con 0 PG',no_muerto:'El personaje no está muerto',estable:'Ya está estable',otra_campana:'Este personaje ya está en otra campaña: quítalo de ella antes de unirlo a esta',sin_campana:'Elige una campaña'};
var PJROL=(()=>{try{return Store.campaigns.rol()==='jugador'||Store.root.get('pj-rol:'+Store.campaigns.active())==='jugador'?'jugador':'dm';}catch{return 'dm';}})();   // el rol sale de la campaña; el máster puede probar la vista de jugador (por campaña: la clave global antigua «pj-rol» ya no se lee). Cambiar de campaña siempre recarga, así que se calcula una vez
var PJ=[],PJC=[],PJX=[],pjCargado=false,pjSel=null,pjEdit=null,pjRest=null,pjLvl=null,pjModo='';
/* Personajes sin copia (tanda B3): una sola biblioteca de fichas en el dispositivo (fichas-v1, en la raíz: va en las copias de seguridad) con las
   libres y las unidas a cualquier campaña o one-shot. Al cargar se reparte (Personajes.repartir) en PJ (libres), PJC (unidas a la campaña activa)
   y PJX (unidas a otras campañas: solo se ven en la lista de Personajes). La lista de la campaña activa (camp-fichas-v1, formato antiguo, la que
   leen y escriben la sincronización y los grupos) sigue mandando sobre quién está en ella: sus fichas son PJC tal cual, sin tocarlas (así no
   parecen cambios ante la nube), y entran en la biblioteca como unidas a esta campaña (Personajes.desdeFormatoAntiguo). Una ficha de la biblioteca
   unida a la campaña activa que ya no está en su lista (la campaña se vació) o unida a una campaña que ya no existe en el dispositivo (y sin
   uuid remoto) vuelve a «Mis personajes» con su progreso. persistir guarda la unión de las tres listas en la biblioteca y PJC en su campaña. */
const PJMAX=600;
function pjCampAct(){const l=Store.campaigns.active();let r='';try{r=Store.campaigns.remote(l)||'';}catch{}return {l,r};}
const pjBiblioteca=()=>[...PJ,...Personajes.desdeFormatoAntiguo(PJC,Store.campaigns.active()),...PJX];
function pjLoad(){pjCargado=true;
  const rd=(raw,n)=>{try{const a=JSON.parse(raw||'[]');return (Array.isArray(a)?a:[]).slice(0,n).map(Ficha.norm).filter(Boolean);}catch{return [];}};
  const c=pjCampAct(),lib=rd(Store.root.get(PJKEY),PJMAX),leg=rd(Store.get(PJCKEY),200),ids=new Set(leg.map(f=>f.id));
  const R=Personajes.repartir(lib.filter(f=>!ids.has(f.id)),c),camps=Store.campaigns.list();
  const existe=f=>camps.some(x=>(f.campana&&x.id===f.campana)||(f.campanaR&&x.remoto===f.campanaR));
  const suelta=f=>{const q=Ficha.quitar(f,{quien:'',ahora:Date.now()});return q.ok?q.f:f;};
  /* B5: una ficha con campanaR unida a la campaña activa sigue en ella aunque no esté en su lista (la tabla personajes manda: llega de la cuenta o la
     campaña se acaba de traer); solo se sueltan las que no tienen uuid remoto */
  PJ=[...R.PJ,...R.PJC.filter(f=>!f.campanaR).map(suelta),...R.PJX.filter(f=>!existe(f)&&!f.campanaR).map(suelta)];
  PJC=[...leg,...R.PJC.filter(f=>!!f.campanaR)];PJX=R.PJX.filter(f=>existe(f)||!!f.campanaR);
  try{const b=JSON.stringify(pjBiblioteca());if(b!==JSON.stringify(lib))Store.root.set(PJKEY,b);}catch{}   // la lista antigua entra en la biblioteca (sin perderla: camp-fichas-v1 no se toca)
  try{if(pjSyncRec())cambiosPuerta().aplicar({yaPuesto:true,origen:'hoja',efectos:['arreglo','persistir','mesa']});}catch{}
  fondoAviso();   // las hojas de la carta del fondo, ahora que hay personajes cargados
}
/* recursos de clase: se crean y ajustan solos a partir de los datos del compendio (x.prog y x.recursos), sin programar nada por clase */
/* Subclases que traen los módulos activos, por clase: [{sub, mec?}]. Se lee de los módulos y no de compList (no hacen falta copias ni orden) y se recuerda por lista de rasgos. */
const SUBS_MOD=new WeakMap();
function subsDeModulos(cls){
  const out=[];
  for(const md of compMods()){const R=md.rasgos;if(!Array.isArray(R))continue;
    if(!SUBS_MOD.has(R))SUBS_MOD.set(R,R.filter(x=>x&&x.tipo==='Subclase'&&(x.sub||x.base)));
    for(const x of SUBS_MOD.get(R))if(fold(x.cls||'')===fold(cls))out.push({sub:x.sub||x.base,mec:x.mec});}
  return out;
}
function pjDatosClase(){
  const o={};for(const x of compList('clases')){const k=Object.keys(Ficha.CLASES).find(c=>fold(c)===fold(x.n));if(k&&x.prog&&!o[k])o[k]=x;}
  for(const k of Object.keys(o)){const L=subsDeModulos(o[k].n);if(L.length)o[k]=Ficha.conSubclases(o[k],L);}   // subclases de otros manuales (Xanathar, Tasha…) con su mecánica
  return Object.keys(o).length?o:null;   // sin clases cargadas no hay nada que sincronizar (y no se da por hecha la ficha)
}
/* Clases que se pueden elegir al crear un personaje: las 12 del Manual del Jugador siempre, y las de otros manuales (Artífice) solo con su módulo activo, que trae su tabla. */
const CLS_DE_MODULO=['artifice'];
function pjClasesElegibles(){const d=pjDatosClase()||{};return Object.keys(CLSN).filter(k=>!CLS_DE_MODULO.includes(k)||d[k]);}
/* añade a la ficha los rasgos de clase y subclase que le tocan por nivel (con su texto); sin datos del compendio la deja igual */
function pjRasgosNivel(f){const dd=pjDatosClase();if(!dd)return f;try{return Ficha.rasgosNivel(f,dd,compList('rasgos',true));}catch{return f;}}
const EF_EN={'salv:muerte':'salvaciones contra muerte','prueba:atletismo':'Atletismo','ataque':'tu siguiente ataque','salv:des':'salvaciones de Destreza','salv:fue':'salvaciones de Fuerza','prueba:fue':'pruebas de Fuerza','ataque:fue':'ataques con Fuerza','iniciativa':'iniciativa'};
/* efectos de los rasgos de clase: estados con botón y lo que está siempre activo, cada cosa con su origen */
/* Estados que te afectan: el cansancio con sus penalizadores según el nivel y cada estado marcado con lo que provoca (el texto de su regla en el compendio). */
function pjEstadoLineas(n){   // [[título,texto]] de la regla de un estado, sin la frase de introducción
  let r=null;try{r=compFind('reglas',n);}catch{}
  if(!r||!r.d)return [];
  const doc=new DOMParser().parseFromString(String(r.d),'text/html'),out=[];
  for(const p of doc.body.querySelectorAll('p,li')){
    const b=p.querySelector('b,strong,i'),k=b?b.textContent.trim():'',t=p.textContent.trim();
    if(!t||(!k&&/(mientras|cuando) (tengas|est[eé]s)|experimentar[aá]s/i.test(t)))continue;
    out.push(k?[k.replace(/\.$/,''),t.slice(k.length).trim()]:['',t]);}
  return out;
}
/* Salvaciones contra muerte: qué pasa al llegar a 0 PG, con lo que queda según las marcas, y la regla completa desplegable. */
function pjMuerteAyuda(f){
  const ex=f.muerte.ex,fa=f.muerte.fa;
  if(f.hp>0&&!ex&&!fa)return '';   // con PG solo se enseña si hay marcas puestas a mano en los círculos de la izquierda: lo que se marca allí se refleja aquí
  const mx=Ficha.hpMax(f),pl=(n,u,m)=>n+' '+(n===1?u:m),con=f.hp>0,muerto=fa>=3,estable=!muerto&&!con&&ex>=3;
  const cl=muerto?' muerto':estable?' estable':!con?' inconsc':'',tit=muerto?'Ha muerto':estable?'Estable':con?'Salvaciones contra muerte':'A 0 PG: inconsciente, no muerto';
  let est='';
  if(con&&!muerto)est=T('Tiene PG, así que estas marcas no cuentan todavía; solo importan a 0 PG. Al curarle se ponen a 0.');
  else if(muerto)est=T('No se le puede curar ni dañar. Solo la magia (Revivir, Resurrección…) o el máster pueden devolverle a la vida; entonces quita los fallos.');
  else if(estable)est=T('Sigue inconsciente con 0 PG pero ya no tira salvaciones. Si recibe daño vuelve a tirar; si nadie lo cura, recupera 1 PG tras 1d4 horas.');
  else est=T('Al empezar su turno tira 1d20: 10 o más es un éxito y 9 o menos un fallo.')+' '
    +T('Si falla')+': '+(fa+1>=3?T('muere'):T(3-(fa+1)===1?'le quedará':'le quedarán')+' '+pl(3-(fa+1),T('fallo'),T('fallos'))+' '+T('antes de morir'))+'. '
    +T('Si acierta')+': '+(ex+1>=3?T('queda estable'):T(3-(ex+1)===1?'le faltará':'le faltarán')+' '+pl(3-(ex+1),T('éxito'),T('éxitos'))+' '+T('para estabilizarse'))+'. '
    +T('Con un 1 natural son 2 fallos y con un 20 natural recupera 1 PG.');
  const li=(k,t)=>'<li><b>'+esc(T(k))+'.</b> '+esc(T(t))+'</li>';
  return '<div class="pjbox pjmbox'+cl+'" role="status"><h3>'+esc(T(tit))+'</h3>'
    +'<div class="pjmcnt"><span class="pjmex">'+esc(T('Éxitos'))+' <b>'+ex+'/3</b></span><span class="pjmfa">'+esc(T('Fallos'))+' <b>'+fa+'/3</b></span></div>'
    +'<p class="pjmest">'+esc(est)+'</p>'
    +(!muerto&&!estable&&!con?'<div class="pjrow"><button type="button" class="btn primary" data-act="pjsalvm">'+esc(T('Tirar salvación contra muerte'))+'</button></div>':'')
    +'<details class="pjmayuda"><summary>'+esc(T('Cómo funcionan'))+'</summary><ul>'
    +li('A 0 PG no mueres','Caes inconsciente. Al empezar cada uno de tus turnos tiras 1d20 sin modificadores.')
    +li('10 o más','1 éxito.')+li('9 o menos','1 fallo.')
    +li('20 natural','Recuperas 1 PG y vuelves en ti; éxitos y fallos vuelven a 0.')
    +li('1 natural','Cuenta como 2 fallos.')
    +li('3 éxitos','Quedas estable: inconsciente con 0 PG y sin más tiradas. Si nadie te cura, recuperas 1 PG tras 1d4 horas.')
    +li('3 fallos','Mueres.')
    +li('Daño a 0 PG','Cada vez que lo recibes es 1 fallo; un crítico, 2 fallos. También te quita el estado estable.')
    +li('Muerte instantánea','Si el daño que sobra al llegar a 0 PG es igual o mayor que tus PG máximos ('+mx+'), mueres sin tirar. Ahora mismo, un solo golpe de '+(f.temp+mx)+' o más te mataría.')
    +li('Curación','Cualquier curación te levanta con esos PG y pone éxitos y fallos a 0. Un aliado puede estabilizarte con la acción Ayudar: prueba de Sabiduría (Medicina) CD 10.')
    +'</ul></details></div>';
}
function pjEstadosHTML(f){
  const ests=f.defensas.estados||[],ag=f.agot||0,hayC=ests.some(e=>fold(e)==='cansancio');
  if(!ests.length&&!ag)return '';
  const num=v=>String(v).replace('.',','),inm=n=>f.defensas.inm.some(x=>fold(x)===fold(n));
  const fila=(n,etq,cuerpo)=>'<li class="pjestf"><span class="pjestn"><b class="noi18n"'+pjHv('reglas',n)+'>'+esc(n)+'</b>'+(etq||'')+'</span><div class="pjestc">'+cuerpo+'</div></li>';
  const lista=L=>'<ul>'+L.map(([k,t])=>'<li>'+(k?'<b>'+esc(k)+'.</b> ':'')+esc(t)+'</li>').join('')+'</ul>';
  let h='';
  if(ag>0||hayC){
    const L=ag>0?[[T('Tiradas de d20'),'−'+2*ag+' '+T('al resultado')+' (2 × '+T('nivel')+' '+ag+'): '+T('pruebas, habilidades, salvaciones, ataques e iniciativa')+'. '+T('Se resta al final de cada tirada de d20 y se ve en el resultado; no está incluido en los modificadores de la hoja (el daño, la percepción pasiva y las CD no cambian).')],
      [T('Velocidad'),'−'+num(1.5*ag)+' m (1,5 m × '+T('nivel')+' '+ag+'). '+T('Ya está restado en la velocidad de la hoja.')],
      ...(ag>=6?[[T('Nivel 6'),T('mueres')+'.']]:[]),[T('Se quita'),T('1 nivel por descanso largo; con 0 el estado termina')+'.']]:pjEstadoLineas('Cansancio');
    h+=fila('Cansancio',(ag>0?'<span class="pjtag pjpen">'+esc(T('Nivel'))+' '+ag+' / 6</span>':'<span class="pcsub">'+esc(T('Sin niveles: se marcan arriba'))+'</span>')+(inm('Cansancio')?'<span class="pjtag pjsiempre">'+esc(T('Inmune'))+'</span>':''),lista(L));
  }
  for(const n of ests){if(fold(n)==='cansancio')continue;
    const L=pjEstadoLineas(n);
    h+=fila(n,inm(n)?'<span class="pjtag pjsiempre">'+esc(T('Inmune'))+'</span>':'',inm(n)?'<p class="pcsub">'+esc(T('Eres inmune a este estado: no te afecta.'))+'</p>':L.length?lista(L):'<p class="pcsub">'+esc(T('Sin texto de esta regla en el compendio.'))+'</p>');}
  return '<div class="pjbox pjestados"><h3>'+esc(T('Estados que te afectan'))+'</h3><ul class="pjestl">'+h+'</ul></div>';
}
function pjEfectosHTML(f){
  const dd=pjDatosClase();if(!dd)return '';
  const d=Ficha.derivados(f,dd);
  if(!d.estados.length&&!d.ca.length&&!d.vel.length&&!d.ventaja.length&&!d.ataques&&!d.avisos.length&&!d.inmune.length&&!d.cd.length&&!d.cab.length&&!d.resiste.length&&!d.cambios.length&&d.critico>=20)return '';
  const chip=(t,o,c)=>'<span class="pjef'+(c?' '+c:'')+'" title="'+esc(o)+'">'+esc(t)+'</span>';
  let h='<div class="pjbox"><h3>'+esc(T('Efectos de clase'))+'</h3>';
  if(d.estados.length)h+='<div class="pjrow pjest">'+d.estados.map(e=>{
    const q=e.gasta&&f.recursos.find(r=>r.a===e.gasta),pago=Ficha.estadoPago(f,e),sin=pago===false,otro=pago&&pago.alt?' <small>('+pago.coste+' '+esc(T('de'))+' '+esc(pago.alt)+')</small>':'';
    const dec=e.gasta&&Object.keys(Ficha.REC_ESP).find(k=>Ficha.REC_ESP[k].rec===e.gasta);   // recuperar espacios: hay que elegir cuáles
    if(dec)return '<button type="button" class="btn sm" data-act="pjrecesp" data-id="'+dec+'"'+(sin?' disabled':'')+' title="'+esc(e.o+(e.cond?' — '+e.cond:''))+'">'+esc(e.n)+(q?' <small>('+(q.max-q.uso)+')</small>':'')+'</button>';
    return e.activo?'<button type="button" class="btn sm pjbien" data-act="pjdes" data-id="'+esc(e.id)+'" title="'+esc(e.o)+'">'+esc(e.n)+' · '+esc(T('activo'))+' ✕</button>'
      :'<button type="button" class="btn sm" data-act="pjact" data-id="'+esc(e.id)+'"'+(sin?' disabled':'')+' title="'+esc(e.o+(e.cond?' — '+e.cond:'')+(e.dur?' · '+e.dur:''))+'">'+esc(T(e.inst?'Usar':'Activar'))+' '+esc(e.n.toLowerCase())+(otro||(q?' <small>('+(q.max-q.uso)+')</small>':''))+'</button>';}).join('')+'</div>';
  if(d.cambios.length)h+='<div class="pjrow pjest">'+d.cambios.map(x=>{const o=Ficha.cambioOpciones(f,x);   // intercambios entre usos de un rasgo y espacios de conjuro
    return '<button type="button" class="btn sm" data-act="pjcambio" data-id="'+esc(x.id)+'"'+(o.ops.length?'':' disabled')+' title="'+esc(x.o+(x.cond?' — '+x.cond:'')+(o.no?' · '+T(o.no):''))+'">'+esc(T(x.n))+'</button>';}).join('')+'</div>';
  const w=[];
  for(const x of d.ca)w.push(chip('CA '+x.v+' '+T('sin armadura'),x.o+(x.cond?' — '+x.cond:'')));
  for(const x of d.cab)w.push(chip('CA +'+x.v,x.o,'on'));
  for(const x of d.vel)w.push(chip('+'+x.v+' m '+T('velocidad'),x.o+(x.cond?' — '+x.cond:'')));
  if(d.ataques>1)w.push(chip(d.ataques+' '+T('ataques por acción de atacar'),'Ataque adicional'));
  for(const x of d.ventaja)w.push(chip(T('Ventaja')+': '+T(EF_EN[x.en]||x.en)+(x.estado?'':''),x.o+(x.cond?' — '+x.cond:''),x.estado?'on':''));
  for(const x of d.resiste)w.push(chip(T('Resistencia')+': '+x.tipos.join(', '),x.o,'on'));
  for(const x of d.dano)w.push(chip(T('Daño')+' '+(typeof x.v==='number'?'+'+x.v:x.v)+(x.cond?' ('+x.cond+')':''),x.o,'on'));
  if(d.critico<20)w.push(chip(T('Crítico')+' '+d.critico+'–20',T('Crítico mejorado')));
  for(const x of d.inmune)w.push(chip(T('Inmune')+': '+x.estados.join(', '),x.o,x.estado?'on':''));
  for(const x of d.cd)w.push(chip(x.n+' CD '+x.v,x.o));
  for(const x of d.avisos)w.push(chip(x.txt,x.o,'aviso'));
  h+=(w.length?'<div class="pjrow pjefs">'+w.join('')+'</div>':'')+'<p class="pcsub">'+esc(T('Cada efecto indica de dónde viene. Los activos solo valen mientras dura el estado; se terminan con un descanso.'))+'</p></div>';
  return h;
}
/* statblock de un personaje: clase + equipo equipado (objetos del compendio), con el formato de una criatura del bestiario */
/* Un objeto del compendio por su nombre; si no está, por el singular («Dagas» → Daga, «Hachas de mano» → Hacha de mano, «Disfraces» → Disfraz). */
const pjEq=n=>{const L=compList('objetos'),b=k=>L.find(x=>fold(x.n)===k),k=fold(n);return b(k)||b(k.replace(/^(\S+?)s(?= |$)/,'$1'))||b(k.replace(/^(\S+)ces(?= |$)/,'$1z'))||null;};
function pjStatM(f){
  const s=Ficha.statblock(f,pjDatosClase()||{},pjEq,n=>SPELLS[String(n).toLowerCase()]||null),par=(l)=>l.map(x=>[x.n,x.t]);
  const hab=s.hab.map(x=>x.n+' '+(x.b>=0?'+':'')+x.b+(x.pericia?' (pericia)':'')).join(', ');
  const D=k=>f.defensas[k].join(', ');
  return {n:s.n||'Sin nombre',tyl:s.cls+' · '+T('Nivel')+' '+Ficha.nivel(f)+' · '+T('competencia')+' +'+s.pb,
    ac:String(s.ca.v)+(s.ca.o?' ('+s.ca.o+')':''),hp:s.pg.max,sp:s.vel,in:s.ini.v,ab:s.car.map(c=>c.v),sv:s.car.map(c=>c.s),pen:Ficha.penTir(f)||0,   // pen: cansancio, sbHTML lo pasa a sus botones de d20 (data-pen); los valores quedan normales
    sk:hab,vu:D('vul'),re:D('res'),im:D('inm'),se:Ficha.visTxt(Ficha.visDe(f)),pp:s.pp,la:s.idiomas.join(', '),eq:s.equipo.join(', '),
    t:[...par(s.libres.map(x=>({n:x.n,t:'Sin acción. '+x.t}))),...par(s.rasgos),...s.avisos.map(a=>[T('Equipo'),a])],
    a:par(s.acciones),b:par(s.adicionales),r:par(s.reacciones)};
}
const pjTxtVisto=new Set();   // fichas cuyos rasgos sin texto ya se han intentado completar en esta sesión
const pjSinTexto=f=>{const k=f.id+'|'+f.rsinc;if(pjTxtVisto.has(k)||!f.rasgos.some(r=>!r.txt&&r.n.includes(': ')))return false;pjTxtVisto.add(k);return true;};
function pjSyncRec(){
  let cambio=false,tx=null;try{cambio=pjSyncDiario();}catch{}
  const dd=pjDatosClase();if(!dd)return cambio;
  for(const L of [PJ,PJC])for(let i=0;i<L.length;i++){const g=Ficha.sincRecursos(L[i],dd);if(JSON.stringify([g.recursos,g.bon])!==JSON.stringify([L[i].recursos,L[i].bon])){L[i]=g;cambio=true;}
    if(!L[i].otras.armas.length&&!L[i].otras.armaduras.length&&L[i].niveles[0]){const c=pjCompDeClase(L[i].niveles[0].c);if(c.armas.length||c.armaduras.length){L[i]={...L[i],otras:{...L[i].otras,armas:c.armas,armaduras:c.armaduras}};cambio=true;}}
    {const e=pjEspecieDe(L[i]);if(e){const g=Ficha.sincEspecie(L[i],e,n=>(SPELLS[String(n).toLowerCase()]||{}).lv);if(g!==L[i]&&JSON.stringify([g.rasgos,g.recursos,g.lin,g.pgn,g.defensas,g.conjuros,g.habil,g.dotes,g.vel,g.tamano,g.esinc,g.magia])!==JSON.stringify([L[i].rasgos,L[i].recursos,L[i].lin,L[i].pgn,L[i].defensas,L[i].conjuros,L[i].habil,L[i].dotes,L[i].vel,L[i].tamano,L[i].esinc,L[i].magia])){L[i]=g;cambio=true;}}}   // rasgos y recursos de la especie (también en fichas anteriores)
    if(L[i].rsinc!==L[i].niveles.length+'|'+(L[i].subclase||'')||Ficha.daFaltan(L[i],dd).length||pjSinTexto(L[i])){tx=tx||compList('rasgos',true);const r=Ficha.rasgosNivel(L[i],dd,tx);if(r!==L[i]){L[i]=r;cambio=true;}}}   // fichas anteriores: se les ponen los rasgos que les tocan
  return cambio;
}
/* Puerta de cambios a las fichas (bloque cambios-core) con sus piezas reales; se crea la primera vez que se usa.
   Las piezas llaman a pjCtx, pjAlCombate… al usarse, no al crearse: así la puerta sirve aunque se pida antes de que se declaren. */
var CAMBIOS_PUERTA=null;
function cambiosPuerta(){
  const lista=l=>l==='campana'?PJC:l==='libre'?PJ:null;
  return CAMBIOS_PUERTA||(CAMBIOS_PUERTA=Cambios.crear({
    Ficha,rol:()=>PJROL,ctx:()=>pjCtx(),politicas:()=>pjPoliticas(),
    obtener:(l,id)=>(lista(l)||[]).find(x=>x.id===id)||null,
    poner:(l,id,f)=>{const arr=lista(l);if(!arr)return;const i=arr.findIndex(x=>x.id===id);if(i>=0)arr[i]=f;},
    arreglo:()=>pjSyncRec(),
    persistir:()=>{Store.root.set(PJKEY,JSON.stringify(pjBiblioteca()));Store.set(PJCKEY,JSON.stringify(PJC));fondoAviso();},   // la biblioteca con las tres listas y, aparte, la lista de la campaña activa; si lanza, la puerta avisa «No se pudo guardar»; la carta del fondo solo se repinta si cambian nombre, clase, especie, nivel o estado (firma)
    combate:()=>pjAlCombate(),mesa:()=>mesaGrupoSend(),
    pantalla:({hojaCambio})=>{pjRender();if(hojaCambio!==false)pjDecRefrescar();},
    avisar:t=>toast(T(t)),textoError:c=>PJERR[c]}));   // textos en español: los traduce avisar
}
export function _set_PJC(v){return PJC=v;}
export function _set_pjEdit(v){return pjEdit=v;}
export function _set_pjLvl(v){return pjLvl=v;}
export function _set_pjModo(v){return pjModo=v;}
export function _set_pjRest(v){return pjRest=v;}
export function _set_PJROL(v){return PJROL=v;}
export function _set_pjSel(v){return pjSel=v;}
export {PJKEY,PJCKEY,PJCFG,CLSN,CLSC,ABN,ABK,PJERR,PJROL,PJ,PJC,PJX,PJMAX,pjCampAct,pjBiblioteca,pjCargado,pjSel,pjEdit,pjRest,pjLvl,pjModo,pjLoad,pjDatosClase,pjClasesElegibles,pjRasgosNivel,EF_EN,pjEstadoLineas,pjMuerteAyuda,pjEstadosHTML,pjEfectosHTML,pjEq,pjStatM,pjSyncRec,CAMBIOS_PUERTA,cambiosPuerta};
