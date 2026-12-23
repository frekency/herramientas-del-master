import {ttCrudo,ttTodas} from './tirar-tabla.js';   // cadena de evaluación (js/main.js): va tras el panel «Tirar en una tabla» y antes de menu-escritorio
import {$,esc,ic} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {esJug} from '../nucleo/jugador.js';
import {compList} from '../compendio/compendio.js';
import {fichaHref} from '../compendio/compendio-rutas.js';
import {_set_cpDirty,CP,CP_ACT,cpFlush} from '../campana/campana-datos.js';
import {sesCarga} from '../campana/sesiones-y-reloj.js';
import {PREFS} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {PREFKEY} from '../nucleo/impresion.js';
/* ---------- El Generador de PNJ: #generador-pnj (solo máster) ----------
   Un libro (plantilla-vista-generador-pnj.js, css/generadores/generador-pnj.css) sobre el núcleo puro window.GenPNJ. Cada dato sale de las tablas de su categoría (TablasCat): las propias, las de
   los módulos activos y las de la app. A la izquierda se elige lo que ya se sabe, qué datos se quieren y qué tablas entran; cambiar algo cambia solo ese dato del PNJ que se ve. A la derecha, el
   PNJ: cada dato se escribe a mano, se vuelve a tirar con su dado o se fija con el candado para que «Generar otro» lo respete (lo escrito a mano se fija solo).
   «Guardar en la campaña» crea su nota de PNJ. Lo elegido se guarda en las preferencias de la cuenta (PREFS.generadorPnj); los PNJ generados, solo mientras la app está abierta. */
const G={op:{sin:[]},fuera:[],lugar:'',p:null,fijos:new Set(),antes:[],listo:false};
const V=()=>$('#view-generador-pnj'),q=s=>V()&&V().querySelector(s);
const DATOS=[['nombre','Nombre'],...GenPNJ.CAMPOS.map(c=>[c[0],c[1]])];
const fold=s=>TablasCat.fold(s);

/* ---------- las tablas que entran ---------- */
// una tabla se quita por su nombre; las de nombres, por estilo entero («Celta», «Guturales»), que son muchas
const clave=t=>TablasCat.de(t)==='pnj-nombre'?'nombre:'+TablasCat.partesNombre(t).k:fold(t.n);
const tablas=()=>ttTodas().filter(t=>!G.fuera.includes(clave(t)));
const especies=()=>{let l=[];try{l=compList('especies').map(x=>x.n);}catch{}return l.length?l:GenPNJ.ESPECIES;};
const amb=()=>({tablas:tablas(),tira:ttCrudo,azar:Math.random,especies:especies(),usados:[...CP.filter(i=>i.tipo==='npc').map(i=>i.nombre),...G.antes.map(p=>p.nombre)]});

