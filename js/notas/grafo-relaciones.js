import {esc} from '../nucleo/utilidades-iniciales.js';
import {relGrafo,relHref,relEtq} from './relaciones.js';
import {crearNotaDialogo} from './crear-nota.js';
import {esJug} from '../nucleo/jugador.js';
/* ---------- grafo de relaciones (vale en la app y en la web) ----------
   Dibuja lo que calcula el núcleo de relaciones (relGrafo): notas de la campaña, personajes y entradas del compendio, unidos por lo que se mencionan
   (con [[ ]], por su nombre o a mano), y los [[enlaces]] sin destino como nodos «por crear». Respeta el rol: el jugador solo ve lo público y lo suyo.
   Las relaciones escritas en las propiedades de una nota («miembro de», «enemigo de»…) salen con etiqueta, color por familia y flecha si no valen igual en los dos sentidos;
   el estado del PNJ (los muertos y desaparecidos se atenúan) y su actitud (anillo rojo, verde o gris) también se leen. Filtros por tipo, estado y actitud, búsqueda, «sin relaciones», zoom y arrastre; clic en un nodo = su ficha lateral; doble clic o «Abrir» = ir a ello.
   Se abre con Alt+Mayús+G, con el comando «Grafo de relaciones» de la paleta o con «Ver en el grafo» del panel de una nota. */
const COL={npc:'#d9a441',lugar:'#5fa86b',tienda:'#c98a5a',mision:'#c35a5a',puzzle:'#9a7bd1',nota:'#8aa0b8',sesion:'#d6c27a',diario:'#b88fb0',handout:'#9bb86a',grupo:'#4f9fc9',evento:'#e08a4c',pj:'#ececec',comp:'#6c8fbf',pend:'#8a8a8a'};
const COL_ARI={Facción:'#d9a441',Parentesco:'#9a7bd1',hostil:'#c35a5a',amistoso:'#5fa86b',otro:'#8aa0b8'};
const COL_TONO={hostil:'#c35a5a',amistoso:'#5fa86b',neutral:'#b9b9b9'};
const ETQ_EST={vivo:'Vivo',herido:'Herido',cautivo:'Cautivo',desaparecido:'Desaparecido',muerto:'Muerto'},ETQ_TONO={hostil:'Hostil',amistoso:'Amistoso',neutral:'Neutral'};
const ETQ_G={pj:'Personajes',comp:'Compendio',pend:'Por crear'};
const POS=new Map();                       // la posición de cada nodo se recuerda entre filtros y aperturas
const OFF=new Set();let todos=false,iniciado=false;
const fold=s=>(window.Relaciones?Relaciones.fold(s):String(s||'').toLowerCase());
const grupoDe=n=>n.ambito==='nota'?(n.tipo||'nota'):n.ambito==='pj'?'pj':'comp';
const nomGrupo=g=>g.startsWith('est:')?T(ETQ_EST[g.slice(4)]||g.slice(4)):g.startsWith('act:')?T('Actitud')+' '+T(ETQ_TONO[g.slice(4)]||g.slice(4)).toLowerCase():ETQ_G[g]?T(ETQ_G[g]):T(Notas.SING[g]||g);

