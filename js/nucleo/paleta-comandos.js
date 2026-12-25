import './jugador.js';
import {$,CLABEL,esc,esApp,ic,SIZE,tr,TYPE} from './utilidades-iniciales.js';
import {allBest,crCensurada,safe,tkey} from '../compendio/bestiario-datos.js';
import {save,state,undoStack} from '../combate/estado-combate.js';
import {applyHP,combateEnCurso,fac,get,next,prev,toast,undoLbls} from '../combate/combate.js';
import {cbIr,cbOn,cbPag,render} from '../combate/combate-render.js';
import {crCensuraHTML,sbHTML} from '../compendio/ficha-criatura.js';
import {bOtherView,cmSub,TY_ONE} from '../compendio/bestiario.js';
import {btAcc,openBest,syncModalOpen} from '../compendio/compendio-dar.js';
import {undo} from '../combate/combate-acciones.js';
import {SCHOOLS} from '../compendio/modulos.js';
import {crPropia} from '../compendio/modulo-campana.js';
import {fold,SPELL_LIST,spLevel} from '../compendio/conjuros-datos.js';
import {_set_CM_ALL,CM_TABS,compList} from '../compendio/compendio.js';
import {CTABS,fichaHref,hvDef,hvHTML,hvOf,hvSubraya,slugOf} from '../compendio/compendio-rutas.js';
import {esJug,fichaFind,JUG_NO,pjEsMio} from './jugador.js';
import {CLSC,CLSN,PJ,PJC,PJROL,pjCargado,pjLoad,pjStatM} from '../personajes/personajes-motor.js';
import {pjGet} from '../personajes/personajes.js';
import {relBox} from '../notas/relaciones.js';
import {lkActivo} from './descansos-bloqueo-y-aspecto.js';
import {mmPaleta} from '../mesa/mesa-master.js';
/* ---------- índice común del compendio y la campaña ----------
   Lista plana {ty,k,n,en,sub,nf,ef,ruta,href} de criaturas, conjuros y lo de cada pestaña del compendio, con los nombres ya normalizados
   (sin tildes ni mayúsculas) y una clave estable «pestaña:slug». Se hace la primera vez que se consulta y se tira cuando cambian los módulos
   (refreshMods), las criaturas propias, las tablas, el homebrew de la campaña o su configuración. Lo que puede ver cada rol y el modo seguro
   NO se guardan aquí: se aplican al consultar. Como un jugador ya lee otros módulos (modVeJug), el índice recuerda con qué campaña y rol
   se hizo y se rehace si cambian (con «Ver como jugador» el rol cambia sin recargar). Lo usa la paleta (Ctrl+K) y lo usarán los libros. */
