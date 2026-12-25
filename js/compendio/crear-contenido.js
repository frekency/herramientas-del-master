import './reglas.js';
import {$,esc,uid} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {_set_bSel,compFind,renderBest} from './bestiario.js';
import {btAcc,syncModalOpen} from './compendio-dar.js';
import {mods,refreshMods,saveMods,SCHOOLS} from './modulos.js';
import {fold,SPELLS,spLevel} from './conjuros-datos.js';
import {cmTab,hbOn,hbSet,RARITY} from './compendio.js';
import {gkRepinta,gkTab} from './compendio-libros.js';
import {curView,fichaHref,route} from './compendio-rutas.js';
import {refreshCompView} from '../nucleo/jugador.js';
import {pjCfg} from '../personajes/personajes.js';
import {QR_SECS,renderHB} from './reglas.js';
import {campDest,campDestHTML,campMod,modDe} from './modulo-campana.js';
import {SB_NAME} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
/* ---------- crear, clonar y editar contenido (módulo «Mi contenido») ---------- */
const IT_NEW={objetos:'+ Nuevo objeto',dotes:'+ Nueva dote',clases:'+ Nueva clase',especies:'+ Nueva especie',trasfondos:'+ Nuevo trasfondo',reglas:'+ Nueva regla',conjuros:'+ Nuevo conjuro'};
const IT_FIELDS={
  objetos:[['t','Tipo','Arma (espada larga)'],['k','Categoría',[['magico','Objeto mágico'],['arma','Arma'],['armadura','Armadura'],['herramienta','Herramienta'],['equipo','Equipo de aventurero'],['libro','Libro (se escribe y se consulta)'],['contenedor','Contenedor'],['otro','Otro']]],['r','Rareza',[['',''],...RARITY.map(r=>[r,r]),['variable','variable']]],['s','Sintonización','requiere sintonización'],['precio','Precio','50 po'],['uni','Ejemplar único (te avisa si ya lo tiene alguien)','bool'],
    ['peso','Peso (kg)','0,5'],['uso','Cuántas cargas o usos tiene','3'],['rec','Se recarga con',[['','Nunca (cuando se acaban, se acaban)'],['alba','Al amanecer (pasado un día)'],['corto','Descanso corto'],['largo','Descanso largo']]],['gasto','Cómo se gasta',[['','No se gasta'],['cant','Por cantidad: cada uso quita una unidad (una bomba, una poción)'],['carg','Por cargas o usos: se recuperan con el tiempo (una varita, un bastón)']]],
    ['atq','Para acertar',[['','No ataca ni obliga a tirar'],['cc','Tirada de ataque cuerpo a cuerpo'],['dist','Tirada de ataque a distancia'],['sv','Salvación del objetivo']]],['dano','Tirada de daño','3d6'],['dtipo','Tipo de daño','fuego'],['alc','Alcance (m)','6/18'],
    ['sav','Salvación que tira el objetivo',[['',''],['fue','Fuerza'],['des','Destreza'],['con','Constitución'],['int','Inteligencia'],['sab','Sabiduría'],['car','Carisma']]],['cd','CD de esa salvación','12'],['comp','Suma tu competencia a la tirada de ataque','bool'],
    ['atipo','Tipo de armadura',[['ligera','Ligera'],['media','Media'],['pesada','Pesada'],['escudo','Escudo']]],['aca','CA que da (escudo: lo que suma)','12'],
    ['ades','Modificador de Destreza',[['no','No lo suma'],['todo','Lo suma entero'],['max','Lo suma hasta un máximo']]],['admax','Máximo de Destreza','2'],['afue','Fuerza mínima (0 = ninguna)','0'],['asig','Desventaja en Sigilo','bool'],
    ['mag','Bono mágico',[['','Ninguno'],['1','+1'],['2','+2'],['3','+3']]],['bca','Bono a la CA al llevarlo puesto (anillo, capa…)','1'],['cdc','CD de sus conjuros','15'],['atc','Ataque de sus conjuros (bonificador)','7'],
    ['cap','Contenedor: peso máximo que aguanta (kg)','15'],['red','Contenedor: reduce el peso de lo que lleva dentro (%)','50'],
    ['escrito','Lo que ya lleva escrito (opcional). Cada página empieza con una línea «# Título»','area']],
  dotes:[['cat','Categoría',['Origen','General','Estilo de combate','Don épico'].map(c=>[c,c])],['req','Requisitos','nivel 4+']],
  conjuros:[['en','Nombre en inglés'],['lv','Nivel',[0,1,2,3,4,5,6,7,8,9].map(l=>[l,spLevel(l)])],['sch','Escuela',[['',''],...Object.entries(SCHOOLS)]],['ct','Lanzamiento','1 acción'],['rg','Alcance','45 m'],['dur','Duración','Instantáneo'],['comp','Componentes','V, S, M (…)'],['cls','Clases (con comas)','Mago, Hechicero'],['use','Cómo se usa','TdS DES · Ataque'],['conc','Concentración','bool'],['rit','Ritual','bool']],
  clases:[['sub','Subclases (con comas)'],['info','Atributos básicos (una línea por atributo: «Clave: valor»)','area']],
  especies:[['tipo','Tipo de criatura','Humanoide'],['tam','Tamaño','Mediano'],['vel','Velocidad','9 m']],
  trasfondos:[['car','Puntuaciones de característica'],['dote','Dote'],['hab','Competencias en habilidades'],['herr','Competencia con herramientas'],['equipo','Equipo']],
  reglas:[['cat','Categoría',[...QR_SECS.map(([c])=>[c,c]),['General','General']]],['tag','Etiqueta','estado, acción…'],['ref','Añadir a la referencia rápida','bool']]
};
/* Cómo se agrupan los campos de un objeto: [título, campos, ayuda, plegable] */
const IT_GRUPOS={objetos:[
  ['Datos del objeto',['t','k','r','s','precio','peso','uni']],
  ['Gasto',['gasto','uso','rec'],'Por cantidad, el objeto desaparece del inventario cuando se acaban las unidades (una bomba). Por cargas, el objeto se queda y sus cargas vuelven con el amanecer o con el descanso que elijas (los descansos del máster las recuperan solas).',true],
  ['Ataque o efecto que obliga a tirar',['atq','dano','dtipo','alc','sav','cd','comp'],'Una bomba, un arma propia o un objeto que obliga al objetivo a tirar una salvación. Sale en los ataques de la ficha.',true],
  ['Armadura o escudo',['atipo','aca','ades','admax','afue','asig'],'La CA que da, cuánto de la Destreza se suma, la Fuerza que pide y si estorba al sigilo. Si la llevas equipada, la CA de la ficha se calcula con ella y avisa si el personaje no tiene competencia con ese tipo de armadura (la competencia sale de su clase).',false,'it-g-arm'],
  ['Propiedades mágicas',['mag','bca','cdc','atc'],'El bono mágico suma a la tirada de ataque y al daño de un arma, o a la CA de una armadura o un escudo. Si el objeto pide sintonización, solo cuenta con él sintonizado. Los conjuros se lanzan desde el inventario gastando cargas (ponlas en «Gasto»).',true,'it-g-mag'],
  ['Contenedor',['cap','red'],'Una bolsa, una mochila o un pack: cuánto peso aguanta, qué porcentaje del peso de lo que lleva dentro se quita y qué objetos trae ya dentro.',true,'it-g-cont'],
  ['Libro ya escrito',['escrito'],'Quien reciba el libro lo encuentra con estas páginas. Cada página admite hasta 6000 caracteres; si dejas el cuadro vacío, el libro llega en blanco.',false,'it-g-lib']]};   // este bloque solo sale con la categoría «Contenedor»