/* ---------- la página izquierda ---------- */
const opc=(l,v,nada)=>`<option value="">${esc(nada)}</option>`+l.map(([k,t])=>`<option value="${esc(k)}"${k===v?' selected':''}>${esc(t)}</option>`).join('');
function pintaOps(){
  const o=G.op,T=tablas(),E=GenPNJ.estilos(T).sort((a,b)=>a.t.localeCompare(b.t,'es')),A=GenPNJ.ambientes(T).sort((a,b)=>a.t.localeCompare(b.t,'es')),esp=especies();
  if(o.estilo&&!E.some(e=>e.k===o.estilo))o.estilo='';if(o.ambiente&&!A.some(a=>a.k===o.ambiente))o.ambiente='';
  const sel=(k,t,h)=>`<label class="gm-campo"><span>${t}</span><select data-gp-op="${k}">${h}</select></label>`;
  const gr=[['pueblo','De un pueblo'],['estilo','Por cómo suenan'],['cultura','De una cultura']].map(([g,t])=>{const l=E.filter(e=>e.g===g);return l.length?`<optgroup label="${t}">${l.map(e=>`<option value="${esc(e.k)}"${e.k===o.estilo?' selected':''}>${esc(e.t)}</option>`).join('')}</optgroup>`:'';}).join('');
  q('[data-gp-ops]').innerHTML=sel('especie','Especie',opc([...new Set([...esp,...(o.especie?[o.especie]:[])])].map(n=>[n,n]),o.especie,'Al azar'))+sel('genero','Género',opc(GenPNJ.GENEROS,o.genero,'Al azar'))
    +sel('edad','Edad',opc(GenPNJ.EDADES,o.edad,'Al azar'))+sel('estilo','Estilo del nombre','<option value="">Según la especie</option>'+gr)
    +sel('ambiente','Ambiente',opc(A.map(a=>[a.k,a.t]),o.ambiente,'Cualquiera'))+sel('actitud','Actitud hacia el grupo',opc(CP_ACT.map(x=>[x,x]),o.actitud,'Al azar'))
    +`<label class="gm-campo"><span>Oficio o papel</span><input type="text" maxlength="200" data-gp-op="oficio" value="${esc(o.oficio||'')}" placeholder="Al azar"></label>`
    +`<label class="gm-campo"><span>Lugar</span><input type="text" maxlength="120" list="gp-lugares" data-gp-op="lugar" value="${esc(G.lugar)}" placeholder="Ninguno"><datalist id="gp-lugares">${CP.filter(i=>i.tipo==='lugar'&&i.nombre).map(i=>`<option value="${esc(i.nombre)}">`).join('')}</datalist></label>`;
}
function pintaDatos(){
  const ab=new Set([...V().querySelectorAll('[data-gp-datos] details[open]')].map(d=>d.dataset.k)),T=ttTodas();
  q('[data-gp-datos]').innerHTML=DATOS.map(([k,t])=>{
    const L=TablasCat.enCat(T,GenPNJ.CAT[k]),filas=new Map();
    for(const x of L){const c=clave(x),f=filas.get(c)||{n:k==='nombre'?TablasCat.partesNombre(x).t:x.n,l:[]};f.l.push(x);filas.set(c,f);}
    const n=[...filas.keys()].filter(c=>!G.fuera.includes(c)).length,tot=filas.size,uni=k==='nombre'?['estilo','estilos']:['tabla','tablas'];
    return `<div class="gp-dato"><label class="gm-chk"><input type="checkbox" data-gp-con="${k}"${G.op.sin.includes(k)?'':' checked'}><span>${esc(t)}</span></label><details data-k="${k}"${ab.has(k)?' open':''}><summary aria-label="${esc(t)}: ${n} de ${tot} ${uni[1]}">${n===tot?n:n+' de '+tot} ${uni[tot===1?0:1]}</summary><ul>${[...filas].map(([c,f])=>{const x=f.l[0];
      return `<li><label class="gm-chk"><input type="checkbox" data-gp-tabla="${esc(c)}"${G.fuera.includes(c)?'':' checked'}><span>${esc(f.n)}</span></label><small>${x._app?'De la app':k==='nombre'||f.l.length>1?esc(x._mod||'Tuya'):`<a href="${esc(fichaHref('tablas',x.n))}">${esc(x._mod||'Tuya')}</a>`}</small></li>`;}).join('')}</ul></details></div>`;}).join('');
}