const Indice=(()=>{
  let L=null,firma='';
  const firmaAhora=()=>{try{return Store.campaigns.active()+'|'+Store.campaigns.rol();}catch{return '';}};
  function hace(){
    const out=[],ya=new Set();
    const add=(ty,k,n,en,sub,extra)=>{
      n=String(n||'');if(!n)return;
      const ruta=ty+':'+slugOf(n);if(ya.has(ruta))return;ya.add(ruta);   // dos nombres con el mismo slug: la ficha abre el primero (fichaFind), así que solo se indexa ese
      en=en&&String(en)!==n?String(en):'';
      out.push({ty,k,n,en,sub:sub||'',nf:fold(n),ef:fold(en),ruta,href:fichaHref(ty,n),...extra});
    };
    for(const m of allBest())add('criaturas',tkey(m),m.n,m.en,[tr(SIZE,m.sz||''),tr(TYPE,m.ty||'')].filter(Boolean).join(' · '),{cr:m.cr});
    for(const s of SPELL_LIST)add('conjuros','conjuros:'+s.n,s.n,s.en,[spLevel(s.lv),SCHOOLS[s.sch],s.ab||s.book].filter(Boolean).join(' · '));
    for(const[tab] of CM_TABS)for(const x of compList(tab)){
      if(tab==='rasgos'&&x.tipo==='Subclase')continue;   // ya salen en Subclases
      add(tab,tab+':'+x.n,x.n,x.en,cmSub(tab,x),{mag:tab==='objetos'&&x.k==='magico',hb:tab==='reglas'&&!!x._mine});
    }
    return out;
  }
  function lista(){const f=firmaAhora();if(!L||f!==firma){try{L=hace();}catch(e){L=[];}firma=f;}return L;}
  // lo que un jugador no ve: tablas, objetos mágicos y las reglas homebrew propias del máster (las criaturas sí: su ficha sale censurada)
  const veJug=e=>e.ty!=='tablas'&&!e.mag&&!e.hb;
  // por nombre español o inglés: igual, empieza por, una palabra empieza por, lo contiene; y si no, todas las palabras en cualquier orden
  // («bola fuego», «rojo dragon»), primero si todas son comienzo de palabra
  function busca(q,max=50){
    const fq=fold(q).replace(/\s+/g,' ');if(!fq)return {total:0,res:[]};
    const jug=esJug(),out=[],w=' '+fq,ps=fq.split(' '),varias=ps.length>1,wp=ps.map(p=>' '+p);
    for(const e of lista()){
      if(jug&&!veJug(e))continue;
      let p=e.nf===fq||e.ef===fq?0:e.nf.startsWith(fq)?1:e.ef&&e.ef.startsWith(fq)?2:e.nf.includes(w)||e.ef.includes(w)?3:e.nf.includes(fq)||e.ef.includes(fq)?4:-1;
      if(p<0&&varias){const a=' '+e.nf+' '+e.ef;if(ps.every(x=>a.includes(x)))p=wp.every(x=>a.includes(x))?5:6;}
      if(p>=0)out.push([p,e]);
    }
    out.sort((a,b)=>a[0]-b[0]||a[1].n.localeCompare(b[1].n,'es'));
    return {total:out.length,res:out.slice(0,max).map(x=>x[1])};
  }
  return {lista,busca,veJug,invalida(){L=null;_set_CM_ALL(null);}};   // también la lista guardada del apartado abierto del compendio (renderCompendio)
})();
/* ---------- fichas flotantes ----------
   Una ficha en una ventanita propia, para consultarla sin salir de la pantalla en la que se está (el combate). Cada tipo tiene su formato (TIPOS):
   la criatura y el personaje, su statblock; el conjuro, su carta entera; el objeto, la dote, la regla y la tabla, su ficha de la página del compendio
   (renderFicha, con sus acciones: añadir al combate, dar a un personaje…); la clase, la subclase, el rasgo, la especie y el trasfondo, que son textos
   largos, el resumen de la ficha reducida del ratón (hvHTML), con «Completa» para ver la entera. Cada tipo lleva su etiqueta y su color en el borde
   (el personaje, el de su clase). Se mueve arrastrando la barra (o con las flechas estando en ella), se redimensiona por la esquina y se cierra con ✕ o
   Esc. Hay varias a la vez (MAX); abrir una que ya está abierta solo la sube. Un enlace a otra ficha desde dentro abre otra ventana, no navega.
   «↗» sí lleva a la página de la ficha. Los personajes (tab «personajes») se identifican por su id, no por el nombre. */
