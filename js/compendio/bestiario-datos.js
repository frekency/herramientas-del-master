import '../nucleo/utilidades-iniciales.js';
import {AB,BKEY,crNum,mod,sgn,tr,TYPE} from '../nucleo/utilidades-iniciales.js';
import {MODCR} from './modulos.js';
import {PARTY} from './conjuros-datos.js';
import {Indice} from '../nucleo/paleta-comandos.js';
import {pjProy} from '../personajes/personajes.js';
import {monPlantilla} from '../combate/monturas-datos.js';
/* ---------- bestiario ---------- */
let MY=[];
// Datos guardados o importados con otra forma (archivos ajenos, módulos del catálogo): solo objetos y con nombre de texto
const cleanList=(a,named=true)=>(Array.isArray(a)?a:[]).filter(x=>x&&typeof x==='object'&&!Array.isArray(x)&&(!named||String(x.n??'').trim())).map(x=>named||x.n!=null?{...x,n:String(x.n??'')}:x);
// Cada campo con el tipo que espera la página: los textos como texto y las listas como listas
const IMG_TYPES=['objetos','conjuros','especies','trasfondos','dotes','clases','rasgos'];   // tipos de módulo que pueden traer ilustración (campo img)
const ITEM_STR={objetos:'t r s k d precio',dotes:'cat req d',clases:'d',rasgos:'d cls sub tipo base',especies:'tipo tam vel d',trasfondos:'car dote hab herr equipo d',reglas:'cat tag d',
  conjuros:'d dur rg ct comp sch en fl',criaturas:'ty sz al cr sp sk se la im re vu tyl hd en'};