/* ---------- la página derecha: el PNJ ---------- */
const mandos=(k,t)=>`<span class="gp-mandos"><button type="button" class="gp-b" data-gp="otro" data-k="${k}" aria-label="Tirar otra vez: ${esc(t)}" title="Tirar otra vez">${ic('d20')}</button><button type="button" class="gp-b" data-gp="fija" data-k="${k}" aria-pressed="${G.fijos.has(k)}" aria-label="Fijar: ${esc(t)}" title="Fijar: «Generar otro» no lo cambia">${ic('lock')}</button></span>`;
function pintaFicha(){
  const p=G.p;if(!p)return;
  q('[data-gp-ficha]').innerHTML=`<div class="gp-nom"><input type="text" class="gp-nombre noi18n" maxlength="120" data-gp-d="nombre" value="${esc(p.nombre)}" placeholder="Sin nombre" aria-label="Nombre">${mandos('nombre','nombre')}</div>
    <div class="gp-quien"><p>${esc(GenPNJ.lineaQuien(p))}</p>${mandos('quien','especie, género y edad')}</div>
    <div class="gp-filas">${GenPNJ.CAMPOS.filter(c=>!G.op.sin.includes(c[0])).map(([k,t])=>`<div class="gp-fila"><label for="gp-d-${k}">${esc(t)}</label>${k==='actitud'
      ?`<select id="gp-d-${k}" data-gp-d="${k}">${opc(CP_ACT.map(x=>[x,x]),p[k],'—')}</select>`:`<textarea id="gp-d-${k}" rows="1" maxlength="2000" data-gp-d="${k}">${esc(p[k])}</textarea>`}${mandos(k,t.toLowerCase())}</div>`).join('')}</div>
    ${G.antes.length?`<div class="gp-antes"><h3 class="gm-h">Anteriores</h3><div>${G.antes.map((x,i)=>`<button type="button" class="gp-chip noi18n" data-gp="vuelve" data-i="${i}" title="${esc(GenPNJ.lineaQuien(x))}">${esc(x.nombre||'Sin nombre')}</button>`).join('')}</div></div>`:''}`;
}
const guardaAntes=()=>{if(G.p){G.antes=[G.p,...G.antes.filter(x=>x!==G.p)].slice(0,10);}};
function genera(){const a=amb(),n=GenPNJ.generar(G.op,a,G.p,[...G.fijos]);guardaAntes();G.p=n;pintaFicha();}
// repinta la ficha y deja el foco en el mismo mando
function repinta(sel){pintaFicha();const b=sel&&q(sel);if(b)b.focus();}
const cambia=k=>{G.p=GenPNJ.otro(k,G.p,G.op,amb());};

/* ---------- las preferencias de la cuenta ---------- */
let tg=0;
function guardaPref(){clearTimeout(tg);tg=setTimeout(()=>{if(esJug())return;try{PREFS.generadorPnj={v:1,op:{...G.op},fuera:G.fuera.slice(0,200)};Store.set(PREFKEY,JSON.stringify(PREFS));}catch(e){console.warn('generador de PNJ: no se pudo guardar',e);}},600);}
function leePref(){
  const s=PREFS&&PREFS.generadorPnj;if(!s||typeof s!=='object'||s.v!==1)return;const o=s.op&&typeof s.op==='object'?s.op:{},t=(k,ok)=>{if(typeof o[k]==='string'&&o[k].length<=200&&(!ok||ok(o[k])))G.op[k]=o[k];};
  t('especie');t('genero',v=>GenPNJ.GENEROS.some(x=>x[0]===v));t('edad',v=>GenPNJ.EDADES.some(x=>x[0]===v));t('estilo');t('ambiente');t('oficio');t('actitud',v=>CP_ACT.includes(v));
  G.op.sin=(Array.isArray(o.sin)?o.sin:[]).filter(k=>DATOS.some(d=>d[0]===k));G.fuera=(Array.isArray(s.fuera)?s.fuera:[]).filter(x=>typeof x==='string').slice(0,200);
}

/* ---------- guardar en la campaña ---------- */
async function guarda(){
  if(esJug()||!G.p)return;const p=G.p;
  if(!p.nombre.trim()){toast('Ponle un nombre antes de guardarlo');const i=q('.gp-nombre');if(i)i.focus();return;}
  sesCarga();
  const ya=Notas.porNombre(CP,p.nombre);
  if(ya){const r=await Dlg.elige(`Ya hay una nota «${ya.nombre}» en la campaña.`,[{t:'Abrir la que hay'},{t:'Guardar otra igualmente'}]);if(r===null)return;if(r===0){location.hash=Notas.href(ya);return;}}
  const it=Notas.norm(GenPNJ.nota(p,{lugar:G.lugar.trim()}));if(!it){toast('No se ha podido guardar el PNJ');return;}
  CP.push(it);_set_cpDirty(true);cpFlush();
  const r=await Dlg.elige(`«${it.nombre}» ya está entre los PNJ de la campaña. Solo lo ves tú.`,[{t:'Abrir su ficha'},{t:'Generar otro'}],{cancelar:'Seguir aquí'});
  if(r===0)location.hash=Notas.href(it);else if(r===1){G.fijos.clear();genera();}
}

