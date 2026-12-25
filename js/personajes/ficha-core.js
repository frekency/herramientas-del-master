
window.Ficha=(()=>{
/* Motor de ficha de personaje (D&D 2024). Funciones puras: cada operación devuelve {ok:true,f} con una ficha nueva
   o {ok:false,error}. Una única fuente de verdad: la lista de niveles ganados (clase + PG de ese nivel); todo lo demás se deriva.
   origen 'libre' = todo editable; origen 'campana' = nivel, PG máximos y características solo cambian por subir(). */
const AB=['fue','des','con','int','sab','car'];
const XP=[0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000];
// d: dado de golpe · sv: salvaciones · cast: 'full' | 'half' | 'pact' | '' · hab: característica de conjuros · mej: niveles de clase extra con mejora
const CLASES={
  artifice:{d:8,sv:['con','int'],cast:'half',hab:'int'},barbaro:{d:12,sv:['fue','con'],cast:''},bardo:{d:8,sv:['des','car'],cast:'full',hab:'car'},brujo:{d:8,sv:['sab','car'],cast:'pact',hab:'car'},
  clerigo:{d:8,sv:['sab','car'],cast:'full',hab:'sab'},druida:{d:8,sv:['int','sab'],cast:'full',hab:'sab'},explorador:{d:10,sv:['fue','des'],cast:'half',hab:'sab'},
  guerrero:{d:10,sv:['fue','con'],cast:'',mej:[6,14]},hechicero:{d:6,sv:['con','car'],cast:'full',hab:'car'},mago:{d:6,sv:['int','sab'],cast:'full',hab:'int'},
  monje:{d:8,sv:['fue','des'],cast:''},paladin:{d:10,sv:['sab','car'],cast:'half',hab:'car'},picaro:{d:8,sv:['des','int'],cast:'',mej:[10]}};
const MEJ=[4,8,12,16,19]; // nivel de clase con mejora de característica o dote
const DOTE_MEJORA='Mejora de característica';   // la dote general que sube características; se puede repetir
const FULL=[[2],[3],[4,2],[4,3],[4,3,2],[4,3,3],[4,3,3,1],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,2],[4,3,3,3,2,1],[4,3,3,3,2,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1],
  [4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1,1],[4,3,3,3,3,1,1,1,1],[4,3,3,3,3,2,1,1,1],[4,3,3,3,3,2,2,1,1]];
const PACT=[[1,1],[2,1],[2,2],[2,2],[2,3],[2,3],[2,4],[2,4],[2,5],[2,5],[3,5],[3,5],[3,5],[3,5],[3,5],[3,5],[4,5],[4,5],[4,5],[4,5]];
/* Habilidades de D&D 2024 con su característica. Competencia por habilidad: 0 ninguna, 1 competente, 2 pericia. */
const HABIL=[['acrobacias','des'],['animales','sab'],['arcanos','int'],['atletismo','fue'],['engano','car'],['historia','int'],['interpretacion','car'],['intimidacion','car'],['investigacion','int'],
  ['juego','des'],['medicina','sab'],['naturaleza','int'],['percepcion','sab'],['perspicacia','sab'],['persuasion','car'],['religion','int'],['sigilo','des'],['supervivencia','sab']];
const HAB_AB=Object.fromEntries(HABIL);
const HAB_NOM={acrobacias:'Acrobacias',animales:'Trato con animales',arcanos:'Conocimiento arcano',atletismo:'Atletismo',engano:'Engaño',historia:'Historia',interpretacion:'Interpretación',intimidacion:'Intimidación',investigacion:'Investigación',juego:'Juego de manos',medicina:'Medicina',naturaleza:'Naturaleza',percepcion:'Percepción',perspicacia:'Perspicacia',persuasion:'Persuasión',religion:'Religión',sigilo:'Sigilo',supervivencia:'Supervivencia'};
const PERS=['alineamiento','lugar','edad','altura','peso','ojos','piel','pelo','aspecto','personalidad','ideales','vinculos','defectos','historia'];   // texto libre
const PERS_CORTO=['alineamiento','edad','altura','peso','ojos','piel','pelo'];
const OTRAS=['idiomas','armas','armaduras','herramientas'];
/* Competencias que da un rasgo con opción elegida (se anotan solas en «Idiomas y competencias»): [nombre del rasgo, lista, competencia]. */
const EF_COMPETENCIA=[['orden primigenia: guardian','armas','Marciales'],['orden primigenia: guardian','armaduras','Medias'],['orden divina: protector','armas','Marciales'],['orden divina: protector','armaduras','Pesadas']];   // listas libres
/* La orden que eligen el clérigo y el druida a nivel 1 (la pide el creador; en las fichas que no la tienen, queda en «Decisiones»). */
const ORDENES={
  druida:{id:'orden',n:'Orden primigenia',txt:'Te has consagrado a una de las siguientes funciones sacras, a tu elección.',ops:[
    {v:'guardian',n:'Guardián',d:'Te has entrenado para el combate y ganas competencia con armas marciales y entrenamiento con armaduras medias.'},
    {v:'naturalista',n:'Naturalista',d:'Conoces un truco adicional de la lista de conjuros de druida. Además, ganas un bonificador a tus pruebas de Inteligencia (Conocimiento arcano y Naturaleza) igual a tu modificador por Sabiduría (mínimo +1).'}]},
  clerigo:{id:'orden',n:'Orden divina',txt:'Te has consagrado a una de las siguientes funciones sacras, a tu elección.',ops:[
    {v:'protector',n:'Protector',d:'Te has entrenado para la batalla y ganas competencia con armas marciales y entrenamiento con armaduras pesadas.'},
    {v:'taumaturgo',n:'Taumaturgo',d:'Conoces un truco adicional de la lista de conjuros de clérigo. Además, ganas un bonificador a tus pruebas de Inteligencia (Conocimiento arcano y Religión) igual a tu modificador por Sabiduría (mínimo +1).'}]}};
/* Lo mismo para las dotes: [nombre de la dote, lista, competencia]. */
const EF_DOTE_COMP=[['chef','herramientas','Útiles de cocinero'],['envenenador','herramientas','Útiles de envenenador'],['entrenamiento con armas marciales','armas','Marciales']];
const DEFS=['estados','res','inm','vul'];                     // estados activos, resistencias, inmunidades, vulnerabilidades
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const int=(v,a,b,d=0)=>{v=Math.trunc(Number(v));return Number.isFinite(v)?clamp(v,a,b):d;};
const txt=(v,n=80)=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n):'';
const lista=(v,n=60,m=60)=>{const vistos=new Set();return (Array.isArray(v)?v:[]).slice(0,m).map(d=>txt(d,n)).filter(d=>d&&!vistos.has(d.toLowerCase())&&vistos.add(d.toLowerCase()));};
const sinCtl=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,' ').trim().slice(0,n):'';   // conserva saltos de línea
/* Monturas del Manual del Jugador 2024 (equipo › Monturas y otros animales): nombre, capacidad de carga en kg, precio y su perfil (apéndice de criaturas, igual en el Manual de Monstruos 2024):
   CA, PG, velocidad, tamaño en casillas y, si la tiene, visión en la oscuridad en metros. Las plazas no vienen en el manual: un jinete por animal y cuatro en el elefante. */
const MONTURAS=[['Caballo de guerra',270,'400 po',{ca:11,pg:19,vel:'18 m',tam:2,plazas:1}],['Caballo de monta',240,'75 po',{ca:11,pg:13,vel:'18 m',tam:2,plazas:1}],['Caballo de tiro',270,'50 po',{ca:10,pg:15,vel:'12 m',tam:2,plazas:1}],
  ['Camello',225,'50 po',{ca:10,pg:17,vel:'15 m',tam:2,plazas:1,osc:18}],['Elefante',660,'200 po',{ca:12,pg:76,vel:'12 m',tam:3,plazas:4}],['Mastín',97.5,'25 po',{ca:12,pg:5,vel:'12 m',tam:1,plazas:1,osc:18}],
  ['Mula',210,'8 po',{ca:10,pg:11,vel:'12 m',tam:1,plazas:1}],['Poni',112.5,'30 po',{ca:10,pg:11,vel:'12 m',tam:1,plazas:1}]];
const MONTURA_PROPIA={ca:10,pg:15,vel:'12 m',tam:2,plazas:1};   // con lo que nace una montura que no es del manual (un animal grande corriente); todo se puede cambiar
const MAX_MONTURAS=6;
const MAX_LIBROS=12,MAX_ENT_LIBRO=100,MAX_X_LIBRO=6000,MAX_TEXTO_LIBROS=400000;   // libros con texto por personaje, entradas por libro, caracteres por entrada y por todos los libros juntos (la fila de la ficha no pasa de ~1,9 millones)
const mod=v=>Math.floor((v-10)/2);
const nivel=f=>f.niveles.length;
const nivelClase=(f,c)=>f.niveles.filter(n=>n.c===c).length;
const prof=f=>2+Math.floor((Math.max(1,nivel(f))-1)/4);
const clases=f=>{const o={};for(const n of f.niveles)o[n.c]=(o[n.c]||0)+1;return o;};
const tieneDote=(f,n)=>f.dotes.some(d=>fold(d)===n);
const conEstilo=(f,n)=>f.dotes.some(d=>fold(d).replace(/ \(20\d\d\)$/,'')===n);   // dote de estilo de combate, también la versión de otro manual («(2020)»)
/* Bonos fijos que dan los rasgos de clase y subclase (efecto {t:'bono'}): los calcula sincRecursos y quedan en f.bon = {ini,pg,hab:{habilidad:n}}, así valen también donde no están los datos de las clases. */
const bonoDe=(f,k,h)=>f.bon&&f.bon[k]?(h?f.bon[k][h]||0:f.bon[k]):0;
function normBon(x){
  if(!x||typeof x!=='object')return null;const r={},n=v=>int(v,-20,99,0);
  for(const k of ['ini','pg'])if(n(x[k]))r[k]=n(x[k]);
  const h={};for(const [k,v] of Object.entries(x.hab&&typeof x.hab==='object'?x.hab:{}))if(Object.hasOwn(HAB_AB,k)&&n(v))h[k]=n(v);
  if(Object.keys(h).length)r.hab=h;return Object.keys(r).length?r:null;
}
const hpMax=f=>f.niveles.reduce((s,n)=>s+Math.max(1,n.hp+mod(f.car.con)),0)+(f.pgn||0)*f.niveles.length+(tieneDote(f,'duro')?2*f.niveles.length:0)+(tieneDote(f,'don de la fortaleza')?40:0)+bonoDe(f,'pg');   // Duro: +2 PG por nivel   // pgn: PG extra por nivel que da la especie (Aguante enano)
function dg(f){const o={};for(const [c,n] of Object.entries(clases(f)))o[c]={d:CLASES[c].d,total:n,usados:f.dgUsados[c]||0,quedan:n-(f.dgUsados[c]||0)};return o;}
/* Subclases que dan lanzamiento de conjuros a una clase que no lo tiene (lanzadores de un tercio): {subclase sin tildes → {clase, tipo, aptitud}} */
const SUB_CAST={'caballero arcano':{c:'guerrero',cast:'third',hab:'int'},'embaucador arcano':{c:'picaro',cast:'third',hab:'int'},
  'guerrero de la sombra':{c:'monje',hab:'sab'},'guerrero de los elementos':{c:'monje',hab:'sab'}};   // estos dos lanzan algún conjuro con Sabiduría, sin espacios
const subCast=(f,c)=>{const q=SUB_CAST[fold(f.subclase||'')];return q&&q.c===c?q:null;};
const castDe=(f,c)=>CLASES[c].cast||(subCast(f,c)||{}).cast||'';
function espacios(f){
  let lv=0,pact=null;
  for(const [c,n] of Object.entries(clases(f))){const k=castDe(f,c);if(k==='full')lv+=n;else if(k==='half')lv+=Math.ceil(n/2);else if(k==='third'&&n>=3)lv+=Math.ceil(n/3);else if(k==='pact'){const [q,l]=PACT[n-1];pact={n:q,nivel:l};}}
  const s=lv?FULL[Math.min(20,lv)-1].slice():[];while(s.length<9)s.push(0);
  return {nivelCaster:lv,slots:lv&&f.slotsMas?s.map((n,i)=>n+(f.slotsMas[i]||0)):s,base:s,pact};   // base: los de la tabla; slotsMas: los creados de más (Fuente de magia…), que duran hasta el siguiente descanso largo
}
/* nivel de conjuro más alto que puede lanzar: el de su último espacio (lanzadores, medios, terceros y subclases lanzadoras, también en multiclase)
   o el de sus espacios de pacto, el mayor de los dos; 0 si aún no tiene espacios (los trucos no dependen de esto) */
function nivelConjMax(f){const e=espacios(f);let m=0;e.base.forEach((n,i)=>{if(n>0)m=i+1;});return Math.max(m,e.pact?e.pact.nivel:0);}
function norm(x){
  if(!x||typeof x!=='object')return null;
  const f={v:1,id:txt(x.id,40)||'f'+Math.random().toString(36).slice(2,10),nombre:txt(x.nombre)||'Sin nombre',
    origen:x.origen==='campana'?'campana':'libre',campana:x.origen==='campana'?txt(x.campana,40):'',campanaR:x.origen==='campana'?txt(x.campanaR,60):'',dueno:txt(x.dueno,60),   // campanaR: uuid remoto de la campaña a la que está unida (vacío en las fichas antiguas o sin cuenta); dueno: uid de la cuenta del jugador dueño
    metodo:x.metodo==='prefab'||x.metodo==='rapido'?x.metodo:'',   // cómo se creó: paso a paso (vacío), constructor rápido o prefabricado
   
    base:x.origen==='campana'?txt(x.base,40):'',jugador:x.origen==='campana'?txt(x.jugador,40):'',   // copia de campaña: de qué personaje base viene y qué jugador del grupo la lleva
    estado:x.origen==='campana'&&['caido','retirado'].includes(x.estado)?x.estado:'activo',propietario:txt(x.propietario,40),especie:txt(x.especie),trasfondo:txt(x.trasfondo),ca:int(x.ca,0,40,10),vel:txt(x.vel,20)||'9 m',
    car:{},niveles:[],xp:int(x.xp,0,9999999),concedidas:int(x.concedidas,0,20),hp:0,temp:int(x.temp,0,999),dgUsados:{},slotsUsados:Array(9).fill(0),
    pactUsados:0,agot:int(x.agot,0,6),activos:Object.fromEntries(Object.entries(x.activos&&typeof x.activos==='object'?x.activos:{}).filter(([k,v])=>v===true&&/^[a-z_]{1,24}$/.test(k)).slice(0,10)),recursos:[],dotes:[],conjuros:[],mon:{},inventario:[],pendientes:[],notas:txt(x.notas,5000),registro:[],dm:[],
    habil:{},salvac:[],ataques:[],rasgos:[],magia:{hab:'',niv:{},prep:[],sp:[]},defensas:{},otras:{},pers:{},
    subclase:txt(x.subclase,80),titulo:txt(x.titulo,40),rsinc:txt(x.rsinc,40),tamano:txt(x.tamano,20),insp:!!x.insp,pgn:int(x.pgn,0,5),esinc:txt(x.esinc,200),lin:{v:{},insp:false,ap:[]},muerte:{ex:int(x.muerte&&x.muerte.ex,0,3),fa:int(x.muerte&&x.muerte.fa,0,3)},
    muertes:(Array.isArray(x.muertes)?x.muertes:[]).filter(m=>m&&typeof m==='object').slice(-20).map(m=>({t:int(m.t,0,9e15,0),causa:txt(m.causa,200),nota:txt(m.nota,300),vuelta:int(m.vuelta,0,9e15,0),via:txt(m.via,80)}))};
  {const b=normBon(x.bon);if(b)f.bon=b;}
  for(const a of AB)f.car[a]=int(x.car&&x.car[a],1,30,10);
  for(const n of Array.isArray(x.niveles)?x.niveles.slice(0,20):[])if(n&&Object.hasOwn(CLASES,n.c))f.niveles.push({c:n.c,hp:f.niveles.length?int(n.hp,1,CLASES[n.c].d,1):CLASES[n.c].d});
  const cl=clases(f);
  for(const c of Object.keys(cl))f.dgUsados[c]=int(x.dgUsados&&x.dgUsados[c],0,cl[c]);
  {const l=Array.from({length:9},(_,i)=>int(Array.isArray(x.slotsMas)&&x.slotsMas[i],0,20));if(l.some(Boolean)&&espacios(f).nivelCaster)f.slotsMas=l;}
  const e=espacios(f);
  f.slotsUsados=f.slotsUsados.map((_,i)=>int(x.slotsUsados&&x.slotsUsados[i],0,e.slots[i]));
  f.pactUsados=int(x.pactUsados,0,e.pact?e.pact.n:0);
  for(const r of Array.isArray(x.recursos)?x.recursos.slice(0,30):[]){if(!r||typeof r!=='object')continue;const max=int(r.max,0,999);
    f.recursos.push({id:txt(r.id,20)||'r'+f.recursos.length,n:txt(r.n,60),max,uso:int(r.uso,0,max),rec:['corto','largo'].includes(r.rec)?r.rec:'',...(txt(r.a,40)?{a:txt(r.a,40),cor:int(r.cor,0,max),...(int(r.tras,0,max)?{tras:int(r.tras,0,max)}:{})}:{})});}
  f.dotes=(Array.isArray(x.dotes)?x.dotes:[]).slice(0,30).map(d=>txt(d,60)).filter(Boolean);
  f.maestrias=(Array.isArray(x.maestrias)?x.maestrias:[]).slice(0,12).map(n=>txt(n,80)).filter(Boolean);   // tipos de arma elegidos para usar su propiedad de maestría
  f.dec={};for(const [k,v] of Object.entries(x.dec&&typeof x.dec==='object'&&!Array.isArray(x.dec)?x.dec:{}).slice(0,60))if(v&&/^[a-z0-9_-]{1,40}$/.test(k))f.dec[k]=1;   // decisiones pendientes del asistente (ver DEC_REGLAS)
  f.formas=[...new Set((Array.isArray(x.formas)?x.formas:[]).slice(0,30).map(n=>txt(n,80)).filter(Boolean))];   // formas de Forma salvaje que conoce el druida (nombres de bestias del compendio)
  f.eleg={};for(const [k,v] of Object.entries(x.eleg&&typeof x.eleg==='object'&&!Array.isArray(x.eleg)?x.eleg:{}).slice(0,40))if(/^[a-z0-9_]{1,24}$/.test(k)&&txt(v,60))f.eleg[k]=txt(v,60);   // opciones de rasgo elegidas al subir de nivel {id:valor} (terreno del Círculo de la tierra…)
  {const l=lista(x.dacj,60,120);if(l.length)f.dacj=l;}   // conjuros siempre preparados que la clase y la subclase ya le han dado (ver daFaltan)
  f.maesCambio=x.maesCambio?1:0;   // 1 = tras un descanso largo puede cambiar UNA maestría; mientras sea 0 las elegidas no se quitan
  {const vistos=new Set();f.conjuros=(Array.isArray(x.conjuros)?x.conjuros:[]).slice(0,200).map(d=>txt(d,60)).filter(d=>d&&!vistos.has(d.toLowerCase())&&vistos.add(d.toLowerCase()));}   // nombres de conjuros conocidos o preparados
  f.registro=(Array.isArray(x.registro)?x.registro:[]).slice(-200).filter(r=>r&&typeof r==='object').map(r=>({t:int(r.t,0,9e15),a:txt(r.a,30),d:txt(r.d,200),por:txt(r.por,40)}));
  if(f.origen==='campana')f.dm=(Array.isArray(x.dm)?x.dm:[]).slice(-300).filter(r=>r&&typeof r==='object'&&txt(r.txt,3000)).map((r,i)=>({id:txt(r.id,20)||'d'+i,t:int(r.t,0,9e15),tipo:['evento','nota','secreto'].includes(r.tipo)?r.tipo:'nota',txt:txt(r.txt,3000)}));
  for(const k of MON)f.mon[k]=int(x.mon&&x.mon[k],0,9999999);
  f.inventario=(Array.isArray(x.inventario)?x.inventario:[]).slice(0,200).filter(i=>i&&typeof i==='object'&&txt(i.n,80)).map((i,k)=>({id:txt(i.id,20)||'i'+k,n:txt(i.n,80),q:int(i.q,0,99999,1),nota:txt(i.nota,200),eq:ubInv(i)==='equipado',ub:ubInv(i),peso:pesoKg(i.peso),sin:!!i.sin,sint:!!i.sint,uso:int(i.uso,0,999,0),ug:Math.min(int(i.ug,0,999,0),int(i.uso,0,999,0)),rec:['alba','corto','largo'].includes(i.rec)?i.rec:'',mun:!!i.mun,cq:i.cq==null?null:int(i.cq,0,99999,0),en:txt(i.en,20),dia:!!i.dia,...(i.lib&&!i.dia?{lib:true}:{}),...normObra(i)}));
  /* El diario del personaje es un objeto simbólico: uno solo, «Diario de <nombre>», sin peso ni precio, que no se quita, no se compra ni se vende. */
  {const u=f.inventario.find(i=>i.dia);if(u){f.inventario=f.inventario.filter(i=>!i.dia||i===u);Object.assign(u,{id:'dia',n:txt('Diario de '+f.nombre,80),q:1,nota:'',eq:false,ub:'mochila',peso:0,sin:false,sint:false,uso:0,ug:0,mun:false,cq:null,en:'',dia:true});}}
  {const ids=new Set(f.inventario.map(i=>i.id));for(const i of f.inventario)if(i.en&&(i.en===i.id||!ids.has(i.en)||i.dia))i.en='';   // «en» = id del contenedor donde se guarda; si ya no existe, sale a la mochila
   for(const i of f.inventario)if(i.en){const c=f.inventario.find(x=>x.id===i.en);if(c&&c.en)i.en='';}}   // un contenedor dentro de otro no se anida más
  if(f.origen==='campana')f.pendientes=normPendientes(x.pendientes);
  /* libros: lo escrito en los libros del inventario, {id del objeto: [{id,t (título),x (texto)}]}. Va aparte del inventario (grupo «texto») para que escribir no sea una
     propuesta al máster por cada línea; sobrevive mientras exista el objeto (o su alta esté pendiente de aprobar). */
  {const ids=new Set(f.inventario.filter(i=>!i.dia).map(i=>i.id));
   for(const p of f.pendientes)for(const q of p.partes)if(q.c==='inventario'&&Array.isArray(q.despues))for(const i of q.despues)if(i&&typeof i==='object'&&!i.dia&&txt(i.id,20))ids.add(txt(i.id,20));
   f.libros={};
   for(const [k,v] of Object.entries(x.libros&&typeof x.libros==='object'&&!Array.isArray(x.libros)?x.libros:{})){
     if(Object.keys(f.libros).length>=MAX_LIBROS)break;if(k==='__proto__'||!ids.has(k)||!Array.isArray(v))continue;
     const vi=new Set(),L=v.slice(0,MAX_ENT_LIBRO).filter(e=>e&&typeof e==='object').map((e,j)=>{
       let id=txt(e.id,20)||'e'+j;while(vi.has(id))id=id.slice(0,18)+Math.random().toString(36).slice(2,4);vi.add(id);
       return {id,t:txt(e.t,80),x:sinCtl(e.x,MAX_X_LIBRO)};}).filter(e=>e.t||e.x);
     if(L.length)f.libros[k]=L;}}
  f.mnt=normMonturas(x.mnt);f.mntImg={};
  {const v=visNorm(x.vis);if(v)f.vis=v;}   // lo puesto a mano en «Visión y sentidos» (ver visNorm); sin nada a mano, el campo no existe
  /* retrato: «tok» (token cuadrado) e «img» (retrato grande) como data URL de imagen; est: uno por estado activo (furia, forma salvaje…) que sustituye al base mientras dure */
  {const di=(v,max)=>typeof v==='string'&&/^data:image\/(webp|png|jpeg|gif);base64,[A-Za-z0-9+/=]+$/.test(v)&&v.length<=max?v:'';
   const par=(r,max1,max2)=>{const t=di(r&&r.tok,max1),g=di(r&&r.img,max2);return t||g?{...(t?{tok:t}:{}),...(g?{img:g}:{})}:null;};
   const r=x.ret&&typeof x.ret==='object'?x.ret:{},b=par(r,60000,260000),est={};
   for(const [k,v] of Object.entries(r.est&&typeof r.est==='object'?r.est:{}).slice(0,8)){const p=/^[a-z_]{1,24}$/.test(k)&&par(v,60000,260000);if(p)est[k]=p;}
   if(b||Object.keys(est).length)f.ret={...(b||{}),...(Object.keys(est).length?{est}:{})};
   for(const m of f.mnt){const u=di(x.mntImg&&typeof x.mntImg==='object'?x.mntImg[m.id]:'',260000);if(u)f.mntImg[m.id]=u;}}   // imagen de cada montura (retrato como el del personaje)
  /* ficha completa: todo opcional */
  for(const [h] of HABIL){const v=int(x.habil&&x.habil[h],0,2);if(v)f.habil[h]=v;}
  f.salvac=AB.filter(a=>Array.isArray(x.salvac)&&x.salvac.includes(a));
  f.ataques=(Array.isArray(x.ataques)?x.ataques:[]).slice(0,40).filter(a=>a&&typeof a==='object'&&txt(a.n,60)).map((a,k)=>({id:txt(a.id,20)||'a'+k,n:txt(a.n,60),b:int(a.b,-20,40,0),dano:txt(a.dano,40),tipo:txt(a.tipo,30),nota:txt(a.nota,200)}));
  f.rasgos=(Array.isArray(x.rasgos)?x.rasgos:[]).slice(0,MAX_RASGOS).filter(r=>r&&typeof r==='object'&&txt(r.n,80)).map((r,k)=>({id:txt(r.id,20)||'g'+k,n:txt(r.n,80),txt:sinCtl(r.txt,2000),r:f.recursos.some(q=>q.id===r.r)?txt(r.r,20):''}));   // r: recurso que cuenta sus usos
  f.rasgos=limpiaOrden(f.rasgos);
  if(f.eleg.lecciones){const q=f.rasgos.find(y=>fold(y.n)==='invocacion: lecciones de los primeros');if(q){q.n=txt(q.n+' ('+f.eleg.lecciones+')',80);delete f.eleg.lecciones;}}   // fichas de cuando solo se podía elegir una vez
  {const m=x.magia&&typeof x.magia==='object'?x.magia:{};f.magia.hab=AB.includes(m.hab)?m.hab:'';
   for(const n of f.conjuros){const q=m.niv&&int(m.niv[n],0,9);if(q)f.magia.niv[n]=q;}
   f.magia.sp=f.conjuros.filter(n=>Array.isArray(m.sp)&&m.sp.includes(n));   // siempre preparados (de la especie, del Iniciado en la magia…): no se eligen ni cuentan para los preparados a elegir
   f.magia.prep=f.conjuros.filter(n=>f.magia.sp.includes(n)||(Array.isArray(m.prep)&&m.prep.includes(n)));}
  for(const k of DEFS)f.defensas[k]=lista(x.defensas&&x.defensas[k],40,30);
  for(const k of OTRAS)f.otras[k]=lista(x.otras&&x.otras[k],60,40);
  for(const [rg,k,v] of EF_COMPETENCIA)if(f.rasgos.some(r=>fold(r.n)===rg)&&!f.otras[k].some(q=>fold(q)===fold(v)))f.otras[k].push(v);   // lo que da una opción elegida (Guardián: armas marciales y armaduras medias)
  for(const [dt,k,v] of EF_DOTE_COMP)if(f.dotes.some(d=>doteClave(d)===dt)&&!f.otras[k].some(q=>fold(q)===fold(v)))f.otras[k].push(v);   // lo que dan las dotes (Chef, Envenenador, Entrenamiento con armas marciales)
  for(const k of PERS)f.pers[k]=sinCtl(x.pers&&x.pers[k],PERS_CORTO.includes(k)?60:3000);
  /* elecciones de especie: v = lo elegido {id:valor} (se elige una vez y no cambia, como la subclase); insp = inspiración heroica tras el descanso largo (Ingenioso) */
  {const l=x.lin&&typeof x.lin==='object'?x.lin:{},v=l.v&&typeof l.v==='object'&&!Array.isArray(l.v)?l.v:{};
   for(const [k,o] of Object.entries(v).slice(0,10))if(/^[a-z0-9_]{1,24}$/.test(k)&&txt(o,60))f.lin.v[k]=txt(o,60);
   f.lin.insp=!!l.insp;f.lin.ap=(Array.isArray(l.ap)?l.ap:[]).slice(0,80).map(k=>txt(k,80)).filter(Boolean);}   // ap: efectos de especie ya aplicados una vez (lo que se quita a mano no reaparece al subir)
  const mx=hpMax(f);f.hp=x.hp==null?mx:int(x.hp,0,mx,mx);
  return f;
}
/* monturas (hasta 6): del Manual del Jugador (tipo = su nombre, capacidad fija) o propias (tipo '', capacidad a elección). Cada una lleva su propio inventario;
   la imagen va aparte, en mntImg, para no engordar las propuestas del máster. Para el mapa: ca, pg y pgMax, vel (texto en metros), tam (casillas), plazas y, si se le pone a mano, vis;
   las guardadas sin esos campos reciben los de su tipo. */
/* Lo que un rasgo de clase le pone a un objeto del inventario: imb = la infusión del artífice que lleva, imbR = el tipo de daño elegido (Armadura resistente), parte = trozo de la Armadura arcana (botas, casco o arma),
   pac = arma de pacto del brujo y pacT = el tipo de daño que ha elegido para ella, tmp = lo ha creado el rasgo y desaparece con él. */
const PARTES={botas:'Botas de la Armadura arcana',casco:'Casco de la Armadura arcana',arma:'Arma de la Armadura arcana'};
function normObra(i){const o={};if(i.dia)return o;const n=txt(i.imb,80);if(n){o.imb=n;const t=txt(i.imbR,20);if(t)o.imbR=t;if(Object.hasOwn(PARTES,i.parte||''))o.parte=i.parte;}
  if(i.pac){o.pac=1;const t=txt(i.pacT,20);if(t)o.pacT=t;}if(i.tmp)o.tmp=1;return o;}
function normMonturas(l){
  const vistos=new Set(),RECS=['alba','corto','largo'],num=(v,a,b,d)=>v==null||v===''?d:int(v,a,b,d);
  return (Array.isArray(l)?l:[]).slice(0,MAX_MONTURAS).filter(m=>m&&typeof m==='object').map((m,k)=>{
    let id=txt(m.id,20)||'m'+k;while(vistos.has(id))id=id.slice(0,18)+Math.random().toString(36).slice(2,4);vistos.add(id);
    const p=MONTURAS.find(q=>q[0]===m.tipo),d=p?p[3]:MONTURA_PROPIA,pgMax=num(m.pgMax,1,9999,d.pg),vis=visNorm(m.vis),vi=new Set();
    return {id,tipo:p?p[0]:'',nombre:txt(m.nombre,60)||(p?p[0]:'Montura'),cap:p?p[1]:pesoKg(m.cap),desc:sinCtl(m.desc,1000),
      ca:num(m.ca,0,40,d.ca),pg:num(m.pg,0,pgMax,pgMax),pgMax,vel:txt(m.vel,30)||d.vel,tam:num(m.tam,1,6,d.tam),plazas:num(m.plazas,m.comp?0:1,20,m.comp?0:d.plazas),...(vis?{vis}:{}),...(/^[a-z_]{1,24}$/.test(m.comp||'')?{comp:m.comp}:{}),
      inv:(Array.isArray(m.inv)?m.inv:[]).slice(0,100).filter(i=>i&&typeof i==='object'&&txt(i.n,80)).map((i,j)=>{
        let iid=txt(i.id,20)||'i'+j;while(vi.has(iid))iid=iid.slice(0,18)+Math.random().toString(36).slice(2,4);vi.add(iid);
        return {id:iid,n:txt(i.n,80),q:int(i.q,1,99999,1),nota:txt(i.nota,200),peso:pesoKg(i.peso),sint:!!i.sint,uso:int(i.uso,0,999,0),ug:Math.min(int(i.ug,0,999,0),int(i.uso,0,999,0)),rec:RECS.includes(i.rec)?i.rec:'',mun:!!i.mun,cq:i.cq==null?null:int(i.cq,0,99999,0)};})};});
}
/* ---- Visión y sentidos ----
   «vis» es lo puesto a mano, todo opcional y en metros: {osc visión en la oscuridad, ciega, verd verdadera, alc tope de su vista (0, no ve con los ojos), ang ángulo de visión en grados, luz id de Plano.FUENTES que
   lleva encendida al salir al mapa}. En los tres primeros, 0 es «ninguna» y manda sobre lo automático; lo que falta sale solo de los rasgos y las dotes (visAuto). Es la misma forma que usan las
   criaturas y Sentidos.norm (js/combate/sentidos-core.js); este archivo no depende de él. */
const VIS_CAMPOS=['osc','ciega','verd','alc','ang','luz'];
function visNorm(v){
  if(!v||typeof v!=='object'||Array.isArray(v))return null;
  const o={},n=(x,a,b)=>{if(typeof x==='string')x=x.trim()?Number(x.replace(',','.')):NaN;return typeof x==='number'&&Number.isFinite(x)?Math.round(clamp(x,a,b)*100)/100:null;};
  for(const k of ['osc','ciega','verd','alc']){const q=n(v[k],0,1500);if(q!=null)o[k]=q;}
  {const q=n(v.ang,30,360);if(q!=null)o.ang=Math.round(q);}
  if(typeof v.luz==='string'&&/^[a-z]{1,20}$/.test(v.luz))o.luz=v.luz;
  return Object.keys(o).length?o:null;
}
/* Pone (o, con '' o null, devuelve a lo automático) un campo de vis en un objeto que lo lleva: la ficha o una de sus monturas. */
function visPon(o,campo,valor){
  if(!VIS_CAMPOS.includes(campo))return false;
  const v={...(o.vis||{})};
  if(valor==null||valor==='')delete v[campo];else{const q=visNorm({[campo]:valor});if(!q||!(campo in q))return false;v[campo]=q[campo];}
  const r=visNorm(v);if(r)o.vis=r;else delete o.vis;return true;}
const VIS_LEE=re=>s=>{const m=re.exec(s);return m?parseFloat(m[1].replace(',','.')):0;};
const VIS_TXT={osc:VIS_LEE(/visi[oó]n en la oscuridad[^.;\n]{0,60}?(\d+(?:[.,]\d+)?)\s*m\b/i),ciega:VIS_LEE(/(?:visi[oó]n|vista) ciega[^.;\n]{0,60}?(\d+(?:[.,]\d+)?)\s*m\b/i),verd:VIS_LEE(/(?:visi[oó]n|vista) verdadera[^.;\n]{0,60}?(\d+(?:[.,]\d+)?)\s*m\b/i)};
const DOTE_VIS={'acechador':{ciega:3},'lucha a ciegas':{ciega:3},'don de la vision verdadera':{verd:18}};   // de las dotes la ficha solo guarda el nombre
/* Lo que se deduce de la ficha: {osc,ciega,verd en metros, de:{campo: de dónde sale}}. De cada sentido, el mayor; los rasgos que dicen «si ya posees visión en la oscuridad, aumenta en…» se suman al
   final. No cuentan los sentidos de un compañero animal (su «Sentidos:») ni los rasgos que ofrecen varias opciones: no se sabe cuál está elegida. */
function visAuto(f){
  const r={osc:0,ciega:0,verd:0,de:{}},suma=[],pon=(k,v,de)=>{if(v>r[k]){r[k]=v;r.de[k]=de;}};
  for(const g of f.rasgos){
    const t=g.txt.replace(/\*{0,2}Sentidos:[^\n]*/gi,'');if(/elige un[oa]\b|a tu elecci[oó]n/i.test(t)&&!g.n.includes(': '))continue;
    const n=fold(g.n),de=n==='vision en la oscuridad'||/^(linaje|legado|ascendencia)\b/.test(n)?'su especie':g.n,osc=VIS_TXT.osc(t),mas=/ya (?:posees|te proporcionaba) visi[oó]n en la oscuridad[^.]*?aumenta en (\d+)/i.exec(t);
    if(osc&&mas)suma.push([osc,+mas[1],de]);else pon('osc',osc,de);
    if(n.endsWith('vista del diablo'))pon('osc',36,g.n);   // su texto no habla de «visión en la oscuridad»
    pon('ciega',VIS_TXT.ciega(t),de);pon('verd',VIS_TXT.verd(t),de);}
  for(const [v,mas,de] of suma){if(r.osc){r.osc+=mas;r.de.osc+=' y '+de;}else pon('osc',v,de);}
  for(const d of f.dotes)for(const [k,v] of Object.entries(DOTE_VIS[fold(d)]||{}))pon(k,v,d);
  return r;
}
/* Los sentidos que valen: lo puesto a mano y, donde no hay nada, lo automático. alc, ang y luz solo existen a mano. */
const visSobre=(a,vis)=>({osc:a.osc||0,ciega:a.ciega||0,verd:a.verd||0,...(vis||{})});
const visDe=f=>visSobre(visAuto(f),f.vis);
/* Los de una montura: los suyos o los de su tipo. */
const monturaVisAuto=m=>{const p=MONTURAS.find(q=>q[0]===m.tipo);return {osc:p&&p[3].osc||0,ciega:0,verd:0,de:p&&p[3].osc?{osc:'su tipo'}:{}};};
const monturaVis=m=>visSobre(monturaVisAuto(m),m.vis);
/* En texto, como los «Sentidos» de una criatura («visión en la oscuridad 18 m, visión ciega 3 m»); todo: también el alcance, el ángulo y la luz. */
function visTxt(v,todo){v=v||{};const m=n=>String(n).replace('.',',')+' m';
  return [v.osc?'visión en la oscuridad '+m(v.osc):'',v.ciega?'visión ciega '+m(v.ciega):'',v.verd?'visión verdadera '+m(v.verd):'',
    ...(todo?[v.alc!=null?(v.alc?'ve hasta '+m(v.alc):'no ve con los ojos'):'',v.ang?'ángulo de visión '+v.ang+'°':'',v.luz?'lleva luz ('+v.luz+')':'']:[])].filter(Boolean).join(', ');}
const ok=f=>({ok:true,f}),no=error=>({ok:false,error});
const copia=f=>norm(JSON.parse(JSON.stringify(f)));
function anota(f,ctx,a,d){f.registro.push({t:(ctx&&ctx.ahora)||Date.now(),a,d:txt(d,200),por:txt(ctx&&ctx.quien,40)});if(f.registro.length>200)f.registro.splice(0,f.registro.length-200);return f;}
/* Daño: primero los PG temporales. Al llegar a 0 no se muere: se cae inconsciente y empiezan las salvaciones contra muerte (muerte.ex / muerte.fa). Si lo que sobra del golpe al llegar a 0 es igual o mayor
   que los PG máximos, muerte instantánea. Con 0 PG, cada daño es un fallo (dos si es crítico: opt.critico) y quita el estado estable; con 3 fallos el personaje está muerto. */
/* Un personaje está muerto con 3 fallos en las salvaciones contra muerte (o muerte instantánea) o con 6 niveles de cansancio. Su ficha queda bloqueada hasta que lo devuelvan a la vida (revivir). */
const muerto=f=>!!f&&(f.muerte.fa>=3||f.agot>=6);
/* Cada muerte se anota en f.muertes (fecha, causa y, si el máster la escribe, una nota) y se conserva aunque luego lo devuelvan a la vida. */
function muerteReg(g,causa,ctx){g.muertes=(g.muertes||[]).concat([{t:(ctx&&ctx.ahora)||Date.now(),causa:txt(causa,200),nota:'',vuelta:0,via:''}]).slice(-20);}
function dano(f,n,ctx,opt){n=int(n,1,9999);const g=copia(f);if(muerto(g))return no('muerto');
  const mx=hpMax(g);let r=n,nota='',causa='';const t=Math.min(g.temp,r);g.temp-=t;r-=t;
  if(g.hp<=0){
    if(r>0){if(r>=mx){g.muerte.fa=3;nota=' · muerte instantánea';causa='Muerte instantánea: recibió '+r+' de daño estando a 0 PG, igual o más que sus PG máximos ('+mx+')';}
      else{g.muerte.fa=Math.min(3,g.muerte.fa+(opt&&opt.critico?2:1));g.muerte.ex=0;nota=' · fallo'+(opt&&opt.critico?'s (crítico)':'');if(g.muerte.fa>=3)causa='Tercer fallo: recibió '+r+' de daño estando a 0 PG';}}
  }else{
    const hp0=g.hp,sobra=r-g.hp;g.hp=Math.max(0,g.hp-r);
    if(g.hp===0){g.muerte={ex:0,fa:0};if(sobra>=mx){g.muerte.fa=3;nota=' · muerte instantánea';causa='Muerte instantánea: un solo golpe de '+n+' de daño con '+hp0+' PG; lo que sobró al llegar a 0 ('+sobra+') igualó o superó sus PG máximos ('+mx+')';}}
  }
  if(causa)muerteReg(g,causa,ctx);
  return ok(anota(g,ctx,'dano',n+' (temp '+t+')'+nota));}
function curar(f,n,ctx){n=int(n,1,9999);const g=copia(f);if(muerto(g))return no('muerto');const era=g.hp<=0;g.hp=Math.min(hpMax(g),g.hp+n);if(era&&g.hp>0)g.muerte={ex:0,fa:0};return ok(anota(g,ctx,'cura',String(n)));}
/* Salvación contra muerte con el resultado del d20: 10+ éxito, 9- fallo, 1 natural = 2 fallos, 20 natural = recupera 1 PG. 3 éxitos = estable, 3 fallos = muerto. */
/* pen (opcional, 0 por defecto): lo que suma el cansancio al d20 (penTir, ≤ 0). Cuenta para el total (éxito con 10 o más);
   el 1 y el 20 naturales se deciden por el dado, no por el total. */
function salvMuerte(f,d,ctx,pen=0){d=int(d,1,20);pen=Math.min(0,Number(pen)||0);const t=d+pen;const g=copia(f);if(muerto(g))return no('muerto');if(g.hp>0)return no('no_a_cero');if(g.muerte.ex>=3)return no('estable');
  let r;if(d===20){g.hp=1;g.muerte={ex:0,fa:0};r='recupera 1 PG';}else if(d===1){g.muerte.fa=Math.min(3,g.muerte.fa+2);r='2 fallos';}else if(t>=10){g.muerte.ex++;r='éxito';}else{g.muerte.fa++;r='fallo';}
  if(g.muerte.fa>=3)muerteReg(g,'Tres fallos en las salvaciones contra muerte'+(d===1?' (la última fue una pifia: un 1 natural cuenta como 2 fallos)':''),ctx);
  return ok(anota(g,ctx,'muerte','d20 '+d+(pen?' − '+(-pen)+' = '+t:'')+': '+r));}
/* El máster anota quién o qué lo mató, dónde... en la última muerte (si la ficha es anterior y no la tiene, se crea con la causa de la regla). */
function notaMuerte(f,texto,ctx){if(!muerto(f))return no('no_muerto');const g=copia(f);
  if(!g.muertes.length||g.muertes[g.muertes.length-1].vuelta)muerteReg(g,g.agot>=6?'Cansancio de nivel 6':'Tres fallos en las salvaciones contra muerte o muerte instantánea',ctx);
  g.muertes[g.muertes.length-1].nota=txt(texto,300);return ok(anota(g,ctx,'nota_muerte',txt(texto,120)));}
/* Devolver a la vida (lo decide el máster: con un conjuro o a mano): vuelve con los PG indicados (pg:'max' = todos), sin fallos ni éxitos; si murió de cansancio queda en el nivel 5. */
function revivir(f,o,ctx){const g=copia(f);if(!muerto(g))return no('no_muerto');const mx=hpMax(g);
  g.hp=o&&o.pg==='max'?mx:Math.max(1,Math.min(mx,int(o&&o.pg,1,9999,1)));g.muerte={ex:0,fa:0};if(g.agot>=6)g.agot=5;
  const u=g.muertes[g.muertes.length-1];if(u&&!u.vuelta){u.vuelta=(ctx&&ctx.ahora)||Date.now();u.via=txt((o&&o.via)||'a mano',80);}
  return ok(anota(g,ctx,'revivir',txt((o&&o.via)||'a mano',80)+' · '+g.hp+' PG'));}
function temporales(f,n,ctx){if(muerto(f))return no('muerto');const g=copia(f);g.temp=Math.max(g.temp,int(n,0,999));return ok(anota(g,ctx,'temporales',String(g.temp)));}
function usarSlot(f,lv,ctx){const g=copia(f),e=espacios(g);lv=int(lv,1,9);if(g.slotsUsados[lv-1]>=e.slots[lv-1])return no('sin_espacio');g.slotsUsados[lv-1]++;return ok(anota(g,ctx,'espacio','nivel '+lv));}
function usarPact(f,ctx){const g=copia(f),e=espacios(g);if(!e.pact||g.pactUsados>=e.pact.n)return no('sin_espacio');g.pactUsados++;return ok(anota(g,ctx,'pacto','nivel '+e.pact.nivel));}
/* Lanzar un conjuro sin gastar espacio: de qué recursos con usos puede salir y si se lanza a voluntad. → [{id,n,quedan,max}] (id '' = a voluntad) */
const GRATIS_K={'explorador:enemigo_predilecto':'marca del cazador','paladin:castigo':'castigo divino','paladin:corcel':'hallar corcel','brujo:contactar':'contactar con otro plano'};
const A_VOLUNTAD=Object.fromEntries(['armadura de sombras','mascara de los mil rostros','visiones brumosas','vigor infernal','salto sobrenatural','paso ascendente','maestro de las formas innumerables','uno con las sombras','sudario de sombras','susurros del sepulcro','visiones de reinos remotos','pacto de la cadena'].map(k=>[k,1]));
function sinEspacio(f,conj){
  const k=fold(conj),out=[],es=r=>{const n=fold(r.n);if(r.a&&(n===k||[' (',' sin espacio'].some(x=>n.startsWith(k+x))))return true;if(GRATIS_K[r.a]===k)return true;
    if(/^mago:caracteristico_/.test(r.a||''))return fold(f.eleg['caracteristico'+r.a.slice(-1)]||'')===k;
    const g=f.rasgos.find(x=>x.r===r.id&&/^iniciado en la magia/.test(fold(x.n)));return !!g&&fold((/Conjuro de nivel 1: ([^,.]*)/.exec(g.txt)||[])[1]||'')===k;};
  for(const x of f.rasgos){const n=fold(x.n);if(n.startsWith('invocacion: ')){const c=opcClave(n.slice(12));if(A_VOLUNTAD[c]&&OPC_EF[c].da.some(d=>d.l.some(q=>fold(q[0])===k)))out.push({id:'',n:x.n.slice(12)});}}
  if(['maestria1','maestria2'].some(e=>fold(f.eleg[e]||'')===k))out.push({id:'',n:'Maestría sobre conjuros'});
  if(tieneDote(f,'alta magia drow')&&k==='detectar magia')out.push({id:'',n:'Alta magia drow'});
  return out.concat(f.recursos.filter(es).map(r=>({id:r.id,n:r.n,quedan:r.max-r.uso,max:r.max})));
}
function usarRecurso(f,id,ctx){const g=copia(f),r=g.recursos.find(x=>x.id===id);if(!r)return no('no_existe');if(r.uso>=r.max)return no('agotado');r.uso++;return ok(anota(g,ctx,'recurso',r.n));}
function devolverSlot(f,lv,ctx){const g=copia(f);lv=int(lv,1,9);if(g.slotsUsados[lv-1]<=0)return no('nada_que_devolver');g.slotsUsados[lv-1]--;return ok(anota(g,ctx,'espacio devuelto','nivel '+lv));}
function devolverPact(f,ctx){const g=copia(f);if(g.pactUsados<=0)return no('nada_que_devolver');g.pactUsados--;return ok(anota(g,ctx,'pacto devuelto',''));}
function devolverRecurso(f,id,ctx){const g=copia(f),r=g.recursos.find(x=>x.id===id);if(!r)return no('no_existe');if(r.uso<=0)return no('nada_que_devolver');r.uso--;return ok(anota(g,ctx,'recurso devuelto',r.n));}
function nuevoRecurso(f,x,ctx){const g=copia(f);if(g.recursos.length>=30)return no('demasiados');const n=txt(x&&x.n,60);if(!n)return no('sin_nombre');
  g.recursos.push({id:'r'+Math.random().toString(36).slice(2,8),n,max:int(x.max,1,99,1),uso:0,rec:['corto','largo'].includes(x.rec)?x.rec:''});return ok(anota(g,ctx,'recurso nuevo',n));}
function quitarRecurso(f,id,ctx){const g=copia(f),i=g.recursos.findIndex(x=>x.id===id);if(i<0)return no('no_existe');const n=g.recursos[i].n;g.recursos.splice(i,1);return ok(anota(g,ctx,'recurso quitado',n));}
function dmAnotar(f,x,ctx){if(f.origen!=='campana')return no('solo_campana');if(!ctx||ctx.rol!=='dm')return no('solo_dm');const g=copia(f),s=txt(x&&x.txt,3000);if(!s)return no('vacio');if(g.dm.length>=300)return no('demasiados');
  g.dm.push({id:'d'+Math.random().toString(36).slice(2,9),t:int(ctx.ahora,0,9e15,Date.now()),tipo:['evento','nota','secreto'].includes(x.tipo)?x.tipo:'nota',txt:s});return ok(g);}
function dmQuitar(f,id,ctx){if(!ctx||ctx.rol!=='dm')return no('solo_dm');const g=copia(f),i=g.dm.findIndex(r=>r.id===id);if(i<0)return no('no_existe');g.dm.splice(i,1);return ok(g);}
/* dados: [{c:'mago',v:4}, …] — dados de golpe gastados con su resultado */
/* Recursos que dan las clases, leídos de los datos del compendio (x.prog y x.recursos de cada clase). Nada está programado por clase:
   datos = {barbaro:{prog,recursos}, …}. Los recursos creados así llevan a:'clase:id' y se mantienen solos al cambiar de nivel o de característica. */
const MAX_RASGOS=120;   // tope de rasgos por ficha (las clases ya dan más de 60 hasta nivel 20)
function recMax(m,lv,fila,f){
  if(typeof m==='number')return m;if(!m||typeof m!=='object')return 0;
  if(m.col)return Math.max(0,+(fila&&fila.v&&fila.v[m.col])||0);
  if(m.mod)return Math.max(m.min||0,mod(f.car[m.mod])*(m.por||1));   // por: «dos veces tu modificador»
  if(m.pb)return prof(f)*(m.por||1);
  if(m.por_nv)return lv*m.por_nv;
  if(m.f)return Math.max(m.min||0,sumaMod(f,String(m.f).replace(/\blv\b/g,lv)));   // suma: 'lv+lv+int'
  if(m.lv){let r=0;for(const [n,v] of Object.entries(m.lv))if(lv>=+n)r=v;return r;}
  return 0;
}
/* Conjuros que prepara la clase d a su nivel nv cuando la tabla no trae la columna «preparados»: x.prog.prep = {mod,div} → modificador + nivel/div, mínimo 1 (Artífice). null si no va por fórmula. */
function prepFormula(f,d,nv){const p=d&&d.prog&&d.prog.prep;return p&&AB.includes(p.mod)&&f.car[p.mod]>0?Math.max(1,mod(f.car[p.mod])+Math.floor(nv/(p.div||1))):null;}
/* Une a la clase d lo que traen de otros manuales sus subclases (el rasgo de tipo «Subclase» de cada módulo). lista = [{sub, mec?}]; mec = {rec:[…] recursos, ef:[{nv,n,ef}] efectos, niv:{nivel:[evento]}, conj:[{l:[nombres],si?}] conjuros que se suman a la lista de la clase}.
   Devuelve una copia: los datos del compendio no se tocan. Lo que la clase ya trae de una subclase manda sobre lo del módulo. */
function conSubclases(d,lista){
  const L=(Array.isArray(lista)?lista:[]).filter(x=>x&&x.sub);if(!d||!L.length)return d;
  const r={...d,sub:Array.isArray(d.sub)?d.sub.slice():[],subrec:{...d.subrec},subef:{...d.subef},subniv:{...d.subniv},subconj:{...d.subconj}};
  const pon=(o,k,v)=>{if(v&&!Object.keys(o).some(x=>fold(x)===fold(k)))o[k]=v;};
  for(const x of L){
    if(!r.sub.some(n=>fold(n)===fold(x.sub)))r.sub.push(x.sub);
    const m=x.mec;if(!m||typeof m!=='object')continue;
    pon(r.subrec,x.sub,Array.isArray(m.rec)&&m.rec);pon(r.subef,x.sub,Array.isArray(m.ef)&&m.ef);pon(r.subniv,x.sub,m.niv);pon(r.subconj,x.sub,Array.isArray(m.conj)&&m.conj);}
  return r;
}
/* Conjuros que la subclase añade a la lista de la clase (se pueden elegir, no se regalan): los patrones de los manuales de 2014. */
function conjurosExtra(d,sub,el){
  const k=d&&d.subconj&&sub?Object.keys(d.subconj).find(x=>fold(x)===fold(sub)):'';if(!k)return [];
  return d.subconj[k].filter(e=>cumpleSi(e.si,el)).flatMap(e=>e.l||[]);
}
/* Clases cuya lista entera puede usar además la subclase (Alma divina: la de clérigo), también para los trucos: conj:[{cls:'Clérigo'}]. */
function listasExtra(d,sub,el){
  const k=d&&d.subconj&&sub?Object.keys(d.subconj).find(x=>fold(x)===fold(sub)):'';if(!k)return [];
  return d.subconj[k].filter(e=>e.cls&&cumpleSi(e.si,el)).flatMap(e=>e.cls);
}
const cumpleSi=(si,el)=>!si||!si.eleg||Object.entries(si.eleg).every(([a,v])=>(el||{})[a]===v);
/* Condición de un recurso o de un efecto: eleg = opción de rasgo elegida {id:valor}; rasgo = tener ese rasgo en la hoja (una runa concreta). */
const vale=(f,x)=>cumpleSi(x,f.eleg)&&(!x.rasgo||f.rasgos.some(r=>fold(r.n)===fold(x.rasgo)));
/* ---- Rasgos opcionales de clase (El caldero de Tasha) ----
   Los que el Manual de 2024 no da ya. El personaje los añade y los quita en su hoja; se guardan como rasgo «Rasgo opcional: nombre», y aquí está su mecánica, por clase y nombre sin tildes:
   nv = nivel mínimo; rec y ef = recursos y efectos, con el mismo formato que los de las clases; cj = conjuros siempre preparados [nivel de clase, nombre, nivel del conjuro];
   pide = lo que hay que elegir; quita = el rasgo de clase al que reemplaza. Los demás de ese libro (cambiar trucos, metamagia o arcanum al subir) ya los hace la clase. */
const SERVIRSE=(n1,n2,n3)=>({nv:n1,rec:[{id:'servirse',n:'Servirse del poder divino',max:{lv:{[n1]:1,[n2]:2,[n3]:3}},rec:'largo'}],
  ef:[{t:'cambio',id:'servirse',n:'Servirse del poder divino',paga:{rec:'canalizar',n:1},da:{gastado:true},gasta:'servirse',cond:'acción adicional; gastas un uso de Canalizar divinidad y recuperas un espacio gastado de nivel no superior a la mitad de tu competencia'}]});
const OPCIONALES={
  bardo:{'inspiracion magica':{nv:2,ef:[{t:'aviso',txt:'Quien tenga tu dado de Inspiración bárdica puede sumarlo a la curación o al daño de un conjuro suyo, a un solo objetivo'}]},'versatilidad bardica':{nv:4}},
  clerigo:{'servirse del poder divino':SERVIRSE(2,6,18)},
  explorador:{
    'oponente predilecto':{nv:1,quita:'enemigo predilecto',rec:[{id:'oponente',n:'Oponente predilecto',max:{pb:1},rec:'largo'}],
      ef:[{t:'estado',id:'oponente',n:'Oponente predilecto',gasta:'oponente',cond:'al impactar a una criatura; requiere concentración',dur:'1 minuto',txt:'+{d} de daño al oponente una vez por turno',v:{d:{lv:{1:'1d4',6:'1d6',14:'1d8'}}},ef:[{t:'dano',v:{lv:{1:'1d4',6:'1d6',14:'1d8'}},cond:'al oponente, una vez por turno'}]}]},
    'canalizador magico':{nv:2,ef:[{t:'aviso',txt:'Puedes usar un canalizador druídico para tus conjuros de explorador'}]},
    'conciencia primigenia':{nv:3,cj:[[3,'Hablar con los animales',1],[5,'Sentidos de la bestia',2],[9,'Hablar con las plantas',3],[13,'Localizar criatura',4],[17,'Comunión con la naturaleza',5]],
      rec:[[3,'Hablar con los animales'],[5,'Sentidos de la bestia'],[9,'Hablar con las plantas'],[13,'Localizar criatura'],[17,'Comunión con la naturaleza']].map(([nv,n])=>({id:'conc_'+nv,n:n+' (Conciencia primigenia)',nv,max:1,rec:'largo'}))},
    'versatilidad marcial':{nv:4}},
  guerrero:{
    'tecnica superior':{nv:1,pide:{id:'tecnica',t:'lista',n:1,et:'Maniobra',tit:'Técnica superior: maniobra'},rec:[{id:'tecnica',n:'Dado de Técnica superior (d6)',max:1,rec:'corto'}],
      ef:[{t:'aviso',txt:'Técnica superior: un dado de supremacía 1d6; CD de tus maniobras {f} (Fue) o {d} (Des)',v:{f:{f:'8+pb+fue'},d:{f:'8+pb+des'}}}]},
    'versatilidad marcial':{nv:4}},
  hechicero:{'guia magica':{nv:5,ef:[{t:'estado',id:'guia_magica',n:'Guía mágica',inst:true,gasta:'hechiceria',cond:'fallas una prueba de característica',txt:'Repites el d20 y te quedas con la nueva tirada',ef:[]}]}},
  monje:{
    'arma propia':{nv:2,ef:[{t:'marciales',et:'Arma propia'}]},
    'ataque potenciado con ki':{nv:3,ef:[{t:'aviso',txt:'Si gastas 1 punto de concentración o más en tu acción, puedes atacar sin armas o con un arma de monje como acción adicional',acc:'adicional'}]},
    'curacion acelerada':{nv:4,ef:[{t:'estado',id:'curacion_acelerada',n:'Curación acelerada',inst:true,acc:'accion',gasta:'concentracion',coste:2,cond:'acción; 2 puntos de concentración',txt:'Recuperas tu dado de Artes marciales + tu competencia en PG',cura:{dado:{col:'artes_marciales'},mas:{f:'pb'}},ef:[]}]},
    'golpes certeros':{nv:5,ef:[1,2,3].map(n=>({t:'estado',id:'certero_'+'abc'[n-1],n:'Golpe certero +'+n*2,inst:true,gasta:'concentracion',coste:n,cond:'fallas un ataque; '+n+(n===1?' punto':' puntos')+' de concentración',txt:'Sumas +'+n*2+' a esa tirada de ataque',ef:[]}))}},
  paladin:{'servirse del poder divino':SERVIRSE(3,7,15),'versatilidad marcial':{nv:4}}};
const OPCIONAL='Rasgo opcional: ',opcionalN=n=>fold(n).replace(/( \([^)]*\))+$/,'');   // «Guía mágica (nivel 5)» → «guia magica»
function opcionalesDe(f){   // → [{c, lv, n, x}] los que tiene, con su nivel de clase
  const L=f.rasgos.filter(r=>r.n.startsWith(OPCIONAL)).map(r=>r.n.slice(OPCIONAL.length));if(!L.length)return [];
  return Object.entries(clases(f)).flatMap(([c,lv])=>L.map(n=>({c,lv,n,x:(OPCIONALES[c]||{})[opcionalN(n)]})).filter(o=>o.x&&lv>=o.x.nv));
}
const quitado=(f,rasgo)=>!!rasgo&&opcionalesDe(f).some(o=>o.x.quita===fold(rasgo));   // otro rasgo opcional lo reemplaza
/* Los que puede añadir ahora; lista = compList('rasgos') → [{n, cls, d}] */
function opcionalesLibres(f,datos,lista){
  const hay=new Set(f.rasgos.filter(r=>r.n.startsWith(OPCIONAL)).map(r=>opcionalN(r.n.slice(OPCIONAL.length)))),out=new Map();
  for(const [c,lv] of Object.entries(clases(f))){const T=OPCIONALES[c],dn=fold(datos&&datos[c]&&datos[c].n||c);if(!T)continue;
    for(const r of Array.isArray(lista)?lista:[]){if(!r||r.tipo!=='Opción de clase'||fold(r.cls||'')!==dn)continue;const k=opcionalN(r.base||r.n),x=T[k];
      if(x&&lv>=x.nv&&!hay.has(k)&&!out.has(k))out.set(k,{n:String(r.base||r.n).replace(/ \([^)]*\)$/,''),cls:r.cls,d:r.d||''});}}
  return [...out.values()].sort((a,b)=>a.n.localeCompare(b.n,'es'));
}
function opcionalPoner(f,n,d,datos){
  const k=opcionalN(n),x=Object.keys(clases(f)).map(c=>(OPCIONALES[c]||{})[k]&&nivelClase(f,c)>=OPCIONALES[c][k].nv?OPCIONALES[c][k]:null).find(Boolean);if(!x)return no('no_existe');
  if(f.rasgos.some(r=>fold(r.n)===fold(OPCIONAL)+' '+k))return no('ya_esta');
  const antes=daConjuros(f,datos).map(y=>fold(y[0])),r=rasgoAnadir(f,{n:OPCIONAL+n,txt:rasgoTxt(d)});if(!r.ok)return r;const g=r.f;
  if(x.quita){g.rasgos=g.rasgos.filter(q=>fold(q.n)!==x.quita);conjurosFuera(g,antes,datos);}   // el rasgo que reemplaza se va, con sus conjuros
  return ok(sincRecursos(daNiveles(g,datos),datos));
}
function opcionalQuitar(f,n,datos){
  const g=copia(f),r=g.rasgos.find(q=>fold(q.n)===fold(OPCIONAL+n));if(!r)return no('no_existe');
  const x=opcionalesDe(f).find(o=>fold(o.n)===fold(n)),antes=daConjuros(f,datos).map(y=>fold(y[0]));g.rasgos=g.rasgos.filter(q=>q!==r&&!(opcionalN(n)==='arma propia'&&fold(q.n).startsWith('arma propia: ')));
  if(x&&x.x.pide&&g.eleg['op_'+x.x.pide.id]){const m=fold(x.x.pide.et+': '+g.eleg['op_'+x.x.pide.id]);g.rasgos=g.rasgos.filter(q=>fold(q.n)!==m);delete g.eleg['op_'+x.x.pide.id];}
  conjurosFuera(g,antes,datos);if(x&&x.x.quita)g.rsinc='';   // vuelve el rasgo de clase que reemplazaba (rasgosNivel lo pone)
  return ok(sincRecursos(daNiveles(g,datos),datos));
}
/* Quita los conjuros siempre preparados que daba lo de antes y ya no da nada (los de la especie y las dotes se quedan). */
function conjurosFuera(g,antes,datos){
  const son=new Set(daConjuros(g,datos).map(x=>fold(x[0]))),otra=conjurosAjenos(g),fuera=new Set(antes.filter(n=>!son.has(n)&&!otra.has(n)));
  g.conjuros=g.conjuros.filter(n=>!(fuera.has(fold(n))&&g.magia.sp.includes(n)));g.dacj=(g.dacj||[]).filter(n=>!fuera.has(fold(n)));
}
const conjurosAjenos=g=>new Set([...(g.lin.ap||[]).filter(k=>k.includes(':cj:')).map(k=>k.split(':cj:')[1]),...g.dotes.flatMap(n=>((DOTE_EF[fold(n)]||{}).da||[]).flatMap(x=>(x.l||[]).map(y=>fold(y[0]))))]);
/* Arma propia (monje): el arma que cuenta como arma de monje; se cambia tras cualquier descanso. */
function armaPropia(f,n){const g=copia(f);if(!opcionalesDe(g).some(o=>opcionalN(o.n)==='arma propia'))return no('no_existe');n=txt(n,60);g.rasgos=g.rasgos.filter(r=>!fold(r.n).startsWith('arma propia: '));
  return n?rasgoAnadir(g,{n:'Arma propia: '+n,txt:'Cuenta como arma de monje: usa Destreza y tu dado de Artes marciales si te conviene. Puedes elegir otra tras un descanso corto o largo.'}):ok(copia(g));}
/* Versatilidad bárdica: la pericia de una habilidad pasa a otra en la que ya eres competente. */
function periciaCambiar(f,sale,entra){const g=copia(f);if(g.habil[sale]!==2||g.habil[entra]!==1)return no('no_existe');g.habil[sale]=1;g.habil[entra]=2;delete g.dec['bardo-pericia'];return ok(g);}
function recursosClase(f,datos){
  const out=[];
  for(const [c,lv] of Object.entries(clases(f))){
    const d=datos&&datos[c];if(!d)continue;
    const sk=d.subrec&&f.subclase?Object.keys(d.subrec).find(k=>fold(k)===fold(f.subclase)):'',   // recursos de la subclase elegida (x.subrec), p. ej. los dados de Guerrero de los dioses
      ops=opcionalesDe(f).filter(o=>o.c===c),   // y los de los rasgos opcionales, menos los del rasgo al que reemplazan
      lista=[...(Array.isArray(d.recursos)?d.recursos:[]).filter(r=>!ops.some(o=>o.x.quita===fold(r.n))),...(sk?d.subrec[sk]:[]),...ops.flatMap(o=>o.x.rec||[])];
    if(!lista.length)continue;
    const fila=d.prog&&d.prog.filas&&d.prog.filas[lv-1];
    for(const r of lista){
      if(lv<(r.nv||1)||!vale(f,r))continue;
      const max=recMax(r.max,lv,fila,f);if(!(max>0))continue;
      let rec=r.rec==='corto'?'corto':'largo';for(const [n,v] of Object.entries(r.recNv||{}))if(lv>=+n)rec=v==='corto'?'corto':'largo';
      out.push({k:c+':'+r.id,n:r.n,max:Math.min(999,max),rec,cor:rec==='largo'?(r.cor||0):0,tras:r.tras||0});
    }
  }
  return out;
}
/* Usos limitados que dan las dotes y las opciones de clase (invocaciones): [id, nombre, máximo ('pb' = bonificador por competencia), qué descanso los devuelve, id de f.eleg con el conjuro elegido].
   Los del Iniciado en la magia van con su rasgo (aplicaPide y el creador). */
const DOTE_REC={
  'afortunado':[['suerte','Puntos de suerte','pb','largo']],
  'azote de magos':[['mente','Mente robusta',1,'corto']],
  'chef':[['tentempies','Tentempiés tonificantes','pb','largo']],
  'influencia feerica':[['paso','Paso brumoso (Influencia feérica)',1,'largo'],['conj','Conjuro de Influencia feérica',1,'largo','inf_feerica']],
  'influencia sombria':[['invis','Invisibilidad (Influencia sombría)',1,'largo'],['conj','Conjuro de Influencia sombría',1,'largo','inf_sombria']],
  'lanzador ritual':[['rapido','Ritual rápido',1,'largo']],
  'telepatico':[['pens','Detectar pensamientos (Telepático)',1,'largo']],
  'don de la recuperacion':[['ultima','Última defensa',1,'largo'],['vitalidad','Recuperar vitalidad (d10)',10,'largo']],
  'don del destino':[['destino','Mejorar el destino',1,'corto']],
  'alta magia drow':[['levitar','Levitar (Alta magia drow)',1,'largo'],['disipar','Disipar magia (Alta magia drow)',1,'largo']],
  'desvanecerse':[['desv','Desvanecerse',1,'corto']],
  'furia orca':[['furia','Furia orca',1,'corto']],
  'magia de los elfos de los bosques':[['zancada','Zancada prodigiosa (Magia de los elfos)',1,'largo'],['rastro','Pasar sin rastro (Magia de los elfos)',1,'largo']],
  'segunda oportunidad':[['segunda','Segunda oportunidad',1,'corto']],
  'teletransportacion feerica':[['tele','Paso brumoso (Teletransportación feérica)',1,'corto']],
  'adepto de la metamagia':[['meta','Puntos de hechicería (solo metamagia)',2,'largo']],
  'iniciado artifice':[['conj','Conjuro de Iniciado artífice',1,'largo','ini_artifice']]};
const OPC_REC={
  'don de las profundidades':[['prof','Respirar bajo el agua (Don de las profundidades)',1,'largo']],
  'don de los protectores':[['prot','Don de los protectores',1,'largo']],
  'capa de moscas':[['moscas','Capa de moscas',1,'corto']],
  'huida sagaz':[['huida','Libertad de movimiento (Huida sagaz)',1,'largo']],
  'mirada fantasmal':[['mirada','Mirada fantasmal',1,'corto']],
  'tumba de levistus':[['tumba','Tumba de Levistus',1,'corto']],
  'pacto del talisman':[['talisman','Pacto del talismán','pb','largo']],
  'proteccion del talisman':[['proteccion','Protección del talismán','pb','largo']],
  'vinculo del talisman':[['vinculo','Vínculo del talismán','pb','largo']],
  'servidumbre eterna':[['servidumbre','Animar a los muertos (Servidumbre eterna)',1,'largo']]};
/* La dote tal como la conocen las tablas de efectos: las reimpresas de 2020 son las del Manual con otro texto. */
const DOTE_2020={'toque feerico':'influencia feerica','toque sombrio':'influencia sombria'};
const doteClave=n=>{const k=fold(n||''),b=k.replace(/ \(2020\)$/,'');return b===k?k:DOTE_2020[b]||b;};
function recursosDote(f){
  const out=[],pon=(pre,k,L)=>{for(const [id,n,max,rec,el] of L||[])out.push({k:pre+':'+slugE(k)+'_'+id,n:txt(el&&f.eleg[el]?f.eleg[el]+' ('+n.replace(/^Conjuro de /,'')+')':n,60),max:max==='pb'?prof(f):max,rec,cor:0,tras:0});};
  for(const k of new Set(f.dotes.map(doteClave)))pon('dote',k,DOTE_REC[k]);
  for(const k of new Set(f.rasgos.map(x=>fold(x.n)).filter(n=>n.startsWith('invocacion: ')).map(n=>opcClave(n.slice(12)))))pon('opc',k,OPC_REC[k]);
  return out;
}
function sincRecursos(f,datos){
  const defs=[...recursosClase(f,datos),...recursosDote(f)],claves=new Set(defs.map(d=>d.k)),g=copia(f);
  g.recursos=g.recursos.filter(r=>!r.a||claves.has(r.a)||r.a.startsWith('esp:'));   // los de especie los mantiene sincEspecie
  for(const d of defs){
    let r=g.recursos.find(x=>x.a===d.k);
    if(!r){   // un recurso manual con el mismo nombre se adopta en vez de duplicarlo
      r=g.recursos.find(x=>!x.a&&x.n.toLowerCase()===d.n.toLowerCase());
      if(!r){if(g.recursos.length>=30)continue;r={id:'r'+Math.random().toString(36).slice(2,8),n:d.n,max:d.max,uso:d.tras?Math.max(0,d.max-d.tras):0,rec:d.rec};g.recursos.push(r);}
    }
    Object.assign(r,{a:d.k,n:d.n,max:d.max,uso:Math.min(r.uso||0,d.max),rec:d.rec,cor:d.cor,tras:d.tras});   // tras: con cuántos usos se queda tras un descanso largo (las cargas del Mago de guerra empiezan en 1)
  }
  sincCompas(g);
  g.bon=datos?derivados(g,datos).bon:g.bon;   // sin los datos de las clases no se sabe: se queda como estaba
  return norm(g);
}
/* Rasgos de clase y de subclase que corresponden por nivel, copiados a f.rasgos con su texto (sin duplicar por nombre; no quita ni toca los que ya hay).
   datos = {clave:{n,prog:{filas:[{rasgos}]}}} (como recursosClase); textos = entradas {cls,sub,nv,tipo,base|n,d} (compList('rasgos')). Si el rasgo ya tiene un recurso de clase con su nombre, lo enlaza (r). */
/* Fichas ya hechas: con «Orden primigenia: Guardián» (u otra opción) sobra el genérico con todas las opciones, y se quita la tabla de la página que arrastraba el texto (OCR). Se aplica al cargar la ficha. */
function limpiaOrden(R){
  const tabla=/\n?—Espacios de conjuro por cada nivel[\s\S]*$/,dup=r=>['orden primigenia','orden divina'].includes(fold(r.n))&&R.some(o=>fold(o.n).startsWith(fold(r.n)+': '));
  const resto=/\s*N\. de Daño por Maestría furias furia con armas[\d+)(\s]*$/;   // «Conocimiento primigenio» arrastraba el encabezado y las cifras de la tabla «Rasgos de bárbaro»
  if(!R.some(r=>dup(r)||tabla.test(r.txt)||resto.test(r.txt)))return R;
  return R.filter(r=>!dup(r)).map(r=>{let t=r.txt;if(tabla.test(t))t=t.replace(tabla,'').trim();if(resto.test(t))t=t.replace(resto,'').trim();return t!==r.txt?{...r,txt:t}:r;});
}
const inicial=s=>{s=String(s||'');return s.charAt(0).toUpperCase()+s.slice(1);};   // «subclase de bárbaro» (así viene del OCR en algunas clases) → «Subclase de bárbaro»
const rasgoTxt=h=>String(h||'').replace(/<table[\s\S]*?<\/table>/gi,'').replace(/<b>(?:<i>)?([^<]*?)(?:<\/i>)?<\/b>/gi,'**$1**').replace(/<li>/gi,'- ').replace(/<\/(p|li|h\d|tr|div)>|<br\s*\/?>/gi,'\n').replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/[ \t]+/g,' ').replace(/\s*\n\s*/g,'\n').trim();
/* Rasgos de subclases de otros manuales que en 2024 da ya la clase a todos: «Golpes benditos» sustituye al Golpe divino y al Lanzamiento potente de los dominios. */
const SUPLIDOS={clerigo:['golpe divino','lanzamiento potente']};
const suplido=(c,n)=>(SUPLIDOS[c]||[]).includes(fold(n).replace(/\s*\(.*\)\s*$/,''));
function rasgosNivel(f,datos,textos){
  const g0=sincRecursos(f,datos),alDia=g0.rsinc===g0.niveles.length+'|'+(g0.subclase||''),g=alDia&&!daFaltan(g0,datos).length?g0:daNiveles(g0,datos),hay=new Set(g.rasgos.map(r=>fold(r.n))),sc=fold(g.subclase||''),L=Array.isArray(textos)?textos:[],nuevos=[],rellenos=new Map();
  const limpio=rasgoTxt;
  const poner=(c,nm,e)=>{
    const k=fold(nm);
    if(k&&e&&hay.has(k)){const v=g.rasgos.find(r=>!r.txt&&fold(r.n)===k);if(v&&!rellenos.has(v.id))rellenos.set(v.id,limpio(e.d));}   // rasgo guardado sin texto (el compendio aún no lo traía): se completa
    if(!k||hay.has(k)||alDia||quitado(g,nm)||g.rasgos.length+nuevos.length>=MAX_RASGOS)return;   // al día: solo se completan textos y conjuros; un rasgo borrado a mano no vuelve
    if(g.rasgos.some(r=>fold(r.n).startsWith(k+': ')))return;   // «Orden primigenia: Guardián» ya es ese rasgo con la opción elegida: no se añade también el genérico con todas las opciones
    hay.add(k);
    const q=g.recursos.find(r=>r.a&&r.a.startsWith(c+':')&&fold(r.n)===k);
    nuevos.push({id:'g'+Math.random().toString(36).slice(2,8),n:inicial(nm),txt:e?limpio(e.d):'',r:q?q.id:''});};
  for(const [c,lv] of Object.entries(clases(g))){
    const d=datos&&datos[c];if(!d||!d.prog||!Array.isArray(d.prog.filas))continue;const dn=fold(d.n||'');
    for(let i=0;i<Math.min(lv,20);i++)for(const nm of d.prog.filas[i]&&d.prog.filas[i].rasgos||[]){
      const k=fold(nm);if(k==='rasgo de subclase')continue;   // marcador de la tabla: lo dan los rasgos de la subclase elegida
      const k2=fold(String(nm).replace(/\s*\(.*\)\s*$/,'')),   // «Acción súbita (un uso)» → texto de «Acción súbita»
        cand=L.filter(x=>x&&x.tipo==='Rasgo de clase'&&fold(x.cls||'')===dn&&[k,k2].includes(fold(x.base||x.n||'')));
      poner(c,nm,cand.find(x=>x.nv===i+1&&fold(x.base||x.n)===k)||cand.find(x=>fold(x.base||x.n)===k)||cand.find(x=>x.nv===i+1)||cand[0]);}
    if(sc){const deClase=new Set(d.prog.filas.slice(0,lv).flatMap(q=>q.rasgos||[]).map(n=>fold(n).replace(/\s*\(.*\)\s*$/,'')));   // un rasgo de la subclase con el nombre de uno de la clase («Canalizar divinidad») lleva la subclase detrás: son textos distintos
      for(const x of L.filter(x=>x&&x.tipo==='Rasgo de subclase'&&fold(x.cls||'')===dn&&fold(x.sub||'')===sc&&(+x.nv||0)<=lv&&!suplido(c,x.base||x.n)).sort((a,b)=>(+a.nv||0)-(+b.nv||0))){const n=x.base||x.n;poner(c,deClase.has(fold(n))?n+' ('+g.subclase+')':n,x);}}
  }
  const key=g.niveles.length+'|'+(g.subclase||'');   // hasta qué nivel y subclase están al día los rasgos: así lo que se borra a mano no vuelve solo
  for(const q of g.rasgos)if(!q.txt&&!rellenos.has(q.id)){const t=opcionTxt(L,g,datos,q.n);if(t)rellenos.set(q.id,t);}   // «Furia elemental: Golpe primordial»: el texto de esa opción
  const enlaces=new Map();   // rasgos ya guardados que tienen un recurso de clase o subclase con su nombre pero sin enlace (fichas anteriores)
  for(const r of g.rasgos)if(!r.r){const q=g.recursos.find(x=>x.a&&fold(x.n)===fold(r.n));if(q)enlaces.set(r.id,q.id);}
  if(!nuevos.length&&!rellenos.size&&!enlaces.size)return g.rsinc===key?g:norm({...g,rsinc:key});
  const h=copia(g);h.rasgos=h.rasgos.map(r=>rellenos.has(r.id)||enlaces.has(r.id)?{...r,...(rellenos.has(r.id)?{txt:rellenos.get(r.id)}:{}),...(enlaces.has(r.id)?{r:enlaces.get(r.id)}:{})}:r).concat(nuevos);h.rsinc=key;return norm(h);
}
/* El texto de una opción guardada como «Rasgo: Opción»: su párrafo dentro del rasgo que la da o, si el rasgo no lo parte por opciones, el rasgo entero. '' si no es de la clase ni de la subclase. */
function opcionTxt(textos,f,datos,nombre){
  const i=String(nombre).indexOf(': ');if(i<1)return '';const et=fold(nombre.slice(0,i)),op=fold(nombre.slice(i+2)),cl=Object.keys(clases(f)).map(c=>fold(datos&&datos[c]&&datos[c].n||c)),sc=fold(f.subclase||'');
  const x=(Array.isArray(textos)?textos:[]).find(q=>q&&/^Rasgo de (sub)?clase$/.test(q.tipo||'')&&fold(q.base||q.n||'')===et&&cl.includes(fold(q.cls||''))&&(!q.sub||fold(q.sub)===sc));if(!x)return '';
  const p=[...String(x.d||'').matchAll(/<p>\s*<b><i>([^<]*?)\.?\s*<\/i><\/b>([\s\S]*?)(?=<p>\s*<b><i>|$)/g)].find(m=>fold(m[1])===op);
  return sinCtl(rasgoTxt(p?p[2]:x.d),2000);
}
/* ---- Eventos de nivel: qué da y qué pide cada nivel de cada clase y subclase ----
   Todo sale de los datos del compendio: la tabla de la clase (x.prog: rasgos, columnas, espacios), los recursos (x.recursos) y los eventos de tools/niveles-clase.json (x.niv de la clase y x.subniv de cada subclase).
   La hoja no sabe nada de cada clase: para una clase nueva basta añadirla a esos datos. Subir de nivel es como crear un personaje: todo lo que pide el nivel hay que decidirlo antes de confirmar. */
const vdTxt=v=>v>0&&v<1?'1/'+Math.round(1/v):String(v||0);   // 0.25 → «1/4»
const crNum=v=>{const s=String(v==null?'':v).trim();if(s.includes('/')){const [a,b]=s.split('/');return (+a)/(+b)||0;}return +s||0;};
const INVOCADAS=new Set(['bestia de la tierra','bestia del mar','bestia de tierra firme','bestia de los mares','bestia del cielo','insecto gigante','espiritu bestial']);   // invocaciones que el compendio marca como «Bestia» pero no son bestias normales
/* ¿vale esta criatura como forma de Forma salvaje? Bestias (no invocaciones ni enjambres) con VD hasta tope.vd y, salvo que tope.vuelo, sin velocidad de vuelo. */
function formaValida(c,tope){
  if(!c||!/^(beast|bestia)$/i.test(String(c.ty||'').trim()))return false;
  if(INVOCADAS.has(fold(c.n||''))||/invocaci/i.test((c.dudas||[]).join(' '))||/enjambre|swarm/i.test(c.n||''))return false;
  if(crNum(c.cr)>(tope.vd||0))return false;
  return !!tope.vuelo||!/\b(volar|volando|fly|flying)\b/i.test(String(c.sp||''));
}
const subClave=(d,sub)=>d&&d.subniv&&sub?Object.keys(d.subniv).find(k=>fold(k)===fold(sub)):'';
function eventosNivel(d,sub,nv,el){   // eventos del nivel de clase nv: los de la clase y los de la subclase, si cumplen su condición
  const k=subClave(d,sub),L=[...((d&&d.niv&&d.niv[nv])||[]),...((k&&d.subniv[k][nv])||[])];
  return L.filter(e=>cumpleSi(e.si,el));
}
/* Cuántas formas conoce un druida a nivel nv, hasta qué VD y si pueden volar: se suma lo que piden los eventos hasta ese nivel; la subclase (Círculo de la luna) puede subir el VD. */
function formasTope(f,c,datos,nv,sub){
  const d=datos&&datos[c];let n=0,vd=0,vuelo=0;
  for(let i=1;i<=nv;i++)for(const e of eventosNivel(d,sub,i,f&&f.eleg)){
    for(const p of e.pide||[])if(p.t==='formas'){n+=p.n;vd=Math.max(vd,p.vd||0);if(p.vuelo)vuelo=1;}
    for(const p of e.da||[])if(p.t==='vdformas'&&p.div)vd=Math.max(vd,Math.floor(nv/p.div));}
  return {n,vd,vuelo};
}
const formasCupo=(f,datos)=>{const c=Object.keys(clases(f)).find(k=>datos&&datos[k]&&((datos[k].niv&&Object.values(datos[k].niv).some(l=>l.some(e=>(e.pide||[]).some(p=>p.t==='formas'))))));return c?formasTope(f,c,datos,nivelClase(f,c),f.subclase):{n:0,vd:0,vuelo:0};};
/* ---- Dotes al subir de nivel (mejora de característica o dote) ----
   Casi todo sale del texto de la dote del compendio: su requisito (x.req) y el «Aumenta tu puntuación de… en 1, hasta un máximo de 20» (x.d).
   Lo que cada dote pide o da además (habilidad, conjuros, tipo de daño…) está en DOTE_EF, por nombre de la dote sin tildes. n:'pb' = tantas como tu bonificador por competencia. */
const AB_DE={fuerza:'fue',destreza:'des',constitucion:'con',inteligencia:'int',sabiduria:'sab',carisma:'car'};
const ABN_ES={fue:'Fuerza',des:'Destreza',con:'Constitución',int:'Inteligencia',sab:'Sabiduría',car:'Carisma'};
const abLista=s=>[...new Set([...fold(s).matchAll(/fuerza|destreza|constitucion|inteligencia|sabiduria|carisma/g)].map(m=>AB_DE[m[0]]))];
const plano=h=>fold(String(h||'').replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ');
const DOTE_EF={
  'resiliente':{car:'salvac'},
  'habilidoso':{pide:[{id:'dote.hh',t:'habherr',n:3,tit:'Habilidades o herramientas'}]},
  'musico':{pide:[{id:'dote.herr',t:'herramienta',n:3,cat:'instrumento',tit:'Instrumentos musicales'}]},
  'fabricante':{pide:[{id:'dote.herr',t:'herramienta',n:3,cat:'fabricante',tit:'Herramientas de artesano (tabla «Fabricación rápida»)'}]},
  'iniciado en la magia':{lista:true},
  'experto en habilidades':{pide:[{id:'dote.hab',t:'habilidad',n:1,tit:'Habilidad nueva'},{id:'dote.per',t:'pericia',n:1,tit:'Pericia (habilidad con competencia)'}]},
  'mente aguda':{pide:[{id:'dote.hab',t:'habdote',n:1,de:['arcanos','historia','investigacion','naturaleza','religion'],tit:'Habilidad (competencia, o pericia si ya la tienes)'}]},
  'observador':{pide:[{id:'dote.hab',t:'habdote',n:1,de:['investigacion','percepcion','perspicacia'],tit:'Habilidad (competencia, o pericia si ya la tienes)'}]},
  'maestro de armas':{pide:[{id:'dote.mae',t:'maestria',n:1,tit:'Maestría con armas'}]},
  'influencia feerica':{pide:[{id:'dote.cj',t:'conjuro',n:1,nivelMax:1,cls:'*',esc:['Adivinación','Encantamiento'],guarda:'inf_feerica',tit:'Conjuro de nivel 1 (adivinación o encantamiento)'}],da:[{t:'cj',l:[['Paso brumoso',2]]}]},
  'influencia sombria':{pide:[{id:'dote.cj',t:'conjuro',n:1,nivelMax:1,cls:'*',esc:['Ilusionismo','Nigromancia'],guarda:'inf_sombria',tit:'Conjuro de nivel 1 (ilusionismo o nigromancia)'}],da:[{t:'cj',l:[['Invisibilidad',2]]}]},
  'telepatico':{da:[{t:'cj',l:[['Detectar pensamientos',2]]}]},
  'telequinetico':{da:[{t:'cj',l:[['Mano de mago',0]]}]},
  'lanzador ritual':{pide:[{id:'dote.cj',t:'conjuro',n:'pb',nivelMax:1,cls:'*',rit:true,tit:'Conjuros rituales de nivel 1'}]},
  'versado en un elemento':{pide:[{id:'dote.elem',t:'dotelem',n:1,ops:['Ácido','Frío','Fuego','Relámpago','Trueno'],tit:'Tipo de daño'}]},
  'iniciado artifice':{pide:[{id:'dote.tr',t:'truco',n:1,cls:'Artífice',tit:'Truco de artífice'},{id:'dote.cj',t:'conjuro',n:1,nivelMax:1,cls:'Artífice',guarda:'ini_artifice',tit:'Conjuro de artífice de nivel 1'},{id:'dote.herr',t:'herramienta',n:1,cat:'artesano',tit:'Herramientas de artesano'}]},
  'adepto de la metamagia':{pide:[{id:'dote.op',t:'lista',n:2,cls:'Hechicero',et:'Metamagia',nvc:0,fuera:['Conjuros de hechicero adicionales (nivel 1)','Opciones de metamagia (nivel 3)','Versatilidad hechicera (nivel 4)','Guía mágica (nivel 5)'],tit:'Opciones de metamagia'}]},
  'alta magia drow':{da:[{t:'cj',l:[['Detectar magia',1],['Levitar',2],['Disipar magia',3]]}]},
  'magia de los elfos de los bosques':{pide:[{id:'dote.tr',t:'truco',n:1,cls:'Druida',tit:'Truco de druida'}],da:[{t:'cj',l:[['Zancada prodigiosa',1],['Pasar sin rastro',2]]}]},
  'teletransportacion feerica':{da:[{t:'cj',l:[['Paso brumoso',2]]}]},
  'prodigio':{pide:[{id:'dote.hab',t:'habilidad',n:1,tit:'Habilidad nueva'},{id:'dote.herr',t:'herramienta',n:1,cat:'artins',tit:'Herramientas'},{id:'dote.idi',t:'idioma',n:1,tit:'Idioma'},{id:'dote.per',t:'pericia',n:1,tit:'Pericia (habilidad con competencia)'}]},
  'adepto sobrenatural':{pide:[{id:'dote.op',t:'lista',n:1,cls:'Brujo',et:'Invocación',nvc:1,tit:'Invocación sobrenatural'}]},
  'iniciado en combate':{pide:[{id:'dote.est',t:'estilo',n:1,tit:'Estilo de combate'}]},
  'don de la habilidad':{da:[{t:'comp',habil:'todas'}],pide:[{id:'dote.per',t:'pericia',n:1,todas:true,tit:'Pericia (cualquier habilidad)'}]}};
/* Lo que piden o dan además algunas opciones de clase (invocaciones) al elegirlas: sus conjuros van siempre preparados. */
const OPC_EF={
  'pacto del grimorio':{pide:[{id:'opc.grtr',t:'truco',n:3,cls:'*',siempre:true,guarda:'grtr',tit:'Pacto del grimorio: trucos de cualquier clase'},{id:'opc.grri',t:'conjuro',n:2,nivelMax:1,cls:'*',rit:true,siempre:true,guarda:'grri',tit:'Pacto del grimorio: rituales de nivel 1'}]},
  'pacto de la cadena':{da:[{t:'cj',l:[['Encontrar familiar',1]],fijo:true}]},
  ...Object.fromEntries([['armadura de sombras','Armadura de mago',1],['mascara de los mil rostros','Disfrazarse',1],['visiones brumosas','Imagen silenciosa',1],['vigor infernal','Falsa vida',1],['salto sobrenatural','Salto',1],['paso ascendente','Levitar',2],
    ['maestro de las formas innumerables','Alterar el propio aspecto',2],['uno con las sombras','Invisibilidad',2],['sudario de sombras','Invisibilidad',2],['susurros del sepulcro','Hablar con los muertos',3],['visiones de reinos remotos','Ojo arcano',4],
    ['don de las profundidades','Respirar bajo el agua',3],['huida sagaz','Libertad de movimiento',4],['servidumbre eterna','Animar a los muertos',3]].map(([k,n,l])=>[k,{da:[{t:'cj',l:[[n,l]],fijo:true}]}])),
  'lecciones de los primeros':{}};   // se elige una vez por cada dote de origen: «Lecciones de los primeros (Músico)»
const LECCION={id:'opc.dote',t:'doteorigen',n:1,guarda:'lecciones',tit:'Lecciones de los primeros: dote de origen'},RE_LECCION=/^(?:Invocación: )?Lecciones de los primeros \((.+)\)$/i;
const leccionDe=n=>(RE_LECCION.exec(String(n).trim())||[])[1]||'';   // la dote que da
/* Una dote recién llegada que pide elegir algo (Habilidoso, Iniciado en la magia…) fuera de una subida: queda anotada en f.eleg y sale en «Decisiones» (claseFalta, doteElegir). */
const DOTE_PEND=['dotepend','dotepend2','dotepend3'];
function dotePend(g,n){const E=DOTE_EF[doteClave(n)],k=E&&(E.pide||E.lista||E.car)&&DOTE_PEND.find(x=>!g.eleg[x]);if(k)g.eleg[k]=txt(n,60);}
/* Trucos que dan dos de los estilos de combate que no son dotes: el explorador (de druida) y el paladín (de clérigo). */
const ESTILO_TRUCOS={'guerrero druidico':{n:'Guerrero druídico',c:'explorador',cls:'Druida'},'guerrero bendito':{n:'Guerrero bendito',c:'paladin',cls:'Clérigo'}};
const ESTILOS=['combate con armas a dos manos','combate con armas arrojadizas','combate con dos armas','combate sin armas','defensa','duelo','intercepcion','lucha a ciegas','proteccion','tiro con arco',...Object.keys(ESTILO_TRUCOS)];
/* Lo que dice una dote del compendio {n,cat,req,d}: características que puede subir (ab) y hasta dónde (tope), si se repite y sus requisitos. */
function doteLeer(x){
  const t=plano(x&&x.d),r=fold(x&&x.req||''),o={ab:[],tope:20,rep:/repetible\./.test(t)||fold(x&&x.n||'')===fold(DOTE_MEJORA),req:{nv:0,car:null,rasgo:[],entr:''}};
  let m=/aumentas? una puntuacion de caracteristica de tu eleccion en 1, hasta un maximo (?:[a-z]+ )?de (\d+)/.exec(t);
  if(m){o.ab=AB.slice();o.tope=+m[1];}
  else if((m=/(?:aumenta|incrementa) tu puntuacion de ([a-z, ]+?) en 1, hasta un maximo (?:[a-z]+ )?de (\d+)/.exec(t))||(m=/tu puntuacion de ([a-z, ]+?) aumenta en 1, hasta un maximo (?:[a-z]+ )?de (\d+)/.exec(t))){o.ab=abLista(m[1]);o.tope=+m[2];}
  if((m=/nivel (\d+)/.exec(r)))o.req.nv=+m[1];
  if((m=/((?:(?:fuerza|destreza|constitucion|inteligencia|sabiduria|carisma)(?:, | o )?)+) 13 o ?mas/.exec(r)))o.req.car=abLista(m[1]);
  if((m=/rasgo (.+)$/.exec(r)))o.req.rasgo=m[1].split(/ o |, /).map(s=>s.trim()).filter(Boolean);
  if((m=/entrenamiento con (armaduras (?:ligeras|medias|pesadas)|escudos)/.exec(r)))o.req.entr=m[1];
  return o;
}
/* ¿cumple el personaje el requisito de la dote (al nivel de personaje nv)? → {ok, falta:[…]} */
function doteOk(f,x,datos,nv){
  const q=doteLeer(x).req,falta=[],cl=Object.keys(clases(f));
  if(q.nv&&nv<q.nv)falta.push('nivel '+q.nv);
  if(q.car&&!q.car.some(a=>f.car[a]>=13))falta.push(q.car.map(a=>ABN_ES[a]).join(' o ')+' 13');
  if(q.rasgo.length){
    const tabla=new Set();for(const c of cl){const d=datos&&datos[c];if(d&&d.prog&&d.prog.filas)for(let i=0;i<Math.min(nivelClase(f,c),20);i++)for(const n of (d.prog.filas[i]&&d.prog.filas[i].rasgos)||[])tabla.add(fold(n).replace(/\s*\(.*\)\s*$/,''));}
    const lanza=q.rasgo.some(n=>/^(lanzamiento de conjuros|magia del pacto)$/.test(n))&&cl.some(c=>castDe(f,c));
    if(!lanza&&!q.rasgo.some(n=>tabla.has(n)))falta.push('rasgo '+q.rasgo.join(' o '));}
  if(q.entr){
    const pat=/ligeras/.test(q.entr)?/ligera/:/medias/.test(q.entr)?/media/:/pesadas/.test(q.entr)?/pesada/:/escudos/;
    const tengo=cl.some(c=>pat.test(infoClase(datos,c,'Entrenamiento con armaduras')))||f.otras.armaduras.some(a=>pat.test(fold(a)));
    if(!tengo)falta.push('entrenamiento con '+q.entr);}
  return {ok:!falta.length,falta};
}
/* Lo que da y pide la dote x al subir al nivel de personaje nv: {n, ab, tope, pide:[…], da:[…]} (los ids de lo que pide empiezan por «dote.»). */
const MI_LISTAS=['Clérigo','Druida','Mago'],MI_APT=['int','sab','car'];   // Iniciado en la magia: la lista de la que salen sus conjuros (cada vez, una distinta) y su aptitud mágica
const miLibres=f=>MI_LISTAS.filter(l=>!f.dotes.some(d=>fold(d)===fold('Iniciado en la magia ('+l+')'))&&!f.rasgos.some(r=>fold(r.n)===fold('Iniciado en la magia ('+l+')')));
function doteDa(f,x,nv,pick){
  const I=doteLeer(x),E=DOTE_EF[doteClave(x.n)]||{},pide=[],da=[];
  if(E.lista){
    const ops=miLibres(f),l=((pick||{})['dote.lista']||[])[0];
    pide.push({id:'dote.lista',t:'dotelista',n:1,ops,tit:'Lista de conjuros',dote:true},{id:'dote.apt',t:'dotelista',n:1,ops:MI_APT,tit:'Aptitud mágica',dote:true});
    if(ops.includes(l))pide.push({id:'dote.tr',t:'truco',n:2,cls:l,tit:'Trucos',dote:true},{id:'dote.cj',t:'conjuro',n:1,nivelMax:1,cls:l,tit:'Conjuro de nivel 1',dote:true});}
  if(E.car==='salvac'){const sv=salvas(f);pide.push({id:'dote.car',t:'dotecar',n:1,ops:AB.filter(a=>!sv.includes(a)&&f.car[a]<I.tope),tope:I.tope,salv:true,tit:'Característica (sube +1 y ganas su salvación)',dote:true});}
  else if(I.ab.length)pide.push({id:'dote.car',t:'dotecar',n:1,ops:I.ab.filter(a=>f.car[a]<I.tope),tope:I.tope,tit:'Característica que sube +1',dote:true});
  for(const p of E.pide||[])pide.push({...p,n:p.n==='pb'?2+Math.floor((Math.max(1,nv)-1)/4):p.n,dote:true});
  for(const g of E.da||[])da.push({...g,dote:true});
  return {n:x.n,ab:I.ab,tope:I.tope,pide,da};
}
/* Dotes que puede elegir ahora en vez de subir características («u otra dote de tu elección para la que cumplas las condiciones»): generales, de origen y, desde el nivel 19, dones épicos;
   las de estilo de combate, si la clase tiene ese rasgo; sin repetir las que no se repiten y con alguna característica que pueda subir. */
/* Las dotes raciales de Xanathar: su requisito nombra la especie («Elfo (drow)», «Humano, semielfo o semiorco», «Enano o raza Pequeña») y, entre paréntesis, el linaje. */
function dotePorEspecie(f,x){
  const e=fold(f.especie||'').replace(/^orco$/,'semiorco'),r=fold(x.req||''),m=/\(([^)]+)\)/.exec(r),lin=fold((f.lin&&f.lin.v||{}).linaje||'');if(!e)return false;
  if(/raza pequena/.test(r)&&(fold(f.tamano||'')==='pequeno'||e==='mediano'||e==='gnomo'))return true;
  if(!r.replace(/\([^)]*\)/g,'').split(/,| o /).some(q=>q.trim()===e))return false;
  return !m||!lin||fold(m[1]).replace(/^de los /,'').includes(lin.replace(/_/g,' ').replace(/^de los /,''));
}
function dotesElegibles(f,lista,datos,nv){
  const tiene=new Set(f.dotes.map(fold));
  return (Array.isArray(lista)?lista:[]).filter(x=>{
    if(!x||!x.n||fold(x.n)===fold(DOTE_MEJORA))return false;
    const c=fold(x.cat||'');if(!['general','origen','estilo de combate'].includes(c)&&!(c==='don epico'&&nv>=19)&&!(c==='racial'&&dotePorEspecie(f,x)))return false;
    if(tiene.has(fold(x.n))&&!doteLeer(x).rep)return false;
    if(!doteOk(f,x,datos,nv).ok)return false;
    return doteDa(f,x,nv).pide.every(p=>!['dotecar','dotelista'].includes(p.t)||p.ops.length);
  }).map(x=>{const q=doteDa(f,x,nv);return {n:x.n,cat:x.cat,req:x.req||'',ab:q.ab,tope:q.tope};});
}
/* Todo lo que pasa al subir un nivel de la clase c (lo que sube, lo que da solo y lo que hay que elegir). sel = lo que ya se eligió en la ventana (subclase, eleg), textos = compList('rasgos').
   → {c,nc,sub,rasgos,cambia:[{id,n,de,a}],espacios,recursos:[{n,de,a}],da:[…],pide:[{id,t,n,…}]}  (null si la clase no tiene datos) */
function nivelDa(f,c,datos,sel,textos,esp){
  sel=sel||{};esp=esp||sel.esp;const d=datos&&datos[c];if(!d||!d.prog||!Array.isArray(d.prog.filas)||!Object.hasOwn(CLASES,c))return null;
  const nc=nivelClase(f,c)+1,fila=d.prog.filas[nc-1],ant=d.prog.filas[nc-2];if(!fila)return null;
  const sub=sel.subclase||f.subclase||'',el={...(f.eleg||{}),...(sel.eleg||{})},C=CLASES[c];
  const o={c,nc,sub,rasgos:fila.rasgos.filter(n=>fold(n)!=='rasgo de subclase'),cambia:[],espacios:null,recursos:[],da:[],pide:[],dotes:[]};
  if(sub)for(const x of Array.isArray(textos)?textos:[])if(x&&x.tipo==='Rasgo de subclase'&&fold(x.cls||'')===fold(d.n||'')&&fold(x.sub||'')===fold(sub)&&((+x.nv||0)===nc||!f.subclase&&(+x.nv||0)<nc)&&!suplido(c,x.base||x.n))o.rasgos.push(x.base||x.n);   // al elegirla llegan también los que un manual de 2014 daba a niveles 1 y 2
  const marca=!!fila.sub||fila.rasgos.some(n=>/^subclase de /.test(fold(n)));   // fila.sub: el rasgo tiene otro nombre («Especialista artífice»); «Subclase de druida»: el nivel en que se elige (los siguientes dicen «Rasgo de subclase»)
  const eligeSub=marca&&!f.subclase&&(!f.niveles.length||f.niveles[0].c===c);
  if(eligeSub)o.pide.push({id:'subclase',t:'subclase',n:1,ops:Array.isArray(d.sub)?d.sub.slice():[]});
  if(MEJ.includes(nc)||(C.mej||[]).includes(nc))o.pide.push({id:'mejora',t:'mejora',n:1});
  const maxLv=fila.pacto?fila.pacto.nv:(fila.esp||[]).filter(x=>x>0).length,libro=Object.values(d.niv||{}).some(l=>l.some(e=>(e.pide||[]).some(p=>p.t==='libro')));   // con libro de conjuros, los preparados salen del libro
  for(const col of d.prog.cols||[]){
    const a=fila.v?fila.v[col.id]:null,b=ant&&ant.v?ant.v[col.id]:null;if(a===b)continue;
    o.cambia.push({id:col.id,n:col.n,de:b,a});
    const dl=(typeof a==='number'?a:0)-(typeof b==='number'?b:0);
    if(col.id==='trucos'&&dl>0)o.pide.push({id:'trucos',t:'truco',n:dl,cls:d.n});
    if(col.id==='preparados'&&dl>0&&maxLv>0)o.pide.push({id:'preparados',t:'conjuro',n:dl,cls:d.n,nivelMax:maxLv,...(libro?{desde:'libro'}:{})});
    if(col.id==='maestrias'&&dl>0)o.pide.push({id:'maestria',t:'maestria',n:dl,cls:d.n,melee:c==='barbaro',tit:'Maestría con armas'});   // el bárbaro y el guerrero dominan más tipos de arma al subir
  }
  {const a=prepFormula(f,d,nc),b=nc>1?prepFormula(f,d,nc-1):0;   // preparados por fórmula: lo que sube el nivel (lo que añada una mejora de característica se prepara en la hoja)
    if(a!==null&&a>b&&maxLv>0){o.cambia.push({id:'preparados',n:'Conjuros preparados',de:b,a});o.pide.push({id:'preparados',t:'conjuro',n:a-b,cls:d.n,nivelMax:maxLv});}}
  const nuevo={...f,niveles:[...f.niveles,{c,hp:1}],subclase:sub||f.subclase},previo={...f,subclase:sub||f.subclase},e0=espacios(previo),e1=espacios(nuevo);
  if(e0.base.join()!==e1.base.join()||JSON.stringify(e0.pact)!==JSON.stringify(e1.pact))o.espacios={antes:e0.base,despues:e1.base,pacto:e1.pact&&JSON.stringify(e0.pact)!==JSON.stringify(e1.pact)?{n:e1.pact.n,nv:e1.pact.nivel}:null};
  const antes=recursosClase(f,datos),desp=recursosClase(nuevo,datos);
  for(const r of desp){const p=antes.find(x=>x.k===r.k);if(!p||p.max!==r.max)o.recursos.push({n:r.n,de:p?p.max:0,a:r.max,rec:r.rec});}
  o.especie=[];const lp=nivel(f)+1;
  if(esp&&lp>1)for(const it of espItems(f,esp)){const cj=((it.ef||{}).cj||[]).filter(x=>x[1]===lp).map(x=>x[0]);if(it.nv===lp||cj.length||(it.rec||[]).some(q=>q.nv===lp))o.especie.push({n:it.n,cj});}   // rasgos y conjuros de especie o linaje que llegan con este nivel de personaje
  const vistos={};
  for(const e of eventosNivel(d,sub,nc,el)){
    for(const g of e.da||[])if(!['vdformas','listas'].includes(g.t))o.da.push({...g,r:e.r||''});
    for(const g of e.da||[])if(g.repeSalv&&(g.salvac||[]).every(a=>salvas(f).includes(a)))o.pide.push(pideSalva(f,g));
    for(const g of e.da||[])if(g.repe&&((g.otras||{}).herramientas||[]).every(n=>f.otras.herramientas.some(h=>fold(h)===fold(n))))o.pide.push({id:'herramienta-repe',t:'herramienta',n:1,cat:g.repe,cls:d.n,tit:'Ya tienes esa herramienta: elige otra'});
    for(const p of e.pide||[]){
      if(p.t==='opcion'&&(f.eleg||{})[p.id])continue;   // esa opción ya se eligió antes
      let cu=p.n;   // competencias y pericias: nunca más de las que quedan por ganar (con todas ya aprendidas, la subida no se atasca)
      if(p.t==='habilidad')cu=Math.min(cu,HABIL.filter(([h])=>!f.habil[h]&&(!p.de||p.de.includes(h))).length);
      if(p.t==='pericia')cu=Math.min(cu,HABIL.filter(([h])=>f.habil[h]===1&&(!p.de||p.de.includes(h))).length+o.pide.filter(x=>x.t==='habilidad').reduce((s,x)=>s+x.n,0));
      if(p.n&&!cu)continue;
      const q={...p,n:cu,oid:p.id,cls:p.cls||d.n,nvc:nc};if((p.t==='libro'||p.t==='conjuro')&&q.nivelMax==null)q.nivelMax=maxLv;if(p.t==='formas'){const t=formasTope(f,c,datos,nc,sub);q.vd=t.vd;q.vuelo=t.vuelo;}
      vistos[p.t]=(vistos[p.t]||0)+1;q.id=p.t==='opcion'?'opcion:'+p.id:p.t+(vistos[p.t]>1?'#'+vistos[p.t]:'');o.pide.push(q);}
  }
  {const ex=conjurosExtra(d,sub,el);if(ex.length)for(const p of o.pide)if(p.t==='conjuro'&&p.cls===d.n)p.extra=ex;
   const lx=listasExtra(d,sub,el);if(lx.length)for(const p of o.pide)if((p.t==='conjuro'||p.t==='truco')&&p.cls===d.n)p.cls=[d.n,...lx];   // la lista ampliada de la subclase
   const ln=listasNivel(d,sub,nc,el);if(ln.length)for(const p of o.pide)if(p.t==='conjuro'&&[].concat(p.cls)[0]===d.n)p.cls=[...new Set([].concat(p.cls,ln))];}   // Secretos mágicos (bardo 10): los conjuros nuevos pueden ser de otras clases
  pideOpciones(o,sel.pick);
  if(sel.dote&&Array.isArray(sel.dotes)&&o.pide.some(p=>p.t==='mejora')){   // la dote elegida en la mejora de característica: su +1 y lo que pide o da además
    const x=sel.dotes.find(y=>y&&fold(y.n||'')===fold(sel.dote));
    if(x){const q=doteDa(f,x,nivel(f)+1,sel.pick);o.dotes.push({n:x.n,pre:'dote.'});o.pide.push(...q.pide);o.da.push(...q.da);}
  }
  pideDoteOrigen(f,o,sel,nivel(f)+1);
  huecosNivel(f,o,d,fila,maxLv,libro);
  return o;
}
/* Listas de otras clases que puede usar para sus conjuros a ese nivel de clase: da:[{t:'listas',cls:[…]}] en los eventos de ese nivel o de uno anterior. */
function listasNivel(d,sub,nv,el){const s=new Set();for(let i=1;i<=nv;i++)for(const e of eventosNivel(d,sub,i,el))for(const x of e.da||[])if(x.t==='listas')x.cls.forEach(c=>s.add(c));return [...s];}
/* Lo que piden además las opciones ya marcadas en la ventana: los trucos de Guerrero druídico y Guerrero bendito y lo que dan algunas invocaciones (OPC_EF). */
const opcClave=n=>leccionDe(n)?'lecciones de los primeros':fold(n).replace(/( \([^)]*\))+$/,'');   // «Huida sagaz (nivel 7)» → «huida sagaz»
function pideOpciones(o,pick){
  for(const p of o.pide.slice()){
    const l=((pick||{})[p.id]||[]).filter(Boolean);
    if(p.t==='estilo')for(const n of l){const e=ESTILO_TRUCOS[fold(n)];if(e)o.pide.push({id:'estilo.tr',t:'truco',n:2,cls:e.cls,tit:e.n+': trucos de '+e.cls.toLowerCase()});}
    if(p.t==='lista')for(const n of l){const e=OPC_EF[opcClave(n)];if(e){o.pide.push(...(e.pide||[]).map(x=>({...x})));o.da.push(...(e.da||[]));}}}
}
/* Las dotes de origen de Lecciones de los primeros: lo que cada una pide y da. Sus peticiones llevan su propio prefijo («dote.2.hh»), porque en el mismo nivel puede haber más de una dote. */
function pideDoteOrigen(f,o,sel,nv){
  const L=[...new Set(o.pide.filter(p=>p.t==='lista').flatMap(p=>(sel.pick||{})[p.id]||[]).map(leccionDe).filter(Boolean))];
  L.forEach((n,i)=>{
    const x=(sel.dotes||[]).find(y=>y&&fold(y.n||'')===fold(n)),pre='dote.'+(i+2)+'.';if(!x)return;
    const q=doteDa(f,x,nv,Object.fromEntries(Object.entries(sel.pick||{}).filter(([k])=>k.startsWith(pre)).map(([k,v])=>['dote.'+k.slice(pre.length),v])));
    o.dotes.push({n:x.n,pre});o.pide.push(...q.pide.map(p=>({...p,id:pre+p.id.slice(5),tit:(p.tit||'')+' ('+x.n+')'})));o.da.push(...q.da);});
}
/* Los conjuros que el nivel da siempre preparados (clase, subclase, especie o dote) no se ofrecen entre los elegibles y, si el personaje ya había elegido alguno, ese hueco vuelve a quedar libre:
   «si otro rasgo te da conjuros siempre preparados, no cuentan para el total que puedes preparar». */
function huecosNivel(f,o,d,fila,maxLv,libro){
  const da=[...o.da.filter(x=>x.t==='cj').flatMap(x=>x.l.map(q=>q[0])),...o.especie.flatMap(x=>x.cj)];if(!da.length)return;
  const son=new Set(da.map(fold)),suyos=f.conjuros.filter(n=>son.has(fold(n))&&!f.magia.sp.includes(n)),otro=o.da.filter(x=>x.t==='cj'&&x.otro).flatMap(x=>x.l).filter(([n])=>f.conjuros.some(y=>fold(y)===fold(n)&&f.magia.sp.includes(y))).length,   // otro: «si ya lo conoces, aprendes otro truco» (Ilusiones mejoradas), también si lo tenía por la especie
    tr=suyos.filter(n=>!f.magia.niv[n]).length+otro,pr=suyos.filter(n=>f.magia.niv[n]&&f.magia.prep.includes(n)).length;
  const mas=(id,t,n,x)=>{if(!n)return;const p=o.pide.find(q=>q.id===id);if(p){p.n+=n;p.libre=n;}else o.pide.push({id,t,n,libre:n,cls:d.n,...x});};
  if(typeof (fila.v||{}).trucos==='number')mas('trucos','truco',tr,{});
  if(typeof (fila.v||{}).preparados==='number'||d.prog.prep)mas('preparados','conjuro',maxLv>0?pr:0,{nivelMax:maxLv,...(libro?{desde:'libro'}:{})});
  for(const p of o.pide)if(['truco','conjuro','libro','arcanum'].includes(p.t))p.no=da.filter(n=>!p.siempre||!o.da.some(x=>x.fijo&&x.l.some(q=>fold(q[0])===fold(n))));
}
/* ¿qué falta por decidir de lo que pide el nivel? sel = {subclase, eleg:{id:valor}, pick:{idDeLaPeticion:[nombres]}, mejora (lo comprueba subir)}. → lista de ids */
function nivelFalta(nd,sel){
  sel=sel||{};const out=[],cj=new Set(),lb=new Set();
  for(const p of nd.pide){
    if(p.t==='mejora')continue;
    if(p.t==='subclase'){if(!(p.ops||[]).some(x=>fold(x)===fold(sel.subclase||'')))out.push(p.id);continue;}
    if(p.t==='opcion'){if(!(p.ops||[]).some(o=>o.v===(sel.eleg||{})[p.oid]))out.push(p.id);continue;}
    const l=(sel.pick||{})[p.id];
    if(p.opc){const q=Array.isArray(l)?l.filter(Boolean):[];if(q.length>p.n||new Set(q.map(x=>fold(x))).size!==q.length)out.push(p.id);continue;}   // opcional: se puede dejar para después (queda en «Decisiones»), pero sin pasarse
    if(!Array.isArray(l)||l.length!==p.n||(p.no&&l.some(x=>p.no.some(y=>fold(y)===fold(x))))||(p.t==='dotelista'&&!p.ops.includes(l[0]))||l.some(x=>!txt(x,80))||new Set(l.map(x=>fold(x))).size!==l.length)out.push(p.id);
    else if(['truco','conjuro','libro','arcanum'].includes(p.t)&&p.desde!=='libro'){if(l.some(x=>cj.has(fold(x))))out.push(p.id);l.forEach(x=>cj.add(fold(x)));}
    else if(p.desde==='libro'||p.t==='libroSp'){if(l.some(x=>lb.has(fold(x))))out.push(p.id);l.forEach(x=>lb.add(fold(x)));}   // el mismo conjuro en dos apartados sería una elección perdida
  }
  return out;
}
/* Sube un nivel con todas sus decisiones: comprueba que está todo elegido, sube (PG y mejora, como subir) y aplica las elecciones.
   Los conjuros «siempre preparados» que da el nivel los pone rasgosNivel justo después. */
function subirNivel(f,op,sel,datos,textos,camp,ctx){
  sel={...(sel||{}),dote:op&&op.mejora&&op.mejora.dote?String(op.mejora.dote):''};   // la dote que se elige es la de la mejora de característica
  const dx=sel.dote&&Array.isArray(sel.dotes)?sel.dotes.find(y=>y&&fold(y.n||'')===fold(sel.dote)):null;
  if(dx){const v=doteOk(f,dx,datos,nivel(f)+1);if(!v.ok)return {ok:false,error:'dote_requisitos',faltan:v.falta};}
  const nd=nivelDa(f,op&&op.c,datos,sel,textos,sel.esp);
  if(nd){const falta=nivelFalta(nd,sel);if(falta.length)return {ok:false,error:'faltan_elecciones',faltan:falta};}
  const r=subir(f,op,camp,ctx);if(!r.ok||!nd)return r;
  return aplicaPide(copia(r.f),nd,sel,datos);
}
/* Elecciones sueltas, fuera de una subida: las de nivel 1 del creador, la dote de origen y lo que quedó por elegir en fichas anteriores. nd = {pide, da, dote?}. */
function elegir(f,nd,sel,datos){
  nd={da:[],...nd};const falta=nivelFalta(nd,sel);if(falta.length)return {ok:false,error:'faltan_elecciones',faltan:falta};
  return aplicaPide(copia(f),nd,sel||{},datos);
}
/* Deja en la ficha g lo que se ha elegido (sel) de lo que pide nd. */
function aplicaPide(g,nd,sel,datos){
  const lv=sel.lv||{};
  const anadeCj=(n,q,sp)=>{if(!g.conjuros.some(x=>fold(x)===fold(n))){if(g.conjuros.length>=200)return;g.conjuros.push(n);}const nom=g.conjuros.find(x=>fold(x)===fold(n));if(q)g.magia.niv[nom]=q;if(sp&&!g.magia.sp.includes(nom))g.magia.sp.push(nom);};
  for(const x of nd.da)if(x.fijo&&x.t==='cj')for(const [n,q] of x.l)anadeCj(n,q,true);   // lo que da una invocación (Pacto de la cadena)
  for(const x of nd.da)if(x.dote){   // lo que la dote da sin preguntar: conjuros siempre preparados y habilidades
    if(x.t==='cj')for(const [n,q] of x.l)anadeCj(n,q,true);
    if(x.t==='comp'&&x.habil==='todas')for(const [h] of HABIL)if(!g.habil[h])g.habil[h]=1;}
  if(nd.pide.some(p=>p.t==='subclase'))g.subclase=txt(sel.subclase,80);
  for(const [k,v] of Object.entries(sel.eleg||{}))if(nd.pide.some(p=>p.id==='opcion:'+k)&&/^[a-z0-9_]{1,24}$/.test(k))g.eleg[k]=txt(v,60);
  for(const p of [...nd.pide.filter(x=>x.desde!=='libro'),...nd.pide.filter(x=>x.desde==='libro')]){
    const l=((sel.pick||{})[p.id]||[]).map(x=>txt(x,80)).filter(Boolean);
    if(p.t==='libroSp'){for(const [i,n] of l.entries()){const c=g.conjuros.find(x=>fold(x)===fold(n));if(!c)continue;if(!g.magia.sp.includes(c))g.magia.sp.push(c);if(p.guarda)g.eleg[p.guarda+(p.n>1?i+1:'')]=c;}continue;}   // del libro, siempre preparados (Maestría sobre conjuros, Conjuros característicos)
    if(p.desde==='libro'){for(const n of l){const c=g.conjuros.find(x=>fold(x)===fold(n));if(c&&!g.magia.prep.includes(c))g.magia.prep.push(c);}continue;}
    if(p.t==='formas')for(const n of l)if(!g.formas.some(x=>fold(x)===fold(n))&&g.formas.length<30)g.formas.push(n);
    if(p.t==='truco'||p.t==='conjuro'||p.t==='libro')for(const [i,n] of l.entries()){
      if(p.guarda)g.eleg[p.guarda+(p.n>1?i+1:'')]=n;   // se recuerda cuáles son, para poder cambiarlos luego (Descubrimientos mágicos)
      if(g.conjuros.some(x=>fold(x)===fold(n))||g.conjuros.length>=200)continue;
      g.conjuros.push(n);const q=int(lv[n],0,9);if(q)g.magia.niv[n]=q;
      if(p.dote||p.siempre)g.magia.sp.push(n);   // el conjuro que da una dote (o un rasgo que lo diga) va siempre preparado
      else if(p.t==='conjuro'&&q&&!g.magia.prep.includes(n))g.magia.prep.push(n);}
    if(p.t==='idioma')for(const n of l)if(!g.otras.idiomas.some(x=>fold(x)===fold(n))&&g.otras.idiomas.length<40)g.otras.idiomas.push(n);
    if(p.t==='herramienta')for(const n of l)if(!g.otras.herramientas.some(x=>fold(x)===fold(n))&&g.otras.herramientas.length<40)g.otras.herramientas.push(n);
    if(p.t==='maestria'){const cupo=maestriaCupo(g,datos);g.maestrias=g.maestrias||[];   // una maestría nueva por cada tipo de arma que da el nivel; las elegidas no se quitan
      for(const n of l)if(g.maestrias.length<cupo&&!g.maestrias.some(x=>fold(x)===fold(n)))g.maestrias.push(String(n).slice(0,80));}
    if(p.t==='habdote')for(const h of l)if(Object.hasOwn(HAB_AB,h)&&(p.de||[]).includes(h))g.habil[h]=g.habil[h]?2:1;   // sin competencia la gana; con ella, pericia
    if(p.t==='dotecar'&&l[0]&&(p.ops||[]).includes(l[0])){g.car[l[0]]=Math.min(p.tope||20,g.car[l[0]]+1);if(p.salv&&!g.salvac.includes(l[0]))g.salvac=AB.filter(a=>a===l[0]||g.salvac.includes(a));
      if(!g.magia.hab&&!g.niveles.some(n=>CLASES[n.c].hab||subCast(g,n.c))&&['int','sab','car'].includes(l[0])&&(nd.pide.some(q=>q.dote&&q.t==='conjuro')||nd.da.some(x=>x.dote&&x.t==='cj')))g.magia.hab=l[0];}   // sin clase que lance conjuros, la aptitud de los conjuros de la dote es la característica que sube
    if(p.t==='dotelem')for(const n of l)if((p.ops||[]).includes(n)){const nm=txt('Versado en un elemento: '+n,80);if(!g.rasgos.some(r=>fold(r.n)===fold(nm))&&g.rasgos.length<MAX_RASGOS)g.rasgos.push({id:'g'+Math.random().toString(36).slice(2,8),n:nm,txt:'Tus conjuros ignoran la resistencia al daño de tipo '+n.toLowerCase()+' y puedes tratar cualquier 1 en los dados de ese daño como un 2.',r:''});}
    if(p.t==='habherr')for(const h of l){if(Object.hasOwn(HAB_AB,h)){if(!g.habil[h])g.habil[h]=1;}else if(!g.otras.herramientas.some(x=>fold(x)===fold(h))&&g.otras.herramientas.length<40)g.otras.herramientas.push(h);}
    if(p.t==='pericia')for(const h of l)if(g.habil[h]===1)g.habil[h]=2;
    if(p.t==='habilidad')for(const h of l)if(Object.hasOwn(HAB_AB,h)&&!g.habil[h])g.habil[h]=1;
    if(p.t==='arcanum')for(const n of l){if(g.conjuros.some(x=>fold(x)===fold(n))||g.conjuros.length>=200)continue;g.conjuros.push(n);const q=int(lv[n],0,9);if(q)g.magia.niv[n]=q;}   // Arcanum místico: se conoce, pero no cuenta como preparado (se lanza una vez por descanso largo)
    if(p.t==='lista'||p.t==='opcion'&&p.et){   // opción de rasgo con ficha propia (invocación, metamagia, maniobra…): se añade como rasgo con su texto
      const nom=p.t==='opcion'?[(p.ops||[]).find(o=>o.v===(sel.eleg||{})[p.oid])].filter(Boolean).map(o=>o.n):l;
      for(const n of nom){const t=rasgoTxt((sel.txt||{})[n]||(sel.txt||{})[n.replace(/ \([^)]*\)$/,'')]||(p.ops||[]).find(o=>o.n===n&&o.d)?.d||'');const nm=txt((p.et||'')+': '+n,80);if(!g.rasgos.some(r=>fold(r.n)===fold(nm))&&g.rasgos.length<MAX_RASGOS)g.rasgos.push({id:'g'+Math.random().toString(36).slice(2,8),n:nm,txt:sinCtl(t,2000),r:''});
        const lec=p.et==='Invocación'&&leccionDe(n);if(lec&&g.dotes.length<30){g.dotes.push(lec);if(!(nd.dotes||[]).some(x=>fold(x.n)===fold(lec)))dotePend(g,lec);}
        if(p.guarda)g.eleg[p.guarda]=txt(n,60);   // de qué rasgo opcional es
        if(p.comp==='armas'&&!g.otras.armas.some(x=>fold(x)===fold(n))&&g.otras.armas.length<40)g.otras.armas.push(txt(n,60));}}   // lista de armas (kensei): además da su competencia
    if(p.t==='doteorigen')for(const n of l)if(g.dotes.length<30){g.dotes.push(n);if(p.guarda)g.eleg[p.guarda]=n;dotePend(g,n);}
    if(p.t==='salva')for(const a of l)if(AB.includes(a))g.salvac=AB.filter(y=>y===a||g.salvac.includes(y));
    if(p.t==='estilo')for(const n of l)if(!g.dotes.some(x=>fold(x)===fold(n))&&g.dotes.length<30)g.dotes.push(n);
  }
  for(const D of nd.dotes||[]){   // Iniciado en la magia: la dote queda anotada con su lista y un rasgo cuenta el uso diario del conjuro, como al crear el personaje
    const q=k=>(sel.pick||{})[D.pre+k]||[],ml=q('lista')[0];if(!ml)continue;
    const n='Iniciado en la magia ('+ml+')',i=g.dotes.map(fold).lastIndexOf(fold(D.n)),cj=q('cj')[0];if(i>=0)g.dotes[i]=n;
    if(!g.magia.hab&&!g.niveles.some(x=>CLASES[x.c].hab||subCast(g,x.c)))g.magia.hab=q('apt')[0];
    const x=rasgoAnadir(g,{n,txt:'Lista de conjuros: '+ml+'. Aptitud mágica: '+ABN_ES[q('apt')[0]]+'. Trucos: '+q('tr').join(', ')+'. Conjuro de nivel 1: '+cj+', siempre preparado; puedes lanzarlo una vez sin gastar espacio de conjuro y recuperas ese uso tras un descanso largo.',max:1,rec:'largo'});
    if(x.ok)g=x.f;}
  return ok(norm(g));
}
/* Formas de Forma salvaje: se añaden hasta el cupo y se sustituyen una a una tras el descanso largo (nunca se quitan sin más). */
function formaAnadir(f,n,cupo){const g=copia(f);n=txt(n,80);if(!n)return no('vacio');if(g.formas.some(x=>fold(x)===fold(n)))return no('ya_esta');if(g.formas.length>=(cupo||0))return no('sin_cupo');g.formas.push(n);return ok(g);}
function formaSustituir(f,sale,entra){const g=copia(f),i=g.formas.findIndex(x=>fold(x)===fold(sale));if(i<0)return no('no_existe');entra=txt(entra,80);if(!entra||g.formas.some(x=>fold(x)===fold(entra)))return no('ya_esta');g.formas[i]=entra;return ok(g);}
/* Los siempre preparados que no salen de la tabla: los de las invocaciones que tiene y los de los rasgos opcionales. */
function daMas(f){
  const out=[];
  for(const r of f.rasgos){const n=fold(r.n);if(n.startsWith('invocacion: '))for(const x of (OPC_EF[opcClave(r.n.slice(12))]||{}).da||[])if(x.t==='cj')out.push(...x.l);}
  for(const o of opcionalesDe(f))for(const [nv,n,q] of o.x.cj||[])if(o.lv>=nv)out.push([n,q]);
  return out;
}
/* Los conjuros siempre preparados que dan la clase y la subclase hasta el nivel que tiene, con lo elegido en el (terreno…): [[nombre, nivel]] */
function daConjuros(f,datos,el){
  const out=[];
  for(const [c,lv] of Object.entries(clases(f)))for(let i=1;i<=Math.min(lv,20);i++)for(const e of eventosNivel(datos&&datos[c],f.subclase,i,el||f.eleg||{}))for(const x of e.da||[])if(x.t==='cj'&&!quitado(f,e.r))out.push(...x.l);
  return [...out,...daMas(f)];
}
/* Los que todavía no se le han dado nunca (f.dacj los recuerda): fichas hechas antes de que el módulo los trajera. Lo que ya se dio y se quitó a mano no vuelve por aquí. */
const daFaltan=(f,datos)=>{const ya=new Set((f.dacj||[]).map(fold));return [...daConjuros(f,datos).filter(([n])=>!ya.has(fold(n))),...daCar(f,datos).map(x=>[x.k,0])];};
/* Subidas fijas de característica que da un nivel (Campeón primordial, Cuerpo y mente): da:[{t:'car',car:['fue','con'],n:4,tope:25}]. Se aplican una vez; f.dacj guarda «*car:clase:nivel:fue=4,con=4»
   con lo que subió de verdad, para deshacerlo al bajar de nivel. */
function daCar(f,datos){
  const out=[];for(const [c,lv] of Object.entries(clases(f)))for(let i=1;i<=Math.min(lv,20);i++)for(const e of eventosNivel(datos&&datos[c],f.subclase,i,f.eleg||{}))for(const x of e.da||[])if(x.t==='car'){
    const k='*car:'+c+':'+i;if(!(f.dacj||[]).some(y=>y.startsWith(k+':')))out.push({k,...x});}
  return out;
}
function carDeshacer(g){   // al bajar de nivel
  g.dacj=(g.dacj||[]).filter(y=>{const m=/^\*car:(\w+):(\d+):(.*)$/.exec(y);if(!m||nivelClase(g,m[1])>=+m[2])return true;
    for(const q of m[3].split(',')){const [a,v]=q.split('=');if(AB.includes(a))g.car[a]=Math.max(1,g.car[a]-(+v||0));}return false;});
}
/* Lo que da el nivel sin preguntar (hoy: conjuros siempre preparados de clase y subclase): se aplica una vez por nivel y subclase; lo que se quite a mano no vuelve solo. */
function daNiveles(g,datos){
  const h=copia(g),el=h.eleg||{},ponCj=([n,q])=>{
    if(!h.conjuros.some(y=>fold(y)===fold(n))){if(h.conjuros.length>=200)return;h.conjuros.push(n);}
    const nom=h.conjuros.find(y=>fold(y)===fold(n));if(q)h.magia.niv[nom]=q;
    if(!h.magia.sp.includes(nom))h.magia.sp.push(nom);};
  daMas(h).forEach(ponCj);
  for(const [c,lv] of Object.entries(clases(h))){
    const d=datos&&datos[c];if(!d)continue;
    for(let i=1;i<=Math.min(lv,20);i++)for(const e of eventosNivel(d,h.subclase,i,el))for(const x of e.da||[]){
      if(x.t==='cj'){if(!quitado(h,e.r))x.l.forEach(ponCj);}
      else if(x.t==='comp'){   // competencias fijas que da el nivel: salvaciones, habilidades, armas, armaduras y herramientas
        for(const a of x.salvac||[])if(AB.includes(a)&&!h.salvac.includes(a))h.salvac=AB.filter(y=>y===a||h.salvac.includes(y));
        for(const hb of x.habil||[])if(Object.hasOwn(HAB_AB,hb)&&!h.habil[hb])h.habil[hb]=1;
        for(const hb of x.peri||[])if(Object.hasOwn(HAB_AB,hb))h.habil[hb]=2;   // competencia doble
        for(const [k,l] of Object.entries(x.otras||{}))if(OTRAS.includes(k))for(const v of l)if(!h.otras[k].some(q=>fold(q)===fold(v))&&h.otras[k].length<40)h.otras[k].push(v);}
    }
  }
  const marcas=daCar(h,datos).map(x=>{const pg=hpMax(h),l=x.car.map(a=>{const v=Math.max(h.car[a],Math.min(x.tope||20,h.car[a]+x.n)),d=v-h.car[a];h.car[a]=v;return a+'='+d;});if(h.hp>0)h.hp+=hpMax(h)-pg;return x.k+':'+l.join(',');});
  h.dacj=[...new Set([...(h.dacj||[]),...daConjuros(h,datos).map(x=>x[0]),...marcas])];
  return norm(h);
}
/* Rasgos y elecciones de especie (x.rs y x.el de cada especie del compendio, generados por tools/especies-elecciones.mjs): la hoja no sabe nada de cada especie.
   rs = rasgos fijos {n,d,nv,act,rec,res,cj,pgn,insp}; el = elecciones {id,n,d,req,ef,ops:[{v,n,d,act,lim,rec,res,vel,cj}]}; rec = [{n,max:'pb'|número,rec:'largo'|'corto',nv}].
   f.lin.v guarda lo elegido. Cada elección se hace una vez y no se puede cambiar (como la subclase): no hay «deshacer». */
const slugE=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,20);
const APT_N={int:'Inteligencia',sab:'Sabiduría',car:'Carisma'};
const espPide=(e,L)=>!e.req||(e.reqv?L[e.req]===e.reqv:!!L[e.req]);   // ¿toca esta elección? req = otra elección hecha; reqv = con ese valor justo
const espOpcion=(e,v)=>(Array.isArray(e&&e.ops)?e.ops:[]).find(o=>o.v===v)||null;
const espEtiqueta=(e,v)=>{const o=espOpcion(e,v);return o?o.n:e.ef==='hab'?HAB_NOM[v]||v:e.ef==='apt'?APT_N[v]||v:v;};
function espItems(f,esp){
  const out=[],L=(f.lin&&f.lin.v)||{};
  for(const r of Array.isArray(esp&&esp.rs)?esp.rs:[])out.push({k:'r',n:r.n,txt:r.d||'',nv:r.nv||1,act:r.act||'',rec:(r.rec||[]).map(q=>({...q,n:q.n||r.n})),ef:r});
  for(const e of Array.isArray(esp&&esp.el)?esp.el:[]){
    const v=L[e.id];if(!v||!espPide(e,L))continue;
    const k='e:'+e.id,op=espOpcion(e,v);
    if(e.ef==='apt'||e.ef==='tam')out.push({k,n:e.n+': '+espEtiqueta(e,v),txt:'',nv:1,rec:[],ef:e.ef==='tam'?{tam:v}:{},sinRasgo:true});
    else if(e.ef==='car')out.push({k,n:e.n+': '+espEtiqueta(e,v),txt:'',nv:1,rec:[],ef:AB.includes(v)?{car:v}:{},sinRasgo:true});   // +2 a esa característica (Linaje personalizado)
    else if(e.ef==='hab'||e.ef==='dote')out.push({k,n:e.n+': '+espEtiqueta(e,v),txt:e.d||'',nv:1,rec:[],ef:{[e.ef]:v}});
    else if(op){
      const apt=e.id==='linaje'&&L.apt?'\n**Aptitud mágica:** '+(APT_N[L.apt]||L.apt):'';
      out.push({k,n:e.n+': '+op.n,txt:(op.d||'')+(op.lim?'\n**Límite:** '+op.lim:'')+apt,nv:op.nv||1,act:op.act||'',rec:(op.rec||[]).map(q=>({...q,n:q.n||op.n})),ef:op});}
  }
  return out;
}
function sincEspecie(f,esp,lvDe){   // lvDe(nombre) → nivel del conjuro en el compendio (opcional): así los conjuros de la especie quedan con su nivel
  if(!esp||(!Array.isArray(esp.rs)&&!Array.isArray(esp.el)))return f;
  const g=copia(f),lv=nivel(g);
  for(const e of Array.isArray(esp.el)?esp.el:[]){   // fichas del primer asistente: la opción ya estaba elegida como rasgo («Linaje élfico: Alto elfo»)
    if(g.lin.v[e.id]||!espPide(e,g.lin.v))continue;
    const nom=e.id==='apt'?'Aptitud mágica del linaje':e.n,op=(Array.isArray(e.ops)?e.ops:[]).find(o=>g.rasgos.some(r=>r.n.toLowerCase()===(nom+': '+o.n).toLowerCase()));
    if(op)g.lin.v[e.id]=op.v;}
  const items=espItems(g,esp).filter(i=>i.nv<=lv),vivas=new Set();
  for(const it of items)for(const q of it.rec){   // recursos: con usos por competencia o fijos, creados y ajustados solos
    if((q.nv||1)>lv)continue;
    const k='esp:'+(it.k[0]==='e'?it.k:'r')+':'+slugE(q.n),max=Math.min(99,q.max==='pb'?prof(g):Math.max(1,int(q.max,1,99,1))),rec=q.rec==='corto'?'corto':'largo';vivas.add(k);
    let r=g.recursos.find(x=>x.a===k)||g.recursos.find(x=>!x.a&&x.n.toLowerCase()===q.n.toLowerCase());   // un recurso manual con el mismo nombre se adopta
    if(!r){if(g.recursos.length>=30)continue;r={id:'r'+Math.random().toString(36).slice(2,8)};g.recursos.push(r);}
    Object.assign(r,{a:k,n:q.n,max,uso:Math.min(r.uso||0,max),rec});
  }
  g.recursos=g.recursos.filter(r=>!r.a||!r.a.startsWith('esp:')||vivas.has(r.a));
  const clave=(esp.n||'')+'|'+lv+'|'+JSON.stringify(g.lin.v),nuevo=g.esinc!==clave,hay=new Map(g.rasgos.map(r=>[r.n.toLowerCase(),r])),duenos=new Set(items.filter(i=>i.k==='r').map(i=>i.n.toLowerCase()));
  for(const it of items){   // rasgos: los de la elección se mantienen al día; los fijos se añaden una vez por nivel (lo que se borra a mano no vuelve solo)
    if(it.sinRasgo)continue;
    const act=it.rec.filter(q=>(q.nv||1)<=lv),   // solo cuentan los recursos que ya tiene a este nivel (el linaje élfico trae uno en el 3 y otro en el 5)
      lig=it.k[0]==='e'?(act.length===1&&!duenos.has(act[0].n.toLowerCase())?act[0].n:''):(it.rec[0]&&it.rec[0].n)||it.n,   // un rasgo muestra los usos de su recurso; el de una opción solo si es el único y no es el de otro rasgo (el aliento del dracónido ya lo muestra «Ataque de aliento»)
      q=lig&&g.recursos.find(r=>r.a&&r.a.startsWith('esp:')&&r.n.toLowerCase()===lig.toLowerCase()),ex=hay.get(it.n.toLowerCase());
    if(ex){if(it.k[0]==='e')ex.txt=sinCtl(it.txt,2000);if(q&&!ex.r)ex.r=q.id;}
    else if(nuevo&&g.rasgos.length<MAX_RASGOS)g.rasgos.push({id:'g'+Math.random().toString(36).slice(2,8),n:it.n,txt:sinCtl(it.txt,2000),r:q?q.id:''});
  }
  g.esinc=clave;g.pgn=Math.min(5,items.reduce((s,i)=>s+(+i.ef.pgn||0),0));g.lin.insp=items.some(i=>i.ef.insp);
  if(nuevo){const ap=new Set(g.lin.ap||[]),marca=k=>{if(ap.has(k))return false;ap.add(k);return true;};   // cada efecto se aplica una sola vez: lo que luego se quite o cambie a mano no vuelve al subir de nivel
    for(const it of items){
      const ef=it.ef||{},pre=it.k+':';
      for(const t of ef.res||[])if(marca(pre+'res:'+fold(t))&&!g.defensas.res.some(x=>x.toLowerCase()===t.toLowerCase())&&g.defensas.res.length<30)g.defensas.res.push(t);
      for(const [n,nv] of ef.cj||[])if(nv<=lv&&marca(pre+'cj:'+fold(n))&&!g.conjuros.some(x=>x.toLowerCase()===n.toLowerCase())&&g.conjuros.length<200){g.conjuros.push(n);const q=lvDe&&int(lvDe(n),0,9);if(q)g.magia.niv[n]=q;}
      if(ef.hab&&marca(pre+'hab:'+ef.hab)&&!g.habil[ef.hab])g.habil[ef.hab]=1;
      if(ef.dote&&marca(pre+'dote:'+fold(ef.dote))&&!g.dotes.some(x=>x.toLowerCase()===ef.dote.toLowerCase())&&g.dotes.length<30)g.dotes.push(ef.dote);
      if(ef.vel&&marca(pre+'vel'))g.vel=ef.vel;
      if(ef.tam&&marca(pre+'tam'))g.tamano=ef.tam;
      if(ef.car&&marca(pre+'car')){const pg=hpMax(g);g.car[ef.car]=Math.min(20,g.car[ef.car]+2);if(g.hp>0)g.hp+=hpMax(g)-pg;}
    }
    g.lin.ap=[...ap].slice(0,80);}
  if(g.lin.v.apt&&AB.includes(g.lin.v.apt)&&!g.magia.hab&&!g.niveles.some(n=>CLASES[n.c].hab||subCast(g,n.c)))g.magia.hab=g.lin.v.apt;   // sin clase que lance conjuros, la aptitud del linaje es la de sus conjuros
  for(const it of items)for(const [n,nv] of (it.ef||{}).cj||[]){   // lo que da la especie va siempre preparado (también en fichas anteriores, al cargarlas)
    if(nv>lv)continue;const c=g.conjuros.find(x=>x.toLowerCase()===n.toLowerCase());if(!c)continue;if(!g.magia.sp.includes(c))g.magia.sp.push(c);
    const q=!g.magia.niv[c]&&lvDe&&int(lvDe(n),0,9);if(q)g.magia.niv[c]=q;}
  return norm(g);
}
/* Efectos de los rasgos de clase (x.ef en los datos del compendio): la hoja los reúne con su origen sin saber nada de cada clase.
   Un «estado» (furia, ataque temerario…) se activa con un botón, gasta el recurso que declara y solo entonces valen sus efectos. */
const sumaMod=(f,t)=>String(t).split('+').reduce((s,p)=>s+(AB.includes(p.trim())?mod(f.car[p.trim()]):p.trim()==='pb'?prof(f):(Number(p)||0)),0);
const fold=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
function efectosClase(f,datos){
  const out=[];
  for(const [c,lv] of Object.entries(clases(f))){
    const d=datos&&datos[c];if(!d||!d.ef||!d.prog)continue;const vistos=new Set();
    for(let i=0;i<Math.min(lv,20);i++)for(const nm of (d.prog.filas[i]&&d.prog.filas[i].rasgos)||[]){
      if(vistos.has(nm)||!Array.isArray(d.ef[nm])||quitado(f,nm))continue;vistos.add(nm);
      out.push({c,lv,nv:i+1,rasgo:nm,clase:d.n,fila:d.prog.filas[lv-1],ef:d.ef[nm]});}
    const sc=fold(f.subclase||'');
    if(sc&&d.subef)for(const [sn,L] of Object.entries(d.subef))if(fold(sn)===sc)for(const r of L)if(lv>=r.nv&&!suplido(c,r.n))out.push({c,lv,nv:r.nv,rasgo:r.n,clase:sn,fila:d.prog.filas[lv-1],ef:r.ef});
    for(const o of opcionalesDe(f))if(o.c===c&&o.x.ef)out.push({c,lv,nv:o.x.nv,rasgo:o.n,clase:d.n,fila:d.prog.filas[lv-1],ef:o.x.ef});
  }
  return out;
}
function derivados(f,datos){
  const r={ca:[],vel:[],ventaja:[],resiste:[],dano:[],avisos:[],estados:[],inmune:[],cd:[],valores:[],atq:[],cab:[],armas:[],cambios:[],bon:{ini:0,pg:0,hab:{}},artes:'',marciales:[],critico:20,ataques:0};
  const act=f.activos||{};
  // un valor: fijo, columna de la tabla {col}, escalones por nivel de clase {lv:{'3':'1d6'}} o suma {f:'lv+car',min?,por?} (lv = nivel de clase)
  const valor=(v,e)=>typeof v==='number'||typeof v==='string'?v:!v?null:v.col?(e.fila&&e.fila.v?e.fila.v[v.col]:null)
    :v.lv?Object.entries(v.lv).reduce((r,[n,x])=>e.lv>=+n?x:r,null):v.f?Math.max(v.min??-99,sumaMod(f,String(v.f).replace(/\blv\b/g,e.lv))*(v.por||1)):null,
    entero=v=>typeof v==='number'?Math.floor(v+1e-9):v;   // las mitades se redondean hacia abajo, salvo las distancias (v.dec: 4,5 m)
  const pinta=(t,x,e)=>String(t||'').replace(/\{(\w+)\}/g,(_,k)=>{const q=x.v&&typeof x.v==='object'&&k in x.v?x.v[k]:{col:k},v0=valor(q,e),v=q.dec&&typeof v0==='number'?String(v0).replace('.',','):entero(v0);return v==null?'—':v;});
  for(const e of efectosClase(f,datos)){
    const o=e.clase+' · '+e.rasgo;
    const aplica=(x,estado)=>{
      if(!vale(f,x))return;
      if(x.t==='ca')r.ca.push({v:sumaMod(f,x.f),f:x.f,o,sin:x.sin||'',cond:x.cond||''});
      else if(x.t==='vel'){const v=valor(x.v,e),n=typeof v==='number'?v:parseFloat(String(v||'').replace(',','.'));if(n)r.vel.push({v:n,o,sin:x.sin||'',cond:x.cond||''});}
      else if(x.t==='artes'){const v=valor(x.v,e);if(v){r.artes=String(v);r.artesSin=x.sin||'';r.artesArmas=!!x.armas;r.artesN=x.n||'Artes marciales';}}   // armas: el dado y la Destreza valen también para las armas de monje
      else if(x.t==='marciales'){if(x.et)r.marciales.push(fold(x.et)+': ');}   // las armas elegidas en los rasgos «et: arma» usan Destreza y el dado de Artes marciales (kensei)
      else if(x.t==='valor')r.valores.push({n:x.n,v:Math.max(x.min||0,mod(f.car[x.f])),o});
      else if(x.t==='ventaja')for(const en of x.en||[])r.ventaja.push({en,o,cond:x.cond||'',estado:estado||''});
      else if(x.t==='resiste')r.resiste.push({tipos:x.tipos||[],o,estado:estado||''});
      else if(x.t==='dano'){const v=entero(valor(x.v,e));if(v!=null)r.dano.push({v,o,ab:x.ab||'',cond:x.cond||'',estado:estado||''});}
      else if(x.t==='ataques')r.ataques=Math.max(r.ataques,x.n|0);
      else if(x.t==='critico')r.critico=Math.min(r.critico,x.v|0||20);
      else if(x.t==='atq')r.atq.push({ab:x.ab,no:x.no||'',mag:!!x.mag,sa:!!x.sa,tipo:x.tipo||'',alc:x.alc||0,sin:x.sin||''});   // atacar con otra característica (mag: solo con armas mágicas; sa: solo sin armas, con su tipo de daño y su alcance)
      else if(x.t==='cab')r.cab.push({v:Math.max(x.min??0,sumaMod(f,x.f)),o,sin:x.sin||''});   // bono a la CA (sin: 'media_escudo' = ni armadura media o pesada ni escudo; 'no_pesada' = solo con armadura pesada)
      else if(x.t==='bono'){   // bono fijo: a = 'ini' | 'pg' | 'hab' (en: habilidades); f suma como en los valores (lv = nivel de clase). No vale dentro de un estado
        const v=estado?0:entero(valor({f:x.f,min:x.min??0,por:x.por},e));
        if(x.a==='hab')for(const h of x.en||[])r.bon.hab[h]=(r.bon.hab[h]||0)+v;else if(x.a==='ini'||x.a==='pg')r.bon[x.a]+=v;}
      else if(x.t==='arma'){const v=valor(x.dano,e);if(v)r.armas.push({n:x.n,dano:String(v),tipo:x.tipo||'',ab:x.ab||'fue',conj:!!x.conj,sinMod:!!x.sinMod,dist:!!x.dist,alc:x.alc||'1,5',props:x.props||[],o});}   // ataque que da el rasgo: arma natural, cuchilla psíquica o ataque de conjuro (conj)
      else if(x.t==='aviso')r.avisos.push({txt:pinta(x.txt,x,e),o,acc:x.acc||'',estado:estado||''});
      else if(x.t==='inmune')r.inmune.push({estados:[...(x.estados||[]),...(x.tipos||[])],o,estado:estado||x.si||''});
      else if(x.t==='cambio')r.cambios.push({...x,o,lv:e.lv,paga:x.paga&&x.paga.rec?{...x.paga,rec:e.c+':'+x.paga.rec}:x.paga||null,da:x.da.rec?{...x.da,rec:e.c+':'+x.da.rec}:x.da,gasta:x.gasta?e.c+':'+x.gasta:''});
      else if(x.t==='cd')r.cd.push({n:x.n,v:sumaMod(f,x.f),o});
    };
    for(const x of e.ef){
      if(x.si&&!act[x.si]||!vale(f,x))continue;
      if(x.t==='estado'){
        const activo=!!act[x.id]&&!x.inst;
        r.estados.push({id:x.id,n:x.n,gasta:x.gasta?e.c+':'+x.gasta:'',cond:pinta(x.cond,x,e),dur:pinta(x.dur,x,e),txt:pinta(x.txt,x,e),coste:x.coste||1,acc:x.acc||'libre',inst:!!x.inst,o,activo,si:x.si||'',grupo:x.grupo||'',sin:x.sin||'',
          alt:x.alt&&e.lv>=(x.alt.nv||1)?{gasta:e.c+':'+x.alt.gasta,coste:x.alt.coste||1}:null,   // sin usos, se paga con otro recurso (Encarnación mágica: 2 puntos de hechicería)
          ademas:x.ademas?{gasta:e.c+':'+x.ademas.gasta,coste:x.ademas.coste||1}:null,   // lo que gasta además de su uso (Mano de misericordia suprema: 5 puntos de concentración)
          recupera:(x.recupera||[]).map(q=>({...q,rec:q.rec?e.c+':'+q.rec:'',n:q.n&&typeof q.n==='object'?entero(valor(q.n,e)):q.n})),   // usos de otros recursos que devuelve al usarlo: n ('todo' o cuántos) o hasta (que queden al menos tantos); pacto: espacios de pacto
          cura:x.cura?{dado:String(valor(x.cura.dado,e)||''),mas:x.cura.mas?entero(valor(x.cura.mas,e)):0,temp:!!x.cura.temp}:null});   // la tirada de PG que hace al usarlo
        if(activo)for(const y of x.ef||[])aplica(y,x.id);
      }else aplica(x,'');
    }
  }
  for(const i of f.inventario){   // objetos imbuidos que lleva puestos (y sintonizados, si lo piden)
    const q=infVale(f,i);if(!q||!i.eq)continue;const o='Infusión · '+i.imb;
    if(q.res&&i.imbR)r.resiste.push({tipos:[i.imbR],o,estado:''});
    if(q.vel)r.vel.push({v:q.vel,o,sin:'',cond:''});
    if(q.ventaja)r.ventaja.push({en:q.ventaja,o,cond:'',estado:''});
    if(q.arma)r.armas.push({...q.arma,conj:false,sinMod:false,dist:false,props:q.arma.props||[],mag:0,o});
    if(i.parte==='arma'&&q.mag)for(const a of r.armas)if(/^(guantelete de trueno|lanzarrayos)$/.test(fold(a.n)))a.mag=porNivel(q.mag,nivelClase(f,'artifice'));
  }
  return r;
}
/* Equipo y statblock: de la clase (efectos) y del inventario equipado (armas y armaduras del compendio: x.arma / x.arm) sale una ficha con el formato de una criatura.
   eq(nombre) devuelve la entrada del compendio de objetos; sin ella el equipo no cuenta. */
/* ¿Se puede usar ahora ese estado? (le quedan usos o tiene con qué pagar la alternativa) */
function estadoPago(f,e){   // → {rec, coste} de lo que se gastaría, null si no gasta nada, false si no puede
  if(e.ademas){const m=f.recursos.find(x=>x.a===e.ademas.gasta);if(!m||m.uso+e.ademas.coste>m.max)return false;}
  if(!e.gasta)return null;const q=f.recursos.find(x=>x.a===e.gasta);if(q&&q.uso+(e.coste||1)<=q.max)return {rec:e.gasta,coste:e.coste||1};
  const a=e.alt&&f.recursos.find(x=>x.a===e.alt.gasta);return a&&a.uso+e.alt.coste<=a.max?{rec:e.alt.gasta,coste:e.alt.coste,alt:a.n}:false;
}
function equipado(f,eq){
  const o={armadura:null,escudo:null,armas:[],bca:0};
  for(const i of f.inventario){
    const x=eq&&eq(i.n);if(!x)continue;
    const gast=x.arma&&((x.arma.cons&&i.q>0)||(x.arma.cgs&&i.uso>0&&i.ug<i.uso));   // objeto propio con ataque que se gasta (una bomba por cantidad, una varita por cargas): cuenta mientras quede algo
    if(!i.eq&&!gast)continue;   // lo equipado cuenta
    const act=!x.s||i.sin,im=infVale(f,i),mag=Math.max(act&&Number(x.mag)>0?Math.min(3,Math.round(Number(x.mag))):0,im&&im.mag?porNivel(im.mag,nivelClase(f,'artifice')):0,i.pac&&f.rasgos.some(r=>fold(r.n)==='invocacion: arma de pacto mejorada')?1:0);   // propiedades mágicas: si pide sintonización, solo con el objeto sintonizado
    if(i.eq&&act&&Number(x.bca)>0)o.bca+=Math.min(5,Math.round(Number(x.bca)));   // anillo, capa…: bonificador a la CA al llevarlo
    if(x.arm){const y=mag?{...x,_mag:mag}:x;if(x.arm.tipo==='escudo'){if(!o.escudo)o.escudo=y;}else if(!o.armadura)o.armadura=y;}
    else if(x.arma)o.armas.push(x.arma.cons||x.arma.cgs||mag||i.pac?{...x,_pac:!!i.pac,_pacT:i.pacT||'',_inv:x.arma.cons||x.arma.cgs?i.id:undefined,_mag:mag}:x);   // _pac: arma de pacto; _inv: el objeto del inventario, para gastarlo desde Combate; _mag: bono mágico
  }
  return o;
}
const infoClase=(datos,c,k)=>fold(datos&&datos[c]&&datos[c].info?datos[c].info[k]||'':'');
function armaCompetente(f,datos,a,n){
  if(n&&f.otras.armas.some(x=>fold(x)===fold(n)))return true;   // competencia con ese tipo de arma concreto
  if(a.comp)return true;   // objeto propio que suma la competencia siempre
  for(const c of Object.keys(clases(f))){
    const t=infoClase(datos,c,'Competencias con armas');
    if(a.cat==='sencilla'&&/sencillas/.test(t))return true;
    if(a.cat==='marcial'&&/marciales/.test(t)){const req=[...t.matchAll(/[«“"](\w+)[»”"]/g)].map(m=>m[1].replace(/o$/,'a'));if(!req.length||req.some(p=>a.props.includes(p)))return true;}
  }
  if(a.cat==='marcial'&&!Object.keys(clases(f)).some(c=>/marciales/.test(infoClase(datos,c,'Competencias con armas')))&&f.otras.armas.some(x=>/marciales/.test(fold(x))))return true;   // la da la subclase o un rasgo
  return false;
}
function armaduraCompetente(f,datos,a){
  const pat=a.tipo==='escudo'?/escudos/:a.tipo==='ligera'?/ligera/:a.tipo==='media'?/media/:/pesada/;
  return Object.keys(clases(f)).some(c=>pat.test(infoClase(datos,c,'Entrenamiento con armaduras')))||f.otras.armaduras.some(x=>pat.test(fold(x)));
}
/* Efectos de dotes sobre la hoja: Alerta suma la competencia a la iniciativa; Veloz suma 3 m a la velocidad y el Don de la velocidad, 9 (Duro y el Don de la fortaleza están en hpMax). */
/* Cansancio (reglas 2024): −2 × nivel a toda tirada de d20 (pruebas, habilidades, salvaciones, ataques e iniciativa) y −1,5 m × nivel a la velocidad.
   La hoja enseña los modificadores normales: penTir se resta al final, en la tirada (botones con data-pen); la velocidad sí se muestra reducida.
   El daño, la pasiva, las CD y Ficha.mod no lo llevan. */
const penTir=f=>-2*(f.agot||0);
const penVel=f=>-1.5*(f.agot||0);
const iniciativa=f=>mod(f.car.des)+(tieneDote(f,'alerta')?prof(f):0)+bonoDe(f,'ini');
const bonoVel=f=>(tieneDote(f,'veloz')?3:0)+(tieneDote(f,'don de la velocidad')?9:0);
const velTxt=f=>{const n=parseFloat(String(f.vel).replace(',','.')),b=bonoVel(f)+penVel(f);return b&&n?String(Math.max(0,n+b)).replace('.',',')+' m':f.vel;};
const sg=n=>(n>=0?'+':'')+n;
const VENT_NOM={'salv:des':'salvaciones de Destreza','salv:fue':'salvaciones de Fuerza','prueba:fue':'pruebas de Fuerza','ataque:fue':'ataques con Fuerza','ataque':'ataques','iniciativa':'iniciativa','prueba:atletismo':'Atletismo','salv:muerte':'salvaciones contra muerte'};
const m1=n=>String(n).replace('.',',');
function statblock(f,datos,eq,sp){
  const d=derivados(f,datos),E=equipado(f,eq),pb=prof(f),m=a=>mod(f.car[a]),libre=!E.armadura&&!E.escudo,vale1=x=>x.sin!=='armadura_escudo'||libre,artes=vale1({sin:d.artesSin})?d.artes:'',   // artes: el dado de Artes marciales, solo sin armadura ni escudo
    armaduraArcana=nivelClase(f,'artifice')>=3&&/^armero\b/.test(fold(f.subclase||''));   // Armadura arcana: sin requisito de Fuerza
  // CA
  let ca,cao='',pesada=false,pen=0;
  if(E.armadura){const a=E.armadura.arm;ca=a.ca+(E.armadura._mag||0)+(a.des?(a.desMax!=null?Math.min(m('des'),a.desMax):m('des')):0);cao=E.armadura.n;pesada=a.tipo==='pesada';if(a.fue&&f.car.fue<a.fue&&!armaduraArcana)pen=3;if(conEstilo(f,'defensa')){ca++;cao+=', defensa';}}
  else{
    ca=10+m('des');
    for(const x of d.ca){if(x.sin==='armadura_escudo'&&E.escudo)continue;if(x.v>ca){ca=x.v;cao=x.o.split(' · ')[1]||x.o;}}
    if(f.ca>ca){ca=f.ca;cao='manual';}
  }
  if(E.escudo){ca+=E.escudo.arm.bono+(E.escudo._mag||0);cao=(cao?cao+', ':'')+E.escudo.n.toLowerCase();}
  if(E.bca){ca+=E.bca;cao=(cao?cao+', ':'')+'objetos mágicos';}
  for(const x of d.cab){if(!x.v||x.sin==='media_escudo'&&(E.escudo||E.armadura&&E.armadura.arm.tipo!=='ligera')||x.sin==='no_pesada'&&!pesada)continue;ca+=x.v;cao=(cao?cao+', ':'')+(x.o.split(' · ')[1]||x.o).toLowerCase();}
  // velocidad
  let v=(parseFloat(String(f.vel).replace(',','.'))||9)+bonoVel(f);
  for(const x of d.vel){if(pesada&&/pesada/.test(x.cond))continue;if(x.sin==='media_escudo'?E.escudo||E.armadura&&E.armadura.arm.tipo!=='ligera':x.sin&&(E.armadura||(x.sin==='armadura_escudo'&&E.escudo)))continue;v+=x.v;}
  v-=pen;
  if(f.agot)v=Math.max(0,v+penVel(f));   // cansancio: −1,5 m por nivel, nunca por debajo de 0
  // ataques
  const crit=d.critico<20?' Crítico '+d.critico+'–20.':'';
  const maesN=maestriaCupo(f,datos),maes=maesN>0,maesSel=new Set((f.maestrias||[]).map(fold));   // solo cuenta la maestría de las armas elegidas
  // bono de daño de un estado activo con Fuerza (Furia): va en el texto y en «dano» de autos (total), y aparte en «ext» ([{v,o}], con su origen) para que la tirada lo enseñe entre paréntesis;
  // «danoB» es el daño sin él (lo que tira el botón). Solo cuerpo a cuerpo con Fuerza: armas y ataque sin armas, nunca a distancia ni con Destreza
  const rabL=d.dano.filter(x=>x.ab==='fue'&&x.estado&&!pesada).map(x=>({v:parseInt(x.v)||0,o:x.o.split(' · ')[1]||x.o})).filter(x=>x.v),rabia=rabL.reduce((s,x)=>s+x.v,0);
  const acciones=[],autos=[];
  if(d.ataques>1)acciones.push({n:'Multiataque',t:'Realiza '+d.ataques+' ataques cuando haces la acción de atacar.'});
  const tieneInv=n=>f.rasgos.some(r=>fold(r.n)==='invocacion: '+n),pacN=tieneInv('hoja devoradora')?3:tieneInv('filo sediento')?2:1;
  if(pacN>1&&E.armas.some(x=>x._pac))acciones.push({n:'Multiataque (arma de pacto)',t:'Realiza '+pacN+' ataques con tu arma de pacto cuando haces la acción de atacar.'});
  const mc=d.marciales.length?new Set(d.marciales.flatMap(p=>f.rasgos.filter(r=>fold(r.n).startsWith(p)).map(r=>fold(r.n).slice(p.length)))):null,caras=q=>+(/^1d(\d+)$/.exec(q||'')||[])[1]||0;
  for(const x of E.armas){
    const km=!!artes&&(!!mc&&mc.has(fold(x.n))||d.artesArmas&&!x.arma.dist&&(x.arma.cat==='sencilla'||x.arma.cat==='marcial'&&x.arma.props.includes('ligera'))),sube=q=>km&&caras(q)&&caras(artes)>caras(q)?artes:q,   // armas de monje: cuerpo a cuerpo sencillas o marciales ligeras, y las del kensei
      a={...x.arma,...(km?{dano:sube(x.arma.dano),...(x.arma.versatil?{versatil:sube(x.arma.versatil)}:{})}:{}),...(x._pacT?{tipo:x._pacT}:{})},pro=!!x._pac||armaCompetente(f,datos,a,x.n),ab0=a.dist?'des':(km||a.props.includes('sutil'))&&m('des')>m('fue')?'des':'fue',
      ab=d.atq.filter(q=>!q.sa&&(!q.mag||x._mag||x.r)&&!(q.no&&a.props.includes(q.no))).map(q=>q.ab).concat(x._pac?['car']:[]).reduce((p,q)=>m(q)>m(p)?q:p,ab0);   // el arma de pacto ataca con Carisma si es mejor
    if(a.sv){   // objeto propio que se resuelve con una salvación del objetivo (no se tira para acertar)
      const alcs='alcance '+(a.alc&&a.alc.length?a.alc.map(m1).join('/'):'1,5')+' m',mt=/^(\d+)d(\d+)$/.exec(a.dano||''),prom=mt?Math.floor(+mt[1]*(+mt[2]+1)/2):(parseInt(a.dano)||0);
      acciones.push({n:x.n,t:'Salvación de '+a.sv.toUpperCase()+' CD '+a.cd+', '+alcs+(a.dano?'. Fallo: '+prom+' ('+a.dano+') de daño '+(a.tipo||'')+'.':'.')});
      autos.push({inv:x._inv,n:x.n,sv:a.sv,cd:a.cd,b:0,tipo:a.tipo||'',alc:alcs,props:[],mae:'',sinComp:false,dist:true,dano:a.dano||'0'});continue;}
    const alc='alcance '+(a.dist?a.alc.map(m1).join('/'):a.props.includes('gran_alcance')?'3':'1,5')+' m';
    const mg=x._mag||0,arr=a.props.includes('arrojadiza')&&conEstilo(f,'combate con armas arrojadizas')?2:0,arco=a.dist&&conEstilo(f,'tiro con arco')?2:0,
      duelo=!a.dist&&!a.props.includes('dos_manos')&&conEstilo(f,'duelo')&&E.armas.filter(q=>!q.arma.dist).length<2?2:0,   // Duelo: el arma en una mano y ninguna otra cuerpo a cuerpo equipada
      fijo2=m(ab)+mg+(ab==='fue'&&!a.dist?rabia:0)+(a.dist?arr:0),fijo=fijo2+duelo,mt=/^(\d+)d(\d+)$/.exec(a.dano),prom=(mt?Math.floor(+mt[1]*(+mt[2]+1)/2):+a.dano)+fijo;
    const t='Tirada de ataque '+(a.dist?'a distancia':'cuerpo a cuerpo')+': '+sg(m(ab)+mg+arco+(pro?pb:0))+', '+alc+'. Acierto: '+prom+' ('+a.dano+(fijo?(fijo>0?' + ':' - ')+Math.abs(fijo):'')+') de daño '+a.tipo+'.'
      +(a.props.includes('arrojadiza')&&a.alc?' Arrojadiza ('+a.alc.map(m1).join('/')+' m'+(arr&&!a.dist?', +2 de daño al lanzarla':'')+').':'')+(a.versatil?' A dos manos: '+a.versatil+'.':'')+((a.versatil||a.props.includes('dos_manos')&&!a.dist)&&conEstilo(f,'combate con armas a dos manos')?' A dos manos, los 1 y 2 de los dados de daño cuentan como 3.':'')+(a.mae&&maes&&maesSel.has(fold(x.n))?' Maestría: '+a.mae+'.':'')+crit+(x._pac?' Arma de pacto'+(pacN>1?': '+pacN+' ataques con ella al atacar':'')+'.':'')+(pro?'':' (sin competencia)');
    acciones.push({n:x.n,t});
    const sig=n=>n?(n>0?'+':'-')+Math.abs(n):'',fs=sig(fijo),pr=(a.props||[]).filter(q=>q!=='versatil').map(q=>String(q).replace(/_/g,' ')),
      rb=ab==='fue'&&!a.dist?rabia:0,fsb=sig(fijo-rb),
      base={inv:x._inv,n:x.n,ab,b:m(ab)+mg+arco+(pro?pb:0),tipo:a.tipo,alc,props:pr,mae:a.mae&&maes&&maesSel.has(fold(x.n))?a.mae:'',sinComp:!pro,dist:!!a.dist,...(rb?{ext:rabL}:{})};
    if(a.versatil){autos.push({...base,n:x.n+' · '+'una mano',dano:a.dano+fs,danoB:a.dano+fsb});autos.push({...base,n:x.n+' · '+'dos manos',dano:a.versatil+sig(fijo2),danoB:a.versatil+sig(fijo2-rb)});}
    else autos.push({...base,dano:a.dano+fs,danoB:a.dano+fsb});
  }
  {
    const luch=conEstilo(f,'combate sin armas')?(E.armas.length||E.escudo?'1d6':'1d8'):'',dado=caras(luch)>caras(artes)?luch:artes,saL=d.atq.filter(q=>q.sa&&vale1(q)),con=saL.find(q=>q.tipo||q.alc)||{},   // con: el tipo de daño y el alcance que da el rasgo valen aunque se golpee con otra característica
      ab0=artes&&m('des')>m('fue')?'des':'fue',sa=saL.filter(q=>m(q.ab)>=m(ab0)).sort((p,q)=>m(q.ab)-m(p.ab))[0],ab=sa?sa.ab:ab0,tsa=con.tipo||'contundente',asa=m1(con.alc||1.5),mt=/^(\d+)d(\d+)$/.exec(dado),rb=ab==='fue'?rabia:0,fj=m(ab)+rb,fb=fj-rb;   // rb: la Furia también al golpe sin armas con Fuerza
    const dano=mt?Math.floor(+mt[1]*(+mt[2]+1)/2)+fj+' ('+dado+(fj?(fj>0?' + ':' - ')+Math.abs(fj):'')+')':String(Math.max(1,1+m('fue'))+rb);
    acciones.push({n:'Ataque sin armas',t:'Tirada de ataque cuerpo a cuerpo: '+sg(m(ab)+pb)+', alcance '+asa+' m. Acierto: '+dano+' de daño '+tsa+'.'+(dado&&dado===artes?' '+d.artesN+'.':'')+(luch?' Combate sin armas: al empezar tu turno, 1d4 contundente a quien tengas agarrado.':'')});
    autos.push({n:'Ataque sin armas',ab,b:m(ab)+pb,dano:mt?dado+(fj?(fj>0?'+':'-')+Math.abs(fj):''):String(Math.max(1,1+m('fue'))+rb),danoB:mt?dado+(fb?(fb>0?'+':'-')+Math.abs(fb):''):String(Math.max(1,1+m('fue'))),
      tipo:tsa,alc:'alcance '+asa+' m',props:[],mae:'',sinComp:false,dist:false,...(rb?{ext:rabL}:{})});
  }
  for(const a of d.armas){   // ataques que dan los rasgos (armas naturales, cuchillas psíquicas, ataques de conjuro de la subclase)
    const mgc=a.conj&&magia(f),ab=a.conj?(mgc&&mgc.hab)||'sab':a.ab==='sutil'?(m('des')>m('fue')?'des':'fue'):a.ab,rb=ab==='fue'&&!a.dist&&!a.conj?rabia:0,
      fj=(a.sinMod?0:m(ab))+rb+(a.mag||0),fb=fj-rb,s=n=>n?(n>0?'+':'-')+Math.abs(n):'',mt=/^(\d+)d(\d+)$/.exec(a.dano),b=(a.conj&&mgc?mgc.atq:m(ab)+pb)+(a.mag||0);
    acciones.push({n:a.n,t:'Tirada de ataque '+(a.conj?'de conjuro ':'')+(a.dist?'a distancia':'cuerpo a cuerpo')+': '+sg(b)+', alcance '+a.alc+' m. Acierto: '+((mt?Math.floor(+mt[1]*(+mt[2]+1)/2):+a.dano||0)+fj)+' ('+a.dano+s(fj)+') de daño '+a.tipo+'.'+(a.conj?'':crit)});
    autos.push({n:a.n,ab,b,dano:a.dano+s(fj),danoB:a.dano+s(fb),tipo:a.tipo,alc:'alcance '+a.alc+' m',props:a.props,mae:'',sinComp:false,dist:a.dist,...(rb?{ext:rabL}:{})});
  }
  for(const a of f.ataques)acciones.push({n:a.n,t:'Tirada de ataque: '+sg(a.b)+(a.dano?'. Acierto: '+a.dano+(a.tipo?' de daño '+a.tipo:''):'')+(a.nota?'. '+a.nota:'')});
  const adicionales=[],reacciones=[],libres=[],rasgos=[];
  const lim=t=>t.replace(/^(Reacción|Acción adicional):\s*/,'');
  const nom=o=>o.split(' · ')[1]||o;
  for(const e of d.estados){
    const q=e.gasta&&f.recursos.find(r=>r.a===e.gasta),uso=q?' ('+(q.max-q.uso)+'/'+q.max+' usos)':'';
    const it={n:e.n+uso+(e.activo?' — activo':''),t:[e.txt,e.cond&&('Cuándo: '+e.cond),e.dur&&('Duración: '+e.dur)].filter(Boolean).join('. ')};
    ({accion:acciones,adicional:adicionales,reaccion:reacciones,libre:libres}[e.acc]||libres).push(it);
  }
  for(const a of d.avisos){
    if(a.estado)continue;
    const it={n:nom(a.o),t:lim(a.txt)};
    if(a.acc==='adicional')adicionales.push(it);else if(a.acc==='reaccion')reacciones.push(it);else rasgos.push(it);
  }
  for(const x of d.cambios)rasgos.push({n:x.n,t:inicial(x.cond||'')});
  for(const x of d.ventaja)if(!x.estado)rasgos.push({n:nom(x.o),t:'Ventaja en '+(VENT_NOM[x.en]||x.en)+(x.cond?' ('+x.cond+')':'')});
  for(const x of d.inmune)if(!x.estado)rasgos.push({n:nom(x.o),t:'Inmune a '+x.estados.join(', ')});
  for(const x of d.dano)if(!x.ab&&!x.estado)rasgos.push({n:nom(x.o),t:'Daño adicional '+x.v+(x.cond?' ('+x.cond+')':'')});
  for(const x of d.cd)rasgos.push({n:x.n,t:'CD '+x.v});
  for(const x of d.valores)rasgos.push({n:x.n,t:sg(x.v)});
  // lanzamiento de conjuros, como en las criaturas: una lista por nivel
  const mg=magia(f);
  if(mg&&f.conjuros.length){
    const por={};for(const n of f.conjuros){const q=sp&&sp(n),lv=q&&q.lv!=null?+q.lv:-1;(por[lv]=por[lv]||[]).push(n);}
    const e=espacios(f),L=[];
    for(const lv of Object.keys(por).map(Number).sort((a,b)=>a-b)){
      const cab=lv===0?'Trucos (a voluntad)':lv<0?'Otros':'Nivel '+lv+(e.slots[lv-1]?' ('+e.slots[lv-1]+' espacio'+(e.slots[lv-1]>1?'s':'')+')':'');
      L.push(cab+': '+por[lv].sort((a,b)=>a.localeCompare(b,'es')).join(', '));
    }
    if(e.pact&&e.pact.n)L.push('Magia de pacto: '+e.pact.n+' espacio'+(e.pact.n>1?'s':'')+' de nivel '+e.pact.nivel+' (descanso corto)');
    rasgos.unshift({n:'Lanzamiento de conjuros',t:'Su aptitud mágica es '+HAB_ES[mg.hab]+' (CD '+mg.cd+', '+sg(mg.atq)+' al ataque). Puede lanzar los siguientes conjuros: '+L.join('. ')+'.'});
  }
  const avisos=[];
  if(pesada&&f.activos&&f.activos.furia)avisos.push('La Furia no funciona con armadura pesada: no da su daño ni sus resistencias');
  if(E.armadura&&E.armadura.arm.sig&&!(armaduraArcana&&f.eleg.modelo==='infiltrador'))avisos.push('Desventaja en Sigilo por la armadura');
  if(pen)avisos.push('Fuerza insuficiente para la armadura: velocidad −3 m');
  if(E.armadura&&!armaduraCompetente(f,datos,E.armadura.arm))avisos.push('Sin competencia con la armadura: desventaja en pruebas, salvaciones y ataques de Fue/Des y no puede lanzar conjuros');
  if(E.escudo&&!armaduraCompetente(f,datos,E.escudo.arm))avisos.push('Sin competencia con el escudo');
  const sv=salvas(f);
  return {
    n:f.nombre,cls:Object.entries(clases(f)).map(([c,n])=>((datos&&datos[c]&&datos[c].n)||c)+' '+n).join(' / '),pb,
    ca:{v:ca,o:cao},pg:{max:hpMax(f),cur:f.hp},vel:m1(v)+' m',
    ini:{v:iniciativa(f),vent:d.ventaja.some(x=>x.en==='iniciativa')},
    car:AB.map(a=>({a,v:f.car[a],m:m(a),s:salvBonus(f,a),p:sv.includes(a)})),
    hab:HABIL.filter(([h])=>f.habil[h]).map(([h])=>({n:HAB_NOM[h],b:habBonus(f,h),pericia:f.habil[h]>1})),
    defensas:f.defensas,pp:pasiva(f,'percepcion'),idiomas:f.otras.idiomas.slice(),
    equipo:f.inventario.filter(i=>!i.dia).map(i=>(i.q>1?i.q+'× ':'')+i.n+(i.eq?' (equipado)':'')),
    acciones,autos,adicionales,reacciones,libres,rasgos,avisos,
  };
}
/* eq (opcional): el equipo del compendio, para lo que no se puede usar con armadura pesada (la Furia). */
function activar(f,id,datos,ctx,eq){
  const D=derivados(f,datos).estados,e=D.find(x=>x.id===id);if(!e)return no('no_existe');if(e.activo)return no('ya_activo');
  if(e.sin==='pesada'&&eq){const a=equipado(f,eq).armadura;if(a&&a.arm.tipo==='pesada')return no('armadura_pesada');}
  const g=copia(f),p=estadoPago(f,e);if(p===false)return no(!e.gasta||g.recursos.some(x=>x.a===e.gasta)?'agotado':'no_existe');
  if(p)g.recursos.find(x=>x.a===p.rec).uso+=p.coste;
  if(e.ademas)g.recursos.find(x=>x.a===e.ademas.gasta).uso+=e.ademas.coste;
  for(const q of e.recupera){
    if(q.pacto){const n=espacios(g).pact;if(n)g.pactUsados=Math.max(0,g.pactUsados-(nivelClase(g,'brujo')>=20?n.n:Math.ceil(n.n/2)));continue;}   // Astucia mágica: la mitad de los espacios de pacto (todos, al nivel 20)
    const r=g.recursos.find(x=>x.a===q.rec);if(r)r.uso=q.hasta!=null?Math.min(r.uso,Math.max(0,r.max-q.hasta)):q.n==='todo'?0:Math.max(0,r.uso-(+q.n||0));}
  if(!e.inst){g.activos={...g.activos,[id]:true};if(e.grupo)for(const o of D)if(o.id!==id&&o.grupo===e.grupo)delete g.activos[o.id];}   // grupo: solo uno a la vez (oso, águila o lobo)
  return ok(anota(g,ctx,e.inst?'uso':'estado',e.n+(p&&p.alt?' ('+p.coste+' de '+p.alt+')':'')));
}
/* Al terminar un estado terminan también los que dependen de él (la forma animal elegida en la Furia): hacen falta los datos de las clases para saberlo. */
function desactivar(f,id,ctx,datos){
  if(!f.activos||!f.activos[id])return no('no_existe');
  const g=copia(f);if(datos)for(const e of derivados(f,datos).estados)if(e.si===id)delete g.activos[e.id];delete g.activos[id];return ok(anota(g,ctx,'estado terminado',id));
}
/* Recuperación arcana (mago) y Recuperación natural (Círculo de la tierra): tras un descanso corto, espacios gastados de nivel 5 o menos que sumen hasta la mitad del nivel de clase, hacia arriba. */
const REC_ESP={'mago-recuperacion':{c:'mago',rec:'mago:recuperacion_arcana'},'druida-recuperacion':{c:'druida',rec:'druida:recuperacion_esp'}};
/* → {tope, gastados:[n1..n5], libre: le queda el uso} o null si no tiene ese rasgo */
function recEspacios(f,id){
  const q=REC_ESP[id],r=q&&f.recursos.find(x=>x.a===q.rec);if(!r)return null;
  return {n:r.n,tope:Math.ceil(nivelClase(f,q.c)/2),gastados:f.slotsUsados.slice(0,5),libre:r.uso<r.max};
}
function recuperarEspacios(f,id,cuantos,ctx){   // cuantos = [de nivel 1, de nivel 2…]
  const q=recEspacios(f,id);if(!q)return no('no_existe');if(!q.libre)return no('agotado');
  const l=Array.from({length:5},(_,i)=>int((cuantos||[])[i],0,9,0)),suma=l.reduce((s,n,i)=>s+n*(i+1),0);
  if(!suma||l.some((n,i)=>n>q.gastados[i])||(cuantos||[]).slice(5).some(Boolean))return no('nada_que_devolver');if(suma>q.tope)return no('demasiados_espacios');
  const g=copia(f);l.forEach((n,i)=>{g.slotsUsados[i]-=n;});g.recursos.find(x=>x.a===REC_ESP[id].rec).uso++;delete g.dec[id];
  return ok(anota(g,ctx,'espacios recuperados',l.map((n,i)=>n?n+' de nivel '+(i+1):'').filter(Boolean).join(', ')));
}
/* Intercambios entre usos de un rasgo y espacios de conjuro (efecto «cambio»): qué se puede hacer ahora → {ops:[v], no: por qué no}. v = nivel del espacio que se gasta, usos que se convierten o 0 si no hay nada que elegir. */
function cambioOpciones(f,x){
  const rec=k=>f.recursos.find(r=>r.a===k),e=espacios(f),lim=x.gasta&&rec(x.gasta),dr=x.da.rec&&rec(x.da.rec),pr=x.paga&&x.paga.rec&&rec(x.paga.rec);
  if(lim&&lim.uso>=lim.max)return {ops:[],no:'Ya lo has usado: vuelve tras un descanso largo'};
  if(x.da.rec&&(!dr||!dr.uso))return {ops:[],no:'No has gastado ningún uso'};
  if(x.agotado&&dr.uso<dr.max)return {ops:[],no:'Aún te quedan usos'};
  if(!x.paga)return {ops:[0]};
  if(x.paga.esp){const ops=e.slots.map((n,i)=>i+1>=x.paga.esp&&f.slotsUsados[i]<n?i+1:0).filter(Boolean);return ops.length?{ops}:{ops,no:'No te quedan espacios de conjuro'};}
  if(x.paga.pacto)return e.pact&&f.pactUsados<e.pact.n?{ops:[0]}:{ops:[],no:'No te quedan espacios de Magia del pacto'};
  const quedan=pr?pr.max-pr.uso:0;if(!quedan)return {ops:[],no:'No te quedan usos'};
  if(x.paga.tabla){const ops=x.paga.tabla.filter(([L,c,nv])=>x.lv>=nv&&quedan>=c).map(([L])=>L);return ops.length?{ops}:{ops,no:'No te quedan puntos para ningún espacio'};}   // [nivel del espacio, coste, nivel de clase mínimo]
  if(x.da.rec)return quedan>=(x.paga.n||1)?{ops:[0]}:{ops:[],no:'No te quedan usos'};   // un uso de un rasgo por otro
  if(x.da.gastado){const tope=Math.ceil(prof(f)/2),ops=f.slotsUsados.map((n,i)=>n&&i<tope?i+1:0).filter(Boolean);return ops.length?{ops}:{ops,no:'No has gastado ningún espacio de nivel '+tope+' o menos'};}   // Servirse del poder divino: solo devuelve uno ya gastado, hasta la mitad de la competencia
  if(x.da.esp)return {ops:[0]};
  const ops=[];for(let k=1;k<=quedan&&k*x.paga.por<=9;k++)ops.push(k);
  return ops.length?{ops}:{ops,no:'No te quedan usos'};
}
function intercambiar(f,id,v,datos,ctx){
  const x=derivados(f,datos).cambios.find(q=>q.id===id);if(!x)return no('no_existe');const o=cambioOpciones(f,x);if(!o.ops.includes(v))return no('agotado');
  const g=copia(f),rec=k=>g.recursos.find(r=>r.a===k),tb=x.paga&&x.paga.tabla;
  if(x.paga&&x.paga.esp)g.slotsUsados[v-1]++;else if(x.paga&&x.paga.pacto)g.pactUsados++;else if(tb)rec(x.paga.rec).uso+=tb.find(q=>q[0]===v)[1];else if(x.paga)rec(x.paga.rec).uso+=x.paga.n||(x.da.gastado?1:v)||1;
  if(x.da.rec){const r=rec(x.da.rec);r.uso=Math.max(0,r.uso-(x.da.n==='nivel'?v:x.da.n||1));}   // n:'nivel' → tantos como el nivel del espacio gastado (Fuente de magia)
  else{const L=tb||x.da.gastado?v:x.da.esp||v*x.paga.por;if(g.slotsUsados[L-1])g.slotsUsados[L-1]--;else{g.slotsMas=g.slotsMas||Array(9).fill(0);g.slotsMas[L-1]++;}}   // sin ninguno gastado de ese nivel, el espacio es uno más (hasta el descanso largo)
  if(x.gasta)rec(x.gasta).uso++;
  return ok(anota(g,ctx,'intercambio',x.n+(tb||x.da.gastado||x.paga&&x.paga.esp?' (espacio de nivel '+v+')':x.da.esp===0?' (espacio de nivel '+v*x.paga.por+')':'')));
}
function descansoCorto(f,dados,ctx){
  if(muerto(f))return no('muerto');const g=copia(f);let cura=0;
  for(const x of Array.isArray(dados)?dados:[]){const q=dg(g)[x&&x.c];if(!q||q.quedan<1)return no('sin_dados');const v=Number(x.v);if(!Number.isInteger(v)||v<1||v>q.d)return no('dado_invalido');
    g.dgUsados[x.c]++;cura+=Math.max(1,v+mod(g.car.con));}   // cada dado recupera como mínimo 1
  g.hp=Math.min(hpMax(g),g.hp+cura);for(const i of g.inventario)if(i.uso&&i.rec==='corto')i.ug=0;   // cargas de descanso corto
  g.pactUsados=0;for(const r of g.recursos){if(r.rec==='corto')r.uso=0;else if(r.cor)r.uso=Math.max(0,r.uso-r.cor);else if(r.tras&&r.uso>=r.max)r.uso=Math.max(0,r.max-1);}g.activos={};   // tras: si no queda ninguna carga, el descanso corto da una
  if(nivelClase(g,'explorador')>=10)g.agot=Math.max(0,g.agot-1);   // Infatigable: un nivel de cansancio menos
  decMarcar(g,'corto');
  return ok(anota(g,ctx,'descanso corto','+'+cura+' PG'));
}
function descansoLargo(f,ctx){
  if(muerto(f))return no('muerto');const g=copia(f);g.hp=hpMax(g);g.temp=0;for(const c of Object.keys(g.dgUsados))g.dgUsados[c]=0;   // todos los PG y todos los dados de golpe; los PG temporales se pierden
  g.slotsUsados=g.slotsUsados.map(()=>0);delete g.slotsMas;g.pactUsados=0;for(const r of g.recursos)if(r.rec)r.uso=r.tras?Math.max(0,r.max-r.tras):0;g.agot=Math.max(0,g.agot-1);g.activos={};for(const i of g.inventario)if(i.uso&&i.rec)i.ug=0;   // las cargas que se recuperan con descanso corto o largo vuelven solas
  if(g.lin&&g.lin.insp)g.insp=true;   // Ingenioso (humano): inspiración heroica tras el descanso largo
  g.inventario=g.inventario.filter(i=>!(i.tmp&&/^elixir experimental: /.test(fold(i.n))));   // los elixires del alquimista duran hasta el final del descanso largo
  g.mnt=g.mnt.filter(m=>m.comp!=='canon'&&m.comp!=='canon_b');   // el cañón dura una hora
  g.maesCambio=1;   // Maestría con armas: tras el descanso largo se puede cambiar una de las elegidas
  for(const q of DEC_REGLAS)if(q.mom.every(m=>m==='corto'))delete g.dec[q.id];   // lo que solo se decide tras un descanso corto ya no espera
  decMarcar(g,'largo');
  return ok(anota(g,ctx,'descanso largo',''));
}
/* camp: {criterio:'hito'|'xp'} de la campaña; null para fichas libres (siempre se puede subir) */
function puedeSubir(f,camp){
  if(nivel(f)>=20)return no('nivel_maximo');
  if(f.origen!=='campana'||!camp)return ok(f);
  if(camp.criterio==='xp')return f.xp>=XP[nivel(f)]?ok(f):no('faltan_xp');
  return f.concedidas>0?ok(f):no('sin_hito');
}
function conceder(f,n,ctx){if(!ctx||ctx.rol!=='dm')return no('solo_dm');const g=copia(f);g.concedidas=clamp(g.concedidas+int(n,1,20,1),0,20);return ok(anota(g,ctx,'hito concedido',String(n)));}
/* op: {c:clase, hp:resultado del dado (omitir = media), mejora:{fue:1,des:1}|{dote:'Alerta'}} */
function subir(f,op,camp,ctx){
  const p=puedeSubir(f,camp);if(!p.ok)return p;
  op=op||{};if(!Object.hasOwn(CLASES,op.c))return no('clase_invalida');
  const C=CLASES[op.c],g=copia(f),nc=nivelClase(g,op.c)+1;
  const media=Math.floor(C.d/2)+1;let hp=g.niveles.length===0?C.d:media;
  if(op.hp!=null&&g.niveles.length){hp=Number(op.hp);if(!Number.isInteger(hp)||hp<1||hp>C.d)return no('hp_invalido');}
  const pide=MEJ.includes(nc)||(C.mej||[]).includes(nc),m=op.mejora;
  if(pide){
    if(!m||typeof m!=='object')return no('falta_mejora');
    if(m.dote!=null){const d=txt(m.dote,60);if(!d||d.toLowerCase()===DOTE_MEJORA.toLowerCase())return no('mejora_invalida');g.dotes.push(d);}   // «Mejora de característica» no se elige como dote suelta: se elige +2 o +1/+1
    else{let t=0;for(const [a,v] of Object.entries(m)){if(!AB.includes(a))return no('mejora_invalida');const q=int(v,1,2,0);if(!q)return no('mejora_invalida');if(g.car[a]+q>20)return no('tope_20');g.car[a]+=q;t+=q;}
      if(t!==2)return no('mejora_invalida');
      if(g.dotes.length<30)g.dotes.push(DOTE_MEJORA);}   // subir características ES la dote «Mejora de característica»; es repetible, así que cada vez se anota una
  }else if(m)return no('mejora_no_toca');
  const cp=op.comp;   // competencia, pericia o salvación nueva que da este nivel
  if(cp&&typeof cp==='object'){
    if(cp.habil&&Object.hasOwn(HAB_AB,cp.habil)){const v=int(cp.nivel,1,2,1);if((g.habil[cp.habil]||0)>=v)return no('mejora_invalida');g.habil[cp.habil]=v;}
    if(cp.salvac){if(!AB.includes(cp.salvac)||g.salvac.includes(cp.salvac))return no('mejora_invalida');g.salvac=AB.filter(x=>x===cp.salvac||g.salvac.includes(x));}
    if(cp.idioma){const i=txt(cp.idioma,60);if(!i||g.otras.idiomas.some(x=>x.toLowerCase()===i.toLowerCase())||g.otras.idiomas.length>=40)return no('mejora_invalida');g.otras.idiomas.push(i);}   // los idiomas solo se amplían al subir de nivel
  }
  g.niveles.push({c:op.c,hp});decMarcar(g,'nivel',op.c,nc);
  if(g.origen==='campana'&&camp&&camp.criterio!=='xp')g.concedidas--;
  g.hp=Math.min(hpMax(g),g.hp+Math.max(1,hp+mod(g.car.con)));
  return ok(anota(g,ctx,'subida',op.c+' '+nc));
}
function bajar(f,ctx){if(f.origen==='campana')return no('bloqueado');if(!f.niveles.length)return no('sin_niveles');const g=copia(f);g.niveles.pop();carDeshacer(g);g.hp=Math.min(g.hp,hpMax(g));return ok(anota(g,ctx,'bajada',''));}
const EDIT=['nombre','especie','trasfondo','notas','subclase','tamano'];
const IDENT=['especie','trasfondo','subclase'];
/* campos de la ficha que se tocan a mano; en campaña car/xp/niveles quedan bloqueados salvo xp para el máster */
function editar(f,campo,valor,ctx){
  const g=copia(f),camp=f.origen==='campana';
  if(IDENT.includes(campo)&&txt(valor,80)!==f[campo]&&(campo!=='subclase'||f.subclase))return no('bloqueado');   // especie y trasfondo salen de la creación; la subclase se elige una vez; nada de eso cambia después
  if(EDIT.includes(campo))g[campo]=txt(valor,campo==='notas'?5000:80);
  else if(campo==='ca'){g.ca=int(valor,0,40,10);}
  else if(campo==='insp'){g.insp=!!valor;}
  else if(campo==='muerte.ex'||campo==='muerte.fa'){g.muerte[campo.slice(7)]=int(valor,0,3);}
  else if(campo==='vel'){g.vel=txt(valor,20)||'9 m';}
  else if(campo.startsWith('vis.')){if(!visPon(g,campo.slice(4),valor))return no('invalido');}   // '' vuelve a lo automático
  else if(campo==='agot'){g.agot=int(valor,0,6,0);}
  else if(campo.startsWith('pers.')&&PERS.includes(campo.slice(5))){const k=campo.slice(5);g.pers[k]=sinCtl(valor,PERS_CORTO.includes(k)?60:3000);}
  else if(campo==='magia.hab'){g.magia.hab=AB.includes(valor)?valor:'';}
  else if(campo.startsWith('mon.')&&MON.includes(campo.slice(4))){g.mon[campo.slice(4)]=int(valor,0,9999999);}
  else if(campo==='xp'){if(camp&&!(ctx&&ctx.rol==='dm'))return no('solo_dm');g.xp=int(valor,0,9999999);}
  else if(campo==='titulo'){if(camp&&!(ctx&&ctx.rol==='dm'))return no('solo_dm');g.titulo=txt(valor,40);}   // título bajo el nombre (Grimorio): en campaña lo pone el máster
  else if(campo.startsWith('car.'))return no('bloqueado');   // las características solo cambian al subir de nivel
  else return no('bloqueado');
  if(!muerto(f)&&muerto(g))muerteReg(g,campo==='agot'?'Cansancio de nivel 6':'Tres fallos marcados a mano en las salvaciones contra muerte',ctx);
  return ok(anota(g,ctx,'edicion',campo));
}
/* ---- exportar / importar ---- */
const L={
  es:{ab:['FUE','DES','CON','INT','SAB','CAR'],nv:'Nivel',cl:'Clases',es:'Especie',tf:'Trasfondo',pg:'PG',ca:'CA',vl:'Velocidad',pb:'Competencia',dg:'Dados de golpe',sl:'Espacios de conjuro',rc:'Recursos',dt:'Dotes',nt:'Notas',
    c:{artifice:'Artífice',barbaro:'Bárbaro',bardo:'Bardo',brujo:'Brujo',clerigo:'Clérigo',druida:'Druida',explorador:'Explorador',guerrero:'Guerrero',hechicero:'Hechicero',mago:'Mago',monje:'Monje',paladin:'Paladín',picaro:'Pícaro'}},
  en:{ab:['STR','DEX','CON','INT','WIS','CHA'],nv:'Level',cl:'Classes',es:'Species',tf:'Background',pg:'HP',ca:'AC',vl:'Speed',pb:'Proficiency',dg:'Hit Dice',sl:'Spell slots',rc:'Resources',dt:'Feats',nt:'Notes',
    c:{artifice:'Artificer',barbaro:'Barbarian',bardo:'Bard',brujo:'Warlock',clerigo:'Cleric',druida:'Druid',explorador:'Ranger',guerrero:'Fighter',hechicero:'Sorcerer',mago:'Wizard',monje:'Monk',paladin:'Paladin',picaro:'Rogue'}},
  fr:{ab:['FOR','DEX','CON','INT','SAG','CHA'],nv:'Niveau',cl:'Classes',es:'Espèce',tf:'Historique',pg:'PV',ca:'CA',vl:'Vitesse',pb:'Maîtrise',dg:'Dés de vie',sl:'Emplacements de sorts',rc:'Ressources',dt:'Dons',nt:'Notes',
    c:{artifice:'Artificier',barbaro:'Barbare',bardo:'Barde',brujo:'Occultiste',clerigo:'Clerc',druida:'Druide',explorador:'Rôdeur',guerrero:'Guerrier',hechicero:'Ensorceleur',mago:'Magicien',monje:'Moine',paladin:'Paladin',picaro:'Roublard'}},
  pt:{ab:['FOR','DES','CON','INT','SAB','CAR'],nv:'Nível',cl:'Classes',es:'Espécie',tf:'Antecedente',pg:'PV',ca:'CA',vl:'Deslocamento',pb:'Proficiência',dg:'Dados de vida',sl:'Espaços de magia',rc:'Recursos',dt:'Talentos',nt:'Notas',
    c:{artifice:'Artífice',barbaro:'Bárbaro',bardo:'Bardo',brujo:'Bruxo',clerigo:'Clérigo',druida:'Druida',explorador:'Patrulheiro',guerrero:'Guerreiro',hechicero:'Feiticeiro',mago:'Mago',monje:'Monge',paladin:'Paladino',picaro:'Ladino'}},
  it:{ab:['FOR','DES','COS','INT','SAG','CAR'],nv:'Livello',cl:'Classi',es:'Specie',tf:'Background',pg:'PF',ca:'CA',vl:'Velocità',pb:'Competenza',dg:'Dadi vita',sl:'Slot incantesimo',rc:'Risorse',dt:'Talenti',nt:'Note',
    c:{artifice:'Artefice',barbaro:'Barbaro',bardo:'Bardo',brujo:'Warlock',clerigo:'Chierico',druida:'Druido',explorador:'Ranger',guerrero:'Guerriero',hechicero:'Stregone',mago:'Mago',monje:'Monaco',paladin:'Paladino',picaro:'Ladro'}},
  de:{ab:['STR','GES','KON','INT','WEI','CHA'],nv:'Stufe',cl:'Klassen',es:'Spezies',tf:'Hintergrund',pg:'TP',ca:'RK',vl:'Bewegungsrate',pb:'Übungsbonus',dg:'Trefferwürfel',sl:'Zauberplätze',rc:'Ressourcen',dt:'Talente',nt:'Notizen',
    c:{artifice:'Magieschmied',barbaro:'Barbar',bardo:'Barde',brujo:'Hexenmeister',clerigo:'Kleriker',druida:'Druide',explorador:'Waldläufer',guerrero:'Kämpfer',hechicero:'Zauberer',mago:'Magier',monje:'Mönch',paladin:'Paladin',picaro:'Schurke'}}};
const L2={   // etiquetas de los apartados añadidos a la ficha completa
  es:{hb:'Habilidades',sv:'Salvaciones',at:'Ataques',rg:'Rasgos',mg:'Conjuros',mh:'Característica de lanzamiento',cs:'Estados',rs:'Resistencias',im:'Inmunidades',vu:'Vulnerabilidades',id:'Idiomas',ar:'Armas',am:'Armaduras',he:'Herramientas',iv:'Inventario',mo:'Monedas',pa:'Pasivas',
    pe:{lugar:'Lugar de origen',altura:'Altura',peso:'Peso',ojos:'Ojos',piel:'Piel',pelo:'Pelo',alineamiento:'Alineamiento',edad:'Edad',aspecto:'Aspecto',personalidad:'Personalidad',ideales:'Ideales',vinculos:'Vínculos',defectos:'Defectos',historia:'Historia'}},
  en:{hb:'Skills',sv:'Saving throws',at:'Attacks',rg:'Features',mg:'Spells',mh:'Spellcasting ability',cs:'Conditions',rs:'Resistances',im:'Immunities',vu:'Vulnerabilities',id:'Languages',ar:'Weapons',am:'Armor',he:'Tools',iv:'Inventory',mo:'Coins',pa:'Passive',
    pe:{lugar:'Place of origin',altura:'Height',peso:'Weight',ojos:'Eyes',piel:'Skin',pelo:'Hair',alineamiento:'Alignment',edad:'Age',aspecto:'Appearance',personalidad:'Personality',ideales:'Ideals',vinculos:'Bonds',defectos:'Flaws',historia:'Backstory'}},
  fr:{hb:'Compétences',sv:'Jets de sauvegarde',at:'Attaques',rg:'Aptitudes',mg:'Sorts',mh:'Caractéristique d’incantation',cs:'États',rs:'Résistances',im:'Immunités',vu:'Vulnérabilités',id:'Langues',ar:'Armes',am:'Armures',he:'Outils',iv:'Inventaire',mo:'Pièces',pa:'Passives',
    pe:{lugar:"Lieu d'origine",altura:'Taille',peso:'Poids',ojos:'Yeux',piel:'Peau',pelo:'Cheveux',alineamiento:'Alignement',edad:'Âge',aspecto:'Apparence',personalidad:'Personnalité',ideales:'Idéaux',vinculos:'Liens',defectos:'Défauts',historia:'Histoire'}},
  pt:{hb:'Perícias',sv:'Salvaguardas',at:'Ataques',rg:'Características',mg:'Magias',mh:'Atributo de conjuração',cs:'Condições',rs:'Resistências',im:'Imunidades',vu:'Vulnerabilidades',id:'Idiomas',ar:'Armas',am:'Armaduras',he:'Ferramentas',iv:'Inventário',mo:'Moedas',pa:'Passivas',
    pe:{lugar:'Local de origem',altura:'Altura',peso:'Peso',ojos:'Olhos',piel:'Pele',pelo:'Cabelo',alineamiento:'Tendência',edad:'Idade',aspecto:'Aparência',personalidad:'Personalidade',ideales:'Ideais',vinculos:'Vínculos',defectos:'Defeitos',historia:'História'}},
  it:{hb:'Abilità',sv:'Tiri salvezza',at:'Attacchi',rg:'Capacità',mg:'Incantesimi',mh:'Caratteristica da incantatore',cs:'Condizioni',rs:'Resistenze',im:'Immunità',vu:'Vulnerabilità',id:'Linguaggi',ar:'Armi',am:'Armature',he:'Strumenti',iv:'Inventario',mo:'Monete',pa:'Passive',
    pe:{lugar:"Luogo d'origine",altura:'Altezza',peso:'Peso',ojos:'Occhi',piel:'Pelle',pelo:'Capelli',alineamiento:'Allineamento',edad:'Età',aspecto:'Aspetto',personalidad:'Personalità',ideales:'Ideali',vinculos:'Legami',defectos:'Difetti',historia:'Storia'}},
  de:{hb:'Fertigkeiten',sv:'Rettungswürfe',at:'Angriffe',rg:'Merkmale',mg:'Zauber',mh:'Zauberattribut',cs:'Zustände',rs:'Resistenzen',im:'Immunitäten',vu:'Anfälligkeiten',id:'Sprachen',ar:'Waffen',am:'Rüstungen',he:'Werkzeuge',iv:'Inventar',mo:'Münzen',pa:'Passive',
    pe:{lugar:'Herkunftsort',altura:'Größe',peso:'Gewicht',ojos:'Augen',piel:'Haut',pelo:'Haare',alineamiento:'Gesinnung',edad:'Alter',aspecto:'Aussehen',personalidad:'Persönlichkeit',ideales:'Ideale',vinculos:'Bindungen',defectos:'Makel',historia:'Hintergrundgeschichte'}}};
const fm=v=>(v>=0?'+':'')+v;
/* Apartados de la ficha completa en Markdown; solo salen los que tienen algo escrito. */
function mdCompleta(f,l2,l){
  const s=[],mk=(t,v)=>v&&v.length&&s.push('',`**${t}:** ${v}`);
  const sv=salvas(f);if(sv.length)s.push('',`**${l2.sv}:** `+sv.map(a=>`${l.ab[AB.indexOf(a)]} ${fm(salvBonus(f,a))}`).join(', '));
  const hb=HABIL.map(([h])=>h).filter(h=>f.habil[h]);if(hb.length)s.push('',`**${l2.hb}:** `+hb.map(h=>`${HAB_NOM[h]} ${fm(habBonus(f,h))}${f.habil[h]===2?'★':''}`).join(', '));
  {const v=visTxt(visDe(f),true);if(v)s.push('',`**Sentidos:** ${v}`);}   // solo en español de momento, como el resto de lo nuevo
  const at=f.ataques;if(at.length)s.push('',`**${l2.at}:**`,...at.map(a=>`- ${a.n} ${fm(a.b)}${a.dano?` · ${a.dano}${a.tipo?' '+a.tipo:''}`:''}${a.nota?` — ${a.nota}`:''}`));
  if(f.rasgos.length)s.push('',`**${l2.rg}:**`,...f.rasgos.map(r=>{const q=f.recursos.find(x=>x.id===r.r);return `- ${r.n}${q?` (${q.max-q.uso}/${q.max})`:''}${r.txt?': '+r.txt.replace(/\s*\n\s*/g,' '):''}`;}));
  const m=magia(f);
  if(f.conjuros.length||f.magia.hab){const nv=f.conjuros.map(n=>({n,lv:f.magia.niv[n]||0,p:f.magia.prep.includes(n)})).sort((a,b)=>a.lv-b.lv||a.n.localeCompare(b.n));
    s.push('',`**${l2.mg}:**`+(f.magia.hab?` ${l2.mh} ${l.ab[AB.indexOf(f.magia.hab)]}`:''),...nv.map(c=>`- ${c.lv?c.lv+'º ':''}${c.n}${c.p?' ✓':''}`));}
  for(const [k,t] of [['estados',l2.cs],['res',l2.rs],['inm',l2.im],['vul',l2.vu]])mk(t,f.defensas[k]&&f.defensas[k].join(', '));
  for(const [k,t] of [['idiomas',l2.id],['armas',l2.ar],['armaduras',l2.am],['herramientas',l2.he]])mk(t,f.otras[k]&&f.otras[k].join(', '));
  const mon=Object.entries(f.mon).filter(([,v])=>v);
  if(f.inventario.length||mon.length)s.push('',`**${l2.iv}:**`,...(mon.length?['- '+l2.mo+': '+mon.map(([k,v])=>v+' '+k).join(', ')]:[]),...f.inventario.map(i=>`- ${i.n}${i.q>1?' ×'+i.q:''}${i.nota?' — '+i.nota:''}`));
  if(f.mnt.length){const kg=n=>Math.round(n*100)/100+' kg';   // monturas: su carga y lo que llevan (texto solo en español de momento, como el resto de lo nuevo)
    s.push('','**Monturas:**',...f.mnt.flatMap(m=>{const c=monturaCarga(m);
      return [`- ${m.nombre}${m.tipo&&m.tipo!==m.nombre?` (${m.tipo})`:''} · CA ${m.ca} · PG ${m.pg}/${m.pgMax} · ${m.vel} · ${kg(c.total)} / ${kg(c.capacidad)}${m.desc?' — '+m.desc.replace(/\s*\n\s*/g,' '):''}`,...m.inv.map(i=>`  - ${i.n}${i.q>1?' ×'+i.q:''}${i.nota?' — '+i.nota:''}`)];}));}
  for(const k of PERS)if(f.pers[k])s.push('',`**${l2.pe[k]}:** ${f.pers[k].replace(/\s*\n\s*/g,' ')}`);
  return s;
}
/* opts: {idioma:'es'|'en'|…, formato:'json'|'md', registro:false} */
function exportar(f,opts){
  opts=opts||{};const idioma=L[opts.idioma]?opts.idioma:'es',l=L[idioma];
  if(opts.formato==='md'){
    const e=espacios(f),q=dg(f);
    const s=[`# ${f.nombre}`,'',`**${l.nv}:** ${nivel(f)} · **${l.cl}:** ${Object.entries(clases(f)).map(([c,n])=>l.c[c]+' '+n).join(', ')||'—'}`,
      `**${l.es}:** ${f.especie||'—'} · **${l.tf}:** ${f.trasfondo||'—'} · **${l.pb}:** ${fm(prof(f))}`,`**${l.pg}:** ${f.hp}/${hpMax(f)}${f.temp?' (+'+f.temp+')':''} · **${l.ca}:** ${f.ca} · **${l.vl}:** ${f.vel}`,'',
      '| '+l.ab.join(' | ')+' |','|'+l.ab.map(()=>'---').join('|')+'|','| '+AB.map(a=>`${f.car[a]} (${fm(mod(f.car[a]))})`).join(' | ')+' |'];
    if(Object.keys(q).length)s.push('',`**${l.dg}:** `+Object.entries(q).map(([c,x])=>`${x.quedan}/${x.total} d${x.d}`).join(', '));
    if(e.nivelCaster||e.pact)s.push(`**${l.sl}:** `+[...e.slots.map((n,i)=>n?`${i+1}º ${n-f.slotsUsados[i]}/${n}`:null).filter(Boolean),e.pact?`P ${e.pact.n-f.pactUsados}/${e.pact.n} (${e.pact.nivel}º)`:null].filter(Boolean).join(' · '));
    if(f.recursos.length)s.push('',`**${l.rc}:**`,...f.recursos.map(r=>`- ${r.n}: ${r.max-r.uso}/${r.max}`));
    if(f.dotes.length)s.push('',`**${l.dt}:** ${f.dotes.join(', ')}`);
    s.push(...mdCompleta(f,L2[idioma],l));
    if(f.notas)s.push('',`**${l.nt}:**`,'',f.notas);
    return s.join('\n')+'\n';
  }
  const o=JSON.parse(JSON.stringify(f));if(!opts.registro)o.registro=[];o.dm=[];o.pendientes=[];   // lo del máster nunca sale de la campaña
  return JSON.stringify({formato:'herramientas-del-master/ficha',v:1,idioma,ficha:o},null,2);
}
function importar(t){
  let o;try{o=JSON.parse(t);}catch{return no('json');}
  if(!o||o.formato!=='herramientas-del-master/ficha'||o.v!==1)return no('formato');
  const f=norm(o.ficha);if(!f)return no('ficha');f.origen='libre';f.campana='';f.campanaR='';f.dueno='';f.base='';f.jugador='';f.estado='activo';f.propietario='';f.dm=[];f.id='f'+Math.random().toString(36).slice(2,10);return ok(f); // lo importado nunca entra como personaje de campaña
}
/* ---- importar desde Roliando (export «dnd-sheet» v1) ----
   Traduce lo que el modelo de la ficha puede guardar. Lo demás (formas salvajes, monturas, efectos…) se ignora y se avisa.
   res(nombreIngles) → {n,lv} del conjuro en nuestra lista, o null. */
const R_CLASE={artificer:'artifice',barbarian:'barbaro',bard:'bardo',warlock:'brujo',cleric:'clerigo',druid:'druida',ranger:'explorador',fighter:'guerrero',sorcerer:'hechicero',wizard:'mago',monk:'monje',paladin:'paladin',rogue:'picaro'};
const R_ESP={aasimar:'Aasimar',dragonborn:'Dracónido',dwarf:'Enano',elf:'Elfo',gnome:'Gnomo',goliath:'Goliat',halfling:'Mediano',human:'Humano',orc:'Orco',tiefling:'Tiefling'};
const R_TRAS={acolyte:'Acólito',artisan:'Artesano',charlatan:'Charlatán',criminal:'Criminal',entertainer:'Artista',farmer:'Granjero',guard:'Guardia',guide:'Guía',hermit:'Ermitaño',merchant:'Mercader',noble:'Noble',sage:'Sabio',sailor:'Marinero',scribe:'Escriba',soldier:'Soldado',wayfarer:'Viajero'};
const R_SUB={circle_of_the_moon:'Círculo de la Luna',circle_of_the_land:'Círculo de la Tierra',circle_of_the_sea:'Círculo del Mar',circle_of_the_stars:'Círculo de las Estrellas',
  champion:'Campeón',battle_master:'Maestro de batalla',eldritch_knight:'Caballero místico',college_of_lore:'Colegio del Conocimiento',college_of_valor:'Colegio del Valor',life_domain:'Dominio de la Vida',light_domain:'Dominio de la Luz',
  trickery_domain:'Dominio del Engaño',war_domain:'Dominio de la Guerra',evoker:'Evocador',abjurer:'Abjurador',diviner:'Adivino',illusionist:'Ilusionista',thief:'Ladrón',assassin:'Asesino',arcane_trickster:'Embaucador arcano',
  oath_of_devotion:'Juramento de Devoción',oath_of_the_ancients:'Juramento de los Ancianos',oath_of_vengeance:'Juramento de Venganza',oath_of_glory:'Juramento de Gloria',hunter:'Cazador',beast_master:'Señor de las bestias',
  gloom_stalker:'Acechador de la penumbra',fey_wanderer:'Vagabundo feérico',draconic_sorcery:'Hechicería dracónica',wild_magic_sorcery:'Hechicería salvaje',aberrant_sorcery:'Hechicería aberrante',clockwork_sorcery:'Hechicería mecánica',
  fiend_patron:'Infernal',archfey_patron:'Archifeérico',great_old_one_patron:'Gran Antiguo',celestial_patron:'Celestial',warrior_of_the_open_hand:'Guerrero de la mano abierta',warrior_of_shadow:'Guerrero de las sombras',
  warrior_of_mercy:'Guerrero de la misericordia',warrior_of_the_elements:'Guerrero de los elementos',path_of_the_berserker:'Senda del berserker',path_of_the_wild_heart:'Senda del corazón salvaje',path_of_the_world_tree:'Senda del árbol del mundo',path_of_the_zealot:'Senda del fanático'};
const R_HAB={acrobatics:'acrobacias','animal handling':'animales',arcana:'arcanos',athletics:'atletismo',deception:'engano',history:'historia',insight:'perspicacia',intimidation:'intimidacion',investigation:'investigacion',
  medicine:'medicina',nature:'naturaleza',perception:'percepcion',performance:'interpretacion',persuasion:'persuasion',religion:'religion','sleight of hand':'juego',stealth:'sigilo',survival:'supervivencia'};
const R_AB={str:'fue',dex:'des',con:'con',int:'int',wis:'sab',cha:'car'};
const R_MON={cp:'pc',cobre:'pc',sp:'pp',plata:'pp',ep:'pe',electro:'pe',gp:'po',oro:'po',pp:'ppt',platino:'ppt'};
const rBase=s=>String(s==null?'':s).replace(/^\d+_/,'').replace(/_[A-Z]{2,6}$/,'');           // 00_Druid_XPHB → Druid
const rHum=s=>rBase(s).replace(/_/g,' ');
const rClave=s=>rBase(s).toLowerCase();
function desdeRoliando(t,res){
  let o;try{o=typeof t==='string'?JSON.parse(t):t;}catch{return no('json');}
  if(!o||typeof o!=='object'||o.kind!=='dnd-sheet'||!o.sheet||typeof o.sheet!=='object')return no('formato');
  const s=o.sheet,b=s.build&&typeof s.build==='object'?s.build:{},st=s.state&&typeof s.state==='object'?s.state:{},av=[];
  const x={nombre:txt(s.name)||'Sin nombre',xp:s.experience,car:{},niveles:[],pers:{},inventario:[],mon:{},otras:{},defensas:{},magia:{niv:{},prep:[]},habil:{},recursos:[],slotsUsados:[],dgUsados:{}};
  const ab=s.abilities||{};for(const k of Object.keys(R_AB))x.car[R_AB[k]]=ab[k];
  // clases: cada nivel una entrada; los PG por nivel salen de la media y se ajustan al máximo que traía la hoja
  const lista=Array.isArray(s.classes)?s.classes:[];
  const cls=lista.map(c=>({c:R_CLASE[rClave(c&&c.class)],n:int(c&&c.level,0,20),sub:c&&c.subclass})).filter(c=>c.c&&c.n);
  for(const c of cls)for(let i=0;i<c.n&&x.niveles.length<20;i++)x.niveles.push({c:c.c,hp:x.niveles.length?Math.floor(CLASES[c.c].d/2)+1:CLASES[c.c].d});
  if(!x.niveles.length)return no('clases');
  if(cls.length>1)av.push('multiclase: solo se guarda la subclase de la primera clase');
  if(cls[0].sub){const k=rClave(cls[0].sub);x.subclase=R_SUB[k]||rHum(cls[0].sub);}
  {const e=rClave(b.species),l=txt(b.race_choices&&b.race_choices.lineage,40),base=R_ESP[e]||rHum(b.species);
   x.especie=l&&l.toLowerCase().startsWith(base.toLowerCase())?l:base+(l?' ('+l+')':'');
   x.trasfondo=R_TRAS[rClave(b.background)]||rHum(b.background);}
  x.dotes=[];{const d=rHum(b.bg_feat);if(d)x.dotes.push(d);}
  const pd=b.details||{};x.pers={alineamiento:pd.alignment,personalidad:pd.personality,ideales:pd.ideals,vinculos:pd.bonds,defectos:pd.flaws,historia:pd.story};
  // competencias: salvaciones de la clase principal y habilidades elegidas
  const prim=x.niveles[0].c;x.salvac=CLASES[prim].sv.slice();
  for(const h of [].concat(b.skills||[],b.bg_skills||[],(b.race_choices&&b.race_choices.skills)||[])){const k=R_HAB[String(h).toLowerCase()];if(k)x.habil[k]=1;}
  // pericia: la hoja de Roliando solo da el bonificador final; si supera el doble de la competencia sobre la característica, se marca
  const sk=st.skills_cache,mods=st.stats_cache&&st.stats_cache.mods,pb=st.stats_cache&&st.stats_cache.prof;
  if(sk&&mods&&pb)for(const h of Object.keys(sk)){const k=R_HAB[h];if(!k)continue;const a=Object.keys(R_AB).find(q=>R_AB[q]===HAB_AB[k]);
    if(sk[h]-mods[a]===2*pb)x.habil[k]=2;}
  x.otras.idiomas=(Array.isArray(b.languages)?b.languages:[]).map(l=>txt(l,40)).filter(Boolean);
  // conjuros por nombre inglés
  const vistos=new Set(),conj=[],prep=[];let sinTrad=0;
  const add=(slug,p)=>{const r=res?res(rHum(slug)):null;if(!r){sinTrad++;return;}
    if(!vistos.has(r.n)){vistos.add(r.n);conj.push(r.n);if(r.lv)x.magia.niv[r.n]=r.lv;}if(p&&r.lv&&!prep.includes(r.n))prep.push(r.n);};
  const sp=b.spells||{};for(const c of sp.cantrips||[])add(c,false);for(const c of sp.prepared||[])add(c,true);
  const bf=b.bg_feat_choices&&b.bg_feat_choices.spell;if(bf){for(const c of bf.cantrips||[])add(c,false);for(const c of bf.level1||[])add(c,false);}
  for(const c of (b.race_choices&&b.race_choices.cantrips)||[])add(c,false);
  x.conjuros=conj;x.magia.prep=prep;x.magia.hab=CLASES[prim].hab||R_AB[b.race_spell_ability]||'';
  if(sinTrad)av.push(sinTrad+' conjuros sin traducir');
  // inventario y monedas
  for(const i of Array.isArray(s.inventory)?s.inventory:[]){if(!i||!txt(i.name))continue;x.inventario.push({n:txt(i.name,80),q:i.qty,nota:txt(i.damage,200),eq:!!i.equipped,sin:!!i.attuned});}
  for(const k of Object.keys(s.currency||{})){const m=R_MON[String(k).toLowerCase()];if(m)x.mon[m]=(x.mon[m]||0)+int(s.currency[k],0,9999999);}
  // estado de juego
  x.hp=st.hp_current;x.temp=st.hp_temp;x.insp=!!st.inspiration;x.muerte={ex:st.death_saves&&st.death_saves.success,fa:st.death_saves&&st.death_saves.fail};
  for(const n of Object.keys(st.slots_used||{})){const i=int(n,1,9)-1;if(i>=0)x.slotsUsados[i]=int(st.slots_used[n],0,9);}
  for(const d of Object.keys(st.hit_dice_used_by||{})){const c=x.niveles.find(q=>'d'+CLASES[q.c].d===d.replace(/^\d+/,''));if(c)x.dgUsados[c.c]=int(st.hit_dice_used_by[d],0,20);}
  for(const k of Object.keys(st.class_resources||{})){const n=txt(String(k).split(':').pop(),60),uso=int(st.class_resources[k],0,99);if(n)x.recursos.push({n,max:Math.max(uso,1),uso,rec:'largo'});}
  x.ca=st.ac_cache;if(st.stats_cache&&st.stats_cache.speed)x.vel=(Math.round(st.stats_cache.speed*0.3*2)/2).toString().replace('.',',')+' m';
  const df=st.defenses||{},mn=b.manual||{};
  x.defensas={res:[].concat(df.resist||[],mn.resist||[]),inm:[].concat(df.immune||[],mn.immune||[]),vul:[].concat(df.vuln||[],mn.vuln||[]),
    estados:(Array.isArray(st.conditions)?st.conditions:[]).map(c=>typeof c==='string'?c:c&&c.name).filter(Boolean)};
  x.notas=txt(typeof s.notes==='string'?s.notes:'',5000);
  // los PG máximos de la hoja mandan: la diferencia con la media se carga en el último nivel
  const hm=int(st.hp_max,0,9999);
  if(hm&&x.niveles.length>1){const dif=hm-hpMax(norm({...x,hp:undefined})),i=x.niveles.length-1;x.niveles[i].hp=clamp(x.niveles[i].hp+dif,1,CLASES[x.niveles[i].c].d);}
  const f=norm(x);if(!f)return no('ficha');
  f.origen='libre';f.campana='';f.base='';f.jugador='';f.estado='activo';f.propietario='';f.dm=[];f.id='f'+Math.random().toString(36).slice(2,10);
  const nf=Array.isArray(b.shape_forms)?b.shape_forms.length:0,nm=Array.isArray(st.monturas)?st.monturas.length:0,nc=Object.keys(st.companions||{}).length;
  if(nf)av.push(nf+' formas salvajes no importadas');if(nm)av.push(nm+' monturas no importadas');if(nc)av.push(nc+' compañeros no importados');
  return {ok:true,f,avisos:av};
}
/* ---- permisos y cambios propuestos (personajes de campaña) ----
   Fuera de campaña el jugador lo toca todo. Dentro, cada grupo de campos tiene una política que fija el máster:
     libre      → el cambio se aplica y queda en el registro
     propuesta  → el cambio queda pendiente hasta que el máster lo acepte o lo rechace
     bloqueado  → solo el máster
   El jugador trabaja sobre la vista (valores aprobados + sus propuestas); el resto de la aplicación usa los valores aprobados. */
const GRUPO_DE={muertes:'pg',hp:'pg',temp:'pg',agot:'pg',dgUsados:'gasto',bon:'gasto',slotsUsados:'gasto',slotsMas:'gasto',pactUsados:'gasto',recursos:'gasto',activos:'gasto',maestrias:'gasto',maesCambio:'gasto',formas:'gasto',eleg:'gasto',dec:'gasto',nombre:'identidad',ret:'identidad',rsinc:'texto',especie:'identidad',trasfondo:'identidad',
  ca:'datos',vel:'datos',vis:'datos',notas:'texto',subclase:'identidad',tamano:'identidad',insp:'pg',muerte:'pg',inventario:'inventario',mnt:'inventario',mntImg:'identidad',libros:'texto',mon:'monedas',conjuros:'conjuros',niveles:'progreso',car:'progreso',dotes:'progreso',xp:'progreso',concedidas:'progreso',
  habil:'progreso',salvac:'progreso',ataques:'datos',rasgos:'datos',otras:'datos',magia:'conjuros',defensas:'pg',pers:'texto',lin:'identidad',pgn:'progreso',esinc:'texto',dacj:'texto'};
const POLITICAS=['libre','propuesta','bloqueado'];
const POLITICAS_DEFECTO={pg:'libre',gasto:'libre',texto:'libre',identidad:'libre',inventario:'propuesta',monedas:'propuesta',conjuros:'propuesta',datos:'propuesta',progreso:'bloqueado'};
const MAX_PEND=30;
function normPoliticas(o){const r={};for(const g of Object.keys(POLITICAS_DEFECTO))r[g]=o&&POLITICAS.includes(o[g])?o[g]:POLITICAS_DEFECTO[g];return r;}
const jx=v=>JSON.stringify(v===undefined?null:v);
function normPendientes(l){
  const r=[];
  for(const p of Array.isArray(l)?l.slice(0,MAX_PEND):[]){
    if(!p||typeof p!=='object'||!Array.isArray(p.partes))continue;
    const partes=[];
    for(const x of p.partes.slice(0,20)){if(x&&Object.hasOwn(GRUPO_DE,x.c)&&jx(x.antes).length<20000&&jx(x.despues).length<20000)partes.push({c:x.c,antes:JSON.parse(jx(x.antes)),despues:JSON.parse(jx(x.despues))});}
    for(const q of partes)if(q.c==='mnt'){q.antes=normMonturas(q.antes);q.despues=normMonturas(q.despues);}   // una propuesta de antes de que las monturas tuvieran CA, PG…: si no, parecería que el máster las ha tocado
    if(partes.length)r.push({id:txt(p.id,20)||'p'+r.length,t:int(p.t,0,9e15),por:txt(p.por,40),desc:txt(p.desc,120),partes});
  }
  return r;
}
/* Lo que ve el jugador: la ficha aprobada con sus propuestas ya puestas. */
function vista(f){
  if(!f.pendientes||!f.pendientes.length)return f;
  const g=JSON.parse(JSON.stringify(f));
  for(const p of f.pendientes)for(const x of p.partes)g[x.c]=JSON.parse(jx(x.despues));
  g.pendientes=[];const v=norm(g);v.pendientes=f.pendientes;return v;
}
/* Pasa por los permisos un cambio hecho por el jugador. real = ficha aprobada; nueva = lo que dejó la operación sobre su vista.
   ctx.rol 'dm' o ficha libre: se aplica tal cual. via 'subida': la subida de nivel nunca se bloquea del todo, se propone.
   Devuelve {ok,f,propuestos:[campos],aplicados:[campos]} o {ok:false,error:'bloqueado',campo}. */
function cambiar(real,nueva,ctx,pol,via){
  if(real.origen!=='campana'||(ctx&&ctx.rol==='dm'))return {ok:true,f:nueva,propuestos:[],aplicados:[]};
  const v=vista(real),n=nueva,P=normPoliticas(pol);
  const dif=k=>jx(v[k])!==jx(n[k]);
  const otros=Object.keys(n).filter(k=>!Object.hasOwn(GRUPO_DE,k)&&!['registro','pendientes'].includes(k)&&dif(k));
  if(otros.length)return {ok:false,error:'bloqueado',campo:otros[0]};
  const cambiados=Object.keys(GRUPO_DE).filter(dif),mntPG=dif('mnt')&&soloPGMonturas(v.mnt,n.mnt);
  if(!cambiados.length)return {ok:true,f:real,propuestos:[],aplicados:[]};
  const dest={};
  for(const k of cambiados){
    let p=P[k==='mnt'&&mntPG?'pg':GRUPO_DE[k]];   // herir o curar a una montura es como hacerlo con el personaje, no un cambio de inventario
    if(via==='subida'&&k!=='dec')p=P.progreso==='libre'?'libre':'propuesta';   // subir de nivel: nunca se bloquea del todo, se propone
    if(p==='bloqueado')return {ok:false,error:'bloqueado',campo:k};
    dest[k]=p;
  }
  let g=copia(real);const aplicados=[],partes=[];
  const previos=new Map(g.pendientes.flatMap(p=>p.partes.map(x=>[x.c,x.antes])));   // si ya había una propuesta sobre ese campo, el «antes» sigue siendo el valor aprobado
  for(const k of cambiados){
    if(k==='mnt'&&mntPG&&dest[k]==='libre'){for(const m of n.mnt)if(v.mnt.find(y=>y.id===m.id).pg!==m.pg)g=fijarPGMontura(g,m.id,m.pg).f;aplicados.push(k);}   // solo los PG: lo demás de las monturas puede seguir pendiente de aprobar
    else if(dest[k]==='libre'){g[k]=JSON.parse(jx(n[k]));aplicados.push(k);}
    else partes.push({c:k,antes:JSON.parse(jx(previos.has(k)?previos.get(k):real[k])),despues:JSON.parse(jx(n[k]))});
  }
  const pend=g.pendientes.map(p=>({...p,partes:p.partes.filter(x=>!partes.some(y=>y.c===x.c))})).filter(p=>p.partes.length);
  if(partes.length){if(pend.length>=MAX_PEND)return no('demasiados');
    pend.push({id:'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),t:(ctx&&ctx.ahora)||Date.now(),por:txt(ctx&&ctx.quien,40),desc:partes.map(x=>x.c).join(', '),partes});}
  g.pendientes=pend;
  const r=norm(g);r.pendientes=normPendientes(pend);
  if(aplicados.length)anota(r,ctx,'edicion',aplicados.join(', '));
  if(partes.length)anota(r,ctx,'propuesta',partes.map(x=>x.c).join(', '));
  return {ok:true,f:r,propuestos:partes.map(x=>x.c),aplicados};
}
/* Al descartar una propuesta de rasgos (rechazada o retirada) el recurso que se creó o quitó al momento no puede quedar suelto:
   se borran los recursos que solo existían por los rasgos descartados y los rasgos que vuelven pierden el enlace a un recurso que ya no está. */
function sinHuerfanos(g,p){
  const parte=p.partes.find(x=>x.c==='rasgos');if(!parte)return g;
  const vivos=new Set(g.rasgos.map(x=>x.r).filter(Boolean));
  for(const x of parte.despues||[])if(x.r&&!vivos.has(x.r)&&!g.rasgos.some(y=>y.r===x.r))g.recursos=g.recursos.filter(q=>q.id!==x.r);
  const ids=new Set(g.recursos.map(q=>q.id));
  g.rasgos=g.rasgos.map(x=>x.r&&!ids.has(x.r)?{...x,r:''}:x);
  return g;
}
/* Campos de una propuesta cuyo valor aprobado ya no es el que había cuando se propuso (el máster lo tocó después): aceptarla pisaría ese cambio. */
const conflictos=(f,p)=>p.partes.filter(x=>jx(f[x.c])!==jx(x.antes)).map(x=>x.c);
/* El máster acepta o rechaza una propuesta. */
function resolver(f,id,aceptar,ctx){
  if(!ctx||ctx.rol!=='dm')return no('solo_dm');
  const p=f.pendientes.find(x=>x.id===id);if(!p)return no('no_existe');
  const g=copia(f);g.pendientes=f.pendientes.filter(x=>x.id!==id);
  if(aceptar)for(const x of p.partes)g[x.c]=JSON.parse(jx(x.despues));
  else sinHuerfanos(g,p);
  const r=norm(g);r.pendientes=g.pendientes;
  return ok(anota(r,ctx,aceptar?'aprobado':'rechazado',p.desc));
}
function resolverTodos(f,aceptar,ctx){let g=f;for(const p of f.pendientes.slice()){const r=resolver(g,p.id,aceptar,ctx);if(!r.ok)return r;g=r.f;}return ok(g);}
/* El jugador retira una propuesta suya. */
function retirar(f,id,ctx){const p=f.pendientes.find(x=>x.id===id);if(!p)return no('no_existe');const g=copia(f);g.pendientes=f.pendientes.filter(x=>x.id!==id);sinHuerfanos(g,p);const r=norm(g);r.pendientes=g.pendientes;return ok(anota(r,ctx,'retirada',p.desc));}
/* Inventario y monedas */
const MON=['pc','pp','pe','po','ppt'];
/* peso por unidad en kg (0..9999, 3 decimales) y ubicación del objeto: 'equipado' | 'mochila' (si falta ub, se deriva de eq) */
function pesoKg(v){v=Number(v);return Number.isFinite(v)?Math.round(Math.min(9999,Math.max(0,v))*1000)/1000:0;}
function ubInv(i){return i.ub==='equipado'||i.ub==='mochila'?i.ub:i.eq?'equipado':'mochila';}
function invAnadir(f,x){const g=copia(f),n=txt(x&&x.n,80);if(!n)return no('vacio');if(g.inventario.length>=200)return no('demasiados');
  const lib=!!x.lib,e=lib?null:g.inventario.find(i=>!i.lib&&!i.imb&&!i.pac&&!i.tmp&&i.n.toLowerCase()===n.toLowerCase());const q=lib?1:int(x.q,1,99999,1);   // un libro (lib) es un ejemplar propio, con su texto: nunca se suma a otro del mismo nombre
  if(e){e.q=Math.min(99999,e.q+q);if(!e.peso&&x.peso!=null)e.peso=pesoKg(x.peso);}else g.inventario.push({id:'i'+Math.random().toString(36).slice(2,8),n,q,nota:txt(x.nota,200),peso:pesoKg(x.peso),ub:ubInv(x),eq:ubInv(x)==='equipado',sint:!!x.sint,uso:int(x.uso,0,999,0),ug:0,rec:['alba','corto','largo'].includes(x.rec)?x.rec:'',mun:!!x.mun,...(lib?{lib:true}:{})});
  const pag=lib&&Array.isArray(x.pag)?x.pag:[];   // un libro que llega ya escrito (Mi contenido): cada ejemplar lleva su copia del texto
  if(pag.length){if(Object.keys(g.libros).length>=MAX_LIBROS)return no('demasiados');
    g.libros[g.inventario[g.inventario.length-1].id]=pag.slice(0,MAX_ENT_LIBRO).map((e,i)=>({id:'e'+i,t:txt(e&&e.t,80),x:sinCtl(e&&e.x,MAX_X_LIBRO)}));
    if(textoLibros(g.libros)>MAX_TEXTO_LIBROS)return no('libros_llenos');}
  return ok(g);}
/* usos (cargas) y munición: «delta» gasta (+) o recupera (−) usos; en munición gasta cantidad sin quitar el objeto */
function invUsar(f,id,delta){const g=copia(f),e=g.inventario.find(i=>i.id===id);if(!e)return no('no_existe');delta=int(delta,-999,999,0);
  if(e.mun){e.q=Math.max(0,Math.min(99999,e.q-delta));return ok(g);}
  if(!e.uso)return no('sin_usos');if(delta>0&&e.ug>=e.uso)return no('agotado');e.ug=Math.max(0,Math.min(e.uso,e.ug+delta));return ok(g);}
function invRecargar(f,id){const g=copia(f),e=g.inventario.find(i=>i.id===id);if(!e)return no('no_existe');e.ug=0;return ok(g);}
/* equipado / sintonizado: lo equipado y sintonizado se marca en la lista; caben 3 objetos sintonizados, y más en el Artífice (4 a nivel 10, 5 a nivel 14 y 6 a nivel 18) */
const sintMax=f=>{const n=nivelClase(f,'artifice');return n>=18?6:n>=14?5:n>=10||nivelClase(f,'picaro')>=13&&fold(f.subclase||'')==='ladron'?4:3;};   // el Ladrón, 4 desde el 13 (Usar objeto mágico)
function invMarcar(f,id,campo,val){const g=copia(f),e=g.inventario.find(i=>i.id===id);if(!e||!['eq','sin'].includes(campo)||e.dia)return no('no_existe');
  if(campo==='sin'&&val&&!e.sin&&g.inventario.filter(i=>i.sin).length>=sintMax(g))return no('demasiados');e[campo]=!!val;if(campo==='eq')e.ub=val?'equipado':'mochila';return ok(g);}
/* ubicación: 'equipado' o 'mochila' (mantiene eq al día) */
function invUbicar(f,id,ub){const g=copia(f),e=g.inventario.find(i=>i.id===id);if(!e||!['equipado','mochila'].includes(ub))return no('no_existe');e.ub=ub;e.eq=ub==='equipado';return ok(g);}
/* peso por unidad (kg) de un objeto del inventario */
function invPeso(f,id,kg){const g=copia(f),e=g.inventario.find(i=>i.id===id);if(!e)return no('no_existe');if(e.dia)return no('simbolico');e.peso=pesoKg(kg);return ok(g);}
/* Carga: capacidad = Fuerza × 7,5 kg (Fuerza × 15 lb); empujar, arrastrar o levantar, el doble. Las monedas pesan 50 = 0,5 kg (opts.monedas=false para no contarlas).
   nivel: 'normal' (hasta la capacidad), 'cargado' (hasta el doble) o 'maximo' (más del doble). Los objetos sin peso cuentan 0. */
function carga(f,opts){const cm=!opts||opts.monedas!==false,pf=opts&&opts.peso,cf=opts&&opts.cont;let eq=0,mo=0;
  const por=new Map(f.inventario.map(i=>[i.id,i]));   // opts.cont(i) → {cap,red} si el objeto es un contenedor: lo de dentro pesa un (100−red)% y va donde vaya el contenedor
  for(const i of f.inventario){let w=pesoKg(pf?pf(i):i.peso)*int(i.q,0,99999,1),ub=ubInv(i);
    const c=i.en&&por.get(i.en);if(c){ub=ubInv(c);const d=cf?cf(c):null;w*=1-Math.min(100,Math.max(0,Number(d&&d.red)||0))/100;}
    if(ub==='equipado')eq+=w;else mo+=w;}
  const mon=cm?MON.reduce((a,k)=>a+int(f.mon&&f.mon[k],0,9999999,0),0)/100:0,r3=v=>Math.round(v*1000)/1000;
  const cap=r3(int(f.car&&f.car.fue,0,30,10)*7.5),tot=eq+mo+mon;
  return {total:r3(tot),equipado:r3(eq),mochila:r3(mo),monedas:r3(mon),capacidad:cap,pct:cap?Math.round(tot/cap*100):(tot?999:0),nivel:tot<=cap?'normal':tot<=cap*2?'cargado':'maximo'};}
function sintonia(f){const objetos=f.inventario.filter(i=>i.sin);return {usadas:objetos.length,max:sintMax(f),objetos,pendientes:f.inventario.filter(i=>i.sint&&!i.sin)};}
/* valor de las monedas en piezas de oro (ppt=10, po=1, pe=0,5, pp=0,1, pc=0,01) */
function oroTotal(f){const m=f.mon||{},v=(m.ppt||0)*10+(m.po||0)+(m.pe||0)*0.5+(m.pp||0)*0.1+(m.pc||0)*0.01;return Math.round(v*100)/100;}
function invQuitar(f,id){const g=copia(f),e=g.inventario.find(i=>i.id===id);if(!e)return no('no_existe');if(e.dia)return no('simbolico');
  for(const i of g.inventario)if(i.en===id)i.en='';   // lo que llevaba dentro pasa a la mochila
  g.inventario=g.inventario.filter(i=>i.id!==id);delete g.libros[id];return ok(g);}
/* ---- Monturas: cada una con nombre, descripción, imagen y un inventario propio con un tope de peso ---- */
const monPeso=m=>Math.round(m.inv.reduce((a,i)=>a+i.peso*i.q,0)*1000)/1000;
function monturaCarga(m){const t=monPeso(m),r3=v=>Math.round(v*1000)/1000;return {total:t,capacidad:m.cap,libre:Math.max(0,r3(m.cap-t)),pct:m.cap?Math.round(t/m.cap*100):(t?999:0),lleno:t>m.cap};}
/* Mete q unidades de «it» en una lista de objetos (inventario o montura): se suman a otra igual si no tienen usos ni cantidad guardada; si no, entran como objeto nuevo. */
function monMeter(lista,max,it,q){
  const e=!it.uso&&it.cq==null&&lista.find(i=>!i.uso&&i.cq==null&&!i.en&&!i.dia&&!i.lib&&i.n.toLowerCase()===it.n.toLowerCase());
  if(e){e.q=Math.min(99999,e.q+q);if(!e.peso)e.peso=it.peso;return true;}
  if(lista.length>=max)return false;
  lista.push({id:'i'+Math.random().toString(36).slice(2,8),n:it.n,q,nota:it.nota,peso:it.peso,ub:'mochila',sint:!!it.sint,uso:it.uso,ug:it.ug,rec:it.rec,mun:!!it.mun,cq:it.cq==null?null:it.cq});return true;}
/* x = {tipo (nombre de una del manual, o '' para una propia), nombre, cap (solo propias, kg), desc} */
function monturaAnadir(f,x){const g=copia(f);if(g.mnt.length>=MAX_MONTURAS)return no('demasiados');
  const p=MONTURAS.find(q=>q[0]===(x&&x.tipo)),nombre=txt(x&&x.nombre,60);if(!p&&!nombre)return no('sin_nombre');
  g.mnt.push({id:'m'+Math.random().toString(36).slice(2,8),tipo:p?p[0]:'',nombre:nombre||p[0],cap:p?p[1]:pesoKg(x&&x.cap),desc:sinCtl(x&&x.desc,1000),inv:[]});return ok(norm(g));}
/* campo: nombre | desc | tipo (una del manual o '' = propia) | cap (solo las propias) | ca | pg | pgMax | vel | tam | plazas | vis.osc, vis.ciega… ('' vuelve a lo de su tipo). Al cambiar a un tipo
   del manual toma su perfil. */
function monturaEditar(f,id,campo,v){const g=copia(f),m=g.mnt.find(x=>x.id===id);if(!m)return no('no_existe');
  if(campo==='nombre'){v=txt(v,60);if(!v)return no('sin_nombre');m.nombre=v;}
  else if(campo==='desc')m.desc=sinCtl(v,1000);
  else if(campo==='cap'){if(m.tipo)return no('invalido');m.cap=pesoKg(v);}
  else if(campo==='tipo'){const p=MONTURAS.find(q=>q[0]===v);m.tipo=p?p[0]:'';if(p){m.cap=p[1];for(const k of ['ca','pg','pgMax','vel','tam','plazas','vis'])delete m[k];}}
  else if(['ca','pg','pgMax','tam','plazas'].includes(campo)){if(String(v).trim()===''||!Number.isFinite(Number(v)))return no('invalido');if(campo==='pg')return fijarPGMontura(f,id,v);
    const lleno=m.pg>=m.pgMax;m[campo]=v;if(campo==='pgMax'&&lleno)delete m.pg;}   // ilesa, sigue ilesa con los PG nuevos
  else if(campo==='vel'){v=txt(v,30);if(!v)return no('invalido');m.vel=/^\d+(?:[.,]\d+)?$/.test(v)?v+' m':v;}
  else if(campo.startsWith('vis.')){if(!visPon(m,campo.slice(4),v))return no('invalido');}
  else return no('invalido');
  return ok(norm(g));}
/* ¿Lo único distinto entre dos listas de monturas son los PG? */
const soloPGMonturas=(a,b)=>{const q=l=>jx((l||[]).map(m=>({...m,pg:0})));return q(a)===q(b);};
/* Pone los PG actuales de una montura (el combate y la hoja). También en las propuestas pendientes que la incluyan: aceptarlas después no puede curarla ni herirla. */
function fijarPGMontura(f,mid,pg){const g=copia(f);let hay=false;
  const pon=l=>{for(const m of Array.isArray(l)?l:[])if(m.id===mid){hay=true;m.pg=int(pg,0,m.pgMax,m.pg);}};
  pon(g.mnt);for(const p of g.pendientes)for(const q of p.partes)if(q.c==='mnt'){pon(q.antes);pon(q.despues);}
  return hay?ok(g):no('no_existe');}
/* Quitar una montura devuelve al inventario del personaje todo lo que llevaba. */
function monturaQuitar(f,id){const g=copia(f),m=g.mnt.find(x=>x.id===id);if(!m)return no('no_existe');
  for(const i of m.inv)if(!monMeter(g.inventario,200,i,i.q))return no('demasiados');
  g.mnt=g.mnt.filter(x=>x!==m);delete g.mntImg[id];return ok(norm(g));}
function monturaImg(f,id,url){const g=copia(f);if(!g.mnt.some(x=>x.id===id))return no('no_existe');
  if(url)g.mntImg[id]=url;else delete g.mntImg[id];
  const n=norm(g);if(url&&n.mntImg[id]!==url)return no('demasiado_grande');return ok(n);}
/* Pasa q unidades de un objeto entre el inventario del personaje y el de la montura. dir 'a' = a la montura (no puede pasarse de su capacidad), 'de' = de vuelta al personaje.
   opts.peso(i) = kg de una unidad (el del compendio, que manda sobre el copiado en la ficha). El diario y los contenedores con cosas dentro no se pasan. */
function monturaPasar(f,id,itemId,q,dir,opts){const g=copia(f),m=g.mnt.find(x=>x.id===id);if(!m)return no('no_existe');
  if(dir==='a'){const e=g.inventario.find(i=>i.id===itemId);if(!e)return no('no_existe');if(e.dia)return no('simbolico');
    if(e.imb||e.pac||e.tmp)return no('obra');if(e.lib||g.libros[itemId])return no('libro');   // su texto va con el objeto en la ficha, no en el inventario de la montura
    if(g.inventario.some(i=>i.en===itemId))return no('contiene');
    q=int(q,1,e.q,e.q);const peso=pesoKg(opts&&opts.peso?opts.peso(e):e.peso);
    if(monPeso(m)+peso*q>m.cap+1e-9)return no('montura_llena');
    if(!monMeter(m.inv,100,{...e,peso},q))return no('demasiados');
    if(q>=e.q)g.inventario=g.inventario.filter(i=>i!==e);else e.q-=q;}
  else{const e=m.inv.find(i=>i.id===itemId);if(!e)return no('no_existe');q=int(q,1,e.q,e.q);
    if(!monMeter(g.inventario,200,e,q))return no('demasiados');
    if(q>=e.q)m.inv=m.inv.filter(i=>i!==e);else e.q-=q;}
  return ok(norm(g));}
/* El diario del personaje: asegura que el objeto simbólico existe (y lleva el nombre actual). */
function sincDiario(f){const e=f.inventario.find(i=>i.dia);if(e&&e.n==='Diario de '+f.nombre&&e.id==='dia')return f;
  const g=copia(f);if(!e)g.inventario.push({id:'dia',n:'Diario de '+f.nombre,q:1,dia:true});return norm(g);}
/* Libros: objetos del inventario que se escriben y se consultan (categoría «Libro» del compendio). Cada uno guarda sus entradas {id,t,x} en f.libros[id del objeto].
   Escribir (añadir o corregir una entrada) pide una pluma en el inventario; consultar y borrar una entrada, no. x = {t (título, obligatorio), x (texto)};
   con x.id se corrige esa entrada, sin él se añade una al final. Devuelve {ok,f,id} o {ok:false,error}: no_existe, sin_pluma, sin_titulo, demasiados, libros_llenos. */
const tienePluma=f=>f.inventario.some(i=>!i.dia&&i.q>0&&/^pluma\b/.test(fold(i.n)));
const textoLibros=l=>Object.values(l).reduce((s,L)=>s+L.reduce((a,e)=>a+e.t.length+e.x.length,0),0);
function libroEscribir(f,libro,x){const g=copia(f),it=g.inventario.find(i=>i.id===libro&&!i.dia);if(!it)return no('no_existe');
  if(!tienePluma(g))return no('sin_pluma');
  const t=txt(x&&x.t,80),c=sinCtl(x&&x.x,MAX_X_LIBRO);if(!t)return no('sin_titulo');
  if(!g.libros[libro]&&Object.keys(g.libros).length>=MAX_LIBROS)return no('demasiados');
  const L=g.libros[libro]||(g.libros[libro]=[]);let id=x&&x.id;
  if(id){const e=L.find(y=>y.id===id);if(!e)return no('no_existe');e.t=t;e.x=c;}
  else{if(L.length>=MAX_ENT_LIBRO)return no('demasiados');id='e'+Math.random().toString(36).slice(2,8);L.push({id,t,x:c});}
  if(textoLibros(g.libros)>MAX_TEXTO_LIBROS)return no('libros_llenos');
  return {...ok(norm(g)),id};}
function libroBorrar(f,libro,id){const g=copia(f),L=g.libros[libro];if(!L||!L.some(e=>e.id===id))return no('no_existe');
  g.libros[libro]=L.filter(e=>e.id!==id);if(!g.libros[libro].length)delete g.libros[libro];return ok(norm(g));}
/* Guardar un objeto dentro de un contenedor (cont='' lo saca). opts.peso(i) = kg de una unidad; opts.cap = kg que aguanta el contenedor (el peso real de lo de dentro, sin reducir). */
function invGuardar(f,id,cont,opts){const g=copia(f),e=g.inventario.find(i=>i.id===id);if(!e||e.dia)return no('no_existe');
  if(!cont){e.en='';return ok(g);}
  const c=g.inventario.find(i=>i.id===cont);if(!c||c.id===id||c.en||g.inventario.some(i=>i.en===id))return no('no_existe');
  const pf=(opts&&opts.peso)||(i=>i.peso),cap=Number(opts&&opts.cap);
  if(Number.isFinite(cap)&&cap>0){const dentro=g.inventario.filter(i=>i.en===cont&&i.id!==id).reduce((s,i)=>s+pesoKg(pf(i))*int(i.q,0,99999,1),0)+pesoKg(pf(e))*int(e.q,0,99999,1);
    if(dentro>cap+1e-9)return no('sin_capacidad');}
  e.en=cont;return ok(g);}
function invContenido(f,id,q,cap){const g=copia(f),e=g.inventario.find(i=>i.id===id);if(!e)return no('no_existe');e.cq=int(q,0,int(cap,0,99999,99999),0);return ok(g);}
/* Maestría con armas: cuántos tipos de arma puede dominar según clase y nivel (columna «Maestría con armas» de la tabla de clase; 2 si el rasgo existe sin columna) */
function maestriaCupo(f,datos){let mx=0;const cl=clases(f);
  for(const c of Object.keys(cl)){const p=datos&&datos[c]&&datos[c].prog;if(!p)continue;let v=0;
    if((p.cols||[]).some(k=>k.id==='maestrias')){for(const r of p.filas)if(r.nv<=cl[c]&&r.v&&r.v.maestrias!=null)v=r.v.maestrias;}
    else if(p.filas&&p.filas[0]&&(p.filas[0].rasgos||[]).some(x=>fold(x)==='maestria con armas'))v=2;
    if(v>mx)mx=v;}
  return mx+(f.dotes||[]).filter(d=>fold(d)==='maestro de armas').length;}   // la dote Maestro de armas da una maestría más (repetirla da otra)
/* Una maestría elegida NUNCA se quita: solo se cambia por otra, y solo tras un descanso largo (que da UN cambio: g.maesCambio) con maestriaCambiar.
   Llenar un hueco libre (el primero o el de una subida de nivel) no cuesta nada. */
function maestriaSet(f,n,on,cupo){const g=copia(f),k=fold(n),ant=g.maestrias||[],l=ant.filter(x=>fold(x)!==k);
  if(!on)return l.length<ant.length?no('mae_bloqueada'):ok(g);
  if(l.length===ant.length){if(l.length>=cupo)return no('sin_cupo');l.push(String(n).slice(0,80));}
  g.maestrias=l;return ok(g);}
/* Cambia una maestría elegida por otra (gasta el cambio del descanso largo). */
function maestriaCambiar(f,sale,entra){const g=copia(f),l=g.maestrias||[],i=l.findIndex(x=>fold(x)===fold(sale));
  if(i<0)return no('no_existe');if(!g.maesCambio)return no('mae_bloqueada');
  if(!String(entra||'').trim()||l.some(x=>fold(x)===fold(entra)))return no('ya_esta');
  l[i]=String(entra).slice(0,80);g.maestrias=l;g.maesCambio=0;return ok(g);}
/* ---- Decisiones pendientes (asistente de descanso / subida de nivel) ----
   Cada decisión: id, mom = cuándo se ofrece sola ('largo' | 'corto' | 'nivel'), pend(f,datos) → null o {n,txt} si hay algo que decidir, y cierra(g) = «mantener como está» (renuncia al cambio).
   Para añadir una decisión nueva (truco del Alto elfo, conjuros preparados…) basta una entrada aquí y su pantalla en PJ_DEC (la interfaz). */
const DECISIONES=[
  {id:'maestria',mom:['largo','nivel'],
   pend(f,datos){const cupo=maestriaCupo(f,datos);if(!cupo)return null;const n=(f.maestrias||[]).length;
     if(n<cupo)return {n:'Maestría con armas',txt:'Tienes '+(cupo-n)+(cupo-n===1?' tipo de arma':' tipos de arma')+' por elegir.'};
     return f.maesCambio?{n:'Maestría con armas',txt:'Puedes cambiar una por otra (no se pueden quitar). Luego quedan fijadas hasta el próximo descanso largo.'}:null;},
   cierra(g){g.maesCambio=0;}},
  {id:'formas',mom:['largo','nivel'],   // formas de Forma salvaje que faltan por elegir (fichas anteriores al asistente o que lo dejaron para después)
   pend(f,datos){const c=formasCupo(f,datos);if(!c.n)return null;const q=c.n-f.formas.length;return q>0?{n:'Formas de Forma salvaje',txt:'Te faltan '+q+(q===1?' forma':' formas')+' por elegir: bestias de VD '+vdTxt(c.vd)+' o menos'+(c.vuelo?'':', sin vuelo')+'.'}:null;},
   cierra(g){}},
  {id:'cj-faltan',mom:['largo','nivel'],   // huecos de conjuros y trucos sin usar: el elegido que pasó a ser siempre preparado, el cambio de terreno o una ficha anterior
   pend(f,datos){if(f.dec['cj-omitidos'])return null;const q=conjurosFaltan(f,datos);if(!q)return null;
     const p=[q.tr?q.tr+(q.tr===1?' truco':' trucos'):'',q.pr?q.pr+(q.pr===1?' conjuro preparado':' conjuros preparados'):''].filter(Boolean).join(' y ');return {n:'Conjuros por elegir',txt:'Te '+(q.tr+q.pr===1?'falta ':'faltan ')+p+' por elegir. Los que te dan la clase, la subclase o la especie no cuentan.'};},
   cierra(g){g.dec['cj-omitidos']=1;}},
  {id:'trasfondo-hab',mom:['nivel'],   // las habilidades de Soldado, Animador y Erudito se perdían al crear el personaje
   pend(f){if(f.dec['tf-omitidos'])return null;const l=trasfondoFalta(f);return l.length?{n:'Habilidades del trasfondo',txt:'Tu trasfondo ('+f.trasfondo+') te da competencia en '+l.map(h=>HAB_NOM[h]).join(' y ')+' y no la tienes anotada.'}:null;},
   cierra(g){g.dec['tf-omitidos']=1;}},
  {id:'n1-faltan',mom:['nivel'],   // elecciones de clase que el creador no pedía (estilo de combate, pericia, invocación, orden divina…)
   pend(f,datos){if(f.dec['n1-omitidos'])return null;const l=claseFalta(f,datos);return l.length?{n:'Elecciones de clase pendientes',txt:'Tu clase te deja elegir y aún no está en la hoja: '+l.map(p=>p.tit+(p.n>1?' ('+p.n+')':'')).join(', ')+'.'}:null;},
   cierra(g){g.dec['n1-omitidos']=1;}}];
const TRASFONDO_HAB={soldado:['atletismo','intimidacion'],animador:['acrobacias','interpretacion'],erudito:['arcanos','historia']};
const trasfondoFalta=f=>(TRASFONDO_HAB[fold(f.trasfondo||'')]||[]).filter(h=>!f.habil[h]);
function trasfondoHab(f){const g=copia(f);for(const h of trasfondoFalta(f))g.habil[h]=1;return ok(g);}
/* Lo que las clases han pedido elegir hasta su nivel y no está en la hoja: [{id,t,n,cls,tit…}], con el mismo formato que las peticiones de nivel. Con varias clases se juntan las de todas. */
function claseFalta(f,datos){
  const out=[],L=new Map(),cl=Object.entries(clases(f)).filter(([c])=>datos&&datos[c]);let per=0,est=0,cls='';
  for(const [c,lv] of cl){const d=datos[c],O=ORDENES[c];cls=cls||d.n;
    if(O&&!f.rasgos.some(r=>fold(r.n).startsWith(fold(O.n)+': ')))out.push({id:out.some(p=>p.id==='orden')?'orden:'+c:'orden',t:'opcion',oid:'orden',n:1,et:O.n,tit:O.n,ops:O.ops});
    for(let i=1;i<=lv;i++)for(const e of eventosNivel(d,f.subclase,i,f.eleg)){
      for(const x of e.da||[])if(x.repeSalv&&salvaFalta(f))out.push(pideSalva(f,x));
      for(const p of e.pide||[]){
        if(p.opc)continue;if(p.t==='pericia'&&!p.de)per+=p.n;if(p.t==='estilo')est+=p.n;
        if(p.t==='lista'){const q=L.get(p.et);L.set(p.et,{...p,n:p.n+(q?q.n:0),cls:p.cls||d.n,nvc:lv});}}}}
  if(!cl.length)return out;
  for(const o of opcionalesDe(f)){const p=o.x.pide;if(!p||f.eleg['op_'+p.id])continue;out.push({...p,cls:datos[o.c]&&datos[o.c].n||o.c,nvc:o.lv,guarda:'op_'+p.id});}   // la maniobra de Técnica superior va aparte de las de la subclase
  const hay=HABIL.filter(([h])=>f.habil[h]===2).length,sin=HABIL.filter(([h])=>f.habil[h]===1).length;
  if(per>hay&&sin)out.push({id:'pericia',t:'pericia',n:Math.min(per-hay,sin),cls,tit:'Pericia'});
  const ne=f.dotes.filter(x=>ESTILOS.includes(fold(x).replace(/ \(20\d\d\)$/,''))).length;if(est>ne)out.push({id:'estilo',t:'estilo',n:est-ne,cls,tit:'Estilo de combate'});
  {const E=estiloTrucos(f);if(E.length){const n=Math.min(2,trucosFalta(f,datos)-trucosCupo(f,datos));if(n>0)out.push({id:'estilo.tr',t:'truco',n,cls:E[0].cls,tit:E[0].n+': trucos'});}}
  for(const [et,p] of L){const op=opcionalesDe(f).some(o=>o.x.pide&&o.x.pide.et===et&&f.eleg['op_'+o.x.pide.id])?1:0,n=p.n+op-f.rasgos.filter(r=>fold(r.n).startsWith(fold(et)+': ')).length;if(n>0)out.push({...p,id:'lista:'+slugE(et),n,tit:p.tit||et});}
  for(const [k,x] of Object.entries(OPC_EF)){if(!x.pide||!f.rasgos.some(r=>{const n=fold(r.n);return n.startsWith('invocacion: ')&&opcClave(n.slice(12))===k;}))continue;   // lo que pide una invocación que ya tiene (también si ha llegado sustituyendo a otra)
    for(const p of x.pide){const n=p.n>1?Array.from({length:p.n},(_,i)=>f.eleg[p.guarda+(i+1)]).filter(y=>!y||!f.conjuros.some(z=>fold(z)===fold(y))).length:f.eleg[p.guarda]?0:1;if(n===p.n)out.push({...p});}}
  if(f.rasgos.some(r=>fold(r.n)==='invocacion: lecciones de los primeros'))out.push({...LECCION});   // elegida antes de que se pudiera decir qué dote da
  for(const k of DOTE_PEND)if(f.eleg[k]){const g=doteGrupo(f,k);if(g)out.push(g);}
  return out;
}
/* Mente de hierro: quien ya era competente en esa salvación gana otra. Se sabe por la cuenta: las de la primera clase no están en f.salvac y cada Resiliente suma una. */
const pideSalva=(f,x)=>({id:'salva',t:'salva',n:1,ops:x.repeSalv.filter(a=>!salvas(f).includes(a)),tit:'Mente de hierro: ya eras competente en esa salvación, elige otra'});
const salvaFalta=f=>{const b=f.niveles[0]?CLASES[f.niveles[0].c].sv:[];return f.salvac.filter(a=>!b.includes(a)).length<1+f.dotes.filter(d=>fold(d)==='resiliente').length;};
/* Lo que pide una dote que llegó fuera de una subida, todo junto: {id,t:'grupo',tit,pide,da,dotes}. Iniciado en la magia pide primero la lista (f.eleg[k+'l']) y luego sus conjuros. */
function doteGrupo(f,k){
  const n=f.eleg[k],l=f.eleg[k+'l'],q=doteDa(f,{n},nivel(f),l?{'dote.lista':[l]}:{}),pide=(DOTE_EF[doteClave(n)]||{}).lista?q.pide.filter(p=>l?p.id!=='dote.lista':p.id==='dote.lista'):q.pide.filter(p=>p.n);
  return pide.length?{id:k,t:'grupo',n:pide.reduce((s,p)=>s+p.n,0),tit:'Dote '+n,pide,da:q.da,dotes:[{n,pre:'dote.'}],l}:null;
}
function doteElegir(f,k,sel,datos){   // sel = {pick,lv}, como en elegir
  const q=DOTE_PEND.includes(k)&&f.eleg[k]&&doteGrupo(f,k);if(!q)return no('no_existe');
  if(nivelFalta(q,sel).length)return no('faltan_elecciones');
  if(q.pide.some(p=>p.id==='dote.lista')){const g=copia(f);g.eleg[k+'l']=sel.pick['dote.lista'][0];return ok(g);}
  const r=elegir(f,q,{...sel,pick:{...sel.pick,...(q.l?{'dote.lista':[q.l]}:{})}},datos);if(!r.ok)return r;
  const g=copia(r.f);delete g.eleg[k];delete g.eleg[k+'l'];return ok(g);
}
const trucosMI=f=>new Set(f.rasgos.filter(r=>/^iniciado en la magia/.test(fold(r.n))).flatMap(r=>((/Trucos: ([^.]*)\./.exec(r.txt)||[])[1]||'').split(', ').map(fold)));   // los trucos del Iniciado en la magia no son de los de la clase
/* Lo que cada clase del personaje deja llevar: [{c, n, lv, tr trucos, pr preparados (null si no se sabe), max nivel de conjuro más alto con esa clase sola, cls listas de donde salen, libro}] */
function cupoClases(f,datos){
  const out=[];
  for(const [c,lv] of Object.entries(clases(f))){
    const d=datos&&datos[c],fila=d&&d.prog&&d.prog.filas&&d.prog.filas[lv-1];if(!fila||!fila.v)continue;
    const max=nivelConjMax({...f,niveles:f.niveles.filter(n=>n.c===c)}),o={c,n:d.n,lv,tr:typeof fila.v.trucos==='number'?fila.v.trucos:0,pr:typeof fila.v.preparados==='number'?fila.v.preparados:prepFormula(f,d,lv),max,cls:[d.n],libro:false};
    if(o.pr!=null&&!max)o.pr=0;
    if(o.tr&&(ORDENES[c]&&f.rasgos.some(r=>['orden primigenia: naturalista','orden divina: taumaturgo'].includes(fold(r.n))&&fold(r.n).startsWith(fold(ORDENES[c].n)))))o.tr++;
    for(let i=1;i<=lv;i++)for(const e of eventosNivel(d,f.subclase,i,f.eleg))for(const p of e.pide||[]){
      if(p.t==='libro')o.libro=true;else if(p.t==='truco'&&o.tr)o.tr+=p.n;else if(p.t==='conjuro'&&!p.siempre&&o.pr!=null&&!d.prog.prep)o.pr+=p.n;
      if((p.t==='truco'||p.t==='conjuro')&&p.cls&&p.cls!=='*'&&!p.siempre)for(const k of [].concat(p.cls))if(!o.cls.includes(k))o.cls.push(k);}
    if(o.tr||o.pr!=null)out.push(o);
  }
  return out;
}
/* Cuántos conjuros puede llevar preparados (los siempre preparados no cuentan) y cuántos lleva: {n, hay} o null si no se sabe (sin datos o sin conjuros). Con varias clases, la suma de todas. */
function preparadosCupo(f,datos){
  const L=cupoClases(f,datos).filter(o=>o.pr!=null);if(!L.length)return null;
  return {n:L.reduce((s,o)=>s+o.pr,0),hay:f.conjuros.filter(x=>f.magia.niv[x]&&f.magia.prep.includes(x)&&!f.magia.sp.includes(x)).length};
}
const trucosCupo=(f,datos)=>cupoClases(f,datos).reduce((s,o)=>s+o.tr,0),estiloTrucos=f=>Object.entries(ESTILO_TRUCOS).filter(([k,x])=>nivelClase(f,x.c)&&tieneDote(f,k)).map(([,x])=>x);
/* los trucos que faltan en total: los de las clases y los dos de Guerrero druídico o Guerrero bendito */
function trucosFalta(f,datos){const mi=trucosMI(f);return trucosCupo(f,datos)+2*estiloTrucos(f).length-f.conjuros.filter(n=>!f.magia.sp.includes(n)&&!mi.has(fold(n))&&!f.magia.niv[n]).length;}
/* Cuántos trucos y conjuros preparados puede elegir y aún no ha elegido: {tr,pr,de} o null si no falta ninguno. de = las clases de donde pueden salir (cupoClases).
   Con varias clases no se sabe de cuál es cada conjuro: se mira el total. Los que preparan de un libro (mago) o según un modificador eligen cuáles en la hoja. */
function conjurosFaltan(f,datos){
  const de=cupoClases(f,datos);if(!de.length)return null;
  const q=preparadosCupo(f,datos),tr=clamp(trucosFalta(f,datos),0,trucosCupo(f,datos)),pr=q&&(de.length>1||!de[0].libro)?Math.max(0,q.n-q.hay):0;
  return tr||pr?{tr,pr,de}:null;
}
/* Decisiones que salen del manual (comprobadas con el texto de los rasgos del Manual del Jugador 2024): qué rasgo de clase da una elección y cuándo.
   [id, cuándo ('largo'|'corto'|'nivel' o varios), clase, nivel mínimo de esa clase, título, texto, pestaña de la hoja donde se hace, subclase (trozo del nombre), dote (trozo del nombre)].
   Al terminar ese descanso (o al subir de nivel en esa clase) la decisión queda anotada en f.dec hasta que se resuelva o se renuncie a ella. La hoja no modela todavía estas elecciones: el asistente avisa y lleva a la pestaña. */
const DEC_REGLAS=[
  ['cj-prep-clerigo','largo','clerigo',1,'Conjuros preparados','Tras el descanso largo puedes cambiar los conjuros que tienes preparados por otros de la lista de clérigo.','conjuros'],
  ['cj-prep-druida','largo','druida',1,'Conjuros preparados','Tras el descanso largo puedes cambiar los conjuros que tienes preparados por otros de la lista de druida.','conjuros'],
  ['cj-prep-mago','largo','mago',1,'Conjuros preparados','Tras el descanso largo puedes cambiar los conjuros que tienes preparados escogiéndolos de tu libro de conjuros.','conjuros'],
  ['cj-prep-paladin','largo','paladin',1,'Conjuros preparados','Tras el descanso largo puedes sustituir un conjuro de tu lista por otro de paladín para el que tengas espacios. (Comprueba el límite exacto en el manual.)','conjuros'],
  ['cj-prep-explorador','largo','explorador',1,'Conjuros preparados','Tras el descanso largo puedes sustituir un conjuro de tu lista por otro de explorador para el que tengas espacios.','conjuros'],
  ['cj-prep-artifice','largo','artifice',1,'Conjuros preparados','Tras el descanso largo puedes cambiar los conjuros que tienes preparados por otros de la lista de artífice. Preparas tantos como tu modificador por Inteligencia más la mitad de tu nivel de artífice (mínimo 1).','conjuros'],
  ['artifice-imbuir','largo','artifice',2,'Imbuir objeto','Tras el descanso largo puedes tocar objetos no mágicos e imbuirlos con tus infusiones, sin pasar del máximo de objetos imbuidos de tu nivel.','rasgos'],
  ['artifice-almacenado','largo','artifice',11,'Objeto con conjuro almacenado','Tras el descanso largo puedes guardar un conjuro de artífice de nivel 1 o 2 en un arma o un canalizador mágico.','rasgos'],
  ['artifice-elixir','largo','artifice',3,'Elixires experimentales','Tras el descanso largo preparas tus elixires: tira un d6 por cada uno para ver qué hacen.','rasgos','alquimista'],
  ['brujo-grimorio','corto,largo','brujo',1,'Libro de las sombras','Al terminar un descanso puedes conjurar otro libro con otros trucos y rituales.','conjuros'],
  ['artifice-armadura','corto,largo','artifice',3,'Modelo de armadura','Tras un descanso corto o largo puedes cambiar el modelo de tu Armadura arcana (Guardián o Infiltrador).','rasgos','armero'],
  ['truco-mago','largo','mago',1,'Truco de mago','Tras el descanso largo puedes sustituir uno de tus trucos por otro truco de mago.','conjuros'],
  ['mago-maestria-cj','largo','mago',18,'Maestría sobre conjuros','Tras el descanso largo puedes estudiar tu libro y sustituir uno de esos conjuros por otro del mismo nivel que cumpla los requisitos.','conjuros'],
  ['druida-formas','largo','druida',2,'Formas de Forma salvaje','Tras el descanso largo puedes reemplazar una de tus formas conocidas por otra que cumpla los requisitos.','rasgos'],
  ['druida-terreno','largo','druida',3,'Terreno del círculo','Tras el descanso largo eliges el tipo de terreno: árido, polar, templado o tropical. Cambian tus conjuros de círculo.','conjuros','circulo de la tierra'],
  ['barbaro-aspecto','largo','barbaro',6,'Aspecto de lo salvaje','Tras el descanso largo puedes cambiar la opción elegida de Aspecto de lo salvaje.','rasgos','corazon salvaje'],
  ['explorador-bestia','largo','explorador',3,'Compañero primigenio','Tras el descanso largo puedes invocar otra bestia primigenia: de tierra firme, de los mares o del cielo.','rasgos','senor de las bestias'],
  ['barbaro-tormenta','nivel','barbaro',4,'Aura de tormenta','Al subir de nivel puedes cambiar el entorno de tu aura: desierto, mar o tundra.','rasgos','heraldo de las tormentas'],
  ['explorador-presa','corto,largo','explorador',3,'El cazador y la presa','Tras un descanso corto o largo puedes cambiar la opción elegida por la otra.','rasgos','cazador'],
  ['explorador-tacticas','corto,largo','explorador',7,'Tácticas defensivas','Tras un descanso corto o largo puedes cambiar la opción elegida por la otra.','rasgos','cazador'],
  ['mago-recuperacion','corto','mago',1,'Recuperación arcana','Tras el descanso corto puedes recuperar espacios de conjuro gastados (una vez al día).','combate'],
  ['mago-memorizar','corto','mago',5,'Memorizar conjuro','Tras el descanso corto puedes sustituir un conjuro de mago preparado de nivel 1 o superior por otro de tu libro.','conjuros'],
  ['druida-recuperacion','corto','druida',6,'Recuperación natural','Tras el descanso corto puedes recuperar espacios de conjuro gastados (una vez al día).','combate','circulo de la tierra'],
  ['truco-bardo','nivel','bardo',2,'Truco de bardo','Al subir de nivel puedes sustituir un truco por otro de la lista de bardo, y un conjuro por otro para el que tengas espacios.','conjuros'],
  ['truco-hechicero','nivel','hechicero',2,'Trucos y conjuros de hechicero','Al subir de nivel puedes sustituir un truco por otro de hechicero, y un conjuro por otro para el que tengas espacios.','conjuros'],
  ['truco-brujo','nivel','brujo',2,'Trucos y conjuros de brujo','Al subir de nivel puedes sustituir un truco de Magia del pacto por otro de brujo, y un conjuro por otro para el que tengas espacios.','conjuros'],
  ['truco-clerigo','nivel','clerigo',2,'Truco de clérigo','Al subir de nivel puedes sustituir un truco por otro de la lista de clérigo.','conjuros'],
  ['truco-druida','nivel','druida',2,'Truco de druida','Al subir de nivel puedes sustituir un truco por otro de la lista de druida.','conjuros'],
  ['truco-artifice','nivel','artifice',2,'Truco de artífice','Al subir de nivel puedes sustituir un truco por otro de la lista de artífice.','conjuros'],
  ['artifice-infusiones','nivel','artifice',3,'Infusiones de artífice','Al subir de nivel puedes sustituir una de tus infusiones por otra para la que cumplas los requisitos.','rasgos'],
  ['brujo-invocaciones','nivel','brujo',2,'Invocaciones sobrenaturales','Al subir de nivel puedes sustituir una de tus invocaciones por otra para la que cumplas las condiciones.','rasgos'],
  ['brujo-arcanum','nivel','brujo',12,'Arcanum místico','Al subir de nivel puedes sustituir un conjuro de arcanum por otro de brujo del mismo nivel.','conjuros'],
  ['hechicero-metamagia','nivel','hechicero',2,'Metamagia','Al subir de nivel puedes sustituir una opción de metamagia por otra que no conozcas.','rasgos'],
  ['guerrero-estilo','nivel','guerrero',2,'Estilo de combate','Al subir de nivel puedes sustituir la dote de estilo de combate elegida por otra.','rasgos'],
  ['guerrero-druidico','nivel','explorador',2,'Guerrero druídico','Al subir de nivel puedes sustituir uno de los trucos de druida de este estilo por otro.','conjuros','','guerrero druidico'],
  ['guerrero-bendito','nivel','paladin',2,'Guerrero bendito','Al subir de nivel puedes sustituir uno de los trucos de clérigo de este estilo por otro.','conjuros','','guerrero bendito'],
  ['bardo-descubrimientos','nivel','bardo',6,'Descubrimientos mágicos','Al subir de nivel puedes reemplazar uno de los conjuros elegidos por otro que cumpla los requisitos.','conjuros','conocimiento'],
  ['arcano-guerrero','nivel','guerrero',3,'Truco de Caballero arcano','Al subir de nivel puedes reemplazar uno de tus trucos por otro de la lista de mago.','conjuros','caballero arcano'],
  ['arcano-picaro','nivel','picaro',3,'Truco de Embaucador arcano','Al subir de nivel puedes sustituir uno de tus trucos (excepto mano de mago) por otro de mago.','conjuros','embaucador arcano'],
  ['bardo-pericia','nivel','bardo',4,'Versatilidad bárdica','Puedes pasar la pericia de una de tus habilidades a otra en la que seas competente.','resumen','','','','versatilidad bardica'],
  ['explorador-estilo','nivel','explorador',4,'Versatilidad marcial','Puedes sustituir tu estilo de combate por otro.','rasgos','','','','versatilidad marcial'],
  ['paladin-estilo','nivel','paladin',4,'Versatilidad marcial','Puedes sustituir tu estilo de combate por otro.','rasgos','','','','versatilidad marcial'],
  ['guerrero-maniobra','nivel','guerrero',4,'Versatilidad marcial','Puedes sustituir una de tus maniobras por otra.','rasgos','','','','versatilidad marcial'],
  ['truco-alto-elfo','largo','',0,'Truco del Alto elfo','Tras el descanso largo puedes sustituir el truco de tu linaje élfico por otro truco de la lista de mago.','conjuros','','','alto']   // de la especie, no de la clase: el 10.º dato es el linaje
].map(([id,mom,cls,nv,n,txt,tab,sub,dote,lin,opc])=>({id,mom:mom.split(','),cls,nv,n,txt,tab,sub:sub||'',dote:dote||'',lin:lin||'',opc:opc||''}));   // opc: rasgo opcional que la da, solo en los niveles con mejora de característica
const decAplica=(f,r)=>nivelClase(f,r.cls)>=r.nv&&(!r.sub||fold(f.subclase||'').includes(r.sub))&&(!r.dote||f.dotes.some(d=>fold(d).includes(r.dote)))&&(!r.lin||(fold(f.especie||'')==='elfo'&&f.lin.v.linaje===r.lin))&&(!r.opc||opcionalesDe(f).some(o=>o.c===r.cls&&opcionalN(o.n)===r.opc));
const ESTILO_DEC=['guerrero-estilo','explorador-estilo','paladin-estilo'];
const decSinUso=(f,id)=>{if(id==='artifice-elixir'){const q=f.recursos.find(x=>x.a==='artifice:elixir');return !q||q.uso>=q.max;}if(DEC_GUARDA[id]&&!DEC_GUARDA[id].some(k=>f.eleg[k]))return true;if(ESTILO_DEC.includes(id)&&!f.dotes.some(x=>ESTILOS.includes(fold(x))))return true;if(id==='guerrero-maniobra'&&!f.rasgos.some(x=>fold(x.n).startsWith('maniobra: ')))return true;const q=REC_ESP[id]&&recEspacios(f,id);return !!q&&(!q.libre||!q.gastados.some(Boolean));};   // recuperar espacios: ni con el uso gastado ni sin espacios que recuperar
/* anota en g.dec las decisiones que se abren ahora: mom 'largo'|'corto' (todas las clases del personaje) o 'nivel' (solo la clase que sube, cls, y su nuevo nivel nc) */
function decMarcar(g,mom,cls,nc){
  if(mom!=='corto')delete g.dec['cj-omitidos'];
  for(const r of DEC_REGLAS){if(!r.mom.includes(mom)||!decAplica(g,r)||decSinUso(g,r.id))continue;
    if(mom==='nivel'&&(r.cls!==cls||nc<2||r.nv>nc||r.opc&&!MEJ.includes(nc)&&!(CLASES[cls].mej||[]).includes(nc)))continue;
    g.dec[r.id]=1;}
}
function decisiones(f,datos,mom){const out=[];
  for(const d of DECISIONES){if(mom&&!d.mom.includes(mom))continue;const p=d.pend(f,datos);if(p)out.push({id:d.id,mom:d.mom,...p});}
  for(const r of DEC_REGLAS){if(!f.dec||!f.dec[r.id]||(mom&&!r.mom.includes(mom))||!decAplica(f,r)||decSinUso(f,r.id))continue;out.push({id:r.id,mom:r.mom,n:r.n,txt:r.txt,tab:r.tab});}
  return out;}
function decisionCerrar(f,id){const d=DECISIONES.find(x=>x.id===id),r=DEC_REGLAS.find(x=>x.id===id);if(!d&&!r)return no('no_existe');const g=copia(f);if(d)d.cierra(g);else delete g.dec[id];return ok(g);}
/* Conjuros elegidos por un rasgo y recordados en f.eleg, que se cambian uno a uno: decisión → [claves, sale del libro (mago)] */
const DEC_GUARDA={'bardo-descubrimientos':['desc1','desc2'],'mago-maestria-cj':['maestria1','maestria2'],'brujo-grimorio':['grtr1','grtr2','grtr3','grri1','grri2']};
/* Opciones de rasgo que se pueden cambiar al descansar: decisión → id de la opción en f.eleg */
const DEC_OPCION={'druida-terreno':'terreno','barbaro-aspecto':'aspecto_salvaje','explorador-presa':'cazador_presa','explorador-tacticas':'tacticas','barbaro-tormenta':'tormenta','explorador-bestia':'bestia','artifice-armadura':'modelo'};
function decOpcion(f,dec,datos){   // → {id, et, v: la elegida, ops:[{v,n}]} o null
  const id=DEC_OPCION[dec];if(!id)return null;
  for(const [c,lv] of Object.entries(clases(f)))for(let i=1;i<=lv;i++)for(const e of eventosNivel(datos&&datos[c],f.subclase,i,f.eleg))for(const p of e.pide||[])if(p.t==='opcion'&&p.id===id)return {id,et:p.et||'',v:f.eleg[id]||'',ops:p.ops};
  return null;
}
/* Cambia la opción elegida: se van los conjuros que solo daba la anterior y llegan los de la nueva; el rasgo «Rasgo: Opción» pasa a decir la nueva. */
function opcionCambiar(f,dec,v,datos,textos){
  const q=decOpcion(f,dec,datos),o=q&&q.ops.find(x=>x.v===v);if(!o)return no('no_existe');
  let g=copia(f);const antes=daConjuros(g,datos).map(x=>fold(x[0]));g.eleg[q.id]=v;const nuevos=daConjuros(g,datos),son=new Set(nuevos.map(x=>fold(x[0]))),otra=conjurosAjenos(g),   // los de la especie y los de una dote se quedan
    fuera=new Set(antes.filter(n=>!son.has(n)&&!otra.has(n)));
  g.conjuros=g.conjuros.filter(n=>!(fuera.has(fold(n))&&g.magia.sp.includes(n)));
  for(const [n,lv] of nuevos){if(!g.conjuros.some(x=>fold(x)===fold(n)))g.conjuros.push(n);const c=g.conjuros.find(x=>fold(x)===fold(n));if(lv)g.magia.niv[c]=lv;if(!g.magia.sp.includes(c))g.magia.sp.push(c);}
  g.dacj=[...new Set([...(g.dacj||[]),...nuevos.map(x=>x[0])])];
  if(q.et){const r=g.rasgos.find(x=>fold(x.n).startsWith(fold(q.et)+': '));if(r){r.n=txt(q.et+': '+o.n,80);r.txt=opcionTxt(textos,g,datos,r.n);}}
  delete g.dec[dec];return ok(copia(g));
}
function invCantidad(f,id,q){const g=copia(f),e=g.inventario.find(i=>i.id===id);if(!e)return no('no_existe');if(e.dia)return no('simbolico');q=int(q,0,99999,e.q);if(q===0){for(const i of g.inventario)if(i.en===id)i.en='';g.inventario=g.inventario.filter(i=>i.id!==id);delete g.libros[id];}else e.q=q;return ok(g);}
/* ---- lo que usa el combate ---- */
/* El combate escribe aquí los PG que tiene la criatura (sin dejar anotación: un golpe no es una edición). */
function fijarPG(f,hp,temp){const g=copia(f);g.hp=int(hp,0,hpMax(g),g.hp);g.temp=int(temp,0,999,g.temp);return ok(g);}
/* Marca como gastados exactamente n espacios del nivel lv (n=0 los devuelve todos): es lo que hacen las casillas del panel de turno. */
function fijarEspacios(f,lv,n){const g=copia(f),e=espacios(g);lv=int(lv,1,9);const pa=e.pact&&e.pact.nivel===lv?e.pact.n:0,total=e.slots[lv-1]+pa;
  n=int(n,0,total);const normales=Math.min(n,e.slots[lv-1]);g.slotsUsados[lv-1]=normales;if(pa)g.pactUsados=Math.min(pa,n-normales);return ok(g);}
/* ---------- los dados de un conjuro ----------
   Salen de su texto: el daño («8d6 de daño de fuego») o la curación («recupera… 2d8 más tu modificador»), y lo que suben con un espacio mayor («aumenta en 1d6 por cada nivel por encima de 3»).
   sp: el conjuro {lv, d}; o: {L: nivel del espacio, nv: nivel del personaje (los trucos), mod: su modificador por aptitud mágica, trucos: lo que suman sus rasgos (trucosMas)}.
   → {dado, dmg, cura, nota, otro, sube} o null si no hay nada que tirar. otro: {dado, dmg}, un segundo daño que es el que sube (Cuchillo de hielo); sube: si un espacio mayor cambia lo que se tira */
/* Lo que suman al daño de un truco los rasgos de clase: Descarga agónica (+Carisma al truco elegido) y Lanzamiento potente del druida y del clérigo (+Sabiduría a los trucos de su lista).
   → [{v, n: truco} | {v, cls: clase}], para conjuroDados (o.trucos) */
const LANZ_POTENTE={druida:'furia_elemental',clerigo:'golpes_benditos'};
function trucosMas(f){
  const out=[];
  for(const r of f.rasgos){const m=/^invocacion: descarga agonica(?: \((.+)\))?$/.exec(fold(r.n));if(m)out.push({v:mod(f.car.car),n:m[1]||'descarga sobrenatural'});}
  for(const [c,k] of Object.entries(LANZ_POTENTE))if(nivelClase(f,c)>=7&&f.eleg[k]==='potente')out.push({v:mod(f.car.sab),cls:c});
  return out.filter(x=>x.v);
}
const CONJ_CUANTOS={un:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6};
function conjuroDados(sp,o={}){
  const lv=+(sp&&sp.lv)||0,txt0=String(sp&&sp.d||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' '),t=fold(txt0),mas=lv?Math.max(0,int(o.L,lv,9,lv)-lv):0,nv=int(o.nv,1,20,1),tier=nv>=17?4:nv>=11?3:nv>=5?2:1;
  const con=(n,c,k)=>n+'d'+c+(k?(k>0?'+':'-')+Math.abs(k):''),num=s=>+String(s||'').replace(/\s/g,'')||0,mod=int(o.mod,-10,20,0),llano=s=>/^[a-z]+$/.test(s)&&!/^(adicional|por|extra|al|a|y|inicial|igual)$/.test(s);
  const up=lv?/(?:aument\w*(?: el dano)?(?: en)?|\()\s*(\d+)d(\d+)\b[^.]{0,60}?por (?:cada )?nivel\b/.exec(t):null;
  // el daño: «8d6 de daño de fuego», «5d8 daño de fuego» o «daño de fuego igual a 3d6 más tu modificador por aptitud mágica»
  let m=/(\d+)d(\d+)((?:\s*[+-]\s*\d+(?:d\d+)?)?)\s+(?:de\s+)?dano(?:\s+(?:de|del|por))?\s+([a-z]+)/.exec(t),n=0,c=0,k=0,cola='',tipo='',cura=false;
  if(m&&!llano(m[4]))m=null;
  if(m){n=+m[1];c=+m[2];const r=m[3].replace(/\s/g,'').replace(/(\d)d0$/,'$10');if(/d/.test(r))cola=r;else k=num(r);   // «3d0» es un 30 mal escrito en el texto
    tipo=m[4]==='tipo'?'a elegir':txt0.slice(m.index+m[0].length-m[4].length,m.index+m[0].length);}
  else if((m=/dano (?:de |por )?([a-z]+) igual a (\d+)d(\d+) (?:\+|mas) tu modificador/.exec(t))){n=+m[2];c=+m[3];k=mod;const i=m.index+m[0].indexOf(m[1]+' igual');tipo=txt0.slice(i,i+m[1].length);}
  else if((m=/(?:recupera\w*|restaura\w*)[^.]{0,60}?(\d+)d(\d+)(?:\s*\+\s*(\d+))?(\s*(?:mas|\+) tu modificador)?/.exec(t))){n=+m[1];c=+m[2];k=num(m[3])+(m[4]?mod:0);cura=true;}
  if(!n)return null;
  let nota='',otro=null,sube=false;
  if(!lv&&!cura)for(const x of o.trucos||[])if(x.n?x.n===fold(sp.n||''):(sp.cls||[]).some(q=>fold(q)===x.cls))k+=x.v;
  if(!lv){if(/mejora de truco/.test(t)){if(/rayos a nivel/.test(t))nota=tier+(tier===1?' rayo':' rayos');else n*=tier;}}
  else{
    const p=/\b(dardo|rayo) adicional por cada nivel/.exec(t);
    if(p){const b=new RegExp('\\b('+Object.keys(CONJ_CUANTOS).join('|')+'|\\d+) '+p[1]+'s?\\b').exec(t),x=(b?CONJ_CUANTOS[b[1]]||+b[1]:1)+mas;sube=true;nota=x+' '+p[1]+(x===1?'':'s');
      if(/aciertan? a la vez|automaticamente/.test(t)){n*=x;k*=x;}}   // los dardos aciertan solos: van juntos en una tirada; cada rayo tiene su ataque y su daño
    else if(up){sube=true;
      if(+up[2]===c)n+=mas*up[1];
      else{const q=new RegExp('(\\d+)d'+up[2]+'\\s+(?:de\\s+)?dano (?:de |por )?([a-z]+)').exec(t);
        if(q)otro={dado:con(+q[1]+mas*up[1],up[2],0),dmg:txt0.slice(q.index+q[0].length-q[2].length,q.index+q[0].length)};else sube=false;}}
    else if(cura){const f=/aumenta\w* en (\d+) por (?:cada )?nivel/.exec(t);if(f){sube=true;k+=mas*f[1];}}
  }
  return {dado:con(n,c,k)+cola,dmg:tipo,cura,nota,otro,sube};
}
/* Los niveles de espacio con los que se puede lanzar ahora un conjuro de nivel lv: [{L, quedan}]. spc: {slots, used}, como el de comoCombatiente (el pacto ya va sumado) */
const conjuroNiveles=(spc,lv)=>lv<1?[]:(spc&&spc.slots||[]).map((n,i)=>({L:i+1,quedan:(+n||0)-(+(spc.used||[])[i]||0)})).filter(x=>x.L>=lv&&x.quedan>0);
/* Gasta un espacio del nivel lv o, si no queda, del siguiente que tenga (también el de pacto). Devuelve el nivel usado. */
function lanzar(f,lv,ctx){
  const g=copia(f),e=espacios(g);
  for(let L=int(lv,1,9);L<=9;L++){
    if(g.slotsUsados[L-1]<e.slots[L-1]){g.slotsUsados[L-1]++;return {ok:true,f:anota(g,ctx,'espacio','nivel '+L),nivel:L};}
    if(e.pact&&e.pact.nivel===L&&g.pactUsados<e.pact.n){g.pactUsados++;return {ok:true,f:anota(g,ctx,'pacto','nivel '+L),nivel:L};}
  }
  return no('sin_espacio');
}
function conjuroAnadir(f,n,lv){const g=copia(f);n=txt(n,60);if(!n)return no('vacio');if(g.conjuros.some(x=>x.toLowerCase()===n.toLowerCase()))return ok(g);if(g.conjuros.length>=200)return no('demasiados');
  const q=int(lv,0,9),t=conjuroTope(g);if(q&&t!==null&&q>t)return no('nivel_superior');   // nunca un conjuro de un nivel que aún no puede lanzar (los trucos, siempre)
  g.conjuros.push(n);if(q)g.magia.niv[n]=q;return ok(g);}
/* Nivel de conjuro más alto que puede añadirse a la hoja: el que puede lanzar (nivelConjMax); null si el personaje no lanza conjuros (entonces no hay tope). */
function conjuroTope(f){return magia(f)&&!(Object.keys(clases(f)).some(c=>subCast(f,c)&&!castDe(f,c))&&!nivelConjMax(f))?nivelConjMax(f):null;}
function conjuroQuitar(f,n){const g=copia(f);g.conjuros=g.conjuros.filter(x=>x!==n);return ok(copia(g));}   // copia: normaliza y limpia nivel y preparado del conjuro
/* Habilidades, salvaciones y magia: todo se deriva de las características y la competencia. */
const salvas=f=>{const c=f.niveles[0]?CLASES[f.niveles[0].c].sv:[];return AB.filter(a=>c.includes(a)||f.salvac.includes(a));};
const salvBonus=(f,a)=>mod(f.car[a])+(salvas(f).includes(a)?prof(f):0)+(nivelClase(f,'artifice')>=20?f.inventario.filter(i=>i.sin).length:0)+(nivelClase(f,'paladin')>=6?Math.max(1,mod(f.car.car)):0);   // Alma de artífice: +1 por objeto sintonizado; Aura de protección del paladín: +Carisma (mínimo +1)
/* Orden primigenia: Naturalista suma a Conocimiento arcano y Naturaleza el modificador por Sabiduría (mínimo +1). */
const natBono=(f,h)=>(h==='arcanos'||h==='naturaleza')&&f.rasgos.some(r=>fold(r.n)==='orden primigenia: naturalista')||(h==='arcanos'||h==='religion')&&f.rasgos.some(r=>fold(r.n)==='orden divina: taumaturgo')?Math.max(1,mod(f.car.sab)):0;   // y el Taumaturgo, a Conocimiento arcano y Religión
const aprendiz=(f,h)=>!f.habil[h]&&nivelClase(f,'bardo')>=2?Math.floor(prof(f)/2):0;   // Aprendiz de mucho: media competencia donde no se tiene
const habBonus=(f,h)=>mod(f.car[HAB_AB[h]])+prof(f)*(f.habil[h]||0)+aprendiz(f,h)+natBono(f,h)+bonoDe(f,'hab',h);
const pasiva=(f,h)=>10+habBonus(f,h);
function magia(f){   // null si el personaje no lanza conjuros
  let hab=f.magia.hab;if(!hab)for(const n of f.niveles){const h=CLASES[n.c].hab||(subCast(f,n.c)||{}).hab;if(h){hab=h;break;}}
  if(!hab)return null;const pb=prof(f),m=mod(f.car[hab]),inn=f.activos&&f.activos.innata&&nivelClase(f,'hechicero')?1:0,
    can=f.inventario.reduce((t,i)=>{const q=i.eq&&infVale(f,i);return q&&q.cj?Math.max(t,porNivel(q.cj,nivelClase(f,'artifice'))):t;},0);return {hab,cd:8+pb+m+inn,atq:pb+m+can};   // Canalizador arcano mejorado: +1 o +2 a los ataques de conjuro.   // Hechicería innata activa: +1 a la CD
}
function habilidadSet(f,h,v){if(!Object.hasOwn(HAB_AB,h))return no('no_existe');const g=copia(f);v=int(v,0,2);if(v)g.habil[h]=v;else delete g.habil[h];return ok(g);}
function salvacionSet(f,a,si){if(!AB.includes(a))return no('no_existe');const g=copia(f);g.salvac=AB.filter(x=>x===a?!!si:g.salvac.includes(x));return ok(g);}
function ataqueAnadir(f,x){const g=copia(f),n=txt(x&&x.n,60);if(!n)return no('vacio');if(g.ataques.length>=40)return no('demasiados');
  g.ataques.push({id:'a'+Math.random().toString(36).slice(2,8),n,b:int(x.b,-20,40,0),dano:txt(x.dano,40),tipo:txt(x.tipo,30),nota:txt(x.nota,200)});return ok(g);}
function ataqueQuitar(f,id){const g=copia(f);if(!g.ataques.some(a=>a.id===id))return no('no_existe');g.ataques=g.ataques.filter(a=>a.id!==id);return ok(g);}
/* Un rasgo puede llevar usos: se guardan como un recurso (los descansos ya lo recuperan) enlazado al rasgo. */
function rasgoAnadir(f,x){const g=copia(f),n=txt(x&&x.n,80);if(!n)return no('vacio');if(g.rasgos.length>=MAX_RASGOS)return no('demasiados');
  const r={id:'g'+Math.random().toString(36).slice(2,8),n,txt:sinCtl(x.txt,2000),r:''},max=int(x.max,0,99);
  const ya=max&&g.recursos.find(q=>q.n.toLowerCase()===n.toLowerCase());   // si la clase ya da ese recurso, el rasgo se enlaza a él
  if(ya)r.r=ya.id;else if(max){if(g.recursos.length>=30)return no('demasiados');const rid='r'+Math.random().toString(36).slice(2,8);g.recursos.push({id:rid,n,max,uso:0,rec:['corto','largo'].includes(x.rec)?x.rec:''});r.r=rid;}
  g.rasgos.push(r);return ok(g);}
/* Retrato: clave '' = base; si no, el id de un estado activo (furia…). tipo 'tok' | 'img'; url '' lo quita. */
function retratoSet(f,clave,tipo,url){if(!['tok','img'].includes(tipo)||(clave&&!/^[a-z_]{1,24}$/.test(clave)))return no('invalido');
  const g=copia(f),r=JSON.parse(JSON.stringify(g.ret||{}));const d=clave?(r.est=r.est||{},r.est[clave]=r.est[clave]||{}):r;
  if(url)d[tipo]=url;else delete d[tipo];if(clave&&!d.tok&&!d.img)delete r.est[clave];if(r.est&&!Object.keys(r.est).length)delete r.est;
  const n=norm({...g,ret:r});if(url&&jx((n.ret&&(clave?n.ret.est&&n.ret.est[clave]:n.ret)||{})[tipo])!==jx(url))return no('demasiado_grande');return ok(n);}
/* Qué retrato toca ahora: el del primer estado activo que tenga uno (cada parte cae al base si falta). */
function retratoActual(f){const r=f.ret||{};let e=null;for(const k of Object.keys(f.activos||{}))if(r.est&&r.est[k]){e=r.est[k];break;}
  return {tok:(e&&e.tok)||r.tok||'',img:(e&&e.img)||r.img||'',estado:e?Object.keys(r.est).find(k=>r.est[k]===e):''};}
function rasgoQuitar(f,id){const g=copia(f),r=g.rasgos.find(x=>x.id===id);if(!r)return no('no_existe');g.rasgos=g.rasgos.filter(x=>x.id!==id);if(r.r)g.recursos=g.recursos.filter(q=>q.id!==r.r||q.a);return ok(g);}
/* Sustituye un conjuro por otro en el mismo sitio, conservando si estaba preparado (cambio de truco o de conjuro al descansar o subir de nivel). */
/* Alto elfo: tras el descanso largo puede sustituir el truco de su linaje (Prestidigitación) por otro de mago; f.lin.v.truco recuerda cuál es ahora. */
function trucoLinaje(f,nuevo){
  const g=copia(f);if(fold(g.especie||'')!=='elfo'||g.lin.v.linaje!=='alto')return no('no_existe');
  const viejo=g.conjuros.find(x=>fold(x)===fold(g.lin.v.truco||'Prestidigitación'));nuevo=txt(nuevo,60);
  if(!viejo)return no('no_existe');if(!nuevo)return no('vacio');if(g.conjuros.some(x=>fold(x)===fold(nuevo)))return no('ya_esta');
  const i=g.conjuros.indexOf(viejo);g.conjuros[i]=nuevo;delete g.magia.niv[viejo];
  g.magia.sp=g.magia.sp.map(x=>x===viejo?nuevo:x);g.magia.prep=g.magia.prep.map(x=>x===viejo?nuevo:x);
  g.lin.v.truco=nuevo;delete g.dec['truco-alto-elfo'];
  const k='e:linaje:cj:'+fold(viejo);if(!g.lin.ap.includes(k))g.lin.ap.push(k);   // el truco que sale no vuelve a añadirlo la especie (fichas hechas antes de llevar este registro)
  return ok(copia(g));}
function conjuroSustituir(f,viejo,nuevo,lv){const g=copia(f);nuevo=txt(nuevo,60);
  if(!g.conjuros.includes(viejo))return no('no_existe');if(g.magia.sp.includes(viejo))return no('siempre_preparado');if(!nuevo)return no('vacio');
  if(g.conjuros.some(x=>x.toLowerCase()===nuevo.toLowerCase()))return no('ya_esta');
  const i=g.conjuros.indexOf(viejo),prep=g.magia.prep.includes(viejo),q=int(lv,0,9);
  g.conjuros[i]=nuevo;delete g.magia.niv[viejo];if(q)g.magia.niv[nuevo]=q;
  g.magia.prep=g.magia.prep.filter(x=>x!==viejo);if(prep)g.magia.prep.push(nuevo);
  return ok(copia(g));}
/* Cambia uno preparado por otro que ya está en la hoja (Memorizar conjuro: del libro del mago, que no pierde nada). */
function conjuroCambiarPrep(f,sale,entra){const g=copia(f);if(!g.conjuros.includes(sale)||!g.conjuros.includes(entra))return no('no_existe');if(g.magia.sp.includes(sale))return no('siempre_preparado');
  if(!g.magia.prep.includes(sale)||!g.magia.niv[entra]||g.magia.prep.includes(entra))return no('ya_esta');
  g.magia.prep=g.magia.prep.filter(x=>x!==sale).concat(entra);return ok(copia(g));}
/* Cambia un conjuro que eligió un rasgo y recuerda f.eleg[clave]: los del libro del mago siguen en él (sin su «siempre preparado»); los demás salen de la hoja. */
function conjuroCambiarElegido(f,dec,clave,entra,lv){
  const g=copia(f),L=DEC_GUARDA[dec],viejo=L&&L.includes(clave)&&g.conjuros.find(x=>fold(x)===fold(g.eleg[clave]||'')),libro=dec==='mago-maestria-cj';entra=txt(entra,60);
  if(!viejo)return no('no_existe');if(!entra)return no('vacio');const ya=g.conjuros.find(x=>fold(x)===fold(entra));
  if(libro?(!ya||g.magia.sp.includes(ya)||g.magia.niv[ya]!==g.magia.niv[viejo]):ya)return no(ya?'ya_esta':'no_existe');
  g.magia.sp=g.magia.sp.filter(x=>x!==viejo);g.magia.prep=g.magia.prep.filter(x=>x!==viejo);
  if(!libro){g.conjuros[g.conjuros.indexOf(viejo)]=entra;const q=int(lv,0,9);if(q)g.magia.niv[entra]=q;}
  g.magia.sp.push(ya||entra);g.eleg[clave]=ya||entra;delete g.dec[dec];return ok(copia(g));}
/* ---- Infusiones del artífice (Caldero de Tasha) ----
   o: a qué se le puede poner (arma, arrojadiza, municion, armadura, tunica = armadura o túnica, escudo, defensa = armadura o escudo, o el nombre del objeto suelto que pide); sin: pide sintonización;
   mag: bono mágico del arma, la armadura o el escudo; cj: a los ataques de conjuro; uso: cargas que vuelven al alba. Los bonos van por nivel de artífice: [[nivel, bono]…]. */
const INFUS={'arma mejorada':{o:'arma',mag:[[2,1],[10,2]]},'arma radiante':{o:'arma',sin:1,mag:[[2,1]],uso:4},'arma bumeran':{o:'arrojadiza',mag:[[2,1]]},'tiro de repeticion':{o:'municion',sin:1,mag:[[2,1]]},
  'armadura resistente':{o:'armadura',sin:1,res:1},'armadura de fuerza magica':{o:'armadura',sin:1,uso:6},'despejamentes':{o:'tunica',uso:4},
  'armadura de propulsion arcana':{o:'armadura',sin:1,vel:1.5,arma:{n:'Guantelete de propulsión',dano:'1d8',tipo:'fuerza',ab:'fue',alc:'1,5',props:['arrojadiza']}},
  'defensa mejorada':{o:'defensa',mag:[[2,1],[10,2]]},'escudo de repulsion':{o:'escudo',mag:[[2,1]],sin:1,uso:4},'canalizador arcano mejorado':{o:'Varita',re:/varita|baston|cetro/,sin:1,cj:[[2,1],[10,2]]},
  'botas del sendero sinuoso':{o:'Botas',re:/bota/,sin:1,parte:'botas'},'yelmo de perspicacia':{o:'Casco',re:/casco|yelmo/,sin:1,parte:'casco',ventaja:'iniciativa'},
  'anillo de recarga de conjuros':{o:'Anillo',re:/anillo/,sin:1,uso:1},'sirviente homunculo':{o:'Gema de 100 po',re:/gema|cristal|diamante|rubi|zafiro|esmeralda|perla/}};
const RESIST_INF=['ácido','frío','fuego','fuerza','necrótico','psíquico','radiante','relámpago','trueno','veneno'];
const porNivel=(L,nv)=>L.reduce((r,[n,v])=>nv>=n?v:r,0);
const infVale=(f,i)=>{const q=i&&i.imb&&INFUS[fold(i.imb)];return q&&(!q.sin||i.sin)?q:null;};   // la infusión de un objeto, si está funcionando
const infusiones=f=>f.rasgos.filter(r=>fold(r.n).startsWith('infusion: ')).map(r=>r.n.replace(/^[^:]*: /,''));
/* → {n: objetos imbuidos a la vez, extra: los 2 más que solo valen para la Armadura arcana (Armero 9), hay, arm: cuántos de ellos son de la armadura} o null */
function imbuirCupo(f,datos){
  const lv=nivelClase(f,'artifice'),d=datos&&datos.artifice,fila=d&&d.prog&&d.prog.filas&&d.prog.filas[lv-1],n=fila&&fila.v&&+fila.v.imbuidos||0;if(!n)return null;
  const L=f.inventario.filter(i=>i.imb);
  return {n,extra:lv>=9&&/^armero\b/.test(fold(f.subclase||''))?2:0,hay:L.length,arm:L.filter(i=>i.parte||i.eq&&['armadura','tunica','defensa'].includes((INFUS[fold(i.imb)]||{}).o)).length};
}
/* Objetos del inventario a los que se les puede poner esa infusión: → {l:[objetos], crear: nombre del objeto suelto que se puede crear, partes:[trozos de la Armadura arcana], replica: nombre del objeto mágico} */
function imbuirEn(f,inf,eq){
  const m=/^replicar (.+)$/i.exec(inf);if(m)return {l:[],partes:[],replica:inicial(m[1])};
  const q=INFUS[fold(inf)];if(!q)return {l:[],partes:[]};const libre=f.inventario.filter(i=>!i.dia&&!i.lib&&!i.imb&&!i.pac&&!i.tmp&&i.q>0),x=i=>eq&&eq(i.n)||{},llano=i=>!x(i).r&&!x(i).mag;
  const son={arma:i=>x(i).arma,arrojadiza:i=>x(i).arma&&x(i).arma.props.includes('arrojadiza'),municion:i=>x(i).arma&&x(i).arma.props.includes('municion'),armadura:i=>x(i).arm&&x(i).arm.tipo!=='escudo',tunica:i=>x(i).arm&&x(i).arm.tipo!=='escudo'||/tunica/.test(fold(i.n)),
    escudo:i=>x(i).arm&&x(i).arm.tipo==='escudo',defensa:i=>x(i).arm}[q.o]||(i=>q.re&&q.re.test(fold(i.n)));
  const armero=nivelClase(f,'artifice')>=9&&/^armero\b/.test(fold(f.subclase||''));
  return {l:libre.filter(i=>llano(i)&&son(i)),crear:q.re?q.o:'',partes:armero?(q.parte?[q.parte]:q.o==='arma'?['arma']:[]).filter(k=>!f.inventario.some(i=>i.parte===k)):[],replica:''};
}
/* Quita lo que un rasgo le puso a un objeto; lo que creó el propio rasgo desaparece y suelta lo que llevaba dentro. */
function finObra(g,i){
  const q=INFUS[fold(i.imb||'')];
  if(i.tmp){for(const z of g.inventario)if(z.en===i.id)z.en='';g.inventario=g.inventario.filter(z=>z!==i);}
  else{if(q&&q.sin){i.sin=false;i.sint=false;}if(q&&q.uso){i.uso=0;i.ug=0;i.rec='';}for(const k of ['imb','imbR','parte','pac','pacT'])delete i[k];}
  if(q&&q===INFUS['sirviente homunculo'])g.mnt=g.mnt.filter(m=>m.comp!=='homunculo');
}
/* x: {inf, id (objeto del inventario) | crear:1 | parte | replica:{n,s,peso}, res (tipo de daño de Armadura resistente)} */
function imbuir(f,x,datos,eq){
  const g=copia(f),inf=infusiones(g).find(n=>fold(n)===fold(x&&x.inf||'')),cu=imbuirCupo(g,datos);if(!inf||!cu)return no('no_existe');
  if(g.inventario.some(i=>fold(i.imb||'')===fold(inf)))return no('ya_imbuida');
  const q=INFUS[fold(inf)]||{},en=imbuirEn(g,inf,eq),arm=!!x.parte||['armadura','tunica','defensa'].includes(q.o);
  if(cu.hay>=cu.n+cu.extra||!(arm&&cu.extra)&&cu.hay-Math.min(cu.extra,cu.arm)>=cu.n)return no('sin_cupo_imb');
  if(q.res&&!RESIST_INF.includes(x.res))return no('falta_tipo');
  let i;const nuevo=(n,o)=>{if(g.inventario.length>=200)return null;const e={id:'i'+Math.random().toString(36).slice(2,8),n,q:1,nota:'',peso:0,ub:'equipado',eq:true,sin:false,sint:false,uso:0,ug:0,rec:'',mun:false,cq:null,en:'',tmp:1,...o};g.inventario.push(e);return e;};
  if(en.replica)i=nuevo(txt(x.replica&&x.replica.n||en.replica,80),{sint:!!(x.replica&&x.replica.s),peso:pesoKg(x.replica&&x.replica.peso)});
  else if(x.parte){if(!en.partes.includes(x.parte))return no('no_existe');i=nuevo(PARTES[x.parte],{parte:x.parte});}
  else if(x.crear){if(!en.crear)return no('no_existe');i=nuevo(en.crear,{});}
  else{i=en.l.some(z=>z.id===x.id)&&g.inventario.find(z=>z.id===x.id);if(!i)return no('no_existe');
    if(i.q>1){i.q--;i=nuevo(i.n,{...i,id:'i'+Math.random().toString(36).slice(2,8),q:1});delete i.tmp;}}   // de un montón se imbuye uno
  if(!i)return no('demasiados');
  i.imb=inf;if(q.res)i.imbR=x.res;if(q.uso){i.uso=q.uso;i.ug=0;i.rec='alba';}
  if(q.sin)i.sint=true;if(i.sint&&g.inventario.filter(z=>z.sin).length<sintMax(g))i.sin=true;   // al imbuirlo puede sintonizarse en el acto
  if(q===INFUS['sirviente homunculo'])ponCompa(g,'homunculo');
  return ok(copia(g));
}
function imbuirFin(f,id){const g=copia(f),i=g.inventario.find(x=>x.id===id&&x.imb);if(!i)return no('no_existe');finObra(g,i);return ok(copia(g));}
/* ---- Elixires del alquimista ---- */
const ELIXIRES=[['Curación',(f,m)=>'Quien lo bebe recupera 2d4'+(m?sg(m):'')+' PG'],['Rapidez',()=>'+3 m de velocidad caminando durante 1 hora'],['Resiliencia',()=>'+1 a la CA durante 10 minutos'],['Audacia',()=>'1d4 a cada ataque y salvación durante 1 minuto'],['Vuelo',()=>'Velocidad volando de 3 m durante 10 minutos'],['Transformación',()=>'Como alterar el propio aspecto, 10 minutos']];
/* k: 0 a 5 (lo que sale en el d6, menos uno, o lo elegido); lv: el espacio que se gasta (0 = uno de los del descanso largo) */
function elixirCrear(f,k,lv,ctx){
  const e=ELIXIRES[k],q=f.recursos.find(x=>x.a==='artifice:elixir');if(!e||!q)return no('no_existe');let g=copia(f);
  if(lv){const r=lanzar(g,lv,ctx);if(!r.ok)return r;g=r.f;}else{const r=g.recursos.find(x=>x.a===q.a);if(r.uso>=r.max)return no('agotado');r.uso++;if(r.uso>=r.max)delete g.dec['artifice-elixir'];}
  if(g.inventario.length>=200)return no('demasiados');const m=mod(g.car.int),n='Elixir experimental: '+e[0],ya=g.inventario.find(i=>i.tmp&&i.n===n);
  const nota=e[1](g,m)+(nivelClase(g,'artifice')>=9?', y 2d6'+(m>0?sg(m):'')+' PG temporales':'');
  if(ya)ya.q++;else g.inventario.push({id:'i'+Math.random().toString(36).slice(2,8),n,q:1,nota,ub:'mochila',tmp:1});
  return ok(copia(g));
}
/* ---- Objeto con conjuro almacenado: qué conjuro guarda y en qué ---- */
function almacenar(f,n,objeto){const g=copia(f);if(nivelClase(g,'artifice')<11)return no('no_existe');n=txt(n,60);if(!n)return no('vacio');g.eleg.almacenado=n;const o=txt(objeto,60);if(o)g.eleg.almacenado_en=o;else delete g.eleg.almacenado_en;
  const q=g.recursos.find(x=>x.a==='artifice:almacenado');if(q)q.uso=0;delete g.dec['artifice-almacenado'];return ok(copia(g));}
/* ---- Compañeros que da la clase: CA, PG y ataques salen del nivel ----
   → {id, n, ca, pg, vel, tam, carga, atq:[{n,b|cd,dado,tipo,x}]}. Se llevan entre las monturas (f.mnt, con comp = id) para tener sus PG y salir en el mapa. */
const COMPAS={
  defensor:{si:f=>nivelClase(f,'artifice')>=3&&/^herrero de batalla/.test(fold(f.subclase||'')),da:f=>{const n=nivelClase(f,'artifice'),m=mod(f.car.int),pb=prof(f),mg=magia(f);
    return {n:'Defensor de acero',ca:15+(n>=15?2:0),pg:Math.max(1,2+m+5*n),vel:'12 m',tam:1,carga:105,atq:[{n:'Desgarro potenciado',b:mg.atq,dado:'1d8+'+pb,tipo:'fuerza',x:'alcance 1,5 m'},{n:'Reparar (3/día)',dado:'2d8+'+pb,cura:1,x:'a sí mismo, a un autómata o a un objeto a 1,5 m'},...(n>=15?[{n:'Desviar ataque',dado:'1d4'+(m?sg(m):''),tipo:'fuerza',x:'al atacante, con su reacción'}]:[])]};}},
  homunculo:{si:f=>f.inventario.some(i=>fold(i.imb||'')==='sirviente homunculo'),da:f=>{const n=nivelClase(f,'artifice'),mg=magia(f);return {n:'Sirviente homúnculo',ca:13,pg:Math.max(1,1+mod(f.car.int)+n),vel:'6 m, volar 9 m',tam:1,carga:0,atq:[{n:'Golpe de fuerza',b:mg.atq,dado:'1d4+'+prof(f),tipo:'fuerza',x:'alcance 9 m'}]};}},
  canon:{si:f=>nivelClase(f,'artifice')>=3&&/^artillero/.test(fold(f.subclase||'')),da:f=>{const n=nivelClase(f,'artifice'),d=(n>=9?3:2)+'d8',mg=magia(f),m=Math.max(1,mod(f.car.int));
    return {n:'Cañón sobrenatural',ca:18,pg:5*n,vel:'4,5 m',tam:1,carga:0,atq:[{n:'Lanzallamas',cd:mg.cd,sv:'des',dado:d,tipo:'fuego',x:'cono de 4,5 m, mitad si la supera'},{n:'Balista de fuerza',b:mg.atq,dado:d,tipo:'fuerza',x:'a 36 m; empuja 1,5 m'},{n:'Protector',dado:'1d8+'+m,cura:1,x:'PG temporales a quien elijas a 3 m'},...(n>=9?[{n:'Detonar',cd:mg.cd,sv:'des',dado:'3d8',tipo:'fuerza',x:'a 6 m, mitad si la supera; destruye el cañón'}]:[])]};}},
  canon_b:{si:f=>nivelClase(f,'artifice')>=15&&COMPAS.canon.si(f),da:f=>({...COMPAS.canon.da(f),n:'Cañón sobrenatural (2)'})},
  bestia:{si:f=>nivelClase(f,'explorador')>=3&&fold(f.subclase||'')==='senor de las bestias'&&!!f.eleg.bestia,da:f=>{const n=nivelClase(f,'explorador'),s=mod(f.car.sab),k=fold(f.eleg.bestia),cielo=/cielo/.test(k),mar=/mar/.test(k),mg=magia(f);
    return {n:cielo?'Bestia del cielo':mar?'Bestia de los mares':'Bestia de tierra firme',ca:13+s,pg:cielo?4+4*n:5+5*n,vel:cielo?'3 m, volar 18 m':mar?'1,5 m, nadar 18 m':'12 m, trepar 12 m',tam:1,carga:cielo?0:105,
      atq:[{n:'Golpe de bestia',b:mg.atq,dado:(cielo?'1d4+'+(3+s):mar?'1d6+'+(2+s):'1d8+'+(2+s)),tipo:cielo?'cortante':'contundente',x:'alcance 1,5 m'}]};}},
  familiar:{si:f=>f.rasgos.some(r=>fold(r.n)==='invocacion: pacto de la cadena'),da:()=>null}};   // la forma la elige la hoja: su perfil es el de la criatura
const companeros=f=>Object.entries(COMPAS).filter(([,c])=>c.si(f)).map(([id,c])=>({id,...(c.da(f)||{}),lleva:(f.mnt.find(m=>m.comp===id)||{}).id||''}));
/* Pone (o rehace, con todos sus PG) el compañero id en la ficha g; q: su perfil si no sale del nivel (el familiar). */
function ponCompa(g,id,q){
  const c=COMPAS[id],x=q||(c&&c.si(g)&&c.da(g));if(!x)return false;g.mnt=g.mnt.filter(m=>m.comp!==id);if(g.mnt.length>=MAX_MONTURAS)return false;
  g.mnt.push({id:'m'+Math.random().toString(36).slice(2,8),comp:id,tipo:'',nombre:txt(x.n,60),cap:pesoKg(x.carga),desc:'',ca:int(x.ca,0,40,10),pg:int(x.pg,1,9999,1),pgMax:int(x.pg,1,9999,1),vel:txt(x.vel,30),tam:int(x.tam,1,6,1),plazas:0,inv:[]});return true;}
function companeroLlevar(f,id,q){const g=copia(f);if(!COMPAS[id]||!COMPAS[id].si(g))return no('no_existe');const v=g.mnt.find(m=>m.comp===id);
  if(v&&v.inv.length)for(const i of v.inv)if(!monMeter(g.inventario,200,i,i.q))return no('demasiados');
  if(!ponCompa(g,id,id==='familiar'?q:null))return no('demasiados');return ok(copia(g));}
/* Al subir de nivel, su CA y sus PG máximos se ponen al día; los que ya no toca tener se van (y sueltan lo que llevaban). */
function sincCompas(g){
  for(const m of g.mnt.filter(x=>x.comp)){const c=COMPAS[m.comp];if(!c||!c.si(g)){for(const i of m.inv)monMeter(g.inventario,200,i,i.q);g.mnt=g.mnt.filter(x=>x!==m);continue;}
    const x=c.da(g);if(!x)continue;const lleno=m.pg>=m.pgMax;m.ca=x.ca;m.pgMax=x.pg;m.pg=lleno?x.pg:Math.min(m.pg,x.pg);}
}
/* Cañón sobrenatural: gasta su uso del descanso largo o, con lv, un espacio de conjuro; a nivel 15 se pueden tener dos y se crean los dos con la misma acción. */
function canonCrear(f,lv,ctx){
  let g=copia(f);const q=g.recursos.find(x=>x.a==='artifice:canon');if(!q||!COMPAS.canon.si(g))return no('no_existe');
  if(lv){const r=lanzar(g,lv,ctx);if(!r.ok)return r;g=copia(r.f);}else{if(q.uso>=q.max)return no('agotado');q.uso++;}
  if(!ponCompa(g,!g.mnt.some(m=>m.comp==='canon')||nivelClase(g,'artifice')<15?'canon':'canon_b'))return no('demasiados');
  return ok(anota(copia(g),ctx,'uso','Cañón sobrenatural'+(lv?' (espacio de nivel '+lv+')':'')));
}
/* ---- Pacto del filo: el arma de pacto ----  x: {id (un arma del inventario) | n (la que se conjura), tipo ('' = el suyo, necrótico, psíquico o radiante)}; el vínculo anterior se rompe */
function pactoArma(f,x){
  const g=copia(f);if(!g.rasgos.some(r=>fold(r.n)==='invocacion: pacto del filo'))return no('no_existe');
  const tipo=['necrótico','psíquico','radiante'].includes(x&&x.tipo)?x.tipo:'',ya=x&&x.id&&g.inventario.find(i=>i.id===x.id);
  for(const i of g.inventario.filter(i=>i.pac&&i!==ya))finObra(g,i);
  if(x&&x.id){if(!ya)return no('no_existe');ya.pac=1;ya.pacT=tipo;ya.eq=true;ya.ub='equipado';}
  else if(x&&txt(x.n,80)){if(g.inventario.length>=200)return no('demasiados');g.inventario.push({id:'i'+Math.random().toString(36).slice(2,8),n:txt(x.n,80),q:1,ub:'equipado',pac:1,pacT:tipo,tmp:1});}
  return ok(copia(g));   // sin id ni nombre: solo rompe el vínculo
}
/* Cambia una opción de clase elegida («Invocación: X», «Metamagia: X») por otra de su lista: el rasgo pasa a ser el nuevo, con su texto. */
/* Quita la dote que daba una lección: también lo que le quedaba por elegir y, si era Iniciado en la magia, su rasgo, su uso diario y sus conjuros. */
function doteFuera(g,n,fuera){
  const k=fold(n),i=g.dotes.map(d=>fold(d)===k||k==='iniciado en la magia'&&fold(d).startsWith(k+' (')).lastIndexOf(true);if(i<0)return;
  const d=g.dotes.splice(i,1)[0],p=DOTE_PEND.find(x=>fold(g.eleg[x]||'')===k);if(p){delete g.eleg[p];delete g.eleg[p+'l'];}
  const r=k==='iniciado en la magia'&&g.rasgos.find(x=>fold(x.n)===fold(d));if(!r)return;
  const c=/Trucos: ([^.]*)\..*?(?:Conjuro de nivel 1: ([^,]*),|$)/.exec(r.txt);if(c)for(const y of (c[1]+(c[2]?', '+c[2]:'')).split(', '))fuera.add(fold(y));
  g.rasgos=g.rasgos.filter(x=>x!==r);g.recursos=g.recursos.filter(x=>x.id!==r.r);
}
function opcionSustituir(f,et,sale,entra,d){
  const g=copia(f),i=g.rasgos.findIndex(r=>fold(r.n)===fold(et+': '+sale));entra=txt(entra,70);if(i<0)return no('no_existe');if(!entra)return no('vacio');
  const nm=txt(et+': '+entra,80);if(g.rasgos.some(r=>fold(r.n)===fold(nm)))return no('ya_esta');
  g.rasgos[i]={...g.rasgos[i],n:nm,txt:sinCtl(rasgoTxt(d||''),2000),r:''};
  const va=OPC_EF[opcClave(sale)],vi=OPC_EF[opcClave(entra)],fuera=new Set();
  if(va){for(const x of va.da||[])for(const [n] of x.l||[])fuera.add(fold(n));
    for(const p of va.pide||[])for(const k of p.n>1?Array.from({length:p.n},(_,j)=>p.guarda+(j+1)):[p.guarda]){const y=g.eleg[k];if(!y)continue;delete g.eleg[k];fuera.add(fold(y));}
    if(leccionDe(sale))doteFuera(g,leccionDe(sale),fuera);
    g.conjuros=g.conjuros.filter(n=>!(fuera.has(fold(n))&&g.magia.sp.includes(n)));}
  if(leccionDe(entra)&&g.dotes.length<30){g.dotes.push(leccionDe(entra));dotePend(g,leccionDe(entra));}
  if(vi)for(const x of vi.da||[])for(const [n,q] of x.l||[]){if(!g.conjuros.some(z=>fold(z)===fold(n)))g.conjuros.push(n);const c=g.conjuros.find(z=>fold(z)===fold(n));if(q)g.magia.niv[c]=q;if(!g.magia.sp.includes(c))g.magia.sp.push(c);}
  if(fold(et)==='infusion')for(const it of g.inventario.filter(z=>fold(z.imb||'')===fold(sale)))finObra(g,it);   // al dejar de conocer la infusión, desaparece del objeto
  if(fold(sale)==='pacto del filo')for(const it of g.inventario.filter(z=>z.pac))finObra(g,it);
  return ok(copia(g));}
/* Cambia el estilo de combate elegido por otro (guerrero, al subir de nivel). */
function estiloSustituir(f,sale,entra){const g=copia(f),i=g.dotes.findIndex(x=>fold(x)===fold(sale));if(i<0||!ESTILOS.includes(fold(sale)))return no('no_existe');if(!entra||g.dotes.some(x=>fold(x)===fold(entra)))return no('ya_esta');g.dotes[i]=txt(entra,60);for(const k of ESTILO_DEC)delete g.dec[k];return ok(copia(g));}
function conjuroNivel(f,n,lv){const g=copia(f);if(!g.conjuros.includes(n))return no('no_existe');lv=int(lv,0,9);if(lv)g.magia.niv[n]=lv;else delete g.magia.niv[n];return ok(g);}
/* datos (opcional): los de las clases; con ellos no deja preparar más de los que permite la clase. */
function conjuroPreparar(f,n,si,datos){const g=copia(f);if(!g.conjuros.includes(n))return no('no_existe');if(g.magia.sp.includes(n))return ok(g);
  if(si&&datos&&!g.magia.prep.includes(n)){const q=preparadosCupo(g,datos);if(q&&q.hay>=q.n)return no('sin_cupo_prep');}   // un siempre preparado no se des/marca
  g.magia.prep=g.conjuros.filter(c=>c===n?!!si:g.magia.prep.includes(c));return ok(g);}
/* Listas libres: defensas (estados, res, inm, vul) y otras (idiomas, armas, armaduras, herramientas). */
function listaDe(f,campo,k){const t=campo==='defensas'?DEFS:campo==='otras'?OTRAS:null;return t&&t.includes(k)?f[campo][k]:null;}
function listaAnadir(f,campo,k,v){const g=copia(f),l=listaDe(g,campo,k);if(!l)return no('no_existe');v=txt(v,campo==='defensas'?40:60);if(!v)return no('vacio');
  if(l.some(x=>x.toLowerCase()===v.toLowerCase()))return ok(g);if(l.length>=(campo==='defensas'?30:40))return no('demasiados');l.push(v);return ok(g);}
function listaQuitar(f,campo,k,v){const g=copia(f),l=listaDe(g,campo,k);if(!l)return no('no_existe');g[campo][k]=l.filter(x=>x!==v);return ok(g);}
const HAB_ES={fue:'Fuerza',des:'Destreza',con:'Constitución',int:'Inteligencia',sab:'Sabiduría',car:'Carisma'};
/* La ficha con la forma de la tarjeta de combate (la que ya sabe pintar el panel de turno): PG, CA, iniciativa, salvaciones y conjuros.
   Es una proyección de solo lectura; lo que cambia en combate vuelve a la ficha con fijarPG, fijarEspacios y lanzar. */
function comoCombatiente(f){
  const e=espacios(f),first=f.niveles[0]?CLASES[f.niveles[0].c]:null,saves=first?first.sv:[],pb=prof(f);
  const mg=magia(f),hab=mg?mg.hab:'';
  const slots=e.slots.slice(),usados=f.slotsUsados.slice();
  if(e.pact){const i=e.pact.nivel-1;slots[i]+=e.pact.n;usados[i]+=f.pactUsados;}
  const lanza=e.nivelCaster>0||!!e.pact||f.conjuros.length>0;
  const o={id:f.id,fid:f.id,n:f.nombre,hp:hpMax(f),cur:f.hp,temp:f.temp,ac:f.ca,in:iniciativa(f),sp:velTxt(f),pp:pasiva(f,'percepcion'),
    ab:AB.map(a=>f.car[a]),sv:AB.map(a=>salvBonus(f,a)),esp:f.especie,tf:f.trasfondo};
  const hs=HABIL.filter(([h])=>f.habil[h]).map(([h])=>HAB_NOM[h]+' '+(habBonus(f,h)>=0?'+':'')+habBonus(f,h));if(hs.length)o.sk=hs.join(', ');
  const D=k=>f.defensas[k].join(', ');if(f.defensas.vul.length)o.vu=D('vul');if(f.defensas.res.length)o.re=D('res');if(f.defensas.inm.length)o.im=D('inm');
  {const se=visTxt(visDe(f));if(se)o.se=se;if(f.vis)o.vis={...f.vis};}   // se: los sentidos que valen, como los de una criatura; vis: solo lo puesto a mano (manda sobre el texto)
  if(f.otras.idiomas.length)o.la=f.otras.idiomas.join(', ');
  if(f.ataques.length)o.a=f.ataques.map(a=>[a.n,'Ataque: '+(a.b>=0?'+':'')+a.b+(a.dano?'. Impacto: '+a.dano+(a.tipo?' de daño '+a.tipo:''):'')+(a.nota?'. '+a.nota:'')]);
  if(lanza)o.spc={ab:hab?HAB_ES[hab]:'',dc:mg?mg.cd:null,atk:mg?mg.atq:null,slots,used:usados,list:f.conjuros.slice(),nv:nivel(f),mod:hab?mod(f.car[hab]):0,...(trucosMas(f).length?{trucos:trucosMas(f)}:{})};
  return o;
}
/* Un personaje se UNE a una campaña (o a un one-shot) SIN copiarse, y solo puede estar en una a la vez.
   cid = {l: id local de la campaña, r: uuid remoto si lo tiene} o un id suelto (local o remoto). Una ficha antigua de campaña sin campanaR
   sigue unida a su campaña por el id local. */
const cidDe=c=>c&&typeof c==='object'?{l:txt(c.l,40),r:txt(c.r,60)}:{l:txt(c,40),r:txt(c,60)};
function enCampana(f,cid){
  if(!f||f.origen!=='campana')return false;
  const {l,r}=cidDe(cid);
  return !!((l&&f.campana===l)||(r&&f.campanaR===r));
}
/* Unir: MUEVE la ficha a la campaña (mismo id, mismo progreso, sin copia). Si ya está en esa campaña, no cambia nada.
   Falla si está unida a otra: primero hay que quitarla de ella. ctx: {jugador, nombreCampana, quien, ahora}. */
function unir(f,cid,ctx){
  if(!f)return no('no_existe');
  const {l,r}=cid&&typeof cid==='object'?cidDe(cid):{l:txt(cid,40),r:''};if(!l&&!r)return no('sin_campana');   // un id suelto se toma como el local
  if(enCampana(f,{l,r}))return ok(copia(f));
  if(f.origen==='campana'&&(f.campana||f.campanaR))return {ok:false,error:'otra_campana',msg:'Este personaje ya está en otra campaña: quítalo de ella antes de unirlo a esta'};
  const g=norm({...JSON.parse(JSON.stringify(f)),origen:'campana',campana:l,campanaR:r,base:'',jugador:(ctx&&ctx.jugador)||f.jugador,estado:'activo',dm:[],pendientes:[]});
  return g?ok(anota(g,ctx,'entra',txt(ctx&&ctx.nombreCampana,60))):no('ficha');
}
/* Quitar: la ficha vuelve a ser libre con su id y su progreso. Las notas del máster y los cambios propuestos son de la campaña y no la acompañan.
   (Que lo quite el jugador se marca «retirado» en el servidor; aquí solo cambia la ficha.) */
function quitar(f,ctx){
  if(!f)return no('no_existe');
  if(f.origen!=='campana')return no('solo_campana');
  const g=norm({...JSON.parse(JSON.stringify(f)),origen:'libre',campana:'',campanaR:'',base:'',jugador:'',estado:'activo',dm:[],pendientes:[]});
  return g?ok(anota(g,ctx,'sale',txt(ctx&&ctx.nombreCampana,60))):no('ficha');
}
/* Estado de una copia de campaña: activo, caído (murió: se conserva con su historial) o retirado (el jugador lo deja). */
function cambiarEstado(f,estado,ctx){
  if(f.origen!=='campana')return no('solo_campana');
  if(!['activo','caido','retirado'].includes(estado))return no('estado_invalido');
  const g=copia(f);g.estado=estado;return ok(anota(g,ctx,'estado',estado));
}
/* Sustituir: el jugador pasa a llevar otro personaje de la campaña. El anterior queda como caído (o retirado) y el nuevo como activo. */
function sustituir(lista,idViejo,idNuevo,estadoViejo,ctx){
  const v=lista.find(x=>x.id===idViejo),n=lista.find(x=>x.id===idNuevo);
  if(!v||!n)return no('no_existe');if(v.id===n.id)return no('mismo');
  const r1=cambiarEstado(v,estadoViejo==='retirado'?'retirado':'caido',ctx);if(!r1.ok)return r1;
  const r2=cambiarEstado(n,'activo',ctx);if(!r2.ok)return r2;
  const n2=copia(r2.f);n2.jugador=v.jugador;
  return {ok:true,lista:lista.map(x=>x.id===v.id?r1.f:x.id===n.id?n2:x)};
}
return {trucosMas,opcionalesDe,opcionalesLibres,opcionalPoner,opcionalQuitar,OPCIONAL,armaPropia,periciaCambiar,doteElegir,espPide,ESTILO_DEC,sinEspacio,INFUS,RESIST_INF,PARTES,ELIXIRES,infusiones,imbuirCupo,imbuirEn,imbuir,imbuirFin,elixirCrear,almacenar,companeros,companeroLlevar,canonCrear,pactoArma,ORDENES,ESTILO_TRUCOS,DEC_GUARDA,trasfondoHab,claseFalta,preparadosCupo,listasNivel,pideOpciones,pideDoteOrigen,elegir,estadoPago,armaCompetente,conjuroCambiarPrep,conjuroCambiarElegido,opcionSustituir,estiloSustituir,conjuroDados,conjuroNiveles,visNorm,visAuto,visDe,visTxt,monturaVis,monturaVisAuto,fijarPGMontura,MONTURAS,MAX_MONTURAS,monturaCarga,monturaAnadir,monturaEditar,monturaQuitar,monturaImg,monturaPasar,carga,sintonia,prepFormula,conSubclases,conjurosExtra,listasExtra,oroTotal,invUbicar,invPeso,pesoKg,desdeRoliando,conflictos,HAB_NOM,HABIL,PERS,OTRAS,DEFS,salvas,salvBonus,habBonus,pasiva,magia,habilidadSet,salvacionSet,ataqueAnadir,ataqueQuitar,rasgoAnadir,rasgoQuitar,retratoSet,retratoActual,conjuroNivel,conjuroPreparar,listaAnadir,listaQuitar,cambiar,vista,resolver,resolverTodos,retirar,invAnadir,invQuitar,invMarcar,invUsar,invRecargar,invCantidad,invContenido,maestriaCupo,maestriaSet,maestriaCambiar,sincDiario,libroEscribir,libroBorrar,tienePluma,MAX_LIBROS,MAX_ENT_LIBRO,MAX_X_LIBRO,MAX_TEXTO_LIBROS,invGuardar,decisiones,decisionCerrar,trucoLinaje,conjuroSustituir,normPoliticas,POLITICAS_DEFECTO,POLITICAS,GRUPO_DE,MON,unir,quitar,enCampana,cambiarEstado,sustituir,fijarPG,fijarEspacios,lanzar,conjuroAnadir,conjuroQuitar,comoCombatiente,AB,XP,CLASES,dmAnotar,dmQuitar,devolverSlot,devolverPact,devolverRecurso,nuevoRecurso,quitarRecurso,recursosClase,sincRecursos,rasgosNivel,daFaltan,recEspacios,recuperarEspacios,cambioOpciones,intercambiar,conjurosFaltan,decOpcion,opcionCambiar,REC_ESP,iniciativa,velTxt,penTir,penVel,nivelDa,nivelFalta,subirNivel,doteLeer,doteOk,doteDa,dotesElegibles,formaValida,formasTope,formasCupo,formaAnadir,formaSustituir,crNum,vdTxt,espItems,sincEspecie,efectosClase,derivados,equipado,statblock,activar,desactivar,norm,mod,nivel,nivelClase,prof,clases,hpMax,dg,espacios,nivelConjMax,conjuroTope,dano,curar,salvMuerte,muerto,revivir,notaMuerte,temporales,usarSlot,usarPact,usarRecurso,descansoCorto,descansoLargo,puedeSubir,conceder,subir,bajar,editar,exportar,importar};
})();