/* Solo se enseñan los campos del ataque que hacen falta según «para acertar». */
function itObjVis(){
  const ct=$('#it-g-cont'),k=$('#it-f-k');   // el bloque Contenedor se usa con Contenedor y Equipo de aventurero (mochilas, bolsas)
  if(ct&&k){const on=k.value==='contenedor'||k.value==='equipo';if(on&&ct.hidden)ct.open=true;ct.hidden=!on;}
  const li=$('#it-g-lib');if(li&&k)li.hidden=k.value!=='libro';   // solo un libro llega escrito
  const mg=$('#it-g-mag');if(mg&&k)mg.hidden=!['magico','arma','armadura'].includes(k.value);   // propiedades mágicas: objetos mágicos, armas y armaduras
  const ar=$('#it-g-arm');if(ar&&k)ar.hidden=k.value!=='armadura';   // el bloque de armadura solo sale con la categoría Armadura
  const at=$('#it-f-atipo'),ad=$('#it-f-ades');
  if(at&&ad){const esc2=at.value==='escudo',mx=ad.value==='max';
    for(const [id,on] of [['aca',true],['ades',!esc2],['admax',!esc2&&mx],['afue',!esc2],['asig',!esc2]]){const l=$('#it-f-'+id);if(l&&l.closest('label'))l.closest('label').hidden=!on;}}
  const g=$('#it-f-gasto');if(g)for(const id of ['uso','rec']){const l=$('#it-f-'+id);if(l&&l.closest('label'))l.closest('label').hidden=g.value!=='carg';}
  const a=$('#it-f-atq');if(!a)return;const v=a.value,ver={dano:!!v,dtipo:!!v,alc:v==='dist'||v==='sv',sav:v==='sv',cd:v==='sv',comp:v==='cc'||v==='dist'};
  for(const [k,s] of Object.entries(ver)){const l=$('#it-f-'+k);if(l&&l.closest('label'))l.closest('label').hidden=!s;}
}
document.addEventListener('change',e=>{if(['it-f-atq','it-f-k','it-f-atipo','it-f-ades','it-f-gasto'].includes(e.target.id))itObjVis();});
let itTab='',itOld=null;
/* Las páginas de un libro ya escrito ↔ el texto del formulario: «# Título» abre página; lo que haya antes de la primera va en una sin título */
const itPagTxt=l=>(Array.isArray(l)?l:[]).map(e=>'# '+e.t+'\n'+e.x).join('\n\n');
function itPagLee(s){const l=[];for(const r of String(s||'').replace(/\r/g,'').split('\n')){const m=/^#\s+(.+)$/.exec(r);if(m)l.push({t:m[1].trim().slice(0,80),x:''});else if(l.length)l[l.length-1].x+=r+'\n';else if(r.trim())l.push({t:'Sin título',x:r+'\n'});}
  return l.slice(0,100).map(e=>({t:e.t,x:e.x.trim().slice(0,6000)}));}
function myMod(make=true){
  const M=mods();let m=M.list.find(x=>x.mine);
  if(!m&&make){m={id:uid(),mine:true,n:'Mi contenido',ab:'Mío',autor:SB_NAME||'',version:'1.0',lic:'',desc:'Lo que creas o clonas desde el compendio. Se guarda en tu navegador y en tu cuenta.',on:true};M.list.push(m);}
  return m;
}
function itBar(ty,x){
  if(!x||ty==='rasgos')return '';
  return `<div class="gvbar"><button type="button" class="btn" data-act="itclone" data-ty="${ty}" data-n="${esc(x.n)}" title="Clonar y editar" aria-label="Clonar y editar">${btAcc('copy','Clonar y editar')}</button>${x._mine?`<button type="button" class="btn" data-act="itedit" data-ty="${ty}" data-n="${esc(x.n)}" title="Editar" aria-label="Editar">${btAcc('pencil','Editar')}</button><button type="button" class="btn danger" data-act="itdel" data-ty="${ty}" data-n="${esc(x.n)}" data-confirm title="Borrar" aria-label="Borrar">${btAcc('trash','Borrar')}</button>`:''}</div>`;
}
function itFind(ty,n){return ty==='conjuros'?SPELLS[String(n).toLowerCase()]||null:compFind(ty,n);}
/* Lo que lleva dentro un contenedor o equipo de aventurero (un pack de explorador, una mochila con provisiones): se da junto con él al añadirlo al inventario. */
let itCont=[],itConj=[];
/* Conjuros que lanza un objeto mágico: nombre y cargas que cuesta cada uno. */
function itConjRender(){
  const e=$('#it-conj-ed');if(!e)return;
  e.innerHTML='<div class="itcont-h">Conjuros que lanza</div>'
    +(itConj.length?'<ul class="itcont-l">'+itConj.map((c,i)=>`<li><span>${esc(c.n)} <small class="pcsub">· ${c.c} ${c.c===1?'carga':'cargas'}</small></span><button type="button" class="btn sm" data-itcont="cdel" data-i="${i}" aria-label="Quitar ${esc(c.n)}">×</button></li>`).join('')+'</ul>':'<p class="hint" style="display:block;margin:0 0 6px">Ninguno de momento.</p>')
    +'<div class="pjrow"><input id="it-conj-n" list="spells-dl" maxlength="80" placeholder="Busca un conjuro" aria-label="Conjuro que lanza" style="flex:1 1 180px"><input id="it-conj-c" type="number" min="0" max="99" value="1" aria-label="Cargas que gasta" title="Cargas que gasta" style="width:70px"><button type="button" class="btn" data-itcont="cadd">Añadir conjuro</button></div>';
}
function itConjAdd(){
  const n=$('#it-conj-n'),c=$('#it-conj-c');if(!n||!n.value.trim())return;
  const sp=SPELLS[n.value.trim().toLowerCase()],nom=sp?sp.n:n.value.trim().slice(0,80),k=Math.max(0,Math.min(99,Math.floor(+c.value)||0)),e=itConj.find(y=>fold(y.n)===fold(nom));
  if(e)e.c=k;else if(itConj.length<20)itConj.push({n:nom,c:k});
  itConjRender();const m=$('#it-conj-n');if(m)m.focus();
}
function itContRender(){
  const e=$('#it-cont-ed');if(!e)return;
  e.innerHTML='<div class="itcont-h">Lleva dentro</div>'
    +(itCont.length?'<ul class="itcont-l">'+itCont.map((c,i)=>`<li><span>${esc(c.n)} <small class="pcsub">× ${c.q}</small></span><button type="button" class="btn sm" data-itcont="del" data-i="${i}" aria-label="Quitar ${esc(c.n)}">×</button></li>`).join('')+'</ul>':'<p class="hint" style="display:block;margin:0 0 6px">Nada de momento.</p>')
    +'<div class="pjrow"><input id="it-cont-n" list="cm-obj-dl" maxlength="80" placeholder="Busca un objeto del compendio" aria-label="Objeto que lleva dentro" style="flex:1 1 180px"><input id="it-cont-q" type="number" min="1" max="999" value="1" aria-label="Cantidad" style="width:70px"><button type="button" class="btn" data-itcont="add">Añadir dentro</button></div>';
}
function itContAdd(){
  const n=$('#it-cont-n'),q=$('#it-cont-q');if(!n||!n.value.trim())return;
  const o=compFind('objetos',n.value.trim()),nom=o?o.n:n.value.trim().slice(0,80),c=Math.max(1,Math.min(999,Math.floor(+q.value)||1)),e=itCont.find(y=>fold(y.n)===fold(nom));
  if(e)e.q=Math.min(999,e.q+c);else if(itCont.length<40)itCont.push({n:nom,q:c});
  itContRender();const m=$('#it-cont-n');if(m)m.focus();
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-itcont]');if(!b||!b.closest('#it-fields'))return;
  const t=b.dataset.itcont;if(t==='add')itContAdd();else if(t==='cadd')itConjAdd();else if(t==='cdel'){itConj.splice(+b.dataset.i,1);itConjRender();}else{itCont.splice(+b.dataset.i,1);itContRender();}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.target.id==='it-cont-n'||e.target.id==='it-conj-n')){e.preventDefault();e.target.id==='it-conj-n'?itConjAdd():itContAdd();}});