/* ---- el modelo: nodos y aristas visibles ---- */
function modelo(){
  const G=relGrafo(),d=G.grafo({todos}),N=new Map(),A=new Map();
  const pon=n=>{if(N.has(n.key))return N.get(n.key);const o={key:n.key,nombre:n.nombre,grupo:grupoDe(n),ambito:n.ambito,tipo:n.tipo,estado:n.estado||'',actitud:n.actitud||'',tono:window.Relaciones?Relaciones.tonoActitud(n.actitud):'',gr:0};N.set(n.key,o);return o;};
  for(const n of d.nodos)pon(n);
  const arista=(a,b,tipos)=>{if(a===b||!N.has(a)||!N.has(b))return;const k=a<b?a+'\u0001'+b:b+'\u0001'+a;let e=A.get(k);if(!e){e={a,b,rels:[]};A.set(k,e);}for(const t of tipos||[])if(!e.rels.some(r=>r.de===a&&r.a===b&&r.t===t))e.rels.push({de:a,a:b,t});};
  for(const e of d.aristas)arista(e.de,e.a,e.tipos);
  for(const p of G.pendientes()){
    const k='pend:'+fold(p.nombre);let ok=false;
    for(const o of p.desde){const n=G.nodo(o);if(n){pon(n);ok=true;}}
    if(!ok)continue;
    if(!N.has(k))N.set(k,{key:k,nombre:p.nombre,grupo:'pend',ambito:'pend',gr:0});
    for(const o of p.desde)arista(o,k);
  }
  const E=[...A.values()];
  for(const e of E){N.get(e.a).gr++;N.get(e.b).gr++;}
  return {G,N,E};
}
/* ---- la física: repulsión entre todos, muelles en las aristas y una leve atracción al centro (un paso) ---- */
function fisicaPaso(nodos,aristas,alpha){
  const n=nodos.length;
  for(let i=0;i<n;i++){const a=nodos[i];
    for(let j=i+1;j<n;j++){const b=nodos[j];let dx=a.x-b.x,dy=a.y-b.y,d2=dx*dx+dy*dy;if(d2>250000)continue;if(d2<25){dx=(Math.random()-.5)*5;dy=(Math.random()-.5)*5;d2=25;}
      const f=2600/d2,d=Math.sqrt(d2);dx=dx/d*f;dy=dy/d*f;a.vx+=dx;a.vy+=dy;b.vx-=dx;b.vy-=dy;}}
  for(const e of aristas){const a=e.na,b=e.nb,dx=b.x-a.x,dy=b.y-a.y,d=Math.sqrt(dx*dx+dy*dy)||1,f=(d-80)*.03,fx=dx/d*f,fy=dy/d*f;a.vx+=fx;a.vy+=fy;b.vx-=fx;b.vy-=fy;}
  for(const a of nodos){
    a.vx-=a.x*.006;a.vy-=a.y*.006;
    if(a.fijo){a.vx=a.vy=0;continue;}
    a.vx*=.82;a.vy*=.82;a.x+=Math.max(-40,Math.min(40,a.vx*alpha));a.y+=Math.max(-40,Math.min(40,a.vy*alpha));
  }
}

/* ---- la ventana ---- */
let dlg=null,svg=null,M=null,vis=[],edg=[],sel=null,hov=null,q='',vb={x:-300,y:-200,w:600,h:400},alpha=0,raf=0,ver=0;
const R=n=>5+Math.min(9,Math.sqrt(n.gr)*2);
const svgEl=(t,a)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const k in a)e.setAttribute(k,a[k]);return e;};

function crea(){
  dlg=document.createElement('dialog');dlg.className='grf';dlg.setAttribute('aria-labelledby','grf-t');
  dlg.innerHTML=`<header class="grf-cab"><h3 id="grf-t">${esc(T('Grafo de relaciones'))}</h3>
    <input type="search" class="grf-q" autocomplete="off" placeholder="${esc(T('Buscar en el grafo…'))}" aria-label="${esc(T('Buscar en el grafo'))}">
    <label class="grf-chk"><input type="checkbox" class="grf-todos"> <span>${esc(T('Mostrar también lo que no se relaciona'))}</span></label>
    <button type="button" class="btn sm" data-g="fit">${esc(T('Encajar'))}</button><button type="button" class="btn sm ghost" data-g="x" aria-label="${esc(T('Cerrar'))}">✕</button></header>
    <div class="grf-filtros" role="group" aria-label="${esc(T('Filtrar por tipo'))}"></div>
    <div class="grf-cuerpo"><svg class="grf-svg" role="img" aria-label="${esc(T('Grafo de relaciones entre notas, personajes y compendio'))}" tabindex="0"></svg><aside class="grf-det" aria-live="polite"></aside></div>`;
  document.body.append(dlg);svg=dlg.querySelector('.grf-svg');
  dlg.addEventListener('cancel',()=>{cierra();});
  dlg.addEventListener('close',()=>{cancelAnimationFrame(raf);raf=0;});
  dlg.querySelector('[data-g=x]').addEventListener('click',()=>cierra());
  dlg.querySelector('[data-g=fit]').addEventListener('click',()=>encaja());
  dlg.querySelector('.grf-todos').addEventListener('change',e=>{todos=e.target.checked;reconstruye();});
  const inp=dlg.querySelector('.grf-q');
  inp.addEventListener('input',()=>{q=fold(inp.value.trim());aplicaEstado();});
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const m=vis.find(n=>q&&fold(n.nombre).includes(q));if(m){selecciona(m.key,true);}}});
  dlg.querySelector('.grf-filtros').addEventListener('change',e=>{const c=e.target.closest('input[data-grupo]');if(!c)return;if(c.checked)OFF.delete(c.dataset.grupo);else OFF.add(c.dataset.grupo);reconstruye();});
  dlg.querySelector('.grf-det').addEventListener('click',onDet);
  gestos();
}
function cierra(){if(dlg&&dlg.open){try{dlg.close();}catch{}}cancelAnimationFrame(raf);raf=0;}

