import '../campana/sesion-en-juego.js';
import {$,esc,ic} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {compFind} from './bestiario.js';
import {closeModals,ENT,syncModalOpen} from './compendio-dar.js';
import {refreshMods,saveMods} from './modulos.js';
import {fold} from './conjuros-datos.js';
import {cmBody,cmNomF,compList,hbOn,hbSet,LIBROS_CM} from './compendio.js';
import {_set_HB_ALL,_set_HB_RES,_set_QR_ALL,_set_QR_RES,cmIr,GK,gkBusca,gkCintas,gkGrupo,gkIni,gkMarcadas,gkRepinta,gkSep,gkTab,gkTrasLista,gkTxtF,HB_ALL,HB_RES,QR_ALL,QR_RES} from './compendio-libros.js';
import {curView,fichaHref,goP,slugOf} from './compendio-rutas.js';
import {modDe} from './modulo-campana.js';
/* ---------- reglas y referencia rápida ---------- */
const RSUM=new Map();
// Resumen de una regla: su primera frase; si es «…los siguientes efectos:», la lista de efectos en cursiva
function ruleSum(x){
  const k=x.n+'|'+x._src;if(RSUM.has(k))return RSUM.get(k);
  const plain=String(x.d||'').replace(/<table[\s\S]*?<\/table>/g,'').replace(/<\/p>/g,' ').replace(/<[^>]+>/g,'').replace(/&(amp|lt|gt|quot|#x27|#39);/g,m=>ENT[m]).replace(/\s+/g,' ').trim();
  let s=(plain.match(/^.*?[.:](?=\s|$)/)||[plain])[0];
  if(s.endsWith(':')){const labs=[...String(x.d).matchAll(/<b><i>([\s\S]*?)<\/i>\.?<\/b>/g)].map(m=>m[1].replace(/<[^>]+>/g,'').replace(/\.\s*$/,'').trim()).filter(Boolean);if(labs.length)s=labs.join(' · ');else s=(plain.match(/^.*?:\s*(.*?\.)(?=\s|$)/)||[0,s])[1];}
  if(s.length>180)s=s.slice(0,177).replace(/\s\S*$/,'')+'…';
  RSUM.set(k,s);return s;
}
// Las menciones «Consulta también “Agarrado”» enlazan con la página de esa regla
function ruleLinks(h){
  if(!h.includes('“'))return h;
  const names=new Set(compList('reglas').map(x=>fold(x.n)));
  return h.replace(/“([^”<]{2,60})”/g,(m,n)=>names.has(fold(n))?`“<a href="${fichaHref('reglas',n)}">${n}</a>”`:m);
}
const QR_SECS=[['Homebrew','tool','#a0522d'],['Acciones','sword','#c0392b'],['Turno y reacciones','hourglass','#d35400'],['Estados','spiral','#8e44ad'],['Combate','target','#b03a2e'],['Daño y curación','heart','#c2185b'],['Movimiento','move','#2e86c1'],['Visión y luz','eye','#b7950b'],['Áreas de efecto','area','#16a085'],['Exploración','compass','#27ae60'],['Peligros','warn','#ca6f1e'],['Pruebas y tiradas','d20','#5d6d7e'],['Magia','sparkle','#6c3483'],['Interacción social','speech','#117a65']];
const QR_ICON={Atacar:'sword','Acción':'focus',Iniciativa:'d20',Sorpresa:'burst','Tu turno':'hourglass','Dividir el movimiento':'move',Ayudar:'people',Buscar:'search',Correr:'wind',Destrabarse:'disengage',Esconderse:'fog',Esquivar:'shield',Estudiar:'book',Influir:'speech',Magia:'sparkle','Preparar una acción':'hourglass',Utilizar:'tool',Agarrado:'grab',Apresado:'chain',Asustado:'scared',Aturdido:'daze',Cansancio:'battery',Cegado:'eyeoff',Derribado:'down',Ensordecido:'mute',Envenenado:'flask',Hechizado:'heart',Incapacitado:'ban',Inconsciente:'zzz',Invisible:'ghost',Paralizado:'snow',Petrificado:'rock','Acción adicional':'plusc',Reacción:'undo','Ataques de oportunidad':'bolt',Cobertura:'wall',Crítico:'burst',Concentración:'focus','Descanso corto':'cup','Descanso largo':'moon',Ventaja:'up',Desventaja:'down',Cono:'cone',Esfera:'sphere',Cubo:'box',Cilindro:'cyl',Línea:'line',Emanación:'emanate',Saltar:'jump',Trepar:'ladder',Nadar:'wave',Volar:'feather','Terreno difícil':'rubble','Ritmo de viaje':'map',Fuego:'fire',Asfixia:'bubbles',Caídas:'fall'};
// Mismos iconos para los nombres de las reglas en inglés, francés, alemán e italiano
Object.assign(QR_ICON,{Attack:'sword',Attaque:'sword',Action:'focus',Initiative:'d20',Surprise:'burst','Your Turn':'hourglass','Votre tour':'hourglass','Breaking Up Your Move':'move','Scinder son déplacement':'move',Help:'people',Soutien:'people',Search:'search',Observation:'search',Dash:'wind',Pointe:'wind',Disengage:'disengage',Désengagement:'disengage',Hide:'fog',Furtivité:'fog',Dodge:'shield',Esquive:'shield',Study:'book',Étude:'book',Influence:'speech',Magic:'sparkle',Magie:'sparkle',Ready:'hourglass',Intention:'hourglass',Utilize:'tool',Utilisation:'tool',Grappled:'grab',Agrippé:'grab',Restrained:'chain',Entravé:'chain',Frightened:'scared',Effrayé:'scared',Stunned:'daze',Étourdi:'daze',Exhaustion:'battery',Épuisement:'battery',Blinded:'eyeoff',Aveuglé:'eyeoff',Prone:'down','À terre':'down',Deafened:'mute',Assourdi:'mute',Poisoned:'flask',Empoisonné:'flask',Charmed:'heart',Charmé:'heart',Incapacitated:'ban',Neutralisé:'ban',Unconscious:'zzz',Inconscient:'zzz',Paralyzed:'snow',Paralysé:'snow',Petrified:'rock',Pétrifié:'rock','Bonus Action':'plusc','Action Bonus':'plusc',Reaction:'undo',Réaction:'undo','Opportunity Attacks':'bolt','Attaques d’Opportunité':'bolt',Cover:'wall',Abris:'wall','Critical Hit':'burst','Coup critique':'burst',Concentration:'focus','Short Rest':'cup','Repos court':'cup','Long Rest':'moon','Repos long':'moon',Advantage:'up',Avantage:'up',Disadvantage:'down',Désavantage:'down',Cone:'cone',Cône:'cone',Sphere:'sphere',Sphère:'sphere',Cube:'box',Cylinder:'cyl',Cylindre:'cyl',Line:'line',Ligne:'line',Emanation:'emanate',Émanation:'emanate',Jumping:'jump',Saut:'jump',Climbing:'ladder',Escalade:'ladder',Swimming:'wave',Nage:'wave',Flying:'feather',Vol:'feather','Difficult Terrain':'rubble','Terrain difficile':'rubble','Travel Pace':'map','Allure de voyage':'map',Burning:'fire',Embrasement:'fire',Suffocation:'bubbles',Asphyxie:'bubbles',Falling:'fall',Chute:'fall',Angriff:'sword',Aktion:'focus',Überraschung:'burst','Dein Zug':'hourglass','Deine Bewegung aufteilen':'move',Helfen:'people',Suchen:'search',Spurt:'wind',Rückzug:'disengage',Verstecken:'fog',Ausweichen:'shield',Studieren:'book',Beeinflussen:'speech',Vorbereiten:'hourglass',Verwenden:'tool',Gepackt:'grab',Festgesetzt:'chain',Verängstigt:'scared',Betäubt:'daze',Erschöpfung:'battery',Blind:'eyeoff',Liegend:'down',Taub:'mute',Vergiftet:'flask',Bezaubert:'heart',Kampfunfähig:'ban',Bewusstlos:'zzz',Unsichtbar:'ghost',Gelähmt:'snow',Versteinert:'rock',Bonusaktion:'plusc',Reaktion:'undo',Gelegenheitsangriffe:'bolt',Deckung:'wall','Kritischer Treffer':'burst',Konzentration:'focus','Kurze Rast':'cup','Lange Rast':'moon',Vorteil:'up',Nachteil:'down',Kegel:'cone',Kugel:'sphere',Würfel:'box',Zylinder:'cyl',Linie:'line',Ausströmung:'emanate',Springen:'jump',Klettern:'ladder',Schwimmen:'wave',Fliegen:'feather','Schwieriges Gelände':'rubble',Reisegeschwindigkeit:'map',Brand:'fire',Erstickung:'bubbles',Sturz:'fall',Attacco:'sword',Azione:'focus',Iniziativa:'d20','Il turno di un personaggio':'hourglass','Spezzare il proprio movimento':'move',Aiuto:'people',Ricerca:'search',Scatto:'wind',Disimpegno:'disengage',Nascondersi:'fog',Schivata:'shield',Studio:'book',Influenza:'speech',Prepararsi:'hourglass',Utilizzo:'tool',Afferrato:'grab',Trattenuto:'chain',Spaventato:'scared',Stordito:'daze',Indebolimento:'battery',Accecato:'eyeoff',Prono:'down',Assordato:'mute',Avvelenato:'flask',Affascinato:'heart',Incapacitato:'ban','Privo di sensi':'zzz',Invisibile:'ghost',Paralizzato:'snow',Pietrificato:'rock','Azione bonus':'plusc',Reazione:'undo','Attacchi di opportunità':'bolt',Copertura:'wall','Colpo critico':'burst',Concentrazione:'focus','Riposo breve':'cup','Riposo lungo':'moon',Vantaggio:'up',Svantaggio:'down',Sfera:'sphere',Linea:'line',Emanazione:'emanate',Saltare:'jump',Scalare:'ladder',Nuotare:'wave',Volare:'feather','Terreno difficile':'rubble','Passo di viaggio':'map','In fiamme':'fire',Soffocamento:'bubbles',Caduta:'fall'});
/* Referencia rápida y Homebrew como libros (tanda C5): con la zona, el índice son filas de libro (tr.sprow con data-i en QR_RES/HB_RES, el
   orden en que se ven; la referencia, con las cabeceras de categoría de QR_SECS y su icono; la propia, con su categoría y su estado en la
   campaña) y la regla se abre en la página derecha (gkRegla, ruta #referencia/<regla> o #homebrew/<regla>). Mismos filtros y búsqueda de
   siempre (nombre, resumen y texto; categoría) más la letra de las cintas. Sin la zona, las tarjetas (y el diálogo #qrmodal) y las reglas
   desplegables de siempre. */
const qrTodas=()=>compList('reglas').filter(x=>!((x._mine||x._camp)&&x.ref===false)&&QR_SECS.some(s=>s[0]===x.cat));   // las que puede enseñar la referencia
const hbTodas=()=>compList('reglas',true).filter(x=>x._mine);
function renderRef(){
  const all=compList('reglas').filter(x=>!((x._mine||x._camp)&&x.ref===false)),sel=$('#qr-cat');
  const gk=gkTab('referencia')&&curView()==='referencia'?LIBROS_CM.referencia:null;if(gk)GK.tab='referencia';
  if(!all.length){$('#qr-count').textContent='';$('#qr-body').innerHTML='<div class="empty">Activa un módulo en <a href="#modulos"><svg class="ic" aria-hidden="true"><use href="#i-box"/></svg> Módulos</a> para ver la referencia rápida.</div>';if(gk){_set_QR_ALL([]);_set_QR_RES([]);gkCintas([],gk);gkTrasLista(gk,[],[]);}return;}
  if(sel.options.length<=1)sel.innerHTML='<option value="">Todas las categorías</option>'+QR_SECS.map(([c])=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');
  const q=fold($('#qr-q').value),cat=sel.value;
  const hit=x=>!q||fold(x.n).includes(q)||fold(ruleSum(x)).includes(q)||fold(String(x.d).replace(/<[^>]+>/g,'')).includes(q);
  if(gk){
    _set_QR_ALL(QR_SECS.flatMap(([c])=>all.filter(x=>x.cat===c)));gkCintas(QR_ALL,gk);
    // C6: primero las que coinciden por el nombre (o el inglés) y, detrás, las que solo lo dicen en el resumen o el texto; cada parte por categorías
    const le=GK.letra,mk=gkMarcadas('referencia'),bus=gkBusca(QR_ALL.filter(x=>(!cat||x.cat===cat)&&(!le||gkIni(gk,x)===le)&&(!mk||mk(x))),q,x=>cmNomF(x.n).includes(q)||(!!x.en&&cmNomF(String(x.en)).includes(q)),x=>gkTxtF(ruleSum(x))+' '+gkTxtF(x.d));
    _set_QR_RES(bus.res);const ntx=bus.n,itx=QR_RES.length-ntx;GK.ntxt=ntx;
    const si=Object.fromEntries(QR_SECS.map(([c,i])=>[c,i]));let grp=null;
    $('#qr-body').innerHTML=QR_RES.length?`<div class="sptwrap"><table class="sptable"><thead><tr><th>Regla</th></tr></thead><tbody>${QR_RES.map((x,i)=>(ntx&&i===itx?(grp=null,gkSep(ntx,1)):'')+(gkGrupo(gk,x)!==grp?`<tr class="gk-grupo" aria-hidden="true"><td>${esc(grp=gkGrupo(gk,x))}</td></tr>`:'')
      +`<tr class="sprow" data-i="${i}" data-qr="${esc(x.n)}" tabindex="0"><td data-l="Regla"><span class="qi">${ic(QR_ICON[x.n]||si[x.cat])}</span><span class="qt">${esc(x.n)}${x._mine||x._camp?' <span class="hbtag">Homebrew</span>':''}</span><span class="qs">${esc(ruleSum(x))}</span></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Nada coincide.</div>';
    $('#qr-count').textContent=`${QR_RES.length} reglas`;
    gkTrasLista(gk,QR_ALL,QR_RES);return;
  }
  let n=0;
  $('#qr-body').innerHTML=QR_SECS.filter(([c])=>!cat||c===cat).map(([c,si,col])=>{
    const L=all.filter(x=>x.cat===c&&hit(x));n+=L.length;if(!L.length)return '';
    return `<section class="qrsec"><h3>${ic(si)} ${esc(c)} <span class="pcsub">${L.length}</span></h3><div class="qrgrid">${L.map(x=>`<button type="button" class="qrcard" data-qr="${esc(x.n)}" style="--qc:${col}"><span class="qi">${ic(QR_ICON[x.n]||si)}</span><span class="qt">${esc(x.n)}${x._mine||x._camp?' <span class="hbtag">Homebrew</span>':''}</span><span class="qs">${esc(ruleSum(x))}</span></button>`).join('')}</div></section>`;
  }).join('')||'<div class="empty">Nada coincide.</div>';
  $('#qr-count').textContent=`${n} reglas`;
}
function renderHB(){
  const all=compList('reglas',true).filter(x=>x._mine),sel=$('#hb-cat');
  $('#hb-camp').textContent=Store.campaigns.activeName()||T('Sin campaña');
  const cats=[...new Set(all.map(x=>x.cat).filter(Boolean))].sort((a,b)=>a.localeCompare(b,LANG)),v=sel.value;
  sel.innerHTML='<option value="">Todas las categorías</option>'+cats.map(c=>'<option>'+esc(c)+'</option>').join('');sel.value=cats.includes(v)?v:'';
  const q=fold($('#hb-q').value),cat=sel.value;
  const gk=gkTab('homebrew')&&curView()==='homebrew'?LIBROS_CM.homebrew:null;if(gk){GK.tab='homebrew';_set_HB_ALL(all);gkCintas(all,gk);}
  const le=gk&&GK.letra,mk=gk&&gkMarcadas('homebrew');
  // C6: primero las que coinciden por el nombre y, detrás, las que solo lo dicen en el texto (sin el libro, como siempre, en su orden)
  const bus=gkBusca(all.filter(x=>(!cat||x.cat===cat)&&(!le||gkIni(gk,x)===le)&&(!mk||mk(x))),q,x=>fold(x.n).includes(q)||(!!x.en&&fold(String(x.en)).includes(q)),x=>fold(String(x.d||'')));
  const L=gk?bus.res:all.filter(x=>bus.res.includes(x)),ntx=gk?bus.n:0,itx=L.length-ntx;if(gk)GK.ntxt=ntx;
  $('#hb-count').textContent=all.length+(all.length===1?' regla':' reglas')+' · '+all.filter(x=>hbOn(x.n)).length+' activas en esta campaña';
  if(gk){   // índice del libro: nombre (y la etiqueta), su categoría y, si no está activa en esta campaña o sale en la referencia, una marca con su nombre
    _set_HB_RES(L);let grp=null;
    $('#hb-body').innerHTML=L.length?`<div class="sptwrap"><table class="sptable"><thead><tr><th>Regla</th><th>Categoría</th><th>Estado</th></tr></thead><tbody>${L.map((x,i)=>{const ca=hbOn(x.n),en=x.ref!==false;
      return (ntx&&i===itx?(grp=null,gkSep(ntx,3)):'')+(gkGrupo(gk,x)!==grp?`<tr class="gk-grupo" aria-hidden="true"><td colspan="3">${esc(grp=gkGrupo(gk,x))}</td></tr>`:'')
        +`<tr class="sprow${ca?'':' hboff'}" data-i="${i}" data-n="${esc(x.n)}" tabindex="0"><td data-l="Regla">${esc(x.n)}</td><td data-l="Categoría" data-gkver${x.cat?'':' data-e'}>${esc(x.cat||'')}</td>`
        +`<td data-l="Estado" data-gkver${ca&&!en?' data-e':''}>${ca?(en?`<span class="hbref" title="${esc(T('Sale en la referencia rápida'))}">${ic('list')}<span class="sr-only"> ${esc(T('En la referencia'))}</span></span>`:''):`<span class="hbnoc">${esc(T('Desactivada'))}<span class="sr-only"> ${esc(T('en esta campaña'))}</span></span>`}</td></tr>`;}).join('')}</tbody></table></div>`
      :'<div class="empty">'+(all.length?'Nada coincide.':'Aún no hay reglas homebrew. Pulsa «+» para crear la primera.')+'</div>';
    gkTrasLista(gk,HB_ALL,HB_RES);return;
  }
  $('#hb-body').innerHTML=L.length?L.map(x=>{const en=x.ref!==false;
    const ca=hbOn(x.n);
    return '<details class="hbcard'+(ca?'':' hboff')+'"><summary><b>'+esc(x.n)+'</b> <span class="hbtag">Homebrew</span><span class="pcsub">'+esc(x.cat||'')+'</span>'+(ca?'':'<span class="hbnoc">'+esc(T('Desactivada en esta campaña'))+'</span>')+(en&&ca?'<span class="hbref" title="Sale en la referencia rápida">'+ic('list')+' '+esc(T('En la referencia'))+'</span>':'')+'</summary>'
      +'<div class="hbbody">'+cmBody(x,'reglas')+'<div class="gvbar"><button type="button" class="btn'+(ca?'':' primary')+'" data-act="hbcamp" data-n="'+esc(x.n)+'">'+esc(T(ca?'Desactivar en esta campaña':'Activar en esta campaña'))+'</button><button type="button" class="btn" data-act="hbref" data-n="'+esc(x.n)+'">'+esc(T(en?'Quitar de la referencia rápida':'Añadir a la referencia rápida'))+'</button><button type="button" class="btn" data-act="itedit" data-ty="reglas" data-n="'+esc(x.n)+'">Editar</button><button type="button" class="btn danger" data-act="itdel" data-ty="reglas" data-n="'+esc(x.n)+'" data-confirm>Borrar</button></div></div></details>';}).join('')
    :'<div class="empty">'+(all.length?'Nada coincide.':'Aún no hay reglas homebrew. Pulsa «+ Nueva regla» para crear la primera.')+'</div>';
}
for(const id of ['#hb-q','#hb-cat'])$(id).addEventListener('input',renderHB);
function hbAct(act,b){
  const lib=!!b.closest('#gk-ent-homebrew'),foco=()=>{const e=lib&&$('#gk-ent-homebrew [data-act="'+act+'"]');if(e)e.focus();};   // en el libro, el botón repintado conserva el foco
  if(act==='hbcamp'){const n=b.dataset.n,on=!hbOn(n);hbSet(n,on);gkRepinta('homebrew');foco();toast(on?'«'+n+'» activada en esta campaña':'«'+n+'» desactivada en esta campaña');return;}
  if(act!=='hbref')return;
  const md=modDe('reglas',b.dataset.n),x=md&&(md.reglas||[]).find(y=>fold(y.n)===fold(b.dataset.n));if(!x)return;
  x.ref=x.ref===false;saveMods();refreshMods();gkRepinta('homebrew');foco();toast(x.ref?'«'+x.n+'» sale ahora en la referencia rápida':'«'+x.n+'» ya no sale en la referencia rápida');
}
/* en el libro (C5), una fila del índice de Referencia u Homebrew abre su regla en la página derecha (cmIr, con el giro de página); Enter o
   Espacio, igual. Sin el libro, la tarjeta de la referencia abre el diálogo de siempre y la regla propia se despliega */
function gkFilaRegla(e,tab,res){
  const r=e.target.closest('tr.sprow');if(!r||e.target.closest('a,button,select,input'))return false;
  const x=res()[+r.dataset.i];if(x)cmIr(fichaHref(tab,x.n));return !!x;
}
$('#hb-body').addEventListener('click',e=>gkFilaRegla(e,'homebrew',()=>HB_RES));
for(const [id,tab,res] of [['#qr-body','referencia',()=>QR_RES],['#hb-body','homebrew',()=>HB_RES]])
  $(id).addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('tr.sprow')){e.preventDefault();gkFilaRegla(e,tab,res);}});
