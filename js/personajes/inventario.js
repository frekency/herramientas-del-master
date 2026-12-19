import '../compendio/compendio-libros.js';
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {fold,pgNum} from '../compendio/conjuros-datos.js';
import {compList,LIBROS_CM} from '../compendio/compendio.js';
import {GK,gkCintas,gkCuenta,gkIni,gkLibro,gkMarcadas,gkTab,gkTrasLista} from '../compendio/compendio-libros.js';
import {curView,goA,hvGo,hvKey} from '../compendio/compendio-rutas.js';
import {PREFS} from '../nucleo/descansos-bloqueo-y-aspecto.js';
/* ---------- inventario del compendio: las armas, para cotejarlas con el manual ---------- */
const INV_GRUPOS=[['cc-sen','Armas cuerpo a cuerpo sencillas'],['ad-sen','Armas a distancia sencillas'],['cc-mar','Armas cuerpo a cuerpo marciales'],['ad-mar','Armas a distancia marciales']];
const INV_PROP={ligera:'Ligera',sutil:'Sutil',pesada:'Pesada',dos_manos:'A dos manos',gran_alcance:'Gran alcance',arrojadiza:'Arrojadiza',municion:'Munición',recarga:'Recarga',versatil:'Versátil'};
/* Qué hace cada propiedad en la mesa (resumen del manual de 2024); sale como pista en cada propiedad y en la leyenda de la tabla */
const INV_EFECTO={
  ligera:'Si atacas con un arma ligera con la acción de Atacar, puedes hacer un ataque extra como acción adicional con otra arma ligera distinta. A ese ataque no le sumas el modificador de característica al daño, salvo que sea negativo.',
  sutil:'En ataque y daño puedes usar el modificador de Fuerza o de Destreza (el que prefieras), el mismo para los dos.',
  pesada:'Tienes desventaja en las tiradas de ataque con ella si es cuerpo a cuerpo y tu Fuerza es menor de 13, o si es a distancia y tu Destreza es menor de 13.',
  dos_manos:'Hacen falta dos manos para atacar con ella.',
  gran_alcance:'Suma 1,5 m a tu alcance con ella (3 m en total) al atacar y para los ataques de oportunidad.',
  arrojadiza:'Puedes lanzarla para hacer un ataque a distancia, con el mismo modificador de característica que usarías cuerpo a cuerpo. Entre paréntesis, su alcance normal y largo.',
  municion:'Necesita munición para atacar a distancia, y cada ataque gasta una pieza. Cargarla exige una mano libre. Tras el combate, en 1 minuto recuperas la mitad de la gastada. Entre paréntesis, su alcance normal y largo.',
  recarga:'Solo puedes disparar una pieza de munición con ella por cada acción, acción adicional o reacción, aunque tengas varios ataques.',
  versatil:'Se puede usar a una mano o a dos: a una mano hace el daño normal y a dos manos, el daño que va entre paréntesis.'
};
/* Qué hace cada maestría con armas (resumen del manual de 2024); sale como nota al fijar la ficha de un arma y pasar el ratón por su maestría */
const MAE_EF={
  derribar:'Si impactas con el arma, la criatura debe superar una salvación de Constitución (CD 8 + tu modificador de característica de ataque + tu bonificador de competencia) o queda Derribada.',
  empujar:'Si impactas a una criatura Grande o más pequeña, puedes empujarla hasta 3 m en línea recta alejándola de ti.',
  hender:'Si impactas con un ataque cuerpo a cuerpo con esta arma, puedes hacer otro ataque con ella contra una segunda criatura a 1,5 m de la primera y a tu alcance. Si impacta, no sumas el modificador de característica al daño, salvo que sea negativo. Una vez por turno.',
  mellar:'Cuando haces el ataque extra de la propiedad Ligera, puedes hacerlo como parte de la acción de Atacar en lugar de con una acción adicional. Una vez por turno.',
  ralentizar:'Si impactas y haces daño, reduces 3 m la velocidad de la criatura hasta el inicio de tu siguiente turno. No se acumulan varias reducciones: cuenta la mayor.',
  rozar:'Si fallas el ataque, la criatura recibe daño igual al modificador de característica que usaste en el ataque (mínimo 0). Es del tipo de daño del arma y solo se aumenta subiendo ese modificador.',
  debilitar:'Si impactas, la criatura tiene desventaja en su siguiente tirada de ataque antes del inicio de tu siguiente turno.',
  molestar:'Si impactas y haces daño, tienes ventaja en tu siguiente tirada de ataque contra esa criatura antes del final de tu siguiente turno.'
};
let INV_OK=null;
const invOk=()=>{if(!INV_OK){try{INV_OK=new Set(JSON.parse(Store.get('inv-armas-ok')||'[]'));}catch{INV_OK=new Set();}}return INV_OK;};
const invSave=()=>{try{Store.set('inv-armas-ok',JSON.stringify([...invOk()]));}catch{}};
const invNum=v=>String(Math.round(v*1000)/1000).replace('.',',');
const invArmas=()=>compList('objetos').filter(x=>x.k==='arma'||x.arma);
function invGrupo(x){
  const a=x.arma,t=fold(x.t||'');
  const mar=a?a.cat==='marcial':/marcial/.test(t),dist=a?!!a.dist:/distancia/.test(t);
  return (dist?'ad-':'cc-')+(mar?'mar':'sen');
}
function invArmaPeso(x){   // en kg: del campo «peso» o, si el módulo solo lo trae en el texto («0,5 kg», «125 g», «—»), de ahí
  if(x.peso!=null&&x.peso!==''&&!isNaN(+x.peso))return +x.peso;
  const t=(/<b>Peso:<\/b>\s*([^<]*)/.exec(x.d||'')||[])[1];if(t==null)return null;
  const m=/^\s*(\d+(?:[.,]\d+)?)\s*(kg|g|lb)?/i.exec(t);if(!m)return /^\s*[—–-]?\s*$/.test(t)?0:null;
  const v=+m[1].replace(',','.'),u=(m[2]||'kg').toLowerCase();return u==='g'?v/1000:u==='lb'?v/2:v;
}
function invFila(x){
  const a=x.arma||{},rango=a.alc?' (alcance '+a.alc.map(invNum).join('/')+' m)':'';
  const propsL=(a.props||[]).map(p=>({k:p,t:(INV_PROP[p]||String(p).replace(/_/g,' '))+(p==='versatil'&&a.versatil?' ('+a.versatil+')':'')+(p==='arrojadiza'||p==='municion'?rango:'')})),props=propsL.map(q=>q.t);
  const pre=x.precio||(/<b>Precio:<\/b>\s*([^<]+)/.exec(x.d||'')||[])[1]||'';
  const peso=invArmaPeso(x),lb=PREFS.peso==='lb';
  const f={n:x.n,g:invGrupo(x),dano:a.dano?(a.dano+(a.tipo?' '+a.tipo:'')+(a.versatil?' ('+a.versatil+' a dos manos)':'')):'',props:props.join(', '),propsL,mae:a.mae||'',
    peso:peso==null?'':peso===0?'—':invNum(lb?peso*2:peso)+(lb?' lb':' kg'),precio:String(pre).trim(),fuente:(x._src||'')+(pgNum(x.pg)?', p. '+pgNum(x.pg):''),x};
  f.falta=[!f.dano&&'daño',!f.mae&&'maestría',peso==null&&'peso',!f.precio&&'precio'].filter(Boolean);
  return f;
}
/* Armería (C4): con el libro, la letra elegida en las cintas (o en «A–Z») también filtra; sin el libro, no hay letra */
const invLetra=()=>gkTab('armas')&&GK.tab==='armas'&&curView()==='armas'?GK.letra:'';
const invMarcadas=()=>gkTab('armas')&&GK.tab==='armas'&&curView()==='armas'?gkMarcadas('armas'):null;   // «Solo marcados»: null si no filtra
function invFiltradas(){
  const q=fold($('#inv-q').value),g=$('#inv-g').value,u=$('#inv-u').value,ok=invOk(),sr=$('#inv-p').checked,sf=$('#inv-f').checked,le=invLetra(),mk=invMarcadas();
  return invArmas().map(invFila).filter(f=>
    (!g||f.g===g)&&(!u||f.x._src===u||(f.x._also||[]).includes(u))&&
    (!sr||!ok.has(fold(f.n)))&&(!sf||f.falta.length)&&
    (!q||fold([f.n,f.x.en||'',f.dano,f.props,f.mae,f.precio].join(' ')).includes(q))&&(!le||gkIni(LIBROS_CM.armas,f)===le)&&(!mk||mk(f)))
    .sort((a,b)=>a.n.localeCompare(b.n,'es'));
}
const invHechas=()=>{const ok=invOk();return invArmas().filter(x=>ok.has(fold(x.n))).length;};
function invCuenta(){
  const all=invArmas(),hechas=invHechas();
  const c=$('#inv-count');if(c)c.textContent=all.length?all.length+' armas · '+hechas+' revisadas':'';
  if(GK.tab==='armas'&&gkTab('armas')&&curView()==='armas'){const L=gkLibro();if(L)gkCuenta(L,'armas',INV_ALL,INV_RES);}   // la cuenta del libro dice también las revisadas
}
/* Armería (C4): con el libro, #view-armas es un libro (la carcasa gk-, gkX con GK.tab='armas'). Mismas tablas por categoría (en el orden del
   manual), mismas columnas, filtros, casilla «revisada», «Copiar tabla» y leyenda; además, la cinta de letra filtra y cada fila es una entrada
   del índice (tr.sprow con data-i en INV_RES, el orden en que se ven: por categoría y, dentro, por nombre): la casilla a la izquierda, el
   nombre y, como dato breve, el daño y la maestría (el resto de celdas sigue en la fila, oculto). La entrada es la ficha del arma en Objetos. */
