import '../libro/libro-transiciones.js';
import {$,esc,ic,SIZE,tr,TYPE} from '../nucleo/utilidades-iniciales.js';
import {allBest,crCensurada,safe} from './bestiario-datos.js';
import {render} from '../combate/combate-render.js';
import {cmSub,compFind,renderBest} from './bestiario.js';
import {SCHOOLS} from './modulos.js';
import {fold,SPELL_LIST,spLevel} from './conjuros-datos.js';
import {CM_RES,CM_TABS,cmTab,compList,LIBROS_CM} from './compendio.js';
import {cmIr,gkTab} from './compendio-libros.js';
import {INV_EFECTO,INV_PROP,invArmas,invFila,MAE_EF} from '../personajes/inventario.js';
import {VC_RES} from './compendio-criaturas.js';
import {VS_RES} from './compendio-conjuros.js';
import {ctabs,fichaFind,refreshCompView} from '../nucleo/jugador.js';
import {hbTodas,qrTodas} from './reglas.js';
import {itFind} from './crear-contenido.js';
/* ---------- compendio: rutas y páginas propias ----------
   #compendio/<apartado> es el listado; #compendio/<apartado>/<nombre> la página de un elemento.
   #criaturas y #conjuros siguen funcionando como alias. */
const CTABS=[['criaturas','Criaturas','claw'],['conjuros','Conjuros','sparkle'],['objetos','Objetos','bag'],['dotes','Dotes','star'],['clases','Clases','shield'],['subclases','Subclases','shield'],['rasgos','Rasgos de clase','bolt'],['especies','Especies','people'],['trasfondos','Trasfondos','scroll'],['reglas','Reglas','book'],['armas','Armas','sword'],['tablas','Tablas aleatorias','d20']];
const slugOf=n=>fold(n).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const fichaHref=(tab,n)=>`${(LIBROS_CM[tab]&&LIBROS_CM[tab].ruta)||'#compendio/'+tab}/${slugOf(n)}`;   // Referencia y Homebrew (C5): #referencia/<regla>, #homebrew/<regla>
const goA=(tab,n)=>`<a class="golink" href="${fichaHref(tab,n)}" title="Abrir su página" aria-label="${T('Abrir la página de')} ${esc(n)}">↗</a>`;
const goP=(tab,n)=>`<p class="golinkp"><a href="${fichaHref(tab,n)}">Abrir su página →</a></p>`;
/* ---------- ficha reducida al pasar el ratón (solo con ratón; en móvil se abre la página directamente) ----------
   Toda fila de un listado del compendio y todo enlace a un elemento (#compendio/…, #criaturas/…, #conjuros/…) la enseñan. */
