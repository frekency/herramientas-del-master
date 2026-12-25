import './modulos-pantalla.js';
import {$,esc,ic} from '../nucleo/utilidades-iniciales.js';
import {IMG_TYPES} from './bestiario-datos.js';
import {initCriaturas} from '../combate/estado-combate.js';
import {rich} from './ficha-criatura.js';
import {renderBest} from './bestiario.js';
import {fillCompDL,htmlTxt} from './compendio-dar.js';
import {activeMods,imgKey,mods,modTable,TOKC} from './modulos.js';
import {fold,pgNum} from './conjuros-datos.js';
import {TABLES,tbMake} from './tablas.js';
import {pendBar,revBar} from './modulos-pantalla.js';
import {GK,gkBusca,gkCintas,gkGrupo,gkIni,gkMarcadas,gkRepinta,gkSep,gkTab,gkTrasLista,gkTxtF,gkTxtO} from './compendio-libros.js';
import {renderHome} from '../nucleo/paginas.js';
import {curView,fichaHref,goA,hvGo,hvKey} from './compendio-rutas.js';
import {esJug,modVeJug,refreshCompView} from '../nucleo/jugador.js';
import {Indice} from '../nucleo/paleta-comandos.js';
import {cambiosPuerta,pjCargado,pjEdit,pjSel,pjSyncRec} from '../personajes/personajes-motor.js';
import {pjCfg,pjCfgSet,pjRender} from '../personajes/personajes.js';
import {ruleLinks,ruleSum} from './reglas.js';
import {IT_NEW} from './crear-contenido.js';
import {modPesoMio,modsMios} from './modulo-campana.js';
import {mcCompartidos} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
/* ---------- compendio: objetos, dotes, clases, especies y trasfondos ---------- */
// Lo que traigan los módulos activos. Como en conjuros, una entrada de un módulo sustituye a la de otro con el mismo nombre.
let CM_RES=[];
let cmTab='objetos';
const CM_TABS=[['objetos','Objetos','objeto','objetos'],['dotes','Dotes','dote','dotes'],['clases','Clases','clase','clases'],['subclases','Subclases','subclase','subclases'],['rasgos','Rasgos de clase','rasgo','rasgos'],['especies','Especies','especie','especies'],['trasfondos','Trasfondos','trasfondo','trasfondos'],['reglas','Reglas','regla','reglas'],['tablas','Tablas aleatorias','tabla aleatoria','tablas aleatorias']];
/* ---------- Libros del compendio (fase 3, tanda C1): el motor por configuración ----------
   Un objeto por apartado (los 12 de CTABS): añadir un libro es añadir un objeto aquí y, para su aspecto, sus tokens --gk-* bajo
   [data-gklibro="…"] en el CSS («Libros del compendio (C1)»). Solo presentación: los datos salen de compList, las columnas de CM_COLS y los
   filtros de cmFilters, como siempre. Campos:
   - vista: la vista que lo sirve. Son libro los de las vistas de GK_VISTAS: #view-compendio (C1), #view-conjuros (C2), #view-criaturas
     (C3, el Bestiario) y #view-armas (C4, la Armería), las tres últimas con la misma carcasa alrededor de sus nodos; y, en la tanda C5,
     #view-referencia y #view-homebrew (libros que no son apartados de CTABS: sus claves no están en CTABS ni en CM_TABS).
   - titulo (cabecera, lomo y portadilla), rotulo (línea pequeña de arriba), fam (familia, como los lomos de la portada: bestiario, conjuros,
     arsenal, heroes, reglas) e ic (emblema: un icono de la app).
   - busca: ejemplo del buscador (#cm-q). filtros: nombre accesible de #cm-f1 y #cm-f2 (sus opciones siguen en cmFilters).
   - ver: columnas de CM_COLS que salen como dato breve a la derecha de cada fila del índice (el resto siguen en la fila, ocultas).
   - orden: 'nombre' (el índice lleva cabeceras de letra), 'clase' (el orden de compList, por clase, con cabeceras de clase) o 'categoria'
     (Referencia, C5: por las categorías de QR_SECS, con cabeceras de categoría).
   - ruta (C5): la de los libros que no cuelgan de #compendio (Referencia y Homebrew); sus entradas son <ruta>/<slug> (fichaHref).
   - nom: de dónde sale la inicial para las cintas A–Z (por defecto, el nombre). cintas: colores de tela de las cintas de letras (texto
     blanco ≥ 5:1). */