const txt=v=>v==null||typeof v==='string'?v:typeof v==='object'?'':String(v);
function normItem(k,x){
  if(IMG_TYPES.includes(k)&&'img' in x&&!(typeof x.img==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x.img)&&x.img.length<=90000))delete x.img;
  for(const f of (ITEM_STR[k]||'').split(' '))if(f&&f in x)x[f]=txt(x[f]);
  if(k==='objetos'&&'peso' in x){const p=Number(x.peso);if(Number.isFinite(p)&&p>=0)x.peso=Math.round(Math.min(9999,p)*1000)/1000;else delete x.peso;}   // peso en kg por unidad
  if(k==='objetos'){   // objetos propios: usos, consumible, contenedor (peso máximo y % que reduce) y los extras del ataque (salvación, competencia, gastable)
    const nn=(v,a,b)=>{v=Number(v);return v!==null&&v!==''&&Number.isFinite(v)?Math.min(b,Math.max(a,v)):null;};
    for(const [f,a,b] of [['uso',1,999],['cap',0,99999],['red',0,100]])if(f in x){const v=nn(x[f],a,b);if(v==null)delete x[f];else x[f]=f==='uso'?Math.round(v):v;}
    if('cons' in x)x.cons=!!x.cons;
    if('uni' in x&&x.uni!==true)delete x.uni;   // ejemplar único: al darlo otra vez se avisa de quién lo tiene (js/personajes/ejemplar-unico.js)
    if('pag' in x){const l=(Array.isArray(x.pag)?x.pag:[]).slice(0,100).filter(e=>e&&typeof e==='object').map(e=>({t:String(e.t??'').slice(0,80),x:String(e.x??'').slice(0,6000)})).filter(e=>e.t||e.x);if(l.length&&x.k==='libro')x.pag=l;else delete x.pag;}   // libro ya escrito: sus páginas {t título, x texto} pasan al ejemplar que se da (Ficha.invAnadir)
    if('rec' in x&&!(['alba','corto','largo'].includes(x.rec)&&x.uso>0))delete x.rec;
    if('arm' in x){const r=x.arm;if(r&&typeof r==='object'&&!Array.isArray(r)&&['ligera','media','pesada','escudo'].includes(r.tipo)){
      if(r.tipo==='escudo')x.arm={tipo:'escudo',bono:Math.round(nn(r.bono,0,10)??2)};
      else x.arm={tipo:r.tipo,ca:Math.round(nn(r.ca,0,30)??10),des:!!r.des,desMax:r.desMax==null?null:Math.round(nn(r.desMax,0,10)??2),fue:Math.round(nn(r.fue,0,30)??0),sig:!!r.sig};}else delete x.arm;}
    for(const [f,a,b] of [['mag',1,3],['bca',1,5],['cdc',1,40],['atc',0,30]])if(f in x){const v=nn(x[f],a,b);if(v==null)delete x[f];else x[f]=Math.round(v);}   // propiedades mágicas
    if('conj' in x){const l=(Array.isArray(x.conj)?x.conj:[]).slice(0,20).map(c=>c&&typeof c==='object'?{n:txt(c.n,80),c:Math.round(nn(c.c,0,99)??1)}:null).filter(c=>c&&c.n);if(l.length)x.conj=l;else delete x.conj;}
    if('cont' in x){const l=(Array.isArray(x.cont)?x.cont:[]).slice(0,40).map(c=>c&&typeof c==='object'?{n:txt(c.n,80),q:Math.round(nn(c.q,1,999)??1)}:null).filter(c=>c&&c.n);if(l.length)x.cont=l;else delete x.cont;}   // lo que lleva dentro
    const a=x.arma;if(a&&typeof a==='object'&&!Array.isArray(a)){
      if('props' in a&&!Array.isArray(a.props))a.props=[];
      if('sv' in a){if(['fue','des','con','int','sab','car'].includes(a.sv))a.cd=Math.round(nn(a.cd,1,40)??10);else{delete a.sv;delete a.cd;}}
      for(const f of ['comp','cons','cgs'])if(f in a)a[f]=!!a[f];}
    delete x.gasto;}
  if(k==='clases'){x.sub=(Array.isArray(x.sub)?x.sub:[]).map(String);if(x.info!=null&&(typeof x.info!=='object'||Array.isArray(x.info)))x.info={};
    else if(x.info)for(const i in x.info)x.info[i]=txt(x.info[i])??'';}
  if(k==='especies'){   // rasgos (rs) y elecciones (el) de la especie: solo textos, números y listas de lo que la hoja espera
    const s=(v,n)=>typeof v==='string'?v.slice(0,n):'',i=(v,a,b,d)=>{v=Math.trunc(Number(v));return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;},ls=(v,n,m)=>(Array.isArray(v)?v:[]).slice(0,m).map(t=>s(t,n)).filter(Boolean),ob=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
    const efe=o=>{o=ob(o);const r={},rec=(Array.isArray(o.rec)?o.rec:[]).slice(0,6).map(ob).map(q=>({...(s(q.n,60)?{n:s(q.n,60)}:{}),max:q.max==='pb'?'pb':i(q.max,1,99,1),rec:q.rec==='corto'?'corto':'largo',...(i(q.nv,1,20,1)>1?{nv:i(q.nv,1,20,1)}:{})})),
      cj=(Array.isArray(o.cj)?o.cj:[]).slice(0,10).filter(Array.isArray).map(a=>[s(a[0],60),i(a[1],1,20,1)]).filter(a=>a[0]);
      for(const f of ['n','act','lim','vel','s'])if(s(o[f],200))r[f]=s(o[f],f==='lim'?200:80);if(s(o.d,2000))r.d=s(o.d,2000);if(s(o.v,60))r.v=s(o.v,60);
      if(i(o.nv,1,20,1)>1)r.nv=i(o.nv,1,20,1);if(i(o.pgn,0,5,0))r.pgn=i(o.pgn,0,5,0);if(o.insp)r.insp=1;if(rec.length)r.rec=rec;if(ls(o.res,30,6).length)r.res=ls(o.res,30,6);if(cj.length)r.cj=cj;return r;};
    if('rs' in x)x.rs=(Array.isArray(x.rs)?x.rs:[]).slice(0,30).map(efe).filter(r=>r.n);
    if('el' in x)x.el=(Array.isArray(x.el)?x.el:[]).slice(0,10).map(e=>{e=ob(e);return {id:/^[a-z0-9_]{1,24}$/.test(e.id)?e.id:'',n:s(e.n,80),d:s(e.d,2000),...(/^[a-z0-9_]{1,24}$/.test(e.req)?{req:e.req,...(s(e.reqv,60)?{reqv:s(e.reqv,60)}:{})}:{}),...(['hab','tam','apt','dote','car'].includes(e.ef)?{ef:e.ef}:{}),
      ops:e.ops==='dotes-origen'||e.ops==='dotes'?e.ops:(Array.isArray(e.ops)?e.ops:[]).slice(0,40).map(efe).filter(o=>o.v&&o.n)};}).filter(e=>e.id&&e.n);}
  if(k==='conjuros'){x.cls=(Array.isArray(x.cls)?x.cls:x.cls?[x.cls]:[]).map(String);x.lv=Math.max(0,Math.min(9,parseInt(x.lv)||0));}
  if(k==='criaturas'){
    if('vis' in x){const v=Ficha.visNorm(x.vis);if(v)x.vis=v;else delete x.vis;}   // visión y sentidos puestos a mano
    for(const f of ['img','tok'])if(f in x&&!(typeof x[f]==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x[f])&&x[f].length<=(f==='tok'?60000:400000)))delete x[f];
    for(const f of ['ab','sv'])if(f in x)x[f]=Array.isArray(x[f])?Array.from({length:6},(_,i)=>Number.isFinite(+x[f][i])&&x[f][i]!==null?+x[f][i]:f==='ab'?10:0):undefined;
    for(const f of 'tabrl')if(f in x)x[f]=(Array.isArray(x[f])?x[f]:[]).filter(Array.isArray).map(e=>e.map(v=>txt(v)??''));
    for(const f of ['ac','hp'])if(f in x&&!Number.isFinite(+x[f]))x[f]=f==='ac'?10:1;}
  return x;
}
try{MY=cleanList(JSON.parse(Store.get(BKEY)||'[]')).map(x=>normItem('criaturas',x));}catch(e){MY=[];}
function saveBest(){try{Store.set(BKEY,JSON.stringify(MY));}catch(e){}try{Indice.invalida();}catch{}}
function tpl(key){
  if(!key)return null;
  if(key.startsWith('srd:')){const k=key.slice(4);return MODCR.find(m=>(m.en||m.n)===k)||null;}   // claves antiguas de combates y notas guardados: se buscan por su nombre en inglés
  if(key.startsWith('mod:'))return MODCR.find(m=>m._mk===key)||null;
  if(key.startsWith('my:'))return MY.find(m=>m.id===key.slice(3))||null;
  if(key.startsWith('pc:'))return PARTY.find(p=>p.id===key.slice(3))||null;
  if(key.startsWith('pj:'))return pjProy(key.slice(3));
  if(key.startsWith('mnt:'))return monPlantilla(key);   // una montura o un transporte en el mapa
  return null;
}
/* Modo seguro: oculta lo que los jugadores no deben ver (PG, CA, estadísticas, ataques). Siempre activo para jugadores; el DM lo activa con el botón del menú. */
const safe=()=>{try{return Store.campaigns.rol()==='jugador'||Store.get('modo-seguro')==='1';}catch{return false;}};
/* Criatura censurada: el jugador (también en «ver como jugador») ve de una criatura solo su cabecera (nombre, tipo, tamaño e imagen) y un
   panel «Contenido censurado» en lugar de la ficha; vale para las de los módulos y para las del bestiario propio. Las que llegan reducidas
   de los módulos del máster (_cen, mcCompartidos) siempre. Es protección de interfaz: lo que ya está en este dispositivo no se cifra. */