const Flota=(()=>{
  const MAX=5,Z0=70;let zTop=Z0;
  // m: cómo se abre («full» la ficha entera, «res» el resumen); w: ancho al abrir
  const TIPOS={criaturas:{m:'full',w:500},personajes:{m:'full',w:500},conjuros:{m:'full',w:440},objetos:{m:'full',w:420},armas:{m:'full',w:420},dotes:{m:'full',w:420},reglas:{m:'full',w:420},tablas:{m:'full',w:440}};
  const ETQ={...TY_ONE,armas:'Arma',personajes:'Personaje'};
  const lista=()=>[...document.querySelectorAll('.hvflot')];
  const sube=w=>{w.style.zIndex=++zTop;};
  const quita=w=>{w.remove();if(!lista().length)zTop=Z0;};
  const quitaTodas=()=>{lista().forEach(w=>w.remove());zTop=Z0;};
  const nomDe=(tab,x)=>tab==='personajes'?x.nombre||'Personaje':x.base||x.n;
  function dato(tab,slug){   // la entrada (o el personaje, con lo que su rol puede ver) que enseña una ventana
    if(tab!=='personajes')return fichaFind(tab,slug);
    try{if(!pjCargado)pjLoad();const s=pjGet(slug);return s&&(PJROL==='dm'||pjEsMio(s.real))?s.f:null;}catch{return null;}
  }
  function pon(w,l,t){   // la barra siempre queda a la vista
    const r=w.getBoundingClientRect();
    w.style.left=Math.round(Math.min(Math.max(l,56-r.width),innerWidth-56))+'px';
    w.style.top=Math.round(Math.min(Math.max(t,0),innerHeight-40))+'px';
  }
  function pjHTML(f){   // statblock del personaje, el mismo de «Statblock» en su hoja (generado desde su clase y lo equipado), con los PG de ahora
    const mx=Ficha.hpMax(f);
    return `<p class="hvs hvflot-pg">${T('PG')} ${f.hp}/${mx}${f.temp?` +${f.temp}`:''}</p>`+sbHTML(pjStatM(f),null,{compact:true});
  }
  /* el cuerpo de una ficha en cualquier contenedor (la ventana flotante y las notas del tablero): modo «full» la ficha entera, «res» el resumen */
  function rellena(cuerpo,tab,slug,modo,sinRel){
    const x=dato(tab,slug);
    if(!x)cuerpo.innerHTML=`<div class="empty">${tab==='personajes'?'Este personaje ya no está.':'Esta entrada ya no está en tus módulos activos.'}</div>`;
    else if(tab==='personajes'){try{cuerpo.innerHTML=pjHTML(x);}catch(e){cuerpo.innerHTML='<div class="empty">No se pudo preparar el statblock de este personaje.</div>';}}
    else if(modo==='full'){renderFicha(tab,slug,cuerpo,null,!sinRel);hvSubraya(cuerpo,tab==='reglas'?'regla:'+x.n:'');}   // los términos subrayados (Ventaja, Derribado, CA…) enseñan su nota al pasar el ratón, como en la ficha del compendio
    else cuerpo.innerHTML=hvHTML(tab,x,true);   // el resumen es la misma ficha del ratón, con sus términos subrayados
    cuerpo.scrollTop=0;
    return !!x;
  }
  function pinta(w,modo){
    const tab=w.dataset.tab,slug=w.dataset.slug,b=w.querySelector('[data-fl="full"]');
    const ayuda=modo==='full'?'Ver solo el resumen':'Ver la ficha completa';
    w.dataset.modo=modo;b.textContent=modo==='full'?'Resumen':'Completa';b.title=ayuda;b.setAttribute('aria-label',ayuda);b.setAttribute('aria-pressed',String(modo==='full'));
    b.hidden=tab==='personajes';   // el personaje solo tiene su statblock
    rellena(w.querySelector('.hvflot-body'),tab,slug,modo);
  }
  /* lo que necesita el tablero del máster (js/solo-app/tablero.js) para pintar una ficha como nota: su título, su etiqueta, su modo de apertura y su color */
  const meta=(tab,slug)=>{const x=dato(tab,slug);if(!x)return null;let color='';if(tab==='personajes'){try{color=x.niveles[0]&&CLSC[x.niveles[0].c]||'#c9a14a';}catch{}}
    return {titulo:nomDe(tab,x),etq:ETQ[tab]||'Ficha',modo:(TIPOS[tab]||{m:'res'}).m,color};};
  /* ¿la paleta abre la ficha en una ventana? En el combate siempre; en el resto de pantallas de sesión (campaña, ventana de mesa), solo en la app, donde además se puede fijar en el tablero */
  const enSesion=()=>{const R=document.documentElement,p=R.dataset.page;return p==='combate'||(esApp()&&(['campana','jugadores','encuentros','mesa'].includes(p)||(p==='mesa-master'&&R.classList.contains('mm-pantalla'))));};   // la ventana de mesa: la página «Pantalla del máster» (clase mm-pantalla)
  function arrastra(w,e){
    const r=w.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top,bar=e.currentTarget;
    try{bar.setPointerCapture(e.pointerId);}catch{}   // el puntero sigue a la barra aunque salga de ella
    w.classList.add('mueve');
    const mueve=ev=>pon(w,ev.clientX-dx,ev.clientY-dy);
    const fin=()=>{w.classList.remove('mueve');bar.removeEventListener('pointermove',mueve);bar.removeEventListener('pointerup',fin);bar.removeEventListener('pointercancel',fin);};
    bar.addEventListener('pointermove',mueve);bar.addEventListener('pointerup',fin);bar.addEventListener('pointercancel',fin);
  }
  /* abre la ficha de «ref»: el nombre en el compendio o, en «personajes», el id del personaje; false si no existe (quien llama navega como siempre) */
  function abre(tab,ref){
    const slug=tab==='personajes'?String(ref):slugOf(ref),x=dato(tab,slug);if(!x)return false;
    const k=tab+':'+slug,ya=lista().find(v=>v.dataset.k===k),cfg=TIPOS[tab]||{m:'res',w:380};
    if(ya){sube(ya);setTimeout(()=>ya.querySelector('.hvflot-bar').focus(),0);return true;}
    while(lista().length>=MAX)quita(lista()[0]);
    const w=document.createElement('div'),i=lista().length,nom=nomDe(tab,x);
    w.className='hvflot';w.setAttribute('role','dialog');w.setAttribute('aria-label',`${ETQ[tab]||'Ficha'}: ${nom}`);
    Object.assign(w.dataset,{k,tab,slug});w.style.width=Math.min(cfg.w,innerWidth-16)+'px';
    if(tab==='personajes'){try{w.style.setProperty('--hvf',x.niveles[0]&&CLSC[x.niveles[0].c]||'#c9a14a');}catch{}}   // el color de su clase
    w.innerHTML=`<div class="hvflot-bar" tabindex="0" title="Arrastra para mover"><span class="hvflot-k">${esc(ETQ[tab]||'Ficha')}</span><span class="hvflot-t">${esc(nom)}</span>`
      +`<button type="button" class="btn ghost" data-fl="full" aria-pressed="false"></button>`
      +(esApp()&&window.__Tablero?`<button type="button" class="btn ghost" data-fl="fijar" title="Fijar en el tablero" aria-label="Fijar en el tablero">Fijar</button>`:'')
      +`<button type="button" class="btn ghost" data-fl="page" title="Abrir su página (sales de esta pantalla)" aria-label="Abrir su página">↗</button>`
      +`<button type="button" class="btn ghost" data-fl="x" title="Cerrar (Esc)" aria-label="Cerrar">✕</button></div><div class="hvflot-body"></div>`;
    document.body.append(w);sube(w);pinta(w,cfg.m);
    const r=w.getBoundingClientRect();pon(w,innerWidth-r.width-24-i*26,84+i*26);   // en cascada desde la esquina superior derecha
    w.addEventListener('pointerdown',()=>sube(w),true);
    w.querySelector('.hvflot-bar').addEventListener('pointerdown',e=>{if(e.button||e.target.closest('button'))return;e.preventDefault();arrastra(w,e);});
    w.addEventListener('click',e=>{
      const b=e.target.closest('[data-fl]');
      if(b){
        if(b.dataset.fl==='x')quita(w);
        else if(b.dataset.fl==='fijar'){const T=window.__Tablero;if(T&&T.fija(w.dataset.tab,w.dataset.slug,{modo:w.dataset.modo}))quita(w);}
        else if(b.dataset.fl==='page'){const o=dato(w.dataset.tab,w.dataset.slug);location.hash=w.dataset.tab==='personajes'?'#personajes/'+encodeURIComponent(w.dataset.slug):fichaHref(w.dataset.tab,o?o.n:ref);}
        else{const full=w.dataset.modo!=='full';pinta(w,full?'full':'res');if(full&&w.offsetWidth<480)w.style.width=Math.min(520,innerWidth-16)+'px';pon(w,w.offsetLeft,w.offsetTop);}
        return;
      }
      const tv=e.target.closest('.hvt'),dv=tv&&hvDef(tv.dataset.hvt);   // término subrayado: un clic abre su nota como otra ventanita
      if(dv&&dv.tab&&dv.ref){e.preventDefault();e.stopPropagation();abre(dv.tab,dv.ref);return;}
      const a=e.target.closest('a[href]'),o=a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey?hvOf(a):null;   // enlace a otra ficha del compendio: otra ventana, sin salir de aquí
      if(o){e.preventDefault();e.stopPropagation();abre(o.tab,o.x.n);}
    });
    w.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();quita(w);return;}
      if(e.target.classList.contains('hvflot-bar')&&e.key.startsWith('Arrow')){
        e.preventDefault();const p=e.shiftKey?64:16,r=w.getBoundingClientRect();
        pon(w,r.left+(e.key==='ArrowLeft'?-p:e.key==='ArrowRight'?p:0),r.top+(e.key==='ArrowUp'?-p:e.key==='ArrowDown'?p:0));
      }
      if(!e.ctrlKey&&!e.metaKey&&!e.altKey)e.stopPropagation();   // los atajos del combate (espacio, flechas, c, b, 1-4…) no actúan desde dentro de la ventana
    });
    setTimeout(()=>w.isConnected&&w.querySelector('.hvflot-bar').focus(),0);   // tras cerrarse la paleta, que al cerrar devuelve el foco a donde estaba
    return true;
  }
  // la nota de un término subrayado (p. ej. una regla) se abre como ventanita, o fijada en el tablero si el término estaba en una de sus notas
  document.addEventListener('hdm-hv-abre',e=>{const d=e.detail||{};if(!d.tab||!d.ref)return;const T=window.__Tablero;if(d.tablero&&T&&T.fija(d.tab,d.ref))return;abre(d.tab,d.ref);});
  addEventListener('resize',()=>lista().forEach(w=>pon(w,w.offsetLeft,w.offsetTop)));
  try{new MutationObserver(()=>{if(lkActivo())quitaTodas();}).observe($('#lockscr'),{attributes:true,attributeFilter:['hidden']});}catch{}   // con la pantalla bloqueada no queda ninguna ficha a la vista
  return {abre,quitaTodas,lista,rellena,meta,dato,enSesion};
})();
/* ---------- paleta de comandos (Ctrl+K, ⌘K en Mac) ----------
   Ir a una página, abrir la ficha de algo del compendio o, para el máster con un combate en marcha, pasar turno y aplicar daño o curación
   («daño goblin 2d6+3»). Los comandos usan las funciones de siempre (applyHP, next, prev, undo), así que quedan en el registro y se deshacen.
   No sustituye al buscador con filtros (B y Ctrl+F en la app de escritorio): lo complementa. */