const LIBROS_CM={
  criaturas:{vista:'criaturas',titulo:'Bestiario',rotulo:'Compendio · criaturas',fam:'bestiario',ic:'claw',busca:'Buscar (también en inglés o por tipo): lobo…',orden:'nombre',cintas:['#7a2e14','#55561c','#6b3a14','#3a4a2c']},
  conjuros:{vista:'conjuros',titulo:'Libro de conjuros',rotulo:'Compendio · conjuros',fam:'conjuros',ic:'sparkle',busca:'Buscar (también en inglés): bola de fuego…',orden:'nombre',cintas:['#3a3590','#2e5f8a','#4f4577','#5a2f6a']},
  objetos:{vista:'compendio',titulo:'Arsenal y tesoros',rotulo:'Compendio · objetos',fam:'arsenal',ic:'bag',busca:'Buscar: espada, poción, anillo…',filtros:['Categoría de objeto','Rareza'],ver:['Tipo','Rareza'],orden:'nombre',cintas:['#7a1d26','#7a4a0e','#5c3a12','#6b2a3a']},
  dotes:{vista:'compendio',titulo:'Libro de las dotes',rotulo:'Libro de los héroes · dotes',fam:'heroes',ic:'star',busca:'Buscar: alerta, duro de pelar…',filtros:['Categoría'],ver:['Categoría'],orden:'nombre',cintas:['#5a2f6a','#4a2f4f','#6a3d78','#4f4577']},
  clases:{vista:'compendio',titulo:'Libro de las clases',rotulo:'Libro de los héroes · clases',fam:'heroes',ic:'shield',busca:'Buscar: guerrero, mago…',ver:['Dado de golpe'],orden:'nombre',cintas:['#7a4a0e','#574818','#5a4a12','#5c3a12']},
  subclases:{vista:'compendio',titulo:'Libro de las subclases',rotulo:'Libro de los héroes · subclases',fam:'heroes',ic:'shield',busca:'Buscar: campeón, escuela…',filtros:['Clase'],ver:['Clase'],orden:'clase',nom:x=>x.sub||x.base||x.n,cintas:['#3a4a26','#4d5a14','#3d5a1e','#5a4a12']},
  rasgos:{vista:'compendio',titulo:'Rasgos de clase',rotulo:'Libro de los héroes · rasgos',fam:'heroes',ic:'bolt',busca:'Buscar: ataque furtivo, furia…',filtros:['Clase','Tipo de rasgo'],ver:['Nivel'],orden:'clase',nom:x=>x.base||x.n,cintas:['#7a3a1a','#5a3424','#8e2a2a','#6b2a3a']},
  especies:{vista:'compendio',titulo:'Libro de las especies',rotulo:'Libro de los héroes · especies',fam:'heroes',ic:'people',busca:'Buscar: elfo, enano…',ver:['Tamaño'],orden:'nombre',cintas:['#24394a','#1d4a75','#2f5a6e','#1d5e66']},
  trasfondos:{vista:'compendio',titulo:'Libro de los trasfondos',rotulo:'Libro de los héroes · trasfondos',fam:'heroes',ic:'scroll',busca:'Buscar: acólito, soldado…',ver:['Dote'],orden:'nombre',cintas:['#574818','#7a4a0e','#5a4a12','#8a5a10']},
  reglas:{vista:'compendio',titulo:'Libro de reglas',rotulo:'Compendio · reglas',fam:'reglas',ic:'book',busca:'Buscar: ventaja, descanso, cobertura…',filtros:['Categoría'],ver:['Categoría'],orden:'nombre',cintas:['#1d4a75','#3b4f6b','#2f5a6e','#4a4458']},
  armas:{vista:'armas',titulo:'Armería',rotulo:'Compendio · armas',fam:'arsenal',ic:'sword',busca:'Buscar: espada, ligera, derribar…',orden:'nombre',cintas:['#36465a','#6b2a2a','#3d4f45','#4a4458']},
  tablas:{vista:'compendio',titulo:'Tablas aleatorias',rotulo:'Compendio · tablas',fam:'tablas',ic:'d20',busca:'Buscar: bagatelas, encuentros…',filtros:['Categoría'],ver:['Dado'],orden:'nombre',cintas:['#5a5a1c','#6b4a14','#3f5a2a','#6a3a2a'],
    donde:'entre las tuyas y las de tus módulos',ayuda:'Elige una en el índice para tirarla o editarla, o crea otra con «+ Nueva tabla».',vacio:'Crea la primera con «+ Nueva tabla» o activa un módulo.'},   // D8: la herramienta de Tablas vive aquí
  // Tanda C5: Referencia y Homebrew no son apartados de CTABS: son libros con su vista y su ruta (#referencia/<regla>, #homebrew/<regla>; ver
  // fichaHref). ap: su nombre en «Cambiar de libro»; donde, ayuda y vacio: lo que dice la portadilla (por defecto, los módulos activos)
  referencia:{vista:'referencia',ruta:'#referencia',ap:'Referencia rápida',titulo:'Referencia rápida',rotulo:'Compendio · referencia',fam:'referencia',ic:'list',busca:'Buscar: agarrado, cobertura, descanso…',filtros:['Categoría'],orden:'categoria',cintas:['#1d5560','#2c4a6b','#5a3a2a','#34505a']},
  homebrew:{vista:'homebrew',ruta:'#homebrew',ap:'Homebrew',titulo:'Reglas de la casa',rotulo:'Homebrew · tus reglas',fam:'homebrew',ic:'tool',busca:'Buscar en tus reglas',filtros:['Categoría'],orden:'nombre',cintas:['#6b1f3a','#5a2f5a','#7a3a2a','#3a3a5a'],
    donde:'en Mi contenido',ayuda:'Elige una en el índice para leerla, activarla en esta campaña o llevarla a la Referencia rápida.',vacio:'Pulsa «+» para crear la primera.'}
};
const OBJ_KIND={magico:'Objetos mágicos',arma:'Armas',armadura:'Armaduras',herramienta:'Herramientas',equipo:'Equipo de aventurero',libro:'Libros',contenedor:'Contenedores'};
const RARITY=['común','infrecuente','raro','muy raro','legendario','artefacto'];
const RAR_EN={'very rare':'muy raro',uncommon:'infrecuente',common:'comun',rare:'raro',legendary:'legendario',artifact:'artefacto',
  'tres rare':'muy raro','peu courant':'infrecuente',courant:'comun',legendaire:'legendario',artefact:'artefacto',
  'sehr selten':'muy raro',ungewohnlich:'infrecuente',gewohnlich:'comun',selten:'raro',legendar:'legendario',artefakt:'artefacto',
  'molto rar':'muy raro','non comune':'infrecuente',comune:'comun',leggendari:'legendario',manufatto:'artefacto','rarita variabile':'variable'};