/* se rehace lo dibujado (al abrir, al cambiar un filtro o «sin relaciones») */
function reconstruye(){
  M=modelo();
  if(!iniciado){iniciado=true;if([...M.N.values()].filter(n=>n.grupo==='comp').length>120)OFF.add('comp');}   // con mucho compendio, empieza oculto
  const cuenta={};for(const n of M.N.values())cuenta[n.grupo]=(cuenta[n.grupo]||0)+1;
  const grupos=Object.keys(cuenta).sort((a,b)=>(a==='pj'?-1:b==='pj'?1:0)||nomGrupo(a).localeCompare(nomGrupo(b),'es'));
  const ce={},ca={};for(const n of M.N.values()){if(n.estado)ce[n.estado]=(ce[n.estado]||0)+1;if(n.tono)ca[n.tono]=(ca[n.tono]||0)+1;}
  const chip=(g,col,c)=>`<label class="grf-f"><input type="checkbox" data-grupo="${esc(g)}"${OFF.has(g)?'':' checked'}><span><i style="background:${col}"></i>${esc(nomGrupo(g))} <b>${c}</b></span></label>`;
  const est=Object.keys(ETQ_EST).filter(k=>ce[k]).map(k=>chip('est:'+k,'#777',ce[k])),act=Object.keys(ETQ_TONO).filter(k=>ca[k]).map(k=>chip('act:'+k,COL_TONO[k],ca[k]));
  dlg.querySelector('.grf-filtros').innerHTML=grupos.map(g=>chip(g,COL[g]||COL.nota,cuenta[g])).join('')+(est.length?`<span class="grf-sep" aria-hidden="true"></span>`+est.join(''):'')+(act.length?`<span class="grf-sep" aria-hidden="true"></span>`+act.join(''):'')||`<span class="pcsub">${esc(T('Todavía no hay nada relacionado'))}</span>`;
  const ver_=[...M.N.values()].filter(n=>!OFF.has(n.grupo)&&!(n.estado&&OFF.has('est:'+n.estado))&&!(n.tono&&OFF.has('act:'+n.tono)));
  const k=Math.sqrt(ver_.length)*40+40;let i=0;
  for(const n of ver_){const p=POS.get(n.key);if(p){n.x=p.x;n.y=p.y;}else{const a=i*2.399963,r=Math.sqrt(i+1)*k/Math.sqrt(ver_.length+1)*1.6;n.x=Math.cos(a)*r;n.y=Math.sin(a)*r;}n.vx=n.vy=0;n.fijo=false;i++;}
  const ok=new Set(ver_.map(n=>n.key));
  vis=ver_;edg=M.E.filter(e=>ok.has(e.a)&&ok.has(e.b)).map(e=>({...e,na:M.N.get(e.a),nb:M.N.get(e.b)}));
  if(sel&&!ok.has(sel))sel=null;
  pinta();
  const nuevos=vis.some(n=>!POS.has(n.key));
  alpha=nuevos?1:.25;
  if(nuevos)for(let s=0;s<Math.min(220,Math.round(9000/Math.max(vis.length,1)));s++)fisicaPaso(vis,edg,Math.max(.15,alpha*(1-s/260)));
  guardaPos();posiciona();if(nuevos||!vb.fit)encaja();
  panel();anima();
}
const guardaPos=()=>{for(const n of vis)POS.set(n.key,{x:n.x,y:n.y});};