let paletaFija=false;   // Mayús+Intro en la paleta: la ficha se fija en el tablero (app) en vez de salir en una ventana
function muestra(tab,ref){
  const T=window.__Tablero;
  if(paletaFija&&esApp()&&T&&T.disponible()&&T.fija(tab,ref))return true;
  return Flota.enSesion()&&Flota.abre(tab,ref);
}
const Paleta=(()=>{
  const MAX=50,VISTAS=[['combate','Combate'],['explorar','Exploración: el mapa sin combate'],['campana','Campaña'],['personajes','Personajes'],['compendio','Compendio'],['mapas','Mapas: paredes, puertas, luces y objetos'],['generador','Generador de mapas'],['generador-pnj','Generador de PNJ'],['minijuegos','Minijuegos: taberna, cartas, dados…'],['puzles','Puzles: runas, cerraduras, puertas, imágenes…']];   // el Generador, solo el máster (JUG_NO); tanda 4: sin «Utilidades» (ya no es una pantalla; la Mesa del máster y sus páginas salen con mmPaleta)
  const VERBO={dano:'dmg',danar:'dmg',curar:'heal',cura:'heal',temporales:'temp',temp:'temp'},ETQ={dmg:'Daño',heal:'Curar',temp:'PG temporales'};
  const sinPG=s=>String(s||'').replace(/\s*\(\d+ a PG temporales\)/g,'').replace(/\s*→\s*\d+\/\d+/g,'');   // modo seguro: sin los PG que deja el registro
  let items=[],act=-1,tmr=0;
  const enCombate=()=>!esJug()&&combateEnCurso().n>0&&state.creatures.length>0;   // «daño …» actúa sobre las criaturas del mapa táctico en foco
  function comandos(){
    const c=[{tag:'Comando',n:'Abrir el buscador con filtros',sub:'Tecla B',run:()=>openBest()}];
    c.push({tag:'Comando',n:'Grafo de relaciones',sub:'Alt+Mayús+G',run:()=>{if(window.__Grafo)window.__Grafo.abre();}});
    if(esJug())return c;   // nada de combate para el jugador
    if(undoStack.length){const l=undoLbls[undoLbls.length-1]||'';c.push({tag:'Comando',n:'Deshacer',sub:safe()?sinPG(l):l,run:()=>undo()});}
    if(window.__Anteriormente&&!esJug())c.push({tag:'Mesa',n:'Anteriormente en…',sub:'La apertura de la sesión en la ventana de los jugadores',run:()=>window.__Anteriormente.abre()});
    if(window.__Pedir)c.push({tag:'Mesa',n:'Pedir una tirada a los jugadores',sub:'Sale en la ventana de mesa',run:()=>window.__Pedir.abre('tirada')},{tag:'Mesa',n:'Decisión del grupo',sub:'Una pregunta con opciones y votos, en la ventana de mesa',run:()=>window.__Pedir.abre('decision')},{tag:'Mesa',n:'Relojes de progreso',sub:'La guardia que llega, el ritual que avanza…',run:()=>window.__Pedir.abre('relojes')});
    if(window.__Moviles)c.push({tag:'Mesa',n:'Mandar una nota a un jugador',sub:'Le aparece solo a él, en su móvil',run:()=>window.__Moviles.abre()});
    if(window.__Tomo)c.push({tag:'Campaña',n:'El tomo de la campaña',sub:'La crónica en un PDF para imprimir',run:()=>window.__Tomo.abre()});
    if(state.active)c.push({tag:'Combate',n:'Siguiente turno',sub:'→ o espacio',run:()=>next()},{tag:'Combate',n:'Turno anterior',sub:'←',run:()=>prev()});
    return c;
  }
  const vistas=()=>VISTAS.filter(([h])=>!(esJug()&&JUG_NO.includes(h))).map(([h,l])=>({tag:'Ir a',n:l,sub:'#'+h,h,run:()=>{location.hash='#'+h;}}));
  // el libro Mesa del máster («Mi mesa» para el jugador) y sus páginas, las que este rol ve (mmPaleta). Sin escribir, solo el libro; al buscar, también sus páginas
  const mesa=todas=>{const l=mmPaleta();return (todas?l:l.slice(0,1)).map(x=>({tag:'Ir a',n:x.n,sub:(x.sub?x.sub+' · ':'')+'#'+x.h,h:x.h,run:()=>{location.hash='#'+x.h;}}));};
  // «daño <criatura> <cantidad>»: la criatura que mejor coincida del combate actual (hasta tres opciones)
  function dano(q){
    const m=fold(q).match(/^(\S+)\s+(.+?)\s+(\d*[dw]\d+(?:\s*[+-]\s*\d+)?|\d+)$/);
    if(!m||!VERBO[m[1]])return null;
    if(!enCombate())return [];
    const kind=VERBO[m[1]],nom=m[2].trim(),expr=m[3].replace(/\s/g,'');
    const sc=c=>{const f=fold(c.name);return f===nom?0:f.startsWith(nom)?1:f.split(/\s+/).some(w=>w.startsWith(nom))?2:f.includes(nom)?3:-1;};
    return state.creatures.map(c=>[sc(c),c]).filter(x=>x[0]>=0).sort((a,b)=>a[0]-b[0]).slice(0,3)
      .map(([,c])=>({tag:'Combate',n:`${ETQ[kind]} ${expr} a ${c.name}`,sub:(safe()?'':`PG ${c.hp}/${c.maxHp}${c.temp?` +${c.temp}`:''} · `)+'Queda en el registro y se puede deshacer',run:()=>aplica(c.id,kind,expr)}));
  }
  function aplica(id,kind,expr){
    const c=get(id);if(!c)return;
    const top=state.log[0];
    applyHP(c,kind,expr);   // tira los dados, pasa por commit (deshacer) y apunta en el registro
    if(state.log[0]===top)return;   // no se aplicó: applyHP ya ha avisado
    const i=state.log.indexOf(top),nw=(i<0?state.log:state.log.slice(0,i)).map(x=>x.msg).reverse();
    toast((safe()?nw.map(sinPG):nw).join(' · '),5200,true);
  }
  /* personajes: no van en el índice del compendio (cambian al jugar y el índice se guarda); se buscan al momento. El máster, los de la campaña y los libres;
     el jugador, solo los suyos. Por nombre (o clase), sin tildes y sin mayúsculas */
  const clsDe=f=>Object.entries(Ficha.clases(f)).map(([c,n])=>T(CLSN[c])+' '+n).join(' / ')||T('Sin clase');
  function buscaPJ(q){
    try{if(!pjCargado)pjLoad();}catch{return [];}
    const fq=fold(q);if(!fq)return [];
    return (esJug()?PJC.filter(pjEsMio):[...PJC,...PJ]).map(f=>{const n=fold(f.nombre||''),c=fold(clsDe(f));return [n===fq?0:n.startsWith(fq)?1:n.includes(fq)?2:c.includes(fq)?3:-1,f];})
      .filter(x=>x[0]>=0).sort((a,b)=>a[0]-b[0]||String(a[1].nombre).localeCompare(String(b[1].nombre),'es')).slice(0,8)
      .map(([,f])=>({tag:'Personaje',n:f.nombre||T('Sin nombre'),sub:[clsDe(f),T('Nivel')+' '+Ficha.nivel(f),f.origen==='campana'?'':T('Libre')].filter(Boolean).join(' · '),
        ty:'personajes',ref:f.id,run:()=>{if(muestra('personajes',f.id))return;location.hash='#personajes/'+encodeURIComponent(f.id);}}));
  }
  /* criaturas que ya están en el combate (solo el máster, con combate en marcha: el mismo criterio que «daño»): por nombre, sin tildes ni mayúsculas.
     Al elegir una, el combate la despliega (su ficha con los PG de ahora sale en la página derecha) y la lleva a la vista, como «railgo» de la tira de turnos */
  function buscaCombate(q){
    if(!enCombate())return [];
    const fq=fold(q);if(!fq)return [];
    const sc=c=>{const f=fold(c.name);return f===fq?0:f.startsWith(fq)?1:f.split(/\s+/).some(w=>w.startsWith(fq))?2:f.includes(fq)?3:-1;};
    return state.creatures.map(c=>[sc(c),c]).filter(x=>x[0]>=0).sort((a,b)=>a[0]-b[0]).slice(0,8)
      .map(([,c])=>({tag:'En el combate',n:c.name,sub:[fac(c.factionId).name,safe()?'':`PG ${c.hp}/${c.maxHp}${c.temp?` +${c.temp}`:''}`,...(c.conds||[]).map(x=>CLABEL[x.key]||x.label)].filter(Boolean).join(' · '),run:()=>seleccionaCriatura(c.id)}));   // modo seguro: sin PG
  }
  function seleccionaCriatura(id){
    if(!get(id))return;
    state.expanded=id;save();
    if(document.documentElement.dataset.page!=='combate')location.hash='#'+MapasTacticos.modo(state);
    render();
    setTimeout(()=>{if(cbOn&&cbPag!=='iniciativa')cbIr('iniciativa');const el=document.querySelector(`.row[data-id="${id}"]`);if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash');}},80);   // tras el cambio de página
  }
  const fila=e=>{const cr=e.ty==='criaturas';   // con modo seguro, de una criatura solo el nombre
    return {tag:T(TY_ONE[e.ty]||e.ty),n:e.n,en:e.en,sub:cr&&safe()?'':[cr&&e.cr!=null?'VD '+e.cr:'',e.sub].filter(Boolean).join(' · '),ty:e.ty,ref:e.n,run:()=>{if(muestra(e.ty,e.n))return;location.hash=e.href;}};};   // en el combate (y en la app, en campaña y ventana de mesa), la ficha sale en una ventana flotante (Flota) para no salir de la pantalla
  function calcula(q){
    const t=q.trim();
    if(!t){const r=[...vistas(),...mesa(false),...comandos()];return {r,total:r.length,aviso:'Escribe para buscar en el compendio o entre tus personajes, o elige una página o un comando'};}
    const fq=fold(t),hit=s=>fold(s).includes(fq),d=dano(t);
    if(d&&d.length)return {r:d,total:d.length,aviso:''};
    // sin combate (o para el jugador) «cura heridas 2» sigue siendo una búsqueda normal
    const fijos=[...vistas().filter(v=>hit(v.n)||hit(v.h)),...mesa(true).filter(v=>hit(v.n)||hit(v.h)),...comandos().filter(c=>hit(c.n)),...buscaPJ(t),...buscaCombate(t)],b=Indice.busca(t,MAX),total=fijos.length+b.total;
    return {r:[...fijos,...b.res.map(fila)].slice(0,MAX),total,aviso:d&&!total&&!esJug()?(enCombate()?'Ninguna criatura del combate se llama así':'No hay un combate en marcha'):''};
  }
  function marca(){
    const ul=$('#pal-list'),q=$('#pal-q');
    ul.querySelectorAll('[role="option"]').forEach(li=>li.setAttribute('aria-selected',String(+li.dataset.i===act)));
    const o=act>=0&&$('#pal-o'+act);
    if(o){q.setAttribute('aria-activedescendant',o.id);o.scrollIntoView({block:'nearest'});}else q.removeAttribute('aria-activedescendant');
  }
  function pinta(){
    clearTimeout(tmr);tmr=0;
    const q=$('#pal-q').value,{r,total,aviso}=calcula(q);
    items=r;act=r.length?0:-1;
    $('#pal-list').innerHTML=r.map((it,i)=>`<li role="option" id="pal-o${i}" data-i="${i}" aria-selected="false"><span class="pal-nm">${esc(it.n)}</span><span class="pal-tag">${esc(it.tag)}</span>${it.en||it.sub?`<span class="pal-sub">${it.en?`<i>${esc(it.en)}</i>${it.sub?' · ':''}`:''}${esc(it.sub||'')}</span>`:''}</li>`).join('');
    $('#pal-q').setAttribute('aria-expanded',String(r.length>0));marca();
    $('#pal-n').textContent=aviso||(total?`${total} resultado${total===1?'':'s'}${total>r.length?` (se muestran ${r.length})`:''}`:'Nada coincide');
  }
  function cierra(){$('#palmodal').hidden=true;syncModalOpen();}
  function ejecuta(i){if(tmr)pinta();const it=items[i];if(!it)return;cierra();it.run();}
  const bloqueada=()=>{try{return lkActivo();}catch{return false;}};   // pantalla de bloqueo con PIN (app de escritorio)
  function abre(){
    if(bloqueada())return;
    const d=$('#palmodal'),q=$('#pal-q');
    if(!d.hidden){q.focus();q.select();return;}
    q.value='';d.hidden=false;syncModalOpen();pinta();setTimeout(()=>q.focus(),0);
  }
  $('#pal-q').addEventListener('input',()=>{clearTimeout(tmr);tmr=setTimeout(pinta,150);});   // con ~3 000 entradas, se busca al dejar de teclear
  $('#pal-q').addEventListener('keydown',e=>{
    if(e.isComposing)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(tmr)pinta();if(!items.length)return;act=(act+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;marca();}
    else if(e.key==='Enter'){e.preventDefault();if(tmr)pinta();paletaFija=e.shiftKey;try{ejecuta(act);}finally{paletaFija=false;}}
  });
  $('#pal-list').addEventListener('click',e=>{const li=e.target.closest('[role="option"]');if(li){paletaFija=e.shiftKey;try{ejecuta(+li.dataset.i);}finally{paletaFija=false;}}});
  $('#palmodal').addEventListener('click',e=>{if(e.target.id==='palmodal')cierra();});   // clic fuera de la caja, como en el buscador
  try{new MutationObserver(()=>{if(bloqueada()&&!$('#palmodal').hidden)cierra();}).observe($('#lockscr'),{attributes:true,attributeFilter:['hidden']});}catch{}   // si se bloquea con la paleta abierta, se cierra
  // Ctrl+K / ⌘K desde cualquier sitio, también escribiendo en un campo; con otro modal abierto o la pantalla bloqueada no hace nada
  document.addEventListener('keydown',e=>{
    if(!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey||String(e.key||'').toLowerCase()!=='k')return;
    if(bloqueada())return;
    const abierta=!$('#palmodal').hidden;
    if(document.body.classList.contains('modal-open')&&!abierta)return;
    e.preventDefault();abre();
  });
  /* lo que se puede fijar como nota en el tablero (personajes y entradas del compendio) que coincide con q */
  const fijables=(q,max=12)=>{const t=String(q||'').trim();if(!t)return [];return [...buscaPJ(t),...Indice.busca(t,max).res.map(fila)].filter(x=>x.ty).slice(0,max);};
  return {abre,cierra,busca:q=>calcula(q),fijables};
})();
function crActions(m){
  const def=(state.factions.find(x=>!x.pc&&/enem/i.test(x.name))||state.factions.find(x=>!x.pc)||{}).id;
  return `<div class="bactions" data-k="${esc(tkey(m))}">
      <label class="f">Bando<select class="bv-fac" title="Bando">${state.factions.map(f=>`<option value="${f.id}" ${f.id===def?'selected':''}>${esc(f.name)}</option>`).join('')}</select></label>
      <label class="f">Cantidad<input class="bv-qty" title="Cantidad" type="number" min="1" max="20" value="1"></label>
      <button class="btn primary" data-act="badd" title="Añadir al combate" aria-label="Añadir al combate">${btAcc('sword','Añadir al combate')}</button>
      <button class="btn" data-act="bclone" title="Clonar y editar" aria-label="Clonar y editar">${btAcc('copy','Clonar y editar')}</button>
      ${crPropia(m)?`<button class="btn" data-act="bedit" title="Editar" aria-label="Editar">${btAcc('pencil','Editar')}</button><button class="btn danger" data-act="bdel" data-confirm title="Borrar" aria-label="Borrar">${btAcc('trash','Borrar')}</button>`:''}
    </div>`;
}
function renderFicha(tab,slug,el=$('#fc-body'),migas=$('#fc-crumbs'),rel=true){   // el libro del compendio la pinta en su página derecha (#gk-ent), sin migas
  const t=CTABS.find(x=>x[0]===tab),x=fichaFind(tab,slug);
  if(migas)migas.innerHTML=`<a href="#compendio/${t[0]}">← ${ic(t[2])} ${t[1]}</a>`;
  if(!x){
    el.innerHTML=`<div class="empty">${T('No encuentro esta entrada en tus módulos activos. Revisa')} <a href="#modulos">${ic('box')} ${T('Módulos')}</a> ${T('o vuelve al listado.')}</div>`;return;
  }
  if(tab==='armas')tab='objetos';   // Armería (C4): la entrada de un arma es su ficha de Objetos (franja de datos, «Dar a…», clonar, editar)
  el.innerHTML=tab==='criaturas'?(crCensurada(x)?crCensuraHTML(x):crActions(x)+sbHTML(x,null)):bOtherView(tab+':'+x.n,false);   // el jugador: la criatura censurada, sin acciones
  if(rel&&!esJug())el.insertAdjacentHTML('beforeend',relBox(tab+':'+slugOf(x.n)));   // el máster: en qué notas de la campaña se menciona (la misma llave que el índice del compendio)
}

export {Indice,Paleta,Flota,crActions,renderFicha};