const rarKey=r=>{let f=fold(r);for(const[e,k]of Object.entries(RAR_EN))if(f.startsWith(e)){f=k;break;}f=f.replace(/a\b/g,'o');return RARITY.find(k=>f.startsWith(fold(k)))||(f?'variable':'');};
function refreshCompData(){   // el contenido de los módulos ha cambiado: recursos de clase de las fichas y pantallas que lo muestran
  try{if(pjCargado&&pjSyncRec())cambiosPuerta().aplicar({yaPuesto:true,origen:'hoja',efectos:['arreglo','persistir','mesa']});}catch{}
  try{fillCompDL();}catch{}
  try{refreshCompView();}catch{}
  try{renderHome();}catch{}
  try{if(pjEdit==='new'||(pjSel&&curView()==='personajes'))pjRender();}catch{}
  try{if(curView()==='referencia')gkRepinta('referencia');}catch{}
  try{if(!$('#bestmodal').hidden)renderBest();}catch{}
  try{initCriaturas();}catch{}
}
/* Reglas homebrew por campaña: sin ajuste guardado valen todas; con ajuste, solo las marcadas (en la configuración de la campaña, que viaja con ella). */
/* Reglas homebrew que el máster tiene activas en la campaña: el jugador recibe una copia de solo lectura (clave camp-homebrew-v1). */
const HBKEY='camp-homebrew-v1';
function hbcLoad(){try{const l=JSON.parse(Store.get(HBKEY)||'[]');return Array.isArray(l)?l.filter(x=>x&&typeof x.id==='string'&&typeof x.n==='string'&&typeof x.d==='string').slice(0,300):[];}catch{return [];}}
function hbcSave(l){try{Store.set(HBKEY,JSON.stringify(l));}catch{}try{Indice.invalida();}catch{}}
const hbSlug=n=>'hb:'+String(n).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70);
function hbOn(n){const l=pjCfg().hbOn;return !Array.isArray(l)||l.some(k=>fold(k)===fold(n));}
function hbSet(n,on){
  const mine=modsMios().flatMap(m=>m.reglas||[]).map(x=>x.n);let l=Array.isArray(pjCfg().hbOn)?pjCfg().hbOn.slice():mine;
  l=l.filter(k=>fold(k)!==fold(n));if(on)l.push(n);pjCfgSet({hbOn:l});
}
const compMods=()=>[...activeMods().filter(modVeJug),...mcCompartidos()].sort((a,b)=>modPesoMio(a)-modPesoMio(b));   // los módulos que cuentan ahora, los propios al final (mandan)
function compList(tab,todas){
  if(tab==='subclases')return compList('rasgos',todas).filter(x=>x.tipo==='Subclase').sort((a,b)=>fold(a.cls).localeCompare(fold(b.cls))||fold(a.sub||a.n).localeCompare(fold(b.sub||b.n)));   // vista de los rasgos de tipo Subclase
  const camp=tab==='reglas'&&!todas?hbcLoad().map(x=>({n:String(x.n),cat:String(x.cat||'Homebrew'),tag:String(x.tag||''),d:String(x.d).slice(0,20000),ref:x.ref!==false,_src:'Homebrew de la campaña',_full:'Homebrew de la campaña',_camp:true})):[];
  const hbt=tab==='tablas'&&!todas?TABLES.map(tb=>({n:tb.n,cat:TablasCat.nombre(tb),_src:'Homebrew',_full:'Homebrew (tus tablas)',_camp:true,_hbt:tb})):[];
  const mod=compMods().flatMap(md=>(md[tab]||[]).filter(x=>x&&x.n).map(x=>({...x,n:String(x.n),...(tab==='tablas'?{cat:TablasCat.nombre(x)}:null),_src:md.ab||md.n,_full:`${md.n}${pgNum(x.pg)?`, p. ${pgNum(x.pg)}`:''}`,_book:md.n,_mid:md.id,_mine:!!modPesoMio(md),img:IMG_TYPES.includes(tab)?(x.img||TOKC.get(imgKey(md,tab,x))):undefined})));   // un módulo nunca se pinta como HTML de confianza
  // mismo nombre en varias fuentes: gana lo revisado (o lo propio); lo pendiente no pisa a lo anterior y solo le añade su etiqueta
  const imgDe=new Map();for(const x of mod)if(x.img&&!imgDe.has(fold(x.n)))imgDe.set(fold(x.n),x.img);   // la ilustración de un módulo no se pierde si manda la ficha de otro módulo
  const by=new Map();for(const x of [...mod,...camp,...hbt]){const k=fold(x.n),e=by.get(k);
    if(!e||x._camp||!x.pend){if(e&&e._src!==x._src)x._also=[...new Set([...(x._also||[]),...(e._also||[]),e._src])].filter(a=>a!==x._src);by.set(k,x);}
    else if(e._src!==x._src)e._also=[...new Set([...(e._also||[]),x._src])];}
  return [...by.values()].map(x=>x.img||!imgDe.has(fold(x.n))?x:{...x,img:imgDe.get(fold(x.n))}).filter(x=>!(esJug()&&tab==='objetos'&&x.k==='magico')).filter(x=>tab!=='reglas'||todas||!x._mine||(Store.campaigns.rol()!=='jugador'&&hbOn(x.n))).sort(tab==='rasgos'?(a,b)=>a.cls.localeCompare(b.cls,'es')||(a.sub?1:0)-(b.sub?1:0)||(a.nv??99)-(b.nv??99)||a.n.localeCompare(b.n,'es'):(a,b)=>a.n.localeCompare(b.n,'es'));
}
const cmTxt=v=>esc(String(v??''));
const CM_COLS={
  objetos:[['Nombre',x=>cmTxt(x.n)+goA(cmTab,x.n)],['Tipo',x=>cmTxt(x.t||OBJ_KIND[x.k]||'')],['Rareza',x=>{const f=fold(x.r),k=/muy rar|very rare/.test(f)?'vr':/infrecuente|uncommon/.test(f)?'u':/legendar/.test(f)?'l':/artefact|artifact/.test(f)?'a':/\brar|\brare/.test(f)?'r':/comun|common/.test(f)?'c':'';return k?'<span class="rar rar-'+k+'">'+cmTxt(x.r)+'</span>':cmTxt(x.r||'');}],['Sint.',x=>x.s?'<span class="yes" title="Requiere sintonización">✓</span>':'<span class="no" aria-label="No">–</span>','c'],['Precio',x=>cmTxt(x.precio||'')]],
  dotes:[['Nombre',x=>cmTxt(x.n)+goA(cmTab,x.n)],['Categoría',x=>cmTxt(x.cat||'')],['Requisitos',x=>cmTxt(x.req||'—')]],
  clases:[['Nombre',x=>cmTxt(x.n)+goA(cmTab,x.n)],['Dado de golpe',x=>cmTxt((x.info?.['Dado de puntos de golpe']||x.dado||'').replace(/ (por nivel|per ).*/i,''))],['Característica principal',x=>cmTxt(x.info?.['Característica principal']||x.principal||'')],['Salvaciones',x=>cmTxt(x.info?.['Competencias en tiradas de salvación']||x.salvaciones||'')],['Subclases',x=>cmTxt((x.sub||[]).join(', '))]],
  subclases:[['Subclase',x=>cmTxt(x.sub||x.base||x.n)+goA(cmTab,x.n)],['Clase',x=>cmTxt(x.cls||'')],['Rasgos',x=>cmTxt(subRasgosN(x)||'—')]],
  rasgos:[['Nombre',x=>cmTxt(x.base||x.n)+goA(cmTab,x.n)],['Clase',x=>cmTxt(x.cls+(x.sub?': '+x.sub:''))],['Nivel',x=>cmTxt(x.nv??'—')],['Tipo',x=>cmTxt(x.tipo||'')]],
  especies:[['Nombre',x=>cmTxt(x.n)+goA(cmTab,x.n)],['Tamaño',x=>cmTxt(String(x.tam||'').replace(/\s*\(.*?\)/g,''))],['Velocidad',x=>cmTxt(x.vel||'')]],
  trasfondos:[['Nombre',x=>cmTxt(x.n)+goA(cmTab,x.n)],['Características',x=>cmTxt(x.car||'')],['Dote',x=>cmTxt(x.dote||'')],['Habilidades',x=>cmTxt(x.hab||'')]],
  tablas:[['Nombre',x=>cmTxt(x.n)+(x._camp?' <span class="hbtag">Homebrew</span>':'')+goA(cmTab,x.n)],['Categoría',x=>cmTxt(x.cat||'')],['Dado',x=>'d'+cmTb(x).rows],['Columnas',x=>cmTb(x).cols.map(c=>cmTxt(c.n)).join(', ')]],
  reglas:[['Nombre',x=>cmTxt(x.n)+(x._mine||x._camp?' <span class="hbtag">Homebrew</span>':'')+goA(cmTab,x.n)],['Categoría',x=>cmTxt(x.cat||'')],['Resumen',x=>cmTxt(ruleSum(x))]]
};
function cmFilters(list){
  const f1=$('#cm-f1'),f2=$('#cm-f2'),fu=$('#cm-fu'),keep=(sel,html)=>{const v=sel.value;sel.innerHTML=html;sel.value=[...sel.options].some(o=>o.value===v)?v:'';};
  f1.hidden=f2.hidden=true;
  if(cmTab==='objetos'){f1.hidden=f2.hidden=false;
    keep(f1,'<option value="">Cualquier categoría</option>'+Object.entries(OBJ_KIND).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')+'<option value="otro">Otros</option>');
    keep(f2,'<option value="">Cualquier rareza</option>'+[...RARITY,'variable'].map(k=>`<option value="${k}">${k[0].toUpperCase()+k.slice(1)}</option>`).join(''));}
  if(cmTab==='dotes'||cmTab==='reglas'||cmTab==='tablas'){f1.hidden=false;const cats=[...new Set(list.map(x=>x.cat).filter(Boolean))].sort((a,b)=>a.localeCompare(b,LANG));keep(f1,'<option value="">Cualquier categoría</option>'+cats.map(c=>`<option>${esc(c)}</option>`).join(''));}
  if(cmTab==='subclases'){f1.hidden=false;keep(f1,'<option value="">Cualquier clase</option>'+[...new Set(list.map(x=>x.cls).filter(Boolean))].sort((a,b)=>a.localeCompare(b,LANG)).map(c=>`<option>${esc(c)}</option>`).join(''));}
  if(cmTab==='rasgos'){f1.hidden=f2.hidden=false;
    keep(f1,'<option value="">Cualquier clase</option>'+[...new Set(list.map(x=>x.cls).filter(Boolean))].sort((a,b)=>a.localeCompare(b,LANG)).map(c=>`<option>${esc(c)}</option>`).join(''));
    keep(f2,'<option value="">Cualquier tipo</option>'+[...new Set(list.map(x=>x.tipo).filter(Boolean))].map(c=>`<option>${esc(c)}</option>`).join(''));}
  const srcs=[...new Set(list.flatMap(x=>[x._src,...(x._also||[])]))];
  const nom=new Map(mods().list.map(m=>[m.ab||m.n,m.n]));
  keep(fu,'<option value="">Todos los módulos</option>'+srcs.map(s=>`<option value="${esc(s)}">${esc(nom.get(s)&&nom.get(s)!==s?s+' · '+nom.get(s):s)}</option>`).join(''));
}
/* La lista del apartado (compList ya fusionada y sin lo que no toca) se guarda en CM_ALL: al teclear, elegir un filtro o una cinta de letra
   se vuelve a usar (renderCompendio(true)) en vez de fusionar otra vez los módulos; se rehace al cambiar de apartado, al volver a la vista o
   cuando cambian los módulos (refreshCompView, Indice.invalida). Busca por el nombre y por el nombre en inglés (en), ya normalizados una vez
   (cmNomF); y, desde C6, el texto completo detrás (gkBusca). Con el libro (gk), además filtra por la cinta de letra y pinta cabeceras de letra o clase. */
let CM_ALL=null,CM_ALL_TAB='';
const CM_NOMF=new Map();
const cmNomF=n=>{let f=CM_NOMF.get(n);if(f===undefined){f=fold(n);CM_NOMF.set(n,f);}return f;};
function renderCompendio(reusa){
  const all=reusa===true&&CM_ALL&&CM_ALL_TAB===cmTab?CM_ALL:compList(cmTab).filter(x=>(cmTab!=='tablas'||!(x.rel&&x.rel.n))&&(cmTab!=='rasgos'||x.tipo!=='Subclase'));   // las tablas que son parte de un objeto o rasgo salen en su ficha, no aquí
  if(all!==CM_ALL)CM_SUBN=null;   // lista nueva: los recuentos de rasgos de Subclases se rehacen (C6)
  CM_ALL=all;CM_ALL_TAB=cmTab;
  const gk=gkTab(cmTab)?LIBROS_CM[cmTab]:null,fl=(LIBROS_CM[cmTab]||{}).filtros||[];
  if(gk)GK.tab=cmTab;   // el libro que se ve (gkX): este, no el de conjuros
  cmFilters(all);
  $('#cm-f1').setAttribute('aria-label',fl[0]||'Filtro');$('#cm-f2').setAttribute('aria-label',fl[1]||'Filtro');
  for(const [id,t] of [['cm-f1',fl[0]],['cm-f2',fl[1]]]){const s=$('#'+id),e=document.querySelector(`[data-gkfl="${id}"]`);if(e){e.textContent=t||'Filtro';e.parentElement.hidden=s.hidden;}}   // etiqueta visible del panel de filtros
  const nuevo=cmTab==='tablas'?'+ Nueva tabla':IT_NEW[cmTab];   // D8: en Tablas, «+ Nueva tabla» abre el borrador (tbnew) en vez del editor de objetos
  $('#cm-new').title=nuevo||'';$('#cm-new').dataset.act=cmTab==='tablas'?'tbnew':'itnew';
  if(gk)gkCintas(all,gk);
  const q=fold($('#cm-q').value),f1=$('#cm-f1').value,f2=$('#cm-f2').value,fu=$('#cm-fu').value,le=gk&&GK.letra,mk=gk&&gkMarcadas(cmTab);
  const fil=all.filter(x=>(!le||gkIni(gk,x)===le)&&(!mk||mk(x))&&(!fu||x._src===fu||(x._also||[]).includes(fu))
    &&(cmTab!=='objetos'||((!f1||(f1==='otro'?!OBJ_KIND[x.k]:x.k===f1))&&(!f2||rarKey(x.r)===f2)))
    &&(!['dotes','reglas','tablas'].includes(cmTab)||!f1||x.cat===f1)
    &&(cmTab!=='rasgos'||((!f1||x.cls===f1)&&(!f2||x.tipo===f2)))&&(cmTab!=='subclases'||!f1||x.cls===f1));
  // C6: primero las que coinciden por el nombre o el nombre en inglés y, detrás, las que solo lo dicen en el texto (en las tablas, sus celdas)
  const bus=gkBusca(fil,q,x=>cmNomF(x.n).includes(q)||(!!x.en&&cmNomF(String(x.en)).includes(q)),cmTab==='tablas'?x=>gkTxtO(x.columnas||x,()=>[x.cat,cmTb(x).cols.map(c=>c.n),Object.values(cmTb(x).cells||{})]):x=>gkTxtF(x.d));
  const res=bus.res,ntx=bus.n,itx=res.length-ntx;GK.ntxt=gk?ntx:0;
  CM_RES=res;const tb=CM_TABS.find(x=>x[0]===cmTab);
  $('#cm-count').textContent=`${res.length} ${res.length===1?tb[2]:tb[3]}`;
  const cols=CM_COLS[cmTab];$('#cm-new').hidden=!nuevo;$('#cm-new').textContent=nuevo||'';$('#cm-new').dataset.ty=cmTab;
  if(!all.length){$('#cm-list').innerHTML=cmTab==='tablas'?`<div class="empty">Aún no tienes tablas ni las hay en tus módulos activos. Crea una con «+ Nueva tabla» o activa un módulo en <a href="#modulos"><svg class="ic" aria-hidden="true"><use href="#i-box"/></svg> Módulos</a>.</div>`
    :`<div class="empty">No hay ${tb[3]} en tus módulos activos. Activa un módulo en <a href="#modulos"><svg class="ic" aria-hidden="true"><use href="#i-box"/></svg> Módulos</a>.</div>`;if(gk)gkTrasLista(gk,all,res);return;}
  if(cmTab==='clases'&&res.length){
    const dv=x=>(x.info?.['Dado de puntos de golpe']||x.dado||'').replace(/ (por nivel|per ).*/i,'');
    $('#cm-list').innerHTML=`<div class="clgrid">${res.map((x,i)=>`${ntx&&i===itx?'<p class="gk-sep">También en el texto <span class="gk-sep-n">('+ntx+')</span></p>':''}<a class="clcard" href="${fichaHref('clases',x.n)}"><b class="clnm">${esc(x.n)}${x.en&&x.en!==x.n?`<i class="ven">${esc(x.en)}</i>`:''}</b>${dv(x)?`<span class="cldie">${esc(dv(x))}</span>`:''}`
      +[['Característica principal',x.info?.['Característica principal']||x.principal],['Salvaciones',x.info?.['Competencias en tiradas de salvación']||x.salvaciones],['Subclases',(x.sub||[]).join(', ')]].filter(r=>r[1]).map(r=>`<span class="clrow"><em>${r[0]}</em>${esc(r[1])}</span>`).join('')
      +`<span class="clsrc">${esc([x._src,...(x._also||[])].filter(Boolean).join(' · '))}</span></a>`).join('')}</div>`;if(gk)gkTrasLista(gk,all,res);return;
  }
  const gv=gk&&gk.ver||[];let grp=null;   // con el libro: dato breve en las columnas de gk.ver y una cabecera (letra o clase) al cambiar de grupo
  const cab=x=>{if(!gk)return '';const g=gkGrupo(gk,x);if(g===grp)return '';grp=g;return `<tr class="gk-grupo" aria-hidden="true"><td colspan="${cols.length+1}">${esc(g)}</td></tr>`;};
  const sep=i=>ntx&&i===itx?(grp=null,gkSep(ntx,cols.length+1)):'';   // C6: «También en el texto» antes de la primera que solo coincide en el texto
  const ven=x=>x.en&&x.en!==x.n?`<i class="ven">${esc(x.en)}</i>`:'';   // C6: el nombre en inglés, debajo (como en Conjuros y el Bestiario)
  $('#cm-list').innerHTML=res.length?`<div class="sptwrap"><table class="sptable"><thead><tr>${cols.map(c=>`<th${c[2]?` class="${c[2]}"`:''}>${c[0]}</th>`).join('')}<th>Fuente</th></tr></thead><tbody>${res.slice(0,500).map((x,i)=>`${sep(i)}${cab(x)}<tr class="sprow" data-i="${i}" tabindex="0" aria-expanded="false">${cols.map((c,j)=>{const h=c[1](x)+(j?'':ven(x));return `<td data-l="${esc(c[0])}"${c[2]?` class="${c[2]}"`:''}${h===''||h==='—'?' data-e':''}${gv.includes(c[0])?' data-gkver':''}>${h}</td>`;}).join('')}<td class="src" data-l="Fuente" title="${esc(x._full)}">${esc([x._src,...(x._also||[])].join(' · '))}</td></tr>`).join('')}</tbody></table></div>`+(res.length>500?`<p class="hint" style="display:block">Mostrando 500 de ${res.length}. Afina la búsqueda.</p>`:''):'<div class="empty">Nada coincide con esos filtros.</div>';
  if(gk)gkTrasLista(gk,all,res);
}
// Tabla aleatoria de un módulo o propia: se convierte una sola vez a la forma de la herramienta Tablas
const cmTb=x=>x._hbt||(x._tbc||(x._tbc=modTable(x,0,null)||tbMake(String(x.n),1,['Resultado'])));
function cmTbBody(x){
  const tb=cmTb(x),filas=[];
  for(let r=0;r<tb.rows;r++){const cs=tb.cols.map(c=>(tb.cells[c.id]||[])[r]||''),k=cs.join(''),u=filas[filas.length-1];
    if(u&&u.k===k)u.h=r+1;else filas.push({k,cs,d:r+1,h:r+1});}   // varias filas seguidas iguales (rangos del libro) se juntan: 01-02
  const rg=f=>f.d===f.h?String(f.d):`${f.d}–${f.h}`;
  return `<div class="cmbody">${x.pend?pendBar('tablas',x):''}<div class="inline"><button type="button" class="btn primary" data-act="cmtbroll" data-n="${esc(x.n)}">${ic('d20')} Tirar d${tb.rows}</button><span class="tbout cmtbres" aria-live="polite"></span></div>
    ${tb.fmt?`<p class="hint" style="display:block;margin:6px 0 0">Formato: <code>${esc(tb.fmt)}</code></p>`:''}
    <div class="sptwrap"><table class="sptable tbro"><thead><tr><th class="num">d${tb.rows}</th>${tb.cols.map(c=>`<th>${esc(c.n)}</th>`).join('')}</tr></thead><tbody>${filas.map(f=>`<tr><td class="num">${rg(f)}</td>${f.cs.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${x._camp?`<p class="hint" style="display:block">Tabla propia (homebrew). Se edita en su <a href="${fichaHref('tablas',x.n)}">libro de Tablas aleatorias</a>.</p>`:''}</div>`;
}
/* Tablas del libro que forman parte de un objeto, rasgo o criatura (campo rel:{ty,n}): salen dentro de su ficha. */
function relTablas(tab,x){
  if(tab==='tablas'||x._rt)return '';
  const l=compList('tablas').filter(t=>t.rel&&t.rel.ty===tab&&fold(t.rel.n)===fold(x.n));
  return l.map(t=>`<div class="cmreltb"><h4>${esc(t.n)}</h4>${cmTbBody(t)}</div>`).join('');
}
/* Texto de una ficha del compendio. Un módulo nunca se pinta como HTML: si el manual vino en HTML se pasa a texto con negritas. */
/* tablas de 4+ columnas: en móvil cada fila se ve como tarjeta; se rotula cada celda con el nombre de su columna */
const cmCards=h=>h.replace(/<table class="cmtab">([\s\S]*?)<\/table>/g,(m,inner)=>{
  const th=[...inner.matchAll(/<th>([\s\S]*?)<\/th>/g)].map(t=>{const x=t[1].replace(/<[^>]*>/g,'').replace(/"/g,'&quot;').trim(),m=x.match(/^(?:.*nivel de conjuro\s+)?(\d)$/i);return m?'Espacios nv '+m[1]:x;});
  const lg=i=>i.replace(/<th>([^<]+)<\/th>/g,(m,t)=>{const w=t.trim().split(/\s+/);if(w.length<2)return m;let k0=1,bd=1e9;for(let k=1;k<w.length;k++){const d=Math.abs(w.slice(0,k).join(' ').length-w.slice(k).join(' ').length);if(d<bd){bd=d;k0=k;}}return '<th>'+w.slice(0,k0).join(' ')+'<br>'+w.slice(k0).join(' ')+'</th>';});/* cabeceras de varias palabras: dos líneas equilibradas, centradas */
  if(th.length<4)return '<table class="cmtab">'+lg(inner)+'</table>';
  return '<table class="cmtab cmcards">'+lg(inner).replace(/<tr>([\s\S]*?)<\/tr>/g,(r,cells)=>{let i=0;return '<tr>'+cells.replace(/<td>/g,()=>'<td data-l="'+(th[i++]||'')+'">')+'</tr>';})+'</table>';});
/* Tabla de dados dentro de una ficha (cabecera «d6», «d100»…): se quita el dado de la cabecera y se añade un botón «Tirar» que da la fila cuyo rango lo contiene */
const tblRoll=h=>h.replace(/<th><button[^>]*>(\d*d\d+)<\/button><\/th>/g,'<th>$1</th>').replace(/<table class="cmtab">(?=(?:<caption>[^<]*<\/caption>)?<thead><tr><th>\d*d\d+<\/th>)/g,'<div class="inline"><button type="button" class="btn sm" data-act="cmtbhtml">'+ic('d20')+' Tirar</button><span class="tbout cmtbres" aria-live="polite"></span></div><table class="cmtab">');
const cmDesc=x=>cmCards(ruleLinks(tblRoll(rich(/^\s*<(p|ul|h\d|table)\b/.test(String(x.d||''))?htmlTxt(x.d,true):String(x.d||'')))));
/* Rasgos que da una subclase, por nivel. */
/* C6: en el índice de Subclases solo hace falta cuántos rasgos tiene cada una; antes, subRasgos fusionaba otra vez todos los módulos por fila
   (~310 ms con los cinco manuales). Se cuentan una vez por lista (CM_SUBN, se rehace con CM_ALL); la ficha sigue usando subRasgos. */
let CM_SUBN=null;
const subRasgosN=x=>{
  if(!CM_SUBN){CM_SUBN=new Map();for(const r of compList('rasgos'))if(r.tipo==='Rasgo de subclase'){const k=fold(r.cls)+'|'+fold(r.sub);CM_SUBN.set(k,(CM_SUBN.get(k)||0)+1);}}
  return CM_SUBN.get(fold(x.cls)+'|'+fold(x.sub||x.base))||0;
};
const subRasgos=x=>compList('rasgos').filter(r=>r.tipo==='Rasgo de subclase'&&fold(r.cls)===fold(x.cls)&&fold(r.sub)===fold(x.sub||x.base)).sort((a,b)=>(+a.nv||0)-(+b.nv||0));
function cmBody(x,tab=cmTab){
  if(tab==='tablas')return cmTbBody(x);
  const head=tab==='objetos'&&x.k==='magico'?[x.t,x.r].filter(Boolean).join(', ')+(x.s?` (${x.s})`:''):tab==='dotes'?(x.cat?`Dote ${fold(x.cat)==='origen'?'de origen':x.cat.toLowerCase()}`:'')+(x.req?` (requisitos: ${x.req})`:''):tab==='reglas'&&(x._mine||x._camp)?'Regla homebrew':'';
  const facts=tab==='subclases'?[['Clase',x.cls]]:tab==='especies'?[['Tipo de criatura',x.tipo],['Tamaño',x.tam],['Velocidad',x.vel]]:tab==='clases'?Object.entries(x.info||{}):tab==='rasgos'?[['Clase',x.cls],['Subclase',x.sub],['Nivel',x.nv]]:[];
  const body=cmDesc(x)
    +(tab==='objetos'&&x.uni&&!esJug()?`<p><b>${esc(T('Ejemplar único'))}</b></p>`:'')
    +(tab==='objetos'&&Array.isArray(x.pag)&&x.pag.length&&!esJug()?`<details class="cmpag"><summary>Lo que lleva escrito (${x.pag.length} ${x.pag.length===1?'página':'páginas'}; solo lo ves tú hasta que lo des)</summary>${x.pag.map(e=>`<h4 class="noi18n">${esc(e.t)}</h4><p class="noi18n" style="white-space:pre-wrap">${esc(e.x)}</p>`).join('')}${window.__Tomo?`<button type="button" class="btn sm" data-act="pjlibpdf" data-n="${esc(x.n)}">Guardar en PDF…</button>`:''}</details>`:'')
    +(tab==='subclases'?subRasgos(x).map(r=>`<h4>${r.nv?'Nivel '+esc(r.nv)+' · ':''}${esc(r.base||r.n)}</h4>`+cmDesc(r)).join(''):'')
    +(tab==='clases'?(()=>{const l=compList('rasgos').filter(r=>r.tipo==='Subclase'&&fold(r.cls)===fold(x.n));return l.length?`<p><b>Subclases de manuales:</b> ${l.map(r=>esc(r.sub||r.base)+' <span class="tag">'+esc(r._src||'')+'</span>').join(', ')}</p>`:'';})():'');
  return `<div class="cmbody">${revBar(x)}${pendBar(tab==='subclases'?'rasgos':tab,x)}${head?`<p class="cmhead">${esc(head)}</p>`:''}${(fs=>fs.length?`<div class="cmfacts">${fs.map(([l,v])=>`<p><b>${esc(l)}:</b> ${esc(v)}</p>`).join('')}</div>`:'')(facts.filter(f=>f[1]))}<div class="cmwrap">${x.img&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x.img)?`<img class="cmimg" src="${x.img}" alt="" loading="lazy">`:''}${body}</div>${relTablas(tab,x)}<p class="cmsrc">Fuente: ${esc(x._full)}</p></div>`;
}
{let t=0;$('#cm-q').addEventListener('input',()=>{clearTimeout(t);t=setTimeout(()=>renderCompendio(true),150);});}   // al teclear, un respiro de 150 ms antes de filtrar
for(const id of ['#cm-f1','#cm-f2','#cm-fu'])$(id).addEventListener('input',()=>renderCompendio(true));
$('#cm-list').addEventListener('click',e=>hvGo(e,()=>cmTab,()=>CM_RES));
$('#cm-list').addEventListener('keydown',e=>hvKey(e,()=>cmTab,()=>CM_RES));

export function _set_CM_ALL(v){return CM_ALL=v;}
export function _set_cmTab(v){return cmTab=v;}
export {CM_RES,cmTab,CM_TABS,LIBROS_CM,OBJ_KIND,RARITY,RAR_EN,rarKey,refreshCompData,HBKEY,hbcLoad,hbcSave,hbSlug,hbOn,hbSet,compMods,compList,cmTxt,CM_COLS,cmFilters,CM_ALL,CM_ALL_TAB,CM_NOMF,cmNomF,renderCompendio,cmTb,cmTbBody,relTablas,cmCards,tblRoll,cmDesc,CM_SUBN,subRasgosN,subRasgos,cmBody};