let INV_ALL=[],INV_RES=[];
function renderInv(){
  const body=$('#inv-body');if(!body)return;
  const gk=gkTab('armas')&&curView()==='armas'?LIBROS_CM.armas:null;if(gk){GK.tab='armas';GK.ntxt=0;}
  {const pf=$('#gk-filtros-armas'),fb=$('#view-armas [data-gkfiltros]');   // en el libro, el panel plegado salvo que se haya abierto (C6: sin estilo «limpio», ya no se despliega solo)
   if(pf&&fb&&gk&&fb.getAttribute('aria-expanded')!=='true')pf.hidden=true;}
  const todas=invArmas().map(invFila);INV_ALL=todas;
  const keep=(sel,html)=>{const v=sel.value;sel.innerHTML=html;sel.value=[...sel.options].some(o=>o.value===v)?v:'';};
  keep($('#inv-g'),'<option value="">Todas las categorías</option>'+INV_GRUPOS.map(([k,t])=>'<option value="'+k+'">'+t+' ('+todas.filter(f=>f.g===k).length+')</option>').join(''));
  keep($('#inv-u'),'<option value="">Cualquier módulo</option>'+[...new Set(todas.flatMap(f=>[f.x._src,...(f.x._also||[])]).filter(Boolean))].map(m=>'<option>'+esc(m)+'</option>').join(''));
  if(gk)gkCintas(todas,gk);
  const l=invFiltradas(),ok=invOk(),grupos=INV_GRUPOS.map(([k,t])=>[t,l.filter(f=>f.g===k)]).filter(g=>g[1].length);
  INV_RES=grupos.flatMap(g=>g[1]);
  invCuenta();
  if(!todas.length){body.innerHTML='<div class="empty">No hay armas en los módulos activos. Activa un manual con equipo en <a href="#modulos">Módulos</a>.</div>';if(gk)gkTrasLista(gk,todas,INV_RES);return;}
  if(!l.length){body.innerHTML='<div class="empty">Nada con ese filtro.</div>';if(gk)gkTrasLista(gk,todas,INV_RES);return;}
  const gv=gk?' data-gkver':'',falta=(r,v)=>'<td class="'+(r?'invr ':'')+'invfalta"'+(v?gv:'')+' title="Falta en el compendio">?</td>';
  // el daño: con el libro, el tipo y lo que va entre paréntesis (a dos manos) en sus propios span, para que la píldora del índice quede corta
  // (el texto de la celda no cambia: «1d8 cortante (1d10 a dos manos)»)
  const dano=f=>{if(!gk)return esc(f.dano);const m=/^(\S+)( [^(]*?)?( \(.*)?$/.exec(f.dano)||[f.dano,f.dano];return esc(m[1])+(m[2]?'<span class="invtipo">'+esc(m[2])+'</span>':'')+(m[3]?'<span class="invvers">'+esc(m[3])+'</span>':'');};
  let i=0;
  body.innerHTML=grupos.map(([t,fs])=>'<h3 class="invh">'+t+' <span class="pcsub">'+fs.length+'</span></h3><div class="invsc"><table class="invt"><thead><tr><th class="invc"><span class="sr-only">Revisada</span></th><th>Arma</th><th>Daño</th><th>Propiedades</th><th>Maestría</th><th class="invr">Peso</th><th class="invr">Precio</th><th>Fuente</th></tr></thead><tbody>'
      +fs.map(f=>{const hecha=ok.has(fold(f.n)),cls=[gk&&'sprow',hecha&&'invhecha'].filter(Boolean).join(' ');
        return '<tr class="'+cls+'" data-k="'+esc(fold(f.n))+'"'+(gk?' data-i="'+(i++)+'" tabindex="0"':'')+'><td class="invc"><input type="checkbox" class="invok" aria-label="Marcar «'+esc(f.n)+'» como revisada"'+(hecha?' checked':'')+'></td>'
          +'<th scope="row">'+esc(f.n)+goA('objetos',f.n)+(f.x.en&&f.x.en!==f.n?'<i class="ven">'+esc(f.x.en)+'</i>':'')+'</th>'
          +(f.dano?'<td data-l="Daño"'+gv+'>'+dano(f)+'</td>':falta(0,1))
          +(f.props?'<td>'+f.propsL.map(q=>'<span class="invp" title="'+esc(INV_EFECTO[q.k]||'')+'">'+esc(q.t)+'</span>').join(', ')+'</td>':'<td class="invnada">—</td>')
          +(f.mae?'<td data-l="Maestría"'+gv+'>'+esc(f.mae)+'</td>':falta(0,1))
          +(f.peso?'<td class="invr">'+esc(f.peso)+'</td>':falta(1))
          +(f.precio?'<td class="invr">'+esc(f.precio)+'</td>':falta(1))
          +'<td class="invsrc">'+esc(f.fuente)+(f.falta.length?' <span class="badge" title="Datos que faltan">sin '+esc(f.falta.join(', '))+'</span>':'')+'</td></tr>';}).join('')
      +'</tbody></table></div>').join('')
    +'<details class="invleg"'+(gk?'':' open')+'><summary>Propiedades de las armas <span class="pcsub">resumen para la mesa</span></summary><dl>'
    +Object.keys(INV_EFECTO).map(k=>'<dt>'+esc(INV_PROP[k])+'</dt><dd>'+esc(INV_EFECTO[k])+'</dd>').join('')+'</dl></details>';
  if(gk)gkTrasLista(gk,todas,INV_RES);
}
function invAct(act){
  if(act==='invcopy'){
    const g=Object.fromEntries(INV_GRUPOS),l=invFiltradas();
    if(!l.length){toast('No hay filas que copiar');return;}
    const t=[['Categoría','Arma','Daño','Propiedades','Maestría','Peso','Precio'],...l.map(f=>[g[f.g],f.n,f.dano,f.props,f.mae,f.peso,f.precio])].map(r=>r.join('\t')).join('\n');
    navigator.clipboard?.writeText(t).then(()=>toast('Tabla copiada: '+l.length+' armas')).catch(()=>toast('No se pudo copiar'));
  }
}
const invFiltra=()=>{renderInv();const p=$('#gk-indice-armas');if(p)p.scrollTop=0;};   // al cambiar un filtro, el índice del libro vuelve arriba
document.addEventListener('change',e=>{
  const t=e.target;if(!t.closest)return;
  if(t.matches('.invok')){
    const tr=t.closest('tr'),ok=invOk();t.checked?ok.add(tr.dataset.k):ok.delete(tr.dataset.k);invSave();
    if($('#inv-p').checked)renderInv();else{tr.classList.toggle('invhecha',t.checked);invCuenta();}
  }else if(t.closest('#view-armas .bfilters'))invFiltra();
});
$('#inv-q').addEventListener('input',renderInv);   // sin respiro: son unas decenas de filas (como antes del libro)
// con el libro, una fila abre su arma (cmIr, con el giro de página); la celda de la casilla entera marca o desmarca (objetivo de 44 px)
$('#inv-body').addEventListener('click',e=>{
  const c=e.target.closest('tr.sprow td.invc');if(c){if(!e.target.closest('input'))c.querySelector('input')?.click();return;}
  hvGo(e,()=>'armas',()=>INV_RES);
});
$('#inv-body').addEventListener('keydown',e=>{if(!e.target.closest('input,a,button'))hvKey(e,()=>'armas',()=>INV_RES);});
export {INV_GRUPOS,INV_PROP,INV_EFECTO,MAE_EF,INV_OK,invOk,invSave,invNum,invArmas,invGrupo,invArmaPeso,invFila,invLetra,invFiltradas,invHechas,invCuenta,INV_ALL,INV_RES,renderInv,invAct,invFiltra};