function openItem(ty,x,mode){
  itTab=ty;itOld=mode==='edit'?x.n:null;
  $('#it-h').textContent=mode==='edit'?`Editar · ${x.n}`:x?`Clonar · ${x.n}`:IT_NEW[ty].slice(2);
  $('#it-n').value=x?x.n:'';
  const ARM_V={gasto:()=>x.gasto||(x.cons?'cant':x.uso?'carg':''),atipo:a=>a.tipo,aca:a=>a.tipo==='escudo'?a.bono:a.ca,ades:a=>!a.des?'no':a.desMax!=null?'max':'todo',admax:a=>a.desMax,afue:a=>a.fue||'',asig:a=>!!a.sig};
  const val=k=>{if(k==='escrito')return itPagTxt(x&&x.pag);if(!x)return ty==='objetos'&&k==='r'?'común':'';   // un objeto nuevo es de rareza común salvo que se diga otra
  if(k==='gasto')return ARM_V.gasto();if(k in ARM_V)return x.arm?(ARM_V[k](x.arm)??''):'';const v=x[k];if(k==='cls'||k==='sub')return (v||[]).join(', ');if(k==='info')return Object.entries(v||{}).map(([a,b])=>`${a}: ${b}`).join('\n');return v??'';};
  const campo=([k,l,o])=>{
    if(o==='bool')return `<label class="f"><span>${l}</span><input type="checkbox" id="it-f-${k}" ${x&&(k==='asig'?val(k):x[k]||(k==='ref'&&x._mine&&x.ref===undefined))?'checked':''} style="width:auto"></label>`;
    if(o==='area')return `<label class="f" style="grid-column:1/-1">${l}<textarea id="it-f-${k}" rows="6">${esc(val(k))}</textarea></label>`;
    if(Array.isArray(o))return `<label class="f${k==='atq'?' full':''}">${l}<select id="it-f-${k}"${k==='atq'?' style="width:100%"':''}>${o.map(([v,t])=>`<option value="${esc(v)}" ${String(val(k))===String(v)?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
    return `<label class="f${k==='t'||k==='equipo'||k==='cls'?' w2':''}">${l}<input id="it-f-${k}" value="${esc(val(k))}" placeholder="${esc(o||'')}"></label>`;
  };
  const gr=IT_GRUPOS[ty];   // los objetos se ordenan en bloques; los usos, el ataque y el contenedor se pliegan si no se usan
  $('#it-fields').innerHTML=gr?gr.map(([tit,ks,ayuda,plegable,gid])=>{
      const fs=ks.map(k=>IT_FIELDS[ty].find(q=>q[0]===k)).filter(Boolean),usado=ks.some(k=>x&&x[k]!==undefined&&x[k]!==''&&x[k]!==false&&k!=='gasto')||(ks.includes('gasto')&&!!x&&!!(x.cons||x.uso))||(gid==='it-g-cont'&&!!(x&&x.cont&&x.cont.length))||(gid==='it-g-mag'&&!!(x&&x.conj&&x.conj.length));
      const cuerpo=`<div class="egrid">${fs.map(campo).join('')}</div>${gid==='it-g-cont'?'<div id="it-cont-ed" class="itcont"></div>':gid==='it-g-mag'?'<div id="it-conj-ed" class="itcont"></div>':''}${ayuda?`<p class="hint" style="display:block;margin:6px 0 0">${ayuda}</p>`:''}`;
      return plegable?`<details class="itgrp"${gid?` id="${gid}"`:''}${usado?' open':''}><summary>${tit}</summary>${cuerpo}</details>`:`<fieldset class="itgrp"${gid?` id="${gid}"`:''}><legend>${tit}</legend>${cuerpo}</fieldset>`;}).join(''):IT_FIELDS[ty].map(campo).join('');
  $('#it-fields').classList.toggle('grupos',!!gr);
  if(ty==='objetos'){itConj=(x&&Array.isArray(x.conj)?x.conj:[]).map(c=>({n:c.n,c:c.c}));itConjRender();itCont=(x&&Array.isArray(x.cont)?x.cont:[]).map(c=>({n:c.n,q:c.q}));itContRender();itObjVis();}
  $('#it-d').value=!x?'':ty==='conjuros'?x.d||'':x.d||'';
  $('#it-note').textContent=mode==='edit'?'':x?`Si mantienes el nombre, tu versión sustituye a la original de ${x._src||x.book||'su módulo'}; cámbialo para tener las dos.`:'';
  $('#it-dest-caja').innerHTML=mode==='edit'?'':campDestHTML('it-dest','Mi contenido (todas mis campañas)');
  $('#itmodal').hidden=false;syncModalOpen();setTimeout(()=>$('#it-n').focus(),0);
}
$('#itform').addEventListener('submit',e=>{
  e.preventDefault();
  const ty=itTab,n=$('#it-n').value.trim();if(!n){toast('Ponle un nombre');return;}
  const x={n};
  for(const[k,,o] of IT_FIELDS[ty]){
    const el=$('#it-f-'+k);let v=o==='bool'?el.checked:el.value.trim();
    if(k==='lv')v=+v;
    if(k==='cls'||k==='sub')v=v?v.split(',').map(s=>s.trim()).filter(Boolean):[];
    if(k==='info')v=Object.fromEntries(v.split('\n').map(l=>l.split(/:\s*/)).filter(a=>a[0]&&a.length>1).map(([a,...b])=>[a.trim(),b.join(': ').trim()]));
    if(k==='ref'||(v!==''&&v!==false&&!(Array.isArray(v)&&!v.length)))x[k]=v;
  }
  x.d=$('#it-d').value.trim();
  if(ty==='objetos'){   // números con coma o punto, y el bloque de ataque (bomba, arma propia) con la misma forma que las armas del compendio
    const num=(k,lo,hi)=>{if(x[k]===undefined)return;const v=parseFloat(String(x[k]).replace(',','.'));if(Number.isFinite(v)&&v>=lo)x[k]=Math.min(hi,v);else delete x[k];};
    x.cons=x.gasto==='cant';if(x.gasto!=='carg'){delete x.uso;delete x.rec;}   // por cantidad: desaparece una unidad; por cargas: usos que se recuperan; nunca las dos cosas
    if(!x.uso||!['alba','corto','largo'].includes(x.rec))delete x.rec;
    if(!x.cons)delete x.cons;
    if(x.k==='armadura'&&x.aca!==undefined&&Number.isFinite(parseFloat(String(x.aca).replace(',','.')))){   // armadura o escudo con la misma forma que las del compendio
      const ca=Math.min(30,Math.max(0,Math.round(parseFloat(String(x.aca).replace(',','.'))))),esc2=x.atipo==='escudo';
      x.arm=esc2?{tipo:'escudo',bono:Math.min(10,ca)}:{tipo:x.atipo||'ligera',ca,des:x.ades==='todo'||x.ades==='max',desMax:x.ades==='max'?Math.min(10,Math.max(0,Math.round(+String(x.admax||'2').replace(',','.')||0))):null,fue:Math.min(30,Math.max(0,Math.round(+x.afue||0))),sig:!!x.asig};}
    else delete x.arm;
    for(const k of ['atipo','aca','ades','admax','afue','asig'])delete x[k];
    if(['magico','arma','armadura'].includes(x.k)){num('mag',1,3);num('bca',1,5);num('cdc',1,40);num('atc',0,30);
      for(const k of ['mag','bca','cdc','atc'])if(x[k]!==undefined)x[k]=Math.round(x[k]);
      if(itConj.length)x.conj=itConj.map(c=>({n:c.n,c:c.c}));}
    else for(const k of ['mag','bca','cdc','atc'])delete x[k];
    if(x.k!=='contenedor'&&x.k!=='equipo'){delete x.cap;delete x.red;}
    else if(itCont.length)x.cont=itCont.map(c=>({n:c.n,q:c.q}));   // solo Contenedor y Equipo de aventurero guardan peso máximo y reducción
    num('peso',0,9999);num('uso',1,999);num('cap',0,99999);num('red',0,100);num('cd',1,40);if(x.uso!==undefined)x.uso=Math.round(x.uso);
    if(x.atq){const al=String(x.alc||'').split('/').map(s=>parseFloat(s.replace(',','.'))).filter(Number.isFinite),dist=x.atq!=='cc';
      x.arma={cat:'otra',dist,dano:x.dano||'',tipo:String(x.dtipo||'').toLowerCase(),props:[],...(dist?{alc:al.length?[al[0],al[1]??al[0]]:[6,18]}:{}),...(x.comp?{comp:true}:{}),...(x.cons?{cons:true}:{}),...(x.gasto==='carg'&&x.uso?{cgs:true}:{})};
      if(x.atq==='sv'){x.arma.sv=x.sav||'des';x.arma.cd=x.cd?Math.round(+x.cd):10;}}
    else delete x.arma;
    delete x.gasto;
    {const pag=x.k==='libro'?itPagLee(x.escrito):[];delete x.escrito;if(pag.length)x.pag=pag;}
    if(!x.d){const p=[],a=x.arma;   // sin descripción escrita: se resume lo que se ha rellenado
      if(a)p.push('<b>Para acertar:</b> '+(a.sv?'salvación de '+a.sv.toUpperCase()+' CD '+a.cd:a.dist?'tirada de ataque a distancia':'tirada de ataque cuerpo a cuerpo')+(a.dano?'</p><p><b>Daño:</b> '+esc(a.dano)+(a.tipo?' '+esc(a.tipo):''):''));
      if(x.arm){const r=x.arm;p.push(r.tipo==='escudo'?'<b>Escudo:</b> suma '+r.bono+' a la CA':'<b>Armadura '+r.tipo+':</b> CA '+r.ca+(r.des?(r.desMax!=null?' + Des (máx. '+r.desMax+')':' + Des'):'')+(r.fue?' · Fuerza '+r.fue:'')+(r.sig?' · desventaja en Sigilo':''));}
      if(x.mag)p.push('<b>Bono mágico:</b> +'+x.mag+(x.arm?' a la CA':x.arma?' a la tirada de ataque y al daño':''));
      if(x.bca)p.push('<b>CA:</b> +'+x.bca+' al llevarlo puesto');
      if(x.conj)p.push('<b>Conjuros:</b> '+x.conj.map(c=>esc(c.n)+' ('+c.c+(c.c===1?' carga':' cargas')+')').join(', ')+(x.cdc?'. CD '+x.cdc:'')+(x.atc?', ataque de conjuro +'+x.atc:''));
      if(x.uso)p.push('<b>Cargas:</b> '+x.uso+(x.rec==='alba'?' (se recargan al amanecer)':x.rec==='largo'?' (se recargan con el descanso largo)':x.rec==='corto'?' (se recargan con el descanso corto)':' (no se recargan)'));if(x.cons)p.push('Se gasta por cantidad: cada uso quita una unidad.');
      if(x.cont)p.push('<b>Lleva dentro:</b> '+x.cont.map(c=>esc(c.n)+(c.q>1?' ×'+c.q:'')).join(', '));
      if(x.cap)p.push('<b>Contenedor:</b> aguanta hasta '+x.cap+' kg'+(x.red?' y lo que lleva dentro pesa un '+(100-x.red)+'% de lo normal':'')+'.');
      if(x.peso!=null)p.push('<b>Peso:</b> '+String(x.peso).replace('.',',')+' kg');
      x.d=p.map(t=>'<p>'+t+'</p>').join('');}
  }
  if(ty==='conjuros'){x.cls=x.cls||[];x.en=x.en||'';x.lv=x.lv||0;}
  if(ty==='trasfondos'&&!x.d)x.d=IT_FIELDS.trasfondos.filter(([k])=>x[k]).map(([k,l])=>`**${l}:** ${x[k]}`).join('\n\n');
  const enCamp=!itOld&&campDest('it-dest'),md=itOld&&modDe(ty,itOld)||(enCamp?campMod(true):myMod()),L=md[ty]=md[ty]||[];
  if(itOld){const i=L.findIndex(y=>fold(y.n)===fold(itOld));if(i>=0)L.splice(i,1);}
  const j=L.findIndex(y=>fold(y.n)===fold(n));if(j>=0)L.splice(j,1,x);else L.push(x);
  md.on=true;saveMods();refreshMods();
  if(ty==='reglas'&&Array.isArray(pjCfg().hbOn)&&(!itOld||hbOn(itOld)))hbSet(n,true);   // la regla nueva (o renombrada) sigue activa donde ya lo estaba
  $('#itmodal').hidden=true;syncModalOpen();
  toast(`«${n}» guardado en ${md.mine?'Mi contenido':'el módulo de la campaña'}`);
  if(curView()==='homebrew'){const h=fichaHref('homebrew',n);if(gkTab('homebrew')&&location.hash!==h){renderHB();location.hash=h;}else gkRepinta('homebrew');return;}   // en el libro (C5), la regla guardada se abre en la página derecha
  const h=fichaHref(ty==='objetos'&&route().tab==='armas'&&(x.k==='arma'||x.arma)?'armas':ty,n);if(!$('#bestmodal').hidden){_set_bSel(ty+':'+n);renderBest();}else if(location.hash!==h)location.hash=h;else refreshCompView();
});
function itAct(act,b){
  const ty=b.dataset.ty||cmTab;
  if(act==='itclose'){$('#itmodal').hidden=true;syncModalOpen();return;}
  if(act==='itnew'){openItem(ty,null,'new');return;}
  const x=itFind(ty,b.dataset.n);if(!x)return;
  if(act==='itclone')openItem(ty,x,'clone');
  if(act==='itedit')openItem(ty,x,'edit');
  if(act==='itdel'){
    const md=modDe(ty,x.n);if(!md)return;md[ty]=(md[ty]||[]).filter(y=>fold(y.n)!==fold(x.n));saveMods();refreshMods();
    if(ty==='reglas'&&Array.isArray(pjCfg().hbOn))hbSet(x.n,false);
    toast(`«${x.n}» borrado`);
    if(curView()==='homebrew'){renderHB();if(gkTab('homebrew')&&route().slug)location.hash='#homebrew';}else if(curView()==='ficha'||(route().page==='compendio'&&route().slug)){const o=itFind(ty,x.n);if(o)refreshCompView();else location.hash='#compendio/'+(ty==='objetos'&&route().tab==='armas'?'armas':ty);}else{refreshCompView();if(!$('#bestmodal').hidden)renderBest();}   // también con la entrada abierta en el libro
  }
}

export {itPagTxt,itPagLee,IT_NEW,IT_FIELDS,IT_GRUPOS,itObjVis,itTab,itOld,myMod,itBar,itFind,itCont,itConj,itConjRender,itConjAdd,itContRender,itContAdd,openItem,itAct};