// los enlaces a otra regla dentro de la regla abierta («Consulta también “Agarrado”»): en el libro de la referencia, a su página de la
// referencia (como hacía el diálogo); si no está en la referencia, a su página del Libro de reglas
$('#gk-ent-referencia').addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const a=e.target.closest('a[href^="#compendio/reglas/"]');if(!a||a.closest('.gk-acciones'))return;
  const s=a.getAttribute('href').slice('#compendio/reglas/'.length),x=QR_ALL.find(r=>slugOf(r.n)===s);
  if(x){e.preventDefault();cmIr(fichaHref('referencia',x.n));}
});
function openRule(n){
  const x=compFind('reglas',n);if(!x)return;
  $('#qr-h').innerHTML=`${esc(x.n)}${x._mine||x._camp?' <span class="hbtag">Homebrew</span>':''}<span class="pcsub">${esc(x.cat||'')}</span>`;
  $('#qr-mbody').innerHTML=`<div class="sb" data-who="${esc(x.n)}">${cmBody(x,'reglas')}</div>${goP('reglas',x.n)}`;
  $('#qrmodal').hidden=false;syncModalOpen();
}
$('#qr-body').addEventListener('click',e=>{if(gkTab('referencia')&&curView()==='referencia'){gkFilaRegla(e,'referencia',()=>QR_RES);return;}const b=e.target.closest('[data-qr]');if(b)openRule(b.dataset.qr);});   // en el libro (C5), la página derecha
for(const id of ['#qr-q','#qr-cat'])$(id).addEventListener('input',renderRef);
$('#qrmodal').addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const m=a.getAttribute('href').match(/^#compendio\/reglas\/(.+)$/);
  if(m&&!a.closest('.golinkp')){e.preventDefault();const x=compList('reglas').find(r=>slugOf(r.n)===m[1]);if(x)openRule(x.n);return;}closeModals();});

export {RSUM,ruleSum,ruleLinks,QR_SECS,QR_ICON,qrTodas,hbTodas,renderRef,renderHB,hbAct,gkFilaRegla,openRule};