/* ---- dibujo ---- */
/* color de una arista: el tono de la relación (enemigo, aliado…) o su familia (facción, parentesco); sin relación escrita, la línea neutra de siempre */
function colorArista(e){
  const c=e.rels.length&&window.Relaciones?Relaciones.categoria(e.rels[0].t):null;
  return !c?null:COL_ARI[c.tono]||COL_ARI[c.familia]||COL_ARI.otro;
}
/* flecha solo si la relación escrita no vale igual en los dos sentidos («miembro de»); si hay varias, sin flecha */
function sentidoArista(e){
  if(e.rels.length!==1||!window.Relaciones||Relaciones.simetrica(e.rels[0].t))return null;
  return e.rels[0];
}
function pinta(){
  svg.innerHTML='';
  const defs=svgEl('defs',{});
  for(const [k,col] of Object.entries(COL_ARI)){
    const m=svgEl('marker',{id:'grf-fl-'+k,viewBox:'0 0 10 10',refX:'9',refY:'5',markerWidth:'11',markerHeight:'11',markerUnits:'userSpaceOnUse',orient:'auto-start-reverse'});
    m.append(svgEl('path',{d:'M0 0 10 5 0 10z',fill:col}));defs.append(m);
  }
  const gA=svgEl('g',{class:'grf-ar'}),gN=svgEl('g',{class:'grf-no'}),gL=svgEl('g',{class:'grf-labs'});
  for(const e of edg){
    const col=colorArista(e),dir=sentidoArista(e);
    e.col=col;e.dir=dir;
    e.el=svgEl('line',{class:'grf-ari'+(col?' rel':'')});
    if(col)e.el.style.stroke=col;
    if(dir){const k=Object.keys(COL_ARI).find(x=>COL_ARI[x]===col)||'otro';e.el.setAttribute('marker-end',`url(#grf-fl-${k})`);}
    gA.append(e.el);
    if(e.rels.length){e.lab=svgEl('text',{class:'grf-lab'});e.lab.textContent=e.rels.map(r=>r.t).filter(Boolean).join(', ');gL.append(e.lab);}
  }
  for(const n of vis){
    const muerto=n.estado==='muerto',desap=n.estado==='desaparecido';
    const g=svgEl('g',{class:'grf-nodo'+(n.grupo==='pend'?' pend':'')+(muerto?' muerto':'')+(desap?' desap':''),'data-key':n.key,tabindex:'-1'});
    const anillo=n.tono?COL_TONO[n.tono]:n.grupo==='pend'?COL.pend:'rgb(0 0 0/.45)';
    const c=svgEl('circle',{r:R(n),fill:COL[n.grupo]||COL.nota,stroke:anillo,'stroke-width':n.tono?3:1.5});
    const t=svgEl('text',{class:'grf-et',x:R(n)+4,y:4});t.textContent=(muerto?'✝ ':'')+n.nombre;
    g.append(c,t);n.el=g;n.et=t;gN.append(g);
  }
  svg.append(defs,gA,gL,gN);aplicaEstado();
}
function posiciona(){
  for(const e of edg){
    let x1=e.na.x,y1=e.na.y,x2=e.nb.x,y2=e.nb.y;
    if(e.dir){   // la flecha va del origen al destino y termina en el borde del destino, no en su centro
      const o=e.dir.de===e.nb.key?e.nb:e.na,d=o===e.na?e.nb:e.na,dx=d.x-o.x,dy=d.y-o.y,l=Math.hypot(dx,dy)||1,k=(R(d)+3)/l;
      x1=o.x;y1=o.y;x2=d.x-dx*k;y2=d.y-dy*k;
    }
    e.el.setAttribute('x1',x1);e.el.setAttribute('y1',y1);e.el.setAttribute('x2',x2);e.el.setAttribute('y2',y2);
    if(e.lab){e.lab.setAttribute('x',((e.na.x+e.nb.x)/2).toFixed(1));e.lab.setAttribute('y',((e.na.y+e.nb.y)/2-4).toFixed(1));}
  }
  for(const n of vis)n.el.setAttribute('transform',`translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})`);
}
function vecinos(key){const s=new Set([key]);for(const e of edg){if(e.a===key)s.add(e.b);else if(e.b===key)s.add(e.a);}return s;}
/* atenúa lo que no importa: lo que no encaja con la búsqueda y lo que no es vecino del nodo señalado o seleccionado */
function aplicaEstado(){
  if(!svg)return;
  const foco=hov||sel,vec=foco?vecinos(foco):null,cuantos=vis.length;
  const pocoZoom=vb.w>0&&svg.clientWidth?vb.w/svg.clientWidth:1;
  for(const n of vis){
    const coincide=!q||fold(n.nombre).includes(q),dentro=!vec||vec.has(n.key);
    n.el.classList.toggle('dim',!coincide||!dentro);
    n.el.classList.toggle('on',n.key===sel);
    n.el.classList.toggle('coincide',!!q&&coincide);
    const muestra=cuantos<=70||n.gr>=3||n.key===sel||n.key===hov||(!!q&&coincide)||(vec&&vec.has(n.key))||pocoZoom<.55;
    n.et.style.display=muestra?'':'none';
    n.et.style.fontSize=Math.max(9,Math.min(22,11*pocoZoom))+'px';
  }
  const pocas=edg.filter(e=>e.lab).length<=14;
  for(const e of edg){
    const res=!!foco&&(e.a===foco||e.b===foco);
    e.el.classList.toggle('res',res);e.el.classList.toggle('dim',!!foco&&!res);
    if(e.lab){e.lab.classList.toggle('v',res||(pocas&&!foco));e.lab.style.fontSize=Math.max(9,Math.min(20,10*pocoZoom))+'px';}
  }
}
function aplicaVista(){svg.setAttribute('viewBox',`${vb.x} ${vb.y} ${vb.w} ${vb.h}`);}
function encaja(){
  if(!vis.length){vb={x:-300,y:-200,w:600,h:400};aplicaVista();return;}
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const n of vis){x0=Math.min(x0,n.x);y0=Math.min(y0,n.y);x1=Math.max(x1,n.x);y1=Math.max(y1,n.y);}
  const W=svg.clientWidth||800,H=svg.clientHeight||500,pad=70,w=Math.max(200,x1-x0+pad*2),h=Math.max(150,y1-y0+pad*2),k=Math.max(w/W,h/H);
  vb={x:(x0+x1)/2-W*k/2,y:(y0+y1)/2-H*k/2,w:W*k,h:H*k,fit:true};aplicaVista();aplicaEstado();
}
function centraEn(n){const W=svg.clientWidth||800,H=svg.clientHeight||500,k=Math.min(vb.w/W,1.1);vb={x:n.x-W*k/2,y:n.y-H*k/2,w:W*k,h:H*k,fit:true};aplicaVista();aplicaEstado();}
function anima(){
  cancelAnimationFrame(raf);
  const paso=()=>{
    if(!dlg||!dlg.open||alpha<.02){raf=0;guardaPos();return;}
    fisicaPaso(vis,edg,alpha);alpha*=.985;posiciona();raf=requestAnimationFrame(paso);
  };
  raf=requestAnimationFrame(paso);
}
const calienta=a=>{alpha=Math.max(alpha,a);if(!raf)anima();};