/* ---------- enganche ---------- */
// qué dato del PNJ cambia con cada opción
const OP_DATO={especie:'quien',genero:'quien',edad:'quien',estilo:'nombre',ambiente:'oficio',oficio:'oficio',actitud:'actitud'};
function opcion(el){
  const k=el.dataset.gpOp,v=el.value.trim();
  if(k==='lugar'){G.lugar=v;return;}
  if((G.op[k]||'')===v)return;
  if(v)G.op[k]=v;else delete G.op[k];
  if(OP_DATO[k]==='quien'){   // solo lo que se ha tocado: los otros dos se quedan como estaban
    const p=G.p;G.p=GenPNJ.otro('quien',p,{...G.op,especie:G.op.especie||(k==='especie'?'':p.especie),genero:G.op.genero||(k==='genero'?'':p.genero),edad:G.op.edad||(k==='edad'?'':p.edad)},amb());
    if(k!=='edad'&&!G.fijos.has('nombre'))cambia('nombre');
  }else if(k==='oficio'&&v)G.p={...G.p,oficio:v};else if(k==='actitud'&&v)G.p={...G.p,actitud:v};
  else if(k==='estilo'||!G.fijos.has(OP_DATO[k]))cambia(OP_DATO[k]);
  if(OP_DATO[k]!=='quien')G.fijos.delete(OP_DATO[k]);
  pintaFicha();guardaPref();
}
function engancha(){
  if(G.listo||!V())return;G.listo=true;leePref();
  const f=q('[data-gp-form]');
  f.addEventListener('submit',e=>{e.preventDefault();});
  f.addEventListener('change',e=>{
    const el=e.target;
    if(el.dataset.gpOp){opcion(el);return;}
    if(el.dataset.gpCon){const k=el.dataset.gpCon;G.op.sin=G.op.sin.filter(x=>x!==k);if(el.checked)cambia(k);else{G.op.sin.push(k);G.p={...G.p,[k]:''};G.fijos.delete(k);}pintaFicha();guardaPref();return;}
    if(el.dataset.gpTabla){const k=el.dataset.gpTabla;G.fuera=G.fuera.filter(x=>x!==k);if(!el.checked)G.fuera.push(k);pintaOps();pintaDatos();const b=[...V().querySelectorAll('[data-gp-tabla]')].find(x=>x.dataset.gpTabla===k);if(b)b.focus();guardaPref();}
  });
  V().addEventListener('input',e=>{
    const k=e.target.dataset.gpD;if(!k||!G.p)return;G.p[k]=e.target.value;
    if(!G.fijos.has(k)){G.fijos.add(k);const b=q(`[data-gp="fija"][data-k="${k}"]`);if(b)b.setAttribute('aria-pressed','true');}   // lo escrito a mano se fija
  });
  V().addEventListener('click',e=>{
    const b=e.target.closest('[data-gp]');if(!b)return;const k=b.dataset.k,a=b.dataset.gp;
    if(a==='genera')genera();
    else if(a==='otro'){cambia(k);G.fijos.delete(k);if(k==='quien'&&!G.fijos.has('nombre'))cambia('nombre');if(k!=='quien'&&!G.p[k])toast('Ninguna de las tablas elegidas da ese dato');repinta(`[data-gp="otro"][data-k="${k}"]`);}
    else if(a==='fija'){if(G.fijos.has(k))G.fijos.delete(k);else G.fijos.add(k);b.setAttribute('aria-pressed',String(G.fijos.has(k)));}
    else if(a==='vuelve'){const x=G.antes[+b.dataset.i];if(!x)return;guardaAntes();G.antes=G.antes.filter(y=>y!==x);G.p=x;repinta('.gp-nombre');}
    else if(a==='guarda')guarda();
    else if(a==='copia')navigator.clipboard?.writeText(GenPNJ.texto(G.p)).then(()=>toast('Copiado')).catch(()=>toast('No se ha podido copiar'));
  });
}
/* al entrar se repintan las opciones: pueden haber cambiado las tablas, los módulos o la campaña */
function gpnRuta(){if(esJug())return;sesCarga();engancha();pintaOps();pintaDatos();if(G.p)pintaFicha();else genera();}
const gpnEstado=()=>G;   // para los tests de navegador
export {gpnRuta,gpnEstado};
