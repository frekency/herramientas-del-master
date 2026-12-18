import './bestiario.js';
import {$,esc,ic,uid} from '../servicios/utilidades-iniciales.js';
import {laMax,lrMax,tkey} from '../servicios/bestiario-datos.js';
import {state} from '../combate/estado-combate.js';
import {commit,d20,fac,hpDados,hpFrom,log,tiraCriaturas,toast} from '../combate/combate.js';
import {render} from '../combate/combate-render.js';
import {compFind,renderBest} from './bestiario.js';
import {addCreature,nextName} from '../combate/combate-acciones.js';
import {fold,PARTY,pcSub,saveParty,SPELLS} from '../servicios/conjuros-datos.js';
import {openPC,renderParty} from './grupos-campana.js';
import {cmBody,compList,OBJ_KIND} from './compendio.js';
import {acBloqueado} from '../servicios/campanas-cuentas-y-sincronizacion.js';
/* ---------- herramientas del compendio: dar cosas a un personaje ---------- */
/* Botón de una barra de acciones de la entrada: icono + texto (en .gk-bt). En el libro, si la página derecha es estrecha, solo se ve el icono;
   el texto sigue para el lector (y en title y aria-label), así que el nombre accesible no cambia. */
const btAcc=(i,t)=>`${ic(i)}<span class="gk-bt">${t}</span>`;
function giveBar(ty,n){
  if(ty==='clases')return `<div class="gvbar"><button type="button" class="btn primary" data-act="gvnewpc" data-n="${esc(n)}" title="Crear personaje de nivel 1" aria-label="Crear personaje de nivel 1">${btAcc('user','Crear personaje de nivel 1')}</button></div>`;
  const [lbl,btn]={conjuros:['Añadir a los conjuros de','Añadir'],objetos:['Dar a','Dar'],dotes:['Dar la dote a','Dar'],especies:['Aplicar a','Aplicar especie'],trasfondos:['Aplicar a','Aplicar trasfondo']}[ty]||[];
  if(!lbl)return '';
  if(!PARTY.length){const t=esc(T(lbl.replace(/^Añadir a los conjuros de$/,'Añadir a')))+'…';return `<div class="gvbar gvmini"><a class="btn" href="#jugadores" title="${esc(T('Crea un personaje en Jugadores para dárselo'))}" aria-label="${t}">${btAcc('give',t)}</a></div>`;}
  return `<div class="gvbar"><label class="f">${lbl}<select class="gvpc">${PARTY.map(p=>`<option value="${p.id}">${esc(p.n)}</option>`).join('')}</select></label><button type="button" class="btn primary" data-act="gvgive" data-ty="${ty}" data-n="${esc(n)}" title="${btn}" aria-label="${btn}">${btAcc('give',btn)}</button></div>`;
}
const ENT={'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#x27;':"'",'&#39;':"'"};
function tableMd(tb){
  const cap=(tb.match(/<caption>(.*?)<\/caption>/)||[])[1],head=/<thead>/.test(tb);
  const rows=[...tb.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(r=>[...r[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map(c=>c[1].replace(/<[^>]+>/g,'').replace(/\|/g,'/').trim()));
  return '\n\n'+(cap?`**${cap}**\n`:'')+rows.map((r,i)=>'| '+r.join(' | ')+' |'+(i===0&&head?'\n|'+r.map(()=>' --- ').join('|')+'|':'')).join('\n')+'\n\n';
}
function htmlTxt(h,tables=false){
  return String(h||'').replace(/<table[\s\S]*?<\/table>/g,tb=>{if(tables)return tableMd(tb);const c=tb.match(/<caption>(.*?)<\/caption>/);return c?`\n\n(Tabla «${c[1]}»: consúltala en el compendio.)\n\n`:'';})
    .replace(/<b><i>(.*?)<\/i><\/b>/g,'**$1**').replace(/<\/?b>/g,'**').replace(/<\/?i>/g,'*')
    .replace(/<h\d>(.*?)<\/h\d>/g,'\n\n**$1**\n\n').replace(/<li>/g,'\n- ').replace(/<\/p>|<\/ul>/g,'\n\n').replace(/<[^>]+>/g,'')
    .replace(/&(amp|lt|gt|quot|#x27|#39);/g,m=>ENT[m]).replace(/\n- (.*)\n\n(?=\n- )/g,'\n- $1').replace(/\n{3,}/g,'\n\n').trim();
}
// «<p><b><i>Rasgo.</i></b> texto</p>…» → [[Rasgo, texto], …]; los párrafos sueltos se suman al rasgo anterior
function traitsOf(h){
  const out=[];
  for(const part of String(h||'').split(/(?=<p><b><i>)/)){
    const m=part.match(/^<p><b><i>([\s\S]*?)<\/i>\.?<\/b>\s*([\s\S]*)$/);
    if(m)out.push([htmlTxt(m[1]).replace(/\*+/g,'').replace(/\.\s*$/,''),htmlTxt('<p>'+m[2])]);else if(out.length)out[out.length-1][1]+='\n\n'+htmlTxt(part);
  }
  return out.filter(a=>a[0]);
}
function addTrait(p,name,txt){p.t=p.t||[];if(p.t.some(a=>fold(a[0])===fold(name)))return false;p.t.push([name,txt]);return true;}
function giveTo(p,ty,n){
  if(ty==='conjuros'){
    const s=SPELLS[n.toLowerCase()],name=s?s.n:n;
    p.spc=p.spc||{ab:'',slots:Array(9).fill(0),used:[],list:[]};p.spc.list=p.spc.list||[];
    if(p.spc.list.some(x=>fold(x)===fold(name)))return `${p.n} ya tiene ${name}`;
    p.spc.list.push(name);return `${name} añadido a los conjuros de ${p.n}`;
  }
  const x=compFind(ty,n);if(!x)return 'No está en ningún módulo activo';
  if(ty==='objetos'){
    p.inv=p.inv||[];const it=p.inv.find(i=>fold(i.n)===fold(x.n));
    if(it)it.q=(it.q||1)+1;else p.inv.push({n:x.n});
    return `${x.n} para ${p.n}${it?` (ya tiene ${it.q})`:''}${x.s?'. Requiere sintonización: márcala en su ficha':''}`;
  }
  if(ty==='dotes')return addTrait(p,x.n,(x.req?`*Requisitos: ${x.req}.*\n\n`:'')+htmlTxt(x.d))?`${p.n} obtiene la dote ${x.n}`:`${p.n} ya tiene la dote ${x.n}`;
  if(ty==='especies'){
    if(p.espT)p.t=(p.t||[]).filter(a=>!p.espT.includes(a[0]));
    const tr=traitsOf(x.d).filter(([nm,tx])=>addTrait(p,nm,tx));
    p.esp=x.n;p.espT=tr.map(a=>a[0]);if(x.vel)p.sp=x.vel;
    return `${p.n} es ahora ${x.n.toLowerCase()}: ${tr.length} rasgo${tr.length===1?'':'s'}${x.vel?` y velocidad ${x.vel}`:''}`;
  }
  if(ty==='trasfondos'){
    if(p.tfT)p.t=(p.t||[]).filter(a=>!p.tfT.includes(a[0]));
    const added=[],nm=`Trasfondo: ${x.n}`;
    if(addTrait(p,nm,[['Características',x.car],['Habilidades',x.hab],['Herramientas',x.herr],['Equipo',x.equipo]].filter(a=>a[1]).map(([l,v])=>`**${l}:** ${v}`).join('\n\n')))added.push(nm);
    const ft=x.dote&&(compFind('dotes',x.dote)||compFind('dotes',x.dote.replace(/\s*\(.*\)$/,'')));
    if(ft&&addTrait(p,x.dote,htmlTxt(ft.d)))added.push(x.dote);
    p.tf=x.n;p.tfT=added;
    return `${p.n} tiene el trasfondo ${x.n}${ft&&added.includes(x.dote)?` y la dote ${x.dote}`:''}`;
  }
  return '';
}
function newPcFromClass(x){
  if(!x)return;
  const die=+((x.info?.['Dado de puntos de golpe']||'').match(/[dw](\d+)/i)||[])[1]||8,sv=fold(x.info?.['Competencias en tiradas de salvación']||'');
  openPC(null);
  $('#pc-cls').value=`${x.n} 1`;$('#pc-hp').value=$('#pc-cur').value=die;
  ({en:['strength','dexterity','constitution','intelligence','wisdom','charisma'],fr:['force','dexterite','constitution','intelligence','sagesse','charisme'],de:['starke','geschicklichkeit','konstitution','intelligenz','weisheit','charisma'],it:['forza','destrezza','costituzione','intelligenza','saggezza','carisma']}[DATA_LANG]||['fuerza','destreza','constitucion','inteligencia','sabiduria','carisma']).forEach((a,i)=>{if(sv.includes(a))$('#pc-sv'+i).value=2;});
  toast(T(`Nivel 1: ${die} PG más tu modificador por Constitución. Las salvaciones de la clase ya llevan +2`),5200);
}
function invHTML(p){
  const att=p.inv.filter(i=>i.at).length;
  return `<div><h4><span>Objetos</span>${p.inv.some(i=>compFind('objetos',i.n)?.s)?`<span class="spmeta-h"><span class="dc">Sintonizados ${att}/3</span></span>`:''}</h4>`+p.inv.map((it,i)=>{const x=compFind('objetos',it.n);
    return `<details class="spell"><summary><b>${esc(it.n)}</b>${it.q>1?` <span class="pcsub">×${it.q}</span>`:''}<span class="spm">${esc(x?[x.t,x.r].filter(Boolean).join(', '):'')}</span>${x?.s?`<button type="button" class="tag ${it.at?'':'used'}" data-act="gvatt" data-pc="${p.id}" data-i="${i}" title="Pulsa para ${it.at?'quitar':'marcar'} la sintonización">${it.at?'Sintonizado':'Sin sintonizar'}</button>`:''}</summary>
      <div class="spbody">${x?cmBody(x,'objetos'):'<p class="hint" style="display:block">Este objeto no está en ningún módulo activo.</p>'}</div></details>`;}).join('')+'</div>';
}
function gvAct(act,b){
  if(act==='gvnewpc'){newPcFromClass(compFind('clases',b.dataset.n));return;}
  let p,msg='';
  if(act==='gvgive'){p=PARTY.find(x=>x.id===b.closest('.gvbar').querySelector('.gvpc').value);if(!p)return;msg=giveTo(p,b.dataset.ty,b.dataset.n);}
  if(act==='gvatt'){
    p=PARTY.find(x=>x.id===b.dataset.pc);const it=p?.inv?.[+b.dataset.i];if(!it)return;
    if(!it.at&&p.inv.filter(i=>i.at).length>=3){toast(`${p.n} ya tiene 3 objetos sintonizados`);return;}
    it.at=!it.at;if(!it.at)delete it.at;msg=`${it.n}: ${it.at?'sintonizado':'sin sintonizar'}`;
  }
  p.tyl=pcSub(p);saveParty();renderParty();render();
  if(msg)toast(msg,4200);
}
function fillCompDL(){
  for(const[id,tab] of [['#cm-obj-dl','objetos'],['#cm-esp-dl','especies'],['#cm-tf-dl','trasfondos']])
    $(id).innerHTML=compList(tab).map(x=>`<option value="${esc(x.n)}">${esc(tab==='objetos'?x.t||OBJ_KIND[x.k]||'':x._src)}</option>`).join('');
}
function openBest(){ $('#bestmodal').hidden=false;document.body.classList.add('modal-open');renderBest();setTimeout(()=>$('#b-q').focus(),0);}
function closeModals(){for(const id of ['#delmodal','#bestmodal','#editmodal','#iomodal','#pcmodal','#jugmodal',...(acBloqueado()?[]:['#acctmodal']),'#qrmodal','#itmodal','#pjvmodal','#palmodal'])$(id).hidden=true;document.body.classList.remove('modal-open');}
function syncModalOpen(){document.body.classList.toggle('modal-open',['#delmodal','#lanzmodal','#audmodal','#sesmodal','#bestmodal','#editmodal','#iomodal','#pcmodal','#jugmodal','#acctmodal','#qrmodal','#itmodal','#pjvmodal','#palmodal'].some(id=>!$(id).hidden));}   // el historial de tiradas ya no es un diálogo (#histmodal): es una página del libro Mesa del máster

function addFromTpl(m,fid,qty){
  const rueda=state.active||!fac(fid).pc,xh=hpDados(m);   /* los d20 de todas las criaturas y su vida por dados, juntos en una sola tirada de la bandeja */
  const n0=qty>1||state.creatures.some(c=>c.name===m.n)?nextName(m.n):0;   /* los nombres que saldrán en el cartel */
  tiraCriaturas(Array.from({length:qty},(_,i)=>({ini:rueda?false:null,hp:xh,nom:n0?`${m.n} ${n0+i}`:m.n,bono:m.in??0})),{quien:m.n},rs=>{
  commit(()=>{
    state.example&&(state.example=false);
    const isPCf=fac(fid).pc, base=m.n;
    const startN=qty>1||state.creatures.some(c=>c.name===base)?nextName(base):0;
    for(let i=0;i<qty;i++){
      const hp=hpFrom(m,rs[i].hp);
      const init=rueda?(rs[i].ini??d20())+(m.in??0):null;
      const c={id:uid(),name:startN?`${base} ${startN+i}`:base,factionId:fid,init,initBonus:m.in??0,hp,maxHp:hp,temp:0,ac:m.ac??null,conds:[],notes:'',ds:0,df:0,tpl:tkey(m),used:{},uses:{},la:laMax(m),lr:lrMax(m)};
      addCreature(c);log(`Entra ${c.name}${c.init!=null?` (inic. ${c.init})`:''}`);
    }
  });
  });
}

export {btAcc,giveBar,ENT,tableMd,htmlTxt,traitsOf,addTrait,giveTo,newPcFromClass,invHTML,gvAct,fillCompDL,openBest,closeModals,syncModalOpen,addFromTpl};