/* ---- ficha lateral ---- */
function selecciona(key,centra){
  sel=key||null;aplicaEstado();panel();
  if(centra&&key){const n=M&&M.N.get(key);if(n&&n.x!=null)centraEn(n);}
}
/* qué significan los colores de las líneas y los anillos (solo lo que hay dibujado) */
function leyenda(){
  const f=[],ar=new Set(edg.filter(e=>e.col).map(e=>e.col)),nom={[COL_ARI.Facción]:'Facción',[COL_ARI.Parentesco]:'Parentesco',[COL_ARI.hostil]:'Hostil (enemigo, rival)',[COL_ARI.amistoso]:'Amistosa (aliado, amigo)',[COL_ARI.otro]:'Otra relación'};
  for(const c of ar)f.push(`<li><i class="grf-lin" style="background:${c}"></i>${esc(T(nom[c]||''))}</li>`);
  if(vis.some(n=>n.tono))f.push(`<li><i class="grf-pto grf-anillo"></i>${esc(T('Anillo: actitud del PNJ (rojo hostil, verde amistoso, gris neutral)'))}</li>`);
  if(vis.some(n=>n.estado==='muerto'||n.estado==='desaparecido'))f.push(`<li>✝ ${esc(T('Muerto o desaparecido: atenuado'))}</li>`);
  return f.length?`<h5 class="grf-gt">${esc(T('Leyenda'))}</h5><ul class="grf-ley">${f.join('')}</ul>`:'';
}
function panel(){
  const aside=dlg.querySelector('.grf-det'),n=sel&&M.N.get(sel);
  if(!n){aside.innerHTML=`<p class="pcsub">${esc(T('Pulsa un nodo para ver sus relaciones. Arrastra el fondo para moverte y usa la rueda para acercar. Doble clic en un nodo para abrirlo.'))}</p><p class="pcsub grf-cuenta">${esc(`${vis.length} ${T('nodos')} · ${edg.length} ${T('relaciones')}`)}</p>${leyenda()}`;return;}
  const color=COL[n.grupo]||COL.nota;
  let h=`<h4><i class="grf-pto" style="background:${color}"></i>${esc(n.nombre)}</h4><p class="pcsub">${esc(n.ambito==='pend'?T('Enlace por crear'):relEtq(n))}</p>`;
  if(n.estado||n.actitud)h+=`<p class="pcsub grf-prop">${[n.estado&&`${T('Estado')}: ${T(ETQ_EST[n.estado]||n.estado).toLowerCase()}`,n.actitud&&`${T('Actitud')}: ${n.actitud}`].filter(Boolean).map(esc).join(' · ')}</p>`;
  if(n.ambito==='pend'){if(!esJug())h+=`<p><button type="button" class="btn primary sm" data-g="crea" data-nombre="${esc(n.nombre)}">${esc(T('Crear la nota'))}</button></p>`;}
  else{const href=relHref(n.key);if(href)h+=`<p><a class="btn primary sm" href="${esc(href)}" data-g="abre">${esc(T('Abrir'))}</a></p>`;}
  const rel=n.ambito==='pend'?[...vecinos(n.key)].filter(k=>k!==n.key).map(k=>M.N.get(k)):M.G.relacionadas(n.key).map(x=>({key:x.key,nombre:x.nodo.nombre,grupo:grupoDe(x.nodo),vias:x.vias,sentido:x.sentido,tipos:x.tipos||[]}));
  const pend=n.ambito==='pend'?[]:M.G.pendientes(n.key);
  const li=x=>`<li><button type="button" class="grf-vec" data-g="ir" data-key="${esc(x.key)}"><i style="background:${COL[x.grupo]||COL.nota}"></i>${esc(x.nombre)}</button>${x.tipos&&x.tipos.length?` <small>${esc(x.tipos.join(', '))}</small>`:''}</li>`;
  const grupo=(t,l)=>l.length?`<h5 class="grf-gt">${esc(T(t))}</h5><ul class="grf-vecs">${l.map(li).join('')}</ul>`:'';
  const r=rel.filter(Boolean),pnd=pend.map(p=>({key:'pend:'+fold(p.nombre),nombre:p.nombre,grupo:'pend'}));
  const conRel=r.filter(x=>x.tipos&&x.tipos.length),sinRel=r.filter(x=>!(x.tipos&&x.tipos.length));
  h+=grupo('Relaciones',conRel)+grupo('Menciona',sinRel.filter(x=>x.sentido==='sale').concat(pnd))+grupo('Mencionada en',sinRel.filter(x=>x.sentido==='entra'))+grupo('Se mencionan entre sí',sinRel.filter(x=>x.sentido==='ambos'))+grupo('Relacionadas',sinRel.filter(x=>!x.sentido));
  if(!r.length&&!pnd.length)h+=`<p class="pcsub">${esc(T('Sin relaciones todavía'))}</p>`;
  aside.innerHTML=h+leyenda();
}
function onDet(e){
  const b=e.target.closest('[data-g]');if(!b)return;
  const g=b.dataset.g;
  if(g==='ir'){const k=b.dataset.key;if(M.N.has(k)&&vis.some(n=>n.key===k))selecciona(k,true);else{const h=relHref(k);if(h){cierra();location.hash=h;}}}
  else if(g==='abre'){cierra();}   // el enlace navega solo
  else if(g==='crea'){const nom=b.dataset.nombre;cierra();crearNotaDialogo(nom).then(it=>{if(it)abre(it.id?'nota:'+it.id:null);});}
}

