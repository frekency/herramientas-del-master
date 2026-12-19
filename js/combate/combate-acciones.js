import '../compendio/editor-criatura.js';
import {$,CLABEL,esc,ic,tr,TYPE,uid} from '../nucleo/utilidades-iniciales.js';
import {_set_MY,cleanList,cTpl,laMax,lrMax,MY,normItem,saveBest,searchBest,tkey,tpl} from '../compendio/bestiario-datos.js';
import {_set_state,save,state,undoStack} from './estado-combate.js';
import {applyHP,askSorpresa,esPer,ganchos,muereAviso,salvMuerte,cmpInit,commit,d20,esPNJ,fac,fixOrder,get,hpDados,hpFrom,hpModo,isPC,log,next,prev,roll,sortInto,tiraCriaturas,tiraIniciativas,tiraLote,toast,todasCriaturas,undoLbls} from './combate.js';
import {doRoll,histAbre,histBorra,histCierra} from '../dados/historial-tiradas.js';
import {dadosExpr} from '../dados/dados-bandeja.js';
import {cbIr,cbOn,cbPag,cbPagsVis,render} from './combate-render.js';
import {condAbierto,mkSummary,MOB,selAtajo,selIds,selMarca,selModoSet,selActivo,selPinta} from './combate-iniciativa.js';
import {_set_bSel,_set_bTy,bSel,bTy,renderBest} from '../compendio/bestiario.js';
import {addFromTpl,closeModals,openBest,syncModalOpen} from '../compendio/compendio-dar.js';
import {openEditor} from '../compendio/editor-criatura.js';
import {mtEncElegir,mtNombre,mtRetomarElegir} from './mapas-tacticos.js';
import {cbCronicaAlTerminar,cbCronicaAntesDeLimpiar,cbCronicaGuardar,cbCronicaQuitar,cbCronicaTrasDeshacer,cbCronicaVer} from './combate-cronica.js';
import {cleanMods,mods,refreshMods,saveMods} from '../compendio/modulos.js';
import {backupData,PARTY,PRESETS,saveParty,savePresets} from '../compendio/conjuros-datos.js';
import {_set_GRP,grpSave,grpSync,openPC,renderParty} from '../campana/grupos-campana.js';
import {saveTables,TABLES} from '../compendio/tablas.js';
import {gkTab} from '../compendio/compendio-libros.js';
import {extraAct} from '../nucleo/acciones.js';
import {renderCreatureView} from '../compendio/compendio-criaturas.js';
import {curView,route} from '../compendio/compendio-rutas.js';
import {Paleta} from '../nucleo/paleta-comandos.js';
import {_set_cpDirty,CP,cpFlush,cpLoad} from '../campana/campana-datos.js';
import {_set_cpLoaded,cpLoaded,renderCampana} from '../campana/campana.js';
import {_set_bkPend,_set_updManual,bkBajar,bkPend,bkTexto,imCarga,IMES,imPrefs,UPD} from '../cuenta/copias.js';
/* ---------- acciones ---------- */
function armed(btn){
  if(!btn.hasAttribute('data-confirm'))return true;
  if(btn.dataset.armed){delete btn.dataset.armed;return true;}
  confirmPop(btn);return false;
}
/* confirmación en una ventanita junto al botón: no depende de lo que mida el botón */
let cpBtn=null;
function confirmPop(btn){
  const p=$('#cpop'),lbl=(btn.getAttribute('aria-label')||btn.title||btn.textContent).trim();
  cpBtn=btn;p.querySelector('.cq span').textContent=lbl;p.hidden=false;
  const r=btn.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight,vw=innerWidth;
  p.style.left=Math.max(12,Math.min(r.left+r.width/2-w/2,vw-w-12))+'px';
  p.style.top=(r.top-h-10>=8?r.top-h-10:Math.min(r.bottom+10,innerHeight-h-8))+'px';
  p.querySelector('[data-cp="yes"]').focus({preventScroll:true});
}
function cpClose(back=true){const p=$('#cpop');if(p.hidden)return;p.hidden=true;if(back&&cpBtn?.isConnected)cpBtn.focus({preventScroll:true});cpBtn=null;}
document.addEventListener('click',e=>{const p=$('#cpop');if(p.hidden)return;const k=e.target.closest('[data-cp]');
  if(k){const b=cpBtn;cpClose(false);if(k.dataset.cp==='yes'&&b?.isConnected){b.dataset.armed='1';b.click();}return;}
  if(!e.target.closest("#cpop")&&!cpBtn?.contains(e.target))cpClose(false);},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#cpop').hidden){e.stopPropagation();cpClose();}},true);
addEventListener('scroll',()=>cpClose(false),{passive:true});addEventListener('resize',()=>cpClose(false));
/* Todas las vías de alta (añadir, duplicar, grupo, encuentro guardado, refuerzos) pasan por aquí: si ya hay una criatura con ese nombre, se le
   pone el siguiente número («Goblin» → «Goblin 2»); las que ya estaban no cambian de nombre. Los personajes del grupo (pcId) no se renombran. */
function nombreUnico(name){
  if(!state.creatures.some(x=>x.name===name))return name;
  const base=name.replace(/ \d+$/,'')||name;
  return `${base} ${nextName(base)}`;
}
function addCreature(c){
  if(!c.pcId)c.name=nombreUnico(c.name);
  state.creatures.push(c);
  if(state.active&&c.init!=null){
    const curId=state.order[state.turnIdx];
    let pos=state.order.findIndex(id=>cmpInit(c,get(id))<0);if(pos<0)pos=state.order.length;
    state.order.splice(pos,0,c.id);state.turnIdx=state.order.indexOf(curId);
  }else if(!state.active){sortInto(state);}
  else state.order.push(c.id);
}
function nextName(base){
  const re=new RegExp('^'+base.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+' (\\d+)$');
  return Math.max(state.creatures.some(c=>c.name===base)?1:0,...state.creatures.map(c=>{const m=c.name.match(re);return m?+m[1]:0;}))+1;   /* el «Goblin» sin número cuenta como el 1 */
}
function sbCreature(b){const sb=b.closest('.sb');return sb&&sb.dataset.cid?get(sb.dataset.cid):null;}

document.addEventListener('click',e=>{
  const rb=e.target.closest('[data-roll]');if(rb){doRoll(rb);return;}
  const b=e.target.closest('[data-act]');if(!b)return;
  const act=b.dataset.act,row=b.closest('.row'),c=(row&&get(row.dataset.id))||sbCreature(b);
  if(!armed(b))return;
  switch(act){
    case 'toggle':state.expanded=state.expanded===c.id?null:c.id;save();render();break;
    case 'dmg':case 'heal':case 'temp':applyHP(c,act,$('#amt-'+c.id).value);break;
    case 'rmcond':commit(()=>{const i=+b.dataset.i,x=c.conds[i];if(x.key==='agotamiento'&&(x.lvl||1)>1){x.lvl--;log(`${c.name}: agotamiento ${x.lvl}`);}else{c.conds.splice(i,1);log(`${c.name} deja de estar ${(CLABEL[x.key]||x.label).toLowerCase()}`);}});break;
    case 'cond':{const k=b.dataset.k,d=parseInt($('#dur-'+c.id).value,10);if(!e.shiftKey)condAbierto.delete(c.id);commit(()=>{const ex=c.conds.find(x=>x.key===k);
      if(k==='agotamiento'){if(ex)ex.lvl=Math.min(6,(ex.lvl||1)+1);else c.conds.push({key:k,lvl:1,rounds:null});log(`${c.name}: agotamiento ${ex?ex.lvl:1}`);}
      else if(ex){c.conds=c.conds.filter(x=>x!==ex);log(`${c.name} deja de estar ${CLABEL[k].toLowerCase()}`);}
      else{c.conds.push({key:k,rounds:isNaN(d)?null:d});log(`${c.name} queda ${CLABEL[k].toLowerCase()}${isNaN(d)?'':` (${d} rondas)`}`);}});break;}
    case 'ccond':{const t=$('#cc-'+c.id).value.trim();if(!t)return;const d=parseInt($('#dur-'+c.id).value,10);if(!e.shiftKey)condAbierto.delete(c.id);commit(()=>{c.conds.push({key:'x'+uid(),label:t,rounds:isNaN(d)?null:d});log(`${c.name}: ${t}${isNaN(d)?'':` (${d} rondas)`}`);});break;}
    case 'condtog':{const on=!condAbierto.has(c.id);if(on)condAbierto.add(c.id);else condAbierto.delete(c.id);   /* sin repintar: solo se abre o se pliega el panel de estados de esta criatura */
      b.setAttribute('aria-expanded',on);const car=b.querySelector('.condcar'),cuerpo=b.parentElement.querySelector('.condbody');if(car)car.textContent=on?'▴':'▾';if(cuerpo)cuerpo.hidden=!on;break;}
    case 'ds':case 'df':commit(()=>{const k=act,v=+b.dataset.v,ds0=c.ds,df0=c.df;c[k]=c[k]===v?v-1:v;
      if(c.ds>=3&&ds0<3){log(`${c.name} se estabiliza`);toast(`${c.name} está estable`);}if(c.df>=3&&df0<3)muereAviso(c);});break;
    case 'dsave':salvMuerte(c,b);break;   /* la salvación contra muerte con el d20 negro de la bandeja (opcional: las casillas se marcan también a mano) */
    case 'revivir':commit(()=>{c.hp=Math.max(1,c.hp);c.ds=0;c.df=0;c.conds=c.conds.filter(x=>x.key!=='inconsciente');log(`${c.name} vuelve a la vida con ${c.hp} PG`);});break;
    case 'nomuerte':commit(()=>{c.df=2;log(`${c.name}: se cancela la muerte (2 fallos de salvación contra muerte)`);});break;
    case 'up':case 'down':commit(()=>{const o=state.order,i=o.indexOf(c.id),j=act==='up'?i-1:i+1;if(j<0||j>=o.length)return;const curId=o[state.turnIdx];[o[i],o[j]]=[o[j],o[i]];state.turnIdx=o.indexOf(curId);});break;
    case 'origenx':if(!c||!c.origen)break;commit(()=>{MapasTacticos.quitarOrigen(state,c.id);log(`${c.name} ya no lleva la marca de origen`);},'Quitar la marca de origen');break;
    case 'oculto':commit(()=>{c.oculto=!c.oculto;log(c.oculto?`${c.name} se oculta a los jugadores`:`${c.name} se muestra a los jugadores`);});break;
    case 'reroll':{const id=c.id;tiraIniciativas([false],{quien:c.name,boton:b},([r])=>{const x=get(id);if(x)commit(()=>{x.init=r+(x.initBonus||0);log(`${x.name} tira iniciativa: ${r} → ${x.init}`);});});break;}
    case 'dup':{const id=c.id,x=hpDados(cTpl(c));   /* la vida por dados de la copia sale de la bandeja; la criatura se copia al parar los dados, tal como esté entonces */
      tiraCriaturas([{hp:x}],{quien:c.name,boton:b},([r])=>{const o=get(id);if(!o)return;
        commit(()=>{const base=o.name.replace(/ \d+$/,'');const n=structuredClone(o);n.id=uid();n.name=`${base} ${nextName(base)}`;const m=cTpl(o);n.hp=n.maxHp=m?hpFrom(m,r.hp):o.maxHp;n.conds=[];n.temp=0;n.used={};n.uses={};delete n.origen;addCreature(n);log(`Entra ${n.name}`);});});break;}
    case 'del':commit(()=>{const i=state.order.indexOf(c.id);const curId=state.order[state.turnIdx];state.creatures=state.creatures.filter(x=>x!==c);state.order.splice(i,1);
      if(state.active){if(curId===c.id)state.turnIdx=i>=state.order.length?0:i;else state.turnIdx=state.order.indexOf(curId);}log(`${c.name} sale del combate`);},T('Quitar del combate'));toast(`${c.name} ${T('sale del combate')}`,6000,true);break;
    case 'selmodo':selModoSet(!selActivo());render();break;   // «Quitar varias»: activa o desactiva el modo selección (casillas en las filas y barra de selección)
    case 'selcancel':selModoSet(false);render();break;
    case 'selatajo':selAtajo(b.dataset.k);selPinta();break;
    case 'selquitar':{   // UN solo paso de deshacer para todo el lote; la cuenta (pura) sale de MapasTacticos.quitarCriaturas
      const r=MapasTacticos.quitarCriaturas(state,selIds()),n=r.quitadas.length;
      selModoSet(false);
      if(!n){render();break;}
      commit(()=>{state.creatures=r.creatures;state.order=r.order;state.turnIdx=r.turnIdx;state.expanded=r.expanded;r.quitadas.forEach(x=>condAbierto.delete(x.id));
        log(n===1?`Sale del combate: ${r.quitadas[0].name}`:`Salen del combate: ${r.quitadas.map(x=>x.name).join(', ')}`);},'Quitar varias del combate');
      toast(n===1?`${r.quitadas[0].name} sale del combate`:`${n} criaturas salen del combate`,6000,true);break;}
    case 'rollnpc':{
      /* solo a las criaturas (no jugadores) que aún no tienen iniciativa; la casilla del diálogo «Volver a tirar también a las que ya la tienen» las incluye (la tirada de una sola criatura es «Repetir iniciativa») */
      const todos=state.creatures.filter(esPNJ),pend=todos.filter(x=>x.init==null);
      if(!todos.length){toast(T('No hay criaturas (que no sean jugadores) a las que tirar la iniciativa'));break;}
      if(!pend.length)toast(T('Todas las criaturas ya tienen iniciativa: puedes volver a tirarla para todas desde el diálogo'),5000);
      askSorpresa({pendientes:pend.length,total:todos.length}).then(r=>{if(!r)return;
      const ids=r.ids,mode=state.iniMode||'tirada',porTipo=new Map(),sor=new Set(ids),slots=[],destino=r.repetir?todos:pend;   /* slots: lo que tira un d20 (o 2 con desventaja) y las criaturas que lo comparten */
      if(!destino.length){toast(T('Nada que tirar: todas tienen ya su iniciativa'));return;}
      for(const x of destino){
        const des=sor.has(x.factionId);
        if(mode==='grupo'){const key=(x.tpl||x.name.replace(/ \d+$/,''))+'|'+(des?'d':'n');let sl=porTipo.get(key);if(!sl){sl={des,ids:[]};porTipo.set(key,sl);slots.push(sl);}sl.ids.push(x.id);}
        else slots.push({des,ids:[x.id]});}
      const fin=rs=>commit(()=>{
        let k=0,s=0;
        slots.forEach((sl,i)=>{for(const id of sl.ids){const x=get(id);if(!x)continue;x.init=rs[i]+(x.initBonus||0);k++;if(sl.des)s++;}});
        const nom=ids.map(id=>fac(id).name).join(', ');
        log(`Iniciativa ${mode==='fija'?'fija':mode==='grupo'?'por tipo':'tirada'} para ${k} PNJ`+(ids.length?` · sorpresa: ${nom}${s?` (${s} PNJ con desventaja)`:''}`:' · sin sorpresa')+(r.repetir&&destino.length>pend.length?' · repetida a las que ya tenían':''));
        if(ids.some(id=>fac(id).pc))toast(T('Los jugadores han sido sorprendidos: tiran su iniciativa con desventaja'),6000);
        sortInto(state);});
      /* 'fija': sin dados (5 con sorpresa, 10 si no). Con dados: todos los d20 juntos en UNA tirada de la bandeja y un solo paso de deshacer; si se cancela, no cambia nada.
         El cartel enseña a cada criatura (o tipo) con su resultado, en el orden de iniciativa, sin sumar los dados */
      if(mode==='fija')fin(slots.map(sl=>sl.des?5:10));
      else{const prim=sl=>get(sl.ids[0]),nom=sl=>{const x=prim(sl);return sl.ids.length>1?x.name.replace(/ \d+$/,'')+' ×'+sl.ids.length:x.name;};
        tiraIniciativas(slots.map(sl=>sl.des),{quien:T('PNJ'),boton:b,nombres:slots.map(nom),bonos:slots.map(sl=>prim(sl).initBonus||0)},fin);}});break;}
    case 'sort':commit(()=>{sortInto(state);},T('Ordenar'));break;
    case 'encpick':mtEncElegir(b);break;
    case 'retomar':mtRetomarElegir(b);break;   // combates sin terminar (partida-encuentro.js): una, se retoma; varias, menú
    case 'end':if(esPer()&&ganchos.terminar&&ganchos.terminar())break;commit(()=>{state.summary=mkSummary();state.active=false;state.turnIdx=0;log(`Fin del combate tras ${state.round} rondas`);},T('Terminar combate'));cbCronicaAlTerminar();toast(T('Combate terminado'),6000,true);break;
    case 'cbcronquita':cbCronicaQuitar();break;
    case 'cbcronguarda':cbCronicaGuardar();break;
    case 'cbcronver':e.preventDefault();cbCronicaVer();break;
    case 'newenc':cbCronicaAntesDeLimpiar();commit(()=>{state.summary=null;const vuelven=(state.huidas||[]).filter(isPC).map(x=>{delete x.huyo;return x;});delete state.huidas;state.creatures=[...state.creatures.filter(isPC),...vuelven];   /* los jugadores que habían huido vuelven; las demás criaturas huidas se van con el encuentro */state.creatures.forEach(c=>delete c.hph);state.active=false;state.round=1;state.total=0;state.turnIdx=0;state.log=[];state.example=false;state.lastRoll=null;sortInto(state);},T('Nuevo encuentro'));toast(T('Listo para el siguiente encuentro'),6000,true);mtEncElegir(null,{nuevo:true});break;
    case 'clearall':cbCronicaAntesDeLimpiar();commit(()=>{state.summary=null;state.creatures=[];delete state.huidas;state.order=[];state.active=false;state.round=1;state.total=0;state.log=[];state.example=false;state.lastRoll=null;{const usa=new Set(todasCriaturas().map(c=>c.factionId));state.factions=state.factions.filter((f,i)=>i<3||usa.has(f.id));}},T('Vaciar el combate'));toast(T('Combate vaciado'),6000,true);break;   // fin, nuevo encuentro y vaciar: solo el mapa táctico en foco; se quedan los bandos que usan los demás
    case 'addfac':commit(()=>{const cols=['#d08a2c','#2aa3a3','#c2508f','#7a8a3a','#5f6fd6'];state.factions.push({id:uid(),name:'Nuevo bando',color:cols[state.factions.length%cols.length],pc:false});});break;
    // fichas
    case 'adv':state.adv=+b.dataset.v;save();render();break;
    case 'clearroll':commit(()=>state.lastRoll=null);break;
    case 'recharge':if(!c)return;commit(()=>{const a=b.dataset.a;if(c.used[a]){delete c.used[a];log(`${c.name}: ${a} recargada a mano`);}else{c.used[a]=true;log(`${c.name} usa ${a}`);}});break;
    case 'use':if(!c)return;commit(()=>{const a=b.dataset.a,v=+b.dataset.v;c.uses[a]=(c.uses[a]||0)===v?v-1:v;});break;
    case 'la':if(!c)return;commit(()=>{const v=+b.dataset.v;c.la=c.la===v?v-1:v;});break;
    case 'lr':if(!c)return;commit(()=>{const v=+b.dataset.v;const was=c.lr;c.lr=c.lr===v?v-1:v;if(c.lr<was)log(`${c.name} usa Resistencia legendaria (${c.lr} restantes)`);});break;
    case 'editfromrow':{if(c.fid){location.hash='personajes/'+c.fid;break;}if(c.pcId){openPC(c.pcId);break;}
      const m=tpl(c.tpl),same=state.creatures.filter(x=>x.tpl===c.tpl).map(x=>x.id);
      if(!m)break;
      if(m.id)openEditor(m);else openEditor(m,{asNew:true,relink:same});break;}
    case 'editinst':{const m=cTpl(c);if(m)openEditor(structuredClone(m),{inst:c.id});break;}
    case 'resetinst':{const m=tpl(c.tpl);commit(()=>{delete c.sb;if(m){c.ac=m.ac;c.initBonus=m.in??c.initBonus;if(m.hp!=null){c.maxHp=m.hp;c.hp=Math.min(c.hp,c.maxHp);}c.la=laMax(m);c.lr=lrMax(m);}log(`${c.name}: vuelve a su ficha original`);});break;}
    case 'mkfromrow':openEditor({n:c.name.replace(/ \d+$/,''),sz:'Medium',ty:'Humanoid',ac:c.ac,hp:c.maxHp,in:c.initBonus,ab:[10,10,10,10,10,10]},{asNew:true,relink:[c.id]});break;
    // bestiario
    case 'sheetfold':if(!MOB.matches)break;{const p=$('#curpanel'),c=p.classList.toggle('folded');try{Store.set('combat-sheet-folded',c?'1':'');}catch(e){}}break;
    // libro del combate: cintas de páginas, paginador, y «+ Criatura» (página «Añadir criatura»)
    case 'cbpag':cbIr(b.dataset.p);break;
    case 'cbpaso':{if(b.getAttribute('aria-disabled')==='true')break;const V=cbPagsVis(),i=V.findIndex(x=>x[0]===cbPag)+ +b.dataset.d;if(V[i])cbIr(V[i][0]);break;}
    case 'addquick':{if(cbOn)cbIr('anadir');else $('#addform').scrollIntoView({behavior:'smooth',block:'start'});$('#a-name').focus({preventScroll:cbOn});break;}
    case 'railgo':{if(esPer()&&ganchos.railgo&&ganchos.railgo(b.dataset.id))break;if(cbOn&&cbPag!=='iniciativa')cbIr('iniciativa');const el=document.querySelector(`.row[data-id="${b.dataset.id}"]`);if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash');}}break;
    case 'gosheet':$('#curpanel').classList.remove('folded');$('#curpanel').scrollIntoView({behavior:'smooth',block:'start'});break;
    case 'openbest':openBest();break;
    case 'openpal':Paleta.abre();break;
    case 'closemodal':closeModals();break;
    case 'bpick':_set_bSel(b.dataset.k);renderBest();if(matchMedia('(max-width:760px)').matches)$('#bview').scrollIntoView({behavior:'smooth'});break;
    case 'badd':{const bar=b.closest('.bactions'),m=tpl(bar.dataset.k);const q=Math.max(1,Math.min(20,parseInt(bar.querySelector('.bv-qty').value,10)||1));addFromTpl(m,bar.querySelector('.bv-fac').value,q);toast(`${q>1?q+'× ':''}${m.n} añadido al combate`);break;}
    case 'bclone':openEditor(tpl(b.closest('.bactions')?.dataset.k||bSel),{asNew:true});break;
    case 'bedit':openEditor(tpl(b.closest('.bactions')?.dataset.k||bSel));break;
    case 'bdel':{const m=tpl(b.closest('.bactions')?.dataset.k||bSel);_set_MY(MY.filter(x=>x!==m));saveBest();_set_bSel(null);renderBest();if(curView()==='ficha')location.hash='#compendio/criaturas';else if(curView()==='criaturas'&&gkTab('criaturas')){renderCreatureView();if(route().slug)location.hash='#compendio/criaturas';}toast(`«${m.n}» borrada del bestiario`);break;}
    case 'newtpl':openEditor(null,{asNew:true});break;
    case 'closeedit':$('#editmodal').hidden=true;if($('#bestmodal').hidden)document.body.classList.remove('modal-open');break;
    case 'openio':$('#io-text').value=JSON.stringify(backupData(),null,1);$('#iomodal').hidden=false;imPrefs();syncModalOpen();break;
    case 'bkdl':{bkBajar(bkTexto(),Copia.nombre(Date.now()));toast(T('Copia descargada'));break;}
    case 'bkcancel':_set_bkPend(null);$('#bk-res').innerHTML='';break;
    case 'bkrestore':{if(!bkPend)break;bkBajar(bkTexto(),Copia.nombre(Date.now(),'antes-de-restaurar'));const n=Store.restore(bkPend.datos,bkPend.campanas);_set_bkPend(null);toast(T('Copia restaurada')+' ('+n+')');setTimeout(()=>recarga(),700);break;}
    case 'updbuscar':{if(UPD){_set_updManual(true);window.__AppShell.actualizar.buscar();}break;}
    case 'updinstalar':{if(UPD)window.__AppShell.actualizar.instalar();break;}
    case 'updabrir':{if(UPD)window.__AppShell.actualizar.abrir();break;}
    case 'imcarpeta':{if(!IMES)break;window.__AppShell.imagenes.elegir().then(c=>{if(c)imCarga().then(imPrefs);}).catch(()=>{});break;}
    case 'closeio':$('#iomodal').hidden=true;syncModalOpen();break;
    case 'histopen':histAbre();break;
    case 'histclose':histCierra();break;
    case 'histborrar':histBorra();break;
    case 'iocopy':{const t=JSON.stringify(backupData());$('#io-text').value=t;navigator.clipboard?.writeText(t).then(()=>toast('Copiado. Pégalo en un archivo de texto para guardarlo')).catch(()=>{$('#io-text').select();toast('Selecciona el texto y cópialo a mano');});break;}
    case 'ioimport':{try{const d=JSON.parse($('#io-text').value);
      const best=cleanList(Array.isArray(d)?d:(d.bestiario||[])).map(x=>normItem('criaturas',x)),grp=Array.isArray(d)?[]:(d.grupo||[]),enc=Array.isArray(d)?[]:(d.encuentros||[]),tbs=Array.isArray(d)?[]:(d.tablas||[]);
      if(!Array.isArray(best)||!Array.isArray(grp)||!Array.isArray(enc))throw 0;
      const up=(arr,list)=>{let k=0;for(const m of list){if(!m||!m.n)continue;m.id=m.id||uid();const i=arr.findIndex(x=>x.id===m.id);if(i>=0)arr[i]=m;else arr.push(m);k++;}return k;};
      const a=up(MY,best),g=up(PARTY,grp),e2=up(PRESETS,enc),tb2=up(TABLES,tbs.filter(x=>x&&Array.isArray(x.cols)));saveTables();
      if(d&&Array.isArray(d.grupos)){saveParty();_set_GRP(Grupos.normLista(d.grupos));grpSave();grpSync();if(!$('#view-jugadores').hidden)renderParty();}   // los grupos de la copia sustituyen a los actuales; las tarjetas que falten se recolocan solas
      if(d.modulos&&Array.isArray(d.modulos.list)){const M=mods();
        // solo interruptores sí/no y sin claves especiales: «__proto__» en el archivo cambiaría el prototipo de M.on
        for(const[k,v] of Object.entries(d.modulos.on||{}))if(typeof v==='boolean'&&k!=='__proto__'&&k!=='constructor')M.on[k]=v;
        for(const m of cleanMods(d.modulos.list)){if(!m||!m.id)continue;const i=M.list.findIndex(x=>x.id===m.id);if(i>=0)M.list[i]=m;else M.list.push(m);}saveMods();refreshMods();}
      if(d&&d.campana&&Array.isArray(d.campana.items)){if(!cpLoaded){cpLoad();_set_cpLoaded(true);}for(const x of Notas.cargar(JSON.stringify({items:d.campana.items}))){const i=CP.findIndex(o=>o.id===x.id);if(i>=0)CP[i]=x;else CP.push(x);}_set_cpDirty(true);cpFlush();if(!$('#view-campana').hidden)renderCampana();}
      saveBest();saveParty();savePresets();if(!$('#bestmodal').hidden)renderBest();renderParty();render();$('#iomodal').hidden=true;syncModalOpen();
      toast(`Importado: ${a} criaturas, ${g} personajes, ${e2} encuentros y ${tb2} tablas`);}catch(err){toast('El texto pegado no es una copia de seguridad válida');}break;}
    case 'unlink':formTpl=null;renderLinked();break;
    default:extraAct(act,b,c,e);
  }
});
$('#bestmodal').addEventListener('click',e=>{if(e.target.id==='bestmodal')closeModals();});
for(const id of ['#b-q','#b-src','#b-cr','#b-cat'])$(id).addEventListener('input',renderBest);
$('#bestmodal').addEventListener('click',e=>{if(e.target.closest('a[href^="#"]'))closeModals();});
// (tanda 3b: sin el diálogo #prefmodal; «Novedades · vX» de las Preferencias ya está en la página Cuenta del libro y su enlace navega sin más)
$('#b-ty').addEventListener('click',e=>{const b=e.target.closest('[data-bty]');if(!b)return;_set_bTy(b.dataset.bty);try{Store.set('b-ty',bTy);}catch{}$('#b-cat').value='';renderBest();$('#b-q').focus();});

document.addEventListener('change',e=>{
  const el=e.target,frow=el.closest('.frow');
  if(el.matches&&el.matches('input[data-selq]')){const r=el.closest('.row');if(r){selMarca(r.dataset.id,el.checked);selPinta();}return;}   // casilla del modo «Quitar varias»: no repinta las filas (se conserva el foco)
  if(frow&&el.dataset.fact){const f=state.factions.find(x=>x.id===frow.dataset.fid);
    commit(()=>{if(el.dataset.fact==='color')f.color=el.value;else if(el.dataset.fact==='name')f.name=el.value.trim()||f.name;else if(el.dataset.fact==='pc')f.pc=el.checked;else if(el.dataset.fact==='aliado')f.aliado=el.checked;});return;}
  const row=el.closest('.row');
  if(row&&el.dataset.field){const c=get(row.dataset.id),k=el.dataset.field;
    commit(()=>{let v=el.value;
      if(k==='init'){const r=v.trim()===''?null:parseInt(v,10);c.init=isNaN(r)?null:r;}
      else if(['hp','maxHp','ac','initBonus'].includes(k)){v=parseInt(v,10);if(isNaN(v))return;const hp0=c.hp;c[k]=k==='hp'?Math.max(0,Math.min(v,c.maxHp)):v;if(k==='maxHp')c.hp=Math.min(c.hp,v);if(hp0<=0&&c.hp>0){c.ds=0;c.df=0;}}   /* con 1 PG o más se reinician las marcas de las salvaciones contra muerte */
      else c[k]=k==='name'?(v.trim()||c.name):v;});}
  if(el.id==='o-skip')commit(()=>state.skipDead=el.checked);
  if(el.id==='o-dur')commit(()=>state.tickDur=el.checked);
  if(el.id==='o-hpmode')commit(()=>{state.hpMode=el.value;state.hpRoll=el.value!=='media';});
  if(el.id==='o-inimode')commit(()=>state.iniMode=el.value);
  if(el.id==='o-recharge')commit(()=>state.autoRecharge=el.checked);
  if(el.id==='o-rotate')commit(()=>state.rotate=el.checked);
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-fact="del"]');if(!b||b.disabled)return;const id=b.closest('.frow').dataset.fid;if(todasCriaturas().some(c=>c.factionId===id))return;commit(()=>{state.factions=state.factions.filter(f=>f.id!==id);});});

/* ---------- alta con búsqueda ---------- */
let formTpl=null, suggIdx=-1, suggRes=[];
function renderLinked(){
  const m=tpl(formTpl),el=$('#a-linked');el.hidden=!m;
  if(m)el.innerHTML=`<div class="linked"><span>${ic('book')} Ficha: <b>${esc(m.n)}</b> · VD ${esc(m.cr??'–')}</span><button type="button" class="more" data-act="unlink" aria-label="Desvincular ficha" style="font-size:14px">✕</button></div>`;
}
function pickSugg(m){
  formTpl=tkey(m);
  $('#a-name').value=m.n;$('#a-hp').value=hpDados(m)?m.hd:(hpModo()!=='media'&&m.hd?hpFrom(m):(m.hp??''));   /* con dados (tirada o mínima la media), la expresión: se tira en la bandeja al añadir */$('#a-ac').value=m.ac??'';$('#a-bonus').value=m.in??0;
  $('#sugg').hidden=true;renderLinked();
}
$('#a-name').addEventListener('input',e=>{
  formTpl=null;renderLinked();
  const q=e.target.value.trim();
  suggRes=q.length<2?[]:searchBest(q).slice(0,8);suggIdx=-1;
  const S=$('#sugg');S.hidden=!suggRes.length;
  S.innerHTML=suggRes.map((m,i)=>`<li><button type="button" data-si="${i}"><span>${esc(m.n)}${m.id?'<span class="mine">mía</span>':''}</span><small>VD ${esc(m.cr??'–')} · ${esc(tr(TYPE,m.ty||''))}</small></button></li>`).join('');
});
$('#sugg').addEventListener('mousedown',e=>{const b=e.target.closest('[data-si]');if(b){e.preventDefault();pickSugg(suggRes[+b.dataset.si]);}});
$('#a-name').addEventListener('blur',()=>setTimeout(()=>$('#sugg').hidden=true,120));
$('#a-name').addEventListener('keydown',e=>{
  const S=$('#sugg');if(S.hidden||!suggRes.length)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();suggIdx=(suggIdx+(e.key==='ArrowDown'?1:-1)+suggRes.length)%suggRes.length;S.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('hl',i===suggIdx));}
  else if(e.key==='Enter'&&suggIdx>=0){e.preventDefault();pickSugg(suggRes[suggIdx]);}
  else if(e.key==='Escape'){S.hidden=true;}
});

/* teclado de las cintas de páginas del libro, en captura (como las de los mapas): las flechas no llegan a los atajos de turno */
document.addEventListener('keydown',e=>{
  const t=e.target.closest&&e.target.closest('#cbpags [role="tab"]');if(!t||e.altKey||e.ctrlKey||e.metaKey)return;
  const L=[...document.querySelectorAll('#cbpags [role="tab"]:not([hidden])')],i=L.indexOf(t);let j=null;
  if(e.key==='ArrowDown'||e.key==='ArrowRight')j=(i+1)%L.length;else if(e.key==='ArrowUp'||e.key==='ArrowLeft')j=(i-1+L.length)%L.length;
  else if(e.key==='Home')j=0;else if(e.key==='End')j=L.length-1;
  if(j===null)return;e.preventDefault();e.stopPropagation();cbIr(L[j].dataset.p,true);
},true);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.body.classList.contains('modal-open')){if(!$('#iomodal').hidden)$('#iomodal').hidden=true;else if(!$('#pcmodal').hidden){$('#pcmodal').hidden=true;syncModalOpen();}else if(!$('#jugmodal').hidden){$('#jugmodal').hidden=true;syncModalOpen();}else if(!$('#editmodal').hidden){$('#editmodal').hidden=true;if($('#bestmodal').hidden)document.body.classList.remove('modal-open');}else closeModals();return;}
  if(e.target.matches('[data-amt]')&&e.key==='Enter'){e.preventDefault();const c=get(e.target.closest('.row').dataset.id);applyHP(c,e.shiftKey?'heal':'dmg',e.target.value);return;}
  if(document.body.classList.contains('modal-open'))return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.target.matches('input,select,textarea')){e.preventDefault();undo();return;}
  if(e.target.matches('input,select,textarea,button'))return;
  const enCombate=document.documentElement.dataset.page==='combate';   // los atajos de turno, solo en la pantalla de combate (en La Crónica u otro libro, → no arranca el combate ni abre «¿Entran los PNJ que acompañan?»)
  if(enCombate&&(e.key==='ArrowRight'||e.key===' '||e.key==='n')){e.preventDefault();next();}
  if(enCombate&&(e.key==='ArrowLeft'||e.key==='p')){e.preventDefault();prev();}
  if(e.key==='b'){e.preventDefault();openBest();}
  if(!e.ctrlKey&&!e.metaKey&&!e.altKey){const B={c:'#combate',1:'#campana',2:'#personajes',3:'#compendio',4:'#utilidades'}[e.key];if(B){e.preventDefault();location.hash=B;}}
});