function hvGo(e,tab,res){
  if(e.target.closest('a,button,select,input'))return;
  const r=e.target.closest('tr.sprow'),x=r&&res()[+r.dataset.i];
  if(x)cmIr(fichaHref(tab(),x.n));   // en el libro del compendio, con el giro de página (cmIr); en las demás listas, como siempre
}
function hvKey(e,tab,res){
  const r=e.target.closest?.('tr.sprow');if(!r||(e.key!=='Enter'&&e.key!==' '))return;
  e.preventDefault();const x=res()[+r.dataset.i];if(x)cmIr(fichaHref(tab(),x.n));
}
/* cont: las notas salen de un término subrayado de una ficha que está dentro de una ventanita o del tablero (no de la ficha del ratón); origen: «tn» o «fl» */
const HV={el:null,cur:null,t:0,x:0,y:0,cont:false,origen:'',ok:matchMedia('(hover:hover) and (pointer:fine)')};
const hvText=h=>{const d=new DOMParser().parseFromString(String(h||'').replace(/<table[\s\S]*?<\/table>/g,' ').replace(/<\/(p|li|h\d|div)>|<br\s*\/?>/g,' '),'text/html');return (d.body.textContent||'').replace(/\s+/g,' ').trim();};
const hvCut=(t,n)=>t.length>n?t.slice(0,n).replace(/\s+\S*$/,'')+'…':t;
function hvOf(el){
  const dv=el.closest('[data-hv]');   // elemento suelto de la ficha: data-hv="objetos:Daga" (o "conjuros:…"); sin enlace a su página
  if(dv){const k=dv.dataset.hv,p=k.indexOf(':'),tab=k.slice(0,p),x=itFind(tab,k.slice(p+1));return x?{tab,x,sinEnlace:true}:null;}
  const tr=el.closest('tr.sprow');
  if(tr){
    const l=tr.closest('#cm-list,#vc-list,#vs-list');if(!l)return null;
    const tab=l.id==='cm-list'?cmTab:l.id==='vc-list'?'criaturas':'conjuros',res=l.id==='cm-list'?CM_RES:l.id==='vc-list'?VC_RES:VS_RES,x=res[+tr.dataset.i];
    return x?{tab,x}:null;
  }
  const a=el.closest('a[href]');if(!a)return null;
  const m=(a.getAttribute('href')||'').match(/^#(?:compendio\/)?([a-z]+)\/([^/?#]+)$/);if(!m||!CTABS.some(t=>t[0]===m[1]))return null;
  let slug=m[2];try{slug=decodeURIComponent(slug);}catch{}
  const x=fichaFind(m[1],slug);return x?{tab:m[1],x}:null;
}
function hvHTML(tab,x,sinEnlace){
  const row=(l,v)=>v?`<div class="hvr"><b>${esc(l)}:</b> ${esc(v)}</div>`:'';
  let sub='',body='';const seen=new Set();   // términos subrayados ya usados en esta ficha
  if(tab==='criaturas'){
    sub=[tr(TYPE,x.ty||''),tr(SIZE,x.sz||''),x.cr!=null&&!crCensurada(x)?'VD '+x.cr:''].filter(Boolean).join(' · ');   // censurada (jugador): sin VD
    body=safe()?'':row('CA',x.ac!=null?String(x.ac):'')+row('PG',x.hp!=null?x.hp+(x.hd?' ('+x.hd+')':''):'');
  }else if(tab==='conjuros'){
    sub=[spLevel(x.lv),SCHOOLS[x.sch]].filter(Boolean).join(' · ');
    body=row('Lanzamiento',x.ct)+row('Alcance',x.rg)+row('Componentes',x.comp)+row('Duración',x.dur)+`<p>${hvLink(hvCut(hvText(x.d),340),seen)}</p>`;
  }else{
    sub=cmSub(tab,x)||'';
    const info=tab==='clases'?[['Característica principal',x.info?.['Característica principal']],['Dado de golpe',(x.info?.['Dado de puntos de golpe']||'').replace(/ (por nivel|per ).*/i,'')],['Salvaciones',x.info?.['Competencias en tiradas de salvación']],['Subclases',(x.sub||[]).join(', ')]]:[];
    // objetos con datos «<b>Daño:</b> …»: un párrafo por dato (el precio ya va en el subtítulo)
    const ps=tab==='objetos'&&/<p><b>/.test(x.d||'')?[...new DOMParser().parseFromString(String(x.d),'text/html').querySelectorAll('p')].map(p=>{const b=p.querySelector('b'),l=b?b.textContent.replace(/:\s*$/,'').trim():'',v=(p.textContent||'').replace(b?b.textContent:'','').replace(/\s+/g,' ').trim();return [l,v];}).filter(r=>r[1]&&fold(r[0])!=='precio'):[];
    // en un arma, las propiedades y la maestría salen como términos que, con la ficha fijada, enseñan su efecto al pasar el ratón
    const rico=r=>{
      if(tab!=='objetos'||!x.arma)return null;
      const l=fold(r[0]);
      if(l==='propiedades'){const pl=invFila(x).propsL.filter(q=>INV_EFECTO[q.k]);if(pl.length!==(x.arma.props||[]).length)return null;
        return pl.map(q=>{const nm=INV_PROP[q.k]||String(q.k).replace(/_/g,' ');return `<span class="hvt" data-hvt="prop:${esc(q.k)}" tabindex="-1">${esc(nm)}</span>${esc(q.t.slice(nm.length))}`;}).join(', ');}
      if(l==='maestria'&&x.arma.mae&&MAE_EF[fold(x.arma.mae)])return `<span class="hvt" data-hvt="mae:${esc(fold(x.arma.mae))}" tabindex="-1">${esc(x.arma.mae)}</span>`;
      return null;
    };
    body=ps.length?ps.map(r=>`<p>${r[0]?`<b>${hvLink(r[0],seen)}:</b> `:''}${rico(r)??hvLink(hvCut(r[1],220),seen)}</p>`).join(''):info.map(r=>row(r[0],r[1])).join('')||`<p>${hvLink(hvCut(hvText(x.d),380),seen)}</p>`;
  }
  return `<h4>${esc(x.base||x.n)}</h4>${sub?`<div class="hvs">${esc(sub)}</div>`:''}${body}${sinEnlace?'':'<div class="hvf">Clic para abrir su página</div>'}`;
}
/* Ficha que se fija: si el ratón se queda quieto sobre el elemento, la ficha enseña una barra de carga (HV_FIJA ms) y después queda fija (HV_VIDA ms) para poder entrar en ella.
   Ya fijada, los términos subrayados (propiedades y maestría de un arma, y reglas como Ventaja, Derribado o Clase de armadura) enseñan su definición en una nota al pasar el ratón.
   Las notas se encadenan: una nota también trae sus propios términos subrayados (hasta HV_NOTAS niveles). Mientras el ratón esté dentro de la ficha o de una nota, no se cierra. */
const HV_FIJA=1300,HV_VIDA=9000,HV_NOTAS=4;
/* Términos que se subrayan y a qué nota llevan: «prop:…» (propiedad de arma), «mae:…» (maestría) o «regla:Nombre» (entrada de Reglas del compendio, con su texto real) */
const HV_ENL=[['\\bLigera\\b','prop:ligera'],['\\b[Dd]erribad[ao]\\b','regla:Derribado'],['\\b[Dd]esventaja\\b','regla:Desventaja'],['\\b[Vv]entaja\\b','regla:Ventaja'],
  ['\\b[Cc]lase de armadura\\b|\\bCA\\b','regla:Clase de armadura'],['\\b[Aa]cción adicional\\b','regla:Acción adicional'],['\\b[Aa]taques? de oportunidad\\b','regla:Ataques de oportunidad'],
  ['\\b[Tt]iradas? de ataque\\b','regla:Tirada de ataque'],['\\bbonificador de competencia\\b','regla:Competencia'],['\\b[Vv]elocidad\\b','regla:Velocidad']];
const HV_ENL_RE=new RegExp(HV_ENL.map(l=>'('+l[0]+')').join('|'),'g');
function hvDef(k,etq){   // qué dice la nota de un término; null si no hay definición (el término no se subraya)
  const i=k.indexOf(':'),tp=k.slice(0,i),id=k.slice(i+1);
  if(tp==='prop'){const t=INV_EFECTO[id];return t?{tit:INV_PROP[id]||id.replace(/_/g,' '),txt:t}:null;}
  if(tp==='mae'){const t=MAE_EF[id];return t?{tit:'Maestría: '+(etq||id),txt:t}:null;}
  if(tp==='regla'){const r=compFind('reglas',id);return r?{tit:r.n,txt:hvCut(hvText(r.d),520),href:fichaHref('reglas',r.n),tab:'reglas',ref:r.n}:null;}
  return null;
}
/* Subraya, en una ficha ya pintada (la de una ventanita o la de una nota del tablero), los mismos términos que subraya la ficha del ratón (HV_ENL):
   cada uno una vez por ficha, solo en texto corrido (no en enlaces, botones, campos ni títulos). «self» es el término de la propia ficha (una regla no se subraya a sí misma). */
function hvSubraya(cont,self=''){
  if(!cont)return;
  const seen=new Set(),ns=[],w=document.createTreeWalker(cont,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.nodeValue.trim()&&n.parentElement&&!n.parentElement.closest('a,button,input,select,textarea,script,style,.hvt,h1,h2,h3,h4,th,[data-hv]')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});
  while(w.nextNode())ns.push(w.currentNode);
  for(const n of ns){
    const t=n.nodeValue;let i=0,frag=null;
    for(const m of t.matchAll(HV_ENL_RE)){
      const k=HV_ENL[m.findIndex((v,j)=>j>0&&v!==undefined)-1][1];
      if(k===self||seen.has(k)||!hvDef(k))continue;
      seen.add(k);frag=frag||document.createDocumentFragment();
      const s=document.createElement('span');s.className='hvt';s.dataset.hvt=k;s.tabIndex=-1;s.textContent=m[0];
      frag.append(t.slice(i,m.index),s);i=m.index+m[0].length;
    }
    if(frag){frag.append(t.slice(i));n.replaceWith(frag);}
  }
}
/* Texto plano → HTML con los términos conocidos subrayados (cada uno una vez por ficha; «self» es el término de la propia nota) */
function hvLink(txt,seen=new Set(),self=''){
  txt=String(txt);let out='',i=0;
  for(const m of txt.matchAll(HV_ENL_RE)){
    const k=HV_ENL[m.findIndex((v,j)=>j>0&&v!==undefined)-1][1];
    if(k===self||seen.has(k)||!hvDef(k))continue;
    seen.add(k);out+=esc(txt.slice(i,m.index))+`<span class="hvt" data-hvt="${esc(k)}" tabindex="-1">${esc(m[0])}</span>`;i=m.index+m[0].length;
  }
  return out+esc(txt.slice(i));
}
const hvDentro=n=>n instanceof Node&&!!((HV.el&&HV.el.contains(n))||(HV.nodes||[]).some(x=>x.contains(n)));
function hvNotaEl(i){
  HV.nodes=HV.nodes||[];
  if(!HV.nodes[i]){const n=document.createElement('div');n.className='hvcard hvnota';n.setAttribute('role','tooltip');n.hidden=true;n.style.zIndex=61+i;document.body.append(n);HV.nodes[i]=n;}
  return HV.nodes[i];
}
function hvNotaHide(desde=0){clearTimeout(HV.tn);(HV.nodes||[]).forEach((n,i)=>{if(i>=desde){n.hidden=true;n.dataset.k='';}});}
function hvHide(){clearTimeout(HV.t);clearTimeout(HV.tp);clearTimeout(HV.tv);hvNotaHide();HV.cur=null;HV.fija=false;HV.cont=false;HV.dentro=false;HV.href='';if(HV.el){HV.el.hidden=true;HV.el.classList.remove('cargando','fija','ir');}}
function hvVida(ms=HV_VIDA){clearTimeout(HV.tv);HV.tv=setTimeout(()=>{if((HV.fija||HV.cont)&&!HV.dentro)hvHide();},ms);}
function hvFija(){
  if(!HV.el||HV.el.hidden)return;
  HV.fija=true;HV.el.classList.remove('cargando');HV.el.classList.add('fija');HV.el.classList.toggle('ir',!!HV.href);
  const ts=HV.el.querySelector('.hvt')?'Pasa el ratón por lo subrayado':'';
  let f=HV.el.querySelector('.hvf');if(!f){f=document.createElement('div');f.className='hvf';HV.el.append(f);}
  f.textContent=[ts,HV.href?'clic para abrir su página':'','Esc para cerrar'].filter(Boolean).join(' · ').replace(/^./,c=>c.toUpperCase());
  hvPon();hvVida();
}
function hvPon(){   // coloca la ficha junto al cursor sin salirse de la ventana
  const w=HV.el.offsetWidth,h=HV.el.offsetHeight,vw=innerWidth,vh=innerHeight;
  let l=HV.px+16,t=HV.py+18;if(l+w>vw-8)l=Math.max(8,HV.px-w-16);if(t+h>vh-8)t=Math.max(8,vh-h-8);
  HV.el.style.left=l+'px';HV.el.style.top=t+'px';
}
function hvShow(el){
  const it=hvOf(el);if(!it)return;
  if(!HV.el){HV.el=document.createElement('div');HV.el.className='hvcard';HV.el.setAttribute('role','tooltip');document.body.append(HV.el);}
  HV.px=HV.x;HV.py=HV.y;HV.href=it.sinEnlace?'':fichaHref(it.tab,it.x.n);
  HV.el.innerHTML=hvHTML(it.tab,it.x,it.sinEnlace);HV.el.hidden=false;HV.fija=false;HV.dentro=false;
  hvPon();
  HV.el.classList.remove('fija');void HV.el.offsetWidth;HV.el.classList.add('cargando');   // reinicia la barra de carga
  HV.tp=setTimeout(hvFija,HV_FIJA);
}
function hvNota(t,i){   // nota i de la cadena, junto al término t
  if(i>=HV_NOTAS)return;
  const k=t.dataset.hvt||'',d=hvDef(k,t.textContent);if(!d)return;
  const n=hvNotaEl(i);
  if(n.hidden||n.dataset.k!==k){
    hvNotaHide(i+1);
    n.dataset.k=k;n.dataset.href=d.href||'';n.dataset.tab=d.tab||'';n.dataset.ref=d.ref||'';n.classList.toggle('ir',!!d.href);
    n.innerHTML=`<h4>${esc(d.tit)}</h4><p>${hvLink(d.txt,new Set(),k)}</p>${d.href?`<div class="hvf">${HV.cont?'Clic para abrir su ficha':'Clic para abrir su página'}</div>`:''}`;
    n.hidden=false;
  }
  n.style.zIndex=(HV.cont?99900:61)+i;   // las de una ventanita o del tablero van sobre ellos
  const r=t.getBoundingClientRect(),w=n.offsetWidth,h=n.offsetHeight,vw=innerWidth,vh=innerHeight;
  let l=Math.min(Math.max(8,r.left),vw-w-8),y=r.bottom+6;if(y+h>vh-8)y=Math.max(8,r.top-h-6);
  n.style.left=l+'px';n.style.top=y+'px';
}
document.addEventListener('mousemove',e=>{HV.x=e.clientX;HV.y=e.clientY;});
document.addEventListener('mouseover',e=>{
  if(!HV.ok.matches||!(e.target instanceof Element))return;
  if(hvDentro(e.target)){   // el ratón está en la ficha fijada o en una de sus notas: no es otro elemento
    HV.dentro=true;clearTimeout(HV.tv);clearTimeout(HV.t);
    if(!HV.fija&&!HV.cont)return;
    const cont=e.target.closest('.hvcard'),nivel=cont===HV.el?0:(HV.nodes||[]).indexOf(cont)+1,t=e.target.closest('.hvt');
    clearTimeout(HV.tn);
    if(t)HV.tn=setTimeout(()=>hvNota(t,nivel),60);   // la nota que sale de un término es la siguiente a la de su ficha
    else HV.tn=setTimeout(()=>hvNotaHide(nivel),320);   // fuera de un término se cierran las notas de ese nivel y las de después (con un respiro para llegar a ellas)
    return;
  }
  const tc=e.target.closest('.hvt');
  if(tc&&tc.closest('.tn-cuerpo,.hvflot-body')){   // un término subrayado de una ventanita o de una nota del tablero: su nota sale al pasar por él, como en la ficha del ratón
    clearTimeout(HV.t);clearTimeout(HV.tn);clearTimeout(HV.tv);
    if(!HV.cont){hvHide();HV.cont=true;}
    HV.cur=null;HV.origen=tc.closest('.tn-cuerpo')?'tn':'fl';
    HV.tn=setTimeout(()=>{if(HV.cont&&tc.isConnected)hvNota(tc,0);},90);return;
  }
  const el=e.target.closest('tr.sprow,a[href^="#"],[data-hv]');
  if(HV.cont){   // las notas de un término se cierran con un respiro, por si el ratón va hacia ellas
    clearTimeout(HV.tv);HV.tv=setTimeout(()=>{if(HV.cont&&!HV.dentro)hvHide();},350);
    if(!el)return;
  }
  const abre=()=>{HV.cur=el;HV.t=setTimeout(()=>{if(HV.cur===el&&el.isConnected)hvShow(el);},220);};
  if(el===HV.cur){if(HV.fija)clearTimeout(HV.t);return;}
  if(HV.fija){   // fijada: de camino a la ficha el ratón pasa por otras filas; solo se cambia si se queda en ellas
    clearTimeout(HV.t);if(!el)return;
    HV.t=setTimeout(()=>{if(HV.dentro)return;hvHide();abre();},350);return;
  }
  hvHide();if(!el)return;abre();
});
document.addEventListener('mouseout',e=>{
  if(HV.cont){
    if(hvDentro(e.target)&&!hvDentro(e.relatedTarget))HV.dentro=false;
    const rt=e.relatedTarget;
    if(!hvDentro(rt)&&!(rt instanceof Element&&rt.closest('.hvt'))){clearTimeout(HV.tv);HV.tv=setTimeout(()=>{if(HV.cont&&!HV.dentro)hvHide();},450);}
    return;
  }
  if(HV.fija&&hvDentro(e.target)&&!hvDentro(e.relatedTarget)){HV.dentro=false;hvVida(2500);return;}   // al salir de la cadena aún queda un momento por si se vuelve a entrar
  if(HV.cur&&!HV.fija&&!HV.cur.contains(e.relatedTarget))hvHide();   // fijada, solo la cierra el tiempo, Esc o ir a otro elemento
});
document.addEventListener('click',e=>{   // clic en la ficha o en una nota (fuera de un término): abre su página
  if(!(HV.fija||HV.cont)||!(e.target instanceof Element)||!hvDentro(e.target)||e.target.closest('.hvt'))return;
  const c=e.target.closest('.hvcard');
  if(HV.cont){   // la nota de un término de una ventanita o del tablero: su ficha se abre aquí mismo (otra ventanita o nota), sin salir de la pantalla
    const o={tab:c.dataset.tab,ref:c.dataset.ref,tablero:HV.origen==='tn'};
    if(o.tab&&o.ref){hvHide();document.dispatchEvent(new CustomEvent('hdm-hv-abre',{detail:o}));}
    return;
  }
  const h=c===HV.el?HV.href:c.dataset.href;
  if(h){hvHide();location.hash=h;}
});
for(const ev of ['scroll','click','keydown','hashchange'])addEventListener(ev,e=>{if(hvDentro(e.target)&&ev!=='keydown')return;if(ev==='keydown'&&HV.fija&&e.key!=='Escape')return;hvHide();},true);
function route(){
  const [a,b,c]=location.hash.slice(1).split('/').map(s=>{try{return decodeURIComponent(s);}catch{return s;}});
  if(a==='criaturas'||a==='conjuros')return {page:'compendio',tab:a,slug:b||''};
  if(a==='compendio')return {page:'compendio',tab:CTABS.some(x=>x[0]===b)?b:'',slug:c||''};
  if(a==='campana')return {page:'campana',tab:b||'',slug:c||''};
  if(a==='jugadores')return {page:'campana',tab:'jugadores',slug:''};
  if(a==='personajes')return {page:'personajes',slug:b||''};
  if(a==='diario')return {page:'diario',slug:b||''};   // el libro del diario de un personaje (D1)
  if(a==='cronica')return {page:'cronica',slug:b||''};   // La Crónica (tanda 4): #cronica[/<cinta o id de sesión>]
  if(a==='mapas')return {page:'mapas',slug:b||''};   // la sección «Mapas»: #mapas[/<id del mapa>]
  if(a==='puzles')return {page:'puzles',slug:b||''};   // los Puzles: #puzles[/<id>]
  if(a==='mapa')return {page:'mapa',slug:b||''};   // Consultar mapa: #mapa[/<id de lugar>]
  if(a==='referencia'||a==='homebrew')return {page:a,tab:'',slug:b||''};   // libros de Referencia y Homebrew (C5): la regla abierta
  if(a==='mesa-master')return {page:'mesa-master',slug:b||''};   // el libro Mesa del máster (tanda 1): #mesa-master[/<página>]
  return {page:a||'inicio'};
}
const viewOf=r=>r.page==='campana'&&(r.tab==='jugadores'||r.tab==='encuentros')?r.tab:r.page!=='compendio'?r.page:r.slug?(gkTab(r.tab)?LIBROS_CM[r.tab].vista:'ficha'):r.tab==='criaturas'||r.tab==='conjuros'||r.tab==='armas'?r.tab:'compendio';   // con el libro (C1), la entrada de un apartado de #view-compendio se abre en su página derecha
const curView=()=>viewOf(route());
function renderCmNav(tab){
  const n={criaturas:allBest().length,conjuros:SPELL_LIST.length};for(const[k] of CM_TABS)n[k]=compList(k).length;n.armas=invArmas().length;
  const ls=ctabs().map(([k,l,i])=>({k,l,i,n:n[k]||'',on:k===tab}));   // la misma lista para la barra de apartados y para «Cambiar de libro»
  const html=ls.map(o=>`<a href="#compendio/${o.k}" role="tab" aria-selected="${o.on}">${ic(o.i)} ${o.l}<span class="pcsub">${o.n}</span></a>`).join('');
  document.querySelectorAll('[data-cmnav]').forEach(el=>el.innerHTML=html);
  const ms=document.querySelectorAll('.gk-libro [data-gklibros-lista]');   // «Cambiar de libro» de todos los libros (los apartados y, tras ellos, Referencia y Homebrew, C5)
  if(ms.length){const cn=k=>{try{return (k==='referencia'?qrTodas():hbTodas()).length||'';}catch{return '';}};   // (al arrancar, QR_SECS aún no existe)
    const ex=['referencia','homebrew'].map(k=>({k,h:LIBROS_CM[k].ruta,l:LIBROS_CM[k].ap,i:LIBROS_CM[k].ic,n:cn(k),on:k===tab}));
    const h2=ls.map(o=>`<li><a href="#compendio/${o.k}"${o.on?' aria-current="page"':''}>${ic(o.i)}<span class="gk-menu-t">${o.l}</span><span class="gk-menu-n">${o.n}</span></a></li>`).join('')
      +ex.map(o=>`<li><a href="${o.h}"${o.on?' aria-current="page"':''}>${ic(o.i)}<span class="gk-menu-t">${o.l}</span><span class="gk-menu-n">${o.n}</span></a></li>`).join('');ms.forEach(m=>m.innerHTML=h2);}
}
function safeApply(){
  const on=safe(),b=$('#safe-btn');document.documentElement.toggleAttribute('data-seguro',on);
  if(b){b.setAttribute('aria-pressed',String(on));b.classList.toggle('on',on&&Store.campaigns.rol()!=='jugador');(b.closest('#pf-pantalla')||b).hidden=Store.campaigns.rol()==='jugador';}   // en Preferencias: el jugador no ve la sección «Pantalla»
  try{render();}catch(e){}try{refreshCompView();}catch(e){}try{if(!$('#bestmodal').hidden)renderBest();}catch(e){}
}
export {CTABS,slugOf,fichaHref,goA,goP,hvGo,hvKey,HV,hvText,hvCut,hvOf,hvHTML,HV_FIJA,HV_VIDA,HV_NOTAS,HV_ENL,HV_ENL_RE,hvDef,hvLink,hvSubraya,hvDentro,hvNotaEl,hvNotaHide,hvHide,hvVida,hvFija,hvPon,hvShow,hvNota,route,viewOf,curView,renderCmNav,safeApply};