/* ---- ratón y táctil: arrastrar nodos, mover el fondo, rueda y pellizco ---- */
function aGrafo(cx,cy){const r=svg.getBoundingClientRect();return {x:vb.x+(cx-r.left)/r.width*vb.w,y:vb.y+(cy-r.top)/r.height*vb.h};}
function gestos(){
  const punt=new Map();let arr=null,fondo=null,pinza=0,movido=0;
  const nodoDe=e=>{const g=e.target.closest&&e.target.closest('.grf-nodo');return g?vis.find(n=>n.key===g.dataset.key):null;};
  svg.addEventListener('pointerdown',e=>{
    punt.set(e.pointerId,{x:e.clientX,y:e.clientY});try{svg.setPointerCapture(e.pointerId);}catch{}
    if(punt.size===2){const [a,b]=[...punt.values()];pinza=Math.hypot(a.x-b.x,a.y-b.y);arr=fondo=null;return;}
    movido=0;const n=nodoDe(e);
    if(n){arr=n;n.fijo=true;}else fondo={x:e.clientX,y:e.clientY,vx:vb.x,vy:vb.y};
  });
  svg.addEventListener('pointermove',e=>{
    const p=punt.get(e.pointerId);
    if(!p){const n=nodoDe(e);const k=n?n.key:null;if(k!==hov){hov=k;aplicaEstado();}return;}
    p.x=e.clientX;p.y=e.clientY;
    if(punt.size===2){const [a,b]=[...punt.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinza>0)zoom(pinza/d,(a.x+b.x)/2,(a.y+b.y)/2);pinza=d;return;}
    if(arr){const g=aGrafo(e.clientX,e.clientY);if(Math.hypot(g.x-arr.x,g.y-arr.y)>0)movido++;arr.x=g.x;arr.y=g.y;arr.vx=arr.vy=0;if(movido>2)calienta(.35);posiciona();}
    else if(fondo){const r=svg.getBoundingClientRect(),k=vb.w/r.width;movido++;vb.x=fondo.vx-(e.clientX-fondo.x)*k;vb.y=fondo.vy-(e.clientY-fondo.y)*k;aplicaVista();}
  });
  const fin=e=>{
    punt.delete(e.pointerId);
    if(arr){const n=arr;arr=null;n.fijo=false;if(movido<=2)selecciona(n.key===sel?null:n.key);else guardaPos();}
    else if(fondo){fondo=null;if(movido<=2&&sel)selecciona(null);}
    if(punt.size<2)pinza=0;
  };
  svg.addEventListener('pointerup',fin);svg.addEventListener('pointercancel',fin);
  svg.addEventListener('pointerleave',()=>{if(hov){hov=null;aplicaEstado();}});
  svg.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.15:1/1.15,e.clientX,e.clientY);},{passive:false});
  svg.addEventListener('dblclick',e=>{const n=nodoDe(e);if(!n||n.ambito==='pend')return;const h=relHref(n.key);if(h){cierra();location.hash=h;}});
  svg.addEventListener('keydown',e=>{
    const m={'+':.85,'=':.85,'-':1.18}[e.key];if(m){e.preventDefault();zoom(m,svg.getBoundingClientRect().left+svg.clientWidth/2,svg.getBoundingClientRect().top+svg.clientHeight/2);}
  });
}
function zoom(f,cx,cy){
  const w=Math.max(80,Math.min(6000,vb.w*f)),k=w/vb.w,p=aGrafo(cx,cy);
  vb={x:p.x-(p.x-vb.x)*k,y:p.y-(p.y-vb.y)*k,w,h:vb.h*k,fit:true};aplicaVista();aplicaEstado();
}

/* abre el grafo; con una llave («nota:<id>», «pj:<id>», «<apartado>:<slug>») deja ese nodo seleccionado y centrado */
function abre(llave){
  if(!dlg)crea();
  if(!dlg.open){try{dlg.showModal();}catch{return;}}
  q='';const inp=dlg.querySelector('.grf-q');inp.value='';
  sel=null;hov=null;
  const t=dlg.querySelector('.grf-todos');t.checked=todos;
  if(llave){const G=relGrafo(),n=G.nodo(llave);if(n&&!G.relacionadas(llave).length&&!G.pendientes(llave).length&&!todos){todos=true;t.checked=true;}if(n)OFF.delete(grupoDe(n));}
  reconstruye();
  if(llave&&M.N.has(llave)&&vis.some(n=>n.key===llave))selecciona(llave,true);
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-grafo]');if(!b)return;
  e.preventDefault();abre(b.dataset.grafo||null);
});
document.addEventListener('keydown',e=>{
  if(e.altKey&&e.shiftKey&&!e.ctrlKey&&!e.metaKey&&e.code==='KeyG'){e.preventDefault();abre(null);}
});
window.__Grafo={abre,cierra,modelo:()=>M,fisicaPaso};
export {abre as abreGrafo,fisicaPaso};