$('#addform').addEventListener('submit',e=>{
  e.preventDefault();
  const name=$('#a-name').value.trim();if(!name)return;
  const qty=Math.max(1,Math.min(20,parseInt($('#a-qty').value,10)||1));
  const bonus=parseInt($('#a-bonus').value,10)||0,hpE=$('#a-hp').value||'1',initE=$('#a-init').value.trim();
  const ac=parseInt($('#a-ac').value,10);const fid=$('#a-fac').value;const m=tpl(formTpl),tpC=formTpl;
  const rueda=initE===''&&(state.active||!fac(fid).pc);   /* si hay que tirar la iniciativa, los d20 de todas las criaturas van juntos en una tirada de la bandeja */
  /* la vida por dados (2d8+4) va en la misma tirada que los d20: un grupo por tipo de dado, un dado (o expresión) por criatura; «tirada con la media como mínimo» si la casilla sigue siendo la expresión de la ficha */
  const xh=dadosExpr(hpE),suelo=m&&hpModo()==='minmedia'&&hpE===m.hd?m.hp||0:0;
  const n0=qty>1?nextName(name):0;   /* los nombres que saldrán en el cartel */
  tiraCriaturas(Array.from({length:qty},(_,i)=>({ini:rueda?false:null,hp:xh,nom:qty>1?`${name} ${n0+i}`:name,bono:bonus})),{quien:name},rs=>{
  commit(()=>{
    state.example&&(state.example=false);
    const startN=qty>1?nextName(name):0;
    for(let i=0;i<qty;i++){
      const hp=xh?Math.max(1,suelo,rs[i].hp.reduce((a,b)=>a+b,0)+xh.k):roll(hpE)?.v||1;
      let init=initE===''?null:parseInt(initE,10);
      if(init===null&&rueda){init=(rs[i].ini??d20())+bonus;}
      const c={id:uid(),name:qty>1?`${name} ${startN+i}`:name,factionId:fid,init:isNaN(init)?null:init,initBonus:bonus,hp,maxHp:hp,temp:0,ac:isNaN(ac)?null:ac,conds:[],notes:'',ds:0,df:0,
        tpl:m?tpC:null,used:{},uses:{},la:m?laMax(m):0,lr:m?lrMax(m):0};
      addCreature(c);log(`Entra ${c.name}${c.init!=null?` (inic. ${c.init})`:''}`);
    }
  });
  formTpl=null;renderLinked();
  $('#a-name').value='';$('#a-init').value='';$('#a-hp').value='';$('#a-ac').value='';$('#a-bonus').value='0';$('#a-name').focus();
  });
});

// deshacer devuelve el foco al mapa táctico donde se hizo el cambio (va en la instantánea); con más de uno, el aviso lo nombra
function undo(){if(!undoStack.length)return;const cb0=state.summary&&state.summary.cb;_set_state(MapasTacticos.norm(JSON.parse(undoStack.pop())));const l=undoLbls.pop();fixOrder();save();render();cbCronicaTrasDeshacer(cb0);
  const mt=state.mapasTacticos.length>1?mtNombre(state.mapaFoco):'';toast((l?`${T('Deshecho')}: ${l}`:T('Deshecho'))+(mt?` en «${mt}»`:''));}
export {armed,cpBtn,confirmPop,cpClose,addCreature,nextName,nombreUnico,sbCreature,formTpl,suggIdx,suggRes,renderLinked,pickSugg,undo};
