import './compendio-dar.js';
import {$,AB,mod,SECS,sgn,SIZE,uid} from '../nucleo/utilidades-iniciales.js';
import {laMax,lrMax,MY,profB,saveBest,SIZE_DIE} from './bestiario-datos.js';
import {state} from '../combate/estado-combate.js';
import {commit,get,log,toast} from '../combate/combate.js';
import {render} from '../combate/combate-render.js';
import {_set_bSel,renderBest} from './bestiario.js';
import {gkTab} from './compendio-libros.js';
import {campDest,campDestHTML,crCampGuarda,crDeCamp} from './modulo-campana.js';
import {visAutoDe,visCamposHTML,visLee,visPinta} from './ficha-criatura.js';
import {crSrc,renderCreatureView} from './compendio-criaturas.js';
import {curView,fichaHref,route} from './compendio-rutas.js';
import {refreshCompView} from '../nucleo/jugador.js';
import {imgReduce} from '../campana/sesion-en-juego.js';
/* ---------- editor ---------- */
let edKey=null, edCid='', edRelink=null, edInst=null, edPrevHp=null;
function secToText(arr){return (arr||[]).map(a=>`### ${a[0]}${a[2]?` (${a[2]})`:''}\n${a[1]}`).join('\n\n');}
function textToSec(t){
  const out=[];let cur=null;
  for(const line of t.split('\n')){
    const h=line.match(/^###\s*(.+)$/);
    if(h){let name=h[1].trim(),tag='';const tm=name.match(/\s*\(((?:Recharge|Recarga)[^)]*|\d+\/(?:Day|día)[^)]*)\)\s*$/i);
      if(tm){tag=tm[1].replace(/^Recarga/i,'Recharge').replace(/\/día/i,'/Day');name=name.slice(0,tm.index).trim();}
      cur=[name,''];if(tag)cur[2]=tag;out.push(cur);}
    else if(cur)cur[1]+=(cur[1]?'\n':'')+line;
    else if(line.trim()){cur=['',line];out.push(cur);}
  }
  for(const a of out)a[1]=a[1].trim();
  return out.filter(a=>a[0]||a[1]);
}
function openEditor(m,{asNew=false,relink=null,inst=null}={}){
  edInst=inst;edKey=asNew||inst?null:(m&&m.id?m.id:null);edCid=!asNew&&!inst&&!edKey&&crDeCamp(m)?m.cid:'';   // edCid: la criatura es del módulo de la campaña abierta
  $('#ed-dest-caja').innerHTML=inst||edKey||edCid?'':campDestHTML('ed-dest','Mi bestiario (todas mis campañas)');
  edRelink=relink;
  m=m||{n:'',sz:'Medium',ty:'Humanoid',ab:[10,10,10,10,10,10]};edPrevHp=m.hp??null;
  $('#ed-h').textContent=inst?`Ficha en este encuentro · ${m.n}`:edKey||edCid?`Editar · ${m.n}`:(m.n?`Nueva a partir de ${m.n}`:'Nueva criatura');
  $('#ed-sz').innerHTML=Object.entries(SIZE).map(([k,v])=>`<option value="${k}" ${k===m.sz?'selected':''}>${v}</option>`).join('');
  const set=(id,v)=>$(id).value=v??'';
  set('#ed-n',asNew&&m.n&&!edRelink?`${m.n} (variante)`:m.n);set('#ed-ty',m.ty);set('#ed-al',m.al);set('#ed-cr',m.cr);set('#ed-xp',m.xp);set('#ed-ac',m.ac);set('#ed-hp',m.hp);set('#ed-hd',m.hd);set('#ed-in',m.in);set('#ed-sp',m.sp);set('#ed-src',crSrc(m));
  set('#ed-sk',m.sk);set('#ed-se',m.se);set('#ed-pp',m.pp);set('#ed-la',m.la);set('#ed-vu',m.vu);set('#ed-re',m.re);set('#ed-im',m.im);set('#ed-lu',m.l?m.lu??3:'');
  edImg=m.img||null;edTok=m.tok||null;edImgsRender();
  const ab=m.ab||[10,10,10,10,10,10];
  $('#ed-ab').innerHTML=AB.map((l,i)=>`<label class="f">${l}<input id="ed-ab${i}" type="number" value="${ab[i]}"></label><label class="f">Salv. ${l}<input id="ed-sv${i}" type="number" value="${m.sv?m.sv[i]:mod(ab[i])}"></label>`).join('');
  for(const[k] of SECS)set('#ed-'+k,secToText(m[k]));
  $('#ed-vis').innerHTML=visCamposHTML(m.vis,edVisAuto());
  edCalcRender();
  $('#editmodal').hidden=false;document.body.classList.add('modal-open');setTimeout(()=>$('#ed-n').focus(),0);
}
/* Calculadora del editor: bonificador de competencia, PG por dados, iniciativa… a partir de lo escrito en el formulario */
function edVals(){
  const g=id=>parseInt($(id).value,10),ab=AB.map((_,i)=>{const x=g('#ed-ab'+i);return isNaN(x)?10:x;});
  return {ab,sz:$('#ed-sz').value,cr:$('#ed-cr').value,hd:$('#ed-hd').value.replace(/\s/g,''),hp:g('#ed-hp')};
}
function edDice(v){
  const die=SIZE_DIE[v.sz]||8,con=mod(v.ab[2]),d=v.hd.match(/^(\d+)d(\d+)/i);
  let n=d?+d[1]:Math.max(1,Math.round((v.hp||die)/((die+1)/2+con)));
  return {n,die,con};
}
function edCalcRender(){
  const el=$('#ed-calctxt');if(!el)return;
  const v=edVals(),pb=profB({cr:v.cr}),{n,die,con}=edDice(v);
  el.textContent=`Bonificador de competencia +${pb} (VD ${v.cr||'–'}) · PG con dados: ${n}d${die} ${con<0?'-':'+'} ${Math.abs(n*con)} = ${Math.max(1,Math.floor(n*(die+1)/2+n*con))} (${n}×${sgn(con)} de CON)`;
}
$('#ed-calc').addEventListener('click',e=>{
  const k=e.target.dataset.edcalc;if(!k)return;
  const v=edVals(),set=(id,x)=>{$(id).value=x;};
  if(k==='hp'){const {n,die,con}=edDice(v),f=n*con;set('#ed-hd',`${n}d${die}${f?(f>0?'+':'')+f:''}`);set('#ed-hp',Math.max(1,Math.floor(n*(die+1)/2+f)));}
  else if(k==='in')set('#ed-in',mod(v.ab[1]));
  else if(k==='sv')AB.forEach((_,i)=>set('#ed-sv'+i,mod(v.ab[i])));
  else if(k==='pp')set('#ed-pp',10+mod(v.ab[4]));
  edCalcRender();
});
const edVisAuto=()=>visAutoDe($('#ed-se').value,$('#ed-t').value);   // lo que ya dicen sus «Sentidos» y sus atributos
$('#editform').addEventListener('input',e=>{if(e.target.id==='ed-se'||e.target.id==='ed-t')visPinta($('#ed-vis'),edVisAuto());if(e.target.closest('#ed-ab')||['ed-sz','ed-cr','ed-hd','ed-hp'].includes(e.target.id))edCalcRender();});
let edImg=null,edTok=null;
function edImgsRender(){
  const slot=(k,tit,src,cls)=>`<div class="edslot"><b>${tit}</b>${src?`<img class="${cls}" src="${src}" alt="">`:'<span class="pcsub">Sin imagen</span>'}<label class="btn sm">${src?'Cambiar':'Añadir'}<input type="file" accept="image/*" data-edimg="${k}" hidden></label>${src?`<button type="button" class="btn sm ghost" data-edrm="${k}">Quitar</button>`:''}</div>`;
  $('#ed-imgs').innerHTML=slot('tok','Token',edTok,'tokimg')+slot('img','Ambientación',edImg,'crart');
}
$('#ed-imgs').addEventListener('change',async e=>{const k=e.target.dataset.edimg;if(!k)return;const d=await imgReduce(e.target.files[0],k==='tok');if(d){if(k==='tok')edTok=d;else edImg=d;}edImgsRender();});
$('#ed-imgs').addEventListener('click',e=>{const k=e.target.dataset.edrm;if(!k)return;if(k==='tok')edTok=null;else edImg=null;edImgsRender();});
$('#editform').addEventListener('submit',e=>{
  e.preventDefault();
  const v=id=>$(id).value.trim(), n=id=>{const x=parseInt($(id).value,10);return isNaN(x)?undefined:x;};
  const m={id:edKey||uid(),n:v('#ed-n'),sz:v('#ed-sz'),ty:v('#ed-ty'),al:v('#ed-al'),cr:v('#ed-cr'),xp:n('#ed-xp'),ac:n('#ed-ac'),hp:n('#ed-hp'),hd:v('#ed-hd').replace(/\s/g,''),in:n('#ed-in'),sp:v('#ed-sp'),src:v('#ed-src'),
    ab:AB.map((_,i)=>n('#ed-ab'+i)??10),sv:AB.map((_,i)=>n('#ed-sv'+i)??mod(n('#ed-ab'+i)??10)),sk:v('#ed-sk'),se:v('#ed-se'),pp:n('#ed-pp'),la:v('#ed-la'),vu:v('#ed-vu'),re:v('#ed-re'),im:v('#ed-im')};
  for(const[k] of SECS){const s=textToSec($('#ed-'+k).value);if(s.length)m[k]=s;}
  m.img=edImg||undefined;m.tok=edTok||undefined;
  if(m.l){const lu=n('#ed-lu');if(lu!=null)m.lu=lu;}
  if(m.in==null)m.in=mod(m.ab[1]);
  m.vis=visLee($('#ed-vis'))||undefined;
  for(const k in m)if(m[k]===''||m[k]===undefined)delete m[k];
  if(!m.n){toast('Ponle un nombre');return;}
  if(edInst){
    const c=get(edInst);delete m.id;edInst=null;$('#editmodal').hidden=true;if($('#bestmodal').hidden)document.body.classList.remove('modal-open');
    if(c){commit(()=>{c.sb=m;c.ac=m.ac;c.initBonus=m.in??0;
      if(m.hp!=null&&m.hp!==edPrevHp){const d=m.hp-(edPrevHp??c.maxHp);c.maxHp=m.hp;c.hp=Math.max(0,Math.min(c.maxHp,c.hp+Math.max(d,0)));}
      c.la=laMax(m);c.lr=lrMax(m);log(`${c.name}: ficha editada en el encuentro`);});toast(`Ficha de «${c.name}» editada solo en este encuentro`);}
    return;
  }
  const enCamp=!edKey&&(!!edCid||campDest('ed-dest'));let key='my:'+m.id;
  if(enCamp){if(edCid)m.cid=edCid;key=crCampGuarda(m);}
  else{const i=MY.findIndex(x=>x.id===m.id);if(i>=0)MY[i]=m;else MY.push(m);saveBest();}
  if(edRelink)commit(()=>{for(const c of state.creatures)if(edRelink.includes(c.id)){c.tpl=key;c.la=laMax(m);c.lr=lrMax(m);}});
  $('#editmodal').hidden=true;
  if(!$('#bestmodal').hidden){_set_bSel(key);renderBest();}else document.body.classList.remove('modal-open');
  render();if(curView()==='ficha'&&route().tab==='criaturas'){const h=fichaHref('criaturas',m.n);if(location.hash!==h)location.hash=h;else refreshCompView();}
  else if(curView()==='criaturas'&&gkTab('criaturas')){renderCreatureView();const h=fichaHref('criaturas',m.n);if(route().slug&&location.hash!==h)location.hash=h;else refreshCompView();}   // Bestiario (C3): el índice con la criatura nueva y, si había una abierta, la guardada
  toast(`«${m.n}» guardada en ${enCamp?'el módulo de la campaña':'tu bestiario'}`);
});

export {edKey,edRelink,edInst,edPrevHp,secToText,textToSec,openEditor,edVals,edDice,edCalcRender,edImg,edTok,edImgsRender};