const crCensurada=m=>{try{if(Store.campaigns.rol()==='jugador')return true;}catch{}return !!(m&&m._cen);};
/* Ficha de una criatura del encuentro: su copia propia (c.sb) si la editaron, o la plantilla. */
const cTpl=c=>c&&(c.sb||tpl(c.tpl));
const profB=m=>2+Math.floor((Math.max(crNum(m&&m.cr),1)-1)/4);
const SIZE_DIE={Tiny:4,Small:6,Medium:8,Large:10,Huge:12,Gargantuan:20};
/* Variables en los textos de acciones: {atq:FUE} {dmg:2d8+FUE} {cd:CAR} {pb} → se calculan con las características y el VD de esa criatura. */
function vars(txt,m){
  if(!txt||String(txt).indexOf('{')<0)return txt;
  const pb=profB(m),ab=m.ab||[10,10,10,10,10,10];
  const am=s=>{const i=AB.indexOf(String(s).trim().toUpperCase());return i<0?null:mod(ab[i]);};
  return String(txt).replace(/\{(atq|dmg|cd|pb)(?::([^}]*))?\}/gi,(all,k,arg)=>{
    k=k.toLowerCase();
    if(k==='pb')return String(pb);
    if(k==='atq'){const a=am(arg);return a==null?all:sgn(a+pb);}
    if(k==='cd'){const a=am(arg);return a==null?all:String(8+pb+a);}
    let avg=0,fixed=0;const dice=[];
    for(const t of String(arg||'').split('+')){const s=t.trim(),d=s.match(/^(\d+)d(\d+)$/i);
      if(d){avg+=+d[1]*(+d[2]+1)/2;dice.push(s);}
      else if(/^-?\d+$/.test(s))fixed+=+s;
      else if(s==='PB')fixed+=pb;
      else{const a=am(s);if(a==null)return all;fixed+=a;}}
    if(!dice.length)return String(fixed);
    return Math.floor(avg+fixed)+' ('+dice.join(' + ')+(fixed?(fixed>0?' + ':' - ')+Math.abs(fixed):'')+')';
  });
}
const tkey=m=>m.id?'my:'+m.id:m._mk||'';
const allBest=()=>[...MY,...MODCR];
function lrMax(m){for(const[n] of m.t||[]){const x=n.match(/Legendary Resistance \((\d+)\/Day/i)||n.match(/Resistencia legendaria \((\d+)\/d/i);if(x)return +x[1];}return 0;}
const laMax=m=>m.l&&m.l.length?(m.lu??3):0;
function searchBest(q,src='',cr=''){
  q=q.trim().toLowerCase();
  if(cr&&crCensurada(null))cr='';   // el jugador no filtra por VD (su ficha sale censurada: el filtro la delataría), venga de donde venga
  let[lo,hi]=cr?cr.split('-').map(Number):[null,null];
  return allBest().filter(m=>{
    if(src==='my'&&!m.id)return false; if(src==='mod'&&!m._mk)return false;
    if(cr){const v=crNum(m.cr);if(v<lo||v>hi+.99)return false;}
    if(!q)return true;
    return m.n.toLowerCase().includes(q)||(m.en||'').toLowerCase().includes(q)||(m.ty||'').toLowerCase().includes(q)||tr(TYPE,m.ty).toLowerCase().includes(q);
  }).sort((a,b)=>{const as=a.n.toLowerCase().startsWith(q),bs=b.n.toLowerCase().startsWith(q);return (bs-as)||(!!b.id-!!a.id)||a.n.localeCompare(b.n);});
}

export function _set_MY(v){return MY=v;}
export {MY,cleanList,IMG_TYPES,ITEM_STR,txt,normItem,saveBest,tpl,safe,crCensurada,cTpl,profB,SIZE_DIE,vars,tkey,allBest,lrMax,laMax,searchBest};
